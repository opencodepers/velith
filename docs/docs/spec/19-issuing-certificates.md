# 19. Issuing local certificates (`velith cert`)

Status: implemented in v0.42.0 (D-0066). The command is native compiler
tooling implemented in `compiler/src/cert.ts`; the generated certificate and
key are consumed by `std/tls_server` and `std/http`. The user-facing page is
`docs/https-server.html`.

## Purpose

`velith cert` issues a self-signed localhost certificate and private key so a
Velith HTTPS server can be reached as `https://localhost` by curl, a Node
client or a browser after that client is told to trust the generated
certificate. It is local development tooling only. It is not a CA, not ACME,
not public hosting and not wildcard issuance.

## Command

```
velith cert [self-signed] [options]
```

`velith cert` and `velith cert self-signed` are the same command; the second
form is the explicit spelling. The command works on native builds only and
uses Node crypto plus hand-built X.509 DER; it does not shell out to openssl.

| Option | Meaning |
| --- | --- |
| `--type p256\|ed25519` (alias `--key-type`) | Key and signature algorithm; default `p256`. |
| `--host NAME` | Add a SAN DNS name or IP address; repeatable. Default SANs are always `localhost`, `127.0.0.1` and `::1`. Wildcards and invalid host names are refused. |
| `--out DIR` | Directory for the default `cert.pem` and `key.pem` paths. Default is the current directory. |
| `--cert PATH` | Explicit certificate output path. |
| `--key PATH` | Explicit private-key output path. |
| `--days N` | Validity window in days, default 30. `notBefore` is backdated 5 minutes for clock skew and `notAfter` is `notBefore + N days`. |
| `--force` | Allow replacing existing certificate/key files. Without it, an existing file is an error. |

## Output certificate and key

- PEM-encoded X.509 v3 certificate and PKCS#8 private key.
- Subject: `CN=localhost`. Issuer equals subject (self-signed).
- SANs: `localhost`, `127.0.0.1`, `::1` plus any `--host` values, in order.
- Random serial number.
- `basicConstraints` with `CA:false` (the certificate is a leaf, not a CA).
- `keyUsage` with `digitalSignature`.
- `extendedKeyUsage` with `serverAuth`.
- Key type: ECDSA P-256 (signature scheme `ecdsa_secp256r1_sha256`, 0x0403)
  or Ed25519 (`ed25519`, 0x0807).
- File modes: the certificate is written mode `0644`; the private key is
  written mode `0600` and is never written with loose permissions.
- Stdout prints the certificate and key paths, subject, SANs, key type,
  validity end and the leaf SHA-256 fingerprint (uppercase hex bytes separated
  by colons).

## Key and certificate checks

`std/tls_server` loads the certificate and parses the private key through
`std::sig` (Ed25519 PKCS#8, EC P-256 PKCS#8/SEC1, or RSA PKCS#8/PKCS#1 since
v0.55) before any handshake. It
derives the public key from the private key and compares it with the
certificate SPKI; a mismatch fails at startup with a clear error. Unknown
curves, unknown key lengths, encrypted keys and unsupported key types are
refused with clear errors. Since v0.55 RSA 2048 certificates are supported
(`velith cert --key rsa` or `--type rsa`) and the server signs CertificateVerify
with RSA-PSS SHA-256 (0x0804); it never selects a signature scheme the loaded
key cannot sign. RSA key generation for arbitrary keys stays outside Velith
(use OpenSSL or another tool).

## Trust

Other machines do not trust a self-signed certificate by default. A client
must add this exact certificate (the generated `cert.pem`) to its trust store
or pass it explicitly, for example `curl --cacert cert.pem`, Node
`tls.connect({ ca })`, macOS Keychain, Windows Trusted Root store,
`update-ca-certificates` on Debian/Ubuntu or `update-ca-trust` on Fedora/RHEL.
Short per-OS instructions are on `docs/https-server.html`. Because the
certificate has `CA:false`, trusting it only makes clients accept that leaf
for its SANs; it is not a general-purpose CA.

## What it is not

- Not public-internet hosting and not a production certificate service.
- No ACME / Let's Encrypt, no domain validation and no renewal.
- No client certificates, no wildcard issuance, no OCSP stapling and no CRL.
- No HTTP/2, no session resumption/PSK tickets and no Certificate
  Transparency.
- RSA signing exists since v0.55 for certificate authentication (`velith cert --key rsa`); RSA key generation for arbitrary keys is external (OpenSSL or another tool). There is no client-certificate signing path.

## Verification

`scripts/test_tls_server.mjs` (`npm run test:httpsserver`, 77 checks) invokes
`velith cert` to create P-256 and Ed25519 certificates and runs real Velith TLS
servers behind real Node `tls.connect` clients. `examples/https-server/`
contains the example program, the committed generated certificate/key and the
real transcript recorded on 2026-12-22 (curl -v over TLS 1.3 with subject and
leaf SHA-256 fingerprint, 200 and body, a Node client second request, and a
curl refusal with a different CA). `compiler/tests/v042.test.ts` checks the CLI
flags, overwrite refusal, key mode 0600, printed fingerprint and certificate
fields.


## Use from `velith serve --tls` (v0.43.0)

`velith serve [dir] --tls` with no `--cert`/`--key` uses the same
`generateSelfSignedCert` code path into `.velith/cert.pem` and
`.velith/key.pem` (reusing both when they already exist), prints the leaf
SHA-256 fingerprint computed from the certificate DER, and prints the exact
`curl --cacert .velith/cert.pem https://localhost:<port>/` line. Certificates
are self-signed and stay local; `velith serve` is not ACME and not public
hosting. See [20-static-file-server.md](20-static-file-server.md).
