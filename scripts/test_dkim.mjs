#!/usr/bin/env node
// v0.55 DKIM (ed25519-sha256 and rsa-sha256 by key type), suppression list
// and deliverability tests.
// Run from the repository root: node scripts/test_dkim.mjs
//
// - velith dkim-key: Ed25519 PKCS#8 key (mode 600), RFC 8463 DNS TXT record
// - pure-Velith std/dkim verifier: good round trips, body canonicalization
//   vectors, and negatives (body byte, header byte, domain, selector, From,
//   other key, unsigned, unsupported algorithm, bad key)
// - independent Node crypto check of the same signature
// - chat server with DKIM over file transport and SMTP; fail closed on missing,
//   unreadable and wrong-type key with clear error + audit
// - suppression list: permanent 5xx SMTP and DSN suppress, transient 4xx does
//   not, future sends skip, queued job is dropped, admin view/clear/CSRF
import { spawn, spawnSync } from "node:child_process";
import net from "node:net";
import path from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";
import {
  constants as cryptoConstants,
  createHash,
  createPrivateKey,
  createPublicKey,
  generateKeyPairSync,
  sign as cryptoSign,
  verify as cryptoVerify,
} from "node:crypto";
import {
  chmodSync,
  existsSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  statSync,
  writeFileSync,
} from "node:fs";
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

async function waitFor(fn, label, timeout = 12000) {
  const start = Date.now();
  while (Date.now() - start < timeout) {
    const value = fn();
    if (value) return value;
    await delay(25);
  }
  throw new Error("timed out waiting for " + label);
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

function stopChat(server) {
  return new Promise((resolve) => {
    const child = server.child;
    if (child.exitCode !== null || child.signalCode !== null) return resolve();
    child.once("exit", () => resolve());
    child.kill("SIGKILL");
  });
}

async function getForm(base, urlPath, ip, cookie = "", ua = "Mozilla/5.0 Firefox/128.0") {
  const res = await fetch(base + urlPath, {
    redirect: "manual",
    headers: { "x-forwarded-for": ip, "user-agent": ua, ...(cookie ? { cookie } : {}) },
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
    location: res.headers.get("location") || "",
  };
}

async function postRaw(base, urlPath, body, ip, cookie = "", ua = "Mozilla/5.0 Firefox/128.0", extraHeaders = {}) {
  return fetch(base + urlPath, {
    method: "POST",
    redirect: "manual",
    headers: {
      "content-type": "application/x-www-form-urlencoded",
      "x-forwarded-for": ip,
      "user-agent": ua,
      ...(cookie ? { cookie } : {}),
      ...extraHeaders,
    },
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

async function signup(base, username, email, password, ip = "198.51.100.60") {
  const f = await getForm(base, "/signup", ip);
  const r = await postRaw(base, "/signup", formBody(f.csrf, { username, email, password }), ip, f.cookie);
  const text = await r.text();
  return { status: r.status, text };
}

async function login(base, username, password, ip = "198.51.100.61") {
  const f = await getForm(base, "/login", ip);
  const r = await postRaw(base, "/login", formBody(f.csrf, { username, password }), ip, f.cookie);
  await r.text();
  return {
    status: r.status,
    session: cookieNamed(r.headers.getSetCookie(), "velith_session"),
    pending: cookieNamed(r.headers.getSetCookie(), "velith_2fa"),
  };
}

function readJson(pathname) {
  return JSON.parse(readFileSync(pathname, "utf8"));
}

// Minimal plaintext SMTP server: rejects hard@ (550) and temp@ (451), accepts
// other recipients. `rejectHard` can be turned off to prove an admin clear
// lets a later send try again.
class TestSmtp {
  constructor() {
    this.rejectHard = true;
    this.messages = [];
    this.rcptLog = [];
    this.sockets = new Set();
    this.server = null;
    this.port = 0;
  }
  async start() {
    this.server = net.createServer((socket) => {
      this.sockets.add(socket);
      socket.on("close", () => this.sockets.delete(socket));
      socket.on("error", () => {});
      let buf = "";
      let dataMode = false;
      let dataLines = [];
      const line = (text) => {
        try {
          socket.write(text + "\r\n");
        } catch {}
      };
      line("220 smtp.test.local ESMTP Velith dkim test server");
      socket.on("data", (chunk) => {
        buf += chunk.toString("latin1");
        while (true) {
          const idx = buf.indexOf("\r\n");
          if (idx < 0) break;
          const text = buf.slice(0, idx);
          buf = buf.slice(idx + 2);
          if (dataMode) {
            if (text === ".") {
              dataMode = false;
              this.messages.push(dataLines.join("\r\n") + "\r\n");
              dataLines = [];
              line("250 2.0.0 Message accepted for delivery");
            } else {
              dataLines.push(text.startsWith("..") ? text.slice(1) : text);
            }
            continue;
          }
          const upper = text.toUpperCase();
          if (upper.startsWith("EHLO ")) {
            socket.write("250-smtp.test.local\r\n250 SIZE 10485760\r\n");
          } else if (upper.startsWith("MAIL FROM:")) {
            line("250 2.1.0 Originator OK");
          } else if (upper.startsWith("RCPT TO:")) {
            const addr = upper.slice(upper.indexOf(":") + 1).trim().replace(/[<>]/g, "");
            if (addr.includes("HARD@")) {
              this.rcptLog.push({ addr, code: this.rejectHard ? 550 : 250 });
              if (this.rejectHard) line("550 5.1.1 No such recipient");
              else line("250 2.1.5 Recipient OK");
            } else if (addr.includes("TEMP@")) {
              this.rcptLog.push({ addr, code: 451 });
              line("451 4.2.1 Temporary local problem, try again");
            } else {
              this.rcptLog.push({ addr, code: 250 });
              line("250 2.1.5 Recipient OK");
            }
          } else if (upper === "DATA") {
            dataMode = true;
            dataLines = [];
            line("354 End data with <CR><LF>.<CR><LF>");
          } else if (upper === "QUIT") {
            line("221 2.0.0 Bye");
            socket.end();
          } else if (upper === "RSET" || upper === "NOOP") {
            line("250 2.0.0 OK");
          } else {
            line("502 5.5.2 Command not implemented");
          }
        }
      });
    });
    await new Promise((resolve) => this.server.listen(0, "127.0.0.1", resolve));
    this.port = this.server.address().port;
    return this;
  }
  async stop() {
    for (const s of this.sockets) {
      try {
        s.destroy();
      } catch {}
    }
    await new Promise((resolve) => this.server.close(() => resolve()));
  }
}

// Independent JS DKIM verifier used only to cross-check the Velith signature.
const ED25519_SPKI_PREFIX = Buffer.from("302a300506032b6570032100", "hex");
function canonHeader(field) {
  const colon = field.indexOf(":");
  const name = field.slice(0, colon).trim().toLowerCase();
  const value = field.slice(colon + 1);
  let out = "";
  let pending = false;
  for (let i = 0; i < value.length; i++) {
    const ch = value[i];
    if (ch === "\r" && value[i + 1] === "\n") {
      if (value[i + 2] === " " || value[i + 2] === "\t") pending = true;
      i++;
    } else if (ch === " " || ch === "\t") {
      pending = true;
    } else {
      if (pending && out.length > 0) out += " ";
      pending = false;
      out += ch;
    }
  }
  return name + ":" + out;
}
function canonBodyRelaxed(body) {
  const lines = body.replace(/\r\n/g, "\n").replace(/\n/g, "\r\n").split("\r\n");
  const out = lines.map((line) =>
    line.replace(/[ \t]+$/g, "").replace(/[ \t]+/g, " "),
  );
  while (out.length > 0 && out[out.length - 1] === "") out.pop();
  return out.length === 0 ? "" : out.join("\r\n") + "\r\n";
}
function splitMessage(raw) {
  const p = raw.indexOf("\r\n\r\n");
  const headerText = p >= 0 ? raw.slice(0, p) : raw;
  const body = p >= 0 ? raw.slice(p + 4) : "";
  const fields = [];
  for (const line of headerText.split("\r\n")) {
    if (line.length === 0) continue;
    if ((line.startsWith(" ") || line.startsWith("\t")) && fields.length > 0) {
      fields[fields.length - 1] += "\r\n" + line;
    } else {
      fields.push(line);
    }
  }
  return { fields, body };
}
function jsVerifyDkim(raw, pubB64) {
  const { fields, body } = splitMessage(raw);
  const idx = fields.findIndex((f) => f.toLowerCase().startsWith("dkim-signature:"));
  if (idx < 0) return { ok: false, reason: "no signature" };
  const field = fields[idx];
  const tags = {};
  for (const part of field.slice(field.indexOf(":") + 1).split(";")) {
    const eq = part.indexOf("=");
    if (eq > 0) tags[part.slice(0, eq).trim().toLowerCase()] = part.slice(eq + 1).trim();
  }
  const bh = createHash("sha256").update(canonBodyRelaxed(body), "binary").digest("base64");
  if (bh !== tags.bh) return { ok: false, reason: "body hash" };
  const used = new Set();
  let data = "";
  for (const part of tags.h.split(":")) {
    const name = part.trim().toLowerCase();
    for (let i = fields.length - 1; i >= 0; i--) {
      if (used.has(i)) continue;
      if (fields[i].slice(0, fields[i].indexOf(":")).trim().toLowerCase() === name) {
        used.add(i);
        data += canonHeader(fields[i]) + "\r\n";
        break;
      }
    }
  }
  const blank = field.slice(0, field.lastIndexOf("b=") + 2);
  data += canonHeader(blank);
  const sig = Buffer.from(tags.b, "base64");
  if (tags.a === "rsa-sha256") {
    const pub = createPublicKey({ key: Buffer.from(pubB64, "base64"), format: "der", type: "spki" });
    const ok = cryptoVerify("sha256", Buffer.from(data, "binary"), { key: pub, padding: cryptoConstants.RSA_PKCS1_PADDING }, sig);
    return { ok, reason: "checked", alg: tags.a };
  }
  const digest = createHash("sha256").update(data, "binary").digest();
  const pub = createPublicKey({
    key: Buffer.concat([ED25519_SPKI_PREFIX, Buffer.from(pubB64, "base64")]),
    format: "der",
    type: "spki",
  });
  return { ok: cryptoVerify(null, digest, pub, sig), reason: "checked", alg: tags.a };
}

// Independent Node RSA DKIM signer used to build a valid message whose b=
// base64 starts with 'h' (regression for the v0.77 blank-b fix).
function jsRsaSignDkim(raw, privateKey) {
  const { fields, body } = splitMessage(raw);
  const headers = ["from", "to", "subject", "date", "message-id"];
  if (fields.some((f) => f.slice(0, f.indexOf(":")).trim().toLowerCase() === "content-type")) headers.push("content-type");
  const bh = createHash("sha256").update(canonBodyRelaxed(body), "binary").digest("base64");
  const used = new Set();
  let data = "";
  for (const name of headers) {
    for (let i = fields.length - 1; i >= 0; i--) {
      if (used.has(i)) continue;
      if (fields[i].slice(0, fields[i].indexOf(":")).trim().toLowerCase() === name) {
        used.add(i);
        data += canonHeader(fields[i]) + "\r\n";
        break;
      }
    }
  }
  const base = "DKIM-Signature: v=1; a=rsa-sha256; c=relaxed/relaxed; d=example.com; s=velith; h=" + headers.join(":") + "; bh=" + bh + "; b=";
  data += canonHeader(base);
  const sig = cryptoSign("sha256", Buffer.from(data, "binary"), { key: privateKey, padding: cryptoConstants.RSA_PKCS1_PADDING });
  return base + sig.toString("base64") + "\r\n" + raw;
}

function velithString(text) {
  return JSON.stringify(text);
}

function buildDkimProbe(work) {
  const src = path.join(work, "dkim-probe.vel");
  const exe = path.join(work, "dkim-probe");
  const code = `import std::dkim as dkim
import std::io as io

fn main() {
    let mode = io::env("DKIM_PROBE_MODE")
    if mode == "sign" {
        let key = io::read_file(io::env("DKIM_KEY_FILE")).unwrap_or("")
        let msg = io::read_file(io::env("DKIM_MSG_FILE")).unwrap_or("")
        let res = dkim::dkim_sign_message(msg, io::env("DKIM_DOMAIN"), io::env("DKIM_SELECTOR"), key)
        if res.is_err() {
            print("ERR:" + match res { Result::Ok(_) => "", Result::Err(e) => e })
        } else {
            let signed = res.unwrap_or("")
            let written = io::write_file(io::env("DKIM_OUT_FILE"), signed)
            print("OK")
        }
    } else if mode == "verify" {
        let msg = io::read_file(io::env("DKIM_MSG_FILE")).unwrap_or("")
        let pubkey = trim(io::read_file(io::env("DKIM_PUB_FILE")).unwrap_or(""))
        let res = dkim::dkim_verify_message(msg, pubkey)
        print("ok=" + (if res.ok { "true" } else { "false" }) + "|reason=" + res.reason + "|domain=" + res.domain + "|selector=" + res.selector)
    } else if mode == "bodyhash" {
        let msg = io::read_file(io::env("DKIM_MSG_FILE")).unwrap_or("")
        print(dkim::dkim_body_hash_relaxed(msg))
    } else if mode == "blankb" {
        let msg = io::read_file(io::env("DKIM_MSG_FILE")).unwrap_or("")
        print(dkim::dkim_blank_b(msg))
    }
}
`;
  writeFileSync(src, code);
  const b = spawnSync(process.execPath, [cli, "build", src, "-o", exe], { cwd: root, encoding: "utf8" });
  check(b.status === 0, "dkim probe builds: " + (b.stderr || ""));
  return exe;
}

function probeRun(exe, mode, env) {
  return spawnSync(exe, [], { env: { ...process.env, ...env, DKIM_PROBE_MODE: mode }, encoding: "utf8" });
}

function mailChunks(mailFile) {
  if (!existsSync(mailFile)) return [];
  return readFileSync(mailFile, "utf8")
    .split("--- velith smtp file message ---\n")
    .filter((c) => c.trim().length > 0)
    .map((c) => (c.endsWith("\n") ? c.slice(0, -1) : c));
}

const work = mkdtempSync(path.join(tmpdir(), "velith-dkim-"));
const exe = path.join(work, "chat-server");
let servers = [];
let smtps = [];
try {
  const probe = buildDkimProbe(work);

  // ---- 1. velith dkim-key and DNS record ----
  const keyDir = path.join(work, "keys");
  const keyPath = path.join(keyDir, "dkim.key");
  const keyRun = spawnSync(
    process.execPath,
    [cli, "dkim-key", "--domain", "Example.COM", "--selector", "velith", "--out", keyDir],
    { cwd: root, encoding: "utf8" },
  );
  check(keyRun.status === 0, "dkim-key generates a key: " + (keyRun.stderr || ""));
  check(existsSync(keyPath), "dkim-key writes the default dkim.key file");
  check((statSync(keyPath).mode & 0o777) === 0o600, "dkim key file is mode 600");
  check(keyRun.stdout.includes("velith._domainkey.example.com. IN TXT \"v=DKIM1; k=ed25519; p="), "dkim-key prints the RFC 8463 DNS TXT record");
  const pubMatch = /p=([A-Za-z0-9+/=]+)"/.exec(keyRun.stdout);
  check(!!pubMatch, "DNS TXT record carries p=");
  const pubB64 = pubMatch[1];
  check(Buffer.from(pubB64, "base64").length === 32, "p= is the bare 32-byte Ed25519 public key (44 base64 chars)");
  const keyPem = readFileSync(keyPath, "utf8");
  check(keyPem.includes("-----BEGIN PRIVATE KEY-----") && keyPem.includes("-----END PRIVATE KEY-----"), "key file is PKCS#8 PEM");
  const parsedKey = createPrivateKey(keyPem);
  check(parsedKey.asymmetricKeyType === "ed25519", "key file is an Ed25519 private key");
  const derivedPub = createPublicKey(parsedKey).export({ type: "spki", format: "der" }).subarray(12).toString("base64");
  check(derivedPub === pubB64, "printed p= matches the private key");
  const secondRun = spawnSync(process.execPath, [cli, "dkim-key", "--domain", "example.com", "--out", keyDir], { cwd: root, encoding: "utf8" });
  check(secondRun.status !== 0 && /already exists/.test(secondRun.stderr), "dkim-key refuses to overwrite without --force");
  const forceRun = spawnSync(process.execPath, [cli, "dkim-key", "--domain", "example.com", "--selector", "other", "--out", keyDir, "--key", path.join(keyDir, "other.key"), "--force"], { cwd: root, encoding: "utf8" });
  check(forceRun.status === 0 && existsSync(path.join(keyDir, "other.key")), "dkim-key writes a selector-specific --key path");
  const noDomain = spawnSync(process.execPath, [cli, "dkim-key"], { cwd: root, encoding: "utf8" });
  check(noDomain.status !== 0 && /--domain/.test(noDomain.stderr), "dkim-key requires --domain");
  const badDomain = spawnSync(process.execPath, [cli, "dkim-key", "--domain", "bad domain!"], { cwd: root, encoding: "utf8" });
  check(badDomain.status !== 0 && /invalid domain/.test(badDomain.stderr), "dkim-key refuses an invalid domain");

  // ---- 2. Pure-Velith verifier good round trip and canonicalization ----
  const baseMsg =
    "From: Alice <alice@example.com>\r\n" +
    "To: Bob <bob@example.com>\r\n" +
    "Subject:  Hello   DKIM  \r\n" +
    "Date: Tue, 22 Dec 2026 00:00:00 +0000\r\n" +
    "Message-ID: <abc123@example.com>\r\n" +
    "MIME-Version: 1.0\r\n" +
    "Content-Type: text/plain; charset=utf-8\r\n" +
    "Content-Transfer-Encoding: 8bit\r\n" +
    "\r\n" +
    "Hello  world  \t\r\n" +
    "\r\n" +
    "Second line   with   spaces.\r\n" +
    "\r\n\r\n";
  const baseFile = path.join(work, "base.eml");
  const signedFile = path.join(work, "signed.eml");
  const pubFile = path.join(work, "pub.txt");
  const keyFile = path.join(work, "key.txt");
  writeFileSync(baseFile, baseMsg);
  writeFileSync(pubFile, pubB64 + "\n");
  writeFileSync(keyFile, keyPem);
  const signEnv = {
    DKIM_KEY_FILE: keyFile,
    DKIM_MSG_FILE: baseFile,
    DKIM_OUT_FILE: signedFile,
    DKIM_DOMAIN: "example.com",
    DKIM_SELECTOR: "velith",
  };
  const signRes = probeRun(probe, "sign", signEnv);
  check(signRes.status === 0 && signRes.stdout.trim() === "OK", "Velith signs a message: " + signRes.stdout + signRes.stderr);
  const signed = readFileSync(signedFile, "utf8");
  check(signed.startsWith("DKIM-Signature: v=1; a=ed25519-sha256; c=relaxed/relaxed; d=example.com; s=velith; h=from:to:subject:date:message-id:content-type; bh="), "DKIM-Signature header has the requested tags and h= list");
  check(/; bh=[A-Za-z0-9+/=]+; b=[A-Za-z0-9+/=]{86}==\r\n/.test(signed), "DKIM-Signature carries body hash and 64-byte Ed25519 signature");
  const verifyRun = (file, pub = pubB64) => {
    writeFileSync(pubFile, pub);
    return probeRun(probe, "verify", { DKIM_MSG_FILE: file, DKIM_PUB_FILE: pubFile }).stdout.trim();
  };
  let v = verifyRun(signedFile);
  check(v.startsWith("ok=true|reason=pass|domain=example.com|selector=velith"), "Velith verifier accepts the signed message: " + v);
  const jsRes = jsVerifyDkim(signed, pubB64);
  check(jsRes.ok === true, "independent Node crypto verifier accepts the Velith signature: " + jsRes.reason);
  check(verifyRun(signedFile, Buffer.alloc(32, 7).toString("base64")).startsWith("ok=false|reason=bad_signature"), "other public key fails signature verification");
  const wrongLen = verifyRun(signedFile, Buffer.alloc(16, 1).toString("base64"));
  check(wrongLen.includes("ok=false") && wrongLen.includes("bad_key"), "short public key reports bad_key");

  // ---- 2b. RSA key: a=rsa-sha256 selected from the key type ----
  const rsaPair = generateKeyPairSync("rsa", { modulusLength: 2048 });
  const rsaPkcs8 = rsaPair.privateKey.export({ type: "pkcs8", format: "pem" }).toString();
  const rsaPkcs1 = rsaPair.privateKey.export({ type: "pkcs1", format: "pem" }).toString();
  const rsaPubB64 = rsaPair.publicKey.export({ type: "spki", format: "der" }).toString("base64");
  const rsaKeyFile = path.join(work, "rsa-pkcs8.pem");
  const rsaKey1File = path.join(work, "rsa-pkcs1.pem");
  const rsaSignedFile = path.join(work, "rsa-signed.eml");
  const rsaSigned1File = path.join(work, "rsa-signed1.eml");
  writeFileSync(rsaKeyFile, rsaPkcs8);
  writeFileSync(rsaKey1File, rsaPkcs1);
  const rsaSign = probeRun(probe, "sign", { ...signEnv, DKIM_KEY_FILE: rsaKeyFile, DKIM_OUT_FILE: rsaSignedFile });
  check(rsaSign.status === 0 && rsaSign.stdout.trim() === "OK", "Velith signs with an RSA PKCS#8 key: " + rsaSign.stdout + rsaSign.stderr);
  const rsaSigned = readFileSync(rsaSignedFile, "utf8");
  check(rsaSigned.startsWith("DKIM-Signature: v=1; a=rsa-sha256; c=relaxed/relaxed; d=example.com; s=velith; h=from:to:subject:date:message-id:content-type; bh="), "RSA key selects a=rsa-sha256 and the same tags");
  const rsaSigB64 = /; b=([A-Za-z0-9+/=]+)\r\n/.exec(rsaSigned);
  check(!!rsaSigB64 && Buffer.from(rsaSigB64[1], "base64").length === 256, "RSA DKIM signature is 256 bytes base64");
  const rsaSign1 = probeRun(probe, "sign", { ...signEnv, DKIM_KEY_FILE: rsaKey1File, DKIM_OUT_FILE: rsaSigned1File });
  check(rsaSign1.status === 0 && readFileSync(rsaSigned1File, "utf8") === rsaSigned, "RSA PKCS#1 and PKCS#8 keys give the same DKIM signature");
  const rsaVerify = (file, pub = rsaPubB64) => {
    writeFileSync(pubFile, pub);
    return probeRun(probe, "verify", { DKIM_MSG_FILE: file, DKIM_PUB_FILE: pubFile }).stdout.trim();
  };
  let rv = rsaVerify(rsaSignedFile);
  check(rv.startsWith("ok=true|reason=pass|domain=example.com|selector=velith"), "Velith verifier accepts rsa-sha256 DKIM: " + rv);
  const jsRsaRes = jsVerifyDkim(rsaSigned, rsaPubB64);
  check(jsRsaRes.ok === true && jsRsaRes.alg === "rsa-sha256", "independent Node crypto verifier accepts RSA DKIM: " + jsRsaRes.reason);
  const rsaOther = generateKeyPairSync("rsa", { modulusLength: 2048 });
  check(rsaVerify(rsaSignedFile, rsaOther.publicKey.export({ type: "spki", format: "der" }).toString("base64")).startsWith("ok=false|reason=bad_signature"), "other RSA public key fails rsa-sha256");
  check(rsaVerify(rsaSignedFile, Buffer.from("not der").toString("base64")).includes("ok=false|reason=bad_key"), "malformed RSA public key reports bad_key");
  // v0.77 regression: a valid b= base64 value that starts with 'h' must still be
  // blanked when the verifier rebuilds the signed DKIM-Signature field.
  const blankFile = path.join(work, "blank-b.eml");
  writeFileSync(blankFile, "DKIM-Signature: v=1; a=rsa-sha256; d=example.com; s=velith; b=hbcd==\r\n");
  const blankOut = probeRun(probe, "blankb", { DKIM_MSG_FILE: blankFile }).stdout.replace(/\s+$/, "");
  check(blankOut === "DKIM-Signature: v=1; a=rsa-sha256; d=example.com; s=velith; b=", "DKIM b= starting with h is blanked");
  let hMessage = "";
  for (let salt = 0; salt < 512; salt++) {
    const candidate = "From: a@example.com\r\nTo: b@example.com\r\nSubject: H-start " + salt + "\r\nDate: Tue, 22 Dec 2026 00:00:00 +0000\r\nMessage-ID: <hstart@example.com>\r\n\r\nbody\r\n";
    const signedMsg = jsRsaSignDkim(candidate, rsaPair.privateKey);
    if (jsVerifyDkim(signedMsg, rsaPubB64).ok && /; b=h/.test(signedMsg)) { hMessage = signedMsg; break; }
  }
  check(hMessage.length > 0, "found a valid RSA signature whose b= starts with h");
  const hFile = path.join(work, "rsa-h-start.eml");
  writeFileSync(hFile, hMessage);
  const hOut = rsaVerify(hFile);
  check(hOut.startsWith("ok=true|reason=pass"), "valid RSA DKIM with b= starting with h verifies: " + hOut);
  const negFile = path.join(work, "rsa-negative.eml");
  writeFileSync(negFile, rsaSigned.replace("Hello  world", "Jello  world"));
  check(rsaVerify(negFile).startsWith("ok=false|reason=bad_body_hash"), "RSA DKIM body byte flip fails body hash");
  writeFileSync(negFile, rsaSigned.replace("Subject:  Hello   DKIM", "Subject:  Hello   DKIX"));
  check(rsaVerify(negFile).startsWith("ok=false|reason=bad_signature"), "RSA DKIM signed header byte flip fails signature");
  writeFileSync(negFile, signed.replace("a=ed25519-sha256", "a=rsa-sha256"));
  check(rsaVerify(negFile).startsWith("ok=false|reason=bad_key") || rsaVerify(negFile).startsWith("ok=false|reason=bad_signature"), "Ed25519 p= key cannot verify a header relabelled rsa-sha256");

  // Body canonicalization vectors: empty, trailing empties, whitespace.
  const bhCases = [
    ["", "47DEQpj8HBSa+/TImW+5JCeuQeRkm5NMpJWZG3hSuFU="],
    ["\r\n\r\n", "47DEQpj8HBSa+/TImW+5JCeuQeRkm5NMpJWZG3hSuFU="],
  ];
  for (const [body, expected] of bhCases) {
    const f = path.join(work, "body.eml");
    writeFileSync(f, body);
    const r = probeRun(probe, "bodyhash", { DKIM_MSG_FILE: f });
    check(r.stdout.trim() === expected, `relaxed empty-body hash matches RFC value for ${JSON.stringify(body)}`);
  }
  const sampleBody = "  A  B\tC   \r\n\r\nD\t E  \r\n\r\n\r\n";
  const bodyFile = path.join(work, "body-sample.bin");
  writeFileSync(bodyFile, sampleBody);
  const velithBh = probeRun(probe, "bodyhash", { DKIM_MSG_FILE: bodyFile }).stdout.trim();
  const nodeBh = createHash("sha256").update(canonBodyRelaxed(sampleBody), "binary").digest("base64");
  check(velithBh === nodeBh, "relaxed body hash matches independent canonicalization (trailing WSP, WSP runs, trailing empty lines)");
  check(velithBh !== createHash("sha256").update(sampleBody, "binary").digest("base64"), "canonical body hash differs from raw body hash");

  // A message without Content-Type omits content-type from h=.
  const noCtFile = path.join(work, "noct.eml");
  const noCtSignedFile = path.join(work, "noct-signed.eml");
  writeFileSync(noCtFile, "From: a@example.com\r\nTo: b@example.com\r\nSubject: No CT\r\nDate: Tue, 22 Dec 2026 00:00:00 +0000\r\nMessage-ID: <noct@example.com>\r\n\r\nbody\r\n");
  const noCtSign = probeRun(probe, "sign", { ...signEnv, DKIM_MSG_FILE: noCtFile, DKIM_OUT_FILE: noCtSignedFile });
  check(noCtSign.stdout.trim() === "OK", "signs a message without Content-Type");
  const noCtText = readFileSync(noCtSignedFile, "utf8");
  check(noCtText.includes("h=from:to:subject:date:message-id; bh="), "h= omits content-type when the header is absent");
  check(verifyRun(noCtSignedFile).startsWith("ok=true"), "message without Content-Type verifies");

  // Negatives on the signed message.
  function negative(raw, expected, label, pub = pubB64) {
    const f = path.join(work, "negative.eml");
    writeFileSync(f, raw);
    const out = verifyRun(f, pub);
    check(out.startsWith("ok=false") && out.includes(expected), `${label}: ${out}`);
  }
  negative(signed.replace("Hello  world", "Jello  world"), "bad_body_hash", "flipping one body byte fails body hash");
  negative(signed.replace("Subject:  Hello   DKIM", "Subject:  Hello   DKIX"), "bad_signature", "flipping one signed header byte fails signature");
  negative(signed.replace("d=example.com", "d=evil.example"), "bad_signature", "changing the domain fails signature");
  negative(signed.replace("s=velith", "s=other"), "bad_signature", "changing the selector fails signature");
  negative(signed.replace("From: Alice <alice@example.com>", "From: Mallory <mallory@evil.example>"), "bad_signature", "changing the From header fails signature");
  negative(signed.replace("a=ed25519-sha256", "a=rsa-sha512"), "unsupported_algorithm", "unknown algorithm rsa-sha512 is refused as unsupported");
  negative(signed.replace("c=relaxed/relaxed", "c=simple/simple"), "unsupported_canonicalization", "simple canonicalization is refused");
  negative(signed, "bad_signature", "a different key fails", Buffer.alloc(32, 9).toString("base64"));
  const unsignedOut = verifyRun(baseFile);
  check(unsignedOut.startsWith("ok=false") && unsignedOut.includes("no_signature"), "unsigned message reports no signature: " + unsignedOut);
  const otherKey = path.join(keyDir, "other.key");
  const otherSigned = path.join(work, "other-signed.eml");
  check(probeRun(probe, "sign", { ...signEnv, DKIM_KEY_FILE: otherKey, DKIM_OUT_FILE: otherSigned }).stdout.trim() === "OK", "signs with the second key");
  check(verifyRun(otherSigned, pubB64).startsWith("ok=false") && verifyRun(otherSigned, pubB64).includes("bad_signature"), "message signed with a different key fails");
  const otherPubRun = spawnSync(process.execPath, [cli, "dkim-key", "--domain", "example.com", "--selector", "other", "--out", keyDir, "--key", path.join(keyDir, "other2.key")], { cwd: root, encoding: "utf8" });
  check(otherPubRun.status === 0, "second key generated");
  // Signing errors: wrong key type and missing domain.
  const p256 = generateKeyPairSync("ec", { namedCurve: "prime256v1" }).privateKey.export({ type: "pkcs8", format: "pem" }).toString();
  const p256File = path.join(work, "p256.pem");
  writeFileSync(p256File, p256);
  const p256Sign = probeRun(probe, "sign", { ...signEnv, DKIM_KEY_FILE: p256File, DKIM_OUT_FILE: path.join(work, "bad.eml") });
  check(p256Sign.stdout.startsWith("ERR:dkim:") && p256Sign.stdout.includes("Ed25519") && p256Sign.stdout.includes("p256"), "P-256 key is refused with a clear wrong-type error: " + p256Sign.stdout);
  const badPemFile = path.join(work, "bad.pem");
  writeFileSync(badPemFile, "not a key\n");
  const badPemSign = probeRun(probe, "sign", { ...signEnv, DKIM_KEY_FILE: badPemFile, DKIM_OUT_FILE: path.join(work, "bad.eml") });
  check(badPemSign.stdout.startsWith("ERR:dkim:") && badPemSign.stdout.includes("Ed25519"), "malformed key file is refused with a clear error");
  const emptyDomainSign = probeRun(probe, "sign", { ...signEnv, DKIM_DOMAIN: "", DKIM_OUT_FILE: path.join(work, "bad.eml") });
  check(emptyDomainSign.stdout.startsWith("ERR:dkim:") && emptyDomainSign.stdout.includes("domain"), "empty signing domain is refused");

  // ---- 3. Chat server with DKIM over file transport ----
  const build = spawnSync(process.execPath, [cli, "build", "examples/chat-server/main.vel", "-o", exe], { cwd: root, encoding: "utf8" });
  check(build.status === 0 && existsSync(exe), "chat server compiles: " + (build.stderr || ""));
  const dkimArgs = ["--dkim-key", keyPath, "--dkim-domain", "example.com", "--dkim-selector", "velith", "--smtp-from", "no-reply@example.com", "--breach-check", "offline"];
  {
    const dir = path.join(work, "file-dkim");
    const port = await freePort();
    const mailFile = path.join(dir, "mail.log");
    const s = await startChat(exe, ["--port", String(port), "--data", dir, "--mail-transport", "file", "--mail-file", mailFile, "--mail-tick-ms", "30", "--mail-retry-base-ms", "5000", "--allow-unverified-chat", ...dkimArgs], port);
    servers.push(s);
    const base = `http://127.0.0.1:${port}`;
    check((await signup(base, "signed", "signed@example.com", "signed pass 123", "198.51.100.70")).status === 200, "signed signup accepted");
    await waitFor(() => mailChunks(mailFile).some((c) => c.includes("To: signed@example.com")), "signed verification mail");
    const message = mailChunks(mailFile).find((c) => c.includes("To: signed@example.com"));
    check(message.includes("DKIM-Signature: v=1; a=ed25519-sha256; c=relaxed/relaxed; d=example.com; s=velith; h=from:to:subject:date:message-id:content-type; bh="), "outgoing chat mail carries DKIM-Signature");
    const msgFile = path.join(work, "server-message.eml");
    writeFileSync(msgFile, message);
    const serverVerify = verifyRun(msgFile);
    check(serverVerify.startsWith("ok=true|reason=pass|domain=example.com|selector=velith"), "Velith verifier accepts mail signed by the chat server: " + serverVerify);
    check(jsVerifyDkim(message, pubB64).ok === true, "independent Node verifier accepts mail signed by the chat server");
    check(!readFileSync(path.join(dir, "audit.jsonl"), "utf8").includes("dkim_sign_failed"), "successful signing writes no dkim_sign_failed audit entry");
    const logs = s.getStdout() + s.getStderr();
    check(!logs.includes("DKIM key") && !logs.includes(pubB64), "server logs never print the key or public key");
    await stopChat(s);
    servers = servers.filter((x) => x !== s);
  }

  // ---- 3b. Chat server with an RSA DKIM key signs outgoing mail with rsa-sha256 ----
  {
    const dir = path.join(work, "rsa-chat");
    const port = await freePort();
    const mailFile = path.join(dir, "mail.log");
    const s = await startChat(exe, ["--port", String(port), "--data", dir, "--mail-transport", "file", "--mail-file", mailFile, "--mail-tick-ms", "30", "--mail-retry-base-ms", "5000", "--allow-unverified-chat", "--dkim-key", rsaKeyFile, "--dkim-domain", "example.com", "--dkim-selector", "velith", "--smtp-from", "no-reply@example.com", "--breach-check", "offline"], port);
    servers.push(s);
    const base = `http://127.0.0.1:${port}`;
    check((await signup(base, "rsasigned", "rsasigned@example.com", "rsa signed pass 123", "198.51.100.77")).status === 200, "RSA signed signup accepted");
    await waitFor(() => mailChunks(mailFile).some((c) => c.includes("To: rsasigned@example.com")), "RSA signed verification mail");
    const message = mailChunks(mailFile).find((c) => c.includes("To: rsasigned@example.com"));
    check(message.includes("DKIM-Signature: v=1; a=rsa-sha256; c=relaxed/relaxed; d=example.com; s=velith; h=from:to:subject:date:message-id:content-type; bh="), "outgoing chat mail with an RSA key carries a=rsa-sha256");
    const msgFile = path.join(work, "server-rsa-message.eml");
    writeFileSync(msgFile, message);
    check(rsaVerify(msgFile).startsWith("ok=true|reason=pass|domain=example.com|selector=velith"), "Velith verifier accepts chat mail signed with RSA");
    check(jsVerifyDkim(message, rsaPubB64).ok === true, "independent Node verifier accepts chat mail signed with RSA");
    const logs = s.getStdout() + s.getStderr();
    check(!logs.includes("PRIVATE KEY") && !logs.includes(rsaPubB64), "RSA server logs never print key material");
    await stopChat(s);
    servers = servers.filter((x) => x !== s);
  }

  // ---- 4. Fail closed: missing, unreadable and wrong-type DKIM key ----
  async function failClosedCase(name, keyPathOverride, expectedText, setup) {
    const dir = path.join(work, name);
    const port = await freePort();
    const mailFile = path.join(dir, "mail.log");
    if (setup) setup(dir, keyPathOverride);
    const s = await startChat(exe, ["--port", String(port), "--data", dir, "--mail-transport", "file", "--mail-file", mailFile, "--mail-tick-ms", "30", "--mail-retry-base-ms", "100", "--allow-unverified-chat", "--dkim-key", keyPathOverride, "--dkim-domain", "example.com", "--dkim-selector", "velith", "--smtp-from", "no-reply@example.com", "--breach-check", "offline"], port);
    servers.push(s);
    const base = `http://127.0.0.1:${port}`;
    check((await signup(base, "user" + name.replace(/[^a-z]/g, ""), "victim@example.com", "fail closed pass 123", "198.51.100.71")).status === 200, `${name}: signup accepted`);
    const qPath = path.join(dir, "mailq.json");
    await waitFor(() => existsSync(qPath) && readJson(qPath).jobs.some((j) => j.to === "victim@example.com" && j.status === "failed"), `${name}: job failed closed`);
    const job = readJson(qPath).jobs.find((j) => j.to === "victim@example.com");
    check(job.attempts === 1 && job.last_error.startsWith("dkim:"), `${name}: job is failed after one attempt with a clear dkim error (${job.last_error})`);
    check(job.last_error.includes(expectedText), `${name}: error names the cause (${job.last_error})`);
    check(!existsSync(mailFile) || readFileSync(mailFile, "utf8").trim() === "", `${name}: no message is written to the mail file`);
    await delay(200);
    check(readJson(qPath).jobs.find((j) => j.id === job.id).attempts === 1, `${name}: failed job does not retry forever`);
    const audit = readFileSync(path.join(dir, "audit.jsonl"), "utf8");
    check(audit.includes('"event":"dkim_sign_failed"') && audit.includes('"target":"v***@example.com"'), `${name}: dkim_sign_failed is audited with masked address`);
    check(!audit.includes("victim@example.com"), `${name}: audit masks the address`);
    check(!audit.includes("PRIVATE KEY") && !audit.includes(pubB64), `${name}: audit holds no key material`);
    const logs = s.getStdout() + s.getStderr();
    check(logs.includes("dkim signing failed") && logs.includes("v***@example.com"), `${name}: failure is logged with a masked address`);
    check(!logs.includes("victim@example.com"), `${name}: logs do not contain the full address`);
    await stopChat(s);
    servers = servers.filter((x) => x !== s);
  }
  await failClosedCase("missing", path.join(work, "no-such-dkim.key"), "missing");
  const unreadableKey = path.join(work, "unreadable.key");
  writeFileSync(unreadableKey, keyPem);
  chmodSync(unreadableKey, 0o000);
  await failClosedCase("unreadable", unreadableKey, "unreadable");
  const wrongTypeKey = path.join(work, "wrong-type.key");
  writeFileSync(wrongTypeKey, p256);
  await failClosedCase("wrongtype", wrongTypeKey, "Ed25519");

  // ---- 5. SMTP 550 suppress, 451 not suppress, DSN suppress, skip, drop, admin ----
  const smtp = await new TestSmtp().start();
  smtps.push(smtp);
  const supDir = path.join(work, "suppression");
  const supPort = await freePort();
  const supBase = `http://127.0.0.1:${supPort}`;
  const supArgs = [
    "--port", String(supPort), "--data", supDir,
    "--smtp-host", "127.0.0.1", "--smtp-port", String(smtp.port),
    "--smtp-security", "plain", "--smtp-allow-insecure",
    "--mail-tick-ms", "30", "--mail-retry-base-ms", "5000", "--mail-max-attempts", "5", "--mail-lease-ms", "5000",
    "--admin", "boss", "--allow-unverified-chat", ...dkimArgs,
  ];
  let s = await startChat(exe, supArgs, supPort);
  servers.push(s);
  const supFile = path.join(supDir, "suppression.json");
  const supQ = path.join(supDir, "mailq.json");
  check((await signup(supBase, "boss", "boss@example.com", "boss password 123", "198.51.100.72")).status === 200, "boss signs up");
  check((await signup(supBase, "gooduser", "good@example.com", "good pass 123", "198.51.100.73")).status === 200, "good user signs up");
  check((await signup(supBase, "harduser", "hard@example.com", "hard pass 123", "198.51.100.74")).status === 200, "hard user signs up");
  check((await signup(supBase, "tempuser", "temp@example.com", "temp pass 123", "198.51.100.75")).status === 200, "temp user signs up");
  check((await signup(supBase, "dsnuser", "dsn@example.com", "dsn pass 123", "198.51.100.76")).status === 200, "dsn user signs up");

  await waitFor(() => existsSync(supQ) && readJson(supQ).jobs.some((j) => j.to === "hard@example.com" && j.status === "failed"), "hard@ job permanently failed");
  await waitFor(() => existsSync(supFile) && readJson(supFile).entries.some((e) => e.email === "hard@example.com"), "hard@ address suppressed");
  const hardJob = readJson(supQ).jobs.find((j) => j.to === "hard@example.com");
  check(hardJob.attempts === 1 && hardJob.smtp_code === 550, "hard@ 550 fails permanently after one attempt");
  let sup = readJson(supFile);
  const hardEntry = sup.entries.find((e) => e.email === "hard@example.com");
  check(!!hardEntry && hardEntry.reason === "smtp 550" && hardEntry.source === "smtp" && hardEntry.created_at > 0, "suppression.json records the address with reason smtp 550 and source smtp");
  await waitFor(() => smtp.messages.some((m) => m.includes("To: good@example.com")), "good@ delivered over SMTP");
  const goodMsg = smtp.messages.find((m) => m.includes("To: good@example.com"));
  const goodFile = path.join(work, "smtp-good.eml");
  writeFileSync(goodFile, goodMsg);
  check(verifyRun(goodFile).startsWith("ok=true"), "SMTP-delivered message carries a valid DKIM signature");
  check(jsVerifyDkim(goodMsg, pubB64).ok === true, "independent verifier accepts SMTP-delivered message");
  await waitFor(() => existsSync(supQ) && readJson(supQ).jobs.some((j) => j.to === "temp@example.com" && j.attempts >= 1), "temp@ first attempt recorded");
  check(readJson(supQ).jobs.some((j) => j.to === "temp@example.com" && j.status === "pending" && j.smtp_code === 451), "451 leaves the job pending for retry");
  check(!readJson(supFile).entries.some((e) => e.email === "temp@example.com"), "transient 451 does not suppress the address");
  await waitFor(() => smtp.messages.some((m) => m.includes("To: dsn@example.com")), "dsn@ delivered first");
  // DSN for dsn@ marks failed and adds suppression.
  writeFileSync(path.join(supDir, "bounce.log"), "From: MAILER-DAEMON@mx.example.com\nTo: no-reply@example.com\nSubject: Undelivered Mail Returned to Sender\n\nFinal-Recipient: rfc822; dsn@example.com\nAction: failed\nStatus: 5.1.1\nDiagnostic-Code: smtp; 550 5.1.1 User unknown\n");
  await waitFor(() => existsSync(supFile) && readJson(supFile).entries.some((e) => e.email === "dsn@example.com"), "DSN 5xx address suppressed");
  sup = readJson(supFile);
  const dsnEntry = sup.entries.find((e) => e.email === "dsn@example.com");
  check(dsnEntry.source === "dsn" && dsnEntry.reason.includes("dsn 550"), "DSN suppression records source dsn and code");
  check(!readJson(supFile).entries.some((e) => e.email === "temp@example.com"), "4xx paths did not add temp@ to suppression");
  const audit1 = readFileSync(path.join(supDir, "audit.jsonl"), "utf8");
  check(audit1.includes('"event":"address_suppressed"') && audit1.includes('"target":"h***@example.com"') && audit1.includes('"target":"d***@example.com"'), "address_suppressed is audited with masked addresses");
  check(!audit1.includes("hard@example.com") && !audit1.includes("dsn@example.com"), "audit has no full suppressed address");
  const logs1 = s.getStdout() + s.getStderr();
  check(logs1.includes("address suppressed to=h***@example.com") && logs1.includes("address suppressed to=d***@example.com"), "suppression is logged with masked addresses");
  check(!logs1.includes("hard@example.com") && !logs1.includes("dsn@example.com"), "logs have no full suppressed address");

  // Future send to suppressed address is skipped, not queued, logged and audited.
  const hardAttemptsBefore = smtp.rcptLog.filter((r) => r.addr.includes("HARD@")).length;
  const forgotForm = await getForm(supBase, "/forgot", "198.51.100.77");
  const forgot = await postRaw(supBase, "/forgot", formBody(forgotForm.csrf, { username: "harduser" }), "198.51.100.77", forgotForm.cookie);
  check(forgot.status === 200, "forgot for suppressed address answers generically");
  await forgot.text();
  await delay(250);
  check(smtp.rcptLog.filter((r) => r.addr.includes("HARD@")).length === hardAttemptsBefore, "future send to suppressed address is not sent over SMTP");
  check(!readJson(supQ).jobs.some((j) => j.to === "hard@example.com" && j.status !== "failed"), "suppressed send is not queued");
  const audit2 = readFileSync(path.join(supDir, "audit.jsonl"), "utf8");
  check(audit2.includes('"event":"mail_suppressed_skip"') && audit2.includes('"target":"h***@example.com"'), "skipped send is audited with masked address");
  check((s.getStdout() + s.getStderr()).includes("mail skipped suppressed address to=h***@example.com"), "skipped send is logged with masked address");
  // No new job id for the suppressed forgot; still only original failed job.
  check(readJson(supQ).jobs.filter((j) => j.to === "hard@example.com").length === 1, "suppressed forgot did not enqueue a new job");

  // Admin suppression page: admin only, masked, CSRF clear, audit.
  const boss = await login(supBase, "boss", "boss password 123", "198.51.100.78");
  check(boss.status === 303 && boss.session.length > 0, "boss logs in");
  const anon = await getForm(supBase, "/admin/suppression", "198.51.100.79", "");
  check(anon.status === 403, "suppression admin page is admin-only");
  const supPage = await getForm(supBase, "/admin/suppression", "198.51.100.79", boss.session);
  check(supPage.status === 200 && supPage.html.includes("Suppression list"), "admin can open the suppression page");
  check(supPage.html.includes("h***@example.com") && supPage.html.includes("d***@example.com") && supPage.html.includes("smtp 550") && supPage.html.includes("Clear entry"), "admin suppression page lists masked addresses, reasons and clear forms");
  check(!supPage.html.includes("hard@example.com") && !supPage.html.includes("dsn@example.com"), "admin page does not show full suppressed addresses");
  const hardId = createHash("sha256").update("hard@example.com").digest("hex").slice(0, 16);
  const dsnId = createHash("sha256").update("dsn@example.com").digest("hex").slice(0, 16);
  check(supPage.html.includes('name="id" value="' + hardId + '"') && supPage.html.includes('name="id" value="' + dsnId + '"'), "admin page carries clear forms for each entry");
  const auditHref = await getForm(supBase, "/admin/mailq", "198.51.100.79", boss.session);
  check(auditHref.status === 200 && auditHref.html.includes('href="/admin/suppression"'), "mailq page links to the suppression list");
  const adminMain = await getForm(supBase, "/admin", "198.51.100.79", boss.session);
  check(adminMain.html.includes('href="/admin/suppression"'), "admin page links to the suppression list");
  const noCsrf = await postRaw(supBase, "/admin/suppression/clear", "id=" + hardId, "198.51.100.79", boss.session);
  check(noCsrf.status === 403, "clearing a suppression entry without CSRF gets 403");
  await noCsrf.text();
  const clearRes = await postRaw(supBase, "/admin/suppression/clear", formBody(supPage.csrf, { id: hardId }), "198.51.100.79", boss.session);
  check(clearRes.status === 303 && clearRes.headers.get("location") === "/admin/suppression", "clearing a suppression entry redirects");
  await clearRes.text();
  check(!readJson(supFile).entries.some((e) => e.email === "hard@example.com"), "cleared entry is removed from suppression.json");
  check(readJson(supFile).entries.some((e) => e.email === "dsn@example.com"), "other suppression entries remain");
  const audit3 = readFileSync(path.join(supDir, "audit.jsonl"), "utf8");
  check(audit3.includes('"event":"suppression_cleared"') && audit3.includes('"actor":"boss"') && audit3.includes('"target":"h***@example.com"'), "suppression clear is audited with masked address and actor");
  const missingClear = await postRaw(supBase, "/admin/suppression/clear", formBody(supPage.csrf, { id: "0".repeat(16) }), "198.51.100.79", boss.session);
  check(missingClear.status === 404, "clearing an unknown suppression entry gets 404");
  await missingClear.text();

  // Queued job for a suppressed address is dropped with a clear reason.
  await stopChat(s);
  servers = servers.filter((x) => x !== s);
  const q = readJson(supQ);
  for (const job of q.jobs) {
    if (job.status === "pending") job.next_attempt_at = Date.now() + 600000;
  }
  q.jobs.push({
    id: "suppressedjob",
    to: "dsn@example.com",
    subject: "Queued before suppression check",
    body: "should be dropped",
    created_at: Date.now(),
    attempts: 0,
    next_attempt_at: Date.now() + 600000,
    status: "pending",
    last_error: "",
    lease_until: 0,
    smtp_code: 0,
  });
  writeFileSync(supQ, JSON.stringify(q) + "\n");
  const dsnRcptBefore = smtp.rcptLog.length;
  s = await startChat(exe, supArgs, supPort);
  servers.push(s);
  await waitFor(() => !readJson(supQ).jobs.some((j) => j.id === "suppressedjob"), "suppressed queued job dropped");
  check(smtp.rcptLog.length === dsnRcptBefore, "dropped suppressed job is never sent over SMTP");
  const logs2 = s.getStdout() + s.getStderr();
  check(logs2.includes("mail queue dropped suppressed job id=suppressedjob to=d***@example.com reason=address is on the suppression list"), "dropped job is logged with a clear reason and masked address");
  const audit4 = readFileSync(path.join(supDir, "audit.jsonl"), "utf8");
  check(audit4.includes('"event":"mail_suppressed_drop"') && audit4.includes('"target":"d***@example.com"'), "dropped suppressed job is audited with masked address");
  check(!audit4.includes("dsn@example.com"), "audit does not contain the full dropped address");

  // After clearing, future send tries the address again (SMTP now accepts hard@).
  smtp.rejectHard = false;
  const hardBefore = smtp.rcptLog.filter((r) => r.addr.includes("HARD@")).length;
  const forgot2 = await getForm(supBase, "/forgot", "198.51.100.80");
  const forgotRes2 = await postRaw(supBase, "/forgot", formBody(forgot2.csrf, { username: "harduser" }), "198.51.100.80", forgot2.cookie);
  check(forgotRes2.status === 200, "forgot after clear answers generically");
  await forgotRes2.text();
  await waitFor(() => smtp.rcptLog.filter((r) => r.addr.includes("HARD@")).length > hardBefore, "cleared address is tried again");
  check(smtp.rcptLog.filter((r) => r.addr.includes("HARD@")).slice(-1)[0].code === 250, "cleared address can be delivered again");
  await waitFor(() => smtp.messages.some((m) => m.includes("To: hard@example.com")), "cleared address receives mail");
  check(!readJson(supFile).entries.some((e) => e.email === "hard@example.com"), "successful send does not re-suppress the address");

  await stopChat(s);
  servers = servers.filter((x) => x !== s);
  console.log(
    "dkim: " + checks + " checks; keygen + DNS TXT, Ed25519 and RSA (rsa-sha256) signing/verify round trips and negatives, Node crypto cross-check, DKIM signed mail over file and SMTP, fail-closed missing/unreadable/wrong key, 5xx/DSN suppression, 4xx not suppressed, skip, queued drop, admin view/clear/CSRF",
  );
} finally {
  for (const s of servers) await stopChat(s);
  for (const smtp of smtps) await smtp.stop();
  try {
    chmodSync(path.join(work, "unreadable.key"), 0o600);
  } catch {}
  rmSync(work, { recursive: true, force: true });
}
