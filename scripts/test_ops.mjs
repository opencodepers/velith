#!/usr/bin/env node
import { EXPECTED_SUITE_CHECKS } from "./doc_counts.mjs";
// v0.51 operations tests: shared durable token store, durable mail queue with
// retry, audit log, per-device sessions, admin 2FA reset, and role change.
// Run from the repository root: node scripts/test_ops.mjs

import { spawn, spawnSync } from "node:child_process";
import net from "node:net";
import path from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync, statSync, readdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { createHmac } from "node:crypto";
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

async function getForm(base, urlPath, ip, cookie = "", ua = "Mozilla/5.0 Firefox/128.0") {
  const res = await fetch(base + urlPath, {
    redirect: "manual",
    headers: { "x-forwarded-for": ip, "user-agent": ua, ...(cookie ? { cookie } : {}) },
  });
  const html = await res.text();
  const match = html.match(/name="csrf_token" value="([^"]+)"/);
  const set = res.headers.getSetCookie();
  return {
    status: res.status,
    html,
    csrf: match ? match[1] : "",
    cookie: set.length ? set[0].split(";")[0] : cookie,
    setCookies: set,
    location: res.headers.get("location") || "",
    res,
  };
}

async function postRaw(base, urlPath, body, ip, cookie = "", ua = "Mozilla/5.0 Firefox/128.0") {
  return fetch(base + urlPath, {
    method: "POST",
    redirect: "manual",
    headers: {
      "content-type": "application/x-www-form-urlencoded",
      "x-forwarded-for": ip,
      "user-agent": ua,
      ...(cookie ? { cookie } : {}),
    },
    body,
  });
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
  await r.text();
  return r.status;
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
    setCookies: r.headers.getSetCookie(),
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

function b32decode(s) {
  const alpha = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
  let bits = 0;
  let val = 0;
  const bytes = [];
  for (const ch of s.toUpperCase().replace(/=+$/, "")) {
    val = (val << 5) | alpha.indexOf(ch);
    bits += 5;
    if (bits >= 8) {
      bytes.push((val >> (bits - 8)) & 255);
      bits -= 8;
    }
  }
  return Buffer.from(bytes);
}

function totpAtStep(secret, step, digits = 6) {
  const counter = Buffer.alloc(8);
  counter.writeUInt32BE(step, 4);
  const h = createHmac("sha1", b32decode(secret)).update(counter).digest();
  const o = h[h.length - 1] & 15;
  const n = ((h[o] & 127) << 24) | (h[o + 1] << 16) | (h[o + 2] << 8) | h[o + 3];
  return String(n % 10 ** digits).padStart(digits, "0");
}

// Minimal local SMTP server. mode: accept | temp (451) | perm (550) | down.
class FlakySmtp {
  constructor() {
    this.mode = "accept";
    this.rcpt = 0;
    this.messages = [];
    this.sockets = new Set();
    this.server = null;
    this.port = 0;
  }
  async start() {
    this.server = net.createServer((socket) => {
      this.sockets.add(socket);
      socket.on("close", () => this.sockets.delete(socket));
      socket.on("error", () => {});
      if (this.mode === "down") {
        try {
          socket.end("421 4.3.2 Service not available\r\n");
        } catch {}
        return;
      }
      let buf = "";
      let dataMode = false;
      let dataLines = [];
      const line = (text) => {
        try {
          socket.write(text + "\r\n");
        } catch {}
      };
      line("220 smtp.test.local ESMTP Velith flaky test server");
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
              if (this.mode === "perm") {
                line("550 5.7.1 Message rejected permanently");
              } else {
                this.messages.push(dataLines.join("\r\n"));
                line("250 2.0.0 Message accepted for delivery");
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
            if (this.mode === "temp") line("451 4.2.1 Temporary local problem, try again");
            else if (this.mode === "perm") line("550 5.1.1 No such recipient");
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

const work = mkdtempSync(path.join(tmpdir(), "velith-ops-"));
const exe = path.join(work, "chat-server");
let servers = [];
let smtpServers = [];
try {
  const build = spawnSync(process.execPath, [cli, "build", "examples/chat-server/main.vel", "-o", exe], { cwd: root, encoding: "utf8" });
  check(build.status === 0 && existsSync(exe), "chat server compiles: " + (build.stderr || ""));

  // ---- 1. Shared durable token store across two processes ----
  {
    const dir = path.join(work, "tokens");
    const portA = await freePort();
    const portB = await freePort();
    const sA = await startChat(exe, ["--port", String(portA), "--data", dir], portA);
    const sB = await startChat(exe, ["--port", String(portB), "--data", dir], portB);
    servers.push(sA, sB);
    const A = `http://127.0.0.1:${portA}`;
    const B = `http://127.0.0.1:${portB}`;
    check(await signup(A, "alice", "alice@example.com", "correct horse battery") === 200, "A signup accepted");
    const token = lastToken(path.join(dir, "mail.log"), "verify");
    check(token.length === 43, "verification token issued to file mail");
    const tokensPath = path.join(dir, "tokens.json");
    const store = readJson(tokensPath);
    check(store.tokens.length === 1 && /^[0-9a-f]{64}$/.test(store.tokens[0].token_hash), "tokens.json stores a SHA-256 hash");
    check(!readFileSync(tokensPath, "utf8").includes(token), "tokens.json never stores the raw token");

    // B consumes; A cannot reuse.
    const g = await getForm(B, "/verify-email?token=" + token, "198.51.100.20");
    check(g.status === 200 && g.html.includes("Confirm"), "process B sees the pending link");
    const r = await postRaw(B, "/verify-email", formBody(g.csrf, { token }), "198.51.100.20", g.cookie);
    check(r.status === 200, "process B consumes the shared token");
    const reuseA = await postRaw(A, "/verify-email", formBody(g.csrf, { token }), "198.51.100.20", g.cookie);
    check(reuseA.status === 400, "process A cannot reuse a token consumed by B");
    check(readJson(tokensPath).tokens.length === 0, "both processes see the token disappear from tokens.json");
    check(sA.getStdout().includes("token store loaded"), "process A logs token store load");
    check(sB.getStdout().includes("token store loaded"), "process B logs token store load");

    // Restart keeps pending links valid until expiry.
    check(await signup(A, "bob", "bob@example.com", "bob password 123") === 200, "bob signup");
    const bobToken = lastToken(path.join(dir, "mail.log"), "verify");
    await stopChat(sB);
    servers = servers.filter((s) => s !== sB);
    const sB2 = await startChat(exe, ["--port", String(portB), "--data", dir], portB);
    servers.push(sB2);
    const gb = await getForm(B, "/verify-email?token=" + bobToken, "198.51.100.21");
    check(gb.status === 200, "pending link survives a restart of process B");
    const rb = await postRaw(B, "/verify-email", formBody(gb.csrf, { token: bobToken }), "198.51.100.21", gb.cookie);
    check(rb.status === 200, "restarted process consumes the token");
    const rbA = await postRaw(A, "/verify-email", formBody(gb.csrf, { token: bobToken }), "198.51.100.21", gb.cookie);
    check(rbA.status === 400, "process A cannot reuse after restart");

    // Concurrent single use: exactly one winner across A and B.
    check(await signup(A, "carol", "carol@example.com", "carol password 123") === 200, "carol signup");
    const carolToken = lastToken(path.join(dir, "mail.log"), "verify");
    const ga = await getForm(A, "/verify-email?token=" + carolToken, "198.51.100.22");
    const gb2 = await getForm(B, "/verify-email?token=" + carolToken, "198.51.100.23");
    const [ra, rb2] = await Promise.all([
      postRaw(A, "/verify-email", formBody(ga.csrf, { token: carolToken }), "198.51.100.22", ga.cookie),
      postRaw(B, "/verify-email", formBody(gb2.csrf, { token: carolToken }), "198.51.100.23", gb2.cookie),
    ]);
    const statuses = [ra.status, rb2.status].sort();
    check(statuses[0] === 200 && statuses[1] === 400, "concurrent two-process consume has exactly one winner");

    // Prune expired on load and cap the store at 512.
    const pruneDir = path.join(work, "tokens-prune");
    const now = Date.now();
    const seeded = [];
    seeded.push({ token_hash: "e".repeat(64), kind: "verify", username: "expired", email: "e@example.com", expires_at: now - 1000 });
    for (let i = 0; i < 520; i++) {
      seeded.push({ token_hash: i.toString(16).padStart(64, "a"), kind: "verify", username: "u" + i, email: "u" + i + "@example.com", expires_at: now + 3600000 });
    }
    const fs = await import("node:fs");
    if (!existsSync(pruneDir)) fs.mkdirSync(pruneDir, { recursive: true });
    writeFileSync(path.join(pruneDir, "tokens.json"), JSON.stringify({ version: 1, tokens: seeded }) + "\n");
    const pport = await freePort();
    const sP = await startChat(exe, ["--port", String(pport), "--data", pruneDir], pport);
    servers.push(sP);
    const pruned = readJson(path.join(pruneDir, "tokens.json")).tokens;
    check(pruned.length === 512, "token store capped at 512 on load");
    check(!pruned.some((t) => t.username === "expired"), "expired token pruned on load");
    await stopChat(sP);
    servers = servers.filter((s) => s !== sP);
    await stopChat(sA);
    await stopChat(sB2);
    servers = servers.filter((s) => s !== sA && s !== sB2);
    console.log("tokens: two-process issue/consume/reuse, restart, concurrent winner, prune+cap (512); checks=" + checks);
  }

  // ---- 2. Mail queue retry, restart, permanent 5xx, cap, admin mailq ----
  {
    const smtp = await new FlakySmtp().start();
    smtpServers.push(smtp);
    const dir = path.join(work, "mailq");
    const port = await freePort();
    const mailArgs = [
      "--port", String(port), "--data", dir,
      "--mail-transport", "smtp", "--smtp-host", "127.0.0.1", "--smtp-port", String(smtp.port),
      "--smtp-security", "plain", "--smtp-allow-insecure",
      "--mail-retry-base-ms", "120", "--mail-retry-max-ms", "1000", "--mail-max-attempts", "4",
      "--mail-tick-ms", "60", "--mail-max-jobs", "2",
      "--admin", "boss",
    ];
    smtp.mode = "temp";
    let s = await startChat(exe, mailArgs, port);
    servers.push(s);
    const base = `http://127.0.0.1:${port}`;
    check(await signup(base, "boss", "boss@example.com", "boss password 123") === 200, "boss signup queued");
    check(await signup(base, "pat", "pat@example.com", "pat password 123") === 200, "p1 signup queued");
    const qPath = path.join(dir, "mailq.json");
    await waitFor(() => existsSync(qPath) && readJson(qPath).jobs.length === 2 && readJson(qPath).jobs.every((j) => j.attempts >= 1), "two queued jobs attempted");
    const q1 = readJson(qPath).jobs;
    check(q1.every((j) => j.status === "pending" && j.attempts >= 1 && j.last_error.includes("451")), "transient 4xx leaves pending jobs with last_error");
    const queuedBody = q1.find((j) => j.to === "pat@example.com").body;
    const queuedToken = (queuedBody.match(/\/verify-email\?token=([A-Za-z0-9_-]+)/) || [])[1] || "";
    check(queuedToken.length === 43, "queue stores body in mailq.json for delivery");
    check(!s.getStdout().includes(queuedToken), "server log never contains the token");
    check(!s.getStdout().includes("Confirm your email address"), "server log never contains the message body");
    check(s.getStdout().includes("p***@example.com") && !s.getStdout().includes("pat@example.com"), "mail log masks recipients");
    smtp.mode = "accept";
    await waitFor(() => readJson(qPath).jobs.length === 0, "retry delivers both messages");
    check(smtp.messages.some((m) => m.includes("pat@example.com")), "flaky SMTP server received the retried message after 451");
    check(smtp.rcpt >= 4, "at least one retry happened before delivery");

    // Restart persistence: queue a failed message, stop, restart, deliver.
    smtp.mode = "down";
    await signup(base, "restartuser", "restart@example.com", "restart pass 123");
    await waitFor(() => readJson(qPath).jobs.some((j) => j.to === "restart@example.com"), "down server leaves queued job");
    await stopChat(s);
    servers = servers.filter((x) => x !== s);
    check(readJson(qPath).jobs.some((j) => j.to === "restart@example.com" && j.status === "pending"), "queue persists on disk after stop");
    // Make the retry due now (simulates time passing while down).
    const persisted = readJson(qPath);
    for (const j of persisted.jobs) j.next_attempt_at = 0;
    writeFileSync(qPath, JSON.stringify(persisted) + "\n");
    smtp.mode = "accept";
    s = await startChat(exe, mailArgs, port);
    servers.push(s);
    await waitFor(() => readJson(qPath).jobs.length === 0, "queued message delivered after restart");
    check(smtp.messages.some((m) => m.includes("restart@example.com")), "restart retried the persisted message");
    check(s.getStdout().includes("mail queue pending=1"), "startup logs queue counts without bodies");

    // Permanent 5xx marked failed and not retried; cap drops overflow.
    await stopChat(s);
    servers = servers.filter((x) => x !== s);
    smtp.mode = "perm";
    s = await startChat(exe, mailArgs, port);
    servers.push(s);
    check(await signup(base, "boss2", "boss2@example.com", "boss2 password 123") === 200, "signup with 5xx server");
    check(await signup(base, "pete", "pete@example.com", "pete password 123") === 200, "second permanent fail");
    check(await signup(base, "paul", "paul@example.com", "paul password 123") === 200, "third signup dropped by queue cap");
    await waitFor(() => readJson(qPath).jobs.length === 2 && readJson(qPath).jobs.every((j) => j.status === "failed"), "5xx jobs marked failed");
    const failed = readJson(qPath).jobs;
    check(failed.every((j) => j.attempts === 1 && j.last_error.includes("550")), "permanent 5xx not retried");
    const rcptAfter = smtp.rcpt;
    await delay(400);
    check(smtp.rcpt === rcptAfter, "permanent failures stay failed across worker ticks");
    check(s.getStdout().includes("mail queue full, dropping message subject=Verify your Velith email"), "queue cap drops overflow");
    const boss = await login(base, "boss", "boss password 123");
    check(boss.status === 303 && boss.session.length > 0, "boss logs in as admin");
    const adminPage = await getForm(base, "/admin", "198.51.100.30", boss.session);
    check(adminPage.status === 200 && adminPage.html.includes('href="/admin/mailq"') && adminPage.html.includes('href="/admin/audit"'), "admin page links mailq and audit");
    const mq = await getForm(base, "/admin/mailq", "198.51.100.30", boss.session);
    check(mq.status === 200 && mq.html.includes("pending=0") && mq.html.includes("failed=2"), "admin mailq shows counts");
    check(mq.html.includes("p***@example.com") && !mq.html.includes("pete@example.com") && !mq.html.includes("pete@example"), "admin mailq masks recipients");
    check(mq.html.includes("550") && mq.html.includes("last_error="), "admin mailq shows last error per message");
    const anonMq = await getForm(base, "/admin/mailq", "198.51.100.30", "");
    check(anonMq.status === 403, "admin mailq is admin-only");
    const noCsrfReset = await postRaw(base, "/admin/2fa-reset", "username=pete", "198.51.100.30", boss.session);
    check(noCsrfReset.status === 403, "admin 2fa reset requires CSRF");
    await stopChat(s);
    servers = servers.filter((x) => x !== s);
    console.log("mailq: transient 451 retry, restart delivery, permanent 550 failed, cap, admin page masked; checks=" + checks);
  }

  // ---- 3. Audit, sessions, 2FA reset, role change, ban/unban/delete ----
  {
    const dir = path.join(work, "audit");
    const fs = await import("node:fs");
    fs.mkdirSync(dir, { recursive: true });
    writeFileSync(path.join(dir, "chat-state.json"), JSON.stringify({ rooms: ["general", "lobby"], history: [{ id: 1, room: "general", from: "alice", text: "seed message body" }] }) + "\n");
    const port = await freePort();
    const s = await startChat(exe, ["--port", String(port), "--data", dir, "--admin", "boss", "--audit-max-bytes", "60000"], port);
    servers.push(s);
    const base = `http://127.0.0.1:${port}`;
    const ip = "198.51.100.40";
    const pass1 = "correct horse battery";
    const pass2 = "alice changed pass 123";
    const pass3 = "alice reset pass 123";
    check(await signup(base, "alice", "alice@example.com", pass1, ip) === 200, "alice signup");
    check(await signup(base, "boss", "boss@example.com", "boss password 123", ip) === 200, "boss signup");
    const boss = await login(base, "boss", "boss password 123", ip);
    check(boss.status === 303, "boss login");
    const a1 = await login(base, "alice", pass1, ip, "Mozilla/5.0 Firefox/128.0");
    const a2 = await login(base, "alice", pass1, ip, "Mozilla/5.0 Chrome/130.0");
    const a3 = await login(base, "alice", pass1, ip, "Mozilla/5.0 Safari/605.1");
    check(a1.session && a2.session && a3.session, "alice has three device sessions");

    // Per-device sessions listing and revoke.
    const sp = await getForm(base, "/account/sessions", ip, a1.session, "Mozilla/5.0 Firefox/128.0");
    check(sp.status === 200, "sessions page loads");
    check(sp.html.includes("device=Firefox") && sp.html.includes("device=Chrome") && sp.html.includes("device=Safari"), "sessions page shows user agent families");
    check(sp.html.includes("this session") && sp.html.includes("created=") && sp.html.includes("last_seen="), "sessions page shows current marker and times");
    const rows = [...sp.html.matchAll(/<li class="admin-item">([\s\S]*?)<\/li>/g)].map((m) => m[1]);
    check(rows.length === 3, "sessions page lists three devices");
    const chromeRow = rows.find((r) => r.includes("device=Chrome"));
    const chromeId = (chromeRow.match(/name="session_id" value="([0-9a-f]+)"/) || [])[1] || "";
    check(chromeId.length === 64, "session row carries a hashed session id");
    const noCsrf = await postRaw(base, "/account/sessions/revoke", "session_id=" + chromeId, ip, a1.session);
    check(noCsrf.status === 403, "session revoke requires CSRF");
    let r = await postRaw(base, "/account/sessions/revoke", formBody(sp.csrf, { session_id: chromeId }), ip, a1.session, "Mozilla/5.0 Firefox/128.0");
    check(r.status === 303 && r.headers.get("location") === "/account/sessions", "revoke returns to sessions page");
    const a2check = await getForm(base, "/account", ip, a2.session, "Mozilla/5.0 Chrome/130.0");
    check(a2check.status === 303 && a2check.location === "/login", "revoked session can no longer open /account");
    const a1check = await getForm(base, "/account", ip, a1.session, "Mozilla/5.0 Firefox/128.0");
    check(a1check.status === 200, "other session stays signed in");

    // Password change audit + revokes other sessions.
    r = await postRaw(base, "/account/password", formBody(a1check.csrf, { current_password: pass1, new_password: pass2, confirm_password: pass2 }), ip, a1.session, "Mozilla/5.0 Firefox/128.0");
    check(r.status === 200, "password change succeeds");
    const a3check = await getForm(base, "/account", ip, a3.session, "Mozilla/5.0 Safari/605.1");
    check(a3check.status === 303, "password change revokes other sessions");

    // Forgot/reset audit.
    const ff = await getForm(base, "/forgot", ip);
    r = await postRaw(base, "/forgot", formBody(ff.csrf, { username: "alice" }), ip, ff.cookie);
    await r.text();
    const resetToken = lastToken(path.join(dir, "mail.log"), "reset");
    check(resetToken.length === 43, "reset token issued");
    const rf = await getForm(base, "/reset?token=" + resetToken, ip);
    r = await postRaw(base, "/reset", formBody(rf.csrf, { token: resetToken, new_password: pass3, confirm_password: pass3 }), ip, rf.cookie);
    check(r.status === 200, "password reset completes");
    const aOld = await getForm(base, "/account", ip, a1.session, "Mozilla/5.0 Firefox/128.0");
    check(aOld.status === 303, "reset revokes old sessions");
    const a1b = await login(base, "alice", pass3, ip, "Mozilla/5.0 Firefox/128.0");
    check(a1b.status === 303 && a1b.session, "login with reset password");
    const a1s = a1b.session;

    // Enable 2FA, create a Safari session, pending challenge, then revoke Safari drops pending.
    const f2 = await getForm(base, "/account/2fa", ip, a1s, "Mozilla/5.0 Firefox/128.0");
    const secret = (f2.html.match(/Secret: <code>([A-Z2-7]+)<\/code>/) || [])[1] || "";
    check(secret.length === 32, "2FA enrol page shows secret");
    const step = Math.floor(Date.now() / 30000);
    r = await postRaw(base, "/account/2fa", formBody(f2.csrf, { code: totpAtStep(secret, step) }), ip, a1s, "Mozilla/5.0 Firefox/128.0");
    check(r.status === 200, "2FA enabled");
    const enableHtml = await r.text();
    const recoveryCode = (enableHtml.match(/<li><code>([A-Z0-9-]+)<\/code><\/li>/) || [])[1] || "";
    check(recoveryCode.length > 0, "2FA enable shows recovery codes once");
    const aSafari = await login(base, "alice", pass3, ip, "Mozilla/5.0 Safari/605.1");
    // aSafari login now goes to pending 2FA step, not a full session; Safari full session created before 2FA is gone after reset, so make another full session impossible. Use pending directly for drop test below.
    check(aSafari.pending.startsWith("velith_2fa="), "2FA login creates pending challenge");
    const pendingBefore = readJson(path.join(dir, "sessions.json")).sessions.some((x) => x.pending_user === "alice");
    check(pendingBefore, "pending 2FA challenge is a guest session with pending_user");
    // Wrong 2FA code gives login_failure + 2fa_failed audit.
    const stepHtml = aSafari.text;
    const stepCsrf = (stepHtml.match(/name="csrf_token" value="([^"]+)"/) || [])[1] || "";
    r = await postRaw(base, "/login/2fa", formBody(stepCsrf, { code: "000000" }), ip, aSafari.pending);
    check(r.status === 401, "wrong 2FA code refused");
    // Safe: wrong code leaves the pending challenge alive; revoke any alice session from a1s to drop all pending challenges.
    const sp2 = await getForm(base, "/account/sessions", ip, a1s, "Mozilla/5.0 Firefox/128.0");
    const ownRow = [...sp2.html.matchAll(/<li class="admin-item">([\s\S]*?)<\/li>/g)].map((m) => m[1]).find((x) => x.includes("this session"));
    const ownId = (ownRow.match(/name="session_id" value="([0-9a-f]+)"/) || [])[1] || "";
    // Instead revoke a fresh session: log in another device before? Use Safari full session created before enabling is already revoked by reset; use admin reset later. To test drop: revoke current session and check pending gone and cookie cleared.
    r = await postRaw(base, "/account/sessions/revoke", formBody(sp2.csrf, { session_id: ownId }), ip, a1s, "Mozilla/5.0 Firefox/128.0");
    check(r.status === 303 && r.headers.get("location") === "/login", "revoking current session clears cookie and redirects to login");
    check(/Max-Age=0/.test((r.headers.getSetCookie()[0] || "")), "revoking current session clears the session cookie");
    const sessionsAfter = readJson(path.join(dir, "sessions.json")).sessions;
    check(!sessionsAfter.some((x) => x.pending_user === "alice"), "revoking drops the pending 2FA challenge");
    const pendTry = await getForm(base, "/login/2fa", ip, aSafari.pending);
    check(pendTry.status === 303 || pendTry.status === 400, "dropped pending challenge cannot be used");
    // Complete a fresh 2FA login, then user disables 2FA (audited 2fa_disabled).
    const aFresh = await login(base, "alice", pass3, ip, "Mozilla/5.0 Firefox/128.0");
    check(aFresh.pending.startsWith("velith_2fa="), "fresh 2FA login asks for code");
    const freshCsrf = (aFresh.text.match(/name="csrf_token" value="([^"]+)"/) || [])[1] || "";
    const nowStep = Math.floor(Date.now() / 30000) + 1;
    r = await postRaw(base, "/login/2fa", formBody(freshCsrf, { code: totpAtStep(secret, nowStep) }), ip, aFresh.pending);
    check(r.status === 303 && r.headers.get("location") === "/", "2FA login completes with valid code");
    const aFullCookie = cookieNamed(r.headers.getSetCookie(), "velith_session");
    const fDis = await getForm(base, "/account/2fa", ip, aFullCookie, "Mozilla/5.0 Firefox/128.0");
    r = await postRaw(base, "/account/2fa/disable", formBody(fDis.csrf, { password: pass3, code: recoveryCode }), ip, aFullCookie, "Mozilla/5.0 Firefox/128.0");
    check(r.status === 200, "user can disable 2FA with password and code");
    check(readJson(path.join(dir, "users.json")).users.find((u) => u.username === "alice").totp_enabled === false, "2FA disable clears enrolment");

    // Admin 2FA reset and role change.
    const adminForm = await getForm(base, "/admin", ip, boss.session);
    check(adminForm.status === 200, "admin page loads");
    const adminForm2 = adminForm;
    r = await postRaw(base, "/admin/2fa-reset", formBody(adminForm2.csrf, { username: "alice" }), ip, boss.session);
    check(r.status === 303, "admin 2FA reset redirects");
    const aliceUser = readJson(path.join(dir, "users.json")).users.find((u) => u.username === "alice");
    check(aliceUser.totp_enabled === false && aliceUser.totp_secret === "" && aliceUser.totp_pending === "" && aliceUser.totp_last_step === -1 && aliceUser.recovery_hashes.length === 0, "admin 2FA reset clears TOTP and recovery codes");
    const aliceLoginAfter = await login(base, "alice", pass3, ip, "Mozilla/5.0 Firefox/128.0");
    check(aliceLoginAfter.status === 303 && aliceLoginAfter.session.length > 0 && !aliceLoginAfter.pending, "login no longer asks for 2FA after admin reset");
    r = await postRaw(base, "/admin/role", formBody(adminForm2.csrf, { username: "alice", role: "admin" }), ip, boss.session);
    check(r.status === 303, "admin role change redirects");
    check(readJson(path.join(dir, "users.json")).users.find((u) => u.username === "alice").role === "admin", "role change saved");
    const bossOnly = await login(base, "boss", "boss password 123", ip);
    const aliceAdminPage = await getForm(base, "/admin", ip, aliceLoginAfter.session);
    check(aliceAdminPage.status === 200, "promoted user can open /admin");
    r = await postRaw(base, "/admin/role", formBody(adminForm2.csrf, { username: "alice", role: "user" }), ip, boss.session);
    check(r.status === 303, "admin role demote redirects");

    // Ban / unban / message delete / account delete.
    r = await postRaw(base, "/admin/ban", formBody(adminForm2.csrf, { username: "alice" }), ip, boss.session);
    check(r.status === 303, "admin ban redirects");
    r = await postRaw(base, "/admin/unban", formBody(adminForm2.csrf, { username: "alice" }), ip, boss.session);
    check(r.status === 303, "admin unban redirects");
    r = await postRaw(base, "/admin/messages/delete", formBody(adminForm2.csrf, { message_id: "1" }), ip, boss.session);
    check(r.status === 303, "admin delete message redirects");
    check(readFileSync(path.join(dir, "chat-log.jsonl"), "utf8").trim().split("\n").map((l) => JSON.parse(l)).some((r) => r.type === "delete" && r.text === "1"), "message removal is a delete record in chat-log.jsonl");
    check(await signup(base, "deletee", "deletee@example.com", "deletee pass 123", ip) === 200, "deletee signup");
    const del = await login(base, "deletee", "deletee pass 123", ip);
    const delAcct = await getForm(base, "/account", ip, del.session);
    r = await postRaw(base, "/account/delete", formBody(delAcct.csrf, { password: "deletee pass 123" }), ip, del.session);
    await r.text();
    check(!readJson(path.join(dir, "users.json")).users.some((u) => u.username === "deletee"), "account delete removes user");

    // Audit page role checks, escaping, no secrets.
    const nonAdminAudit = await getForm(base, "/admin/audit", ip, del.session);
    check(nonAdminAudit.status === 303 || nonAdminAudit.status === 403, "anonymous/deleted session cannot open admin audit");
    const aliceRegular = await login(base, "alice", pass3, ip);
    const nonAdminAudit2 = await getForm(base, "/admin/audit", ip, aliceRegular.session);
    check(nonAdminAudit2.status === 403, "non-admin cannot open /admin/audit");
    check(await signup(base, "vera", "vera@example.com", "vera password 123", ip) === 200, "vera signup for verification audit");
    const verifyToken = lastToken(path.join(dir, "mail.log"), "verify");
    const vf = await getForm(base, "/verify-email?token=" + verifyToken, ip);
    r = await postRaw(base, "/verify-email", formBody(vf.csrf, { token: verifyToken }), ip, vf.cookie);
    check(r.status === 200, "email verification completes for audit");
    const auditPath = path.join(dir, "audit.jsonl");
    const auditBefore = readFileSync(auditPath, "utf8");
    for (const needle of ["signup", "email_verified", "login_success", "login_failure", "password_change", "password_reset_requested", "password_reset_completed", "session_revoked", "2fa_enrolled", "2fa_disabled", "2fa_failed", "admin_2fa_reset", "role_change", "ban", "unban", "message_delete", "account_delete"]) {
      check(auditBefore.includes('"event":"' + needle + '"'), "audit contains " + needle);
    }
    check(!auditBefore.includes(pass1) && !auditBefore.includes(pass2) && !auditBefore.includes(pass3), "audit never contains passwords");
    check(!auditBefore.includes(resetToken), "audit never contains reset tokens");
    check(!auditBefore.includes("alice@example.com") && auditBefore.includes("a***@example.com"), "audit masks email addresses");
    check(!auditBefore.includes("seed message body"), "audit never contains message bodies");
    const fd = (await import("node:fs")).appendFileSync;
    fd(auditPath, JSON.stringify({ ts: 1, event: "test_xss", actor: "x", target: "y", detail: '<script>alert("x")</script>' }) + "\n");
    const auditPage = await getForm(base, "/admin/audit", ip, bossOnly.session);
    check(auditPage.status === 200, "admin can open /admin/audit");
    check(auditPage.html.includes("&lt;script&gt;alert") && !auditPage.html.includes('<script>alert("x")</script>'), "audit page escapes event fields");
    check(auditPage.html.includes("not tamper-evident") && auditPage.html.toLowerCase().includes("local"), "audit page says log is local and not tamper-evident");
    check(auditPage.html.includes("test_xss"), "audit page shows recent events");
    await stopChat(s);
    servers = servers.filter((x) => x !== s);
    console.log("audit/sessions: listing+revoke+pending drop, 2FA reset, role change, ban/unban/delete, local audit page escaped; checks=" + checks);
  }

  // ---- 4. Audit rotation (.1 only) ----
  {
    const dir = path.join(work, "audit-rotate");
    const port = await freePort();
    const s = await startChat(exe, ["--port", String(port), "--data", dir, "--audit-max-bytes", "500"], port);
    servers.push(s);
    const base = `http://127.0.0.1:${port}`;
    await signup(base, "rot", "rot@example.com", "rot password 123", "198.51.100.50");
    for (let i = 0; i < 6; i++) {
      await login(base, "rot", "wrong password " + i, "198.51.100.5" + i);
    }
    await waitFor(() => existsSync(path.join(dir, "audit.jsonl.1")), "audit rotates to .1");
    const files = readdirSync(dir).filter((f) => f.startsWith("audit.jsonl"));
    check(files.includes("audit.jsonl") && files.includes("audit.jsonl.1") && !files.includes("audit.jsonl.2"), "audit keeps one .1 file only");
    check(statSync(path.join(dir, "audit.jsonl.1")).size > 0, "rotated audit file is non-empty");
    await stopChat(s);
    servers = servers.filter((x) => x !== s);
    console.log("audit rotation: single .1 file; checks=" + checks);
  }

  if (checks !== EXPECTED_SUITE_CHECKS["ops"]) { console.error(`ops: check count ${checks} does not match scripts/doc_counts.mjs=${EXPECTED_SUITE_CHECKS["ops"]}`); process.exit(1); }
  console.log(`ops: ${checks} checks; shared tokens, durable mail queue retry/restart/5xx/cap, audit log + admin page, per-device sessions + pending drop, admin 2FA reset + role change`);
} finally {
  for (const s of servers) await stopChat(s).catch(() => {});
  for (const s of smtpServers) await s.stop().catch(() => {});
  try {
    rmSync(work, { recursive: true, force: true });
  } catch {}
}
