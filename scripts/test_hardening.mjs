#!/usr/bin/env node
// v0.52 hardening tests: verified-email gate, breach password check, mail
// worker without lock during SMTP I/O, bounce/DSN and admin retry/drop,
// Origin/Referer checks, and fixed admin role UI.
// Run from the repository root: node scripts/test_hardening.mjs

import { spawn, spawnSync } from "node:child_process";
import net from "node:net";
import tls from "node:tls";
import https from "node:https";
import path from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync, mkdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { createHash, createHmac } from "node:crypto";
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

async function waitFor(fn, label, timeout = 12000) {
  const start = Date.now();
  while (Date.now() - start < timeout) {
    const value = fn();
    if (value) return value;
    await delay(25);
  }
  throw new Error("timed out waiting for " + label);
}

function startChat(exe, args, port) {
  return new Promise((resolve, reject) => {
    const child = spawn(exe, args, { cwd: root, env: { ...process.env } });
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
      if (!settled && stdout.includes("http server listening on 0.0.0.0:" + port)) {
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

function stopChat(server) {
  return new Promise((resolve) => {
    const child = server.child;
    if (child.exitCode !== null || child.signalCode !== null) return resolve();
    child.once("exit", () => resolve());
    child.kill("SIGKILL");
  });
}

// A local server may close an idle keep-alive socket just as fetch sends on it.
// Retry only closed-socket failures (before a response exists), then read the full
// body inside the retry so a mid-body close is retried too.
function isClosedSocketError(e) {
  const text = String(e && (e.cause?.code || e.cause?.message || e.message) || e);
  return /other side closed|UND_ERR_SOCKET|ECONNRESET|EPIPE|socket hang up|fetch failed/i.test(text);
}

async function localFetchText(url, init) {
  let lastErr;
  for (let attempt = 0; attempt < 5; attempt++) {
    try {
      const res = await fetch(url, init);
      const text = await res.text();
      return { status: res.status, headers: res.headers, text };
    } catch (e) {
      lastErr = e;
      if (attempt < 4 && isClosedSocketError(e)) {
        await new Promise((r) => setTimeout(r, 25 * (attempt + 1)));
        continue;
      }
      throw e;
    }
  }
  throw lastErr;
}

async function getForm(base, urlPath, ip, cookie = "", ua = "Mozilla/5.0 Firefox/128.0") {
  const res = await localFetchText(base + urlPath, {
    redirect: "manual",
    headers: { connection: "close", "x-forwarded-for": ip, "user-agent": ua, ...(cookie ? { cookie } : {}) },
  });
  const html = res.text;
  const match = html.match(/name="csrf_token" value="([^"]+)"/);
  const set = res.headers.getSetCookie();
  return {
    status: res.status,
    html,
    csrf: match ? match[1] : "",
    cookie: set.length ? set[0].split(";")[0] : cookie,
    setCookies: set,
    location: res.headers.get("location") || "",
  };
}

async function postRaw(base, urlPath, body, ip, cookie = "", ua = "Mozilla/5.0 Firefox/128.0", extraHeaders = {}) {
  const res = await localFetchText(base + urlPath, {
    method: "POST",
    redirect: "manual",
    headers: {
      connection: "close",
      "content-type": "application/x-www-form-urlencoded",
      "x-forwarded-for": ip,
      "user-agent": ua,
      ...(cookie ? { cookie } : {}),
      ...extraHeaders,
    },
    body,
  });
  return { status: res.status, headers: res.headers, text: async () => res.text };
}

function formBody(csrf, fields) {
  const rest = Object.entries(fields)
    .map(([k, v]) => encodeURIComponent(k) + "=" + encodeURIComponent(v))
    .join("&");
  return "csrf_token=" + encodeURIComponent(csrf) + (rest ? "&" + rest : "");
}

function cookieNamed(setCookies, name) {
  return setCookies.map((c) => c.split(";")[0]).find((c) => c.startsWith(name + "=")) || "";
}

async function signup(base, username, email, password, ip = "198.51.100.10") {
  const f = await getForm(base, "/signup", ip);
  const r = await postRaw(base, "/signup", formBody(f.csrf, { username, email, password }), ip, f.cookie);
  const text = await r.text();
  return { status: r.status, text };
}

async function login(base, username, password, ip = "198.51.100.11", ua = "Mozilla/5.0 Firefox/128.0") {
  const f = await getForm(base, "/login", ip, "", ua);
  const r = await postRaw(base, "/login", formBody(f.csrf, { username, password }), ip, f.cookie, ua);
  const text = await r.text();
  return {
    status: r.status,
    text,
    location: r.headers.get("location") || "",
    session: cookieNamed(r.headers.getSetCookie(), "velith_session"),
    pending: cookieNamed(r.headers.getSetCookie(), "velith_2fa"),
  };
}

function readJson(pathname) {
  return JSON.parse(readFileSync(pathname, "utf8"));
}

function lastToken(mailPath, kind) {
  if (!existsSync(mailPath)) return "";
  const text = readFileSync(mailPath, "utf8");
  const re = kind === "reset" ? /\/reset\?token=([A-Za-z0-9_-]+)/g : /\/verify-email\?token=([A-Za-z0-9_-]+)/g;
  let token = "";
  for (const m of text.matchAll(re)) token = m[1];
  return token;
}

async function verifyLatest(base, dir, ip = "198.51.100.15") {
  const token = lastToken(path.join(dir, "mail.log"), "verify");
  const g = await getForm(base, "/verify-email?token=" + token, ip);
  const r = await postRaw(base, "/verify-email", formBody(g.csrf, { token }), ip, g.cookie);
  await r.text();
  return r.status;
}

function wsStatus(port, cookie = "") {
  return new Promise((resolve, reject) => {
    const sock = net.connect(port, "127.0.0.1", () => {
      const key = Buffer.from("0123456789abcdef").toString("base64");
      sock.write(
        "GET /ws HTTP/1.1\r\nHost: 127.0.0.1:" + port +
          "\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Key: " + key +
          "\r\nSec-WebSocket-Version: 13\r\n" + (cookie ? "Cookie: " + cookie + "\r\n" : "") + "\r\n",
      );
    });
    let buf = "";
    sock.on("data", (d) => {
      buf += d.toString("latin1");
      const idx = buf.indexOf("\r\n");
      if (idx >= 0) {
        const status = Number(buf.slice(0, idx).split(" ")[1] || 0);
        sock.destroy();
        resolve(status);
      }
    });
    sock.on("error", reject);
    sock.setTimeout(4000, () => sock.destroy(new Error("ws probe timeout")));
  });
}

// Minimal SMTP server with slow-delivery control.
class TestSmtp {
  constructor() {
    this.slowTo = "";
    this.slowMs = 0;
    this.mode = "accept";
    this.messages = [];
    this.rcpt = 0;
    this.inSlow = false;
    this.startedSlow = 0;
    this.sockets = new Set();
    this.server = null;
    this.port = 0;
  }
  async start() {
    this.server = net.createServer((socket) => {
      this.sockets.add(socket);
      socket.on("close", () => this.sockets.delete(socket));
      socket.on("error", () => {});
      let buf = "";
      let dataMode = false;
      let dataLines = [];
      let slow = false;
      const line = (text) => {
        try {
          socket.write(text + "\r\n");
        } catch {}
      };
      line("220 smtp.test.local ESMTP Velith hardening test server");
      if (this.mode === "down") {
        line("421 4.3.2 Service not available");
        socket.end();
        return;
      }
      socket.on("data", (chunk) => {
        buf += chunk.toString("latin1");
        while (true) {
          const idx = buf.indexOf("\r\n");
          if (idx < 0) break;
          const text = buf.slice(0, idx);
          buf = buf.slice(idx + 2);
          if (dataMode) {
            if (text === ".") {
              dataMode = false;
              const body = dataLines.join("\r\n");
              const finish = () => {
                if (this.mode === "perm") {
                  line("550 5.7.1 Message rejected permanently");
                } else {
                  this.messages.push(body);
                  line("250 2.0.0 Message accepted for delivery");
                }
                if (slow) {
                  slow = false;
                  this.inSlow = false;
                }
              };
              if (slow && this.slowMs > 0) {
                setTimeout(finish, this.slowMs);
              } else {
                finish();
              }
              dataLines = [];
            } else {
              dataLines.push(text);
            }
            continue;
          }
          const upper = text.toUpperCase();
          if (upper.startsWith("EHLO ")) {
            socket.write("250-smtp.test.local\r\n250 SIZE 10485760\r\n");
          } else if (upper.startsWith("MAIL FROM:")) {
            line("250 2.1.0 Originator OK");
          } else if (upper.startsWith("RCPT TO:")) {
            this.rcpt++;
            const rcpt = upper.slice(upper.indexOf(":") + 1).trim();
            if (this.slowTo && rcpt.includes(this.slowTo.toUpperCase())) {
              slow = true;
            }
            if (this.mode === "perm") line("550 5.1.1 No such recipient");
            else if (this.mode === "temp") line("451 4.2.1 Temporary local problem, try again");
            else line("250 2.1.5 Recipient OK");
          } else if (upper === "DATA") {
            dataMode = true;
            dataLines = [];
            line("354 End data with <CR><LF>.<CR><LF>");
          } else if (upper === "QUIT") {
            line("221 2.0.0 Bye");
            socket.end();
          } else if (upper === "RSET" || upper === "NOOP") {
            line("250 2.0.0 OK");
          } else {
            line("502 5.5.2 Command not implemented");
          }
        }
      });
    });
    await new Promise((resolve) => this.server.listen(0, "127.0.0.1", resolve));
    this.port = this.server.address().port;
    return this;
  }
  async stop() {
    for (const s of this.sockets) {
      try {
        s.destroy();
      } catch {}
    }
    await new Promise((resolve) => this.server.close(() => resolve()));
  }
}

function run(cmd, args, cwd) {
  const r = spawnSync(cmd, args, { cwd, encoding: "utf8" });
  assert.equal(r.status, 0, cmd + " failed: " + (r.stderr || r.stdout));
}

function makeTlsFixture(dir) {
  mkdirSync(dir, { recursive: true });
  const ext = path.join(dir, "ext.cnf");
  writeFileSync(ext, "subjectAltName=IP:127.0.0.1,DNS:localhost\nbasicConstraints=CA:FALSE\nkeyUsage=digitalSignature,keyEncipherment\nextendedKeyUsage=serverAuth\n");
  run("openssl", ["req", "-x509", "-newkey", "rsa:2048", "-nodes", "-keyout", "root.key", "-out", "root.pem", "-days", "30", "-subj", "/CN=Velith Hardening Root", "-addext", "basicConstraints=critical,CA:TRUE", "-addext", "keyUsage=critical,keyCertSign,cRLSign"], dir);
  run("openssl", ["req", "-newkey", "rsa:2048", "-nodes", "-keyout", "leaf.key", "-out", "leaf.csr", "-subj", "/CN=127.0.0.1"], dir);
  run("openssl", ["x509", "-req", "-in", "leaf.csr", "-CA", "root.pem", "-CAkey", "root.key", "-CAcreateserial", "-out", "leaf.pem", "-days", "30", "-extfile", "ext.cnf"], dir);
  return { cert: readFileSync(path.join(dir, "leaf.pem")), key: readFileSync(path.join(dir, "leaf.key")), ca: path.join(dir, "root.pem") };
}

const work = mkdtempSync(path.join(tmpdir(), "velith-hardening-"));
const exe = path.join(work, "chat-server");
let servers = [];
let smtpServers = [];
let httpsServer = null;
try {
  const build = spawnSync(process.execPath, [cli, "build", "examples/chat-server/main.vel", "-o", exe], { cwd: root, encoding: "utf8" });
  check(build.status === 0 && existsSync(exe), "chat server compiles: " + (build.stderr || ""));
  const baseArgs = ["--breach-check", "offline"];

  // ---- 1. Verified-email gate, resend, expiry ----
  {
    const dir = path.join(work, "gate");
    const port = await freePort();
    const s = await startChat(exe, ["--port", String(port), "--data", dir, ...baseArgs, "--admin", "boss"], port);
    servers.push(s);
    const base = `http://127.0.0.1:${port}`;
    const ip = "198.51.100.30";
    check((await signup(base, "gate", "gate@example.com", "gate pass 123", ip)).status === 200, "gate signup");
    check((await signup(base, "boss", "boss@example.com", "boss password 123", ip)).status === 200, "boss signup");
    const g = await login(base, "gate", "gate pass 123", ip);
    check(g.status === 303 && g.session.length > 0, "unverified account can still sign in");
    const home = await getForm(base, "/", ip, g.session);
    check(home.status === 200 && home.html.includes("Check your inbox") && home.html.includes("Resend verification email"), "unverified home shows check-inbox page with resend");
    check(home.html.includes("gate@example.com") === false && home.html.includes("g***@example.com"), "check-inbox page masks the email");
    check((await wsStatus(port, g.session)) === 403, "unverified account WebSocket handshake gets 403");
    const acct = await getForm(base, "/account", ip, g.session);
    check(acct.status === 200 && acct.html.includes("/account/email"), "unverified account can open account settings");
    // Origin checks on the resend POST.
    const mismatch = await postRaw(base, "/verify-email/resend", formBody(home.csrf, {}), ip, g.session, "Mozilla/5.0 Firefox/128.0", { origin: "https://evil.example" });
    check(mismatch.status === 403, "mismatching Origin gets 403 on resend");
    await mismatch.text();
    const badRef = await postRaw(base, "/verify-email/resend", formBody(home.csrf, {}), ip, g.session, "Mozilla/5.0 Firefox/128.0", { referer: "https://evil.example/form" });
    check(badRef.status === 403, "mismatching Referer gets 403 on resend");
    await badRef.text();
    const okOrigin = await postRaw(base, "/verify-email/resend", formBody(home.csrf, {}), ip, g.session, "Mozilla/5.0 Firefox/128.0", { origin: "http://127.0.0.1:" + port });
    const okOriginText = await okOrigin.text();
    check(okOrigin.status === 200 && okOriginText.includes("Check your inbox") && okOriginText.includes("If a verification is pending"), "matching Origin resend returns generic check-inbox answer");
    const noOrigin = await postRaw(base, "/verify-email/resend", formBody(home.csrf, {}), ip, g.session);
    check(noOrigin.status === 200, "absent Origin and Referer with valid CSRF is allowed");
    await noOrigin.text();
    check(readFileSync(path.join(dir, "audit.jsonl"), "utf8").includes('"event":"email_verification_resent"'), "resend is audited");
    const oldToken = lastToken(path.join(dir, "mail.log"), "verify");
    check((await verifyLatest(base, dir, ip)) === 200, "email verification completes");
    check(oldToken.length === 43, "verification token was issued");
    const gateAfter = await login(base, "gate", "gate pass 123", ip);
    const homeOk = await getForm(base, "/", ip, gateAfter.session);
    check(homeOk.status === 200 && !homeOk.html.includes("Check your inbox") && homeOk.html.includes("Velith Chat"), "verified account sees chat page");
    check((await wsStatus(port, gateAfter.session)) === 101, "verified account WebSocket handshake gets 101");
    // Expiry: account older than 7 days and still unverified cannot log in.
    check((await signup(base, "oldacct", "old@example.com", "old pass 123", ip)).status === 200, "old account signup");
    const usersPath = path.join(dir, "users.json");
    const users = readJson(usersPath);
    for (const u of users.users) {
      if (u.username === "oldacct") u.created_at = Date.now() - 8 * 86400000;
    }
    writeFileSync(usersPath, JSON.stringify(users, null, 2) + "\n");
    const oldLogin = await login(base, "oldacct", "old pass 123", ip);
    check(oldLogin.status === 403 && oldLogin.text.includes("Email not verified") && oldLogin.text.includes("days old"), "unverified account older than 7 days is blocked from login with clear message");
    check(readFileSync(path.join(dir, "audit.jsonl"), "utf8").includes("unverified_expired"), "expired unverified login failure is audited");
    check(s.getStdout().includes("ws upgrade refused /ws (gate)") || s.getStdout().includes("(gate)"), "server log records the WS gate refusal");
    await stopChat(s);
    servers = servers.filter((x) => x !== s);
    console.log("gate: check-inbox page, resend CSRF/Origin/audit, WS 403, verified 101, 7-day expiry block; checks=" + checks);
  }

  // ---- 2. Breach password check: offline list + local HTTPS range API ----
  {
    const dir = path.join(work, "breach");
    const port = await freePort();
    const s = await startChat(exe, ["--port", String(port), "--data", dir, ...baseArgs], port);
    servers.push(s);
    const base = `http://127.0.0.1:${port}`;
    const ip = "198.51.100.31";
    const weakSignup = await signup(base, "weak", "weak@example.com", "password", ip);
    check(weakSignup.status === 400 && weakSignup.text.includes("too common or appears in known data breaches"), "offline breach list rejects signup password");
    check((await signup(base, "loader", "loader@example.com", "loader pass 123", ip)).status === 200, "control signup");
    const ul = await login(base, "loader", "loader pass 123", ip);
    const acct = await getForm(base, "/account", ip, ul.session);
    const weakChange = await postRaw(base, "/account/password", formBody(acct.csrf, { current_password: "loader pass 123", new_password: "qwerty123", confirm_password: "qwerty123" }), ip, ul.session);
    check(weakChange.status === 400 && (await weakChange.text()).includes("too common or appears in known data breaches"), "offline breach list rejects password change");
    const stillLogin = await login(base, "loader", "loader pass 123", ip);
    check(stillLogin.status === 303, "password unchanged after breach rejection");
    const f = await getForm(base, "/forgot", ip);
    const fr = await postRaw(base, "/forgot", formBody(f.csrf, { username: "loader" }), ip, f.cookie);
    await fr.text();
    const resetToken = lastToken(path.join(dir, "mail.log"), "reset");
    const rf = await getForm(base, "/reset?token=" + resetToken, ip);
    const weakReset = await postRaw(base, "/reset", formBody(rf.csrf, { token: resetToken, new_password: "12345678", confirm_password: "12345678" }), ip, rf.cookie);
    check(weakReset.status === 400 && (await weakReset.text()).includes("too common or appears in known data breaches"), "offline breach list rejects password reset");
    const strongReset = await postRaw(base, "/reset", formBody(rf.csrf, { token: resetToken, new_password: "new strong pass 456", confirm_password: "new strong pass 456" }), ip, rf.cookie);
    await strongReset.text();
    check(strongReset.status === 200, "strong password still resets");
    check(!readFileSync(path.join(dir, "audit.jsonl"), "utf8").includes("qwerty123"), "breach-rejected password never written to audit log");
    await stopChat(s);
    servers = servers.filter((x) => x !== s);

    // Local HTTPS range API: only the 5-hex prefix in the request path; suffix matched locally.
    const tlsDir = path.join(work, "tls");
    const fx = makeTlsFixture(tlsDir);
    const apiPort = await freePort();
    const apiRequests = [];
    const targetPassword = "api breach target 123";
    const sha = createHash("sha1").update(targetPassword).digest("hex").toUpperCase();
    httpsServer = https.createServer({ key: fx.key, cert: fx.cert }, (req, res) => {
      apiRequests.push(req.url);
      const prefix = sha.slice(0, 5);
      let body = "";
      if (req.url === "/range/" + prefix) body = sha.slice(5) + ":7\r\n" + "0".repeat(35) + ":3\r\n";
      else body = "0".repeat(35) + ":0\r\n";
      res.writeHead(200, { "content-type": "text/plain" });
      res.end(body);
    });
    await new Promise((resolve) => httpsServer.listen(apiPort, "127.0.0.1", resolve));
    const dir2 = path.join(work, "breach-api");
    const port2 = await freePort();
    const s2 = await startChat(exe, [
      "--port", String(port2), "--data", dir2,
      "--breach-api-base", "https://127.0.0.1:" + apiPort,
      "--breach-api-trust", fx.ca, "--breach-timeout-ms", "3000",
    ], port2);
    servers.push(s2);
    const base2 = `http://127.0.0.1:${port2}`;
    const hit = await signup(base2, "apihit", "apihit@example.com", targetPassword, "198.51.100.32");
    check(hit.status === 400 && hit.text.includes("known data breaches"), "range API suffix hit rejects password");
    check(apiRequests.length > 0 && apiRequests.every((u) => /^\/range\/[0-9A-F]{5}$/.test(u)), "only the 5-char SHA-1 prefix is sent in the range request");
    check(!apiRequests.some((u) => u.includes(sha.slice(5))), "SHA-1 suffix never leaves the server");
    check(!s2.getStdout().includes(targetPassword), "password never appears in server log");
    const ok = await signup(base2, "apiok", "apiok@example.com", "clean unique password 789", "198.51.100.33");
    check(ok.status === 200, "range API miss accepts password");
    // Unreachable API fails open to offline list: a common password is still rejected, a clean one accepted.
    await stopChat(s2);
    servers = servers.filter((x) => x !== s2);
    const dir3 = path.join(work, "breach-down");
    const port3 = await freePort();
    const s3 = await startChat(exe, ["--port", String(port3), "--data", dir3, "--breach-api-base", "https://127.0.0.1:9", "--breach-timeout-ms", "400"], port3);
    servers.push(s3);
    const base3 = `http://127.0.0.1:${port3}`;
    const downWeak = await signup(base3, "downweak", "downweak@example.com", "qwerty123", "198.51.100.34");
    check(downWeak.status === 400 && downWeak.text.includes("known data breaches"), "unreachable API falls back to offline list");
    const downClean = await signup(base3, "downclean", "downclean@example.com", "offline clean password 321", "198.51.100.35");
    check(downClean.status === 200, "unreachable API fails open for a clean password");
    check(s3.getStdout().includes("source=offline_fallback"), "API failure logs offline fallback without the password");
    await stopChat(s3);
    servers = servers.filter((x) => x !== s3);
    console.log("breach: offline list signup/change/reset, local HTTPS range API prefix-only, fail-open offline fallback; checks=" + checks);
  }

  // ---- 3. Mail worker: slow send does not block another process; lease expiry ----
  {
    const smtp = await new TestSmtp().start();
    smtpServers.push(smtp);
    const dir = path.join(work, "worker");
    const portA = await freePort();
    const portB = await freePort();
    const argsA = [
      "--port", String(portA), "--data", dir,
      "--smtp-host", "127.0.0.1", "--smtp-port", String(smtp.port),
      "--smtp-security", "plain", "--smtp-allow-insecure",
      "--mail-tick-ms", "50", "--mail-lease-ms", "5000", "--mail-retry-base-ms", "100",
      ...baseArgs,
    ];
    const argsB = [
      "--port", String(portB), "--data", dir,
      "--smtp-host", "127.0.0.1", "--smtp-port", String(smtp.port),
      "--smtp-security", "plain", "--smtp-allow-insecure",
      "--mail-tick-ms", "50", "--mail-lease-ms", "5000", "--mail-retry-base-ms", "100",
      ...baseArgs,
    ];
    smtp.slowTo = "slow@example.com";
    smtp.slowMs = 1500;
    const sA = await startChat(exe, argsA, portA);
    const sB = await startChat(exe, argsB, portB);
    servers.push(sA, sB);
    const A = `http://127.0.0.1:${portA}`;
    const B = `http://127.0.0.1:${portB}`;
    const slowSignupPromise = signup(A, "slowuser", "slow@example.com", "slow pass 123", "198.51.100.40");
    const qPath = path.join(dir, "mailq.json");
    await waitFor(() => existsSync(qPath) && readJson(qPath).jobs.some((j) => j.to === "slow@example.com" && j.status === "inflight"), "slow job is in flight with a lease");
    check(smtp.rcpt >= 1, "slow SMTP attempt started");
    const t0 = Date.now();
    const fastSignup = await signup(B, "fastuser", "fast@example.com", "fast pass 123", "198.51.100.41");
    const fastMs = Date.now() - t0;
    check(fastSignup.status === 200, "other process enqueues while slow send runs");
    await waitFor(() => readJson(qPath).jobs.some((j) => j.to === "fast@example.com") === false && readJson(qPath).jobs.some((j) => j.to === "slow@example.com"), "fast job delivered while slow job still queued");
    check(smtp.messages.some((m) => m.includes("fast@example.com")), "fast message delivered before slow finished");
    check(fastMs < 1200, "enqueue and fast delivery were not blocked by slow SMTP I/O (measured " + fastMs + " ms)");
    const slowSignupResult = await slowSignupPromise;
    check(slowSignupResult.status === 200, "slow job signup completes");
    await waitFor(() => readJson(qPath).jobs.length === 0, "slow job eventually delivered");
    check(smtp.messages.some((m) => m.includes("slow@example.com")), "slow message delivered after its lease");
    await stopChat(sB);
    servers = servers.filter((x) => x !== sB);
    // Crashed worker: kill A while a job is in flight; after lease expiry B retries it.
    smtp.slowTo = "crash@example.com";
    smtp.slowMs = 1000;
    const portC = await freePort();
    const sC = await startChat(exe, [
      "--port", String(portC), "--data", dir,
      "--smtp-host", "127.0.0.1", "--smtp-port", String(smtp.port),
      "--smtp-security", "plain", "--smtp-allow-insecure",
      "--mail-tick-ms", "50", "--mail-lease-ms", "300", "--mail-retry-base-ms", "100",
      ...baseArgs,
    ], portC);
    servers.push(sC);
    const C = `http://127.0.0.1:${portC}`;
    const crashSignupPromise = signup(C, "crashuser", "crash@example.com", "crash pass 123", "198.51.100.42");
    crashSignupPromise.catch(() => {});
    await waitFor(() => existsSync(qPath) && readJson(qPath).jobs.some((j) => j.to === "crash@example.com" && j.status === "inflight"), "crash job claimed");
    await stopChat(sC);
    servers = servers.filter((x) => x !== sC);
    check(readJson(qPath).jobs.some((j) => j.to === "crash@example.com" && j.status === "inflight"), "killed worker leaves the in-flight lease on disk");
    const portD = await freePort();
    const sD = await startChat(exe, [
      "--port", String(portD), "--data", dir,
      "--smtp-host", "127.0.0.1", "--smtp-port", String(smtp.port),
      "--smtp-security", "plain", "--smtp-allow-insecure",
      "--mail-tick-ms", "50", "--mail-lease-ms", "300", "--mail-retry-base-ms", "100",
      ...baseArgs,
    ], portD);
    servers.push(sD);
    await waitFor(() => readJson(qPath).jobs.length === 0, "expired lease retried after worker crash", 8000);
    check(smtp.messages.some((m) => m.includes("crash@example.com")), "crashed job delivered after lease expiry");
    await stopChat(sA);
    await stopChat(sD);
    servers = servers.filter((x) => x !== sA && x !== sD);
    console.log("worker: slow send does not block another process's enqueue/send (fast " + fastMs + " ms), expired lease after kill retried; checks=" + checks);
  }

  // ---- 4. Bounce DSN failure, admin retry/drop, role fixed UI ----
  {
    const dir = path.join(work, "bounce");
    const port = await freePort();
    const downSmtp = await new TestSmtp().start();
    downSmtp.mode = "temp";
    smtpServers.push(downSmtp);
    const deadPort = downSmtp.port;
    const s = await startChat(exe, [
      "--port", String(port), "--data", dir,
      "--smtp-host", "127.0.0.1", "--smtp-port", String(deadPort),
      "--smtp-security", "plain", "--smtp-allow-insecure",
      "--mail-tick-ms", "60", "--mail-retry-base-ms", "60000", "--mail-max-attempts", "5",
      "--admin", "boss", ...baseArgs,
    ], port);
    servers.push(s);
    const base = `http://127.0.0.1:${port}`;
    const ip = "198.51.100.50";
    check((await signup(base, "boss", "boss@example.com", "boss password 123", ip)).status === 200, "boss signup");
    check((await signup(base, "bouncee", "bouncee@example.com", "bounce pass 123", ip)).status === 200, "bouncee signup");
    check((await signup(base, "regular", "regular@example.com", "regular pass 123", ip)).status === 200, "regular signup");
    const qPath = path.join(dir, "mailq.json");
    await waitFor(() => existsSync(qPath) && readJson(qPath).jobs.some((j) => j.to === "bouncee@example.com" && j.attempts >= 1), "bouncee job attempted");
    // Write a DSN bounce for the queued job and let the tick parse it.
    const dsn = "From: MAILER-DAEMON@mx.example.com\nTo: noreply@example.com\nSubject: Undelivered Mail Returned to Sender\n\nFinal-Recipient: rfc822; bouncee@example.com\nAction: failed\nStatus: 5.1.1\nDiagnostic-Code: smtp; 550 5.1.1 User unknown\n";
    writeFileSync(path.join(dir, "bounce.log"), dsn);
    await waitFor(() => readJson(qPath).jobs.some((j) => j.to === "bouncee@example.com" && j.status === "failed"), "DSN bounce marks job failed");
    const failedJob = readJson(qPath).jobs.find((j) => j.to === "bouncee@example.com");
    check(failedJob.smtp_code === 550 && failedJob.last_error === "dsn: 5.1.1", "bounce records SMTP code 550 and short DSN reason");
    check(readFileSync(path.join(dir, "bounce.log"), "utf8") === "", "bounce inbox is emptied after processing");
    const boss = await login(base, "boss", "boss password 123", ip);
    const admin = await getForm(base, "/admin", ip, boss.session);
    check(admin.status === 200 && admin.html.includes("role fixed (--admin)"), "CLI --admin account is shown as role fixed");
    check(admin.html.includes("Make admin") && admin.html.includes("action=\"/admin/role\""), "regular accounts have a role change form");
    const mq = await getForm(base, "/admin/mailq", ip, boss.session);
    check(mq.status === 200 && mq.html.includes("Retry job") && mq.html.includes("Drop job") && mq.html.includes("smtp_code=550"), "admin mailq shows failed job retry/drop and SMTP code");
    const noCsrfRetry = await postRaw(base, "/admin/mailq/retry", "id=" + failedJob.id, ip, boss.session);
    check(noCsrfRetry.status === 403, "admin retry requires CSRF");
    await noCsrfRetry.text();
    const retry = await postRaw(base, "/admin/mailq/retry", formBody(mq.csrf, { id: failedJob.id }), ip, boss.session);
    check(retry.status === 303, "admin retry redirects");
    await retry.text();
    check(readJson(qPath).jobs.some((j) => j.id === failedJob.id && j.attempts === 0 && j.status !== "failed"), "retried job returns to pending with attempts reset");
    // Queue a second DSN failure and drop it.
    writeFileSync(path.join(dir, "bounce.log"), dsn);
    await waitFor(() => readJson(qPath).jobs.some((j) => j.id === failedJob.id && j.status === "failed"), "retried job can be marked failed by a second bounce");
    const mq2 = await getForm(base, "/admin/mailq", ip, boss.session);
    const drop = await postRaw(base, "/admin/mailq/drop", formBody(mq2.csrf, { id: failedJob.id }), ip, boss.session);
    check(drop.status === 303, "admin drop redirects");
    await drop.text();
    check(readJson(qPath).jobs.every((j) => j.id !== failedJob.id), "dropped job is removed from mailq.json");
    const audit = readFileSync(path.join(dir, "audit.jsonl"), "utf8");
    check(audit.includes('"event":"mail_retry"') && audit.includes('"event":"mail_drop"'), "admin retry and drop are audited");
    // Role change on regular account and refusal for self/configured admin.
    const role = await postRaw(base, "/admin/role", formBody(admin.csrf, { username: "regular", role: "admin" }), ip, boss.session);
    check(role.status === 303, "admin promotes a regular account");
    await role.text();
    check(readJson(path.join(dir, "users.json")).users.find((u) => u.username === "regular").role === "admin", "promoted role saved");
    check(readFileSync(path.join(dir, "audit.jsonl"), "utf8").includes('"event":"role_change"'), "role change is audited");
    const selfDemote = await postRaw(base, "/admin/role", formBody(admin.csrf, { username: "boss", role: "user" }), ip, boss.session);
    check(selfDemote.status === 400, "admin cannot demote self");
    await selfDemote.text();
    const demoteOtherCli = await postRaw(base, "/admin/role", formBody(admin.csrf, { username: "boss", role: "user" }), ip, boss.session);
    check(demoteOtherCli.status === 400, "configured --admin account cannot be demoted");
    await demoteOtherCli.text();
    const regularAdmin = await login(base, "regular", "regular pass 123", ip);
    const regAdminPage = await getForm(base, "/admin", ip, regularAdmin.session);
    check(regAdminPage.status === 200 && regAdminPage.html.includes("your role (cannot change here)"), "own promoted admin role is shown as fixed on the admin page");
    const cliFix = await postRaw(base, "/admin/role", formBody(regAdminPage.csrf, { username: "boss", role: "user" }), ip, regularAdmin.session);
    check(cliFix.status === 400, "another admin also cannot demote a configured --admin account");
    await cliFix.text();
    await stopChat(s);
    servers = servers.filter((x) => x !== s);
    console.log("bounce/admin: DSN marks failed with 550/reason, retry/drop CSRF + audit, fixed role UI, self/--admin demotion refused; checks=" + checks);
  }

  // ---- 5. Origin/Referer checks on authenticated state-changing POST ----
  {
    const dir = path.join(work, "origin");
    const port = await freePort();
    const s = await startChat(exe, ["--port", String(port), "--data", dir, ...baseArgs], port);
    servers.push(s);
    const base = `http://127.0.0.1:${port}`;
    const ip = "198.51.100.60";
    check((await signup(base, "originuser", "origin@example.com", "origin pass 123", ip)).status === 200, "origin signup");
    const l = await login(base, "originuser", "origin pass 123", ip);
    const acct = await getForm(base, "/account", ip, l.session);
    const evil = await postRaw(base, "/account/password", formBody(acct.csrf, { current_password: "origin pass 123", new_password: "changed pass 456", confirm_password: "changed pass 456" }), ip, l.session, "Mozilla/5.0 Firefox/128.0", { origin: "https://evil.example" });
    check(evil.status === 403, "mismatching Origin blocks password change with 403");
    await evil.text();
    const stillOld = await login(base, "originuser", "origin pass 123", ip);
    check(stillOld.status === 303, "state did not change on Origin mismatch");
    const evilRef = await postRaw(base, "/account/password", formBody(acct.csrf, { current_password: "origin pass 123", new_password: "changed pass 456", confirm_password: "changed pass 456" }), ip, l.session, "Mozilla/5.0 Firefox/128.0", { referer: "https://evil.example/page" });
    check(evilRef.status === 403, "mismatching Referer blocks with 403 (Origin absent)");
    await evilRef.text();
    const match = await postRaw(base, "/account/password", formBody(acct.csrf, { current_password: "origin pass 123", new_password: "changed pass 456", confirm_password: "changed pass 456" }), ip, l.session, "Mozilla/5.0 Firefox/128.0", { origin: "http://127.0.0.1:" + port });
    check(match.status === 200, "matching Origin allows password change");
    await match.text();
    const matchRef = await login(base, "originuser", "changed pass 456", ip);
    const acct2 = await getForm(base, "/account", ip, matchRef.session);
    const refOk = await postRaw(base, "/account/password", formBody(acct2.csrf, { current_password: "changed pass 456", new_password: "final pass 789", confirm_password: "final pass 789" }), ip, matchRef.session, "Mozilla/5.0 Firefox/128.0", { referer: "http://127.0.0.1:" + port + "/account" });
    check(refOk.status === 200, "matching Referer allows password change");
    await refOk.text();
    const noOrigin = await login(base, "originuser", "final pass 789", ip);
    const acct3 = await getForm(base, "/account", ip, noOrigin.session);
    const absentOk = await postRaw(base, "/account/password", formBody(acct3.csrf, { current_password: "final pass 789", new_password: "last pass 321", confirm_password: "last pass 321" }), ip, noOrigin.session);
    check(absentOk.status === 200, "absent Origin/Referer with valid CSRF is allowed for non-browser clients");
    await absentOk.text();
    await stopChat(s);
    servers = servers.filter((x) => x !== s);
    console.log("origin: mismatching Origin and Referer 403, matching allowed, absent allowed with CSRF; checks=" + checks);
  }

  console.log("hardening: " + checks + " checks; verified-email gate, breach passwords, lock-free mail worker + lease, DSN bounce + admin retry/drop, Origin/Referer, fixed admin UI");
} finally {
  for (const s of servers) {
    try {
      await stopChat(s);
    } catch {}
  }
  for (const smtp of smtpServers) {
    try {
      await smtp.stop();
    } catch {}
  }
  if (httpsServer) {
    try {
      await new Promise((resolve) => httpsServer.close(resolve));
    } catch {}
  }
  rmSync(work, { recursive: true, force: true });
}
