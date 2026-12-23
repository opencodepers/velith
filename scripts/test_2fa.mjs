#!/usr/bin/env node
import { EXPECTED_SUITE_CHECKS } from "./doc_counts.mjs";
// Two-factor authentication HTTP flow tests (v0.49).
//   1. Enrol: /account/2fa shows secret and a QR SVG; wrong confirm refused;
//      right confirm enables 2FA, shows 10 recovery codes once and stores only
//      their hashes; users.json keeps an Argon2id password record.
//   2. Two-step login: password gives a short-lived guest pending session with
//      its own cookie (not a logged-in session); wrong code refused; current
//      code succeeds; the same code reused is refused; a recovery code works
//      once and is consumed; clear log lines without secrets.
//   3. Disable requires both password and a current code/recovery code.
//   4. Shared attempt limit: wrong codes count toward the same lockout as
//      passwords, lock at 5 with 429 + Retry-After, clear the pending cookie
//      and block password login while locked.
//   5. Security headers on the new pages and SVG, no inline script/style,
//      CSRF refusal on 2FA POSTs.
// Run from the repository root: npm --prefix compiler run test:2fa

import { spawn, spawnSync } from "node:child_process";
import { createDecipheriv, createHmac } from "node:crypto";
import net from "node:net";
import path from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";
import { existsSync, mkdtempSync, readFileSync, rmSync, statSync, unlinkSync, writeFileSync } from "node:fs";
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

async function waitFor(fn, label, timeout = 30000) {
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

async function postRaw(base, urlPath, body, ip, cookie = "") {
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

async function getForm(base, urlPath, ip, cookie = "") {
  const res = await fetch(base + urlPath, {
    redirect: "manual",
    headers: { "x-forwarded-for": ip, ...(cookie ? { cookie } : {}) },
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
    res,
  };
}

function formBody(csrf, fields) {
  const rest = Object.entries(fields).map(([k, v]) => encodeURIComponent(k) + "=" + encodeURIComponent(v)).join("&");
  return "csrf_token=" + encodeURIComponent(csrf) + (rest ? "&" + rest : "");
}

function cookieNamed(setCookies, name) {
  return setCookies.map((c) => c.split(";")[0]).find((c) => c.startsWith(name + "=")) || "";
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

const dir = mkdtempSync(path.join(tmpdir(), "velith-2fa-"));
const exe = path.join(dir, "chat-server");
const port = await freePort();
let server = null;
try {
  const build = spawnSync(process.execPath, [cli, "build", "examples/chat-server/main.vel", "-o", exe], { cwd: root, encoding: "utf8" });
  check(build.status === 0 && existsSync(exe), "chat server compiles: " + (build.stderr || ""));
  server = await startChat(exe, ["--port", String(port), "--data", dir], port);
  const base = `http://127.0.0.1:${port}`;
  const ipA = "198.51.100.55";
  const ipB = "198.51.100.56";

  // ---- Alice signs up and logs in ----
  let f = await getForm(base, "/signup", ipA);
  let r = await postRaw(base, "/signup", formBody(f.csrf, { username: "alice", email: "alice@example.com", password: "correct horse battery" }), ipA, f.cookie);
  check(r.status === 200, "signup accepted");
  f = await getForm(base, "/login", ipA);
  r = await postRaw(base, "/login", formBody(f.csrf, { username: "alice", email: "alice@example.com", password: "correct horse battery" }), ipA, f.cookie);
  check(r.status === 303 && r.headers.get("location") === "/", "password login without 2FA logs in directly");
  const session = cookieNamed(r.headers.getSetCookie(), "velith_session");
  check(session.startsWith("velith_session="), "login sets session cookie");
  const accountPage = await getForm(base, "/account", ipA, session);
  check(accountPage.status === 200 && accountPage.html.includes('href="/account/2fa"'), "account page links to /account/2fa");

  // ---- Enrol ----
  f = await getForm(base, "/account/2fa", ipA, session);
  check(f.status === 200 && f.html.includes("Set up an authenticator app"), "GET /account/2fa starts enrolment");
  check(!f.html.includes("<script") && !/ style="/.test(f.html), "enrol page has no inline script or style");
  const secMatch = f.html.match(/Secret: <code>([A-Z2-7]+)<\/code>/);
  check(!!secMatch, "enrol page shows the base32 secret");
  const secret = secMatch ? secMatch[1] : "";
  check(secret.length === 32, "TOTP secret is 160 bits (32 base32 chars)");
  const keyPath = path.join(dir, "totp.key");
  check(existsSync(keyPath) && (statSync(keyPath).mode & 0o777) === 0o600, "TOTP key file exists with mode 600");
  const keyHex = readFileSync(keyPath, "utf8").trim();
  check(/^[0-9a-f]{64}$/.test(keyHex), "TOTP key file holds 32 random bytes");
  const pendingUsers = JSON.parse(readFileSync(path.join(dir, "users.json"), "utf8"));
  const alicePending = pendingUsers.users.find((u) => u.username === "alice");
  check(alicePending.totp_pending.startsWith("enc:v1:") && alicePending.totp_pending !== secret, "pending TOTP secret is encrypted in users.json");
  check(!JSON.stringify(pendingUsers).includes(secret), "users.json does not contain the pending plaintext secret");
  function decryptSecret(hex, blob, aad) {
    const raw = Buffer.from(blob.slice(7), "base64");
    const nonce = raw.subarray(0, 12);
    const tag = raw.subarray(raw.length - 16);
    const ct = raw.subarray(12, raw.length - 16);
    const d = createDecipheriv("aes-256-gcm", Buffer.from(hex, "hex"), nonce);
    d.setAAD(Buffer.from(aad));
    d.setAuthTag(tag);
    return Buffer.concat([d.update(ct), d.final()]).toString("utf8");
  }
  const csrfEnrol = f.csrf;
  const qrRes = await fetch(base + "/account/2fa/qr.svg", { headers: { "x-forwarded-for": ipA, cookie: session } });
  const qrSvg = await qrRes.text();
  check(qrRes.status === 200 && (qrRes.headers.get("content-type") || "").includes("image/svg+xml"), "QR route returns image/svg+xml");
  check(qrSvg.startsWith("<svg ") && qrSvg.includes("<path d=\"M") && qrSvg.endsWith("</svg>"), "QR route returns an inline SVG QR image");
  check((qrRes.headers.get("content-security-policy") || "").includes("img-src 'self'"), "QR response carries the strict CSP");
  check(qrRes.headers.get("x-content-type-options") === "nosniff" && qrRes.headers.get("x-frame-options") === "DENY", "QR response carries security headers");
  const anonQr = await fetch(base + "/account/2fa/qr.svg", { headers: { "x-forwarded-for": ipA } });
  check(anonQr.status === 404, "QR route is not available without a session");

  r = await postRaw(base, "/account/2fa", formBody(csrfEnrol, { code: "000000" }), ipA, session);
  check(r.status === 401 && r.headers.getSetCookie().length === 0 ? true : r.status === 401, "wrong confirm code is refused");
  check((await r.text()).includes("Wrong code"), "wrong confirm code shows a clear message");
  const noCsrf = await postRaw(base, "/account/2fa", "code=123456", ipA, session);
  check(noCsrf.status === 403, "confirm without CSRF token gets 403");

  const baseStep = Math.floor(Date.now() / 30000);
  const code1 = totpAtStep(secret, baseStep);
  r = await postRaw(base, "/account/2fa", formBody(csrfEnrol, { code: code1 }), ipA, session);
  const recoveryHtml = await r.text();
  check(r.status === 200 && recoveryHtml.includes("Recovery codes"), "correct confirm code enables 2FA and shows recovery page");
  const codes = [...recoveryHtml.matchAll(/<li><code>([A-Z0-9-]+)<\/code><\/li>/g)].map((m) => m[1]);
  check(codes.length === 10 && codes.every((c) => /^[A-Z2-7]{4}(-[A-Z2-7]{4}){3}$/.test(c)), "recovery page shows 10 single-use codes once");
  check(!recoveryHtml.includes("<script") && !/ style="/.test(recoveryHtml), "recovery page has no inline script or style");
  const users = JSON.parse(readFileSync(path.join(dir, "users.json"), "utf8"));
  const alice = users.users.find((u) => u.username === "alice");
  check(!!alice && /^\$argon2id\$v=19\$m=65536,t=3,p=1\$/.test(alice.hash), "users.json stores an Argon2id password record");
  check(alice.totp_enabled === true && alice.totp_secret.startsWith("enc:v1:") && alice.totp_secret !== secret && alice.totp_pending === "", "users.json stores enabled TOTP state encrypted (not plaintext) and clears pending secret");
  check(!JSON.stringify(users).includes(secret), "users.json does not contain the plaintext TOTP secret");
  check(Array.isArray(alice.recovery_hashes) && alice.recovery_hashes.length === 10 && alice.recovery_hashes.every((h) => /^[0-9a-f]{64}$/.test(h)), "users.json stores 10 recovery hashes only");
  check(!JSON.stringify(users).includes(codes[0]) && alice.recovery_hashes.every((h) => h !== codes[0]), "users.json does not store plaintext recovery codes");
  check(decryptSecret(keyHex, alice.totp_secret, "alice") === secret, "AES-256-GCM decrypt with key file and account AAD recovers the secret");
  let wrongAad = false;
  try {
    decryptSecret(keyHex, alice.totp_secret, "bob");
  } catch {
    wrongAad = true;
  }
  check(wrongAad, "AES-256-GCM AAD binds the secret to the account name");
  check(!server.getStdout().includes(keyHex), "logs never contain the TOTP key");
  await waitFor(() => server.getStdout().includes("chat: 2fa enabled user=alice recovery_codes=10"), "2fa enabled log");
  check(server.getStdout().includes("chat: 2fa enrolment started user=alice") && server.getStdout().includes("chat: 2fa confirm rejected user=alice"), "enrolment and rejected confirm are logged");
  const enabledPage = await getForm(base, "/account/2fa", ipA, session);
  check(enabledPage.status === 200 && enabledPage.html.includes("Two-factor authentication is on") && enabledPage.html.includes("Unused recovery codes: <b>10</b>"), "enabled page shows 10 unused recovery codes");

  // ---- Two-step login ----
  f = await getForm(base, "/login", ipA);
  r = await postRaw(base, "/login", formBody(f.csrf, { username: "alice", email: "alice@example.com", password: "correct horse battery" }), ipA, f.cookie);
  const step2Html = await r.text();
  check(r.status === 200 && step2Html.includes('action="/login/2fa"'), "password login with 2FA returns the code step, not a session");
  const pendingSet = r.headers.getSetCookie();
  const pendingPair = cookieNamed(pendingSet, "velith_2fa");
  check(pendingPair.startsWith("velith_2fa="), "code step sets velith_2fa pending cookie");
  const pendingHeader = pendingSet.find((c) => c.startsWith("velith_2fa=")) || "";
  check(/HttpOnly/.test(pendingHeader) && /SameSite=Lax/.test(pendingHeader), "pending cookie is HttpOnly and SameSite=Lax");
  const pendingToken = pendingPair.slice("velith_2fa=".length);
  const pendingAsSession = await fetch(base + "/account", { redirect: "manual", headers: { "x-forwarded-for": ipA, cookie: "velith_session=" + pendingToken } });
  check(pendingAsSession.status === 303 && pendingAsSession.headers.get("location") === "/login", "pending token is a guest session and cannot open /account as a logged-in session");
  const csrf2 = step2Html.match(/name="csrf_token" value="([^"]+)"/)[1];
  check(!/<script(?![^>]*\bsrc=)/.test(step2Html) && !/ style="/.test(step2Html) && step2Html.includes('src="/passkey.js"'), "code step has no inline script or style and loads only /passkey.js");
  await waitFor(() => server.getStdout().includes("chat: login password ok, 2fa required user=alice"), "password ok 2fa required log");

  r = await postRaw(base, "/login/2fa", "code=" + code1, ipA, pendingPair);
  check(r.status === 403, "code step without CSRF token gets 403");
  r = await postRaw(base, "/login/2fa", formBody(csrf2, { code: "000000" }), ipA, pendingPair);
  check(r.status === 401 && (await r.text()).includes("Wrong code"), "wrong code at the code step is refused");
  await waitFor(() => server.getStdout().includes("chat: login 2fa failed user=alice"), "2fa failed log");
  const code2 = totpAtStep(secret, baseStep + 1);
  r = await postRaw(base, "/login/2fa", formBody(csrf2, { code: code2 }), ipA, pendingPair);
  check(r.status === 303 && r.headers.get("location") === "/", "correct code at the code step logs in");
  const session2 = cookieNamed(r.headers.getSetCookie(), "velith_session");
  const clearPending = r.headers.getSetCookie().find((c) => c.startsWith("velith_2fa=")) || "";
  check(session2.startsWith("velith_session=") && /Max-Age=0/.test(clearPending), "success sets a full session cookie and clears the pending cookie");
  await waitFor(() => server.getStdout().includes("chat: login 2fa ok user=alice mode=totp"), "2fa totp ok log");
  check(server.getStdout().includes("chat: login ok user=alice"), "successful 2FA login logs the final login");
  const acc2 = await getForm(base, "/account", ipA, session2);
  check(acc2.status === 200 && acc2.html.includes("Account: alice"), "session from 2FA login opens the account page");

  // Replay: code2 has already been used for this account.
  f = await getForm(base, "/login", ipA);
  r = await postRaw(base, "/login", formBody(f.csrf, { username: "alice", email: "alice@example.com", password: "correct horse battery" }), ipA, f.cookie);
  const pend2Html = await r.text();
  const pend2 = cookieNamed(r.headers.getSetCookie(), "velith_2fa");
  const csrf3 = pend2Html.match(/name="csrf_token" value="([^"]+)"/)[1];
  r = await postRaw(base, "/login/2fa", formBody(csrf3, { code: code2 }), ipA, pend2);
  check(r.status === 401, "a TOTP code already used for this account is refused (replay protection)");
  // Recovery code works once.
  r = await postRaw(base, "/login/2fa", formBody(csrf3, { code: codes[0] }), ipA, pend2);
  check(r.status === 303, "a recovery code is accepted at the code step");
  await waitFor(() => server.getStdout().includes("chat: login 2fa ok user=alice mode=recovery"), "2fa recovery ok log");
  const usersAfterRecovery = JSON.parse(readFileSync(path.join(dir, "users.json"), "utf8"));
  check(usersAfterRecovery.users.find((u) => u.username === "alice").recovery_hashes.length === 9, "used recovery code is consumed on the server");
  // Reuse the same recovery code.
  f = await getForm(base, "/login", ipA);
  r = await postRaw(base, "/login", formBody(f.csrf, { username: "alice", email: "alice@example.com", password: "correct horse battery" }), ipA, f.cookie);
  const pend3Html = await r.text();
  const pend3 = cookieNamed(r.headers.getSetCookie(), "velith_2fa");
  const csrf4 = pend3Html.match(/name="csrf_token" value="([^"]+)"/)[1];
  r = await postRaw(base, "/login/2fa", formBody(csrf4, { code: codes[0] }), ipA, pend3);
  check(r.status === 401, "the same recovery code is refused a second time");

  // ---- Disable requires both proofs ----
  const enabled2 = await getForm(base, "/account/2fa", ipA, session2);
  const csrfDisable = enabled2.csrf;
  // Capture a valid future-ish TOTP code (not used yet) for disable proof checks.
  const code3 = totpAtStep(secret, baseStep + 1);
  r = await postRaw(base, "/account/2fa/disable", formBody(csrfDisable, { password: "wrong password", code: codes[1] }), ipA, session2);
  check(r.status === 403 && (await r.text()).includes("stays on"), "disable with wrong password is refused even with a valid recovery code");
  r = await postRaw(base, "/account/2fa/disable", formBody(csrfDisable, { password: "correct horse battery", code: "000000" }), ipA, session2);
  check(r.status === 403, "disable with right password but wrong code is refused");
  await waitFor(() => server.getStdout().includes("chat: 2fa disable rejected user=alice"), "2fa disable rejected log");
  const stillEnabled = JSON.parse(readFileSync(path.join(dir, "users.json"), "utf8"));
  check(stillEnabled.users.find((u) => u.username === "alice").totp_enabled === true, "failed disable leaves 2FA enabled");
  r = await postRaw(base, "/account/2fa/disable", formBody(csrfDisable, { password: "correct horse battery", code: codes[1] }), ipA, session2);
  check(r.status === 200 && r.headers.get("content-type")?.includes("text/html") && !r.headers.getSetCookie().length, "disable review");
  const disableHtml = await r.text();
  check(r.status === 200 && disableHtml.includes("Two-factor authentication disabled."), "disable with password and recovery code succeeds");
  await waitFor(() => server.getStdout().includes("chat: 2fa disabled user=alice mode=recovery"), "2fa disabled log");
  const usersDisabled = JSON.parse(readFileSync(path.join(dir, "users.json"), "utf8"));
  const aliceOff = usersDisabled.users.find((u) => u.username === "alice");
  check(aliceOff.totp_enabled === false && aliceOff.totp_secret === "" && aliceOff.totp_pending === "" && aliceOff.totp_last_step === -1 && aliceOff.recovery_hashes.length === 0, "disable clears TOTP secret, step and recovery hashes");
  // Password login is one step again and clears the username failure counter.
  f = await getForm(base, "/login", ipA);
  r = await postRaw(base, "/login", formBody(f.csrf, { username: "alice", email: "alice@example.com", password: "correct horse battery" }), ipA, f.cookie);
  check(r.status === 303, "after disable, password login is one step again");

  // ---- Shared strict attempt limit on the code step (Bob) ----
  const ip = ipB;
  f = await getForm(base, "/signup", ip);
  await postRaw(base, "/signup", formBody(f.csrf, { username: "bob", email: "bob@example.com", password: "bob password 123" }), ip, f.cookie);
  f = await getForm(base, "/login", ip);
  r = await postRaw(base, "/login", formBody(f.csrf, { username: "bob", email: "bob@example.com", password: "bob password 123" }), ip, f.cookie);
  const bobSession = cookieNamed(r.headers.getSetCookie(), "velith_session");
  f = await getForm(base, "/account/2fa", ip, bobSession);
  const bobSecret = f.html.match(/Secret: <code>([A-Z2-7]+)<\/code>/)[1];
  const bobCode = totpAtStep(bobSecret, baseStep);
  r = await postRaw(base, "/account/2fa", formBody(f.csrf, { code: bobCode }), ip, bobSession);
  check(r.status === 200, "bob enrols 2FA");
  f = await getForm(base, "/login", ip);
  r = await postRaw(base, "/login", formBody(f.csrf, { username: "bob", email: "bob@example.com", password: "bob password 123" }), ip, f.cookie);
  const bobStepHtml = await r.text();
  const bobPending = cookieNamed(r.headers.getSetCookie(), "velith_2fa");
  const bobCsrf = bobStepHtml.match(/name="csrf_token" value="([^"]+)"/)[1];
  let lastStatus = 0;
  let lastRetry = "";
  for (let i = 1; i <= 5; i++) {
    r = await postRaw(base, "/login/2fa", formBody(bobCsrf, { code: "000000" }), ip, bobPending);
    lastStatus = r.status;
    if (i < 5) check(r.status === 401, `wrong code ${i} is refused with 401`);
    else {
      lastRetry = r.headers.get("retry-after") || "";
      const cleared = r.headers.getSetCookie().find((c) => c.startsWith("velith_2fa=")) || "";
      check(r.status === 429 && /^\d+$/.test(lastRetry) && /Max-Age=0/.test(cleared), "fifth wrong code locks with 429, Retry-After and clears pending cookie");
    }
  }
  check(lastStatus === 429, "fifth wrong code locks");
  await waitFor(() => server.getStdout().includes("chat: login 2fa locked user=bob"), "2fa locked log");
  // Shared login lock now blocks a fresh password login for the locked username, even from another IP.
  f = await getForm(base, "/login", "198.51.100.57");
  r = await postRaw(base, "/login", formBody(f.csrf, { username: "bob", email: "bob@example.com", password: "bob password 123" }), "198.51.100.57", f.cookie);
  check(r.status === 429 && /^\d+$/.test(r.headers.get("retry-after") || ""), "password login for the locked user/ip gets 429 from the shared login lock");
  await waitFor(() => server.getStdout().includes("chat: login locked ip="), "shared login locked log");

  // ---- Logs never contain secrets, codes or passwords ----
  const logs = server.getStdout() + server.getStderr();
  check(!logs.includes(secret) && !logs.includes(bobSecret), "logs do not contain TOTP secrets");
  check(!logs.includes(codes[0]) && !logs.includes(codes[1]) && !logs.includes(code1) && !logs.includes(code2), "logs do not contain TOTP or recovery codes");
  check(!logs.includes("correct horse battery") && !logs.includes("bob password 123"), "logs do not contain passwords");
  check(!/2fa.*(token|cookie)=/i.test(logs), "logs do not contain pending cookie tokens");

  // ---- Migration: plaintext legacy secret in users.json is encrypted on load ----
  await killHard(server);
  const legacy = JSON.parse(readFileSync(path.join(dir, "users.json"), "utf8"));
  const bobRow = legacy.users.find((u) => u.username === "bob");
  bobRow.totp_secret = bobSecret;
  bobRow.totp_pending = "";
  writeFileSync(path.join(dir, "users.json"), JSON.stringify(legacy, null, 2) + "\n");
  unlinkSync(keyPath);
  server = await startChat(exe, ["--port", String(port), "--data", dir], port);
  await waitFor(() => existsSync(keyPath), "second totp key file");
  const keyHex2 = readFileSync(keyPath, "utf8").trim();
  check(keyHex2 !== keyHex && /^[0-9a-f]{64}$/.test(keyHex2), "deleted key file is regenerated on first run");
  check((statSync(keyPath).mode & 0o777) === 0o600, "regenerated key file is mode 600");
  await waitFor(() => server.getStdout().includes("migrated 1 plaintext TOTP secret(s) to encrypted form"), "migration log");
  const migrated = JSON.parse(readFileSync(path.join(dir, "users.json"), "utf8"));
  const bobMigrated = migrated.users.find((u) => u.username === "bob");
  check(bobMigrated.totp_secret.startsWith("enc:v1:") && bobMigrated.totp_secret !== bobSecret, "plaintext TOTP secret is encrypted on load");
  check(!JSON.stringify(migrated).includes(bobSecret), "users.json no longer contains the plaintext secret after migration");
  check(decryptSecret(keyHex2, bobMigrated.totp_secret, "bob") === bobSecret, "migrated secret decrypts with the new key file and account AAD");
  check(!server.getStdout().includes(keyHex2) && !server.getStdout().includes(bobSecret), "migration logs contain neither key nor secret");

  if (checks !== EXPECTED_SUITE_CHECKS["2fa"]) { console.error(`2fa: check count ${checks} does not match scripts/doc_counts.mjs=${EXPECTED_SUITE_CHECKS["2fa"]}`); process.exit(1); }
  console.log(`2fa: ${checks} checks; enrol, two-step login, replay refusal, single-use recovery, two-proof disable, shared lockout, clear logs, AES-256-GCM at rest and plaintext migration verified`);
} finally {
  if (server) await killHard(server);
  rmSync(dir, { recursive: true, force: true });
}
