# 06. Modules and packages

Status: v0.6 implements simple modules: one file is one module, `import name`
and `import name as alias` load a `.vel` file relative to the importing
file, and all top-level items are exported (D-0026). v0.13 adds `velith.toml`
manifests, local path dependencies, `std::io` / `std/io` (native built-in)
and `std::json` / `std/json` (pure Velith), with `::` and `/` module paths
(D-0036, [14-cli-packages-and-native-stdlib.md](14-cli-packages-and-native-stdlib.md)).
v0.32 adds the built-in `std::math` module, pure Velith `std::format`, and
`std::time` over three hidden clock built-ins (D-0056). v0.33 adds native-only
TCP sockets in `std::net` and a pure Velith HTTP/1.1 server and client in
`std::http` (D-0057). v0.34 adds `net::poll` readiness and a single-threaded
poll loop in the HTTP server (D-0058). v0.35 adds pure Velith `std::crypto`
(SHA-256, HMAC-SHA256, base64, hex and constant-time compare on C and Wasm)
with native-only `random_bytes` (D-0059). v0.36 adds X25519, AES-128/256-GCM,
HKDF-SHA256 and PBKDF2-HMAC-SHA256 to `std::crypto`, plus a PBKDF2 password
demo and phone-width wrap checks (D-0060). v0.37 adds pure Velith `std::tls`
(record layer, key schedule, handshake message/extension codecs, transcript
hash and HelloRetryRequest) on top of `std::crypto`, proved against RFC 8448
(D-0061). v0.38 adds pure Velith `std::sig` (Ed25519, ECDSA P-256, RSA-PSS,
RSA PKCS#1 v1.5 over SHA-256, P-256 ECDH, strict TLS SignatureScheme dispatch)
and RFC 8446 CertificateVerify input construction in `std::tls`, plus SHA-512
and HMAC-SHA512 in `std::crypto` (D-0062). v0.39 adds pure Velith `std::x509`
(strict DER, X.509 parsing, RSA/ECDSA/Ed25519 certificate signature checks,
RFC 6125 hostname/IP matching, validity, chain verification and PEM/DER trust
stores) with SHA-384 in `std::crypto` and RSA PKCS#1 SHA-384/512 in `std::sig`
(D-0063), and a scroll-box table guard in `scripts/check_site.mjs`.
Selective imports, interface files and the registry are still planned.
v0.85 adds `pub` visibility with explicit module exports (D-0190).

## Files and modules

- One `.vel` file is one module.
- The module name is the file name without `.vel`: `math.vel` is module
  `math`.
- A folder of modules is a package. A package has a `velith.toml` manifest
  (see [08-package-manager.md](08-package-manager.md)).
- The entry file of an executable package is `src/main.vel`. The entry file
  of a library package is `src/lib.vel`.

Example layout:

```
my_app/
  velith.toml
  src/
    main.vel        // module my_app::main
    math.vel        // module my_app::math
    text/
      format.vel    // module my_app::text::format
```

## Imports (implemented, v0.6)

```vel
import math
import math as m

fn main() {
    print(math::add(1, 2))
    print(m::double(4))
}
```

Rules:

- `import name` loads `name.vel` from the same folder as the importing file.
- With a `velith.toml` project (v0.13), a name that is not a local file is
  resolved next: exact dependency package name loads its manifest entry, then
  a plain module name in a dependency entry folder, then the standard library
  (`tensor`, `nn`, `json`, `json_file`, `text`, `format`, `time`, `net`,
  `http`, `crypto`, `tls`, `sig`, `x509`), then built-in `io` and `math`. Module paths may use `::` or `/`:
  `import std::io`, `import std/io`, `import std::json`, `import std/json`,
  `import std::math`, `import std::time`, `import std::format`,
  `import std::net`, `import std::http`, `import std::crypto`, `import std::tls`, `import std::sig`, `import std::x509` (D-0036, D-0056, D-0057, D-0059, D-0061, D-0062, D-0063). A local
  `math.vel` next to the importing file takes priority over the built-in
  module for plain `import math`; `import std::math` always selects the
  built-in module.
- Use items through the module name or alias: `math::add(1, 2)`,
  `m::Point { x: 1.0, y: 2.0 }`, `m::Color::Red`, and in a pattern
  `m::Color::Red(v)`. Types in annotations also work: `m::Point`,
  `List<m::Point>`.
- `import name as alias` changes the name used in that file. An alias must be
  unique in one file and must not be a built-in type name.
- Visibility (v0.85): `pub fn`, `pub struct` and `pub enum` export an item.
  In a module that declares at least one `pub` item, every item without
  `pub` is private to that module. A module with no `pub` item keeps the
  v0.6 all-exported rule for compatibility. See Visibility below.
- Imports must come before `fn`, `struct` and `enum` declarations.
- Import cycles between modules are E0406, with the cycle path in the error.
  A missing module file or an item that the module does not export is also
  E0406.
- The CLI compiles the root file plus every imported file as one program.
  Imported items get an internal prefix; the root file's names stay as
  written. An imported module may have its own `fn main`; it is not the entry
  point. Only the root file needs `main`.
- Selective imports (`import m::{a, b}`) and `import path::*` are still
  planned. Registry packages are planned; local path dependencies work in v0.13.

## Built-in `web` module (implemented, v0.7)

`import web` (or `import web as alias`) imports the built-in DOM module for
WebAssembly builds. It has no `.vel` file and is always available. Its
functions and the `Node` type are described in
[10-web-and-playground.md](10-web-and-playground.md). The browser playground
accepts `import web`, resolves `import name` to project files first and then
to the bundled `tensor` and `nn` standard library (v0.10).

## Visibility (implemented, v0.85; fields and methods in v0.86)

- `pub fn`, `pub struct` and `pub enum` make an item visible to other
  modules. `pub` is a top-level declaration keyword only; `pub` inside a
  block is E0203 and `pub proof` is E0203.
- A module with at least one `pub` item uses **explicit exports**: every
  top-level item without `pub` is private to that module. A module with no
  `pub` item keeps the old v0.6 rule (all top-level functions, structs and
  enums are exported). This keeps every v0.6-v0.84 module source valid.
- Private items still work inside their own module, including calls from
  exported functions. Importing a module and using a private item from
  another file is a named error at the use site:

  | Private item used from another module | Code | Message shape |
  | --- | --- | --- |
  | function (call or function value) | `E0333` | `error[E0333]: function \`m::f\` is private in module \`m\`` |
  | struct (literal or type annotation) | `E0334` | `error[E0334]: struct \`m::S\` is private in module \`m\`` |
  | enum (value, pattern or type annotation) | `E0335` | `error[E0335]: enum \`m::E\` is private in module \`m\`` |
  | private struct field (read, write or literal value) | `E0336` | `error[E0336]: field \`m::S.x\` is private in module \`m\`` |
  | private method (call or method value) | `E0337` | `error[E0337]: method \`m::S.f\` is private in module \`m\`` |

  Top-level item checks run in the module loader before type checking. Field
  and method checks run in the shared checker before code generation, so the
  native C and Wasm back ends report the same code, message, file and line.
- `pub` is also accepted on struct fields and struct methods. A struct with
  at least one `pub` field exports only its `pub` fields; a struct with no
  `pub` field keeps every field public (v0.85 compatibility). A receiver type
  with at least one `pub` method exports only its `pub` methods; a type with
  no `pub` method keeps every method exported. Members can always be used
  inside their own module, including through `pub` wrapper functions.
- `pub(pkg) fn` and `pub(pkg)` on a field are refused with E0202 (`pub(pkg)`
  visibility is not supported yet). Package-scoped visibility and `pub const`
  do not exist. `pub` on an enum variant is E0203: enum payload fields stay
  public.
- Missing module exports and cycles stay E0406. Lint warnings for unused
  private items are not added.

## Names (planned, phase 2)

- Modules and functions use `snake_case`.
- Types use `PascalCase`.
- Constants use `UPPER_SNAKE_CASE`.
- A module name must not start with a digit and must not be a keyword.

## The standard library (partly implemented, v0.13, v0.40)

The standard library is a set of modules under `std::`. `std::io` (native
built-in), `std::json` (Velith source), `std::text` (v0.22), `std::format`
(v0.32), `std::math` (v0.32, built-in), `std::time` (v0.32), `std::net`
(v0.33, native built-ins plus Velith address helpers; `poll` in v0.34) and
`std::http` (v0.33, pure Velith on `std::net`, `std::json` and `std::time`;
poll loop in v0.34) and `std::crypto` (v0.35, pure Velith SHA-256, HMAC-SHA256,
base64, hex and constant-time compare on C and Wasm; v0.36 adds X25519,
AES-128/256-GCM, HKDF-SHA256 and PBKDF2-HMAC-SHA256; native-only `random_bytes`),
`std::tls` (v0.37, pure Velith TLS 1.3 handshake layer on `std::crypto`:
record layer, key schedule, message/extension codecs, transcript and HRR;
v0.38 adds CertificateVerify input construction; proved by RFC 8448) and
`std::sig` (v0.38, pure Velith Ed25519, ECDSA P-256, RSA-PSS, RSA PKCS#1 v1.5
verification, P-256 ECDH, TLS SignatureScheme dispatch; v0.39 adds RSA
PKCS#1 SHA-384/512), `std::x509` (v0.39, strict DER, X.509 parsing,
certificate signature checks, RFC 6125 hostname/IP matching, validity, chain
verification and PEM/DER trust store) are implemented; see
[14-cli-packages-and-native-stdlib.md](14-cli-packages-and-native-stdlib.md)
and [13-apps-and-stdlib.md](13-apps-and-stdlib.md). The rest is planned:

| Module | Contents |
| --- | --- |
| `std::io` | Implemented (v0.13, native only): `print`, `eprintln`, `read_line`, `args`, `env`, file and folder helpers, `read_file`, `write_file`, `append_file`, `file_exists`, `remove_file`, `make_dir`, `list_dir` |
| `std::json` | Implemented (v0.13, C and Wasm): `stdlib/json.vel` with `Json`, `parse`, `serialize`, key/index get and set |
| `std::text` | Implemented (v0.22, C and Wasm): `stdlib/text.vel` with `Builder` (`push`, `push_char`, `push_int`, `push_float`, `to_string`, `length`) |
| `std::format` | Implemented (v0.32, C and Wasm): `stdlib/format.vel` with `format_fixed`, `format_grouped`, `format_thousands`, `format_percent`, `group_digits`, `round_half_up` |
| `std::math` | Implemented (v0.32, C and Wasm built-in): `sqrt`, `pow`, `exp`, `log`, `log10`, `sin`, `cos`, `tan`, `floor`, `ceil`, `round`, `trunc`, `min`, `max`, `clamp`, `abs`, `sign`, `hypot`, constants `PI` and `E` |
| `std::time` | Implemented (v0.32, C and Wasm): `now_ms`, `now_secs`, `elapsed_ms`, `elapsed_secs`, `days_from_date`, `date_from_days`, `weekday`, `iso_date`, `split_duration`, `pad_left`, `pad2`; `sleep_ms` native only, Wasm gives E0401 |
| `std::net` | Implemented (v0.33/v0.34, native only): TCP `connect`, `connect_timeout`, `listen`, `accept`, `read`, `write`, `write_all`, `set_timeout`, `poll(fds, timeout_ms) -> Result<List<Int>, String>`, `close`; v0.43 adds `interrupted() -> Bool` (set by SIGINT/SIGTERM so serve loops can stop and close open connections); `SocketAddr`, `socket_addr`, `parse_addr`, `addr.text()`. `import std::net` compiles on Wasm; a call (including `poll`) is E0401 |
| `std::http` | Implemented (v0.33/v0.34/v0.41/v0.42/v0.43, native only, pure Velith): request parsing, routing by method and path, response helpers, JSON responses, a single-threaded poll-loop `Server` with bounded connections (64; JSON 503 when full), a 5 s idle timeout and keep-alive by default since v0.43 (several sequential requests per connection, `connection: keep-alive`, client `Connection: close` honored, `Content-Length` or chunked framing, no pipelining; `server_once`/`https_server_once` keep one request per connection), malformed requests fail closed with JSON 400 and a clear log line, SIGINT/SIGTERM closes open connections, plus client `get`/`get_simple`/`get_json` with headers and timeout, the v0.41 `https://` client, and the v0.42 HTTPS server (`https_server`, `https_server_once`, `https_serve`, `https_serve_on`, `HttpsServer`). Limits: single-threaded poll loop, bounded connections, a slowloris client can hold a slot until the idle timeout, no async syntax, no chunked request bodies, no WebSockets, no HTTP/2; `velith serve [dir]` static serving is a native CLI command specified in chapter 20 |
| `std::crypto` | Implemented (v0.35, TLS primitives v0.36, C and Wasm): byte strings are `List<Int>` with values 0..255; `bytes_from_string`, `sha256(bytes) -> List<Int>`, `sha256_hex(string)`, `sha256_bytes_hex`, `hmac_sha256(key, message)`, `hmac_sha256_hex`, `constant_time_eq`, `base64_encode`, `base64_decode` (standard alphabet, padded or unpadded input, clear errors), `hex_encode`, `hex_decode`, `x25519_public`/`x25519_shared` (RFC 7748, low-order rejection), `aes_gcm_encrypt`/`aes_gcm_decrypt` with `aes128_gcm_*`/`aes256_gcm_*` (12-byte nonce, 16-byte tag, AAD, bad tag rejected), `hkdf_extract`/`hkdf_expand`/`hkdf_sha256` (RFC 5869), `pbkdf2_hmac_sha256` (RFC 8018), `sha384`/`sha384_hex`/`sha384_bytes_hex` (v0.39, FIPS 180-4), `sha512`/`sha512_hex`/`sha512_bytes_hex` (v0.38, FIPS 180-4), `hmac_sha512`/`hmac_sha512_hex` (v0.38, RFC 4231), and native-only `random_bytes(n)` from `/dev/urandom` (limit 1 MiB). Tested against FIPS 180-4, RFC 4231, RFC 4648, RFC 7748, NIST SP 800-38D, RFC 5869 and RFC 7914 vectors (207 assertions) by `npm run test:crypto`, and the SHA-512/HMAC-SHA512 vectors by `npm run test:sig`. Limits: primitives only (the handshake layer is `std::tls`, signatures are `std::sig`, certificate parsing and trust store are `std::x509`); no ChaCha20-Poly1305, no SHA-1, no Argon2/scrypt, no secure memory zeroing; Wasm compiles `import std::crypto` and runs all pure functions, but a `random_bytes` call is E0401 |
| `std::tls` | Implemented (v0.37, C and Wasm, pure Velith on `std::crypto`, no network): TLS 1.3 handshake layer with TLSCiphertext record write/read (content type 23, legacy version 0x0303, inner content type and padding, nonce = IV XOR sequence, per-direction fail-closed sequence numbers, alerts and `close_notify`, typed AEAD failure with no partial plaintext), the SHA-256 key schedule with exact `tls13 ` labels (early, handshake, c/s handshake traffic, master, c/s application traffic, exporter/resumption master, resumption PSK, finished key/verify_data), handshake codecs for ClientHello, ServerHello and HelloRetryRequest, EncryptedExtensions, Certificate, CertificateVerify, Finished, NewSessionTicket and KeyUpdate, extensions supported_versions/supported_groups/signature_algorithms/key_share/server_name/ALPN and a pre_shared_key decode stub, and transcript hashing with HRR `message_hash`, plus (v0.38) `certificate_verify_input`/`server_certificate_verify_input`/`client_certificate_verify_input` for the RFC 8446 section 4.4.3 signed bytes. Tested by `npm run test:tls` (also in `npm test`, 181 checks against RFC 8448 sections 3 and 5, byte-for-byte records, Finished both sides, negative record tests). Limits: no handshake certificate/signature wiring inside `std::tls` (verification is in `std::sig`, certificates and trust store in `std::x509`; live wiring is in `std::tls_client` v0.40), no P-256 key_share wiring (P-256 ECDH is in `std::sig`), PSK decode stub only, no KeyUpdate key rotation or AES-GCM usage limits, no sockets, no `https://` in `std::http` |
| `std::sig` | Implemented (v0.38/v0.42, C and Wasm, pure Velith): `ed25519_verify` (RFC 8032), `p256_public_key_from_private`, `p256_ecdh` (RFC 5903), `ecdsa_p256_verify_sha256`/`ecdsa_p256_verify_digest`/`ecdsa_p256_verify_digest_rs` (DER or raw r||s), `rsa_pss_verify_sha256`/`rsa_pss_verify_sha256_salt` (salt 32), `rsa_pkcs1_verify_sha256`, `rsa_pkcs1_verify_sha384`/`rsa_pkcs1_verify_sha512` (v0.39), `PublicKey` and constructors, `tls_sig_scheme_supported`/`tls_sig_scheme_name`, `verify_dispatched` for 0x0403, 0x0807, 0x0804, 0x0809, 0x0401; v0.42 adds `PrivateKey`, `ed25519_public_from_private`, `ed25519_sign` (RFC 8032), `ecdsa_p256_sign_digest_rs`/`ecdsa_p256_sign_sha256`/`ecdsa_p256_sign_digest` (deterministic RFC 6979, SHA-256), `sign_dispatched` (0x0403/0x0807, plus RSA schemes 2052/2057/1025/2049 since v0.55), `parse_private_key_der`/`parse_private_key_pem` (Ed25519 PKCS#8, EC P-256 PKCS#8/SEC1, RSA PKCS#8 and PKCS#1 `RSA PRIVATE KEY` since v0.55; encrypted/unknown refused), `private_key_to_pkcs8_pem`, `private_key_matches_public`; v0.55 adds `rsa_sign_pkcs1_v1_5` (SHA-256/384/512), `rsa_sign_pss`/`rsa_sign_pss_salt` (SHA-256, salt 32), `rsa_sign_pkcs1_v1_5_sha256/384/512`, `rsa_public_key_from_spki_der` and `rsa_parse_public_der`. Tested by `npm run test:sig` (321 checks on native and Wasm, including RFC 8032 and RFC 6979 vectors and private-key parsing) and RSA SHA-384/512 by `npm run test:x509`. Limits: RSA signing exists since v0.55, but RSA key generation is not in Velith (use OpenSSL or another tool; `velith cert --key rsa` generates a local certificate key through Node crypto), keys under 2048 bits or with a mismatched modulus are refused, and PSS uses a deterministic salt; certificate parsing/trust store live in `std::x509`; wired into live handshakes by `std::tls_client` (v0.40) and `std::tls_server` (v0.42); no P-384/P-521 or TLS SHA-384/512 schemes; not constant-time for private-key use |
| `std::x509` | Implemented (v0.39, C and Wasm, pure Velith): strict DER reader (definite-length TLV only; rejects indefinite/non-minimal lengths/tags, leading-zero lengths, overruns, trailing bytes, nesting beyond 16), X.509 parsing (`parse_der_certificate`, version, serial, inner/outer algorithm OIDs, raw issuer/subject DER, strict UTCTime/GeneralizedTime, SPKI RSA/EC P-256/Ed25519, basicConstraints, keyUsage, EKU serverAuth, SAN dNSName/iPAddress, SKI/AKI), `certificate_verify_signature` via `std::sig` (RSA PKCS#1 SHA-256/384/512 >=2048 bits, ECDSA P-256 SHA-256, Ed25519, outer == inner), `certificate_valid_at` with caller Unix time and explicit skew, RFC 6125 `match_hostname` (ASCII only, IDNA non-ASCII rejected, A-labels raw, left-most whole-label wildcard only, no partial/multi/`*.*`, no CN fallback) and `match_ip_address`, `load_trust_store_pem`/`load_trust_store_der` (no hardcoded roots, no accept-anything), `verify_certificate_chain` (leaf first, DER issuer/subject, CA issuers, leaf not CA, pathLen, AKI/SKI preference, signature each link, max 8, root byte-identical in trust store) and `verify_server_certificate`. Tested by `npm run test:x509` (313 checks native and Wasm) on the committed OpenSSL PKI and real public roots in `testdata/x509/`. Limits: no CRL/OCSP, no P-384/P-521 or ECDSA SHA-384/512, no name constraints or Certificate Transparency, no signing; wired into live handshakes by `std::tls_client` (v0.40), not by `std::tls` |
| `std::tls_client` | Implemented (v0.40, native only, pure Velith on `std::net`, `std::crypto`, `std::tls`, `std::sig`, `std::x509`): real TLS 1.3 client state machine with `TlsClientOptions`, `tls_client_options`, `tls_client_connect`, `tls_client_send`, `tls_client_send_text`, `tls_client_read`/`tls_client_receive`, `tls_client_read_to_close`, `tls_client_close`, `tls_client_peer_closed`, `tls_client_records_sent`/`received`, `tls_client_scheme_name`. Offers only TLS 1.3 (0x0304), `TLS_AES_128_GCM_SHA256` (0x1301), X25519 key_share (0x001d), SNI for DNS names, ALPN `http/1.1` and signature schemes 0x0403, 0x0807, 0x0804, 0x0401; fail-closed ServerHello/EncryptedExtensions/Certificate/CertificateVerify/Finished handling; mandatory `std::x509` chain verification against caller PEM/DER trust store, hostname/IP SAN, caller time + skew, leaf-key checks; `std::sig::verify_dispatched` over `server_certificate_verify_input`; server Finished MAC, client Finished, application data and `close_notify`. Fails closed on unoffered version/suite/group/scheme, missing/duplicate/out-of-order messages, changed ServerHello/transcript, bad MAC, plaintext after ServerHello, alerts, truncation, bad lengths and oversized records. X25519 HRR supported; other groups and KeyUpdate give clear Errs. Tested by `npm run test:tlsclient` (native only, also in `npm test`, 252 checks against real Node `tls.createServer` TLS 1.3 servers with RSA-PSS, ECDSA P-256, Ed25519, IPv4 SAN, DER trust and required failures including a relay-tampered Certificate record). Wasm build gives E0401 saying TLS networking and `std/net` need the native target. Limits: no public internet server tests yet, no `https://` in `std::http`, no CRL/OCSP, no P-384/P-521 or SHA-384/512 TLS schemes, no KeyUpdate rotation, no PSK/0-RTT, no client certificates, no IPv6 server_name, one blocking connection at a time, no AES-GCM usage limits |
| `std::tls_server` | Implemented (v0.42, native only, pure Velith on `std::net`, `std::crypto`, `std::tls`, `std::sig`, `std::x509`): strict TLS 1.3 server with `TlsServerConnection`, `TlsServerCredentials`, `tls_server_credentials`, `tls_server_load_credentials`, `tls_server_accept`, `tls_server_accept_paths`, `tls_server_read`/`tls_server_receive`, `tls_server_read_to_close`, `tls_server_send`/`tls_server_send_text`, `tls_server_close`, `tls_server_peer_closed`, `tls_server_records_sent`/`received`, `tls_server_key_update`, `tls_server_key_updates_sent`/`received`, `tls_server_set_rekey_limit`/`rekey_limit`. Strict ClientHello (version, random, session-id echo, offered suites, SNI, supported_groups, key_share, signature_algorithms, ALPN), X25519 and P-256 key shares with HelloRetryRequest, suite 0x1301 only, offered and signable schemes only (0x0403/0x0807), EncryptedExtensions/Certificate/CertificateVerify/Finished, client-Finished verification, app data both ways, `close_notify`, KeyUpdate send/receive, ALPN `http/1.1` only when offered, fail-closed bad MAC/reorder/duplicate/plaintext-after-ServerHello (compat CCS allowed)/oversize/renegotiation checks, and key/cert SPKI match before handshake. Tested by `npm run test:httpsserver` (77 checks, native only) against real Node TLS 1.3 clients; Wasm gives E0401 naming the native-only call. Limits: no RSA key generation for arbitrary keys (external), no client certificates, no HRR cookie/PSK resumption/0-RTT, no OCSP stapling or CRL, leaf certificate only, no post-handshake auth |
| `std::string` | Planned: `len`, `split`, `join`, `trim`, `contains`, `replace` (currently built-ins) |
| `std::collections` | Planned: `List`, `Map`, `Set` (currently built-in types) |
| `std::fs` | Planned: files and folders |
| `std::random` | Planned: random numbers (currently `random(seed)` built-in) |
| `std::test` | Planned: test declarations and assertions (currently `#[test]` and `velith test`) |

In v0.1, `print` is a built-in function. It moves to `std::io` when modules
arrive, and stays available without an import for small programs.

## Compilation units

- The compiler compiles a package as one unit: the entry file plus every
  module it imports.
- Each module is type-checked once. Its public interface is stored in a
  `.veli` interface file (planned) so that unchanged modules are not checked
  again.
- Name mangling for the C back end: `vel_<module>_<name>` for functions in
  modules, `vel_<name>` for the single-file v0.1 core. Methods are top-level
  functions in their module and are exported with it (v0.11).

## Status

| Feature | Status |
| --- | --- |
| Single file, no imports | Implemented (v0.1 core) |
| `import name` / `import name as alias` | Implemented (v0.6, D-0026) |
| Struct methods exported with their module, imported structs as receivers | Implemented (v0.11, D-0034) |
| Built-in `web` module (Wasm DOM API) | Implemented (v0.7, D-0027) |
| Cycles and missing modules | Implemented (E0406) |
| `pub` visibility | Implemented (v0.85/v0.86, explicit exports; legacy all-exported when no `pub`; E0333/E0334/E0335/E0336/E0337) |
| Local path dependencies and manifest projects | Implemented (v0.13, D-0036) |
| Selective imports and registry packages | Planned (phase 2) |
| Standard library modules `std::io`, `std::json`, `std::text`, `std::format`, `std::math`, `std::time`, `std::net`, `std::http` | Implemented (v0.13/v0.22/v0.32/v0.33/v0.34, D-0036, D-0056, D-0057, D-0058) |
| Interface files and incremental builds | Planned (phase 2) |


## HTTPS in std::http and TLS client gaps (v0.41.0, D-0065)

`std::http` gains a native-only HTTPS client over `std::tls_client` and
`std::net`: `https_get(url, trust_store_pem_or_path)`, `https_get_default(url)`,
`https_get_pinned`, `https_post`/`https_post_default`,
`https_request(method, url, headers, body, opts)`, `https_options`/
`https_options_default`, `https_with_timeout`, `https_with_redirects`,
`https_with_max_response_bytes`, `https_with_user_agent`, `https_with_pin`
and `https_options_post`. The client splits host/port/path, writes `Host`
including non-default ports, supports GET/POST with headers and body, follows
redirects with method rules and a limit, decodes chunked/Content-Length/close
bodies, caps headers (64 KiB), request bodies (1 MiB) and responses (4 MiB
default, 8 MiB maximum), enforces a timeout, returns clear `https:` `Err`
values, and refuses empty trust stores, pin mismatches and redirects to
`http://`. `ClientResponse` adds `final_url`, `redirects`, `cipher_suite`,
`group`, `cert_subject`, `cert_issuer`, `chain_length`, `cert_sha256`,
`spki_sha256`, `bytes_sent`, `bytes_received` and `elapsed_ms`.

Trust store: `stdlib/ca-bundle.pem` (113 certificates from
`https://curl.se/ca/cacert.pem`, Mozilla data `Thu Dec 3 04:12:02 2026 GMT`,
fetched 2026-12-22) is generated by `scripts/update_ca_bundle.mjs` and ships
with the toolchain; no roots are compiled into source. Callers can replace
the file, set `VELITH_CA_BUNDLE`, or pass PEM text/path. Pinning verifies the
leaf SPKI or certificate SHA-256 on top of normal chain/hostname checks.

`std::tls_client` offers X25519 and P-256 key_share and answers a secp256r1
HelloRetryRequest through `std::sig::p256_ecdh`; unoffered groups or a group
already in key_share fail closed. Server KeyUpdate is processed and rotates
traffic keys (sending a response update when requested);
`tls_client_key_update` sends a client update; automatic rekeying runs at
2^20 records by default and before the AES-GCM per-key ceiling (RFC 8446
section 5.5). `std::tls` adds `update_traffic_secret` and
`record_state_rotate`; the key-update dispatch is proved by
`scripts/test_tls_client.mjs` (252 checks in v0.41.0; v0.40 had 252 checks).
`std::x509` adds P-384 ECDSA SHA-384/512 certificate verification, SPKI DER
and a trailing-cert retry for extra cross-signed roots; TLS key exchange
remains X25519/P-256. `std::sig` adds P-384 verification helpers. Wasm still
gives E0401 for TLS networking and `std/net` calls.

`scripts/test_https.mjs` (`npm run test:https`, also in `npm test`, native
only) runs live public positives (example.com, jsonplaceholder JSON, chunked
server, redirect chain), pin/empty-trust/downgrade checks and badssl.com
refusals, and skips plainly when offline or when a host is unreachable. Limits:
no HTTP/2, no P-384/P-521 TLS key exchange, no revocation (CRL/OCSP), no IPv6
host names, no proxy support and no cookie jar.

## WebSockets module (v0.44.0, D-0068)

`std::ws` (`stdlib/ws.vel`) is a standard module in `STDLIB_NAMES` for native
C builds and is also importable for the pure handshake/frame helpers on
Wasm; `std::http` imports it for `server.ws` / `http::websocket`. Browser
code uses the `web` module APIs (`web::ws_open`, `ws_send_text`,
`ws_send_binary`, `ws_close`, `ws_ready_state`) instead of `std::ws` sockets.
