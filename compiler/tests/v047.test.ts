import test from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const read = (p: string) => readFileSync(new URL(`../../${p}`, import.meta.url), "utf8");

test("v0.47 CSRF, escaping, lifecycle, shared sessions and release wiring", () => {
  for (const rel of [
    "stdlib/auth.vel",
    "stdlib/http.vel",
    "docs/auth.html",
    "docs/spec/23-auth.md",
    "docs/docs/spec/23-auth.md",
    "scripts/test_auth.mjs",
    "compiler/tests/v047.test.ts",
  ]) {
    assert.ok(existsSync(fileURLToPath(new URL(`../../${rel}`, import.meta.url))), `${rel} exists`);
  }

  // std/auth CSRF tokens and rotation.
  const auth = read("stdlib/auth.vel");
  for (const needle of [
    "csrf: String",
    "fn generate_token(",
    "fn generate_csrf_token(",
    "fn verify_csrf_token(",
    "constant_time_eq",
    "fn create_guest_session(",
    "fn lookup_session_index(",
    "fn session_csrf(",
    "fn rotate_session(",
  ]) {
    assert.ok(auth.includes(needle), `stdlib/auth.vel contains ${needle}`);
  }

  // std/http escaping and csrf field.
  const http = read("stdlib/http.vel");
  for (const needle of ["fn escape_html(", "&#39;", "fn csrf_field(", "type=\\\"hidden\\\"", "form_default_cap"]) {
    assert.ok(http.includes(needle), `stdlib/http.vel contains ${needle}`);
  }

  // Compiler builtins for io lock_file/unlock_file.
  assert.ok(read("compiler/src/io.ts").includes("lock_file"), "io.ts declares lock_file");
  assert.ok(read("compiler/src/io.ts").includes("unlock_file"), "io.ts declares unlock_file");
  const runtime = read("compiler/src/c_runtime.ts");
  for (const needle of ["<sys/file.h>", "flock(", "vel_io_try_lock_file", "vel_io_unlock_file", "LOCK_EX"]) {
    assert.ok(runtime.includes(needle), `c_runtime.ts contains ${needle}`);
  }
  assert.ok(read("compiler/src/codegen_c.ts").includes('case "lock_file"'), "C codegen calls lock_file");
  assert.ok(read("compiler/src/codegen_c.ts").includes('case "unlock_file"'), "C codegen calls unlock_file");
  assert.ok(read("compiler/src/codegen_c.ts").includes("vel_io_try_lock_file"), "C codegen calls vel_io_try_lock_file");

  // Chat server: CSRF, escaping, lifecycle, sessions.json, locks.
  const chat = read("examples/chat-server/main.vel");
  for (const needle of [
    "sessions.json",
    "sessions.json.lock",
    "users.json.lock",
    "lock_file",
    "unlock_file",
    "csrf_token",
    "require_csrf",
    "csrf rejected on",
    "rotate_session",
    "http::escape_html",
    "http::csrf_field",
    "/account",
    "/account/password",
    "/account/logout-all",
    "/account/delete",
    "Signup received",
    "locked_sessions_error",
  ]) {
    assert.ok(chat.includes(needle), `chat server contains ${needle}`);
  }

  // Docs and spec honesty.
  const authPage = read("docs/auth.html");
  for (const needle of [
    "What is NOT protected",
    "SameSite=Lax",
    "second layer, not the same thing",
    "escape_html",
    "sessions.json",
    "flock",
    "No email verification",
    "No password reset",
    "WebAuthn/passkeys",
    "Moderation and admin",
    "205 checks",
    "v0.49.0",
  ]) {
    assert.ok(authPage.includes(needle), `docs/auth.html contains ${needle}`);
  }
  const chatHtml = read("docs/chat.html");
  for (const needle of ["v0.49.0", "sessions.json", "/account", "CSRF", "same generic page"]) {
    assert.ok(chatHtml.includes(needle), `docs/chat.html contains ${needle}`);
  }
  const deploy = read("docs/deploy.html");
  for (const needle of ["v0.49.0", "sessions.json", "205 checks", "42 checks", "No clustering for chat history"]) {
    assert.ok(deploy.includes(needle), `docs/deploy.html contains ${needle}`);
  }
  const spec = read("docs/spec/23-auth.md");
  for (const needle of [
    "CSRF tokens in `std/auth` and `std/http`",
    "HTML escaping in `std/http`",
    "File locking in `std/io`",
    "Durable chat sessions",
    "Account lifecycle",
    "What this still does NOT protect",
    "not a CSRF token",
    "sessions.json.lock",
    "203 checks",
  ]) {
    assert.ok(spec.includes(needle), `spec chapter 23 contains ${needle}`);
  }
  assert.equal(read("docs/spec/23-auth.md"), read("docs/docs/spec/23-auth.md"), "spec chapter 23 mirror matches");
  assert.equal(read("docs/spec/22-production-server.md"), read("docs/docs/spec/22-production-server.md"), "spec chapter 22 mirror matches");

  // Tests and wiring.
  const pkg = JSON.parse(read("compiler/package.json"));
  assert.equal(pkg.version, "0.49.0");
  assert.equal(pkg.scripts["test:auth"], "node ../scripts/test_auth.mjs");
  assert.ok(read("compiler/src/driver.ts").includes('VERSION = "0.49.0"'), "driver VERSION is 0.48.0");
  assert.ok(read("editors/vscode/package.json").includes('"version": "0.49.0"'));
  assert.ok(read("scripts/install.sh").includes("0.49.0"));
  assert.ok(read("scripts/install.ps1").includes("0.49.0"));
  const authTest = read("scripts/test_auth.mjs");
  for (const needle of [
    "csrf rejected on",
    "Signup received",
    "two-process sessions",
    "lock held",
    "sessions.json",
    "restart with accounts:",
    "auth tests passed",
  ]) {
    assert.ok(authTest.includes(needle), `test_auth.mjs contains ${needle}`);
  }

  // History.
  assert.ok(read("CHANGELOG.md").includes("## [0.48.0] - 2026-12-22"), "CHANGELOG has 0.48.0");
  assert.ok(read("CHANGELOG.md").includes("## [0.46.0] - 2026-12-22"), "CHANGELOG keeps 0.46.0");
  assert.ok(read("README.md").includes("v0.49.0"), "README is v0.48.0");
  assert.ok(read("TASKS.md").includes("v0.47.0 safer accounts"), "TASKS records v0.47 work");
  assert.ok(read("TASKS.md").includes("Release v0.48.0"), "TASKS records Release v0.48.0");
  assert.ok(read("PROGRESS.md").includes("Last update: 2026-12-22 (v0.49.0)"), "PROGRESS is v0.48.0");
  assert.ok(read("PROGRESS.md").includes("v0.47.0: safer accounts"), "PROGRESS records v0.47 work");
  assert.ok(read("DECISIONS.md").includes("## D-0071:"), "DECISIONS records D-0071");
  const builtData = read("docs/built-data.js");
  assert.ok(builtData.includes("0.49.0"), "built-data version is 0.48.0");
  assert.ok(read("docs/start.html").includes("v0.49.0"), "start page is v0.48.0");
});
