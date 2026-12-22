#!/usr/bin/env node
// Spawns the real Velith language server (`velith lsp` via the CLI) and checks
// JSON-RPC framing, diagnostics, formatting, clean errors and bad input.
// Run from the repository root: node scripts/test_lsp.mjs

import { spawn } from "node:child_process";
import path from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";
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
    await request("textDocument/hover", { textDocument: { uri: badUri }, position: { line: 0, character: 0 } });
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
