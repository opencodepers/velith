// v0.39 tests: std/x509 certificates, SHA-384, RSA SHA-384/512, phone-width
// table guard, docs/tls.html#x509 and release metadata.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { buildNative, buildWasm, runWasmBytes } from "../src/driver.ts";

const root = fileURLToPath(new URL("../../", import.meta.url));
const read = (rel: string) => readFileSync(new URL(`../../${rel}`, import.meta.url), "utf8");
const hex = (rel: string) => readFileSync(new URL(`../../${rel}`, import.meta.url)).toString("hex");

test("v0.39 std/x509 parses and verifies the committed chain on native and Wasm", () => {
  const leaf = hex("testdata/x509/leaf.der");
  const intermediate = hex("testdata/x509/intermediate.der");
  const root = hex("testdata/x509/root.der");
  const source = `import std::x509 as x
import std::crypto as c

fn main() {
    let leaf = x::parse_der_certificate(c::hex_decode("${leaf}").unwrap()).unwrap()
    let inter = x::parse_der_certificate(c::hex_decode("${intermediate}").unwrap()).unwrap()
    let root = x::parse_der_certificate(c::hex_decode("${root}").unwrap()).unwrap()
    let store = x::load_trust_store_der(c::hex_decode("${root}").unwrap()).unwrap()
    let chain = x::verify_server_certificate([leaf, inter], store, "www.example.test", 1798761600, 0).unwrap()
    print("subject=" + leaf.subject)
    print("issuer=" + leaf.issuer)
    print("dns=" + leaf.dns_names[0] + "," + leaf.dns_names[1])
    print("valid=" + from_int(leaf.not_before) + ":" + from_int(leaf.not_after))
    print("sig=" + to_string(x::certificate_verify_signature_by(inter, leaf).unwrap()))
    print("chain=" + from_int(len(chain)) + ":" + chain[2].subject)
    print("ip=" + to_string(x::match_ip_address(leaf, x::parse_ipv4("127.0.0.1").unwrap()).unwrap()))
    print("wild=" + to_string(x::match_hostname(leaf, "API.EXAMPLE.TEST").unwrap()))
    print("bad=" + to_string(x::match_hostname(leaf, "a.b.example.test").unwrap()))
    print("sha384=" + c::sha384_hex("abc"))
}
`;
  const dir = mkdtempSync(path.join(tmpdir(), "velith-v039-x509-"));
  try {
    const exe = path.join(dir, process.platform === "win32" ? "x509.exe" : "x509");
    buildNative("v039_x509.vel", source, exe);
    const r = spawnSync(exe, [], { encoding: "utf8", timeout: 60000 });
    if (r.error) throw r.error;
    assert.equal(r.stderr, "");
    assert.equal(r.status, 0);
    const expected = [
      "subject=CN=example.test, O=Velith Test",
      "issuer=CN=Velith Test Intermediate CA, O=Velith Test",
      "dns=example.test,www.example.test",
      "valid=1797940516:2113300516",
      "sig=true",
      "chain=3:CN=Velith Test Root CA, O=Velith Test",
      "ip=true",
      "wild=true",
      "bad=false",
      "sha384=cb00753f45a35e8bb5a03d699ac65007272c32ab0eded1631a8b605a43ff5bed8086072ba1e7cc2358baeca134c825a7",
    ].join("\n");
    assert.equal(r.stdout.trim(), expected);
    const bytes = buildWasm("v039_x509.vel", source);
    const out: string[] = [];
    runWasmBytes(bytes, (_kind: string, text: string) => out.push(text));
    assert.equal(out.join("\n").trim(), expected);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("v0.39 x509 docs, table guard, tracking, tests and spec are wired", () => {
  const pkg = JSON.parse(read("compiler/package.json"));
  assert.equal(pkg.version, "0.75.0");
  assert.equal(pkg.scripts["test:x509"], "node ../scripts/test_x509.mjs");
  assert.match(pkg.scripts.test, /test_x509\.mjs/);

  for (const file of [
    "stdlib/x509.vel", "scripts/test_x509.mjs", "testdata/x509/README.md",
    "testdata/x509/generate.sh", "testdata/x509/root.pem", "testdata/x509/leaf.der",
    "testdata/x509/real-isrg-root-x1.der", "compiler/tests/v039.test.ts",
  ]) {
    assert.ok(existsSync(fileURLToPath(new URL(`../../${file}`, import.meta.url))), `${file} exists`);
  }
  const x509 = read("stdlib/x509.vel");
  for (const name of [
    "der_read_tlv", "der_validate", "parse_der_certificate", "parse_der_certificate_hex",
    "certificate_verify_signature", "certificate_verify_signature_by",
    "certificate_valid_at", "match_hostname", "match_ip_address", "parse_ipv4",
    "load_trust_store_pem", "load_trust_store_der", "verify_certificate_chain",
    "verify_server_certificate",
  ]) {
    assert.ok(x509.includes(`fn ${name}(`), `stdlib/x509.vel defines ${name}`);
  }
  assert.ok(!x509.includes("std::http") && !x509.includes("std::net"), "x509 stays free of network modules");
  const cmp = read("stdlib/crypto.vel");
  assert.ok(cmp.includes("fn sha384(") && cmp.includes("fn sha384_hex("), "crypto adds SHA-384");
  const sig = read("stdlib/sig.vel");
  assert.ok(sig.includes("fn rsa_pkcs1_verify_sha384(") && sig.includes("fn rsa_pkcs1_verify_sha512("), "sig adds RSA SHA-384/512");
  const modules = read("compiler/src/modules.ts");
  assert.ok(modules.includes('"x509"'), "x509 in STDLIB_NAMES");
  const analysis = read("compiler/src/analysis.ts");
  assert.ok(analysis.includes('"x509"') && analysis.includes("stdlib/${mod}.vel"), "x509 registered in analysis");

  const css = read("docs/style.css");
  assert.ok(css.includes(".table-wrap{") || css.includes(".table-wrap {"), "style.css defines .table-wrap");
  assert.ok(css.includes(".table-wrap:focus-visible"), "table-wrap has focus ring");
  const signatures = read("docs/signatures.html");
  assert.equal((signatures.match(/class="table-wrap" tabindex="0" role="region"/g) ?? []).length, 2, "both signature tables are focusable regions");
  const checkSite = read("scripts/check_site.mjs");
  for (const needle of ["table-wrap", "overflow-x", "390", "scroll"]) {
    assert.ok(checkSite.includes(needle), `check_site guards tables (${needle})`);
  }
  const design = read("docs/design-system.html");
  assert.ok(design.includes("money-table-wrap") || design.includes("table-wrap"), "design-system table wrapped");

  const tls = read("docs/tls.html");
  for (const needle of ["id=\"x509\"", "X.509", "std/x509", "testdata/x509", "313", "ISRG Root X1", "CRL/OCSP"]) {
    assert.ok(tls.includes(needle), `tls.html contains ${needle}`);
  }
  const signaturesPage = read("docs/signatures.html");
  for (const needle of ["v0.39.0", "std/x509", "313"]) {
    assert.ok(signaturesPage.includes(needle), `signatures.html contains ${needle}`);
  }
  const cryptoHtml = read("docs/crypto.html");
  assert.ok(cryptoHtml.includes("Handshake certificate wiring now exists in std/tls_client"), "crypto.html lists handshake certificate wiring");
  assert.ok(cryptoHtml.includes("SHA-384"), "crypto.html mentions SHA-384");
  const index = read("docs/index.html");
  assert.ok(index.includes("tls.html#x509"), "index rail links tls.html#x509");

  const readme = read("README.md");
  for (const needle of ["v0.41.0", "std/x509", "test:x509", "313", "SHA-384", "rsa_pkcs1_verify_sha384"]) {
    assert.ok(readme.includes(needle), `README contains ${needle}`);
  }
  const changelog = read("CHANGELOG.md");
  assert.match(changelog, /## \[0\.39\.0\] - 2026-12-22/);
  assert.ok(changelog.includes("std/x509") && changelog.includes(".table-wrap"));
  const decisions = read("DECISIONS.md");
  assert.match(decisions, /## D-0063:/);
  assert.ok(decisions.indexOf("## D-0063:") < decisions.indexOf("## D-0062:"));
  assert.match(read("TASKS.md"), /v0\.39\.0 X\.509 certificates and phone-width table fix/);
  assert.match(read("PROGRESS.md"), /v0\.39\.0: X\.509 certificates and phone-width table fix/);

  const spec06 = read("docs/spec/06-modules.md");
  assert.match(spec06, /`std::x509`/);
  const spec07 = read("docs/spec/07-toolchain.md");
  assert.match(spec07, /stdlib\/x509\.vel/);
  const spec13 = read("docs/spec/13-apps-and-stdlib.md");
  assert.match(spec13, /### X\.509 certificates \(`std::x509`/);
  const spec14 = read("docs/spec/14-cli-packages-and-native-stdlib.md");
  assert.match(spec14, /## `std\/x509`/);
  for (const f of ["06-modules.md", "07-toolchain.md", "13-apps-and-stdlib.md", "14-cli-packages-and-native-stdlib.md"]) {
    assert.equal(read(`docs/docs/spec/${f}`), read(`docs/spec/${f}`), `${f} mirror is current`);
  }
  const builtDataJs = read("docs/built-data.js");
  const builtData = JSON.parse(builtDataJs.slice(builtDataJs.indexOf("{"), builtDataJs.lastIndexOf(";")));
  assert.equal(builtData.version, "0.75.0");
  const cryptoEntry = builtData.entries.find((e: { id: string }) => e.id === "crypto");
  assert.ok(cryptoEntry && cryptoEntry.sources.some((s: { path: string }) => s.path === "stdlib/x509.vel"));
  assert.ok(cryptoEntry && cryptoEntry.sources.some((s: { path: string }) => s.path === "scripts/test_x509.mjs"));
});
