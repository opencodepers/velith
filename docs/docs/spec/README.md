# Velith specification

This folder holds the design of the Velith language and its toolchain.
Velith is in early development. Each file marks what is implemented and what
is planned, with the phase number from [TASKS.md](../../TASKS.md).

## Files

| File | Contents |
| --- | --- |
| [01-overview.md](01-overview.md) | What Velith is, its goals, non-goals, target platforms and example programs |
| [02-syntax.md](02-syntax.md) | Lexical rules, grammar, statements, expressions, precedence, built-ins, `assert` messages, `#[test]` attribute, entry point |
| [03-types.md](03-types.md) | Type system, inference, coercions, error reporting, planned type features |
| [04-memory.md](04-memory.md) | Memory model, safety, planned memory management, C ABI rules |
| [05-concurrency.md](05-concurrency.md) | Planned async, tasks, threads, channels and the data-race rule |
| [06-modules.md](06-modules.md) | Modules, imports, visibility and file layout |
| [07-toolchain.md](07-toolchain.md) | Compiler pipeline, back ends, CLI, `fmt`/`lint`/`test` rules, `velith run --wasm` and fallback, installers, diagnostics and planned tools |
| [08-package-manager.md](08-package-manager.md) | Manifest, path/git/registry deps, `velith.lock`, `add`/`install`/`update`/`publish`/`search`/`info`, cache, git-backed index format and honest limits (v0.18) |
| [09-roadmap-release.md](09-roadmap-release.md) | Phases 0 to 7 with exit tests, and the release plan |
| [10-web-and-playground.md](10-web-and-playground.md) | Built-in `web` DOM module for Wasm, the tasks/budget/money apps and the browser playground with twelve generated presets (v0.32) |
| [11-tensors.md](11-tensors.md) | `tensor` and `nn` modules, shape checks, reverse-mode autodiff, training example and benchmark |
| [12-methods-and-functions.md](12-methods-and-functions.md) | Struct methods, enums as fields and list elements, function values, closures and `map`/`filter`/`fold` (v0.11) |
| [13-apps-and-stdlib.md](13-apps-and-stdlib.md) | Stateful `web::on` closures, shared list state cells, string/list/math built-ins, stable sort, `std::text::Builder`, `std::format`, `std::math`, `std::time`, native TCP/HTTP with `std::net`/`std::http` including `poll` and the single-threaded server loop, `std::crypto`/`std::tls`/`std::tls_client`/`std::tls_server`, HTTPS client and server, and signing in `std::sig` (v0.12, v0.22, v0.32, v0.33, v0.34, v0.36, v0.37, v0.41, v0.42) |
| [14-cli-packages-and-native-stdlib.md](14-cli-packages-and-native-stdlib.md) | `velith.toml` projects, `velith new` templates, `velith init`, project-mode build/run, local path dependencies, `std/io`, `std/json` (byte-level parse/serialize v0.22), `std::text::Builder`, `std::net`/`std::http` with `poll`, bounded connections and the HTTP todo server example (v0.33, v0.34), `byte_at`, `std::crypto` and `std::tls`, the `velith cert` command, HTTPS server and TLS server (v0.41, v0.42), the todo CLI and the Windows/no-compiler install branches (v0.13, v0.22, v0.26, v0.27, v0.33, v0.34, v0.36, v0.37) |
| [15-browser-storage-fetch-timers.md](15-browser-storage-fetch-timers.md) | Browser storage, `web::fetch` callbacks with timeout, timers with cancel, budget persistence/reset, the live weather page and the playground `live` preset (v0.14) |
| [16-error-handling.md](16-error-handling.md) | `Result<T, E>`, `Option<T>`, `?`, `unwrap`/`expect`/`panic`, fallible `parse_*`/`io`/`json`/`fetch` and the v0.15 migration notes |
| [17-collections.md](17-collections.md) | `Map<K, V>` and `Set<T>` methods, key types, insertion order, Wasm memory, diagnostics and the v0.16 word-frequency demo |
| [18-native-memory.md](18-native-memory.md) | C reference counting, cycle collector rule, what is freed and what is not, counting-allocator leak harness and the v0.17 stress numbers |
| [19-issuing-certificates.md](19-issuing-certificates.md) | `velith cert` / `velith cert self-signed` in v0.42.0: command flags, generated X.509/PKCS#8 fields, key mode 0600, key/cert SPKI match, local trust steps, and what it is not (no ACME, no public hosting, no wildcard, no RSA signing) |
| [21-websockets.md](21-websockets.md) | WebSockets in v0.44.0: RFC 6455 handshake and frames in `std/ws`, `server.ws` upgrade on plain and HTTPS `std/http`, synchronous `ws::connect` with full `wss://` certificate checks, browser `web::ws_*` APIs, the two-tab chat app, tests, rules and the honest what-it-is-not list |
| [22-production-server.md](22-production-server.md) | Production server in v0.45.0: non-blocking outbound write queue on plain and TLS WebSockets, configurable `ws_queue_cap`, close `1008` on overflow, `ws_origin_allowed` Origin policy, chat persistence to `chat-state.json` with atomic rename and `--data`, `/healthz` JSON, deploy files (nginx, systemd, Dockerfile), real transcript and honest limits |
| [23-auth.md](23-auth.md) | Accounts in v0.46.0: `std/http` Cookie/Set-Cookie and urlencoded form parsing with caps and strict percent decoding, `std/auth` PBKDF2-HMAC-SHA256 records with rehash-on-login, 256-bit hashed session tokens with written sliding/absolute lifetimes, per-IP and per-username 5-failures/15-minute login lockout, `net::peer_addr` and trusted proxy headers, the account-backed chat server with `users.json`, guest read-only WebSockets and restart persistence, tests, measurements and what is NOT protected |
| [24-moderation.md](24-moderation.md) | Security and moderation in v0.48.0 (D-0072): server security headers and strict CSP on every plain/HTTPS response, external `/app.css`/`/app.js` CSP-compatible UI, HSTS only over TLS or trusted loopback proxy, opt-in `--https-redirect`, shared file-backed `ratelimit.json` limits (signup/login/attempt/IP/message) with 512-entry pruning, per-user WebSocket 429 refusal without dropping the socket, admin roles from `--admin`/`--admin-file`, ban/unban/delete message, `/admin` page and honest remaining limits |
| [25-argon2-2fa.md](25-argon2-2fa.md) | Argon2id passwords, TOTP 2FA and docs tables in v0.49.0 (D-0073, D-0074, D-0075): RFC 9106 Argon2id id/i/d vectors and reference known answers, PHC format, 64 MiB t=3 p=1 default with PBKDF2 migration, measured ms/hash and 66,816 KiB peak RSS, stolen users.json cost; HMAC-SHA1, RFC 6238 TOTP SHA-1/SHA-256 with +/-1 skew and replay gate, pure-Velith QR encoder and SVG renderer, 10 single-use recovery codes stored only as salted SHA-256, two-step login with pending guest session and shared login limits, `/account/2fa` enrolment/disable routes, docs table squeeze fix + check_site rule, and the honest email/password-reset/phone limits |
| [26-email-accounts-smtp.md](26-email-accounts-smtp.md) | Email accounts and std/smtp in v0.50.0 (D-0076, D-0077, D-0078): native `std/smtp` with implicit TLS and STARTTLS on `std/tls_client`, shipped CA bundle, certificate/hostname checks, AUTH PLAIN/LOGIN, dot-stuffing, CRLF, header-injection refusal, typed transient 4xx vs permanent 5xx errors and a file transport; chat email verification, password reset and change email with single-use hashed tokens, CSRF confirm page, generic non-enumerating forgot, session revocation and CSRF rotation, shared rate limits and masked logs; AES-256-GCM TOTP secrets under a mode-600 key file with account AAD, backup/rotation/key-loss honesty and plaintext migration; tests and honest limits (no bounce handling, no DKIM/SPF advice beyond a note, no queue or retry daemon, single-process token store) |
| [27-operations.md](27-operations.md) | Operations in v0.51.0 (D-0079, D-0080, D-0081, D-0082): shared locked atomic `tokens.json` (SHA-256 hashes only, prune/cap 512, exactly one single-use winner, restart-safe); durable `mailq.json` queue with `std/http` `on_tick` worker in plain and HTTPS serve loops, exponential backoff (1 m, 5 m, 25 m, 125 m), capped attempts, permanent 5xx failed and not retried, job/byte caps, admin `/admin/mailq`; local append-only `audit.jsonl` with single `.1` rotation, escaped admin `/admin/audit`, all listed security events, no secrets, and the plain statement that it is local and not tamper-evident; per-device `/account/sessions` with UA family, CSRF revoke and pending 2FA drop; admin `/admin/2fa-reset` and `/admin/role`; tests (122 ops checks) and honest limits |
| [20-static-file-server.md](20-static-file-server.md) | `velith serve [dir]` and keep-alive in v0.43.0: flags, generated TLS certificate, path safety rules, static responses (MIME, ETag/Last-Modified, 304, HEAD, Range 206/416, 404 page, 405, CORS), gzip rules, request log line, tests and the honest what-it-is-not list |
| [28-hardening.md](28-hardening.md) | Hardening in v0.52.0 (D-0083..D-0088): verified-email gate (sign-in/account allowed; chat pages and WS handshake gated; CSRF resend with generic answer/limits/audit; 7-day expiry refusal), HIBP Pwned Passwords range check with 5-char SHA-1 prefix only + offline fallback, lock-free mail worker with inflight lease and crash recovery, DSN bounce parsing and admin retry/drop (CSRF, audit), Origin/Referer checks on POST, fixed --admin/self admin role UI; tests (72 hardening checks) and honest limits |
| [29-passkeys-audit-chain.md](29-passkeys-audit-chain.md) | Passkeys and audit hash chain in v0.53.0 (D-0089..D-0093): pure-Velith strict `std/cbor` decoder with bounds, `std/webauthn` ES256 P-256 verification (attestation none, clientData/origin/challenge/RP ID, UP/UV/AT flags, COSE key checks, assertion signature, counter rule with 0+0 synced passkeys), locked atomic `passkeys.json` public-only storage, 5-minute single-use hashed challenges in `tokens.json`, account and login passkey routes, 2FA-step passkey button and `/passkey.js` progressive enhancement, SHA-256 audit hash chain with rotation and `velith audit-verify`, old-address email-change warning, tests and honest limits |
| [30-dkim-suppression.md](30-dkim-suppression.md) | DKIM signing and suppression in v0.54.0 (D-0094..D-0098): pure-Velith ed25519-sha256 DKIM (RFC 6376/8463) with relaxed/relaxed canonicalization, fixed `from:to:subject:date:message-id` plus `content-type` header list, empty-body and trailing-CRLF body hash rules, `velith dkim-key` PKCS#8 mode-600 key and DNS TXT bare 32-byte `p=`, fail-closed missing/unreadable/wrong-type key with `dkim_sign_failed` audit, pure-Velith verifier used only by tests, locked `<data>/suppression.json` for permanent 5xx/DSN with skip and queued drop masked in logs/audit, admin `/admin/suppression` view/clear, deliverability DNS records with UNVERIFIED real-provider note, tests and honest limits |
| [31-rsa-signing.md](31-rsa-signing.md) | RSA signing in v0.55.0 (D-0099, D-0100, D-0101, D-0102): `std/sig` RSA PKCS#1 v1.5 SHA-256/384/512 and RSA-PSS SHA-256 salt 32 signing with PKCS#8/PKCS#1 private keys, modulus validation and 2048-bit minimum, no RSA key generation; `a=rsa-sha256` DKIM selected from key type and pure-Velith verifier; `velith cert --key rsa` RSA certificate accepted by Node TLS clients; stale-docs forbidden-phrase guard in `check_site`; tests, vectors and honest limits |
| [32-multiprocess-chat.md](32-multiprocess-chat.md) | Multi-process chat in v0.56.0 (D-0103, D-0104): append-only `chat-log.jsonl` with locked seq appends and replay, `chat-state.json` one-time migration, file-backed `chat-bus/` process files and capped per-room files tailed by a 20 ms tick, cross-process fan-out, `/healthz` pid/started_at/seq_read/bus lock fields, auth across processes, and honest limits (ordering only by seq, no presence beyond bus files, size rotation and `velith chat-gc` in chapter 33, single-host bus). |
| [33-log-rotation-gc.md](33-log-rotation-gc.md) | Log rotation and `velith chat-gc` in v0.57.0 (D-0105, D-0106): `--log-max-bytes` size rotation under the log lock, newest-first replay across rotations with deletes across boundaries, gc needed-check/refusal/dry-run with real byte counts, measured 270 bytes per message, tests and honest growth limits. |

## Status words used in this spec

- **Implemented**: the compiler does this today and tests cover it.
- **Planned (phase N)**: designed here, not built yet. The phase number is
  the phase in which the work is scheduled.
- **UNVERIFIED**: built or designed, but not tested on the real target.

## The v0.1 core in one paragraph

A Velith program is a set of `fn` declarations in a `.vel` file. It has the
types `Int`, `Float`, `Bool`, `String` and `Unit`, local `let` and `var`
bindings, `if`/`else`, `while`, `return`, `break`, `continue`, arithmetic and
logic, function calls and the `print` built-in. Types are checked before the
program runs. The compiler emits C99 for native builds and a WebAssembly
binary for the web. The program starts at `fn main()`.

## Changing this spec

A change to this spec needs a note in [DECISIONS.md](../../DECISIONS.md) that
says what changed and why. Code and spec must agree. If they differ, that is
a bug.
