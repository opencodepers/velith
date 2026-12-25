// Typed IR: a small tree of functions, statements and expressions.
// Every expression has a resolved type. Back ends read only the IR, never the AST.
//
// IrType is a string: "Int", "Float", "Bool", "String", "Unit", "List<...>",
// or the name of a struct or enum declared in the module.

import type { BinaryOp } from "./ast.ts";
import type { Pos } from "./diagnostics.ts";

export type IrType = string;

export interface IrModule {
  functions: IrFunction[];
  structs: IrStruct[];
  enums: IrEnum[];
}

export interface IrStruct {
  name: string;
  fields: { name: string; type: IrType }[];
}

export interface IrEnum {
  name: string;
  variants: { name: string; fields: IrType[] }[];
}

export interface IrFunction {
  name: string;
  params: { name: string; type: IrType }[];
  returnType: IrType;
  body: IrBlock;
  pos: Pos;
  /** Values captured by a nested closure function, in order. */
  captures?: { name: string; type: IrType }[];
}

export interface IrFnCapture {
  name: string;
  type: IrType;
  value: IrExpr;
}

export interface IrBlock {
  stmts: IrStmt[];
}

export type IrStmt =
  | { kind: "let"; name: string; mutable: boolean; type: IrType; init: IrExpr; pos: Pos }
  | { kind: "assign"; name: string; type: IrType; value: IrExpr; pos: Pos }
  | { kind: "field_assign"; target: IrExpr; field: string; fieldType: IrType; value: IrExpr; pos: Pos }
  | { kind: "if"; cond: IrExpr; then: IrBlock; else: IrBlock | null; pos: Pos }
  | { kind: "while"; cond: IrExpr; body: IrBlock; pos: Pos }
  | { kind: "for"; varName: string; varType: IrType; iterable: IrExpr; body: IrBlock; pos: Pos }
  | { kind: "return"; value: IrExpr | null; valueType: IrType; pos: Pos }
  | { kind: "break"; pos: Pos }
  | { kind: "continue"; pos: Pos }
  | { kind: "expr"; expr: IrExpr; pos: Pos };

export type BuiltinName = string;

export type IrExpr =
  | { kind: "int"; value: bigint; pos: Pos }
  | { kind: "float"; value: number; pos: Pos }
  | { kind: "bool"; value: boolean; pos: Pos }
  | { kind: "string"; value: string; pos: Pos }
  | { kind: "var"; name: string; type: IrType; pos: Pos }
  | { kind: "call"; name: string; args: IrExpr[]; type: IrType; pos: Pos }
  | { kind: "print"; arg: IrExpr; argType: IrType; pos: Pos }
  | { kind: "unary"; op: "-" | "!"; operand: IrExpr; type: IrType; operandType: IrType; pos: Pos }
  | { kind: "binary"; op: BinaryOp; left: IrExpr; right: IrExpr; type: IrType; operandType: IrType; pos: Pos }
  | { kind: "struct_lit"; name: string; fields: { name: string; type: IrType; value: IrExpr }[]; type: IrType; pos: Pos }
  | { kind: "field"; base: IrExpr; field: string; type: IrType; pos: Pos }
  | { kind: "variant"; enumName: string; variant: string; variantIndex: number; args: IrExpr[]; type: IrType; pos: Pos }
  | { kind: "match"; scrutinee: IrExpr; scrutineeType: IrType; arms: IrMatchArm[]; type: IrType; pos: Pos }
  | { kind: "list"; elems: IrExpr[]; elemType: IrType; type: IrType; pos: Pos }
  | { kind: "index"; base: IrExpr; index: IrExpr; baseType: IrType; elemType: IrType; type: IrType; pos: Pos; unchecked?: boolean }
  | { kind: "list_set"; list: IrExpr; index: IrExpr; value: IrExpr; elemType: IrType; pos: Pos }
  | { kind: "if_expr"; cond: IrExpr; thenExpr: IrExpr; elseExpr: IrExpr; type: IrType; pos: Pos }
  | { kind: "push"; list: IrExpr; value: IrExpr; elemType: IrType; pos: Pos }
  | { kind: "builtin"; name: BuiltinName; args: IrExpr[]; argTypes: IrType[]; type: IrType; pos: Pos }
  | { kind: "closure"; fnName: string; fnType: IrType; captures: IrFnCapture[]; type: IrType; pos: Pos }
  | { kind: "call_fn"; callee: IrExpr; fnType: IrType; args: IrExpr[]; type: IrType; pos: Pos }
  | { kind: "map"; list: IrExpr; fn: IrExpr; fnType: IrType; elemType: IrType; outType: IrType; type: IrType; pos: Pos }
  | { kind: "filter"; list: IrExpr; fn: IrExpr; fnType: IrType; elemType: IrType; type: IrType; pos: Pos }
  | { kind: "fold"; list: IrExpr; init: IrExpr; fn: IrExpr; fnType: IrType; elemType: IrType; accType: IrType; type: IrType; pos: Pos }
  | { kind: "web"; op: string; args: IrExpr[]; type: IrType; pos: Pos }
  | { kind: "io"; op: string; args: IrExpr[]; type: IrType; pos: Pos }
  | { kind: "try"; expr: IrExpr; enumName: IrType; enumKind: "result" | "option"; type: IrType; pos: Pos }
  | {
      kind: "collection";
      container: "map" | "set";
      op: "new" | "insert" | "get" | "get_or" | "get_or_insert" | "update" | "remove" | "contains" | "length" | "is_empty" | "clear" | "keys" | "values" | "add" | "to_list";
      base: IrExpr | null;
      args: IrExpr[];
      keyType: IrType;
      valueType: IrType;
      type: IrType;
      pos: Pos;
    };

export type IrPattern =
  | { kind: "wildcard"; type: IrType }
  | { kind: "binding"; name: string; type: IrType }
  | { kind: "variant"; type: IrType; variant: string; variantIndex: number; fields: IrPattern[] };

export interface IrMatchArm {
  pattern: IrPattern;
  guard: IrExpr | null;
  body: IrExpr;
}

export function isListType(t: IrType): boolean {
  return t.startsWith("List<");
}

/** Element type of `List<T>`, or null when the type is not a list. */
export function listElemType(t: IrType): IrType | null {
  if (!t.startsWith("List<") || !t.endsWith(">")) return null;
  return t.slice(5, -1);
}

/** Split comma-separated type arguments at nesting depth zero. */
function splitTypeArgs(s: string): string[] {
  const out: string[] = [];
  let depth = 0;
  let start = 0;
  for (let i = 0; i < s.length; i++) {
    const ch = s[i]!;
    if (ch === "<" || ch === "(") depth++;
    else if (ch === ">" || ch === ")") depth--;
    else if (ch === "," && depth === 0) {
      out.push(s.slice(start, i));
      start = i + 1;
    }
  }
  out.push(s.slice(start));
  return out;
}

export function isMapType(t: IrType): boolean {
  return t.startsWith("Map<") && t.endsWith(">");
}

export function isSetType(t: IrType): boolean {
  return t.startsWith("Set<") && t.endsWith(">");
}

export function mapTypeParts(t: IrType): { key: IrType; value: IrType } | null {
  if (!isMapType(t)) return null;
  const args = splitTypeArgs(t.slice(4, -1));
  if (args.length !== 2) return null;
  return { key: args[0]!, value: args[1]! };
}

export function setElemType(t: IrType): IrType | null {
  if (!isSetType(t)) return null;
  return t.slice(4, -1);
}

/** Key hash kind for a collection key type: 0 Int, 1 Float, 2 String, 3 struct with key methods. */
export function keyKindOf(t: IrType): 0 | 1 | 2 | 3 {
  if (t === "Int") return 0;
  if (t === "Float") return 1;
  if (t === "String") return 2;
  return 3;
}

/** True when the IR type is a function value type `fn(...)->...`. */
export function isFnType(t: IrType): boolean {
  return t.startsWith("fn(");
}

/** Split an IR function type into parameter and return types. */
export function parseFnType(t: IrType): { params: IrType[]; ret: IrType } {
  if (!isFnType(t)) throw new Error(`internal error: ${t} is not a function type`);
  const splitTop = (s: string, sep: string): string[] => {
    const out: string[] = [];
    let depth = 0;
    let start = 0;
    for (let i = 0; i < s.length; i++) {
      const ch = s[i]!;
      if (ch === "(" || ch === "<") depth++;
      else if (ch === ")" || ch === ">") depth--;
      else if (depth === 0 && s.startsWith(sep, i)) {
        out.push(s.slice(start, i));
        i += sep.length - 1;
        start = i + 1;
      }
    }
    out.push(s.slice(start));
    return out;
  };
  let depth = 0;
  let close = -1;
  for (let i = 3; i < t.length; i++) {
    const ch = t[i]!;
    if (ch === "(" || ch === "<") depth++;
    else if (ch === ")" || ch === ">") {
      if (ch === ">" && t[i - 1] === "-") continue;
      if (ch === ")" && depth === 0) {
        close = i;
        break;
      }
      if (depth > 0) depth--;
    }
  }
  if (close < 0 || !t.startsWith("->", close + 1)) throw new Error(`internal error: malformed function type ${t}`);
  const inner = t.slice(3, close);
  const params = inner === "" ? [] : splitTop(inner, ",").map((p) => p.trim());
  const ret = t.slice(close + 3).trim();
  return { params, ret };
}

export function exprType(e: IrExpr): IrType {
  switch (e.kind) {
    case "int":
      return "Int";
    case "float":
      return "Float";
    case "bool":
      return "Bool";
    case "string":
      return "String";
    case "var":
      return e.type;
    case "call":
      return e.type;
    case "print":
      return "Unit";
    case "unary":
    case "binary":
    case "struct_lit":
    case "field":
    case "variant":
    case "match":
    case "list":
    case "index":
    case "if_expr":
    case "builtin":
    case "closure":
    case "call_fn":
    case "map":
    case "filter":
    case "fold":
    case "web":
    case "io":
    case "try":
    case "collection":
      return e.type;
    case "push":
    case "list_set":
      return "Unit";
  }
}
