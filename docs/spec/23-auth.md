# 23. Accounts, CSRF, escaping and auth (v0.47.0)

Status: **Implemented** in v0.46.0 (D-0070), hardened in v0.47.0 (D-0071).
Security headers, shared file-backed rate limits, per-user WebSocket limits and
admin moderation in v0.48.0 are specified in chapter 24 (D-0072); where this
chapter says rate limits are in memory or moderation does not exist, chapter
24 supersedes it.
This chapter describes the building blocks that let a Velith server remember
who someone is and change account state safely: cookies, urlencoded forms,
CSRF tokens and HTML escaping in `std/http`, password hashing, sessions,
CSRF helpers and login rate limits in `std/auth`, file locking in `std/io`,
and the account-backed chat server in `examples/chat-server/main.vel`. It also
states plainly what is not protected.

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
  `403`, `409` and `429` for form and auth responses.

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

## CSRF tokens in `std/auth` and `std/http`

- `generate_csrf_token() -> Result<String, String>` creates 32 bytes (256
  bits) from `crypto::random_bytes`, encoded as unpadded base64url (43
  characters). `generate_token()` is the same generator used for session
  tokens.
- `verify_csrf_token(expected, supplied) -> Bool` compares two tokens with
  `crypto::constant_time_eq`. A missing, empty or different token is false.
- `csrf_field(name, token) -> String` in `std/http` renders
  `<input type="hidden" name="<escaped name>" value="<escaped token>">`. The
  chat server uses `name = "csrf_token"` on every server-rendered form.
- Every session, including a guest session, carries a `csrf` field. A guest
  session (`create_guest_session`) lets the server render `/signup` and
  `/login` forms with a CSRF token before the visitor is signed in. The guest
  cookie is the same `velith_session` cookie; a guest has no username and
  cannot post.
- `session_csrf(store, token, now_ms) -> String` returns the CSRF token for
  a live session or `""`. `rotate_session(store, old_token, username,
  now_ms) -> Result<String, String>` destroys the old session (guest or
  signed-in) and creates a fresh session token and fresh CSRF token on login.
- `SameSite=Lax` stays as a second, independent layer. It is not a CSRF token
  and the pages say so: SameSite limits cross-site cookie sending in modern
  browsers, while the token proves the submitting page came from this server.
- In the chat server `require_csrf` validates every state-changing POST with
  a read-only session lookup (no save, no state change on failure). A
  mismatch gets `403 Forbidden` with a plain page and a log line
  `chat: csrf rejected on <route>: <reason>` where reason is one of
  `missing token`, `repeated token`, `no session`, `token mismatch`. Checked
  routes: `/signup`, `/login`, `/logout`, `/account/password`,
  `/account/logout-all`, `/account/delete`.

## HTML escaping in `std/http`

- `escape_html(text) -> String` replaces exactly `& < > " '` with `&amp;`,
  `&lt;`, `&gt;`, `&quot;`, `&#39;` (ampersand first), and leaves every
  other byte unchanged. It is correct for element text and for quoted
  attribute values.
- The chat server's `html_escape` delegates to `http::escape_html` and is
  applied to every rendered username, room name, message, CSRF field and
  user-supplied error/detail string. A username such as
  `<script>alert(1)</script>` cannot pass signup (charset), and legacy
  usernames already on disk still render as escaped text.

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
- Native PBKDF2 fast path: `crypto::pbkdf2_hmac_sha256_native(...)`. The pure
  `pbkdf2_hmac_sha256` stays and is tested on Wasm.
- Wasm: `import std::auth` compiles, but calling password hashing reaches
  `crypto::random_bytes` and fails the Wasm build with **E0401**; std/auth
  password hashing needs OS randomness and the native PBKDF2 path.

## Sessions in `std/auth`

- `create_session(store, username, now_ms) -> Result<String, String>` creates
  32 bytes (256 bits) from `crypto::random_bytes`, encoded as unpadded
  base64url: 43 characters. The raw token is returned to the caller and never
  stored; the store keeps `session_id(token)`, the 64-hex-character SHA-256
  of the token, as `Session.id`. Sessions also carry `username`, `csrf`,
  `created_at`, `last_seen` and `expires_at`.
- `new_session_store(idle_seconds, absolute_seconds)` sets the lifetimes;
  `default_session_store()` uses **24 hours** idle (`idle_ms = 86400000`)
  sliding and **7 days** absolute (`absolute_ms = 604800000`) from creation.
  These values are fields on the store and are documented here, in
  `docs/auth.html` and in the chat cookie `Max-Age=604800`.
- `lookup_session(store, token, now_ms)` removes expired entries and returns
  the username for a live token or `""`. Idle expiry is sliding: a live lookup
  updates `last_seen`; absolute expiry is never extended. `lookup_session_index`
  returns the index of a live session or `-1`. `create_session` caps the store
  at 1000 entries and drops expired sessions first; `cleanup_sessions` returns
  the number removed. `destroy_session` deletes one token;
  `destroy_user_sessions` deletes all tokens for a username and returns how
  many were removed.

## File locking in `std/io`

- `lock_file(path, timeout_ms) -> Result<Int, String>` opens the path
  (creating it if needed) and takes an exclusive `flock(LOCK_EX | LOCK_NB)`
  on Linux, polling every 10 ms until `timeout_ms`. It returns the locked
  file descriptor, or an error string:
  - `io::lock_file: timed out after <N> ms waiting for <path>` when the lock
    stays held past the timeout (with `timeout_ms = 0` the same shape reports
    `locked by another process: <path>`);
  - an `open`/`flock` error for other failures.
- `unlock_file(fd) -> Result<Int, String>` releases the lock and closes the
  descriptor. Locks are advisory and process-scoped; they work across two
  separate processes and are released by the kernel if a process dies.
- `lock_file`/`unlock_file` are native-only builtins; Wasm gives the generic
  E0401 io error. The C runtime wraps `flock` and builds the error string
  without raw allocation.

## Durable chat sessions (`<data>/sessions.json`)

- `users.json` v2 holds only `accounts` and `memberships` (plus schema
  version). `sessions.json` v2 holds `sessions`: for each session the SHA-256
  id, `username` (`""` for a guest), `csrf`, `created_at`, `last_seen` and
  `expires_at`. Legacy v0.46 sessions found in `users.json` migrate on start
  with a fresh CSRF token; `users.json` is rewritten without the old session
  data.
- Every session read, create, rotate and destroy takes
  `sessions.json.lock` (timeout 2000 ms), reloads the file, changes it, writes
  a temp file and renames it, then unlocks. Account/membership writes take
  `users.json.lock` the same way. Writes are atomic; a crash leaves either the
  old or the new complete file. Two chat processes on the same `--data`
  directory therefore agree on sessions and accounts.
- Fail closed when the lock is held: a failed session read falls back to guest
  (signed-in pages lose their name, posting stops) and logs
  `chat: sessions lock failed ...`; a CSRF-checked POST gets `403` with a log
  line; session creation needed by signup/login gets `503`; `/healthz`
  reports `sessions: -1` while the lock cannot be taken. It recovers on the
  next request after release.
- v0.46 had chat history and live connections owned by one process. Since
  v0.56 `chat-log.jsonl` and `chat-bus/` share history and live fan-out
  between processes on one host (chapter 32), together with shared
  `sessions.json` and `users.json`. Limits remain: ordering only by log `seq`,
  no presence beyond the bus process files, log growth bounded by size
  rotation, the best-effort server total budget and retention (chapter 34)
  and `velith chat-gc` (chapter 33), and no sharing across hosts or over NFS.

## Account lifecycle in the chat server

- **Usernames:** 3–20 characters, lowercase `a-z`, `0-9`, `_`, `-` only.
- **Signup:** `GET /signup` renders a form with a hidden CSRF field; `POST
  /signup` validates CSRF and returns the same generic `200 Signup received`
  page for a free or already-taken name (the taken path runs the same PBKDF2
  work and writes nothing). Signup does not log the visitor in and sends no
  session cookie; the visitor then logs in.
- **Login:** `POST /login` validates CSRF, checks the password (dummy PBKDF2
  for unknown names, rehash when needed), rotates the guest session into a
  fresh signed-in session token + CSRF token, and redirects `303` to `/`.
- **Account page:** `GET /account` shows the username, rooms, recent messages
  (escaped), and forms with hidden CSRF fields for:
  - change password (`POST /account/password`): requires the current password,
    hashes the new one, and destroys every other session for the user (the
    current session stays signed in with a rotated CSRF token);
  - log out everywhere (`POST /account/logout-all`): destroys all sessions
    for the user and clears the cookie;
  - delete account (`POST /account/delete`): requires the password, removes
    the account, all its sessions and memberships, and **removes its messages
    from room history** (the page states this before the button), then saves
    `chat-state.json` and clears the cookie.
- **Logout:** `POST /logout` validates CSRF, destroys the session and clears
  the cookie with `Max-Age=0`.
- **Login rate limit:** `new_rate_limiter(max_failures, window_ms,
  lockout_ms)` and `default_rate_limiter()`: **5 failures** in a **15-minute
  window** then a **15-minute lockout**. Since v0.48 the chat server keeps
  these counters in the shared durable `<data>/ratelimit.json` (chapter 24),
  so they survive restart and two processes share them; the `std/auth`
  in-memory limiter remains for standalone probes. HTTP lockout is `429` with
  `Retry-After: 900`; the log records `chat: login locked ...`. The server
  trusts the first `X-Forwarded-For` value only from a loopback peer.

## WebSocket handshake

The upgrade captures headers; the chat server reads the session cookie during
the handshake and sends an `account` frame after `welcome`. Signed-in joins
use the account name and save membership; posting requires a signed-in member
of the room. Guests join as read-only `guest`, can read history and live
messages, and get `log in to post`. `{"type":"name"}` returns an error.
Sessions are revalidated on every message, so logout, expiry or password
change revokes posting on an open socket.

## What this still does NOT protect

- **Email, recovery, 2FA:** email verification, password reset by email, TOTP
  2FA with recovery codes, passkeys and admin 2FA reset exist. Remaining
  limits: no SMS fallback, no built-in remote audit upload (local signed anchors exist; copy them off-machine), passkey attestation is
  `none` only, and clone detection follows the sign counter rule only.
- **Authorization and moderation:** admin roles, ban/unban, single-message
  deletion, role change and a local hash-chained audit log exist (chapters 24
  and 27). There is still no room ownership, no report queue, no appeal flow,
  and the local audit file can be truncated at the tail by its owner. Any
  signed-in user can read all rooms.
- **Message removal on delete:** deleting an account removes its messages from
  room history, but other users may already have copied or screenshotted them.
  Other users' messages are never deleted.
- **Password hashing:** Argon2id v1.3 is memory-hard; legacy PBKDF2 records
  still verify and rehash on login. A stolen `users.json`
  allows offline guessing; weak or reused passwords fall first.
- **Enumeration:** signup answers the same for free and taken names and login
  uses a dummy hash, but login timing is still approximate and the login
  lockout reveals that an IP/username pair was targeted. There is no
  email-based enumeration because there is no email.
- **CSRF coverage:** tokens cover every form the chat server renders. JSON or
  WebSocket frames are not form POSTs; the WebSocket handshake relies on
  SameSite cookie rules and Origin checks, not on CSRF tokens.
- **Lock failures:** while `sessions.json.lock` is held by another process,
  the server fails closed (guest view, `403` on POSTs, `503` on session
  creation) until the lock is released; there is no queue or retry beyond the
  2 s lock timeout.
- **Chat history across processes:** accounts, sessions and rate-limit
  buckets are shared; rooms, live sockets and history are still per process
  and not locked.
- **Rate limiting:** since v0.48 shared and durable per data directory in
  `ratelimit.json` (chapter 24); not distributed across machines and still
  bounded/pruned. Lockouts can deny a known username for 15 minutes.
- **Deployment:** the chat server binds `0.0.0.0`; keep port 8787 behind a
  firewall and nginx, set `--data` permissions (700 directory, 600 files), and
  use a real TLS certificate. nginx/systemd/Docker remain unverified in this
  environment.

## Tests

- `npm --prefix compiler run test:auth` (203 checks): password vectors,
  tampered records, rehash, session tokens, CSRF tokens, lock-file API (held
  timeout and release), CSRF missing/wrong/cross-session/post-login rotation,
  signup charset and equal free/taken answers, XSS username rejection and
  escaped rendering, lifecycle (change password revokes others, logout
  everywhere, delete removes account/sessions/memberships/messages), restart
  with accounts/sessions, two-process shared sessions (accepted, logout
  visible, 6 concurrent logins), lock-held fail-closed behavior and recovery,
  HTTP lockout, legacy record migration and escaped legacy username.
- `test:persist` (42 checks) checks restart persistence including
  `sessions.json`; `test:http` (99 assertions) checks `escape_html` and
  `csrf_field` in its probe; `test:ws` (51 checks) checks WebSocket Origin,
  cookies and slow-client handling.
