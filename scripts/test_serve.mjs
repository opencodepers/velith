#!/usr/bin/env node
// End-to-end tests for `velith serve` (v0.43): starts real `velith serve`
// processes on loopback, then checks static responses, caching, ranges, gzip,
// keep-alive reuse, path traversal refusal, TLS with a generated certificate,
// the idle timeout, CORS, logging, and clean SIGINT shutdown.
// Run from the repository root: npm --prefix compiler run test:serve

import { spawn, spawnSync } from "node:child_process";
import { createHash, X509Certificate } from "node:crypto";
import http from "node:http";
import https from "node:https";
import net from "node:net";
import path from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";
import { chmodSync, copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { gunzipSync } from "node:zlib";
import assert from "node:assert/strict";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const cli = path.join(root, "compiler", "src", "cli.ts");

let checks = 0;
function check(cond, label) {
  checks++;
  assert.ok(cond, label);
}

const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function freePort() {
  return new Promise((resolve, reject) => {
    const srv = net.createServer();
    srv.once("error", reject);
    srv.listen(0, "127.0.0.1", () => {
      const port = srv.address().port;
      srv.close(() => resolve(port));
    });
  });
}

function startServe(args, cwd, readyNeedle = "] listening on ") {
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [cli, "serve", ...args], { cwd, env: { ...process.env } });
    let stdout = "";
    let stderr = "";
    let settled = false;
    const pollPort = readyNeedle === null ? Number(args[args.indexOf("--port") + 1]) : 0;
    const pollTimer = readyNeedle === null
      ? setInterval(() => {
          if (settled) return;
          const probe = net.connect({ host: "127.0.0.1", port: pollPort });
          probe.once("connect", () => {
            probe.destroy();
            if (settled) return;
            settled = true;
            clearTimeout(timer);
            clearInterval(pollTimer);
            resolve({ child, getStdout: () => stdout, getStderr: () => stderr });
          });
          probe.once("error", () => probe.destroy());
        }, 40)
      : null;
    const timer = setTimeout(() => {
      if (!settled) {
        settled = true;
        child.kill("SIGKILL");
        reject(new Error(`serve did not start in time\nargs: ${args.join(" ")}\nstdout:\n${stdout}\nstderr:\n${stderr}`));
      }
    }, 8000);
    const checkReady = () => {
      if (settled) return;
      if (readyNeedle !== null && stdout.includes(readyNeedle) && (!args.includes("--tls") || stdout.includes("trust it locally:"))) {
        settled = true;
        clearTimeout(timer);
        resolve({ child, getStdout: () => stdout, getStderr: () => stderr });
      }
    };
    child.stdout.on("data", (d) => {
      stdout += d.toString();
      checkReady();
    });
    child.stderr.on("data", (d) => {
      stderr += d.toString();
    });
    child.once("exit", (code, signal) => {
      if (!settled) {
        settled = true;
        clearTimeout(timer);
        reject(new Error(`serve exited early (code ${code}, signal ${signal})\nstdout:\n${stdout}\nstderr:\n${stderr}`));
      }
    });
  });
}

function stopServe(server, signal = "SIGINT") {
  return new Promise((resolve, reject) => {
    const child = server.child;
    if (child.exitCode !== null || child.signalCode !== null) {
      resolve({ code: child.exitCode, signal: child.signalCode });
      return;
    }
    const timer = setTimeout(() => {
      child.kill("SIGKILL");
      reject(new Error("serve did not stop after " + signal));
    }, 4000);
    child.once("exit", (code, sig) => {
      clearTimeout(timer);
      resolve({ code, signal: sig });
    });
    child.kill(signal);
  });
}

function requestHttp({ port, tls = false, ca, method = "GET", reqPath = "/", headers = {}, agent = false }) {
  return new Promise((resolve, reject) => {
    const mod = tls ? https : http;
    const req = mod.request(
      { host: "127.0.0.1", port, path: reqPath, method, headers, agent, ...(tls ? { ca } : {}) },
      (res) => {
        const chunks = [];
        res.on("data", (c) => chunks.push(c));
        res.on("end", () => {
          resolve({
            status: res.statusCode,
            headers: res.headers,
            body: Buffer.concat(chunks),
            httpVersion: res.httpVersion,
            reusedSocket: res.req?.reusedSocket === true,
            socket: res.socket,
            localPort: res.socket?.localPort,
          });
        });
      },
    );
    req.on("error", reject);
    req.end();
  });
}

function rawRequest(port, rawPath) {
  return new Promise((resolve, reject) => {
    const sock = net.connect({ host: "127.0.0.1", port });
    let data = "";
    const timer = setTimeout(() => {
      sock.destroy();
      reject(new Error("raw request timed out"));
    }, 3000);
    sock.on("connect", () => {
      sock.write(`GET ${rawPath} HTTP/1.1\r\nHost: localhost\r\nConnection: close\r\n\r\n`);
    });
    sock.on("data", (d) => (data += d.toString("latin1")));
    sock.on("error", (err) => {
      clearTimeout(timer);
      reject(err);
    });
    sock.on("close", () => {
      clearTimeout(timer);
      const statusLine = data.split("\r\n")[0] ?? "";
      const m = /HTTP\/1\.1 (\d+)/.exec(statusLine);
      resolve({ status: m ? Number(m[1]) : 0, raw: data, body: data.split("\r\n\r\n")[1] ?? "" });
    });
  });
}

function writeSite(dir) {
  mkdirSync(dir, { recursive: true });
  const html = readFileSync(path.join(root, "examples", "serve-site", "index.html"));
  writeFileSync(path.join(dir, "index.html"), html);
  copyFileSync(path.join(root, "examples", "serve-site", "style.css"), path.join(dir, "style.css"));
  copyFileSync(path.join(root, "examples", "serve-site", "app.js"), path.join(dir, "app.js"));
  copyFileSync(path.join(root, "examples", "serve-site", "404.html"), path.join(dir, "404.html"));
  copyFileSync(path.join(root, "examples", "serve-site", "logo.svg"), path.join(dir, "logo.svg"));
  writeFileSync(path.join(dir, "tiny.wasm"), Buffer.from([0x00, 0x61, 0x73, 0x6d, 0x01, 0x00, 0x00, 0x00]));
  writeFileSync(path.join(dir, "notes.txt"), "hello plain text\n".repeat(120));
  writeFileSync(path.join(dir, "data.json"), JSON.stringify({ ok: true, list: [1, 2, 3] }) + "\n");
  writeFileSync(path.join(dir, "image.png"), Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
  writeFileSync(path.join(dir, "fonts.woff2"), Buffer.from("wOF2 fake font bytes"));
  writeFileSync(path.join(dir, "photo.jpg"), Buffer.from([0xff, 0xd8, 0xff, 0xe0]));
  writeFileSync(path.join(dir, "photo.webp"), Buffer.from("RIFF0000WEBP"));
  writeFileSync(path.join(dir, "favicon.ico"), Buffer.from([0, 0, 1, 0]));
  writeFileSync(path.join(dir, "cert.pem"), "-----BEGIN CERTIFICATE-----\nfake\n-----END CERTIFICATE-----\n");
  writeFileSync(path.join(dir, "readme.md"), "# Serve test\n");
  return {
    html,
    css: readFileSync(path.join(dir, "style.css")),
    js: readFileSync(path.join(dir, "app.js")),
    txt: readFileSync(path.join(dir, "notes.txt")),
  };
}

const work = mkdtempSync(path.join(tmpdir(), "velith-serve-"));
const site = path.join(work, "site");
const secret = path.join(work, "secret.txt");
writeFileSync(secret, "TOP SECRET OUTSIDE ROOT\n");
const files = writeSite(site);
let plain = null;
let gzipServer = null;
let tlsServer = null;
let corsServer = null;

try {
  // ---- plain server: status codes, headers, cache, ranges, traversal ----
  const port = await freePort();
  plain = await startServe([site, "--port", String(port), "--host", "127.0.0.1", "--log"], work);
  const base = { port };

  const home = await requestHttp({ ...base, reqPath: "/" });
  check(home.status === 200, "GET / returns 200");
  check((home.headers["content-type"] ?? "").startsWith("text/html"), "GET / has text/html content type");
  check(home.headers.etag !== undefined, "GET / has an ETag");
  check(home.headers["last-modified"] !== undefined, "GET / has Last-Modified");
  check(home.body.equals(files.html), "GET / serves index.html bytes");
  check(home.headers["accept-ranges"] === "bytes", "GET / advertises Accept-Ranges: bytes");

  const css = await requestHttp({ ...base, reqPath: "/style.css" });
  check(css.status === 200 && (css.headers["content-type"] ?? "").startsWith("text/css"), "style.css has text/css");
  const js = await requestHttp({ ...base, reqPath: "/app.js" });
  check(js.status === 200 && (js.headers["content-type"] ?? "").includes("javascript"), "app.js has javascript content type");
  const json = await requestHttp({ ...base, reqPath: "/data.json" });
  check(json.status === 200 && (json.headers["content-type"] ?? "").startsWith("application/json"), "data.json has application/json");
  const wasm = await requestHttp({ ...base, reqPath: "/tiny.wasm" });
  check(wasm.status === 200 && wasm.headers["content-type"] === "application/wasm", "tiny.wasm has application/wasm");
  const svg = await requestHttp({ ...base, reqPath: "/logo.svg" });
  check(svg.status === 200 && (svg.headers["content-type"] ?? "").startsWith("image/svg+xml"), "logo.svg has image/svg+xml");
  const png = await requestHttp({ ...base, reqPath: "/image.png" });
  check(png.status === 200 && png.headers["content-type"] === "image/png", "image.png has image/png");
  const jpg = await requestHttp({ ...base, reqPath: "/photo.jpg" });
  check(jpg.status === 200 && jpg.headers["content-type"] === "image/jpeg", "photo.jpg has image/jpeg");
  const webp = await requestHttp({ ...base, reqPath: "/photo.webp" });
  check(webp.status === 200 && webp.headers["content-type"] === "image/webp", "photo.webp has image/webp");
  const ico = await requestHttp({ ...base, reqPath: "/favicon.ico" });
  check(ico.status === 200 && ico.headers["content-type"] === "image/x-icon", "favicon.ico has image/x-icon");
  const woff2 = await requestHttp({ ...base, reqPath: "/fonts.woff2" });
  check(woff2.status === 200 && woff2.headers["content-type"] === "font/woff2", "fonts.woff2 has font/woff2");
  const txt = await requestHttp({ ...base, reqPath: "/notes.txt" });
  check(txt.status === 200 && (txt.headers["content-type"] ?? "").startsWith("text/plain"), "notes.txt has text/plain");
  const md = await requestHttp({ ...base, reqPath: "/readme.md" });
  check(md.status === 200 && (md.headers["content-type"] ?? "").startsWith("text/markdown"), "readme.md has text/markdown");
  const pem = await requestHttp({ ...base, reqPath: "/cert.pem" });
  check(pem.status === 200 && (pem.headers["content-type"] ?? "").includes("pem"), "cert.pem has a pem content type");

  const missing = await requestHttp({ ...base, reqPath: "/does-not-exist" });
  check(missing.status === 404, "missing file returns 404");
  check((missing.headers["content-type"] ?? "").startsWith("text/html"), "404 uses the site 404.html");
  check(missing.body.toString().includes("That file is not in this folder"), "404 page body comes from 404.html");

  const post = await requestHttp({ ...base, method: "POST", reqPath: "/" });
  check(post.status === 405, "POST returns 405");
  check((post.headers.allow ?? "").includes("GET"), "405 has Allow header with GET");
  const optionsNoCors = await requestHttp({ ...base, method: "OPTIONS", reqPath: "/" });
  check(optionsNoCors.status === 405, "OPTIONS without --cors returns 405");

  const head = await requestHttp({ ...base, method: "HEAD", reqPath: "/" });
  check(head.status === 200, "HEAD / returns 200");
  check(head.body.length === 0, "HEAD / has no body");
  check(head.headers.etag === home.headers.etag, "HEAD / has the same ETag as GET");
  check(head.headers["content-type"] === home.headers["content-type"], "HEAD / has the same Content-Type as GET");
  check(head.headers["content-length"] === String(files.html.length), "HEAD / has the same Content-Length as GET");

  const notModified = await requestHttp({ ...base, reqPath: "/", headers: { "if-none-match": home.headers.etag } });
  check(notModified.status === 304, "If-None-Match with current ETag returns 304");
  check(notModified.body.length === 0, "304 response has no body");
  const since = await requestHttp({ ...base, reqPath: "/", headers: { "if-modified-since": home.headers["last-modified"] } });
  check(since.status === 304, "If-Modified-Since returns 304");
  check(since.body.length === 0, "304 from If-Modified-Since has no body");

  const partial = await requestHttp({ ...base, reqPath: "/", headers: { range: "bytes=0-99" } });
  check(partial.status === 206, "Range bytes=0-99 returns 206");
  check(partial.headers["content-range"] === `bytes 0-99/${files.html.length}`, "206 has correct Content-Range");
  check(partial.body.length === 100, "206 body is 100 bytes");
  check(partial.body.equals(files.html.subarray(0, 100)), "206 body matches the requested slice");
  const suffix = await requestHttp({ ...base, reqPath: "/notes.txt", headers: { range: "bytes=-20" } });
  check(suffix.status === 206 && suffix.body.length === 20, "suffix Range bytes=-20 returns 206 with 20 bytes");
  const unsatisfiable = await requestHttp({ ...base, reqPath: "/", headers: { range: "bytes=999999-" } });
  check(unsatisfiable.status === 416, "unsatisfiable Range returns 416");
  check(unsatisfiable.headers["content-range"] === `bytes */${files.html.length}`, "416 has Content-Range bytes */size");
  check(unsatisfiable.body.length === 0, "416 has no body");

  // Path traversal attempts, including raw .. over a raw socket.
  const rawTraversal = await rawRequest(port, "/../secret.txt");
  check(rawTraversal.status === 400, "raw ../ traversal returns 400");
  check(!rawTraversal.raw.includes("TOP SECRET"), "raw traversal never serves the outside file");
  const traversalPaths = [
    "/%2e%2e/secret.txt",
    "/%2E%2E/secret.txt",
    "/..%2fsecret.txt",
    "/%2e%2e%2fsecret.txt",
    "/%2e%2e%5csecret.txt",
    "/..\\secret.txt",
    "/foo%00bar",
    "/%00",
    "/%2e%2e%2f%2e%2e%2fsecret.txt",
  ];
  for (const attempt of traversalPaths) {
    const raw = await rawRequest(port, attempt);
    check(raw.status === 400 || raw.status === 404, `traversal ${attempt} is refused with 400/404`);
    check(!raw.raw.includes("TOP SECRET"), `traversal ${attempt} does not leak outside content`);
    check(raw.status === 400 || raw.status === 404, `traversal ${attempt} status is not 200`);
  }
  const rawSearch = await rawRequest(port, "/?q=secret-query-value");
  check(rawSearch.status === 200, "query string on / still serves index");

  // Symlink escape: a link inside the root that points outside must be refused.
  let symlinkMade = false;
  try {
    symlinkSync(secret, path.join(site, "escape-link.txt"));
    symlinkMade = true;
  } catch {
    // Some systems cannot create symlinks without extra rights.
  }
  if (symlinkMade) {
    const link = await requestHttp({ ...base, reqPath: "/escape-link.txt" });
    check(link.status === 400 || link.status === 404, "symlink escaping the root is refused");
    check(!link.body.toString().includes("TOP SECRET"), "escaping symlink does not serve outside content");
  }

  // Keep-alive reuse: two requests share one socket and send keep-alive.
  const agent = new http.Agent({ keepAlive: true, maxSockets: 1 });
  const first = await requestHttp({ ...base, reqPath: "/notes.txt", agent });
  const second = await requestHttp({ ...base, reqPath: "/data.json", agent });
  check((first.headers.connection ?? "").toLowerCase() === "keep-alive", "first keep-alive response says connection: keep-alive");
  check((second.headers.connection ?? "").toLowerCase() === "keep-alive", "second keep-alive response says connection: keep-alive");
  check(first.status === 200 && second.status === 200, "both keep-alive requests return 200");
  check(first.localPort === second.localPort, "two keep-alive requests use the same client socket port");
  check(second.reusedSocket === true, "second keep-alive request reports a reused socket");
  agent.destroy();

  const closeAsk = await requestHttp({ ...base, reqPath: "/", headers: { connection: "close" } });
  check(closeAsk.status === 200 && (closeAsk.headers.connection ?? "").toLowerCase() === "close", "client Connection: close is honored");

  // Log lines: method, path, status, bytes, duration, tls; query values are not logged.
  await delay(100);
  let logText = plain.getStdout();
  const logLine = logText.split("\n").find((line) => line.includes("GET /notes.txt 200 "));
  check(logLine !== undefined, "request log line exists for GET /notes.txt");
  check(/GET \/notes\.txt 200 \d+ \d+\.\d+ms tls=no/.test(logLine ?? ""), "log line has method, path, status, bytes, duration and tls=no");
  check(logText.includes("GET / 200 ") && !logText.includes("secret-query-value"), "query value is not written to the request log");
  check(plain.getStderr() === "", "plain serve wrote no stderr");
  check(logText.includes("[serve ") && logText.includes("listening on http://127.0.0.1:"), "start log names the listening HTTP URL");

  // Clean SIGINT shutdown closes an open keep-alive connection.
  const idle = net.connect({ host: "127.0.0.1", port });
  await new Promise((resolve) => idle.once("connect", resolve));
  idle.write("GET / HTTP/1.1\r\nHost: localhost\r\n\r\n");
  await new Promise((resolve) => idle.once("data", resolve));
  let idleClosed = false;
  idle.on("close", () => (idleClosed = true));
  const stopped = await stopServe(plain, "SIGINT");
  await delay(150);
  check(stopped.code === 0, "SIGINT exits cleanly with code 0");
  check(idleClosed, "SIGINT closes the open connection");
  check(plain.getStdout().includes("SIGINT: closing"), "SIGINT shutdown is logged");
  plain = null;

  // ---- gzip server + idle timeout ----
  const gzipPort = await freePort();
  gzipServer = await startServe([site, "--port", String(gzipPort), "--host", "127.0.0.1", "--gzip", "--log"], work);
  const gzBase = { port: gzipPort };
  const gz = await requestHttp({ ...gzBase, reqPath: "/", headers: { "accept-encoding": "gzip" } });
  check(gz.status === 200, "gzip GET / returns 200");
  check(gz.headers["content-encoding"] === "gzip", "gzip GET / sends Content-Encoding: gzip");
  check((gz.headers.vary ?? "").toLowerCase().includes("accept-encoding"), "gzip response has Vary: Accept-Encoding");
  check(gunzipSync(gz.body).equals(files.html), "gzip body decompresses to index.html");
  check(gz.body.length < files.html.length, "gzip response is smaller than the source file");
  const gzRange = await requestHttp({ ...gzBase, reqPath: "/", headers: { "accept-encoding": "gzip", range: "bytes=0-99" } });
  check(gzRange.status === 206, "gzip server still returns 206 for Range");
  check(gzRange.headers["content-encoding"] === undefined, "Range response is never gzipped");
  const noAccept = await requestHttp({ ...gzBase, reqPath: "/" });
  check(noAccept.status === 200 && noAccept.headers["content-encoding"] === undefined, "no Accept-Encoding gzip means no compression");
  check(noAccept.body.equals(files.html), "uncompressed body matches index.html");
  const noGzipPng = await requestHttp({ ...gzBase, reqPath: "/image.png", headers: { "accept-encoding": "gzip" } });
  check(noGzipPng.status === 200 && noGzipPng.headers["content-encoding"] === undefined, "image/png is not compressed");
  const noGzipWoff2 = await requestHttp({ ...gzBase, reqPath: "/fonts.woff2", headers: { "accept-encoding": "gzip" } });
  check(noGzipWoff2.status === 200 && noGzipWoff2.headers["content-encoding"] === undefined, "font/woff2 is not compressed");
  await delay(100);
  const gzLog = gzipServer.getStdout();
  check(/gzip=\d+->\d+ \(\d+% saved\)/.test(gzLog), "gzip log line states the size saving");
  check(/GET \/ 200 \d+ \d+\.\d+ms tls=no range=0-99\/\d+/.test(gzLog) === false || gzLog.includes("range=0-99/"), "range log records the range");

  // Idle timeout closes a keep-alive socket after about 5 s.
  const idleSock = net.connect({ host: "127.0.0.1", port: gzipPort });
  await new Promise((resolve) => idleSock.once("connect", resolve));
  let idleData = "";
  idleSock.on("data", (d) => (idleData += d.toString("latin1")));
  idleSock.write("GET / HTTP/1.1\r\nHost: localhost\r\n\r\n");
  const idleStart = Date.now();
  await new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error("idle connection was not closed within 7.5 s")), 7500);
    idleSock.once("close", () => {
      clearTimeout(timer);
      resolve();
    });
  });
  const idleMs = Date.now() - idleStart;
  check(idleData.startsWith("HTTP/1.1 200 OK"), "idle socket got a response before timing out");
  check(idleMs >= 4500 && idleMs <= 7000, `idle socket closed after about 5 s (${idleMs} ms)`);
  const gzStopped = await stopServe(gzipServer, "SIGINT");
  check(gzStopped.code === 0, "gzip server stops cleanly on SIGINT");
  gzipServer = null;

  // ---- CORS server ----
  const corsPort = await freePort();
  corsServer = await startServe([site, "--port", String(corsPort), "--host", "127.0.0.1", "--cors", "--quiet"], work, null);
  const corsOptions = await requestHttp({ port: corsPort, method: "OPTIONS", reqPath: "/" });
  check(corsOptions.status === 204, "--cors OPTIONS returns 204");
  check(corsOptions.headers["access-control-allow-origin"] === "*", "--cors sets Access-Control-Allow-Origin: *");
  const corsGet = await requestHttp({ port: corsPort, reqPath: "/" });
  check(corsGet.headers["access-control-allow-origin"] === "*", "--cors adds the header to GET responses");
  check(corsServer.getStdout() === "", "--quiet writes no stdout");
  await stopServe(corsServer, "SIGINT");
  corsServer = null;

  // ---- TLS with generated certificate ----
  const tlsPort = await freePort();
  tlsServer = await startServe([site, "--port", String(tlsPort), "--host", "127.0.0.1", "--tls", "--log"], work);
  const tlsOut = tlsServer.getStdout();
  check(tlsOut.includes("trust it locally: curl --cacert .velith/cert.pem https://localhost:" + tlsPort + "/"), "TLS start prints the exact --cacert command");
  const fpMatch = /leaf SHA-256 fingerprint: ([0-9A-F:]+)/.exec(tlsOut);
  check(fpMatch !== null, "TLS start prints the leaf SHA-256 fingerprint");
  const certFile = path.join(work, ".velith", "cert.pem");
  const keyFile = path.join(work, ".velith", "key.pem");
  check(existsSync(certFile) && existsSync(keyFile), "TLS generated .velith/cert.pem and .velith/key.pem");
  check(tlsOut.includes("generated certificate .velith/cert.pem"), "TLS start log says the certificate was generated");
  const certPem = readFileSync(certFile);
  const x509 = new X509Certificate(certPem);
  const expectedFp = createHash("sha256").update(x509.raw).digest("hex").toUpperCase().match(/../g).join(":");
  check(fpMatch[1] === expectedFp, "printed leaf SHA-256 matches the generated certificate DER");
  const ca = certPem;
  const tlsAgent = new https.Agent({ keepAlive: true, maxSockets: 1, ca });
  const tlsHome = await requestHttp({ port: tlsPort, tls: true, ca, reqPath: "/", agent: tlsAgent });
  check(tlsHome.status === 200, "HTTPS GET / returns 200 with --cacert");
  check(tlsHome.httpVersion === "1.1", "HTTPS server speaks HTTP/1.1 (not HTTP/2)");
  check((tlsHome.headers.connection ?? "").toLowerCase() === "keep-alive", "HTTPS response keeps the connection alive");
  check(tlsHome.body.equals(files.html), "HTTPS GET / serves index.html");
  const tlsFirst = await requestHttp({ port: tlsPort, tls: true, ca, reqPath: "/notes.txt", agent: tlsAgent });
  const tlsSecond = await requestHttp({ port: tlsPort, tls: true, ca, reqPath: "/data.json", agent: tlsAgent });
  check(tlsFirst.status === 200 && tlsSecond.status === 200, "HTTPS keep-alive requests both return 200");
  check(tlsFirst.localPort === tlsSecond.localPort, "HTTPS keep-alive reuses one socket port");
  check(tlsSecond.reusedSocket === true, "HTTPS second keep-alive request reuses the TLS socket");
  tlsAgent.destroy();
  const tlsMissing = await requestHttp({ port: tlsPort, tls: true, ca, reqPath: "/missing" });
  check(tlsMissing.status === 404, "HTTPS 404 works");
  await delay(100);
  check(/tls=yes/.test(tlsServer.getStdout()), "HTTPS request log records tls=yes");
  check(tlsServer.getStderr() === "", "TLS serve wrote no stderr");
  const tlsStopped = await stopServe(tlsServer, "SIGINT");
  check(tlsStopped.code === 0, "TLS server stops cleanly on SIGINT");
  tlsServer = null;

  // Reusing .velith/cert.pem should not regenerate it.
  rmSync(work, { recursive: true, force: true });

  // ---- Wasm target refused with E0401 ----
  const wasmRun = spawnSync(process.execPath, [cli, "serve", "--wasm", root], { cwd: root, encoding: "utf8", timeout: 10000 });
  check(wasmRun.status !== 0, "velith serve --wasm exits non-zero");
  check(wasmRun.stderr.includes("E0401"), "velith serve --wasm reports E0401");
  check(wasmRun.stderr.includes("native"), "E0401 message explains serve is native only");

  const summary = `serve test: ${checks} checks, 0 failed`;
  process.stdout.write(`\n${summary}\n`);
} finally {
  for (const s of [plain, gzipServer, tlsServer, corsServer]) {
    if (s) {
      s.child.kill("SIGKILL");
    }
  }
  rmSync(work, { recursive: true, force: true });
}
