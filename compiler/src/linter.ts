// Velith linter (v0.8): warnings beyond the compiler.
// Rules and codes are documented in docs/spec/07-toolchain.md and DECISIONS.md (D-0029).
//
// W0501 unused import
// W0502 unused local
// W0503 unreachable code after return, break or continue
// W0504 shadowed name
// W0505 comparison of a value with itself
// W0506 empty block
// W0507 function is never called

import type {
  BindPattern,
  Block,
  EnumDecl,
  Expr,
  FnDecl,
  IfStmt,
  ImportDecl,
  Pattern,
  Program,
  Stmt,
  StructDecl,
  TypeExpr,
} from "./ast.ts";
import type { Pos } from "./diagnostics.ts";
import { isIfStmt } from "./ast.ts";
import { parseProgram } from "./parser.ts";

export interface LintDiagnostic {
  code: string;
  message: string;
  pos: Pos;
  length?: number;
  help?: string;
}

interface Binding {
  name: string;
  pos: Pos;
  used: boolean;
  reportUnused: boolean;
}

interface FnInfo {
  decl: FnDecl;
  name: string;
  calledByOther: boolean;
}

interface ImportInfo {
  alias: string;
  moduleName: string;
  pos: Pos;
  used: boolean;
}

function exprKey(e: Expr): string | null {
  switch (e.kind) {
    case "ident":
      return `ident:${e.name}`;
    case "int":
      return `int:${e.value}`;
    case "float":
      return `float:${e.text}`;
    case "bool":
      return `bool:${e.value}`;
    case "string":
      return `string:${JSON.stringify(e.value)}`;
    case "field": {
      const base = exprKey(e.base);
      return base === null ? null : `${base}.${e.field.name}`;
    }
    case "unary": {
      const operand = exprKey(e.operand);
      return operand === null ? null : `unary:${e.op}:${operand}`;
    }
    default:
      return null;
  }
}

function quoteList(text: string): string {
  return `\`${text}\``;
}

class LintWalker {
  private file: string;
  private source: string;
  private diags: LintDiagnostic[] = [];
  private imports: ImportInfo[] = [];
  private topFns: FnInfo[] = [];
  private fnByDecl = new Map<FnDecl, FnInfo>();
  private currentTopFn: FnInfo | null = null;
  private scopes: Binding[][] = [];
  private nestedFnDepth = 0;

  constructor(file: string, source: string) {
    this.file = file;
    this.source = source;
  }

  run(program: Program): LintDiagnostic[] {
    for (const imp of program.imports) {
      const raw = imp.module.name;
      const cut = Math.max(raw.lastIndexOf("::"), raw.lastIndexOf("/"));
      const defaultAlias = cut >= 0 ? raw.slice(cut + (raw[cut] === ":" ? 2 : 1)) : raw;
      const alias = imp.alias ? imp.alias.name : defaultAlias;
      this.imports.push({ alias, moduleName: raw, pos: imp.module.pos, used: false });
    }
    // Register top-level functions first so call order does not matter.
    for (const item of program.items) {
      if (item.kind !== "fn") continue;
      if (item.receiver) continue;
      const info: FnInfo = { decl: item, name: item.name.name, calledByOther: false };
      this.topFns.push(info);
      this.fnByDecl.set(item, info);
    }
    // Import/type references in signatures and type declarations.
    for (const item of program.items) {
      if (item.kind === "struct") this.visitStruct(item);
      else if (item.kind === "enum") this.visitEnum(item);
      else if (item.kind === "fn") this.visitFn(item, false);
    }
    for (const imp of this.imports) {
      if (!imp.used) {
        this.warn("W0501", `import ${quoteList(imp.alias)} is never used`, imp.pos, imp.alias.length, "remove the import or use it with `name::item`");
      }
    }
    for (const fn of this.topFns) {
      if (fn.name === "main") continue;
      if (fn.decl.test) continue;
      if (!fn.calledByOther) {
        this.warn("W0507", `function ${quoteList(fn.name)} is never called`, fn.decl.name.pos, fn.name.length, "remove it or call it from another function");
      }
    }
    return this.diags;
  }

  private warn(code: string, message: string, pos: Pos, length?: number, help?: string): void {
    this.diags.push({ code, message, pos, length, help });
  }

  private markImport(name: string): void {
    const idx = name.indexOf("::");
    const alias = idx < 0 ? name : name.slice(0, idx);
    for (const imp of this.imports) {
      if (imp.alias === alias || name === imp.moduleName || name.startsWith(imp.moduleName + "::")) imp.used = true;
    }
  }

  private visitType(t: TypeExpr): void {
    if (t.name === "fn") {
      for (const a of t.args) this.visitType(a);
      if (t.fnReturn) this.visitType(t.fnReturn);
      return;
    }
    this.markImport(t.name);
    for (const a of t.args) this.visitType(a);
  }

  private visitStruct(st: StructDecl): void {
    for (const f of st.fields) this.visitType(f.type);
  }

  private visitEnum(en: EnumDecl): void {
    for (const v of en.variants) for (const f of v.fields) this.visitType(f);
  }

  private pushFnScope(fn: FnDecl): void {
    const scope: Binding[] = [];
    if (fn.receiver) scope.push({ name: fn.receiver.name.name, pos: fn.receiver.name.pos, used: false, reportUnused: false });
    for (const p of fn.params) {
      scope.push({ name: p.name.name, pos: p.name.pos, used: false, reportUnused: false });
    }
    this.scopes = [scope];
  }

  private visitFn(fn: FnDecl, nested: boolean): void {
    for (const tp of fn.typeParams) void tp;
    if (fn.receiver) this.visitType(fn.receiver.type);
    for (const p of fn.params) this.visitType(p.type);
    if (fn.returnType) this.visitType(fn.returnType);

    const savedScopes = this.scopes;
    const savedTop = this.currentTopFn;
    if (!nested) this.currentTopFn = this.fnByDecl.get(fn) ?? null;
    const fnScope: Binding[] = [];
    if (fn.receiver) fnScope.push({ name: fn.receiver.name.name, pos: fn.receiver.name.pos, used: false, reportUnused: false });
    for (const p of fn.params) {
      fnScope.push({ name: p.name.name, pos: p.name.pos, used: false, reportUnused: false });
    }
    // A nested function keeps the outer scopes visible so uses of captured
    // locals count as uses (v0.12 capturing closures in event handlers).
    if (nested) this.scopes.push(fnScope);
    else this.scopes = [fnScope];
    this.nestedFnDepth = nested ? this.nestedFnDepth + 1 : 0;
    // Function body is a scope of its own for locals (parent holds parameters).
    this.visitBlock(fn.body, true);
    this.nestedFnDepth = nested ? this.nestedFnDepth - 1 : 0;
    if (nested) this.scopes.pop();
    else this.scopes = savedScopes;
    this.currentTopFn = savedTop;
  }

  private visitBlock(block: Block, checkEmpty: boolean): void {
    if (checkEmpty && block.stmts.length === 0) {
      this.warn("W0506", "this block is empty", block.pos, 1, "remove the block or add code to it");
    }
    const scope: Binding[] = [];
    this.scopes.push(scope);
    let terminated: string | null = null;
    for (const s of block.stmts) {
      if (terminated !== null) {
        this.warn("W0503", `this code cannot run because it comes after ${quoteList(terminated)}`, s.pos, 1, "remove this code or move it before the jump");
      }
      this.visitStmt(s);
      if (terminated === null) {
        if (s.kind === "return") terminated = "return";
        else if (s.kind === "break") terminated = "break";
        else if (s.kind === "continue") terminated = "continue";
      }
    }
    this.scopes.pop();
    for (const b of scope) {
      if (b.reportUnused && !b.used) {
        this.warn("W0502", `local ${quoteList(b.name)} is never used`, b.pos, b.name.length, "use it or remove the declaration");
      }
    }
  }

  private lookup(name: string): Binding | null {
    for (let i = this.scopes.length - 1; i >= 0; i--) {
      const b = this.scopes[i]!.find((x) => x.name === name);
      if (b) return b;
    }
    return null;
  }

  private hasBinding(name: string): boolean {
    return this.lookup(name) !== null;
  }

  private declareBinding(name: string, pos: Pos, reportUnused: boolean): Binding {
    if (this.hasBinding(name)) {
      this.warn("W0504", `name ${quoteList(name)} is already declared in this scope`, pos, name.length, "choose a different name or remove the old declaration");
    }
    const binding: Binding = { name, pos, used: false, reportUnused };
    const current = this.scopes[this.scopes.length - 1];
    if (current) current.push(binding);
    return binding;
  }

  private useIdent(name: string): void {
    const b = this.lookup(name);
    if (b) b.used = true;
  }

  private visitStmt(s: Stmt): void {
    switch (s.kind) {
      case "let":
      case "var": {
        this.visitExpr(s.init);
        if (s.type) this.visitType(s.type);
        this.declarePattern(s.pattern, true);
        return;
      }
      case "assign": {
        if (s.target.kind === "ident") this.useIdent(s.target.name);
        else this.visitExpr(s.target);
        this.visitExpr(s.value);
        return;
      }
      case "if":
        this.visitIf(s);
        return;
      case "while":
        this.visitExpr(s.cond);
        this.visitBlock(s.body, true);
        return;
      case "for": {
        this.visitExpr(s.iterable);
        this.scopes.push([]);
        this.declarePattern(s.pattern, false);
        this.visitBlock(s.body, true);
        this.scopes.pop();
        return;
      }
      case "nested_fn":
        this.visitFn(s.decl, true);
        return;
      case "return":
        if (s.value) this.visitExpr(s.value);
        return;
      case "break":
      case "continue":
        return;
      case "expr_stmt":
        this.visitExpr(s.expr);
        return;
    }
  }

  private visitIf(s: IfStmt): void {
    this.visitExpr(s.cond);
    this.visitBlock(s.then, true);
    if (s.else === null) return;
    if (isIfStmt(s.else)) this.visitIf(s.else);
    else this.visitBlock(s.else, true);
  }

  private visitPattern(p: Pattern): void {
    if (p.kind === "wildcard" || p.kind === "binding") return;
    if (p.enumName) this.markImport(p.enumName.name);
    for (const f of p.fields) this.visitPattern(f);
  }

  private declarePattern(p: BindPattern, reportUnused: boolean): void {
    if (p.kind === "name") this.declareBinding(p.name.name, p.name.pos, reportUnused);
    else if (p.kind === "tuple") for (const el of p.elems) this.declarePattern(el, reportUnused);
  }

  private visitExpr(e: Expr): void {
    switch (e.kind) {
      case "int":
      case "float":
      case "bool":
      case "string":
        return;
      case "ident": {
        const local = this.lookup(e.name);
        this.useIdent(e.name);
        if (!local && e.name !== this.currentTopFn?.name) {
          const target = this.topFns.find((f) => f.name === e.name);
          if (target) target.calledByOther = true;
        }
        return;
      }
      case "interp":
        for (const part of e.parts) if (typeof part !== "string") this.visitExpr(part);
        return;
      case "call": {
        if (e.calleeExpr) this.visitExpr(e.calleeExpr);
        else if (e.callee.includes("::")) this.markImport(e.callee);
        else if (e.callee !== "print" && e.callee !== "len" && e.callee !== "str" && e.callee !== "to_string" && e.callee !== "int" && e.callee !== "float" && e.callee !== "assert" && e.callee !== "push" && e.callee !== "map" && e.callee !== "filter" && e.callee !== "fold" && e.callee !== "hash") {
          if (e.callee !== this.currentTopFn?.name) {
            const target = this.topFns.find((f) => f.name === e.callee);
            if (target) target.calledByOther = true;
          }
        }
        for (const a of e.args) this.visitExpr(a);
        return;
      }
      case "method_call": {
        this.visitExpr(e.base);
        for (const a of e.args) this.visitExpr(a);
        return;
      }
      case "unary":
        this.visitExpr(e.operand);
        return;
      case "binary":
        if (e.op === "==" || e.op === "!=") {
          const left = exprKey(e.left);
          const right = exprKey(e.right);
          if (left !== null && left === right) {
            const text = flatKeyText(e.left);
            const result = e.op === "==" ? "always true" : "always false";
            this.warn("W0505", `comparing ${quoteList(text)} with itself is ${result}`, e.opPos, e.op.length, "compare two different values");
          }
        }
        this.visitExpr(e.left);
        this.visitExpr(e.right);
        return;
      case "struct_lit":
        this.markImport(e.structName);
        for (const f of e.fields) this.visitExpr(f.value);
        return;
      case "field":
        this.visitExpr(e.base);
        return;
      case "variant":
        this.markImport(e.enumName);
        for (const a of e.args) this.visitExpr(a);
        return;
      case "match":
        this.visitExpr(e.scrutinee);
        for (const arm of e.arms) {
          this.visitPattern(arm.pattern);
          if (arm.guard) this.visitExpr(arm.guard);
          this.visitExpr(arm.body);
        }
        return;
      case "list":
        for (const el of e.elems) this.visitExpr(el);
        return;
      case "tuple":
        for (const el of e.elems) this.visitExpr(el);
        return;
      case "fn_expr": {
        for (const p of e.params) this.visitType(p.type);
        if (e.returnType) this.visitType(e.returnType);
        this.scopes.push([]);
        for (const p of e.params) this.declareBinding(p.name.name, p.name.pos, true);
        this.visitBlock(e.body, true);
        this.scopes.pop();
        return;
      }
      case "index":
        this.visitExpr(e.base);
        this.visitExpr(e.index);
        return;
      case "if_expr":
        this.visitExpr(e.cond);
        this.visitExpr(e.thenExpr);
        this.visitExpr(e.elseExpr);
        return;
      case "try":
        this.visitExpr(e.expr);
        return;
    }
  }
}

function flatKeyText(e: Expr): string {
  switch (e.kind) {
    case "ident":
      return e.name;
    case "field": {
      const base = flatKeyText(e.base);
      return `${base}.${e.field.name}`;
    }
    case "int":
    case "float":
      return e.text;
    case "bool":
      return e.value ? "true" : "false";
    case "string":
      return `"${e.value}"`;
    case "unary":
      return `${e.op}${flatKeyText(e.operand)}`;
    default:
      return "value";
  }
}

/** Lint one Velith source file. Throws CompileError when the source does not parse. */
export function lintSource(file: string, source: string): LintDiagnostic[] {
  const program = parseProgram(file, source);
  return new LintWalker(file, source).run(program);
}

/** Render a lint diagnostic with a caret and hint, in plain words. */
export function formatLintDiagnostic(d: LintDiagnostic, source: string, asError: boolean): string {
  const lines = source.split("\n");
  const text = lines[d.pos.line - 1] ?? "";
  const gutter = String(d.pos.line);
  const pad = " ".repeat(gutter.length);
  const shown = text.replace(/\t/g, " ");
  const col = Math.max(1, d.pos.col);
  const len = Math.max(1, d.length ?? 1);
  const caret = "^".repeat(Math.max(1, Math.min(len, shown.length - col + 1 || len)));
  const label = asError ? "error" : "warning";
  const out: string[] = [];
  out.push(`${label}[${d.code}]: ${d.message}`);
  out.push(`${pad}--> ${d.pos.file}:${d.pos.line}:${col}`);
  out.push(`${pad} |`);
  out.push(`${gutter} | ${shown}`);
  out.push(`${pad} | ${" ".repeat(col - 1)}${caret}`);
  if (d.help) out.push(`${pad} = help: ${d.help}`);
  return out.join("\n");
}
