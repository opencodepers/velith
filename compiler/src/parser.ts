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
  ProofAssume,
  ProofBlockItem,
  ProofDecl,
  ProofFormula,
  ProofGiven,
  ProofStep,
  ProofTerm,
  ProofType,
  Program,
  Stmt,
  StructDecl,
  TypeExpr,
  UnaryOp,
  VariantDecl,
} from "./ast.ts";

const RESERVED_FUTURE: TokenKind[] = ["pub"];

/** Short constructor names accepted without the enum name (v0.15). */
const VARIANT_CONSTRUCTORS: Record<string, string> = { Ok: "Result", Err: "Result", Some: "Option", None: "Option" };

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

  peek(offset = 0): Token {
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

  skipNewlines(): void {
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
    const imports: import("./ast.ts").ImportDecl[] = [];
    const items: Item[] = [];
    this.skipSeparators();
    while (this.check("import")) {
      imports.push(this.parseImport());
      if (!this.check("eof") && !this.check("newline") && !this.check(";")) {
        const bad = this.peek();
        throw err("E0202", `expected a newline after the import, found ${describe(bad.kind, bad.text)}`, this.posOf(bad), Math.max(1, bad.text.length));
      }
      this.skipSeparators();
    }
    while (!this.check("eof")) {
      let isTest = false;
      let attrPos: Pos | null = null;
      while (this.check("#")) {
        const hash = this.advance();
        attrPos = this.posOf(hash);
        this.expect("[", "`[` after `#`");
        const nameTok = this.peek();
        if (nameTok.kind !== "ident" || nameTok.text !== "test") {
          throw err("E0202", `unknown attribute \`${nameTok.text}\``, this.posOf(nameTok), Math.max(1, nameTok.text.length), "the only attribute is `#[test]`");
        }
        this.advance();
        this.expect("]", "`]` to close the attribute");
        isTest = true;
        this.skipNewlines();
      }
      let isPub = false;
      if (this.check("pub")) {
        const pubTok = this.advance();
        isPub = true;
        if (this.check("(")) {
          throw err("E0202", "`pub(pkg)` visibility is not supported yet", this.posOf(pubTok), 3, "use `pub` for an item exported to other modules");
        }
      }
      const t = this.peek();
      if (t.kind === "fn") {
        const fn = this.parseFn();
        if (isTest) fn.test = true;
        if (isPub) fn.pub = true;
        items.push(fn);
      } else if (t.kind === "struct") {
        if (isTest) throw err("E0202", "`#[test]` can only mark a function", attrPos ?? this.posOf(t), 4, "put `#[test]` above a top-level `fn`");
        const st = this.parseStruct();
        if (isPub) st.pub = true;
        items.push(st);
      } else if (t.kind === "enum") {
        if (isTest) throw err("E0202", "`#[test]` can only mark a function", attrPos ?? this.posOf(t), 4, "put `#[test]` above a top-level `fn`");
        const en = this.parseEnum();
        if (isPub) en.pub = true;
        items.push(en);
      } else if (t.kind === "ident" && t.text === "proof") {
        if (isTest) throw err("E0202", "`#[test]` can only mark a function", attrPos ?? this.posOf(t), 4, "put `#[test]` above a top-level `fn`");
        if (isPub) throw err("E0203", "`pub` cannot mark a proof", this.posOf(t), 3, "proofs are checked by `velith prove` and are not exported as callable items");
        items.push(this.parseProof());
      } else if (isPub) {
        throw err("E0203", "`pub` must come before a top-level `fn`, `struct` or `enum`", this.posOf(t), Math.max(1, t.text.length), "write `pub fn`, `pub struct` or `pub enum`");
      } else if (isTest) {
        throw err("E0202", "`#[test]` can only mark a function", attrPos ?? this.posOf(t), 4, "put `#[test]` above a top-level `fn`");
      } else if (t.kind === "import") {
        throw err("E0203", "imports must come before other items", this.posOf(t), t.text.length, "move all `import` lines to the top of the file");
      } else if (t.kind === "as") {
        throw err("E0203", "`as` is only used in `import name as alias`", this.posOf(t), t.text.length);
      } else if (RESERVED_FUTURE.includes(t.kind)) {
        throw err("E0203", `\`${t.text}\` declarations are planned and not supported yet`, this.posOf(t), t.text.length, "a file contains only `fn`, `struct`, `enum` and `proof` declarations");
      } else {
        throw err("E0203", "only `fn`, `struct`, `enum` and `proof` declarations are allowed at the top level", this.posOf(t), Math.max(1, t.text.length), "move statements into `fn main() { ... }`");
      }
      if (!this.check("eof") && !this.check("newline") && !this.check(";")) {
        const bad = this.peek();
        throw err("E0202", `expected a newline after the declaration, found ${describe(bad.kind, bad.text)}`, this.posOf(bad), Math.max(1, bad.text.length));
      }
      this.skipSeparators();
    }
    return { imports, items };
  }


  // ---- proof declarations (v0.65) ----

  private proofSkip(): void {
    while (this.check("newline") || this.check(";")) this.advance();
  }

  private proofWord(word: string): boolean {
    const t = this.peek();
    return t.kind === "ident" && t.text === word;
  }

  private expectProofWord(word: string): Token {
    this.proofSkip();
    const t = this.peek();
    if (t.kind === "ident" && t.text === word) return this.advance();
    throw err("E0201", `expected \`${word}\` in proof, found ${describe(t.kind, t.text)}`, this.posOf(t), Math.max(1, t.text.length));
  }

  private expectProofIdent(what: string): Ident {
    this.proofSkip();
    const t = this.peek();
    if (t.kind === "ident") {
      this.advance();
      return { name: t.text, pos: this.posOf(t), endCol: t.endCol };
    }
    throw err("E0201", `expected ${what}, found ${describe(t.kind, t.text)}`, this.posOf(t), Math.max(1, t.text.length));
  }

  private parseProofType(): ProofType {
    this.proofSkip();
    const t = this.peek();
    if (t.kind === "ident" && t.text !== "List" && /^[A-Z][A-Za-z0-9_]*$/.test(t.text)) {
      // v0.88: accept a declared user enum name as a proof type; the kernel
      // checks it against the file's enum schema and rejects unknown names.
      this.advance();
      return t.text as ProofType;
    }
    if (t.kind === "ident" && t.text === "List") {
      this.advance();
      this.proofSkip();
      this.expect("<", "`<` after `List`");
      this.proofSkip();
      const elem = this.expectIdent("`Nat` inside `List<Nat>`");
      if (elem.name !== "Nat") {
        throw err("E0201", `the proof universe only has List<Nat>; List<${elem.name}> is not checked yet`, elem.pos, elem.name.length);
      }
      this.proofSkip();
      this.expect(">", "`>` to close `List<Nat>`");
      return "List<Nat>";
    }
    throw err("E0201", `expected a proof type (Nat, List<Nat>, Bool, Int, Tree, Chain or a declared enum name), found ${describe(t.kind, t.text)}`, this.posOf(t), Math.max(1, t.text.length));
  }

  private parseProof(): ProofDecl {
    this.proofSkip();
    const kw = this.peek();
    if (!(kw.kind === "ident" && kw.text === "proof")) {
      throw err("E0201", "expected `proof`", this.posOf(kw), Math.max(1, kw.text.length));
    }
    this.advance();
    const name = this.expectProofIdent("a theorem name after `proof`");
    this.expectProofWord("about");
    const about = this.expectProofIdent("the function name after `about`");
    this.proofSkip();
    this.expect("{", "`{` to open the proof");
    this.proofSkip();
    this.expectProofWord("theorem");
    const goal = this.parseProofFormula();
    const steps = this.parseProofBlockItems();
    this.proofSkip();
    const close = this.expect("}", "`}` to close the proof");
    return { kind: "proof", name, about, goal, steps, pos: this.posOf(kw), endCol: kw.endCol, closeOffset: close.offset };
  }

  private parseProofBlockItems(): ProofBlockItem[] {
    const items: ProofBlockItem[] = [];
    for (;;) {
      this.proofSkip();
      if (this.check("}") || this.check("eof")) break;
      const t = this.peek();
      if (t.kind === "ident" && t.text === "given") {
        this.advance();
        const name = this.expectProofIdent("a variable name after `given`");
        this.proofSkip();
        this.expect(":", "`:` after the variable name");
        const typeName = this.parseProofType();
        items.push({ kind: "proof_given", name, typeName, pos: this.posOf(t), endCol: t.endCol });
      } else if (t.kind === "ident" && t.text === "assume") {
        this.advance();
        const name = this.expectProofIdent("a fact name after `assume`");
        this.proofSkip();
        this.expect(":", "`:` after the fact name");
        const formula = this.parseProofFormula();
        const assume: ProofAssume = { kind: "proof_assume", name, formula, pos: this.posOf(t), endCol: t.endCol };
        items.push(assume);
      } else if (t.kind === "ident" && t.text === "step") {
        this.advance();
        const sname = this.expectProofIdent("a step name after `step`");
        this.proofSkip();
        this.expect(":", "`:` after the step name");
        const formula = this.parseProofFormula();
        this.expectProofWord("by");
        const rule = this.expectProofIdent("a rule name after `by`");
        const uses: Ident[] = [];
        let witness: ProofTerm | null = null;
        let block: ProofBlockItem[] | null = null;
        let closeOffset: number | undefined = undefined;
        if (this.proofWord("using")) {
          this.advance();
          this.proofSkip();
          uses.push(this.expectProofIdent("a fact name after `using`"));
          for (;;) {
            const save = this.i;
            this.proofSkip();
            if (this.check(",")) {
              this.advance();
              uses.push(this.expectProofIdent("a fact name after `,`"));
            } else {
              this.i = save;
              break;
            }
          }
        }
        if (this.proofWord("with")) {
          this.advance();
          witness = this.parseProofTerm();
        }
        if (this.check("{")) {
          this.advance();
          block = this.parseProofBlockItems();
          this.proofSkip();
          closeOffset = this.expect("}", "`}` to close the proof block").offset;
        }
        const step: ProofStep = { kind: "proof_step", name: sname, formula, rule, uses, witness, block, pos: this.posOf(t), endCol: t.endCol, endOffset: closeOffset };
        items.push(step);
      } else {
        throw err("E0201", `expected \`step\`, \`given\` or \`assume\` in a proof, found ${describe(t.kind, t.text)}`, this.posOf(t), Math.max(1, t.text.length));
      }
      if (!this.check("}") && !this.check("newline") && !this.check(";") && !this.check("eof")) {
        const bad = this.peek();
        throw err("E0202", `expected a newline after the proof item, found ${describe(bad.kind, bad.text)}`, this.posOf(bad), Math.max(1, bad.text.length));
      }
    }
    return items;
  }

  private parseProofFormula(): ProofFormula {
    this.proofSkip();
    const t = this.peek();
    if (t.kind === "ident" && (t.text === "forall" || t.text === "exists")) {
      this.advance();
      const name = this.expectProofIdent(`a variable name after \`${t.text}\``);
      this.proofSkip();
      this.expect(":", "`:` after the bound variable");
      const typeName = this.parseProofType();
      this.proofSkip();
      this.expect(".", "`.` after the bound variable type");
      const body = this.parseProofFormula();
      return { kind: t.text === "forall" ? "forall" : "exists", name, typeName, body, pos: this.posOf(t) };
    }
    const left = this.parseProofAnd();
    const save = this.i;
    this.proofSkip();
    if (this.check("->")) {
      this.advance();
      const right = this.parseProofFormula();
      return { kind: "imp", left, right, pos: left.pos };
    }
    this.i = save;
    return left;
  }

  private parseProofAnd(): ProofFormula {
    const left = this.parseProofAtom();
    for (;;) {
      const save = this.i;
      this.proofSkip();
      if (this.check("&&")) {
        this.advance();
        const right = this.parseProofAtom();
        this.i = this.i;
        // Build left-associative conjunction.
        const out: ProofFormula = { kind: "and", left, right, pos: left.pos };
        // Continue with the conjunction as the new left.
        return this.parseProofAndTail(out);
      }
      this.i = save;
      return left;
    }
  }

  private parseProofAndTail(left: ProofFormula): ProofFormula {
    for (;;) {
      const save = this.i;
      this.proofSkip();
      if (this.check("&&")) {
        this.advance();
        const right = this.parseProofAtom();
        left = { kind: "and", left, right, pos: left.pos };
        continue;
      }
      this.i = save;
      return left;
    }
  }

  private parseProofAtom(): ProofFormula {
    this.proofSkip();
    const t = this.peek();
    if (this.check("(")) {
      this.advance();
      const inner = this.parseProofFormula();
      this.proofSkip();
      this.expect(")", "`)` to close the formula");
      return inner;
    }
    const left = this.parseProofTerm();
    this.proofSkip();
    this.expect("==", "`==` in a proof formula");
    const right = this.parseProofTerm();
    return { kind: "eq", left, right, pos: t ? this.posOf(t) : left.pos };
  }

  private parseProofTerm(): ProofTerm {
    this.proofSkip();
    const t = this.peek();
    if (t.kind === "(") {
      this.advance();
      const inner = this.parseProofTerm();
      this.proofSkip();
      this.expect(")", "`)` to close the term");
      return inner;
    }
    if (t.kind === "-") {
      this.advance();
      this.proofSkip();
      const n = this.peek();
      if (n.kind !== "int") {
        throw err("E0201", `expected an integer after \`-\` in a proof term, found ${describe(n.kind, n.text)}`, this.posOf(n), Math.max(1, n.text.length));
      }
      this.advance();
      const value = -Number(n.text.replace(/_/g, ""));
      if (!Number.isSafeInteger(value)) {
        throw err("E0201", `proof numerals must be safe integers, found -${n.text}`, this.posOf(t), n.text.length + 1);
      }
      return { kind: "int", value, pos: this.posOf(t) };
    }
    if (t.kind === "int") {
      this.advance();
      const text = t.text.replace(/_/g, "");
      const value = Number(text);
      if (!Number.isSafeInteger(value)) {
        throw err("E0201", `proof numerals must be safe integers, found ${t.text}`, this.posOf(t), t.text.length);
      }
      if (value < 0) return { kind: "int", value, pos: this.posOf(t) };
      return { kind: "nat", value, pos: this.posOf(t) };
    }
    if (t.kind === "true" || t.kind === "false") {
      this.advance();
      return { kind: "bool", value: t.kind === "true", pos: this.posOf(t) };
    }
    if (t.kind === "ident" && t.text === "nil") {
      this.advance();
      return { kind: "nil", pos: this.posOf(t) };
    }
    if (t.kind === "ident") {
      this.advance();
      if (this.check("(")) {
        this.advance();
        const args: ProofTerm[] = [];
        this.proofSkip();
        if (!this.check(")")) {
          for (;;) {
            args.push(this.parseProofTerm());
            this.proofSkip();
            if (this.check(",")) {
              this.advance();
              continue;
            }
            break;
          }
        }
        this.expect(")", "`)` to close the proof function call");
        return { kind: "app", fn: t.text, args, pos: this.posOf(t) };
      }
      if (t.text === "zero") return { kind: "nat", value: 0, pos: this.posOf(t) };
      return { kind: "var", name: t.text, pos: this.posOf(t) };
    }
    throw err("E0201", `expected a proof term, found ${describe(t.kind, t.text)}`, this.posOf(t), Math.max(1, t.text.length));
  }

  private parseImport(): import("./ast.ts").ImportDecl {
    const kw = this.expect("import", "`import`");
    const module = this.expectIdent("a module name after `import`");
    // v0.13: standard library paths `std::io`, `std/io`, `std::json`, `std/json`.
    let fullName = module.name;
    while (this.check("::") || this.check("/")) {
      const sep = this.check("::") ? "::" : "/";
      this.advance();
      const part = this.expectIdent("a module name part after `::`");
      fullName += sep + part.name;
    }
    if (fullName !== module.name) {
      module.name = fullName;
      module.pos = { ...module.pos };
    }
    let alias: Ident | null = null;
    if (this.check("as")) {
      this.advance();
      alias = this.expectIdent("a module alias after `as`");
    }
    return { kind: "import", module, alias, pos: this.posOf(kw) };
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
      let fieldPub = false;
      if (this.check("pub")) {
        const pubTok = this.advance();
        fieldPub = true;
        if (this.check("(")) {
          throw err("E0202", "`pub(pkg)` visibility is not supported yet", this.posOf(pubTok), 3, "use `pub` for a field exported to other modules");
        }
        this.skipNewlines();
      }
      const fname = this.expectIdent(fieldPub ? "a field name after `pub`" : "a field name");
      this.expect(":", "`:` after the field name", `write fields as \`name: Type\``);
      this.skipNewlines();
      const ftype = this.parseType();
      fields.push({ name: fname, type: ftype, pos: fname.pos, pub: fieldPub || undefined });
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
    const close = this.expect("}", "`}` to close the struct fields");
    return { kind: "struct", name, fields, pos: this.posOf(kw), endCol: name.endCol, closeOffset: close.offset };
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
      if (this.check("pub")) {
        const pubTok = this.peek();
        throw err("E0203", "`pub` is only allowed on top-level declarations and struct fields", this.posOf(pubTok), 3, "enum payload fields stay public; remove `pub` here");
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
    const close = this.expect("}", "`}` to close the enum variants");
    return { kind: "enum", name, variants, pos: this.posOf(kw), endCol: name.endCol, closeOffset: close.offset };
  }

  private parseFn(): FnDecl {
    const fnTok = this.expect("fn", "`fn`");
    let receiver: Param | null = null;
    if (this.check("(")) {
      this.advance();
      this.skipNewlines();
      const rname = this.expectIdent("a receiver name");
      this.expect(":", "`:` after the receiver name", "write a method receiver as `(p: Point)`");
      this.skipNewlines();
      const rtype = this.parseType();
      this.skipNewlines();
      this.expect(")", "`)` to close the receiver");
      receiver = { name: rname, type: rtype, pos: rname.pos };
      this.skipNewlines();
    }
    const name = this.expectIdent(receiver ? "a method name" : "a function name");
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
    return { kind: "fn", name, receiver, typeParams, params, returnType, body, pos: this.posOf(fnTok), endCol: body.endCol };
  }

  parseType(): TypeExpr {
    const t = this.peek();
    if (t.kind === "(") {
      const open = this.advance();
      const args: TypeExpr[] = [];
      this.skipNewlines();
      if (!this.check(")")) {
        for (;;) {
          this.skipNewlines();
          args.push(this.parseType());
          this.skipNewlines();
          if (this.match(",")) {
            this.skipNewlines();
            if (this.check(")")) break;
            continue;
          }
          break;
        }
      }
      const close = this.expect(")", "`)` to close the tuple type");
      if (args.length < 2) {
        throw err("E0329", "a tuple type needs at least two element types", this.posOf(open), 1, "write `(Int, String)`; a single type in parentheses is just that type");
      }
      return { name: "tuple", args, pos: this.posOf(open), endCol: close.endCol };
    }
    if (t.kind === "fn") {
      this.advance();
      this.expect("(", "`(` after `fn` in a function type");
      const params: TypeExpr[] = [];
      this.skipNewlines();
      if (!this.check(")")) {
        for (;;) {
          this.skipNewlines();
          params.push(this.parseType());
          this.skipNewlines();
          if (this.match(",")) {
            this.skipNewlines();
            if (this.check(")")) break;
            continue;
          }
          break;
        }
      }
      this.expect(")", "`)` to close the function type parameters");
      this.skipNewlines();
      this.expect("->", "`->` after function type parameters", "write a function type as `fn(Int) -> Int`");
      this.skipNewlines();
      const ret = this.parseType();
      return { name: "fn", args: params, fnReturn: ret, pos: this.posOf(t), endCol: t.endCol };
    }
    if (t.kind !== "ident") {
      throw err("E0201", `expected a type, found ${describe(t.kind, t.text)}`, this.posOf(t), Math.max(1, t.text.length), "types are `Int`, `Float`, `Bool`, `String`, `Unit`, a struct or enum name, `List<T>`, or `fn(T) -> R`");
    }
    this.advance();
    const parts = [t.text];
    while (this.check("::")) {
      this.advance();
      parts.push(this.expectIdent("a type name after `::`").name);
    }
    const nameText = parts.join("::");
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
    return { name: nameText, args, pos: this.posOf(t), endCol: t.endCol };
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
    const close = this.expect("}", "`}` to close the block");
    return { stmts, pos: this.posOf(open), endCol: open.endCol, endOffset: close.offset };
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
      case "fn": {
        const decl = this.parseFn();
        return { kind: "nested_fn", decl, pos: decl.pos };
      }
      case "struct":
      case "enum":
      case "as":
        throw err("E0203", `\`${t.text}\` is reserved for a planned feature and not supported yet`, this.posOf(t), t.text.length, "see docs/spec/02-syntax.md");
      case "pub":
        throw err("E0203", "`pub` is only allowed on top-level declarations", this.posOf(t), t.text.length, "move the declaration to the top level of the file");
      case "import":
        throw err("E0203", "`import` is only allowed at the top of a file", this.posOf(t), t.text.length, "move the import to the top of the file");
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
    // List element assignment: IDENT "[" expr "]" "=" expr, with nested indexes.
    if (t.kind === "ident" && this.peek(1).kind === "[") {
      let depth = 0;
      let j = 1;
      let closed = false;
      for (;;) {
        const k = this.peek(j).kind;
        if (k === "eof") break;
        if (k === "[") depth++;
        else if (k === "]") {
          depth--;
          if (depth === 0) {
            closed = true;
            if (this.peek(j + 1).kind === "[") {
              j += 1;
              continue;
            }
            break;
          }
        }
        j++;
      }
      if (closed && this.peek(j + 1).kind === "=") {
        let target: Expr = { kind: "ident", name: t.text, pos: this.posOf(t), endCol: t.endCol };
        this.advance();
        while (this.check("[")) {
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
          target = { kind: "index", base: target, index, pos: target.pos };
        }
        this.expect("=", "`=` after the list index");
        const value = this.parseExpr();
        return { kind: "assign", target, value, pos: this.posOf(t) };
      }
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
    const pattern = this.parseBindPattern("a loop variable or tuple pattern");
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
    return { kind: "for", pattern, iterable, body, pos: this.posOf(kw), endCol: kw.endCol };
  }

  private parseBindPattern(what: string): import("./ast.ts").BindPattern {
    const t = this.peek();
    if (t.kind === "(") {
      const open = this.advance();
      const elems: import("./ast.ts").BindPattern[] = [];
      this.skipNewlines();
      if (!this.check(")")) {
        for (;;) {
          this.skipNewlines();
          elems.push(this.parseBindPattern("a binding name or nested tuple pattern"));
          this.skipNewlines();
          if (this.match(",")) {
            this.skipNewlines();
            if (this.check(")")) break;
            continue;
          }
          break;
        }
      }
      const close = this.expect(")", "`)` to close the tuple pattern");
      if (elems.length < 2) {
        throw err("E0329", "a tuple pattern needs at least two slots", this.posOf(open), 1, "write `(a, b)`; use a plain name to bind one value");
      }
      return { kind: "tuple", elems, pos: this.posOf(open) };
    }
    const name = this.expectIdent(what);
    if (name.name === "_") return { kind: "wildcard", pos: name.pos };
    return { kind: "name", name, pos: name.pos };
  }

  private parseLet(): Stmt {
    const kw = this.advance();
    const patternTok = this.peek();
    const pattern = this.parseBindPattern("a variable name or tuple pattern");
    let type: TypeExpr | null = null;
    if (this.match(":")) {
      this.skipNewlines();
      type = this.parseType();
    }
    const label = pattern.kind === "name" ? " " + pattern.name.name : " this pattern";
    this.expect("=", `\`=\` and a value after \`${kw.text}${label}\``, `write \`${kw.text}${label} = <value>\``);
    const init = this.parseExpr();
    void patternTok;
    return { kind: kw.kind === "var" ? "var" : "let", pattern, type, init, pos: this.posOf(kw) };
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
        const calleeExpr = expr;
        const ctorEnum = calleeExpr.kind === "ident" ? VARIANT_CONSTRUCTORS[calleeExpr.name] : undefined;
        if (ctorEnum && calleeExpr.kind === "ident") {
          expr = {
            kind: "variant",
            enumName: ctorEnum,
            enumPos: calleeExpr.pos,
            variant: { name: calleeExpr.name, pos: calleeExpr.pos, endCol: calleeExpr.endCol },
            args,
            pos: calleeExpr.pos,
          };
        } else if (calleeExpr.kind === "ident") {
          expr = { kind: "call", callee: calleeExpr.name, typeArgs: calleeExpr.typeArgs, args, pos: calleeExpr.pos, calleePos: calleeExpr.pos, calleeEndCol: calleeExpr.endCol };
        } else {
          expr = { kind: "call", callee: "", calleeExpr, args, pos: calleeExpr.pos, calleePos: calleeExpr.pos };
        }
        continue;
      }
      if (this.check(".")) {
        this.advance();
        let field: Ident;
        if (this.check("int")) {
          const ft = this.advance();
          field = { name: ft.text.replace(/_/g, ""), pos: this.posOf(ft), endCol: ft.endCol };
        } else {
          field = this.expectIdent("a field or method name");
        }
        if (this.check("(")) {
          this.advance();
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
          this.expect(")", "`)` to close the method argument list");
          expr = { kind: "method_call", base: expr, method: field, args, pos: expr.pos };
          continue;
        }
        expr = { kind: "field", base: expr, field, pos: expr.pos };
        continue;
      }
      if (this.check("?")) {
        const q = this.advance();
        expr = { kind: "try", expr, pos: this.posOf(q) };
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
    const tok = this.peek();
    if (tok.kind === "ident" && tok.text === "_") {
      this.advance();
      return { kind: "wildcard", pos: this.posOf(tok) };
    }
    return this.parseTopPattern();
  }

  private parseTopPattern(): Extract<Pattern, { kind: "variant" }> {
    const first = this.expectIdent("an enum name");
    const shortEnum = VARIANT_CONSTRUCTORS[first.name];
    if (this.check("::") || !shortEnum) {
      const parsed = this.parseVariantTail(first);
      return { kind: "variant", ...parsed, fields: this.parsePatternFields(), pos: parsed.enumName.pos };
    }
    const fields = this.parsePatternFields();
    return {
      kind: "variant",
      enumName: { name: shortEnum, pos: first.pos, endCol: first.endCol },
      variant: first,
      fields,
      pos: first.pos,
    };
  }

  private parseVariantTail(first: Ident): { enumName: Ident; variant: Ident } {
    this.expect("::", "`::` after the enum name", "write a pattern as `Enum::Variant` or `Enum::Variant(x, y)`; `Ok`, `Err`, `Some` and `None` also work without `Result::` or `Option::`");
    let next = this.expectIdent("a variant name");
    const names = [first.name, next.name];
    while (this.check("::")) {
      this.advance();
      next = this.expectIdent("a variant name");
      names.push(next.name);
    }
    return {
      enumName: { name: names.slice(0, -1).join("::"), pos: first.pos, endCol: first.endCol },
      variant: next,
    };
  }

  private parseNestedPattern(): Pattern {
    const tok = this.peek();
    if (tok.kind === "ident" && tok.text === "_") {
      this.advance();
      return { kind: "wildcard", pos: this.posOf(tok) };
    }
    if (tok.kind !== "ident") {
      throw err("E0202", `expected a pattern, found ${describe(tok.kind, tok.text)}`, this.posOf(tok), Math.max(1, tok.text.length));
    }
    if (this.peek(1).kind === "::") {
      const first = this.expectIdent("an enum name");
      const parsed = this.parseVariantTail(first);
      return { kind: "variant", ...parsed, fields: this.parsePatternFields(), pos: parsed.enumName.pos };
    }
    if (this.peek(1).kind === "(") {
      const name = this.expectIdent("a variant name");
      return { kind: "variant", enumName: null, variant: name, fields: this.parsePatternFields(), pos: name.pos };
    }
    const name = this.expectIdent("a pattern");
    if (/^[A-Z]/.test(name.name) || VARIANT_CONSTRUCTORS[name.name]) {
      return { kind: "variant", enumName: null, variant: name, fields: [], pos: name.pos };
    }
    return { kind: "binding", name, pos: name.pos };
  }

  private parsePatternFields(): Pattern[] {
    const fields: Pattern[] = [];
    if (this.check("(")) {
      this.advance();
      this.skipNewlines();
      if (!this.check(")")) {
        for (;;) {
          this.skipNewlines();
          fields.push(this.parseNestedPattern());
          this.skipNewlines();
          if (this.match(",")) {
            this.skipNewlines();
            if (this.check(")")) break;
            continue;
          }
          break;
        }
      }
      this.expect(")", "`)` to close the pattern fields");
    }
    return fields;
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
      let guard: Expr | undefined;
      if (this.check("if")) {
        this.advance();
        this.skipNewlines();
        guard = this.parseExpr();
        this.skipNewlines();
      }
      this.expect("=>", "`=>` after the pattern", "write an arm as `Enum::Variant => result` or `Enum::Variant if cond => result`");
      this.skipNewlines();
      const body = this.parseExpr();
      arms.push({ pattern, guard, body, pos: pattern.pos });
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
    const close = this.expect("}", "`}` to close the match");
    return { kind: "match", scrutinee, arms, pos: this.posOf(kw), closeOffset: close.offset };
  }

  private parseStructLit(nameTok: Token): Expr {
    return this.parseStructLitName(nameTok.text, this.posOf(nameTok), nameTok.endCol);
  }

  private parseStructLitName(structName: string, namePos: Pos, endCol?: number): Expr {
    this.expect("{", "`{` to start the struct literal");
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
    return { kind: "struct_lit", structName, namePos, fields, pos: namePos };
  }

  private parseArgList(): Expr[] {
    this.expect("(", "`(` to start the arguments");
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
    return args;
  }

  private parseIfExpr(): Expr {
    const kw = this.expect("if", "`if`");
    const cond = this.parseCond();
    this.skipNewlines();
    const thenExpr = this.parseIfExprBranch();
    const save = this.i;
    this.skipNewlines();
    if (!this.check("else")) {
      this.i = save;
      throw err("E0202", "an `if` expression needs an `else` branch", this.posOf(kw), 2, "write `if cond { value } else { other }`, or use `if` as a statement");
    }
    this.advance();
    this.skipNewlines();
    let elseExpr: Expr;
    if (this.check("if")) {
      elseExpr = this.parseIfExpr();
    } else {
      elseExpr = this.parseIfExprBranch();
    }
    return { kind: "if_expr", cond, thenExpr, elseExpr, pos: this.posOf(kw) };
  }

  private parseIfExprBranch(): Expr {
    const open = this.expect("{", "`{` to start an `if` expression branch");
    this.skipSeparators();
    if (this.check("}")) {
      throw err("E0202", "an `if` expression branch needs one expression", this.posOf(open), 1, "write `{ value }`");
    }
    const expr = this.parseExpr();
    this.skipSeparators();
    if (!this.check("}")) {
      const bad = this.peek();
      throw err("E0202", `an \`if\` expression branch holds one expression, found ${describe(bad.kind, bad.text)}`, this.posOf(bad), Math.max(1, bad.text.length), "use an `if` statement for a block with several statements");
    }
    this.expect("}", "`}` to close the `if` expression branch");
    return expr;
  }

  private parseInterpolatedString(tok: Token): Expr {
    const raw = tok.str ?? "";
    const pos = this.posOf(tok);
    const hasHole = /[^\uE001]\{(?![\uE001])/.test(raw) || raw.includes("{");
    // Fast path: no unescaped braces.
    if (!raw.includes("{")) {
      const value = raw.replace(/\uE001/g, "{").replace(/\uE002/g, "}");
      return { kind: "string", value, pos, endCol: tok.endCol };
    }
    const parts: (string | Expr)[] = [];
    let text = "";
    let i = 0;
    const flush = () => {
      if (text.length > 0) {
        parts.push(text);
        text = "";
      }
    };
    while (i < raw.length) {
      const ch = raw[i]!;
      if (ch === "\uE001") {
        text += "{";
        i += 1;
        continue;
      }
      if (ch === "\uE002") {
        text += "}";
        i += 1;
        continue;
      }
      if (ch === "{") {
        flush();
        const start = i;
        i += 1;
        let depth = 1;
        let inStr: string | null = null;
        let escaped = false;
        while (i < raw.length && depth > 0) {
          const c = raw[i]!;
          if (inStr !== null) {
            if (escaped) escaped = false;
            else if (c === "\\") escaped = true;
            else if (c === inStr) inStr = null;
          } else if (c === '"' || c === "'") {
            inStr = c;
          } else if (c === "{") {
            depth += 1;
          } else if (c === "}") {
            depth -= 1;
            if (depth === 0) break;
          }
          i += 1;
        }
        if (depth !== 0) {
          throw err("E0202", "unterminated `{` in a string", pos, 1, "close the interpolated expression with `}`, or write `\\{` for a literal brace");
        }
        const inner = raw.slice(start + 1, i);
        if (inner.trim().length === 0) {
          throw err("E0203", "empty `{}` in a string", pos, 1, "write an expression inside the braces, or `\\{` for a literal brace");
        }
        const expr = parseExpressionText(tok.line, tok.col, inner);
        parts.push(expr);
        i += 1;
        continue;
      }
      if (ch === "}") {
        text += "}";
        i += 1;
        continue;
      }
      text += ch;
      i += 1;
    }
    flush();
    void hasHole;
    if (parts.length === 1 && typeof parts[0] === "string") return { kind: "string", value: parts[0], pos, endCol: tok.endCol };
    return { kind: "interp", parts, pos, endCol: tok.endCol };
  }

  private parseTypeArgList(): TypeExpr[] {
    this.expect("<", "`<` to start the type arguments");
    const args: TypeExpr[] = [];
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
    return args;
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
        return this.parseInterpolatedString(t);
      case "ident": {
        this.advance();
        let explicitTypeArgs: TypeExpr[] | undefined;
        if (this.check("::") && this.peek(1).kind === "<") {
          this.advance();
          explicitTypeArgs = this.parseTypeArgList();
        } else if (this.check("<")) {
          const save = this.i;
          try {
            const args = this.parseTypeArgList();
            const after = this.peek().kind;
            if (after === "(" || after === "." || after === "?" || after === "[" || after === "newline" || after === ";" || after === "," || after === ")" || after === "]" || after === "}" || after === "eof") {
              explicitTypeArgs = args;
            } else {
              this.i = save;
            }
          } catch {
            this.i = save;
          }
        }
        const partToks: Token[] = [t];
        while (this.check("::")) {
          this.advance();
          const p = this.peek();
          if (p.kind !== "ident") {
            throw err("E0201", "expected a name after `::`", this.posOf(p), Math.max(1, p.text.length));
          }
          this.advance();
          partToks.push(p);
        }
        if (partToks.length > 1) {
          const parts = partToks.map((x) => x.text);
          const firstPos = this.posOf(partToks[0]!);
          if (parts.length === 2 && this.check("{") && !this.noStructLit) {
            return this.parseStructLitName(parts.join("::"), firstPos, partToks[partToks.length - 1]!.endCol);
          }
          const hasArgs = this.check("(");
          const args = hasArgs ? this.parseArgList() : [];
          if (parts.length === 2) {
            // Either `Enum::Variant` or a qualified call `alias::fn`; the module loader resolves aliases.
            return {
              kind: "variant",
              enumName: parts[0]!,
              enumPos: firstPos,
              variant: { name: parts[1]!, pos: this.posOf(partToks[1]!), endCol: partToks[1]!.endCol },
              args,
              called: hasArgs,
              pos: firstPos,
            };
          }
          const last = partToks[partToks.length - 1]!;
          return {
            kind: "variant",
            enumName: parts.slice(0, -1).join("::"),
            enumPos: firstPos,
            variant: { name: last.text, pos: this.posOf(last), endCol: last.endCol },
            args,
            called: hasArgs,
            pos: firstPos,
          };
        }
        if (this.check("{") && !this.noStructLit) {
          return this.parseStructLit(t);
        }
        if (t.text === "None") {
          return {
            kind: "variant",
            enumName: "Option",
            enumPos: this.posOf(t),
            variant: { name: "None", pos: this.posOf(t), endCol: t.endCol },
            args: [],
            pos: this.posOf(t),
          };
        }
        return { kind: "ident", name: t.text, typeArgs: explicitTypeArgs, pos: this.posOf(t), endCol: t.endCol };
      }
      case "if":
        return this.parseIfExpr();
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
      case "fn": {
        const kw = this.advance();
        this.expect("(", "`(` after `fn` in an anonymous function");
        const params: Param[] = [];
        this.skipNewlines();
        if (!this.check(")")) {
          for (;;) {
            this.skipNewlines();
            const pname = this.expectIdent("a parameter name");
            this.expect(":", "`:` and a parameter type", "write a parameter as `x: Int`");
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
        this.expect(")", "`)` to close the anonymous function parameters");
        let returnType: TypeExpr | null = null;
        this.skipNewlines();
        if (this.match("->")) {
          this.skipNewlines();
          returnType = this.parseType();
        }
        this.skipNewlines();
        const body = this.parseBlock();
        return { kind: "fn_expr", params, returnType, body, pos: this.posOf(kw), endCol: kw.endCol };
      }
      case "(": {
        const open = this.advance();
        const saved = this.noStructLit;
        this.noStructLit = false;
        try {
          this.skipNewlines();
          const first = this.parseExpr();
          this.skipNewlines();
          if (this.check(",")) {
            const elems: Expr[] = [first];
            while (this.match(",")) {
              this.skipNewlines();
              if (this.check(")")) break;
              elems.push(this.parseExpr());
              this.skipNewlines();
            }
            const close = this.expect(")", "`)` to close the tuple");
            return { kind: "tuple", elems, pos: this.posOf(open), endCol: close.endCol };
          }
          this.expect(")", "`)` to close the expression");
          return first;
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

/** Parse one expression from the text inside a string interpolation hole. */
function parseExpressionText(line: number, col: number, text: string): Expr {
  const p = new Parser("<interpolation>", text);
  p.skipNewlines();
  const expr = p.parseExpr();
  p.skipNewlines();
  if (p.peek().kind !== "eof") {
    const bad = p.peek();
    throw err("E0202", `unexpected ${describe(bad.kind, bad.text)} in an interpolated expression`, { file: "<interpolation>", line, col, offset: 0 }, Math.max(1, bad.text.length));
  }
  return expr;
}
