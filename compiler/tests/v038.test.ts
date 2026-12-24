// v0.38 tests: std/sig signature verification, SHA-512/HMAC-SHA512 in std/crypto,
// std/tls CertificateVerify input, docs/signatures.html and release metadata.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { buildNative } from "../src/driver.ts";

const root = fileURLToPath(new URL("../../", import.meta.url));
const read = (rel: string) => readFileSync(new URL(`../../${rel}`, import.meta.url), "utf8");

test("v0.38 std/sig verification, P-256 ECDH, SHA-512 and CertificateVerify input work through the stdlib loader", () => {
  const source = `import std::sig as s
import std::tls as tls
import std::crypto as c

fn hx(text: String) -> List<Int> {
    return c::hex_decode(text).unwrap()
}

fn main() {
    let pk = "d75a980182b10ab7d54bfed3c964073a0ee172f3daa62325af021a68f707511a"
    let sig = "e5564300c360ac729086e2cc806e828a84877f1eb8e5d974d873e065224901555fb8821590a33bacc61e39701cf9b46bd25bf5f0595bbe24655141438e7a100b"
    print("ed=" + to_string(s::ed25519_verify(hx(pk), [], hx(sig)).unwrap()))
    print("ed_wrong=" + to_string(s::ed25519_verify(hx(pk), hx("00"), hx(sig)).unwrap()))
    let ec_pk = "0460fed4ba255a9d31c961eb74c6356d68c049b8923b61fa6ce669622e60f29fb67903fe1008b8bc99a41ae9e95628bc64f2f1b20c2d7e9f5177a3c294d4462299"
    let ec_sig = "3046022100efd48b2aacb6a8fd1140dd9cd45e81d69d2c877b56aaf991c34d0ea84eaf3716022100f7cb1c942d657c41d436c7a1b6e29f65f3e900dbb9aff4064dc4ab2f843acda8"
    print("ecdsa=" + to_string(s::ecdsa_p256_verify_sha256(hx(ec_pk), hx("73616d706c65"), hx(ec_sig)).unwrap()))
    let shared = s::p256_ecdh(hx("c88f01f510d9ac3f70a292daa2316de544e9aab8afe84049c62a9c57862d1433"), hx("04d12dfb5289c8d4f81208b70270398c342296970a0bccb74c736fc7554494bf6356fbf3ca366cc23e8157854c13c58d6aac23f046ada30f8353e74f33039872ab")).unwrap()
    print("ecdh=" + c::hex_encode(shared))
    print("cv_len=" + from_int(len(tls::server_certificate_verify_input(c::sha256([])).unwrap())))
    print("scheme=" + s::tls_sig_scheme_name(2055))
    print("sha512=" + c::sha512_hex("abc"))
}
`;
  const dir = mkdtempSync(path.join(tmpdir(), "velith-v038-sig-"));
  try {
    const exe = path.join(dir, process.platform === "win32" ? "sig.exe" : "sig");
    buildNative("v038_sig.vel", source, exe);
    const r = spawnSync(exe, [], { encoding: "utf8", timeout: 60000 });
    if (r.error) throw r.error;
    assert.equal(r.stderr, "");
    assert.equal(r.status, 0);
    assert.equal(
      r.stdout.trim(),
      [
        "ed=true",
        "ed_wrong=false",
        "ecdsa=true",
        "ecdh=d6840f6b42f6edafd13116e0e12565202fef8e9ece7dce03812464d04b9442de",
        "cv_len=130",
        "scheme=ed25519",
        "sha512=ddaf35a193617abacc417349ae20413112e6fa4e89a97ea20a9eeee64b55d39a2192992a274fc1a836ba3c23a3feebbd454d4423643ce80e2a9ac94fa54ca49f",
      ].join("\n"),
    );
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("v0.38 sig docs, test wiring, tracking and spec are wired", () => {
  const pkg = JSON.parse(read("compiler/package.json"));
  assert.equal(pkg.version, "0.79.0");
  assert.equal(pkg.scripts["test:sig"], "node ../scripts/test_sig.mjs");
  assert.match(pkg.scripts.test, /test_sig\.mjs/);

  for (const file of ["stdlib/sig.vel", "scripts/test_sig.mjs", "scripts/sig_vectors.mjs", "docs/signatures.html"]) {
    assert.ok(existsSync(fileURLToPath(new URL(`../../${file}`, import.meta.url))), `${file} exists`);
  }
  const sig = read("stdlib/sig.vel");
  for (const name of [
    "ed25519_verify", "p256_public_key_from_private", "p256_ecdh", "p256_public_key",
    "ecdsa_p256_verify_sha256", "ecdsa_p256_verify_digest", "ecdsa_p256_verify_digest_rs",
    "rsa_pss_verify_sha256", "rsa_pss_verify_sha256_salt", "rsa_pkcs1_verify_sha256",
    "rsa_ctx_new", "rsa_public_operation", "mgf1_sha256", "ed25519_public_key",
    "p256_public_key", "rsa_public_key", "tls_sig_scheme_supported",
    "tls_sig_scheme_name", "verify_dispatched",
  ]) {
    assert.match(sig, new RegExp(`fn ${name}\\(`), `stdlib/sig.vel has ${name}`);
  }
  assert.ok(!/import std::(?:net|http|io|time)/.test(sig), "std/sig has no network or platform imports");

  const crypto = read("stdlib/crypto.vel");
  for (const name of ["sha512", "sha512_hex", "sha512_bytes_hex", "hmac_sha512", "hmac_sha512_hex"]) {
    assert.match(crypto, new RegExp(`fn ${name}\\(`), `stdlib/crypto.vel has ${name}`);
  }
  const tls = read("stdlib/tls.vel");
  for (const name of ["certificate_verify_input", "server_certificate_verify_input", "client_certificate_verify_input"]) {
    assert.match(tls, new RegExp(`fn ${name}\\(`), `stdlib/tls.vel has ${name}`);
  }
  assert.match(tls, /64/);
  assert.match(tls, /CertificateVerify transcript hash must be 32 bytes/);

  const page = read("docs/signatures.html");
  for (const needle of [
    "v0.39.0", "stdlib/sig.vel", "scripts/test_sig.mjs", "RFC 8448", "249", "Ed25519", "ECDSA",
    "RSA-PSS", "PKCS#1", "0x0403", "0x0807", "0x0804", "0x0809", "0x0401",
    "What a signature proves", "MAC cannot replace", "69 ms", "155 ms", "1024",
    "Certificate parsing lives in std/x509", "Trust store exists only in std/x509", "not a general-purpose TLS client", "class=\"rail\"",
    "href=\"crypto.html\"", "href=\"tls.html\"", "href=\"index.html\"",
  ]) {
    assert.ok(page.includes(needle), `signatures.html contains ${needle}`);
  }
  const cryptoHtml = read("docs/crypto.html");
  assert.ok(cryptoHtml.includes('href="signatures.html"'), "crypto.html links signatures.html");
  assert.ok(cryptoHtml.includes("Handshake certificate wiring now exists in std/tls_client"), "crypto.html documents handshake certificate wiring in std/tls_client");
  assert.ok(!cryptoHtml.includes("Still needed, signature verification"), "crypto.html no longer lists signature verification as needed");
  const tlsHtml = read("docs/tls.html");
  assert.ok(tlsHtml.includes('href="signatures.html"'), "tls.html links signatures.html");
  assert.ok(tlsHtml.includes("CertificateVerify input (v0.39.0)"), "tls.html documents the CertificateVerify input");
  assert.ok(tlsHtml.includes("Signature wiring is in std/tls_client, not std/tls"), "tls.html documents signature wiring in std/tls_client");
  assert.ok(tlsHtml.includes("Low-level codecs keep Certificate/CertificateVerify opaque, but the client does not"), "tls.html documents certificate wiring in std/tls_client");
  assert.ok(tlsHtml.includes("std/x509") && tlsHtml.includes("313"), "tls.html documents std/x509 and its checks");
  const index = read("docs/index.html");
  assert.ok(index.includes('href="signatures.html"'), "index rail links signatures.html");

  const readme = read("README.md");
  for (const needle of ["v0.41.0", "std/sig", "test:sig", "249", "docs/signatures.html", "SHA-512"]) {
    assert.ok(readme.includes(needle), `README contains ${needle}`);
  }
  assert.match(read("CHANGELOG.md"), /## \[0\.38\.0\] - 2026-12-22/);
  assert.match(read("DECISIONS.md"), /## D-0062:/);
  assert.match(read("TASKS.md"), /v0\.38\.0 Public-key signature verification/);
  assert.match(read("PROGRESS.md"), /v0\.38\.0: Public-key signature verification/);

  const spec06 = read("docs/spec/06-modules.md");
  assert.match(spec06, /`std::sig`/);
  const spec07 = read("docs/spec/07-toolchain.md");
  assert.match(spec07, /stdlib\/sig\.vel/);
  const spec13 = read("docs/spec/13-apps-and-stdlib.md");
  assert.match(spec13, /### Signature verification \(`std::sig`/);
  const spec14 = read("docs/spec/14-cli-packages-and-native-stdlib.md");
  assert.match(spec14, /## `std\/sig`/);
  for (const f of ["06-modules.md", "07-toolchain.md", "13-apps-and-stdlib.md", "14-cli-packages-and-native-stdlib.md"]) {
    assert.equal(read(`docs/docs/spec/${f}`), read(`docs/spec/${f}`), `${f} mirror is current`);
  }
  const builtDataJs = read("docs/built-data.js");
  const builtData = JSON.parse(builtDataJs.slice(builtDataJs.indexOf("{"), builtDataJs.lastIndexOf(";")));
  assert.equal(builtData.version, "0.79.0");
  const cryptoEntry = builtData.entries.find((e: { id: string }) => e.id === "crypto");
  assert.ok(cryptoEntry && cryptoEntry.sources.some((s: { path: string }) => s.path === "stdlib/sig.vel"));
  assert.ok(cryptoEntry && cryptoEntry.sources.some((s: { path: string }) => s.path === "scripts/test_sig.mjs"));
});
