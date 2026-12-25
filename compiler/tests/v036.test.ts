// v0.36 tests: std/crypto X25519, AES-128/256-GCM, HKDF-SHA256 and
// PBKDF2-HMAC-SHA256 on C and Wasm, the phone-width wrap guard and release metadata.
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { buildNative } from "../src/driver.ts";
import { runVelithWasm } from "./helpers.ts";

const root = fileURLToPath(new URL("../../", import.meta.url));
const read = (rel: string) => readFileSync(new URL(`../../${rel}`, import.meta.url), "utf8");

function runProcess(exe: string): Promise<{ status: number | null; stdout: string; stderr: string }> {
  return new Promise((resolve, reject) => {
    const child = spawn(exe, []);
    let stdout = "";
    let stderr = "";
    child.stdout.on("data", (d) => (stdout += d.toString()));
    child.stderr.on("data", (d) => (stderr += d.toString()));
    child.once("error", reject);
    child.once("exit", (status) => resolve({ status, stdout, stderr }));
  });
}

const source = `import std::crypto as c

fn main() {
    let alice = c::hex_decode("77076d0a7318a57d3c16c17251b26645df4c2f87ebc0992ab177fba51db92c2a").unwrap()
    let bob = c::hex_decode("5dab087e624a8a4b79e17f8b83800ee66f3bb1292618b6fd1c2f8b27ff88e0eb").unwrap()
    let bob_pub = c::x25519_public(bob).unwrap()
    let shared = c::x25519_shared(alice, bob_pub).unwrap()
    let zero = c::hex_decode("0000000000000000000000000000000000000000000000000000000000000000").unwrap()
    print("shared=" + c::hex_encode(shared))
    print("low=" + match c::x25519_shared(alice, zero) {
        Result::Ok(_) => "unexpected ok",
        Result::Err(message) => message,
    })
    let prk = c::hkdf_extract(c::hex_decode("000102030405060708090a0b0c").unwrap(), c::hex_decode("0b0b0b0b0b0b0b0b0b0b0b0b0b0b0b0b0b0b0b0b0b0b").unwrap())
    print("okm=" + c::hex_encode(c::hkdf_expand(prk, c::hex_decode("f0f1f2f3f4f5f6f7f8f9").unwrap(), 42).unwrap()))
    let key = c::hex_decode("feffe9928665731c6d6a8f9467308308").unwrap()
    let iv = c::hex_decode("cafebabefacedbaddecaf888").unwrap()
    let aad = c::hex_decode("feedfacedeadbeeffeedfacedeadbeefabaddad2").unwrap()
    let pt = c::hex_decode("d9313225f88406e5a55909c5aff5269a").unwrap()
    let ct = c::aes128_gcm_encrypt(key, iv, pt, aad).unwrap()
    let back = c::aes128_gcm_decrypt(key, iv, ct, aad).unwrap()
    print("aes=" + c::hex_encode(back))
    remove_at(ct, 0)
    insert(ct, 0, 0)
    print("tag=" + match c::aes128_gcm_decrypt(key, iv, ct, aad) {
        Result::Ok(_) => "unexpected ok",
        Result::Err(message) => message,
    })
    let k256 = c::hex_decode("feffe9928665731c6d6a8f9467308308feffe9928665731c6d6a8f9467308308").unwrap()
    let ct256 = c::aes256_gcm_encrypt(k256, iv, pt, []).unwrap()
    print("aes256=" + c::hex_encode(c::aes256_gcm_decrypt(k256, iv, ct256, []).unwrap()))
    let pb = c::pbkdf2_hmac_sha256(c::bytes_from_string("passwd"), c::bytes_from_string("salt"), 1, 64).unwrap()
    print("pbkdf2=" + c::hex_encode(pb))
}
`;

test("v0.36 X25519, AES-GCM, HKDF and PBKDF2 agree with published vectors on native C and Wasm", async () => {
  const expected = [
    "shared=4a5d9d5ba4ce2de1728e3bf480350f25e07e21c947d19e3376f09b3c1e161742",
    "low=x25519: low-order point rejected (shared secret is all zeros)",
    "okm=3cb25f25faacd57a90434f64d0362f2a2d2d0a90cf1a5a4c5db02d56ecc4c5bf34007208d5b887185865",
    "aes=d9313225f88406e5a55909c5aff5269a",
    "tag=aes-gcm: authentication failed",
    "aes256=d9313225f88406e5a55909c5aff5269a",
    "pbkdf2=55ac046e56e3089fec1691c22544b605f94185216dde0465e68b9d57c20dacbc49ca9cccf179b645991664b39d77ef317c71b845b1e30bd509112041d3a19783",
  ].join("\n");
  const dir = mkdtempSync(path.join(tmpdir(), "velith-v036-crypto-"));
  try {
    const exe = path.join(dir, process.platform === "win32" ? "primitives.exe" : "primitives");
    buildNative("v036_primitives.vel", source, exe);
    const native = await runProcess(exe);
    assert.equal(native.stderr, "", "native primitives program has no stderr");
    assert.equal(native.status, 0);
    assert.equal(native.stdout.trim(), expected, "native primitives match published vectors");
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
  const wasm = runVelithWasm(source, "v036_primitives.vel");
  assert.equal(wasm.output.join("\n").trim(), expected, "Wasm primitives match published vectors");
});

test("v0.36 crypto docs, phone wrap guard, version and spec are wired", () => {
  const pkg = JSON.parse(read("compiler/package.json"));
  assert.equal(pkg.version, "0.82.0");
  const html = read("docs/crypto.html");
  for (const needle of [
    "v0.39.0",
    "RFC 7748",
    "SP 800-38D",
    "RFC 5869",
    "RFC 7914",
    "X25519",
    "AES-128-GCM",
    "AES-256-GCM",
    "HKDF-SHA256",
    "PBKDF2-HMAC-SHA256",
    "velith-pbkdf2-sha256$2000$",
    "legacy",
    "HTTPS in std/http since v0.41.0",
    "stdlib/ca-bundle.pem",
    "No ChaCha20-Poly1305",
    "X.509 parsing and chain verification live in std/x509",
    "Public-key signatures live in std/sig",
    "record layer",
    "handshake",
    "chain building with CA/pathLen/AKI-SKI checks",
    "signature verification",
    "TLS 1.3",
    "std/http",
  ]) {
    assert.ok(html.includes(needle), `crypto.html contains ${needle}`);
  }
  assert.ok(!html.includes("No AES"), "crypto.html no longer says AES is missing");
  assert.ok(!html.includes("No X25519"), "crypto.html no longer says X25519 is missing");
  assert.ok(!html.includes("HKDF or PBKDF2 are not implemented"), "crypto.html no longer says HKDF/PBKDF2 are missing");
  const css = read("docs/style.css");
  assert.match(css, /\.tool-page code\{[\s\S]*overflow-wrap:\s*anywhere/);
  assert.match(css, /\.crypto-output\{[\s\S]*word-break:\s*break-all/);
  const site = read("scripts/check_site.mjs");
  assert.match(site, /long unbreakable string/);
  assert.match(site, /crypto-output/);
  const transcript = read("examples/crypto/transcript.txt");
  assert.match(transcript, /^stored record: velith-pbkdf2-sha256\$2000\$[0-9a-f]{32}\$[0-9a-f]{64}$/m);
  const readme = read("README.md");
  assert.match(readme, /v0\.82\.0/);
  assert.match(readme, /std\/crypto/);
  const changelog = read("CHANGELOG.md");
  assert.match(changelog, /## \[0\.36\.0\] - 2026-12-22/);
  assert.match(changelog, /X25519/);
  assert.match(changelog, /AES-128-GCM/);
  assert.match(changelog, /HKDF-SHA256/);
  assert.match(changelog, /PBKDF2-HMAC-SHA256/);
  const spec = read("docs/spec/13-apps-and-stdlib.md");
  assert.match(spec, /X25519/);
  assert.match(spec, /AES-128-GCM/);
  assert.match(spec, /HKDF-SHA256/);
  assert.match(spec, /PBKDF2-HMAC-SHA256/);
  assert.equal(read("docs/docs/spec/13-apps-and-stdlib.md"), spec, "spec mirror is current");
});
