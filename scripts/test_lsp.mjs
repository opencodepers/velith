#!/usr/bin/env node
// Spawns the real Velith language server (`velith lsp` via the CLI) and checks
// JSON-RPC framing, diagnostics, formatting, clean errors and bad input.
// Run from the repository root: node scripts/test_lsp.mjs

import { spawn } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import process from "node:process";
import { fileURLToPath, pathToFileURL } from "node:url";
import assert from "node:assert/strict";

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

  // 6. Unknown methods are cleanly declined (rename is not implemented yet).
  let hoverError = null;
  try {
    await request("textDocument/rename", { textDocument: { uri: badUri }, position: { line: 0, character: 0 }, newName: "x" });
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
