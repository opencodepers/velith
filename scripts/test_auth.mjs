#!/usr/bin/env node
import { EXPECTED_SUITE_CHECKS } from "./doc_counts.mjs";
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
  const rest = Object.entries(fields).map(([k, v]) => encodeURIComponent(k) + "=" + encodeURIComponent(v)).join("&");
  return "csrf_token=" + encodeURIComponent(csrf) + (rest ? "&" + rest : "");
}

async function signupUser(base, username, password, ip = "198.51.100.10") {
  const form = await getForm(base, "/signup", ip);
  const body = formBody(form.csrf, { username, email: username.includes("@") ? username : username.replace(/[^a-z0-9_.-]/gi, "x").slice(0, 40) + "@example.com", password });
  const res = await postRaw(base, "/signup", body, ip, form.cookie);
  return { res, html: await res.text(), form };
}

async function loginUser(base, username, password, ip = "198.51.100.10", extra = {}) {
  const form = await getForm(base, "/login", ip, "", extra);
  const body = formBody(form.csrf, { username, password });
  const res = await postRaw(base, "/login", body, ip, form.cookie, extra);
  return { res, html: await res.text(), form };
}

async function signupAndLogin(base, username, password, ip = "198.51.100.10") {
  const created = await signupUser(base, username, password, ip);
  if (created.res.status !== 200) throw new Error("signup failed: " + created.res.status + " " + created.html.slice(0, 200));
  const login = await loginUser(base, username, password, ip);
  if (login.res.status !== 303) throw new Error("login failed: " + login.res.status + " " + login.html.slice(0, 200));
  return sessionCookieOf(login.res);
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
    let stored_res = auth::hash_password_with("correct horse", 210000)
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
    let argon_start = t::now_ms
    let argon_stored = unwrap_ok(auth::hash_password("correct horse"))
    let argon_ms = t::now_ms - argon_start
    line("argon_ms", from_int(argon_ms))
    line("argon_prefix", slice(argon_stored, 0, 31))
    line("argon_parts", from_int(len(split(argon_stored, "$"))))
    let argon_good = auth::verify_password("correct horse", argon_stored)
    line("argon_verify_good", vok(argon_good))
    line("argon_verify_good_rehash", vrehash(argon_good))
    let argon_wrong = auth::verify_password("wrong horse", argon_stored)
    line("argon_verify_wrong", vok(argon_wrong))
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
    let csrf_alice = auth::session_csrf(store, token, t0 + 2000)
    let guest_token = unwrap_ok(auth::create_guest_session(store, t0))
    let csrf_guest = auth::session_csrf(store, guest_token, t0)
    line("csrf_len", from_int(len(csrf_alice)))
    line("guest_lookup_empty", fb(len(auth::lookup_session(store, guest_token, t0 + 500)) == 0))
    line("csrf_token_chars_ok", fb(len(csrf_alice) == 43 && csrf_alice != token))
    line("csrf_ok", fb(auth::verify_csrf_token(csrf_alice, csrf_alice)))
    line("csrf_wrong", fb(auth::verify_csrf_token(csrf_alice, csrf_guest)))
    line("csrf_empty", fb(auth::verify_csrf_token(csrf_alice, "")))
    line("csrf_short", fb(auth::verify_csrf_token(csrf_alice, slice(csrf_alice, 0, 42))))
    line("csrf_sessions_diff", fb(csrf_alice != csrf_guest))
    let rotated = unwrap_ok(auth::rotate_session(store, guest_token, "alice", t0 + 3000))
    line("rotate_old_session", check_lookup(store, guest_token, t0 + 3500))
    line("rotate_new_session", check_lookup(store, rotated, t0 + 3500))
    line("rotate_old_csrf", fb(auth::verify_csrf_token(auth::session_csrf(store, rotated, t0 + 3500), csrf_guest)))
    line("rotate_new_csrf_len", from_int(len(auth::session_csrf(store, rotated, t0 + 3500))))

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
  check(p.verify_good === "true" && p.verify_good_rehash === "true", "correct PBKDF2 password verifies and asks for rehash to Argon2id");
  check(p.verify_wrong === "false", "wrong password does not verify");
  check(p.verify_tampered_hash === "false", "tampered hash does not verify");
  check(p.verify_changed_iter === "false", "changed iteration count does not verify");
  check(/unknown password algorithm/.test(p.unknown_algorithm), "unknown algorithm is rejected with a clear reason");
  check(/unknown password format/.test(p.unknown_fields), "unknown record shape is rejected");
  check(/out of range/.test(p.bad_iterations), "zero iterations in a record are rejected");
  check(/salt|hex/.test(p.bad_salt), "bad salt hex is rejected");
  check(p.argon_prefix === "$argon2id$v=19$m=65536,t=3,p=1$" && p.argon_parts === "6", "hash_password defaults to an Argon2id PHC record");
  check(p.argon_verify_good === "true" && p.argon_verify_good_rehash === "false" && p.argon_verify_wrong === "false", "default Argon2id record verifies and rejects a wrong password");
  check(p.low_iterations_ok === "true" && p.low_iterations_rehash === "true", "low iteration PBKDF2 record verifies and asks for rehash");
  check(p.low_wrong_rehash === "false", "wrong password never asks for rehash");
  const timingShort = Number(p.timing_short_ms);
  const timingLong = Number(p.timing_long_ms);
  check(timingShort > 0 && timingLong > 0 && timingLong <= timingShort * 2 + 25, `verify timing does not leak password length (short ${timingShort} ms, long ${timingLong} ms)`);
  check(p.token_len === "43" && p.token_chars_ok === "true" && p.session_id_len === "64", "session token is 43 base64url chars; only its SHA-256 is the id");
  check(p.lookup_valid === "alice" && p.lookup_unknown === "none", "session token lookup works and unknown tokens fail");
  check(p.guesses === "200:200" && p.sessions_after_guessing === "1", "200 guessed tokens are all rejected");
  check(p.csrf_len === "43" && p.csrf_token_chars_ok === "true" && p.guest_lookup_empty === "true", "CSRF token is 43 chars and guest form sessions are anonymous");
  check(p.csrf_ok === "true" && p.csrf_wrong === "false" && p.csrf_empty === "false" && p.csrf_short === "false", "CSRF compare accepts only the exact session token (constant-time helper)");
  check(p.csrf_sessions_diff === "true", "two sessions get different CSRF tokens");
  check(p.rotate_old_session === "none" && p.rotate_new_session === "alice" && p.rotate_old_csrf === "false" && p.rotate_new_csrf_len === "43", "rotate_session destroys the old session and replaces its CSRF token");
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
  const lockVel = path.join(dir, "lock_probe.vel");
  const lockExe = path.join(dir, "lock_probe");
  writeFileSync(
    lockVel,
    [
      "import std::io as io",
      "import std::time as t",
      "fn main() {",
      '    let path = io::env("LOCK_PATH")',
      '    let timeout = parse_int(io::env("LOCK_TIMEOUT")).unwrap_or(100)',
      '    let hold = parse_int(io::env("LOCK_HOLD")).unwrap_or(0)',
      "    let locked = io::lock_file(path, timeout)",
      "    if locked.is_err() {",
      "        let e = match locked { Result::Ok(_) => \"\", Result::Err(e) => e }",
      '        print("err=" + e)',
      "        return",
      "    }",
      "    let fd = locked.unwrap_or(-1)",
      '    print("locked=1")',
      "    if hold > 0 { t::sleep_ms(hold) }",
      "    io::unlock_file(fd)",
      '    print("unlocked=1")',
      "}",
    ].join("\n"),
    "utf8",
  );
  const lockBuild = spawnSync(process.execPath, [cli, "build", lockVel, "-o", lockExe], { cwd: root, encoding: "utf8" });
  check(lockBuild.status === 0 && existsSync(lockExe), "std/io lock probe compiles: " + (lockBuild.stderr || ""));

  const dataDir = path.join(dir, "chat-data");
  const usersPath = path.join(dataDir, "users.json");
  const sessionsPath = path.join(dataDir, "sessions.json");
  function accountCount() {
    if (!existsSync(usersPath)) return 0;
    try {
      return JSON.parse(readFileSync(usersPath, "utf8")).users.length;
    } catch {
      return -1;
    }
  }
  function runLock(lockPath, timeoutMs) {
    return spawnSync(lockExe, [], {
      env: { ...process.env, LOCK_PATH: lockPath, LOCK_TIMEOUT: String(timeoutMs), LOCK_HOLD: "0" },
      encoding: "utf8",
      timeout: 5000,
    });
  }
  function startLockHolder(lockPath, timeoutMs, holdMs) {
    return new Promise((resolve, reject) => {
      const child = spawn(lockExe, [], {
        env: { ...process.env, LOCK_PATH: lockPath, LOCK_TIMEOUT: String(timeoutMs), LOCK_HOLD: String(holdMs) },
      });
      let out = "";
      let err = "";
      const timer = setTimeout(() => {
        child.kill("SIGKILL");
        reject(new Error("lock holder did not start: " + out + err));
      }, 4000);
      child.stdout.on("data", (d) => {
        out += d.toString();
        if (out.includes("locked=1")) {
          clearTimeout(timer);
          resolve({
            child,
            getOut: () => out,
            done: () =>
              new Promise((done) => {
                if (child.exitCode !== null || child.signalCode !== null) return done(out);
                child.once("exit", () => done(out));
              }),
          });
        }
      });
      child.stderr.on("data", (d) => (err += d.toString()));
      child.once("exit", () => {
        clearTimeout(timer);
        if (!out.includes("locked=1")) reject(new Error("lock holder exited: " + out + err));
      });
    });
  }

  // std/io lock: held lock makes a second caller fail with a clear reason.
  const ioLockPath = path.join(dir, "io-lock-test.lock");
  const holder = await startLockHolder(ioLockPath, 500, 900);
  const heldZero = runLock(ioLockPath, 0);
  const heldWait = runLock(ioLockPath, 120);
  await holder.done();
  const afterRelease = runLock(ioLockPath, 500);
  check(heldZero.status === 0 && /err=io::lock_file: locked by another process/.test(heldZero.stdout), "io::lock_file with timeout 0 reports the held lock immediately: " + heldZero.stdout.trim());
  check(heldWait.status === 0 && /err=io::lock_file: timed out after 120 ms waiting for/.test(heldWait.stdout), "io::lock_file waiting 120 ms times out with a clear message: " + heldWait.stdout.trim());
  check(afterRelease.status === 0 && afterRelease.stdout.includes("locked=1") && afterRelease.stdout.includes("unlocked=1"), "io::lock_file succeeds after the holder unlocks");
  console.log(`io lock: held -> ${heldWait.stdout.trim()}; after release -> locked and unlocked`);

  const port = await freePort();
  const first = await startChat(exe, ["--port", String(port), "--data", dataDir], port);
  servers.push(first);
  const base = `http://127.0.0.1:${port}`;
  const clientIp = "198.51.100.10";

  // Pages and CSRF fields.
  const guestPage = await fetch(base + "/").then((r) => r.text());
  check(guestPage.includes("Reading as guest (read only)") && guestPage.includes('href="/login"') && guestPage.includes('href="/signup"'), "guest page shows read-only state, login and signup links");
  check(guestPage.includes("per-session CSRF token") && guestPage.includes("SameSite=Lax is a second layer"), "chat page says CSRF token is not the same thing as SameSite");
  check(!guestPage.includes('id="name"'), "chat UI has no anonymous name input");
  check(guestPage.includes("Signed in as") === false, "guest page has no signed-in bar");

  const signupForm = await getForm(base, "/signup", clientIp);
  check(signupForm.status === 200 && (signupForm.res.headers.get("content-type") || "").includes("text/html"), "GET /signup serves HTML");
  check(/^velith_session=[A-Za-z0-9_-]{43}; Path=\/; Max-Age=604800; HttpOnly; SameSite=Lax$/.test(signupForm.res.headers.getSetCookie()[0] || ""), "GET /signup starts an anonymous form session cookie");
  check(signupForm.csrf.length === 43 && signupForm.html.includes('name="csrf_token" value="' + signupForm.csrf + '"'), "signup form has a 43-char hidden CSRF field from the session");
  check(signupForm.html.includes('action="/signup"') && signupForm.html.includes("chat-log.jsonl") && signupForm.html.includes("chat-state.json") && signupForm.html.includes("users.json") && signupForm.html.includes("sessions.json"), "signup page names storage files");
  check(signupForm.html.includes("3 to 20 characters") && signupForm.html.includes('maxlength="20"'), "signup page states the tightened 3-20 username rule");
  check(signupForm.html.includes("SameSite=Lax is a second layer, not the same thing as the token"), "signup page plainly separates CSRF tokens from SameSite");
  const loginForm = await getForm(base, "/login", clientIp);
  check(loginForm.status === 200 && loginForm.html.includes('action="/login"') && loginForm.csrf.length === 43, "GET /login serves the login form with a hidden CSRF field");
  check(loginForm.html.includes("SameSite=Lax is a second layer, not the same thing as the token"), "login page plainly separates CSRF tokens from SameSite");
  check(loginForm.cookie !== signupForm.cookie && loginForm.csrf !== signupForm.csrf, "separate form sessions get separate session cookies and CSRF tokens");

  // CSRF: missing token, wrong token, and token from another session all get 403 with a logged reason and no state change.
  const missingCsrf = await postRaw(base, "/signup", "username=alice&password=correct-horse-1", clientIp, signupForm.cookie);
  check(missingCsrf.status === 403 && (await missingCsrf.text()).includes("Security token missing or invalid"), "signup POST without CSRF token gets 403");
  await waitFor(() => first.getStdout().includes("chat: csrf rejected on signup: missing token"), "missing CSRF log");
  check(true, "missing CSRF token logs the reason");
  check(accountCount() === 0, "missing CSRF token creates no account (no state change)");

  const wrongToken = "A".repeat(43);
  const badCsrf = await postRaw(base, "/signup", formBody(wrongToken, { username: "alice", email: "alice@example.com", password: "correct-horse-1" }), clientIp, signupForm.cookie);
  check(badCsrf.status === 403, "signup POST with a wrong CSRF token gets 403");
  await waitFor(() => first.getStdout().includes("chat: csrf rejected on signup: token mismatch"), "wrong CSRF log");
  check(true, "wrong CSRF token logs the reason");
  check(accountCount() === 0, "wrong CSRF token creates no account");

  const crossCsrf = await postRaw(base, "/signup", formBody(loginForm.csrf, { username: "alice", email: "alice@example.com", password: "correct-horse-1" }), clientIp, signupForm.cookie);
  check(crossCsrf.status === 403, "signup POST with another session's CSRF token gets 403");
  await waitFor(() => first.getStdout().includes("chat: csrf rejected on signup: token mismatch"), "cross-session CSRF log");
  check(accountCount() === 0, "token from another session creates no account");

  const missingLoginCsrf = await postRaw(base, "/login", "username=alice&password=correct-horse-1", clientIp, loginForm.cookie);
  check(missingLoginCsrf.status === 403, "login POST without CSRF token gets 403");
  await waitFor(() => first.getStdout().includes("chat: csrf rejected on login: missing token"), "login missing CSRF log");
  check(true, "missing CSRF on login logs the reason");

  // Signup validation.
  const malformed = await postRaw(base, "/signup", "csrf_token=" + signupForm.csrf + "&username=a%ZZ&password=long-enough-1", clientIp, signupForm.cookie);
  const malformedText = await malformed.text();
  check(malformed.status === 400 && malformedText.includes("bad percent escape"), "malformed form gets 400 with a clear reason");
  await waitFor(() => first.getStdout().includes("chat: malformed form on signup: form: bad percent escape"), "malformed form log");
  const dupField = await postRaw(base, "/signup", "csrf_token=" + encodeURIComponent(signupForm.csrf) + "&username=alice&username=bob&password=long-enough-1", clientIp, signupForm.cookie);
  check(dupField.status === 400 && (await dupField.text()).includes("exactly one username"), "repeated username field is rejected with 400");
  const badName = await postRaw(base, "/signup", formBody(signupForm.csrf, { username: "AB", email: "ab@example.com", password: "long-enough-1" }), clientIp, signupForm.cookie);
  check(badName.status === 400 && (await badName.text()).includes("lowercase a-z"), "invalid username is rejected with 400");
  const longName = await postRaw(base, "/signup", formBody(signupForm.csrf, { username: "a".repeat(21), email: "long@example.com", password: "long-enough-1" }), clientIp, signupForm.cookie);
  check(longName.status === 400 && (await longName.text()).includes("3 to 20 characters"), "21-char username is rejected with 400");
  const spaceName = await postRaw(base, "/signup", formBody(signupForm.csrf, { username: "bad name", email: "bad@example.com", password: "long-enough-1" }), clientIp, signupForm.cookie);
  check(spaceName.status === 400, "username with a space is rejected");
  const shortPw = await postRaw(base, "/signup", formBody(signupForm.csrf, { username: "shortpw", email: "short@example.com", password: "123" }), clientIp, signupForm.cookie);
  check(shortPw.status === 400 && (await shortPw.text()).includes("8 to 128"), "short password is rejected with 400");

  // XSS attempt as a username: rejected by the charset, echoed escaped, raw tag absent.
  const xssName = "<script>alert(1)</script>";
  const xssSignup = await signupUser(base, xssName, "xss-password-1", clientIp);
  check(xssSignup.res.status === 400, "signup with <script>alert(1)</script> username is rejected by the charset");
  check(xssSignup.html.includes("&lt;script&gt;alert(1)&lt;/script&gt;"), "rejected username is echoed HTML-escaped");
  check(!xssSignup.html.includes("<script>alert(1)</script>"), "raw <script> tag never appears in the signup page");
  await waitFor(() => first.getStdout().includes("chat: signup rejected: invalid username"), "invalid username log");
  check(accountCount() === 0, "rejected signup creates no account");

  // Signup answers the same for a free or taken name; no auto-login.
  const signupAlice = await signupUser(base, "alice", "correct-horse-1", clientIp);
  check(signupAlice.res.status === 200 && signupAlice.html.includes("Signup received") && signupAlice.html.includes("If that username is free, the account was created"), "new signup returns the generic 200 page");
  check(signupAlice.res.headers.getSetCookie().length === 0, "signup does not log in or set a session cookie");
  await waitFor(() => first.getStdout().includes("chat: signup created account alice"), "signup created log");
  const usersAfterSignup = JSON.parse(readFileSync(usersPath, "utf8"));
  check(usersAfterSignup.users.length === 1 && usersAfterSignup.users[0].username === "alice", "users.json stores alice");
  check(usersAfterSignup.users[0].hash.startsWith("$argon2id$v=19$m=65536,t=3,p=1$"), "users.json stores an Argon2id PHC record");
  check(!JSON.stringify(usersAfterSignup).includes("correct-horse-1"), "users.json has no plaintext password");
  const aliceHashBefore = usersAfterSignup.users[0].hash;
  const aliceCreatedBefore = usersAfterSignup.users[0].created_at;
  check(!("sessions" in usersAfterSignup), "users.json no longer stores sessions");
  const dupAlice = await signupUser(base, "alice", "another-pass-1", clientIp);
  check(dupAlice.res.status === signupAlice.res.status && dupAlice.res.status === 200, "taken name gets the same 200 status as a new name");
  check(dupAlice.html === signupAlice.html, "taken name gets the exact same response body as a new name (no account listing)");
  check(dupAlice.res.headers.getSetCookie().length === 0, "taken name sets no cookie");
  const usersAfterDup = JSON.parse(readFileSync(usersPath, "utf8"));
  check(usersAfterDup.users.length === 1 && usersAfterDup.users[0].hash === aliceHashBefore && usersAfterDup.users[0].created_at === aliceCreatedBefore, "taken signup changes no account state");
  check(!existsSync(usersPath + ".tmp") && !existsSync(sessionsPath + ".tmp"), "no temporary file is left after account and session saves");

  // Login, CSRF rotation, proxy Secure cookie.
  const wrongLogin = await loginUser(base, "alice", "wrong-password", clientIp);
  check(wrongLogin.res.status === 401 && wrongLogin.html.includes("Wrong username or password.") && wrongLogin.html.includes('name="csrf_token"'), "wrong password returns 401 form with a fresh CSRF field");
  const loginAlice = await loginUser(base, "alice", "correct-horse-1", clientIp);
  check(loginAlice.res.status === 303 && loginAlice.res.headers.get("location") === "/", "correct password login redirects 303");
  const aliceCookie1 = sessionCookieOf(loginAlice.res);
  check(/^velith_session=[A-Za-z0-9_-]{43}; Path=\/; Max-Age=604800; HttpOnly; SameSite=Lax$/.test(aliceCookie1.header), "login Set-Cookie has token, Path, Max-Age, HttpOnly, SameSite=Lax and no Secure on plain HTTP");
  const aliceToken1 = aliceCookie1.pair.slice("velith_session=".length);
  check(!loginAlice.html.includes(aliceToken1), "raw token is not in the login response body");

  const oldGuestReplay = await postRaw(base, "/login", formBody(loginAlice.form.csrf, { username: "alice", email: "alice@example.com", password: "correct-horse-1" }), clientIp, loginAlice.form.cookie);
  check(oldGuestReplay.status === 403, "pre-login CSRF token is rejected after login rotation");
  await waitFor(() => first.getStdout().includes("chat: csrf rejected on login: no session"), "rotated CSRF log");
  check(true, "reusing the pre-login session logs no session on CSRF check");
  const aliceHomeForm = await getForm(base, "/", clientIp, aliceCookie1.pair);
  check(aliceHomeForm.csrf.length === 43 && aliceHomeForm.csrf !== loginAlice.form.csrf, "login gives the account session a fresh CSRF token");
  check(aliceHomeForm.html.includes("Signed in as <b>alice</b>") && aliceHomeForm.html.includes('href="/account"'), "session cookie is read server-side and renders signed-in bar with Account link");
  check(aliceHomeForm.html.includes('action="/logout"') && aliceHomeForm.html.includes('name="csrf_token" value="' + aliceHomeForm.csrf + '"'), "logout form carries the hidden CSRF field");
  const crossLogout = await postRaw(base, "/logout", formBody(loginForm.csrf, {}), clientIp, aliceCookie1.pair);
  check(crossLogout.status === 403, "logout with another session's CSRF token gets 403");
  await waitFor(() => first.getStdout().includes("chat: csrf rejected on logout: token mismatch"), "logout CSRF log");
  check((await fetch(base + "/", { headers: { cookie: aliceCookie1.pair } }).then((r) => r.text())).includes("Signed in as <b>alice</b>"), "failed CSRF logout leaves the session valid");
  const loggedInLogin = await fetch(base + "/login", { redirect: "manual", headers: { cookie: aliceCookie1.pair } });
  check(loggedInLogin.status === 303 && loggedInLogin.headers.get("location") === "/", "GET /login redirects when already signed in");
  const proxyLogin = await loginUser(base, "alice", "correct-horse-1", clientIp, { "x-forwarded-proto": "https" });
  const aliceCookie2 = sessionCookieOf(proxyLogin.res);
  check(proxyLogin.res.status === 303 && /; Secure; SameSite=Lax$/.test(aliceCookie2.header), "trusted loopback proxy with X-Forwarded-Proto https gets a Secure session cookie");
  check(aliceCookie2.pair !== aliceCookie1.pair, "each login creates a fresh session token");

  const sessionsAfterLogin = JSON.parse(readFileSync(sessionsPath, "utf8"));
  const aliceSessionId = createHash("sha256").update(aliceToken1).digest("hex");
  check(sessionsAfterLogin.sessions.some((s) => s.id === aliceSessionId && s.username === "alice"), "sessions.json stores SHA-256 of session token");
  check(!JSON.stringify(sessionsAfterLogin).includes(aliceToken1), "sessions.json does not store the raw session token");
  check(sessionsAfterLogin.sessions.every((s) => typeof s.csrf === "string" && s.csrf.length === 43), "sessions.json stores CSRF tokens");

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
  await closeWs(guestWs);
  check((await fetch(base + "/healthz").then((r) => r.json())).sessions >= 2, "/healthz reports session count");

  // Alice WebSocket (cookie2): join a room whose name has a script tag and post script-tag text.
  const xssRoom = '"><script>alert(1)</script>';
  const aliceWs = await openWs(port, aliceCookie2.pair);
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
  await joinRoom(aliceWs, xssRoom, "alice");
  aliceWs.got.length = 0;
  sendJson(aliceWs, { type: "message", text: xssName });
  await waitFor(() => aliceWs.got.find((m) => m.type === "message" && m.text === xssName), "xss text posted");
  const accountXssPage = await fetch(base + "/account", { headers: { cookie: aliceCookie1.pair } }).then((r) => r.text());
  check(accountXssPage.includes("&lt;script&gt;alert(1)&lt;/script&gt;"), "account page renders message and room name HTML-escaped");
  check(!accountXssPage.includes("<script>alert(1)</script>"), "account page never contains the raw script tag");
  check(accountXssPage.includes("Password changed") === false && accountXssPage.includes("Change password"), "account page has the password change form");
  check(accountXssPage.includes("Log out everywhere") && accountXssPage.includes("Delete account"), "account page lists logout-everywhere and delete controls");
  check(accountXssPage.includes("removes your messages from the room history"), "delete UI states that messages are removed");

  // Bob signs up, logs in, joins and posts.
  await joinRoom(aliceWs, "members", "alice");
  const bobCookie = await signupAndLogin(base, "bob", "bobby-password-2", "198.51.100.20");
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
  const guestWs2 = await openWs(port);
  const guestHist2 = await joinRoom(guestWs2, "members", "guest");
  check(guestHist2.messages.some((x) => x.from === "alice") && guestHist2.messages.some((x) => x.from === "bob"), "guest reads messages from accounts");
  sendJson(guestWs2, { type: "message", text: "guest still cannot post" });
  await waitFor(() => guestWs2.got.find((m) => m.type === "error" && m.message === "log in to post"), "guest read-only post refused");
  check(!guestHist2.messages.some((x) => x.text === "guest still cannot post"), "guest message is not stored");
  await closeWs(guestWs2);
  const usersAfterMembers = JSON.parse(readFileSync(usersPath, "utf8"));
  check(usersAfterMembers.memberships.some((m) => m.username === "alice" && m.room === "members") && usersAfterMembers.memberships.some((m) => m.username === "bob" && m.room === "members"), "per-room memberships saved for alice and bob");
  check(!usersAfterMembers.memberships.some((m) => m.username === "guest"), "guests never get a stored membership");

  // Account lifecycle: change password (prove current, revoke other sessions), logout everywhere, delete account.
  const lifeCookie1 = await signupAndLogin(base, "lifeuser", "life-password-1", "198.51.100.30");
  const lifeCookie2 = await signupAndLogin(base, "lifeuser", "life-password-1", "198.51.100.31");
  const lifePage = await getForm(base, "/account", "198.51.100.30", lifeCookie1.pair);
  check(lifePage.status === 200 && lifePage.html.includes("Account: lifeuser") && lifePage.csrf.length === 43, "GET /account serves the account page with CSRF field");
  const badCsrfPw = await postRaw(base, "/account/password", formBody("B".repeat(43), { current_password: "life-password-1", new_password: "life-password-2", confirm_password: "life-password-2" }), "198.51.100.30", lifeCookie1.pair);
  check(badCsrfPw.status === 403, "password change with wrong CSRF token gets 403");
  await waitFor(() => first.getStdout().includes("chat: csrf rejected on password change: token mismatch"), "password CSRF log");
  const wrongCurrent = await postRaw(base, "/account/password", formBody(lifePage.csrf, { current_password: "not-my-password", new_password: "life-password-2", confirm_password: "life-password-2" }), "198.51.100.30", lifeCookie1.pair);
  check(wrongCurrent.status === 403 && (await wrongCurrent.text()).includes("Current password is wrong."), "password change rejects a wrong current password with 403");
  await waitFor(() => first.getStdout().includes("chat: password change rejected: wrong current password user=lifeuser"), "wrong current password log");
  const lifeLoginAfterFail = await loginUser(base, "lifeuser", "life-password-1", "198.51.100.32");
  check(lifeLoginAfterFail.res.status === 303, "old password still works after a rejected change");
  const lifeCookie3 = sessionCookieOf(lifeLoginAfterFail.res);
  const mismatchPw = await postRaw(base, "/account/password", formBody(lifePage.csrf, { current_password: "life-password-1", new_password: "life-password-2", confirm_password: "life-password-3" }), "198.51.100.30", lifeCookie1.pair);
  check(mismatchPw.status === 400 && (await mismatchPw.text()).includes("do not match"), "new password confirmation mismatch gets 400");
  const changePw = await postRaw(base, "/account/password", formBody(lifePage.csrf, { current_password: "life-password-1", new_password: "life-password-2", confirm_password: "life-password-2" }), "198.51.100.30", lifeCookie1.pair);
  const changePwHtml = await changePw.text();
  check(changePw.status === 200 && changePwHtml.includes("Password changed. Other sessions were logged out."), "password change succeeds with proof of current password");
  await waitFor(() => first.getStdout().includes("chat: password changed user=lifeuser other_sessions_revoked=2"), "password change revokes other sessions log");
  check(true, "password change revokes the other two sessions");
  check((await fetch(base + "/", { headers: { cookie: lifeCookie1.pair } }).then((r) => r.text())).includes("Signed in as <b>lifeuser</b>"), "current session stays signed in after password change");
  check((await fetch(base + "/", { headers: { cookie: lifeCookie2.pair } }).then((r) => r.text())).includes("Reading as guest (read only)"), "second session is logged out after password change");
  check((await fetch(base + "/", { headers: { cookie: lifeCookie3.pair } }).then((r) => r.text())).includes("Reading as guest (read only)"), "third session is logged out after password change");
  const oldPwLogin = await loginUser(base, "lifeuser", "life-password-1", "198.51.100.33");
  check(oldPwLogin.res.status === 401, "old password no longer logs in after change");
  const newPwLogin = await loginUser(base, "lifeuser", "life-password-2", "198.51.100.33");
  check(newPwLogin.res.status === 303, "new password logs in after change");
  const lifeUsers = JSON.parse(readFileSync(usersPath, "utf8"));
  const lifeAccount = lifeUsers.users.find((u) => u.username === "lifeuser");
  check(lifeAccount.hash.startsWith("$argon2id$v=19$m=65536,t=3,p=1$") && lifeAccount.hash !== aliceHashBefore, "new password is hashed with Argon2id and a fresh salt");
  check(!JSON.stringify(lifeUsers).includes("life-password-2"), "users.json never stores the new plaintext password");

  const allPage = await getForm(base, "/account", "198.51.100.30", lifeCookie1.pair);
  const logoutAll = await postRaw(base, "/account/logout-all", formBody(allPage.csrf, {}), "198.51.100.30", lifeCookie1.pair);
  check(logoutAll.status === 303 && logoutAll.headers.get("location") === "/" && /^velith_session=; Path=\/; Max-Age=0;/.test(logoutAll.headers.getSetCookie()[0] || ""), "logout everywhere redirects and clears the cookie");
  await waitFor(() => first.getStdout().includes("chat: logout everywhere user=lifeuser sessions_removed=2"), "logout everywhere log");
  check((await fetch(base + "/", { headers: { cookie: newPwLogin.res.headers.getSetCookie()[0].split(";")[0] } }).then((r) => r.text())).includes("Reading as guest (read only)"), "logout everywhere ends the other live session too");

  // Delete account removes account, sessions, memberships and messages.
  const delCookie1 = await signupAndLogin(base, "deluser", "delete-password-1", "198.51.100.40");
  const delCookie2 = await signupAndLogin(base, "deluser", "delete-password-1", "198.51.100.41");
  const delWs = await openWs(port, delCookie1.pair);
  await joinRoom(delWs, "delroom", "deluser");
  delWs.got.length = 0;
  sendJson(delWs, { type: "message", text: "delete me please" });
  await waitFor(() => delWs.got.find((m) => m.type === "message" && m.text === "delete me please"), "delete test message");
  await closeWs(delWs);
  const delPage = await getForm(base, "/account", "198.51.100.40", delCookie1.pair);
  check(delPage.html.includes("Deleting removes your account, all sessions, room memberships, and removes your messages from the room history."), "account delete UI says exactly what is removed");
  const delWrong = await postRaw(base, "/account/delete", formBody(delPage.csrf, { password: "wrong-password" }), "198.51.100.40", delCookie1.pair);
  check(delWrong.status === 403 && (await delWrong.text()).includes("Account not deleted"), "delete account with wrong password gets 403 and no deletion");
  check(JSON.parse(readFileSync(usersPath, "utf8")).users.some((u) => u.username === "deluser"), "account still exists after wrong delete password");
  const delNoCsrf = await postRaw(base, "/account/delete", "password=delete-password-1", "198.51.100.40", delCookie1.pair);
  check(delNoCsrf.status === 403, "delete account without CSRF gets 403");
  const delOk = await postRaw(base, "/account/delete", formBody(delPage.csrf, { password: "delete-password-1" }), "198.51.100.40", delCookie1.pair);
  check(delOk.status === 303 && /^velith_session=; Path=\/; Max-Age=0;/.test(delOk.headers.getSetCookie()[0] || ""), "delete account redirects and clears cookie");
  await waitFor(() => first.getStdout().includes("chat: account deleted user=deluser sessions_removed=2 messages_removed=1"), "account delete log");
  const usersAfterDelete = JSON.parse(readFileSync(usersPath, "utf8"));
  check(!usersAfterDelete.users.some((u) => u.username === "deluser"), "deleted account is removed from users.json");
  check(!usersAfterDelete.memberships.some((m) => m.username === "deluser"), "deleted account memberships are removed");
  const sessionsAfterDelete = JSON.parse(readFileSync(sessionsPath, "utf8"));
  check(!sessionsAfterDelete.sessions.some((s) => s.username === "deluser"), "deleted account sessions are removed from sessions.json");
  const authLog = readFileSync(path.join(dataDir, "chat-log.jsonl"), "utf8").trim().split("\n").map((l) => JSON.parse(l));
  const authLive = [];
  for (const r of authLog) {
    if (r.type === "message") authLive.push(r);
    else if (r.type === "delete") { const at = authLive.findIndex((m) => m.seq === Number(r.text)); if (at >= 0) authLive.splice(at, 1); }
  }
  check(authLog.some((r) => r.type === "delete" && r.user === "deluser") && !authLive.some((m) => m.user === "deluser" || m.text === "delete me please"), "deleted account messages are remove records in the chat log");
  check((await fetch(base + "/", { headers: { cookie: delCookie2.pair } }).then((r) => r.text())).includes("Reading as guest (read only)"), "second session of deleted account is logged out");
  const delLogin = await loginUser(base, "deluser", "delete-password-1", "198.51.100.42");
  check(delLogin.res.status === 401, "deleted account can no longer log in");

  // Normal logout on one extra session; main bob session stays for restart.
  const bobExtra = await loginUser(base, "bob", "bobby-password-2", "198.51.100.21");
  const bobExtraCookie = sessionCookieOf(bobExtra.res);
  const bobRootForm = await getForm(base, "/", "198.51.100.21", bobExtraCookie.pair);
  const bobLogout = await postRaw(base, "/logout", formBody(bobRootForm.csrf, {}), "198.51.100.21", bobExtraCookie.pair);
  check(bobLogout.status === 303 && bobLogout.headers.get("location") === "/" && /^velith_session=; Path=\/; Max-Age=0; HttpOnly; SameSite=Lax$/.test(bobLogout.headers.getSetCookie()[0] || ""), "logout redirects 303 and clears cookie with Max-Age=0");
  await waitFor(() => first.getStdout().includes("chat: logout user=bob"), "logout log");
  check((await fetch(base + "/", { headers: { cookie: bobExtraCookie.pair } }).then((r) => r.text())).includes("Reading as guest (read only)"), "old cookie is rejected after logout");
  const oldWsAfterLogout = await openWs(port, bobExtraCookie.pair);
  await waitFor(() => oldWsAfterLogout.got.find((m) => m.type === "account" && m.authenticated === false), "logged-out cookie is guest on WS handshake");
  check(true, "logged-out session is guest on a new WebSocket handshake");
  await closeWs(oldWsAfterLogout);

  // Account for the two-process session test.
  const crossCookie1 = await signupAndLogin(base, "crossuser", "cross-password-1", "198.51.100.50");
  check(crossCookie1.pair.startsWith("velith_session="), "crossuser account created and logged in");

  // Restart with accounts, sessions and history: sessions.json survives SIGKILL.
  const aliceRelogin = await loginUser(base, "alice", "correct-horse-1", clientIp);
  const keepCookie = sessionCookieOf(aliceRelogin.res);
  const keepWs = await openWs(port, keepCookie.pair);
  await joinRoom(keepWs, "keep", "alice");
  keepWs.got.length = 0;
  sendJson(keepWs, { type: "message", text: "kept across restart" });
  await waitFor(() => keepWs.got.find((m) => m.type === "message" && m.text === "kept across restart"), "keep message");
  const killedAt = Date.now();
  await closeWs(keepWs);
  await closeWs(aliceWs);
  await closeWs(bobWs);
  await killHard(first);
  const accountsBeforeRestart = JSON.parse(readFileSync(usersPath, "utf8")).users.length;
  const sessionsBeforeRestart = JSON.parse(readFileSync(sessionsPath, "utf8")).sessions.length;
  const port2 = await freePort();
  const restartAt = Date.now();
  const second = await startChat(exe, ["--port", String(port2), "--data", dataDir], port2);
  servers.push(second);
  const restartLoadedMs = Date.now() - restartAt;
  await waitFor(() => second.getStdout().includes("loaded"), "restart logs loaded state");
  check(second.getStdout().includes(accountsBeforeRestart + " accounts") && second.getStdout().includes(sessionsBeforeRestart + " sessions"), "restart logs accounts and sessions loaded from sessions.json: expected " + accountsBeforeRestart + "/" + sessionsBeforeRestart + " got " + second.getStdout());
  const base2 = `http://127.0.0.1:${port2}`;
  const pageAfterRestart = await fetch(base2 + "/", { headers: { cookie: keepCookie.pair } }).then((r) => r.text());
  check(pageAfterRestart.includes("Signed in as <b>alice</b>"), "session cookie still works after restart");
  const bobPageAfterRestart = await fetch(base2 + "/", { headers: { cookie: bobCookie.pair } }).then((r) => r.text());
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
  check(restartHz.accounts === accountsBeforeRestart && restartHz.sessions === sessionsBeforeRestart, "restarted /healthz counts accounts and sessions");
  await closeWs(aliceRestartWs);
  console.log(
    `restart with accounts: loaded in ${restartLoadedMs} ms; kill-to-verified ${Date.now() - killedAt} ms; accounts=${restartHz.accounts} sessions=${restartHz.sessions}`,
  );

  // ---- 4. Two processes on one data directory share sessions.json ----
  const port3 = await freePort();
  const third = await startChat(exe, ["--port", String(port3), "--data", dataDir], port3);
  servers.push(third);
  const base3 = `http://127.0.0.1:${port3}`;
  check(third.getStdout().includes(sessionsBeforeRestart + " sessions"), "second process loads the same sessions.json");
  const crossLogin = await loginUser(base2, "crossuser", "cross-password-1", "198.51.100.51");
  const crossCookie = sessionCookieOf(crossLogin.res);
  check((await fetch(base2 + "/", { headers: { cookie: crossCookie.pair } }).then((r) => r.text())).includes("Signed in as <b>crossuser</b>"), "session created on process A works on process A");
  check((await fetch(base3 + "/", { headers: { cookie: crossCookie.pair } }).then((r) => r.text())).includes("Signed in as <b>crossuser</b>"), "session created on process A is accepted by process B");
  const crossWsB = await openWs(port3, crossCookie.pair);
  await joinRoom(crossWsB, "shared", "crossuser");
  check(crossWsB.got.some((m) => m.type === "account" && m.username === "crossuser" && m.authenticated === true), "WebSocket handshake on process B accepts the session from process A");
  await closeWs(crossWsB);
  const formOnB = await getForm(base3, "/", "198.51.100.51", crossCookie.pair);
  const logoutOnB = await postRaw(base3, "/logout", formBody(formOnB.csrf, {}), "198.51.100.51", crossCookie.pair);
  check(logoutOnB.status === 303, "logout on process B succeeds");
  check((await fetch(base3 + "/", { headers: { cookie: crossCookie.pair } }).then((r) => r.text())).includes("Reading as guest (read only)"), "session is gone on process B after logout");
  check((await fetch(base2 + "/", { headers: { cookie: crossCookie.pair } }).then((r) => r.text())).includes("Reading as guest (read only)"), "logout on process B is seen by process A");
  await waitFor(() => third.getStdout().includes("chat: logout user=crossuser"), "logout on B log");
  check(true, "logout on B is logged");

  // Concurrent logins across both processes must not corrupt sessions.json.
  const concurrent = 6;
  const loginStarts = [];
  for (let i = 0; i < concurrent; i++) {
    const target = i % 2 === 0 ? base2 : base3;
    loginStarts.push(loginUser(target, "crossuser", "cross-password-1", "198.51.100." + (60 + i)));
  }
  const concurrentResults = await Promise.all(loginStarts);
  check(concurrentResults.every((r) => r.res.status === 303), `all ${concurrent} concurrent logins across two processes return 303`);
  const concurrentCookies = concurrentResults.map((r) => sessionCookieOf(r.res));
  let validOnBoth = 0;
  for (const c of concurrentCookies) {
    const a = await fetch(base2 + "/", { headers: { cookie: c.pair } }).then((r) => r.text());
    const b = await fetch(base3 + "/", { headers: { cookie: c.pair } }).then((r) => r.text());
    if (a.includes("Signed in as <b>crossuser</b>") && b.includes("Signed in as <b>crossuser</b>")) validOnBoth++;
  }
  check(validOnBoth === concurrent, `all ${concurrent} concurrent login cookies work on both processes`);
  const sessionsAfterConcurrent = JSON.parse(readFileSync(sessionsPath, "utf8"));
  const crossSessions = sessionsAfterConcurrent.sessions.filter((s) => s.username === "crossuser");
  check(crossSessions.length === concurrent + 1, `sessions.json holds all ${concurrent} concurrent sessions plus the earlier crossCookie1 session (got ${crossSessions.length})`);
  check(!existsSync(sessionsPath + ".tmp"), "concurrent logins leave no sessions.json.tmp");
  const healthA = await fetch(base2 + "/healthz").then((r) => r.json());
  const healthB = await fetch(base3 + "/healthz").then((r) => r.json());
  check(healthA.sessions === healthB.sessions && healthA.sessions >= concurrent, `both processes report the same session count (${healthA.sessions}/${healthB.sessions})`);
  console.log(`two-process sessions: created on A accepted by B; logout on B seen by A; ${concurrent} concurrent logins -> ${crossSessions.length} sessions, both healthz ${healthA.sessions}/${healthB.sessions}`);

  // Lock held longer than the 2 s lock timeout: requests fail closed and recover after release.
  const sessionsLockPath = sessionsPath + ".lock";
  const preLockLogin = await getForm(base2, "/login", "198.51.100.70");
  const preLockBob = await getForm(base2, "/", "198.51.100.71", bobCookie.pair);
  check(preLockLogin.csrf.length === 43 && preLockBob.csrf.length === 43, "pre-lock guest and account forms have CSRF tokens");
  const hold1 = await startLockHolder(sessionsLockPath, 500, 2300);
  const lockHoldStart = Date.now();
  const lockedHome = await fetch(base2 + "/", { headers: { cookie: bobCookie.pair } }).then((r) => r.text());
  const lockWaitMs = Date.now() - lockHoldStart;
  check(lockedHome.includes("Reading as guest (read only)"), "signed-in page with the session lock held fails closed to guest");
  await waitFor(() => second.getStdout().includes("chat: session lookup failed: session store lock: io::lock_file: timed out after 2000 ms"), "lock held lookup log");
  check(lockWaitMs >= 1900, `session lookup waits about 2000 ms for the lock then fails closed (waited ${lockWaitMs} ms)`);
  await hold1.done();
  const recovered = await fetch(base2 + "/", { headers: { cookie: bobCookie.pair } }).then((r) => r.text());
  check(recovered.includes("Signed in as <b>bob</b>"), "after the lock is released the session works again");

  const sessionsBeforeLockedLogin = JSON.parse(readFileSync(sessionsPath, "utf8")).sessions.length;
  const hold2 = await startLockHolder(sessionsLockPath, 500, 2300);
  const lockedLogin = await postRaw(base2, "/login", formBody(preLockLogin.csrf, { username: "alice", email: "alice@example.com", password: "correct-horse-1" }), "198.51.100.70", preLockLogin.cookie);
  check(lockedLogin.status === 403, "login POST with the session lock held gets 403 (CSRF check fails closed): got " + lockedLogin.status);
  await waitFor(() => second.getStdout().includes("chat: csrf rejected on login: no session"), "lock held csrf log");
  await waitFor(() => second.getStdout().includes("chat: session read failed: session store lock: io::lock_file: timed out after 2000 ms"), "lock held csrf lock log");
  await hold2.done();
  const sessionsAfterLockedLogin = JSON.parse(readFileSync(sessionsPath, "utf8"));
  check(sessionsAfterLockedLogin.sessions.length === sessionsBeforeLockedLogin, "no session was created while the lock was held");

  const hold3 = await startLockHolder(sessionsLockPath, 500, 2300);
  const lockedLogout = await postRaw(base2, "/logout", formBody(preLockBob.csrf, {}), "198.51.100.71", bobCookie.pair);
  check(lockedLogout.status === 403, "logout POST with the session lock held gets 403 and does not log out");
  await hold3.done();
  const bobStillIn = await fetch(base2 + "/", { headers: { cookie: bobCookie.pair } }).then((r) => r.text());
  check(bobStillIn.includes("Signed in as <b>bob</b>"), "failed logout under lock leaves the session valid after release");
  console.log(`lock held: GET / waited ${lockWaitMs} ms -> guest with log; login POST -> 403 with log; logout POST -> 403; after release -> signed in again`);

  // Lockout over real HTTP (last for this server: the IP and username stay locked 15 min).
  const lockIp = "198.51.100.99";
  const otherIp = "198.51.100.97";
  const signupLock = await signupUser(base2, "lockuser", "lock-password-9", "198.51.100.98");
  check(signupLock.res.status === 200, "lockout test account created");
  const lockStatuses = [];
  for (let i = 1; i <= 5; i++) {
    const r = await loginUser(base2, "lockuser", "wrong-password", lockIp);
    lockStatuses.push(r.res.status);
    if (i < 5) check(r.res.status === 401, `lockout attempt ${i} returns 401`);
    else check(r.res.status === 429, "fifth failed login returns 429");
  }
  const fifth = await loginUser(base2, "lockuser", "wrong-password", lockIp);
  check(fifth.res.status === 429 && fifth.res.headers.get("retry-after") === "900", "5th failure lockout sends Retry-After 900 seconds");
  check(fifth.html.includes("Too many failed logins") && fifth.html.includes("900 seconds"), "lockout page states the retry window");
  const correctDuringLock = await loginUser(base2, "lockuser", "lock-password-9", lockIp);
  check(correctDuringLock.res.status === 429, "correct password is refused while the IP is locked");
  const correctOtherIp = await loginUser(base2, "lockuser", "lock-password-9", otherIp);
  check(correctOtherIp.res.status === 429, "per-username lockout blocks a correct login from another IP");
  const otherUserLockedIp = await loginUser(base2, "otheruser", "whatever-1", lockIp);
  check(otherUserLockedIp.res.status === 429, "per-IP lockout blocks another username from the locked IP");
  const otherUserOtherIp = await loginUser(base2, "otheruser", "whatever-1", "198.51.100.96");
  check(otherUserOtherIp.res.status === 401, "other IP and other username are not locked");
  await waitFor(() => second.getStdout().includes("chat: login locked ip=" + lockIp), "lockout logs the locked IP");
  check(second.getStdout().includes("retry_after=900s"), "lockout log records the 900 s retry window");
  console.log(`http lockout: statuses ${lockStatuses.join(",")}; Retry-After 900; correct password still 429 during lock; other IP/username still 401`);

  // Rehash-on-login and legacy (pre-charset) username escaping: seed users.json without sessions.json.
  const seedDir = path.join(dir, "seed-data");
  const salt = randomBytes(16);
  const legacyHash = pbkdf2Sync("legacy-password-7", salt, 1000, 32, "sha256");
  const legacyRecord = `pbkdf2-sha256$1000$${salt.toString("hex")}$${legacyHash.toString("hex")}`;
  const fs = await import("node:fs");
  fs.mkdirSync(seedDir, { recursive: true });
  writeFileSync(
    path.join(seedDir, "users.json"),
    JSON.stringify({
      version: 1,
      users: [
        { username: "olduser", hash: legacyRecord, created_at: 1000 },
        { username: xssName, hash: legacyRecord, created_at: 1000 },
      ],
      sessions: [],
      memberships: [],
    }),
    "utf8",
  );
  const seedPort = await freePort();
  const seedServer = await startChat(exe, ["--port", String(seedPort), "--data", seedDir], seedPort);
  servers.push(seedServer);
  const seedBase = `http://127.0.0.1:${seedPort}`;
  const rehashStart = Date.now();
  const oldLogin = await loginUser(seedBase, "olduser", "legacy-password-7", "198.51.100.55");
  const rehashMs = Date.now() - rehashStart;
  check(oldLogin.res.status === 303, "legacy low-iteration account logs in");
  const seededUsers = JSON.parse(readFileSync(path.join(seedDir, "users.json"), "utf8"));
  check(seededUsers.users[0].hash.startsWith("$argon2id$v=19$m=65536,t=3,p=1$"), "login rehashes the low-iteration PBKDF2 record to Argon2id");
  check(!existsSync(path.join(seedDir, "users.json.tmp")) && !existsSync(path.join(seedDir, "sessions.json.tmp")), "rehash and session saves are atomic (no .tmp left)");
  await waitFor(() => seedServer.getStdout().includes("chat: password record rehashed for olduser"), "rehash is logged");
  check(true, "rehash-on-login is logged");
  const secondLogin = await loginUser(seedBase, "olduser", "legacy-password-7", "198.51.100.55");
  check(secondLogin.res.status === 303, "account still logs in with the new hash");
  const legacyXss = await loginUser(seedBase, xssName, "legacy-password-7", "198.51.100.56");
  check(legacyXss.res.status === 303, "seeded legacy account with a script-tag name can log in");
  const legacyCookie = sessionCookieOf(legacyXss.res);
  const legacyHome = await fetch(seedBase + "/", { headers: { cookie: legacyCookie.pair } }).then((r) => r.text());
  check(legacyHome.includes("Signed in as <b>&lt;script&gt;alert(1)&lt;/script&gt;</b>"), "legacy username with a script tag is rendered HTML-escaped in the account bar");
  check(!legacyHome.includes("<script>alert(1)</script>"), "legacy script-tag username never appears raw on the chat page");
  console.log(`rehash-on-login: legacy PBKDF2 record login took ${rehashMs} ms and stored hash now starts with $argon2id$v=19$m=65536,t=3,p=1$; legacy <script> username rendered escaped`);

  if (checks !== EXPECTED_SUITE_CHECKS["auth"]) { console.error(`auth: check count ${checks} does not match scripts/doc_counts.mjs=${EXPECTED_SUITE_CHECKS["auth"]}`); process.exit(1); }
  console.log(`auth tests passed: ${checks} checks`);
} finally {
  for (const server of servers) await killHard(server);
  rmSync(dir, { recursive: true, force: true });
}
process.exit(0);
