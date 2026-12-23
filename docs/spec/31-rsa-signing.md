# 31. RSA signing, RSA DKIM and RSA certificates (v0.55.0)

Status: implemented in v0.55.0. Decisions: D-0099, D-0100, D-0101, D-0102.
Code: `stdlib/sig.vel`, `stdlib/dkim.vel`, `compiler/src/cert.ts`,
`compiler/src/cli.ts`, `stdlib/tls_server.vel`, `scripts/test_rsasign.mjs`,
`scripts/test_dkim.mjs`, `scripts/check_site.mjs`.

## 31.1 RSA signing in std/sig

v0.55 adds RSA private-key signing to `stdlib/sig.vel` (still pure Velith,
native and Wasm, using the existing Montgomery modular exponentiation):

- `rsa_sign_pkcs1_v1_5(key, message, hash_name)` with `hash_name` `"sha256"`,
  `"sha384"` or `"sha512"`, plus wrappers `rsa_sign_pkcs1_v1_5_sha256`,
  `rsa_sign_pkcs1_v1_5_sha384` and `rsa_sign_pkcs1_v1_5_sha512`. The message
  bytes are hashed and wrapped in the standard DigestInfo prefix for the
  chosen hash, padded with EMSA-PKCS1-v1_5 (block type 1) and signed with the
  private exponent `d`.
- `rsa_sign_pss_salt(key, message, salt)` and `rsa_sign_pss(key, message)`
  with SHA-256 and salt length 32. The default salt is derived deterministically
  from the key and message (SHA-256 of a fixed domain separator, `d`, `n` and
  the message), because there is no native CSPRNG inside Wasm. The PSS salt is
  not random in this implementation; PSS verification accepts any valid 32-byte
  salt. Signing reuses the existing PSS encoder semantics (MGF1-SHA-256,
  `0xbc` trailer).
- `sign_dispatched` now signs for RSA schemes: 2052/2057 with PSS, 1025 with
  PKCS#1 SHA-256 and 2049 with PKCS#1 SHA-384. Ed25519 and P-256 dispatch is
  unchanged.

Private keys are read from PEM exactly like EC/Ed25519 keys today:
PKCS#8 `PRIVATE KEY` with an `rsaEncryption` key, and PKCS#1
`RSA PRIVATE KEY`. The parser reads `n`, `e`, `d`, rejects non-two-prime or
encrypted keys, refuses moduli under 2048 bits, and checks `p*q == n` and the
RSA round trip `2^(d*e) mod n == 2` before returning a key. A tampered key whose
modulus does not match the private key is refused with a clear error.

`std/sig` does not generate RSA keys. Keys must come from OpenSSL or another
tool (`openssl genpkey -algorithm RSA -pkeyopt rsa_keygen_bits:2048`), while
`velith cert --key rsa` uses Node crypto to make a local 2048-bit certificate
key only.

## 31.2 DKIM rsa-sha256

`stdlib/dkim.vel` keeps `ed25519-sha256` as the default when the configured key
is Ed25519 and selects `a=rsa-sha256` when the configured key is RSA. The
signing input is canonicalized as in chapter 30; RSA signs those input bytes
with RSASSA-PKCS1-v1_5 SHA-256. The pure-Velith verifier
`dkim_verify_message` accepts both `ed25519-sha256` and `rsa-sha256`; for RSA
the base64 `p=` value is decoded and parsed as a SubjectPublicKeyInfo DER
(modulus at least 2048 bits), then verified with
`sig::rsa_pkcs1_verify_sha256`. Other algorithms are still refused with
`unsupported_algorithm`.

The chat server needs no new flags: `--dkim-key` with an RSA PKCS#8 or PKCS#1
PEM file signs outgoing mail with `a=rsa-sha256`; `velith dkim-key` still
generates Ed25519 keys only. For RSA, publish `v=DKIM1; k=rsa; p=<base64 SPKI
DER>`. Fail-closed behavior for missing, unreadable and wrong-type keys is
unchanged. The Deliverability section of `docs/email.html` states that RSA is
supported, key generation is external and no real provider was tested.

## 31.3 RSA certificates and the TLS server

`velith cert` accepts `--type rsa` and the alias `--key rsa` (when the value is
`rsa`, `p256` or `ed25519` and no `--type` was given). It generates a 2048-bit
RSA key with public exponent 65537, a v3 self-signed certificate with
`sha256WithRSAEncryption` and writes the key mode 600. `std/tls_server` accepts
a leaf certificate with an RSA public key, checks that the private key matches
the certificate SPKI (comparing `n` and `e`), and signs TLS 1.3
CertificateVerify with RSA-PSS SHA-256 (scheme 0x0804 / 2052). Node
`tls.connect` clients accept the chain and complete a request. RSA PKCS#1
CertificateVerify schemes and client-certificate signing are not implemented.

## 31.4 Stale-docs guard in check_site

`scripts/check_site.mjs` keeps a short exact forbidden-phrase list for live
docs and spec pages so a fixed limitation cannot come back:

- the old queue-lock-during-SMTP claim;
- the old DKIM-signing absence claim;
- the old suppression-list absence claim;
- the old passkey-absence claim (allowed only when the same line describes
  the Wasm target, not the server);
- the old audit-log tamper-evidence absence claim (allowed only when the same
  line states the truncation caveat).

A match fails the check with the page name and the phrase. The list is
deliberately short and exact so normal prose is not blocked.

## 31.5 Tests, measurements and honest limits

`scripts/test_rsasign.mjs` (`npm run test:rsasign`) is wired into `npm test`
and runs 79 checks: published/known-answer RFC 8448 and 2048/3072-bit RSA-PSS
and PKCS#1 verification vectors; round trips for PKCS#1 v1.5 SHA-256/384/512
and PSS SHA-256 salt 32; PKCS#8 and PKCS#1 key parsing and equality; every
signature verified by `std/sig` and by Node `crypto.verify`; PKCS#1 signatures
match Node `crypto.sign` byte for byte; Node-signed PSS and SHA-384 PKCS#1
signatures verify in `std/sig`; one flipped signature byte, a changed message
and a different key all fail; 1024-bit keys and tampered moduli are refused;
unsupported hashes and wrong salts are refused; RSA certificates from
`velith cert --key rsa` and `--type rsa` are accepted by Node `X509Certificate`
and a Node TLS client.

`scripts/test_dkim.mjs` has 140 checks (RSA signing/verification, algorithm
selection, wrong-key and tamper negatives, chat mail over file and SMTP);
`scripts/test_email.mjs` has 92 checks including an RSA DKIM mail cycle;
`scripts/test_tls_server.mjs` has 77 checks including a real Velith HTTPS
server with an RSA certificate and a Node TLS client; `scripts/test_sig.mjs`
keeps 321 checks.

Honest limits: RSA signing in pure Velith is not constant-time or hardened
against side-channel attacks and is slower than Node/OpenSSL (about 1 second
for a 2048-bit private operation in the native build on the test machine);
PSS uses a deterministic salt rather than a random one; SHA-1 and RSA keys
under 2048 bits are refused; RSA key generation is external except for local
`velith cert --key rsa`; no real mail provider was tested; there is no remote
audit anchor, no SMS recovery, the chat is multi-process only on one host
with the chapter 32 limits (ordering only by log seq, no presence beyond bus
files, size rotation and `velith chat-gc` since v0.57 but no time expiry, no shared storage across hosts), and there
is no HTTP/2.
