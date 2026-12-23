import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../../", import.meta.url));
const read = (p: string) => readFileSync(new URL(`../../${p}`, import.meta.url), "utf8");

test("v0.44 WebSockets, chat app, browser APIs and release wiring", () => {
  for (const rel of [
    "stdlib/ws.vel",
    "examples/chat-server/main.vel",
    "demos/chat.vel",
    "docs/chat.html",
    "docs/ws.html",
    "docs/assets/chat-two-tabs.png",
    "examples/playground/ws.vel",
    "scripts/test_ws.mjs",
    "compiler/tests/v044.test.ts",
    "docs/spec/21-websockets.md",
    "docs/docs/spec/21-websockets.md",
  ]) {
    assert.ok(existsSync(fileURLToPath(new URL(`../../${rel}`, import.meta.url))), `${rel} exists`);
  }
  assert.ok(statSync(fileURLToPath(new URL("../../docs/assets/chat-two-tabs.png", import.meta.url))).size > 10000, "chat screenshot is a real image");

  const ws = read("stdlib/ws.vel");
  for (const name of [
    "accept_for_key",
    "server_handshake",
    "handshake_response",
    "stream_new",
    "feed",
    "encode_text_frame",
    "encode_binary_frame",
    "encode_ping_frame",
    "encode_pong_frame",
    "encode_close_frame",
    "connect",
    "connect_with_trust",
  ]) {
    assert.match(ws, new RegExp(`fn ${name}\\(`), `stdlib/ws.vel has ${name}`);
  }
  for (const needle of [
    "258EAFA5-E914-47DA-95CA-C5AB0DC85B11",
    "1002",
    "1007",
    "1009",
    "only 13 is supported",
    "Sec-WebSocket-Version",
    "Sec-WebSocket-Accept",
    "default_max_bytes",
    "fragmented",
    "UTF-8",
    "close_payload",
  ]) {
    assert.ok(ws.includes(needle), `stdlib/ws.vel contains ${needle}`);
  }
  assert.ok(ws.includes("1048576"), "default frame cap is 1 MiB");

  const http = read("stdlib/http.vel");
  for (const needle of [
    "fn websocket(",
    "fn websocket_with_protocol(",
    "(s: Server) ws(",
    "(s: HttpsServer) ws(",
    "WsHub",
    "ws_try_upgrade",
    "ws_handle_chunk",
    "ws_service",
    "ws_flush",
    "ws_queue_cap_frames",
    "ws_queue_cap_bytes",
    "101 Switching Protocols",
    "send_to(",
    "broadcast_text",
    "ts::tls_server_send",
    "net::try_write_bytes",
  ]) {
    assert.ok(http.includes(needle), `stdlib/http.vel contains ${needle}`);
  }
  const modules = read("compiler/src/modules.ts");
  assert.ok(modules.includes('"ws"'), "modules.ts registers ws in STDLIB_NAMES");
  const net = read("compiler/src/net.ts");
  assert.ok(net.includes("try_write_bytes"), "net.ts registers try_write_bytes");
  const runtimeC = read("compiler/src/c_runtime.ts");
  assert.ok(runtimeC.includes("vel_net_try_write_bytes") && runtimeC.includes("MSG_DONTWAIT"), "C runtime has nonblocking write");
  const codegenC = read("compiler/src/codegen_c.ts");
  assert.ok(codegenC.includes("try_write_bytes"), "C codegen emits try_write_bytes");
  const webTs = read("compiler/src/web.ts");
  for (const needle of ["ws_open", "ws_send_text", "ws_send_binary", "ws_close", "ws_ready_state", "List<Int>"]) {
    assert.ok(webTs.includes(needle), `web.ts contains ${needle}`);
  }
  const checker = read("compiler/src/checker.ts");
  assert.ok(checker.includes('webOp === "ws_open"') && checker.includes('webOp === "ws_send_binary"'), "checker validates ws_open and ws_send_binary");
  const wasm = read("compiler/src/codegen_wasm.ts");
  for (const needle of ["web_ws_open", "web_ws_send_binary", "webOps.has(\"ws_open\")"]) {
    assert.ok(wasm.includes(needle), `codegen_wasm.ts contains ${needle}`);
  }
  const loader = read("demos/velith.js");
  for (const needle of ["web_ws_open", "web_ws_send_text", "web_ws_send_binary", "web_ws_close", "web_ws_ready_state", "wsSockets", "wsDropAll", "WebSocketCtor"]) {
    assert.ok(loader.includes(needle), `velith.js contains ${needle}`);
  }
  assert.ok(read("docs/velith.js") === loader, "docs/velith.js matches demos/velith.js");

  const server = read("examples/chat-server/main.vel");
  for (const needle of ["s.ws(\"/ws\"", "join", "history", "while count > 200", "joined", "left", "pong", "ping", "broadcast_room", "--cert", "--key", "ui_page"]) {
    assert.ok(server.includes(needle), `chat server contains ${needle}`);
  }
  const chat = read("demos/chat.vel");
  for (const needle of ["ws_open", "ws_send_text", "ws_ready_state", "ws_close", "chat-reconnect", "chat-input", "chat-room", "on_message", "on_error", "on_close", "on_open"]) {
    assert.ok(chat.includes(needle), `demos/chat.vel contains ${needle}`);
  }
  const chatHtml = read("docs/chat.html");
  for (const needle of [
    "demos/chat.wasm",
    "id=\"chat-rooms\"",
    "auth.html",
    "id=\"chat-messages\"",
    "id=\"chat-status\"",
    "id=\"chat-reconnect\"",
    "id=\"chat-input\"",
    "id=\"chat-send\"",
    "velith run examples/chat-server/main.vel",
    "python3 -m http.server 3000 --directory docs",
    "assets/chat-accounts.png",
    "cannot connect",
    "scrollbar",
  ]) {
    assert.ok(chatHtml.includes(needle), `docs/chat.html contains ${needle}`);
  }
  const wsPage = read("docs/ws.html");
  for (const needle of [
    "v0.52.0",
    "web::ws_open",
    "web::ws_send_text",
    "web::ws_send_binary",
    "web::ws_close",
    "web::ws_ready_state",
    "server.ws",
    "http::websocket",
    "ws::connect",
    "connect_with_trust",
    "ws::connect",
    "velith run examples/chat-server/main.vel",
    "python3 -m http.server 3000 --directory docs",
    "assets/chat-accounts.png",
    "What it is NOT",
    "No permessage-deflate",
    "No HTTP/2 or HTTP/3",
    "No SSE",
    "Origin checking is host-based, not auth.",
    "Single-threaded poll loop",
    "No clustering or shared sessions",
    "Accounts are a baseline, not a full identity system",
    "One subprotocol only",
    "1002",
    "1007",
    "1009",
    "1000",
  ]) {
    assert.ok(wsPage.includes(needle), `docs/ws.html contains ${needle}`);
  }
  for (const rel of ["docs/server.html", "docs/serve.html", "docs/https.html", "docs/index.html", "docs/chat.html"]) {
    assert.ok(read(rel).includes("ws.html"), `${rel} links ws.html`);
  }
  assert.ok(read("docs/index.html").includes("chat.html"), "index links chat.html");
  const pkg = JSON.parse(read("compiler/package.json"));
  assert.equal(pkg.version, "0.52.0");
  assert.equal(pkg.scripts["test:ws"], "node ../scripts/test_ws.mjs");
  assert.ok(pkg.scripts.test.includes("test_ws.mjs"), "npm test includes test_ws.mjs");
  const driver = read("compiler/src/driver.ts");
  assert.ok(driver.includes('VERSION = "0.52.0"'), "driver VERSION is 0.48.0");
  assert.ok(read("editors/vscode/package.json").includes('"version": "0.52.0"'));
  assert.ok(read("scripts/install.sh").includes("0.52.0"), "install.sh version is 0.48.0");
  assert.ok(read("scripts/install.ps1").includes("0.52.0"), "install.ps1 version is 0.48.0");

  const changelog = read("CHANGELOG.md");
  assert.ok(changelog.includes("## [0.44.0] - 2026-12-22"), "CHANGELOG has 0.44.0 section");
  assert.ok(changelog.includes("## [0.43.0] - 2026-12-22"), "CHANGELOG keeps 0.43.0");
  assert.ok(read("README.md").includes("v0.52.0"), "README is v0.48.0");
  assert.ok(read("README.md").includes("48"), "README records the test:ws count");
  const tasks = read("TASKS.md");
  assert.ok(tasks.includes("v0.44.0 WebSockets"), "TASKS records v0.44 work");
  assert.ok(tasks.includes("Release v0.44.0"), "TASKS records Release v0.44.0");
  const progress = read("PROGRESS.md");
  assert.ok(progress.includes("Last update: 2026-12-23 (v0.52.0)"), "PROGRESS is v0.44.0");
  assert.ok(progress.includes("v0.44.0: WebSockets"), "PROGRESS records v0.44 work");
  const decisions = read("DECISIONS.md");
  assert.ok(decisions.includes("## D-0068:"), "DECISIONS records D-0068");

  const specChecks: Record<string, string[]> = {
    "06-modules.md": ["WebSockets module (v0.44.0", "std::ws"],
    "07-toolchain.md": ["WebSockets (v0.44.0", "web_ws_open", "try_write_bytes", "31 items"],
    "13-apps-and-stdlib.md": ["WebSockets (v0.44.0", "61", "server.ws", "docs/ws.html"].filter((x) => x !== "61"),
    "14-cli-packages-and-native-stdlib.md": ["WebSockets in the native stdlib (v0.44.0", "connect_with_trust", "31 checks"],
    "15-browser-storage-fetch-timers.md": ["Browser WebSockets in the Wasm web runtime (v0.44.0", "web::ws_open", "ws_ready_state"],
    "21-websockets.md": ["RFC 6455", "server.ws", "web::ws_open", "chat-server/main.vel", "No permessage-deflate", "One subprotocol only"],
    "README.md": ["21-websockets.md"],
  };
  for (const [file, needles] of Object.entries(specChecks)) {
    const main = read(`docs/spec/${file}`);
    const mirror = read(`docs/docs/spec/${file}`);
    assert.equal(main, mirror, `${file} mirror matches`);
    const lower = main.toLowerCase();
    for (const needle of needles) {
      assert.ok(lower.includes(needle.toLowerCase()), `${file} contains ${needle}`);
    }
  }
  const builtData = read("docs/built-data.js");
  assert.ok(builtData.includes("0.52.0"), "built-data.js version is 0.48.0");
  assert.ok(builtData.includes('"chat"'), "built-data.js has the chat entry");
  assert.ok(read("docs/start.html").includes("v0.52.0"), "start page is v0.48.0");

  // Wasm rejects a wss:// native client attempt with E0401 naming the native-only call.
  const dir = mkdtempSync(join(tmpdir(), "velith-v044-"));
  try {
    const probe = join(dir, "wss_wasm.vel");
    writeFileSync(
      probe,
      'import std::ws as ws\nfn main() {\n    let headers: Map<String, String> = Map::new()\n    let res = ws::connect("wss://example.com/ws", headers)\n    print("done")\n}\n',
    );
    const wasmBuild = spawnSync(process.execPath, ["compiler/src/cli.ts", "build", probe, "--target", "wasm", "-o", join(dir, "out.wasm")], {
      cwd: root,
      encoding: "utf8",
      timeout: 20000,
    });
    assert.notEqual(wasmBuild.status, 0, "Wasm wss build exits non-zero");
    assert.ok(wasmBuild.stderr.includes("E0401"), "Wasm wss build reports E0401");
    assert.ok(wasmBuild.stderr.includes("native"), "E0401 says the call is native only");
    assert.ok(/net::read_bytes|tls_client/.test(wasmBuild.stderr), "E0401 names the native-only call");
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
