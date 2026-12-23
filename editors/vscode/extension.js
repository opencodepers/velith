// Velith VS Code extension runtime (v0.63).
// Starts `velith lsp` over stdio with no npm dependencies, shares its
// diagnostics, and forwards completion, hover, definition, formatting,
// rename, references, signature help, document symbols, workspace symbols,
// code action quick fixes and inlay hints.

"use strict";

const cp = require("node:child_process");
const vscode = require("vscode");

let client = null;
let diagnostics = null;
let output = null;
let missingReported = false;

function encode(message) {
  const body = Buffer.from(JSON.stringify(message), "utf8");
  return Buffer.concat([Buffer.from(`Content-Length: ${body.length}\r\n\r\n`, "ascii"), body]);
}

function lspPosition(position) {
  return { line: position.line, character: position.character };
}

function toRange(range) {
  return new vscode.Range(range.start.line, range.start.character, range.end.line, range.end.character);
}

function vsKind(kind) {
  switch (kind) {
    case 2:
      return vscode.CompletionItemKind.Method;
    case 3:
      return vscode.CompletionItemKind.Function;
    case 5:
      return vscode.CompletionItemKind.Field;
    case 6:
      return vscode.CompletionItemKind.Variable;
    case 9:
      return vscode.CompletionItemKind.Module;
    case 13:
      return vscode.CompletionItemKind.Enum;
    case 14:
      return vscode.CompletionItemKind.Keyword;
    case 20:
      return vscode.CompletionItemKind.EnumMember;
    case 22:
      return vscode.CompletionItemKind.Struct;
    default:
      return vscode.CompletionItemKind.Text;
  }
}

function severity(level) {
  if (level === 1) return vscode.DiagnosticSeverity.Error;
  if (level === 2) return vscode.DiagnosticSeverity.Warning;
  if (level === 3) return vscode.DiagnosticSeverity.Information;
  return vscode.DiagnosticSeverity.Hint;
}

function config() {
  const c = vscode.workspace.getConfiguration("velith.server");
  return {
    enabled: c.get("enabled", true) !== false,
    command: typeof c.get("command", "velith") === "string" && c.get("command", "velith").trim() ? c.get("command", "velith").trim() : "velith",
  };
}

class LspClient {
  constructor(child) {
    this.child = child;
    this.ready = false;
    this.stopping = false;
    this.nextId = 1;
    this.pending = new Map();
    this.buffer = Buffer.alloc(0);
    child.stdout.on("data", (chunk) => this.onData(chunk));
    child.stderr.on("data", (d) => {
      if (output) output.appendLine(d.toString().trimEnd());
    });
  }

  write(message) {
    if (!this.child || !this.child.stdin || this.child.stdin.destroyed) return;
    this.child.stdin.write(encode(message));
  }

  notify(method, params) {
    try {
      this.write({ jsonrpc: "2.0", method, params });
    } catch {
      // The server input may already be closed.
    }
  }

  request(method, params) {
    const id = this.nextId++;
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        if (this.pending.delete(id)) reject(new Error(`timeout waiting for ${method}`));
      }, 5000);
      this.pending.set(id, { resolve, reject, timer });
      try {
        this.write({ jsonrpc: "2.0", id, method, params });
      } catch (e) {
        clearTimeout(timer);
        this.pending.delete(id);
        reject(e);
      }
    });
  }

  failPending(error) {
    for (const [id, p] of this.pending) {
      clearTimeout(p.timer);
      this.pending.delete(id);
      p.reject(error);
    }
  }

  onData(chunk) {
    this.buffer = Buffer.concat([this.buffer, Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk, "utf8")]);
    for (;;) {
      const headerEnd = this.buffer.indexOf("\r\n\r\n");
      if (headerEnd < 0) return;
      const header = this.buffer.subarray(0, headerEnd).toString("ascii");
      const match = /content-length:\s*(\d+)/i.exec(header);
      if (!match) {
        this.buffer = this.buffer.subarray(headerEnd + 4);
        continue;
      }
      const length = Number.parseInt(match[1], 10);
      const start = headerEnd + 4;
      if (this.buffer.length < start + length) return;
      const body = this.buffer.subarray(start, start + length).toString("utf8");
      this.buffer = this.buffer.subarray(start + length);
      let message;
      try {
        message = JSON.parse(body);
      } catch {
        continue;
      }
      this.dispatch(message);
    }
  }

  dispatch(message) {
    if (!message || typeof message !== "object") return;
    if (typeof message.method === "string") {
      if (message.method === "textDocument/publishDiagnostics") {
        publishDiagnostics(message.params);
      } else if (Object.prototype.hasOwnProperty.call(message, "id")) {
        // The server sends no requests today; answer anything unknown cleanly.
        try {
          this.write({ jsonrpc: "2.0", id: message.id, result: null });
        } catch {
          // Ignore closed output.
        }
      }
      return;
    }
    if (!Object.prototype.hasOwnProperty.call(message, "id")) return;
    const p = this.pending.get(message.id);
    if (!p) return;
    this.pending.delete(message.id);
    clearTimeout(p.timer);
    if (message.error) p.reject(new Error(message.error.message || "language server error"));
    else p.resolve(message.result);
  }
}

function publishDiagnostics(params) {
  if (!diagnostics || !params || typeof params.uri !== "string") return;
  const list = (Array.isArray(params.diagnostics) ? params.diagnostics : []).map((d) => {
    const diag = new vscode.Diagnostic(toRange(d.range), String(d.message || ""), severity(d.severity));
    if (d.code !== undefined) diag.code = d.code;
    diag.source = typeof d.source === "string" ? d.source : "velith";
    return diag;
  });
  try {
    diagnostics.set(vscode.Uri.parse(params.uri), list);
  } catch {
    // Ignore malformed URIs from a third-party server.
  }
}

function reportMissing() {
  if (missingReported) return;
  missingReported = true;
  vscode.window.showErrorMessage(
    "Velith language server not found. Install Velith or set velith.server.command to the velith executable (see docs/editors.html).",
  );
}

function workspaceRootUri() {
  const folders = vscode.workspace.workspaceFolders;
  if (folders && folders.length > 0) return folders[0].uri.toString();
  return null;
}

function sendDidOpen(c, doc) {
  c.notify("textDocument/didOpen", {
    textDocument: { uri: doc.uri.toString(), languageId: "velith", version: doc.version, text: doc.getText() },
  });
}

function sendDidChange(c, doc) {
  c.notify("textDocument/didChange", {
    textDocument: { uri: doc.uri.toString(), version: doc.version },
    contentChanges: [{ text: doc.getText() }],
  });
}

function stopClient() {
  const c = client;
  client = null;
  if (!c) return Promise.resolve();
  c.stopping = true;
  c.failPending(new Error("language server stopped"));
  try {
    c.notify("shutdown", null);
    c.notify("exit", null);
  } catch {
    // Ignore errors while stopping.
  }
  try {
    if (!c.child.killed) c.child.kill();
  } catch {
    // Ignore errors while stopping.
  }
  if (diagnostics) diagnostics.clear();
  return Promise.resolve();
}

async function startClient() {
  await stopClient();
  missingReported = false;
  const cfg = config();
  if (!cfg.enabled) return;

  let child;
  try {
    child = cp.spawn(cfg.command, ["lsp"], {
      stdio: ["pipe", "pipe", "pipe"],
      shell: process.platform === "win32",
    });
  } catch (e) {
    if (output) output.appendLine(`Could not start ${cfg.command}: ${e instanceof Error ? e.message : String(e)}`);
    reportMissing();
    return;
  }

  const c = new LspClient(child);
  client = c;
  let spawnFailed = false;

  child.on("error", (err) => {
    if (err && err.code === "ENOENT") {
      spawnFailed = true;
      if (client === c) client = null;
      c.failPending(err);
      reportMissing();
    } else if (output) {
      output.appendLine(`Velith language server error: ${err instanceof Error ? err.message : String(err)}`);
    }
  });

  child.on("exit", (code, signal) => {
    c.failPending(new Error("language server exited"));
    if (client === c) client = null;
    if (!c.stopping && !spawnFailed && output) {
      output.appendLine(`Velith language server exited (${code !== null ? `code ${code}` : `signal ${signal}`}). Run "Velith: Restart Language Server" to start it again.`);
    }
  });

  try {
    const init = await c.request("initialize", {
      processId: process.pid,
      rootUri: workspaceRootUri(),
      capabilities: {
        workspace: { symbol: {} },
        textDocument: {
          completion: { completionItem: { snippetSupport: false } },
          hover: { contentFormat: ["markdown"] },
          definition: {},
          formatting: {},
          rename: { prepareSupport: true },
          references: {},
          signatureHelp: { signatureInformation: { documentationFormat: ["markdown"] } },
          documentSymbol: { hierarchicalDocumentSymbolSupport: true },
          codeAction: { codeActionLiteralSupport: { codeActionKind: { valueSet: ["quickfix"] } } },
          inlayHint: {},
        },
      },
    });
    if (!init || client !== c) return;
    c.ready = true;
    c.notify("initialized", {});
    for (const doc of vscode.workspace.textDocuments) {
      if (doc.languageId === "velith") sendDidOpen(c, doc);
    }
  } catch (e) {
    if (client === c) client = null;
    if (spawnFailed || (e && e.code === "ENOENT")) {
      reportMissing();
    } else if (output) {
      output.appendLine(`Velith language server failed to start: ${e instanceof Error ? e.message : String(e)}`);
    }
    try {
      if (!child.killed) child.kill();
    } catch {
      // Ignore kill errors.
    }
  }
}

function registerProviders(context) {
  const completion = vscode.languages.registerCompletionItemProvider(
    "velith",
    {
      async provideCompletionItems(document, position) {
        const c = client;
        if (!c || !c.ready) return undefined;
        try {
          const items = await c.request("textDocument/completion", {
            textDocument: { uri: document.uri.toString() },
            position: lspPosition(position),
          });
          if (!Array.isArray(items)) return undefined;
          const mapped = items.map((it) => {
            const item = new vscode.CompletionItem(it.label, vsKind(it.kind));
            if (it.detail) item.detail = it.detail;
            if (it.insertText) item.insertText = it.insertText;
            if (it.filterText) item.filterText = it.filterText;
            if (it.sortText) item.sortText = it.sortText;
            return item;
          });
          return new vscode.CompletionList(mapped, false);
        } catch {
          return undefined;
        }
      },
    },
    ".",
    ":",
  );

  const hover = vscode.languages.registerHoverProvider("velith", {
    async provideHover(document, position) {
      const c = client;
      if (!c || !c.ready) return undefined;
      try {
        const result = await c.request("textDocument/hover", {
          textDocument: { uri: document.uri.toString() },
          position: lspPosition(position),
        });
        if (!result || !result.contents) return undefined;
        const value = typeof result.contents === "string" ? result.contents : result.contents.value || "";
        return new vscode.Hover(new vscode.MarkdownString(value), result.range ? toRange(result.range) : undefined);
      } catch {
        return undefined;
      }
    },
  });

  const definition = vscode.languages.registerDefinitionProvider("velith", {
    async provideDefinition(document, position) {
      const c = client;
      if (!c || !c.ready) return undefined;
      try {
        const result = await c.request("textDocument/definition", {
          textDocument: { uri: document.uri.toString() },
          position: lspPosition(position),
        });
        if (!result) return undefined;
        const list = Array.isArray(result) ? result : [result];
        return list.map((loc) => new vscode.Location(vscode.Uri.parse(loc.uri), toRange(loc.range)));
      } catch {
        return undefined;
      }
    },
  });

  const formatting = vscode.languages.registerDocumentFormattingEditProvider("velith", {
    async provideDocumentFormattingEdits(document) {
      const c = client;
      if (!c || !c.ready) return undefined;
      try {
        const edits = await c.request("textDocument/formatting", {
          textDocument: { uri: document.uri.toString() },
          options: { tabSize: 4, insertSpaces: true },
        });
        if (!Array.isArray(edits)) return undefined;
        return edits.map((e) => vscode.TextEdit.replace(toRange(e.range), e.newText));
      } catch {
        return undefined;
      }
    },
  });

  const rename = vscode.languages.registerRenameProvider("velith", {
    async prepareRename(document, position) {
      const c = client;
      if (!c || !c.ready) return undefined;
      try {
        const result = await c.request("textDocument/prepareRename", {
          textDocument: { uri: document.uri.toString() },
          position: lspPosition(position),
        });
        if (!result || !result.range) return undefined;
        return { range: toRange(result.range), placeholder: result.placeholder };
      } catch {
        return undefined;
      }
    },
    async provideRenameEdits(document, position, newName) {
      const c = client;
      if (!c || !c.ready) return undefined;
      const result = await c.request("textDocument/rename", {
        textDocument: { uri: document.uri.toString() },
        position: lspPosition(position),
        newName,
      });
      const edit = new vscode.WorkspaceEdit();
      if (!result || !result.changes) return edit;
      for (const [uri, edits] of Object.entries(result.changes)) {
        for (const e of edits) {
          edit.replace(vscode.Uri.parse(uri), toRange(e.range), e.newText);
        }
      }
      return edit;
    },
  });

  const references = vscode.languages.registerReferenceProvider("velith", {
    async provideReferences(document, position, context) {
      const c = client;
      if (!c || !c.ready) return undefined;
      try {
        const result = await c.request("textDocument/references", {
          textDocument: { uri: document.uri.toString() },
          position: lspPosition(position),
          context: { includeDeclaration: Boolean(context && context.includeDeclaration) },
        });
        if (!Array.isArray(result)) return undefined;
        return result.map((loc) => new vscode.Location(vscode.Uri.parse(loc.uri), toRange(loc.range)));
      } catch {
        return undefined;
      }
    },
  });

  const signatureHelp = vscode.languages.registerSignatureHelpProvider(
    "velith",
    {
      async provideSignatureHelp(document, position) {
        const c = client;
        if (!c || !c.ready) return undefined;
        try {
          const result = await c.request("textDocument/signatureHelp", {
            textDocument: { uri: document.uri.toString() },
            position: lspPosition(position),
          });
          if (!result || !Array.isArray(result.signatures) || result.signatures.length === 0) return undefined;
          const help = new vscode.SignatureHelp();
          help.signatures = result.signatures.map((sig) => {
            const info = new vscode.SignatureInformation(sig.label || "");
            info.parameters = (Array.isArray(sig.parameters) ? sig.parameters : []).map(
              (p) => new vscode.ParameterInformation(typeof p.label === "string" ? p.label : String(p.label)),
            );
            return info;
          });
          help.activeSignature = typeof result.activeSignature === "number" ? result.activeSignature : 0;
          help.activeParameter = typeof result.activeParameter === "number" ? result.activeParameter : 0;
          return help;
        } catch {
          return undefined;
        }
      },
    },
    "(",
    ",",
  );

  function toDocumentSymbol(sym) {
    const out = new vscode.DocumentSymbol(
      String(sym.name || ""),
      typeof sym.detail === "string" ? sym.detail : "",
      typeof sym.kind === "number" ? sym.kind : vscode.SymbolKind.Text,
      toRange(sym.range),
      toRange(sym.selectionRange || sym.range),
    );
    out.children = (Array.isArray(sym.children) ? sym.children : []).map(toDocumentSymbol);
    return out;
  }

  const documentSymbols = vscode.languages.registerDocumentSymbolProvider("velith", {
    async provideDocumentSymbols(document) {
      const c = client;
      if (!c || !c.ready) return undefined;
      try {
        const result = await c.request("textDocument/documentSymbol", {
          textDocument: { uri: document.uri.toString() },
        });
        if (!Array.isArray(result)) return undefined;
        return result.map(toDocumentSymbol);
      } catch {
        return undefined;
      }
    },
  });

  const workspaceSymbols = vscode.languages.registerWorkspaceSymbolProvider({
    async provideWorkspaceSymbols(query) {
      const c = client;
      if (!c || !c.ready) return [];
      try {
        const result = await c.request("workspace/symbol", { query: String(query || "") });
        if (!Array.isArray(result)) return [];
        return result.map((sym) => {
          const loc = sym && sym.location ? sym.location : { uri: "", range: { start: { line: 0, character: 0 }, end: { line: 0, character: 0 } } };
          return new vscode.SymbolInformation(
            String(sym.name || ""),
            typeof sym.kind === "number" ? sym.kind : vscode.SymbolKind.Text,
            typeof sym.containerName === "string" ? sym.containerName : "",
            new vscode.Location(vscode.Uri.parse(String(loc.uri || "")), toRange(loc.range)),
          );
        });
      } catch {
        return [];
      }
    },
  });

  const codeActions = vscode.languages.registerCodeActionsProvider(
    "velith",
    {
      async provideCodeActions(document, range, context) {
        const c = client;
        if (!c || !c.ready) return [];
        try {
          const diags = Array.isArray(context && context.diagnostics) ? context.diagnostics : [];
          const result = await c.request("textDocument/codeAction", {
            textDocument: { uri: document.uri.toString() },
            range: { start: lspPosition(range.start), end: lspPosition(range.end) },
            context: {
              diagnostics: diags.map((d) => ({
                range: { start: lspPosition(d.range.start), end: lspPosition(d.range.end) },
                severity: typeof d.severity === "number" ? d.severity : 1,
                code: d.code === undefined ? undefined : String(d.code),
                message: String(d.message || ""),
                source: typeof d.source === "string" ? d.source : "velith",
              })),
              triggerKind: typeof context.triggerKind === "number" ? context.triggerKind : 1,
            },
          });
          if (!Array.isArray(result)) return [];
          return result.map((a) => {
            const action = new vscode.CodeAction(String(a.title || "Quick fix"), vscode.CodeActionKind.QuickFix);
            if (a.edit && a.edit.changes && typeof a.edit.changes === "object") {
              const edit = new vscode.WorkspaceEdit();
              for (const [uri, edits] of Object.entries(a.edit.changes)) {
                if (!Array.isArray(edits)) continue;
                const target = vscode.Uri.parse(uri);
                for (const ed of edits) edit.replace(target, toRange(ed.range), String(ed.newText));
              }
              action.edit = edit;
            }
            return action;
          });
        } catch {
          return [];
        }
      },
    },
    { providedCodeActionKinds: [vscode.CodeActionKind.QuickFix] },
  );

  const inlayHints = vscode.languages.registerInlayHintsProvider("velith", {
    async provideInlayHints(document, range) {
      const c = client;
      if (!c || !c.ready) return [];
      try {
        const result = await c.request("textDocument/inlayHint", {
          textDocument: { uri: document.uri.toString() },
          range: { start: lspPosition(range.start), end: lspPosition(range.end) },
        });
        if (!Array.isArray(result)) return [];
        return result.map((h) => {
          const kind = h.kind === 1 ? vscode.InlayHintKind.Type : h.kind === 2 ? vscode.InlayHintKind.Parameter : undefined;
          const hint = new vscode.InlayHint(new vscode.Position(h.position.line, h.position.character), String(h.label || ""), kind);
          if (typeof h.paddingRight === "boolean") hint.paddingRight = h.paddingRight;
          return hint;
        });
      } catch {
        return [];
      }
    },
  });

  context.subscriptions.push(completion, hover, definition, formatting, rename, references, signatureHelp, documentSymbols, workspaceSymbols, codeActions, inlayHints);
}

function activate(context) {
  diagnostics = vscode.languages.createDiagnosticCollection("velith");
  output = vscode.window.createOutputChannel("Velith Language Server");
  context.subscriptions.push(diagnostics, output);

  registerProviders(context);

  context.subscriptions.push(
    vscode.commands.registerCommand("velith.restartServer", () => startClient()),
    vscode.commands.registerCommand("velith.stopServer", () => stopClient()),
  );

  context.subscriptions.push(
    vscode.workspace.onDidOpenTextDocument((doc) => {
      if (doc.languageId === "velith" && client && client.ready) sendDidOpen(client, doc);
    }),
    vscode.workspace.onDidChangeTextDocument((event) => {
      const doc = event.document;
      if (doc.languageId === "velith" && event.contentChanges.length > 0 && client && client.ready) sendDidChange(client, doc);
    }),
    vscode.workspace.onDidCloseTextDocument((doc) => {
      if (doc.languageId === "velith") {
        if (client && client.ready) client.notify("textDocument/didClose", { textDocument: { uri: doc.uri.toString() } });
        if (diagnostics) diagnostics.delete(doc.uri);
      }
    }),
    vscode.workspace.onDidChangeConfiguration((event) => {
      if (!event.affectsConfiguration("velith.server")) return;
      const cfg = config();
      if (!cfg.enabled) stopClient();
      else startClient();
    }),
  );

  // Start now for documents that are already open, and for a Velith workspace.
  const hasVelith = vscode.workspace.textDocuments.some((d) => d.languageId === "velith");
  if (config().enabled && hasVelith) startClient();
}

function deactivate() {
  return stopClient();
}

module.exports = { activate, deactivate };
