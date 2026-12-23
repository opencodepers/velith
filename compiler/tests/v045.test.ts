import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync, statSync } from "node:fs";
import { fileURLToPath } from "node:url";

const read = (p: string) => readFileSync(new URL(`../../${p}`, import.meta.url), "utf8");

test("v0.45 production server, persistence, deploy story and release wiring", () => {
  for (const rel of [
    "deploy/nginx/velith-chat.conf",
    "deploy/systemd/velith-chat.service",
    "deploy/Dockerfile",
    "docs/deploy.html",
    "examples/chat-server/transcript.txt",
    "scripts/test_persist.mjs",
    "compiler/tests/v045.test.ts",
    "docs/spec/22-production-server.md",
    "docs/docs/spec/22-production-server.md",
  ]) {
    assert.ok(existsSync(fileURLToPath(new URL(`../../${rel}`, import.meta.url))), `${rel} exists`);
  }
  assert.ok(statSync(fileURLToPath(new URL("../../examples/chat-server/transcript.txt", import.meta.url))).size > 500, "transcript has real captured content");

  // Non-blocking writes and configurable caps.
  const http = read("stdlib/http.vel");
  for (const needle of [
    "out_offset",
    "poll_write",
    "try_write_bytes",
    "tls_server_encrypt",
    "ws_queue_cap(frames",
    "ws_origin_allowed(",
    "origin not allowed",
    "dropped (send queue cap, close 1008)",
    "send queue full",
    "1008",
  ]) {
    assert.ok(http.includes(needle), `stdlib/http.vel contains ${needle}`);
  }
  const net = read("compiler/src/net.ts");
  assert.ok(net.includes("poll_write"), "compiler/src/net.ts exposes poll_write");
  const runtime = read("compiler/src/c_runtime.ts");
  assert.ok(runtime.includes("vel_net_poll_write_list"), "C runtime has POLLOUT polling");
  const tlsServer = read("stdlib/tls_server.vel");
  assert.ok(tlsServer.includes("fn tls_server_encrypt("), "tls_server_encrypt exists");
  const io = read("compiler/src/io.ts");
  assert.ok(io.includes("rename_file"), "io::rename_file exists");
  const ws = read("stdlib/ws.vel");
  for (const fn of ["origin_allowed", "origin_value_host", "origin_host_part"]) {
    assert.match(ws, new RegExp(`fn ${fn}\\(`), `stdlib/ws.vel has ${fn}`);
  }

  // Chat persistence and /healthz.
  const chat = read("examples/chat-server/main.vel");
  for (const needle of [
    "chat-state.json",
    "path + \".tmp\"",
    "--data",
    "VELITH_CHAT_DATA",
    ".velith-chat",
    "rename_file",
    "while count > 200",
    "fn replay_chat_log",
    "fn append_chat_record",
    "fn load_state",
    "fn healthz_json",
    "http::json_response(200, healthz_json(state))",
    "s.route(\"GET\", \"/healthz\", healthz)",
    "connections",
    "persisted",
  ]) {
    assert.ok(chat.includes(needle), `chat server contains ${needle}`);
  }
  const chatHtml = read("docs/chat.html");
  for (const needle of [
    "Guest reader",
    "chat-state.json",
    "--data",
    "survive a restart",
    "needs the local server",
    "cannot connect",
    "ws://\" + location.hostname + \":8787/ws\"",
  ]) {
    assert.ok(chatHtml.includes(needle), `docs/chat.html contains ${needle}`);
  }

  // Deploy files and transcript.
  const nginx = read("deploy/nginx/velith-chat.conf");
  for (const needle of ["return 301 https://$host$request_uri", "Upgrade $http_upgrade", "Connection $connection_upgrade", "proxy_set_header Host $host", "proxy_read_timeout 3600s", "proxy_send_timeout 3600s", "proxy_buffering off"]) {
    assert.ok(nginx.includes(needle), `nginx config contains ${needle}`);
  }
  const unit = read("deploy/systemd/velith-chat.service");
  for (const needle of ["Restart=on-failure", "RestartSec=2", "User=velith", "--data /var/lib/velith-chat", "ReadWritePaths=/var/lib/velith-chat"]) {
    assert.ok(unit.includes(needle), `systemd unit contains ${needle}`);
  }
  const docker = read("deploy/Dockerfile");
  for (const needle of ["FROM node:24-bookworm AS build", "velith build".replace("velith build", "cli.ts build"), "FROM debian:bookworm-slim", "USER velith", "VOLUME [\"/data\"]", "CMD [\"--port\", \"8787\", \"--data\", \"/data\"]"]) {
    assert.ok(docker.includes(needle), `Dockerfile contains ${needle}`);
  }
  const transcript = read("examples/chat-server/transcript.txt");
  for (const needle of ["uname -a", "date -u", "cert self-signed", "https://localhost:9443/healthz", "wss://localhost:9443/ws", "hello over wss", "tls=yes", "UNVERIFIED", "nginx: command not found", "docker: command not found"]) {
    assert.ok(transcript.includes(needle), `transcript contains ${needle}`);
  }
  const deployPage = read("docs/deploy.html");
  for (const needle of ["deploy/nginx/velith-chat.conf", "deploy/systemd/velith-chat.service", "deploy/Dockerfile", "UNVERIFIED", "301", "Upgrade", "Connection", "3600s", "docker run --rm -p 8787:8787 -v velith-chat-data:/data velith-chat", "examples/chat-server/transcript.txt"]) {
    assert.ok(deployPage.includes(needle), `docs/deploy.html contains ${needle}`);
  }
  for (const rel of ["docs/index.html", "docs/serve.html", "docs/https.html", "docs/https-server.html", "docs/ws.html", "docs/chat.html"]) {
    assert.ok(read(rel).includes("deploy.html"), `${rel} links deploy.html`);
  }

  // Tests and wiring.
  const pkg = JSON.parse(read("compiler/package.json"));
  assert.equal(pkg.version, "0.67.0");
  assert.equal(pkg.scripts["test:persist"], "node ../scripts/test_persist.mjs");
  assert.ok(pkg.scripts.test.includes("test_persist.mjs"), "npm test includes test_persist.mjs");
  assert.ok(read("compiler/src/driver.ts").includes('VERSION = "0.67.0"'), "driver VERSION is 0.48.0");
  assert.ok(read("editors/vscode/package.json").includes('"version": "0.67.0"'));
  assert.ok(read("scripts/install.sh").includes("0.67.0"));
  assert.ok(read("scripts/install.ps1").includes("0.67.0"));
  const testWs = read("scripts/test_ws.mjs");
  for (const needle of ["origin_allowed", "slow client id=3 dropped", "healthyAMs", "healthz", "Origin: https://allowed.example"]) {
    assert.ok(testWs.includes(needle), `test_ws.mjs contains ${needle}`);
  }
  const persistTest = read("scripts/test_persist.mjs");
  for (const needle of ["SIGKILL", "chat-log.jsonl", "logPath", "bulk-204", "healthz", "replayed.length === 200"]) {
    assert.ok(persistTest.includes(needle), `test_persist.mjs contains ${needle}`);
  }

  // Docs, history and spec.
  assert.ok(read("CHANGELOG.md").includes("## [0.45.0] - 2026-12-22"), "CHANGELOG has 0.45.0");
  assert.ok(read("CHANGELOG.md").includes("## [0.44.0] - 2026-12-22"), "CHANGELOG keeps 0.44.0");
  assert.ok(read("README.md").includes("v0.67.0"), "README is v0.48.0");
  assert.ok(read("TASKS.md").includes("v0.45.0 run it for real"), "TASKS records v0.45 work");
  assert.ok(read("TASKS.md").includes("Release v0.45.0"), "TASKS records Release v0.45.0");
  assert.ok(read("PROGRESS.md").includes("Last update: 2026-12-23 (v0.67.0)"), "PROGRESS is v0.48.0");
  assert.ok(read("PROGRESS.md").includes("v0.45.0: run it for real"), "PROGRESS records v0.45 work");
  assert.ok(read("DECISIONS.md").includes("## D-0069:"), "DECISIONS records D-0069");
  const spec = read("docs/spec/22-production-server.md");
  for (const needle of ["Non-blocking writes and the send queue", "ws_queue_cap", "1008", "Origin checking", "ws_origin_allowed", "chat-state.json", "rename_file", "/healthz", "UNVERIFIED", "23 ms", "2 ms"]) {
    assert.ok(spec.includes(needle), `spec chapter 22 contains ${needle}`);
  }
  assert.equal(read("docs/spec/22-production-server.md"), read("docs/docs/spec/22-production-server.md"), "spec chapter 22 mirror matches");
  assert.ok(read("docs/spec/README.md").includes("22-production-server.md"), "spec README lists chapter 22");
  assert.ok(read("docs/ws.html").includes("ws_origin_allowed"), "ws docs mention origin allowlist");
  assert.ok(read("docs/ws.html").includes("51 checks"), "ws docs record 51 checks");
  assert.ok(read("docs/ws.html").includes("chat-state.json"), "ws docs mention persistence file");
  const wsPage = read("docs/ws.html");
  assert.ok(!wsPage.includes("No origin checking"), "ws docs no longer claim no origin checking");
  assert.ok(!wsPage.includes("memory only"), "ws docs no longer claim memory-only history");
  const start = read("docs/start.html");
  assert.ok(start.includes("v0.67.0"), "start page is v0.48.0");
  assert.ok(read("docs/deploy.html").includes("v0.67.0"), "deploy page is v0.48.0");
});
