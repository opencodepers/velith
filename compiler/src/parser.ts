// Parser: recursive descent for the Velith v0.1 core grammar.

import { err, type Pos } from "./diagnostics.ts";
import { tokenize, type Token, type TokenKind } from "./lexer.ts";
import type {
  BinaryOp,
  Block,
  EnumDecl,
  Expr,
  FieldDecl,
  FieldInit,
  FnDecl,
  Ident,
  IfStmt,
  Item,
  MatchArm,
  Param,
  Pattern,
  Program,
  Stmt,
  StructDecl,
  TypeExpr,
  UnaryOp,
  VariantDecl,
} from "./ast.ts";

const RESERVED_FUTURE: TokenKind[] = ["import", "as", "pub"];

function describe(kind: TokenKind, text: string): string {
  if (kind === "eof") return "end of file";
  if (kind === "newline") return "end of line";
  if (kind === "string") return "a string";
  if (kind === "ident") return `\`${text}\``;
  return `\`${text}\``;
}

export class Parser {
  private tokens: Token[];
  private i = 0;
  private file: string;
  /** True while parsing a condition or match scrutinee: `Name {` is not a struct literal there. */
  private noStructLit = false;

  constructor(file: string, source: string) {
    this.file = file;
    this.tokens = tokenize(file, source);
  }

  // ---- token helpers ----

  private peek(offset = 0): Token {
    return this.tokens[Math.min(this.i + offset, this.tokens.length - 1)]!;
  }

  private advance(): Token {
    const t = this.peek();
    if (t.kind !== "eof") this.i += 1;
    return t;
  }

  private check(kind: TokenKind): boolean {
    return this.peek().kind === kind;
  }

  private match(kind: TokenKind): Token | null {
    if (this.check(kind)) return this.advance();
    return null;
  }

  private posOf(t: Token): Pos {
    return { file: this.file, line: t.line, col: t.col, offset: t.offset };
  }

  private skipNewlines(): void {
    while (this.check("newline")) this.advance();
  }

  private skipSeparators(): void {
    while (this.check("newline") || this.check(";")) this.advance();
  }

  private expect(kind: TokenKind, what: string, help?: string): Token {
    const t = this.peek();
    if (t.kind === kind) return this.advance();
    throw err(
      "E0201",
      `expected ${what}, found ${describe(t.kind, t.text)}`,
      this.posOf(t),
      Math.max(1, t.text.length),
      help,
    );
  }

  private expectIdent(what: string): Ident {
    const t = this.peek();
    if (t.kind === "ident") {
      this.advance();
      return { name: t.text, pos: this.posOf(t), endCol: t.endCol };
    }
    if (RESERVED_FUTURE.includes(t.kind) || t.kind === "match") {
      throw err("E0202", `\`${t.text}\` is reserved for a planned feature and cannot be used here`, this.posOf(t), t.text.length, "rename it or see docs/spec/02-syntax.md");
    }
    throw err("E0201", `expected ${what}, found ${describe(t.kind, t.text)}`, this.posOf(t), Math.max(1, t.text.length));
  }

  // ---- program and declarations ----

  parseProgram(): Program {
    const items: Item[] = [];
    this.skipSeparators();
    while (!this.check("eof")) {
      const t = this.peek();
      if (t.kind === "fn") {
        items.push(this.parseFn());
      } else if (t.kind === "struct") {
        items.push(this.parseStruct());
      } else if (t.kind === "enum") {
        items.push(this.parseEnum());
      } else if (RESERVED_FUTURE.includes(t.kind)) {
        throw err("E0203", `\`${t.text}\` declarations are planned and not supported yet`, this.posOf(t), t.text.length, "in v0.1 a file contains only `fn`, `struct` and `enum` declarations");
      } else {
        throw err("E0203", "only `fn`, `struct` and `enum` declarations are allowed at the top level", this.posOf(t), Math.max(1, t.text.length), "move statements into `fn main() { ... }`");
      }
      if (!this.check("eof") && !this.check("newline") && !this.check(";")) {
        const bad = this.peek();
        throw err("E0202", `expected a newline after the declaration, found ${describe(bad.kind, bad.text)}`, this.posOf(bad), Math.max(1, bad.text.length));
      }
      this.skipSeparators();
    }
    return { items };
  }

  private parseStruct(): StructDecl {
    const kw = this.expect("struct", "`struct`");
    const name = this.expectIdent("a struct name");
    this.skipNewlines();
    this.expect("{", "`{` to start the struct fields");
    const fields: FieldDecl[] = [];
    this.skipSeparators();
    while (!this.check("}")) {
      if (this.check("eof")) {
        throw err("E0202", "unexpected end of file: the struct field list is not closed", name.pos, name.name.length, "add a `}` after the last field");
      }
      const fname = this.expectIdent("a field name");
      this.expect(":", "`:` after the field name", `write fields as \`name: Type\``);
      this.skipNewlines();
      const ftype = this.parseType();
      fields.push({ name: fname, type: ftype, pos: fname.pos });
      if (this.check("}")) break;
      if (this.check(",")) {
        this.advance();
        this.skipSeparators();
        continue;
      }
      if (this.check("newline") || this.check(";")) {
        this.skipSeparators();
        continue;
      }
      const bad = this.peek();
      throw err("E0202", `expected \`,\` or a newline after the field, found ${describe(bad.kind, bad.text)}`, this.posOf(bad), Math.max(1, bad.text.length));
    }
    this.expect("}", "`}` to close the struct fields");
    return { kind: "struct", name, fields, pos: this.posOf(kw), endCol: name.endCol };
  }

  private parseEnum(): EnumDecl {
    const kw = this.expect("enum", "`enum`");
    const name = this.expectIdent("an enum name");
    this.skipNewlines();
    this.expect("{", "`{` to start the enum variants");
    const variants: VariantDecl[] = [];
    this.skipSeparators();
    while (!this.check("}")) {
      if (this.check("eof")) {
        throw err("E0202", "unexpected end of file: the enum variant list is not closed", name.pos, name.name.length, "add a `}` after the last variant");
      }
      const vname = this.expectIdent("a variant name");
      const fields: TypeExpr[] = [];
      if (this.check("(")) {
        this.advance();
        this.skipNewlines();
        if (!this.check(")")) {
          for (;;) {
            this.skipNewlines();
            fields.push(this.parseType());
            this.skipNewlines();
            if (this.match(",")) {
              this.skipNewlines();
              if (this.check(")")) break;
              continue;
            }
            break;
          }
        }
        this.expect(")", "`)` to close the variant payload");
      }
      variants.push({ name: vname, fields, pos: vname.pos });
      if (this.check("}")) break;
      if (this.check(",")) {
        this.advance();
        this.skipSeparators();
        continue;
      }
      if (this.check("newline") || this.check(";")) {
        this.skipSeparators();
        continue;
      }
      const bad = this.peek();
      throw err("E0202", `expected \`,\` or a newline after the variant, found ${describe(bad.kind, bad.text)}`, this.posOf(bad), Math.max(1, bad.text.length));
    }
    this.expect("}", "`}` to close the enum variants");
    return { kind: "enum", name, variants, pos: this.posOf(kw), endCol: name.endCol };
  }

  private parseFn(): FnDecl {
    const fnTok = this.expect("fn", "`fn`");
    const name = this.expectIdent("a function name");
    const typeParams: Ident[] = [];
    if (this.check("<")) {
      this.advance();
      this.skipNewlines();
      if (!this.check(">")) {
        for (;;) {
          this.skipNewlines();
          typeParams.push(this.expectIdent("a type parameter name"));
          this.skipNewlines();
          if (this.match(",")) {
            this.skipNewlines();
            if (this.check(">")) break;
            continue;
          }
          break;
        }
      }
      this.expect(">", "`>` to close the type parameters");
    }
    this.expect("(", "`(` after the function name");
    const params: Param[] = [];
    this.skipNewlines();
    if (!this.check(")")) {
      for (;;) {
        this.skipNewlines();
        const pname = this.expectIdent("a parameter name");
        this.expect(":", "`:` after the parameter name", "write parameters as `name: Type`");
        this.skipNewlines();
        const ptype = this.parseType();
        params.push({ name: pname, type: ptype, pos: pname.pos });
        this.skipNewlines();
        if (this.match(",")) {
          this.skipNewlines();
          if (this.check(")")) break;
          continue;
        }
        break;
      }
    }
    this.expect(")", "`)` to close the parameter list");
    let returnType: TypeExpr | null = null;
    if (this.match("->")) {
      this.skipNewlines();
      returnType = this.parseType();
    }
    this.skipNewlines();
    const body = this.parseBlock();
    return { kind: "fn", name, typeParams, params, returnType, body, pos: this.posOf(fnTok), endCol: body.endCol };
  }

  parseType(): TypeExpr {
    const t = this.peek();
    if (t.kind !== "ident") {
      throw err("E0201", `expected a type, found ${describe(t.kind, t.text)}`, this.posOf(t), Math.max(1, t.text.length), "types are `Int`, `Float`, `Bool`, `String`, `Unit`, a struct name, or `List<T>`");
    }
    this.advance();
    const args: TypeExpr[] = [];
    if (this.check("<")) {
      this.advance();
      this.skipNewlines();
      if (!this.check(">")) {
        for (;;) {
          this.skipNewlines();
          args.push(this.parseType());
          this.skipNewlines();
          if (this.match(",")) {
            this.skipNewlines();
            if (this.check(">")) break;
            continue;
          }
          break;
        }
      }
      this.expect(">", "`>` to close the type arguments");
    }
    return { name: t.text, args, pos: this.posOf(t), endCol: t.endCol };
  }

  // ---- blocks and statements ----

  private parseBlock(): Block {
    const open = this.expect("{", "`{` to start a block");
    const stmts: Stmt[] = [];
    this.skipSeparators();
    while (!this.check("}")) {
      if (this.check("eof")) {
        throw err("E0202", "unexpected end of file: this block is not closed", this.posOf(open), 1, "add a `}` to close the block");
      }
      const stmt = this.parseStmt();
      stmts.push(stmt);
      if (this.check("}")) break;
      if (this.check("newline") || this.check(";")) {
        this.skipSeparators();
        continue;
      }
      const bad = this.peek();
      throw err("E0202", `expected a newline or \`;\` after the statement, found ${describe(bad.kind, bad.text)}`, this.posOf(bad), Math.max(1, bad.text.length));
    }
    this.expect("}", "`}` to close the block");
    return { stmts, pos: this.posOf(open), endCol: open.endCol };
  }

  private parseStmt(): Stmt {
    const t = this.peek();
    switch (t.kind) {
      case "let":
      case "var":
        return this.parseLet();
      case "if":
        return this.parseIf();
      case "while":
        return this.parseWhile();
      case "for":
        return this.parseFor();
      case "return": {
        this.advance();
        let value: Expr | null = null;
        if (!this.check("newline") && !this.check(";") && !this.check("}") && !this.check("eof")) {
          value = this.parseExpr();
        }
        return { kind: "return", value, pos: this.posOf(t), endCol: t.endCol };
      }
      case "break":
        this.advance();
        return { kind: "break", pos: this.posOf(t) };
      case "continue":
        this.advance();
        return { kind: "continue", pos: this.posOf(t) };
      case "struct":
      case "enum":
      case "import":
      case "pub":
      case "as":
        throw err("E0203", `\`${t.text}\` is reserved for a planned feature and not supported yet`, this.posOf(t), t.text.length, "see docs/spec/02-syntax.md");
      default:
        break;
    }
    // Assignment: IDENT "=" expr, or IDENT "." IDENT "=" expr.
    if (t.kind === "ident" && this.peek(1).kind === "=") {
      const target: Expr = { kind: "ident", name: t.text, pos: this.posOf(t), endCol: t.endCol };
      this.advance();
      this.advance();
      const value = this.parseExpr();
      return { kind: "assign", target, value, pos: this.posOf(t) };
    }
    if (t.kind === "ident" && this.peek(1).kind === "." && this.peek(2).kind === "ident" && this.peek(3).kind === "=") {
      const base: Expr = { kind: "ident", name: t.text, pos: this.posOf(t), endCol: t.endCol };
      this.advance();
      this.advance();
      const fieldTok = this.advance();
      const field: Ident = { name: fieldTok.text, pos: this.posOf(fieldTok), endCol: fieldTok.endCol };
      this.advance(); // '='
      const target: Expr = { kind: "field", base, field, pos: this.posOf(t) };
      const value = this.parseExpr();
      return { kind: "assign", target, value, pos: this.posOf(t) };
    }
    const expr = this.parseExpr();
    return { kind: "expr_stmt", expr, pos: expr.pos };
  }

  private parseFor(): Stmt {
    const kw = this.expect("for", "`for`");
    const name = this.expectIdent("a loop variable name");
    this.expect("in", "`in` after the loop variable", "write `for x in xs { ... }`");
    this.skipNewlines();
    const saved = this.noStructLit;
    this.noStructLit = true;
    let iterable: Expr;
    try {
      iterable = this.parseExpr();
    } finally {
      this.noStructLit = saved;
    }
    this.skipNewlines();
    const body = this.parseBlock();
    return { kind: "for", name, iterable, body, pos: this.posOf(kw), endCol: kw.endCol };
  }

  private parseLet(): Stmt {
    const kw = this.advance();
    const name = this.expectIdent("a variable name");
    let type: TypeExpr | null = null;
    if (this.match(":")) {
      this.skipNewlines();
      type = this.parseType();
    }
    this.expect("=", `\`=\` and a value after \`${kw.text} ${name.name}\``, `write \`${kw.text} ${name.name} = <value>\``);
    const init = this.parseExpr();
    return { kind: kw.kind === "var" ? "var" : "let", name, type, init, pos: this.posOf(kw) };
  }

  private parseCond(): Expr {
    const saved = this.noStructLit;
    this.noStructLit = true;
    try {
      return this.parseExpr();
    } finally {
      this.noStructLit = saved;
    }
  }

  private parseIf(): IfStmt {
    const kw = this.expect("if", "`if`");
    const cond = this.parseCond();
    this.skipNewlines();
    const then = this.parseBlock();
    let elseBranch: Block | IfStmt | null = null;
    const save = this.i;
    this.skipNewlines();
    if (this.check("else")) {
      this.advance();
      this.skipNewlines();
      if (this.check("if")) {
        elseBranch = this.parseIf();
      } else {
        elseBranch = this.parseBlock();
      }
    } else {
      this.i = save;
    }
    return { kind: "if", cond, then, else: elseBranch, pos: this.posOf(kw), endCol: then.endCol };
  }

  private parseWhile(): Stmt {
    const kw = this.expect("while", "`while`");
    const cond = this.parseCond();
    this.skipNewlines();
    const body = this.parseBlock();
    return { kind: "while", cond, body, pos: this.posOf(kw), endCol: body.endCol };
  }

  // ---- expressions ----

  parseExpr(): Expr {
    return this.parseOr();
  }

  private parseOr(): Expr {
    let left = this.parseAnd();
    while (this.check("||")) {
      const op = this.advance();
      this.skipNewlines();
      const right = this.parseAnd();
      left = this.binary("||", left, right, op);
    }
    return left;
  }

  private parseAnd(): Expr {
    let left = this.parseEquality();
    while (this.check("&&")) {
      const op = this.advance();
      this.skipNewlines();
      const right = this.parseEquality();
      left = this.binary("&&", left, right, op);
    }
    return left;
  }

  private parseEquality(): Expr {
    let left = this.parseComparison();
    while (this.check("==") || this.check("!=")) {
      const op = this.advance();
      this.skipNewlines();
      const right = this.parseComparison();
      left = this.binary(op.text as BinaryOp, left, right, op);
    }
    return left;
  }

  private parseComparison(): Expr {
    let left = this.parseAdditive();
    while (this.check("<") || this.check("<=") || this.check(">") || this.check(">=")) {
      const op = this.advance();
      this.skipNewlines();
      const right = this.parseAdditive();
      left = this.binary(op.text as BinaryOp, left, right, op);
    }
    return left;
  }

  private parseAdditive(): Expr {
    let left = this.parseMultiplicative();
    while (this.check("+") || this.check("-")) {
      const op = this.advance();
      this.skipNewlines();
      const right = this.parseMultiplicative();
      left = this.binary(op.text as BinaryOp, left, right, op);
    }
    return left;
  }

  private parseMultiplicative(): Expr {
    let left = this.parseUnary();
    while (this.check("*") || this.check("/") || this.check("%")) {
      const op = this.advance();
      this.skipNewlines();
      const right = this.parseUnary();
      left = this.binary(op.text as BinaryOp, left, right, op);
    }
    return left;
  }

  private binary(op: BinaryOp, left: Expr, right: Expr, opTok: Token): Expr {
    return { kind: "binary", op, left, right, pos: left.pos, opPos: this.posOf(opTok) };
  }

  private parseUnary(): Expr {
    const t = this.peek();
    if (t.kind === "-" || t.kind === "!") {
      this.advance();
      this.skipNewlines();
      const operand = this.parseUnary();
      return { kind: "unary", op: t.kind as UnaryOp, operand, pos: this.posOf(t) };
    }
    return this.parsePostfix();
  }

  private parsePostfix(): Expr {
    let expr = this.parsePrimary();
    for (;;) {
      if (this.check("(")) {
        this.advance();
        if (expr.kind !== "ident") {
          throw err("E0202", "only named functions can be called in v0.1", expr.pos, 1, "call a function by its name, for example `f(x)`");
        }
        const args: Expr[] = [];
        const saved = this.noStructLit;
        this.noStructLit = false;
        try {
          this.skipNewlines();
          if (!this.check(")")) {
            for (;;) {
              this.skipNewlines();
              args.push(this.parseExpr());
              this.skipNewlines();
              if (this.match(",")) {
                this.skipNewlines();
                if (this.check(")")) break;
                continue;
              }
              break;
            }
          }
        } finally {
          this.noStructLit = saved;
        }
        this.expect(")", "`)` to close the argument list");
        expr = { kind: "call", callee: expr.name, args, pos: expr.pos, calleePos: expr.pos, calleeEndCol: expr.endCol };
        continue;
      }
      if (this.check(".")) {
        this.advance();
        const field = this.expectIdent("a field name");
        expr = { kind: "field", base: expr, field, pos: expr.pos };
        continue;
      }
      if (this.check("[")) {
        this.advance();
        const saved = this.noStructLit;
        this.noStructLit = false;
        let index: Expr;
        try {
          this.skipNewlines();
          index = this.parseExpr();
          this.skipNewlines();
        } finally {
          this.noStructLit = saved;
        }
        this.expect("]", "`]` to close the index");
        expr = { kind: "index", base: expr, index, pos: expr.pos };
        continue;
      }
      break;
    }
    return expr;
  }

  private parsePattern(): Pattern {
    const enumIdent = this.expectIdent("an enum name");
    this.expect("::", "`::` after the enum name", "write a pattern as `Enum::Variant` or `Enum::Variant(x, y)`");
    const variant = this.expectIdent("a variant name");
    const bindings: Ident[] = [];
    if (this.check("(")) {
      this.advance();
      this.skipNewlines();
      if (!this.check(")")) {
        for (;;) {
          this.skipNewlines();
          bindings.push(this.expectIdent("a binding name"));
          this.skipNewlines();
          if (this.match(",")) {
            this.skipNewlines();
            if (this.check(")")) break;
            continue;
          }
          break;
        }
      }
      this.expect(")", "`)` to close the pattern bindings");
    }
    return { enumName: enumIdent, variant, bindings, pos: enumIdent.pos };
  }

  private parseMatch(): Expr {
    const kw = this.expect("match", "`match`");
    const scrutinee = this.parseCond();
    this.skipNewlines();
    this.expect("{", "`{` to start the match arms", "write `match value { Pattern => result, ... }`");
    const arms: MatchArm[] = [];
    this.skipSeparators();
    while (!this.check("}")) {
      if (this.check("eof")) {
        throw err("E0202", "unexpected end of file: the match is not closed", this.posOf(kw), 5, "add a `}` after the last arm");
      }
      const pattern = this.parsePattern();
      this.skipNewlines();
      this.expect("=>", "`=>` after the pattern", "write an arm as `Enum::Variant => result`");
      this.skipNewlines();
      const body = this.parseExpr();
      arms.push({ pattern, body, pos: pattern.pos });
      this.skipNewlines();
      if (this.check("}")) break;
      if (this.check(",")) {
        this.advance();
        this.skipSeparators();
        continue;
      }
      if (this.check(";") || this.check("newline")) {
        this.skipSeparators();
        continue;
      }
      const bad = this.peek();
      throw err("E0202", `expected \`,\` or a newline after the match arm, found ${describe(bad.kind, bad.text)}`, this.posOf(bad), Math.max(1, bad.text.length));
    }
    this.expect("}", "`}` to close the match");
    return { kind: "match", scrutinee, arms, pos: this.posOf(kw) };
  }

  private parseStructLit(nameTok: Token): Expr {
    this.advance(); // '{'
    const fields: FieldInit[] = [];
    const savedFlag = this.noStructLit;
    this.noStructLit = false;
    try {
      this.skipNewlines();
      if (!this.check("}")) {
        for (;;) {
          this.skipNewlines();
          const fname = this.expectIdent("a field name");
          this.expect(":", "`:` after the field name", "write field values as `name: value`");
          this.skipNewlines();
          const value = this.parseExpr();
          fields.push({ name: fname, value });
          this.skipNewlines();
          if (this.match(",")) {
            this.skipNewlines();
            if (this.check("}")) break;
            continue;
          }
          break;
        }
      }
    } finally {
      this.noStructLit = savedFlag;
    }
    this.expect("}", "`}` to close the struct literal");
    return { kind: "struct_lit", structName: nameTok.text, namePos: this.posOf(nameTok), fields, pos: this.posOf(nameTok) };
  }

  private parsePrimary(): Expr {
    const t = this.peek();
    switch (t.kind) {
      case "int": {
        this.advance();
        const digits = t.text.replace(/_/g, "");
        let value: bigint;
        try {
          value = BigInt(digits);
        } catch {
          throw err("E0105", `invalid integer literal \`${t.text}\``, this.posOf(t), t.text.length);
        }
        if (value > 9223372036854775807n) {
          throw err("E0105", `integer literal \`${t.text}\` is too large for Int (64-bit)`, this.posOf(t), t.text.length, "the largest Int is 9223372036854775807");
        }
        return { kind: "int", value, text: t.text, pos: this.posOf(t), endCol: t.endCol };
      }
      case "float": {
        this.advance();
        const value = Number(t.text.replace(/_/g, ""));
        if (!Number.isFinite(value)) {
          throw err("E0105", `float literal \`${t.text}\` is not a finite number`, this.posOf(t), t.text.length);
        }
        return { kind: "float", value, text: t.text, pos: this.posOf(t), endCol: t.endCol };
      }
      case "true":
      case "false":
        this.advance();
        return { kind: "bool", value: t.kind === "true", pos: this.posOf(t), endCol: t.endCol };
      case "string":
        this.advance();
        return { kind: "string", value: t.str ?? "", pos: this.posOf(t), endCol: t.endCol };
      case "ident": {
        this.advance();
        if (this.check("::")) {
          this.advance();
          const variant = this.expectIdent("a variant name");
          const args: Expr[] = [];
          if (this.check("(")) {
            this.advance();
            const saved = this.noStructLit;
            this.noStructLit = false;
            try {
              this.skipNewlines();
              if (!this.check(")")) {
                for (;;) {
                  this.skipNewlines();
                  args.push(this.parseExpr());
                  this.skipNewlines();
                  if (this.match(",")) {
                    this.skipNewlines();
                    if (this.check(")")) break;
                    continue;
                  }
                  break;
                }
              }
            } finally {
              this.noStructLit = saved;
            }
            this.expect(")", "`)` to close the variant arguments");
          }
          return { kind: "variant", enumName: t.text, enumPos: this.posOf(t), variant, args, pos: this.posOf(t) };
        }
        if (this.check("{") && !this.noStructLit) {
          return this.parseStructLit(t);
        }
        return { kind: "ident", name: t.text, pos: this.posOf(t), endCol: t.endCol };
      }
      case "match":
        return this.parseMatch();
      case "[": {
        this.advance();
        const elems: Expr[] = [];
        const saved = this.noStructLit;
        this.noStructLit = false;
        try {
          this.skipNewlines();
          if (!this.check("]")) {
            for (;;) {
              this.skipNewlines();
              elems.push(this.parseExpr());
              this.skipNewlines();
              if (this.match(",")) {
                this.skipNewlines();
                if (this.check("]")) break;
                continue;
              }
              break;
            }
          }
        } finally {
          this.noStructLit = saved;
        }
        this.expect("]", "`]` to close the list literal");
        return { kind: "list", elems, pos: this.posOf(t) };
      }
      case "(": {
        this.advance();
        const saved = this.noStructLit;
        this.noStructLit = false;
        try {
          this.skipNewlines();
          const inner = this.parseExpr();
          this.skipNewlines();
          this.expect(")", "`)` to close the expression");
          return inner;
        } finally {
          this.noStructLit = saved;
        }
      }
      default:
        throw err("E0202", `expected an expression, found ${describe(t.kind, t.text)}`, this.posOf(t), Math.max(1, t.text.length));
    }
  }
}

export function parseProgram(file: string, source: string): Program {
  return new Parser(file, source).parseProgram();
}
