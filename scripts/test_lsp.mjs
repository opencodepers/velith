#!/usr/bin/env node
// Spawns the real Velith language server (`velith lsp` via the CLI) and checks
// JSON-RPC framing, diagnostics, formatting, clean errors and bad input.
// Run from the repository root: node scripts/test_lsp.mjs

import { spawn } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import process from "node:process";
import { fileURLToPath, pathToFileURL } from "node:url";
import assert from "node:assert/strict";
import { EXPECTED_SUITE_CHECKS } from "./doc_counts.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const cli = path.join(root, "compiler", "src", "cli.ts");

let checks = 0;
function check(cond, label) {
  checks++;
  assert.ok(cond, label);
}

function encode(message) {
  const body = Buffer.from(JSON.stringify(message), "utf8");
  return Buffer.concat([Buffer.from(`Content-Length: ${body.length}\r\n\r\n`, "ascii"), body]);
}

const child = spawn(process.execPath, [cli, "lsp"], { cwd: root, stdio: ["pipe", "pipe", "pipe"] });
let stderr = "";
child.stderr.on("data", (d) => {
  stderr += d.toString();
});

let buffer = Buffer.alloc(0);
let nextId = 1;
const pending = new Map();
const notifications = [];
const waiters = [];
const nullErrors = [];
const nullErrorWaiters = [];

function dispatch(message) {
  if (typeof message.method === "string") {
    const entry = { method: message.method, params: message.params };
    const index = waiters.findIndex((w) => w.method === entry.method);
    if (index >= 0) {
      const [w] = waiters.splice(index, 1);
      clearTimeout(w.timer);
      w.resolve(entry);
    } else {
      notifications.push(entry);
    }
    return;
  }
  if (Object.prototype.hasOwnProperty.call(message, "id")) {
    if (message.id === null) {
      if (message.error) {
        const index = nullErrorWaiters.findIndex(() => true);
        if (index >= 0) {
          const [w] = nullErrorWaiters.splice(index, 1);
          clearTimeout(w.timer);
          w.resolve(message.error);
        } else {
          nullErrors.push(message.error);
        }
      }
      return;
    }
    const p = pending.get(message.id);
    if (p) {
      pending.delete(message.id);
      clearTimeout(p.timer);
      if (message.error) p.reject(Object.assign(new Error(message.error.message), { code: message.error.code }));
      else p.resolve(message.result);
    }
  }
}

child.stdout.on("data", (chunk) => {
  buffer = Buffer.concat([buffer, chunk]);
  for (;;) {
    const headerEnd = buffer.indexOf("\r\n\r\n");
    if (headerEnd < 0) return;
    const header = buffer.subarray(0, headerEnd).toString("ascii");
    const match = /content-length:\s*(\d+)/i.exec(header);
    assert.ok(match, `response has Content-Length: ${header}`);
    const length = Number.parseInt(match[1], 10);
    const start = headerEnd + 4;
    if (buffer.length < start + length) return;
    const body = buffer.subarray(start, start + length).toString("utf8");
    buffer = buffer.subarray(start + length);
    dispatch(JSON.parse(body));
  }
});

function send(message) {
  child.stdin.write(encode(message));
}

function notify(method, params) {
  send({ jsonrpc: "2.0", method, params });
}

function request(method, params) {
  const id = nextId++;
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      pending.delete(id);
      reject(new Error(`timeout waiting for response to ${method}`));
    }, 8000);
    pending.set(id, { resolve, reject, timer });
    send({ jsonrpc: "2.0", id, method, params });
  });
}

function waitNotification(method) {
  const existing = notifications.findIndex((n) => n.method === method);
  if (existing >= 0) return Promise.resolve(notifications.splice(existing, 1)[0]);
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(`timeout waiting for notification ${method}`)), 8000);
    waiters.push({ method, resolve, reject, timer });
  });
}

function waitNullError() {
  if (nullErrors.length > 0) return Promise.resolve(nullErrors.shift());
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error("timeout waiting for parse error")), 8000);
    nullErrorWaiters.push({ resolve, reject, timer });
  });
}

function waitExit() {
  return new Promise((resolve, reject) => {
    if (child.exitCode !== null) return resolve(child.exitCode);
    const timer = setTimeout(() => reject(new Error("timeout waiting for server exit")), 8000);
    child.once("close", (code) => {
      clearTimeout(timer);
      resolve(code);
    });
  });
}

try {
  // 1. Initialize handshake.
  const init = await request("initialize", { processId: null, rootUri: null, capabilities: {} });
  check(init && init.serverInfo && init.serverInfo.name === "velith-lsp", "initialize returns velith-lsp serverInfo");
  check(init.capabilities && init.capabilities.documentFormattingProvider === true, "initialize advertises formatting");
  check(
    init.capabilities &&
      init.capabilities.textDocumentSync &&
      init.capabilities.textDocumentSync.openClose === true &&
      init.capabilities.textDocumentSync.change === 1,
    "initialize advertises full-text open/change sync",
  );
  check(init.capabilities && init.capabilities.completionProvider && Array.isArray(init.capabilities.completionProvider.triggerCharacters), "initialize advertises completion");
  check(init.capabilities && init.capabilities.hoverProvider === true, "initialize advertises hover");
  check(init.capabilities && init.capabilities.definitionProvider === true, "initialize advertises definition");
  check(init.capabilities && init.capabilities.renameProvider && init.capabilities.renameProvider.prepareProvider === true, "initialize advertises rename with prepare support");
  check(init.capabilities && init.capabilities.referencesProvider === true, "initialize advertises references");
  check(
    init.capabilities &&
      init.capabilities.signatureHelpProvider &&
      Array.isArray(init.capabilities.signatureHelpProvider.triggerCharacters) &&
      init.capabilities.signatureHelpProvider.triggerCharacters.includes("(") &&
      init.capabilities.signatureHelpProvider.triggerCharacters.includes(","),
    "initialize advertises signature help with ( and , triggers",
  );
  check(init.capabilities && init.capabilities.documentSymbolProvider === true, "initialize advertises document symbols");
  check(init.capabilities && init.capabilities.workspaceSymbolProvider === true, "initialize advertises workspace symbols");
  check(init.capabilities && init.capabilities.codeActionProvider === true, "initialize advertises code actions");
  check(init.capabilities && init.capabilities.inlayHintProvider === true, "initialize advertises inlay hints");
  notify("initialized", {});

  // 2. didOpen with a known type error publishes a real compiler diagnostic.
  const badUri = "file:///tmp/velith_lsp_bad.vel";
  const badText = 'fn main() {\n    let n: Int = "oops"\n    print(n)\n}\n';
  notify("textDocument/didOpen", {
    textDocument: { uri: badUri, languageId: "velith", version: 1, text: badText },
  });
  const badDiag = await waitNotification("textDocument/publishDiagnostics");
  check(badDiag.params.uri === badUri, "diagnostics are published for the opened file");
  check(badDiag.params.diagnostics.length === 1, "bad file gives exactly one diagnostic");
  const d0 = badDiag.params.diagnostics[0];
  check(d0.code === "E0301", "diagnostic code is E0301");
  check(d0.severity === 1 && d0.source === "velith", "diagnostic is an error from velith");
  check(/type mismatch/.test(d0.message), "diagnostic message is the compiler message");
  check(d0.range.start.line === 1 && d0.range.start.character === 17, "diagnostic line/column match the compiler (line 2, col 18)");
  check(d0.data && typeof d0.data.help === "string", "diagnostic carries the compiler help text");

  // 3. didChange publishes fresh diagnostics (valid clears, bad returns).
  const validUri = "file:///tmp/velith_lsp_valid.vel";
  const unformatted = "fn main(){let x:Int=1\nprint(x)\n}\n";
  const formattedText = "fn main() {\n    let x: Int = 1\n    print(x)\n}\n";
  notify("textDocument/didChange", {
    textDocument: { uri: badUri, version: 2 },
    contentChanges: [{ text: unformatted }],
  });
  const cleared = await waitNotification("textDocument/publishDiagnostics");
  check(cleared.params.uri === badUri && cleared.params.version === 2, "didChange publishes for the changed version");
  check(cleared.params.diagnostics.length === 0, "didChange to valid text clears diagnostics");

  notify("textDocument/didChange", {
    textDocument: { uri: badUri, version: 3 },
    contentChanges: [{ text: badText }],
  });
  const changedBad = await waitNotification("textDocument/publishDiagnostics");
  check(
    changedBad.params.diagnostics.length === 1 && changedBad.params.diagnostics[0].code === "E0301",
    "didChange back to bad text publishes E0301 again",
  );

  // 4. didOpen valid file and formatting returns one full-document TextEdit.
  notify("textDocument/didOpen", {
    textDocument: { uri: validUri, languageId: "velith", version: 1, text: unformatted },
  });
  const validDiag = await waitNotification("textDocument/publishDiagnostics");
  check(validDiag.params.uri === validUri && validDiag.params.diagnostics.length === 0, "valid file publishes no diagnostics");

  const edits = await request("textDocument/formatting", {
    textDocument: { uri: validUri },
    options: { tabSize: 4, insertSpaces: true },
  });
  check(Array.isArray(edits) && edits.length === 1, "formatting returns exactly one TextEdit");
  check(edits[0].range.start.line === 0 && edits[0].range.start.character === 0, "format edit starts at 0:0");
  check(edits[0].range.end.line === 3 && edits[0].range.end.character === 0, "format edit covers the whole document");
  check(edits[0].newText === formattedText, "format edit text equals the formatter output");

  const typeErrorFormat = await request("textDocument/formatting", {
    textDocument: { uri: badUri },
    options: { tabSize: 4, insertSpaces: true },
  });
  check(
    Array.isArray(typeErrorFormat) && typeErrorFormat.length === 1 && /let n: Int = "oops"/.test(typeErrorFormat[0].newText),
    "formatting a file with a type error still returns formatter edits",
  );

  // 5. didClose clears diagnostics.
  notify("textDocument/didClose", { textDocument: { uri: validUri } });
  const closed = await waitNotification("textDocument/publishDiagnostics");
  check(
    closed.params.uri === validUri && Array.isArray(closed.params.diagnostics) && closed.params.diagnostics.length === 0,
    "didClose clears diagnostics",
  );

  // 6. Unknown methods are cleanly declined.
  let hoverError = null;
  try {
    await request("textDocument/semanticTokens/full", { textDocument: { uri: badUri } });
  } catch (e) {
    hoverError = e;
  }
  check(hoverError && hoverError.code === -32601, "unknown request returns -32601 Method not found");

  // 7. Bad input (invalid JSON and missing Content-Length) does not kill the server.
  const invalidBody = Buffer.from("{not json", "utf8");
  child.stdin.write(Buffer.concat([Buffer.from(`Content-Length: ${invalidBody.length}\r\n\r\n`, "ascii"), invalidBody]));
  const parseError = await waitNullError();
  check(parseError.code === -32700, "invalid JSON gets a -32700 parse error");
  child.stdin.write(Buffer.from("X-Nope: 1\r\n\r\n", "ascii"));
  const missingHeader = await waitNullError();
  check(missingHeader.code === -32700, "missing Content-Length gets a -32700 parse error");

  // 8. A partial file publishes a real syntax diagnostic and the server stays alive.
  const partialUri = "file:///tmp/velith_lsp_partial.vel";
  notify("textDocument/didOpen", {
    textDocument: { uri: partialUri, languageId: "velith", version: 1, text: "fn main() {\n" },
  });
  const partialDiag = await waitNotification("textDocument/publishDiagnostics");
  check(partialDiag.params.uri === partialUri, "partial file still gets diagnostics");
  check(
    partialDiag.params.diagnostics.length === 1 && /^E[0-9]{4}$/.test(partialDiag.params.diagnostics[0].code),
    "partial file diagnostic has a compiler error code",
  );
  const partialFormat = await request("textDocument/formatting", {
    textDocument: { uri: partialUri },
    options: { tabSize: 4, insertSpaces: true },
  });
  check(partialFormat === null, "formatting a file with a parse error returns null edits");
  const stillWorks = await request("textDocument/formatting", {
    textDocument: { uri: badUri },
    options: { tabSize: 4, insertSpaces: true },
  });
  check(Array.isArray(stillWorks), "server answers a request after bad input and a partial file");

  // 8b. Real two-file project: completion, hover and definition use compiler data.
  const projectDir = mkdtempSync(path.join(tmpdir(), "velith-lsp-project-"));
  const utilPath = path.join(projectDir, "util.vel");
  const appPath = path.join(projectDir, "app.vel");
  const utilText = [
    "// A point on the grid.",
    "struct Point {",
    "    x: Int,",
    "    y: Int,",
    "}",
    "",
    "enum Kind {",
    "    Small,",
    "    Big,",
    "    Pair(Int, Int),",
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
    "fn mix(a: Int, b: String, c: Float) -> String {",
    "    return b",
    "}",
    "",
    "fn pair3(a: Int, b: Int, c: Int) -> Int {",
    "    return a + b + c",
    "}",
    "",
    "fn collision() -> Int {",
    "    let a = 1",
    "    let b = 2",
    "    return a + b",
    "}",
    "",
    "fn with_nested(n: Int) -> Int {",
    "    fn helper(x: Int) -> Int {",
    "        return x + 1",
    "    }",
    "    return helper(n)",
    "}",
    "",
    "fn (p: Point) shift(dx: Int, dy: Int) -> Point {",
    "    return Point { x: p.x + dx, y: p.y + dy }",
    "}",
    "",
    "#[test]",
    "fn point_test() {",
    "    let p = Point { x: 1, y: 2 }",
    "    assert(p.total() == 3)",
    "}",
    "",
  ].join("\n");
  const appText = [
    "import util",
    "import web",
    "",
    "// Entry point.",
    "fn main() {",
    "    let p = util::Point { x: 2, y: 3 }",
    "    let n = util::double(p.total())",
    "    print(n)",
    "}",
    "",
  ].join("\n");
  writeFileSync(utilPath, utilText);
  writeFileSync(appPath, appText);
  const utilUri = pathToFileURL(utilPath).toString();
  const appUri = pathToFileURL(appPath).toString();
  const appLines = appText.split("\n");
  const posOn = (needle, occurrence = 0, delta = 0) => {
    let seen = 0;
    for (let line = 0; line < appLines.length; line++) {
      let from = 0;
      for (;;) {
        const at = appLines[line].indexOf(needle, from);
        if (at < 0) break;
        if (seen === occurrence) return { line, character: at + delta };
        seen++;
        from = at + 1;
      }
    }
    throw new Error(`needle not found: ${needle}`);
  };
  notify("textDocument/didOpen", { textDocument: { uri: utilUri, languageId: "velith", version: 1, text: utilText } });
  const utilDiag = await waitNotification("textDocument/publishDiagnostics");
  check(utilDiag.params.uri === utilUri && utilDiag.params.diagnostics.length === 0, "temp util.vel opens with no diagnostics");
  notify("textDocument/didOpen", { textDocument: { uri: appUri, languageId: "velith", version: 1, text: appText } });
  const appDiag = await waitNotification("textDocument/publishDiagnostics");
  check(appDiag.params.uri === appUri && appDiag.params.diagnostics.length === 0, "temp app.vel imports util.vel with no diagnostics");

  // Completion after `web::` must contain `web::fetch` with Function kind.
  const probeUri = pathToFileURL(path.join(projectDir, "probe.vel")).toString();
  const probeWeb = "import web\nfn main() {\n    web::\n}\n";
  notify("textDocument/didOpen", { textDocument: { uri: probeUri, languageId: "velith", version: 1, text: probeWeb } });
  await waitNotification("textDocument/publishDiagnostics");
  const webItems = await request("textDocument/completion", { textDocument: { uri: probeUri }, position: { line: 2, character: 9 } });
  const fetchItem = Array.isArray(webItems) ? webItems.find((it) => it.label === "web::fetch") : null;
  check(Boolean(fetchItem), "completion after web:: contains web::fetch");
  check(fetchItem && fetchItem.kind === 3, "web::fetch is marked as a function");
  const jsonItems = await (async () => {
    const text = "fn main() {\n    json::\n}\n";
    notify("textDocument/didChange", { textDocument: { uri: probeUri, version: 2 }, contentChanges: [{ text }] });
    await waitNotification("textDocument/publishDiagnostics");
    return request("textDocument/completion", { textDocument: { uri: probeUri }, position: { line: 1, character: 10 } });
  })();
  check(Array.isArray(jsonItems) && jsonItems.some((it) => it.label === "json::parse_text" && it.kind === 3), "completion after json:: contains json::parse_text");
  const mathItems = await (async () => {
    const text = "fn main() {\n    math::\n}\n";
    notify("textDocument/didChange", { textDocument: { uri: probeUri, version: 3 }, contentChanges: [{ text }] });
    await waitNotification("textDocument/publishDiagnostics");
    return request("textDocument/completion", { textDocument: { uri: probeUri }, position: { line: 1, character: 10 } });
  })();
  check(Array.isArray(mathItems) && mathItems.some((it) => it.label === "math::sqrt" && it.kind === 3), "completion after math:: contains math::sqrt");
  check(Array.isArray(mathItems) && mathItems.some((it) => it.label === "math::exp" && it.kind === 3), "completion after math:: contains math::exp");
  check(Array.isArray(mathItems) && mathItems.some((it) => it.label === "math::PI" && it.kind === 21), "completion after math:: contains math::PI as a constant");
  const timeItems = await (async () => {
    const text = "fn main() {\n    time::\n}\n";
    notify("textDocument/didChange", { textDocument: { uri: probeUri, version: 30 }, contentChanges: [{ text }] });
    await waitNotification("textDocument/publishDiagnostics");
    return request("textDocument/completion", { textDocument: { uri: probeUri }, position: { line: 1, character: 10 } });
  })();
  check(Array.isArray(timeItems) && timeItems.some((it) => it.label === "time::now_ms" && it.kind === 3), "completion after time:: contains time::now_ms");
  check(Array.isArray(timeItems) && timeItems.some((it) => it.label === "time::sleep_ms" && it.kind === 3), "completion after time:: contains time::sleep_ms");
  const formatItems = await (async () => {
    const text = "import std::format as fmt\nfn main() {\n    fmt::\n}\n";
    notify("textDocument/didChange", { textDocument: { uri: probeUri, version: 31 }, contentChanges: [{ text }] });
    await waitNotification("textDocument/publishDiagnostics");
    return request("textDocument/completion", { textDocument: { uri: probeUri }, position: { line: 2, character: 9 } });
  })();
  check(Array.isArray(formatItems) && formatItems.some((it) => it.label === "fmt::format_fixed" && it.kind === 3), "completion after fmt:: contains fmt::format_fixed");
  const netItems = await (async () => {
    const text = "import std::net as net\nfn main() {\n    net::\n}\n";
    notify("textDocument/didChange", { textDocument: { uri: probeUri, version: 32 }, contentChanges: [{ text }] });
    await waitNotification("textDocument/publishDiagnostics");
    return request("textDocument/completion", { textDocument: { uri: probeUri }, position: { line: 2, character: 9 } });
  })();
  check(Array.isArray(netItems) && netItems.some((it) => it.label === "net::connect" && it.kind === 3), "completion after net:: contains net::connect");
  check(Array.isArray(netItems) && netItems.some((it) => it.label === "net::parse_addr" && it.kind === 3), "completion after net:: contains net::parse_addr");
  check(Array.isArray(netItems) && netItems.some((it) => it.label === "net::poll" && it.kind === 3), "completion after net:: contains net::poll");
  const httpItems = await (async () => {
    const text = "import std::http as http\nfn main() {\n    http::\n}\n";
    notify("textDocument/didChange", { textDocument: { uri: probeUri, version: 33 }, contentChanges: [{ text }] });
    await waitNotification("textDocument/publishDiagnostics");
    return request("textDocument/completion", { textDocument: { uri: probeUri }, position: { line: 2, character: 10 } });
  })();
  check(Array.isArray(httpItems) && httpItems.some((it) => it.label === "http::get_json" && it.kind === 3), "completion after http:: contains http::get_json");
  check(Array.isArray(httpItems) && httpItems.some((it) => it.label === "http::server" && it.kind === 3), "completion after http:: contains http::server");
  const tensorItems = await (async () => {
    const text = "fn main() {\n    tensor::\n}\n";
    notify("textDocument/didChange", { textDocument: { uri: probeUri, version: 4 }, contentChanges: [{ text }] });
    await waitNotification("textDocument/publishDiagnostics");
    return request("textDocument/completion", { textDocument: { uri: probeUri }, position: { line: 1, character: 12 } });
  })();
  check(Array.isArray(tensorItems) && tensorItems.some((it) => it.label === "tensor::zeros" && it.kind === 3), "completion after tensor:: contains tensor::zeros");
  const ioItems = await (async () => {
    const text = "import std::io\nfn main() {\n    io::\n}\n";
    notify("textDocument/didChange", { textDocument: { uri: probeUri, version: 5 }, contentChanges: [{ text }] });
    await waitNotification("textDocument/publishDiagnostics");
    return request("textDocument/completion", { textDocument: { uri: probeUri }, position: { line: 2, character: 8 } });
  })();
  check(Array.isArray(ioItems) && ioItems.some((it) => it.label === "io::read_file" && it.kind === 3), "completion after io:: contains io::read_file");

  // Dot completion for List methods recovers from an incomplete buffer.
  const listText = "fn main() {\n    let xs: List<Int> = [1]\n    xs.\n}\n";
  notify("textDocument/didChange", { textDocument: { uri: probeUri, version: 6 }, contentChanges: [{ text: listText }] });
  await waitNotification("textDocument/publishDiagnostics");
  const listItems = await request("textDocument/completion", { textDocument: { uri: probeUri }, position: { line: 2, character: 7 } });
  check(Array.isArray(listItems) && listItems.some((it) => it.label === "map" && it.kind === 2) && listItems.some((it) => it.label === "fold" && it.kind === 2), "completion after a List dot has map and fold methods");
  const mapText = "fn main() {\n    let m = Map::new()\n    m.\n}\n";
  notify("textDocument/didChange", { textDocument: { uri: probeUri, version: 7 }, contentChanges: [{ text: mapText }] });
  await waitNotification("textDocument/publishDiagnostics");
  const mapItems = await request("textDocument/completion", { textDocument: { uri: probeUri }, position: { line: 2, character: 6 } });
  check(Array.isArray(mapItems) && mapItems.some((it) => it.label === "insert" && it.kind === 2), "completion after a Map dot has insert method");
  const optionText = "fn main() {\n    let o: Option<Int> = Some(1)\n    o.\n}\n";
  notify("textDocument/didChange", { textDocument: { uri: probeUri, version: 8 }, contentChanges: [{ text: optionText }] });
  await waitNotification("textDocument/publishDiagnostics");
  const optionItems = await request("textDocument/completion", { textDocument: { uri: probeUri }, position: { line: 2, character: 6 } });
  check(Array.isArray(optionItems) && optionItems.some((it) => it.label === "unwrap_or" && it.kind === 2), "completion after an Option dot has unwrap_or method");

  // General completion in the real project: keywords, types, functions, structs, enums, variants, modules.
  const generalItems = await request("textDocument/completion", { textDocument: { uri: appUri }, position: { line: 7, character: 0 } });
  const hasItem = (label, kind) => Array.isArray(generalItems) && generalItems.some((it) => it.label === label && it.kind === kind);
  check(hasItem("fn", 14), "general completion has fn as a keyword");
  check(hasItem("Int", 14), "general completion has built-in type Int");
  check(hasItem("print", 3), "general completion has built-in function print");
  check(hasItem("main", 3) && hasItem("Point", 22), "general completion has module functions and struct names");
  check(hasItem("Kind", 13) && hasItem("Small", 20), "general completion has enum names and variants");
  check(hasItem("web::", 9), "general completion has module paths");
  check(Array.isArray(generalItems) && generalItems.some((it) => it.label === "p" && it.kind === 6), "general completion has local variables");

  // Hover on a variable shows its compiler type.
  const hoverVar = await request("textDocument/hover", { textDocument: { uri: appUri }, position: posOn("p.total") });
  check(hoverVar && hoverVar.contents && /let p: Point/.test(hoverVar.contents.value), "hover on variable p shows let p: Point");
  const hoverFn = await request("textDocument/hover", { textDocument: { uri: appUri }, position: posOn("double", 0, 2) });
  check(
    hoverFn && hoverFn.contents && /fn double\(n: Int\) -> Int/.test(hoverFn.contents.value) && /Doubles a number\./.test(hoverFn.contents.value),
    "hover on imported function shows signature and one-line doc comment",
  );
  const hoverMethod = await request("textDocument/hover", { textDocument: { uri: appUri }, position: posOn("total", 0, 1) });
  check(hoverMethod && hoverMethod.contents && /fn \(p: Point\) total\(\) -> Int/.test(hoverMethod.contents.value), "hover on struct method shows its signature");

  // Definition jumps to the declaration line and file across modules.
  const defFn = await request("textDocument/definition", { textDocument: { uri: appUri }, position: posOn("double", 0, 2) });
  const utilLines = utilText.split("\n");
  const doubleLine = utilLines.findIndex((line) => line.startsWith("fn double("));
  const totalLine = utilLines.findIndex((line) => line.startsWith("fn (p: Point) total("));
  check(defFn && defFn.uri === utilUri && defFn.range.start.line === doubleLine, "definition on imported call jumps to util.vel declaration line");
  const defMethod = await request("textDocument/definition", { textDocument: { uri: appUri }, position: posOn("total", 0, 1) });
  check(defMethod && defMethod.uri === utilUri && defMethod.range.start.line === totalLine, "definition on struct method call jumps to its declaration");
  const defLocal = await request("textDocument/definition", { textDocument: { uri: appUri }, position: posOn("p.total") });
  check(defLocal && defLocal.uri === appUri && defLocal.range.start.line === 5, "definition on local variable jumps to its let line");

  // 8c. Cut-off files (mid-function, mid-string, mid-comment) never crash the server.
  const partialCases = [
    { uri: "file:///tmp/velith_lsp_cut_string.vel", text: 'fn main() {\n    let s = "cut off', code: "E0102" },
    { uri: "file:///tmp/velith_lsp_cut_comment.vel", text: "fn main() {\n    /* cut off", code: "E0104" },
  ];
  for (const c of partialCases) {
    notify("textDocument/didOpen", { textDocument: { uri: c.uri, languageId: "velith", version: 1, text: c.text } });
    const diag = await waitNotification("textDocument/publishDiagnostics");
    check(diag.params.uri === c.uri && diag.params.diagnostics.length === 1 && diag.params.diagnostics[0].code === c.code, `cut-off file gives compiler diagnostic ${c.code}`);
    const comp = await request("textDocument/completion", { textDocument: { uri: c.uri }, position: { line: 1, character: 8 } });
    const hov = await request("textDocument/hover", { textDocument: { uri: c.uri }, position: { line: 0, character: 3 } });
    const def = await request("textDocument/definition", { textDocument: { uri: c.uri }, position: { line: 0, character: 3 } });
    check(comp === null || Array.isArray(comp), `completion on cut-off file returns a clean result (${c.code})`);
    check(hov === null, `hover on cut-off file returns null (${c.code})`);
    check(def === null, `definition on cut-off file returns null (${c.code})`);
  }
  const aliveAfterCut = await request("textDocument/completion", { textDocument: { uri: probeUri }, position: { line: 1, character: 10 } });
  check(aliveAfterCut === null || Array.isArray(aliveAfterCut), "server still answers after cut-off string and comment files");

  // 8d. Editor intelligence: rename, references, signature help, document symbols.
  const offsetPos = (text, off) => {
    const before = text.slice(0, off);
    const line = before.split("\n").length - 1;
    return { line, character: off - (before.lastIndexOf("\n") + 1) };
  };
  const posAfter = (text, needle, delta = 0, occurrence = 0) => {
    let idx = -1;
    let from = 0;
    for (let i = 0; i <= occurrence; i++) {
      idx = text.indexOf(needle, from);
      if (idx < 0) throw new Error(`needle not found: ${needle}`);
      from = idx + 1;
    }
    return offsetPos(text, idx + needle.length + delta);
  };
  const posAtNeedle = (text, needle, delta = 0, occurrence = 0) => {
    let idx = -1;
    let from = 0;
    for (let i = 0; i <= occurrence; i++) {
      idx = text.indexOf(needle, from);
      if (idx < 0) throw new Error(`needle not found: ${needle}`);
      from = idx + 1;
    }
    return offsetPos(text, idx + delta);
  };
  const requestError = async (method, params) => {
    try {
      await request(method, params);
      return null;
    } catch (e) {
      return e;
    }
  };
  const rangeEq = (a, b) => a.start.line === b.start.line && a.start.character === b.start.character && a.end.line === b.end.line && a.end.character === b.end.character;

  const sigPath = path.join(projectDir, "sig.vel");
  const variantPath = path.join(projectDir, "variant.vel");
  const sigText = [
    "import util",
    "import std::io",
    "",
    "fn main() {",
    "    let p = util::Point { x: 1, y: 2 }",
    "    let q = p.shift(4, 5)",
    '    let a = util::mix(1, "two, three", 3.0)',
    '    let b = util::mix(util::pair3(1, 2, 3), "x{util::double(2)}, y", 4.0)',
    '    let c = io::read_file("file.txt")',
    "    print(a)",
    "    print(q.x)",
    "}",
    "",
  ].join("\n");
  const variantText = [
    "import util",
    "",
    "fn main() {",
    "    let k = util::Kind::Small",
    "    let m = match k {",
    "        util::Kind::Small => 1,",
    "        util::Kind::Big => 2,",
    "        util::Kind::Pair(a, b) => a + b,",
    "    }",
    "    print(m)",
    "}",
    "",
  ].join("\n");
  writeFileSync(sigPath, sigText);
  writeFileSync(variantPath, variantText);
  const sigUri = pathToFileURL(sigPath).toString();
  const variantUri = pathToFileURL(variantPath).toString();
  notify("textDocument/didOpen", { textDocument: { uri: sigUri, languageId: "velith", version: 1, text: sigText } });
  const sigDiag = await waitNotification("textDocument/publishDiagnostics");
  check(sigDiag.params.uri === sigUri && sigDiag.params.diagnostics.length === 0, "temp sig.vel opens with no diagnostics" + (sigDiag.params.diagnostics[0] ? `: ${sigDiag.params.diagnostics[0].message}` : ""));
  notify("textDocument/didOpen", { textDocument: { uri: variantUri, languageId: "velith", version: 1, text: variantText } });
  const variantDiag = await waitNotification("textDocument/publishDiagnostics");
  check(variantDiag.params.uri === variantUri && variantDiag.params.diagnostics.length === 0, "temp variant.vel opens with no diagnostics" + (variantDiag.params.diagnostics[0] ? `: ${variantDiag.params.diagnostics[0].message}` : ""));

  // prepareRename: renameable symbols and non-renameable text.
  const prepFn = await request("textDocument/prepareRename", { textDocument: { uri: appUri }, position: posOn("double", 0, 2) });
  check(prepFn && prepFn.placeholder === "double" && prepFn.range.start.line === 6 && prepFn.range.start.character === appLines[6].indexOf("double") && prepFn.range.end.character === appLines[6].indexOf("double") + 6, "prepareRename on imported function returns its exact range and placeholder");
  const prepLocal = await request("textDocument/prepareRename", { textDocument: { uri: appUri }, position: posOn("p.total") });
  check(prepLocal && prepLocal.placeholder === "p", "prepareRename on a local variable works");
  const prepMethod = await request("textDocument/prepareRename", { textDocument: { uri: appUri }, position: posOn("total", 0, 1) });
  check(prepMethod && prepMethod.placeholder === "total", "prepareRename on a struct method works");
  const prepPrint = await request("textDocument/prepareRename", { textDocument: { uri: sigUri }, position: posAtNeedle(sigText, "print(a)", 1) });
  check(prepPrint === null, "prepareRename on built-in print returns null");
  const prepKeyword = await request("textDocument/prepareRename", { textDocument: { uri: utilUri }, position: posAtNeedle(utilText, "fn double", 0) });
  check(prepKeyword === null, "prepareRename on keyword returns null");
  const prepStd = await request("textDocument/prepareRename", { textDocument: { uri: sigUri }, position: posAtNeedle(sigText, "io::read_file", 4) });
  check(prepStd === null, "prepareRename on std/ stdlib member returns null");
  const prepUnknown = await request("textDocument/prepareRename", { textDocument: { uri: utilUri }, position: posAtNeedle(utilText, "// A point", 5) });
  check(prepUnknown === null, "prepareRename on comment text returns null");

  // Invalid identifiers and colliding names are refused with clean errors.
  const invalidErr = await requestError("textDocument/rename", { textDocument: { uri: appUri }, position: posOn("double", 0, 2), newName: "1bad" });
  check(invalidErr && invalidErr.code === -32602 && /invalid identifier/.test(invalidErr.message), "rename refuses invalid identifier with -32602");
  const keywordErr = await requestError("textDocument/rename", { textDocument: { uri: appUri }, position: posOn("double", 0, 2), newName: "fn" });
  check(keywordErr && keywordErr.code === -32602 && /invalid identifier/.test(keywordErr.message), "rename refuses keyword new name");
  const collideErr = await requestError("textDocument/rename", { textDocument: { uri: appUri }, position: posOn("double", 0, 2), newName: "mix" });
  check(collideErr && collideErr.code === -32602 && /already exists in the same scope/.test(collideErr.message), "rename refuses existing top-level declaration collision");
  const localCollideErr = await requestError("textDocument/rename", { textDocument: { uri: utilUri }, position: posAtNeedle(utilText, "let a = 1", 4), newName: "b" });
  check(localCollideErr && localCollideErr.code === -32602 && /already exists in the same scope/.test(localCollideErr.message), "rename refuses local declaration collision in the same scope");

  // Rename imported function: exact edits in util.vel and app.vel.
  const renameDouble = await request("textDocument/rename", { textDocument: { uri: appUri }, position: posOn("double", 0, 2), newName: "triple" });
  check(renameDouble && renameDouble.changes && Object.keys(renameDouble.changes).length === 2, "rename function produces edits in exactly two files");
  const editUtilFile = renameDouble.changes[utilUri];
  const editAppFile = renameDouble.changes[appUri];
  const doubleDeclRange = { start: { line: doubleLine, character: utilLines[doubleLine].indexOf("double") }, end: { line: doubleLine, character: utilLines[doubleLine].indexOf("double") + 6 } };
  const appDoubleLine = appLines.findIndex((line) => line.includes("util::double"));
  const appDoubleChar = appLines[appDoubleLine].indexOf("double");
  const appDoubleRange = { start: { line: appDoubleLine, character: appDoubleChar }, end: { line: appDoubleLine, character: appDoubleChar + 6 } };
  check(Array.isArray(editUtilFile) && editUtilFile.length === 1 && editUtilFile[0].newText === "triple" && rangeEq(editUtilFile[0].range, doubleDeclRange), "rename function has exact declaration range in util.vel");
  check(Array.isArray(editAppFile) && editAppFile.length === 1 && editAppFile[0].newText === "triple" && rangeEq(editAppFile[0].range, appDoubleRange), "rename function has exact qualified call range in app.vel");

  // References with and without declaration, across files.
  const refsWith = await request("textDocument/references", { textDocument: { uri: appUri }, position: posOn("double", 0, 2), context: { includeDeclaration: true } });
  const refsWithout = await request("textDocument/references", { textDocument: { uri: appUri }, position: posOn("double", 0, 2), context: { includeDeclaration: false } });
  check(Array.isArray(refsWith) && refsWith.length === 2 && refsWith.some((l) => l.uri === utilUri && rangeEq(l.range, doubleDeclRange)) && refsWith.some((l) => l.uri === appUri && rangeEq(l.range, appDoubleRange)), "references with includeDeclaration include declaration and cross-file use");
  check(Array.isArray(refsWithout) && refsWithout.length === 1 && refsWithout[0].uri === appUri && rangeEq(refsWithout[0].range, appDoubleRange), "references without includeDeclaration omit the declaration");
  const refsUtil = await request("textDocument/references", { textDocument: { uri: utilUri }, position: offsetPos(utilText, utilText.indexOf("fn double") + 3), context: { includeDeclaration: false } });
  check(Array.isArray(refsUtil) && refsUtil.length === 1 && refsUtil[0].uri === appUri, "references from the declaration find the cross-file use only");

  // Rename a struct type across annotations, struct literals and modules.
  const renamePoint = await request("textDocument/rename", { textDocument: { uri: appUri }, position: posOn("Point", 0, 2), newName: "Spot" });
  check(renamePoint && renamePoint.changes && renamePoint.changes[appUri] && renamePoint.changes[utilUri], "rename struct edits app.vel and util.vel");
  const appPointLine = appLines.findIndex((line) => line.includes("util::Point"));
  const pointAppEdit = renamePoint.changes[appUri][0];
  check(renamePoint.changes[appUri].length === 1 && pointAppEdit.newText === "Spot" && rangeEq(pointAppEdit.range, { start: { line: appPointLine, character: appLines[appPointLine].indexOf("Point") }, end: { line: appPointLine, character: appLines[appPointLine].indexOf("Point") + 5 } }), "rename struct edits only the Point segment of util::Point");
  const pointDeclLine = utilLines.findIndex((line) => line.startsWith("struct Point"));
  check(renamePoint.changes[utilUri].some((e) => rangeEq(e.range, { start: { line: pointDeclLine, character: 7 }, end: { line: pointDeclLine, character: 12 } })), "rename struct includes declaration edit");
  check(renamePoint.changes[utilUri].filter((e) => e.newText === "Spot").length >= 5, "rename struct edits method receiver, return types and struct literals");

  // Rename a struct method at declaration and all call sites including #[test].
  const renameTotal = await request("textDocument/rename", { textDocument: { uri: appUri }, position: posOn("total", 0, 1), newName: "sum" });
  check(renameTotal && renameTotal.changes && renameTotal.changes[appUri] && renameTotal.changes[utilUri], "rename method edits app.vel and util.vel");
  const totalDeclLine = utilLines.findIndex((line) => line.startsWith("fn (p: Point) total"));
  const totalChar = utilLines[totalDeclLine].indexOf("total");
  check(renameTotal.changes[utilUri].some((e) => rangeEq(e.range, { start: { line: totalDeclLine, character: totalChar }, end: { line: totalDeclLine, character: totalChar + 5 } })), "rename method includes declaration edit");
  const totalTestLine = utilLines.findIndex((line) => line.includes("p.total() == 3"));
  check(renameTotal.changes[utilUri].some((e) => e.range.start.line === totalTestLine && e.range.start.character === utilLines[totalTestLine].indexOf("total")), "rename method includes call site inside #[test] function");
  const appTotalLine = appLines.findIndex((line) => line.includes("p.total()"));
  const appTotalChar = appLines[appTotalLine].indexOf("total");
  check(renameTotal.changes[appUri].length === 1 && rangeEq(renameTotal.changes[appUri][0].range, { start: { line: appTotalLine, character: appTotalChar }, end: { line: appTotalLine, character: appTotalChar + 5 } }), "rename method edits app method call range");

  // Rename a field at declaration, field access and struct literal.
  const renameField = await request("textDocument/rename", { textDocument: { uri: appUri }, position: posOn("x: 2", 0, 0), newName: "px" });
  check(renameField && renameField.changes && renameField.changes[appUri] && renameField.changes[utilUri], "rename field edits app.vel and util.vel");
  const appFieldLine = appLines.findIndex((line) => line.includes("x: 2"));
  const appFieldChar = appLines[appFieldLine].indexOf("x: 2");
  check(renameField.changes[appUri].length === 1 && rangeEq(renameField.changes[appUri][0].range, { start: { line: appFieldLine, character: appFieldChar }, end: { line: appFieldLine, character: appFieldChar + 1 } }), "rename field edits struct literal field range");
  const fieldDeclLine = utilLines.findIndex((line) => line.trim().startsWith("x: Int"));
  const fieldDeclChar = utilLines[fieldDeclLine].indexOf("x");
  check(renameField.changes[utilUri].some((e) => rangeEq(e.range, { start: { line: fieldDeclLine, character: fieldDeclChar }, end: { line: fieldDeclLine, character: fieldDeclChar + 1 } })), "rename field includes declaration edit");
  check(renameField.changes[utilUri].some((e) => utilLines[e.range.start.line].includes("return p.x + p.y") && e.range.start.character === utilLines[e.range.start.line].indexOf("p.x") + 2), "rename field edits field access p.x");

  // Rename enum variant and enum in expression and match pattern paths across modules.
  const prepVariant = await request("textDocument/prepareRename", { textDocument: { uri: variantUri }, position: posAtNeedle(variantText, "util::Kind::Small", 13) });
  check(prepVariant && prepVariant.placeholder === "Small", "prepareRename on imported enum variant path works");
  const renameVariant = await request("textDocument/rename", { textDocument: { uri: variantUri }, position: posAtNeedle(variantText, "util::Kind::Small", 13), newName: "Tiny" });
  check(renameVariant && renameVariant.changes && renameVariant.changes[variantUri] && renameVariant.changes[utilUri], "rename enum variant edits variant.vel and util.vel");
  check(renameVariant.changes[variantUri].length === 2 && renameVariant.changes[variantUri].every((e) => e.newText === "Tiny"), "rename enum variant edits expression and match pattern uses");
  const smallDeclLine = utilLines.findIndex((line) => line.trim() === "Small,");
  const smallChar = utilLines[smallDeclLine].indexOf("Small");
  check(renameVariant.changes[utilUri].some((e) => rangeEq(e.range, { start: { line: smallDeclLine, character: smallChar }, end: { line: smallDeclLine, character: smallChar + 5 } })), "rename enum variant includes declaration edit");
  const enumLine = utilLines.findIndex((line) => line.startsWith("enum Kind"));
  const renameKind = await request("textDocument/rename", { textDocument: { uri: variantUri }, position: posAtNeedle(variantText, "util::Kind::Small", 6), newName: "Sort" });
  check(renameKind && renameKind.changes && renameKind.changes[variantUri] && renameKind.changes[utilUri], "rename enum edits enum paths and declaration");
  check(renameKind.changes[variantUri].length === 4 && renameKind.changes[utilUri].some((e) => e.range.start.line === enumLine && e.range.start.character === utilLines[enumLine].indexOf("Kind")), "rename enum edits util::Kind paths and declaration");

  // Rename nested function and local variable.
  const renameHelper = await request("textDocument/rename", { textDocument: { uri: utilUri }, position: posAtNeedle(utilText, "fn helper", 3), newName: "bump" });
  check(renameHelper && renameHelper.changes && Object.keys(renameHelper.changes).length === 1 && renameHelper.changes[utilUri].length === 2, "rename nested function edits declaration and call in one file");
  check(renameHelper.changes[utilUri].every((e) => e.newText === "bump"), "rename nested function uses the new name in both edits");
  const renameLocal = await request("textDocument/rename", { textDocument: { uri: utilUri }, position: posAtNeedle(utilText, "let a = 1", 4), newName: "alpha" });
  check(renameLocal && renameLocal.changes && renameLocal.changes[utilUri] && renameLocal.changes[utilUri].length === 2 && renameLocal.changes[utilUri].every((e) => e.newText === "alpha"), "rename local variable edits declaration and use");

  // Signature help: parameters 0, 1 and 2; commas in strings, interpolation and nested calls do not advance it.
  const sig0 = await request("textDocument/signatureHelp", { textDocument: { uri: sigUri }, position: posAfter(sigText, "util::mix(", 0) });
  check(sig0 && sig0.signatures && sig0.signatures.length === 1 && sig0.signatures[0].label === "fn mix(a: Int, b: String, c: Float) -> String", "signature help for imported function shows label and types");
  check(sig0 && sig0.activeParameter === 0 && sig0.signatures[0].parameters.length === 3 && sig0.signatures[0].parameters[0].label === "a: Int" && sig0.signatures[0].parameters[1].label === "b: String" && sig0.signatures[0].parameters[2].label === "c: Float", "signature help at parameter 0 has three parameter labels in order");
  const sig1 = await request("textDocument/signatureHelp", { textDocument: { uri: sigUri }, position: posAfter(sigText, 'util::mix(1, "', 0) });
  check(sig1 && sig1.activeParameter === 1, "signature help at parameter 1 after first comma");
  const sig2 = await request("textDocument/signatureHelp", { textDocument: { uri: sigUri }, position: posAfter(sigText, '"two, three", ', 0) });
  check(sig2 && sig2.activeParameter === 2, "signature help at parameter 2 ignores comma inside string");
  const sigNested = await request("textDocument/signatureHelp", { textDocument: { uri: sigUri }, position: posAfter(sigText, "util::pair3(1, 2, 3), ", 0) });
  check(sigNested && !sigNested.signatures[0].label.includes("pair3") && sigNested.activeParameter === 1, "signature help after nested call comma stays at outer parameter 1");
  const sigInner = await request("textDocument/signatureHelp", { textDocument: { uri: sigUri }, position: posAfter(sigText, "util::pair3(1, 2, 3)", -1) });
  check(sigInner && sigInner.signatures[0].label.includes("pair3") && sigInner.activeParameter === 2, "signature help inside nested call reports the nested function parameter 2");
  const sigInterp = await request("textDocument/signatureHelp", { textDocument: { uri: sigUri }, position: posAfter(sigText, '"x{util::double(2)}, y", ', 0) });
  check(sigInterp && sigInterp.activeParameter === 2 && sigInterp.signatures[0].label.includes("mix"), "signature help after interpolation string stays at outer parameter 2");
  const sigMethod0 = await request("textDocument/signatureHelp", { textDocument: { uri: sigUri }, position: posAfter(sigText, "p.shift(", 0) });
  const sigMethod1 = await request("textDocument/signatureHelp", { textDocument: { uri: sigUri }, position: posAfter(sigText, "p.shift(4, ", 0) });
  check(sigMethod0 && sigMethod0.activeParameter === 0 && sigMethod0.signatures[0].label.includes("fn (p: Point) shift(dx: Int, dy: Int) -> Point") && sigMethod0.signatures[0].parameters[0].label === "dx: Int", "signature help on struct method parameter 0");
  check(sigMethod1 && sigMethod1.activeParameter === 1 && sigMethod1.signatures[0].parameters[1].label === "dy: Int", "signature help on struct method parameter 1");
  const sigBuiltin = await request("textDocument/signatureHelp", { textDocument: { uri: sigUri }, position: posAfter(sigText, "print(", 0) });
  check(sigBuiltin && sigBuiltin.signatures[0].label.includes("fn print(") && sigBuiltin.activeParameter === 0, "signature help for built-in with arguments");
  const sigStd = await request("textDocument/signatureHelp", { textDocument: { uri: sigUri }, position: posAfter(sigText, "io::read_file(", 0) });
  check(sigStd && sigStd.signatures[0].label.includes("io::read_file") && sigStd.signatures[0].parameters[0].label === "arg1: String", "signature help for std/ member");
  const sigOutside = await request("textDocument/signatureHelp", { textDocument: { uri: sigUri }, position: { line: 3, character: 4 } });
  check(sigOutside === null, "signature help outside a call returns null");

  // Document symbols: hierarchical struct fields, enum variants, functions, methods and #[test].
  const docSyms = await request("textDocument/documentSymbol", { textDocument: { uri: utilUri } });
  check(Array.isArray(docSyms), "documentSymbol returns an array");
  const pointSym = docSyms.find((s) => s.name === "Point");
  const kindSym = docSyms.find((s) => s.name === "Kind");
  const doubleSym = docSyms.find((s) => s.name === "double");
  const totalSym = docSyms.find((s) => s.name === "total");
  const testSym = docSyms.find((s) => s.name === "point_test");
  check(pointSym && pointSym.kind === 23 && Array.isArray(pointSym.children) && pointSym.children.map((c) => c.name).join(",") === "x,y", "documentSymbol lists struct Point with field children x and y");
  check(pointSym && pointSym.children.every((c) => c.kind === 8) && pointSym.range.start.character === 0 && pointSym.range.end.line > pointSym.range.start.line, "struct fields have Field kind and full-line ranges");
  check(kindSym && kindSym.kind === 10 && Array.isArray(kindSym.children) && kindSym.children.map((c) => c.name).join(",") === "Small,Big,Pair", "documentSymbol lists enum Kind with nested variants including field variant");
  check(kindSym && kindSym.children.every((c) => c.kind === 22) && kindSym.children.find((c) => c.name === "Pair").detail === "(Int, Int)", "enum variants have EnumMember kind and signature detail");
  check(doubleSym && doubleSym.kind === 12 && totalSym && totalSym.kind === 6, "documentSymbol gives Function kind to functions and Method kind to struct methods");
  check(testSym && testSym.kind === 12 && /\[test\]/.test(testSym.detail || ""), "documentSymbol lists #[test] function with test detail");
  check(doubleSym && doubleSym.range.start.character === 0 && doubleSym.range.end.line > doubleSym.range.start.line && doubleSym.selectionRange.start.character === utilLines[doubleLine].indexOf("double"), "documentSymbol function has full-line range and exact selection range");

  // Unsaved buffers: edits in an open util buffer drive app completion and rename without disk writes.
  const utilTextUnsaved = utilText + "\nfn unsaved_extra(u: Int) -> Int {\n    return u\n}\n";
  notify("textDocument/didChange", { textDocument: { uri: utilUri, version: 2 }, contentChanges: [{ text: utilTextUnsaved }] });
  const utilUnsavedDiag = await waitNotification("textDocument/publishDiagnostics");
  check(utilUnsavedDiag.params.uri === utilUri && utilUnsavedDiag.params.diagnostics.length === 0, "unsaved util buffer publishes no diagnostics");
  const appTextUnsaved = appText.replace("    print(n)\n}", "    print(n)\n    let u = util::unsaved_extra(9)\n    print(u)\n}");
  notify("textDocument/didChange", { textDocument: { uri: appUri, version: 2 }, contentChanges: [{ text: appTextUnsaved }] });
  const appUnsavedDiag = await waitNotification("textDocument/publishDiagnostics");
  check(appUnsavedDiag.params.uri === appUri && appUnsavedDiag.params.diagnostics.length === 0, "app buffer uses unsaved util function with no diagnostics");
  const symsUnsaved = await request("textDocument/documentSymbol", { textDocument: { uri: utilUri } });
  check(Array.isArray(symsUnsaved) && symsUnsaved.some((s) => s.name === "unsaved_extra" && s.kind === 12), "documentSymbol reflects unsaved buffer content");
  const sigUnsaved = await request("textDocument/signatureHelp", { textDocument: { uri: appUri }, position: posAfter(appTextUnsaved, "util::unsaved_extra(", 0) });
  check(sigUnsaved && sigUnsaved.signatures[0].label === "fn unsaved_extra(u: Int) -> Int", "signature help uses unsaved imported function");
  const unsavedUsePos = offsetPos(appTextUnsaved, appTextUnsaved.indexOf("unsaved_extra") + 2);
  const renameUnsaved = await request("textDocument/rename", { textDocument: { uri: appUri }, position: unsavedUsePos, newName: "unsaved_ok" });
  check(renameUnsaved && renameUnsaved.changes && renameUnsaved.changes[appUri] && renameUnsaved.changes[utilUri], "rename works on unsaved cross-file function");
  check(readFileSync(utilPath, "utf8").includes("fn unsaved_extra") === false && readFileSync(appPath, "utf8").includes("unsaved_extra") === false, "unsaved rename did not write files to disk");

  // Broken file: all four new requests return clean empty/null results and never crash or hang.
  const brokenEditorUri = "file:///tmp/velith_lsp_editor_broken.vel";
  const brokenEditorText = "fn main() {\n    let x = \n}\n";
  notify("textDocument/didOpen", { textDocument: { uri: brokenEditorUri, languageId: "velith", version: 1, text: brokenEditorText } });
  const brokenEditorDiag = await waitNotification("textDocument/publishDiagnostics");
  check(brokenEditorDiag.params.uri === brokenEditorUri && brokenEditorDiag.params.diagnostics.length === 1, "broken editor file publishes one syntax diagnostic");
  const brokenPrep = await request("textDocument/prepareRename", { textDocument: { uri: brokenEditorUri }, position: { line: 0, character: 4 } });
  const brokenRename = await request("textDocument/rename", { textDocument: { uri: brokenEditorUri }, position: { line: 0, character: 4 }, newName: "other" });
  const brokenRefs = await request("textDocument/references", { textDocument: { uri: brokenEditorUri }, position: { line: 0, character: 4 }, context: { includeDeclaration: true } });
  const brokenSig = await request("textDocument/signatureHelp", { textDocument: { uri: brokenEditorUri }, position: { line: 1, character: 8 } });
  const brokenSyms = await request("textDocument/documentSymbol", { textDocument: { uri: brokenEditorUri } });
  check(brokenPrep === null && brokenRename === null && Array.isArray(brokenRefs) && brokenRefs.length === 0 && brokenSig === null && Array.isArray(brokenSyms) && brokenSyms.length === 0, "broken file gives null/empty results for all four editor requests");
  const aliveEditor = await request("textDocument/documentSymbol", { textDocument: { uri: utilUri } });
  check(Array.isArray(aliveEditor) && aliveEditor.some((s) => s.name === "unsaved_extra"), "server still answers after a broken file");


  // 8e. v0.63 workspace symbols, quick fixes and inlay hints.
  const wsAPath = path.join(projectDir, "ws_a.vel");
  const wsBPath = path.join(projectDir, "ws_b.vel");
  const wsBrokenPath = path.join(projectDir, "ws_broken.vel");
  const wsADisk = "struct WsAlpha {\n    x: Int,\n}\n\nfn ws_disk_a() -> Int {\n    return 1\n}\n";
  const wsAText = [
    "struct WsAlpha {",
    "    x: Int,",
    "}",
    "",
    "fn ws_disk_a() -> Int {",
    "    return 1",
    "}",
    "",
    "fn ws_unsaved_fn(n: Int) -> Int {",
    "    return n",
    "}",
    "",
    "#[test]",
    "fn ws_test_fn() {",
    "    let p = WsAlpha { x: 1 }",
    "    assert(p.x == 1)",
    "}",
    "",
  ].join("\n");
  const wsBText = [
    "enum WsKind {",
    "    WsSmall,",
    "    WsBig,",
    "}",
    "",
    "fn ws_disk_b(k: WsKind) -> Int {",
    "    return 2",
    "}",
    "",
    "struct WsThing {",
    "    v: Int,",
    "}",
    "",
    "fn (t: WsThing) ws_method(step: Int) -> Int {",
    "    return t.v + step",
    "}",
    "",
  ].join("\n");
  writeFileSync(wsAPath, wsADisk);
  writeFileSync(wsBPath, wsBText);
  writeFileSync(wsBrokenPath, "fn broken_syntax( {\n");
  const wsAUri = pathToFileURL(wsAPath).toString();
  const wsBUri = pathToFileURL(wsBPath).toString();
  notify("textDocument/didOpen", { textDocument: { uri: wsAUri, languageId: "velith", version: 1, text: wsAText } });
  const wsADiag = await waitNotification("textDocument/publishDiagnostics");
  check(wsADiag.params.uri === wsAUri && wsADiag.params.diagnostics.length === 0, "workspace symbol test file opens clean");
  const wsQuery = (q) => request("workspace/symbol", { query: q });
  const wsAlpha = await wsQuery("wsalpha");
  check(Array.isArray(wsAlpha) && wsAlpha.some((x) => x.name === "WsAlpha" && x.kind === 23 && x.containerName === "" && x.location.uri === wsAUri && x.location.range.start.character === 0), "workspace/symbol finds struct with kind, container, file and full-line range");
  const wsUnsaved = await wsQuery("WS_UNSAVED");
  check(Array.isArray(wsUnsaved) && wsUnsaved.some((x) => x.name === "ws_unsaved_fn" && x.kind === 12 && x.location.uri === wsAUri), "workspace/symbol includes unsaved buffer symbols and matches case-insensitively");
  const wsDiskB = await wsQuery("ws_disk_b");
  check(Array.isArray(wsDiskB) && wsDiskB.some((x) => x.name === "ws_disk_b" && x.kind === 12 && x.location.uri === wsBUri), "workspace/symbol indexes another file in the workspace");
  const wsVariant = await wsQuery("wssmall");
  check(Array.isArray(wsVariant) && wsVariant.some((x) => x.name === "WsSmall" && x.kind === 22 && x.containerName === "WsKind" && x.location.uri === wsBUri), "workspace/symbol finds enum variants with containing enum");
  const wsMethod = await wsQuery("ws_method");
  check(Array.isArray(wsMethod) && wsMethod.some((x) => x.name === "ws_method" && x.kind === 6 && x.containerName === "WsThing" && x.location.uri === wsBUri), "workspace/symbol finds struct methods with containing struct");
  const wsTest = await wsQuery("ws_test_fn");
  check(Array.isArray(wsTest) && wsTest.some((x) => x.name === "ws_test_fn" && x.kind === 12 && x.location.uri === wsAUri), "workspace/symbol finds #[test] functions");
  const wsEmpty = await wsQuery("");
  check(Array.isArray(wsEmpty) && wsEmpty.length > 0 && wsEmpty.length <= 100 && wsEmpty.some((x) => x.name === "ws_disk_b"), "workspace/symbol empty query returns a bounded list");
  const wsNone = await wsQuery("no_such_symbol_xyz");
  check(Array.isArray(wsNone) && wsNone.length === 0, "workspace/symbol negative: unknown query returns an empty list");
  const wsBroken = await wsQuery("broken_syntax");
  check(Array.isArray(wsBroken) && wsBroken.length === 0, "workspace/symbol negative: broken file is skipped without failing the index");

  // Quick fixes: each offered action applies, makes diagnostics clean, and is absent after the fix.
  const posToOff = (text, p) => {
    let line = 0;
    let i = 0;
    while (line < p.line) {
      const next = text.indexOf("\n", i);
      if (next < 0) return text.length;
      i = next + 1;
      line++;
    }
    return Math.min(text.length, i + p.character);
  };
  const applyEdits = (text, edits) => {
    let out = text;
    const sorted = [...edits].sort((a, b) => posToOff(text, b.range.start) - posToOff(text, a.range.start));
    for (const e of sorted) {
      const start = posToOff(text, e.range.start);
      const end = posToOff(text, e.range.end);
      out = out.slice(0, start) + e.newText + out.slice(end);
    }
    return out;
  };
  const fixCases = [
    { name: "fix_import", text: "fn main() {\n    let n = util::double(2)\n    print(n)\n}\n", line: 1, diagCount: 1, title: "Add import `import util`" },
    { name: "fix_field", text: "struct FixPoint {\n    x: Int,\n    y: Int,\n}\n\nfn main() {\n    let p = FixPoint { x: 1 }\n    print(p.x)\n}\n", line: 6, diagCount: 1, title: "Add missing field `y`" },
    { name: "fix_typo", text: "fn main() {\n    let count = 1\n    print(cuont)\n}\n", line: 2, diagCount: 1, title: "Change `cuont` to `count`" },
    { name: "fix_unused", text: "fn main() {\n    let unused = 1\n    print(2)\n}\n", line: 1, diagCount: 0, title: "Remove unused variable `unused`" },
    { name: "fix_var", text: "fn main() {\n    let x = 1\n    x = 2\n    print(x)\n}\n", line: 2, diagCount: 1, title: "Change `let x` to `var x`" },
    { name: "fix_semi", text: "fn main() {\n    let x = 1 let y = 2\n    print(x + y)\n}\n", line: 1, diagCount: 1, title: "Insert `;`" },
  ];
  for (const c of fixCases) {
    const p = path.join(projectDir, c.name + ".vel");
    writeFileSync(p, c.text);
    const uri = pathToFileURL(p).toString();
    notify("textDocument/didOpen", { textDocument: { uri, languageId: "velith", version: 1, text: c.text } });
    const d0 = await waitNotification("textDocument/publishDiagnostics");
    check(d0.params.uri === uri && d0.params.diagnostics.length === c.diagCount, `${c.name}: opens with expected diagnostics`);
    const range = { start: { line: c.line, character: 0 }, end: { line: c.line, character: 200 } };
    const actions = await request("textDocument/codeAction", { textDocument: { uri }, range, context: { diagnostics: [] } });
    const act = Array.isArray(actions) ? actions.find((a) => a.title === c.title) : null;
    check(Boolean(act), `${c.name}: offers quick fix ${c.title}`);
    check(Boolean(act && act.kind === "quickfix" && act.edit && act.edit.changes && act.edit.changes[uri] && Array.isArray(act.edit.changes[uri])), `${c.name}: returns quickfix with WorkspaceEdit`);
    const fixed = applyEdits(c.text, act.edit.changes[uri]);
    notify("textDocument/didChange", { textDocument: { uri, version: 2 }, contentChanges: [{ text: fixed }] });
    const d1 = await waitNotification("textDocument/publishDiagnostics");
    check(d1.params.uri === uri && d1.params.diagnostics.length === 0, `${c.name}: fixed code compiles with no diagnostics`);
    const after = await request("textDocument/codeAction", { textDocument: { uri }, range, context: { diagnostics: [] } });
    check(Array.isArray(after) && after.length === 0, `${c.name}: no quick fix remains where nothing applies`);
  }
  const cleanUri = "file:///tmp/velith_lsp_clean_fix.vel";
  const cleanText = "fn main() {\n    let used = 1\n    print(used)\n}\n";
  notify("textDocument/didOpen", { textDocument: { uri: cleanUri, languageId: "velith", version: 1, text: cleanText } });
  await waitNotification("textDocument/publishDiagnostics");
  const cleanActions = await request("textDocument/codeAction", { textDocument: { uri: cleanUri }, range: { start: { line: 0, character: 0 }, end: { line: 3, character: 0 } }, context: { diagnostics: [] } });
  check(Array.isArray(cleanActions) && cleanActions.length === 0, "codeAction negative: clean file with no unused local returns no quick fixes");

  // Inlay hints: inferred let types and parameter name hints at call sites.
  const hintsPath = path.join(projectDir, "hints63.vel");
  const hintsText = [
    "import util",
    "",
    "fn add(a: Int, b: Int) -> Int {",
    "    return a + b",
    "}",
    "",
    "fn main() {",
    "    let n = util::double(2)",
    "    let m = add(1, 2)",
    "    let p = util::Point { x: 1, y: 2 }",
    "    let q = p.shift(4, 5)",
    "    let t: Int = 5",
    "    print(m + t)",
    "}",
    "",
  ].join("\n");
  writeFileSync(hintsPath, hintsText);
  const hintsUri = pathToFileURL(hintsPath).toString();
  notify("textDocument/didOpen", { textDocument: { uri: hintsUri, languageId: "velith", version: 1, text: hintsText } });
  const hintsDiag = await waitNotification("textDocument/publishDiagnostics");
  check(hintsDiag.params.uri === hintsUri && hintsDiag.params.diagnostics.length === 0, "inlay hint file opens clean");
  const hintStart = { line: 0, character: 0 };
  const hintEnd = { line: hintsText.split("\n").length - 1, character: 0 };
  const hints = await request("textDocument/inlayHint", { textDocument: { uri: hintsUri }, range: { start: hintStart, end: hintEnd } });
  check(Array.isArray(hints) && hints.length > 0, "inlayHint returns hints for the open file");
  const hintAt = (label, pos) => Array.isArray(hints) && hints.find((h) => h.label === label && h.position.line === pos.line && h.position.character === pos.character);
  check(Boolean(hintAt(": Int", { line: 7, character: 9 })) && hintAt(": Int", { line: 7, character: 9 }).kind === 1, "inlayHint shows inferred let type for util::double result");
  check(Boolean(hintAt(": Int", { line: 8, character: 9 })), "inlayHint shows inferred let type for add result");
  check(Boolean(hintAt(": Point", { line: 9, character: 9 })) && Boolean(hintAt(": Point", { line: 10, character: 9 })), "inlayHint shows inferred struct types");
  check(!(Array.isArray(hints) && hints.some((h) => h.kind === 1 && h.position.line === 11 && h.position.character === 9)), "inlayHint negative: annotated let has no inferred type hint");
  check(Boolean(hintAt("n:", posAtNeedle(hintsText, "double(2)", 7))) && hintAt("n:", posAtNeedle(hintsText, "double(2)", 7)).kind === 2, "inlayHint shows parameter name n at imported call argument");
  check(Boolean(hintAt("a:", posAtNeedle(hintsText, "add(1", 4))) && Boolean(hintAt("b:", posAtNeedle(hintsText, "add(1, 2", 7))), "inlayHint shows parameter names a and b at local call arguments");
  check(Boolean(hintAt("dx:", posAtNeedle(hintsText, "shift(4", 6))) && Boolean(hintAt("dy:", posAtNeedle(hintsText, "shift(4, 5", 9))), "inlayHint shows parameter names dx and dy at method call arguments");
  const hintsRangeOnly = await request("textDocument/inlayHint", { textDocument: { uri: hintsUri }, range: { start: { line: 0, character: 0 }, end: { line: 5, character: 0 } } });
  check(Array.isArray(hintsRangeOnly) && hintsRangeOnly.length === 0, "inlayHint negative: range without lets or calls returns no hints");
  const hintsBroken = await request("textDocument/inlayHint", { textDocument: { uri: brokenEditorUri }, range: { start: { line: 0, character: 0 }, end: { line: 3, character: 0 } } });
  check(Array.isArray(hintsBroken) && hintsBroken.length === 0, "inlayHint negative: broken file returns an empty list");

  try {
    rmSync(projectDir, { recursive: true, force: true });
  } catch {
    // Ignore cleanup errors.
  }

  // 9. Shutdown then exit ends the process cleanly.
  const shutdown = await request("shutdown", null);
  check(shutdown === null, "shutdown returns null");
  notify("exit", null);
  const code = await waitExit();
  check(code === 0, `server exits with code 0 after shutdown (got ${code})${stderr ? `: ${stderr}` : ""}`);

  assert.equal(checks, EXPECTED_SUITE_CHECKS.lsp, `lsp assertion count matches scripts/doc_counts.mjs (${checks} vs ${EXPECTED_SUITE_CHECKS.lsp})`);
  console.log(`lsp test passed: ${checks} assertions.`);
} catch (e) {
  try {
    child.kill();
  } catch {
    // Ignore kill errors.
  }
  console.error("lsp test FAILED:", e instanceof Error ? e.message : e);
  if (stderr) console.error(stderr);
  process.exit(1);
}
