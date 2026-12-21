// C99 back end: turns the typed IR into C source that clang (LLVM) or gcc builds.

import { C_RUNTIME } from "./c_runtime.ts";
import { err } from "./diagnostics.ts";
import type { IrBlock, IrExpr, IrFunction, IrModule, IrStmt, IrType } from "./ir.ts";
import { exprType } from "./ir.ts";

function cType(t: IrType): string {
  switch (t) {
    case "Int":
      return "int64_t";
    case "Float":
      return "double";
    case "Bool":
      return "bool";
    case "String":
      return "const char*";
    case "Unit":
      return "void";
    default:
      return t.startsWith("List<") ? "Vel_List" : `Vel_${t}`;
  }
}

/** C name of a Velith function. Generic instantiations get their own prefix. */
export function cFnName(name: string): string {
  if (name.includes("$")) {
    return "vel_fn_g_" + name.replace(/\$/g, "_").replace(/</g, "_").replace(/>/g, "").replace(/,/g, "_");
  }
  return "vel_fn_" + name;
}

function escapeC(s: string): string {
  let out = '"';
  for (const ch of s) {
    const code = ch.codePointAt(0)!;
    if (ch === "\\") out += "\\\\";
    else if (ch === '"') out += '\\"';
    else if (ch === "\n") out += "\\n";
    else if (ch === "\t") out += "\\t";
    else if (ch === "\r") out += "\\r";
    else if (code < 0x20 || code === 0x7f) out += "\\" + code.toString(8).padStart(3, "0");
    else out += ch;
  }
  return out + '"';
}

function cFloat(v: number): string {
  if (Number.isNaN(v)) return "((double)NAN)";
  if (!Number.isFinite(v)) return v > 0 ? "((double)INFINITY)" : "(-(double)INFINITY)";
  let s = String(v);
  if (!/[.eE]/.test(s)) s += ".0";
  return s;
}

class CFunction {
  fn: IrFunction;
  lines: string[] = [];
  indent = 0;
  temps = 0;
  nameCounts = new Map<string, number>();
  scopes: Map<string, string>[] = [];

  constructor(fn: IrFunction) {
    this.fn = fn;
  }

  emit(line: string): void {
    this.lines.push("    ".repeat(this.indent) + line);
  }

  temp(): string {
    return `vel_t${this.temps++}`;
  }

  pushScope(): void {
    this.scopes.push(new Map());
  }

  popScope(): void {
    this.scopes.pop();
  }

  bind(name: string): string {
    const n = this.nameCounts.get(name) ?? 0;
    this.nameCounts.set(name, n + 1);
    const cname = n === 0 ? `v_${name}` : `v_${name}_${n}`;
    this.scopes[this.scopes.length - 1]!.set(name, cname);
    return cname;
  }

  lookup(name: string): string {
    for (let i = this.scopes.length - 1; i >= 0; i--) {
      const c = this.scopes[i]!.get(name);
      if (c) return c;
    }
    throw new Error(`internal error: variable ${name} not found in C back end`);
  }

  block(b: IrBlock): void {
    this.pushScope();
    for (const s of b.stmts) this.stmt(s);
    this.popScope();
  }

  lvalue(e: IrExpr): string {
    if (e.kind === "var") return this.lookup(e.name);
    if (e.kind === "field") return `${this.lvalue(e.base)}.f_${e.field}`;
    throw new Error(`internal error: expression of kind ${e.kind} is not assignable in C`);
  }

  stmt(s: IrStmt): void {
    switch (s.kind) {
      case "let": {
        const value = this.expr(s.init);
        const cname = this.bind(s.name);
        this.emit(`${cType(s.type)} ${cname} = ${value};`);
        return;
      }
      case "assign": {
        const cname = this.lookup(s.name);
        const value = this.expr(s.value);
        this.emit(`${cname} = ${value};`);
        return;
      }
      case "field_assign": {
        const left = this.lvalue(s.target);
        const value = this.expr(s.value);
        this.emit(`${left} = ${value};`);
        return;
      }
      case "if": {
        const cond = this.expr(s.cond);
        this.emit(`if (${cond}) {`);
        this.indent++;
        this.block(s.then);
        this.indent--;
        if (s.else) {
          this.emit("} else {");
          this.indent++;
          this.block(s.else);
          this.indent--;
        }
        this.emit("}");
        return;
      }
      case "while": {
        this.emit("while (1) {");
        this.indent++;
        const cond = this.expr(s.cond);
        this.emit(`if (!(${cond})) { break; }`);
        this.block(s.body);
        this.indent--;
        this.emit("}");
        return;
      }
      case "for": {
        const listVar = this.temp();
        this.emit(`Vel_List ${listVar} = ${this.expr(s.iterable)};`);
        const iVar = this.temp();
        this.emit(`for (int64_t ${iVar} = 0; ${iVar} < vel_list_len(${listVar}); ${iVar}++) {`);
        this.indent++;
        this.pushScope();
        const cname = this.bind(s.varName);
        this.emit(`${cType(s.varType)} ${cname} = *(((${cType(s.varType)}*)vel_list_at(${listVar}, ${iVar})));`);
        this.block(s.body);
        this.popScope();
        this.indent--;
        this.emit("}");
        return;
      }
      case "return": {
        if (s.value === null) {
          this.emit("return;");
        } else if (s.valueType === "Unit") {
          this.emit(`${this.expr(s.value)};`);
          this.emit("return;");
        } else {
          this.emit(`return ${this.expr(s.value)};`);
        }
        return;
      }
      case "break":
        this.emit("break;");
        return;
      case "continue":
        this.emit("continue;");
        return;
      case "expr":
        this.emit(`${this.expr(s.expr)};`);
        return;
    }
  }

  binary(e: Extract<IrExpr, { kind: "binary" }>): string {
    const op = e.op;
    if (op === "&&" || op === "||") {
      const left = this.expr(e.left);
      const t = this.temp();
      this.emit(`bool ${t} = ${left};`);
      this.emit(`if (${op === "&&" ? t : `!${t}`}) {`);
      this.indent++;
      const right = this.expr(e.right);
      this.emit(`${t} = ${right};`);
      this.indent--;
      this.emit("}");
      return t;
    }
    const left = this.expr(e.left);
    const right = this.expr(e.right);
    if (e.operandType === "String" && op === "+") return `vel_str_concat(${left}, ${right})`;
    if (e.operandType === "String" && (op === "==" || op === "!=")) {
      return `(strcmp(${left}, ${right}) ${op} 0)`;
    }
    if (e.operandType === "Int" && op === "/") return `vel_idiv(${left}, ${right})`;
    if (e.operandType === "Int" && op === "%") return `vel_irem(${left}, ${right})`;
    return `(${left} ${op} ${right})`;
  }

  match(e: Extract<IrExpr, { kind: "match" }>): string {
    const scrut = this.expr(e.scrutinee);
    const scrutVar = this.temp();
    this.emit(`${cType(e.scrutineeType)} ${scrutVar} = ${scrut};`);
    let res: string | null = null;
    if (e.type !== "Unit") {
      res = this.temp();
      this.emit(`${cType(e.type)} ${res};`);
    }
    this.emit(`switch (${scrutVar}.tag) {`);
    this.indent++;
    for (const arm of e.arms) {
      this.emit(`case ${arm.variantIndex}: {`);
      this.indent++;
      this.pushScope();
      for (let k = 0; k < arm.bindings.length; k++) {
        const b = arm.bindings[k]!;
        const cname = this.bind(b.name);
        this.emit(`${cType(b.type)} ${cname} = ${scrutVar}.data.v_${arm.variant}._${k};`);
      }
      const val = this.expr(arm.body);
      if (res !== null) this.emit(`${res} = ${val};`);
      else this.emit(`${val};`);
      this.popScope();
      this.emit("break;");
      this.indent--;
      this.emit("}");
    }
    this.indent--;
    this.emit("}");
    return res ?? "((void)0)";
  }

  ifExpr(e: Extract<IrExpr, { kind: "if_expr" }>): string {
    const cond = this.expr(e.cond);
    let res: string | null = null;
    if (e.type !== "Unit") {
      res = this.temp();
      this.emit(`${cType(e.type)} ${res};`);
    }
    this.emit(`if (${cond}) {`);
    this.indent++;
    const thenVal = this.expr(e.thenExpr);
    if (res !== null) this.emit(`${res} = ${thenVal};`);
    else this.emit(`${thenVal};`);
    this.indent--;
    this.emit("} else {");
    this.indent++;
    const elseVal = this.expr(e.elseExpr);
    if (res !== null) this.emit(`${res} = ${elseVal};`);
    else this.emit(`${elseVal};`);
    this.indent--;
    this.emit("}");
    return res ?? "((void)0)";
  }

  builtin(e: Extract<IrExpr, { kind: "builtin" }>): string {
    if (e.name === "assert") {
      const cond = this.expr(e.args[0]!);
      const msg = e.args[1] ? this.expr(e.args[1]) : "NULL";
      return `vel_assert(${cond}, INT64_C(${e.pos.line}), ${msg})`;
    }
    const a = this.expr(e.args[0]!);
    const at = e.argTypes[0];
    switch (e.name) {
      case "len":
        return at === "String" ? `((int64_t)strlen(${a}))` : `vel_list_len(${a})`;
      case "str":
        if (at === "Int") return `vel_str_i64(${a})`;
        if (at === "Float") return `vel_str_f64(${a})`;
        if (at === "Bool") return `vel_str_bool(${a})`;
        return `(${a})`;
      case "int":
        return at === "Float" ? `vel_f64_to_i64(${a})` : `vel_str_to_i64(${a})`;
      case "float":
        return at === "Int" ? `((double)(${a}))` : `vel_str_to_f64(${a})`;
    }
  }

  expr(e: IrExpr): string {
    switch (e.kind) {
      case "int":
        return `INT64_C(${e.value.toString()})`;
      case "float":
        return cFloat(e.value);
      case "bool":
        return e.value ? "true" : "false";
      case "string":
        return escapeC(e.value);
      case "var":
        return this.lookup(e.name);
      case "call": {
        const args = e.args.map((a) => this.expr(a));
        return `${cFnName(e.name)}(${args.join(", ")})`;
      }
      case "print": {
        const arg = this.expr(e.arg);
        switch (e.argType) {
          case "Int":
            return `vel_print_i64(${arg})`;
          case "Float":
            return `vel_print_f64(${arg})`;
          case "Bool":
            return `vel_print_bool(${arg})`;
          default:
            return `vel_print_str(${arg})`;
        }
      }
      case "unary": {
        const operand = this.expr(e.operand);
        if (e.op === "-") return `(-(${operand}))`;
        return `(!(${operand}))`;
      }
      case "binary":
        return this.binary(e);
      case "struct_lit": {
        const fields = e.fields.map((f) => `.f_${f.name} = ${this.expr(f.value)}`);
        return `((Vel_${e.name}){ ${fields.join(", ")} })`;
      }
      case "field": {
        const base = this.expr(e.base);
        return `((${base}).f_${e.field})`;
      }
      case "variant": {
        const args = e.args.map((a) => this.expr(a));
        return `vel_make_${e.enumName}_${e.variant}(${args.join(", ")})`;
      }
      case "match":
        return this.match(e);
      case "if_expr":
        return this.ifExpr(e);
      case "list": {
        const t = this.temp();
        this.emit(`Vel_List ${t} = vel_list_new((int64_t)sizeof(${cType(e.elemType)}));`);
        for (const el of e.elems) {
          const v = this.expr(el);
          const item = this.temp();
          this.emit(`${cType(e.elemType)} ${item} = ${v};`);
          this.emit(`vel_list_push(${t}, &${item});`);
        }
        return t;
      }
      case "index": {
        const base = this.expr(e.base);
        const idx = this.expr(e.index);
        return `(*(((${cType(e.elemType)}*)vel_list_at(${base}, ${idx}))))`;
      }
      case "push": {
        const list = this.expr(e.list);
        const value = this.expr(e.value);
        const item = this.temp();
        this.emit(`${cType(e.elemType)} ${item} = ${value};`);
        this.emit(`vel_list_push(${list}, &${item});`);
        return "((void)0)";
      }
      case "web":
        throw new Error("internal error: web call reached the C back end");
      case "builtin":
        return this.builtin(e);
    }
  }
}

function signature(fn: IrFunction): string {
  const params = fn.params.length === 0 ? "void" : fn.params.map((p) => cType(p.type)).join(", ");
  return `static ${cType(fn.returnType)} ${cFnName(fn.name)}(${params})`;
}

function rejectWebProgram(mod: IrModule): void {
  const fail = (pos: { file: string; line: number; col: number; offset: number }): never => {
    throw err("E0401", "the `web` module works only in Wasm builds", pos, 1, "build this program for the web with `velith build --target wasm`");
  };
  const visitExpr = (e: IrExpr): void => {
    switch (e.kind) {
      case "web":
        fail(e.pos);
        return;
      case "int":
      case "float":
      case "bool":
      case "string":
      case "var":
        return;
      case "call":
        for (const a of e.args) visitExpr(a);
        return;
      case "list":
        for (const a of e.elems) visitExpr(a);
        return;
      case "print":
        visitExpr(e.arg);
        return;
      case "unary":
        visitExpr(e.operand);
        return;
      case "binary":
        visitExpr(e.left);
        visitExpr(e.right);
        return;
      case "struct_lit":
        for (const f of e.fields) visitExpr(f.value);
        return;
      case "field":
        visitExpr(e.base);
        return;
      case "variant":
      case "builtin":
        for (const a of e.args) visitExpr(a);
        return;
      case "match":
        visitExpr(e.scrutinee);
        for (const arm of e.arms) visitExpr(arm.body);
        return;
      case "index":
        visitExpr(e.base);
        visitExpr(e.index);
        return;
      case "if_expr":
        visitExpr(e.cond);
        visitExpr(e.thenExpr);
        visitExpr(e.elseExpr);
        return;
      case "push":
        visitExpr(e.list);
        visitExpr(e.value);
        return;
    }
  };
  const visitBlock = (b: IrBlock): void => {
    for (const s of b.stmts) {
      switch (s.kind) {
        case "let":
          visitExpr(s.init);
          break;
        case "assign":
          visitExpr(s.value);
          break;
        case "field_assign":
          visitExpr(s.target);
          visitExpr(s.value);
          break;
        case "if":
          visitExpr(s.cond);
          visitBlock(s.then);
          if (s.else) visitBlock(s.else);
          break;
        case "while":
          visitExpr(s.cond);
          visitBlock(s.body);
          break;
        case "for":
          visitExpr(s.iterable);
          visitBlock(s.body);
          break;
        case "return":
          if (s.value) visitExpr(s.value);
          break;
        case "expr":
          visitExpr(s.expr);
          break;
        default:
          break;
      }
    }
  };
  for (const fn of mod.functions) visitBlock(fn.body);
}

export function generateC(mod: IrModule, entry: string = "main"): string {
  rejectWebProgram(mod);
  const out: string[] = [];
  out.push("/* Generated by the Velith compiler. Do not edit. */");
  out.push(C_RUNTIME.trimEnd());
  out.push("");
  for (const st of mod.structs) {
    const fields = st.fields.map((f) => `${cType(f.type)} f_${f.name};`).join(" ");
    out.push(`typedef struct Vel_${st.name} { ${fields} } Vel_${st.name};`);
  }
  for (const en of mod.enums) {
    const hasPayload = en.variants.some((v) => v.fields.length > 0);
    if (!hasPayload) {
      out.push(`typedef struct Vel_${en.name} { int64_t tag; } Vel_${en.name};`);
    } else {
      out.push(`typedef struct Vel_${en.name} { int64_t tag; union {`);
      for (const v of en.variants) {
        if (v.fields.length === 0) continue;
        const fields = v.fields.map((t, k) => `${cType(t)} _${k};`).join(" ");
        out.push(`    struct { ${fields} } v_${v.name};`);
      }
      out.push(`} data; } Vel_${en.name};`);
    }
    for (let k = 0; k < en.variants.length; k++) {
      const v = en.variants[k]!;
      const params = v.fields.length === 0 ? "void" : v.fields.map((t, i) => `${cType(t)} p${i}`).join(", ");
      out.push(`static Vel_${en.name} vel_make_${en.name}_${v.name}(${params}) {`);
      out.push(`    Vel_${en.name} r;`);
      out.push(`    r.tag = ${k};`);
      for (let i = 0; i < v.fields.length; i++) out.push(`    r.data.v_${v.name}._${i} = p${i};`);
      out.push(`    return r;`);
      out.push(`}`);
    }
  }
  out.push("");
  for (const fn of mod.functions) out.push(`${signature(fn)};`);
  out.push("");
  for (const fn of mod.functions) {
    const f = new CFunction(fn);
    f.pushScope();
    const paramDecls = fn.params.map((p) => `${cType(p.type)} ${f.bind(p.name)}`);
    const header = `static ${cType(fn.returnType)} ${cFnName(fn.name)}(${paramDecls.length === 0 ? "void" : paramDecls.join(", ")})`;
    out.push(`${header} {`);
    f.block(fn.body);
    f.popScope();
    for (const line of f.lines) out.push(line);
    out.push("}");
    out.push("");
  }
  const mainFn = mod.functions.find((f) => f.name === entry);
  if (!mainFn) throw new Error(`internal error: module has no ${entry} function`);
  out.push("int main(void) {");
  if (mainFn.returnType === "Int") {
    out.push(`    return (int)${cFnName(entry)}();`);
  } else {
    out.push(`    ${cFnName(entry)}();`);
    out.push("    return 0;");
  }
  out.push("}");
  out.push("");
  return out.join("\n");
}
