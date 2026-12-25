// IR builder: lowers the checked AST to typed IR, resolving generics by monomorphization.

import type { Block, Expr, IfStmt, Pattern, Stmt } from "./ast.ts";
import type { CheckResult, FnSig } from "./checker.ts";
import type { Pos } from "./diagnostics.ts";
import type { IrBlock, IrEnum, IrExpr, IrFunction, IrMatchArm, IrModule, IrPattern, IrStmt, IrStruct, IrType } from "./ir.ts";
import { CRYPTO_FUNCTIONS, cryptoExportName } from "./crypto.ts";
import { NET_FUNCTIONS, netExportName } from "./net.ts";
import { TENSOR_PREFIX } from "./tensor.ts";
import { exprType, isListType, listElemType, isMapType, isSetType, mapTypeParts, setElemType, parseFnType } from "./ir.ts";
import type { BindPattern } from "./ast.ts";
import { markLoopBounds } from "./loop_bounds.ts";
import { freshVar, resolve, resolveFully, substitute, typeToString, type Type } from "./types.ts";

const BUILTIN_CALLS = new Set([
  "__time__now_ms", "__time__now_secs", "__time__sleep_ms",
  ...Object.keys(NET_FUNCTIONS).map(netExportName),
  ...Object.keys(CRYPTO_FUNCTIONS).map(cryptoExportName),
  "len", "str", "to_string", "int", "float", "assert",
  "split", "join", "trim", "replace", "contains", "index_of", "starts_with", "ends_with", "upper", "lower",
  "parse_int", "parse_float", "parse_int_or", "parse_float_or", "panic", "char_at", "byte_at", "slice", "from_int", "from_float", "from_codepoint",
  "pop", "insert", "remove_at", "find", "sort", "sort_by", "reverse",
  "abs", "floor", "ceil", "round", "min", "max", "pow", "sqrt", "random", "hash",
]);

class IrBuilder {
  res: CheckResult;
  functions: IrFunction[] = [];
  private instances = new Set<string>();
  private extraEnums: IrEnum[] = [];
  private enumNames = new Map<string, string>();
  private enumShapes = new Map<string, { base: string; variants: { name: string; fields: Type[] }[] }>();
  private extraStructs = new Map<string, IrStruct>();
  private tupleParts = new Map<string, IrType[]>();
  private tupleStrFns = new Map<string, string>();
  private builtinWrapperCount = 0;
  private methodRefCount = 0;
  private freshBind = 0;
  private boxedNow = new Set<string>();

  constructor(res: CheckResult) {
    this.res = res;
  }

  // ---- types ----

  irTypeFrom(t: Type): IrType {
    const r = resolveFully(t);
    switch (r.kind) {
      case "Int":
      case "IntLit":
        return "Int";
      case "Float":
        return "Float";
      case "Bool":
        return "Bool";
      case "String":
        return "String";
      case "Unit":
        return "Unit";
      case "Node":
        return "Int";
      case "Struct":
        return r.name;
      case "Enum":
        return this.enumIrName(r);
      case "List":
        return `List<${this.irTypeFrom(r.elem)}>`;
      case "Map":
        return `Map<${this.irTypeFrom(r.key)},${this.irTypeFrom(r.value)}>`;
      case "Set":
        return `Set<${this.irTypeFrom(r.elem)}>`;
      case "Tuple": {
        const parts = r.elems.map((e) => this.irTypeFrom(e));
        const name = `__Tuple_${parts.map((p) => p.replace(/[^A-Za-z0-9]/g, "_")).join("__")}`;
        if (!this.extraStructs.has(name)) {
          this.tupleParts.set(name, parts);
          const st: IrStruct = { name, fields: parts.map((t, k) => ({ name: `_${k}`, type: t })) };
          this.extraStructs.set(name, st);
        }
        return name;
      }
      case "Fn":
        return `fn(${r.params.map((p) => this.irTypeFrom(p)).join(",")})->${this.irTypeFrom(r.ret)}`;
      case "Var":
        return "Int";
      default:
        throw new Error(`internal error: cannot lower type ${typeToString(r)} to IR`);
    }
  }

  irType(t: Type | undefined, subst: Map<string, Type>): IrType {
    if (!t) throw new Error("internal error: missing type for expression");
    return this.irTypeFrom(substitute(t, subst));
  }

  private typeKey(t: Type): string {
    return typeToString(resolveFully(t));
  }

  private mangleType(t: Type): string {
    const r = resolveFully(t);
    if (r.kind === "List") return `List_${this.mangleType(r.elem)}`;
    if (r.kind === "Map") return `Map_${this.mangleType(r.key)}_${this.mangleType(r.value)}`;
    if (r.kind === "Set") return `Set_${this.mangleType(r.elem)}`;
    if (r.kind === "Tuple") return `Tuple_${r.elems.map((e) => this.mangleType(e)).join("_")}`;
    if (r.kind === "Enum" && r.args.length > 0) return `${r.name}_${r.args.map((a) => this.mangleType(a)).join("_")}`;
    if (r.kind === "Enum" || r.kind === "Struct") return r.name.replace(/[^A-Za-z0-9]/g, "_");
    if (r.kind === "Fn") return `Fn_${r.params.map((p) => this.mangleType(p)).join("_")}_${this.mangleType(r.ret)}`;
    return typeToString(r).replace(/[^A-Za-z0-9]/g, "_");
  }

  /** IR enum name for an enum type; Result<T, E> and Option<T> become concrete enum declarations. */
  private enumIrName(r: Extract<Type, { kind: "Enum" }>): string {
    if (r.args.length === 0) return r.name;
    const key = this.typeKey(r);
    const existing = this.enumNames.get(key);
    if (existing) return existing;
    const name = `${r.name}__${r.args.map((a) => this.mangleType(a)).join("__")}`;
    this.enumNames.set(key, name);
    const base = this.res.enums.get(r.name);
    if (!base || !base.typeParams) throw new Error(`internal error: cannot specialize enum ${r.name}`);
    const map = new Map<string, Type>();
    base.typeParams.forEach((tp, i) => map.set(tp, r.args[i] ?? freshVar()));
    const variants = base.variants.map((v) => ({ name: v.name, fields: v.fields.map((f) => substitute(f, map)) }));
    this.enumShapes.set(name, { base: r.name, variants });
    this.extraEnums.push({ name, variants: variants.map((v) => ({ name: v.name, fields: v.fields.map((f) => this.irTypeFrom(f)) })) });
    return name;
  }

  private enumShape(irName: IrType): { base: string; variants: { name: string; fields: Type[] }[] } {
    const shaped = this.enumShapes.get(irName);
    if (shaped) return shaped;
    const info = this.res.enums.get(irName);
    if (!info) throw new Error(`internal error: unknown enum ${irName}`);
    return { base: info.name, variants: info.variants.map((v) => ({ name: v.name, fields: v.fields })) };
  }

  private irPattern(pattern: Pattern, expected: IrType, subst: Map<string, Type>): IrPattern {
    if (pattern.kind === "wildcard") return { kind: "wildcard", type: expected };
    if (pattern.kind === "binding") return { kind: "binding", name: pattern.name.name, type: expected };
    const info = this.enumShape(expected);
    const variantIndex = info.variants.findIndex((v) => v.name === pattern.variant.name);
    if (variantIndex < 0) throw new Error(`internal error: unknown variant ${pattern.variant.name} in ${expected}`);
    const v = info.variants[variantIndex]!;
    const fields = pattern.fields.map((f, k) => {
      const ft = this.irType(v.fields[k]!, subst);
      return this.irPattern(f, ft, subst);
    });
    return { kind: "variant", type: expected, variant: v.name, variantIndex, fields };
  }

  private matchPattern(pattern: Type, actual: Type, out: Map<string, Type>): void {
    const p = resolve(pattern);
    const a = resolveFully(actual);
    if (p.kind === "Param") {
      out.set(p.name, a);
      return;
    }
    if (p.kind === "List" && a.kind === "List") {
      this.matchPattern(p.elem, a.elem, out);
    }
    if (p.kind === "Map" && a.kind === "Map") {
      this.matchPattern(p.key, a.key, out);
      this.matchPattern(p.value, a.value, out);
    }
    if (p.kind === "Set" && a.kind === "Set") {
      this.matchPattern(p.elem, a.elem, out);
    }
    if (p.kind === "Tuple" && a.kind === "Tuple") {
      for (let k = 0; k < p.elems.length && k < a.elems.length; k++) this.matchPattern(p.elems[k]!, a.elems[k]!, out);
    }
    if (p.kind === "Fn" && a.kind === "Fn") {
      for (let k = 0; k < p.params.length && k < a.params.length; k++) this.matchPattern(p.params[k]!, a.params[k]!, out);
      this.matchPattern(p.ret, a.ret, out);
    }
  }

  // ---- module ----

  build(): IrModule {
    const structs: IrStruct[] = [];
    for (const info of this.res.structs.values()) {
      structs.push({
        name: info.name,
        fields: info.fields.map((f) => ({ name: f.name, type: this.irTypeFrom(f.type) })),
      });
    }
    const enums: IrEnum[] = [];
    for (const info of this.res.enums.values()) {
      if (info.typeParams && info.typeParams.length > 0) continue;
      enums.push({
        name: info.name,
        variants: info.variants.map((v) => ({ name: v.name, fields: v.fields.map((f) => this.irTypeFrom(f)) })),
      });
    }
    for (const sig of this.res.signatures.values()) {
      if (sig.typeParams.length > 0) continue;
      this.functions.push(this.buildFunction(sig, sig.name, new Map()));
    }
    structs.push(...this.extraStructs.values());
    return { functions: this.functions, structs, enums: [...enums, ...this.extraEnums] };
  }

  private buildFunction(sig: FnSig, irName: string, subst: Map<string, Type>): IrFunction {
    const params = sig.params.map((t, k) => ({ name: sig.paramNames[k]!, type: this.irType(t, subst) }));
    const returnType = this.irType(sig.returnType, subst);
    const savedBoxed = this.boxedNow;
    const boxed = new Set<string>(this.res.boxedLocals.get(sig) ?? []);
    for (const c of sig.captures) if (c.boxed) boxed.add(c.name);
    this.boxedNow = boxed;
    const body = this.block(sig.decl.body, subst);
    this.boxedNow = savedBoxed;
    const fn: IrFunction = { name: irName, params, returnType, body, pos: sig.decl.name.pos };
    if (sig.captures.length > 0) {
      fn.captures = sig.captures.map((c) => {
        const t = this.irType(c.type, subst);
        return { name: c.name, type: c.boxed ? `List<${t}>` : t };
      });
    }
    return fn;
  }

  /** Create (or reuse) a concrete copy of a generic function. Returns the IR function name. */
  private instantiate(sig: FnSig, typeArgs: Type[], pos: Pos): string {
    void pos;
    const key = `${sig.name}$${typeArgs.map((t) => this.typeKey(t)).join("$")}`;
    if (this.instances.has(key)) return key;
    this.instances.add(key);
    const subst = new Map<string, Type>();
    sig.typeParams.forEach((tp, i) => subst.set(tp, resolveFully(typeArgs[i]!)));
    const stub: IrFunction = { name: key, params: [], returnType: "Unit", body: { stmts: [] }, pos: sig.decl.name.pos };
    this.functions.push(stub);
    Object.assign(stub, this.buildFunction(sig, key, subst));
    return key;
  }

  // ---- statements ----

  block(b: Block, subst: Map<string, Type>): IrBlock {
    const stmts: IrStmt[] = [];
    for (const s of b.stmts) {
      if (s.kind === "nested_fn") continue;
      stmts.push(...this.stmt(s, subst));
    }
    return { stmts };
  }

  private ifStmt(s: IfStmt, subst: Map<string, Type>): IrStmt {
    let elseBlock: IrBlock | null = null;
    if (s.else) {
      if ("stmts" in s.else) elseBlock = this.block(s.else, subst);
      else elseBlock = { stmts: [...this.stmt(s.else, subst)] };
    }
    return { kind: "if", cond: this.expr(s.cond, subst), then: this.block(s.then, subst), else: elseBlock, pos: s.pos };
  }

  private destructurePattern(pattern: BindPattern, base: IrExpr, mutable: boolean, pos: Pos): IrStmt[] {
    if (pattern.kind === "wildcard") return [];
    if (pattern.kind === "name") {
      return [{ kind: "let", name: pattern.name.name, mutable, type: exprType(base), init: base, pos: pattern.name.pos }];
    }
    const baseType = exprType(base);
    const parts = this.tupleParts.get(baseType);
    if (!parts) throw new Error(`internal error: cannot destructure non-tuple IR type ${baseType}`);
    const out: IrStmt[] = [];
    for (let k = 0; k < pattern.elems.length; k++) {
      const field: IrExpr = { kind: "field", base, field: `_${k}`, type: parts[k]!, pos };
      if (pattern.elems[k]!.kind === "tuple") {
        // Bind the nested tuple once so wildcards do not re-evaluate a field.
        const temp = `__pat_${this.freshBind++}`;
        out.push({ kind: "let", name: temp, mutable: false, type: parts[k]!, init: field, pos });
        out.push(...this.destructurePattern(pattern.elems[k]!, { kind: "var", name: temp, type: parts[k]!, pos }, mutable, pos));
      } else {
        out.push(...this.destructurePattern(pattern.elems[k]!, field, mutable, pos));
      }
    }
    return out;
  }

  private stmt(s: Stmt, subst: Map<string, Type>): IrStmt[] {
    switch (s.kind) {
      case "let":
      case "var": {
        const init = this.expr(s.init, subst);
        const mutable = s.kind === "var";
        if (s.pattern.kind === "name") {
          const varName = s.pattern.name.name;
          if (this.boxedNow.has(varName)) {
            const elemType = exprType(init);
            const cellType = `List<${elemType}>`;
            const cell: IrExpr = { kind: "list", elems: [init], elemType, type: cellType, pos: s.init.pos };
            return [{ kind: "let", name: varName, mutable, type: cellType, init: cell, pos: s.pattern.name.pos }];
          }
          return [{ kind: "let", name: s.pattern.name.name, mutable, type: exprType(init), init, pos: s.pattern.name.pos }];
        }
        if (s.pattern.kind === "wildcard") {
          return [{ kind: "expr", expr: init, pos: s.pos }];
        }
        const temp = `__pat_${this.freshBind++}`;
        const first: IrStmt = { kind: "let", name: temp, mutable: false, type: exprType(init), init, pos: s.pos };
        const base: IrExpr = { kind: "var", name: temp, type: exprType(init), pos: s.pos };
        return [first, ...this.destructurePattern(s.pattern, base, mutable, s.pos)];
      }
      case "assign": {
        const value = this.expr(s.value, subst);
        const target = s.target;
        if (target.kind === "field") {
          const t = this.expr(target, subst);
          return [{ kind: "field_assign", target: t, field: target.field.name, fieldType: exprType(t), value, pos: s.pos }];
        }
        if (target.kind === "index") {
          const list = this.expr(target.base, subst);
          const index = this.expr(target.index, subst);
          const listType = exprType(list);
          const elemType = listElemType(listType);
          if (elemType === null) throw new Error("internal error: list assignment on a non-list");
          const set: IrExpr = { kind: "list_set", list, index, value, elemType, pos: s.pos };
          return [{ kind: "expr", expr: set, pos: s.pos }];
        }
        if (target.kind !== "ident") throw new Error("internal error: bad assignment target");
        if (this.boxedNow.has(target.name)) {
          const elemType = exprType(value);
          const cellType = `List<${elemType}>`;
          const list: IrExpr = { kind: "var", name: target.name, type: cellType, pos: target.pos };
          const index: IrExpr = { kind: "int", value: 0n, pos: s.pos };
          const set: IrExpr = { kind: "list_set", list, index, value, elemType, pos: s.pos };
          return [{ kind: "expr", expr: set, pos: s.pos }];
        }
        return [{ kind: "assign", name: target.name, type: exprType(value), value, pos: s.pos }];
      }
      case "if":
        return [this.ifStmt(s, subst)];
      case "while":
        return [{ kind: "while", cond: this.expr(s.cond, subst), body: this.block(s.body, subst), pos: s.pos }];
      case "for": {
        const iterable = this.expr(s.iterable, subst);
        const varType = listElemType(exprType(iterable));
        if (varType === null) throw new Error("internal error: for loop over a non-list");
        const body = this.block(s.body, subst);
        if (s.pattern.kind === "name") {
          return [{ kind: "for", varName: s.pattern.name.name, varType, iterable, body, pos: s.pos }];
        }
        const temp = `__for_${this.freshBind++}`;
        const base: IrExpr = { kind: "var", name: temp, type: varType, pos: s.pos };
        const prefix = s.pattern.kind === "tuple" ? this.destructurePattern(s.pattern, base, false, s.pos) : [];
        return [{ kind: "for", varName: temp, varType, iterable, body: { stmts: [...prefix, ...body.stmts] }, pos: s.pos }];
      }
      case "return": {
        if (!s.value) return [{ kind: "return", value: null, valueType: "Unit", pos: s.pos }];
        const value = this.expr(s.value, subst);
        return [{ kind: "return", value, valueType: exprType(value), pos: s.pos }];
      }
      case "break":
        return [{ kind: "break", pos: s.pos }];
      case "continue":
        return [{ kind: "continue", pos: s.pos }];
      case "expr_stmt":
        return [{ kind: "expr", expr: this.expr(s.expr, subst), pos: s.pos }];
      case "nested_fn":
        throw new Error("internal error: nested function statement was not removed");
    }
  }

  // ---- expressions ----

  private exprType(e: Expr, subst: Map<string, Type>): IrType {
    return this.irType(this.res.exprTypes.get(e), subst);
  }

  private instantiateCall(e: Extract<Expr, { kind: "call" }>, args: IrExpr[], subst: Map<string, Type>): string {
    const sig = this.res.callTargets.get(e)!;
    const stored = this.res.callTypeArgs.get(e);
    if (stored) {
      const typeArgs = stored.map((t) => resolveFully(substitute(t, subst)));
      void args;
      return this.instantiate(sig, typeArgs, e.pos);
    }
    const map = new Map<string, Type>();
    for (let k = 0; k < sig.params.length; k++) {
      const actual = substitute(this.res.exprTypes.get(e.args[k]!)!, subst);
      this.matchPattern(sig.params[k]!, actual, map);
    }
    const typeArgs = sig.typeParams.map((tp) => {
      const t = map.get(tp);
      if (!t) throw new Error(`internal error: cannot infer type parameter ${tp} of ${sig.name}`);
      return resolveFully(t);
    });
    void args;
    return this.instantiate(sig, typeArgs, e.pos);
  }

  private makeClosure(sig: FnSig, fnType: IrType, pos: Pos, subst: Map<string, Type>, fnName?: string): IrExpr {
    const captures = sig.captures.map((c) => {
      const baseType = this.irType(c.type, subst);
      const type = c.boxed ? `List<${baseType}>` : baseType;
      return { name: c.name, type, value: { kind: "var", name: c.name, type, pos } as IrExpr };
    });
    return { kind: "closure", fnName: fnName ?? sig.name, fnType, captures, type: fnType, pos };
  }

  private concatExpr(left: IrExpr, right: IrExpr, pos: Pos): IrExpr {
    return { kind: "binary", op: "+", left, right, type: "String", operandType: "String", pos };
  }

  /** Lower `value.unwrap()` and `value.expect(message)` to a match with a panic arm. */
  private unwrapExpr(e: Extract<Expr, { kind: "method_call" }>, baseType: Extract<Type, { kind: "Enum" }>, subst: Map<string, Type>): IrExpr {
    const base = this.expr(e.base, subst);
    const resultType = this.exprType(e, subst);
    const method = e.method.name;
    if (method !== "unwrap" && method !== "expect") return this.optionResultMethod(e, baseType, base, resultType, subst);
    const where = ` at ${e.method.pos.file}:${e.method.pos.line}`;
    const isOption = baseType.name === "Option";
    const bindName = `__unwrap_${this.freshBind++}`;
    const okVar: IrExpr = { kind: "var", name: bindName, type: resultType, pos: e.pos };
    let panicMsg: IrExpr;
    if (method === "unwrap") {
      if (isOption) {
        panicMsg = { kind: "string", value: `called unwrap on Option::None${where}`, pos: e.pos };
      } else {
        const errType = this.irTypeFrom(baseType.args[1] ?? freshVar());
        if (errType === "String") {
          const payload: IrExpr = { kind: "var", name: bindName, type: "String", pos: e.pos };
          panicMsg = this.concatExpr(
            this.concatExpr({ kind: "string", value: "called unwrap on Result::Err: ", pos: e.pos }, payload, e.pos),
            { kind: "string", value: where, pos: e.pos },
            e.pos,
          );
        } else {
          panicMsg = { kind: "string", value: `called unwrap on Result::Err${where}`, pos: e.pos };
        }
      }
    } else {
      const raw = this.expr(e.args[0]!, subst);
      if (isOption) {
        panicMsg = this.concatExpr(raw, { kind: "string", value: where, pos: e.pos }, e.pos);
      } else {
        const errType = this.irTypeFrom(baseType.args[1] ?? freshVar());
        if (errType === "String") {
          const payload: IrExpr = { kind: "var", name: bindName, type: "String", pos: e.pos };
          const withMsg = this.concatExpr(raw, { kind: "string", value: ": ", pos: e.pos }, e.pos);
          panicMsg = this.concatExpr(
            this.concatExpr(withMsg, payload, e.pos),
            { kind: "string", value: where, pos: e.pos },
            e.pos,
          );
        } else {
          panicMsg = this.concatExpr(raw, { kind: "string", value: where, pos: e.pos }, e.pos);
        }
      }
    }
    const panicExpr: IrExpr = { kind: "builtin", name: "panic", args: [panicMsg], argTypes: ["String"], type: resultType, pos: e.method.pos };
    const okVariant = isOption ? "Some" : "Ok";
    const errVariant = isOption ? "None" : "Err";
    const errType = isOption ? "String" : this.irTypeFrom(baseType.args[1] ?? freshVar());
    return {
      kind: "match",
      scrutinee: base,
      scrutineeType: exprType(base),
      arms: [
        {
          pattern: { kind: "variant", type: exprType(base), variant: okVariant, variantIndex: 0, fields: [{ kind: "binding", name: bindName, type: resultType }] },
          guard: null,
          body: okVar,
        },
        {
          pattern: {
            kind: "variant",
            type: exprType(base),
            variant: errVariant,
            variantIndex: 1,
            fields: isOption ? [] : [{ kind: "binding", name: bindName, type: errType }],
          },
          guard: null,
          body: panicExpr,
        },
      ],
      type: resultType,
      pos: e.pos,
    };
  }

  private irVariant(enumIr: IrType, variant: string, variantIndex: number, args: IrExpr[], type: IrType, pos: Pos): IrExpr {
    return { kind: "variant", enumName: enumIr, variant, variantIndex, args, type, pos };
  }

  private applyFn(fn: IrExpr, arg: IrExpr, ret: IrType, pos: Pos): IrExpr {
    const fnType = exprType(fn);
    return { kind: "call_fn", callee: fn, fnType, args: [arg], type: ret, pos };
  }

  private optionResultMethod(
    e: Extract<Expr, { kind: "method_call" }>,
    baseType: Extract<Type, { kind: "Enum" }>,
    base: IrExpr,
    resultType: IrType,
    subst: Map<string, Type>,
  ): IrExpr {
    const method = e.method.name;
    const isOption = baseType.name === "Option";
    const scrutT = exprType(base);
    const bindT = isOption ? this.irTypeFrom(baseType.args[0] ?? freshVar()) : this.irTypeFrom(baseType.args[0] ?? freshVar());
    const bindE = isOption ? "Unit" : this.irTypeFrom(baseType.args[1] ?? freshVar());
    const okName = isOption ? "Some" : "Ok";
    const errName = isOption ? "None" : "Err";
    const outBase = resolveFully(substitute(this.res.exprTypes.get(e)!, subst));
    const outT = outBase.kind === "Enum" && outBase.args.length > 0 ? this.irTypeFrom(outBase.args[0]!) : resultType;
    const outE = outBase.kind === "Enum" && outBase.args.length > 1 ? this.irTypeFrom(outBase.args[1]!) : bindE;
    const pos = e.pos;
    const arm = (variant: string, variantIndex: number, bindings: { name: string; type: IrType }[], body: IrExpr): IrMatchArm => ({
      pattern: {
        kind: "variant",
        type: scrutT,
        variant,
        variantIndex,
        fields: bindings.map((b) => (b.name === "_" ? { kind: "wildcard", type: b.type } : { kind: "binding", name: b.name, type: b.type })),
      },
      guard: null,
      body,
    });
    const xName = `__or_${this.freshBind++}`;
    const errBindName = `__or_e_${this.freshBind++}`;
    const xVar: IrExpr = { kind: "var", name: xName, type: bindT, pos };
    const errVar: IrExpr = { kind: "var", name: errBindName, type: bindE, pos };
    const boolLit = (value: boolean): IrExpr => ({ kind: "bool", value, pos });
    const neverName = `__or_none_${this.freshBind++}`;
    const neverVar: IrExpr = { kind: "var", name: neverName, type: "Unit", pos };
    const finish = (arms: IrMatchArm[]): IrExpr => ({
      kind: "match",
      scrutinee: base,
      scrutineeType: scrutT,
      arms,
      type: resultType,
      pos,
    });
    if (method === "unwrap_or") {
      const def = this.expr(e.args[0]!, subst);
      if (isOption) {
        return finish([
          arm(okName, 0, [{ name: xName, type: bindT }], xVar),
          arm(errName, 1, [], def),
        ]);
      }
      return finish([
        arm(okName, 0, [{ name: xName, type: bindT }], xVar),
        arm(errName, 1, [{ name: errBindName, type: bindE }], def),
      ]);
    }
    if (method === "is_some" || method === "is_none") {
      const yes = method === "is_some";
      return finish([
        arm("Some", 0, [{ name: neverName, type: bindT }], boolLit(yes)),
        arm("None", 1, [], boolLit(!yes)),
      ]);
    }
    if (method === "is_ok" || method === "is_err") {
      const yes = method === "is_ok";
      return finish([
        arm("Ok", 0, [{ name: neverName, type: bindT }], boolLit(yes)),
        arm("Err", 1, [{ name: neverName, type: bindE }], boolLit(!yes)),
      ]);
    }
    if (method === "map") {
      const fn = this.expr(e.args[0]!, subst);
      if (isOption) {
        const mapped = this.applyFn(fn, xVar, outT, pos);
        return finish([
          arm("Some", 0, [{ name: xName, type: bindT }], this.irVariant(resultType, "Some", 0, [mapped], resultType, pos)),
          arm("None", 1, [], this.irVariant(resultType, "None", 1, [], resultType, pos)),
        ]);
      }
      const mapped = this.applyFn(fn, xVar, outT, pos);
      return finish([
        arm("Ok", 0, [{ name: xName, type: bindT }], this.irVariant(resultType, "Ok", 0, [mapped], resultType, pos)),
        arm("Err", 1, [{ name: errBindName, type: bindE }], this.irVariant(resultType, "Err", 1, [errVar], resultType, pos)),
      ]);
    }
    if (method === "map_err") {
      const fn = this.expr(e.args[0]!, subst);
      const mapped = this.applyFn(fn, errVar, outE, pos);
      return finish([
        arm("Ok", 0, [{ name: xName, type: bindT }], this.irVariant(resultType, "Ok", 0, [xVar], resultType, pos)),
        arm("Err", 1, [{ name: errBindName, type: bindE }], this.irVariant(resultType, "Err", 1, [mapped], resultType, pos)),
      ]);
    }
    if (method === "and_then") {
      const fn = this.expr(e.args[0]!, subst);
      if (isOption) {
        const next = this.applyFn(fn, xVar, resultType, pos);
        return finish([
          arm("Some", 0, [{ name: xName, type: bindT }], next),
          arm("None", 1, [], this.irVariant(resultType, "None", 1, [], resultType, pos)),
        ]);
      }
      const next = this.applyFn(fn, xVar, resultType, pos);
      return finish([
        arm("Ok", 0, [{ name: xName, type: bindT }], next),
        arm("Err", 1, [{ name: errBindName, type: bindE }], this.irVariant(resultType, "Err", 1, [errVar], resultType, pos)),
      ]);
    }
    if (method === "ok_or") {
      const errExpr = this.expr(e.args[0]!, subst);
      return finish([
        arm("Some", 0, [{ name: xName, type: bindT }], this.irVariant(resultType, "Ok", 0, [xVar], resultType, pos)),
        arm("None", 1, [], this.irVariant(resultType, "Err", 1, [errExpr], resultType, pos)),
      ]);
    }
    void neverVar;
    void okName;
    void outT;
    throw new Error(`internal error: unknown Option/Result method ${method}`);
  }

  private tupleStrFn(tupleType: IrType, pos: Pos): string {
    const cached = this.tupleStrFns.get(tupleType);
    if (cached) return cached;
    const parts = this.tupleParts.get(tupleType);
    if (!parts) throw new Error(`internal error: ${tupleType} is not a tuple struct`);
    const name = `__vel_tuple_str_${this.tupleStrFns.size}`;
    this.tupleStrFns.set(tupleType, name);
    const base: IrExpr = { kind: "var", name: "__t", type: tupleType, pos };
    const pieces: IrExpr[] = [{ kind: "string", value: "(", pos }];
    for (let k = 0; k < parts.length; k++) {
      if (k > 0) pieces.push({ kind: "string", value: ", ", pos });
      const field: IrExpr = { kind: "field", base, field: `_${k}`, type: parts[k]!, pos };
      if (this.tupleParts.has(parts[k]!)) {
        pieces.push(this.tupleStrCall(field, pos));
      } else {
        pieces.push({ kind: "builtin", name: "str", args: [field], argTypes: [parts[k]!], type: "String", pos });
      }
    }
    pieces.push({ kind: "string", value: ")", pos });
    let acc = pieces[0]!;
    for (let k = 1; k < pieces.length; k++) acc = this.concatExpr(acc, pieces[k]!, pos);
    const fn: IrFunction = {
      name,
      params: [{ name: "__t", type: tupleType }],
      returnType: "String",
      body: { stmts: [{ kind: "return", value: acc, valueType: "String", pos }] },
      pos,
    };
    this.functions.push(fn);
    return name;
  }

  private tupleStrCall(arg: IrExpr, pos: Pos): IrExpr {
    const type = exprType(arg);
    const name = this.tupleStrFn(type, pos);
    return { kind: "call", name, args: [arg], type: "String", pos };
  }

  private makeBuiltinClosure(name: string, fnType: IrType, pos: Pos): IrExpr {
    const { params, ret } = parseFnType(fnType);
    const pnames = params.map((_, k) => `__bp${k}`);
    const vars: IrExpr[] = params.map((t, k) => ({ kind: "var", name: pnames[k]!, type: t, pos }));
    const fnName = `__vel_builtin_${name}_${this.builtinWrapperCount++}`;
    let bodyExpr: IrExpr;
    if (name === "print") {
      bodyExpr = { kind: "print", arg: vars[0]!, argType: params[0]!, pos };
    } else if (name === "push") {
      const elemType = listElemType(params[0]!);
      if (elemType === null) throw new Error("internal error: push builtin value without a list");
      bodyExpr = { kind: "push", list: vars[0]!, value: vars[1]!, elemType, pos };
    } else if (name === "map" || name === "filter") {
      const elemType = listElemType(params[0]!);
      if (elemType === null) throw new Error(`internal error: ${name} builtin value without a list`);
      const fnType2 = params[1]!;
      if (name === "map") {
        const outType = listElemType(ret);
        if (outType === null) throw new Error("internal error: map builtin value without a list result");
        bodyExpr = { kind: "map", list: vars[0]!, fn: vars[1]!, fnType: fnType2, elemType, outType, type: ret, pos };
      } else {
        bodyExpr = { kind: "filter", list: vars[0]!, fn: vars[1]!, fnType: fnType2, elemType, type: ret, pos };
      }
    } else if (name === "fold") {
      const elemType = listElemType(params[0]!);
      if (elemType === null) throw new Error("internal error: fold builtin value without a list");
      bodyExpr = { kind: "fold", list: vars[0]!, init: vars[1]!, fn: vars[2]!, fnType: params[2]!, elemType, accType: params[1]!, type: ret, pos };
    } else {
      bodyExpr = {
        kind: "builtin",
        name: name === "to_string" ? "str" : name,
        args: vars,
        argTypes: params,
        type: ret,
        pos,
      };
    }
    const stmts: IrStmt[] = ret === "Unit" ? [{ kind: "expr", expr: bodyExpr, pos }] : [{ kind: "return", value: bodyExpr, valueType: ret, pos }];
    this.functions.push({
      name: fnName,
      params: params.map((t, k) => ({ name: pnames[k]!, type: t })),
      returnType: ret,
      body: { stmts },
      pos,
    });
    return { kind: "closure", fnName, fnType, captures: [], type: fnType, pos };
  }

  private makeMethodRefClosure(e: Extract<Expr, { kind: "field" }>, sig: FnSig, subst: Map<string, Type>): IrExpr {
    const fnType = this.exprType(e, subst);
    const base = this.expr(e.base, subst);
    const baseType = exprType(base);
    const params = sig.params.slice(1).map((t, k) => ({ name: `__mp${k}`, type: this.irType(t, subst) }));
    const returnType = this.irType(sig.returnType, subst);
    const fnName = `__vel_mref_${this.methodRefCount++}`;
    const selfVar: IrExpr = { kind: "var", name: "__self", type: baseType, pos: e.pos };
    const argVars: IrExpr[] = params.map((p) => ({ kind: "var", name: p.name, type: p.type, pos: e.pos }));
    const call: IrExpr = { kind: "call", name: sig.name, args: [selfVar, ...argVars], type: returnType, pos: e.pos };
    this.functions.push({
      name: fnName,
      params,
      returnType,
      body: { stmts: [{ kind: "return", value: call, valueType: returnType, pos: e.pos }] },
      captures: [{ name: "__self", type: baseType }],
      pos: e.pos,
    });
    return {
      kind: "closure",
      fnName,
      fnType,
      captures: [{ name: "__self", type: baseType, value: base }],
      type: fnType,
      pos: e.pos,
    };
  }

  expr(e: Expr, subst: Map<string, Type>): IrExpr {
    switch (e.kind) {
      case "int":
        if (this.res.floatLits.has(e)) return { kind: "float", value: Number(e.value), pos: e.pos };
        return { kind: "int", value: e.value, pos: e.pos };
      case "float":
        return { kind: "float", value: e.value, pos: e.pos };
      case "bool":
        return { kind: "bool", value: e.value, pos: e.pos };
      case "string":
        return { kind: "string", value: e.value, pos: e.pos };
      case "ident": {
        const builtinType = this.res.builtinValues.get(e);
        if (builtinType) {
          return this.makeBuiltinClosure(e.name, this.exprType(e, subst), e.pos);
        }
        const gref = this.res.genericRefs.get(e);
        if (gref) {
          const concreteArgs = gref.typeArgs.map((t) => resolveFully(substitute(t, subst)));
          const irName = this.instantiate(gref.sig, concreteArgs, e.pos);
          return this.makeClosure(gref.sig, this.exprType(e, subst), e.pos, subst, irName);
        }
        const sig = this.res.fnRefs.get(e);
        if (sig) return this.makeClosure(sig, this.exprType(e, subst), e.pos, subst);
        if (this.boxedNow.has(e.name)) {
          const type = this.exprType(e, subst);
          const cellType = `List<${type}>`;
          const list: IrExpr = { kind: "var", name: e.name, type: cellType, pos: e.pos };
          const index: IrExpr = { kind: "int", value: 0n, pos: e.pos };
          return { kind: "index", base: list, index, baseType: cellType, elemType: type, type, pos: e.pos };
        }
        return { kind: "var", name: e.name, type: this.exprType(e, subst), pos: e.pos };
      }
      case "method_call": {
        const fieldType = this.res.fieldCalls.get(e);
        if (fieldType) {
          const base = this.expr(e.base, subst);
          const callee: IrExpr = {
            kind: "field",
            base,
            field: e.method.name,
            type: this.irType(fieldType, subst),
            pos: e.method.pos,
          };
          const args = e.args.map((a) => this.expr(a, subst));
          return { kind: "call_fn", callee, fnType: exprType(callee), args, type: this.exprType(e, subst), pos: e.pos };
        }
        const baseType = resolve(this.res.exprTypes.get(e.base)!);
        if (baseType.kind === "Enum" && (baseType.name === "Result" || baseType.name === "Option")) {
          return this.unwrapExpr(e, baseType, subst);
        }
        const fullBase = resolveFully(substitute(this.res.exprTypes.get(e.base)!, subst));
        if (fullBase.kind === "List" && (e.method.name === "map" || e.method.name === "filter" || e.method.name === "fold")) {
          const list = this.expr(e.base, subst);
          const elemType = this.irTypeFrom(fullBase.elem);
          const type = this.exprType(e, subst);
          if (e.method.name === "fold") {
            const init = this.expr(e.args[0]!, subst);
            const fn = this.expr(e.args[1]!, subst);
            return { kind: "fold", list, init, fn, fnType: exprType(fn), elemType, accType: exprType(init), type, pos: e.pos };
          }
          const fn = this.expr(e.args[0]!, subst);
          const fnType = exprType(fn);
          if (e.method.name === "map") {
            const outType = parseFnType(fnType).ret;
            return { kind: "map", list, fn, fnType, elemType, outType, type, pos: e.pos };
          }
          return { kind: "filter", list, fn, fnType, elemType, type, pos: e.pos };
        }
        if (fullBase.kind === "Map" || fullBase.kind === "Set") {
          const container = fullBase.kind === "Map" ? "map" : "set";
          const keyType = fullBase.kind === "Map" ? this.irTypeFrom(fullBase.key) : this.irTypeFrom(fullBase.elem);
          const valueType = fullBase.kind === "Map" ? this.irTypeFrom(fullBase.value) : "Bool";
          const op = e.method.name as Extract<IrExpr, { kind: "collection" }>["op"];
          return {
            kind: "collection",
            container,
            op,
            base: this.expr(e.base, subst),
            args: e.args.map((a) => this.expr(a, subst)),
            keyType,
            valueType,
            type: this.exprType(e, subst),
            pos: e.pos,
          };
        }
        const sig = this.res.methodCalls.get(e)!;
        const base = this.expr(e.base, subst);
        const args = e.args.map((a) => this.expr(a, subst));
        return { kind: "call", name: sig.name, args: [base, ...args], type: this.exprType(e, subst), pos: e.pos };
      }
      case "call": {
        if (e.calleeExpr) {
          const args = e.args.map((a) => this.expr(a, subst));
          const callee = this.expr(e.calleeExpr, subst);
          const fnType = exprType(callee);
          return { kind: "call_fn", callee, fnType, args, type: this.exprType(e, subst), pos: e.pos };
        }
        if (e.callee === "print") {
          const arg = this.expr(e.args[0]!, subst);
          if (this.tupleParts.has(exprType(arg))) {
            const text = this.tupleStrCall(arg, e.pos);
            return { kind: "print", arg: text, argType: "String", pos: e.pos };
          }
          return { kind: "print", arg, argType: exprType(arg), pos: e.pos };
        }
        if ((e.callee === "str" || e.callee === "to_string") && e.args.length === 1) {
          const arg = this.expr(e.args[0]!, subst);
          if (this.tupleParts.has(exprType(arg))) return this.tupleStrCall(arg, e.pos);
        }
        if (e.callee === "push") {
          const list = this.expr(e.args[0]!, subst);
          const value = this.expr(e.args[1]!, subst);
          const elemType = listElemType(exprType(list));
          if (elemType === null) throw new Error("internal error: push on a non-list");
          return { kind: "push", list, value, elemType, pos: e.pos };
        }
        if (BUILTIN_CALLS.has(e.callee)) {
          const args = e.args.map((a) => this.expr(a, subst));
          return {
            kind: "builtin",
            name: e.callee === "to_string" ? "str" : e.callee,
            args,
            argTypes: args.map((a) => exprType(a)),
            type: this.exprType(e, subst),
            pos: e.pos,
          };
        }
        if (e.callee === "map" || e.callee === "filter") {
          const list = this.expr(e.args[0]!, subst);
          const fn = this.expr(e.args[1]!, subst);
          const fnType = exprType(fn);
          const elemType = listElemType(exprType(list));
          if (elemType === null) throw new Error("internal error: map/filter over a non-list");
          const type = this.exprType(e, subst);
          if (e.callee === "map") {
            const outType = parseFnType(fnType).ret;
            return { kind: "map", list, fn, fnType, elemType, outType, type, pos: e.pos };
          }
          return { kind: "filter", list, fn, fnType, elemType, type, pos: e.pos };
        }
        if (e.callee === "fold") {
          const list = this.expr(e.args[0]!, subst);
          const init = this.expr(e.args[1]!, subst);
          const fn = this.expr(e.args[2]!, subst);
          const fnType = exprType(fn);
          const elemType = listElemType(exprType(list));
          if (elemType === null) throw new Error("internal error: fold over a non-list");
          const accType = exprType(init);
          return { kind: "fold", list, init, fn, fnType, elemType, accType, type: this.exprType(e, subst), pos: e.pos };
        }
        const args = e.args.map((a) => this.expr(a, subst));
        const mathOp = this.res.mathCalls.get(e);
        if (mathOp !== undefined) {
          if (mathOp === "PI" || mathOp === "E") {
            return { kind: "float", value: mathOp === "PI" ? Math.PI : Math.E, pos: e.pos };
          }
          return {
            kind: "builtin",
            name: `math.${mathOp}`,
            args,
            argTypes: args.map((a) => exprType(a)),
            type: this.exprType(e, subst),
            pos: e.pos,
          };
        }
        const webOp = this.res.webCalls.get(e);
        if (webOp !== undefined) {
          return { kind: "web", op: webOp, args, type: this.exprType(e, subst), pos: e.pos };
        }
        const ioOp = this.res.ioCalls.get(e);
        if (ioOp !== undefined) {
          return { kind: "io", op: ioOp, args, type: this.exprType(e, subst), pos: e.pos };
        }
        const valueCall = this.res.valueCalls.get(e);
        if (valueCall !== undefined) {
          const calleeType = this.irType(valueCall, subst);
          const callee: IrExpr = { kind: "var", name: e.callee, type: calleeType, pos: e.calleePos };
          return { kind: "call_fn", callee, fnType: calleeType, args, type: this.exprType(e, subst), pos: e.pos };
        }
        const sig = this.res.callTargets.get(e)!;
        if (sig.captures.length > 0) {
          const fnType = this.irType({ kind: "Fn", params: sig.params, ret: sig.returnType }, subst);
          const callee = this.makeClosure(sig, fnType, e.calleePos, subst);
          return { kind: "call_fn", callee, fnType, args, type: this.exprType(e, subst), pos: e.pos };
        }
        const name = sig.typeParams.length > 0 ? this.instantiateCall(e, args, subst) : sig.name;
        return { kind: "call", name, args, type: this.exprType(e, subst), pos: e.pos };
      }
      case "unary": {
        const operand = this.expr(e.operand, subst);
        return { kind: "unary", op: e.op, operand, type: this.exprType(e, subst), operandType: exprType(operand), pos: e.pos };
      }
      case "binary": {
        const left = this.expr(e.left, subst);
        const right = this.expr(e.right, subst);
        const tensorOp = this.res.tensorBinary.get(e);
        if (tensorOp !== undefined) {
          const isRev = tensorOp === "scale_rev";
          const fn = TENSOR_PREFIX + (isRev ? "scale" : tensorOp);
          const args = isRev ? [right, left] : [left, right];
          return { kind: "call", name: fn, args, type: this.exprType(e, subst), pos: e.pos };
        }
        if (e.op === "==" || e.op === "!=") {
          const operandType = resolveFully(substitute(this.res.exprTypes.get(e.left)!, subst));
          if (operandType.kind === "List" || operandType.kind === "Map" || operandType.kind === "Set" || operandType.kind === "Tuple") {
            const eq: IrExpr = {
              kind: "builtin",
              name: "eq",
              args: [left, right],
              argTypes: [exprType(left), exprType(right)],
              type: "Bool",
              pos: e.pos,
            };
            if (e.op === "==") return eq;
            return { kind: "unary", op: "!", operand: eq, type: "Bool", operandType: "Bool", pos: e.pos };
          }
        }
        return { kind: "binary", op: e.op, left, right, type: this.exprType(e, subst), operandType: exprType(left), pos: e.pos };
      }
      case "struct_lit": {
        const info = this.res.structs.get(e.structName)!;
        const fields = e.fields.map((f) => {
          const fd = info.fields.find((x) => x.name === f.name.name)!;
          return { name: f.name.name, type: this.irType(fd.type, subst), value: this.expr(f.value, subst) };
        });
        return { kind: "struct_lit", name: e.structName, fields, type: e.structName, pos: e.pos };
      }
      case "field": {
        const mref = this.res.methodRefs.get(e);
        if (mref) return this.makeMethodRefClosure(e, mref, subst);
        const base = this.expr(e.base, subst);
        const fieldName = /^[0-9]+$/.test(e.field.name) ? `_${e.field.name}` : e.field.name;
        return { kind: "field", base, field: fieldName, type: this.exprType(e, subst), pos: e.pos };
      }
      case "tuple": {
        const type = this.exprType(e, subst);
        const parts = this.tupleParts.get(type);
        if (!parts) throw new Error(`internal error: tuple expression has non-tuple type ${type}`);
        const fields = e.elems.map((el, k) => ({ name: `_${k}`, type: parts[k]!, value: this.expr(el, subst) }));
        return { kind: "struct_lit", name: type, fields, type, pos: e.pos };
      }
      case "fn_expr": {
        const sig = this.res.lambdaSigs.get(e);
        if (!sig) throw new Error("internal error: anonymous function has no signature");
        const fnType = this.exprType(e, subst);
        return this.makeClosure(sig, fnType, e.pos, subst);
      }
      case "variant": {
        const full = resolveFully(substitute(this.res.exprTypes.get(e)!, subst));
        if (full.kind === "Map" || full.kind === "Set") {
          const container = full.kind === "Map" ? "map" : "set";
          const keyType = full.kind === "Map" ? this.irTypeFrom(full.key) : this.irTypeFrom(full.elem);
          const valueType = full.kind === "Map" ? this.irTypeFrom(full.value) : "Bool";
          return {
            kind: "collection",
            container,
            op: "new",
            base: null,
            args: [],
            keyType,
            valueType,
            type: this.irTypeFrom(full),
            pos: e.pos,
          };
        }
        const enumT = this.exprType(e, subst);
        const info = this.enumShape(enumT);
        const variantIndex = info.variants.findIndex((v) => v.name === e.variant.name);
        const args = e.args.map((a) => this.expr(a, subst));
        return { kind: "variant", enumName: enumT, variant: e.variant.name, variantIndex, args, type: enumT, pos: e.pos };
      }
      case "match": {
        const scrutinee = this.expr(e.scrutinee, subst);
        const scrutineeType = exprType(scrutinee);
        const arms: IrMatchArm[] = e.arms.map((arm) => ({
          pattern: this.irPattern(arm.pattern, scrutineeType, subst),
          guard: arm.guard ? this.expr(arm.guard, subst) : null,
          body: this.expr(arm.body, subst),
        }));
        return { kind: "match", scrutinee, scrutineeType, arms, type: this.exprType(e, subst), pos: e.pos };
      }
      case "try": {
        const inner = this.expr(e.expr, subst);
        const argType = exprType(inner);
        const baseT = resolve(this.res.exprTypes.get(e.expr)!);
        if (baseT.kind !== "Enum" || (baseT.name !== "Result" && baseT.name !== "Option")) throw new Error("internal error: try on a non-result value");
        return { kind: "try", expr: inner, enumName: argType, enumKind: baseT.name === "Result" ? "result" : "option", type: this.exprType(e, subst), pos: e.pos };
      }
      case "list": {
        const type = this.exprType(e, subst);
        const elemType = listElemType(type);
        if (elemType === null) throw new Error("internal error: list literal without a list type");
        return { kind: "list", elems: e.elems.map((el) => this.expr(el, subst)), elemType, type, pos: e.pos };
      }
      case "index": {
        const base = this.expr(e.base, subst);
        const index = this.expr(e.index, subst);
        const baseType = exprType(base);
        const elemType = listElemType(baseType);
        if (elemType === null) throw new Error("internal error: index on a non-list");
        void isListType;
        return { kind: "index", base, index, baseType, elemType, type: this.exprType(e, subst), pos: e.pos };
      }
      case "if_expr": {
        const cond = this.expr(e.cond, subst);
        const thenExpr = this.expr(e.thenExpr, subst);
        const elseExpr = this.expr(e.elseExpr, subst);
        return { kind: "if_expr", cond, thenExpr, elseExpr, type: this.exprType(e, subst), pos: e.pos };
      }
      case "interp": {
        const pieces: IrExpr[] = [];
        for (const part of e.parts) {
          if (typeof part === "string") {
            pieces.push({ kind: "string", value: part, pos: e.pos });
          } else {
            const val = this.expr(part, subst);
            if (exprType(val) === "String") {
              pieces.push(val);
            } else if (this.tupleParts.has(exprType(val))) {
              pieces.push(this.tupleStrCall(val, part.pos));
            } else {
              pieces.push({ kind: "builtin", name: "str", args: [val], argTypes: [exprType(val)], type: "String", pos: part.pos });
            }
          }
        }
        if (pieces.length === 0) return { kind: "string", value: "", pos: e.pos };
        let acc = pieces[0]!;
        for (let k = 1; k < pieces.length; k++) {
          const right = pieces[k]!;
          acc = { kind: "binary", op: "+", left: acc, right, type: "String", operandType: "String", pos: e.pos };
        }
        return acc;
      }
    }
  }
}

export function buildIr(res: CheckResult): IrModule {
  const ir = new IrBuilder(res).build();
  markLoopBounds(ir);
  return ir;
}
