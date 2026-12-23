# 29. Passkeys, audit hash chain and email-change warning (v0.53.0)

Status: implemented in v0.53.0. Decisions: D-0089, D-0090, D-0091, D-0092,
D-0093. Code: `stdlib/cbor.vel`, `stdlib/webauthn.vel`,
`examples/chat-server/main.vel`, `compiler/src/audit_verify.ts`,
`compiler/src/cli.ts`, `scripts/test_passkeys.mjs`.

## 29.1 Pure-Velith strict CBOR (`std/cbor`)

`stdlib/cbor.vel` decodes RFC 8949 definite-length CBOR on native C and Wasm.
It exists to inspect WebAuthn attestation objects, COSE keys and client data
without a native dependency. Limits are hard and tested:

- input at most 65536 bytes; at most 1024 decoded items; nesting depth at most
  8; arrays and maps at most 256 entries;
- integer arguments must use the shortest encoding; 64-bit arguments,
  indefinite lengths, tags, floats and simple values other than
  `false`/`true`/`null` are errors;
- byte and text string lengths must fit inside the input; text must be valid
  UTF-8 without NUL;
- trailing bytes after the top-level item are an error.

The module exposes `CborValue` (`UInt`, `NegInt`, `Bytes`, `Text`, `Array`,
`Map`, `Bool`, `Null`), `cbor_decode(data) -> Result<CborValue, String>`,
`cbor_map_get(value, key)` and `cbor_map_get_int(value, key)`. Known vectors
(unsigned/negative integers, byte/text strings, arrays, maps, booleans, null)
and malformed inputs (truncated, trailing, non-minimal, indefinite, tags,
floats, huge lengths, bad UTF-8, empty) are covered by
`scripts/test_passkeys.mjs`.

## 29.2 WebAuthn verification (`std/webauthn`)

`stdlib/webauthn.vel` verifies ES256 (COSE alg -7) P-256 passkeys only. It
returns typed errors: `Result<T, WebAuthnError>` where `WebAuthnError` has a
machine-readable `kind` (`bad_encoding`, `bad_client_data`, `bad_challenge`,
`bad_origin`, `bad_rp_id`, `bad_flags`, `bad_cbor`, `bad_attestation`,
`bad_key`, `unsupported_algorithm`, `bad_signature`, `counter_regression`,
`bad_assertion`) and a readable `message`; `webauthn_error_text` joins them.

- `webauthn_b64url_encode`/`webauthn_b64url_decode` implement strict unpadded
  base64url and reject the standard `+`/`/` alphabet and bad lengths.
- `verify_registration(client_data_json, attestation_object, challenge,
  origin, rp_id)`:
  - clientDataJSON must parse as JSON with `type == "webauthn.create"`,
    `challenge == challenge`, `origin == origin` (case-insensitive) and
    `crossOrigin` not true;
  - attestationObject must decode as a CBOR map with `fmt == "none"`, an empty
    `attStmt` map and `authData` bytes; packed or other attestation is refused;
  - authData must be at least 37 bytes with RP ID hash `SHA-256(rp_id)`, flags
    UP=1, UV=1, AT=1 and extension bit ED=0; the 16-byte AAGUID, credential id
    length (1..1023) and credential id are bounds-checked; the remaining bytes
    must be one COSE key;
  - the COSE key must be a map with kty=2 (EC2), alg=-7 (ES256), crv=1
    (P-256), x and y each 32 bytes and on the curve (`std/sig` P-256 decode).
    Other algorithms are refused with `unsupported_algorithm`;
  - returns `RegistrationResult { cred_id (base64url), public_key (COSE
    base64url), sign_count, aaguid, fmt }`.
- `verify_assertion(authenticator_data, client_data_json, signature,
  credential_public_key, challenge, origin, rp_id, stored_sign_count)`:
  - clientDataJSON must have `type == "webauthn.get"`, matching challenge,
    origin and no crossOrigin;
  - authenticatorData must be at least 37 bytes with the RP ID hash, UP=1,
    UV=1, ED=0 and AT=0; the counter is a big-endian 32-bit value;
  - the stored COSE key is parsed with the same ES256/P-256 rules;
  - the signature must verify with `std/sig` over
    `SHA-256(authenticatorData || SHA-256(clientDataJSON))`, accepting DER or
    64-byte r||s signatures;
  - counter rule: `new == 0 && stored == 0` is accepted (synced passkey rule);
    otherwise `new` must be greater than `stored`, else
    `counter_regression`.

## 29.3 Storage, challenges and routes

Storage is a separate locked, atomically replaced `<data>/passkeys.json`
(`passkeys.json.lock`), not `users.json`: `Passkey { username, cred_id,
public_key, sign_count, label, created_at, last_used_at }`. Only public data
is stored; private keys never leave the authenticator. The choice avoids
copying a new field through every `Account` constructor and keeps the public
credential store separate from the password store.

Challenges reuse the shared locked `<data>/tokens.json` store from v0.51 as
kinds `webauthn_register` (bound to the signed-in `username`) and
`webauthn_login` (bound to the typed username, or empty for usernameless).
The raw challenge is the 32-byte random base64url token; only its SHA-256 hash
is stored; TTL is 5 minutes; `token_consume` under lock makes it single use.
The finish payload echoes the challenge, which the server consumes as the
token and compares with clientDataJSON, so a wrong or replayed challenge fails.

Routes (registered on both plain HTTP and HTTPS tables):

- `GET /account/passkeys` lists the signed-in account's passkeys.
- `POST /account/passkeys/register-options` (CSRF, Origin, recent session,
  verified email) returns JSON options: challenge, RP `{name, id}` from the
  request Host, user `{id, name, displayName}`, `pubKeyCredParams` ES256 only,
  `attestation: "none"`, UV required, and `excludeCredentials`.
- `POST /account/passkeys/register-finish` consumes the register challenge,
  verifies the attestation on the request origin and RP ID, checks the
  payload credential id matches the attested id, refuses duplicates, saves the
  passkey, audits `passkey_registered`, and returns JSON `{ok, redirect}`.
- `POST /account/passkeys/delete` (CSRF, Origin, recent session, verified
  email) removes only the signed-in account's credential, audits
  `passkey_deleted` with `last=1` when it was the last one, and returns a
  clear warning when no other sign-in/recovery exists beyond password/email.
- `GET /login/passkey` serves the passwordless page.
- `POST /login/passkey/options` checks Origin when present, takes an optional
  typed `username`, issues a login challenge bound to it, and returns JSON
  options with that account's `allowCredentials` (empty for usernameless).
- `POST /login/passkey/finish` checks Origin, consumes the challenge, looks up
  the credential by id, enforces the typed-username binding, verifies the
  assertion, updates `sign_count` and `last_used_at`, refuses banned or
  missing accounts, creates a normal session, counts toward login rate
  limits, audits `passkey_login_success` and `login_success` (`2fa=passkey`),
  and returns JSON `{ok, redirect}` with the session cookie. If a pending 2FA
  cookie is present, it is destroyed and cleared and the mode is
  `passwordless_2fa_step`.

The 2FA code step (`/login/2fa`) offers **Use a passkey instead** alongside
the TOTP/recovery form. The small external `/passkey.js` (allowed by
`script-src 'self'`, no inline script) is loaded on `/login`,
`/login/passkey`, `/login/2fa` and `/account/passkeys`; it uses
`navigator.credentials.create`/`get`, base64url-encodes binary fields, posts
URL-encoded payloads, and shows plain text messages when WebAuthn is
unsupported. Password and authenticator-code login always remain available.

"Recent session" means the stored session `last_seen` is within 15 minutes,
checked before the request refreshes it. Failed passkey login audits
`passkey_login_failed` reasons (`bad_challenge`, `unknown_credential`,
`wrong_account`, `bad_stored_key`, `account_unavailable`, typed verification
errors); registration failures audit `passkey_register_failed`.

## 29.4 Audit hash chain and `velith audit-verify`

Every audit line is a JSON object with fields in this insertion order:
`ts`, `event`, `actor`, `target`, `detail`, `prev`, `hash`. `prev` is the
previous entry's `hash`, or 64 zero hex characters for the first entry.
`hash = SHA-256(canonical JSON of the entry without hash)` where canonical
means compact serialization with the fixed field order `ts,event,actor,target,
detail,prev` and no `hash` key. Rotation keeps the chain: when the current
file reaches `--audit-max-bytes`, it becomes `audit.jsonl.1` and the next
line's `prev` is the last hash of that old file; only one `.1` file is kept.

`velith audit-verify [--data <dir>]` (default data dir `.velith-chat`) walks
`audit.jsonl.1` first and then `audit.jsonl`, checks JSON shape, 64-hex
`hash`/`prev`, the link (`prev` equals the previous hash) and the content hash,
reports the first broken link or tampered entry with file and line, and exits
1 on failure (0 with the count when intact; missing log exits 1). The same
canonical serializer and hash rule are used by the server and the CLI.

Honest limit: the log is still local and is **not tamper-evident against
truncation of the tail**. A holder of the file can cut off trailing entries,
and with one rotated file older history can be dropped at the next rotation.
They cannot quietly edit, reorder or remove a middle entry without breaking
the chain, which `audit-verify` reports. There is no remote anchor, signing
key or shipping. The `/admin/audit` note says this and points at
`velith audit-verify`.

## 29.5 Email-change warning

When a signed-in user posts a valid new address to `/account/email`, after
saving the pending email the server enqueues a mail to the old address through
the existing mail queue (`send_mail`): subject "Your Velith email was asked to be changed", body naming the requested new address and advising "If this was
not you, reset your password now and review your active sessions." The mail
contains no tokens, links, passwords or other secrets. The existing
verification mail with the single-use link still goes to the new address, and
the change takes effect only after confirmation.

## 29.6 Tests and limits

`scripts/test_passkeys.mjs` has 157 checks: CBOR known vectors and malformed
input through a compiled Velith probe; a software P-256 authenticator that
builds real CBOR attestation objects and signs assertions; good registration
and passwordless sign-in (usernameless and typed), 2FA-step passkey sign-in,
zero-counter synced passkey rule, delete with last-passkey warning, old-email
warning without secrets, HTTP CSRF/Origin/recent-session/verified-email
checks, and negatives for wrong challenge, replayed challenge, wrong origin,
wrong RP ID, bad signature, downgraded UP/UV/AT flags, counter regression,
unknown credential, tampered CBOR, unsupported algorithm and duplicate
credential; `velith audit-verify` intact, rotated, tampered, broken-link and
missing cases. Limits that remain: only ES256 P-256; no attestation,
AAGUID allow-list or clone detection beyond the counter rule; RP ID and origin
come from the request Host; no recovery beyond password/email; tail truncation
of the audit log is not detectable; no remote log shipping.
