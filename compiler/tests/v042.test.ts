import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { X509Certificate } from "node:crypto";
import { existsSync, mkdtempSync, readFileSync, rmSync, statSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { CompileError, formatDiagnostic } from "../src/diagnostics.ts";
import { buildWasm } from "../src/driver.ts";

const root = fileURLToPath(new URL("../../", import.meta.url));
const read = (p: string) => readFileSync(new URL(`../../${p}`, import.meta.url), "utf8");

test("v0.42 TLS server, signing, HTTPS server and cert command are wired", () => {
  for (const rel of [
    "stdlib/tls_server.vel",
    "compiler/src/cert.ts",
    "scripts/test_tls_server.mjs",
    "examples/https-server/main.vel",
    "examples/https-server/cert.pem",
    "examples/https-server/key.pem",
    "examples/https-server/transcript.txt",
    "docs/https-server.html",
    "docs/spec/19-issuing-certificates.md",
  ]) {
    assert.ok(existsSync(fileURLToPath(new URL(`../../${rel}`, import.meta.url))), `${rel} exists`);
  }

  const sig = read("stdlib/sig.vel");
  for (const name of [
    "ed25519_public_from_private", "ed25519_sign", "ecdsa_p256_sign_digest_rs",
    "ecdsa_p256_sign_sha256", "ecdsa_p256_sign_digest", "sign_dispatched",
    "parse_private_key_der", "parse_private_key_pem", "private_key_to_pkcs8_pem",
    "private_key_matches_public",
  ]) {
    assert.match(sig, new RegExp(`fn ${name}\\(`), `stdlib/sig.vel has ${name}`);
  }
  for (const needle of ["PrivateKey", "RFC 6979", "PKCS#8", "RSA private keys"]) {
    assert.ok(sig.toLowerCase().includes(needle.toLowerCase()), `stdlib/sig.vel contains ${needle}`);
  }

  const server = read("stdlib/tls_server.vel");
  for (const name of [
    "tls_server_credentials", "tls_server_load_credentials", "tls_server_accept",
    "tls_server_accept_paths", "tls_server_read", "tls_server_read_to_close",
    "tls_server_send", "tls_server_send_text", "tls_server_close", "tls_server_peer_closed",
    "tls_server_records_sent", "tls_server_records_received", "tls_server_key_update",
    "tls_server_key_updates_sent", "tls_server_key_updates_received",
    "tls_server_set_rekey_limit", "tls_server_rekey_limit",
  ]) {
    assert.match(server, new RegExp(`fn ${name}\\(`), `stdlib/tls_server.vel has ${name}`);
  }
  for (const needle of [
    "struct TlsServerConnection", "struct TlsServerCredentials", "HelloRetryRequest",
    "supported_versions", "key_share", "signature_algorithms", "ALPN", "http/1.1",
    "0x1301", "0x0403", "0x0807", "close_notify", "KeyUpdate", "renegotiation",
    "private key does not match the certificate public key", "server_name",
  ]) {
    assert.ok(server.includes(needle), `stdlib/tls_server.vel contains ${needle}`);
  }

  const http = read("stdlib/http.vel");
  for (const name of [
    "https_server", "https_serve", "https_serve_on",
  ]) {
    assert.match(http, new RegExp(`fn ${name}\\(`), `stdlib/http.vel has ${name}`);
  }
  assert.match(http, /fn \(s: HttpsServer\) route\(/);
  assert.match(http, /fn \(s: HttpsServer\) serve\(/);
  for (const needle of [
    "struct HttpsServer", "tls_server_load_credentials", "tls_server_accept",
    "tls_server_read", "tls_server_send", "tls_server_close", "max_open_connections",
    "connection_read_timeout_ms",
  ]) {
    assert.ok(http.includes(needle), `stdlib/http.vel contains ${needle}`);
  }

  const modules = read("compiler/src/modules.ts");
  assert.ok(modules.includes('"tls_server"'), "modules.ts registers tls_server");
  const analysis = read("compiler/src/analysis.ts");
  assert.ok(analysis.includes("tls_server"), "analysis.ts knows tls_server");
  const cli = read("compiler/src/cli.ts");
  assert.ok(cli.includes("cert.ts") && cli.includes('"cert"'), "cli.ts wires the cert command");

  const wasmSrc = 'import std::http as http\nfn handle(req: http::Request) -> http::Response {\n    let headers: Map<String, String> = Map::new()\n    return http::Response { status: 200, headers: headers, body: "no" }\n}\nfn main() {\n    let s = http::https_server("127.0.0.1", 8443, "cert.pem", "key.pem")\n    s.route("GET", "/", handle)\n    let r = s.serve()\n    print("unreachable")\n}\n';
  try {
    buildWasm("v042_https_server_wasm.vel", wasmSrc);
    assert.fail("Wasm should refuse the HTTPS server");
  } catch (e) {
    assert.ok(e instanceof CompileError, "Wasm failure is a CompileError");
    assert.equal(e.diag.code, "E0401");
    const text = formatDiagnostic(e.diag, wasmSrc);
    assert.match(text, /native/i);
  }
});

test("v0.42 velith cert writes valid local certificates and refuses unsafe overwrites", () => {
  const dir = mkdtempSync(join(tmpdir(), "velith-cert-test-"));
  try {
    const first = spawnSync(process.execPath, ["compiler/src/cli.ts", "cert", "self-signed", "--out", dir], { cwd: root, encoding: "utf8" });
    assert.equal(first.status, 0, first.stderr || first.stdout);
    assert.match(first.stdout, /wrote certificate:/);
    assert.match(first.stdout, /wrote private key:.*mode 600/);
    assert.match(first.stdout, /subject: CN=localhost/);
    assert.match(first.stdout, /SANs: localhost, 127\.0\.0\.1, ::1/);
    assert.match(first.stdout, /leaf SHA-256 fingerprint: ([0-9A-F]{2}:){31}[0-9A-F]{2}/);
    const certPath = join(dir, "cert.pem");
    const keyPath = join(dir, "key.pem");
    const keyMode = statSync(keyPath).mode & 0o777;
    assert.equal(keyMode, 0o600, "private key mode is 0600");
    const cert = new X509Certificate(readFileSync(certPath));
    assert.equal(cert.subject, "CN=localhost");
    assert.ok(cert.subjectAltName?.includes("DNS:localhost"));
    assert.ok(cert.subjectAltName?.includes("IP Address:127.0.0.1"));
    assert.ok(cert.subjectAltName?.includes("IP Address:0:0:0:0:0:0:0:1"));
    assert.ok(cert.ca === false, "certificate is not a CA");
    // Node exposes EKU OIDs in keyUsage/ext_key_usage; keyUsage digitalSignature
    // is checked in the raw DER extension (OID 2.5.29.15, critical, bit 0 set).
    assert.ok(cert.raw.includes(Buffer.from("0603551d0f0101ff040403020780", "hex")), "keyUsage digitalSignature is present");
    const legacy = cert.toLegacyObject();
    assert.ok(legacy.ext_key_usage?.includes("1.3.6.1.5.5.7.3.1"), "EKU serverAuth is present");
    const days = (Date.parse(cert.validTo) - Date.parse(cert.validFrom)) / 86400000;
    assert.ok(days > 29.9 && days < 30.1, "default validity is 30 days");
    assert.match(cert.fingerprint256, /^([0-9A-F]{2}:){31}[0-9A-F]{2}$/);
    assert.ok(first.stdout.toUpperCase().includes(cert.fingerprint256.toUpperCase()), "printed fingerprint matches cert");
    assert.match(readFileSync(keyPath, "utf8"), /-----BEGIN PRIVATE KEY-----/);

    const again = spawnSync(process.execPath, ["compiler/src/cli.ts", "cert", "self-signed", "--out", dir], { cwd: root, encoding: "utf8" });
    assert.notEqual(again.status, 0, "overwrite without --force fails");
    assert.match(again.stderr + again.stdout, /--force/);

    const forced = spawnSync(process.execPath, ["compiler/src/cli.ts", "cert", "self-signed", "--type", "ed25519", "--host", "dev.local", "--out", dir, "--force"], { cwd: root, encoding: "utf8" });
    assert.equal(forced.status, 0, forced.stderr || forced.stdout);
    assert.match(forced.stdout, /key type: ed25519/);
    assert.match(forced.stdout, /dev\.local/);
    const edCert = new X509Certificate(readFileSync(certPath));
    assert.ok(edCert.subjectAltName?.includes("DNS:dev.local"));
    assert.equal(edCert.publicKey.asymmetricKeyType, "ed25519");

    const wildcard = spawnSync(process.execPath, ["compiler/src/cli.ts", "cert", "self-signed", "--host", "*.example.com", "--out", dir, "--force"], { cwd: root, encoding: "utf8" });
    assert.notEqual(wildcard.status, 0, "wildcard host is refused");
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("v0.42 https-server page, example transcript, docs and spec are wired", () => {
  const pkg = JSON.parse(read("compiler/package.json"));
  assert.equal(pkg.version, "0.58.0");
  assert.equal(pkg.scripts["test:httpsserver"], "node ../scripts/test_tls_server.mjs");
  assert.match(pkg.scripts.test, /test_tls_server\.mjs/);

  const page = read("docs/https-server.html");
  for (const needle of [
    'class="rail"', "style.css", "stdlib/tls_server.vel", "stdlib/http.vel", "stdlib/sig.vel",
    "compiler/src/cert.ts", "scripts/test_tls_server.mjs", "examples/https-server/main.vel",
    "https://github.com/opencodepers/velith/blob/main/examples/https-server/transcript.txt",
    "velith cert self-signed", "velith run examples/https-server/main.vel",
    "curl --cacert cert.pem https://localhost:8443/",
    "macOS", "Windows", "Linux", "Keychain", "certutil", "update-ca-certificates", "update-ca-trust",
    "not public-internet hosting", "ACME", "client certificates", "HTTP/2", "session resumption",
    "OCSP stapling", "wildcard", "RSA signing is supported for certificate authentication", "self-signed", "other machines",
    "TLSv1.3", "CN=localhost", "73:83:CB:CB", "Hello over HTTPS from Velith", "self-signed certificate",
    "E0401", "77 checks", "WHAT IT IS NOT".toLowerCase(), "No ACME", "No HTTP/2",
  ]) {
    assert.ok(page.toLowerCase().includes(needle.toLowerCase()), `docs/https-server.html contains ${needle}`);
  }
  for (const needle of ["https-server.html"]) {
    assert.ok(read("docs/index.html").includes(needle), `index.html links ${needle}`);
    assert.ok(read("docs/https.html").includes(needle), `https.html links ${needle}`);
    assert.ok(read("docs/tls.html").includes(needle), `tls.html links ${needle}`);
  }
  assert.ok(read("docs/tls.html").includes("TLS 1.3 server"), "tls.html has the server section");
  assert.ok(read("docs/https.html").includes("https_server"), "https.html updates missing list with the server");

  const transcript = read("examples/https-server/transcript.txt");
  for (const needle of [
    "2026-12-22", "velith cert self-signed", "CN=localhost", "73:83:CB:CB", "TLSv1.3",
    "TLS_AES_128_GCM_SHA256", "HTTP/1.1 200 OK", "Hello over HTTPS from Velith",
    "protocol: TLSv1.3", "authorized: true", "self-signed certificate", "curl: (60)",
    "x25519", "73:83:CB:CB",
  ]) {
    assert.ok(transcript.toLowerCase().includes(needle.toLowerCase()), `transcript contains ${needle}`);
  }
  const testScript = read("scripts/test_tls_server.mjs");
  for (const needle of [
    "tls.connect", "KeyUpdate", "tampered", "Finished", "renegotiation", "HelloRetryRequest",
    "untrusted", "wrong hostname", "expired", "mismatch", "ALPN", "SNI", "131072", "40000",
    "E0401",
  ]) {
    assert.ok(testScript.includes(needle), `test_tls_server.mjs contains ${needle}`);
  }

  const readme = read("README.md").toLowerCase().replace(/\s+/g, " ");
  for (const needle of [
    "v0.42.0", "HTTPS server (v0.42)", "std/tls_server", "velith cert", "https_server",
    "test:httpsserver", "77 checks", "321 checks", "examples/https-server/transcript.txt",
    "docs/https-server.html", "superseded in v0.55: RSA signing, RSA certificates and RSA DKIM are supported",
    "no ACME", "no client certificates", "no HTTP/2", "no session resumption", "no OCSP stapling",
    "no wildcard issuance", "other machines will not trust",
  ]) {
    assert.ok(readme.includes(needle.toLowerCase()), `README contains ${needle}`);
  }
  const changelog = read("CHANGELOG.md");
  assert.match(changelog, /## \[0\.42\.0\] - 2026-12-22/);
  for (const needle of ["velith cert", "std/tls_server", "https_server", "test:httpsserver", "D-0066", "RSA PKCS#1 v1.5 SHA-256 signing is not implemented"]) {
    assert.ok(changelog.toLowerCase().includes(needle.toLowerCase()), `CHANGELOG contains ${needle}`);
  }
  const tasks = read("TASKS.md");
  assert.ok(tasks.includes("Release v0.42.0"), "TASKS records Release v0.42.0");
  assert.ok(tasks.includes("v0.42.0 HTTPS server"), "TASKS records v0.42 work");
  const progress = read("PROGRESS.md");
  assert.ok(progress.includes("Last update: 2026-12-23 (v0.58.0)"));
  assert.ok(progress.includes("v0.42.0: HTTPS server"));
  const decisions = read("DECISIONS.md");
  assert.match(decisions, /## D-0066: HTTPS server/);
  assert.ok(decisions.indexOf("## D-0066:") < decisions.indexOf("## D-0065:"));
  const builtData = read("docs/built-data.js");
  assert.ok(builtData.includes("0.58.0"), "built-data version is 0.48.0");

  for (const [fn, needles] of Object.entries({
    "06-modules.md": ["std::tls_server", "https_server", "321 checks", "rsa_sign_pkcs1_v1_5"],
    "07-toolchain.md": ["test_tls_server.mjs", "77 checks", "velith cert", "19-issuing-certificates.md"],
    "13-apps-and-stdlib.md": ["HTTPS server and signing (v0.42.0", "https_server", "transcript.txt", "self-signed localhost only"],
    "14-cli-packages-and-native-stdlib.md": ["HTTPS server, TLS server and cert command (v0.42.0", "velith cert", "77 checks", "key mode is `0600`"],
    "19-issuing-certificates.md": ["velith cert", "--force", "0600", "CA:false", "digitalSignature", "serverAuth", "RSA signing exists since v0.55"],
  })) {
    const spec = read(`docs/spec/${fn}`);
    for (const needle of needles) assert.ok(spec.toLowerCase().includes(needle.toLowerCase()), `spec ${fn} contains ${needle}`);
    assert.equal(read(`docs/docs/spec/${fn}`), spec, `mirrored spec ${fn} is identical`);
  }
  for (const fn of ["06-modules.md", "07-toolchain.md", "13-apps-and-stdlib.md", "14-cli-packages-and-native-stdlib.md", "README.md"]) {
    assert.equal(read(`docs/docs/spec/${fn}`), read(`docs/spec/${fn}`), `mirrored spec ${fn} is current`);
  }
});
