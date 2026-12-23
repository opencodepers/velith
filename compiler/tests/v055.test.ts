import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const read = (p: string) => readFileSync(new URL(`../../${p}`, import.meta.url), "utf8");

test("v0.55 RSA signing, RSA DKIM/certificates, stale-docs guard and release wiring", () => {
  for (const rel of [
    "stdlib/sig.vel",
    "stdlib/dkim.vel",
    "stdlib/tls_server.vel",
    "compiler/src/cert.ts",
    "scripts/test_rsasign.mjs",
    "scripts/check_site.mjs",
    "docs/spec/31-rsa-signing.md",
    "docs/docs/spec/31-rsa-signing.md",
    "compiler/tests/v055.test.ts",
  ]) {
    assert.ok(existsSync(fileURLToPath(new URL(`../../${rel}`, import.meta.url))), `${rel} exists`);
  }

  // std/sig RSA signing and key parsing.
  const sig = read("stdlib/sig.vel");
  for (const needle of [
    "fn rsa_sign_pkcs1_v1_5",
    "fn rsa_sign_pkcs1_v1_5_sha256",
    "fn rsa_sign_pkcs1_v1_5_sha384",
    "fn rsa_sign_pkcs1_v1_5_sha512",
    "fn rsa_sign_pss",
    "fn rsa_sign_pss_salt",
    "fn rsa_public_key_from_spki_der",
    "fn rsa_parse_public_der",
    'rsa_n: List<Int>',
    'rsa_d: List<Int>',
    "RSA modulus must be at least",
    "RSA private key modulus does not match p*q",
    "RSA PRIVATE KEY",
    "mont_pow",
    "sha256",
    "sha384",
    "sha512",
  ]) {
    assert.ok(sig.includes(needle), `stdlib/sig.vel contains ${needle}`);
  }
  assert.ok(!/rsa_keygen|rsa_generate_key|RSA key generation inside/i.test(sig), "std/sig has no RSA key generation");

  // std/dkim algorithm selection and verifier support.
  const dkim = read("stdlib/dkim.vel");
  for (const needle of [
    "rsa-sha256",
    "ed25519-sha256",
    "rsa_sign_pkcs1_v1_5",
    "rsa_pkcs1_verify_sha256",
    "rsa_public_key_from_spki_der",
    "Ed25519 or RSA PKCS#8 private key",
    'kind: String',
    "dkim_valid_rsa_key",
  ]) {
    assert.ok(dkim.includes(needle), `stdlib/dkim.vel contains ${needle}`);
  }
  // Algorithm is chosen from the key type; Ed25519 stays the default.
  const algIdx = dkim.indexOf('var alg = "ed25519-sha256"');
  const rsaIdx = dkim.indexOf('if key.kind == "rsa"');
  assert.ok(algIdx > 0 && rsaIdx > algIdx, "DKIM defaults to ed25519-sha256 and selects rsa-sha256 by key kind");

  // cert CLI and tls_server RSA support.
  const cert = read("compiler/src/cert.ts");
  for (const needle of ['CertKeyType = "p256" | "ed25519" | "rsa"', "sha256WithRSAEncryption", "generateKeyPairSync(\"rsa\", { modulusLength: 2048", "OID_RSA_SHA256"]) {
    assert.ok(cert.includes(needle), `compiler/src/cert.ts contains ${needle}`);
  }
  const cli = read("compiler/src/cli.ts");
  for (const needle of ["--type p256|ed25519|rsa", "--key rsa", "rawType !== \"rsa\"", "ed25519", "rsa"]) {
    assert.ok(cli.includes(needle), `compiler/src/cli.ts contains ${needle}`);
  }
  const tlsServer = read("stdlib/tls_server.vel");
  for (const needle of ['if kind == "rsa"', "Result::Ok(2052)", 'leaf.key_kind != "rsa"', "Ed25519 and RSA"]) {
    assert.ok(tlsServer.includes(needle), `stdlib/tls_server.vel contains ${needle}`);
  }

  // test suite wiring.
  const pkg = read("compiler/package.json");
  assert.ok(pkg.includes('"version": "0.69.0"'), "compiler package is current");
  assert.ok(pkg.includes('"test:rsasign": "node ../scripts/test_rsasign.mjs"'), "package.json has test:rsasign");
  assert.ok(pkg.includes("node ../scripts/test_rsasign.mjs"), "npm test includes test_rsasign");
  const rsasign = read("scripts/test_rsasign.mjs");
  for (const needle of [
    "crypto.verify",
    "cryptoVerify",
    "RSA_PKCS1_PADDING",
    "RSA_PKCS1_PSS_PADDING",
    "flip",
    "1024-bit",
    "mismatch",
    "published",
    "X509Certificate",
    "Node TLS client accepts",
    "SIG_VECTORS",
    "PKCS#8",
    "PKCS#1",
  ]) {
    assert.ok(rsasign.toLowerCase().includes(needle.toLowerCase()), `test_rsasign.mjs contains ${needle}`);
  }
  assert.ok(read("scripts/test_dkim.mjs").includes("a=rsa-sha256"), "test_dkim covers RSA DKIM");
  assert.ok(read("scripts/test_email.mjs").includes("RSA DKIM"), "test_email covers RSA DKIM mail");
  assert.ok(read("scripts/test_tls_server.mjs").includes('makeCert("rsa"'), "test_tls_server covers an RSA certificate");

  // check_site guard with exact phrases and allowed contexts.
  const site = read("scripts/check_site.mjs");
  for (const needle of [
    "STALE_LIMITATION_RULES",
    '"held during SMTP"',
    '"no DKIM signing"',
    '"no suppression list"',
    '"no passkeys"',
    '"audit log is not tamper-evident"',
    "/wasm/i",
    "/truncat/i",
    "stale phrase",
    "checkStaleLimitations",
  ]) {
    assert.ok(site.includes(needle), `scripts/check_site.mjs contains ${needle}`);
  }

  // Stale claims fixed on live pages.
  for (const [page, forbidden] of [
    ["docs/ops.html", "no suppression list"],
    ["docs/ops.html", "no DKIM signing"],
    ["docs/email.html", "held during SMTP"],
    ["docs/email.html", "ed25519-sha256 only"],
    ["docs/auth.html", "There are still no passkeys"],
    ["docs/signatures.html", "verification only (no signing)"],
    ["docs/https-server.html", "RSA signing is not implemented"],
    ["docs/https.html", "RSA signing is not implemented"],
  ] as const) {
    assert.ok(!read(page).includes(forbidden), `${page} no longer claims ${forbidden}`);
  }
  const ops = read("docs/ops.html");
  assert.ok(ops.includes("suppression.json") && ops.includes("ed25519-sha256 or rsa-sha256"), "ops mail section states current suppression and DKIM support");
  const email = read("docs/email.html");
  for (const needle of [
    "v0.69.0",
    "RSA DKIM is supported",
    "RSA key generation is external",
    "RSA DKIM keys are external",
    "openssl genpkey -algorithm RSA",
    "rsa-sha256",
    "v=DKIM1; k=rsa; p=",
    "no send against a real mail provider or a real domain has been done here",
    "140 checks",
    "92 checks",
    "so SMTP I/O does not hold the queue lock",
  ]) {
    assert.ok(email.includes(needle), `docs/email.html contains ${needle}`);
  }
  const auth = read("docs/auth.html");
  assert.ok(auth.includes("Passkeys/WebAuthn are implemented (v0.53)"), "auth page states passkeys exist");
  assert.ok(!auth.includes("no passkeys/WebAuthn"), "auth page no longer claims no passkeys");
  assert.ok(auth.includes("hash-chained") && auth.includes("truncation of the tail"), "auth page states the audit chain and truncation caveat");
  const signatures = read("docs/signatures.html");
  assert.ok(signatures.includes("RSA PKCS#1 v1.5 (SHA-256/384/512)") && signatures.includes("does not generate RSA keys"), "signatures page states RSA signing and external key generation");

  // Spec chapter 31 and mirrors.
  const spec31 = read("docs/spec/31-rsa-signing.md");
  assert.equal(spec31, read("docs/docs/spec/31-rsa-signing.md"), "spec chapter 31 mirror is identical");
  for (const needle of [
    "# 31. RSA signing, RSA DKIM and RSA certificates (v0.55.0)",
    "D-0099",
    "D-0100",
    "D-0101",
    "D-0102",
    "rsa_sign_pkcs1_v1_5",
    "rsa_sign_pss",
    "RSA PRIVATE KEY",
    "2048",
    "modulus does not match the private key",
    "a=rsa-sha256",
    "velith cert --key rsa",
    "0x0804",
    "STALE",
    "79 checks",
  ]) {
    assert.ok(spec31.toLowerCase().includes(needle.toLowerCase()), `spec chapter 31 contains ${needle}`);
  }
  assert.ok(read("docs/spec/30-dkim-suppression.md").startsWith("# 30. DKIM signing, verifier and suppression list (v0.54.0)"), "spec chapter 30 keeps its historical version title");
  assert.equal(read("docs/spec/30-dkim-suppression.md"), read("docs/docs/spec/30-dkim-suppression.md"), "spec chapter 30 mirror matches");
  for (const p of ["docs/spec/README.md", "docs/docs/spec/README.md"]) {
    assert.ok(read(p).includes("[31-rsa-signing.md](31-rsa-signing.md)"), `${p} lists chapter 31`);
  }
  for (const d of ["D-0099", "D-0100", "D-0101", "D-0102"]) {
    assert.ok(read("DECISIONS.md").includes(`## ${d}`), `DECISIONS.md has ${d}`);
  }
  const changelog = read("CHANGELOG.md");
  assert.ok(changelog.includes("## [0.55.0] - 2026-12-23"), "CHANGELOG has 0.55.0");
  assert.ok(changelog.includes("## [0.54.0] - 2026-12-23"), "CHANGELOG keeps 0.54.0");
  assert.ok(read("README.md").includes("RSA signing, stale-docs guard and RSA DKIM/certificates (v0.55.0)"), "README lists v0.55 work");
  assert.ok(read("PROGRESS.md").includes("### v0.55.0: RSA signing, RSA DKIM/certificates and stale-docs guard"), "PROGRESS lists v0.55.0");
  assert.ok(read("TASKS.md").includes("v0.55.0 RSA signing") && read("TASKS.md").includes("Release v0.55.0"), "TASKS records v0.55 work and release");
  assert.ok(read("compiler/src/driver.ts").includes('VERSION = "0.69.0"'), "driver VERSION is current");
  for (const p of ["docs/spec/29-passkeys-audit-chain.md", "docs/spec/30-dkim-suppression.md"]) {
    assert.ok(read(p).includes("(v0.54.0)") || read(p).includes("(v0.53.0)"), `${p} keeps historical version title`);
  }
});
