import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import { fileURLToPath } from "node:url";

const read = (p: string) => readFileSync(new URL(`../../${p}`, import.meta.url), "utf8");

test("v0.40 tls_client module, byte-safe net builtins and Wasm E0401 are wired", () => {
  assert.ok(existsSync(fileURLToPath(new URL("../../stdlib/tls_client.vel", import.meta.url))), "stdlib/tls_client.vel exists");
  assert.ok(existsSync(fileURLToPath(new URL("../../scripts/test_tls_client.mjs", import.meta.url))), "scripts/test_tls_client.mjs exists");
  assert.ok(existsSync(fileURLToPath(new URL("../../examples/tls-client/transcript.txt", import.meta.url))), "examples/tls-client/transcript.txt exists");
  const client = read("stdlib/tls_client.vel");
  for (const name of ["TlsClientOptions", "TlsClientConnection"]) {
    assert.ok(client.includes(`struct ${name}`), `stdlib/tls_client.vel has struct ${name}`);
  }
  for (const name of [
    "tls_client_options", "tls_client_connect",
    "tls_client_send", "tls_client_send_text", "tls_client_read", "tls_client_receive",
    "tls_client_read_to_close", "tls_client_close", "tls_client_peer_closed",
    "tls_client_records_sent", "tls_client_records_received", "tls_client_scheme_name",
  ]) {
    assert.match(client, new RegExp(`fn ${name}\\(`), `stdlib/tls_client.vel has ${name}`);
  }
  for (const imp of ["import std::net", "import std::crypto", "import std::tls", "import std::sig", "import std::x509"]) {
    assert.ok(client.includes(imp), `tls_client imports ${imp}`);
  }
  for (const needle of [
    "772", "4865", "1027, 2055, 2052, 1025",
    "verify_certificate_chain", "match_hostname", "match_ip_address", "verify_dispatched", "server_certificate_verify_input",
    "read_bytes", "write_all_bytes", "close_notify", "HelloRetryRequest", "KeyUpdate",
    "server certificate does not match", "trust store is empty",
  ]) {
    assert.ok(client.includes(needle), `tls_client contains ${needle}`);
  }
  const net = read("compiler/src/net.ts");
  const runtime = read("compiler/src/c_runtime.ts");
  const codegen = read("compiler/src/codegen_c.ts");
  const wasm = read("compiler/src/codegen_wasm.ts");
  assert.ok(net.includes("read_bytes") && net.includes("write_all_bytes"), "net.ts declares byte-safe functions");
  assert.ok(runtime.includes("vel_net_read_bytes") && runtime.includes("vel_net_write_all_bytes"), "runtime implements byte-safe net IO");
  assert.ok(codegen.includes('op === "read_bytes"') && codegen.includes('op === "write_all_bytes"'), "C codegen exposes byte-safe net IO");
  assert.ok(wasm.includes("TLS networking and std/net need the native target"), "Wasm E0401 mentions TLS networking");
  const modules = read("compiler/src/modules.ts");
  assert.ok(modules.includes('"tls_client"'), "stdlib module list includes tls_client");
  const analysis = read("compiler/src/analysis.ts");
  assert.ok(analysis.includes("tls_client"), "analysis knows tls_client");
});

test("v0.40 client interop script, transcript and docs are wired", () => {
  const pkg = JSON.parse(read("compiler/package.json"));
  assert.equal(pkg.version, "0.40.0");
  assert.equal(pkg.scripts["test:tlsclient"], "node ../scripts/test_tls_client.mjs");
  assert.match(pkg.scripts.test, /test_tls_client\.mjs/);
  assert.equal(pkg.scripts["test:x509"], "node ../scripts/test_x509.mjs");

  const script = read("scripts/test_tls_client.mjs");
  for (const needle of [
    "tls.createServer", "minVersion", "TLSv1.3", "maxVersion", "ALPNProtocols", "http/1.1",
    "rsa_pss_rsae_sha256", "ecdsa_secp256r1_sha256", "ed25519", "trust store is empty",
    "does not match", "certificate expired", "protocol_version", "record authentication failed",
    "E0401", "VELITH_WASM_ONLY",
  ]) {
    assert.ok(script.includes(needle), `test_tls_client.mjs contains ${needle}`);
  }
  const transcript = read("examples/tls-client/transcript.txt");
  for (const needle of [
    "0x1301", "0x001d", "rsa_pss_rsae_sha256", "ecdsa_secp256r1_sha256", "ed25519",
    "CN=localhost", "CN=Velith Interop Intermediate", "HTTP/1.1 200 OK", "velith tls 1.3 interop ok",
    "records sent: 3", "records received: 10", "tampered encrypted Certificate record",
  ]) {
    assert.ok(transcript.includes(needle), `transcript contains ${needle}`);
  }
  const tlsHtml = read("docs/tls.html");
  for (const needle of [
    "id=\"client\"", "std/tls_client", "stdlib/tls_client.vel", "scripts/test_tls_client.mjs", "test:tlsclient",
    "152", "0x1301", "0x001d", "rsa_pss_rsae_sha256", "ecdsa_secp256r1_sha256", "ed25519",
    "CN=Velith Interop Intermediate", "velith tls 1.3 interop ok", "tampered Certificate",
    "NO https:// in std/http", "public internet server tests", "not a general-purpose TLS client",
    "P-384/P-521", "CRL", "OCSP", "KeyUpdate", "examples/tls-client/transcript.txt", "E0401",
  ]) {
    assert.ok(tlsHtml.includes(needle), `tls.html contains ${needle}`);
  }
  assert.ok(!tlsHtml.includes("not safe to connect anywhere yet"), "tls.html no longer says connecting is unsafe in general");
  const index = read("docs/index.html");
  assert.ok(index.includes("tls.html#client"), "index links the TLS 1.3 client section");
  for (const page of ["docs/crypto.html", "docs/signatures.html"]) {
    const html = read(page);
    assert.ok(html.includes("std/tls_client"), `${page} mentions std/tls_client`);
    assert.ok(html.includes("152"), `${page} mentions 152 checks`);
    assert.ok(html.includes("std/http") && html.includes("https://"), `${page} keeps the honest HTTPS limit`);
  }
  const builtData = read("docs/built-data.js");
  assert.ok(builtData.includes("0.40.0"), "built-data version is 0.40.0");
  assert.ok(builtData.includes("stdlib/tls_client.vel"), "built-data lists tls_client.vel");
  assert.ok(builtData.includes("live Node TLS 1.3 interop"), "built-data lists live interop feature");
});

test("v0.40 release metadata, README, CHANGELOG, tracking and spec are wired", () => {
  const readme = read("README.md");
  for (const needle of [
    "v0.40.0", "std/tls_client", "tls_client_options", "tls_client_connect",
    "TLS 1.3 client (v0.40)", "test:tlsclient", "152", "examples/tls-client/transcript.txt",
    "docs/tls.html#client", "read_bytes", "write_all_bytes", "E0401",
    "no tests against public internet servers yet", "no `https://` in `std/http`", "no CRL/OCSP",
    "no P-384/P-521", "KeyUpdate rotation", "no PSK resumption/0-RTT",
  ]) {
    assert.ok(readme.includes(needle), `README contains ${needle}`);
  }
  const changelog = read("CHANGELOG.md");
  assert.match(changelog, /## \[0\.40\.0\] - 2026-12-22/);
  for (const needle of ["std/tls_client", "test:tlsclient", "152", "read_bytes", "examples/tls-client/transcript.txt", "D-0064"]) {
    assert.ok(changelog.includes(needle), `CHANGELOG contains ${needle}`);
  }
  const tasks = read("TASKS.md");
  assert.match(tasks, /v0\.40\.0 TLS 1\.3 client/);
  assert.ok(tasks.includes("Release v0.40.0"));
  const progress = read("PROGRESS.md");
  assert.ok(progress.includes("Last update: 2026-12-22 (v0.40.0)"));
  assert.match(progress, /v0\.40\.0: real TLS 1\.3 client/);
  const decisions = read("DECISIONS.md");
  assert.match(decisions, /## D-0064: Real TLS 1\.3 client/);
  assert.ok(decisions.indexOf("## D-0064:") < decisions.indexOf("## D-0063:"));
  const spec06 = read("docs/spec/06-modules.md");
  assert.ok(spec06.includes("`std::tls_client`"), "spec 06 lists std::tls_client");
  assert.ok(spec06.includes("152 checks"), "spec 06 lists interop checks");
  const spec07 = read("docs/spec/07-toolchain.md");
  assert.ok(spec07.includes("stdlib/tls_client.vel") && spec07.includes("read_bytes"), "spec 07 lists client module and byte-safe net");
  const spec13 = read("docs/spec/13-apps-and-stdlib.md");
  assert.ok(spec13.includes("`std/tls_client`") && spec13.includes("tls_client_connect"), "spec 13 documents std/tls_client");
  const spec14 = read("docs/spec/14-cli-packages-and-native-stdlib.md");
  assert.ok(spec14.includes("`std/tls_client` is native only") && spec14.includes("read_bytes"), "spec 14 documents native client and byte-safe net");
  for (const fn of ["06-modules.md", "07-toolchain.md", "13-apps-and-stdlib.md", "14-cli-packages-and-native-stdlib.md"]) {
    assert.equal(read(`docs/docs/spec/${fn}`), read(`docs/spec/${fn}`), `mirrored spec ${fn} is identical`);
  }
});
