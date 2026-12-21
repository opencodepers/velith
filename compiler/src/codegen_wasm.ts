// WebAssembly back end: writes a .wasm binary directly (no external assembler).
// Supports Int (i64), Float (f64), Bool (i32), Unit and String (i32 pointer).
// Lists, structs, enums and match are rejected with E0401.
//
// String ABI (v0.3): a String value is an i32 pointer into linear memory.
// At that address: a 4-byte little-endian byte length, then the UTF-8 bytes,
// then a zero byte. The module exports `memory` and `__vel_alloc(size)` so a
// host can write a string and read a returned string.

import { err } from "./diagnostics.ts";
import type { IrBlock, IrExpr, IrFunction, IrModule, IrStmt, IrType } from "./ir.ts";
import { exprType } from "./ir.ts";

const I32 = 0x7f;
const I64 = 0x7e;
const F64 = 0x7c;

const PRINT_IMPORTS: Partial<Record<IrType, { name: string; params: number[]; results: number[] }>> = {
  Int: { name: "print_i64", params: [I64], results: [] },
  Float: { name: "print_f64", params: [F64], results: [] },
  Bool: { name: "print_bool", params: [I32], results: [] },
  String: { name: "print_str", params: [I32], results: [] },
};

class Writer {
  bytes: number[] = [];

  byte(b: number): void {
    this.bytes.push(b & 0xff);
  }

  raw(data: number[]): void {
    for (const b of data) this.byte(b);
  }

  /** Unsigned LEB128. */
  uleb(value: number): void {
    let v = value;
    do {
      let b = v % 128;
      v = Math.floor(v / 128);
      if (v > 0) b |= 0x80;
      this.byte(b);
    } while (v > 0);
  }

  /** Signed LEB128 for an N-bit integer given as BigInt. */
  sleb(value: bigint, bits: number): void {
    let v = BigInt.asIntN(bits, value);
    for (;;) {
      const b = Number(v & 0x7fn);
      v >>= 7n;
      const signSet = (b & 0x40) !== 0;
      const done = (v === 0n && !signSet) || (v === -1n && signSet);
      this.byte(done ? b : b | 0x80);
      if (done) break;
    }
  }

  f64(value: number): void {
    const buf = new ArrayBuffer(8);
    new DataView(buf).setFloat64(0, value, true);
    const dv = new Uint8Array(buf);
    for (const b of dv) this.byte(b);
  }

  str(s: string): void {
    const encoded = new TextEncoder().encode(s);
    this.uleb(encoded.length);
    for (const b of encoded) this.byte(b);
  }

  vec(items: number[][]): void {
    this.uleb(items.length);
    for (const item of items) this.raw(item);
  }
}

/** Small instruction builder for the Wasm runtime helpers. */
class Code {
  b: number[] = [];

  byte(x: number): void {
    this.b.push(x & 0xff);
  }

  op(...xs: number[]): void {
    for (const x of xs) this.byte(x);
  }

  uleb(v: number): void {
    let x = v;
    do {
      let b = x % 128;
      x = Math.floor(x / 128);
      if (x > 0) b |= 0x80;
      this.byte(b);
    } while (x > 0);
  }

  sleb(v: bigint, bits: number): void {
    let x = BigInt.asIntN(bits, v);
    for (;;) {
      const b = Number(x & 0x7fn);
      x >>= 7n;
      const signSet = (b & 0x40) !== 0;
      const done = (x === 0n && !signSet) || (x === -1n && signSet);
      this.byte(done ? b : b | 0x80);
      if (done) break;
    }
  }

  i32(v: number): void {
    this.byte(0x41);
    this.sleb(BigInt(v), 32);
  }

  i64(v: bigint): void {
    this.byte(0x42);
    this.sleb(v, 64);
  }

  lget(i: number): void {
    this.byte(0x20);
    this.uleb(i);
  }

  lset(i: number): void {
    this.byte(0x21);
    this.uleb(i);
  }

  gget(i: number): void {
    this.byte(0x23);
    this.uleb(i);
  }

  gset(i: number): void {
    this.byte(0x24);
    this.uleb(i);
  }

  call(i: number): void {
    this.byte(0x10);
    this.uleb(i);
  }

  br(d: number): void {
    this.byte(0x0c);
    this.uleb(d);
  }

  brIf(d: number): void {
    this.byte(0x0d);
    this.uleb(d);
  }

  load32(offset = 0): void {
    this.byte(0x28);
    this.uleb(2);
    this.uleb(offset);
  }

  store32(offset = 0): void {
    this.byte(0x36);
    this.uleb(2);
    this.uleb(offset);
  }

  load8u(offset = 0): void {
    this.byte(0x2d);
    this.uleb(0);
    this.uleb(offset);
  }

  store8(offset = 0): void {
    this.byte(0x3a);
    this.uleb(0);
    this.uleb(offset);
  }

  blockVoid(): void {
    this.op(0x02, 0x40);
  }

  loopVoid(): void {
    this.op(0x03, 0x40);
  }

  ifVoid(): void {
    this.op(0x04, 0x40);
  }

  ifResult(vt: number): void {
    this.op(0x04, vt);
  }

  end(): void {
    this.byte(0x0b);
  }
}

type HelperName = "alloc" | "memcpy" | "concat" | "eq" | "from_i64" | "from_bool";
const HELPER_ORDER: HelperName[] = ["alloc", "memcpy", "concat", "eq", "from_i64", "from_bool"];

function bodyBytes(locals: number[], code: Code): number[] {
  const groups: number[][] = [];
  let k = 0;
  while (k < locals.length) {
    const vt = locals[k]!;
    let n = 1;
    while (k + n < locals.length && locals[k + n] === vt) n++;
    const g = new Writer();
    g.uleb(n);
    g.byte(vt);
    groups.push(g.bytes);
    k += n;
  }
  const body = new Writer();
  body.vec(groups);
  body.raw(code.b);
  body.byte(0x0b);
  const out = new Writer();
  out.uleb(body.bytes.length);
  out.raw(body.bytes);
  return out.bytes;
}

function add(a: number): number[] {
  return [0x6a, a & 0xff];
}

interface HelperIndices {
  alloc: number;
  memcpy: number;
  concat: number;
  eq: number;
  from_i64: number;
  from_bool: number;
}

function helperBodies(h: HelperIndices, truePtr: number, falsePtr: number): number[][] {
  const bodies: number[][] = [];

  // __vel_alloc(size: i32) -> i32: bump allocator using global 0 as the heap pointer.
  {
    const c = new Code();
    c.gget(0);
    c.lset(1);
    c.lget(0);
    c.i32(3);
    c.op(0x6a);
    c.i32(-4);
    c.op(0x71);
    c.lset(0);
    c.lget(1);
    c.lget(0);
    c.op(0x6a);
    c.lset(2);
    // need = newp - memory.size * 65536
    c.lget(2);
    c.op(0x3f, 0x00);
    c.i32(16);
    c.op(0x74);
    c.op(0x6b);
    c.lset(3);
    c.lget(3);
    c.i32(0);
    c.op(0x4a);
    c.ifVoid();
    c.lget(3);
    c.i32(65535);
    c.op(0x6a);
    c.i32(16);
    c.op(0x76);
    c.op(0x40, 0x00);
    c.op(0x1a);
    c.end();
    c.lget(2);
    c.gset(0);
    c.lget(1);
    bodies.push(bodyBytes([I32, I32, I32], c));
    void add;
  }

  // __vel_memcpy(dst, src, n): copy n bytes.
  {
    const c = new Code();
    c.i32(0);
    c.lset(3);
    c.blockVoid();
    c.loopVoid();
    c.lget(3);
    c.lget(2);
    c.op(0x4f); // i32.ge_u
    c.brIf(1);
    c.lget(0);
    c.lget(3);
    c.op(0x6a);
    c.lget(1);
    c.lget(3);
    c.op(0x6a);
    c.load8u(0);
    c.store8(0);
    c.lget(3);
    c.i32(1);
    c.op(0x6a);
    c.lset(3);
    c.br(0);
    c.end();
    c.end();
    bodies.push(bodyBytes([I32], c));
  }

  // vel_str_concat(a, b) -> String.
  {
    const c = new Code();
    c.lget(0);
    c.load32(0);
    c.lset(2);
    c.lget(1);
    c.load32(0);
    c.lset(3);
    c.lget(2);
    c.lget(3);
    c.op(0x6a);
    c.lset(5);
    c.lget(5);
    c.i32(5);
    c.op(0x6a);
    c.call(h.alloc);
    c.lset(4);
    c.lget(4);
    c.lget(5);
    c.store32(0);
    // memcpy(p + 4, a + 4, la)
    c.lget(4);
    c.i32(4);
    c.op(0x6a);
    c.lget(0);
    c.i32(4);
    c.op(0x6a);
    c.lget(2);
    c.call(h.memcpy);
    // memcpy(p + 4 + la, b + 4, lb)
    c.lget(4);
    c.i32(4);
    c.op(0x6a);
    c.lget(2);
    c.op(0x6a);
    c.lget(1);
    c.i32(4);
    c.op(0x6a);
    c.lget(3);
    c.call(h.memcpy);
    // NUL at p + 4 + total
    c.lget(4);
    c.i32(4);
    c.op(0x6a);
    c.lget(5);
    c.op(0x6a);
    c.i32(0);
    c.store8(0);
    c.lget(4);
    bodies.push(bodyBytes([I32, I32, I32, I32], c));
  }

  // vel_str_eq(a, b) -> i32 (0 or 1).
  {
    const c = new Code();
    c.lget(0);
    c.load32(0);
    c.lset(2);
    c.lget(1);
    c.load32(0);
    c.lset(3);
    c.lget(2);
    c.lget(3);
    c.op(0x47); // i32.ne
    c.ifVoid();
    c.i32(0);
    c.op(0x0f); // return
    c.end();
    c.i32(0);
    c.lset(4);
    c.blockVoid();
    c.loopVoid();
    c.lget(4);
    c.lget(2);
    c.op(0x4f); // i32.ge_u
    c.brIf(1);
    c.lget(0);
    c.lget(4);
    c.op(0x6a);
    c.load8u(4);
    c.lget(1);
    c.lget(4);
    c.op(0x6a);
    c.load8u(4);
    c.op(0x47); // i32.ne
    c.ifVoid();
    c.i32(0);
    c.op(0x0f); // return
    c.end();
    c.lget(4);
    c.i32(1);
    c.op(0x6a);
    c.lset(4);
    c.br(0);
    c.end();
    c.end();
    c.i32(1);
    bodies.push(bodyBytes([I32, I32, I32], c));
  }

  // vel_str_from_i64(v: i64) -> String.
  {
    const c = new Code();
    // neg = v < 0
    c.lget(0);
    c.i64(0n);
    c.op(0x53); // i64.lt_s
    c.lset(1);
    // mag = neg ? 0 - v : v (unsigned magnitude, handles INT64_MIN)
    c.lget(1);
    c.ifResult(I64);
    c.i64(0n);
    c.lget(0);
    c.op(0x7d);
    c.op(0x05);
    c.lget(0);
    c.end();
    c.lset(2);
    // count digits
    c.i32(1);
    c.lset(3);
    c.lget(2);
    c.lset(7);
    c.blockVoid();
    c.loopVoid();
    c.lget(7);
    c.i64(10n);
    c.op(0x5a); // i64.ge_u
    c.op(0x45); // i32.eqz
    c.brIf(1);
    c.lget(7);
    c.i64(10n);
    c.op(0x80); // i64.div_u
    c.lset(7);
    c.lget(3);
    c.i32(1);
    c.op(0x6a);
    c.lset(3);
    c.br(0);
    c.end();
    c.end();
    // total = count + neg
    c.lget(3);
    c.lget(1);
    c.op(0x6a);
    c.lset(5);
    // p = alloc(total + 5)
    c.lget(5);
    c.i32(5);
    c.op(0x6a);
    c.call(h.alloc);
    c.lset(4);
    // store length
    c.lget(4);
    c.lget(5);
    c.store32(0);
    // pos = total + 3 (last digit at p + 4 + total - 1)
    c.lget(5);
    c.i32(3);
    c.op(0x6a);
    c.lset(6);
    c.lget(2);
    c.lset(7);
    c.blockVoid();
    c.loopVoid();
    c.lget(4);
    c.lget(6);
    c.op(0x6a);
    c.lget(7);
    c.i64(10n);
    c.op(0x82); // i64.rem_u
    c.op(0xa7); // i32.wrap_i64
    c.i32(48);
    c.op(0x6a);
    c.store8(0);
    c.lget(7);
    c.i64(10n);
    c.op(0x80); // i64.div_u
    c.lset(7);
    c.lget(6);
    c.i32(1);
    c.op(0x6b);
    c.lset(6);
    c.lget(7);
    c.op(0x50); // i64.eqz
    c.op(0x45); // i32.eqz
    c.brIf(0);
    c.end();
    c.end();
    // minus sign
    c.lget(1);
    c.ifVoid();
    c.lget(4);
    c.i32(4);
    c.op(0x6a);
    c.i32(45);
    c.store8(0);
    c.end();
    // NUL
    c.lget(4);
    c.i32(4);
    c.op(0x6a);
    c.lget(5);
    c.op(0x6a);
    c.i32(0);
    c.store8(0);
    c.lget(4);
    bodies.push(bodyBytes([I32, I64, I32, I32, I32, I32, I64], c));
  }

  // vel_str_from_bool(b) -> String (points to the constant "true" or "false").
  {
    const c = new Code();
    c.lget(0);
    c.ifResult(I32);
    c.i32(truePtr);
    c.op(0x05);
    c.i32(falsePtr);
    c.end();
    bodies.push(bodyBytes([], c));
  }

  return bodies;
}

function valtypeOf(t: IrType): number | null {
  switch (t) {
    case "Int":
      return I64;
    case "Float":
      return F64;
    case "Bool":
      return I32;
    case "String":
      return I32;
    case "Unit":
      return null;
    default:
      return null;
  }
}

/** Message for a type the Wasm back end does not support, or null when it is supported. */
function unsupportedType(t: IrType, mod: IrModule): string | null {
  if (t === "Int" || t === "Float" || t === "Bool" || t === "Unit" || t === "String") return null;
  if (t.startsWith("List<")) return "the Wasm back end does not support `List` yet";
  if (mod.structs.some((s) => s.name === t)) return `the Wasm back end does not support the struct \`${t}\` yet`;
  if (mod.enums.some((e) => e.name === t)) return `the Wasm back end does not support the enum \`${t}\` yet`;
  return `the Wasm back end does not support \`${t}\` yet`;
}

/** Reject types and expressions the Wasm back end cannot compile yet, with a clear error. */
function rejectUnsupported(mod: IrModule): void {
  const fail = (pos: { file: string; line: number; col: number; offset: number }, message: string): never => {
    throw err(
      "E0401",
      message,
      pos,
      1,
      "the Wasm target accepts Int, Float, Bool, String and Unit for now (lists, structs, enums and match are planned for phase 3); use the native target instead",
    );
  };
  const ensure = (t: IrType, pos: { file: string; line: number; col: number; offset: number }): void => {
    const m = unsupportedType(t, mod);
    if (m) fail(pos, m);
  };
  const unsupportedNode = (e: Extract<IrExpr, { kind: "struct_lit" | "field" | "variant" | "match" | "list" | "index" | "push" }>): never => {
    if (e.kind === "match") return fail(e.pos, "the Wasm back end does not support `match` yet");
    if (e.kind === "push" || e.kind === "list" || e.kind === "index") return fail(e.pos, "the Wasm back end does not support `List` yet");
    return fail(e.pos, "the Wasm back end does not support structs and enums yet");
  };
  const checkExpr = (e: IrExpr): void => {
    switch (e.kind) {
      case "string":
      case "int":
      case "float":
      case "bool":
        return;
      case "var":
        ensure(e.type, e.pos);
        return;
      case "call":
        ensure(e.type, e.pos);
        for (const a of e.args) checkExpr(a);
        return;
      case "print":
        ensure(e.argType, e.pos);
        checkExpr(e.arg);
        return;
      case "unary":
        ensure(e.type, e.pos);
        ensure(e.operandType, e.pos);
        checkExpr(e.operand);
        return;
      case "binary":
        ensure(e.type, e.pos);
        ensure(e.operandType, e.pos);
        checkExpr(e.left);
        checkExpr(e.right);
        return;
      case "builtin": {
        ensure(e.type, e.pos);
        if (e.name === "len" && e.argTypes[0] !== "String") {
          fail(e.pos, "the Wasm back end does not support `len` on a `List` yet");
        }
        if (e.name === "int" && e.argTypes[0] !== "Float" && e.argTypes[0] !== "String") {
          fail(e.pos, "the Wasm back end does not support `int` on this type yet");
        }
        if (e.name === "float" && e.argTypes[0] !== "Int" && e.argTypes[0] !== "String") {
          fail(e.pos, "the Wasm back end does not support `float` on this type yet");
        }
        for (const a of e.args) checkExpr(a);
        return;
      }
      case "struct_lit":
      case "field":
      case "variant":
      case "match":
      case "list":
      case "index":
      case "push":
        unsupportedNode(e);
        return;
    }
  };
  const checkBlock = (b: IrBlock): void => {
    for (const s of b.stmts) {
      switch (s.kind) {
        case "let":
          ensure(s.type, s.pos);
          checkExpr(s.init);
          break;
        case "assign":
          ensure(s.type, s.pos);
          checkExpr(s.value);
          break;
        case "field_assign": {
          const m = unsupportedType(s.fieldType, mod);
          fail(s.pos, m ?? "the Wasm back end does not support assigning to a struct field yet");
          break;
        }
        case "if":
          checkExpr(s.cond);
          checkBlock(s.then);
          if (s.else) checkBlock(s.else);
          break;
        case "while":
          checkExpr(s.cond);
          checkBlock(s.body);
          break;
        case "return":
          ensure(s.valueType, s.pos);
          if (s.value) checkExpr(s.value);
          break;
        case "expr":
          checkExpr(s.expr);
          break;
        default:
          break;
      }
    }
  };
  for (const fn of mod.functions) {
    ensure(fn.returnType, fn.pos);
    for (const p of fn.params) ensure(p.type, fn.pos);
    checkBlock(fn.body);
  }
}

interface Label {
  kind: "if" | "loop" | "while_block";
}

interface WasmContext {
  fnIndex: (name: string) => number;
  importIndex: (name: string) => number;
  helperIndex: (which: HelperName) => number;
  literalPtr: (value: string) => number;
  importNames: Map<IrType, string>;
}

class WasmFunction {
  fn: IrFunction;
  w = new Writer();
  locals: number[] = [];
  paramCount: number;
  scopes: Map<string, number>[] = [];
  labels: Label[] = [];
  ctx: WasmContext;

  constructor(fn: IrFunction, ctx: WasmContext) {
    this.fn = fn;
    this.paramCount = fn.params.length;
    this.ctx = ctx;
    this.scopes.push(new Map());
    for (let k = 0; k < fn.params.length; k++) {
      this.scopes[0]!.set(fn.params[k]!.name, k);
    }
  }

  op(...bytes: number[]): void {
    this.w.raw(bytes);
  }

  pushScope(): void {
    this.scopes.push(new Map());
  }

  popScope(): void {
    this.scopes.pop();
  }

  bind(name: string, type: IrType): number {
    const vt = valtypeOf(type);
    if (vt === null) throw new Error(`internal error: cannot declare a Wasm local of type ${type}`);
    const idx = this.paramCount + this.locals.length;
    this.locals.push(vt);
    this.scopes[this.scopes.length - 1]!.set(name, idx);
    return idx;
  }

  lookup(name: string): number {
    for (let i = this.scopes.length - 1; i >= 0; i--) {
      const idx = this.scopes[i]!.get(name);
      if (idx !== undefined) return idx;
    }
    throw new Error(`internal error: variable ${name} not found in Wasm back end`);
  }

  labelDepth(kind: Label["kind"]): number {
    for (let i = this.labels.length - 1; i >= 0; i--) {
      if (this.labels[i]!.kind === kind) return this.labels.length - 1 - i;
    }
    throw new Error("internal error: no loop label for break or continue");
  }

  block(b: IrBlock): void {
    this.pushScope();
    for (const s of b.stmts) this.stmt(s);
    this.popScope();
  }

  stmt(s: IrStmt): void {
    switch (s.kind) {
      case "let": {
        this.expr(s.init);
        const idx = this.bind(s.name, s.type);
        this.op(0x21);
        this.w.uleb(idx);
        return;
      }
      case "assign": {
        this.expr(s.value);
        this.op(0x21);
        this.w.uleb(this.lookup(s.name));
        return;
      }
      case "if": {
        this.expr(s.cond);
        this.op(0x04, 0x40);
        this.labels.push({ kind: "if" });
        this.block(s.then);
        if (s.else) {
          this.op(0x05);
          this.block(s.else);
        }
        this.labels.pop();
        this.op(0x0b);
        return;
      }
      case "while": {
        this.op(0x02, 0x40); // block
        this.labels.push({ kind: "while_block" });
        this.op(0x03, 0x40); // loop
        this.labels.push({ kind: "loop" });
        this.expr(s.cond);
        this.op(0x45); // i32.eqz
        this.op(0x0d);
        this.w.uleb(this.labelDepth("while_block"));
        this.block(s.body);
        this.op(0x0c);
        this.w.uleb(this.labelDepth("loop"));
        this.labels.pop(); // loop
        this.op(0x0b);
        this.labels.pop(); // block
        this.op(0x0b);
        return;
      }
      case "return": {
        if (s.value === null) {
          this.op(0x0f);
        } else {
          this.expr(s.value);
          this.op(0x0f);
        }
        return;
      }
      case "break":
        this.op(0x0c);
        this.w.uleb(this.labelDepth("while_block"));
        return;
      case "continue":
        this.op(0x0c);
        this.w.uleb(this.labelDepth("loop"));
        return;
      case "expr": {
        this.expr(s.expr);
        if (exprType(s.expr) !== "Unit") this.op(0x1a); // drop
        return;
      }
    }
  }

  callImport(name: string): void {
    this.op(0x10);
    this.w.uleb(this.ctx.importIndex(name));
  }

  callHelper(which: HelperName): void {
    this.op(0x10);
    this.w.uleb(this.ctx.helperIndex(which));
  }

  binary(e: Extract<IrExpr, { kind: "binary" }>): void {
    const op = e.op;
    if (op === "&&") {
      this.expr(e.left);
      this.op(0x04, I32);
      this.expr(e.right);
      this.op(0x05, 0x41);
      this.w.sleb(0n, 32);
      this.op(0x0b);
      return;
    }
    if (op === "||") {
      this.expr(e.left);
      this.op(0x04, I32, 0x41);
      this.w.sleb(1n, 32);
      this.op(0x05);
      this.expr(e.right);
      this.op(0x0b);
      return;
    }
    const t = e.operandType;
    if (t === "String") {
      this.expr(e.left);
      this.expr(e.right);
      if (op === "+") {
        this.callHelper("concat");
        return;
      }
      if (op === "==" || op === "!=") {
        this.callHelper("eq");
        if (op === "!=") this.op(0x45); // i32.eqz
        return;
      }
      throw new Error(`internal error: Wasm binary operator ${op} on String`);
    }
    this.expr(e.left);
    this.expr(e.right);
    if (t === "Int") {
      const table: Record<string, number> = {
        "+": 0x7c,
        "-": 0x7d,
        "*": 0x7e,
        "/": 0x7f,
        "%": 0x81,
        "==": 0x51,
        "!=": 0x52,
        "<": 0x53,
        ">": 0x55,
        "<=": 0x57,
        ">=": 0x59,
      };
      this.op(table[op]!);
      return;
    }
    if (t === "Float") {
      const table: Record<string, number> = {
        "+": 0xa0,
        "-": 0xa1,
        "*": 0xa2,
        "/": 0xa3,
        "==": 0x61,
        "!=": 0x62,
        "<": 0x63,
        ">": 0x64,
        "<=": 0x65,
        ">=": 0x66,
      };
      this.op(table[op]!);
      return;
    }
    if (t === "Bool") {
      const table: Record<string, number> = { "==": 0x46, "!=": 0x47 };
      this.op(table[op]!);
      return;
    }
    throw new Error(`internal error: Wasm binary operator ${op} on ${t}`);
  }

  expr(e: IrExpr): void {
    switch (e.kind) {
      case "int":
        this.op(0x42);
        this.w.sleb(e.value, 64);
        return;
      case "float":
        this.op(0x44);
        this.w.f64(e.value);
        return;
      case "bool":
        this.op(0x41);
        this.w.sleb(e.value ? 1n : 0n, 32);
        return;
      case "string": {
        const ptr = this.ctx.literalPtr(e.value);
        this.op(0x41);
        this.w.sleb(BigInt(ptr), 32);
        return;
      }
      case "var":
        this.op(0x20);
        this.w.uleb(this.lookup(e.name));
        return;
      case "call": {
        for (const a of e.args) this.expr(a);
        this.op(0x10);
        this.w.uleb(this.ctx.fnIndex(e.name));
        return;
      }
      case "print": {
        const importName = this.ctx.importNames.get(e.argType);
        if (!importName) throw new Error(`internal error: no print import for ${e.argType}`);
        this.expr(e.arg);
        this.op(0x10);
        this.w.uleb(this.ctx.importIndex(importName));
        return;
      }
      case "unary": {
        if (e.op === "-") {
          if (e.operandType === "Int") {
            this.op(0x42);
            this.w.sleb(0n, 64);
            this.expr(e.operand);
            this.op(0x7d); // i64.sub
          } else {
            this.expr(e.operand);
            this.op(0x9a); // f64.neg
          }
          return;
        }
        this.expr(e.operand);
        this.op(0x45); // i32.eqz
        return;
      }
      case "binary":
        this.binary(e);
        return;
      case "builtin":
        this.builtin(e);
        return;
      default:
        throw new Error(`internal error: ${e.kind} reached the Wasm back end`);
    }
  }

  builtin(e: Extract<IrExpr, { kind: "builtin" }>): void {
    const at = e.argTypes[0];
    if (e.name === "assert") {
      this.expr(e.args[0]!);
      this.op(0x45); // i32.eqz
      this.op(0x04, 0x40, 0x00, 0x0b); // if (failed) unreachable
      return;
    }
    if (e.name === "len") {
      if (at !== "String") throw new Error("internal error: Wasm len on a non-String");
      this.expr(e.args[0]!);
      this.op(0x28); // i32.load
      this.w.uleb(2);
      this.w.uleb(0);
      this.op(0xad); // i64.extend_i32_u
      return;
    }
    if (e.name === "str") {
      if (at === "String") {
        this.expr(e.args[0]!);
        return;
      }
      if (at === "Int") {
        this.expr(e.args[0]!);
        this.callHelper("from_i64");
        return;
      }
      if (at === "Bool") {
        this.expr(e.args[0]!);
        this.callHelper("from_bool");
        return;
      }
      if (at === "Float") {
        this.expr(e.args[0]!);
        this.callImport("str_f64");
        return;
      }
      throw new Error(`internal error: Wasm str on ${at}`);
    }
    if (e.name === "float") {
      if (at === "String") {
        this.expr(e.args[0]!);
        this.callImport("parse_f64");
        return;
      }
      this.expr(e.args[0]!);
      this.op(0xb9); // f64.convert_i64_s
      return;
    }
    if (e.name === "int") {
      if (at === "String") {
        this.expr(e.args[0]!);
        this.callImport("parse_i64");
        return;
      }
      const t = this.paramCount + this.locals.length;
      this.locals.push(F64);
      this.expr(e.args[0]!);
      this.op(0x21);
      this.w.uleb(t); // local.set t
      // NaN: t != t
      this.op(0x20);
      this.w.uleb(t);
      this.op(0x20);
      this.w.uleb(t);
      this.op(0x62, 0x04, 0x40, 0x00, 0x0b);
      // t >= 2^63
      this.op(0x20);
      this.w.uleb(t);
      this.op(0x44);
      this.w.f64(9223372036854775808);
      this.op(0x66, 0x04, 0x40, 0x00, 0x0b);
      // t < -2^63
      this.op(0x20);
      this.w.uleb(t);
      this.op(0x44);
      this.w.f64(-9223372036854775808);
      this.op(0x63, 0x04, 0x40, 0x00, 0x0b);
      this.op(0x20);
      this.w.uleb(t);
      this.op(0xb0); // i64.trunc_f64_s
      return;
    }
    throw new Error(`internal error: builtin ${e.name} reached the Wasm back end`);
  }

  finish(): number[] {
    const groups: number[][] = [];
    let k = 0;
    while (k < this.locals.length) {
      const vt = this.locals[k]!;
      let n = 1;
      while (k + n < this.locals.length && this.locals[k + n] === vt) n++;
      const g = new Writer();
      g.uleb(n);
      g.byte(vt);
      groups.push(g.bytes);
      k += n;
    }
    const body = new Writer();
    body.vec(groups);
    body.raw(this.w.bytes);
    body.byte(0x0b); // end
    const out = new Writer();
    out.uleb(body.bytes.length);
    out.raw(body.bytes);
    return out.bytes;
  }
}

export function generateWasm(mod: IrModule): Uint8Array {
  rejectUnsupported(mod);

  // Scan the IR: print imports used, host string imports used, string literals.
  const usedPrint = new Set<IrType>();
  let usesStrF64 = false;
  let usesParseI64 = false;
  let usesParseF64 = false;
  const literalPointers = new Map<string, number>();
  const literalBytes: { ptr: number; bytes: number[] }[] = [];
  let dataOffset = 16;
  const addLiteral = (value: string): number => {
    const existing = literalPointers.get(value);
    if (existing !== undefined) return existing;
    const enc = new TextEncoder().encode(value);
    const ptr = dataOffset;
    const bytes: number[] = [];
    const len = enc.length;
    bytes.push(len & 0xff, (len >>> 8) & 0xff, (len >>> 16) & 0xff, (len >>> 24) & 0xff);
    for (const b of enc) bytes.push(b);
    bytes.push(0);
    literalPointers.set(value, ptr);
    literalBytes.push({ ptr, bytes });
    dataOffset = (ptr + bytes.length + 3) & ~3;
    return ptr;
  };
  const truePtr = addLiteral("true");
  const falsePtr = addLiteral("false");

  const scanExpr = (e: IrExpr): void => {
    switch (e.kind) {
      case "string":
        addLiteral(e.value);
        return;
      case "int":
      case "float":
      case "bool":
      case "var":
        return;
      case "print":
        usedPrint.add(e.argType);
        scanExpr(e.arg);
        return;
      case "call":
        e.args.forEach(scanExpr);
        return;
      case "unary":
        scanExpr(e.operand);
        return;
      case "binary":
        scanExpr(e.left);
        scanExpr(e.right);
        return;
      case "builtin":
        if (e.name === "str" && e.argTypes[0] === "Float") usesStrF64 = true;
        if (e.name === "int" && e.argTypes[0] === "String") usesParseI64 = true;
        if (e.name === "float" && e.argTypes[0] === "String") usesParseF64 = true;
        e.args.forEach(scanExpr);
        return;
      default:
        return;
    }
  };
  const scanBlock = (b: IrBlock): void => {
    for (const s of b.stmts) {
      switch (s.kind) {
        case "let":
          scanExpr(s.init);
          break;
        case "assign":
          scanExpr(s.value);
          break;
        case "if":
          scanExpr(s.cond);
          scanBlock(s.then);
          if (s.else) scanBlock(s.else);
          break;
        case "while":
          scanExpr(s.cond);
          scanBlock(s.body);
          break;
        case "return":
          if (s.value) scanExpr(s.value);
          break;
        case "expr":
          scanExpr(s.expr);
          break;
        default:
          break;
      }
    }
  };
  for (const fn of mod.functions) scanBlock(fn.body);

  // Function types (deduplicated).
  const types: { params: number[]; results: number[] }[] = [];
  const typeKeys = new Map<string, number>();
  const internType = (params: number[], results: number[]): number => {
    const key = `${params.join(",")}=>${results.join(",")}`;
    const existing = typeKeys.get(key);
    if (existing !== undefined) return existing;
    const idx = types.length;
    types.push({ params, results });
    typeKeys.set(key, idx);
    return idx;
  };

  // Imports in a fixed order, only the ones the program uses.
  const importDefs: { mod: string; name: string; typeIdx: number }[] = [];
  const importNames = new Map<IrType, string>();
  const importIdxByName = new Map<string, number>();
  const addImport = (name: string, params: number[], results: number[]): void => {
    const typeIdx = internType(params, results);
    importIdxByName.set(name, importDefs.length);
    importDefs.push({ mod: "env", name, typeIdx });
  };
  for (const t of ["Int", "Float", "Bool", "String"] as IrType[]) {
    if (!usedPrint.has(t)) continue;
    const def = PRINT_IMPORTS[t]!;
    addImport(def.name, def.params, def.results);
    importNames.set(t, def.name);
  }
  if (usesStrF64) addImport("str_f64", [F64], [I32]);
  if (usesParseI64) addImport("parse_i64", [I32], [I64]);
  if (usesParseF64) addImport("parse_f64", [I32], [F64]);

  // Runtime helpers, always present. Their type indices are interned here.
  const helperBase = importDefs.length;
  const helperTypeIdx: Record<HelperName, number> = {
    alloc: internType([I32], [I32]),
    memcpy: internType([I32, I32, I32], []),
    concat: internType([I32, I32], [I32]),
    eq: internType([I32, I32], [I32]),
    from_i64: internType([I64], [I32]),
    from_bool: internType([I32], [I32]),
  };
  const helperIndices: HelperIndices = {
    alloc: helperBase + 0,
    memcpy: helperBase + 1,
    concat: helperBase + 2,
    eq: helperBase + 3,
    from_i64: helperBase + 4,
    from_bool: helperBase + 5,
  };
  const fnBase = helperBase + HELPER_ORDER.length;

  // Defined functions.
  const fnTypeIdx = new Map<string, number>();
  const fnIndices = new Map<string, number>();
  for (let k = 0; k < mod.functions.length; k++) {
    const fn: IrFunction = mod.functions[k]!;
    const params = fn.params.map((p) => valtypeOf(p.type));
    if (params.some((p) => p === null)) throw new Error(`internal error: bad parameter type in ${fn.name}`);
    const ret = valtypeOf(fn.returnType);
    fnTypeIdx.set(fn.name, internType(params as number[], ret === null ? [] : [ret]));
    fnIndices.set(fn.name, fnBase + k);
  }

  const heapStart = (dataOffset + 7) & ~7;
  const minPages = Math.max(1, Math.ceil((heapStart + 4096) / 65536));

  const sections: { id: number; data: number[] }[] = [];

  // Type section.
  {
    const w = new Writer();
    w.uleb(types.length);
    for (const t of types) {
      w.byte(0x60);
      w.uleb(t.params.length);
      for (const p of t.params) w.byte(p);
      w.uleb(t.results.length);
      for (const r of t.results) w.byte(r);
    }
    sections.push({ id: 1, data: w.bytes });
  }

  // Import section.
  if (importDefs.length > 0) {
    const w = new Writer();
    w.uleb(importDefs.length);
    for (const imp of importDefs) {
      w.str(imp.mod);
      w.str(imp.name);
      w.byte(0x00); // function
      w.uleb(imp.typeIdx);
    }
    sections.push({ id: 2, data: w.bytes });
  }

  // Function section: helpers then user functions.
  {
    const w = new Writer();
    w.uleb(HELPER_ORDER.length + mod.functions.length);
    for (const name of HELPER_ORDER) w.uleb(helperTypeIdx[name]);
    for (const fn of mod.functions) w.uleb(fnTypeIdx.get(fn.name)!);
    sections.push({ id: 3, data: w.bytes });
  }

  // Memory section: one memory.
  {
    const w = new Writer();
    w.uleb(1);
    w.byte(0x00); // no maximum
    w.uleb(minPages);
    sections.push({ id: 5, data: w.bytes });
  }

  // Global section: one mutable i32 heap pointer.
  {
    const w = new Writer();
    w.uleb(1);
    w.byte(I32);
    w.byte(0x01); // mutable
    w.byte(0x41);
    w.sleb(BigInt(heapStart), 32);
    w.byte(0x0b);
    sections.push({ id: 6, data: w.bytes });
  }

  // Export section: user functions, memory, __vel_alloc.
  {
    const exported = mod.functions.filter((f) => !f.name.includes("$"));
    const w = new Writer();
    w.uleb(exported.length + 2);
    for (const fn of exported) {
      w.str(fn.name);
      w.byte(0x00);
      w.uleb(fnIndices.get(fn.name)!);
    }
    w.str("memory");
    w.byte(0x02); // memory
    w.uleb(0);
    w.str("__vel_alloc");
    w.byte(0x00);
    w.uleb(helperIndices.alloc);
    sections.push({ id: 7, data: w.bytes });
  }

  // Code section: helper bodies then user function bodies.
  {
    const w = new Writer();
    const bodies: number[][] = [];
    bodies.push(...helperBodies(helperIndices, truePtr, falsePtr));
    const ctx: WasmContext = {
      fnIndex: (name) => {
        const idx = fnIndices.get(name);
        if (idx === undefined) throw new Error(`internal error: unknown function ${name}`);
        return idx;
      },
      importIndex: (name) => {
        const idx = importIdxByName.get(name);
        if (idx === undefined) throw new Error(`internal error: missing import ${name}`);
        return idx;
      },
      helperIndex: (which) => helperIndices[which],
      literalPtr: (value) => {
        const ptr = literalPointers.get(value);
        if (ptr === undefined) throw new Error(`internal error: missing string literal`);
        return ptr;
      },
      importNames,
    };
    for (const fn of mod.functions) {
      const f = new WasmFunction(fn, ctx);
      f.block(fn.body);
      bodies.push(f.finish());
    }
    w.vec(bodies);
    sections.push({ id: 10, data: w.bytes });
  }

  // Data section: string literals.
  {
    const w = new Writer();
    w.uleb(literalBytes.length);
    for (const item of literalBytes) {
      w.byte(0x00); // active, memory 0
      w.byte(0x41);
      w.sleb(BigInt(item.ptr), 32);
      w.byte(0x0b);
      w.vec(item.bytes.map((b) => [b]));
    }
    sections.push({ id: 11, data: w.bytes });
  }

  // Module.
  const out = new Writer();
  out.raw([0x00, 0x61, 0x73, 0x6d]); // magic
  out.raw([0x01, 0x00, 0x00, 0x00]); // version 1
  for (const s of sections) {
    out.byte(s.id);
    out.uleb(s.data.length);
    out.raw(s.data);
  }
  return new Uint8Array(out.bytes);
}
