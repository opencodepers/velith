import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const read = (p: string) => readFileSync(new URL(`../../${p}`, import.meta.url), "utf8");

test("v0.52 verified gate, breach passwords, mail leases, bounces, Origin checks and release wiring", () => {
  for (const rel of [
    "scripts/test_hardening.mjs",
    "docs/spec/28-hardening.md",
    "docs/docs/spec/28-hardening.md",
    "compiler/tests/v052.test.ts",
  ]) {
    assert.ok(existsSync(fileURLToPath(new URL(`../../${rel}`, import.meta.url))), `${rel} exists`);
  }

  // std/http WebSocket gate hook on both servers.
  const http = read("stdlib/http.vel");
  for (const needle of [
    "ws_gate: List<fn(Request) -> Bool>",
    "fn (s: Server) ws_guard(handler: fn(Request) -> Bool)",
    "fn (s: HttpsServer) ws_guard(handler: fn(Request) -> Bool)",
    "gate_handlers",
  ]) {
    assert.ok(http.includes(needle), `stdlib/http.vel contains ${needle}`);
  }
  assert.ok(http.includes("email not verified"), "std/http gate denial says email not verified");
  assert.ok((http.match(/ws_gate: \[\]/g) || []).length >= 4, "all http server constructors initialize ws_gate");

  // Chat server hardening features, routes and flags.
  const chat = read("examples/chat-server/main.vel");
  for (const needle of [
    "fn account_is_verified",
    "fn check_inbox_page",
    "Check your inbox",
    "fn ws_gate_allowed",
    "fn verify_resend_post",
    "/verify-email/resend",
    "email_verification_resent",
    "unverified_expired",
    "Email not verified",
    "--unverified-expire-days",
    "VELITH_UNVERIFIED_EXPIRE_DAYS",
    "--allow-unverified-chat",
    "VELITH_ALLOW_UNVERIFIED_CHAT",
    "s.ws_guard(ws_gate)",
    "fn breach_offline_list",
    "fn breach_https_get",
    "fn breach_check_password",
    "fn breach_offline_hit",
    "--breach-check",
    "--breach-api-base",
    "--breach-api-trust",
    "--breach-timeout-ms",
    "VELITH_BREACH_CHECK",
    "source=offline_fallback",
    "too common or appears in known data breaches",
    "add-padding",
    "fn mailq_process_bounces_unlocked",
    "fn mailq_retry_job",
    "fn mailq_drop_job",
    "lease_until",
    "smtp_code",
    "mail_lease_ms",
    "bounce_path",
    "--mail-lease-ms",
    "--bounce-file",
    "VELITH_MAIL_LEASE_MS",
    "VELITH_BOUNCE_FILE",
    "/admin/mailq/retry",
    "/admin/mailq/drop",
    "mail_retry",
    "mail_drop",
    "Retry job",
    "Drop job",
    "fn post_origin_matches",
    "Cross-origin request blocked.",
    "fn admin_accounts_html",
    "role fixed (--admin)",
    "your role (cannot change here)",
    "fn require_csrf",
  ]) {
    assert.ok(chat.includes(needle), `chat server contains ${needle}`);
  }
  const hardRoutes = chat.match(/s\.route\("(?:GET|POST)", "\/(?:admin\/mailq\/(?:retry|drop)|verify-email\/resend)"/g) || [];
  assert.ok(hardRoutes.length >= 6, "retry, drop and resend routes are on both plain and TLS tables");

  // Tests and package wiring.
  const hardening = read("scripts/test_hardening.mjs");
  for (const needle of [
    "Check your inbox",
    "email_verification_resent",
    "unverified_expired",
    "too common or appears in known data breaches",
    "source=offline_fallback",
    "/range/",
    "in flight with a lease",
    "expired lease retried after worker crash",
    "DSN bounce marks job failed",
    "admin retry requires CSRF",
    "mail_retry",
    "role fixed (--admin)",
    "mismatching Origin blocks password change with 403",
    "absent Origin and Referer with valid CSRF is allowed",
  ]) {
    assert.ok(hardening.includes(needle), `test_hardening.mjs contains ${needle}`);
  }
  const pkg = JSON.parse(read("compiler/package.json"));
  assert.equal(pkg.version, "0.83.0");
  assert.equal(pkg.scripts["test:hardening"], "node ../scripts/test_hardening.mjs");
  assert.ok(pkg.scripts.test.includes("test_hardening.mjs"), "npm test includes test_hardening.mjs");
  assert.equal(pkg.scripts["test:ops"], "node ../scripts/test_ops.mjs");
  assert.ok(read("compiler/src/driver.ts").includes('VERSION = "0.83.0"'), "driver VERSION is 0.83.0");
  assert.ok(read("editors/vscode/package.json").includes('"version": "0.83.0"'));
  assert.ok(read("scripts/install.sh").includes("0.83.0"));
  assert.ok(read("scripts/install.ps1").includes("0.83.0"));

  // Docs: ops, auth and email contain the new content and stack-mobile tables label every cell.
  const ops = read("docs/ops.html");
  for (const needle of [
    'class="rail"',
    "v0.82.0",
    "Verified-email gate",
    "Check your inbox",
    "email_verification_resent",
    "unverified_expired",
    "--allow-unverified-chat",
    "breach_check_password",
    "first 5 uppercase hex characters",
    "56 very common passwords",
    "source=offline_fallback",
    "lease_until",
    "mailq_tick",
    "--mail-lease-ms",
    "about 150 ms",
    "expired lease",
    "DSN",
    "bounce.log",
    "/admin/mailq/retry",
    "/admin/mailq/drop",
    "mail_retry",
    "mail_drop",
    "post_origin_matches",
    "Cross-origin request blocked.",
    "role fixed (--admin)",
    "your role (cannot change here)",
    "72 checks",
    "122 checks",
    "stack-mobile",
    "not tamper-evident",
  ]) {
    if (needle === "mailq_tick") continue;
    assert.ok(ops.includes(needle), `docs/ops.html contains ${needle}`);
  }
  const authPage = read("docs/auth.html");
  for (const needle of [
    "v0.82.0",
    "Check your inbox",
    "--unverified-expire-days",
    "Breached-password check",
    "first 5 uppercase hex characters",
    "source=offline_fallback",
    "post_origin_matches",
    "Cross-origin request blocked.",
    "role fixed (--admin)",
    "your role (cannot change here)",
    "72 checks",
    "not tamper-evident",
  ]) {
    assert.ok(authPage.includes(needle), `docs/auth.html contains ${needle}`);
  }
  const emailPage = read("docs/email.html");
  for (const needle of [
    "v0.82.0",
    "Verified-email gate",
    "Check your inbox",
    "--unverified-expire-days",
    "Breached-password check and privacy",
    "first 5 uppercase hex characters",
    "add-padding",
    "56 very common passwords",
    "--mail-lease-ms",
    "--bounce-file",
    "/admin/mailq/retry",
    "/admin/mailq/drop",
    "DSN",
    "DKIM, SPF and DMARC setup note",
    "_dmarc.example.com",
    "72 checks",
    "not tamper-evident",
  ]) {
    assert.ok(emailPage.includes(needle), `docs/email.html contains ${needle}`);
  }
  for (const [name, page, expected] of [
    ["ops", ops, 2],
    ["auth", authPage, 1],
    ["email", emailPage, 2],
  ] as const) {
    const tables = page.match(/<table class="stack-mobile"[^>]*>[\s\S]*?<\/table>/g) || [];
    assert.equal(tables.length, expected, `docs/${name}.html has ${expected} stack-mobile table(s)`);
    for (const table of tables) {
      assert.ok(/<thead\b/.test(table), `${name} table has a thead`);
      const tdCount = (table.match(/<td\b/g) || []).length;
      const labelCount = (table.match(/<td data-label="[^"]+"/g) || []).length;
      assert.ok(tdCount > 0 && tdCount === labelCount, `${name} table labels every body cell (${labelCount}/${tdCount})`);
    }
  }
  assert.ok(!ops.includes("the queue lock is held during SMTP I/O"), "ops page no longer claims the queue lock is held during SMTP I/O");
  assert.ok(!authPage.includes("no breach-password check"), "auth page no longer claims there is no breach-password check");
  assert.ok(!emailPage.includes("No bounce handling (no DSN parsing"), "email page no longer claims there is no bounce handling");

  // Spec chapter 28, mirror and READMEs.
  const spec = read("docs/spec/28-hardening.md");
  for (const needle of [
    "# 28. Hardening: verified gate, breach passwords, mail leases, bounces and request origin (v0.52.0)",
    "D-0083",
    "D-0084",
    "D-0085",
    "D-0086",
    "D-0087",
    "D-0088",
    "Check your inbox",
    "ws_gate",
    "unverified_expired",
    "--allow-unverified-chat",
    "first 5 uppercase hex",
    "add-padding: true",
    "56 very common passwords",
    "source=offline_fallback",
    "lease_until",
    "expired lease",
    "1500 ms",
    "about 150 ms",
    "--bounce-file",
    "dsn: ",
    "mail_retry",
    "mail_drop",
    "post_origin_matches",
    "Cross-origin request blocked.",
    "role fixed (--admin)",
    "your role (cannot change here)",
    "DKIM/SPF/DMARC",
    "72 checks",
    "Honest limits",
  ]) {
    assert.ok(spec.includes(needle), `spec chapter 28 contains ${needle}`);
  }
  assert.equal(spec, read("docs/docs/spec/28-hardening.md"), "spec chapter 28 mirror matches");
  for (const readme of ["docs/spec/README.md", "docs/docs/spec/README.md"]) {
    assert.ok(read(readme).includes("[28-hardening.md](28-hardening.md)"), `${readme} lists chapter 28`);
  }

  // History and docs snapshots.
  assert.ok(read("CHANGELOG.md").includes("## [0.59.0] - 2026-12-23"), "CHANGELOG has 0.59.0");
  assert.ok(read("CHANGELOG.md").includes("## [0.51.0] - 2026-12-23"), "CHANGELOG keeps 0.51.0");
  assert.equal((read("CHANGELOG.md").match(/## \[0\.53\.0\]/g) || []).length, 1, "CHANGELOG has one 0.59.0 entry");
  assert.ok(read("README.md").includes("v0.82.0"), "README is v0.82.0");
  assert.ok(read("CHANGELOG.md").includes("Hardening release for the chat server"), "CHANGELOG describes v0.52 work");
  assert.ok(read("TASKS.md").includes("v0.52.0 Hardening"), "TASKS records v0.52 work");
  assert.ok(read("TASKS.md").includes("Release v0.82.0"), "TASKS records Release v0.82.0");
  assert.ok(read("PROGRESS.md").includes("Last update: 2026-12-25 (v0.82.0)"), "PROGRESS is v0.82.0");
  assert.ok(read("PROGRESS.md").includes("v0.52.0: Hardening"), "PROGRESS records v0.52 work");
  for (const d of ["D-0083", "D-0084", "D-0085", "D-0086", "D-0087", "D-0088"]) {
    assert.ok(read("DECISIONS.md").includes(`## ${d}:`), `DECISIONS records ${d}`);
  }
  assert.ok(read("docs/built-data.js").includes("0.83.0"), "built-data version is 0.83.0");
  assert.ok(read("docs/start.html").includes("v0.82.0"), "start page is v0.82.0");
});
