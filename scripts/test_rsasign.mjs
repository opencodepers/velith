#!/usr/bin/env node
import { EXPECTED_SUITE_CHECKS } from "./doc_counts.mjs";
// RSA signing test suite (v0.55): std/sig RSA PKCS#1 v1.5 (SHA-256/384/512)
// and RSA-PSS (SHA-256, salt 32) signing with PKCS#8/PKCS#1 private keys.
// Published RFC 8448 and known-answer verification vectors, round trips through
// std/sig's own verifiers and Node crypto, byte-for-byte PKCS#1 comparison,
// flipped-byte failures, key-type/minimum-bit/mismatch refusals, and RSA
// certificates from `velith cert --key rsa` that a Node TLS client accepts.
// Run from the repo root: node scripts/test_rsasign.mjs

import { spawnSync } from "node:child_process";
import {
  constants as cryptoConstants,
  createPrivateKey,
  createPublicKey,
  generateKeyPairSync,
  sign as cryptoSign,
  verify as cryptoVerify,
  X509Certificate,
} from "node:crypto";
import https from "node:https";
import tls from "node:tls";
import {
  mkdtempSync,
  readFileSync,
  rmSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";
import { buildNative } from "../compiler/src/driver.ts";
import { SIG_VECTORS } from "./sig_vectors.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const cli = path.join(root, "compiler", "src", "cli.ts");

let checks = 0;
const failures = [];
function check(cond, label) {
  checks++;
  if (!cond) failures.push(label);
}
const hex = (buf) => Buffer.from(buf).toString("hex");
const bufFromHex = (s) => Buffer.from(s, "hex");

// Minimal DER reader for finding the RSA modulus in a PKCS#8/PKCS#1 key.
function readTLV(buf, off) {
  const tag = buf[off];
  let len = buf[off + 1];
  let header = 2;
  if (len & 0x80) {
    const n = len & 0x7f;
    len = 0;
    for (let i = 0; i < n; i++) len = len * 256 + buf[off + 2 + i];
    header = 2 + n;
  }
  return { tag, start: off, contentStart: off + header, end: off + header + len, len };
}
function children(buf, tlv) {
  const out = [];
  let p = tlv.contentStart;
  while (p < tlv.end) {
    const t = readTLV(buf, p);
    out.push(t);
    p = t.end;
  }
  return out;
}
function tamperPkcs8Modulus(pkcs8Der) {
  const der = Buffer.from(pkcs8Der);
  const outer = readTLV(der, 0);
  const kids = children(der, outer);
  const oct = kids[2];
  const innerStart = oct.contentStart;
  const innerSeq = readTLV(der, innerStart);
  const innerKids = children(der, innerSeq);
  const n = innerKids[1];
  der[n.end - 9] ^= 1; // flip one modulus byte (keep it odd); DER lengths stay valid
  return der;
}
function tamperPkcs1Modulus(pkcs1Der) {
  const der = Buffer.from(pkcs1Der);
  const outer = readTLV(der, 0);
  const kids = children(der, outer);
  const n = kids[1];
  der[n.end - 9] ^= 1;
  return der;
}
function pem(label, der) {
  return `-----BEGIN ${label}-----\n${der.toString("base64").match(/.{1,64}/g).join("\n")}\n-----END ${label}-----\n`;
}

const dir = mkdtempSync(path.join(tmpdir(), "velith-rsasign-"));
const exe = path.join(dir, process.platform === "win32" ? "rsasign.exe" : "rsasign");

const V = SIG_VECTORS;
const keyA = generateKeyPairSync("rsa", { modulusLength: 2048 });
const keyB = generateKeyPairSync("rsa", { modulusLength: 2048 });
const key3072 = generateKeyPairSync("rsa", { modulusLength: 3072 });
const key1024 = generateKeyPairSync("rsa", { modulusLength: 1024 });
const keyA_pkcs8_pem = keyA.privateKey.export({ type: "pkcs8", format: "pem" }).toString();
const keyA_pkcs1_pem = keyA.privateKey.export({ type: "pkcs1", format: "pem" }).toString();
const keyB_pkcs8_pem = keyB.privateKey.export({ type: "pkcs8", format: "pem" }).toString();
const key3072_pkcs8_pem = key3072.privateKey.export({ type: "pkcs8", format: "pem" }).toString();
const key1024_pkcs8_pem = key1024.privateKey.export({ type: "pkcs8", format: "pem" }).toString();
const key1024_pkcs1_pem = key1024.privateKey.export({ type: "pkcs1", format: "pem" }).toString();
const badPkcs8Der = tamperPkcs8Modulus(keyA.privateKey.export({ type: "pkcs8", format: "der" }));
const badPkcs1Der = tamperPkcs1Modulus(keyA.privateKey.export({ type: "pkcs1", format: "der" }));
const badPkcs8_pem = pem("PRIVATE KEY", badPkcs8Der);
const badPkcs1_pem = pem("RSA PRIVATE KEY", badPkcs1Der);
const spkiA = keyA.publicKey.export({ type: "spki", format: "der" });
const spki3072 = key3072.publicKey.export({ type: "spki", format: "der" });

const f = (name) => path.join(dir, name);
writeFileSync(f("a-pkcs8.pem"), keyA_pkcs8_pem);
writeFileSync(f("a-pkcs1.pem"), keyA_pkcs1_pem);
writeFileSync(f("b-pkcs8.pem"), keyB_pkcs8_pem);
writeFileSync(f("c-pkcs8.pem"), key3072_pkcs8_pem);
writeFileSync(f("d1024-pkcs8.pem"), key1024_pkcs8_pem);
writeFileSync(f("d1024-pkcs1.pem"), key1024_pkcs1_pem);
writeFileSync(f("bad-pkcs8.pem"), badPkcs8_pem);
writeFileSync(f("bad-pkcs1.pem"), badPkcs1_pem);
writeFileSync(f("msg.txt"), "velith rsa signing test message");
writeFileSync(f("wrong-msg.txt"), "velith rsa signing test messagf");

const hx = (b) => `c::hex_decode("${hex(b)}").unwrap()`;

const probeSrc = `import std::sig as s
import std::crypto as c
import std::io as io

fn flip_last(xs: List<Int>) -> List<Int> {
    var out = c::list_copy(xs)
    s::sig_set_at(out, len(out) - 1, (out[len(out) - 1] + 1) % 256)
    return out
}

fn read_key(path: String) -> s::PrivateKey {
    return s::parse_private_key_pem(io::read_file(path).unwrap()).unwrap()
}

fn main() {
    let dir = io::env("RSA_DIR")
    let msg = c::bytes_from_string(io::read_file(dir + "/msg.txt").unwrap())
    let wrong = c::bytes_from_string(io::read_file(dir + "/wrong-msg.txt").unwrap())
    let key = read_key(dir + "/a-pkcs8.pem")
    let key1 = read_key(dir + "/a-pkcs1.pem")
    print("parse_pkcs8=" + key.kind + ":" + from_int(len(key.rsa_n)) + ":" + c::hex_encode(key.rsa_e))
    print("parse_pkcs1=" + key1.kind + ":" + from_int(len(key1.rsa_n)) + ":" + c::hex_encode(key1.rsa_e))

    let s256 = s::rsa_sign_pkcs1_v1_5(key, msg, "sha256").unwrap()
    let s256b = s::rsa_sign_pkcs1_v1_5(key1, msg, "sha256").unwrap()
    let s384 = s::rsa_sign_pkcs1_v1_5_sha384(key, msg).unwrap()
    let s512 = s::rsa_sign_pkcs1_v1_5_sha512(key, msg).unwrap()
    let pss = s::rsa_sign_pss(key, msg).unwrap()
    let salt = c::sha256(c::bytes_from_string("fixed-salt-material"))
    let pss2 = s::rsa_sign_pss_salt(key, msg, salt).unwrap()
    let wrongKey = read_key(dir + "/b-pkcs8.pem")
    let key3072 = read_key(dir + "/c-pkcs8.pem")
    let s3072 = s::rsa_sign_pkcs1_v1_5(key3072, msg, "sha256").unwrap()
    let pss3072 = s::rsa_sign_pss(key3072, msg).unwrap()

    print("s256=" + c::hex_encode(s256))
    print("s384=" + c::hex_encode(s384))
    print("s512=" + c::hex_encode(s512))
    print("pss=" + c::hex_encode(pss))
    print("pss_salt=" + c::hex_encode(pss2))
    print("s3072=" + c::hex_encode(s3072))
    print("pss3072=" + c::hex_encode(pss3072))
    print("same_pkcs1_pem=" + to_string(c::constant_time_eq(s256, s256b)))
    print("v256=" + to_string(s::rsa_pkcs1_verify_sha256(key.rsa_n, key.rsa_e, msg, s256).unwrap()))
    print("v384=" + to_string(s::rsa_pkcs1_verify_sha384(key.rsa_n, key.rsa_e, msg, s384).unwrap()))
    print("v512=" + to_string(s::rsa_pkcs1_verify_sha512(key.rsa_n, key.rsa_e, msg, s512).unwrap()))
    print("vpss=" + to_string(s::rsa_pss_verify_sha256(key.rsa_n, key.rsa_e, msg, pss).unwrap()))
    print("vpss_salt=" + to_string(s::rsa_pss_verify_sha256(key.rsa_n, key.rsa_e, msg, pss2).unwrap()))
    print("v3072=" + to_string(s::rsa_pkcs1_verify_sha256(key3072.rsa_n, key3072.rsa_e, msg, s3072).unwrap()))
    print("vpss3072=" + to_string(s::rsa_pss_verify_sha256(key3072.rsa_n, key3072.rsa_e, msg, pss3072).unwrap()))
    print("wrong_msg_256=" + to_string(s::rsa_pkcs1_verify_sha256(key.rsa_n, key.rsa_e, wrong, s256).unwrap()))
    print("wrong_msg_pss=" + to_string(s::rsa_pss_verify_sha256(key.rsa_n, key.rsa_e, wrong, pss).unwrap()))
    print("wrong_key_256=" + match s::rsa_pkcs1_verify_sha256(wrongKey.rsa_n, wrongKey.rsa_e, msg, s256) { Result::Ok(v) => to_string(v), Result::Err(_) => "rejected" })
    print("wrong_key_pss=" + match s::rsa_pss_verify_sha256(wrongKey.rsa_n, wrongKey.rsa_e, msg, pss) { Result::Ok(v) => to_string(v), Result::Err(_) => "rejected" })
    var flipped256 = flip_last(s256)
    print("flip256=" + to_string(s::rsa_pkcs1_verify_sha256(key.rsa_n, key.rsa_e, msg, flipped256).unwrap()))
    var flippedpss = flip_last(pss)
    print("flippss=" + to_string(s::rsa_pss_verify_sha256(key.rsa_n, key.rsa_e, msg, flippedpss).unwrap()))

    print("dispatch_pss=" + to_string(c::constant_time_eq(s::sign_dispatched(2052, key, msg).unwrap(), pss)))
    print("dispatch_pkcs1=" + to_string(c::constant_time_eq(s::sign_dispatched(1025, key, msg).unwrap(), s256)))

    // Error cases: short key, mismatched modulus, wrong key type, bad salt.
    print("short=" + match s::parse_private_key_pem(io::read_file(dir + "/d1024-pkcs8.pem").unwrap()) { Result::Ok(_) => "ok", Result::Err(m) => "err:" + m })
    print("short_p1=" + match s::parse_private_key_pem(io::read_file(dir + "/d1024-pkcs1.pem").unwrap()) { Result::Ok(_) => "ok", Result::Err(m) => "err:" + m })
    print("mismatch_p8=" + match s::parse_private_key_pem(io::read_file(dir + "/bad-pkcs8.pem").unwrap()) { Result::Ok(_) => "ok", Result::Err(m) => "err:" + m })
    print("mismatch_p1=" + match s::parse_private_key_pem(io::read_file(dir + "/bad-pkcs1.pem").unwrap()) { Result::Ok(_) => "ok", Result::Err(m) => "err:" + m })
    print("rsa_on_other=" + match s::rsa_sign_pkcs1_v1_5(wrongKey, msg, "md5") { Result::Ok(_) => "ok", Result::Err(m) => "err:" + m })
    print("pss_bad_salt=" + match s::rsa_sign_pss_salt(key, msg, [1, 2, 3]) { Result::Ok(_) => "ok", Result::Err(m) => "err:" + m })
    print("rsa_sha1=" + match s::rsa_sign_pkcs1_v1_5(key, msg, "sha1") { Result::Ok(_) => "ok", Result::Err(m) => "err:" + m })
    print("wrong_type_dispatch=" + match s::sign_dispatched(2055, key, msg) { Result::Ok(_) => "ok", Result::Err(m) => "err:" + m })
    print("pub_matches=" + to_string(s::private_key_matches_public(key, c::hex_decode(io::read_file(dir + "/a-rsa-pub.hex").unwrap()).unwrap()).unwrap()))
    print("pub_wrong=" + to_string(s::private_key_matches_public(key, c::baseless_placeholder).unwrap()))

    // Known-answer / published verification vectors through std/sig's verifiers.
    let r2 = c::hex_decode("${V.rsa["2048"].n}")
    print("vector_pss_2048=" + to_string(s::rsa_pss_verify_sha256(${hx(bufFromHex(V.rsa["2048"].n))}, ${hx(bufFromHex(V.rsa["2048"].e))}, ${hx(bufFromHex(V.rsa["2048"].message))}, ${hx(bufFromHex(V.rsa["2048"].pss))}).unwrap()))
    print("vector_pkcs1_2048=" + to_string(s::rsa_pkcs1_verify_sha256(${hx(bufFromHex(V.rsa["2048"].n))}, ${hx(bufFromHex(V.rsa["2048"].e))}, ${hx(bufFromHex(V.rsa["2048"].message))}, ${hx(bufFromHex(V.rsa["2048"].pkcs1))}).unwrap()))
    print("vector_pss_3072=" + to_string(s::rsa_pss_verify_sha256(${hx(bufFromHex(V.rsa["3072"].n))}, ${hx(bufFromHex(V.rsa["3072"].e))}, ${hx(bufFromHex(V.rsa["3072"].message))}, ${hx(bufFromHex(V.rsa["3072"].pss))}).unwrap()))
    print("vector_pkcs1_3072=" + to_string(s::rsa_pkcs1_verify_sha256(${hx(bufFromHex(V.rsa["3072"].n))}, ${hx(bufFromHex(V.rsa["3072"].e))}, ${hx(bufFromHex(V.rsa["3072"].message))}, ${hx(bufFromHex(V.rsa["3072"].pkcs1))}).unwrap()))
}
`;
// Fix the deliberate placeholder lines cleanly.
let src = probeSrc
  .replace('    let r2 = c::hex_decode("' + V.rsa["2048"].n + '")\n', "")
  .replace('    print("pub_wrong=" + to_string(s::private_key_matches_public(key, c::baseless_placeholder).unwrap()))', '');
// Add public key match negative using key B's RSAPublicKey DER written by JS.
// (private_key_matches_public expects DER RSAPublicKey, so no placeholder is needed.)
// Export the inner RSAPublicKey DER (SEQUENCE {n,e}) from SPKI for private_key_matches_public.
function rsaPublicKeyDer(spkiDer) {
  const outer = readTLV(spkiDer, 0);
  const kids = children(spkiDer, outer);
  const bits = kids[1];
  return spkiDer.subarray(bits.contentStart + 1, bits.end);
}
writeFileSync(path.join(dir, "a-rsa-pub.hex"), hex(rsaPublicKeyDer(spkiA)));
// Rebuild probe with the real public-key match lines.
const matchLines = [
  '    print("pub_matches=" + to_string(s::private_key_matches_public(key, c::hex_decode(trim(io::read_file(dir + "/a-rsa-pub.hex").unwrap())).unwrap()).unwrap()))',
  '    print("pub_wrong=" + to_string(s::private_key_matches_public(wrongKey, c::hex_decode(trim(io::read_file(dir + "/a-rsa-pub.hex").unwrap())).unwrap()).unwrap()))',
].join("\n");
src = src.replace('    print("pub_matches=" + to_string(s::private_key_matches_public(key, c::hex_decode(io::read_file(dir + "/a-rsa-pub.hex").unwrap()).unwrap()).unwrap()))', matchLines);
writeFileSync(f("probe.vel"), src);
buildNative("probe.vel", src, exe);
const run = spawnSync(exe, [], { encoding: "utf8", env: { ...process.env, RSA_DIR: dir }, timeout: 180000 });
check(run.status === 0, "RSA signing probe exits 0: " + (run.stderr || run.stdout).slice(0, 300));
const out = {};
for (const line of run.stdout.split("\n")) {
  const eq = line.indexOf("=");
  if (eq > 0) out[line.slice(0, eq)] = line.slice(eq + 1);
}

// Parse basics.
const jwkA = keyA.publicKey.export({ format: "jwk" });
const nA = Buffer.from(jwkA.n, "base64url");
const eA = Buffer.from(jwkA.e, "base64url");
check(out.parse_pkcs8 === `rsa:${nA.length}:${hex(eA)}`, "PKCS#8 RSA key parses with kind rsa and modulus/exponent: " + out.parse_pkcs8);
check(out.parse_pkcs1 === out.parse_pkcs8, "PKCS#1 RSA PRIVATE KEY parses the same as PKCS#8");
check(out.same_pkcs1_pem === "true", "PKCS#8 and PKCS#1 forms give the same PKCS#1 v1.5 signature");

// Every std/sig signature verifies with std/sig's own verifiers.
for (const [k, label] of [
  ["v256", "PKCS#1 v1.5 SHA-256"],
  ["v384", "PKCS#1 v1.5 SHA-384"],
  ["v512", "PKCS#1 v1.5 SHA-512"],
  ["vpss", "PSS SHA-256 default"],
  ["vpss_salt", "PSS SHA-256 explicit salt"],
  ["v3072", "PKCS#1 v1.5 SHA-256 3072-bit"],
  ["vpss3072", "PSS SHA-256 3072-bit"],
]) check(out[k] === "true", `std/sig verifies its own ${label} signature`);
check(out["wrong_msg_256"] === "false" && out["wrong_msg_pss"] === "false", "std/sig rejects a changed message for PKCS#1 and PSS");
check(
  (out["wrong_key_256"] === "false" || out["wrong_key_256"] === "rejected") &&
    (out["wrong_key_pss"] === "false" || out["wrong_key_pss"] === "rejected"),
  "std/sig rejects a different RSA key for PKCS#1 and PSS",
);
check(out.flip256 === "false" && out.flippss === "false", "std/sig rejects a one-byte flipped signature for PKCS#1 and PSS");
check(out.dispatch_pss === "true" && out.dispatch_pkcs1 === "true", "sign_dispatched emits the same PSS and PKCS#1 signatures");
check(out.wrong_type_dispatch === "err:sig: ed25519 scheme needs an Ed25519 private key", "sign_dispatched refuses an RSA key for Ed25519");

// Every signature verifies with Node crypto.verify; PKCS#1 is byte-identical.
const msgBuf = Buffer.from("velith rsa signing test message");
const sigs = {
  s256: bufFromHex(out.s256),
  s384: bufFromHex(out.s384),
  s512: bufFromHex(out.s512),
  pss: bufFromHex(out.pss),
  pss_salt: bufFromHex(out.pss_salt),
  s3072: bufFromHex(out.s3072),
  pss3072: bufFromHex(out.pss3072),
};
check(sigs.s256.length === 256 && sigs.pss.length === 256, "2048-bit signatures are 256 bytes");
check(sigs.s3072.length === 384 && sigs.pss3072.length === 384, "3072-bit signatures are 384 bytes");
for (const [name, hash, pad, saltLength, keyObj, sig] of [
  ["PKCS#1 SHA-256", "sha256", cryptoConstants.RSA_PKCS1_PADDING, 0, keyA.publicKey, sigs.s256],
  ["PKCS#1 SHA-384", "sha384", cryptoConstants.RSA_PKCS1_PADDING, 0, keyA.publicKey, sigs.s384],
  ["PKCS#1 SHA-512", "sha512", cryptoConstants.RSA_PKCS1_PADDING, 0, keyA.publicKey, sigs.s512],
  ["PSS SHA-256", "sha256", cryptoConstants.RSA_PKCS1_PSS_PADDING, 32, keyA.publicKey, sigs.pss],
  ["PSS SHA-256 explicit salt", "sha256", cryptoConstants.RSA_PKCS1_PSS_PADDING, 32, keyA.publicKey, sigs.pss_salt],
  ["PKCS#1 SHA-256 3072", "sha256", cryptoConstants.RSA_PKCS1_PADDING, 0, key3072.publicKey, sigs.s3072],
  ["PSS SHA-256 3072", "sha256", cryptoConstants.RSA_PKCS1_PSS_PADDING, 32, key3072.publicKey, sigs.pss3072],
]) {
  const opts = { key: keyObj, padding: pad };
  if (saltLength) opts.saltLength = saltLength;
  check(cryptoVerify(hash, msgBuf, opts, sig) === true, `Node crypto.verify accepts std/sig ${name} signature`);
  const flipped = Buffer.from(sig);
  flipped[flipped.length - 1] ^= 1;
  check(cryptoVerify(hash, msgBuf, opts, flipped) === false, `Node crypto.verify rejects one flipped byte for ${name}`);
  check(cryptoVerify(hash, Buffer.from("velith rsa signing test messagf"), opts, sig) === false, `Node crypto.verify rejects a changed message for ${name}`);
  check(cryptoVerify(hash, msgBuf, { ...opts, key: keyB.publicKey }, sig) === false, `Node crypto.verify rejects a different key for ${name}`);
}
for (const [hash, name, sig] of [
  ["sha256", "s256", sigs.s256],
  ["sha384", "s384", sigs.s384],
  ["sha512", "s512", sigs.s512],
]) {
  const expected = cryptoSign(hash, msgBuf, { key: keyA.privateKey, padding: cryptoConstants.RSA_PKCS1_PADDING });
  check(hex(expected) === hex(sig), `PKCS#1 ${hash} signature matches Node crypto.sign byte for byte (${name})`);
}
check(cryptoVerify("sha256", msgBuf, { key: keyB.publicKey, padding: cryptoConstants.RSA_PKCS1_PSS_PADDING, saltLength: 32 }, cryptoSign("sha256", msgBuf, { key: keyB.privateKey, padding: cryptoConstants.RSA_PKCS1_PSS_PADDING, saltLength: 32 })) === true, "Node PSS baseline verifies");
// A message/signature from Node verifies with std/sig too (other direction).
const nodePss = cryptoSign("sha256", msgBuf, { key: keyB.privateKey, padding: cryptoConstants.RSA_PKCS1_PSS_PADDING, saltLength: 32 });
const nodePkcs = cryptoSign("sha384", msgBuf, { key: keyB.privateKey, padding: cryptoConstants.RSA_PKCS1_PADDING });
const bN = Buffer.from(keyB.publicKey.export({ format: "jwk" }).n, "base64url");
const bE = Buffer.from(keyB.publicKey.export({ format: "jwk" }).e, "base64url");
writeFileSync(f("node-sigs.txt"), [
  `${hex(bN)}`,
  `${hex(bE)}`,
  `${hex(nodePss)}`,
  `${hex(nodePkcs)}`,
].join("\n") + "\n");
const interopSrc = `import std::sig as s
import std::crypto as c
import std::io as io

fn main() {
    let dir = io::env("RSA_DIR")
    let n = c::hex_decode(trim(io::env("RSA_N"))).unwrap()
    let e = c::hex_decode(trim(io::env("RSA_E"))).unwrap()
    let pss = c::hex_decode(trim(io::env("RSA_PSS"))).unwrap()
    let pkcs = c::hex_decode(trim(io::env("RSA_PKCS"))).unwrap()
    let msg = c::bytes_from_string(io::read_file(dir + "/msg.txt").unwrap())
    print("pss=" + to_string(s::rsa_pss_verify_sha256(n, e, msg, pss).unwrap()))
    print("pkcs384=" + to_string(s::rsa_pkcs1_verify_sha384(n, e, msg, pkcs).unwrap()))
}
`;
writeFileSync(f("interop.vel"), interopSrc);
const interopExe = path.join(dir, process.platform === "win32" ? "interop.exe" : "interop");
buildNative("interop.vel", interopSrc, interopExe);
const interop = spawnSync(interopExe, [], {
  encoding: "utf8",
  env: { ...process.env, RSA_DIR: dir, RSA_N: hex(bN), RSA_E: hex(bE), RSA_PSS: hex(nodePss), RSA_PKCS: hex(nodePkcs) },
  timeout: 60000,
});
check(interop.status === 0 && /pss=true/.test(interop.stdout) && /pkcs384=true/.test(interop.stdout), "std/sig verifies Node-signed PSS and SHA-384 PKCS#1 signatures: " + interop.stdout + interop.stderr);

// Refusals.
check(out.short === "err:sig: RSA modulus must be at least 2048 bits", "1024-bit PKCS#8 RSA key is refused: " + out.short);
check(out.short_p1 === "err:sig: RSA modulus must be at least 2048 bits", "1024-bit PKCS#1 RSA key is refused: " + out.short_p1);
check(out.mismatch_p8 === "err:sig: RSA private key modulus does not match p*q", "tampered PKCS#8 modulus is refused: " + out.mismatch_p8);
check(out.mismatch_p1 === "err:sig: RSA private key modulus does not match p*q", "tampered PKCS#1 modulus is refused: " + out.mismatch_p1);
check(out.rsa_on_other === "err:sig: unsupported RSA PKCS#1 hash `md5` (use sha256, sha384 or sha512)", "unsupported RSA hash is refused: " + out.rsa_on_other);
check(out.pss_bad_salt === "err:sig: RSA-PSS salt must be 32 bytes (SHA-256 digest length)", "PSS refuses a salt that is not 32 bytes: " + out.pss_bad_salt);
check(out.rsa_sha1 === "err:sig: unsupported RSA PKCS#1 hash `sha1` (use sha256, sha384 or sha512)", "SHA-1 RSA signing is refused: " + out.rsa_sha1);
check(out.pub_matches === "true" && out.pub_wrong === "false", "RSA key matches its own public key and not another key");

// Published RFC 8448 / known-answer vectors through std/sig verifiers.
// Use the repo's published/known-answer RSA vectors via probe lines already printed.
check(out.vector_pss_2048 === "true", "published 2048-bit RSA-PSS vector verifies");
check(out.vector_pkcs1_2048 === "true", "published 2048-bit RSA PKCS#1 v1.5 vector verifies");
check(out.vector_pss_3072 === "true", "published 3072-bit RSA-PSS vector verifies");
check(out.vector_pkcs1_3072 === "true", "published 3072-bit RSA PKCS#1 v1.5 vector verifies");

// velith cert --key rsa and --type rsa: Node X509 and TLS client accept it.
for (const [args, label] of [
  [["--key", "rsa"], "--key rsa alias"],
  [["--type", "rsa"], "--type rsa"],
]) {
  const outDir = path.join(dir, "cert-" + label.replace(/[^a-z0-9]/gi, "-"));
  const r = spawnSync(process.execPath, [cli, "cert", "self-signed", ...args, "--out", outDir], { cwd: root, encoding: "utf8" });
  check(r.status === 0, `velith cert ${label} writes a certificate: ${(r.stderr || r.stdout).slice(0, 200)}`);
  check(/key type: rsa/.test(r.stdout), `velith cert ${label} reports key type rsa`);
  if (r.status !== 0) continue;
  const certPath = path.join(outDir, "cert.pem");
  const keyPath = path.join(outDir, "key.pem");
  const certPem = readFileSync(certPath);
  const keyPem = readFileSync(keyPath);
  check((statSync(keyPath).mode & 0o777) === 0o600, `velith cert ${label} key mode is 600`);
  const cert = new X509Certificate(certPem);
  check(cert.subject === "CN=localhost" && cert.ca === false, `velith cert ${label} subject and CA:FALSE`);
  check(cert.verify(cert.publicKey) === true, `velith cert ${label} RSA self-signature verifies`);
  check(createPrivateKey(keyPem).asymmetricKeyType === "rsa", `velith cert ${label} key is RSA`);
  check(cert.checkPrivateKey(createPrivateKey(keyPem)) === true, `velith cert ${label} key matches the certificate`);
  const server = https.createServer({ key: keyPem, cert: certPem }, (_req, res) => res.end("ok-rsa"));
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const port = server.address().port;
  const reply = await new Promise((resolve, reject) => {
    const socket = tls.connect({ host: "127.0.0.1", port, ca: certPem, servername: "localhost", rejectUnauthorized: true }, () => {
      socket.write("GET / HTTP/1.1\r\nhost: localhost\r\nconnection: close\r\n\r\n");
    });
    let data = "";
    socket.on("data", (d) => (data += d.toString()));
    socket.on("end", () => resolve({ authorized: socket.authorized, data }));
    socket.on("error", reject);
  });
  await new Promise((resolve) => server.close(resolve));
  check(reply.authorized === true && reply.data.includes("ok-rsa"), `Node TLS client accepts the ${label} RSA certificate`);
}

// Cleanup and report.
rmSync(dir, { recursive: true, force: true });
if (failures.length) {
  console.error("rsasign failures:");
  for (const x of failures) console.error(" - " + x);
  process.exit(1);
}
if (checks !== EXPECTED_SUITE_CHECKS["rsasign"]) { console.error(`rsasign: check count ${checks} does not match scripts/doc_counts.mjs=${EXPECTED_SUITE_CHECKS["rsasign"]}`); process.exit(1); }
console.log(`rsasign: ${checks} checks; RSA PKCS#1 v1.5 SHA-256/384/512 and PSS SHA-256 salt 32 signing, PKCS#8/PKCS#1 keys, std/sig + Node crypto cross-verify, flipped bytes, published vectors, key refusals, and RSA cert accepted by Node TLS verified`);
