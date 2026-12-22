# 23. Accounts, cookies, forms and auth (v0.46.0)

Status: **Implemented** in v0.46.0 (D-0070). This chapter describes the
building blocks added so a Velith server can remember who someone is:
`Cookie`/`Set-Cookie` and urlencoded forms in `std/http`, password hashing,
sessions and login rate limits in `std/auth`, and the account-backed chat
server in `examples/chat-server/main.vel`. It also states plainly what is not
protected.

## Cookies in `std/http`

- `parse_cookie_header(text) -> Map<String, String>` parses a `Cookie`
  request header. Pairs are separated by `;`; spaces are trimmed; surrounding
  double quotes are removed; a pair without `=` is ignored. If a name appears
  twice, the first value wins (browsers send the most specific path first).
- `request.cookies()` parses `request.header("cookie")`; `request.cookie(name)`
  returns the value or `""`.
- `cookie(name, value) -> Cookie` starts a builder with
  `Path=/; HttpOnly; SameSite=Lax`. Methods: `with_http_only(on)`,
  `with_secure(on)`, `with_same_site("Lax"|"Strict")`, `with_path(path)`,
  `with_domain(domain)`, `with_max_age(seconds)`.
- `header() -> Result<String, String>` validates the name (token characters),
  the value (no control characters, `;` or `,`) and attributes (valid path,
  domain, non-negative Max-Age, SameSite `Lax` or `Strict`) and returns a
  clear error. An empty value is allowed so logout can send `Max-Age=0`.
- `with_cookie(resp, header_value)` appends a serialized `Set-Cookie` line.
  Multiple values under the `set-cookie` header are stored newline-separated
  and the response serializer emits one header line per value. `Response`
  itself did not change shape.
- The HTTP server status text table includes `301`, `302`, `303`, `401`,
  `409` and `429` for form and auth responses.

## Forms in `std/http`

- `parse_form(body, max_bytes) -> Result<Form, String>` parses
  `application/x-www-form-urlencoded`. The body is refused with
  `form: body is ... bytes, over the ... byte cap` before decoding when it is
  larger than the cap; `http::form_default_cap()` is 16384.
- `+` decodes to a space. `%XX` is strict: exactly two hex digits are
  required, decoded bytes must be valid UTF-8, and NUL is refused. Invalid
  escapes return `form: bad percent escape` (or `form: bad utf-8` /
  `form: NUL byte`). Empty segments and empty field names are errors naming
  the index; a missing `=` means an empty value.
- `Form` keeps fields in order as `FormField { key, value }`; repeated keys
  stay separate. `first(key)` returns the first value or `""`, `values(key)`,
  `count(key)` and `has(key)` read the rest.
- `request.form(max_bytes)` first requires `content-type` to be
  `application/x-www-form-urlencoded` (parameters such as `charset` are
  allowed) and returns a clear error otherwise.

## Passwords in `std/auth`

- Stored format: `pbkdf2-sha256$<iterations>$<salt hex>$<hash hex>`.
  Algorithm and iteration count are inside the record. Default iterations are
  `default_iterations() = 210000`, salt is 16 random bytes from
  `crypto::random_bytes`, derived key is 32 bytes. `hash_password(password)`
  uses the default; `hash_password_with(password, iterations)` takes an
  explicit count.
- `parse_password_record(stored)` rejects unknown algorithms
  (`unknown password algorithm: ...`), wrong field counts
  (`unknown password format`), iterations outside 1..10000000
  (`out of range`), bad hex/length salt or hash with clear errors.
  `verify_password(password, stored) -> Result<VerifyResult, String>` returns
  `VerifyResult { ok, needs_rehash }`. Comparison uses
  `crypto::constant_time_eq`. A tampered hash, changed iteration count or
  wrong password gives `ok: false`.
- `needs_rehash` is true only when `ok` is true and the record's iteration
  count is below `default_iterations()`. Login code can then hash with the
  new default and replace the record.
- Native PBKDF2 fast path: `crypto::pbkdf2_hmac_sha256_native(password_bytes,
  salt_bytes, iterations, length) -> Result<List<Int>, String>` is a C
  implementation of SHA-256/HMAC/PBKDF2 in the runtime. It validates
  iterations 1..10000000 and length 0..1024 and matches the pure Velith
  implementation and RFC vectors. The pure `pbkdf2_hmac_sha256` stays and is
  tested on Wasm.
- Wasm: `import std::auth` compiles, but calling password hashing reaches
  `crypto::random_bytes` and fails the Wasm build with **E0401**:
  "the `crypto::random_bytes` function (std/auth password hashing starts
  with random salt bytes here) works only in native builds", with the note
  that std/auth password hashing needs OS randomness and the native PBKDF2
  path.

## Sessions in `std/auth`

- `create_session(store, username, now_ms) -> Result<String, String>` creates
  32 bytes (256 bits) from `crypto::random_bytes`, encoded as unpadded
  base64url: 43 characters. The raw token is returned to the caller and never
  stored; the store keeps `session_id(token)`, the 64-hex-character SHA-256
  of the token, as `Session.id`. Sessions also carry `username`, `created_at`,
  `last_seen` and `expires_at`.
- `new_session_store(idle_seconds, absolute_seconds)` sets the lifetimes;
  `default_session_store()` uses **24 hours** idle (`idle_ms = 86400000`)
  sliding and **7 days** absolute (`absolute_ms = 604800000`) from creation.
  These values are fields on the store and are documented here, in
  `docs/auth.html` and in the chat cookie `Max-Age=604800`.
- `lookup_session(store, token, now_ms)` removes expired entries and returns
  the username for a live token or `""`. Idle expiry is sliding: a live lookup
  updates `last_seen`; absolute expiry is never extended. `create_session`
  caps the store at 1000 entries and drops expired sessions first;
  `cleanup_sessions` returns the number removed. `destroy_session` deletes one
  token; `destroy_user_sessions` deletes all tokens for a username.

## Login rate limit and lockout in `std/auth`

- `new_rate_limiter(max_failures, window_ms, lockout_ms)` and
  `default_rate_limiter()`: **5 failures** in a **15-minute window** then a
  **15-minute lockout** (900000 ms). The limiter is in-memory.
- `rate_check(limiter, ip, username, now_ms)` checks both keys and returns
  `RateDecision { allowed, locked, retry_after_ms, failures_left }`.
  `rate_failure` records a failure and locks the key when the window count
  reaches `max_failures`; the fifth failure returns `allowed: false, locked:
  true, retry_after_ms: 900000, failures_left: 0`. `rate_success` clears the
  username counter and keeps the IP counter.
- Each key is stored as `ip:<ip>` and `user:<username>` in the limiter's
  entries; expired windows and lockouts are cleaned up on use. A locked IP
  refuses other usernames and a locked username refuses other IPs; unrelated
  IP/username pairs are unaffected.

## Request peer address and proxy headers

- New native builtin `net::peer_addr(fd) -> Result<String, String>` wraps
  `getpeername` + `inet_ntop`. `Request.remote_addr` is filled from the TCP
  peer by the plain (`streams[idx]`) and HTTPS (`conns[idx].fd`) servers;
  `parse_request` sets it to `""`.
- The chat server's `client_ip` trusts the first `X-Forwarded-For` value only
  when `remote_addr` is loopback (`127.0.0.1`, `::1`, `::ffff:127.0.0.1`);
  otherwise it returns the peer address. `deploy/nginx/velith-chat.conf`
  overwrites `X-Forwarded-For` with `$remote_addr` (not append) so a public
  client cannot choose its rate-limit key.
- The chat server marks its session cookie `Secure` when it runs over TLS
  (`--cert/--key`), or when a loopback proxy sends `X-Forwarded-Proto: https`.
  Nginx sends `X-Forwarded-Proto $scheme`.

## Account-backed chat server

`examples/chat-server/main.vel` is one native binary serving:

- `GET /`: chat UI. Server-rendered account bar shows `Signed in as <name>`
  with a `Log out` POST button, or `Reading as guest (read only)` with login
  and signup links. Account names are HTML-escaped.
- `GET /signup` and `GET /login`: HTML forms served with the default
  `text/html` content type.
- `POST /signup`: accepts urlencoded `username` and `password`, requires
  exactly one field of each. Usernames are 3–24 characters of lowercase
  `a-z`, `0-9`, `_` or `-` (normalized lowercased); passwords are 8–128
  characters. Duplicate usernames return `409 Username already taken`.
  Malformed forms return `400` with the reason text and log
  `chat: malformed form on signup: <reason>`. Success hashes the password with
  `std/auth`, creates a session, saves `users.json` atomically, logs
  `chat: signup created account <name>` (never the password), and returns
  `303 /` with
  `Set-Cookie: velith_session=<43 chars>; Path=/; Max-Age=604800; HttpOnly; SameSite=Lax`
  (plus `; Secure` when HTTPS/trusted proxy).
- `POST /login`: accepts only exactly one `username` and `password`. A locked
  IP or username returns `429` with `Retry-After: 900` and a page saying how
  many seconds remain, logging `chat: login locked ip=<ip> user=<name>
  retry_after=<n>s`. Unknown usernames run a dummy PBKDF2 verification against
  a fixed valid 210000-iteration record; wrong password and unknown username
  both return the same generic `401 Wrong username or password.`. A correct
  password for a low-iteration record rehashes it to the current default and
  saves, logging `chat: password record rehashed for <name>`. Success clears
  the username counter, keeps the IP counter, creates a fresh session token
  (every login gets a new token), saves and returns `303 /` with the same
  cookie.
- `POST /logout`: destroys the session for the presented token, saves, logs,
  returns `303 /` with `Set-Cookie: velith_session=; Path=/; Max-Age=0;
  HttpOnly; SameSite=Lax` (plus `; Secure` when applicable). Other sessions
  for the same account stay valid.
- `/healthz`: JSON includes `status`, `connections`, `rooms`, `messages`,
  `persisted`, `accounts` and `sessions`.

### Storage and restart

- `<data>/users.json` (`--data <dir>` or `VELITH_CHAT_DATA`, default
  `.velith-chat`) holds `{ version: 1, users: [{ username, hash, created_at }],
  sessions: [{ id, username, created_at, last_seen, expires_at }],
  memberships: [{ username, room }] }`. It never contains plaintext passwords
  or raw session tokens; `hash` is the PBKDF2 record and `id` is the SHA-256
  of the token. Written to `users.json.tmp` then renamed with
  `io::rename_file`; no `.tmp` is left behind.
- `<data>/chat-state.json` continues to hold rooms, names and the last 200
  messages per room, written atomically the same way.
- On start both files load; expired sessions are removed and counted in the
  log line; a missing file starts empty. A restart keeps accounts, live
  sessions and history. The server logs counts, not secrets.
- One process owns the data directory. Two processes do not share sessions,
  memberships or rate limits and would overwrite each other's files.

### WebSocket behaviour

- The WebSocket upgrade captures the request headers on `WsPeer`; the chat
  server reads `conn.cookie("velith_session")`/`conn.header(...)` in the
  handshake. After `welcome` it sends
  `{"type":"account","username":"<name>","authenticated":true|false}`.
- Guests (no valid session) join as read-only `"guest"`, can read room
  history and live messages, and get `{"type":"error","message":"log in to
  post"}` when they send a message. No guest name is stored.
- Signed-in users join with the account name; joining records a
  `(username, room)` membership in `users.json` and sending a message requires
  membership. `{"type":"name","name":...}` is refused with
  `names come from your account; choose a username at signup`.
- Every incoming message revalidates the session; logout or expiry revokes
  posting on an already-open socket. Origin checking from v0.45 remains on
  before the `101`. The old anonymous quick-try with a chosen guest name was
  dropped because it would weaken the link between names and accounts.

## Tests and measurements

- `scripts/test_auth.mjs` (`npm run test:auth`, in `npm test`): **107
  checks**. Module probe: PBKDF2 vectors (1, 2, 4096 iterations), record
  format, wrong password, tampered hash, changed iterations, unknown
  algorithm/format/salt/iterations, rehash flag, timing short vs long wrong
  password (30 ms vs 30 ms in the captured run), 43-character token and
  64-hex session id, 200/200 guessed tokens rejected, sliding 20 h/43 h/67 h,
  absolute 160 h/7 days, per-IP and per-username lockout, expiry at 1 ms
  before/at 15 minutes, fresh count after expiry, username reset and IP kept
  after success. Wasm E0401 is checked for `crypto::random_bytes` and the
  std/auth reason. HTTP + raw WebSocket flow (Node 24's global WebSocket does
  not forward a custom Cookie header, so the test performs the handshake):
  guest page, signup/login pages, malformed forms (400 + logged reason),
  repeated username, bad username/password, signup with Set-Cookie attributes,
  `users.json` content (PBKDF2 record, SHA-256 session id, no plaintext, no
  `.tmp`), duplicate signup 409, signed-in bar, wrong password 401, login,
  Secure cookie via trusted loopback `X-Forwarded-Proto: https`, guest
  WebSocket read-only, account WebSocket handshake with Cookie, posting,
  membership, two users, logout clearing the cookie and revoking an open
  socket, old cookie treated as guest, restart after `SIGKILL` keeping
  accounts/sessions/memberships/history, posting after restart, `/healthz`
  counts, HTTP lockout `401,401,401,401,429` with `Retry-After: 900` and
  correct password refused during lock, and rehash-on-login from a seeded
  1000-iteration record. Captured numbers: default hash 133 ms (156 ms in an
  earlier run); restart restored 2 accounts and 4 sessions, loaded in 2 ms,
  kill-to-verified 72 ms (91 ms in an earlier run); rehash login 133 ms.
- `scripts/test_http.mjs`: **99 assertions** with 32 requests, including a
  compiled Velith probe for cookies, Set-Cookie, malformed cookie/form input
  and a real browser-format cookie round trip.
- `scripts/test_ws.mjs`: **51 checks** with account cookies in the raw
  handshake, guest read-only, rename refusal, Origin and slow-client cases.
- `scripts/test_persist.mjs`: **39 checks** with accounts, sessions and
  memberships across `SIGKILL`; captured: load 3 ms, kill-to-verified 218 ms,
  restored 1 account, 1 session, 5 rooms and 202 messages with the 200 cap.
- Browser: a real Chromium page submitted signup, got the HttpOnly cookie,
  was redirected to `/`, saw the server-rendered `Signed in as browseruser`,
  observed `document.cookie === ""`, and opened the WebSocket with the cookie
  so a posted message appeared under `browseruser`.

## What is not protected (and why)

- **CSRF:** no per-form CSRF token. `SameSite=Lax` stops cookies on cross-site
  POST and all state changes are POST, but same-site sibling subdomains,
  older clients or future GET side effects need real tokens. Form POSTs do
  not check `Origin`/`Referer`.
- **Identity lifecycle:** no email verification, no password reset, no
  account recovery, no 2FA, no password change, no account deletion, no
  logout-all button, no roles/moderators/bans, no audit log.
- **HTTPS:** no enforcement beyond the `--cert/--key` flag (and trusted proxy
  headers): plain HTTP sets no `Secure` cookie, sends no HSTS and does not
  redirect. Use nginx/certbot or another TLS terminator that redirects port 80
  to 443.
- **Sessions:** no multi-process sharing or external store; one process owns
  one `users.json`. A restart keeps sessions; a crash before the atomic rename
  leaves the previous file intact. A stolen cookie works until logout, idle
  expiry or the 7-day absolute expiry. `HttpOnly` blocks JavaScript reads but
  not same-origin XSS making requests as the user. `users.json` holds SHA-256
  session ids, not raw tokens, so the file alone does not give usable cookies,
  but it exposes active session identifiers and password hashes.
- **Rate limiting:** in memory and per process; restarts clear locks and
  counters; distributed attacks across many IPs are not stopped; a known
  username can be locked out by an attacker for 15 minutes; each login attempt
  costs a ~130 ms PBKDF2 on the single-threaded server; no per-user message
  rate limit or spam filter. Per-IP keys depend on a trustworthy proxy header.
- **Password hashing:** PBKDF2-HMAC-SHA256 210000 iterations is standard but
  not memory-hard (Argon2id/scrypt resist GPUs better). A stolen `users.json`
  allows offline guessing; weak or reused passwords fall first.
- **Enumeration:** signup returns 409 for existing usernames; login timing is
  equalized with a dummy hash and generic 401, but signup still reveals
  whether a name exists.
- **Deployment:** the chat server still binds `0.0.0.0`; keep port 8787
  behind a firewall and nginx. nginx/systemd/Docker remain unverified in this
  environment. CI push remains blocked by token workflow scope.
