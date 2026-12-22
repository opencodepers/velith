#!/usr/bin/env node
// Restart and persistence tests (v0.45): starts the real chat server with
// --data, writes messages/names/rooms, kills the process with SIGKILL, starts
// it again on the same data directory, and checks that rooms, the last 200
// messages per room and sender names come back. Also checks /healthz JSON.
// Run from the repository root: npm --prefix compiler run test:persist

import { spawn, spawnSync } from "node:child_process";
import net from "node:net";
import path from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";
import { existsSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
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

async function waitFor(fn, label, timeout = 6000) {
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
    const child = spawn(exe, args, {
      cwd: root,
      env: { ...process.env },
    });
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

function openWs(url) {
  return new Promise((resolve, reject) => {
    const ws = new WebSocket(url);
    const got = [];
    ws.addEventListener("message", (ev) => {
      if (typeof ev.data === "string") {
        try {
          got.push(JSON.parse(ev.data));
        } catch {
          got.push(ev.data);
        }
      }
    });
    ws.addEventListener("open", () => resolve({ ws, got }));
    ws.addEventListener("error", () => reject(new Error("WebSocket error opening " + url)));
  });
}

function asJson(list) {
  return list.filter((x) => x && typeof x === "object");
}

async function joinRoom(client, room, name) {
  client.got.length = 0;
  client.ws.send(JSON.stringify({ type: "join", room, name }));
  await waitFor(
    () => asJson(client.got).find((m) => m.type === "names" && m.room === room && (m.names ?? []).includes(name)),
    `names with ${name}`,
  );
  return asJson(client.got).find((m) => m.type === "history");
}

function closeWs(ws) {
  return new Promise((resolve) => {
    if (ws.readyState === WebSocket.CLOSED) return resolve();
    ws.addEventListener("close", () => resolve());
    try {
      ws.close(1000, "done");
    } catch {
      resolve();
    }
  });
}

const dir = mkdtempSync(path.join(tmpdir(), "velith-persist-"));
const dataDir = path.join(dir, "chat-data");
const statePath = path.join(dataDir, "chat-state.json");
const servers = [];
try {
  const exe = path.join(dir, "chat-server");
  const build = spawnSync(process.execPath, [cli, "build", "examples/chat-server/main.vel", "-o", exe], {
    cwd: root,
    encoding: "utf8",
  });
  check(build.status === 0 && existsSync(exe), "chat server compiles once: " + (build.stderr || ""));
  const port = await freePort();
  const args = ["--port", String(port), "--data", dataDir];
  const first = await startChat(exe, args, port);
  servers.push(first);
  check(first.getStdout().includes("starting fresh") || first.getStdout().includes("loaded"), "fresh server logs startup state");

  const url = `ws://127.0.0.1:${port}/ws`;
  const alice = await openWs(url);
  await joinRoom(alice, "persist", "alice");
  alice.got.length = 0;
  alice.ws.send(JSON.stringify({ type: "message", text: "survives restart" }));
  await waitFor(() => asJson(alice.got).find((m) => m.type === "message" && m.text === "survives restart"), "message echo");
  alice.ws.send(JSON.stringify({ type: "name", name: "alice2" }));
  await waitFor(() => asJson(alice.got).find((m) => m.type === "names" && (m.names ?? []).includes("alice2")), "rename");
  alice.got.length = 0;
  alice.ws.send(JSON.stringify({ type: "message", text: "after rename" }));
  await waitFor(() => asJson(alice.got).find((m) => m.type === "message" && m.text === "after rename" && m.from === "alice2"), "renamed message");

  // Second room and 205 messages to prove the per-room last-200 cap.
  await joinRoom(alice, "ops", "alice2");
  alice.got.length = 0;
  alice.ws.send(JSON.stringify({ type: "message", text: "ops message" }));
  await waitFor(() => asJson(alice.got).find((m) => m.type === "message" && m.text === "ops message"), "ops message");
  await joinRoom(alice, "bulk", "alice2");
  alice.got.length = 0;
  for (let i = 0; i < 205; i++) {
    alice.ws.send(JSON.stringify({ type: "message", text: "bulk-" + i }));
  }
  await waitFor(
    () => asJson(alice.got).find((m) => m.type === "message" && m.text === "bulk-204"),
    "last bulk message",
    15000,
  );

  const healthResponse = await fetch(`http://127.0.0.1:${port}/healthz`);
  const healthText = await healthResponse.text();
  const health = JSON.parse(healthText);
  check(healthResponse.status === 200, "/healthz returns 200");
  check((healthResponse.headers.get("content-type") || "").includes("application/json"), "/healthz is JSON");
  check(health.status === "ok", "/healthz status is ok");
  check(health.connections === 1, `/healthz connection count is 1 (got ${health.connections})`);
  check(health.persisted === true, "/healthz reports persisted true");
  check((health.rooms ?? 0) >= 5, `/healthz counts rooms (got ${health.rooms})`);

  // Kill hard, then inspect the file on disk.
  const killedAt = Date.now();
  await closeWs(alice.ws);
  await killHard(first);
  check(existsSync(statePath), "chat-state.json exists after SIGKILL");
  check(!existsSync(statePath + ".tmp"), "no temporary file is left behind");
  const saved = JSON.parse(readFileSync(statePath, "utf8"));
  check(saved.rooms.includes("persist") && saved.rooms.includes("ops") && saved.rooms.includes("bulk"), "saved file has rooms");
  check(saved.names.includes("alice") && saved.names.includes("alice2"), "saved file has names");
  const persistSaved = saved.history.filter((m) => m.room === "persist");
  check(persistSaved.length === 2, "saved file has both persist messages");
  check(persistSaved[0].from === "alice" && persistSaved[1].from === "alice2", "saved file keeps sender names");
  const bulkSaved = saved.history.filter((m) => m.room === "bulk");
  check(bulkSaved.length === 200, `saved file caps bulk room at 200 (got ${bulkSaved.length})`);
  check(bulkSaved[0].text === "bulk-5" && bulkSaved[199].text === "bulk-204", "saved bulk history is the last 200");

  // Restart on the same data directory (new port) and check everything comes back.
  const port2 = await freePort();
  const restartAt = Date.now();
  const second = await startChat(exe, ["--port", String(port2), "--data", dataDir], port2);
  servers.push(second);
  const loadedIn = Date.now() - restartAt;
  check(second.getStdout().includes("loaded"), "restart logs loaded state: " + second.getStdout());
  check(second.getStdout().includes("4") || second.getStdout().includes("5"), "restart logs room count");

  const bob = await openWs(`ws://127.0.0.1:${port2}/ws`);
  const history = await joinRoom(bob, "persist", "bob");
  check(history && history.messages.length === 2, "history restored after restart");
  check(history.messages[0].from === "alice" && history.messages[0].text === "survives restart", "first message restored");
  check(history.messages[1].from === "alice2" && history.messages[1].text === "after rename", "second message restored");
  const welcome = asJson(bob.got).find((m) => m.type === "welcome");
  check(welcome && welcome.rooms.includes("ops") && welcome.rooms.includes("bulk"), "welcome lists restored rooms");
  bob.got.length = 0;
  bob.ws.send(JSON.stringify({ type: "join", room: "ops", name: "bob" }));
  const opsHistory = await waitFor(
    () => asJson(bob.got).find((m) => m.type === "history" && m.room === "ops"),
    "ops history after restart",
  );
  check(opsHistory.messages.some((m) => m.text === "ops message" && m.from === "alice2"), "ops history restored");
  bob.got.length = 0;
  bob.ws.send(JSON.stringify({ type: "join", room: "bulk", name: "bob" }));
  const bulkHistory = await waitFor(
    () => asJson(bob.got).find((m) => m.type === "history" && m.room === "bulk"),
    "bulk history after restart",
  );
  check(bulkHistory.messages.length === 200, "bulk history still capped at 200 after restart");
  check(bulkHistory.messages[0].text === "bulk-5" && bulkHistory.messages[199].text === "bulk-204", "bulk history order restored");
  const health2 = await fetch(`http://127.0.0.1:${port2}/healthz`).then((r) => r.json());
  check(health2.status === "ok" && health2.connections === 1, "restarted /healthz reports the new connection");
  await closeWs(bob.ws);
  const totalMs = Date.now() - killedAt;
  console.log(
    `persistence tests passed: ${checks} checks (restart loaded in ${loadedIn} ms; kill-to-verified ${totalMs} ms; restored ${saved.rooms.length} rooms, ${saved.history.length} messages, bulk room capped at ${bulkSaved.length})`,
  );
} finally {
  for (const server of servers) await killHard(server);
  rmSync(dir, { recursive: true, force: true });
}
process.exit(0);
