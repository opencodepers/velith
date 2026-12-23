import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const read = (p: string) => readFileSync(new URL(`../../${p}`, import.meta.url), "utf8");

test("v0.50 std/smtp, email verification/reset/change email, encrypted TOTP secrets and release wiring", () => {
  for (const rel of [
    "stdlib/smtp.vel",
    "stdlib/tls_client.vel",
    "scripts/test_smtp.mjs",
    "scripts/test_email.mjs",
    "examples/chat-server/email-transcript.txt",
    "docs/email.html",
    "docs/spec/26-email-accounts-smtp.md",
    "docs/docs/spec/26-email-accounts-smtp.md",
    "compiler/tests/v050.test.ts",
  ]) {
    assert.ok(existsSync(fileURLToPath(new URL(`../../${rel}`, import.meta.url))), `${rel} exists`);
  }

  // std/smtp API, TLS modes, typed errors, message builder and file transport.
  const smtp = read("stdlib/smtp.vel");
  for (const needle of [
    "struct SmtpError",
    "struct SmtpConfig",
    "struct SmtpMessage",
    "struct SmtpResult",
    "fn smtp_error_text",
    "fn smtp_config_default",
    "fn smtp_build_message",
    "fn smtp_send",
    "starttls",
    "implicit",
    "allow_insecure",
    "file_path",
    "transient",
    "AUTH PLAIN",
    "MIME-Version",
    "Message-ID",
    "From:",
    "Content-Type: text/plain; charset=utf-8",
    "velith smtp file message",
    "E0401",
  ]) {
    assert.ok(smtp.includes(needle), `stdlib/smtp.vel contains ${needle}`);
  }
  const tlsClient = read("stdlib/tls_client.vel");
  assert.ok(tlsClient.includes("fn tls_client_upgrade("), "tls_client exposes tls_client_upgrade for STARTTLS");
  const io = read("compiler/src/io.ts");
  const cRuntime = read("compiler/src/c_runtime.ts");
  const codegen = read("compiler/src/codegen_c.ts");
  const modules = read("compiler/src/modules.ts");
  assert.ok(io.includes("chmod_file") && cRuntime.includes("vel_io_try_chmod_file"), "chmod_file builtin is wired in io.ts and the C runtime");
  assert.ok(codegen.includes("chmod_file"), "codegen wires chmod_file");
  assert.ok(modules.includes('"smtp"'), "modules.ts registers std/smtp");

  // Chat server email flows, token hashing, masking and TOTP encryption.
  const chat = read("examples/chat-server/main.vel");
  for (const needle of [
    "/verify-email",
    "/forgot",
    "/reset",
    "/account/email",
    "/account/email/resend",
    "struct EmailToken",
    "email_tokens",
    "token_digest",
    "token_issue",
    "token_find",
    "token_consume",
    "mask_email",
    "send_mail",
    "smtp::smtp_send",
    "mail-transport",
    "--smtp-allow-insecure",
    "--smtp-security",
    "--base-url",
    "--totp-key",
    "VELITH_SMTP_PASSWORD",
    "VELITH_TOTP_KEY",
    "migrate_totp_secrets",
    "totp_key_hex",
    "enc:v1:",
    "encrypt_totp_secret",
    "decrypt_totp_secret",
    "io::chmod_file",
    "Verify your email",
    "chat: email verified user=",
    "chat: verification email sent to ",
    "chat: password reset requested for unknown username",
    "chat: password reset completed user=",
    "chat: email change verification sent to ",
    "chat: mail queue permanently failed to ",
    "chat: migrated ",
    "forgot-ip:",
    "forgot-user:",
    "resend-ip:",
    "resend-user:",
    "email-change-ip:",
    'json::set(json::object, "version", json::integer(5))',
  ]) {
    assert.ok(chat.includes(needle), `chat server contains ${needle}`);
  }
  for (const flag of ["--mail-transport", "--mail-file", "--smtp-host", "--smtp-port", "--smtp-user", "--smtp-password", "--smtp-from", "--smtp-server-name", "--smtp-trust", "--smtp-timeout-ms"]) {
    assert.ok(chat.includes(flag), `chat server help/config contains ${flag}`);
  }
  // New templates use the shared stylesheet and no inline script/style.
  const emailTemplatesStart = chat.indexOf("fn email_shell(");
  const emailTemplatesEnd = chat.indexOf("// ---- HTTP handlers ----");
  assert.ok(emailTemplatesStart > 0 && emailTemplatesEnd > emailTemplatesStart, "email templates exist");
  const emailTemplates = chat.slice(emailTemplatesStart, emailTemplatesEnd);
  assert.ok(emailTemplates.includes("/app.css") && emailTemplates.includes("@@CSRF@@"), "email templates use /app.css and CSRF placeholders");
  assert.ok(emailTemplates.includes("Mail scanners"), "verify confirm page explains scanner safety");
  assert.ok(!emailTemplates.includes("<script") && !emailTemplates.includes(' style="'), "email templates have no inline script or style attribute");

  // Docs page, protected table and check_site coverage.
  const emailPage = read("docs/email.html");
  for (const needle of [
    'class="rail"',
    "style.css",
    "std/smtp",
    "Implicit TLS",
    "STARTTLS",
    "allow_insecure",
    "file transport",
    "--mail-transport",
    "--smtp-host",
    "--totp-key",
    "a***@example.com",
    "AES-256-GCM",
    "mode 600",
    "migrated",
    "Back up",
    "losing the TOTP key locks out 2FA",
    "no bounce handling",
    "DKIM or SPF advice beyond",
    "not tamper-evident",
    "tokens.json",
    "mailq.json",
    "stack-mobile",
    'data-label="Area"',
    'data-label="Protected now (v0.51.0)"',
    'data-label="Still not"',
    "57 checks",
    "83 checks",
    "74 checks",
    "spec chapter 26",
    "v0.51.0",
  ]) {
    assert.ok(emailPage.includes(needle), `docs/email.html contains ${needle}`);
  }
  const emailTables = emailPage.match(/<table class="stack-mobile">[\s\S]*?<\/table>/g) || [];
  assert.equal(emailTables.length, 2, "docs/email.html has two stack-mobile tables");
  for (const table of emailTables) {
    assert.ok(/<thead\b/.test(table), "email table has a thead");
    const tdCount = (table.match(/<td\b/g) || []).length;
    const labelCount = (table.match(/<td data-label="[^"]+"/g) || []).length;
    assert.ok(tdCount > 0 && tdCount === labelCount, `email table labels every body cell (${labelCount}/${tdCount})`);
  }
  const authPage = read("docs/auth.html");
  for (const needle of [
    'data-label="Protected now (v0.51.0)"',
    "no bounce handling",
    "no DKIM/SPF advice beyond a note",
    "not tamper-evident",
    "single-process",
    "losing the TOTP key locks out 2FA",
    "email verification",
    "encrypted at rest",
    "spec chapter 26",
    "email.html",
    "v0.51.0",
  ]) {
    assert.ok(authPage.includes(needle), `docs/auth.html contains ${needle}`);
  }
  const authTable = authPage.slice(authPage.indexOf('<table class="stack-mobile">'), authPage.indexOf("</table>", authPage.indexOf('<table class="stack-mobile">')));
  const authTd = (authTable.match(/<td\b/g) || []).length;
  const authLabels = (authTable.match(/<td data-label="[^"]+"/g) || []).length;
  assert.ok(authTd === 21 && authLabels === 21, `auth stack-mobile table labels every body cell (${authLabels}/${authTd})`);
  const site = read("scripts/check_site.mjs");
  for (const needle of ["table cell could be squeezed", "stack-mobile table has", "data-label", "min-width"]) {
    assert.ok(site.includes(needle), `check_site.mjs contains ${needle}`);
  }

  // Spec chapter 26, mirror and READMEs.
  const spec = read("docs/spec/26-email-accounts-smtp.md");
  for (const needle of [
    "# 26. Email accounts, std/smtp and encrypted TOTP secrets (v0.50.0)",
    "D-0076",
    "D-0077",
    "D-0078",
    "tls_client_upgrade",
    "SmtpError",
    "AUTH PLAIN",
    "dot-stuffed",
    "E0401",
    "file transport",
    "24-hour",
    "60 minutes",
    "single use",
    "CSRF token",
    "a***@example.com",
    "AES-256-GCM",
    "enc:v1:",
    "mode 600",
    "losing the key",
    "No bounce handling",
    "No DKIM or SPF advice beyond a note",
    "Queue and shared token store (updated in v0.51.0)",
    "see chapter 27",
    "57",
    "83",
    "74",
  ]) {
    assert.ok(spec.includes(needle), `spec chapter 26 contains ${needle}`);
  }
  assert.equal(spec, read("docs/docs/spec/26-email-accounts-smtp.md"), "spec chapter 26 mirror matches");
  for (const readme of ["docs/spec/README.md", "docs/docs/spec/README.md"]) {
    assert.ok(read(readme).includes("[26-email-accounts-smtp.md](26-email-accounts-smtp.md)"), `${readme} lists chapter 26`);
  }

  // Tests and release wiring.
  const pkg = JSON.parse(read("compiler/package.json"));
  assert.equal(pkg.version, "0.51.0");
  assert.equal(pkg.scripts["test:smtp"], "node ../scripts/test_smtp.mjs");
  assert.equal(pkg.scripts["test:email"], "node ../scripts/test_email.mjs");
  for (const s of ["test_smtp.mjs", "test_email.mjs", "test_2fa.mjs"]) {
    assert.ok(pkg.scripts.test.includes(s), `npm test includes ${s}`);
  }
  assert.ok(read("compiler/src/driver.ts").includes('VERSION = "0.51.0"'), "driver VERSION is 0.51.0");
  assert.ok(read("editors/vscode/package.json").includes('"version": "0.51.0"'));
  assert.ok(read("scripts/install.sh").includes("0.51.0"));
  assert.ok(read("scripts/install.ps1").includes("0.51.0"));
  for (const script of ["scripts/test_smtp.mjs", "scripts/test_email.mjs"]) {
    const text = read(script);
    for (const needle of ["signup", "verify", "reset"]) {
      if (script.includes("smtp")) continue;
      assert.ok(text.includes(needle), `${script} contains ${needle}`);
    }
  }
  const smtpTest = read("scripts/test_smtp.mjs");
  for (const needle of ["STARTTLS", "implicit", "AUTH", "dot", "header", "transient", "permanent", "E0401", "file"]) {
    assert.ok(smtpTest.toLowerCase().includes(needle.toLowerCase()), `test_smtp.mjs contains ${needle}`);
  }

  // History and docs snapshots.
  assert.ok(read("CHANGELOG.md").includes("## [0.50.0] - 2026-12-22"), "CHANGELOG has 0.51.0");
  assert.ok(read("CHANGELOG.md").includes("## [0.49.0] - 2026-12-22"), "CHANGELOG keeps 0.49.0");
  assert.ok(read("README.md").includes("v0.51.0"), "README is v0.51.0");
  assert.ok(read("TASKS.md").includes("v0.50.0 Email accounts, std/smtp and encrypted TOTP secrets"), "TASKS records v0.50 work");
  assert.ok(read("TASKS.md").includes("Release v0.51.0"), "TASKS records Release v0.51.0");
  assert.ok(read("PROGRESS.md").includes("Last update: 2026-12-23 (v0.51.0)"), "PROGRESS is v0.51.0");
  assert.ok(read("PROGRESS.md").includes("v0.50.0: Email accounts, std/smtp and encrypted TOTP secrets"), "PROGRESS records v0.50 work");
  for (const d of ["D-0076", "D-0077", "D-0078"]) {
    assert.ok(read("DECISIONS.md").includes(`## ${d}:`), `DECISIONS records ${d}`);
  }
  assert.ok(read("docs/built-data.js").includes("0.51.0"), "built-data version is 0.51.0");
  assert.ok(read("docs/start.html").includes("v0.51.0"), "start page is v0.51.0");
});
