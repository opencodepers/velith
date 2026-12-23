#!/usr/bin/env node
import { EXPECTED_SUITE_CHECKS } from "./doc_counts.mjs";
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
const rangeBytes = (from, to) => Array.from({ length: to - from }, (_, i) => from + i);

// RFC 7748 section 5.2 and 6.1 X25519 vectors.
const X25519 = {
  x_pub_alice: "8520f0098930a754748b7ddcb43ef75a0dbf3a0d26381af4eba4a98eaa9b4e6a",
  x_pub_bob: "de9edb7d7b7dc1b4d35b61c2ece435373f8343c85b78674dadfc7e146f882b4f",
  x_shared_ab: "4a5d9d5ba4ce2de1728e3bf480350f25e07e21c947d19e3376f09b3c1e161742",
  x_shared_ba: "4a5d9d5ba4ce2de1728e3bf480350f25e07e21c947d19e3376f09b3c1e161742",
  x_rfc7748_a: "c3da55379de9c6908e94ea4df28d084f32eccf03491c71f754b4075577a28552",
  x_rfc7748_b: "95cbde9476e8907d7aade45cb4b873f88b595a68799fa152e6f8f7647aac7957",
};
const X25519_ERRORS = {
  x_err_zero: "x25519: low-order point rejected (shared secret is all zeros)",
  x_err_one: "x25519: low-order point rejected (shared secret is all zeros)",
  x_err_priv_len: "x25519: private key must be 32 bytes",
  x_err_pub_len: "x25519: peer public key must be 32 bytes",
};

// RFC 5869 HKDF-SHA256 test cases 1, 2 and 3.
const HKDF = {
  hkdf1_prk: "077709362c2e32df0ddc3f0dc47bba6390b6c73bb50f9c3122ec844ad7c2b3e5",
  hkdf1_okm: "3cb25f25faacd57a90434f64d0362f2a2d2d0a90cf1a5a4c5db02d56ecc4c5bf34007208d5b887185865",
  hkdf1_combined: "3cb25f25faacd57a90434f64d0362f2a2d2d0a90cf1a5a4c5db02d56ecc4c5bf34007208d5b887185865",
  hkdf2_prk: "06a6b88c5853361a06104c9ceb35b45cef760014904671014a193f40c15fc244",
  hkdf2_okm: "b11e398dc80327a1c8e7f78c596a49344f012eda2d4efad8a050cc4c19afa97c59045a99cac7827271cb41c65e590e09da3275600c2f09b8367793a9aca3db71cc30c58179ec3e87c14c01d5c1f3434f1d87",
  hkdf3_prk: "19ef24a32c717b167f33a91d6f648bdf96596776afdb6377ac434c1c293ccb04",
  hkdf3_okm: "8da4e775a563c18f715f802a063c5a31b8a11f5c5ee1879ec3454e5f3c738d2d9d201395faa4b61a96c8",
};
const HKDF_ERRORS = {
  hkdf_err_neg: "hkdf: length must be non-negative",
  hkdf_err_long: "hkdf: length too large (limit 8160 bytes)",
};

// RFC 7914 section 11 PBKDF2-HMAC-SHA256 vector (c=1, dkLen=64).
const PBKDF2 = {
  pbkdf2_rfc7914: "55ac046e56e3089fec1691c22544b605f94185216dde0465e68b9d57c20dacbc49ca9cccf179b645991664b39d77ef317c71b845b1e30bd509112041d3a19783",
};
const PBKDF2_ERRORS = {
  pbkdf2_err_iter: "pbkdf2: iterations must be at least 1",
  pbkdf2_err_len: "pbkdf2: length must be non-negative",
  pbkdf2_err_max: "pbkdf2: length too large (limit 1024 bytes)",
};

// NIST SP 800-38D GCM test cases 1-4 (AES-128) and 13-16 (AES-256).
const GCM_P = "d9313225f88406e5a55909c5aff5269a86a7a9531534f7da2e4c303d8a318a721c3c0c95956809532fcf0e2449a6b525b16aedf5aa0de657ba637b391aafd255";
const GCM_P60 = GCM_P.slice(0, 120);
const GCM_AAD = "feedfacedeadbeeffeedfacedeadbeefabaddad2";
const GCM_TC3_CT = "42831ec2217774244b7221b784d0d49ce3aa212f2c02a4e035c17e2329aca12e21d514b25466931c7d8f6a5aac84aa051ba30b396a0aac973d58e091473f5985";
const GCM_TC4_CT = "42831ec2217774244b7221b784d0d49ce3aa212f2c02a4e035c17e2329aca12e21d514b25466931c7d8f6a5aac84aa051ba30b396a0aac973d58e091";
const GCM_TC15_CT = "522dc1f099567d07f47f37a32a84427d643a8cdcbfe5c0c97598a2bd2555d1aa8cb08e48590dbb3da7b08b1056828838c5f61e6393ba7a0abcc9f662898015ad";
const GCM_TC16_CT = "522dc1f099567d07f47f37a32a84427d643a8cdcbfe5c0c97598a2bd2555d1aa8cb08e48590dbb3da7b08b1056828838c5f61e6393ba7a0abcc9f662";
const AESGCM = {
  gcm_tc1: "58e2fccefa7e3061367f1d57a4e7455a",
  gcm_tc1_dec: "",
  gcm_tc2: "0388dace60b6a392f328c2b971b2fe78ab6e47d42cec13bdf53a67b21257bddf",
  gcm_tc2_dec: "00000000000000000000000000000000",
  gcm_tc3: GCM_TC3_CT + "4d5c2af327cd64a62cf35abd2ba6fab4",
  gcm_tc3_dec: GCM_P,
  gcm_tc4: GCM_TC4_CT + "5bc94fbc3221a5db94fae95ae7121a47",
  gcm_tc4_dec: GCM_P60,
  gcm_tc13: "530f8afbc74536b9a963b4f1c4cb738b",
  gcm_tc13_dec: "",
  gcm_tc14: "cea7403d4d606b6e074ec5d3baf39d18d0d1c8a799996bf0265b98b5d48ab919",
  gcm_tc14_dec: "00000000000000000000000000000000",
  gcm_tc15: GCM_TC15_CT + "b094dac5d93471bdec1a502270e3cc6c",
  gcm_tc15_dec: GCM_P,
  gcm_tc16: GCM_TC16_CT + "76fc6ece0f4e1768cddf8853bb2d551b",
  gcm_tc16_dec: GCM_P60,
};
const AESGCM_ERRORS = {
  gcm_err_tag: "aes-gcm: authentication failed",
  gcm_err_ct: "aes-gcm: authentication failed",
  gcm_err_aad: "aes-gcm: authentication failed",
  gcm_err_nonce_dec: "aes-gcm: authentication failed",
  gcm_err_short: "aes-gcm: ciphertext must include a 16-byte tag",
  gcm_err_key_generic: "aes-gcm: key must be 16 or 32 bytes",
  gcm_err_key128: "aes-gcm: AES-128 key must be 16 bytes",
  gcm_err_key256: "aes-gcm: AES-256 key must be 32 bytes",
  gcm_err_nonce: "aes-gcm: nonce must be 12 bytes",
};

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

    let x_alice_priv = c::hex_decode("77076d0a7318a57d3c16c17251b26645df4c2f87ebc0992ab177fba51db92c2a").unwrap()
    let x_bob_priv = c::hex_decode("5dab087e624a8a4b79e17f8b83800ee66f3bb1292618b6fd1c2f8b27ff88e0eb").unwrap()
    let x_bob_pub = c::hex_decode("de9edb7d7b7dc1b4d35b61c2ece435373f8343c85b78674dadfc7e146f882b4f").unwrap()
    let x_alice_pub = c::hex_decode("8520f0098930a754748b7ddcb43ef75a0dbf3a0d26381af4eba4a98eaa9b4e6a").unwrap()
    print("x_pub_alice=" + hex_of_result(c::x25519_public(x_alice_priv)))
    print("x_pub_bob=" + hex_of_result(c::x25519_public(x_bob_priv)))
    print("x_shared_ab=" + hex_of_result(c::x25519_shared(x_alice_priv, x_bob_pub)))
    print("x_shared_ba=" + hex_of_result(c::x25519_shared(x_bob_priv, x_alice_pub)))
    print("x_rfc7748_a=" + hex_of_result(c::x25519_shared(c::hex_decode("a546e36bf0527c9d3b16154b82465edd62144c0ac1fc5a18506a2244ba449ac4").unwrap(), c::hex_decode("e6db6867583030db3594c1a424b15f7c726624ec26b3353b10a903a6d0ab1c4c").unwrap())))
    print("x_rfc7748_b=" + hex_of_result(c::x25519_shared(c::hex_decode("4b66e9d4d1b4673c5ad22691957d6af5c11b6421e0ea01d42ca4169e7918ba0d").unwrap(), c::hex_decode("e5210f12786811d3f4b7959d0538ae2c31dbe7106fc03c3efc4cd549c715a493").unwrap())))
    print("x_err_zero=" + err_of(c::x25519_shared(x_alice_priv, c::hex_decode("0000000000000000000000000000000000000000000000000000000000000000").unwrap())))
    print("x_err_one=" + err_of(c::x25519_shared(x_alice_priv, c::hex_decode("0100000000000000000000000000000000000000000000000000000000000000").unwrap())))
    print("x_err_priv_len=" + err_of(c::x25519_public(c::hex_decode("00").unwrap())))
    print("x_err_pub_len=" + err_of(c::x25519_shared(x_alice_priv, c::hex_decode("00").unwrap())))

    let hkdf_salt1 = c::hex_decode("000102030405060708090a0b0c").unwrap()
    let hkdf_ikm1 = c::hex_decode("0b0b0b0b0b0b0b0b0b0b0b0b0b0b0b0b0b0b0b0b0b0b").unwrap()
    let hkdf_info1 = c::hex_decode("f0f1f2f3f4f5f6f7f8f9").unwrap()
    print("hkdf1_prk=" + c::hex_encode(c::hkdf_extract(hkdf_salt1, hkdf_ikm1)))
    print("hkdf1_okm=" + hex_of_result(c::hkdf_expand(c::hkdf_extract(hkdf_salt1, hkdf_ikm1), hkdf_info1, 42)))
    print("hkdf1_combined=" + hex_of_result(c::hkdf_sha256(hkdf_salt1, hkdf_ikm1, hkdf_info1, 42)))
    let hkdf_salt2 = c::hex_decode("606162636465666768696a6b6c6d6e6f707172737475767778797a7b7c7d7e7f808182838485868788898a8b8c8d8e8f909192939495969798999a9b9c9d9e9fa0a1a2a3a4a5a6a7a8a9aaabacadaeaf").unwrap()
    let hkdf_ikm2 = c::hex_decode("000102030405060708090a0b0c0d0e0f101112131415161718191a1b1c1d1e1f202122232425262728292a2b2c2d2e2f303132333435363738393a3b3c3d3e3f404142434445464748494a4b4c4d4e4f").unwrap()
    let hkdf_info2 = c::hex_decode("b0b1b2b3b4b5b6b7b8b9babbbcbdbebfc0c1c2c3c4c5c6c7c8c9cacbcccdcecfd0d1d2d3d4d5d6d7d8d9dadbdcdddedfe0e1e2e3e4e5e6e7e8e9eaebecedeeeff0f1f2f3f4f5f6f7f8f9fafbfcfdfeff").unwrap()
    print("hkdf2_prk=" + c::hex_encode(c::hkdf_extract(hkdf_salt2, hkdf_ikm2)))
    print("hkdf2_okm=" + hex_of_result(c::hkdf_sha256(hkdf_salt2, hkdf_ikm2, hkdf_info2, 82)))
    print("hkdf3_prk=" + c::hex_encode(c::hkdf_extract([], hkdf_ikm1)))
    print("hkdf3_okm=" + hex_of_result(c::hkdf_expand(c::hkdf_extract([], hkdf_ikm1), [], 42)))
    print("hkdf_err_neg=" + err_of(c::hkdf_expand(hkdf_ikm1, [], -1)))
    print("hkdf_err_long=" + err_of(c::hkdf_expand(hkdf_ikm1, [], 8161)))

    print("pbkdf2_rfc7914=" + hex_of_result(c::pbkdf2_hmac_sha256(c::bytes_from_string("passwd"), c::bytes_from_string("salt"), 1, 64)))
    print("pbkdf2_err_iter=" + err_of(c::pbkdf2_hmac_sha256(c::bytes_from_string("passwd"), c::bytes_from_string("salt"), 0, 32)))
    print("pbkdf2_err_len=" + err_of(c::pbkdf2_hmac_sha256(c::bytes_from_string("passwd"), c::bytes_from_string("salt"), 1, -1)))
    print("pbkdf2_err_max=" + err_of(c::pbkdf2_hmac_sha256(c::bytes_from_string("passwd"), c::bytes_from_string("salt"), 1, 1025)))

    let gcm_k128 = c::hex_decode("feffe9928665731c6d6a8f9467308308").unwrap()
    let gcm_k256 = c::hex_decode("feffe9928665731c6d6a8f9467308308feffe9928665731c6d6a8f9467308308").unwrap()
    let gcm_zero128 = c::hex_decode("00000000000000000000000000000000").unwrap()
    let gcm_zero256 = c::hex_decode("0000000000000000000000000000000000000000000000000000000000000000").unwrap()
    let gcm_iv0 = c::hex_decode("000000000000000000000000").unwrap()
    let gcm_iv = c::hex_decode("cafebabefacedbaddecaf888").unwrap()
    let gcm_p = c::hex_decode("d9313225f88406e5a55909c5aff5269a86a7a9531534f7da2e4c303d8a318a721c3c0c95956809532fcf0e2449a6b525b16aedf5aa0de657ba637b391aafd255").unwrap()
    let gcm_p60 = c::hex_decode("d9313225f88406e5a55909c5aff5269a86a7a9531534f7da2e4c303d8a318a721c3c0c95956809532fcf0e2449a6b525b16aedf5aa0de657ba637b39").unwrap()
    let gcm_aad = c::hex_decode("feedfacedeadbeeffeedfacedeadbeefabaddad2").unwrap()
    let tc1 = hex_of_result(c::aes128_gcm_encrypt(gcm_zero128, gcm_iv0, [], []))
    let tc2 = hex_of_result(c::aes128_gcm_encrypt(gcm_zero128, gcm_iv0, gcm_zero128, []))
    let tc3 = hex_of_result(c::aes128_gcm_encrypt(gcm_k128, gcm_iv, gcm_p, []))
    let tc4 = hex_of_result(c::aes128_gcm_encrypt(gcm_k128, gcm_iv, gcm_p60, gcm_aad))
    let tc13 = hex_of_result(c::aes256_gcm_encrypt(gcm_zero256, gcm_iv0, [], []))
    let tc14 = hex_of_result(c::aes256_gcm_encrypt(gcm_zero256, gcm_iv0, gcm_zero128, []))
    let tc15 = hex_of_result(c::aes256_gcm_encrypt(gcm_k256, gcm_iv, gcm_p, []))
    let tc16 = hex_of_result(c::aes256_gcm_encrypt(gcm_k256, gcm_iv, gcm_p60, gcm_aad))
    print("gcm_tc1=" + tc1)
    print("gcm_tc2=" + tc2)
    print("gcm_tc3=" + tc3)
    print("gcm_tc4=" + tc4)
    print("gcm_tc13=" + tc13)
    print("gcm_tc14=" + tc14)
    print("gcm_tc15=" + tc15)
    print("gcm_tc16=" + tc16)
    print("gcm_tc1_dec=" + hex_of_result(c::aes128_gcm_decrypt(gcm_zero128, gcm_iv0, c::hex_decode(tc1).unwrap(), [])))
    print("gcm_tc2_dec=" + hex_of_result(c::aes128_gcm_decrypt(gcm_zero128, gcm_iv0, c::hex_decode(tc2).unwrap(), [])))
    print("gcm_tc3_dec=" + hex_of_result(c::aes128_gcm_decrypt(gcm_k128, gcm_iv, c::hex_decode(tc3).unwrap(), [])))
    print("gcm_tc4_dec=" + hex_of_result(c::aes128_gcm_decrypt(gcm_k128, gcm_iv, c::hex_decode(tc4).unwrap(), gcm_aad)))
    print("gcm_tc13_dec=" + hex_of_result(c::aes256_gcm_decrypt(gcm_zero256, gcm_iv0, c::hex_decode(tc13).unwrap(), [])))
    print("gcm_tc14_dec=" + hex_of_result(c::aes256_gcm_decrypt(gcm_zero256, gcm_iv0, c::hex_decode(tc14).unwrap(), [])))
    print("gcm_tc15_dec=" + hex_of_result(c::aes256_gcm_decrypt(gcm_k256, gcm_iv, c::hex_decode(tc15).unwrap(), [])))
    print("gcm_tc16_dec=" + hex_of_result(c::aes256_gcm_decrypt(gcm_k256, gcm_iv, c::hex_decode(tc16).unwrap(), gcm_aad)))
    print("gcm_err_tag=" + err_of(c::aes128_gcm_decrypt(gcm_k128, gcm_iv, c::hex_decode("${GCM_TC4_CT}5bc94fbc3221a5db94fae95ae7121a46").unwrap(), gcm_aad)))
    print("gcm_err_ct=" + err_of(c::aes128_gcm_decrypt(gcm_k128, gcm_iv, c::hex_decode("43831ec2217774244b7221b784d0d49ce3aa212f2c02a4e035c17e2329aca12e21d514b25466931c7d8f6a5aac84aa051ba30b396a0aac973d58e0915bc94fbc3221a5db94fae95ae7121a47").unwrap(), gcm_aad)))
    print("gcm_err_aad=" + err_of(c::aes128_gcm_decrypt(gcm_k128, gcm_iv, c::hex_decode("${GCM_TC3_CT}4d5c2af327cd64a62cf35abd2ba6fab4").unwrap(), gcm_aad)))
    print("gcm_err_nonce_dec=" + err_of(c::aes128_gcm_decrypt(gcm_k128, c::hex_decode("cafebabefacedbaddecaf889").unwrap(), c::hex_decode("${GCM_TC3_CT}4d5c2af327cd64a62cf35abd2ba6fab4").unwrap(), [])))
    print("gcm_err_short=" + err_of(c::aes128_gcm_decrypt(gcm_k128, gcm_iv, [], [])))
    print("gcm_err_key_generic=" + err_of(c::aes_gcm_encrypt(c::hex_decode("000000000000000000000000000000").unwrap(), gcm_iv, [], [])))
    print("gcm_err_key128=" + err_of(c::aes128_gcm_encrypt(gcm_k256, gcm_iv, [], [])))
    print("gcm_err_key256=" + err_of(c::aes256_gcm_encrypt(gcm_k128, gcm_iv, [], [])))
    print("gcm_err_nonce=" + err_of(c::aes_gcm_encrypt(gcm_k128, c::hex_decode("0000000000000000000000").unwrap(), [], [])))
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
for (const [key, expected] of Object.entries({ ...SHA, ...HMAC, ...B64, ...ERRORS, ...X25519, ...X25519_ERRORS, ...HKDF, ...HKDF_ERRORS, ...PBKDF2, ...PBKDF2_ERRORS, ...AESGCM, ...AESGCM_ERRORS })) {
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
for (const [key, expected] of Object.entries({ ...SHA, ...HMAC, ...B64, ...ERRORS, ...X25519, ...X25519_ERRORS, ...HKDF, ...HKDF_ERRORS, ...PBKDF2, ...PBKDF2_ERRORS, ...AESGCM, ...AESGCM_ERRORS })) {
  check(wasm.get(key), expected, `wasm ${key}`);
}
check(wasm.get("cteq_true"), "true", "wasm constant_time_eq equal");
check(wasm.get("cteq_false"), "false", "wasm constant_time_eq different");
check(wasm.get("cteq_len"), "false", "wasm constant_time_eq length mismatch");

// ---- 3. demo values: password record, verify and API signer ----
const demoSource = `import std::crypto as c

fn sign_request(secret: String, method: String, path: String, body: String) -> String {
    let canonical = method + "\\n" + path + "\\n" + body
    return c::hmac_sha256_hex(c::bytes_from_string(secret), c::bytes_from_string(canonical))
}

fn main() {
    let salt = c::hex_decode("00112233445566778899aabbccddeeff").unwrap()
    let digest = c::pbkdf2_hmac_sha256(c::bytes_from_string("correct horse battery staple"), salt, 2000, 32).unwrap()
    let wrong = c::pbkdf2_hmac_sha256(c::bytes_from_string("wrong password"), salt, 2000, 32).unwrap()
    print("password_hash=" + c::hex_encode(digest))
    print("password_record=" + "velith-pbkdf2-sha256$2000$" + c::hex_encode(salt) + "$" + c::hex_encode(digest))
    print("verify_ok=" + to_string(c::constant_time_eq(digest, c::pbkdf2_hmac_sha256(c::bytes_from_string("correct horse battery staple"), salt, 2000, 32).unwrap())))
    print("verify_bad=" + to_string(c::constant_time_eq(digest, wrong)))
    print("api_signature=" + sign_request("demo-api-secret", "POST", "/v1/todos", "\\{\\"title\\":\\"Ship v0.35\\"\\}"))
}
`;
const demoRun = compileAndRunNative(demoSource, "crypto_demo_values");
checks++;
if (demoRun.status !== 0) failures.push(`demo value program exited ${demoRun.status}: ${demoRun.stderr}`);
const demo = parsePairs(demoRun.stdout);
check(demo.get("password_hash"), "3c7c8bfad364bdb51e404d0ff2fe753d9762a271e868c9371d9b2718ca3280bd", "demo password hash matches PBKDF2-HMAC-SHA256 record");
check(demo.get("password_record"), "velith-pbkdf2-sha256$2000$00112233445566778899aabbccddeeff$3c7c8bfad364bdb51e404d0ff2fe753d9762a271e868c9371d9b2718ca3280bd", "demo stored record format");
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
check(/^stored record: velith-pbkdf2-sha256\$2000\$[0-9a-f]{32}\$[0-9a-f]{64}$/.test(exampleLines[1] || ""), true, "example stored record has salt and 64-hex hash");
check(exampleLines[2], "verify correct password: true", "example verifies the correct password");
check(exampleLines[3], "verify wrong password: false", "example rejects the wrong password");
check(exampleLines[4], "api signature: 918e7325e23a9f0f4c8bca48cb45c84b99fdea28d8b4365d60ac46c11a818449", "example API signature matches demo value");
check(exampleLines[5], "api header: X-Velith-Signature: sha256=918e7325e23a9f0f4c8bca48cb45c84b99fdea28d8b4365d60ac46c11a818449", "example API header carries the signature");

if (failures.length > 0) {
  console.error(`crypto tests failed (${failures.length} of ${checks} assertions):`);
  for (const f of failures) console.error(`  - ${f}`);
  process.exit(1);
}
if (checks !== EXPECTED_SUITE_CHECKS["crypto"]) { console.error(`crypto: check count ${checks} does not match scripts/doc_counts.mjs=${EXPECTED_SUITE_CHECKS["crypto"]}`); process.exit(1); }
console.log(`crypto tests passed (${checks} assertions; SHA-256 FIPS 180-4, HMAC-SHA256 RFC 4231, base64/hex RFC 4648, X25519 RFC 7748, HKDF RFC 5869, PBKDF2 RFC 7914, AES-GCM NIST SP 800-38D, error cases, random_bytes, demo values).`);
