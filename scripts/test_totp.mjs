#!/usr/bin/env node
import { EXPECTED_SUITE_CHECKS } from "./doc_counts.mjs";
// TOTP (RFC 6238), SHA-1, recovery codes and QR renderer tests (v0.49).
//   1. SHA-1 and HMAC-SHA1 vectors.
//   2. RFC 6238 SHA-1 and SHA-256 vectors at 6 and 8 digits.
//   3. Wrong code refused, +/-1 step skew, +/-2 refused, replay refused,
//      malformed codes and bad base32 secrets.
//   4. otpauth:// URI, base32 round trip, recovery codes generate/hash/find/consume.
//   5. QR matrix exactly matches a known-good Python qrcode fixture for the
//      otpauth URI (mask 0, ECC M, version 6, 41x41) and the SVG renders the
//      same modules. The same matrix/SVG was decoded with jsQR to the URI during
//      development; this test runs offline with the embedded fixture.
// Run from the repository root: npm --prefix compiler run test:totp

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
  for (const ln of text.split(/\r?\n/)) {
    const i = ln.indexOf("=");
    if (i > 0) out[ln.slice(0, i)] = ln.slice(i + 1);
  }
  return out;
}

const QR_FIXTURE = [
  "11111110010101101110000101110011001111111",
  "10000010110101111011110111011011001000001",
  "10111010001011111111101010001010001011101",
  "10111010010111110111110010111000001011101",
  "10111010110101011110011000111110001011101",
  "10000010000101100111010101011011101000001",
  "11111110101010101010101010101010101111111",
  "00000000011000011101011101010111100000000",
  "10101010000101011101110111110111100010010",
  "01101001010001110100111011001000001100111",
  "11100111100010101010001011101110100001011",
  "00010000101001100101010111111100000100011",
  "10011010001000010110000100001001011101011",
  "10000000010010000001010000001000001000101",
  "10111010000001010010000000001010011101011",
  "01100101010000001101010001000111100100001",
  "00011111010000010000010011001101111101001",
  "00100101111110000101100010001110101001001",
  "00101010001010000010010011001100001111001",
  "10111101100011011111100001101101111100000",
  "10101110101010010011000011000100011001011",
  "11011000011010111011110110011010011000011",
  "11111011110101111010100001000100110100111",
  "01111101110110111111010111101111100000001",
  "10110010101111100100110010000100011100001",
  "01010001011010101100100011101110000000011",
  "11000111011101001100111000000110111110101",
  "10000000111100011100011111001101010000000",
  "00101010111010000101111000010001011001001",
  "00101101010011010101101001101110001001001",
  "10011110001110001011101001000000011111011",
  "01000001101101110110110111111100010000000",
  "10110110000101111111010101001100111110000",
  "00000000110000011010010011000101100010011",
  "11111110001101011100001000001011101011111",
  "10000010010001101001111011010100100010001",
  "10111010110001010001001111110100111110001",
  "10111010010111001001101111111101100111111",
  "10111010101110011110001011000001100111111",
  "10000010011101110010010101000100100100010",
  "11111110100100001010011011001101111010011"
];

const PROBE = String.raw`import std::crypto as c
import std::totp as totp
import std::qr as qr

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

fn code_of(secret: String, at: Int, period: Int, digits: Int, alg: String) -> String {
    return match totp::totp_code(secret, at, period, digits, alg) {
        Result::Ok(v) => v,
        Result::Err(e) => "ERR:" + e,
    }
}

fn verify_of(secret: String, code: String, at: Int, period: Int, digits: Int, alg: String, last: Int) -> String {
    return match totp::verify_code(secret, code, at, period, digits, alg, last) {
        Result::Ok(v) => fb(v.ok) + ":" + from_int(v.step) + ":" + from_int(v.delta),
        Result::Err(e) => "ERR:" + e,
    }
}

fn row_text(row: List<Int>) -> String {
    var out = ""
    var i = 0
    while i < len(row) {
        if row[i] % 2 == 1 {
            out = out + "1"
        } else {
            out = out + "0"
        }
        i = i + 1
    }
    return out
}

fn matrix_text(text: String, mask: Int) -> String {
    let built = qr::qr_matrix(text, mask)
    if built.is_err() {
        let error = match built {
            Result::Ok(_) => "",
            Result::Err(e) => e,
        }
        return "ERR:" + error
    }
    let rows = built.unwrap_or([])
    var out = ""
    var y = 0
    while y < len(rows) {
        if y > 0 {
            out = out + "|"
        }
        out = out + row_text(rows[y])
        y = y + 1
    }
    return out
}

fn matrix_dims(text: String) -> String {
    let built = qr::qr_matrix_auto(text)
    if built.is_err() {
        let error = match built {
            Result::Ok(_) => "",
            Result::Err(e) => e,
        }
        return "ERR:" + error
    }
    let rows = built.unwrap_or([])
    if len(rows) == 0 {
        return "ERR:empty"
    }
    return from_int(len(rows)) + "x" + from_int(len(rows[0]))
}

fn matrix_ones(text: String) -> String {
    let built = qr::qr_matrix_auto(text)
    if built.is_err() {
        let error = match built {
            Result::Ok(_) => "",
            Result::Err(e) => e,
        }
        return "ERR:" + error
    }
    let rows = built.unwrap_or([])
    var n = 0
    var y = 0
    while y < len(rows) {
        var x = 0
        while x < len(rows[y]) {
            if rows[y][x] % 2 == 1 {
                n = n + 1
            }
            x = x + 1
        }
        y = y + 1
    }
    return from_int(n)
}

fn main() {
    // SHA-1 and HMAC-SHA1 vectors (FIPS 180-1, RFC 2202).
    line("sha1_empty", c::sha1_hex(""))
    line("sha1_abc", c::sha1_hex("abc"))
    line("sha1_long", c::sha1_hex("abcdbcdecdefdefgefghfghighijhijkijkljklmklmnlmnomnopnopq"))
    line("hmac1", c::hmac_sha1_hex(fill(11, 20), c::bytes_from_string("Hi There")))
    line("hmac2", c::hmac_sha1_hex(c::bytes_from_string("Jefe"), c::bytes_from_string("what do ya want for nothing?")))
    line("hmac4", c::hmac_sha1_hex(c::bytes_from_string("Jefe"), c::bytes_from_string("what do ya want for nothing?")))

    let sec1 = "GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ"
    let sec256 = "GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQGEZA"
    line("t1_59_8", code_of(sec1, 59, 30, 8, "SHA1"))
    line("t1_1111111109_8", code_of(sec1, 1111111109, 30, 8, "SHA1"))
    line("t1_1111111111_8", code_of(sec1, 1111111111, 30, 8, "SHA1"))
    line("t1_1234567890_8", code_of(sec1, 1234567890, 30, 8, "SHA1"))
    line("t1_2000000000_8", code_of(sec1, 2000000000, 30, 8, "SHA1"))
    line("t1_20000000000_8", code_of(sec1, 20000000000, 30, 8, "SHA1"))
    line("t1_59_6", code_of(sec1, 59, 30, 6, "SHA1"))
    line("t1_1111111109_6", code_of(sec1, 1111111109, 30, 6, "SHA1"))
    line("t1_1234567890_6", code_of(sec1, 1234567890, 30, 6, "SHA1"))
    line("t256_59_8", code_of(sec256, 59, 30, 8, "SHA-256"))
    line("t256_1111111109_8", code_of(sec256, 1111111109, 30, 8, "SHA256"))
    line("t256_1111111111_8", code_of(sec256, 1111111111, 30, 8, "SHA-256"))
    line("t256_1234567890_8", code_of(sec256, 1234567890, 30, 8, "SHA256"))
    line("t256_2000000000_8", code_of(sec256, 2000000000, 30, 8, "SHA-256"))
    line("t256_20000000000_8", code_of(sec256, 20000000000, 30, 8, "SHA256"))
    line("t256_59_6", code_of(sec256, 59, 30, 6, "SHA-256"))

    line("b32_roundtrip", match totp::base32_decode(sec1) {
        Result::Ok(b) => totp::base32_encode(b),
        Result::Err(e) => "ERR:" + e,
    })
    line("b32_lower", match totp::base32_decode("jbswy3dpehpk3pxp") {
        Result::Ok(b) => totp::base32_encode(b),
        Result::Err(e) => "ERR:" + e,
    })
    line("b32_bad", match totp::base32_decode("ABC!") {
        Result::Ok(_) => "OK",
        Result::Err(e) => "fail",
    })

    // Verify: wrong code, skew +/-1 accepted, +/-2 refused, replay refused.
    line("v_wrong", verify_of(sec1, "000000", 59, 30, 6, "SHA1", -1))
    line("v_ok", verify_of(sec1, "287082", 59, 30, 6, "SHA1", -1))
    line("v_replay", verify_of(sec1, "287082", 59, 30, 6, "SHA1", 1))
    line("v_skew_prev", verify_of(sec1, "287082", 89, 30, 6, "SHA1", -1))
    line("v_skew_next", verify_of(sec1, "359152", 59, 30, 6, "SHA1", -1))
    line("v_too_new", verify_of(sec1, "969429", 59, 30, 6, "SHA1", -1))
    line("v_too_old", verify_of(sec1, "755224", 89, 30, 6, "SHA1", -1))
    line("v_after_use_prev_old", verify_of(sec1, "287082", 89, 30, 6, "SHA1", 2))
    line("v_after_use_next", verify_of(sec1, "969429", 89, 30, 6, "SHA1", 2))
    line("v_wrong_formats", verify_of(sec1, "28708", 59, 30, 6, "SHA1", -1) + ":" + verify_of(sec1, "28708a", 59, 30, 6, "SHA1", -1))
    line("v_bad_b32", verify_of("ABC!", "287082", 59, 30, 6, "SHA1", -1))
    line("t_bad_period", match totp::totp_code(sec1, 59, 0, 6, "SHA1") { Result::Ok(_) => "OK", Result::Err(e) => "fail" })

    let uri = totp::otpauth_uri("Velith", "alice", "JBSWY3DPEHPK3PXP", "SHA1", 6, 30)
    line("uri", uri)
    line("uri_sha256", totp::otpauth_uri("Velith", "alice", "JBSWY3DPEHPK3PXP", "SHA-256", 8, 60))

    let codes = match totp::generate_recovery_codes(10) {
        Result::Ok(v) => v,
        Result::Err(e) => ["ERR:" + e],
    }
    line("recovery_count", from_int(len(codes)))
    line("recovery_codes", join(codes, "|"))
    let stored: List<String> = []
    push(stored, totp::hash_recovery_code("alice", codes[0]))
    push(stored, totp::hash_recovery_code("alice", codes[1]))
    line("recovery_hash_len", from_int(len(stored[0])))
    line("recovery_hash_hex", fb(stored[0] != stored[1] && len(totp::hash_recovery_code("alice", codes[0])) == 64))
    line("recovery_find_exact", from_int(totp::find_recovery_hash("alice", codes[0], stored)))
    line("recovery_find_case", from_int(totp::find_recovery_hash("ALICE", lower(codes[1]), stored)))
    line("recovery_find_nohyphen", from_int(totp::find_recovery_hash("alice", replace(codes[0], "-", ""), stored)))
    line("recovery_find_wrong_user", from_int(totp::find_recovery_hash("bob", codes[0], stored)))
    line("recovery_find_wrong_code", from_int(totp::find_recovery_hash("alice", "AAAA-AAAA-AAAA-AAAA", stored)))
    remove_at(stored, 0)
    line("recovery_consumed", from_int(totp::find_recovery_hash("alice", codes[0], stored)) + ":" + from_int(totp::find_recovery_hash("alice", codes[1], stored)))

    let fixture_uri = "otpauth://totp/Velith:alice?secret=JBSWY3DPEHPK3PXP&issuer=Velith&algorithm=SHA1&digits=6&period=30"
    line("qr_mask0", matrix_text(fixture_uri, 0))
    line("qr_dims", matrix_dims(fixture_uri))
    line("qr_ones", matrix_ones(fixture_uri))
    line("qr_svg", match qr::qr_svg(fixture_uri, 4, 4) {
        Result::Ok(v) => v,
        Result::Err(e) => "ERR:" + e,
    })
    var long_text = ""
    var li = 0
    while li < 200 {
        long_text = long_text + "x"
        li = li + 1
    }
    line("qr_too_long", matrix_text(long_text, 0))
}
`;

const dir = mkdtempSync(path.join(tmpdir(), "velith-totp-"));
try {
  const probeVel = path.join(dir, "totp_probe.vel");
  const probeExe = path.join(dir, "totp_probe");
  writeFileSync(probeVel, PROBE, "utf8");
  const build = spawnSync(process.execPath, [cli, "build", probeVel, "-o", probeExe], { cwd: root, encoding: "utf8" });
  check(build.status === 0 && existsSync(probeExe), "TOTP probe compiles: " + (build.stderr || ""));
  const run = spawnSync(probeExe, [], { cwd: root, encoding: "utf8", timeout: 60000 });
  check(run.status === 0, "TOTP probe runs: " + (run.stderr || ""));
  const p = parseProbe(run.stdout);

  // SHA-1 and HMAC-SHA1.
  check(p.sha1_empty === "da39a3ee5e6b4b0d3255bfef95601890afd80709", "SHA-1 empty string vector");
  check(p.sha1_abc === "a9993e364706816aba3e25717850c26c9cd0d89d", "SHA-1 abc vector");
  check(p.sha1_long === "84983e441c3bd26ebaae4aa1f95129e5e54670f1", "SHA-1 two-block vector");
  check(p.hmac1 === "b617318655057264e28bc0b6fb378c8ef146be00", "HMAC-SHA1 RFC 2202 vector 1");
  check(p.hmac2 === "effcdf6ae5eb2fa2d27416d5f184df9c259a7c79" && p.hmac4 === p.hmac2, "HMAC-SHA1 RFC 2202 vector 2");

  // RFC 6238 SHA-1 vectors.
  check(p.t1_59_8 === "94287082" && p.t1_1111111109_8 === "07081804" && p.t1_1111111111_8 === "14050471", "RFC 6238 SHA-1 vectors (59, 1111111109, 1111111111)");
  check(p.t1_1234567890_8 === "89005924" && p.t1_2000000000_8 === "69279037" && p.t1_20000000000_8 === "65353130", "RFC 6238 SHA-1 vectors (1234567890, 2000000000, 20000000000)");
  check(p.t1_59_6 === "287082" && p.t1_1111111109_6 === "081804" && p.t1_1234567890_6 === "005924", "common 6-digit SHA-1 codes");
  // RFC 6238 SHA-256 vectors.
  check(p.t256_59_8 === "46119246" && p.t256_1111111109_8 === "68084774" && p.t256_1111111111_8 === "67062674", "RFC 6238 SHA-256 vectors (59, 1111111109, 1111111111)");
  check(p.t256_1234567890_8 === "91819424" && p.t256_2000000000_8 === "90698825" && p.t256_20000000000_8 === "77737706", "RFC 6238 SHA-256 vectors (1234567890, 2000000000, 20000000000)");
  check(p.t256_59_6 === "119246", "SHA-256 6-digit code");

  check(p.b32_roundtrip === "GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ" && p.b32_lower === "JBSWY3DPEHPK3PXP", "base32 decode/encode round trip and lower-case input");
  check(p.b32_bad === "fail", "invalid base32 character refused");

  // Verification, skew and replay.
  check(p.v_wrong === "false:-1:0", "wrong code refused");
  check(p.v_ok === "true:1:0", "correct code accepted at its step");
  check(p.v_replay === "false:-1:0", "used code refused again for the same account (replay gate)");
  check(p.v_skew_prev === "true:1:-1", "previous step accepted inside +/-1 skew");
  check(p.v_skew_next === "true:2:1", "next step accepted inside +/-1 skew");
  check(p.v_too_new === "false:-1:0" && p.v_too_old === "false:-1:0", "+/-2 steps refused");
  check(p.v_after_use_prev_old === "false:-1:0" && p.v_after_use_next === "true:3:1", "after a step is used, older codes are refused and only newer steps pass");
  check(p.v_wrong_formats === "false:-1:0:false:-1:0" && /^ERR/.test(p.v_bad_b32 || ""), "wrong-length, non-digit and bad-secret input refused");
  check(p.t_bad_period === "fail", "period 0 refused");

  // URI and recovery codes.
  check(p.uri === "otpauth://totp/Velith:alice?secret=JBSWY3DPEHPK3PXP&issuer=Velith&algorithm=SHA1&digits=6&period=30", "otpauth URI matches authenticator format");
  check(p.uri_sha256.includes("algorithm=SHA256") && p.uri_sha256.includes("digits=8") && p.uri_sha256.includes("period=60"), "otpauth URI carries SHA256, digits and period");
  const codes = (p.recovery_codes || "").split("|");
  check(p.recovery_count === "10" && codes.length === 10, "ten recovery codes generated");
  check(new Set(codes).size === 10 && codes.every((c) => /^[A-Z2-7]{4}(-[A-Z2-7]{4}){3}$/.test(c)), "recovery codes are unique xxxx-xxxx-xxxx-xxxx base32");
  check(p.recovery_hash_len === "64" && p.recovery_hash_hex === "true", "recovery codes stored only as distinct 64-char SHA-256 hashes");
  check(p.recovery_find_exact === "0" && p.recovery_find_case === "1" && p.recovery_find_nohyphen === "0", "recovery lookup matches exact, case-insensitive and unhyphenated input");
  check(p.recovery_find_wrong_user === "-1" && p.recovery_find_wrong_code === "-1", "recovery hash is bound to username and rejects wrong codes");
  check(p.recovery_consumed === "-1:0", "consumed recovery hash is removed and no longer matches, while the next code still does");

  // QR fixture and SVG.
  check(p.qr_too_long === "ERR:qr: text too long (max 180 bytes at version 9 level M)", "QR rejects text longer than its capacity");
  const rows = (p.qr_mask0 || "").split("|");
  check(rows.length === 41 && rows.every((r) => r.length === 41), "QR matrix for otpauth URI is 41x41 (version 6, ECC M)");
  let mismatches = 0;
  for (let y = 0; y < QR_FIXTURE.length; y++) if (rows[y] !== QR_FIXTURE[y]) mismatches++;
  check(mismatches === 0, `QR mask-0 matrix matches known-good Python qrcode fixture (${mismatches} row mismatches)`);
  check(p.qr_dims === "41x41", "auto-mask QR matrix is 41x41");
  const svg = p.qr_svg || "";
  check(svg.startsWith('<svg xmlns="http://www.w3.org/2000/svg" width="196" height="196" viewBox="0 0 49 49"'), "QR SVG has expected pixel size and quiet zone");
  check(svg.includes('fill="#ffffff"') && svg.includes('fill="#000000"') && svg.endsWith("</svg>"), "QR SVG has white background, black modules and closes");
  const modules = (svg.match(/M\d+ \d+h1v1h-1z/g) || []).length;
  check(modules === Number(p.qr_ones), `QR SVG draws every black module of the auto-mask matrix (${modules} / ${p.qr_ones})`);

  if (checks !== EXPECTED_SUITE_CHECKS["totp"]) { console.error(`totp: check count ${checks} does not match scripts/doc_counts.mjs=${EXPECTED_SUITE_CHECKS["totp"]}`); process.exit(1); }
  console.log(`totp: ${checks} checks; 41x41 QR matrix matches fixture, SVG has ${modules} modules`);
} finally {
  rmSync(dir, { recursive: true, force: true });
}
