// v0.35 tests: std/crypto (SHA-256, HMAC-SHA256, base64, hex, constant-time
// compare and native-only random_bytes), the crypto demo/docs and release metadata.
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { CompileError, formatDiagnostic } from "../src/diagnostics.ts";
import { buildNative, buildWasm } from "../src/driver.ts";
import { runVelithWasm, wasmErrorCode } from "./helpers.ts";

const root = fileURLToPath(new URL("../../", import.meta.url));
const read = (rel: string) => readFileSync(new URL(`../../${rel}`, import.meta.url), "utf8");

function lines(stdout: string): string[] {
  return stdout.endsWith("\n") ? stdout.slice(0, -1).split("\n") : stdout.split("\n");
}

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

test("v0.35 std/crypto random_bytes comes from the OS on native and is refused on Wasm while pure crypto runs there", async () => {
  const dir = mkdtempSync(path.join(tmpdir(), "velith-v035-crypto-"));
  try {
    const exe = path.join(dir, process.platform === "win32" ? "crypto.exe" : "crypto");
    const source = `import std::crypto as crypto

fn main() {
    let a = crypto::random_bytes(32).unwrap()
    let b = crypto::random_bytes(32).unwrap()
    var in_range = true
    var i = 0
    while i < len(a) {
        if a[i] < 0 || a[i] > 255 {
            in_range = false
        }
        i = i + 1
    }
    print(from_int(len(a)))
    print(to_string(in_range))
    print(to_string(!crypto::constant_time_eq(a, b)))
    print(from_int(len(crypto::random_bytes(0).unwrap())))
    match crypto::random_bytes(-1) {
        Result::Ok(_) => print("bad"),
        Result::Err(message) => print(message),
    }
}
`;
    buildNative("v035_random.vel", source, exe);
    const r = await runProcess(exe);
    assert.equal(r.status, 0, r.stderr);
    assert.deepEqual(lines(r.stdout), [
      "32",
      "true",
      "true",
      "0",
      "crypto::random_bytes: size must be non-negative",
    ]);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }

  const pure = `import std::crypto as c

fn main() {
    print(c::sha256_hex("abc"))
    print(c::base64_encode(c::bytes_from_string("foobar")))
    print(c::hmac_sha256_hex(c::bytes_from_string("key"), c::bytes_from_string("The quick brown fox jumps over the lazy dog")))
}
`;
  const wasmOut = runVelithWasm(pure, "v035_crypto_import.vel").output;
  assert.deepEqual(wasmOut, [
    "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad",
    "Zm9vYmFy",
    "f7bc83f430538424b13298e6aa6fb143ef4d59a14946175997479dbc2d1a3cd8",
  ]);

  const call = `import std::crypto as c

fn main() {
    let result = c::random_bytes(4)
    match result {
        Result::Ok(bytes) => print(from_int(len(bytes))),
        Result::Err(message) => print(message),
    }
}
`;
  assert.equal(wasmErrorCode(call, "v035_crypto_call.vel"), "E0401");
  try {
    buildWasm("v035_crypto_call.vel", call);
    assert.fail("Wasm should reject crypto::random_bytes");
  } catch (e) {
    assert.ok(e instanceof CompileError);
    const text = formatDiagnostic(e.diag, call);
    assert.match(text, /crypto::random_bytes/);
    assert.match(text, /works only in native builds/);
  }
});

test("v0.35 crypto docs, demo, transcript, spec and release metadata are wired", () => {
  const pkg = JSON.parse(read("compiler/package.json"));
  assert.equal(pkg.version, "0.72.0");
  assert.equal(pkg.scripts["test:crypto"], "node ../scripts/test_crypto.mjs");
  assert.match(pkg.scripts.test, /test_crypto\.mjs/);

  const transcript = read("examples/crypto/transcript.txt");
  assert.match(transcript, /^salt source: operating system random_bytes\(16\), length 16$/m);
  assert.match(transcript, /^stored record: velith-pbkdf2-sha256\$2000\$[0-9a-f]{32}\$[0-9a-f]{64}$/m);
  assert.match(transcript, /^verify correct password: true$/m);
  assert.match(transcript, /^verify wrong password: false$/m);
  assert.match(transcript, /^api signature: 918e7325e23a9f0f4c8bca48cb45c84b99fdea28d8b4365d60ac46c11a818449$/m);

  const html = read("docs/crypto.html");
  for (const needle of [
    "v0.39.0",
    "std/crypto",
    "List&lt;Int&gt;",
    "0..255",
    "FIPS 180-4",
    "RFC 4231",
    "RFC 4648",
    "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855",
    "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad",
    "248d6a61d20638b8e5c026930c3e6039a33ce45964ff2167f6ecedd419db06c1",
    "cf5b16a778af8380036ce59e7b0492370b249b11e8f07a51afac45037afee9d1",
    "b0344c61d8db38535ca8afceaf0bf12b881dc200c9833da726e9376c2e32cff7",
    "5bdcc146bf60754e6a042426089575c75a003f089d2739839dec58b964ec3843",
    "773ea91e36800e46854db8ebd09181a72959098b3ef8c122d9635514ced565fe",
    "82558a389a443c0ea4cc819899f2083a85f0faa3e578f8077a2e3ff46729665b",
    "60e431591ee0b67f0d8a26aacbf5b77f8e0bc6213728c5140546040f0ee37f54",
    "9b09ffa71b942fcb27635fbcd5b0e944bfdc63644f0713938a7f51535c3a35e2",
    "Zg==",
    "Zm8=",
    "Zm9v",
    "Zm9vYg==",
    "Zm9vYmE=",
    "Zm9vYmFy",
    "demos/crypto.vel",
    "examples/crypto/main.vel",
    "not encryption",
    "not</strong> password-grade",
    "HTTPS in std/http since v0.41.0",
    "No ChaCha20-Poly1305",
    "X25519",
    "AES-128-GCM",
    "AES-256-GCM",
    "HKDF-SHA256",
    "PBKDF2-HMAC-SHA256",
    "RFC 7748",
    "RFC 5869",
    "RFC 7914",
    "SP 800-38D",
    "velith-pbkdf2-sha256$2000$",
    "legacy",
    "X.509 parsing and chain verification live in std/x509",
    "Public-key signatures live in std/sig",
    "TLS 1.3",
    "class=\"rail\"",
    "demos/crypto.wasm",
    "Velith.instantiate(bytes, null, { document: document })",
    "href=\"index.html\"",
    "href=\"server.html\"",
  ]) {
    assert.ok(html.includes(needle), `crypto.html contains ${needle}`);
  }

  const index = read("docs/index.html");
  assert.ok(index.includes('href="crypto.html"'), "index rail links crypto.html");

  const builtDataJs = read("docs/built-data.js");
  const builtData = JSON.parse(builtDataJs.slice(builtDataJs.indexOf("{"), builtDataJs.lastIndexOf(";")));
  assert.equal(builtData.version, "0.72.0");
  const entry = builtData.entries.find((e: { id: string }) => e.id === "crypto");
  assert.ok(entry, "built-data has the crypto entry");
  assert.equal(entry.live.href, "crypto.html");
  assert.ok(entry.sources.some((s: { path: string }) => s.path === "stdlib/crypto.vel"));
  assert.ok(entry.compilations.some((c: { kind: string; bytes: number }) => c.kind === "Wasm" && c.bytes > 0));

  assert.match(read("README.md"), /v0\.41\.0/);
  assert.match(read("README.md"), /std\/crypto/);
  for (const file of ["docs/spec/06-modules.md", "docs/spec/07-toolchain.md", "docs/spec/13-apps-and-stdlib.md", "docs/spec/14-cli-packages-and-native-stdlib.md"]) {
    const spec = read(file);
    assert.match(spec, /std\/crypto|std::crypto/, `${file} mentions std/crypto`);
  }
  for (const file of ["docs/docs/spec/06-modules.md", "docs/docs/spec/07-toolchain.md", "docs/docs/spec/13-apps-and-stdlib.md", "docs/docs/spec/14-cli-packages-and-native-stdlib.md"]) {
    assert.equal(read(file), read(file.replace("docs/docs/spec/", "docs/spec/")), `${file} mirrors docs/spec`);
  }
});
