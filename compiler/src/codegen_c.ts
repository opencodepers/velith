// C99 back end: turns the typed IR into C source that clang (LLVM) or gcc builds.

import { C_RUNTIME } from "./c_runtime.ts";
import { err } from "./diagnostics.ts";
import type { IrBlock, IrExpr, IrFunction, IrMatchArm, IrModule, IrPattern, IrStmt, IrType } from "./ir.ts";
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

function cFnBodyName(name: string): string {
  return cFnName(name) + "_body";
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

function isManaged(t: IrType): boolean {
  return t !== "Int" && t !== "Float" && t !== "Bool" && t !== "Unit";
}

function opsSym(t: IrType): string {
  switch (t) {
    case "Int":
      return "vel_ops_Int";
    case "Float":
      return "vel_ops_Float";
    case "Bool":
      return "vel_ops_Bool";
    case "Unit":
      return "vel_ops_Unit";
    case "String":
      return "vel_ops_String";
    default:
      if (isFnType(t)) return "vel_ops_Fn";
      if (isMapType(t) || isSetType(t)) return "vel_ops_Map";
      if (isListType(t)) return "vel_ops_List";
      return `vel_ops_${cId(t)}`;
  }
}

function cFloat(v: number): string {
  if (Number.isNaN(v)) return "((double)NAN)";
  if (!Number.isFinite(v)) return v > 0 ? "((double)INFINITY)" : "(-(double)INFINITY)";
  let s = String(v);
  if (!/[.eE]/.test(s)) s += ".0";
  return s;
}

class CLiterals {
  private index = new Map<string, number>();
  private values: string[] = [];

  use(value: string): string {
    let n = this.index.get(value);
    if (n === undefined) {
      n = this.values.length;
      this.index.set(value, n);
      this.values.push(value);
    }
    return `vel_lit_${n}.data`;
  }

  emitLines(): string[] {
    return this.values.map((v, i) => `VEL_STATIC_STR(vel_lit_${i}, ${escapeC(v)});`);
  }
}

interface Slot {
  name: string;
  type: IrType;
  active: boolean;
}

interface Val {
  c: string;
  type: IrType;
  slot?: Slot;
}

interface Frame {
  slots: Slot[];
}

/** Enums that take part in a value-recursive enum cycle. In C their payloads are boxed. */
function recursiveEnumNames(mod: IrModule): Set<string> {
  const names = new Set(mod.enums.map((e) => e.name));
  const edges = new Map<string, string[]>();
  for (const en of mod.enums) {
    const out: string[] = [];
    for (const v of en.variants) for (const t of v.fields) if (names.has(t)) out.push(t);
    edges.set(en.name, out);
  }
  const rec = new Set<string>();
  for (const en of mod.enums) {
    const seen = new Set<string>();
    const stack = [...(edges.get(en.name) ?? [])];
    while (stack.length > 0) {
      const n = stack.pop()!;
      if (n === en.name) { rec.add(en.name); break; }
      if (seen.has(n)) continue;
      seen.add(n);
      for (const d of edges.get(n) ?? []) stack.push(d);
    }
  }
  return rec;
}

class CFunction {
  fn: IrFunction;
  mod: IrModule;
  lits: CLiterals;
  lines: string[] = [];
  indent = 0;
  temps = 0;
  nameCounts = new Map<string, number>();
  scopes: Map<string, string>[] = [];
  frames: Frame[] = [];
  loopStack: number[] = [];
  recEnums: Set<string>;

  constructor(fn: IrFunction, mod: IrModule, lits: CLiterals) {
    this.fn = fn;
    this.mod = mod;
    this.lits = lits;
    this.recEnums = recursiveEnumNames(mod);
  }

  emit(line: string): void {
    this.lines.push("    ".repeat(this.indent) + line);
  }

  temp(): string {
    return `vel_t${this.temps++}`;
  }

  pushVarScope(): void {
    this.scopes.push(new Map());
  }

  popVarScope(): void {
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

  pushFrame(): void {
    this.frames.push({ slots: [] });
  }

  addSlot(name: string, type: IrType): Slot | undefined {
    if (!isManaged(type)) return undefined;
    const slot: Slot = { name, type, active: true };
    this.frames[this.frames.length - 1]!.slots.push(slot);
    return slot;
  }

  emitDrop(type: IrType, name: string): void {
    if (!isManaged(type)) return;
    this.emit(`vel_ops_drop(&${opsSym(type)}, &(${name}));`);
  }

  dropVal(v: Val): void {
    if (!v.slot || !v.slot.active) return;
    this.emitDrop(v.slot.type, v.slot.name);
    v.slot.active = false;
  }

  transferVal(v: Val): string {
    if (v.slot && v.slot.active) v.slot.active = false;
    return v.c;
  }

  emitCleanupFrames(keepDepth: number, skip?: Slot): void {
    for (let fi = this.frames.length - 1; fi >= keepDepth; fi--) {
      const frame = this.frames[fi]!;
      for (let si = frame.slots.length - 1; si >= 0; si--) {
        const slot = frame.slots[si]!;
        if (!slot.active || slot === skip) continue;
        this.emitDrop(slot.type, slot.name);
      }
    }
  }

  popFrame(): void {
    const frame = this.frames.pop();
    if (frame) {
      for (let si = frame.slots.length - 1; si >= 0; si--) {
        const slot = frame.slots[si]!;
        if (!slot.active) continue;
        this.emitDrop(slot.type, slot.name);
        slot.active = false;
      }
    }
    this.emit("vel_cycle_maybe_collect();");
  }

  block(b: IrBlock): void {
    this.pushVarScope();
    this.pushFrame();
    for (const s of b.stmts) this.stmt(s);
    this.popFrame();
    this.popVarScope();
  }

  lvalue(e: IrExpr): string {
    if (e.kind === "var") return this.lookup(e.name);
    if (e.kind === "field") return `${this.lvalue(e.base)}.f_${e.field}`;
    throw new Error(`internal error: expression of kind ${e.kind} is not assignable in C`);
  }

  ownedTemp(type: IrType, cExpr: string): Val {
    const name = this.temp();
    this.emit(`${cType(type)} ${name} = ${cExpr};`);
    const slot = this.addSlot(name, type);
    return { c: name, type, slot };
  }

  zeroTemp(type: IrType): Val {
    const name = this.temp();
    this.emit(`${cType(type)} ${name} = ${cZero(type)};`);
    const slot = this.addSlot(name, type);
    return { c: name, type, slot };
  }

  primTemp(type: IrType, cExpr: string): Val {
    const name = this.temp();
    this.emit(`${cType(type)} ${name} = ${cExpr};`);
    return { c: name, type };
  }

  cloneTemp(type: IrType, srcExpr: string): Val {
    const name = this.temp();
    this.emit(`${cType(type)} ${name};`);
    this.emit(`vel_ops_clone(&${opsSym(type)}, &${name}, &(${srcExpr}));`);
    const slot = this.addSlot(name, type);
    return { c: name, type, slot };
  }

  evalArgs(args: IrExpr[]): Val[] {
    return args.map((a) => this.expr(a));
  }

  dropAll(vals: Val[]): void {
    for (const v of vals) this.dropVal(v);
  }

  stmt(s: IrStmt): void {
    switch (s.kind) {
      case "let": {
        const value = this.expr(s.init);
        const cname = this.bind(s.name);
        this.emit(`${cType(s.type)} ${cname} = ${value.c};`);
        if (isManaged(s.type)) {
          if (value.slot && value.slot.active) {
            // Move ownership from the temp slot to the variable slot.
            value.slot.active = false;
            const slot: Slot = { name: cname, type: s.type, active: true };
            this.frames[this.frames.length - 1]!.slots.push(slot);
          } else {
            const slot: Slot = { name: cname, type: s.type, active: true };
            this.frames[this.frames.length - 1]!.slots.push(slot);
          }
        }
        return;
      }
      case "assign": {
        const cname = this.lookup(s.name);
        const value = this.expr(s.value);
        if (isManaged(s.type)) {
          this.emitDrop(s.type, cname);
          this.emit(`${cname} = ${value.c};`);
          this.transferVal(value);
        } else {
          this.emit(`${cname} = ${value.c};`);
        }
        return;
      }
      case "field_assign": {
        const left = this.lvalue(s.target);
        const value = this.expr(s.value);
        if (isManaged(s.fieldType)) {
          this.emitDrop(s.fieldType, left);
          this.emit(`${left} = ${value.c};`);
          this.transferVal(value);
        } else {
          this.emit(`${left} = ${value.c};`);
        }
        return;
      }
      case "if": {
        this.pushFrame();
        const cond = this.expr(s.cond);
        const ctmp = this.temp();
        this.emit(`bool ${ctmp} = ${cond.c};`);
        this.dropVal(cond);
        this.popFrame();
        this.emit(`if (${ctmp}) {`);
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
        this.pushFrame();
        const cond = this.expr(s.cond);
        const ctmp = this.temp();
        this.emit(`bool ${ctmp} = ${cond.c};`);
        this.dropVal(cond);
        this.popFrame();
        this.emit(`if (!${ctmp}) { break; }`);
        const target = this.frames.length;
        this.loopStack.push(target);
        this.block(s.body);
        this.loopStack.pop();
        this.indent--;
        this.emit("}");
        return;
      }
      case "for": {
        const listVal = this.expr(s.iterable);
        const iVar = this.temp();
        this.emit(`for (int64_t ${iVar} = 0; ${iVar} < vel_list_len(${listVal.c}); ${iVar}++) {`);
        this.indent++;
        const target = this.frames.length;
        this.loopStack.push(target);
        this.pushVarScope();
        this.pushFrame();
        const cname = this.bind(s.varName);
        this.emit(`${cType(s.varType)} ${cname} = *(((${cType(s.varType)}*)vel_list_at(${listVal.c}, ${iVar})));`);
        for (const st of s.body.stmts) this.stmt(st);
        this.popFrame();
        this.popVarScope();
        this.loopStack.pop();
        this.indent--;
        this.emit("}");
        this.dropVal(listVal);
        return;
      }
      case "return": {
        let retVal: Val | undefined;
        if (s.value !== null) {
          retVal = this.expr(s.value);
        }
        if (retVal) this.transferVal(retVal);
        this.emitCleanupFrames(0);
        this.emit("vel_cycle_maybe_collect();");
        if (s.value === null || s.valueType === "Unit") {
          this.emit("return;");
        } else {
          this.emit(`return ${retVal!.c};`);
        }
        return;
      }
      case "break": {
        const target = this.loopStack[this.loopStack.length - 1];
        if (target !== undefined) this.emitCleanupFrames(target);
        this.emit("break;");
        return;
      }
      case "continue": {
        const target = this.loopStack[this.loopStack.length - 1];
        if (target !== undefined) this.emitCleanupFrames(target);
        this.emit("continue;");
        return;
      }
      case "expr":
        this.dropVal(this.expr(s.expr));
        return;
    }
  }

  binary(e: Extract<IrExpr, { kind: "binary" }>): Val {
    const op = e.op;
    if (op === "&&" || op === "||") {
      const left = this.expr(e.left);
      const t = this.temp();
      this.emit(`bool ${t} = ${left.c};`);
      this.dropVal(left);
      this.emit(`if (${op === "&&" ? t : `!${t}`}) {`);
      this.indent++;
      this.pushFrame();
      const right = this.expr(e.right);
      this.emit(`${t} = ${right.c};`);
      this.dropVal(right);
      this.popFrame();
      this.indent--;
      this.emit("}");
      return { c: t, type: "Bool" };
    }
    const left = this.expr(e.left);
    const right = this.expr(e.right);
    if (e.operandType === "String" && op === "+") {
      const res = this.ownedTemp("String", `vel_str_concat(${left.c}, ${right.c})`);
      this.dropVal(left);
      this.dropVal(right);
      return res;
    }
    if (e.operandType === "String" && (op === "==" || op === "!=")) {
      const t = this.temp();
      this.emit(`bool ${t} = (strcmp(${left.c}, ${right.c}) ${op} 0);`);
      this.dropVal(left);
      this.dropVal(right);
      return { c: t, type: "Bool" };
    }
    this.dropVal(left);
    this.dropVal(right);
    if (e.operandType === "Int" && (op === "+" || op === "-" || op === "*" || op === "/" || op === "%")) {
      const fn = op === "+" ? "vel_iadd" : op === "-" ? "vel_isub" : op === "*" ? "vel_imul" : op === "/" ? "vel_idiv" : "vel_irem";
      return this.primTemp("Int", `${fn}(${left.c}, ${right.c}, ${e.pos.line}LL, ${escapeC(e.pos.file)})`);
    }
    return { c: `(${left.c} ${op} ${right.c})`, type: e.type };
  }

  private cEnumFields(type: IrType, variantName: string): IrType[] {
    const en = this.mod.enums.find((x) => x.name === type);
    const v = en?.variants.find((x) => x.name === variantName);
    if (!v) throw new Error(`internal error: cannot find variant ${type}::${variantName}`);
    return v.fields;
  }

  private cFieldExpr(base: string, variantName: string, k: number, fieldType: IrType): string {
    const raw = `(${base}).data.v_${variantName}._${k}`;
    return this.recEnums.has(fieldType) ? `(*(${raw}))` : raw;
  }

  private cPatternTest(p: IrPattern, base: string): string {
    if (p.kind === "wildcard" || p.kind === "binding") return "true";
    const fields = this.cEnumFields(p.type, p.variant);
    const parts = [`(${base}).tag == ${p.variantIndex}`];
    for (let k = 0; k < p.fields.length; k++) {
      const f = p.fields[k]!;
      if (f.kind !== "variant") continue;
      const ft = fields[k]!;
      parts.push(this.cPatternTest(f, this.cFieldExpr(base, p.variant, k, ft)));
    }
    return `(${parts.join(" && ")})`;
  }

  private cPatternBindings(p: IrPattern, base: string, out: { name: string; type: IrType; expr: string }[]): void {
    if (p.kind === "wildcard") return;
    if (p.kind === "binding") {
      out.push({ name: p.name, type: p.type, expr: base });
      return;
    }
    const fields = this.cEnumFields(p.type, p.variant);
    for (let k = 0; k < p.fields.length; k++) {
      const ft = fields[k]!;
      this.cPatternBindings(p.fields[k]!, this.cFieldExpr(base, p.variant, k, ft), out);
    }
  }

  match(e: Extract<IrExpr, { kind: "match" }>): Val {
    const scrut = this.expr(e.scrutinee);
    let res: Val | null = null;
    if (e.type !== "Unit") {
      res = isManaged(e.type) ? this.zeroTemp(e.type) : this.primTemp(e.type, cZero(e.type));
    }
    const matched = this.temp();
    this.emit(`bool ${matched} = false;`);
    for (const arm of e.arms) {
      const test = this.cPatternTest(arm.pattern, scrut.c);
      this.emit(`if (!${matched} && ${test}) {`);
      this.indent++;
      this.pushVarScope();
      const binds: { name: string; type: IrType; expr: string }[] = [];
      this.cPatternBindings(arm.pattern, scrut.c, binds);
      for (const b of binds) {
        if (b.name === "_") continue;
        const cname = this.bind(b.name);
        this.emit(`${cType(b.type)} ${cname} = ${b.expr};`);
      }
      if (arm.guard) {
        this.pushFrame();
        const cond = this.expr(arm.guard);
        const g = this.temp();
        this.emit(`bool ${g} = ${cond.c};`);
        this.dropVal(cond);
        this.popFrame();
        this.emit(`if (${g}) {`);
        this.indent++;
        this.pushFrame();
        const val = this.expr(arm.body);
        if (res !== null) {
          this.emit(`${res.c} = ${val.c};`);
          this.transferVal(val);
        } else {
          this.dropVal(val);
        }
        this.popFrame();
        this.emit(`${matched} = true;`);
        this.indent--;
        this.emit("}");
      } else {
        this.pushFrame();
        const val = this.expr(arm.body);
        if (res !== null) {
          this.emit(`${res.c} = ${val.c};`);
          this.transferVal(val);
        } else {
          this.dropVal(val);
        }
        this.popFrame();
        this.emit(`${matched} = true;`);
      }
      this.popVarScope();
      this.indent--;
      this.emit("}");
    }
    this.emit(`if (!${matched}) { vel_panic("no match arm matched"); }`);
    this.dropVal(scrut);
    return res ?? { c: "((void)0)", type: "Unit" };
  }

  ifExpr(e: Extract<IrExpr, { kind: "if_expr" }>): Val {
    const cond = this.expr(e.cond);
    const ctmp = this.temp();
    this.emit(`bool ${ctmp} = ${cond.c};`);
    this.dropVal(cond);
    let res: Val | null = null;
    if (e.type !== "Unit") {
      res = isManaged(e.type) ? this.zeroTemp(e.type) : this.primTemp(e.type, cZero(e.type));
    }
    this.emit(`if (${ctmp}) {`);
    this.indent++;
    this.pushFrame();
    const thenVal = this.expr(e.thenExpr);
    if (res !== null) {
      this.emit(`${res.c} = ${thenVal.c};`);
      this.transferVal(thenVal);
    } else {
      this.dropVal(thenVal);
    }
    this.popFrame();
    this.indent--;
    this.emit("} else {");
    this.indent++;
    this.pushFrame();
    const elseVal = this.expr(e.elseExpr);
    if (res !== null) {
      this.emit(`${res.c} = ${elseVal.c};`);
      this.transferVal(elseVal);
    } else {
      this.dropVal(elseVal);
    }
    this.popFrame();
    this.indent--;
    this.emit("}");
    return res ?? { c: "((void)0)", type: "Unit" };
  }

  /** A named function with no captured variables needs no heap closure box. */
  inlineNamedClosure(e: IrExpr): Extract<IrExpr, { kind: "closure" }> | null {
    if (e.kind !== "closure" || e.captures.length > 0) return null;
    const target = this.mod.functions.find((f) => f.name === e.fnName);
    if ((target?.captures?.length ?? 0) > 0) return null;
    return e;
  }

  callNamedRaw(fnName: string, fnType: IrType, argExprs: string[]): Val {
    const { ret } = parseFnType(fnType);
    const call = `${wrapName(fnName)}(NULL${argExprs.map((a) => `, ${a}`).join("")})`;
    if (ret === "Unit") {
      this.emit(`${call};`);
      return { c: "((void)0)", type: "Unit" };
    }
    const name = this.temp();
    this.emit(`${cType(ret)} ${name} = ${call};`);
    if (isManaged(ret)) {
      const slot = this.addSlot(name, ret);
      return { c: name, type: ret, slot };
    }
    return { c: name, type: ret };
  }

  callClosureRaw(fnVal: Val, fnType: IrType, argExprs: string[]): Val {
    const { ret } = parseFnType(fnType);
    const ptr = closureFnPtrType(fnType);
    const call = `((${ptr})${fnVal.c}->fn)(${fnVal.c}->env${argExprs.map((a) => `, ${a}`).join("")})`;
    if (ret === "Unit") {
      this.emit(`${call};`);
      return { c: "((void)0)", type: "Unit" };
    }
    const name = this.temp();
    this.emit(`${cType(ret)} ${name} = ${call};`);
    if (isManaged(ret)) {
      const slot = this.addSlot(name, ret);
      return { c: name, type: ret, slot };
    }
    return { c: name, type: ret };
  }

  fnBuiltin(e: Extract<IrExpr, { kind: "map" | "filter" | "fold" }>): Val {
    const listVal = this.expr(e.list);
    const fnVal = this.expr(e.fn);
    const i = this.temp();
    if (e.kind === "map") {
      const out = this.ownedTemp(`List<${e.outType}>`, `vel_list_new(&${opsSym(e.outType)})`);
      this.emit(`for (int64_t ${i} = 0; ${i} < vel_list_len(${listVal.c}); ${i}++) {`);
      this.indent++;
      this.pushFrame();
      const argExpr = `*(((${cType(e.elemType)}*)vel_list_at(${listVal.c}, ${i})))`;
      const mapped = this.callClosureRaw(fnVal, e.fnType, [argExpr]);
      const item = this.temp();
      this.emit(`${cType(e.outType)} ${item} = ${mapped.c};`);
      this.transferVal(mapped);
      this.emit(`vel_list_push(${out.c}, &${item});`);
      this.popFrame();
      this.indent--;
      this.emit("}");
      this.dropVal(listVal);
      this.dropVal(fnVal);
      return out;
    }
    if (e.kind === "filter") {
      const out = this.ownedTemp(`List<${e.elemType}>`, `vel_list_new(&${opsSym(e.elemType)})`);
      this.emit(`for (int64_t ${i} = 0; ${i} < vel_list_len(${listVal.c}); ${i}++) {`);
      this.indent++;
      this.pushFrame();
      const elemExpr = `*(((${cType(e.elemType)}*)vel_list_at(${listVal.c}, ${i})))`;
      const keep = this.callClosureRaw(fnVal, e.fnType, [elemExpr]);
      this.emit(`if (${keep.c}) {`);
      this.indent++;
      this.emit(`vel_list_push_clone(${out.c}, vel_list_at(${listVal.c}, ${i}));`);
      this.indent--;
      this.emit("}");
      this.dropVal(keep);
      this.popFrame();
      this.indent--;
      this.emit("}");
      this.dropVal(listVal);
      this.dropVal(fnVal);
      return out;
    }
    const initVal = this.expr(e.init);
    const accName = this.temp();
    this.emit(`${cType(e.accType)} ${accName} = ${initVal.c};`);
    const accSlot = this.addSlot(accName, e.accType);
    this.transferVal(initVal);
    const acc: Val = { c: accName, type: e.accType, slot: accSlot };
    this.emit(`for (int64_t ${i} = 0; ${i} < vel_list_len(${listVal.c}); ${i}++) {`);
    this.indent++;
    this.pushFrame();
    const elemExpr = `*(((${cType(e.elemType)}*)vel_list_at(${listVal.c}, ${i})))`;
    const next = this.callClosureRaw(fnVal, e.fnType, [acc.c, elemExpr]);
    if (isManaged(e.accType)) {
      this.emitDrop(e.accType, acc.c);
      this.emit(`${acc.c} = ${next.c};`);
      this.transferVal(next);
    } else {
      this.emit(`${acc.c} = ${next.c};`);
    }
    this.popFrame();
    this.indent--;
    this.emit("}");
    this.dropVal(listVal);
    this.dropVal(fnVal);
    return acc;
  }

  extendedBuiltin(e: Extract<IrExpr, { kind: "builtin" }>): Val | null {
    const name = e.name;
    const args = e.args;
    const strResult = (call: string, vals: Val[]): Val => {
      const res = this.ownedTemp("String", call);
      this.dropAll(vals);
      return res;
    };
    const listResult = (listType: IrType, call: string, vals: Val[]): Val => {
      const res = this.ownedTemp(listType, call);
      this.dropAll(vals);
      return res;
    };
    const primCall = (type: IrType, call: string, vals: Val[]): Val => {
      const res = this.primTemp(type, call);
      this.dropAll(vals);
      return res;
    };
    if (name.startsWith("math.")) {
      const op = name.slice(5);
      const at = e.argTypes[0] ?? "Float";
      const vals = this.evalArgs(args);
      if (op === "abs") {
        if (at === "Float") return primCall("Float", `fabs(${vals[0]!.c})`, vals);
        const res = this.primTemp("Int", `((${vals[0]!.c}) < 0 ? -(${vals[0]!.c}) : (${vals[0]!.c}))`);
        this.dropAll(vals);
        return res;
      }
      if (op === "min" || op === "max") {
        const ct = at === "Float" ? "double" : "int64_t";
        const ta = this.temp();
        const tb = this.temp();
        this.emit(`${ct} ${ta} = ${vals[0]!.c};`);
        this.emit(`${ct} ${tb} = ${vals[1]!.c};`);
        this.dropAll(vals);
        return { c: op === "min" ? `(${ta} < ${tb} ? ${ta} : ${tb})` : `(${ta} > ${tb} ? ${ta} : ${tb})`, type: e.type };
      }
      if (op === "sign") {
        const ct = at === "Float" ? "double" : "int64_t";
        const zero = at === "Float" ? "0.0" : "0";
        const one = at === "Float" ? "1.0" : "1";
        const tx = this.temp();
        this.emit(`${ct} ${tx} = ${vals[0]!.c};`);
        this.dropAll(vals);
        return this.primTemp(e.type, `(${tx} > ${zero} ? ${one} : (${tx} < ${zero} ? -${one} : ${zero}))`);
      }
      if (op === "clamp") {
        const ct = at === "Float" ? "double" : "int64_t";
        const tx = this.temp();
        const tl = this.temp();
        const th = this.temp();
        this.emit(`${ct} ${tx} = ${vals[0]!.c};`);
        this.emit(`${ct} ${tl} = ${vals[1]!.c};`);
        this.emit(`${ct} ${th} = ${vals[2]!.c};`);
        this.dropAll(vals);
        return this.primTemp(e.type, `(${tx} < ${tl} ? ${tl} : (${tx} > ${th} ? ${th} : ${tx}))`);
      }
      const cfn: Record<string, string> = {
        sqrt: "sqrt",
        pow: "pow",
        exp: "exp",
        log: "log",
        log10: "log10",
        sin: "sin",
        cos: "cos",
        tan: "tan",
        floor: "floor",
        ceil: "ceil",
        round: "round",
        trunc: "trunc",
        hypot: "hypot",
      };
      const fn = cfn[op];
      if (fn) return primCall("Float", `${fn}(${vals.map((v) => v.c).join(", ")})`, vals);
      this.dropAll(vals);
      return null;
    }
    if (name === "__crypto__random_bytes") {
      const vals = this.evalArgs(args);
      const out = this.temp();
      const errv = this.temp();
      const ok = this.temp();
      this.emit(`const char* ${errv} = NULL;`);
      this.emit(`bool ${ok} = false;`);
      this.emit(`Vel_List ${out} = vel_crypto_random_bytes(${vals[0]!.c}, &${ok}, &${errv});`);
      this.dropAll(vals);
      const res = this.zeroTemp(e.type);
      this.emit(`if (${ok}) { ${res.c} = vel_make_${e.type}_Ok(${out}); } else { ${res.c} = vel_make_${e.type}_Err(${errv}); }`);
      return res;
    }
    if (name === "__crypto__pbkdf2_hmac_sha256_native") {
      const vals = this.evalArgs(args);
      const out = this.temp();
      const errv = this.temp();
      const ok = this.temp();
      this.emit(`const char* ${errv} = NULL;`);
      this.emit(`bool ${ok} = false;`);
      this.emit(`Vel_List ${out} = vel_crypto_pbkdf2_hmac_sha256(${vals[0]!.c}, ${vals[1]!.c}, ${vals[2]!.c}, ${vals[3]!.c}, &${ok}, &${errv});`);
      this.dropAll(vals);
      const res = this.zeroTemp(e.type);
      this.emit(`if (${ok}) { ${res.c} = vel_make_${e.type}_Ok(${out}); } else { ${res.c} = vel_make_${e.type}_Err(${errv}); }`);
      return res;
    }
    if (name === "__crypto__argon2_native") {
      const vals = this.evalArgs(args);
      const out = this.temp();
      const errv = this.temp();
      const ok = this.temp();
      this.emit(`const char* ${errv} = NULL;`);
      this.emit(`bool ${ok} = false;`);
      this.emit(`Vel_List ${out} = vel_crypto_argon2_native(${vals[0]!.c}, ${vals[1]!.c}, ${vals[2]!.c}, ${vals[3]!.c}, ${vals[4]!.c}, ${vals[5]!.c}, ${vals[6]!.c}, ${vals[7]!.c}, ${vals[8]!.c}, &${ok}, &${errv});`);
      this.dropAll(vals);
      const res = this.zeroTemp(e.type);
      this.emit(`if (${ok}) { ${res.c} = vel_make_${e.type}_Ok(${out}); } else { ${res.c} = vel_make_${e.type}_Err(${errv}); }`);
      return res;
    }
    if (name === "__time__now_ms" || name === "__time__now_secs") {
      return this.primTemp("Int", name === "__time__now_ms" ? "vel_time_now_ms()" : "vel_time_now_secs()");
    }
    if (name === "__time__sleep_ms") {
      const arg = this.expr(args[0]!);
      this.emit(`vel_time_sleep_ms(${arg.c});`);
      this.dropVal(arg);
      return { c: "((void)0)", type: "Unit" };
    }
    if (name.startsWith("__net__")) {
      const op = name.slice("__net__".length);
      const vals = this.evalArgs(args);
      if (op === "connect" || op === "connect_timeout" || op === "listen" || op === "accept") {
        const out = this.temp();
        const errv = this.temp();
        const ok = this.temp();
        this.emit(`int64_t ${out} = 0;`);
        this.emit(`const char* ${errv} = NULL;`);
        let call: string;
        if (op === "connect") call = `vel_net_connect(${vals[0]!.c}, ${vals[1]!.c}, &${out}, &${errv})`;
        else if (op === "connect_timeout") call = `vel_net_connect_timeout(${vals[0]!.c}, ${vals[1]!.c}, ${vals[2]!.c}, &${out}, &${errv})`;
        else if (op === "listen") call = `vel_net_listen(${vals[0]!.c}, ${vals[1]!.c}, &${out}, &${errv})`;
        else call = `vel_net_accept(${vals[0]!.c}, &${out}, &${errv})`;
        this.emit(`bool ${ok} = ${call};`);
        this.dropAll(vals);
        const res = this.zeroTemp(e.type);
        this.emit(`if (${ok}) { ${res.c} = vel_make_${e.type}_Ok(${out}); } else { ${res.c} = vel_make_${e.type}_Err(${errv}); }`);
        return res;
      }
      if (op === "peer_addr") {
        const out = this.temp();
        const errv = this.temp();
        const ok = this.temp();
        this.emit(`const char* ${out} = NULL;`);
        this.emit(`const char* ${errv} = NULL;`);
        this.emit(`bool ${ok} = vel_net_peer_addr(${vals[0]!.c}, &${out}, &${errv});`);
        this.dropAll(vals);
        const res = this.zeroTemp(e.type);
        this.emit(`if (${ok}) { ${res.c} = vel_make_${e.type}_Ok(${out}); } else { ${res.c} = vel_make_${e.type}_Err(${errv}); }`);
        return res;
      }
      if (op === "read") {
        const out = this.temp();
        const errv = this.temp();
        const ok = this.temp();
        this.emit(`const char* ${out} = NULL;`);
        this.emit(`const char* ${errv} = NULL;`);
        this.emit(`bool ${ok} = vel_net_read(${vals[0]!.c}, ${vals[1]!.c}, &${out}, &${errv});`);
        this.dropAll(vals);
        const res = this.zeroTemp(e.type);
        this.emit(`if (${ok}) { ${res.c} = vel_make_${e.type}_Ok(${out}); } else { ${res.c} = vel_make_${e.type}_Err(${errv}); }`);
        return res;
      }
      if (op === "read_bytes") {
        const out = this.temp();
        const errv = this.temp();
        const ok = this.temp();
        this.emit(`Vel_List ${out} = NULL;`);
        this.emit(`const char* ${errv} = NULL;`);
        this.emit(`bool ${ok} = vel_net_read_bytes(${vals[0]!.c}, ${vals[1]!.c}, &${out}, &${errv});`);
        this.dropAll(vals);
        const res = this.zeroTemp(e.type);
        this.emit(`if (${ok}) { ${res.c} = vel_make_${e.type}_Ok(${out}); } else { ${res.c} = vel_make_${e.type}_Err(${errv}); }`);
        return res;
      }
      if (op === "write_all_bytes") {
        const out = this.temp();
        const errv = this.temp();
        const ok = this.temp();
        this.emit(`int64_t ${out} = 0;`);
        this.emit(`const char* ${errv} = NULL;`);
        this.emit(`bool ${ok} = vel_net_write_all_bytes(${vals[0]!.c}, ${vals[1]!.c}, &${out}, &${errv});`);
        this.dropAll(vals);
        const res = this.zeroTemp(e.type);
        this.emit(`if (${ok}) { ${res.c} = vel_make_${e.type}_Ok(${out}); } else { ${res.c} = vel_make_${e.type}_Err(${errv}); }`);
        return res;
      }
      if (op === "try_write_bytes") {
        const out = this.temp();
        const errv = this.temp();
        const ok = this.temp();
        this.emit(`int64_t ${out} = 0;`);
        this.emit(`const char* ${errv} = NULL;`);
        this.emit(`bool ${ok} = vel_net_try_write_bytes(${vals[0]!.c}, ${vals[1]!.c}, &${out}, &${errv});`);
        this.dropAll(vals);
        const res = this.zeroTemp(e.type);
        this.emit(`if (${ok}) { ${res.c} = vel_make_${e.type}_Ok(${out}); } else { ${res.c} = vel_make_${e.type}_Err(${errv}); }`);
        return res;
      }
      if (op === "write" || op === "write_all") {
        const out = this.temp();
        const errv = this.temp();
        const ok = this.temp();
        const fn = op === "write" ? "vel_net_write" : "vel_net_write_all";
        this.emit(`int64_t ${out} = 0;`);
        this.emit(`const char* ${errv} = NULL;`);
        this.emit(`bool ${ok} = ${fn}(${vals[0]!.c}, ${vals[1]!.c}, &${out}, &${errv});`);
        this.dropAll(vals);
        const res = this.zeroTemp(e.type);
        this.emit(`if (${ok}) { ${res.c} = vel_make_${e.type}_Ok(${out}); } else { ${res.c} = vel_make_${e.type}_Err(${errv}); }`);
        return res;
      }
      if (op === "set_timeout") {
        const errv = this.temp();
        const ok = this.temp();
        this.emit(`const char* ${errv} = NULL;`);
        this.emit(`bool ${ok} = vel_net_set_timeout(${vals[0]!.c}, ${vals[1]!.c}, &${errv});`);
        this.dropAll(vals);
        const res = this.zeroTemp(e.type);
        this.emit(`if (${ok}) { ${res.c} = vel_make_${e.type}_Ok(true); } else { ${res.c} = vel_make_${e.type}_Err(${errv}); }`);
        return res;
      }
      if (op === "poll" || op === "poll_write") {
        const out = this.temp();
        const errv = this.temp();
        const ok = this.temp();
        const fn = op === "poll" ? "vel_net_poll_list" : "vel_net_poll_write_list";
        this.emit(`const char* ${errv} = NULL;`);
        this.emit(`bool ${ok} = false;`);
        this.emit(`Vel_List ${out} = ${fn}(${vals[0]!.c}, ${vals[1]!.c}, &${ok}, &${errv});`);
        this.dropAll(vals);
        const res = this.zeroTemp(e.type);
        this.emit(`if (${ok}) { ${res.c} = vel_make_${e.type}_Ok(${out}); } else { ${res.c} = vel_make_${e.type}_Err(${errv}); }`);
        return res;
      }
      if (op === "close") {
        const errv = this.temp();
        const ok = this.temp();
        this.emit(`const char* ${errv} = NULL;`);
        this.emit(`bool ${ok} = vel_net_close(${vals[0]!.c}, &${errv});`);
        this.dropAll(vals);
        const res = this.zeroTemp(e.type);
        this.emit(`if (${ok}) { ${res.c} = vel_make_${e.type}_Ok(true); } else { ${res.c} = vel_make_${e.type}_Err(${errv}); }`);
        return res;
      }
      if (op === "interrupted") {
        return this.primTemp("Bool", "vel_net_interrupted()");
      }
      this.dropAll(vals);
      throw new Error(`internal error: unknown net op ${op}`);
    }
    switch (name) {
      case "split": {
        const vals = this.evalArgs(args);
        return listResult(exprType(e), `vel_str_split(${vals[0]!.c}, ${vals[1]!.c})`, vals);
      }
      case "join": {
        const vals = this.evalArgs(args);
        return strResult(`vel_str_join(${vals[0]!.c}, ${vals[1]!.c})`, vals);
      }
      case "trim":
      case "upper":
      case "lower": {
        const vals = this.evalArgs(args);
        const fn = name === "trim" ? "vel_str_trim" : name === "upper" ? "vel_str_upper" : "vel_str_lower";
        return strResult(`${fn}(${vals[0]!.c})`, vals);
      }
      case "replace": {
        const vals = this.evalArgs(args);
        return strResult(`vel_str_replace(${vals[0]!.c}, ${vals[1]!.c}, ${vals[2]!.c})`, vals);
      }
      case "starts_with":
      case "ends_with": {
        const vals = this.evalArgs(args);
        const fn = name === "starts_with" ? "vel_str_starts_with" : "vel_str_ends_with";
        return primCall("Bool", `${fn}(${vals[0]!.c}, ${vals[1]!.c})`, vals);
      }
      case "contains":
      case "index_of": {
        if (exprType(args[0]!) === "String") {
          const vals = this.evalArgs(args);
          if (name === "contains") return primCall("Bool", `vel_str_contains(${vals[0]!.c}, ${vals[1]!.c})`, vals);
          return primCall("Int", `vel_str_index_of(${vals[0]!.c}, ${vals[1]!.c})`, vals);
        }
        const listVal = this.expr(args[0]!);
        const val = this.expr(args[1]!);
        const elem = listElemType(exprType(args[0]!))!;
        const et = elem === "IntLit" ? "Int" : elem;
        const vtmp = this.temp();
        this.emit(`${cType(et)} ${vtmp} = ${val.c};`);
        const kind = et === "Int" ? 0 : et === "Float" ? 1 : et === "Bool" ? 2 : 3;
        const idx = this.temp();
        this.emit(`int64_t ${idx} = vel_list_index_of_kind(${listVal.c}, &${vtmp}, ${kind});`);
        this.dropVal(listVal);
        this.dropVal(val);
        return name === "contains" ? { c: `(${idx} >= 0)`, type: "Bool" } : { c: idx, type: "Int" };
      }
      case "from_int": {
        const vals = this.evalArgs(args);
        return strResult(`vel_str_i64(${vals[0]!.c})`, vals);
      }
      case "from_float": {
        const vals = this.evalArgs(args);
        return strResult(`vel_str_f64(${vals[0]!.c})`, vals);
      }
      case "from_codepoint": {
        const vals = this.evalArgs(args);
        return strResult(`vel_from_codepoint(${vals[0]!.c})`, vals);
      }
      case "char_at": {
        const vals = this.evalArgs(args);
        return strResult(`vel_str_char_at(${vals[0]!.c}, ${vals[1]!.c})`, vals);
      }
      case "byte_at": {
        const vals = this.evalArgs(args);
        const res = this.primTemp("Int", `vel_str_byte_at(${vals[0]!.c}, ${vals[1]!.c})`);
        this.dropAll(vals);
        return res;
      }
      case "slice": {
        const first = exprType(args[0]!);
        const vals = this.evalArgs(args);
        if (first === "String") return strResult(`vel_str_slice(${vals[0]!.c}, ${vals[1]!.c}, ${vals[2]!.c})`, vals);
        return listResult(exprType(e), `vel_list_slice(${vals[0]!.c}, ${vals[1]!.c}, ${vals[2]!.c})`, vals);
      }
      case "pop": {
        const listVal = this.expr(args[0]!);
        const elemType = listElemType(exprType(args[0]!))!;
        const out = this.temp();
        this.emit(`${cType(elemType)} ${out} = ${cZero(elemType)};`);
        this.emit(`vel_list_pop(${listVal.c}, &${out});`);
        this.dropVal(listVal);
        const slot = this.addSlot(out, elemType);
        return { c: out, type: elemType, slot };
      }
      case "insert": {
        const listVal = this.expr(args[0]!);
        const index = this.expr(args[1]!);
        const value = this.expr(args[2]!);
        const elemType = listElemType(exprType(args[0]!))!;
        const item = this.temp();
        this.emit(`${cType(elemType)} ${item} = ${value.c};`);
        this.transferVal(value);
        this.emit(`vel_list_insert(${listVal.c}, ${index.c}, &${item});`);
        this.dropVal(listVal);
        this.dropVal(index);
        return { c: "((void)0)", type: "Unit" };
      }
      case "remove_at": {
        const listVal = this.expr(args[0]!);
        const index = this.expr(args[1]!);
        const elemType = listElemType(exprType(args[0]!))!;
        const out = this.temp();
        this.emit(`${cType(elemType)} ${out} = ${cZero(elemType)};`);
        this.emit(`vel_list_remove_at(${listVal.c}, ${index.c}, &${out});`);
        this.dropVal(listVal);
        this.dropVal(index);
        const slot = this.addSlot(out, elemType);
        return { c: out, type: elemType, slot };
      }
      case "reverse":
      case "sort": {
        const listVal = this.expr(args[0]!);
        if (name === "reverse") {
          const res = this.ownedTemp(exprType(e), `vel_list_reverse(${listVal.c})`);
          this.dropVal(listVal);
          return res;
        }
        const elem = listElemType(exprType(args[0]!))!;
        const kind = elem === "Int" || elem === "IntLit" ? 0 : elem === "Float" ? 1 : 2;
        const res = this.ownedTemp(exprType(e), `vel_list_sorted(${listVal.c}, ${kind})`);
        this.dropVal(listVal);
        return res;
      }
      case "find": {
        const listVal = this.expr(args[0]!);
        const fnVal = this.expr(args[1]!);
        const elemType = listElemType(exprType(args[0]!))!;
        const fnType = exprType(args[1]!);
        const idx = this.temp();
        this.emit(`int64_t ${idx} = -1;`);
        const i = this.temp();
        this.emit(`for (int64_t ${i} = 0; ${i} < vel_list_len(${listVal.c}); ${i}++) {`);
        this.indent++;
        this.pushFrame();
        const elemExpr = `*(((${cType(elemType)}*)vel_list_at(${listVal.c}, ${i})))`;
        const ok = this.callClosureRaw(fnVal, fnType, [elemExpr]);
        this.emit(`if (${ok.c}) { ${idx} = ${i}; break; }`);
        this.dropVal(ok);
        this.popFrame();
        this.indent--;
        this.emit("}");
        this.dropVal(fnVal);
        this.dropVal(listVal);
        return { c: idx, type: "Int" };
      }
      case "sort_by": {
        const listVal = this.expr(args[0]!);
        const fnVal = this.expr(args[1]!);
        const elemType = listElemType(exprType(args[0]!))!;
        const fnType = exprType(args[1]!);
        const out = this.ownedTemp(exprType(e), `vel_list_copy(${listVal.c})`);
        const ct = cType(elemType);
        const n = this.temp();
        this.emit(`int64_t ${n} = vel_list_len(${out.c});`);
        this.emit(`if (${n} > 1) {`);
        this.indent++;
        this.pushFrame();
        const es = this.temp();
        this.emit(`size_t ${es} = (size_t)${out.c}->elem_size;`);
        const buf = this.temp();
        this.emit(`char* ${buf} = (char*)VEL_ALLOC(${es} * (size_t)${n});`);
        this.emit(`if (!${buf}) vel_oom();`);
        const width = this.temp();
        this.emit(`for (int64_t ${width} = 1; ${width} < ${n}; ${width} *= 2) {`);
        this.indent++;
        this.pushFrame();
        const start = this.temp();
        this.emit(`for (int64_t ${start} = 0; ${start} < ${n}; ${start} += ${width} * 2) {`);
        this.indent++;
        this.pushFrame();
        const mid = this.temp();
        const end = this.temp();
        const i = this.temp();
        const j = this.temp();
        const k = this.temp();
        this.emit(`int64_t ${mid} = ${start} + ${width}; if (${mid} > ${n}) ${mid} = ${n};`);
        this.emit(`int64_t ${end} = ${start} + ${width} * 2; if (${end} > ${n}) ${end} = ${n};`);
        this.emit(`int64_t ${i} = ${start};`);
        this.emit(`int64_t ${j} = ${mid};`);
        this.emit(`int64_t ${k} = ${start};`);
        this.emit(`while (${i} < ${mid} && ${j} < ${end}) {`);
        this.indent++;
        this.pushFrame();
        const right = `*(((${ct}*)vel_list_at(${out.c}, ${j})))`;
        const left = `*(((${ct}*)vel_list_at(${out.c}, ${i})))`;
        const less = this.callClosureRaw(fnVal, fnType, [right, left]);
        this.emit(`if (${less.c}) {`);
        this.indent++;
        this.emit(`memcpy(${buf} + ${k} * (int64_t)${es}, (char*)vel_list_at(${out.c}, ${j}), ${es});`);
        this.emit(`${j}++;`);
        this.indent--;
        this.emit("} else {");
        this.indent++;
        this.emit(`memcpy(${buf} + ${k} * (int64_t)${es}, (char*)vel_list_at(${out.c}, ${i}), ${es});`);
        this.emit(`${i}++;`);
        this.indent--;
        this.emit("}");
        this.emit(`${k}++;`);
        this.dropVal(less);
        this.popFrame();
        this.indent--;
        this.emit("}");
        this.emit(`while (${i} < ${mid}) { memcpy(${buf} + ${k} * (int64_t)${es}, (char*)vel_list_at(${out.c}, ${i}), ${es}); ${i}++; ${k}++; }`);
        this.emit(`while (${j} < ${end}) { memcpy(${buf} + ${k} * (int64_t)${es}, (char*)vel_list_at(${out.c}, ${j}), ${es}); ${j}++; ${k}++; }`);
        this.popFrame();
        this.indent--;
        this.emit("}");
        this.emit(`memcpy(${out.c}->data, ${buf}, ${es} * (size_t)${n});`);
        this.popFrame();
        this.indent--;
        this.emit("}");
        this.emit(`VEL_FREE(${buf});`);
        this.popFrame();
        this.indent--;
        this.emit("}");
        this.dropVal(fnVal);
        this.dropVal(listVal);
        return out;
      }
      case "abs": {
        const vals = this.evalArgs(args);
        const at = exprType(args[0]!);
        if (at === "Float") return primCall("Float", `fabs(${vals[0]!.c})`, vals);
        const res = this.primTemp("Int", `((${vals[0]!.c}) < 0 ? -(${vals[0]!.c}) : (${vals[0]!.c}))`);
        this.dropAll(vals);
        return res;
      }
      case "floor":
      case "ceil":
      case "round": {
        const vals = this.evalArgs(args);
        return primCall("Float", `${name}(${vals[0]!.c})`, vals);
      }
      case "min":
      case "max": {
        const vals = this.evalArgs(args);
        const at = exprType(args[0]!);
        const ct = at === "Float" ? "double" : "int64_t";
        const ta = this.temp();
        const tb = this.temp();
        this.emit(`${ct} ${ta} = ${vals[0]!.c};`);
        this.emit(`${ct} ${tb} = ${vals[1]!.c};`);
        this.dropAll(vals);
        return name === "min" ? { c: `(${ta} < ${tb} ? ${ta} : ${tb})`, type: at } : { c: `(${ta} > ${tb} ? ${ta} : ${tb})`, type: at };
      }
      case "pow": {
        const vals = this.evalArgs(args);
        return primCall("Float", `pow(${vals[0]!.c}, ${vals[1]!.c})`, vals);
      }
      case "sqrt": {
        const vals = this.evalArgs(args);
        return primCall("Float", `sqrt(${vals[0]!.c})`, vals);
      }
      case "random": {
        const vals = this.evalArgs(args);
        return primCall("Float", `vel_random(${vals[0]!.c})`, vals);
      }
      default:
        return null;
    }
  }

  builtin(e: Extract<IrExpr, { kind: "builtin" }>): Val {
    if (e.name === "assert") {
      const cond = this.expr(e.args[0]!);
      const msg = e.args[1] ? this.expr(e.args[1]) : null;
      this.emit(`vel_assert(${cond.c}, INT64_C(${e.pos.line}), ${msg ? msg.c : "NULL"});`);
      this.dropVal(cond);
      if (msg) this.dropVal(msg);
      return { c: "((void)0)", type: "Unit" };
    }
    if (e.name === "panic") {
      const msg = this.expr(e.args[0]!);
      this.emit(`vel_panic(${msg.c});`);
      this.dropVal(msg);
      if (e.type === "Unit") return { c: "((void)0)", type: "Unit" };
      return this.zeroTemp(e.type);
    }
    if (e.name === "parse_int" || e.name === "parse_float") {
      const isInt = e.name === "parse_int";
      const s = this.expr(e.args[0]!);
      const out = this.temp();
      this.emit(`${isInt ? "int64_t" : "double"} ${out} = 0;`);
      const msg = this.ownedTemp("String", `vel_str_concat("invalid ${isInt ? "integer" : "float"}: ", ${s.c})`);
      const res = this.zeroTemp(e.type);
      const ok = isInt ? `vel_try_parse_i64(${s.c}, &${out})` : `vel_try_parse_f64(${s.c}, &${out})`;
      this.emit(`if (${ok}) { ${res.c} = vel_make_${e.type}_Ok(${out});`);
      this.dropVal(msg);
      this.emit(`} else { ${res.c} = vel_make_${e.type}_Err(${msg.c});`);
      this.transferVal(msg);
      this.emit("}");
      this.dropVal(s);
      return res;
    }
    if (e.name === "parse_int_or" || e.name === "parse_float_or") {
      const isInt = e.name === "parse_int_or";
      const s = this.expr(e.args[0]!);
      const d = this.expr(e.args[1]!);
      const res = this.primTemp(isInt ? "Int" : "Float", isInt ? `vel_parse_i64_or(${s.c}, ${d.c})` : `vel_parse_f64_or(${s.c}, ${d.c})`);
      this.dropVal(s);
      this.dropVal(d);
      return res;
    }
    switch (e.name) {
      case "len": {
        const arg = e.args[0]!;
        const at = e.argTypes[0]!;
        if (arg.kind === "var") {
          const cname = this.lookup(arg.name);
          return this.primTemp(
            "Int",
            at === "String" ? `((int64_t)strlen(${cname}))` : `vel_list_len(${cname})`,
          );
        }
        const a = this.expr(arg);
        const res = this.primTemp("Int", at === "String" ? `((int64_t)strlen(${a.c}))` : `vel_list_len(${a.c})`);
        this.dropVal(a);
        return res;
      }
      case "str": {
        const a = this.expr(e.args[0]!);
        const at = e.argTypes[0]!;
        if (at === "Int") {
          const res = this.ownedTemp("String", `vel_str_i64(${a.c})`);
          this.dropVal(a);
          return res;
        }
        if (at === "Float") {
          const res = this.ownedTemp("String", `vel_str_f64(${a.c})`);
          this.dropVal(a);
          return res;
        }
        if (at === "Bool") {
          const res = this.ownedTemp("String", `vel_str_bool(${a.c})`);
          this.dropVal(a);
          return res;
        }
        return a;
      }
      case "eq": {
        const t = e.argTypes[0]!;
        const a = this.expr(e.args[0]!);
        const b = this.expr(e.args[1]!);
        const ta = this.temp();
        const tb = this.temp();
        this.emit(`${cType(t)} ${ta} = ${a.c};`);
        this.emit(`${cType(t)} ${tb} = ${b.c};`);
        const res = this.primTemp("Bool", `vel_ops_eq(&${opsSym(t)}, &${ta}, &${tb})`);
        this.dropVal(a);
        this.dropVal(b);
        return res;
      }
      case "hash": {
        const t = e.argTypes[0]!;
        const a = this.expr(e.args[0]!);
        const ta = this.temp();
        this.emit(`${cType(t)} ${ta} = ${a.c};`);
        const res = this.primTemp("Int", `vel_ops_hash(&${opsSym(t)}, &${ta})`);
        this.dropVal(a);
        return res;
      }
      case "int": {
        const a = this.expr(e.args[0]!);
        const at = e.argTypes[0]!;
        const res = this.primTemp("Int", at === "Float" ? `vel_f64_to_i64(${a.c})` : `vel_str_to_i64(${a.c})`);
        this.dropVal(a);
        return res;
      }
      case "float": {
        const a = this.expr(e.args[0]!);
        const at = e.argTypes[0]!;
        const res = this.primTemp("Float", at === "Int" ? `((double)(${a.c}))` : `vel_str_to_f64(${a.c})`);
        this.dropVal(a);
        return res;
      }
      default: {
        const ext = this.extendedBuiltin(e);
        if (ext !== null) return ext;
        throw new Error(`internal error: unknown builtin ${e.name}`);
      }
    }
  }

  collection(e: Extract<IrExpr, { kind: "collection" }>): Val {
    const keyType = e.keyType;
    const keyC = cType(keyType);
    const valC = cType(e.valueType);
    const addrOf = (v: Val, type: IrType): string => {
      if (v.slot && v.slot.active) return `&(${v.c})`;
      const tmp = this.temp();
      this.emit(`${cType(type)} ${tmp} = ${v.c};`);
      return `&${tmp}`;
    };
    if (e.op === "new") {
      return this.ownedTemp(exprType(e), `vel_map_new(&${opsSym(keyType)}, &${opsSym(e.valueType)})`);
    }
    const m = this.expr(e.base!);
    if (e.op === "insert" || e.op === "add") {
      const key = this.expr(e.args[0]!);
      const kAddr = addrOf(key, keyType);
      if (e.op === "insert") {
        const val = this.expr(e.args[1]!);
        const vAddr = addrOf(val, e.valueType);
        this.emit(`vel_map_insert(${m.c}, ${kAddr}, ${vAddr});`);
        this.dropVal(val);
        this.dropVal(key);
      } else {
        const dummy = this.temp();
        this.emit(`bool ${dummy} = true;`);
        this.emit(`vel_map_insert(${m.c}, ${kAddr}, &${dummy});`);
        this.dropVal(key);
      }
      this.dropVal(m);
      return { c: "((void)0)", type: "Unit" };
    }
    if (e.op === "get") {
      const key = this.expr(e.args[0]!);
      const out = this.temp();
      this.emit(`${valC} ${out} = ${cZero(e.valueType)};`);
      const kAddr = addrOf(key, keyType);
      const found = this.temp();
      this.emit(`bool ${found} = vel_map_get(${m.c}, ${kAddr}, &${out});`);
      this.dropVal(key);
      this.dropVal(m);
      const res = this.zeroTemp(e.type);
      this.emit(`if (${found}) { ${res.c} = vel_make_${e.type}_Some(${out}); } else { ${res.c} = vel_make_${e.type}_None(); }`);
      return res;
    }
    if (e.op === "get_or") {
      const key = this.expr(e.args[0]!);
      const def = this.expr(e.args[1]!);
      const out = this.temp();
      this.emit(`${valC} ${out} = ${cZero(e.valueType)};`);
      const kAddr = addrOf(key, keyType);
      const found = this.temp();
      this.emit(`bool ${found} = vel_map_get(${m.c}, ${kAddr}, &${out});`);
      this.dropVal(key);
      this.dropVal(m);
      if (isManaged(e.valueType)) {
        const res = this.zeroTemp(e.valueType);
        this.emit(`if (${found}) { ${res.c} = ${out};`);
        this.dropVal(def);
        this.emit(`} else { ${res.c} = ${def.c};`);
        this.transferVal(def);
        this.emit("}");
        return res;
      }
      const res = this.primTemp(e.valueType, `(${found} ? ${out} : ${def.c})`);
      this.dropVal(def);
      return res;
    }
    if (e.op === "get_or_insert") {
      const key = this.expr(e.args[0]!);
      const def = this.expr(e.args[1]!);
      const kAddr = addrOf(key, keyType);
      const vAddr = addrOf(def, e.valueType);
      const res = this.zeroTemp(e.valueType);
      this.emit(`vel_map_get_or_insert(${m.c}, ${kAddr}, ${vAddr}, &${res.c});`);
      this.dropVal(key);
      this.dropVal(def);
      this.dropVal(m);
      return res;
    }
    if (e.op === "update") {
      const key = this.expr(e.args[0]!);
      const def = this.expr(e.args[1]!);
      const fnType = exprType(e.args[2]!);
      const inlineFn = this.inlineNamedClosure(e.args[2]!);
      const fnVal = inlineFn ? null : this.expr(e.args[2]!);
      const kAddr = addrOf(key, keyType);
      const idx = this.temp();
      this.emit(`int64_t ${idx} = vel_map_find_index(${m.c}, ${kAddr});`);
      const res = this.zeroTemp(e.valueType);
      this.emit(`if (${idx} >= 0) {`);
      this.indent++;
      const old = this.zeroTemp(e.valueType);
      this.emit(`vel_map_get_at(${m.c}, ${idx}, &${old.c});`);
      const next = inlineFn ? this.callNamedRaw(inlineFn.fnName, fnType, [old.c]) : this.callClosureRaw(fnVal!, fnType, [old.c]);
      this.dropVal(old);
      this.emit(`vel_map_set_at(${m.c}, ${idx}, ${addrOf(next, e.valueType)});`);
      this.emit(`${res.c} = ${next.c};`);
      this.transferVal(next);
      this.indent--;
      this.emit("} else {");
      this.indent++;
      const nextNew = inlineFn ? this.callNamedRaw(inlineFn.fnName, fnType, [def.c]) : this.callClosureRaw(fnVal!, fnType, [def.c]);
      this.emit(`vel_map_insert(${m.c}, ${kAddr}, ${addrOf(nextNew, e.valueType)});`);
      this.emit(`${res.c} = ${nextNew.c};`);
      this.transferVal(nextNew);
      this.indent--;
      this.emit("}");
      this.dropVal(key);
      this.dropVal(def);
      if (fnVal) this.dropVal(fnVal);
      this.dropVal(m);
      return res;
    }
    if (e.op === "remove") {
      const key = this.expr(e.args[0]!);
      const out = this.temp();
      this.emit(`${valC} ${out} = ${cZero(e.valueType)};`);
      const kAddr = addrOf(key, keyType);
      const found = this.temp();
      this.emit(`bool ${found} = vel_map_remove(${m.c}, ${kAddr}, &${out});`);
      this.dropVal(key);
      this.dropVal(m);
      if (e.container === "map") {
        const res = this.zeroTemp(e.type);
        this.emit(`if (${found}) { ${res.c} = vel_make_${e.type}_Some(${out}); } else { ${res.c} = vel_make_${e.type}_None(); }`);
        return res;
      }
      return { c: found, type: "Bool" };
    }
    if (e.op === "contains") {
      const key = this.expr(e.args[0]!);
      const kAddr = addrOf(key, keyType);
      const res = this.primTemp("Bool", `vel_map_contains(${m.c}, ${kAddr})`);
      this.dropVal(key);
      this.dropVal(m);
      return res;
    }
    if (e.op === "length") {
      const res = this.primTemp("Int", `vel_map_len(${m.c})`);
      this.dropVal(m);
      return res;
    }
    if (e.op === "is_empty") {
      const res = this.primTemp("Bool", `(vel_map_len(${m.c}) == 0)`);
      this.dropVal(m);
      return res;
    }
    if (e.op === "clear") {
      this.emit(`vel_map_clear(${m.c});`);
      this.dropVal(m);
      return { c: "((void)0)", type: "Unit" };
    }
    if (e.op === "keys" || e.op === "to_list") {
      const res = this.ownedTemp(exprType(e), `vel_map_keys(${m.c})`);
      this.dropVal(m);
      return res;
    }
    if (e.op === "values") {
      const res = this.ownedTemp(exprType(e), `vel_map_values(${m.c})`);
      this.dropVal(m);
      return res;
    }
    throw new Error(`internal error: unknown collection op ${e.op}`);
  }

  expr(e: IrExpr): Val {
    switch (e.kind) {
      case "int":
        return { c: `INT64_C(${e.value.toString()})`, type: "Int" };
      case "float":
        return { c: cFloat(e.value), type: "Float" };
      case "bool":
        return { c: e.value ? "true" : "false", type: "Bool" };
      case "string":
        return { c: this.lits.use(e.value), type: "String" };
      case "var": {
        const cname = this.lookup(e.name);
        if (!isManaged(e.type)) return { c: cname, type: e.type };
        return this.cloneTemp(e.type, cname);
      }
      case "call": {
        const args = this.evalArgs(e.args);
        if (e.type === "Unit") {
          this.emit(`${cFnName(e.name)}(${args.map((a) => a.c).join(", ")});`);
          this.dropAll(args);
          return { c: "((void)0)", type: "Unit" };
        }
        const res = this.ownedTemp(e.type, `${cFnName(e.name)}(${args.map((a) => a.c).join(", ")})`);
        this.dropAll(args);
        return res;
      }
      case "closure": {
        const capVals: { name: string; val: Val }[] = [];
        for (const cap of e.captures) {
          capVals.push({ name: cap.name, val: this.expr(cap.value) });
        }
        const target = this.mod.functions.find((f) => f.name === e.fnName);
        const captured = (target?.captures?.length ?? 0) > 0 || e.captures.length > 0;
        const fnPtr = captured ? cFnName(e.fnName) : wrapName(e.fnName);
        const envSize = captured ? `sizeof(${envName(e.fnName)})` : "0";
        const ops = captured ? `&vel_cops_${cId(e.fnName)}` : "NULL";
        const cl = this.ownedTemp(e.type, `vel_closure_new((void*)${fnPtr}, ${envSize}, ${ops})`);
        for (const item of capVals) {
          this.emit(`((${envName(e.fnName)}*)${cl.c}->env)->c_${item.name} = ${item.val.c};`);
          this.transferVal(item.val);
        }
        return cl;
      }
      case "call_fn": {
        const callee = this.expr(e.callee);
        const args = this.evalArgs(e.args);
        const res = this.callClosureRaw(callee, e.fnType, args.map((a) => a.c));
        this.dropVal(callee);
        this.dropAll(args);
        return res;
      }
      case "map":
      case "filter":
      case "fold":
        return this.fnBuiltin(e);
      case "print": {
        const arg = this.expr(e.arg);
        switch (e.argType) {
          case "Int":
            this.emit(`vel_print_i64(${arg.c});`);
            break;
          case "Float":
            this.emit(`vel_print_f64(${arg.c});`);
            break;
          case "Bool":
            this.emit(`vel_print_bool(${arg.c});`);
            break;
          default:
            this.emit(`vel_print_str(${arg.c});`);
            break;
        }
        this.dropVal(arg);
        return { c: "((void)0)", type: "Unit" };
      }
      case "unary": {
        const operand = this.expr(e.operand);
        let res: string;
        if (e.op === "-" && e.operandType === "Int") {
          res = `vel_ineg(${operand.c}, ${e.pos.line}LL, ${escapeC(e.pos.file)})`;
          this.dropVal(operand);
          return this.primTemp("Int", res);
        }
        res = e.op === "-" ? `(-(${operand.c}))` : `(!(${operand.c}))`;
        this.dropVal(operand);
        return { c: res, type: e.type };
      }
      case "binary":
        return this.binary(e);
      case "struct_lit": {
        const fieldVals = e.fields.map((f) => ({ name: f.name, val: this.expr(f.value) }));
        const res = this.zeroTemp(e.type);
        for (const f of fieldVals) {
          this.emit(`${res.c}.f_${f.name} = ${f.val.c};`);
          this.transferVal(f.val);
        }
        return res;
      }
      case "field": {
        const base = this.expr(e.base);
        let res: Val;
        if (isManaged(e.type)) {
          res = this.cloneTemp(e.type, `(${base.c}).f_${e.field}`);
        } else {
          res = this.primTemp(e.type, `(${base.c}).f_${e.field}`);
        }
        this.dropVal(base);
        return res;
      }
      case "variant": {
        const args = this.evalArgs(e.args);
        const res = this.ownedTemp(e.type, `vel_make_${e.enumName}_${e.variant}(${args.map((a) => a.c).join(", ")})`);
        for (const a of args) this.transferVal(a);
        return res;
      }
      case "match":
        return this.match(e);
      case "try": {
        const inner = this.expr(e.expr);
        this.emit(`if (${inner.c}.tag == 1) {`);
        this.indent++;
        const retName = cType(this.fn.returnType).replace(/^Vel_/, "");
        const boxed = this.recEnums.has(e.type);
        if (e.enumKind === "result") {
          this.emitCleanupFrames(0, inner.slot);
          this.emit("vel_cycle_maybe_collect();");
          const errPayload = boxed ? `*(${inner.c}.data.v_Err._0)` : `${inner.c}.data.v_Err._0`;
          this.emit(`return vel_make_${retName}_Err(${errPayload});`);
        } else {
          this.emitCleanupFrames(0);
          this.emit("vel_cycle_maybe_collect();");
          this.emit(`return vel_make_${retName}_None();`);
        }
        this.indent--;
        this.emit("}");
        const rawPayload = e.enumKind === "result" ? `${inner.c}.data.v_Ok._0` : `${inner.c}.data.v_Some._0`;
        const payload = boxed ? `*(${rawPayload})` : rawPayload;
        const res = isManaged(e.type) ? this.cloneTemp(e.type, payload) : this.primTemp(e.type, payload);
        this.dropVal(inner);
        return res;
      }
      case "if_expr":
        return this.ifExpr(e);
      case "list": {
        const res = this.ownedTemp(e.type, `vel_list_new(&${opsSym(e.elemType)})`);
        for (const el of e.elems) {
          const v = this.expr(el);
          const item = this.temp();
          this.emit(`${cType(e.elemType)} ${item} = ${v.c};`);
          this.transferVal(v);
          this.emit(`vel_list_push(${res.c}, &${item});`);
        }
        return res;
      }
      case "index": {
        const baseVar = e.base.kind === "var" ? e.base : null;
        const base = baseVar ? { c: this.lookup(baseVar.name), type: exprType(e.base) } : this.expr(e.base);
        const idx = this.expr(e.index);
        const at = e.unchecked
          ? `(*(((${cType(e.elemType)}*)vel_list_at_raw(${base.c}, ${idx.c}))))`
          : `(*(((${cType(e.elemType)}*)vel_list_at(${base.c}, ${idx.c}))))`;
        const res = isManaged(e.elemType) ? this.cloneTemp(e.elemType, at) : this.primTemp(e.elemType, at);
        if (!baseVar) this.dropVal(base);
        this.dropVal(idx);
        return res;
      }
      case "list_set": {
        const list = this.expr(e.list);
        const idx = this.expr(e.index);
        const value = this.expr(e.value);
        const slot = `(*(((${cType(e.elemType)}*)vel_list_at(${list.c}, ${idx.c}))))`;
        if (isManaged(e.elemType)) {
          this.emitDrop(e.elemType, slot);
          this.emit(`${slot} = ${value.c};`);
          this.transferVal(value);
        } else {
          this.emit(`${slot} = ${value.c};`);
        }
        this.dropVal(list);
        this.dropVal(idx);
        return { c: "((void)0)", type: "Unit" };
      }
      case "push": {
        const list = this.expr(e.list);
        const value = this.expr(e.value);
        const item = this.temp();
        this.emit(`${cType(e.elemType)} ${item} = ${value.c};`);
        this.transferVal(value);
        this.emit(`vel_list_push(${list.c}, &${item});`);
        this.dropVal(list);
        return { c: "((void)0)", type: "Unit" };
      }
      case "web":
        throw new Error("internal error: web call reached the C back end");
      case "io": {
        const a = this.evalArgs(e.args);
        switch (e.op) {
          case "read_file": {
            const out = this.temp();
            const errv = this.temp();
            this.emit(`const char* ${out} = NULL;`);
            this.emit(`const char* ${errv} = NULL;`);
            const found = this.temp();
            this.emit(`bool ${found} = vel_io_try_read_file(${a[0]!.c}, &${out}, &${errv});`);
            this.dropAll(a);
            const res = this.zeroTemp(e.type);
            this.emit(`if (${found}) { ${res.c} = vel_make_${e.type}_Ok(${out}); } else { ${res.c} = vel_make_${e.type}_Err(${errv}); }`);
            return res;
          }
          case "write_file": {
            const errv = this.temp();
            this.emit(`const char* ${errv} = NULL;`);
            const found = this.temp();
            this.emit(`bool ${found} = vel_io_try_write_file(${a[0]!.c}, ${a[1]!.c}, 0, &${errv});`);
            this.dropAll(a);
            const res = this.zeroTemp(e.type);
            this.emit(`if (${found}) { ${res.c} = vel_make_${e.type}_Ok(true); } else { ${res.c} = vel_make_${e.type}_Err(${errv}); }`);
            return res;
          }
          case "append_file":
            this.emit(`vel_io_write_file(${a[0]!.c}, ${a[1]!.c}, 1);`);
            this.dropAll(a);
            return { c: "((void)0)", type: "Unit" };
          case "file_exists": {
            const res = this.primTemp("Bool", `vel_io_file_exists(${a[0]!.c})`);
            this.dropAll(a);
            return res;
          }
          case "remove_file":
            this.emit(`vel_io_remove_file(${a[0]!.c});`);
            this.dropAll(a);
            return { c: "((void)0)", type: "Unit" };
          case "rename_file": {
            const errv = this.temp();
            this.emit(`const char* ${errv} = NULL;`);
            const found = this.temp();
            this.emit(`bool ${found} = vel_io_try_rename_file(${a[0]!.c}, ${a[1]!.c}, &${errv});`);
            this.dropAll(a);
            const res = this.zeroTemp(e.type);
            this.emit(`if (${found}) { ${res.c} = vel_make_${e.type}_Ok(true); } else { ${res.c} = vel_make_${e.type}_Err(${errv}); }`);
            return res;
          }
          case "lock_file": {
            const fd = this.temp();
            const errv = this.temp();
            this.emit(`int64_t ${fd} = -1;`);
            this.emit(`const char* ${errv} = NULL;`);
            const found = this.temp();
            this.emit(`bool ${found} = vel_io_try_lock_file(${a[0]!.c}, ${a[1]!.c}, &${fd}, &${errv});`);
            this.dropAll(a);
            const res = this.zeroTemp(e.type);
            this.emit(`if (${found}) { ${res.c} = vel_make_${e.type}_Ok(${fd}); } else { ${res.c} = vel_make_${e.type}_Err(${errv}); }`);
            return res;
          }
          case "unlock_file":
            this.emit(`vel_io_unlock_file(${a[0]!.c});`);
            this.dropAll(a);
            return { c: "((void)0)", type: "Unit" };
          case "make_dir":
            this.emit(`vel_io_make_dir(${a[0]!.c});`);
            this.dropAll(a);
            return { c: "((void)0)", type: "Unit" };
          case "chmod_file": {
            const errv = this.temp();
            this.emit(`const char* ${errv} = NULL;`);
            const found = this.temp();
            this.emit(`bool ${found} = vel_io_try_chmod_file(${a[0]!.c}, ${a[1]!.c}, &${errv});`);
            this.dropAll(a);
            const res = this.zeroTemp(e.type);
            this.emit(`if (${found}) { ${res.c} = vel_make_${e.type}_Ok(true); } else { ${res.c} = vel_make_${e.type}_Err(${errv}); }`);
            return res;
          }
          case "list_dir": {
            const res = this.ownedTemp(e.type, `vel_io_list_dir(${a[0]!.c})`);
            this.dropAll(a);
            return res;
          }
          case "args":
            return this.ownedTemp(e.type, "vel_io_args()");
          case "env": {
            const res = this.ownedTemp(e.type, `vel_io_env(${a[0]!.c})`);
            this.dropAll(a);
            return res;
          }
          case "read_line":
            return this.ownedTemp(e.type, "vel_io_read_line()");
          case "print":
            this.emit(`vel_io_print(${a[0]!.c});`);
            this.dropAll(a);
            return { c: "((void)0)", type: "Unit" };
          case "eprintln":
            this.emit(`vel_io_eprintln(${a[0]!.c});`);
            this.dropAll(a);
            return { c: "((void)0)", type: "Unit" };
          case "process_id":
            return this.primTemp("Int", "vel_io_process_id()");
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

function signatureWith(fn: IrFunction, name: string): string {
  const parts: string[] = [];
  if ((fn.captures?.length ?? 0) > 0) parts.push("void*");
  for (const p of fn.params) parts.push(cType(p.type));
  const params = parts.length === 0 ? "void" : parts.join(", ");
  return `static ${cType(fn.returnType)} ${name}(${params})`;
}

function signature(fn: IrFunction): string {
  return signatureWith(fn, cFnName(fn.name));
}

function bodySignature(fn: IrFunction): string {
  return signatureWith(fn, cFnBodyName(fn.name));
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
        for (const arm of e.arms) {
          if (arm.guard) visitExpr(arm.guard);
          visitExpr(arm.body);
        }
        return;
      case "index":
        visitExpr(e.base);
        visitExpr(e.index);
        return;
      case "list_set":
        visitExpr(e.list);
        visitExpr(e.index);
        visitExpr(e.value);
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

function emitStructOps(st: { name: string; fields: { name: string; type: IrType }[] }, out: string[], mod: IrModule): void {
  const id = cId(st.name);
  const t = `Vel_${st.name}`;
  out.push(`static void vel_clone_${id}(void* dst_v, const void* src_v) {`);
  out.push(`    ${t}* dst = (${t}*)dst_v;`);
  out.push(`    const ${t}* src = (const ${t}*)src_v;`);
  for (const f of st.fields) {
    out.push(`    vel_ops_clone(&${opsSym(f.type)}, &(dst->f_${f.name}), &(src->f_${f.name}));`);
  }
  out.push("}");
  out.push(`static void vel_drop_${id}(void* v_v) {`);
  out.push(`    ${t}* v = (${t}*)v_v;`);
  for (const f of st.fields) {
    out.push(`    vel_ops_drop(&${opsSym(f.type)}, &(v->f_${f.name}));`);
  }
  out.push("}");
  out.push(`static void vel_trace_${id}(void* v_v, Vel_VisitFn visit) {`);
  out.push(`    ${t}* v = (${t}*)v_v;`);
  for (const f of st.fields) {
    out.push(`    vel_ops_trace(&${opsSym(f.type)}, &(v->f_${f.name}), visit);`);
  }
  out.push("}");
  const hashFn = mod.functions.find((f) => f.name === `${st.name}$hash`);
  const eqFn = mod.functions.find((f) => f.name === `${st.name}$eq`);
  out.push(`static bool vel_eq_${id}(const void* a_v, const void* b_v) {`);
  if (eqFn && eqFn.params.length === 2) {
    out.push(`    return ${cFnName(`${st.name}$eq`)}(*(const ${t}*)a_v, *(const ${t}*)b_v);`);
  } else {
    out.push(`    const ${t}* a = (const ${t}*)a_v;`);
    out.push(`    const ${t}* b = (const ${t}*)b_v;`);
    for (const f of st.fields) {
      out.push(`    if (!vel_ops_eq(&${opsSym(f.type)}, &(a->f_${f.name}), &(b->f_${f.name}))) return false;`);
    }
    out.push("    return true;");
  }
  out.push("}");
  out.push(`static int64_t vel_hash_${id}(const void* v_v) {`);
  if (hashFn && hashFn.params.length === 1) {
    out.push(`    return ${cFnName(`${st.name}$hash`)}(*(const ${t}*)v_v);`);
  } else {
    out.push(`    const ${t}* v = (const ${t}*)v_v;`);
    out.push("    int64_t h = 1469598103934665603;");
    for (const f of st.fields) {
      out.push(`    h = vel_hash_combine(h, vel_ops_hash(&${opsSym(f.type)}, &(v->f_${f.name})));`);
    }
    out.push("    return h;");
  }
  out.push("}");
  out.push(`static const Vel_TypeOps vel_ops_${id} = { (int64_t)sizeof(${t}), vel_clone_${id}, vel_drop_${id}, vel_trace_${id}, vel_eq_${id}, vel_hash_${id} };`);
}

function emitEnumOps(en: { name: string; variants: { name: string; fields: IrType[] }[] }, out: string[], recEnums: Set<string>): void {
  const id = cId(en.name);
  const t = `Vel_${en.name}`;
  const isBoxed = (t: IrType): boolean => recEnums.has(t);
  out.push(`static void vel_clone_${id}(void* dst_v, const void* src_v) {`);
  out.push(`    ${t}* dst = (${t}*)dst_v;`);
  out.push(`    const ${t}* src = (const ${t}*)src_v;`);
  out.push("    dst->tag = src->tag;");
  out.push("    switch (src->tag) {");
  for (let k = 0; k < en.variants.length; k++) {
    const v = en.variants[k]!;
    if (v.fields.length === 0) continue;
    out.push(`    case ${k}: {`);
    for (let i = 0; i < v.fields.length; i++) {
      const ft = v.fields[i]!;
      const ops = opsSym(ft);
      if (isBoxed(ft)) {
        const box = `box_${v.name}_${i}`;
        out.push(`        ${cType(ft)}* ${box} = (${cType(ft)}*)VEL_ALLOC(sizeof(${cType(ft)}));`);
        out.push(`        if (!${box}) vel_oom();`);
        out.push(`        vel_ops_clone(&${ops}, ${box}, src->data.v_${v.name}._${i});`);
        out.push(`        dst->data.v_${v.name}._${i} = ${box};`);
      } else {
        out.push(`        vel_ops_clone(&${ops}, &(dst->data.v_${v.name}._${i}), &(src->data.v_${v.name}._${i}));`);
      }
    }
    out.push("        break;");
    out.push("    }");
  }
  out.push("    default: break;");
  out.push("    }");
  out.push("}");
  out.push(`static void vel_drop_${id}(void* v_v) {`);
  out.push(`    ${t}* v = (${t}*)v_v;`);
  out.push("    switch (v->tag) {");
  for (let k = 0; k < en.variants.length; k++) {
    const v = en.variants[k]!;
    if (v.fields.length === 0) continue;
    out.push(`    case ${k}: {`);
    for (let i = 0; i < v.fields.length; i++) {
      const ft = v.fields[i]!;
      const ops = opsSym(ft);
      if (isBoxed(ft)) {
        out.push(`        if (v->data.v_${v.name}._${i}) { vel_ops_drop(&${ops}, v->data.v_${v.name}._${i}); VEL_FREE(v->data.v_${v.name}._${i}); }`);
      } else {
        out.push(`        vel_ops_drop(&${ops}, &(v->data.v_${v.name}._${i}));`);
      }
    }
    out.push("        break;");
    out.push("    }");
  }
  out.push("    default: break;");
  out.push("    }");
  out.push("}");
  out.push(`static void vel_trace_${id}(void* v_v, Vel_VisitFn visit) {`);
  out.push(`    ${t}* v = (${t}*)v_v;`);
  out.push("    switch (v->tag) {");
  for (let k = 0; k < en.variants.length; k++) {
    const v = en.variants[k]!;
    if (v.fields.length === 0) continue;
    out.push(`    case ${k}: {`);
    for (let i = 0; i < v.fields.length; i++) {
      const ft = v.fields[i]!;
      const ops = opsSym(ft);
      if (isBoxed(ft)) {
        out.push(`        if (v->data.v_${v.name}._${i}) vel_ops_trace(&${ops}, v->data.v_${v.name}._${i}, visit);`);
      } else {
        out.push(`        vel_ops_trace(&${ops}, &(v->data.v_${v.name}._${i}), visit);`);
      }
    }
    out.push("        break;");
    out.push("    }");
  }
  out.push("    default: break;");
  out.push("    }");
  out.push("}");
  out.push(`static bool vel_eq_${id}(const void* a_v, const void* b_v) {`);
  out.push(`    const ${t}* a = (const ${t}*)a_v;`);
  out.push(`    const ${t}* b = (const ${t}*)b_v;`);
  out.push("    if (a->tag != b->tag) return false;");
  out.push("    switch (a->tag) {");
  for (let k = 0; k < en.variants.length; k++) {
    const v = en.variants[k]!;
    out.push(`    case ${k}: {`);
    for (let i = 0; i < v.fields.length; i++) {
      const ft = v.fields[i]!;
      const ops = opsSym(ft);
      if (isBoxed(ft)) {
        const ap = `a->data.v_${v.name}._${i}`;
        const bp = `b->data.v_${v.name}._${i}`;
        out.push(`        if (!${ap} || !${bp}) { if (${ap} != ${bp}) return false; } else if (!vel_ops_eq(&${ops}, ${ap}, ${bp})) return false;`);
      } else {
        out.push(`        if (!vel_ops_eq(&${ops}, &(a->data.v_${v.name}._${i}), &(b->data.v_${v.name}._${i}))) return false;`);
      }
    }
    out.push("        break;");
    out.push("    }");
  }
  out.push("    default: break;");
  out.push("    }");
  out.push("    return true;");
  out.push("}");
  out.push(`static int64_t vel_hash_${id}(const void* v_v) {`);
  out.push(`    const ${t}* v = (const ${t}*)v_v;`);
  out.push("    int64_t h = vel_hash_combine(1469598103934665603, v->tag);");
  out.push("    switch (v->tag) {");
  for (let k = 0; k < en.variants.length; k++) {
    const v = en.variants[k]!;
    out.push(`    case ${k}: {`);
    for (let i = 0; i < v.fields.length; i++) {
      const ft = v.fields[i]!;
      const ops = opsSym(ft);
      if (isBoxed(ft)) {
        out.push(`        h = vel_hash_combine(h, v->data.v_${v.name}._${i} ? vel_ops_hash(&${ops}, v->data.v_${v.name}._${i}) : 0);`);
      } else {
        out.push(`        h = vel_hash_combine(h, vel_ops_hash(&${ops}, &(v->data.v_${v.name}._${i})));`);
      }
    }
    out.push("        break;");
    out.push("    }");
  }
  out.push("    default: break;");
  out.push("    }");
  out.push("    return h;");
  out.push("}");
  out.push(`static const Vel_TypeOps vel_ops_${id} = { (int64_t)sizeof(${t}), vel_clone_${id}, vel_drop_${id}, vel_trace_${id}, vel_eq_${id}, vel_hash_${id} };`);
}

export function generateC(mod: IrModule, entry: string = "main"): string {
  rejectWebProgram(mod);
  const lits = new CLiterals();
  const cfuns = mod.functions.map((fn) => {
    const f = new CFunction(fn, mod, lits);
    f.pushVarScope();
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
    const header = `static ${cType(fn.returnType)} ${cFnBodyName(fn.name)}(${paramDecls.length === 0 ? "void" : paramDecls.join(", ")})`;
    f.block(fn.body);
    if (fn.returnType !== "Unit") {
      f.emit(`return ${cZero(fn.returnType)};`);
    }
    f.popVarScope();
    const wrapperParams: string[] = [];
    const callArgs: string[] = [];
    if ((fn.captures?.length ?? 0) > 0) {
      wrapperParams.push("void* vel_env");
      callArgs.push("vel_env");
    }
    fn.params.forEach((p, k) => {
      wrapperParams.push(`${cType(p.type)} a${k}`);
      callArgs.push(`a${k}`);
    });
    const wrapperHeader = `static ${cType(fn.returnType)} ${cFnName(fn.name)}(${wrapperParams.length === 0 ? "void" : wrapperParams.join(", ")})`;
    const wrapperLines: string[] = [];
    wrapperLines.push(`    vel_call_enter(${fn.pos.line}LL, ${escapeC(fn.pos.file)});`);
    if (fn.returnType === "Unit") {
      wrapperLines.push(`    ${cFnBodyName(fn.name)}(${callArgs.join(", ")});`);
      wrapperLines.push("    vel_call_leave();");
    } else {
      wrapperLines.push(`    ${cType(fn.returnType)} vel_ret = ${cFnBodyName(fn.name)}(${callArgs.join(", ")});`);
      wrapperLines.push("    vel_call_leave();");
      wrapperLines.push("    return vel_ret;");
    }
    return { fn, header, lines: f.lines, wrapperHeader, wrapperLines };
  });

  const out: string[] = [];
  out.push("/* Generated by the Velith compiler. Do not edit. */");
  out.push(C_RUNTIME.trimEnd());
  out.push("");
  const decls = orderDecls(mod);
  const recEnums = recursiveEnumNames(mod);
  const fieldCType = (t: IrType): string => (recEnums.has(t) ? `${cType(t)}*` : cType(t));
  for (const d of decls) out.push(`typedef struct Vel_${d.name} Vel_${d.name};`);
  for (const d of decls) {
    if (d.kind === "struct") {
      const st = mod.structs.find((s) => s.name === d.name)!;
      const fields = st.fields.map((f) => `${cType(f.type)} f_${f.name};`).join(" ");
      out.push(`struct Vel_${st.name} { ${fields} };`);
    } else {
      const en = mod.enums.find((e) => e.name === d.name)!;
      const hasPayload = en.variants.some((v) => v.fields.length > 0);
      if (!hasPayload) {
        out.push(`struct Vel_${en.name} { int64_t tag; };`);
      } else {
        out.push(`struct Vel_${en.name} { int64_t tag; union {`);
        for (const v of en.variants) {
          if (v.fields.length === 0) continue;
          const fields = v.fields.map((t, k) => `${fieldCType(t)} _${k};`).join(" ");
          out.push(`    struct { ${fields} } v_${v.name};`);
        }
        out.push(`} data; };`);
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
      for (let i = 0; i < v.fields.length; i++) {
        const ft = v.fields[i]!;
        if (recEnums.has(ft)) {
          out.push(`    ${cType(ft)}* box${i} = (${cType(ft)}*)VEL_ALLOC(sizeof(${cType(ft)}));`);
          out.push(`    if (!box${i}) vel_oom();`);
          out.push(`    *box${i} = p${i};`);
          out.push(`    r.data.v_${v.name}._${i} = box${i};`);
        } else {
          out.push(`    r.data.v_${v.name}._${i} = p${i};`);
        }
      }
      out.push("    return r;");
      out.push("}");
    }
  }
  for (const fn of mod.functions) {
    if ((fn.captures?.length ?? 0) === 0) out.push(`${signature(fn)};`);
  }
  for (const d of decls) out.push(`static const Vel_TypeOps vel_ops_${cId(d.name)};`);
  for (const d of decls) {
    if (d.kind === "struct") {
      emitStructOps(mod.structs.find((s) => s.name === d.name)!, out, mod);
    } else {
      emitEnumOps(mod.enums.find((e) => e.name === d.name)!, out, recEnums);
    }
  }
  for (const fn of mod.functions) {
    if ((fn.captures?.length ?? 0) === 0) continue;
    const fields = fn.captures!.map((c) => `${cType(c.type)} c_${c.name};`).join(" ");
    out.push(`typedef struct ${envName(fn.name)} { ${fields} } ${envName(fn.name)};`);
    const id = cId(fn.name);
    out.push(`static void vel_trace_env_${id}(Vel_Closure* c, Vel_VisitFn visit) {`);
    out.push(`    ${envName(fn.name)}* e = (${envName(fn.name)}*)c->env;`);
    for (const cap of fn.captures!) {
      out.push(`    vel_ops_trace(&${opsSym(cap.type)}, &(e->c_${cap.name}), visit);`);
    }
    out.push("}");
    out.push(`static void vel_drop_env_${id}(Vel_Closure* c) {`);
    out.push(`    ${envName(fn.name)}* e = (${envName(fn.name)}*)c->env;`);
    for (const cap of fn.captures!) {
      out.push(`    vel_ops_drop(&${opsSym(cap.type)}, &(e->c_${cap.name}));`);
    }
    out.push("}");
    out.push(`static const Vel_ClosureOps vel_cops_${id} = { vel_trace_env_${id}, vel_drop_env_${id} };`);
  }
  const litLines = lits.emitLines();
  if (litLines.length > 0) {
    out.push("");
    out.push(...litLines);
  }
  out.push("");
  for (const fn of mod.functions) out.push(`${signature(fn)};`);
  for (const fn of mod.functions) out.push(`${bodySignature(fn)};`);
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
  for (const cf of cfuns) {
    out.push(`${cf.header} {`);
    out.push(...cf.lines);
    out.push("}");
    out.push("");
  }
  for (const cf of cfuns) {
    out.push(`${cf.wrapperHeader} {`);
    out.push(...cf.wrapperLines);
    out.push("}");
    out.push("");
  }
  const mainFn = mod.functions.find((f) => f.name === entry);
  if (!mainFn) throw new Error(`internal error: module has no ${entry} function`);
  out.push("int main(int argc, char** argv) {");
  out.push("    vel_io_set_args(argc, argv);");
  if (mainFn.returnType === "Int") {
    out.push(`    int vel_rc = (int)${cFnName(entry)}();`);
    out.push("    vel_cycle_collect();");
    out.push("    return vel_rc;");
  } else {
    out.push(`    ${cFnName(entry)}();`);
    out.push("    vel_cycle_collect();");
    out.push("    return 0;");
  }
  out.push("}");
  out.push("");
  return out.join("\n");
}
