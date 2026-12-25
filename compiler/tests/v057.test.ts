import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const read = (p: string) => readFileSync(new URL(`../../${p}`, import.meta.url), "utf8");

test("v0.57 log rotation, replay across rotations, chat-gc and rendered-page claims guard", () => {
  for (const rel of [
    "examples/chat-server/main.vel",
    "compiler/src/chat_gc.ts",
    "scripts/test_claims.mjs",
    "scripts/test_rotation.mjs",
    "docs/spec/33-log-rotation-gc.md",
    "docs/docs/spec/33-log-rotation-gc.md",
    "compiler/tests/v057.test.ts",
  ]) {
    assert.ok(existsSync(fileURLToPath(new URL(`../../${rel}`, import.meta.url))), `${rel} exists`);
  }

  // Rotation, replay across rotations and fixes in the chat server.
  const chat = read("examples/chat-server/main.vel");
  for (const needle of [
    "--log-max-bytes",
    "VELITH_LOG_MAX_BYTES",
    "8388608",
    "log_max_bytes",
    "chat_log_rotation_index",
    "log_rotation_paths",
    "next_log_rotation_index",
    "replay_chat_log_file",
    "chat-log.",
    "chat-log.jsonl.lock",
    "delete_user_before",
    "room_history_count",
    "rotated chat log to",
    "fn append_chat_record",
    "fn replay_chat_log",
  ]) {
    assert.ok(chat.includes(needle), `chat server contains ${needle}`);
  }
  // Banned false claims are absent from the server source.
  for (const phrase of [
    "no email verification",
    "no password reset",
    "no account recovery",
    "no passkeys",
    "no suppression list",
    "no DKIM signing",
  ]) {
    assert.ok(!chat.toLowerCase().includes(phrase), `chat server source does not say ${phrase}`);
  }
  // The rewritten pages state what exists and real remaining limits.
  for (const needle of [
    "email verification",
    "password reset",
    "passkey",
    "admin two-factor reset",
    "no SMS fallback",
    "You have not added a passkey yet.",
  ]) {
    assert.ok(chat.includes(needle), `chat server page text includes ${needle}`);
  }

  // chat-gc command and CLI wiring.
  const gc = read("compiler/src/chat_gc.ts");
  for (const needle of [
    "retainDays",
    "maxBytes",
    "dryRun",
    "would remove",
    "removed ",
    "refused:",
    "is still needed to rebuild the last 200 live messages for a room",
    "chat-log.jsonl",
    "chat-log.",
    "runChatGc",
    "canonical",
  ]) {
    assert.ok(gc.includes(needle), `chat_gc.ts contains ${needle}`);
  }
  const cli = read("compiler/src/cli.ts");
  assert.ok(cli.includes('"chat-gc"'), "CLI knows chat-gc");
  assert.ok(cli.includes("chat-gc --data"), "CLI help describes chat-gc");
  for (const needle of ["--retain-days", "--max-bytes", "--dry-run"]) {
    assert.ok(cli.includes(needle), `CLI parses ${needle}`);
  }

  // Tests are real scripts, wired into npm test.
  const claims = read("scripts/test_claims.mjs");
  for (const phrase of [
    "no email verification",
    "no password reset",
    "no account recovery",
    "no passkeys",
    "no suppression list",
    "no DKIM signing",
  ]) {
    assert.ok(claims.includes(phrase), `test_claims.mjs bans ${phrase}`);
  }
  for (const needle of ["banned phrase", "page", "rendered pages checked", "--help", "docs"]) {
    assert.ok(claims.includes(needle), `test_claims.mjs checks ${needle}`);
  }
  const rotation = read("scripts/test_rotation.mjs");
  for (const needle of [
    "--log-max-bytes",
    "SIGKILL",
    "chat-log.",
    "chat-gc",
    "would remove",
    "removed ",
    "refused",
    "bytes/message",
    "delete",
    "dry-run",
  ]) {
    assert.ok(rotation.includes(needle), `test_rotation.mjs covers ${needle}`);
  }
  const pkg = JSON.parse(read("compiler/package.json"));
  assert.equal(pkg.version, "0.83.0");
  assert.equal(pkg.scripts["test:claims"], "node ../scripts/test_claims.mjs");
  assert.equal(pkg.scripts["test:rotation"], "node ../scripts/test_rotation.mjs");
  assert.ok(pkg.scripts.test.includes("test_claims.mjs"), "npm test includes test_claims");
  assert.ok(pkg.scripts.test.includes("test_rotation.mjs"), "npm test includes test_rotation");
  assert.ok(pkg.scripts.test.includes("test_rotation.mjs && node ../scripts/test_budget.mjs && node ../scripts/test_dkim.mjs"), "test_rotation and test_budget run before dkim");
  assert.ok(read("compiler/src/driver.ts").includes('VERSION = "0.83.0"'), "driver VERSION is 0.83.0");
  assert.ok(read("editors/vscode/package.json").includes('"version": "0.83.0"'));
  assert.ok(read("scripts/install.sh").includes("0.83.0"));
  assert.ok(read("scripts/install.ps1").includes("0.83.0"));

  // Docs: version, measured growth honesty and gc limits.
  for (const file of ["docs/chat.html", "docs/deploy.html", "docs/auth.html", "docs/ws.html"]) {
    const html = read(file);
    assert.ok(html.includes("0.82.0"), `${file} is v0.82.0`);
    assert.ok(html.toLowerCase().includes("rotation"), `${file} mentions rotation`);
    assert.ok(!/no automatic (log )?rotation/i.test(html), `${file} does not claim there is no automatic rotation`);
  }
  for (const file of ["docs/chat.html", "docs/deploy.html"]) {
    const html = read(file);
    for (const needle of [
      "--log-max-bytes",
      "8 MiB",
      "270 bytes",
      "31,000",
      "chat-gc",
      "9,084",
      "23,338",
      "never deletes the active file",
      "cannot reclaim",
      "grows",
    ]) {
      assert.ok(html.includes(needle), `${file} states ${needle}`);
    }
  }

  // Spec chapter 33 and mirror, updated earlier chapters.
  const spec = read("docs/spec/33-log-rotation-gc.md");
  assert.equal(read("docs/docs/spec/33-log-rotation-gc.md"), spec, "spec 33 mirror matches");
  for (const needle of [
    "# 33. Log rotation",
    "D-0105",
    "D-0106",
    "--log-max-bytes",
    "chat-log.<n>.jsonl",
    "newest to oldest",
    "velith chat-gc",
    "--retain-days",
    "--max-bytes",
    "--dry-run",
    "refused:",
    "exits with status `1`",
    "270 bytes per message",
    "31,000",
    "9,084",
    "23,338",
    "35 checks",
    "24 checks",
    "Honest limits",
  ]) {
    assert.ok(spec.includes(needle), `spec 33 contains ${needle}`);
  }
  for (const [file, needle] of [
    ["docs/spec/README.md", "33-log-rotation-gc.md"],
    ["docs/spec/32-multiprocess-chat.md", "chapter 33"],
    ["docs/spec/23-auth.md", "chapter 33"],
    ["docs/spec/22-production-server.md", "chapter 33"],
  ]) {
    assert.ok(read(file).includes(needle), `${file} contains ${needle}`);
  }
  assert.ok(!read("docs/spec/32-multiprocess-chat.md").includes("no built-in rotation"), "spec 32 limit updated");
  assert.ok(!read("docs/spec/23-auth.md").includes("no automatic log rotation"), "spec 23 limit updated");

  // Root metadata.
  const changelog = read("CHANGELOG.md");
  assert.ok(changelog.includes("## [0.57.0] - 2026-12-23"), "CHANGELOG has 0.57.0");
  assert.ok(changelog.includes("## [0.56.0] - 2026-12-23"), "CHANGELOG keeps 0.56.0");
  for (const needle of ["--log-max-bytes", "chat-log.<n>.jsonl", "velith chat-gc", "no email verification", "270 bytes per message", "9,084", "23,338"]) {
    assert.ok(changelog.includes(needle), `CHANGELOG states ${needle}`);
  }
  const decisions = read("DECISIONS.md");
  assert.ok(decisions.includes("## D-0105"), "DECISIONS has D-0105");
  assert.ok(decisions.includes("## D-0106"), "DECISIONS has D-0106");
  for (const needle of ["--log-max-bytes", "newest-first", "velith chat-gc", "refused", "270 bytes per message"]) {
    assert.ok(decisions.includes(needle), `DECISIONS states ${needle}`);
  }
  for (const file of ["CHANGELOG.md", "PROGRESS.md", "TASKS.md"]) {
    const doc = read(file);
    assert.ok(doc.includes("0.82.0"), `${file} is v0.82.0`);
    for (const needle of ["rotation", "chat-gc", "270 bytes", "9,084"]) {
      assert.ok(doc.includes(needle), `${file} states ${needle}`);
    }
  }

  // Built data is rebuilt for this version.
  const built = read("docs/built-data.js");
  assert.ok(built.includes('"version":"0.83.0"') || built.includes('"version": "0.83.0"'), "built-data version 0.83.0");
  assert.ok(built.includes("chat-gc"), "built-data chat description mentions chat-gc");
});
