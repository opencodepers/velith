#!/usr/bin/env bash
# Regenerate the committed test certificates under testdata/x509 (OpenSSL 3).
# The real public root certs are extracted separately from Node's bundled root
# store (see README.md); this script only creates the Velith test PKI.
set -euo pipefail
out="$(cd "$(dirname "$0")" && pwd)"
work="$(mktemp -d)"
trap 'rm -rf "$work"' EXIT

key() { openssl genpkey -algorithm RSA -pkeyopt rsa_keygen_bits:2048 -out "$1"; }
csr() { openssl req -new -key "$1" -subj "$2" -out "$3"; }
sign() { # csr ca ca_key ext out [digest]
  local csr="$1" ca="$2" cakey="$3" ext="$4" out="$5" digest="${6:--sha256}"
  if [ "$digest" = "none" ]; then
    openssl x509 -req -in "$csr" -CA "$ca" -CAkey "$cakey" -CAcreateserial -days "${DAYS:-3650}" -extfile "$ext" -out "$out"
  else
    openssl x509 -req -in "$csr" -CA "$ca" -CAkey "$cakey" -CAcreateserial -days "${DAYS:-3650}" "$digest" -extfile "$ext" -out "$out"
  fi
}
ext_file() { printf '%s\n' "$2" > "$work/$1.ext"; }
der() { local base; base="$(basename "$1" .pem)"; openssl x509 -in "$1" -outform DER -out "$out/$base.der"; }

# --- RSA chain: root -> intermediate -> leaf ---
key "$work/root.key"
openssl req -new -x509 -key "$work/root.key" -sha256 -days 7300 \
  -subj "/CN=Velith Test Root CA/O=Velith Test" -out "$out/root.pem" \
  -addext "basicConstraints=critical,CA:TRUE,pathlen:2" \
  -addext "keyUsage=critical,keyCertSign,cRLSign" \
  -addext "subjectKeyIdentifier=hash" \
  -addext "authorityKeyIdentifier=keyid:always"

key "$work/inter.key"
csr "$work/inter.key" "/CN=Velith Test Intermediate CA/O=Velith Test" "$work/inter.csr"
ext_file inter "basicConstraints=critical,CA:TRUE,pathlen:0
keyUsage=critical,keyCertSign,cRLSign
subjectKeyIdentifier=hash
authorityKeyIdentifier=keyid:always,issuer"
sign "$work/inter.csr" "$out/root.pem" "$work/root.key" "$work/inter.ext" "$out/intermediate.pem"

key "$work/leaf.key"
csr "$work/leaf.key" "/CN=example.test/O=Velith Test" "$work/leaf.csr"
ext_file leaf "basicConstraints=critical,CA:FALSE
keyUsage=critical,digitalSignature,keyEncipherment
extendedKeyUsage=serverAuth
subjectAltName=DNS:example.test,DNS:www.example.test,DNS:*.example.test,DNS:alt.example.test,IP:127.0.0.1,IP:0:0:0:0:0:0:0:1
subjectKeyIdentifier=hash
authorityKeyIdentifier=keyid:always"
sign "$work/leaf.csr" "$out/intermediate.pem" "$work/inter.key" "$work/leaf.ext" "$out/leaf.pem"

# --- variant leaves signed by the same RSA intermediate ---
ext_file wild "basicConstraints=critical,CA:FALSE
keyUsage=critical,digitalSignature
extendedKeyUsage=serverAuth
subjectAltName=DNS:*.example.test,DNS:f*.example.test,DNS:*.*.example.test,DNS:*.test,DNS:exact.example.test
subjectKeyIdentifier=hash
authorityKeyIdentifier=keyid:always"
key "$work/wild.key"; csr "$work/wild.key" "/CN=wild.example.test/O=Velith Test" "$work/wild.csr"
sign "$work/wild.csr" "$out/intermediate.pem" "$work/inter.key" "$work/wild.ext" "$out/wildcard-leaf.pem"

ext_file partialwild "basicConstraints=critical,CA:FALSE
keyUsage=critical,digitalSignature
extendedKeyUsage=serverAuth
subjectAltName=DNS:f*.example.test,DNS:*.*.example.test,DNS:*.test
subjectKeyIdentifier=hash
authorityKeyIdentifier=keyid:always"
key "$work/partialwild.key"; csr "$work/partialwild.key" "/CN=partial.example.test/O=Velith Test" "$work/partialwild.csr"
sign "$work/partialwild.csr" "$out/intermediate.pem" "$work/inter.key" "$work/partialwild.ext" "$out/partial-wildcard-leaf.pem"

ext_file cnonly "basicConstraints=critical,CA:FALSE
keyUsage=critical,digitalSignature
extendedKeyUsage=serverAuth
subjectKeyIdentifier=hash
authorityKeyIdentifier=keyid:always"
key "$work/cnonly.key"; csr "$work/cnonly.key" "/CN=cn.example.test/O=Velith Test" "$work/cnonly.csr"
sign "$work/cnonly.csr" "$out/intermediate.pem" "$work/inter.key" "$work/cnonly.ext" "$out/cn-only-leaf.pem"

ext_file client "basicConstraints=critical,CA:FALSE
keyUsage=critical,digitalSignature
extendedKeyUsage=clientAuth
subjectAltName=DNS:client.example.test
subjectKeyIdentifier=hash
authorityKeyIdentifier=keyid:always"
key "$work/client.key"; csr "$work/client.key" "/CN=client.example.test/O=Velith Test" "$work/client.csr"
sign "$work/client.csr" "$out/intermediate.pem" "$work/inter.key" "$work/client.ext" "$out/client-leaf.pem"

ext_file caleaf "basicConstraints=critical,CA:TRUE,pathlen:0
keyUsage=critical,keyCertSign,cRLSign
extendedKeyUsage=serverAuth
subjectAltName=DNS:ca.example.test
subjectKeyIdentifier=hash
authorityKeyIdentifier=keyid:always"
key "$work/caleaf.key"; csr "$work/caleaf.key" "/CN=ca.example.test/O=Velith Test" "$work/caleaf.csr"
sign "$work/caleaf.csr" "$out/intermediate.pem" "$work/inter.key" "$work/caleaf.ext" "$out/ca-leaf.pem"

# --- pathLenConstraint exceeded: root pathlen 0 signs an intermediate CA ---
key "$work/p0root.key"
openssl req -new -x509 -key "$work/p0root.key" -sha256 -days 7300 \
  -subj "/CN=Velith Pathlen0 Root/O=Velith Test" -out "$out/path0-root.pem" \
  -addext "basicConstraints=critical,CA:TRUE,pathlen:0" \
  -addext "keyUsage=critical,keyCertSign,cRLSign" \
  -addext "subjectKeyIdentifier=hash" \
  -addext "authorityKeyIdentifier=keyid:always"
key "$work/p0inter.key"; csr "$work/p0inter.key" "/CN=Velith Pathlen0 Intermediate/O=Velith Test" "$work/p0inter.csr"
ext_file p0inter "basicConstraints=critical,CA:TRUE,pathlen:0
keyUsage=critical,keyCertSign,cRLSign
subjectKeyIdentifier=hash
authorityKeyIdentifier=keyid:always"
sign "$work/p0inter.csr" "$out/path0-root.pem" "$work/p0root.key" "$work/p0inter.ext" "$out/path0-intermediate.pem"
key "$work/p0leaf.key"; csr "$work/p0leaf.key" "/CN=path0.example.test/O=Velith Test" "$work/p0leaf.csr"
ext_file p0leaf "basicConstraints=critical,CA:FALSE
keyUsage=critical,digitalSignature
extendedKeyUsage=serverAuth
subjectAltName=DNS:path0.example.test
subjectKeyIdentifier=hash
authorityKeyIdentifier=keyid:always"
sign "$work/p0leaf.csr" "$out/path0-intermediate.pem" "$work/p0inter.key" "$work/p0leaf.ext" "$out/path0-leaf.pem"

# --- non-CA issuer ---
key "$work/nonca.key"
openssl req -new -x509 -key "$work/nonca.key" -sha256 -days 3650 \
  -subj "/CN=Velith Non-CA Issuer/O=Velith Test" -out "$out/nonca-issuer.pem" \
  -addext "basicConstraints=critical,CA:FALSE" \
  -addext "keyUsage=critical,digitalSignature" \
  -addext "subjectKeyIdentifier=hash" \
  -addext "authorityKeyIdentifier=keyid:always"
key "$work/noncaleaf.key"; csr "$work/noncaleaf.key" "/CN=nonca.example.test/O=Velith Test" "$work/noncaleaf.csr"
ext_file noncaleaf "basicConstraints=critical,CA:FALSE
keyUsage=critical,digitalSignature
extendedKeyUsage=serverAuth
subjectAltName=DNS:nonca.example.test
subjectKeyIdentifier=hash
authorityKeyIdentifier=keyid:always"
sign "$work/noncaleaf.csr" "$out/nonca-issuer.pem" "$work/nonca.key" "$work/noncaleaf.ext" "$out/nonca-leaf.pem"

# --- 1024-bit RSA certs (rejected by the 2048-bit policy) ---
openssl genpkey -algorithm RSA -pkeyopt rsa_keygen_bits:1024 -out "$work/r1024.key"
openssl req -new -x509 -key "$work/r1024.key" -sha256 -days 3650 \
  -subj "/CN=Velith RSA1024 Root/O=Velith Test" -out "$out/rsa1024-root.pem" \
  -addext "basicConstraints=critical,CA:TRUE,pathlen:1" \
  -addext "keyUsage=critical,keyCertSign,cRLSign" \
  -addext "subjectKeyIdentifier=hash" \
  -addext "authorityKeyIdentifier=keyid:always"
openssl genpkey -algorithm RSA -pkeyopt rsa_keygen_bits:2048 -out "$work/r1024leaf.key"
csr "$work/r1024leaf.key" "/CN=rsa1024.example.test/O=Velith Test" "$work/r1024leaf.csr"
ext_file r1024leaf "basicConstraints=critical,CA:FALSE
keyUsage=critical,digitalSignature
extendedKeyUsage=serverAuth
subjectAltName=DNS:rsa1024.example.test
subjectKeyIdentifier=hash
authorityKeyIdentifier=keyid:always"
sign "$work/r1024leaf.csr" "$out/rsa1024-root.pem" "$work/r1024.key" "$work/r1024leaf.ext" "$out/rsa1024-leaf.pem"

# --- ECDSA P-256 chain ---
openssl ecparam -name prime256v1 -genkey -noout -out "$work/ecroot.key"
openssl req -new -x509 -key "$work/ecroot.key" -sha256 -days 3650 \
  -subj "/CN=Velith EC P-256 Root/O=Velith Test" -out "$out/ec-root.pem" \
  -addext "basicConstraints=critical,CA:TRUE,pathlen:1" \
  -addext "keyUsage=critical,keyCertSign,cRLSign" \
  -addext "subjectKeyIdentifier=hash" \
  -addext "authorityKeyIdentifier=keyid:always"
openssl ecparam -name prime256v1 -genkey -noout -out "$work/ecleaf.key"
csr "$work/ecleaf.key" "/CN=ec.example.test/O=Velith Test" "$work/ecleaf.csr"
ext_file ecleaf "basicConstraints=critical,CA:FALSE
keyUsage=critical,digitalSignature
extendedKeyUsage=serverAuth
subjectAltName=DNS:ec.example.test
subjectKeyIdentifier=hash
authorityKeyIdentifier=keyid:always"
sign "$work/ecleaf.csr" "$out/ec-root.pem" "$work/ecroot.key" "$work/ecleaf.ext" "$out/ec-leaf.pem"

# --- Ed25519 chain ---
openssl genpkey -algorithm ED25519 -out "$work/edroot.key"
openssl req -new -x509 -key "$work/edroot.key" -days 3650 \
  -subj "/CN=Velith Ed25519 Root/O=Velith Test" -out "$out/ed-root.pem" \
  -addext "basicConstraints=critical,CA:TRUE,pathlen:1" \
  -addext "keyUsage=critical,keyCertSign,cRLSign" \
  -addext "subjectKeyIdentifier=hash" \
  -addext "authorityKeyIdentifier=keyid:always"
openssl genpkey -algorithm ED25519 -out "$work/edleaf.key"
csr "$work/edleaf.key" "/CN=ed.example.test/O=Velith Test" "$work/edleaf.csr"
ext_file edleaf "basicConstraints=critical,CA:FALSE
keyUsage=critical,digitalSignature
extendedKeyUsage=serverAuth
subjectAltName=DNS:ed.example.test
subjectKeyIdentifier=hash
authorityKeyIdentifier=keyid:always"
sign "$work/edleaf.csr" "$out/ed-root.pem" "$work/edroot.key" "$work/edleaf.ext" "$out/ed-leaf.pem" none

# --- RSA SHA-384 and SHA-512 root/leaf chains ---
for bits in 384 512; do
  key "$work/rsa$bits-root.key"
  openssl req -new -x509 -key "$work/rsa$bits-root.key" "-sha$bits" -days 3650 \
    -subj "/CN=Velith RSA-$bits Root/O=Velith Test" -out "$out/rsa$bits-root.pem" \
    -addext "basicConstraints=critical,CA:TRUE,pathlen:1" \
    -addext "keyUsage=critical,keyCertSign,cRLSign" \
    -addext "subjectKeyIdentifier=hash" \
    -addext "authorityKeyIdentifier=keyid:always"
  key "$work/rsa$bits-leaf.key"
  csr "$work/rsa$bits-leaf.key" "/CN=sha$bits.example.test/O=Velith Test" "$work/rsa$bits-leaf.csr"
  ext_file "rsa$bits" "basicConstraints=critical,CA:FALSE
keyUsage=critical,digitalSignature
extendedKeyUsage=serverAuth
subjectAltName=DNS:sha$bits.example.test
subjectKeyIdentifier=hash
authorityKeyIdentifier=keyid:always"
  sign "$work/rsa$bits-leaf.csr" "$out/rsa$bits-root.pem" "$work/rsa$bits-root.key" "$work/rsa$bits.ext" "$out/rsa$bits-leaf.pem" "-sha$bits"
done

# DER copies for the certs the tests parse as raw bytes.
for f in root intermediate leaf wildcard-leaf partial-wildcard-leaf cn-only-leaf client-leaf ca-leaf \
  path0-root path0-intermediate path0-leaf nonca-issuer nonca-leaf \
  rsa1024-root rsa1024-leaf ec-root ec-leaf ed-root ed-leaf \
  rsa384-root rsa384-leaf rsa512-root rsa512-leaf; do
  der "$out/$f.pem"
done
rm -f "$out"/*.srl
echo "generated certificates in $out"
