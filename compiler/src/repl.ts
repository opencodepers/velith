// Velith REPL (v0.87): a line-based read-eval-print loop.
// Top-level definitions are stored, `let`/`var` bindings persist, and other
// input lines are evaluated as expressions with `print(...)` around them.
// Every input is compiled through the normal checker and back end, so REPL
// behavior matches `velith run`; there is no separate evaluation engine.

import { resolve } from "node:path";
import { createInterface } from "node:readline";
import { CompileError, formatDiagnostic } from "./diagnostics.ts";
import { VERSION, buildWasm, emitC, runNative, runWasmBytes } from "./driver.ts";

const HELP = `REPL commands:
  :help    show this help
  :quit    leave the REPL (also :exit)
  :reset   forget stored definitions and bindings
  :show    print the stored source
Other lines:
  fn / struct / enum / import / pub declarations are stored for later lines
  let / var declarations are stored and reused
  any other line is evaluated as an expression; its value is printed
Back ends:
  native by default; start with \`velith repl --wasm\` for the Wasm back end
Limits:
  one-line definitions work; multiline { ... } definitions are collected
  until braces balance; local file imports resolve from the current folder
`;

interface ReplState {
  defs: string[];
  bindings: string[];
  pending: string[] | null;
}

function braceDelta(line: string): number {
  let delta = 0;
  let inString = false;
  let escaped = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i]!;
    if (inString) {
      if (escaped) escaped = false;
      else if (ch === "\\") escaped = true;
      else if (ch === '"') inString = false;
      continue;
    }
    if (ch === '"') inString = true;
    else if (ch === "{") delta += 1;
    else if (ch === "}") delta -= 1;
  }
  return delta;
}

function isDefStart(line: string): boolean {
  return /^(?:pub\s+)?(?:fn|struct|enum|import|proof|type)\b/.test(line);
}

function isBinding(line: string): boolean {
  return /^(?:let|var)\b/.test(line);
}

function isStatement(line: string): boolean {
  if (/^(?:print|if|while|for|return|break|continue)\b/.test(line)) return true;
  if (/^[A-Za-z_][A-Za-z0-9_]*\s*=[^=]/.test(line)) return true;
  return false;
}

function assemble(state: ReplState, body: string[]): string {
  const parts: string[] = [];
  if (state.defs.length > 0) parts.push(state.defs.join("\n"));
  parts.push("fn main() {");
  for (const b of state.bindings) parts.push("    " + b);
  for (const b of body) parts.push("    " + b);
  parts.push("}");
  return parts.join("\n") + "\n";
}

function showError(e: unknown, source: string): void {
  if (e instanceof CompileError) {
    process.stderr.write(formatDiagnostic(e.diag, source) + "\n");
  } else {
    const msg = e instanceof Error ? e.message : String(e);
    process.stderr.write(`error: ${msg}\n`);
  }
}

function evaluate(opts: { wasm: boolean }, state: ReplState, line: string): void {
  const file = resolve(process.cwd(), "<repl>.vel");
  const trimmed = line.trim();
  if (trimmed.startsWith(":")) {
    const cmd = trimmed.split(/\s+/)[0]!;
    if (cmd === ":help") {
      process.stdout.write(HELP);
    } else if (cmd === ":quit" || cmd === ":exit") {
      return;
    } else if (cmd === ":reset") {
      state.defs = [];
      state.bindings = [];
      state.pending = null;
      process.stdout.write("REPL state cleared\n");
    } else if (cmd === ":show") {
      if (state.defs.length === 0 && state.bindings.length === 0) process.stdout.write("(empty)\n");
      for (const d of state.defs) process.stdout.write(d + "\n");
      for (const b of state.bindings) process.stdout.write(b + "\n");
    } else {
      process.stderr.write(`error[E0405]: unknown REPL command \`${cmd}\`\n = help: use :help, :quit, :reset or :show\n`);
    }
    return;
  }

  if (state.pending !== null) {
    state.pending.push(line);
    const depth = state.pending.reduce((n, l) => n + braceDelta(l), 0);
    if (depth > 0) return;
    if (depth < 0) {
      process.stderr.write("error[E0405]: unexpected `}` closes no block\n = help: start a definition with `fn`, `struct` or `enum`, or use :reset\n");
      state.pending = null;
      return;
    }
    const defText = state.pending.join("\n");
    state.pending = null;
    const defSource = (state.defs.length ? state.defs.join("\n") + "\n" : "") + defText + "\nfn main() {}\n";
    try {
      emitC(file, defSource);
      state.defs.push(defText);
    } catch (e) {
      showError(e, defSource);
    }
    return;
  }

  if (isDefStart(trimmed)) {
    if (braceDelta(trimmed) > 0) {
      state.pending = [line];
      return;
    }
    const defSource = (state.defs.length ? state.defs.join("\n") + "\n" : "") + trimmed + "\nfn main() {}\n";
    try {
      emitC(file, defSource);
      state.defs.push(trimmed);
    } catch (e) {
      showError(e, defSource);
    }
    return;
  }

  if (isBinding(trimmed)) {
    const source = assemble(state, [trimmed]);
    try {
      emitC(file, source);
      state.bindings.push(trimmed);
    } catch (e) {
      showError(e, source);
    }
    return;
  }

  const bare = isStatement(trimmed);
  const bodyLine = bare ? trimmed : `print(${trimmed})`;
  const source = assemble(state, [bodyLine]);
  try {
    if (opts.wasm) {
      const bytes = buildWasm(file, source);
      runWasmBytes(bytes, (_kind, text) => {
        process.stdout.write(text + "\n");
      });
    } else {
      const code = runNative(file, source);
      if (code !== 0) process.stderr.write(`error: program exited with status ${code}\n`);
    }
  } catch (e) {
    showError(e, source);
  }
}

export async function runReplCommand(opts: { wasm: boolean }): Promise<number> {
  const state: ReplState = { defs: [], bindings: [], pending: null };
  const tty = Boolean(process.stdin.isTTY);
  const rl = createInterface({
    input: process.stdin,
    output: process.stdout,
    terminal: tty,
    prompt: "velith> ",
  });
  if (tty) {
    process.stdout.write(`Velith REPL v${VERSION} (native` + (opts.wasm ? " via Wasm" : "") + ")\n");
    process.stdout.write("Type :help for commands, :quit to exit.\n");
    rl.prompt();
  }
  await new Promise<void>((done) => {
    rl.on("line", (line: string) => {
      evaluate(opts, state, line);
      if (tty) rl.prompt();
    });
    rl.on("close", () => {
      if (tty) process.stdout.write("\n");
      done();
    });
  });
  return 0;
}
