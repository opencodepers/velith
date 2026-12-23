#!/usr/bin/env node
import { EXPECTED_SUITE_CHECKS } from "./doc_counts.mjs";
// Signature verification test suite (v0.38). Pure-Velith std/sig on native and
// Wasm: SHA-512/HMAC-SHA512 in std/crypto, Ed25519 (RFC 8032), P-256 ECDH
// (RFC 5903), P-256 ECDSA (RFC 6979 and NIST CAVP), RSA-PSS/PKCS#1 v1.5
// (Node-generated 2048/3072 keys), negative cases, TLS SignatureScheme dispatch
// and the RFC 8448 section 3 CertificateVerify integration through std/tls.
// Run from the compiler folder: npm run test:sig
// or from the repository root: node scripts/test_sig.mjs

import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { tmpdir } from "node:os";
import path from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";
import { generateKeyPairSync } from "node:crypto";
import { buildNative, buildWasm, runWasmBytes } from "../compiler/src/driver.ts";
import { SIG_VECTORS as V } from "./sig_vectors.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
let checks = 0;
const failures = [];

function check(actual, expected, label) {
  checks++;
  if (actual !== expected) failures.push(`${label}: expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`);
}

function parsePairs(stdout) {
  const map = new Map();
  for (const line of stdout.split("\n")) {
    if (!line) continue;
    const i = line.indexOf("=");
    if (i < 0) continue;
    map.set(line.slice(0, i), line.slice(i + 1));
  }
  return map;
}

const hx = (s) => `hx("${s}")`;
const bool = (v) => (v ? "true" : "false");

// Extract the RSA modulus and exponent from the RFC 8448 section 3 Certificate
// DER bytes. This is deliberately narrow: std/tls does not parse certificates
// yet. The certificate handshake body starts at byte 5; the certificate entry
// length is at bytes 8..10 and the DER starts at byte 11.
const cert = Buffer.from(V.rsa.rfc8448.certificate, "hex");
const certLen = cert.readUIntBE(8, 3);
const der = cert.subarray(11, 11 + certLen);
const modPos = der.indexOf(Buffer.from("028181", "hex"));
if (modPos < 0) throw new Error("RFC 8448 certificate modulus not found");
const rfcMod = der.subarray(modPos + 4, modPos + 4 + 128).toString("hex");
const expPos = modPos + 4 + 128;
if (der[expPos] !== 2 || der[expPos + 1] !== 3) throw new Error("RFC 8448 certificate exponent not found");
const rfcExp = der.subarray(expPos + 2, expPos + 5).toString("hex");

const n2048Even = V.rsa["2048"].n.slice(0, -2) + ((parseInt(V.rsa["2048"].n.slice(-2), 16) ^ 1) & 255).toString(16).padStart(2, "0");
const pssTampered = V.rsa["2048"].pss.slice(0, -2) + ((parseInt(V.rsa["2048"].pss.slice(-2), 16) ^ 1) & 255).toString(16).padStart(2, "0");
const pkcsTampered = V.rsa["2048"].pkcs1.slice(0, -2) + ((parseInt(V.rsa["2048"].pkcs1.slice(-2), 16) ^ 1) & 255).toString(16).padStart(2, "0");
const p256N = "ffffffff00000000ffffffffffffffffbce6faada7179e84f3b9cac2fc632551";
// v0.42 signing and private-key parse fixtures. The keys are generated fresh
// by Node crypto each run; the values are checked against Node's public key.
const edPair = generateKeyPairSync("ed25519");
const edPkcs8Der = edPair.privateKey.export({ type: "pkcs8", format: "der" }).toString("hex");
const edPkcs8Pem = edPair.privateKey.export({ type: "pkcs8", format: "pem" }).toString();
const edRawPub = edPair.publicKey.export({ type: "spki", format: "der" }).subarray(-32).toString("hex");
const ecPair = generateKeyPairSync("ec", { namedCurve: "prime256v1" });
const ecPkcs8Der = ecPair.privateKey.export({ type: "pkcs8", format: "der" }).toString("hex");
const ecPkcs8Pem = ecPair.privateKey.export({ type: "pkcs8", format: "pem" }).toString();
const ecSec1Pem = ecPair.privateKey.export({ type: "sec1", format: "pem" }).toString();
const ecRawPub = ecPair.publicKey.export({ type: "spki", format: "der" }).subarray(-65).toString("hex");
const rsaPair = generateKeyPairSync("rsa", { modulusLength: 2048 });
const rsa1024Pair = generateKeyPairSync("rsa", { modulusLength: 1024 });
const rsaPkcs8Der = rsa1024Pair.privateKey.export({ type: "pkcs8", format: "der" }).toString("hex");
const rsaPkcs1Pem = rsa1024Pair.privateKey.export({ type: "pkcs1", format: "pem" }).toString();
const p384Pair = generateKeyPairSync("ec", { namedCurve: "secp384r1" });
const p384Pkcs8Der = p384Pair.privateKey.export({ type: "pkcs8", format: "der" }).toString("hex");
const edSeed1 = "9d61b19deffd5a60ba844af492ec2cc44449c5697b326919703bac031cae7f60";
const edPub1 = "d75a980182b10ab7d54bfed3c964073a0ee172f3daa62325af021a68f707511a";
const edSig1 = "e5564300c360ac729086e2cc806e828a84877f1eb8e5d974d873e065224901555fb8821590a33bacc61e39701cf9b46bd25bf5f0595bbe24655141438e7a100b";
const edSeed2 = "4ccd089b28ff96da9db6c346ec114e0f5b8a319f35aba624da8cf6ed4fb8a6fb";
const edPub2 = "3d4017c3e843895a92b70aa74d1b7ebc9c982ccf2ec4968cc0cd55f12af4660c";
const edSig2 = "92a009a9f0d4cab8720e820b5f642540a2b27b5416503f8fb3762223ebdb69da085ac1e43e15996e458f3613d0f11d8c387b2eaeb4302aeeb00d291612bb0c00";
const rfc6979Vector = V.p256.rfc6979.vectors[0];
const rfc6979Test = V.p256.rfc6979.vectors[1];
const edOrder2 = Buffer.from(((1n << 255n) - 19n - 1n).toString(16).padStart(64, "0"), "hex").reverse().toString("hex");

function buildSource() {
  const lines = [];
  const add = (key, expr) => lines.push(`    print("${key}=" + ${expr})`);
  // SHA-512 and HMAC-SHA512
  for (const [k, text] of [
    ["empty", ""],
    ["abc", "abc"],
    ["s112", "abcdefghbcdefghicdefghijdefghijkefghijklfghijklmghijklmnhijklmnoijklmnopjklmnopqklmnopqrlmnopqrsmnopqrstnopqrstu"],
    ["s111", "a".repeat(111)],
    ["s113", "b".repeat(113)],
    ["multi", "The quick brown fox jumps over the lazy dog. ".repeat(7)],
  ]) {
    add(`sha_${k}`, `c::sha512_hex("${text}")`);
  }
  add("sha_raw_abc", `c::sha512_bytes_hex(c::bytes_from_string("abc"))`);
  for (const [name, h] of Object.entries(V.hmac)) {
    add(`hmac_${name}`, `c::hmac_sha512_hex(${hx(h.key)}, ${hx(h.message)})`);
  }
  // Ed25519 valid vectors
  V.ed25519.vectors.forEach((v, i) => {
    add(`ed_v${i}`, `rb(s::ed25519_verify(${hx(v.public_key)}, ${hx(v.message)}, ${hx(v.signature)}))`);
  });
  // Ed25519 bad vectors
  const bed = V.ed25519.bad;
  add("ed_bad_sig_short", `rb(s::ed25519_verify(${hx(V.ed25519.vectors[0].public_key)}, ${hx(V.ed25519.vectors[0].message)}, ${hx(bed.sig_short)}))`);
  add("ed_bad_sig_long", `rb(s::ed25519_verify(${hx(V.ed25519.vectors[0].public_key)}, ${hx(V.ed25519.vectors[0].message)}, ${hx(bed.sig_long)}))`);
  add("ed_bad_pk_short", `rb(s::ed25519_verify(${hx(bed.pk_short)}, [], ${hx(V.ed25519.vectors[0].signature)}))`);
  add("ed_bad_pk_long", `rb(s::ed25519_verify(${hx(bed.pk_long)}, [], ${hx(V.ed25519.vectors[0].signature)}))`);
  add("ed_bad_s_plus_l", `rb(s::ed25519_verify(${hx(V.ed25519.vectors[0].public_key)}, ${hx(V.ed25519.vectors[0].message)}, ${hx(bed.sig_s_plus_l)}))`);
  add("ed_bad_s_is_l", `rb(s::ed25519_verify(${hx(V.ed25519.vectors[0].public_key)}, ${hx(V.ed25519.vectors[0].message)}, ${hx(bed.sig_s_is_l)}))`);
  add("ed_bad_pk_not_canonical", `rb(s::ed25519_verify(${hx(bed.pk_not_canonical)}, [], ${hx(V.ed25519.vectors[0].signature)}))`);
  add("ed_bad_pk_not_on_curve", `rb(s::ed25519_verify(${hx(bed.pk_not_on_curve)}, [], ${hx(V.ed25519.vectors[0].signature)}))`);
  add("ed_bad_pk_identity", `rb(s::ed25519_verify(${hx(bed.pk_identity)}, [], ${hx(V.ed25519.vectors[0].signature)}))`);
  add("ed_bad_pk_order2", `rb(s::ed25519_verify(${hx(bed.pk_order2)}, [], ${hx(V.ed25519.vectors[0].signature)}))`);
  add("ed_bad_pk_order4", `rb(s::ed25519_verify(${hx(bed.pk_order4)}, [], ${hx(V.ed25519.vectors[0].signature)}))`);
  add("ed_bad_forged_identity", `rb(s::ed25519_verify(${hx(bed.forged_identity.public_key)}, ${hx(bed.forged_identity.message)}, ${hx(bed.forged_identity.signature)}))`);
  add("ed_bad_r_not_canonical", `rb(s::ed25519_verify(${hx(bed.r_not_canonical.public_key)}, ${hx(bed.r_not_canonical.message)}, ${hx(bed.r_not_canonical.signature)}))`);
  add("ed_bad_wrong_message", `rb(s::ed25519_verify(${hx(bed.wrong_message.public_key)}, ${hx(bed.wrong_message.message)}, ${hx(bed.wrong_message.signature)}))`);
  add("ed_bad_different_message", `rb(s::ed25519_verify(${hx(bed.different_message.public_key)}, ${hx(bed.different_message.message)}, ${hx(bed.different_message.signature)}))`);

  // P-256 ECDH (RFC 5903)
  const r59 = V.p256.rfc5903;
  add("p256_pub_i", `rl(s::p256_public_key_from_private(${hx(r59.i)}))`);
  add("p256_pub_r", `rl(s::p256_public_key_from_private(${hx(r59.r)}))`);
  add("p256_ecdh_ir", `rl(s::p256_ecdh(${hx(r59.i)}, ${hx(r59.gr)}))`);
  add("p256_ecdh_ri", `rl(s::p256_ecdh(${hx(r59.r)}, ${hx(r59.gi)}))`);
  add("p256_priv_zero", `rl(s::p256_public_key_from_private(${hx("00".repeat(32))}))`);
  add("p256_priv_n", `rl(s::p256_public_key_from_private(${hx(p256N)}))`);
  add("p256_priv_short", `rl(s::p256_public_key_from_private(${hx("01".repeat(31))}))`);
  const bk = V.p256.bad_keys;
  add("p256_ecdh_offcurve", `rl(s::p256_ecdh(${hx(r59.i)}, ${hx(bk.off_curve)}))`);
  add("p256_ecdh_prefix", `rl(s::p256_ecdh(${hx(r59.i)}, ${hx(bk.wrong_prefix)}))`);
  add("p256_ecdh_len", `rl(s::p256_ecdh(${hx(r59.i)}, ${hx(bk.wrong_length)}))`);
  add("p256_ecdh_range", `rl(s::p256_ecdh(${hx(r59.i)}, ${hx(bk.coord_out_of_range)}))`);
  add("p256_ecdh_infinity", `rl(s::p256_ecdh(${hx(r59.i)}, ${hx(bk.infinity)}))`);

  // P-256 ECDSA
  const r69 = V.p256.rfc6979;
  const pk = r69.public;
  r69.vectors.forEach((v, i) => {
    add(`ecdsa_rfc_der_${i}`, `rb(s::ecdsa_p256_verify_sha256(${hx(pk)}, ${hx(v.message)}, ${hx(v.der)}))`);
    add(`ecdsa_rfc_rs_${i}`, `rb(s::ecdsa_p256_verify_sha256(${hx(pk)}, ${hx(v.message)}, ${hx(v.rs)}))`);
  });
  add("ecdsa_sample_digest_der", `rb(s::ecdsa_p256_verify_digest(${hx(pk)}, c::sha256(${hx(r69.vectors[0].message)}), ${hx(r69.vectors[0].der)}))`);
  add("ecdsa_sample_digest_rs", `rb(s::ecdsa_p256_verify_digest_rs(${hx(pk)}, c::sha256(${hx(r69.vectors[0].message)}), ${hx(r69.vectors[0].rs)}))`);
  V.p256.cavp.forEach((v, i) => {
    add(`ecdsa_cavp_der_${i}`, `${v.expected ? "rb" : "rej"}(s::ecdsa_p256_verify_sha256(${hx(v.public_key)}, ${hx(v.message)}, ${hx(v.der)}))`);
    if (v.expected) add(`ecdsa_cavp_rs_${i}`, `rb(s::ecdsa_p256_verify_sha256(${hx(v.public_key)}, ${hx(v.message)}, ${hx(v.rs)}))`);
  });
  add("ecdsa_wrong_message", `rb(s::ecdsa_p256_verify_sha256(${hx(pk)}, ${hx(V.p256.wrong_message.message)}, ${hx(V.p256.wrong_message.der)}))`);
  add("ecdsa_tampered_der_r", `rb(s::ecdsa_p256_verify_sha256(${hx(pk)}, ${hx(r69.vectors[0].message)}, ${hx(V.p256.tampered_der_flip_r)}))`);
  add("ecdsa_tampered_der_s", `rb(s::ecdsa_p256_verify_sha256(${hx(pk)}, ${hx(r69.vectors[0].message)}, ${hx(V.p256.tampered_der_flip_s)}))`);
  add("ecdsa_tampered_rs_r", `rb(s::ecdsa_p256_verify_sha256(${hx(pk)}, ${hx(r69.vectors[0].message)}, ${hx(V.p256.tampered_rs_flip_r)}))`);
  add("ecdsa_tampered_rs_s", `rb(s::ecdsa_p256_verify_sha256(${hx(pk)}, ${hx(r69.vectors[0].message)}, ${hx(V.p256.tampered_rs_flip_s)}))`);
  for (const [k, derHex] of Object.entries(V.p256.bad_der)) {
    add(`ecdsa_bad_${k}`, `rej(s::ecdsa_p256_verify_sha256(${hx(pk)}, ${hx(r69.vectors[0].message)}, ${hx(derHex)}))`);
  }
  add("ecdsa_bad_r_zero_exact", `rb(s::ecdsa_p256_verify_sha256(${hx(pk)}, ${hx(r69.vectors[0].message)}, ${hx(V.p256.bad_der.r_zero)}))`);
  add("ecdsa_bad_s_zero_exact", `rb(s::ecdsa_p256_verify_sha256(${hx(pk)}, ${hx(r69.vectors[0].message)}, ${hx(V.p256.bad_der.s_zero)}))`);
  add("ecdsa_bad_r_n_exact", `rb(s::ecdsa_p256_verify_sha256(${hx(pk)}, ${hx(r69.vectors[0].message)}, ${hx(V.p256.bad_der.r_equal_n)}))`);
  add("ecdsa_bad_s_n_exact", `rb(s::ecdsa_p256_verify_sha256(${hx(pk)}, ${hx(r69.vectors[0].message)}, ${hx(V.p256.bad_der.s_equal_n)}))`);
  add("ecdsa_digest_short", `rb(s::ecdsa_p256_verify_digest(${hx(pk)}, ${hx("00".repeat(31))}, ${hx(r69.vectors[0].der)}))`);
  add("ecdsa_rs_short", `rb(s::ecdsa_p256_verify_digest_rs(${hx(pk)}, c::sha256(${hx(r69.vectors[0].message)}), ${hx("00".repeat(63))}))`);

  // RSA PSS / PKCS#1 v1.5
  for (const bits of ["2048", "3072"]) {
    const r = V.rsa[bits];
    add(`rsa_pss_${bits}`, `rb(s::rsa_pss_verify_sha256(${hx(r.n)}, ${hx(r.e)}, ${hx(r.message)}, ${hx(r.pss)}))`);
    add(`rsa_pkcs1_${bits}`, `rb(s::rsa_pkcs1_verify_sha256(${hx(r.n)}, ${hx(r.e)}, ${hx(r.message)}, ${hx(r.pkcs1)}))`);
  }
  const r2 = V.rsa["2048"];
  add("rsa_pss_salt32", `rb(s::rsa_pss_verify_sha256_salt(${hx(r2.n)}, ${hx(r2.e)}, ${hx(r2.message)}, ${hx(r2.pss)}, 32))`);
  add("rsa_pss_salt20", `rb(s::rsa_pss_verify_sha256_salt(${hx(r2.n)}, ${hx(r2.e)}, ${hx(r2.message)}, ${hx(r2.pss)}, 20))`);
  add("rsa_pss20_default", `rb(s::rsa_pss_verify_sha256(${hx(r2.n)}, ${hx(r2.e)}, ${hx(r2.message)}, ${hx(r2.pss20)}))`);
  add("rsa_pss_wrong_message", `rb(s::rsa_pss_verify_sha256(${hx(r2.n)}, ${hx(r2.e)}, ${hx("00")}, ${hx(r2.pss)}))`);
  add("rsa_pss_tampered", `rb(s::rsa_pss_verify_sha256(${hx(r2.n)}, ${hx(r2.e)}, ${hx(r2.message)}, ${hx(pssTampered)}))`);
  add("rsa_pss_as_pkcs1", `rb(s::rsa_pkcs1_verify_sha256(${hx(r2.n)}, ${hx(r2.e)}, ${hx(r2.message)}, ${hx(r2.pss)}))`);
  add("rsa_pkcs1_as_pss", `rb(s::rsa_pss_verify_sha256(${hx(r2.n)}, ${hx(r2.e)}, ${hx(r2.message)}, ${hx(r2.pkcs1)}))`);
  add("rsa_pkcs1_tampered", `rb(s::rsa_pkcs1_verify_sha256(${hx(r2.n)}, ${hx(r2.e)}, ${hx(r2.message)}, ${hx(pkcsTampered)}))`);
  add("rsa_sig_short", `rb(s::rsa_pss_verify_sha256(${hx(r2.n)}, ${hx(r2.e)}, ${hx(r2.message)}, ${hx(r2.pss.slice(0, -2))}))`);
  add("rsa_sig_range", `rb(s::rsa_pss_verify_sha256(${hx(r2.n)}, ${hx(r2.e)}, ${hx(r2.message)}, ${hx("ff".repeat(256))}))`);
  add("rsa_exp_even", `rb(s::rsa_pss_verify_sha256(${hx(r2.n)}, ${hx("010002")}, ${hx(r2.message)}, ${hx(r2.pss)}))`);
  add("rsa_exp_one", `rb(s::rsa_pss_verify_sha256(${hx(r2.n)}, ${hx("01")}, ${hx(r2.message)}, ${hx(r2.pss)}))`);
  add("rsa_mod_even", `rb(s::rsa_pss_verify_sha256(${hx(n2048Even)}, ${hx(r2.e)}, ${hx(r2.message)}, ${hx(r2.pss)}))`);

  // RFC 8448 section 3 CertificateVerify integration
  add("rfc_transcript_hash", `c::hex_encode(tls::transcript_hash(rfc_transcript))`);
  add("rfc_cv_input", `c::hex_encode(tls::server_certificate_verify_input(tls::transcript_hash(rfc_transcript)).unwrap())`);
  add("rfc_cv_algorithm", `from_int(rfc_cv.algorithm)`);
  add("rfc_cv_siglen", `from_int(len(rfc_cv.signature))`);
  add("rfc_cv_sig_match", `to_string(c::constant_time_eq(rfc_cv.signature, ${hx(V.rsa.rfc8448.signature)}))`);
  add("cv_input_short", `rl(tls::server_certificate_verify_input(${hx("00".repeat(31))}))`);
  add("cv_input_len", `from_int(len(tls::server_certificate_verify_input(tls::transcript_hash(rfc_transcript)).unwrap()))`);
  add("cv_client_input", `c::hex_encode(tls::client_certificate_verify_input(tls::transcript_hash(rfc_transcript)).unwrap())`);
  add("rfc_min1024", `rb(s::rsa_pss_verify_sha256_min_bits(${hx(rfcMod)}, ${hx(rfcExp)}, ${hx(V.rsa.rfc8448.certificate_verify_input)}, ${hx(V.rsa.rfc8448.signature)}, 1024))`);
  add("rfc_default", `rb(s::rsa_pss_verify_sha256(${hx(rfcMod)}, ${hx(rfcExp)}, ${hx(V.rsa.rfc8448.certificate_verify_input)}, ${hx(V.rsa.rfc8448.signature)}))`);
  add("rfc_dispatch", `rb(s::verify_dispatched(2052, rsa_cert_key, ${hx(V.rsa.rfc8448.certificate_verify_input)}, ${hx(V.rsa.rfc8448.signature)}))`);

  // Dispatch and key constructors
  add("ed_key_small", `rejp(s::ed25519_public_key(${hx(bed.pk_identity)}))`);
  add("p256_key_off", `rejp(s::p256_public_key(${hx(bk.off_curve)}))`);
  add("rsa_key_ok", `to_string(match s::rsa_public_key(${hx(r2.n)}, ${hx(r2.e)}) { Result::Ok(_) => true, Result::Err(_) => false })`);
  add("disp_ed", `rb(s::verify_dispatched(2055, ed_key, ${hx(V.ed25519.vectors[0].message)}, ${hx(V.ed25519.vectors[0].signature)}))`);
  add("disp_ecdsa", `rb(s::verify_dispatched(1027, p256_key, ${hx(r69.vectors[0].message)}, ${hx(r69.vectors[0].der)}))`);
  add("disp_pss_rsae", `rb(s::verify_dispatched(2052, rsa_key, ${hx(r2.message)}, ${hx(r2.pss)}))`);
  add("disp_pss_pss", `rb(s::verify_dispatched(2057, rsa_key, ${hx(r2.message)}, ${hx(r2.pss)}))`);
  add("disp_pkcs1", `rb(s::verify_dispatched(1025, rsa_key, ${hx(r2.message)}, ${hx(r2.pkcs1)}))`);
  add("disp_unsupported", `rb(s::verify_dispatched(1029, ed_key, ${hx(V.ed25519.vectors[0].message)}, ${hx(V.ed25519.vectors[0].signature)}))`);
  add("disp_wrong_key_ed", `rb(s::verify_dispatched(2055, p256_key, [], []))`);
  add("disp_wrong_key_ecdsa", `rb(s::verify_dispatched(1027, ed_key, [], []))`);
  add("disp_wrong_key_rsa", `rb(s::verify_dispatched(2052, ed_key, [], []))`);
  add("scheme_names", `s::tls_sig_scheme_name(1027) + "," + s::tls_sig_scheme_name(2055) + "," + s::tls_sig_scheme_name(2052) + "," + s::tls_sig_scheme_name(2057) + "," + s::tls_sig_scheme_name(1025) + "," + s::tls_sig_scheme_name(1029)`);
  add("scheme_supported", `to_string(s::tls_sig_scheme_supported(1027)) + "," + to_string(s::tls_sig_scheme_supported(2055)) + "," + to_string(s::tls_sig_scheme_supported(2052)) + "," + to_string(s::tls_sig_scheme_supported(2057)) + "," + to_string(s::tls_sig_scheme_supported(1025)) + "," + to_string(s::tls_sig_scheme_supported(1029))`);

  // v0.42 signing: Ed25519 RFC 8032 vectors, deterministic ECDSA P-256
  // RFC 6979 vectors, sign/verify round trips, private key parsing and errors.
  add("sign_ed_pub1", `c::hex_encode(s::ed25519_public_from_private(${hx(edSeed1)}).unwrap())`);
  add("sign_ed_sig1", `c::hex_encode(s::ed25519_sign(${hx(edSeed1)}, []).unwrap())`);
  add("sign_ed_pub2", `c::hex_encode(s::ed25519_public_from_private(${hx(edSeed2)}).unwrap())`);
  add("sign_ed_sig2", `c::hex_encode(s::ed25519_sign(${hx(edSeed2)}, ${hx("72")}).unwrap())`);
  add("sign_ed_verify_roundtrip", `rb(s::verify_dispatched(2055, s::ed25519_public_key(${hx(edPub1)}).unwrap(), ${hx("68656c6c6f2076656c697468")}, s::ed25519_sign(${hx(edSeed1)}, ${hx("68656c6c6f2076656c697468")}).unwrap()))`);
  add("sign_ed_verify_wrong_message", `rb(s::verify_dispatched(2055, s::ed25519_public_key(${hx(edPub1)}).unwrap(), ${hx("00")}, s::ed25519_sign(${hx(edSeed1)}, ${hx("68656c6c6f2076656c697468")}).unwrap()))`);
  add("sign_ed_pub_wrong_seed", `c::hex_encode(s::ed25519_public_from_private(${hx(edSeed2)}).unwrap())`);
  add("sign_ed_bad_seed", `rl(s::ed25519_sign(${hx("00")}, []))`);
  add("sign_p256_rs_sample", `c::hex_encode(s::ecdsa_p256_sign_digest_rs(${hx(rfc6979Vector.private ?? V.p256.rfc6979.private)}, c::sha256(${hx(rfc6979Vector.message)})).unwrap())`);
  add("sign_p256_der_sample", `c::hex_encode(s::ecdsa_p256_sign_sha256(${hx(V.p256.rfc6979.private)}, ${hx(rfc6979Vector.message)}).unwrap())`);
  add("sign_p256_der_test", `c::hex_encode(s::ecdsa_p256_sign_sha256(${hx(V.p256.rfc6979.private)}, ${hx(rfc6979Test.message)}).unwrap())`);
  add("sign_p256_verify_sample", `rb(s::verify_dispatched(1027, s::p256_public_key(${hx(V.p256.rfc6979.public)}).unwrap(), ${hx(rfc6979Vector.message)}, s::ecdsa_p256_sign_sha256(${hx(V.p256.rfc6979.private)}, ${hx(rfc6979Vector.message)}).unwrap()))`);
  add("sign_p256_verify_roundtrip", `rb(s::verify_dispatched(1027, s::p256_public_key(${hx(V.p256.rfc6979.public)}).unwrap(), ${hx("61626364")}, s::ecdsa_p256_sign_sha256(${hx(V.p256.rfc6979.private)}, ${hx("61626364")}).unwrap()))`);
  add("sign_p256_verify_wrong_message", `rb(s::verify_dispatched(1027, s::p256_public_key(${hx(V.p256.rfc6979.public)}).unwrap(), ${hx("616263")}, s::ecdsa_p256_sign_sha256(${hx(V.p256.rfc6979.private)}, ${hx("61626364")}).unwrap()))`);
  add("sign_p256_deterministic", `to_string(c::constant_time_eq(s::ecdsa_p256_sign_sha256(${hx(V.p256.rfc6979.private)}, ${hx("73616d706c65")}).unwrap(), s::ecdsa_p256_sign_sha256(${hx(V.p256.rfc6979.private)}, ${hx("73616d706c65")}).unwrap()))`);
  add("sign_p256_bad_scalar", `rl(s::ecdsa_p256_sign_digest_rs(${hx("00".repeat(32))}, ${hx("00".repeat(32))}))`);
  add("sign_p256_bad_digest", `rl(s::ecdsa_p256_sign_digest_rs(${hx(V.p256.rfc6979.private)}, ${hx("00")}))`);
  add("sign_rsa_err", `rl(s::sign_dispatched(2052, s::parse_private_key_der(${hx(edPkcs8Der)}).unwrap(), []))`);
  add("sign_wrong_key_err", `rl(s::sign_dispatched(1027, s::parse_private_key_der(${hx(edPkcs8Der)}).unwrap(), []))`);
  add("sign_bad_scheme_err", `rl(s::sign_dispatched(1029, s::parse_private_key_der(${hx(edPkcs8Der)}).unwrap(), []))`);
  add("pk_ed_pkcs8_der", `rkey(s::parse_private_key_der(${hx(edPkcs8Der)}))`);
  add("pk_ed_pkcs8_pem", `rkey(s::parse_private_key_pem(${JSON.stringify(edPkcs8Pem)}))`);
  add("pk_ed_sign_verify", `rb(s::verify_dispatched(2055, s::ed25519_public_key(${hx(edRawPub)}).unwrap(), ${hx("616263")}, s::sign_dispatched(2055, s::parse_private_key_pem(${JSON.stringify(edPkcs8Pem)}).unwrap(), ${hx("616263")}).unwrap()))`);
  add("pk_ec_pkcs8_der", `rkey(s::parse_private_key_der(${hx(ecPkcs8Der)}))`);
  add("pk_ec_pkcs8_pem", `rkey(s::parse_private_key_pem(${JSON.stringify(ecPkcs8Pem)}))`);
  add("pk_ec_sec1_pem", `rkey(s::parse_private_key_pem(${JSON.stringify(ecSec1Pem)}))`);
  add("pk_ec_sign_verify", `rb(s::verify_dispatched(1027, s::p256_public_key(${hx(ecRawPub)}).unwrap(), ${hx("616263")}, s::sign_dispatched(1027, s::parse_private_key_pem(${JSON.stringify(ecPkcs8Pem)}).unwrap(), ${hx("616263")}).unwrap()))`);
  add("pk_matches_own", `to_string(s::private_key_matches_public(s::parse_private_key_der(${hx(edPkcs8Der)}).unwrap(), ${hx(edRawPub)}).unwrap())`);
  add("pk_matches_wrong", `to_string(s::private_key_matches_public(s::parse_private_key_der(${hx(edPkcs8Der)}).unwrap(), ${hx(edPub1)}).unwrap())`);
  add("pk_rsa_pkcs8_err", `rkey(s::parse_private_key_der(${hx(rsaPkcs8Der)}))`);
  add("pk_rsa_pkcs1_err", `rkey(s::parse_private_key_pem(${JSON.stringify(rsaPkcs1Pem)}))`);
  add("pk_unknown_curve_err", `rkey(s::parse_private_key_der(${hx(p384Pkcs8Der)}))`);
  add("pk_encrypted_err", `rkey(s::parse_private_key_pem("-----BEGIN ENCRYPTED PRIVATE KEY-----\\nAAAA\\n-----END ENCRYPTED PRIVATE KEY-----\\n"))`);
  add("pk_no_block_err", `rkey(s::parse_private_key_pem("not a key"))`);
  add("pk_truncated_err", `rkey(s::parse_private_key_der(${hx("3003020100")}))`);
  add("pk_pkcs8_roundtrip", `rkey(s::parse_private_key_pem(s::private_key_to_pkcs8_pem(s::parse_private_key_der(${hx(ecPkcs8Der)}).unwrap()).unwrap()))`);

  return `import std::sig as s
import std::tls as tls
import std::crypto as c

fn hx(text: String) -> List<Int> {
    return c::hex_decode(text).unwrap()
}

fn rb(result: Result<Bool, String>) -> String {
    return match result {
        Result::Ok(v) => to_string(v),
        Result::Err(m) => "err:" + m,
    }
}

fn rej(result: Result<Bool, String>) -> String {
    return match result {
        Result::Ok(v) => if v { "accepted" } else { "rejected" },
        Result::Err(_) => "rejected",
    }
}

fn rejp(result: Result<s::PublicKey, String>) -> String {
    return match result {
        Result::Ok(_) => "accepted",
        Result::Err(_) => "rejected",
    }
}

fn rl(result: Result<List<Int>, String>) -> String {
    return match result {
        Result::Ok(v) => c::hex_encode(v),
        Result::Err(m) => "err:" + m,
    }
}

fn rkey(result: Result<s::PrivateKey, String>) -> String {
    return match result {
        Result::Ok(k) => k.kind + ":" + c::hex_encode(k.public_key),
        Result::Err(m) => "err:" + m,
    }
}

fn main() {
    __RFC_SETUP__
${lines.join("\n")}
}
`;
}

const mod = await import("./rfc8448_vectors.mjs");
const R3 = mod.RFC8448.section3;
let src = buildSource();
// Replace the placeholder transcript function and key declarations with real data.
src = src.replace(
  "    __RFC_SETUP__",
  `    let rfc_transcript = tls::transcript_new()
    tls::transcript_update(rfc_transcript, ${hx(R3.client_hello)})
    tls::transcript_update(rfc_transcript, ${hx(R3.server_hello)})
    tls::transcript_update(rfc_transcript, ${hx(R3.encrypted_extensions)})
    tls::transcript_update(rfc_transcript, ${hx(R3.certificate)})
    let rfc_cv = tls::decode_certificate_verify(${hx(R3.certificate_verify)}).unwrap()
    let ed_key = s::ed25519_public_key(${hx(V.ed25519.vectors[0].public_key)}).unwrap()
    let p256_key = s::p256_public_key(${hx(V.p256.rfc6979.public)}).unwrap()
    let rsa_key = s::rsa_public_key(${hx(V.rsa["2048"].n)}, ${hx(V.rsa["2048"].e)}).unwrap()
    let rsa_cert_key = s::rsa_public_key(${hx(rfcMod)}, ${hx(rfcExp)}).unwrap()
`,
);

const dir = mkdtempSync(path.join(tmpdir(), "velith-sig-"));
try {
  const exe = path.join(dir, process.platform === "win32" ? "sig.exe" : "sig");
  buildNative("sig_vectors.vel", src, exe);
  const r = spawnSync(exe, [], { encoding: "utf8", timeout: 240000 });
  if (r.error) throw r.error;
  checks++;
  if (r.status !== 0) failures.push(`native sig program exited ${r.status}: ${r.stderr}`);
  const native = parsePairs(r.stdout);

  const expected = {};
  for (const [k, v] of Object.entries(V.sha512)) expected[`sha_${k}`] = v;
  expected.sha_raw_abc = V.sha512.abc;
  for (const [k, v] of Object.entries(V.hmac)) expected[`hmac_${k}`] = v.mac;
  V.ed25519.vectors.forEach((_, i) => (expected[`ed_v${i}`] = "true"));
  Object.assign(expected, {
    ed_bad_sig_short: "err:sig: ed25519 signature must be 64 bytes",
    ed_bad_sig_long: "err:sig: ed25519 signature must be 64 bytes",
    ed_bad_pk_short: "err:sig: ed25519 public key must be 32 bytes",
    ed_bad_pk_long: "err:sig: ed25519 public key must be 32 bytes",
    ed_bad_s_plus_l: "err:sig: ed25519 signature S is out of range",
    ed_bad_s_is_l: "err:sig: ed25519 signature S is out of range",
    ed_bad_pk_not_canonical: "err:sig: ed25519 public key is not canonical",
    ed_bad_pk_not_on_curve: "err:sig: ed25519 public key is not on curve",
    ed_bad_pk_identity: "err:sig: ed25519 public key has small order",
    ed_bad_pk_order2: "err:sig: ed25519 public key has small order",
    ed_bad_pk_order4: "err:sig: ed25519 public key has small order",
    ed_bad_forged_identity: "err:sig: ed25519 public key has small order",
    ed_bad_r_not_canonical: "err:sig: ed25519 signature R is not canonical",
    ed_bad_wrong_message: "false",
    ed_bad_different_message: "false",
    p256_pub_i: V.p256.rfc5903.gi,
    p256_pub_r: V.p256.rfc5903.gr,
    p256_ecdh_ir: V.p256.rfc5903.shared,
    p256_ecdh_ri: V.p256.rfc5903.shared,
    p256_priv_zero: "err:sig: P-256 private key out of range",
    p256_priv_n: "err:sig: P-256 private key out of range",
    p256_priv_short: "err:sig: P-256 private key must be 32 bytes",
    p256_ecdh_offcurve: "err:sig: P-256 point is not on curve",
    p256_ecdh_prefix: "err:sig: P-256 public key must be uncompressed (0x04)",
    p256_ecdh_len: "err:sig: P-256 public key must be 65 bytes (uncompressed)",
    p256_ecdh_range: "err:sig: P-256 point coordinates out of range",
    p256_ecdh_infinity: "err:sig: P-256 public key must be uncompressed (0x04)",
    ecdsa_wrong_message: "false",
    ecdsa_tampered_der_r: "false",
    ecdsa_tampered_der_s: "false",
    ecdsa_tampered_rs_r: "false",
    ecdsa_tampered_rs_s: "false",
    ecdsa_bad_r_zero_exact: "err:sig: ECDSA r out of range",
    ecdsa_bad_s_zero_exact: "err:sig: ECDSA s out of range",
    ecdsa_bad_r_n_exact: "err:sig: ECDSA r out of range",
    ecdsa_bad_s_n_exact: "err:sig: ECDSA s out of range",
    ecdsa_digest_short: "err:sig: ECDSA digest must be 32 bytes (SHA-256)",
    ecdsa_rs_short: "err:sig: ECDSA fixed signature must be 64 bytes (r||s)",
    rsa_pss_2048: "true",
    rsa_pss_3072: "true",
    rsa_pkcs1_2048: "true",
    rsa_pkcs1_3072: "true",
    rsa_pss_salt32: "true",
    rsa_pss_salt20: "err:sig: RSA-PSS salt length must be 32 (SHA-256 digest length)",
    rsa_pss20_default: "false",
    rsa_pss_wrong_message: "false",
    rsa_pss_tampered: "false",
    rsa_pss_as_pkcs1: "false",
    rsa_pkcs1_as_pss: "false",
    rsa_pkcs1_tampered: "false",
    rsa_sig_short: "err:sig: RSA signature must be 256 bytes for this modulus",
    rsa_sig_range: "err:sig: RSA signature representative out of range",
    rsa_exp_even: "err:sig: RSA public exponent must be odd and at least 3",
    rsa_exp_one: "err:sig: RSA public exponent must be odd and at least 3",
    rsa_mod_even: "err:sig: RSA modulus must be odd",
    rfc_transcript_hash: V.rsa.rfc8448.transcript_hash,
    rfc_cv_input: V.rsa.rfc8448.certificate_verify_input,
    cv_input_short: "err:tls: CertificateVerify transcript hash must be 32 bytes (SHA-256)",
    cv_input_len: "130",
    cv_client_input: Buffer.concat([Buffer.alloc(64, 0x20), Buffer.from("TLS 1.3, client CertificateVerify", "ascii"), Buffer.from([0]), Buffer.from(V.rsa.rfc8448.transcript_hash, "hex")]).toString("hex"),
    rfc_cv_algorithm: "2052",
    rfc_cv_siglen: "128",
    rfc_cv_sig_match: "true",
    rfc_min1024: "true",
    rfc_default: "err:sig: RSA modulus must be at least 2048 bits",
    rfc_dispatch: "err:sig: RSA modulus must be at least 2048 bits",
    ed_key_small: "rejected",
    p256_key_off: "rejected",
    rsa_key_ok: "true",
    disp_ed: "true",
    disp_ecdsa: "true",
    disp_pss_rsae: "true",
    disp_pss_pss: "true",
    disp_pkcs1: "true",
    disp_unsupported: "err:sig: unsupported TLS signature scheme",
    disp_wrong_key_ed: "err:sig: public key type does not match ed25519",
    disp_wrong_key_ecdsa: "err:sig: public key type does not match ecdsa_secp256r1_sha256",
    disp_wrong_key_rsa: "err:sig: public key type does not match RSA-PSS",
    scheme_names: "ecdsa_secp256r1_sha256,ed25519,rsa_pss_rsae_sha256,rsa_pss_pss_sha256,rsa_pkcs1_sha256,unsupported",
    scheme_supported: "true,true,true,true,true,false",
    sign_ed_pub1: edPub1,
    sign_ed_sig1: edSig1,
    sign_ed_pub2: edPub2,
    sign_ed_sig2: edSig2,
    sign_ed_verify_roundtrip: "true",
    sign_ed_verify_wrong_message: "false",
    sign_ed_pub_wrong_seed: edPub2,
    sign_ed_bad_seed: "err:sig: ed25519 private key seed must be 32 bytes",
    sign_p256_rs_sample: rfc6979Vector.rs,
    sign_p256_der_sample: rfc6979Vector.der,
    sign_p256_der_test: rfc6979Test.der,
    sign_p256_verify_sample: "true",
    sign_p256_verify_roundtrip: "true",
    sign_p256_verify_wrong_message: "false",
    sign_p256_deterministic: "true",
    sign_p256_bad_scalar: "err:sig: P-256 private key scalar out of range",
    sign_p256_bad_digest: "err:sig: ECDSA digest must be 32 bytes (SHA-256)",
    sign_rsa_err: "err:sig: RSA-PSS scheme needs an RSA private key",
    sign_wrong_key_err: "err:sig: ecdsa_secp256r1_sha256 scheme needs a P-256 private key",
    sign_bad_scheme_err: "err:sig: unsupported signature scheme 1029",
    pk_ed_pkcs8_der: `ed25519:${edRawPub}`,
    pk_ed_pkcs8_pem: `ed25519:${edRawPub}`,
    pk_ed_sign_verify: "true",
    pk_ec_pkcs8_der: `p256:${ecRawPub}`,
    pk_ec_pkcs8_pem: `p256:${ecRawPub}`,
    pk_ec_sec1_pem: `p256:${ecRawPub}`,
    pk_ec_sign_verify: "true",
    pk_matches_own: "true",
    pk_matches_wrong: "false",
    pk_rsa_pkcs8_err: "err:sig: RSA modulus must be at least 2048 bits",
    pk_rsa_pkcs1_err: "err:sig: RSA modulus must be at least 2048 bits",
    pk_unknown_curve_err: "err:sig: unsupported EC curve (only prime256v1 / P-256 is supported)",
    pk_encrypted_err: "err:sig: encrypted private keys are not supported; provide an unencrypted PKCS#8 or EC key",
    pk_no_block_err: "err:sig: no PEM private key block found (expected PRIVATE KEY, RSA PRIVATE KEY or EC PRIVATE KEY)",
    pk_truncated_err: "err:sig: private key is too short",
    pk_pkcs8_roundtrip: `p256:${ecRawPub}`,
  });
  V.p256.rfc6979.vectors.forEach((_, i) => {
    expected[`ecdsa_rfc_der_${i}`] = "true";
    expected[`ecdsa_rfc_rs_${i}`] = "true";
  });
  expected.ecdsa_sample_digest_der = "true";
  expected.ecdsa_sample_digest_rs = "true";
  V.p256.cavp.forEach((v, i) => {
    expected[`ecdsa_cavp_der_${i}`] = v.expected ? "true" : "rejected";
    if (v.expected) expected[`ecdsa_cavp_rs_${i}`] = "true";
  });
  expected.ecdsa_bad_truncated = "rejected";
  expected.ecdsa_bad_bad_sequence_tag = "rejected";
  expected.ecdsa_bad_trailing_byte = "rejected";
  expected.ecdsa_bad_bad_integer_tag = "rejected";
  expected.ecdsa_bad_non_minimal = "rejected";
  expected.ecdsa_bad_negative_integer = "rejected";
  expected.ecdsa_bad_long_form_length = "rejected";
  expected.ecdsa_bad_extra_leading_zero = "rejected";
  expected.ecdsa_bad_r_zero = "rejected";
  expected.ecdsa_bad_s_zero = "rejected";
  expected.ecdsa_bad_r_equal_n = "rejected";
  expected.ecdsa_bad_s_equal_n = "rejected";
  expected.ecdsa_bad_r_plus_n = "rejected";

  // Fix a mistake in the generated source key name if any.
  if (native.has("sha_abc_raw")) expected.sha_raw_abc = V.sha512.abc;

  for (const [k, v] of Object.entries(expected)) {
    check(native.get(k), v, `native ${k}`);
  }
  console.log(`sig test native: ${native.size} outputs`);

  // Wasm: pure functions compile and run on Wasm too. RSA uses no native-only
  // built-ins; if the full program is too slow on Wasm, the harness reports the
  // measured time rather than skipping silently.
  const wasmBytes = buildWasm("sig_vectors.vel", src);
  const wasmLines = [];
  const wasmStart = Date.now();
  runWasmBytes(wasmBytes, (_kind, text) => wasmLines.push(text));
  const wasmMs = Date.now() - wasmStart;
  const wasm = parsePairs(wasmLines.join("\n"));
  for (const [k, v] of Object.entries(expected)) {
    check(wasm.get(k), v, `wasm ${k}`);
  }
  console.log(`sig test wasm: ${wasm.size} outputs in ${wasmMs} ms`);

  // Per-operation timing on native and Wasm (single run each, milliseconds).
  const timingSrc = `import std::sig as s
import std::crypto as c
import std::time as time

fn hx(text: String) -> List<Int> {
    return c::hex_decode(text).unwrap()
}

fn main() {
    var t = time::now_ms()
    let ed = s::ed25519_verify(${hx(V.ed25519.vectors[0].public_key)}, ${hx(V.ed25519.vectors[0].message)}, ${hx(V.ed25519.vectors[0].signature)}).unwrap()
    print("ed=" + from_int(time::now_ms() - t) + ":" + to_string(ed))
    t = time::now_ms()
    let ecdsa = s::ecdsa_p256_verify_sha256(${hx(V.p256.rfc6979.public)}, ${hx(V.p256.rfc6979.vectors[0].message)}, ${hx(V.p256.rfc6979.vectors[0].der)}).unwrap()
    print("ecdsa=" + from_int(time::now_ms() - t) + ":" + to_string(ecdsa))
    t = time::now_ms()
    let ecdh = s::p256_ecdh(${hx(V.p256.rfc5903.i)}, ${hx(V.p256.rfc5903.gr)}).unwrap()
    print("ecdh=" + from_int(time::now_ms() - t) + ":" + from_int(len(ecdh)))
    t = time::now_ms()
    let pss2048 = s::rsa_pss_verify_sha256(${hx(V.rsa["2048"].n)}, ${hx(V.rsa["2048"].e)}, ${hx(V.rsa["2048"].message)}, ${hx(V.rsa["2048"].pss)}).unwrap()
    print("pss2048=" + from_int(time::now_ms() - t) + ":" + to_string(pss2048))
    t = time::now_ms()
    let pss3072 = s::rsa_pss_verify_sha256(${hx(V.rsa["3072"].n)}, ${hx(V.rsa["3072"].e)}, ${hx(V.rsa["3072"].message)}, ${hx(V.rsa["3072"].pss)}).unwrap()
    print("pss3072=" + from_int(time::now_ms() - t) + ":" + to_string(pss3072))
    t = time::now_ms()
    let pkcs = s::rsa_pkcs1_verify_sha256(${hx(V.rsa["2048"].n)}, ${hx(V.rsa["2048"].e)}, ${hx(V.rsa["2048"].message)}, ${hx(V.rsa["2048"].pkcs1)}).unwrap()
    print("pkcs1=" + from_int(time::now_ms() - t) + ":" + to_string(pkcs))
}
`;
  const timeExe = path.join(dir, process.platform === "win32" ? "sig_time.exe" : "sig_time");
  buildNative("sig_timing.vel", timingSrc, timeExe);
  const tr = spawnSync(timeExe, [], { encoding: "utf8", timeout: 120000 });
  const timeWasmBytes = buildWasm("sig_timing.vel", timingSrc);
  const twLines = [];
  runWasmBytes(timeWasmBytes, (_kind, text) => twLines.push(text));
  const msText = (text) => text.split("\n").filter(Boolean).map((line) => {
    const i = line.indexOf("=");
    return line.slice(0, i) + "=" + line.slice(i + 1).split(":")[0] + "ms";
  }).join(" ");
  console.log(`timing native per verification: ${msText(tr.stdout)}`);
  console.log(`timing wasm per verification: ${msText(twLines.join("\n"))}`);
} finally {
  rmSync(dir, { recursive: true, force: true });
}

if (failures.length > 0) {
  console.error(`sig tests failed: ${failures.length} of ${checks} checks`);
  for (const f of failures.slice(0, 25)) console.error("  - " + f);
  process.exit(1);
}
if (checks !== EXPECTED_SUITE_CHECKS["sig"]) { console.error(`sig: check count ${checks} does not match scripts/doc_counts.mjs=${EXPECTED_SUITE_CHECKS["sig"]}`); process.exit(1); }
console.log(`sig tests passed: ${checks} checks (SHA-512, HMAC-SHA512, Ed25519, P-256 ECDH/ECDSA, RSA-PSS/PKCS1, RFC 8448 CertificateVerify, dispatch, negative tests; native and Wasm)`);
