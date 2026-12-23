#!/usr/bin/env node
import { EXPECTED_SUITE_CHECKS } from "./doc_counts.mjs";
// v0.53 passkeys (WebAuthn), audit hash chain and email-change warning tests.
// Run from the repository root: node scripts/test_passkeys.mjs
//
// - std/cbor pure-Velith decoder against known vectors and malformed input
// - software authenticator (P-256 key, real CBOR attestation and ECDSA assertions)
// - HTTP layer: registration, passwordless usernameless and typed sign-in,
//   2FA-step passkey, delete, recent-session/CSRF/origin/verified checks
// - negatives: wrong challenge, replay, wrong origin, wrong RP ID, bad signature,
//   downgraded flags, counter regression, unknown credential, tampered CBOR,
//   unsupported algorithm, duplicate credential
// - velith audit-verify: intact chain, rotated .1 + current order, tamper and
//   broken-link detection with non-zero exit
// - email-change warning mail to the old address, no secrets

import { spawn, spawnSync } from "node:child_process";
import net from "node:net";
import path from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";
import { createHash, createPrivateKey, createPublicKey, generateKeyPairSync, randomBytes, sign as cryptoSign } from "node:crypto";
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync, copyFileSync } from "node:fs";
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
  return (csrf ? "csrf_token=" + encodeURIComponent(csrf) : "") + (rest ? (csrf ? "&" : "") + rest : "");
}

function cookieNamed(setCookies, name) {
  return setCookies.map((c) => c.split(";")[0]).find((c) => c.startsWith(name + "=")) || "";
}

async function signup(base, username, email, password, ip = "198.51.100.10") {
  const f = await getForm(base, "/signup", ip);
  const r = await postRaw(base, "/signup", formBody(f.csrf, { username, email, password }), ip, f.cookie);
  await r.text();
  return r.status;
}

async function login(base, username, password, ip = "198.51.100.11", ua = "Mozilla/5.0 Firefox/128.0") {
  const f = await getForm(base, "/login", ip, "", ua);
  const r = await postRaw(base, "/login", formBody(f.csrf, { username, password }), ip, f.cookie, ua);
  const text = await r.text();
  return {
    status: r.status,
    text,
    location: r.headers.get("location") || "",
    session: cookieNamed(r.headers.getSetCookie(), "velith_session"),
    pending: cookieNamed(r.headers.getSetCookie(), "velith_2fa"),
    setCookies: r.headers.getSetCookie(),
  };
}

function readJson(pathname) {
  return JSON.parse(readFileSync(pathname, "utf8"));
}

// ---- CBOR encoder for test fixtures (the server only decodes) ----
function cborHead(major, n) {
  if (n < 24) return Buffer.from([(major << 5) | n]);
  if (n < 256) return Buffer.from([(major << 5) | 24, n]);
  if (n < 65536) return Buffer.from([(major << 5) | 25, (n >> 8) & 255, n & 255]);
  return Buffer.from([(major << 5) | 26, (n >>> 24) & 255, (n >>> 16) & 255, (n >>> 8) & 255, n & 255]);
}
function cbor(value) {
  if (typeof value === "number") {
    if (!Number.isInteger(value)) throw new Error("only integer CBOR in tests");
    return value >= 0 ? cborHead(0, value) : cborHead(1, -1 - value);
  }
  if (typeof value === "string") {
    const b = Buffer.from(value, "utf8");
    return Buffer.concat([cborHead(3, b.length), b]);
  }
  if (Buffer.isBuffer(value)) return Buffer.concat([cborHead(2, value.length), value]);
  if (Array.isArray(value)) return Buffer.concat([cborHead(4, value.length), ...value.map(cbor)]);
  if (value instanceof Map) {
    const parts = [cborHead(5, value.size)];
    for (const [k, v] of value) parts.push(cbor(k), cbor(v));
    return Buffer.concat(parts);
  }
  if (value && typeof value === "object" && "bytes" in value) return cbor(value.bytes);
  if (value === true) return Buffer.from([0xf5]);
  if (value === false) return Buffer.from([0xf4]);
  if (value === null) return Buffer.from([0xf6]);
  throw new Error("unsupported CBOR test value");
}

const b64u = (buf) => Buffer.from(buf).toString("base64url");
const sha256 = (buf) => createHash("sha256").update(buf).digest();

class SoftwareAuthenticator {
  constructor(rpId) {
    this.pair = generateKeyPairSync("ec", { namedCurve: "prime256v1" });
    const raw = this.pair.publicKey.export({ type: "spki", format: "der" }).subarray(-65);
    this.x = raw.subarray(1, 33);
    this.y = raw.subarray(33, 65);
    this.credId = randomBytes(20);
    this.cose = cbor(new Map([
      [1, 2], [3, -7], [-1, 1],
      [-2, { bytes: this.x }], [-3, { bytes: this.y }],
    ]));
    this.counter = 0;
  }
  clientData(type, challenge, origin, extra = {}) {
    return Buffer.from(JSON.stringify({ type, challenge, origin, crossOrigin: false, ...extra }), "utf8");
  }
  authData(rpId, flags, counter, includeCred = false, credId = this.credId, cose = this.cose) {
    const rp = sha256(Buffer.from(rpId, "utf8"));
    const head = Buffer.alloc(37);
    rp.copy(head, 0);
    head[32] = flags;
    head.writeUInt32BE(counter >>> 0, 33);
    if (!includeCred) return head;
    const tail = Buffer.alloc(18);
    tail.writeUInt16BE(credId.length, 16);
    return Buffer.concat([head, tail, credId, cose]);
  }
  registration({ rpId, origin, challenge, flags = 0x45, counter = 1, credId = this.credId, cose = this.cose, fmt = "none", clientChallenge = challenge, clientOrigin = origin, attExtra = null }) {
    const cd = this.clientData("webauthn.create", clientChallenge, clientOrigin);
    const ad = this.authData(rpId, flags, counter, true, credId, cose);
    const att = cbor(new Map([["fmt", fmt], ["attStmt", new Map()], ["authData", { bytes: ad }]]));
    return {
      id: b64u(credId),
      challenge,
      clientDataJSON: b64u(cd),
      attestationObject: b64u(attExtra ? attExtra(att) : att),
      rawAtt: att,
    };
  }
  assertion({ rpId, origin, challenge, flags = 0x05, counter = null, credId = this.credId, clientChallenge = challenge, clientOrigin = origin, key = null }) {
    const useCounter = counter === null ? this.counter + 1 : counter;
    const cd = this.clientData("webauthn.get", clientChallenge, clientOrigin);
    const ad = this.authData(rpId, flags, useCounter, false, credId);
    const keyObj = key || this.pair.privateKey;
    const sig = cryptoSign("sha256", Buffer.concat([ad, sha256(cd)]), { key: keyObj, dsaEncoding: "der" });
    return {
      id: b64u(credId),
      challenge,
      clientDataJSON: b64u(cd),
      authenticatorData: b64u(ad),
      signature: b64u(sig),
      counter: useCounter,
    };
  }
}

// ---- 0. CBOR known vectors through pure-Velith std/cbor ----
function cborProbe(work) {
  const vectors = [
    ["uint0", [0x00]],
    ["uint23", [0x17]],
    ["uint42", [0x18, 0x2a]],
    ["uint1000", [0x19, 0x03, 0xe8]],
    ["neg1", [0x20]],
    ["neg1000", [0x39, 0x03, 0xe7]],
    ["bytes", [0x43, 1, 2, 3]],
    ["text", [0x63, 0x61, 0x62, 0x63]],
    ["array", [0x82, 1, 2]],
    ["map", [0xa2, 1, 2, 3, 4]],
    ["true", [0xf5]],
    ["false", [0xf4]],
    ["null", [0xf6]],
    ["bignum64", [0x1b, 0, 0, 0, 1, 0, 0, 0, 0]],
    ["indefBytes", [0x5f, 0x41, 0x01, 0xff]],
    ["indefArray", [0x9f, 0x01, 0xff]],
    ["trailing", [0x01, 0x02]],
    ["truncated", [0x18]],
    ["hugeLen", [0x5a, 0x7f, 0xff, 0xff, 0xff]],
    ["badUtf8", [0x62, 0xff, 0xfe]],
    ["nonMinimal", [0x18, 0x17]],
    ["tag", [0xc0, 0x60]],
    ["float", [0xfa, 0x3f, 0x80, 0x00, 0x00]],
    ["empty", []],
  ];
  const lines = [
    'import std::cbor as cbor',
    'fn describe(v: cbor::CborValue) -> String {',
    '    return match v {',
    '        cbor::CborValue::UInt(n) => "uint:" + from_int(n),',
    '        cbor::CborValue::NegInt(n) => "neg:" + from_int(n),',
    '        cbor::CborValue::Bytes(b) => "bytes:" + from_int(len(b)),',
    '        cbor::CborValue::Text(t) => "text:" + t,',
    '        cbor::CborValue::Array(xs) => "array:" + from_int(len(xs)),',
    '        cbor::CborValue::Map(ps) => "map:" + from_int(len(ps)),',
    '        cbor::CborValue::Bool(b) => "bool",',
    '        cbor::CborValue::Null => "null",',
    '    }',
    '}',
    'fn main() {',
  ];
  for (const [name, bytes] of vectors) {
    lines.push(`    let r_${name} = cbor::cbor_decode([${bytes.join(", ")}])`);
    lines.push(`    match r_${name} {`);
    lines.push(`        Result::Ok(v) => print("${name}=ok:" + describe(v)),`);
    lines.push(`        Result::Err(e) => print("${name}=err"),`);
    lines.push(`    }`);
  }
  lines.push("}");
  const src = path.join(root, "probe-passkeys-tmp.vel");
  writeFileSync(src, lines.join("\n") + "\n");
  const exe = path.join(work, "cbor-probe");
  try {
    const b = spawnSync(process.execPath, [cli, "build", src, "-o", exe], { cwd: root, encoding: "utf8" });
    check(b.status === 0, "cbor probe builds: " + (b.stderr || ""));
    const r = spawnSync(exe, [], { encoding: "utf8" });
    check(r.status === 0, "cbor probe runs");
    const map = new Map();
    for (const line of r.stdout.split("\n")) {
      const i = line.indexOf("=");
      if (i > 0) map.set(line.slice(0, i), line.slice(i + 1));
    }
    const expectOk = {
      uint0: "uint:0", uint23: "uint:23", uint42: "uint:42", uint1000: "uint:1000",
      neg1: "neg:-1", neg1000: "neg:-1000", bytes: "bytes:3", text: "text:abc",
      array: "array:2", map: "map:2", true: "bool", false: "bool", null: "null",
    };
    for (const [name, want] of Object.entries(expectOk)) {
      check(map.get(name) === "ok:" + want, `cbor ${name} => ${want}, got ${map.get(name)}`);
    }
    for (const name of ["bignum64", "indefBytes", "indefArray", "trailing", "truncated", "hugeLen", "badUtf8", "nonMinimal", "tag", "float", "empty"]) {
      check(map.get(name) === "err", `cbor rejects ${name}, got ${map.get(name)}`);
    }
  } finally {
    rmSync(src, { force: true });
  }
}

// ---- HTTP helpers for passkey ceremonies ----
async function optionsPost(base, urlPath, fields, ip, cookie = "", headers = {}, ua = "Mozilla/5.0 Firefox/128.0") {
  const r = await fetch(base + urlPath, {
    method: "POST",
    redirect: "manual",
    headers: {
      "content-type": "application/x-www-form-urlencoded",
      "x-forwarded-for": ip,
      "user-agent": ua,
      ...(cookie ? { cookie } : {}),
      ...headers,
    },
    body: formBody("", fields),
  });
  return { status: r.status, headers: r.headers, setCookies: r.headers.getSetCookie(), json: await r.json().catch(() => null) };
}

async function finishPost(base, urlPath, fields, ip, cookie = "", headers = {}, ua = "Mozilla/5.0 Firefox/128.0") {
  const r = await fetch(base + urlPath, {
    method: "POST",
    redirect: "manual",
    headers: {
      "content-type": "application/x-www-form-urlencoded",
      "x-forwarded-for": ip,
      "user-agent": ua,
      ...(cookie ? { cookie } : {}),
      ...headers,
    },
    body: formBody("", fields),
  });
  const text = await r.text();
  let json = null;
  try { json = JSON.parse(text); } catch {}
  return { status: r.status, headers: r.headers, setCookies: r.headers.getSetCookie(), text, json };
}

async function registerPasskey(base, origin, csrf, cookie, ip, auth, rpId, counter = 1) {
  const o = await optionsPost(base, "/account/passkeys/register-options", { csrf_token: csrf }, ip, cookie, { origin });
  if (o.status !== 200) return { options: o, finish: null };
  const payload = auth.registration({ rpId, origin, challenge: o.json.challenge, counter });
  const f = await finishPost(base, "/account/passkeys/register-finish", { csrf_token: csrf, label: "Test key", payload: JSON.stringify(payload) }, ip, cookie, { origin });
  if (f.status === 200) auth.counter = counter;
  return { options: o, finish: f, payload };
}

// "Use a passkey" button on the 2FA page
async function passkeyLogin(base, origin, username, auth, rpId, ip, opts = {}) {
  const o = await optionsPost(base, "/login/passkey/options", { username: opts.optionsUsername ?? username }, ip, opts.cookie || "", { origin, ...(opts.optionsHeaders || {}) });
  if (o.status !== 200) return { options: o, finish: null };
  const payload = auth.assertion({ rpId, origin, challenge: o.json.challenge, ...(opts.assertion || {}) });
  const f = await finishPost(base, "/login/passkey/finish", { payload: JSON.stringify(payload) }, ip, opts.finishCookie || "", { origin, ...(opts.finishHeaders || {}) });
  return { options: o, finish: f, payload };
}

const work = mkdtempSync(path.join(tmpdir(), "velith-passkeys-"));
const exe = path.join(work, "chat-server");
let servers = [];
try {
  const build = spawnSync(process.execPath, [cli, "build", "examples/chat-server/main.vel", "-o", exe], { cwd: root, encoding: "utf8" });
  check(build.status === 0 && existsSync(exe), "chat server compiles: " + (build.stderr || ""));
  cborProbe(work);

  // ---- 1. Server with an account and a registered passkey ----
  const dir = path.join(work, "main");
  const port = await freePort();
  const s = await startChat(exe, ["--port", String(port), "--data", dir, "--allow-unverified-chat"], port);
  servers.push(s);
  const base = `http://127.0.0.1:${port}`;
  const origin = base;
  const host = `127.0.0.1:${port}`;
  const rpId = "127.0.0.1";
  const ip = "198.51.100.30";
  check((await signup(base, "alice", "alice@example.com", "correct horse battery", ip)) === 200, "alice signs up");
  const al = await login(base, "alice", "correct horse battery", ip);
  check(al.status === 303 && al.session.startsWith("velith_session="), "alice logs in with password");
  const page = await getForm(base, "/account/passkeys", ip, al.session);
  check(page.status === 200 && page.html.includes("Passkeys: alice") && page.html.includes("/passkey.js") && page.html.includes("You have not added a passkey yet."), "passkeys page lists none and loads script");
  const accountPage = await getForm(base, "/account", ip, al.session);
  check(accountPage.status === 200 && accountPage.html.includes("/account/passkeys"), "account page links passkeys");
  const jsRes = await fetch(base + "/passkey.js");
  const jsText = await jsRes.text();
  check(jsRes.status === 200 && jsRes.headers.get("content-type").includes("javascript") && jsText.includes("navigator.credentials") && jsText.includes("does not support passkeys"), "passkey.js served with progressive fallback");
  const loginPassPage = await getForm(base, "/login/passkey", "198.51.100.31");
  check(loginPassPage.status === 200 && loginPassPage.html.includes("Use a passkey") && loginPassPage.html.includes("/passkey.js"), "login/passkey page offers passkey button and script");
  const csrf = page.csrf;

  // account route CSRF and Origin
  const noCsrf = await optionsPost(base, "/account/passkeys/register-options", {}, ip, al.session, { origin });
  check(noCsrf.status === 403, "register-options without CSRF is rejected");
  const badCsrf = await optionsPost(base, "/account/passkeys/register-options", { csrf_token: "x".repeat(43) }, ip, al.session, { origin });
  check(badCsrf.status === 403, "register-options with wrong CSRF is rejected");
  const badOrigin = await optionsPost(base, "/account/passkeys/register-options", { csrf_token: csrf }, ip, al.session, { origin: "https://evil.example" });
  check(badOrigin.status === 403, "register-options with wrong Origin is rejected");
  const noSession = await optionsPost(base, "/account/passkeys/register-options", { csrf_token: csrf }, ip, "", { origin });
  check(noSession.status === 403 || noSession.status === 401, "register-options without a session is rejected");

  // options
  const auth = new SoftwareAuthenticator(rpId);
  const auth2 = new SoftwareAuthenticator(rpId);
  const opt = await optionsPost(base, "/account/passkeys/register-options", { csrf_token: csrf }, ip, al.session, { origin });
  check(opt.status === 200 && opt.json && opt.json.challenge.length >= 32, "register-options returns a challenge");
  check(opt.json.rp.id === rpId && opt.json.rp.name === "Velith Chat", "register-options RP ID comes from Host");
  check(opt.json.pubKeyCredParams.length === 1 && opt.json.pubKeyCredParams[0].alg === -7 && opt.json.pubKeyCredParams[0].type === "public-key", "register-options offers ES256 only");
  check(opt.json.attestation === "none" && opt.json.authenticatorSelection.userVerification === "required", "register-options asks for none attestation and UV");
  check(Array.isArray(opt.json.excludeCredentials) && opt.json.excludeCredentials.length === 0, "register-options excludeCredentials starts empty");
  const tokens = readJson(path.join(dir, "tokens.json"));
  const regTok = tokens.tokens.find((t) => t.kind === "webauthn_register" && t.username === "alice");
  check(!!regTok && regTok.token_hash.length === 64 && regTok.token_hash !== opt.json.challenge, "challenge stored as hash in tokens.json, not plaintext");
  check(!readFileSync(path.join(dir, "tokens.json"), "utf8").includes(opt.json.challenge), "tokens.json does not contain the raw challenge");

  // registration negatives, each with a fresh challenge
  async function tryRegister(make, label, expectStatus = 400) {
    const o = await optionsPost(base, "/account/passkeys/register-options", { csrf_token: csrf }, ip, al.session, { origin });
    check(o.status === 200, "fresh challenge for " + label);
    const payload = make(o.json.challenge);
    const f = await finishPost(base, "/account/passkeys/register-finish", { csrf_token: csrf, label: label, payload: JSON.stringify(payload) }, ip, al.session, { origin });
    check(f.status === expectStatus, `${label}: expected HTTP ${expectStatus}, got ${f.status}: ${f.text}`);
    return f;
  }
  const wrongChallenge = await tryRegister((c) => auth.registration({ rpId, origin, challenge: c, clientChallenge: "A".repeat(43) }), "wrong challenge");
  check(wrongChallenge.json && /challenge/i.test(wrongChallenge.json.error), "wrong challenge error names challenge");
  const unknownChallengePayload = auth.registration({ rpId, origin, challenge: "B".repeat(43) });
  const unknownChallengeRes = await finishPost(base, "/account/passkeys/register-finish", { csrf_token: csrf, payload: JSON.stringify(unknownChallengePayload) }, ip, al.session, { origin });
  check(unknownChallengeRes.status === 400, "unissued challenge is rejected");
  const wrongOrigin = await tryRegister((c) => auth.registration({ rpId, origin, challenge: c, clientOrigin: "https://evil.example" }), "wrong origin");
  check(/origin/i.test(wrongOrigin.json.error), "wrong origin error names origin");
  const wrongRp = await tryRegister((c) => auth.registration({ rpId: "evil.example", origin, challenge: c }), "wrong rp id");
  check(/RP ID/i.test(wrongRp.json.error), "wrong RP ID error names RP ID");
  const badCbor = await tryRegister((c) => {
    const p = auth.registration({ rpId, origin, challenge: c });
    const att = Buffer.from(p.attestationObject, "base64url");
    att[0] ^= 0xff;
    return { ...p, attestationObject: b64u(att) };
  }, "tampered cbor");
  check(/CBOR|attestation|CBOR/i.test(badCbor.json.error), "tampered CBOR is refused");
  const upClear = await tryRegister((c) => auth.registration({ rpId, origin, challenge: c, flags: 0x44 }), "registration UP cleared");
  check(/UP/i.test(upClear.json.error), "registration without UP is refused");
  const uvClear = await tryRegister((c) => auth.registration({ rpId, origin, challenge: c, flags: 0x41 }), "registration UV cleared");
  check(/UV/i.test(uvClear.json.error), "registration without UV is refused");
  const atClear = await tryRegister((c) => auth.registration({ rpId, origin, challenge: c, flags: 0x05 }), "registration AT cleared");
  check(/AT/i.test(atClear.json.error), "registration without AT is refused");
  const fmtPacked = await tryRegister((c) => auth.registration({ rpId, origin, challenge: c, fmt: "packed" }), "attestation fmt packed");
  check(/fmt/i.test(fmtPacked.json.error), "attestation fmt packed is refused");
  const badAlgAuth = new SoftwareAuthenticator(rpId);
  badAlgAuth.cose = cbor(new Map([[1, 2], [3, -8], [-1, 1], [-2, { bytes: badAlgAuth.x }], [-3, { bytes: badAlgAuth.y }]]));
  const badAlg = await tryRegister((c) => badAlgAuth.registration({ rpId, origin, challenge: c }), "unsupported algorithm");
  check(/ES256|algorithm/i.test(badAlg.json.error), "COSE alg -8 is refused with a clear typed error");

  // good registration
  const reg = await optionsPost(base, "/account/passkeys/register-options", { csrf_token: csrf }, ip, al.session, { origin });
  check(reg.status === 200, "registration options issued");
  const regPayload = auth.registration({ rpId, origin, challenge: reg.json.challenge, counter: 1 });
  const regFinish = await finishPost(base, "/account/passkeys/register-finish", { csrf_token: csrf, label: "Laptop key", payload: JSON.stringify(regPayload) }, ip, al.session, { origin });
  check(regFinish.status === 200 && regFinish.json && regFinish.json.ok === true && regFinish.json.redirect === "/account/passkeys", "registration finish succeeds: " + regFinish.text);
  const stored = readJson(path.join(dir, "passkeys.json"));
  const storedKey = stored.passkeys.find((p) => p.username === "alice");
  check(!!storedKey && storedKey.cred_id === b64u(auth.credId) && storedKey.public_key === b64u(auth.cose), "passkeys.json stores credId and COSE public key");
  check(storedKey.sign_count === 1 && storedKey.label === "Laptop key" && storedKey.created_at > 0 && storedKey.last_used_at === 0, "passkeys.json stores sign count, label and timestamps");
  check(!JSON.stringify(stored).toLowerCase().includes("private") && !JSON.stringify(stored).includes(b64u(Buffer.from(auth.x)) + "secret"), "passkeys.json never stores private keys");
  check(!readFileSync(path.join(dir, "users.json"), "utf8").includes(storedKey.cred_id), "credential is not duplicated in users.json");
  const auditLines = readFileSync(path.join(dir, "audit.jsonl"), "utf8").trim().split("\n").map((l) => JSON.parse(l));
  check(auditLines.some((e) => e.event === "passkey_registered" && e.actor === "alice"), "passkey_registered is audited");
  const afterRegPage = await getForm(base, "/account/passkeys", ip, al.session);
  check(afterRegPage.html.includes("Laptop key") && afterRegPage.html.includes(b64u(auth.credId).slice(0, 10)), "passkey page lists the new passkey");

  // replay registration payload (challenge already consumed)
  const replayReg = await finishPost(base, "/account/passkeys/register-finish", { csrf_token: csrf, label: "Replay", payload: JSON.stringify(regPayload) }, ip, al.session, { origin });
  check(replayReg.status === 400, "replayed registration challenge is rejected");
  // duplicate credential with a fresh challenge
  const dupOpt = await optionsPost(base, "/account/passkeys/register-options", { csrf_token: csrf }, ip, al.session, { origin });
  check(dupOpt.json.excludeCredentials.some((c) => c.id === b64u(auth.credId)), "register-options excludes existing credential ids");
  const dupPayload = auth.registration({ rpId, origin, challenge: dupOpt.json.challenge });
  const dupRes = await finishPost(base, "/account/passkeys/register-finish", { csrf_token: csrf, payload: JSON.stringify(dupPayload) }, ip, al.session, { origin });
  check(dupRes.status === 409, "duplicate credential is refused");

  // ---- 2. Passwordless sign-in (usernameless and typed username) ----
  const um = await passkeyLogin(base, origin, "", auth, rpId, ip, { assertion: { counter: 2 } });
  check(um.options.status === 200 && um.options.json.allowCredentials.length === 0, "usernameless options return empty allowCredentials");
  check(um.finish.status === 200 && um.finish.json && um.finish.json.ok === true && um.finish.json.redirect === "/", "usernameless passkey sign-in succeeds: " + (um.finish && um.finish.text));
  const sessionFromPasskey = cookieNamed(um.finish.setCookies, "velith_session");
  check(sessionFromPasskey.startsWith("velith_session="), "passkey sign-in sets a session cookie");
  const afterLogin = await getForm(base, "/account", ip, sessionFromPasskey);
  check(afterLogin.status === 200 && afterLogin.html.includes("Account: alice"), "session from passkey reaches the account page");
  const storedAfter = readJson(path.join(dir, "passkeys.json")).passkeys.find((p) => p.username === "alice");
  check(storedAfter.sign_count === 2 && storedAfter.last_used_at > 0, "sign counter and last_used_at advance after sign-in");

  const typed = await passkeyLogin(base, origin, "alice", auth, rpId, ip, { assertion: { counter: 3 } });
  check(typed.options.json.allowCredentials.length === 1 && typed.options.json.allowCredentials[0].id === b64u(auth.credId), "typed username options include that account's credential");
  check(typed.finish.status === 200 && typed.finish.json.ok === true, "typed-username passkey sign-in succeeds");

  // password login for bob to get a passkey session for alice; bob has no passkey
  check((await signup(base, "bob", "bob@example.com", "another long password", "198.51.100.32")) === 200, "bob signs up");
  const bob = await login(base, "bob", "another long password", "198.51.100.32");
  const bobCsrf = (await getForm(base, "/account/passkeys", "198.51.100.32", bob.session)).csrf;
  const bobPage = await getForm(base, "/account/passkeys", "198.51.100.32", bob.session);
  check(bobPage.status === 200, "bob opens passkeys page");
  check((await signup(base, "carol", "carol@example.com", "carol long password", "198.51.100.33")) === 200, "carol signs up");
  const carol = await login(base, "carol", "carol long password", "198.51.100.33");
  const carolCsrf = (await getForm(base, "/account/passkeys", "198.51.100.33", carol.session)).csrf;

  // ---- 3. Sign-in negatives ----
  // wrong challenge in clientData
  const wcOpt = await optionsPost(base, "/login/passkey/options", { username: "alice" }, ip, "", { origin });
  const wcPayload = auth.assertion({ rpId, origin, challenge: wcOpt.json.challenge, clientChallenge: "C".repeat(43), counter: 4 });
  const wcRes = await finishPost(base, "/login/passkey/finish", { payload: JSON.stringify(wcPayload) }, ip, "", { origin });
  check(wcRes.status === 401 && /challenge/i.test(wcRes.json.error), "assertion with wrong challenge is rejected");
  // replay a successful assertion
  const replayOpt = await optionsPost(base, "/login/passkey/options", { username: "alice" }, ip, "", { origin });
  const replayPayload = auth.assertion({ rpId, origin, challenge: replayOpt.json.challenge, counter: 4 });
  const replayFirst = await finishPost(base, "/login/passkey/finish", { payload: JSON.stringify(replayPayload) }, ip, "", { origin });
  check(replayFirst.status === 200, "assertion baseline succeeds before replay");
  const replaySecond = await finishPost(base, "/login/passkey/finish", { payload: JSON.stringify(replayPayload) }, ip, "", { origin });
  check(replaySecond.status === 401 && /challenge/i.test(replaySecond.json.error), "replayed assertion challenge is rejected");
  // wrong origin
  const wo = await passkeyLogin(base, origin, "alice", auth, rpId, ip, { assertion: { counter: 5, clientOrigin: "https://evil.example" } });
  check(wo.finish.status === 401 && /origin/i.test(wo.finish.json.error), "assertion from wrong origin is rejected");
  // wrong RP ID
  const wr = await passkeyLogin(base, origin, "alice", auth, rpId, ip, { assertion: { counter: 5, rpId: "evil.example" } });
  check(wr.finish.status === 401 && /RP ID/i.test(wr.finish.json.error), "assertion for wrong RP ID is rejected");
  // bad signature
  const otherKey = generateKeyPairSync("ec", { namedCurve: "prime256v1" }).privateKey;
  const bs = await passkeyLogin(base, origin, "alice", auth, rpId, ip, { assertion: { counter: 5, key: otherKey } });
  check(bs.finish.status === 401 && /signature/i.test(bs.finish.json.error), "assertion with bad signature is rejected");
  // downgraded flags: UP cleared, UV cleared
  const dfUp = await passkeyLogin(base, origin, "alice", auth, rpId, ip, { assertion: { counter: 5, flags: 0x04 } });
  check(dfUp.finish.status === 401 && /UP/i.test(dfUp.finish.json.error), "assertion without UP is rejected");
  const dfUv = await passkeyLogin(base, origin, "alice", auth, rpId, ip, { assertion: { counter: 5, flags: 0x01 } });
  check(dfUv.finish.status === 401 && /UV/i.test(dfUv.finish.json.error), "assertion without UV is rejected");
  const dfAt = await passkeyLogin(base, origin, "alice", auth, rpId, ip, { assertion: { counter: 5, flags: 0x45 } });
  check(dfAt.finish.status === 401 && /AT/i.test(dfAt.finish.json.error), "assertion with AT set is rejected");
  // counter regression: stored counter is 4 now, use 2
  const cr = await passkeyLogin(base, origin, "alice", auth, rpId, ip, { assertion: { counter: 2 } });
  check(cr.finish.status === 401 && /counter/i.test(cr.finish.json.error), "counter regression is rejected");
  const crEq = await passkeyLogin(base, origin, "alice", auth, rpId, ip, { assertion: { counter: 4 } });
  check(crEq.finish.status === 401 && /counter/i.test(crEq.finish.json.error), "counter repeat is rejected");
  // unknown credential
  const unknown = new SoftwareAuthenticator(rpId);
  const unk = await passkeyLogin(base, origin, "", unknown, rpId, ip, { assertion: { counter: 1 } });
  check(unk.finish.status === 401 && /Unknown passkey/i.test(unk.finish.json.error), "unknown credential is rejected");
  // wrong account binding: bob's options with alice's credential
  const wrongAcct = await passkeyLogin(base, origin, "bob", auth, rpId, ip, { assertion: { counter: 5 } });
  check(wrongAcct.finish.status === 401 && /does not belong/i.test(wrongAcct.finish.json.error), "typed username cannot use another account's passkey");
  // Origin required on login passkey routes
  const badOriginLogin = await optionsPost(base, "/login/passkey/options", { username: "alice" }, ip, "", { origin: "https://evil.example" });
  check(badOriginLogin.status === 403, "login passkey options rejects wrong Origin");
  check(auditLines.length >= 1, "audit log has entries");
  const auditAfterNeg = readFileSync(path.join(dir, "audit.jsonl"), "utf8").trim().split("\n").map((l) => JSON.parse(l));
  check(auditAfterNeg.some((e) => e.event === "passkey_register_failed"), "failed passkey registration is audited");
  check(auditAfterNeg.some((e) => e.event === "passkey_login_failed" && /unknown_credential/.test(e.detail)), "failed passkey sign-in is audited");
  check(auditAfterNeg.some((e) => e.event === "passkey_login_success" && /passwordless/.test(e.detail)), "passkey login success is audited");

  // ---- 4. Synced passkey zero counter rule ----
  const zeroAuth = new SoftwareAuthenticator(rpId);
  const zeroReg = await registerPasskey(base, origin, csrf, al.session, ip, zeroAuth, rpId, 0);
  check(zeroReg.finish.status === 200, "second passkey with zero counter registers");
  const zeroStored = readJson(path.join(dir, "passkeys.json")).passkeys.find((p) => p.cred_id === b64u(zeroAuth.credId));
  check(zeroStored.sign_count === 0, "zero sign count stored");
  const z1 = await passkeyLogin(base, origin, "alice", zeroAuth, rpId, ip, { assertion: { counter: 0 } });
  check(z1.finish.status === 200, "zero counter assertion accepted (synced passkey rule): " + (z1.finish && z1.finish.text));
  const z2 = await passkeyLogin(base, origin, "alice", zeroAuth, rpId, ip, { assertion: { counter: 0 } });
  check(z2.finish.status === 200, "zero counter assertion repeated still accepted");
  const z3 = await passkeyLogin(base, origin, "alice", zeroAuth, rpId, ip, { assertion: { counter: 1 } });
  check(z3.finish.status === 200, "zero-to-one counter advances");
  const z4 = await passkeyLogin(base, origin, "alice", zeroAuth, rpId, ip, { assertion: { counter: 1 } });
  check(z4.finish.status === 401, "after advancing past zero, counter must increase");

  // ---- 5. 2FA step offers passkey ----
  // Enable TOTP on bob's account record so password login stops at the 2FA step.
  {
    const usersPath = path.join(dir, "users.json");
    const users = readJson(usersPath);
    const rows = Array.isArray(users) ? users : users.users;
    const b = rows.find((u) => u.username === "bob");
    b.totp_enabled = true;
    b.totp_secret = "";
    writeFileSync(usersPath, JSON.stringify(users, null, 2) + "\n");
    // bob needs a passkey; register one while he was signed in (bob still has session cookie).
    const bobReg = await registerPasskey(base, origin, bobCsrf, bob.session, "198.51.100.32", auth2, rpId);
    check(bobReg.finish && bobReg.finish.status === 200, "bob registers a passkey: " + (bobReg.finish && bobReg.finish.text), "bob register");
    const bobPassword = await login(base, "bob", "another long password", "198.51.100.34");
    check(bobPassword.status === 200 && bobPassword.pending.startsWith("velith_2fa="), "bob password login stops at 2FA step");
    const twofa = await getForm(base, "/login/2fa", "198.51.100.34", bobPassword.pending, "Mozilla/5.0 Firefox/128.0");
    check(twofa.status === 200 && twofa.html.includes("Use a passkey instead") && twofa.html.includes("/passkey.js"), "2FA page offers use a passkey alongside code form");
    const twofaLogin = await passkeyLogin(base, origin, "bob", auth2, rpId, "198.51.100.34", {
      cookie: bobPassword.pending,
      finishCookie: bobPassword.pending,
      assertion: { counter: 2 },
    });
    check(twofaLogin.finish.status === 200 && twofaLogin.finish.json.ok === true, "passkey completes the 2FA step: " + (twofaLogin.finish && twofaLogin.finish.text));
    const bobSession = cookieNamed(twofaLogin.finish.setCookies, "velith_session");
    check(bobSession.startsWith("velith_session="), "2FA passkey step sets a session cookie");
    const cleared = twofaLogin.finish.setCookies.some((c) => c.startsWith("velith_2fa=;"));
    check(cleared, "2FA passkey step clears the pending cookie");
    const bobAccount = await getForm(base, "/account", "198.51.100.34", bobSession);
    check(bobAccount.status === 200 && bobAccount.html.includes("Account: bob"), "2FA passkey session reaches bob's account");
    const auditTwofa = readFileSync(path.join(dir, "audit.jsonl"), "utf8").trim().split("\n").map((l) => JSON.parse(l));
    check(auditTwofa.some((e) => e.event === "passkey_login_success" && /passwordless_2fa_step/.test(e.detail)), "2FA passkey step is audited with its mode");
  }

  // ---- 6. Recent session, verified email, delete and last-passkey warning ----
  // stale session: edit sessions.json last_seen for alice's original session to old.
  {
    const sessionsPath = path.join(dir, "sessions.json");
    const sessions = readJson(sessionsPath);
    const entries = sessions.entries || sessions.sessions || [];
    for (const e of entries) e.last_seen = Date.now() - 16 * 60 * 1000;
    writeFileSync(sessionsPath, JSON.stringify(sessions) + "\n");
    const stale = await optionsPost(base, "/account/passkeys/register-options", { csrf_token: csrf }, ip, al.session, { origin });
    check(stale.status === 403 && /recent/i.test(stale.json.error), "stale session cannot add a passkey");
    const staleDel = await finishPost(base, "/account/passkeys/delete", { csrf_token: csrf, cred_id: b64u(zeroAuth.credId) }, ip, al.session, { origin });
    check(staleDel.status === 403 && /recent/i.test(staleDel.text), "stale session cannot delete a passkey");
  }
  const freshLogin = await login(base, "alice", "correct horse battery", "198.51.100.35");
  const freshPage = await getForm(base, "/account/passkeys", "198.51.100.35", freshLogin.session);
  const freshCsrf = freshPage.csrf;
  check(freshPage.status === 200, "fresh alice session opens passkeys page");
  // delete with missing CSRF / wrong origin
  const delNoCsrf = await finishPost(base, "/account/passkeys/delete", { cred_id: b64u(zeroAuth.credId) }, "198.51.100.35", freshLogin.session, { origin });
  check(delNoCsrf.status === 403, "delete passkey requires CSRF");
  const delBadOrigin = await finishPost(base, "/account/passkeys/delete", { csrf_token: freshCsrf, cred_id: b64u(zeroAuth.credId) }, "198.51.100.35", freshLogin.session, { origin: "https://evil.example" });
  check(delBadOrigin.status === 403, "delete passkey checks Origin");
  // deleting a cred that is not alice's is 404 (bob's passkey)
  const delOther = await finishPost(base, "/account/passkeys/delete", { csrf_token: freshCsrf, cred_id: b64u(auth2.credId) }, "198.51.100.35", freshLogin.session, { origin });
  check(delOther.status === 404, "cannot delete another account's passkey");
  // delete zero-auth key: one remains, no last warning? alice has auth and zeroAuth; after delete auth remains
  const delZero = await finishPost(base, "/account/passkeys/delete", { csrf_token: freshCsrf, cred_id: b64u(zeroAuth.credId) }, "198.51.100.35", freshLogin.session, { origin });
  check(delZero.status === 200 && delZero.text.includes("Passkey removed") && !delZero.text.includes("This was your last passkey"), "deleting one of two passkeys gives no last-passkey warning");
  // delete last alice passkey: warning clearly
  const delLast = await finishPost(base, "/account/passkeys/delete", { csrf_token: freshCsrf, cred_id: b64u(auth.credId) }, "198.51.100.35", freshLogin.session, { origin });
  check(delLast.status === 200 && delLast.text.includes("This was your last passkey") && delLast.text.includes("may not be able to recover"), "deleting the last passkey warns clearly");
  const delAudit = readFileSync(path.join(dir, "audit.jsonl"), "utf8").trim().split("\n").map((l) => JSON.parse(l));
  check(delAudit.some((e) => e.event === "passkey_deleted" && /last=1/.test(e.detail)), "passkey_deleted audit records last=1 warning");
  check(readJson(path.join(dir, "passkeys.json")).passkeys.filter((p) => p.username === "alice").length === 0, "alice's passkeys are removed from passkeys.json");
  // deleted credential can no longer sign in
  const afterDel = await passkeyLogin(base, origin, "alice", auth, rpId, ip, { assertion: { counter: 6 } });
  check(afterDel.finish.status === 401 && /Unknown passkey/i.test(afterDel.finish.json.error), "deleted credential no longer signs in");

  // ---- 7. Email-change warning to old address ----
  {
    const mailPath = path.join(dir, "mail.log");
    const before = existsSync(mailPath) ? readFileSync(mailPath, "utf8") : "";
    const emailPage = await getForm(base, "/account", "198.51.100.35", freshLogin.session);
    const r = await postRaw(base, "/account/email", formBody(emailPage.csrf, { email: "alice.new@example.com" }), "198.51.100.35", freshLogin.session, "Mozilla/5.0 Firefox/128.0", { origin });
    const text = await r.text();
    check(r.status === 200 && /Check your new address/.test(text), "email change request accepted");
    const after = readFileSync(mailPath, "utf8");
    const added = after.slice(before.length);
    check(added.includes("alice@example.com"), "warning mail is sent to the old address");
    check(/asked to be changed to alice\.new@example\.com/i.test(added), "warning mail names the requested new address");
    check(/reset your password now/i.test(added), "warning mail tells the user to reset the password");
    const warningMail = added.split(/\n(?=From:|To:|===)/).find((m) => /alice@example\.com/.test(m) && /asked to be changed/i.test(m)) || added;
    check(!/verify-email\?token=|reset\?token=/.test(warningMail), "warning mail contains no tokens or links with secrets");
    check(/alice\.new@example\.com/.test(added) && /Confirm your new Velith email/.test(added), "verification mail still goes to the new address");
  }

  // ---- 8. velith audit-verify on the live audit log ----
  {
    const outDir = path.join(work, "verify-ok");
    const r = spawnSync(process.execPath, [cli, "audit-verify", "--data", dir], { cwd: root, encoding: "utf8" });
    check(r.status === 2 && /hash chain intact/.test(r.stdout) && /verified \d+ audit entr/.test(r.stdout) && /NO ANCHOR GIVEN/.test(r.stderr), "audit-verify accepts the intact hash chain and exits 2 without an anchor: " + r.stdout + r.stderr);
    const lines = readFileSync(path.join(dir, "audit.jsonl"), "utf8").trim().split("\n");
    check(JSON.parse(lines[0]).prev === "0".repeat(64), "first audit entry links to the zero hash");
    check(JSON.parse(lines[1]).prev === JSON.parse(lines[0]).hash, "second audit entry links to the first hash");
    check(lines.every((l) => { const e = JSON.parse(l); return /^[0-9a-f]{64}$/.test(e.hash) && /^[0-9a-f]{64}$/.test(e.prev); }), "every audit entry carries prev and hash");
    // tampered entry, same chain
    const tamperedDir = path.join(work, "verify-tamper");
    spawnSync("mkdir", ["-p", tamperedDir]);
    const copyLines = [...lines];
    const t = JSON.parse(copyLines[1]);
    t.detail = t.detail + " tampered";
    copyLines[1] = JSON.stringify(t);
    writeFileSync(path.join(tamperedDir, "audit.jsonl"), copyLines.join("\n") + "\n");
    const tr = spawnSync(process.execPath, [cli, "audit-verify", "--data", tamperedDir], { cwd: root, encoding: "utf8" });
    check(tr.status === 1 && /audit\.jsonl:2: tampered entry/.test(tr.stderr), "audit-verify reports tampered entry at file:line with exit 1: " + tr.stderr);
    // broken link: change prev of line 3 (leaves hash unchanged)
    const linkDir = path.join(work, "verify-link");
    spawnSync("mkdir", ["-p", linkDir]);
    const linkLines = [...lines];
    const l3 = JSON.parse(linkLines[2]);
    l3.prev = "f".repeat(64);
    linkLines[2] = JSON.stringify(l3);
    writeFileSync(path.join(linkDir, "audit.jsonl"), linkLines.join("\n") + "\n");
    const lr = spawnSync(process.execPath, [cli, "audit-verify", "--data", linkDir], { cwd: root, encoding: "utf8" });
    check(lr.status === 1 && /audit\.jsonl:3: broken link/.test(lr.stderr), "audit-verify reports the first broken link with exit 1: " + lr.stderr);
    // missing log
    const mr = spawnSync(process.execPath, [cli, "audit-verify", "--data", path.join(work, "no-such-dir")], { cwd: root, encoding: "utf8" });
    check(mr.status === 1 && /not found/.test(mr.stderr), "audit-verify exits 1 when no audit log exists");
  }

  // ---- 9. Rotated audit log chain (.1 then current) and admin note ----
  {
    const rdir = path.join(work, "rotate");
    const rport = await freePort();
    const rs = await startChat(exe, ["--port", String(rport), "--data", rdir, "--allow-unverified-chat", "--admin", "boss", "--audit-max-bytes", "500"], rport);
    servers.push(rs);
    const rbase = `http://127.0.0.1:${rport}`;
    for (let i = 0; i < 12; i++) {
      const f = await getForm(rbase, "/login", "198.51.100.40");
      const r = await postRaw(rbase, "/login", formBody(f.csrf, { username: "nobody" + i, password: "wrong password" }), "198.51.100.40", f.cookie);
      await r.text();
      if (existsSync(path.join(rdir, "audit.jsonl.1")) && existsSync(path.join(rdir, "audit.jsonl")) && readFileSync(path.join(rdir, "audit.jsonl"), "utf8").trim().length > 0) break;
    }
    check(existsSync(path.join(rdir, "audit.jsonl.1")) && existsSync(path.join(rdir, "audit.jsonl")), "audit log rotated to .1 with a current file");
    const rr = spawnSync(process.execPath, [cli, "audit-verify", "--data", rdir], { cwd: root, encoding: "utf8" });
    check(rr.status === 2 && /hash chain intact/.test(rr.stdout) && /NO ANCHOR GIVEN/.test(rr.stderr), "audit-verify walks .1 then current across rotation and exits 2 without an anchor: " + rr.stdout + rr.stderr);
    const curFirst = JSON.parse(readFileSync(path.join(rdir, "audit.jsonl"), "utf8").trim().split("\n")[0]);
    const oldLast = JSON.parse(readFileSync(path.join(rdir, "audit.jsonl.1"), "utf8").trim().split("\n").slice(-1)[0]);
    check(curFirst.prev === oldLast.hash, "first entry of rotated current file links to the last .1 hash");
    // admin audit page note
    check((await signup(rbase, "boss", "boss@example.com", "boss long password", "198.51.100.41")) === 200, "boss signs up");
    const bl = await login(rbase, "boss", "boss long password", "198.51.100.41");
    const adminPage = await getForm(rbase, "/admin/audit", "198.51.100.41", bl.session);
    check(adminPage.status === 200 && adminPage.html.includes("hash chain") && adminPage.html.includes("truncate the tail") && adminPage.html.includes("audit-verify"), "admin audit page explains hash chain, truncate limit and verifier");
  }

  // ---- 10. Verified email requirement (server without the test override) ----
  {
    const vdir = path.join(work, "verified");
    const vport = await freePort();
    const vs = await startChat(exe, ["--port", String(vport), "--data", vdir], vport);
    servers.push(vs);
    const vbase = `http://127.0.0.1:${vport}`;
    check((await signup(vbase, "dave", "dave@example.com", "dave long password", "198.51.100.42")) === 200, "dave signs up unverified");
    const dl = await login(vbase, "dave", "dave long password", "198.51.100.42");
    check(dl.status === 303 && dl.session, "unverified dave can log in and read account pages");
    const dp = await getForm(vbase, "/account/passkeys", "198.51.100.42", dl.session);
    const o = await optionsPost(vbase, "/account/passkeys/register-options", { csrf_token: dp.csrf }, "198.51.100.42", dl.session, { origin: vbase });
    check(o.status === 403 && /Verify your email/i.test(o.json.error), "unverified email cannot add a passkey: " + JSON.stringify(o.json));
  }

  if (checks !== EXPECTED_SUITE_CHECKS["passkeys"]) { console.error(`passkeys: check count ${checks} does not match scripts/doc_counts.mjs=${EXPECTED_SUITE_CHECKS["passkeys"]}`); process.exit(1); }
  console.log(`test_passkeys: ${checks} checks passed`);
} catch (err) {
  console.error("test_passkeys: FAILED after " + checks + " checks");
  console.error(err && err.stack ? err.stack : err);
  process.exitCode = 1;
} finally {
  for (const s of servers) await stopChat(s).catch(() => {});
  rmSync(work, { recursive: true, force: true });
}
