// v0.37 tests: std/tls TLS 1.3 handshake layer, RFC 8448 proof wiring, docs/tls.html,
// the nowrap-label guard and release metadata.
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

test("v0.37 std/tls record round-trip and early secret work through the stdlib loader", () => {
  const source = `import std::tls as tls
import std::crypto as c

fn hx(text: String) -> List<Int> {
    return c::hex_decode(text).unwrap()
}

fn main() {
    let early = tls::early_secret([])
    print("early=" + c::hex_encode(early))
    let keys = tls::traffic_keys(hx("b67b7d690cc16c4e75e54213cb2d37b4e9c912bcded9105d42befd59d391ad38")).unwrap()
    print("key=" + c::hex_encode(keys.key))
    print("iv=" + c::hex_encode(keys.iv))
    let state = tls::record_state(keys)
    let record = tls::record_encrypt(state, 22, hx("010203"), 0).unwrap()
    print("record_head=" + c::hex_encode(slice(record, 0, 5)))
    print("seq=" + from_int(tls::record_state_seq(state)))
    let read_state = tls::record_state(keys)
    let plain = tls::record_decrypt(read_state, record).unwrap()
    print("inner=" + from_int(plain.inner_type))
    print("content=" + c::hex_encode(plain.content))
    let tampered = c::list_copy(record)
    let old = tampered[10]
    remove_at(tampered, 10)
    insert(tampered, 10, c::byte_xor(old, 1))
    print("tamper=" + match tls::record_decrypt_at(keys, 0, tampered) {
        Result::Ok(_) => "ok",
        Result::Err(message) => message,
    })
}
`;
  const dir = mkdtempSync(path.join(tmpdir(), "velith-v037-tls-"));
  try {
    const exe = path.join(dir, process.platform === "win32" ? "tls.exe" : "tls");
    buildNative("v037_tls.vel", source, exe);
    const r = spawnSync(exe, [], { encoding: "utf8" });
    if (r.error) throw r.error;
    assert.equal(r.stderr, "");
    assert.equal(r.status, 0);
    assert.equal(
      r.stdout.trim(),
      [
        "early=33ad0a1c607ec03b09e6cd9893680ce210adf300aa1f2660e1b22e10f170f92a",
        "key=3fce516009c21727d0f2e4e86ee403bc",
        "iv=5d313eb2671276ee13000b30",
        "record_head=1703030014",
        "seq=1",
        "inner=22",
        "content=010203",
        "tamper=tls: record authentication failed",
      ].join("\n"),
    );
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("v0.37 tls docs, check_site guard, tracking and spec are wired", () => {
  const pkg = JSON.parse(read("compiler/package.json"));
  assert.equal(pkg.version, "0.69.0");
  assert.equal(pkg.scripts["test:tls"], "node ../scripts/test_tls.mjs");
  assert.match(pkg.scripts.test, /test_tls\.mjs/);

  assert.ok(existsSync(fileURLToPath(new URL("../../stdlib/tls.vel", import.meta.url))));
  assert.ok(existsSync(fileURLToPath(new URL("../../scripts/rfc8448_vectors.mjs", import.meta.url))));
  const tls = read("stdlib/tls.vel");
  assert.match(tls, /import std::crypto as c/);
  for (const name of [
    "record_encrypt_at", "record_decrypt_at", "record_close_notify", "decode_alert",
    "hkdf_expand_label", "early_secret", "handshake_secret", "master_secret",
    "verify_data", "traffic_keys", "encode_client_hello", "decode_client_hello",
    "encode_new_session_ticket", "encode_key_update", "transcript_add_hello_retry_request",
    "parse_pre_shared_key_stub", "parse_client_key_share", "extension_server_name_host",
  ]) {
    assert.match(tls, new RegExp(`fn ${name}\\(`), `stdlib/tls.vel has ${name}`);
  }
  assert.ok(!/import std::(?:net|http|io|time)/.test(tls), "std/tls has no network or platform imports");

  const page = read("docs/tls.html");
  for (const needle of [
    "v0.39.0", "stdlib/tls.vel", "scripts/test_tls.mjs", "RFC 8448", "181", "message_hash",
    "fsm-step", "17030302a2", "tls13 ", "P-256", "Signature wiring is in std/tls_client, not std/tls", "Low-level codecs keep Certificate/CertificateVerify opaque, but the client does not",
    "Trust store and pinning in std/http, no revocation", "HTTPS in std/http with live public tests",
    "not a general-purpose TLS client", "KeyUpdate", "close_notify", "RFC 8446 section 7.1",
    "class=\"rail\"", "href=\"crypto.html\"", "href=\"index.html\"",
  ]) {
    assert.ok(page.includes(needle), `tls.html contains ${needle}`);
  }
  const cryptoHtml = read("docs/crypto.html");
  assert.ok(cryptoHtml.includes('href="tls.html"'), "crypto.html links tls.html");
  assert.ok(cryptoHtml.includes("TLS 1.3: handshake layer and limits"), "crypto.html uses the shortened TLS label");
  assert.ok(!cryptoHtml.includes("Still needed, record layer"), "crypto.html no longer lists the record layer as still needed");
  assert.ok(!cryptoHtml.includes("Still needed, handshake messages"), "crypto.html no longer lists handshake messages as still needed");
  assert.ok(read("docs/index.html").includes('href="tls.html"'), "index rail links tls.html");

  const css = read("docs/style.css");
  assert.match(css, /@media \(max-width:620px\)\{\s*\.tool-head \.label\{white-space:normal; overflow-wrap:anywhere; max-width:100%/);
  const site = read("scripts/check_site.mjs");
  assert.match(site, /nowrap label\/meta selector/);
  assert.match(site, /nowrap \$\{kind\} label has/);
  assert.match(css, /\.fsm-step/);

  const readme = read("README.md");
  assert.match(readme, /v0\.41\.0/);
  assert.match(readme, /std\/tls/);
  assert.match(readme, /RFC 8448/);
  const changelog = read("CHANGELOG.md");
  assert.match(changelog, /## \[0\.37\.0\] - 2026-12-22/);
  const decisions = read("DECISIONS.md");
  assert.match(decisions, /## D-0061:/);
  const spec06 = read("docs/spec/06-modules.md");
  assert.match(spec06, /`std::tls`/);
  const spec07 = read("docs/spec/07-toolchain.md");
  assert.match(spec07, /stdlib\/tls\.vel/);
  const spec13 = read("docs/spec/13-apps-and-stdlib.md");
  assert.match(spec13, /### TLS 1\.3 handshake layer/);
  const spec14 = read("docs/spec/14-cli-packages-and-native-stdlib.md");
  assert.match(spec14, /## `std\/tls`/);
  for (const f of ["06-modules.md", "07-toolchain.md", "13-apps-and-stdlib.md", "14-cli-packages-and-native-stdlib.md"]) {
    assert.equal(read(`docs/docs/spec/${f}`), read(`docs/spec/${f}`), `${f} mirror is current`);
  }
  const builtDataJs = read("docs/built-data.js");
  const builtData = JSON.parse(builtDataJs.slice(builtDataJs.indexOf("{"), builtDataJs.lastIndexOf(";")));
  assert.equal(builtData.version, "0.69.0");
  const cryptoEntry = builtData.entries.find((e: { id: string }) => e.id === "crypto");
  assert.ok(cryptoEntry && cryptoEntry.sources.some((s: { path: string }) => s.path === "stdlib/tls.vel"));
});
