import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync, statSync } from "node:fs";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../../", import.meta.url));
const read = (p: string) => readFileSync(new URL(`../../${p}`, import.meta.url), "utf8");

test("v0.43 keep-alive, velith serve and code-block fix are wired", () => {
  for (const rel of [
    "compiler/src/serve.ts",
    "scripts/test_serve.mjs",
    "examples/serve-site/index.html",
    "examples/serve-site/style.css",
    "examples/serve-site/app.js",
    "examples/serve-site/logo.svg",
    "examples/serve-site/tiny.wasm",
    "examples/serve-site/404.html",
    "examples/serve-site/transcript.txt",
    "docs/serve.html",
    "docs/assets/serve-local-https.png",
    "docs/spec/20-static-file-server.md",
    "docs/docs/spec/20-static-file-server.md",
  ]) {
    assert.ok(existsSync(fileURLToPath(new URL(`../../${rel}`, import.meta.url))), `${rel} exists`);
  }
  assert.ok(statSync(fileURLToPath(new URL("../../docs/assets/serve-local-https.png", import.meta.url))).size > 10000, "screenshot is a real image");

  const http = read("stdlib/http.vel");
  for (const name of [
    "server_once",
    "https_server_once",
    "serialize_response_mode",
    "request_wants_keep_alive",
    "plain_handle_buffer",
    "https_handle_buffer",
  ]) {
    assert.match(http, new RegExp(`fn ${name}\\(`), `stdlib/http.vel has ${name}`);
  }
  for (const needle of [
    "keep_alive: true",
    "keep_alive: false",
    "connection: keep-alive",
    "connection: close",
    "transfer-encoding: chunked",
    "malformed request",
    "net::interrupted",
    "shutting down on signal",
  ]) {
    assert.ok(http.includes(needle), `stdlib/http.vel contains ${needle}`);
  }

  const net = read("compiler/src/net.ts");
  assert.ok(net.includes("interrupted"), "compiler/src/net.ts registers net::interrupted");
  const runtime = read("compiler/src/c_runtime.ts");
  for (const needle of ["SIGINT", "SIGTERM", "vel_net_interrupted", "EINTR"]) {
    assert.ok(runtime.includes(needle), `c_runtime.ts contains ${needle}`);
  }
  const cli = read("compiler/src/cli.ts");
  for (const needle of ["runServe", "serve.ts", "serve", "--port", "--tls", "--no-index", "--cors", "--quiet"]) {
    assert.ok(cli.includes(needle), `cli.ts wires ${needle}`);
  }
  const serve = read("compiler/src/serve.ts");
  const serveLower = serve.toLowerCase();
  for (const needle of [
    "gzip",
    "keepalivetimeout = 5000",
    "badpathreason",
    "%2e",
    "content-range",
    "if-none-match",
    "if-modified-since",
    "vary",
    "accept-encoding",
    "gzip=",
    "trust it locally: curl --cacert",
    "sigint",
    "closeallconnections",
    "generateselfsignedcert",
  ]) {
    assert.ok(serveLower.includes(needle), `serve.ts contains ${needle}`);
  }
  const pkg = JSON.parse(read("compiler/package.json"));
  assert.equal(pkg.version, "0.82.0");
  assert.ok(pkg.scripts["test:serve"] === "node ../scripts/test_serve.mjs", "package.json has test:serve");
  assert.ok(pkg.scripts.test.includes("test_serve.mjs"), "npm test includes test_serve.mjs");
  const driver = read("compiler/src/driver.ts");
  assert.ok(driver.includes('VERSION = "0.82.0"'), "driver VERSION is 0.48.0");

  const style = read("docs/style.css");
  assert.ok(style.includes(".tool-page .code-block code"), "style.css has a more specific code-block code colour");
  assert.ok(/\.tool-page \.code-block code\{color:var\(--vel-code-fg\)\}/.test(style), "style.css uses the themed code text colour token");
  const tokens = read("docs/tokens.css");
  assert.ok(tokens.includes("--v-color-light-surface:#F5F6F8") && tokens.includes("--v-color-code:#DDE1E8"), "tokens.css defines the light code text and background tokens");
  const checkSite = read("scripts/check_site.mjs");
  for (const needle of ["contrastRatio", "codeBlockContrast", "4.5"]) {
    assert.ok(checkSite.includes(needle), `check_site.mjs contains ${needle}`);
  }

  const servePage = read("docs/serve.html");
  for (const needle of [
    "v0.82.0",
    "velith serve . --port 8443 --tls --gzip",
    "--no-index",
    "--cors",
    "keep-alive",
    "server_once",
    "https_server_once",
    "%2e%2e",
    "Content-Range",
    "Vary: Accept-Encoding",
    "assets/serve-local-https.png",
    "What it is NOT",
    "Local only",
    "No ACME",
    "No HTTP/2",
    "No compression for ranges",
    "No caching proxy",
    "No virtual hosts",
    "No CGI",
    "No process manager",
    "Single-threaded",
    "No directory listing",
    "No auth",
  ]) {
    assert.ok(servePage.includes(needle), `docs/serve.html contains ${needle}`);
  }
  for (const rel of ["docs/https-server.html", "docs/https.html", "docs/index.html", "docs/server.html", "docs/tls.html"]) {
    assert.ok(read(rel).includes("serve.html"), `${rel} links serve.html`);
  }
  const hs = read("docs/https-server.html");
  assert.ok(hs.includes("v0.82.0"), "https-server page is v0.48.0");
  assert.ok(hs.includes("Keep-alive is the default now"), "https-server page explains keep-alive");
  assert.ok(!hs.includes("one request per connection, blocking connections"), "https-server page no longer says one request per connection");

  const transcript = read("examples/serve-site/transcript.txt");
  for (const needle of [
    "2026-12-22",
    "generated certificate .velith/cert.pem",
    "leaf SHA-256 fingerprint:",
    "curl --cacert .velith/cert.pem https://localhost:8443/",
    "ALPN: server accepted http/1.1",
    "using HTTP/1.x",
    "Connection: keep-alive",
    "HTTP/1.1 304 Not Modified",
    "HTTP/1.1 206 Partial Content",
    "bytes 0-99/1448",
    "400 bad request:",
    "gzip=1448->781 (46% saved)",
    "SIGINT",
  ]) {
    assert.ok(transcript.includes(needle), `transcript contains ${needle}`);
  }

  const readme = read("README.md");
  assert.ok(readme.includes("v0.82.0"), "README is v0.48.0");
  assert.ok(readme.includes("velith serve") && readme.includes("127 checks"), "README documents velith serve and tests");
  const changelog = read("CHANGELOG.md");
  assert.ok(changelog.includes("## [0.43.0] - 2026-12-22"), "CHANGELOG has 0.43.0 section");
  const tasks = read("TASKS.md");
  assert.ok(tasks.includes("v0.43.0 keep-alive"), "TASKS records v0.43 work");
  assert.ok(tasks.includes("Release v0.43.0"), "TASKS records Release v0.43.0");
  const progress = read("PROGRESS.md");
  assert.ok(progress.includes("Last update: 2026-12-25 (v0.82.0)"), "PROGRESS is v0.44.0");
  assert.ok(progress.includes("v0.43.0: keep-alive"), "PROGRESS records v0.43 work");
  const decisions = read("DECISIONS.md");
  assert.ok(decisions.includes("## D-0067:"), "DECISIONS records D-0067");
  assert.ok(decisions.includes("## D-0066:"), "DECISIONS keeps D-0066");

  const specChecks: Record<string, string[]> = {
    "06-modules.md": ["interrupted()", "keep-alive by default since v0.43", "server_once"],
    "07-toolchain.md": ["Keep-alive and `velith serve` (v0.43.0", "E0401", "127 checks"],
    "13-apps-and-stdlib.md": ["Keep-alive, `velith serve` and path safety (v0.43.0", "%2e%2e", "127 checks"],
    "14-cli-packages-and-native-stdlib.md": ["Keep-alive and `velith serve` (v0.43.0", "No ACME", "127 checks"],
    "19-issuing-certificates.md": ["velith serve --tls", "leaf SHA-256"],
    "20-static-file-server.md": ["No HTTP/2", "No ACME", "single-threaded event/poll loop", "No directory listing", "No auth", "127"],
    "README.md": ["20-static-file-server.md"],
  };
  for (const [file, needles] of Object.entries(specChecks)) {
    const main = read(`docs/spec/${file}`);
    const mirror = read(`docs/docs/spec/${file}`);
    assert.equal(main, mirror, `${file} mirror matches`);
    const mainLower = main.toLowerCase();
    for (const needle of needles) {
      assert.ok(mainLower.includes(needle.toLowerCase()), `${file} contains ${needle}`);
    }
  }

  const builtData = read("docs/built-data.js");
  assert.ok(builtData.includes("0.82.0"), "built-data.js version is 0.48.0");
  const start = read("docs/start.html");
  assert.ok(start.includes("v0.82.0"), "start page is v0.48.0");

  // The CLI rejects the Wasm target for serve with E0401.
  const serveWasm = spawnSync(process.execPath, ["compiler/src/cli.ts", "serve", "--wasm", root], { cwd: root, encoding: "utf8", timeout: 15000 });
  assert.notEqual(serveWasm.status, 0, "serve --wasm exits non-zero");
  assert.ok(serveWasm.stderr.includes("E0401"), "serve --wasm reports E0401");
  assert.ok(serveWasm.stderr.includes("native"), "E0401 explains serve is native only");

  // The generated CSS check is wired and no temp old screenshots remain.
  const cliCheck = spawnSync(process.execPath, ["scripts/check_site.mjs"], { cwd: root, encoding: "utf8", timeout: 120000 });
  assert.equal(cliCheck.status, 0, cliCheck.stderr || cliCheck.stdout);
});
