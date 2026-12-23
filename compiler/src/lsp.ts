// Velith language server: JSON-RPC 2.0 over stdin/stdout (v0.31).
// Implements initialize, shutdown, exit, didOpen, didChange, didClose,
// textDocument/formatting, completion, hover, definition, prepareRename, rename,
// references, signatureHelp, documentSymbol, codeAction, inlayHint and
// workspace/symbol. Other methods get a clean Method not found error.

import { existsSync, readdirSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, dirname, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import {
  analyzeProject,
  completionsAt,
  definitionAt,
  hoverAt,
  type AnalysisCompletionItem,
  type ProjectAnalysis,
} from "./analysis.ts";
import { CompileError } from "./diagnostics.ts";
import { compileSource, VERSION } from "./driver.ts";
import { documentSymbolsFor, prepareRenameAt, referencesAt, renameAt, signatureHelpAt } from "./editor_intel.ts";
import { formatSource } from "./formatter.ts";
import { codeActionsFor, inlayHintsFor, workspaceSymbolsFor } from "./editor_more.ts";
import { ProofError, proveSourceText } from "./proof.ts";

export interface LspPosition {
  line: number;
  character: number;
}

export interface LspRange {
  start: LspPosition;
  end: LspPosition;
}

export interface LspDiagnostic {
  range: LspRange;
  severity: number;
  code: string;
  source: string;
  message: string;
  data?: { help: string | null; file: string };
}

export interface LspTextEdit {
  range: LspRange;
  newText: string;
}

interface JsonRpcRequest {
  jsonrpc?: string;
  id?: string | number | null;
  method?: unknown;
  params?: any;
  result?: unknown;
  error?: unknown;
}

interface DocumentState {
  text: string;
  version: number | null;
}

interface PublishNotification {
  jsonrpc: "2.0";
  method: "textDocument/publishDiagnostics";
  params: { uri: string; version?: number; diagnostics: LspDiagnostic[] };
}

interface RpcResponse {
  jsonrpc: "2.0";
  id: string | number | null;
  result?: unknown;
  error?: { code: number; message: string };
}

function uriToPath(uri: string): string {
  if (uri.startsWith("file://")) {
    try {
      return fileURLToPath(uri);
    } catch {
      return uri;
    }
  }
  return uri;
}

function endPosition(text: string): LspPosition {
  const lastNewline = text.lastIndexOf("\n");
  const lines = text.split("\n").length - 1;
  const character = lastNewline < 0 ? text.length : text.length - lastNewline - 1;
  return { line: lines, character };
}

function clipRange(diag: CompileError["diag"], lineCount: number): LspRange {
  let line = Number.isFinite(diag.pos.line) ? diag.pos.line - 1 : 0;
  let col = Number.isFinite(diag.pos.col) ? diag.pos.col - 1 : 0;
  if (line < 0) line = 0;
  if (line > lineCount) line = lineCount;
  if (col < 0) col = 0;
  const length = Number.isFinite(diag.length) && (diag.length as number) > 0 ? (diag.length as number) : 1;
  return {
    start: { line, character: col },
    end: { line, character: col + length },
  };
}

/** A small JSON-RPC language server bound to an output stream. */
export class VelithLspServer {
  private docs = new Map<string, DocumentState>();
  private workspaceRoots = new Set<string>();
  private shutdownRequested = false;
  private output: (message: RpcResponse | PublishNotification) => void;

  constructor(output: (message: RpcResponse | PublishNotification) => void) {
    this.output = output;
  }

  private respond(id: string | number | null, result: unknown): void {
    this.output({ jsonrpc: "2.0", id, result });
  }

  private fail(id: string | number | null, code: number, message: string): void {
    this.output({ jsonrpc: "2.0", id, error: { code, message } });
  }

  private publish(uri: string, version: number | null, diagnostics: LspDiagnostic[]): void {
    const params: { uri: string; version?: number; diagnostics: LspDiagnostic[] } = { uri, diagnostics };
    if (version !== null) params.version = version;
    this.output({ jsonrpc: "2.0", method: "textDocument/publishDiagnostics", params });
  }

  private overrides(): Map<string, string> {
    const map = new Map<string, string>();
    for (const [uri, doc] of this.docs) map.set(uriToPath(uri), doc.text);
    return map;
  }

  private addRoot(root: string): void {
    if (!root) return;
    try {
      if (existsSync(root)) this.workspaceRoots.add(resolve(root));
    } catch {
      // Ignore bad root paths.
    }
  }

  private rootForFile(file: string): string {
    let dir = dirname(resolve(file));
    let probe = dir;
    for (let i = 0; i < 12; i++) {
      if (existsSync(resolve(probe, "velith.toml"))) return probe;
      const parent = dirname(probe);
      if (parent === probe) break;
      probe = parent;
    }
    if (dir === resolve(tmpdir())) return "";
    return dir;
  }

  private workspaceFiles(): Map<string, string> {
    const files = new Map<string, string>();
    const addFile = (file: string): void => {
      const abs = resolve(file);
      if (files.has(abs)) return;
      try {
        files.set(abs, readFileSync(abs, "utf8"));
      } catch {
        // Ignore unreadable files.
      }
    };
    const walk = (dir: string, depth: number): void => {
      if (depth > 8 || files.size >= 3000) return;
      let entries: { name: string; isDirectory(): boolean; isFile(): boolean }[];
      try {
        entries = readdirSync(dir, { withFileTypes: true });
      } catch {
        return;
      }
      for (const ent of entries) {
        if (files.size >= 3000) return;
        const name = String(ent.name);
        if (name.startsWith(".") || name === "node_modules" || name === "target" || name === "dist" || name === "build") continue;
        const full = resolve(dir, name);
        if (ent.isDirectory()) walk(full, depth + 1);
        else if (ent.isFile() && name.endsWith(".vel")) addFile(full);
      }
    };
    const roots = new Set<string>(this.workspaceRoots);
    for (const uri of this.docs.keys()) {
      const root = this.rootForFile(uriToPath(uri));
      if (root) roots.add(root);
    }
    for (const root of roots) walk(root, 0);
    for (const [uri, doc] of this.docs) files.set(resolve(uriToPath(uri)), doc.text);
    return files;
  }

  private analysisFor(uri: string): { path: string; text: string; overrides: Map<string, string>; analysis: ProjectAnalysis | null } | null {
    const doc = this.docs.get(uri);
    if (!doc) return null;
    const path = uriToPath(uri);
    const overrides = this.overrides();
    return { path, text: doc.text, overrides, analysis: analyzeProject(path, doc.text, overrides) };
  }

  private completion(uri: string, position: { line?: unknown; character?: unknown } | undefined): AnalysisCompletionItem[] {
    const ctx = this.analysisFor(uri);
    if (!ctx) return [];
    const line = typeof position?.line === "number" ? position.line : 0;
    const character = typeof position?.character === "number" ? position.character : 0;
    try {
      return completionsAt(ctx.path, ctx.text, { line, character }, ctx.analysis, ctx.overrides);
    } catch {
      return [];
    }
  }

  private hover(uri: string, position: { line?: unknown; character?: unknown } | undefined): { contents: { kind: "markdown"; value: string }; range?: LspRange } | null {
    const ctx = this.analysisFor(uri);
    if (!ctx) return null;
    const line = typeof position?.line === "number" ? position.line : 0;
    const character = typeof position?.character === "number" ? position.character : 0;
    try {
      const result = hoverAt(ctx.path, ctx.text, { line, character }, ctx.analysis);
      if (!result) return null;
      const hover: { contents: { kind: "markdown"; value: string }; range?: LspRange } = {
        contents: { kind: "markdown", value: result.contents },
      };
      if (result.range) hover.range = result.range;
      return hover;
    } catch {
      return null;
    }
  }

  private definition(uri: string, position: { line?: unknown; character?: unknown } | undefined): { uri: string; range: LspRange } | null {
    const ctx = this.analysisFor(uri);
    if (!ctx) return null;
    const line = typeof position?.line === "number" ? position.line : 0;
    const character = typeof position?.character === "number" ? position.character : 0;
    try {
      const result = definitionAt(ctx.path, ctx.text, { line, character }, ctx.analysis);
      if (!result) return null;
      const uriTarget = result.file.startsWith("file://") ? result.file : pathToFileURL(result.file).toString();
      return { uri: uriTarget, range: result.range };
    } catch {
      return null;
    }
  }

  private prepareRename(uri: string, position: { line?: unknown; character?: unknown } | undefined): { range: LspRange; placeholder: string } | null {
    const ctx = this.analysisFor(uri);
    if (!ctx || !ctx.analysis) return null;
    const line = typeof position?.line === "number" ? position.line : 0;
    const character = typeof position?.character === "number" ? position.character : 0;
    try {
      const result = prepareRenameAt(ctx.analysis, { line, character }, ctx.overrides);
      if (!result) return null;
      return { range: result.range, placeholder: result.placeholder };
    } catch {
      return null;
    }
  }

  private rename(
    uri: string,
    position: { line?: unknown; character?: unknown } | undefined,
    newName: unknown,
  ): { edit?: { changes: Record<string, { range: LspRange; newText: string }[]> } | null; error?: string } {
    const ctx = this.analysisFor(uri);
    if (!ctx || !ctx.analysis) return { edit: null };
    const line = typeof position?.line === "number" ? position.line : 0;
    const character = typeof position?.character === "number" ? position.character : 0;
    if (typeof newName !== "string") return { error: "rename failed: newName must be a string" };
    try {
      const outcome = renameAt(ctx.analysis, { line, character }, newName, ctx.overrides);
      if (!outcome.ok) return { error: outcome.message ?? "rename failed" };
      return { edit: outcome.edit ?? null };
    } catch (e) {
      return { error: `rename failed: ${e instanceof Error ? e.message : String(e)}` };
    }
  }

  private references(
    uri: string,
    position: { line?: unknown; character?: unknown } | undefined,
    includeDeclaration: boolean,
  ): { uri: string; range: LspRange }[] {
    const ctx = this.analysisFor(uri);
    if (!ctx || !ctx.analysis) return [];
    const line = typeof position?.line === "number" ? position.line : 0;
    const character = typeof position?.character === "number" ? position.character : 0;
    try {
      return referencesAt(ctx.analysis, { line, character }, includeDeclaration, ctx.overrides).map((loc) => ({
        uri: loc.file.startsWith("file://") ? loc.file : pathToFileURL(loc.file).toString(),
        range: loc.range,
      }));
    } catch {
      return [];
    }
  }

  private signatureHelp(uri: string, position: { line?: unknown; character?: unknown } | undefined): unknown {
    const ctx = this.analysisFor(uri);
    if (!ctx || !ctx.analysis) return null;
    const line = typeof position?.line === "number" ? position.line : 0;
    const character = typeof position?.character === "number" ? position.character : 0;
    try {
      return signatureHelpAt(ctx.analysis, ctx.path, ctx.text, { line, character });
    } catch {
      return null;
    }
  }

  private documentSymbols(uri: string): unknown[] {
    const doc = this.docs.get(uri);
    if (!doc) return [];
    try {
      return documentSymbolsFor(uriToPath(uri), doc.text);
    } catch {
      return [];
    }
  }

  private workspaceSymbols(query: unknown): unknown[] {
    const q = typeof query === "string" ? query : "";
    try {
      return workspaceSymbolsFor(q, this.workspaceFiles(), 100).map((sym) => ({
        name: sym.name,
        kind: sym.kind,
        location: {
          uri: pathToFileURL(sym.file).toString(),
          range: sym.range,
        },
        containerName: sym.containerName,
      }));
    } catch {
      return [];
    }
  }

  private codeActions(uri: string, params: any): unknown[] {
    const doc = this.docs.get(uri);
    if (!doc) return [];
    const path = uriToPath(uri);
    const range = params?.range ?? { start: { line: 0, character: 0 }, end: { line: 0, character: 0 } };
    const context = params?.context && Array.isArray(params.context.diagnostics) ? params.context.diagnostics : undefined;
    try {
      const actions = codeActionsFor(path, doc.text, range, this.overrides(), { diagnostics: context });
      return actions.map((a) => ({
        title: a.title,
        kind: a.kind,
        edit: {
          changes: Object.fromEntries(
            Object.entries(a.changes).map(([file, edits]) => [pathToFileURL(file).toString(), edits]),
          ),
        },
      }));
    } catch {
      return [];
    }
  }

  private inlayHints(uri: string, range: unknown): unknown[] {
    const ctx = this.analysisFor(uri);
    if (!ctx || !ctx.analysis) return [];
    try {
      const r = range && typeof range === "object" ? (range as { start?: { line?: number; character?: number }; end?: { line?: number; character?: number } }) : undefined;
      const lspRange = r && r.start && r.end && typeof r.start.line === "number" && typeof r.start.character === "number" && typeof r.end.line === "number" && typeof r.end.character === "number"
        ? { start: { line: r.start.line, character: r.start.character }, end: { line: r.end.line, character: r.end.character } }
        : undefined;
      return inlayHintsFor(ctx.analysis, ctx.path, ctx.text, lspRange);
    } catch {
      return [];
    }
  }

  private check(uri: string): void {
    const doc = this.docs.get(uri);
    if (!doc) return;
    const path = uriToPath(uri);
    const lineCount = doc.text.split("\n").length - 1;
    try {
      compileSource(path, doc.text, { allowNoMain: true, modules: { overrides: this.overrides() } });
      const diags: LspDiagnostic[] = [];
      try {
        proveSourceText(path, doc.text);
      } catch (pe) {
        if (pe instanceof ProofError) {
          const startLine = Math.max(0, pe.line - 1);
          const startChar = Math.max(0, pe.col - 1);
          diags.push({
            range: { start: { line: startLine, character: startChar }, end: { line: startLine, character: startChar + 1 } },
            severity: 1,
            code: pe.code,
            source: "velith",
            message: `proof${pe.theorem ? " " + pe.theorem : ""}${pe.step ? " step " + pe.step : ""}: ${pe.message}${pe.expected ? " (expected " + pe.expected + ")" : ""}`,
            data: { help: pe.expected || null, file: pe.file || path },
          });
        }
      }
      this.publish(uri, doc.version, diags);
    } catch (e) {
      if (e instanceof CompileError) {
        const d = e.diag;
        const diagnostic: LspDiagnostic = {
          range: clipRange(d, lineCount),
          severity: 1,
          code: d.code,
          source: "velith",
          message: d.message,
          data: { help: d.help ?? null, file: d.pos.file },
        };
        this.publish(uri, doc.version, [diagnostic]);
      } else {
        const message = e instanceof Error ? e.message : String(e);
        this.publish(uri, doc.version, [
          {
            range: { start: { line: 0, character: 0 }, end: { line: 0, character: 0 } },
            severity: 1,
            code: "E0400",
            source: "velith",
            message: `internal error: ${message}`,
          },
        ]);
      }
    }
  }

  private format(uri: string): LspTextEdit[] | null {
    const doc = this.docs.get(uri);
    if (!doc) return null;
    try {
      const formatted = formatSource(uriToPath(uri), doc.text);
      return [
        {
          range: { start: { line: 0, character: 0 }, end: endPosition(doc.text) },
          newText: formatted,
        },
      ];
    } catch {
      // Parse errors already came back as diagnostics; formatting returns no edits.
      return null;
    }
  }

  private handleNotification(method: string, params: any): boolean {
    // Returns true when the server should stop (exit notification).
    if (method === "initialized" || method === "$/cancelRequest" || method === "$/setTrace") return false;
    if (method === "exit") return true;
    if (method === "textDocument/didOpen") {
      const t = params?.textDocument;
      if (typeof t?.uri !== "string" || typeof t.text !== "string") return false;
      const version = typeof t.version === "number" ? t.version : null;
      this.docs.set(t.uri, { text: t.text, version });
      this.addRoot(this.rootForFile(uriToPath(t.uri)));
      this.check(t.uri);
      return false;
    }
    if (method === "textDocument/didChange") {
      const t = params?.textDocument;
      const changes = params?.contentChanges;
      if (typeof t?.uri !== "string" || !Array.isArray(changes) || changes.length === 0) return false;
      const last = changes[changes.length - 1];
      if (typeof last?.text !== "string") return false;
      const old = this.docs.get(t.uri);
      const version = typeof t.version === "number" ? t.version : (old?.version ?? null);
      this.docs.set(t.uri, { text: last.text, version });
      this.check(t.uri);
      return false;
    }
    if (method === "textDocument/didClose") {
      const t = params?.textDocument;
      if (typeof t?.uri !== "string") return false;
      this.docs.delete(t.uri);
      this.publish(t.uri, null, []);
      return false;
    }
    return false;
  }

  /** Handle one decoded message. Returns true when the server must stop. */
  handle(message: JsonRpcRequest): boolean {
    if (!message || typeof message !== "object" || Array.isArray(message)) {
      this.fail(null, -32600, "Invalid Request");
      return false;
    }
    const hasId = Object.prototype.hasOwnProperty.call(message, "id");
    const id = hasId && (typeof message.id === "string" || typeof message.id === "number" || message.id === null) ? message.id : null;
    if (typeof message.method !== "string") {
      if (hasId) this.fail(id, -32600, "Invalid Request: missing method");
      return false;
    }
    const method = message.method;
    if (!hasId) return this.handleNotification(method, message.params);

    if (method === "initialize") {
      try {
        const p = message.params ?? {};
        if (typeof p.rootUri === "string" && p.rootUri.startsWith("file://")) this.addRoot(uriToPath(p.rootUri));
        if (typeof p.rootPath === "string") this.addRoot(p.rootPath);
        if (Array.isArray(p.workspaceFolders)) {
          for (const f of p.workspaceFolders) {
            if (f && typeof f.uri === "string" && f.uri.startsWith("file://")) this.addRoot(uriToPath(f.uri));
          }
        }
      } catch {
        // Bad workspace roots are ignored.
      }
      this.respond(id, {
        capabilities: {
          textDocumentSync: { openClose: true, change: 1 },
          documentFormattingProvider: true,
          completionProvider: { triggerCharacters: [".", ":"] },
          hoverProvider: true,
          definitionProvider: true,
          renameProvider: { prepareProvider: true },
          referencesProvider: true,
          signatureHelpProvider: { triggerCharacters: ["(", ","] },
          documentSymbolProvider: true,
          codeActionProvider: true,
          inlayHintProvider: true,
          workspaceSymbolProvider: true,
        },
        serverInfo: { name: "velith-lsp", version: VERSION },
      });
      return false;
    }
    if (method === "shutdown") {
      this.shutdownRequested = true;
      this.respond(id, null);
      return false;
    }
    if (method === "textDocument/formatting") {
      const uri = message.params?.textDocument?.uri;
      if (typeof uri !== "string") {
        this.respond(id, null);
        return false;
      }
      this.respond(id, this.format(uri));
      return false;
    }
    if (method === "textDocument/completion") {
      const uri = message.params?.textDocument?.uri;
      if (typeof uri !== "string") {
        this.respond(id, []);
        return false;
      }
      this.respond(id, this.completion(uri, message.params?.position));
      return false;
    }
    if (method === "textDocument/hover") {
      const uri = message.params?.textDocument?.uri;
      if (typeof uri !== "string") {
        this.respond(id, null);
        return false;
      }
      this.respond(id, this.hover(uri, message.params?.position));
      return false;
    }
    if (method === "textDocument/definition") {
      const uri = message.params?.textDocument?.uri;
      if (typeof uri !== "string") {
        this.respond(id, null);
        return false;
      }
      this.respond(id, this.definition(uri, message.params?.position));
      return false;
    }
    if (method === "textDocument/prepareRename") {
      const uri = message.params?.textDocument?.uri;
      if (typeof uri !== "string") {
        this.respond(id, null);
        return false;
      }
      this.respond(id, this.prepareRename(uri, message.params?.position));
      return false;
    }
    if (method === "textDocument/rename") {
      const uri = message.params?.textDocument?.uri;
      if (typeof uri !== "string") {
        this.respond(id, null);
        return false;
      }
      const outcome = this.rename(uri, message.params?.position, message.params?.newName);
      if (outcome.error !== undefined) {
        this.fail(id, -32602, outcome.error);
        return false;
      }
      this.respond(id, outcome.edit ?? null);
      return false;
    }
    if (method === "textDocument/references") {
      const uri = message.params?.textDocument?.uri;
      if (typeof uri !== "string") {
        this.respond(id, []);
        return false;
      }
      const includeDeclaration = message.params?.context?.includeDeclaration === true;
      this.respond(id, this.references(uri, message.params?.position, includeDeclaration));
      return false;
    }
    if (method === "textDocument/signatureHelp") {
      const uri = message.params?.textDocument?.uri;
      if (typeof uri !== "string") {
        this.respond(id, null);
        return false;
      }
      this.respond(id, this.signatureHelp(uri, message.params?.position));
      return false;
    }
    if (method === "textDocument/documentSymbol") {
      const uri = message.params?.textDocument?.uri;
      if (typeof uri !== "string") {
        this.respond(id, []);
        return false;
      }
      this.respond(id, this.documentSymbols(uri));
      return false;
    }
    if (method === "textDocument/codeAction") {
      const uri = message.params?.textDocument?.uri;
      if (typeof uri !== "string") {
        this.respond(id, []);
        return false;
      }
      this.respond(id, this.codeActions(uri, message.params));
      return false;
    }
    if (method === "textDocument/inlayHint") {
      const uri = message.params?.textDocument?.uri;
      if (typeof uri !== "string") {
        this.respond(id, []);
        return false;
      }
      this.respond(id, this.inlayHints(uri, message.params?.range));
      return false;
    }
    if (method === "workspace/symbol") {
      this.respond(id, this.workspaceSymbols(message.params?.query));
      return false;
    }
    this.fail(id, -32601, `Method not found: ${method}`);
    return false;
  }

  get isShutdown(): boolean {
    return this.shutdownRequested;
  }
}

/** Encode one message with the LSP Content-Length header. */
export function encodeLspMessage(message: unknown): Buffer {
  const body = Buffer.from(JSON.stringify(message), "utf8");
  return Buffer.concat([Buffer.from(`Content-Length: ${body.length}\r\n\r\n`, "ascii"), body]);
}

/**
 * Run the language server on a byte input stream and a writable output stream.
 * Resolves with the exit code when the input ends or an exit notification arrives.
 * Bad input is answered or ignored; it never throws out of the read loop.
 */
export function runLsp(input: NodeJS.ReadableStream, output: NodeJS.WritableStream): Promise<number> {
  return new Promise((resolve) => {
    let buffer = Buffer.alloc(0);
    let done = false;
    const send = (message: RpcResponse | PublishNotification): void => {
      try {
        output.write(encodeLspMessage(message));
      } catch {
        // A closed output cannot receive more messages; input end stops the server.
      }
    };
    const server = new VelithLspServer(send);
    const finish = (code: number): void => {
      if (done) return;
      done = true;
      resolve(code);
    };
    const processBuffer = (): void => {
      while (!done) {
        const headerEnd = buffer.indexOf("\r\n\r\n");
        if (headerEnd < 0) return;
        const headerText = buffer.subarray(0, headerEnd).toString("ascii");
        const match = /(?:^|\r\n)content-length\s*:\s*(\d+)/i.exec(headerText);
        if (!match) {
          buffer = buffer.subarray(headerEnd + 4);
          send({ jsonrpc: "2.0", id: null, error: { code: -32700, message: "Parse error: missing Content-Length" } });
          continue;
        }
        const length = Number.parseInt(match[1]!, 10);
        const start = headerEnd + 4;
        if (!Number.isFinite(length) || length <= 0) {
          buffer = buffer.subarray(start);
          send({ jsonrpc: "2.0", id: null, error: { code: -32700, message: "Parse error: bad Content-Length" } });
          continue;
        }
        if (buffer.length < start + length) return;
        const body = buffer.subarray(start, start + length).toString("utf8");
        buffer = buffer.subarray(start + length);
        let message: unknown;
        try {
          message = JSON.parse(body);
        } catch {
          send({ jsonrpc: "2.0", id: null, error: { code: -32700, message: "Parse error" } });
          continue;
        }
        const parsed = message as JsonRpcRequest;
        try {
          const stop = server.handle(parsed);
          if (stop) {
            try {
              input.pause();
              const destroy = (input as any).destroy;
              if (typeof destroy === "function") destroy.call(input);
            } catch {
              // Ignore stream close errors.
            }
            finish(server.isShutdown ? 0 : 1);
            return;
          }
        } catch (e) {
          const text = e instanceof Error ? e.message : String(e);
          if (parsed && typeof parsed === "object" && Object.prototype.hasOwnProperty.call(parsed, "id")) {
            const id = typeof parsed.id === "string" || typeof parsed.id === "number" || parsed.id === null ? parsed.id : null;
            send({ jsonrpc: "2.0", id, error: { code: -32603, message: `Internal error: ${text}` } });
          }
        }
      }
    };
    input.on("data", (chunk: Buffer | string) => {
      if (done) return;
      try {
        buffer = Buffer.concat([buffer, Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk, "utf8")]);
        processBuffer();
      } catch {
        // Never let malformed input end the process.
        buffer = Buffer.alloc(0);
      }
    });
    input.on("end", () => finish(0));
    input.on("error", () => finish(1));
    if (typeof (output as any).on === "function") {
      (output as any).on("error", () => finish(1));
    }
  });
}
