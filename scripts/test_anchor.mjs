#!/usr/bin/env node
import { EXPECTED_SUITE_CHECKS } from "./doc_counts.mjs";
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
import { closeSync, copyFileSync, existsSync, mkdirSync, mkdtempSync, openSync, readFileSync, rmSync, writeFileSync, writeSync } from "node:fs";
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
  for (const name of ["audit.jsonl", "audit.jsonl.1", "audit-anchors.jsonl", "audit-witness.jsonl"]) {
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
function proofCmd(args) {
  return spawnSync(process.execPath, [cli, "audit-proof", ...args], { cwd: root, encoding: "utf8" });
}
function witnessCmd(args) {
  return spawnSync(process.execPath, [cli, "audit-witness", ...args], { cwd: root, encoding: "utf8" });
}
function merkleRootHex(leaves) {
  if (leaves.length === 0) return ZERO;
  let level = leaves.map((h) => Buffer.from(h, "hex"));
  while (level.length > 1) {
    const next = [];
    for (let i = 0; i < level.length; i += 2) {
      if (i + 1 < level.length) next.push(createHash("sha256").update(Buffer.concat([level[i], level[i + 1]])).digest());
      else next.push(level[i]);
    }
    level = next;
  }
  return level[0].toString("hex");
}
function witnessSignedHash(w) {
  return sha(JSON.stringify({
    version: w.version, kind: w.kind, chain_id: w.chain_id, seq: w.seq, count: w.count,
    head: w.head, time: w.time, prev: w.prev, root: w.root, pubkey: w.pubkey, sig: w.sig,
  }));
}
function makeAuditLarge(dir, count) {
  mkdirSync(dir, { recursive: true });
  const fd = openSync(path.join(dir, "audit.jsonl"), "w");
  let prev = ZERO;
  let chunk = "";
  for (let i = 1; i <= count; i++) {
    const canonical = JSON.stringify({
      ts: 1700000000000 + i * 1000,
      event: "event_" + i,
      actor: "actor" + (i % 10),
      target: "target" + (i % 10),
      detail: "detail-" + (i % 1000),
      prev,
    });
    const hash = sha(canonical);
    chunk += canonical.slice(0, -1) + ',"hash":"' + hash + '"}\n';
    prev = hash;
    if (i % 5000 === 0) {
      writeSync(fd, chunk);
      chunk = "";
    }
  }
  if (chunk.length > 0) writeSync(fd, chunk);
  closeSync(fd);
  return { head: prev };
}
async function signupAt(baseUrl, username, ip) {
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
  const defaultDir = path.join(work, "default-format");
  makeAudit(defaultDir, 5);
  const defaultRun = anchorCmd(["--data", defaultDir, "--key", keyPath, "--print"]);
  check(defaultRun.status === 0, "plain audit-anchor default creates an anchor: " + defaultRun.stderr);
  const defaultAnchor = JSON.parse(defaultRun.stdout.trim());
  check(defaultAnchor.version === 2 && defaultAnchor.chunk_size === 64 && Array.isArray(defaultAnchor.chunks) && /^[0-9a-f]{64}$/.test(defaultAnchor.root), "plain audit-anchor defaults to version 2 with chunk_size 64, chunks and root");
  check(!Object.prototype.hasOwnProperty.call(defaultAnchor, "hashes") && !defaultRun.stdout.includes('"hashes"'), "plain audit-anchor default v2 line has no hashes field");
  const copyPath = path.join(work, "anchor-copy.jsonl");
  const envRun = spawnSync(process.execPath, [cli, "audit-anchor", "--data", base, "--format", "v1", "--out", copyPath, "--print"], {
    cwd: root,
    encoding: "utf8",
    env: { ...process.env, VELITH_AUDIT_ANCHOR_KEY: keyPath },
  });
  check(envRun.status === 0, "audit-anchor creates an anchor using VELITH_AUDIT_ANCHOR_KEY: " + envRun.stderr);
  check(!envRun.stdout.includes("PRIVATE KEY") && !envRun.stdout.includes("BEGIN"), "audit-anchor never prints private key bytes");
  const printed = JSON.parse(envRun.stdout.trim());
  check(printed.version === 1 && printed.seq === 1 && printed.count === 5 && printed.head === baseInfo.head, "printed anchor has sequence, record count, head hash and chain id");
  check(Array.isArray(printed.hashes) && printed.hashes.length === 5, "--format v1 still writes the hashes array");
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
  const firstSrvLine = readFileSync(path.join(srvDir, "audit-anchors.jsonl"), "utf8").trim().split("\n")[0];
  const firstSrvAnchor = JSON.parse(firstSrvLine);
  check(firstSrvAnchor.version === 2 && !Object.prototype.hasOwnProperty.call(firstSrvAnchor, "hashes") && Array.isArray(firstSrvAnchor.chunks) && firstSrvAnchor.chunk_size === 64, "server defaults to v2 anchors without hashes (chunk_size 64)");
  check(h1.audit_last_anchor_format === "v2" && h1.audit_last_anchor_bytes === Buffer.byteLength(firstSrvLine), "healthz reports audit_last_anchor_format=v2 and exact audit_last_anchor_bytes");
  check((await signup("cara", "198.51.100.22")) === 200, "server signup 3 accepted");
  check((await signup("dave", "198.51.100.23")) === 200, "server signup 4 accepted");
  await waitFor(() => readFileSync(path.join(srvDir, "audit-anchors.jsonl"), "utf8").trim().split("\n").length >= 2, "server second anchor");
  const h2 = await (await fetch(baseUrl + "/healthz")).json();
  check(h2.audit_anchors === 2 && h2.audit_last_anchor_seq === 2 && h2.audit_last_anchor_time >= h1.audit_last_anchor_time, "healthz anchor fields move after N more writes: " + JSON.stringify({ audit_anchors: h2.audit_anchors, seq: h2.audit_last_anchor_seq }));
  const srvLines2 = readFileSync(path.join(srvDir, "audit-anchors.jsonl"), "utf8").trim().split("\n");
  check(h2.audit_last_anchor_format === "v2" && h2.audit_last_anchor_bytes === Buffer.byteLength(srvLines2[1]), "healthz v2 anchor bytes track the newly written second anchor");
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
  check(missHealth.audit_last_anchor_format === "none" && missHealth.audit_last_anchor_bytes === 0, "healthz reports no anchor format/bytes when no anchor exists");
  check(!existsSync(path.join(missDir, "audit-anchors.jsonl")), "missing key writes no audit-anchors.jsonl");
  const warnLines = server.getStdout().split("\n").filter((l) => l.includes("audit anchoring off"));
  check(warnLines.length === 1, "missing key logs exactly once across multiple audit writes (got " + warnLines.length + ")");
  await killHard(server);
  server = null;

  // ---- 14. v2 anchor: compact shape, equal/truncated/shorter replacement, chunk divergence ----
  const v2Dir = path.join(work, "v2-base");
  const v2Info = makeAudit(v2Dir, 140);
  const v2Run = anchorCmd(["--data", v2Dir, "--key", keyPath, "--format", "v2", "--chunk-size", "64", "--print"]);
  check(v2Run.status === 0, "v2 anchor creates: " + v2Run.stderr);
  const v2Anchor = JSON.parse(v2Run.stdout.trim());
  const v2Line = v2Run.stdout.trim();
  const v2File = path.join(work, "v2-anchor.jsonl");
  writeFileSync(v2File, v2Line + "\n");
  check(v2Anchor.version === 2 && v2Anchor.chunk_size === 64 && Array.isArray(v2Anchor.chunks) && v2Anchor.chunks.length === 3, "v2 anchor carries version 2, chunk_size 64 and 3 chunk roots for 140 records");
  check(Object.prototype.hasOwnProperty.call(v2Anchor, "root") && /^[0-9a-f]{64}$/.test(v2Anchor.root), "v2 anchor carries a 64-hex root over chunk roots");
  check(!Object.prototype.hasOwnProperty.call(v2Anchor, "hashes") && !v2Line.includes('"hashes"'), "v2 anchor has no hashes field");
  check(v2Anchor.chunks.every((h) => /^[0-9a-f]{64}$/.test(h)), "v2 chunks are 64-hex Merkle roots");
  check(v2Anchor.count === 140 && v2Anchor.head === v2Info.head && v2Anchor.seq === 1, "v2 anchor keeps count, head and seq fields");
  expectVerify(["--data", v2Dir, "--anchor", v2File, "--anchor-key", pubPath], EXIT.ok, ["OK:", "equals anchor seq=1 records=140", "v2 chunk_size=64"], "v2 anchor equal verifies 0");

  const v2Tail = path.join(work, "v2-tail-cut");
  copyDir(v2Dir, v2Tail);
  const v2TailLines = readFileSync(path.join(v2Tail, "audit.jsonl"), "utf8").trim().split("\n");
  writeFileSync(path.join(v2Tail, "audit.jsonl"), v2TailLines.slice(0, 100).join("\n") + "\n");
  expectVerify(["--data", v2Tail, "--anchor", v2File, "--anchor-key", pubPath], EXIT.truncated, ["TRUNCATED", "100 records", "140 records"], "v2 tail truncation exits 3");

  const v2Short = path.join(work, "v2-shorter-replacement");
  makeAudit(v2Short, 12);
  expectVerify(["--data", v2Short, "--anchor", v2File, "--anchor-key", pubPath], EXIT.truncated, ["TRUNCATED", "12 records", "140 records"], "v2 whole-file shorter valid replacement exits 3");

  const v2FirstEdit = path.join(work, "v2-edit-first-chunk");
  copyDir(v2Dir, v2FirstEdit);
  rewriteFrom(v2FirstEdit, 3, "edited-inside-first-chunk");
  expectVerify(["--data", v2FirstEdit, "--anchor", v2File, "--anchor-key", pubPath], EXIT.diverged, ["DIVERGED at record 1", "does not match anchor chunk 1 root", "chunk 1 (records 1-64); the first differing chunk starts at record 1"], "v2 edit inside first chunk diverges in chunk 1 (anchor stores chunk roots only, reports chunk start record 1)");

  const v2BoundaryEdit = path.join(work, "v2-edit-boundary");
  copyDir(v2Dir, v2BoundaryEdit);
  rewriteFrom(v2BoundaryEdit, 65, "edited-at-chunk-boundary");
  expectVerify(["--data", v2BoundaryEdit, "--anchor", v2File, "--anchor-key", pubPath], EXIT.diverged, ["DIVERGED at record 65", "does not match anchor chunk 2 root", "chunk 2 (records 65-128); the first differing chunk starts at record 65"], "v2 edit at chunk boundary reports exact record 65");

  const v2LastEdit = path.join(work, "v2-edit-last-chunk");
  copyDir(v2Dir, v2LastEdit);
  rewriteFrom(v2LastEdit, 130, "edited-inside-last-chunk");
  expectVerify(["--data", v2LastEdit, "--anchor", v2File, "--anchor-key", pubPath], EXIT.diverged, ["DIVERGED at record 129", "does not match anchor chunk 3 root", "chunk 3 (records 129-140); the first differing chunk starts at record 129"], "v2 edit inside last chunk diverges in chunk 3 (reports chunk start record 129)");

  // ---- 15. malformed v2 anchors exit 6 ----
  function writeV2Variant(name, mutate) {
    const obj = JSON.parse(v2Line);
    mutate(obj);
    const file = path.join(work, name);
    writeFileSync(file, JSON.stringify(obj) + "\n");
    return file;
  }
  expectVerify(["--data", v2Dir, "--anchor", writeV2Variant("v2-no-root.jsonl", (o) => { delete o.root; })], EXIT.malformed, ["malformed", "missing or invalid root"], "v2 missing root exits 6");
  expectVerify(["--data", v2Dir, "--anchor", writeV2Variant("v2-wrong-chunk-count.jsonl", (o) => { o.chunks = o.chunks.slice(0, 2); })], EXIT.malformed, ["malformed", "wrong chunk count"], "v2 wrong chunk count exits 6");
  expectVerify(["--data", v2Dir, "--anchor", writeV2Variant("v2-wrong-chunk-size.jsonl", (o) => { o.chunk_size = 63; })], EXIT.malformed, ["malformed", "chunk_size must be one of"], "v2 wrong chunk size exits 6");
  const v2WithHashes = writeV2Variant("v2-with-hashes.jsonl", (o) => { o.hashes = []; });
  expectVerify(["--data", v2Dir, "--anchor", v2WithHashes], EXIT.malformed, ["malformed", "v2 anchor must not contain hashes"], "v2 anchor with hashes present exits 6");
  const v2BadRoot = writeV2Variant("v2-root-mismatch.jsonl", (o) => { o.root = "f".repeat(64); });
  expectVerify(["--data", v2Dir, "--anchor", v2BadRoot], EXIT.malformed, ["malformed", "root does not match chunks"], "v2 root not matching chunks exits 6");

  // ---- 16. v2 wrong key exits 5 ----
  expectVerify(["--data", v2Dir, "--anchor", v2File, "--anchor-key", otherPub], EXIT.signature, ["does not match the supplied anchor key", "wrong public key"], "v2 wrong public key exits 5");

  // ---- 17. inclusion proofs verify without the local log; tampering fails ----
  const proofRun = proofCmd(["--data", v2Dir, "--anchor", v2File, "--record", "3"]);
  check(proofRun.status === 0, "audit-proof prints a proof: " + proofRun.stderr);
  const proof = JSON.parse(proofRun.stdout.trim());
  check(proof.version === 1 && proof.record === 3 && proof.chunk_index === 0 && proof.chunk_size === 64 && proof.anchor_seq === 1, "proof carries record 3, chunk index 0, chunk size 64 and anchor seq 1");
  check(/^[0-9a-f]{64}$/.test(proof.leaf) && proof.leaf === v2Info.hashes[2], "proof leaf is the anchored record hash");
  check(Array.isArray(proof.siblings) && proof.siblings.length > 0 && proof.siblings.every((h) => /^[0-9a-f]{64}$/.test(h)), "proof carries Merkle sibling hashes");
  check(proof.chunk_root === v2Anchor.chunks[0] && proof.root === v2Anchor.root, "proof carries chunk root and anchor root");
  check(!proofRun.stdout.includes(v2Info.hashes[9]) && !proofRun.stdout.includes(v2Info.hashes[63]) && !Object.prototype.hasOwnProperty.call(proof, "hashes"), "proof does not reveal record hashes outside the needed Merkle path");
  const proofFile = path.join(work, "record-3.proof.json");
  writeFileSync(proofFile, proofRun.stdout.trim() + "\n");
  const noLocalDir = path.join(work, "there-is-no-local-log-here");
  const proofVerify = verifyCmd(["--data", noLocalDir, "--anchor", v2File, "--anchor-key", pubPath, "--proof", proofFile]);
  check(proofVerify.status === EXIT.ok && proofVerify.stdout.includes("OK: proof verifies record 3") && proofVerify.stdout.includes("local audit log was not read"), "proof verifies without reading the local log (missing data dir): " + proofVerify.stdout + proofVerify.stderr);
  const leafProof = path.join(work, "record-3.proof.jsonl");
  writeFileSync(leafProof, JSON.stringify({ ...proof, leaf: "a".repeat(64) }) + "\n");
  expectVerify(["--data", noLocalDir, "--anchor", v2File, "--anchor-key", pubPath, "--proof", leafProof], EXIT.diverged, ["proof does not verify"], "tampered proof leaf fails without the local log");
  const rootProof = path.join(work, "record-3-root.proof.jsonl");
  writeFileSync(rootProof, JSON.stringify({ ...proof, root: "b".repeat(64) }) + "\n");
  expectVerify(["--data", noLocalDir, "--anchor", v2File, "--anchor-key", pubPath, "--proof", rootProof], EXIT.diverged, ["proof root", "does not match anchor root"], "tampered proof root fails");
  const lastProofRun = proofCmd(["--data", v2Dir, "--anchor", v2File, "--record", "140"]);
  check(lastProofRun.status === 0, "audit-proof works for the last record in a partial chunk: " + lastProofRun.stderr);
  const lastProofFile = path.join(work, "record-140.proof.json");
  writeFileSync(lastProofFile, lastProofRun.stdout.trim() + "\n");
  const lastVerify = verifyCmd(["--anchor", v2File, "--anchor-key", pubPath, "--proof", lastProofFile]);
  check(lastVerify.status === EXIT.ok && lastVerify.stdout.includes("OK: proof verifies record 140"), "last-record proof verifies even with no --data option at all: " + lastVerify.stdout + lastVerify.stderr);
  const editedProof = proofCmd(["--data", v2FirstEdit, "--anchor", v2File, "--record", "3"]);
  check(editedProof.status === EXIT.diverged && editedProof.stderr.includes("cannot build an inclusive proof"), "audit-proof refuses a diverged local log with exit 4");

  // ---- 18. mixed v1 + v2 ledger chains and verifies ----
  const mixedDir = path.join(work, "mixed-ledger");
  makeAudit(mixedDir, 140);
  const m1 = anchorCmd(["--data", mixedDir, "--key", keyPath, "--format", "v1", "--print"]);
  check(m1.status === 0, "mixed ledger v1 first anchor: " + m1.stderr);
  const m1a = JSON.parse(m1.stdout.trim());
  appendAudit(mixedDir, 141);
  const m2 = anchorCmd(["--data", mixedDir, "--key", keyPath, "--format", "v2", "--print"]);
  check(m2.status === 0, "mixed ledger v2 second anchor: " + m2.stderr);
  const m2a = JSON.parse(m2.stdout.trim());
  appendAudit(mixedDir, 142);
  const m3 = anchorCmd(["--data", mixedDir, "--key", keyPath, "--format", "v1", "--print"]);
  check(m3.status === 0, "mixed ledger v1 third anchor: " + m3.stderr);
  const m3a = JSON.parse(m3.stdout.trim());
  check(m1a.version === 1 && m2a.version === 2 && m3a.version === 1, "mixed ledger stores v1, v2, v1 anchors in order");
  check(m2a.prev === m1a.hash && m3a.prev === m2a.hash && m2a.seq === 2 && m3a.seq === 3, "v1/v2 anchors chain prev to the previous anchor hash regardless of version");
  const mixedFile = path.join(work, "mixed-anchors.jsonl");
  copyFileSync(path.join(mixedDir, "audit-anchors.jsonl"), mixedFile);
  expectVerify(["--data", mixedDir, "--anchor", mixedFile, "--anchor-key", pubPath], EXIT.ok, ["OK:", "equals anchor seq=3 records=142"], "mixed v1+v2 ledger verifies (last is v1)");
  // End on a v2 anchor so the mixed chain is verified through the v2 path too.
  appendAudit(mixedDir, 143);
  const m4 = anchorCmd(["--data", mixedDir, "--key", keyPath, "--format", "v2", "--print"]);
  check(m4.status === 0, "mixed ledger v2 fourth anchor: " + m4.stderr);
  const mixedFile2 = path.join(work, "mixed-anchors-v2-tail.jsonl");
  copyFileSync(path.join(mixedDir, "audit-anchors.jsonl"), mixedFile2);
  expectVerify(["--data", mixedDir, "--anchor", mixedFile2, "--anchor-key", pubPath], EXIT.ok, ["OK:", "equals anchor seq=4 records=143", "v2 chunk_size=64"], "mixed v1->v2->v1->v2 ledger verifies through v2 tail");

  // ---- 19. 100,000 synthetic records: measured v2 anchor size ----
  const bigDir = path.join(work, "big-100k");
  makeAudit(bigDir, 100000);
  const bigRun = anchorCmd(["--data", bigDir, "--key", keyPath, "--format", "v2", "--print"]);
  check(bigRun.status === 0, "v2 anchor over 100,000 synthetic records creates: " + bigRun.stderr.slice(0, 300));
  const bigLine = bigRun.stdout.trim();
  const bigBytes = Buffer.byteLength(bigLine);
  const bigAnchor = JSON.parse(bigLine);
  check(bigAnchor.version === 2 && bigAnchor.count === 100000 && bigAnchor.chunk_size === 64 && bigAnchor.chunks.length === 1563 && !Object.prototype.hasOwnProperty.call(bigAnchor, "hashes"), "100,000-record v2 anchor has 1563 chunk roots and no hashes");
  // With one 32-byte (64-hex) root per 64-record chunk, 1563 chunks alone need
  // at least 1563 * 67 = 104,721 bytes in JSON. Under 2 KB is mathematically
  // impossible for this format; record the measured size and a bounded limit.
  check(bigBytes > 2048 && bigBytes < 120000, "measured 100,000-record v2 anchor is " + bigBytes + " bytes (under 2 KB is impossible: 1563 chunks need > 104 KB)");
  console.log("v2 anchor size at 100,000 records, chunk_size=64: " + bigBytes + " bytes (" + bigAnchor.chunks.length + " chunks); 2 KB target is impossible with one 64-hex chunk root per 64 records");

  // ---- 20. server flags: --audit-anchor-chunk-size 16 and --audit-anchor-format v1 ----
  const chunkDir = path.join(work, "server-chunk16");
  const chunkPort = await freePort();
  server = await startChat(
    exe,
    ["--port", String(chunkPort), "--data", chunkDir, "--audit-anchor-every", "1", "--audit-anchor-chunk-size", "16", "--audit-anchor-key", keyPath],
    chunkPort,
  );
  const chunkBase = `http://127.0.0.1:${chunkPort}`;
  check((await signupAt(chunkBase, "chunkone", "198.51.100.61")) === 200, "chunk16 server signup 1 accepted");
  await waitFor(() => existsSync(path.join(chunkDir, "audit-anchors.jsonl")), "chunk16 server anchor");
  const chunkHealth = await (await fetch(chunkBase + "/healthz")).json();
  const chunkLine = readFileSync(path.join(chunkDir, "audit-anchors.jsonl"), "utf8").trim().split("\n")[0];
  const chunkAnchor = JSON.parse(chunkLine);
  check(chunkAnchor.version === 2 && chunkAnchor.chunk_size === 16 && chunkAnchor.chunks.length === Math.ceil(chunkAnchor.count / 16), "server --audit-anchor-chunk-size 16 writes v2 anchors with chunk_size 16");
  check(chunkHealth.audit_last_anchor_format === "v2" && chunkHealth.audit_last_anchor_bytes === Buffer.byteLength(chunkLine), "healthz reports v2 format and bytes for chunk16 server");
  await killHard(server);
  server = null;

  const v1Dir = path.join(work, "server-v1");
  const v1Port = await freePort();
  server = await startChat(
    exe,
    ["--port", String(v1Port), "--data", v1Dir, "--audit-anchor-every", "1", "--audit-anchor-format", "v1", "--audit-anchor-key", keyPath],
    v1Port,
  );
  const v1Base = `http://127.0.0.1:${v1Port}`;
  check((await signupAt(v1Base, "vone", "198.51.100.62")) === 200, "v1 server signup accepted");
  await waitFor(() => existsSync(path.join(v1Dir, "audit-anchors.jsonl")), "v1 server anchor");
  const v1Health = await (await fetch(v1Base + "/healthz")).json();
  const v1Line = readFileSync(path.join(v1Dir, "audit-anchors.jsonl"), "utf8").trim().split("\n")[0];
  const v1AnchorObj = JSON.parse(v1Line);
  check(v1AnchorObj.version === 1 && Array.isArray(v1AnchorObj.hashes) && v1AnchorObj.hashes.length === v1AnchorObj.count, "server --audit-anchor-format v1 writes a v1 anchor with hashes");
  check(v1Health.audit_last_anchor_format === "v1" && v1Health.audit_last_anchor_bytes === Buffer.byteLength(v1Line), "healthz reports audit_last_anchor_format=v1 and bytes for v1 server");
  const v1Verify = verifyCmd(["--data", v1Dir, "--anchor", path.join(v1Dir, "audit-anchors.jsonl"), "--anchor-key", pubPath]);
  check(v1Verify.status === 0 && v1Verify.stdout.includes("OK:"), "server-written v1 anchor verifies with CLI: " + v1Verify.stdout + v1Verify.stderr);
  await killHard(server);
  server = null;
  // ---- witness: shape, field order, fixed padded size, equal verification ----
  const wDir = path.join(work, "witness-base");
  const wDirInfo = makeAudit(wDir, 37);
  const wRun = witnessCmd(["--data", wDir, "--key", keyPath, "--print"]);
  check(wRun.status === 0, "audit-witness writes via --key and --print: " + wRun.stderr);
  const wRaw = wRun.stdout.replace(/\n$/, "");
  const wObj = JSON.parse(wRaw.trim());
  check(Object.keys(wObj).join(",") === "version,kind,chain_id,seq,count,head,time,prev,root,pubkey,sig,hash", "witness has the fixed field order");
  check(wObj.version === 1 && wObj.kind === "witness" && wObj.seq === 1 && wObj.count === 37, "witness has version 1, kind witness, seq 1 and count 37");
  check(wObj.head === wDirInfo.head, "witness head equals the last local record hash");
  check(wObj.root === merkleRootHex(wDirInfo.hashes), "witness root equals the binary Merkle root of all 37 record hashes");
  check(wObj.prev === ZERO, "first witness prev is the zero hash");
  check(wObj.hash === witnessSignedHash(wObj), "witness line hash equals SHA-256 of the signed canonical JSON");
  check(typeof wObj.sig === "string" && wObj.sig.length === 128 && typeof wObj.pubkey === "string" && wObj.pubkey.length === 64, "witness carries a 64-byte Ed25519 signature and 32-byte public key");
  check(Buffer.byteLength(wRaw) === 768 && Buffer.byteLength(wRaw) < 1024, "witness line is padded to 768 bytes (under 1 KB)");
  const wFile = path.join(wDir, "audit-witness.jsonl");
  check(existsSync(wFile) && readFileSync(wFile, "utf8").split("\n")[0] === wRaw, "audit-witness appends the padded line to <data>/audit-witness.jsonl");
  check(!wRun.stdout.includes("PRIVATE KEY") && !wRun.stderr.includes("PRIVATE KEY"), "audit-witness never prints private key bytes");
  const sumDir = path.join(work, "witness-summary");
  makeAudit(sumDir, 3);
  const wSummary = witnessCmd(["--data", sumDir, "--key", keyPath]);
  check(wSummary.status === 0 && wSummary.stdout.includes("wrote witness seq=1 count=3") && wSummary.stdout.includes("bytes=768"), "audit-witness default output summarizes seq, count and bytes");
  expectVerify(["--data", wDir, "--witness", wFile, "--anchor-key", pubPath], EXIT.ok, ["OK:", "equals witness seq=1 records=37"], "witness verify equal log");
  // --out writes the witness ledger itself; env key fallback works like audit-anchor.
  const wOutFile = path.join(work, "witness-copy.jsonl");
  const wOutRun = spawnSync(process.execPath, [cli, "audit-witness", "--data", wDir, "--out", wOutFile, "--print"], {
    cwd: root, encoding: "utf8", env: { ...process.env, VELITH_AUDIT_ANCHOR_KEY: keyPath },
  });
  check(wOutRun.status === 0 && existsSync(wOutFile), "audit-witness uses --out as the witness ledger and VELITH_AUDIT_ANCHOR_KEY fallback");
  check(JSON.parse(wOutRun.stdout.trim()).seq === 1, "--out file starts its own witness sequence at 1");
  expectVerify(["--data", wDir, "--witness", wOutFile, "--anchor-key", pubPath], EXIT.ok, ["OK:", "equals witness seq=1 records=37"], "verify witness from --out file");

  // ---- witness prev chaining, newer local records, anchor cross-check ----
  appendAudit(wDir, 38);
  const w2Run = witnessCmd(["--data", wDir, "--key", keyPath, "--print"]);
  check(w2Run.status === 0, "second witness appended: " + w2Run.stderr);
  const w2Raw = w2Run.stdout.replace(/\n$/, "");
  const w2 = JSON.parse(w2Raw.trim());
  check(w2.seq === 2 && w2.count === 38 && w2.prev === wObj.hash, "second witness seq 2 chains prev to the first witness hash");
  check(Buffer.byteLength(w2Raw) === 768, "second witness line has the same 768-byte fixed size");
  expectVerify(["--data", wDir, "--witness", wFile, "--anchor-key", pubPath], EXIT.ok, ["OK:", "equals witness seq=2 records=38"], "witness verify chained file");
  appendAudit(wDir, 39);
  expectVerify(["--data", wDir, "--witness", wFile, "--anchor-key", pubPath], EXIT.ok, ["OK:", "matches witness seq=2", "1 newer records"], "witness verify accepts newer local records after witness");

  const anchorOptDir = path.join(work, "witness-anchor-option");
  const anchorOptInfo = makeAudit(anchorOptDir, 10);
  const anchorOptFile = path.join(work, "witness-anchor-v2.jsonl");
  const aOpt = anchorCmd(["--data", anchorOptDir, "--key", keyPath, "--format", "v2", "--out", anchorOptFile, "--print"]);
  check(aOpt.status === 0, "v2 anchor for witness --anchor option: " + aOpt.stderr);
  appendAudit(anchorOptDir, 11);
  const witnessAnchorFile = path.join(work, "witness-from-anchor.jsonl");
  const wAnchorRun = witnessCmd(["--data", anchorOptDir, "--key", keyPath, "--anchor", anchorOptFile, "--out", witnessAnchorFile, "--print"]);
  check(wAnchorRun.status === 0, "audit-witness --anchor covers the anchored range: " + wAnchorRun.stderr);
  const wAnchorObj = JSON.parse(wAnchorRun.stdout.trim());
  check(wAnchorObj.count === 10 && wAnchorObj.root === merkleRootHex(anchorOptInfo.hashes) && wAnchorObj.head === anchorOptInfo.head, "audit-witness --anchor limits count/head/root to the last anchor range");
  expectVerify(["--data", anchorOptDir, "--witness", witnessAnchorFile, "--anchor-key", pubPath], EXIT.ok, ["OK:", "matches witness seq=1", "1 newer records"], "witness over anchored range verifies while local has newer records");

  // ---- witness wrong key, bad signature, malformed file and broken chain ----
  expectVerify(["--data", wDir, "--witness", wFile, "--anchor-key", otherPub], EXIT.signature, ["wrong public key"], "witness wrong public key refused with exit 5");
  const chainLines = readFileSync(wFile, "utf8").trim().split("\n").map((l) => l.trim());
  const w1File = path.join(work, "witness-base-one-line.jsonl");
  writeFileSync(w1File, chainLines[0] + "\n");
  const w2Obj = JSON.parse(chainLines[1]);
  const w2BadSig = { ...w2Obj, sig: "ab".repeat(64) };
  w2BadSig.hash = witnessSignedHash(w2BadSig);
  const badSigFile = path.join(work, "witness-bad-sig.jsonl");
  writeFileSync(badSigFile, chainLines[0] + "\n" + JSON.stringify(w2BadSig) + "\n");
  expectVerify(["--data", wDir, "--witness", badSigFile, "--anchor-key", pubPath], EXIT.signature, ["signature"], "witness bad signature refused with exit 5");
  const badJsonFile = path.join(work, "witness-bad-json.jsonl");
  writeFileSync(badJsonFile, "not json\n");
  expectVerify(["--data", wDir, "--witness", badJsonFile, "--anchor-key", pubPath], EXIT.malformed, ["malformed witness line"], "malformed witness JSON refused with exit 6");
  const missingRoot = { ...wObj };
  delete missingRoot.root;
  const missingRootFile = path.join(work, "witness-missing-root.jsonl");
  writeFileSync(missingRootFile, JSON.stringify(missingRoot) + "\n");
  expectVerify(["--data", wDir, "--witness", missingRootFile, "--anchor-key", pubPath], EXIT.malformed, ["malformed witness line"], "witness missing root refused with exit 6");
  const reordered = {};
  for (const k of ["kind", "version", "chain_id", "seq", "count", "head", "time", "prev", "root", "pubkey", "sig", "hash"]) reordered[k] = wObj[k];
  const reorderedFile = path.join(work, "witness-reordered.jsonl");
  writeFileSync(reorderedFile, JSON.stringify(reordered) + "\n");
  expectVerify(["--data", wDir, "--witness", reorderedFile, "--anchor-key", pubPath], EXIT.malformed, ["malformed witness line", "field order"], "witness reordered fields refused with exit 6");
  const brokenChainFile = path.join(work, "witness-broken-chain.jsonl");
  writeFileSync(brokenChainFile, chainLines[1] + "\n");
  expectVerify(["--data", wDir, "--witness", brokenChainFile, "--anchor-key", pubPath], EXIT.malformed, ["witness chain broken", "expected seq 1"], "witness file missing first line breaks chain with exit 6");
  const missingWitnessFile = path.join(work, "no-such-witness.jsonl");
  expectVerify(["--data", wDir, "--witness", missingWitnessFile, "--anchor-key", pubPath], EXIT.malformed, ["cannot read witness file"], "missing witness file refused with exit 6");

  // ---- witness root comparison: edit first/middle/last record ----
  for (const [label, idx] of [["first", 1], ["middle", 19], ["last", 37]]) {
    const editDir = path.join(work, "witness-edit-" + label);
    makeAudit(editDir, 37);
    rewriteFrom(editDir, idx, "witness-edited-" + label);
    expectVerify(
      ["--data", editDir, "--witness", w1File, "--anchor-key", pubPath],
      EXIT.diverged,
      ["DIVERGED", "witness alone cannot name the changed record", "v2 anchor", "audit-proof"],
      `witness diverges on ${label} record edit`,
    );
  }
  // ---- witness prefix truncation and whole-file deletion ----
  const wTruncDir = path.join(work, "witness-trunc");
  makeAudit(wTruncDir, 20);
  expectVerify(["--data", wTruncDir, "--witness", w1File, "--anchor-key", pubPath], EXIT.truncated, ["TRUNCATED", "20 records", "37 records"], "witness prefix truncation to 20 records is truncated");
  const wShortDir = path.join(work, "witness-short");
  makeAudit(wShortDir, 10);
  expectVerify(["--data", wShortDir, "--witness", w1File, "--anchor-key", pubPath], EXIT.truncated, ["TRUNCATED", "10 records", "37 records"], "witness shorter valid prefix is truncated");
  const wGoneDir = path.join(work, "witness-gone");
  copyDir(wDir, wGoneDir);
  rmSync(path.join(wGoneDir, "audit.jsonl"));
  expectVerify(["--data", wGoneDir, "--witness", w1File, "--anchor-key", pubPath], EXIT.truncated, ["TRUNCATED", "local audit chain is missing"], "witness with deleted audit file is truncated");

  // ---- witness inclusion proofs: first/middle/last, tamper, no local log ----
  const proofBase = path.join(work, "witness-proof-base");
  const proofBaseInfo = makeAudit(proofBase, 37);
  const wFileForBase = wFile;
  const proofWFile = path.join(work, "witness-proof-base.jsonl");
  // Same 37 records as wDir's original witness (same keys/timestamps), so copy its first line.
  writeFileSync(proofWFile, readFileSync(wFileForBase, "utf8").split("\n")[0] + "\n");
  const wpWitness = wObj;
  check(wpWitness.root === merkleRootHex(proofBaseInfo.hashes), "proof base witness root equals the 37-leaf Merkle root");
  for (const [label, record] of [["first", 1], ["middle", 19], ["last", 37]]) {
    const pRun = proofCmd(["--data", proofBase, "--witness", proofWFile, "--record", String(record), "--anchor-key", pubPath]);
    check(pRun.status === 0, `witness proof record ${record} (${label}) created: ` + pRun.stderr);
    const proof = JSON.parse(pRun.stdout.trim());
    check(proof.version === 1 && proof.kind === "witness" && proof.record === record && proof.count === 37 && proof.witness_seq === 1, `witness proof ${label} carries version, kind, record, count, witness_seq`);
    check(proof.leaf === proofBaseInfo.hashes[record - 1] && proof.root === wpWitness.root, `witness proof ${label} leaf and root match record ${record} and the witness root`);
    check(Array.isArray(proof.siblings) && proof.siblings.every((s) => /^[0-9a-f]{64}$/.test(s)), `witness proof ${label} siblings are 64-hex hashes`);
    check(!pRun.stdout.includes(proofBaseInfo.hashes[5]) && !pRun.stdout.includes(proofBaseInfo.hashes[6]) && !pRun.stdout.includes('"hashes"'), `witness proof ${label} reveals no unrelated record hashes or full hash list`);
    const pFile = path.join(work, `wproof-${label}.json`);
    writeFileSync(pFile, pRun.stdout);
    const v = expectVerify(
      ["--data", path.join(work, "does-not-exist"), "--witness", proofWFile, "--proof", pFile, "--record", String(record), "--anchor-key", pubPath],
      EXIT.ok,
      ["OK:", "local audit log was not read"],
      `witness proof ${label} verifies without any local log`,
    );
    check(v.stdout.includes(`record ${record}`), `witness proof ${label} verify names the record`);
    if (label === "middle") {
      const noData = expectVerify(
        ["--witness", proofWFile, "--proof", pFile, "--record", String(record), "--anchor-key", pubPath],
        EXIT.ok,
        ["OK:", "local audit log was not read"],
        "witness proof verifies with no --data option at all",
      );
      check(noData.status === 0, "witness proof verify works without --data");
      const leafBad = { ...proof, leaf: sha("tampered-leaf") };
      const leafBadFile = path.join(work, "wproof-tampered-leaf.json");
      writeFileSync(leafBadFile, JSON.stringify(leafBad));
      expectVerify(["--witness", proofWFile, "--proof", leafBadFile, "--record", String(record), "--anchor-key", pubPath], EXIT.diverged, ["does not verify"], "tampered witness proof leaf refused with exit 4");
      const sibBad = { ...proof, siblings: proof.siblings.map((s, i) => (i === 0 ? sha("tampered-sibling") : s)) };
      const sibBadFile = path.join(work, "wproof-tampered-sibling.json");
      writeFileSync(sibBadFile, JSON.stringify(sibBad));
      expectVerify(["--witness", proofWFile, "--proof", sibBadFile, "--record", String(record), "--anchor-key", pubPath], EXIT.diverged, ["does not verify"], "tampered witness proof sibling refused with exit 4");
      expectVerify(["--witness", proofWFile, "--proof", pFile, "--record", "20", "--anchor-key", pubPath], EXIT.diverged, ["proof is for record 19", "--record 20"], "witness proof wrong requested record refused with exit 4");
      expectVerify(["--witness", proofWFile, "--proof", pFile, "--record", String(record), "--anchor-key", otherPub], EXIT.signature, ["wrong public key"], "witness proof wrong key refused with exit 5");
      const malformedProof = { ...proof };
      delete malformedProof.root;
      const malformedProofFile = path.join(work, "wproof-malformed.json");
      writeFileSync(malformedProofFile, JSON.stringify(malformedProof));
      expectVerify(["--witness", proofWFile, "--proof", malformedProofFile, "--record", String(record), "--anchor-key", pubPath], EXIT.malformed, ["malformed proof"], "malformed witness proof refused with exit 6");
      const wrongWitnessSeq = { ...proof, witness_seq: 2 };
      const wrongSeqFile = path.join(work, "wproof-wrong-seq.json");
      writeFileSync(wrongSeqFile, JSON.stringify(wrongWitnessSeq));
      expectVerify(["--witness", proofWFile, "--proof", wrongSeqFile, "--record", String(record), "--anchor-key", pubPath], EXIT.diverged, ["witness seq 2", "seq 1"], "proof referencing a different witness seq refused with exit 4");
    }
  }
  // odd leaf count of one: root = head = leaf, empty sibling path.
  const oneDir = path.join(work, "witness-one");
  const oneInfo = makeAudit(oneDir, 1);
  const oneWFile = path.join(work, "witness-one.jsonl");
  const oneWRun = witnessCmd(["--data", oneDir, "--key", keyPath, "--out", oneWFile, "--print"]);
  const oneW = JSON.parse(oneWRun.stdout.trim());
  check(oneWRun.status === 0 && oneW.count === 1 && oneW.root === oneInfo.head && oneW.root === oneW.head, "1-record witness has root equal to head and leaf");
  const oneProofRun = proofCmd(["--data", oneDir, "--witness", oneWFile, "--record", "1", "--anchor-key", pubPath]);
  const oneProof = JSON.parse(oneProofRun.stdout.trim());
  check(oneProofRun.status === 0 && oneProof.siblings.length === 0 && oneProof.leaf === oneInfo.head, "1-record witness proof is the leaf with no siblings");
  const oneProofFile = path.join(work, "wproof-one.json");
  writeFileSync(oneProofFile, oneProofRun.stdout);
  expectVerify(["--witness", oneWFile, "--proof", oneProofFile, "--record", "1", "--anchor-key", pubPath], EXIT.ok, ["OK:", "sibling hashes 0"], "1-record witness proof verifies without local log");

  // ---- mixed anchor formats with witnesses ----
  const mixWDir = path.join(work, "mixed-witness");
  const mixInfo70 = makeAudit(mixWDir, 70);
  const mxA1 = anchorCmd(["--data", mixWDir, "--key", keyPath, "--format", "v1", "--print"]);
  const mxW1 = witnessCmd(["--data", mixWDir, "--key", keyPath, "--print"]);
  check(mxA1.status === 0 && mxW1.status === 0, "mixed witness first v1 anchor + witness written");
  const mxW1Obj = JSON.parse(mxW1.stdout.trim());
  appendAudit(mixWDir, 71);
  const mxA2 = anchorCmd(["--data", mixWDir, "--key", keyPath, "--format", "v2", "--print"]);
  const mxW2 = witnessCmd(["--data", mixWDir, "--key", keyPath, "--print"]);
  check(mxA2.status === 0 && mxW2.status === 0, "mixed witness v2 anchor + witness written");
  const mxW2Obj = JSON.parse(mxW2.stdout.trim());
  appendAudit(mixWDir, 72);
  const mxA3 = anchorCmd(["--data", mixWDir, "--key", keyPath, "--format", "v1", "--print"]);
  const mxW3 = witnessCmd(["--data", mixWDir, "--key", keyPath, "--print"]);
  check(mxA3.status === 0 && mxW3.status === 0, "mixed witness second v1 anchor + witness written");
  const mxW3Obj = JSON.parse(mxW3.stdout.trim());
  const mxAnchors = readFileSync(path.join(mixWDir, "audit-anchors.jsonl"), "utf8").trim().split("\n").map((l) => JSON.parse(l));
  const mxWitnesses = readFileSync(path.join(mixWDir, "audit-witness.jsonl"), "utf8").trim().split("\n").map((l) => JSON.parse(l));
  check(mxAnchors.map((a) => a.version).join(",") === "1,2,1" && mxWitnesses.length === 3, "mixed ledger keeps v1, v2, v1 anchors and three witnesses");
  check(mxW1Obj.count === 70 && mxW2Obj.count === 71 && mxW3Obj.count === 72, "mixed witnesses record counts 70, 71, 72 across anchor formats");
  check(mxW2Obj.prev === mxW1Obj.hash && mxW3Obj.prev === mxW2Obj.hash, "mixed witness prev chain is valid across v1 and v2 anchor formats");
  check(mxW1Obj.root === merkleRootHex(mixInfo70.hashes), "mixed witness first root equals the 70-record Merkle root");
  expectVerify(["--data", mixWDir, "--witness", path.join(mixWDir, "audit-witness.jsonl"), "--anchor-key", pubPath], EXIT.ok, ["OK:", "equals witness seq=3 records=72"], "mixed witness chain verifies with v1/v2 anchors");
  expectVerify(["--data", mixWDir, "--anchor", path.join(mixWDir, "audit-anchors.jsonl"), "--anchor-key", pubPath], EXIT.ok, ["OK:", "equals anchor seq=3 records=72"], "mixed anchor chain still verifies with witnesses present");

  // ---- fixed size measurement at 1,000 / 100,000 / 1,000,000 records ----
  const sizeLines = [];
  for (const n of [1000, 100000, 1000000]) {
    const dir = path.join(work, "witness-size-" + n);
    let info;
    if (n === 1000) {
      info = makeAudit(dir, n);
    } else {
      info = makeAuditLarge(dir, n);
    }
    const r = witnessCmd(["--data", dir, "--key", keyPath, "--print"]);
    check(r.status === 0, `witness at ${n} records exits 0: ` + r.stderr.slice(0, 300));
    const raw = r.stdout.replace(/\n$/, "");
    const obj = JSON.parse(raw.trim());
    check(obj.count === n && obj.head === info.head, `witness at ${n} records has count ${n} and the right head`);
    if (n === 1000) check(obj.root === merkleRootHex(info.hashes), "witness at 1,000 records root equals the 1,000-leaf Merkle root");
    check(Buffer.byteLength(raw) === 768 && Buffer.byteLength(raw) < 1024, `witness at ${n} records is 768 bytes, under 1 KB`);
    sizeLines.push(Buffer.byteLength(raw));
    rmSync(dir, { recursive: true, force: true });
  }
  check(sizeLines.every((x) => x === 768) && sizeLines[0] === sizeLines[1] && sizeLines[1] === sizeLines[2], "witness line is identical in size (768 bytes) at 1,000, 100,000 and 1,000,000 records");
  console.log("witness size measurement: 1,000/100,000/1,000,000 records -> " + sizeLines.join("/") + " bytes");

  // ---- server writes witnesses with anchors; /healthz moves; v1 and v2 ----
  const swDir = path.join(work, "server-witness");
  const swWitnessDir = path.join(work, "server-witness-out");
  const swPort = await freePort();
  server = await startChat(
    exe,
    ["--port", String(swPort), "--data", swDir, "--audit-anchor-every", "1", "--audit-anchor-key", keyPath, "--audit-witness-dir", swWitnessDir],
    swPort,
  );
  const swBase = `http://127.0.0.1:${swPort}`;
  const swHealth0 = await (await fetch(swBase + "/healthz")).json();
  check(swHealth0.audit_last_witness_time === 0 && swHealth0.audit_last_witness_bytes === 0, "healthz starts with witness time 0 and bytes 0");
  check((await signupAt(swBase, "wituser", "198.51.100.81")) === 200, "witness server signup 1 accepted");
  const swWFile = path.join(swWitnessDir, "audit-witness.jsonl");
  await waitFor(() => existsSync(swWFile), "server witness file");
  const swHealth1 = await (await fetch(swBase + "/healthz")).json();
  const swRaw1 = readFileSync(swWFile, "utf8").split("\n")[0];
  const swW1 = JSON.parse(swRaw1.trim());
  const swAnchor1 = JSON.parse(readFileSync(path.join(swDir, "audit-anchors.jsonl"), "utf8").trim().split("\n")[0]);
  check(Buffer.byteLength(swRaw1) === 768 && swW1.count === swAnchor1.count && swW1.head === swAnchor1.head && swW1.root === swAnchor1.root, "server witness matches the v2 anchor count, head and root");
  check(swW1.prev === ZERO && swW1.pubkey === wObj.pubkey, "server witness first prev is zero and key falls back to the anchor key");
  check(swHealth1.audit_last_witness_time > 0 && swHealth1.audit_last_witness_bytes === 768 && swHealth1.audit_last_anchor_format === "v2", "healthz reports witness time/bytes after the first server anchor");
  expectVerify(["--data", swDir, "--witness", swWFile, "--anchor-key", pubPath], EXIT.ok, ["OK:", "equals witness seq=1"], "server-written witness verifies with CLI");
  await delay(10);
  check((await signupAt(swBase, "wituser2", "198.51.100.82")) === 200, "witness server signup 2 accepted");
  await waitFor(() => readFileSync(swWFile, "utf8").trim().split("\n").length >= 2, "second server witness line");
  const swHealth2 = await (await fetch(swBase + "/healthz")).json();
  const swLines = readFileSync(swWFile, "utf8").split("\n").filter((l) => l.trim().length > 0);
  const swAnchorLines = readFileSync(path.join(swDir, "audit-anchors.jsonl"), "utf8").trim().split("\n").map((l) => JSON.parse(l));
  const swW2 = JSON.parse(swLines[swLines.length - 1].trim());
  const swWPrev = JSON.parse(swLines[swLines.length - 2].trim());
  check(swLines.length >= 2 && swLines.length === swAnchorLines.length && swLines.every((l) => Buffer.byteLength(l) === 768), "server appends one 768-byte witness line per anchor");
  check(swW2.seq === swLines.length && swW2.prev === swWPrev.hash && swW2.count > swW1.count, "server later witness chains prev to the previous witness hash");
  check(swLines.every((l, i) => { const w = JSON.parse(l.trim()); return w.seq === i + 1 && w.count === swAnchorLines[i].count && w.root === swAnchorLines[i].root; }), "each server witness matches its anchor count and root in order");
  check(swHealth2.audit_last_witness_time >= swHealth1.audit_last_witness_time && swHealth2.audit_last_witness_bytes === 768, "healthz witness time and bytes move after the second witness");
  expectVerify(["--data", swDir, "--witness", swWFile, "--anchor-key", pubPath], EXIT.ok, ["OK:", "equals witness seq=" + swLines.length], "server witness chain verifies after multiple anchors");
  await killHard(server);
  server = null;

  const sw1Dir = path.join(work, "server-witness-v1");
  const sw1WitnessDir = path.join(work, "server-witness-v1-out");
  const sw1Port = await freePort();
  server = await startChat(
    exe,
    ["--port", String(sw1Port), "--data", sw1Dir, "--audit-anchor-every", "1", "--audit-anchor-format", "v1", "--audit-anchor-key", keyPath, "--audit-witness-key", keyPath, "--audit-witness-dir", sw1WitnessDir],
    sw1Port,
  );
  const sw1Base = `http://127.0.0.1:${sw1Port}`;
  check((await signupAt(sw1Base, "witv1", "198.51.100.83")) === 200, "v1 witness server signup accepted");
  const sw1WFile = path.join(sw1WitnessDir, "audit-witness.jsonl");
  await waitFor(() => existsSync(sw1WFile), "v1 server witness file");
  const sw1Health = await (await fetch(sw1Base + "/healthz")).json();
  const sw1Anchors = readFileSync(path.join(sw1Dir, "audit-anchors.jsonl"), "utf8").trim().split("\n").map((l) => JSON.parse(l));
  const sw1Lines = readFileSync(sw1WFile, "utf8").trim().split("\n");
  const sw1W = JSON.parse(sw1Lines[sw1Lines.length - 1]);
  const sw1Anchor = sw1Anchors[sw1Anchors.length - 1];
  check(sw1Anchors.every((a) => a.version === 1) && sw1Health.audit_last_anchor_format === "v1" && sw1Health.audit_last_witness_bytes === 768 && sw1Health.audit_last_witness_time > 0, "v1 anchor server writes witness and reports healthz witness fields");
  check(sw1Lines.length === sw1Anchors.length && sw1W.count === sw1Anchor.count && sw1W.head === sw1Anchor.head && sw1W.root === merkleRootHex(sw1Anchor.hashes), "server witness lines match v1 anchors one-for-one in root/head/count");
  expectVerify(["--data", sw1Dir, "--witness", sw1WFile, "--anchor-key", pubPath], EXIT.ok, ["OK:", "equals witness seq=" + sw1Lines.length], "server witness with v1 anchors verifies with CLI");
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
assert.equal(checks, EXPECTED_SUITE_CHECKS.anchor, `anchor check count ${checks} does not match scripts/doc_counts.mjs=${EXPECTED_SUITE_CHECKS.anchor}`);
if (process.exitCode) process.exit(process.exitCode);
console.log(`anchor tests passed: ${checks} checks (exit codes ok=${EXIT.ok}, local_invalid=${EXIT.local_invalid}, no_anchor=${EXIT.no_anchor}, truncated=${EXIT.truncated}, diverged=${EXIT.diverged}, signature=${EXIT.signature}, malformed=${EXIT.malformed})`);
