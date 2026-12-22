#!/usr/bin/env node
// Accounts, sessions, cookies and forms tests (v0.46).
//   1. std/auth probe: PBKDF2 vectors, wrong password, tampered record, unknown
//      formats, rehash flag, timing sanity, session expiry/sliding/token
//      guessing, per-IP and per-username lockout and expiry.
//   2. Wasm E0401 for password hashing.
//   3. Real chat server HTTP + WebSocket flow: signup/login/logout, session
//      cookie, guest read-only, account posting, room membership, malformed
//      form 400 + log, lockout, restart with accounts/sessions/history, and
//      rehash-on-login with a seeded low-iteration password record.
// Run from the repository root: npm --prefix compiler run test:auth

import { spawn, spawnSync } from "node:child_process";
import { createHash, pbkdf2Sync, randomBytes } from "node:crypto";
import net from "node:net";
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

function killHard(server) {
  return new Promise((resolve) => {
    const child = server.child;
    if (child.exitCode !== null || child.signalCode !== null) return resolve();
    child.once("exit", () => resolve());
    child.kill("SIGKILL");
  });
}

async function postForm(base, urlPath, body, ip = "198.51.100.10", cookie = "") {
  return fetch(base + urlPath, {
    method: "POST",
    redirect: "manual",
    headers: {
      "content-type": "application/x-www-form-urlencoded",
      "x-forwarded-for": ip,
      ...(cookie ? { cookie } : {}),
    },
    body,
  });
}

function sessionCookieOf(res) {
  const list = res.headers.getSetCookie();
  assert.ok(list.length > 0, "response sets a cookie");
  return { header: list[0], pair: list[0].split(";")[0] };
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
      const ws = { sock, head, got: [], client };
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

async function joinRoom(ws, room, name) {
  const start = ws.got.length;
  sendJson(ws, { type: "join", room });
  await waitFor(
    () => ws.got.slice(start).find((m) => m.type === "names" && m.room === room && (m.names ?? []).includes(name)),
    `names with ${name}`,
  );
  return ws.got.slice(start).find((m) => m.type === "history");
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

// ---- std/auth probe source ----
const AUTH_PROBE = `import std::auth as auth
import std::crypto as c
import std::time as t

fn fb(b: Bool) -> String {
    if b {
        return "true"
    }
    return "false"
}

fn line(k: String, v: String) {
    print(k + "=" + v)
}

fn unwrap_ok(r: Result<String, String>) -> String {
    return match r { Result::Ok(v) => v, Result::Err(e) => "ERR:" + e }
}

fn verr(r: Result<auth::VerifyResult, String>) -> String {
    return match r { Result::Ok(_) => "OK", Result::Err(e) => e }
}

fn vok(r: Result<auth::VerifyResult, String>) -> String {
    return match r {
        Result::Ok(v) => fb(v.ok),
        Result::Err(_) => "ERR",
    }
}

fn vrehash(r: Result<auth::VerifyResult, String>) -> String {
    return match r {
        Result::Ok(v) => fb(v.needs_rehash),
        Result::Err(_) => "ERR",
    }
}

fn check_lookup(store: auth::SessionStore, token: String, at: Int) -> String {
    let name = auth::lookup_session(store, token, at)
    if len(name) == 0 {
        return "none"
    }
    return name
}

fn main() {
    let salt = c::bytes_from_string("salt")
    let pw = c::bytes_from_string("password")
    let one = c::pbkdf2_hmac_sha256_native(pw, salt, 1, 32)
    line("native_vec1", match one { Result::Ok(v) => c::hex_encode(v), Result::Err(e) => e })
    let two = c::pbkdf2_hmac_sha256_native(pw, salt, 2, 32)
    line("native_vec2", match two { Result::Ok(v) => c::hex_encode(v), Result::Err(e) => e })
    let long = c::pbkdf2_hmac_sha256_native(
        c::bytes_from_string("passwordPASSWORDpassword"),
        c::bytes_from_string("saltSALTsaltSALTsaltSALTsaltSALTsalt"),
        4096,
        40,
    )
    line("native_vec4096", match long { Result::Ok(v) => c::hex_encode(v), Result::Err(e) => e })
    let bad_native = c::pbkdf2_hmac_sha256_native(pw, salt, 0, 32)
    line("native_bad_iterations", match bad_native { Result::Ok(_) => "ok", Result::Err(e) => e })

    let start = t::now_ms
    let stored_res = auth::hash_password("correct horse")
    let hash_ms = t::now_ms - start
    let stored = unwrap_ok(stored_res)
    line("hash_default_ms", from_int(hash_ms))
    line("stored_prefix", slice(stored, 0, 14))
    line("stored_parts", from_int(len(split(stored, "$"))))
    line("stored_iterations", split(stored, "$")[1])
    line("stored_salt_len", from_int(len(split(stored, "$")[2])))
    line("stored_hash_len", from_int(len(split(stored, "$")[3])))
    line("stored_nonascii", fb(len(stored) > 100))

    let good = auth::verify_password("correct horse", stored)
    line("verify_good", vok(good))
    line("verify_good_rehash", vrehash(good))
    let wrong = auth::verify_password("wrong horse", stored)
    line("verify_wrong", vok(wrong))
    let last = slice(stored, len(stored) - 1, len(stored))
    var replacement = "0"
    if last == "0" {
        replacement = "1"
    }
    let tampered = slice(stored, 0, len(stored) - 1) + replacement
    let tampered_check = auth::verify_password("correct horse", tampered)
    line("verify_tampered_hash", match tampered_check { Result::Ok(v) => fb(v.ok), Result::Err(e) => "ERR" })
    let changed_iter = replace(stored, "$210000$", "$210001$")
    let changed_check = auth::verify_password("correct horse", changed_iter)
    line("verify_changed_iter", match changed_check { Result::Ok(v) => fb(v.ok), Result::Err(e) => "ERR" })
    let unknown_alg = auth::verify_password("x", replace(stored, "pbkdf2-sha256", "bcrypt"))
    line("unknown_algorithm", match unknown_alg { Result::Ok(_) => "OK", Result::Err(e) => e })
    let unknown_fields = auth::verify_password("x", "pbkdf2-sha256$210000$abcd")
    line("unknown_fields", match unknown_fields { Result::Ok(_) => "OK", Result::Err(e) => e })
    let bad_iter = auth::verify_password("x", replace(stored, "$210000$", "$0$"))
    line("bad_iterations", match bad_iter { Result::Ok(_) => "OK", Result::Err(e) => e })
    let bad_salt = auth::verify_password("x", replace(stored, split(stored, "$")[2], "zz"))
    line("bad_salt", match bad_salt { Result::Ok(_) => "OK", Result::Err(e) => e })

    let low = unwrap_ok(auth::hash_password_with("pw", 1000))
    let low_check = auth::verify_password("pw", low)
    line("low_iterations_ok", vok(low_check))
    line("low_iterations_rehash", vrehash(low_check))
    let low_wrong = auth::verify_password("no", low)
    line("low_wrong_rehash", vrehash(low_wrong))

    // Timing sanity: a short and a long wrong password do the same PBKDF2 work.
    let timing_stored = unwrap_ok(auth::hash_password_with("timing-password", 50000))
    var long_pw = ""
    var li = 0
    while li < 200 {
        long_pw = long_pw + "z"
        li = li + 1
    }
    var short_min = 999999
    var long_min = 999999
    var trial = 0
    while trial < 3 {
        let s1 = t::now_ms
        let r1 = auth::verify_password("x", timing_stored)
        let ms1 = t::now_ms - s1
        if ms1 < short_min {
            short_min = ms1
        }
        let s2 = t::now_ms
        let r2 = auth::verify_password(long_pw, timing_stored)
        let ms2 = t::now_ms - s2
        if ms2 < long_min {
            long_min = ms2
        }
        trial = trial + 1
    }
    line("timing_short_ms", from_int(short_min))
    line("timing_long_ms", from_int(long_min))

    // Sessions
    let store = auth::default_session_store()
    let t0 = 1000000
    let token = unwrap_ok(auth::create_session(store, "alice", t0))
    line("token_len", from_int(len(token)))
    line("token_chars_ok", fb(len(token) == 43 && token != auth::session_id(token)))
    line("session_id_len", from_int(len(auth::session_id(token))))
    line("lookup_valid", check_lookup(store, token, t0 + 1000))
    line("lookup_unknown", check_lookup(store, "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA", t0 + 1000))
    var guesses = 0
    var blocked = 0
    var gi = 0
    while gi < 200 {
        let guess = slice(token, 0, 38) + "00000"
        let found = auth::lookup_session(store, guess, t0 + 1000)
        guesses = guesses + 1
        if len(found) == 0 {
            blocked = blocked + 1
        }
        gi = gi + 1
    }
    line("guesses", from_int(guesses) + ":" + from_int(blocked))
    line("sessions_after_guessing", from_int(len(store.entries)))

    let hour = 3600000
    let day = 86400000
    let token2 = unwrap_ok(auth::create_session(store, "bob", t0))
    line("sliding_at_20h", check_lookup(store, token2, t0 + 20 * hour))
    line("sliding_at_43h", check_lookup(store, token2, t0 + 43 * hour))
    line("idle_expired_at_67h", check_lookup(store, token2, t0 + 67 * hour))
    let token3 = unwrap_ok(auth::create_session(store, "carol", t0))
    var ak = 1
    while ak <= 8 {
        let at = t0 + ak * 20 * hour
        if ak == 8 {
            line("absolute_active_at_160h", check_lookup(store, token3, at))
        } else {
            let ignored = check_lookup(store, token3, at)
        }
        ak = ak + 1
    }
    line("absolute_expired_at_7d", check_lookup(store, token3, t0 + 7 * day))

    // Rate limit: 5 failures lock IP and username for 15 minutes.
    let lim = auth::default_rate_limiter()
    let now = 5000000
    var fi = 1
    while fi <= 5 {
        let d = auth::rate_failure(lim, "203.0.113.5", "alice", now)
        line(
            "fail_" + from_int(fi),
            fb(d.allowed) + ":" + fb(d.locked) + ":" + from_int(d.retry_after_ms) + ":" + from_int(d.failures_left),
        )
        fi = fi + 1
    }
    let before = auth::rate_check(lim, "203.0.113.5", "alice", now + 899999)
    line("check_before_expiry", fb(before.allowed) + ":" + from_int(before.retry_after_ms))
    let after = auth::rate_check(lim, "203.0.113.5", "alice", now + 900000)
    line("check_at_expiry", fb(after.allowed))
    let after_fail = auth::rate_failure(lim, "203.0.113.5", "alice", now + 900000)
    line("fresh_after_expiry", fb(after_fail.allowed) + ":" + from_int(after_fail.failures_left))

    let lim_ip = auth::default_rate_limiter()
    var ui = 1
    while ui <= 5 {
        let d = auth::rate_failure(lim_ip, "198.51.100.7", "user" + from_int(ui), now)
        ui = ui + 1
    }
    line("ip_lock_other_user", fb(auth::rate_check(lim_ip, "198.51.100.7", "someoneelse", now).allowed))
    line("ip_lock_other_ip", fb(auth::rate_check(lim_ip, "198.51.100.8", "user1", now).allowed))

    let lim_user = auth::default_rate_limiter()
    var ii = 1
    while ii <= 5 {
        let d = auth::rate_failure(lim_user, "198.51.100." + from_int(ii), "bob", now)
        ii = ii + 1
    }
    line("user_lock_other_ip", fb(auth::rate_check(lim_user, "198.51.100.99", "bob", now).allowed))
    line("user_lock_other_name", fb(auth::rate_check(lim_user, "198.51.100.100", "carol", now).allowed))

    let lim_reset = auth::default_rate_limiter()
    let d1 = auth::rate_failure(lim_reset, "198.51.100.9", "alice", now)
    let d2 = auth::rate_failure(lim_reset, "198.51.100.9", "alice", now)
    let d3 = auth::rate_failure(lim_reset, "198.51.100.9", "alice", now)
    auth::rate_success(lim_reset, "198.51.100.9", "alice")
    let d4 = auth::rate_failure(lim_reset, "198.51.100.10", "alice", now)
    line("username_reset_left", from_int(d4.failures_left))

    let lim_ip_keep = auth::default_rate_limiter()
    let k1 = auth::rate_failure(lim_ip_keep, "198.51.100.11", "alice", now)
    let k2 = auth::rate_failure(lim_ip_keep, "198.51.100.11", "alice", now)
    let k3 = auth::rate_failure(lim_ip_keep, "198.51.100.11", "alice", now)
    auth::rate_success(lim_ip_keep, "198.51.100.11", "alice")
    let k4 = auth::rate_failure(lim_ip_keep, "198.51.100.11", "alice", now)
    let k5 = auth::rate_failure(lim_ip_keep, "198.51.100.11", "alice", now)
    line("ip_kept_after_success", fb(k5.allowed) + ":" + fb(k5.locked) + ":" + from_int(k5.retry_after_ms))
}
`;

function parseProbe(stdout) {
  const out = {};
  for (const line of stdout.split("\n")) {
    const eq = line.indexOf("=");
    if (eq > 0) out[line.slice(0, eq)] = line.slice(eq + 1);
  }
  return out;
}

const dir = mkdtempSync(path.join(tmpdir(), "velith-auth-"));
const servers = [];
try {
  // ---- 1. std/auth probe ----
  const probeVel = path.join(dir, "auth_probe.vel");
  const probeExe = path.join(dir, "auth_probe");
  writeFileSync(probeVel, AUTH_PROBE, "utf8");
  const probeBuild = spawnSync(process.execPath, [cli, "build", probeVel, "-o", probeExe], { cwd: root, encoding: "utf8" });
  check(probeBuild.status === 0 && existsSync(probeExe), "std/auth probe compiles: " + (probeBuild.stderr || ""));
  const probeRun = spawnSync(probeExe, [], { cwd: root, encoding: "utf8", timeout: 60000 });
  check(probeRun.status === 0, "std/auth probe runs: " + (probeRun.stderr || probeRun.stdout));
  const p = parseProbe(probeRun.stdout);
  check(p.native_vec1 === "120fb6cffcf8b32c43e7225256c4f837a86548c92ccc35480805987cb70be17b", "native PBKDF2 vector 1");
  check(p.native_vec2 === "ae4d0c95af6b46d32d0adff928f06dd02a303f8ef3c251dfd6e2d85a95474c43", "native PBKDF2 vector 2");
  check(p.native_vec4096 === "348c89dbcbd32b2f32d814b8116e84cf2b17347ebc1800181c4e2a1fb8dd53e1c635518c7dac47e9", "native PBKDF2 4096 vector");
  check(/iterations must be at least 1/.test(p.native_bad_iterations), "native PBKDF2 rejects 0 iterations");
  check(p.stored_prefix === "pbkdf2-sha256$" && p.stored_parts === "4" && p.stored_iterations === "210000", "stored format names algorithm and iterations");
  check(p.stored_salt_len === "32" && p.stored_hash_len === "64", "stored record has 16-byte salt and 32-byte hash in hex");
  check(p.verify_good === "true" && p.verify_good_rehash === "false", "correct password verifies, no rehash at default iterations");
  check(p.verify_wrong === "false", "wrong password does not verify");
  check(p.verify_tampered_hash === "false", "tampered hash does not verify");
  check(p.verify_changed_iter === "false", "changed iteration count does not verify");
  check(/unknown password algorithm/.test(p.unknown_algorithm), "unknown algorithm is rejected with a clear reason");
  check(/unknown password format/.test(p.unknown_fields), "unknown record shape is rejected");
  check(/out of range/.test(p.bad_iterations), "zero iterations in a record are rejected");
  check(/salt|hex/.test(p.bad_salt), "bad salt hex is rejected");
  check(p.low_iterations_ok === "true" && p.low_iterations_rehash === "true", "low iteration record verifies and asks for rehash");
  check(p.low_wrong_rehash === "false", "wrong password never asks for rehash");
  const timingShort = Number(p.timing_short_ms);
  const timingLong = Number(p.timing_long_ms);
  check(timingShort > 0 && timingLong > 0 && timingLong <= timingShort * 2 + 25, `verify timing does not leak password length (short ${timingShort} ms, long ${timingLong} ms)`);
  check(p.token_len === "43" && p.token_chars_ok === "true" && p.session_id_len === "64", "session token is 43 base64url chars; only its SHA-256 is the id");
  check(p.lookup_valid === "alice" && p.lookup_unknown === "none", "session token lookup works and unknown tokens fail");
  check(p.guesses === "200:200" && p.sessions_after_guessing === "1", "200 guessed tokens are all rejected");
  check(p.sliding_at_20h === "bob" && p.sliding_at_43h === "bob", "sliding idle lifetime keeps an active session alive");
  check(p.idle_expired_at_67h === "none", "sliding idle lifetime expires after 24 h idle");
  check(p.absolute_active_at_160h === "carol" && p.absolute_expired_at_7d === "none", "absolute lifetime expires at 7 days despite recent activity");
  check(p.fail_1 === "true:false:0:4" && p.fail_4 === "true:false:0:1", "first four failures are allowed with decreasing attempts");
  check(p.fail_5 === "false:true:900000:0", "fifth failure locks for 900000 ms (15 min)");
  check(p.check_before_expiry === "false:1" && p.check_at_expiry === "true", "lockout is still active 1 ms before 15 min and clear at 15 min");
  check(p.fresh_after_expiry === "true:4", "after lockout expiry the next failure starts a fresh count");
  check(p.ip_lock_other_user === "false" && p.ip_lock_other_ip === "true", "per-IP lockout covers other usernames but not other IPs");
  check(p.user_lock_other_ip === "false" && p.user_lock_other_name === "true", "per-username lockout covers other IPs but not other usernames");
  check(p.username_reset_left === "4", "successful login clears the username failure counter");
  check(p.ip_kept_after_success === "false:true:900000" && p.ip_lock_other_user === "false", "IP counter is kept after a successful login and locks at the fifth failure");
  console.log(
    `auth probe: hash default ${p.hash_default_ms} ms; timing short ${timingShort} ms / long ${timingLong} ms; token ${p.token_len} chars; guesses ${p.guesses}; lockout ${p.fail_5}`,
  );

  // ---- 2. Wasm E0401 ----
  const wasmVel = path.join(dir, "auth_wasm.vel");
  const wasmOut = path.join(dir, "auth_wasm.wasm");
  writeFileSync(
    wasmVel,
    'import std::auth as auth\nfn main() {\n    let h = auth::hash_password("pw")\n    print(match h { Result::Ok(v) => v, Result::Err(e) => e })\n}\n',
    "utf8",
  );
  const wasmBuild = spawnSync(process.execPath, [cli, "build", "--target", "wasm", wasmVel, "-o", wasmOut], { cwd: root, encoding: "utf8" });
  const wasmText = (wasmBuild.stderr || "") + (wasmBuild.stdout || "");
  check(wasmBuild.status !== 0 && /E0401/.test(wasmText), "Wasm build of password hashing fails with E0401");
  check(/crypto::random_bytes/.test(wasmText) && /works only in native builds/.test(wasmText), "Wasm E0401 names random_bytes and says it is native only");
  check(/std\/auth password hashing needs OS randomness/.test(wasmText), "Wasm E0401 says why password hashing needs native builds");

  // ---- 3. Real chat server HTTP + WebSocket flow ----
  const exe = path.join(dir, "chat-server");
  const build = spawnSync(process.execPath, [cli, "build", "examples/chat-server/main.vel", "-o", exe], { cwd: root, encoding: "utf8" });
  check(build.status === 0 && existsSync(exe), "chat server compiles: " + (build.stderr || ""));
  const dataDir = path.join(dir, "chat-data");
  const port = await freePort();
  const first = await startChat(exe, ["--port", String(port), "--data", dataDir], port);
  servers.push(first);
  const base = `http://127.0.0.1:${port}`;
  const clientIp = "198.51.100.10";

  const guestPage = await fetch(base + "/").then((r) => r.text());
  check(guestPage.includes("Reading as guest (read only)") && guestPage.includes('href="/login"') && guestPage.includes('href="/signup"'), "guest page shows read-only state, login and signup links");
  check(!guestPage.includes('id="name"'), "chat UI has no anonymous name input");
  check(guestPage.includes("Signed in as") === false, "guest page has no signed-in bar");
  const signupPage = await fetch(base + "/signup");
  const signupHtml = await signupPage.text();
  check(signupPage.status === 200 && (signupPage.headers.get("content-type") || "").includes("text/html"), "GET /signup serves HTML");
  check(signupHtml.includes('action="/signup"') && signupHtml.includes("chat-state.json") && signupHtml.includes("users.json"), "signup page mentions forms and storage files");
  const loginPage = await fetch(base + "/login");
  check(loginPage.status === 200 && (await loginPage.text()).includes('action="/login"'), "GET /login serves the login form");

  const malformed = await postForm(base, "/signup", "username=a%ZZ&password=long-enough-1", clientIp);
  const malformedText = await malformed.text();
  check(malformed.status === 400 && malformedText.includes("bad percent escape"), "malformed form gets 400 with a clear reason");
  await waitFor(() => first.getStdout().includes("chat: malformed form on signup: form: bad percent escape"), "malformed form logs the reason");
  check(true, "malformed form reason is logged");

  const dupField = await postForm(base, "/signup", "username=alice&username=bob&password=long-enough-1", clientIp);
  check(dupField.status === 400 && (await dupField.text()).includes("exactly one username"), "repeated username field is rejected with 400");
  const badName = await postForm(base, "/signup", "username=AB&password=long-enough-1", clientIp);
  check(badName.status === 400 && (await badName.text()).includes("lowercase a-z"), "invalid username is rejected with 400");
  const shortPw = await postForm(base, "/signup", "username=shortpw&password=123", clientIp);
  check(shortPw.status === 400 && (await shortPw.text()).includes("8 to 128"), "short password is rejected with 400");

  const signupAlice = await postForm(base, "/signup", "username=alice&password=correct-horse-1", clientIp);
  check(signupAlice.status === 303 && signupAlice.headers.get("location") === "/", "signup redirects 303 to /");
  const aliceCookie = sessionCookieOf(signupAlice);
  check(/^velith_session=[A-Za-z0-9_-]{43}; Path=\/; Max-Age=604800; HttpOnly; SameSite=Lax$/.test(aliceCookie.header), "signup Set-Cookie has token, Path, Max-Age, HttpOnly, SameSite=Lax and no Secure on plain HTTP");
  const aliceToken = aliceCookie.pair.slice("velith_session=".length);
  check(!JSON.stringify(await fetch(base + "/").then((r) => r.text())).includes(aliceToken), "raw token is not exposed on the guest page");
  await waitFor(() => first.getStdout().includes("chat: signup created account alice"), "signup logs account creation (no password)");
  const usersAfterSignup = JSON.parse(readFileSync(path.join(dataDir, "users.json"), "utf8"));
  check(usersAfterSignup.users.length === 1 && usersAfterSignup.users[0].username === "alice", "users.json stores alice");
  check(usersAfterSignup.users[0].hash.startsWith("pbkdf2-sha256$210000$"), "users.json hash names algorithm and iterations");
  check(!JSON.stringify(usersAfterSignup).includes("correct-horse-1"), "users.json has no plaintext password");
  const aliceSessionId = createHash("sha256").update(aliceToken).digest("hex");
  check(usersAfterSignup.sessions.some((s) => s.id === aliceSessionId), "users.json stores SHA-256 of session token");
  check(!JSON.stringify(usersAfterSignup).includes(aliceToken), "users.json does not store the raw session token");
  check(!existsSync(path.join(dataDir, "users.json.tmp")), "no users.json.tmp left after atomic write");

  const dupAlice = await postForm(base, "/signup", "username=alice&password=another-pass-1", clientIp);
  check(dupAlice.status === 409 && (await dupAlice.text()).includes("Username already taken"), "duplicate signup returns 409");

  const signedInPage = await fetch(base + "/", { headers: { cookie: aliceCookie.pair } }).then((r) => r.text());
  check(signedInPage.includes("Signed in as <b>alice</b>") && signedInPage.includes("Log out"), "session cookie is read server-side and renders signed-in bar");
  const loggedInLogin = await fetch(base + "/login", { redirect: "manual", headers: { cookie: aliceCookie.pair } });
  check(loggedInLogin.status === 303 && loggedInLogin.headers.get("location") === "/", "GET /login redirects when already signed in");

  const wrongLogin = await postForm(base, "/login", "username=alice&password=wrong-password", clientIp);
  check(wrongLogin.status === 401 && (await wrongLogin.text()).includes("Wrong username or password."), "wrong password returns 401 with generic message");
  const loginAlice = await postForm(base, "/login", "username=alice&password=correct-horse-1", clientIp);
  check(loginAlice.status === 303 && loginAlice.headers.get("location") === "/", "correct password login redirects 303");
  const aliceLoginCookie = sessionCookieOf(loginAlice);
  check(/^velith_session=[A-Za-z0-9_-]{43}; Path=\/; Max-Age=604800; HttpOnly; SameSite=Lax$/.test(aliceLoginCookie.header), "login Set-Cookie has session attributes");
  check(aliceLoginCookie.pair !== aliceCookie.pair, "each login creates a fresh session token");
  const aliceCookieAfterLogin = aliceLoginCookie;
  const proxyLogin = await fetch(base + "/login", {
    method: "POST",
    redirect: "manual",
    headers: {
      "content-type": "application/x-www-form-urlencoded",
      "x-forwarded-for": clientIp,
      "x-forwarded-proto": "https",
    },
    body: "username=alice&password=correct-horse-1",
  });
  const proxyCookie = sessionCookieOf(proxyLogin);
  check(proxyLogin.status === 303 && /; Secure; SameSite=Lax$/.test(proxyCookie.header), "trusted loopback proxy with X-Forwarded-Proto https gets a Secure session cookie");

  // WebSocket: guest can read but cannot post.
  const guestWs = await openWs(port);
  const guestStart = guestWs.got.length;
  await joinRoom(guestWs, "lobby", "guest");
  const guestMsgs = guestWs.got.slice(guestStart);
  check(guestMsgs.some((m) => m.type === "account" && m.username === "" && m.authenticated === false), "guest WebSocket handshake gets unauthenticated account frame");
  const guestHist = guestMsgs.find((m) => m.type === "history");
  check(guestHist && guestHist.room === "lobby" && Array.isArray(guestHist.messages), "guest can read room history");
  sendJson(guestWs, { type: "message", text: "guest should fail" });
  await waitFor(() => guestWs.got.find((m) => m.type === "error" && m.message === "log in to post"), "guest post refused");
  check(true, "guest post is refused with log in to post");
  const healthAfterGuest = await fetch(base + "/healthz").then((r) => r.json());
  check(healthAfterGuest.accounts === 1 && healthAfterGuest.sessions >= 2, "/healthz reports accounts and sessions");
  await closeWs(guestWs);

  // Alice WebSocket with the session cookie in the handshake.
  const aliceWs = await openWs(port, aliceCookieAfterLogin.pair);
  const aliceStart = aliceWs.got.length;
  await joinRoom(aliceWs, "members", "alice");
  const aliceJoin = aliceWs.got.slice(aliceStart);
  check(aliceJoin.some((m) => m.type === "account" && m.username === "alice" && m.authenticated === true), "WebSocket handshake cookie authenticates alice");
  check(aliceJoin.some((m) => m.type === "system" && m.text.includes("alice joined #members")), "join notice uses account name");
  aliceWs.got.length = 0;
  sendJson(aliceWs, { type: "message", text: "hello from alice account" });
  await waitFor(() => aliceWs.got.find((m) => m.type === "message" && m.text === "hello from alice account"), "alice posts after join");
  const aliceMsg = aliceWs.got.find((m) => m.type === "message" && m.text === "hello from alice account");
  check(aliceMsg.from === "alice" && aliceMsg.room === "members", "message sender comes from the account");

  // Bob signs up, logs in through a cookie handshake, joins and posts.
  const signupBob = await postForm(base, "/signup", "username=bob&password=bobby-password-2", "198.51.100.20");
  const bobCookie = sessionCookieOf(signupBob);
  const bobWs = await openWs(port, bobCookie.pair);
  const bobStart = bobWs.got.length;
  await joinRoom(bobWs, "members", "bob");
  const bobJoin = bobWs.got.slice(bobStart);
  check(bobJoin.some((m) => m.type === "history" && m.messages.some((x) => x.from === "alice" && x.text === "hello from alice account")), "bob sees alice history");
  await waitFor(() => aliceWs.got.find((m) => m.type === "names" && (m.names ?? []).includes("bob")), "alice sees bob join");
  bobWs.got.length = 0;
  aliceWs.got.length = 0;
  sendJson(bobWs, { type: "message", text: "hello from bob" });
  await waitFor(() => aliceWs.got.find((m) => m.type === "message" && m.text === "hello from bob" && m.from === "bob"), "alice receives bob message");

  // Guest can read the new history but still cannot post.
  const guestWs2 = await openWs(port);
  const guestHist2 = await joinRoom(guestWs2, "members", "guest");
  check(guestHist2.messages.some((x) => x.from === "alice") && guestHist2.messages.some((x) => x.from === "bob"), "guest reads messages from accounts");
  sendJson(guestWs2, { type: "message", text: "guest still cannot post" });
  await waitFor(() => guestWs2.got.find((m) => m.type === "error" && m.message === "log in to post"), "guest read-only post refused");
  check(!guestHist2.messages.some((x) => x.text === "guest still cannot post"), "guest message is not stored");
  await closeWs(guestWs2);

  const usersAfterMembers = JSON.parse(readFileSync(path.join(dataDir, "users.json"), "utf8"));
  check(
    usersAfterMembers.memberships.some((m) => m.username === "alice" && m.room === "members") &&
      usersAfterMembers.memberships.some((m) => m.username === "bob" && m.room === "members"),
    "per-room memberships saved for alice and bob",
  );
  check(!usersAfterMembers.memberships.some((m) => m.username === "guest"), "guests never get a stored membership");

  // Logout revokes the session, including for an already open WebSocket.
  const logoutRes = await postForm(base, "/logout", "", clientIp, aliceCookieAfterLogin.pair);
  check(logoutRes.status === 303 && logoutRes.headers.get("location") === "/", "logout redirects 303 to /");
  const logoutCookie = logoutRes.headers.getSetCookie()[0];
  check(/^velith_session=; Path=\/; Max-Age=0; HttpOnly; SameSite=Lax$/.test(logoutCookie), "logout clears the cookie with Max-Age=0 and same attributes");
  const afterLogoutPage = await fetch(base + "/", { headers: { cookie: aliceCookieAfterLogin.pair } }).then((r) => r.text());
  check(afterLogoutPage.includes("Reading as guest (read only)") && !afterLogoutPage.includes("Signed in as"), "old cookie is rejected after logout");
  aliceWs.got.length = 0;
  sendJson(aliceWs, { type: "message", text: "after logout" });
  await waitFor(() => aliceWs.got.find((m) => m.type === "error" && m.message === "log in to post"), "open WebSocket loses posting after logout");
  check(true, "logout revokes posting on an already open WebSocket");
  const oldWsAfterLogout = await openWs(port, aliceCookieAfterLogin.pair);
  await waitFor(() => oldWsAfterLogout.got.find((m) => m.type === "account" && m.authenticated === false), "old cookie is guest on new WebSocket handshake");
  check(true, "old session cookie is treated as guest on a new handshake");
  await closeWs(oldWsAfterLogout);
  await closeWs(aliceWs);

  // Restart with accounts, sessions and history: a fresh login cookie survives SIGKILL.
  const aliceRelogin = await postForm(base, "/login", "username=alice&password=correct-horse-1", clientIp);
  const keepCookie = sessionCookieOf(aliceRelogin);
  const keepWs = await openWs(port, keepCookie.pair);
  await joinRoom(keepWs, "keep", "alice");
  keepWs.got.length = 0;
  sendJson(keepWs, { type: "message", text: "kept across restart" });
  await waitFor(() => keepWs.got.find((m) => m.type === "message" && m.text === "kept across restart"), "keep message");
  const bobCookieKeep = bobCookie.pair;
  const killedAt = Date.now();
  await closeWs(keepWs);
  await closeWs(bobWs);
  await killHard(first);
  const port2 = await freePort();
  const restartAt = Date.now();
  const second = await startChat(exe, ["--port", String(port2), "--data", dataDir], port2);
  servers.push(second);
  const restartLoadedMs = Date.now() - restartAt;
  await waitFor(() => second.getStdout().includes("loaded"), "restart logs loaded state");
  check(second.getStdout().includes("2 accounts") && second.getStdout().includes("sessions"), "restart logs accounts and sessions loaded");
  const base2 = `http://127.0.0.1:${port2}`;
  const pageAfterRestart = await fetch(base2 + "/", { headers: { cookie: keepCookie.pair } }).then((r) => r.text());
  check(pageAfterRestart.includes("Signed in as <b>alice</b>"), "session cookie still works after restart");
  const bobPageAfterRestart = await fetch(base2 + "/", { headers: { cookie: bobCookieKeep } }).then((r) => r.text());
  check(bobPageAfterRestart.includes("Signed in as <b>bob</b>"), "multiple sessions survive restart");
  const aliceRestartWs = await openWs(port2, keepCookie.pair);
  const keepHistory = await joinRoom(aliceRestartWs, "keep", "alice");
  check(aliceRestartWs.got.some((m) => m.type === "account" && m.username === "alice" && m.authenticated === true), "restart keeps alice authenticated in WS handshake");
  check(keepHistory.messages.some((m) => m.from === "alice" && m.text === "kept across restart"), "history restored after restart");
  aliceRestartWs.got.length = 0;
  sendJson(aliceRestartWs, { type: "message", text: "posted after restart" });
  await waitFor(() => aliceRestartWs.got.find((m) => m.type === "message" && m.text === "posted after restart"), "posting after restart");
  check(true, "posting works after restart with restored account, session and membership");
  const restartHz = await fetch(base2 + "/healthz").then((r) => r.json());
  check(restartHz.accounts === 2 && restartHz.sessions >= 2, "restarted /healthz counts accounts and sessions");
  await closeWs(aliceRestartWs);
  console.log(
    `restart with accounts: loaded in ${restartLoadedMs} ms; kill-to-verified ${Date.now() - killedAt} ms; accounts=${restartHz.accounts} sessions=${restartHz.sessions}`,
  );

  // Lockout over real HTTP (last for this server: the IP and username stay locked 15 min).
  const lockIp = "198.51.100.99";
  const otherIp = "198.51.100.97";
  const signupLock = await postForm(base2, "/signup", "username=lockuser&password=lock-password-9", "198.51.100.98");
  check(signupLock.status === 303, "lockout test account created");
  const lockStatuses = [];
  for (let i = 1; i <= 5; i++) {
    const res = await postForm(base2, "/login", "username=lockuser&password=wrong-password", lockIp);
    lockStatuses.push(res.status);
    if (i < 5) check(res.status === 401, `lockout attempt ${i} returns 401`);
    else check(res.status === 429, "fifth failed login returns 429");
  }
  const fifth = await postForm(base2, "/login", "username=lockuser&password=wrong-password", lockIp);
  check(fifth.status === 429 && fifth.headers.get("retry-after") === "900", "5th failure lockout sends Retry-After 900 seconds");
  const fifthBody = await fifth.text();
  check(fifthBody.includes("Too many failed logins") && fifthBody.includes("900 seconds"), "lockout page states the retry window");
  const correctDuringLock = await postForm(base2, "/login", "username=lockuser&password=lock-password-9", lockIp);
  check(correctDuringLock.status === 429, "correct password is refused while the IP is locked");
  const correctOtherIp = await postForm(base2, "/login", "username=lockuser&password=lock-password-9", otherIp);
  check(correctOtherIp.status === 429, "per-username lockout blocks a correct login from another IP");
  const otherUserLockedIp = await postForm(base2, "/login", "username=otheruser&password=whatever-1", lockIp);
  check(otherUserLockedIp.status === 429, "per-IP lockout blocks another username from the locked IP");
  const otherUserOtherIp = await postForm(base2, "/login", "username=otheruser&password=whatever-1", "198.51.100.96");
  check(otherUserOtherIp.status === 401, "other IP and other username are not locked");
  await waitFor(() => second.getStdout().includes("chat: login locked ip=" + lockIp), "lockout logs the locked IP");
  check(second.getStdout().includes("retry_after=900s"), "lockout log records the 900 s retry window");
  console.log(`http lockout: statuses ${lockStatuses.join(",")}; Retry-After 900; correct password still 429 during lock; other IP/username still 401`);

  // Rehash-on-login: seed users.json with a 1000-iteration record, then log in.
  const seedDir = path.join(dir, "seed-data");
  const salt = randomBytes(16);
  const legacyHash = pbkdf2Sync("legacy-password-7", salt, 1000, 32, "sha256");
  const legacyRecord = `pbkdf2-sha256$1000$${salt.toString("hex")}$${legacyHash.toString("hex")}`;
  writeFileSync(
    path.join(dir, "seed-users.json"),
    JSON.stringify({ version: 1, users: [{ username: "olduser", hash: legacyRecord, created_at: 1000 }], sessions: [], memberships: [] }),
    "utf8",
  );
  // create data directory then move seed file in
  const fs = await import("node:fs");
  fs.mkdirSync(seedDir, { recursive: true });
  fs.copyFileSync(path.join(dir, "seed-users.json"), path.join(seedDir, "users.json"));
  const seedPort = await freePort();
  const seedServer = await startChat(exe, ["--port", String(seedPort), "--data", seedDir], seedPort);
  servers.push(seedServer);
  const seedBase = `http://127.0.0.1:${seedPort}`;
  const rehashStart = Date.now();
  const oldLogin = await postForm(seedBase, "/login", "username=olduser&password=legacy-password-7", "198.51.100.55");
  const rehashMs = Date.now() - rehashStart;
  check(oldLogin.status === 303, "legacy low-iteration account logs in");
  const seededUsers = JSON.parse(readFileSync(path.join(seedDir, "users.json"), "utf8"));
  check(seededUsers.users[0].hash.startsWith("pbkdf2-sha256$210000$"), "login rehashes the low-iteration record to 210000");
  check(!existsSync(path.join(seedDir, "users.json.tmp")), "rehash save is atomic (no .tmp left)");
  await waitFor(() => seedServer.getStdout().includes("chat: password record rehashed for olduser"), "rehash is logged");
  check(true, "rehash-on-login is logged");
  const secondLogin = await postForm(seedBase, "/login", "username=olduser&password=legacy-password-7", "198.51.100.55");
  check(secondLogin.status === 303, "account still logs in with the new hash");
  console.log(`rehash-on-login: legacy record login took ${rehashMs} ms and stored hash now starts with pbkdf2-sha256$210000$`);

  console.log(`auth tests passed: ${checks} checks`);
} finally {
  for (const server of servers) await killHard(server);
  rmSync(dir, { recursive: true, force: true });
}
process.exit(0);
