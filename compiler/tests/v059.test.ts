import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const read = (p: string) => readFileSync(new URL(`../../${p}`, import.meta.url), "utf8");

test("v0.59 signed audit anchors, verification exit codes, server integration and docs", () => {
  for (const rel of [
    "compiler/src/audit_anchor.ts",
    "scripts/test_anchor.mjs",
    "docs/anchors.html",
    "docs/spec/35-audit-anchors.md",
    "docs/docs/spec/35-audit-anchors.md",
    "compiler/tests/v059.test.ts",
  ]) {
    assert.ok(existsSync(fileURLToPath(new URL(`../../${rel}`, import.meta.url))), `${rel} exists`);
  }

  const anchor = read("compiler/src/audit_anchor.ts");
  for (const needle of [
    "auditChainId",
    "ANCHOR_EXIT",
    "audit-anchors.jsonl",
    "+ \".lock\"",
    "flock",
    "ed25519",
    "local_invalid",
    "no_anchor",
    "truncated",
    "diverged",
    "signature",
    "malformed",
  ]) {
    assert.ok(anchor.includes(needle), `audit_anchor.ts contains ${needle}`);
  }
  const verify = read("compiler/src/audit_verify.ts");
  assert.ok(verify.includes("inspectAuditLog") && verify.includes("velith-audit-chain-v1:"), "audit_verify exposes chain inspection and chain id prefix");
  assert.ok(read("compiler/src/cli.ts").includes("runAuditAnchorCommand"), "CLI has audit-anchor command");

  const chat = read("examples/chat-server/main.vel");
  for (const needle of [
    "import std::sig as sig",
    "--audit-anchor-every",
    "VELITH_AUDIT_ANCHOR_EVERY",
    "--audit-anchor-dir",
    "VELITH_AUDIT_ANCHOR_DIR",
    "--audit-anchor-key",
    "VELITH_AUDIT_ANCHOR_KEY",
    "audit_anchors",
    "audit_last_anchor_seq",
    "audit_last_anchor_time",
    "audit-anchors.jsonl",
    "audit anchoring off",
    "Last anchor:",
    "Verification result:",
    "not tamper-evident against truncation of the tail",
  ]) {
    assert.ok(chat.includes(needle), `chat server contains ${needle}`);
  }

  const testAnchor = read("scripts/test_anchor.mjs");
  for (const needle of [
    "local internal tamper",
    "deleted whole audit file",
    "anchor chain",
    "malformed anchor JSON",
    "wrong public key",
    "anchor hash",
    "real server writes anchors every N writes and /healthz moves",
    "missing key logs once and server keeps serving without anchoring",
    "audit_anchors",
    "anchor tests passed:",
  ]) {
    assert.ok(testAnchor.includes(needle), `test_anchor.mjs covers ${needle}`);
  }

  const pkg = JSON.parse(read("compiler/package.json"));
  assert.equal(pkg.version, "0.82.0");
  assert.equal(pkg.scripts["test:anchor"], "node ../scripts/test_anchor.mjs");
  assert.ok(pkg.scripts.test.includes("test_anchor.mjs"), "npm test includes test_anchor");
  assert.ok(read("compiler/src/driver.ts").includes('VERSION = "0.82.0"'));
  assert.ok(read("editors/vscode/package.json").includes('"version": "0.82.0"'));
  assert.ok(read("scripts/install.sh").includes("0.82.0"));
  assert.ok(read("scripts/install.ps1").includes("0.82.0"));

  const spec = read("docs/spec/35-audit-anchors.md");
  assert.equal(spec, read("docs/docs/spec/35-audit-anchors.md"), "spec 35 mirror matches");
  for (const needle of ["audit-anchors.jsonl", "tamper-evident", "only an off-machine copy", "exit codes", "D-0109", "D-0110"]) {
    assert.ok(spec.toLowerCase().includes(needle.toLowerCase()), `spec 35 states ${needle}`);
  }
  for (const file of ["docs/ops.html", "docs/deploy.html", "docs/chat.html", "docs/anchors.html"]) {
    const html = read(file);
    assert.ok(html.includes("0.82.0"), `${file} is v0.82.0`);
    assert.ok(html.includes("anchors.html") || file === "docs/anchors.html", `${file} links anchors.html`);
  }
  const deploy = read("docs/deploy.html");
  for (const needle of ["--audit-anchor-every", "audit_anchors", "cron", "git push", "scp", "off-machine", "audit-anchor"]) {
    assert.ok(deploy.includes(needle), `deploy.html covers ${needle}`);
  }
  const anchorsHtml = read("docs/anchors.html");
  for (const needle of ["rail", "stack-mobile", "audit-anchor", "audit-verify", "exit", "off-machine", "attacker who can write the data directory can also write the anchor file there"]) {
    assert.ok(anchorsHtml.includes(needle), `anchors.html covers ${needle}`);
  }
  const decisions = read("DECISIONS.md");
  assert.ok(decisions.includes("## D-0109:") && decisions.includes("## D-0110:"), "DECISIONS has D-0109 and D-0110");
  assert.ok(read("CHANGELOG.md").includes("## [0.59.0] - 2026-12-23"));
  assert.ok(read("CHANGELOG.md").includes("## [0.58.0] - 2026-12-23"), "CHANGELOG keeps 0.58.0");
  assert.ok(read("PROGRESS.md").includes("Last update: 2026-12-25 (v0.82.0)"));
  assert.ok(read("TASKS.md").includes("v0.59.0 Signed audit anchors"));
  assert.ok(read("scripts/check_site.mjs").includes("tamper-evident without an off-machine anchor"));
  assert.ok(read("docs/built-data.js").includes("audit-anchors.jsonl"));
  const readme = read("README.md");
  assert.ok(readme.includes("v0.82.0") && read("CHANGELOG.md").includes("signed checkpoints"));
});
