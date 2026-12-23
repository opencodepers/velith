import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const read = (p: string) => readFileSync(new URL(`../../${p}`, import.meta.url), "utf8");

test("v0.62 editor intelligence, CLI anchor default v2, shared LSP count and docs", () => {
  for (const rel of [
    "compiler/src/editor_intel.ts",
    "compiler/src/lsp.ts",
    "compiler/tests/v062.test.ts",
    "docs/editors.html",
    "docs/spec/07-toolchain.md",
    "docs/docs/spec/07-toolchain.md",
  ]) {
    assert.ok(existsSync(fileURLToPath(new URL(`../../${rel}`, import.meta.url))), `${rel} exists`);
  }

  const pkg = JSON.parse(read("compiler/package.json"));
  assert.equal(pkg.version, "0.62.0");
  assert.ok(read("compiler/src/driver.ts").includes('VERSION = "0.62.0"'));
  assert.ok(read("editors/vscode/package.json").includes('"version": "0.62.0"'));
  assert.ok(read("scripts/install.sh").includes("0.62.0"));
  assert.ok(read("scripts/install.ps1").includes("0.62.0"));

  // CLI anchor default v2, v1 opt-in
  const anchorSrc = read("compiler/src/audit_anchor.ts");
  assert.ok(anchorSrc.includes("const format = opts.format ?? 2"), "audit_anchor defaults to format 2");
  const cli = read("compiler/src/cli.ts");
  assert.match(cli, /let format: 1 \| 2 = 2;/);
  assert.ok(cli.includes("defaults to v2"), "CLI help says v2 default");
  const testAnchor = read("scripts/test_anchor.mjs");
  for (const needle of [
    "plain audit-anchor defaults to version 2",
    "plain audit-anchor default v2 line has no hashes field",
    "--format v1 still writes the hashes array",
    "EXPECTED_SUITE_CHECKS",
  ]) {
    assert.ok(testAnchor.includes(needle), `test_anchor covers ${needle}`);
  }

  // editor intelligence engine and LSP wiring
  const intel = read("compiler/src/editor_intel.ts");
  for (const needle of [
    "prepareRenameAt",
    "renameAt",
    "referencesAt",
    "signatureHelpAt",
    "documentSymbolsFor",
    "includeDeclaration",
    "WorkspaceEdit",
    "invalid identifier",
    "already exists in the same scope",
  ]) {
    assert.ok(intel.includes(needle), `editor_intel.ts contains ${needle}`);
  }
  const lsp = read("compiler/src/lsp.ts");
  for (const needle of [
    "textDocument/prepareRename",
    "textDocument/rename",
    "textDocument/references",
    "textDocument/signatureHelp",
    "textDocument/documentSymbol",
    "renameProvider",
    "prepareProvider: true",
    "referencesProvider: true",
    "signatureHelpProvider",
    "documentSymbolProvider: true",
    "editor_intel",
  ]) {
    assert.ok(lsp.includes(needle), `lsp.ts contains ${needle}`);
  }
  const testLsp = read("scripts/test_lsp.mjs");
  for (const needle of [
    "EXPECTED_SUITE_CHECKS",
    "prepareRename",
    "textDocument/rename",
    "textDocument/references",
    "textDocument/signatureHelp",
    "textDocument/documentSymbol",
    "includeDeclaration",
    "lsp test passed:",
  ]) {
    assert.ok(testLsp.includes(needle), `test_lsp.mjs covers ${needle}`);
  }

  // VS Code extension providers and capability-dependent client plumbing
  const ext = read("editors/vscode/extension.js");
  for (const needle of [
    "registerRenameProvider",
    "registerReferenceProvider",
    "registerSignatureHelpProvider",
    "registerDocumentSymbolProvider",
    "prepareRename",
    '"(",',
    '",",'
  ]) {
    assert.ok(ext.includes(needle), `extension.js contains ${needle}`);
  }

  // shared counts
  const counts = read("scripts/doc_counts.mjs");
  assert.ok(counts.includes("lsp: 148"), "doc_counts has lsp 148");
  assert.ok(counts.includes("anchor: 358"), "doc_counts has anchor 358");
  assert.ok(counts.includes("EXPECTED_NODE_TESTS = 350"), "doc_counts has node tests 350");

  // editors page content and honest limits
  const editors = read("docs/editors.html");
  for (const needle of [
    "textDocument/prepareRename",
    "textDocument/rename",
    "textDocument/references",
    "textDocument/signatureHelp",
    "textDocument/documentSymbol",
    "no code actions or quick fixes",
    "no workspace symbol search",
    "no semantic tokens",
    "no call hierarchy",
    "no inlay hints",
    "test:lsp",
    "148 assertions",
    "lsp test passed: 148 assertions.",
    "Rename (v0.62)",
    "References (v0.62)",
    "Signature help (v0.62)",
    "Document symbols (v0.62)",
    "Unsaved buffers and broken files",
    "v0.62.0",
  ]) {
    assert.ok(editors.includes(needle), `editors.html covers ${needle}`);
  }

  // spec chapter 07 and mirror
  const spec = read("docs/spec/07-toolchain.md");
  const specFlat = spec.replace(/\s+/g, " ");
  assert.equal(spec, read("docs/docs/spec/07-toolchain.md"), "spec 07 mirror matches");
  for (const needle of [
    "textDocument/prepareRename",
    "textDocument/rename",
    "textDocument/references",
    "textDocument/signatureHelp",
    "textDocument/documentSymbol",
    "renameProvider",
    "no code actions or quick fixes",
    "no workspace symbol search",
    "no semantic tokens",
    "no call hierarchy",
    "no inlay hints",
    "test:lsp",
    "148 assertions",
    "v0.62",
  ]) {
    assert.ok(specFlat.includes(needle), `spec 07 covers ${needle}`);
  }
  const spec10 = read("docs/spec/10-web-and-playground.md");
  assert.equal(spec10, read("docs/docs/spec/10-web-and-playground.md"), "spec 10 mirror matches");
  for (const needle of ["rename", "references", "signature help", "document symbols", "no call hierarchy", "no inlay hints"]) {
    assert.ok(spec10.includes(needle), `spec 10 covers ${needle}`);
  }

  // docs default v2 and counts
  const anchors = read("docs/anchors.html");
  assert.ok(anchors.includes("defaults to v2"), "anchors page says CLI defaults v2");
  assert.ok(!anchors.includes("audit-anchor</code> defaults to v1"), "anchors page no longer says CLI defaults v1");
  for (const needle of ["358 checks", "version: 2", "hashes", "v0.62.0"]) {
    assert.ok(anchors.includes(needle), `anchors page covers ${needle}`);
  }
  const ops = read("docs/ops.html");
  assert.ok(ops.includes("writes v2 by default") && ops.includes("358 checks"), "ops page covers CLI v2 default and 358 checks");
  assert.ok(read("docs/deploy.html").includes("0.62.0"), "deploy page version label");
  for (const f of ["docs/spec/35-audit-anchors.md", "docs/docs/spec/35-audit-anchors.md"]) {
    const txt = read(f);
    assert.ok(txt.includes("defaults to v2 as well since v0.62.0") && txt.includes("358 checks"), `${f} updated`);
  }

  assert.ok(read("README.md").includes("v0.62.0") && read("README.md").includes("148 assertions"));
  assert.ok(read("PROGRESS.md").includes("Last update: 2026-12-23 (v0.62.0)"));
  assert.ok(read("TASKS.md").includes("Release v0.62.0") && read("TASKS.md").includes("v0.62.0 Editor intelligence"));
  assert.ok(read("CHANGELOG.md").includes("## [0.62.0] - 2026-12-23"));
  assert.ok(read("CHANGELOG.md").includes("## [0.61.0] - 2026-12-23"), "CHANGELOG keeps 0.61.0");
  const decisions = read("DECISIONS.md");
  assert.ok(decisions.includes("## D-0115:") && decisions.includes("## D-0116:"));
  assert.ok(read("docs/built-data.js").includes('"version":"0.62.0"') || read("docs/built-data.js").includes('"version": "0.62.0"'), "built-data version is 0.62.0");
});
