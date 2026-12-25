import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { CompileError, formatDiagnostic } from "../src/diagnostics.ts";
import { buildWasm } from "../src/driver.ts";

const root = fileURLToPath(new URL("../../", import.meta.url));
const read = (p: string) => readFileSync(new URL(`../../${p}`, import.meta.url), "utf8");

test("v0.41 HTTPS module, CA bundle, TLS gaps and Wasm E0401 are wired", () => {
  for (const rel of [
    "stdlib/ca-bundle.pem",
    "scripts/update_ca_bundle.mjs",
    "scripts/test_https.mjs",
    "examples/https-get/main.vel",
    "examples/https-get/transcript.txt",
    "docs/https.html",
  ]) {
    assert.ok(existsSync(fileURLToPath(new URL(`../../${rel}`, import.meta.url))), `${rel} exists`);
  }
  const http = read("stdlib/http.vel");
  for (const name of ["HttpsUrl", "HttpsOptions"]) {
    assert.ok(http.includes(`struct ${name}`), `stdlib/http.vel has struct ${name}`);
  }
  for (const name of [
    "https_parse_url", "https_default_trust_store",
    "https_resolve_trust", "https_options", "https_options_default",
    "https_with_timeout", "https_with_redirects", "https_with_max_response_bytes",
    "https_with_user_agent", "https_with_pin", "https_options_post",
    "https_check_pin", "https_validate_options", "https_build_request", "https_read_response",
    "https_single", "https_request", "https_get", "https_get_default", "https_get_pinned",
    "https_get_default_pinned", "https_post", "https_post_default",
  ]) {
    assert.match(http, new RegExp(`fn ${name}\\(`), `stdlib/http.vel has ${name}`);
  }
  for (const needle of [
    "VELITH_CA_BUNDLE", "stdlib/ca-bundle.pem", "../stdlib/ca-bundle.pem", "../../stdlib/ca-bundle.pem",
    "ca-bundle.pem", "https: trust store is empty", "HTTPS downgrade", "pin mismatch",
    "Transfer-Encoding", "chunked", "response too large", "request body too large",
    "max_redirects", "max_response_bytes", "timeout_ms", "Content-Length",
    "final_url", "redirects", "cipher_suite", "cert_subject", "cert_issuer", "chain_length",
    "cert_sha256", "spki_sha256", "bytes_sent", "bytes_received", "elapsed_ms",
    "tls_client_connect",
  ]) {
    assert.ok(http.includes(needle), `stdlib/http.vel contains ${needle}`);
  }
  assert.ok(!/-----BEGIN CERTIFICATE-----[A-Za-z0-9+/=]{50}/.test(http), "stdlib/http.vel has no hardcoded roots");
  assert.ok(!/https_get\s*\([^)]*verify/i.test(http), "no verify-disable parameter on https_get");

  const client = read("stdlib/tls_client.vel");
  for (const needle of [
    "tls_client_group_secp256r1", "p256_ecdh", "tls_client_key_update",
    "tls_client_key_updates_sent", "tls_client_key_updates_received",
    "tls_client_set_rekey_limit", "tls_client_rekey_limit",
    "record_state_rotate", "rekey", "16777216",
  ]) {
    assert.ok(client.includes(needle), `stdlib/tls_client.vel contains ${needle}`);
  }
  const tls = read("stdlib/tls.vel");
  assert.match(tls, /fn update_traffic_secret\(/);
  assert.match(tls, /fn record_state_rotate\(/);
  const x509 = read("stdlib/x509.vel");
  for (const needle of ["spki_der", "p384", "ecdsa-with-SHA384", "ecdsa-with-SHA512"]) {
    assert.ok(x509.includes(needle), `stdlib/x509.vel contains ${needle}`);
  }
  const sig = read("stdlib/sig.vel");
  assert.match(sig, /fn ecdsa_p384_verify_digest\(/);

  const bundle = read("stdlib/ca-bundle.pem");
  assert.ok(bundle.includes("https://curl.se/ca/cacert.pem"), "bundle header records the source");
  assert.match(bundle, /Thu Dec\s+3 04:12:02 2026 GMT/, "bundle header records the Mozilla data date");
  assert.ok(bundle.includes("2026-12-22"), "bundle header records the fetch date");
  assert.ok(bundle.includes("update_ca_bundle.mjs"), "bundle header records the generator");
  const certCount = (bundle.match(/-----BEGIN CERTIFICATE-----/g) || []).length;
  assert.equal(certCount, 113, "bundle has 113 real certificates");
  const generator = read("scripts/update_ca_bundle.mjs");
  assert.ok(generator.includes("https://curl.se/ca/cacert.pem"), "generator downloads the curl CA bundle");

  const cli = read("compiler/src/cli.ts");
  assert.ok(cli.includes("programArgs"), "CLI passes extra positionals as programArgs");
  const wasmSrc = `import std::http as http\n\nfn main() {\n    let result = http::https_get_default("https://example.com/")\n    match result {\n        Result::Ok(_) => print("ok"),\n        Result::Err(message) => print(message),\n    }\n}\n`;
  try {
    buildWasm("v041_https_wasm.vel", wasmSrc);
    assert.fail("Wasm should refuse TLS networking in std/http");
  } catch (e) {
    assert.ok(e instanceof CompileError, "Wasm failure is a CompileError");
    assert.equal(e.diag.code, "E0401");
    const text = formatDiagnostic(e.diag, wasmSrc);
    assert.match(text, /TLS networking and std\/net need the native target/);
  }
});

test("v0.41 https page, CLI transcript, live suite, docs and spec are wired", () => {
  const pkg = JSON.parse(read("compiler/package.json"));
  assert.equal(pkg.version, "0.82.0");
  assert.equal(pkg.scripts["test:https"], "node ../scripts/test_https.mjs");
  assert.match(pkg.scripts.test, /test_https\.mjs/);

  const https = read("docs/https.html");
  for (const needle of [
    'class="rail"', "style.css", "stdlib/http.vel", "stdlib/tls_client.vel", "stdlib/ca-bundle.pem",
    "scripts/update_ca_bundle.mjs", "scripts/test_https.mjs", "examples/https-get/main.vel",
    "https://github.com/opencodepers/velith/blob/main/examples/https-get/transcript.txt",
    "curl.se/ca/cacert.pem", "Thu Dec 3 04:12:02 2026 GMT", "2026-12-22", "113",
    "VELITH_CA_BUNDLE", "https_get", "https_get_default", "https_with_pin", "https_request", "https_post",
    "--pin-spki", "pin mismatch", "HTTPS downgrade", "Example Domain", "api.github.com",
    "expired.badssl.com", "wrong.host.badssl.com", "self-signed.badssl.com",
    "untrusted-root.badssl.com", "tls-v1-2.badssl.com", "handshake_failure",
    "no HTTP/2", "no P-384/P-521", "no revocation", "no IPv6 host names",
    "no proxy support", "no cookie jar", "npm run test:https", "--skip-network",
    "VELITH_SKIP_NETWORK", "KeyUpdate", "HelloRetryRequest", "P-256",
    'href="tls.html"', 'href="index.html"',
  ]) {
    assert.ok(https.includes(needle), `docs/https.html contains ${needle}`);
  }
  for (const file of ["docs/index.html", "docs/tls.html"]) {
    assert.ok(read(file).includes('href="https.html"'), `${file} links https.html`);
  }
  const transcript = read("examples/https-get/transcript.txt");
  for (const needle of [
    "velith run examples/https-get/main.vel", "https://example.com/", "status: 200",
    "Example Domain", "https://api.github.com/zen", "Accessible for all.",
    "expired.badssl.com", "self-signed.badssl.com", "untrusted-root.badssl.com",
    "https-get: error:", "certificate pin mismatch", "--pin-spki",
  ]) {
    assert.ok(transcript.includes(needle), `transcript contains ${needle}`);
  }
  const refusalLines = (transcript.match(/https-get: error:/g) || []).length;
  assert.ok(refusalLines >= 2, "transcript shows at least two refusals");

  const script = read("scripts/test_https.mjs");
  for (const needle of [
    "https://example.com/", "Example Domain", "https://jsonplaceholder.typicode.com/todos/1", "JSON.parse",
    "stream/1", "redirect/2", "expired.badssl.com", "wrong.host.badssl.com",
    "self-signed.badssl.com", "untrusted-root.badssl.com", "tls-v1-2.badssl.com",
    "--skip-network", "--offline", "VELITH_SKIP_NETWORK", "VELITH_SKIP_HTTPS_NETWORK",
    "SKIPPED", "SKIP", "Suite/Group", "Cert subject", "Chain", "Bytes", "Time",
    "https_get", "--pin-spki", "empty trust", "downgrade",
  ]) {
    assert.ok(script.includes(needle), `test_https.mjs contains ${needle}`);
  }
  const offline = spawnSync(process.execPath, ["scripts/test_https.mjs", "--skip-network"], {
    cwd: root,
    encoding: "utf8",
    env: { ...process.env, VELITH_WASM_ONLY: "" },
  });
  assert.equal(offline.status, 0, "offline test:https exits 0");
  assert.match(offline.stdout, /SKIPPED/);
  assert.match(offline.stdout, /no live checks were run/);

  const readme = read("README.md");
  for (const needle of [
    "v0.41.0", "HTTPS client (v0.41)", "https_get(url,", "https_get_default(url)",
    "https_with_pin", "ca-bundle.pem", "113", "update_ca_bundle.mjs", "VELITH_CA_BUNDLE",
    "scripts/test_https.mjs", "test:https", "examples/https-get/transcript.txt", "docs/https.html",
    "P-256", "HelloRetryRequest", "KeyUpdate", "2^24.5", "no HTTP/2", "no P-384/P-521",
    "no revocation (CRL/OCSP)", "no IPv6 host names", "no proxy support", "no cookie jar",
    "no option to disable certificate checks",
  ]) {
    assert.ok(readme.toLowerCase().includes(needle.toLowerCase()), `README contains ${needle}`);
  }
  assert.match(read("CHANGELOG.md"), /## \[0\.41\.0\] - 2026-12-22/);
  for (const needle of ["https_get_default", "ca-bundle.pem", "test:https", "KeyUpdate", "D-0065", "0.41.0"]) {
    assert.ok(read("CHANGELOG.md").includes(needle), `CHANGELOG contains ${needle}`);
  }
  const tasks = read("TASKS.md");
  assert.ok(tasks.includes("Release v0.41.0"), "TASKS records Release v0.41.0");
  assert.ok(tasks.includes("v0.41.0 HTTPS client"), "TASKS records v0.41 work");
  const progress = read("PROGRESS.md");
  assert.ok(progress.includes("Last update: 2026-12-25 (v0.82.0)"));
  assert.ok(progress.includes("v0.41.0: real HTTPS"));
  const decisions = read("DECISIONS.md");
  assert.match(decisions, /## D-0065: HTTPS in std\/http/);
  assert.ok(decisions.indexOf("## D-0065:") < decisions.indexOf("## D-0064:"));
  const builtData = read("docs/built-data.js");
  assert.ok(builtData.includes("0.82.0"), "built-data version is 0.48.0");
  assert.ok(builtData.includes("stdlib/ca-bundle.pem") && builtData.includes("scripts/test_https.mjs"));
  for (const [fn, needles] of Object.entries({
    "06-modules.md": ["https_get_default", "ca-bundle.pem", "test:https", "no HTTP/2"],
    "07-toolchain.md": ["test:https", "update_ca_bundle.mjs", "252 checks", "programArgs"],
    "13-apps-and-stdlib.md": ["https_get", "ca-bundle.pem", "KeyUpdate", "no cookie jar"],
    "14-cli-packages-and-native-stdlib.md": ["std/http", "E0401", "examples/https-get", "no HTTP/2"],
  })) {
    const spec = read(`docs/spec/${fn}`);
    for (const needle of needles) assert.ok(spec.includes(needle), `spec ${fn} contains ${needle}`);
    assert.equal(read(`docs/docs/spec/${fn}`), spec, `mirrored spec ${fn} is identical`);
  }
});
