import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const read = (p: string) => readFileSync(new URL(`../../${p}`, import.meta.url), "utf8");

test("v0.60 compact Merkle-chunk audit anchors v2, proofs, mixed ledger, server flags and docs", () => {
  for (const rel of [
    "compiler/src/audit_anchor.ts",
    "scripts/test_anchor.mjs",
    "docs/anchors.html",
    "docs/spec/35-audit-anchors.md",
    "docs/docs/spec/35-audit-anchors.md",
    "compiler/tests/v060.test.ts",
  ]) {
    assert.ok(existsSync(fileURLToPath(new URL(`../../${rel}`, import.meta.url))), `${rel} exists`);
  }

  const anchor = read("compiler/src/audit_anchor.ts");
  for (const needle of [
    "ANCHOR_VERSION = 2",
    "DEFAULT_CHUNK_SIZE = 64",
    "CHUNK_SIZES = [16, 32, 64, 128, 256]",
    "merkleRoot",
    "computeChunkRoots",
    "buildMerkleProof",
    "rootFromProof",
    "createAuditProof",
    "verifyAuditProofFile",
    "v2 anchor must not contain hashes",
    "chunk_size",
    "chunks",
    "root",
    "local audit log was not read",
  ]) {
    assert.ok(anchor.includes(needle), `audit_anchor.ts contains ${needle}`);
  }
  const cli = read("compiler/src/cli.ts");
  for (const needle of ["audit-proof", "runAuditProofCommand", "--proof", "--record", "--chunk-size", "--format", "audit_anchor.ts"]) {
    assert.ok(cli.includes(needle), `cli.ts contains ${needle}`);
  }

  const chat = read("examples/chat-server/main.vel");
  for (const needle of [
    "--audit-anchor-format",
    "VELITH_AUDIT_ANCHOR_FORMAT",
    "--audit-anchor-chunk-size",
    "VELITH_AUDIT_ANCHOR_CHUNK_SIZE",
    "audit_last_anchor_format",
    "audit_last_anchor_bytes",
    "audit_merkle_root",
    "audit_chunk_roots",
    "audit_sha256_pair",
    "json_has_key",
    "audit_anchor_full_json",
  ]) {
    assert.ok(chat.includes(needle), `chat server contains ${needle}`);
  }
  // The server must never construct a v2 anchor carrying a hashes array.
  const writeStart = chat.indexOf("fn audit_anchor_write(");
  const writeEnd = chat.indexOf("fn admin_anchors_html(");
  const writeFn = chat.slice(writeStart, writeEnd);
  assert.ok(writeFn.includes("if version == 1 {") && writeFn.includes("anchor_hashes = hashes"), "server keeps v1 hashes only behind the version 1 branch");
  assert.ok(writeFn.includes("anchor_chunks = audit_chunk_roots"), "server writes chunks for v2");

  const testAnchor = read("scripts/test_anchor.mjs");
  for (const needle of [
    "v2 anchor has no hashes",
    "v2 tail truncation exits 3",
    "v2 whole-file shorter valid replacement exits 3",
    "v2 edit inside first chunk diverges",
    "v2 edit at chunk boundary reports exact record 65",
    "v2 edit inside last chunk diverges",
    "v2 anchor must not contain hashes",
    "audit-proof prints a proof",
    "local audit log was not read",
    "tampered proof leaf fails without the local log",
    "mixed v1+v2 ledger verifies",
    "v2 anchor size at 100,000 records",
    "server --audit-anchor-chunk-size 16",
    "server --audit-anchor-format v1",
  ]) {
    assert.ok(testAnchor.includes(needle), `test_anchor.mjs covers ${needle}`);
  }

  const pkg = JSON.parse(read("compiler/package.json"));
  assert.equal(pkg.version, "0.83.0");
  assert.equal(pkg.scripts["test:anchor"], "node ../scripts/test_anchor.mjs");
  assert.ok(read("compiler/src/driver.ts").includes('VERSION = "0.83.0"'));
  assert.ok(read("editors/vscode/package.json").includes('"version": "0.83.0"'));
  assert.ok(read("scripts/install.sh").includes("0.83.0"));
  assert.ok(read("scripts/install.ps1").includes("0.83.0"));

  const spec = read("docs/spec/35-audit-anchors.md");
  assert.equal(spec, read("docs/docs/spec/35-audit-anchors.md"), "spec 35 mirror matches");
  const specFlat = spec.toLowerCase().replace(/\s+/g, " ");
  for (const needle of [
    "Anchor format (version 2: Merkle chunks)",
    "chunk_size",
    "chunks",
    "root",
    "hashes",
    "Merkle rule",
    "odd number of nodes",
    "promoted unchanged",
    "Mixed v1/v2 ledger",
    "audit-proof",
    "local audit log",
    "without reading the local audit log",
    "105,392 bytes",
    "1,563",
    "2 KB",
    "impossible",
    "only an off-machine copy detects tampering",
    "D-0109",
    "D-0110",
    "D-0111",
    "D-0112",
  ]) {
    assert.ok(specFlat.includes(needle.toLowerCase().replace(/\s+/g, " ")), `spec 35 states ${needle}`);
  }
  const anchorsHtml = read("docs/anchors.html");
  for (const needle of [
    "rail",
    "stack-mobile",
    "audit-anchor",
    "audit-verify",
    "audit-proof",
    "siblings",
    "exit",
    "off-machine",
    "attacker who can write the data directory can also write the anchor file there",
    "version: 2",
    "chunk_size",
    "chunks",
    "root",
    "mixed",
    "Merkle",
    "105,392",
    "1,563",
    "2 KB",
    "178 checks",
    "0.82.0",
  ]) {
    assert.ok(anchorsHtml.includes(needle), `anchors.html covers ${needle}`);
  }
  const decisions = read("DECISIONS.md");
  assert.ok(decisions.includes("## D-0111:") && decisions.includes("## D-0112:"), "DECISIONS has D-0111 and D-0112");
  assert.ok(read("CHANGELOG.md").includes("## [0.60.0] - 2026-12-23"));
  assert.ok(read("CHANGELOG.md").includes("## [0.59.0] - 2026-12-23"), "CHANGELOG keeps 0.59.0");
  assert.ok(read("PROGRESS.md").includes("Last update: 2026-12-25 (v0.82.0)"));
  assert.ok(read("TASKS.md").includes("v0.60.0 Compact Merkle-chunk audit anchors"));
  assert.ok(read("docs/built-data.js").includes("audit-anchors.jsonl"));
  assert.ok(read("README.md").includes("v0.82.0") && read("CHANGELOG.md").includes("Compact Merkle-chunk audit anchors"));
});
