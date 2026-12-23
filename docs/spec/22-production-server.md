# 22. Production server behaviour (v0.45.0, accounts in v0.46.0)

Status: **Implemented** in v0.45.0 (D-0069), extended in v0.46.0 (D-0070).
This chapter covers the changes that make the `std/http` + `std/ws` server safe
for a real deployment: the non-blocking write queue, Origin checking,
configurable caps, persistence and `/healthz` in the chat example, the deploy
files shipped in `deploy/`, and the v0.46 account-backed chat server with
session cookies. Cookie, form, password, session and rate-limit details are in
chapter 23; this chapter records how they change the server and deployment.

## Non-blocking writes and the send queue

Before v0.45 a broadcast wrote directly to each peer socket inside the poll
loop; a socket whose peer stopped reading could stall the loop for every other
client. In v0.45 every WebSocket connection has an outbound queue:

- `WsPeer.outbox` holds complete wire frames waiting to be written. For a
  plain `ws://` connection the frame bytes are queued directly; for a
  `wss://` connection `ts::tls_server_encrypt(conn, frame)` produces the TLS
  application-data record and the ciphertext is queued (record sequence
  counters advance at queue time).
- `ws_flush` asks `net::poll_write(pending, 0)` which connections are writable
  right now, calls `net::try_write_bytes` on those only, and keeps a
  partial-write offset `WsPeer.out_offset` so a large frame makes O(1)
  progress per poll instead of being re-sliced from the start.
- `ws_handle_chunk` runs `ws_flush` after each decoded message, so a burst of
  small messages cannot fill a healthy client's queue before the poll loop
  runs. The main loop calls `ws_flush` on every iteration.
- A peer that is closing with an empty queue is dropped; a peer whose close
  frame cannot be drained within 300 ms is dropped anyway.

### Caps and close 1008

The per-connection caps keep their v0.44 defaults but are now configurable per
server:

- `WsHub.cap_frames` defaults to 64 frames; `WsHub.cap_bytes` defaults to
  262144 bytes (256 KiB). `server.ws_queue_cap(frames, bytes)` sets both on a
  plain `Server` or an `HttpsServer` before `serve()`.
- Enqueueing a frame that would exceed either cap discards the peer's queued
  data, queues a close frame with code `1008` and reason `send queue full`,
  marks the peer closing, and logs
  `http: ws slow client id=N dropped (send queue cap, close 1008)`.
- Other peers are unaffected: the broadcast returns immediately after
  enqueueing, and the poll loop writes only to sockets that are writable.

### Measured slow-client test

`scripts/test_ws.mjs` (`npm run test:ws`, 48 checks in v0.45 and 51 checks in
v0.46) starts a real server with
`ws_queue_cap(256, 1048576)`, connects three raw clients, pauses one client's
socket (`sock.pause()`), and broadcasts 128 KiB messages until the slow
client is dropped (23 fill messages in the captured run). It then sends one
measured broadcast:

- healthy client A received the 128 KiB broadcast in **23 ms** (v0.46 runs
  measured 25 ms and 26 ms);
- healthy client B received the 128 KiB broadcast in **23 ms** (v0.46 runs
  measured 26 ms and 25 ms);
- the paused client was dropped by the cap (`close 1008`, reason
  `send queue full`) and received close `1008` when it resumed reading;
- both healthy clients received the complete 128 KiB payload.

The test asserts both healthy latencies are below 100 ms.

## Origin checking on WebSocket upgrades

`ws::origin_allowed(server, allowlist)` / `server.ws_origin_allowed(allowlist)`
sets the policy on a plain or HTTPS server before `serve()` (default empty
allowlist). The upgrade check runs before the `101 Switching Protocols`
response and has these rules:

- **Absent `Origin`:** allowed. Non-browser clients (curl, Velith `ws::connect`,
  Node) often send no Origin; Origin checking is not authentication.
- **Same host name:** allowed. The host part of the Origin is compared with
  the host part of the request `Host` header, ignoring scheme and port, so
  `https://chat.example.com` on `Host: chat.example.com` passes behind a TLS
  proxy as well as `http://localhost:3000` on `Host: localhost:8787`.
- **localhost and loopback:** `localhost`, `127.0.0.1` and `::1` are allowed
  only when they match the request `Host` host name; `Origin: https://localhost`
  does not pass for `Host: chat.example.com`.
- **Allowlist:** each entry may be an exact origin (`https://app.example`), a
  bare host name (`app.example`), or `"*"` (allow every Origin). The comparison
  is case-insensitive on the host and lower-cases the Origin scheme and host.
- **Anything else:** refused with HTTP `403` body `origin not allowed` before
  the upgrade; the server logs
  `ws upgrade refused /ws (origin not allowed: <origin>)`. The peers and
  connection count are unchanged.

Tests in `scripts/test_ws.mjs` cover: an allowlisted Origin gets `101`; another
Origin gets `403` with no `101`; a same-host Origin gets `101`; an absent
Origin gets `101`; `Origin: null` gets `403`; a loopback Origin on a
non-loopback Host gets `403`. A browser check in Chromium (2026-12-22) opened
a same-host socket (`101`, close `1000`) and, when the test proxy presented
the server under another host name, the browser's real `Origin` was refused
with `403` before any `101` (browser `error`, close `1006`).

## Chat persistence and `/healthz`

`examples/chat-server/main.vel` is now a persistent app:

- **Data directory:** `--data <dir>` or `VELITH_CHAT_DATA`; default
  `.velith-chat`. The file is `<dir>/chat-state.json`.
- **What is saved:** rooms, used names and message history as one JSON
  document. Each room's history is pruned to the last 200 messages before
  saving (`while len(state.history) > 200` per room).
- **Atomic write:** `save_state` serializes the state, writes
  `<dir>/chat-state.json.tmp` with `io::write_file`, then renames it over the
  real file with the new `io::rename_file` (`rename(2)` on POSIX; a fallback
  copy-and-remove on Windows). A crash before the rename leaves the previous
  file intact and never a half-written `chat-state.json`.
- **Load on start:** the server reads the file if present, rebuilds rooms,
  names and history, and logs loaded counts; a missing file logs the starting
  fresh line. Saves happen after join, rename and each accepted message.
- **`/healthz`:** both the plain and HTTPS chat servers answer
  `GET /healthz` with `200`, `content-type: application/json` and a body like
  `{"status":"ok","connections":1,"rooms":5,"messages":203,"persisted":true}`.
  `connections` is the count of live WebSocket clients tracked on join and
  leave.
- **Pages:** `docs/chat.html` keeps the honest "needs the local server" state
  for GitHub Pages and now says plainly that history survives a restart and
  that the file is `chat-state.json` in the `--data` directory (default
  `.velith-chat`). It also follows the page host name for local HTTP so the
  browser Origin matches the server Host.

### Measured restart test

`scripts/test_persist.mjs` (`npm run test:persist`, in `npm test`, 26 checks in
v0.45 and 39 checks in v0.46) compiles the chat server once, starts it with
`--data`, signs up an account, joins a room and writes rooms, names and
messages, sends 205 messages in a room to prove the 200 cap, checks
`/healthz`, sends `SIGKILL`, inspects the files and restarts on the same data
directory:

- restart load (spawn to listening) took **2 ms** in the v0.45 run and **3 ms**
  in the v0.46 run;
- kill-to-verified restart flow took **197 ms** in v0.45 and **218 ms** in
  v0.46;
- v0.45 restored **5 rooms and 203 messages**; v0.46 restored **1 account,
  1 session, 5 rooms and 202 messages**; the bulk room held exactly the last
  200 (`bulk-5`..`bulk-204`);
- `chat-state.json` and `users.json` existed after `SIGKILL`, no `.tmp` file
  was left, and `/healthz` reported `connections: 1` for the new client plus
  `accounts` and `sessions` counts.

## Accounts, sessions and cookies in the chat server (v0.46, hardened in v0.47)

`examples/chat-server/main.vel` is now an account-backed app served by the same
binary:

- **Pages and routes:** `GET /signup`, `GET /login` and `GET /account` return
  HTML forms, each with a hidden per-session CSRF field; `POST /signup`,
  `POST /login`, `POST /logout`, `POST /account/password`,
  `POST /account/logout-all` and `POST /account/delete` handle accounts and
  sessions with the `std/http` urlencoded form parser and `std/auth`.
  Malformed forms get `400` with the reason text and a `chat: malformed form
  on ...` log line. A missing, wrong or cross-session CSRF token gets `403`
  with `chat: csrf rejected on <route>: ...` and no state change; every login
  rotates the session token and CSRF token. Unknown usernames run a dummy
  PBKDF2 verification so login timing matches a wrong password. Signup
  answers the same `200 Signup received` page for a free or taken name, does
  not log in, and only accepts usernames of 3–20 chars from `a-z 0-9 _ -`.
- **Cookie:** `velith_session=<43 base64url chars>; Path=/; Max-Age=604800;
  HttpOnly; SameSite=Lax`; `Secure` is added when the server runs with
  `--cert/--key`, or when the loopback proxy sends `X-Forwarded-Proto: https`.
  Logout clears the cookie with `Max-Age=0` and destroys the session; every
  login creates a fresh token.
- **Storage:** `<data>/users.json` holds accounts (PBKDF2 records with
  algorithm and iterations) and per-room memberships. `<data>/sessions.json`
  holds sessions (only the SHA-256 of the token as `id`, plus `username`,
  `csrf`, `created_at`, `last_seen`, `expires_at`); legacy v0.46 sessions in
  `users.json` migrate on start. Both files are written atomically
  (temp+rename) under a real `flock`: `users.json.lock` and
  `sessions.json.lock`, timeout 2000 ms, via new `std::io::lock_file` /
  `unlock_file`. A restart keeps accounts, sessions (everyone stays signed in)
  and history. Expired sessions are removed on load and logged. If
  `sessions.json.lock` is held, the server fails closed: guest view, `403` on
  CSRF-checked POSTs, `503` on session creation, `/healthz` `sessions: -1`,
  and recovers after release. Two processes on one data directory share
  accounts and sessions safely; `chat-state.json`, rooms and live sockets
  remain per process.
- **WebSocket:** the upgrade captures headers; the chat server reads the
  session cookie during the handshake and sends an `account` frame after
  `welcome`. Signed-in joins use the account name and save membership; posting
  requires a signed-in member of the room. Guests join as read-only `guest`,
  can read history and live messages, and get `log in to post` on a post
  attempt. The old anonymous quick-try with a chosen name was dropped because
  it weakened the link between names and accounts. `{"type":"name"}` returns
  an error: names come from accounts. Sessions are revalidated on every
  message, so logout or expiry revokes posting on an open socket.
- **Rate limit:** 5 failed logins in 15 minutes lock that IP or username for
  15 minutes. The lockout response is `429` with `Retry-After: 900` and a
  page stating the seconds left; the log records `chat: login locked ...`.
  The limiter is in memory per process and resets on restart. The proxy must
  overwrite `X-Forwarded-For` with `$remote_addr`; the server trusts the first
  X-Forwarded-For value only from a loopback peer.
- **Account lifecycle:** `/account` offers change password (proves current
  password, rehashes, revokes other sessions and rotates the current CSRF
  token), log out everywhere, and delete account (proves password; removes the
  account, all its sessions, memberships and its messages from room history,
  and says so in the UI).
- **Escaping:** `http::escape_html` replaces `& < > " '` and is applied to
  every rendered username, room name, message, CSRF field and detail; legacy
  script-tag usernames render as escaped text. Usernames must be 3–20 chars
  of `a-z 0-9 _ -`.
- **Health:** `/healthz` adds `accounts` and `sessions` to the existing JSON;
  `sessions` is `-1` when the sessions lock cannot be taken.
- **Pages:** `docs/chat.html` presents the account-backed server: the Wasm
  client is a read-only guest because the login cookie belongs to the server
  origin; signup/login/posting happen on the server UI at
  `http://127.0.0.1:8787/`. `docs/auth.html` is the rail page with what is
  protected and what is not.

Measured in `scripts/test_auth.mjs` (203 checks): default password hash
167 ms; timing for a 1-byte and 200-byte wrong password 36 ms vs 35 ms; 200
of 200 guessed tokens rejected; signup with `<script>alert(1)</script>`
rejected by the charset, and a seeded legacy `<script>` username plus a
script-tag message render escaped with no raw tag; missing, wrong,
cross-session and post-login-rotation CSRF tokens rejected with `403`, a log
reason and no state change; two real chat processes on one `--data` directory
accept each other's sessions, see logout across processes, and 6 concurrent
logins left a valid file (7 sessions, both healthz 25/25); with
`sessions.json.lock` held about 2.3 s, a GET waited ~2009 ms then fell back
to guest with a log, login/logout POSTs got `403`, and after release login
worked again; restart with 4 accounts and 19 sessions loaded in 5 ms
(kill-to-verified 79 ms); HTTP lockout `401,401,401,401,429` with
`Retry-After: 900`; a seeded 1000-iteration record rehashed to 210000 on login
in 149 ms. `test:persist` has 42 checks, `test:ws` 51 and `test:http` 99
assertions (including `escape_html` and `csrf_field`). Full rules and honest
limits are in chapter 23.

## Deploy files and transcript

- `deploy/nginx/velith-chat.conf`: nginx server blocks with an HTTP-to-HTTPS
  `301` redirect, TLS certificate paths, `proxy_http_version 1.1`,
  `Host $host`, `X-Forwarded-For $remote_addr` (overwrite, not append, so the
  login IP cannot be spoofed), `X-Forwarded-Proto $scheme` (Secure cookie
  behind TLS termination), `Upgrade`/`Connection` headers from an
  `$http_upgrade` map, `proxy_read_timeout 3600s`/`proxy_send_timeout 3600s`,
  `proxy_buffering off` for `/ws`, and a shorter timeout for normal requests.
- `deploy/systemd/velith-chat.service`: unprivileged `velith` user,
  `ExecStart=/opt/velith/velith-chat --port 8787 --data /var/lib/velith-chat`,
  `Restart=on-failure`, `RestartSec=2`, `ReadWritePaths` for the data
  directory and basic hardening.
- `deploy/Dockerfile`: multistage Node 24 + gcc build to a minimal Debian
  runtime, unprivileged uid 10001, `/data` volume, default
  `--port 8787 --data /data`, with the run command
  `docker run --rm -p 8787:8787 -v velith-chat-data:/data velith-chat`.
- `examples/chat-server/transcript.txt`: captured on 2026-12-22
  (`Linux kfdkgin5b7 7.0.0-38-generic #38-Ubuntu ... x86_64`) and records the
  real `cert self-signed`, native `build`, HTTPS chat server, curl
  `--cacert cert.pem https://localhost:9443/healthz` (200 JSON), and a
  `wss://` Node client sending `hello over wss` (server log `101 ... tls=yes`,
  close `1000`). The nginx row is marked **UNVERIFIED** because `nginx` is not
  installed and the user is not root; `nginx -v` printed `command not found`.
  Docker and the systemd unit are likewise **UNVERIFIED** (`docker` and
  `systemctl` are absent).
- `docs/deploy.html` is the rail page that links the files, beginner steps
  for all three paths, the real transcript excerpt and the verified/unverified
  status of every row. It is linked from the site rail and from
  `serve.html`, `https.html`, `https-server.html`, `ws.html` and `chat.html`.
  `docs/auth.html` is the accounts rail page linked from those rails and the
  deploy/ws/https-server/chat pages.

## What this is not

- v0.45 had one process own one `chat-state.json`; since v0.56 chat history is
  an append-only `chat-log.jsonl` with locked appends and a file bus
  (`chat-bus/`), so two or more processes on one host and one data directory
  share rooms, history, deletes and live fan-out (chapter 32). Limits that
  remain: order is guaranteed only by the log `seq`, presence is local plus
  the bus process files, log growth is bounded by size rotation, the server total budget and
  retention (chapter 34) and `velith chat-gc` (chapter 33), and the bus is a
  single-machine design, not shared storage across hosts (no NFS, no
  multi-host clustering).
- Origin checking is a browser policy, not authentication. A non-browser
  client can omit Origin. The chat example now has accounts, session cookies,
  per-session CSRF tokens, HTML escaping, email verification, password reset,
  TOTP 2FA with recovery codes, passkeys, shared rate limits, admin
  moderation, a local hash-chained audit log and shared multi-process chat
  history (chapters 23, 24, 27, 32, 33). Still missing: no SMS fallback, no
  built-in remote audit upload (local signed anchors exist; copy them off-machine), no appeal flow, no HTTP/2, and HTTPS enforcement
  beyond the TLS flag/trusted proxy headers is opt-in.
- The generic `std/http` WebSocket server does not persist application
  messages; persistence is in the chat example.
- `velith cert` still issues self-signed localhost certificates only; use
  certbot or your own certificate on a public VPS.
- nginx, Docker and systemd were not executed in the capture environment;
  only the direct Velith HTTPS + curl + wss path is verified there.
