#!/usr/bin/env node
// Argon2id v1.3 (RFC 9106) tests (v0.49).
//   1. RFC 9106 vectors for Argon2id/argon2i/argon2d with secret and associated
//      data, and reference implementation known answers for password/somesalt.
//   2. PHC string format, parse, verify, wrong password, malformed records,
//      needs_rehash rules, argon2i/d verification.
//   3. std/auth default is Argon2id at m=64 MiB, t=3, p=1; PBKDF2 records still
//      verify and ask for a rehash.
//   4. Wasm build fails with E0401 (native-only KDF).
// Run from the repository root: npm --prefix compiler run test:argon2

import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync, existsSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";
import assert from "node:assert/strict";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const cli = path.join(root, "compiler", "src", "cli.ts");

let checks = 0;
function check(cond, label) {
  checks++;
  assert.ok(cond, label);
}

function parseProbe(text) {
  const out = {};
  for (const line of text.split(/\r?\n/)) {
    const i = line.indexOf("=");
    if (i > 0) out[line.slice(0, i)] = line.slice(i + 1);
  }
  return out;
}

const PROBE = `import std::argon2 as a
import std::auth as auth
import std::crypto as c
import std::time as t

fn fb(b: Bool) -> String {
    if b {
        return "true"
    }
    return "false"
}

fn line(k: String, v: String) {
    print(k + "=" + v)
}

fn fill(v: Int, n: Int) -> List<Int> {
    var out: List<Int> = []
    var i = 0
    while i < n {
        push(out, v)
        i = i + 1
    }
    return out
}

fn raw_hex(pw: List<Int>, salt: List<Int>, secret: List<Int>, ad: List<Int>, m: Int, it: Int, p: Int, tl: Int, v: Int) -> String {
    let r = a::hash_raw(pw, salt, secret, ad, m, it, p, tl, v)
    return match r { Result::Ok(x) => c::hex_encode(x), Result::Err(e) => "ERR:" + e }
}

fn ok_text(r: Result<String, String>) -> String {
    return match r { Result::Ok(v) => v, Result::Err(e) => "ERR:" + e }
}

fn vok(r: Result<a::Argon2Verify, String>) -> String {
    return match r {
        Result::Ok(v) => fb(v.ok),
        Result::Err(_) => "ERR",
    }
}

fn vrehash(r: Result<a::Argon2Verify, String>) -> String {
    return match r {
        Result::Ok(v) => fb(v.needs_rehash),
        Result::Err(_) => "ERR",
    }
}

fn verr(r: Result<a::Argon2Verify, String>) -> String {
    return match r {
        Result::Ok(_) => "OK",
        Result::Err(e) => e,
    }
}

fn avok(r: Result<auth::VerifyResult, String>) -> String {
    return match r {
        Result::Ok(v) => fb(v.ok),
        Result::Err(_) => "ERR",
    }
}

fn avrehash(r: Result<auth::VerifyResult, String>) -> String {
    return match r {
        Result::Ok(v) => fb(v.needs_rehash),
        Result::Err(_) => "ERR",
    }
}

fn parsed_variant(r: Result<a::ParsedArgon2, String>) -> String {
    return match r {
        Result::Ok(v) => from_int(v.variant),
        Result::Err(e) => "ERR:" + e,
    }
}

fn parsed_fields(r: Result<a::ParsedArgon2, String>) -> String {
    return match r {
        Result::Ok(v) => from_int(v.memory_kib) + ":" + from_int(v.iterations) + ":" + from_int(v.parallelism) + ":" + from_int(len(v.salt)) + ":" + from_int(len(v.tag)),
        Result::Err(e) => "ERR:" + e,
    }
}

fn main() {
    let p32 = fill(1, 32)
    let s16 = fill(2, 16)
    let sec = fill(3, 8)
    let ad = fill(4, 12)
    line("rfc_id", raw_hex(p32, s16, sec, ad, 32, 3, 4, 32, 2))
    line("rfc_i", raw_hex(p32, s16, sec, ad, 32, 3, 4, 32, 1))
    line("rfc_d", raw_hex(p32, s16, sec, ad, 32, 3, 4, 32, 0))

    let pw = c::bytes_from_string("password")
    let somesalt = c::bytes_from_string("somesalt")
    line("ref_m65536_t3", raw_hex(pw, somesalt, [], [], 65536, 3, 1, 32, 2))
    line("ref_m65536_t2", raw_hex(pw, somesalt, [], [], 65536, 2, 1, 32, 2))
    line("ref_m32768_p4", raw_hex(pw, somesalt, [], [], 32768, 3, 4, 32, 2))
    line("ref_m32768_i", raw_hex(pw, somesalt, [], [], 32768, 3, 1, 32, 1))
    line("ref_m32768_d", raw_hex(pw, somesalt, [], [], 32768, 3, 1, 32, 0))
    line("ref_short16", raw_hex(pw, somesalt, [], [], 65536, 3, 1, 16, 2))

    let enc = ok_text(a::hash_password_params("password", somesalt, 65536, 3, 1, 2))
    line("phc_ref", enc)
    line("phc_variant", parsed_variant(a::parse_phc(enc)))
    line("phc_fields", parsed_fields(a::parse_phc(enc)))
    line("phc_good", vok(a::verify_password("password", enc)))
    line("phc_good_rehash", vrehash(a::verify_password("password", enc)))
    line("phc_wrong", vok(a::verify_password("wrong", enc)))
    line("phc_wrong_rehash", vrehash(a::verify_password("wrong", enc)))

    let weak_m = ok_text(a::hash_password_params("password", somesalt, 32768, 3, 1, 2))
    line("weak_m_ok", vok(a::verify_password("password", weak_m)))
    line("weak_m_rehash", vrehash(a::verify_password("password", weak_m)))
    let weak_t = ok_text(a::hash_password_params("password", somesalt, 65536, 2, 1, 2))
    line("weak_t_rehash", vrehash(a::verify_password("password", weak_t)))
    let weak_p = ok_text(a::hash_password_params("password", somesalt, 65536, 3, 2, 2))
    line("weak_p_rehash", vrehash(a::verify_password("password", weak_p)))

    let enc_i = ok_text(a::hash_password_params("password", somesalt, 65536, 3, 1, 1))
    line("phc_i", enc_i)
    line("phc_i_ok", vok(a::verify_password("password", enc_i)))
    line("phc_i_rehash", vrehash(a::verify_password("password", enc_i)))
    let enc_d = ok_text(a::hash_password_params("password", somesalt, 65536, 3, 1, 0))
    line("phc_d", enc_d)
    line("phc_d_ok", vok(a::verify_password("password", enc_d)))
    line("phc_d_rehash", vrehash(a::verify_password("password", enc_d)))

    line("bad_version", verr(a::verify_password("password", replace(enc, "v=19", "v=16"))))
    line("bad_variant", verr(a::verify_password("password", replace(enc, "argon2id", "argon2x"))))
    line("bad_params", verr(a::verify_password("password", replace(enc, ",t=3,", ",t=abc,"))))
    line("bad_fields", verr(a::verify_password("password", "$argon2id$v=19$m=65536,t=3,p=1$AAAA")))
    line("bad_b64", verr(a::verify_password("password", "$argon2id$v=19$m=65536,t=3,p=1$c29t!XNhbHQ$iYeJyLQoNCIP")))
    line("bad_salt_short", verr(a::verify_password("password", "$argon2id$v=19$m=65536,t=3,p=1$AAAA$iYeJyLQoNCIP")))
    line("bad_native_m", ok_text(a::hash_password_params("password", somesalt, 1, 3, 1, 2)))
    line("bad_native_t", ok_text(a::hash_password_params("password", somesalt, 65536, 0, 1, 2)))
    line("bad_native_p", ok_text(a::hash_password_params("password", somesalt, 65536, 3, 33, 2)))

    line("default_m", from_int(a::default_memory_kib()))
    line("default_t", from_int(a::default_iterations()))
    line("default_p", from_int(a::default_parallelism()))
    line("default_tag", from_int(a::default_tag_len()))
    line("default_salt", from_int(a::default_salt_len()))
    let start = t::now_ms
    let h1 = ok_text(a::hash_password("correct horse battery staple"))
    let ms1 = t::now_ms - start
    let h2 = ok_text(a::hash_password("correct horse battery staple"))
    let h3 = ok_text(a::hash_password("correct horse battery staple"))
    let total = t::now_ms - start
    line("default_ms1", from_int(ms1))
    line("default_ms_avg", from_int(total / 3))
    line("default_hash", h1)
    line("default_prefix", fb(starts_with(h1, "$argon2id$v=19$m=65536,t=3,p=1$")))
    line("default_parts", from_int(len(split(h1, "$"))))
    line("default_salt_len", from_int(len(split(h1, "$")[4])))
    line("default_hash_len", from_int(len(split(h1, "$")[5])))
    line("default_salted", fb(h1 != h2 && h2 != h3))
    line("default_ok", vok(a::verify_password("correct horse battery staple", h1)))
    line("default_ok_rehash", vrehash(a::verify_password("correct horse battery staple", h1)))
    line("default_wrong", vok(a::verify_password("wrong", h1)))

    let auth_hash = ok_text(auth::hash_password("auth-default-pass"))
    line("auth_prefix", fb(starts_with(auth_hash, "$argon2id$v=19$m=65536,t=3,p=1$")))
    line("auth_ok", avok(auth::verify_password("auth-default-pass", auth_hash)))
    let pb_old = ok_text(auth::hash_password_with("legacy-pass", 1000))
    line("pbkdf2_old_prefix", slice(pb_old, 0, 14))
    let pb_old_v = auth::verify_password("legacy-pass", pb_old)
    line("pbkdf2_old_ok", avok(pb_old_v))
    line("pbkdf2_old_rehash", avrehash(pb_old_v))
    let pb_cur = ok_text(auth::hash_password_with("legacy-pass", 210000))
    let pb_cur_v = auth::verify_password("legacy-pass", pb_cur)
    line("pbkdf2_cur_ok", avok(pb_cur_v))
    line("pbkdf2_cur_rehash", avrehash(pb_cur_v))
    line("pbkdf2_wrong", avok(auth::verify_password("wrong", pb_cur)))
    line("pbkdf2_wrong_rehash", avrehash(auth::verify_password("wrong", pb_cur)))
}
`;

const dir = mkdtempSync(path.join(tmpdir(), "velith-argon2-"));
try {
  const probeVel = path.join(dir, "argon2_probe.vel");
  const probeExe = path.join(dir, "argon2_probe");
  writeFileSync(probeVel, PROBE, "utf8");
  const build = spawnSync(process.execPath, [cli, "build", probeVel, "-o", probeExe], { cwd: root, encoding: "utf8" });
  check(build.status === 0 && existsSync(probeExe), "Argon2 probe compiles: " + (build.stderr || ""));
  const run = spawnSync(probeExe, [], { cwd: root, encoding: "utf8", timeout: 180000 });
  check(run.status === 0, "Argon2 probe runs: " + (run.stderr || ""));
  const p = parseProbe(run.stdout);

  // RFC 9106 section 5 vectors (m=32 KiB, t=3, p=4, with secret and ad).
  check(p.rfc_id === "0d640df58d78766c08c037a34a8b53c9d01ef0452d75b65eb52520e96b01e659", "RFC 9106 Argon2id vector");
  check(p.rfc_i === "c814d9d1dc7f37aa13f0d77f2494bda1c8de6b016dd388d29952a4c4672b6ce8", "RFC 9106 Argon2i vector");
  check(p.rfc_d === "512b391b6f1162975371d30919734294f868e3be3984f3c1a13a4db9fabe4acb", "RFC 9106 Argon2d vector");

  // Reference implementation (argon2-cffi 25.1.0, v1.3) known answers.
  check(p.ref_m65536_t3 === "9e8789c8b42834220afc00085ac73acc308651216994abbfddd69b2592032efd", "reference Argon2id m=65536 t=3 p=1");
  check(p.ref_m65536_t2 === "09316115d5cf24ed5a15a31a3ba326e5cf32edc24702987c02b6566f61913cf7", "reference Argon2id m=65536 t=2 p=1");
  check(p.ref_m32768_p4 === "edd030c27b58bbf243bcf2ed22d0856c4f62ae1fab612655af6fe8293c012ea9", "reference Argon2id m=32768 t=3 p=4");
  check(p.ref_m32768_i === "e521ce009bf8ffb65c17a8235e89bfb163bfc9dba26ac85677d1675a84882fa6", "reference Argon2i m=32768 t=3 p=1");
  check(p.ref_m32768_d === "2622f83e4113fa7c1e2448f0f0842289a484944ccaad91ac28084fe29cdc0374", "reference Argon2d m=32768 t=3 p=1");
  check(p.ref_short16 === "8eb72ccd4baa0a01be9a7fcda6ab0017", "reference Argon2id 16-byte tag");

  // PHC format and verification.
  check(/^\$argon2id\$v=19\$m=65536,t=3,p=1\$c29tZXNhbHQ\$/.test(p.phc_ref), "PHC string has argon2id v=19 parameters and base64 salt: " + p.phc_ref);
  check(p.phc_variant === "2" && p.phc_fields === "65536:3:1:8:32", "parse_phc returns variant, parameters, salt and tag sizes");
  check(p.phc_good === "true" && p.phc_good_rehash === "false", "correct password verifies at default cost with no rehash");
  check(p.phc_wrong === "false" && p.phc_wrong_rehash === "false", "wrong password fails and never asks for rehash");
  check(p.weak_m_ok === "true" && p.weak_m_rehash === "true" && p.weak_t_rehash === "true" && p.weak_p_rehash === "true", "weaker Argon2 parameters verify and ask for rehash");
  check(p.phc_i.startsWith("$argon2i$v=19$") || p.phc_i.startsWith("$argon2id$v=19$"), "argon2i PHC encoded");
  check(p.phc_i.startsWith("$argon2i$v=19$") && p.phc_i_ok === "true" && p.phc_i_rehash === "true", "argon2i record verifies and rehashes to argon2id");
  check(p.phc_d.startsWith("$argon2d$v=19$") && p.phc_d_ok === "true" && p.phc_d_rehash === "true", "argon2d record verifies and rehashes to argon2id");
  check(/unsupported version/.test(p.bad_version) && /unknown password algorithm/.test(p.bad_variant) && /bad integer/.test(p.bad_params) && /unknown password format/.test(p.bad_fields) && /invalid base64/.test(p.bad_b64) && /salt length/.test(p.bad_salt_short), "malformed PHC records are rejected with clear errors: " + JSON.stringify({bad_version:p.bad_version,bad_variant:p.bad_variant,bad_params:p.bad_params,bad_fields:p.bad_fields,bad_b64:p.bad_b64,bad_salt_short:p.bad_salt_short}));
  check(/ERR:/.test(p.bad_native_m) && /ERR:/.test(p.bad_native_t) && /ERR:/.test(p.bad_native_p), "native Argon2 rejects out-of-range memory, iterations and parallelism");

  // Defaults and timing.
  check(p.default_m === "65536" && p.default_t === "3" && p.default_p === "1" && p.default_tag === "32" && p.default_salt === "16", "default cost is m=65536 KiB, t=3, p=1, 32-byte tag, 16-byte salt");
  check(p.default_prefix === "true" && p.default_parts === "6" && p.default_salt_len === "22" && p.default_hash_len === "43", "default record is a PHC string with unpadded base64 salt and hash");
  check(p.default_salted === "true", "two hashes of the same password use different random salts");
  check(p.default_ok === "true" && p.default_ok_rehash === "false" && p.default_wrong === "false", "default Argon2id record verifies correctly");
  const ms = Number(p.default_ms_avg);
  check(ms > 0 && ms < 10000, `default Argon2id hash time is sane (${ms} ms)`);

  // std/auth migration.
  check(p.auth_prefix === "true" && p.auth_ok === "true", "std/auth hash_password defaults to Argon2id");
  check(p.pbkdf2_old_prefix === "pbkdf2-sha256$" && p.pbkdf2_old_ok === "true" && p.pbkdf2_old_rehash === "true", "PBKDF2 1000 record still verifies and asks for rehash");
  check(p.pbkdf2_cur_ok === "true" && p.pbkdf2_cur_rehash === "true", "PBKDF2 210000 record still verifies and asks for rehash to Argon2id");
  check(p.pbkdf2_wrong === "false" && p.pbkdf2_wrong_rehash === "false", "wrong PBKDF2 password fails without rehash request");

  // Wasm is native-only.
  const wasmVel = path.join(dir, "argon2_wasm.vel");
  const wasmOut = path.join(dir, "argon2_wasm.wasm");
  writeFileSync(
    wasmVel,
    'import std::argon2 as a\nfn main() {\n    let r = a::hash_password_params("pw", [1, 2, 3, 4, 5, 6, 7, 8], 32, 1, 1, 2)\n    print(match r { Result::Ok(v) => v, Result::Err(e) => e })\n}\n',
    "utf8",
  );
  const wasmBuild = spawnSync(process.execPath, [cli, "build", "--target", "wasm", wasmVel, "-o", wasmOut], { cwd: root, encoding: "utf8" });
  const wasmText = (wasmBuild.stderr || "") + (wasmBuild.stdout || "");
  check(wasmBuild.status !== 0 && /E0401/.test(wasmText), "Wasm build of Argon2 fails with E0401: " + wasmText.slice(0, 300));
  check(/argon2_native/.test(wasmText) && /works only in native builds/.test(wasmText), "Wasm E0401 names argon2_native and says native only");

  console.log(
    `argon2: ${checks} checks; default m=65536 KiB t=3 p=1 runs in ${ms} ms/hash (3 hashes averaged); RFC 9106 and reference known answers match`,
  );
} finally {
  rmSync(dir, { recursive: true, force: true });
}
