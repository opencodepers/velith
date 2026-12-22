// IR builder: lowers the checked AST to typed IR, resolving generics by monomorphization.

import type { Block, Expr, IfStmt, Stmt } from "./ast.ts";
import type { CheckResult, FnSig } from "./checker.ts";
import type { Pos } from "./diagnostics.ts";
import type { IrBlock, IrEnum, IrExpr, IrFunction, IrMatchArm, IrModule, IrStmt, IrStruct, IrType } from "./ir.ts";
import { TENSOR_PREFIX } from "./tensor.ts";
import { exprType, isListType, listElemType, isMapType, isSetType, mapTypeParts, setElemType, parseFnType } from "./ir.ts";
import { freshVar, resolve, resolveFully, substitute, typeToString, type Type } from "./types.ts";

const BUILTIN_CALLS = new Set([
  "len", "str", "to_string", "int", "float", "assert",
  "split", "join", "trim", "replace", "contains", "index_of", "starts_with", "ends_with", "upper", "lower",
  "parse_int", "parse_float", "parse_int_or", "parse_float_or", "panic", "char_at", "slice", "from_int", "from_float", "from_codepoint",
  "pop", "insert", "remove_at", "find", "sort", "sort_by", "reverse",
  "abs", "floor", "ceil", "round", "min", "max", "pow", "sqrt", "random",
]);

class IrBuilder {
  res: CheckResult;
  functions: IrFunction[] = [];
  private instances = new Set<string>();
  private extraEnums: IrEnum[] = [];
  private enumNames = new Map<string, string>();
  private enumShapes = new Map<string, { base: string; variants: { name: string; fields: Type[] }[] }>();
  private freshBind = 0;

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
    return { functions: this.functions, structs, enums: [...enums, ...this.extraEnums] };
  }

  private buildFunction(sig: FnSig, irName: string, subst: Map<string, Type>): IrFunction {
    const params = sig.params.map((t, k) => ({ name: sig.paramNames[k]!, type: this.irType(t, subst) }));
    const returnType = this.irType(sig.returnType, subst);
    const body = this.block(sig.decl.body, subst);
    const fn: IrFunction = { name: irName, params, returnType, body, pos: sig.decl.name.pos };
    if (sig.captures.length > 0) {
      fn.captures = sig.captures.map((c) => ({ name: c.name, type: this.irType(c.type, subst) }));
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
    return { stmts: b.stmts.filter((s) => s.kind !== "nested_fn").map((s) => this.stmt(s, subst)) };
  }

  private ifStmt(s: IfStmt, subst: Map<string, Type>): IrStmt {
    let elseBlock: IrBlock | null = null;
    if (s.else) {
      if ("stmts" in s.else) elseBlock = this.block(s.else, subst);
      else elseBlock = { stmts: [this.ifStmt(s.else, subst)] };
    }
    return { kind: "if", cond: this.expr(s.cond, subst), then: this.block(s.then, subst), else: elseBlock, pos: s.pos };
  }

  private stmt(s: Stmt, subst: Map<string, Type>): IrStmt {
    switch (s.kind) {
      case "let":
      case "var": {
        const init = this.expr(s.init, subst);
        return { kind: "let", name: s.name.name, mutable: s.kind === "var", type: exprType(init), init, pos: s.name.pos };
      }
      case "assign": {
        const value = this.expr(s.value, subst);
        const target = s.target;
        if (target.kind === "field") {
          const t = this.expr(target, subst);
          return { kind: "field_assign", target: t, field: target.field.name, fieldType: exprType(t), value, pos: s.pos };
        }
        if (target.kind !== "ident") throw new Error("internal error: bad assignment target");
        return { kind: "assign", name: target.name, type: exprType(value), value, pos: s.pos };
      }
      case "if":
        return this.ifStmt(s, subst);
      case "while":
        return { kind: "while", cond: this.expr(s.cond, subst), body: this.block(s.body, subst), pos: s.pos };
      case "for": {
        const iterable = this.expr(s.iterable, subst);
        const varType = listElemType(exprType(iterable));
        if (varType === null) throw new Error("internal error: for loop over a non-list");
        return { kind: "for", varName: s.name.name, varType, iterable, body: this.block(s.body, subst), pos: s.pos };
      }
      case "return": {
        if (!s.value) return { kind: "return", value: null, valueType: "Unit", pos: s.pos };
        const value = this.expr(s.value, subst);
        return { kind: "return", value, valueType: exprType(value), pos: s.pos };
      }
      case "break":
        return { kind: "break", pos: s.pos };
      case "continue":
        return { kind: "continue", pos: s.pos };
      case "expr_stmt":
        return { kind: "expr", expr: this.expr(s.expr, subst), pos: s.pos };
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

  private makeClosure(sig: FnSig, fnType: IrType, pos: Pos, subst: Map<string, Type>): IrExpr {
    const captures = sig.captures.map((c) => {
      const type = this.irType(c.type, subst);
      return { name: c.name, type, value: { kind: "var", name: c.name, type, pos } as IrExpr };
    });
    return { kind: "closure", fnName: sig.name, fnType, captures, type: fnType, pos };
  }

  private concatExpr(left: IrExpr, right: IrExpr, pos: Pos): IrExpr {
    return { kind: "binary", op: "+", left, right, type: "String", operandType: "String", pos };
  }

  /** Lower `value.unwrap()` and `value.expect(message)` to a match with a panic arm. */
  private unwrapExpr(e: Extract<Expr, { kind: "method_call" }>, baseType: Extract<Type, { kind: "Enum" }>, subst: Map<string, Type>): IrExpr {
    const base = this.expr(e.base, subst);
    const resultType = this.exprType(e, subst);
    const method = e.method.name;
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
        { variant: okVariant, variantIndex: 0, bindings: [{ name: bindName, type: resultType }], body: okVar },
        { variant: errVariant, variantIndex: 1, bindings: isOption ? [] : [{ name: bindName, type: errType }], body: panicExpr },
      ],
      type: resultType,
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
        const sig = this.res.fnRefs.get(e);
        if (sig) return this.makeClosure(sig, this.exprType(e, subst), e.pos, subst);
        return { kind: "var", name: e.name, type: this.exprType(e, subst), pos: e.pos };
      }
      case "method_call": {
        const baseType = resolve(this.res.exprTypes.get(e.base)!);
        if (baseType.kind === "Enum" && (baseType.name === "Result" || baseType.name === "Option")) {
          return this.unwrapExpr(e, baseType, subst);
        }
        const fullBase = resolveFully(substitute(this.res.exprTypes.get(e.base)!, subst));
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
        if (e.callee === "print") {
          const arg = this.expr(e.args[0]!, subst);
          return { kind: "print", arg, argType: exprType(arg), pos: e.pos };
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
        const base = this.expr(e.base, subst);
        return { kind: "field", base, field: e.field.name, type: this.exprType(e, subst), pos: e.pos };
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
        const info = this.enumShape(scrutineeType);
        const arms: IrMatchArm[] = e.arms.map((arm) => {
          const vIndex = info.variants.findIndex((v) => v.name === arm.pattern.variant.name);
          const v = info.variants[vIndex]!;
          const bindings = arm.pattern.bindings.map((b, k) => ({ name: b.name, type: this.irType(v.fields[k]!, subst) }));
          return { variant: v.name, variantIndex: vIndex, bindings, body: this.expr(arm.body, subst) };
        });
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
  return new IrBuilder(res).build();
}
