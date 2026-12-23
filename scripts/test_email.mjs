#!/usr/bin/env node
// Email verification, password reset, change-email and RSA DKIM mail tests (v0.55).
// Runs the chat server with the file mail transport (no real mail account):
// signup -> verify -> change email -> forgot -> reset -> login, plus
// enumeration, CSRF, single-use tokens, shared rate limits, masked logs and
// the mode-600 TOTP key file.
// Run from the repository root: npm --prefix compiler run test:email

import { spawn, spawnSync } from "node:child_process";
import net from "node:net";
import path from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";
import { existsSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { constants as cryptoConstants, createHash, createPublicKey, generateKeyPairSync, verify as cryptoVerify } from "node:crypto";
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

async function waitFor(fn, label, timeout = 10000) {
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

const dir = mkdtempSync(path.join(tmpdir(), "velith-email-"));
const exe = path.join(dir, "chat-server");
const dataDir = path.join(dir, "data");
const mailFile = path.join(dir, "mail.log");
const port = await freePort();
const base = `http://127.0.0.1:${port}`;
let server = null;
const mailText = () => (existsSync(mailFile) ? readFileSync(mailFile, "utf8") : "");
const users = () => JSON.parse(readFileSync(path.join(dataDir, "users.json"), "utf8"));
const mask = (email) => email[0] + "***@" + email.split("@")[1];
function lastToken(kind, email) {
  const all = mailText();
  const re = new RegExp("https?://[^\\s]+/" + kind + "\\?token=([A-Za-z0-9_-]{43})", "g");
  let m;
  let token = "";
  let pos = 0;
  while ((m = re.exec(all)) !== null) {
    token = m[1];
    pos = m.index;
  }
  return { token, pos };
}
function mailFor(email) {
  const all = mailText();
  const chunks = all.split("--- velith smtp file message ---").filter((c) => c.trim().length > 0);
  return chunks.filter((c) => c.includes("To: " + email + "\r\n"));
}

try {
  const build = spawnSync(process.execPath, [cli, "build", "examples/chat-server/main.vel", "-o", exe], { cwd: root, encoding: "utf8" });
  check(build.status === 0 && existsSync(exe), "chat server compiles: " + (build.stderr || ""));
  const dkimKey = path.join(dir, "dkim.key");
  const dkimGen = spawnSync(process.execPath, [cli, "dkim-key", "--domain", "example.com", "--selector", "velith", "--key", dkimKey], { cwd: root, encoding: "utf8" });
  check(dkimGen.status === 0 && existsSync(dkimKey), "dkim-key generates a signing key for the mail suite");
  server = await startChat(
    exe,
    [
      "--port", String(port), "--data", dataDir, "--mail-transport", "file",
      "--mail-file", mailFile, "--base-url", base, "--smtp-from", "no-reply@example.com",
      "--dkim-key", dkimKey, "--dkim-domain", "example.com", "--dkim-selector", "velith",
    ],
    port,
  );
  await waitFor(() => existsSync(path.join(dataDir, "totp.key")), "totp key file");
  const keyPath = path.join(dataDir, "totp.key");
  const keyMode = statSync(keyPath).mode & 0o777;
  const keyHex = readFileSync(keyPath, "utf8").trim();
  check(keyMode === 0o600, "TOTP key file is mode 600");
  check(/^[0-9a-f]{64}$/.test(keyHex), "TOTP key file holds 32 random bytes as hex");
  check(server.getStdout().includes("mail transport=file"), "server starts with the file mail transport");

  const ipA = "198.51.100.101";
  const ipB = "198.51.100.102";

  // ---- Signup form and email validation ----
  let f = await getForm(base, "/signup", ipA);
  check(f.status === 200 && f.html.includes('name="email"') && f.html.includes('type="email"'), "signup form collects an email address");
  let r = await postRaw(base, "/signup", formBody(f.csrf, { username: "alice", password: "correct horse battery" }), ipA, f.cookie);
  check(r.status === 400, "signup without email is refused");
  r = await postRaw(base, "/signup", formBody(f.csrf, { username: "alice", email: "not-an-email", password: "correct horse battery" }), ipA, f.cookie);
  check(r.status === 400 && (await r.text()).includes("valid email"), "signup with bad email is refused");
  r = await postRaw(base, "/signup", formBody(f.csrf, { username: "alice", email: "Alice@Example.COM", password: "correct horse battery" }), ipA, f.cookie);
  const signupHtml = await r.text();
  check(r.status === 200 && signupHtml.includes("If that username is free"), "signup with email is accepted with the generic answer");
  console.log("cycle signup: POST /signup -> 200 generic answer, account alice unverified, mail sent to a***@example.com");
  let u = users();
  let alice = u.users.find((x) => x.username === "alice");
  check(!!alice && alice.email === "alice@example.com", "email is stored lowercased");
  check(alice.email_verified === false && alice.pending_email === "", "new account starts unverified");
  check(!JSON.stringify(u).includes("correct horse battery"), "users.json has no plaintext password");
  check(!JSON.stringify(u).includes("verify-email?token="), "users.json stores no verification token");
  check(u.version === 5, "users.json version is 5");
  check(mailText().includes("To: alice@example.com\r\n"), "verification mail goes to the stored address");
  const vmail = mailFor("alice@example.com")[0] || "";
  check(vmail.includes("From: no-reply@example.com\r\n") && vmail.includes("Subject: Verify your Velith email\r\n"), "verification mail has From and Subject headers");
  check(vmail.includes("MIME-Version: 1.0\r\n") && vmail.includes("Content-Type: text/plain; charset=utf-8\r\n"), "verification mail has MIME and UTF-8 text headers");
  check(vmail.includes("DKIM-Signature: v=1; a=ed25519-sha256; c=relaxed/relaxed; d=example.com; s=velith; h=from:to:subject:date:message-id:content-type; bh="), "verification mail is signed with ed25519-sha256 DKIM");
  check(/DKIM-Signature:.*; b=[A-Za-z0-9+/=]{86}==\r\nFrom: no-reply@example.com/.test(vmail), "DKIM-Signature is inserted before From with a 64-byte signature");
  check(!existsSync(path.join(dataDir, "suppression.json")), "no suppression list is written for normal accepted mail");
  check(/\r\nDate: /.test(vmail) && /\r\nMessage-ID: </.test(vmail), "verification mail has Date and Message-ID headers");
  const verify1 = lastToken("verify-email", "alice@example.com");

  // ---- Log in before verify; account shows verify state ----
  f = await getForm(base, "/login", ipA);
  check(f.html.includes('href="/forgot"'), "login page links to /forgot");
  r = await postRaw(base, "/login", formBody(f.csrf, { username: "alice", password: "correct horse battery" }), ipA, f.cookie);
  check(r.status === 303, "unverified account can log in");
  let session = cookieNamed(r.headers.getSetCookie(), "velith_session");
  let account = await getForm(base, "/account", ipA, session);
  check(account.status === 200 && account.html.includes("Verify your email.") && account.html.includes('action="/verify-email"') === false, "account page shows a verify-your-email state");
  check(account.html.includes('action="/account/email/resend"') && account.html.includes('action="/account/email"'), "account page has resend and change-email forms");
  check(!account.html.includes("<script") && !/ style="/.test(account.html), "account page has no inline script or style");

  // ---- GET verify link does not consume; POST with CSRF does ----
  const gv = await getForm(base, "/verify-email?token=" + verify1.token, ipA);
  check(gv.status === 200 && gv.html.includes('action="/verify-email"') && gv.html.includes('name="token" value="' + verify1.token + '"'), "verify GET renders a confirm page with the token");
  check(gv.html.includes("Mail scanners") && !gv.html.includes("<script"), "confirm page explains scanner safety and uses no inline script");
  check(gv.csrf.length === 43 && gv.html.includes('name="csrf_token" value="' + gv.csrf + '"'), "confirm page has a CSRF-protected POST form");
  check(users().users.find((x) => x.username === "alice").email_verified === false, "GET verify link does not consume the token or verify");
  r = await postRaw(base, "/verify-email", "token=" + encodeURIComponent(verify1.token), ipA, gv.cookie);
  check(r.status === 403, "verify POST without CSRF gets 403");
  check(users().users.find((x) => x.username === "alice").email_verified === false, "failed verify POST changes nothing");
  r = await postRaw(base, "/verify-email", formBody(gv.csrf, { token: verify1.token }), ipA, gv.cookie);
  check(r.status === 200 && (await r.text()).includes("Email verified"), "verify POST with CSRF marks the email verified");
  console.log("cycle verify: GET /verify-email?token=... -> 200 confirm page (not consumed); POST -> 200 email verified; reuse -> 400");
  check(users().users.find((x) => x.username === "alice").email_verified === true, "users.json records email_verified true");
  r = await postRaw(base, "/verify-email", formBody(gv.csrf, { token: verify1.token }), ipA, gv.cookie);
  check(r.status === 400, "verification token is single use");
  r = await getForm(base, "/verify-email?token=" + verify1.token, ipA);
  check(r.status === 400 && r.html.includes("invalid or expired"), "used verification link is refused");

  // ---- Change email: pending only, old verification invalidated, new link ----
  const beforeChange = mailText().length;
  const changeForm = await getForm(base, "/account", ipA, session);
  r = await postRaw(base, "/account/email", formBody(changeForm.csrf, { email: "bad@" }), ipA, session);
  check(r.status === 400, "invalid new email is refused");
  r = await postRaw(base, "/account/email", formBody(changeForm.csrf, { email: "Alice.New@Example.COM" }), ipA, session);
  check(r.status === 200 && (await r.text()).includes("Check your new address"), "change email accepts a valid new address");
  alice = users().users.find((x) => x.username === "alice");
  check(alice.email === "alice@example.com" && alice.pending_email === "alice.new@example.com", "new address is pending and does not take effect yet");
  check(alice.email_verified === false, "requesting a new email invalidates the old verification");
  const changeMail = mailText().slice(beforeChange);
  check(changeMail.includes("To: alice.new@example.com\r\n"), "verification mail goes to the new address");
  const verifyNew = lastToken("verify-email", "alice.new@example.com");
  r = await getForm(base, "/verify-email?token=" + verifyNew.token, ipA);
  check(r.status === 200, "new address confirm page renders");
  r = await postRaw(base, "/verify-email", formBody(r.csrf, { token: verifyNew.token }), ipA, r.cookie);
  check(r.status === 200, "confirming the new address succeeds");
  alice = users().users.find((x) => x.username === "alice");
  check(alice.email === "alice.new@example.com" && alice.pending_email === "" && alice.email_verified === true, "new address takes effect only after verification");
  const pendingMail = mailFor("alice.new@example.com")[0] || "";
  check(pendingMail.includes("new email address"), "change-email mail says it is a new address");

  // ---- Resend is rate limited ----
  f = await getForm(base, "/signup", ipB);
  r = await postRaw(base, "/signup", formBody(f.csrf, { username: "resender", email: "r@example.com", password: "resend pass 123" }), ipB, f.cookie);
  check(r.status === 200, "second signup for resend test succeeds");
  f = await getForm(base, "/login", ipB);
  r = await postRaw(base, "/login", formBody(f.csrf, { username: "resender", password: "resend pass 123" }), ipB, f.cookie);
  const resenderSession = cookieNamed(r.headers.getSetCookie(), "velith_session");
  const beforeResend = mailText().length;
  let resendStatus = 0;
  let retryAfter = "";
  for (let i = 1; i <= 4; i++) {
    const rf = await getForm(base, "/account", ipB, resenderSession);
    r = await postRaw(base, "/account/email/resend", formBody(rf.csrf, {}), ipB, resenderSession);
    resendStatus = r.status;
    if (i <= 3) check(r.status === 200, `resend ${i} is allowed`);
    else {
      retryAfter = r.headers.get("retry-after") || "";
      check(r.status === 429 && /^\d+$/.test(retryAfter), "fourth resend is rate limited with 429 and Retry-After");
    }
  }
  check(resendStatus === 429 && (mailText().length - beforeResend) > 0, "allowed resends wrote verification mail");

  // ---- Forgot: generic answer, no enumeration, shared rate limit ----
  f = await getForm(base, "/forgot", ipA);
  check(f.status === 200 && f.html.includes('action="/forgot"') && f.html.includes('name="username"'), "GET /forgot renders the form");
  r = await postRaw(base, "/forgot", "username=alice", ipA, f.cookie);
  check(r.status === 403, "forgot POST without CSRF gets 403");
  const beforeUnknown = mailText().length;
  f = await getForm(base, "/forgot", ipB);
  r = await postRaw(base, "/forgot", formBody(f.csrf, { username: "nosuchuser" }), ipB, f.cookie);
  const unknownHtml = await r.text();
  check(r.status === 200 && unknownHtml.includes("If that username has an account with an email"), "forgot for unknown username gives the generic answer");
  check(mailText().length === beforeUnknown, "forgot for unknown username sends no mail");
  const forgetIp = "198.51.100.103";
  const beforeResetMail = mailText().length;
  let forgetStatus = 0;
  for (let i = 1; i <= 6; i++) {
    const ff = await getForm(base, "/forgot", forgetIp);
    r = await postRaw(base, "/forgot", formBody(ff.csrf, { username: "alice" }), forgetIp, ff.cookie);
    forgetStatus = r.status;
    const html = await r.text();
    if (i === 1) {
      check(r.status === 200 && html.includes("If that username has an account with an email"), "forgot for known username gives the same generic answer");
    }
    if (i < 6) check(r.status === 200, `forgot attempt ${i} is allowed`);
    else {
      retryAfter = r.headers.get("retry-after") || "";
      check(r.status === 429 && /^\d+$/.test(retryAfter), "sixth forgot attempt is rate limited with 429 and Retry-After");
    }
  }
  check(forgetStatus === 429 && mailText().length > beforeResetMail, "known-account forgot attempts wrote reset mail");

  // ---- Reset: CSRF, password rules, single use, revokes sessions, rotates CSRF ----
  const resetMail = mailFor("alice.new@example.com").filter((m) => m.includes("/reset?token=")).pop() || "";
  const resetTokenMatch = resetMail.match(/\/reset\?token=([A-Za-z0-9_-]{43})/);
  check(!!resetTokenMatch, "reset mail has a 60-minute reset link");
  const resetToken = resetTokenMatch ? resetTokenMatch[1] : "";
  check(resetMail.includes("expires in 60 minutes"), "reset mail states the 60-minute expiry");
  f = await getForm(base, "/reset?token=" + resetToken, ipA);
  check(f.status === 200 && f.html.includes('action="/reset"') && f.html.includes('name="new_password"'), "GET reset renders the new-password form");
  const oldGuestCookie = f.cookie;
  const oldSessionStill = await fetch(base + "/account", { redirect: "manual", headers: { "x-forwarded-for": ipA, cookie: session } });
  check(oldSessionStill.status === 200, "existing session still works before the reset runs");
  r = await postRaw(base, "/reset", "token=" + encodeURIComponent(resetToken) + "&new_password=reset+pass+456&confirm_password=reset+pass+456", ipA, f.cookie);
  check(r.status === 403, "reset POST without CSRF gets 403");
  r = await postRaw(base, "/reset", formBody(f.csrf, { token: resetToken, new_password: "short", confirm_password: "short" }), ipA, f.cookie);
  check(r.status === 400, "reset refuses a short password");
  r = await postRaw(base, "/reset", formBody(f.csrf, { token: resetToken, new_password: "reset pass 456", confirm_password: "different 789" }), ipA, f.cookie);
  check(r.status === 400, "reset refuses mismatched passwords");
  const beforeResetUsers = users();
  check(beforeResetUsers.users.find((x) => x.username === "alice").hash === alice.hash, "failed reset attempts do not change the password");
  r = await postRaw(base, "/reset", formBody(f.csrf, { token: resetToken, new_password: "reset pass 456", confirm_password: "reset pass 456" }), ipA, f.cookie);
  const resetHtml = await r.text();
  check(r.status === 200 && resetHtml.includes("Your password is updated"), "reset POST changes the password");
  console.log("cycle forgot: POST /forgot -> 200 generic answer (unknown username too, no mail); 6th attempt -> 429");
  console.log("cycle reset: GET /reset?token=... -> 200; POST /reset -> 200 password updated (Argon2id), CSRF rotated, reset token single use");
  alice = users().users.find((x) => x.username === "alice");
  check(/^\$argon2id\$v=19\$m=65536,t=3,p=1\$/.test(alice.hash), "new password is hashed with Argon2id");
  const rotatedCookie = cookieNamed(r.headers.getSetCookie(), "velith_session");
  check(rotatedCookie.startsWith("velith_session=") && rotatedCookie !== oldGuestCookie, "reset rotates the form CSRF token in a fresh guest session");
  const afterOld = await fetch(base + "/account", { redirect: "manual", headers: { "x-forwarded-for": ipA, cookie: session } });
  check(afterOld.status === 303 && afterOld.headers.get("location") === "/login", "reset revokes every older session");
  const afterResetForm = await getForm(base, "/forgot", ipA);
  check(afterResetForm.csrf !== f.csrf, "new form session has a fresh CSRF token");
  r = await postRaw(base, "/reset", formBody(afterResetForm.csrf, { token: resetToken, new_password: "another pass 999", confirm_password: "another pass 999" }), ipA, afterResetForm.cookie);
  check(r.status === 400, "reset token is single use");
  f = await getForm(base, "/login", ipA);
  r = await postRaw(base, "/login", formBody(f.csrf, { username: "alice", password: "correct horse battery" }), ipA, f.cookie);
  check(r.status === 401, "old password no longer logs in");
  f = await getForm(base, "/login", ipA);
  r = await postRaw(base, "/login", formBody(f.csrf, { username: "alice", password: "reset pass 456" }), ipA, f.cookie);
  check(r.status === 303, "new password logs in");
  console.log("cycle login: old password -> 401; new password -> 303 /; old session -> 303 /login; account shows verified alice.new@example.com");
  session = cookieNamed(r.headers.getSetCookie(), "velith_session");
  account = await getForm(base, "/account", ipA, session);
  check(account.status === 200 && account.html.includes("verified") && account.html.includes("alice.new@example.com"), "account page shows the verified new address");

  // ---- Logs: no tokens, passwords or full emails; masked addresses ----
  const logs = server.getStdout() + server.getStderr();
  check(!logs.includes(verify1.token) && !logs.includes(verifyNew.token) && !logs.includes(resetToken), "logs contain no verification or reset tokens");
  check(!logs.includes("correct horse battery") && !logs.includes("reset pass 456"), "logs contain no passwords");
  check(!logs.includes("alice@example.com") && !logs.includes("alice.new@example.com"), "logs do not contain full email addresses");
  check(logs.includes("a***@example.com") && logs.includes("a***@example.com"), "logs mask email addresses");
  check(logs.includes("chat: password reset completed user=alice"), "reset completion is logged");
  check(logs.includes("chat: email verified user=alice"), "email verification is logged");
  check(!logs.includes(keyHex), "logs never contain the TOTP key");
  const allChunks = mailText().split("--- velith smtp file message ---").filter((c) => c.trim().length > 0);
  check(allChunks.length >= 5 && allChunks.every((c) => c.includes("DKIM-Signature: v=1; a=ed25519-sha256; c=relaxed/relaxed; d=example.com; s=velith;")), "every outgoing mail message in the cycle is DKIM signed");
  check(!readFileSync(path.join(dataDir, "audit.jsonl"), "utf8").includes("dkim_sign_failed"), "no DKIM failure audit entry in the normal cycle");

  // ---- RSA DKIM key in the mail suite: a=rsa-sha256 selected from key type ----
  await killHard(server);
  server = null;
  const rsaDir = path.join(dir, "rsa");
  const rsaMail = path.join(rsaDir, "mail.log");
  const rsaPort = await freePort();
  const rsaPair = generateKeyPairSync("rsa", { modulusLength: 2048 });
  const rsaKey = path.join(dir, "rsa-dkim.pem");
  writeFileSync(rsaKey, rsaPair.privateKey.export({ type: "pkcs8", format: "pem" }).toString());
  server = await startChat(
    exe,
    [
      "--port", String(rsaPort), "--data", rsaDir, "--mail-transport", "file",
      "--mail-file", rsaMail, "--base-url", "http://127.0.0.1:" + rsaPort, "--smtp-from", "no-reply@example.com",
      "--allow-unverified-chat", "--dkim-key", rsaKey, "--dkim-domain", "example.com", "--dkim-selector", "velith",
    ],
    rsaPort,
  );
  const rsaBase = "http://127.0.0.1:" + rsaPort;
  const rf = await getForm(rsaBase, "/signup", "198.51.100.140");
  const rr = await postRaw(rsaBase, "/signup", formBody(rf.csrf, { username: "rsauser", email: "rsauser@example.com", password: "rsa mail pass 123" }), "198.51.100.140", rf.cookie);
  check(rr.status === 200, "RSA mail signup accepted");
  await waitFor(() => existsSync(rsaMail) && readFileSync(rsaMail, "utf8").includes("To: rsauser@example.com\r\n"), "RSA verification mail written");
  const rsaMsg = readFileSync(rsaMail, "utf8").split("--- velith smtp file message ---").find((c) => c.includes("To: rsauser@example.com")) || "";
  check(rsaMsg.includes("DKIM-Signature: v=1; a=rsa-sha256; c=relaxed/relaxed; d=example.com; s=velith; h=from:to:subject:date:message-id:content-type; bh="), "RSA DKIM key signs outgoing verification mail with a=rsa-sha256");
  // Independent Node check of the RSA DKIM signature (relaxed/relaxed, simple header set).
  const canonH = (field) => {
    const colon = field.indexOf(":");
    const name = field.slice(0, colon).trim().toLowerCase();
    let out = "";
    let pending = false;
    for (const ch of field.slice(colon + 1)) {
      if (ch === " " || ch === "\t" || ch === "\r" || ch === "\n") {
        if (ch === " " || ch === "\t") pending = true;
      } else {
        if (pending && out.length > 0) out += " ";
        pending = false;
        out += ch;
      }
    }
    return name + ":" + out;
  };
  const canonB = (body) => {
    const out = body.replace(/\r\n/g, "\n").replace(/\n/g, "\r\n").split("\r\n").map((l) => l.replace(/[ \t]+$/g, "").replace(/[ \t]+/g, " "));
    while (out.length > 0 && out[out.length - 1] === "") out.pop();
    return out.length === 0 ? "" : out.join("\r\n") + "\r\n";
  };
  const rsaClean = rsaMsg.replace(/^\n/, "");
  const hp = rsaClean.indexOf("\r\n\r\n");
  const hdrText = rsaClean.slice(0, hp);
  const bodyText = rsaClean.slice(hp + 4);
  const fields = [];
  for (const line of hdrText.split("\r\n")) {
    if (line.startsWith(" ") || line.startsWith("\t")) fields[fields.length - 1] += "\r\n" + line;
    else fields.push(line);
  }
  const dk = fields.find((f) => f.toLowerCase().startsWith("dkim-signature:"));
  const tags = {};
  for (const part of dk.slice(dk.indexOf(":") + 1).split(";")) {
    const eq = part.indexOf("=");
    if (eq > 0) tags[part.slice(0, eq).trim().toLowerCase()] = part.slice(eq + 1).trim();
  }
  const bh = createHash("sha256").update(canonB(bodyText), "binary").digest("base64");
  const used = new Set();
  let signedData = "";
  for (const want of tags.h.split(":")) {
    for (let i = fields.length - 1; i >= 0; i--) {
      if (used.has(i)) continue;
      if (fields[i].slice(0, fields[i].indexOf(":")).trim().toLowerCase() === want) {
        used.add(i);
        signedData += canonH(fields[i]) + "\r\n";
        break;
      }
    }
  }
  signedData += canonH(dk.slice(0, dk.lastIndexOf("b=") + 2));
  const rsaOk = bh === tags.bh && cryptoVerify("sha256", Buffer.from(signedData, "binary"), { key: rsaPair.publicKey, padding: cryptoConstants.RSA_PKCS1_PADDING }, Buffer.from(tags.b, "base64"));
  check(rsaOk === true, "independent Node crypto.verify accepts the RSA DKIM signature on verification mail");
  await killHard(server);
  server = null;

  const summary = "email: " + checks + " checks; cycle signup 200 -> verify GET 200 -> verify POST 200 -> change email 200 -> forgot 200 -> reset GET 200 -> reset POST 200 -> login 303 with file transport; enumeration, CSRF, single-use tokens, rate limits, masked logs, mode-600 key and RSA DKIM mail verified";
  console.log(summary);
} finally {
  if (server) await killHard(server);
  rmSync(dir, { recursive: true, force: true });
}
