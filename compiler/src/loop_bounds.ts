// Loop bounds-check elimination (v0.23).
//
// Marks `list[i]` as unchecked only when the compiler can prove all of:
//   - an enclosing while loop has condition exactly `i < len(list)`;
//   - `i` is a mutable Int declared in the same block with initial value 0;
//   - the body changes `i` only in its final statement `i = i + 1`;
//   - the body never reassigns, shadows or otherwise uses `list` in a way
//     that can change its length or alias it.
// Every other index keeps its normal runtime bounds check.

import type { IrBlock, IrExpr, IrModule, IrStmt } from "./ir.ts";

function isZero(e: IrExpr): boolean {
  return e.kind === "int" && e.value === 0n;
}

function isOne(e: IrExpr): boolean {
  return e.kind === "int" && e.value === 1n;
}

function isVar(e: IrExpr, name: string): boolean {
  return e.kind === "var" && e.name === name;
}

function isLenOf(e: IrExpr, listName: string): boolean {
  return (
    e.kind === "builtin" &&
    e.name === "len" &&
    e.args.length === 1 &&
    isVar(e.args[0]!, listName)
  );
}

interface LoopCond {
  indexName: string;
  lists: Set<string>;
}

/** Match `i < len(a)` or a `&&` chain of such bounds that share the same index. */
function parseLoopCond(e: IrExpr): LoopCond | null {
  if (e.kind === "binary" && e.op === "&&") {
    const left = parseLoopCond(e.left);
    const right = parseLoopCond(e.right);
    if (!left || !right || left.indexName !== right.indexName) return null;
    return { indexName: left.indexName, lists: new Set([...left.lists, ...right.lists]) };
  }
  if (e.kind !== "binary" || e.op !== "<") return null;
  if (e.left.kind !== "var" || e.right.kind !== "builtin" || e.right.name !== "len") return null;
  if (e.right.args.length !== 1 || e.right.args[0]!.kind !== "var") return null;
  return { indexName: e.left.name, lists: new Set([e.right.args[0]!.name]) };
}

function isIncrementOf(e: IrExpr, name: string): boolean {
  if (e.kind !== "binary" || e.op !== "+") return false;
  if (isVar(e.left, name) && isOne(e.right)) return true;
  if (isVar(e.right, name) && isOne(e.left)) return true;
  return false;
}

/** Visit every child expression of an expression (not the expression itself). */
function eachExpr(e: IrExpr, fn: (child: IrExpr) => void): void {
  switch (e.kind) {
    case "int":
    case "float":
    case "bool":
    case "string":
    case "var":
      return;
    case "call":
    case "variant":
    case "builtin":
    case "web":
    case "io":
      for (const a of e.args) fn(a);
      return;
    case "print":
      fn(e.arg);
      return;
    case "unary":
      fn(e.operand);
      return;
    case "binary":
      fn(e.left);
      fn(e.right);
      return;
    case "struct_lit":
      for (const f of e.fields) fn(f.value);
      return;
    case "field":
      fn(e.base);
      return;
    case "match":
      fn(e.scrutinee);
      for (const arm of e.arms) {
        if (arm.guard) fn(arm.guard);
        fn(arm.body);
      }
      return;
    case "list":
      for (const el of e.elems) fn(el);
      return;
    case "index":
      fn(e.base);
      fn(e.index);
      return;
    case "if_expr":
      fn(e.cond);
      fn(e.thenExpr);
      fn(e.elseExpr);
      return;
    case "push":
      fn(e.list);
      fn(e.value);
      return;
    case "closure":
      for (const cap of e.captures) fn(cap.value);
      return;
    case "call_fn":
      fn(e.callee);
      for (const a of e.args) fn(a);
      return;
    case "map":
    case "filter":
      fn(e.list);
      fn(e.fn);
      return;
    case "fold":
      fn(e.list);
      fn(e.init);
      fn(e.fn);
      return;
    case "try":
      fn(e.expr);
      return;
    case "collection":
      if (e.base) fn(e.base);
      for (const a of e.args) fn(a);
      return;
  }
}

type ExprTest = (e: IrExpr) => boolean;

function exprAny(e: IrExpr, test: ExprTest): boolean {
  if (test(e)) return true;
  let found = false;
  eachExpr(e, (child) => {
    if (!found && exprAny(child, test)) found = true;
  });
  return found;
}

function stmtAny(s: IrStmt, test: ExprTest): boolean {
  switch (s.kind) {
    case "let":
      return exprAny(s.init, test);
    case "assign":
      return exprAny(s.value, test);
    case "field_assign":
      return exprAny(s.target, test) || exprAny(s.value, test);
    case "if":
      return (
        exprAny(s.cond, test) ||
        blockAny(s.then, test) ||
        (s.else !== null && blockAny(s.else, test))
      );
    case "while":
      return exprAny(s.cond, test) || blockAny(s.body, test);
    case "for":
      return exprAny(s.iterable, test) || blockAny(s.body, test);
    case "return":
      return s.value !== null && exprAny(s.value, test);
    case "break":
    case "continue":
      return false;
    case "expr":
      return exprAny(s.expr, test);
  }
}

function blockAny(b: IrBlock, test: ExprTest): boolean {
  return b.stmts.some((s) => stmtAny(s, test));
}

/** True when a statement assigns, declares or shadows `name` (reads are fine). */
function stmtWritesVar(s: IrStmt, name: string): boolean {
  switch (s.kind) {
    case "let":
      return s.name === name;
    case "for":
      return s.varName === name || blockWritesVar(s.body, name);
    case "assign":
      return s.name === name;
    case "field_assign":
      return false;
    case "if":
      return blockWritesVar(s.then, name) || (s.else !== null && blockWritesVar(s.else, name));
    case "while":
      return blockWritesVar(s.body, name);
    case "return":
    case "break":
    case "continue":
    case "expr":
      return false;
  }
}

function blockWritesVar(b: IrBlock, name: string): boolean {
  return b.stmts.some((s) => stmtWritesVar(s, name));
}

/** Check all uses of the list variables in the loop body are safe reads. */
function listUseIsReadOnly(s: IrStmt, listNames: Set<string>): boolean {
  const checkExpr = (e: IrExpr): boolean => {
    if (e.kind === "index" && e.base.kind === "var" && listNames.has(e.base.name)) {
      // Reading one element does not change the list. The index expression
      // still must not touch any protected list variable.
      return checkExpr(e.index);
    }
    if (e.kind === "builtin" && e.name === "len" && e.args.length === 1) {
      const arg = e.args[0]!;
      if (arg.kind === "var" && listNames.has(arg.name)) return true;
    }
    if (e.kind === "var" && listNames.has(e.name)) return false;
    let ok = true;
    eachExpr(e, (child) => {
      if (ok && !checkExpr(child)) ok = false;
    });
    return ok;
  };
  switch (s.kind) {
    case "let":
      return !listNames.has(s.name) && checkExpr(s.init);
    case "for":
      return !listNames.has(s.varName) && checkExpr(s.iterable) && blockListReadOnly(s.body, listNames);
    case "assign":
      if (listNames.has(s.name)) return false;
      return checkExpr(s.value);
    case "field_assign":
      if (s.target.kind === "var" && listNames.has(s.target.name)) return false;
      return checkExpr(s.target) && checkExpr(s.value);
    case "if":
      return (
        checkExpr(s.cond) &&
        blockListReadOnly(s.then, listNames) &&
        (s.else === null || blockListReadOnly(s.else, listNames))
      );
    case "while":
      return checkExpr(s.cond) && blockListReadOnly(s.body, listNames);
    case "return":
      return s.value === null || checkExpr(s.value);
    case "break":
    case "continue":
      return true;
    case "expr":
      return checkExpr(s.expr);
  }
}

function blockListReadOnly(b: IrBlock, listNames: Set<string>): boolean {
  return b.stmts.every((s) => listUseIsReadOnly(s, listNames));
}

/** True when the block declares or shadows `name` anywhere. */
function blockDeclaresAny(b: IrBlock, names: Set<string>): boolean {
  const walkStmt = (s: IrStmt): boolean => {
    switch (s.kind) {
      case "let":
        return names.has(s.name);
      case "for":
        return names.has(s.varName) || blockDeclaresAny(s.body, names);
      case "if":
        return blockDeclaresAny(s.then, names) || (s.else !== null && blockDeclaresAny(s.else, names));
      case "while":
        return blockDeclaresAny(s.body, names);
      default:
        return false;
    }
  };
  return b.stmts.some(walkStmt);
}

function markIndexesInBlock(b: IrBlock, listNames: Set<string>, indexName: string): void {
  const markExpr = (e: IrExpr): void => {
    if (e.kind === "index" && e.base.kind === "var" && listNames.has(e.base.name) && isVar(e.index, indexName)) {
      e.unchecked = true;
    }
    eachExpr(e, markExpr);
  };
  const walkStmt = (s: IrStmt): void => {
    switch (s.kind) {
      case "let":
        markExpr(s.init);
        return;
      case "assign":
        markExpr(s.value);
        return;
      case "field_assign":
        markExpr(s.target);
        markExpr(s.value);
        return;
      case "if":
        markExpr(s.cond);
        markIndexesInBlock(s.then, listNames, indexName);
        if (s.else) markIndexesInBlock(s.else, listNames, indexName);
        return;
      case "while":
        markExpr(s.cond);
        markIndexesInBlock(s.body, listNames, indexName);
        return;
      case "for":
        markExpr(s.iterable);
        markIndexesInBlock(s.body, listNames, indexName);
        return;
      case "return":
        if (s.value) markExpr(s.value);
        return;
      case "break":
      case "continue":
        return;
      case "expr":
        markExpr(s.expr);
        return;
    }
  };
  for (const s of b.stmts) walkStmt(s);
}

function optimizeBlock(b: IrBlock): void {
  for (let k = 0; k < b.stmts.length; k++) {
    const s = b.stmts[k]!;
    if (s.kind === "while") {
      optimizeWhile(b, k, s);
    }
    optimizeNested(s);
  }
}

function optimizeNested(s: IrStmt): void {
  if (s.kind === "if") {
    optimizeBlock(s.then);
    if (s.else) optimizeBlock(s.else);
  } else if (s.kind === "while" || s.kind === "for") {
    optimizeBlock(s.body);
  }
}

function optimizeWhile(b: IrBlock, loopAt: number, loop: Extract<IrStmt, { kind: "while" }>): void {
  const cond = parseLoopCond(loop.cond);
  if (!cond) return;
  const indexName = cond.indexName;
  const listNames = cond.lists;

  // Find the nearest declaration of the index before this loop in the same block.
  let declAt = -1;
  for (let j = loopAt - 1; j >= 0; j--) {
    const prev = b.stmts[j]!;
    if (prev.kind === "let" && prev.name === indexName) {
      declAt = j;
      break;
    }
    if (stmtWritesVar(prev, indexName)) return;
  }
  if (declAt < 0) return;
  const decl = b.stmts[declAt]!;
  if (decl.kind !== "let" || !decl.mutable || decl.type !== "Int" || !isZero(decl.init)) return;
  if (listNames.has(decl.name)) return;

  // Every statement between the declaration and the loop must leave the index at 0.
  for (let j = declAt + 1; j < loopAt; j++) {
    if (stmtWritesVar(b.stmts[j]!, indexName)) return;
  }

  const body = loop.body;
  if (body.stmts.length === 0) return;
  const last = body.stmts[body.stmts.length - 1]!;
  if (last.kind !== "assign" || last.name !== indexName || !isIncrementOf(last.value, indexName)) return;

  // No other assignment, declaration or shadowing of the index in the body.
  for (let j = 0; j < body.stmts.length - 1; j++) {
    if (stmtWritesVar(body.stmts[j]!, indexName)) return;
  }
  if (blockDeclaresAny(body, new Set([indexName, ...listNames]))) return;
  if (!blockListReadOnly(body, listNames)) return;

  markIndexesInBlock(body, listNames, indexName);
}

export function markLoopBounds(ir: IrModule): void {
  for (const fn of ir.functions) optimizeBlock(fn.body);
}
