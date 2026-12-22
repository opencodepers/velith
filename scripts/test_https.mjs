#!/usr/bin/env node
// Live HTTPS tests for std/http over std/tls_client (v0.41). Native only.
//
// Runs the compiled examples/https-get CLI against real public servers and
// badssl.com negatives. If the network is unavailable (or --skip-network /
// --offline / VELITH_SKIP_NETWORK=1 / VELITH_SKIP_HTTPS_NETWORK=1 is used),
// the suite reports SKIPPED clearly and exits 0 without claiming any pass.
//
// Run from the compiler folder: npm run test:https
// or from the repository root: node scripts/test_https.mjs

import net from "node:net";
import { spawn, spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";
import { buildNative } from "../compiler/src/driver.ts";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

if (process.env.VELITH_TARGET === "wasm" || process.env.VELITH_WASM_ONLY === "1" || process.argv.includes("--wasm-only")) {
  console.log("https live tests skipped: native sockets are required (Wasm gives E0401)");
  process.exit(0);
}
if (
  process.argv.includes("--skip-network") ||
  process.argv.includes("--offline") ||
  process.env.VELITH_SKIP_NETWORK === "1" ||
  process.env.VELITH_SKIP_HTTPS_NETWORK === "1"
) {
  console.log("https live tests SKIPPED: network checks disabled by flag/environment; no live checks were run");
  process.exit(0);
}

function probe(host, port, timeoutMs) {
  return new Promise((resolve) => {
    const socket = net.connect({ host, port });
    let done = false;
    const finish = (ok, reason) => {
      if (done) return;
      done = true;
      socket.destroy();
      resolve({ ok, reason });
    };
    socket.setTimeout(timeoutMs, () => finish(false, "timeout"));
    socket.once("connect", () => finish(true, "connected"));
    socket.once("error", (e) => finish(false, e.code || e.message));
  });
}

const probeResult = await probe("example.com", 443, 6000);
if (!probeResult.ok) {
  console.log(
    `https live tests SKIPPED: network unavailable (example.com:443: ${probeResult.reason}); no live checks were run`,
  );
  process.exit(0);
}

let passed = 0;
let failed = 0;
let skipped = 0;
const failures = [];
const table = [];
const details = [];
let exe = "";
let workDir = "";

function fail(message) {
  failed++;
  failures.push(message);
  console.error("FAIL: " + message);
}

function skip(url, reason) {
  skipped++;
  console.log(`SKIP ${url}: ${reason}`);
}

function isNetworkError(message) {
  return /connect failed|connection refused|network is unreachable|no route|getaddrinfo|enotfound|econn|timed out|timeout|unable to resolve|name or service/i.test(
    String(message || ""),
  );
}

function runCli(args, timeoutMs = 30000) {
  return new Promise((resolve) => {
    const started = Date.now();
    const child = spawn(exe, args, { stdio: ["ignore", "pipe", "pipe"], cwd: root });
    let stdout = "";
    let stderr = "";
    let killed = false;
    const timer = setTimeout(() => {
      killed = true;
      child.kill("SIGKILL");
    }, timeoutMs);
    child.stdout.on("data", (d) => (stdout += d.toString()));
    child.stderr.on("data", (d) => (stderr += d.toString()));
    child.on("error", (e) => {
      clearTimeout(timer);
      resolve({ status: -1, stdout, stderr: String(e), killed, ms: Date.now() - started });
    });
    child.on("close", (status) => {
      clearTimeout(timer);
      resolve({ status, stdout, stderr, killed, ms: Date.now() - started });
    });
  });
}

function extractError(stderr) {
  const line = stderr
    .split(/\r?\n/)
    .map((l) => l.trim())
    .find((l) => l.startsWith("https-get: error:"));
  if (!line) return stderr.trim();
  return line.slice("https-get: error:".length).trim();
}

function parseCliOutput(stdout) {
  const lines = stdout.split(/\r?\n/);
  const fields = {};
  const headers = {};
  const bodyLines = [];
  let mode = "top";
  for (const line of lines) {
    if (line === "headers:") {
      mode = "headers";
      continue;
    }
    if (line === "body:") {
      mode = "body";
      continue;
    }
    if (mode === "top") {
      const i = line.indexOf(":");
      if (i > 0) fields[line.slice(0, i).trim()] = line.slice(i + 1).trim();
    } else if (mode === "headers") {
      if (line === "") continue;
      const i = line.indexOf(":");
      if (i > 0) headers[line.slice(0, i).trim().toLowerCase()] = line.slice(i + 1).trim();
    } else {
      bodyLines.push(line);
    }
  }
  let body = bodyLines.join("\n");
  if (body.endsWith("\n")) body = body.slice(0, -1);
  const suiteMatch = /cipher_suite:\s*(0x[0-9a-f]+)\s+group:\s*(0x[0-9a-f]+)/i.exec(stdout);
  const bytesMatch = /bytes_received:\s*(\d+)/.exec(stdout);
  const elapsedMatch = /elapsed_ms:\s*(\d+)/.exec(stdout);
  return {
    status: Number(fields["status"] || 0),
    finalUrl: fields["final_url"] || "",
    redirects: Number(fields["redirects"] || 0),
    cipher: suiteMatch ? suiteMatch[1].toLowerCase() : "",
    group: suiteMatch ? suiteMatch[2].toLowerCase() : "",
    subject: fields["cert_subject"] || "",
    issuer: fields["cert_issuer"] || "",
    chain: Number(fields["chain_length"] || 0),
    certSha: fields["cert_sha256"] || "",
    spkiSha: fields["spki_sha256"] || "",
    bytesReceived: bytesMatch ? Number(bytesMatch[1]) : 0,
    elapsedMs: elapsedMatch ? Number(elapsedMatch[1]) : 0,
    headers,
    body,
  };
}

async function positive(label, url, extraArgs, check) {
  const r = await runCli([...extraArgs, url]);
  const err = extractError(r.stderr);
  if (err && isNetworkError(err)) {
    skip(url, `host unreachable: ${err}`);
    table.push({ url, suite: "-", subject: "-", chain: "-", result: "SKIP", bytes: "-", time: "-" });
    return null;
  }
  const p = parseCliOutput(r.stdout);
  if (r.status !== 0 || err || !p.status) {
    fail(`${label} (${url}): expected success, got ${err || `exit ${r.status}`}`);
    table.push({ url, suite: "-", subject: "-", chain: "-", result: "FAIL", bytes: "0", time: `${r.ms} ms` });
    return null;
  }
  let problem = "";
  try {
    problem = check ? check(p) || "" : "";
  } catch (e) {
    problem = e && e.message ? e.message : String(e);
  }
  if (problem) {
    fail(`${label} (${url}): ${problem}`);
    table.push({
      url,
      suite: `${p.cipher || "-"}/${p.group || "-"}`,
      subject: p.subject || "-",
      chain: String(p.chain),
      result: "FAIL",
      bytes: String(p.bytesReceived),
      time: `${p.elapsedMs} ms`,
    });
    return p;
  }
  passed++;
  table.push({
    url,
    suite: `${p.cipher || "-"}/${p.group || "-"}`,
    subject: p.subject || "-",
    chain: String(p.chain),
    result: "PASS",
    bytes: String(p.bytesReceived),
    time: `${p.elapsedMs} ms`,
  });
  return p;
}

async function negative(label, url, extraArgs, expect) {
  const r = await runCli([...extraArgs, url]);
  const err = extractError(r.stderr);
  const p = parseCliOutput(r.stdout);
  if (!err && p.status) {
    fail(`${label} (${url}): expected a refusal, got HTTP ${p.status}`);
    table.push({
      url,
      suite: `${p.cipher}/${p.group}`,
      subject: p.subject,
      chain: String(p.chain),
      result: "FAIL",
      bytes: String(p.bytesReceived),
      time: `${r.ms} ms`,
    });
    return;
  }
  if (!err) {
    fail(`${label} (${url}): expected a clear Err, got no error text`);
    table.push({ url, suite: "-", subject: "-", chain: "-", result: "FAIL", bytes: "0", time: `${r.ms} ms` });
    return;
  }
  if (isNetworkError(err)) {
    skip(url, `host unreachable: ${err}`);
    table.push({ url, suite: "-", subject: "-", chain: "-", result: "SKIP", bytes: "-", time: "-" });
    return;
  }
  const low = err.toLowerCase();
  const missing = (expect || []).filter((needle) => !low.includes(needle.toLowerCase()));
  if (missing.length > 0) {
    fail(`${label} (${url}): error lacks ${missing.join(", ")}: ${err}`);
    table.push({ url, suite: "-", subject: "-", chain: "-", result: "FAIL", bytes: "0", time: `${r.ms} ms` });
    return;
  }
  passed++;
  table.push({ url, suite: "-", subject: "-", chain: "-", result: "REFUSED", bytes: "0", time: `${r.ms} ms` });
  details.push(`${url} -> ${err}`);
}

function printTable() {
  const headers = ["URL", "Suite/Group", "Cert subject", "Chain", "Result", "Bytes", "Time"];
  const rows = table.map((r) => [r.url, r.suite, r.subject, r.chain, r.result, r.bytes, r.time]);
  const widths = headers.map((h, i) => Math.max(h.length, ...rows.map((r) => String(r[i]).length)));
  const fmt = (cells) => cells.map((c, i) => String(c).padEnd(widths[i])).join("  ");
  console.log("\n" + fmt(headers));
  console.log(widths.map((w) => "-".repeat(w)).join("  "));
  for (const row of rows) console.log(fmt(row));
  if (details.length > 0) {
    console.log("\nRefusal details:");
    for (const d of details) console.log("  " + d);
  }
}

try {
  workDir = mkdtempSync(path.join(tmpdir(), "velith-https-"));
  exe = path.join(workDir, process.platform === "win32" ? "https-get.exe" : "https-get");
  const exampleSource = readFileSync(path.join(root, "examples/https-get/main.vel"), "utf8");
  buildNative("https_get_cli.vel", exampleSource, exe);

  const example = await positive(
    "example.com",
    "https://example.com/",
    [],
    (p) => {
      if (p.status !== 200) return `status ${p.status}`;
      if (!/Example Domain/i.test(p.body)) return "body does not contain Example Domain";
      if (p.cipher !== "0x1301") return `cipher suite ${p.cipher}`;
      if (p.group !== "0x001d" && p.group !== "0x0017") return `unexpected group ${p.group}`;
      if (!p.subject) return "missing cert subject";
      if (p.chain < 2) return `chain length ${p.chain}`;
      if (p.bytesReceived <= 0) return "no bytes received";
      if (!/^[0-9a-f]{64}$/.test(p.spkiSha)) return "missing spki hash";
      if (!/^[0-9a-f]{64}$/.test(p.certSha)) return "missing cert hash";
      return "";
    },
  );

  await positive(
    "api.github.com JSON",
    "https://api.github.com/",
    [],
    (p) => {
      if (p.status !== 200) return `status ${p.status}`;
      let doc;
      try {
        doc = JSON.parse(p.body);
      } catch (e) {
        return "body is not JSON: " + (e && e.message ? e.message : e);
      }
      if (typeof doc.current_user_url !== "string") return "JSON field current_user_url missing";
      if (!doc.current_user_url.includes("github.com")) return `current_user_url=${doc.current_user_url}`;
      if (p.chain < 2) return `chain length ${p.chain}`;
      return "";
    },
  );

  await positive(
    "explicit bundle path",
    "https://example.com/",
    ["--trust", "stdlib/ca-bundle.pem"],
    (p) => {
      if (p.status !== 200) return `status ${p.status}`;
      if (!/Example Domain/i.test(p.body)) return "body does not contain Example Domain";
      return "";
    },
  );

  if (example && example.spkiSha) {
    await positive(
      "example.com SPKI pin",
      "https://example.com/",
      ["--pin-spki", example.spkiSha],
      (p) => (p.status === 200 && /Example Domain/i.test(p.body) ? "" : "unexpected pin success response"),
    );
    await negative(
      "example.com wrong SPKI pin",
      "https://example.com/",
      ["--pin-spki", "0".repeat(64)],
      ["pin mismatch"],
    );
  } else {
    skipped++;
    console.log("SKIP example.com pin checks: initial example.com fetch failed");
  }

  let chunkedDone = false;
  for (const url of ["https://httpbin.org/stream/1", "https://httpbingo.org/stream/1"]) {
    if (chunkedDone) break;
    const r = await runCli([url]);
    const err = extractError(r.stderr);
    if (err && isNetworkError(err)) {
      skip(url, `host unreachable: ${err}`);
      continue;
    }
    const p = parseCliOutput(r.stdout);
    if (r.status !== 0 || err || !p.status) {
      fail(`chunked server (${url}): expected success, got ${err || `exit ${r.status}`}`);
      table.push({ url, suite: "-", subject: "-", chain: "-", result: "FAIL", bytes: "0", time: `${r.ms} ms` });
      chunkedDone = true;
      break;
    }
    let problem = "";
    if (p.status !== 200) problem = `status ${p.status}`;
    const te = (p.headers["transfer-encoding"] || "").toLowerCase();
    if (!te.includes("chunked")) problem = `missing chunked Transfer-Encoding header (got ${te || "none"})`;
    if (!p.body.includes('"url"')) problem = "chunked body missing url field";
    try {
      const doc = JSON.parse(p.body.trim());
      if (typeof doc.url !== "string") problem = problem || "chunked JSON body has no url";
      if (p.body.includes("0\r\n\r\n")) problem = problem || "chunk framing leaked into body";
    } catch (e) {
      problem = problem || "chunked body is not valid JSON: " + (e && e.message ? e.message : e);
    }
    chunkedDone = true;
    if (problem) {
      fail(`chunked server (${url}): ${problem}`);
      table.push({
        url,
        suite: `${p.cipher}/${p.group}`,
        subject: p.subject,
        chain: String(p.chain),
        result: "FAIL",
        bytes: String(p.bytesReceived),
        time: `${p.elapsedMs} ms`,
      });
    } else {
      passed++;
      table.push({
        url,
        suite: `${p.cipher}/${p.group}`,
        subject: p.subject,
        chain: String(p.chain),
        result: "PASS",
        bytes: String(p.bytesReceived),
        time: `${p.elapsedMs} ms`,
      });
    }
  }
  if (!chunkedDone && skipped > 0) {
    // Hosts were unreachable; already reported as SKIP.
  }

  let redirectDone = false;
  for (const url of ["https://httpbin.org/redirect/2", "https://httpbingo.org/redirect/2"]) {
    if (redirectDone) break;
    const r = await runCli([url]);
    const err = extractError(r.stderr);
    if (err && isNetworkError(err)) {
      skip(url, `host unreachable: ${err}`);
      continue;
    }
    const p = parseCliOutput(r.stdout);
    if (r.status !== 0 || err || !p.status) {
      fail(`redirect chain (${url}): expected success, got ${err || `exit ${r.status}`}`);
      table.push({ url, suite: "-", subject: "-", chain: "-", result: "FAIL", bytes: "0", time: `${r.ms} ms` });
      redirectDone = true;
      break;
    }
    let problem = "";
    if (p.status !== 200) problem = `status ${p.status}`;
    if (p.redirects !== 2) problem = problem || `redirects ${p.redirects}, expected 2`;
    if (!/\/get$/.test(p.finalUrl)) problem = problem || `final_url ${p.finalUrl} does not end in /get`;
    redirectDone = true;
    if (problem) {
      fail(`redirect chain (${url}): ${problem}`);
      table.push({
        url,
        suite: `${p.cipher}/${p.group}`,
        subject: p.subject,
        chain: String(p.chain),
        result: "FAIL",
        bytes: String(p.bytesReceived),
        time: `${p.elapsedMs} ms`,
      });
    } else {
      passed++;
      table.push({
        url,
        suite: `${p.cipher}/${p.group}`,
        subject: p.subject,
        chain: String(p.chain),
        result: "PASS",
        bytes: String(p.bytesReceived),
        time: `${p.elapsedMs} ms`,
      });
    }
  }

  await negative("empty trust store", "https://example.com/", ["--trust", ""], ["trust store is empty"]);

  let downgradeDone = false;
  for (const url of [
    "https://httpbin.org/redirect-to?url=http://example.com/",
    "https://httpbingo.org/redirect-to?url=http://example.com/",
  ]) {
    if (downgradeDone) break;
    const r = await runCli([url]);
    const err = extractError(r.stderr);
    if (err && isNetworkError(err)) {
      skip(url, `host unreachable: ${err}`);
      continue;
    }
    downgradeDone = true;
    const p = parseCliOutput(r.stdout);
    if (!err && p.status) {
      fail(`HTTPS downgrade redirect (${url}): expected refusal, got HTTP ${p.status}`);
      table.push({
        url,
        suite: `${p.cipher}/${p.group}`,
        subject: p.subject,
        chain: String(p.chain),
        result: "FAIL",
        bytes: String(p.bytesReceived),
        time: `${r.ms} ms`,
      });
    } else if (!err) {
      fail(`HTTPS downgrade redirect (${url}): expected clear Err, got none`);
    } else if (!/downgrade|refused/i.test(err)) {
      fail(`HTTPS downgrade redirect (${url}): unexpected error: ${err}`);
      table.push({ url, suite: "-", subject: "-", chain: "-", result: "FAIL", bytes: "0", time: `${r.ms} ms` });
    } else {
      passed++;
      table.push({ url, suite: "-", subject: "-", chain: "-", result: "REFUSED", bytes: "0", time: `${r.ms} ms` });
      details.push(`${url} -> ${err}`);
    }
  }

  const badssl = [
    "https://expired.badssl.com/",
    "https://wrong.host.badssl.com/",
    "https://self-signed.badssl.com/",
    "https://untrusted-root.badssl.com/",
    "https://tls-v1-2.badssl.com/",
  ];
  for (const url of badssl) {
    await negative("badssl", url, [], ["TLS failure"]);
  }

  printTable();
  console.log(
    `\nhttps live tests: ${passed} passed, ${skipped} skipped, ${failed} failed` +
      (skipped > 0 ? " (some hosts were unreachable or disabled; skipped entries are not passes)" : ""),
  );
  if (failed > 0) {
    console.error(`https live tests FAILED (${failed} problems):`);
    for (const f of failures) console.error("  - " + f);
    process.exit(1);
  }
} catch (e) {
  failures.push(`fatal: ${e && e.stack ? e.stack : e}`);
  console.error(`https live tests FAILED (fatal): ${e && e.stack ? e.stack : e}`);
  process.exit(1);
} finally {
  if (workDir) rmSync(workDir, { recursive: true, force: true });
}
