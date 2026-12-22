// Types and unification for Velith.

import type { IntLit } from "./ast.ts";

export type Prim = "Int" | "Float" | "Bool" | "String" | "Unit" | "Node";

export interface IntType {
  kind: "Int";
}
export interface FloatType {
  kind: "Float";
}
export interface BoolType {
  kind: "Bool";
}
export interface StringType {
  kind: "String";
}
export interface UnitType {
  kind: "Unit";
}
export interface NodeType {
  kind: "Node";
}
export interface FnType {
  kind: "Fn";
  params: Type[];
  ret: Type;
}
export interface VarType {
  kind: "Var";
  id: number;
  instance: Type | null;
}
/** An integer literal whose type is not decided yet: Int, or Float when needed. */
export interface IntLitType {
  kind: "IntLit";
  expr: IntLit;
}
export interface ErrorType {
  kind: "Error";
}
export interface StructType {
  kind: "Struct";
  name: string;
}
export interface EnumType {
  kind: "Enum";
  name: string;
  /** Type arguments for built-in generic enums such as Result<T, E> and Option<T>. */
  args: Type[];
}
export interface ListType {
  kind: "List";
  elem: Type;
}
export interface MapType {
  kind: "Map";
  key: Type;
  value: Type;
}
export interface SetType {
  kind: "Set";
  elem: Type;
}
export interface TupleType {
  kind: "Tuple";
  elems: Type[];
}
/** A type parameter of a generic function, for example `T`. */
export interface ParamType {
  kind: "Param";
  name: string;
  index: number;
}

export type Type =
  | IntType
  | FloatType
  | BoolType
  | StringType
  | UnitType
  | NodeType
  | FnType
  | VarType
  | IntLitType
  | ErrorType
  | StructType
  | EnumType
  | ListType
  | MapType
  | SetType
  | TupleType
  | ParamType;

export const INT: IntType = { kind: "Int" };
export const FLOAT: FloatType = { kind: "Float" };
export const BOOL: BoolType = { kind: "Bool" };
export const STRING: StringType = { kind: "String" };
export const UNIT: UnitType = { kind: "Unit" };
export const NODE: NodeType = { kind: "Node" };
export const ERROR: ErrorType = { kind: "Error" };

let nextVarId = 1;

export function freshVar(): VarType {
  return { kind: "Var", id: nextVarId++, instance: null };
}

export function resetTypeIds(): void {
  nextVarId = 1;
}

export function structType(name: string): StructType {
  return { kind: "Struct", name };
}

export function enumType(name: string, args: Type[] = []): EnumType {
  return { kind: "Enum", name, args };
}

export function listType(elem: Type): ListType {
  return { kind: "List", elem };
}

export function mapType(key: Type, value: Type): MapType {
  return { kind: "Map", key, value };
}

export function setType(elem: Type): SetType {
  return { kind: "Set", elem };
}

export function tupleType(elems: Type[]): TupleType {
  return { kind: "Tuple", elems };
}

export function paramType(name: string, index: number): ParamType {
  return { kind: "Param", name, index };
}

export function resolve(t: Type): Type {
  if (t.kind === "Var" && t.instance) {
    const r = resolve(t.instance);
    t.instance = r;
    return r;
  }
  return t;
}

/** Resolve a type fully: vars bound, and children resolved. Returns a new tree for compound types. */
export function resolveFully(t: Type): Type {
  const r = resolve(t);
  switch (r.kind) {
    case "Var":
    case "Int":
    case "Float":
    case "Bool":
    case "String":
    case "Unit":
    case "Node":
    case "IntLit":
    case "Error":
    case "Struct":
    case "Param":
      return r;
    case "Enum":
      return enumType(r.name, r.args.map(resolveFully));
    case "List":
      return listType(resolveFully(r.elem));
    case "Map":
      return mapType(resolveFully(r.key), resolveFully(r.value));
    case "Set":
      return setType(resolveFully(r.elem));
    case "Tuple":
      return tupleType(r.elems.map(resolveFully));
    case "Fn":
      return { kind: "Fn", params: r.params.map(resolveFully), ret: resolveFully(r.ret) };
  }
}

export function primType(name: Prim): Type {
  switch (name) {
    case "Int":
      return INT;
    case "Float":
      return FLOAT;
    case "Bool":
      return BOOL;
    case "String":
      return STRING;
    case "Unit":
      return UNIT;
    case "Node":
      return NODE;
  }
}

/** Human-readable type name. IntLit is shown as Int because it is an integer literal. */
export function typeToString(t: Type): string {
  switch (t.kind) {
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
      return "Node";
    case "Var":
      return "?";
    case "Error":
      return "<error>";
    case "Struct":
      return t.name;
    case "Enum":
      return t.args.length === 0 ? t.name : `${t.name}<${t.args.map(typeToString).join(", ")}>`;
    case "Param":
      return t.name;
    case "List":
      return `List<${typeToString(t.elem)}>`;
    case "Map":
      return `Map<${typeToString(t.key)}, ${typeToString(t.value)}>`;
    case "Set":
      return `Set<${typeToString(t.elem)}>`;
    case "Tuple":
      return `(${t.elems.map(typeToString).join(", ")})`;
    case "Fn":
      return `fn(${t.params.map(typeToString).join(", ")}) -> ${typeToString(t.ret)}`;
  }
}

/** Replace type parameters with concrete types. Vars are resolved first. */
export function substitute(t: Type, map: Map<string, Type>): Type {
  const r = resolve(t);
  switch (r.kind) {
    case "Param": {
      const sub = map.get(r.name);
      return sub ? resolveFully(sub) : r;
    }
    case "List":
      return listType(substitute(r.elem, map));
    case "Map":
      return mapType(substitute(r.key, map), substitute(r.value, map));
    case "Set":
      return setType(substitute(r.elem, map));
    case "Tuple":
      return tupleType(r.elems.map((e) => substitute(e, map)));
    case "Enum":
      return enumType(r.name, r.args.map((a) => substitute(a, map)));
    case "Fn":
      return { kind: "Fn", params: r.params.map((p) => substitute(p, map)), ret: substitute(r.ret, map) };
    default:
      return r;
  }
}

/** Convert a fully resolved type to a primitive kind, for contexts that only accept primitives. */
export function concrete(t: Type, defaultPrim: Prim = "Int"): Prim {
  const r = resolve(t);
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
      return defaultPrim;
    case "Var":
    case "Struct":
    case "Enum":
    case "List":
    case "Map":
    case "Set":
    case "Tuple":
    case "Param":
    case "Fn":
    case "Error":
      return defaultPrim;
  }
}
