#!/usr/bin/env node
import { EXPECTED_SUITE_CHECKS } from "./doc_counts.mjs";
// v0.57 rendered-page claim guard: renders every chat-server page (public,
// account, 2FA setup and enrolled, passkeys, admin, audit, mailq, suppression)
// from a real process and fails when a banned stale phrase appears, naming the
// page and the phrase. Also checks CLI help text, chat-server source strings,
// and docs HTML/spec pages for the same banned phrases.
// Run from the repository root: node scripts/test_claims.mjs
import { spawn, spawnSync } from "node:child_process";
import { createHmac } from "node:crypto";
import net from "node:net";
import path from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";
import { mkdtempSync, readdirSync, readFileSync, rmSync } from "node:fs";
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

const BANNED = [
  "no email verification",
  "no password reset",
  "no account recovery",
  "no passkeys",
  "no suppression list",
  "no DKIM signing",
];

function bannedIn(text) {
  const low = text.toLowerCase();
  return BANNED.filter((phrase) => low.includes(phrase));
}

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
      reject(new Error(`chat server did not start\n${stdout}\n${stderr}`));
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
      reject(new Error(`chat server exited early (${code}/${signal})\n${stdout}\n${stderr}`));
    });
  });
}

async function getForm(base, urlPath, ip, cookie = "") {
  const res = await fetch(base + urlPath, {
    redirect: "manual",
    headers: { "x-forwarded-for": ip, "user-agent": "Mozilla/5.0 Firefox/128.0", ...(cookie ? { cookie } : {}) },
  });
  const html = await res.text();
  const match = html.match(/name="csrf_token" value="([^"]+)"/);
  const set = res.headers.getSetCookie();
  return { status: res.status, html, csrf: match ? match[1] : "", cookie: set.length ? set[0].split(";")[0] : cookie };
}

async function postRaw(base, urlPath, body, ip, cookie = "") {
  return fetch(base + urlPath, {
    method: "POST",
    redirect: "manual",
    headers: { "content-type": "application/x-www-form-urlencoded", "x-forwarded-for": ip, "user-agent": "Mozilla/5.0 Firefox/128.0", ...(cookie ? { cookie } : {}) },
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

const dir = mkdtempSync(path.join(tmpdir(), "velith-claims-"));
const exe = path.join(dir, "chat-claims");
const dataDir = path.join(dir, "data");
let server;
let failed = 0;
try {
  const build = spawnSync(process.execPath, [cli, "build", path.join(root, "examples/chat-server/main.vel"), "-o", exe], { cwd: root, encoding: "utf8" });
  assert.equal(build.status, 0, "build chat server: " + build.stderr);
  const port = await freePort();
  server = await startChat(exe, ["--port", String(port), "--data", dataDir, "--admin", "boss", "--allow-unverified-chat"], port);
  const base = `http://127.0.0.1:${port}`;
  const ip = "198.51.100.40";

  // Signup + login as admin boss.
  const su = await getForm(base, "/signup", ip);
  let r = await postRaw(base, "/signup", formBody(su.csrf, { username: "boss", email: "boss@example.com", password: "correct-horse-1" }), ip, su.cookie);
  await r.text();
  const li = await getForm(base, "/login", ip);
  r = await postRaw(base, "/login", formBody(li.csrf, { username: "boss", password: "correct-horse-1" }), ip, li.cookie);
  await r.text();
  const session = cookieNamed(r.headers.getSetCookie(), "velith_session");
  check(session.length > 0, "admin login gives a session cookie");

  // Verify the admin email from the local file mail transport so account
  // actions that require a verified address can run.
  const mailText = readFileSync(path.join(dataDir, "mail.log"), "utf8");
  let verifyToken = "";
  for (const m of mailText.matchAll(/\/verify-email\?token=([A-Za-z0-9_-]+)/g)) verifyToken = m[1];
  check(verifyToken.length > 0, "signup mailed a verification token to the file transport");
  const vf = await getForm(base, "/verify-email?token=" + verifyToken, ip);
  const vr = await postRaw(base, "/verify-email", formBody(vf.csrf, { token: verifyToken }), ip, vf.cookie);
  await vr.text();
  check(vr.status === 200, "admin email verified");

  const rendered = [];
  async function render(label, urlPath, cookie = "") {
    const page = await getForm(base, urlPath, ip, cookie);
    rendered.push({ label, html: page.html });
    for (const phrase of bannedIn(page.html)) {
      failed++;
      console.error(`FAIL rendered page ${label} (${urlPath}): banned phrase "${phrase}"`);
    }
    return page;
  }

  // Public pages.
  await render("chat index", "/");
  await render("signup page", "/signup");
  await render("login page", "/login");
  await render("forgot page", "/forgot");
  await render("passkey sign-in page", "/login/passkey");
  // Signed-in account and admin pages.
  const account = await render("account page", "/account", session);
  check(account.status === 200 && account.html.includes("/account/2fa"), "account page links 2FA");
  const passkeys = await render("passkeys page", "/account/passkeys", session);
  check(passkeys.status === 200 && passkeys.html.includes("Passkeys: boss"), "passkeys page renders");
  check(passkeys.html.includes("Account recovery uses email password reset"), "passkeys page states current recovery paths");
  const twofaSetup = await render("2FA setup page", "/account/2fa", session);
  check(twofaSetup.status === 200 && twofaSetup.html.includes("Set up an authenticator app"), "2FA setup page renders");
  check(twofaSetup.html.includes("Password reset by email and passkey sign-in exist"), "2FA setup page states current recovery paths");
  await render("sessions page", "/account/sessions", session);
  const admin = await render("admin page", "/admin", session);
  check(admin.status === 200 && admin.html.includes("Email verification, password reset by email, passkey sign-in"), "admin page states what exists now");
  check(admin.html.includes("no appeal flow"), "admin page keeps the true remaining limit");
  const audit = await render("admin audit page", "/admin/audit", session);
  check(audit.status === 200 && audit.html.includes("hash chain"), "admin audit page states hash chain limit");
  const mailq = await render("admin mailq page", "/admin/mailq", session);
  check(mailq.status === 200, "admin mailq page renders");
  const suppression = await render("admin suppression page", "/admin/suppression", session);
  check(suppression.status === 200, "admin suppression page renders");

  // Enable TOTP so the enrolled 2FA page renders too.
  const secret = (twofaSetup.html.match(/Secret: <code>([A-Z2-7]+)<\/code>/) || [])[1] || "";
  check(secret.length === 32, "2FA setup page shows an authenticator secret");
  if (secret.length === 32) {
    const step = Math.floor(Date.now() / 30000);
    const enable = await postRaw(base, "/account/2fa", formBody(twofaSetup.csrf, { code: totpAtStep(secret, step) }), ip, session);
    const enableHtml = await enable.text();
    check(enable.status === 200 && enableHtml.includes("Recovery codes") && enableHtml.includes("Two-factor authentication is on."), "2FA can be enrolled from the page");
    check(bannedIn(enableHtml).length === 0, "recovery codes page has no banned phrases");
    const enabledPage = await render("2FA enrolled page", "/account/2fa", session);
    check(enabledPage.html.includes("Recovery codes work once each"), "2FA enrolled page states current recovery paths");
  }

  check(rendered.length >= 13, "rendered at least 13 server pages (got " + rendered.length + ")");
  check(failed === 0, `${failed} rendered page banned-phrase failure(s)`);
  console.log(`rendered pages checked: ${rendered.length}; banned phrases absent (${BANNED.length} phrases, 0 failures)`);

  // Chat-server source must not carry the banned phrases either (covers
  // templates the render pass did not reach).
  const chatSource = readFileSync(path.join(root, "examples/chat-server/main.vel"), "utf8");
  const sourceBad = bannedIn(chatSource);
  check(sourceBad.length === 0, "chat-server source banned phrases: " + sourceBad.join(", "));

  // CLI help text.
  const help = spawnSync(process.execPath, [cli, "--help"], { cwd: root, encoding: "utf8" });
  check(help.status === 0, "CLI --help exits 0");
  const helpBad = bannedIn(help.stdout + help.stderr);
  check(helpBad.length === 0, "CLI help banned phrases: " + helpBad.join(", "));
  check(help.stdout.includes("velith chat-gc"), "CLI help lists chat-gc");
  console.log("CLI help text checked: banned phrases absent");

  // Docs HTML and spec markdown (both spec mirrors).
  let docFiles = 0;
  const docBad = [];
  for (const name of readdirSync(path.join(root, "docs")).filter((f) => f.endsWith(".html"))) {
    const p = path.join("docs", name);
    docFiles++;
    for (const phrase of bannedIn(readFileSync(path.join(root, p), "utf8"))) docBad.push(`${p}: ${phrase}`);
  }
  for (const specDir of ["docs/spec", "docs/docs/spec"]) {
    for (const name of readdirSync(path.join(root, specDir)).filter((f) => f.endsWith(".md"))) {
      const p = path.join(specDir, name);
      docFiles++;
      for (const phrase of bannedIn(readFileSync(path.join(root, p), "utf8"))) docBad.push(`${p}: ${phrase}`);
    }
  }
  check(docBad.length === 0, "docs banned phrases: " + docBad.join("; "));
  console.log(`docs files checked: ${docFiles}; banned phrases absent`);
  if (checks !== EXPECTED_SUITE_CHECKS["claims"]) { console.error(`claims: check count ${checks} does not match scripts/doc_counts.mjs=${EXPECTED_SUITE_CHECKS["claims"]}`); process.exit(1); }
  console.log(`claims tests passed: ${checks} checks (${rendered.length} rendered pages, ${BANNED.length} banned phrases)`);
} catch (e) {
  console.error(e instanceof Error ? e.message : String(e));
  process.exitCode = 1;
} finally {
  if (server) {
    try {
      server.child.kill("SIGKILL");
    } catch {}
  }
  await delay(50);
  try {
    rmSync(dir, { recursive: true, force: true });
  } catch {}
}
