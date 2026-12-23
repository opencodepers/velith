# 28. Hardening: verified gate, breach passwords, mail leases, bounces and request origin (v0.52.0)

Status: **Implemented** in v0.52.0 (D-0083, D-0084, D-0085, D-0086, D-0087, D-0088). This chapter covers the
chat server hardening release: gating unverified accounts, rejecting breached
passwords, sending mail without holding the queue lock, bounce and permanent
failure handling, Origin/Referer checks on POSTs, and fixed admin role UI.

## Verified-email gate

- **Allowed while unverified:** sign-in (`POST /login`), `/account` and its
  email/settings forms, `/logout`, `/verify-email` and
  `POST /verify-email/resend`. Signing in does not require verification, so a
  user can recover from a mistyped address or resend the link.
- **Blocked while unverified:** chat HTTP pages (`GET /`, `GET /app.js` data
  paths that require the chat page) render a plain **"Check your inbox"** page
  with the masked address and a CSRF-protected **Resend verification email**
  button and a link to `/account`; no room list, messages or posting UI are
  shown. The WebSocket handshake (`WS /ws`) gets `403` with body
  `{"error":"email not verified"}` before `101`, and logs a gate refusal.
  Posting over an existing socket also fails because the session account is
  unverified on every message.
- **Resend:** `POST /verify-email/resend` requires a signed-in session and CSRF
  plus a matching Origin/Referer when present, obeys the shared resend limits
  (5 per 15 min per IP, 3 per 15 min per user), issues a fresh 24-hour token
  and emails it, always answers with the same generic message ("If a
  verification is pending...") so account state does not leak, and audits
  `email_verification_resent`. `POST /account/email/resend` remains available
  for a pending address.
- **Expiry:** an account still unverified after `--unverified-expire-days`
  (default 7, checked against `created_at`) is refused login with `403` and a
  clear message ("Email not verified ... days old"); the failure is audited as
  `login_failure` with `reason=unverified_expired`. Verified accounts are not
  affected. Legacy accounts with `email == ""` (from before v0.50) are treated
  as chat-allowed because there is no address to verify; new signups always
  require an email.
- **Test/development override:** `--allow-unverified-chat` /
  `VELITH_ALLOW_UNVERIFIED_CHAT` disables the chat gate and is off by default.
  It exists so older suites (`test_auth`, `test_security`, `test_persist`,
  `test_ws`) keep exercising their original flows; it must not be enabled in
  production.
- **std/http:** `Server` and `HttpsServer` gain `ws_gate: List<fn(Request) ->
  Bool>` and `ws_guard(handler)`; `ws_try_upgrade` takes an extra
  `gate_handlers` parameter and denies a failed gate with `403` before
  upgrading. The chat server registers `ws_gate_allowed` on both plain and TLS
  servers.

## Breach-password check

- **Where:** signup, `POST /account/password` and `POST /reset`, before
  Argon2id hashing. A hit returns `400` with "This password is too common or
  appears in known data breaches. Choose a different password." and changes
  nothing.
- **Range API:** with `--breach-check auto` (default, env `VELITH_BREACH_CHECK`)
  the server computes `c::sha1_hex(password)`, takes the first 5 uppercase hex
  characters, and sends `GET <base>/range/<first5>` over HTTPS using the
  std/http HTTPS client with the shipped CA bundle, optional extra trust PEM
  (`--breach-api-trust`), a short timeout (`--breach-timeout-ms`, default 1500
  ms) and header `add-padding: true`. Default base is
  `https://api.pwnedpasswords.com`; `--breach-api-base` overrides it for tests.
  The returned `SUFFIX:COUNT` lines are compared locally by the remaining 35
  hex characters. Only the 5-character prefix leaves the server; the password
  itself, the suffix and the full hash never leave it. The password is never
  logged.
- **Offline fallback:** a built-in list of about 56 very common passwords
  (exact lowercase match) works with no network and is the whole check under
  `--breach-check offline`. On timeout, connection/TLS error, non-200 or a
  malformed response, the check fails open to that offline list and logs
  `source=offline_fallback`. Logs record only the username and source
  (`api`, `offline`, `offline_fallback`).
- **Privacy shape:** the API operator learns a 5-hex SHA-1 prefix (about one
  in a million hashes) and a coarse request time; it does not learn the
  password, the suffix, the username or whether the password matched. The
  offline list is deliberately small; when the API is unreachable a rare
  breached password can pass.

## Mail worker without holding the queue lock during SMTP I/O

- **Job schema:** `mailq.json` jobs add `lease_until: Int` and `smtp_code:
  Int`. A job can be `pending`, `inflight` or `failed`.
- **Claim, send, record:** each `mailq_flush` claims at most one due job under
  `mailq.json.lock`: it must be due (`next_attempt_at <= now`) and either
  `pending` or `inflight` with `lease_until <= now` (an expired lease). The
  claim sets `status = "inflight"`, `lease_until = now + --mail-lease-ms`
  (default 30000 ms), saves, and releases the lock. The SMTP send runs with no
  queue lock held. The result is recorded by job id under the lock after
  rereading `mailq.json`: success removes the job; if the job was dropped or
  is no longer `inflight` (for example another process reclaimed an expired
  lease), the result is discarded. Failure updates attempts/backoff or marks
  it `failed` and stores `smtp_code` and `last_error`.
- **Crash recovery:** if the process dies while `inflight`, the lease stays on
  disk; after `lease_until` any process sharing the data directory reclaims
  and retries the job.
- **Measured proof:** `scripts/test_hardening.mjs` starts two chat binaries
  on one data directory against a local SMTP server that delays one recipient
  by 1500 ms. While A is in flight on the slow message, B enqueues and
  delivers a second message in about 150 ms; the slow message is delivered
  after its send finishes. A worker killed mid-lease leaves `inflight` on disk
  and another process delivers the job after the lease expires.

## Bounce, permanent failure and admin retry/drop

- **Permanent failure:** SMTP 5xx replies mark the job `failed` and store the
  SMTP code in `smtp_code` and a short reason in `last_error`.
- **DSN parsing:** `--bounce-file` / `VELITH_BOUNCE_FILE` (default
  `<data>/bounce.log`) is an append inbox for returned mail. On enqueue and
  each tick, under the queue lock, the server splits the file into
  blank-line-separated blocks and recognizes a delivery-status notification
  when a block contains `Final-Recipient:` or `Original-Recipient:` plus
  `Action: failed`, `Status:` or `Diagnostic-Code:`. It extracts the address
  after the last `;` on the recipient line and the SMTP code from a `5xx`
  diagnostic/status where present, matches the first non-failed job whose
  lowercased `to` equals that address, sets `status = "failed"`,
  `last_error = "dsn: <status or diagnostic>"` and `smtp_code`, then empties
  the inbox file. Blocks that do not match are ignored and discarded with the
  rest of the file. No outgoing DSN is generated and there is no suppression
  list.
- **Admin controls:** `/admin/mailq` shows each job's id, masked recipient,
  escaped subject, attempts, next attempt, lease, `smtp_code` and last error.
  Failed jobs get **Retry job** (`POST /admin/mailq/retry`, admin + CSRF; resets
  attempts to 0, status to pending, clears error/lease) and **Drop job**
  (`POST /admin/mailq/drop`, admin + CSRF; removes the job). Both audit
  `mail_retry` / `mail_drop`, redirect `303` to `/admin/mailq`, and return 404
  when the id is not found. Non-admin and missing/bad CSRF return 403.
- **Email DNS setup note:** DKIM/SPF/DMARC are configuration at the DNS and
  mail provider, not code that Velith runs. `docs/email.html` documents SPF
  (`v=spf1 include:<provider> -all`), DKIM selector keys published in DNS,
  and DMARC (`_dmarc.example.com`, start `p=none`, then quarantine/reject).

## Origin/Referer check on state-changing POSTs

- **Where:** inside `require_csrf` for every state-changing POST, after the
  CSRF token check. `post_origin_matches` takes `Origin` when present;
  otherwise a present `Referer`. It parses the http/https authority (with or
  without a port) and compares it case-insensitively with the request `Host`
  header. A present value that does not match returns `403 Cross-origin request blocked.` and makes no state change. When both headers are absent the
  request is allowed if the CSRF token is valid (non-browser clients).
- **Tests:** a mismatching Origin on resend, password change and other POSTs
  returns 403 with no change; a mismatching Referer with Origin absent returns
  403; a matching Origin or matching Referer is allowed; absent both with a
  valid CSRF token is allowed.

## Admin role UI

- `/admin` renders each account row with `admin_accounts_html(state, csrf,
  viewer)`. Accounts named by `--admin`/`--admin-file` show `· role fixed (--admin)`; the signed-in viewer's own row shows `· your role (cannot change here)`; regular accounts keep Make admin/user forms. `POST /admin/role`
  refuses self-changes and configured `--admin` accounts with 400, including
  when another admin attempts the demotion, and audits `role_change` for
  accepted changes.

## Settings added in v0.52.0

`--mail-lease-ms` / `VELITH_MAIL_LEASE_MS` (30000), `--bounce-file` /
`VELITH_BOUNCE_FILE` (`<data>/bounce.log`), `--unverified-expire-days` /
`VELITH_UNVERIFIED_EXPIRE_DAYS` (7), `--breach-check auto|offline` /
`VELITH_BREACH_CHECK` (`auto`), `--breach-api-base` /
`VELITH_BREACH_API_BASE`, `--breach-api-trust` / `VELITH_BREACH_API_TRUST`,
`--breach-timeout-ms` / `VELITH_BREACH_TIMEOUT_MS` (1500),
`--allow-unverified-chat` / `VELITH_ALLOW_UNVERIFIED_CHAT` (off; test only).

## Tests

`scripts/test_hardening.mjs` (72 checks): verified gate default (check-inbox
page, masked address, `/account` allowed, WS 403, verified WS 101, resend CSRF
and Origin checks, generic answer, audit event, 7-day expiry login block and
audit); breach check offline list rejections at signup/change/reset with no
state change and no password in audit, a local HTTPS range server proving the
request path is only `/range/<5 hex>` and suffix matching is local, unreachable
API failing open to the offline list; two-process slow SMTP concurrency
(second message delivered in about 150 ms while the first is delayed 1500 ms)
and expired lease retry after killing a worker; DSN bounce marking a job failed
with `smtp_code=550` and `last_error=dsn: 5.1.1`, inbox emptied, admin
retry/drop with CSRF and audit, fixed `--admin`/self role labels and refusal to
demote self or a configured admin; mismatching Origin/Referer 403 and
matching/absent-with-CSRF allowed. Existing suites keep their checks
(`test_ops` 122, `test_email` 83, `test_2fa` 74, `test_auth` 205,
`test_security` 271, `test_persist` 42, `test_ws` 51).

## Honest limits

- The verified gate blocks chat pages and the WebSocket handshake, but an
  unverified account can still open account settings and resend verification
  within limits; anyone with the mailbox can verify or reset.
- The breach check fails open to a small offline list when the API is
  unreachable; a rare breached password can pass during an outage. The API
  operator sees a 5-hex SHA-1 prefix.
- Incoming bounces must be appended to `--bounce-file` by the mail transport;
  Velith does not speak IMAP/POP or generate DSNs. There is no suppression
  list; a dropped job is gone. The queue file stores bodies.
- Origin/Referer checks are defense in depth; a same-origin XSS bug can still
  read the CSRF token. Non-browser clients without either header are allowed
  with a valid token.
- The audit log remains local; a hash chain catches edits, but it is not tamper-evident against truncation of the tail. Configured `--admin`
  accounts are fixed by design. DKIM/SPF/DMARC are provider/DNS setup.
