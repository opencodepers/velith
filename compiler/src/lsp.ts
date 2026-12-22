// Minimal Velith language server: JSON-RPC 2.0 over stdin/stdout (v0.30).
// Implements initialize, shutdown, exit, didOpen, didChange, didClose and
// textDocument/formatting. Other methods get a clean Method not found error.

import { fileURLToPath } from "node:url";
import { CompileError } from "./diagnostics.ts";
import { compileSource, VERSION } from "./driver.ts";
import { formatSource } from "./formatter.ts";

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

  private check(uri: string): void {
    const doc = this.docs.get(uri);
    if (!doc) return;
    const path = uriToPath(uri);
    const lineCount = doc.text.split("\n").length - 1;
    try {
      compileSource(path, doc.text);
      this.publish(uri, doc.version, []);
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
      this.respond(id, {
        capabilities: {
          textDocumentSync: { openClose: true, change: 1 },
          documentFormattingProvider: true,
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
