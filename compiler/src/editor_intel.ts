// Editor intelligence beyond hover/definition: rename, references, signature
// help and document symbols. Built on the compiler's parsed and checked module
// graph (v0.62). Functions are pure and return null/empty on bad input.

import { existsSync, readdirSync, readFileSync } from "node:fs";
import { basename, dirname, resolve } from "node:path";
import { pathToFileURL } from "node:url";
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
  Stmt,
  StructDecl,
  TypeExpr,
} from "./ast.ts";
import { BUILTINS, type FnSig } from "./checker.ts";
import { analyzeProject, type AnalysisLocation, type AnalysisPosition, type AnalysisRange, type ProjectAnalysis } from "./analysis.ts";
import { tokenize, type Token } from "./lexer.ts";
import { parseProgram } from "./parser.ts";
import { resolveFully, typeToString, type Type } from "./types.ts";
import { WEB_FUNCTIONS, webOpFromCanonical } from "./web.ts";
import { IO_FUNCTIONS, ioOpFromCanonical } from "./io.ts";
import { MATH_FUNCTIONS, mathOpFromCanonical } from "./math.ts";
import { NET_FUNCTIONS, netOpFromCanonical } from "./net.ts";
import { CRYPTO_FUNCTIONS, cryptoOpFromCanonical } from "./crypto.ts";

const IDENT_RE = /^[A-Za-z_][A-Za-z0-9_]*$/;
const KEYWORDS = new Set([
  "fn", "let", "var", "if", "else", "while", "for", "in", "return", "break", "continue",
  "true", "false", "struct", "enum", "import", "as", "match", "pub",
]);

function normFile(file: string): string {
  if (!file || file.startsWith("<")) return file;
  return resolve(file);
}

function isBuiltinFile(file: string): boolean {
  return !file || file.startsWith("<");
}

function isStdFile(file: string): boolean {
  const f = normFile(file);
  return /\/stdlib\/[^/]+\.vel$/.test(f) || /^stdlib\/[^/]+\.vel$/.test(f);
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

function cleanName(name: string): string {
  return cleanPrefixes(name);
}

function fileUri(file: string): string {
  return pathToFileURL(normFile(file)).toString();
}

interface FileData {
  file: string;
  source: string;
  lineStarts: number[];
}

function lineStartsOf(source: string): number[] {
  const starts = [0];
  for (let i = 0; i < source.length; i++) if (source[i] === "\n") starts.push(i + 1);
  return starts;
}

function posAt(fd: FileData, offset: number): { line: number; character: number } {
  const off = Math.max(0, Math.min(offset, fd.source.length));
  let lo = 0;
  let hi = fd.lineStarts.length - 1;
  while (lo < hi) {
    const mid = Math.floor((lo + hi + 1) / 2);
    if (fd.lineStarts[mid]! <= off) lo = mid;
    else hi = mid - 1;
  }
  return { line: lo, character: off - fd.lineStarts[lo]! };
}

function charAtOffset(fd: FileData, offset: number): number {
  const p = posAt(fd, offset);
  return p.character;
}

function lineEndOffset(fd: FileData, line: number): number {
  if (line + 1 < fd.lineStarts.length) return fd.lineStarts[line + 1]! - 1;
  return fd.source.length;
}

function fullLineRange(fd: FileData, start: number, end: number): AnalysisRange {
  const s = Math.max(0, Math.min(start, fd.source.length));
  const e = Math.max(s, Math.min(end, fd.source.length));
  const sl = posAt(fd, s).line;
  const endOff = e > s ? e - 1 : s;
  const el = posAt(fd, endOff).line;
  return {
    start: { line: sl, character: 0 },
    end: { line: el, character: charAtOffset(fd, lineEndOffset(fd, el)) },
  };
}

function identLength(source: string, offset: number, fallback = 1): number {
  let n = 0;
  while (offset + n < source.length && /[A-Za-z0-9_]/.test(source[offset + n]!)) n++;
  return n > 0 ? n : fallback;
}

function identText(source: string, offset: number, fallback = ""): string {
  const n = identLength(source, offset, 0);
  return n > 0 ? source.slice(offset, offset + n) : fallback;
}

interface ChainSeg {
  text: string;
  offset: number;
}

function qualifiedChain(source: string, offset: number): ChainSeg[] {
  const segs: ChainSeg[] = [];
  let i = offset;
  const skipWs = (): void => {
    while (i < source.length && (source[i] === " " || source[i] === "\t")) i++;
  };
  const readIdent = (): boolean => {
    skipWs();
    if (i >= source.length || !/[A-Za-z_]/.test(source[i]!)) return false;
    const start = i;
    while (i < source.length && /[A-Za-z0-9_]/.test(source[i]!)) i++;
    segs.push({ text: source.slice(start, i), offset: start });
    return true;
  };
  if (!readIdent()) return [];
  for (;;) {
    const save = i;
    skipWs();
    if (source[i] === ":" && source[i + 1] === ":") {
      i += 2;
      if (readIdent()) continue;
    }
    i = save;
    break;
  }
  return segs;
}

function lastSegmentOffset(source: string, offset: number): number {
  const segs = qualifiedChain(source, offset);
  if (segs.length > 0) return segs[segs.length - 1]!.offset;
  return offset;
}

function previousSignificant(tokens: Token[], index: number): number {
  let i = index - 1;
  while (i >= 0 && (tokens[i]!.kind === "newline" || tokens[i]!.kind === "eof")) i--;
  return i;
}

function flatTokens(tokens: Token[]): Token[] {
  return tokens.filter((t) => t.kind !== "newline" && t.kind !== "eof");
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

interface SymbolInfo {
  key: string;
  name: string;
  kind: "fn" | "method" | "struct" | "enum" | "variant" | "field" | "local" | "param" | "nested";
  container: string;
}

interface Occurrence {
  file: string;
  start: number;
  end: number;
  key: string;
  isDecl: boolean;
  kind: SymbolInfo["kind"];
}

interface Binding {
  key: string;
  name: string;
  kind: SymbolInfo["kind"];
}

interface EditorIndex {
  files: Map<string, FileData>;
  symbols: Map<string, SymbolInfo>;
  occurrences: Occurrence[];
  containers: Map<string, Map<string, string>>;
  structKeys: Map<string, string>;
  enumKeys: Map<string, string>;
  fnKeysByCanonical: Map<string, string>;
  fnNameKeysByFile: Map<string, Map<string, string>>;
  structFieldKeys: Map<string, Map<string, string>>;
  enumVariantKeys: Map<string, Map<string, string>>;
  methodContainerByKey: Map<string, string>;
}

function declKey(file: string, offset: number): string {
  return `${normFile(file)}:${offset}`;
}

function addSymbol(index: EditorIndex, sym: SymbolInfo): void {
  if (!index.symbols.has(sym.key)) index.symbols.set(sym.key, sym);
  let names = index.containers.get(sym.container);
  if (!names) {
    names = new Map<string, string>();
    index.containers.set(sym.container, names);
  }
  if (!names.has(sym.name)) names.set(sym.name, sym.key);
}

function addOccurrence(index: EditorIndex, file: string, start: number, end: number, key: string, isDecl: boolean, kind: SymbolInfo["kind"]): void {
  const f = normFile(file);
  const sym = index.symbols.get(key);
  if (!sym) return;
  if (!index.files.has(f)) return;
  if (isStdFile(f) || isBuiltinFile(f)) return;
  index.occurrences.push({ file: f, start, end: Math.max(end, start + 1), key, isDecl, kind });
}

function ensureFile(index: EditorIndex, file: string, source?: string): FileData {
  const f = normFile(file);
  let fd = index.files.get(f);
  if (fd) return fd;
  let text = source;
  if (text === undefined) {
    try {
      text = existsSync(f) ? readFileSync(f, "utf8") : "";
    } catch {
      text = "";
    }
  }
  fd = { file: f, source: text, lineStarts: lineStartsOf(text) };
  index.files.set(f, fd);
  return fd;
}

function buildIndex(analysis: ProjectAnalysis, overrides?: Map<string, string>): EditorIndex {
  const index: EditorIndex = {
    files: new Map(),
    symbols: new Map(),
    occurrences: [],
    containers: new Map(),
    structKeys: new Map(),
    enumKeys: new Map(),
    fnKeysByCanonical: new Map(),
    fnNameKeysByFile: new Map(),
    structFieldKeys: new Map(),
    enumVariantKeys: new Map(),
    methodContainerByKey: new Map(),
  };
  if (overrides) for (const [p, text] of overrides) ensureFile(index, p, text);
  ensureFile(index, analysis.file, analysis.source);
  const result = analysis.result;
  for (const item of result.program.items) {
    if (!item.pos?.file || isBuiltinFile(item.pos.file)) continue;
    ensureFile(index, item.pos.file);
  }
  // Map each method declaration to its struct container.
  for (const [structName, table] of result.methods) {
    for (const [, sig] of table) {
      const d = sig.decl;
      if (!d?.name?.pos?.file || isBuiltinFile(d.name.pos.file)) continue;
      const key = declKey(d.name.pos.file, d.name.pos.offset ?? 0);
      index.methodContainerByKey.set(key, `methods:${normFile(d.name.pos.file)}:${cleanName(structName)}`);
    }
  }

  // First pass: top-level declarations, struct fields, enum variants.
  const rootFile = normFile(analysis.file);
  for (const item of result.program.items) {
    const file = normFile(item.pos.file);
    if (isBuiltinFile(file) || isStdFile(file)) continue;
    const fd = ensureFile(index, file);
    const nameOff = item.name.pos.offset ?? 0;
    const origName = identText(fd.source, nameOff, cleanName(item.name.name));
    if (item.kind === "struct") {
      const key = declKey(file, nameOff);
      const canonical = item.name.name;
      const sym: SymbolInfo = { key, name: origName, kind: "struct", container: `top:${file}` };
      addSymbol(index, sym);
      addOccurrence(index, file, nameOff, nameOff + identLength(fd.source, nameOff), key, true, "struct");
      index.structKeys.set(canonical, key);
      const fieldMap = new Map<string, string>();
      for (const f of item.fields) {
        const off = f.name.pos.offset ?? 0;
        const fkey = declKey(file, off);
        const fname = identText(fd.source, off, f.name.name);
        addSymbol(index, { key: fkey, name: fname, kind: "field", container: `fields:${file}:${canonical}` });
        addOccurrence(index, file, off, off + identLength(fd.source, off), fkey, true, "field");
        fieldMap.set(f.name.name, fkey);
      }
      index.structFieldKeys.set(canonical, fieldMap);
    } else if (item.kind === "enum") {
      const key = declKey(file, nameOff);
      const canonical = item.name.name;
      addSymbol(index, { key, name: origName, kind: "enum", container: `top:${file}` });
      addOccurrence(index, file, nameOff, nameOff + identLength(fd.source, nameOff), key, true, "enum");
      index.enumKeys.set(canonical, key);
      const vmap = new Map<string, string>();
      for (const v of item.variants) {
        const off = v.name.pos.offset ?? 0;
        const vkey = declKey(file, off);
        const vname = identText(fd.source, off, v.name.name);
        addSymbol(index, { key: vkey, name: vname, kind: "variant", container: `variants:${file}:${canonical}` });
        addOccurrence(index, file, off, off + identLength(fd.source, off), vkey, true, "variant");
        vmap.set(v.name.name, vkey);
      }
      index.enumVariantKeys.set(canonical, vmap);
    } else if (item.kind === "fn") {
      const key = declKey(file, nameOff);
      const kind: SymbolInfo["kind"] = item.receiver ? "method" : "fn";
      const container = index.methodContainerByKey.get(key) ?? `top:${file}`;
      addSymbol(index, { key, name: origName, kind, container });
      addOccurrence(index, file, nameOff, nameOff + identLength(fd.source, nameOff), key, true, kind);
      index.fnKeysByCanonical.set(item.name.name, key);
      let names = index.fnNameKeysByFile.get(file);
      if (!names) {
        names = new Map();
        index.fnNameKeysByFile.set(file, names);
      }
      if (!names.has(origName)) names.set(origName, key);
    }
  }

  // Second pass: walk types, expressions, locals and uses in every loaded file.
  let scopeCounter = 0;
  const scopeStack: { id: number; map: Map<string, Binding> }[] = [];
  const lookup = (name: string): Binding | undefined => {
    for (let i = scopeStack.length - 1; i >= 0; i--) {
      const b = scopeStack[i]!.map.get(name);
      if (b) return b;
    }
    return undefined;
  };
  const pushScope = (): { id: number; map: Map<string, Binding> } => {
    const s = { id: ++scopeCounter, map: new Map<string, Binding>() };
    scopeStack.push(s);
    return s;
  };
  const popScope = (): void => {
    scopeStack.pop();
  };
  const declareLocal = (
    file: string,
    offset: number,
    kind: SymbolInfo["kind"],
    fallback: string,
  ): Binding => {
    const fd = ensureFile(index, file);
    const name = identText(fd.source, offset, fallback);
    const key = declKey(file, offset);
    const scope = scopeStack[scopeStack.length - 1]!;
    addSymbol(index, { key, name, kind, container: `local:${normFile(file)}:${scope.id}` });
    addOccurrence(index, file, offset, offset + identLength(fd.source, offset), key, true, kind);
    const b = { key, name, kind };
    scope.map.set(name, b);
    return b;
  };
  const addUse = (file: string, start: number, key: string | undefined, kind: SymbolInfo["kind"]): void => {
    if (!key) return;
    const f = normFile(file);
    if (isStdFile(f) || isBuiltinFile(f)) return;
    const sym = index.symbols.get(key);
    if (!sym) return;
    const fd = ensureFile(index, f);
    const end = start + identLength(fd.source, start, Math.max(1, sym.name.length));
    addOccurrence(index, f, start, end, key, false, kind);
  };
  const typeKey = (name: string): { key: string; kind: "struct" | "enum" } | undefined => {
    const sk = index.structKeys.get(name);
    if (sk) return { key: sk, kind: "struct" };
    const ek = index.enumKeys.get(name);
    if (ek) return { key: ek, kind: "enum" };
    return undefined;
  };
  const fnKeyForSig = (sig: FnSig | undefined): string | undefined => {
    if (!sig || !sig.decl?.name?.pos?.file) return undefined;
    if (isBuiltinFile(sig.decl.name.pos.file) || isStdFile(sig.decl.name.pos.file)) return undefined;
    return declKey(sig.decl.name.pos.file, sig.decl.name.pos.offset ?? 0);
  };

  const walkType = (te: TypeExpr | null | undefined): void => {
    if (!te) return;
    if (te.name && te.name !== "fn" && te.name !== "tuple") {
      const tk = typeKey(te.name);
      if (tk) {
        const file = normFile(te.pos.file);
        if (!isBuiltinFile(file) && !isStdFile(file)) {
          const fd = ensureFile(index, file);
          const segs = qualifiedChain(fd.source, te.pos.offset ?? 0);
          const off = segs.length > 0 ? segs[segs.length - 1]!.offset : (te.pos.offset ?? 0);
          addUse(file, off, tk.key, tk.kind);
        }
      }
    }
    for (const a of te.args ?? []) walkType(a);
    if (te.fnReturn) walkType(te.fnReturn);
  };

  const patternVariant = (pattern: Pattern): void => {
    if (pattern.kind !== "variant") return;
    const file = normFile(pattern.variant.pos.file);
    if (isBuiltinFile(file) || isStdFile(file)) return;
    const fd = ensureFile(index, file);
    const enumName = pattern.enumName?.name;
    if (enumName) {
      const ek = index.enumKeys.get(enumName);
      if (ek && pattern.enumName!.pos.offset !== pattern.variant.pos.offset) {
        const segs = qualifiedChain(fd.source, pattern.enumName!.pos.offset ?? 0);
        if (segs.length > 1) addUse(file, segs[segs.length - 2]!.offset, ek, "enum");
        else addUse(file, pattern.enumName!.pos.offset ?? 0, ek, "enum");
      }
      const vk = index.enumVariantKeys.get(enumName)?.get(pattern.variant.name);
      if (vk) addUse(file, pattern.variant.pos.offset ?? 0, vk, "variant");
    }
    for (const f of pattern.fields) patternVariant(f);
  };

  const patternBindings = (pattern: Pattern): void => {
    if (pattern.kind === "binding") {
      declareLocal(normFile(pattern.name.pos.file), pattern.name.pos.offset ?? 0, "local", pattern.name.name);
      return;
    }
    if (pattern.kind === "variant") for (const f of pattern.fields) patternBindings(f);
  };

  const bindPattern = (file: string, pattern: BindPattern): void => {
    if (pattern.kind === "wildcard") return;
    if (pattern.kind === "name") {
      declareLocal(file, pattern.name.pos.offset ?? 0, "local", pattern.name.name);
      return;
    }
    for (const el of pattern.elems) bindPattern(file, el);
  };

  const walkBlockContents = (file: string, block: Block, predeclareNested: boolean): void => {
    if (predeclareNested) {
      for (const stmt of block.stmts) {
        if (stmt.kind !== "nested_fn") continue;
        const fn = stmt.decl;
        declareLocal(file, fn.name.pos.offset ?? 0, "nested", fn.name.name);
      }
    }
    for (const stmt of block.stmts) walkStmt(file, stmt);
  };

  const walkBlock = (file: string, block: Block): void => {
    pushScope();
    walkBlockContents(file, block, true);
    popScope();
  };

  const walkFnBody = (file: string, fn: FnDecl, declareNested: boolean): void => {
    if (fn.receiver) {
      walkType(fn.receiver.type);
    }
    for (const p of fn.params) walkType(p.type);
    if (fn.returnType) walkType(fn.returnType);
    pushScope();
    if (fn.receiver) {
      declareLocal(file, fn.receiver.name.pos.offset ?? 0, "param", fn.receiver.name.name);
    }
    for (const p of fn.params) {
      declareLocal(file, p.name.pos.offset ?? 0, "param", p.name.name);
    }
    walkBlockContents(file, fn.body, declareNested);
    popScope();
  };

  const walkFnExpr = (file: string, e: FnExpr): void => {
    for (const p of e.params) walkType(p.type);
    if (e.returnType) walkType(e.returnType);
    pushScope();
    for (const p of e.params) declareLocal(file, p.name.pos.offset ?? 0, "param", p.name.name);
    walkBlockContents(file, e.body, true);
    popScope();
  };

  const walkStmt = (file: string, s: Stmt): void => {
    switch (s.kind) {
      case "let":
      case "var":
        walkExpr(file, s.init);
        if (s.type) walkType(s.type);
        bindPattern(file, s.pattern);
        return;
      case "assign":
        walkExpr(file, s.target);
        walkExpr(file, s.value);
        return;
      case "if":
        walkExpr(file, s.cond);
        walkBlock(file, s.then);
        if (s.else) {
          if ("stmts" in s.else) walkBlock(file, s.else);
          else walkStmt(file, s.else);
        }
        return;
      case "while":
        walkExpr(file, s.cond);
        walkBlock(file, s.body);
        return;
      case "for":
        walkExpr(file, s.iterable);
        pushScope();
        bindPattern(file, s.pattern);
        walkBlockContents(file, s.body, true);
        popScope();
        return;
      case "nested_fn":
        walkFnBody(file, s.decl, true);
        return;
      case "return":
        if (s.value) walkExpr(file, s.value);
        return;
      case "expr_stmt":
        walkExpr(file, s.expr);
        return;
      case "break":
      case "continue":
        return;
    }
  };

  const walkExpr = (file: string, e: Expr): void => {
    ensureFile(index, file);
    switch (e.kind) {
      case "int":
      case "float":
      case "bool":
      case "string":
        return;
      case "ident": {
        const binding = lookup(e.name);
        if (binding) {
          addUse(file, e.pos.offset ?? 0, binding.key, binding.kind);
          return;
        }
        const sig = result.fnRefs.get(e) ?? result.genericRefs.get(e)?.sig ?? result.methodRefs.get(e);
        const sigKey = fnKeyForSig(sig);
        if (sigKey) {
          addUse(file, e.pos.offset ?? 0, sigKey, sig?.decl.receiver ? "method" : "fn");
          return;
        }
        const canonicalKey = index.fnKeysByCanonical.get(e.name);
        if (canonicalKey) {
          addUse(file, e.pos.offset ?? 0, canonicalKey, index.symbols.get(canonicalKey)?.kind ?? "fn");
          return;
        }
        const sameFile = index.fnNameKeysByFile.get(file)?.get(e.name);
        if (sameFile) addUse(file, e.pos.offset ?? 0, sameFile, index.symbols.get(sameFile)?.kind ?? "fn");
        for (const ta of e.typeArgs ?? []) walkType(ta);
        return;
      }
      case "call": {
        if (e.calleeExpr) {
          walkExpr(file, e.calleeExpr);
        } else {
          const sig = result.callTargets.get(e);
          const key = fnKeyForSig(sig);
          if (key) {
            const cf = normFile(e.calleePos.file);
            const fd = ensureFile(index, cf);
            const segs = qualifiedChain(fd.source, e.calleePos.offset ?? 0);
            const off = segs.length > 0 ? segs[segs.length - 1]!.offset : (e.calleePos.offset ?? 0);
            addUse(cf, off, key, sig?.decl.receiver ? "method" : "fn");
          }
        }
        for (const ta of e.typeArgs ?? []) walkType(ta);
        for (const a of e.args) walkExpr(file, a);
        return;
      }
      case "method_call": {
        walkExpr(file, e.base);
        const sig = result.methodCalls.get(e);
        const key = fnKeyForSig(sig);
        if (key) addUse(normFile(e.method.pos.file), e.method.pos.offset ?? 0, key, "method");
        for (const a of e.args) walkExpr(file, a);
        return;
      }
      case "field": {
        walkExpr(file, e.base);
        const baseType = result.exprTypes.get(e.base);
        if (baseType) {
          const r = resolveFully(baseType);
          if (r.kind === "Struct") {
            const key = index.structFieldKeys.get(r.name)?.get(e.field.name);
            if (key) addUse(normFile(e.field.pos.file), e.field.pos.offset ?? 0, key, "field");
          }
        }
        return;
      }
      case "struct_lit": {
        const canonical = e.structName;
        const key = index.structKeys.get(canonical);
        if (key) {
          const sf = normFile(e.namePos.file);
          const fd = ensureFile(index, sf);
          const segs = qualifiedChain(fd.source, e.namePos.offset ?? 0);
          const off = segs.length > 0 ? segs[segs.length - 1]!.offset : (e.namePos.offset ?? 0);
          addUse(sf, off, key, "struct");
        }
        const fields = index.structFieldKeys.get(canonical);
        for (const f of e.fields) {
          walkExpr(file, f.value);
          const fk = fields?.get(f.name.name);
          if (fk) addUse(normFile(f.name.pos.file), f.name.pos.offset ?? 0, fk, "field");
        }
        return;
      }
      case "variant": {
        const canonical = e.enumName;
        const ek = index.enumKeys.get(canonical);
        const vf = normFile(e.variant.pos.file);
        const fd = ensureFile(index, vf);
        if (ek && e.enumPos.offset !== e.variant.pos.offset) {
          const segs = qualifiedChain(fd.source, e.enumPos.offset ?? 0);
          if (segs.length > 1) addUse(vf, segs[segs.length - 2]!.offset, ek, "enum");
          else addUse(vf, e.enumPos.offset ?? 0, ek, "enum");
        }
        const vk = index.enumVariantKeys.get(canonical)?.get(e.variant.name);
        if (vk) addUse(vf, e.variant.pos.offset ?? 0, vk, "variant");
        for (const a of e.args) walkExpr(file, a);
        return;
      }
      case "match": {
        walkExpr(file, e.scrutinee);
        for (const arm of e.arms) {
          patternVariant(arm.pattern);
          pushScope();
          patternBindings(arm.pattern);
          if (arm.guard) walkExpr(file, arm.guard);
          walkExpr(file, arm.body);
          popScope();
        }
        return;
      }
      case "list":
        for (const el of e.elems) walkExpr(file, el);
        return;
      case "tuple":
        for (const el of e.elems) walkExpr(file, el);
        return;
      case "index":
        walkExpr(file, e.base);
        walkExpr(file, e.index);
        return;
      case "binary":
        walkExpr(file, e.left);
        walkExpr(file, e.right);
        return;
      case "unary":
        walkExpr(file, e.operand);
        return;
      case "if_expr":
        walkExpr(file, e.cond);
        walkExpr(file, e.thenExpr);
        walkExpr(file, e.elseExpr);
        return;
      case "interp":
        for (const p of e.parts) if (typeof p !== "string") walkExpr(file, p);
        return;
      case "try":
        walkExpr(file, e.expr);
        return;
      case "fn_expr":
        walkFnExpr(file, e);
        return;
    }
  };

  for (const item of result.program.items) {
    const file = normFile(item.pos.file);
    if (isBuiltinFile(file) || isStdFile(file)) continue;
    if (item.kind === "struct") {
      for (const f of item.fields) walkType(f.type);
    } else if (item.kind === "enum") {
      for (const v of item.variants) for (const t of v.fields) walkType(t);
    } else if (item.kind === "fn") {
      walkFnBody(file, item, true);
    }
  }
  return index;
}

function mergeIndexInto(main: EditorIndex, extra: EditorIndex): void {
  // Keep occurrences for symbols already known to the primary module graph,
  // and append any new declarations/uses from importing sibling files.
  for (const [key, sym] of extra.symbols) {
    if (!main.symbols.has(key) && !isStdFile(sym.container)) {
      // Only local symbols in sibling files can collide or rename themselves.
      main.symbols.set(key, sym);
    }
  }
  for (const [container, names] of extra.containers) {
    let existing = main.containers.get(container);
    if (!existing) {
      existing = new Map();
      main.containers.set(container, existing);
    }
    for (const [name, key] of names) if (!existing.has(name)) existing.set(name, key);
  }
  for (const [f, fd] of extra.files) if (!main.files.has(f)) main.files.set(f, fd);
  const seen = new Set(main.occurrences.map((o) => `${o.file}:${o.start}:${o.end}:${o.key}`));
  for (const occ of extra.occurrences) {
    const id = `${occ.file}:${occ.start}:${occ.end}:${occ.key}`;
    if (seen.has(id)) continue;
    seen.add(id);
    main.occurrences.push(occ);
  }
}

function buildWorkspaceIndex(analysis: ProjectAnalysis, overrides?: Map<string, string>): EditorIndex {
  const main = buildIndex(analysis, overrides);
  const rootFile = normFile(analysis.file);
  const moduleName = basename(rootFile).replace(/\.vel$/, "");
  if (!moduleName) return main;
  const candidates = new Map<string, string>();
  const dir = dirname(rootFile);
  try {
    for (const name of readdirSync(dir)) {
      if (!name.endsWith(".vel")) continue;
      const full = resolve(dir, name);
      if (normalizeForCompare(full) === normalizeForCompare(rootFile)) continue;
      try {
        candidates.set(full, readFileSync(full, "utf8"));
      } catch {
        // Skip unreadable siblings.
      }
    }
  } catch {
    // Not a real directory (for example an unsaved virtual buffer).
  }
  if (overrides) {
    for (const [p, text] of overrides) {
      const full = normFile(p);
      if (full === rootFile || isBuiltinFile(full) || isStdFile(full)) continue;
      candidates.set(full, text);
    }
  }
  const importRe = new RegExp(`^\\s*import\\s+${moduleName.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`, "m");
  for (const [file, text] of candidates) {
    if (!importRe.test(text)) continue;
    try {
      const extraAnalysis = analyzeProject(file, text, overrides);
      if (!extraAnalysis) continue;
      mergeIndexInto(main, buildIndex(extraAnalysis, overrides));
    } catch {
      // Ignore broken importer files.
    }
  }
  return main;
}

function normalizeForCompare(file: string): string {
  return normFile(file);
}

interface LocatedOccurrence {
  occ: Occurrence;
  symbol: SymbolInfo;
  fd: FileData;
}

function occurrenceAt(analysis: ProjectAnalysis, index: EditorIndex, position: AnalysisPosition): LocatedOccurrence | null {
  const file = normFile(analysis.file);
  const fd = index.files.get(file);
  if (!fd) return null;
  const offset = positionToOffset(fd.source, position);
  let best: Occurrence | null = null;
  for (const occ of index.occurrences) {
    if (occ.file !== file) continue;
    if (offset < occ.start || offset > occ.end) continue;
    if (!best) {
      best = occ;
      continue;
    }
    const w = occ.end - occ.start;
    const bw = best.end - best.start;
    if (w < bw || (w === bw && occ.isDecl && !best.isDecl)) best = occ;
  }
  if (!best) return null;
  const symbol = index.symbols.get(best.key);
  if (!symbol) return null;
  return { occ: best, symbol, fd };
}

export interface PrepareRenameResult {
  range: AnalysisRange;
  placeholder: string;
}

/** Prepare rename at a position. Returns null for non-renameable text. */
export function prepareRenameAt(
  analysis: ProjectAnalysis,
  position: AnalysisPosition,
  overrides?: Map<string, string>,
): PrepareRenameResult | null {
  try {
    const index = buildWorkspaceIndex(analysis, overrides);
    const found = occurrenceAt(analysis, index, position);
    if (!found) return null;
    const { occ, fd } = found;
    return {
      range: {
        start: posAt(fd, occ.start),
        end: posAt(fd, occ.end),
      },
      placeholder: identText(fd.source, occ.start, found.symbol.name),
    };
  } catch {
    return null;
  }
}

export interface RenameOutcome {
  ok: boolean;
  edit?: { changes: Record<string, { range: AnalysisRange; newText: string }[]> } | null;
  message?: string;
}

/** Rename a symbol across the module graph. Returns a WorkspaceEdit or a clean error. */
export function renameAt(
  analysis: ProjectAnalysis,
  position: AnalysisPosition,
  newName: string,
  overrides?: Map<string, string>,
): RenameOutcome {
  if (!IDENT_RE.test(newName) || KEYWORDS.has(newName)) {
    return { ok: false, message: `invalid identifier \`${newName}\`: use a letter or underscore followed by letters, digits or underscores, and not a keyword` };
  }
  try {
    const index = buildWorkspaceIndex(analysis, overrides);
    const found = occurrenceAt(analysis, index, position);
    if (!found) return { ok: true, edit: null };
    const target = found.symbol;
    const existing = index.containers.get(target.container)?.get(newName);
    if (existing && existing !== target.key) {
      return {
        ok: false,
        message: `cannot rename \`${target.name}\` to \`${newName}\`: a declaration named \`${newName}\` already exists in the same scope`,
      };
    }
    const editsByFile = new Map<string, { start: number; end: number }[]>();
    const seen = new Set<string>();
    for (const occ of index.occurrences) {
      if (occ.key !== target.key) continue;
      const id = `${occ.file}:${occ.start}:${occ.end}`;
      if (seen.has(id)) continue;
      seen.add(id);
      let list = editsByFile.get(occ.file);
      if (!list) {
        list = [];
        editsByFile.set(occ.file, list);
      }
      list.push({ start: occ.start, end: occ.end });
    }
    const changes: Record<string, { range: AnalysisRange; newText: string }[]> = {};
    for (const [file, list] of editsByFile) {
      const fd = index.files.get(file);
      if (!fd) continue;
      list.sort((a, b) => a.start - b.start);
      changes[fileUri(file)] = list.map((ed) => ({
        range: { start: posAt(fd, ed.start), end: posAt(fd, ed.end) },
        newText: newName,
      }));
    }
    return { ok: true, edit: { changes } };
  } catch (e) {
    return { ok: false, message: `rename failed: ${e instanceof Error ? e.message : String(e)}` };
  }
}

/** References for the symbol under a position, optionally including declarations. */
export function referencesAt(
  analysis: ProjectAnalysis,
  position: AnalysisPosition,
  includeDeclaration: boolean,
  overrides?: Map<string, string>,
): AnalysisLocation[] {
  try {
    const index = buildWorkspaceIndex(analysis, overrides);
    const found = occurrenceAt(analysis, index, position);
    if (!found) return [];
    const key = found.symbol.key;
    const out: AnalysisLocation[] = [];
    const seen = new Set<string>();
    for (const occ of index.occurrences) {
      if (occ.key !== key) continue;
      if (occ.isDecl && !includeDeclaration) continue;
      const id = `${occ.file}:${occ.start}:${occ.end}`;
      if (seen.has(id)) continue;
      seen.add(id);
      const fd = index.files.get(occ.file);
      if (!fd) continue;
      out.push({
        file: occ.file,
        range: { start: posAt(fd, occ.start), end: posAt(fd, occ.end) },
      });
    }
    out.sort((a, b) => (a.file < b.file ? -1 : a.file > b.file ? 1 : a.range.start.line - b.range.start.line || a.range.start.character - b.range.start.character));
    return out;
  } catch {
    return [];
  }
}

interface SignatureInfo {
  label: string;
  parameters: { label: string }[];
}

function formatFnSignature(sig: FnSig): SignatureInfo {
  const ret = typeText(sig.returnType);
  const recv = sig.decl.receiver;
  if (recv) {
    const receiver = `${recv.name.name}: ${sig.params[0] ? typeText(sig.params[0]) : "?"}`;
    const explicitNames = sig.paramNames.slice(1);
    const explicitTypes = sig.params.slice(1);
    const params = explicitNames.map((n, i) => `${n}: ${explicitTypes[i] ? typeText(explicitTypes[i]!) : "?"}`);
    const raw = cleanName(sig.name);
    const methodName = raw.includes("$") ? raw.slice(raw.lastIndexOf("$") + 1) : raw;
    return {
      label: `fn (${receiver}) ${methodName}(${params.join(", ")}) -> ${ret}`,
      parameters: params.map((p) => ({ label: p })),
    };
  }
  const raw = cleanName(sig.name);
  const name = sig.nested ? raw.slice(raw.lastIndexOf("$") + 1) : raw;
  const tps = sig.typeParams.length > 0 ? `<${sig.typeParams.join(", ")}>` : "";
  const params = sig.paramNames.map((pname, i) => `${pname}: ${sig.params[i] ? typeText(sig.params[i]!) : "?"}`);
  return {
    label: `fn ${name}${tps}(${params.join(", ")}) -> ${ret}`,
    parameters: params.map((p) => ({ label: p })),
  };
}

interface BuiltinSpec {
  params: string[];
  ret: string;
}

const ANY = "Any";
const BUILTIN_SIGNATURES: Record<string, BuiltinSpec> = {
  print: { params: [ANY], ret: "Unit" },
  len: { params: [ANY], ret: "Int" },
  str: { params: [ANY], ret: "String" },
  to_string: { params: [ANY], ret: "String" },
  int: { params: [ANY], ret: "Int" },
  float: { params: [ANY], ret: "Float" },
  assert: { params: ["condition: Bool", "message: String"], ret: "Unit" },
  push: { params: ["list: List<T>", "value: T"], ret: "Unit" },
  map: { params: ["list: List<T>", "f: fn(T) -> U"], ret: "List<U>" },
  filter: { params: ["list: List<T>", "f: fn(T) -> Bool"], ret: "List<T>" },
  fold: { params: ["list: List<T>", "initial: U", "f: fn(U, T) -> U"], ret: "U" },
  split: { params: ["text: String", "separator: String"], ret: "List<String>" },
  join: { params: ["parts: List<String>", "separator: String"], ret: "String" },
  trim: { params: ["text: String"], ret: "String" },
  replace: { params: ["text: String", "from: String", "to: String"], ret: "String" },
  contains: { params: ["text: String", "part: String"], ret: "Bool" },
  index_of: { params: ["text: String", "part: String"], ret: "Int" },
  starts_with: { params: ["text: String", "prefix: String"], ret: "Bool" },
  ends_with: { params: ["text: String", "suffix: String"], ret: "Bool" },
  upper: { params: ["text: String"], ret: "String" },
  lower: { params: ["text: String"], ret: "String" },
  parse_int: { params: ["text: String"], ret: "Result<Int, String>" },
  parse_float: { params: ["text: String"], ret: "Result<Float, String>" },
  parse_int_or: { params: ["text: String", "fallback: Int"], ret: "Int" },
  parse_float_or: { params: ["text: String", "fallback: Float"], ret: "Float" },
  panic: { params: ["message: String"], ret: "Unit" },
  char_at: { params: ["text: String", "index: Int"], ret: "String" },
  byte_at: { params: ["text: String", "index: Int"], ret: "Int" },
  slice: { params: ["text: String", "start: Int", "end: Int"], ret: "String" },
  from_int: { params: ["value: Int"], ret: "String" },
  from_float: { params: ["value: Float"], ret: "String" },
  from_codepoint: { params: ["code: Int"], ret: "String" },
  pop: { params: ["list: List<T>"], ret: "Option<T>" },
  insert: { params: ["list: List<T>", "index: Int", "value: T"], ret: "Unit" },
  remove_at: { params: ["list: List<T>", "index: Int"], ret: "Option<T>" },
  find: { params: ["list: List<T>", "value: T"], ret: "Option<Int>" },
  sort: { params: ["list: List<T>"], ret: "List<T>" },
  sort_by: { params: ["list: List<T>", "f: fn(T, T) -> Int"], ret: "List<T>" },
  reverse: { params: ["list: List<T>"], ret: "List<T>" },
  abs: { params: ["value: Numeric"], ret: "Numeric" },
  floor: { params: ["value: Float"], ret: "Float" },
  ceil: { params: ["value: Float"], ret: "Float" },
  round: { params: ["value: Float"], ret: "Float" },
  min: { params: ["a: Numeric", "b: Numeric"], ret: "Numeric" },
  max: { params: ["a: Numeric", "b: Numeric"], ret: "Numeric" },
  pow: { params: ["base: Float", "exponent: Float"], ret: "Float" },
  sqrt: { params: ["value: Float"], ret: "Float" },
  random: { params: ["seed: Int"], ret: "Float" },
  hash: { params: [ANY], ret: "Int" },
  __time__now_ms: { params: [], ret: "Int" },
  __time__now_secs: { params: [], ret: "Int" },
  __time__sleep_ms: { params: ["ms: Int"], ret: "Unit" },
};

function signatureFromBuiltin(name: string): SignatureInfo | null {
  const spec = BUILTIN_SIGNATURES[name];
  if (!spec) return null;
  const display = name.startsWith("__time__") ? `time::${name.slice("__time__".length)}` : name;
  const labels = spec.params.map((p) => (p.trim().includes(":") ? p.trim() : `value: ${p.trim()}`));
  return {
    label: `fn ${display}(${labels.join(", ")}) -> ${spec.ret}`,
    parameters: labels.map((p) => ({ label: p })),
  };
}

function signatureFromModuleSpec(display: string, params: string[], ret: string, prefixArg: boolean): SignatureInfo {
  const labels = params.map((t, i) => (prefixArg ? `arg${i + 1}: ${t}` : t));
  return {
    label: `fn ${display}(${labels.join(", ")}) -> ${ret}`,
    parameters: labels.map((p) => ({ label: p })),
  };
}

function signatureForCall(analysis: ProjectAnalysis, e: Extract<Expr, { kind: "call" }>, file: string, source: string): SignatureInfo | null {
  const result = analysis.result;
  const sig = result.callTargets.get(e);
  if (sig) return formatFnSignature(sig);
  if (e.calleeExpr) {
    const ty = result.exprTypes.get(e) ?? result.valueCalls.get(e);
    if (ty) {
      const r = resolveFully(ty);
      if (r.kind === "Fn") {
        const labels = r.params.map((t, i) => `arg${i + 1}: ${typeText(t)}`);
        return {
          label: `fn(${labels.join(", ")}) -> ${typeText(r.ret)}`,
          parameters: labels.map((p) => ({ label: p })),
        };
      }
    }
    return null;
  }
  const callee = e.callee;
  const webOp = webOpFromCanonical(callee);
  if (webOp) {
    const spec = WEB_FUNCTIONS[webOp]!;
    return signatureFromModuleSpec(`web::${webOp}`, spec.params, spec.ret, true);
  }
  const ioOp = ioOpFromCanonical(callee);
  if (ioOp) {
    const spec = IO_FUNCTIONS[ioOp]!;
    return signatureFromModuleSpec(`io::${ioOp}`, spec.params, spec.ret, true);
  }
  const mathOp = mathOpFromCanonical(callee);
  if (mathOp) {
    const spec = MATH_FUNCTIONS[mathOp];
    if (spec) {
      const params = spec.params.map((t) => (t === "Numeric" ? "Int or Float" : t));
      const ret = spec.ret === "Numeric" ? "Int or Float" : spec.ret;
      return signatureFromModuleSpec(`math::${mathOp}`, params, ret, true);
    }
  }
  const netOp = netOpFromCanonical(callee);
  if (netOp) {
    const spec = NET_FUNCTIONS[netOp]!;
    return signatureFromModuleSpec(`net::${netOp}`, spec.params, spec.ret, true);
  }
  const cryptoOp = cryptoOpFromCanonical(callee);
  if (cryptoOp) {
    const spec = CRYPTO_FUNCTIONS[cryptoOp]!;
    return signatureFromModuleSpec(`crypto::${cryptoOp}`, spec.params, spec.ret, true);
  }
  // Direct built-in call: use the source spelling, not an internal prefix.
  const fd = { file, source, lineStarts: lineStartsOf(source) };
  const segs = qualifiedChain(fd.source, e.calleePos.offset ?? 0);
  const written = segs.length > 0 ? segs[segs.length - 1]!.text : callee;
  if (BUILTINS.has(callee)) return signatureFromBuiltin(callee);
  if (BUILTINS.has(written)) return signatureFromBuiltin(written);
  return null;
}

function signatureForMethod(analysis: ProjectAnalysis, e: Extract<Expr, { kind: "method_call" }>): SignatureInfo | null {
  const sig = analysis.result.methodCalls.get(e);
  if (sig) return formatFnSignature(sig);
  // Built-in collection methods have fixed labels in the checker/editor tables.
  const baseType = analysis.result.exprTypes.get(e.base);
  if (!baseType) return null;
  const r = resolveFully(baseType);
  const method = e.method.name;
  const table: Record<string, [string, string][]> = {
    List: [
      ["map", "fn map(f: fn(T) -> U) -> List<U>"],
      ["filter", "fn filter(f: fn(T) -> Bool) -> List<T>"],
      ["fold", "fn fold(initial: U, f: fn(U, T) -> U) -> U"],
    ],
    Map: [
      ["insert", "fn insert(key: K, value: V) -> Unit"],
      ["get", "fn get(key: K) -> Option<V>"],
      ["contains_key", "fn contains_key(key: K) -> Bool"],
      ["remove", "fn remove(key: K) -> Option<V>"],
      ["len", "fn len() -> Int"],
      ["keys", "fn keys() -> List<K>"],
      ["values", "fn values() -> List<V>"],
    ],
    Set: [
      ["insert", "fn insert(value: T) -> Unit"],
      ["contains", "fn contains(value: T) -> Bool"],
      ["remove", "fn remove(value: T) -> Bool"],
      ["len", "fn len() -> Int"],
    ],
    Option: [
      ["unwrap_or", "fn unwrap_or(default: T) -> T"],
      ["is_some", "fn is_some() -> Bool"],
      ["is_none", "fn is_none() -> Bool"],
      ["map", "fn map(f: fn(T) -> U) -> Option<U>"],
    ],
    Result: [
      ["unwrap_or", "fn unwrap_or(default: T) -> T"],
      ["is_ok", "fn is_ok() -> Bool"],
      ["is_err", "fn is_err() -> Bool"],
      ["map_err", "fn map_err(f: fn(E) -> U) -> Result<T, U>"],
      ["and_then", "fn and_then(f: fn(T) -> Result<U, E>) -> Result<U, E>"],
    ],
  };
  let key: keyof typeof table | null = null;
  if (r.kind === "List") key = "List";
  else if (r.kind === "Map") key = "Map";
  else if (r.kind === "Set") key = "Set";
  else if (r.kind === "Enum" && r.name === "Option") key = "Option";
  else if (r.kind === "Enum" && r.name === "Result") key = "Result";
  if (!key) return null;
  const entry = table[key]!.find(([m]) => m === method);
  if (!entry) return null;
  const detail = entry[1];
  const m = /^fn \w+\((.*)\) -> (.*)$/.exec(detail);
  if (!m) return null;
  const params = m[1]!.trim() === "" ? [] : m[1]!.split(/,\s(?=\w+:)/);
  return {
    label: `fn (receiver: ${key}) ${detail.slice(3)}`,
    parameters: params.map((p) => ({ label: p.trim() })),
  };
}

function visitExpr(e: Expr, fn: (e: Expr) => void): void {
  fn(e);
  switch (e.kind) {
    case "call":
      if (e.calleeExpr) visitExpr(e.calleeExpr, fn);
      for (const a of e.args) visitExpr(a, fn);
      return;
    case "method_call":
      visitExpr(e.base, fn);
      for (const a of e.args) visitExpr(a, fn);
      return;
    case "field":
      visitExpr(e.base, fn);
      return;
    case "struct_lit":
      for (const f of e.fields) visitExpr(f.value, fn);
      return;
    case "variant":
      for (const a of e.args) visitExpr(a, fn);
      return;
    case "match":
      visitExpr(e.scrutinee, fn);
      for (const arm of e.arms) {
        if (arm.guard) visitExpr(arm.guard, fn);
        visitExpr(arm.body, fn);
      }
      return;
    case "list":
    case "tuple":
      for (const el of e.elems) visitExpr(el, fn);
      return;
    case "index":
      visitExpr(e.base, fn);
      visitExpr(e.index, fn);
      return;
    case "binary":
      visitExpr(e.left, fn);
      visitExpr(e.right, fn);
      return;
    case "unary":
      visitExpr(e.operand, fn);
      return;
    case "if_expr":
      visitExpr(e.cond, fn);
      visitExpr(e.thenExpr, fn);
      visitExpr(e.elseExpr, fn);
      return;
    case "interp":
      for (const p of e.parts) if (typeof p !== "string") visitExpr(p, fn);
      return;
    case "try":
      visitExpr(e.expr, fn);
      return;
    case "fn_expr":
      for (const s of allStmts(e.body)) visitStmtExprs(s, fn);
      return;
    default:
      return;
  }
}

function allStmts(block: Block): Stmt[] {
  return block.stmts;
}

function visitStmtExprs(s: Stmt, fn: (e: Expr) => void): void {
  switch (s.kind) {
    case "let":
    case "var":
      visitExpr(s.init, fn);
      return;
    case "assign":
      visitExpr(s.target, fn);
      visitExpr(s.value, fn);
      return;
    case "if":
      visitExpr(s.cond, fn);
      for (const st of s.then.stmts) visitStmtExprs(st, fn);
      if (s.else) {
        if ("stmts" in s.else) for (const st of s.else.stmts) visitStmtExprs(st, fn);
        else visitStmtExprs(s.else, fn);
      }
      return;
    case "while":
      visitExpr(s.cond, fn);
      for (const st of s.body.stmts) visitStmtExprs(st, fn);
      return;
    case "for":
      visitExpr(s.iterable, fn);
      for (const st of s.body.stmts) visitStmtExprs(st, fn);
      return;
    case "nested_fn":
      for (const st of s.decl.body.stmts) visitStmtExprs(st, fn);
      return;
    case "return":
      if (s.value) visitExpr(s.value, fn);
      return;
    case "expr_stmt":
      visitExpr(s.expr, fn);
      return;
    case "break":
    case "continue":
      return;
  }
}

function collectCallNodes(analysis: ProjectAnalysis, rootFile: string): {
  calls: Map<number, Extract<Expr, { kind: "call" }>>;
  methods: Map<number, Extract<Expr, { kind: "method_call" }>>;
} {
  const calls = new Map<number, Extract<Expr, { kind: "call" }>>();
  const methods = new Map<number, Extract<Expr, { kind: "method_call" }>>();
  const root = normFile(rootFile);
  for (const item of analysis.result.program.items) {
    if (normFile(item.pos.file) !== root) continue;
    if (item.kind !== "fn") continue;
    for (const st of item.body.stmts) {
      visitStmtExprs(st, (e) => {
        if (e.kind === "call" && !e.calleeExpr) {
          const cf = normFile(e.calleePos.file);
          if (cf === root) calls.set(e.calleePos.offset ?? -1, e);
        } else if (e.kind === "method_call") {
          const mf = normFile(e.method.pos.file);
          if (mf === root) methods.set(e.method.pos.offset ?? -1, e);
        }
      });
    }
  }
  return { calls, methods };
}

function callNodeAt(tokens: Token[], openIndex: number): { offset: number; method: boolean } | null {
  let prev = previousSignificant(tokens, openIndex);
  if (prev < 0) return null;
  // Skip explicit generic type arguments: foo::<Int>( or foo<Int>(
  if (tokens[prev]!.kind === ">") {
    let depth = 1;
    let i = prev - 1;
    while (i >= 0 && depth > 0) {
      const k = tokens[i]!.kind;
      if (k === ">") depth++;
      else if (k === "<") depth--;
      i--;
    }
    if (depth !== 0) return null;
    prev = previousSignificant(tokens, i + 1);
    if (prev >= 0 && tokens[prev]!.kind === "::") prev = previousSignificant(tokens, prev);
    if (prev < 0) return null;
  }
  const tok = tokens[prev]!;
  if (tok.kind !== "ident") return null;
  const before = previousSignificant(tokens, prev);
  if (before >= 0 && tokens[before]!.kind === ".") {
    // Method name token itself is the lookup key.
    return { offset: tok.offset, method: true };
  }
  // Walk back over `alias::name` chains to the first identifier offset.
  let start = prev;
  let i = before;
  for (;;) {
    if (i >= 0 && tokens[i]!.kind === "::") {
      const j = previousSignificant(tokens, i);
      if (j >= 0 && tokens[j]!.kind === "ident") {
        start = j;
        i = previousSignificant(tokens, j);
        continue;
      }
    }
    break;
  }
  return { offset: tokens[start]!.offset, method: false };
}

/** Signature help inside a call. Safe on partial files. */
export function signatureHelpAt(
  analysis: ProjectAnalysis,
  file: string,
  source: string,
  position: AnalysisPosition,
): { signatures: { label: string; parameters: { label: string }[] }[]; activeSignature: number; activeParameter: number } | null {
  try {
    const tokens = flatTokens(tokenize(file, source));
    const cursor = positionToOffset(source, position);
    const root = normFile(file);
    const { calls, methods } = collectCallNodes(analysis, root);
    const stack: { openIndex: number; commaCount: number }[] = [];
    for (let i = 0; i < tokens.length; i++) {
      const t = tokens[i]!;
      if (t.offset >= cursor) break;
      if (t.kind === "(" || t.kind === "[" || t.kind === "{") {
        stack.push({ openIndex: i, commaCount: 0 });
      } else if (t.kind === ")" || t.kind === "]" || t.kind === "}") {
        const want = t.kind === ")" ? "(" : t.kind === "]" ? "[" : "{";
        for (let j = stack.length - 1; j >= 0; j--) {
          if (tokens[stack[j]!.openIndex]!.kind === want) {
            stack.splice(j, 1);
            break;
          }
        }
      } else if (t.kind === ",") {
        if (stack.length > 0) stack[stack.length - 1]!.commaCount++;
      }
    }
    for (let si = stack.length - 1; si >= 0; si--) {
      const frame = stack[si]!;
      const openTok = tokens[frame.openIndex]!;
      if (openTok.kind !== "(") continue;
      const callee = callNodeAt(tokens, frame.openIndex);
      if (!callee) continue;
      let info: SignatureInfo | null = null;
      if (callee.method) {
        const node = methods.get(callee.offset);
        if (node) info = signatureForMethod(analysis, node);
      } else {
        const node = calls.get(callee.offset);
        if (node) info = signatureForCall(analysis, node, root, source);
      }
      if (!info) continue;
      const count = info.parameters.length;
      const active = count === 0 ? 0 : Math.min(frame.commaCount, count - 1);
      return {
        signatures: [{ label: info.label, parameters: info.parameters }],
        activeSignature: 0,
        activeParameter: active,
      };
    }
    return null;
  } catch {
    return null;
  }
}

export interface DocumentSymbolResult {
  name: string;
  detail?: string;
  kind: number;
  range: AnalysisRange;
  selectionRange: AnalysisRange;
  children?: DocumentSymbolResult[];
}

function symNameRange(fd: FileData, nameOffset: number, fallback: string): AnalysisRange {
  const len = identLength(fd.source, nameOffset, Math.max(1, fallback.length));
  return { start: posAt(fd, nameOffset), end: posAt(fd, nameOffset + len) };
}

function fnEndOffset(fn: FnDecl, fd: FileData): number {
  if (fn.body?.endOffset !== undefined) return fn.body.endOffset + 1;
  if (fn.pos.offset !== undefined) return fd.source.length;
  return fd.source.length;
}

/** Hierarchical document symbols for one document. Empty on a parse error. */
export function documentSymbolsFor(file: string, source: string): DocumentSymbolResult[] {
  let program;
  try {
    program = parseProgram(file, source);
  } catch {
    return [];
  }
  const fd: FileData = { file, source, lineStarts: lineStartsOf(source) };
  const symbols: DocumentSymbolResult[] = [];
  for (const item of program.items) {
    if (item.kind === "struct") {
      const start = item.pos.offset ?? 0;
      const end = item.closeOffset !== undefined ? item.closeOffset + 1 : lineEndOffset(fd, posAt(fd, start).line);
      const range = fullLineRange(fd, start, end);
      const children: DocumentSymbolResult[] = item.fields.map((f) => {
        const off = f.name.pos.offset ?? 0;
        return {
          name: f.name.name,
          detail: typeTextOfTypeExpr(f.type, source),
          kind: 8, // Field
          range: fullLineRange(fd, off, lineEndOffset(fd, posAt(fd, off).line)),
          selectionRange: symNameRange(fd, off, f.name.name),
        };
      });
      symbols.push({
        name: item.name.name,
        detail: "struct",
        kind: 23, // Struct
        range,
        selectionRange: symNameRange(fd, item.name.pos.offset ?? start, item.name.name),
        children,
      });
    } else if (item.kind === "enum") {
      const start = item.pos.offset ?? 0;
      const end = item.closeOffset !== undefined ? item.closeOffset + 1 : lineEndOffset(fd, posAt(fd, start).line);
      const children: DocumentSymbolResult[] = item.variants.map((v) => {
        const off = v.name.pos.offset ?? 0;
        const detail = v.fields.length > 0 ? `(${v.fields.map((t) => typeTextOfTypeExpr(t, source)).join(", ")})` : undefined;
        const out: DocumentSymbolResult = {
          name: v.name.name,
          kind: 22, // EnumMember
          range: fullLineRange(fd, off, lineEndOffset(fd, posAt(fd, off).line)),
          selectionRange: symNameRange(fd, off, v.name.name),
        };
        if (detail) out.detail = detail;
        return out;
      });
      symbols.push({
        name: item.name.name,
        detail: "enum",
        kind: 10, // Enum
        range: fullLineRange(fd, start, end),
        selectionRange: symNameRange(fd, item.name.pos.offset ?? start, item.name.name),
        children,
      });
    } else if (item.kind === "fn") {
      const start = item.pos.offset ?? 0;
      const end = fnEndOffset(item, fd);
      const sig = signatureLabelForDecl(item, source);
      const methods = Boolean(item.receiver);
      const sym: DocumentSymbolResult = {
        name: item.name.name,
        detail: item.test ? `${sig} [test]` : sig,
        kind: methods ? 6 : 12, // Method / Function
        range: fullLineRange(fd, start, end),
        selectionRange: symNameRange(fd, item.name.pos.offset ?? start, item.name.name),
      };
      symbols.push(sym);
    }
  }
  return symbols;
}

function typeTextOfTypeExpr(te: TypeExpr, source: string): string {
  const off = te.pos.offset;
  if (off === undefined) return te.name;
  let i = off;
  let out = "";
  const allowed = (ch: string): boolean => /[A-Za-z0-9_<>,\s:]/.test(ch);
  let angle = 0;
  while (i < source.length) {
    const ch = source[i]!;
    if (ch === "<") angle++;
    if (ch === ">") angle--;
    if (!allowed(ch) || (angle <= 0 && (ch === "\n" || ch === "," || ch === ")" || ch === "}"))) break;
    out += ch;
    i++;
  }
  return out.trim() || te.name;
}

function signatureLabelForDecl(fn: FnDecl, source: string): string {
  const ret = fn.returnType ? typeTextOfTypeExpr(fn.returnType, source) : "";
  if (fn.receiver) {
    const recv = `${fn.receiver.name.name}: ${typeTextOfTypeExpr(fn.receiver.type, source)}`;
    const params = fn.params.map((p) => `${p.name.name}: ${typeTextOfTypeExpr(p.type, source)}`).join(", ");
    return `fn (${recv}) ${fn.name.name}(${params})${ret ? ` -> ${ret}` : ""}`;
  }
  const params = fn.params.map((p) => `${p.name.name}: ${typeTextOfTypeExpr(p.type, source)}`).join(", ");
  return `fn ${fn.name.name}(${params})${ret ? ` -> ${ret}` : ""}`;
}
