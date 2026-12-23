#!/usr/bin/env node
import { EXPECTED_SUITE_CHECKS } from "./doc_counts.mjs";
// v0.48 security, shared rate limit and moderation tests.
//   1. Security headers on every plain and HTTPS response (pages, static
//      files, health and 404), CSP-compatible HTML (no inline script/style),
//      HSTS only over TLS or trusted loopback proxy, opt-in --https-redirect.
//   2. Shared durable rate limits in ratelimit.json: signup per IP, login
//      lockout and per-IP login attempts across two processes, surviving a
//      restart, with bounded pruning of the store.
//   3. Per-user WebSocket message limit (10/10s): clear 429 rate_limited
//      refusal with retry_after and a log line, connection stays open.
//   4. Admin roles from --admin/--admin-file: /admin 403 for non-admins,
//      escaped values, ban/unban revokes sessions and blocks WS, delete
//      message removes it from history by appending a delete record to chat-log.jsonl.
// Run from the repository root: npm --prefix compiler run test:security

import { spawn, spawnSync } from "node:child_process";
import { pbkdf2Sync, randomBytes } from "node:crypto";
import http from "node:http";
import https from "node:https";
import net from "node:net";
import path from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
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

async function waitFor(fn, label, timeout = 6000) {
  const start = Date.now();
  while (Date.now() - start < timeout) {
    const value = fn();
    if (value) return value;
    await delay(20);
  }
  throw new Error("timed out waiting for " + label);
}

function startChat(exe, args, need) {
  return new Promise((resolve, reject) => {
    const child = spawn(exe, [...args, "--allow-unverified-chat"], { cwd: root, env: { ...process.env } });
    let stdout = "";
    let stderr = "";
    let settled = false;
    const timer = setTimeout(() => {
      if (settled) return;
      settled = true;
      child.kill("SIGKILL");
      reject(new Error(`chat server did not start in time\nstdout:\n${stdout}\nstderr:\n${stderr}`));
    }, 30000);
    child.stdout.on("data", (d) => {
      stdout += d.toString();
      if (!settled && stdout.includes(need)) {
        settled = true;
        clearTimeout(timer);
        resolve({ child, getStdout: () => stdout, getStderr: () => stderr });
      }
    });
    child.stderr.on("data", (d) => (stderr += d.toString()));
    child.once("exit", (code, signal) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      reject(new Error(`chat server exited early (code ${code}, signal ${signal})\nstdout:\n${stdout}\nstderr:\n${stderr}`));
    });
  });
}

function killHard(server) {
  return new Promise((resolve) => {
    const child = server.child;
    if (child.exitCode !== null || child.signalCode !== null) return resolve();
    child.once("exit", () => resolve());
    child.kill("SIGKILL");
  });
}

async function postRaw(base, urlPath, body, ip = "198.51.100.10", cookie = "", extra = {}) {
  return fetch(base + urlPath, {
    method: "POST",
    redirect: "manual",
    headers: {
      "content-type": "application/x-www-form-urlencoded",
      "x-forwarded-for": ip,
      ...(cookie ? { cookie } : {}),
      ...extra,
    },
    body,
  });
}

async function getForm(base, urlPath, ip = "198.51.100.10", cookie = "", extra = {}) {
  const res = await fetch(base + urlPath, {
    redirect: "manual",
    headers: { "x-forwarded-for": ip, ...(cookie ? { cookie } : {}), ...extra },
  });
  const html = await res.text();
  const match = html.match(/name="csrf_token" value="([^"]+)"/);
  const set = res.headers.getSetCookie();
  return {
    status: res.status,
    html,
    csrf: match ? match[1] : "",
    cookie: set.length ? set[0].split(";")[0] : cookie,
    res,
  };
}

function formBody(csrf, fields) {
  const rest = Object.entries(fields)
    .map(([k, v]) => encodeURIComponent(k) + "=" + encodeURIComponent(v))
    .join("&");
  return "csrf_token=" + encodeURIComponent(csrf) + (rest ? "&" + rest : "");
}

async function signupUser(base, username, password, ip) {
  const form = await getForm(base, "/signup", ip);
  const body = formBody(form.csrf, { username, email: username.replace(/[^a-z0-9_.-]/gi, "x").slice(0, 40) + "@example.com", password });
  const res = await postRaw(base, "/signup", body, ip, form.cookie);
  return { res, html: await res.text(), form };
}

async function loginUser(base, username, password, ip, extra = {}) {
  const form = await getForm(base, "/login", ip, "", extra);
  const body = formBody(form.csrf, { username, password });
  const res = await postRaw(base, "/login", body, ip, form.cookie, extra);
  return { res, html: await res.text(), form };
}

function sessionCookieOf(res) {
  const list = res.headers.getSetCookie();
  assert.ok(list.length > 0, "response sets a cookie");
  return { header: list[0], pair: list[0].split(";")[0] };
}

const CSP =
  "default-src 'none'; style-src 'self'; script-src 'self'; img-src 'self' data:; form-action 'self'; base-uri 'none'; frame-ancestors 'none'";

function headerValue(headers, name) {
  if (typeof headers.get === "function") return headers.get(name);
  const value = headers[name.toLowerCase()];
  return Array.isArray(value) ? value.join(", ") : value;
}

function checkSecurityHeaders(headers, label) {
  check(headerValue(headers, "content-security-policy") === CSP, label + ": exact CSP");
  check(headerValue(headers, "x-content-type-options") === "nosniff", label + ": X-Content-Type-Options nosniff");
  check(headerValue(headers, "referrer-policy") === "no-referrer", label + ": Referrer-Policy no-referrer");
  check(headerValue(headers, "x-frame-options") === "DENY", label + ": X-Frame-Options DENY");
  const perm = headerValue(headers, "permissions-policy") || "";
  check(
    perm.includes("camera=()") && perm.includes("microphone=()") && perm.includes("geolocation=()"),
    label + ": minimal Permissions-Policy",
  );
}

function rawGet(port, urlPath, headers = {}) {
  return new Promise((resolve, reject) => {
    const req = http.request({ host: "127.0.0.1", port, path: urlPath, method: "GET", headers }, (res) => {
      let body = "";
      res.on("data", (d) => (body += d.toString()));
      res.on("end", () => resolve({ status: res.statusCode, headers: res.headers, body }));
    });
    req.setTimeout(5000, () => req.destroy(new Error("http request timeout")));
    req.on("error", reject);
    req.end();
  });
}

function rawHttps(port, urlPath, headers = {}) {
  return new Promise((resolve, reject) => {
    const req = https.request(
      {
        host: "127.0.0.1",
        port,
        path: urlPath,
        method: "GET",
        rejectUnauthorized: false,
        headers,
      },
      (res) => {
        let body = "";
        res.on("data", (d) => (body += d.toString()));
        res.on("end", () =>
          resolve({
            status: res.statusCode,
            headers: res.headers,
            body,
            get: (name) => res.headers[name.toLowerCase()],
          }),
        );
      },
    );
    req.setTimeout(5000, () => req.destroy(new Error("https request timeout")));
    req.on("error", reject);
    req.end();
  });
}

// ---- minimal raw WebSocket client (sends Cookie in the upgrade request) ----
const OP_TEXT = 1;
const OP_CLOSE = 8;
const OP_PING = 9;
const OP_PONG = 10;

function encodeFrame(opcode, payload) {
  const bytes = Buffer.isBuffer(payload) ? payload : Buffer.from(payload);
  const head = [0x80 | opcode];
  if (bytes.length < 126) head.push(0x80 | bytes.length);
  else if (bytes.length < 65536) head.push(0x80 | 126, (bytes.length >> 8) & 0xff, bytes.length & 0xff);
  else throw new Error("test frame too large");
  const key = Buffer.from([0x12, 0x34, 0x56, 0x78]);
  for (const b of key) head.push(b);
  const out = Buffer.alloc(bytes.length);
  for (let i = 0; i < bytes.length; i++) out[i] = bytes[i] ^ key[i % 4];
  return Buffer.concat([Buffer.from(head), out]);
}

class RawClient {
  constructor(sock) {
    this.sock = sock;
    this.buf = Buffer.alloc(0);
    this.closed = false;
    this.waiters = [];
    sock.on("data", (d) => {
      this.buf = Buffer.concat([this.buf, d]);
      this.wake();
    });
    sock.on("close", () => {
      this.closed = true;
      this.wake();
    });
    sock.on("error", () => {});
  }
  wake() {
    const list = this.waiters;
    this.waiters = [];
    for (const fn of list) fn();
  }
  tryParse() {
    if (this.buf.length < 2) return null;
    const b0 = this.buf[0];
    const b1 = this.buf[1];
    let len = b1 & 0x7f;
    let off = 2;
    if (len === 126) {
      if (this.buf.length < off + 2) return null;
      len = this.buf.readUInt16BE(off);
      off += 2;
    } else if (len === 127) {
      if (this.buf.length < off + 8) return null;
      len = Number(this.buf.readBigUInt64BE(off));
      off += 8;
    }
    if (b1 & 0x80) {
      if (this.buf.length < off + 4) return null;
      off += 4;
    }
    if (this.buf.length < off + len) return null;
    const payload = Buffer.from(this.buf.subarray(off, off + len));
    this.buf = this.buf.subarray(off + len);
    return { opcode: b0 & 0x0f, payload };
  }
  async nextFrame(timeout = 4000) {
    const start = Date.now();
    while (true) {
      const frame = this.tryParse();
      if (frame) return frame;
      if (this.closed) throw new Error("socket closed while waiting for a frame");
      const left = timeout - (Date.now() - start);
      if (left <= 0) throw new Error("timed out waiting for a frame");
      await new Promise((resolve) => {
        const timer = setTimeout(resolve, left);
        this.waiters.push(() => {
          clearTimeout(timer);
          resolve();
        });
      });
    }
  }
}

async function openWs(port, cookie = "") {
  return new Promise((resolve, reject) => {
    const sock = net.connect({ host: "127.0.0.1", port });
    let data = Buffer.alloc(0);
    const timer = setTimeout(() => {
      sock.destroy();
      reject(new Error("raw handshake timed out"));
    }, 4000);
    sock.on("connect", () => {
      sock.write(
        `GET /ws HTTP/1.1\r\nHost: 127.0.0.1:${port}\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Key: dGhlIHNhbXBsZSBub25jZQ==\r\nSec-WebSocket-Version: 13\r\n` +
          (cookie ? `Cookie: ${cookie}\r\n` : "") +
          `\r\n`,
      );
    });
    const onData = (d) => {
      data = Buffer.concat([data, d]);
      const idx = data.indexOf("\r\n\r\n");
      if (idx < 0) return;
      clearTimeout(timer);
      sock.off("data", onData);
      const head = data.subarray(0, idx).toString("latin1");
      const rest = data.subarray(idx + 4);
      if (!head.startsWith("HTTP/1.1 101")) {
        sock.destroy();
        reject(new Error("upgrade failed: " + head.split("\r\n")[0]));
        return;
      }
      const client = new RawClient(sock);
      const ws = { sock, head, got: [], client, closeSeen: false };
      const pump = async () => {
        while (true) {
          let frame;
          try {
            frame = await client.nextFrame(5000);
          } catch {
            return;
          }
          if (frame.opcode === OP_TEXT) {
            try {
              ws.got.push(JSON.parse(frame.payload.toString("utf8")));
            } catch {}
          } else if (frame.opcode === OP_CLOSE) {
            ws.closeSeen = true;
            return;
          } else if (frame.opcode === OP_PING) {
            sock.write(encodeFrame(OP_PONG, frame.payload));
          }
        }
      };
      if (rest.length > 0) {
        client.buf = Buffer.concat([client.buf, rest]);
        client.wake();
      }
      pump();
      resolve(ws);
    };
    sock.on("data", onData);
    sock.on("error", (err) => {
      clearTimeout(timer);
      reject(err);
    });
  });
}

function sendJson(ws, obj) {
  ws.sock.write(encodeFrame(OP_TEXT, Buffer.from(JSON.stringify(obj))));
}

async function joinRoom(ws, room) {
  const start = ws.got.length;
  sendJson(ws, { type: "join", room });
  await waitFor(() => ws.got.slice(start).some((m) => m.type === "history" && m.room === room), "history " + room);
}

const dir = mkdtempSync(path.join(tmpdir(), "velith-security-"));
const servers = [];
const keep = [];
try {
  const exe = path.join(dir, "chat-server");
  const build = spawnSync(process.execPath, [cli, "build", "examples/chat-server/main.vel", "-o", exe], {
    cwd: root,
    encoding: "utf8",
  });
  check(build.status === 0, "chat server builds: " + build.stderr.slice(0, 500));

  // ================= 1. Security headers, plain =================
  {
    const data = path.join(dir, "plain-data");
    const port = await freePort();
    const server = await startChat(
      exe,
      ["--port", String(port), "--data", data],
      "http server listening on 0.0.0.0:" + port,
    );
    servers.push(server);
    const base = `http://127.0.0.1:${port}`;
    const paths = ["/", "/login", "/signup", "/forgot", "/reset", "/verify-email", "/app.css", "/app.js", "/favicon.ico", "/health", "/healthz", "/nope", "/admin"];
    const statuses = {};
    for (const p of paths) {
      const res = await fetch(base + p, { redirect: "manual", headers: { "x-forwarded-for": "198.51.100.140" } });
      statuses[p] = res.status;
      checkSecurityHeaders(res.headers, "plain " + p);
      check(!res.headers.has("strict-transport-security"), "plain " + p + ": no HSTS on plain HTTP");
      const body = await res.text();
      if (p === "/app.css") check((res.headers.get("content-type") || "").includes("text/css"), "app.css content type");
      if (p === "/app.js") check((res.headers.get("content-type") || "").includes("javascript"), "app.js content type");
      if (p === "/") {
        check(body.includes('<link rel="stylesheet" href="/app.css">'), "chat page links external CSS");
        check(body.includes('<script src="/app.js" defer></script>'), "chat page loads external JS");
        check(!/\sstyle\s*=/.test(body), "chat page has no inline style attributes");
        check(!/<script(?![^>]*\bsrc=)/i.test(body), "chat page has no inline script blocks");
        check(!/\son[a-z]+\s*=/i.test(body), "chat page has no inline event handler attributes");
      }
    }
    check(statuses["/"] === 200 && statuses["/login"] === 200 && statuses["/signup"] === 200 && statuses["/forgot"] === 200, "plain pages return 200");
    check(statuses["/reset"] === 400 && statuses["/verify-email"] === 400, "token pages without a token return 400 with security headers");
    check(statuses["/app.css"] === 200 && statuses["/app.js"] === 200 && statuses["/favicon.ico"] === 204, "static routes return expected status");
    check(statuses["/health"] === 200 && statuses["/healthz"] === 200, "health routes return 200");
    check(statuses["/nope"] === 404, "unknown path returns 404 with security headers");
    check(statuses["/admin"] === 403, "guest /admin is forbidden with security headers");

    const asset = await fetch(base + "/app.css", { headers: { "x-forwarded-for": "198.51.100.140" } });
    const css = await asset.text();
    check(css.includes(".card.wide") && css.includes("body.chat"), "app.css contains chat and admin page styles");

    const proxy = await fetch(base + "/healthz", {
      headers: { "x-forwarded-for": "198.51.100.141", "x-forwarded-proto": "https" },
    });
    check(proxy.headers.get("strict-transport-security") === "max-age=300", "trusted loopback X-Forwarded-Proto https adds short HSTS");
    checkSecurityHeaders(proxy.headers, "trusted proxy HTTPS health");
    const proxyHttp = await fetch(base + "/healthz", {
      headers: { "x-forwarded-for": "198.51.100.141", "x-forwarded-proto": "http" },
    });
    check(!proxyHttp.headers.has("strict-transport-security"), "X-Forwarded-Proto http gets no HSTS");

    // Opt-in --https-redirect on plain HTTP.
    const redirPort = await freePort();
    const redir = await startChat(
      exe,
      ["--port", String(redirPort), "--data", path.join(dir, "redir-data"), "--https-redirect"],
      "http server listening on 0.0.0.0:" + redirPort,
    );
    servers.push(redir);
    const redirRes = await rawGet(redirPort, "/login?next=%2Faccount", {
      Host: "chat.example.test:8080",
      "x-forwarded-for": "198.51.100.142",
    });
    check(redirRes.status === 301, "--https-redirect returns 301 on plain HTTP");
    check(
      redirRes.headers.location === "https://chat.example.test:8080/login?next=%2Faccount",
      "--https-redirect keeps host, path and query: " + redirRes.headers.location,
    );
    check(!redirRes.headers["strict-transport-security"], "redirect response on plain HTTP has no HSTS");
    check(redirRes.headers["content-security-policy"] === CSP && redirRes.headers["x-frame-options"] === "DENY", "301 redirect carries security headers");
    const redirRoot = await rawGet(redirPort, "/", { Host: "chat.example.test", "x-forwarded-for": "198.51.100.142" });
    check(redirRoot.status === 301 && redirRoot.headers.location === "https://chat.example.test/", "--https-redirect root location");
    console.log("plain headers: every route has CSP, nosniff, no-referrer, DENY frame and minimal Permissions-Policy; HSTS only via trusted HTTPS proxy; --https-redirect 301s");
  }

  // ================= 2. HTTPS headers + HSTS =================
  {
    const certDir = path.join(dir, "certs");
    const gen = spawnSync(process.execPath, [cli, "cert", "self-signed", "--out", certDir, "--host", "localhost"], {
      cwd: root,
      encoding: "utf8",
    });
    check(gen.status === 0 && existsSync(path.join(certDir, "cert.pem")) && existsSync(path.join(certDir, "key.pem")), "generated self-signed certificate for HTTPS test");
    const port = await freePort();
    const server = await startChat(
      exe,
      [
        "--port",
        String(port),
        "--cert",
        path.join(certDir, "cert.pem"),
        "--key",
        path.join(certDir, "key.pem"),
        "--data",
        path.join(dir, "https-data"),
      ],
      "https server listening on 0.0.0.0:" + port,
    );
    servers.push(server);
    for (const p of ["/", "/app.css", "/app.js", "/healthz", "/nope"]) {
      const res = await rawHttps(port, p);
      checkSecurityHeaders(res.headers, "https " + p);
      check(res.get("strict-transport-security") === "max-age=300", "https " + p + ": short HSTS present");
    }
    const rootRes = await rawHttps(port, "/");
    check(rootRes.status === 200 && rootRes.body.includes('/app.js'), "HTTPS chat page served with external JS");
    const missing = await rawHttps(port, "/nope");
    check(missing.status === 404, "HTTPS unknown path is 404 with headers and HSTS");
    console.log("https headers: CSP, nosniff, no-referrer, DENY frame, Permissions-Policy and HSTS max-age=300 on pages, static files, health and 404");
  }

  // ================= 3. Shared rate limits across two processes =================
  {
    const data = path.join(dir, "rate-data");
    const portA = await freePort();
    const portB = await freePort();
    const A = await startChat(exe, ["--port", String(portA), "--data", data], "http server listening on 0.0.0.0:" + portA);
    const B = await startChat(exe, ["--port", String(portB), "--data", data], "http server listening on 0.0.0.0:" + portB);
    servers.push(A, B);
    const baseA = `http://127.0.0.1:${portA}`;
    const baseB = `http://127.0.0.1:${portB}`;

    // Signup limit: 8 per IP per 60s, split 4 + 4 across the two processes.
    const signupIp = "203.0.113.50";
    for (let i = 0; i < 4; i++) {
      const res = await signupUser(baseA, "shareds" + i, "shared-pass-" + i, signupIp);
      check(res.res.status === 200, "signup " + i + " on process A succeeds under the shared limit");
    }
    for (let i = 4; i < 8; i++) {
      const res = await signupUser(baseB, "shareds" + i, "shared-pass-" + i, signupIp);
      check(res.res.status === 200, "signup " + i + " on process B succeeds under the shared limit");
    }
    const ninth = await signupUser(baseB, "shareds8", "shared-pass-8", signupIp);
    check(ninth.res.status === 429, "9th signup from the same IP in either process is 429");
    const retrySignup = Number(ninth.res.headers.get("retry-after"));
    check(Number.isInteger(retrySignup) && retrySignup >= 1 && retrySignup <= 60, "signup 429 has Retry-After in seconds");
    check(ninth.html.includes("Too many signups") || ninth.html.includes("signup attempts"), "signup 429 explains the limit");
    await waitFor(() => B.getStdout().includes("chat: signup rate limited ip=" + signupIp), "signup rate limit log");

    // Shared login lockout: 5 failures for one username across A and B by IP.
    const lockIp = "203.0.113.52";
    const created = await signupUser(baseA, "sharedlogin", "shared-pass-123", "203.0.113.51");
    check(created.res.status === 200, "shared lockout account created");
    const statuses = [];
    for (let i = 0; i < 2; i++) statuses.push((await loginUser(baseA, "sharedlogin", "wrong-password", lockIp)).res.status);
    for (let i = 0; i < 2; i++) statuses.push((await loginUser(baseB, "sharedlogin", "wrong-password", lockIp)).res.status);
    const fifth = await loginUser(baseA, "sharedlogin", "wrong-password", lockIp);
    statuses.push(fifth.res.status);
    check(statuses.join(",") === "401,401,401,401,429", "login failures shared across two processes lock on the 5th attempt: " + statuses.join(","));
    check(fifth.res.headers.get("retry-after") === "900", "shared login lockout returns Retry-After 900");
    check(fifth.html.includes("Too many failed logins") || fifth.html.includes("Too many attempts"), "lockout page explains the wait");
    await waitFor(() => A.getStdout().includes("chat: login locked ip=" + lockIp + " retry_after=900s"), "shared login lock log");
    check(true, "shared login lockout is logged");
    const lockedCorrect = await loginUser(baseB, "sharedlogin", "shared-pass-123", lockIp);
    check(lockedCorrect.res.status === 429, "correct password is refused during the shared lockout on the other process");
    const lockedUserOtherIp = await loginUser(baseA, "sharedlogin", "shared-pass-123", "203.0.113.53");
    check(lockedUserOtherIp.res.status === 429, "username lockout applies from another IP through the shared store");

    // Per-IP login attempt limit: 20 successful logins per 60s across A and B.
    const attemptIp = "203.0.113.60";
    const loginAccount = await signupUser(baseB, "attemptuser", "attempt-pass-123", "203.0.113.61");
    check(loginAccount.res.status === 200, "login attempt limit account created");
    for (let i = 0; i < 10; i++) {
      const r = await loginUser(baseA, "attemptuser", "attempt-pass-123", attemptIp);
      check(r.res.status === 303, "successful login " + i + " on A counts toward per-IP login limit");
    }
    for (let i = 10; i < 20; i++) {
      const r = await loginUser(baseB, "attemptuser", "attempt-pass-123", attemptIp);
      check(r.res.status === 303, "successful login " + i + " on B counts toward per-IP login limit");
    }
    const over = await loginUser(baseA, "attemptuser", "attempt-pass-123", attemptIp);
    check(over.res.status === 429, "21st login from the same IP is 429 across both processes");
    check(Number(over.res.headers.get("retry-after")) >= 1, "login attempt 429 has Retry-After");
    await waitFor(() => A.getStdout().includes("chat: login rate limited ip=" + attemptIp), "login attempt rate limit log");
    check(true, "per-IP login attempt limit is logged");

    const before = JSON.parse(readFileSync(path.join(data, "ratelimit.json"), "utf8"));
    check(before.version === 1 && Array.isArray(before.buckets), "ratelimit.json has version 1 and buckets array");
    const signupBucket = before.buckets.find((b) => b.key === "signup-ip:" + signupIp);
    check(signupBucket && signupBucket.hits === 8, "ratelimit.json stores the shared signup count");
    const lockBucket = before.buckets.find((b) => b.key === "login-ip:" + lockIp);
    check(lockBucket && lockBucket.blocked_until > Date.now(), "ratelimit.json stores the shared login block");
    check(!existsSync(path.join(data, "ratelimit.json.tmp")), "ratelimit saves leave no .tmp file");

    // Restart both processes: counts and blocks survive.
    await killHard(A);
    await killHard(B);
    const portC = await freePort();
    const C = await startChat(exe, ["--port", String(portC), "--data", data], "http server listening on 0.0.0.0:" + portC);
    servers.push(C);
    const baseC = `http://127.0.0.1:${portC}`;
    const afterRestartSignup = await signupUser(baseC, "shareds9", "shared-pass-9", signupIp);
    check(afterRestartSignup.res.status === 429, "signup limit survives restart");
    const afterRestartLogin = await loginUser(baseC, "sharedlogin", "shared-pass-123", lockIp);
    check(afterRestartLogin.res.status === 429, "shared login lockout survives restart");
    check(Number(afterRestartLogin.res.headers.get("retry-after")) > 0, "after restart lockout still sends Retry-After");
    check(afterRestartLogin.res.headers.get("retry-after") <= "900", "after restart Retry-After is within the 15 minute window");
    const afterRestartAttempt = await loginUser(baseC, "attemptuser", "attempt-pass-123", attemptIp);
    check(afterRestartAttempt.res.status === 429, "per-IP login attempt limit survives restart");
    console.log("shared rate limits: signup 8/60, login lockout 5/15min and per-IP login 20/60 shared across two processes and kept across restart");
  }

  // ================= 4. Bounded store pruning =================
  {
    const data = path.join(dir, "prune-data");
    mkdirSync(data, { recursive: true });
    const now = Date.now();
    const buckets = [];
    for (let i = 0; i < 400; i++) {
      buckets.push({ key: "expired-" + i, hits: 1, window_start: now - 120000, blocked_until: 0, last_seen: now - 120000 + i, expires_at: now - 1000 });
    }
    for (let i = 0; i < 700; i++) {
      buckets.push({ key: "live-" + i, hits: 1, window_start: now, blocked_until: 0, last_seen: now - 100000 + i, expires_at: now + 3600000 });
    }
    writeFileSync(path.join(data, "ratelimit.json"), JSON.stringify({ version: 1, buckets }), "utf8");
    const port = await freePort();
    const server = await startChat(exe, ["--port", String(port), "--data", data], "http server listening on 0.0.0.0:" + port);
    servers.push(server);
    const res = await fetch(`http://127.0.0.1:${port}/healthz`, { headers: { "x-forwarded-for": "203.0.113.70" } });
    check(res.status === 200, "request after seeded store succeeds");
    const pruned = JSON.parse(readFileSync(path.join(data, "ratelimit.json"), "utf8"));
    check(pruned.buckets.length <= 512, "store is capped at 512 entries after prune: " + pruned.buckets.length);
    check(pruned.buckets.every((b) => !String(b.key).startsWith("expired-")), "prune removes expired buckets");
    check(pruned.buckets.some((b) => b.key === "req-ip:203.0.113.70"), "new request bucket is kept after prune");
    check(pruned.buckets.length === 512, "eviction keeps exactly the 512 cap");
    check(statSync(path.join(data, "ratelimit.json")).size < 120000, "pruned store file stays small");
    check(!existsSync(path.join(data, "ratelimit.json.tmp")), "pruned save leaves no .tmp file");
    console.log(`rate prune: 1100 seeded buckets (400 expired, 700 live) pruned to ${pruned.buckets.length}, file ${statSync(path.join(data, "ratelimit.json")).size} bytes`);
  }

  // ================= 5. Per-user WS message rate limit + moderation =================
  {
    const data = path.join(dir, "admin-data");
    mkdirSync(data, { recursive: true });
    const xssName = '<script>alert("x")</script>';
    const salt = randomBytes(16);
    const hash = pbkdf2Sync("legacy-pass-9", salt, 1000, 32, "sha256");
    const legacyRecord = `pbkdf2-sha256$1000$${salt.toString("hex")}$${hash.toString("hex")}`;
    writeFileSync(
      path.join(data, "users.json"),
      JSON.stringify({
        version: 1,
        users: [{ username: xssName, hash: legacyRecord, created_at: 1000 }],
        sessions: [],
        memberships: [],
      }),
      "utf8",
    );
    const adminFile = path.join(dir, "admins.json");
    writeFileSync(adminFile, JSON.stringify(["adminfile"]), "utf8");
    const port = await freePort();
    const server = await startChat(
      exe,
      ["--port", String(port), "--data", data, "--admin", "admincli", "--admin", "secondcli", "--admin-file", adminFile],
      "http server listening on 0.0.0.0:" + port,
    );
    servers.push(server);
    const base = `http://127.0.0.1:${port}`;

    const mkUser = async (name, pass, ip, login = true) => {
      const s = await signupUser(base, name, pass, ip);
      check(s.res.status === 200, "signup " + name + " succeeds");
      if (!login) return "";
      const l = await loginUser(base, name, pass, ip);
      check(l.res.status === 303, "login " + name + " succeeds");
      return sessionCookieOf(l.res).pair;
    };
    await mkUser("admincli", "admin-pass-123", "198.51.100.201", false);
    const adminLogin = await loginUser(base, "admincli", "admin-pass-123", "198.51.100.200");
    check(adminLogin.res.status === 303, "CLI admin account logs in");
    const adminCookie = sessionCookieOf(adminLogin.res).pair;
    await mkUser("secondcli", "second-pass-123", "198.51.100.202");
    await mkUser("adminfile", "file-pass-123", "198.51.100.203");
    const bobPass = "bob-pass-123";
    const bobCookieOld = await mkUser("bob", bobPass, "198.51.100.204");
    await delay(25);
    const bobLogin2 = await loginUser(base, "bob", bobPass, "198.51.100.204");
    check(bobLogin2.res.status === 303, "second bob login works");
    const bobCookie2 = sessionCookieOf(bobLogin2.res).pair;

    const users = JSON.parse(readFileSync(path.join(data, "users.json"), "utf8"));
    const findUser = (name) => users.users.find((u) => u.username === name);
    check(users.version === 5, "users.json is version 5");
    check(findUser("admincli").role === "admin" && findUser("adminfile").role === "admin", "CLI and JSON file admins get role admin");
    check(findUser("secondcli").role === "admin", "repeatable --admin flag gives admin role");
    check(findUser("bob").role === "user" && findUser("bob").banned === false, "normal account has role user and banned false");
    check(findUser("bob").last_seen >= findUser("bob").created_at && findUser("bob").last_seen > 0, "accounts store last_seen");
    check(findUser(xssName).role === "user", "legacy account gets a role on load");

    // Non-admin access is 403; guest too.
    for (const p of ["/admin"]) {
      const guest = await fetch(base + p, { redirect: "manual", headers: { "x-forwarded-for": "198.51.100.205" } });
      check(guest.status === 403, "guest GET /admin is 403");
      const bobGet = await fetch(base + p, { redirect: "manual", headers: { cookie: bobCookieOld, "x-forwarded-for": "198.51.100.204" } });
      check(bobGet.status === 403, "non-admin GET /admin is 403");
    }
    const bobAccount = await getForm(base, "/account", "198.51.100.204", bobCookieOld);
    const bobPostBan = await postRaw(base, "/admin/ban", formBody(bobAccount.csrf, { username: "admincli" }), "198.51.100.204", bobCookieOld);
    check(bobPostBan.status === 403, "non-admin POST /admin/ban is 403");
    const bobPostDelete = await postRaw(base, "/admin/messages/delete", formBody(bobAccount.csrf, { message_id: "1" }), "198.51.100.204", bobCookieOld);
    check(bobPostDelete.status === 403, "non-admin POST /admin/messages/delete is 403");

    const adminPage0 = await getForm(base, "/admin", "198.51.100.200", adminCookie);
    check(adminPage0.status === 200, "admin GET /admin is 200");
    check(adminPage0.html.includes("no appeal flow"), "admin page says there is no appeal flow");
    check(adminPage0.html.includes("not tamper-evident"), "admin page says the audit log is not tamper-evident");
    check(!adminPage0.html.includes("@@"), "admin page has no unreplaced placeholders");
    check(adminPage0.csrf.length > 0, "admin page forms carry a CSRF token");
    check(adminPage0.html.includes("role=admin") && adminPage0.html.includes("role=user"), "admin page lists account roles");
    check(adminPage0.html.includes("created=") && adminPage0.html.includes("last_seen="), "admin page lists created and last_seen");
    check(adminPage0.html.includes("adminfile") && adminPage0.html.includes("bob"), "admin page lists account usernames");
    checkSecurityHeaders(adminPage0.res.headers, "admin page");

    // Legacy script-tag username logs in (rehash) and posts an XSS message.
    const xssLogin = await loginUser(base, xssName, "legacy-pass-9", "198.51.100.206");
    check(xssLogin.res.status === 303, "legacy script-tag user logs in");
    const xssCookie = sessionCookieOf(xssLogin.res).pair;
    const xssWs = await openWs(port, xssCookie);
    await waitFor(() => xssWs.got.some((m) => m.type === "welcome"), "xss ws welcome");
    await joinRoom(xssWs, "lobby");
    const xssText = '<img src=x onerror="alert(1)">';
    sendJson(xssWs, { type: "message", text: xssText });
    await waitFor(() => xssWs.got.some((m) => m.type === "message" && m.text === xssText), "xss message broadcast");

    // Bob posts a message that the admin will delete.
    const bobWsOld = await openWs(port, bobCookieOld);
    await waitFor(() => bobWsOld.got.some((m) => m.type === "welcome"), "bob ws welcome");
    await joinRoom(bobWsOld, "lobby");
    const deleteText = "bob-msg-to-delete";
    sendJson(bobWsOld, { type: "message", text: deleteText });
    await waitFor(() => bobWsOld.got.some((m) => m.type === "message" && m.text === deleteText), "bob message broadcast");
    const logPath = path.join(data, "chat-log.jsonl");
    const logBefore = readFileSync(logPath, "utf8").trim().split("\n").map((l) => JSON.parse(l));
    const deleteMsg = logBefore.find((m) => m.type === "message" && m.text === deleteText);
    check(!!deleteMsg && Number.isInteger(deleteMsg.seq), "chat-log.jsonl stores message seq");
    const deleteId = deleteMsg.seq;

    // Admin page renders escaped values and still works with secondcli admin.
    const adminPage = await getForm(base, "/admin", "198.51.100.200", adminCookie);
    check(!adminPage.html.includes(xssName), "admin page never renders legacy script username raw");
    check(adminPage.html.includes("&lt;script&gt;alert(&quot;x&quot;)&lt;/script&gt;"), "admin page renders legacy username HTML-escaped");
    check(!adminPage.html.includes(xssText), "admin page never renders message HTML raw");
    check(adminPage.html.includes("&lt;img src=x onerror="), "admin page renders message text HTML-escaped");
    check(adminPage.html.includes("bob-msg-to-delete"), "admin page lists recent messages");
    const secondLogin = await loginUser(base, "secondcli", "second-pass-123", "198.51.100.207");
    const secondCookie = sessionCookieOf(secondLogin.res).pair;
    const secondPage = await fetch(base + "/admin", { headers: { cookie: secondCookie, "x-forwarded-for": "198.51.100.207" } });
    check(secondPage.status === 200, "second admin from repeatable flag can open /admin");

    // Open a second Bob socket before the ban so both old sockets are tested.
    const bobWs2 = await openWs(port, bobCookie2);
    await waitFor(() => bobWs2.got.some((m) => m.type === "welcome"), "second bob ws welcome");

    // Ban bob.
    const banRes = await postRaw(base, "/admin/ban", formBody(adminPage.csrf, { username: "bob" }), "198.51.100.200", adminCookie);
    check(banRes.status === 303 && banRes.headers.get("location") === "/admin", "admin ban redirects to /admin");
    await waitFor(() => server.getStdout().includes("chat: admin ban target=bob by=admincli sessions_removed="), "admin ban log");
    check(true, "admin ban is logged with target, admin and session count");
    const usersBanned = JSON.parse(readFileSync(path.join(data, "users.json"), "utf8"));
    check(usersBanned.users.find((u) => u.username === "bob").banned === true, "ban sets banned=true in users.json");
    const sessionsBanned = JSON.parse(readFileSync(path.join(data, "sessions.json"), "utf8"));
    check(!sessionsBanned.sessions.some((s) => s.username === "bob"), "ban removes all bob sessions");
    check(usersBanned.banned_sessions && usersBanned.banned_sessions.length >= 2, "ban records revoked session ids to close old WS cookies");
    const bobHome = await fetch(base + "/", { headers: { cookie: bobCookieOld, "x-forwarded-for": "198.51.100.204" } });
    const bobHomeHtml = await bobHome.text();
    check(bobHome.status === 200 && !bobHomeHtml.includes("Signed in as <b>bob</b>"), "banned user's old cookie is a guest on HTTP");
    const bannedLogin = await loginUser(base, "bob", bobPass, "198.51.100.208");
    check(bannedLogin.res.status === 403 && bannedLogin.html.includes("Account banned"), "banned user cannot log in even with the right password");
    await waitFor(() => server.getStdout().includes("chat: login refused: banned user=bob"), "banned login refusal log");
    check(true, "banned login refusal is logged");

    // Old cookie cannot open a WS, and an already open WS is closed on the next event.
    let oldCookieBlocked = false;
    let oldCookieDetail = "";
    try {
      const w = await openWs(port, bobCookieOld);
      await waitFor(
        () => w.got.some((m) => m.type === "error" && /banned/i.test(m.message)) || w.closeSeen || w.client.closed,
        "old cookie WS blocked after ban",
        3000,
      );
      oldCookieBlocked = w.got.some((m) => m.type === "error" && /banned/i.test(m.message)) || w.closeSeen || w.client.closed;
      oldCookieDetail = JSON.stringify(w.got);
    } catch (e) {
      oldCookieDetail = String(e);
      oldCookieBlocked = /banned|closed|upgrade failed/i.test(oldCookieDetail);
    }
    check(oldCookieBlocked, "old session cookie cannot open a WS after ban: " + oldCookieDetail);
    sendJson(bobWsOld, { type: "message", text: "after-ban" });
    await waitFor(
      () => bobWsOld.got.some((m) => m.type === "error" && /banned/i.test(m.message)) || bobWsOld.closeSeen || bobWsOld.client.closed,
      "existing bob WS closed after ban",
      3000,
    );
    check(
      bobWsOld.got.some((m) => m.type === "error" && /banned/i.test(m.message)) || bobWsOld.closeSeen || bobWsOld.client.closed,
      "existing bob WS gets a banned refusal/close after ban",
    );
    check(!bobWsOld.got.some((m) => m.text === "after-ban"), "banned user's message is not added to history");

    // Unban lets bob log in again; the old revoked cookie stays a guest.
    const unbanRes = await postRaw(base, "/admin/unban", formBody(adminPage.csrf, { username: "bob" }), "198.51.100.200", adminCookie);
    check(unbanRes.status === 303 && unbanRes.headers.get("location") === "/admin", "admin unban redirects to /admin");
    await waitFor(() => server.getStdout().includes("chat: admin unban target=bob by=admincli"), "admin unban log");
    const usersUnbanned = JSON.parse(readFileSync(path.join(data, "users.json"), "utf8"));
    check(usersUnbanned.users.find((u) => u.username === "bob").banned === false, "unban sets banned=false");
    const bobRelogin = await loginUser(base, "bob", bobPass, "198.51.100.209");
    check(bobRelogin.res.status === 303, "unbanned user can log in again");
    const bobNewCookie = sessionCookieOf(bobRelogin.res).pair;
    const oldStillGuest = await fetch(base + "/", { headers: { cookie: bobCookie2, "x-forwarded-for": "198.51.100.204" } });
    check(!(await oldStillGuest.text()).includes("Signed in as <b>bob</b>"), "revoked pre-ban cookie stays logged out after unban");

    // Delete the single message.
    const delRes = await postRaw(
      base,
      "/admin/messages/delete",
      formBody(adminPage.csrf, { message_id: String(deleteId) }),
      "198.51.100.200",
      adminCookie,
    );
    check(delRes.status === 303 && delRes.headers.get("location") === "/admin", "admin delete message redirects to /admin");
    await waitFor(() => server.getStdout().includes("chat: admin delete message id=" + deleteId + " by=admincli"), "admin delete log");
    check(true, "admin delete is logged with message id and admin");
    const logAfter = readFileSync(logPath, "utf8").trim().split("\n").map((l) => JSON.parse(l));
    check(!!logAfter.find((r) => r.type === "delete" && r.text === String(deleteId)), "delete is an append-only record in chat-log.jsonl");
    const liveAfter = [];
    for (const r of logAfter) {
      if (r.type === "message") liveAfter.push(r);
      else if (r.type === "delete") { const at = liveAfter.findIndex((m) => m.seq === Number(r.text)); if (at >= 0) liveAfter.splice(at, 1); }
    }
    check(!liveAfter.some((m) => m.text === deleteText), "deleted message is gone when chat-log.jsonl is replayed");
    check(liveAfter.some((m) => m.text === xssText), "other messages remain when chat-log.jsonl is replayed");
    const bobWsNew = await openWs(port, bobNewCookie);
    await waitFor(() => bobWsNew.got.some((m) => m.type === "welcome"), "relogin ws welcome");
    await joinRoom(bobWsNew, "lobby");
    const historyFrame = bobWsNew.got.find((m) => m.type === "history" && m.room === "lobby");
    check(historyFrame && !historyFrame.messages.some((m) => m.text === deleteText), "deleted message is gone from live room history");
    check(historyFrame && historyFrame.messages.some((m) => m.text === xssText), "other room messages are still in live history");
    const adminAfterDelete = await getForm(base, "/admin", "198.51.100.200", adminCookie);
    check(!adminAfterDelete.html.includes(deleteText), "deleted message is gone from the admin page");
    const missingDelete = await postRaw(
      base,
      "/admin/messages/delete",
      formBody(adminAfterDelete.csrf, { message_id: String(deleteId) }),
      "198.51.100.200",
      adminCookie,
    );
    check(missingDelete.status === 404, "deleting a missing message returns 404 admin page");
    console.log("moderation: admins from CLI and JSON file, non-admin 403, ban revokes sessions and blocks WS/login, unban restores login, delete removes message from history with an append-only delete record, admin page escapes XSS");

    // Per-user message rate limit (10 per 10s), separate clean account.
    const rateCookie = await mkUser("ratelogin", "ratelogin-pass-123", "198.51.100.210");
    const rateWs1 = await openWs(port, rateCookie);
    await waitFor(() => rateWs1.got.some((m) => m.type === "welcome"), "rate ws1 welcome");
    await joinRoom(rateWs1, "lobby");
    for (let i = 0; i < 10; i++) {
      sendJson(rateWs1, { type: "message", text: "rate-msg-" + i });
      await waitFor(() => rateWs1.got.some((m) => m.type === "message" && m.text === "rate-msg-" + i), "rate message " + i);
    }
    check(rateWs1.got.filter((m) => m.type === "message" && String(m.text).startsWith("rate-msg-")).length === 10, "10 messages within 10s are accepted");
    const rateWs2 = await openWs(port, rateCookie);
    await waitFor(() => rateWs2.got.some((m) => m.type === "welcome"), "rate ws2 welcome");
    await joinRoom(rateWs2, "lobby");
    sendJson(rateWs2, { type: "message", text: "rate-msg-11" });
    await waitFor(() => rateWs2.got.some((m) => m.type === "error" && m.status === 429), "11th message refusal on second socket");
    const refusal = rateWs2.got.find((m) => m.type === "error" && m.status === 429);
    check(refusal.code === "rate_limited", "WS rate refusal has code rate_limited");
    check(Number.isInteger(refusal.retry_after) && refusal.retry_after >= 1 && refusal.retry_after <= 10, "WS rate refusal has retry_after 1..10 seconds");
    check(/retry after \d+ seconds/i.test(refusal.message), "WS rate refusal message tells the user to retry after N seconds");
    check(!rateWs2.client.closed && !rateWs2.closeSeen, "WS stays open after rate refusal");
    await waitFor(() => server.getStdout().includes("chat: message rate limited user=ratelogin retry_after="), "WS message rate limit log");
    check(true, "WS message rate limit is logged with user and retry_after");
    // Same connection still works: a second send gets another clean refusal, not a drop.
    sendJson(rateWs2, { type: "message", text: "rate-msg-12" });
    await waitFor(() => rateWs2.got.filter((m) => m.type === "error" && m.status === 429).length >= 2, "second refusal on same connection");
    check(!rateWs2.client.closed && !rateWs2.closeSeen, "same connection handles a second rate refusal without dropping");
    check(!rateWs1.got.some((m) => m.text === "rate-msg-11"), "refused message is not broadcast to room");
    check(!readFileSync(logPath, "utf8").includes("rate-msg-11"), "refused message is not appended to chat-log.jsonl");
    console.log("ws message limit: 10/10s per user shared across sockets; 11th gets error status=429 code=rate_limited with retry_after, connection stays open and refusal is logged");
  }

  if (checks !== EXPECTED_SUITE_CHECKS["security"]) { console.error(`security: check count ${checks} does not match scripts/doc_counts.mjs=${EXPECTED_SUITE_CHECKS["security"]}`); process.exit(1); }
  console.log(`security tests passed: ${checks} checks`);
} finally {
  for (const server of servers) await killHard(server);
  rmSync(dir, { recursive: true, force: true });
}
process.exit(0);
