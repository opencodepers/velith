import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const read = (p: string) => readFileSync(new URL(`../../${p}`, import.meta.url), "utf8");

test("v0.61 fixed-size signed audit witness, witness proofs, server fields and shared doc counts", () => {
  for (const rel of [
    "compiler/src/audit_witness.ts",
    "scripts/doc_counts.mjs",
    "scripts/test_anchor.mjs",
    "docs/anchors.html",
    "docs/spec/36-audit-witness.md",
    "docs/docs/spec/36-audit-witness.md",
    "compiler/tests/v061.test.ts",
  ]) {
    assert.ok(existsSync(fileURLToPath(new URL(`../../${rel}`, import.meta.url))), `${rel} exists`);
  }

  const witness = read("compiler/src/audit_witness.ts");
  for (const needle of [
    "WITNESS_LINE_BYTES = 768",
    'WITNESS_KIND = "witness"',
    "createAuditWitness",
    "verifyAuditAgainstWitness",
    "createWitnessProof",
    "verifyWitnessProofFile",
    "witness alone cannot name the changed record",
    "v2 anchor",
    "audit-proof",
    "local audit log was not read",
    "padWitnessJson",
  ]) {
    assert.ok(witness.includes(needle), `audit_witness.ts contains ${needle}`);
  }
  const cli = read("compiler/src/cli.ts");
  for (const needle of [
    "audit-witness",
    "runAuditWitnessCommand",
    "--witness",
    "createAuditWitness",
    "createWitnessProof",
    "verifyAuditAgainstWitness",
    "verifyWitnessProofFile",
  ]) {
    assert.ok(cli.includes(needle), `cli.ts contains ${needle}`);
  }

  const chat = read("examples/chat-server/main.vel");
  for (const needle of [
    "--audit-witness-dir",
    "VELITH_AUDIT_WITNESS_DIR",
    "--audit-witness-key",
    "VELITH_AUDIT_WITNESS_KEY",
    "audit_last_witness_time",
    "audit_last_witness_bytes",
    "audit_witness_write",
    "audit_witness_pad",
    "audit_merkle_root",
  ]) {
    assert.ok(chat.includes(needle), `chat server contains ${needle}`);
  }

  const testAnchor = read("scripts/test_anchor.mjs");
  for (const needle of [
    "witness has the fixed field order",
    "witness line is padded to 768 bytes (under 1 KB)",
    "witness line is identical in size (768 bytes) at 1,000, 100,000 and 1,000,000 records",
    "witness size measurement: 1,000/100,000/1,000,000 records",
    "witness alone cannot name the changed record",
    "witness diverges on",
    "witness proof ${label} verifies without any local log",
    "mixed witness prev chain is valid across v1 and v2 anchor formats",
    "server appends one 768-byte witness line per anchor",
    "audit_last_witness_time",
    "audit_last_witness_bytes",
  ]) {
    assert.ok(testAnchor.includes(needle), `test_anchor.mjs covers ${needle}`);
  }

  const counts = read("scripts/doc_counts.mjs");
  assert.ok(counts.includes("EXPECTED_SUITE_CHECKS") && counts.includes("EXPECTED_NODE_TESTS = 446"));
  assert.ok(testAnchor.includes("EXPECTED_SUITE_CHECKS"), "test_anchor reads shared doc counts");
  const checkSite = read("scripts/check_site.mjs");
  for (const needle of ["EXPECTED_SUITE_CHECKS", "stale count for test:", "all record hashes", "sweep"]) {
    assert.ok(checkSite.includes(needle), `check_site.mjs contains ${needle}`);
  }

  const pkg = JSON.parse(read("compiler/package.json"));
  assert.equal(pkg.version, "0.83.0");
  assert.ok(read("compiler/src/driver.ts").includes('VERSION = "0.83.0"'));
  assert.ok(read("editors/vscode/package.json").includes('"version": "0.83.0"'));
  assert.ok(read("scripts/install.sh").includes("0.83.0"));
  assert.ok(read("scripts/install.ps1").includes("0.83.0"));

  const spec = read("docs/spec/36-audit-witness.md");
  assert.equal(spec, read("docs/docs/spec/36-audit-witness.md"), "spec 36 mirror matches");
  const specFlat = spec.toLowerCase().replace(/\s+/g, " ");
  for (const needle of [
    "Witness format",
    "version, kind, chain_id, seq, count, head, time, prev, root, pubkey, sig, hash",
    "768 bytes",
    "1,000,000",
    "witness alone cannot name the changed record",
    "not localization",
    "off-machine copy",
    "holder can withhold",
    "audit_last_witness_time",
    "audit_last_witness_bytes",
    "D-0113",
    "D-0114",
  ]) {
    assert.ok(specFlat.includes(needle.toLowerCase().replace(/\s+/g, " ")), `spec 36 states ${needle}`);
  }

  const anchorsHtml = read("docs/anchors.html");
  for (const needle of [
    "Off-machine witness",
    "768 bytes",
    "audit-witness",
    "--audit-witness-dir",
    'id="witness"',
    "holder can withhold",
    "not localization",
    "0.82.0",
  ]) {
    assert.ok(anchorsHtml.includes(needle), `anchors.html covers ${needle}`);
  }
  const deploy = read("docs/deploy.html");
  for (const needle of [
    "--audit-witness-dir",
    "audit_last_witness_time",
    "copy-witness.sh",
    "*/10 * * * *",
    "mail -s",
    "git push",
    "--audit-anchor-format v1|v2",
    "--audit-anchor-chunk-size N",
    "audit_last_anchor_format",
    "audit_last_anchor_bytes",
    "v0.61",
  ]) {
    assert.ok(deploy.includes(needle), `deploy.html covers ${needle}`);
  }
  const ops = read("docs/ops.html");
  for (const needle of [
    "audit_last_witness_time",
    "audit_last_witness_bytes",
    "audit-witness.jsonl",
    "--audit-witness-dir",
    "audit_last_anchor_format",
    "audit_last_anchor_bytes",
    "--audit-anchor-format v1|v2",
  ]) {
    assert.ok(ops.includes(needle), `ops.html covers ${needle}`);
  }

  assert.ok(read("README.md").includes("v0.82.0") && read("CHANGELOG.md").includes("audit-witness"));
  assert.ok(read("PROGRESS.md").includes("Last update: 2026-12-25 (v0.82.0)"));
  assert.ok(read("TASKS.md").includes("Release v0.82.0") && read("TASKS.md").includes("v0.61.0 Fixed-size signed audit witness"));
  assert.ok(read("CHANGELOG.md").includes("## [0.61.0] - 2026-12-23"));
  assert.ok(read("CHANGELOG.md").includes("## [0.60.0] - 2026-12-23"), "CHANGELOG keeps 0.60.0");
  const decisions = read("DECISIONS.md");
  assert.ok(decisions.includes("## D-0113:") && decisions.includes("## D-0114:"), "DECISIONS has D-0113 and D-0114");
  assert.ok(read("docs/built-data.js").includes("0.83.0"), "built-data version is 0.83.0");
});
