#!/usr/bin/env node
import { EXPECTED_SUITE_CHECKS } from "./doc_counts.mjs";
// End-to-end WebSocket tests (v0.44): starts real `velith run examples/chat-server/main.vel`
// processes, then tests the chat with Node 24's global WebSocket, raw frames for the
// protocol rules, idle timeout, client handshake failures, and wss with a generated cert.
// Run from the repository root: npm --prefix compiler run test:ws

import { spawn, spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import net from "node:net";
import https from "node:https";
import path from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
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

async function waitFor(fn, label, timeout = 4000) {
  const start = Date.now();
  while (Date.now() - start < timeout) {
    const value = fn();
    if (value) return value;
    await delay(25);
  }
  throw new Error("timed out waiting for " + label);
}

function startChat(rawArgs, expected) {
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [cli, "run", "examples/chat-server/main.vel", "--", ...rawArgs, "--allow-unverified-chat"], {
      cwd: root,
      env: { ...process.env },
    });
    let stdout = "";
    let stderr = "";
    let settled = false;
    const timer = setTimeout(() => {
      if (settled) return;
      settled = true;
      child.kill("SIGKILL");
      reject(new Error(`chat server did not start in time\nstdout:\n${stdout}\nstderr:\n${stderr}`));
    }, 120000);
    child.stdout.on("data", (d) => {
      stdout += d.toString();
      if (!settled && stdout.includes(expected)) {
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

function stopServer(server) {
  return new Promise((resolve) => {
    const child = server.child;
    if (child.exitCode !== null || child.signalCode !== null) return resolve();
    const timer = setTimeout(() => {
      child.kill("SIGKILL");
      resolve();
    }, 4000);
    child.once("exit", () => {
      clearTimeout(timer);
      resolve();
    });
    child.kill("SIGINT");
  });
}

// ---- raw frame helpers ----
const OP_TEXT = 1;
const OP_BIN = 2;
const OP_CLOSE = 8;
const OP_PING = 9;
const OP_PONG = 10;

function encodeFrame(opcode, payload, { mask = true, fin = true, rsv = 0 } = {}) {
  const bytes = Buffer.isBuffer(payload) ? payload : Buffer.from(payload);
  const head = [];
  head.push((fin ? 0x80 : 0) | (rsv << 4) | opcode);
  const maskBit = mask ? 0x80 : 0;
  if (bytes.length < 126) {
    head.push(maskBit | bytes.length);
  } else if (bytes.length < 65536) {
    head.push(maskBit | 126, (bytes.length >> 8) & 0xff, bytes.length & 0xff);
  } else {
    head.push(maskBit | 127);
    const lenBytes = Buffer.alloc(8);
    lenBytes.writeBigUInt64BE(BigInt(bytes.length));
    for (const b of lenBytes) head.push(b);
  }
  if (!mask) return Buffer.concat([Buffer.from(head), bytes]);
  const key = Buffer.from([0x12, 0x34, 0x56, 0x78]);
  for (const b of key) head.push(b);
  const out = Buffer.alloc(bytes.length);
  for (let i = 0; i < bytes.length; i++) out[i] = bytes[i] ^ key[i % 4];
  return Buffer.concat([Buffer.from(head), out]);
}

class RawWs {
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
    const fin = (b0 & 0x80) !== 0;
    const rsv = (b0 >> 4) & 0x07;
    const opcode = b0 & 0x0f;
    const masked = (b1 & 0x80) !== 0;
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
    let maskKey = null;
    if (masked) {
      if (this.buf.length < off + 4) return null;
      maskKey = this.buf.subarray(off, off + 4);
      off += 4;
    }
    if (this.buf.length < off + len) return null;
    const payload = Buffer.from(this.buf.subarray(off, off + len));
    if (maskKey) for (let i = 0; i < payload.length; i++) payload[i] ^= maskKey[i % 4];
    this.buf = this.buf.subarray(off + len);
    return { fin, rsv, opcode, masked, payload };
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
  send(opcode, payload, opts) {
    this.sock.write(encodeFrame(opcode, payload, opts));
  }
}

function rawConnect(port, reqPath = "/ws", extraHeaders = "") {
  return new Promise((resolve, reject) => {
    const sock = net.connect({ host: "127.0.0.1", port });
    let data = Buffer.alloc(0);
    const timer = setTimeout(() => {
      sock.destroy();
      reject(new Error("raw handshake timed out"));
    }, 4000);
    const key = "dGhlIHNhbXBsZSBub25jZQ==";
    sock.on("connect", () => {
      sock.write(
        `GET ${reqPath} HTTP/1.1\r\nHost: 127.0.0.1:${port}\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Key: ${key}\r\nSec-WebSocket-Version: 13\r\n${extraHeaders}\r\n`,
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
      const ws = new RawWs(sock);
      if (rest.length > 0) ws.buf = Buffer.concat([ws.buf, rest]);
      resolve({ sock, head, ws });
    };
    sock.on("data", onData);
    sock.on("error", (err) => {
      clearTimeout(timer);
      reject(err);
    });
  });
}

function closeCodeOf(frame) {
  if (!frame || frame.opcode !== OP_CLOSE || frame.payload.length < 2) return 0;
  return frame.payload.readUInt16BE(0);
}

async function waitCloseCode(ws, expected, label, timeout = 4000) {
  const start = Date.now();
  while (Date.now() - start < timeout) {
    const frame = await ws.nextFrame(timeout - (Date.now() - start));
    if (frame.opcode === OP_CLOSE) {
      check(closeCodeOf(frame) === expected, `${label}: close code ${expected} (got ${closeCodeOf(frame)})`);
      return frame;
    }
  }
  throw new Error("timed out waiting for close: " + label);
}

// ---- raw WebSocket client helpers (session cookie in the upgrade request) ----
// Node 24's global WebSocket does not send custom Cookie headers in the
// handshake, so these tests use the raw frame client above with cookies.
function openWs(url, cookie = "") {
  return new Promise((resolve, reject) => {
    const port = Number(new URL(url).port);
    rawConnect(port, "/ws", cookie ? `Cookie: ${cookie}\r\n` : "").then(({ sock, head, ws }) => {
      if (!head.startsWith("HTTP/1.1 101")) {
        sock.destroy();
        reject(new Error("WebSocket upgrade failed: " + head.split("\r\n")[0]));
        return;
      }
      const client = { ws: null, got: [], head, sock };
      const listeners = new Map();
      const emit = (type, ev) => {
        for (const fn of listeners.get(type) || []) fn(ev);
      };
      client.ws = {
        addEventListener(type, fn) {
          if (!listeners.has(type)) listeners.set(type, []);
          listeners.get(type).push(fn);
        },
        send(data) {
          if (typeof data === "string") ws.send(OP_TEXT, Buffer.from(data));
          else ws.send(OP_BIN, Buffer.from(data));
        },
        close(code = 1000, reason = "") {
          const payload = Buffer.alloc(2 + Buffer.byteLength(reason));
          payload.writeUInt16BE(code, 0);
          payload.write(reason, 2);
          ws.send(OP_CLOSE, payload);
        },
      };
      (async () => {
        while (true) {
          let frame;
          try {
            frame = await ws.nextFrame(5000);
          } catch {
            emit("close", { code: 1006, reason: "", wasClean: false });
            break;
          }
          if (frame.opcode === OP_TEXT) {
            const text = frame.payload.toString("utf8");
            emit("message", { data: text });
            try {
              client.got.push(JSON.parse(text));
            } catch {
              client.got.push(text);
            }
          } else if (frame.opcode === OP_BIN) {
            const buf = Buffer.from(frame.payload);
            client.got.push(buf);
            emit("message", { data: buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.length) });
          } else if (frame.opcode === OP_CLOSE) {
            const code = frame.payload.length >= 2 ? frame.payload.readUInt16BE(0) : 1005;
            const reason = frame.payload.length > 2 ? frame.payload.subarray(2).toString("utf8") : "";
            emit("close", { code, reason, wasClean: code === 1000 });
            sock.destroy();
            break;
          } else if (frame.opcode === OP_PING) {
            ws.send(OP_PONG, frame.payload);
          }
        }
      })();
      resolve(client);
    }).catch(reject);
  });
}

function asJson(list) {
  return list.filter((x) => x && typeof x === "object" && !Buffer.isBuffer(x));
}

async function formWithCsrf(port, urlPath, cookie = "") {
  const res = await fetch(`http://127.0.0.1:${port}${urlPath}`, { headers: cookie ? { cookie } : {} });
  const html = await res.text();
  const match = html.match(/name="csrf_token" value="([^"]+)"/);
  if (!match) throw new Error(`no csrf token on ${urlPath}`);
  const set = res.headers.getSetCookie();
  return { csrf: match[1], cookie: set.length ? set[0].split(";")[0] : cookie };
}

async function signupCookie(port, username, password = "correct-horse-1") {
  const base = `http://127.0.0.1:${port}`;
  const signup = await formWithCsrf(port, "/signup");
  const created = await fetch(base + "/signup", {
    method: "POST",
    redirect: "manual",
    headers: { "content-type": "application/x-www-form-urlencoded", cookie: signup.cookie },
    body: `csrf_token=${encodeURIComponent(signup.csrf)}&username=${encodeURIComponent(username)}&email=${encodeURIComponent(username + "@example.com")}&password=${encodeURIComponent(password)}`,
  });
  if (created.status !== 200) throw new Error(`signup ${username} failed with ${created.status}: ${await created.text()}`);
  const login = await formWithCsrf(port, "/login");
  const res = await fetch(base + "/login", {
    method: "POST",
    redirect: "manual",
    headers: { "content-type": "application/x-www-form-urlencoded", cookie: login.cookie },
    body: `csrf_token=${encodeURIComponent(login.csrf)}&username=${encodeURIComponent(username)}&password=${encodeURIComponent(password)}`,
  });
  if (res.status !== 303) throw new Error(`login ${username} failed with ${res.status}: ${await res.text()}`);
  const setCookie = res.headers.getSetCookie();
  if (!setCookie.length) throw new Error(`login ${username} set no cookie`);
  return setCookie[0].split(";")[0];
}

async function joinRoom(client, room, name) {
  client.got.length = 0;
  client.ws.send(JSON.stringify({ type: "join", room }));
  await waitFor(
    () => asJson(client.got).find((m) => m.type === "names" && m.room === room && (m.names ?? []).includes(name)),
    `names with ${name}`,
  );
}

function closeWs(ws, code = 1000, reason = "") {
  return new Promise((resolve) => {
    const events = [];
    ws.addEventListener("message", (ev) => {
      if (typeof ev.data === "string") {
        try {
          events.push(JSON.parse(ev.data));
        } catch {}
      }
    });
    ws.addEventListener("close", (ev) => resolve({ code: ev.code, reason: ev.reason, wasClean: ev.wasClean }));
    ws.close(code, reason);
  });
}

function runProcess(exe, args, timeoutMs = 8000) {
  return new Promise((resolve) => {
    const child = spawn(exe, args, { cwd: root });
    let stdout = "";
    let stderr = "";
    let done = false;
    const timer = setTimeout(() => {
      if (done) return;
      done = true;
      child.kill("SIGKILL");
      resolve({ stdout, stderr, status: null, signal: "SIGKILL" });
    }, timeoutMs);
    child.stdout.on("data", (d) => (stdout += d.toString()));
    child.stderr.on("data", (d) => (stderr += d.toString()));
    child.once("exit", (status, signal) => {
      if (done) return;
      done = true;
      clearTimeout(timer);
      resolve({ stdout, stderr, status, signal });
    });
  });
}

async function buildProbe(dir, name, source) {
  const vel = path.join(dir, name + ".vel");
  const exe = path.join(dir, name + (process.platform === "win32" ? ".exe" : ""));
  writeFileSync(vel, source);
  const built = spawnSync(process.execPath, [cli, "build", vel, "-o", exe], { cwd: root, encoding: "utf8" });
  if (built.status !== 0) throw new Error(`probe build failed: ${built.stderr}\n${built.stdout}`);
  return exe;
}

function startExe(exe, args, expected, timeoutMs = 30000) {
  return new Promise((resolve, reject) => {
    const child = spawn(exe, args, { cwd: root, env: { ...process.env } });
    let stdout = "";
    let stderr = "";
    let settled = false;
    const timer = setTimeout(() => {
      if (settled) return;
      settled = true;
      child.kill("SIGKILL");
      reject(new Error(`probe server did not start in time\nstdout:\n${stdout}\nstderr:\n${stderr}`));
    }, timeoutMs);
    child.stdout.on("data", (d) => {
      stdout += d.toString();
      if (!settled && stdout.includes(expected)) {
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
      reject(new Error(`probe server exited early (code ${code}, signal ${signal})\nstdout:\n${stdout}\nstderr:\n${stderr}`));
    });
  });
}

function httpsGet(port, reqPath, caPath) {
  return new Promise((resolve, reject) => {
    const req = https.get(
      { host: "localhost", port, path: reqPath, ca: readFileSync(caPath), headers: { host: `localhost:${port}` } },
      (res) => {
        let body = "";
        res.on("data", (d) => (body += d));
        res.on("end", () => resolve({ status: res.statusCode, headers: res.headers, body }));
      },
    );
    req.on("error", reject);
    req.setTimeout(5000, () => req.destroy(new Error("https get timeout")));
  });
}

const LOAD_SERVER = `import std::http as http
import std::io as io
import std::ws as ws

fn main() {
    let args = io::args
    let port = match parse_int(args[0]) {
        Result::Ok(value) => value,
        Result::Err(_) => 8790,
    }
    let s = http::server("127.0.0.1", port)
    s.ws_queue_cap(256, 1048576)
    s.ws_origin_allowed(["https://allowed.example"])
    fn on_socket(conn: http::WsConn) {
        let result = conn.recv()
        if result.is_err() {
            return
        }
        let msg = match result {
            Result::Ok(value) => value,
            Result::Err(_) => ws::Message { kind: "", text: "", binary: [], code: 0, reason: "" },
        }
        if len(msg.kind) == 0 {
            return
        }
        if msg.kind == "text" {
            let sent = conn.broadcast_text(msg.text)
        }
    }
    s.ws("/ws", on_socket)
    let result = s.serve()
}
`;

const CLIENT_PROBE = `import std::ws as ws
import std::io as io

fn main() {
    let args = io::args
    let url = args[0]
    let headers: Map<String, String> = Map::new()
    let res = if len(args) > 1 {
        ws::connect_with_trust(url, headers, args[1])
    } else {
        ws::connect(url, headers)
    }
    if res.is_err() {
        let message = match res {
            Result::Ok(_) => "",
            Result::Err(error) => error,
        }
        print("ERR:" + message)
        return
    }
    let client = match res {
        Result::Ok(value) => value,
        Result::Err(_) => ws::Client {
            transport: ws::Transport::Plain(-1),
            stream: ws::stream_new(false, 0),
            tls: false,
            closed: [true],
        },
    }
    let payload = "\\{\\"type\\":\\"ping\\"\\}"
    let sent = client.send_text(payload)
    var answer = ""
    var tries = 0
    while tries < 3 && len(answer) == 0 {
        let received = client.recv()
        if received.is_err() {
            let message = match received {
                Result::Ok(_) => "",
                Result::Err(error) => error,
            }
            print("RECVERR:" + message)
            return
        }
        let message = match received {
            Result::Ok(value) => value,
            Result::Err(_) => ws::Message { kind: "", text: "", binary: [], code: 0, reason: "" },
        }
        if contains(message.text, "pong") {
            answer = message.text
        }
        tries = tries + 1
    }
    if len(answer) == 0 {
        print("RECVERR:no pong message")
        return
    }
    print("OK:pong:" + answer)
    let closed = client.close(1000, "probe done")
}
`;

const dir = mkdtempSync(path.join(tmpdir(), "velith-ws-"));
const servers = [];
try {
  // ---- chat server (plain) ----
  const port = await freePort();
  const server = await startChat(
    ["--port", String(port), "--data", path.join(dir, "data-main")],
    "http server listening on 0.0.0.0:" + port,
  );
  servers.push(server);
  const base = `ws://127.0.0.1:${port}/ws`;

  const health = await fetch(`http://127.0.0.1:${port}/health`).then((r) => r.text());
  check(health === "ok", "chat server /health returns ok");
  const hzRes = await fetch(`http://127.0.0.1:${port}/healthz`);
  const hz = await hzRes.json();
  check(hzRes.status === 200 && (hzRes.headers.get("content-type") || "").includes("application/json"), "/healthz returns JSON");
  check(hz.status === "ok" && hz.connections === 0 && hz.persisted === true, "/healthz reports status, connections and persistence");
  const ui = await fetch(`http://127.0.0.1:${port}/`).then((r) => r.text());
  const appJs = await fetch(`http://127.0.0.1:${port}/app.js`).then((r) => r.text());
  check(ui.includes("<!doctype html>") && ui.includes('/app.js') && appJs.includes("new WebSocket"), "chat server / serves the chat UI with external JS");
  // two account-backed clients in one room (session cookie on the WS handshake)
  const aliceCookie = await signupCookie(port, "alice");
  const bobCookie = await signupCookie(port, "bob");
  const alice = await openWs(base, aliceCookie);
  const bob = await openWs(base, bobCookie);
  await joinRoom(alice, "lobby", "alice");
  check(alice.got.some((m) => m.type === "welcome" && (m.rooms ?? []).includes("lobby")), "welcome lists rooms");
  await joinRoom(bob, "lobby", "bob");
  await waitFor(() => asJson(alice.got).find((m) => m.type === "names" && (m.names ?? []).includes("bob")), "alice sees bob join");
  await waitFor(() => server.getStdout().includes("http: 101 Switching Protocols /ws"), "server log reports 101 upgrade");
  check(asJson(alice.got).some((m) => m.type === "system" && m.text.includes("bob joined")), "join notice broadcast");

  alice.got.length = 0;
  bob.got.length = 0;
  alice.ws.send(JSON.stringify({ type: "message", text: "hello from alice" }));
  await waitFor(() => asJson(bob.got).find((m) => m.type === "message" && m.text === "hello from alice"), "bob receives alice message");
  const chatMsg = asJson(bob.got).find((m) => m.type === "message" && m.text === "hello from alice");
  check(chatMsg.from === "alice" && chatMsg.room === "lobby", "message carries room and sender");

  // names are tied to accounts: the old anonymous rename message is refused
  alice.got.length = 0;
  bob.got.length = 0;
  bob.ws.send(JSON.stringify({ type: "name", name: "bobby" }));
  await waitFor(() => asJson(bob.got).find((m) => m.type === "error" && m.message.includes("names come from your account")), "rename refused");
  check(!asJson(alice.got).some((m) => m.type === "system" && m.text.includes("is now bobby")), "rename does not broadcast");
  bob.got.length = 0;
  bob.ws.send(JSON.stringify({ type: "join", room: "lobby" }));
  await waitFor(() => asJson(bob.got).find((m) => m.type === "names" && (m.names ?? []).includes("bob")), "account name stays bob");
  check(true, "names stay tied to the account (bob)");

  // history replay
  const carolCookie = await signupCookie(port, "carol");
  const carol = await openWs(base, carolCookie);
  await joinRoom(carol, "lobby", "carol");
  const hist = asJson(carol.got).find((m) => m.type === "history");
  check(hist && hist.messages.some((x) => x.from === "alice" && x.text === "hello from alice"), "history replays for a new client");
  check(!hist.messages.some((x) => x.text.includes("general")), "history is scoped to the room");
  const hzBusy = await fetch(`http://127.0.0.1:${port}/healthz`).then((r) => r.json());
  check(hzBusy.connections >= 3, "healthz connection count tracks live WebSocket clients");

  // app ping/pong
  carol.got.length = 0;
  carol.ws.send(JSON.stringify({ type: "ping" }));
  await waitFor(() => asJson(carol.got).find((m) => m.type === "pong"), "app ping/pong");

  // binary echo
  carol.got.length = 0;
  carol.ws.send(new Uint8Array([1, 2, 3, 250, 0, 42]));
  const echoed = await waitFor(() => carol.got.find((x) => Buffer.isBuffer(x)), "binary echo");
  check(Buffer.compare(echoed, Buffer.from([1, 2, 3, 250, 0, 42])) === 0, "binary frame echoes unchanged");

  // close code 1000 with reason
  const closeEvent = await closeWs(alice.ws, 1000, "goodbye");
  check(closeEvent.code === 1000 && closeEvent.reason === "goodbye", "close code 1000 and reason echoed");
  await delay(150);
  check(server.getStdout().includes("http: ws close id=1 code=1000 reason=goodbye"), "server logs close code and reason");
  await waitFor(() => asJson(bob.got).find((m) => m.type === "system" && m.text.includes("alice left")), "leave notice broadcast");

  // ---- raw protocol tests ----
  // protocol ping -> pong
  const rawPing = await rawConnect(port);
  check(rawPing.head.startsWith("HTTP/1.1 101"), "raw handshake gets 101");
  check(!/sec-websocket-protocol/i.test(rawPing.head), "no subprotocol header when not requested");
  const welcome = await rawPing.ws.nextFrame();
  check(welcome.opcode === OP_TEXT && welcome.payload.toString().includes('"welcome"'), "server sends welcome on connect");
  const guestAccount = await rawPing.ws.nextFrame();
  check(
    guestAccount.opcode === OP_TEXT &&
      guestAccount.payload.toString().includes('"account"') &&
      guestAccount.payload.toString().includes('"authenticated":false'),
    "guest connect gets an account frame saying not authenticated",
  );
  rawPing.ws.send(OP_PING, Buffer.from("hi"));
  const pong = await rawPing.ws.nextFrame();
  check(pong.opcode === OP_PONG && pong.payload.toString() === "hi", "protocol ping gets a pong");
  check(pong.masked === false, "server frames are not masked");
  rawPing.ws.send(OP_CLOSE, Buffer.from([0x03, 0xe8]));
  rawPing.sock.destroy();

  // unmasked client frame -> 1002
  {
    const c = await rawConnect(port);
    c.ws.send(OP_TEXT, Buffer.from("{}"), { mask: false });
    await waitCloseCode(c.ws, 1002, "unmasked client frame");
    c.sock.destroy();
  }
  // oversized message -> 1009 (header only: 1 MiB + 1)
  {
    const c = await rawConnect(port);
    const head = Buffer.alloc(14);
    head[0] = 0x81;
    head[1] = 0x80 | 127;
    head.writeBigUInt64BE(1048577n, 2);
    head[10] = 0x11;
    head[11] = 0x22;
    head[12] = 0x33;
    head[13] = 0x44;
    c.sock.write(head);
    await waitCloseCode(c.ws, 1009, "oversized message");
    c.sock.destroy();
  }
  // invalid UTF-8 -> 1007
  {
    const c = await rawConnect(port);
    c.ws.send(OP_TEXT, Buffer.from([0xff, 0xfe, 0xfd]));
    await waitCloseCode(c.ws, 1007, "invalid UTF-8");
    c.sock.destroy();
  }
  // control frame > 125 -> 1002
  {
    const c = await rawConnect(port);
    c.ws.send(OP_PING, Buffer.alloc(126, 0x61));
    await waitCloseCode(c.ws, 1002, "control frame > 125");
    c.sock.destroy();
  }
  // fragmented control frame -> 1002
  {
    const c = await rawConnect(port);
    c.ws.send(OP_PING, Buffer.from("x"), { fin: false });
    await waitCloseCode(c.ws, 1002, "fragmented control frame");
    c.sock.destroy();
  }
  // RSV bit set -> 1002
  {
    const c = await rawConnect(port);
    c.ws.send(OP_TEXT, Buffer.from("{}"), { rsv: 4 });
    await waitCloseCode(c.ws, 1002, "RSV bit set");
    c.sock.destroy();
  }
  // fragmented message reassembly: split JSON ping across text + continuation
  {
    const c = await rawConnect(port);
    const json = Buffer.from('{"type":"ping"}');
    c.ws.send(OP_TEXT, json.subarray(0, 7), { fin: false });
    c.ws.send(0, json.subarray(7), { fin: true });
    let frame = await c.ws.nextFrame();
    while (frame.opcode === OP_TEXT && !frame.payload.toString().includes('"pong"')) frame = await c.ws.nextFrame();
    check(frame.opcode === OP_TEXT && frame.payload.toString().includes('"pong"'), "fragmented message reassembled");
    c.ws.send(OP_CLOSE, Buffer.from([0x03, 0xe8]));
    c.sock.destroy();
  }
  // invalid handshake version rejected with 400
  {
    const sock = net.connect({ host: "127.0.0.1", port });
    let raw = "";
    await new Promise((resolve) => {
      sock.on("connect", () => {
        sock.write(
          "GET /ws HTTP/1.1\r\nHost: 127.0.0.1\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Key: dGhlIHNhbXBsZSBub25jZQ==\r\nSec-WebSocket-Version: 8\r\n\r\n",
        );
      });
      sock.on("data", (d) => {
        raw += d.toString();
        if (raw.includes("\r\n\r\n")) resolve();
      });
    });
    check(raw.startsWith("HTTP/1.1 400") && raw.includes("only 13 is supported"), "bad version is rejected with 400 and a clear reason");
    sock.destroy();
  }
  // idle timeout: a client that sends nothing gets closed (server pings, then 1001)
  {
    const c = await rawConnect(port);
    const start = Date.now();
    let close = null;
    const pings = [];
    while (Date.now() - start < 9000) {
      const frame = await c.ws.nextFrame(8800 - (Date.now() - start));
      if (frame.opcode === OP_PING) pings.push(frame);
      if (frame.opcode === OP_CLOSE) {
        close = frame;
        break;
      }
    }
    check(pings.length >= 1, "server sends keep-alive pings");
    check(close !== null && closeCodeOf(close) === 1001, "idle client is closed with 1001");
    c.sock.destroy();
  }

  // ---- origin checking ----
  {
    const refused = await rawConnect(port, "/ws", "Origin: https://evil.example\r\n");
    check(refused.head.startsWith("HTTP/1.1 403"), "mismatched Origin is refused with 403 before 101");
    check(!refused.head.includes("101 Switching Protocols"), "refused Origin gets no 101");
    refused.sock.destroy();
    await waitFor(() => server.getStdout().includes("ws upgrade refused /ws (origin not allowed"), "server logs the refused Origin");
    check(true, "server logs the refused Origin");
    const sameHost = await rawConnect(port, "/ws", "Origin: http://127.0.0.1:3000\r\n");
    check(sameHost.head.startsWith("HTTP/1.1 101"), "same-host Origin is allowed");
    sameHost.ws.send(OP_CLOSE, Buffer.from([0x03, 0xe8]));
    sameHost.sock.destroy();
    const absent = await rawConnect(port, "/ws");
    check(absent.head.startsWith("HTTP/1.1 101"), "absent Origin is allowed");
    absent.ws.send(OP_CLOSE, Buffer.from([0x03, 0xe8]));
    absent.sock.destroy();
    const nullOrigin = await rawConnect(port, "/ws", "Origin: null\r\n");
    check(nullOrigin.head.startsWith("HTTP/1.1 403"), "opaque Origin null is refused");
    nullOrigin.sock.destroy();
  }

  // ---- slow client: outbound queue + writable flush + 1008 ----
  {
    const loadExe = await buildProbe(dir, "ws_load_server", LOAD_SERVER);
    const loadPort = await freePort();
    const loadServer = await startExe(loadExe, [String(loadPort)], "http server listening on 127.0.0.1:" + loadPort);
    servers.push(loadServer);
    const healthyA = await rawConnect(loadPort);
    const healthyB = await rawConnect(loadPort);
    const slow = await rawConnect(loadPort);
    check(healthyA.head.startsWith("HTTP/1.1 101"), "load server upgrade 101");
    slow.sock.pause();
    const allowed = await rawConnect(loadPort, "/ws", "Origin: https://allowed.example\r\n");
    check(allowed.head.startsWith("HTTP/1.1 101"), "allowlisted Origin is allowed");
    allowed.ws.send(OP_CLOSE, Buffer.from([0x03, 0xe8]));
    allowed.sock.destroy();

    // One background reader per healthy client records the arrival time of each text frame.
    const arrivalsA = [];
    const arrivalsB = [];
    const sizesA = [];
    const sizesB = [];
    let reading = true;
    const readLoop = async (client, arrivals, sizes) => {
      while (reading) {
        let frame;
        try {
          frame = await client.ws.nextFrame(4000);
        } catch {
          return;
        }
        if (frame.opcode === OP_TEXT) {
          arrivals.push(Date.now());
          sizes.push(frame.payload.length);
        }
        if (frame.opcode === OP_CLOSE) return;
      }
    };
    readLoop(healthyA, arrivalsA, sizesA);
    readLoop(healthyB, arrivalsB, sizesB);
    const payload = "x".repeat(128 * 1024);
    const sentA = [];
    const sentB = [];
    let fill = 0;
    // Fill the stalled client's kernel buffer and outbox until the queue cap drops it.
    while (fill < 80) {
      fill++;
      healthyA.ws.send(OP_TEXT, payload);
      sentA.push(Date.now());
      sentB.push(Date.now());
      await waitFor(() => sizesA.length >= fill && sizesB.length >= fill, `healthy receive fill ${fill}`, 4000);
      if (loadServer.getStdout().includes("slow client id=3 dropped (send queue cap, close 1008)")) break;
    }
    check(
      loadServer.getStdout().includes("slow client id=3 dropped (send queue cap, close 1008)"),
      "slow client is dropped with close 1008 when the configurable queue cap is exceeded",
    );
    // Give the close frame a chance to go out while the slow socket is still paused, then
    // send one measured broadcast to all peers while the slow client is closing.
    await new Promise((resolve) => setTimeout(resolve, 20));
    const beforeA = sizesA.length;
    const beforeB = sizesB.length;
    const probeSent = Date.now();
    healthyA.ws.send(OP_TEXT, payload);
    await waitFor(() => sizesA.length > beforeA && sizesB.length > beforeB, "both healthy clients receive the probe broadcast", 2000);
    const healthyAMs = arrivalsA[beforeA] - probeSent;
    const healthyBMs = arrivalsB[beforeB] - probeSent;
    check(healthyAMs < 100 && healthyBMs < 100, `healthy clients receive the broadcast in ${healthyAMs} ms and ${healthyBMs} ms while the slow client is dropped`);
    check(sizesA[beforeA] === payload.length && sizesB[beforeB] === payload.length, "the measured broadcast is complete on both healthy clients");
    reading = false;

    slow.sock.resume();
    let slowClose = 0;
    const slowStart = Date.now();
    while (Date.now() - slowStart < 3000) {
      let frame;
      try {
        frame = await slow.ws.nextFrame(1500);
      } catch {
        break;
      }
      if (frame.opcode === OP_CLOSE) {
        slowClose = closeCodeOf(frame);
        break;
      }
    }
    check(slowClose === 1008, `slow client receives close 1008 when its queue overflows (got ${slowClose})`);
    slow.sock.destroy();
    healthyA.sock.destroy();
    healthyB.sock.destroy();
    const slowStats = { payloadBytes: payload.length, fillMessages: fill, healthyAMs, healthyBMs, slowClose };
    console.log("slow-client test: " + JSON.stringify(slowStats));
    await stopServer(loadServer);
  }

  // ---- bad accept client check ----
  const probe = await buildProbe(dir, "ws_client_probe", CLIENT_PROBE);
  {
    const badPort = await freePort();
    const badServer = net.createServer((sock) => {
      sock.once("data", () => {
        sock.write(
          "HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: AAAAAAAAAAAAAAAAAAAAAAAAAAA=\r\n\r\n",
        );
      });
    });
    await new Promise((resolve) => badServer.listen(badPort, "127.0.0.1", resolve));
    const run = await runProcess(probe, [`ws://127.0.0.1:${badPort}/ws`], 5000);
    check(
      run.stdout.includes("ERR:") && /accept/i.test(run.stdout),
      "ws::connect rejects a bad Sec-WebSocket-Accept: " + JSON.stringify(run),
    );
    badServer.close();
  }

  // ---- wss with a generated certificate ----
  const certDir = path.join(dir, "certs");
  const gen = spawnSync(process.execPath, [cli, "cert", "self-signed", "--out", certDir, "--host", "localhost"], {
    cwd: root,
    encoding: "utf8",
  });
  check(gen.status === 0, "generated self-signed certificate: " + gen.stderr);
  const certPath = path.join(certDir, "cert.pem");
  const keyPath = path.join(certDir, "key.pem");
  check(existsSync(certPath) && existsSync(keyPath), "cert.pem and key.pem exist");

  const tlsPort = await freePort();
  const tlsServer = await startChat(
    ["--port", String(tlsPort), "--cert", certPath, "--key", keyPath, "--data", path.join(dir, "data-tls")],
    "https server listening on 0.0.0.0:" + tlsPort,
  );
  servers.push(tlsServer);
  const trusted = spawnSync(probe, [`wss://localhost:${tlsPort}/ws`, certPath], { encoding: "utf8", timeout: 10000 });
  check(trusted.status === 0 && trusted.stdout.includes("OK:pong:"), "wss connect with the generated cert succeeds: " + trusted.stdout + trusted.stderr);
  const untrusted = spawnSync(probe, [`wss://localhost:${tlsPort}/ws`], { encoding: "utf8", timeout: 10000 });
  check(untrusted.stdout.includes("ERR:"), "wss connect without trust fails closed");
  await waitFor(
    () => tlsServer.getStdout().includes("101 Switching Protocols /ws") && tlsServer.getStdout().includes("tls=yes"),
    "wss upgrade logs 101 with tls=yes",
  );
  check(true, "wss upgrade logs 101 with tls=yes");
  const tlsHz = await httpsGet(tlsPort, "/healthz", certPath);
  const tlsHzJson = JSON.parse(tlsHz.body);
  check(tlsHz.status === 200 && tlsHzJson.status === "ok", "HTTPS /healthz returns JSON status ok");
  check(typeof tlsHzJson.connections === "number" && tlsHzJson.persisted === true, "HTTPS /healthz reports connections and persistence");

  if (checks !== EXPECTED_SUITE_CHECKS["ws"]) { console.error(`ws: check count ${checks} does not match scripts/doc_counts.mjs=${EXPECTED_SUITE_CHECKS["ws"]}`); process.exit(1); }
  console.log(`websocket tests passed: ${checks} checks`);
} finally {
  for (const server of servers) await stopServer(server);
  rmSync(dir, { recursive: true, force: true });
}
process.exit(0);
