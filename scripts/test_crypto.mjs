#!/usr/bin/env node
// Cryptography test suite (v0.35): checks std::crypto against published
// FIPS 180-4 SHA-256 vectors, RFC 4231 HMAC-SHA256 test cases and RFC 4648
// base64/hex vectors on native and Wasm, checks random_bytes from the OS,
// and checks the password hashing and API signer demo values.
// Run from the compiler folder: npm run test:crypto
// or from the repository root: node scripts/test_crypto.mjs

import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";
import { buildNative, buildWasm, runWasmBytes } from "../compiler/src/driver.ts";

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

// ---- published vectors ----
const SHA = {
  sha_empty: "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855",
  sha_abc: "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad",
  sha_448: "248d6a61d20638b8e5c026930c3e6039a33ce45964ff2167f6ecedd419db06c1",
  sha_896: "cf5b16a778af8380036ce59e7b0492370b249b11e8f07a51afac45037afee9d1",
  sha_abc_raw: "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad",
};

// RFC 4231 HMAC-SHA256 test cases 1, 2, 3, 4, 6, 7.
const HMAC = {
  hmac_1: "b0344c61d8db38535ca8afceaf0bf12b881dc200c9833da726e9376c2e32cff7",
  hmac_2: "5bdcc146bf60754e6a042426089575c75a003f089d2739839dec58b964ec3843",
  hmac_3: "773ea91e36800e46854db8ebd09181a72959098b3ef8c122d9635514ced565fe",
  hmac_4: "82558a389a443c0ea4cc819899f2083a85f0faa3e578f8077a2e3ff46729665b",
  hmac_6: "60e431591ee0b67f0d8a26aacbf5b77f8e0bc6213728c5140546040f0ee37f54",
  hmac_7: "9b09ffa71b942fcb27635fbcd5b0e944bfdc63644f0713938a7f51535c3a35e2",
  hmac_1_raw: "b0344c61d8db38535ca8afceaf0bf12b881dc200c9833da726e9376c2e32cff7",
  hmac_fox: "f7bc83f430538424b13298e6aa6fb143ef4d59a14946175997479dbc2d1a3cd8",
};

// RFC 4648 section 10 base64 vectors (padded output) plus unpadded decodes.
const B64 = {
  b64_empty: "",
  b64_f: "Zg==",
  b64_fo: "Zm8=",
  b64_foo: "Zm9v",
  b64_foob: "Zm9vYg==",
  b64_fooba: "Zm9vYmE=",
  b64_foobar: "Zm9vYmFy",
  b64_dec_empty: "",
  b64_dec_f_pad: "66",
  b64_dec_fo_pad: "666f",
  b64_dec_foo: "666f6f",
  b64_dec_foob_pad: "666f6f62",
  b64_dec_fooba_pad: "666f6f6261",
  b64_dec_foobar: "666f6f626172",
  b64_dec_f_nopad: "66",
  b64_dec_fo_nopad: "666f",
  b64_dec_foob_nopad: "666f6f62",
  b64_dec_fooba_nopad: "666f6f6261",
  hex_foobar: "666f6f626172",
  hex_roundtrip: "00ff10",
  hex_lower: "00ff10",
  hex_upper: "00ff10",
};

const ERRORS = {
  b64_err_char: "base64: invalid character at index 8",
  b64_err_pad_short: "base64: bad padding: length must be a multiple of 4",
  b64_err_pad_count: "base64: bad padding at index 4",
  b64_err_after_pad: "base64: invalid character after padding at index 3",
  b64_err_length: "base64: invalid length (remainder 1)",
  b64_err_bits: "base64: non-zero trailing bits",
  hex_err_odd: "hex: odd length 3",
  hex_err_char: "hex: invalid character at index 1",
};

function listLiteral(bytes) {
  return "[" + bytes.join(", ") + "]";
}

function buildVectorSource({ includeRandom }) {
  const zeros = (n, b) => Array.from({ length: n }, () => b);
  return `import std::crypto as c

fn err_of(result: Result<List<Int>, String>) -> String {
    return match result {
        Result::Ok(_) => "unexpected ok",
        Result::Err(message) => message,
    }
}

fn hex_of_result(result: Result<List<Int>, String>) -> String {
    return match result {
        Result::Ok(bytes) => c::hex_encode(bytes),
        Result::Err(message) => "error:" + message,
    }
}

fn random_len(result: Result<List<Int>, String>) -> String {
    return match result {
        Result::Ok(bytes) => from_int(len(bytes)),
        Result::Err(message) => "error:" + message,
    }
}

fn random_range_of(result: Result<List<Int>, String>) -> String {
    return match result {
        Result::Ok(bytes) => random_range_bytes(bytes),
        Result::Err(message) => "error:" + message,
    }
}

fn random_range_bytes(bytes: List<Int>) -> String {
    var ok = true
    var i = 0
    while i < len(bytes) {
        if bytes[i] < 0 || bytes[i] > 255 {
            ok = false
        }
        i = i + 1
    }
    return to_string(ok)
}

fn random_distinct(a: Result<List<Int>, String>, b: Result<List<Int>, String>) -> String {
    return match a {
        Result::Ok(bytes) => match b {
            Result::Ok(other) => to_string(!c::constant_time_eq(bytes, other)),
            Result::Err(message) => "error:" + message,
        },
        Result::Err(message) => "error:" + message,
    }
}

fn main() {
    print("sha_empty=" + c::sha256_hex(""))
    print("sha_abc=" + c::sha256_hex("abc"))
    print("sha_448=" + c::sha256_hex("abcdbcdecdefdefgefghfghighijhijkijkljklmklmnlmnomnopnopq"))
    print("sha_896=" + c::sha256_hex("abcdefghbcdefghicdefghijdefghijkefghijklfghijklmghijklmnhijklmnoijklmnopjklmnopqklmnopqrlmnopqrsmnopqrstnopqrstu"))
    print("sha_abc_raw=" + c::hex_encode(c::sha256(c::bytes_from_string("abc"))))

    print("hmac_1=" + c::hmac_sha256_hex(${listLiteral(zeros(20, 11))}, c::bytes_from_string("Hi There")))
    print("hmac_2=" + c::hmac_sha256_hex(c::bytes_from_string("Jefe"), c::bytes_from_string("what do ya want for nothing?")))
    print("hmac_3=" + c::hmac_sha256_hex(${listLiteral(zeros(20, 170))}, ${listLiteral(zeros(50, 221))}))
    print("hmac_4=" + c::hmac_sha256_hex(${listLiteral([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25])}, ${listLiteral(zeros(50, 205))}))
    print("hmac_6=" + c::hmac_sha256_hex(${listLiteral(zeros(131, 170))}, c::bytes_from_string("Test Using Larger Than Block-Size Key - Hash Key First")))
    print("hmac_7=" + c::hmac_sha256_hex(${listLiteral(zeros(131, 170))}, c::bytes_from_string("This is a test using a larger than block-size key and a larger than block-size data. The key needs to be hashed before being used by the HMAC algorithm.")))
    print("hmac_1_raw=" + c::hex_encode(c::hmac_sha256(${listLiteral(zeros(20, 11))}, c::bytes_from_string("Hi There"))))
    print("hmac_fox=" + c::hmac_sha256_hex(c::bytes_from_string("key"), c::bytes_from_string("The quick brown fox jumps over the lazy dog")))

    print("b64_empty=" + c::base64_encode(c::bytes_from_string("")))
    print("b64_f=" + c::base64_encode(c::bytes_from_string("f")))
    print("b64_fo=" + c::base64_encode(c::bytes_from_string("fo")))
    print("b64_foo=" + c::base64_encode(c::bytes_from_string("foo")))
    print("b64_foob=" + c::base64_encode(c::bytes_from_string("foob")))
    print("b64_fooba=" + c::base64_encode(c::bytes_from_string("fooba")))
    print("b64_foobar=" + c::base64_encode(c::bytes_from_string("foobar")))
    print("b64_dec_empty=" + hex_of_result(c::base64_decode("")))
    print("b64_dec_f_pad=" + hex_of_result(c::base64_decode("Zg==")))
    print("b64_dec_fo_pad=" + hex_of_result(c::base64_decode("Zm8=")))
    print("b64_dec_foo=" + hex_of_result(c::base64_decode("Zm9v")))
    print("b64_dec_foob_pad=" + hex_of_result(c::base64_decode("Zm9vYg==")))
    print("b64_dec_fooba_pad=" + hex_of_result(c::base64_decode("Zm9vYmE=")))
    print("b64_dec_foobar=" + hex_of_result(c::base64_decode("Zm9vYmFy")))
    print("b64_dec_f_nopad=" + hex_of_result(c::base64_decode("Zg")))
    print("b64_dec_fo_nopad=" + hex_of_result(c::base64_decode("Zm8")))
    print("b64_dec_foob_nopad=" + hex_of_result(c::base64_decode("Zm9vYg")))
    print("b64_dec_fooba_nopad=" + hex_of_result(c::base64_decode("Zm9vYmE")))
    print("hex_foobar=" + c::hex_encode(c::bytes_from_string("foobar")))
    print("hex_roundtrip=" + c::hex_encode(c::hex_decode("00ff10").unwrap()))
    print("hex_lower=" + c::hex_encode(c::hex_decode("00ff10").unwrap()))
    print("hex_upper=" + c::hex_encode(c::hex_decode("00FF10").unwrap()))

    print("b64_err_char=" + err_of(c::base64_decode("Zm9vYmFy!")))
    print("b64_err_pad_short=" + err_of(c::base64_decode("Zg=")))
    print("b64_err_pad_count=" + err_of(c::base64_decode("Zg===")))
    print("b64_err_after_pad=" + err_of(c::base64_decode("Zg=A")))
    print("b64_err_length=" + err_of(c::base64_decode("A")))
    print("b64_err_bits=" + err_of(c::base64_decode("Zh==")))
    print("hex_err_odd=" + err_of(c::hex_decode("abc")))
    print("hex_err_char=" + err_of(c::hex_decode("0z")))
    print("cteq_true=" + to_string(c::constant_time_eq(c::bytes_from_string("abc"), c::bytes_from_string("abc"))))
    print("cteq_false=" + to_string(c::constant_time_eq(c::bytes_from_string("abc"), c::bytes_from_string("abd"))))
    print("cteq_len=" + to_string(c::constant_time_eq(c::bytes_from_string("abc"), c::bytes_from_string("ab"))))
${includeRandom ? `    print("random_len=" + random_len(c::random_bytes(32)))
    print("random_range=" + random_range_of(c::random_bytes(32)))
    print("random_distinct=" + random_distinct(c::random_bytes(32), c::random_bytes(32)))
    print("random_neg=" + err_of(c::random_bytes(-1)))
    print("random_zero=" + random_len(c::random_bytes(0)))
` : ""}}
`;
}

function compileAndRunNative(source, name) {
  const dir = mkdtempSync(path.join(tmpdir(), "velith-crypto-"));
  try {
    const exe = path.join(dir, process.platform === "win32" ? `${name}.exe` : name);
    buildNative(`${name}.vel`, source, exe);
    const r = spawnSync(exe, [], { encoding: "utf8" });
    if (r.error) throw r.error;
    return { stdout: r.stdout, stderr: r.stderr, status: r.status };
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

// ---- 1. published vectors on native ----
const nativeSource = buildVectorSource({ includeRandom: true });
const nativeRun = compileAndRunNative(nativeSource, "crypto_vectors");
checks++;
if (nativeRun.status !== 0) failures.push(`native crypto program exited ${nativeRun.status}: ${nativeRun.stderr}`);
const native = parsePairs(nativeRun.stdout);
for (const [key, expected] of Object.entries({ ...SHA, ...HMAC, ...B64, ...ERRORS })) {
  check(native.get(key), expected, `native ${key}`);
}
check(native.get("cteq_true"), "true", "native constant_time_eq equal");
check(native.get("cteq_false"), "false", "native constant_time_eq different");
check(native.get("cteq_len"), "false", "native constant_time_eq length mismatch");
check(native.get("random_len"), "32", "native random_bytes length");
check(native.get("random_range"), "true", "native random_bytes values stay in 0..255");
check(native.get("random_distinct"), "true", "native random_bytes gives different bytes per call");
check(native.get("random_neg"), "crypto::random_bytes: size must be non-negative", "native random_bytes rejects negative size");
check(native.get("random_zero"), "0", "native random_bytes(0) is empty");

// ---- 2. same published vectors on Wasm (pure functions) ----
const wasmSource = buildVectorSource({ includeRandom: false });
const wasmBytes = buildWasm("crypto_vectors.vel", wasmSource);
const wasmLines = [];
runWasmBytes(wasmBytes, (_kind, text) => wasmLines.push(text));
const wasm = parsePairs(wasmLines.join("\n"));
for (const [key, expected] of Object.entries({ ...SHA, ...HMAC, ...B64, ...ERRORS })) {
  check(wasm.get(key), expected, `wasm ${key}`);
}
check(wasm.get("cteq_true"), "true", "wasm constant_time_eq equal");
check(wasm.get("cteq_false"), "false", "wasm constant_time_eq different");
check(wasm.get("cteq_len"), "false", "wasm constant_time_eq length mismatch");

// ---- 3. demo values: password record, verify and API signer ----
const demoSource = `import std::crypto as c

fn hash_password(password: String, salt: List<Int>, rounds: Int) -> List<Int> {
    let pw = c::bytes_from_string(password)
    var input: List<Int> = []
    var i = 0
    while i < len(salt) {
        push(input, salt[i] % 256)
        i = i + 1
    }
    i = 0
    while i < len(pw) {
        push(input, pw[i])
        i = i + 1
    }
    var h = c::sha256(input)
    var r = 1
    while r < rounds {
        let next: List<Int> = []
        var j = 0
        while j < len(h) {
            push(next, h[j])
            j = j + 1
        }
        j = 0
        while j < len(pw) {
            push(next, pw[j])
            j = j + 1
        }
        h = c::sha256(next)
        r = r + 1
    }
    return h
}

fn sign_request(secret: String, method: String, path: String, body: String) -> String {
    let canonical = method + "\\n" + path + "\\n" + body
    return c::hmac_sha256_hex(c::bytes_from_string(secret), c::bytes_from_string(canonical))
}

fn main() {
    let salt = c::hex_decode("00112233445566778899aabbccddeeff").unwrap()
    let digest = hash_password("correct horse battery staple", salt, 1000)
    print("password_hash=" + c::hex_encode(digest))
    print("password_record=" + "velith-sha256$1000$" + c::hex_encode(salt) + "$" + c::hex_encode(digest))
    print("verify_ok=" + to_string(c::constant_time_eq(digest, hash_password("correct horse battery staple", salt, 1000))))
    print("verify_bad=" + to_string(c::constant_time_eq(digest, hash_password("wrong password", salt, 1000))))
    print("api_signature=" + sign_request("demo-api-secret", "POST", "/v1/todos", "\\{\\"title\\":\\"Ship v0.35\\"\\}"))
}
`;
const demoRun = compileAndRunNative(demoSource, "crypto_demo_values");
checks++;
if (demoRun.status !== 0) failures.push(`demo value program exited ${demoRun.status}: ${demoRun.stderr}`);
const demo = parsePairs(demoRun.stdout);
check(demo.get("password_hash"), "89a2fe03f53bfadf36d4c99241f9b26f5eede363bd138aed30aadaacc5be8383", "demo password hash matches 1000-round record");
check(demo.get("password_record"), "velith-sha256$1000$00112233445566778899aabbccddeeff$89a2fe03f53bfadf36d4c99241f9b26f5eede363bd138aed30aadaacc5be8383", "demo stored record format");
check(demo.get("verify_ok"), "true", "demo verify accepts the right password");
check(demo.get("verify_bad"), "false", "demo verify rejects a wrong password");
check(demo.get("api_signature"), "918e7325e23a9f0f4c8bca48cb45c84b99fdea28d8b4365d60ac46c11a818449", "demo API signature matches HMAC-SHA256");

// ---- 4. native transcript example ----
const exampleSource = readFileSync(path.join(root, "examples", "crypto", "main.vel"), "utf8");
const exampleRun = compileAndRunNative(exampleSource, "crypto_example");
checks++;
if (exampleRun.status !== 0) failures.push(`examples/crypto exited ${exampleRun.status}: ${exampleRun.stderr}`);
const exampleLines = exampleRun.stdout.split("\n");
check(/^salt source: operating system random_bytes\(16\), length 16$/.test(exampleLines[0] || ""), true, "example uses OS random_bytes(16)");
check(/^stored record: velith-sha256\$1000\$[0-9a-f]{32}\$[0-9a-f]{64}$/.test(exampleLines[1] || ""), true, "example stored record has salt and 64-hex hash");
check(exampleLines[2], "verify correct password: true", "example verifies the correct password");
check(exampleLines[3], "verify wrong password: false", "example rejects the wrong password");
check(exampleLines[4], "api signature: 918e7325e23a9f0f4c8bca48cb45c84b99fdea28d8b4365d60ac46c11a818449", "example API signature matches demo value");
check(exampleLines[5], "api header: X-Velith-Signature: sha256=918e7325e23a9f0f4c8bca48cb45c84b99fdea28d8b4365d60ac46c11a818449", "example API header carries the signature");

if (failures.length > 0) {
  console.error(`crypto tests failed (${failures.length} of ${checks} assertions):`);
  for (const f of failures) console.error(`  - ${f}`);
  process.exit(1);
}
console.log(`crypto tests passed (${checks} assertions; SHA-256 FIPS 180-4, HMAC-SHA256 RFC 4231, base64/hex RFC 4648, error cases, random_bytes, demo values).`);
