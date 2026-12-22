import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const read = (p: string) => readFileSync(new URL(`../../${p}`, import.meta.url), "utf8");

test("v0.48 security headers, shared rate limits, moderation and release wiring", () => {
  for (const rel of [
    "stdlib/http.vel",
    "examples/chat-server/main.vel",
    "scripts/test_security.mjs",
    "docs/auth.html",
    "docs/spec/24-moderation.md",
    "docs/docs/spec/24-moderation.md",
    "compiler/tests/v048.test.ts",
  ]) {
    assert.ok(existsSync(fileURLToPath(new URL(`../../${rel}`, import.meta.url))), `${rel} exists`);
  }

  // std/http server-level extra headers and wildcard fallback.
  const http = read("stdlib/http.vel");
  for (const needle of [
    "extra_headers",
    "fn (s: Server) add_header(",
    "fn (s: HttpsServer) add_header(",
    "apply_extra_headers",
    'route.method == "*"',
    'route.path == "*"',
  ]) {
    assert.ok(http.includes(needle), `stdlib/http.vel contains ${needle}`);
  }

  // Chat server security, limits and moderation.
  const chat = read("examples/chat-server/main.vel");
  for (const needle of [
    "default-src 'none'; style-src 'self'; script-src 'self'; img-src 'self' data:; form-action 'self'; base-uri 'none'; frame-ancestors 'none'",
    "x-content-type-options",
    "referrer-policy",
    "x-frame-options",
    "permissions-policy",
    "strict-transport-security",
    "max-age=300",
    "--https-redirect",
    "ratelimit.json",
    "rate_max_entries",
    "signup-ip:",
    "login-attempt-ip:",
    "msg-user:",
    "rate_limited",
    "retry_after",
    "chat: message rate limited",
    "req-ip:",
    "--admin",
    "--admin-file",
    "banned_sessions",
    "last_seen",
    "/admin",
    "/admin/ban",
    "/admin/unban",
    "/admin/messages/delete",
    "no appeal flow",
    "no audit trail yet",
    "/app.css",
    "/app.js",
    "app_js",
  ]) {
    assert.ok(chat.includes(needle), `chat server contains ${needle}`);
  }

  // No inline script or style in the templates; external assets only.
  const template = chat.slice(chat.indexOf("fn ui_template()"));
  assert.ok(!/<script>/.test(template), "ui template has no inline script block");
  assert.ok(!template.includes(' style="'), "ui template has no inline style attribute");
  assert.ok(template.includes('/app.js'), "ui template loads /app.js");
  assert.ok(template.includes('/app.css'), "ui template loads /app.css");

  // Docs: protected-vs-not table, new spec chapter, honest limits.
  const authPage = read("docs/auth.html");
  for (const needle of [
    "What is protected now, what is still not",
    "Protected now (v0.49.0)",
    "Still not",
    "No email verification, no password reset yet, recovery codes are the only way back in",
    "no appeal flow",
    "no audit trail yet",
    "max-age=300",
    "--https-redirect",
    "ratelimit.json",
    "252 checks",
    "v0.49.0",
  ]) {
    assert.ok(authPage.includes(needle), `docs/auth.html contains ${needle}`);
  }
  const chatHtml = read("docs/chat.html");
  for (const needle of ["v0.49.0", "/admin", "/app.css", "/app.js", "ratelimit.json", "10 messages per 10 seconds"]) {
    assert.ok(chatHtml.includes(needle), `docs/chat.html contains ${needle}`);
  }
  const deploy = read("docs/deploy.html");
  for (const needle of ["v0.49.0", "--https-redirect", "--admin-file", "ratelimit.json", "max-age=300"]) {
    assert.ok(deploy.includes(needle), `docs/deploy.html contains ${needle}`);
  }
  const spec = read("docs/spec/24-moderation.md");
  for (const needle of [
    "# 24. Security headers, shared rate limits and moderation (v0.48.0)",
    "Server security headers in `std/http`",
    "Shared durable rate limits",
    "Roles, accounts and moderation",
    "252 checks",
    "no appeal flow",
    "no audit trail yet",
    "Email verification, password reset, 2FA and Argon2id are still missing",
  ]) {
    assert.ok(spec.includes(needle), `spec chapter 24 contains ${needle}`);
  }
  assert.equal(read("docs/spec/24-moderation.md"), read("docs/docs/spec/24-moderation.md"), "spec chapter 24 mirror matches");
  assert.equal(read("docs/spec/23-auth.md"), read("docs/docs/spec/23-auth.md"), "spec chapter 23 mirror matches");
  for (const readme of ["docs/spec/README.md", "docs/docs/spec/README.md"]) {
    assert.ok(read(readme).includes("[24-moderation.md](24-moderation.md)"), `${readme} lists chapter 24`);
  }

  // Tests and wiring.
  const pkg = JSON.parse(read("compiler/package.json"));
  assert.equal(pkg.version, "0.49.0");
  assert.equal(pkg.scripts["test:security"], "node ../scripts/test_security.mjs");
  assert.ok(pkg.scripts.test.includes("test_security.mjs"), "npm test includes test_security.mjs");
  assert.ok(read("compiler/src/driver.ts").includes('VERSION = "0.49.0"'), "driver VERSION is 0.48.0");
  assert.ok(read("editors/vscode/package.json").includes('"version": "0.49.0"'));
  assert.ok(read("scripts/install.sh").includes("0.49.0"));
  assert.ok(read("scripts/install.ps1").includes("0.49.0"));
  const securityTest = read("scripts/test_security.mjs");
  for (const needle of [
    "--https-redirect",
    "ratelimit.json",
    "signup rate limited",
    "login locked",
    "message rate limited",
    "old session cookie cannot open a WS after ban",
    "deleted message id is gone from chat-state.json",
    "admin page renders legacy username HTML-escaped",
  ]) {
    assert.ok(securityTest.includes(needle), `test_security.mjs contains ${needle}`);
  }

  // History.
  assert.ok(read("CHANGELOG.md").includes("## [0.48.0] - 2026-12-22"), "CHANGELOG has 0.48.0");
  assert.ok(read("CHANGELOG.md").includes("## [0.47.0] - 2026-12-22"), "CHANGELOG keeps 0.47.0");
  assert.ok(read("README.md").includes("v0.49.0"), "README is v0.48.0");
  assert.ok(read("TASKS.md").includes("v0.48.0 safe for the public internet"), "TASKS records v0.48 work");
  assert.ok(read("TASKS.md").includes("Release v0.48.0"), "TASKS records Release v0.48.0");
  assert.ok(read("PROGRESS.md").includes("Last update: 2026-12-22 (v0.49.0)"), "PROGRESS is v0.48.0");
  assert.ok(read("PROGRESS.md").includes("v0.48.0: safe for the public internet"), "PROGRESS records v0.48 work");
  assert.ok(read("DECISIONS.md").includes("## D-0072:"), "DECISIONS records D-0072");
  assert.ok(read("docs/built-data.js").includes("0.49.0"), "built-data version is 0.48.0");
  assert.ok(read("docs/start.html").includes("v0.49.0"), "start page is v0.48.0");
});
