import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const read = (p: string) => readFileSync(new URL(`../../${p}`, import.meta.url), "utf8");

test("v0.49 Argon2id, TOTP two-factor auth, QR, readable docs tables and release wiring", () => {
  for (const rel of [
    "stdlib/argon2.vel",
    "stdlib/totp.vel",
    "stdlib/qr.vel",
    "stdlib/crypto.vel",
    "stdlib/auth.vel",
    "scripts/test_argon2.mjs",
    "scripts/test_totp.mjs",
    "scripts/test_2fa.mjs",
    "docs/spec/25-argon2-2fa.md",
    "docs/docs/spec/25-argon2-2fa.md",
    "compiler/tests/v049.test.ts",
  ]) {
    assert.ok(existsSync(fileURLToPath(new URL(`../../${rel}`, import.meta.url))), `${rel} exists`);
  }

  // Argon2id implementation and std/auth default.
  const runtime = read("compiler/src/c_runtime.ts");
  for (const needle of ["vel_crypto_argon2_native", "blake2b", "argon2"]) {
    assert.ok(runtime.toLowerCase().includes(needle.toLowerCase()), `c_runtime.ts contains ${needle}`);
  }
  const crypto = read("compiler/src/crypto.ts");
  assert.ok(crypto.includes("argon2_native"), "crypto.ts exposes argon2_native");
  const codegen = read("compiler/src/codegen_c.ts");
  assert.ok(codegen.includes("__crypto__argon2_native"), "codegen wires argon2_native");
  assert.ok(read("compiler/src/modules.ts").includes('"argon2", "totp", "qr"') || read("compiler/src/modules.ts").includes("argon2"), "modules.ts knows argon2");
  const argon = read("stdlib/argon2.vel");
  for (const needle of [
    "default_memory_kib",
    "default_iterations",
    "default_parallelism",
    "$argon2id$v=19$m=",
    "parse_phc",
    "verify_password",
    "hash_password_params",
    "argon2id",
    "argon2i",
    "argon2d",
    "constant_time_eq",
  ]) {
    assert.ok(argon.includes(needle), `stdlib/argon2.vel contains ${needle}`);
  }
  assert.ok(argon.includes("return 65536") && argon.includes("return 3") && argon.includes("return 1"), "Argon2id defaults are m=65536, t=3, p=1");
  const auth = read("stdlib/auth.vel");
  assert.ok(auth.includes('import std::argon2 as a2'), "std/auth imports argon2");
  assert.ok(auth.includes("a2::hash_password("), "std/auth hash_password uses argon2");
  assert.ok(auth.includes('starts_with(stored, "$argon2")'), "std/auth verify dispatches argon2 records");
  assert.ok(auth.includes("pending_user") && auth.includes("pending_expires"), "auth Session has pending 2FA fields");

  // SHA-1, TOTP and QR.
  const cryptoLib = read("stdlib/crypto.vel");
  for (const needle of ["fn sha1(", "fn sha1_hex(", "fn hmac_sha1(", "fn hmac_sha1_hex(", "fn sha256_hex("]) {
    assert.ok(cryptoLib.includes(needle), `stdlib/crypto.vel contains ${needle}`);
  }
  const totp = read("stdlib/totp.vel");
  for (const needle of [
    "base32_encode",
    "base32_decode",
    "hmac_sha1",
    "hmac_sha256",
    "fn totp_code(",
    "fn verify_code(",
    "otpauth_uri",
    "generate_recovery_codes",
    "hash_recovery_code",
    "find_recovery_hash",
    "last_step",
  ]) {
    assert.ok(totp.includes(needle), `stdlib/totp.vel contains ${needle}`);
  }
  const qr = read("stdlib/qr.vel");
  for (const needle of ["fn qr_matrix(", "fn qr_matrix_auto(", "fn qr_svg("]) {
    assert.ok(qr.includes(needle), `stdlib/qr.vel contains ${needle}`);
  }
  assert.ok(qr.includes("<svg") && qr.includes("fill=\\\"#ffffff\\\"") && qr.includes("shape-rendering"), "qr_svg renders standalone SVG");

  // Chat server 2FA routes, pending session, rate limit and logs.
  const chat = read("examples/chat-server/main.vel");
  for (const needle of [
    "/account/2fa",
    "/account/2fa/qr.svg",
    "/account/2fa/disable",
    "/login/2fa",
    "velith_2fa",
    "pending_user",
    "pending_expires",
    "store_create_pending",
    "pending_lookup",
    "totp_enabled",
    "totp_secret",
    "totp_pending",
    "totp_last_step",
    "recovery_hashes",
    "totp::verify_code",
    "totp::otpauth_uri",
    "qr::qr_svg",
    "totp::generate_recovery_codes(10)",
    "rate_login_failure",
    "rate_login_success",
    "retry-after",
    "chat: login 2fa ok user=",
    "chat: login 2fa failed user=",
    "chat: login 2fa locked user=",
    "chat: 2fa enabled user=",
    "chat: 2fa disabled user=",
    "chat: 2fa disable rejected user=",
    "chat: login password ok, 2fa required user=",
    "twofa_login_template",
    "twofa_enroll_template",
    "twofa_enabled_template",
    "twofa_recovery_template",
    "image/svg+xml",
    "account_with_disabled",
  ]) {
    assert.ok(chat.includes(needle), `chat server contains ${needle}`);
  }
  const twofaStart = chat.indexOf("fn twofa_login_template()");
  const twofaEnd = chat.indexOf("fn admin_template()");
  const twofaTemplates = chat.slice(twofaStart, twofaEnd);
  assert.ok(twofaStart > 0 && twofaEnd > twofaStart, "2FA templates exist");
  const twofaNoPasskeyScript = twofaTemplates.replace(/<script[^>]*passkey\.js[^>]*><\/script>/g, "");
  assert.ok(!twofaNoPasskeyScript.includes("<script"), "2FA templates have no inline script");
  assert.ok(!twofaTemplates.includes(' style="'), "2FA templates have no inline style attribute");
  assert.ok(twofaTemplates.includes("/app.css") && twofaTemplates.includes("@@CSRF@@"), "2FA templates use external CSS and CSRF placeholders");

  // Docs table fix and check_site rule.
  const css = read("docs/style.css");
  assert.ok(/\.table-wrap table\{[^}]*min-width:520px/.test(css), "regular tables keep a 520px readable minimum");
  assert.ok(/@media \(max-width:620px\)\{[\s\S]*?\.table-wrap table\.stack-mobile\{[^}]*min-width:0/.test(css), "stack-mobile table clears the minimum under 620px");
  assert.ok(css.includes("content:attr(data-label)"), "stack-mobile cells show data-label cards");
  const site = read("scripts/check_site.mjs");
  for (const needle of ["table cell could be squeezed", "stack-mobile table has", "data-label", "min-width", "stack-mobile layout is not inside the 620px media query"]) {
    assert.ok(site.includes(needle), `check_site.mjs contains ${needle}`);
  }
  const authPage = read("docs/auth.html");
  for (const needle of [
    "stack-mobile",
    'data-label="Area"',
    'data-label="Protected now (v0.56.0)"',
    'data-label="Still not"',
    "Argon2id v1.3",
    "m=65536 KiB (64 MiB), t=3, p=1",
    "PBKDF2-SHA256 records still verify and rehash",
    "DSN",
    "not tamper-evident",
    "losing the TOTP key locks out 2FA",
    "phone number story is still missing",
    "TOTP two-factor auth",
    "pure-Velith QR",
    "jsQR",
    "140–190 ms",
    "66,816 KiB",
    "spec chapter 25",
    "v0.56.0",
  ]) {
    assert.ok(authPage.includes(needle), `docs/auth.html contains ${needle}`);
  }
  const table = authPage.slice(authPage.indexOf('<table class="stack-mobile">'), authPage.indexOf("</table>", authPage.indexOf('<table class="stack-mobile">')));
  const tdCount = (table.match(/<td\b/g) || []).length;
  const labelCount = (table.match(/<td data-label="[^"]+"/g) || []).length;
  assert.ok(tdCount === 24 && labelCount === 24, `auth stack-mobile table labels every body cell (${labelCount}/${tdCount})`);

  // Spec chapter 25, mirror and READMEs.
  const spec = read("docs/spec/25-argon2-2fa.md");
  for (const needle of [
    "# 25. Argon2id passwords, TOTP two-factor auth and the docs table fix (v0.49.0)",
    "RFC 9106 section 5 vectors",
    "9e8789c8b42834220afc00085ac73acc308651216994abbfddd69b2592032efd",
    "66,816 KiB",
    "140–190 ms",
    "PBKDF2 record",
    "RFC 6238",
    "totp_last_step",
    "stdlib/qr.vel",
    "data-label",
    "No email verification",
    "No password reset yet",
    "Recovery codes are the only way back in",
    "phone number and email story is still missing",
  ]) {
    assert.ok(spec.includes(needle), `spec chapter 25 contains ${needle}`);
  }
  assert.equal(read("docs/spec/25-argon2-2fa.md"), read("docs/docs/spec/25-argon2-2fa.md"), "spec chapter 25 mirror matches");
  for (const readme of ["docs/spec/README.md", "docs/docs/spec/README.md"]) {
    assert.ok(read(readme).includes("[25-argon2-2fa.md](25-argon2-2fa.md)"), `${readme} lists chapter 25`);
  }

  // Tests and wiring.
  const pkg = JSON.parse(read("compiler/package.json"));
  assert.equal(pkg.version, "0.56.0");
  assert.equal(pkg.scripts["test:argon2"], "node ../scripts/test_argon2.mjs");
  assert.equal(pkg.scripts["test:totp"], "node ../scripts/test_totp.mjs");
  assert.equal(pkg.scripts["test:2fa"], "node ../scripts/test_2fa.mjs");
  for (const s of ["test_argon2.mjs", "test_totp.mjs", "test_2fa.mjs"]) {
    assert.ok(pkg.scripts.test.includes(s), `npm test includes ${s}`);
  }
  assert.ok(read("compiler/src/driver.ts").includes('VERSION = "0.56.0"'), "driver VERSION is 0.49.0");
  assert.ok(read("editors/vscode/package.json").includes('"version": "0.56.0"'));
  assert.ok(read("scripts/install.sh").includes("0.56.0"));
  assert.ok(read("scripts/install.ps1").includes("0.56.0"));
  for (const script of ["scripts/test_argon2.mjs", "scripts/test_totp.mjs", "scripts/test_2fa.mjs"]) {
    const text = read(script);
    for (const needle of ["RFC 9106", "RFC 6238", "replay", "QR_FIXTURE", "recovery"].filter((n) => (script.includes("argon2") ? n === "RFC 9106" : script.includes("totp") ? n === "RFC 6238" || n === "QR_FIXTURE" : n === "replay" || n === "recovery"))) {
      assert.ok(text.includes(needle), `${script} contains ${needle}`);
    }
  }

  // History.
  assert.ok(read("CHANGELOG.md").includes("## [0.49.0] - 2026-12-22"), "CHANGELOG has 0.49.0");
  assert.ok(read("CHANGELOG.md").includes("## [0.48.0] - 2026-12-22"), "CHANGELOG keeps 0.48.0");
  assert.ok(read("README.md").includes("v0.56.0"), "README is v0.56.0");
  assert.ok(read("TASKS.md").includes("v0.49.0 Argon2id and 2FA"), "TASKS records v0.49 work");
  assert.ok(read("TASKS.md").includes("Release v0.56.0"), "TASKS records Release v0.56.0");
  assert.ok(read("PROGRESS.md").includes("Last update: 2026-12-23 (v0.56.0)"), "PROGRESS is v0.56.0");
  assert.ok(read("PROGRESS.md").includes("v0.49.0: Argon2id, TOTP two-factor auth and readable docs tables"), "PROGRESS records v0.49 work");
  assert.ok(read("DECISIONS.md").includes("## D-0073:"), "DECISIONS records D-0073");
  assert.ok(read("DECISIONS.md").includes("## D-0074:"), "DECISIONS records D-0074");
  assert.ok(read("DECISIONS.md").includes("## D-0075:"), "DECISIONS records D-0075");
  assert.ok(read("docs/built-data.js").includes("0.56.0"), "built-data version is 0.49.0");
  assert.ok(read("docs/start.html").includes("v0.56.0"), "start page is v0.56.0");
});
