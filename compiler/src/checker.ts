// Type checker: infers and checks types, with clear diagnostics.

import { CompileError, err, type Pos } from "./diagnostics.ts";
import { TENSOR_PREFIX, isTensorTypeName } from "./tensor.ts";
import type {
  BindPattern,
  BinaryOp,
  Block,
  Expr,
  FnDecl,
  FnExpr,
  IfStmt,
  IntLit,
  MatchArm,
  Param,
  Pattern,
  Program,
  Stmt,
  TypeExpr,
} from "./ast.ts";
import {
  BOOL,
  ERROR,
  FLOAT,
  INT,
  NODE,
  STRING,
  UNIT,
  enumType,
  freshVar,
  listType,
  mapType,
  setType,
  tupleType,
  paramType,
  primType,
  resetTypeIds,
  resolve,
  structType,
  substitute,
  typeToString,
  type EnumType,
  type Type,
  type VarType,
} from "./types.ts";
import { IO_FUNCTIONS, ioOpFromCanonical } from "./io.ts";
import { MATH_CONSTANTS, MATH_FUNCTIONS, mathOpFromCanonical } from "./math.ts";
import { CRYPTO_FUNCTIONS, cryptoOpFromCanonical } from "./crypto.ts";
import { NET_FUNCTIONS, netOpFromCanonical } from "./net.ts";
import { WEB_FUNCTIONS, webOpFromCanonical } from "./web.ts";

export interface FnSig {
  name: string;
  typeParams: string[];
  params: Type[];
  paramNames: string[];
  returnType: Type;
  declaredReturn: boolean;
  decl: FnDecl;
  nested: boolean;
  captures: { name: string; type: Type; mutable?: boolean; boxed?: boolean; binding?: Binding }[];
  localNames: Set<string>;
}

export interface StructInfo {
  name: string;
  fields: { name: string; type: Type; pos: Pos; public: boolean }[];
  /** Source module, for cross-module field visibility (v0.86). */
  ownerModule?: string;
  /** Source name before module prefixing (v0.86). */
  originName?: string;
  /** True when at least one field is marked `pub` (v0.86). */
  explicitFields?: boolean;
}

export interface EnumInfo {
  name: string;
  /** Type parameters of a built-in generic enum (Result<T, E>, Option<T>). */
  typeParams?: string[];
  variants: { name: string; fields: Type[]; pos: Pos }[];
}

const BUILTIN_POS: Pos = { file: "<builtin>", line: 0, col: 0, offset: 0 };

export interface CheckResult {
  program: Program;
  signatures: Map<string, FnSig>;
  structs: Map<string, StructInfo>;
  enums: Map<string, EnumInfo>;
  /** Declared type of every expression, before finalization. Use resolveFully first. */
  exprTypes: Map<Expr, Type>;
  /** Integer literals that must be emitted as Float. */
  floatLits: Set<IntLit>;
  /** Resolved callee signature for every user function call. */
  callTargets: Map<Expr, FnSig>;
  /** Resolved method for every method call expression. */
  methodCalls: Map<Expr, FnSig>;
  /** Function signature for every function name used as a value. */
  fnRefs: Map<Expr, FnSig>;
  /** Function type of the callee for calls through a function value variable. */
  valueCalls: Map<Expr, Type>;
  /** Built-in web DOM operation for each web call expression. */
  webCalls: Map<Expr, string>;
  /** Built-in std/io operation for each io call expression. */
  ioCalls: Map<Expr, string>;
  /** Built-in std/math operation for each math call expression. */
  mathCalls: Map<Expr, string>;
  /** Static tensor shape for expressions whose shape is known. */
  tensorShapes: Map<Expr, number[]>;
  /** Tensor operator lowering for binary expressions (add/sub/mul/div/scale/scale_rev). */
  tensorBinary: Map<Expr, string>;
  /** Signature of each anonymous function expression. */
  lambdaSigs: Map<Expr, FnSig>;
  /** Bound method value used as a function expression. */
  methodRefs: Map<Expr, FnSig>;
  /** Built-in used as a function value, with its concrete function type. */
  builtinValues: Map<Expr, Type>;
  /** Method call syntax on a struct field whose type is a function value. */
  fieldCalls: Map<Expr, Type>;
  /** Methods declared on each struct, keyed by struct name then method name. */
  methods: Map<string, Map<string, FnSig>>;
  /** Concrete generic function reference used as a value. */
  genericRefs: Map<Expr, { sig: FnSig; typeArgs: Type[] }>;
  /** Explicit type arguments on a direct generic call. */
  callTypeArgs: Map<Expr, Type[]>;
  /** Local variables that must live in a shared heap cell for mutable closures. */
  boxedLocals: Map<FnSig, Set<string>>;
  /** Resolved type of each match pattern binding node. */
  patternBindings: Map<Pattern, Type>;
  /** Resolved enum name of each variant pattern node. */
  patternEnums: Map<Pattern, string>;
}

export interface Binding {
  type: Type;
  mutable: boolean;
  staticShape?: number[] | null;
  intList?: number[] | null;
  /** Function that owns this binding, used for closure boxing. */
  owner?: FnSig;
  /** True when a nested closure mutates this binding. */
  boxed?: boolean;
}

type Constraint =
  | { kind: "binary"; op: BinaryOp; operand: Type; pos: Pos }
  | { kind: "neg"; operand: Type; pos: Pos }
  | { kind: "print"; arg: Type; pos: Pos }
  | { kind: "len"; arg: Type; pos: Pos }
  | { kind: "str"; arg: Type; pos: Pos }
  | { kind: "int"; arg: Type; pos: Pos }
  | { kind: "float"; arg: Type; pos: Pos }
  | { kind: "push"; list: Type; value: Type; pos: Pos }
  | { kind: "varUnit"; name: string; type: Type; pos: Pos }
  | { kind: "returnPath"; sig: FnSig }
  | { kind: "fieldRead"; base: Type; field: string; result: Type; pos: Pos; module?: string }
  | { kind: "fieldAssign"; base: Type; field: string; result: Type; value: Type; pos: Pos; module?: string }
  | { kind: "indexRead"; base: Type; result: Type; pos: Pos }
  | { kind: "callReturn"; result: Type; sig: FnSig; map: Map<string, Type>; pos: Pos };

interface FnContext {
  sig: FnSig;
  loopDepth: number;
}

type MatchPat =
  | { kind: "wild"; pos: Pos }
  | { kind: "variant"; enumName: string; variantIndex: number; variantName: string; fields: MatchPat[]; pos: Pos };

function formatMatchPat(p: MatchPat, nested = false): string {
  if (p.kind === "wild") return "_";
  const base = `${p.enumName}::${p.variantName}`;
  if (p.fields.length === 0 || (!nested && p.fields.every((f) => f.kind === "wild"))) return base;
  return `${base}(${p.fields.map((f) => formatMatchPat(f, true)).join(", ")})`;
}

export const BUILTINS = new Set([
  "__time__now_ms", "__time__now_secs", "__time__sleep_ms",
  "print", "len", "str", "to_string", "int", "float", "assert", "push", "map", "filter", "fold",
  "split", "join", "trim", "replace", "contains", "index_of", "starts_with", "ends_with", "upper", "lower",
  "parse_int", "parse_float", "parse_int_or", "parse_float_or", "panic", "char_at", "byte_at", "slice", "from_int", "from_float", "from_codepoint",
  "pop", "insert", "remove_at", "find", "sort", "sort_by", "reverse",
  "abs", "floor", "ceil", "round", "min", "max", "pow", "sqrt", "random", "hash",
]);
const LIST_SEARCH_TYPES = new Set(["Int", "Float", "Bool", "String"]);
const PRIMITIVES = new Set(["Int", "Float", "Bool", "String", "Unit"]);

export interface CheckOptions {
  /** Test files need no `main`; the test runner picks each `#[test]` function as the entry point. */
  allowNoMain?: boolean;
}

export function checkProgram(program: Program, options: CheckOptions = {}): CheckResult {
  const checker = new Checker(program, options);
  return checker.run();
}

class Checker {
  private program: Program;
  private signatures = new Map<string, FnSig>();
  private structs = new Map<string, StructInfo>();
  private enums = new Map<string, EnumInfo>();
  private typeNames = new Map<string, "struct" | "enum">();
  private exprTypes = new Map<Expr, Type>();
  private floatLits = new Set<IntLit>();
  private constraints: Constraint[] = [];
  private scopes: Map<string, Binding>[] = [];
  private captureScopes: Map<string, Binding>[] | null = null;
  private fnScopes: Map<string, FnSig>[] = [];
  private blockFns = new WeakMap<Block, Map<string, FnSig>>();
  private methods = new Map<string, Map<string, FnSig>>();
  private methodVisibility = new Map<string, { pub: boolean; ownerModule: string }>();
  private methodExplicit = new Set<string>();
  private currentModule = "";
  private callTargets = new Map<Expr, FnSig>();
  private methodCalls = new Map<Expr, FnSig>();
  private fnRefs = new Map<Expr, FnSig>();
  private valueCalls = new Map<Expr, Type>();
  private exprOwners = new Map<Expr, FnSig>();
  private webCalls = new Map<Expr, string>();
  private ioCalls = new Map<Expr, string>();
  private mathCalls = new Map<Expr, string>();
  private tensorShapes = new Map<Expr, number[]>();
  private tensorBinary = new Map<Expr, string>();
  private lambdaSigs = new Map<Expr, FnSig>();
  private methodRefs = new Map<Expr, FnSig>();
  private genericRefs = new Map<Expr, { sig: FnSig; typeArgs: Type[] }>();
  private callTypeArgs = new Map<Expr, Type[]>();
  private boxedLocals = new Map<FnSig, Set<string>>();
  private builtinValues = new Map<Expr, Type>();
  private fieldCalls = new Map<Expr, Type>();
  private collectingSignatures = true;
  private pendingKeyChecks: { t: Type; pos: Pos; owner: "Map" | "Set" }[] = [];
  private lambdaCount = 0;
  private ctx: FnContext | null = null;
  private patternBindings = new Map<Pattern, Type>();
  private patternEnums = new Map<Pattern, string>();

  private allowNoMain: boolean;

  constructor(program: Program, options: CheckOptions = {}) {
    this.program = program;
    this.allowNoMain = options.allowNoMain === true;
  }

  run(): CheckResult {
    resetTypeIds();
    // Built-in generic enums (v0.15): Result<T, E> and Option<T>.
    this.typeNames.set("Result", "enum");
    this.enums.set("Result", {
      name: "Result",
      typeParams: ["T", "E"],
      variants: [
        { name: "Ok", fields: [paramType("T", 0)], pos: BUILTIN_POS },
        { name: "Err", fields: [paramType("E", 1)], pos: BUILTIN_POS },
      ],
    });
    this.typeNames.set("Option", "enum");
    this.enums.set("Option", {
      name: "Option",
      typeParams: ["T"],
      variants: [
        { name: "Some", fields: [paramType("T", 0)], pos: BUILTIN_POS },
        { name: "None", fields: [], pos: BUILTIN_POS },
      ],
    });
    // 1. Register type names.
    for (const item of this.program.items) {
      if (item.kind !== "struct" && item.kind !== "enum") continue;
      const name = item.name.name;
      const kind = item.kind;
      if (PRIMITIVES.has(name) || name === "List" || name === "Result" || name === "Option" || name === "Map" || name === "Set") {
        throw err(kind === "struct" ? "E0320" : "E0321", `\`${name}\` is a built-in type and cannot be redefined`, item.name.pos, name.length, "choose another name");
      }
      if (this.typeNames.has(name)) {
        throw err(kind === "struct" ? "E0320" : "E0321", `type \`${name}\` is declared more than once`, item.name.pos, name.length, "struct and enum names must be unique in a file");
      }
      this.typeNames.set(name, kind);
    }

    // 2. Resolve struct and enum fields.
    for (const item of this.program.items) {
      if (item.kind === "struct") {
        if (item.fields.length === 0) {
          throw err("E0320", `struct \`${item.name.name}\` needs at least one field`, item.name.pos, item.name.name.length, "add fields, for example `x: Float`");
        }
        const explicitFields = item.fields.some((f) => f.pub === true);
        const info: StructInfo = {
          name: item.name.name,
          fields: [],
          ownerModule: item.ownerModule ?? "",
          originName: item.originName ?? item.name.name,
          explicitFields,
        };
        for (const f of item.fields) {
          if (info.fields.some((x) => x.name === f.name.name)) {
            throw err("E0320", `field \`${f.name.name}\` is declared more than once in struct \`${item.name.name}\``, f.name.pos, f.name.name.length, "field names must be unique in a struct");
          }
          info.fields.push({ name: f.name.name, type: this.resolveTypeExpr(f.type, []), pos: f.name.pos, public: explicitFields ? f.pub === true : true });
        }
        this.structs.set(info.name, info);
      } else if (item.kind === "enum") {
        if (item.variants.length === 0) {
          throw err("E0321", `enum \`${item.name.name}\` needs at least one variant`, item.name.pos, item.name.name.length, "add variants, for example `None`");
        }
        const info: EnumInfo = { name: item.name.name, variants: [] };
        for (const v of item.variants) {
          if (info.variants.some((x) => x.name === v.name.name)) {
            throw err("E0321", `variant \`${v.name.name}\` is declared more than once in enum \`${item.name.name}\``, v.name.pos, v.name.name.length, "variant names must be unique in an enum");
          }
          info.variants.push({ name: v.name.name, fields: v.fields.map((ft) => this.resolveTypeExpr(ft, [])), pos: v.name.pos });
        }
        this.enums.set(info.name, info);
      }
    }
    this.checkTypeCycles();

    // 3. Collect function signatures (top level, then nested functions).
    for (const item of this.program.items) {
      if (item.kind !== "fn") continue;
      const fn = item;
      if (fn.receiver) {
        const orig = fn.name.name;
        const recvType = resolve(this.resolveTypeExpr(fn.receiver.type, []));
        if (recvType.kind !== "Struct") {
          throw err("E0320", `method receiver must be a struct, found \`${typeToString(recvType)}\``, fn.receiver.type.pos, fn.receiver.type.name.length, "write `fn (p: Point) len() -> Float`");
        }
        if (fn.typeParams.length > 0) {
          throw err("E0323", `method \`${recvType.name}.${orig}\` cannot declare type parameters`, fn.name.pos, orig.length, "methods cannot be generic yet; use a top-level generic function instead");
        }
        const name = `${recvType.name}$${orig}`;
        this.methodVisibility.set(name, { pub: fn.pub === true, ownerModule: fn.ownerModule ?? "" });
        if (fn.pub === true) this.methodExplicit.add(recvType.name);
        if (this.signatures.has(name) || this.methods.get(recvType.name)?.has(orig)) {
          throw err("E0311", `method \`${orig}\` is declared more than once on struct \`${recvType.name}\``, fn.name.pos, orig.length, "method names must be unique on a struct");
        }
        fn.name.name = name;
        const sig = this.registerSignature(fn, name, fn.receiver);
        let table = this.methods.get(recvType.name);
        if (!table) {
          table = new Map();
          this.methods.set(recvType.name, table);
        }
        table.set(orig, sig);
        continue;
      }
      const name = fn.name.name;
      if (this.signatures.has(name)) {
        throw err("E0311", `function \`${name}\` is declared more than once`, fn.name.pos, name.length, "function names must be unique in a file");
      }
      if (BUILTINS.has(name)) {
        throw err("E0316", `\`${name}\` is a built-in function and cannot be redefined`, fn.name.pos, name.length, "choose another function name");
      }
      this.registerSignature(fn, name, null);
    }
    for (const item of this.program.items) {
      if (item.kind !== "fn") continue;
      this.collectNested(item.body, item.name.name);
    }
    this.collectingSignatures = false;
    this.checkPendingKeyTypes();

    // 4. Check top-level function bodies (nested bodies are checked at their declarations).
    for (const item of this.program.items) {
      if (item.kind !== "fn") continue;
      const fn = item;
      const sig = this.signatures.get(fn.name.name)!;
      this.ctx = { sig, loopDepth: 0 };
      this.currentModule = fn.ownerModule ?? "";
      this.scopes = [new Map()];
      this.captureScopes = null;
      this.fnScopes = [];
      for (let k = 0; k < sig.paramNames.length; k++) {
        this.scopes[0]!.set(sig.paramNames[k]!, { type: sig.params[k]!, mutable: false });
      }
      this.checkBlock(fn.body);
      this.ctx = null;
      this.currentModule = "";
      this.constraints.push({ kind: "returnPath", sig });
    }

    // 5. Finalize: unresolved inferred return types become Unit.
    for (const sig of this.signatures.values()) {
      if (!sig.declaredReturn) {
        const r = resolve(sig.returnType);
        if (r.kind === "Var") (r as VarType).instance = UNIT;
      }
    }

    // 6. Run deferred checks.
    for (const c of this.constraints) {
      this.checkConstraint(c);
    }
    this.propagateCaptures();

    // 7. Entry point checks. Test files may have no `main`.
    if (!this.allowNoMain || this.signatures.has("main")) this.checkMain();

    return {
      program: this.program,
      signatures: this.signatures,
      structs: this.structs,
      enums: this.enums,
      exprTypes: this.exprTypes,
      floatLits: this.floatLits,
      callTargets: this.callTargets,
      methodCalls: this.methodCalls,
      fnRefs: this.fnRefs,
      valueCalls: this.valueCalls,
      webCalls: this.webCalls,
      ioCalls: this.ioCalls,
      mathCalls: this.mathCalls,
      tensorShapes: this.tensorShapes,
      tensorBinary: this.tensorBinary,
      lambdaSigs: this.lambdaSigs,
      methodRefs: this.methodRefs,
      genericRefs: this.genericRefs,
      callTypeArgs: this.callTypeArgs,
      boxedLocals: this.boxedLocals,
      builtinValues: this.builtinValues,
      fieldCalls: this.fieldCalls,
      methods: this.methods,
      patternBindings: this.patternBindings,
      patternEnums: this.patternEnums,
    };
  }

  private registerSignature(fn: FnDecl, name: string, receiver: Param | null): FnSig {
    const typeParams: string[] = [];
    for (const tp of fn.typeParams) {
      if (typeParams.includes(tp.name)) {
        throw err("E0323", `type parameter \`${tp.name}\` is declared more than once`, tp.pos, tp.name.length);
      }
      if (PRIMITIVES.has(tp.name) || tp.name === "List" || tp.name === "Map" || tp.name === "Set" || this.typeNames.has(tp.name)) {
        throw err("E0323", `type parameter \`${tp.name}\` has the same name as a type`, tp.pos, tp.name.length, "use a name like `T`");
      }
      typeParams.push(tp.name);
    }
    const params: Type[] = [];
    const paramNames: string[] = [];
    if (receiver) {
      const rt = this.resolveTypeExpr(receiver.type, typeParams);
      params.push(rt);
      paramNames.push(receiver.name.name);
    }
    for (const p of fn.params) {
      if (paramNames.includes(p.name.name)) {
        throw err("E0315", `parameter \`${p.name.name}\` is declared more than once`, p.name.pos, p.name.name.length, "give each parameter a different name");
      }
      const t = this.resolveTypeExpr(p.type, typeParams);
      if (t.kind === "Unit") {
        throw err("E0301", `parameter \`${p.name.name}\` cannot have type \`Unit\``, p.type.pos, 4, "Unit means \"no value\"; remove the parameter");
      }
      params.push(t);
      paramNames.push(p.name.name);
    }
    const declaredReturn = fn.returnType !== null;
    const returnType: Type = fn.returnType ? this.resolveTypeExpr(fn.returnType, typeParams) : freshVar();
    const sig: FnSig = { name, typeParams, params, paramNames, returnType, declaredReturn, decl: fn, nested: false, captures: [], localNames: new Set(paramNames) };
    this.signatures.set(name, sig);
    return sig;
  }

  private collectNested(block: Block, parentName: string): void {
    const map = new Map<string, FnSig>();
    for (const stmt of block.stmts) {
      if (stmt.kind !== "nested_fn") continue;
      const decl = stmt.decl;
      if (decl.receiver) {
        throw err("E0320", "a method must be declared at the top level", decl.receiver.pos, decl.receiver.name.name.length, "move the method out of the block, next to the struct");
      }
      const orig = decl.name.name;
      if (map.has(orig)) {
        throw err("E0311", `function \`${orig}\` is declared more than once in this block`, decl.name.pos, orig.length, "nested function names must be unique in a block");
      }
      let mangled = `${parentName}$${orig}`;
      let k = 2;
      while (this.signatures.has(mangled)) {
        mangled = `${parentName}$${orig}$${k}`;
        k += 1;
      }
      if (BUILTINS.has(orig)) {
        throw err("E0316", `\`${orig}\` is a built-in function and cannot be redefined`, decl.name.pos, orig.length, "choose another function name");
      }
      decl.name.name = mangled;
      const sig = this.registerSignature(decl, mangled, null);
      sig.nested = true;
      map.set(orig, sig);
    }
    this.blockFns.set(block, map);
    for (const stmt of block.stmts) {
      this.collectNestedInStmt(stmt, parentName);
    }
  }

  private collectNestedInStmt(stmt: Stmt, parentName: string): void {
    if (stmt.kind === "nested_fn") {
      this.collectNested(stmt.decl.body, stmt.decl.name.name);
    } else if (stmt.kind === "if") {
      this.collectNested(stmt.then, parentName);
      if (stmt.else) {
        if ("stmts" in stmt.else) this.collectNested(stmt.else, parentName);
        else this.collectNestedInStmt(stmt.else, parentName);
      }
    } else if (stmt.kind === "while") {
      this.collectNested(stmt.body, parentName);
    } else if (stmt.kind === "for") {
      this.collectNested(stmt.body, parentName);
    }
  }

  // ---- type resolution ----

  private resolveTypeExpr(te: TypeExpr, typeParams: string[]): Type {
    const name = te.name;
    if (name === "fn") {
      if (!te.fnReturn) {
        throw err("E0323", "function type needs a return type", te.pos, 2, "write `fn(Int) -> Int`; use `Unit` for no result");
      }
      return {
        kind: "Fn",
        params: te.args.map((a) => this.resolveTypeExpr(a, typeParams)),
        ret: this.resolveTypeExpr(te.fnReturn, typeParams),
      };
    }
    if (name === "tuple") {
      if (te.args.length < 2) {
        throw err("E0329", "a tuple type needs at least two element types", te.pos, 1, "write `(Int, String)`");
      }
      const elems = te.args.map((a) => this.resolveTypeExpr(a, typeParams));
      for (let k = 0; k < elems.length; k++) {
        if (resolve(elems[k]!).kind === "Unit") {
          throw err("E0301", "a tuple element cannot have type `Unit`", te.args[k]!.pos, 4, "Unit means \"no value\"; remove the element");
        }
      }
      return tupleType(elems);
    }
    if (name === "__web__Node") {
      if (te.args.length > 0) {
        throw err("E0323", "type `Node` does not take type arguments", te.pos, 4);
      }
      return NODE;
    }
    const tpIndex = typeParams.indexOf(name);
    if (tpIndex >= 0) {
      if (te.args.length > 0) {
        throw err("E0323", `type parameter \`${name}\` does not take type arguments`, te.pos, name.length);
      }
      return paramType(name, tpIndex);
    }
    if (PRIMITIVES.has(name)) {
      if (te.args.length > 0) {
        throw err("E0323", `type \`${name}\` does not take type arguments`, te.pos, name.length);
      }
      return primType(name as "Int" | "Float" | "Bool" | "String" | "Unit" | "Node");
    }
    if (name === "List") {
      if (te.args.length !== 1) {
        throw err("E0323", "`List` needs one type argument", te.pos, 4, "write `List<Int>`, `List<String>` and so on");
      }
      return listType(this.resolveTypeExpr(te.args[0]!, typeParams));
    }
    if (name === "Result" || name === "Option") {
      const arity = name === "Result" ? 2 : 1;
      if (te.args.length !== arity) {
        throw err("E0323", `\`${name}\` needs ${arity} type argument${arity === 1 ? "" : "s"}`, te.pos, name.length, name === "Result" ? "write `Result<Int, String>`" : "write `Option<Int>`");
      }
      return enumType(name, te.args.map((a) => this.resolveTypeExpr(a, typeParams)));
    }
    if (name === "Map") {
      if (te.args.length !== 2) {
        throw err("E0323", "`Map` needs two type arguments", te.pos, 3, "write `Map<String, Int>`");
      }
      const key = this.resolveTypeExpr(te.args[0]!, typeParams);
      const value = this.resolveTypeExpr(te.args[1]!, typeParams);
      this.validateKeyType(key, te.args[0]!.pos, "Map");
      return mapType(key, value);
    }
    if (name === "Set") {
      if (te.args.length !== 1) {
        throw err("E0323", "`Set` needs one type argument", te.pos, 3, "write `Set<String>`");
      }
      const elem = this.resolveTypeExpr(te.args[0]!, typeParams);
      this.validateKeyType(elem, te.args[0]!.pos, "Set");
      return setType(elem);
    }
    if (te.args.length > 0) {
      throw err("E0323", `type \`${name}\` does not take type arguments`, te.pos, name.length);
    }
    const kind = this.typeNames.get(name);
    if (kind === "struct") return structType(name);
    if (kind === "enum") return enumType(name);
    throw err("E0314", `unknown type \`${name}\``, te.pos, name.length, "known types are Int, Float, Bool, String, Unit, List<T>, Map<K, V>, Set<T>, tuples `(T1, T2)`, fn(T) -> R, and the structs and enums declared in this file");
  }

  private validateKeyType(t: Type, pos: Pos, owner: "Map" | "Set"): void {
    const r = resolve(t);
    if (r.kind === "Error" || r.kind === "Var" || r.kind === "IntLit" || r.kind === "Param") return;
    if (r.kind === "Int" || r.kind === "Float" || r.kind === "String") return;
    if (r.kind === "Struct") {
      if (this.collectingSignatures) {
        this.pendingKeyChecks.push({ t, pos, owner });
        return;
      }
      this.validateStructKey(r.name, pos, owner);
      return;
    }
    throw err(
      "E0328",
      `${owner} keys must be \`String\`, \`Int\` or \`Float\`, found \`${typeToString(r)}\``,
      pos,
      owner.length,
      `use a \`String\`, \`Int\` or \`Float\` key type`,
    );
  }

  private checkPendingKeyTypes(): void {
    const pending = this.pendingKeyChecks;
    this.pendingKeyChecks = [];
    for (const p of pending) this.validateKeyType(p.t, p.pos, p.owner);
  }

  private validateStructKey(name: string, pos: Pos, owner: "Map" | "Set"): void {
    const table = this.methods.get(name);
    const role = owner === "Map" ? "a Map key" : "a Set element";
    const example = `declare \`fn (k: ${name}) hash() -> Int\` and \`fn (k: ${name}) eq(other: ${name}) -> Bool\``;
    const base = `${owner} keys must be \`String\`, \`Int\`, \`Float\` or a struct with \`hash\` and \`eq\`, found \`${name}\` (${role})`;
    const hasHash = table?.get("hash");
    if (!hasHash) {
      throw err("E0328", `${base}: missing method \`hash\``, pos, name.length, example);
    }
    if (hasHash.params.length !== 1 || resolve(hasHash.returnType).kind !== "Int") {
      throw err("E0328", `${base}: method \`hash\` must have signature \`fn (k: ${name}) hash() -> Int\``, pos, name.length, example);
    }
    const hasEq = table?.get("eq");
    if (!hasEq) {
      throw err("E0328", `${base}: missing method \`eq\``, pos, name.length, example);
    }
    const other = hasEq.params.length === 2 ? resolve(hasEq.params[1]!) : null;
    if (hasEq.params.length !== 2 || other?.kind !== "Struct" || other.name !== name || resolve(hasEq.returnType).kind !== "Bool") {
      throw err("E0328", `${base}: method \`eq\` must have signature \`fn (k: ${name}) eq(other: ${name}) -> Bool\``, pos, name.length, example);
    }
  }

  private checkTypeCycles(): void {
    const state = new Map<string, number>(); // 1 = visiting, 2 = done
    const stack: string[] = [];
    const edges = (name: string): { type: Type; pos: Pos }[] => {
      const st = this.structs.get(name);
      if (st) return st.fields.map((f) => ({ type: f.type, pos: f.pos }));
      const en = this.enums.get(name);
      if (en) {
        const out: { type: Type; pos: Pos }[] = [];
        for (const v of en.variants) for (const ft of v.fields) out.push({ type: ft, pos: v.pos });
        return out;
      }
      return [];
    };
    const visit = (name: string, startPos?: Pos): void => {
      state.set(name, 1);
      stack.push(name);
      for (const e of edges(name)) {
        const t = resolve(e.type);
        if (t.kind === "Struct" || t.kind === "Enum") {
          const next = t.name;
          const s = state.get(next);
          if (s === 1) {
            const cycle = stack.slice(stack.indexOf(next));
            const hasStruct = cycle.some((n) => this.structs.has(n));
            if (!hasStruct) {
              // Recursive enums are allowed: enum payloads are tagged and
              // recursive enum fields are boxed pointers in both back ends.
              continue;
            }
            const bad = cycle.find((n) => this.structs.has(n)) ?? next;
            throw err("E0320", `type \`${bad}\` contains itself by value`, startPos ?? e.pos, bad.length, `use \`List<${bad}>\` to make a recursive type, or use an enum for a recursive shape`);
          }
          if (s === undefined) visit(next, startPos ?? e.pos);
        }
      }
      stack.pop();
      state.set(name, 2);
    };
    for (const name of this.typeNames.keys()) {
      if (state.get(name) === undefined) visit(name);
    }
  }

  private lookupField(structName: string, field: string): Type | null {
    const info = this.structs.get(structName);
    if (!info) return null;
    const f = info.fields.find((x) => x.name === field);
    return f ? f.type : null;
  }

  private displayStruct(name: string): string {
    const info = this.structs.get(name);
    if (!info) return name;
    const origin = info.originName ?? name;
    return info.ownerModule ? `${info.ownerModule}::${origin}` : origin;
  }

  // v0.86: a struct with at least one `pub` field exports only its `pub`
  // fields; a struct with no `pub` field keeps every field public.
  private checkFieldAccess(structName: string, field: string, pos: Pos, length: number): void {
    const info = this.structs.get(structName);
    if (!info || !info.explicitFields) return;
    const owner = info.ownerModule ?? "";
    if (owner === this.currentModule) return;
    const f = info.fields.find((x) => x.name === field);
    if (!f || f.public) return;
    throw err(
      "E0336",
      `field \`${this.displayStruct(structName)}.${field}\` is private in module \`${owner}\``,
      pos,
      length,
      `the struct uses explicit field exports: add \`pub\` before this field in module \`${owner}\`, or use a public field`,
    );
  }

  // v0.86: a receiver type with at least one `pub` method exports only its
  // `pub` methods; a type with no `pub` method keeps every method exported.
  private checkMethodAccess(structName: string, method: string, pos: Pos, length: number): void {
    if (!this.methodExplicit.has(structName)) return;
    const info = this.methodVisibility.get(`${structName}$${method}`);
    if (!info) return;
    const owner = info.ownerModule || this.structs.get(structName)?.ownerModule || "";
    if (owner === this.currentModule) return;
    if (info.pub) return;
    throw err(
      "E0337",
      `method \`${this.displayStruct(structName)}.${method}\` is private in module \`${owner}\``,
      pos,
      length,
      `the type uses explicit method exports: add \`pub\` before this method in module \`${owner}\`, or call a public method`,
    );
  }

  private fieldNames(structName: string): string {
    const info = this.structs.get(structName);
    if (!info) return "";
    return info.fields.map((f) => `\`${f.name}\``).join(", ");
  }

  private variantNames(enumName: string): string {
    const info = this.enums.get(enumName);
    if (!info) return "";
    return info.variants.map((v) => `\`${v.name}\``).join(", ");
  }

  // ---- scopes ----

  private lookup(name: string): Binding | null {
    for (let i = this.scopes.length - 1; i >= 0; i--) {
      const b = this.scopes[i]!.get(name);
      if (b) return b;
    }
    return null;
  }

  private bind(name: string, binding: Binding): void {
    if (this.ctx) binding.owner = this.ctx.sig;
    this.scopes[this.scopes.length - 1]!.set(name, binding);
    if (this.ctx) this.ctx.sig.localNames.add(name);
  }

  /** Find an outer binding visible to a nested function, and record the capture. */
  private lookupCapture(name: string): Binding | null {
    if (!this.captureScopes || !this.ctx) return null;
    for (let i = this.captureScopes.length - 1; i >= 0; i--) {
      const b = this.captureScopes[i]!.get(name);
      if (b) {
        const sig = this.ctx.sig;
        if (sig.nested && !sig.captures.some((c) => c.name === name)) {
          sig.captures.push({ name, type: b.type, binding: b });
        }
        return b;
      }
    }
    return null;
  }

  private propagateCaptures(): void {
    let changed = true;
    while (changed) {
      changed = false;
      const refs: [Expr, FnSig][] = [...this.fnRefs.entries(), ...this.callTargets.entries()];
      for (const [expr, target] of refs) {
        const owner = this.exprOwners.get(expr);
        if (!owner || !owner.nested || owner === target) continue;
        for (const cap of target.captures) {
          if (owner.localNames.has(cap.name)) continue;
          const existing = owner.captures.find((c) => c.name === cap.name);
          if (existing) {
            if (cap.mutable && !existing.mutable) {
              existing.mutable = true;
              existing.binding = cap.binding;
              changed = true;
            }
            continue;
          }
          owner.captures.push({ ...cap });
          changed = true;
        }
      }
    }
    // A variable boxed for one closure is shared by every closure that captures it.
    changed = true;
    while (changed) {
      changed = false;
      for (const sig of this.signatures.values()) {
        for (const cap of sig.captures) {
          if (cap.binding?.boxed && !cap.boxed) {
            cap.boxed = true;
            changed = true;
          }
          if (cap.binding?.boxed && cap.binding.owner) {
            let set = this.boxedLocals.get(cap.binding.owner);
            if (!set) {
              set = new Set();
              this.boxedLocals.set(cap.binding.owner, set);
            }
            if (!set.has(cap.name)) {
              set.add(cap.name);
              changed = true;
            }
          }
        }
      }
    }
  }

  // ---- unification ----

  private unify(expected: Type, found: Type, pos: Pos, help?: string, length?: number): Type {
    const a = resolve(expected);
    const b = resolve(found);
    if (a === b) return a;
    if (a.kind === "Error" || b.kind === "Error") return ERROR;
    if (a.kind === "Var") {
      a.instance = b;
      return b;
    }
    if (b.kind === "Var") {
      b.instance = a;
      return a;
    }
    if ((a.kind === "Int" || a.kind === "IntLit") && (b.kind === "Int" || b.kind === "IntLit")) {
      return INT;
    }
    if (a.kind === "Float" && b.kind === "IntLit") {
      this.floatLits.add(b.expr);
      return FLOAT;
    }
    if (a.kind === "IntLit" && b.kind === "Float") {
      this.floatLits.add(a.expr);
      return FLOAT;
    }
    if (a.kind === "Struct" && b.kind === "Struct" && a.name === b.name) return a;
    if (a.kind === "Enum" && b.kind === "Enum" && a.name === b.name) {
      if (a.args.length === 0) return a;
      if (a.args.length !== b.args.length) {
        throw err("E0301", `type mismatch: expected \`${typeToString(a)}\`, found \`${typeToString(b)}\``, pos, length, help);
      }
      const args = a.args.map((x, i) => this.unify(x, b.args[i]!, pos, help, length));
      return enumType(a.name, args);
    }
    if (a.kind === "Param" && b.kind === "Param" && a.name === b.name && a.index === b.index) {
      return a;
    }
    if (a.kind === "List" && b.kind === "List") {
      const elem = this.unify(a.elem, b.elem, pos, help, length);
      return listType(elem);
    }
    if (a.kind === "Map" && b.kind === "Map") {
      const key = this.unify(a.key, b.key, pos, help, length);
      const value = this.unify(a.value, b.value, pos, help, length);
      return mapType(key, value);
    }
    if (a.kind === "Set" && b.kind === "Set") {
      const elem = this.unify(a.elem, b.elem, pos, help, length);
      return setType(elem);
    }
    if (a.kind === "Tuple" && b.kind === "Tuple") {
      if (a.elems.length !== b.elems.length) {
        throw err("E0301", `type mismatch: expected \`${typeToString(a)}\`, found \`${typeToString(b)}\``, pos, length, help);
      }
      const elems = a.elems.map((x, i) => this.unify(x, b.elems[i]!, pos, help, length));
      return tupleType(elems);
    }
    if (a.kind === "Fn" && b.kind === "Fn" && a.params.length === b.params.length) {
      for (let i = 0; i < a.params.length; i++) this.unify(a.params[i]!, b.params[i]!, pos, help, length);
      this.unify(a.ret, b.ret, pos, help, length);
      return a;
    }
    throw err("E0301", `type mismatch: expected \`${typeToString(a)}\`, found \`${typeToString(b)}\``, pos, length, help);
  }

  // ---- statements ----

  private checkBlock(block: Block): void {
    this.scopes.push(new Map());
    this.fnScopes.push(this.blockFns.get(block) ?? new Map());
    for (const s of block.stmts) this.checkStmt(s);
    this.fnScopes.pop();
    this.scopes.pop();
  }

  private capturedWrite(name: string, pos: Pos): Binding | null {
    const cap = this.lookupCapture(name);
    if (!cap) return null;
    if (!cap.mutable) {
      throw err("E0318", `captured variable \`${name}\` is read-only inside a nested function`, pos, name.length, `declare \`var ${name}\` in the outer function to change it from a closure`);
    }
    const sig = this.ctx!.sig;
    const entry = sig.captures.find((c) => c.name === name);
    if (entry) {
      entry.mutable = true;
      entry.binding = cap;
    }
    if (!cap.boxed) cap.boxed = true;
    if (cap.owner) {
      let set = this.boxedLocals.get(cap.owner);
      if (!set) {
        set = new Set();
        this.boxedLocals.set(cap.owner, set);
      }
      set.add(name);
    }
    return cap;
  }

  private checkNoBuiltinName(name: string, pos: Pos, what: string): void {
    if (BUILTINS.has(name)) {
      throw err("E0316", `\`${name}\` is a built-in function and cannot be used as ${what}`, pos, name.length, "choose another name");
    }
  }

  private bindPattern(pattern: BindPattern, type: Type, mutable: boolean, seen: Set<string>, what = "a variable name"): void {
    if (pattern.kind === "wildcard") return;
    if (pattern.kind === "name") {
      const name = pattern.name.name;
      this.checkNoBuiltinName(name, pattern.name.pos, what);
      if (seen.has(name)) {
        throw err("E0315", `binding \`${name}\` is given more than once`, pattern.name.pos, name.length, "give each tuple slot a different name");
      }
      seen.add(name);
      this.bind(name, { type, mutable });
      return;
    }
    const r = resolve(type);
    if (r.kind === "Error") {
      for (const child of pattern.elems) this.bindPattern(child, ERROR, mutable, seen, what);
      return;
    }
    if (r.kind === "Var") {
      throw err("E0329", "cannot destructure a value whose type is not known yet", pattern.pos, 1, "add a type annotation, for example `let (a, b): (Int, String) = value`");
    }
    if (r.kind === "Param") {
      throw err("E0329", `cannot destructure the type parameter \`${r.name}\` with a tuple pattern`, pattern.pos, 1, "a generic function body cannot destructure a type parameter");
    }
    if (r.kind !== "Tuple") {
      throw err("E0329", `cannot destructure \`${typeToString(r)}\` with a tuple pattern`, pattern.pos, 1, `a tuple pattern needs a tuple value; bind it with a plain name instead`);
    }
    if (r.elems.length !== pattern.elems.length) {
      throw err("E0329", `tuple pattern has ${pattern.elems.length} slot${pattern.elems.length === 1 ? "" : "s"}, but \`${typeToString(r)}\` has ${r.elems.length}`, pattern.pos, 1, `write a pattern with ${r.elems.length} slot${r.elems.length === 1 ? "" : "s"}, using \`_\` to ignore a slot`);
    }
    for (let k = 0; k < pattern.elems.length; k++) {
      this.bindPattern(pattern.elems[k]!, r.elems[k]!, mutable, seen, what);
    }
  }

  private checkStmt(s: Stmt): void {
    switch (s.kind) {
      case "let":
      case "var": {
        const pattern = s.pattern;
        const simpleName = pattern.kind === "name" ? pattern.name : null;
        if (simpleName) this.checkNoBuiltinName(simpleName.name, simpleName.pos, "a variable name");
        const annotated = s.type ? this.resolveTypeExpr(s.type, this.ctx!.sig.typeParams) : null;
        if (annotated && resolve(annotated).kind === "Unit") {
          if (simpleName) {
            throw err("E0301", `variable \`${simpleName.name}\` cannot have type \`Unit\``, s.type!.pos, 4, "Unit means \"no value\"; remove the annotation");
          }
          throw err("E0301", "a bound pattern cannot have type `Unit`", s.type!.pos, 4, "Unit means \"no value\"; remove the annotation");
        }
        const initType = this.checkExpr(s.init, annotated ?? undefined);
        let type: Type;
        if (annotated) {
          type = this.unify(annotated, initType, s.init.pos, `the annotation says \`${typeToString(annotated)}\`, but the value is \`${typeToString(initType)}\``);
        } else {
          type = initType;
          const r = resolve(type);
          if (pattern.kind !== "wildcard" && r.kind === "Unit") {
            if (simpleName) {
              throw err("E0301", `variable \`${simpleName.name}\` cannot have type \`Unit\``, simpleName.pos, simpleName.name.length, "Unit means \"no value\"; remove the binding or use the expression directly");
            }
            throw err("E0301", "this value cannot be bound: it has type `Unit`", s.init.pos, 1, "Unit means \"no value\"; remove the binding or use the expression directly");
          }
          if (r.kind === "IntLit") type = INT;
          if (simpleName && resolve(type).kind === "Var") {
            this.constraints.push({ kind: "varUnit", name: simpleName.name, type, pos: simpleName.pos });
          }
        }
        if (pattern.kind === "name") {
          const sameScope = this.scopes[this.scopes.length - 1]!;
          const existing = sameScope.get(pattern.name.name);
          if (existing && !existing.mutable) {
            throw err(
              "E0339",
              `let binding \`${pattern.name.name}\` shadows an immutable binding \`${pattern.name.name}\` in the same scope`,
              pattern.name.pos,
              pattern.name.name.length,
              `use a new name, for example \`${pattern.name.name}2\`, or declare \`var ${pattern.name.name}\` and assign to it`,
            );
          }
          if (existing && existing.mutable) {
            throw err(
              "E0340",
              `binding \`${pattern.name.name}\` is already declared as a mutable binding in the same scope`,
              pattern.name.pos,
              pattern.name.name.length,
              `assign to \`${pattern.name.name}\` instead of declaring it again`,
            );
          }
          this.bind(pattern.name.name, {
            type,
            mutable: s.kind === "var",
            staticShape: this.staticShapeOf(s.init),
            intList: this.staticShapeList(s.init),
          });
        } else if (pattern.kind === "tuple") {
          this.bindPattern(pattern, type, s.kind === "var", new Set());
        }
        return;
      }
      case "assign": {
        const target = s.target;
        if (target.kind === "field") {
          this.checkFieldAssign(target, s.value);
          return;
        }
        if (target.kind === "index") {
          const elemType = this.checkIndex(target);
          const vt = this.checkExpr(s.value, elemType);
          this.unify(elemType, vt, s.value.pos, `a list element has type \`${typeToString(elemType)}\``);
          return;
        }
        if (target.kind !== "ident") {
          throw err("E0306", "this assignment target is not supported", s.pos, 1, "assign to a variable, a field of a variable, or a list element");
        }
        let b = this.lookup(target.name);
        if (!b) {
          b = this.capturedWrite(target.name, target.pos);
          if (!b) throw err("E0302", `cannot find variable \`${target.name}\``, target.pos, target.name.length, "declare it first with `let` or `var`");
        }
        if (!b.mutable) {
          throw err("E0306", `cannot assign to \`${target.name}\`, because it is a \`let\` binding`, target.pos, target.name.length, `change \`let ${target.name}\` to \`var ${target.name}\` to make it mutable`);
        }
        const vt = this.checkExpr(s.value, b.type);
        this.unify(b.type, vt, s.value.pos, `\`${target.name}\` has type \`${typeToString(b.type)}\``);
        b.staticShape = this.staticShapeOf(s.value);
        b.intList = this.staticShapeList(s.value);
        return;
      }
      case "if":
        this.checkIf(s);
        return;
      case "while":
        this.checkCond(s.cond, "while");
        this.ctx!.loopDepth += 1;
        this.checkBlock(s.body);
        this.ctx!.loopDepth -= 1;
        return;
      case "for": {
        const iterType = this.checkExpr(s.iterable);
        const r = resolve(iterType);
        if (r.kind !== "List") {
          const hint = r.kind === "Map" ? "iterate with `for key in map.keys()`" : r.kind === "Set" ? "iterate with `for value in set.to_list()`" : "iterate over a list, for example `for x in xs`";
          throw err("E0301", `the value in a \`for\` loop must be a \`List\`, found \`${typeToString(iterType)}\``, s.iterable.pos, 1, hint);
        }
        this.scopes.push(new Map());
        this.bindPattern(s.pattern, r.elem, false, new Set(), "a loop variable name");
        this.ctx!.loopDepth += 1;
        this.checkBlock(s.body);
        this.ctx!.loopDepth -= 1;
        this.scopes.pop();
        return;
      }
      case "return": {
        const ret = this.ctx!.sig.returnType;
        if (s.value === null) {
          this.unify(ret, UNIT, s.pos, this.returnHelp());
        } else {
          const vt = this.checkExpr(s.value, ret);
          this.unify(ret, vt, s.value.pos, this.returnHelp());
        }
        return;
      }
      case "break":
        if (this.ctx!.loopDepth === 0) {
          throw err("E0310", "`break` is only allowed inside a loop", s.pos, 5, "remove it or move it into a loop");
        }
        return;
      case "continue":
        if (this.ctx!.loopDepth === 0) {
          throw err("E0310", "`continue` is only allowed inside a loop", s.pos, 8, "remove it or move it into a loop");
        }
        return;
      case "nested_fn": {
        const sig = this.signatures.get(s.decl.name.name)!;
        const savedCtx = this.ctx;
        const savedScopes = this.scopes;
        const savedCapture = this.captureScopes;
        this.captureScopes = savedCapture ? [...savedCapture, ...savedScopes] : [...savedScopes];
        this.scopes = [new Map()];
        for (let k = 0; k < s.decl.params.length; k++) {
          this.scopes[0]!.set(sig.paramNames[k]!, { type: sig.params[k]!, mutable: false });
        }
        this.ctx = { sig, loopDepth: 0 };
        // Capture lookup sees the outer function's local scopes, including scopes
        // that are themselves captures of this nested function.
        this.checkBlock(s.decl.body);
        this.ctx = savedCtx;
        this.scopes = savedScopes;
        this.captureScopes = savedCapture;
        this.constraints.push({ kind: "returnPath", sig });
        return;
      }
      case "expr_stmt":
        this.checkExpr(s.expr);
        return;
    }
  }

  private checkFieldAssign(target: Extract<Expr, { kind: "field" }>, value: Expr): void {
    if (target.base.kind !== "ident") {
      throw err("E0306", "a field can only be assigned on a variable", target.pos, 1, "copy the value to a `var` first");
    }
    const baseName = target.base.name;
    const b = this.lookup(baseName);
    if (!b) {
      this.capturedWrite(baseName, target.base.pos);
      throw err("E0302", `cannot find variable \`${baseName}\``, target.base.pos, baseName.length, "declare it first with `let` or `var`");
    }
    this.exprTypes.set(target.base, b.type);
    if (!b.mutable) {
      throw err("E0306", `cannot change a field of \`${baseName}\`, because \`${baseName}\` is a \`let\` binding`, target.base.pos, baseName.length, `change \`let ${baseName}\` to \`var ${baseName}\` to make it mutable; parameters are immutable too`);
    }
    const bt = resolve(b.type);
    const fieldName = target.field.name;
    if (bt.kind === "Struct") {
      const ft = this.lookupField(bt.name, fieldName);
      if (!ft) {
        throw err("E0320", `struct \`${bt.name}\` has no field \`${fieldName}\``, target.field.pos, fieldName.length, `fields of \`${bt.name}\`: ${this.fieldNames(bt.name)}`);
      }
      this.checkFieldAccess(bt.name, fieldName, target.field.pos, fieldName.length);
      const vt = this.checkExpr(value, ft);
      this.unify(ft, vt, value.pos, `field \`${fieldName}\` has type \`${typeToString(ft)}\``);
      this.exprTypes.set(target, ft);
      return;
    }
    if (bt.kind === "Var") {
      const vt = this.checkExpr(value);
      const result = freshVar();
      this.exprTypes.set(target, result);
      this.constraints.push({ kind: "fieldAssign", base: b.type, field: fieldName, result, value: vt, pos: target.field.pos, module: this.currentModule });
      return;
    }
    throw err("E0320", `cannot assign to a field of \`${baseName}\`: \`${typeToString(bt)}\` is not a struct`, target.field.pos, fieldName.length, "field access works on structs only");
  }

  private returnHelp(): string | undefined {
    return this.ctx?.sig.declaredReturn
      ? `function \`${this.ctx.sig.name}\` is declared to return \`${typeToString(this.ctx.sig.returnType)}\``
      : undefined;
  }

  private checkIf(s: IfStmt): void {
    this.checkCond(s.cond, "if");
    this.checkBlock(s.then);
    if (s.else) {
      if ("stmts" in s.else) this.checkBlock(s.else);
      else this.checkIf(s.else);
    }
  }

  private checkCond(cond: Expr, what: string): void {
    const t = this.checkExpr(cond, BOOL);
    this.unify(BOOL, t, cond.pos, `the condition of \`${what}\` must be \`Bool\`, found \`${typeToString(t)}\``);
  }

  // ---- expressions ----

  private checkExpr(e: Expr, expected?: Type): Type {
    const t = this.checkExprInner(e, expected);
    this.exprTypes.set(e, t);
    return t;
  }

  private checkExprInner(e: Expr, expected?: Type): Type {
    switch (e.kind) {
      case "int":
        return { kind: "IntLit", expr: e };
      case "float":
        return FLOAT;
      case "bool":
        return BOOL;
      case "string":
        return STRING;
      case "ident": {
        const b = this.lookup(e.name);
        if (b) {
          if (b.staticShape) this.tensorShapes.set(e, b.staticShape);
          return b.type;
        }
        const cap = this.lookupCapture(e.name);
        if (cap) {
          if (cap.staticShape) this.tensorShapes.set(e, cap.staticShape);
          return cap.type;
        }
        const sig = this.lookupFn(e.name) ?? this.signatures.get(e.name);
        if (sig) {
          if (sig.typeParams.length > 0) {
            let typeArgs: Type[] | undefined;
            if (e.typeArgs) {
              if (e.typeArgs.length !== sig.typeParams.length) {
                throw err(
                  "E0323",
                  `generic function \`${sig.name}\` needs ${sig.typeParams.length} type argument${sig.typeParams.length === 1 ? "" : "s"}, but ${e.typeArgs.length} ${e.typeArgs.length === 1 ? "was" : "were"} given`,
                  e.pos,
                  e.name.length,
                  `write \`${sig.name}::<${sig.typeParams.map(() => "Int").join(", ")}>\``,
                );
              }
              const outerParams = this.ctx?.sig.typeParams ?? [];
              typeArgs = e.typeArgs.map((te) => this.resolveTypeExpr(te, outerParams));
            } else if (expected) {
              const exp = resolve(expected);
              if (exp.kind === "Fn" && exp.params.length === sig.params.length) {
                const map = new Map<string, Type>();
                for (const tp of sig.typeParams) map.set(tp, freshVar());
                const inst: Type = {
                  kind: "Fn",
                  params: sig.params.map((p) => substitute(p, map)),
                  ret: substitute(sig.returnType, map),
                };
                this.unify(exp, inst, e.pos, `the expected function type is \`${typeToString(exp)}\``, e.name.length);
                const resolved = sig.typeParams.map((tp) => resolve(map.get(tp)!));
                if (resolved.every((t) => t.kind !== "Var" && t.kind !== "Param")) typeArgs = resolved;
              }
            }
            if (!typeArgs) this.genericRefError(sig, e.pos, e.name.length);
            this.genericRefs.set(e, { sig, typeArgs });
            if (this.ctx) this.exprOwners.set(e, this.ctx.sig);
            return this.genericFnType(sig, typeArgs);
          }
          this.fnRefs.set(e, sig);
          if (this.ctx) this.exprOwners.set(e, this.ctx.sig);
          return { kind: "Fn", params: sig.params.slice(), ret: sig.returnType };
        }
        if (BUILTINS.has(e.name)) {
          return this.checkBuiltinValue(e, expected);
        }
        throw err("E0302", `cannot find value \`${e.name}\` in this scope`, e.pos, e.name.length, "declare it first with `let` or `var`");
      }
      case "call":
        return this.checkCall(e, expected);
      case "method_call":
        return this.checkMethodCall(e);
      case "unary": {
        const operandType = this.checkExpr(e.operand, e.op === "-" ? (expected && resolve(expected).kind === "Float" ? FLOAT : undefined) : BOOL);
        if (e.op === "!") {
          this.unify(BOOL, operandType, e.operand.pos, `\`!\` needs a \`Bool\`, found \`${typeToString(operandType)}\``);
          return BOOL;
        }
        const r = resolve(operandType);
        if (r.kind === "IntLit") return r;
        if (r.kind === "Int" || r.kind === "Float" || r.kind === "Var" || r.kind === "Param") {
          this.constraints.push({ kind: "neg", operand: operandType, pos: e.pos });
          return operandType;
        }
        throw err("E0307", `unary \`-\` is not defined for \`${typeToString(operandType)}\``, e.pos, 1, "unary `-` works on Int and Float");
      }
      case "binary":
        return this.checkBinary(e, expected);
      case "struct_lit":
        return this.checkStructLit(e);
      case "field":
        return this.checkField(e, expected);
      case "tuple": {
        const elems: Type[] = [];
        for (const el of e.elems) {
          const t = this.checkExpr(el, expected && resolve(expected).kind === "Tuple" ? undefined : undefined);
          if (resolve(t).kind === "Unit") {
            throw err("E0301", "a tuple element cannot have type `Unit`", el.pos, 1, "Unit means \"no value\"; remove the element");
          }
          elems.push(t);
        }
        const result = tupleType(elems);
        if (expected !== undefined) {
          const exp = resolve(expected);
          if (exp.kind === "Tuple" && exp.elems.length === e.elems.length) {
            for (let k = 0; k < e.elems.length; k++) {
              this.unify(exp.elems[k]!, elems[k]!, e.elems[k]!.pos, `tuple element ${k + 1} has type \`${typeToString(exp.elems[k]!)}\``);
            }
            return exp;
          }
        }
        return result;
      }
      case "fn_expr":
        return this.checkFnExpr(e);
      case "variant":
        return this.checkVariant(e, expected);
      case "match":
        return this.checkMatch(e);
      case "try":
        return this.checkTry(e);
      case "list":
        return this.checkList(e, expected);
      case "index":
        return this.checkIndex(e);
      case "if_expr": {
        this.checkCond(e.cond, "if");
        const thenType = this.checkExpr(e.thenExpr, expected);
        const elseType = this.checkExpr(e.elseExpr, expected ?? thenType);
        return this.unify(thenType, elseType, e.elseExpr.pos, `both branches of an \`if\` expression must have the same type; the then branch is \`${typeToString(resolve(thenType))}\` and the else branch is \`${typeToString(resolve(elseType))}\``);
      }
      case "interp": {
        for (const part of e.parts) {
          if (typeof part === "string") continue;
          const t = this.checkExpr(part);
          const r = resolve(t);
          if (r.kind === "Param") {
            throw err("E0324", `cannot put the type parameter \`${r.name}\` in a string`, part.pos, 1, "a generic function body can only interpolate Int, Float, Bool and String");
          }
          if (r.kind !== "Int" && r.kind !== "IntLit" && r.kind !== "Float" && r.kind !== "Bool" && r.kind !== "String" && r.kind !== "Var" && r.kind !== "Error" && !(r.kind === "Tuple" && this.isPrintableTuple(r))) {
            throw err("E0324", `cannot put \`${typeToString(r)}\` in a string`, part.pos, 1, "interpolation works with Int, Float, Bool, String and printable tuples; convert the value with `str` first");
          }
        }
        return STRING;
      }
    }
  }

  private isPrintableTuple(t: Extract<Type, { kind: "Tuple" }>): boolean {
    return t.elems.every((e) => {
      const r = resolve(e);
      if (r.kind === "Int" || r.kind === "IntLit" || r.kind === "Float" || r.kind === "Bool" || r.kind === "String" || r.kind === "Var" || r.kind === "Error") return true;
      if (r.kind === "Tuple") return this.isPrintableTuple(r);
      return false;
    });
  }

  private checkFnExpr(e: FnExpr): Type {
    if (this.ctx && this.ctx.sig.typeParams.length > 0) {
      throw err("E0326", "anonymous functions inside generic functions are not supported yet", e.pos, 2, "move the anonymous function to a non-generic function, or use a named function");
    }
    let name = `__vel_lambda_${this.lambdaCount++}`;
    while (this.signatures.has(name)) name = `__vel_lambda_${this.lambdaCount++}`;
    if (e.returnType !== null && e.body.stmts.length > 0) {
      const last = e.body.stmts[e.body.stmts.length - 1]!;
      if (last.kind === "expr_stmt") {
        e.body.stmts[e.body.stmts.length - 1] = { kind: "return", value: last.expr, pos: last.pos };
      }
    }
    const decl: FnDecl = {
      kind: "fn",
      name: { name, pos: e.pos, endCol: e.endCol },
      receiver: null,
      typeParams: [],
      params: e.params,
      returnType: e.returnType,
      body: e.body,
      pos: e.pos,
    };
    const sig = this.registerSignature(decl, name, null);
    sig.nested = true;
    this.lambdaSigs.set(e, sig);
    if (this.ctx) this.exprOwners.set(e, this.ctx.sig);
    const savedCtx = this.ctx;
    const savedScopes = this.scopes;
    const savedCapture = this.captureScopes;
    this.captureScopes = savedCapture ? [...savedCapture, ...savedScopes] : [...savedScopes];
    this.scopes = [new Map()];
    for (let k = 0; k < sig.params.length; k++) {
      this.scopes[0]!.set(sig.paramNames[k]!, { type: sig.params[k]!, mutable: false });
    }
    this.ctx = { sig, loopDepth: 0 };
    this.checkBlock(e.body);
    this.ctx = savedCtx;
    this.scopes = savedScopes;
    this.captureScopes = savedCapture;
    this.constraints.push({ kind: "returnPath", sig });
    return { kind: "Fn", params: sig.params.slice(), ret: sig.returnType };
  }

  private checkBuiltinValue(e: Extract<Expr, { kind: "ident" }>, expected?: Type): Type {
    const exp = expected ? resolve(expected) : null;
    if (!exp || exp.kind !== "Fn") {
      throw err("E0304", `built-in \`${e.name}\` cannot be used as a value`, e.pos, e.name.length, `call it, for example \`${e.name}(x)\`, or pass it where a function type is expected`);
    }
    const bindings = new Map<string, Binding>();
    const fakeArgs: Expr[] = [];
    for (let k = 0; k < exp.params.length; k++) {
      const pname = `__vel_bp_${k}`;
      bindings.set(pname, { type: exp.params[k]!, mutable: false });
      fakeArgs.push({ kind: "ident", name: pname, pos: e.pos, endCol: e.endCol });
    }
    const fakeCall: Extract<Expr, { kind: "call" }> = {
      kind: "call",
      callee: e.name,
      args: fakeArgs,
      pos: e.pos,
      calleePos: e.pos,
      calleeEndCol: e.endCol,
    };
    this.scopes.push(bindings);
    let actualRet: Type;
    try {
      actualRet = this.checkBuiltin(fakeCall, exp.ret);
    } finally {
      this.scopes.pop();
    }
    this.unify(exp.ret, actualRet, e.pos, `built-in \`${e.name}\` used as a value returns \`${typeToString(actualRet)}\`, but the expected function returns \`${typeToString(exp.ret)}\``);
    this.builtinValues.set(e, exp);
    return exp;
  }

  private lookupFn(name: string): FnSig | null {
    for (let i = this.fnScopes.length - 1; i >= 0; i--) {
      const sig = this.fnScopes[i]!.get(name);
      if (sig) return sig;
    }
    return null;
  }

  private checkStructLit(e: Extract<Expr, { kind: "struct_lit" }>): Type {
    const name = e.structName;
    const kind = this.typeNames.get(name);
    if (kind === undefined) {
      throw err("E0320", `cannot find struct \`${name}\``, e.namePos, name.length, `declare it with \`struct ${name} { ... }\``);
    }
    if (kind === "enum") {
      throw err("E0320", `\`${name}\` is an enum, not a struct`, e.namePos, name.length, `create a value with \`${name}::Variant\``);
    }
    const info = this.structs.get(name)!;
    const seen = new Set<string>();
    const values = new Map<string, Expr>();
    for (const f of e.fields) {
      const fname = f.name.name;
      if (seen.has(fname)) {
        throw err("E0320", `field \`${fname}\` is given more than once`, f.name.pos, fname.length, "give each field one value");
      }
      seen.add(fname);
      const ft = this.lookupField(name, fname);
      if (ft === null) {
        throw err("E0320", `struct \`${name}\` has no field \`${fname}\``, f.name.pos, fname.length, `fields of \`${name}\`: ${this.fieldNames(name)}`);
      }
      this.checkFieldAccess(name, fname, f.name.pos, fname.length);
      const vt = this.checkExpr(f.value, ft);
      this.unify(ft, vt, f.value.pos, `field \`${fname}\` has type \`${typeToString(ft)}\``);
      values.set(fname, f.value);
    }
    for (const f of info.fields) {
      if (!seen.has(f.name)) {
        throw err("E0320", `struct literal for \`${name}\` is missing field \`${f.name}\``, e.namePos, name.length, `add \`${f.name}: ...\`, or check the field name`);
      }
    }
    return structType(name);
  }

  private checkField(e: Extract<Expr, { kind: "field" }>, expected?: Type): Type {
    const bt = this.checkExpr(e.base);
    const b = resolve(bt);
    const fname = e.field.name;
    if (/^[0-9]+$/.test(fname)) {
      const idx = Number(fname);
      if (b.kind === "Tuple") {
        if (idx >= b.elems.length) {
          throw err("E0329", `tuple \`${typeToString(b)}\` has ${b.elems.length} fields, so .${idx} is out of range`, e.field.pos, fname.length, `use .0 to .${b.elems.length - 1}`);
        }
        return b.elems[idx]!;
      }
      if (b.kind === "Error") return ERROR;
      if (b.kind === "Var") {
        throw err("E0329", `cannot access .${idx} because the type of the value is not known yet`, e.field.pos, fname.length, "add a type annotation to the variable");
      }
      if (b.kind === "Param") {
        throw err("E0329", `cannot access .${idx} on the type parameter \`${b.name}\``, e.field.pos, fname.length, "a generic function body cannot use tuple fields of a type parameter");
      }
      throw err("E0320", `cannot access field .${idx} on a value of type \`${typeToString(b)}\``, e.field.pos, fname.length, "numeric field access works on tuples only");
    }
    if (b.kind === "Struct") {
      const ft = this.lookupField(b.name, fname);
      if (ft === null) {
        const msig = this.methods.get(b.name)?.get(fname);
        if (msig) {
          this.checkMethodAccess(b.name, fname, e.field.pos, fname.length);
          this.methodRefs.set(e, msig);
          return { kind: "Fn", params: msig.params.slice(1), ret: msig.returnType };
        }
        throw err("E0320", `struct \`${b.name}\` has no field \`${fname}\``, e.field.pos, fname.length, `fields of \`${b.name}\`: ${this.fieldNames(b.name)}`);
      }
      this.checkFieldAccess(b.name, fname, e.field.pos, fname.length);
      return ft;
    }
    if (b.kind === "Var") {
      const result = freshVar();
      this.constraints.push({ kind: "fieldRead", base: bt, field: fname, result, pos: e.field.pos, module: this.currentModule });
      return result;
    }
    if (b.kind === "Param") {
      throw err("E0320", `cannot access a field on the type parameter \`${b.name}\``, e.field.pos, fname.length, "a generic function body cannot use fields of a type parameter");
    }
    throw err("E0320", `cannot access field \`${fname}\` on a value of type \`${typeToString(b)}\``, e.field.pos, fname.length, "field access works on structs only");
  }

  private checkVariant(e: Extract<Expr, { kind: "variant" }>, expected?: Type): Type {
    const name = e.enumName;
    if (name === "Map" || name === "Set") {
      if (e.variant.name !== "new") {
        throw err("E0321", `\`${name}\` has no variant \`${e.variant.name}\``, e.variant.pos, e.variant.name.length, name === "Map" ? "create an empty map with `Map::new()`" : "create an empty set with `Set::new()`");
      }
      if (e.args.length !== 0) {
        throw err("E0321", `\`${name}::new\` takes no arguments`, e.pos, name.length, `write \`${name}::new()\``);
      }
      const result = name === "Map" ? mapType(freshVar(), freshVar()) : setType(freshVar());
      if (expected !== undefined) {
        this.unify(expected, result, e.pos, `the expected type is \`${typeToString(resolve(expected))}\``, name.length);
      }
      const r = resolve(result);
      if (r.kind === "Map") this.validateKeyType(r.key, e.pos, "Map");
      if (r.kind === "Set") this.validateKeyType(r.elem, e.pos, "Set");
      return result;
    }
    const kind = this.typeNames.get(name);
    if (kind === undefined) {
      throw err("E0321", `cannot find enum \`${name}\``, e.enumPos, name.length, `declare it with \`enum ${name} { ... }\``);
    }
    if (kind === "struct") {
      throw err("E0321", `\`${name}\` is a struct, not an enum`, e.enumPos, name.length, `create a value with \`${name} { ... }\``);
    }
    const base = this.enums.get(name)!;
    const v = base.variants.find((x) => x.name === e.variant.name);
    if (!v) {
      throw err("E0321", `enum \`${name}\` has no variant \`${e.variant.name}\``, e.variant.pos, e.variant.name.length, `variants of \`${name}\`: ${this.variantNames(name)}`);
    }
    if (e.args.length !== v.fields.length) {
      const n = v.fields.length;
      throw err(
        "E0321",
        `variant \`${name}::${v.name}\` takes ${n} ${n === 1 ? "value" : "values"}, but ${e.args.length} ${e.args.length === 1 ? "was" : "were"} given`,
        e.pos,
        name.length,
        n === 0 ? `write \`${name}::${v.name}\` without parentheses` : undefined,
      );
    }
    const typeParams = base.typeParams ?? [];
    const typeArgs = typeParams.map(() => freshVar() as Type);
    const result = enumType(name, typeArgs);
    if (expected !== undefined) {
      this.unify(expected, result, e.pos, `the expected type is \`${typeToString(resolve(expected))}\``, name.length);
    }
    const map = new Map<string, Type>();
    typeParams.forEach((tp, i) => map.set(tp, typeArgs[i]!));
    for (let k = 0; k < e.args.length; k++) {
      const arg = e.args[k]!;
      const fieldT = substitute(v.fields[k]!, map);
      const at = this.checkExpr(arg, fieldT);
      this.unify(fieldT, at, arg.pos, `value ${k + 1} of \`${name}::${v.name}\` has type \`${typeToString(fieldT)}\``);
    }
    return result;
  }

  /** Resolve the variant field types of an enum value type (including Result<T, E> and Option<T>). */
  private specializeEnum(t: EnumType): EnumInfo {
    const base = this.enums.get(t.name)!;
    if (!base.typeParams || base.typeParams.length === 0) return base;
    const map = new Map<string, Type>();
    base.typeParams.forEach((tp, i) => map.set(tp, t.args[i] ?? freshVar()));
    return {
      name: t.name,
      variants: base.variants.map((v) => ({ name: v.name, fields: v.fields.map((f) => substitute(f, map)), pos: v.pos })),
    };
  }

  private checkMatch(e: Extract<Expr, { kind: "match" }>): Type {
    const st = this.checkExpr(e.scrutinee);
    const s = resolve(st);
    if (s.kind === "Var") {
      throw err("E0322", "cannot match on a value whose type is not known yet", e.scrutinee.pos, 1, "add a type annotation, or declare the return type of the function that makes the value");
    }
    if (s.kind === "Param") {
      throw err("E0322", `cannot match on the type parameter \`${s.name}\``, e.scrutinee.pos, 1, "a generic function body cannot use `match` on a type parameter");
    }
    if (s.kind !== "Enum") {
      throw err("E0322", `\`match\` needs an enum value, found \`${typeToString(s)}\``, e.scrutinee.pos, 1, "match works on enum values only");
    }
    if (e.arms.length === 0) {
      throw err("E0322", "`match` needs at least one arm", e.pos, 5);
    }
    const previous: MatchPat[][] = [];
    const result = freshVar();
    for (const arm of e.arms) {
      const seen = new Set<string>();
      const bindings: { pattern: Extract<Pattern, { kind: "binding" }>; type: Type }[] = [];
      const npat = this.checkMatchPattern(arm.pattern, s, bindings, seen);
      if (!this.matchUseful(previous, [npat], [s])) {
        const top = npat.kind === "variant" ? npat : null;
        const fullyCovered = top !== null && previous.some((row) => {
          const first = row[0];
          if (first && first.kind === "variant" && first.enumName === top.enumName && first.variantName === top.variantName && first.fields.every((f) => f.kind === "wild")) return true;
          return false;
        });
        if (top && fullyCovered) {
          throw err("E0322", `variant \`${top.enumName}::${top.variantName}\` is already covered by an earlier arm`, top.pos, top.enumName.length);
        }
        const hasWild = previous.some((row) => row[0]?.kind === "wild");
        if (hasWild) {
          throw err("E0322", "arm is unreachable: an earlier `_` arm already covers every value", arm.pattern.pos, 1, "remove this arm or change the earlier `_` arm");
        }
        throw err("E0322", `arm is unreachable: pattern \`${formatMatchPat(npat)}\` is already covered by earlier arms`, arm.pattern.pos, 1, "remove this arm or change an earlier pattern or guard");
      }
      this.scopes.push(new Map());
      for (const b of bindings) this.bind(b.pattern.name.name, { type: b.type, mutable: false });
      if (arm.guard) {
        const gt = this.checkExpr(arm.guard);
        const resolvedGuard = resolve(gt);
        if (resolvedGuard.kind !== "Bool") {
          throw err(
            "E0338",
            `match guard must be \`Bool\`, found \`${typeToString(resolvedGuard)}\``,
            arm.guard.pos,
            1,
            "write a Bool condition after `if`, for example `if n > 0`",
          );
        }
      }
      const bt = this.checkExpr(arm.body, resolve(result).kind === "Var" ? undefined : result);
      this.scopes.pop();
      this.unify(result, bt, arm.body.pos, "all arms of a `match` must have the same type");
      if (!arm.guard) previous.push([npat]);
    }
    const missing = this.findMissing(previous, [s]);
    if (missing && missing.length > 0) {
      const witness = formatMatchPat(missing[0]!);
      throw err("E0322", `\`match\` does not cover \`${witness}\``, e.pos, 5, `add an arm for \`${witness}\``);
    }
    return result;
  }

  private checkMatchPattern(
    pattern: Pattern,
    expected: Type,
    bindings: { pattern: Extract<Pattern, { kind: "binding" }>; type: Type }[],
    seen: Set<string>,
  ): MatchPat {
    if (pattern.kind === "wildcard") return { kind: "wild", pos: pattern.pos };
    if (pattern.kind === "binding") {
      const name = pattern.name.name;
      const type = resolve(expected);
      this.checkNoBuiltinName(name, pattern.name.pos, "a binding name");
      if (seen.has(name)) {
        throw err("E0315", `binding \`${name}\` is given more than once`, pattern.name.pos, name.length, "give each binding a different name");
      }
      seen.add(name);
      this.patternBindings.set(pattern, type);
      bindings.push({ pattern, type });
      return { kind: "wild", pos: pattern.pos };
    }
    const exp = resolve(expected);
    if (exp.kind !== "Enum") {
      if (exp.kind === "Var") {
        throw err("E0322", `cannot match pattern \`${pattern.variant.name}\` on a value whose type is not known yet`, pattern.pos, 1, "add a type annotation so the payload type is known");
      }
      throw err("E0322", `pattern \`${pattern.variant.name}\` needs an enum value, found \`${typeToString(exp)}\``, pattern.pos, 1, "match nested patterns against enum payloads only");
    }
    const enumName = exp.name;
    const info = this.specializeEnum(exp);
    if (pattern.enumName) {
      const declared = pattern.enumName.name;
      if (declared !== enumName) {
        const k = this.typeNames.get(declared);
        if (k === undefined) {
          throw err("E0322", `cannot find enum \`${declared}\``, pattern.enumName.pos, declared.length);
        }
        throw err("E0322", `pattern \`${declared}::${pattern.variant.name}\` does not match an enum of type \`${enumName}\``, pattern.pos, declared.length, `use \`${enumName}::...\` here`);
      }
    }
    const variantIndex = info.variants.findIndex((x) => x.name === pattern.variant.name);
    if (variantIndex < 0) {
      throw err("E0322", `enum \`${enumName}\` has no variant \`${pattern.variant.name}\``, pattern.variant.pos, pattern.variant.name.length, `variants of \`${enumName}\`: ${this.variantNames(enumName)}`);
    }
    const v = info.variants[variantIndex]!;
    if (pattern.fields.length !== v.fields.length) {
      const n = v.fields.length;
      throw err(
        "E0322",
        `pattern \`${enumName}::${v.name}\` needs ${n} ${n === 1 ? "binding" : "bindings"}, but ${pattern.fields.length} ${pattern.fields.length === 1 ? "was" : "were"} given`,
        pattern.pos,
        enumName.length,
        n === 0 ? `write \`${enumName}::${v.name}\` without parentheses` : `write \`${enumName}::${v.name}(${v.fields.map((_, k) => `x${k + 1}`).join(", ")})\``,
      );
    }
    this.patternEnums.set(pattern, enumName);
    const fields = pattern.fields.map((f, k) => this.checkMatchPattern(f, v.fields[k]!, bindings, seen));
    return { kind: "variant", enumName, variantIndex, variantName: v.name, fields, pos: pattern.pos };
  }

  private specializeMatchRows(rows: MatchPat[][], enumName: string, variantName: string, arity: number): MatchPat[][] {
    const out: MatchPat[][] = [];
    for (const row of rows) {
      const head = row[0];
      if (!head) continue;
      if (head.kind === "wild") {
        out.push([...Array.from({ length: arity }, () => ({ kind: "wild" as const, pos: head.pos })), ...row.slice(1)]);
      } else if (head.enumName === enumName && head.variantName === variantName) {
        out.push([...head.fields, ...row.slice(1)]);
      }
    }
    return out;
  }

  private matchUseful(rows: MatchPat[][], vec: MatchPat[], types: Type[]): boolean {
    if (rows.length === 0) return true;
    if (vec.length === 0) return false;
    const q = vec[0]!;
    const qs = vec.slice(1);
    const t = resolve(types[0]!);
    const ts = types.slice(1);
    if (q.kind === "variant") {
      const exp = t;
      if (exp.kind !== "Enum") throw new Error("internal error: match usefulness on a non-enum pattern");
      const info = this.specializeEnum(exp);
      const v = info.variants.find((x) => x.name === q.variantName);
      if (!v) throw new Error(`internal error: unknown variant ${q.variantName}`);
      const spec = this.specializeMatchRows(rows, q.enumName, q.variantName, v.fields.length);
      return this.matchUseful(spec, [...q.fields, ...qs], [...v.fields, ...ts]);
    }
    if (t.kind !== "Enum") {
      const def = rows.filter((r) => r[0]?.kind === "wild").map((r) => r.slice(1));
      return this.matchUseful(def, qs, ts);
    }
    const info = this.specializeEnum(t);
    const present = new Set<string>();
    for (const row of rows) {
      const head = row[0];
      if (head?.kind === "variant") present.add(head.variantName);
    }
    if (present.size < info.variants.length) {
      const def = rows.filter((r) => r[0]?.kind === "wild").map((r) => r.slice(1));
      return this.matchUseful(def, qs, ts);
    }
    for (const v of info.variants) {
      const spec = this.specializeMatchRows(rows, t.name, v.name, v.fields.length);
      const wildVec: MatchPat[] = v.fields.map((_, k) => ({ kind: "wild", pos: rows[0]?.[0]?.pos ?? { file: "<internal>", line: 0, col: 0, offset: 0 } }));
      if (this.matchUseful(spec, [...wildVec, ...qs], [...v.fields, ...ts])) return true;
    }
    return false;
  }

  private findMissing(rows: MatchPat[][], types: Type[]): MatchPat[] | null {
    if (rows.length === 0) {
      const pos: Pos = { file: "<internal>", line: 0, col: 0, offset: 0 };
      return types.map(() => ({ kind: "wild", pos }));
    }
    if (types.length === 0) return null;
    const t = resolve(types[0]!);
    const ts = types.slice(1);
    if (rows.every((r) => r[0]?.kind === "wild")) {
      const def = rows.map((r) => r.slice(1));
      const sub = this.findMissing(def, ts);
      if (!sub) return null;
      const pos: Pos = rows[0]?.[0]?.pos ?? { file: "<internal>", line: 0, col: 0, offset: 0 };
      return [{ kind: "wild", pos }, ...sub];
    }
    if (t.kind === "Enum") {
      const info = this.specializeEnum(t);
      for (let vi = 0; vi < info.variants.length; vi++) {
        const v = info.variants[vi]!;
        const spec = this.specializeMatchRows(rows, t.name, v.name, v.fields.length);
        const sub = this.findMissing(spec, [...v.fields, ...ts]);
        if (!sub) continue;
        const pos = rows[0]?.[0]?.pos ?? { file: "<internal>", line: 0, col: 0, offset: 0 };
        return [
          { kind: "variant", enumName: t.name, variantIndex: vi, variantName: v.name, fields: sub.slice(0, v.fields.length), pos },
          ...sub.slice(v.fields.length),
        ];
      }
      return null;
    }
    const def = rows.filter((r) => r[0]?.kind === "wild").map((r) => r.slice(1));
    const sub = this.findMissing(def, ts);
    if (!sub) return null;
    const pos: Pos = rows[0]?.[0]?.pos ?? { file: "<internal>", line: 0, col: 0, offset: 0 };
    return [{ kind: "wild", pos }, ...sub];
  }

  private checkTry(e: Extract<Expr, { kind: "try" }>): Type {
    const operand = resolve(this.checkExpr(e.expr));
    if (operand.kind !== "Enum" || (operand.name !== "Result" && operand.name !== "Option") || operand.args.length === 0) {
      throw err("E0327", "`?` needs a `Result<T, E>` or an `Option<T>` value", e.pos, 1, operand.kind === "Var" ? "add a type annotation so the type of the value is known" : "handle other values with `match` or `if`");
    }
    const sig = this.ctx!.sig;
    const ret = resolve(sig.returnType);
    const opDisplay = typeToString(operand);
    const wantReturn = operand.name === "Result" ? `Result<..., ${typeToString(operand.args[1]!)}>` : "Option<...>";
    if (ret.kind !== "Enum" || ret.name !== operand.name || ret.args.length === 0) {
      const retText = typeToString(sig.returnType);
      let help: string;
      if (ret.kind === "Var" && !sig.declaredReturn) {
        help = sig.name === "main"
          ? `handle the error with \`match\` or \`.unwrap()\`, or move this code into a function that returns \`-> ${wantReturn}\``
          : `declare the return type of \`${sig.name}\` as \`-> ${wantReturn}\`, or handle the error with \`match\``;
      } else if (operand.name === "Result" && ret.kind === "Enum" && ret.name === "Option") {
        help = `change the return type of \`${sig.name}\` to \`${wantReturn}\`, or handle the error with \`match\` or \`.unwrap()\``;
      } else if (operand.name === "Option" && ret.kind === "Enum" && ret.name === "Result") {
        help = `handle the Option with \`match\` or \`.unwrap()\`, or change the return type of \`${sig.name}\` to \`${wantReturn}\``;
      } else {
        help = `change the return type of \`${sig.name}\` to \`${wantReturn}\`, or handle the error with \`match\``;
      }
      throw err("E0327", `\`?\` on \`${opDisplay}\` cannot return from function \`${sig.name}\`, which returns \`${retText}\``, e.pos, 1, help);
    }
    if (operand.name === "Result") {
      this.unify(ret.args[1]!, operand.args[1]!, e.pos, `\`?\` returns the error from \`${opDisplay}\`; the error type must match the return type \`${typeToString(ret)}\``, 1);
    }
    return resolve(operand.args[0] ?? freshVar());
  }

  private checkList(e: Extract<Expr, { kind: "list" }>, expected: Type | undefined): Type {
    const exp = expected ? resolve(expected) : null;
    if (exp && exp.kind === "List") {
      const elemExpected = exp.elem;
      let merged: Type = resolve(elemExpected);
      for (let k = 0; k < e.elems.length; k++) {
        const el = e.elems[k]!;
        const et = this.checkExpr(el, merged.kind === "Var" || merged.kind === "IntLit" ? elemExpected : merged);
        merged = this.unify(elemExpected, et, el.pos, "all list elements must have the same type");
      }
      return listType(merged);
    }
    if (e.elems.length === 0) {
      throw err("E0323", "cannot infer the type of an empty list", e.pos, 2, "add a type annotation, for example `let xs: List<Int> = []`");
    }
    const first = e.elems[0]!;
    let merged = this.checkExpr(first);
    for (let k = 1; k < e.elems.length; k++) {
      const el = e.elems[k]!;
      const et = this.checkExpr(el);
      merged = this.unify(merged, et, el.pos, "all list elements must have the same type");
    }
    return listType(merged);
  }

  private checkIndex(e: Extract<Expr, { kind: "index" }>): Type {
    const bt = this.checkExpr(e.base);
    const it = this.checkExpr(e.index, INT);
    this.unify(INT, it, e.index.pos, `a list index must be \`Int\`, found \`${typeToString(it)}\``);
    const b = resolve(bt);
    if (b.kind === "List") return b.elem;
    if (b.kind === "Var") {
      const result = freshVar();
      this.constraints.push({ kind: "indexRead", base: bt, result, pos: e.index.pos });
      return result;
    }
    if (b.kind === "Param") {
      throw err("E0323", `cannot index into a value of the type parameter \`${b.name}\``, e.base.pos, 1, "indexing works on `List` values only");
    }
    throw err("E0323", `only a \`List\` can be indexed, found \`${typeToString(b)}\``, e.base.pos, 1, "indexing works on `List` values only");
  }

  // ---- calls ----

  private expectArgs(e: Extract<Expr, { kind: "call" }>, n: number): void {
    if (e.args.length === n) return;
    throw err(
      "E0303",
      e.args.length === 0 ? `\`${e.callee}\` needs ${n} ${n === 1 ? "argument" : "arguments"}, but none was given` : `\`${e.callee}\` takes ${n} ${n === 1 ? "argument" : "arguments"}, but ${e.args.length} were given`,
      e.pos,
      e.callee.length,
    );
  }

  private methodNames(structName: string): string {
    const table = this.methods.get(structName);
    return table ? [...table.keys()].map((m) => `\`${m}\``).join(", ") : "";
  }

  private genericFnType(sig: FnSig, typeArgs: Type[]): Type {
    const map = new Map<string, Type>();
    sig.typeParams.forEach((tp, i) => map.set(tp, typeArgs[i]!));
    return {
      kind: "Fn",
      params: sig.params.map((p) => substitute(p, map)),
      ret: substitute(sig.returnType, map),
    };
  }

  private genericRefError(sig: FnSig, pos: Pos, length: number): never {
    const exampleArgs = sig.typeParams.map(() => "Int").join(", ");
    const exampleType = sig.typeParams.map((tp) => `${tp} = Int`).join(", ");
    throw err(
      "E0326",
      `generic function \`${sig.name}\` needs explicit type arguments to be used as a value`,
      pos,
      length,
      `add type arguments: write \`${sig.name}::<${exampleArgs}>\` (${exampleType}), or give the value an expected function type and assign it with \`let f: fn(...) -> ... = ${sig.name}\``,
    );
  }

  private checkMethodCall(e: Extract<Expr, { kind: "method_call" }>): Type {
    const bt = this.checkExpr(e.base);
    const b = resolve(bt);
    const mname = e.method.name;
    if (b.kind === "Enum" && (b.name === "Result" || b.name === "Option")) {
      const display = typeToString(b);
      const isOption = b.name === "Option";
      const T = b.args[0] ?? freshVar();
      const E = isOption ? null : (b.args[1] ?? freshVar());
      const errCount = (want: number, hint: string): void => {
        if (e.args.length !== want) {
          throw err("E0303", `method \`${display}.${mname}\` takes ${want} ${want === 1 ? "argument" : "arguments"}, but ${e.args.length} ${e.args.length === 1 ? "was" : "were"} given`, e.pos, mname.length, hint);
        }
      };
      if (mname === "unwrap" || mname === "expect") {
        const want = mname === "unwrap" ? 0 : 1;
        errCount(want, mname === "unwrap" ? "call `value.unwrap()` with no arguments" : "call `value.expect(\"message\")` with one String message");
        if (mname === "expect") {
          const arg = e.args[0]!;
          const at = this.checkExpr(arg, STRING);
          this.unify(STRING, at, arg.pos, "the message of `expect` has type `String`");
        }
        return T;
      }
      if (mname === "unwrap_or") {
        errCount(1, `call \`${display}.unwrap_or(default)\``);
        const arg = e.args[0]!;
        const at = this.checkExpr(arg, T);
        this.unify(T, at, arg.pos, `the fallback of \`${display}.unwrap_or\` has type \`${typeToString(T)}\``);
        return T;
      }
      if (mname === "is_some" || mname === "is_none") {
        if (!isOption) {
          throw err("E0320", `\`${display}\` has no method \`${mname}\``, e.method.pos, mname.length, "use `is_ok()`, `is_err()`, `unwrap_or(default)`, `map`, `map_err`, `and_then` or `match` on Result values");
        }
        errCount(0, `call \`${display}.${mname}()\` with no arguments`);
        return BOOL;
      }
      if (mname === "is_ok" || mname === "is_err") {
        if (isOption) {
          throw err("E0320", `\`${display}\` has no method \`${mname}\``, e.method.pos, mname.length, "use `is_some()`, `is_none()`, `unwrap_or(default)`, `map`, `and_then`, `ok_or` or `match` on Option values");
        }
        errCount(0, `call \`${display}.${mname}()\` with no arguments`);
        return BOOL;
      }
      if (mname === "map") {
        errCount(1, `call \`${display}.map(function)\``);
        const out = freshVar();
        const ft: Type = { kind: "Fn", params: [T], ret: out };
        const arg = e.args[0]!;
        const at = this.checkExpr(arg, ft);
        this.unify(ft, at, arg.pos, `\`${display}.map\` needs a function from \`${typeToString(T)}\` to a result type`);
        return enumType(isOption ? "Option" : "Result", isOption ? [out] : [out, E!]);
      }
      if (mname === "map_err") {
        if (isOption) {
          throw err("E0320", `\`${display}\` has no method \`map_err\``, e.method.pos, mname.length, "Option has no error value; use `map`, `and_then`, `ok_or`, `unwrap_or`, `is_some`, `is_none` or `match`");
        }
        errCount(1, `call \`${display}.map_err(function)\``);
        const out = freshVar();
        const ft: Type = { kind: "Fn", params: [E!], ret: out };
        const arg = e.args[0]!;
        const at = this.checkExpr(arg, ft);
        this.unify(ft, at, arg.pos, `\`${display}.map_err\` needs a function from \`${typeToString(E!)}\` to a new error type`);
        return enumType("Result", [T, out]);
      }
      if (mname === "and_then") {
        errCount(1, `call \`${display}.and_then(function)\``);
        if (isOption) {
          const out = freshVar();
          const ft: Type = { kind: "Fn", params: [T], ret: enumType("Option", [out]) };
          const arg = e.args[0]!;
          const at = this.checkExpr(arg, ft);
          this.unify(ft, at, arg.pos, `\`${display}.and_then\` needs a function from \`${typeToString(T)}\` to \`Option<...>\``);
          return enumType("Option", [out]);
        }
        const out = freshVar();
        const ft: Type = { kind: "Fn", params: [T], ret: enumType("Result", [out, E!]) };
        const arg = e.args[0]!;
        const at = this.checkExpr(arg, ft);
        this.unify(ft, at, arg.pos, `\`${display}.and_then\` needs a function from \`${typeToString(T)}\` to \`Result<..., ${typeToString(E!)}>\``);
        return enumType("Result", [out, E!]);
      }
      if (mname === "ok_or") {
        if (!isOption) {
          throw err("E0320", `\`${display}\` has no method \`ok_or\``, e.method.pos, mname.length, "use `is_ok()`, `is_err()`, `unwrap_or(default)`, `map`, `map_err`, `and_then` or `match` on Result values");
        }
        errCount(1, `call \`${display}.ok_or(error)\``);
        const errT = freshVar();
        const arg = e.args[0]!;
        const at = this.checkExpr(arg, errT);
        this.unify(errT, at, arg.pos, "the error value of `ok_or` has one error type");
        const r = resolve(errT);
        const concrete = r.kind === "IntLit" ? INT : errT;
        return enumType("Result", [T, concrete]);
      }
      throw err("E0320", `\`${display}\` has no method \`${mname}\``, e.method.pos, mname.length, isOption ? "methods of Option: unwrap(), expect(message), unwrap_or(default), map(f), and_then(f), ok_or(error), is_some(), is_none()" : "methods of Result: unwrap(), expect(message), unwrap_or(default), map(f), map_err(f), and_then(f), is_ok(), is_err()");
    }
    if (b.kind === "List" && (mname === "map" || mname === "filter" || mname === "fold")) {
      return this.checkListMethod(e, b);
    }
    if (b.kind === "Map") return this.checkMapMethod(e, b);
    if (b.kind === "Set") return this.checkSetMethod(e, b);
    if (b.kind === "Var") {
      throw err("E0320", `cannot call method \`${mname}\` because the receiver type is not known yet`, e.method.pos, mname.length, "add a type annotation to the variable");
    }
    if (b.kind === "Param") {
      throw err("E0320", `cannot call method \`${mname}\` on the type parameter \`${b.name}\``, e.method.pos, mname.length, "a generic function body cannot call methods on a type parameter");
    }
    if (b.kind !== "Struct") {
      throw err("E0320", `cannot call method \`${mname}\` on a value of type \`${typeToString(bt)}\``, e.method.pos, mname.length, "methods work on structs only");
    }
    const sig = this.methods.get(b.name)?.get(mname);
    if (sig) this.checkMethodAccess(b.name, mname, e.method.pos, mname.length);
    if (!sig) {
      const hint = `methods of \`${b.name}\`: ${this.methodNames(b.name) || "none"}`;
      const ftype = this.lookupField(b.name, mname);
      if (ftype !== null) {
        const fr = resolve(ftype);
        if (fr.kind === "Fn") {
          if (e.args.length !== fr.params.length) {
            throw err("E0303", `this function field takes ${fr.params.length} argument${fr.params.length === 1 ? "" : "s"}, but ${e.args.length} ${e.args.length === 1 ? "was" : "were"} given`, e.pos, mname.length, `the field type is \`${typeToString(ftype)}\``);
          }
          for (let k = 0; k < e.args.length; k++) {
            const arg = e.args[k]!;
            const at = this.checkExpr(arg, fr.params[k]);
            this.unify(fr.params[k]!, at, arg.pos, `argument ${k + 1} of function field \`${mname}\` has type \`${typeToString(fr.params[k]!)}\``);
          }
          this.fieldCalls.set(e, ftype);
          if (this.ctx) this.exprOwners.set(e, this.ctx.sig);
          return fr.ret;
        }
        throw err("E0320", `struct \`${b.name}\` has no method \`${mname}\``, e.method.pos, mname.length, `\`${mname}\` is a field of type \`${typeToString(ftype)}\`; call it with value.${mname}() only when that type is a function`);
      }
      throw err("E0320", `struct \`${b.name}\` has no method \`${mname}\``, e.method.pos, mname.length, hint);
    }
    this.methodCalls.set(e, sig);
    if (this.ctx) this.exprOwners.set(e, this.ctx.sig);
    const expected = sig.params.length - 1;
    if (e.args.length !== expected) {
      throw err(
        "E0303",
        `method \`${b.name}.${mname}\` takes ${expected} ${expected === 1 ? "argument" : "arguments"}, but ${e.args.length} ${e.args.length === 1 ? "was" : "were"} given`,
        e.pos,
        mname.length,
        `the signature is \`${mname}(${sig.params.slice(1).map(typeToString).join(", ")}) -> ${typeToString(sig.returnType)}\``,
      );
    }
    for (let k = 0; k < e.args.length; k++) {
      const arg = e.args[k]!;
      const pt = sig.params[k + 1]!;
      const at = this.checkExpr(arg, pt);
      this.unify(pt, at, arg.pos, `argument ${k + 1} of method \`${mname}\` has type \`${typeToString(pt)}\``);
    }
    return sig.returnType;
  }

  private checkListMethod(e: Extract<Expr, { kind: "method_call" }>, b: Extract<Type, { kind: "List" }>): Type {
    const mname = e.method.name;
    const T = b.elem;
    if (mname === "map" || mname === "filter") {
      if (e.args.length !== 1) {
        throw err("E0303", `method \`List.${mname}\` takes 1 argument, but ${e.args.length} ${e.args.length === 1 ? "was" : "were"} given`, e.pos, mname.length, `call it as \`list.${mname}(function)\``);
      }
      const out = mname === "map" ? freshVar() : BOOL;
      const ft: Type = { kind: "Fn", params: [T], ret: out };
      const arg = e.args[0]!;
      const at = this.checkExpr(arg, ft);
      this.unify(ft, at, arg.pos, mname === "map" ? `\`List.map\` needs a function from \`${typeToString(T)}\` to a result type` : `\`List.filter\` needs a function \`fn(${typeToString(T)}) -> Bool\``);
      return mname === "map" ? listType(out) : listType(T);
    }
    if (e.args.length !== 2) {
      throw err("E0303", `method \`List.fold\` takes 2 arguments, but ${e.args.length} ${e.args.length === 1 ? "was" : "were"} given`, e.pos, mname.length, "call it as `list.fold(initial, function)`");
    }
    const initArg = e.args[0]!;
    const fnArg = e.args[1]!;
    const initT = this.checkExpr(initArg);
    const ft: Type = { kind: "Fn", params: [initT, T], ret: initT };
    const at = this.checkExpr(fnArg, ft);
    this.unify(ft, at, fnArg.pos, `\`List.fold\` needs a function \`fn(${typeToString(initT)}, ${typeToString(T)}) -> ${typeToString(initT)}\``);
    return initT;
  }

  private checkWebCallback(arg: Expr, expectedParams: string[], display: string, label: string): void {
    const t = this.checkExpr(arg);
    const r = resolve(t);
    const wanted = expectedParams.length === 0 ? "fn() -> Unit" : `fn(${expectedParams.join(", ")}) -> Unit`;
    if (r.kind !== "Fn") {
      throw err("E0301", `the ${label} callback of \`${display}\` must be \`${wanted}\`, found \`${typeToString(t)}\``, arg.pos, undefined, "pass a named function or a nested function with that signature");
    }
    let ok = r.params.length === expectedParams.length;
    if (ok) {
      for (let k = 0; k < expectedParams.length; k++) {
        if (resolve(r.params[k]!).kind !== expectedParams[k]) {
          ok = false;
          break;
        }
      }
    }
    const retKind = resolve(r.ret).kind;
    if (ok && retKind === "Var") (resolve(r.ret) as VarType).instance = UNIT;
    if (ok && (retKind === "Unit" || retKind === "Var")) return;
    throw err("E0301", `the ${label} callback of \`${display}\` must be \`${wanted}\`, found \`${typeToString(t)}\``, arg.pos, undefined, `the expected type is \`${wanted}\``);
  }

  private checkMapMethod(e: Extract<Expr, { kind: "method_call" }>, b: Extract<Type, { kind: "Map" }>): Type {
    const mname = e.method.name;
    const K = b.key;
    const V = b.value;
    const optV = (): Type => enumType("Option", [V]);
    const desc: Record<string, { args: Type[]; ret: () => Type }> = {
      insert: { args: [K, V], ret: () => UNIT },
      get: { args: [K], ret: optV },
      get_or: { args: [K, V], ret: () => V },
      get_or_insert: { args: [K, V], ret: () => V },
      update: { args: [K, V, { kind: "Fn", params: [V], ret: V }], ret: () => V },
      remove: { args: [K], ret: optV },
      contains: { args: [K], ret: () => BOOL },
      length: { args: [], ret: () => INT },
      is_empty: { args: [], ret: () => BOOL },
      clear: { args: [], ret: () => UNIT },
      keys: { args: [], ret: () => listType(K) },
      values: { args: [], ret: () => listType(V) },
    };
    const d = desc[mname];
    if (!d) {
      throw err("E0320", `\`${typeToString(b)}\` has no method \`${mname}\``, e.method.pos, mname.length, "methods of Map: insert, get, get_or, get_or_insert, update, remove, contains, length, is_empty, clear, keys, values");
    }
    if (e.args.length !== d.args.length) {
      const n = d.args.length;
      throw err("E0303", `method \`Map.${mname}\` takes ${n} ${n === 1 ? "argument" : "arguments"}, but ${e.args.length} ${e.args.length === 1 ? "was" : "were"} given`, e.pos, mname.length);
    }
    for (let i = 0; i < e.args.length; i++) {
      const arg = e.args[i]!;
      const pt = d.args[i]!;
      const at = this.checkExpr(arg, pt);
      this.unify(pt, at, arg.pos, `argument ${i + 1} of \`Map.${mname}\` has type \`${typeToString(pt)}\``);
    }
    this.validateKeyType(K, e.method.pos, "Map");
    return d.ret();
  }

  private checkSetMethod(e: Extract<Expr, { kind: "method_call" }>, b: Extract<Type, { kind: "Set" }>): Type {
    const mname = e.method.name;
    const T = b.elem;
    const desc: Record<string, { args: Type[]; ret: () => Type }> = {
      add: { args: [T], ret: () => UNIT },
      remove: { args: [T], ret: () => BOOL },
      contains: { args: [T], ret: () => BOOL },
      length: { args: [], ret: () => INT },
      clear: { args: [], ret: () => UNIT },
      to_list: { args: [], ret: () => listType(T) },
    };
    const d = desc[mname];
    if (!d) {
      throw err("E0320", `\`${typeToString(b)}\` has no method \`${mname}\``, e.method.pos, mname.length, "methods of Set: add, remove, contains, length, clear, to_list");
    }
    if (e.args.length !== d.args.length) {
      const n = d.args.length;
      throw err("E0303", `method \`Set.${mname}\` takes ${n} ${n === 1 ? "argument" : "arguments"}, but ${e.args.length} ${e.args.length === 1 ? "was" : "were"} given`, e.pos, mname.length);
    }
    for (let i = 0; i < e.args.length; i++) {
      const arg = e.args[i]!;
      const pt = d.args[i]!;
      const at = this.checkExpr(arg, pt);
      this.unify(pt, at, arg.pos, `argument ${i + 1} of \`Set.${mname}\` has type \`${typeToString(pt)}\``);
    }
    this.validateKeyType(T, e.method.pos, "Set");
    return d.ret();
  }

  private checkCall(e: Extract<Expr, { kind: "call" }>, expected?: Type): Type {
    if (e.calleeExpr) {
      const ct = resolve(this.checkExpr(e.calleeExpr));
      if (ct.kind !== "Fn") {
        throw err("E0301", `this value of type \`${typeToString(ct)}\` is not a function and cannot be called`, e.calleeExpr.pos, undefined, "call a value whose type is `fn(...) -> T`");
      }
      const fn = ct as Extract<Type, { kind: "Fn" }>;
      if (e.args.length !== fn.params.length) {
        throw err("E0303", `this function takes ${fn.params.length} argument${fn.params.length === 1 ? "" : "s"}, but ${e.args.length} ${e.args.length === 1 ? "was" : "were"} given`, e.pos, undefined, `the function type is \`${typeToString(ct)}\``);
      }
      for (let k = 0; k < e.args.length; k++) {
        const at = this.checkExpr(e.args[k]!, fn.params[k]);
        this.unify(fn.params[k]!, at, e.args[k]!.pos, `argument ${k + 1} of this function call has type \`${typeToString(fn.params[k]!)}\``);
      }
      return fn.ret;
    }
    if (BUILTINS.has(e.callee)) return this.checkBuiltin(e, expected);
    const mathOp = mathOpFromCanonical(e.callee);
    if (mathOp !== null) {
      const display = `math::${mathOp}`;
      if (Object.prototype.hasOwnProperty.call(MATH_CONSTANTS, mathOp)) {
        if (e.args.length !== 0) {
          throw err("E0303", `\`${display}\` is a constant and takes no arguments`, e.pos, display.length, `write \`${display}\` without parentheses`);
        }
        this.mathCalls.set(e, mathOp);
        return FLOAT;
      }
      const spec = MATH_FUNCTIONS[mathOp]!;
      const n = spec.params.length;
      if (e.args.length !== n) {
        throw err(
          "E0303",
          `\`${display}\` takes ${n} ${n === 1 ? "argument" : "arguments"}, but ${e.args.length} ${e.args.length === 1 ? "was" : "were"} given`,
          e.pos,
          display.length,
          `the signature is \`${display}(${spec.params.map((p, i) => `arg${i + 1}: ${p === "Numeric" ? "Int or Float" : p}`).join(", ")}) -> ${spec.ret === "Numeric" ? "Int or Float" : spec.ret}\``,
        );
      }
      if (mathOp === "abs" || mathOp === "sign") {
        const a = e.args[0]!;
        const at = this.checkExpr(a);
        const r = resolve(at);
        let resultType: Type;
        if (r.kind === "Float") resultType = FLOAT;
        else if (r.kind === "Int" || r.kind === "IntLit") resultType = INT;
        else throw err("E0301", `\`${display}\` needs an \`Int\` or a \`Float\`, found \`${typeToString(at)}\``, a.pos, 1);
        this.mathCalls.set(e, mathOp);
        return resultType;
      }
      if (mathOp === "min" || mathOp === "max" || mathOp === "clamp") {
        const first = e.args[0]!;
        const at = this.checkExpr(first);
        const ar = resolve(at);
        const want = ar.kind === "Float" ? FLOAT : ar.kind === "Int" || ar.kind === "IntLit" ? undefined : null;
        if (want === null) {
          throw err("E0301", `\`${display}\` needs \`Int\` or \`Float\` values of the same type, found \`${typeToString(at)}\``, first.pos, 1);
        }
        let resultType: Type = ar.kind === "Float" ? FLOAT : INT;
        for (let k = 1; k < e.args.length; k++) {
          const arg = e.args[k]!;
          const kt = this.checkExpr(arg, want ?? undefined);
          const t = this.unify(at, kt, arg.pos, `\`${display}\` needs all arguments to have the same numeric type`);
          const rr = resolve(t);
          if (rr.kind === "Float") resultType = FLOAT;
        }
        this.mathCalls.set(e, mathOp);
        return resultType;
      }
      for (let k = 0; k < e.args.length; k++) {
        const arg = e.args[k]!;
        this.unify(FLOAT, this.checkExpr(arg, FLOAT), arg.pos, `argument ${k + 1} of \`${display}\` has type \`Float\``);
      }
      this.mathCalls.set(e, mathOp);
      return FLOAT;
    }
    const webOp = webOpFromCanonical(e.callee);
    if (webOp === "on") {
      const display = "web::on";
      if (e.args.length !== 3) {
        throw err("E0303", `\`${display}\` takes 3 arguments, but ${e.args.length} ${e.args.length === 1 ? "was" : "were"} given`, e.pos, display.length, "the signature is `web::on(node, event, handler)`");
      }
      const nodeArg = e.args[0]!;
      const eventArg = e.args[1]!;
      const handlerArg = e.args[2]!;
      this.unify(NODE, this.checkExpr(nodeArg, NODE), nodeArg.pos, "argument 1 of `web::on` has type `Node`");
      this.unify(STRING, this.checkExpr(eventArg, STRING), eventArg.pos, "argument 2 of `web::on` has type `String`");
      const ht = this.checkExpr(handlerArg);
      const hr = resolve(ht);
      if (hr.kind === "String") {
        this.webCalls.set(e, "on");
        return UNIT;
      }
      if (hr.kind === "Fn") {
        const paramsOk = hr.params.length === 0 || (hr.params.length === 1 && resolve(hr.params[0]!).kind === "Node");
        const retKind = resolve(hr.ret).kind;
        if (paramsOk && retKind === "Var") {
          (resolve(hr.ret) as VarType).instance = UNIT;
        }
        if (paramsOk && (retKind === "Unit" || retKind === "Var")) {
          this.webCalls.set(e, "on_closure");
          return UNIT;
        }
        throw err("E0301", `a \`web::on\` handler function value must be \`fn() -> Unit\` or \`fn(Node) -> Unit\`, found \`${typeToString(ht)}\``, handlerArg.pos, undefined, "pass a closure with no result and no argument, or one Node argument");
      }
      this.unify(STRING, ht, handlerArg.pos, "argument 3 of `web::on` is a handler name or a function value of type `fn() -> Unit` or `fn(Node) -> Unit`");
      this.webCalls.set(e, "on");
      return UNIT;
    }
    if (webOp === "fetch") {
      const display = "web::fetch";
      if (e.args.length < 3 || e.args.length > 4) {
        throw err("E0303", `\`${display}\` takes 3 or 4 arguments, but ${e.args.length} ${e.args.length === 1 ? "was" : "were"} given`, e.pos, display.length, "the signature is `web::fetch(url, on_done, on_error [, timeout_ms])`");
      }
      const urlArg = e.args[0]!;
      this.unify(STRING, this.checkExpr(urlArg, STRING), urlArg.pos, "argument 1 of `web::fetch` has type `String`");
      this.checkWebCallback(e.args[1]!, ["String"], display, "on_done");
      this.checkWebCallback(e.args[2]!, ["String"], display, "on_error");
      if (e.args.length === 4) {
        const msArg = e.args[3]!;
        this.unify(INT, this.checkExpr(msArg, INT), msArg.pos, "argument 4 of `web::fetch` has type `Int`");
      }
      this.webCalls.set(e, "fetch");
      return UNIT;
    }
    if (webOp === "set_timeout" || webOp === "set_interval") {
      const display = `web::${webOp}`;
      if (e.args.length !== 2) {
        throw err("E0303", `\`${display}\` takes 2 arguments, but ${e.args.length} ${e.args.length === 1 ? "was" : "were"} given`, e.pos, display.length, `the signature is \`${display}(delay_ms, callback) -> Int\``);
      }
      const delayArg = e.args[0]!;
      this.unify(INT, this.checkExpr(delayArg, INT), delayArg.pos, `argument 1 of \`${display}\` has type \`Int\``);
      this.checkWebCallback(e.args[1]!, [], display, "timer");
      this.webCalls.set(e, webOp);
      return INT;
    }
    if (webOp === "animation_start") {
      const display = "web::animation_start";
      if (e.args.length !== 2) {
        throw err("E0303", `\`${display}\` takes 2 arguments, but ${e.args.length} ${e.args.length === 1 ? "was" : "were"} given`, e.pos, display.length, "the signature is `web::animation_start(canvas, on_frame) -> Unit`");
      }
      const canvasArg = e.args[0]!;
      this.unify(NODE, this.checkExpr(canvasArg, NODE), canvasArg.pos, "argument 1 of `web::animation_start` has type `Node`");
      this.checkWebCallback(e.args[1]!, ["Int"], display, "frame");
      this.webCalls.set(e, "animation_start");
      return UNIT;
    }
    if (webOp === "paste_text") {
      const display = "web::paste_text";
      if (e.args.length !== 1) {
        throw err("E0303", `\`${display}\` takes 1 argument, but ${e.args.length} ${e.args.length === 1 ? "was" : "were"} given`, e.pos, display.length, "the signature is `web::paste_text(callback)` where callback is `fn(String) -> Unit`");
      }
      this.checkWebCallback(e.args[0]!, ["String"], display, "paste");
      this.webCalls.set(e, "paste_text");
      return UNIT;
    }
    if (webOp === "clear_timeout" || webOp === "clear_interval") {
      const display = `web::${webOp}`;
      if (e.args.length !== 1) {
        throw err("E0303", `\`${display}\` takes 1 argument, but ${e.args.length} ${e.args.length === 1 ? "was" : "were"} given`, e.pos, display.length, `the signature is \`${display}(id) -> Unit\``);
      }
      const idArg = e.args[0]!;
      this.unify(INT, this.checkExpr(idArg, INT), idArg.pos, `argument 1 of \`${display}\` has type \`Int\``);
      this.webCalls.set(e, webOp);
      return UNIT;
    }
    if (webOp === "ws_open") {
      const display = "web::ws_open";
      if (e.args.length !== 6) {
        throw err("E0303", `\`${display}\` takes 6 arguments, but ${e.args.length} ${e.args.length === 1 ? "was" : "were"} given`, e.pos, display.length, "the signature is `web::ws_open(url, protocol, on_open, on_message, on_error, on_close) -> Int`");
      }
      this.unify(STRING, this.checkExpr(e.args[0]!, STRING), e.args[0]!.pos, `argument 1 of \`${display}\` has type \`String\``);
      this.unify(STRING, this.checkExpr(e.args[1]!, STRING), e.args[1]!.pos, `argument 2 of \`${display}\` has type \`String\``);
      this.checkWebCallback(e.args[2]!, [], display, "on_open");
      this.checkWebCallback(e.args[3]!, ["String"], display, "on_message");
      this.checkWebCallback(e.args[4]!, ["String"], display, "on_error");
      this.checkWebCallback(e.args[5]!, ["Int"], display, "on_close");
      this.webCalls.set(e, webOp);
      return INT;
    }
    if (webOp === "ws_send_binary") {
      const display = "web::ws_send_binary";
      if (e.args.length !== 2) {
        throw err("E0303", `\`${display}\` takes 2 arguments, but ${e.args.length} ${e.args.length === 1 ? "was" : "were"} given`, e.pos, display.length, "the signature is `web::ws_send_binary(id, bytes) -> Bool`");
      }
      this.unify(INT, this.checkExpr(e.args[0]!, INT), e.args[0]!.pos, `argument 1 of \`${display}\` has type \`Int\``);
      this.unify(listType(INT), this.checkExpr(e.args[1]!), e.args[1]!.pos, `argument 2 of \`${display}\` has type \`List<Int>\``);
      this.webCalls.set(e, webOp);
      return BOOL;
    }
    if (webOp !== null) {
      const spec = WEB_FUNCTIONS[webOp]!;
      const display = `web::${webOp}`;
      if (e.args.length !== spec.params.length) {
        const n = spec.params.length;
        throw err(
          "E0303",
          `\`${display}\` takes ${n} ${n === 1 ? "argument" : "arguments"}, but ${e.args.length} ${e.args.length === 1 ? "was" : "were"} given`,
          e.pos,
          display.length,
          `the signature is \`${display}(${spec.params.join(", ")}) -> ${spec.ret}\``,
        );
      }
      const webType = (name: string): Type => name === "Node" ? NODE : name === "String" ? STRING : name === "Int" ? INT : name === "Float" ? FLOAT : name === "Bool" ? BOOL : name === "List<Int>" ? listType(INT) : name === "List<Float>" ? listType(FLOAT) : name === "Result<Int, String>" ? enumType("Result", [INT, STRING]) : UNIT;
      for (let k = 0; k < e.args.length; k++) {
        const arg = e.args[k]!;
        const ptText = spec.params[k]!;
        const pt = webType(ptText);
        const at = this.checkExpr(arg, pt);
        this.unify(pt, at, arg.pos, `argument ${k + 1} of \`${display}\` has type \`${ptText}\``);
      }
      this.webCalls.set(e, webOp);
      return webType(spec.ret);
    }
    const ioOp = ioOpFromCanonical(e.callee);
    if (ioOp !== null) {
      const spec = IO_FUNCTIONS[ioOp]!;
      const display = `io::${ioOp}`;
      if (e.args.length !== spec.params.length) {
        const n = spec.params.length;
        throw err(
          "E0303",
          `\`${display}\` takes ${n} ${n === 1 ? "argument" : "arguments"}, but ${e.args.length} ${e.args.length === 1 ? "was" : "were"} given`,
          e.pos,
          display.length,
          `the signature is \`${display}(${spec.params.join(", ")}) -> ${spec.ret}\``,
        );
      }
      const ioType = (name: string): Type => {
        if (name === "String") return STRING;
        if (name === "Int") return INT;
        if (name === "Bool") return BOOL;
        if (name === "Unit") return UNIT;
        if (name === "Result<String, String>") return enumType("Result", [STRING, STRING]);
        if (name === "Result<Bool, String>") return enumType("Result", [BOOL, STRING]);
        if (name === "Result<Int, String>") return enumType("Result", [INT, STRING]);
        return listType(STRING);
      };
      for (let k = 0; k < e.args.length; k++) {
        const arg = e.args[k]!;
        const ptText = spec.params[k]!;
        const pt = ioType(ptText);
        const at = this.checkExpr(arg, pt);
        this.unify(pt, at, arg.pos, `argument ${k + 1} of \`${display}\` has type \`${ptText}\``);
      }
      this.ioCalls.set(e, ioOp);
      return ioType(spec.ret);
    }
    const netOp = netOpFromCanonical(e.callee);
    if (netOp !== null) {
      const spec = NET_FUNCTIONS[netOp]!;
      const display = `net::${netOp}`;
      if (e.args.length !== spec.params.length) {
        const n = spec.params.length;
        throw err(
          "E0303",
          `\`${display}\` takes ${n} ${n === 1 ? "argument" : "arguments"}, but ${e.args.length} ${e.args.length === 1 ? "was" : "were"} given`,
          e.pos,
          display.length,
          `the signature is \`${display}(${spec.params.join(", ")}) -> ${spec.ret}\``,
        );
      }
      const netType = (name: string): Type => {
        if (name === "String") return STRING;
        if (name === "Int") return INT;
        if (name === "Bool") return BOOL;
        if (name === "List<Int>") return listType(INT);
        if (name === "Result<Int, String>") return enumType("Result", [INT, STRING]);
        if (name === "Result<String, String>") return enumType("Result", [STRING, STRING]);
        if (name === "Result<Bool, String>") return enumType("Result", [BOOL, STRING]);
        if (name === "Result<List<Int>, String>") return enumType("Result", [listType(INT), STRING]);
        return UNIT;
      };
      for (let k = 0; k < e.args.length; k++) {
        const arg = e.args[k]!;
        const ptText = spec.params[k]!;
        const pt = netType(ptText);
        const at = this.checkExpr(arg, pt);
        this.unify(pt, at, arg.pos, `argument ${k + 1} of \`${display}\` has type \`${ptText}\``);
      }
      return netType(spec.ret);
    }
    const cryptoOp = cryptoOpFromCanonical(e.callee);
    if (cryptoOp !== null) {
      const spec = CRYPTO_FUNCTIONS[cryptoOp]!;
      const display = `crypto::${cryptoOp}`;
      if (e.args.length !== spec.params.length) {
        const n = spec.params.length;
        throw err(
          "E0303",
          `\`${display}\` takes ${n} ${n === 1 ? "argument" : "arguments"}, but ${e.args.length} ${e.args.length === 1 ? "was" : "were"} given`,
          e.pos,
          display.length,
          `the signature is \`${display}(${spec.params.join(", ")}) -> ${spec.ret}\``,
        );
      }
      const cryptoType = (name: string): Type => {
        if (name === "Int") return INT;
        if (name === "List<Int>") return listType(INT);
        if (name === "Result<List<Int>, String>") return enumType("Result", [listType(INT), STRING]);
        return UNIT;
      };
      for (let k = 0; k < e.args.length; k++) {
        const arg = e.args[k]!;
        const ptText = spec.params[k]!;
        const pt = cryptoType(ptText);
        const at = this.checkExpr(arg, pt);
        this.unify(pt, at, arg.pos, `argument ${k + 1} of \`${display}\` has type \`${ptText}\``);
      }
      return cryptoType(spec.ret);
    }
    const sig = this.lookupFn(e.callee) ?? this.signatures.get(e.callee);
    if (!sig) {
      const b = this.lookup(e.callee) ?? this.lookupCapture(e.callee);
      if (b) {
        const ft = resolve(b.type);
        if (ft.kind !== "Fn") {
          throw err("E0304", `\`${e.callee}\` is not a function`, e.calleePos, e.callee.length, `\`${e.callee}\` is a variable of type \`${typeToString(b.type)}\``);
        }
        if (e.args.length !== ft.params.length) {
          const n = ft.params.length;
          throw err("E0303", `function value \`${e.callee}\` takes ${n} ${n === 1 ? "argument" : "arguments"}, but ${e.args.length} ${e.args.length === 1 ? "was" : "were"} given`, e.pos, e.callee.length, `the type is \`${typeToString(ft)}\``);
        }
        this.valueCalls.set(e, b.type);
        if (this.ctx) this.exprOwners.set(e, this.ctx.sig);
        for (let k = 0; k < e.args.length; k++) {
          const arg = e.args[k]!;
          const pt = ft.params[k]!;
          const at = this.checkExpr(arg, pt);
          this.unify(pt, at, arg.pos, `argument ${k + 1} of \`${e.callee}\` has type \`${typeToString(pt)}\``);
        }
        return ft.ret;
      }
      throw err("E0302", `cannot find function \`${e.callee}\``, e.calleePos, e.callee.length, `declare it with \`fn ${e.callee}(...) { ... }\``);
    }
    this.callTargets.set(e, sig);
    if (this.ctx) this.exprOwners.set(e, this.ctx.sig);
    let explicitTypeArgs: Type[] | undefined;
    if (e.typeArgs) {
      if (sig.typeParams.length === 0) {
        throw err("E0323", `function \`${sig.name}\` does not take type arguments`, e.pos, e.callee.length);
      }
      if (e.typeArgs.length !== sig.typeParams.length) {
        throw err(
          "E0323",
          `generic function \`${sig.name}\` needs ${sig.typeParams.length} type argument${sig.typeParams.length === 1 ? "" : "s"}, but ${e.typeArgs.length} ${e.typeArgs.length === 1 ? "was" : "were"} given`,
          e.pos,
          e.callee.length,
          `write \`${sig.name}::<${sig.typeParams.map(() => "Int").join(", ")}>\``,
        );
      }
      const outerParams = this.ctx?.sig.typeParams ?? [];
      explicitTypeArgs = e.typeArgs.map((te) => this.resolveTypeExpr(te, outerParams));
      this.callTypeArgs.set(e, explicitTypeArgs);
    }
    if (e.args.length !== sig.params.length) {
      const n = sig.params.length;
      const sigText = `${sig.name}${sig.typeParams.length ? `<${sig.typeParams.join(", ")}>` : ""}(${sig.params.map(typeToString).join(", ")})`;
      throw err("E0303", `function \`${sig.name}\` takes ${n} ${n === 1 ? "argument" : "arguments"}, but ${e.args.length} ${e.args.length === 1 ? "was" : "were"} given`, e.pos, e.callee.length, `the signature is \`${sigText}\``);
    }
    if (sig.typeParams.length > 0) {
      const map = new Map<string, Type>();
      if (explicitTypeArgs) {
        sig.typeParams.forEach((tp, i) => map.set(tp, explicitTypeArgs![i]!));
      } else {
        for (const tp of sig.typeParams) map.set(tp, freshVar());
      }
      for (let k = 0; k < e.args.length; k++) {
        const arg = e.args[k]!;
        const pt = substitute(sig.params[k]!, map);
        const at = this.checkExpr(arg, pt);
        this.unify(pt, at, arg.pos, `argument ${k + 1} of \`${sig.name}\` has type \`${typeToString(pt)}\``);
      }
      if (expected && !explicitTypeArgs) {
        const exp = resolve(expected);
        if (exp.kind !== "Var" && exp.kind !== "Error" && sig.typeParams.some((tp) => resolve(map.get(tp)!).kind === "Var")) {
          this.unify(substitute(sig.returnType, map), expected, e.pos, `the expected type is \`${typeToString(exp)}\``, e.callee.length);
        }
      }
      for (const tp of sig.typeParams) {
        const v = map.get(tp)!;
        if (resolve(v).kind === "Var") {
          throw err("E0323", `cannot infer type parameter \`${tp}\` of \`${sig.name}\``, e.calleePos, e.callee.length, `use \`${tp}\` in a parameter type so it can be inferred from the arguments, or write \`${sig.name}::<...>\` with explicit type arguments`);
        }
      }
      if (!explicitTypeArgs) this.callTypeArgs.set(e, sig.typeParams.map((tp) => map.get(tp)!));
      const result = freshVar();
      this.constraints.push({ kind: "callReturn", result, sig, map, pos: e.pos });
      return result;
    }
    for (let k = 0; k < e.args.length; k++) {
      const arg = e.args[k]!;
      const pt = sig.params[k]!;
      const at = this.checkExpr(arg, pt);
      this.unify(pt, at, arg.pos, `argument ${k + 1} of \`${sig.name}\` has type \`${typeToString(pt)}\``);
    }
    this.inferTensorCall(e, sig.returnType);
    return sig.returnType;
  }

  private checkBuiltin(e: Extract<Expr, { kind: "call" }>, expected?: Type): Type {
    const name = e.callee;
    if (name === "panic") {
      this.expectArgs(e, 1);
      const arg = e.args[0]!;
      const at = this.checkExpr(arg, STRING);
      this.unify(STRING, at, arg.pos, "the message of `panic` needs a `String`");
      return expected ?? freshVar();
    }
    if (name === "parse_int_or" || name === "parse_float_or") {
      this.expectArgs(e, 2);
      const s = e.args[0]!;
      const d = e.args[1]!;
      this.unify(STRING, this.checkExpr(s, STRING), s.pos, `\`${name}\` needs a \`String\` as its first argument`);
      const want = name === "parse_int_or" ? INT : FLOAT;
      this.unify(want, this.checkExpr(d, want), d.pos, `the fallback of \`${name}\` has type \`${name === "parse_int_or" ? "Int" : "Float"}\``);
      return want;
    }
    if (name === "print") {
      this.expectArgs(e, 1);
      const arg = e.args[0]!;
      const at = this.checkExpr(arg);
      this.constraints.push({ kind: "print", arg: at, pos: arg.pos });
      return UNIT;
    }
    if (name === "len" || name === "str" || name === "to_string" || name === "int" || name === "float") {
      this.expectArgs(e, 1);
      const arg = e.args[0]!;
      const at = this.checkExpr(arg);
      const kind = name === "to_string" ? "str" : name;
      this.constraints.push({ kind, arg: at, pos: arg.pos });
      return name === "len" || name === "int" ? INT : name === "float" ? FLOAT : STRING;
    }
    if (name === "assert") {
      if (e.args.length < 1 || e.args.length > 2) {
        throw err("E0303", `\`assert\` takes 1 or 2 arguments, but ${e.args.length} ${e.args.length === 1 ? "was" : "were"} given`, e.calleePos, name.length, "write `assert(condition)` or `assert(condition, \"message\")`");
      }
      const arg = e.args[0]!;
      const at = this.checkExpr(arg, BOOL);
      this.unify(BOOL, at, arg.pos, `\`assert\` needs a \`Bool\`, found \`${typeToString(at)}\``);
      if (e.args.length === 2) {
        const msg = e.args[1]!;
        const mt = this.checkExpr(msg, STRING);
        this.unify(STRING, mt, msg.pos, `the \`assert\` message needs a \`String\`, found \`${typeToString(mt)}\``);
      }
      return UNIT;
    }
    if (name === "map" || name === "filter") {
      this.expectArgs(e, 2);
      const listArg = e.args[0]!;
      const fnArg = e.args[1]!;
      const lt = this.checkExpr(listArg);
      const l = resolve(lt);
      if (l.kind !== "List") {
        throw err("E0324", `\`${name}\` needs a \`List\` as its first argument, found \`${typeToString(lt)}\``, listArg.pos, 1, `call it as \`${name}(list, function)\``);
      }
      const out = name === "map" ? freshVar() : BOOL;
      const ft: Type = { kind: "Fn", params: [l.elem], ret: out };
      const at = this.checkExpr(fnArg, ft);
      this.unify(ft, at, fnArg.pos, name === "map" ? `\`map\` needs a function from \`${typeToString(l.elem)}\` to a result type` : `\`filter\` needs a function \`fn(${typeToString(l.elem)}) -> Bool\``);
      return name === "map" ? listType(out) : listType(l.elem);
    }
    if (name === "fold") {
      this.expectArgs(e, 3);
      const listArg = e.args[0]!;
      const initArg = e.args[1]!;
      const fnArg = e.args[2]!;
      const lt = this.checkExpr(listArg);
      const l = resolve(lt);
      if (l.kind !== "List") {
        throw err("E0324", `\`fold\` needs a \`List\` as its first argument, found \`${typeToString(lt)}\``, listArg.pos, 1, "call it as `fold(list, initial, function)`");
      }
      const initT = this.checkExpr(initArg);
      const ft: Type = { kind: "Fn", params: [initT, l.elem], ret: initT };
      const at = this.checkExpr(fnArg, ft);
      this.unify(ft, at, fnArg.pos, `\`fold\` needs a function \`fn(${typeToString(initT)}, ${typeToString(l.elem)}) -> ${typeToString(initT)}\``);
      return initT;
    }
    if (name === "split" || name === "replace") {
      this.expectArgs(e, name === "split" ? 2 : 3);
      for (const a of e.args) this.unify(STRING, this.checkExpr(a, STRING), a.pos, `\`${name}\` needs \`String\` arguments`);
      return name === "split" ? listType(STRING) : STRING;
    }
    if (name === "join") {
      this.expectArgs(e, 2);
      const listArg = e.args[0]!;
      const sepArg = e.args[1]!;
      this.unify(listType(STRING), this.checkExpr(listArg, listType(STRING)), listArg.pos, "`join` needs a `List<String>` as its first argument");
      this.unify(STRING, this.checkExpr(sepArg, STRING), sepArg.pos, "the separator of `join` has type `String`");
      return STRING;
    }
    if (name === "trim" || name === "upper" || name === "lower") {
      this.expectArgs(e, 1);
      const a = e.args[0]!;
      this.unify(STRING, this.checkExpr(a, STRING), a.pos, `\`${name}\` needs a \`String\``);
      return STRING;
    }
    if (name === "starts_with" || name === "ends_with") {
      this.expectArgs(e, 2);
      for (const a of e.args) this.unify(STRING, this.checkExpr(a, STRING), a.pos, `\`${name}\` needs \`String\` arguments`);
      return BOOL;
    }
    if (name === "parse_int" || name === "parse_float") {
      this.expectArgs(e, 1);
      const a = e.args[0]!;
      this.unify(STRING, this.checkExpr(a, STRING), a.pos, `\`${name}\` needs a \`String\``);
      return enumType("Result", [name === "parse_int" ? INT : FLOAT, STRING]);
    }
    if (name === "from_int" || name === "from_float") {
      this.expectArgs(e, 1);
      const a = e.args[0]!;
      const want = name === "from_int" ? INT : FLOAT;
      this.unify(want, this.checkExpr(a, want), a.pos, `\`${name}\` needs an \`${name === "from_int" ? "Int" : "Float"}\``);
      return STRING;
    }
    if (name === "from_codepoint") {
      this.expectArgs(e, 1);
      const a = e.args[0]!;
      this.unify(INT, this.checkExpr(a, INT), a.pos, "`from_codepoint` needs an `Int` code point");
      return STRING;
    }
    if (name === "char_at") {
      this.expectArgs(e, 2);
      const s = e.args[0]!;
      const i = e.args[1]!;
      this.unify(STRING, this.checkExpr(s, STRING), s.pos, "`char_at` needs a `String` as its first argument");
      this.unify(INT, this.checkExpr(i, INT), i.pos, "the index of `char_at` has type `Int`");
      return STRING;
    }
    if (name === "byte_at") {
      this.expectArgs(e, 2);
      const s = e.args[0]!;
      const i = e.args[1]!;
      this.unify(STRING, this.checkExpr(s, STRING), s.pos, "`byte_at` needs a `String` as its first argument");
      this.unify(INT, this.checkExpr(i, INT), i.pos, "the index of `byte_at` has type `Int`");
      return INT;
    }
    if (name === "contains" || name === "index_of") {
      this.expectArgs(e, 2);
      const a = e.args[0]!;
      const b = e.args[1]!;
      const at = this.checkExpr(a);
      const ar = resolve(at);
      if (ar.kind === "String") {
        this.unify(STRING, this.checkExpr(b, STRING), b.pos, `the second argument of string \`${name}\` has type \`String\``);
        return name === "contains" ? BOOL : INT;
      }
      if (ar.kind === "List") {
        const vt = this.checkExpr(b, ar.elem);
        this.unify(ar.elem, vt, b.pos, `the list contains \`${typeToString(ar.elem)}\``);
        const elem = resolve(ar.elem);
        if (elem.kind !== "Var" && elem.kind !== "IntLit" && !LIST_SEARCH_TYPES.has(elem.kind)) {
          throw err("E0324", `list \`${name}\` supports Int, Float, Bool and String elements, found \`${typeToString(elem)}\``, a.pos, 1, "use `find` with a predicate for other element types");
        }
        return name === "contains" ? BOOL : INT;
      }
      throw err("E0324", `\`${name}\` needs a \`String\` or a \`List\` as its first argument, found \`${typeToString(at)}\``, a.pos, 1, `call it as \`${name}(text, part)\` or \`${name}(list, value)\``);
    }
    if (name === "slice") {
      this.expectArgs(e, 3);
      const a = e.args[0]!;
      const start = e.args[1]!;
      const end = e.args[2]!;
      const at = this.checkExpr(a);
      const ar = resolve(at);
      if (ar.kind === "String") {
        this.unify(INT, this.checkExpr(start, INT), start.pos, "the start of `slice` has type `Int`");
        this.unify(INT, this.checkExpr(end, INT), end.pos, "the end of `slice` has type `Int`");
        return STRING;
      }
      if (ar.kind === "List") {
        this.unify(INT, this.checkExpr(start, INT), start.pos, "the start of `slice` has type `Int`");
        this.unify(INT, this.checkExpr(end, INT), end.pos, "the end of `slice` has type `Int`");
        return at;
      }
      throw err("E0324", `\`slice\` needs a \`String\` or a \`List\` as its first argument, found \`${typeToString(at)}\``, a.pos, 1, "call it as `slice(text, start, end)` or `slice(list, start, end)`");
    }
    if (name === "pop" || name === "reverse" || name === "sort") {
      this.expectArgs(e, 1);
      const a = e.args[0]!;
      const lt = this.checkExpr(a);
      const l = resolve(lt);
      if (l.kind !== "List") {
        throw err("E0324", `\`${name}\` needs a \`List\` as its first argument, found \`${typeToString(lt)}\``, a.pos, 1, `call it as \`${name}(list)\``);
      }
      if (name === "pop") return l.elem;
      if (name === "sort") {
        const elem = resolve(l.elem);
        if (elem.kind !== "Var" && elem.kind !== "IntLit" && !LIST_SEARCH_TYPES.has(elem.kind)) {
          throw err("E0324", `\`sort\` supports Int, Float and String elements, found \`${typeToString(elem)}\``, a.pos, 1, "use `sort_by` with a comparator for other element types");
        }
      }
      return lt;
    }
    if (name === "insert") {
      this.expectArgs(e, 3);
      const listArg = e.args[0]!;
      const indexArg = e.args[1]!;
      const valueArg = e.args[2]!;
      const lt = this.checkExpr(listArg);
      const l = resolve(lt);
      if (l.kind !== "List") {
        throw err("E0324", `\`insert\` needs a \`List\` as its first argument, found \`${typeToString(lt)}\``, listArg.pos, 1, "call it as `insert(list, index, value)`");
      }
      this.unify(INT, this.checkExpr(indexArg, INT), indexArg.pos, "the index of `insert` has type `Int`");
      const vt = this.checkExpr(valueArg, l.elem);
      this.unify(l.elem, vt, valueArg.pos, `the list contains \`${typeToString(l.elem)}\``);
      return UNIT;
    }
    if (name === "remove_at") {
      this.expectArgs(e, 2);
      const listArg = e.args[0]!;
      const indexArg = e.args[1]!;
      const lt = this.checkExpr(listArg);
      const l = resolve(lt);
      if (l.kind !== "List") {
        throw err("E0324", `\`remove_at\` needs a \`List\` as its first argument, found \`${typeToString(lt)}\``, listArg.pos, 1, "call it as `remove_at(list, index)`");
      }
      this.unify(INT, this.checkExpr(indexArg, INT), indexArg.pos, "the index of `remove_at` has type `Int`");
      return l.elem;
    }
    if (name === "find") {
      this.expectArgs(e, 2);
      const listArg = e.args[0]!;
      const fnArg = e.args[1]!;
      const lt = this.checkExpr(listArg);
      const l = resolve(lt);
      if (l.kind !== "List") {
        throw err("E0324", `\`find\` needs a \`List\` as its first argument, found \`${typeToString(lt)}\``, listArg.pos, 1, "call it as `find(list, predicate)`");
      }
      const ft: Type = { kind: "Fn", params: [l.elem], ret: BOOL };
      const at = this.checkExpr(fnArg, ft);
      this.unify(ft, at, fnArg.pos, `\`find\` needs a function \`fn(${typeToString(l.elem)}) -> Bool\``);
      return INT;
    }
    if (name === "sort_by") {
      this.expectArgs(e, 2);
      const listArg = e.args[0]!;
      const fnArg = e.args[1]!;
      const lt = this.checkExpr(listArg);
      const l = resolve(lt);
      if (l.kind !== "List") {
        throw err("E0324", `\`sort_by\` needs a \`List\` as its first argument, found \`${typeToString(lt)}\``, listArg.pos, 1, "call it as `sort_by(list, less)`");
      }
      const ft: Type = { kind: "Fn", params: [l.elem, l.elem], ret: BOOL };
      const at = this.checkExpr(fnArg, ft);
      this.unify(ft, at, fnArg.pos, `\`sort_by\` needs a comparator \`fn(${typeToString(l.elem)}, ${typeToString(l.elem)}) -> Bool\``);
      return lt;
    }
    if (name === "abs") {
      this.expectArgs(e, 1);
      const a = e.args[0]!;
      const at = this.checkExpr(a);
      const r = resolve(at);
      if (r.kind === "Int" || r.kind === "IntLit") return INT;
      if (r.kind === "Float") return FLOAT;
      throw err("E0301", `\`abs\` needs an \`Int\` or a \`Float\`, found \`${typeToString(at)}\``, a.pos, 1, "move the value out or convert it with `int`/`float` first");
    }
    if (name === "floor" || name === "ceil" || name === "round") {
      this.expectArgs(e, 1);
      const a = e.args[0]!;
      this.unify(FLOAT, this.checkExpr(a, FLOAT), a.pos, `\`${name}\` needs a \`Float\``);
      return FLOAT;
    }
    if (name === "min" || name === "max") {
      this.expectArgs(e, 2);
      const a = e.args[0]!;
      const b = e.args[1]!;
      const at = this.checkExpr(a);
      const ar = resolve(at);
      const want = ar.kind === "Float" ? FLOAT : ar.kind === "Int" || ar.kind === "IntLit" ? undefined : null;
      if (want === null) {
        throw err("E0301", `\`${name}\` needs two \`Int\` or two \`Float\` values, found \`${typeToString(at)}\``, a.pos, 1, "pass two numbers of the same type");
      }
      const bt = this.checkExpr(b, want ?? undefined);
      const t = this.unify(at, bt, b.pos, `\`${name}\` needs both arguments to have the same numeric type`);
      const r = resolve(t);
      if (r.kind === "Float") return FLOAT;
      if (r.kind === "Int" || r.kind === "IntLit") return INT;
      throw err("E0301", `\`${name}\` needs two \`Int\` or two \`Float\` values, found \`${typeToString(t)}\``, b.pos, 1);
    }
    if (name === "pow" || name === "sqrt") {
      this.expectArgs(e, name === "pow" ? 2 : 1);
      for (const a of e.args) this.unify(FLOAT, this.checkExpr(a, FLOAT), a.pos, `\`${name}\` needs \`Float\` arguments`);
      return FLOAT;
    }
    if (name === "random") {
      this.expectArgs(e, 1);
      const a = e.args[0]!;
      this.unify(INT, this.checkExpr(a, INT), a.pos, "`random` needs an `Int` seed");
      return FLOAT;
    }
    if (name === "hash") {
      this.expectArgs(e, 1);
      const arg = e.args[0]!;
      const at = this.checkExpr(arg);
      const r = resolve(at);
      if (r.kind === "Var" || r.kind === "Error") return INT;
      if (r.kind === "Int" || r.kind === "IntLit" || r.kind === "Float" || r.kind === "Bool" || r.kind === "String" || r.kind === "List" || r.kind === "Map" || r.kind === "Set" || r.kind === "Tuple") return INT;
      if (r.kind === "Struct") {
        if (this.methods.get(r.name)?.has("hash")) return INT;
        throw err("E0324", `\`hash\` needs a hashable value; struct \`${r.name}\` has no \`hash\` method`, arg.pos, 1, `declare \`fn (k: ${r.name}) hash() -> Int\` and \`fn (k: ${r.name}) eq(other: ${r.name}) -> Bool\``);
      }
      if (r.kind === "Param") {
        throw err("E0324", `\`hash\` cannot hash the type parameter \`${r.name}\``, arg.pos, 1, "a generic function body cannot hash a type parameter");
      }
      throw err("E0324", `\`hash\` needs a hashable value, found \`${typeToString(r)}\``, arg.pos, 1, "hashable values are numbers, Bool, String, List, Map, Set, tuples and structs with a `hash` method");
    }
    if (name === "__time__now_ms" || name === "__time__now_secs") {
      this.expectArgs(e, 0);
      return INT;
    }
    if (name === "__time__sleep_ms") {
      this.expectArgs(e, 1);
      const a = e.args[0]!;
      this.unify(INT, this.checkExpr(a, INT), a.pos, "`time::sleep_ms` needs an `Int` number of milliseconds");
      return UNIT;
    }
    // push(list, value)
    if (name !== "push") throw new Error(`internal error: unhandled built-in ${name}`);
    this.expectArgs(e, 2);
    const listArg = e.args[0]!;
    const valueArg = e.args[1]!;
    const lt = this.checkExpr(listArg);
    const l = resolve(lt);
    if (l.kind === "List") {
      const vt = this.checkExpr(valueArg, l.elem);
      this.unify(l.elem, vt, valueArg.pos, `the list contains \`${typeToString(l.elem)}\``);
      return UNIT;
    }
    if (l.kind === "Var") {
      const vt = this.checkExpr(valueArg);
      this.constraints.push({ kind: "push", list: lt, value: vt, pos: listArg.pos });
      return UNIT;
    }
    if (l.kind === "Param") {
      throw err("E0324", `\`push\` needs a \`List\` as its first argument, found the type parameter \`${l.name}\``, listArg.pos, 1, "a generic function body can only push to a value typed `List<T>`");
    }
    throw err("E0324", `\`push\` needs a \`List\` as its first argument, found \`${typeToString(l)}\``, listArg.pos, 1, "call it as `push(list, value)`");
  }

  // ---- tensor static shapes ----

  private staticShapeOf(e: Expr): number[] | null {
    return this.tensorShapes.get(e) ?? null;
  }

  private staticShapeList(e: Expr): number[] | null {
    if (e.kind === "list") {
      const out: number[] = [];
      for (const el of e.elems) {
        if (el.kind !== "int") return null;
        out.push(Number(el.value));
      }
      return out;
    }
    if (e.kind === "ident") {
      const b = this.lookup(e.name);
      if (b && b.intList) return b.intList;
    }
    return null;
  }

  private validateStaticShape(shape: number[], op: string, pos: Pos): void {
    for (const d of shape) {
      if (d <= 0) {
        throw err("E0325", `tensor \`${op}\` shape mismatch: ${shapeText(shape)} has a non-positive dimension`, pos, op.length, "tensor shapes must have positive dimensions");
      }
    }
  }

  private inferTensorCall(e: Extract<Expr, { kind: "call" }>, resultType: Type): void {
    const name = e.callee;
    if (!name.startsWith(TENSOR_PREFIX)) return;
    const op = name.slice(TENSOR_PREFIX.length);
    const args = e.args;
    if ((op === "zeros" || op === "ones" || op === "filled") && args.length === 1) {
      const shape = this.staticShapeList(args[0]!);
      if (shape) {
        this.validateStaticShape(shape, op, args[0]!.pos);
        this.tensorShapes.set(e, shape);
      }
      return;
    }
    if (op === "variable" && args.length === 3) {
      const shape = this.staticShapeList(args[1]!);
      if (shape) {
        this.validateStaticShape(shape, op, args[1]!.pos);
        this.checkStaticElementCount(op, args[0]!, shape, args[0]!.pos);
        this.tensorShapes.set(e, shape);
      }
      return;
    }
    if (op === "from_list" && args.length === 2) {
      const shape = this.staticShapeList(args[1]!);
      if (shape) {
        this.validateStaticShape(shape, op, args[1]!.pos);
        this.checkStaticElementCount(op, args[0]!, shape, args[0]!.pos);
        this.tensorShapes.set(e, shape);
      }
      return;
    }
    if ((op === "add" || op === "sub" || op === "mul" || op === "div") && args.length === 2) {
      const a = this.staticShapeOf(args[0]!);
      const b = this.staticShapeOf(args[1]!);
      if (a && b && !sameShape(a, b)) {
        throw err("E0325", `tensor \`${op}\` shape mismatch: ${shapeText(a)} and ${shapeText(b)}`, e.pos, e.callee.length, "both sides must have the same shape; use reshape or transpose to change a shape");
      }
      if (a) this.tensorShapes.set(e, a);
      else if (b) this.tensorShapes.set(e, b);
      return;
    }
    if (op === "scale" && args.length === 2) {
      const a = this.staticShapeOf(args[0]!);
      if (a) this.tensorShapes.set(e, a);
      return;
    }
    if (op === "matmul" && args.length === 2) {
      const a = this.staticShapeOf(args[0]!);
      const b = this.staticShapeOf(args[1]!);
      if (a && b) {
        if (a.length !== 2 || b.length !== 2) {
          throw err("E0325", `tensor \`matmul\` shape mismatch: ${shapeText(a)} and ${shapeText(b)} (both must be rank 2)`, e.pos, e.callee.length, "matmul needs two rank 2 matrices");
        }
        if (a[1] !== b[0]) {
          throw err("E0325", `tensor \`matmul\` shape mismatch: ${shapeText(a)} and ${shapeText(b)} (inner dimensions ${a[1]} and ${b[0]} differ)`, e.pos, e.callee.length, "the columns of the left matrix must equal the rows of the right matrix");
        }
        this.tensorShapes.set(e, [a[0]!, b[1]!]);
      }
      return;
    }
    if (op === "transpose" && args.length === 1) {
      const a = this.staticShapeOf(args[0]!);
      if (a) {
        if (a.length !== 2) {
          throw err("E0325", `tensor \`transpose\` shape mismatch: ${shapeText(a)} is rank ${a.length}, needs rank 2`, e.pos, e.callee.length, "transpose works on rank 2 matrices");
        }
        this.tensorShapes.set(e, [a[1]!, a[0]!]);
      }
      return;
    }
    if (op === "reshape" && args.length === 2) {
      const a = this.staticShapeOf(args[0]!);
      const target = this.staticShapeList(args[1]!);
      if (target) this.validateStaticShape(target, op, args[1]!.pos);
      if (a && target) {
        const fromN = product(a);
        const toN = product(target);
        if (fromN !== toN) {
          throw err("E0325", `tensor \`reshape\` shape mismatch: cannot reshape ${shapeText(a)} (${fromN} elements) to ${shapeText(target)} (${toN} elements)`, e.pos, e.callee.length, "reshape needs the same number of elements");
        }
      }
      if (target) this.tensorShapes.set(e, target);
      return;
    }
    if ((op === "relu" || op === "sigmoid" || op === "tanh") && args.length === 1) {
      const a = this.staticShapeOf(args[0]!);
      if (a) this.tensorShapes.set(e, a);
      return;
    }
    if (op === "augment" && args.length === 1) {
      const a = this.staticShapeOf(args[0]!);
      if (a) {
        if (a.length !== 2) {
          throw err("E0325", `tensor \`augment\` shape mismatch: ${shapeText(a)} is rank ${a.length}, needs rank 2`, e.pos, e.callee.length, "augment adds a bias column to a rank 2 matrix");
        }
        this.tensorShapes.set(e, [a[0]!, a[1]! + 1]);
      }
      return;
    }
    if ((op === "sum" || op === "mean") && args.length === 1) {
      const a = this.staticShapeOf(args[0]!);
      if (a) this.tensorShapes.set(e, []);
      return;
    }
    void resultType;
  }

  private checkStaticElementCount(op: string, dataArg: Expr, shape: number[], pos: Pos): void {
    if (dataArg.kind !== "list") return;
    const n = product(shape);
    if (dataArg.elems.length !== n) {
      throw err("E0325", `tensor \`${op}\` shape mismatch: list has ${dataArg.elems.length} elements and shape ${shapeText(shape)} needs ${n}`, pos, op.length, "the list length must equal the product of the shape dimensions");
    }
  }

  // ---- binary operators ----

  private checkBinary(e: Extract<Expr, { kind: "binary" }>, expected: Type | undefined): Type {
    const op = e.op;
    const wantFloat = expected !== undefined && resolve(expected).kind === "Float";

    if (op === "&&" || op === "||") {
      const lt = this.checkExpr(e.left, BOOL);
      this.unify(BOOL, lt, e.left.pos, `\`${op}\` needs \`Bool\` on both sides, found \`${typeToString(lt)}\` on the left`);
      const rt = this.checkExpr(e.right, BOOL);
      this.unify(BOOL, rt, e.right.pos, `\`${op}\` needs \`Bool\` on both sides, found \`${typeToString(rt)}\` on the right`);
      return BOOL;
    }

    if (op === "+" || op === "-" || op === "*" || op === "/" || op === "%") {
      const lt = this.checkExpr(e.left, wantFloat ? FLOAT : undefined);
      const rt = this.checkExpr(e.right, wantFloat ? FLOAT : undefined);
      const lTensor = isTensorType(lt);
      const rTensor = isTensorType(rt);
      if (lTensor || rTensor) {
        if (op === "%") {
          throw err("E0307", "`%` is not defined for `Tensor`", e.opPos, 1, "tensor operators are `+`, `-`, `*`, `/` on two Tensors, or `*` with a Float scalar");
        }
        if (lTensor && rTensor) {
          const tOp = op === "+" ? "add" : op === "-" ? "sub" : op === "*" ? "mul" : "div";
          const ls = this.staticShapeOf(e.left);
          const rs = this.staticShapeOf(e.right);
          if (ls && rs && !sameShape(ls, rs)) {
            throw err("E0325", `tensor \`${tOp}\` shape mismatch: ${shapeText(ls)} and ${shapeText(rs)}`, e.opPos, op.length, "both sides must have the same shape; use reshape or transpose to change a shape");
          }
          const merged = this.unify(lt, rt, e.right.pos, "both sides must be the same Tensor type");
          this.tensorBinary.set(e, tOp);
          if (ls) this.tensorShapes.set(e, ls);
          else if (rs) this.tensorShapes.set(e, rs);
          return merged;
        }
        if (op === "*") {
          if (lTensor) {
            const ur = resolve(rt);
            if (ur.kind === "Float" || ur.kind === "IntLit") {
              if (ur.kind === "IntLit") this.unify(FLOAT, rt, e.right.pos, "the scalar must be a Float");
              this.tensorBinary.set(e, "scale");
              const ls = this.staticShapeOf(e.left);
              if (ls) this.tensorShapes.set(e, ls);
              return lt;
            }
            throw err("E0307", `\`*\` between a Tensor and \`${typeToString(rt)}\` is not defined`, e.opPos, 1, "multiply a Tensor by a Float scalar, for example `t * 2.0`");
          }
          const ul = resolve(lt);
          if (ul.kind === "Float" || ul.kind === "IntLit") {
            if (ul.kind === "IntLit") this.unify(FLOAT, lt, e.left.pos, "the scalar must be a Float");
            this.tensorBinary.set(e, "scale_rev");
            const rs = this.staticShapeOf(e.right);
            if (rs) this.tensorShapes.set(e, rs);
            return rt;
          }
          throw err("E0307", `\`*\` between \`${typeToString(lt)}\` and a Tensor is not defined`, e.opPos, 1, "multiply a Tensor by a Float scalar, for example `2.0 * t`");
        }
        const tside = lTensor ? "left" : "right";
        const other = lTensor ? rt : lt;
        throw err("E0307", `\`${op}\` is not defined between a Tensor and \`${typeToString(other)}\` on the ${tside}`, e.opPos, op.length, "use `+`, `-`, `*`, `/` on two Tensors, or `*` with a Float scalar");
      }
      if (wantFloat) {
        this.unify(FLOAT, lt, e.left.pos);
        this.unify(FLOAT, rt, e.right.pos);
      }
      const merged = this.unify(lt, rt, e.right.pos, `both sides of \`${op}\` must have the same type; the left side is \`${typeToString(lt)}\` and the right side is \`${typeToString(rt)}\``);
      const mr = resolve(merged);
      if (mr.kind === "Param") {
        throw err("E0307", `\`${op}\` is not available for the type parameter \`${mr.name}\``, e.opPos, op.length, "a generic function body cannot use operators on a type parameter");
      }
      this.constraints.push({ kind: "binary", op, operand: merged, pos: e.opPos });
      if (op === "%") return INT;
      return merged;
    }

    const lt = this.checkExpr(e.left);
    const rt = this.checkExpr(e.right, lt);
    const merged = this.unify(lt, rt, e.right.pos, `both sides of \`${op}\` must have the same type; the left side is \`${typeToString(lt)}\` and the right side is \`${typeToString(rt)}\``);
    this.constraints.push({ kind: "binary", op, operand: merged, pos: e.opPos });
    return BOOL;
  }

  // ---- deferred checks ----

  private checkConstraint(c: Constraint): void {
    switch (c.kind) {
      case "binary": {
        const t = resolve(c.operand);
        if (t.kind === "Error") return;
        const name = typeToString(t);
        const op = c.op;
        if (t.kind === "Param") {
          throw err("E0307", `\`${op}\` is not available for the type parameter \`${t.name}\``, c.pos, op.length, "a generic function body cannot use operators on a type parameter");
        }
        if (op === "+" || op === "-" || op === "*" || op === "/") {
          if (t.kind === "Int" || t.kind === "Float" || t.kind === "IntLit") return;
          if (op === "+" && t.kind === "String") return;
          const hint = op === "+" ? "`+` works on two Int values, two Float values or two String values; Int and Float do not mix" : `\`${op}\` works on two Int values or two Float values`;
          throw err("E0307", `\`${op}\` is not defined for \`${name}\``, c.pos, op.length, hint);
        }
        if (op === "%") {
          if (t.kind === "Int" || t.kind === "IntLit") return;
          throw err("E0307", `\`%\` is only defined for \`Int\`, found \`${name}\``, c.pos, 1, "use `/` for Float, or convert the values to Int first");
        }
        if (op === "<" || op === "<=" || op === ">" || op === ">=") {
          if (t.kind === "Int" || t.kind === "Float" || t.kind === "IntLit") return;
          throw err("E0307", `\`${op}\` works on \`Int\` or \`Float\`, found \`${name}\``, c.pos, op.length, "compare numbers of the same type");
        }
        if (op === "==" || op === "!=") {
          if (t.kind === "Int" || t.kind === "Float" || t.kind === "IntLit" || t.kind === "Bool" || t.kind === "String") return;
          if (t.kind === "List" || t.kind === "Map" || t.kind === "Set" || t.kind === "Tuple") return;
          throw err("E0307", `\`${op}\` works on \`Int\`, \`Float\`, \`Bool\`, \`String\`, lists, maps, sets and tuples, found \`${name}\``, c.pos, op.length, "to compare structs or enums, compare their fields with `match` or field access");
        }
        return;
      }
      case "neg": {
        const t = resolve(c.operand);
        if (t.kind === "Param") {
          throw err("E0307", `unary \`-\` is not available for the type parameter \`${t.name}\``, c.pos, 1, "a generic function body cannot use operators on a type parameter");
        }
        if (t.kind === "Int" || t.kind === "Float" || t.kind === "IntLit" || t.kind === "Var" || t.kind === "Error") return;
        throw err("E0307", `unary \`-\` is not defined for \`${typeToString(t)}\``, c.pos, 1, "unary `-` works on Int and Float");
      }
      case "print": {
        const t = resolve(c.arg);
        if (t.kind === "Var" || t.kind === "Error") return;
        if (t.kind === "Int" || t.kind === "Float" || t.kind === "IntLit" || t.kind === "Bool" || t.kind === "String") return;
        if (t.kind === "Tuple" && this.isPrintableTuple(t)) return;
        const what = t.kind === "Param" ? `the type parameter \`${t.name}\`` : `\`${typeToString(t)}\``;
        throw err("E0301", `\`print\` cannot print a value of type ${what}`, c.pos, undefined, "`print` accepts Int, Float, Bool, String and printable tuples");
      }
      case "len": {
        const t = resolve(c.arg);
        if (t.kind === "String" || t.kind === "List" || t.kind === "Var" || t.kind === "Error") return;
        if (t.kind === "Param") {
          throw err("E0324", `\`len\` needs a \`String\` or a \`List\`, found the type parameter \`${t.name}\``, c.pos, 3, "a generic function body can use `len` on `String` and on `List<T>`");
        }
        throw err("E0324", `\`len\` needs a \`String\` or a \`List\`, found \`${typeToString(t)}\``, c.pos, 3);
      }
      case "str": {
        const t = resolve(c.arg);
        if (t.kind === "Int" || t.kind === "Float" || t.kind === "IntLit" || t.kind === "Bool" || t.kind === "String" || t.kind === "Var" || t.kind === "Error") return;
        if (t.kind === "Tuple" && this.isPrintableTuple(t)) return;
        if (t.kind === "Param") {
          throw err("E0324", `\`str\` cannot convert the type parameter \`${t.name}\``, c.pos, 3, "a generic function body cannot use `str` on a type parameter");
        }
        throw err("E0324", `\`str\` works on \`Int\`, \`Float\`, \`Bool\`, \`String\` and printable tuples, found \`${typeToString(t)}\``, c.pos, 3);
      }
      case "int": {
        const t = resolve(c.arg);
        if (t.kind === "Float" || t.kind === "String" || t.kind === "Var" || t.kind === "Error") return;
        if (t.kind === "Param") {
          throw err("E0324", `\`int\` cannot convert the type parameter \`${t.name}\``, c.pos, 3, "a generic function body cannot use `int` on a type parameter");
        }
        throw err("E0324", `\`int\` takes a \`Float\` or a \`String\`, found \`${typeToString(t)}\``, c.pos, 3, "convert an Int with `float(x)` instead");
      }
      case "float": {
        const t = resolve(c.arg);
        if (t.kind === "Int" || t.kind === "IntLit" || t.kind === "String" || t.kind === "Var" || t.kind === "Error") return;
        if (t.kind === "Param") {
          throw err("E0324", `\`float\` cannot convert the type parameter \`${t.name}\``, c.pos, 5, "a generic function body cannot use `float` on a type parameter");
        }
        throw err("E0324", `\`float\` takes an \`Int\` or a \`String\`, found \`${typeToString(t)}\``, c.pos, 5, "convert a Float with `int(x)` instead");
      }
      case "push": {
        const l = resolve(c.list);
        if (l.kind === "List") {
          this.unify(l.elem, c.value, c.pos, `the list contains \`${typeToString(l.elem)}\``);
          return;
        }
        if (l.kind === "Var" || l.kind === "Error") return;
        throw err("E0324", `\`push\` needs a \`List\` as its first argument, found \`${typeToString(l)}\``, c.pos, 1);
      }
      case "varUnit": {
        const t = resolve(c.type);
        if (t.kind === "Unit") {
          throw err("E0301", `variable \`${c.name}\` cannot have type \`Unit\``, c.pos, c.name.length, "Unit means \"no value\"; remove the binding or use the expression directly");
        }
        return;
      }
      case "returnPath": {
        const r = resolve(c.sig.returnType);
        if (r.kind !== "Unit" && r.kind !== "Error" && !blockAlwaysReturns(c.sig.decl.body)) {
          throw err("E0312", `function \`${c.sig.name}\` can finish without returning a value of type \`${typeToString(c.sig.returnType)}\``, c.sig.decl.name.pos, c.sig.name.length, "add a `return` on every path, or change the return type to `Unit`");
        }
        return;
      }
      case "fieldRead": {
        const b = resolve(c.base);
        if (b.kind === "Error" || b.kind === "Var") return;
        if (b.kind === "Param") {
          throw err("E0320", `cannot access field \`${c.field}\` on the type parameter \`${b.name}\``, c.pos, c.field.length, "a generic function body cannot use fields of a type parameter");
        }
        if (b.kind !== "Struct") {
          throw err("E0320", `cannot access field \`${c.field}\` on a value of type \`${typeToString(b)}\``, c.pos, c.field.length, "field access works on structs only");
        }
        const ft = this.lookupField(b.name, c.field);
        if (ft === null) {
          throw err("E0320", `struct \`${b.name}\` has no field \`${c.field}\``, c.pos, c.field.length, `fields of \`${b.name}\`: ${this.fieldNames(b.name)}`);
        }
        this.currentModule = c.module ?? "";
        this.checkFieldAccess(b.name, c.field, c.pos, c.field.length);
        this.currentModule = "";
        this.unify(c.result, ft, c.pos);
        return;
      }
      case "fieldAssign": {
        const b = resolve(c.base);
        if (b.kind === "Error" || b.kind === "Var") return;
        if (b.kind === "Param") {
          throw err("E0320", `cannot assign to a field on the type parameter \`${b.name}\``, c.pos, c.field.length, "a generic function body cannot use fields of a type parameter");
        }
        if (b.kind !== "Struct") {
          throw err("E0320", `cannot assign to a field: \`${typeToString(b)}\` is not a struct`, c.pos, c.field.length, "field access works on structs only");
        }
        const ft = this.lookupField(b.name, c.field);
        if (ft === null) {
          throw err("E0320", `struct \`${b.name}\` has no field \`${c.field}\``, c.pos, c.field.length, `fields of \`${b.name}\`: ${this.fieldNames(b.name)}`);
        }
        this.currentModule = c.module ?? "";
        this.checkFieldAccess(b.name, c.field, c.pos, c.field.length);
        this.currentModule = "";
        this.unify(c.result, ft, c.pos);
        this.unify(ft, c.value, c.pos, `field \`${c.field}\` has type \`${typeToString(ft)}\``);
        return;
      }
      case "indexRead": {
        const b = resolve(c.base);
        if (b.kind === "Error" || b.kind === "Var") return;
        if (b.kind === "Param") {
          throw err("E0323", `cannot index into a value of the type parameter \`${b.name}\``, c.pos, 1, "indexing works on `List` values only");
        }
        if (b.kind !== "List") {
          throw err("E0323", `only a \`List\` can be indexed, found \`${typeToString(b)}\``, c.pos, 1, "indexing works on `List` values only");
        }
        this.unify(c.result, b.elem, c.pos);
        return;
      }
      case "callReturn": {
        const rt = substitute(c.sig.returnType, c.map);
        this.unify(c.result, rt, c.pos);
        return;
      }
    }
  }

  private checkMain(): void {
    const main = this.signatures.get("main");
    if (!main) {
      const first = this.program.items[0];
      throw err("E0317", "this program has no `main` function", { file: first?.pos.file ?? "<input>", line: 1, col: 1, offset: 0 }, 1, "add `fn main() { ... }` as the entry point");
    }
    if (main.typeParams.length > 0) {
      throw err("E0317", "`main` cannot have type parameters", main.decl.name.pos, 4, "write `fn main() { ... }`");
    }
    if (main.params.length !== 0) {
      throw err("E0317", "`main` must not take parameters", main.decl.name.pos, 4, "write `fn main() { ... }`");
    }
    const r = resolve(main.returnType);
    if (r.kind === "Var") (r as VarType).instance = UNIT;
    const rr = resolve(main.returnType);
    if (rr.kind !== "Unit" && rr.kind !== "Int") {
      throw err("E0317", `\`main\` must return \`Unit\` or \`Int\`, found \`${typeToString(main.returnType)}\``, main.decl.name.pos, 4, "remove the return type, or use `-> Int` for an exit code");
    }
  }
}

/** True when the block always leaves through a `return`. */
export function blockAlwaysReturns(block: Block): boolean {
  for (const s of block.stmts) {
    if (stmtAlwaysReturns(s)) return true;
  }
  return false;
}

function stmtAlwaysReturns(s: Stmt): boolean {
  if (s.kind === "return") return true;
  if (s.kind === "if") {
    if (!s.else) return false;
    if ("stmts" in s.else) return blockAlwaysReturns(s.then) && blockAlwaysReturns(s.else);
    return blockAlwaysReturns(s.then) && stmtAlwaysReturns(s.else);
  }
  return false;
}

export { CompileError };

function isTensorType(t: Type): boolean {
  const r = resolve(t);
  return r.kind === "Struct" && isTensorTypeName(r.name);
}

function sameShape(a: number[], b: number[]): boolean {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return false;
  return true;
}

function shapeText(shape: number[]): string {
  return "[" + shape.join(", ") + "]";
}

function product(shape: number[]): number {
  let n = 1;
  for (const d of shape) n *= d;
  return n;
}
