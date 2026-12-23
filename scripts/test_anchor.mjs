#!/usr/bin/env node
// v0.59 signed audit checkpoints: real files, real keys and real server
// processes. Covers OK vs anchor, tail truncation, shorter valid prefix,
// whole-file deletion, middle divergence index, anchor chain break, malformed
// anchor, wrong public key, --anchor-hash, server auto-anchoring with /healthz
// and /admin, and a server with a missing key that logs once and keeps serving.
import { spawn, spawnSync } from "node:child_process";
import { createHash, generateKeyPairSync } from "node:crypto";
import net from "node:net";
import path from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import assert from "node:assert/strict";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const cli = path.join(root, "compiler", "src", "cli.ts");

const EXIT = { ok: 0, local_invalid: 1, no_anchor: 2, truncated: 3, diverged: 4, signature: 5, malformed: 6 };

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
async function waitFor(fn, label, timeout = 8000) {
  const start = Date.now();
  while (Date.now() - start < timeout) {
    const v = fn();
    if (v) return v;
    await delay(25);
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

const sha = (text) => createHash("sha256").update(text, "utf8").digest("hex");
const ZERO = "0".repeat(64);

function auditEntry(i, prev, detail = `detail-${i}`) {
  const canonical = JSON.stringify({
    ts: 1700000000000 + i * 1000,
    event: "event_" + i,
    actor: "actor" + i,
    target: "target" + i,
    detail,
    prev,
  });
  const hash = sha(canonical);
  const entry = JSON.parse(canonical);
  entry.hash = hash;
  return { line: JSON.stringify(entry), hash };
}
function makeAudit(dir, count, startIndex = 1) {
  mkdirSync(dir, { recursive: true });
  let prev = ZERO;
  const lines = [];
  const hashes = [];
  for (let i = startIndex; i < startIndex + count; i++) {
    const e = auditEntry(i, prev);
    lines.push(e.line);
    hashes.push(e.hash);
    prev = e.hash;
  }
  writeFileSync(path.join(dir, "audit.jsonl"), lines.join("\n") + "\n");
  return { hashes, head: prev };
}
function appendAudit(dir, i) {
  const file = path.join(dir, "audit.jsonl");
  const lines = readFileSync(file, "utf8").trim().split("\n");
  const prev = JSON.parse(lines[lines.length - 1]).hash;
  const e = auditEntry(i, prev);
  writeFileSync(file, [...lines, e.line].join("\n") + "\n");
  return e.hash;
}
function rewriteFrom(dir, index, newDetail) {
  // Edit record index (1-based) and recompute its hash and every later link so
  // the local chain is internally consistent and only the anchor catches it.
  const file = path.join(dir, "audit.jsonl");
  const entries = readFileSync(file, "utf8").trim().split("\n").map((l) => JSON.parse(l));
  let prev = index === 1 ? ZERO : entries[index - 2].hash;
  for (let i = index - 1; i < entries.length; i++) {
    const detail = i === index - 1 ? newDetail : entries[i].detail;
    const canonical = JSON.stringify({
      ts: entries[i].ts,
      event: entries[i].event,
      actor: entries[i].actor,
      target: entries[i].target,
      detail,
      prev,
    });
    const hash = sha(canonical);
    entries[i] = { ...JSON.parse(canonical), hash };
    prev = hash;
  }
  writeFileSync(file, entries.map((e) => JSON.stringify(e)).join("\n") + "\n");
}
function copyDir(src, dst) {
  mkdirSync(dst, { recursive: true });
  for (const name of ["audit.jsonl", "audit.jsonl.1", "audit-anchors.jsonl"]) {
    if (existsSync(path.join(src, name))) copyFileSync(path.join(src, name), path.join(dst, name));
  }
}
function anchorCmd(args) {
  return spawnSync(process.execPath, [cli, "audit-anchor", ...args], { cwd: root, encoding: "utf8" });
}
function verifyCmd(args) {
  return spawnSync(process.execPath, [cli, "audit-verify", ...args], { cwd: root, encoding: "utf8" });
}
function run(args) {
  return spawnSync(process.execPath, [cli, ...args], { cwd: root, encoding: "utf8" });
}

let checks = 0;
function check(cond, label) {
  checks++;
  assert.ok(cond, label);
}
function expectVerify(args, code, patterns, label) {
  const r = verifyCmd(args);
  const text = r.stdout + "\n" + r.stderr;
  check(r.status === code, `${label}: expected exit ${code}, got ${r.status} (${text.trim()})`);
  for (const p of patterns) check(text.includes(p), `${label}: output includes ${JSON.stringify(p)} (got ${text.trim()})`);
  return r;
}

const work = mkdtempSync(path.join(tmpdir(), "velith-anchor-"));
let server = null;
try {
  const keyDir = path.join(work, "keys");
  mkdirSync(keyDir, { recursive: true });
  const kp = generateKeyPairSync("ed25519");
  const keyPath = path.join(keyDir, "anchor.key");
  const pubPath = path.join(keyDir, "anchor.pub.pem");
  writeFileSync(keyPath, kp.privateKey.export({ type: "pkcs8", format: "pem" }).toString(), { mode: 0o600 });
  writeFileSync(pubPath, kp.publicKey.export({ type: "spki", format: "pem" }).toString());
  const otherKp = generateKeyPairSync("ed25519");
  const otherPub = path.join(keyDir, "other.pub.pem");
  writeFileSync(otherPub, otherKp.publicKey.export({ type: "spki", format: "pem" }).toString());

  // ---- 1. chain OK vs anchor equal, key from env, --out and --print ----
  const base = path.join(work, "base");
  const baseInfo = makeAudit(base, 5);
  const copyPath = path.join(work, "anchor-copy.jsonl");
  const envRun = spawnSync(process.execPath, [cli, "audit-anchor", "--data", base, "--out", copyPath, "--print"], {
    cwd: root,
    encoding: "utf8",
    env: { ...process.env, VELITH_AUDIT_ANCHOR_KEY: keyPath },
  });
  check(envRun.status === 0, "audit-anchor creates an anchor using VELITH_AUDIT_ANCHOR_KEY: " + envRun.stderr);
  check(!envRun.stdout.includes("PRIVATE KEY") && !envRun.stdout.includes("BEGIN"), "audit-anchor never prints private key bytes");
  const printed = JSON.parse(envRun.stdout.trim());
  check(printed.version === 1 && printed.seq === 1 && printed.count === 5 && printed.head === baseInfo.head, "printed anchor has sequence, record count, head hash and chain id");
  check(typeof printed.chain_id === "string" && printed.chain_id.length === 64, "anchor carries a 64-hex chain id");
  check(typeof printed.time === "number" && printed.time > 0, "anchor carries timestamp");
  check(typeof printed.sig === "string" && printed.sig.length === 128, "anchor carries a 64-byte Ed25519 signature");
  check(readFileSync(copyPath, "utf8").trim() === envRun.stdout.trim(), "--out copy is the exact anchor line");
  expectVerify(["--data", base, "--anchor", copyPath, "--anchor-key", pubPath], EXIT.ok, ["OK:", "equals anchor seq=1 records=5"], "OK vs anchor equal");

  // ---- 2. no anchor fails loudly with a distinct code ----
  expectVerify(["--data", base], EXIT.no_anchor, ["NO ANCHOR GIVEN", "ONLY INTERNAL CONSISTENCY IS CHECKED"], "no anchor given");
  expectVerify(["--data", base], EXIT.no_anchor, ["NO ANCHOR GIVEN"], "no anchor does not silently pass");

  // ---- 3. tail removed: local shorter than anchor = truncation ----
  const tailDir = path.join(work, "tail-cut");
  copyDir(base, tailDir);
  const tailLines = readFileSync(path.join(tailDir, "audit.jsonl"), "utf8").trim().split("\n");
  writeFileSync(path.join(tailDir, "audit.jsonl"), tailLines.slice(0, 3).join("\n") + "\n");
  expectVerify(["--data", tailDir, "--anchor", copyPath, "--anchor-key", pubPath], EXIT.truncated, ["TRUNCATED", "3 records", "5 records"], "tail truncation");

  // ---- 4. whole local audit file replaced with a shorter older valid prefix ----
  const prefixDir = path.join(work, "old-prefix");
  makeAudit(prefixDir, 2);
  expectVerify(["--data", prefixDir, "--anchor", copyPath], EXIT.truncated, ["TRUNCATED", "2 records", "5 records"], "shorter valid prefix replacement");

  // ---- 5. local audit file deleted entirely ----
  const goneDir = path.join(work, "gone");
  copyDir(base, goneDir);
  rmSync(path.join(goneDir, "audit.jsonl"));
  expectVerify(["--data", goneDir, "--anchor", copyPath], EXIT.truncated, ["TRUNCATED", "local audit chain is missing"], "deleted whole audit file");

  // ---- 6. one middle record edited, chain rehashed: diverges at record 3 ----
  const midDir = path.join(work, "middle");
  copyDir(base, midDir);
  rewriteFrom(midDir, 3, "edited-in-the-middle");
  expectVerify(["--data", midDir, "--anchor", copyPath], EXIT.diverged, ["DIVERGED at record 3", "does not match anchor hash"], "middle edit diverges at record 3");

  // ---- 7. local internal inconsistency without an anchor is still caught (exit 1) ----
  const badLocal = path.join(work, "bad-local");
  copyDir(base, badLocal);
  const badEntries = readFileSync(path.join(badLocal, "audit.jsonl"), "utf8").trim().split("\n");
  const edited = JSON.parse(badEntries[1]);
  edited.detail = "tampered";
  badEntries[1] = JSON.stringify(edited);
  writeFileSync(path.join(badLocal, "audit.jsonl"), badEntries.join("\n") + "\n");
  expectVerify(["--data", badLocal, "--anchor", copyPath], EXIT.local_invalid, ["tampered entry"], "local internal tamper");
  expectVerify(["--data", badLocal], EXIT.local_invalid, ["tampered entry"], "local internal tamper without anchor");

  // ---- 8. second anchor chain; removing a third anchor tail from an off-machine copy breaks the chain ----
  const chainDir = path.join(work, "chain");
  makeAudit(chainDir, 3);
  const a1 = anchorCmd(["--data", chainDir, "--key", keyPath, "--print"]);
  check(a1.status === 0, "first anchor on chain: " + a1.stderr);
  appendAudit(chainDir, 4);
  appendAudit(chainDir, 5);
  const a2 = anchorCmd(["--data", chainDir, "--key", keyPath, "--print"]);
  check(a2.status === 0, "second anchor on chain: " + a2.stderr);
  const anchor2 = JSON.parse(a2.stdout.trim());
  check(anchor2.seq === 2 && anchor2.count === 5, "second anchor has seq 2 and count 5");
  check(anchor2.prev === JSON.parse(a1.stdout.trim()).hash, "second anchor links its hash to the first anchor");
  const bothFile = path.join(work, "anchors-both.jsonl");
  copyFileSync(path.join(chainDir, "audit-anchors.jsonl"), bothFile);
  expectVerify(["--data", chainDir, "--anchor", bothFile, "--anchor-key", pubPath], EXIT.ok, ["OK:", "seq=2 records=5"], "two-anchor chain verifies");
  const firstOnly = path.join(work, "anchors-short.jsonl");
  const twoLines = readFileSync(bothFile, "utf8").trim().split("\n");
  writeFileSync(firstOnly, twoLines[0] + "\n");
  expectVerify(["--data", chainDir, "--anchor", firstOnly, "--anchor-key", pubPath], EXIT.malformed, ["anchor chain broken", "newer anchor tail is missing"], "second anchor removed from the end breaks the anchor chain");
  const secondOnly = path.join(work, "anchors-no-first.jsonl");
  writeFileSync(secondOnly, twoLines[1] + "\n");
  expectVerify(["--data", chainDir, "--anchor", secondOnly], EXIT.malformed, ["anchor chain broken", "expected seq 1"], "missing first anchor breaks the anchor chain");
  const anchorLines = readFileSync(bothFile, "utf8").trim().split("\n").map((l) => JSON.parse(l));
  check(anchorLines[1].prev === anchorLines[0].hash, "stored anchor lines carry the chained prev hash");

  // ---- 9. malformed anchor ----
  const malformed = path.join(work, "malformed.jsonl");
  writeFileSync(malformed, "{not-json\n");
  expectVerify(["--data", base, "--anchor", malformed], EXIT.malformed, ["malformed", "invalid JSON"], "malformed anchor JSON");
  const missingField = path.join(work, "missing-field.jsonl");
  writeFileSync(missingField, JSON.stringify({ version: 1, seq: 1 }) + "\n");
  expectVerify(["--data", base, "--anchor", missingField], EXIT.malformed, ["malformed anchor checkpoint"], "malformed anchor fields");

  // ---- 10. wrong public key and invalid signature ----
  expectVerify(["--data", base, "--anchor", copyPath, "--anchor-key", otherPub], EXIT.signature, ["does not match the supplied anchor key", "wrong public key"], "wrong public key");
  const badSig = path.join(work, "bad-sig.jsonl");
  const badAnchor = { ...printed };
  badAnchor.time = printed.time + 1;
  // Change a signed field and recompute the line hash without re-signing.
  const signedText = JSON.stringify({
    version: badAnchor.version,
    chain_id: badAnchor.chain_id,
    seq: badAnchor.seq,
    count: badAnchor.count,
    head: badAnchor.head,
    time: badAnchor.time,
    prev: badAnchor.prev,
    hashes: badAnchor.hashes,
    pubkey: badAnchor.pubkey,
    sig: badAnchor.sig,
  });
  badAnchor.hash = sha(signedText);
  writeFileSync(badSig, JSON.stringify(badAnchor) + "\n");
  expectVerify(["--data", base, "--anchor", badSig, "--anchor-key", pubPath], EXIT.signature, ["anchor signature invalid"], "invalid anchor signature distinct from malformed");

  // ---- 11. --anchor-hash / --anchor-seq pasted value mode ----
  expectVerify(["--data", base, "--anchor-hash", baseInfo.head, "--anchor-seq", "5"], EXIT.ok, ["OK:", "pasted anchor at record 5"], "anchor hash matches pasted head/count");
  expectVerify(["--data", tailDir, "--anchor-hash", baseInfo.head, "--anchor-seq", "5"], EXIT.truncated, ["TRUNCATED", "pasted anchor expects 5"], "anchor hash detects truncation");
  expectVerify(["--data", midDir, "--anchor-hash", baseInfo.head, "--anchor-seq", "5"], EXIT.diverged, ["DIVERGED at record 5"], "anchor hash detects divergence");
  expectVerify(["--data", base, "--anchor-hash", "not-hex", "--anchor-seq", "5"], EXIT.malformed, ["64 lowercase hex"], "bad anchor hash is malformed");
  expectVerify(["--data", base, "--anchor-hash", printed.head, "--anchor-seq", String(printed.seq)], EXIT.ok, ["OK:"], "anchor hash with anchor sequence uses local anchor checkpoint");

  // ---- 12. real server writes anchors every N writes and /healthz moves ----
  const exe = path.join(work, "chat-server");
  const build = run(["build", "examples/chat-server/main.vel", "-o", exe]);
  check(build.status === 0 && existsSync(exe), "chat server compiles: " + build.stderr);
  const srvDir = path.join(work, "server-data");
  const port = await freePort();
  server = await startChat(
    exe,
    ["--port", String(port), "--data", srvDir, "--admin", "boss", "--audit-anchor-every", "2", "--audit-anchor-key", keyPath],
    port,
  );
  const baseUrl = `http://127.0.0.1:${port}`;
  async function signup(username, ip) {
    const res = await fetch(baseUrl + "/signup", { headers: { "x-forwarded-for": ip } });
    const html = await res.text();
    const m = html.match(/name="csrf_token" value="([^"]+)"/);
    const cookie = res.headers.getSetCookie().map((x) => x.split(";")[0]).join("; ");
    const post = await fetch(baseUrl + "/signup", {
      method: "POST",
      redirect: "manual",
      headers: { "content-type": "application/x-www-form-urlencoded", "x-forwarded-for": ip, cookie },
      body: `csrf_token=${encodeURIComponent(m[1])}&username=${encodeURIComponent(username)}&email=${encodeURIComponent(username + "@example.com")}&password=${encodeURIComponent("correct-horse-1")}`,
    });
    await post.text();
    return post.status;
  }
  check((await signup("ann", "198.51.100.20")) === 200, "server signup 1 accepted");
  check((await signup("bob", "198.51.100.21")) === 200, "server signup 2 accepted");
  await waitFor(() => existsSync(path.join(srvDir, "audit-anchors.jsonl")) && readFileSync(path.join(srvDir, "audit-anchors.jsonl"), "utf8").trim().split("\n").length >= 1, "server first anchor");
  const h1 = await (await fetch(baseUrl + "/healthz")).json();
  check(h1.audit_anchors === 1 && h1.audit_last_anchor_seq === 1 && h1.audit_last_anchor_time > 0, "healthz reports first auto anchor fields: " + JSON.stringify({ audit_anchors: h1.audit_anchors, seq: h1.audit_last_anchor_seq, time: h1.audit_last_anchor_time }));
  check((await signup("cara", "198.51.100.22")) === 200, "server signup 3 accepted");
  check((await signup("dave", "198.51.100.23")) === 200, "server signup 4 accepted");
  await waitFor(() => readFileSync(path.join(srvDir, "audit-anchors.jsonl"), "utf8").trim().split("\n").length >= 2, "server second anchor");
  const h2 = await (await fetch(baseUrl + "/healthz")).json();
  check(h2.audit_anchors === 2 && h2.audit_last_anchor_seq === 2 && h2.audit_last_anchor_time >= h1.audit_last_anchor_time, "healthz anchor fields move after N more writes: " + JSON.stringify({ audit_anchors: h2.audit_anchors, seq: h2.audit_last_anchor_seq }));
  check(server.getStdout().includes("audit anchor wrote seq=1") && server.getStdout().includes("audit anchor wrote seq=2"), "server logs each anchor write");
  // The server's Velith-signed anchor must verify with the TypeScript CLI.
  const srvVerify = verifyCmd(["--data", srvDir, "--anchor", path.join(srvDir, "audit-anchors.jsonl"), "--anchor-key", pubPath]);
  check(srvVerify.status === 0 && srvVerify.stdout.includes("OK:"), "server-written anchor verifies with velith audit-verify: " + srvVerify.stdout + srvVerify.stderr);
  // /admin anchor section and verification result after logging in as boss.
  check((await signup("boss", "198.51.100.24")) === 200, "boss signup accepted");
  async function getForm(urlPath, cookie = "") {
    const res = await fetch(baseUrl + urlPath, { headers: { "x-forwarded-for": "198.51.100.24", ...(cookie ? { cookie } : {}) } });
    const html = await res.text();
    const m = html.match(/name="csrf_token" value="([^"]+)"/);
    const set = res.headers.getSetCookie();
    return { status: res.status, html, csrf: m ? m[1] : "", cookie: set.length ? set[0].split(";")[0] : cookie };
  }
  const lp = await getForm("/login");
  const lr = await fetch(baseUrl + "/login", {
    method: "POST",
    redirect: "manual",
    headers: { "content-type": "application/x-www-form-urlencoded", "x-forwarded-for": "198.51.100.24", cookie: lp.cookie },
    body: `csrf_token=${encodeURIComponent(lp.csrf)}&username=boss&password=${encodeURIComponent("correct-horse-1")}`,
  });
  check(lr.status === 303, "boss logs in for admin page");
  const bossCookie = lr.headers.getSetCookie()[0].split(";")[0];
  const adminPage = await getForm("/admin", bossCookie);
  check(adminPage.status === 200 && adminPage.html.includes("Audit anchor"), "/admin has an audit anchor section");
  check(adminPage.html.includes("Last anchor:</b> seq=") && adminPage.html.includes("Verification result:"), "/admin shows last anchor and verification result");
  check(/OK: audit chain (equals|matches) anchor seq=/.test(adminPage.html), "/admin anchor verification shows OK for the anchored prefix");
  check(adminPage.html.includes("off-machine"), "/admin explains that an off-machine copy is required");
  await killHard(server);
  server = null;

  // ---- 13. missing key logs once and server keeps serving without anchoring ----
  const missDir = path.join(work, "missing-key-data");
  const missPort = await freePort();
  server = await startChat(
    exe,
    ["--port", String(missPort), "--data", missDir, "--admin", "boss", "--audit-anchor-every", "1", "--audit-anchor-key", path.join(work, "no-such.key")],
    missPort,
  );
  const missBase = `http://127.0.0.1:${missPort}`;
  for (let i = 0; i < 3; i++) {
    const res = await fetch(missBase + "/signup", { headers: { "x-forwarded-for": "198.51.100.3" + i } });
    const html = await res.text();
    const m = html.match(/name="csrf_token" value="([^"]+)"/);
    const cookie = res.headers.getSetCookie().map((x) => x.split(";")[0]).join("; ");
    const post = await fetch(missBase + "/signup", {
      method: "POST",
      redirect: "manual",
      headers: { "content-type": "application/x-www-form-urlencoded", "x-forwarded-for": "198.51.100.3" + i, cookie },
      body: `csrf_token=${encodeURIComponent(m[1])}&username=miss${i}&email=miss${i}%40example.com&password=${encodeURIComponent("correct-horse-1")}`,
    });
    await post.text();
  }
  await delay(400);
  const missHealth = await (await fetch(missBase + "/healthz")).json();
  check(missHealth.status === "ok" || typeof missHealth.status === "string", "server with missing key still answers /healthz");
  check(missHealth.audit_anchors === 0 && missHealth.audit_last_anchor_seq === 0 && missHealth.audit_last_anchor_time === 0, "missing key writes no anchors and healthz stays at zero");
  check(!existsSync(path.join(missDir, "audit-anchors.jsonl")), "missing key writes no audit-anchors.jsonl");
  const warnLines = server.getStdout().split("\n").filter((l) => l.includes("audit anchoring off"));
  check(warnLines.length === 1, "missing key logs exactly once across multiple audit writes (got " + warnLines.length + ")");
  await killHard(server);
  server = null;
} catch (e) {
  console.error(e instanceof Error ? e.stack : String(e));
  process.exitCode = 1;
}

if (server) await killHard(server);
try {
  rmSync(work, { recursive: true, force: true });
} catch {}
if (process.exitCode) process.exit(process.exitCode);
console.log(`anchor tests passed: ${checks} checks (exit codes ok=${EXIT.ok}, local_invalid=${EXIT.local_invalid}, no_anchor=${EXIT.no_anchor}, truncated=${EXIT.truncated}, diverged=${EXIT.diverged}, signature=${EXIT.signature}, malformed=${EXIT.malformed})`);
