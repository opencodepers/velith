import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const read = (p: string) => readFileSync(new URL(`../../${p}`, import.meta.url), "utf8");

test("v0.56 multi-process chat: shared append-only log, file bus, health, tests, docs and release wiring", () => {
  for (const rel of [
    "examples/chat-server/main.vel",
    "scripts/test_cluster.mjs",
    "docs/spec/32-multiprocess-chat.md",
    "docs/docs/spec/32-multiprocess-chat.md",
    "compiler/tests/v056.test.ts",
  ]) {
    assert.ok(existsSync(fileURLToPath(new URL(`../../${rel}`, import.meta.url))), `${rel} exists`);
  }

  // Shared append-only log and legacy migration.
  const chat = read("examples/chat-server/main.vel");
  for (const needle of [
    "chat-log.jsonl",
    "chat log lock",
    "path + \".lock\"",
    "chat-bus",
    "bus.lock",
    "fn append_chat_record",
    "fn replay_chat_log",
    "fn migrate_chat_state_unlocked",
    "fn bus_init",
    "fn poll_bus",
    "fn bus_tick",
    "fn bus_compact_tail",
    "fn bus_prune_dead",
    "fn bus_lock_status",
    "fn history_insert",
    "fn remove_message_by_id",
    "fn log_record_text",
    "proc-",
    "room-",
    "seq_read",
    "started_at",
    "bus_enabled",
    "bus_lock_healthy",
    "bus_lock",
    '"degraded"',
    "s.on_tick(20, bus_tick)",
    "io::process_id",
    "while count > 200",
    '"delete"',
    "io::lock_file",
    "chat-state.json",
  ]) {
    assert.ok(chat.includes(needle), `chat server contains ${needle}`);
  }
  // Bounds on bus files and process files.
  for (const needle of ["65536", "32768", "64", "256"]) {
    assert.ok(chat.includes(needle), `chat server bounds include ${needle}`);
  }
  // Native pid builtin is wired through the compiler and runtime.
  for (const [file, needle] of [
    ["compiler/src/io.ts", "process_id"],
    ["compiler/src/codegen_c.ts", "process_id"],
    ["compiler/src/c_runtime.ts", "getpid"],
    ["docs/spec/32-multiprocess-chat.md", "io::process_id"],
  ]) {
    assert.ok(read(file).includes(needle), `${file} contains ${needle}`);
  }

  // Two-process test suite and npm wiring.
  const cluster = read("scripts/test_cluster.mjs");
  for (const needle of [
    "SIGKILL",
    "chat-log.jsonl",
    "healthz",
    "bus.lock",
    "proc-",
    "chat-bus",
    "corrupt",
    "65536",
    "latency",
    "seq",
    "concurrent",
    "login",
  ]) {
    assert.ok(cluster.includes(needle), `test_cluster.mjs contains ${needle}`);
  }
  const pkg = JSON.parse(read("compiler/package.json"));
  assert.equal(pkg.version, "0.56.0");
  assert.equal(pkg.scripts["test:cluster"], "node ../scripts/test_cluster.mjs");
  assert.ok(pkg.scripts.test.includes("test_persist.mjs && node ../scripts/test_cluster.mjs &&"), "npm test includes test_cluster after test_persist");
  assert.ok(read("compiler/src/driver.ts").includes('VERSION = "0.56.0"'), "driver VERSION is 0.56.0");
  assert.ok(read("editors/vscode/package.json").includes('"version": "0.56.0"'));
  assert.ok(read("scripts/install.sh").includes("0.56.0"));
  assert.ok(read("scripts/install.ps1").includes("0.56.0"));

  // Docs: version, multi-process wording, nginx sticky vs non-sticky, and honest limits.
  const chatHtml = read("docs/chat.html");
  const deploy = read("docs/deploy.html");
  const auth = read("docs/auth.html");
  const ws = read("docs/ws.html");
  for (const [name, page] of [
    ["chat", chatHtml],
    ["deploy", deploy],
    ["auth", auth],
    ["ws", ws],
  ] as const) {
    assert.ok(page.includes("v0.56.0"), `${name} page is v0.56.0`);
  }
  for (const needle of ["chat-log.jsonl", "chat-bus/", "bus_lock_healthy", "seq_read", "Sticky sessions"]) {
    assert.ok(chatHtml.includes(needle), `docs/chat.html contains ${needle}`);
  }
  for (const needle of [
    "chat-log.jsonl",
    "chat-bus/",
    "upstream",
    "ip_hash",
    "round-robin",
    "without Redis",
    "single-machine",
    "not shared storage across hosts",
    "no ordering guarantee stronger than the log",
    "no distributed presence beyond the bus process files",
    "no removal of the log's growth over time beyond rotation",
    "65536",
  ]) {
    assert.ok(deploy.includes(needle), `docs/deploy.html contains ${needle}`);
  }
  const joined = deploy + chatHtml + auth + ws;
  for (const needle of ["single-machine", "ordering", "presence", "rotation", "NFS"]) {
    assert.ok(joined.includes(needle), `public docs state the limit: ${needle}`);
  }
  for (const needle of ["33 checks", "chat-log.jsonl", "21 ms", "no distributed presence", "no ordering guarantee stronger than the log"]) {
    assert.ok(joined.includes(needle), `public docs record ${needle}`);
  }
  assert.ok(!deploy.includes("No clustering for chat history"), "deploy page no longer says no chat clustering");
  assert.ok(!deploy.includes("do not run two chat instances against the same data directory"), "deploy page allows one-host multi-process chat");
  assert.ok(!auth.includes("Run <strong>one</strong> chat process per data directory"), "auth page no longer limits to one chat process");
  assert.ok(!ws.includes("No clustering or shared sessions"), "ws page no longer says no shared sessions");

  // Spec chapter 32 and mirror.
  const spec = read("docs/spec/32-multiprocess-chat.md");
  const specMirror = read("docs/docs/spec/32-multiprocess-chat.md");
  assert.equal(spec, specMirror, "spec chapter 32 mirror matches");
  for (const needle of [
    "# 32.",
    "chat-log.jsonl",
    "seq",
    "200",
    "chat-bus/",
    "bus.lock",
    "65536",
    "process_id",
    "healthz",
    "degraded",
    "33 checks",
    "21 ms",
    "single-machine",
    "rotation",
  ]) {
    assert.ok(spec.includes(needle), `spec chapter 32 contains ${needle}`);
  }
  assert.ok(read("docs/spec/README.md").includes("32-multiprocess-chat.md"), "spec README lists chapter 32");
  assert.ok(read("docs/docs/spec/README.md").includes("32-multiprocess-chat.md"), "spec README mirror lists chapter 32");
  for (const rel of ["docs/spec/22-production-server.md", "docs/spec/23-auth.md", "docs/spec/24-moderation.md", "docs/spec/27-operations.md", "docs/spec/31-rsa-signing.md"]) {
    const name = rel.split("/").pop()!;
    assert.equal(read(rel), read(`docs/docs/spec/${name}`), `${name} mirror matches`);
    assert.ok(read(rel).includes("v0.56") || read(rel).includes("chapter 32") || read(rel).includes("log seq"), `${name} notes multi-process state`);
  }

  // Root history and decisions.
  const changelog = read("CHANGELOG.md");
  assert.ok(changelog.includes("## [0.56.0] - 2026-12-23"), "CHANGELOG has 0.56.0");
  assert.ok(changelog.includes("## [0.55.0] - 2026-12-23"), "CHANGELOG keeps 0.55.0");
  for (const needle of ["chat-log.jsonl", "chat-bus/", "33 checks", "No ordering guarantee stronger than the log's `seq`", "No distributed presence beyond the bus process files", "No removal of the log's growth over time beyond rotation", "single-machine design"]) {
    assert.ok(changelog.includes(needle), `CHANGELOG states ${needle}`);
  }
  const decisions = read("DECISIONS.md");
  assert.ok(decisions.includes("## D-0103:"), "DECISIONS has D-0103");
  assert.ok(decisions.includes("## D-0104:"), "DECISIONS has D-0104");
  assert.ok(decisions.includes("D-0102:"), "DECISIONS keeps D-0102");
  for (const needle of ["Shared append-only chat log", "File-backed cross-process chat bus"]) {
    assert.ok(decisions.includes(needle), `DECISIONS has ${needle}`);
  }
  const readme = read("README.md");
  assert.ok(readme.includes("v0.56.0"), "README is v0.56.0");
  assert.ok(readme.includes("Multi-process chat, shared log and file bus (v0.56.0)"), "README lists v0.56 work");
  assert.ok(readme.includes("Honest limits:"), "README states limits");
  const progress = read("PROGRESS.md");
  assert.ok(progress.includes("Last update: 2026-12-23 (v0.56.0)"), "PROGRESS is v0.56.0");
  assert.ok(progress.includes("### v0.56.0: Multi-process chat, shared log and file bus"), "PROGRESS lists v0.56.0");
  assert.ok(progress.includes("### v0.55.0:"), "PROGRESS keeps v0.55.0");
  const tasks = read("TASKS.md");
  assert.ok(tasks.includes("v0.56.0 Multi-process chat, shared log and file bus"), "TASKS records v0.56 work");
  assert.ok(tasks.includes("Release v0.56.0"), "TASKS records Release v0.56.0");
  assert.ok(tasks.includes("Release v0.55.0"), "TASKS keeps Release v0.55.0");
  assert.ok(read("docs/built-data.js").includes("0.56.0"), "built-data is v0.56.0");
  assert.ok(read("docs/built-data.js").includes("chat-log.jsonl"), "built-data describes the chat log");
});
