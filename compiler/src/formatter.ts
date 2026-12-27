// Velith formatter (v0.8): a deterministic, idempotent source formatter.
// Rules are written in docs/spec/07-toolchain.md and DECISIONS.md (D-0028).
//
// Style summary:
// - 4 spaces per level; no tabs; LF newlines; one blank line between top-level items.
// - Imports stay at the top, one per line, no blank line between them.
// - Braces on the same line as the header; `else` follows `}` on one line.
// - Spaces around binary operators, `=`, `->`, `=>`, after `,` and after `:`.
// - No spaces inside `()`, `[]`, `<>`, or around `::` and `.`.
// - Trailing commas in every multiline list, argument list, parameter list,
//   struct, enum and match.
// - Width target is 100 columns. Long containers break one item per line;
//   long binary chains break after the operator with one extra indent level.
// - Comments keep their exact text. A comment on its own line stays with the
//   next item or statement; a trailing comment stays on the previous line.

import type {
  BindPattern,
  FnExpr,
  Block,
  EnumDecl,
  Expr,
  FieldDecl,
  FnDecl,
  IfStmt,
  ImportDecl,
  Item,
  MatchArm,
  MatchExpr,
  Pattern,
  Stmt,
  StructDecl,
  TypeExpr,
  VariantDecl,
  ProofDecl, ProofBlockItem, ProofFormula, ProofTerm,
} from "./ast.ts";
import { parseProgram } from "./parser.ts";

export const MAX_WIDTH = 100;

function indent(level: number): string {
  return " ".repeat(level * 4);
}

interface Comment {
  text: string;
  line: number;
  offset: number;
  trailing: boolean;
}

/** Collect comments with their source positions. Strings are skipped. */
export function collectComments(source: string): Comment[] {
  const comments: Comment[] = [];
  const n = source.length;
  let line = 1;
  let i = 0;
  const trailingAt = (start: number): boolean => {
    let j = start - 1;
    while (j >= 0 && (source[j] === " " || source[j] === "\t" || source[j] === "\r")) j--;
    return j >= 0 && source[j] !== "\n";
  };
  const countLines = (text: string): void => {
    for (let k = 0; k < text.length; k++) if (text[k] === "\n") line++;
  };
  while (i < n) {
    const ch = source[i]!;
    if (ch === '"') {
      i++;
      while (i < n) {
        const c = source[i]!;
        if (c === "\\") {
          i += 2;
          continue;
        }
        if (c === '"' || c === "\n") {
          if (c === '"') i++;
          break;
        }
        i++;
      }
      continue;
    }
    if (ch === "/" && source[i + 1] === "/") {
      const start = i;
      const startLine = line;
      while (i < n && source[i] !== "\n") i++;
      comments.push({ text: source.slice(start, i), line: startLine, offset: start, trailing: trailingAt(start) });
      continue;
    }
    if (ch === "/" && source[i + 1] === "*") {
      const start = i;
      const startLine = line;
      i += 2;
      while (i < n && !(source[i] === "*" && source[i + 1] === "/")) i++;
      if (i < n) i += 2;
      const text = source.slice(start, i);
      comments.push({ text, line: startLine, offset: start, trailing: trailingAt(start) });
      countLines(text);
      continue;
    }
    if (ch === "\n") line++;
    i++;
  }
  return comments;
}

function escapeStringText(s: string): string {
  let out = "";
  for (const ch of s) {
    switch (ch) {
      case "\\":
        out += "\\\\";
        break;
      case '"':
        out += '\\"';
        break;
      case "\n":
        out += "\\n";
        break;
      case "\t":
        out += "\\t";
        break;
      case "\r":
        out += "\\r";
        break;
      case "\0":
        out += "\\0";
        break;
      case "{":
        out += "\\{";
        break;
      case "}":
        out += "\\}";
        break;
      default:
        out += ch;
        break;
    }
  }
  return out;
}

function binaryPrec(op: string): number {
  switch (op) {
    case "||":
      return 1;
    case "&&":
      return 2;
    case "==":
    case "!=":
      return 3;
    case "<":
    case "<=":
    case ">":
    case ">=":
      return 4;
    case "+":
    case "-":
      return 5;
    default:
      return 6;
  }
}

type Side = "none" | "left" | "right";

function parenthesize(text: string, wrap: boolean): string {
  return wrap ? `(${text})` : text;
}

function formatTypeArgs(args: TypeExpr[] | undefined): string {
  return args && args.length > 0 ? `::<${args.map(formatType).join(", ")}>` : "";
}

function formatType(t: TypeExpr): string {
  if (t.name === "fn") return `fn(${t.args.map(formatType).join(", ")}) -> ${t.fnReturn ? formatType(t.fnReturn) : "Unit"}`;
  if (t.name === "__tuple__") return `(${t.args.map(formatType).join(", ")})`;
  return t.args.length === 0 ? t.name : `${t.name}<${t.args.map(formatType).join(", ")}>`;
}

function formatBindPattern(p: BindPattern): string {
  if (p.kind === "name") return p.name.name;
  if (p.kind === "wildcard") return "_";
  return `(${p.elems.map(formatBindPattern).join(", ")})`;
}

function formatPattern(p: Pattern): string {
  if (p.kind === "wildcard") return "_";
  if (p.kind === "binding") return p.name.name;
  const base = `${p.enumName ? `${p.enumName.name}::` : ""}${p.variant.name}`;
  if (p.fields.length === 0) return base;
  return `${base}(${p.fields.map(formatPattern).join(", ")})`;
}

/**
 * Flat single-line form of an expression, or null when it must be multiline
 * (a match expression) or cannot be printed flat.
 */
function flatExpr(e: Expr, parentPrec = 0, side: Side = "none", noStructLit = false): string | null {
  switch (e.kind) {
    case "int":
    case "float":
      return e.text;
    case "bool":
      return e.value ? "true" : "false";
    case "string":
      return `"${escapeStringText(e.value)}"`;
    case "ident":
      return `${e.name}${formatTypeArgs(e.typeArgs)}`;
    case "method_call": {
      const base = flatExpr(e.base, 7, "none", noStructLit);
      if (base === null) return null;
      const args = e.args.map((a) => flatExpr(a, 0, "none", false));
      if (args.some((a) => a === null)) return null;
      return `${base}.${e.method.name}(${args.join(", ")})`;
    }
    case "interp": {
      let out = '"';
      for (const part of e.parts) {
        if (typeof part === "string") {
          out += escapeStringText(part);
        } else {
          const inner = flatExpr(part, 0, "none", false);
          if (inner === null) return null;
          out += `{${inner}}`;
        }
      }
      return out + '"';
    }
    case "unary": {
      const operand = flatExpr(e.operand, 7, "none", noStructLit);
      if (operand === null) return null;
      const wrap = parentPrec > 7;
      return parenthesize(`${e.op}${operand}`, wrap);
    }
    case "binary": {
      const prec = binaryPrec(e.op);
      const left = flatExpr(e.left, prec, "left", noStructLit);
      const right = flatExpr(e.right, prec, "right", noStructLit);
      if (left === null || right === null) return null;
      const wrap = prec < parentPrec || (side === "right" && prec === parentPrec);
      return parenthesize(`${left} ${e.op} ${right}`, wrap);
    }
    case "call": {
      const args: string[] = [];
      for (const a of e.args) {
        const s = flatExpr(a, 0, "none", false);
        if (s === null) return null;
        args.push(s);
      }
      let callee = `${e.callee}${formatTypeArgs(e.typeArgs)}`;
      if (e.calleeExpr) {
        const cs = flatExpr(e.calleeExpr, 8, "none", false);
        if (cs === null) return null;
        callee = cs;
      }
      const wrap = parentPrec > 8;
      return parenthesize(`${callee}(${args.join(", ")})`, wrap);
    }
    case "variant": {
      const base = `${e.enumName}::${e.variant.name}`;
      if (e.args.length === 0) {
        if ((e.enumName === "Map" || e.enumName === "Set") && e.variant.name === "new") {
          return parenthesize(`${base}()`, parentPrec > 8);
        }
        const wrap = parentPrec > 9;
        return parenthesize(base, wrap);
      }
      const args: string[] = [];
      for (const a of e.args) {
        const s = flatExpr(a, 0, "none", false);
        if (s === null) return null;
        args.push(s);
      }
      const wrap = parentPrec > 8;
      return parenthesize(`${base}(${args.join(", ")})`, wrap);
    }
    case "field": {
      const base = flatExpr(e.base, 8, "none", noStructLit);
      if (base === null) return null;
      return parenthesize(`${base}.${e.field.name}`, parentPrec > 8);
    }
    case "index": {
      const base = flatExpr(e.base, 8, "none", noStructLit);
      const idx = flatExpr(e.index, 0, "none", false);
      if (base === null || idx === null) return null;
      return parenthesize(`${base}[${idx}]`, parentPrec > 8);
    }
    case "try": {
      const inner = flatExpr(e.expr, 8, "none", noStructLit);
      if (inner === null) return null;
      return parenthesize(`${inner}?`, parentPrec > 8);
    }
    case "struct_lit": {
      const fields: string[] = [];
      for (const f of e.fields) {
        const v = flatExpr(f.value, 0, "none", false);
        if (v === null) return null;
        fields.push(`${f.name.name}: ${v}`);
      }
      const body = fields.length === 0 ? `${e.structName} {}` : `${e.structName} { ${fields.join(", ")} }`;
      const wrap = noStructLit || parentPrec > 9;
      return parenthesize(body, wrap);
    }
    case "list": {
      const elems: string[] = [];
      for (const el of e.elems) {
        const s = flatExpr(el, 0, "none", false);
        if (s === null) return null;
        elems.push(s);
      }
      return parenthesize(`[${elems.join(", ")}]`, parentPrec > 9);
    }
    case "if_expr": {
      const cond = flatExpr(e.cond, 0, "none", true);
      const thenExpr = flatExpr(e.thenExpr, 0, "none", false);
      const elseExpr = flatExpr(e.elseExpr, 0, "none", false);
      if (cond === null || thenExpr === null || elseExpr === null) return null;
      const base = `if ${cond} { ${thenExpr} } else { ${elseExpr} }`;
      return parenthesize(base, parentPrec > 0);
    }
    case "tuple": {
      const elems: string[] = [];
      for (const el of e.elems) {
        const s = flatExpr(el, 0, "none", false);
        if (s === null) return null;
        elems.push(s);
      }
      return parenthesize(`(${elems.join(", ")})`, parentPrec > 9);
    }
    case "fn_expr": {
      if (e.body.stmts.length !== 1 || e.body.stmts[0]!.kind !== "expr_stmt") return null;
      const body = flatExpr((e.body.stmts[0] as Extract<Stmt, { kind: "expr_stmt" }>).expr, 0, "none", false);
      if (body === null) return null;
      const params = e.params.map((p) => `${p.name.name}: ${formatType(p.type)}`).join(", ");
      const ret = e.returnType ? ` -> ${formatType(e.returnType)}` : "";
      return parenthesize(`fn (${params})${ret} { ${body} }`, parentPrec > 9);
    }
    case "match":
      return null;
  }
}

class Formatter {
  private source: string;
  private comments: Comment[];
  private ci = 0;
  private out: string[] = [];

  constructor(file: string, source: string) {
    this.source = source;
    void file;
    this.comments = collectComments(source);
  }

  format(program: ReturnType<typeof parseProgram>): string {
    let printedAny = false;
    for (const imp of program.imports) {
      this.flushCommentsBefore(imp.pos.offset, 0);
      this.out.push(this.importText(imp));
      printedAny = true;
    }
    for (const item of program.items) {
      if (printedAny) {
        this.flushTrailingBefore(item.pos.offset, 0);
        this.ensureBlank();
      }
      this.flushCommentsBefore(item.pos.offset, 0);
      this.printItem(item, 0);
      printedAny = true;
    }
    this.flushRemaining(0);
    while (this.out.length > 0 && this.out[this.out.length - 1] === "") this.out.pop();
    if (this.out.length === 0) return "";
    return this.out.join("\n") + "\n";
  }

  private importText(imp: ImportDecl): string {
    return `import ${imp.module.name}${imp.alias ? ` as ${imp.alias.name}` : ""}`;
  }

  private ensureBlank(): void {
    if (this.out.length > 0 && this.out[this.out.length - 1] !== "") this.out.push("");
  }

  private emitComment(c: Comment, level: number): void {
    if (c.trailing && !c.text.includes("\n") && this.out.length > 0 && this.out[this.out.length - 1]!.trim() !== "") {
      this.out[this.out.length - 1] += ` ${c.text}`;
      return;
    }
    const pad = indent(level);
    const lines = c.text.split("\n");
    this.out.push(pad + lines[0]);
    for (let k = 1; k < lines.length; k++) this.out.push(lines[k]);
  }

  private flushCommentsBefore(offset: number, level: number): void {
    while (this.ci < this.comments.length && this.comments[this.ci]!.offset < offset) {
      this.emitComment(this.comments[this.ci]!, level);
      this.ci++;
    }
  }

  private flushTrailingBefore(offset: number, level: number): void {
    while (this.ci < this.comments.length && this.comments[this.ci]!.offset < offset && this.comments[this.ci]!.trailing) {
      this.emitComment(this.comments[this.ci]!, level);
      this.ci++;
    }
  }

  private flushRemaining(level: number): void {
    while (this.ci < this.comments.length) {
      this.emitComment(this.comments[this.ci]!, level);
      this.ci++;
    }
  }

  private printItem(item: Item, level: number): void {
    if (item.kind === "fn") this.printFn(item, level);
    else if (item.kind === "struct") this.printStruct(item, level);
    else if (item.kind === "enum") this.printEnum(item, level);
    else this.printProof(item, level);
  }

  private proofTerm(t: ProofTerm): string {
    if (t.kind === "var") return t.name;
    if (t.kind === "nat" || t.kind === "int") return String(t.value);
    if (t.kind === "bool") return t.value ? "true" : "false";
    if (t.kind === "nil") return "nil";
    return `${t.fn}(${t.args.map((a) => this.proofTerm(a)).join(", ")})`;
  }

  private proofFormula(f: ProofFormula, outerPrec = 0): string {
    if (f.kind === "eq") return `${this.proofTerm(f.left)} == ${this.proofTerm(f.right)}`;
    if (f.kind === "and") {
      const text = `${this.proofFormula(f.left, 2)} && ${this.proofFormula(f.right, 2)}`;
      return outerPrec > 2 ? `(${text})` : text;
    }
    if (f.kind === "imp") {
      const text = `${this.proofFormula(f.left, 3)} -> ${this.proofFormula(f.right, 1)}`;
      return outerPrec > 1 ? `(${text})` : text;
    }
    const text = `${f.kind} ${f.name.name}: ${f.typeName}. ${this.proofFormula(f.body, 0)}`;
    return outerPrec > 0 ? `(${text})` : text;
  }

  private printProof(pd: ProofDecl, level: number): void {
    this.out.push(`${indent(level)}proof ${pd.name.name} about ${pd.about.name} {`);
    this.out.push(`${indent(level + 1)}theorem ${this.proofFormula(pd.goal)}`);
    this.printProofItems(pd.steps, level + 1);
    this.flushCommentsBefore(pd.closeOffset ?? Infinity, level + 1);
    this.out.push(`${indent(level)}}`);
  }

  private printProofItems(items: ProofBlockItem[], level: number): void {
    for (const item of items) {
      this.flushCommentsBefore(item.pos.offset, level);
      if (item.kind === "proof_given") {
        this.out.push(`${indent(level)}given ${item.name.name}: ${item.typeName}`);
      } else if (item.kind === "proof_assume") {
        this.out.push(`${indent(level)}assume ${item.name.name}: ${this.proofFormula(item.formula)}`);
      } else {
        let line = `${indent(level)}step ${item.name.name}: ${this.proofFormula(item.formula)} by ${item.rule.name}`;
        if (item.uses.length > 0) line += ` using ${item.uses.map((u) => u.name).join(", ")}`;
        if (item.witness) line += ` with ${this.proofTerm(item.witness)}`;
        if (item.block) {
          this.out.push(line + " {");
          this.printProofItems(item.block, level + 1);
          this.flushCommentsBefore(item.endOffset ?? Infinity, level + 1);
          this.out.push(`${indent(level)}}`);
        } else {
          this.out.push(line);
        }
      }
    }
  }

  private printStruct(st: StructDecl, level: number): void {
    this.out.push(`${indent(level)}${st.pub ? "pub " : ""}struct ${st.name.name} {`);
    for (const f of st.fields) this.printField(f, level + 1);
    this.flushCommentsBefore(st.closeOffset ?? Infinity, level + 1);
    this.out.push(`${indent(level)}}`);
  }

  private printField(f: FieldDecl, level: number): void {
    this.flushCommentsBefore(f.pos.offset, level);
    this.out.push(`${indent(level)}${f.pub ? "pub " : ""}${f.name.name}: ${formatType(f.type)},`);
  }

  private printEnum(en: EnumDecl, level: number): void {
    this.out.push(`${indent(level)}${en.pub ? "pub " : ""}enum ${en.name.name} {`);
    for (const v of en.variants) this.printVariant(v, level + 1);
    this.flushCommentsBefore(en.closeOffset ?? Infinity, level + 1);
    this.out.push(`${indent(level)}}`);
  }

  private printVariant(v: VariantDecl, level: number): void {
    this.flushCommentsBefore(v.pos.offset, level);
    const payload = v.fields.length === 0 ? "" : `(${v.fields.map(formatType).join(", ")})`;
    this.out.push(`${indent(level)}${v.name.name}${payload},`);
  }

  private printFn(fn: FnDecl, level: number): void {
    if (fn.test) this.out.push(`${indent(level)}#[test]`);
    const pubPrefix = fn.pub ? "pub " : "";
    const typeParams = fn.typeParams.length === 0 ? "" : `<${fn.typeParams.map((t) => t.name).join(", ")}>`;
    const ret = fn.returnType ? ` -> ${formatType(fn.returnType)}` : "";
    const recv = fn.receiver ? ` (${fn.receiver.name.name}: ${formatType(fn.receiver.type)})` : "";
    const head = `${pubPrefix}fn${recv} ${fn.name.name}${typeParams}(`;
    const paramsFlat = fn.params.map((p) => `${p.name.name}: ${formatType(p.type)}`).join(", ");
    const flatHeader = `${head}${paramsFlat})${ret} {`;
    if (indent(level).length + flatHeader.length <= MAX_WIDTH || fn.params.length === 0) {
      this.out.push(`${indent(level)}${flatHeader}`);
    } else {
      this.out.push(`${indent(level)}${head}`);
      for (const p of fn.params) {
        this.out.push(`${indent(level + 1)}${p.name.name}: ${formatType(p.type)},`);
      }
      this.out.push(`${indent(level)})${ret} {`);
    }
    this.printBlockContents(fn.body, level);
    this.out.push(`${indent(level)}}`);
  }

  private printBlockContents(block: Block, level: number): void {
    for (const s of block.stmts) {
      this.flushCommentsBefore(s.pos.offset, level + 1);
      this.printStmt(s, level + 1);
    }
    this.flushCommentsBefore(block.endOffset ?? Infinity, level + 1);
  }

  private pushLine(level: number, prefix: string, expr: Expr, parentPrec = 0, side: Side = "none", noStructLit = false): void {
    const pad = indent(level);
    const lines = this.formatExprLines(expr, level, pad.length + prefix.length, parentPrec, side, noStructLit);
    this.out.push(`${pad}${prefix}${lines[0]}`);
    for (let i = 1; i < lines.length; i++) this.out.push(lines[i]!);
  }

  private printStmt(s: Stmt, level: number): void {
    const pad = indent(level);
    switch (s.kind) {
      case "let":
      case "var": {
        const type = s.type ? `: ${formatType(s.type)}` : "";
        this.pushLine(level, `${s.kind} ${formatBindPattern(s.pattern)}${type} = `, s.init);
        return;
      }
      case "assign": {
        const target = flatExpr(s.target);
        this.pushLine(level, `${target ?? ""} = `, s.value);
        return;
      }
      case "if":
        this.printIf(s, level, "if ");
        return;
      case "while": {
        this.pushLine(level, "while ", s.cond, 0, "none", true);
        this.out[this.out.length - 1] += " {";
        this.printBlockContents(s.body, level);
        this.out.push(`${pad}}`);
        return;
      }
      case "for": {
        this.pushLine(level, `for ${formatBindPattern(s.pattern)} in `, s.iterable, 0, "none", true);
        this.out[this.out.length - 1] += " {";
        this.printBlockContents(s.body, level);
        this.out.push(`${pad}}`);
        return;
      }
      case "nested_fn":
        this.printFn(s.decl, level);
        return;
      case "return":
        if (s.value === null) this.out.push(`${pad}return`);
        else this.pushLine(level, "return ", s.value);
        return;
      case "break":
        this.out.push(`${pad}break`);
        return;
      case "continue":
        this.out.push(`${pad}continue`);
        return;
      case "expr_stmt":
        this.pushLine(level, "", s.expr);
        return;
    }
  }

  private printIf(s: IfStmt, level: number, startPrefix: string): void {
    const pad = indent(level);
    const condPadLen = pad.length + startPrefix.length;
    const condLines = this.formatExprLines(s.cond, level, condPadLen, 0, "none", true);
    this.out.push(`${pad}${startPrefix}${condLines[0]}`);
    for (let i = 1; i < condLines.length; i++) this.out.push(condLines[i]!);
    this.out[this.out.length - 1] += " {";
    this.printBlockContents(s.then, level);
    if (s.else === null) {
      this.out.push(`${pad}}`);
      return;
    }
    if ("kind" in s.else && s.else.kind === "if") {
      this.printIf(s.else, level, "} else if ");
      return;
    }
    this.out.push(`${pad}} else {`);
    this.printBlockContents(s.else as Block, level);
    this.out.push(`${pad}}`);
  }

  /** Format an expression. Returned lines: first has no indent, later lines are fully indented. */
  private formatExprLines(
    e: Expr,
    level: number,
    firstPrefixLen: number,
    parentPrec: number,
    side: Side,
    noStructLit: boolean,
  ): string[] {
    const flat = flatExpr(e, parentPrec, side, noStructLit);
    if (flat !== null && firstPrefixLen + flat.length <= MAX_WIDTH) return [flat];

    if (e.kind === "binary") {
      const prec = binaryPrec(e.op);
      const needsParen = prec < parentPrec || (side === "right" && prec === parentPrec);
      if (!needsParen) {
        const left = this.formatExprLines(e.left, level, firstPrefixLen, prec, "left", noStructLit);
        left[left.length - 1] += ` ${e.op}`;
        const contPad = indent(level + 1);
        const right = this.formatExprLines(e.right, level + 1, contPad.length, prec, "right", noStructLit);
        right[0] = contPad + right[0];
        return left.concat(right);
      }
    }

    switch (e.kind) {
      case "match":
        return this.formatMatch(e, level);
      case "fn_expr":
        return this.formatFnExpr(e, level);
      case "tuple": {
        if (flat !== null && parentPrec > 9) return [flat];
        const pad = indent(level);
        const itemPad = indent(level + 1);
        const lines = ["("];
        for (const el of e.elems) {
          const elLines = this.formatExprLines(el, level + 1, itemPad.length, 0, "none", false);
          elLines[0] = itemPad + elLines[0];
          elLines[elLines.length - 1] += ",";
          lines.push(...elLines);
        }
        lines.push(`${pad})`);
        return lines;
      }
      case "if_expr": {
        if (flat !== null && parentPrec > 0) return [flat];
        return this.formatIfExpr(e, level, firstPrefixLen);
      }
      case "call": {
        const callCallee = e.calleeExpr ? flatExpr(e.calleeExpr, 8, "none", false) ?? e.callee : `${e.callee}${formatTypeArgs(e.typeArgs)}`;
        if (e.args.length === 0) return [flat ?? `${callCallee}()`];
        if (flat !== null && parentPrec > 8) return [flat];
        const pad = indent(level);
        const argPad = indent(level + 1);
        const lines = [`${callCallee}(`];
        for (const a of e.args) {
          const argLines = this.formatExprLines(a, level + 1, argPad.length, 0, "none", false);
          argLines[0] = argPad + argLines[0];
          argLines[argLines.length - 1] += ",";
          lines.push(...argLines);
        }
        lines.push(`${pad})`);
        return lines;
      }
      case "method_call": {
        if (e.args.length === 0) {
          if (flat !== null) return [flat];
          const baseOnly = this.formatExprLines(e.base, level, firstPrefixLen, 8, "none", noStructLit);
          baseOnly[baseOnly.length - 1] += `.${e.method.name}()`;
          return baseOnly;
        }
        if (flat !== null && parentPrec > 8) return [flat];
        const baseLines = this.formatExprLines(e.base, level, firstPrefixLen, 8, "none", noStructLit);
        baseLines[baseLines.length - 1] += `.${e.method.name}(`;
        const argPad = indent(level + 1);
        for (const a of e.args) {
          const argLines = this.formatExprLines(a, level + 1, argPad.length, 0, "none", false);
          argLines[0] = argPad + argLines[0];
          argLines[argLines.length - 1] += ",";
          baseLines.push(...argLines);
        }
        baseLines.push(`${indent(level)})`);
        return baseLines;
      }
      case "variant": {
        if (e.args.length === 0) {
          if ((e.enumName === "Map" || e.enumName === "Set") && e.variant.name === "new") {
            return [flat ?? `${e.enumName}::new()`];
          }
          return [flat ?? `${e.enumName}::${e.variant.name}`];
        }
        if (flat !== null && parentPrec > 8) return [flat];
        const pad = indent(level);
        const argPad = indent(level + 1);
        const lines = [`${e.enumName}::${e.variant.name}(`];
        for (const a of e.args) {
          const argLines = this.formatExprLines(a, level + 1, argPad.length, 0, "none", false);
          argLines[0] = argPad + argLines[0];
          argLines[argLines.length - 1] += ",";
          lines.push(...argLines);
        }
        lines.push(`${pad})`);
        return lines;
      }
      case "list": {
        if (e.elems.length === 0) return [flat ?? "[]"];
        if (flat !== null && (noStructLit || parentPrec > 9)) return [flat];
        const pad = indent(level);
        const itemPad = indent(level + 1);
        const lines = ["["];
        for (const el of e.elems) {
          const elLines = this.formatExprLines(el, level + 1, itemPad.length, 0, "none", false);
          elLines[0] = itemPad + elLines[0];
          elLines[elLines.length - 1] += ",";
          lines.push(...elLines);
        }
        lines.push(`${pad}]`);
        return lines;
      }
      case "struct_lit": {
        if (e.fields.length === 0) return [flat ?? `${e.structName} {}`];
        if (flat !== null && (noStructLit || parentPrec > 9)) return [flat];
        const pad = indent(level);
        const itemPad = indent(level + 1);
        const lines = [`${e.structName} {`];
        for (const f of e.fields) {
          const prefix = `${f.name.name}: `;
          const valLines = this.formatExprLines(f.value, level + 1, itemPad.length + prefix.length, 0, "none", false);
          valLines[0] = `${itemPad}${prefix}${valLines[0]}`;
          valLines[valLines.length - 1] += ",";
          lines.push(...valLines);
        }
        lines.push(`${pad}}`);
        return lines;
      }
      case "field": {
        if (flat !== null) return [flat];
        const base = this.formatExprLines(e.base, level, firstPrefixLen, 8, "none", noStructLit);
        base[base.length - 1] += `.${e.field.name}`;
        return base;
      }
      case "index": {
        if (flat !== null) return [flat];
        const base = this.formatExprLines(e.base, level, firstPrefixLen, 8, "none", noStructLit);
        const idx = flatExpr(e.index, 0, "none", false) ?? "";
        base[base.length - 1] += `[${idx}]`;
        return base;
      }
      case "try": {
        const base = this.formatExprLines(e.expr, level, firstPrefixLen, 8, "none", noStructLit);
        base[base.length - 1] += "?";
        return base;
      }
      case "unary": {
        if (flat !== null) return [flat];
        const operand = this.formatExprLines(e.operand, level, firstPrefixLen + e.op.length, 7, "none", noStructLit);
        operand[0] = `${e.op}${operand[0]}`;
        return operand;
      }
      case "binary":
        // Parentheses are needed around a broken binary expression: keep it flat.
        return [flat ?? ""];
      default:
        return [flat ?? ""];
    }
  }

  private formatMatch(e: MatchExpr, level: number): string[] {
    const pad = indent(level);
    const condFlat = flatExpr(e.scrutinee, 0, "none", true);
    const lines: string[] = [];
    if (condFlat !== null && pad.length + 7 + condFlat.length <= MAX_WIDTH) {
      lines.push(`match ${condFlat} {`);
    } else {
      const condLines = this.formatExprLines(e.scrutinee, level, pad.length + 6, 0, "none", true);
      condLines[0] = `match ${condLines[0]}`;
      condLines[condLines.length - 1] += " {";
      lines.push(...condLines);
    }
    for (const arm of e.arms) lines.push(...this.formatArm(arm, level + 1));
    lines.push(`${pad}}`);
    return lines;
  }

  private formatArm(arm: MatchArm, level: number): string[] {
    const pad = indent(level);
    let guard = "";
    if (arm.guard) {
      const flat = flatExpr(arm.guard, 0, "none", true);
      if (flat !== null) guard = ` if ${flat}`;
      else guard = ` if ${this.formatExprLines(arm.guard, level, pad.length, 0, "none", true).map((l) => l.trim()).join(" ")}`;
    }
    const prefix = `${formatPattern(arm.pattern)}${guard} => `;
    const body = this.formatExprLines(arm.body, level, pad.length + prefix.length, 0, "none", false);
    body[0] = `${pad}${prefix}${body[0]}`;
    body[body.length - 1] += ",";
    return body;
  }

  private formatFnExpr(e: FnExpr, level: number): string[] {
    const pad = indent(level);
    const params = e.params.map((p) => `${p.name.name}: ${formatType(p.type)}`).join(", ");
    const ret = e.returnType ? ` -> ${formatType(e.returnType)}` : "";
    const lines = [`fn (${params})${ret} {`];
    lines.push(...this.formatStmtLines(e.body, level));
    lines.push(`${pad}}`);
    return lines;
  }

  private formatStmtLines(block: Block, level: number): string[] {
    const lines: string[] = [];
    for (const s of block.stmts) {
      const pad = indent(level + 1);
      if (s.kind === "let" || s.kind === "var") {
        const type = s.type ? `: ${formatType(s.type)}` : "";
        const prefix = `${s.kind} ${formatBindPattern(s.pattern)}${type} = `;
        const el = this.formatExprLines(s.init, level + 1, pad.length + prefix.length, 0, "none", false);
        el[0] = pad + prefix + el[0];
        lines.push(...el);
      } else if (s.kind === "return") {
        if (s.value === null) lines.push(`${pad}return`);
        else {
          const el = this.formatExprLines(s.value, level + 1, pad.length + 7, 0, "none", false);
          el[0] = `${pad}return ${el[0]}`;
          lines.push(...el);
        }
      } else if (s.kind === "expr_stmt") {
        const el = this.formatExprLines(s.expr, level + 1, pad.length, 0, "none", false);
        el[0] = pad + el[0];
        lines.push(...el);
      } else if (s.kind === "assign") {
        const target = flatExpr(s.target) ?? "";
        const prefix = `${target} = `;
        const el = this.formatExprLines(s.value, level + 1, pad.length + prefix.length, 0, "none", false);
        el[0] = pad + prefix + el[0];
        lines.push(...el);
      } else if (s.kind === "if") {
        const prefix = "if ";
        const cond = this.formatExprLines(s.cond, level + 1, pad.length + prefix.length, 0, "none", true);
        cond[0] = pad + prefix + cond[0];
        cond[cond.length - 1] += " {";
        lines.push(...cond);
        lines.push(...this.formatStmtLines(s.then, level + 1));
        if (s.else === null) {
          lines.push(`${pad}}`);
        } else {
          lines.push(`${pad}} else {`);
          const elseBlock: Block =
            "stmts" in s.else ? s.else : { stmts: [s.else], pos: s.else.pos };
          lines.push(...this.formatStmtLines(elseBlock, level + 1));
          lines.push(`${pad}}`);
        }
      } else if (s.kind === "while" || s.kind === "for") {
        const head = s.kind === "while" ? "while " : `for ${formatBindPattern(s.pattern)} in `;
        const expr = s.kind === "while" ? s.cond : s.iterable;
        const cond = this.formatExprLines(expr, level + 1, pad.length + head.length, 0, "none", true);
        cond[0] = pad + head + cond[0];
        cond[cond.length - 1] += " {";
        lines.push(...cond);
        lines.push(...this.formatStmtLines(s.body, level + 1));
        lines.push(`${pad}}`);
      } else if (s.kind === "nested_fn") {
        // Nested named functions are rare; print their source shape on one line per header/body statement.
        const decl = s.decl;
        const params = decl.params.map((p) => `${p.name.name}: ${formatType(p.type)}`).join(", ");
        const ret = decl.returnType ? ` -> ${formatType(decl.returnType)}` : "";
        lines.push(`${pad}fn ${decl.name.name}(${params})${ret} {`);
        lines.push(...this.formatStmtLines(decl.body, level + 1));
        lines.push(`${pad}}`);
      } else {
        lines.push(`${pad}${s.kind}`);
      }
    }
    return lines;
  }

  private formatIfExpr(e: Extract<Expr, { kind: "if_expr" }>, level: number, firstPrefixLen: number): string[] {
    const pad = indent(level);
    const condLines = this.formatExprLines(e.cond, level, firstPrefixLen + 3, 0, "none", true);
    condLines[0] = `if ${condLines[0]}`;
    condLines[condLines.length - 1] += " {";
    const lines = [...condLines];
    const branchPad = indent(level + 1);
    const thenLines = this.formatExprLines(e.thenExpr, level + 1, branchPad.length, 0, "none", false);
    thenLines[0] = branchPad + thenLines[0];
    lines.push(...thenLines);
    lines.push(`${pad}} else {`);
    const elseLines = this.formatExprLines(e.elseExpr, level + 1, branchPad.length, 0, "none", false);
    elseLines[0] = branchPad + elseLines[0];
    lines.push(...elseLines);
    lines.push(`${pad}}`);
    return lines;
  }
}

/** Format one Velith source file. Throws CompileError if the source does not parse. */
export function formatSource(file: string, source: string): string {
  const program = parseProgram(file, source);
  return new Formatter(file, source).format(program);
}
