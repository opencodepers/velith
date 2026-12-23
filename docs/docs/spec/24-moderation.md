# 24. Security headers, shared rate limits and moderation (v0.48.0)

Status: **Implemented** in v0.48.0 (D-0072). This chapter covers the three
pieces that let the chat server face the public internet: security headers
and a CSP-compatible UI, shared durable rate limits with a per-user WebSocket
message limit, and admin roles with moderation routes and `/admin`. It also
records what is still missing. The account, CSRF and session rules from
chapter 23 stay in force.

## Server security headers in `std/http`

- `Server` and `HttpsServer` gain a server-level
  `extra_headers: Map<String, String>`. Constructors initialise it empty and
  `(s: Server).add_header(name, value)` / `(s: HttpsServer).add_header(name,
  value)` trim and store a header; later calls with the same lowercase name
  replace the previous value.
- Every route response goes through `apply_extra_headers`. Headers are added
  to plain and TLS responses, static routes (`/app.css`, `/app.js`,
  `/favicon.ico`), health routes, `301` redirects, `403`/`404`/`429`/`500`
  pages and the wildcard fallback. A server may register `route("*", "*",
  handler)` as a catch-all after its specific routes; unmatched paths return
  `404`.
- The chat server registers these headers once per server (plain and HTTPS):
  - `Content-Security-Policy: default-src 'none'; style-src 'self';
    script-src 'self'; img-src 'self' data:; form-action 'self'; base-uri
    'none'; frame-ancestors 'none'`
  - `X-Content-Type-Options: nosniff`
  - `Referrer-Policy: no-referrer`
  - `X-Frame-Options: DENY`
  - `Permissions-Policy: camera=(), microphone=(), geolocation=(),
    payment=(), usb=()` (the minimal set: no camera, microphone, geolocation,
    payment or USB)
- `Strict-Transport-Security: max-age=300` is added per response only when
  the request is HTTPS: direct TLS, or a loopback peer with
  `X-Forwarded-Proto: https`. Plain HTTP never gets HSTS. The 5-minute
  `max-age` is intentionally short while the domain is not final; the spec
  and docs say to raise it once the domain and certificate are stable.
- `--https-redirect` is an opt-in flag for a plain HTTP server. When present
  (and the server is not already direct TLS), every HTTP response is `301`
  with `Location: https://<Host><path>?<query>` and the same security
  headers; without the flag no redirect is enforced. Nothing is redirected
  or HSTS-enforced by default for local use.
- The chat UI has no inline `<style>`, inline `style` attributes or inline
  `<script>`. The server serves one external `/app.css`
  (`text/css; charset=utf-8`) and one external `/app.js`
  (`application/javascript; charset=utf-8`); templates link `/app.css` and
  load `/app.js` with `defer`. The admin and card pages use the same
  stylesheet. A real browser page load is tested for zero CSP console
  violations, zero `securitypolicyviolation` events, styled background and
  functioning external script.

## Shared durable rate limits

- File: `<data>/ratelimit.json`, version `1`:
  `{"version":1,"buckets":[{"key","hits","window_start","blocked_until",
  "last_seen","expires_at"}]}`. It is read and written under
  `ratelimit.json.lock` via `io::lock_file` with a 2000 ms timeout, and saved
  atomically with a `.tmp` file plus rename. On a lock or parse failure the
  operation returns an error and the request fails closed (`503` with a log
  line, or a WebSocket error frame); no limit is silently ignored.
- Limits and keys:
  - general HTTP per-IP requests: `req-ip:<ip>`, 300 per 60 s;
  - signup per-IP: `signup-ip:<ip>`, 8 per 60 s;
  - login attempts per-IP: `login-attempt-ip:<ip>`, 20 per 60 s;
  - login failures: `login-ip:<ip>` and `login-user:<username>`, 5 failures
    inside 15 minutes lock that key for 15 minutes (`blocked_until`); a
    successful login clears the username key and keeps the IP key;
  - WebSocket messages per user: `msg-user:<username>`, 10 messages per 10 s.
- Keys use the trusted client IP (`client_ip` trusts `X-Forwarded-For` only
  from a loopback peer) abbreviated to 64 characters. The store is shared by
  all chat processes using one data directory and survives a restart; tests
  run two processes on one directory and restart a third.
- Pruning and bound: on every count/lockout operation, buckets with
  `expires_at <= now` are removed, then if more than 512 buckets remain the
  oldest `last_seen` buckets are evicted until the cap is met. The file
  therefore stays bounded (measured: 1100 seeded buckets, 400 expired and 700
  live, became 512 buckets in 65,573 bytes).
- HTTP refusals are `429` with `Retry-After` in seconds and a body naming the
  wait; logs include `chat: signup rate limited ip=... retry_after=...s`,
  `chat: signup rate limit failed ...`, `chat: login rate limited ip=...
  retry_after=...s`, `chat: login locked ip=... retry_after=...s`,
  `chat: login lock check failed ...`, `chat: login failure record failed
  ...`, `chat: ip rate limited ip=... retry_after=...s` and `chat: request
  rate limit failed ...`.
- WebSocket message refusal: after 10 accepted messages in 10 seconds, the
  next message gets a JSON text frame
  `{"type":"error","status":429,"code":"rate_limited","retry_after":<seconds>,
  "message":"rate limited: retry after N seconds"}`. The server logs
  `chat: message rate limited user=<name> retry_after=<N>s`. The socket
  stays open for later messages; the refused message is not broadcast and not
  saved. If the rate store fails, the server sends an error frame about the
  busy rate limit store and also keeps the socket open.
- `std/auth`'s in-memory `RateLimiter` helpers stay for standalone probes;
  the chat server no longer uses them for login lockout.

## Roles, accounts and moderation

- Admin configuration: repeatable `--admin <username>` and/or
  `--admin-file <path>`. The file accepts a JSON array of usernames, a JSON
  object with an `"admins"` array, or a plain list with one username per line
  (commas also accepted). Names are trimmed, lowercased, validated against
  the signup charset and deduplicated. An unreadable file logs
  `chat server: admin file could not be read: <path>` and contributes no
  admins.
- `users.json` is version `3`. Accounts are
  `{username, hash, created_at, role, banned, last_seen}` plus the existing
  memberships; the root also carries `banned_sessions`, a list of revoked
  session hashes (maximum 1000, oldest removed first) used to recognise old
  banned-session cookies. `role` is `"admin"` or `"user"`; admin names from
  the current config sync into loaded accounts, and accounts created for an
  admin name get `role: "admin"`. `last_seen` is set at signup and updated on
  successful login.
- `/admin` page: `GET /admin` returns `403` for guests and non-admin users
  and `200` for admins. It renders in the same design system with
  `/app.css`, lists accounts with role, created time, last seen and
  active/banned state, lists the 50 most recent messages, and renders every
  username, room and message through HTML escaping. It states plainly what
  it can and cannot do, including **no appeal flow** and that the audit log is local, editable
  by the file owner; since v0.53 entries are hash-chained so edits break the chain, but it is not tamper-evident against truncation of the tail.
- Admin POST routes all require an admin session and a valid CSRF token
  (non-admin gets `403`, no state change):
  - `POST /admin/ban` with `username`: refuses self-ban; marks the account
    banned; destroys all its sessions; adds the destroyed session hashes to
    `banned_sessions` and saves; redirects `303` to `/admin`; logs
    `chat: admin ban target=<name> by=<admin> sessions_removed=<n>`.
  - `POST /admin/unban` with `username`: sets `banned` false, saves and
    redirects `303` to `/admin`; logs
    `chat: admin unban target=<name> by=<admin>`. Old revoked cookies stay
    dead; a fresh login works.
  - `POST /admin/messages/delete` with `message_id`: removes the matching
    message from `state.history`, saves `chat-state.json` and redirects `303`
    to `/admin`; logs `chat: admin delete message id=<id> by=<admin>`. A
    missing id returns a `404` admin page.
- Ban enforcement: a banned account cannot log in — after the password
  verifies the server answers `403 Account banned` and logs `chat: login
  refused: banned user=<name> ip=<ip>`. The old session cookie is a guest on
  HTTP because its session was destroyed. A WebSocket handshake with a
  revoked cookie is closed on connect: the server sends an error frame
  `account banned` and closes with code `1008` reason `account banned`; an
  already-open socket gets the same error/close on its next event. A banned
  account's messages are not added to history.
- `ChatMessage` gains an integer `id`. `chat-state.json` version `2` saves
  message ids and the next id; legacy files without ids are migrated on load
  with fresh sequential ids.

## Routes summary (chat server)

Pages and assets: `GET /`, `/signup`, `/login`, `/account`, `/admin`,
`/app.css`, `/app.js`, `/favicon.ico`, `/health`, `/healthz`. Form POSTs:
`/signup`, `/login`, `/logout`, `/account/password`, `/account/logout-all`,
`/account/delete`, `/admin/ban`, `/admin/unban`,
`/admin/messages/delete`. WebSocket: `/ws`. Unknown paths return `404`; all
HTTP responses carry the security headers.

## Tests

- `npm --prefix compiler run test:security` (271 checks):
  - exact CSP and companion headers on plain and HTTPS `/`, `/login`,
    `/signup`, `/app.css`, `/app.js`, `/favicon.ico`, `/health`, `/healthz`,
    `/admin` (403) and unknown path (404); no HSTS on plain, `max-age=300` on
    direct TLS and on a trusted loopback `X-Forwarded-Proto: https`, no HSTS
    for `http`; `--https-redirect` 301 keeps host, path and query and carries
    headers; CSP-compatible HTML has no inline script/style/event handler;
  - shared rate limits across two processes and after restart: signup 8/60
    per IP, login lockout 5/15 min with `401,401,401,401,429` and
    `Retry-After: 900`, username lockout from another IP, 20 login attempts
    per IP -> 21st 429; store schema and no `.tmp`; prune 1100 -> 512
    buckets, 65,573 bytes;
  - moderation: roles from repeatable `--admin` and JSON `--admin-file`,
    non-admin/guest 403 on admin GET/POST, admin page text and placeholders,
    escaped legacy script-tag username and message XSS, ban sessions gone and
    login 403 and old/new WebSocket blocked, open socket closed, unban
    restores login while old cookies stay dead, delete removes message from
    live history, `chat-state.json` and admin page, missing id 404;
  - per-user WebSocket limit: 10 accepted, 11th on a second socket of the
    same account gets `status:429 code:rate_limited` with `retry_after`, a
    second refusal arrives on the same still-open connection, refused message
    is not broadcast or saved, log line present.
- A real Chromium browser loaded the chat, signup, login and admin pages with
  CSP active: zero CSP violations and zero `securitypolicyviolation` events;
  `/app.css` and `/app.js` loaded; signup/login worked; `/admin` at 390 px
  had `scrollWidth === clientWidth`.
- Existing suites stay green: `test_auth` 203 checks, `test_ws` 51 (UI test
  now fetches `/app.js`), `test_persist` 42, `test_http` 99 assertions.

## Honest limits that remain

- **Email verification, password reset, 2FA and Argon2id are still missing.**
  Anyone can claim any unused username; there is no recovery path, no second
  factor and password hashing stays PBKDF2-HMAC-SHA256 (GPU-friendly compared
  with Argon2id/scrypt).
- HSTS is short (`max-age=300`) and HTTPS redirect/HSTS are not enforced on
  plain HTTP by default; `--https-redirect` is opt-in.
- The rate-limit store is per data directory and not distributed across
  machines; many IPs can spread attempts, lockouts can deny a known username,
  and there is no CAPTCHA or spam/link filter.
- Rate limits depend on a trustworthy client IP: nginx must overwrite
  `X-Forwarded-For`.
- Moderation has no appeal flow; admin actions and other security events are
  appended to local `<data>/audit.jsonl` (chapter 27), which is editable by
  whoever has the file; hash chaining (v0.53) catches edits, but not truncation of the tail. Regular accounts can change
  role via `/admin/role`; configured `--admin` accounts stay fixed. There is
  no report queue and no bulk delete. Since v0.56 a message delete is an
  append-only `delete` record in `chat-log.jsonl` and is published on
  `chat-bus/`, so other processes on the same host remove it from their live
  history too (chapter 32). Limits remain: ordering only by log `seq`, no
  presence beyond the bus process files, size rotation and `velith chat-gc` since v0.57 but no time expiry, and no
  multi-host sharing.
- A stolen session cookie still works until logout, expiry, password change
  or an admin ban. File locks are advisory with a 2 s timeout; lock or rate
  store failures fail closed.
- CI workflow pushing remains blocked by the token's missing `workflow`
  scope.
