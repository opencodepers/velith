#!/usr/bin/env node
// End-to-end HTTP test (v0.33, poll loop in v0.34): builds examples/server,
// starts it on a free port, makes real HTTP requests with Node's fetch, asserts
// JSON, 404 and bad JSON 400, stalls a slow client while 20 parallel requests
// finish, checks the 64-connection cap with a 503, then shuts the server down.
// Run from the repository root: npm --prefix compiler run test:http

import { spawn, spawnSync } from "node:child_process";
import net from "node:net";
import { existsSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";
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

function startServer(exe, port) {
  return new Promise((resolve, reject) => {
    const child = spawn(exe, [], { cwd: root, env: { ...process.env, HOST: "127.0.0.1", PORT: String(port) } });
    let stdout = "";
    let stderr = "";
    let settled = false;
    const timer = setTimeout(() => {
      if (!settled) {
        settled = true;
        child.kill("SIGKILL");
        reject(new Error(`server did not start in time\nstdout: ${stdout}\nstderr: ${stderr}`));
      }
    }, 5000);
    child.stdout.on("data", (d) => {
      stdout += d.toString();
      if (!settled && stdout.includes(`http server listening on 127.0.0.1:${port}`)) {
        settled = true;
        clearTimeout(timer);
        resolve({ child, getStdout: () => stdout, getStderr: () => stderr });
      }
    });
    child.stderr.on("data", (d) => {
      stderr += d.toString();
    });
    child.once("exit", (code, signal) => {
      if (!settled) {
        settled = true;
        clearTimeout(timer);
        reject(new Error(`server exited early (code ${code}, signal ${signal})\nstdout: ${stdout}\nstderr: ${stderr}`));
      }
    });
  });
}

function stopServer(child) {
  return new Promise((resolve, reject) => {
    if (child.exitCode !== null || child.signalCode !== null) {
      resolve({ code: child.exitCode, signal: child.signalCode });
      return;
    }
    const timer = setTimeout(() => {
      child.kill("SIGKILL");
      reject(new Error("server did not stop after SIGTERM"));
    }, 3000);
    child.once("exit", (code, signal) => {
      clearTimeout(timer);
      resolve({ code, signal });
    });
    child.kill("SIGTERM");
  });
}

const transcript = [];
let requestCount = 0;

async function send(base, method, urlPath, body, headers = {}) {
  const requestHeaders = { ...headers };
  if (body !== undefined) {
    requestHeaders["content-type"] = requestHeaders["content-type"] ?? "application/json";
  }
  requestCount++;
  transcript.push(`> ${method} ${urlPath}`);
  for (const [name, value] of Object.entries(requestHeaders)) {
    transcript.push(`> ${name}: ${value}`);
  }
  if (body === undefined) transcript.push("");
  else transcript.push("", body);
  const res = await fetch(base + urlPath, {
    method,
    headers: requestHeaders,
    body,
  });
  const text = await res.text();
  const shownHeaders = ["content-type", "content-length", "connection"];
  transcript.push(`< HTTP/1.1 ${res.status} ${res.statusText}`);
  for (const name of shownHeaders) {
    const value = res.headers.get(name);
    if (value !== null) transcript.push(`< ${name}: ${value}`);
  }
  transcript.push("", text, "");
  return { status: res.status, headers: res.headers, text };
}

const dir = mkdtempSync(path.join(tmpdir(), "velith-http-"));
let server = null;
try {
  const exe = path.join(dir, process.platform === "win32" ? "server.exe" : "server");
  const built = spawnSync(process.execPath, [cli, "build", path.join(root, "examples", "server"), "-o", exe], {
    cwd: root,
    encoding: "utf8",
  });
  check(built.status === 0, `server build failed: ${built.stderr}`);
  check(existsSync(exe), "built server binary exists");

  const port = await freePort();
  server = await startServer(exe, port);
  const base = `http://127.0.0.1:${port}`;

  const health0 = await send(base, "GET", "/health");
  check(health0.status === 200, "GET /health returns 200");
  check((health0.headers.get("content-type") ?? "").startsWith("application/json"), "GET /health is JSON");
  check(health0.headers.get("connection") === "close", "server sends connection: close");
  assert.deepEqual(JSON.parse(health0.text), { status: "ok", todos: 0 });
  checks++;

  const empty = await send(base, "GET", "/todos");
  check(empty.status === 200, "GET /todos returns 200");
  assert.deepEqual(JSON.parse(empty.text), []);
  checks++;

  const created1 = await send(base, "POST", "/todos", JSON.stringify({ title: "Buy milk" }));
  check(created1.status === 201, "POST /todos returns 201");
  assert.deepEqual(JSON.parse(created1.text), { id: 1, title: "Buy milk", done: false });
  checks++;

  const created2 = await send(base, "POST", "/todos", JSON.stringify({ title: "Write docs" }));
  check(created2.status === 201, "second POST /todos returns 201");
  assert.deepEqual(JSON.parse(created2.text), { id: 2, title: "Write docs", done: false });
  checks++;

  const list = await send(base, "GET", "/todos");
  check(list.status === 200, "GET /todos returns 200 after posts");
  assert.deepEqual(JSON.parse(list.text), [
    { id: 1, title: "Buy milk", done: false },
    { id: 2, title: "Write docs", done: false },
  ]);
  checks++;

  const health2 = await send(base, "GET", "/health");
  check(health2.status === 200, "GET /health returns 200 after posts");
  assert.deepEqual(JSON.parse(health2.text), { status: "ok", todos: 2 });
  checks++;

  const missing = await send(base, "GET", "/missing");
  check(missing.status === 404, "GET /missing returns 404");
  check((missing.headers.get("content-type") ?? "").startsWith("application/json"), "404 body is JSON");
  assert.deepEqual(JSON.parse(missing.text), { error: "not found" });
  checks++;

  const badJson = await send(base, "POST", "/todos", "{\"title\":");
  check(badJson.status === 400, "POST /todos with bad JSON returns 400");
  check((badJson.headers.get("content-type") ?? "").startsWith("application/json"), "400 body is JSON");
  const badPayload = JSON.parse(badJson.text);
  check(typeof badPayload.error === "string" && badPayload.error.startsWith("invalid JSON:"), "400 error names invalid JSON");

  const noTitle = await send(base, "POST", "/todos", "{}");
  check(noTitle.status === 400, "POST /todos without title returns 400");
  assert.deepEqual(JSON.parse(noTitle.text), { error: "title must be a non-empty string" });
  checks++;

  const after = await send(base, "GET", "/todos");
  check(after.status === 200, "GET /todos still works after bad requests");
  assert.equal(JSON.parse(after.text).length, 2, "bad requests did not change the list");
  checks++;

  // v0.34: a stalled slow client must not block other clients (poll loop).
  const slow = net.connect({ host: "127.0.0.1", port });
  await new Promise((resolve, reject) => {
    slow.once("connect", resolve);
    slow.once("error", reject);
  });
  let slowText = "";
  slow.setEncoding("utf8");
  slow.on("data", (data) => {
    slowText += data;
  });
  const slowClosed = new Promise((resolve) => slow.once("close", resolve));
  const slowStarted = Date.now();
  requestCount++;
  transcript.push("> slow client: connect, then send GET /health one piece at a time");
  transcript.push("> slow client: piece 1 (\"GE\")");
  slow.write("GE");
  await delay(80);
  transcript.push("> slow client: piece 2 (\"T /he\")");
  slow.write("T /he");
  await delay(80);
  check(slowText === "", "slow client has no response while its request is stalled");

  transcript.push("> parallel burst: 20 GET /health requests while the slow client is stalled");
  const burstStart = Date.now();
  const burst = await Promise.all(
    Array.from({ length: 20 }, () => fetch(base + "/health", { signal: AbortSignal.timeout(3000) })),
  );
  const burstBodies = await Promise.all(burst.map((res) => res.text()));
  const burstMs = Date.now() - burstStart;
  requestCount += 20;
  let burstOk = 0;
  for (let i = 0; i < burst.length; i++) {
    check(burst[i].status === 200, `parallel request ${i + 1} returns 200`);
    check(burst[i].headers.get("connection") === "close", `parallel request ${i + 1} sends connection: close`);
    assert.deepEqual(JSON.parse(burstBodies[i]), { status: "ok", todos: 2 });
    checks++;
    if (burst[i].status === 200) burstOk++;
  }
  check(burstOk === 20, `all 20 parallel requests returned 200 (got ${burstOk})`);
  check(burstMs < 1000, `20 parallel requests finished fast while the slow client stalled (${burstMs} ms)`);
  transcript.push(`< parallel burst: ${burstOk}/20 responses 200 with correct JSON in ${burstMs} ms (limit 1000 ms)`);

  const stalledMs = Date.now() - slowStarted;
  transcript.push("> slow client: piece 3 (\"alth HTTP/1.1\\r\\nHost: 127.0.0.1\\r\\n\")");
  slow.write("alth HTTP/1.1\r\nHost: 127.0.0.1\r\n");
  await delay(50);
  transcript.push("> slow client: final piece (\"Connection: close\\r\\n\\r\\n\")");
  slow.write("Connection: close\r\n\r\n");
  await Promise.race([
    slowClosed,
    delay(3000).then(() => {
      throw new Error("slow client did not finish after its request was complete");
    }),
  ]);
  const slowMs = Date.now() - slowStarted;
  check(slowText.startsWith("HTTP/1.1 200 OK"), "slow client gets HTTP/1.1 200 OK after it finishes sending");
  check(slowText.includes("connection: close"), "slow client response sends connection: close");
  const slowBody = slowText.split("\r\n\r\n")[1] ?? "";
  assert.deepEqual(JSON.parse(slowBody), { status: "ok", todos: 2 });
  checks++;
  transcript.push(`< slow client: HTTP/1.1 200 OK with correct JSON in ${slowMs} ms after a ${stalledMs} ms stall`);

  // v0.34: connection cap. 64 idle clients fill every slot; the 65th gets a JSON 503.
  transcript.push("> cap test: open 64 idle clients to fill every connection slot");
  const idleClients = [];
  for (let i = 0; i < 64; i++) {
    const idle = net.connect({ host: "127.0.0.1", port });
    await new Promise((resolve, reject) => {
      idle.once("connect", resolve);
      idle.once("error", reject);
    });
    idleClients.push(idle);
  }
  await delay(300);
  const busy = await send(base, "GET", "/health");
  check(busy.status === 503, "65th client gets 503 when 64 connections are open");
  check(busy.headers.get("connection") === "close", "503 response sends connection: close");
  assert.deepEqual(JSON.parse(busy.text), { error: "server busy: too many open connections" });
  checks++;
  transcript.push(`< cap test: ${idleClients.length} idle clients open; 65th request got HTTP/1.1 503 with JSON error`);
  for (const idle of idleClients) idle.destroy();
  await delay(200);

  const stopped = await stopServer(server.child);
  check(stopped.signal === "SIGTERM" || stopped.code === 0, "server stopped on SIGTERM");
  check(server.getStderr() === "", `server wrote no stderr: ${server.getStderr()}`);
  server = null;

  const summary = `HTTP test: ${requestCount} requests, ${checks} assertions, 0 failed`;
  const text = `${transcript.join("\n")}\n${summary}\n`;
  process.stdout.write(text);
  const record = process.env.VELITH_HTTP_TRANSCRIPT;
  if (record) {
    writeFileSync(path.resolve(root, record), text, "utf8");
    process.stdout.write(`recorded transcript: ${record}\n`);
  }
} finally {
  if (server) server.child.kill("SIGKILL");
  rmSync(dir, { recursive: true, force: true });
}
