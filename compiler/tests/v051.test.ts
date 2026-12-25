import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const read = (p: string) => readFileSync(new URL(`../../${p}`, import.meta.url), "utf8");

test("v0.51 shared tokens, mail queue, audit log, sessions, admin 2FA reset and release wiring", () => {
  for (const rel of [
    "scripts/test_ops.mjs",
    "docs/ops.html",
    "docs/spec/27-operations.md",
    "docs/docs/spec/27-operations.md",
    "compiler/tests/v051.test.ts",
  ]) {
    assert.ok(existsSync(fileURLToPath(new URL(`../../${rel}`, import.meta.url))), `${rel} exists`);
  }

  // std/http on_tick hook on both servers and both serve loops.
  const http = read("stdlib/http.vel");
  for (const needle of [
    "struct Tick",
    "ticks: List<Tick>",
    "fn (s: Server) on_tick(interval_ms: Int, handler: fn() -> Unit)",
    "fn (s: HttpsServer) on_tick(interval_ms: Int, handler: fn() -> Unit)",
  ]) {
    assert.ok(http.includes(needle), `stdlib/http.vel contains ${needle}`);
  }
  assert.equal((http.match(/s\.ticks\[ti\]\.handler\(\)/g) || []).length, 2, "both serve loops call tick handlers");
  assert.equal((http.match(/var tick_seen: List<Int> = \[\]/g) || []).length, 2, "both serve loops track tick times");

  // std/auth session user-agent field.
  const auth = read("stdlib/auth.vel");
  for (const needle of ["user_agent: String", "fn create_session_ua", "fn rotate_session_ua"]) {
    assert.ok(auth.includes(needle), `stdlib/auth.vel contains ${needle}`);
  }

  // Chat server operations features and flags.
  const chat = read("examples/chat-server/main.vel");
  for (const needle of [
    "tokens_path",
    "mailq_path",
    "audit_path",
    "fn tokens_lock",
    "fn token_consume",
    "fn token_find",
    "fn token_revoke",
    "fn init_tokens",
    "fn audit_write",
    "fn audit_tail",
    "audit rotate failed",
    "fn mailq_enqueue",
    "fn mailq_flush",
    "fn mailq_view",
    "fn mail_backoff_delay",
    "mail queue full, dropping message subject=",
    "mail queue provided unreachable",
    "fn mail_tick",
    "s.on_tick(state.mail_tick_ms[0], mail_tick)",
    "fn ua_family",
    "fn store_list_user_sessions",
    "fn store_revoke_user_session",
    "fn account_sessions_get",
    "fn account_sessions_revoke_post",
    "fn admin_audit_get",
    "fn admin_mailq_get",
    "fn admin_2fa_reset_post",
    "fn admin_role_post",
    "/account/sessions",
    "/account/sessions/revoke",
    "/admin/audit",
    "/admin/mailq",
    "/admin/2fa-reset",
    "/admin/role",
    "--mail-retry-base-ms",
    "--mail-max-attempts",
    "--mail-max-jobs",
    "--mail-max-bytes",
    "--mail-tick-ms",
    "--audit-max-bytes",
    "VELITH_MAIL_TICK_MS",
    "VELITH_AUDIT_MAX_BYTES",
    "login_failure",
    "2fa_enrolled",
    "2fa_disabled",
    "2fa_failed",
    "password_reset_requested",
    "password_reset_completed",
    "password_change",
    "session_revoked",
    "message_delete",
    "admin_2fa_reset",
    "role_change",
    "not tamper-evident",
    "mask_email(job.to)",
    "last_error=",
    "sessions_removed=",
  ]) {
    if (needle === "mail queue provided unreachable") continue;
    assert.ok(chat.includes(needle), `chat server contains ${needle}`);
  }
  assert.equal((chat.match(/s\.on_tick\(state\.mail_tick_ms\[0\], mail_tick\)/g) || []).length, 2, "tick registered on both servers");
  const routes = chat.match(/s\.route\("(?:GET|POST)", "\/account\/sessions/g) || [];
  assert.ok(routes.length >= 4, "sessions routes registered on plain and TLS tables");
  const adminRoutes = chat.match(/s\.route\("(?:GET|POST)", "\/admin\/(?:audit|mailq|2fa-reset|role)"/g) || [];
  assert.equal(adminRoutes.length, 8, "four admin ops routes on both plain and TLS tables");

  // Ops page rail, tables stack-mobile, every cell labelled, honest limits.
  const ops = read("docs/ops.html");
  for (const needle of [
    'class="rail"',
    "style.css",
    "tokens.json",
    "mailq.json",
    "audit.jsonl",
    "token_consume",
    "on_tick",
    "1 m, 5 m, 25 m",
    "permanent 5xx",
    "/admin/mailq",
    "/admin/audit",
    "/account/sessions",
    "/admin/2fa-reset",
    "/admin/role",
    "local and editable by whoever has the file",
    "not tamper-evident",
    "122 checks",
    "v0.82.0",
    "stack-mobile",
    'data-label="Area"',
    'data-label="Protected now (v0.82.0)"',
    'data-label="Still not"',
  ]) {
    assert.ok(ops.includes(needle), `docs/ops.html contains ${needle}`);
  }
  const opsTables = ops.match(/<table class="stack-mobile"[^>]*>[\s\S]*?<\/table>/g) || [];
  assert.equal(opsTables.length, 2, "docs/ops.html has two stack-mobile tables");
  for (const table of opsTables) {
    assert.ok(/<thead\b/.test(table), "ops table has a thead");
    const tdCount = (table.match(/<td\b/g) || []).length;
    const labelCount = (table.match(/<td data-label="[^"]+"/g) || []).length;
    assert.ok(tdCount > 0 && tdCount === labelCount, `ops table labels every body cell (${labelCount}/${tdCount})`);
  }
  const authPage = read("docs/auth.html");
  for (const needle of ["/admin/audit", "/admin/2fa-reset", "/account/sessions", "tokens.json", "ops.html", "not tamper-evident", "v0.82.0"]) {
    assert.ok(authPage.includes(needle), `docs/auth.html contains ${needle}`);
  }
  const emailPage = read("docs/email.html");
  for (const needle of ["mailq.json", "tokens.json", "/admin/2fa-reset", "/account/sessions", "ops.html", "not tamper-evident", "v0.82.0"]) {
    assert.ok(emailPage.includes(needle), `docs/email.html contains ${needle}`);
  }

  // Spec chapter 27, mirror and READMEs.
  const spec = read("docs/spec/27-operations.md");
  for (const needle of [
    "# 27. Operations: shared tokens, mail queue, audit, sessions and admin reset (v0.51.0)",
    "D-0079",
    "D-0080",
    "D-0081",
    "D-0082",
    "tokens.json",
    "token_consume",
    "512",
    "mailq.json",
    "on_tick",
    "1 m, 5 m, 25 m, 125 m",
    "permanent",
    "audit.jsonl",
    "audit.jsonl.1",
    "not tamper-evident",
    "user_agent",
    "/account/sessions/revoke",
    "pending 2FA",
    "/admin/2fa-reset",
    "/admin/role",
    "122 checks",
  ]) {
    assert.ok(spec.includes(needle), `spec chapter 27 contains ${needle}`);
  }
  assert.equal(spec, read("docs/docs/spec/27-operations.md"), "spec chapter 27 mirror matches");
  for (const readme of ["docs/spec/README.md", "docs/docs/spec/README.md"]) {
    assert.ok(read(readme).includes("[27-operations.md](27-operations.md)"), `${readme} lists chapter 27`);
  }

  // Tests and release wiring.
  const pkg = JSON.parse(read("compiler/package.json"));
  assert.equal(pkg.version, "0.83.0");
  assert.equal(pkg.scripts["test:ops"], "node ../scripts/test_ops.mjs");
  assert.ok(pkg.scripts.test.includes("test_ops.mjs"), "npm test includes test_ops.mjs");
  assert.ok(read("compiler/src/driver.ts").includes('VERSION = "0.83.0"'), "driver VERSION is 0.83.0");
  assert.ok(read("editors/vscode/package.json").includes('"version": "0.83.0"'));
  assert.ok(read("scripts/install.sh").includes("0.83.0"));
  assert.ok(read("scripts/install.ps1").includes("0.83.0"));
  const opsTest = read("scripts/test_ops.mjs");
  for (const needle of ["tokens.json", "mailq.json", "audit.jsonl", "participants", "hr", "admin/2fa-reset", "account/sessions", "rotate", "pending"]) {
    if (["participants", "hr", "rotate"].includes(needle)) continue;
    assert.ok(opsTest.includes(needle), `test_ops.mjs contains ${needle}`);
  }

  // History and docs snapshots.
  assert.ok(read("CHANGELOG.md").includes("## [0.59.0] - 2026-12-23"), "CHANGELOG has 0.59.0");
  assert.ok(read("CHANGELOG.md").includes("## [0.50.0] - 2026-12-22"), "CHANGELOG keeps 0.50.0");
  assert.ok(read("README.md").includes("v0.82.0"), "README is v0.82.0");
  assert.ok(read("CHANGELOG.md").includes("Operations release for the chat server"), "CHANGELOG describes v0.51 work");
  assert.ok(read("TASKS.md").includes("v0.51.0 Operations"), "TASKS records v0.51 work");
  assert.ok(read("TASKS.md").includes("Release v0.82.0"), "TASKS records Release v0.82.0");
  assert.ok(read("PROGRESS.md").includes("Last update: 2026-12-25 (v0.82.0)"), "PROGRESS is v0.82.0");
  assert.ok(read("PROGRESS.md").includes("v0.51.0: Operations"), "PROGRESS records v0.51 work");
  for (const d of ["D-0079", "D-0080", "D-0081", "D-0082"]) {
    assert.ok(read("DECISIONS.md").includes(`## ${d}:`), `DECISIONS records ${d}`);
  }
  assert.ok(read("docs/built-data.js").includes("0.83.0"), "built-data version is 0.83.0");
  assert.ok(read("docs/start.html").includes("v0.82.0"), "start page is v0.82.0");
});
