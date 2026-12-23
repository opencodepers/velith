#!/usr/bin/env node
// Restart and persistence tests (v0.45, accounts/sessions in v0.46): starts the
// real chat server with --data, signs up an account, joins rooms through a real
// WebSocket handshake carrying the session cookie, writes messages, kills the
// process with SIGKILL, starts it again on the same data directory, and checks
// that accounts, sessions, room memberships, rooms, the last 200 messages per
// room and sender names come back. Also checks /healthz JSON.
// Run from the repository root: npm --prefix compiler run test:persist

import { spawn, spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import net from "node:net";
import path from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";
import { existsSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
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

function startChat(exe, args, port) {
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

function killHard(server) {
  return new Promise((resolve) => {
    const child = server.child;
    if (child.exitCode !== null || child.signalCode !== null) return resolve();
    child.once("exit", () => resolve());
    child.kill("SIGKILL");
  });
}

async function formWithCsrf(port, urlPath, cookie = "") {
  const res = await fetch(`http://127.0.0.1:${port}${urlPath}`, { headers: cookie ? { cookie } : {} });
  const html = await res.text();
  const match = html.match(/name="csrf_token" value="([^"]+)"/);
  if (!match) throw new Error(`no csrf token on ${urlPath}`);
  const set = res.headers.getSetCookie();
  return { csrf: match[1], cookie: set.length ? set[0].split(";")[0] : cookie };
}

async function signupCookie(port, username, password = "correct-horse-1", ip = "198.51.100.10") {
  const base = `http://127.0.0.1:${port}`;
  const signup = await formWithCsrf(port, "/signup");
  const created = await fetch(base + "/signup", {
    method: "POST",
    redirect: "manual",
    headers: { "content-type": "application/x-www-form-urlencoded", "x-forwarded-for": ip, cookie: signup.cookie },
    body: `csrf_token=${encodeURIComponent(signup.csrf)}&username=${encodeURIComponent(username)}&email=${encodeURIComponent(username + "@example.com")}&password=${encodeURIComponent(password)}`,
  });
  if (created.status !== 200) throw new Error(`signup failed with ${created.status}: ${await created.text()}`);
  const login = await formWithCsrf(port, "/login");
  const res = await fetch(base + "/login", {
    method: "POST",
    redirect: "manual",
    headers: { "content-type": "application/x-www-form-urlencoded", "x-forwarded-for": ip, cookie: login.cookie },
    body: `csrf_token=${encodeURIComponent(login.csrf)}&username=${encodeURIComponent(username)}&password=${encodeURIComponent(password)}`,
  });
  if (res.status !== 303) throw new Error(`login failed with ${res.status}: ${await res.text()}`);
  return res.headers.getSetCookie()[0].split(";")[0];
}

// ---- minimal raw WebSocket client (sends Cookie in the upgrade request) ----
const OP_TEXT = 1;
const OP_BIN = 2;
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
  constructor(sock, got) {
    this.sock = sock;
    this.got = got;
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
  sendJson(obj) {
    this.sock.write(encodeFrame(OP_TEXT, Buffer.from(JSON.stringify(obj))));
  }
  sendClose(code = 1000, reason = "") {
    const p = Buffer.alloc(2 + Buffer.byteLength(reason));
    p.writeUInt16BE(code, 0);
    p.write(reason, 2);
    this.sock.write(encodeFrame(OP_CLOSE, p));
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
      const got = [];
      const rest = data.subarray(idx + 4);
      const client = new RawClient(sock, got);
      const ws = { sock, head, got };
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
              got.push(JSON.parse(frame.payload.toString("utf8")));
            } catch {}
          } else if (frame.opcode === OP_CLOSE) {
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
      if (!head.startsWith("HTTP/1.1 101")) {
        sock.destroy();
        reject(new Error("upgrade failed: " + head.split("\r\n")[0]));
        return;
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

function asJson(list) {
  return list.filter((x) => x && typeof x === "object");
}

async function joinRoom(client, room, name) {
  const start = client.got.length;
  client.sock.write(encodeFrame(OP_TEXT, Buffer.from(JSON.stringify({ type: "join", room }))));
  await waitFor(
    () => asJson(client.got.slice(start)).find((m) => m.type === "names" && m.room === room && (m.names ?? []).includes(name)),
    `names with ${name}`,
  );
  return asJson(client.got.slice(start)).find((m) => m.type === "history");
}

function closeWs(ws) {
  return new Promise((resolve) => {
    if (ws.sock.destroyed) return resolve();
    ws.sock.once("close", () => resolve());
    ws.sock.write(encodeFrame(OP_CLOSE, Buffer.from([0x03, 0xe8])));
    setTimeout(() => {
      ws.sock.destroy();
      resolve();
    }, 500);
  });
}

const dir = mkdtempSync(path.join(tmpdir(), "velith-persist-"));
const dataDir = path.join(dir, "chat-data");
const logPath = path.join(dataDir, "chat-log.jsonl");
function replayLog(file) {
  const hist = [];
  for (const line of readFileSync(file, "utf8").split("\n")) {
    if (!line.trim()) continue;
    const r = JSON.parse(line);
    if (r.type === "message") {
      hist.push({ id: r.seq, room: r.room, from: r.user, text: r.text });
      const same = hist.filter((m) => m.room === r.room);
      if (same.length > 200) hist.splice(hist.indexOf(same[0]), 1);
    } else if (r.type === "delete") { const at = hist.findIndex((m) => m.id === Number(r.text)); if (at >= 0) hist.splice(at, 1); }
  }
  return hist;
}
const usersPath = path.join(dataDir, "users.json");
const sessionsPath = path.join(dataDir, "sessions.json");
const servers = [];
try {
  const exe = path.join(dir, "chat-server");
  const build = spawnSync(process.execPath, [cli, "build", "examples/chat-server/main.vel", "-o", exe], {
    cwd: root,
    encoding: "utf8",
  });
  check(build.status === 0 && existsSync(exe), "chat server compiles once: " + (build.stderr || ""));
  const port = await freePort();
  const args = ["--port", String(port), "--data", dataDir];
  const first = await startChat(exe, args, port);
  servers.push(first);
  check(first.getStdout().includes("starting fresh") || first.getStdout().includes("loaded"), "fresh server logs startup state");

  const aliceCookie = await signupCookie(port, "alice");
  const token = aliceCookie.slice("velith_session=".length);
  check(token.length === 43 && /^[A-Za-z0-9_-]+$/.test(token), "session token is 256 bits base64url (43 chars)");

  const alice = await openWs(port, aliceCookie);
  await joinRoom(alice, "persist", "alice");
  alice.got.length = 0;
  alice.sock.write(encodeFrame(OP_TEXT, Buffer.from(JSON.stringify({ type: "message", text: "survives restart" }))));
  await waitFor(() => asJson(alice.got).find((m) => m.type === "message" && m.text === "survives restart"), "message echo");

  // Second room and 205 messages to prove the per-room last-200 cap.
  await joinRoom(alice, "ops", "alice");
  alice.got.length = 0;
  alice.sock.write(encodeFrame(OP_TEXT, Buffer.from(JSON.stringify({ type: "message", text: "ops message" }))));
  await waitFor(() => asJson(alice.got).find((m) => m.type === "message" && m.text === "ops message"), "ops message");
  await joinRoom(alice, "bulk", "alice");
  alice.got.length = 0;
  // Per-user message limit is 10 per 10 s, so spread 205 bulk messages over
  // extra accounts; alice only watches and posts again after the restart.
  let bulkNext = 0;
  for (let sender = 1; sender <= 21; sender++) {
    const senderName = "bulkuser" + sender;
    const senderCookie = await signupCookie(port, senderName, "correct-horse-1", "198.51.100." + (100 + sender));
    const ws = await openWs(port, senderCookie);
    await joinRoom(ws, "bulk", senderName);
    ws.got.length = 0;
    const batch = sender === 21 ? 5 : 10;
    for (let i = 0; i < batch; i++) {
      ws.sock.write(encodeFrame(OP_TEXT, Buffer.from(JSON.stringify({ type: "message", text: "bulk-" + (bulkNext + i) }))));
    }
    const lastText = "bulk-" + (bulkNext + batch - 1);
    await waitFor(() => asJson(ws.got).find((m) => m.type === "message" && m.text === lastText), "bulk batch " + sender, 20000);
    bulkNext += batch;
    await closeWs(ws);
  }
  await waitFor(
    () => asJson(alice.got).find((m) => m.type === "message" && m.text === "bulk-204"),
    "last bulk message",
    20000,
  );

  const healthResponse = await fetch(`http://127.0.0.1:${port}/healthz`);
  const healthText = await healthResponse.text();
  const health = JSON.parse(healthText);
  check(healthResponse.status === 200, "/healthz returns 200");
  check((healthResponse.headers.get("content-type") || "").includes("application/json"), "/healthz is JSON");
  check(health.status === "ok", "/healthz status is ok");
  check(health.connections === 1, `/healthz connection count is 1 (got ${health.connections})`);
  check(health.persisted === true, "/healthz reports persisted true");
  check((health.rooms ?? 0) >= 5, `/healthz counts rooms (got ${health.rooms})`);
  check(health.accounts === 22 && health.sessions >= 22, `/healthz counts accounts and sessions (got ${health.accounts}/${health.sessions})`);

  // Kill hard, then inspect both files on disk.
  const killedAt = Date.now();
  await closeWs(alice);
  await killHard(first);
  check(existsSync(logPath), "chat-log.jsonl exists after SIGKILL");
  check(existsSync(usersPath), "users.json exists after SIGKILL");
  check(existsSync(sessionsPath), "sessions.json exists after SIGKILL");
  check(!existsSync(logPath + ".tmp") && !existsSync(usersPath + ".tmp") && !existsSync(sessionsPath + ".tmp"), "no temporary file is left behind");
  const records = readFileSync(logPath, "utf8").trim().split("\n").map((l) => JSON.parse(l));
  check(records.every((r) => Number.isInteger(r.seq) && typeof r.room === "string" && typeof r.user === "string" && typeof r.text === "string" && typeof r.time === "number" && typeof r.type === "string"), "every chat-log record has seq, room, user, text, time and type");
  const roomRecords = records.filter((r) => r.type === "room").map((r) => r.room);
  check(["persist", "ops", "bulk"].every((r) => roomRecords.includes(r)), "chat-log records rooms");
  const msgRecords = records.filter((r) => r.type === "message");
  const persistSaved = msgRecords.filter((m) => m.room === "persist");
  check(persistSaved.length === 1 && persistSaved[0].user === "alice" && persistSaved[0].text === "survives restart", "chat-log has the persist message with account sender");
  const bulkSaved = msgRecords.filter((m) => m.room === "bulk");
  check(bulkSaved.length === 205, `append-only chat-log keeps all bulk messages (got ${bulkSaved.length})`);
  check(bulkSaved[0].text === "bulk-0" && bulkSaved[204].text === "bulk-204", "append-only chat-log preserves bulk order");
  const replayed = replayLog(logPath).filter((m) => m.room === "bulk");
  check(replayed.length === 200 && replayed[0].text === "bulk-5" && replayed[199].text === "bulk-204", "replayed bulk history is capped at the last 200");

  const users = JSON.parse(readFileSync(usersPath, "utf8"));
  check(users.users.length === 22 && users.users[0].username === "alice" && users.users.some((u) => u.username === "bulkuser21"), "users.json stores the accounts");
  check(users.users[0].hash.startsWith("$argon2id$v=19$m=65536,t=3,p=1$"), "users.json stores an Argon2id PHC record with parameters");
  check(!JSON.stringify(users).includes("correct-horse-1"), "users.json has no plaintext password");
  const hashParts = users.users[0].hash.split("$");
  check(hashParts.length === 6 && hashParts[1] === "argon2id" && hashParts[2] === "v=19" && hashParts[3] === "m=65536,t=3,p=1" && hashParts[4].length === 22 && hashParts[5].length === 43, "saved password record has fixed base64 salt and hash lengths");
  check(!("sessions" in users), "users.json no longer stores sessions");
  const sessions = JSON.parse(readFileSync(sessionsPath, "utf8"));
  check(sessions.sessions.length >= 1, "sessions.json stores sessions");
  const expectedId = createHash("sha256").update(token).digest("hex");
  check(sessions.sessions.some((s) => s.id === expectedId && s.username === "alice"), "session is stored as SHA-256 of the token");
  check(!JSON.stringify(sessions).includes(token), "raw session token is not written to sessions.json");
  check(sessions.sessions.every((s) => typeof s.csrf === "string" && s.csrf.length === 43), "sessions.json stores a per-session CSRF token");
  check(
    ["persist", "ops", "bulk"].every((room) => users.memberships.some((m) => m.username === "alice" && m.room === room)),
    "users.json stores per-room memberships",
  );

  // Restart on the same data directory (new port): accounts, sessions and history come back.
  const port2 = await freePort();
  const restartAt = Date.now();
  const second = await startChat(exe, ["--port", String(port2), "--data", dataDir], port2);
  servers.push(second);
  const loadedIn = Date.now() - restartAt;
  check(second.getStdout().includes("loaded"), "restart logs loaded state: " + second.getStdout());
  check(second.getStdout().includes("22 accounts") && second.getStdout().includes("sessions"), "restart logs loaded accounts and sessions");

  // The old session cookie is still valid after the restart (sessions persisted).
  const rootPage = await fetch(`http://127.0.0.1:${port2}/`, { headers: { cookie: aliceCookie } }).then((r) => r.text());
  check(rootPage.includes("Signed in as <b>alice</b>"), "old session cookie still shows alice as signed in after restart");

  const alice2 = await openWs(port2, aliceCookie);
  const history = await joinRoom(alice2, "persist", "alice");
  check(history && history.messages.length === 1, "history restored after restart");
  check(history.messages[0].from === "alice" && history.messages[0].text === "survives restart", "message restored with account name");
  check(asJson(alice2.got).some((m) => m.type === "account" && m.username === "alice" && m.authenticated === true), "WebSocket handshake with old cookie authenticates after restart");
  const welcome = asJson(alice2.got).find((m) => m.type === "welcome");
  check(welcome && welcome.rooms.includes("ops") && welcome.rooms.includes("bulk"), "welcome lists restored rooms");
  // Posting still works after the restart (account and membership restored).
  alice2.got.length = 0;
  alice2.sock.write(encodeFrame(OP_TEXT, Buffer.from(JSON.stringify({ type: "message", text: "after restart" }))));
  await waitFor(() => asJson(alice2.got).find((m) => m.type === "message" && m.text === "after restart" && m.from === "alice"), "message after restart");
  check(true, "posting works after restart with restored account and membership");
  const opsHistory = await joinRoom(alice2, "ops", "alice");
  check(opsHistory.messages.some((m) => m.text === "ops message" && m.from === "alice"), "ops history restored");
  const bulkHistory = await joinRoom(alice2, "bulk", "alice");
  check(bulkHistory.messages.length === 200, "bulk history still capped at 200 after restart");
  check(bulkHistory.messages[0].text === "bulk-5" && bulkHistory.messages[199].text === "bulk-204", "bulk history order restored");
  const health2 = await fetch(`http://127.0.0.1:${port2}/healthz`).then((r) => r.json());
  check(health2.status === "ok" && health2.connections === 1, "restarted /healthz reports the new connection");
  check(health2.accounts === 22, "restarted /healthz counts the restored accounts");
  await closeWs(alice2);
  const totalMs = Date.now() - killedAt;
  console.log(
    `persistence tests passed: ${checks} checks (restart loaded in ${loadedIn} ms; kill-to-verified ${totalMs} ms; restored 22 accounts, ${sessions.sessions.length} session(s), ${new Set(roomRecords).size} rooms, ${replayLog(logPath).length} live messages, bulk room capped at ${replayed.length})`,
  );
} finally {
  for (const server of servers) await killHard(server);
  rmSync(dir, { recursive: true, force: true });
}
process.exit(0);
