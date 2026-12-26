#!/usr/bin/env node
// Two-process cluster tests (v0.56): starts two real chat servers on two ports
// against one --data directory, checks shared chat-log history, cross-process
// bus fan-out latency, shared sessions, restart and SIGKILL pruning, concurrent
// appends without corrupt or lost records, corrupt-line skipping, health fields
// and bus lock health. Run from the repository root: npm --prefix compiler run test:cluster

import { spawn, spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import net from "node:net";
import path from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";
import { appendFileSync, existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync } from "node:fs";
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

const dir = mkdtempSync(path.join(tmpdir(), "velith-cluster-"));
const dataDir = path.join(dir, "chat-data");
const busDir = path.join(dataDir, "chat-bus");
const logPath = path.join(dataDir, "chat-log.jsonl");
const servers = [];
let maxLatencyMs = 0;
let burstObserved = 0;
let maxBusBytes = 0;
try {
  const exe = path.join(dir, "chat-server");
  const build = spawnSync(process.execPath, [cli, "build", "examples/chat-server/main.vel", "-o", exe], {
    cwd: root,
    encoding: "utf8",
  });
  check(build.status === 0 && existsSync(exe), "chat server compiles once: " + (build.stderr || ""));
  const portA = await freePort();
  const portB = await freePort();
  const a = await startChat(exe, ["--port", String(portA), "--data", dataDir], portA);
  const b = await startChat(exe, ["--port", String(portB), "--data", dataDir], portB);
  servers.push(a, b);
  const baseA = `http://127.0.0.1:${portA}`;
  const baseB = `http://127.0.0.1:${portB}`;
  const hA = await waitFor(async () => {
    try { const h = await fetch(baseA + "/healthz").then((r) => r.json()); return h.pid ? h : null; } catch { return null; }
  }, "health A");
  const hB = await fetch(baseB + "/healthz").then((r) => r.json());
  check(hA.status === "ok" && hB.status === "ok", "both processes report status ok");
  check(Number.isInteger(hA.pid) && Number.isInteger(hB.pid) && hA.pid !== hB.pid, "healthz reports different process ids");
  check(hA.started_at > 0 && hB.started_at > 0, "healthz reports started_at");
  check(typeof hA.seq_read === "number" && hA.connections === 0, "healthz reports seq_read and connections");
  check(hA.bus_lock_healthy === true && hB.bus_lock_healthy === true && hA.bus_lock === "ok", "healthz reports healthy bus lock");
  const procFiles = readdirSync(busDir).filter((n) => /^proc-\d+\.json$/.test(n));
  check(procFiles.length === 2, `bus has one process file per process (got ${procFiles.length})`);
  const procA = JSON.parse(readFileSync(path.join(busDir, `proc-${hA.pid}.json`), "utf8"));
  check(procA.pid === hA.pid && procA.started > 0 && Array.isArray(procA.rooms), "process file stores pid, started and rooms");

  // Login on process A, use the same session cookie on a WebSocket on process B.
  const aliceCookie = await signupCookie(portA, "alice", "correct-horse-1", "198.51.100.11");
  const wsA = await openWs(portA, aliceCookie);
  await joinRoom(wsA, "cluster", "alice");
  const wsB = await openWs(portB, aliceCookie);
  await joinRoom(wsB, "cluster", "alice");
  check(asJson(wsB.got).some((m) => m.type === "account" && m.username === "alice"), "session created on A authenticates socket on B");

  // Cross-process latency: send on A, receive on B.
  wsA.got.length = 0;
  wsB.got.length = 0;
  const sentAt = Date.now();
  wsA.sock.write(encodeFrame(OP_TEXT, Buffer.from(JSON.stringify({ type: "message", text: "cross-process-hello" }))));
  await waitFor(() => asJson(wsB.got).find((m) => m.type === "message" && m.text === "cross-process-hello"), "cross-process message", 3000);
  const latency = Date.now() - sentAt;
  maxLatencyMs = Math.max(maxLatencyMs, latency);
  check(latency < 1000, `cross-process message arrives under a second (${latency} ms)`);
  check(latency < 100, `cross-process message latency stays under 100 ms locally (${latency} ms)`);
  check(asJson(wsA.got).filter((m) => m.type === "message" && m.text === "cross-process-hello").length === 1, "sender sees exactly one local echo");
  const hA2 = await fetch(baseA + "/healthz").then((r) => r.json());
  check(hA2.seq_read >= 1 && hA2.connections >= 1, "healthz seq_read advances and counts sockets");
  const procA2 = JSON.parse(readFileSync(path.join(busDir, `proc-${hA.pid}.json`), "utf8"));
  check(procA2.rooms.includes("cluster"), "process file lists this process's active room");

  // Kill A hard: B keeps serving, the dead bus file is pruned, history survives.
  const pidA = hA.pid;
  await killHard(a);
  check(!existsSync(path.join(logPath + ".tmp")), "no chat-log temporary file after SIGKILL");
  await waitFor(() => !existsSync(path.join(busDir, `proc-${pidA}.json`)), "dead process file pruned", 4000);
  check(true, "B pruned the killed process's bus file");
  wsB.got.length = 0;
  wsB.sock.write(encodeFrame(OP_TEXT, Buffer.from(JSON.stringify({ type: "message", text: "b-still-serving" }))));
  await waitFor(() => asJson(wsB.got).find((m) => m.type === "message" && m.text === "b-still-serving"), "B still serves after A dies", 3000);
  const hB2 = await fetch(baseB + "/healthz").then((r) => r.json());
  check(hB2.status === "ok" && hB2.pid === hB.pid, "B stays healthy after A dies");

  // Restart A on a new port against the same data directory.
  const portA2 = await freePort();
  const a2 = await startChat(exe, ["--port", String(portA2), "--data", dataDir], portA2);
  servers.push(a2);
  check(a2.getStdout().includes("loaded") && a2.getStdout().includes("chat-log.jsonl"), "restarted A replays the chat log");
  const wsA2 = await openWs(portA2, aliceCookie);
  const histA2 = await joinRoom(wsA2, "cluster", "alice");
  check(histA2.messages.some((m) => m.text === "cross-process-hello") && histA2.messages.some((m) => m.text === "b-still-serving"), "history survives restart with messages from both processes");
  wsB.got.length = 0;
  wsA2.got.length = 0;
  wsA2.sock.write(encodeFrame(OP_TEXT, Buffer.from(JSON.stringify({ type: "message", text: "after-restart-a" }))));
  const t2 = Date.now();
  await waitFor(() => asJson(wsB.got).find((m) => m.type === "message" && m.text === "after-restart-a"), "message after restart reaches B", 3000);
  const latency2 = Date.now() - t2;
  maxLatencyMs = Math.max(maxLatencyMs, latency2);
  check(latency2 < 1000, `restarted process fans out to B under a second (${latency2} ms)`);

  // Concurrent appends from two processes: no corrupt lines, no lost messages.
  const carolCookie = await signupCookie(portA2, "carol", "correct-horse-1", "198.51.100.12");
  const daveCookie = await signupCookie(portA2, "dave", "correct-horse-1", "198.51.100.13");
  const carolA = await openWs(portA2, carolCookie);
  await joinRoom(carolA, "burst", "carol");
  const daveB = await openWs(portB, daveCookie);
  await joinRoom(daveB, "burst", "dave");
  const observerB = await openWs(portB, aliceCookie);
  await joinRoom(observerB, "burst", "alice");
  carolA.got.length = 0;
  daveB.got.length = 0;
  observerB.got.length = 0;
  const burstStart = Date.now();
  for (let i = 0; i < 10; i++) {
    carolA.sock.write(encodeFrame(OP_TEXT, Buffer.from(JSON.stringify({ type: "message", text: "carol-" + i }))));
    daveB.sock.write(encodeFrame(OP_TEXT, Buffer.from(JSON.stringify({ type: "message", text: "dave-" + i }))));
  }
  await waitFor(() => {
    const msgs = asJson(observerB.got).filter((m) => m.type === "message" && m.room === "burst");
    burstObserved = new Set(msgs.map((m) => m.text)).size;
    return msgs.some((m) => m.text === "carol-9") && msgs.some((m) => m.text === "dave-9") && burstObserved === 20;
  }, "all 20 concurrent messages reach B", 8000);
  const burstMs = Date.now() - burstStart;
  const logLines = readFileSync(logPath, "utf8").split("\n").filter((l) => l.length > 0);
  let badLog = 0;
  let burstSeqs = [];
  let maxSeq = 0;
  for (const line of logLines) {
    try {
      const rec = JSON.parse(line);
      if (!Number.isInteger(rec.seq) || typeof rec.room !== "string" || typeof rec.user !== "string" || typeof rec.text !== "string" || typeof rec.time !== "number" || typeof rec.type !== "string") badLog++;
      if (rec.type === "message" && rec.room === "burst" && (rec.text.startsWith("carol-") || rec.text.startsWith("dave-"))) burstSeqs.push(rec.seq);
      if (rec.seq > maxSeq) maxSeq = rec.seq;
    } catch { badLog++; }
  }
  check(badLog === 0, "chat-log has no corrupt lines after concurrent appends");
  check(burstSeqs.length === 20, `chat-log has all 20 burst messages (got ${burstSeqs.length})`);
  check(new Set(burstSeqs).size === 20, "concurrent appends get unique sequence numbers");
  check(burstObserved === 20, `B saw all 20 concurrent messages (got ${burstObserved}) in ${burstMs} ms`);

  // Corrupt bus line: skipped and logged, later messages still arrive.
  const burstFile = path.join(busDir, "room-" + Buffer.from("burst", "utf8").toString("hex") + ".log");
  appendFileSync(burstFile, "this-is-not-json\n");
  const erinCookie = await signupCookie(portA2, "erin", "correct-horse-1", "198.51.100.14");
  const erinA = await openWs(portA2, erinCookie);
  await joinRoom(erinA, "burst", "erin");
  observerB.got.length = 0;
  erinA.sock.write(encodeFrame(OP_TEXT, Buffer.from(JSON.stringify({ type: "message", text: "after-corrupt-bus" }))));
  await waitFor(() => asJson(observerB.got).find((m) => m.type === "message" && m.text === "after-corrupt-bus"), "message after corrupt bus line", 3000);
  await waitFor(() => b.getStdout().includes("skipped corrupt line"), "corrupt bus line logged", 3000);
  check(true, "corrupt bus line was skipped and logged without killing the process");

  // Bus file size cap with many large messages (slow-reader bound).
  const obsCap = await openWs(portB, aliceCookie);
  await joinRoom(obsCap, "cap", "alice");
  const senders = [];
  for (let s = 0; s < 4; s++) {
    const name = "cap" + s;
    const cookie = await signupCookie(portA2, name, "correct-horse-1", "198.51.100." + (20 + s));
    const w = await openWs(s < 2 ? portA2 : portB, cookie);
    await joinRoom(w, "cap", name);
    w.got.length = 0;
    senders.push({ w, name });
  }
  obsCap.got.length = 0;
  const big = "x".repeat(1900);
  for (let i = 0; i < 10; i++) {
    for (let s = 0; s < senders.length; s++) {
      senders[s].w.sock.write(encodeFrame(OP_TEXT, Buffer.from(JSON.stringify({ type: "message", text: big + "-" + s + "-" + i }))));
    }
    // Let the 20 ms bus tick read each wave before a compaction can drop it;
    // the spec allows compaction to lose old records for a slower reader.
    await waitFor(() => asJson(obsCap.got).filter((m) => m.type === "message" && typeof m.text === "string" && m.text.startsWith(big)).length >= (i + 1) * senders.length, `capped wave ${i + 1}`, 5000);
  }
  await waitFor(() => asJson(obsCap.got).filter((m) => m.type === "message" && typeof m.text === "string" && m.text.startsWith(big)).length === 40, "all forty capped messages arrive", 30000);
  // Every sender publishes under the bus lock; the last line on disk is one of
  // the forty whole records (cross-process order can differ from arrival order).
  const capFile = path.join(busDir, "room-" + Buffer.from("cap", "utf8").toString("hex") + ".log");
  await waitFor(() => {
    const text = readFileSync(capFile, "utf8");
    const lines = text.split("\n").filter((l) => l.length > 0);
    if (lines.length === 0) return false;
    try {
      const last = JSON.parse(lines[lines.length - 1]);
      return typeof last.text === "string" && last.text.startsWith(big) && /-\d-\d$/.test(last.text);
    } catch {
      return false;
    }
  }, "compacted bus keeps a whole newest record", 3000);
  maxBusBytes = statSync(capFile).size;
  check(maxBusBytes <= 65536, `room bus file is bounded at 65536 bytes (got ${maxBusBytes})`);
  const capLines = readFileSync(capFile, "utf8").split("\n").filter((l) => l.length > 0);
  const capLast = JSON.parse(capLines[capLines.length - 1]);
  check(capLast.text.startsWith(big) && /-\d-\d$/.test(capLast.text), "compacted bus keeps a whole newest record");

  // Bus lock health: another process holds the lock too long.
  const lockPath = path.join(busDir, "bus.lock");
  const holder = spawn("python3", ["-c", `import fcntl,time,sys\nf=open(${JSON.stringify(lockPath)},"a")\nfcntl.flock(f, fcntl.LOCK_EX)\nprint("locked",flush=True)\ntime.sleep(0.8)\n`], { cwd: root });
  await new Promise((resolve, reject) => {
    let out = "";
    holder.stdout.on("data", (d) => { out += d.toString(); if (out.includes("locked")) resolve(); });
    holder.once("error", reject);
    setTimeout(() => reject(new Error("lock holder did not start")), 3000);
  });
  const degraded = await fetch(baseB + "/healthz").then((r) => r.json());
  check(degraded.status === "degraded" && degraded.bus_lock_healthy === false, "healthz says degraded while another process holds the bus lock");
  check(/timed out|locked/i.test(degraded.bus_lock), "healthz names the held bus lock: " + degraded.bus_lock);
  await new Promise((resolve) => holder.once("exit", resolve));
  const recovered = await fetch(baseB + "/healthz").then((r) => r.json());
  check(recovered.status === "ok" && recovered.bus_lock_healthy === true, "healthz recovers after the bus lock is released");

  // Corrupt chat-log line is skipped on restart, valid history remains.
  await killHard(a2);
  appendFileSync(logPath, "{not-valid-json\n");
  const portA3 = await freePort();
  const a3 = await startChat(exe, ["--port", String(portA3), "--data", dataDir], portA3);
  servers.push(a3);
  check(a3.getStdout().includes("skipped corrupt chat-log line"), "restarted process logs the corrupt chat-log line");
  const wsA3 = await openWs(portA3, aliceCookie);
  const histA3 = await joinRoom(wsA3, "cluster", "alice");
  check(histA3.messages.some((m) => m.text === "cross-process-hello") && histA3.messages.some((m) => m.text === "after-restart-a"), "valid history survives a corrupt log line");
  const hA3 = await fetch(`http://127.0.0.1:${portA3}/healthz`).then((r) => r.json());
  check(hA3.seq_read >= maxSeq, "healthz seq_read covers the log after restart");
  for (const ws of [wsA, wsB, wsA2, wsA3, carolA, daveB, observerB, erinA, obsCap, ...senders.map((s) => s.w)]) await closeWs(ws);
  console.log(
    `cluster tests passed: ${checks} checks (cross-process latency max ${maxLatencyMs} ms; concurrent burst ${burstObserved}/20 messages in ${burstMs} ms, ${burstSeqs.length} unique seqs in ${logLines.length} log lines; max room bus bytes ${maxBusBytes}; proc files pruned and health degraded/recovered)`,
  );
} finally {
  for (const server of servers) await killHard(server);
  rmSync(dir, { recursive: true, force: true });
}
process.exit(0);
