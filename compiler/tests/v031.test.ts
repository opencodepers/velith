// v0.31 tests: version labels, editor intelligence, VS Code server client and docs.
import assert from "node:assert/strict";
import {
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { test } from "node:test";
import {
  analyzeProject,
  completionsAt,
  definitionAt,
  hoverAt,
} from "../src/analysis.ts";
import { VelithLspServer } from "../src/lsp.ts";

const root = fileURLToPath(new URL("../../", import.meta.url));
const read = (rel: string) =>
  readFileSync(new URL(`../../${rel}`, import.meta.url), "utf8");

test("v0.31 version labels match the package version and built-data carries it", () => {
  const pkg = JSON.parse(read("compiler/package.json"));
  assert.equal(pkg.version, "0.81.0");
  const extPkg = JSON.parse(read("editors/vscode/package.json"));
  assert.equal(extPkg.version, pkg.version);
  const builtDataText = read("docs/built-data.js");
  const builtData = JSON.parse(
    builtDataText.slice(
      builtDataText.indexOf("{"),
      builtDataText.lastIndexOf(";"),
    ),
  );
  assert.equal(
    builtData.version,
    pkg.version,
    "built data carries the package version",
  );
  const pages = readdirSync(path.join(root, "docs")).filter((f) =>
    f.endsWith(".html"),
  );
  for (const page of pages) {
    const html = read(`docs/${page}`);
    const kickers = [...html.matchAll(/<p class="kicker">[\s\S]*?<\/p>/g)].map(
      (m) => m[0].replace(/<[^>]+>/g, ""),
    );
    for (const kicker of kickers) {
      const match = /\bv(\d+\.\d+\.\d+)\b/i.exec(kicker);
      if (match)
        assert.equal(
          match[1],
          pkg.version,
          `${page} version label matches package version`,
        );
    }
  }
  const built = read("docs/built.html");
  assert.match(built, /id="built-version"/);
  assert.match(built, /VELITH_SITE_VERSION\.version/);
  assert.match(
    read("scripts/check_site.mjs"),
    /disagrees with package version/,
  );
  assert.match(read("docs/start.html"), /v0\.81\.0/);
});

test("v0.31 analysis gives completion kinds, hover types/signatures/docs and cross-file definitions", () => {
  const dir = mkdtempSync(path.join(tmpdir(), "velith-v031-"));
  try {
    const utilPath = path.join(dir, "util.vel");
    const appPath = path.join(dir, "app.vel");
    const utilText = [
      "// A point on the grid.",
      "struct Point {",
      "    x: Int,",
      "    y: Int,",
      "}",
      "",
      "// Adds both coordinates.",
      "fn (p: Point) total() -> Int {",
      "    return p.x + p.y",
      "}",
      "",
      "// Doubles a number.",
      "fn double(n: Int) -> Int {",
      "    return n * 2",
      "}",
      "",
    ].join("\n");
    const appText = [
      "import util",
      "import web",
      "",
      "fn main() {",
      "    let p = util::Point { x: 2, y: 3 }",
      "    let n = util::double(p.total())",
      "    print(n)",
      "}",
      "",
    ].join("\n");
    writeFileSync(utilPath, utilText);
    writeFileSync(appPath, appText);
    const overrides = new Map([
      [utilPath, utilText],
      [appPath, appText],
    ]);
    const analysis = analyzeProject(appPath, appText, overrides);
    assert.ok(analysis, "project analysis builds");
    const webItems = completionsAt(
      appPath,
      "import web\nfn main() {\n    web::\n}\n",
      { line: 2, character: 9 },
      null,
      overrides,
    );
    assert.ok(
      webItems.some((it) => it.label === "web::fetch" && it.kind === 3),
      "web::fetch is a function item",
    );
    const general = completionsAt(
      appPath,
      appText,
      { line: 7, character: 0 },
      analysis,
      overrides,
    );
    assert.ok(
      general.some((it) => it.label === "fn" && it.kind === 14),
      "keywords have Keyword kind",
    );
    assert.ok(
      general.some((it) => it.label === "Point" && it.kind === 22),
      "struct names have Struct kind",
    );
    assert.ok(
      general.some((it) => it.label === "web::" && it.kind === 9),
      "module paths have Module kind",
    );
    const pLine = appText.split("\n").findIndex((l) => l.includes("p.total"));
    const pChar = appText.split("\n")[pLine]!.indexOf("p.total");
    const hover = hoverAt(
      appPath,
      appText,
      { line: pLine, character: pChar },
      analysis,
    );
    assert.ok(
      hover && /let p: Point/.test(hover.contents),
      "hover on p gives its type",
    );
    const fnChar = appText.split("\n")[pLine]!.indexOf("double");
    const fnHover = hoverAt(
      appPath,
      appText,
      { line: pLine, character: fnChar + 2 },
      analysis,
    );
    assert.ok(
      fnHover && /fn double\(n: Int\) -> Int/.test(fnHover.contents),
      "hover on function gives its signature",
    );
    assert.ok(
      fnHover && /Doubles a number\./.test(fnHover.contents),
      "hover includes the one-line doc comment",
    );
    const def = definitionAt(
      appPath,
      appText,
      { line: pLine, character: fnChar + 2 },
      analysis,
    );
    assert.ok(def, "definition on imported call resolves");
    assert.equal(def.file, path.resolve(utilPath));
    assert.equal(
      def.range.start.line,
      12,
      "definition lands on the fn double line in util.vel",
    );
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("v0.31 VS Code extension starts velith lsp with no dependencies and handles a missing binary once", () => {
  const pkg = JSON.parse(read("editors/vscode/package.json"));
  assert.equal(pkg.dependencies, undefined, "no dependencies are needed");
  assert.equal(pkg.main, "./extension.js");
  assert.ok(pkg.activationEvents.includes("onLanguage:velith"));
  const props = pkg.contributes.configuration.properties;
  assert.ok(props["velith.server.enabled"] && props["velith.server.command"]);
  const commands = pkg.contributes.commands.map((c: any) => c.command);
  assert.ok(
    commands.includes("velith.restartServer") &&
      commands.includes("velith.stopServer"),
  );
  const source = read("editors/vscode/extension.js");
  assert.ok(
    !source.includes("vscode-languageclient"),
    "the client is written with Node spawn only",
  );
  assert.match(source, /cp\.spawn\(cfg\.command, \["lsp"\]/);
  assert.match(source, /textDocument\/publishDiagnostics/);
  assert.match(source, /createDiagnosticCollection/);
  assert.match(source, /onDidChangeConfiguration/);
  assert.match(source, /showErrorMessage/);
  assert.match(source, /missingReported/);
  assert.match(source, /registerCompletionItemProvider/);
  assert.match(source, /registerHoverProvider/);
  assert.match(source, /registerDefinitionProvider/);
  assert.match(source, /registerDocumentFormattingEditProvider/);
  assert.equal(
    (source.match(/showErrorMessage\(/g) || []).length,
    1,
    "one clear message path for a missing binary",
  );
});

test("v0.31 server advertises intelligence and the editors page lists working features and honest limits", () => {
  const out: any[] = [];
  const server = new VelithLspServer((m) => out.push(m));
  server.handle({ jsonrpc: "2.0", id: 1, method: "initialize", params: {} });
  const caps = out[0].result.capabilities;
  assert.ok(
    caps.completionProvider.triggerCharacters.includes(".") &&
      caps.completionProvider.triggerCharacters.includes(":"),
  );
  assert.equal(caps.hoverProvider, true);
  assert.equal(caps.definitionProvider, true);
  assert.equal(caps.documentFormattingProvider, true);

  const editors = read("docs/editors.html");
  for (const text of [
    "textDocument/completion",
    "textDocument/hover",
    "textDocument/definition",
    "web::fetch",
    "json::parse_text",
    "tensor::zeros",
    "no semantic tokens",
    "references",
    "semantic tokens",
    "textDocument/rename",
    "textDocument/signatureHelp",
    "textDocument/documentSymbol",
  ]) {
    assert.ok(editors.includes(text), `editors page mentions ${text}`);
  }
  assert.match(editors, /style\.css/);
  assert.match(editors, /v0\.81\.0/);
  const readme = read("editors/vscode/README.md");
  assert.match(readme, /velith --version/);
  assert.match(readme, /velith\.server\.command/);
  assert.match(readme, /no call hierarchy/i);
  assert.match(readme, /no build step and no dependencies/i);
});
