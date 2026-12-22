#!/usr/bin/env node
// End-to-end HTTP test for v0.33: builds examples/server, starts it on a free
// port, makes real HTTP requests with Node's fetch, asserts JSON, 404 and bad
// JSON 400, then shuts the server process down.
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
