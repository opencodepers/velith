#!/usr/bin/env node
import { EXPECTED_SUITE_CHECKS } from "./doc_counts.mjs";
// X.509 certificate test suite (v0.39). Pure-Velith std/x509 and std/sig on
// native and Wasm: strict DER reader, certificate parsing, real public DER
// roots, RSA PKCS#1 SHA-256/384/512, ECDSA P-256 SHA-256, Ed25519, RFC 6125
// hostname matching, IP SAN matching, validity/skew, chain building against a
// caller trust store, PEM/DER trust-store loading and the required negative
// cases (expired, not yet valid, wildcard abuse, CN fallback, wrong issuer,
// out-of-order/missing intermediate, non-CA issuer, CA leaf, pathLen, tampered
// TBS, mismatched algorithms, trailing bytes, huge lengths, deep nesting and
// 1024-bit RSA rejected by policy).
// Run from the compiler folder: npm run test:x509
// or from the repository root: node scripts/test_x509.mjs

import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { tmpdir } from "node:os";
import path from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";
import { buildNative, buildWasm, runWasmBytes } from "../compiler/src/driver.ts";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const dirData = path.join(root, "testdata", "x509");
const TEST_TIME = 1798761600; // 2027-01-01T00:00:00Z
const AFTER_ALL = 4102444800; // 2100-01-01T00:00:00Z
const BEFORE_ALL = 0; // 1970-01-01T00:00:00Z

let checks = 0;
const failures = [];

function check(actual, expected, label) {
  checks++;
  const ok = typeof expected === "function" ? expected(actual) : actual === expected;
  if (!ok) {
    const desc = typeof expected === "function" ? expected.desc || "predicate" : JSON.stringify(expected);
    failures.push(`${label}: expected ${desc}, got ${JSON.stringify(actual)}`);
  }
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
const derHex = (name) => readFileSync(path.join(dirData, `${name}.der`)).toString("hex");
const pemText = (name) => readFileSync(path.join(dirData, `${name}.pem`), "utf8");
const rootPem = pemText("root");
const vstr = (s) => JSON.stringify(s);
const okTrue = "ok:true";
const okFalse = "ok:false";
function starts(prefix, desc) {
  const f = (s) => typeof s === "string" && s.startsWith(prefix);
  f.desc = desc || `starts with ${JSON.stringify(prefix)}`;
  return f;
}
function errHas(part) {
  const f = (s) => typeof s === "string" && s.startsWith("err:") && s.includes(part);
  f.desc = `error containing ${JSON.stringify(part)}`;
  return f;
}

// Mutations made in JS on the committed leaf DER.
const leafDer = Buffer.from(derHex("leaf"), "hex");
const marker = Buffer.from("example.test", "ascii");
const tamperPos = leafDer.indexOf(marker);
if (tamperPos < 0) throw new Error("leaf subject marker not found");
const tamperedLeaf = Buffer.from(leafDer);
tamperedLeaf[tamperPos] ^= 1;
const tamperedHex = tamperedLeaf.toString("hex");

const algOid = Buffer.from("06092a864886f70d01010b", "hex"); // sha256WithRSAEncryption
const outerPos = leafDer.lastIndexOf(algOid);
const innerPos = leafDer.indexOf(algOid);
if (outerPos < 0 || outerPos === innerPos) throw new Error("outer/inner algorithm OID not found twice");
const mismatchLeaf = Buffer.from(leafDer);
mismatchLeaf[outerPos + algOid.length - 1] = 0x0c; // outer becomes sha384WithRSA, inner stays sha256
const mismatchHex = mismatchLeaf.toString("hex");

// Deeply nested DER (20 constructed SEQUENCEs around a NULL).
function nestedDer(levels) {
  let cur = Buffer.from([0x05, 0x00]);
  for (let i = 0; i < levels; i++) {
    if (cur.length >= 128) throw new Error("nested helper only handles short lengths");
    cur = Buffer.from([0x30, cur.length, ...cur]);
  }
  return cur.toString("hex");
}
const deepHex = nestedDer(20);

// A trust store with many roots, so issuer selection has to pick the right one.
const mixedPem = [
  "root",
  "ec-root",
  "ed-root",
  "rsa384-root",
  "rsa512-root",
  "path0-root",
  "real-isrg-root-x1",
  "real-gts-root-r1",
  "real-digicert-global-root-g2",
].map((n) => pemText(n).trimEnd()).join("\n") + "\n";
const realPem = ["real-isrg-root-x1", "real-gts-root-r1", "real-digicert-global-root-g2"]
  .map((n) => pemText(n).trimEnd()).join("\n") + "\n";

function buildSource() {
  const names = [
    "root", "intermediate", "leaf", "wildcard-leaf", "partial-wildcard-leaf", "cn-only-leaf", "client-leaf",
    "ca-leaf", "path0-root", "path0-intermediate", "path0-leaf", "nonca-issuer",
    "nonca-leaf", "rsa1024-root", "rsa1024-leaf", "ec-root", "ec-leaf", "ed-root",
    "ed-leaf", "rsa384-root", "rsa384-leaf", "rsa512-root", "rsa512-leaf",
    "real-isrg-root-x1", "real-gts-root-r1", "real-digicert-global-root-g2",
  ];
  const lines = [];
  const add = (key, expr) => lines.push(`    print("${key}=" + ${expr})`);
  lines.push("import std::x509 as x");
  lines.push("import std::crypto as c");
  lines.push("import std::sig as sig");
  lines.push("import std::time as time");
  lines.push("");
  lines.push("fn hx(text: String) -> List<Int> { return c::hex_decode(text).unwrap() }");
  lines.push(`fn bstat(r: Result<Bool, String>) -> String { return match r { Result::Ok(v) => "ok:" + to_string(v), Result::Err(e) => "err:" + e } }`);
  lines.push(`fn istat(r: Result<Int, String>) -> String { return match r { Result::Ok(v) => "ok:" + from_int(v), Result::Err(e) => "err:" + e } }`);
  lines.push(`fn tstat(r: Result<x::DerTlv, String>) -> String { return match r { Result::Ok(v) => "ok:" + from_int(v.end), Result::Err(e) => "err:" + e } }`);
  lines.push(`fn cstat(r: Result<x::X509Certificate, String>) -> String { return match r { Result::Ok(v) => "ok:" + v.subject, Result::Err(e) => "err:" + e } }`);
  lines.push(`fn chstat(r: Result<List<x::X509Certificate>, String>) -> String { return match r { Result::Ok(v) => "ok:" + from_int(len(v)), Result::Err(e) => "err:" + e } }`);
  lines.push(`fn tstorestat(r: Result<x::X509TrustStore, String>) -> String { return match r { Result::Ok(v) => "ok:" + from_int(len(v.certs)), Result::Err(e) => "err:" + e } }`);
  lines.push(`fn ipstat(r: Result<List<Int>, String>) -> String { return match r { Result::Ok(v) => "ok:" + from_int(len(v)), Result::Err(e) => "err:" + e } }`);
  lines.push(`fn sanstat(r: Result<x::X509San, String>) -> String { return match r { Result::Ok(v) => "ok:" + from_int(len(v.dns_names)) + ":" + from_int(len(v.ip_addresses)), Result::Err(e) => "err:" + e } }`);
  lines.push("");
  lines.push("fn main() {");
  add("sha384_empty", `c::sha384_hex("")`);
  add("sha384_abc", `c::sha384_hex("abc")`);
  add("sha384_vec", `c::sha384_hex("abcdefghbcdefghicdefghijdefghijkefghijklfghijklmghijklmnhijklmnoijklmnopjklmnopqklmnopqrlmnopqrsmnopqrstnopqrstu")`);
  add("sha384_raw", `c::sha384_bytes_hex(c::bytes_from_string("abc"))`);

  // Strict DER reader negatives.
  add("der_indefinite", `tstat(x::der_read_tlv(hx("30800000"), 0, 0))`);
  add("der_nonminimal_len", `tstat(x::der_read_tlv(hx("30810100"), 0, 0))`);
  add("der_leading_zero_len", `tstat(x::der_read_tlv(hx("3082000100"), 0, 0))`);
  add("der_overrun", `tstat(x::der_read_tlv(hx("3084ffffffff00"), 0, 0))`);
  add("der_len_too_large", `tstat(x::der_read_tlv(hx("3085010000000000"), 0, 0))`);
  add("der_nonminimal_tag", `tstat(x::der_read_tlv(hx("1f1e00"), 0, 0))`);
  add("der_tag_leading_zero", `tstat(x::der_read_tlv(hx("1f801f00"), 0, 0))`);
  add("der_deep_validate", `istat(x::der_validate(hx("${deepHex}"), 0, 0))`);
  add("der_deep_cert", `cstat(x::parse_der_certificate(hx("${deepHex}")))`);
  add("der_empty_cert", `cstat(x::parse_der_certificate([]))`);

  // Parse all certificate fixtures.
  for (const n of names) {
    const v = "c_" + n.replace(/-/g, "_");
    lines.push(`    let ${v} = x::parse_der_certificate_hex("${derHex(n)}").unwrap()`);
  }
  add("root_subject", `c_root.subject`);
  add("root_issuer", `c_root.issuer`);
  add("root_version", `from_int(c_root.version)`);
  add("root_ca", `to_string(c_root.is_ca)`);
  add("root_pathlen", `from_int(c_root.path_len)`);
  add("root_sig", `c_root.sig_alg_name`);
  add("root_sig_oid", `c_root.sig_alg_oid`);
  add("root_key", `c_root.key_kind + ":" + c_root.spki_alg_name`);
  add("root_san_count", `from_int(len(c_root.dns_names)) + ":" + from_int(len(c_root.ip_addresses))`);
  add("root_has_aki", `to_string(c_root.has_aki) + ":" + to_string(c_root.has_ski)`);
  add("root_selfsig", `bstat(x::certificate_verify_signature(c_root))`);

  add("leaf_subject", `c_leaf.subject`);
  add("leaf_issuer", `c_leaf.issuer`);
  add("leaf_version", `from_int(c_leaf.version)`);
  add("leaf_ca", `to_string(c_leaf.is_ca)`);
  add("leaf_has_bc", `to_string(c_leaf.has_basic_constraints)`);
  add("leaf_pathlen", `from_int(c_leaf.path_len)`);
  add("leaf_sig", `c_leaf.sig_alg_name + ":" + c_leaf.inner_sig_alg_name`);
  add("leaf_has_ku", `to_string(c_leaf.has_key_usage)`);
  add("leaf_ku_ds", `to_string(x::key_usage_has(c_leaf.key_usage_bits, 0))`);
  add("leaf_ku_keyenc", `to_string(x::key_usage_has(c_leaf.key_usage_bits, 2))`);
  add("leaf_eku", `to_string(c_leaf.has_ext_key_usage) + ":" + to_string(c_leaf.ext_key_usage_server_auth)`);
  add("leaf_has_san", `to_string(c_leaf.has_san)`);
  add("leaf_san_count", `from_int(len(c_leaf.dns_names)) + ":" + from_int(len(c_leaf.ip_addresses))`);
  add("leaf_san0", `c_leaf.dns_names[0]`);
  add("leaf_serial_len_ok", `to_string(len(c_leaf.serial_hex) > 0)`);
  add("leaf_not_before_len", `from_int(len(c_leaf.not_before_text))`);
  add("leaf_not_after_len", `from_int(len(c_leaf.not_after_text))`);
  add("leaf_valid_fixed", `bstat(x::certificate_valid_at(c_leaf, ${TEST_TIME}, 0))`);
  add("leaf_notyet", `bstat(x::certificate_valid_at(c_leaf, ${BEFORE_ALL}, 0))`);
  add("leaf_expired", `bstat(x::certificate_valid_at(c_leaf, ${AFTER_ALL}, 0))`);
  add("leaf_skew_before0", `bstat(x::certificate_valid_at(c_leaf, c_leaf.not_before - 5, 0))`);
  add("leaf_skew_before10", `bstat(x::certificate_valid_at(c_leaf, c_leaf.not_before - 5, 10))`);
  add("leaf_skew_after0", `bstat(x::certificate_valid_at(c_leaf, c_leaf.not_after + 5, 0))`);
  add("leaf_skew_after10", `bstat(x::certificate_valid_at(c_leaf, c_leaf.not_after + 5, 10))`);
  add("leaf_negative_skew", `bstat(x::certificate_valid_at(c_leaf, ${TEST_TIME}, -1))`);
  add("leaf_nbf_exact", `bstat(x::certificate_valid_at(c_leaf, c_leaf.not_before, 0))`);
  add("leaf_naf_exact", `bstat(x::certificate_valid_at(c_leaf, c_leaf.not_after, 0))`);

  add("inter_ca_pathlen", `to_string(c_intermediate.is_ca) + ":" + from_int(c_intermediate.path_len)`);
  add("wildcard_san", `from_int(len(c_wildcard_leaf.dns_names))`);
  add("partial_wildcard_san", `from_int(len(c_partial_wildcard_leaf.dns_names))`);
  add("cn_only_san", `to_string(c_cn_only_leaf.has_san) + ":" + from_int(len(c_cn_only_leaf.dns_names))`);
  add("client_eku", `to_string(c_client_leaf.has_ext_key_usage) + ":" + to_string(c_client_leaf.ext_key_usage_server_auth)`);
  add("ca_leaf_ca", `to_string(c_ca_leaf.is_ca)`);

  // ECDSA / Ed25519 / RSA SHA-384 / SHA-512 chains and real public roots.
  add("ec_key", `c_ec_root.key_kind + ":" + c_ec_root.sig_alg_name`);
  add("ed_key", `c_ed_root.key_kind + ":" + c_ed_root.sig_alg_name`);
  add("rsa384_sig", `c_rsa384_root.sig_alg_name`);
  add("rsa512_sig", `c_rsa512_root.sig_alg_name`);
  add("ec_selfsig", `bstat(x::certificate_verify_signature(c_ec_root))`);
  add("ed_selfsig", `bstat(x::certificate_verify_signature(c_ed_root))`);
  add("rsa384_selfsig", `bstat(x::certificate_verify_signature(c_rsa384_root))`);
  add("rsa512_selfsig", `bstat(x::certificate_verify_signature(c_rsa512_root))`);

  add("real_isrg_subject", `c_real_isrg_root_x1.subject`);
  add("real_isrg_sig", `c_real_isrg_root_x1.sig_alg_name`);
  add("real_isrg_ca", `to_string(c_real_isrg_root_x1.is_ca)`);
  add("real_isrg_selfsig", `bstat(x::certificate_verify_signature(c_real_isrg_root_x1))`);
  add("real_gts_subject", `c_real_gts_root_r1.subject`);
  add("real_gts_sig", `c_real_gts_root_r1.sig_alg_name`);
  add("real_gts_selfsig", `bstat(x::certificate_verify_signature(c_real_gts_root_r1))`);
  add("real_digicert_subject", `c_real_digicert_global_root_g2.subject`);
  add("real_digicert_sig", `c_real_digicert_global_root_g2.sig_alg_name`);
  add("real_digicert_selfsig", `bstat(x::certificate_verify_signature(c_real_digicert_global_root_g2))`);

  // Trust stores.
  const allPem = mixedPem;
  const realPems = realPem;
  lines.push(`    let store_root = x::load_trust_store_pem(${vstr(rootPem)}).unwrap()`);
  lines.push(`    let store_all = x::load_trust_store_pem(${vstr(allPem)}).unwrap()`);
  lines.push(`    let store_real = x::load_trust_store_pem(${vstr(realPems)}).unwrap()`);
  lines.push(`    let store_path0 = x::load_trust_store_pem(${vstr(pemText("path0-root"))}).unwrap()`);
  lines.push(`    let store_nonca = x::load_trust_store_pem(${vstr(pemText("nonca-issuer"))}).unwrap()`);
  lines.push(`    let store_rsa1024 = x::load_trust_store_pem(${vstr(pemText("rsa1024-root"))}).unwrap()`);
  add("pem_single", `tstorestat(x::load_trust_store_pem(${vstr(rootPem)}))`);
  add("pem_multi", `tstorestat(x::load_trust_store_pem(${vstr(allPem)}))`);
  add("pem_crlf", `tstorestat(x::load_trust_store_pem(replace(${vstr(rootPem)}, "\\n", "\\r\\n")))`);
  add("pem_empty", `tstorestat(x::load_trust_store_pem(""))`);
  add("pem_bad_b64", `tstorestat(x::load_trust_store_pem("-----BEGIN CERTIFICATE-----\\n@@@@\\n-----END CERTIFICATE-----\\n"))`);
  add("pem_unmatched", `tstorestat(x::load_trust_store_pem("-----END CERTIFICATE-----\\n"))`);
  add("pem_unsupported", `tstorestat(x::load_trust_store_pem("-----BEGIN PRIVATE KEY-----\\nAAAA\\n-----END PRIVATE KEY-----\\n"))`);
  add("der_store_single", `tstorestat(x::load_trust_store_der(hx("${derHex("real-gts-root-r1")}")))`);
  add("der_store_empty", `tstorestat(x::load_trust_store_der([]))`);
  add("der_store_trailing", `tstorestat(x::load_trust_store_der(hx("${derHex("real-gts-root-r1")}00")))`);

  // Chain verification positives.
  add("chain_leaf_inter_root", `chstat(x::verify_certificate_chain([c_leaf, c_intermediate], store_root, ${TEST_TIME}, 0))`);
  add("chain_leaf_inter_store", `chstat(x::verify_certificate_chain([c_leaf, c_intermediate], store_root, ${TEST_TIME}, 0))`);
  add("chain_all_roots_picks_right", `chstat(x::verify_certificate_chain([c_leaf, c_intermediate], store_all, ${TEST_TIME}, 0))`);
  add("chain_with_root_included", `chstat(x::verify_certificate_chain([c_leaf, c_intermediate, c_root], store_root, ${TEST_TIME}, 0))`);
  add("server_ok", `chstat(x::verify_server_certificate([c_leaf, c_intermediate], store_root, "www.example.test", ${TEST_TIME}, 0))`);
  add("server_ok_wildcard", `chstat(x::verify_server_certificate([c_leaf, c_intermediate], store_root, "foo.example.test", ${TEST_TIME}, 0))`);
  add("server_bad_host", `chstat(x::verify_server_certificate([c_leaf, c_intermediate], store_root, "evil.test", ${TEST_TIME}, 0))`);
  add("server_client_eku", `chstat(x::verify_server_certificate([c_client_leaf, c_intermediate], store_root, "client.example.test", ${TEST_TIME}, 0))`);
  add("ec_chain", `chstat(x::verify_certificate_chain([c_ec_leaf], store_all, ${TEST_TIME}, 0))`);
  add("ed_chain", `chstat(x::verify_certificate_chain([c_ed_leaf], store_all, ${TEST_TIME}, 0))`);
  add("rsa384_chain", `chstat(x::verify_certificate_chain([c_rsa384_leaf], store_all, ${TEST_TIME}, 0))`);
  add("rsa512_chain", `chstat(x::verify_certificate_chain([c_rsa512_leaf], store_all, ${TEST_TIME}, 0))`);
  add("chain_skew_ok", `chstat(x::verify_certificate_chain([c_leaf, c_intermediate], store_root, c_leaf.not_before - 5, 10))`);

  // Chain negatives.
  add("chain_wrong_issuer", `chstat(x::verify_certificate_chain([c_leaf, c_root], store_root, ${TEST_TIME}, 0))`);
  add("chain_out_of_order", `chstat(x::verify_certificate_chain([c_intermediate, c_leaf], store_root, ${TEST_TIME}, 0))`);
  add("chain_missing_intermediate", `chstat(x::verify_certificate_chain([c_leaf], store_root, ${TEST_TIME}, 0))`);
  add("chain_nonca_inline", `chstat(x::verify_certificate_chain([c_nonca_leaf, c_nonca_issuer], store_nonca, ${TEST_TIME}, 0))`);
  add("chain_nonca_trust", `chstat(x::verify_certificate_chain([c_nonca_leaf], store_nonca, ${TEST_TIME}, 0))`);
  add("chain_ca_leaf", `chstat(x::verify_certificate_chain([c_ca_leaf, c_intermediate], store_root, ${TEST_TIME}, 0))`);
  add("chain_pathlen", `chstat(x::verify_certificate_chain([c_path0_leaf, c_path0_intermediate, c_path0_root], store_path0, ${TEST_TIME}, 0))`);
  add("chain_pathlen_resolved", `chstat(x::verify_certificate_chain([c_path0_leaf, c_path0_intermediate], store_path0, ${TEST_TIME}, 0))`);
  add("chain_untrusted", `chstat(x::verify_certificate_chain([c_leaf, c_intermediate, c_root], store_real, ${TEST_TIME}, 0))`);
  add("chain_expired", `chstat(x::verify_certificate_chain([c_leaf, c_intermediate], store_root, ${AFTER_ALL}, 0))`);
  add("chain_notyet", `chstat(x::verify_certificate_chain([c_leaf, c_intermediate], store_root, ${BEFORE_ALL}, 0))`);
  add("chain_rsa1024_root_selfsig", `bstat(x::certificate_verify_signature(c_rsa1024_root))`);
  add("chain_rsa1024", `chstat(x::verify_certificate_chain([c_rsa1024_leaf], store_rsa1024, ${TEST_TIME}, 0))`);
  add("chain_trailing_cert", `cstat(x::parse_der_certificate_hex("${derHex("leaf")}00"))`);

  // Tampered TBS and mismatched outer/inner algorithms.
  lines.push(`    let tampered = x::parse_der_certificate_hex("${tamperedHex}").unwrap()`);
  lines.push(`    let mismatch_alg = x::parse_der_certificate_hex("${mismatchHex}").unwrap()`);
  add("tampered_parse_subject", `tampered.subject`);
  add("tampered_sig_issuer", `bstat(x::certificate_verify_signature_by(c_intermediate, tampered))`);
  add("tampered_chain", `chstat(x::verify_certificate_chain([tampered, c_intermediate], store_root, ${TEST_TIME}, 0))`);
  add("mismatch_parse", `mismatch_alg.sig_alg_name + ":" + mismatch_alg.inner_sig_alg_name`);
  add("mismatch_selfsig", `bstat(x::certificate_verify_signature(mismatch_alg))`);
  add("mismatch_chain", `chstat(x::verify_certificate_chain([mismatch_alg, c_intermediate], store_root, ${TEST_TIME}, 0))`);
  add("tampered_hash_same_len", `to_string(len(tampered.tbs) == len(c_leaf.tbs))`);

  // Hostname matching.
  add("host_exact", `bstat(x::match_hostname(c_leaf, "example.test"))`);
  add("host_case", `bstat(x::match_hostname(c_leaf, "WWW.Example.Test"))`);
  add("host_san_wild_one", `bstat(x::match_hostname(c_leaf, "a.example.test"))`);
  add("host_san_wild_two", `bstat(x::match_hostname(c_leaf, "a.b.example.test"))`);
  add("host_apex", `bstat(x::match_hostname(c_leaf, "example.test"))`);
  add("host_evil_suffix", `bstat(x::match_hostname(c_leaf, "example.test.evil"))`);
  add("host_idna", `bstat(x::match_hostname(c_leaf, "exämple.test"))`);
  add("host_empty", `bstat(x::match_hostname(c_leaf, ""))`);
  add("host_trailing_dot", `bstat(x::match_hostname(c_leaf, "www.example.test."))`);
  add("host_wild_input", `bstat(x::match_hostname(c_leaf, "f*.example.test"))`);
  add("host_cn_only", `bstat(x::match_hostname(c_cn_only_leaf, "cn.example.test"))`);
  add("host_wild_valid", `bstat(x::match_hostname(c_wildcard_leaf, "foo.example.test"))`);
  add("host_wild_partial_san", `bstat(x::match_hostname(c_partial_wildcard_leaf, "f.example.test"))`);
  add("host_wild_star_star", `bstat(x::match_hostname(c_partial_wildcard_leaf, "a.b.example.test"))`);
  add("host_wild_apex", `bstat(x::match_hostname(c_wildcard_leaf, "example.test"))`);
  add("host_wild_short_suffix", `bstat(x::match_hostname(c_partial_wildcard_leaf, "foo.test"))`);
  add("host_wild_literal", `bstat(x::match_hostname(c_wildcard_leaf, "exact.example.test"))`);
  add("host_wild_alabel", `bstat(x::match_hostname(c_wildcard_leaf, "xn--bcher-kva.example.test"))`);
  add("host_wild_cache", `bstat(x::match_hostname(c_wildcard_leaf, "FOO.EXAMPLE.TEST"))`);
  add("host_wild_two_labels", `bstat(x::match_hostname(c_wildcard_leaf, "a.b.example.test"))`);
  add("host_wild_empty_label", `bstat(x::match_hostname(c_wildcard_leaf, "foo..example.test"))`);

  // IP addressing and SAN malformed cases.
  add("ip_v4_true", `bstat(x::match_ip_address(c_leaf, x::parse_ipv4("127.0.0.1").unwrap()))`);
  add("ip_v4_false", `bstat(x::match_ip_address(c_leaf, x::parse_ipv4("127.0.0.2").unwrap()))`);
  add("ip_v6_true", `bstat(x::match_ip_address(c_leaf, [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1]))`);
  add("ip_v6_false", `bstat(x::match_ip_address(c_leaf, [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 2]))`);
  add("ip_bad_len", `bstat(x::match_ip_address(c_leaf, [127, 0, 0]))`);
  add("ipv4_bad_short", `ipstat(x::parse_ipv4("127.0.1"))`);
  add("ipv4_bad_leading_zero", `ipstat(x::parse_ipv4("127.00.0.1"))`);
  add("ipv4_bad_range", `ipstat(x::parse_ipv4("256.0.0.1"))`);
  add("san_malformed_nonascii", `sanstat(x::parse_subject_alt_name(hx("30038201ff")))`);
  add("san_malformed_iplen", `sanstat(x::parse_subject_alt_name(hx("300587037f0001")))`);
  add("san_unsupported_uri", `sanstat(x::parse_subject_alt_name(hx("300486026162")))`);
  add("san_empty", `sanstat(x::parse_subject_alt_name(hx("3000")))`);
  add("san_trailing", `sanstat(x::parse_subject_alt_name(hx("300382016100")))`);

  // Direct signature primitive checks with the new SHA-384/SHA-512 RSA paths.
  add("rsa_sha384_direct", `bstat(sig::rsa_pkcs1_verify_sha384(c_rsa384_root.rsa_modulus, c_rsa384_root.rsa_exponent, c_rsa384_root.tbs, c_rsa384_root.signature))`);
  add("rsa_sha512_direct", `bstat(sig::rsa_pkcs1_verify_sha512(c_rsa512_root.rsa_modulus, c_rsa512_root.rsa_exponent, c_rsa512_root.tbs, c_rsa512_root.signature))`);

  lines.push("}");
  return lines.join("\n");
}

const src = buildSource();
const dir = mkdtempSync(path.join(tmpdir(), "velith-x509-"));
try {
  const exe = path.join(dir, process.platform === "win32" ? "x509.exe" : "x509");
  buildNative("x509_vectors.vel", src, exe);
  const r = spawnSync(exe, [], { encoding: "utf8", timeout: 240000 });
  if (r.error) throw r.error;
  checks++;
  if (r.status !== 0) failures.push(`native x509 program exited ${r.status}: ${r.stderr}`);
  const native = parsePairs(r.stdout);

  const expected = {};
  Object.assign(expected, {
    sha384_empty: "38b060a751ac96384cd9327eb1b1e36a21fdb71114be07434c0cc7bf63f6e1da274edebfe76f65fbd51ad2f14898b95b",
    sha384_abc: "cb00753f45a35e8bb5a03d699ac65007272c32ab0eded1631a8b605a43ff5bed8086072ba1e7cc2358baeca134c825a7",
    sha384_vec: "09330c33f71147e83d192fc782cd1b4753111b173b3b05d22fa08086e3b0f712fcc7c71a557e2db966c3e9fa91746039",
  });
  expected.sha384_raw = expected.sha384_abc;
  Object.assign(expected, {
    der_indefinite: errHas("indefinite length"),
    der_nonminimal_len: errHas("long-form length for a short value"),
    der_leading_zero_len: errHas("non-minimal length encoding"),
    der_overrun: errHas("length overruns input"),
    der_len_too_large: errHas("length field too large"),
    der_nonminimal_tag: errHas("non-minimal form"),
    der_tag_leading_zero: errHas("non-minimal tag encoding"),
    der_deep_validate: errHas("nesting exceeds depth limit"),
    der_deep_cert: errHas("nesting exceeds depth limit"),
    der_empty_cert: errHas("empty certificate input"),

    root_subject: "CN=Velith Test Root CA, O=Velith Test",
    root_issuer: "CN=Velith Test Root CA, O=Velith Test",
    root_version: "3",
    root_ca: "true",
    root_pathlen: "2",
    root_sig: "sha256WithRSAEncryption",
    root_sig_oid: "1.2.840.113549.1.1.11",
    root_key: "rsa:rsaEncryption",
    root_san_count: "0:0",
    root_has_aki: "true:true",
    root_selfsig: okTrue,

    leaf_subject: "CN=example.test, O=Velith Test",
    leaf_issuer: "CN=Velith Test Intermediate CA, O=Velith Test",
    leaf_version: "3",
    leaf_ca: "false",
    leaf_has_bc: "true",
    leaf_pathlen: "-1",
    leaf_sig: "sha256WithRSAEncryption:sha256WithRSAEncryption",
    leaf_has_ku: "true",
    leaf_ku_ds: "true",
    leaf_ku_keyenc: "true",
    leaf_eku: "true:true",
    leaf_has_san: "true",
    leaf_san_count: "4:2",
    leaf_san0: "example.test",
    leaf_serial_len_ok: "true",
    leaf_not_before_len: "20",
    leaf_not_after_len: "20",
    leaf_valid_fixed: okTrue,
    leaf_notyet: errHas("not yet valid"),
    leaf_expired: errHas("expired"),
    leaf_skew_before0: errHas("not yet valid"),
    leaf_skew_before10: okTrue,
    leaf_skew_after0: errHas("expired"),
    leaf_skew_after10: okTrue,
    leaf_negative_skew: errHas("clock skew must not be negative"),
    leaf_nbf_exact: okTrue,
    leaf_naf_exact: okTrue,

    inter_ca_pathlen: "true:0",
    wildcard_san: "5",
    partial_wildcard_san: "3",
    cn_only_san: "false:0",
    client_eku: "true:false",
    ca_leaf_ca: "true",

    ec_key: "p256:ecdsa-with-SHA256",
    ed_key: "ed25519:Ed25519",
    rsa384_sig: "sha384WithRSAEncryption",
    rsa512_sig: "sha512WithRSAEncryption",
    ec_selfsig: okTrue,
    ed_selfsig: okTrue,
    rsa384_selfsig: okTrue,
    rsa512_selfsig: okTrue,

    real_isrg_subject: "C=US, O=Internet Security Research Group, CN=ISRG Root X1",
    real_isrg_sig: "sha256WithRSAEncryption",
    real_isrg_ca: "true",
    real_isrg_selfsig: okTrue,
    real_gts_subject: "C=US, O=Google Trust Services LLC, CN=GTS Root R1",
    real_gts_sig: "sha384WithRSAEncryption",
    real_gts_selfsig: okTrue,
    real_digicert_subject: "C=US, O=DigiCert Inc, OU=www.digicert.com, CN=DigiCert Global Root G2",
    real_digicert_sig: "sha256WithRSAEncryption",
    real_digicert_selfsig: okTrue,

    pem_single: "ok:1",
    pem_multi: "ok:9",
    pem_crlf: "ok:1",
    pem_empty: errHas("no PEM CERTIFICATE blocks"),
    pem_bad_b64: errHas("base64"),
    pem_unmatched: errHas("unmatched PEM END"),
    pem_unsupported: errHas("unsupported or unmatched PEM block"),
    der_store_single: "ok:1",
    der_store_empty: errHas("empty DER trust store"),
    der_store_trailing: errHas("DER"),

    chain_leaf_inter_root: "ok:3",
    chain_leaf_inter_store: "ok:3",
    chain_all_roots_picks_right: "ok:3",
    chain_with_root_included: "ok:3",
    server_ok: "ok:3",
    server_ok_wildcard: "ok:3",
    server_bad_host: errHas("hostname does not match"),
    server_client_eku: errHas("serverAuth"),
    ec_chain: "ok:2",
    ed_chain: "ok:2",
    rsa384_chain: "ok:2",
    rsa512_chain: "ok:2",
    chain_skew_ok: "ok:3",

    chain_wrong_issuer: errHas("issuer/subject DER mismatch"),
    chain_out_of_order: errHas("leaf certificate must not be a CA"),
    chain_missing_intermediate: errHas("no issuer certificate found"),
    chain_nonca_inline: errHas("issuer certificate is not a CA"),
    chain_nonca_trust: errHas("issuer certificate is not a CA"),
    chain_ca_leaf: errHas("leaf certificate must not be a CA"),
    chain_pathlen: errHas("pathLenConstraint exceeded"),
    chain_pathlen_resolved: errHas("pathLenConstraint exceeded"),
    chain_untrusted: errHas("no issuer certificate found"),
    chain_expired: errHas("expired"),
    chain_notyet: errHas("not yet valid"),
    chain_rsa1024_root_selfsig: errHas("modulus must be at least 2048 bits"),
    chain_rsa1024: errHas("no issuer certificate signature matched"),
    chain_trailing_cert: errHas("trailing bytes after certificate"),

    tampered_parse_subject: "CN=dxample.test, O=Velith Test",
    tampered_sig_issuer: okFalse,
    tampered_chain: errHas("signature verification failed"),
    mismatch_parse: "sha384WithRSAEncryption:sha256WithRSAEncryption",
    mismatch_selfsig: errHas("outer and TBS signature algorithms differ"),
    mismatch_chain: errHas("outer and TBS signature algorithms differ"),
    tampered_hash_same_len: "true",

    host_exact: okTrue,
    host_case: okTrue,
    host_san_wild_one: okTrue,
    host_san_wild_two: okFalse,
    host_apex: okTrue,
    host_evil_suffix: okFalse,
    host_idna: errHas("ASCII"),
    host_empty: errHas("empty"),
    host_trailing_dot: errHas("empty label"),
    host_wild_input: errHas("must not contain a wildcard"),
    host_cn_only: okFalse,
    host_wild_valid: okTrue,
    host_wild_partial_san: okFalse,
    host_wild_star_star: okFalse,
    host_wild_apex: okFalse,
    host_wild_short_suffix: okFalse,
    host_wild_literal: okTrue,
    host_wild_alabel: okTrue,
    host_wild_cache: okTrue,
    host_wild_two_labels: okFalse,
    host_wild_empty_label: errHas("empty label"),

    ip_v4_true: okTrue,
    ip_v4_false: okFalse,
    ip_v6_true: okTrue,
    ip_v6_false: okFalse,
    ip_bad_len: errHas("4 or 16 bytes"),
    ipv4_bad_short: errHas("four octets"),
    ipv4_bad_leading_zero: errHas("leading zero"),
    ipv4_bad_range: errHas("out of range"),
    san_malformed_nonascii: errHas("non-ASCII dNSName"),
    san_malformed_iplen: errHas("4 or 16 bytes"),
    san_unsupported_uri: errHas("unsupported GeneralName"),
    san_empty: errHas("empty subjectAltName"),
    san_trailing: errHas("trailing bytes after subjectAltName"),

    rsa_sha384_direct: okTrue,
    rsa_sha512_direct: okTrue,
  });

  for (const [k, v] of Object.entries(expected)) {
    check(native.get(k), v, `native ${k}`);
  }
  console.log(`x509 test native: ${native.size} outputs`);

  const wasmBytes = buildWasm("x509_vectors.vel", src);
  const wasmLines = [];
  const wasmStart = Date.now();
  runWasmBytes(wasmBytes, (_kind, text) => wasmLines.push(text));
  const wasmMs = Date.now() - wasmStart;
  const wasm = parsePairs(wasmLines.join("\n"));
  for (const [k, v] of Object.entries(expected)) {
    check(wasm.get(k), v, `wasm ${k}`);
  }
  console.log(`x509 test wasm: ${wasm.size} outputs in ${wasmMs} ms`);

  // One short timing line for the v0.39 report.
  const timingSrc = `import std::x509 as x
import std::crypto as c
import std::time as time

fn hx(text: String) -> List<Int> {
    return c::hex_decode(text).unwrap()
}

fn main() {
    let leaf = x::parse_der_certificate_hex("${derHex("leaf")}").unwrap()
    let inter = x::parse_der_certificate_hex("${derHex("intermediate")}").unwrap()
    let store = x::load_trust_store_pem(${vstr(rootPem)}).unwrap()
    var t = time::now_ms()
    let parsed = x::parse_der_certificate_hex("${derHex("leaf")}")
    let parsed_ok = len(parsed.unwrap().dns_names)
    print("parse=" + from_int(time::now_ms() - t) + "ms:" + from_int(parsed_ok))
    t = time::now_ms()
    let chain = x::verify_certificate_chain([leaf, inter], store, ${TEST_TIME}, 0).unwrap()
    print("chain=" + from_int(time::now_ms() - t) + "ms:" + from_int(len(chain)))
}
`;
  const timeExe = path.join(dir, process.platform === "win32" ? "x509_time.exe" : "x509_time");
  buildNative("x509_timing.vel", timingSrc, timeExe);
  const tr = spawnSync(timeExe, [], { encoding: "utf8", timeout: 120000 });
  console.log(`timing native: ${tr.stdout.trim().split("\n").join(" ")}`);
  const timeWasm = buildWasm("x509_timing.vel", timingSrc);
  const twLines = [];
  runWasmBytes(timeWasm, (_kind, text) => twLines.push(text));
  console.log(`timing wasm: ${twLines.join(" ").trim()}`);
} finally {
  rmSync(dir, { recursive: true, force: true });
}

if (failures.length > 0) {
  console.error(`x509 tests failed: ${failures.length} of ${checks} checks`);
  for (const f of failures.slice(0, 40)) console.error("  - " + f);
  process.exit(1);
}
if (checks !== EXPECTED_SUITE_CHECKS["x509"]) { console.error(`x509: check count ${checks} does not match scripts/doc_counts.mjs=${EXPECTED_SUITE_CHECKS["x509"]}`); process.exit(1); }
console.log(`x509 tests passed: ${checks} checks (strict DER, X.509 parse, RSA SHA-256/384/512, ECDSA P-256, Ed25519, hostname/IP matching, validity/skew, chain/trust store, real roots and all negative cases; native and Wasm)`);
