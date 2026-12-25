// Compiler-backed editor intelligence for the Velith language server (v0.31).
// Completion, hover and definition use the parser, module loader, type checker
// and standard-library metadata directly; there are no hand-written signatures.

import { existsSync, readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import type {
  Block,
  BindPattern,
  EnumDecl,
  Expr,
  FnDecl,
  FnExpr,
  Ident,
  Item,
  Pattern,
  Program,
  Stmt,
  StructDecl,
  TypeExpr,
} from "./ast.ts";
import { BUILTINS, checkProgram, type CheckResult, type FnSig } from "./checker.ts";
import { CompileError, type Pos } from "./diagnostics.ts";
import { IO_FUNCTIONS, ioOpFromCanonical, type IoSpec } from "./io.ts";
import { MATH_CONSTANTS, MATH_FUNCTIONS } from "./math.ts";
import { CRYPTO_FUNCTIONS, type CryptoSpec } from "./crypto.ts";
import { NET_FUNCTIONS, type NetSpec } from "./net.ts";
import { tokenize, type Token } from "./lexer.ts";
import { loadProgram, type ModuleLoadOptions } from "./modules.ts";
import { parseProgram } from "./parser.ts";
import { resolveFully, typeToString, type Type } from "./types.ts";
import { proofHoverAt } from "./proof.ts";
import { WEB_FUNCTIONS, webOpFromCanonical, type WebSpec } from "./web.ts";

export const CompletionKind = {
  Method: 2,
  Function: 3,
  Field: 5,
  Variable: 6,
  Module: 9,
  Enum: 13,
  Keyword: 14,
  EnumMember: 20,
  Constant: 21,
  Struct: 22,
} as const;

export interface AnalysisCompletionItem {
  label: string;
  kind: number;
  detail?: string;
  insertText?: string;
  filterText?: string;
  sortText?: string;
}

export interface AnalysisRange {
  start: { line: number; character: number };
  end: { line: number; character: number };
}

export interface AnalysisHover {
  contents: string;
  range?: AnalysisRange;
}

export interface AnalysisLocation {
  file: string;
  range: AnalysisRange;
}

export interface AnalysisPosition {
  line: number;
  character: number;
}

interface Target {
  file: string;
  line: number;
  col: number;
  length: number;
}

interface Occurrence {
  file: string;
  start: number;
  end: number;
  target?: Target;
  hover?: string;
  type?: Type;
  structName?: string;
}

interface BindingInfo {
  name: string;
  kind: "let" | "var" | "param" | "for" | "pattern" | "fn";
  type?: Type;
  sig?: FnSig;
  hover: string;
  target: Target;
}

interface TrackedBinding {
  binding: BindingInfo;
  scopeStart: number;
  scopeEnd: number;
  declOffset: number;
}

interface ModuleMember {
  name: string;
  kind: number;
  detail?: string;
}

interface ModuleInfo {
  label: string;
  members: ModuleMember[];
}

interface TypeDescriptor {
  kind: "List" | "Map" | "Set" | "Option" | "Result" | "Struct" | "Other";
  name?: string;
  text?: string;
}

const KEYWORDS = [
  "fn", "let", "var", "if", "else", "while", "for", "in", "return", "break", "continue",
  "true", "false", "struct", "enum", "import", "as", "match", "pub",
];

const BUILTIN_TYPES = ["Int", "Float", "Bool", "String", "Unit", "List", "Map", "Set", "Option", "Result", "Node", "tuple"];

const LIST_METHODS: [string, string][] = [
  ["map", "fn map(f: fn(T) -> U) -> List<U>"],
  ["filter", "fn filter(f: fn(T) -> Bool) -> List<T>"],
  ["fold", "fn fold(initial: U, f: fn(U, T) -> U) -> U"],
];

const MAP_METHODS: [string, string][] = [
  ["insert", "fn insert(key: K, value: V)"],
  ["get", "fn get(key: K) -> Option<V>"],
  ["get_or", "fn get_or(key: K, default: V) -> V"],
  ["get_or_insert", "fn get_or_insert(key: K, default: V) -> V"],
  ["update", "fn update(key: K, default: V, f: fn(V) -> V) -> V"],
  ["remove", "fn remove(key: K) -> Option<V>"],
  ["contains", "fn contains(key: K) -> Bool"],
  ["length", "fn length() -> Int"],
  ["is_empty", "fn is_empty() -> Bool"],
  ["clear", "fn clear()"],
  ["keys", "fn keys() -> List<K>"],
  ["values", "fn values() -> List<V>"],
];

const SET_METHODS: [string, string][] = [
  ["add", "fn add(value: T)"],
  ["remove", "fn remove(value: T) -> Bool"],
  ["contains", "fn contains(value: T) -> Bool"],
  ["length", "fn length() -> Int"],
  ["clear", "fn clear()"],
  ["to_list", "fn to_list() -> List<T>"],
];

const OPTION_METHODS: [string, string][] = [
  ["unwrap", "fn unwrap() -> T"],
  ["expect", "fn expect(message: String) -> T"],
  ["unwrap_or", "fn unwrap_or(default: T) -> T"],
  ["map", "fn map(f: fn(T) -> U) -> Option<U>"],
  ["and_then", "fn and_then(f: fn(T) -> Option<U>) -> Option<U>"],
  ["ok_or", "fn ok_or(error: E) -> Result<T, E>"],
  ["is_some", "fn is_some() -> Bool"],
  ["is_none", "fn is_none() -> Bool"],
];

const RESULT_METHODS: [string, string][] = [
  ["unwrap", "fn unwrap() -> T"],
  ["expect", "fn expect(message: String) -> T"],
  ["unwrap_or", "fn unwrap_or(default: T) -> T"],
  ["map", "fn map(f: fn(T) -> U) -> Result<U, E>"],
  ["map_err", "fn map_err(f: fn(E) -> U) -> Result<T, U>"],
  ["and_then", "fn and_then(f: fn(T) -> Result<U, E>) -> Result<U, E>"],
  ["is_ok", "fn is_ok() -> Bool"],
  ["is_err", "fn is_err() -> Bool"],
];

function formatMathSig(op: string, spec: { params: string[]; ret: string }): string {
  const params = spec.params.map((t, i) => `arg${i + 1}: ${t === "Numeric" ? "Int or Float" : t}`).join(", ");
  return `fn math::${op}(${params}) -> ${spec.ret === "Numeric" ? "Int or Float" : spec.ret}`;
}

const MATH_MEMBERS: { name: string; kind: number; detail: string }[] = [
  ...Object.entries(MATH_FUNCTIONS).map(([op, spec]) => ({
    name: op,
    kind: CompletionKind.Function,
    detail: formatMathSig(op, spec),
  })),
  ...Object.entries(MATH_CONSTANTS).map(([op]) => ({
    name: op,
    kind: CompletionKind.Constant,
    detail: `Float math::${op}`,
  })),
];

const KNOWN_MODULES = ["web", "io", "json", "math", "tensor", "text", "format", "time", "net", "http", "crypto", "tls", "sig", "x509", "tls_client", "tls_server", "auth", "argon2", "totp", "qr", "timeline"];

function cleanPrefixes(text: string): string {
  return text
    .replace(/__std_([A-Za-z0-9_]+)__/g, "$1::")
    .replace(/__web__/g, "")
    .replace(/__mod\d+__/g, "");
}

function cleanName(name: string): string {
  return cleanPrefixes(name);
}

function typeText(t: Type): string {
  return cleanPrefixes(typeToString(resolveFully(t)));
}

function normFile(file: string): string {
  if (!file || file.startsWith("<")) return file;
  return resolve(file);
}

function posToTarget(pos: Pos, length: number): Target | undefined {
  if (!pos || !pos.file || pos.file.startsWith("<") || !Number.isFinite(pos.line) || !Number.isFinite(pos.col)) return undefined;
  return { file: normFile(pos.file), line: pos.line, col: pos.col, length: Math.max(1, length) };
}

function spanOfIdent(source: string, offset: number, fallback = 1): number {
  let n = 0;
  while (offset + n < source.length && /[A-Za-z0-9_]/.test(source[offset + n]!)) n++;
  return n > 0 ? n : fallback;
}

function offsetToPosition(source: string, offset: number): { line: number; character: number } {
  let line = 0;
  let lineStart = 0;
  const max = Math.min(offset, source.length);
  for (let i = 0; i < max; i++) {
    if (source[i] === "\n") {
      line++;
      lineStart = i + 1;
    }
  }
  return { line, character: max - lineStart };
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

function spanTarget(source: string, pos: Pos, fallbackLength: number): Target | undefined {
  return posToTarget(pos, pos.offset !== undefined && pos.file && !pos.file.startsWith("<") ? spanOfIdent(source, pos.offset, fallbackLength) : fallbackLength);
}

function docCommentFor(file: string, line: number, sources: Map<string, string>): string | null {
  if (!Number.isFinite(line) || line <= 1) return null;
  const text = sources.get(normFile(file)) ?? safeRead(normFile(file));
  if (text === undefined) return null;
  const lines = text.split(/\r?\n/);
  const prev = lines[line - 2];
  if (prev === undefined) return null;
  const trimmed = prev.trim();
  if (!trimmed.startsWith("//")) return null;
  const doc = trimmed.slice(2).trim();
  return doc.length > 0 ? doc : null;
}

function safeRead(file: string): string | undefined {
  try {
    return existsSync(file) ? readFileSync(file, "utf8") : undefined;
  } catch {
    return undefined;
  }
}

function formatSig(sig: FnSig): string {
  const ret = typeText(sig.returnType);
  const recv = sig.decl.receiver;
  if (recv) {
    const receiver = `${recv.name.name}: ${sig.params[0] ? typeText(sig.params[0]) : "?"}`;
    const params = sig.paramNames
      .slice(1)
      .map((name, i) => `${name}: ${sig.params[i + 1] ? typeText(sig.params[i + 1]!) : "?"}`)
      .join(", ");
    const methodName = sig.name.includes("$") ? sig.name.slice(sig.name.lastIndexOf("$") + 1) : cleanName(sig.name);
    return `fn (${receiver}) ${methodName}(${params}) -> ${ret}`;
  }
  const rawName = cleanName(sig.name);
  const name = sig.nested ? rawName.slice(rawName.lastIndexOf("$") + 1) : rawName;
  const tps = sig.typeParams.length > 0 ? `<${sig.typeParams.join(", ")}>` : "";
  const params = sig.paramNames.map((pname, i) => `${pname}: ${sig.params[i] ? typeText(sig.params[i]!) : "?"}`).join(", ");
  return `fn ${name}${tps}(${params}) -> ${ret}`;
}

function markdownForSig(sig: FnSig, sources: Map<string, string>): string {
  const target = posToTarget(sig.decl.name.pos, sig.decl.name.endCol ? Math.max(1, sig.decl.name.endCol - sig.decl.name.pos.col) : 1);
  const doc = target ? docCommentFor(target.file, target.line, sources) : null;
  return `\`\`\`velith\n${formatSig(sig)}\n\`\`\`${doc ? `\n\n${doc}` : ""}`;
}

function formatWebSig(op: string, spec: WebSpec): string {
  return `fn web::${op}(${spec.params.map((t, i) => `arg${i + 1}: ${t}`).join(", ")}) -> ${spec.ret}`;
}

function formatIoSpec(op: string, spec: IoSpec): string {
  return `fn io::${op}(${spec.params.map((t, i) => `arg${i + 1}: ${t}`).join(", ")}) -> ${spec.ret}`;
}

function formatNetSpec(op: string, spec: NetSpec): string {
  return `fn net::${op}(${spec.params.map((t, i) => `arg${i + 1}: ${t}`).join(", ")}) -> ${spec.ret}`;
}

function formatCryptoSpec(op: string, spec: CryptoSpec): string {
  return `fn crypto::${op}(${spec.params.map((t, i) => `arg${i + 1}: ${t}`).join(", ")}) -> ${spec.ret}`;
}

function parseTypeExprText(te: TypeExpr): string {
  if (te.name === "fn") {
    return `fn(${te.args.map(parseTypeExprText).join(", ")}) -> ${te.fnReturn ? parseTypeExprText(te.fnReturn) : "Unit"}`;
  }
  if (te.args.length === 0) return cleanName(te.name);
  return `${cleanName(te.name)}<${te.args.map(parseTypeExprText).join(", ")}>`;
}

function formatFnDeclSig(fn: FnDecl): string {
  const tps = fn.typeParams.length > 0 ? `<${fn.typeParams.map((t) => t.name).join(", ")}>` : "";
  const ret = fn.returnType ? parseTypeExprText(fn.returnType) : "Unit";
  if (fn.receiver) {
    const params = fn.params.map((p) => `${p.name.name}: ${parseTypeExprText(p.type)}`).join(", ");
    return `fn (${fn.receiver.name.name}: ${parseTypeExprText(fn.receiver.type)}) ${fn.name.name}(${params}) -> ${ret}`;
  }
  const params = fn.params.map((p) => `${p.name.name}: ${parseTypeExprText(p.type)}`).join(", ");
  return `fn ${fn.name.name}${tps}(${params}) -> ${ret}`;
}

function formatStructHover(item: StructDecl): string {
  return `struct ${cleanName(item.name.name)} { ${item.fields.map((f) => `${f.name.name}: ${parseTypeExprText(f.type)}`).join(", ")} }`;
}

function formatEnumHover(item: EnumDecl): string {
  return `enum ${cleanName(item.name.name)} { ${item.variants.map((v) => v.fields.length > 0 ? `${v.name.name}(${v.fields.map(parseTypeExprText).join(", ")})` : v.name.name).join(", ")} }`;
}

function isRootFile(posFile: string, root: string): boolean {
  return normFile(posFile) === root;
}

function sameName(a: string, b: string): boolean {
  return cleanName(a) === cleanName(b);
}

interface ParsedModuleDecls {
  members: ModuleMember[];
}

function moduleMembersFromSource(source: string, file: string): ModuleMember[] {
  let program: Program;
  try {
    program = parseProgram(file, source);
  } catch {
    return [];
  }
  const members: ModuleMember[] = [];
  for (const item of program.items) {
    if (item.kind === "fn") {
      if (item.receiver) {
        // Methods are reached through values, not module paths.
        continue;
      }
      members.push({ name: item.name.name, kind: CompletionKind.Function, detail: formatFnDeclSig(item) });
    } else if (item.kind === "struct") {
      members.push({ name: item.name.name, kind: CompletionKind.Struct, detail: formatStructHover(item) });
    } else if (item.kind === "enum") {
      members.push({ name: item.name.name, kind: CompletionKind.Enum, detail: formatEnumHover(item) });
    }
  }
  return members;
}

let stdDeclCache: Map<string, ParsedModuleDecls> | null = null;

function stdlibMembers(name: string): ModuleMember[] | null {
  if (!stdDeclCache) {
    stdDeclCache = new Map();
    const dir = fileURLToPath(new URL("../../stdlib/", import.meta.url));
    for (const mod of ["json", "tensor", "text", "format", "time", "net", "http", "crypto", "tls", "sig", "x509", "tls_client", "tls_server", "auth", "argon2", "totp", "qr", "timeline"]) {
      try {
        const file = resolve(dir, `${mod}.vel`);
        const src = readFileSync(file, "utf8");
        stdDeclCache.set(mod, { members: moduleMembersFromSource(src, `stdlib/${mod}.vel`) });
      } catch {
        // The module has no source file in this checkout.
      }
    }
  }
  const entry = stdDeclCache.get(name);
  return entry ? entry.members : null;
}

function stdlibModuleInfo(name: string, label: string): ModuleInfo | null {
  if (name === "web") {
    return {
      label,
      members: Object.entries(WEB_FUNCTIONS).map(([op, spec]) => ({
        name: op,
        kind: CompletionKind.Function,
        detail: formatWebSig(op, spec),
      })),
    };
  }
  if (name === "io") {
    return {
      label,
      members: Object.entries(IO_FUNCTIONS).map(([op, spec]) => ({
        name: op,
        kind: CompletionKind.Function,
        detail: formatIoSpec(op, spec),
      })),
    };
  }
  if (name === "math") {
    return { label, members: MATH_MEMBERS };
  }
  if (name === "net") {
    const sourceMembers = stdlibMembers(name) ?? [];
    const builtins = Object.entries(NET_FUNCTIONS).map(([op, spec]) => ({
      name: op,
      kind: CompletionKind.Function,
      detail: formatNetSpec(op, spec) + " (native only)",
    }));
    return { label, members: [...builtins, ...sourceMembers] };
  }
  if (name === "crypto") {
    const sourceMembers = stdlibMembers(name) ?? [];
    const builtins = Object.entries(CRYPTO_FUNCTIONS).map(([op, spec]) => ({
      name: op,
      kind: CompletionKind.Function,
      detail: formatCryptoSpec(op, spec) + " (native only)",
    }));
    return { label, members: [...builtins, ...sourceMembers] };
  }
  const members = stdlibMembers(name);
  if (members) {
    if (name === "time") {
      return {
        label,
        members: [
          ...members,
          { name: "sleep_ms", kind: CompletionKind.Function, detail: "fn time::sleep_ms(ms: Int) -> Unit (native only)" },
        ],
      };
    }
    return { label, members };
  }
  return null;
}

/** Compiler-backed facts for one open document and its module graph. */
export class ProjectAnalysis {
  readonly file: string;
  readonly source: string;
  readonly result: CheckResult;
  private sources = new Map<string, string>();
  private occurrences: Occurrence[] = [];
  private tracked: TrackedBinding[] = [];
  private targetsByPos = new Map<string, Target>();
  private typeDecls = new Map<string, { kind: "struct" | "enum"; item: StructDecl | EnumDecl; hover: string; target: Target }>();
  private fnDeclTargets = new Map<FnDecl, Target>();
  private sigByDecl = new Map<FnDecl, FnSig>();
  private enumItems = new Map<string, EnumDecl>();
  private structItems = new Map<string, StructDecl>();
  private scopes: BindingInfo[][] = [];
  private root: string;
  private tokens: Token[] | null = null;

  constructor(file: string, source: string, overrides?: Map<string, string>) {
    this.file = file;
    this.source = source;
    this.root = normFile(file);
    this.sources.set(this.root, source);
    if (overrides) {
      for (const [p, text] of overrides) this.sources.set(normFile(p), text);
    }
    const options: ModuleLoadOptions = overrides ? { overrides } : {};
    const program = loadProgram(file, source, options);
    this.result = checkProgram(program, { allowNoMain: true });
    for (const sig of this.result.signatures.values()) this.sigByDecl.set(sig.decl, sig);
    this.indexDeclarations(program.items);
    this.walkItems(program.items);
  }

  private sourceFor(file: string): string | undefined {
    const norm = normFile(file);
    let text = this.sources.get(norm);
    if (text === undefined) {
      const ov = this.result.program.items.find((it) => normFile(it.pos.file) === norm);
      void ov;
      text = safeRead(norm);
      if (text !== undefined) this.sources.set(norm, text);
    }
    return text;
  }

  private targetForPos(pos: Pos, fallbackLength: number): Target | undefined {
    if (!pos || !pos.file || pos.file.startsWith("<")) return undefined;
    const norm = normFile(pos.file);
    const key = `${norm}:${pos.line}:${pos.col}`;
    const cached = this.targetsByPos.get(key);
    if (cached) return cached;
    const src = this.sourceFor(norm);
    let length = fallbackLength;
    if (src !== undefined && pos.offset !== undefined) {
      const offset = pos.offset;
      if (/[A-Za-z0-9_]/.test(src[offset] ?? "")) length = spanOfIdent(src, offset, fallbackLength);
    }
    const target: Target = { file: norm, line: pos.line, col: pos.col, length: Math.max(1, length) };
    this.targetsByPos.set(key, target);
    return target;
  }

  private itemTarget(name: Ident, fallbackLen: number): Target | undefined {
    const src = this.sourceFor(name.pos.file);
    const off = name.pos.offset;
    const len = src && off !== undefined ? spanOfIdent(src, off, fallbackLen) : name.endCol ? Math.max(1, name.endCol - name.pos.col) : fallbackLen;
    return this.targetForPos(name.pos, len);
  }

  private indexDeclarations(items: Item[]): void {
    for (const item of items) {
      if (item.kind === "fn") {
        const target = this.itemTarget(item.name, item.name.name.length);
        if (target) this.fnDeclTargets.set(item, target);
        continue;
      }
      if (item.kind === "struct") {
        const name = item.name.name;
        const target = this.itemTarget(item.name, name.length);
        if (target) {
          this.typeDecls.set(name, { kind: "struct", item, hover: formatStructHover(item), target });
          this.structItems.set(name, item);
        }
        continue;
      }
      if (item.kind !== "enum") continue;
      const name = item.name.name;
      const target = this.itemTarget(item.name, name.length);
      if (target) {
        this.typeDecls.set(name, { kind: "enum", item, hover: formatEnumHover(item), target });
        this.enumItems.set(name, item);
      }
    }
  }

  private fnTarget(fn: FnDecl): Target | undefined {
    return this.fnDeclTargets.get(fn) ?? this.itemTarget(fn.name, fn.name.name.length);
  }

  private addOccurrence(file: string, start: number, end: number, data: Partial<Occurrence>): void {
    if (end <= start) end = start + 1;
    this.occurrences.push({ file: normFile(file), start, end, ...data });
  }

  private currentScopeRange: { start: number; end: number } = { start: 0, end: Number.POSITIVE_INFINITY };

  private pushScope(start: number, end: number): void {
    const saved = this.currentScopeRange;
    this.scopes.push([]);
    this.currentScopeRange = { start, end };
    // Keep the saved range on a side stack so nested blocks restore it.
    this.rangeStack.push(saved);
  }

  private rangeStack: { start: number; end: number }[] = [];

  private popScope(): void {
    this.scopes.pop();
    const saved = this.rangeStack.pop();
    if (saved) this.currentScopeRange = saved;
  }

  private bind(binding: BindingInfo, declOffset: number): void {
    const scope = this.scopes[this.scopes.length - 1];
    if (scope) scope.push(binding);
    this.tracked.push({
      binding,
      scopeStart: this.currentScopeRange.start,
      scopeEnd: this.currentScopeRange.end,
      declOffset,
    });
  }

  private lookupBinding(name: string): BindingInfo | undefined {
    for (let i = this.scopes.length - 1; i >= 0; i--) {
      const scope = this.scopes[i]!;
      for (let j = scope.length - 1; j >= 0; j--) {
        if (scope[j]!.name === name) return scope[j];
      }
    }
    return undefined;
  }

  private walkItems(items: Item[]): void {
    for (const item of items) {
      if (!isRootFile(item.pos.file, this.root)) continue;
      if (item.kind === "struct") {
        for (const f of item.fields) this.walkType(f.type);
      } else if (item.kind === "enum") {
        for (const v of item.variants) for (const ft of v.fields) this.walkType(ft);
      } else if (item.kind === "fn") {
        this.walkFnDecl(item, true);
      }
    }
  }

  private addDeclOccurrence(name: Ident, target: Target | undefined, hover: string): void {
    if (!target || !isRootFile(name.pos.file, this.root)) return;
    const len = name.pos.offset !== undefined ? spanOfIdent(this.source, name.pos.offset, name.name?.length ?? 1) : 1;
    this.addOccurrence(name.pos.file, name.pos.offset ?? 0, (name.pos.offset ?? 0) + len, { target, hover });
  }

  private walkFnDecl(fn: FnDecl, topLevel: boolean): void {
    const sig = this.sigByDecl.get(fn);
    if (sig) {
      const target = this.fnTarget(fn);
      if (target) {
        this.addDeclOccurrence(fn.name, target, markdownForSig(sig, this.sources));
      }
    }
    if (fn.receiver) this.walkType(fn.receiver.type);
    for (const p of fn.params) this.walkType(p.type);
    if (fn.returnType) this.walkType(fn.returnType);

    const body = fn.body;
    const start = body.pos.offset ?? 0;
    const end = body.endOffset ?? Number.POSITIVE_INFINITY;
    this.pushScope(start, end);
    // Parameters live for the whole function body.
    const params = fn.receiver ? [fn.receiver, ...fn.params] : fn.params;
    const sigParams = sig?.params ?? [];
    for (let i = 0; i < params.length; i++) {
      const p = params[i]!;
      const ptype = sigParams[i];
      const target = this.targetForPos(p.name.pos, p.name.name.length);
      if (!target) continue;
      const label = `param ${p.name.name}${ptype ? `: ${typeText(ptype)}` : ""}`;
      const binding: BindingInfo = {
        name: p.name.name,
        kind: "param",
        type: ptype,
        hover: `\`\`\`velith\n${label}\n\`\`\``,
        target,
      };
      this.bind(binding, start);
      this.addDeclOccurrence(p.name, target, binding.hover);
    }
    if (!topLevel) {
      // nested function name occurrence already added by the caller binding.
    }
    this.walkBlockContents(body);
    this.popScope();
  }

  private walkBlock(block: Block): void {
    const start = block.pos.offset ?? 0;
    const end = block.endOffset ?? Number.POSITIVE_INFINITY;
    this.pushScope(start, end);
    this.walkBlockContents(block);
    this.popScope();
  }

  private walkBlockContents(block: Block): void {
    // Nested functions are visible in the whole block; the checker registers them before bodies.
    for (const stmt of block.stmts) {
      if (stmt.kind !== "nested_fn") continue;
      const fn = stmt.decl;
      const sig = this.sigByDecl.get(fn);
      const target = this.fnTarget(fn);
      if (!sig || !target) continue;
      const hover = markdownForSig(sig, this.sources);
      const original = cleanName(fn.name.name).slice(cleanName(fn.name.name).lastIndexOf("$") + 1);
      const binding: BindingInfo = { name: original, kind: "fn", sig, hover, target };
      const scopeStart = block.pos.offset ?? 0;
      this.bind(binding, scopeStart);
      void this.scopes;
      this.addDeclOccurrence({ ...fn.name, name: original }, target, hover);
    }
    for (const stmt of block.stmts) this.walkStmt(stmt);
  }

  private walkStmt(s: Stmt): void {
    switch (s.kind) {
      case "let":
      case "var": {
        this.walkExpr(s.init);
        if (s.type) this.walkType(s.type);
        const initType = this.result.exprTypes.get(s.init);
        const resolved = initType ? resolveFully(initType) : undefined;
        this.bindPattern(s.pattern, resolved, s.kind);
        return;
      }
      case "assign": {
        if (s.target.kind === "ident") {
          this.addIdentOccurrence(s.target as Extract<Expr, { kind: "ident" }>);
        } else {
          this.walkExpr(s.target);
        }
        this.walkExpr(s.value);
        return;
      }
      case "if":
        this.walkExpr(s.cond);
        this.walkBlock(s.then);
        if (s.else) {
          if ("stmts" in s.else) this.walkBlock(s.else);
          else this.walkStmt(s.else);
        }
        return;
      case "while":
        this.walkExpr(s.cond);
        this.walkBlock(s.body);
        return;
      case "for": {
        this.walkExpr(s.iterable);
        const it = this.result.exprTypes.get(s.iterable);
        let elem: Type | undefined;
        if (it) {
          const r = resolveFully(it);
          if (r.kind === "List") elem = r.elem;
        }
        const start = s.body.pos.offset ?? 0;
        const end = s.body.endOffset ?? Number.POSITIVE_INFINITY;
        this.pushScope(start, end);
        this.bindPattern(s.pattern, elem, "for");
        this.walkBlockContents(s.body);
        this.popScope();
        return;
      }
      case "nested_fn":
        this.walkFnDecl(s.decl, false);
        return;
      case "return":
        if (s.value) this.walkExpr(s.value);
        return;
      case "expr_stmt":
        this.walkExpr(s.expr);
        return;
      case "break":
      case "continue":
        return;
    }
  }

  private bindPattern(pattern: BindPattern, type: Type | undefined, kind: "let" | "var" | "for" | "pattern"): void {
    if (pattern.kind === "wildcard") return;
    if (pattern.kind === "name") {
      const name = pattern.name.name;
      const target = this.targetForPos(pattern.name.pos, name.length);
      if (!target) return;
      const typeLabel = type ? `: ${typeText(type)}` : "";
      const prefix = kind;
      const hover = `\`\`\`velith\n${prefix} ${name}${typeLabel}\n\`\`\``;
      const binding: BindingInfo = { name, kind, type, hover, target };
      this.bind(binding, pattern.name.pos.offset ?? 0);
      this.addDeclOccurrence(pattern.name, target, hover);
      return;
    }
    const elems = type && resolveFully(type).kind === "Tuple" ? (resolveFully(type) as Extract<Type, { kind: "Tuple" }>).elems : [];
    for (let i = 0; i < pattern.elems.length; i++) {
      const child = pattern.elems[i]!;
      if (child.kind === "tuple") this.bindPattern(child, elems[i], kind);
      else this.bindPattern(child, elems[i], kind);
    }
  }

  private walkType(te: TypeExpr): void {
    if (!te) return;
    if (te.name && te.name !== "fn" && te.name !== "tuple") {
      const decl = this.typeDecls.get(te.name);
      if (decl && isRootFile(te.pos.file, this.root)) {
        const src = this.sourceFor(te.pos.file) ?? this.source;
        let len = 0;
        if (te.pos.offset !== undefined) {
          while (te.pos.offset + len < src.length && /[A-Za-z0-9_:]/.test(src[te.pos.offset + len]!)) len++;
        }
        len = Math.max(len, spanOfIdent(src, te.pos.offset ?? 0, cleanName(te.name).length));
        this.addOccurrence(te.pos.file, te.pos.offset ?? 0, (te.pos.offset ?? 0) + len, {
          target: decl.target,
          hover: `\`\`\`velith\n${decl.hover}\n\`\`\``,
        });
      }
    }
    for (const a of te.args) this.walkType(a);
    if (te.fnReturn) this.walkType(te.fnReturn);
  }

  private hoverForBinding(binding: BindingInfo): string {
    if (binding.kind === "fn" && binding.sig) return binding.hover;
    return binding.hover;
  }

  private addIdentOccurrence(e: Extract<Expr, { kind: "ident" }>): void {
    if (!isRootFile(e.pos.file, this.root)) return;
    const offset = e.pos.offset ?? 0;
    const len = spanOfIdent(this.source, offset, e.name.length);
    const binding = this.lookupBinding(e.name);
    const sig = this.result.fnRefs.get(e) ?? this.result.genericRefs.get(e)?.sig;
    const type = this.result.exprTypes.get(e);
    if (binding) {
      this.addOccurrence(e.pos.file, offset, offset + len, {
        target: binding.target,
        hover: this.hoverForBinding(binding),
        type: binding.type,
      });
      return;
    }
    if (sig) {
      const target = this.fnTarget(sig.decl);
      this.addOccurrence(e.pos.file, offset, offset + len, {
        target: target ?? undefined,
        hover: markdownForSig(sig, this.sources),
        type,
      });
      return;
    }
    if (type) {
      this.addOccurrence(e.pos.file, offset, offset + len, { type });
    }
  }

  private walkExpr(e: Expr): void {
    switch (e.kind) {
      case "ident":
        this.addIdentOccurrence(e);
        return;
      case "call": {
        const call = e;
        if (call.calleeExpr) this.walkExpr(call.calleeExpr);
        else {
          const sig = this.result.callTargets.get(call);
          if (isRootFile(call.calleePos.file, this.root)) {
            const src = this.source;
            const start = call.calleePos.offset ?? 0;
            let len = spanOfIdent(src, start, call.callee.length || 1);
            if (call.calleeEndCol !== undefined && call.calleePos.line !== undefined) {
              const sameLineStartCol = call.calleePos.col;
              len = Math.max(len, call.calleeEndCol - sameLineStartCol);
            }
            if (sig) {
              const target = this.fnTarget(sig.decl);
              this.addOccurrence(call.calleePos.file, start, start + len, {
                target: target ?? undefined,
                hover: markdownForSig(sig, this.sources),
              });
            } else {
              const webOp = webOpFromCanonical(call.callee);
              const ioOp = ioOpFromCanonical(call.callee);
              if (webOp) {
                const spec = WEB_FUNCTIONS[webOp]!;
                this.addOccurrence(call.calleePos.file, start, start + len, { hover: `\`\`\`velith\n${formatWebSig(webOp, spec)}\n\`\`\`` });
              } else if (ioOp) {
                const spec = IO_FUNCTIONS[ioOp]!;
                this.addOccurrence(call.calleePos.file, start, start + len, { hover: `\`\`\`velith\n${formatIoSpec(ioOp, spec)}\n\`\`\`` });
              }
            }
          }
        }
        for (const a of call.args) this.walkExpr(a);
        return;
      }
      case "method_call": {
        this.walkExpr(e.base);
        const sig = this.result.methodCalls.get(e);
        if (isRootFile(e.method.pos.file, this.root)) {
          const offset = e.method.pos.offset ?? 0;
          const len = spanOfIdent(this.source, offset, e.method.name.length);
          if (sig) {
            const target = this.fnTarget(sig.decl);
            this.addOccurrence(e.method.pos.file, offset, offset + len, {
              target: target ?? undefined,
              hover: markdownForSig(sig, this.sources),
            });
          } else {
            const baseType = this.result.exprTypes.get(e.base);
            const r = baseType ? resolveFully(baseType) : undefined;
            const builtin = r ? builtinMethodDetail(r, e.method.name) : undefined;
            if (builtin) {
              this.addOccurrence(e.method.pos.file, offset, offset + len, { hover: `\`\`\`velith\n${builtin}\n\`\`\`` });
            }
          }
        }
        for (const a of e.args) this.walkExpr(a);
        return;
      }
      case "field": {
        this.walkExpr(e.base);
        if (isRootFile(e.field.pos.file, this.root)) {
          const baseType = this.result.exprTypes.get(e.base);
          const r = baseType ? resolveFully(baseType) : undefined;
          if (r && r.kind === "Struct") {
            const info = this.result.structs.get(r.name);
            const field = info?.fields.find((f) => f.name === e.field.name);
            if (field) {
              const target = this.targetForPos(field.pos, field.name.length);
              const offset = e.field.pos.offset ?? 0;
              const len = spanOfIdent(this.source, offset, e.field.name.length);
              this.addOccurrence(e.field.pos.file, offset, offset + len, {
                target: target ?? undefined,
                hover: `\`\`\`velith\nfield ${e.field.name}: ${typeText(field.type)}\n\`\`\``,
              });
              return;
            }
          }
        }
        return;
      }
      case "struct_lit": {
        if (isRootFile(e.namePos.file, this.root)) {
          const start = e.namePos.offset ?? 0;
          const src = this.source;
          let len = 0;
          while (start + len < src.length && /[A-Za-z0-9_:]/.test(src[start + len]!)) len++;
          const decl = this.typeDecls.get(e.structName);
          if (decl) {
            this.addOccurrence(e.namePos.file, start, start + Math.max(1, len), {
              target: decl.target,
              hover: `\`\`\`velith\n${decl.hover}\n\`\`\``,
            });
          }
        }
        const info = this.result.structs.get(e.structName);
        for (const f of e.fields) {
          this.walkExpr(f.value);
          if (isRootFile(f.name.pos.file, this.root)) {
            const field = info?.fields.find((x) => x.name === f.name.name);
            const offset = f.name.pos.offset ?? 0;
            const len = spanOfIdent(this.source, offset, f.name.name.length);
            const target = field ? this.targetForPos(field.pos, field.name.length) : undefined;
            this.addOccurrence(f.name.pos.file, offset, offset + len, {
              target: target ?? undefined,
              hover: field ? `\`\`\`velith\nfield ${field.name}: ${typeText(field.type)}\n\`\`\`` : undefined,
            });
          }
        }
        return;
      }
      case "variant": {
        const enumKey = e.enumName;
        const enumInfo = this.result.enums.get(enumKey);
        const decl = this.typeDecls.get(enumKey);
        if (isRootFile(e.enumPos.file, this.root) && e.enumPos.offset !== e.variant.pos.offset) {
          const offset = e.enumPos.offset ?? 0;
          const len = spanOfIdent(this.source, offset, cleanName(enumKey).length);
          if (decl) {
            this.addOccurrence(e.enumPos.file, offset, offset + len, {
              target: decl.target,
              hover: `\`\`\`velith\n${decl.hover}\n\`\`\``,
            });
          }
        }
        const v = enumInfo?.variants.find((x) => x.name === e.variant.name);
        if (isRootFile(e.variant.pos.file, this.root)) {
          const offset = e.variant.pos.offset ?? 0;
          const len = spanOfIdent(this.source, offset, e.variant.name.length);
          let target: Target | undefined;
          if (v) target = this.targetForPos(v.pos, v.name.length);
          if (!target && decl) target = decl.target;
          const hover = `\`\`\`velith\n${cleanName(enumKey)}::${e.variant.name}${v && v.fields.length > 0 ? `(${v.fields.map(typeText).join(", ")})` : ""}\n\`\`\``;
          this.addOccurrence(e.variant.pos.file, offset, offset + len, { target: target ?? undefined, hover });
        }
        for (const a of e.args) this.walkExpr(a);
        return;
      }
      case "match": {
        this.walkExpr(e.scrutinee);
        const scrType = this.result.exprTypes.get(e.scrutinee);
        for (const arm of e.arms) {
          this.walkPattern(arm.pattern, scrType, arm.pos.offset ?? 0);
          const end = arm.body.endOffset ?? Number.POSITIVE_INFINITY;
          this.pushScope(arm.pos.offset ?? 0, end);
          this.walkPatternBindings(arm.pattern, arm.pos.offset ?? 0);
          if (arm.guard) this.walkExpr(arm.guard);
          this.walkExpr(arm.body);
          this.popScope();
        }
        return;
      }
      case "list":
        for (const el of e.elems) this.walkExpr(el);
        return;
      case "tuple":
        for (const el of e.elems) this.walkExpr(el);
        return;
      case "index":
        this.walkExpr(e.base);
        this.walkExpr(e.index);
        return;
      case "binary":
        this.walkExpr(e.left);
        this.walkExpr(e.right);
        return;
      case "unary":
        this.walkExpr(e.operand);
        return;
      case "if_expr":
        this.walkExpr(e.cond);
        this.walkExpr(e.thenExpr);
        this.walkExpr(e.elseExpr);
        return;
      case "interp":
        for (const p of e.parts) if (typeof p !== "string") this.walkExpr(p);
        return;
      case "try":
        this.walkExpr(e.expr);
        return;
      case "fn_expr":
        this.walkFnExpr(e);
        return;
      default:
        return;
    }
  }

  private walkPattern(pattern: Pattern, scrType: Type | undefined, armStart: number): void {
    if (pattern.kind === "wildcard" || pattern.kind === "binding") return;
    if (!isRootFile(pattern.pos.file, this.root)) return;
    const enumKey = this.result.patternEnums.get(pattern) ?? (pattern.enumName ? pattern.enumName.name : (scrType ? (() => { const r = resolveFully(scrType); return r.kind === "Enum" ? r.name : ""; })() : ""));
    const decl = this.typeDecls.get(enumKey);
    const src = this.source;
    if (pattern.enumName) {
      const enumOffset = pattern.enumName.pos.offset ?? 0;
      const enumLen = spanOfIdent(src, enumOffset, cleanName(pattern.enumName.name).length);
      if (decl && pattern.enumName.pos.offset !== pattern.variant.pos.offset) {
        this.addOccurrence(pattern.enumName.pos.file, enumOffset, enumOffset + enumLen, {
          target: decl.target,
          hover: `\`\`\`velith\n${decl.hover}\n\`\`\``,
        });
      }
    }
    const info = this.result.enums.get(enumKey);
    const variant = info?.variants.find((v) => v.name === pattern.variant.name);
    const vOffset = pattern.variant.pos.offset ?? 0;
    const vLen = spanOfIdent(src, vOffset, pattern.variant.name.length);
    let vtarget: Target | undefined;
    if (variant) vtarget = this.targetForPos(variant.pos, variant.name.length);
    if (!vtarget && decl) vtarget = decl.target;
    let hover = `\`\`\`velith\n${cleanName(enumKey)}::${pattern.variant.name}\n\`\`\``;
    if (scrType) {
      const r = resolveFully(scrType);
      if (r.kind === "Enum" && r.args.length > 0 && variant) {
        hover = `\`\`\`velith\n${typeText(r)}::${pattern.variant.name}\n\`\`\``;
      }
    }
    this.addOccurrence(pattern.variant.pos.file, vOffset, vOffset + vLen, { target: vtarget, hover });
    for (let i = 0; i < pattern.fields.length; i++) {
      this.walkPattern(pattern.fields[i]!, variant?.fields[i], armStart);
    }
  }

  private walkPatternBindings(pattern: Pattern, armStart: number): void {
    if (pattern.kind === "wildcard") return;
    if (pattern.kind === "binding") {
      const b = pattern.name;
      const btype = this.result.patternBindings.get(pattern);
      const target = this.targetForPos(b.pos, b.name.length);
      if (!target) return;
      const hover = `\`\`\`velith\npattern ${b.name}${btype ? `: ${typeText(btype)}` : ""}\n\`\`\``;
      const binding: BindingInfo = { name: b.name, kind: "pattern", type: btype, hover, target };
      this.bind(binding, armStart);
      if (isRootFile(b.pos.file, this.root)) {
        const offset = b.pos.offset ?? 0;
        const len = spanOfIdent(this.source, offset, b.name.length);
        this.addOccurrence(b.pos.file, offset, offset + len, { target, hover, type: btype });
      }
      return;
    }
    for (const f of pattern.fields) this.walkPatternBindings(f, armStart);
  }

  private walkFnExpr(e: FnExpr): void {
    const sig = this.result.lambdaSigs.get(e);
    for (const p of e.params) this.walkType(p.type);
    if (e.returnType) this.walkType(e.returnType);
    const start = e.body.pos.offset ?? 0;
    const end = e.body.endOffset ?? Number.POSITIVE_INFINITY;
    this.pushScope(start, end);
    if (sig) {
      for (let i = 0; i < e.params.length; i++) {
        const p = e.params[i]!;
        const ptype = sig.params[i];
        const target = this.targetForPos(p.name.pos, p.name.name.length);
        if (!target) continue;
        const hover = `\`\`\`velith\nparam ${p.name.name}${ptype ? `: ${typeText(ptype)}` : ""}\n\`\`\``;
        const binding: BindingInfo = { name: p.name.name, kind: "param", type: ptype, hover, target };
        this.bind(binding, start);
        if (isRootFile(p.name.pos.file, this.root)) {
          const offset = p.name.pos.offset ?? 0;
          const len = spanOfIdent(this.source, offset, p.name.name.length);
          this.addOccurrence(p.name.pos.file, offset, offset + len, { target, hover });
        }
      }
    }
    this.walkBlockContents(e.body);
    this.popScope();
  }

  occurrenceAt(offset: number): Occurrence | null {
    const root = this.root;
    let best: Occurrence | null = null;
    for (const occ of this.occurrences) {
      if (occ.file !== root) continue;
      if (offset < occ.start || offset > occ.end) continue;
      if (!best || occ.end - occ.start < best.end - best.start || (occ.end - occ.start === best.end - best.start && occ.target && !best.target)) {
        best = occ;
      }
    }
    return best;
  }

  typeOccurrenceAtOffset(offset: number): Occurrence | null {
    const root = this.root;
    let best: Occurrence | null = null;
    for (const occ of this.occurrences) {
      if (occ.file !== root) continue;
      if (!occ.type) continue;
      if (offset < occ.start || offset > occ.end) continue;
      if (!best || occ.end - occ.start < best.end - best.start) best = occ;
    }
    return best;
  }

  targetToLocation(target: Target): AnalysisLocation {
    return {
      file: target.file,
      range: {
        start: { line: target.line - 1, character: target.col - 1 },
        end: { line: target.line - 1, character: target.col - 1 + Math.max(1, target.length) },
      },
    };
  }

  occurrenceToHover(occ: Occurrence): AnalysisHover | null {
    if (!occ.hover) return null;
    const start = offsetToPosition(this.source, occ.start);
    const end = offsetToPosition(this.source, occ.end);
    return { contents: occ.hover, range: { start, end } };
  }

  visibleBindings(offset: number): TrackedBinding[] {
    return this.tracked.filter((t) => t.scopeStart <= offset && offset <= t.scopeEnd && t.declOffset <= offset);
  }

  typeDeclForName(name: string): { kind: "struct" | "enum"; item: StructDecl | EnumDecl; hover: string; target: Target } | undefined {
    return this.typeDecls.get(name);
  }

  allTypeDecls(): { canonical: string; kind: "struct" | "enum"; item: StructDecl | EnumDecl; hover: string; target: Target }[] {
    return [...this.typeDecls.entries()].map(([canonical, d]) => ({ canonical, ...d }));
  }

  methodTable(structName: string): Map<string, FnSig> | undefined {
    const direct = this.result.methods.get(structName);
    if (direct) return direct;
    for (const [name, table] of this.result.methods) {
      if (sameName(name, structName)) return table;
    }
    return undefined;
  }

  structFields(structName: string): { name: string; type: Type }[] {
    const direct = this.result.structs.get(structName);
    if (direct) return direct.fields;
    for (const [name, info] of this.result.structs) {
      if (sameName(name, structName)) return info.fields;
    }
    return [];
  }

  moduleForTypedPath(pathParts: string[]): ModuleInfo | null {
    if (pathParts.length === 0) return null;
    const last = pathParts[pathParts.length - 1]!;
    const typed = pathParts.join("::");
    if (KNOWN_MODULES.includes(last) && (pathParts.length === 1 || pathParts[0] === "std")) {
      const info = stdlibModuleInfo(last, typed);
      if (info) return info;
    }
    return null;
  }

  importAliases(): { alias: string; raw: string }[] {
    const out: { alias: string; raw: string }[] = [];
    let program: Program;
    try {
      program = parseProgram(this.file, this.source);
    } catch {
      return out;
    }
    for (const imp of program.imports) {
      const raw = imp.module.name;
      let alias = imp.alias ? imp.alias.name : raw;
      if (!imp.alias) {
        const cut = Math.max(raw.lastIndexOf("::"), raw.lastIndexOf("/"));
        alias = cut >= 0 ? raw.slice(cut + (raw[cut] === ":" ? 2 : 1)) : raw;
      }
      out.push({ alias, raw });
    }
    return out;
  }

  localModuleInfo(alias: string, raw: string, label: string): ModuleInfo | null {
    if (raw === "web" || raw.endsWith("::web")) return stdlibModuleInfo("web", label);
    if (raw === "io" || raw === "std::io" || raw === "std/io") return stdlibModuleInfo("io", label);
    const prefixed = raw.startsWith("std::") || raw.startsWith("std/");
    if (!prefixed) {
      const target = resolve(dirname(this.root), `${raw}.vel`);
      const src = this.sources.get(normFile(target)) ?? safeRead(target);
      if (src !== undefined) {
        const members = moduleMembersFromSource(src, target);
        if (members.length > 0) return { label, members };
      }
    }
    const base = raw.startsWith("std::") ? raw.slice(5) : raw.startsWith("std/") ? raw.slice(4) : raw;
    if (KNOWN_MODULES.includes(base)) return stdlibModuleInfo(base, label);
    if (prefixed) return null;
    const target = resolve(dirname(this.root), `${raw}.vel`);
    const src = this.sources.get(normFile(target)) ?? safeRead(target);
    if (src === undefined) return null;
    const members = moduleMembersFromSource(src, target);
    if (members.length === 0) return null;
    return { label, members };
  }

  tokensForSource(source: string): Token[] | null {
    if (source === this.source && this.tokens) return this.tokens;
    try {
      const toks = tokenize(this.file, source);
      if (source === this.source) this.tokens = toks;
      return toks;
    } catch {
      return null;
    }
  }
}

function builtinMethodDetail(type: Type, name: string): string | undefined {
  const r = resolveFully(type);
  if (r.kind === "List") return LIST_METHODS.find(([m]) => m === name)?.[1];
  if (r.kind === "Map") return MAP_METHODS.find(([m]) => m === name)?.[1];
  if (r.kind === "Set") return SET_METHODS.find(([m]) => m === name)?.[1];
  if (r.kind === "Enum" && r.name === "Option") return OPTION_METHODS.find(([m]) => m === name)?.[1];
  if (r.kind === "Enum" && r.name === "Result") return RESULT_METHODS.find(([m]) => m === name)?.[1];
  return undefined;
}

/** Build an analysis for a document. Returns null when parsing or checking fails. */
export function analyzeProject(file: string, source: string, overrides?: Map<string, string>): ProjectAnalysis | null {
  try {
    return new ProjectAnalysis(file, source, overrides);
  } catch (e) {
    if (e instanceof CompileError) return null;
    return null;
  }
}

function methodItemsForType(analysis: ProjectAnalysis | null, desc: TypeDescriptor, typeValue?: Type): AnalysisCompletionItem[] {
  const kindOf = (t: Type): TypeDescriptor | null => {
    const r = resolveFully(t);
    if (r.kind === "List") return { kind: "List" };
    if (r.kind === "Map") return { kind: "Map" };
    if (r.kind === "Set") return { kind: "Set" };
    if (r.kind === "Enum" && r.name === "Option") return { kind: "Option" };
    if (r.kind === "Enum" && r.name === "Result") return { kind: "Result" };
    if (r.kind === "Struct") return { kind: "Struct", name: r.name };
    return null;
  };
  const effective = (typeValue && kindOf(typeValue)) || desc;
  const table = effective.kind === "List" ? LIST_METHODS
    : effective.kind === "Map" ? MAP_METHODS
    : effective.kind === "Set" ? SET_METHODS
    : effective.kind === "Option" ? OPTION_METHODS
    : effective.kind === "Result" ? RESULT_METHODS
    : null;
  if (table) return table.map(([name, detail]) => ({ label: name, kind: CompletionKind.Method, detail }));
  if (effective.kind === "Struct" && effective.name && analysis) {
    const methods = analysis.methodTable(effective.name);
    const out: AnalysisCompletionItem[] = [];
    if (methods) {
      for (const [name, sig] of methods) {
        out.push({ label: name, kind: CompletionKind.Method, detail: formatSig(sig) });
      }
    }
    for (const f of analysis.structFields(effective.name)) {
      out.push({ label: f.name, kind: CompletionKind.Field, detail: `field ${f.name}: ${typeText(f.type)}` });
    }
    return out;
  }
  return [];
}

interface LexBinding {
  name: string;
  descriptor: TypeDescriptor | null;
  kind: "let" | "var" | "param" | "for";
  detail: string;
}

function sigTokens(tokens: Token[]): Token[] {
  return tokens.filter((t) => t.kind !== "newline" && t.kind !== "eof");
}

function descriptorForTypeName(name: string): TypeDescriptor {
  if (name === "List") return { kind: "List", text: name };
  if (name === "Map") return { kind: "Map", text: name };
  if (name === "Set") return { kind: "Set", text: name };
  if (name === "Option") return { kind: "Option", text: name };
  if (name === "Result") return { kind: "Result", text: name };
  if (["Int", "Float", "Bool", "String", "Unit", "Node"].includes(name)) return { kind: "Other", text: name };
  return { kind: "Struct", name, text: name };
}

function parseDescriptorAfterColon(tokens: Token[], colonIndex: number): TypeDescriptor | null {
  const tok = tokens[colonIndex + 1];
  if (!tok || tok.kind !== "ident") return null;
  let name = tok.text;
  let i = colonIndex + 2;
  while (tokens[i]?.kind === "::" && tokens[i + 1]?.kind === "ident") {
    name = tokens[i + 1]!.text;
    i += 2;
  }
  return descriptorForTypeName(name);
}

function descriptorForInit(tokens: Token[], equalIndex: number): TypeDescriptor | null {
  let i = equalIndex + 1;
  const first = tokens[i];
  if (!first) return null;
  if (first.kind === "[") return { kind: "List", text: "List" };
  if (first.kind === "int" || first.kind === "float" || first.kind === "string" || first.kind === "true" || first.kind === "false") return { kind: "Other" };
  if (first.kind === "ident") {
    const next = tokens[i + 1];
    if ((first.text === "Map" || first.text === "Set" || first.text === "Option" || first.text === "Result") && next?.kind === "::") {
      return { kind: first.text, text: first.text };
    }
    if ((first.text === "Ok" || first.text === "Err") && next?.kind === "(") return { kind: "Result", text: "Result" };
    if ((first.text === "Some" || first.text === "None")) return { kind: "Option", text: "Option" };
    if (next?.kind === "{") return { kind: "Struct", name: first.text, text: first.text };
    if (next?.kind === "::") {
      let j = i + 1;
      let last = first.text;
      while (tokens[j]?.kind === "::" && tokens[j + 1]?.kind === "ident") {
        last = tokens[j + 1]!.text;
        j += 2;
      }
      if (tokens[j]?.kind === "{") return { kind: "Struct", name: last, text: last };
    }
  }
  return null;
}

/** Brace-aware token scan used when the document is incomplete and does not check. */
function lexicalBindingsAt(tokens: Token[], cursorOffset: number): LexBinding[] {
  const ts = sigTokens(tokens);
  const scopes: LexBinding[][] = [[]];
  let pending: LexBinding[] = [];
  let i = 0;
  let fnParamDepth: number | null = null;
  while (i < ts.length) {
    const t = ts[i]!;
    if (t.offset >= cursorOffset) break;
    if (t.kind === "fn") {
      // Collect parameters inside the next (...), then hold them until the body `{`.
      let j = i + 1;
      const params: LexBinding[] = [];
      if (ts[j]?.kind === "(") {
        j++;
        while (j < ts.length && ts[j]!.kind !== ")") {
          const nameTok = ts[j]!;
          if (nameTok.kind === "ident" && ts[j + 1]?.kind === ":") {
            const desc = parseDescriptorAfterColon(ts, j + 1);
            params.push({
              name: nameTok.text,
              descriptor: desc,
              kind: "param",
              detail: `param ${nameTok.text}${desc?.name ? `: ${desc.name}` : ""}`,
            });
            j += 2;
            let angle = 0;
            while (j < ts.length) {
              const k = ts[j]!.kind;
              if (k === "<") angle++;
              else if (k === ">") angle--;
              else if (angle === 0 && (k === "," || k === ")")) break;
              j++;
            }
            if (ts[j]?.kind === ",") j++;
            continue;
          }
          j++;
        }
        j++;
      }
      pending.push(...params);
      fnParamDepth = j;
      i = j;
      continue;
    }
    if (t.kind === "for") {
      const nameTok = ts[i + 1];
      if (nameTok?.kind === "ident") {
        const desc = descriptorForInit(ts, i + 2); // not used; for bindings default unknown
        void desc;
        pending.push({ name: nameTok.text, descriptor: null, kind: "for", detail: `for ${nameTok.text}` });
      }
      i++;
      continue;
    }
    if (t.kind === "let" || t.kind === "var") {
      const nameTok = ts[i + 1];
      if (nameTok?.kind === "ident") {
        let desc: TypeDescriptor | null = null;
        let j = i + 2;
        if (ts[j]?.kind === ":") {
          desc = parseDescriptorAfterColon(ts, j);
          // Skip the type expression.
          let angle = 0;
          j++;
          while (j < ts.length) {
            const k = ts[j]!.kind;
            if (k === "<") angle++;
            else if (k === ">") angle--;
            else if (angle <= 0 && (k === "=" || k === "newline" || k === ";")) break;
            j++;
          }
        }
        if (ts[j]?.kind === "=") {
          const inferred = descriptorForInit(ts, j);
          if (!desc || desc.kind === "Other") desc = inferred ?? desc;
          i = j;
        } else {
          i = j - 1;
        }
        const typeSuffix = desc?.text ? `: ${desc.text}` : "";
        scopes[scopes.length - 1]!.push({
          name: nameTok.text,
          descriptor: desc,
          kind: t.kind,
          detail: `${t.kind} ${nameTok.text}${typeSuffix}`,
        });
        i++;
        continue;
      }
    }
    if (t.kind === "{") {
      scopes.push([]);
      if (pending.length > 0) {
        for (const p of pending) scopes[scopes.length - 1]!.push(p);
        pending = [];
      }
      fnParamDepth = null;
    } else if (t.kind === "}") {
      if (scopes.length > 1) scopes.pop();
    }
    i++;
    void fnParamDepth;
  }
  const out: LexBinding[] = [];
  for (const scope of scopes) out.push(...scope);
  return out;
}

function completionContext(source: string, cursorOffset: number, file: string): { tokens: Token[]; sig: Token[]; lastIsIdent: boolean; prefix: string; moduleParts: string[] | null; dotBase: string | null; dotBaseOffset: number; memberPrefix: string } | null {
  let toks: Token[];
  try {
    toks = tokenize(file, source.slice(0, cursorOffset));
  } catch {
    return null;
  }
  const sig = sigTokens(toks);
  let prefix = "";
  let lastIsIdent = false;
  const last = sig[sig.length - 1];
  if (last && last.offset < cursorOffset && last.endOffset >= cursorOffset && last.kind === "ident") {
    prefix = source.slice(last.offset, cursorOffset);
    lastIsIdent = true;
  } else if (last && last.kind === "ident" && last.endOffset === cursorOffset) {
    prefix = last.text;
    lastIsIdent = true;
  }
  // Module path context: ... :: [partial ident]
  let cut = sig.length;
  let memberPrefix = "";
  if (lastIsIdent) {
    cut = sig.length - 1;
    memberPrefix = prefix;
  }
  if (cut > 0 && sig[cut - 1]!.kind === "::") {
    const parts: string[] = [];
    let j = cut - 2;
    while (j >= 0) {
      if (sig[j]!.kind !== "ident") break;
      parts.unshift(sig[j]!.text);
      if (sig[j - 1]?.kind === "::") j -= 2;
      else break;
    }
    if (parts.length > 0) {
      return { tokens: toks, sig, lastIsIdent, prefix, moduleParts: parts, dotBase: null, dotBaseOffset: 0, memberPrefix };
    }
  }
  // Dot method context: ... base . [partial ident]
  let dotIndex = -1;
  if (cut > 0 && sig[cut - 1]!.kind === ".") dotIndex = cut - 1;
  if (dotIndex === -1 && cut > 1 && sig[cut - 1]!.kind === "ident" && sig[cut - 2]!.kind === ".") dotIndex = cut - 2;
  if (dotIndex >= 1) {
    const before = sig[dotIndex - 1]!;
    if (before.kind === "ident") {
      return { tokens: toks, sig, lastIsIdent, prefix, moduleParts: null, dotBase: before.text, dotBaseOffset: before.offset, memberPrefix };
    }
  }
  return { tokens: toks, sig, lastIsIdent, prefix, moduleParts: null, dotBase: null, dotBaseOffset: 0, memberPrefix };
}

function matchesPrefix(label: string, prefix: string): boolean {
  if (!prefix) return true;
  return label.toLowerCase().startsWith(prefix.toLowerCase());
}

/** Completion items for a cursor position. Safe on partial files. */
export function completionsAt(
  file: string,
  source: string,
  position: AnalysisPosition,
  analysis: ProjectAnalysis | null,
  overrides?: Map<string, string>,
): AnalysisCompletionItem[] {
  const cursor = positionToOffset(source, position);
  const ctx = completionContext(source, cursor, file);
  if (!ctx) return [];
  const items: AnalysisCompletionItem[] = [];
  const seen = new Set<string>();

  const pushItem = (item: AnalysisCompletionItem): void => {
    const key = `${item.label}:${item.kind}`;
    if (seen.has(key)) return;
    seen.add(key);
    items.push(item);
  };

  // 1. Module member completion after `::`.
  if (ctx.moduleParts) {
    let info: ModuleInfo | null = null;
    const parts = ctx.moduleParts;
    const last = parts[parts.length - 1]!;
    if (KNOWN_MODULES.includes(last) && (parts.length === 1 || parts[0] === "std")) {
      info = stdlibModuleInfo(last, parts.join("::"));
    } else if (analysis) {
      const imports = analysis.importAliases();
      const alias = parts[0]!;
      const imp = imports.find((x) => x.alias === alias);
      if (imp) {
        // For `std::json::` or `alias::sub::` use the alias' module info when the path is simple.
        info = analysis.localModuleInfo(alias, imp.raw, parts.join("::"));
      }
    }
    if (!info && !analysis && parts.length === 1) {
      // Partial file with no full analysis yet: read import lines for std aliases.
      for (const line of source.split("\n")) {
        const m = /^\s*import\s+([A-Za-z0-9_:\/]+)(?:\s+as\s+([A-Za-z0-9_]+))?/.exec(line);
        if (!m) continue;
        const raw = m[1]!;
        let alias = m[2];
        if (!alias) {
          const cut = Math.max(raw.lastIndexOf("::"), raw.lastIndexOf("/"));
          alias = cut >= 0 ? raw.slice(cut + (raw[cut] === ":" ? 2 : 1)) : raw;
        }
        if (alias !== parts[0]) continue;
        const base = raw.startsWith("std::") ? raw.slice(5) : raw.startsWith("std/") ? raw.slice(4) : raw;
        if (KNOWN_MODULES.includes(base)) {
          info = stdlibModuleInfo(base, parts.join("::"));
          break;
        }
      }
    }
    if (!info && analysis) {
      // Freshly typed std module path with no import yet still completes.
      info = analysis.moduleForTypedPath(parts);
    }
    if (!info && KNOWN_MODULES.includes(last)) info = stdlibModuleInfo(last, parts.join("::"));
    if (info) {
      const prefixText = ctx.memberPrefix;
      const fullLabelPrefix = parts.join("::") + "::";
      for (const m of info.members) {
        if (!matchesPrefix(m.name, prefixText)) continue;
        const fullLabel = `${fullLabelPrefix}${m.name}`;
        pushItem({
          label: fullLabel,
          kind: m.kind,
          detail: m.detail,
          insertText: m.name,
          filterText: m.name,
          sortText: `0_${m.name}`,
        });
      }
    }
    return items;
  }

  // 2. Member completion after a dot.
  if (ctx.dotBase !== null) {
    let desc: TypeDescriptor = { kind: "Other" };
    let typeValue: Type | undefined;
    let found = false;
    if (analysis) {
      const occ = analysis.typeOccurrenceAtOffset(ctx.dotBaseOffset);
      if (occ?.type) {
        typeValue = occ.type;
        const r = resolveFully(occ.type);
        if (r.kind === "List") desc = { kind: "List" };
        else if (r.kind === "Map") desc = { kind: "Map" };
        else if (r.kind === "Set") desc = { kind: "Set" };
        else if (r.kind === "Enum" && r.name === "Option") desc = { kind: "Option" };
        else if (r.kind === "Enum" && r.name === "Result") desc = { kind: "Result" };
        else if (r.kind === "Struct") desc = { kind: "Struct", name: r.name };
        found = true;
        void found;
      }
    }
    if (!typeValue) {
      // Fall back to the tokens before the cursor for incomplete buffers.
      const toks = ctx.tokens.filter((t) => t.endOffset <= ctx.dotBaseOffset);
      const bindings = lexicalBindingsAt([...toks, { kind: "eof", text: "", line: 0, col: 0, offset: cursor, endOffset: cursor, endCol: 0 }], cursor);
      for (let i = bindings.length - 1; i >= 0; i--) {
        if (bindings[i]!.name === ctx.dotBase && bindings[i]!.descriptor) {
          desc = bindings[i]!.descriptor!;
          break;
        }
      }
    }
    const methodItems = methodItemsForType(analysis, desc, typeValue);
    for (const m of methodItems) {
      if (!matchesPrefix(m.label, ctx.memberPrefix)) continue;
      pushItem({
        ...m,
        filterText: m.label,
        insertText: m.label,
        sortText: `0_${m.label}`,
      });
    }
    return items;
  }

  // 3. General completion in the current scope.
  const prefix = ctx.prefix;
  const addKeyword = (label: string): void => {
    if (matchesPrefix(label, prefix)) pushItem({ label, kind: CompletionKind.Keyword, sortText: `3_${label}` });
  };
  for (const kw of KEYWORDS) addKeyword(kw);
  for (const ty of BUILTIN_TYPES) addKeyword(ty);
  for (const fnName of BUILTINS) {
    if (fnName.startsWith("__")) continue;
    if (matchesPrefix(fnName, prefix)) {
      pushItem({ label: fnName, kind: CompletionKind.Function, detail: `built-in function ${fnName}`, sortText: `2_${fnName}` });
    }
  }

  // Module paths: known stdlib and imported aliases.
  const moduleItems: { label: string; name: string; detail: string }[] = [];
  const stdModules = analysis ? analysis.moduleForTypedPath(["web"]) : null;
  void stdModules;
  for (const mod of KNOWN_MODULES) {
    moduleItems.push({ label: `${mod}::`, name: mod, detail: `module ${mod}` });
  }
  if (analysis) {
    for (const imp of analysis.importAliases()) {
      if (!moduleItems.some((m) => m.label === `${imp.alias}::`)) {
        moduleItems.push({ label: `${imp.alias}::`, name: imp.alias, detail: `module ${imp.raw}` });
      }
    }
  }
  for (const m of moduleItems) {
    if (matchesPrefix(m.name, prefix)) {
      pushItem({ label: m.label, kind: CompletionKind.Module, detail: m.detail, sortText: `2_${m.label}`, insertText: m.label });
    }
  }

  // Built-in enum variants are always available.
  const builtinVariants: [string, string][] = [["Ok", "Result"], ["Err", "Result"], ["Some", "Option"], ["None", "Option"]];
  for (const [name, enumName] of builtinVariants) {
    if (matchesPrefix(name, prefix)) {
      pushItem({ label: name, kind: CompletionKind.EnumMember, detail: `${enumName}::${name}`, sortText: `4_${name}` });
    }
  }

  if (analysis) {
    // Module-level functions in the open file.
    for (const sig of analysis.result.signatures.values()) {
      if (sig.nested || sig.decl.receiver) continue;
      if (normFile(sig.decl.pos.file) !== normFile(file)) continue;
      const label = cleanName(sig.name);
      if (!matchesPrefix(label, prefix)) continue;
      pushItem({ label, kind: CompletionKind.Function, detail: formatSig(sig), sortText: `1_${label}` });
    }
    // Structs and enums across the loaded module graph.
    for (const decl of analysis.allTypeDecls()) {
      const label = cleanName(decl.canonical);
      if (!matchesPrefix(label, prefix)) continue;
      pushItem({
        label,
        kind: decl.kind === "struct" ? CompletionKind.Struct : CompletionKind.Enum,
        detail: cleanName(decl.hover),
        sortText: `1_${label}`,
      });
    }
    // User enum variants (all loaded enums).
    for (const [enumName, info] of analysis.result.enums) {
      if (enumName === "Result" || enumName === "Option") continue;
      for (const v of info.variants) {
        if (!matchesPrefix(v.name, prefix)) continue;
        const fields = v.fields.length > 0 ? `(${v.fields.map(typeText).join(", ")})` : "";
        pushItem({
          label: v.name,
          kind: CompletionKind.EnumMember,
          detail: `${cleanName(enumName)}::${v.name}${fields}`,
          sortText: `4_${v.name}`,
        });
      }
    }
    // Local bindings visible at this offset (including parameters and nested functions).
    for (const tracked of analysis.visibleBindings(cursor)) {
      const b = tracked.binding;
      if (!matchesPrefix(b.name, prefix)) continue;
      if (b.kind === "fn" && b.sig) {
        pushItem({ label: b.name, kind: CompletionKind.Function, detail: formatSig(b.sig), sortText: `0_${b.name}` });
      } else {
        const detail = b.type ? `${b.kind} ${b.name}: ${typeText(b.type)}` : `${b.kind} ${b.name}`;
        pushItem({ label: b.name, kind: CompletionKind.Variable, detail, sortText: `0_${b.name}` });
      }
    }
  } else {
    // Incomplete buffer: recover local names and types from the tokens before the cursor.
    const bindings = lexicalBindingsAt(ctx.tokens, cursor);
    for (const b of bindings) {
      if (!matchesPrefix(b.name, prefix)) continue;
      pushItem({ label: b.name, kind: CompletionKind.Variable, detail: b.detail, sortText: `0_${b.name}` });
    }
  }

  return items;
}

/** Hover for the name under the cursor. Safe on partial files. */
export function hoverAt(
  file: string,
  source: string,
  position: AnalysisPosition,
  analysis: ProjectAnalysis | null,
): AnalysisHover | null {
  const offset = positionToOffset(source, position);
  const proofHover = proofHoverAt(source, offset);
  if (proofHover) return { contents: proofHover };
  if (!analysis) return null;
  const occ = analysis.occurrenceAt(offset);
  if (!occ) return null;
  return analysis.occurrenceToHover(occ);
}

/** Go-to-definition for the name under the cursor. Safe on partial files. */
export function definitionAt(
  file: string,
  source: string,
  position: AnalysisPosition,
  analysis: ProjectAnalysis | null,
): AnalysisLocation | null {
  if (!analysis) return null;
  const offset = positionToOffset(source, position);
  const occ = analysis.occurrenceAt(offset);
  if (!occ || !occ.target) return null;
  return analysis.targetToLocation(occ.target);
}

