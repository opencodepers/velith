import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const read = (p: string) => readFileSync(new URL(`../../${p}`, import.meta.url), "utf8");

test("v0.58 server-enforced chat-log budget, retention, shared needed rule and deploy safety net", () => {
  for (const rel of [
    "examples/chat-server/main.vel",
    "examples/chat-server/chatlog.vel",
    "compiler/src/chat_gc.ts",
    "scripts/test_budget.mjs",
    "docs/spec/34-server-log-budget.md",
    "docs/docs/spec/34-server-log-budget.md",
    "compiler/tests/v058.test.ts",
  ]) {
    assert.ok(existsSync(fileURLToPath(new URL(`../../${rel}`, import.meta.url))), `${rel} exists`);
  }

  // Server flags, bounded prune, locks, logging, audit and health.
  const chat = read("examples/chat-server/main.vel");
  for (const needle of [
    "import chatlog",
    "log_max_total_bytes",
    "log_retain_days",
    "log_gc_refused",
    "log_gc_last_check_ms",
    "log_gc_last_time",
    "--log-max-total-bytes",
    "VELITH_LOG_MAX_TOTAL_BYTES",
    "536870912",
    "--log-retain-days",
    "VELITH_LOG_RETAIN_DAYS",
    "configured_nonneg_int_flag",
    "chat-log.gc.lock",
    "chatlog::needed_flags",
    "chatlog::newest_record_time",
    "removed_files >= 8",
    "bytes, reason=",
    "chat_log_gc",
    "chat log gc refused needed rotation",
    "chat log gc removed ",
    "chat log budget exceeded",
    "chat_log_bytes",
    "chat_log_rotations",
    "chat_log_budget_bytes",
    "chat_log_budget_ok",
    "chat_log_last_gc",
    "still over budget",
    "on_tick(1000, chat_log_gc_handler)",
    "fn chat_log_gc_tick",
    "fn chat_log_gc_run",
  ]) {
    assert.ok(chat.includes(needle), `chat server contains ${needle}`);
  }
  // Tick is registered in both the plain and TLS loops.
  assert.equal((chat.match(/s\.on_tick\(1000, chat_log_gc_handler\)/g) ?? []).length, 2, "budget tick registered in both loops");

  // Shared Velith rule and TypeScript mirror.
  const module = read("examples/chat-server/chatlog.vel");
  for (const needle of [
    "fn needed_flags(",
    "fn needed_flags_dir(",
    "fn newest_record_time(",
    "fn replay_text(",
    "fn canonical(",
    "delete_user",
    "fn rotation_names_newest",
    "last 200",
  ]) {
    assert.ok(module.includes(needle), `chatlog.vel contains ${needle}`);
  }
  const gc = read("compiler/src/chat_gc.ts");
  for (const needle of ["neededFlagsFromTexts", "newestRecordTime", "maxTotalBytes", "single source of truth", "chatlog.vel"]) {
    assert.ok(gc.includes(needle), `chat_gc.ts contains ${needle}`);
  }
  const cli = read("compiler/src/cli.ts");
  for (const needle of ["--max-total-bytes", "chatGcMaxTotalBytes", "maxTotalBytes"]) {
    assert.ok(cli.includes(needle), `CLI contains ${needle}`);
  }

  // Budget test and npm wiring.
  const budget = read("scripts/test_budget.mjs");
  for (const needle of [
    "no_deletes",
    "delete_before_boundary",
    "delete_after_boundary",
    "delete_spanning",
    "many_rooms",
    "room_rename",
    "name_change_only",
    "zero_live_records",
    "neededFlagsFromTexts",
    "chatlog::needed_flags_dir",
    "log-max-total-bytes",
    "log-retain-days",
    "needed rotation 2 refusal logged once",
    "only one process pruned",
    "chat_log_last_gc",
    "chat_log_budget_ok",
    "reason=budget",
    "reason=retention",
    "max-total-bytes",
  ]) {
    assert.ok(budget.includes(needle), `test_budget.mjs covers ${needle}`);
  }
  const pkg = JSON.parse(read("compiler/package.json"));
  assert.equal(pkg.version, "0.83.0");
  assert.equal(pkg.scripts["test:budget"], "node ../scripts/test_budget.mjs");
  assert.ok(pkg.scripts.test.includes("test_budget.mjs"), "npm test includes test_budget");
  assert.ok(pkg.scripts.test.includes("test_rotation.mjs && node ../scripts/test_budget.mjs && node ../scripts/test_dkim.mjs"), "test_budget is after test_rotation");
  assert.ok(read("compiler/src/driver.ts").includes('VERSION = "0.83.0"'), "driver VERSION is 0.83.0");
  assert.ok(read("editors/vscode/package.json").includes('"version": "0.83.0"'));
  assert.ok(read("scripts/install.sh").includes("0.83.0"));
  assert.ok(read("scripts/install.ps1").includes("0.83.0"));

  // Docs: version, deploy flags, health fields, timer/cron safety net and honesty.
  for (const file of ["docs/chat.html", "docs/deploy.html", "docs/auth.html", "docs/ws.html"]) {
    const html = read(file);
    assert.ok(html.includes("0.82.0"), `${file} is v0.82.0`);
    assert.ok(html.toLowerCase().includes("budget"), `${file} mentions the budget`);
  }
  const chatHtml = read("docs/chat.html");
  for (const needle of ["--log-max-total-bytes", "VELITH_LOG_MAX_TOTAL_BYTES", "536870912", "--log-retain-days", "VELITH_LOG_RETAIN_DAYS", "13,884 bytes in 2 rotations", "chat_log_budget_ok", "chat_log_last_gc", "examples/chat-server/chatlog.vel", "best effort"]) {
    assert.ok(chatHtml.includes(needle), `docs/chat.html states ${needle}`);
  }
  const deploy = read("docs/deploy.html");
  for (const needle of [
    "--log-max-total-bytes",
    "VELITH_LOG_MAX_TOTAL_BYTES",
    "536870912",
    "Set <code>0</code> to turn the byte budget off",
    "--log-retain-days",
    "VELITH_LOG_RETAIN_DAYS",
    "at most every 30 s",
    "at most 8 rotation files",
    "chat-log.gc.lock",
    "chat_log_bytes",
    "chat_log_rotations",
    "chat_log_budget_bytes",
    "chat_log_budget_ok",
    "chat_log_last_gc",
    "still over budget",
    "13,884 bytes in 2 rotations",
    "velith-chat-gc.service",
    "velith-chat-gc.timer",
    "OnUnitActiveSec=15min",
    "*/15 * * * *",
    "velith chat-gc --data /var/lib/velith-chat --max-total-bytes 536870912",
    "prunes slower than messages arrive",
    "examples/chat-server/chatlog.vel",
    "8 crafted cases",
  ]) {
    assert.ok(deploy.includes(needle), `docs/deploy.html states ${needle}`);
  }

  // Spec chapter 34 and mirror, index, earlier chapters.
  const spec = read("docs/spec/34-server-log-budget.md");
  assert.equal(read("docs/docs/spec/34-server-log-budget.md"), spec, "spec 34 mirror matches");
  for (const needle of [
    "# 34. Server-enforced chat-log budget",
    "D-0107",
    "D-0108",
    "examples/chat-server/chatlog.vel",
    "single source of truth",
    "8 crafted",
    "fixture cases",
    "--log-max-total-bytes",
    "536870912",
    "`0` turns the byte budget off",
    "--log-retain-days",
    "30 s",
    "8 rotation files",
    "chat-log.gc.lock",
    "chat_log_bytes",
    "chat_log_rotations",
    "chat_log_budget_bytes",
    "chat_log_budget_ok",
    "chat_log_last_gc",
    "13,884 bytes in 2 unneeded rotations",
    "88 checks",
    "systemd",
    "cron",
    "Honest limits",
    "best-effort budget",
  ]) {
    assert.ok(spec.includes(needle), `spec 34 contains ${needle}`);
  }
  for (const [file, needle] of [
    ["docs/spec/README.md", "34-server-log-budget.md"],
    ["docs/docs/spec/README.md", "34-server-log-budget.md"],
    ["docs/spec/22-production-server.md", "chapter 34"],
    ["docs/spec/23-auth.md", "chapter 34"],
    ["docs/spec/32-multiprocess-chat.md", "chapter 34"],
    ["docs/spec/33-log-rotation-gc.md", "chapter 34"],
  ]) {
    assert.ok(read(file).includes(needle), `${file} contains ${needle}`);
  }
  assert.ok(!read("docs/spec/32-multiprocess-chat.md").includes("bounded only by rotation and gc"), "spec 32 limit updated");
  assert.ok(!read("docs/deploy.html").includes("no byte cap enforced by the server"), "deploy has no stale byte-cap claim");
  assert.ok(read("scripts/check_site.mjs").includes("no byte cap enforced by the server"), "check_site guards stale byte-cap claim");

  // Root metadata.
  const changelog = read("CHANGELOG.md");
  assert.ok(changelog.includes("## [0.59.0] - 2026-12-23"), "CHANGELOG has 0.59.0");
  assert.ok(changelog.includes("## [0.57.0] - 2026-12-23"), "CHANGELOG keeps 0.57.0");
  for (const needle of ["--log-max-total-bytes", "--log-retain-days", "chat-log.gc.lock", "examples/chat-server/chatlog.vel", "8 crafted fixtures", "13,884 bytes in 2 rotations", "88 checks", "best effort"]) {
    assert.ok(changelog.includes(needle), `CHANGELOG states ${needle}`);
  }
  const decisions = read("DECISIONS.md");
  assert.ok(decisions.includes("## D-0107"), "DECISIONS has D-0107");
  assert.ok(decisions.includes("## D-0108"), "DECISIONS has D-0108");
  for (const needle of ["--log-max-total-bytes", "--log-retain-days", "chat-log.gc.lock", "examples/chat-server/chatlog.vel", "8 crafted fixtures", "13,884 bytes in 2 rotations"]) {
    assert.ok(decisions.includes(needle), `DECISIONS states ${needle}`);
  }
  for (const file of ["CHANGELOG.md", "PROGRESS.md", "TASKS.md"]) {
    const doc = read(file);
    assert.ok(doc.includes("0.82.0"), `${file} is v0.82.0`);
    for (const needle of ["--log-max-total-bytes", "chat-log.gc.lock", "chatlog.vel", "13,884"]) {
      assert.ok(doc.includes(needle), `${file} states ${needle}`);
    }
  }
  const built = read("docs/built-data.js");
  assert.ok(built.includes('"version":"0.83.0"') || built.includes('"version": "0.83.0"'), "built-data version 0.83.0");
  assert.ok(built.includes("--log-max-total-bytes"), "built-data chat description mentions server budget");
});
