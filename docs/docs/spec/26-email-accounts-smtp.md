# 26. Email accounts, std/smtp and encrypted TOTP secrets (v0.50.0)

Status: **Implemented** in v0.50.0 (D-0076, D-0077, D-0078). This chapter covers
the native SMTP client and file transport in `std/smtp`, email verification,
password reset and change email in the chat server, and AES-256-GCM
encryption of TOTP secrets at rest with plaintext migration. The account,
session, moderation, Argon2id and 2FA rules from chapters 23–25 stay in force.

## `std/smtp` (native only)

- `stdlib/smtp.vel` is the public module. Records: `SmtpError { kind, code,
  transient, message }`, `SmtpConfig { transport, host, port, security,
  username, password, from, server_name, trust_path, timeout_ms,
  allow_insecure, file_path }`, `SmtpMessage { from, to, subject, text,
  message_id, date }` and `SmtpResult { ok, error, transport, accepted, reply,
  transcript, message }`. Functions: `smtp_error_text`, `smtp_config_default`,
  `smtp_build_message`, `smtp_send`.
- **Transports:** `transport = "smtp"` sends over the network; `transport =
  "file"` appends the built message bytes to `file_path` between
  `--- velith smtp file message ---` separators and never connects. The file
  transport is the default development/test sink and has no mail account
  requirement.
- **TLS:** implicit TLS (port 465) wraps the TCP connection with the existing
  `std/tls_client` before the greeting. STARTTLS (port 587) reads the greeting,
  sends EHLO, requires STARTTLS in the EHLO capability list, upgrades the
  existing socket with `tls_client::tls_client_upgrade(fd, opts)`, and sends
  EHLO again inside TLS before AUTH. Both modes use the shipped CA bundle,
  verify the full certificate chain and match the certificate hostname against
  `server_name` (the host by default); `trust_path` adds an extra PEM trust
  anchor. Plaintext delivery is refused unless `allow_insecure` is explicitly
  true (config flag, not a silent fallback).
- **Protocol:** reads the 220 greeting, EHLO with capability parsing,
  STARTTLS upgrade when requested, AUTH PLAIN (and LOGIN when advertised),
  MAIL FROM, RCPT TO, DATA, QUIT. Replies are parsed as multiline SMTP
  replies with validated 3-digit codes. Read and write use `timeout_ms`
  (default 10000 ms).
- **Typed errors:** `SmtpError.kind` separates `connect`, `timeout`, `tls`,
  `auth`, `recipient`, `protocol`, `message` and `other` failures; `code` is
  the SMTP reply code when one exists; `transient` is true for 4xx replies and
  false for permanent 5xx replies and local validation failures;
  `smtp_error_text` formats a readable line without hiding the category.
- **Message builder:** `smtp::message(from, to, subject, text)` (and
  `smtp_build_message`) builds `From`, `To`, `Subject`, `Date`, `Message-ID`,
  `MIME-Version: 1.0` and `Content-Type: text/plain; charset=utf-8` with CRLF
  line endings. Any `\r` or `\n` in a header value (From, To, Subject,
  Message-ID, Date) is rejected as a header-injection error, not stripped.
  Body lines that begin with `.` are dot-stuffed on the wire; DATA ends with
  CRLF `.` CRLF.
- **Wasm:** mail is native only. A Wasm build that reaches `smtp_send` fails
  with **E0401** with a clear message that SMTP works only in native builds.
- **Chat server configuration:** `--mail-transport file|smtp` /
  `VELITH_MAIL_TRANSPORT` (file default; smtp when a host is set),
  `--mail-file` / `VELITH_MAIL_FILE` (default `<data>/mail.log`),
  `--smtp-host`, `--smtp-port` (465 for implicit, otherwise 587),
  `--smtp-security implicit|starttls`, `--smtp-user`, `--smtp-password`,
  `--smtp-from` (default `no-reply@velith.local`), `--smtp-server-name`,
  `--smtp-trust`, `--smtp-timeout-ms`, `--smtp-allow-insecure` /
  `VELITH_SMTP_INSECURE=1`, and `--base-url` / `VELITH_BASE_URL` (links use the
  request host and scheme when unset). Matching `VELITH_SMTP_*` environment
  variables exist for the SMTP fields.

## Email verification, reset and change email

- **Account schema:** `users.json` version 5 adds `email`, `email_verified`
  and `pending_email`. Emails are trimmed, validated and stored lowercased;
  they are never shown to other users. Legacy records default to empty email
  and unverified.
- **Tokens:** `EmailToken { token_hash, kind, username, email, expires_at }`
  lives in `ChatState.email_tokens` (in-memory, single process). Kinds are
  `verify` and `reset`. Raw tokens are 32 random bytes base64url (43 chars);
  only the SHA-256 hex digest is stored. Lookup compares digests in constant
  time, checks expiry, kind, username and target email, and consumes the token
  on success. Issuing a token prunes expired entries and revokes the previous
  token of the same kind for that user.
- **Signup:** the form collects username, email and password. Missing or
  invalid email gets 400; the generic 200 answer for free and taken names is
  unchanged apart from its wording (“…check your email to verify it.”). A new
  account starts `email_verified = false`, can log in, and sees a clear
  “Verify your email.” state on `/account` with resend and change-email
  forms. Signup issues a 24-hour `verify` token and mails
  `<base>/verify-email?token=…`.
- **Verification confirm page:** `GET /verify-email?token=…` only looks up the
  token and renders a confirm page containing the raw token in a hidden field
  and the session's CSRF token; it does not consume or verify. A mail scanner
  following the link changes nothing. `POST /verify-email` checks CSRF, looks
  up and consumes the token, and marks `email_verified = true` only when the
  token is bound to the account and to its current target email. Reuse or
  expiry returns 400 “invalid or expired”.
- **Resend:** `POST /account/email/resend` (signed in, CSRF) issues a fresh
  verification token and mail for the pending address if one exists,
  otherwise the current address. Shared limits: 5 resends per 15 minutes per
  IP and 3 per 15 minutes per user; over the user limit returns 429 with
  `Retry-After`.
- **Change email:** `POST /account/email` (signed in, CSRF) validates the new
  address, stores it in `pending_email`, sets `email_verified = false` and
  keeps the old `email` until confirmation. This invalidates the old
  verification and mails a 24-hour link only to the new address. Confirming
  that link moves the new address into `email`, clears `pending_email` and
  sets verified. Shared limit: 5 requests per 15 minutes per IP.
- **Password reset:** `GET /forgot` renders a CSRF form; `POST /forgot`
  always returns the same generic 200 message for known and unknown usernames
  (no account enumeration) and sends no mail for unknown users. Shared limits:
  5 attempts per 15 minutes per IP and 5 per 15 minutes per username, with
  429 and `Retry-After`. Existing sessions and mail go only through the stored
  address. A reset token is valid for 60 minutes, single use, hashed at rest,
  bound to account and email. `GET /reset?token=…` renders the new-password
  form (or 400); `POST /reset` checks CSRF and token, applies the signup
  password rules (8–128 characters, confirmation match) and Argon2id, then
  destroys every session for the user (including the old browser session) and
  creates a fresh guest session with a new CSRF cookie. The old password stops
  working, the new password logs in, and the used token is refused.
- **Logs:** mail sends log `chat: mail sent to <masked> transport=... subject=...`
  and failures log `chat: mail send failed to <masked>: smtp: ...`; masked
  addresses look like `a***@example.com`. Logs never contain raw tokens,
  passwords, SMTP passwords, mail bodies or the TOTP key. Other lines:
  `chat: verification email sent to <masked> user=…`,
  `chat: email verified user=…`, `chat: email change verification sent to <masked> user=…`,
  `chat: password reset requested for <username>` (for existing users with an
  email; unknown usernames log `chat: password reset requested for unknown
  username`), and
  `chat: password reset completed user=… sessions_revoked=N`.
- **Mailer logging in the file transport:** the raw message (including the
  link and token) is appended to the mail file, because that file is the
  development/test sink. It must be treated like a mailbox and kept out of
  logs and repositories.

## TOTP secrets encrypted at rest

- Encrypted format: `enc:v1:<base64(nonce(12) || ciphertext || tag(16))>`.
  AES-256-GCM with a fresh random nonce per encryption and the account name
  bytes as AAD, so moving a ciphertext to another account fails tag
  verification.
- **Key file:** 32 random bytes from the runtime CSPRNG, written as 64 hex
  chars plus newline, mode 600 via the new `io::chmod_file(path, mode)`
  builtin (native runtime `vel_io_try_chmod_file`). Path defaults to
  `<data>/totp.key`, overridable with `--totp-key` or `VELITH_TOTP_KEY`.
  Generated on first run when absent. The key is never logged; startup logs
  only the path and that TOTP secrets are encrypted at rest.
- **Migration on load:** after `load_accounts`, `migrate_totp_secrets(state)`
  encrypts any plaintext `totp_secret` or `totp_pending`, saves `users.json`
  atomically and logs
  `chat: migrated N plaintext TOTP secret(s) to encrypted form` without
  secrets. Pending and enabled secrets, QR display, confirm, disable and both
  login paths use the decrypted value in memory only.
- **Backup and rotation:** back up `<data>/totp.key` together with
  `users.json` in the same protected place; a `users.json` backup without the
  key cannot decrypt TOTP secrets. To rotate, stop the server, back up both
  files, decrypt each `enc:v1:` value with the old key and account AAD,
  re-encrypt with a new 32-byte key written mode 600, and start the server.
  There is no automatic rotation command or KMS/HSM integration yet.
- **Key-loss lockout:** losing the key makes enabled TOTP secrets
  undecryptable; those accounts cannot complete the code step or disable 2FA
  with a code. Recovery codes still work for login and disable where the user
  holds them, and password reset does not remove 2FA. There is no admin key
  recovery or forced 2FA reset. This limitation is documented in the docs and
  logs fail closed without printing secrets.

## Honest limits

- **No bounce handling:** no DSN parsing, bounce mailbox, retry tracking or
  suppression list. Immediate SMTP errors are reported to the caller; later
  bounces are invisible.
- **No DKIM or SPF advice beyond a note:** Velith does not sign mail or query
  DNS. Configure SPF, DKIM and DMARC at your DNS and mail provider; otherwise
  receivers may reject or spam-folder verification and reset links. `std/smtp`
  is a submission client, not an MTA.
- **Queue and shared token store (updated in v0.51.0):** outgoing mail is now
  persisted in locked `<data>/mailq.json` and retried from the serve-loop tick
  with exponential backoff (permanent 5xx failed and not retried; queue caps);
  verification and reset tokens live in locked `<data>/tokens.json` as SHA-256
  hashes, shared by processes, pruned/capped and consumed under lock so exactly
  one request wins. Since v0.52 the queue worker claims one job under an
  inflight lease so SMTP I/O does not hold the queue lock; the queue and
  file transport still store bodies or raw links; see chapter 27.
- **Mailbox trust:** anyone who controls the mailbox can confirm an address
  or reset the password and take over the account. Since v0.53 a warning mail
  goes to the old address when a signed-in user requests an email change (it
  names the new address and has no token; a compromised mailbox can still
  confirm or reset); sessions can be listed and revoked at
  `/account/sessions`, and an admin can reset 2FA (chapter 27).
- **Remaining account limits:** no phone/SMS fallback, passkeys/WebAuthn were added later in v0.53 (chapter 29),
  no breach-password check, no appeal flow, and the local audit log is
  hash-chained since v0.53 so edits break the chain and `velith audit-verify` reports them, but still a local file that is not tamper-evident against truncation of the tail; a stolen session cookie works until logout or expiry.
- **TOTP key co-location:** the key file sits on the same server as
  `users.json`; stealing both exposes TOTP secrets. A stolen `users.json`
  alone no longer does.

## Tests and measured results

- `scripts/test_smtp.mjs` (`npm --prefix compiler run test:smtp`) — **57
  checks**: local Node SMTP server with a generated test certificate;
  implicit TLS, STARTTLS upgrade, AUTH PLAIN accept and reject, dot-stuffed
  body, refused header injection, CRLF/message headers, typed transient 4xx
  and permanent 5xx errors, timeout, file transport and Wasm E0401. Summary:
  `smtp: 57 checks; STARTTLS, implicit TLS, auth, dot-stuffing, header
  injection, typed transient/permanent errors and file transport verified`.
- `scripts/test_email.mjs` (`test:email`) — **92 checks**: real chat server
  with file transport covering signup 200, lowercased email and users.json v5,
  verification GET 200 (not consumed) and POST 200 (CSRF required, single
  use), change email pending and verified at the new address, old verification
  invalidated, resend 429 on the fourth user attempt with Retry-After, forgot
  generic answer for known and unknown usernames and sixth attempt 429, reset
  GET/POST with CSRF/short/mismatch refusals, Argon2id hash, revoked older
  session, fresh guest cookie and rotated CSRF, single-use reset token, old
  password 401 and new password 303 login, masked logs without tokens or
  passwords, and mode-600 TOTP key. Cycle summary: `signup 200 -> verify GET
  200 -> verify POST 200 -> change email 200 -> forgot 200 -> reset GET 200 ->
  reset POST 200 -> login 303`.
  Real captured output is stored in `examples/chat-server/email-transcript.txt`
  (`cycle signup 200 -> verify GET/POST 200 -> change email 200 -> forgot 200
  -> reset GET/POST 200 -> login 303` with masked logs).
- `scripts/test_2fa.mjs` — **74 checks**: adds AES-256-GCM decryption with the
  key file and account AAD, wrong-AAD failure, key file mode 600, pending and
  enabled secrets encrypted in users.json, logs without key or secret, and
  migration of a planted plaintext secret after restart with a regenerated
  key.
- Updated suites: `test_auth` 205 checks (signup with email), `test_security`
  271 checks (new token pages carry the security headers, users.json v5),
  `test_persist` 42, `test_ws` 51. `compiler/tests/v050.test.ts` covers the
  file layout, wiring and docs; `npm test` includes `test_smtp` and
  `test_email`.
- Docs: `docs/email.html` (rail design, settings, protected-vs-not table,
  honest limits), `docs/auth.html` updates, this chapter and its mirror.
  Every docs page with a table, including the two tables on `email.html`, is
  checked by `check_site` and re-checked at 390 px.
