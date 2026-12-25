# 14. CLI projects, path dependencies and native standard library

Status: **implemented in v0.13** (D-0036), updated through v0.39 (D-0050,
D-0051, D-0057, D-0058, D-0059, D-0060, D-0061, D-0062, D-0063).
This chapter covers `velith.toml` projects, `velith new` starter templates,
`velith init`, project-mode
`build`/`run`/`check`, local path dependencies, `std/io`, `std/json`,
`std/json_file` (v0.23), `std/net` and `std/http` (v0.33, poll loop in v0.34),
`std/crypto` (v0.35, TLS primitives in v0.36, SHA-512 in v0.38, SHA-384 in v0.39), `std/tls` (v0.37 TLS 1.3 handshake layer, v0.38 CertificateVerify input), `std/sig` (v0.38 signature verification, v0.39 RSA PKCS#1 SHA-384/512, v0.42 Ed25519/P-256 signing, v0.55 RSA signing), `std/x509` (v0.39 DER, X.509 parsing, hostname/validity checks, chain verification and trust store), the `from_codepoint` built-in and the `examples/todo/`
CLI app. The registry,
lockfile, package commands and dev dependencies are implemented in
[08-package-manager.md](08-package-manager.md).

## Manifest: `velith.toml`

A project has a `velith.toml` file in its root folder. The supported TOML
subset is small and strict:

```toml
name = "todo"
version = "0.1.0"
entry = "src/main.vel"

[dependencies]
greet = { path = "../lib" }

[dev-dependencies]
test_helper = { path = "../helper" }
```

Rules (implemented in `compiler/src/manifest.ts`):

- Root keys are `name`, `version` and `entry`. They may also sit under a
  `[package]` section. All three are required and must be non-empty quoted
  strings.
- `name` uses letters, digits, `_` and `-`.
- `entry` is relative to the manifest folder and must be an existing file.
- `[dependencies]` is optional. Each entry is either
  `name = { path = "../folder" }` or the short form `name = "../folder"`.
  The path is relative to the manifest folder. Registry and git entries are
  described in [08-package-manager.md](08-package-manager.md).
- `[dev-dependencies]` is optional and uses the same entry forms. Its
  packages are used by this project only; they are never loaded or installed
  as dependencies of a package that depends on this project.
- A path dependency folder must exist and have its own `velith.toml`. Its
  `name` must match the dependency key.
- Dependencies are transitive: the dependency manifest's own `[dependencies]`
  are loaded too. A dependency's `[dev-dependencies]` are not transitive.
- Dependencies with the same package name must resolve to the same entry
  file. Dependency cycles stop with an error that names the cycle.
- Blank lines and `#` comments are allowed. Unknown sections, unknown keys,
  missing keys, bad strings and malformed dependency values are E0407. The
  diagnostic points at the manifest file and line. The same name in both
  dependency sections is also E0407.
- A lockfile, version ranges, registry download, git sources, dev
  dependencies, pre-release versions and the package commands (`add`,
  `remove`, `install`, `update`, `login`, `logout`, `publish`, `search`,
  `info`) are implemented; see chapter 08.

## Starter projects: `velith new`

`velith new <name> [--template cli|web|lib]` creates a new folder (or fills
an empty one) with a manifest, entry file and README, then prints the exact
next commands. The default template is `cli`. Names use letters, digits, `_`
and `-`. An existing file or non-empty folder is refused with E0407 before
anything is written. Generated `.vel` files are already formatter-clean.

| Template | Entry | Files | Next commands |
| --- | --- | --- | --- |
| `cli` (default) | `src/main.vel` | `velith.toml`, `src/main.vel`, `README.md` | `velith run`, `velith build` |
| `lib` | `src/lib.vel` | `velith.toml`, `src/lib.vel`, `README.md` | `velith run`, `velith test`, `velith build` |
| `web` | `src/main.vel` | `velith.toml`, `src/main.vel`, `README.md`, `index.html`, `velith.js`, `serve.mjs` | `velith run`, `velith build --target wasm`, `node serve.mjs` |

- `cli` reads optional program arguments with `std::io` and prints a
  greeting. `velith run -- Velith` passes `Velith` to the program.
- `lib` exposes `greet(who: String) -> String`, has a small `main` so
  `velith run` and `velith build` work at once, and includes one `#[test]`
  for `velith test`.
- `web` prints a greeting with no native-only imports, so the same entry
  runs natively and compiles with `--target wasm`. `index.html` loads
  `dist/<name>.wasm` through the copied `velith.js` loader (from
  `demos/velith.js`), adds `serve.mjs` for a local static server, and shows the
  output in the page. Serve the folder over HTTP with `node serve.mjs`;
  browsers block `fetch` from `file://`.

`velith new --list` prints one line for each template.

`velith init <name>` remains the older minimal project: it creates
`<name>/velith.toml` and `<name>/src/main.vel` with a hello-world `main` that
prints `Hello from <name>!`, and refuses a non-empty folder (E0407).

Installation for Linux and macOS is `scripts/install.sh`: it downloads the
release archive, checks Node.js 24 or newer, unpacks the compiler into
`~/.velith/share/velith-<version>`, writes a `~/.velith/bin/velith` wrapper
and prints the `PATH` line. The Windows installer is `scripts/install.ps1`:
it downloads `velith-v<version>.zip`, checks Node.js 24 or newer, installs
under `$HOME\.velith\share\velith-<version>`, writes a
`$HOME\.velith\bin\velith.cmd` shim that works from cmd.exe and PowerShell,
and prints the current-user PATH line. It is **UNVERIFIED-WINDOWS** (NOT
TESTED on Windows yet); the manual steps and installer are on
`docs/start.html`. `scripts/install.sh` also warns when no C compiler is
found.

## Project mode and the CLI

`velith check`, `velith build`, `velith run` and `velith emit-c`, with no
source file argument, look for the closest `velith.toml` in the current
folder or a parent folder.

| Command | Behaviour |
| --- | --- |
| `velith check` | Load the manifest project and type-check its entry file. |
| `velith build` | Native binary to `dist/<name>` (or `-o <path>`). `dist/` is created when needed. |
| `velith build --target wasm` | Wasm module to `dist/<name>.wasm`. |
| `velith run [--wasm]` | Build for the host and run the entry file. Arguments after `--` reach the program's `io::args()`. Without a C compiler, plain `velith run` prints a note and falls back to Wasm; `--no-wasm-fallback` turns that off. `--wasm` always uses the Wasm back end and needs only Node.js. |
| `velith emit-c` | Print generated C for the entry file. |
| `velith run <file> -- args...` | Explicit file still works. The closest manifest is used for dependencies when one exists. |
| `velith run <project-dir>` | An explicit folder that has a `velith.toml` behaves like running in that folder; `velith run examples/server` builds and starts the example server from its manifest. The same applies to `build`, `check` and `emit-c`. |

Package commands (`velith add [--dev] [--pre]`, `velith remove [--dev]`,
`velith install`, `velith update [--pre]`, `velith login`, `velith logout`,
`velith publish [--skip-tests]`, `velith search`, `velith info`) are specified
in [08-package-manager.md](08-package-manager.md).

A missing manifest gives E0407 with the help text to run `velith new <name>`
or pass a source file. A broken manifest also gives E0407 with the manifest
location and source line. Native project builds also pass the program
arguments to `main` as `argc`/`argv`; `io::args()` returns `argv[1..]` so the
program name is not included.

## Import resolution with packages

`import` accepts identifiers, `::` paths and `/` paths. With a manifest
project, a module name resolves in this order:

1. A local `.vel` file next to the importing file.
2. An exact dependency package name: the dependency's manifest entry file.
3. A plain module name found in each dependency's entry folder (and its
   dependencies) in load order.
4. A standard library module (`tensor`, `nn`, `json`, `json_file`, `text`,
   `format`, `time`, `net`, `http`, `crypto`, `tls`, `sig`, `x509`).
5. The built-in `io` module.

`import greet` loads the entry file of a dependency named `greet`.
`import helper` loads `helper.vel` from a dependency's entry folder if no
local file exists. Anything else is E0406 (missing module) or the dependency
manifest error E0407. The existing alias rules apply: `import greet as g`.

Standard module spellings:

- `import std::io`, `import std/io`, `import io` all give the built-in `io`
  module with default alias `io`. Calls work as `io::read_file(...)` or
  `std::io::read_file(...)`.
- `import std::json`, `import std/json`, `import json` all load
  `stdlib/json.vel` with default alias `json`. Calls work as
  `json::parse_text(...)` or `std::json::parse_text(...)`.
- `import std::json as j` gives alias `j`.
- `import std::json_file`, `import std/json_file` and `import json_file`
  load the native-only `stdlib/json_file.vel` helper with default alias
  `json_file` (v0.23). Wasm builds reject importing or calling it with E0401
  because it uses `std::io`.
- `import std::text`, `import std/text` and `import text` load
  `stdlib/text.vel` with default alias `text` (v0.22). Calls work as
  `text::Builder` or `std::text::Builder`.
- `import std::net`, `import std/net` and `import net` load
  `stdlib/net.vel` and inject the compiler's low-level TCP members with
  default alias `net` (v0.33, native only). `import std::net` compiles on
  Wasm, but calling a socket function is E0401.
- `import std::http`, `import std/http` and `import http` load
  `stdlib/http.vel` with default alias `http` (v0.33, native only). It
  imports `std::net`, `std::json` and `std::time`.
- `import std::x509`, `import std/x509` and `import x509` load
  `stdlib/x509.vel` with default alias `x509` (v0.39, C and Wasm). It
  imports only `std::crypto` and `std::sig`.

The linter treats all of these spellings as the import for W0501 unused
import checks, and marks the import used by either the short or full path.

## `std/crypto` (C and Wasm, native-only `random_bytes`, v0.35, TLS primitives v0.36, SHA-512 v0.38, SHA-384 v0.39, D-0059, D-0060, D-0062, D-0063)

`import std::crypto` loads `stdlib/crypto.vel` with default alias `crypto`.
Byte strings are `List<Int>` with values 0..255 because Velith `String` is
UTF-8 text and has no raw byte-string type; `List<Int>` already runs on C and
Wasm and carries NUL and high bytes safely. Pure Velith functions:
`bytes_from_string`, `sha256`, `sha256_hex`, `sha256_bytes_hex`,
`hmac_sha256`, `hmac_sha256_hex`, `constant_time_eq`, `base64_encode`,
`base64_decode`, `hex_encode`, `hex_decode`, `x25519_public`,
`x25519_shared`, `aes_gcm_encrypt`, `aes_gcm_decrypt`, `aes128_gcm_encrypt`,
`aes128_gcm_decrypt`, `aes256_gcm_encrypt`, `aes256_gcm_decrypt`,
`hkdf_extract`, `hkdf_expand`, `hkdf_sha256`, `pbkdf2_hmac_sha256`, and
(v0.38) `sha512`, `sha512_hex`, `sha512_bytes_hex`, `hmac_sha512`,
`hmac_sha512_hex` and (v0.39) `sha384`, `sha384_hex`, `sha384_bytes_hex`.
SHA-512 uses 32-bit pairs for its 64-bit words and is checked against FIPS
180-4 boundaries and RFC 4231 cases in `test_sig`; SHA-384 is checked against
FIPS 180-4 vectors in `test_x509`.
`base64_decode` accepts padded and unpadded standard-alphabet input and
returns clear `Err(String)` messages for bad characters, invalid length,
misplaced/long padding and non-zero trailing bits; `hex_decode` accepts lower
or upper case and errors on odd length or bad characters. `constant_time_eq`
has no early exit over the compared bytes and returns false for different
lengths.

X25519 (`x25519_public(private_key)`, `x25519_shared(private_key,
peer_public_key)`, RFC 7748) uses 32-byte keys and little-endian 16-bit limb
field arithmetic; a low-order peer point (all-zero shared secret) returns
`Err("x25519: low-order point rejected (shared secret is all zeros)")`, and
wrong key lengths return clear errors. AES-GCM (`aes_gcm_encrypt(key, nonce,
plaintext, aad)` and `aes_gcm_decrypt(key, nonce, ciphertext_and_tag, aad)`,
NIST SP 800-38D) takes a 16- or 32-byte key, a 12-byte nonce and a 16-byte
tag; encrypt returns ciphertext || tag; decrypt recomputes the tag and
compares in constant time, returning `Err("aes-gcm: authentication failed")`
with no plaintext on a changed tag, ciphertext, AAD or nonce. The
`aes128_gcm_*` and `aes256_gcm_*` wrappers enforce the key length. HKDF-SHA256
(`hkdf_extract`, `hkdf_expand`, `hkdf_sha256`, RFC 5869) uses 32 zero bytes
for an empty salt and permits expand lengths 0..8160. PBKDF2-HMAC-SHA256
(`pbkdf2_hmac_sha256`, RFC 8018) requires iterations >= 1 and lengths 0..1024.

`random_bytes(n: Int) -> Result<List<Int>, String>` is a native-only compiler
builtin (`compiler/src/crypto.ts`, injected only for the stdlib `crypto`
module) lowered to `vel_crypto_random_bytes` in `compiler/src/c_runtime.ts`,
which reads `/dev/urandom` in a native build. It rejects negative sizes and
sizes over 1 MiB, and `random_bytes(0)` returns an empty list. On Wasm,
`import std::crypto` still compiles and all pure functions run including the
new primitives, but a real `random_bytes` call gives E0401.

Proof: `scripts/test_crypto.mjs` (`npm run test:crypto`, also part of
`npm test`) checks 207 assertions on native C and Wasm: published FIPS 180-4
SHA-256 vectors (empty, `"abc"`, 448-bit and 896-bit messages), RFC 4231
HMAC-SHA256 cases 1, 2, 3, 4, 6 and 7, RFC 4648 base64 vectors including
padded encode and padded/unpadded decode, hex, RFC 7748 X25519 section
5.2/6.1 vectors plus low-order rejection, NIST SP 800-38D AES-128-GCM TC1-4
and AES-256-GCM TC13-16 with tampered tag/ciphertext/AAD/nonce failures, RFC
5869 HKDF-SHA256 cases 1-3, RFC 7914 PBKDF2-HMAC-SHA256 vector, exact error
messages, `constant_time_eq`, native `random_bytes` and the demo values.
`examples/crypto/main.vel` records a native run with an OS salt in
`examples/crypto/transcript.txt`; `demos/crypto.vel` and `docs/crypto.html`
show the real Wasm demo and vector tables. The password demo uses
PBKDF2-HMAC-SHA256 with 2000 iterations (format
`velith-pbkdf2-sha256$2000$salt_hex$hash_hex`); the old v0.35
`velith-sha256$1000$...` format is legacy and not accepted; 2000 iterations
is a browser-demo cost and not password-grade like Argon2.

Limits: these are primitives; the TLS 1.3 handshake layer is `std/tls`
(v0.37), signature verification is `std::sig` (v0.38) and certificate
parsing, hostname/validity checks and trust store are `std::x509` (v0.39).
No ChaCha20-Poly1305 or stream cipher, no SHA-1, no Argon2/scrypt and no
secure memory zeroing. `std/http` cannot do HTTPS.

## `std/sig` (C and Wasm, pure Velith, v0.38, D-0062)

`import std::sig` loads `stdlib/sig.vel` with default alias `sig`. It imports
`std::crypto` and has no native built-ins, network or time calls, so all
functions run on C and Wasm. It verifies and signs (Ed25519/P-256 since
v0.42, RSA PKCS#1 v1.5 and PSS since v0.55), with little-endian base-2^16 big
integers and Montgomery multiplication for odd moduli; correctness first, not
constant-time, not side-channel hardened for private-key operations. RSA key
generation is external (OpenSSL or another tool); keys under 2048 bits and
mismatched moduli are refused.

- Ed25519: `ed25519_verify(public_key, message, signature)` (RFC 8032
  5.1.7). Well-formed wrong signatures return `Ok(false)`; malformed lengths,
  non-canonical keys/R, off-curve points, S >= L and small-order keys/R return
  `Err("sig: ...")`.
- P-256: `p256_public_key_from_private`, `p256_ecdh`, `p256_public_key`;
  points are 65-byte uncompressed 0x04, coordinates below p and on curve;
  infinity, off-curve points and scalars outside 1..n-1 are rejected.
- ECDSA P-256: `ecdsa_p256_verify_sha256(public_key, message, signature)`,
  `ecdsa_p256_verify_digest(public_key, digest, signature)` and
  `ecdsa_p256_verify_digest_rs(public_key, digest, rs)`; strict DER (or raw
  64-byte r||s in the digest_rs function), r and s in 1..n-1, malformed DER
  rejected.
- RSA: `rsa_pss_verify_sha256(n, e, message, signature)` (salt 32, MGF1-SHA256),
  `rsa_pss_verify_sha256_salt` (rejects salt != 32), `rsa_pkcs1_verify_sha256`,
  `rsa_pkcs1_verify_sha384` and `rsa_pkcs1_verify_sha512` (v0.39, for X.509
  certificate signatures), plus `rsa_ctx_new` and `rsa_public_operation`. Odd moduli below 2048 bits,
  even moduli, exponents below 3 or even and representatives >= n are rejected.
  Test-only `rsa_pss_verify_sha256_min_bits(..., 1024)` proves the RFC 8448
  certificate signature (the RFC key is 1024-bit; default rejects it).
- Keys and dispatch: `PublicKey` enum, `ed25519_public_key`,
  `p256_public_key`, `rsa_public_key`, `tls_sig_scheme_supported`,
  `tls_sig_scheme_name` and `verify_dispatched(scheme, public_key,
  signed_bytes, signature)`. Allowed schemes: 0x0403 `ecdsa_secp256r1_sha256`,
  0x0807 `ed25519`, 0x0804 `rsa_pss_rsae_sha256`, 0x0809
  `rsa_pss_pss_sha256`, 0x0401 `rsa_pkcs1_sha256`; anything else or a
  mismatched key type returns a typed error.

Proof: `scripts/test_sig.mjs` (`npm run test:sig`, also in `npm test`) checks
321 assertions on native and Wasm (124 outputs each) against RFC 8032, RFC
5903, RFC 6979, NIST CAVP, Node-generated RSA 2048/3072 keys, negative cases
and the RFC 8448 section 3 CertificateVerify; timings are printed. RSA PKCS#1 SHA-384/512 are checked by `test_x509`. Not covered:
certificate parsing and trust store (in `std/x509`), handshake wiring, signing,
P-384/P-521, TLS SHA-384/512 schemes and SHA-1. `docs/signatures.html` has worked examples and
the honest status. Not safe to connect anywhere.

## `std/x509` (C and Wasm, pure Velith, v0.39, D-0063)

`import std::x509` loads `stdlib/x509.vel` with default alias `x509`. It
imports only `std::crypto` and `std::sig`, has no native built-ins, network or
clock calls, and runs on C and Wasm. It provides:

- strict DER: `der_read_tlv`, `der_validate` and `parse_der_certificate` /
  `parse_der_certificate_hex`; definite-length TLV only, rejecting indefinite
  lengths, non-minimal lengths and tags, leading-zero long lengths, overruns,
  trailing bytes and nesting beyond 16 with `Result` errors and no panics;
- X.509 fields on `X509Certificate`: version, serial, inner/outer signature
  algorithm OIDs, raw TBS bytes, issuer/subject DER and text, strict
  UTCTime/GeneralizedTime validity as Unix seconds, SPKI (RSA with NULL
  params as modulus/exponent, EC P-256 prime256v1 point, Ed25519), and
  extensions basicConstraints (CA/pathLen), keyUsage, extendedKeyUsage
  (serverAuth), subjectAltName (dNSName and iPAddress only), SKI and AKI;
  unknown critical extensions and malformed SANs reject the certificate,
  unknown non-critical extensions are ignored;
- `certificate_verify_signature` / `certificate_verify_signature_by`:
  checks the raw TBS bytes with the TBS algorithm and requires outer == inner;
  RSA PKCS#1 v1.5 SHA-256/384/512 on 2048+ bit keys, ECDSA P-256 SHA-256 and
  Ed25519 via `std::sig`; 1024-bit RSA parses but fails verification; P-384/
  P-521, ECDSA SHA-384/512, RSA-PSS certificate signatures and SHA-1 are
  rejected;
- `certificate_valid_at(cert, unix_time, skew_seconds)`: caller-supplied
  Unix time and explicit non-negative skew, rejecting not-yet-valid, expired
  and negative-skew calls;
- `match_hostname` and `match_ip_address` / `parse_ipv4`: ASCII only,
  case-insensitive, non-ASCII IDNA rejected, ASCII A-labels matched as raw
  bytes, exact or one left-most whole-label wildcard only, no partial/multi
  label or `*.*` wildcards, wildcard suffix needs at least two labels,
  iPAddress SAN must be 4 or 16 bytes, and no CN fallback at all;
- `load_trust_store_pem` / `load_trust_store_der`: PEM CERTIFICATE blocks
  (multiple blocks, CRLF and comments; bad base64 or markers rejected) or
  one/concatenated DER certificates; empty stores are errors;
- `verify_certificate_chain` / `verify_server_certificate`: leaf first, max 8
  certificates, no loops, issuer/subject DER byte match, CA required on
  issuers, leaf must not be a CA, pathLenConstraint honoured, signature
  checked at every link, self-issued trust anchor self-signature checked,
  validity checked for every certificate, AKI/SKI preference then signature
  candidates, and the final certificate must be byte-identical to a
  certificate in the caller's trust store (no hardcoded roots, no
  accept-anything). `verify_server_certificate` also requires leaf keyUsage
  digitalSignature (when present), EKU serverAuth (when present) and a
  hostname match.

Proof: `scripts/test_x509.mjs` (`npm run test:x509`, also in `npm test`)
checks 313 assertions on native and Wasm against `testdata/x509/`: an OpenSSL
test PKI (root, intermediate, leaf, wildcard/partial-wildcard/CN-only/client/
CA-leaf/pathLen/non-CA/RSA-1024/EC/Ed25519/RSA SHA-384/RSA SHA-512 fixtures)
and three real public roots (ISRG Root X1, GTS Root R1, DigiCert Global Root
G2). Negatives cover expired, not-yet-valid, skew, wrong host, wildcard
abuses, CN fallback refused, wrong issuer, out-of-order chain, missing
intermediate, non-CA issuer, CA leaf, pathLen exceeded, tampered TBS,
mismatched outer/inner algorithm, trailing bytes, huge lengths, deep nesting
and 1024-bit RSA rejected by policy. Not covered: CRL/OCSP revocation,
P-384/P-521 and ECDSA SHA-384/512 certificates, name constraints,
Certificate Transparency, signing/key generation and TLS handshake wiring.

## `std/tls` (C and Wasm, pure Velith, v0.37, v0.38 CertificateVerify input, D-0061, D-0062)

`import std::tls` loads `stdlib/tls.vel` with default alias `tls`. It
imports `std::crypto` and has no native built-ins, no network and no Wasm
restriction. It implements the TLS 1.3 handshake layer for
TLS_AES_128_GCM_SHA256 and SHA-256:

- record layer: `RecordState`, `RecordKeys`/`TrafficKeys`, `Plaintext`, `Alert`;
  `record_state`, `record_state_seq`, `record_nonce`,
  `record_encrypt_at`/`record_encrypt`, `record_decrypt_at`/`record_decrypt`,
  `record_send_alert`, `record_close_notify`, `record_fatal_alert`,
  `decode_alert`. Outer type 23, legacy version 0x0303, uint16 length, inner
  content type plus optional padding, AAD over the 5-byte header, nonce =
  IV XOR sequence. Sequence numbers are per direction, advance only after
  success and fail with `tls: record sequence number exhausted` at the Int cap
  (2^63 - 1) instead of wrapping. A failed tag returns
  `tls: record authentication failed` with no partial plaintext.
- key schedule: `hkdf_expand_label`, `derive_secret`, `empty_hash`,
  `early_secret`, `derived_secret`, `handshake_secret`, `master_secret`,
  `client_handshake_traffic_secret`, `server_handshake_traffic_secret`,
  `client_application_traffic_secret`, `server_application_traffic_secret`,
  `exporter_master_secret`, `resumption_master_secret`, `resumption_psk`,
  `finished_key`, `verify_data`, `traffic_keys`. Exact RFC 8446 section 7.1
  labels with the `tls13 ` prefix; `derived` uses SHA-256("") as context and
  `finished` uses empty context.
- messages: `encode_`/`decode_` for ClientHello, ServerHello (plus
  `is_hello_retry_request` and `transcript_message_hash`), EncryptedExtensions,
  Certificate, CertificateVerify, Finished, NewSessionTicket and KeyUpdate;
  extension helpers for supported_versions, supported_groups,
  signature_algorithms, key_share (X25519 and secp256r1 structure), server_name,
  ALPN and a pre_shared_key decode stub. Certificate and CertificateVerify
  payloads are opaque bytes.
- transcript: `Transcript`, `transcript_new`, `transcript_update`,
  `transcript_hash`, `transcript_add_hello_retry_request` (replaces
  ClientHello1 with `fe 00 00 20 || SHA-256(ClientHello1)`).
- CertificateVerify input (v0.38): `certificate_verify_input`,
  `server_certificate_verify_input`, `client_certificate_verify_input` build
  64 spaces + "TLS 1.3, server CertificateVerify" or "TLS 1.3, client
  CertificateVerify" + 0x00 + the 32-byte transcript hash; other lengths are
  rejected. Payloads remain opaque and the handshake does not call `std::sig`
  yet.

Proof: `scripts/test_tls.mjs` (`npm run test:tls`, also part of `npm test`)
checks 181 assertions on native against hard-coded RFC 8448 section 3 and
section 5 vectors: intermediate secrets, Finished verify_data for both sides,
byte-for-byte encrypted records, message/extension round-trips and negative
record tests. `test_sig` adds CertificateVerify input and RFC 8448 section 3
signature checks. Not covered: handshake certificate/signature wiring (verification is in
`std::sig`, certificate parsing and trust store in `std::x509`), P-256
key_share wiring (P-256 ECDH is in `std::sig`), P-384/P-521/ffdhe, PSK resumption/0-RTT, KeyUpdate key
rotation, AES-GCM per-key usage limits, sockets and `https://` in `std/http`.
`docs/tls.html` shows the decoded trace and honest status.

## `std/net` and `std/http` (native only, v0.33, poll loop v0.34)

### `std/net` (D-0057)

`compiler/src/net.ts` is the shared metadata table. The low-level members are
injected as compiler built-ins only for the stdlib `net` module, while
`stdlib/net.vel` adds `SocketAddr { host: String, port: Int }`,
`socket_addr(host, port)`, `parse_addr("host:port") -> Result<SocketAddr,
String>` and `addr.text()`. `parse_addr` splits on `:` and rejects missing
hosts, non-numeric ports and ports outside 1..65535; bracketed IPv6 literals
are not supported.

| Function | Signature | Behaviour |
| --- | --- | --- |
| `connect` | `(String, Int) -> Result<Int, String>` | Blocking TCP connect to every resolved address in turn; returns a socket fd. Failed attempts close their fd. |
| `connect_timeout` | `(String, Int, Int) -> Result<Int, String>` | Connect with a millisecond timeout via non-blocking connect and `poll`; timeout is `Err("net::connect: timed out")`. |
| `listen` | `(String, Int) -> Result<Int, String>` | Bind and listen with `SO_REUSEADDR`; returns a listener fd. Errors close the fd. |
| `accept` | `(Int) -> Result<Int, String>` | Accept one connection; returns the stream fd. |
| `read` | `(Int, Int) -> Result<String, String>` | One `recv` of up to `max_bytes` (clamped to 1 MiB; default 64 KiB when `<= 0`); empty string means EOF. Timeout is `Err("net::read: timed out")`. |
| `write` | `(Int, String) -> Result<Int, String>` | One `send` of the string bytes; returns the count written. |
| `write_all` | `(Int, String) -> Result<Int, String>` | Loop until every byte is sent; returns the total. |
| `set_timeout` | `(Int, Int) -> Result<Bool, String>` | Set `SO_RCVTIMEO` and `SO_SNDTIMEO` in milliseconds (0 or less clears them). |
| `poll` | `(List<Int>, Int) -> Result<List<Int>, String>` | Wait until any listed descriptor is readable, up to the timeout in ms (negative waits forever, 0 checks at once). Returns the readable descriptors in input order; a timeout returns `Ok([])`. `POLLHUP`/`POLLERR` count as ready so EOF is noticed. A negative or invalid descriptor returns `Err("net::poll: invalid socket")` (v0.34). |
| `close` | `(Int) -> Result<Bool, String>` | Close a socket fd; a negative fd or a failed close returns `Err`. |

Every call returns a `Result`; no failure is silent and failed
connect/listen/accept paths close any fd they opened. On Wasm, `import
std::net` compiles (the pure address helpers still work) but any low-level
call is refused with E0401: ``the `net::<op>` function works only in native
builds``.

### `std/http` (D-0057)

`stdlib/http.vel` is plain Velith on `stdlib/net.vel` and `stdlib/json.vel`:

- Request side: `Request { method, path, query, version, headers, body }`,
  `parse_head(head)`, `parse_request(raw)` and `read_request(stream)` parse the
  request line (method uppercased, path and query split, path must start with
  `/`), headers into a lowercased-name map (duplicates join with `, `), and a
  body up to `content-length` (limit 1 MiB; header block limit 64 KiB).
  `request.header(name)`, `request.parse_json()` and
  `http::request_json(request)` read a header or parse the JSON body.
- Server side: `Response { status, headers, body }`, `response`,
  `text_response`, `json_response`, `error_response`, `with_header` and
  `serialize_response`. Responses always send `content-length`, default
  `content-type: text/plain; charset=utf-8`, and `connection: close`.
  `http::server(host, port)` returns a `Server`; `srv.route(method, path,
  handler)` registers a `fn(Request) -> Response` (nested closures can capture
  state); `srv.dispatch(request)` routes by method and path and produces JSON
  `404` and `405` responses; `srv.serve()` runs a single-threaded poll loop
  over the listener and all open clients, accepts new connections while older
  ones are still sending, and reads partial requests into per-client buffers
  without blocking other clients. It answers malformed requests with JSON
  `400`, keeps at most 64 clients open (a new client at the cap gets a JSON
  `503` and is closed), closes a client after 5 s without activity, and closes
  each stream after its one response. Errors from poll or accept return `Err`
  after closing the listener and clients.
- Client side: `ClientResponse { status, headers, body }` with
  `resp.header(name)` and `resp.parse_json()`; `get(host, port, path,
  headers, timeout_ms)` connects with a timeout, sets socket timeouts, sends
  a GET with `host`/`connection: close` and caller headers, reads the
  response (stops at `content-length` when present or EOF), closes the socket
  on every path, and returns the status, headers and body. `get_simple` is a
  no-extra-headers wrapper and `get_json` parses the body with `std/json`.
  Non-positive timeouts return `Err`; connection and read timeouts surface as
  `net::connect: timed out` or `net::read: timed out`.

**Limits (on purpose):** one single-threaded poll loop (no threads, no thread
pool, no multi-core server parallelism); bounded connections (64 open at
once, a 65th gets a JSON 503); a slowloris client can still hold a slot until
the idle timeout (5 s without activity); no TLS in the plain server; no async
syntax (handlers are plain `fn(Request) -> Response`, no `async`/`await`,
future or event-loop library); keep-alive is the default since v0.43 (several
sequential requests per connection, no pipelining; `server_once` keeps the
old one-request-per-connection path with `connection: close`); no chunked
request bodies (request and response bodies use `content-length`, except a
handler-requested chunked response); no WebSockets. Response writes for a
completed request are blocking, so a client that stops reading a response can
only delay the loop until the socket write timeout. There is also no cookie
jar, session, auth, multipart upload, compression, HTTP/2 or redirect client.
`std/http` is native only and the example server is not hardened for the
public internet.

### `examples/server/`

`examples/server/` is a manifest project (`entry = "main.vel"`). It keeps a
todo list in memory and defines `GET /health` -> `{"status":"ok","todos":N}`,
`GET /todos` -> the JSON array, and `POST /todos` with `{"title":"..."}` ->
201 with the new `{"id":N,"title":"...","done":false}`. Unknown paths get a
JSON 404; malformed JSON or a missing/empty/non-string `title` gets a JSON
400; a wrong method gets 405. `velith run examples/server` starts it on
`127.0.0.1:8080` (override with `--port <n>` or `PORT`; `HOST` changes the
bind address).

`scripts/test_http.mjs`, wired as `npm run test:http` in `compiler/`, builds
`examples/server` into a temporary folder, asks the OS for a free port,
starts the binary, sends real HTTP requests with Node's `fetch`, checks the
JSON, a 404, bad-JSON 400, no-title 400, `connection: close` and unchanged
state. Since v0.34 it also opens a slow client that sends its request in
pieces, fires 20 parallel `GET /health` requests while it is stalled and
asserts all 20 return 200 with correct JSON quickly (about 10 ms on the test
machine), finishes the slow client and asserts its 200 answer, then opens 64
idle clients and asserts the 65th request gets a JSON `503`. It stops the
server with `SIGTERM` and asserts clean shutdown. The recorded run is
`32 requests, 99 assertions, 0 failed` in `examples/server/transcript.txt`.
`docs/server.html` shows the source, the transcript and these limits; it says
plainly that GitHub Pages cannot host a server, so the page is a walkthrough,
not a live demo.

## `std/io` (native only)

`import std::io` (or `std/io`, `io`) resolves to a built-in module
(`compiler/src/io.ts`). It has no `.vel` file. It works with the C back end
and the native `velith` CLI. A Wasm build rejects any `std/io` call with
E0401: ``the `io` module works only in native builds``.

| Function | Signature | Behaviour |
| --- | --- | --- |
| `read_file` | `(String) -> Result<String, String>` | Reads the whole file as UTF-8. Missing or unreadable file returns `Err("io::read_file: ...")` (v0.15). |
| `write_file` | `(String, String) -> Result<Bool, String>` | Writes or replaces the file. Returns `Ok(true)` or `Err("io::write_file: ...")` (v0.15). |
| `append_file` | `(String, String) -> Unit` | Appends to the file, creating it if needed. |
| `file_exists` | `(String) -> Bool` | True for an existing file or folder. |
| `remove_file` | `(String) -> Unit` | Removes a file. Failure stops with a clear runtime error. |
| `make_dir` | `(String) -> Unit` | Creates a folder and missing parents. |
| `list_dir` | `(String) -> List<String>` | Folder entry names in sorted order (`.` and `..` are left out). |
| `args` | `() -> List<String>` | Program arguments (`argv[1..]`). On Wasm this is a host import: the CLI passes arguments after `--`, and the browser loader returns an empty list (v0.27). |
| `env` | `(String) -> String` | Environment value, or `""` when unset. |
| `read_line` | `() -> String` | One line from standard input without the line ending; `""` at end of input. |
| `print` | `(String) -> Unit` | Writes the string to standard output with no added newline. |
| `eprintln` | `(String) -> Unit` | Writes the string and one newline to standard error. |

Ownership follows the existing memory rules: since v0.17 the C back end
reference-counts and frees list/string results (chapter 18, D-0040); wrong
argument count is E0303, wrong argument type is E0301, and an unknown export
is E0406.

Runtime helpers are emitted only when the program uses `std/io`; generated C
includes `<dirent.h>`, `<sys/stat.h>` and `<sys/types.h>` on POSIX and uses
the matching MSVC names where needed. Native builds use `main(int argc, char
**argv)` and pass arguments to `io::args()`.

## `std/json`

`stdlib/json.vel` is pure Velith source with no file I/O, so it works on both
the C and Wasm back ends and is bundled into the playground and the browser
JSON demo (`docs/json.html`). It defines:

```vel
enum Json {
    Null,
    Bool(Bool),
    Number(Float),
    String(String),
    Array(List<Json>),
    Object(List<JsonField>),
}

struct JsonField {
    key: String,
    value: Json,
}
```

Number values are `Float` because Velith has one numeric type for JSON.
`serialize` writes compact JSON with `from_float` numbers, escapes quotes,
backslashes and control characters, and keeps object fields in list order.
`parse` handles objects, arrays, strings (including `\"`, `\\`, `\/`, `\b`,
`\f`, `\n`, `\r`, `\t` and `\uXXXX` with surrogate pairs), numbers, `true`,
`false` and `null`. It rejects trailing commas, leading zeros, bad escapes,
lone surrogates, missing colons and extra text after the value.

Since v0.22 parse and serialize work over the UTF-8 bytes with `byte_at`
instead of allocating a string per character. `parse` computes the byte length
once, scans runs of unescaped string text into `std::text::Builder`, and
accumulates each number token in a `Builder` before `parse_float`. `serialize`
writes every value, key and escape directly into one `Builder` and calls
`to_string()` once. The public functions, `Json` enum, error messages and
`Result` behaviour are unchanged.

v0.23 makes `std/json` pure text. Earlier versions of this chapter said
`json.parse(path)` read a file, but the actual `stdlib/json.vel` had already
taken JSON text (and the v0.13-v0.22 tests and examples pass text). v0.23
makes that explicit and adds `parse_text`:

| Function | Signature | Behaviour |
| --- | --- | --- |
| `parse_text` | `(String) -> Result<Json, String>` | v0.23: parses JSON text; bad input returns `Err("<reason> at byte N")`. Works on C and Wasm. |
| `parse` | `(String) -> Result<Json, String>` | Kept for compatibility; same as `parse_text` (it always took JSON text, not a path). |

### `std/json_file` (native only, v0.23)

File reading lives in a separate native-only helper, `stdlib/json_file.vel`,
which imports `std::io`. It is not bundled into Wasm programs; importing or
calling it in a Wasm build gives E0401 (`the `io` module works only in native
builds`). Browser and Wasm programs call `json::parse_text(source)` on text
they already have (for example from `web::fetch` or a form).

| Function | Signature | Behaviour |
| --- | --- | --- |
| `read_text` | `(String) -> Result<String, String>` | Reads a UTF-8 file through `io::read_file`. |
| `parse_file` | `(String) -> Result<Json, String>` | Reads the file and parses it with `json::parse_text`; failures propagate with `?`. |

```vel
import std::json as json
import std::json_file as json_file

let doc = json_file::parse_file("data.json")?
let text = json::serialize(doc)
```

`std::text` (v0.22, `stdlib/text.vel`) is a small builder used by `json`,
`tensor` and the demos:

```vel
import std::text

let b = text::Builder { parts: [] }
b.push("item-")
b.push_int(42)
b.push_char("!")
let s = b.to_string()   // "item-42!"
let n = b.length()      // 8 bytes in the parts
```

| Method | Signature | Behaviour |
| --- | --- | --- |
| `push` | `(String) -> Unit` | Appends a whole string part without copying the earlier parts. |
| `push_char` | `(String) -> Unit` | Appends one character string (`""` is ignored). |
| `push_int` | `(Int) -> Unit` | Appends `from_int(n)`. |
| `push_float` | `(Float) -> Unit` | Appends `from_float(n)`. |
| `to_string` | `() -> String` | Joins all parts once with `join(parts, "")`. |
| `length` | `() -> Int` | Sum of the byte lengths of the parts. |

`byte_at(s, i)` is a low-level built-in added in v0.22: it returns the UTF-8
byte (0-255) at byte index `i`, or `-1` when `i` is negative or out of range.
It works on C and Wasm and costs O(1) per byte on Wasm; callers that scan a
string should read `len(s)` once and check indices against it.

| Function | Signature | Behaviour |
| --- | --- | --- |
| `parse_text` | `(String) -> Result<Json, String>` | v0.23: parses JSON text; bad input returns `Err("<reason> at byte N")`. Works on C and Wasm. |
| `parse` | `(String) -> Result<Json, String>` | Compatibility name for `parse_text`; always takes JSON text, not a file path. |
| `serialize` | `(Json) -> String` | Compact JSON text. |
| `get` | `(Json, String) -> Json` | Object member, or `Json::Null` when the key is missing. Error if the value is not an object. |
| `set` | `(Json, String, Json) -> Json` | New object with the key replaced or added at the end. Error if not an object. |
| `get_index` | `(Json, Int) -> Json` | Array element at a 0-based index. Error if not an array or out of range. |
| `set_index` | `(Json, Int, Json) -> Json` | New array with the index replaced. Error if not an array or out of range. |
| `array_push` | `(Json, Json) -> Json` | New array with one item added at the end. Error if not an array. |
| `length` | `(Json) -> Int` | Array length, or object field count; error for other kinds. |
| `null_value`, `object`, `array` | `() -> Json` | Empty values. |
| `boolean`, `number`, `integer`, `string` | value -> `Json` | Constructors; `integer(Int)` converts to `Float`. |
| `as_string`, `as_bool`, `as_number`, `as_int` | `(Json) -> ...` | Typed reads with a clear runtime error on the wrong kind. |

`from_codepoint(Int) -> String` was added as a built-in for `\u` escapes. It
returns the UTF-8 character for a Unicode code point, or `""` when the code
point is negative, above `0x10FFFF`, or a surrogate. It works on C and Wasm.

## Tooling

- Formatter (`velith fmt`): prints import paths with `::` or `/` as written,
  handles calls like `std::io::read_file(...)`, `json::parse_text(...)`,
  `json_file::parse_file(...)`, `from_codepoint(n)` and postfix `?`, and is
  idempotent on the new files.
- Linter (`velith lint`): W0501 knows the default alias of `std::io`,
  `std/io`, `std::json`, `std/json`, `std::json_file` and `std/json_file`
  and full-path calls. No new warning code is added.
- Diagnostics: E0407 covers manifest errors (missing file, missing key, bad
  value, missing entry, missing dependency folder, missing dependency
  manifest, name mismatch, cycle, duplicate path); E0401 covers `std/io` on
  Wasm; E0301/E0303/E0406 cover `std/io` argument and export errors.
- `velith test`: imports work as usual; a `#[test]` file can import
  `std::json` and runs on both back ends.

## `examples/todo/`

`examples/todo/` is a `velith init` project with a manifest for `todo`,
`src/main.vel`, a README and `transcript.txt`. It imports `std::io` and
`std::json`. Commands:

- `todo add <text...>` adds an item with `done: false`.
- `todo list [all|open|done]` lists items. Open items come first, sorted by
  title (letters before digits, case-insensitive, then other characters),
  then done items. Each line is `#<id> [ ] <title>` or `#<id> [x] <title>`.
- `todo done <id>` marks an item done; a second call prints `Already done:`.
- `todo remove <id>` deletes the item; later ids move down.
- `todo clear` writes `[]`.
- `todo help` prints usage and examples; running `todo` with no command also
  prints help.

Storage is a JSON array of `{"title": "...", "done": false}`. The default file
is `todo.json` in the current folder, or `VELITH_TODO_FILE`, or `--file/-f
<path>` before the command. Errors go to stderr with exit code 1 (unknown
command, unknown filter, bad or missing id, missing text, invalid storage
JSON, and unreadable or unwritable files). v0.15 uses `Result` and `?` for
file reads, writes and JSON parsing, and `parse_int_or` for ids.
The page `docs/todo.html` shows the same walkthrough as `transcript.txt`.

## Limits

- Registry packages, version resolution, lockfile, publish, `velith add`,
  `velith remove`, dev dependencies, login/logout and pre-releases are
  implemented in [08-package-manager.md](08-package-manager.md). Foreign
  sources, mirrors, signing and multiple versions of one package name remain
  planned.
- `std/io` is native CLI only except `io::args()`: the Wasm back end supports `args` through the `io_args` host import (v0.27); files, stdin and environment calls get E0401 with a clear message.
- `std/net` and `std/http` are native only: `import std::net` compiles on Wasm, but any socket call (including `poll`, `read_bytes`, `write_all_bytes` and `interrupted`) and `std/http` use fail with E0401. v0.40 adds byte-safe `read_bytes(fd, max)` / `write_all_bytes(fd, bytes)` for TLS records; v0.43 adds `interrupted() -> Bool` for clean SIGINT/SIGTERM shutdown. Their limits are deliberate: single-threaded poll loop, bounded connections (64), a slowloris client can hold a slot until the idle timeout, no TLS in the plain server, no async syntax, keep-alive sequential requests by default since v0.43 (no pipelining; `server_once` restores one request per connection), no chunked request bodies, no WebSockets.
- `std/tls_client` is native only (v0.40): a real TLS 1.3 client state machine over blocking `std/net` (ClientHello, ServerHello, EncryptedExtensions, Certificate, CertificateVerify, Finished, application data, `close_notify`) offering only TLS 1.3, `TLS_AES_128_GCM_SHA256`, X25519 key_share, SNI for DNS names, ALPN `http/1.1` and schemes 0x0403/0x0807/0x0804/0x0401. Mandatory `std/x509` chain/hostname/validity checks against a caller PEM/DER trust store, `std/sig` CertificateVerify verification, fail-closed protocol checks, X25519 HRR handled and unsupported HRR groups/KeyUpdate refused. `npm run test:tlsclient` checks 252 assertions against real Node TLS 1.3 servers (native only, skips cleanly in Wasm-only runs); on Wasm TLS networking gives E0401. Limits: no public internet server tests yet, no `https://` in `std/http`, no CRL/OCSP, no P-384/P-521 or SHA-384/512 TLS schemes, no KeyUpdate rotation, no PSK/0-RTT, no client certificates, no IPv6 server_name, one blocking connection at a time, no AES-GCM usage limits. See `docs/tls.html#client`.
- `std/crypto` is pure Velith on C and Wasm for SHA-256, HMAC-SHA256, constant-time compare, base64, hex, X25519, AES-128/256-GCM, HKDF-SHA256 and PBKDF2-HMAC-SHA256; `random_bytes` is native only (`/dev/urandom`, limit 1 MiB) and gives E0401 on Wasm while `import std::crypto` still compiles. Limits: primitives only (the TLS handshake layer is `std::tls`, signatures `std::sig`, certificates/trust store `std::x509`, live handshake wiring `std::tls_client`), no ChaCha20-Poly1305, no SHA-1, no Argon2/scrypt, no secure memory zeroing. Tested by `npm run test:crypto` (207 assertions) against published FIPS 180-4, RFC 4231, RFC 4648, RFC 7748, NIST SP 800-38D, RFC 5869 and RFC 7914 vectors; see `docs/crypto.html`.
- `std/tls` is pure Velith on C and Wasm (no network) for the TLS 1.3 handshake layer: record layer with fail-closed sequence numbers and typed AEAD errors, SHA-256 key schedule, handshake message/extension codecs and transcript hash with HelloRetryRequest. Tested by `npm run test:tls` (181 assertions against RFC 8448 sections 3 and 5). Limits: no certificate parsing inside `std/tls`, no public-key signature verification inside `std/tls`, no trust store inside `std/tls`, no P-256 ECDH, PSK decode stub only, no KeyUpdate key rotation or AES-GCM usage limits, no sockets, no `https://` in `std/http`. The live client over `std/net` is `std/tls_client` v0.40. See `docs/tls.html`.
- Path dependencies use local folders only.
- `std/json` numbers are `Float`; the module has no file I/O (use native `std/json_file` for files; Wasm programs use `parse_text` on text). `serialize` has no pretty-print mode.
- Missing object keys still return `Json::Null` (not `Option<Json>`), while
  parse failures now return `Err(String)` through `Result` (v0.15).
- macOS, Windows, clang and iOS builds remain UNVERIFIED. The Windows installer `scripts/install.ps1` is UNVERIFIED-WINDOWS.


## HTTPS client and TLS gaps (v0.41.0, D-0065)

- `std/http` now has a native-only `https://` client path over
  `std/tls_client` and `std/net`: `https_get(url, trust_store_pem_or_path)`,
  `https_get_default(url)`, `https_get_pinned`, `https_post`,
  `https_post_default`, `https_request`, `https_options`,
  `https_options_default`, `https_with_timeout`, `https_with_redirects`,
  `https_with_max_response_bytes`, `https_with_user_agent`, `https_with_pin`
  and `https_options_post`. It parses host/port/path, writes `Host` with
  non-default ports, supports GET/POST headers and body, follows redirects
  with method rules and limit, decodes chunked/Content-Length/close bodies,
  enforces caps and timeout, refuses empty trust stores and `http://`
  downgrade redirects, and returns clear `https:` `Err` values. Wasm builds
  still give E0401 for TLS networking and `std/net` calls.
- Trust store: shipped `stdlib/ca-bundle.pem` (113 real CA certificates from
  `https://curl.se/ca/cacert.pem`, Mozilla data `Thu Dec 3 04:12:02 2026
  GMT`, fetched 2026-12-22), generated by `scripts/update_ca_bundle.mjs`;
  header records source/date/count. No hardcoded roots: replace the file,
  set `VELITH_CA_BUNDLE`, or pass PEM text/path. SPKI/certificate SHA-256
  pinning is supported and never disables chain/hostname checks.
- TLS gaps closed: P-256 key_share with secp256r1 HelloRetryRequest via
  `std/sig::p256_ecdh`; server KeyUpdate processed/rotated and sent;
  `tls_client_key_update`; automatic rekey before the AES-GCM per-key limit
  (RFC 8446 5.5); unoffered values fail closed. `std/x509` verifies P-384
  ECDSA SHA-384/512 certificate signatures and exposes SPKI DER; TLS key
  exchange remains X25519/P-256. Local interop `scripts/test_tls_client.mjs`
  is 252 checks.
- Live suite `scripts/test_https.mjs` (`npm run test:https`, also in
  `npm test`, native only) prints URL, suite/group, cert subject, chain
  length, result, bytes and time. Skips plainly when offline (`--skip-network`,
  `--offline`, `VELITH_SKIP_NETWORK=1`, `VELITH_SKIP_HTTPS_NETWORK=1`) or
  when a host is unreachable. Positives: example.com, jsonplaceholder JSON,
  chunked server, redirect chain. Negatives: badssl.com expired, wrong.host,
  self-signed, untrusted-root and TLS 1.2-only, plus empty trust store,
  downgrade refusal and pin mismatch. badssl.com currently refuses TLS 1.3
  before ServerHello, so those rows prove handshake refusal; local Node TLS
  1.3 tests cover certificate-specific negatives.
- CLI: `velith run examples/https-get/main.vel <url>` (flags `--trust`,
  `--pin-spki`, `--pin-cert`) prints status, headers and body; real
  transcript `examples/https-get/transcript.txt`. Extra positionals after
  the file now reach the program via `programArgs`. Docs page
  `docs/https.html`; honest limits: no HTTP/2, no P-384/P-521 TLS key
  exchange, no revocation, no IPv6 host names, no proxy support, no cookie jar.

## HTTPS server, TLS server and cert command (v0.42.0, D-0066)

- `velith cert` / `velith cert self-signed` (compiler `cert` command,
  `compiler/src/cert.ts`): writes a self-signed localhost certificate and key
  in PEM (`cert.pem`/`key.pem` default, `--out`, `--cert`, `--key`), key type
  `--type p256|ed25519` (alias `--key-type`), repeatable `--host` SANs added
  to `localhost`/`127.0.0.1`/`::1`, `--days` (default 30), `--force` to
  overwrite. Random serial, `basicConstraints CA:false`, `keyUsage digitalSignature`, EKU `serverAuth`. Refuses overwrite without `--force`,
  wildcard/invalid host names, prints paths, SANs, key type, validity end and
  leaf SHA-256 fingerprint; key mode is `0600`, cert `0644`. Uses Node crypto
  and hand-built X.509 DER, not openssl. Not a CA, not ACME, not wildcard
  issuance.
- `std/sig` signing/private keys: Ed25519 (RFC 8032), deterministic ECDSA
  P-256 (RFC 6979, SHA-256), RSA PKCS#1 v1.5 SHA-256/384/512 and RSA-PSS
  SHA-256 salt 32 since v0.55, PKCS#8/SEC1/PKCS#1 private-key parsing for
  Ed25519, EC P-256 and RSA, clear errors for unknown curves/lengths/encrypted
  keys, keys under 2048 bits and mismatched RSA moduli,
  `private_key_matches_public`. RSA key generation is external (OpenSSL or
  another tool).
- `std/tls_server` is native only: strict TLS 1.3 server over blocking
  `std/net` with ClientHello validation, X25519/P-256 key shares and
  HelloRetryRequest, suite 0x1301 only, offered/signable schemes only
  (0x0403/0x0807), Certificate/CertificateVerify/Finished, client Finished
  verification, app data, `close_notify`, KeyUpdate send/receive, ALPN
  `http/1.1` when offered, and fail-closed MAC/order/duplicate/plaintext/
  oversize/renegotiation checks. Wasm builds give E0401 naming the native-only
  call.
- `std/http` HTTPS server: `https_server(host, port, cert_path, key_path)` +
  `.route(...)`/`.serve()`, `https_serve(port, cert_path, key_path, handler)`
  and `https_serve_on(...)`. Reuses plain HTTP parsing and responses, cap 64
  (over-cap closes before handshake), 5 s read timeout, clear startup errors
  for unreadable cert, bad key and key/cert mismatch. Wasm E0401 names the
  native-only call.
- Tests: `scripts/test_tls_server.mjs` (`npm run test:httpsserver`, native
  only, in `npm test`, offline-safe, skips when Node TLS is unavailable)
  passes 77 checks with real Node `tls.connect` clients against real Velith
  TLS servers: P-256, Ed25519 and RSA (v0.55, RSA-PSS SHA-256 0x0804) certs,
  SNI/ALPN, 200 over TLS, KeyUpdate,
  131072-byte body, 40000-byte POST echo, raw HRR, and forced failures
  (untrusted cert, wrong hostname, expired cert, key/cert mismatch, tampered
  Finished, unsupported ALPN, renegotiation injection, bad files), plus plain
  HTTP unchanged and Wasm E0401. `npm run test:sig` is now 321 checks.
- CLI example and docs: `examples/https-server/main.vel` serves `/` and
  `/health` on `127.0.0.1:8443` with `HOST`/`PORT`/`CERT`/`KEY` overrides;
  `examples/https-server/transcript.txt` is real output captured on
  2026-12-22 (`velith cert self-signed`, server start, curl -v over TLS 1.3
  with subject/leaf SHA-256 fingerprint/200/body, Node `tls.connect` second
  request, and curl exit 60 refusal with a different CA).
  `docs/https-server.html` gives the exact three commands, per-OS local trust
  steps and what it is NOT (not public hosting, no ACME/Let's Encrypt, no
  client certs, no HTTP/2, no session resumption, no OCSP stapling, no
  wildcard issuance; RSA certificates are supported since v0.55 with external
  key generation; self-signed means other machines do not trust it). Certificate issuance is specified in
  [19-issuing-certificates.md](19-issuing-certificates.md).


## Keep-alive and `velith serve` (v0.43.0, D-0067)

- `std/net` gains `interrupted() -> Bool`: the C runtime installs SIGINT and
  SIGTERM handlers at `net::listen`, makes `net::poll` return early when a
  signal arrives, and `std/http`'s plain and HTTPS serve loops close all open
  clients and the listener, returning `Ok(true)`. Both servers now default to
  keep-alive: several sequential requests on one connection, no pipelining,
  `connection: keep-alive`, client `Connection: close` honored, 5 s idle
  timeout, 64-connection cap, `Content-Length` or chunked framing, JSON 400
  plus a clear `malformed request` log line on bad input. `server_once` and
  `https_server_once` preserve one request per connection. On Wasm every
  socket call, including `interrupted`, fails with E0401 naming the native
  target.
- `velith serve [dir]` is a new native-only CLI command in
  `compiler/src/serve.ts`, wired in `compiler/src/cli.ts`; `--wasm` and
  `--target wasm` fail with E0401. Flags: `--port` (8080), `--host`
  (127.0.0.1), `--tls`, `--cert`, `--key`, `--index` (index.html),
  `--no-index`, `--gzip`, `--log`, `--quiet`, `--cors` (off). `--tls` with no
  cert/key generates `.velith/cert.pem` and `.velith/key.pem` with the
  `velith cert` code path (or reuses both when present), prints the leaf
  SHA-256 fingerprint computed from the certificate DER and the exact
  `curl --cacert .velith/cert.pem https://localhost:<port>/` command.
- Serving rules: paths resolve against the root; raw `..`, encoded `%2e%2e`,
  encoded slashes `%2f`/`%5c`, NUL/`%00`, literal backslashes, invalid
  percent-encoding and symlinks escaping the root return 400 with a clear
  message; missing files return 404 using the site `404.html`; directory
  listings are never generated and `--no-index` disables the index file.
  MIME types cover html/htm, css, js/mjs, json, wasm, svg, png, jpg/jpeg,
  webp, ico, woff2, txt, md and pem (octet-stream otherwise). ETag,
  Last-Modified, If-None-Match/If-Modified-Since 304 without a body, HEAD with
  identical headers and no body, single Range 206 with Content-Range and 416
  with `Content-Range: bytes */size`, 405 with Allow for other methods, and
  OPTIONS 204 only with `--cors`. `--gzip` only compresses compressible types
  when the client sends `Accept-Encoding: gzip`, sends `Vary: Accept-Encoding`,
  never compresses ranges or png/jpg/webp/ico/woff2, and logs the saving
  (`gzip=1448->781 (46% saved)`). Each request log line has method, path
  without query values, status, bytes, duration and `tls=yes|no`; `--quiet`
  suppresses logs and `--log` explicitly enables them.
- Tests and proof: `scripts/test_serve.mjs` (`npm run test:serve`, 127 checks,
  in `npm test`) starts real `velith serve` processes on loopback and uses
  real Node http/https clients for 200, 404 page, 405, HEAD, 304 after ETag
  and If-Modified-Since, 206/416, keep-alive reuse on one socket (same client
  port, reused socket, `connection: keep-alive`), gzip on/off/ranges,
  traversal attempts (raw `..`, `%2e%2e`, encoded slash, NUL, backslash,
  escaping symlink), CORS, `--quiet`, generated TLS certificate with matching
  leaf fingerprint, HTTPS keep-alive, 5 s idle timeout closing the socket,
  SIGINT closing an open connection, and `--wasm` E0401. `examples/serve-site/`
  holds the real site and `transcript.txt` (2026-12-22: start log, curl -sv
  showing ALPN http/1.1/using HTTP/1.x and Connection: keep-alive, curl -I
  304, curl -r 0-99 206, traversal 400, gzip saving, SIGINT shutdown).
  `docs/serve.html` shows the commands, flags table, keep-alive change, path
  rules, screenshot `docs/assets/serve-local-https.png`, transcript, tests and
  what it is not. Honest limits: local only, no ACME/Let's Encrypt, no HTTP/2,
  no compression for ranges, no caching proxy, no virtual hosts, no CGI, no
  process manager, single-threaded event loop so one slow client can hold the
  loop, no directory listing, no auth; self-signed certificates stay local.
  Not verified: CI push (token lacks workflow scope), Windows/macOS builds;
  the v0.41 badssl alert-40 caveat remains (badssl.com refuses TLS 1.3 before
  ServerHello, so live negative rows prove handshake refusal, not certificate
  rejection). HTML visual fix: `.code-block` code colour in light theme is
  enforced by a cascade-aware contrast check in `scripts/check_site.mjs`
  (>= 4.5, 2129 checks).

## WebSockets in the native stdlib (v0.44.0, D-0068)

`stdlib/ws.vel` is registered as `std::ws` and works on native C (and pure
parts on Wasm). `ws::connect(url, headers)` accepts `ws://` and `wss://`;
wss uses `std/tls_client` with the shipped CA bundle or `VELITH_CA_BUNDLE`,
and `ws::connect_with_trust(url, headers, pemOrPath)` reuses the same checks
with an explicit trust store. There is no insecure skip-verify option. The
client verifies `Sec-WebSocket-Accept`, masks every client frame, rejects
masked server frames and other protocol errors with the right close code
first, answers pings, ignores pongs, and waits briefly for the peer close on
`close(code, reason)`. Server routes are `server.ws(path, handler)` and
`server.ws_protocol(path, protocol, handler)` on plain and HTTPS servers;
`http::websocket(req)` validates a request manually. The upgrade logs as
`<scheme>: 101 Switching Protocols <path> (websocket id=N, tls=... )`, keeps
the 64-connection cap, caps per-connection queues at 64 frames / 256 KiB,
pings every 2 s and closes idle clients with `1001` after 5 s. A Wasm build
that attempts `wss://` fails with `E0401` naming `net::read_bytes` in
`std/tls_client`. Docs page: `docs/ws.html`; chat app:
`examples/chat-server/main.vel` and `docs/chat.html`. Tests:
`scripts/test_ws.mjs` (`npm run test:ws`, in `npm test`, 51 checks) with real
processes, raw frames and a generated certificate; self-signed certs are
local only. Limits: no permessage-deflate, no HTTP/2 or HTTP/3, no SSE, no
origin check, single-threaded poll loop, no clustering, no auth/persistence,
memory-only history and one subprotocol only. Not verified: CI push (token
lacks workflow scope), Windows/macOS builds; the badssl alert-40 caveat
remains.
