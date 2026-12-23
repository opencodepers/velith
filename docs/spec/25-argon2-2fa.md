# 25. Argon2id passwords, TOTP two-factor auth and the docs table fix (v0.49.0)

Status: **Implemented** in v0.49.0 (D-0073, D-0074, D-0075). This chapter covers
Argon2id password hashing with PBKDF2 migration, TOTP two-factor authentication
with recovery codes and a pure-Velith QR renderer, and the phone layout fix for
check tables (including the new `check_site` rule that keeps table cells
readable). The account, session and moderation rules from chapters 23 and 24
stay in force.

## Argon2id v1.3 (RFC 9106)

- New native runtime function `vel_crypto_argon2_native` in
  `compiler/src/c_runtime.ts`, exposed as `crypto::argon2_native` in
  `compiler/src/crypto.ts` and dispatched in the C code generator. It
  implements Blake2b, the Argon2 variable-length hash `H'`, and all three
  variants: Argon2d (0), Argon2i (1) and Argon2id (2). Inputs are password
  bytes, salt bytes, secret bytes, associated-data bytes, memory in KiB,
  iterations, parallelism, tag length and variant; invalid parameters return
  an error instead of hashing.
- Parameters are real memory cost, iterations and parallelism (not a fixed
  loop). RFC 9106 section 5 vectors with the 32-byte password `0x01`, 16-byte
  salt `0x02`, 8-byte secret `0x03`, 12-byte associated data `0x04`, m=32 KiB,
  t=3, p=4 and a 32-byte tag match: Argon2id
  `0d640df58d78766c08c037a34a8b53c9d01ef0452d75b65eb52520e96b01e659`, Argon2i
  `c814d9d1dc7f37aa13f0d77f2494bda1c8de6b016dd388d29952a4c4672b6ce8`, Argon2d
  `512b391b6f1162975371d30919734294f868e3be3984f3c1a13a4db9fabe4acb`.
  Reference argon2-cffi 25.1.0 known answers for `password`/`somesalt` also
  match: m=65536 t=3 p=1 Argon2id
  `9e8789c8b42834220afc00085ac73acc308651216994abbfddd69b2592032efd`, t=2
  `09316115d5cf24ed5a15a31a3ba326e5cf32edc24702987c02b6566f61913cf7`, plus
  m=32768 p=4 id, p=1 i/d and a 16-byte tag.
- `stdlib/argon2.vel` is the public module. New records are always Argon2id
  with default cost **m=65536 KiB (64 MiB), t=3, p=1**, a 16-byte random salt
  and a 32-byte tag, encoded as an unpadded-base64 PHC string:
  `$argon2id$v=19$m=65536,t=3,p=1$<22-char salt>$<43-char hash>`.
  `parse_phc` checks the variant, version `v=19`, the three integer
  parameters, base64 characters, and salt/tag length ranges. Argon2i and
  argon2d records verify and report `needs_rehash=true` so they are rewritten
  as Argon2id on the next login.
- `hash_password_params` and `hash_raw` expose explicit parameters for tests
  and offline tools. Empty secrets/associated data are used for password
  records. Verification compares tags with `crypto::constant_time_eq`; a
  wrong password is `ok=false` and never asks for a rehash.
- Measured on this build machine (native C, single-threaded p=1): about
  **140–190 ms per hash** at the default cost (136 ms average of three warm
  hashes in `test:argon2`; 176–185 ms for single cold runs). Peak RSS for one
  hash was **66,816 KiB** (the 64 MiB matrix plus the small runtime). Verification
  does the same work as hashing. A stolen `users.json` gives an attacker
  offline guesses at roughly 5–7 guesses/second per CPU core, each needing
  64 MiB; GPU/ASIC farms gain far less than against PBKDF2, but weak or reused
  passwords still fall.
- `stdlib/auth.vel` now defaults `hash_password` to Argon2id. `verify_password`
  dispatches `$argon2...` records to `std/argon2` and older
  `pbkdf2-sha256$...` records to `std/crypto` PBKDF2. Every PBKDF2 record,
  including the former 210000-iteration default, verifies and returns
  `needs_rehash=true` after a correct password; the chat server rewrites it to
  an Argon2id record on that login. The dummy record for unknown usernames is
  an Argon2id PHC string so timing stays close. No CLI `hash-password` command
  was added; `test:argon2` and `hash_password_params` cover the same ground.
- Wasm: like PBKDF2 and `crypto::random_bytes`, Argon2 is native-only. A Wasm
  build that uses it fails with **E0401** explaining that it works only in
  native builds.

## TOTP (RFC 6238), HMAC-SHA1 and QR

- `std/crypto` gains SHA-1 and HMAC-SHA1 (and hex/byte helpers) alongside the
  existing SHA-256 and HMAC-SHA256. SHA-1 matches the FIPS 180-1 vectors
  (`""`, `"abc"`, the two-block sentence) and HMAC-SHA1 matches RFC 2202
  vector 1 (`b6173186...`) and vector 2 (`effcdf6a...`).
- `stdlib/totp.vel` is pure Velith except `generate_secret` /
  `generate_recovery_codes`, which call `crypto::random_bytes` (native only).
  It provides base32 encode/decode (RFC 4648 alphabet, case-insensitive,
  ignores spaces/hyphens, rejects bad characters and non-zero trailing bits),
  HOTP dynamic truncation, TOTP for SHA1 and SHA256 at 6–8 digits and any
  period, the `otpauth://` URI builder (`SHA1`/`SHA256`, issuer and account
  URL-encoded, `secret`, `issuer`, `algorithm`, `digits`, `period`), and
  recovery-code helpers.
- TOTP matches the RFC 6238 SHA-1 8-digit vectors at times 59, 1111111109,
  1111111111, 1234567890, 2000000000 and 20000000000 (`94287082`, `07081804`,
  `14050471`, `89005924`, `69279037`, `65353130`; 6-digit common codes
  `287082`, `081804`, `005924`) and the SHA-256 vectors (`46119246`,
  `68084774`, `67062674`, `91819424`, `90698825`, `77737706`).
- `verify_code(secret, code, timestamp_secs, period, digits, algorithm,
  last_step)` accepts only the current step and +/-1 step of clock skew. Each
  account stores `totp_last_step`; steps at or before the last accepted step
  are skipped, so a code already used for that account is refused even inside
  the skew window. Wrong length, non-digits and bad base32 are refused without
  changing state.
- Enrolment secrets are 20 random bytes (160 bits), 32 base32 characters.
- `stdlib/qr.vel` is a real QR byte-mode encoder written in Velith: ECC level
  M, versions 1–9 (up to 180 bytes), all 8 masks scored by the standard
  penalty rules, and an SVG renderer `qr_svg(text, scale, border)` that draws
  one path command per black module with a white background and quiet zone.
  No external image service or network call is used. `test:totp` compares the
  mask-0 41×41 matrix for the Velith otpauth URI with a known-good Python
  `qrcode` fixture embedded in the test. During development, jsQR decoded both
  the auto-mask matrix and the parsed SVG back to the exact same otpauth URI;
  the committed test runs offline with the fixture and checks that the SVG has
  every black module of the matrix.
- Recovery codes are 10 random bytes formatted as `xxxx-xxxx-xxxx-xxxx`
  base32 (80 bits), generated in a batch of 10 at enrolment and shown once.
  Only the hash
  `sha256("velith-recovery:" + lower(username) + ":" + normalize(code))` is
  stored, where normalize upper-cases and drops spaces/hyphens. The lookup
  compares digest bytes in constant time and returns the hash index so the
  caller removes it after use. A salted SHA-256 is used because each recovery
  code has 80 bits of random entropy, not a human-chosen password.

## Chat server 2FA flow (v0.49)

- `users.json` schema version 4 keeps accounts plus `totp_enabled`,
  `totp_secret`, `totp_pending`, `totp_last_step` and `recovery_hashes`.
  Legacy records default to disabled, empty secret/pending, `last_step = -1`
  and no recovery hashes. `sessions.json` entries carry `pending_user` and
  `pending_expires`; legacy entries default to empty/0.
- `GET /account/2fa` (signed in): when 2FA is off, creates a pending secret if
  there is none, saves it, and shows the secret, `<img src="/account/2fa/qr.svg">`
  and a confirm form. `GET /account/2fa/qr.svg` (signed in, pending secret
  required) returns `image/svg+xml` with the otpauth URI QR. When 2FA is on,
  the page shows the enabled state, unused recovery code count and the disable
  form.
- `POST /account/2fa` verifies the CSRF token and a code against the pending
  secret. Wrong codes return 401 and change nothing. Success moves the pending
  secret to `totp_secret`, clears `totp_pending`, records `totp_last_step`,
  generates 10 recovery codes, stores only their hashes, and returns the
  recovery page once with the plaintext codes. A second confirm on an enabled
  account shows the enabled page without issuing new codes.
- `POST /account/2fa/disable` requires the CSRF token, the account password
  (Argon2id/PBKDF2 verify) and a current TOTP code or an unused recovery code.
  A wrong password or wrong code returns 403 and leaves 2FA on. A recovery
  code used for disable is consumed. Success clears enabled, secret, pending,
  resets `last_step` to -1 and removes recovery hashes.
- Two-step login: after a correct password on an enabled account (and after
  the banned check, before creating a full session or calling
  `rate_login_success`), the server creates a guest session with
  `pending_user = username` and `pending_expires = now + 300000` and sets a
  separate `velith_2fa` cookie (HttpOnly, SameSite=Lax, Secure on TLS,
  Max-Age=300). The code form uses that pending session's CSRF token. A
  pending token is still a guest session: using it as `velith_session` cannot
  open `/account` or post as the user.
- `GET /login/2fa` shows the code form when the pending cookie is valid,
  otherwise redirects to `/login`. `POST /login/2fa` checks the pending
  session, CSRF token, the shared per-IP login-attempt limit (20/60 s) and the
  login lockout (5 failures/15 min) before checking the code against TOTP with
  the account's `totp_last_step` or against the recovery hashes. A wrong code
  calls `rate_login_failure` on the shared `login-ip:` and `login-user:` keys,
  returns 401 with a fresh pending cookie, or 429 with `Retry-After`, destroys
  the pending session and clears the pending cookie when locked. Success
  updates `last_step` (or removes the used recovery hash), saves the account,
  destroys the pending session, creates a full session, calls
  `rate_login_success`, logs `chat: login 2fa ok user=<name> mode=totp|recovery`
  (and `chat: login ok user=<name>`), and returns 303 `/` with a new
  `velith_session` cookie (Max-Age for the session lifetime) and a cleared
  `velith_2fa` cookie.
- Clear logs: `chat: 2fa enrolment started user=...`,
  `chat: 2fa confirm rejected user=...`,
  `chat: 2fa enabled user=... recovery_codes=10`,
  `chat: 2fa disable rejected user=...`,
  `chat: 2fa disabled user=... mode=totp|recovery`,
  `chat: login password ok, 2fa required user=... ip=...`,
  `chat: login 2fa failed user=... ip=... failures_left=...`,
  `chat: login 2fa locked user=... ip=... retry_after=...s`. Secrets,
  recovery codes, one-time codes, passwords and pending cookie tokens are
  never logged.
- New pages use the rail stylesheet `/app.css` only; no inline script or
  style attribute. The account page links to `/account/2fa`; the admin page
  states current recovery paths (email verification, password reset, passkeys,
  admin 2FA reset) and the true remaining limits (no appeal flow, no SMS
  fallback, no built-in remote audit upload; local signed anchors exist and must be copied off-machine).

## Docs table squeeze fix and `check_site` rule

- `docs/style.css`: `.table-wrap table` now has `min-width: 520px`, so a
  regular table scrolls horizontally inside its `.table-wrap` instead of
  squeezing a column below readable width. Under 620 px, a table with
  `class="stack-mobile"` becomes one card per row: the `<thead>` is hidden,
  each `<td>` is a block with a `::before` label from `data-label`, and the
  table clears its minimum width (`min-width: 0`).
- `docs/auth.html`'s "What is protected now, what is still not" table uses
  `stack-mobile` with a `data-label` on all 24 body cells, so the long CSP
  value and every check read as cards on a phone; wider screens keep the
  three-column table inside the scroller.
- `scripts/check_site.mjs` enforces this on every docs page with a `<table>`:
  the base `.table-wrap table` rule must carry `min-width >= 480px`; the
  stack-mobile phone rules (`min-width: 0`, `td::before` with
  `content: attr(data-label)`, inside `@media (max-width: 620px)`) must exist;
  every `stack-mobile` table must have at least one body cell, a `<thead>`,
  and a non-empty `data-label` on every `<td>`; any other table must keep the
  readable minimum via the base rule or an inline `min-width >= 480px`.
- Every docs page that contains a table (`auth`, `benchmarks`, `crypto`,
  `design-system`, `https`, `money`, `serve`, `signatures`, `tls`) was
  re-checked at 390 px with `scrollWidth === clientWidth`; the auth table was
  viewed as cards in a screenshot.

## Honest limits

The v0.49 limits below were superseded by later releases: email verification
and password reset arrived in v0.50.0, encrypted TOTP secrets, admin 2FA reset
and the audit hash chain in v0.51.0, and passkeys in v0.53.0 (chapters 26, 27
and 29). Current limits that remain:

- **No SMS fallback and no recovery phone number.** Recovery uses email
  password reset, a passkey instead of a code, an unused recovery code or an
  admin two-factor reset. There is no SMS or phone fallback and no account
  recovery contact beyond those paths.
- Passkeys/WebAuthn are optional; there is no "remember this device", and the
  local audit log catches edits but not truncation of its tail.
- The TOTP secret is stored encrypted (AES-256-GCM with a server key file) in
  `users.json`; a stolen key file plus `users.json` still lets an attacker
  compute current codes. Argon2id makes offline password guessing costly but
  does not protect weak or reused passwords.
- QR rendering allows byte mode only, ECC M, versions 1–9 (180 bytes); longer
  text is rejected. The chat otpauth URIs are far below that limit.
- Wasm cannot run Argon2id or secret/recovery generation; those fail with
  E0401 as native-only.

## Tests

- `scripts/test_argon2.mjs` (`npm --prefix compiler run test:argon2`): RFC 9106
  id/i/d vectors, reference argon2-cffi known answers, PHC format/parse/verify,
  malformed records, argon2i/d verification and rehash, default parameters,
  salt/hash lengths, default timing, PBKDF2 migration via `std/auth`, Wasm
  E0401. 32 checks.
- `scripts/test_totp.mjs` (`test:totp`): SHA-1/HMAC-SHA1 vectors, RFC 6238
  SHA-1 and SHA-256 vectors, base32 round trip and bad input, wrong code,
  +/-1 skew, +/-2 refusal, replay gate, otpauth URIs, recovery generation and
  hash/lookup/consume, QR 41×41 fixture match, SVG module count and length
  rejection. 39 checks.
- `scripts/test_2fa.mjs` (`test:2fa`): real chat server enrol, wrong confirm,
  recovery page shown once, `users.json` Argon2id and hashed recovery codes,
  QR SVG headers/type, two-step login with pending guest session, wrong code,
  replay refusal, single-use recovery, two-proof disable, one-step login after
  disable, shared 5-failure lockout with 429/Retry-After and cleared cookie,
  log lines without secrets/codes/passwords, CSRF refusals and security
  headers. 60 checks.
- `scripts/test_auth.mjs` updated for Argon2id default and PBKDF2 rehash
  (205 checks); `test_persist.mjs` updated for the Argon2id PHC record
  (43 checks). `scripts/check_site.mjs` includes the table-squeeze rules.
