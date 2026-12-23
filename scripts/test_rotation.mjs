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


const dir = mkdtempSync(path.join(tmpdir(), "velith-rotation-"));
let checks = 0;
function check(cond, label) {
  checks++;
  assert.ok(cond, label);
}
const exe = path.join(dir, "chat-server");
const dataDir = path.join(dir, "data");
const logMax = 1200;
const servers = [];
let maxRotationsSeen = 0;
let bytesPerMessage = 0;
let gcRemovedBytes = 0;
let gcRefusedBytes = 0;
try {
  const build = spawnSync(process.execPath, [cli, "build", "examples/chat-server/main.vel", "-o", exe], { cwd: root, encoding: "utf8" });
  check(build.status === 0 && existsSync(exe), "chat server compiles: " + (build.stderr || ""));
  const args = ["--data", dataDir, "--log-max-bytes", String(logMax), "--admin", "boss"];
  const portA = await freePort();
  const portB = await freePort();
  const a = await startChat(exe, ["--port", String(portA), ...args], portA);
  const b = await startChat(exe, ["--port", String(portB), ...args], portB);
  servers.push(a, b);

  function rotationNames() {
    return readdirSync(dataDir).filter((n) => /^chat-log\.\d+\.jsonl$/.test(n)).sort((x, y) => Number(x.split(".")[1]) - Number(y.split(".")[1]));
  }
  function allLogFiles() {
    return [...rotationNames(), ...(existsSync(path.join(dataDir, "chat-log.jsonl")) ? ["chat-log.jsonl"] : [])];
  }
  function readAllRecords() {
    const records = [];
    const bad = [];
    for (const name of allLogFiles()) {
      const text = readFileSync(path.join(dataDir, name), "utf8");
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

  // Three senders (8 messages each, under the 10/10s per-user limit) spread over
  // both processes. Each record is about 260 bytes so 1200 bytes per active file
  // gives three or more rotations for 24 messages.
  const senderSpecs = [
    ["send0", portA, "198.51.100.61"],
    ["send1", portB, "198.51.100.62"],
    ["send2", portA, "198.51.100.63"],
  ];
  const senders = [];
  for (const [name, port, ip] of senderSpecs) {
    const cookie = await signupCookie(port, name, "correct-horse-1", ip);
    const ws = await openWs(port, cookie);
    await joinRoom(ws, "rot", name);
    senders.push({ name, ws });
  }
  const observer = await openWs(portA, "");
  await joinRoom(observer, "rot", "guest");
  const bodyText = "x".repeat(170);
  const sent = [];
  await Promise.all(
    senders.map(async ({ name, ws }) => {
      for (let i = 0; i < 8; i++) {
        const text = "m-" + name + "-" + i + "-" + bodyText;
        sent.push(text);
        ws.sock.write(encodeFrame(OP_TEXT, Buffer.from(JSON.stringify({ type: "message", text }))));
        await delay(2);
      }
    }),
  );
  await waitFor(() => {
    const { records } = readAllRecords();
    return records.filter((r) => r.type === "message" && r.room === "rot").length === 24;
  }, "24 messages across rotations", 12000);
  const first = readAllRecords();
  const msgs = first.records.filter((r) => r.type === "message" && r.room === "rot");
  const seqs = msgs.map((m) => m.seq);
  const texts = msgs.map((m) => m.text);
  check(first.bad.length === 0, "no corrupt JSON lines after concurrent appends: " + first.bad.join(", "));
  check(new Set(seqs).size === 24 && seqs.every((n) => Number.isInteger(n) && n > 0), "24 unique positive message seqs");
  check(new Set(texts).size === 24 && sent.every((t) => texts.includes(t)), "all 24 sent messages are in the log with no duplicates or losses");
  const rotations = rotationNames();
  maxRotationsSeen = rotations.length;
  check(rotations.length >= 3, "active log rotated at least three times (got " + rotations.length + ": " + rotations.join(", ") + ")");
  check(rotations[0] === "chat-log.1.jsonl" && rotations.every((n, i) => n === "chat-log." + (i + 1) + ".jsonl"), "rotations are numbered in order");
  check(existsSync(path.join(dataDir, "chat-log.jsonl")), "active chat-log.jsonl exists");
  const activeText = readFileSync(path.join(dataDir, "chat-log.jsonl"), "utf8");
  check(Buffer.byteLength(activeText, "utf8") <= logMax, "active log stayed within --log-max-bytes (" + Buffer.byteLength(activeText, "utf8") + " <= " + logMax + ")");
  const totalLogBytes = allLogFiles().reduce((sum, n) => sum + statSync(path.join(dataDir, n)).size, 0);
  bytesPerMessage = totalLogBytes / 24;
  check(bytesPerMessage > 100 && bytesPerMessage < 800, "measured bytes per message is a real value (" + bytesPerMessage.toFixed(1) + ")");

  // Restart process A: replay must rebuild the room history across all
  // rotations in seq order.
  await killHard(a);
  const a2 = await startChat(exe, ["--port", String(portA), ...args], portA);
  servers[0] = a2;
  await waitFor(() => a2.getStdout().includes("rotation(s)"), "restart logs rotations replayed", 5000);
  check(a2.getStdout().includes("loaded"), "restart replays rotated logs");
  const obsA2 = await openWs(portA, "");
  const hist = await joinRoom(obsA2, "rot", "guest");
  check(!!hist && hist.messages.length === 24, "restarted process restored all 24 messages across rotations");
  const expectedOrder = [...msgs].sort((x, y) => x.seq - y.seq).map((m) => m.text);
  const gotOrder = (hist?.messages ?? []).map((m) => m.text);
  check(JSON.stringify(gotOrder) === JSON.stringify(expectedOrder), "replayed history is in seq order across rotations");

  // Delete the earliest message (in rotation 1) through the admin page after
  // later rotations exist, so the delete record and target cross a boundary.
  const bossCookie = await signupCookie(portB, "boss", "correct-horse-1", "198.51.100.64");
  const bossLogin = await formWithCsrf(portB, "/admin", bossCookie);
  const delTarget = [...msgs].sort((x, y) => x.seq - y.seq)[0];
  check(delTarget._file !== "chat-log.jsonl", "delete target lives in an older rotation (" + delTarget._file + ")");
  const delRes = await fetch(`http://127.0.0.1:${portB}/admin/messages/delete`, {
    method: "POST",
    redirect: "manual",
    headers: { "content-type": "application/x-www-form-urlencoded", "x-forwarded-for": "198.51.100.64", cookie: bossCookie },
    body: `csrf_token=${encodeURIComponent(bossLogin.csrf)}&message_id=${delTarget.seq}`,
  });
  await delRes.text();
  check(delRes.status === 303, "admin delete appends a delete record (status " + delRes.status + ")");
  const afterDelete = readAllRecords();
  const deleteRec = afterDelete.records.find((r) => r.type === "delete" && r.text === String(delTarget.seq));
  check(!!deleteRec, "delete record exists in the log");
  check(deleteRec._file !== delTarget._file, "delete record is in a newer file than the target (" + deleteRec._file + " vs " + delTarget._file + ")");
  await killHard(b);
  const b2 = await startChat(exe, ["--port", String(portB), ...args], portB);
  servers[1] = b2;
  const obsB2 = await openWs(portB, "");
  const hist2 = await joinRoom(obsB2, "rot", "guest");
  check(!!hist2 && hist2.messages.length === 23, "delete removed one message on replay (got " + (hist2?.messages.length ?? 0) + ")");
  check(!(hist2?.messages ?? []).some((m) => m.text === delTarget.text), "delete stays in force across the rotation boundary");
  check([...rotations, "chat-log.jsonl"].some((f) => f !== deleteRec._file && readAllRecords().records.some((r) => r.type === "message" && r.seq === delTarget.seq && r._file !== deleteRec._file)), "deleted target record is still on disk in the older rotation");
  for (const s of servers) await killHard(s);
} catch (e) {
  console.error(e instanceof Error ? e.message : String(e));
  process.exitCode = 1;
}

// GC fixture: three full rotations plus active. Rotation 1 holds seq 1..100,
// rotation 2 holds 101..300, rotation 3 holds 301..350 plus a delete of seq
// 160, active holds 351. Last 200 live messages need rotation 2 and rotation 3;
// rotation 1 is past that window and is removable.
let gcSummary = "";
try {
  const gcDir = path.join(dir, "gc-data");
  mkdirSync(gcDir, { recursive: true });
  const oldTs = Date.now() - 3 * 86400000;
  function rec(kind, seq, room, user, text, time = Date.now()) {
    return JSON.stringify({ seq, room, user, text, time, type: kind }) + "\n";
  }
  let r1 = "";
  for (let i = 1; i <= 100; i++) r1 += rec("message", i, "gc", "u", "gc-old-" + i, oldTs);
  let r2 = "";
  for (let i = 101; i <= 300; i++) r2 += rec("message", i, "gc", "u", "gc-mid-" + i);
  let r3 = "";
  for (let i = 301; i <= 350; i++) r3 += rec("message", i, "gc", "u", "gc-new-" + i);
  r3 += rec("delete", 351, "gc", "boss", "160");
  const activeRec = rec("message", 352, "gc", "u", "gc-active");
  writeFileSync(path.join(gcDir, "chat-log.1.jsonl"), r1);
  writeFileSync(path.join(gcDir, "chat-log.2.jsonl"), r2);
  writeFileSync(path.join(gcDir, "chat-log.3.jsonl"), r3);
  writeFileSync(path.join(gcDir, "chat-log.jsonl"), activeRec);
  const old = new Date(Date.now() - 3 * 86400000);
  utimesSync(path.join(gcDir, "chat-log.1.jsonl"), old, old);
  const s1 = statSync(path.join(gcDir, "chat-log.1.jsonl")).size;
  const s2 = statSync(path.join(gcDir, "chat-log.2.jsonl")).size;
  const s3 = statSync(path.join(gcDir, "chat-log.3.jsonl")).size;
  const activeSize = statSync(path.join(gcDir, "chat-log.jsonl")).size;
  function gc(args) {
    return spawnSync(process.execPath, [cli, "chat-gc", "--data", gcDir, ...args], { cwd: root, encoding: "utf8" });
  }
  const dry = gc(["--retain-days", "1", "--dry-run"]);
  check(dry.status === 0, "gc dry-run exits 0 when only an unneeded rotation is selected: " + (dry.stderr || dry.stdout));
  check(dry.stdout.includes(`would remove chat-log.1.jsonl (${s1} bytes)`), "gc dry-run prints the file and real byte count");
  check(dry.stdout.includes(`would remove 1 rotation(s), ${s1} bytes`), "gc dry-run summary has real bytes");
  check(existsSync(path.join(gcDir, "chat-log.1.jsonl")), "gc dry-run deletes nothing");
  const real = gc(["--retain-days", "1"]);
  check(real.status === 0, "gc real run exits 0 for a removable rotation: " + (real.stderr || real.stdout));
  check(real.stdout.includes(`removed chat-log.1.jsonl (${s1} bytes)`), "gc real run prints removed file and real byte count");
  check(real.stdout.includes(`removed 1 rotation(s), ${s1} bytes`), "gc real run summary has real bytes");
  check(!existsSync(path.join(gcDir, "chat-log.1.jsonl")), "gc real run removed rotation 1");
  check(existsSync(path.join(gcDir, "chat-log.jsonl")) && statSync(path.join(gcDir, "chat-log.jsonl")).size === activeSize, "gc never deletes or changes the active file");
  check(existsSync(path.join(gcDir, "chat-log.2.jsonl")) && existsSync(path.join(gcDir, "chat-log.3.jsonl")), "gc kept needed rotations 2 and 3");
  gcRemovedBytes = real.stdout.includes(`removed 1 rotation(s), ${s1} bytes`) ? s1 : 0;

  const refuse = gc(["--max-bytes", "0", "--dry-run"]);
  check(refuse.status !== 0, "gc refuses with non-zero exit when selected rotations are still needed");
  check(refuse.stdout.includes(`refused: chat-log.2.jsonl (${s2} bytes) is still needed`), "gc refusal names rotation 2 and its byte count");
  check(refuse.stdout.includes(`refused: chat-log.3.jsonl (${s3} bytes) is still needed`), "gc refusal names rotation 3 (it holds a cross-boundary delete) and its byte count");
  check(refuse.stdout.includes(`refused 2 needed rotation(s), ${s2 + s3} bytes`), "gc refusal summary has real bytes");
  check(existsSync(path.join(gcDir, "chat-log.2.jsonl")) && existsSync(path.join(gcDir, "chat-log.3.jsonl")), "gc refusal deletes nothing");
  const refuseReal = gc(["--max-bytes", "0"]);
  check(refuseReal.status !== 0 && existsSync(path.join(gcDir, "chat-log.2.jsonl")) && existsSync(path.join(gcDir, "chat-log.3.jsonl")), "gc real refusal exits non-zero and keeps needed rotations");
  gcRefusedBytes = s2 + s3;
  gcSummary = `rotation max ${maxRotationsSeen} files; bytes/message ${bytesPerMessage.toFixed(0)}; gc removed ${gcRemovedBytes} bytes, refused ${gcRefusedBytes} needed bytes`;
} catch (e) {
  console.error(e instanceof Error ? e.message : String(e));
  process.exitCode = 1;
}

try {
  rmSync(dir, { recursive: true, force: true });
} catch {}
if (process.exitCode) process.exit(process.exitCode);
if (checks !== EXPECTED_SUITE_CHECKS["rotation"]) { console.error(`rotation: check count ${checks} does not match scripts/doc_counts.mjs=${EXPECTED_SUITE_CHECKS["rotation"]}`); process.exit(1); }
console.log(`rotation/gc tests passed: ${checks} checks (${gcSummary})`);
