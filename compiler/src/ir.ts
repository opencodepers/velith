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

export type BuiltinName = "len" | "str" | "int" | "float" | "assert";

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
  | { kind: "index"; base: IrExpr; index: IrExpr; baseType: IrType; elemType: IrType; type: IrType; pos: Pos }
  | { kind: "if_expr"; cond: IrExpr; thenExpr: IrExpr; elseExpr: IrExpr; type: IrType; pos: Pos }
  | { kind: "push"; list: IrExpr; value: IrExpr; elemType: IrType; pos: Pos }
  | { kind: "builtin"; name: BuiltinName; args: IrExpr[]; argTypes: IrType[]; type: IrType; pos: Pos }
  | { kind: "web"; op: string; args: IrExpr[]; type: IrType; pos: Pos };

export interface IrMatchArm {
  variant: string;
  variantIndex: number;
  bindings: { name: string; type: IrType }[];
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
    case "web":
      return e.type;
    case "push":
      return "Unit";
  }
}
