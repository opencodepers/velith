# X.509 test certificates (v0.39)

Committed fixtures for `npm run test:x509` (`scripts/test_x509.mjs`) and the
`docs/tls.html#x509` page.

- `root.pem`, `intermediate.pem`, `leaf.pem` and their `.der` copies: small
  OpenSSL 3 test PKI (RSA 2048, SHA-256). `leaf` has SAN `example.test`,
  `www.example.test`, `*.example.test`, `alt.example.test`, `127.0.0.1` and
  `::1`.
- Variant leaves signed by the test intermediate: `wildcard-leaf`,
  `partial-wildcard-leaf`, `cn-only-leaf`, `client-leaf`, `ca-leaf`.
- `path0-root` / `path0-intermediate` / `path0-leaf`: root pathLen 0 with a CA
  intermediate below it (pathLen exceeded).
- `nonca-issuer` / `nonca-leaf`: a non-CA issuer signs a leaf.
- `rsa1024-root` / `rsa1024-leaf`: 1024-bit RSA certs rejected by the 2048-bit
  verification policy.
- `ec-root` / `ec-leaf` (ECDSA P-256 SHA-256), `ed-root` / `ed-leaf`
  (Ed25519), `rsa384-root` / `rsa384-leaf` (RSA PKCS#1 SHA-384),
  `rsa512-root` / `rsa512-leaf` (RSA PKCS#1 SHA-512).
- `real-isrg-root-x1`, `real-gts-root-r1`, `real-digicert-global-root-g2`:
  real public root certificates (PEM and DER) taken from Node's bundled root
  store (`tls.rootCertificates`, Node v24.22.1), used to check the parser
  against non-trivial real encodings and RSA SHA-256/SHA-384 signatures.

`generate.sh` recreates the Velith test PKI certs and `.der` copies with
OpenSSL; the three real roots were extracted separately with a Node script
using `crypto.X509Certificate.raw`. No private keys are committed.
