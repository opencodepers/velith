// v0.30 tests: VS Code extension, minimal language server, editors page and phone rail.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { test } from "node:test";
import { VelithLspServer } from "../src/lsp.ts";

const root = fileURLToPath(new URL("../../", import.meta.url));
const read = (rel: string) => readFileSync(new URL(`../../${rel}`, import.meta.url), "utf8");

test("v0.30 VS Code extension is a plain folder with language, grammar, config, snippets and docs", () => {
  const pkg = JSON.parse(read("editors/vscode/package.json"));
  assert.equal(pkg.name, "velith");
  assert.equal(pkg.dependencies, undefined, "extension must have no dependencies");
  assert.equal(pkg.main, "./extension.js", "extension has a plain Node entry and no build step");
  const lang = pkg.contributes.languages.find((l: any) => l.id === "velith");
  assert.ok(lang, "language id velith is contributed");
  assert.ok(lang.extensions.includes(".vel"), "the .vel extension is associated");
  assert.equal(lang.configuration, "./language-configuration.json");
  const grammarContribution = pkg.contributes.grammars.find((g: any) => g.language === "velith");
  assert.equal(grammarContribution.scopeName, "source.velith");
  assert.ok(existsSync(new URL("../../editors/vscode/syntaxes/velith.tmLanguage.json", import.meta.url)));
  assert.ok(existsSync(new URL("../../editors/vscode/language-configuration.json", import.meta.url)));
  assert.equal(pkg.contributes.snippets[0].language, "velith");
  assert.ok(existsSync(new URL("../../editors/vscode/snippets/velith.json", import.meta.url)));
  assert.ok(existsSync(new URL("../../editors/vscode/.vscodeignore", import.meta.url)));
  const readme = read("editors/vscode/README.md");
  assert.match(readme, /no build step and no dependencies/i);
  assert.match(readme, /if let/i);

  const grammar = JSON.parse(read("editors/vscode/syntaxes/velith.tmLanguage.json"));
  assert.equal(grammar.scopeName, "source.velith");
  const grammarText = JSON.stringify(grammar);
  for (const key of ["fn", "struct", "enum", "impl", "String", "Int", "Float", "Bool", "match", "import", "return"]) {
    assert.ok(grammarText.includes(key), `grammar mentions ${key}`);
  }
  for (const marker of ["comment.line", "comment.block", "entity.name.type.struct", "entity.name.type.enum", "entity.name.type.impl", "entity.name.function", "constant.character.escape", "meta.interpolation", "constant.numeric", "meta.attribute", "keyword.operator.arrow", "keyword.operator.fat-arrow", "keyword.operator.try", "keyword.operator.path"]) {
    assert.ok(grammarText.includes(marker), `grammar has ${marker}`);
  }

  const config = JSON.parse(read("editors/vscode/language-configuration.json"));
  assert.equal(config.comments.lineComment, "//");
  assert.deepEqual(config.comments.blockComment, ["/*", "*/"]);
  assert.equal(config.brackets.length, 3);
  assert.ok(config.autoClosingPairs.some((p: any) => p.open === "\"" && p.close === "\""));
  assert.ok(config.autoClosingPairs.some((p: any) => p.open === "{" && p.close === "}"));
  assert.ok(config.indentationRules.increaseIndentPattern && config.indentationRules.decreaseIndentPattern);

  const snippets = JSON.parse(read("editors/vscode/snippets/velith.json"));
  const prefixes = Object.values(snippets).map((s: any) => s.prefix);
  for (const prefix of ["fn", "struct", "enum", "match", "for", "if let", "test"]) {
    assert.ok(prefixes.includes(prefix), `snippet ${prefix} exists`);
  }
  const ifLet = Object.values(snippets).find((s: any) => s.prefix === "if let") as any;
  assert.ok(ifLet.body.join("\n").includes("match "), "if let snippet inserts a real match form");
  const testSnippet = Object.values(snippets).find((s: any) => s.prefix === "test") as any;
  assert.ok(testSnippet.body.join("\n").includes("#[test]"));
});

test("v0.30 language server publishes real diagnostics, formats and declines other methods", () => {
  const out: any[] = [];
  const server = new VelithLspServer((m) => out.push(m));
  assert.equal(server.handle({ jsonrpc: "2.0", id: 1, method: "initialize", params: {} }), false);
  assert.equal(out[0].result.serverInfo.name, "velith-lsp");
  assert.equal(out[0].result.capabilities.documentFormattingProvider, true);
  assert.equal(out[0].result.capabilities.textDocumentSync.openClose, true);
  assert.equal(out[0].result.capabilities.textDocumentSync.change, 1);

  server.handle({
    jsonrpc: "2.0",
    method: "textDocument/didOpen",
    params: { textDocument: { uri: "file:///tmp/v030_bad.vel", languageId: "velith", version: 1, text: 'fn main() {\n    let n: Int = "oops"\n    print(n)\n}\n' } },
  });
  const diagMsg = out[out.length - 1];
  assert.equal(diagMsg.method, "textDocument/publishDiagnostics");
  assert.equal(diagMsg.params.diagnostics.length, 1);
  assert.equal(diagMsg.params.diagnostics[0].code, "E0301");
  assert.equal(diagMsg.params.diagnostics[0].range.start.line, 1);
  assert.equal(diagMsg.params.diagnostics[0].range.start.character, 17);
  assert.match(diagMsg.params.diagnostics[0].message, /type mismatch/);

  const uri = "file:///tmp/v030_good.vel";
  server.handle({
    jsonrpc: "2.0",
    method: "textDocument/didOpen",
    params: { textDocument: { uri, languageId: "velith", version: 1, text: "fn main(){let x:Int=1\nprint(x)\n}\n" } },
  });
  assert.equal(out[out.length - 1].params.diagnostics.length, 0);
  server.handle({ jsonrpc: "2.0", id: 2, method: "textDocument/formatting", params: { textDocument: { uri }, options: {} } });
  const fmt = out[out.length - 1].result;
  assert.equal(Array.isArray(fmt) && fmt.length, 1);
  assert.equal(fmt[0].newText, "fn main() {\n    let x: Int = 1\n    print(x)\n}\n");
  assert.deepEqual(fmt[0].range, { start: { line: 0, character: 0 }, end: { line: 3, character: 0 } });

  server.handle({ jsonrpc: "2.0", id: 3, method: "textDocument/semanticTokens/full", params: {} });
  assert.equal(out[out.length - 1].error.code, -32601);
  server.handle({ jsonrpc: "2.0", method: "textDocument/didChange", params: { textDocument: { uri, version: 2 }, contentChanges: [{ text: "fn main() {\n" }] } });
  assert.equal(out[out.length - 1].params.diagnostics.length, 1);
  server.handle({ jsonrpc: "2.0", id: 4, method: "textDocument/formatting", params: { textDocument: { uri } } });
  assert.equal(out[out.length - 1].result, null, "parse error formatting returns null");
  server.handle({ jsonrpc: "2.0", method: "textDocument/didClose", params: { textDocument: { uri } } });
  assert.equal(out[out.length - 1].params.diagnostics.length, 0);
  server.handle({ jsonrpc: "2.0", id: 5, method: "shutdown", params: null });
  assert.equal(out[out.length - 1].result, null);
  assert.equal(server.handle({ jsonrpc: "2.0", method: "exit", params: null }), true);
});

test("v0.30 editors page and phone rail rules are present", () => {
  const editors = read("docs/editors.html");
  assert.match(editors, /velith lsp/);
  assert.match(editors, /What it does|What it does not do yet|Not yet/);
  assert.match(editors, /no semantic tokens/i);
  assert.match(editors, /style\.css/);
  assert.match(editors, /Built with Velith/);
  const css = read("docs/style.css");
  const mobile = css.slice(css.indexOf("@media (max-width:900px){"));
  assert.match(mobile, /\.rail\{[\s\S]*?overflow-x:\s*auto/);
  assert.match(mobile, /\.rail\{[\s\S]*?mask-image:\s*linear-gradient/);
  assert.match(mobile, /\.rail::-webkit-scrollbar\{height:6px\}/);
  assert.match(mobile, /\.rail nav\{flex-direction:row; flex-wrap:nowrap/);
  const design = read("docs/design-system.html");
  assert.match(design, /\.rail::-webkit-scrollbar\{height:6px\}/);
  assert.match(design, /mask-image:linear-gradient/);
  const made = read("demos/made.vel");
  assert.match(made, /"editors\.html"/);
  assert.match(made, /el\("aside", "rail"\)/);
});

test("v0.30 CLI help lists velith lsp", () => {
  const r = spawnSync(process.execPath, ["src/cli.ts", "--help"], { cwd: fileURLToPath(new URL("../", import.meta.url)), encoding: "utf8" });
  assert.equal(r.status, 0);
  assert.match(r.stdout, /velith lsp\s+Run the language server on stdin\/stdout/);
  assert.match(r.stdout, /JSON-RPC 2\.0 over stdin\/stdout/);
});
