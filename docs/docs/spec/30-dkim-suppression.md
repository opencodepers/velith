# 30. DKIM signing, verifier and suppression list (v0.54.0)

Status: implemented in v0.54.0; RSA DKIM (`a=rsa-sha256`) added in v0.55.0
(see chapter 31). Decisions: D-0094, D-0095, D-0096, D-0097, D-0098,
D-0099, D-0100. Code: `stdlib/dkim.vel`, `stdlib/smtp.vel`,
`examples/chat-server/main.vel`, `compiler/src/dkim_key.ts`,
`compiler/src/cli.ts`, `scripts/test_dkim.mjs`.

## 30.1 DKIM signing (RFC 6376, RFC 8463)

`stdlib/dkim.vel` is a pure-Velith module (native and Wasm; it imports only
`std::crypto` and `std::sig`) that implements DKIM with relaxed/relaxed
canonicalization. It signs with `a=ed25519-sha256` when the configured key is
Ed25519 (the default) and with `a=rsa-sha256` when the configured key is RSA
(v0.55); the verifier accepts both. Selector and domain are validated
DNS-like names. Ed25519 keys come from `velith dkim-key`; RSA keys are
generated externally with OpenSSL or another tool and loaded from PKCS#8 or
PKCS#1 PEM.

`dkim_sign_message(message, key_pem, domain, selector)` builds the signed
message. `stdlib/smtp.vel` exposes `smtp_send_dkim(config, message, key_pem,
domain, selector)`: it runs the existing message builder, signs with
`dkim::dkim_sign_message`, then sends over SMTP or the file transport exactly
as `smtp_send` does. `smtp_send` itself is unchanged.

The signature header is one line prepended to the message:

```
DKIM-Signature: v=1; a=ed25519-sha256; c=relaxed/relaxed; d=<domain>; s=<selector>; h=from:to:subject:date:message-id; bh=<body hash>; b=<signature>
DKIM-Signature: v=1; a=rsa-sha256; c=relaxed/relaxed; d=<domain>; s=<selector>; h=from:to:subject:date:message-id; bh=<body hash>; b=<signature>
```

- Signed headers are always `from`, `to`, `subject`, `date`, `message-id`;
  `content-type` is added at the end of `h=` when the message has a
  Content-Type header. Missing signed headers other than Content-Type fail
  signing with a clear error.
- Header canonicalization is relaxed: lower-case field name, unfold, trim and
  collapse whitespace runs to one space, remove whitespace around the colon
  and at the end, and end with CRLF.
- Body canonicalization is relaxed: normalize line endings to CRLF, strip
  trailing spaces and tabs on each line, collapse interior spaces/tabs to one,
  drop empty lines at the end, leave an empty body as empty (hash of the empty
  string, base64 `47DEQpj8HBSa+/TImW+5JCeuQeRkm5NMpJWZG3hSuFU=`), and end a
  non-empty body with one CRLF. `bh=` is base64 SHA-256 of that canonical
  body.
- Signing input is the concatenation of each signed header's canonical form
  followed by CRLF, then the canonical DKIM-Signature header with the `b=`
  value emptied and no trailing CRLF. The Ed25519 signature is
  `sig::ed25519_sign(seed, SHA-256(signing_input))`, so the verifier checks
  the digest with `sig::ed25519_verify`. For RSA keys the same signing input
  bytes are signed with `sig::rsa_sign_pkcs1_v1_5(key, input, "sha256")`
  (RSASSA-PKCS1-v1_5 SHA-256, 256 bytes for a 2048-bit key). `b=` is the last
  tag.

## 30.2 `velith dkim-key`

`velith dkim-key --domain <domain> [--selector velith] [--out dir]
[--key path] [--force]` generates a per-domain Ed25519 key pair with Node
`generateKeyPairSync("ed25519")`, writes a PKCS#8 PEM private key (default
`<out>/dkim.key`, mode 600 via `io::chmod_file`), and prints the DNS TXT
record to publish:

```
<selector>._domainkey.<domain>. IN TXT "v=DKIM1; k=ed25519; p=<base64>"
```

`p=` is the base64 of the bare 32-byte Ed25519 public key (the RFC 8463 form,
44 base64 characters), not the SPKI DER. The command validates the domain and
selector, requires `--domain`, refuses to overwrite an existing key without
`--force`, and never prints the private key. Chat configuration uses
`--dkim-key`/`VELITH_DKIM_KEY`, `--dkim-domain`/`VELITH_DKIM_DOMAIN`
(default: domain of `--smtp-from`) and `--dkim-selector`/
`VELITH_DKIM_SELECTOR` (default `velith`).

## 30.3 Fail closed

Signing is enabled when the DKIM key path is non-empty. At send time
`mailq_deliver` reads the key file and signs through `smtp_send_dkim`. If the
file is missing, unreadable, malformed, or not an Ed25519 PKCS#8 private key
(for example a P-256 key), the send is refused with a clear typed error (for
example `dkim: key file must hold an Ed25519 PKCS#8 private key, got p256`).
The job is marked failed after one attempt with the error, the server logs
`chat: mail queue dkim signing failed ...` with a masked address and no key
material, and the audit log records `dkim_sign_failed` with a masked address.
There is no retry loop for a broken key configuration. Without a configured
key path, mail is sent unsigned as before.

## 30.4 Pure-Velith verifier (tests only)

`dkim_verify_message(message, public_key_b64)` returns a
`DkimVerifyResult { ok, reason, domain, selector }`. It is used only by the
tests and is not exposed as a mail route. It reports `no_signature` for an
unsigned message, `bad_format` for malformed tags or key material,
`unsupported_algorithm` for anything other than ed25519-sha256 and rsa-sha256,
`bad_key` when the `p=` base64 or RSA SubjectPublicKeyInfo DER is malformed,
`bad_key` for a wrong-length Ed25519 key, and
`bad_signature` with a reason when the body hash or Ed25519 signature does not
verify. It accepts the bare 32-byte public key form printed by `dkim-key`.

`scripts/test_dkim.mjs` proves a signed round trip and negatives: one body
byte changed, one signed header byte changed, different domain, different
selector, changed From header, a signature made with a different key, and an
unsigned message reporting no signature. It also checks relaxed
canonicalization cases (spaces, folded headers, empty body, trailing CRLF) and
cross-verifies server-signed mail with an independent Node `crypto.verify`
implementation.

## 30.5 Suppression list

Permanent failures are recorded in `<data>/suppression.json` under the existing
locking pattern (`suppression.json.lock`, atomic replace). Each entry stores
the lowercased address, reason, source and created time; the entry id is the
first 16 hex characters of SHA-256 of the lowercased address. Triggers:

- an SMTP reply that is permanent (non-transient and 500-599), and
- a returned DSN whose `Status:` starts with `5.` or whose parsed diagnostic
  code is 500-599; a permanent DSN suppresses the recipient even when no
  queued job matches.

Transient 4xx SMTP replies and `4.x.x` DSNs never suppress. A future send to a
suppressed address is skipped at enqueue and logged/audited with a masked
address (`mail_suppressed_skip`, source `stage=enqueue`). A queued job whose
address becomes suppressed is dropped during flush with reason `suppressed`
(`mail_suppressed_drop`, `id=... reason=suppressed`) and does not retry
forever. Suppression itself is audited as `address_suppressed` with a masked
target, and clearing as `suppression_cleared`. Logs, audit entries and the
admin page show masked addresses; `suppression.json` must hold the raw address
to match future sends, so protect the data directory.

## 30.6 Admin view and clear

Admins get `GET /admin/suppression` (listed entries with masked address,
reason, source and created time) and `POST /admin/suppression/clear` with an
entry id. Both routes exist on the plain and HTTPS tables. Clear requires an
admin session and CSRF token, audits `suppression_cleared` (actor admin,
masked target, detail `id=...`), and redirects `303` to `/admin/suppression`;
an unknown id returns 404. Links are on `/admin` and `/admin/mailq`. Clearing
removes only that local entry so the next send can try again.

## 30.7 Deliverability documentation

`docs/email.html` has a Deliverability section that states what DKIM signs,
gives exact DNS records to publish for DKIM (`v=DKIM1; k=ed25519; p=...` and
for RSA `v=DKIM1; k=rsa; p=<base64 of SubjectPublicKeyInfo DER>` generated
with OpenSSL or another tool),
SPF (`v=spf1 include:... -all`) and DMARC (`_dmarc.example.com` at `p=none`
then `p=quarantine`), the `velith dkim-key` command, and what receivers do
when records are missing or fail. It carries an explicit UNVERIFIED note: no
send against a real provider or a real domain was done here; all tests use the
local file transport and fake SMTP servers.

## 30.8 Tests and honest limits

`scripts/test_dkim.mjs` (`npm run test:dkim`) has 143 checks (including RSA
signing/verification and wrong-key negatives) and is part of `npm test`;
`scripts/test_email.mjs` adds Ed25519 and RSA DKIM signed-cycle checks (92
checks total); `scripts/test_rsasign.mjs` covers the RSA primitives in
chapter 31. `compiler/tests/v054.test.ts` and `v055.test.ts` check source,
docs, spec, decisions, changelog and wiring.

Limits that remain: RSA DKIM key generation is external (no `velith dkim-key`
for RSA); no BIMI; no ARC; no DMARC aggregate or forensic report parsing; no
DNS lookups or records published by Velith; the suppression list is local to one data
directory and is not shared across servers; the audit hash chain is
local and has no remote anchor, so tail truncation by the file owner is still
possible. No real-provider or real-domain send has been tested (UNVERIFIED).
