// C99 back end: turns the typed IR into C source that clang (LLVM) or gcc builds.

import { C_RUNTIME } from "./c_runtime.ts";
import { err } from "./diagnostics.ts";
import type { IrBlock, IrExpr, IrFunction, IrModule, IrStmt, IrType } from "./ir.ts";
import { exprType, isFnType, isListType, listElemType, isMapType, isSetType, keyKindOf, parseFnType } from "./ir.ts";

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
      if (isFnType(t)) return "Vel_Fn";
      if (isMapType(t) || isSetType(t)) return "Vel_Map";
      return t.startsWith("List<") ? "Vel_List" : `Vel_${t}`;
  }
}

function cId(name: string): string {
  return name.replace(/[^A-Za-z0-9_]/g, "_");
}

function envName(fnName: string): string {
  return `Vel_Env_${cId(fnName)}`;
}

function wrapName(fnName: string): string {
  return `vel_wrap_${cId(fnName)}`;
}

function closureFnPtrType(fnType: IrType): string {
  const { params, ret } = parseFnType(fnType);
  return `${cType(ret)} (*)(void*${params.map((p) => `, ${cType(p)}`).join("")})`;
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

function cZero(t: IrType): string {
  if (t === "Int") return "0";
  if (t === "Float") return "0.0";
  if (t === "Bool") return "false";
  if (t === "String" || isFnType(t) || isListType(t) || isMapType(t) || isSetType(t)) return "NULL";
  if (t === "Unit") return "((void)0)";
  return `(Vel_${t}){0}`;
}

function cSize(t: IrType): string {
  if (t === "Unit") return "INT64_C(1)";
  return `(int64_t)sizeof(${cType(t)})`;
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
  mod: IrModule;
  lines: string[] = [];
  indent = 0;
  temps = 0;
  nameCounts = new Map<string, number>();
  scopes: Map<string, string>[] = [];

  constructor(fn: IrFunction, mod: IrModule) {
    this.fn = fn;
    this.mod = mod;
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

  callClosure(fnVar: string, fnType: IrType, args: { t: string; type: IrType }[]): string {
    const { ret } = parseFnType(fnType);
    const ptr = closureFnPtrType(fnType);
    const call = `((${ptr})${fnVar}->fn)(${fnVar}->env${args.map((a) => `, ${a.t}`).join("")})`;
    if (ret === "Unit") {
      this.emit(`${call};`);
      return "((void)0)";
    }
    const res = this.temp();
    this.emit(`${cType(ret)} ${res} = ${call};`);
    return res;
  }

  fnBuiltin(e: Extract<IrExpr, { kind: "map" | "filter" | "fold" }>): string {
    const list = this.temp();
    this.emit(`Vel_List ${list} = ${this.expr(e.list)};`);
    let initVal: string | null = null;
    if (e.kind === "fold") {
      const acc = this.temp();
      initVal = acc;
      const v = this.expr(e.init);
      this.emit(`${cType(e.accType)} ${acc} = ${v};`);
    }
    const fnv = this.temp();
    const fv = this.expr(e.fn);
    this.emit(`Vel_Fn ${fnv} = ${fv};`);
    if (e.kind === "map") {
      const out = this.temp();
      this.emit(`Vel_List ${out} = vel_list_new((int64_t)sizeof(${cType(e.outType)}));`);
      const i = this.temp();
      this.emit(`for (int64_t ${i} = 0; ${i} < vel_list_len(${list}); ${i}++) {`);
      this.indent++;
      const item = this.temp();
      this.emit(`${cType(e.elemType)} ${item} = *(((${cType(e.elemType)}*)vel_list_at(${list}, ${i})));`);
      const res = this.callClosure(fnv, e.fnType, [{ t: item, type: e.elemType }]);
      const pushItem = this.temp();
      this.emit(`${cType(e.outType)} ${pushItem} = ${res};`);
      this.emit(`vel_list_push(${out}, &${pushItem});`);
      this.indent--;
      this.emit("}");
      return out;
    }
    if (e.kind === "filter") {
      const out = this.temp();
      this.emit(`Vel_List ${out} = vel_list_new((int64_t)sizeof(${cType(e.elemType)}));`);
      const i = this.temp();
      this.emit(`for (int64_t ${i} = 0; ${i} < vel_list_len(${list}); ${i}++) {`);
      this.indent++;
      const item = this.temp();
      this.emit(`${cType(e.elemType)} ${item} = *(((${cType(e.elemType)}*)vel_list_at(${list}, ${i})));`);
      const keep = this.callClosure(fnv, e.fnType, [{ t: item, type: e.elemType }]);
      this.emit(`if (${keep}) {`);
      this.indent++;
      this.emit(`vel_list_push(${out}, &${item});`);
      this.indent--;
      this.emit("}");
      this.indent--;
      this.emit("}");
      return out;
    }
    const acc = initVal!;
    const i = this.temp();
    this.emit(`for (int64_t ${i} = 0; ${i} < vel_list_len(${list}); ${i}++) {`);
    this.indent++;
    const item = this.temp();
    this.emit(`${cType(e.elemType)} ${item} = *(((${cType(e.elemType)}*)vel_list_at(${list}, ${i})));`);
    const next = this.callClosure(fnv, e.fnType, [
      { t: acc, type: e.accType },
      { t: item, type: e.elemType },
    ]);
    this.emit(`${acc} = ${next};`);
    this.indent--;
    this.emit("}");
    return acc;
  }

  extendedBuiltin(e: Extract<IrExpr, { kind: "builtin" }>): string | null {
    const name = e.name;
    const args = e.args;
    if (name === "split" || name === "replace" || name === "join" || name === "trim" || name === "upper" || name === "lower" || name === "contains" || name === "index_of" || name === "starts_with" || name === "ends_with" || name === "from_int" || name === "from_float" || name === "from_codepoint" || name === "char_at" || name === "slice") {
      const first = exprType(args[0]!);
      if (name === "split") return `vel_str_split(${this.expr(args[0]!)}, ${this.expr(args[1]!)})`;
      if (name === "join") return `vel_str_join(${this.expr(args[0]!)}, ${this.expr(args[1]!)})`;
      if (name === "trim") return `vel_str_trim(${this.expr(args[0]!)})`;
      if (name === "upper") return `vel_str_upper(${this.expr(args[0]!)})`;
      if (name === "lower") return `vel_str_lower(${this.expr(args[0]!)})`;
      if (name === "replace") return `vel_str_replace(${this.expr(args[0]!)}, ${this.expr(args[1]!)}, ${this.expr(args[2]!)})`;
      if (name === "starts_with") return `vel_str_starts_with(${this.expr(args[0]!)}, ${this.expr(args[1]!)})`;
      if (name === "ends_with") return `vel_str_ends_with(${this.expr(args[0]!)}, ${this.expr(args[1]!)})`;
      if (name === "from_int") return `vel_str_i64(${this.expr(args[0]!)})`;
      if (name === "from_float") return `vel_str_f64(${this.expr(args[0]!)})`;
      if (name === "from_codepoint") return `vel_from_codepoint(${this.expr(args[0]!)})`;
      if (name === "char_at") return `vel_str_char_at(${this.expr(args[0]!)}, ${this.expr(args[1]!)})`;
      if (name === "contains" || name === "index_of") {
        if (first === "String") {
          const a = this.expr(args[0]!);
          const b = this.expr(args[1]!);
          return name === "contains" ? `vel_str_contains(${a}, ${b})` : `vel_str_index_of(${a}, ${b})`;
        }
        const list = this.temp();
        this.emit(`Vel_List ${list} = ${this.expr(args[0]!)};`);
        const elem = listElemType(first)!;
        const et = elem === "IntLit" ? "Int" : elem;
        const val = this.temp();
        this.emit(`${cType(et)} ${val} = ${this.expr(args[1]!)};`);
        const kind = et === "Int" ? 0 : et === "Float" ? 1 : et === "Bool" ? 2 : 3;
        const idx = this.temp();
        this.emit(`int64_t ${idx} = vel_list_index_of_kind(${list}, &${val}, ${kind});`);
        return name === "contains" ? `(${idx} >= 0)` : idx;
      }
      if (name === "slice") {
        const a = this.temp();
        this.emit(`${first === "String" ? "const char*" : "Vel_List"} ${a} = ${this.expr(args[0]!)};`);
        const s = this.temp();
        this.emit(`int64_t ${s} = ${this.expr(args[1]!)};`);
        const t = this.temp();
        this.emit(`int64_t ${t} = ${this.expr(args[2]!)};`);
        return first === "String" ? `vel_str_slice(${a}, ${s}, ${t})` : `vel_list_slice(${a}, ${s}, ${t})`;
      }
    }
    if (name === "pop" || name === "insert" || name === "remove_at") {
      const list = this.temp();
      this.emit(`Vel_List ${list} = ${this.expr(args[0]!)};`);
      const elemType = listElemType(exprType(args[0]!))!;
      if (name === "pop") {
        const out = this.temp();
        this.emit(`${cType(elemType)} ${out};`);
        this.emit(`vel_list_pop(${list}, &${out});`);
        return out;
      }
      const index = this.temp();
      this.emit(`int64_t ${index} = ${this.expr(args[1]!)};`);
      if (name === "insert") {
        const val = this.temp();
        this.emit(`${cType(elemType)} ${val} = ${this.expr(args[2]!)};`);
        this.emit(`vel_list_insert(${list}, ${index}, &${val});`);
        return "((void)0)";
      }
      const out = this.temp();
      this.emit(`${cType(elemType)} ${out};`);
      this.emit(`vel_list_remove_at(${list}, ${index}, &${out});`);
      return out;
    }
    if (name === "reverse" || name === "sort") {
      const list = this.temp();
      this.emit(`Vel_List ${list} = ${this.expr(args[0]!)};`);
      if (name === "reverse") return `vel_list_reverse(${list})`;
      const elem = listElemType(exprType(args[0]!))!;
      const kind = elem === "Int" || elem === "IntLit" ? 0 : elem === "Float" ? 1 : 2;
      return `vel_list_sorted(${list}, ${kind})`;
    }
    if (name === "find") {
      const list = this.temp();
      this.emit(`Vel_List ${list} = ${this.expr(args[0]!)};`);
      const fnv = this.temp();
      this.emit(`Vel_Fn ${fnv} = ${this.expr(args[1]!)};`);
      const elemType = listElemType(exprType(args[0]!))!;
      const fnType = exprType(args[1]!);
      const idx = this.temp();
      this.emit(`int64_t ${idx} = -1;`);
      const i = this.temp();
      this.emit(`for (int64_t ${i} = 0; ${i} < vel_list_len(${list}); ${i}++) {`);
      this.indent++;
      const item = this.temp();
      this.emit(`${cType(elemType)} ${item} = *(((${cType(elemType)}*)vel_list_at(${list}, ${i})));`);
      const ok = this.callClosure(fnv, fnType, [{ t: item, type: elemType }]);
      this.emit(`if (${ok}) { ${idx} = ${i}; break; }`);
      this.indent--;
      this.emit("}");
      return idx;
    }
    if (name === "sort_by") {
      const list = this.temp();
      this.emit(`Vel_List ${list} = ${this.expr(args[0]!)};`);
      const fnv = this.temp();
      this.emit(`Vel_Fn ${fnv} = ${this.expr(args[1]!)};`);
      const elemType = listElemType(exprType(args[0]!))!;
      const fnType = exprType(args[1]!);
      const out = this.temp();
      this.emit(`Vel_List ${out} = vel_list_copy(${list});`);
      const i = this.temp();
      this.emit(`for (int64_t ${i} = 1; ${i} < vel_list_len(${out}); ${i}++) {`);
      this.indent++;
      const key = this.temp();
      this.emit(`${cType(elemType)} ${key} = *(((${cType(elemType)}*)vel_list_at(${out}, ${i})));`);
      const j = this.temp();
      this.emit(`int64_t ${j} = ${i} - 1;`);
      this.emit(`while (${j} >= 0) {`);
      this.indent++;
      const prev = this.temp();
      this.emit(`${cType(elemType)} ${prev} = *(((${cType(elemType)}*)vel_list_at(${out}, ${j})));`);
      const less = this.callClosure(fnv, fnType, [{ t: key, type: elemType }, { t: prev, type: elemType }]);
      this.emit(`if (!(${less})) break;`);
      this.emit(`*(((${cType(elemType)}*)vel_list_at(${out}, ${j} + 1))) = ${prev};`);
      this.emit(`${j}--;`);
      this.indent--;
      this.emit("}");
      this.emit(`*(((${cType(elemType)}*)vel_list_at(${out}, ${j} + 1))) = ${key};`);
      this.indent--;
      this.emit("}");
      return out;
    }
    if (name === "abs") {
      const a = this.expr(args[0]!);
      const at = exprType(args[0]!);
      if (at === "Float") return `fabs(${a})`;
      const v = this.temp();
      this.emit(`int64_t ${v} = ${a};`);
      return `(${v} < 0 ? -${v} : ${v})`;
    }
    if (name === "floor" || name === "ceil" || name === "round") {
      return `${name}(${this.expr(args[0]!)})`;
    }
    if (name === "min" || name === "max") {
      const a = this.expr(args[0]!);
      const b = this.expr(args[1]!);
      const at = exprType(args[0]!);
      const ct = at === "Float" ? "double" : "int64_t";
      const ta = this.temp();
      const tb = this.temp();
      this.emit(`${ct} ${ta} = ${a};`);
      this.emit(`${ct} ${tb} = ${b};`);
      return name === "min" ? `(${ta} < ${tb} ? ${ta} : ${tb})` : `(${ta} > ${tb} ? ${ta} : ${tb})`;
    }
    if (name === "pow") return `pow(${this.expr(args[0]!)}, ${this.expr(args[1]!)})`;
    if (name === "sqrt") return `sqrt(${this.expr(args[0]!)})`;
    if (name === "random") return `vel_random(${this.expr(args[0]!)})`;
    return null;
  }

  builtin(e: Extract<IrExpr, { kind: "builtin" }>): string {
    const ext = this.extendedBuiltin(e);
    if (ext !== null) return ext;
    if (e.name === "assert") {
      const cond = this.expr(e.args[0]!);
      const msg = e.args[1] ? this.expr(e.args[1]) : "NULL";
      return `vel_assert(${cond}, INT64_C(${e.pos.line}), ${msg})`;
    }
    if (e.name === "panic") {
      const msg = this.expr(e.args[0]!);
      this.emit(`vel_panic(${msg});`);
      if (e.type === "Unit") return "((void)0)";
      const t = this.temp();
      this.emit(`${cType(e.type)} ${t} = ${cZero(e.type)};`);
      return t;
    }
    if (e.name === "parse_int" || e.name === "parse_float") {
      const isInt = e.name === "parse_int";
      const s = this.temp();
      this.emit(`const char* ${s} = ${this.expr(e.args[0]!)};`);
      const out = this.temp();
      this.emit(`${isInt ? "int64_t" : "double"} ${out} = 0;`);
      const msg = this.temp();
      this.emit(`const char* ${msg} = vel_str_concat("invalid ${isInt ? "integer" : "float"}: ", ${s});`);
      const res = this.temp();
      this.emit(`${cType(e.type)} ${res};`);
      const ok = isInt ? `vel_try_parse_i64(${s}, &${out})` : `vel_try_parse_f64(${s}, &${out})`;
      this.emit(`if (${ok}) { ${res} = vel_make_${e.type}_Ok(${out}); } else { ${res} = vel_make_${e.type}_Err(${msg}); }`);
      return res;
    }
    if (e.name === "parse_int_or" || e.name === "parse_float_or") {
      const isInt = e.name === "parse_int_or";
      const s = this.expr(e.args[0]!);
      const d = this.expr(e.args[1]!);
      return isInt ? `vel_parse_i64_or(${s}, ${d})` : `vel_parse_f64_or(${s}, ${d})`;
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
      default:
        throw new Error(`internal error: unknown builtin ${e.name}`);
    }
  }

  collection(e: Extract<IrExpr, { kind: "collection" }>): string {
    const keyType = e.keyType;
    const keyC = cType(keyType);
    const valC = cType(e.valueType);
    const kind = keyKindOf(keyType);
    if (e.op === "new") {
      return `vel_map_new(${kind}, ${cSize(keyType)}, ${cSize(e.valueType)})`;
    }
    const m = this.temp();
    this.emit(`Vel_Map ${m} = ${this.expr(e.base!)};`);
    if (e.op === "insert" || e.op === "add") {
      const key = this.temp();
      this.emit(`${keyC} ${key} = ${this.expr(e.args[0]!)};`);
      if (e.op === "insert") {
        const val = this.temp();
        this.emit(`${valC} ${val} = ${this.expr(e.args[1]!)};`);
        const old = this.temp();
        this.emit(`${valC} ${old} = ${cZero(e.valueType)};`);
        this.emit(`vel_map_insert(${m}, &${key}, &${val}, &${old});`);
      } else {
        this.emit(`bool ${this.temp()};`);
        const dummy = this.temp();
        this.emit(`bool ${dummy} = true;`);
        this.emit(`vel_map_insert(${m}, &${key}, &${dummy}, NULL);`);
      }
      return "((void)0)";
    }
    if (e.op === "get") {
      const key = this.temp();
      this.emit(`${keyC} ${key} = ${this.expr(e.args[0]!)};`);
      const out = this.temp();
      this.emit(`${valC} ${out} = ${cZero(e.valueType)};`);
      const found = this.temp();
      this.emit(`bool ${found} = vel_map_get(${m}, &${key}, &${out});`);
      const res = this.temp();
      this.emit(`${cType(e.type)} ${res};`);
      this.emit(`if (${found}) { ${res} = vel_make_${e.type}_Some(${out}); } else { ${res} = vel_make_${e.type}_None(); }`);
      return res;
    }
    if (e.op === "get_or") {
      const key = this.temp();
      this.emit(`${keyC} ${key} = ${this.expr(e.args[0]!)};`);
      const def = this.temp();
      this.emit(`${valC} ${def} = ${this.expr(e.args[1]!)};`);
      const out = this.temp();
      this.emit(`${valC} ${out} = ${cZero(e.valueType)};`);
      const found = this.temp();
      this.emit(`bool ${found} = vel_map_get(${m}, &${key}, &${out});`);
      const res = this.temp();
      this.emit(`${valC} ${res} = ${found} ? ${out} : ${def};`);
      return res;
    }
    if (e.op === "remove") {
      const key = this.temp();
      this.emit(`${keyC} ${key} = ${this.expr(e.args[0]!)};`);
      const oldKey = this.temp();
      this.emit(`${keyC} ${oldKey} = ${cZero(keyType)};`);
      const out = this.temp();
      this.emit(`${valC} ${out} = ${cZero(e.valueType)};`);
      const found = this.temp();
      this.emit(`bool ${found} = vel_map_remove(${m}, &${key}, &${oldKey}, &${out});`);
      const res = this.temp();
      if (e.container === "map") {
        this.emit(`${cType(e.type)} ${res};`);
        this.emit(`if (${found}) { ${res} = vel_make_${e.type}_Some(${out}); } else { ${res} = vel_make_${e.type}_None(); }`);
      } else {
        this.emit(`bool ${res} = ${found};`);
      }
      return res;
    }
    if (e.op === "contains") {
      const key = this.temp();
      this.emit(`${keyC} ${key} = ${this.expr(e.args[0]!)};`);
      return `vel_map_contains(${m}, &${key})`;
    }
    if (e.op === "length") return `vel_map_len(${m})`;
    if (e.op === "is_empty") return `(vel_map_len(${m}) == 0)`;
    if (e.op === "clear") {
      this.emit(`vel_map_clear(${m});`);
      return "((void)0)";
    }
    if (e.op === "keys" || e.op === "to_list") {
      const out = this.temp();
      this.emit(`Vel_List ${out} = vel_map_keys(${m});`);
      return out;
    }
    if (e.op === "values") {
      const out = this.temp();
      this.emit(`Vel_List ${out} = vel_map_values(${m});`);
      return out;
    }
    throw new Error(`internal error: unknown collection op ${e.op}`);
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
      case "closure": {
        const temps: { t: string; name: string }[] = [];
        for (const cap of e.captures) {
          const v = this.expr(cap.value);
          const t = this.temp();
          this.emit(`${cType(cap.type)} ${t} = ${v};`);
          temps.push({ t, name: cap.name });
        }
        const target = this.mod.functions.find((f) => f.name === e.fnName);
        const captured = (target?.captures?.length ?? 0) > 0;
        const fnPtr = captured ? cFnName(e.fnName) : wrapName(e.fnName);
        const envSize = e.captures.length === 0 ? "0" : `sizeof(${envName(e.fnName)})`;
        const cl = this.temp();
        this.emit(`Vel_Fn ${cl} = vel_closure_new((void*)${fnPtr}, ${envSize});`);
        if (e.captures.length > 0) {
          for (const item of temps) {
            this.emit(`((${envName(e.fnName)}*)${cl}->env)->c_${item.name} = ${item.t};`);
          }
        }
        return cl;
      }
      case "call_fn": {
        const callee = this.temp();
        const cv = this.expr(e.callee);
        this.emit(`Vel_Fn ${callee} = ${cv};`);
        const argTemps: { t: string; type: IrType }[] = [];
        for (const a of e.args) {
          const at = exprType(a);
          const v = this.expr(a);
          const t = this.temp();
          this.emit(`${cType(at)} ${t} = ${v};`);
          argTemps.push({ t, type: at });
        }
        return this.callClosure(callee, e.fnType, argTemps);
      }
      case "map":
      case "filter":
      case "fold":
        return this.fnBuiltin(e);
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
      case "try": {
        const t = this.temp();
        this.emit(`${cType(e.enumName)} ${t} = ${this.expr(e.expr)};`);
        this.emit(`if (${t}.tag == 1) {`);
        this.indent++;
        const retName = cType(this.fn.returnType).replace(/^Vel_/, "");
        if (e.enumKind === "result") {
          this.emit(`return vel_make_${retName}_Err(${t}.data.v_Err._0);`);
        } else {
          this.emit(`return vel_make_${retName}_None();`);
        }
        this.indent--;
        this.emit("}");
        return e.enumKind === "result" ? `${t}.data.v_Ok._0` : `${t}.data.v_Some._0`;
      }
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
      case "io": {
        const a = e.args.map((x) => this.expr(x));
        switch (e.op) {
          case "read_file": {
            const out = this.temp();
            const err = this.temp();
            const res = this.temp();
            this.emit(`const char* ${out} = NULL;`);
            this.emit(`const char* ${err} = NULL;`);
            this.emit(`${cType(e.type)} ${res};`);
            this.emit(`if (vel_io_try_read_file(${a[0]}, &${out}, &${err})) { ${res} = vel_make_${e.type}_Ok(${out}); } else { ${res} = vel_make_${e.type}_Err(${err}); }`);
            return res;
          }
          case "write_file": {
            const err = this.temp();
            const res = this.temp();
            this.emit(`const char* ${err} = NULL;`);
            this.emit(`${cType(e.type)} ${res};`);
            this.emit(`if (vel_io_try_write_file(${a[0]}, ${a[1]}, 0, &${err})) { ${res} = vel_make_${e.type}_Ok(true); } else { ${res} = vel_make_${e.type}_Err(${err}); }`);
            return res;
          }
          case "append_file":
            this.emit(`vel_io_write_file(${a[0]}, ${a[1]}, 1);`);
            return "((void)0)";
          case "file_exists":
            return `vel_io_file_exists(${a[0]})`;
          case "remove_file":
            this.emit(`vel_io_remove_file(${a[0]});`);
            return "((void)0)";
          case "make_dir":
            this.emit(`vel_io_make_dir(${a[0]});`);
            return "((void)0)";
          case "list_dir":
            return `vel_io_list_dir(${a[0]})`;
          case "args":
            return "vel_io_args()";
          case "env":
            return `vel_io_env(${a[0]})`;
          case "read_line":
            return "vel_io_read_line()";
          case "print":
            this.emit(`vel_io_print(${a[0]});`);
            return "((void)0)";
          case "eprintln":
            this.emit(`vel_io_eprintln(${a[0]});`);
            return "((void)0)";
          default:
            throw new Error(`internal error: unknown io op ${e.op}`);
        }
      }
      case "builtin":
        return this.builtin(e);
      case "collection":
        return this.collection(e);
    }
  }
}

function signature(fn: IrFunction): string {
  const parts: string[] = [];
  if ((fn.captures?.length ?? 0) > 0) parts.push("void*");
  for (const p of fn.params) parts.push(cType(p.type));
  const params = parts.length === 0 ? "void" : parts.join(", ");
  return `static ${cType(fn.returnType)} ${cFnName(fn.name)}(${params})`;
}

interface DeclNode {
  name: string;
  kind: "struct" | "enum";
  deps: string[];
}

/** Order type declarations so every field/payload type is complete before use. */
function orderDecls(mod: IrModule): DeclNode[] {
  const nodes = new Map<string, DeclNode>();
  for (const st of mod.structs) {
    nodes.set(st.name, {
      name: st.name,
      kind: "struct",
      deps: st.fields.map((f) => f.type).filter((t) => mod.structs.some((s) => s.name === t) || mod.enums.some((e) => e.name === t)),
    });
  }
  for (const en of mod.enums) {
    nodes.set(en.name, {
      name: en.name,
      kind: "enum",
      deps: en.variants.flatMap((v) => v.fields).filter((t) => mod.structs.some((s) => s.name === t) || mod.enums.some((e) => e.name === t)),
    });
  }
  const out: DeclNode[] = [];
  const done = new Set<string>();
  const visit = (n: DeclNode): void => {
    if (done.has(n.name)) return;
    done.add(n.name);
    for (const d of n.deps) {
      const dn = nodes.get(d);
      if (dn) visit(dn);
    }
    out.push(n);
  };
  for (const n of nodes.values()) visit(n);
  return out;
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
      case "try":
        visitExpr(e.expr);
        return;
      case "int":
      case "float":
      case "bool":
      case "string":
      case "var":
        return;
      case "io":
        for (const a of e.args) visitExpr(a);
        return;
      case "call":
        for (const a of e.args) visitExpr(a);
        return;
      case "closure":
        for (const c of e.captures) visitExpr(c.value);
        return;
      case "call_fn":
        visitExpr(e.callee);
        for (const a of e.args) visitExpr(a);
        return;
      case "map":
      case "filter":
        visitExpr(e.list);
        visitExpr(e.fn);
        return;
      case "fold":
        visitExpr(e.list);
        visitExpr(e.init);
        visitExpr(e.fn);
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
      case "collection":
        if (e.base) visitExpr(e.base);
        for (const a of e.args) visitExpr(a);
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
  const decls = orderDecls(mod);
  for (const d of decls) {
    if (d.kind === "struct") {
      const st = mod.structs.find((s) => s.name === d.name)!;
      const fields = st.fields.map((f) => `${cType(f.type)} f_${f.name};`).join(" ");
      out.push(`typedef struct Vel_${st.name} { ${fields} } Vel_${st.name};`);
    } else {
      const en = mod.enums.find((e) => e.name === d.name)!;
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
    }
  }
  for (const en of mod.enums) {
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
  for (const fn of mod.functions) {
    if ((fn.captures?.length ?? 0) === 0) continue;
    const fields = fn.captures!.map((c) => `${cType(c.type)} c_${c.name};`).join(" ");
    out.push(`typedef struct ${envName(fn.name)} { ${fields} } ${envName(fn.name)};`);
  }
  out.push("");
  for (const fn of mod.functions) out.push(`${signature(fn)};`);
  for (const fn of mod.functions) {
    if ((fn.captures?.length ?? 0) > 0) continue;
    const parts = ["void* vel_env", ...fn.params.map((p) => `${cType(p.type)} v_${p.name}`)];
    out.push(`static ${cType(fn.returnType)} ${wrapName(fn.name)}(${parts.join(", ")}) {`);
    out.push("    (void)vel_env;");
    const args = fn.params.map((p) => `v_${p.name}`).join(", ");
    if (fn.returnType === "Unit") out.push(`    ${cFnName(fn.name)}(${args});`);
    else out.push(`    return ${cFnName(fn.name)}(${args});`);
    out.push("}");
  }
  out.push("");
  for (const fn of mod.functions) {
    const f = new CFunction(fn, mod);
    f.pushScope();
    const paramDecls: string[] = [];
    if ((fn.captures?.length ?? 0) > 0) paramDecls.push("void* vel_env");
    for (const p of fn.params) {
      paramDecls.push(`${cType(p.type)} ${f.bind(p.name)}`);
    }
    if (fn.captures && fn.captures.length > 0) {
      for (const cap of fn.captures) {
        const cname = f.bind(cap.name);
        f.emit(`${cType(cap.type)} ${cname} = ((${envName(fn.name)}*)vel_env)->c_${cap.name};`);
      }
    }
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
  out.push("int main(int argc, char** argv) {");
  out.push("    vel_io_set_args(argc, argv);");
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
