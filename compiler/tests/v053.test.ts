import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const read = (p: string) => readFileSync(new URL(`../../${p}`, import.meta.url), "utf8");

test("v0.53 passkeys, audit hash chain, email warning and release wiring", () => {
  for (const rel of [
    "stdlib/cbor.vel",
    "stdlib/webauthn.vel",
    "scripts/test_passkeys.mjs",
    "compiler/src/audit_verify.ts",
    "docs/spec/29-passkeys-audit-chain.md",
    "docs/docs/spec/29-passkeys-audit-chain.md",
    "compiler/tests/v053.test.ts",
  ]) {
    assert.ok(existsSync(fileURLToPath(new URL(`../../${rel}`, import.meta.url))), `${rel} exists`);
  }

  // CBOR decoder: bounds and strictness.
  const cbor = read("stdlib/cbor.vel");
  for (const needle of [
    "fn cbor_decode",
    "fn cbor_item",
    "fn cbor_arg",
    "fn cbor_utf8_decode",
    "65536",
    "nesting deeper than 8",
    "more than 1024 items",
    "more than 256 entries",
    "indefinite or reserved length is not supported",
    "tags are not supported",
    "64-bit ",
    "trailing bytes",
    "non-minimal ",
  ]) {
    assert.ok(cbor.includes(needle), `stdlib/cbor.vel contains ${needle}`);
  }

  // WebAuthn verifier: typed errors, ES256 only, flags, counter rule.
  const webauthn = read("stdlib/webauthn.vel");
  for (const needle of [
    "struct WebAuthnError",
    "kind: String",
    "fn verify_registration",
    "fn verify_assertion",
    "fn webauthn_b64url_encode",
    "fn webauthn_b64url_decode",
    "webauthn.create",
    "webauthn.get",
    "unsupported_algorithm",
    "\"none\"",
    "bad_origin",
    "bad_rp_id",
    "bad_flags",
    "bad_signature",
    "bad_cbor",
    "counter_regression",
    "AT is not set",
    "AT)",
    "new_count == 0 && stored_sign_count == 0",
    "new_count <= stored_sign_count",
    "Vendor",
  ].filter((n) => n !== "Vendor")) {
    assert.ok(webauthn.includes(needle), `stdlib/webauthn.vel contains ${needle}`);
  }
  assert.ok(webauthn.includes("ecdsa_p256_verify_digest"), "assertions use std/sig ECDSA P-256 verify");
  assert.ok(webauthn.includes("cbor_decode"), "attestation and COSE keys use std/cbor");

  // Chat server: store, routes, handlers, templates, JS, audit chain, email warning.
  const chat = read("examples/chat-server/main.vel");
  for (const needle of [
    "import std::webauthn as webauthn",
    "struct Passkey",
    "passkeys_path: List<String>",
    "/passkeys.json",
    "fn passkeys_load_unlocked",
    "fn passkeys_save_unlocked",
    "fn session_recent",
    "fn account_passkeys_get",
    "fn account_passkey_options_post",
    "fn account_passkey_register_finish_post",
    "fn account_passkey_delete_post",
    "fn login_passkey_get",
    "fn login_passkey_options_post",
    "fn login_passkey_finish_post",
    "webauthn_register",
    "webauthn_login",
    "webauthn::verify_registration",
    "webauthn::verify_assertion",
    "passkey_registered",
    "passkey_deleted",
    "passkey_login_success",
    "passkey_login_failed",
    "passkey_register_failed",
    "This was your last passkey",
    "fn account_passkeys_template",
    "fn login_passkey_template",
    "fn passkey_js",
    "navigator.credentials.create",
    "navigator.credentials.get",
    "does not support passkeys",
    "Use a passkey instead",
    "data-passkey-login",
    "/account/passkeys/register-options",
    "/account/passkeys/register-finish",
    "/account/passkeys/delete",
    "/login/passkey/options",
    "/login/passkey/finish",
    "/passkey.js",
    "fn audit_last_hash_from_text",
    "audit_zero_hash",
    "json::set(canonical, \"prev\"",
    "c::sha256_hex(json::serialize(canonical))",
    "json::set(canonical, \"hash\"",
    "not tamper-evident against truncation of the tail",
    "Your Velith email was asked to be changed",
    "reset your password now",
  ]) {
    assert.ok(chat.includes(needle), `chat server contains ${needle}`);
  }
  const routes = [
    's.route("GET", "/account/passkeys"',
    's.route("POST", "/account/passkeys/register-options"',
    's.route("POST", "/account/passkeys/register-finish"',
    's.route("POST", "/account/passkeys/delete"',
    's.route("GET", "/login/passkey"',
    's.route("POST", "/login/passkey/options"',
    's.route("POST", "/login/passkey/finish"',
    's.route("GET", "/passkey.js"',
  ];
  for (const route of routes) {
    const count = chat.split(route).length - 1;
    assert.ok(count >= 2, `${route} is registered on both plain and TLS tables (found ${count})`);
  }
  // Account routes use require_csrf and recent-session + verified checks.
  for (const fn of ["account_passkey_options_post", "account_passkey_register_finish_post", "account_passkey_delete_post"]) {
    const start = chat.indexOf(`fn ${fn}(`);
    assert.ok(start >= 0, `${fn} exists`);
    const next = chat.indexOf("\nfn ", start + 5);
    const body = chat.slice(start, next > 0 ? next : undefined);
    assert.ok(body.includes("require_csrf"), `${fn} requires CSRF`);
    assert.ok(body.includes("session_recent(state, token, 900000)"), `${fn} requires a recent session`);
    assert.ok(body.includes("account_is_verified"), `${fn} requires a verified email`);
  }
  // No private key material in stored passkey fields.
  const passkeyStruct = chat.slice(chat.indexOf("struct Passkey {"), chat.indexOf("struct MailJob {"));
  assert.ok(!/private/i.test(passkeyStruct), "Passkey struct has no private key field");
  assert.ok(passkeyStruct.includes("cred_id") && passkeyStruct.includes("public_key") && passkeyStruct.includes("sign_count") && passkeyStruct.includes("label") && passkeyStruct.includes("created_at") && passkeyStruct.includes("last_used_at"), "Passkey struct stores the public fields");
  // Email warning has no token or link.
  const warnStart = chat.indexOf("let warning_body =");
  const warnEnd = chat.indexOf("let warned =", warnStart);
  assert.ok(warnStart >= 0 && warnEnd > warnStart, "email warning body exists");
  const emailWarn = chat.slice(warnStart, warnEnd);
  assert.ok(!/verify-email\?token|reset\?token|\/reset\?|\/verify-email\?/.test(emailWarn), "warning mail body has no token link");

  // CLI audit-verify.
  const cli = read("compiler/src/cli.ts");
  for (const needle of ["audit-verify", "--data", "runAuditVerifyCommand", "verifyAuditLog"]) {
    assert.ok(cli.includes(needle), `cli.ts contains ${needle}`);
  }
  const verify = read("compiler/src/audit_verify.ts");
  for (const needle of [
    "audit.jsonl.1",
    "audit.jsonl",
    "ZERO_HASH",
    "sha256",
    "broken link",
    "tampered entry",
    "prev",
    "\"ts\", \"event\", \"actor\", \"target\", \"detail\", \"prev\"",
  ]) {
    assert.ok(verify.includes(needle), `audit_verify.ts contains ${needle}`);
  }

  // Package, version and tests wiring.
  const pkg = JSON.parse(read("compiler/package.json"));
  assert.equal(pkg.version, "0.82.0");
  assert.equal(pkg.scripts["test:passkeys"], "node ../scripts/test_passkeys.mjs");
  assert.ok(pkg.scripts.test.includes("test_passkeys.mjs"), "npm test includes test_passkeys.mjs");
  assert.ok(read("compiler/src/driver.ts").includes('VERSION = "0.82.0"'), "driver VERSION is 0.82.0");
  assert.ok(read("editors/vscode/package.json").includes('"version": "0.82.0"'));
  assert.ok(read("scripts/install.sh").includes("0.82.0"));
  assert.ok(read("scripts/install.ps1").includes("0.82.0"));
  const testScript = read("scripts/test_passkeys.mjs");
  for (const needle of [
    "class SoftwareAuthenticator",
    "cborProbe",
    "wrong challenge",
    "unissued challenge is rejected",
    "replayed assertion challenge is rejected",
    "assertion from wrong origin is rejected",
    "assertion for wrong RP ID is rejected",
    "assertion with bad signature is rejected",
    "assertion without UP is rejected",
    "assertion without UV is rejected",
    "assertion with AT set is rejected",
    "counter regression is rejected",
    "unknown credential is rejected",
    "tampered CBOR is refused",
    "COSE alg -8 is refused",
    "zero counter assertion accepted",
    "passkey completes the 2FA step",
    "This was your last passkey",
    "warning mail is sent to the old address",
    "warning mail contains no tokens",
    "audit-verify accepts the intact hash chain",
    "audit-verify reports tampered entry",
    "audit-verify reports the first broken link",
    "audit-verify walks .1 then current across rotation",
  ]) {
    assert.ok(testScript.includes(needle), `test_passkeys.mjs contains ${needle}`);
  }

  // Docs: auth passkey + audit section, ops chain note, honest labels, table labels.
  const authPage = read("docs/auth.html");
  for (const needle of [
    "v0.82.0",
    'id="passkeys"',
    "Passkeys (WebAuthn)",
    "std::webauthn",
    "stdlib/cbor.vel",
    "passkeys.json",
    "webauthn_register",
    "webauthn_login",
    "usernameless",
    "Use a passkey instead",
    "/passkey.js",
    "velith audit-verify",
    "truncation of the tail",
    "requested new address",
    "157 checks",
    "data-label=\"Area\"><strong>Passkeys (WebAuthn)</strong>",
    "not tamper-evident",
  ]) {
    assert.ok(authPage.includes(needle), `docs/auth.html contains ${needle}`);
  }
  const ops = read("docs/ops.html");
  for (const needle of [
    "v0.82.0",
    "hash-chained",
    "prev",
    "velith audit-verify",
    "audit.jsonl.1",
    "truncation of the tail",
    "passkeys.json",
    "test:passkeys",
    "157 checks",
    "not tamper-evident",
    "requested new address",
  ]) {
    assert.ok(ops.includes(needle), `docs/ops.html contains ${needle}`);
  }
  for (const [file, html] of [["auth.html", authPage], ["ops.html", ops], ["email.html", read("docs/email.html")]]) {
    const tables = html.match(/<table class="stack-mobile"[^>]*>[\s\S]*?<\/table>/g) || [];
    assert.ok(tables.length >= 1, `${file} has stack-mobile tables`);
    for (const table of tables) {
      const tds = table.match(/<td\b[^>]*>/g) || [];
      for (const td of tds) {
        assert.ok(/data-label="[^"]+"/.test(td), `${file} table cell has data-label: ${td.slice(0, 80)}`);
      }
    }
  }

  // Spec, mirror, README rows, DECISIONS, CHANGELOG, progress and tasks.
  const spec = read("docs/spec/29-passkeys-audit-chain.md");
  assert.ok(spec === read("docs/docs/spec/29-passkeys-audit-chain.md"), "spec chapter 29 mirror is identical");
  for (const needle of [
    "# 29. Passkeys, audit hash chain and email-change warning (v0.53.0)",
    "D-0089",
    "D-0090",
    "D-0091",
    "D-0092",
    "D-0093",
    "webauthn_register",
    "passkeys.json",
    "unsupported_algorithm",
    "counter_regression",
    "velith audit-verify",
    "truncation of the tail",
    "Your Velith email was asked to be changed",
    "157 checks",
  ]) {
    assert.ok(spec.includes(needle), `spec chapter 29 contains ${needle}`);
  }
  for (const p of ["docs/spec/README.md", "docs/docs/spec/README.md"]) {
    const readme = read(p);
    assert.ok(readme.includes("[29-passkeys-audit-chain.md](29-passkeys-audit-chain.md)"), `${p} lists chapter 29`);
    assert.ok(readme.includes("D-0089..D-0093"), `${p} mentions decisions`);
  }
  const decisions = read("DECISIONS.md");
  for (const d of ["## D-0089", "## D-0090", "## D-0091", "## D-0092", "## D-0093"]) {
    assert.ok(decisions.includes(d), `DECISIONS.md has ${d}`);
  }
  const changelog = read("CHANGELOG.md");
  assert.ok(changelog.includes("## [0.53.0] - 2026-12-23"), "CHANGELOG has 0.53.0");
  assert.ok(changelog.includes("## [0.52.0] - 2026-12-23"), "CHANGELOG keeps 0.52.0");
  const readme = read("README.md");
  assert.ok(readme.includes("v0.82.0"), "README is v0.82.0");
  assert.ok(read("CHANGELOG.md").includes("Passkeys (WebAuthn)") && read("CHANGELOG.md").includes("audit-verify"), "CHANGELOG lists v0.53.0 work");
  assert.ok(read("TASKS.md").includes("Release v0.82.0"), "TASKS records Release v0.82.0");
  assert.ok(read("PROGRESS.md").includes("Last update: 2026-12-25 (v0.82.0)"), "PROGRESS is v0.82.0");
  assert.ok(read("docs/built-data.js").includes("0.82.0"), "built-data version is 0.82.0");
  assert.ok(read("docs/start.html").includes("v0.82.0"), "start page is v0.82.0");
});
