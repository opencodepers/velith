#!/usr/bin/env node
import { EXPECTED_SUITE_CHECKS } from "./doc_counts.mjs";
// v0.57 log rotation and chat-gc tests: two real processes append concurrently
// through three or more rotations with no lost or duplicate seq, restart
// replays across rotations, a delete stays in force across a rotation boundary,
// and velith chat-gc dry-run/real/refusal prints real byte counts.
// Run from the repository root: node scripts/test_rotation.mjs

import { spawn, spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import net from "node:net";
import path from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, utimesSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import assert from "node:assert/strict";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const cli = path.join(root, "compiler", "src", "cli.ts");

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

const { neededFlagsFromTexts } = await import("../compiler/src/chat_gc.ts");

const rootDir = mkdtempSync(path.join(tmpdir(), "velith-budget-"));
let checks = 0;
function check(cond, label) {
  checks++;
  assert.ok(cond, label);
}
const exe = path.join(rootDir, "chat-server");
const activeServers = [];
function track(s) {
  activeServers.push(s);
  return s;
}
async function stopAll() {
  for (const s of activeServers.splice(0)) await killHard(s);
}

function rec(kind, seq, room, user, text, time = Date.now()) {
  return JSON.stringify({ seq, room, user, text, time, type: kind }) + "\n";
}
function rotationNamesIn(dirPath) {
  return readdirSync(dirPath)
    .filter((n) => /^chat-log\.\d+\.jsonl$/.test(n))
    .sort((x, y) => Number(x.split(".")[1]) - Number(y.split(".")[1]));
}
function allLogFilesIn(dirPath) {
  return [...rotationNamesIn(dirPath), ...(existsSync(path.join(dirPath, "chat-log.jsonl")) ? ["chat-log.jsonl"] : [])];
}
function totalLogBytesIn(dirPath) {
  return allLogFilesIn(dirPath).reduce((sum, n) => sum + statSync(path.join(dirPath, n)).size, 0);
}
function readAllRecordsIn(dirPath) {
  const records = [];
  const bad = [];
  for (const name of allLogFilesIn(dirPath)) {
    const text = readFileSync(path.join(dirPath, name), "utf8");
    for (const line of text.split("\n")) {
      if (!line.trim()) continue;
      try {
        records.push({ ...JSON.parse(line), _file: name });
      } catch {
        bad.push(name + ":" + line.slice(0, 40));
      }
    }
  }
  return { records, bad };
}
async function healthz(port) {
  const res = await fetch(`http://127.0.0.1:${port}/healthz`);
  if (!res.ok) throw new Error(`healthz status ${res.status}`);
  return await res.json();
}
function readAuditIn(dirPath) {
  const p = path.join(dirPath, "audit.jsonl");
  if (!existsSync(p)) return [];
  return readFileSync(p, "utf8").split("\n").filter((l) => l.trim()).map((l) => JSON.parse(l));
}

// ---------------------------------------------------------------------------
// 1. Shared rule fixtures: examples/chat-server/chatlog.vel (single source of
// truth) must agree with compiler/src/chat_gc.ts on all crafted cases.
// ---------------------------------------------------------------------------
const fixtureRoot = path.join(rootDir, "fixtures");
mkdirSync(fixtureRoot, { recursive: true });
const nowMs = Date.now();
function msgs(from, to, room = "a", user = "u", prefix = "m", time = nowMs) {
  const out = [];
  for (let i = from; i <= to; i++) out.push({ type: "message", seq: i, room, user, text: prefix + "-" + i, time });
  return out;
}
function lines(records) {
  return records.map((r) => JSON.stringify(r) + "\n").join("");
}
const fixtureCases = [
  {
    name: "no_deletes",
    rotations: [msgs(1, 100), msgs(101, 300)],
    active: msgs(301, 350),
    expectedNewestFirst: [true, false],
  },
  {
    name: "delete_before_boundary",
    rotations: [[...msgs(1, 300), { type: "delete", seq: 301, room: "a", user: "boss", text: "160", time: nowMs }], msgs(302, 350)],
    active: msgs(351, 352),
    expectedNewestFirst: [true, true],
  },
  {
    name: "delete_after_boundary",
    rotations: [msgs(1, 100), msgs(101, 300)],
    active: [...msgs(301, 350), { type: "delete", seq: 351, room: "a", user: "boss", text: "160", time: nowMs }],
    expectedNewestFirst: [true, false],
  },
  {
    name: "delete_spanning",
    rotations: [msgs(1, 300), [...msgs(301, 350), { type: "delete", seq: 351, room: "a", user: "boss", text: "160", time: nowMs }]],
    active: msgs(352, 352),
    expectedNewestFirst: [true, true],
  },
  {
    name: "many_rooms",
    rotations: [[...msgs(1, 50, "a", "u", "a1"), ...msgs(51, 100, "b", "u", "b1")], [...msgs(101, 300, "a", "u", "a2"), ...msgs(301, 500, "b", "u", "b2")]],
    active: [...msgs(501, 501, "a", "u", "a3"), ...msgs(502, 502, "b", "u", "b3")],
    expectedNewestFirst: [true, false],
  },
  {
    name: "room_rename",
    rotations: [msgs(1, 100), msgs(101, 300), [{ type: "room", seq: 301, room: "renamed", user: "u", text: "", time: nowMs }]],
    active: msgs(302, 351),
    expectedNewestFirst: [true, true, false],
  },
  {
    name: "name_change_only",
    rotations: [msgs(1, 100), msgs(101, 300), [{ type: "name", seq: 301, room: "", user: "u", text: "newname", time: nowMs }]],
    active: msgs(302, 351),
    expectedNewestFirst: [true, true, false],
  },
  {
    name: "zero_live_records",
    rotations: [
      msgs(1, 100),
      msgs(101, 300),
      msgs(301, 310),
    ],
    active: [
      ...Array.from({ length: 10 }, (_, i) => ({ type: "delete", seq: 311 + i, room: "a", user: "boss", text: String(301 + i), time: nowMs })),
      ...msgs(321, 330),
    ],
    expectedNewestFirst: [false, true, false],
  },
];
try {
  const probeDir = path.join(fixtureRoot, "_probe");
  mkdirSync(probeDir, { recursive: true });
  writeFileSync(path.join(probeDir, "chatlog.vel"), readFileSync(path.join(root, "examples", "chat-server", "chatlog.vel"), "utf8"));
  writeFileSync(
    path.join(probeDir, "main.vel"),
    `import chatlog
import std::io as io
fn main() {
    let args = io::args
    var i = 0
    while i < len(args) {
        let flags = chatlog::needed_flags_dir(args[i])
        var line = args[i] + ":"
        var j = 0
        while j < len(flags) {
            if flags[j] {
                line = line + "1"
            } else {
                line = line + "0"
            }
            j = j + 1
        }
        print(line)
        i = i + 1
    }
}
`,
  );
  const probeExe = path.join(probeDir, "probe");
  const probeBuild = spawnSync(process.execPath, [cli, "build", path.join(probeDir, "main.vel"), "-o", probeExe], { cwd: root, encoding: "utf8" });
  check(probeBuild.status === 0 && existsSync(probeExe), "shared-rule probe compiles: " + (probeBuild.stderr || ""));
  const args = [];
  for (const c of fixtureCases) {
    const dirPath = path.join(fixtureRoot, c.name);
    mkdirSync(dirPath, { recursive: true });
    c.rotations.forEach((records, idx) => writeFileSync(path.join(dirPath, `chat-log.${idx + 1}.jsonl`), lines(records)));
    const activeText = lines(c.active);
    writeFileSync(path.join(dirPath, "chat-log.jsonl"), activeText);
    c.activeText = activeText;
    c.rotationTextsNewest = c.rotations.map((records) => lines(records)).reverse();
    args.push(dirPath);
  }
  const probeRun = spawnSync(probeExe, args, { encoding: "utf8" });
  check(probeRun.status === 0, "shared-rule probe runs: " + (probeRun.stderr || ""));
  const probeFlags = new Map();
  for (const line of probeRun.stdout.split("\n")) {
    const idx = line.lastIndexOf(":");
    if (idx > 0) {
      const dirPath = line.slice(0, idx);
      const bits = line.slice(idx + 1).trim();
      probeFlags.set(dirPath, bits.split("").map((b) => b === "1"));
    }
  }
  for (const c of fixtureCases) {
    const tsFlags = neededFlagsFromTexts(c.activeText, c.rotationTextsNewest);
    const velithFlags = probeFlags.get(path.join(fixtureRoot, c.name)) ?? [];
    check(JSON.stringify(tsFlags) === JSON.stringify(c.expectedNewestFirst), `fixture ${c.name}: TypeScript rule matches expected needed flags (${JSON.stringify(tsFlags)} vs ${JSON.stringify(c.expectedNewestFirst)})`);
    check(JSON.stringify(velithFlags) === JSON.stringify(c.expectedNewestFirst), `fixture ${c.name}: Velith rule matches expected needed flags (${JSON.stringify(velithFlags)} vs ${JSON.stringify(c.expectedNewestFirst)})`);
    check(JSON.stringify(tsFlags) === JSON.stringify(velithFlags), `fixture ${c.name}: Velith and TypeScript needed flags agree`);
  }

  // velith chat-gc --max-total-bytes includes the active file in the budget.
  const gcDir = path.join(fixtureRoot, "no_deletes");
  const activeBytesGc = statSync(path.join(gcDir, "chat-log.jsonl")).size;
  const r2BytesGc = statSync(path.join(gcDir, "chat-log.2.jsonl")).size;
  const neededTotal = activeBytesGc + r2BytesGc;
  const gcRun = (args) => spawnSync(process.execPath, [cli, "chat-gc", "--data", gcDir, ...args], { cwd: root, encoding: "utf8" });
  const gcFit = gcRun(["--max-total-bytes", String(neededTotal), "--dry-run"]);
  check(gcFit.status === 0, "chat-gc --max-total-bytes selects only the unneeded rotation when total fits: " + (gcFit.stderr || gcFit.stdout));
  check(gcFit.stdout.includes("would remove chat-log.1.jsonl (") && !gcFit.stdout.includes("would remove chat-log.2.jsonl"), "chat-gc --max-total-bytes counts active file and stops when under N");
  check(gcFit.stdout.includes("would remove 1 rotation(s),"), "chat-gc --max-total-bytes summary has one removable rotation");
  const gcRefuse = gcRun(["--max-total-bytes", String(neededTotal - 1), "--dry-run"]);
  check(gcRefuse.status !== 0, "chat-gc --max-total-bytes exits non-zero when reaching N needs a needed rotation");
  check(gcRefuse.stdout.includes("refused: chat-log.2.jsonl (") && gcRefuse.stdout.includes("would remove chat-log.1.jsonl ("), "chat-gc --max-total-bytes refuses needed rotation 2 and selects unneeded rotation 1");
} catch (e) {
  console.error(e instanceof Error ? e.stack : String(e));
  process.exitCode = 1;
}

// ---------------------------------------------------------------------------
// 2. Real server budget pruning after rotation, delete across a boundary,
// audit entries, healthz fields, no lost or duplicate seq.
// ---------------------------------------------------------------------------
let budgetSummary = "";
try {
  const build = spawnSync(process.execPath, [cli, "build", "examples/chat-server/main.vel", "-o", exe], { cwd: root, encoding: "utf8" });
  check(build.status === 0 && existsSync(exe), "chat server compiles: " + (build.stderr || ""));
  const dataDir = path.join(rootDir, "budget-data");
  mkdirSync(dataDir, { recursive: true });
  const past = nowMs - 60000;
  let r1 = "";
  for (let i = 1; i <= 1; i++) r1 += rec("message", i, "budget", "u", "old-" + i, past);
  let r2 = "";
  for (let i = 2; i <= 150; i++) r2 += rec("message", i, "budget", "u", "mid-" + i, past);
  let r3 = "";
  for (let i = 151; i <= 350; i++) r3 += rec("message", i, "budget", "u", "new-" + i, past);
  const active = rec("delete", 351, "budget", "boss", "200", nowMs) + rec("message", 352, "budget", "u", "active-352", nowMs);
  writeFileSync(path.join(dataDir, "chat-log.1.jsonl"), r1);
  writeFileSync(path.join(dataDir, "chat-log.2.jsonl"), r2);
  writeFileSync(path.join(dataDir, "chat-log.3.jsonl"), r3);
  writeFileSync(path.join(dataDir, "chat-log.jsonl"), active);
  const s1 = statSync(path.join(dataDir, "chat-log.1.jsonl")).size;
  const s2 = statSync(path.join(dataDir, "chat-log.2.jsonl")).size;
  const s3 = statSync(path.join(dataDir, "chat-log.3.jsonl")).size;
  const activeSize = statSync(path.join(dataDir, "chat-log.jsonl")).size;
  const fixtureTotal = s1 + s2 + s3 + activeSize;
  const budget = fixtureTotal + 2500;
  const logMax = 600;
  const port = await freePort();
  const srv = track(await startChat(exe, ["--port", String(port), "--data", dataDir, "--log-max-bytes", String(logMax), "--log-max-total-bytes", String(budget), "--admin", "boss"], port));
  writeFileSync(path.join(dataDir, "audit.jsonl"), "");
  void srv;

  // Sender accounts: three senders, 8 messages max each, enough to make
  // several rotations and exceed the budget.
  const senderSpecs = [["bgt0", "198.51.100.81"], ["bgt1", "198.51.100.82"], ["bgt2", "198.51.100.83"]];
  const senders = [];
  for (const [name, ip] of senderSpecs) {
    const cookie = await signupCookie(port, name, "correct-horse-1", ip);
    const ws = await openWs(port, cookie);
    await joinRoom(ws, "budget", name);
    senders.push({ name, ws, sent: 0 });
  }
  const body = "B".repeat(170);
  let sentCount = 0;
  // Poll healthz while the log fills and prunes. A later GC pass can run
  // right after this one (a 30 s tick or another rotation) and overwrite
  // chat_log_last_gc with files:0 "within budget"; capture the real pass
  // that removed rotations 1 and 2, waiting up to 15 s for it.
  let gcHealth = null;
  const gcWatch = (async () => {
    const start = Date.now();
    while (!gcHealth && Date.now() - start < 15000) {
      try {
        const h = await healthz(port);
        const g = h.chat_log_last_gc;
        if (g && g.files === 2 && g.bytes === s1 + s2 && typeof g.time === "number" && g.time > 0 && String(g.stopped || "").length > 0) gcHealth = h;
      } catch {}
      await delay(15);
    }
  })();
  let pruned = false;
  for (let round = 0; round < 10 && !pruned; round++) {
    for (const sender of senders) {
      if (sender.sent >= 8 || pruned) continue;
      const text = `bg-${sender.name}-${sender.sent}-${body}`;
      sender.ws.sock.write(encodeFrame(OP_TEXT, Buffer.from(JSON.stringify({ type: "message", text }))));
      sender.sent++;
      sentCount++;
      await delay(50);
      if (!existsSync(path.join(dataDir, "chat-log.1.jsonl")) && !existsSync(path.join(dataDir, "chat-log.2.jsonl"))) {
        pruned = true;
        break;
      }
    }
    await delay(20);
  }
  await waitFor(() => !existsSync(path.join(dataDir, "chat-log.1.jsonl")) && !existsSync(path.join(dataDir, "chat-log.2.jsonl")), "server removed unneeded rotations 1 and 2", 5000);
  await gcWatch;
  await delay(160);
  check(sentCount >= 8, "sent enough messages to make several rotations (" + sentCount + ")");
  const finalTotal = totalLogBytesIn(dataDir);
  check(finalTotal <= budget, "total chat-log bytes at or under --log-max-total-bytes (" + finalTotal + " <= " + budget + ")");
  const rotsAfter = rotationNamesIn(dataDir);
  check(!rotsAfter.includes("chat-log.1.jsonl") && !rotsAfter.includes("chat-log.2.jsonl"), "only unneeded rotations 1 and 2 were removed");
  check(existsSync(path.join(dataDir, "chat-log.3.jsonl")), "needed rotation 3 is kept");
  check(existsSync(path.join(dataDir, "chat-log.jsonl")), "active file is kept");
  check(rotsAfter.filter((n) => Number(n.split(".")[1]) >= 4).length >= 3, "several new rotations were created (" + rotsAfter.join(", ") + ")");
  // The sender writes frames asynchronously; wait for the server to persist every
  // sent message instead of assuming a fixed delay is enough. The assertions below
  // still require the exact sent count and unique text.
  await waitFor(() => {
    try {
      const recs = readAllRecordsIn(dataDir).records.filter((r) => r.type === "message" && r.seq > 352);
      return recs.length >= sentCount && new Set(recs.map((m) => m.text)).size >= sentCount;
    } catch {
      return false;
    }
  }, "all sent messages persisted with unique text", 5000);
  const all = readAllRecordsIn(dataDir);
  const seqs = all.records.map((r) => r.seq);
  check(all.bad.length === 0, "no corrupt log lines: " + all.bad.join(", "));
  check(new Set(seqs).size === seqs.length, "no lost or duplicate seq after server pruning");
  const newMsgs = all.records.filter((r) => r.type === "message" && r.seq > 352);
  check(newMsgs.length === sentCount && new Set(newMsgs.map((m) => m.text)).size === sentCount, "all sent messages remain with unique text");
  check(newMsgs.map((m) => m.seq).sort((a, b) => a - b).join(",") === Array.from({ length: sentCount }, (_, i) => 353 + i).join(","), "new message seqs are contiguous with no gaps");
  const h1 = await healthz(port);
  const gc = h1.chat_log_last_gc && h1.chat_log_last_gc.files === 2 && h1.chat_log_last_gc.bytes === s1 + s2 ? h1.chat_log_last_gc : gcHealth?.chat_log_last_gc;
  check(h1.chat_log_budget_bytes === budget, "healthz chat_log_budget_bytes reports configured budget");
  check(h1.chat_log_budget_ok === true, "healthz chat_log_budget_ok is true");
  check(h1.chat_log_bytes === finalTotal, "healthz chat_log_bytes equals real total bytes");
  check(h1.chat_log_rotations === rotsAfter.length, "healthz chat_log_rotations equals real rotation count");
  check(gc && gc.files === 2 && gc.bytes === s1 + s2, "healthz chat_log_last_gc reports files and bytes removed (" + JSON.stringify(gc || h1.chat_log_last_gc) + ")");
  check(typeof gc?.time === "number" && gc.time > 0, "healthz chat_log_last_gc has a time");
  check(String(gc?.stopped || "").length > 0, "healthz chat_log_last_gc says why it stopped");
  const logText = srv.getStdout();
  check(logText.includes(`chat log gc removed ${path.join(dataDir, "chat-log.1.jsonl")} (${s1} bytes, reason=budget)`), "server logs rotation 1 removal with path and bytes");
  check(logText.includes(`chat log gc removed ${path.join(dataDir, "chat-log.2.jsonl")} (${s2} bytes, reason=budget)`), "server logs rotation 2 removal with path and bytes");
  const audits = readAuditIn(dataDir).filter((a) => a.event === "chat_log_gc" && String(a.detail).includes("removed=true"));
  check(audits.length === 2, "audit log has one entry per removed rotation (got " + audits.length + ")");
  check(audits.some((a) => String(a.target).endsWith("chat-log.1.jsonl") && String(a.detail).includes(`bytes=${s1}`)), "audit entry for rotation 1 has path and bytes");
  check(audits.some((a) => String(a.target).endsWith("chat-log.2.jsonl") && String(a.detail).includes(`bytes=${s2}`)), "audit entry for rotation 2 has path and bytes");

  // Delete across a rotation boundary after pruning: seq 160 lives in kept
  // rotation 3; the admin delete record goes into the active/newer file, and a
  // restart must keep it deleted.
  const bossCookie = await signupCookie(port, "boss", "correct-horse-1", "198.51.100.84");
  const bossLogin = await formWithCsrf(port, "/admin", bossCookie);
  const delRes = await fetch(`http://127.0.0.1:${port}/admin/messages/delete`, {
    method: "POST",
    redirect: "manual",
    headers: { "content-type": "application/x-www-form-urlencoded", "x-forwarded-for": "198.51.100.84", cookie: bossCookie },
    body: `csrf_token=${encodeURIComponent(bossLogin.csrf)}&message_id=250`,
  });
  await delRes.text();
  check(delRes.status === 303, "admin delete appends a delete record after pruning (status " + delRes.status + ")");
  const afterDelete = readAllRecordsIn(dataDir);
  const delRec = afterDelete.records.find((r) => r.type === "delete" && r.text === "250");
  check(!!delRec && delRec._file !== "chat-log.3.jsonl", "delete record is in a newer file than kept target rotation 3 (" + delRec?._file + ")");
  await stopAll();
  const srv2 = track(await startChat(exe, ["--port", String(port), "--data", dataDir, "--log-max-bytes", String(logMax), "--log-max-total-bytes", String(budget), "--admin", "boss"], port));
  void srv2;
  const guest = await openWs(port, "");
  const hist = await joinRoom(guest, "budget", "guest");
  const histTexts = (hist?.messages ?? []).map((m) => m.text);
  check(!histTexts.includes("new-250"), "delete of seq 250 before a rotation boundary still removes the message after pruning and restart");
  check(!histTexts.includes("new-200"), "pre-existing delete across a boundary still removes seq 200 after pruning and restart");
  check(histTexts.length <= 200 && histTexts.length > 0, "replayed history after pruning is bounded to at most 200 live messages (" + histTexts.length + ")");
  await stopAll();
  budgetSummary = `shared fixtures ${fixtureCases.length}; server budget removed ${s1 + s2} bytes in ${gc.files} rotations, sent ${sentCount} messages`;
} catch (e) {
  console.error(e instanceof Error ? e.stack : String(e));
  process.exitCode = 1;
}

// ---------------------------------------------------------------------------
// 3. Needed rotation refusal: logged once, budget stays exceeded, warning
// logged, healthz exposes budget_ok false and stopping reason, retention drops
// old unneeded rotation.
// ---------------------------------------------------------------------------
try {
  const dataDir = path.join(rootDir, "refuse-data");
  mkdirSync(dataDir, { recursive: true });
  const old = nowMs - 3 * 86400000;
  let r1 = "";
  for (let i = 1; i <= 100; i++) r1 += rec("message", i, "refuse", "u", "r1-" + i, old);
  let r2 = "";
  for (let i = 101; i <= 300; i++) r2 += rec("message", i, "refuse", "u", "r2-" + i, old);
  let r3 = "";
  for (let i = 301; i <= 350; i++) r3 += rec("message", i, "refuse", "u", "r3-" + i, old);
  const active = rec("message", 351, "refuse", "u", "refuse-active", nowMs);
  writeFileSync(path.join(dataDir, "chat-log.1.jsonl"), r1);
  writeFileSync(path.join(dataDir, "chat-log.2.jsonl"), r2);
  writeFileSync(path.join(dataDir, "chat-log.3.jsonl"), r3);
  writeFileSync(path.join(dataDir, "chat-log.jsonl"), active);
  const s1 = statSync(path.join(dataDir, "chat-log.1.jsonl")).size;
  const port = await freePort();
  const budget = 500;
  const logMax = 600;
  const srv = track(await startChat(exe, ["--port", String(port), "--data", dataDir, "--log-max-bytes", String(logMax), "--log-max-total-bytes", String(budget), "--log-retain-days", "1"], port));
  await waitFor(() => !existsSync(path.join(dataDir, "chat-log.1.jsonl")), "server removes old unneeded rotation 1 under low budget", 5000);
  await waitFor(() => srv.getStdout().includes("chat log budget exceeded"), "server logs budget exceeded warning", 3000);
  check(existsSync(path.join(dataDir, "chat-log.2.jsonl")) && existsSync(path.join(dataDir, "chat-log.3.jsonl")), "needed rotations 2 and 3 are kept under low budget");
  check(existsSync(path.join(dataDir, "chat-log.jsonl")), "active file is never deleted under low budget");
  const h = await healthz(port);
  check(h.chat_log_budget_bytes === budget && h.chat_log_budget_ok === false, "healthz budget_ok is false and budget reported when budget cannot be met");
  check(h.chat_log_bytes > budget, "healthz chat_log_bytes still exceeds budget");
  check(h.chat_log_rotations === 2, "healthz chat_log_rotations is 2 after removing rotation 1");
  check(String(h.chat_log_last_gc?.stopped || "").includes("still over budget"), "healthz chat_log_last_gc stopped reason says still over budget (" + h.chat_log_last_gc?.stopped + ")");
  check(h.chat_log_last_gc.files === 1 && h.chat_log_last_gc.bytes === s1, "healthz last_gc reports rotation 1 file and bytes");
  const refusalCount = (needle) => srv.getStdout().split(needle).length - 1;
  const needle2 = `chat log gc refused needed rotation ${path.join(dataDir, "chat-log.2.jsonl")}`;
  const needle3 = `chat log gc refused needed rotation ${path.join(dataDir, "chat-log.3.jsonl")}`;
  check(refusalCount(needle2) === 1, "needed rotation 2 refusal logged once (got " + refusalCount(needle2) + ")");
  check(refusalCount(needle3) === 1, "needed rotation 3 refusal logged once (got " + refusalCount(needle3) + ")");

  // More rotations trigger more prune runs; the same needed refusals must not
  // be logged again.
  const cookie = await signupCookie(port, "rfs0", "correct-horse-1", "198.51.100.85");
  const ws = await openWs(port, cookie);
  await joinRoom(ws, "refuse", "rfs0");
  for (let i = 0; i < 5; i++) {
    ws.sock.write(encodeFrame(OP_TEXT, Buffer.from(JSON.stringify({ type: "message", text: `rfs-${i}-` + "R".repeat(170) }))));
    await delay(35);
  }
  await waitFor(() => rotationNamesIn(dataDir).some((n) => Number(n.split(".")[1]) >= 5), "new rotations created under refusal test", 5000);
  await delay(80);
  check(refusalCount(needle2) === 1, "needed rotation 2 refusal still logged once after more rotations (got " + refusalCount(needle2) + ")");
  check(refusalCount(needle3) === 1, "needed rotation 3 refusal still logged once after more rotations (got " + refusalCount(needle3) + ")");
  await stopAll();

  // Retention alone (budget off): drops only old unneeded rotation 1, keeps
  // recent unneeded rotation 2 and needed rotation 3.
  const retDir = path.join(rootDir, "retain-data");
  mkdirSync(retDir, { recursive: true });
  let a1 = "";
  for (let i = 1; i <= 50; i++) a1 += rec("message", i, "ret", "u", "ret1-" + i, old);
  let a2 = "";
  for (let i = 51; i <= 100; i++) a2 += rec("message", i, "ret", "u", "ret2-" + i, nowMs);
  let a3 = "";
  for (let i = 101; i <= 350; i++) a3 += rec("message", i, "ret", "u", "ret3-" + i, nowMs);
  writeFileSync(path.join(retDir, "chat-log.1.jsonl"), a1);
  writeFileSync(path.join(retDir, "chat-log.2.jsonl"), a2);
  writeFileSync(path.join(retDir, "chat-log.3.jsonl"), a3);
  writeFileSync(path.join(retDir, "chat-log.jsonl"), rec("message", 351, "ret", "u", "ret-active", nowMs));
  const rs1 = statSync(path.join(retDir, "chat-log.1.jsonl")).size;
  const rs2 = statSync(path.join(retDir, "chat-log.2.jsonl")).size;
  const retPort = await freePort();
  const retSrv = track(await startChat(exe, ["--port", String(retPort), "--data", retDir, "--log-max-bytes", "1000", "--log-max-total-bytes", "0", "--log-retain-days", "1"], retPort));
  await waitFor(() => !existsSync(path.join(retDir, "chat-log.1.jsonl")), "retention removes old unneeded rotation 1", 5000);
  await delay(150);
  check(existsSync(path.join(retDir, "chat-log.2.jsonl")), "retention keeps recent unneeded rotation 2");
  check(existsSync(path.join(retDir, "chat-log.3.jsonl")), "retention keeps needed rotation 3");
  check(retSrv.getStdout().includes(`chat log gc removed ${path.join(retDir, "chat-log.1.jsonl")} (${rs1} bytes, reason=retention)`), "retention removal logs reason=retention and bytes");
  check(!retSrv.getStdout().includes(`chat log gc removed ${path.join(retDir, "chat-log.2.jsonl")}`), "recent unneeded rotation 2 is not removed by retention");
  const rh = await healthz(retPort);
  check(rh.chat_log_budget_bytes === 0 && rh.chat_log_budget_ok === true, "budget 0 disables the byte budget and reports budget_ok true");
  check(rh.chat_log_rotations === 2, "retention leaves two rotations (recent unneeded and needed)");
  check(rh.chat_log_last_gc.files === 1 && rh.chat_log_last_gc.bytes === rs1, "retention last_gc reports removed rotation 1 bytes");
  check(String(rh.chat_log_last_gc?.stopped || "").includes("no old unneeded rotation"), "retention stopped reason is no old unneeded rotation (" + rh.chat_log_last_gc?.stopped + ")");
  check(totalLogBytesIn(retDir) === rs2 + statSync(path.join(retDir, "chat-log.3.jsonl")).size + statSync(path.join(retDir, "chat-log.jsonl")).size, "retention removed exactly rotation 1 bytes");
  await stopAll();
  void rs2;
} catch (e) {
  console.error(e instanceof Error ? e.stack : String(e));
  process.exitCode = 1;
}

// ---------------------------------------------------------------------------
// 4. Two-process tick at once: both tick at the same time, the gc lock lets
// only one prune, and every rotation is removed once with one audit entry.
// ---------------------------------------------------------------------------
try {
  const dataDir = path.join(rootDir, "two-data");
  mkdirSync(dataDir, { recursive: true });
  let r1 = "";
  for (let i = 1; i <= 100; i++) r1 += rec("message", i, "two", "u", "two1-" + i, nowMs);
  let r2 = "";
  for (let i = 101; i <= 150; i++) r2 += rec("message", i, "two", "u", "two2-" + i, nowMs);
  let r3 = "";
  for (let i = 151; i <= 350; i++) r3 += rec("message", i, "two", "u", "two3-" + i, nowMs);
  writeFileSync(path.join(dataDir, "chat-log.1.jsonl"), r1);
  writeFileSync(path.join(dataDir, "chat-log.2.jsonl"), r2);
  writeFileSync(path.join(dataDir, "chat-log.3.jsonl"), r3);
  writeFileSync(path.join(dataDir, "chat-log.jsonl"), rec("message", 351, "two", "u", "two-active", nowMs));
  const t1 = statSync(path.join(dataDir, "chat-log.1.jsonl")).size;
  const t2 = statSync(path.join(dataDir, "chat-log.2.jsonl")).size;
  const total = totalLogBytesIn(dataDir);
  const budget = total - t1 - t2;
  const portA = await freePort();
  const portB = await freePort();
  const args = ["--data", dataDir, "--log-max-bytes", "1000", "--log-max-total-bytes", String(budget), "--admin", "boss"];
  const a = track(await startChat(exe, ["--port", String(portA), ...args], portA));
  const b = track(await startChat(exe, ["--port", String(portB), ...args], portB));
  await waitFor(() => !existsSync(path.join(dataDir, "chat-log.1.jsonl")) && !existsSync(path.join(dataDir, "chat-log.2.jsonl")), "one process prunes unneeded rotations 1 and 2 on tick", 6000);
  await delay(400);
  const ha = await healthz(portA);
  const hb = await healthz(portB);
  check(ha.chat_log_budget_ok === true && hb.chat_log_budget_ok === true, "both processes report budget_ok true after pruning");
  check(ha.chat_log_bytes === totalLogBytesIn(dataDir) && hb.chat_log_bytes === totalLogBytesIn(dataDir), "both processes report real total bytes");
  check(existsSync(path.join(dataDir, "chat-log.3.jsonl")) && existsSync(path.join(dataDir, "chat-log.jsonl")), "two-process pruning keeps needed rotation 3 and active file");
  check(totalLogBytesIn(dataDir) <= budget, "two-process pruning gets total bytes at or under budget (" + totalLogBytesIn(dataDir) + " <= " + budget + ")");
  const combined = a.getStdout() + "\n" + b.getStdout();
  const removalLines = combined.split("chat log gc removed").length - 1;
  check(removalLines === 2, "exactly two rotation removal lines across both processes (got " + removalLines + ")");
  const aRemoved = a.getStdout().includes("chat log gc removed");
  const bRemoved = b.getStdout().includes("chat log gc removed");
  check(aRemoved !== bRemoved, "only one process pruned (A=" + aRemoved + ", B=" + bRemoved + ")");
  check(!combined.includes("remove failed"), "no process tried to remove the same rotation");
  const audits = readAuditIn(dataDir).filter((x) => x.event === "chat_log_gc" && String(x.detail).includes("removed=true"));
  check(audits.length === 2, "two-process pruning writes one audit entry per removed rotation (" + audits.length + ")");
  const targets = audits.map((x) => path.basename(String(x.target))).sort();
  check(JSON.stringify(targets) === JSON.stringify(["chat-log.1.jsonl", "chat-log.2.jsonl"]), "two-process audit entries name rotations 1 and 2 once each");
  await stopAll();
} catch (e) {
  console.error(e instanceof Error ? e.stack : String(e));
  process.exitCode = 1;
}

await stopAll();
try {
  rmSync(rootDir, { recursive: true, force: true });
} catch {}
if (process.exitCode) process.exit(process.exitCode);
if (checks !== EXPECTED_SUITE_CHECKS["budget"]) { console.error(`budget: check count ${checks} does not match scripts/doc_counts.mjs=${EXPECTED_SUITE_CHECKS["budget"]}`); process.exit(1); }
console.log(`budget tests passed: ${checks} checks (${budgetSummary})`);
