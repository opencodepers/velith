import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const read = (p: string) => readFileSync(new URL(`../../${p}`, import.meta.url), "utf8");

test("v0.63 workspace symbols, quick fixes, inlay hints, VS Code providers and docs", () => {
  for (const rel of [
    "compiler/src/editor_more.ts",
    "compiler/src/lsp.ts",
    "compiler/src/editor_intel.ts",
    "compiler/tests/v063.test.ts",
    "editors/vscode/extension.js",
    "scripts/test_lsp.mjs",
    "docs/editors.html",
    "docs/spec/07-toolchain.md",
    "docs/docs/spec/07-toolchain.md",
    "docs/spec/10-web-and-playground.md",
    "docs/docs/spec/10-web-and-playground.md",
  ]) {
    assert.ok(existsSync(fileURLToPath(new URL(`../../${rel}`, import.meta.url))), `${rel} exists`);
  }

  // version everywhere
  const pkg = JSON.parse(read("compiler/package.json"));
  assert.equal(pkg.version, "0.82.0");
  assert.ok(read("compiler/src/driver.ts").includes('VERSION = "0.82.0"'));
  assert.ok(read("editors/vscode/package.json").includes('"version": "0.82.0"'));
  assert.ok(read("scripts/install.sh").includes("0.82.0"));
  assert.ok(read("scripts/install.ps1").includes("0.82.0"));

  // engine
  const more = read("compiler/src/editor_more.ts");
  for (const needle of [
    "workspaceSymbolsFor",
    "codeActionsFor",
    "inlayHintsFor",
    'kind: "quickfix"',
    "compileSource",
    "W0502",
    "allowNoMain",
    "containerName",
    "paddingRight",
  ]) {
    assert.ok(more.includes(needle), `editor_more.ts contains ${needle}`);
  }

  // LSP wiring and capabilities
  const lsp = read("compiler/src/lsp.ts");
  for (const needle of [
    "workspace/symbol",
    "textDocument/codeAction",
    "textDocument/inlayHint",
    "workspaceSymbolProvider: true",
    "codeActionProvider: true",
    "inlayHintProvider: true",
    "editor_more",
    "workspaceRoots",
    "workspaceFiles",
    "rootForFile",
  ]) {
    assert.ok(lsp.includes(needle), `lsp.ts contains ${needle}`);
  }

  // VS Code providers and client capabilities
  const ext = read("editors/vscode/extension.js");
  for (const needle of [
    "registerWorkspaceSymbolProvider",
    "registerCodeActionsProvider",
    "registerInlayHintsProvider",
    "CodeActionKind.QuickFix",
    "InlayHintKind",
    "workspace/symbol",
    "textDocument/codeAction",
    "textDocument/inlayHint",
    "provideWorkspaceSymbols",
    "provideCodeActions",
    "provideInlayHints",
  ]) {
    assert.ok(ext.includes(needle), `extension.js contains ${needle}`);
  }

  // end-to-end suite keeps old assertions and covers every new capability
  const testLsp = read("scripts/test_lsp.mjs");
  for (const needle of [
    "workspace/symbol",
    "textDocument/codeAction",
    "textDocument/inlayHint",
    'kind === "quickfix"',
    "quickfix with WorkspaceEdit",
    "fixed code compiles with no diagnostics",
    "no quick fix remains where nothing applies",
    "workspace/symbol negative: unknown query",
    "workspace/symbol negative: broken file",
    "workspace/symbol includes unsaved buffer symbols",
    "codeAction negative: clean file",
    "inlayHint negative: annotated let",
    "inlayHint negative: range without lets or calls",
    "inlayHint negative: broken file returns an empty list",
    "Add import `import util`",
    "Add missing field `y`",
    "Change `cuont` to `count`",
    "Remove unused variable `unused`",
    "Change `let x` to `var x`",
    "Insert `;`",
  ]) {
    assert.ok(testLsp.includes(needle), `test_lsp.mjs covers ${needle}`);
  }
  assert.ok(testLsp.includes("EXPECTED_SUITE_CHECKS"), "test_lsp asserts its final count");

  // shared counts
  const counts = read("scripts/doc_counts.mjs");
  assert.ok(counts.includes("lsp: 203"), "doc_counts has lsp 203");
  assert.ok(counts.includes("anchor: 358"), "doc_counts has anchor 358");
  assert.ok(counts.includes("EXPECTED_NODE_TESTS = 446"), "doc_counts has node tests 358");

  // editors page examples and honest open list
  const editors = read("docs/editors.html");
  for (const needle of [
    "v0.82.0",
    "workspace/symbol",
    "textDocument/codeAction",
    "textDocument/inlayHint",
    "workspaceSymbolProvider: true",
    "codeActionProvider: true",
    "inlayHintProvider: true",
    "Workspace symbols (v0.63)",
    "Quick fixes (v0.63)",
    "Inlay hints (v0.63)",
    "Add import `import util`",
    "Add missing field `y`",
    "Change `cuont` to `count`",
    "Remove unused variable `unused`",
    "Change `let x` to `var x`",
    "Insert `;`",
    "still no semantic tokens",
    "no call hierarchy",
    "no snippets",
    "no incremental sync",
    "unverified",
    "lsp test passed: 203 assertions.",
    "test:lsp — 203 assertions",
  ]) {
    assert.ok(editors.includes(needle), `editors.html covers ${needle}`);
  }
  for (const stale of ["no code actions or quick fixes", "no workspace symbol search", "no inlay hints"]) {
    assert.ok(!editors.includes(stale), `editors.html drops stale limit: ${stale}`);
  }

  // spec chapter 07 + mirror
  const spec = read("docs/spec/07-toolchain.md");
  assert.equal(spec, read("docs/docs/spec/07-toolchain.md"), "spec 07 mirror matches");
  const specFlat = spec.replace(/\s+/g, " ");
  for (const needle of [
    "workspace/symbol",
    "textDocument/codeAction",
    "textDocument/inlayHint",
    "workspaceSymbolProvider: true",
    "codeActionProvider: true",
    "inlayHintProvider: true",
    "editor_more.ts",
    "still has no semantic tokens",
    "no call hierarchy",
    "no snippets in completion",
    "no incremental sync",
    "v0.63",
    "v063.test.ts",
  ]) {
    assert.ok(specFlat.includes(needle), `spec 07 covers ${needle}`);
  }
  for (const stale of ["no code actions or quick fixes", "no workspace symbol search", "no inlay hints"]) {
    assert.ok(!specFlat.includes(stale), `spec 07 drops stale limit: ${stale}`);
  }

  // spec chapter 10 + mirror
  const spec10 = read("docs/spec/10-web-and-playground.md");
  assert.equal(spec10, read("docs/docs/spec/10-web-and-playground.md"), "spec 10 mirror matches");
  for (const needle of [
    "workspace symbols",
    "quick fixes",
    "inlay hints",
    "still no semantic tokens",
    "no call hierarchy",
    "no snippets",
    "no incremental sync",
  ]) {
    assert.ok(spec10.includes(needle), `spec 10 covers ${needle}`);
  }

  // spec README, README, PROGRESS, TASKS, CHANGELOG, DECISIONS, built data
  for (const rel of ["docs/spec/README.md", "docs/docs/spec/README.md"]) {
    const s = read(rel);
    assert.ok(s.includes("v0.63 workspace symbols, quick fixes and inlay hints"), `${rel} updated`);
  }
  const readme = read("README.md");
  assert.ok(readme.includes("v0.82.0"));
  const changelogNow = read("CHANGELOG.md");
  assert.ok(changelogNow.includes("203 assertions"));
  assert.ok(changelogNow.includes("Workspace symbols, quick fixes and inlay hints"));
  const progress = read("PROGRESS.md");
  assert.ok(progress.includes("Last update: 2026-12-25 (v0.82.0)"));
  assert.ok(progress.includes("### v0.63.0: Workspace symbols, quick fixes and inlay hints"));
  const tasks = read("TASKS.md");
  assert.ok(tasks.includes("v0.63.0 Workspace symbols, quick fixes and inlay hints"));
  assert.ok(tasks.includes("Release v0.82.0"));
  assert.ok(tasks.includes("Release v0.62.0"), "TASKS keeps historical releases");
  const changelog = read("CHANGELOG.md");
  assert.ok(changelog.includes("## [0.82.0] - 2026-12-25"));
  assert.ok(changelog.includes("## [0.62.0] - 2026-12-23"), "CHANGELOG keeps 0.62.0");
  assert.ok(changelog.includes("203 assertions"));
  const decisions = read("DECISIONS.md");
  assert.ok(decisions.includes("## D-0117:") && decisions.includes("## D-0118:"));
  assert.ok(decisions.includes("D-0118: Shared LSP suite count 203 and Node test count 351"));
  const built = read("docs/built-data.js");
  assert.ok(built.includes('"version":"0.82.0"') || built.includes('"version": "0.82.0"'), "built-data version is 0.82.0");
});
