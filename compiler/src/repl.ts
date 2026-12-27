// Velith REPL (v0.87): a line-based read-eval-print loop.
// Top-level definitions are stored, `let`/`var` bindings persist, and other
// input lines are evaluated as expressions with `print(...)` around them.
// Every input is compiled through the normal checker and back end, so REPL
// behavior matches `velith run`; there is no separate evaluation engine.

import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { join, resolve } from "node:path";
import { createInterface } from "node:readline";
import { CompileError, formatDiagnostic } from "./diagnostics.ts";
import { VERSION, buildWasm, emitC, runNative, runWasmBytes } from "./driver.ts";
import { loadProgram } from "./modules.ts";
import { checkProgram } from "./checker.ts";
import { resolveFully, typeToString } from "./types.ts";

const HELP = `REPL commands:
  :help    show this help
  :quit    leave the REPL (also :exit)
  :reset   forget stored definitions and bindings
  :show    print the stored source
  :history print earlier input lines from the persistent history file
  :save [path]  save definitions and bindings (default .velith-repl-session.json)
  :load [path]  replace definitions and bindings from a saved session
  :type <expr> print the inferred type of an expression in the current session
Other lines:
  fn / struct / enum / import / pub declarations are stored for later lines
  let / var declarations are stored and reused
  any other line is evaluated as an expression; its value is printed
Back ends:
  native by default; start with \`velith repl --wasm\` for the Wasm back end
Persistence (v0.88):
  history is stored in ~/.velith_repl_history, or VELITH_REPL_HISTORY if set
  :save writes JSON session text; :load validates it with the normal checker
Inspection (v0.89):
  :type <expr> compiles the expression with stored definitions and bindings
  and prints its inferred type without running it
Limits:
  one-line definitions work; multiline { ... } definitions are collected
  until braces balance; local file imports resolve from the current folder
`;

interface ReplState {
  defs: string[];
  bindings: string[];
  pending: string[] | null;
  history: string[];
  historyFile: string;
}

function defaultHistoryFile(): string {
  return process.env.VELITH_REPL_HISTORY || join(homedir(), ".velith_repl_history");
}

function defaultSessionFile(): string {
  return join(process.cwd(), ".velith-repl-session.json");
}

function loadHistory(file: string): string[] {
  if (!existsSync(file)) return [];
  try {
    const parsed = JSON.parse(readFileSync(file, "utf8"));
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === "string") : [];
  } catch {
    return [];
  }
}

function appendHistory(state: ReplState, line: string): void {
  const text = line.trim();
  if (text.length === 0) return;
  state.history.push(line);
  if (state.history.length > 1000) state.history = state.history.slice(-1000);
  try {
    writeFileSync(state.historyFile, JSON.stringify(state.history));
  } catch {
    // A read-only home folder must not break the REPL session.
  }
}

function validSession(data: unknown): data is { defs: string[]; bindings: string[] } {
  if (!data || typeof data !== "object") return false;
  const rec = data as { defs?: unknown; bindings?: unknown };
  return (
    Array.isArray(rec.defs) && rec.defs.every((x) => typeof x === "string") &&
    Array.isArray(rec.bindings) && rec.bindings.every((x) => typeof x === "string")
  );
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
    } else if (cmd === ":history") {
      if (state.history.length === 0) {
        process.stdout.write("(no history)\n");
      } else {
        for (let i = 0; i < state.history.length; i++) {
          process.stdout.write(`${i + 1} ${state.history[i]}\n`);
        }
      }
    } else if (cmd === ":type") {
      const rest = trimmed.slice(cmd.length).trim();
      if (rest.length === 0) {
        process.stderr.write("error[E0405]: :type needs an expression\n = help: use :type 1 + 2 or :type base\n");
      } else {
        const marker = "__repl_type_expr__";
        const source = assemble(state, [`let ${marker} = ${rest}`]);
        try {
          const program = loadProgram(file, source, {});
          const checked = checkProgram(program);
          const mainFn = program.items.find((it) => it.kind === "fn" && it.name.name === "main");
          let shown = false;
          if (mainFn && mainFn.kind === "fn") {
            const stmt = mainFn.body.stmts.find(
              (s) => s.kind === "let" && s.pattern.kind === "name" && s.pattern.name.name === marker,
            );
            if (stmt && stmt.kind === "let") {
              const ty = checked.exprTypes.get(stmt.init);
              if (ty) {
                process.stdout.write(`${rest}: ${typeToString(resolveFully(ty))}\n`);
                shown = true;
              }
            }
          }
          if (!shown) process.stderr.write(`error[E0405]: could not infer a type for \`${rest}\`\n = help: use a complete Velith expression\n`);
        } catch (e) {
          showError(e, source);
        }
      }
    } else if (cmd === ":save") {
      const rest = trimmed.slice(cmd.length).trim();
      const path = rest.length > 0 ? resolve(process.cwd(), rest) : defaultSessionFile();
      try {
        writeFileSync(path, JSON.stringify({ defs: state.defs, bindings: state.bindings }) + "\n");
        process.stdout.write(`Saved ${state.defs.length} definition(s) and ${state.bindings.length} binding(s) to ${path}\n`);
      } catch (e) {
        const msg = e instanceof Error ? e.message : String(e);
        process.stderr.write(`error[E0405]: cannot save REPL session to \`${path}\`: ${msg}\n = help: check the folder exists and is writable\n`);
      }
    } else if (cmd === ":load") {
      const rest = trimmed.slice(cmd.length).trim();
      const path = rest.length > 0 ? resolve(process.cwd(), rest) : defaultSessionFile();
      try {
        if (!existsSync(path)) {
          process.stderr.write(`error[E0405]: REPL session file \`${path}\` does not exist\n = help: save a session first with :save ${rest}\n`);
        } else {
          const parsed = JSON.parse(readFileSync(path, "utf8"));
          if (!validSession(parsed)) {
            process.stderr.write(`error[E0405]: \`${path}\` is not a REPL session file\n = help: use a file written by :save\n`);
          } else {
            const candidate: ReplState = {
              defs: parsed.defs,
              bindings: parsed.bindings,
              pending: null,
              history: state.history,
              historyFile: state.historyFile,
            };
            emitC(file, assemble(candidate, []));
            state.defs = parsed.defs;
            state.bindings = parsed.bindings;
            state.pending = null;
            process.stdout.write(`Loaded ${state.defs.length} definition(s) and ${state.bindings.length} binding(s) from ${path}\n`);
          }
        }
      } catch (e) {
        const msg = e instanceof Error ? e.message : String(e);
        process.stderr.write(`error[E0405]: cannot load REPL session from \`${path}\`: ${msg}\n = help: use a file written by :save and check the definitions still compile\n`);
      }
    } else {
      process.stderr.write(`error[E0405]: unknown REPL command \`${cmd}\`\n = help: use :help, :quit, :reset, :show, :history, :save, :load or :type\n`);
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
  const historyFile = defaultHistoryFile();
  const state: ReplState = {
    defs: [],
    bindings: [],
    pending: null,
    history: loadHistory(historyFile),
    historyFile,
  };
  const tty = Boolean(process.stdin.isTTY);
  const rl = createInterface({
    input: process.stdin,
    output: process.stdout,
    terminal: tty,
    prompt: "velith> ",
  });
  if (tty && state.history.length > 0) {
    (rl as unknown as { history: string[] }).history = state.history.slice().reverse();
  }
  if (tty) {
    process.stdout.write(`Velith REPL v${VERSION} (native` + (opts.wasm ? " via Wasm" : "") + ")\n");
    process.stdout.write("Type :help for commands, :quit to exit.\n");
    rl.prompt();
  }
  await new Promise<void>((done) => {
    rl.on("line", (line: string) => {
      appendHistory(state, line);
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
