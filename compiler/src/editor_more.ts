// Editor capabilities added in v0.63: workspace symbols, quick-fix code
// actions and inlay hints. Built on the compiler's parser, module loader,
// checker and linter. All functions fail safe and never throw.

import { existsSync, readFileSync, readdirSync } from "node:fs";
import { basename, dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import type {
  Block,
  EnumDecl,
  Expr,
  FnDecl,
  IfStmt,
  Item,
  LetStmt,
  Program,
  Stmt,
  StructDecl,
  TypeExpr,
} from "./ast.ts";
import type { AnalysisPosition, AnalysisRange, ProjectAnalysis } from "./analysis.ts";
import { BUILTINS, type FnSig } from "./checker.ts";
import { CompileError } from "./diagnostics.ts";
import { compileSource } from "./driver.ts";
import { tokenize } from "./lexer.ts";
import { lintSource } from "./linter.ts";
import { parseProgram } from "./parser.ts";
import { resolveFully, typeToString, type Type } from "./types.ts";

const IDENT_RE = /^[A-Za-z_][A-Za-z0-9_]*$/;
const KEYWORDS = new Set([
  "fn", "let", "var", "if", "else", "while", "for", "in", "return", "break", "continue",
  "true", "false", "struct", "enum", "import", "as", "match", "pub",
]);
const STDLIB_DIR = resolve(dirname(fileURLToPath(import.meta.url)), "../../stdlib");
const KNOWN_STD_MODULES = new Set([
  "io", "web", "math", "json", "tensor", "text", "time", "net", "http", "format", "crypto", "tls", "sig", "ws", "timeline",
]);

function normFile(file: string): string {
  if (!file || file.startsWith("<")) return file;
  return resolve(file);
}

function cleanPrefixes(text: string): string {
  return text
    .replace(/__std_([A-Za-z0-9_]+)__/g, "$1::")
    .replace(/__web__/g, "")
    .replace(/__mod\d+__/g, "");
}

function typeText(t: Type): string {
  return cleanPrefixes(typeToString(resolveFully(t)));
}

function lineStartsOf(source: string): number[] {
  const starts = [0];
  for (let i = 0; i < source.length; i++) if (source[i] === "\n") starts.push(i + 1);
  return starts;
}

function posAt(source: string, lineStarts: number[], offset: number): AnalysisPosition {
  const off = Math.max(0, Math.min(offset, source.length));
  let lo = 0;
  let hi = lineStarts.length - 1;
  while (lo < hi) {
    const mid = Math.floor((lo + hi + 1) / 2);
    if (lineStarts[mid]! <= off) lo = mid;
    else hi = mid - 1;
  }
  return { line: lo, character: off - lineStarts[lo]! };
}

function lineEndOffset(source: string, lineStarts: number[], line: number): number {
  if (line + 1 < lineStarts.length) return lineStarts[line + 1]! - 1;
  return source.length;
}

function fullLineRange(source: string, lineStarts: number[], start: number, end: number): AnalysisRange {
  const s = Math.max(0, Math.min(start, source.length));
  const e = Math.max(s, Math.min(end, source.length));
  const sl = posAt(source, lineStarts, s).line;
  const el = posAt(source, lineStarts, e > s ? e - 1 : s).line;
  return {
    start: { line: sl, character: 0 },
    end: { line: el, character: lineEndOffset(source, lineStarts, el) - lineStarts[el]! },
  };
}

function positionToOffset(source: string, pos: AnalysisPosition): number {
  const targetLine = Math.max(0, Math.floor(pos.line));
  const targetChar = Math.max(0, Math.floor(pos.character));
  let line = 0;
  let i = 0;
  while (i < source.length && line < targetLine) {
    if (source[i] === "\n") line++;
    i++;
  }
  if (line < targetLine) return source.length;
  let end = i;
  while (end < source.length && source[end] !== "\n") end++;
  return Math.min(i + targetChar, end);
}

function rangeOffsets(source: string, range: AnalysisRange): { start: number; end: number } {
  const start = positionToOffset(source, range.start);
  const end = positionToOffset(source, range.end);
  return { start: Math.min(start, end), end: Math.max(start, end) };
}

function fnEndOffset(fn: FnDecl, source: string, lineStarts: number[]): number {
  if (fn.body?.endOffset !== undefined) return fn.body.endOffset + 1;
  if (fn.pos.offset !== undefined) return lineEndOffset(source, lineStarts, posAt(source, lineStarts, fn.pos.offset).line);
  return source.length;
}

export interface WorkspaceSymbolItem {
  name: string;
  kind: number;
  file: string;
  range: AnalysisRange;
  containerName: string;
  test?: boolean;
}

function collectWorkspaceSymbols(file: string, source: string, out: WorkspaceSymbolItem[]): void {
  let program: Program;
  try {
    program = parseProgram(file, source);
  } catch {
    // A broken file must not break the workspace index.
    return;
  }
  const lineStarts = lineStartsOf(source);
  for (const item of program.items) {
    const start = item.pos.offset ?? 0;
    if (item.kind === "struct") {
      const end = item.closeOffset !== undefined ? item.closeOffset + 1 : lineEndOffset(source, lineStarts, posAt(source, lineStarts, start).line);
      out.push({
        name: item.name.name,
        kind: 23,
        file,
        range: fullLineRange(source, lineStarts, start, end),
        containerName: "",
      });
    } else if (item.kind === "enum") {
      const end = item.closeOffset !== undefined ? item.closeOffset + 1 : lineEndOffset(source, lineStarts, posAt(source, lineStarts, start).line);
      out.push({
        name: item.name.name,
        kind: 10,
        file,
        range: fullLineRange(source, lineStarts, start, end),
        containerName: "",
      });
      for (const v of item.variants) {
        const off = v.name.pos.offset ?? start;
        out.push({
          name: v.name.name,
          kind: 22,
          file,
          range: fullLineRange(source, lineStarts, off, off + v.name.name.length),
          containerName: item.name.name,
        });
      }
    } else if (item.kind === "fn") {
      const end = fnEndOffset(item, source, lineStarts);
      const method = Boolean(item.receiver);
      const hub = item.receiver ? typeExprText(item.receiver.type, source) : "";
      out.push({
        name: item.name.name,
        kind: method ? 6 : 12,
        file,
        range: fullLineRange(source, lineStarts, start, end),
        containerName: method ? hub : "",
        test: item.test === true,
      });
    }
  }
}

/** Search symbols in a set of files (open buffers and workspace files). */
export function workspaceSymbolsFor(query: string, files: Map<string, string>, limit = 100): WorkspaceSymbolItem[] {
  const q = (query ?? "").trim().toLowerCase();
  const all: WorkspaceSymbolItem[] = [];
  for (const [file, source] of files) {
    collectWorkspaceSymbols(normFile(file), source, all);
  }
  const matched = all.filter((sym) => {
    if (q === "") return true;
    return sym.name.toLowerCase().includes(q) || sym.containerName.toLowerCase().includes(q);
  });
  matched.sort((a, b) => a.name.localeCompare(b.name) || a.file.localeCompare(b.file) || a.range.start.line - b.range.start.line);
  return matched.slice(0, Math.max(1, limit));
}

export interface InlayHintItem {
  position: AnalysisPosition;
  label: string;
  kind: 1 | 2;
  paddingRight?: boolean;
}

function walkBlockForLets(block: Block, fn: (stmt: LetStmt) => void): void {
  for (const stmt of block.stmts) walkStmtForLets(stmt, fn);
}

function walkStmtForLets(stmt: Stmt, fn: (stmt: LetStmt) => void): void {
  if (stmt.kind === "let" || stmt.kind === "var") {
    fn(stmt);
    return;
  }
  if (stmt.kind === "if") {
    walkIfForLets(stmt, fn);
    return;
  }
  if (stmt.kind === "while" || stmt.kind === "for") {
    walkBlockForLets(stmt.body, fn);
    return;
  }
  if (stmt.kind === "nested_fn") {
    walkBlockForLets(stmt.decl.body, fn);
  }
}

function walkIfForLets(stmt: IfStmt, fn: (stmt: LetStmt) => void): void {
  walkBlockForLets(stmt.then, fn);
  if (!stmt.else) return;
  if ("stmts" in stmt.else) walkBlockForLets(stmt.else, fn);
  else walkStmtForLets(stmt.else, fn);
}

function walkExprsInStmt(stmt: Stmt, fn: (e: Expr) => void): void {
  if (stmt.kind === "let" || stmt.kind === "var") {
    walkExpr(stmt.init, fn);
    return;
  }
  if (stmt.kind === "assign") {
    walkExpr(stmt.target, fn);
    walkExpr(stmt.value, fn);
    return;
  }
  if (stmt.kind === "if") {
    walkIfExprs(stmt, fn);
    return;
  }
  if (stmt.kind === "while") {
    walkExpr(stmt.cond, fn);
    for (const st of stmt.body.stmts) walkExprsInStmt(st, fn);
    return;
  }
  if (stmt.kind === "for") {
    walkExpr(stmt.iterable, fn);
    for (const st of stmt.body.stmts) walkExprsInStmt(st, fn);
    return;
  }
  if (stmt.kind === "nested_fn") {
    for (const st of stmt.decl.body.stmts) walkExprsInStmt(st, fn);
    return;
  }
  if (stmt.kind === "return" && stmt.value) walkExpr(stmt.value, fn);
  if (stmt.kind === "expr_stmt") walkExpr(stmt.expr, fn);
}

function walkIfExprs(stmt: IfStmt, fn: (e: Expr) => void): void {
  walkExpr(stmt.cond, fn);
  for (const st of stmt.then.stmts) walkExprsInStmt(st, fn);
  if (!stmt.else) return;
  if ("stmts" in stmt.else) for (const st of stmt.else.stmts) walkExprsInStmt(st, fn);
  else walkExprsInStmt(stmt.else, fn);
}

function walkExpr(e: Expr, fn: (e: Expr) => void): void {
  fn(e);
  switch (e.kind) {
    case "call":
      if (e.calleeExpr) walkExpr(e.calleeExpr, fn);
      for (const a of e.args) walkExpr(a, fn);
      return;
    case "method_call":
      walkExpr(e.base, fn);
      for (const a of e.args) walkExpr(a, fn);
      return;
    case "unary":
      walkExpr(e.operand, fn);
      return;
    case "binary":
      walkExpr(e.left, fn);
      walkExpr(e.right, fn);
      return;
    case "struct_lit":
      for (const f of e.fields) walkExpr(f.value, fn);
      return;
    case "field":
      walkExpr(e.base, fn);
      return;
    case "variant":
      for (const a of e.args) walkExpr(a, fn);
      return;
    case "match":
      walkExpr(e.scrutinee, fn);
      for (const arm of e.arms) {
        if (arm.guard) walkExpr(arm.guard, fn);
        walkExpr(arm.body, fn);
      }
      return;
    case "list":
      for (const it of e.elems) walkExpr(it, fn);
      return;
    case "index":
      walkExpr(e.base, fn);
      walkExpr(e.index, fn);
      return;
    case "if_expr":
      walkExpr(e.cond, fn);
      walkExpr(e.thenExpr, fn);
      walkExpr(e.elseExpr, fn);
      return;
    case "interp":
      for (const it of e.parts) if (typeof it !== "string") walkExpr(it, fn);
      return;
    case "try":
      walkExpr(e.expr, fn);
      return;
    case "tuple":
      for (const it of e.elems) walkExpr(it, fn);
      return;
    case "fn_expr":
      for (const st of e.body.stmts) walkExprsInStmt(st, fn);
      return;
    default:
      return;
  }
}

const BUILTIN_PARAM_NAMES: Record<string, string[]> = {
  print: ["value"],
  assert: ["condition", "message"],
  print_err: ["value"],
  push: ["list", "value"],
  insert: ["list", "index", "value"],
  remove_at: ["list", "index"],
  find: ["list", "value"],
  sort_by: ["list", "f"],
  fold: ["list", "initial", "f"],
  map: ["list", "f"],
  filter: ["list", "f"],
  min: ["a", "b"],
  max: ["a", "b"],
  pow: ["base", "exponent"],
  replace: ["text", "from", "to"],
  slice: ["text", "start", "end"],
  split: ["text", "separator"],
  join: ["parts", "separator"],
};

function paramNamesForCall(sig: FnSig | undefined, method: boolean): string[] {
  if (!sig) return [];
  const names = method ? sig.paramNames.slice(1) : sig.paramNames;
  return names;
}

/** Inlay hints: inferred let types and parameter name hints at call sites. */
export function inlayHintsFor(
  analysis: ProjectAnalysis,
  file: string,
  source: string,
  range?: AnalysisRange,
): InlayHintItem[] {
  try {
    const root = normFile(file);
    const lineStarts = lineStartsOf(source);
    const hints: InlayHintItem[] = [];
    const rangeStart = range ? rangeOffsets(source, range).start : 0;
    const rangeEnd = range ? rangeOffsets(source, range).end : source.length;
    const inRange = (offset: number): boolean => offset >= rangeStart && offset <= rangeEnd;
    for (const item of analysis.result.program.items) {
      if (normFile(item.pos.file) !== root) continue;
      if (item.kind !== "fn") continue;
      // Inferred `let` / `var` types.
      walkBlockForLets(item.body, (stmt) => {
        if (stmt.type) return;
        if (stmt.pattern.kind !== "name") return;
        const name = stmt.pattern.name;
        const off = name.pos.offset;
        if (off === undefined) return;
        const binding = analysis
          .visibleBindings(off)
          .filter((b) => b.binding.kind === stmt.kind && b.binding.name === name.name && b.binding.type)
          .pop();
        if (!binding || !binding.binding.type) return;
        const text = typeText(binding.binding.type);
        if (!text || text === "?") return;
        const hintOff = off + name.name.length;
        if (!inRange(hintOff)) return;
        hints.push({ position: posAt(source, lineStarts, hintOff), label: `: ${text}`, kind: 1 });
      });
      // Parameter name hints for calls inside statements (including nested ones).
      for (const stmt of item.body.stmts) {
        walkExprsInStmt(stmt, (e) => {
          if (e.kind === "call" && !e.calleeExpr) {
            const sig = analysis.result.callTargets.get(e);
            let names = paramNamesForCall(sig, false);
            if (names.length === 0) {
              const segs = e.callee.split("::");
              const short = segs[segs.length - 1] ?? e.callee;
              names = BUILTIN_PARAM_NAMES[short] ?? [];
            }
            if (names.length === 0) return;
            for (let i = 0; i < e.args.length && i < names.length; i++) {
              const arg = e.args[i]!;
              const off = arg.pos.offset;
              if (off === undefined || normFile(arg.pos.file) !== root || !inRange(off)) continue;
              const pname = names[i]!;
              if (!IDENT_RE.test(pname)) continue;
              hints.push({ position: posAt(source, lineStarts, off), label: `${pname}:`, kind: 2, paddingRight: true });
            }
          } else if (e.kind === "method_call") {
            const sig = analysis.result.methodCalls.get(e);
            const names = paramNamesForCall(sig, true);
            if (names.length === 0) return;
            for (let i = 0; i < e.args.length && i < names.length; i++) {
              const arg = e.args[i]!;
              const off = arg.pos.offset;
              if (off === undefined || normFile(arg.pos.file) !== root || !inRange(off)) continue;
              const pname = names[i]!;
              if (!IDENT_RE.test(pname)) continue;
              hints.push({ position: posAt(source, lineStarts, off), label: `${pname}:`, kind: 2, paddingRight: true });
            }
          }
        });
      }
    }
    hints.sort((a, b) => a.position.line - b.position.line || a.position.character - b.position.character);
    return hints;
  } catch {
    return [];
  }
}

export interface CodeActionEdit {
  range: AnalysisRange;
  newText: string;
}

export interface CodeActionItem {
  title: string;
  kind: "quickfix";
  changes: Record<string, CodeActionEdit[]>;
}

function typeExprText(te: TypeExpr, source: string): string {
  const off = te.pos.offset;
  if (off === undefined) return te.name;
  let i = off;
  let out = "";
  let angle = 0;
  while (i < source.length) {
    const ch = source[i]!;
    if (ch === "<") angle++;
    if (ch === ">") angle--;
    if (!/[A-Za-z0-9_<>,\s:]/.test(ch) || (angle <= 0 && (ch === "\n" || ch === "," || ch === ")" || ch === "}"))) break;
    out += ch;
    i++;
  }
  return out.trim() || te.name;
}

function defaultValueForType(t: string): string | null {
  if (t === "Int") return "0";
  if (t === "Float") return "0.0";
  if (t === "Bool") return "false";
  if (t === "String") return '""';
  if (t === "Unit") return "()";
  if (t.startsWith("List<") || t === "List") return "[]";
  if (t.startsWith("Map<") || t === "Map") return "Map::new()";
  if (t.startsWith("Set<") || t === "Set") return "Set::new()";
  if (t.startsWith("Option<") || t === "Option") return "None";
  return null;
}

function findStructFieldType(structName: string, fieldName: string, source: string, file: string, overrides?: Map<string, string>): string | null {
  const scan = (src: string): string | null => {
    let program: Program;
    try {
      program = parseProgram(file, src);
    } catch {
      return null;
    }
    for (const item of program.items) {
      if (item.kind !== "struct" || item.name.name !== structName) continue;
      const field = item.fields.find((f) => f.name.name === fieldName);
      if (field) return typeExprText(field.type, src);
    }
    return null;
  };
  const rootFound = scan(source);
  if (rootFound) return rootFound;
  if (overrides) {
    for (const [p, src] of overrides) {
      if (normFile(p) === normFile(file)) continue;
      const found = scan(src);
      if (found) return found;
    }
  }
  const dir = dirname(normFile(file));
  try {
    for (const name of readdirSync(dir)) {
      if (!name.endsWith(".vel")) continue;
      const p = resolve(dir, name);
      const text = overrides?.get(p) ?? readFileSync(p, "utf8");
      const found = scan(text);
      if (found) return found;
    }
  } catch {
    // Ignore unreadable siblings.
  }
  return null;
}

function levenshtein(a: string, b: string): number {
  if (a === b) return 0;
  if (a.length === 0) return b.length;
  if (b.length === 0) return a.length;
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    for (let j = 1; j <= b.length; j++) {
      cur.push(Math.min(prev[j]! + 1, cur[j - 1]! + 1, prev[j - 1]! + (a[i - 1] === b[j - 1] ? 0 : 1)));
    }
    prev = cur;
  }
  return prev[b.length]!;
}

function knownIdentifiers(source: string): string[] {
  const set = new Set<string>();
  try {
    for (const t of tokenize("<quickfix>", source)) {
      if (t.kind === "ident" && IDENT_RE.test(t.text) && !KEYWORDS.has(t.text)) set.add(t.text);
    }
  } catch {
    // Fall back to a lexical scan below.
  }
  for (const m of source.matchAll(/\b[A-Za-z_][A-Za-z0-9_]*\b/g)) {
    if (!KEYWORDS.has(m[0])) set.add(m[0]);
  }
  for (const b of BUILTINS) {
    if (!b.startsWith("__")) set.add(b);
  }
  return [...set];
}

function closestName(target: string, source: string): string | null {
  const limit = target.length <= 3 ? 1 : 2;
  let best: string | null = null;
  let bestD = limit + 1;
  for (const cand of knownIdentifiers(source)) {
    if (cand === target) continue;
    const d = levenshtein(target.toLowerCase(), cand.toLowerCase());
    if (d < bestD || (d === bestD && best !== null && cand.length < best.length)) {
      bestD = d;
      best = cand;
    }
  }
  return bestD <= limit ? best : null;
}

function applyEdit(source: string, start: number, end: number, newText: string): string {
  return source.slice(0, start) + newText + source.slice(end);
}

function compilesClean(file: string, source: string, overrides?: Map<string, string>): boolean {
  const next = new Map<string, string>();
  if (overrides) for (const [p, t] of overrides) next.set(normFile(p), t);
  next.set(normFile(file), source);
  try {
    compileSource(file, source, { allowNoMain: true, modules: { overrides: next } });
    return true;
  } catch {
    return false;
  }
}

function itemAt(source: string, lineStarts: number[], offset: number): AnalysisRange {
  const p = posAt(source, lineStarts, offset);
  return { start: p, end: p };
}

function diagRangeOf(source: string, lineStarts: number[], d: { pos: { offset?: number; line: number; col: number }; length?: number }): { start: number; end: number; range: AnalysisRange } {
  const start = d.pos.offset ?? positionToOffset(source, { line: Math.max(0, d.pos.line - 1), character: Math.max(0, d.pos.col - 1) });
  const end = Math.min(source.length, start + Math.max(1, d.length ?? 1));
  return { start, end, range: { start: posAt(source, lineStarts, start), end: posAt(source, lineStarts, end) } };
}

function lineRemovalEdit(source: string, lineStarts: number[], line: number): { start: number; end: number; range: AnalysisRange } {
  const start = lineStarts[Math.max(0, Math.min(line, lineStarts.length - 1))] ?? 0;
  const end = line + 1 < lineStarts.length ? lineStarts[line + 1]! : source.length;
  const lastLine = source.split("\n").length - 1;
  const range = {
    start: { line, character: 0 },
    end: { line: line + 1 <= lastLine ? line + 1 : line, character: 0 },
  };
  return { start, end, range };
}

function findStructLiteralClose(source: string, nameOffset: number, structName: string): { open: number; close: number } | null {
  try {
    const tokens = tokenize("<quickfix>", source);
    let open = -1;
    for (const tok of tokens) {
      if (tok.offset < nameOffset + structName.length) continue;
      if (tok.kind === "{") {
        open = tok.offset;
        break;
      }
      if (tok.kind !== "ident" && tok.kind !== "newline" && tok.kind !== "::") break;
    }
    if (open < 0) return null;
    let depth = 0;
    for (const tok of tokens) {
      if (tok.offset < open) continue;
      if (tok.kind === "{") depth++;
      else if (tok.kind === "}") {
        depth--;
        if (depth === 0) return { open, close: tok.offset };
      }
    }
  } catch {
    // Parentheses fallback below.
  }
  return null;
}

function diagMatchesOverlap(
  source: string,
  requestRange: AnalysisRange,
  diagStart: number,
  diagEnd: number,
  context?: { diagnostics?: { range?: AnalysisRange; code?: string | number; message?: string }[] },
  code?: string,
): boolean {
  const req = rangeOffsets(source, requestRange);
  if (req.start <= diagEnd && diagStart <= req.end + 1) return true;
  if (!context?.diagnostics) return false;
  for (const d of context.diagnostics) {
    if (!d.range) continue;
    if (code && typeof d.code === "string" && d.code !== code) continue;
    const r = rangeOffsets(source, d.range);
    if (r.start <= diagEnd && diagStart <= r.end + 1) return true;
  }
  return false;
}

/** Quick-fix code actions for real compiler diagnostics and unused locals. */
export function codeActionsFor(
  file: string,
  source: string,
  requestRange: AnalysisRange,
  overrides?: Map<string, string>,
  context?: { diagnostics?: { range?: AnalysisRange; code?: string | number; message?: string }[] },
): CodeActionItem[] {
  try {
    const lineStarts = lineStartsOf(source);
    const actions: CodeActionItem[] = [];
    const push = (title: string, start: number, end: number, newText: string, newSource: string): void => {
      if (!compilesClean(file, newSource, overrides)) return;
      actions.push({
        title,
        kind: "quickfix",
        changes: {
          [normFile(file)]: [
            {
              range: {
                start: posAt(source, lineStarts, start),
                end: posAt(source, lineStarts, end),
              },
              newText,
            },
          ],
        },
      });
    };

    let error: CompileError | null = null;
    try {
      compileSource(file, source, { allowNoMain: true, modules: { overrides: overrides ? new Map(overrides) : undefined } });
    } catch (e) {
      if (e instanceof CompileError) error = e;
    }
    if (error) {
      const d = error.diag;
      const dr = diagRangeOf(source, lineStarts, d);
      if (!diagMatchesOverlap(source, requestRange, dr.start, dr.end, context, d.code)) return [];
      const diagStart = dr.start;
      const posOffset = d.pos.offset ?? diagStart;
      const message = d.message;

      // Missing import: `util::double(...)` without `import util`.
      const importMatch = /^cannot find (?:enum|struct|value) `([^`]+)`/.exec(message);
      if (importMatch) {
        const name = importMatch[1]!;
        let after = posOffset + name.length;
        while (after < source.length && (source[after] === " " || source[after] === "\t")) after++;
        if (source[after] === ":" && source[after + 1] === ":") {
          const sibling = resolve(dirname(normFile(file)), `${name}.vel`);
          const hasSibling = existsSync(sibling) || Boolean(overrides && (overrides.has(sibling) || overrides.has(normFile(sibling))));
          let mod: string | null = null;
          if (hasSibling) mod = name;
          else if (KNOWN_STD_MODULES.has(name) && (name === "io" || existsSync(resolve(STDLIB_DIR, `${name}.vel`)))) mod = `std::${name}`;
          if (mod) {
            const newSource = `import ${mod}\n${source}`;
            push(`Add import \`import ${mod}\``, 0, 0, `import ${mod}\n`, newSource);
          }
        }
      }

      // Missing struct field: adds a default-valued field to the literal.
      const fieldMatch = /^struct literal for `([^`]+)` is missing field `([^`]+)`/.exec(message);
      if (fieldMatch) {
        const structName = fieldMatch[1]!;
        const fieldName = fieldMatch[2]!;
        const fieldType = findStructFieldType(structName, fieldName, source, file, overrides);
        const value = fieldType ? defaultValueForType(fieldType) : null;
        const span = findStructLiteralClose(source, posOffset, structName);
        if (value !== null && span) {
          let ins = span.close;
          while (ins > span.open + 1 && /\s/.test(source[ins - 1]!)) ins--;
          const prev = source[ins - 1];
          const addition = prev === "{" || prev === "," ? ` ${fieldName}: ${value}` : `, ${fieldName}: ${value}`;
          const newSource = applyEdit(source, ins, ins, addition);
          push(`Add missing field \`${fieldName}\``, ins, ins, addition, newSource);
        }
      }

      // Misspelled identifier: nearest known local/module/builtin name.
      const typoMatch = /^cannot find (?:value|function|variable) `([^`]+)`/.exec(message);
      if (typoMatch) {
        const target = typoMatch[1]!;
        const replacement = closestName(target, source);
        if (replacement) {
          const oldText = source.slice(posOffset, posOffset + target.length) === target ? target : target;
          const start = posOffset;
          const end = start + oldText.length;
          if (end <= source.length) {
            const newSource = applyEdit(source, start, end, replacement);
            if (newSource !== source) {
              push(`Change \`${target}\` to \`${replacement}\``, start, end, replacement, newSource);
            }
          }
        }
      }

      // Missing var: a `let` binding is assigned or mutated.
      const varMatch = /^cannot (?:assign to|change a field of) `([^`]+)`, because .*`let` binding/.exec(message);
      if (varMatch) {
        const name = varMatch[1]!;
        const re = new RegExp(`\\blet(\\s+)${name}\\b`, "g");
        let match: RegExpExecArray | null = null;
        let best: RegExpExecArray | null = null;
        while ((match = re.exec(source)) !== null) {
          if (match.index <= diagStart) best = match;
          else break;
        }
        if (best) {
          const start = best.index;
          const end = start + 3;
          const newSource = applyEdit(source, start, end, "var");
          push(`Change \`let ${name}\` to \`var ${name}\``, start, end, "var", newSource);
        }
      }

      // Missing semicolon: parser points at the next token.
      if (message.startsWith("expected a newline or `;` after the statement")) {
        const line = posAt(source, lineStarts, diagStart).line;
        const lineStart = lineStarts[line] ?? 0;
        let indent = "";
        for (let i = lineStart; i < source.length && (source[i] === " " || source[i] === "\t"); i++) indent += source[i];
        const insertion = `;\n${indent}`;
        const newSource = applyEdit(source, diagStart, diagStart, insertion);
        push("Insert `;`", diagStart, diagStart, insertion, newSource);
      }
      return actions;
    }

    // Unused local from the linter (W0502). LSP does not publish lint warnings,
    // so the action is offered for the current buffer when the request overlaps
    // the declaration line or the diagnostic context names W0502.
    let lintDiags: ReturnType<typeof lintSource> = [];
    try {
      lintDiags = lintSource(file, source);
    } catch {
      return [];
    }
    for (const lint of lintDiags) {
      if (lint.code !== "W0502") continue;
      const off = lint.pos.offset ?? positionToOffset(source, { line: Math.max(0, lint.pos.line - 1), character: Math.max(0, lint.pos.col - 1) });
      const line = Math.max(0, lint.pos.line - 1);
      const dr = lineRemovalEdit(source, lineStarts, line);
      if (!diagMatchesOverlap(source, requestRange, dr.start, dr.end, context, "W0502")) continue;
      const name = /`([^`]+)`/.exec(lint.message)?.[1] ?? "variable";
      const newSource = applyEdit(source, dr.start, dr.end, "");
      push(`Remove unused variable \`${name}\``, dr.start, dr.end, "", newSource);
      void off;
    }
    return actions;
  } catch {
    return [];
  }
}
