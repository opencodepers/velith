# 27. Operations: shared tokens, mail queue, audit, sessions and admin reset (v0.51.0)

Status: **Implemented** in v0.51.0 (D-0079, D-0080, D-0081, D-0082). This
chapter covers the chat server's multi-process safety and operational record:
the shared token store, the durable outgoing mail queue, the local audit log,
per-device session management, and admin 2FA reset and role change. Shared
chat history and live fan-out between processes on one host are described in
chapter 32 (v0.56.0).

## Shared durable token store

- **Location and format:** `<data>/tokens.json` stores
  `{"version":1,"tokens":[{"token_hash":"<sha256 hex>","kind":"verify|reset","username":"...","email":"...","expires_at":<ms>}]}`.
  Only the SHA-256 hex digest of the raw 32-byte base64url token is written;
  the raw token exists in memory, the email link, and the mail queue/file
  transport, never in `tokens.json`.
- **Locking and atomic write:** every operation takes
  `tokens.json.lock` with `io::lock_file(..., 2000)`, reads under the lock,
  prunes entries where `expires_at <= now`, caps the list at 512 entries
  (dropping the entries that expire soonest), and writes `tokens.json.tmp`
  followed by `io::rename_file` over `tokens.json`.
- **Load and cap:** startup `init_tokens` loads, prunes and rewrites the file
  and logs only the number of pending links. Any load also prunes and caps in
  memory before the operation writes.
- **Single use:** `token_find` is a non-consuming lookup used by GET pages and
  pre-validation. `token_consume` takes the lock, finds the matching digest in
  constant time (kind and expiry checked), removes it, saves, and returns the
  token record. Only the caller that removes it wins; every other caller gets
  `400 Reset link invalid` or `400 Verification link invalid`. Issuing a token
  revokes the previous token of the same kind for that user.
- **Restart:** pending links stay valid until `expires_at`; tests start two
  chat binaries on one data directory, issue in A, consume in B, confirm A
  gets 400 and both read an empty store, restart B and consume another pending
  link, and race A and B on one token with exactly one 200.

## Durable mail queue and worker tick

- **HTTP/HTTPS tick hook:** `http::Server` and `http::HttpsServer` gain
  `struct Tick { interval_ms: Int, handler: fn() -> Unit }` and
  `on_tick(interval_ms, handler)`. Both serve loops track the last run time
  per tick and call the handler when due, reusing the existing 100 ms poll
  loop. The chat server registers `mail_tick` at `--mail-tick-ms` (default
  1000 ms). `std/http` stays single-threaded.
- **Queue file:** `<data>/mailq.json` stores
  `{"version":1,"jobs":[{"id","to","subject","body","created_at","attempts","next_attempt_at","status","last_error"}]}`.
  It is guarded by `mailq.json.lock` and written atomically tmp + rename.
  Jobs exist only on disk, so they persist across restarts.
- **Enqueue:** signup, resend, forgot/reset and email change call `send_mail`,
  which enqueues and then tries one flush. `--mail-max-jobs` (default 200) and
  `--mail-max-bytes` (default 2,000,000) cap the queue: when full, the new
  message is dropped and one log line names the subject, with no recipient
  body or token.
- **Flush and retry:** due pending jobs are sent with `smtp::smtp_send`.
  Success removes the job and logs the masked recipient, attempt count and
  subject. Failure increments `attempts`, records a short `last_error`, and:
  - transient errors (SMTP 4xx and connection/read timeout errors) reschedule
    at `now + base * 5^(attempts-1)`, base `--mail-retry-base-ms` (default
    60000): 1 m, 5 m, 25 m, 125 m; when `attempts >= --mail-max-attempts`
    (default 5) the job becomes `failed`;
  - permanent errors (5xx and other non-transient failures) become `failed`
    immediately and are skipped on later ticks.
- **Logs:** a queued/delivered/failed line contains only masked recipient,
  subject, attempt count and error text — never the body, token or password.
  `mailq.json` itself stores the body because delivery needs it; the data
  directory must be protected.
- **Inspection:** admin-only `GET /admin/mailq` shows pending/failed/total
  counts and each job's status, masked recipient, escaped subject, attempts,
  next attempt time and last error.

## Local audit log

- **File:** `<data>/audit.jsonl`, one JSON object per line:
  `{"ts":<ms>,"event":"...","actor":"...","target":"...","detail":"..."}`.
  Writes take `audit.jsonl.lock` and append with `io::append_file`. It is not
  stored in `users.json`.
- **Events:** `signup`, `email_verified`, `email_change_requested`,
  `email_verification_resent`, `login_success`, `login_failure` (reason
  classes `bad_password`, `rate_limited`, `banned`, `bad_2fa_code`),
  `2fa_enrolled`, `2fa_disabled`, `2fa_failed`, `password_reset_requested`,
  `password_reset_completed`, `password_change`, `session_revoked`, `ban`,
  `unban`, `account_delete`, `message_delete`, `admin_2fa_reset`,
  `role_change`.
- **No secrets:** passwords, raw verification/reset tokens, TOTP secrets,
  recovery codes and message bodies are not written. Email addresses in
  details are masked with `mask_email` (`a***@example.com`); actor and target
  are usernames or admin usernames.
- **Rotation:** before appending, if the existing file is at least
  `--audit-max-bytes` (default 1,048,576) the server removes an old `.1`,
  renames `audit.jsonl` to `audit.jsonl.1`, then appends to a fresh
  `audit.jsonl`. There is never more than one rotated file.
- **Admin page:** `GET /admin/audit` requires an admin session, renders the
  last 100 events with every field escaped, and states that the log is local,
  editable by whoever has the file; later v0.53 added a hash chain that catches edits, but it is still **not tamper-evident against truncation of the tail**.

## Per-device sessions

- **Schema:** `auth::Session` and `sessions.json` session entries add
  `user_agent: String`, holding only a short family label from
  `ua_family(request)` (Firefox, Chrome, Edge, Safari, curl, Python, Node,
  other, unknown). Legacy rows default to empty.
- **Listing:** signed-in `GET /account/sessions` shows each active session's
  created time, last seen time, device family, and a **this session** marker
  derived from the SHA-256 hash of the current session cookie. The account
  page links to it.
- **Revoke:** `POST /account/sessions/revoke` requires the session CSRF token
  and a `session_id` (the stored hashed id). The store removes that session
  only when it belongs to the signed-in account, removes pending 2FA guest
  challenges whose `pending_user` is that account, audits `session_revoked`
  and logs a short id. Revoking the current session clears its cookie and
  redirects to `/login`; a missing/foreign session gets 404. Logout everywhere
  and password change/reset also drop pending 2FA challenges.

## Admin 2FA reset and role change

- **Reset 2FA:** `POST /admin/2fa-reset` requires an admin session and CSRF,
  accepts one `username`, clears `totp_enabled`, `totp_secret`, `totp_pending`,
  `totp_last_step` (to -1) and `recovery_hashes`, saves `users.json`, revokes
  all sessions and pending 2FA challenges for that user, audits
  `admin_2fa_reset`, and redirects to `/admin`. It is the recovery path when
  the authenticator or `<data>/totp.key` is lost.
- **Role change:** `POST /admin/role` requires admin and CSRF and accepts
  `username` and `role=admin|user`. Self-changes and accounts listed through
  `--admin`/`--admin-file` are refused (400); regular accounts are updated and
  the change is audited as `role_change` with old and new role. Both forms are
  on `/admin`.
- **Honest limits:** the audit log is a local file; v0.53 added a hash chain that catches edits, but it is not tamper-evident against truncation of the tail;
  the queue is one locked file; since v0.52 the worker claims one job under an
  inflight lease so SMTP I/O does not hold the queue lock; the queue stores
  bodies; configured admins stay fixed; no appeal flow, no outgoing DSN
  generation (incoming bounces use --bounce-file), SPF/DMARC stay DNS/provider
  setup while Velith signs DKIM, passkeys were added in v0.53, and there is no
  remote log shipping.

## Settings added in v0.51.0

`--mail-retry-base-ms` / `VELITH_MAIL_RETRY_BASE_MS` (60000),
`--mail-max-attempts` / `VELITH_MAIL_MAX_ATTEMPTS` (5), `--mail-max-jobs`
(200), `--mail-max-bytes` (2000000), `--mail-tick-ms` / `VELITH_MAIL_TICK_MS`
(1000), `--audit-max-bytes` / `VELITH_AUDIT_MAX_BYTES` (1048576).

## Tests

`scripts/test_ops.mjs` (122 checks): shared tokens with two chat processes
(issue/consume/reuse, both see disappearance, restart persistence, concurrent
single win, prune and 512 cap on load); mail queue with a local controllable
SMTP server (451 then accept retry, restart delivery, permanent 550 failed and
not retried, job cap drop, admin `/admin/mailq` masked recipients/counts/last
error); audit events and no secrets, admin-only escaped `/admin/audit` with a
local/not-tamper-evident note, single `.1` rotation; per-device session list,
CSRF revoke, current-session cookie clearing and pending 2FA drop; admin 2FA
reset, role change, ban/unban, message delete and account delete.
