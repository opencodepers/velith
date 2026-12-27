// Abstract syntax tree for the Velith v0.1 core.

import type { Pos } from "./diagnostics.ts";

export interface Node {
  pos: Pos;
  endCol?: number;
  /** Source offset of the closing delimiter, when the node has one. */
  endOffset?: number;
}

export interface Ident extends Node {
  name: string;
}

export interface TypeExpr extends Node {
  name: string;
  args: TypeExpr[];
  /** Return type when name is `fn` (function type). */
  fnReturn?: TypeExpr | null;
}

export type Item = FnDecl | StructDecl | EnumDecl | ProofDecl;

export interface Program {
  imports: ImportDecl[];
  items: Item[];
}

export interface ImportDecl extends Node {
  kind: "import";
  module: Ident;
  alias: Ident | null;
}

export interface StructDecl extends Node {
  kind: "struct";
  name: Ident;
  /** True when declared with `pub` (v0.85). */
  pub?: boolean;
  /** Module name the declaration came from, set by the module loader (v0.86). */
  ownerModule?: string;
  /** Original source name before module prefixing (v0.86). */
  originName?: string;
  fields: FieldDecl[];
  closeOffset?: number;
}

export interface FieldDecl extends Node {
  name: Ident;
  type: TypeExpr;
  /** True when the field is declared with `pub` (v0.86). */
  pub?: boolean;
}

export interface EnumDecl extends Node {
  kind: "enum";
  name: Ident;
  /** True when declared with `pub` (v0.85). */
  pub?: boolean;
  variants: VariantDecl[];
  closeOffset?: number;
}

export interface VariantDecl extends Node {
  name: Ident;
  fields: TypeExpr[];
}

export interface FnDecl extends Node {
  kind: "fn";
  name: Ident;
  /** True when declared with `pub` (v0.85). */
  pub?: boolean;
  /** Module name the declaration came from, set by the module loader (v0.86). */
  ownerModule?: string;
  /** Receiver of a struct method: `fn (p: Point) len() ...`. */
  receiver?: Param | null;
  typeParams: Ident[];
  params: Param[];
  returnType: TypeExpr | null;
  body: Block;
  /** True when the function has a `#[test]` attribute. */
  test?: boolean;
}


// ---- Proof declarations (v0.65) ----
// Built-in proof types plus the declared schema enum name accepted since v0.88.
export type ProofType = string;

export interface ProofDecl extends Node {
  kind: "proof";
  name: Ident;
  about: Ident;
  goal: ProofFormula;
  steps: ProofBlockItem[];
  closeOffset?: number;
}

export type ProofBlockItem = ProofGiven | ProofAssume | ProofStep;

export interface ProofGiven extends Node {
  kind: "proof_given";
  name: Ident;
  typeName: ProofType;
}

export interface ProofAssume extends Node {
  kind: "proof_assume";
  name: Ident;
  formula: ProofFormula;
}

export interface ProofStep extends Node {
  kind: "proof_step";
  name: Ident;
  formula: ProofFormula;
  rule: Ident;
  uses: Ident[];
  witness: ProofTerm | null;
  block: ProofBlockItem[] | null;
}

export type ProofFormula =
  | { kind: "eq"; left: ProofTerm; right: ProofTerm; pos: Pos }
  | { kind: "and"; left: ProofFormula; right: ProofFormula; pos: Pos }
  | { kind: "imp"; left: ProofFormula; right: ProofFormula; pos: Pos }
  | { kind: "forall"; name: Ident; typeName: ProofType; body: ProofFormula; pos: Pos }
  | { kind: "exists"; name: Ident; typeName: ProofType; body: ProofFormula; pos: Pos };

export type ProofTerm =
  | { kind: "var"; name: string; pos: Pos }
  | { kind: "nat"; value: number; pos: Pos }
  | { kind: "int"; value: number; pos: Pos }
  | { kind: "bool"; value: boolean; pos: Pos }
  | { kind: "nil"; pos: Pos }
  | { kind: "app"; fn: string; args: ProofTerm[]; pos: Pos };

export interface Param extends Node {
  name: Ident;
  type: TypeExpr;
}

export interface Block extends Node {
  stmts: Stmt[];
}

export type Stmt = LetStmt | AssignStmt | IfStmt | WhileStmt | ForStmt | NestedFnStmt | ReturnStmt | BreakStmt | ContinueStmt | ExprStmt;

export type BindPattern =
  | { kind: "name"; name: Ident; pos: Pos }
  | { kind: "wildcard"; pos: Pos }
  | { kind: "tuple"; elems: BindPattern[]; pos: Pos };

export interface LetStmt extends Node {
  kind: "let" | "var";
  pattern: BindPattern;
  type: TypeExpr | null;
  init: Expr;
}

export interface AssignStmt extends Node {
  kind: "assign";
  /** An IdentExpr, a FieldExpr whose base is an IdentExpr, or an IndexExpr whose base is an IdentExpr or another IndexExpr. */
  target: Expr;
  value: Expr;
}

export interface IfStmt extends Node {
  kind: "if";
  cond: Expr;
  then: Block;
  else: Block | IfStmt | null;
}

export interface WhileStmt extends Node {
  kind: "while";
  cond: Expr;
  body: Block;
}

export interface ForStmt extends Node {
  kind: "for";
  pattern: BindPattern;
  iterable: Expr;
  body: Block;
}

export function isIfStmt(s: Stmt | Block): s is IfStmt {
  return (s as IfStmt).kind === "if" && "cond" in s;
}

export interface NestedFnStmt extends Node {
  kind: "nested_fn";
  decl: FnDecl;
}

export interface ReturnStmt extends Node {
  kind: "return";
  value: Expr | null;
}

export interface BreakStmt extends Node {
  kind: "break";
}

export interface ContinueStmt extends Node {
  kind: "continue";
}

export interface ExprStmt extends Node {
  kind: "expr_stmt";
  expr: Expr;
}

export type Expr =
  | IntLit
  | FloatLit
  | BoolLit
  | StringLit
  | IdentExpr
  | CallExpr
  | MethodCallExpr
  | UnaryExpr
  | BinaryExpr
  | StructLit
  | FieldExpr
  | VariantExpr
  | MatchExpr
  | ListLit
  | IndexExpr
  | IfExpr
  | InterpExpr
  | TryExpr
  | TupleExpr
  | FnExpr;

export interface IntLit extends Node {
  kind: "int";
  value: bigint;
  text: string;
}

export interface FloatLit extends Node {
  kind: "float";
  value: number;
  text: string;
}

export interface BoolLit extends Node {
  kind: "bool";
  value: boolean;
}

export interface StringLit extends Node {
  kind: "string";
  value: string;
}

export interface IdentExpr extends Node {
  kind: "ident";
  name: string;
  /** Explicit type arguments, for example `map::<Int, Int>` or `map<Int>`. */
  typeArgs?: TypeExpr[];
}

export interface CallExpr extends Node {
  kind: "call";
  callee: string;
  /** Explicit type arguments on a direct generic call, for example `first::<Int>(xs)`. */
  typeArgs?: TypeExpr[];
  /** Present when the callee is an arbitrary expression, for example `fs[0](x)`. */
  calleeExpr?: Expr;
  args: Expr[];
  calleePos: Pos;
  calleeEndCol?: number;
}

export interface MethodCallExpr extends Node {
  kind: "method_call";
  base: Expr;
  method: Ident;
  args: Expr[];
}

export type UnaryOp = "-" | "!";

export interface UnaryExpr extends Node {
  kind: "unary";
  op: UnaryOp;
  operand: Expr;
}

export type BinaryOp = "+" | "-" | "*" | "/" | "%" | "<" | "<=" | ">" | ">=" | "==" | "!=" | "&&" | "||";

export interface BinaryExpr extends Node {
  kind: "binary";
  op: BinaryOp;
  left: Expr;
  right: Expr;
  opPos: Pos;
}

export interface FieldInit {
  name: Ident;
  value: Expr;
}

export interface StructLit extends Node {
  kind: "struct_lit";
  structName: string;
  namePos: Pos;
  fields: FieldInit[];
}

export interface FieldExpr extends Node {
  kind: "field";
  base: Expr;
  field: Ident;
}

export interface VariantExpr extends Node {
  kind: "variant";
  enumName: string;
  enumPos: Pos;
  variant: Ident;
  args: Expr[];
  /** True when the source wrote `alias::fn(...)` with an argument list. */
  called?: boolean;
}

export type Pattern =
  | { kind: "wildcard"; pos: Pos }
  | { kind: "binding"; name: Ident; pos: Pos }
  | {
      kind: "variant";
      /** Null for an unqualified nested variant pattern resolved from the field type. */
      enumName: Ident | null;
      variant: Ident;
      fields: Pattern[];
      pos: Pos;
    };

export interface MatchArm {
  pattern: Pattern;
  guard?: Expr;
  body: Expr;
  pos: Pos;
}

export interface MatchExpr extends Node {
  kind: "match";
  scrutinee: Expr;
  arms: MatchArm[];
  closeOffset?: number;
}

export interface ListLit extends Node {
  kind: "list";
  elems: Expr[];
}

export interface IndexExpr extends Node {
  kind: "index";
  base: Expr;
  index: Expr;
}

export interface IfExpr extends Node {
  kind: "if_expr";
  cond: Expr;
  thenExpr: Expr;
  elseExpr: Expr;
}

export interface InterpExpr extends Node {
  kind: "interp";
  parts: (string | Expr)[];
}

/** Tuple construction: `(a, b, ...)` with at least two elements. */
export interface TupleExpr extends Node {
  kind: "tuple";
  elems: Expr[];
}

/** Anonymous function expression `fn (x: Int) -> Int { ... }`. */
export interface FnExpr extends Node {
  kind: "fn_expr";
  params: Param[];
  returnType: TypeExpr | null;
  body: Block;
}

/** Postfix error propagation: `expr?` (v0.15). */
export interface TryExpr extends Node {
  kind: "try";
  expr: Expr;
}
