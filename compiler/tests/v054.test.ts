import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const read = (p: string) => readFileSync(new URL(`../../${p}`, import.meta.url), "utf8");

test("v0.54 DKIM signing, verifier, suppression and deliverability wiring", () => {
  for (const rel of [
    "stdlib/dkim.vel",
    "compiler/src/dkim_key.ts",
    "scripts/test_dkim.mjs",
    "docs/spec/30-dkim-suppression.md",
    "docs/docs/spec/30-dkim-suppression.md",
    "compiler/tests/v054.test.ts",
  ]) {
    assert.ok(existsSync(fileURLToPath(new URL(`../../${rel}`, import.meta.url))), `${rel} exists`);
  }

  const dkim = read("stdlib/dkim.vel");
  for (const needle of [
    "struct DkimVerifyResult",
    "fn dkim_sign_message",
    "fn dkim_verify_message",
    "fn dkim_canon_body_relaxed",
    "fn dkim_body_hash_relaxed",
    "fn dkim_key_from_pem",
    "ed25519-sha256",
    "relaxed/relaxed",
    'var names = ["from", "to", "subject", "date", "message-id"]',
    "content-type",
    "no_signature",
    "unsupported_algorithm",
    "bad_signature",
    "empty body hashes the empty",
    "dkim: key file must hold an Ed25519 or RSA PKCS#8 private key",
    "ed25519_sign",
    "ed25519_verify",
    "sig::parse_private_key_pem",
  ]) {
    assert.ok(dkim.includes(needle), `stdlib/dkim.vel contains ${needle}`);
  }

  const smtp = read("stdlib/smtp.vel");
  for (const needle of [
    "import std::dkim as dkim",
    "fn smtp_send_dkim",
    "dkim::dkim_sign_message",
  ]) {
    assert.ok(smtp.includes(needle), `stdlib/smtp.vel contains ${needle}`);
  }

  const keygen = read("compiler/src/dkim_key.ts");
  for (const needle of [
    "generateDkimKey",
    'generateKeyPairSync("ed25519"',
    "v=DKIM1; k=ed25519; p=",
    "302a300506032b6570032100",
    "0o600",
  ]) {
    assert.ok(keygen.includes(needle), `compiler/src/dkim_key.ts contains ${needle}`);
  }
  const cli = read("compiler/src/cli.ts");
  for (const needle of ["generateDkimKey", "dkim-key", "--domain", "--selector", "dkimDomain", "dkimSelector"]) {
    assert.ok(cli.includes(needle), `compiler/src/cli.ts contains ${needle}`);
  }
  assert.ok(read("compiler/src/modules.ts").includes('"dkim"'), "stdlib module list includes dkim");

  const chat = read("examples/chat-server/main.vel");
  for (const needle of [
    "struct SuppressionEntry",
    "suppression_path: List<String>",
    "dkim_key_path: List<String>",
    "dkim_domain: List<String>",
    "dkim_selector: List<String>",
    "suppression.json",
    "fn suppression_lock",
    "fn suppression_add",
    "fn suppression_clear",
    "fn mailq_deliver",
    "mail_suppressed_skip",
    "mail_suppressed_drop",
    "address_suppressed",
    "suppression_cleared",
    "dkim_sign_failed",
    "smtp::smtp_send_dkim",
    "DKIM key file is missing",
    "DKIM key file is unreadable",
    "fn admin_suppression_get",
    "fn admin_suppression_clear_post",
    "fn admin_suppression_page",
    "fn admin_suppression_clear_submit",
  ]) {
    assert.ok(chat.includes(needle), `chat server contains ${needle}`);
  }
  for (const route of [
    's.route("GET", "/admin/suppression"',
    's.route("POST", "/admin/suppression/clear"',
  ]) {
    const count = chat.split(route).length - 1;
    assert.ok(count >= 2, `${route} is registered on both plain and TLS tables (found ${count})`);
  }
  const clearStart = chat.indexOf("fn admin_suppression_clear_post(");
  const clearEnd = chat.indexOf("\nfn ", clearStart + 5);
  const clearBody = chat.slice(clearStart, clearEnd > 0 ? clearEnd : undefined);
  assert.ok(clearBody.includes("require_csrf"), "suppression clear requires CSRF");
  assert.ok(clearBody.includes("is_admin") || clearBody.includes("admin_only") || clearBody.includes("require_admin"), "suppression clear is admin-only");
  assert.ok(clearBody.includes("404"), "suppression clear returns 404 for an unknown id");
  assert.ok(clearBody.includes("suppression_clear("), "suppression clear calls the audited clear helper");

  const pkg = read("compiler/package.json");
  assert.ok(pkg.includes('"test:dkim"'), "package.json has test:dkim");
  assert.ok(pkg.includes("node ../scripts/test_dkim.mjs"), "npm test includes test_dkim");
  assert.ok(pkg.includes('"version": "0.82.0"'), "compiler package is 0.82.0");
  assert.ok(read("compiler/src/driver.ts").includes('VERSION = "0.82.0"'), "driver version is 0.82.0");

  const dkimTest = read("scripts/test_dkim.mjs");
  for (const needle of [
    "velith dkim-key",
    "one body byte",
    "one signed header byte",
    "changing the domain",
    "changing the selector",
    "changing the From header",
    "a different key fails",
    "unsigned message reports no signature",
    "no_signature",
    "451",
    "550",
    "DSN suppression records source dsn and code",
    "suppressed queued job dropped",
    "/admin/suppression/clear",
    "dkim_sign_failed",
  ]) {
    assert.ok(dkimTest.includes(needle), `scripts/test_dkim.mjs contains ${needle}`);
  }

  const emailPage = read("docs/email.html");
  for (const needle of [
    "v0.82.0",
    "Deliverability: DKIM, SPF and DMARC",
    "UNVERIFIED:",
    "no send against a real mail provider or a real domain has been done here",
    "DKIM-Signature: v=1; a=ed25519-sha256; c=relaxed/relaxed;",
    "h=from:to:subject:date:message-id",
    "v=DKIM1; k=ed25519; p=",
    "v=spf1 include:_spf.your-provider.example -all",
    "_dmarc.example.com",
    "v=DMARC1; p=none; rua=mailto:dmarc@example.com; adkim=s; aspf=s",
    "p=quarantine",
    "velith dkim-key --domain example.com --selector velith --out ./dkim",
    "--dkim-key",
    "--dkim-domain",
    "--dkim-selector",
    "VELITH_DKIM_KEY",
    "VELITH_DKIM_DOMAIN",
    "VELITH_DKIM_SELECTOR",
    "/admin/suppression",
    "suppression.json",
    "RSA DKIM is supported",
    "RSA key generation is external",
    "no BIMI",
    "no ARC",
    "no DMARC",
    "local to one data directory",
    "off-machine anchor copy",
    "143 checks",
    "92 checks",
    "Protected now (v0.82.0)",
  ]) {
    assert.ok(emailPage.includes(needle), `docs/email.html contains ${needle}`);
  }
  const emailTables = emailPage.match(/<table class="stack-mobile"[^>]*>[\s\S]*?<\/table>/g) || [];
  assert.equal(emailTables.length, 2, "docs/email.html still has two stack-mobile tables");
  for (const table of emailTables) {
    const tds = table.match(/<td\b[^>]*>/g) || [];
    for (const td of tds) {
      assert.ok(/data-label="[^"]+"/.test(td), `email table cell has data-label: ${td.slice(0, 80)}`);
    }
  }
  assert.ok(!emailPage.includes("No DKIM or SPF advice beyond this note"), "email page no longer claims Velith does not sign mail");

  const spec = read("docs/spec/30-dkim-suppression.md");
  assert.equal(spec, read("docs/docs/spec/30-dkim-suppression.md"), "spec chapter 30 mirror is identical");
  for (const needle of [
    "# 30. DKIM signing, verifier and suppression list (v0.54.0)",
    "D-0094",
    "D-0095",
    "D-0096",
    "D-0097",
    "D-0098",
    "ed25519-sha256",
    "relaxed/relaxed",
    "47DEQpj8HBSa+/TImW+5JCeuQeRkm5NMpJWZG3hSuFU=",
    "velith dkim-key",
    "dkim_sign_failed",
    "dkim_verify_message",
    "suppression.json",
    "/admin/suppression/clear",
    "UNVERIFIED",
    "RSA DKIM key generation is external",
    "no BIMI",
    "no ARC",
    "no DMARC",
    "local to one data",
    "no remote anchor",
    "143 checks",
  ]) {
    assert.ok(spec.includes(needle), `spec chapter 30 contains ${needle}`);
  }
  for (const p of ["docs/spec/README.md", "docs/docs/spec/README.md"]) {
    const readme = read(p);
    assert.ok(readme.includes("[30-dkim-suppression.md](30-dkim-suppression.md)"), `${p} lists chapter 30`);
    assert.ok(readme.includes("D-0094..D-0098"), `${p} mentions decisions D-0094..D-0098`);
  }
  const decisions = read("DECISIONS.md");
  for (const d of ["## D-0094", "## D-0095", "## D-0096", "## D-0097", "## D-0098"]) {
    assert.ok(decisions.includes(d), `DECISIONS.md has ${d}`);
  }
  const changelog = read("CHANGELOG.md");
  assert.ok(changelog.includes("## [0.54.0] - 2026-12-23"), "CHANGELOG has 0.54.0");
  assert.ok(changelog.includes("## [0.53.0] - 2026-12-23"), "CHANGELOG keeps 0.53.0");
  const readme = read("README.md");
  assert.ok(readme.includes("v0.82.0"), "README is current v0.82.0");
  assert.ok(readme.includes("DKIM signing and suppression (v0.54.0)"), "README lists v0.54.0 work");
  assert.ok(readme.includes("Passkeys, audit hash chain and email-change warning (v0.53.0)"), "README keeps the v0.53.0 history entry");
  assert.ok(read("TASKS.md").includes("Release v0.54.0"), "TASKS records Release v0.54.0");
  assert.ok(read("TASKS.md").includes("Release v0.53.0"), "TASKS keeps Release v0.53.0");
  assert.ok(read("PROGRESS.md").includes("Last update: 2026-12-25 (v0.82.0)"), "PROGRESS is v0.82.0");
  assert.ok(read("PROGRESS.md").includes("### v0.54.0: DKIM signing, verifier, suppression and deliverability"), "PROGRESS lists v0.54.0");
  assert.ok(read("docs/built-data.js").includes("0.82.0"), "built-data version is 0.82.0");
  assert.ok(read("docs/start.html").includes("v0.82.0"), "start page is v0.82.0");
  assert.ok(read("docs/spec/29-passkeys-audit-chain.md").startsWith("# 29. Passkeys, audit hash chain and email-change warning (v0.53.0)"), "spec chapter 29 keeps its historical version title");
});
