// WebAssembly back end: writes a .wasm binary directly (no external assembler).
// Supports Int (i64), Float (f64), Bool (i32), Unit, String, List<T>, structs,
// enums and match. All heap types are i32 pointers into linear memory.
//
// Memory (v0.5): every heap block has a 16-byte header before the payload:
//   +0 refcount (i32, -1 for immortal string literals), +4 block size in bytes,
//   +8 kind (reserved), +12 next free block pointer (when free).
// The payload pointer is what a String/List/struct/enum value holds.
// A String payload is: 4-byte little-endian byte length, UTF-8 bytes, NUL.
// A List payload is: len (i64), cap (i64), data pointer (i32); each element
// takes one 8-byte slot. Struct payloads are 8 bytes per field in declaration
// order. Enum payloads are tag (i32 in an 8-byte slot) then 8 bytes per field.
//
// Runtime helpers implement a size-class free-list allocator (bump memory plus
// O(1) reuse of freed blocks), reference counting (retain on copy, release at
// scope end and after temporaries), and a trial-deletion cycle collector whose
// byte budget is set from the live heap bytes after each collection.
// See docs/spec/04-memory.md.

import { err } from "./diagnostics.ts";
import type { IrBlock, IrExpr, IrFunction, IrMatchArm, IrModule, IrPattern, IrStmt, IrType } from "./ir.ts";
import { exprType, isFnType, listElemType, isMapType, isSetType, mapTypeParts, setElemType, keyKindOf, parseFnType } from "./ir.ts";
import { WEB_CALLBACK_OPS, WEB_FUNCTION_ORDER, WEB_FUNCTIONS, webImportName } from "./web.ts";

const I32 = 0x7f;
const I64 = 0x7e;
const F64 = 0x7c;

const HEADER = 16;
const SLOT = 8;
// Segregated free-list bins live in low linear memory (zero-initialized, before literals).
const BIN_BASE = 16;
const BIN_COUNT = 512;

const HOST_BUILTIN_IMPORTS: Record<string, string> = {
  split: "str_split",
  join: "str_join",
  trim: "str_trim",
  replace: "str_replace",
  starts_with: "str_starts_with",
  ends_with: "str_ends_with",
  upper: "str_upper",
  lower: "str_lower",
  char_at: "str_char_at",
  byte_at: "str_byte_at",
  from_codepoint: "from_codepoint",
  sort: "list_sort",
  pow: "pow_f64",
  round: "round_f64",
  random: "random_f64",
  "math.pow": "pow_f64",
  "math.round": "round_f64",
  "math.exp": "exp_f64",
  "math.log": "log_f64",
  "math.log10": "log10_f64",
  "math.sin": "sin_f64",
  "math.cos": "cos_f64",
  "math.tan": "tan_f64",
  "math.hypot": "hypot_f64",
  "__time__now_ms": "time_now_ms",
  "__time__now_secs": "time_now_secs",
};

const EXTRA_IMPORT_SIGS: Record<string, { params: number[]; results: number[] }> = {
  str_split: { params: [I32, I32], results: [I32] },
  str_join: { params: [I32, I32], results: [I32] },
  str_trim: { params: [I32], results: [I32] },
  str_replace: { params: [I32, I32, I32], results: [I32] },
  str_contains: { params: [I32, I32], results: [I32] },
  str_index_of: { params: [I32, I32], results: [I64] },
  str_starts_with: { params: [I32, I32], results: [I32] },
  str_ends_with: { params: [I32, I32], results: [I32] },
  str_upper: { params: [I32], results: [I32] },
  str_lower: { params: [I32], results: [I32] },
  str_char_at: { params: [I32, I64], results: [I32] },
  str_byte_at: { params: [I32, I64], results: [I64] },
  from_codepoint: { params: [I64], results: [I32] },
  str_slice: { params: [I32, I64, I64], results: [I32] },
  list_index_of: { params: [I32, I64, I32], results: [I64] },
  list_sort: { params: [I32, I32], results: [I32] },
  pow_f64: { params: [F64, F64], results: [F64] },
  exp_f64: { params: [F64], results: [F64] },
  log_f64: { params: [F64], results: [F64] },
  log10_f64: { params: [F64], results: [F64] },
  sin_f64: { params: [F64], results: [F64] },
  cos_f64: { params: [F64], results: [F64] },
  tan_f64: { params: [F64], results: [F64] },
  hypot_f64: { params: [F64, F64], results: [F64] },
  round_f64: { params: [F64], results: [F64] },
  random_f64: { params: [I64], results: [F64] },
  time_now_ms: { params: [], results: [I64] },
  time_now_secs: { params: [], results: [I64] },
  web_on_closure: { params: [I64, I32, I32, I32], results: [] },
  web_fetch: { params: [I32, I64, I32, I32], results: [] },
  web_set_timeout: { params: [I64, I32], results: [I64] },
  web_set_interval: { params: [I64, I32], results: [I64] },
  web_clear_timeout: { params: [I64], results: [] },
  web_clear_interval: { params: [I64], results: [] },
  web_paste_text: { params: [I32], results: [] },
  web_ws_open: { params: [I32, I32, I32, I32, I32, I32], results: [I64] },
  web_ws_send_binary: { params: [I64, I32], results: [I32] },
  web_animation_start: { params: [I64, I32], results: [] },
  io_args: { params: [], results: [I32] },
};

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

  load32(offset = 0): void {
    this.byte(0x28);
    this.uleb(2);
    this.uleb(offset);
  }

  load64(offset = 0): void {
    this.byte(0x29);
    this.uleb(3);
    this.uleb(offset);
  }

  store32(offset = 0): void {
    this.byte(0x36);
    this.uleb(2);
    this.uleb(offset);
  }

  store64(offset = 0): void {
    this.byte(0x37);
    this.uleb(3);
    this.uleb(offset);
  }

  loadF64(offset = 0): void {
    this.byte(0x2b);
    this.uleb(3);
    this.uleb(offset);
  }

  storeF64(offset = 0): void {
    this.byte(0x39);
    this.uleb(3);
    this.uleb(offset);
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

/** Small instruction builder for Wasm function bodies. */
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

  load64(offset = 0): void {
    this.byte(0x29);
    this.uleb(3);
    this.uleb(offset);
  }

  store32(offset = 0): void {
    this.byte(0x36);
    this.uleb(2);
    this.uleb(offset);
  }

  store64(offset = 0): void {
    this.byte(0x37);
    this.uleb(3);
    this.uleb(offset);
  }

  loadF64(offset = 0): void {
    this.byte(0x2b);
    this.uleb(3);
    this.uleb(offset);
  }

  storeF64(offset = 0): void {
    this.byte(0x39);
    this.uleb(3);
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

  elseOp(): void {
    this.byte(0x05);
  }

  end(): void {
    this.byte(0x0b);
  }
}

type HelperName =
  | "alloc"
  | "free_raw"
  | "retain"
  | "drop_string"
  | "str_hash"
  | "memcpy"
  | "concat"
  | "eq"
  | "from_i64"
  | "from_bool"
  | "list_new"
  | "list_push"
  | "list_len"
  | "list_at"
  | "list_pop"
  | "list_insert"
  | "list_remove"
  | "drop_closure"
  | "map_new"
  | "map_hash"
  | "map_find"
  | "map_grow"
  | "map_insert"
  | "map_get"
  | "map_remove"
  | "map_len"
  | "map_collect";

const RUNTIME_ORDER: HelperName[] = [
  "alloc",
  "free_raw",
  "retain",
  "drop_string",
  "str_hash",
  "memcpy",
  "concat",
  "eq",
  "from_i64",
  "from_bool",
  "list_new",
  "list_push",
  "list_len",
  "list_at",
  "list_pop",
  "list_insert",
  "list_remove",
  "drop_closure",
  "map_new",
  "map_hash",
  "map_find",
  "map_grow",
  "map_insert",
  "map_get",
  "map_remove",
  "map_len",
  "map_collect",
];

type HelperIndices = Record<HelperName, number>;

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

function helperBodies(h: HelperIndices, truePtr: number, falsePtr: number, closureDropType: number, keyHashType: number, keyEqType: number, profiling = false, listOobIdx = -1): number[][] {
  const bodies: number[][] = [];

  // __vel_alloc(size: i32) -> i32. Size-class free-list allocator with a bump top.
  // Blocks are grouped by total size (8-byte units up to BIN_COUNT-1, then one
  // shared large bin). Common small allocations take the head of their exact
  // bin in O(1), avoiding both whole-list best-fit scans and fragmentation.
  // Locals: 1 total, 2 class, 3 reserved, 4 block, 5 rem, 6 remainder block, 7 binIndex.
  {
    const c = new Code();
    c.lget(0);
    c.i32(HEADER + 7);
    c.op(0x6a);
    c.i32(-8);
    c.op(0x71);
    c.lset(1);
    // Track allocated bytes since the last collection (g2), not just allocation count.
    c.gget(2);
    c.lget(1);
    c.op(0x6a);
    c.gset(2);
    if (profiling) {
      // Real runtime counters: allocation count and allocated block bytes.
      c.gget(4);
      c.i64(1n);
      c.op(0x7c);
      c.gset(4);
      c.gget(5);
      c.lget(1);
      c.op(0xad);
      c.op(0x7c);
      c.gset(5);
    }
    // class = min(total / 8, BIN_COUNT - 1)
    c.lget(1);
    c.i32(3);
    c.op(0x76); // i32.shr_u
    c.lset(2);
    c.lget(2);
    c.i32(BIN_COUNT - 1);
    c.op(0x4b); // i32.gt_u
    c.ifVoid();
    c.i32(BIN_COUNT - 1);
    c.lset(2);
    c.end();
    // Scan bins from the requested class upward; inside each bin take the first
    // block large enough for this request.
    c.lget(2);
    c.lset(7);
    c.i32(0);
    c.lset(4);
    c.blockVoid();
    c.loopVoid();
    c.lget(7);
    c.i32(BIN_COUNT);
    c.op(0x4f); // i32.ge_u
    c.brIf(1);
    c.i32(BIN_BASE);
    c.lget(7);
    c.i32(2);
    c.op(0x74);
    c.op(0x6a);
    c.load32(0);
    c.lset(8);
    c.i32(0);
    c.lset(3);
    c.blockVoid();
    c.loopVoid();
    c.lget(8);
    c.op(0x45);
    c.brIf(1);
    c.lget(8);
    c.load32(4);
    c.lget(1);
    c.op(0x4f); // i32.ge_u
    c.ifVoid();
    c.lget(8);
    c.lset(4);
    c.lget(3);
    c.op(0x45);
    c.ifVoid();
    c.i32(BIN_BASE);
    c.lget(7);
    c.i32(2);
    c.op(0x74);
    c.op(0x6a);
    c.lget(8);
    c.load32(12);
    c.store32(0);
    c.elseOp();
    c.lget(3);
    c.lget(8);
    c.load32(12);
    c.store32(12);
    c.end();
    c.br(4);
    c.end();
    c.lget(8);
    c.lset(3);
    c.lget(8);
    c.load32(12);
    c.lset(8);
    c.br(0);
    c.end();
    c.end();
    c.lget(7);
    c.i32(1);
    c.op(0x6a);
    c.lset(7);
    c.br(0);
    c.end();
    c.end();
    // No block fits: bump path.
    c.lget(4);
    c.op(0x45);
    c.ifVoid();
    c.gget(0);
    c.lset(4);
    c.lget(4);
    c.lget(1);
    c.op(0x6a);
    c.gset(0);
    c.gget(0);
    c.op(0x3f, 0x00);
    c.i32(16);
    c.op(0x74);
    c.op(0x4b); // i32.gt_u
    c.ifVoid();
    c.gget(0);
    c.op(0x3f, 0x00);
    c.i32(16);
    c.op(0x74);
    c.op(0x6b);
    c.i32(65535);
    c.op(0x6a);
    c.i32(16);
    c.op(0x76);
    c.op(0x40, 0x00);
    c.op(0x1a);
    c.end();
    c.lget(4);
    c.i32(1);
    c.store32(0);
    c.lget(4);
    c.lget(1);
    c.store32(4);
    c.lget(4);
    c.i32(0);
    c.store32(8);
    c.lget(4);
    c.i32(0);
    c.store32(12);
    c.lget(4);
    c.i32(HEADER);
    c.op(0x6a);
    c.op(0x0f);
    c.end();
    // Split the chosen block if the remainder is at least 32 bytes.
    c.lget(4);
    c.load32(4);
    c.lget(1);
    c.op(0x6b);
    c.lset(5);
    c.lget(5);
    c.i32(32);
    c.op(0x4f); // i32.ge_u
    c.ifVoid();
    c.lget(4);
    c.lget(1);
    c.store32(4);
    c.lget(4);
    c.lget(1);
    c.op(0x6a);
    c.lset(6);
    c.lget(6);
    c.lget(5);
    c.store32(4);
    c.lget(6);
    c.i32(-1);
    c.store32(8);
    // Push the remainder into its size-class bin.
    c.lget(5);
    c.i32(3);
    c.op(0x76);
    c.lset(7);
    c.lget(7);
    c.i32(BIN_COUNT - 1);
    c.op(0x4b);
    c.ifVoid();
    c.i32(BIN_COUNT - 1);
    c.lset(7);
    c.end();
    c.lget(6);
    c.i32(BIN_BASE);
    c.lget(7);
    c.i32(2);
    c.op(0x74);
    c.op(0x6a);
    c.load32(0);
    c.store32(12);
    c.i32(BIN_BASE);
    c.lget(7);
    c.i32(2);
    c.op(0x74);
    c.op(0x6a);
    c.lget(6);
    c.store32(0);
    c.end();
    c.lget(4);
    c.i32(1);
    c.store32(0);
    c.lget(4);
    c.i32(0);
    c.store32(8);
    c.lget(4);
    c.i32(0);
    c.store32(12);
    c.lget(4);
    c.i32(HEADER);
    c.op(0x6a);
    bodies.push(bodyBytes([I32, I32, I32, I32, I32, I32, I32, I32], c));
  }

  // free_raw(ptr): push the block into its size-class bin.
  {
    const c = new Code();
    // locals 1 block i32, 2 class i32
    c.lget(0);
    c.i32(HEADER);
    c.op(0x6b);
    c.lset(1);
    c.lget(1);
    c.i32(-1);
    c.store32(8);
    c.lget(1);
    c.load32(4);
    c.i32(3);
    c.op(0x76);
    c.lset(2);
    c.lget(2);
    c.i32(BIN_COUNT - 1);
    c.op(0x4b);
    c.ifVoid();
    c.i32(BIN_COUNT - 1);
    c.lset(2);
    c.end();
    c.lget(1);
    c.i32(BIN_BASE);
    c.lget(2);
    c.i32(2);
    c.op(0x74);
    c.op(0x6a);
    c.load32(0);
    c.store32(12);
    c.i32(BIN_BASE);
    c.lget(2);
    c.i32(2);
    c.op(0x74);
    c.op(0x6a);
    c.lget(1);
    c.store32(0);
    bodies.push(bodyBytes([I32, I32], c));
  }

  // retain(ptr) -> ptr: add one reference unless ptr is 0 or immortal.
  {
    const c = new Code();
    c.lget(0);
    c.op(0x45);
    c.ifVoid();
    c.i32(0);
    c.op(0x0f);
    c.end();
    c.lget(0);
    c.i32(HEADER);
    c.op(0x6b);
    c.load32(0);
    c.lset(1);
    c.lget(1);
    c.i32(0);
    c.op(0x48); // i32.lt_s
    c.ifVoid();
    c.lget(0);
    c.op(0x0f);
    c.end();
    c.lget(0);
    c.i32(HEADER);
    c.op(0x6b);
    c.lget(1);
    c.i32(1);
    c.op(0x6a);
    c.store32(0);
    c.lget(0);
    bodies.push(bodyBytes([I32], c));
  }

  // drop_string(ptr): release one reference, free the block at zero.
  {
    const c = new Code();
    c.lget(0);
    c.op(0x45);
    c.ifVoid();
    c.op(0x0f);
    c.end();
    c.lget(0);
    c.i32(HEADER);
    c.op(0x6b);
    c.load32(0);
    c.lset(1);
    c.lget(1);
    c.i32(0);
    c.op(0x48);
    c.ifVoid();
    c.op(0x0f);
    c.end();
    c.lget(1);
    c.i32(1);
    c.op(0x6b);
    c.lset(1);
    c.lget(0);
    c.i32(HEADER);
    c.op(0x6b);
    c.lget(1);
    c.store32(0);
    c.lget(1);
    c.op(0x45);
    c.ifVoid();
    c.lget(0);
    c.call(h.free_raw);
    c.end();
    bodies.push(bodyBytes([I32, I32], c));
  }

  // str_hash(ptr) -> FNV-1a hash of the UTF-8 bytes.
  {
    const c = new Code();
    c.lget(0);
    c.load32(0);
    c.op(0xad);
    c.lset(2);
    c.i64(0x14650fb0739d0383n);
    c.lset(3);
    c.i64(0n);
    c.lset(1);
    c.blockVoid();
    c.loopVoid();
    c.lget(1);
    c.lget(2);
    c.op(0x59);
    c.brIf(1);
    c.lget(3);
    c.lget(0);
    c.i32(4);
    c.op(0x6a);
    c.lget(1);
    c.op(0xa7);
    c.op(0x6a);
    c.load8u(0);
    c.op(0xad);
    c.op(0x85);
    c.i64(0x100000001b3n);
    c.op(0x7e);
    c.lset(3);
    c.lget(1);
    c.i64(1n);
    c.op(0x7c);
    c.lset(1);
    c.br(0);
    c.end();
    c.end();
    c.lget(3);
    bodies.push(bodyBytes([I64, I64, I64], c));
  }

  // memcpy(dst, src, n): copy n bytes.
  {
    const c = new Code();
    c.i32(0);
    c.lset(3);
    c.blockVoid();
    c.loopVoid();
    c.lget(3);
    c.lget(2);
    c.op(0x4f);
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

  // vel_str_concat(a, b) -> String. Takes ownership of neither argument.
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
    if (profiling) {
      c.gget(7);
      c.lget(5);
      c.op(0xad);
      c.op(0x7c);
      c.gset(7);
    }
    c.lget(5);
    c.i32(5);
    c.op(0x6a);
    c.call(h.alloc);
    c.lset(4);
    c.lget(4);
    c.i32(-8);
    c.op(0x6a);
    c.i32(1);
    c.store32(0);
    c.lget(4);
    c.lget(5);
    c.store32(0);
    c.lget(4);
    c.i32(4);
    c.op(0x6a);
    c.lget(0);
    c.i32(4);
    c.op(0x6a);
    c.lget(2);
    c.call(h.memcpy);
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
    c.op(0x47);
    c.ifVoid();
    c.i32(0);
    c.op(0x0f);
    c.end();
    c.i32(0);
    c.lset(4);
    c.blockVoid();
    c.loopVoid();
    c.lget(4);
    c.lget(2);
    c.op(0x4f);
    c.brIf(1);
    c.lget(0);
    c.lget(4);
    c.op(0x6a);
    c.load8u(4);
    c.lget(1);
    c.lget(4);
    c.op(0x6a);
    c.load8u(4);
    c.op(0x47);
    c.ifVoid();
    c.i32(0);
    c.op(0x0f);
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
    c.lget(0);
    c.i64(0n);
    c.op(0x53);
    c.lset(1);
    c.lget(1);
    c.ifResult(I64);
    c.i64(0n);
    c.lget(0);
    c.op(0x7d);
    c.op(0x05);
    c.lget(0);
    c.end();
    c.lset(2);
    c.i32(1);
    c.lset(3);
    c.lget(2);
    c.lset(7);
    c.blockVoid();
    c.loopVoid();
    c.lget(7);
    c.i64(10n);
    c.op(0x5a);
    c.op(0x45);
    c.brIf(1);
    c.lget(7);
    c.i64(10n);
    c.op(0x80);
    c.lset(7);
    c.lget(3);
    c.i32(1);
    c.op(0x6a);
    c.lset(3);
    c.br(0);
    c.end();
    c.end();
    c.lget(3);
    c.lget(1);
    c.op(0x6a);
    c.lset(5);
    c.lget(5);
    c.i32(5);
    c.op(0x6a);
    c.call(h.alloc);
    c.lset(4);
    c.lget(4);
    c.i32(-8);
    c.op(0x6a);
    c.i32(1);
    c.store32(0);
    c.lget(4);
    c.lget(5);
    c.store32(0);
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
    c.op(0x82);
    c.op(0xa7);
    c.i32(48);
    c.op(0x6a);
    c.store8(0);
    c.lget(7);
    c.i64(10n);
    c.op(0x80);
    c.lset(7);
    c.lget(6);
    c.i32(1);
    c.op(0x6b);
    c.lset(6);
    c.lget(7);
    c.op(0x50);
    c.op(0x45);
    c.brIf(0);
    c.end();
    c.end();
    c.lget(1);
    c.ifVoid();
    c.lget(4);
    c.i32(4);
    c.op(0x6a);
    c.i32(45);
    c.store8(0);
    c.end();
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

  // vel_str_from_bool(b) -> String (static "true" or "false").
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

  // list_new(kind: i32) -> List payload pointer. len=0, cap=0, data=0.
  {
    const c = new Code();
    c.i32(24);
    c.call(h.alloc);
    c.lset(1);
    // stamp the object kind in the header (payload - 8)
    c.lget(1);
    c.i32(-8);
    c.op(0x6a);
    c.lget(0);
    c.store32(0);
    c.lget(1);
    c.i64(0n);
    c.store64(0);
    c.lget(1);
    c.i64(0n);
    c.store64(8);
    c.lget(1);
    c.i32(0);
    c.store32(16);
    c.lget(1);
    bodies.push(bodyBytes([I32], c));
  }

  // list_push(list: i32, value: i64).
  // Locals: 2 len i64, 3 cap i64, 4 newCap i64, 5 newData i32.
  {
    const c = new Code();
    c.lget(0);
    c.load64(0);
    c.lset(2);
    c.lget(0);
    c.load64(8);
    c.lset(3);
    c.lget(2);
    c.lget(3);
    c.op(0x51); // i64.eq
    c.ifVoid();
    c.lget(3);
    c.i64(0n);
    c.op(0x51);
    c.ifResult(I64);
    c.i64(4n);
    c.elseOp();
    c.lget(3);
    c.i64(2n);
    c.op(0x7e);
    c.end();
    c.lset(4);
    c.lget(4);
    c.i64(8n);
    c.op(0x7e);
    c.op(0xa7);
    c.call(h.alloc);
    c.lset(5);
    c.lget(2);
    c.i64(0n);
    c.op(0x55); // i64.gt_s
    c.ifVoid();
    c.lget(5);
    c.lget(0);
    c.load32(16);
    c.lget(2);
    c.i64(8n);
    c.op(0x7e);
    c.op(0xa7);
    c.call(h.memcpy);
    c.end();
    c.lget(0);
    c.load32(16);
    c.op(0x45);
    c.op(0x45);
    c.ifVoid();
    c.lget(0);
    c.load32(16);
    c.call(h.free_raw);
    c.end();
    c.lget(0);
    c.lget(5);
    c.store32(16);
    c.lget(0);
    c.lget(4);
    c.store64(8);
    c.end();
    c.lget(0);
    c.load32(16);
    c.lget(2);
    c.i64(8n);
    c.op(0x7e);
    c.op(0xa7);
    c.op(0x6a);
    c.lget(1);
    c.store64(0);
    c.lget(0);
    c.lget(2);
    c.i64(1n);
    c.op(0x7c);
    c.store64(0);
    bodies.push(bodyBytes([I64, I64, I64, I32], c));
  }

  // list_len(list: i32) -> i64.
  {
    const c = new Code();
    c.lget(0);
    c.load64(0);
    bodies.push(bodyBytes([], c));
  }

  // list_at(list: i32, index: i64) -> i32 address of the 8-byte element slot.
  {
    const c = new Code();
    c.lget(1);
    c.i64(0n);
    c.op(0x53); // i64.lt_s
    c.ifVoid();
    if (listOobIdx >= 0) {
      c.lget(1);
      c.lget(0);
      c.load64(0);
      c.call(listOobIdx);
    }
    c.op(0x00);
    c.end();
    c.lget(1);
    c.lget(0);
    c.load64(0);
    c.op(0x59); // i64.ge_s
    c.ifVoid();
    if (listOobIdx >= 0) {
      c.lget(1);
      c.lget(0);
      c.load64(0);
      c.call(listOobIdx);
    }
    c.op(0x00);
    c.end();
    c.lget(0);
    c.load32(16);
    c.lget(1);
    c.i64(8n);
    c.op(0x7e);
    c.op(0xa7);
    c.op(0x6a);
    bodies.push(bodyBytes([], c));
  }

  // list_pop(list: i32) -> i64. Traps on an empty list.
  {
    const c = new Code();
    c.lget(0);
    c.load64(0);
    c.op(0x50);
    c.ifVoid();
    c.op(0x00);
    c.end();
    c.lget(0);
    c.lget(0);
    c.load64(0);
    c.i64(1n);
    c.op(0x7d);
    c.store64(0);
    c.lget(0);
    c.load32(16);
    c.lget(0);
    c.load64(0);
    c.i64(8n);
    c.op(0x7e);
    c.op(0xa7);
    c.op(0x6a);
    c.load64(0);
    bodies.push(bodyBytes([], c));
  }

  // list_insert(list: i32, index: i64, value: i64). Traps when index is out of range.
  {
    const c = new Code();
    // local3 = old length, local4 = j, local5 = address
    c.lget(1);
    c.i64(0n);
    c.op(0x53);
    c.ifVoid();
    c.op(0x00);
    c.end();
    c.lget(0);
    c.load64(0);
    c.lset(3);
    c.lget(1);
    c.lget(3);
    c.op(0x55); // i64.gt_s
    c.ifVoid();
    c.op(0x00);
    c.end();
    c.lget(0);
    c.i64(0n);
    c.call(h.list_push);
    c.lget(3);
    c.lset(4);
    c.blockVoid();
    c.loopVoid();
    c.lget(1);
    c.lget(4);
    c.op(0x53); // index < j?
    c.op(0x45);
    c.brIf(1);
    c.lget(0);
    c.load32(16);
    c.lget(4);
    c.i64(8n);
    c.op(0x7e);
    c.op(0xa7);
    c.op(0x6a);
    c.lset(5);
    c.lget(5);
    c.lget(5);
    c.i32(8);
    c.op(0x6b);
    c.load64(0);
    c.store64(0);
    c.lget(4);
    c.i64(1n);
    c.op(0x7d);
    c.lset(4);
    c.br(0);
    c.end();
    c.end();
    c.lget(0);
    c.load32(16);
    c.lget(1);
    c.i64(8n);
    c.op(0x7e);
    c.op(0xa7);
    c.op(0x6a);
    c.lset(5);
    c.lget(5);
    c.lget(2);
    c.store64(0);
    bodies.push(bodyBytes([I64, I64, I32], c));
  }

  // list_remove(list: i32, index: i64) -> i64. Traps when index is out of range.
  {
    const c = new Code();
    // local2 = result, local3 = length, local4 = address
    c.lget(1);
    c.i64(0n);
    c.op(0x53);
    c.ifVoid();
    c.op(0x00);
    c.end();
    c.lget(0);
    c.load64(0);
    c.lset(3);
    c.lget(1);
    c.lget(3);
    c.op(0x59); // index >= len
    c.ifVoid();
    c.op(0x00);
    c.end();
    c.lget(0);
    c.load32(16);
    c.lget(1);
    c.i64(8n);
    c.op(0x7e);
    c.op(0xa7);
    c.op(0x6a);
    c.lset(4);
    c.lget(4);
    c.load64(0);
    c.lset(2);
    c.lget(3);
    c.lget(1);
    c.op(0x7d);
    c.i64(1n);
    c.op(0x7d);
    c.i64(8n);
    c.op(0x7e);
    c.op(0xa7);
    c.i32(0);
    c.op(0x4b); // i32.gt_s (count > 0)
    c.ifVoid();
    c.lget(4);
    c.lget(4);
    c.i32(8);
    c.op(0x6a);
    c.lget(3);
    c.lget(1);
    c.op(0x7d);
    c.i64(1n);
    c.op(0x7d);
    c.i64(8n);
    c.op(0x7e);
    c.op(0xa7);
    c.call(h.memcpy);
    c.end();
    c.lget(0);
    c.lget(3);
    c.i64(1n);
    c.op(0x7d);
    c.store64(0);
    c.lget(2);
    bodies.push(bodyBytes([I64, I64, I32], c));
  }

  // drop_closure(ptr): release; at zero call the env-drop table entry, then free.
  {
    const c = new Code();
    emitReleasePrologue(c);
    c.lget(0);
    c.lget(0);
    c.load32(SLOT);
    c.op(0x11);
    c.uleb(closureDropType);
    c.uleb(0);
    c.lget(0);
    c.call(h.free_raw);
    bodies.push(bodyBytes([I32], c));
  }


  // ---- v0.16 Map/Set hash table helpers ----
  // Payload layout (80 bytes, all fields i64 slots):
  //   0 len, 8 cap, 16 keysPtr, 24 valsPtr, 32 bucketsPtr, 40 bucketCap,
  //   48 kind (0 Int, 1 Float, 2 String), 56 scratchOldKey, 64 scratchOldVal,
  //   72 scratchFoundVal. Keys/vals arrays hold one 8-byte slot per entry.

  // map_new(kind, keyHashTablePos, keyEqTablePos) -> map pointer
  {
    const c = new Code();
    c.i32(96);
    c.call(h.alloc);
    c.lset(4);
    for (const off of [0, 8, 16, 24, 32, 40, 48, 56, 64, 72, 80, 88]) {
      c.lget(4);
      c.i64(0n);
      c.store64(off);
    }
    c.lget(4);
    c.i32(-8);
    c.op(0x6a);
    c.lget(3);
    c.store32(0);
    c.lget(4);
    c.lget(0);
    c.store64(48);
    c.lget(4);
    c.lget(1);
    c.store32(80);
    c.lget(4);
    c.lget(2);
    c.store32(84);
    c.lget(4);
    bodies.push(bodyBytes([I32], c));
  }

  // map_hash(map, keyBits) -> i64
  {
    const c = new Code();
    // kind == 3 (struct key): call the user hash wrapper via table at map+80
    c.lget(0);
    c.load64(48);
    c.i64(3n);
    c.op(0x51);
    c.ifVoid();
    c.lget(1);
    c.op(0xa7);
    c.lget(0);
    c.load32(80);
    c.op(0x11);
    c.uleb(keyHashType);
    c.uleb(0);
    c.op(0x0f);
    c.end();
    // if kind == 2: FNV-1a over String UTF-8 bytes
    c.lget(0);
    c.load64(48);
    c.i64(2n);
    c.op(0x51);
    c.ifVoid();
    c.lget(1);
    c.op(0xa7);
    c.load32(0);
    c.op(0xad);
    c.lset(5);
    c.i64(0x14650fb0739d0383n);
    c.lset(2);
    c.i64(0n);
    c.lset(4);
    c.blockVoid();
    c.loopVoid();
    if (profiling) {
      c.gget(9);
      c.i64(1n);
      c.op(0x7c);
      c.gset(9);
    }
    c.lget(4);
    c.lget(5);
    c.op(0x59);
    c.brIf(1);
    c.lget(2);
    c.lget(1);
    c.op(0xa7);
    c.i32(4);
    c.op(0x6a);
    c.lget(4);
    c.op(0xa7);
    c.op(0x6a);
    c.load8u(0);
    c.op(0xad);
    c.op(0x85);
    c.i64(0x100000001b3n);
    c.op(0x7e);
    c.lset(2);
    c.lget(4);
    c.i64(1n);
    c.op(0x7c);
    c.lset(4);
    c.br(0);
    c.end();
    c.end();
    c.lget(2);
    c.op(0x0f);
    c.end();
    // non-String: normalize -0.0 bits, then mix
    c.lget(1);
    c.lset(2);
    c.lget(0);
    c.load64(48);
    c.i64(1n);
    c.op(0x51);
    c.ifVoid();
    c.lget(2);
    c.i64(-9223372036854775808n);
    c.op(0x51);
    c.ifVoid();
    c.i64(0n);
    c.lset(2);
    c.end();
    c.end();
    c.lget(2);
    c.lget(2);
    c.i64(30n);
    c.op(0x88);
    c.op(0x85);
    c.lset(2);
    c.lget(2);
    c.i64(0xbf58476d1ce4e5b9n);
    c.op(0x7e);
    c.lset(2);
    c.lget(2);
    c.lget(2);
    c.i64(27n);
    c.op(0x88);
    c.op(0x85);
    c.lset(2);
    c.lget(2);
    c.i64(0x94d049bb133111ebn);
    c.op(0x7e);
    c.lset(2);
    c.lget(2);
    c.lget(2);
    c.i64(31n);
    c.op(0x88);
    c.op(0x85);
    c.lset(2);
    c.lget(2);
    bodies.push(bodyBytes([I64, I64, I64, I64], c));
  }

  // map_find(map, keyBits) -> entry index + 1, or 0 when absent
  {
    const c = new Code();
    if (profiling) {
      c.gget(10);
      c.i64(1n);
      c.op(0x7c);
      c.gset(10);
    }
    const emitKeyAt = (slotLocal: number, oneBased: boolean): void => {
      c.lget(0);
      c.load64(16);
      c.op(0xa7);
      c.lget(slotLocal);
      if (oneBased) {
        c.i64(1n);
        c.op(0x7d);
      }
      c.i64(8n);
      c.op(0x7e);
      c.op(0xa7);
      c.op(0x6a);
    };
    c.lget(0);
    c.load64(40);
    c.i64(0n);
    c.op(0x51);
    c.ifVoid();
    c.i32(0);
    c.op(0x0f);
    c.end();
    c.lget(0);
    c.load64(40);
    c.i64(1n);
    c.op(0x7d);
    c.lset(2);
    c.lget(0);
    c.lget(1);
    c.call(h.map_hash);
    c.lget(2);
    c.op(0x83);
    c.lset(3);
    c.blockVoid();
    c.loopVoid();
    if (profiling) {
      c.gget(8);
      c.i64(1n);
      c.op(0x7c);
      c.gset(8);
    }
    c.lget(0);
    c.load64(32);
    c.op(0xa7);
    c.lget(3);
    c.op(0xa7);
    c.i32(4);
    c.op(0x6c);
    c.op(0x6a);
    c.load32(0);
    c.op(0xad);
    c.lset(4);
    c.lget(4);
    c.i64(0n);
    c.op(0x51);
    c.ifVoid();
    c.i32(0);
    c.op(0x0f);
    c.end();
    // key equality by kind
    c.lget(0);
    c.load64(48);
    c.i64(3n);
    c.op(0x51);
    c.ifResult(I32);
    emitKeyAt(4, true);
    c.load64(0);
    c.op(0xa7);
    c.lget(1);
    c.op(0xa7);
    c.lget(0);
    c.load32(84);
    c.op(0x11);
    c.uleb(keyEqType);
    c.uleb(0);
    c.elseOp();
    c.lget(0);
    c.load64(48);
    c.i64(2n);
    c.op(0x51);
    c.ifResult(I32);
    emitKeyAt(4, true);
    c.load64(0);
    c.op(0xa7);
    c.lget(1);
    c.op(0xa7);
    c.call(h.eq);
    c.elseOp();
    c.lget(0);
    c.load64(48);
    c.i64(1n);
    c.op(0x51);
    c.ifResult(I32);
    emitKeyAt(4, true);
    c.loadF64(0);
    c.lget(1);
    c.op(0xbf);
    c.op(0x61);
    c.elseOp();
    emitKeyAt(4, true);
    c.load64(0);
    c.lget(1);
    c.op(0x51);
    c.end();
    c.end();
    c.end();
    c.ifVoid();
    c.lget(4);
    c.op(0xa7);
    c.op(0x0f);
    c.end();
    c.lget(3);
    c.i64(1n);
    c.op(0x7c);
    c.lget(2);
    c.op(0x83);
    c.lset(3);
    c.br(0);
    c.end();
    c.end();
    c.i32(0);
    bodies.push(bodyBytes([I64, I64, I64], c));
  }

  // map_grow(map): grow buckets / entry arrays and rehash
  {
    const c = new Code();
    // locals start at 1: 1 newBucketCap i64, 2 nextBuckets i32, 3 oldPtr i32,
    // 4 i i64, 5 newCap i64, 6 newKeys i32, 7 newVals i32, 8 b i64, 9 mask i64
    c.lget(0);
    c.load64(40);
    c.i64(0n);
    c.op(0x51);
    c.lget(0);
    c.load64(0);
    c.i64(1n);
    c.op(0x7c);
    c.lget(0);
    c.load64(40);
    c.i64(3n);
    c.op(0x7e);
    c.i64(4n);
    c.op(0x7f);
    c.op(0x55);
    c.op(0x72);
    c.ifVoid();
    c.lget(0);
    c.load64(40);
    c.i64(0n);
    c.op(0x51);
    c.ifResult(I64);
    c.i64(8n);
    c.elseOp();
    c.lget(0);
    c.load64(40);
    c.i64(2n);
    c.op(0x7e);
    c.end();
    c.lset(1);
    c.lget(1);
    c.i64(4n);
    c.op(0x7e);
    c.op(0xa7);
    c.call(h.alloc);
    c.lset(2);
    c.i64(0n);
    c.lset(4);
    c.blockVoid();
    c.loopVoid();
    c.lget(4);
    c.lget(1);
    c.op(0x59);
    c.brIf(1);
    c.lget(2);
    c.lget(4);
    c.op(0xa7);
    c.i32(4);
    c.op(0x6c);
    c.op(0x6a);
    c.i32(0);
    c.store32(0);
    c.lget(4);
    c.i64(1n);
    c.op(0x7c);
    c.lset(4);
    c.br(0);
    c.end();
    c.end();
    c.lget(1);
    c.i64(1n);
    c.op(0x7d);
    c.lset(9);
    c.i64(0n);
    c.lset(4);
    c.blockVoid();
    c.loopVoid();
    c.lget(4);
    c.lget(0);
    c.load64(0);
    c.op(0x59);
    c.brIf(1);
    c.lget(0);
    c.lget(0);
    c.load64(16);
    c.op(0xa7);
    c.lget(4);
    c.i64(8n);
    c.op(0x7e);
    c.op(0xa7);
    c.op(0x6a);
    c.load64(0);
    c.call(h.map_hash);
    c.lget(9);
    c.op(0x83);
    c.lset(8);
    c.blockVoid();
    c.loopVoid();
    c.lget(2);
    c.lget(8);
    c.op(0xa7);
    c.i32(4);
    c.op(0x6c);
    c.op(0x6a);
    c.load32(0);
    c.op(0x45);
    c.ifVoid();
    c.lget(2);
    c.lget(8);
    c.op(0xa7);
    c.i32(4);
    c.op(0x6c);
    c.op(0x6a);
    c.lget(4);
    c.i64(1n);
    c.op(0x7c);
    c.op(0xa7);
    c.store32(0);
    c.br(2);
    c.elseOp();
    c.lget(8);
    c.i64(1n);
    c.op(0x7c);
    c.lget(9);
    c.op(0x83);
    c.lset(8);
    c.br(1);
    c.end();
    c.end();
    c.end();
    c.lget(4);
    c.i64(1n);
    c.op(0x7c);
    c.lset(4);
    c.br(0);
    c.end();
    c.end();
    c.lget(0);
    c.load64(32);
    c.op(0xa7);
    c.lset(3);
    c.lget(3);
    c.ifVoid();
    c.lget(3);
    c.call(h.free_raw);
    c.end();
    c.lget(0);
    c.lget(2);
    c.op(0xad);
    c.store64(32);
    c.lget(0);
    c.lget(1);
    c.store64(40);
    if (profiling) {
      c.lget(1);
      c.gget(11);
      c.op(0x55);
      c.ifVoid();
      c.lget(1);
      c.gset(11);
      c.end();
    }
    c.end();
    // grow entries if len == cap
    c.lget(0);
    c.load64(0);
    c.lget(0);
    c.load64(8);
    c.op(0x51);
    c.ifVoid();
    c.lget(0);
    c.load64(8);
    c.i64(0n);
    c.op(0x51);
    c.ifResult(I64);
    c.i64(4n);
    c.elseOp();
    c.lget(0);
    c.load64(8);
    c.i64(2n);
    c.op(0x7e);
    c.end();
    c.lset(5);
    c.lget(5);
    c.i64(8n);
    c.op(0x7e);
    c.op(0xa7);
    c.call(h.alloc);
    c.lset(6);
    c.lget(0);
    c.load64(16);
    c.op(0xa7);
    c.lset(3);
    c.lget(3);
    c.ifVoid();
    c.lget(6);
    c.lget(3);
    c.lget(0);
    c.load64(0);
    c.i64(8n);
    c.op(0x7e);
    c.op(0xa7);
    c.call(h.memcpy);
    c.lget(3);
    c.call(h.free_raw);
    c.end();
    c.lget(5);
    c.i64(8n);
    c.op(0x7e);
    c.op(0xa7);
    c.call(h.alloc);
    c.lset(7);
    c.lget(0);
    c.load64(24);
    c.op(0xa7);
    c.lset(3);
    c.lget(3);
    c.ifVoid();
    c.lget(7);
    c.lget(3);
    c.lget(0);
    c.load64(0);
    c.i64(8n);
    c.op(0x7e);
    c.op(0xa7);
    c.call(h.memcpy);
    c.lget(3);
    c.call(h.free_raw);
    c.end();
    c.lget(0);
    c.lget(6);
    c.op(0xad);
    c.store64(16);
    c.lget(0);
    c.lget(7);
    c.op(0xad);
    c.store64(24);
    c.lget(0);
    c.lget(5);
    c.store64(8);
    c.end();
    bodies.push(bodyBytes([I64, I32, I32, I64, I64, I32, I32, I64, I64], c));
  }

  // map_insert(map, keyBits, valBits) -> 1 when replaced, 0 when new
  {
    const c = new Code();
    // locals 4 slot i32, 5 idx i64, 6 b i64, 7 mask i64, 8 tmp i64
    c.lget(0);
    c.call(h.map_grow);
    c.lget(0);
    c.lget(1);
    c.call(h.map_find);
    c.lset(4);
    c.lget(4);
    c.ifVoid();
    c.lget(4);
    c.op(0xad);
    c.i64(1n);
    c.op(0x7d);
    c.lset(5);
    c.lget(0);
    c.load64(24);
    c.op(0xa7);
    c.lget(5);
    c.i64(8n);
    c.op(0x7e);
    c.op(0xa7);
    c.op(0x6a);
    c.load64(0);
    c.lset(8);
    c.lget(0);
    c.lget(8);
    c.store64(64);
    c.lget(0);
    c.load64(24);
    c.op(0xa7);
    c.lget(5);
    c.i64(8n);
    c.op(0x7e);
    c.op(0xa7);
    c.op(0x6a);
    c.lget(2);
    c.store64(0);
    c.i32(1);
    c.op(0x0f);
    c.elseOp();
    c.lget(0);
    c.load64(0);
    c.lset(5);
    c.lget(0);
    c.load64(16);
    c.op(0xa7);
    c.lget(5);
    c.i64(8n);
    c.op(0x7e);
    c.op(0xa7);
    c.op(0x6a);
    c.lget(1);
    c.store64(0);
    c.lget(0);
    c.load64(24);
    c.op(0xa7);
    c.lget(5);
    c.i64(8n);
    c.op(0x7e);
    c.op(0xa7);
    c.op(0x6a);
    c.lget(2);
    c.store64(0);
    c.lget(0);
    c.lget(5);
    c.i64(1n);
    c.op(0x7c);
    c.store64(0);
    c.lget(0);
    c.load64(40);
    c.i64(1n);
    c.op(0x7d);
    c.lset(7);
    c.lget(0);
    c.lget(1);
    c.call(h.map_hash);
    c.lget(7);
    c.op(0x83);
    c.lset(6);
    c.blockVoid();
    c.loopVoid();
    c.lget(0);
    c.load64(32);
    c.op(0xa7);
    c.lget(6);
    c.op(0xa7);
    c.i32(4);
    c.op(0x6c);
    c.op(0x6a);
    c.load32(0);
    c.op(0x45);
    c.ifVoid();
    c.lget(0);
    c.load64(32);
    c.op(0xa7);
    c.lget(6);
    c.op(0xa7);
    c.i32(4);
    c.op(0x6c);
    c.op(0x6a);
    c.lget(5);
    c.i64(1n);
    c.op(0x7c);
    c.op(0xa7);
    c.store32(0);
    c.br(2);
    c.elseOp();
    c.lget(6);
    c.i64(1n);
    c.op(0x7c);
    c.lget(7);
    c.op(0x83);
    c.lset(6);
    c.br(1);
    c.end();
    c.end();
    c.end();
    c.i32(0);
    c.op(0x0f);
    c.end();
    c.i32(0);
    bodies.push(bodyBytes([I64, I32, I64, I64, I64, I64], c));
  }

  // map_get(map, keyBits) -> 1 when found (value slot written at offset 72)
  {
    const c = new Code();
    // locals 2 slot i32, 3 idx i64, 4 val i64
    c.lget(0);
    c.lget(1);
    c.call(h.map_find);
    c.lset(2);
    c.lget(2);
    c.ifVoid();
    c.lget(2);
    c.op(0xad);
    c.i64(1n);
    c.op(0x7d);
    c.lset(3);
    c.lget(0);
    c.load64(24);
    c.op(0xa7);
    c.lget(3);
    c.i64(8n);
    c.op(0x7e);
    c.op(0xa7);
    c.op(0x6a);
    c.load64(0);
    c.lset(4);
    c.lget(0);
    c.lget(4);
    c.store64(72);
    c.i32(1);
    c.op(0x0f);
    c.end();
    c.i32(0);
    bodies.push(bodyBytes([I32, I64, I64], c));
  }

  // map_remove(map, keyBits) -> 1 when removed (old key at 56, old value at 64)
  {
    const c = new Code();
    // locals 2 slot i32, 3 idx i64, 4 i/j i64, 5 b i64, 6 mask i64, 7 tmp i64, 8 cap i64
    c.lget(0);
    c.lget(1);
    c.call(h.map_find);
    c.lset(2);
    c.lget(2);
    c.op(0x45);
    c.ifVoid();
    c.i32(0);
    c.op(0x0f);
    c.end();
    c.lget(2);
    c.op(0xad);
    c.i64(1n);
    c.op(0x7d);
    c.lset(3);
    // save old key
    c.lget(0);
    c.load64(16);
    c.op(0xa7);
    c.lget(3);
    c.i64(8n);
    c.op(0x7e);
    c.op(0xa7);
    c.op(0x6a);
    c.load64(0);
    c.lset(7);
    c.lget(0);
    c.lget(7);
    c.store64(56);
    // save old value
    c.lget(0);
    c.load64(24);
    c.op(0xa7);
    c.lget(3);
    c.i64(8n);
    c.op(0x7e);
    c.op(0xa7);
    c.op(0x6a);
    c.load64(0);
    c.lset(7);
    c.lget(0);
    c.lget(7);
    c.store64(64);
    // shift entries left
    c.lget(3);
    c.lset(4);
    c.blockVoid();
    c.loopVoid();
    c.lget(4);
    c.i64(1n);
    c.op(0x7c);
    c.lget(0);
    c.load64(0);
    c.op(0x59);
    c.brIf(1);
    // keys[i] = keys[i+1]
    c.lget(0);
    c.load64(16);
    c.op(0xa7);
    c.lget(4);
    c.i64(1n);
    c.op(0x7c);
    c.i64(8n);
    c.op(0x7e);
    c.op(0xa7);
    c.op(0x6a);
    c.load64(0);
    c.lset(7);
    c.lget(0);
    c.load64(16);
    c.op(0xa7);
    c.lget(4);
    c.i64(8n);
    c.op(0x7e);
    c.op(0xa7);
    c.op(0x6a);
    c.lget(7);
    c.store64(0);
    // vals[i] = vals[i+1]
    c.lget(0);
    c.load64(24);
    c.op(0xa7);
    c.lget(4);
    c.i64(1n);
    c.op(0x7c);
    c.i64(8n);
    c.op(0x7e);
    c.op(0xa7);
    c.op(0x6a);
    c.load64(0);
    c.lset(7);
    c.lget(0);
    c.load64(24);
    c.op(0xa7);
    c.lget(4);
    c.i64(8n);
    c.op(0x7e);
    c.op(0xa7);
    c.op(0x6a);
    c.lget(7);
    c.store64(0);
    c.lget(4);
    c.i64(1n);
    c.op(0x7c);
    c.lset(4);
    c.br(0);
    c.end();
    c.end();
    c.lget(0);
    c.lget(0);
    c.load64(0);
    c.i64(1n);
    c.op(0x7d);
    c.store64(0);
    // rebuild buckets
    c.lget(0);
    c.load64(40);
    c.lset(8);
    c.lget(8);
    c.i64(0n);
    c.op(0x55);
    c.ifVoid();
    c.lget(8);
    c.i64(1n);
    c.op(0x7d);
    c.lset(6);
    c.i64(0n);
    c.lset(4);
    c.blockVoid();
    c.loopVoid();
    c.lget(4);
    c.lget(8);
    c.op(0x59);
    c.brIf(1);
    c.lget(0);
    c.load64(32);
    c.op(0xa7);
    c.lget(4);
    c.op(0xa7);
    c.i32(4);
    c.op(0x6c);
    c.op(0x6a);
    c.i32(0);
    c.store32(0);
    c.lget(4);
    c.i64(1n);
    c.op(0x7c);
    c.lset(4);
    c.br(0);
    c.end();
    c.end();
    c.i64(0n);
    c.lset(4);
    c.blockVoid();
    c.loopVoid();
    c.lget(4);
    c.lget(0);
    c.load64(0);
    c.op(0x59);
    c.brIf(1);
    c.lget(0);
    c.lget(0);
    c.load64(16);
    c.op(0xa7);
    c.lget(4);
    c.i64(8n);
    c.op(0x7e);
    c.op(0xa7);
    c.op(0x6a);
    c.load64(0);
    c.call(h.map_hash);
    c.lget(6);
    c.op(0x83);
    c.lset(5);
    c.blockVoid();
    c.loopVoid();
    c.lget(0);
    c.load64(32);
    c.op(0xa7);
    c.lget(5);
    c.op(0xa7);
    c.i32(4);
    c.op(0x6c);
    c.op(0x6a);
    c.load32(0);
    c.op(0x45);
    c.ifVoid();
    c.lget(0);
    c.load64(32);
    c.op(0xa7);
    c.lget(5);
    c.op(0xa7);
    c.i32(4);
    c.op(0x6c);
    c.op(0x6a);
    c.lget(4);
    c.i64(1n);
    c.op(0x7c);
    c.op(0xa7);
    c.store32(0);
    c.br(2);
    c.elseOp();
    c.lget(5);
    c.i64(1n);
    c.op(0x7c);
    c.lget(6);
    c.op(0x83);
    c.lset(5);
    c.br(1);
    c.end();
    c.end();
    c.end();
    c.lget(4);
    c.i64(1n);
    c.op(0x7c);
    c.lset(4);
    c.br(0);
    c.end();
    c.end();
    c.end();
    c.i32(1);
    bodies.push(bodyBytes([I32, I64, I64, I64, I64, I64, I64], c));
  }

  // map_len(map) -> i64
  {
    const c = new Code();
    c.lget(0);
    c.load64(0);
    bodies.push(bodyBytes([], c));
  }

  // map_collect(map, which, heap) -> new List pointer
  {
    const c = new Code();
    // locals 3 list i32, 4 len i64, 5 i i64, 6 slot i64
    c.i32(0);
    c.call(h.list_new);
    c.lset(3);
    c.lget(0);
    c.load64(0);
    c.lset(4);
    c.i64(0n);
    c.lset(5);
    c.blockVoid();
    c.loopVoid();
    c.lget(5);
    c.lget(4);
    c.op(0x59);
    c.brIf(1);
    c.lget(1);
    c.ifResult(I64);
    c.lget(0);
    c.load64(24);
    c.elseOp();
    c.lget(0);
    c.load64(16);
    c.end();
    c.op(0xa7);
    c.lget(5);
    c.i64(8n);
    c.op(0x7e);
    c.op(0xa7);
    c.op(0x6a);
    c.load64(0);
    c.lset(6);
    c.lget(2);
    c.ifVoid();
    c.lget(6);
    c.i64(0n);
    c.op(0x52);
    c.ifVoid();
    c.lget(6);
    c.op(0xa7);
    c.call(h.retain);
    c.op(0xad);
    c.lset(6);
    c.end();
    c.end();
    c.lget(3);
    c.lget(6);
    c.call(h.list_push);
    c.lget(5);
    c.i64(1n);
    c.op(0x7c);
    c.lset(5);
    c.br(0);
    c.end();
    c.end();
    c.lget(3);
    bodies.push(bodyBytes([I32, I64, I64, I64], c));
  }

  return bodies;
}

function isStructName(t: IrType, mod: IrModule): boolean {
  return mod.structs.some((s) => s.name === t);
}

function isEnumName(t: IrType, mod: IrModule): boolean {
  return mod.enums.some((e) => e.name === t);
}

function isHeapType(t: IrType, mod: IrModule): boolean {
  return t === "String" || t.startsWith("List<") || isMapType(t) || isSetType(t) || isStructName(t, mod) || isEnumName(t, mod) || isFnType(t);
}

function valtypeOf(t: IrType, mod: IrModule): number | null {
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
      if (isHeapType(t, mod)) return I32;
      return null;
  }
}

function structInfo(mod: IrModule, name: IrType): { name: string; fields: { name: string; type: IrType }[] } | null {
  return mod.structs.find((s) => s.name === name) ?? null;
}

function enumInfo(mod: IrModule, name: IrType): { name: string; variants: { name: string; fields: IrType[] }[] } | null {
  return mod.enums.find((e) => e.name === name) ?? null;
}

function structSize(mod: IrModule, name: IrType): number {
  const s = structInfo(mod, name);
  if (!s) throw new Error(`internal error: unknown struct ${name}`);
  return Math.max(SLOT, s.fields.length * SLOT);
}

function fieldOffset(mod: IrModule, structName: IrType, field: string): number {
  const s = structInfo(mod, structName);
  if (!s) throw new Error(`internal error: unknown struct ${structName}`);
  const idx = s.fields.findIndex((f) => f.name === field);
  if (idx < 0) throw new Error(`internal error: unknown field ${structName}.${field}`);
  return idx * SLOT;
}

function fieldType(mod: IrModule, structName: IrType, field: string): IrType {
  const s = structInfo(mod, structName);
  if (!s) throw new Error(`internal error: unknown struct ${structName}`);
  const f = s.fields.find((x) => x.name === field);
  if (!f) throw new Error(`internal error: unknown field ${structName}.${field}`);
  return f.type;
}

function enumSize(mod: IrModule, name: IrType): number {
  const e = enumInfo(mod, name);
  if (!e) throw new Error(`internal error: unknown enum ${name}`);
  const max = Math.max(0, ...e.variants.map((v) => v.fields.length));
  return SLOT * (1 + max);
}

/** Message for a type the Wasm back end does not support, or null when it is supported. */
function unsupportedType(t: IrType, mod: IrModule): string | null {
  if (t === "Int" || t === "Float" || t === "Bool" || t === "Unit" || t === "String") return null;
  if (t.startsWith("List<")) {
    const elem = listElemType(t);
    return elem === null ? `the Wasm back end does not support the type \`${t}\`` : unsupportedType(elem, mod);
  }
  if (isMapType(t)) {
    const parts = mapTypeParts(t);
    if (!parts) return `the Wasm back end does not support the type \`${t}\``;
    return unsupportedType(parts.key, mod) ?? unsupportedType(parts.value, mod);
  }
  if (isSetType(t)) {
    const elem = setElemType(t);
    return elem === null ? `the Wasm back end does not support the type \`${t}\`` : unsupportedType(elem, mod);
  }
  if (isStructName(t, mod) || isEnumName(t, mod) || isFnType(t)) return null;
  return `the Wasm back end does not support \`${t}\``;
}

function rejectUnsupported(mod: IrModule): void {
  const fail = (pos: { file: string; line: number; col: number; offset: number }, message: string): never => {
    throw err("E0401", message, pos, 1, "use only defined types; this is a compiler bug if it happens for checked code");
  };
  const ensure = (t: IrType, pos: { file: string; line: number; col: number; offset: number }): void => {
    const m = unsupportedType(t, mod);
    if (m) fail(pos, m);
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
      case "closure":
        ensure(e.fnType, e.pos);
        ensure(e.type, e.pos);
        for (const c of e.captures) {
          ensure(c.type, e.pos);
          checkExpr(c.value);
        }
        return;
      case "call_fn":
        ensure(e.fnType, e.pos);
        ensure(e.type, e.pos);
        checkExpr(e.callee);
        for (const a of e.args) checkExpr(a);
        return;
      case "map":
      case "filter":
        ensure(e.fnType, e.pos);
        ensure(e.elemType, e.pos);
        ensure(e.type, e.pos);
        if (e.kind === "map") ensure(e.outType, e.pos);
        checkExpr(e.list);
        checkExpr(e.fn);
        return;
      case "fold":
        ensure(e.fnType, e.pos);
        ensure(e.elemType, e.pos);
        ensure(e.accType, e.pos);
        ensure(e.type, e.pos);
        checkExpr(e.list);
        checkExpr(e.init);
        checkExpr(e.fn);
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
      case "builtin":
        if (e.name === "__time__sleep_ms") {
          throw err("E0401", "the `time::sleep_ms` function works only in native builds", e.pos, 1, "build or run this program with the default native target (std/time::sleep_ms uses nanosleep; the Wasm backend supports now_ms, now_secs and the pure date helpers)");
        }
        if (e.name.startsWith("__net__")) {
          const op = e.name.slice("__net__".length);
          throw err("E0401", `the \`net::${op}\` function works only in native builds: TLS networking and std/net need the native target`, e.pos, 1, "build or run this program with the default native target (std/net and std/tls_client use POSIX sockets; the Wasm backend has no TCP sockets, so `import std::net` compiles but calling it is refused)");
        }
        if (e.name.startsWith("__crypto__")) {
          const op = e.name.slice("__crypto__".length);
          const authNote = op === "random_bytes" ? " (std/auth password hashing starts with random salt bytes here)" : "";
          throw err("E0401", `the \`crypto::${op}\` function${authNote} works only in native builds`, e.pos, 1, "build or run this program with the default native target (crypto::random_bytes reads /dev/urandom; the pure sha256, hmac_sha256, base64 and hex functions work on Wasm, so `import std::crypto` and `import std::auth` compile there; std/auth password hashing needs OS randomness and the native PBKDF2 path, so hash passwords only in native builds)");
        }
        ensure(e.type, e.pos);
        for (const t of e.argTypes) ensure(t, e.pos);
        for (const a of e.args) checkExpr(a);
        return;
      case "struct_lit":
        ensure(e.type, e.pos);
        for (const f of e.fields) {
          ensure(f.type, e.pos);
          checkExpr(f.value);
        }
        return;
      case "field":
        ensure(e.type, e.pos);
        checkExpr(e.base);
        return;
      case "variant":
        ensure(e.type, e.pos);
        for (const a of e.args) checkExpr(a);
        return;
      case "try":
        ensure(e.enumName, e.pos);
        ensure(e.type, e.pos);
        checkExpr(e.expr);
        return;
      case "match": {
        ensure(e.scrutineeType, e.pos);
        ensure(e.type, e.pos);
        const checkPattern = (p: IrPattern): void => {
          ensure(p.type, e.pos);
          if (p.kind === "variant") for (const f of p.fields) checkPattern(f);
        };
        checkExpr(e.scrutinee);
        for (const arm of e.arms) {
          checkPattern(arm.pattern);
          if (arm.guard) checkExpr(arm.guard);
          checkExpr(arm.body);
        }
        return;
      }
      case "list":
        ensure(e.type, e.pos);
        ensure(e.elemType, e.pos);
        for (const el of e.elems) checkExpr(el);
        return;
      case "index":
        ensure(e.baseType, e.pos);
        ensure(e.elemType, e.pos);
        ensure(e.type, e.pos);
        checkExpr(e.base);
        checkExpr(e.index);
        return;
      case "list_set":
        ensure(exprType(e.list), e.pos);
        ensure(e.elemType, e.pos);
        checkExpr(e.list);
        checkExpr(e.index);
        checkExpr(e.value);
        return;
      case "if_expr":
        ensure(e.type, e.pos);
        checkExpr(e.cond);
        checkExpr(e.thenExpr);
        checkExpr(e.elseExpr);
        return;
      case "push":
        ensure(exprType(e.list), e.pos);
        ensure(e.elemType, e.pos);
        checkExpr(e.list);
        checkExpr(e.value);
        return;
      case "collection":
        ensure(e.type, e.pos);
        ensure(e.keyType, e.pos);
        ensure(e.valueType, e.pos);
        if (e.base) checkExpr(e.base);
        for (const a of e.args) checkExpr(a);
        return;
      case "web":
        ensure(e.type, e.pos);
        for (const a of e.args) checkExpr(a);
        return;
      case "io":
        if (e.op === "args") {
          ensure(e.type, e.pos);
          for (const a of e.args) checkExpr(a);
          return;
        }
        throw err("E0401", "the `io` module works only in native builds", e.pos, 1, "build or run this program with the default native target (std/io reads files, stdin and environment variables; the Wasm backend supports only io::args)");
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
        case "field_assign":
          ensure(s.fieldType, s.pos);
          checkExpr(s.target);
          checkExpr(s.value);
          break;
        case "if":
          checkExpr(s.cond);
          checkBlock(s.then);
          if (s.else) checkBlock(s.else);
          break;
        case "while":
          checkExpr(s.cond);
          checkBlock(s.body);
          break;
        case "for":
          ensure(exprType(s.iterable), s.pos);
          checkExpr(s.iterable);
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
  kind: "if" | "loop" | "while_block" | "for_body";
  /** Number of active scopes outside the loop; break/continue release scopes at or above this. */
  boundary: number;
}

interface WasmContext {
  mod: IrModule;
  fnIndex: (name: string) => number;
  importIndex: (name: string) => number;
  helperIndex: (which: HelperName) => number;
  dropIndex: (t: IrType) => number;
  cloneIndex: (t: IrType) => number;
  literalPtr: (value: string) => number;
  importNames: Map<IrType, string>;
  fnTypeIndex: (fnType: IrType) => number;
  closureInfo: (fnName: string) => { call: number; drop: number };
  closureDirect: (fnName: string) => number | null;
  eqIndex: (t: IrType) => number;
  hashIndex: (t: IrType) => number;
  keyTablePos: (t: string) => { hashTablePos: number; eqTablePos: number } | null;
  typeKind: (t: IrType) => number;
  closureKind: (fnName: string) => number;
  gcMaybeIndex: () => number;
  callDepthGlobal: number;
  recursionLimit: number;
}

class WasmFunction {
  fn: IrFunction;
  w = new Writer();
  locals: number[] = [];
  paramCount: number;
  scopes: Map<string, number>[] = [];
  scopeVars: { idx: number; type: IrType }[][] = [];
  labels: Label[] = [];
  ctx: WasmContext;
  mod: IrModule;

  constructor(fn: IrFunction, ctx: WasmContext) {
    this.fn = fn;
    const hasEnv = (fn.captures?.length ?? 0) > 0;
    const base = hasEnv ? 1 : 0;
    this.paramCount = base + fn.params.length;
    this.ctx = ctx;
    this.mod = ctx.mod;
    this.scopes.push(new Map());
    this.scopeVars.push([]);
    for (let k = 0; k < fn.params.length; k++) {
      this.scopes[0]!.set(fn.params[k]!.name, base + k);
    }
    if (fn.captures) {
      for (let k = 0; k < fn.captures.length; k++) {
        const cap = fn.captures[k]!;
        const idx = this.declareTemp(cap.type);
        this.getLocal(0);
        const off = SLOT * (2 + k);
        if (cap.type === "Int") this.w.load64(off);
        else if (cap.type === "Float") this.w.loadF64(off);
        else this.w.load32(off);
        this.setLocal(idx);
        this.scopes[0]!.set(cap.name, idx);
      }
    }
  }

  op(...bytes: number[]): void {
    this.w.raw(bytes);
  }

  ifVoid(): void {
    this.op(0x04, 0x40);
  }

  blockVoid(): void {
    this.op(0x02, 0x40);
  }

  loopVoid(): void {
    this.op(0x03, 0x40);
  }

  end(): void {
    this.op(0x0b);
  }

  pushScope(): void {
    this.scopes.push(new Map());
    this.scopeVars.push([]);
  }

  popScope(): void {
    this.scopes.pop();
    this.scopeVars.pop();
  }

  declareTemp(type: IrType): number {
    const vt = valtypeOf(type, this.mod);
    if (vt === null) throw new Error(`internal error: cannot make a Wasm temp of type ${type}`);
    const idx = this.paramCount + this.locals.length;
    this.locals.push(vt);
    return idx;
  }

  bind(name: string, type: IrType): number {
    const vt = valtypeOf(type, this.mod);
    if (vt === null) throw new Error(`internal error: cannot declare a Wasm local of type ${type}`);
    const idx = this.paramCount + this.locals.length;
    this.locals.push(vt);
    this.scopes[this.scopes.length - 1]!.set(name, idx);
    return idx;
  }

  bindVar(name: string, type: IrType): number {
    const idx = this.bind(name, type);
    this.scopeVars[this.scopeVars.length - 1]!.push({ idx, type });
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

  loopBoundary(kind: Label["kind"]): number {
    for (let i = this.labels.length - 1; i >= 0; i--) {
      if (this.labels[i]!.kind === kind) return this.labels[i]!.boundary;
    }
    throw new Error("internal error: no loop label for break or continue");
  }

  setLocal(idx: number): void {
    this.op(0x21);
    this.w.uleb(idx);
  }

  getLocal(idx: number): void {
    this.op(0x20);
    this.w.uleb(idx);
  }

  gget(idx: number): void {
    this.op(0x23);
    this.w.uleb(idx);
  }

  gset(idx: number): void {
    this.op(0x24);
    this.w.uleb(idx);
  }

  i32(v: number): void {
    this.op(0x41);
    this.w.sleb(BigInt(v), 32);
  }

  i64(v: bigint): void {
    this.op(0x42);
    this.w.sleb(v, 64);
  }

  brIf(depth: number): void {
    this.op(0x0d);
    this.w.uleb(depth);
  }

  br(depth: number): void {
    this.op(0x0c);
    this.w.uleb(depth);
  }

  ifResult(vt: number): void {
    this.op(0x04, vt);
  }

  elseOp(): void {
    this.op(0x05);
  }

  isHeap(t: IrType): boolean {
    return isHeapType(t, this.mod);
  }

  callHelper(which: HelperName): void {
    this.op(0x10);
    this.w.uleb(this.ctx.helperIndex(which));
  }

  dropTop(type: IrType): void {
    if (!this.isHeap(type)) return;
    this.op(0x10);
    this.w.uleb(this.ctx.dropIndex(type));
  }

  /** Duplicate/copy an owned value for value semantics: retain String/List, clone struct/enum. */
  cloneTop(type: IrType): void {
    if (!this.isHeap(type)) return;
    if (isStructName(type, this.mod) || isEnumName(type, this.mod)) {
      this.op(0x10);
      this.w.uleb(this.ctx.cloneIndex(type));
    } else {
      this.callHelper("retain");
    }
  }

  releaseVars(vars: { idx: number; type: IrType }[]): void {
    for (let i = vars.length - 1; i >= 0; i--) {
      const v = vars[i]!;
      if (!this.isHeap(v.type)) continue;
      this.getLocal(v.idx);
      this.dropTop(v.type);
    }
  }

  releaseScope(): void {
    const vars = this.scopeVars[this.scopeVars.length - 1];
    if (vars) this.releaseVars(vars);
  }

  releaseScopesAbove(boundary: number): void {
    for (let i = this.scopeVars.length - 1; i >= boundary; i--) {
      this.releaseVars(this.scopeVars[i]!);
    }
  }

  releaseAllScopes(): void {
    for (let i = this.scopeVars.length - 1; i >= 0; i--) {
      this.releaseVars(this.scopeVars[i]!);
    }
  }

  block(b: IrBlock): void {
    this.pushScope();
    for (const s of b.stmts) this.stmt(s);
    this.releaseScope();
    this.popScope();
  }

  emitLoadAt(type: IrType): void {
    if (type === "Int") this.w.load64(0);
    else if (type === "Float") this.w.loadF64(0);
    else this.w.load32(0);
  }

  emitStoreAt(type: IrType): void {
    if (type === "Int") this.w.store64(0);
    else if (type === "Float") this.w.storeF64(0);
    else this.w.store32(0);
  }

  /** Push the raw struct box pointer of a var or field chain (borrowed, no clone). */
  emitBaseStructPtr(e: IrExpr): void {
    if (e.kind === "var") {
      this.getLocal(this.lookup(e.name));
      return;
    }
    if (e.kind === "field") {
      this.emitBaseStructPtr(e.base);
      const baseType = exprType(e.base);
      this.w.load32(fieldOffset(this.mod, baseType, e.field));
      return;
    }
    throw new Error(`internal error: expression of kind ${e.kind} is not a struct lvalue`);
  }

  /** Push the payload address of a field target (no clone). */
  /** Store an object kind id in the allocation header (payload - 8). */
  stampKind(local: number, kind: number): void {
    if (!kind) return;
    this.getLocal(local);
    this.op(0x41);
    this.w.sleb(-8n, 32);
    this.op(0x6a);
    this.op(0x41);
    this.w.sleb(BigInt(kind), 32);
    this.w.store32(0);
  }

  /** Safe point: run the cycle collector when the allocation budget is spent. */
  gcMaybe(): void {
    this.op(0x10);
    this.w.uleb(this.ctx.gcMaybeIndex());
  }

  emitFieldAddress(target: Extract<IrExpr, { kind: "field" }>): void {
    this.emitBaseStructPtr(target.base);
    const baseType = exprType(target.base);
    const off = fieldOffset(this.mod, baseType, target.field);
    if (off !== 0) {
      this.op(0x41);
      this.w.sleb(BigInt(off), 32);
      this.op(0x6a);
    }
  }

  /** True for a var or a field chain rooted at a var; such a base can be borrowed. */
  isBorrowableBase(e: IrExpr): boolean {
    if (e.kind === "var") return true;
    if (e.kind === "field") return this.isBorrowableBase(e.base);
    return false;
  }

  /** Push the heap pointer held by a var or field chain without cloning it. */
  emitBorrowedHeapPtr(e: IrExpr): void {
    if (e.kind === "var") {
      this.getLocal(this.lookup(e.name));
      return;
    }
    if (e.kind === "field") {
      this.emitBaseStructPtr(e.base);
      const baseType = exprType(e.base);
      const off = fieldOffset(this.mod, baseType, e.field);
      if (off !== 0) {
        this.op(0x41);
        this.w.sleb(BigInt(off), 32);
        this.op(0x6a);
      }
      this.w.load32(0);
      return;
    }
    throw new Error(`internal error: expression of kind ${e.kind} is not a borrowed heap pointer`);
  }

  /** Push the address of an 8-byte list slot; bounds checks are skipped only when proven. */
  emitIndexAddress(baseLocal: number, idxLocal: number, checked = true): void {
    if (checked) {
      this.getLocal(idxLocal);
      this.op(0x42);
      this.w.sleb(0n, 64);
      this.op(0x53); // index < 0
      this.ifVoid();
      this.getLocal(idxLocal);
      this.getLocal(baseLocal);
      this.w.load64(0);
      this.callImport("list_oob");
      this.op(0x00);
      this.end();
      this.getLocal(idxLocal);
      this.getLocal(baseLocal);
      this.w.load64(0);
      this.op(0x59); // index >= length
      this.ifVoid();
      this.getLocal(idxLocal);
      this.getLocal(baseLocal);
      this.w.load64(0);
      this.callImport("list_oob");
      this.op(0x00);
      this.end();
    }
    this.getLocal(baseLocal);
    this.w.load32(16);
    this.getLocal(idxLocal);
    this.op(0x42);
    this.w.sleb(8n, 64);
    this.op(0x7e); // i64.mul
    this.op(0xa7); // i32.wrap_i64
    this.op(0x6a); // i32.add
  }

  stmt(s: IrStmt): void {
    switch (s.kind) {
      case "let": {
        this.expr(s.init);
        const idx = this.bindVar(s.name, s.type);
        this.setLocal(idx);
        return;
      }
      case "assign": {
        const idx = this.lookup(s.name);
        if (this.isHeap(s.type)) {
          this.expr(s.value);
          const t = this.declareTemp(s.type);
          this.setLocal(t);
          this.getLocal(idx);
          this.dropTop(s.type);
          this.getLocal(t);
          this.setLocal(idx);
        } else {
          this.expr(s.value);
          this.setLocal(idx);
        }
        return;
      }
      case "field_assign": {
        if (s.target.kind !== "field") throw new Error("internal error: field_assign target is not a field");
        this.expr(s.value);
        const valT = this.declareTemp(s.fieldType);
        this.setLocal(valT);
        this.emitFieldAddress(s.target);
        const addrT = this.declareTemp("Int");
        this.locals[this.locals.length - 1] = I32;
        this.setLocal(addrT);
        // drop the old field value
        if (this.isHeap(s.fieldType)) {
          this.getLocal(addrT);
          this.w.load32(0);
          this.dropTop(s.fieldType);
        }
        this.getLocal(addrT);
        this.getLocal(valT);
        this.emitStoreAt(s.fieldType);
        return;
      }
      case "if": {
        this.expr(s.cond);
        this.op(0x04, 0x40);
        this.labels.push({ kind: "if", boundary: this.scopeVars.length });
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
        const boundary = this.scopeVars.length;
        this.labels.push({ kind: "while_block", boundary });
        this.op(0x03, 0x40); // loop
        this.labels.push({ kind: "loop", boundary });
        this.gcMaybe();
        this.expr(s.cond);
        this.op(0x45);
        this.op(0x0d);
        this.w.uleb(this.labelDepth("while_block"));
        this.block(s.body);
        this.op(0x0c);
        this.w.uleb(this.labelDepth("loop"));
        this.labels.pop();
        this.op(0x0b);
        this.labels.pop();
        this.op(0x0b);
        return;
      }
      case "for": {
        // Evaluate the list once and own it in a hidden local inside its own scope.
        this.pushScope();
        this.expr(s.iterable);
        const listIdx = this.bindVar(`$for_list${this.locals.length}`, exprType(s.iterable));
        this.setLocal(listIdx);
        const idxIdx = this.declareTemp("Int");
        this.locals[this.locals.length - 1] = I64;
        this.op(0x42);
        this.w.sleb(0n, 64);
        this.setLocal(idxIdx);
        this.op(0x02, 0x40); // block
        const boundary = this.scopeVars.length;
        this.labels.push({ kind: "while_block", boundary });
        this.op(0x03, 0x40); // loop
        this.labels.push({ kind: "loop", boundary });
        this.gcMaybe();
        this.getLocal(idxIdx);
        this.getLocal(listIdx);
        this.callHelper("list_len");
        this.op(0x59); // i64.ge_s
        this.op(0x0d);
        this.w.uleb(this.labelDepth("while_block"));
        // Body block: continue branches to its end, then the increment runs.
        this.labels.push({ kind: "for_body", boundary });
        this.op(0x02, 0x40); // block
        this.pushScope();
        // bind loop variable to a copy of the element
        this.getLocal(listIdx);
        this.getLocal(idxIdx);
        this.callHelper("list_at");
        const elemType = s.varType;
        if (this.isHeap(elemType)) {
          this.w.load32(0);
          this.cloneTop(elemType);
        } else {
          this.emitLoadAt(elemType);
        }
        const vIdx = this.bindVar(s.varName, s.varType);
        this.setLocal(vIdx);
        for (const st of s.body.stmts) this.stmt(st);
        this.releaseScope();
        this.popScope();
        this.op(0x0b); // end body block
        this.labels.pop(); // for_body
        this.getLocal(idxIdx);
        this.op(0x42);
        this.w.sleb(1n, 64);
        this.op(0x7c);
        this.setLocal(idxIdx);
        this.op(0x0c);
        this.w.uleb(this.labelDepth("loop"));
        this.labels.pop(); // loop
        this.op(0x0b);
        this.labels.pop(); // while_block
        this.op(0x0b);
        // release the list handle
        this.releaseScope();
        this.popScope();
        return;
      }
      case "return": {
        if (s.value === null) {
          this.releaseAllScopes();
          this.leaveCall();
          this.op(0x0f);
        } else if (s.valueType === "Unit") {
          this.expr(s.value);
          this.releaseAllScopes();
          this.leaveCall();
          this.op(0x0f);
        } else {
          this.expr(s.value);
          const t = this.declareTemp(s.valueType);
          this.setLocal(t);
          this.releaseAllScopes();
          this.leaveCall();
          this.getLocal(t);
          this.op(0x0f);
        }
        return;
      }
      case "break": {
        this.releaseScopesAbove(this.loopBoundary("while_block"));
        this.op(0x0c);
        this.w.uleb(this.labelDepth("while_block"));
        return;
      }
      case "continue": {
        // A for loop has an extra body block label; continue branches there
        // so the index increment still runs. A while loop branches to loop.
        let target = -1;
        for (let i = this.labels.length - 1; i >= 0; i--) {
          const k = this.labels[i]!.kind;
          if (k === "loop" || k === "for_body") {
            target = i;
            break;
          }
        }
        if (target < 0) throw new Error("internal error: no loop label for continue");
        this.releaseScopesAbove(this.labels[target]!.boundary);
        this.op(0x0c);
        this.w.uleb(this.labels.length - 1 - target);
        return;
      }
      case "expr": {
        this.expr(s.expr);
        if (exprType(s.expr) !== "Unit") {
          if (this.isHeap(exprType(s.expr))) this.dropTop(exprType(s.expr));
          else this.op(0x1a);
        }
        return;
      }
    }
  }

  callImport(name: string): void {
    this.op(0x10);
    this.w.uleb(this.ctx.importIndex(name));
  }

  private trapArith(kind: number, pos: { line: number; file: string }): void {
    this.i32(kind);
    this.i64(BigInt(pos.line));
    this.i32(this.ctx.literalPtr(pos.file));
    this.callImport("arith_fail");
    this.op(0x00);
  }

  enterCall(pos: { line: number; file: string }): void {
    const g = this.ctx.callDepthGlobal;
    this.gget(g);
    this.i32(1);
    this.op(0x6a);
    this.gset(g);
    this.gget(g);
    this.i32(this.ctx.recursionLimit);
    this.op(0x4a); // i32.gt_s
    this.ifVoid();
    this.i64(BigInt(pos.line));
    this.i32(this.ctx.literalPtr(pos.file));
    this.callImport("recursion_fail");
    this.op(0x00);
    this.end();
  }

  leaveCall(): void {
    const g = this.ctx.callDepthGlobal;
    this.gget(g);
    this.i32(1);
    this.op(0x6b);
    this.gset(g);
  }

  private emitIntBinary(op: string, a: number, b: number, pos: { line: number; file: string }): void {
    const r = this.declareTemp("Int");
    const f = (x: number): void => this.getLocal(x);
    if (op === "+") {
      f(a); f(b); this.op(0x7c); this.setLocal(r);
      // overflow when (b > 0 && r < a) || (b < 0 && r > a)
      f(b); this.i64(0n); this.op(0x55);
      f(r); f(a); this.op(0x53);
      this.op(0x71);
      f(b); this.i64(0n); this.op(0x53);
      f(r); f(a); this.op(0x55);
      this.op(0x71);
      this.op(0x72);
      this.ifVoid();
      this.trapArith(0, pos);
      this.end();
      f(r);
      return;
    }
    if (op === "-") {
      f(a); f(b); this.op(0x7d); this.setLocal(r);
      // overflow when (b > 0 && r > a) || (b < 0 && r < a)
      f(b); this.i64(0n); this.op(0x55);
      f(r); f(a); this.op(0x55);
      this.op(0x71);
      f(b); this.i64(0n); this.op(0x53);
      f(r); f(a); this.op(0x53);
      this.op(0x71);
      this.op(0x72);
      this.ifVoid();
      this.trapArith(1, pos);
      this.end();
      f(r);
      return;
    }
    if (op === "*") {
      f(a); f(b); this.op(0x7e); this.setLocal(r);
      // only check when both operands are non-zero
      f(a); this.i64(0n); this.op(0x52);
      f(b); this.i64(0n); this.op(0x52);
      this.op(0x71);
      this.ifVoid();
      // a == MIN && b == -1, or b == MIN && a == -1
      f(a); this.i64(-9223372036854775808n); this.op(0x51);
      f(b); this.i64(-1n); this.op(0x51);
      this.op(0x71);
      f(b); this.i64(-9223372036854775808n); this.op(0x51);
      f(a); this.i64(-1n); this.op(0x51);
      this.op(0x71);
      this.op(0x72);
      this.ifVoid();
      this.trapArith(2, pos);
      this.end();
      f(r); f(b); this.op(0x7f); f(a); this.op(0x52);
      this.ifVoid();
      this.trapArith(2, pos);
      this.end();
      this.end();
      f(r);
      return;
    }
    if (op === "/") {
      f(b); this.i64(0n); this.op(0x51);
      this.ifVoid();
      this.trapArith(4, pos);
      this.end();
      f(a); this.i64(-9223372036854775808n); this.op(0x51);
      f(b); this.i64(-1n); this.op(0x51);
      this.op(0x71);
      this.ifVoid();
      this.trapArith(6, pos);
      this.end();
      f(a); f(b); this.op(0x7f);
      return;
    }
    if (op === "%") {
      f(b); this.i64(0n); this.op(0x51);
      this.ifVoid();
      this.trapArith(5, pos);
      this.end();
      f(a); this.i64(-9223372036854775808n); this.op(0x51);
      f(b); this.i64(-1n); this.op(0x51);
      this.op(0x71);
      this.ifResult(I64);
      this.i64(0n);
      this.elseOp();
      f(a); f(b); this.op(0x81);
      this.end();
      return;
    }
    throw new Error(`internal error: checked Int operator ${op}`);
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
      const lt = this.declareTemp("String");
      this.setLocal(lt);
      this.expr(e.right);
      const rt = this.declareTemp("String");
      this.setLocal(rt);
      this.getLocal(lt);
      this.getLocal(rt);
      if (op === "+") {
        this.callHelper("concat");
        const res = this.declareTemp("String");
        this.setLocal(res);
        this.getLocal(lt);
        this.dropTop("String");
        this.getLocal(rt);
        this.dropTop("String");
        this.getLocal(res);
        return;
      }
      if (op === "==" || op === "!=") {
        this.callHelper("eq");
        if (op === "!=") this.op(0x45);
        const res = this.declareTemp("Bool");
        this.setLocal(res);
        this.getLocal(lt);
        this.dropTop("String");
        this.getLocal(rt);
        this.dropTop("String");
        this.getLocal(res);
        return;
      }
      throw new Error(`internal error: Wasm binary operator ${op} on String`);
    }
    if (t === "Int" && (op === "+" || op === "-" || op === "*" || op === "/" || op === "%")) {
      const a = this.declareTemp("Int");
      const b = this.declareTemp("Int");
      this.expr(e.left);
      this.setLocal(a);
      this.expr(e.right);
      this.setLocal(b);
      this.emitIntBinary(op, a, b, e.pos);
      return;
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

  private emitWasmArmBody(arm: IrMatchArm, res: number | null): void {
    const bodyType = exprType(arm.body);
    this.expr(arm.body);
    if (res === null) {
      if (bodyType !== "Unit") {
        if (this.isHeap(bodyType)) this.dropTop(bodyType);
        else this.op(0x1a);
      }
    } else {
      this.setLocal(res);
    }
  }

  private wasmFieldAddr(ptr: number, k: number): void {
    this.getLocal(ptr);
    const off = SLOT * (1 + k);
    if (off !== 0) {
      this.i32(off);
      this.op(0x6a);
    }
  }

  private wasmPatternTest(p: IrPattern, ptr: number): void {
    if (p.kind === "wildcard" || p.kind === "binding") {
      this.i32(1);
      return;
    }
    this.getLocal(ptr);
    this.w.load32(0);
    this.i32(p.variantIndex);
    this.op(0x46);
    this.ifResult(I32);
    let first = true;
    p.fields.forEach((field, k) => {
      if (field.kind !== "variant") return;
      const child = this.declareTemp(field.type);
      this.wasmFieldAddr(ptr, k);
      this.w.load32(0);
      this.setLocal(child);
      this.wasmPatternTest(field, child);
      if (!first) this.op(0x71);
      first = false;
    });
    if (first) this.i32(1);
    this.elseOp();
    this.i32(0);
    this.end();
  }

  private wasmBindPattern(p: IrPattern, ptr: number): void {
    if (p.kind !== "variant") return;
    p.fields.forEach((field, k) => {
      if (field.kind === "wildcard") return;
      if (field.kind === "binding") {
        this.wasmFieldAddr(ptr, k);
        if (this.isHeap(field.type)) {
          this.w.load32(0);
          this.cloneTop(field.type);
        } else {
          this.emitLoadAt(field.type);
        }
        const idx = this.bindVar(field.name, field.type);
        this.setLocal(idx);
        return;
      }
      const child = this.declareTemp(field.type);
      this.wasmFieldAddr(ptr, k);
      this.w.load32(0);
      this.setLocal(child);
      this.wasmBindPattern(field, child);
    });
  }

  match(e: Extract<IrExpr, { kind: "match" }>): void {
    this.expr(e.scrutinee);
    const scrut = this.declareTemp(e.scrutineeType);
    this.setLocal(scrut);
    let res: number | null = null;
    if (e.type !== "Unit") {
      res = this.declareTemp(e.type);
    }
    this.blockVoid();
    for (const arm of e.arms) {
      this.wasmPatternTest(arm.pattern, scrut);
      const matches = this.declareTemp("Bool");
      this.setLocal(matches);
      this.getLocal(matches);
      this.ifVoid();
      this.pushScope();
      this.wasmBindPattern(arm.pattern, scrut);
      if (arm.guard) {
        this.expr(arm.guard);
        this.ifVoid();
        this.emitWasmArmBody(arm, res);
        this.releaseScope();
        this.br(2);
        this.end();
        this.releaseScope();
        this.popScope();
      } else {
        this.emitWasmArmBody(arm, res);
        this.releaseScope();
        this.popScope();
        this.br(1);
      }
      this.end();
    }
    this.i32(this.ctx.literalPtr("no match arm matched"));
    this.callImport("panic");
    this.op(0x00);
    this.end();
    this.getLocal(scrut);
    this.dropTop(e.scrutineeType);
    if (res !== null) this.getLocal(res);
  }

  extendedBuiltin(e: Extract<IrExpr, { kind: "builtin" }>): boolean {
    const name = e.name;
    const args = e.args;
    const argT = e.argTypes;
    const strArg = (i: number): number => {
      this.expr(args[i]!);
      const t = this.declareTemp("String");
      this.setLocal(t);
      return t;
    };
    const intArg = (i: number): number => {
      this.expr(args[i]!);
      const t = this.declareTemp("Int");
      this.setLocal(t);
      return t;
    };
    const floatArg = (i: number): number => {
      this.expr(args[i]!);
      const t = this.declareTemp("Float");
      this.setLocal(t);
      return t;
    };
    const dropStr = (t: number): void => {
      this.getLocal(t);
      this.dropTop("String");
    };
    const hostString = (imp: string, argCount: number): void => {
      const ts: number[] = [];
      for (let i = 0; i < argCount; i++) ts.push(strArg(i));
      for (const t of ts) this.getLocal(t);
      this.callImport(imp);
      const res = this.declareTemp(e.type);
      this.setLocal(res);
      for (let i = ts.length - 1; i >= 0; i--) dropStr(ts[i]!);
      this.getLocal(res);
    };
    if (name === "split") { hostString("str_split", 2); return true; }
    if (name === "join") {
      this.expr(args[0]!);
      const list = this.declareTemp(argT[0]!);
      this.setLocal(list);
      const sep = strArg(1);
      this.getLocal(list);
      this.getLocal(sep);
      this.callImport("str_join");
      const res = this.declareTemp("String");
      this.setLocal(res);
      dropStr(sep);
      this.getLocal(list);
      this.dropTop(argT[0]!);
      this.getLocal(res);
      return true;
    }
    if (name === "trim" || name === "upper" || name === "lower") {
      hostString(name === "trim" ? "str_trim" : name === "upper" ? "str_upper" : "str_lower", 1);
      return true;
    }
    if (name === "replace") { hostString("str_replace", 3); return true; }
    if (name === "starts_with" || name === "ends_with") {
      const a = strArg(0);
      const b = strArg(1);
      this.getLocal(a);
      this.getLocal(b);
      this.callImport(name === "starts_with" ? "str_starts_with" : "str_ends_with");
      const res = this.declareTemp("Bool");
      this.setLocal(res);
      dropStr(b);
      dropStr(a);
      this.getLocal(res);
      return true;
    }
    if (name === "parse_int" || name === "parse_float") {
      const isInt = name === "parse_int";
      const s = strArg(0);
      this.getLocal(s);
      this.callImport(isInt ? "parse_i64_ok" : "parse_f64_ok");
      const ok = this.declareTemp("Bool");
      this.setLocal(ok);
      const enumName = e.type;
      this.op(0x41);
      this.w.sleb(BigInt(enumSize(this.mod, enumName)), 32);
      this.callHelper("alloc");
      const box = this.declareTemp(enumName);
      this.setLocal(box);
      this.stampKind(box, this.ctx.typeKind(enumName));
      this.getLocal(box);
      this.getLocal(ok);
      this.op(0x45); // eqz: 0 = Ok, 1 = Err
      this.w.store32(0);
      this.getLocal(ok);
      this.ifVoid();
      this.getLocal(box);
      this.i32(SLOT);
      this.op(0x6a);
      this.getLocal(s);
      this.callImport(isInt ? "parse_i64" : "parse_f64");
      if (isInt) this.w.store64(0);
      else this.w.storeF64(0);
      this.elseOp();
      this.getLocal(box);
      this.i32(SLOT);
      this.op(0x6a);
      this.i32(this.ctx.literalPtr(isInt ? "invalid integer" : "invalid float"));
      this.w.store32(0);
      this.end();
      dropStr(s);
      this.getLocal(box);
      return true;
    }
    if (name === "parse_int_or" || name === "parse_float_or") {
      const isInt = name === "parse_int_or";
      const s = strArg(0);
      this.getLocal(s);
      this.callImport(isInt ? "parse_i64_ok" : "parse_f64_ok");
      const ok = this.declareTemp("Bool");
      this.setLocal(ok);
      this.getLocal(ok);
      this.ifResult(isInt ? I64 : F64);
      this.getLocal(s);
      this.callImport(isInt ? "parse_i64" : "parse_f64");
      this.elseOp();
      this.expr(args[1]!);
      this.end();
      const res = this.declareTemp(isInt ? "Int" : "Float");
      this.setLocal(res);
      dropStr(s);
      this.getLocal(res);
      return true;
    }
    if (name === "from_int") {
      this.expr(args[0]!);
      this.callHelper("from_i64");
      return true;
    }
    if (name === "from_float") {
      this.expr(args[0]!);
      this.callImport("str_f64");
      return true;
    }
    if (name === "from_codepoint") {
      this.expr(args[0]!);
      this.callImport("from_codepoint");
      return true;
    }
    if (name === "char_at") {
      const s = strArg(0);
      const i = intArg(1);
      this.getLocal(s);
      this.getLocal(i);
      this.callImport("str_char_at");
      const res = this.declareTemp("String");
      this.setLocal(res);
      dropStr(s);
      this.getLocal(res);
      return true;
    }
    if (name === "byte_at") {
      const s = strArg(0);
      const i = intArg(1);
      this.getLocal(s);
      this.getLocal(i);
      this.callImport("str_byte_at");
      const res = this.declareTemp("Int");
      this.setLocal(res);
      dropStr(s);
      this.getLocal(res);
      return true;
    }
    if (name === "contains" || name === "index_of") {
      if (argT[0] === "String") {
        const a = strArg(0);
        const b = strArg(1);
        this.getLocal(a);
        this.getLocal(b);
        this.callImport(name === "contains" ? "str_contains" : "str_index_of");
        const rt: IrType = name === "contains" ? "Bool" : "Int";
        const res = this.declareTemp(rt);
        this.setLocal(res);
        dropStr(b);
        dropStr(a);
        this.getLocal(res);
        return true;
      }
      this.expr(args[0]!);
      const list = this.declareTemp(argT[0]!);
      this.setLocal(list);
      const elemType = listElemType(argT[0]!)!;
      this.expr(args[1]!);
      const val = this.declareTemp(elemType);
      this.setLocal(val);
      this.getLocal(list);
      this.getLocal(val);
      if (elemType === "Float") this.op(0xbd);
      else if (elemType === "Bool" || this.isHeap(elemType)) this.op(0xad);
      const kind = elemType === "Int" || elemType === "IntLit" ? 0 : elemType === "Float" ? 1 : elemType === "Bool" ? 2 : 3;
      this.op(0x41);
      this.w.sleb(BigInt(kind), 32);
      this.callImport("list_index_of");
      const idx = this.declareTemp("Int");
      this.setLocal(idx);
      if (this.isHeap(elemType)) {
        this.getLocal(val);
        this.dropTop(elemType);
      }
      this.getLocal(list);
      this.dropTop(argT[0]!);
      if (name === "index_of") {
        this.getLocal(idx);
        return true;
      }
      this.getLocal(idx);
      this.i64(0n);
      this.op(0x59); // idx >= 0
      return true;
    }
    if (name === "slice") {
      if (argT[0] === "String") {
        const s = strArg(0);
        const a = intArg(1);
        const b = intArg(2);
        this.getLocal(s);
        this.getLocal(a);
        this.getLocal(b);
        this.callImport("str_slice");
        const res = this.declareTemp("String");
        this.setLocal(res);
        dropStr(s);
        this.getLocal(res);
        return true;
      }
      this.expr(args[0]!);
      const list = this.declareTemp(argT[0]!);
      this.setLocal(list);
      const elemType = listElemType(argT[0]!)!;
      const start = this.declareTemp("Int");
      this.locals[this.locals.length - 1] = I64;
      this.expr(args[1]!);
      this.setLocal(start);
      const end = this.declareTemp("Int");
      this.locals[this.locals.length - 1] = I64;
      this.expr(args[2]!);
      this.setLocal(end);
      // start = max(start, 0)
      this.getLocal(start);
      this.i64(0n);
      this.op(0x53);
      this.ifVoid();
      this.i64(0n);
      this.setLocal(start);
      this.end();
      // end = min(end, len)
      this.getLocal(end);
      this.getLocal(list);
      this.callHelper("list_len");
      this.op(0x55);
      this.ifVoid();
      this.getLocal(list);
      this.callHelper("list_len");
      this.setLocal(end);
      this.end();
      this.op(0x41);
      this.w.sleb(BigInt(this.ctx.typeKind(argT[0]!)), 32);
      this.callHelper("list_new");
      const out = this.declareTemp(argT[0]!);
      this.setLocal(out);
      const i = this.declareTemp("Int");
      this.locals[this.locals.length - 1] = I64;
      this.getLocal(start);
      this.setLocal(i);
      this.blockVoid();
      this.loopVoid();
      this.getLocal(i);
      this.getLocal(end);
      this.op(0x59); // i >= end
      this.brIf(1);
      const item = this.emitLoadListElem(list, i, elemType);
      this.emitPushListElem(out, item, elemType);
      this.getLocal(i);
      this.i64(1n);
      this.op(0x7c);
      this.setLocal(i);
      this.br(0);
      this.end();
      this.end();
      this.getLocal(list);
      this.dropTop(argT[0]!);
      this.getLocal(out);
      return true;
    }
    if (name === "pop" || name === "insert" || name === "remove_at") {
      this.expr(args[0]!);
      const list = this.declareTemp(argT[0]!);
      this.setLocal(list);
      const elemType = listElemType(argT[0]!)!;
      if (name === "pop") {
        this.getLocal(list);
        this.callHelper("list_pop");
      } else {
        const idx = intArg(1);
        if (name === "remove_at") {
          this.getLocal(list);
          this.getLocal(idx);
          this.callHelper("list_remove");
        } else {
          this.expr(args[2]!);
          const val = this.declareTemp(elemType);
          this.setLocal(val);
          this.getLocal(list);
          this.getLocal(idx);
          this.getLocal(val);
          if (elemType === "Float") this.op(0xbd);
          else if (elemType === "Bool" || this.isHeap(elemType)) this.op(0xad);
          this.callHelper("list_insert");
          this.getLocal(list);
          this.dropTop(argT[0]!);
          return true;
        }
      }
      if (elemType === "Float") this.op(0xbf);
      else if (elemType === "Bool" || this.isHeap(elemType)) this.op(0xa7);
      const res = this.declareTemp(elemType);
      this.setLocal(res);
      this.getLocal(list);
      this.dropTop(argT[0]!);
      this.getLocal(res);
      return true;
    }
    if (name === "reverse") {
      this.expr(args[0]!);
      const list = this.declareTemp(argT[0]!);
      this.setLocal(list);
      const elemType = listElemType(argT[0]!)!;
      this.op(0x41);
      this.w.sleb(BigInt(this.ctx.typeKind(argT[0]!)), 32);
      this.callHelper("list_new");
      const out = this.declareTemp(argT[0]!);
      this.setLocal(out);
      const i = this.declareTemp("Int");
      this.locals[this.locals.length - 1] = I64;
      this.getLocal(list);
      this.callHelper("list_len");
      this.i64(1n);
      this.op(0x7d);
      this.setLocal(i);
      this.blockVoid();
      this.loopVoid();
      this.getLocal(i);
      this.i64(0n);
      this.op(0x53);
      this.brIf(1);
      const item = this.emitLoadListElem(list, i, elemType);
      this.emitPushListElem(out, item, elemType);
      this.getLocal(i);
      this.i64(1n);
      this.op(0x7d);
      this.setLocal(i);
      this.br(0);
      this.end();
      this.end();
      this.getLocal(list);
      this.dropTop(argT[0]!);
      this.getLocal(out);
      return true;
    }
    if (name === "sort") {
      this.expr(args[0]!);
      const list = this.declareTemp(argT[0]!);
      this.setLocal(list);
      const elemType = listElemType(argT[0]!)!;
      const kind = elemType === "Int" || elemType === "IntLit" ? 0 : elemType === "Float" ? 1 : 2;
      this.getLocal(list);
      this.op(0x41);
      this.w.sleb(BigInt(kind), 32);
      this.callImport("list_sort");
      const res = this.declareTemp(argT[0]!);
      this.setLocal(res);
      this.getLocal(list);
      this.dropTop(argT[0]!);
      this.getLocal(res);
      return true;
    }
    if (name === "find") {
      this.expr(args[0]!);
      const list = this.declareTemp(argT[0]!);
      this.setLocal(list);
      const elemType = listElemType(argT[0]!)!;
      this.expr(args[1]!);
      const fnType = argT[1]!;
      const fn = this.declareTemp(fnType);
      this.setLocal(fn);
      const res = this.declareTemp("Int");
      this.locals[this.locals.length - 1] = I64;
      this.i64(-1n);
      this.setLocal(res);
      const i = this.declareTemp("Int");
      this.locals[this.locals.length - 1] = I64;
      this.i64(0n);
      this.setLocal(i);
      this.blockVoid();
      this.loopVoid();
      this.getLocal(i);
      this.getLocal(list);
      this.callHelper("list_len");
      this.op(0x59);
      this.brIf(1);
      const item = this.emitLoadListElem(list, i, elemType);
      this.callClosure(fn, fnType, [{ idx: item, type: elemType }]);
      const cond = this.declareTemp("Bool");
      this.setLocal(cond);
      if (this.isHeap(elemType)) {
        this.getLocal(item);
        this.dropTop(elemType);
      }
      this.getLocal(cond);
      this.ifVoid();
      this.getLocal(i);
      this.setLocal(res);
      this.br(2);
      this.end();
      this.getLocal(i);
      this.i64(1n);
      this.op(0x7c);
      this.setLocal(i);
      this.br(0);
      this.end();
      this.end();
      this.getLocal(fn);
      this.dropTop(fnType);
      this.getLocal(list);
      this.dropTop(argT[0]!);
      this.getLocal(res);
      return true;
    }
    if (name === "sort_by") {
      this.expr(args[0]!);
      const list = this.declareTemp(argT[0]!);
      this.setLocal(list);
      const elemType = listElemType(argT[0]!)!;
      this.expr(args[1]!);
      const fnType = argT[1]!;
      const fn = this.declareTemp(fnType);
      this.setLocal(fn);
      this.op(0x41);
      this.w.sleb(BigInt(this.ctx.typeKind(argT[0]!)), 32);
      this.callHelper("list_new");
      const out = this.declareTemp(argT[0]!);
      this.setLocal(out);
      // Copy elements into a new list (heap elements are cloned).
      const ci = this.declareTemp("Int");
      this.locals[this.locals.length - 1] = I64;
      this.i64(0n);
      this.setLocal(ci);
      this.blockVoid();
      this.loopVoid();
      this.getLocal(ci);
      this.getLocal(list);
      this.callHelper("list_len");
      this.op(0x59);
      this.brIf(1);
      const cItem = this.emitLoadListElem(list, ci, elemType);
      this.emitPushListElem(out, cItem, elemType);
      this.getLocal(ci);
      this.i64(1n);
      this.op(0x7c);
      this.setLocal(ci);
      this.br(0);
      this.end();
      this.end();
      // Stable bottom-up merge sort over raw 8-byte slots. The temporary
      // buffer is raw memory, so element reference counts do not change.
      const n = this.declareTemp("Int");
      this.locals[this.locals.length - 1] = I64;
      this.getLocal(out);
      this.callHelper("list_len");
      this.setLocal(n);
      const data = this.declareTemp("Int");
      this.locals[this.locals.length - 1] = I32;
      const tmp = this.declareTemp("Int");
      this.locals[this.locals.length - 1] = I32;
      const width = this.declareTemp("Int");
      this.locals[this.locals.length - 1] = I64;
      const start = this.declareTemp("Int");
      this.locals[this.locals.length - 1] = I64;
      const mid = this.declareTemp("Int");
      this.locals[this.locals.length - 1] = I64;
      const end = this.declareTemp("Int");
      this.locals[this.locals.length - 1] = I64;
      const i = this.declareTemp("Int");
      this.locals[this.locals.length - 1] = I64;
      const j = this.declareTemp("Int");
      this.locals[this.locals.length - 1] = I64;
      const k = this.declareTemp("Int");
      this.locals[this.locals.length - 1] = I64;
      const addrI = this.declareTemp("Int");
      this.locals[this.locals.length - 1] = I32;
      const addrJ = this.declareTemp("Int");
      this.locals[this.locals.length - 1] = I32;
      const addrDst = this.declareTemp("Int");
      this.locals[this.locals.length - 1] = I32;
      const bitsI = this.declareTemp("Int");
      this.locals[this.locals.length - 1] = I64;
      const bitsJ = this.declareTemp("Int");
      this.locals[this.locals.length - 1] = I64;
      const cond = this.declareTemp("Bool");
      let valI = bitsI;
      let valJ = bitsJ;
      if (elemType === "Float") {
        valI = this.declareTemp("Float");
        valJ = this.declareTemp("Float");
      } else if (elemType === "Bool" || this.isHeap(elemType)) {
        valI = this.declareTemp(elemType);
        valJ = this.declareTemp(elemType);
      }
      const emitCopySlot = (srcAddr: number, index: number, destBase: number) => {
        this.getLocal(destBase);
        this.getLocal(index);
        this.i64(8n);
        this.op(0x7e);
        this.op(0xa7);
        this.op(0x6a);
        this.setLocal(addrDst);
        this.getLocal(addrDst);
        this.getLocal(srcAddr);
        this.w.load64(0);
        this.w.store64(0);
      };
      const emitDataAddr = (index: number, dst: number) => {
        this.getLocal(data);
        this.getLocal(index);
        this.i64(8n);
        this.op(0x7e);
        this.op(0xa7);
        this.op(0x6a);
        this.setLocal(dst);
      };
      // if (n > 1) { ... }
      this.getLocal(n);
      this.i64(1n);
      this.op(0x55);
      this.ifVoid();
      this.getLocal(out);
      this.w.load32(16);
      this.setLocal(data);
      this.getLocal(n);
      this.i64(8n);
      this.op(0x7e);
      this.op(0xa7);
      this.callHelper("alloc");
      this.setLocal(tmp);
      this.i64(1n);
      this.setLocal(width);
      this.blockVoid();
      this.loopVoid();
      this.getLocal(width);
      this.getLocal(n);
      this.op(0x59);
      this.brIf(1);
      this.i64(0n);
      this.setLocal(start);
      this.blockVoid();
      this.loopVoid();
      this.getLocal(start);
      this.getLocal(n);
      this.op(0x59);
      this.brIf(1);
      // mid = min(start + width, n)
      this.getLocal(start);
      this.getLocal(width);
      this.op(0x7c);
      this.setLocal(mid);
      this.getLocal(mid);
      this.getLocal(n);
      this.op(0x55);
      this.ifVoid();
      this.getLocal(n);
      this.setLocal(mid);
      this.end();
      // end = min(start + width * 2, n)
      this.getLocal(start);
      this.getLocal(width);
      this.getLocal(width);
      this.op(0x7c);
      this.op(0x7c);
      this.setLocal(end);
      this.getLocal(end);
      this.getLocal(n);
      this.op(0x55);
      this.ifVoid();
      this.getLocal(n);
      this.setLocal(end);
      this.end();
      this.getLocal(start);
      this.setLocal(i);
      this.getLocal(mid);
      this.setLocal(j);
      this.getLocal(start);
      this.setLocal(k);
      this.blockVoid();
      this.loopVoid();
      this.getLocal(i);
      this.getLocal(mid);
      this.op(0x59);
      this.brIf(1);
      this.getLocal(j);
      this.getLocal(end);
      this.op(0x59);
      this.brIf(1);
      emitDataAddr(i, addrI);
      emitDataAddr(j, addrJ);
      this.getLocal(addrI);
      this.w.load64(0);
      this.setLocal(bitsI);
      this.getLocal(addrJ);
      this.w.load64(0);
      this.setLocal(bitsJ);
      if (elemType === "Float") {
        this.getLocal(bitsI);
        this.op(0xbf);
        this.setLocal(valI);
        this.getLocal(bitsJ);
        this.op(0xbf);
        this.setLocal(valJ);
      } else if (elemType === "Bool" || this.isHeap(elemType)) {
        this.getLocal(bitsI);
        this.op(0xa7);
        this.setLocal(valI);
        this.getLocal(bitsJ);
        this.op(0xa7);
        this.setLocal(valJ);
      } else {
        this.getLocal(bitsI);
        this.setLocal(valI);
        this.getLocal(bitsJ);
        this.setLocal(valJ);
      }
      // Stable: take the right item only when right < left.
      this.callClosure(fn, fnType, [
        { idx: valJ, type: elemType },
        { idx: valI, type: elemType },
      ]);
      this.setLocal(cond);
      this.getLocal(cond);
      this.ifVoid();
      emitCopySlot(addrJ, k, tmp);
      this.getLocal(j);
      this.i64(1n);
      this.op(0x7c);
      this.setLocal(j);
      this.elseOp();
      emitCopySlot(addrI, k, tmp);
      this.getLocal(i);
      this.i64(1n);
      this.op(0x7c);
      this.setLocal(i);
      this.end();
      this.getLocal(k);
      this.i64(1n);
      this.op(0x7c);
      this.setLocal(k);
      this.br(0);
      this.end();
      this.end();
      // Copy the rest of the left half.
      this.blockVoid();
      this.loopVoid();
      this.getLocal(i);
      this.getLocal(mid);
      this.op(0x59);
      this.brIf(1);
      emitDataAddr(i, addrI);
      emitCopySlot(addrI, k, tmp);
      this.getLocal(i);
      this.i64(1n);
      this.op(0x7c);
      this.setLocal(i);
      this.getLocal(k);
      this.i64(1n);
      this.op(0x7c);
      this.setLocal(k);
      this.br(0);
      this.end();
      this.end();
      // Copy the rest of the right half.
      this.blockVoid();
      this.loopVoid();
      this.getLocal(j);
      this.getLocal(end);
      this.op(0x59);
      this.brIf(1);
      emitDataAddr(j, addrJ);
      emitCopySlot(addrJ, k, tmp);
      this.getLocal(j);
      this.i64(1n);
      this.op(0x7c);
      this.setLocal(j);
      this.getLocal(k);
      this.i64(1n);
      this.op(0x7c);
      this.setLocal(k);
      this.br(0);
      this.end();
      this.end();
      this.getLocal(start);
      this.getLocal(width);
      this.getLocal(width);
      this.op(0x7c);
      this.op(0x7c);
      this.setLocal(start);
      this.br(0);
      this.end();
      this.end();
      // memcpy(data, tmp, n * 8)
      this.getLocal(data);
      this.getLocal(tmp);
      this.getLocal(n);
      this.i64(8n);
      this.op(0x7e);
      this.op(0xa7);
      this.callHelper("memcpy");
      this.getLocal(width);
      this.i64(2n);
      this.op(0x7e);
      this.setLocal(width);
      this.br(0);
      this.end();
      this.end();
      this.getLocal(tmp);
      this.callHelper("free_raw");
      this.end();
      this.getLocal(fn);
      this.dropTop(fnType);
      this.getLocal(list);
      this.dropTop(argT[0]!);
      this.getLocal(out);
      return true;
    }
    if (name.startsWith("math.")) {
      const op = name.slice(5);
      if (op === "sqrt" || op === "floor" || op === "ceil" || op === "trunc") {
        this.expr(args[0]!);
        this.op(op === "sqrt" ? 0x9f : op === "floor" ? 0x9c : op === "ceil" ? 0x9b : 0x9d);
        return true;
      }
      if (op === "round") {
        this.expr(args[0]!);
        this.callImport("round_f64");
        return true;
      }
      if (op === "pow" || op === "hypot" || op === "exp" || op === "log" || op === "log10" || op === "sin" || op === "cos" || op === "tan") {
        const a = floatArg(0);
        if (op === "pow" || op === "hypot") {
          const b = floatArg(1);
          this.getLocal(a);
          this.getLocal(b);
        } else {
          this.getLocal(a);
        }
        this.callImport(`${op}_f64`);
        return true;
      }
      if (op === "abs") {
        if (argT[0] === "Float") {
          this.expr(args[0]!);
          this.op(0x99);
        } else {
          this.expr(args[0]!);
          const t = this.declareTemp("Int");
          this.setLocal(t);
          this.getLocal(t);
          this.i64(0n);
          this.op(0x53);
          this.ifResult(I64);
          this.i64(0n);
          this.getLocal(t);
          this.op(0x7d);
          this.elseOp();
          this.getLocal(t);
          this.end();
        }
        return true;
      }
      if (op === "min" || op === "max") {
        const t = argT[0] === "Float" ? "Float" : "Int";
        const a = t === "Float" ? floatArg(0) : intArg(0);
        const b = t === "Float" ? floatArg(1) : intArg(1);
        this.getLocal(a);
        this.getLocal(b);
        this.getLocal(a);
        this.getLocal(b);
        if (t === "Float") this.op(op === "min" ? 0x63 : 0x64);
        else this.op(op === "min" ? 0x53 : 0x55);
        this.op(0x1b);
        return true;
      }
      if (op === "clamp") {
        const t = argT[0] === "Float" ? "Float" : "Int";
        const x = t === "Float" ? floatArg(0) : intArg(0);
        const lo = t === "Float" ? floatArg(1) : intArg(1);
        const hi = t === "Float" ? floatArg(2) : intArg(2);
        const vt = t === "Float" ? F64 : I64;
        this.getLocal(x);
        this.getLocal(lo);
        this.op(t === "Float" ? 0x63 : 0x53);
        this.ifResult(vt);
        this.getLocal(lo);
        this.elseOp();
        this.getLocal(x);
        this.getLocal(hi);
        this.op(t === "Float" ? 0x64 : 0x55);
        this.ifResult(vt);
        this.getLocal(hi);
        this.elseOp();
        this.getLocal(x);
        this.end();
        this.end();
        return true;
      }
      if (op === "sign") {
        if (argT[0] === "Float") {
          this.expr(args[0]!);
          const t = this.declareTemp("Float");
          this.setLocal(t);
          this.getLocal(t);
          this.op(0x44);
          this.w.f64(0.0);
          this.op(0x63);
          this.ifResult(F64);
          this.op(0x44);
          this.w.f64(-1.0);
          this.elseOp();
          this.getLocal(t);
          this.op(0x44);
          this.w.f64(0.0);
          this.op(0x64);
          this.ifResult(F64);
          this.op(0x44);
          this.w.f64(1.0);
          this.elseOp();
          this.op(0x44);
          this.w.f64(0.0);
          this.end();
          this.end();
        } else {
          this.expr(args[0]!);
          const t = this.declareTemp("Int");
          this.setLocal(t);
          this.getLocal(t);
          this.i64(0n);
          this.op(0x53);
          this.ifResult(I64);
          this.i64(-1n);
          this.elseOp();
          this.getLocal(t);
          this.i64(0n);
          this.op(0x55);
          this.ifResult(I64);
          this.i64(1n);
          this.elseOp();
          this.i64(0n);
          this.end();
          this.end();
        }
        return true;
      }
      return false;
    }
    if (name === "__time__now_ms" || name === "__time__now_secs") {
      this.callImport(name === "__time__now_ms" ? "time_now_ms" : "time_now_secs");
      return true;
    }
    if (name === "abs") {
      if (argT[0] === "Float") {
        this.expr(args[0]!);
        this.op(0x99);
      } else {
        this.expr(args[0]!);
        const t = this.declareTemp("Int");
        this.setLocal(t);
        this.getLocal(t);
        this.i64(0n);
        this.op(0x53);
        this.ifResult(I64);
        this.i64(0n);
        this.getLocal(t);
        this.op(0x7d);
        this.elseOp();
        this.getLocal(t);
        this.end();
      }
      return true;
    }
    if (name === "floor" || name === "ceil") {
      this.expr(args[0]!);
      this.op(name === "floor" ? 0x9c : 0x9b);
      return true;
    }
    if (name === "round") {
      this.expr(args[0]!);
      this.callImport("round_f64");
      return true;
    }
    if (name === "min" || name === "max") {
      const t = argT[0] === "Float" ? "Float" : "Int";
      const a = t === "Float" ? floatArg(0) : intArg(0);
      const b = t === "Float" ? floatArg(1) : intArg(1);
      this.getLocal(a);
      this.getLocal(b);
      this.getLocal(a);
      this.getLocal(b);
      if (t === "Float") this.op(name === "min" ? 0x63 : 0x64);
      else this.op(name === "min" ? 0x53 : 0x55);
      this.op(0x1b);
      return true;
    }
    if (name === "pow") {
      const a = floatArg(0);
      const b = floatArg(1);
      this.getLocal(a);
      this.getLocal(b);
      this.callImport("pow_f64");
      return true;
    }
    if (name === "sqrt") {
      this.expr(args[0]!);
      this.op(0x9f);
      return true;
    }
    if (name === "random") {
      this.expr(args[0]!);
      this.callImport("random_f64");
      return true;
    }
    return false;
  }

  builtin(e: Extract<IrExpr, { kind: "builtin" }>): void {
    if (e.name === "panic") {
      this.expr(e.args[0]!);
      const s = this.declareTemp("String");
      this.setLocal(s);
      this.getLocal(s);
      this.callImport("panic");
      this.op(0x00); // unreachable after reporting
      return;
    }
    if (e.name === "eq") {
      const t = e.argTypes[0]!;
      this.expr(e.args[0]!);
      const a = this.declareTemp(t);
      this.setLocal(a);
      this.expr(e.args[1]!);
      const b = this.declareTemp(t);
      this.setLocal(b);
      this.getLocal(a);
      this.getLocal(b);
      if (t === "Int") this.op(0x51);
      else if (t === "Float") this.op(0x61);
      else if (t === "Bool") this.op(0x46);
      else if (t === "String") this.callHelper("eq");
      else if (t === "Unit") this.i32(1);
      else this.op(0x10), this.w.uleb(this.ctx.eqIndex(t));
      const res = this.declareTemp("Bool");
      this.setLocal(res);
      if (this.isHeap(t)) {
        this.getLocal(a);
        this.dropTop(t);
        this.getLocal(b);
        this.dropTop(t);
      }
      this.getLocal(res);
      return;
    }
    if (e.name === "hash") {
      const t = e.argTypes[0]!;
      this.expr(e.args[0]!);
      const v = this.declareTemp(t);
      this.setLocal(v);
      if (t === "Int") {
        this.getLocal(v);
      } else if (t === "Float") {
        this.getLocal(v);
        this.op(0xbd);
      } else if (t === "Bool") {
        this.getLocal(v);
        this.op(0xad);
      } else if (t === "String") {
        this.getLocal(v);
        this.callHelper("str_hash");
      } else if (t === "Unit") {
        this.i64(0n);
      } else {
        this.getLocal(v);
        this.op(0x10);
        this.w.uleb(this.ctx.hashIndex(t));
      }
      const res = this.declareTemp("Int");
      this.setLocal(res);
      if (this.isHeap(t)) {
        this.getLocal(v);
        this.dropTop(t);
      }
      this.getLocal(res);
      return;
    }
    if (this.extendedBuiltin(e)) return;
    const at = e.argTypes[0];
    if (e.name === "assert") {
      this.expr(e.args[0]!);
      this.op(0x45); // eqz
      this.op(0x04, 0x40); // if (void)
      if (e.args[1]) {
        this.expr(e.args[1]);
      } else {
        this.op(0x41);
        this.w.sleb(0n, 32); // i32.const 0 (no message)
      }
      this.op(0x42);
      this.w.sleb(BigInt(e.pos.line), 64); // i64.const line
      this.op(0x10);
      this.w.uleb(this.ctx.importIndex("assert_fail"));
      this.op(0x0b); // end if
      return;
    }
    if (e.name === "len") {
      const borrow = this.isBorrowableBase(e.args[0]!);
      if (borrow) {
        this.emitBorrowedHeapPtr(e.args[0]!);
      } else {
        this.expr(e.args[0]!);
      }
      const arg = this.declareTemp(at!);
      this.setLocal(arg);
      this.getLocal(arg);
      if (at === "String") {
        this.op(0x28);
        this.w.uleb(2);
        this.w.uleb(0);
        this.op(0xad); // i64.extend_i32_u
      } else {
        this.callHelper("list_len");
      }
      const resT = this.declareTemp("Int");
      this.setLocal(resT);
      if (!borrow) {
        this.getLocal(arg);
        this.dropTop(at!);
      }
      this.getLocal(resT);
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
        const arg = this.declareTemp("String");
        this.setLocal(arg);
        this.getLocal(arg);
        this.callImport("parse_f64");
        const resT = this.declareTemp("Float");
        this.setLocal(resT);
        this.getLocal(arg);
        this.dropTop("String");
        this.getLocal(resT);
        return;
      }
      this.expr(e.args[0]!);
      this.op(0xb9);
      return;
    }
    if (e.name === "int") {
      if (at === "String") {
        this.expr(e.args[0]!);
        const arg = this.declareTemp("String");
        this.setLocal(arg);
        this.getLocal(arg);
        this.callImport("parse_i64");
        const resT = this.declareTemp("Int");
        this.setLocal(resT);
        this.getLocal(arg);
        this.dropTop("String");
        this.getLocal(resT);
        return;
      }
      const t = this.declareTemp("Float");
      this.expr(e.args[0]!);
      this.setLocal(t);
      this.getLocal(t);
      this.getLocal(t);
      this.op(0x62, 0x04, 0x40, 0x00, 0x0b);
      this.getLocal(t);
      this.op(0x44);
      this.w.f64(9223372036854775808);
      this.op(0x66, 0x04, 0x40, 0x00, 0x0b);
      this.getLocal(t);
      this.op(0x44);
      this.w.f64(-9223372036854775808);
      this.op(0x63, 0x04, 0x40, 0x00, 0x0b);
      this.getLocal(t);
      this.op(0xb0);
      return;
    }
    throw new Error(`internal error: builtin ${e.name} reached the Wasm back end`);
  }

  /** Call a closure local with arguments already in locals; leaves result on stack. */
  callClosure(fnLocal: number, fnType: IrType, args: { idx: number; type: IrType }[]): void {
    this.getLocal(fnLocal);
    for (const a of args) this.getLocal(a.idx);
    this.getLocal(fnLocal);
    this.w.load32(0);
    this.op(0x11);
    this.w.uleb(this.ctx.fnTypeIndex(fnType));
    this.w.uleb(0);
  }

  /** A capture-free named function needs no heap closure box. */
  inlineNamedClosure(e: IrExpr): Extract<IrExpr, { kind: "closure" }> | null {
    if (e.kind !== "closure" || e.captures.length > 0) return null;
    const target = this.mod.functions.find((f) => f.name === e.fnName);
    if ((target?.captures?.length ?? 0) > 0) return null;
    if (this.ctx.closureDirect(e.fnName) === null) return null;
    return e;
  }

  callNamedClosure(fnName: string, args: { idx: number; type: IrType }[]): void {
    const idx = this.ctx.closureDirect(fnName);
    if (idx === null) throw new Error(`internal error: no direct closure wrapper for ${fnName}`);
    this.op(0x41);
    this.w.sleb(0n, 32);
    for (const a of args) this.getLocal(a.idx);
    this.op(0x10);
    this.w.uleb(idx);
  }

  emitLoadListElem(list: number, index: number, elemType: IrType): number {
    this.getLocal(list);
    this.getLocal(index);
    this.callHelper("list_at");
    const addr = this.declareTemp("Int");
    this.locals[this.locals.length - 1] = I32;
    this.setLocal(addr);
    const res = this.declareTemp(elemType);
    if (this.isHeap(elemType)) {
      this.getLocal(addr);
      this.w.load32(0);
      this.cloneTop(elemType);
    } else {
      this.getLocal(addr);
      this.emitLoadAt(elemType);
    }
    this.setLocal(res);
    return res;
  }

  emitPushListElem(list: number, value: number, elemType: IrType): void {
    this.getLocal(list);
    this.getLocal(value);
    if (elemType === "Float") this.op(0xbd);
    else if (elemType === "Bool") this.op(0xad);
    else if (this.isHeap(elemType)) this.op(0xad);
    this.callHelper("list_push");
  }

  fnBuiltin(e: Extract<IrExpr, { kind: "map" | "filter" | "fold" }>): void {
    this.expr(e.list);
    const list = this.declareTemp(exprType(e.list));
    this.setLocal(list);
    let acc = -1;
    if (e.kind === "fold") {
      acc = this.declareTemp(e.accType);
      this.expr(e.init);
      this.setLocal(acc);
    }
    this.expr(e.fn);
    const fn = this.declareTemp(e.fnType);
    this.setLocal(fn);
    if (e.kind === "map" || e.kind === "filter") {
      this.op(0x41);
      this.w.sleb(BigInt(this.ctx.typeKind(e.type)), 32);
      this.callHelper("list_new");
      const out = this.declareTemp(e.type);
      this.setLocal(out);
      const i = this.declareTemp("Int");
      this.locals[this.locals.length - 1] = I64;
      this.op(0x42);
      this.w.sleb(0n, 64);
      this.setLocal(i);
      this.blockVoid();
      this.loopVoid();
      this.getLocal(i);
      this.getLocal(list);
      this.callHelper("list_len");
      this.op(0x59);
      this.op(0x0d);
      this.w.uleb(1);
      const item = this.emitLoadListElem(list, i, e.elemType);
      this.callClosure(fn, e.fnType, [{ idx: item, type: e.elemType }]);
      if (e.kind === "map") {
        const res = this.declareTemp(e.outType);
        this.setLocal(res);
        if (this.isHeap(e.elemType)) {
          this.getLocal(item);
          this.dropTop(e.elemType);
        }
        this.emitPushListElem(out, res, e.outType);
      } else {
        const keep = this.declareTemp("Bool");
        this.setLocal(keep);
        this.getLocal(keep);
        this.ifVoid();
        this.emitPushListElem(out, item, e.elemType);
        if (this.isHeap(e.elemType)) {
          this.op(0x05);
          this.getLocal(item);
          this.dropTop(e.elemType);
        }
        this.end();
      }
      this.getLocal(i);
      this.op(0x42);
      this.w.sleb(1n, 64);
      this.op(0x7c);
      this.setLocal(i);
      this.op(0x0c);
      this.w.uleb(0);
      this.end();
      this.end();
      this.getLocal(fn);
      this.dropTop(e.fnType);
      this.getLocal(list);
      this.dropTop(exprType(e.list));
      this.getLocal(out);
      return;
    }
    const i = this.declareTemp("Int");
    this.locals[this.locals.length - 1] = I64;
    this.op(0x42);
    this.w.sleb(0n, 64);
    this.setLocal(i);
    this.blockVoid();
    this.loopVoid();
    this.getLocal(i);
    this.getLocal(list);
    this.callHelper("list_len");
    this.op(0x59);
    this.op(0x0d);
    this.w.uleb(1);
    const item = this.emitLoadListElem(list, i, e.elemType);
    this.callClosure(fn, e.fnType, [
      { idx: acc, type: e.accType },
      { idx: item, type: e.elemType },
    ]);
    const next = this.declareTemp(e.accType);
    this.setLocal(next);
    if (this.isHeap(e.accType)) {
      this.getLocal(acc);
      this.dropTop(e.accType);
    }
    this.getLocal(next);
    this.setLocal(acc);
    if (this.isHeap(e.elemType)) {
      this.getLocal(item);
      this.dropTop(e.elemType);
    }
    this.getLocal(i);
    this.op(0x42);
    this.w.sleb(1n, 64);
    this.op(0x7c);
    this.setLocal(i);
    this.op(0x0c);
    this.w.uleb(0);
    this.end();
    this.end();
    this.getLocal(fn);
    this.dropTop(e.fnType);
    this.getLocal(list);
    this.dropTop(exprType(e.list));
    this.getLocal(acc);
  }

  collection(e: Extract<IrExpr, { kind: "collection" }>): void {
    const keyType = e.keyType;
    const valType = e.valueType;
    const keyHeap = this.isHeap(keyType);
    const valHeap = this.isHeap(valType);
    if (e.op === "new") {
      const kind = keyKindOf(keyType);
      this.i64(BigInt(kind));
      if (kind === 3) {
        const pos = this.ctx.keyTablePos(keyType);
        if (!pos) throw new Error(`internal error: missing key table entry for ${keyType}`);
        this.op(0x41);
        this.w.sleb(BigInt(pos.hashTablePos), 32);
        this.op(0x41);
        this.w.sleb(BigInt(pos.eqTablePos), 32);
      } else {
        this.op(0x41);
        this.w.sleb(0n, 32);
        this.op(0x41);
        this.w.sleb(0n, 32);
      }
      this.op(0x41);
      this.w.sleb(BigInt(this.ctx.typeKind(e.type)), 32);
      this.callHelper("map_new");
      return;
    }
    const mapType = exprType(e.base!);
    this.expr(e.base!);
    const m = this.declareTemp(mapType);
    this.setLocal(m);
    const evalTyped = (arg: IrExpr, t: IrType): number => {
      this.expr(arg);
      const loc = this.declareTemp(t === "Unit" ? "Int" : t);
      if (t === "Unit") this.i64(0n);
      this.setLocal(loc);
      return loc;
    };
    const pushBits = (loc: number, t: IrType): void => {
      if (t === "Unit") {
        this.i64(0n);
      } else if (t === "Int") {
        this.getLocal(loc);
      } else if (t === "Float") {
        this.getLocal(loc);
        this.op(0xbd);
      } else if (t === "Bool" || t === "String" || this.isHeap(t)) {
        if (t === "Bool" || t === "String" || this.isHeap(t)) {
          if (t === "Bool") {
            this.getLocal(loc);
            this.op(0xad);
          } else if (t === "String" || this.isHeap(t)) {
            this.getLocal(loc);
            this.op(0xad);
          }
        }
      } else {
        this.i64(0n);
      }
    };
    const bitsOf = (arg: IrExpr, t: IrType): { typed: number; bits: number } => {
      const typed = evalTyped(arg, t);
      const bits = this.declareTemp("Int");
      pushBits(typed, t);
      this.setLocal(bits);
      return { typed, bits };
    };
    const dropLocal = (loc: number, t: IrType): void => {
      if (t !== "Unit" && this.isHeap(t)) {
        this.getLocal(loc);
        this.dropTop(t);
      }
    };
    const loadScratch = (off: number, t: IrType, clone: boolean): number => {
      if (t === "Unit") {
        const loc = this.declareTemp("Int");
        this.i64(0n);
        this.setLocal(loc);
        return loc;
      }
      const loc = this.declareTemp(t);
      this.getLocal(m);
      this.w.load64(off);
      if (t === "Int") {
        // already i64
      } else if (t === "Float") {
        this.op(0xbf);
      } else if (t === "Bool" || this.isHeap(t)) {
        this.op(0xa7);
        if (clone && this.isHeap(t)) this.cloneTop(t);
      }
      this.setLocal(loc);
      return loc;
    };
    const dropOldKey = (): void => {
      if (keyHeap) {
        const loc = this.declareTemp(keyType);
        this.getLocal(m);
        this.w.load64(56);
        this.op(0xa7);
        this.setLocal(loc);
        this.getLocal(loc);
        this.dropTop(keyType);
      }
    };
    const storeOption = (found: number, val: () => number, t: IrType): number => {
      const box = this.declareTemp(e.type);
      this.i32(enumSize(this.mod, e.type));
      this.callHelper("alloc");
      this.setLocal(box);
      this.stampKind(box, this.ctx.typeKind(e.type));
      this.getLocal(found);
      this.ifVoid();
      this.getLocal(box);
      this.i32(0);
      this.w.store32(0);
      const valLoc = val();
      this.getLocal(box);
      this.i32(SLOT);
      this.op(0x6a);
      if (t === "Unit") this.i64(0n);
      else this.getLocal(valLoc);
      if (t === "Unit") this.w.store64(0);
      else this.emitStoreAt(t);
      this.elseOp();
      this.getLocal(box);
      this.i32(1);
      this.w.store32(0);
      this.getLocal(box);
      this.i32(SLOT);
      this.op(0x6a);
      this.i64(0n);
      this.w.store64(0);
      this.end();
      return box;
    };
    const finishDropMap = (): void => {
      this.getLocal(m);
      this.dropTop(mapType);
    };
    if (e.op === "insert" || e.op === "add") {
      const key = bitsOf(e.args[0]!, keyType);
      let valBits = 0;
      let valLoc = 0;
      if (e.op === "insert") {
        const val = bitsOf(e.args[1]!, valType);
        valBits = val.bits;
        valLoc = val.typed;
      } else {
        valBits = this.declareTemp("Int");
        this.i64(1n);
        this.setLocal(valBits);
      }
      this.getLocal(m);
      this.getLocal(key.bits);
      this.getLocal(valBits);
      this.callHelper("map_insert");
      const found = this.declareTemp("Bool");
      this.setLocal(found);
      // If the key already existed, the new key was not moved into the table.
      this.getLocal(found);
      this.ifVoid();
      dropLocal(key.typed, keyType);
      if (e.op === "insert" && valHeap) {
        const old = loadScratch(64, valType, false);
        dropLocal(old, valType);
      }
      this.end();
      if (e.op === "insert" && valHeap) void valLoc;
      finishDropMap();
      return;
    }
    if (e.op === "get") {
      const key = bitsOf(e.args[0]!, keyType);
      this.getLocal(m);
      this.getLocal(key.bits);
      this.callHelper("map_get");
      const found = this.declareTemp("Bool");
      this.setLocal(found);
      dropLocal(key.typed, keyType);
      const box = storeOption(
        found,
        () => loadScratch(72, valType, true),
        valType,
      );
      finishDropMap();
      this.getLocal(box);
      return;
    }
    if (e.op === "get_or") {
      const key = bitsOf(e.args[0]!, keyType);
      const def = evalTyped(e.args[1]!, valType);
      this.getLocal(m);
      this.getLocal(key.bits);
      this.callHelper("map_get");
      const found = this.declareTemp("Bool");
      this.setLocal(found);
      const res = this.declareTemp(valType === "Unit" ? "Int" : valType);
      this.getLocal(found);
      this.ifVoid();
      const foundVal = loadScratch(72, valType, true);
      this.getLocal(foundVal);
      this.setLocal(res);
      dropLocal(def, valType);
      this.elseOp();
      this.getLocal(def);
      this.setLocal(res);
      this.end();
      dropLocal(key.typed, keyType);
      finishDropMap();
      this.getLocal(res);
      return;
    }
    const valueBitsFromLocal = (loc: number, t: IrType, cloneForMap: boolean): void => {
      if (t === "Unit") {
        this.i64(0n);
      } else if (t === "Int") {
        this.getLocal(loc);
      } else if (t === "Float") {
        this.getLocal(loc);
        this.op(0xbd);
      } else if (t === "Bool") {
        this.getLocal(loc);
        this.op(0xad);
      } else if (this.isHeap(t)) {
        this.getLocal(loc);
        if (cloneForMap) this.cloneTop(t);
        this.op(0xad);
      } else {
        this.i64(0n);
      }
    };
    const loadValueAt = (addr: number, t: IrType, clone: boolean): number => {
      const loc = this.declareTemp(t === "Unit" ? "Int" : t);
      if (t === "Unit") {
        this.i64(0n);
      } else if (t === "Int") {
        this.getLocal(addr);
        this.w.load64(0);
      } else if (t === "Float") {
        this.getLocal(addr);
        this.w.load64(0);
        this.op(0xbf);
      } else if (t === "Bool") {
        this.getLocal(addr);
        this.w.load32(0);
      } else {
        this.getLocal(addr);
        this.w.load32(0);
        if (clone && this.isHeap(t)) this.cloneTop(t);
      }
      this.setLocal(loc);
      return loc;
    };
    const slotAddress = (slot: number): number => {
      const addr = this.declareTemp("Int");
      this.locals[this.locals.length - 1] = I32;
      this.getLocal(m);
      this.w.load64(24);
      this.op(0xa7);
      this.getLocal(slot);
      this.i32(1);
      this.op(0x6b);
      this.i32(3);
      this.op(0x74);
      this.op(0x6a);
      this.setLocal(addr);
      return addr;
    };
    if (e.op === "get_or_insert") {
      const key = bitsOf(e.args[0]!, keyType);
      const def = evalTyped(e.args[1]!, valType);
      this.getLocal(m);
      this.getLocal(key.bits);
      this.callHelper("map_find");
      const slot = this.declareTemp("Int");
      this.locals[this.locals.length - 1] = I32;
      this.setLocal(slot);
      const res = this.declareTemp(valType === "Unit" ? "Int" : valType);
      this.getLocal(slot);
      this.ifVoid();
      const addr = slotAddress(slot);
      const foundVal = loadValueAt(addr, valType, true);
      this.getLocal(foundVal);
      this.setLocal(res);
      dropLocal(def, valType);
      dropLocal(key.typed, keyType);
      this.elseOp();
      this.getLocal(m);
      this.getLocal(key.bits);
      valueBitsFromLocal(def, valType, valHeap);
      this.callHelper("map_insert");
      this.op(0x1a);
      this.getLocal(def);
      this.setLocal(res);
      this.end();
      finishDropMap();
      this.getLocal(res);
      return;
    }
    if (e.op === "update") {
      const key = bitsOf(e.args[0]!, keyType);
      const def = evalTyped(e.args[1]!, valType);
      const fnType = exprType(e.args[2]!);
      const inlineFn = this.inlineNamedClosure(e.args[2]!);
      const fn = inlineFn ? -1 : evalTyped(e.args[2]!, fnType);
      this.getLocal(m);
      this.getLocal(key.bits);
      this.callHelper("map_find");
      const slot = this.declareTemp("Int");
      this.locals[this.locals.length - 1] = I32;
      this.setLocal(slot);
      const res = this.declareTemp(valType === "Unit" ? "Int" : valType);
      this.getLocal(slot);
      this.ifVoid();
      const addr = slotAddress(slot);
      const oldVal = loadValueAt(addr, valType, true);
      if (inlineFn) this.callNamedClosure(inlineFn.fnName, [{ idx: oldVal, type: valType }]);
      else this.callClosure(fn, fnType, [{ idx: oldVal, type: valType }]);
      if (valType === "Unit") {
        dropLocal(oldVal, valType);
        this.i64(0n);
        this.setLocal(res);
        dropLocal(key.typed, keyType);
        dropLocal(def, valType);
      } else {
        const next = this.declareTemp(valType);
        this.setLocal(next);
        dropLocal(oldVal, valType);
        if (valHeap) {
          this.getLocal(addr);
          this.w.load32(0);
          this.dropTop(valType);
        }
        this.getLocal(addr);
        valueBitsFromLocal(next, valType, valHeap);
        this.w.store64(0);
        this.getLocal(next);
        this.setLocal(res);
        dropLocal(key.typed, keyType);
        dropLocal(def, valType);
      }
      this.elseOp();
      if (inlineFn) this.callNamedClosure(inlineFn.fnName, [{ idx: def, type: valType }]);
      else this.callClosure(fn, fnType, [{ idx: def, type: valType }]);
      if (valType === "Unit") {
        dropLocal(def, valType);
        this.getLocal(m);
        this.getLocal(key.bits);
        this.i64(0n);
        this.callHelper("map_insert");
        this.op(0x1a);
        this.i64(0n);
        this.setLocal(res);
      } else {
        const next = this.declareTemp(valType);
        this.setLocal(next);
        dropLocal(def, valType);
        this.getLocal(m);
        this.getLocal(key.bits);
        valueBitsFromLocal(next, valType, valHeap);
        this.callHelper("map_insert");
        this.op(0x1a);
        this.getLocal(next);
        this.setLocal(res);
      }
      this.end();
      if (!inlineFn) dropLocal(fn, fnType);
      finishDropMap();
      this.getLocal(res);
      return;
    }
    if (e.op === "remove") {
      const key = bitsOf(e.args[0]!, keyType);
      this.getLocal(m);
      this.getLocal(key.bits);
      this.callHelper("map_remove");
      const found = this.declareTemp("Bool");
      this.setLocal(found);
      dropLocal(key.typed, keyType);
      if (e.container === "map") {
        const box = storeOption(
          found,
          () => {
            dropOldKey();
            return loadScratch(64, valType, false);
          },
          valType,
        );
        finishDropMap();
        this.getLocal(box);
      } else {
        this.getLocal(found);
        this.ifVoid();
        dropOldKey();
        this.end();
        finishDropMap();
        this.getLocal(found);
      }
      return;
    }
    if (e.op === "contains") {
      const key = bitsOf(e.args[0]!, keyType);
      this.getLocal(m);
      this.getLocal(key.bits);
      this.callHelper("map_find");
      this.op(0x45);
      this.op(0x45);
      const res = this.declareTemp("Bool");
      this.setLocal(res);
      dropLocal(key.typed, keyType);
      finishDropMap();
      this.getLocal(res);
      return;
    }
    if (e.op === "length") {
      this.getLocal(m);
      this.callHelper("map_len");
      const res = this.declareTemp("Int");
      this.setLocal(res);
      finishDropMap();
      this.getLocal(res);
      return;
    }
    if (e.op === "is_empty") {
      this.getLocal(m);
      this.callHelper("map_len");
      this.i64(0n);
      this.op(0x51);
      const res = this.declareTemp("Bool");
      this.setLocal(res);
      finishDropMap();
      this.getLocal(res);
      return;
    }
    if (e.op === "clear") {
      const len = this.declareTemp("Int");
      const i = this.declareTemp("Int");
      this.getLocal(m);
      this.w.load64(0);
      this.setLocal(len);
      if (keyHeap) {
        this.i64(0n);
        this.setLocal(i);
        this.blockVoid();
        this.loopVoid();
        this.getLocal(i);
        this.getLocal(len);
        this.op(0x59);
        this.brIf(1);
        this.getLocal(m);
        this.w.load64(16);
        this.op(0xa7);
        this.getLocal(i);
        this.i64(8n);
        this.op(0x7e);
        this.op(0xa7);
        this.op(0x6a);
        this.w.load64(0);
        this.op(0xa7);
        this.dropTop(keyType);
        this.getLocal(i);
        this.i64(1n);
        this.op(0x7c);
        this.setLocal(i);
        this.br(0);
        this.end();
        this.end();
      }
      if (e.container === "map" && valHeap) {
        this.i64(0n);
        this.setLocal(i);
        this.blockVoid();
        this.loopVoid();
        this.getLocal(i);
        this.getLocal(len);
        this.op(0x59);
        this.brIf(1);
        this.getLocal(m);
        this.w.load64(24);
        this.op(0xa7);
        this.getLocal(i);
        this.i64(8n);
        this.op(0x7e);
        this.op(0xa7);
        this.op(0x6a);
        this.w.load64(0);
        this.op(0xa7);
        this.dropTop(valType);
        this.getLocal(i);
        this.i64(1n);
        this.op(0x7c);
        this.setLocal(i);
        this.br(0);
        this.end();
        this.end();
      }
      for (const off of [16, 24, 32]) {
        const ptr = this.declareTemp("Bool");
        this.getLocal(m);
        this.w.load64(off);
        this.op(0xa7);
        this.setLocal(ptr);
        this.getLocal(ptr);
        this.ifVoid();
        this.getLocal(ptr);
        this.callHelper("free_raw");
        this.end();
      }
      for (const off of [0, 8, 16, 24, 32, 40]) {
        this.getLocal(m);
        this.i64(0n);
        this.w.store64(off);
      }
      finishDropMap();
      return;
    }
    if (e.op === "keys" || e.op === "values" || e.op === "to_list") {
      const which = e.op === "values" ? 1 : 0;
      const t = e.op === "values" ? valType : keyType;
      this.getLocal(m);
      this.i32(which);
      this.i32(this.isHeap(t) ? 1 : 0);
      this.callHelper("map_collect");
      const res = this.declareTemp(e.type);
      this.setLocal(res);
      this.stampKind(res, this.ctx.typeKind(e.type));
      finishDropMap();
      this.getLocal(res);
      return;
    }
    throw new Error(`internal error: unknown collection op ${e.op}`);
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
      case "var": {
        const idx = this.lookup(e.name);
        this.getLocal(idx);
        if (this.isHeap(e.type)) this.cloneTop(e.type);
        return;
      }
      case "call": {
        const argTemps: { idx: number; type: IrType }[] = [];
        for (const a of e.args) {
          const at = exprType(a);
          this.expr(a);
          const t = this.declareTemp(at);
          this.setLocal(t);
          argTemps.push({ idx: t, type: at });
        }
        for (const a of argTemps) this.getLocal(a.idx);
        this.op(0x10);
        this.w.uleb(this.ctx.fnIndex(e.name));
        let resT: number | null = null;
        if (e.type !== "Unit") {
          resT = this.declareTemp(e.type);
          this.setLocal(resT);
        }
        for (let k = argTemps.length - 1; k >= 0; k--) {
          const a = argTemps[k]!;
          if (this.isHeap(a.type)) {
            this.getLocal(a.idx);
            this.dropTop(a.type);
          }
        }
        if (resT !== null) this.getLocal(resT);
        return;
      }
      case "print": {
        if (e.argType === "String") {
          this.expr(e.arg);
          const t = this.declareTemp("String");
          this.setLocal(t);
          this.getLocal(t);
          this.op(0x10);
          this.w.uleb(this.ctx.importIndex("print_str"));
          this.getLocal(t);
          this.dropTop("String");
          return;
        }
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
            this.expr(e.operand);
            const v = this.declareTemp("Int");
            this.setLocal(v);
            this.getLocal(v);
            this.i64(-9223372036854775808n);
            this.op(0x51); // i64.eq
            this.ifVoid();
            this.trapArith(3, e.pos);
            this.end();
            this.i64(0n);
            this.getLocal(v);
            this.op(0x7d); // i64.sub
          } else {
            this.expr(e.operand);
            this.op(0x9a);
          }
          return;
        }
        this.expr(e.operand);
        this.op(0x45);
        return;
      }
      case "binary":
        this.binary(e);
        return;
      case "builtin":
        this.builtin(e);
        return;
      case "collection":
        this.collection(e);
        return;
      case "struct_lit": {
        // Evaluate every field before the object exists, so a GC safe point
        // inside a field expression cannot trace a half-initialized object.
        const temps: { ft: IrType; vt: number }[] = [];
        for (const f of e.fields) {
          this.expr(f.value);
          const vt = this.declareTemp(f.type);
          this.setLocal(vt);
          temps.push({ ft: f.type, vt });
        }
        const size = structSize(this.mod, e.name);
        this.op(0x41);
        this.w.sleb(BigInt(size), 32);
        this.callHelper("alloc" as HelperName);
        // callHelper uses helperIndex("alloc"); the TypeScript HelperName includes alloc.
        const box = this.declareTemp(e.type);
        this.setLocal(box);
        this.stampKind(box, this.ctx.typeKind(e.type));
        for (let k = 0; k < e.fields.length; k++) {
          const f = e.fields[k]!;
          const ft = f.type;
          const vt = temps[k]!.vt;
          this.getLocal(box);
          const off = fieldOffset(this.mod, e.name, f.name);
          if (off !== 0) {
            this.op(0x41);
            this.w.sleb(BigInt(off), 32);
            this.op(0x6a);
          }
          this.getLocal(vt);
          this.emitStoreAt(ft);
        }
        this.getLocal(box);
        return;
      }
      case "field": {
        const baseType = exprType(e.base);
        const ft = fieldType(this.mod, baseType, e.field);
        const off = fieldOffset(this.mod, baseType, e.field);
        if (this.isBorrowableBase(e.base)) {
          // Read a field from a named variable or field chain by borrowing the
          // base instead of cloning and dropping the whole struct each time.
          if (e.base.kind === "var") this.getLocal(this.lookup(e.base.name));
          else this.emitBaseStructPtr(e.base);
          if (off !== 0) {
            this.op(0x41);
            this.w.sleb(BigInt(off), 32);
            this.op(0x6a);
          }
          if (this.isHeap(ft)) {
            this.w.load32(0);
            this.cloneTop(ft);
          } else if (ft === "Int") {
            this.w.load64(0);
          } else if (ft === "Float") {
            this.w.loadF64(0);
          } else {
            this.w.load32(0);
          }
          return;
        }
        this.expr(e.base);
        const base = this.declareTemp(baseType);
        this.setLocal(base);
        if (this.isHeap(ft)) {
          this.getLocal(base);
          this.w.load32(off);
          this.cloneTop(ft);
        } else {
          this.getLocal(base);
          if (ft === "Int") this.w.load64(off);
          else if (ft === "Float") this.w.loadF64(off);
          else this.w.load32(off);
        }
        const res = this.declareTemp(ft);
        this.setLocal(res);
        this.getLocal(base);
        this.dropTop(baseType);
        this.getLocal(res);
        return;
      }
      case "variant": {
        // Evaluate every payload value before the box exists, so a GC safe
        // point inside an argument cannot inspect an uninitialized field.
        const temps: { at: IrType; vt: number }[] = [];
        for (const a of e.args) {
          const at = exprType(a);
          this.expr(a);
          const vt = this.declareTemp(at);
          this.setLocal(vt);
          temps.push({ at, vt });
        }
        const size = enumSize(this.mod, e.enumName);
        this.op(0x41);
        this.w.sleb(BigInt(size), 32);
        this.callHelper("alloc");
        const box = this.declareTemp(e.type);
        this.setLocal(box);
        this.stampKind(box, this.ctx.typeKind(e.type));
        this.getLocal(box);
        this.op(0x41);
        this.w.sleb(BigInt(e.variantIndex), 32);
        this.w.store32(0);
        for (let k = 0; k < temps.length; k++) {
          const at = temps[k]!.at;
          const vt = temps[k]!.vt;
          this.getLocal(box);
          const off = SLOT * (1 + k);
          this.op(0x41);
          this.w.sleb(BigInt(off), 32);
          this.op(0x6a);
          this.getLocal(vt);
          this.emitStoreAt(at);
        }
        this.getLocal(box);
        return;
      }
      case "match":
        this.match(e);
        return;
      case "try": {
        this.expr(e.expr);
        const scrut = this.declareTemp(e.enumName);
        this.setLocal(scrut);
        // tag 1 is Err or None: return the operand value unchanged.
        this.getLocal(scrut);
        this.w.load32(0);
        this.i32(1);
        this.op(0x46);
        this.ifVoid();
        this.releaseAllScopes();
        this.leaveCall();
        this.getLocal(scrut);
        this.op(0x0f);
        this.end();
        if (this.isHeap(e.type)) {
          this.getLocal(scrut);
          this.w.load32(SLOT);
          this.cloneTop(e.type);
        } else if (e.type === "Int") {
          this.getLocal(scrut);
          this.w.load64(SLOT);
        } else if (e.type === "Float") {
          this.getLocal(scrut);
          this.w.loadF64(SLOT);
        } else {
          this.getLocal(scrut);
          this.w.load32(SLOT);
        }
        const res = this.declareTemp(e.type);
        this.setLocal(res);
        this.getLocal(scrut);
        this.dropTop(e.enumName);
        this.getLocal(res);
        return;
      }
      case "if_expr": {
        this.expr(e.cond);
        const bt = e.type === "Int" ? I64 : e.type === "Float" ? F64 : e.type === "Unit" ? 0x40 : I32;
        this.op(0x04, bt);
        this.expr(e.thenExpr);
        this.op(0x05);
        this.expr(e.elseExpr);
        this.op(0x0b);
        return;
      }
      case "list": {
        this.op(0x41);
        this.w.sleb(BigInt(this.ctx.typeKind(e.type)), 32);
        this.callHelper("list_new");
        const list = this.declareTemp(e.type);
        this.setLocal(list);
        for (const el of e.elems) {
          const et = e.elemType;
          this.expr(el);
          const vt = this.declareTemp(et);
          this.setLocal(vt);
          this.getLocal(list);
          this.getLocal(vt);
          if (et === "Int") {
            // already i64
          } else if (et === "Float") {
            this.op(0xbd); // i64.reinterpret_f64
          } else if (et === "Bool") {
            this.op(0xad); // i64.extend_i32_u
          } else {
            this.op(0xad); // pointer i32 -> i64
          }
          this.callHelper("list_push");
        }
        this.getLocal(list);
        return;
      }
      case "index": {
        const borrowBase = this.isBorrowableBase(e.base);
        if (borrowBase) {
          this.emitBorrowedHeapPtr(e.base);
        } else {
          this.expr(e.base);
        }
        const base = this.declareTemp("Int");
        this.locals[this.locals.length - 1] = I32;
        this.setLocal(base);
        this.expr(e.index);
        const idx = this.declareTemp("Int");
        this.locals[this.locals.length - 1] = I64;
        this.setLocal(idx);
        this.emitIndexAddress(base, idx, e.unchecked !== true);
        const addr = this.declareTemp("Int");
        this.locals[this.locals.length - 1] = I32;
        this.setLocal(addr);
        if (this.isHeap(e.elemType)) {
          this.getLocal(addr);
          this.w.load32(0);
          this.cloneTop(e.elemType);
          const res = this.declareTemp(e.elemType);
          this.setLocal(res);
          if (!borrowBase) {
            this.getLocal(base);
            this.dropTop(e.baseType);
          }
          this.getLocal(res);
        } else {
          this.getLocal(addr);
          this.emitLoadAt(e.elemType);
          const res = this.declareTemp(e.elemType);
          this.setLocal(res);
          if (!borrowBase) {
            this.getLocal(base);
            this.dropTop(e.baseType);
          }
          this.getLocal(res);
        }
        return;
      }
      case "list_set": {
        const listType = exprType(e.list);
        this.expr(e.list);
        const list = this.declareTemp(listType);
        this.locals[this.locals.length - 1] = I32;
        this.setLocal(list);
        this.expr(e.index);
        const idx = this.declareTemp("Int");
        this.locals[this.locals.length - 1] = I64;
        this.setLocal(idx);
        this.expr(e.value);
        const val = this.declareTemp(e.elemType);
        this.setLocal(val);
        if (this.isHeap(e.elemType)) {
          this.getLocal(list);
          this.getLocal(idx);
          this.callHelper("list_at");
          this.w.load32(0);
          this.op(0x10);
          this.w.uleb(this.ctx.dropIndex(e.elemType));
        }
        this.getLocal(list);
        this.getLocal(idx);
        this.callHelper("list_at");
        this.getLocal(val);
        if (e.elemType === "Float") this.op(0xbd);
        else if (e.elemType === "Bool" || this.isHeap(e.elemType)) this.op(0xad);
        this.w.store64(0);
        this.getLocal(list);
        this.dropTop(listType);
        return;
      }
      case "io":
        if (e.op === "args") {
          this.callImport("io_args");
          return;
        }
        throw new Error("internal error: io call reached the Wasm back end");
      case "web": {
        if (e.op === "fetch") {
          const argTemps: { idx: number; type: IrType }[] = [];
          for (const a of e.args) {
            const at = exprType(a);
            this.expr(a);
            const t = this.declareTemp(at);
            this.setLocal(t);
            argTemps.push({ idx: t, type: at });
          }
          this.getLocal(argTemps[0]!.idx);
          if (argTemps.length === 4) {
            this.getLocal(argTemps[3]!.idx);
          } else {
            this.op(0x42);
            this.w.sleb(10000n, 64);
          }
          this.getLocal(argTemps[1]!.idx);
          this.getLocal(argTemps[2]!.idx);
          this.op(0x10);
          this.w.uleb(this.ctx.importIndex("web_fetch"));
          // Both closures move to the loader; the URL string is only read.
          this.getLocal(argTemps[0]!.idx);
          this.dropTop("String");
          return;
        }
        if (e.op === "paste_text") {
          const argTemps: { idx: number; type: IrType }[] = [];
          for (const a of e.args) {
            const at = exprType(a);
            this.expr(a);
            const t = this.declareTemp(at);
            this.setLocal(t);
            argTemps.push({ idx: t, type: at });
          }
          this.getLocal(argTemps[0]!.idx);
          this.op(0x10);
          this.w.uleb(this.ctx.importIndex("web_paste_text"));
          // The callback closure moves to the loader and is dropped after it runs.
          return;
        }
        if (e.op === "animation_start") {
          const frameTemps: { idx: number; type: IrType }[] = [];
          for (const a of e.args) {
            const at = exprType(a);
            this.expr(a);
            const t = this.declareTemp(at);
            this.setLocal(t);
            frameTemps.push({ idx: t, type: at });
          }
          this.getLocal(frameTemps[0]!.idx);
          this.getLocal(frameTemps[1]!.idx);
          this.op(0x10);
          this.w.uleb(this.ctx.importIndex("web_animation_start"));
          // The frame closure moves to the loader and is dropped on animation_stop.
          return;
        }
        if (e.op === "set_timeout" || e.op === "set_interval") {
          const argTemps: { idx: number; type: IrType }[] = [];
          for (const a of e.args) {
            const at = exprType(a);
            this.expr(a);
            const t = this.declareTemp(at);
            this.setLocal(t);
            argTemps.push({ idx: t, type: at });
          }
          this.getLocal(argTemps[0]!.idx);
          this.getLocal(argTemps[1]!.idx);
          this.op(0x10);
          this.w.uleb(this.ctx.importIndex(webImportName(e.op)));
          const resT = this.declareTemp(e.type);
          this.setLocal(resT);
          // The callback closure moves to the loader; the delay is an Int.
          this.getLocal(resT);
          return;
        }
        if (e.op === "on_closure") {
          const argTemps: { idx: number; type: IrType }[] = [];
          for (const a of e.args) {
            const at = exprType(a);
            this.expr(a);
            const t = this.declareTemp(at);
            this.setLocal(t);
            argTemps.push({ idx: t, type: at });
          }
          this.getLocal(argTemps[0]!.idx);
          this.getLocal(argTemps[1]!.idx);
          this.getLocal(argTemps[2]!.idx);
          const arity = parseFnType(argTemps[2]!.type).params.length;
          this.op(0x41);
          this.w.sleb(BigInt(arity), 32);
          this.op(0x10);
          this.w.uleb(this.ctx.importIndex("web_on_closure"));
          // The closure reference moves to the loader; drop only the event name.
          this.getLocal(argTemps[1]!.idx);
          this.dropTop("String");
          return;
        }
        if (e.op === "ws_open") {
          const wsTemps: { idx: number; type: IrType }[] = [];
          for (const a of e.args) {
            const at = exprType(a);
            this.expr(a);
            const t = this.declareTemp(at);
            this.setLocal(t);
            wsTemps.push({ idx: t, type: at });
          }
          for (const a of wsTemps) this.getLocal(a.idx);
          this.op(0x10);
          this.w.uleb(this.ctx.importIndex("web_ws_open"));
          const wsRes = this.declareTemp(e.type);
          this.setLocal(wsRes);
          // URL and protocol strings are read; the four closures move to the loader.
          this.getLocal(wsTemps[0]!.idx);
          this.dropTop("String");
          this.getLocal(wsTemps[1]!.idx);
          this.dropTop("String");
          this.getLocal(wsRes);
          return;
        }
        if (e.op === "ws_send_binary") {
          const wbTemps: { idx: number; type: IrType }[] = [];
          for (const a of e.args) {
            const at = exprType(a);
            this.expr(a);
            const t = this.declareTemp(at);
            this.setLocal(t);
            wbTemps.push({ idx: t, type: at });
          }
          this.getLocal(wbTemps[0]!.idx);
          this.getLocal(wbTemps[1]!.idx);
          this.op(0x10);
          this.w.uleb(this.ctx.importIndex("web_ws_send_binary"));
          const wbRes = this.declareTemp(e.type);
          this.setLocal(wbRes);
          this.getLocal(wbTemps[1]!.idx);
          this.dropTop(wbTemps[1]!.type);
          this.getLocal(wbRes);
          return;
        }
        const argTemps: { idx: number; type: IrType }[] = [];
        for (const a of e.args) {
          const at = exprType(a);
          this.expr(a);
          const t = this.declareTemp(at);
          this.setLocal(t);
          argTemps.push({ idx: t, type: at });
        }
        for (const a of argTemps) this.getLocal(a.idx);
        this.op(0x10);
        this.w.uleb(this.ctx.importIndex(webImportName(e.op)));
        let resT: number | null = null;
        if (e.type !== "Unit") {
          resT = this.declareTemp(e.type);
          this.setLocal(resT);
        }
        for (let k = argTemps.length - 1; k >= 0; k--) {
          const a = argTemps[k]!;
          if (this.isHeap(a.type)) {
            this.getLocal(a.idx);
            this.dropTop(a.type);
          }
        }
        if (resT !== null) this.getLocal(resT);
        return;
      }
      case "closure": {
        const capTemps: { idx: number; type: IrType }[] = [];
        for (const cap of e.captures) {
          this.expr(cap.value);
          const t = this.declareTemp(cap.type);
          this.setLocal(t);
          capTemps.push({ idx: t, type: cap.type });
        }
        this.op(0x41);
        this.w.sleb(BigInt(SLOT * (2 + e.captures.length)), 32);
        this.callHelper("alloc");
        const box = this.declareTemp(e.type);
        this.setLocal(box);
        this.stampKind(box, this.ctx.closureKind(e.fnName));
        const info = this.ctx.closureInfo(e.fnName);
        this.getLocal(box);
        this.op(0x41);
        this.w.sleb(BigInt(info.call), 32);
        this.w.store32(0);
        this.getLocal(box);
        this.op(0x41);
        this.w.sleb(BigInt(info.drop), 32);
        this.w.store32(SLOT);
        for (let k = 0; k < capTemps.length; k++) {
          const cap = e.captures[k]!;
          this.getLocal(box);
          const off = SLOT * (2 + k);
          if (off !== 0) {
            this.op(0x41);
            this.w.sleb(BigInt(off), 32);
            this.op(0x6a);
          }
          this.getLocal(capTemps[k]!.idx);
          this.emitStoreAt(cap.type);
        }
        this.getLocal(box);
        return;
      }
      case "call_fn": {
        this.expr(e.callee);
        const callee = this.declareTemp(e.fnType);
        this.setLocal(callee);
        const argTemps: { idx: number; type: IrType }[] = [];
        for (const a of e.args) {
          const at = exprType(a);
          this.expr(a);
          const t = this.declareTemp(at);
          this.setLocal(t);
          argTemps.push({ idx: t, type: at });
        }
        this.callClosure(callee, e.fnType, argTemps);
        let res: number | null = null;
        if (e.type !== "Unit") {
          res = this.declareTemp(e.type);
          this.setLocal(res);
        }
        for (let k = argTemps.length - 1; k >= 0; k--) {
          const a = argTemps[k]!;
          if (this.isHeap(a.type)) {
            this.getLocal(a.idx);
            this.dropTop(a.type);
          }
        }
        this.getLocal(callee);
        this.dropTop(e.fnType);
        if (res !== null) this.getLocal(res);
        return;
      }
      case "map":
      case "filter":
      case "fold":
        this.fnBuiltin(e);
        return;
      case "push": {
        const listType = exprType(e.list);
        this.expr(e.list);
        const list = this.declareTemp(listType);
        this.setLocal(list);
        this.expr(e.value);
        const vt = this.declareTemp(e.elemType);
        this.setLocal(vt);
        this.getLocal(list);
        this.getLocal(vt);
        if (e.elemType === "Float") this.op(0xbd);
        else if (e.elemType === "Bool") this.op(0xad);
        else if (this.isHeap(e.elemType)) this.op(0xad);
        this.callHelper("list_push");
        // value ownership moved into the list; only release the temporary list handle
        this.getLocal(list);
        this.dropTop(listType);
        return;
      }
    }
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
    this.leaveCall();
    const body = new Writer();
    body.vec(groups);
    body.raw(this.w.bytes);
    body.byte(0x0b);
    const out = new Writer();
    out.uleb(body.bytes.length);
    out.raw(body.bytes);
    return out.bytes;
  }
}

function emitReleasePrologue(c: Code): void {
  // param 0 = ptr, local 1 = refcount
  c.lget(0);
  c.op(0x45);
  c.ifVoid();
  c.op(0x0f);
  c.end();
  c.lget(0);
  c.i32(HEADER);
  c.op(0x6b);
  c.load32(0);
  c.lset(1);
  c.lget(1);
  c.i32(0);
  c.op(0x48); // i32.lt_s
  c.ifVoid();
  c.op(0x0f);
  c.end();
  c.lget(1);
  c.i32(1);
  c.op(0x6b);
  c.lset(1);
  c.lget(0);
  c.i32(HEADER);
  c.op(0x6b);
  c.lget(1);
  c.store32(0);
  c.lget(1);
  c.ifVoid();
  c.op(0x0f);
  c.end();
}


function emitCloneField(
  c: Code,
  mod: IrModule,
  ft: IrType,
  oldLocal: number,
  newLocal: number,
  off: number,
  cloneIndex: (t: IrType) => number,
  retainIndex: number,
): void {
  if (ft === "Int" || ft === "Float") {
    c.lget(newLocal);
    c.lget(oldLocal);
    c.load64(off);
    c.store64(off);
  } else if (ft === "Bool") {
    c.lget(newLocal);
    c.lget(oldLocal);
    c.load32(off);
    c.store32(off);
  } else if (isStructName(ft, mod) || isEnumName(ft, mod)) {
    c.lget(newLocal);
    c.lget(oldLocal);
    c.load32(off);
    c.call(cloneIndex(ft));
    c.store32(off);
  } else if (ft === "String" || ft.startsWith("List<") || isFnType(ft) || isMapType(ft) || isSetType(ft)) {
    c.lget(newLocal);
    c.lget(oldLocal);
    c.load32(off);
    c.call(retainIndex);
    c.store32(off);
  }
}

export interface WasmOptions {
  /** Add runtime profiling counters and GC timing hooks (used by scripts/profile-wasm.mjs). */
  profile?: boolean;
}

export function generateWasm(mod: IrModule, options: WasmOptions = {}): Uint8Array {
  const profiling = options.profile === true;
  rejectUnsupported(mod);

  // Scan the IR: print imports used, host string imports used, string literals, heap types used.
  const usedPrint = new Set<IrType>();
  let usesStrF64 = false;
  let usesParseI64 = false;
  let usesParseF64 = false;
  let usesParseI64Ok = false;
  let usesParseF64Ok = false;
  let usesPanic = false;
  let usesAssertFail = false;
  let usesListOob = false;
  const extraImports = new Set<string>();
  const webOps = new Set<string>();
  const literalPointers = new Map<string, number>();
  const literalBytes: { ptr: number; bytes: number[] }[] = [];
  let dataOffset = BIN_BASE + BIN_COUNT * 4;
  const addLiteral = (value: string): number => {
    const existing = literalPointers.get(value);
    if (existing !== undefined) return existing;
    const enc = new TextEncoder().encode(value);
    const payloadLen = 4 + enc.length + 1;
    const headerStart = dataOffset;
    const ptr = headerStart + HEADER;
    const bytes: number[] = [];
    // header: refcount -1 (immortal), size = payloadLen, kind 0, reserved 0
    bytes.push(0xff, 0xff, 0xff, 0xff);
    bytes.push(payloadLen & 0xff, (payloadLen >>> 8) & 0xff, (payloadLen >>> 16) & 0xff, (payloadLen >>> 24) & 0xff);
    bytes.push(0, 0, 0, 0, 0, 0, 0, 0);
    const len = enc.length;
    bytes.push(len & 0xff, (len >>> 8) & 0xff, (len >>> 16) & 0xff, (len >>> 24) & 0xff);
    for (const b of enc) bytes.push(b);
    bytes.push(0);
    literalPointers.set(value, ptr);
    literalBytes.push({ ptr: headerStart, bytes });
    dataOffset = (headerStart + bytes.length + 7) & ~7;
    return ptr;
  };
  const truePtr = addLiteral("true");
  const falsePtr = addLiteral("false");

  const usedHeapTypes = new Set<IrType>();
  const seenTypes = new Set<IrType>();
  const visitType = (t: IrType): void => {
    if (seenTypes.has(t)) return;
    seenTypes.add(t);
    if (isHeapType(t, mod)) usedHeapTypes.add(t);
    const elem = listElemType(t);
    if (elem !== null) visitType(elem);
    if (isMapType(t)) {
      const parts = mapTypeParts(t);
      if (parts) {
        visitType(parts.key);
        visitType(parts.value);
      }
    }
    const setElem = setElemType(t);
    if (setElem !== null) visitType(setElem);
    if (isFnType(t)) {
      const parts = parseFnType(t);
      for (const p of parts.params) visitType(p);
      visitType(parts.ret);
    }
    const st = structInfo(mod, t);
    if (st) for (const f of st.fields) visitType(f.type);
    const en = enumInfo(mod, t);
    if (en) for (const v of en.variants) for (const ft of v.fields) visitType(ft);
  };
  const closureTargets = new Map<string, IrFunction>();
  const scanExpr = (e: IrExpr): void => {
    switch (e.kind) {
      case "closure": {
        const target = mod.functions.find((f) => f.name === e.fnName);
        if (!target) throw new Error(`internal error: closure target ${e.fnName} not found`);
        closureTargets.set(e.fnName, target);
        visitType(e.fnType);
        visitType(e.type);
        for (const c of e.captures) {
          visitType(c.type);
          scanExpr(c.value);
        }
        return;
      }
      case "call_fn":
        visitType(e.fnType);
        visitType(e.type);
        scanExpr(e.callee);
        for (const a of e.args) scanExpr(a);
        return;
      case "map":
      case "filter":
        visitType(e.type);
        visitType(e.fnType);
        visitType(e.elemType);
        if (e.kind === "map") visitType(e.outType);
        scanExpr(e.list);
        scanExpr(e.fn);
        return;
      case "fold":
        visitType(e.type);
        visitType(e.fnType);
        visitType(e.elemType);
        visitType(e.accType);
        scanExpr(e.list);
        scanExpr(e.init);
        scanExpr(e.fn);
        return;
      case "string":
        addLiteral(e.value);
        visitType("String");
        return;
      case "int":
        visitType("Int");
        return;
      case "float":
        visitType("Float");
        return;
      case "bool":
        visitType("Bool");
        return;
      case "var":
        visitType(e.type);
        return;
      case "print":
        usedPrint.add(e.argType);
        visitType(e.argType);
        scanExpr(e.arg);
        return;
      case "call":
        visitType(e.type);
        e.args.forEach(scanExpr);
        return;
      case "unary":
        visitType(e.type);
        visitType(e.operandType);
        if (e.op === "-" && e.operandType === "Int") addLiteral(e.pos.file);
        scanExpr(e.operand);
        return;
      case "binary":
        visitType(e.type);
        visitType(e.operandType);
        if (e.operandType === "Int" && (e.op === "+" || e.op === "-" || e.op === "*" || e.op === "/" || e.op === "%")) addLiteral(e.pos.file);
        scanExpr(e.left);
        scanExpr(e.right);
        return;
      case "builtin": {
        if (e.name === "str" && e.argTypes[0] === "Float") usesStrF64 = true;
        if (e.name === "int" && e.argTypes[0] === "String") usesParseI64 = true;
        if (e.name === "float" && e.argTypes[0] === "String") usesParseF64 = true;
        if (e.name === "parse_int" || e.name === "parse_int_or") {
          usesParseI64 = true;
          usesParseI64Ok = true;
          addLiteral("invalid integer");
        }
        if (e.name === "parse_float" || e.name === "parse_float_or") {
          usesParseF64 = true;
          usesParseF64Ok = true;
          addLiteral("invalid float");
        }
        if (e.name === "panic") usesPanic = true;
        if (e.name === "from_float") usesStrF64 = true;
        if (e.name === "assert") usesAssertFail = true;
        const host = HOST_BUILTIN_IMPORTS[e.name];
        if (host) extraImports.add(host);
        if (e.name === "slice" && e.argTypes[0] === "String") extraImports.add("str_slice");
        if (e.name === "contains" || e.name === "index_of") {
          if (e.argTypes[0] === "String") extraImports.add(e.name === "contains" ? "str_contains" : "str_index_of");
          else extraImports.add("list_index_of");
        }
        visitType(e.type);
        for (const t of e.argTypes) visitType(t);
        e.args.forEach(scanExpr);
        return;
      }
      case "web":
        webOps.add(e.op);
        visitType(e.type);
        for (const a of e.args) scanExpr(a);
        return;
      case "io":
        if (e.op === "args") extraImports.add("io_args");
        visitType(e.type);
        for (const a of e.args) scanExpr(a);
        return;
      case "struct_lit":
        visitType(e.type);
        for (const f of e.fields) {
          visitType(f.type);
          scanExpr(f.value);
        }
        return;
      case "field":
        visitType(e.type);
        scanExpr(e.base);
        return;
      case "variant":
        visitType(e.type);
        for (const a of e.args) scanExpr(a);
        return;
      case "try":
        visitType(e.enumName);
        visitType(e.type);
        scanExpr(e.expr);
        return;
      case "match": {
        visitType(e.scrutineeType);
        visitType(e.type);
        const scanPattern = (p: IrPattern): void => {
          visitType(p.type);
          if (p.kind === "variant") for (const f of p.fields) scanPattern(f);
        };
        usesPanic = true;
        addLiteral("no match arm matched");
        scanExpr(e.scrutinee);
        for (const arm of e.arms) {
          scanPattern(arm.pattern);
          if (arm.guard) scanExpr(arm.guard);
          scanExpr(arm.body);
        }
        return;
      }
      case "list":
        visitType(e.type);
        visitType(e.elemType);
        for (const el of e.elems) scanExpr(el);
        return;
      case "index":
        usesListOob = true;
        visitType(e.baseType);
        visitType(e.elemType);
        visitType(e.type);
        scanExpr(e.base);
        scanExpr(e.index);
        return;
      case "list_set":
        usesListOob = true;
        visitType(exprType(e.list));
        visitType(e.elemType);
        scanExpr(e.list);
        scanExpr(e.index);
        scanExpr(e.value);
        return;
      case "if_expr":
        visitType(e.type);
        scanExpr(e.cond);
        scanExpr(e.thenExpr);
        scanExpr(e.elseExpr);
        return;
      case "push":
        visitType(exprType(e.list));
        visitType(e.elemType);
        scanExpr(e.list);
        scanExpr(e.value);
        return;
      case "collection":
        visitType(e.type);
        visitType(e.keyType);
        visitType(e.valueType);
        if (e.base) scanExpr(e.base);
        for (const a of e.args) scanExpr(a);
        return;
    }
  };
  const scanBlock = (b: IrBlock): void => {
    for (const s of b.stmts) {
      switch (s.kind) {
        case "let":
          visitType(s.type);
          scanExpr(s.init);
          break;
        case "assign":
          visitType(s.type);
          scanExpr(s.value);
          break;
        case "field_assign":
          visitType(s.fieldType);
          scanExpr(s.target);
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
        case "for":
          visitType(exprType(s.iterable));
          visitType(s.varType);
          scanExpr(s.iterable);
          scanBlock(s.body);
          break;
        case "return":
          visitType(s.valueType);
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
  for (const st of mod.structs) for (const f of st.fields) visitType(f.type);
  for (const en of mod.enums) for (const v of en.variants) for (const t of v.fields) visitType(t);
  for (const fn of mod.functions) {
    addLiteral(fn.pos.file);
    visitType(fn.returnType);
    for (const p of fn.params) visitType(p.type);
    if (fn.captures) for (const c of fn.captures) visitType(c.type);
    scanBlock(fn.body);
  }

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
  if (usesParseI64Ok) addImport("parse_i64_ok", [I32], [I32]);
  if (usesParseF64Ok) addImport("parse_f64_ok", [I32], [I32]);
  if (usesPanic) addImport("panic", [I32], []);
  if (usesAssertFail) addImport("assert_fail", [I32, I64], []);
  if (usesListOob) addImport("list_oob", [I64, I64], []);
  addImport("arith_fail", [I32, I64, I32], []);
  addImport("recursion_fail", [I64, I32], []);
  for (const name of extraImports) {
    const sig = EXTRA_IMPORT_SIGS[name]!;
    addImport(name, sig.params, sig.results);
  }
  const webSpecial = new Set<string>(WEB_CALLBACK_OPS);
  for (const op of WEB_FUNCTION_ORDER) {
    if (!webOps.has(op) || webSpecial.has(op)) continue;
    const spec = WEB_FUNCTIONS[op]!;
    const val = (t: string): number => (t === "String" || t === "Bool" || t === "List<Int>" || t === "List<Float>" || t === "Result<Int, String>" ? I32 : t === "Node" || t === "Int" ? I64 : t === "Float" ? F64 : 0);
    const params = spec.params.map(val);
    const results = spec.ret === "Unit" ? [] : [val(spec.ret)];
    addImport(webImportName(op), params, results);
  }
  if (webOps.has("on_closure")) {
    const sig = EXTRA_IMPORT_SIGS.web_on_closure!;
    addImport("web_on_closure", sig.params, sig.results);
  }
  for (const op of WEB_CALLBACK_OPS) {
    if (!webOps.has(op)) continue;
    const sig = EXTRA_IMPORT_SIGS[webImportName(op)]!;
    addImport(webImportName(op), sig.params, sig.results);
  }

  if (profiling) {
    addImport("profile_gc_start", [], []);
    addImport("profile_gc_end", [], []);
  }
  const profileGcStartIdx = profiling ? importIdxByName.get("profile_gc_start")! : -1;
  const profileGcEndIdx = profiling ? importIdxByName.get("profile_gc_end")! : -1;

  // Runtime helper types.
  const helperBase = importDefs.length;
  const helperTypeIdx: Record<HelperName, number> = {
    alloc: internType([I32], [I32]),
    free_raw: internType([I32], []),
    retain: internType([I32], [I32]),
    drop_string: internType([I32], []),
    str_hash: internType([I32], [I64]),
    memcpy: internType([I32, I32, I32], []),
    concat: internType([I32, I32], [I32]),
    eq: internType([I32, I32], [I32]),
    from_i64: internType([I64], [I32]),
    from_bool: internType([I32], [I32]),
    list_new: internType([I32], [I32]),
    list_push: internType([I32, I64], []),
    list_len: internType([I32], [I64]),
    list_at: internType([I32, I64], [I32]),
    list_pop: internType([I32], [I64]),
    list_insert: internType([I32, I64, I64], []),
    list_remove: internType([I32, I64], [I64]),
    drop_closure: internType([I32], []),
    map_new: internType([I64, I32, I32, I32], [I32]),
    map_hash: internType([I32, I64], [I64]),
    map_find: internType([I32, I64], [I32]),
    map_grow: internType([I32], []),
    map_insert: internType([I32, I64, I64], [I32]),
    map_get: internType([I32, I64], [I32]),
    map_remove: internType([I32, I64], [I32]),
    map_len: internType([I32], [I64]),
    map_collect: internType([I32, I32, I32], [I32]),
  };
  const helperIndices = {} as HelperIndices;
  RUNTIME_ORDER.forEach((name, k) => {
    helperIndices[name] = helperBase + k;
  });

  // Generated drop and clone functions for each concrete heap type.
  const dropTypes = [...usedHeapTypes].filter((t) => t !== "String" && !isFnType(t)).sort();
  const dropBase = helperBase + RUNTIME_ORDER.length;
  const dropMap = new Map<IrType, number>();
  dropMap.set("String", helperIndices.drop_string);
  dropTypes.forEach((t, k) => dropMap.set(t, dropBase + k));
  const dropIndex = (t: IrType): number => {
    if (isFnType(t)) return helperIndices.drop_closure;
    const idx = dropMap.get(t);
    if (idx === undefined) throw new Error(`internal error: no drop function for ${t}`);
    return idx;
  };

  const cloneTypes = [...mod.structs.map((s) => s.name), ...mod.enums.map((e) => e.name)];
  const cloneBase = dropBase + dropTypes.length;
  const cloneMap = new Map<IrType, number>();
  cloneTypes.forEach((t, k) => cloneMap.set(t, cloneBase + k));
  const cloneIndex = (t: IrType): number => {
    const idx = cloneMap.get(t);
    if (idx === undefined) throw new Error(`internal error: no clone function for ${t}`);
    return idx;
  };

  const eqHashTypes = [...usedHeapTypes].filter((t) => t !== "String").sort();
  const eqBase = cloneBase + cloneTypes.length;
  const hashBase = eqBase + eqHashTypes.length;
  const eqIndexMap = new Map<IrType, number>();
  const hashIndexMap = new Map<IrType, number>();
  eqHashTypes.forEach((t, k) => {
    eqIndexMap.set(t, eqBase + k);
    hashIndexMap.set(t, hashBase + k);
  });
  const eqFnType = internType([I32, I32], [I32]);
  const hashFnType = internType([I32], [I64]);
  const gcVisitIdx = hashBase + eqHashTypes.length;
  const gcTraceIdx = gcVisitIdx + 1;
  const gcFreeIdx = gcTraceIdx + 1;
  const gcCollectIdx = gcFreeIdx + 1;
  const gcMaybeIdx = gcCollectIdx + 1;
  const gcVisitType = internType([I32, I32], []);
  const gcFreeType = internType([I32], []);
  const gcVoidType = internType([], []);
  const generatedCount = dropTypes.length + cloneTypes.length + eqHashTypes.length * 2 + 5;
  const fnBase = gcMaybeIdx + 1;

  // Defined user functions.
  const fnTypeIdx = new Map<string, number>();
  const fnIndices = new Map<string, number>();
  for (let k = 0; k < mod.functions.length; k++) {
    const fn: IrFunction = mod.functions[k]!;
    const params: number[] = [];
    if ((fn.captures?.length ?? 0) > 0) params.push(I32);
    for (const p of fn.params) {
      const vt = valtypeOf(p.type, mod);
      if (vt === null) throw new Error(`internal error: bad parameter type in ${fn.name}`);
      params.push(vt);
    }
    const ret = valtypeOf(fn.returnType, mod);
    fnTypeIdx.set(fn.name, internType(params, ret === null ? [] : [ret]));
    fnIndices.set(fn.name, fnBase + k);
  }

  // Closures: wrapper functions for non-capturing targets, environment-drop
  // functions for every target, a function table and call_indirect type map.
  interface ClosurePlan {
    target: IrFunction;
    wrapperIdx: number | null;
    dropIdx: number;
    wrapperTypeIdx: number | null;
    fnType: IrType;
  }
  const closurePlans: ClosurePlan[] = [];
  const closureInfoMap = new Map<string, { call: number; drop: number }>();
  const closureDirectMap = new Map<string, number>();
  const closureTypeByFnType = new Map<IrType, number>();
  const tableEntries: number[] = [];
  let nextFnIndex = fnBase + mod.functions.length;
  const emptyDropType = internType([I32], []);
  void emptyDropType;
  for (const target of closureTargets.values()) {
    const fnType = `fn(${target.params.map((p) => p.type).join(",")})->${target.returnType}`;
    const cparams: number[] = [I32];
    for (const p of target.params) {
      const vt = valtypeOf(p.type, mod);
      if (vt === null) throw new Error(`internal error: bad closure parameter type in ${target.name}`);
      cparams.push(vt);
    }
    const ret = valtypeOf(target.returnType, mod);
    closureTypeByFnType.set(fnType, internType(cparams, ret === null ? [] : [ret]));
    let wrapperIdx: number | null = null;
    let wrapperTypeIdx: number | null = null;
    if ((target.captures?.length ?? 0) === 0) {
      wrapperIdx = nextFnIndex++;
      wrapperTypeIdx = internType(cparams, ret === null ? [] : [ret]);
    }
    const dropIdx = nextFnIndex++;
    const callFnIdx = (target.captures?.length ?? 0) > 0 ? fnIndices.get(target.name)! : wrapperIdx!;
    if (wrapperIdx !== null) closureDirectMap.set(target.name, wrapperIdx);
    const callPos = tableEntries.length;
    tableEntries.push(callFnIdx);
    const dropPos = tableEntries.length;
    tableEntries.push(dropIdx);
    closureInfoMap.set(target.name, { call: callPos, drop: dropPos });
    closurePlans.push({ target, wrapperIdx, dropIdx, wrapperTypeIdx, fnType });
  }
  const usesOnClosure = webOps.has("on_closure");
  const usesFetch = webOps.has("fetch");
  const usesPaste = webOps.has("paste_text");
  const usesStringCallback = usesFetch || usesPaste || webOps.has("ws_open");
  const usesClosureGlue = usesOnClosure || usesFetch || usesPaste || webOps.has("set_timeout") || webOps.has("set_interval") || webOps.has("ws_open") || webOps.has("animation_start");
  let callClosure0Type = -1;
  let callClosure1Type = -1;
  let callClosure0Idx: number | null = null;
  let callClosure1Idx: number | null = null;
  if (usesClosureGlue) {
    callClosure0Type = internType([I32], []);
    callClosure1Type = internType([I32, I64], []);
    callClosure0Idx = nextFnIndex++;
    callClosure1Idx = nextFnIndex++;
  }
  let callFetchDoneType = -1;
  let callFetchErrorType = -1;
  let callFetchDoneIdx: number | null = null;
  let callFetchErrorIdx: number | null = null;
  if (usesFetch) {
    callFetchDoneType = internType([I32, I64, I32], []);
    callFetchDoneIdx = nextFnIndex++;
  }
  if (usesStringCallback) {
    callFetchErrorType = internType([I32, I32], []);
    callFetchErrorIdx = nextFnIndex++;
  }

  const keyHashType = internType([I32], [I64]);
  const keyEqType = internType([I32, I32], [I32]);
  const structKeyTypes: string[] = [];
  for (const t of usedHeapTypes) {
    const parts = mapTypeParts(t);
    const kt = parts ? parts.key : setElemType(t);
    if (kt !== null && kt !== undefined && isStructName(kt, mod) && !structKeyTypes.includes(kt)) structKeyTypes.push(kt);
  }
  structKeyTypes.sort();
  const keyInfoMap = new Map<string, { hashTablePos: number; eqTablePos: number; hashIdx: number; eqIdx: number }>();
  for (const kt of structKeyTypes) {
    const hashIdx = nextFnIndex++;
    const eqIdx = nextFnIndex++;
    const hashTablePos = tableEntries.length;
    tableEntries.push(hashIdx);
    const eqTablePos = tableEntries.length;
    tableEntries.push(eqIdx);
    keyInfoMap.set(kt, { hashTablePos, eqTablePos, hashIdx, eqIdx });
  }

  const typeKindMap = new Map<IrType, number>();
  typeKindMap.set("String", 1);
  dropTypes.forEach((t, k) => typeKindMap.set(t, 2 + k));
  const closureKindMap = new Map<string, number>();
  closurePlans.forEach((p, k) => closureKindMap.set(p.target.name, 2 + dropTypes.length + k));
  const kindOfType = (t: IrType): number => typeKindMap.get(t) ?? 0;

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
      w.byte(0x00);
      w.uleb(imp.typeIdx);
    }
    sections.push({ id: 2, data: w.bytes });
  }

  // Function section: runtime helpers, generated drop/clone functions, user functions.
  {
    const w = new Writer();
    const closureFnCount = closurePlans.reduce((n, p) => n + (p.wrapperIdx !== null ? 1 : 0) + 1, 0);
    w.uleb(RUNTIME_ORDER.length + generatedCount + mod.functions.length + closureFnCount + (usesClosureGlue ? 2 : 0) + (usesFetch ? 1 : 0) + (usesStringCallback ? 1 : 0) + structKeyTypes.length * 2);
    for (const name of RUNTIME_ORDER) w.uleb(helperTypeIdx[name]);
    const dropType = internType([I32], []);
    for (let k = 0; k < dropTypes.length; k++) w.uleb(dropType);
    const cloneType = internType([I32], [I32]);
    for (let k = 0; k < cloneTypes.length; k++) w.uleb(cloneType);
    for (let k = 0; k < eqHashTypes.length; k++) w.uleb(eqFnType);
    for (let k = 0; k < eqHashTypes.length; k++) w.uleb(hashFnType);
    w.uleb(gcVisitType);
    w.uleb(gcVisitType);
    w.uleb(gcFreeType);
    w.uleb(gcVoidType);
    w.uleb(gcVoidType);
    for (const fn of mod.functions) w.uleb(fnTypeIdx.get(fn.name)!);
    for (const plan of closurePlans) {
      if (plan.wrapperIdx !== null) w.uleb(plan.wrapperTypeIdx!);
      w.uleb(dropType);
    }
    if (usesClosureGlue) {
      w.uleb(callClosure0Type);
      w.uleb(callClosure1Type);
    }
    if (usesFetch) w.uleb(callFetchDoneType);
    if (usesStringCallback) w.uleb(callFetchErrorType);
    for (let k = 0; k < structKeyTypes.length; k++) {
      w.uleb(keyHashType);
      w.uleb(keyEqType);
    }
    sections.push({ id: 3, data: w.bytes });
  }

  // Table section: closure call wrappers and environment-drop functions.
  {
    const w = new Writer();
    w.uleb(1);
    w.byte(0x70);
    w.byte(0x00);
    w.uleb(tableEntries.length);
    sections.push({ id: 4, data: w.bytes });
  }

  // Memory section: one memory, no maximum.
  {
    const w = new Writer();
    w.uleb(1);
    w.byte(0x00);
    w.uleb(minPages);
    sections.push({ id: 5, data: w.bytes });
  }

  // Global section: g0 heap top, g1 free list head, g2/g3 GC budget,
  // and (with profiling) g4 alloc count, g5 alloc bytes, g6 GC runs, g7 string copy bytes.
  {
    const w = new Writer();
    w.uleb(profiling ? 13 : 5);
    w.byte(I32);
    w.byte(0x01);
    w.byte(0x41);
    w.sleb(BigInt(heapStart), 32);
    w.byte(0x0b);
    for (let g = 1; g <= 2; g++) {
      w.byte(I32);
      w.byte(0x01);
      w.byte(0x41);
      w.sleb(0n, 32);
      w.byte(0x0b);
    }
    w.byte(I32);
    w.byte(0x01);
    w.byte(0x41);
    w.sleb(65536n, 32);
    w.byte(0x0b);
    if (profiling) {
      for (let g = 4; g <= 11; g++) {
        w.byte(I64);
        w.byte(0x01);
        w.byte(0x42);
        w.sleb(0n, 64);
        w.byte(0x0b);
      }
    }
    // Call depth global: index 4 normally, index 12 when profiling uses 4..11.
    w.byte(I32);
    w.byte(0x01);
    w.byte(0x41);
    w.sleb(0n, 32);
    w.byte(0x0b);
    sections.push({ id: 6, data: w.bytes });
  }

  // Export section: user functions, memory, __vel_alloc.
  {
    const exported = mod.functions.filter((f) => !f.name.includes("$") && !f.name.startsWith("__mod"));
    const w = new Writer();
    w.uleb(exported.length + 2 + (usesClosureGlue ? 3 : 0) + (usesFetch ? 1 : 0) + (usesStringCallback ? 1 : 0) + (profiling ? 8 : 0));
    for (const fn of exported) {
      w.str(fn.name);
      w.byte(0x00);
      w.uleb(fnIndices.get(fn.name)!);
    }
    w.str("memory");
    w.byte(0x02);
    w.uleb(0);
    w.str("__vel_alloc");
    w.byte(0x00);
    w.uleb(helperIndices.alloc);
    if (profiling) {
      const profileGlobals = [
        "__vel_profile_alloc_count",
        "__vel_profile_alloc_bytes",
        "__vel_profile_gc_runs",
        "__vel_profile_str_copy_bytes",
        "__vel_profile_map_probes",
        "__vel_profile_map_hash_bytes",
        "__vel_profile_map_finds",
        "__vel_profile_max_bucket_cap",
      ];
      profileGlobals.forEach((name, k) => {
        w.str(name);
        w.byte(0x03);
        w.uleb(4 + k);
      });
    }
    if (usesClosureGlue) {
      w.str("__vel_drop_closure");
      w.byte(0x00);
      w.uleb(helperIndices.drop_closure);
      w.str("__vel_call_closure0");
      w.byte(0x00);
      w.uleb(callClosure0Idx!);
      w.str("__vel_call_closure1");
      w.byte(0x00);
      w.uleb(callClosure1Idx!);
    }
    if (usesFetch) {
      w.str("__vel_call_closure2is");
      w.byte(0x00);
      w.uleb(callFetchDoneIdx!);
    }
    if (usesStringCallback) {
      w.str("__vel_call_closure1s");
      w.byte(0x00);
      w.uleb(callFetchErrorIdx!);
    }
    sections.push({ id: 7, data: w.bytes });
  }

  // Element section: fill the closure table.
  if (tableEntries.length > 0) {
    const w = new Writer();
    w.uleb(1);
    w.uleb(0);
    w.byte(0x41);
    w.sleb(0n, 32);
    w.byte(0x0b);
    w.uleb(tableEntries.length);
    for (const idx of tableEntries) w.uleb(idx);
    sections.push({ id: 9, data: w.bytes });
  }

  // Generated drop and clone bodies.
  const generatedBodies: number[][] = [];
  for (const t of dropTypes) {
    const c = new Code();
    emitReleasePrologue(c);
    if (isStructName(t, mod)) {
      const st = structInfo(mod, t)!;
      st.fields.forEach((f, k) => {
        if (isHeapType(f.type, mod)) {
          c.lget(0);
          c.load32(k * SLOT);
          c.call(dropIndex(f.type));
        }
      });
      c.lget(0);
      c.call(helperIndices.free_raw);
    } else if (isEnumName(t, mod)) {
      const en = enumInfo(mod, t)!;
      // locals: 2 tag i32
      c.lget(0);
      c.load32(0);
      c.lset(2);
      en.variants.forEach((v, vi) => {
        if (v.fields.length === 0) return;
        c.lget(2);
        c.i32(vi);
        c.op(0x46);
        c.ifVoid();
        v.fields.forEach((ft, k) => {
          if (isHeapType(ft, mod)) {
            c.lget(0);
            c.load32(SLOT * (1 + k));
            c.call(dropIndex(ft));
          }
        });
        c.end();
      });
      c.lget(0);
      c.call(helperIndices.free_raw);
    } else if (isMapType(t) || isSetType(t)) {
      // Map/Set payload layout matches the runtime helpers above.
      const mapParts = mapTypeParts(t);
      const keyType = mapParts ? mapParts.key : setElemType(t)!;
      const valType = mapParts ? mapParts.value : null;
      const emitDropSlots = (fieldOff: number, elemType: IrType): void => {
        if (!isHeapType(elemType, mod)) return;
        c.i64(0n);
        c.lset(2);
        c.blockVoid();
        c.loopVoid();
        c.lget(2);
        c.lget(0);
        c.load64(0);
        c.op(0x59);
        c.brIf(1);
        c.lget(0);
        c.load64(fieldOff);
        c.op(0xa7);
        c.lget(2);
        c.i64(8n);
        c.op(0x7e);
        c.op(0xa7);
        c.op(0x6a);
        c.load64(0);
        c.op(0xa7);
        c.call(dropIndex(elemType));
        c.lget(2);
        c.i64(1n);
        c.op(0x7c);
        c.lset(2);
        c.br(0);
        c.end();
        c.end();
      };
      emitDropSlots(16, keyType);
      if (valType !== null) emitDropSlots(24, valType);
      for (const off of [16, 24, 32]) {
        const ptr = 3;
        c.lget(0);
        c.load64(off);
        c.op(0xa7);
        c.lset(ptr);
        c.lget(ptr);
        c.ifVoid();
        c.lget(ptr);
        c.call(helperIndices.free_raw);
        c.end();
      }
      c.lget(0);
      c.call(helperIndices.free_raw);
    } else {
      // List<T>: locals 2 len i64, 3 data i32, 4 i i64
      const elem = listElemType(t)!;
      c.lget(0);
      c.load64(0);
      c.lset(2);
      c.lget(0);
      c.load32(16);
      c.lset(3);
      if (isHeapType(elem, mod)) {
        c.i64(0n);
        c.lset(4);
        c.blockVoid();
        c.loopVoid();
        c.lget(4);
        c.lget(2);
        c.op(0x59); // i64.ge_s
        c.brIf(1);
        c.lget(3);
        c.lget(4);
        c.i64(8n);
        c.op(0x7e);
        c.op(0xa7);
        c.op(0x6a);
        c.load32(0);
        c.call(dropIndex(elem));
        c.lget(4);
        c.i64(1n);
        c.op(0x7c);
        c.lset(4);
        c.br(0);
        c.end();
        c.end();
      }
      c.lget(3);
      c.ifVoid();
      c.lget(3);
      c.call(helperIndices.free_raw);
      c.end();
      c.lget(0);
      c.call(helperIndices.free_raw);
    }
    const needTag = isEnumName(t, mod);
    const needMap = isMapType(t) || isSetType(t);
    const needList = !isStructName(t, mod) && !isEnumName(t, mod) && !needMap;
    const locals: number[] = [I32];
    if (needTag) locals.push(I32);
    if (needMap) locals.push(I64, I32);
    if (needList) locals.push(I64, I32, I64);
    generatedBodies.push(bodyBytes(locals, c));
  }
  for (const t of cloneTypes) {
    const c = new Code();
    if (isStructName(t, mod)) {
      const st = structInfo(mod, t)!;
      c.i32(structSize(mod, t));
      c.call(helperIndices.alloc);
      c.lset(1);
      c.lget(1);
      c.i32(-8);
      c.op(0x6a);
      c.i32(typeKindMap.get(t)!);
      c.store32(0);
      st.fields.forEach((f, k) => {
        emitCloneField(c, mod, f.type, 0, 1, k * SLOT, cloneIndex, helperIndices.retain);
      });
      c.lget(1);
      generatedBodies.push(bodyBytes([I32], c));
    } else {
      const en = enumInfo(mod, t)!;
      c.i32(enumSize(mod, t));
      c.call(helperIndices.alloc);
      c.lset(1);
      c.lget(1);
      c.i32(-8);
      c.op(0x6a);
      c.i32(typeKindMap.get(t)!);
      c.store32(0);
      c.lget(1);
      c.lget(0);
      c.load32(0);
      c.store32(0);
      c.lget(0);
      c.load32(0);
      c.lset(2);
      en.variants.forEach((v, vi) => {
        if (v.fields.length === 0) return;
        c.lget(2);
        c.i32(vi);
        c.op(0x46);
        c.ifVoid();
        v.fields.forEach((ft, k) => {
          emitCloneField(c, mod, ft, 0, 1, SLOT * (1 + k), cloneIndex, helperIndices.retain);
        });
        c.end();
      });
      c.lget(1);
      generatedBodies.push(bodyBytes([I32, I32], c));
    }
  }

  // Generated equality and hash helpers for concrete heap types.
  const emitEqPush = (c: Code, t: IrType, baseLocal: number, off: number): void => {
    c.lget(baseLocal);
    if (t === "Int") c.load64(off);
    else if (t === "Float") c.loadF64(off);
    else c.load32(off);
  };
  const emitEqCompare = (c: Code, t: IrType, pa: () => void, pb: () => void): void => {
    pa();
    pb();
    if (t === "Int") c.op(0x51);
    else if (t === "Float") c.op(0x61);
    else if (t === "Bool") c.op(0x46);
    else if (t === "String") c.call(helperIndices.eq);
    else c.call(eqIndexMap.get(t)!);
  };
  const emitEqEarlyReturn = (c: Code, t: IrType, pa: () => void, pb: () => void): void => {
    emitEqCompare(c, t, pa, pb);
    c.op(0x45);
    c.ifVoid();
    c.i32(0);
    c.op(0x0f);
    c.end();
  };
  const emitHashPush = (c: Code, t: IrType, baseLocal: number, off: number): void => {
    c.lget(baseLocal);
    if (t === "Int") c.load64(off);
    else if (t === "Float") {
      c.loadF64(off);
      c.op(0xbd);
    } else if (t === "Bool") {
      c.load32(off);
      c.op(0xad);
    } else if (t === "String") {
      c.load32(off);
      c.call(helperIndices.str_hash);
    } else if (t === "Unit") {
      c.op(0x1a);
      c.i64(0n);
    } else {
      c.load32(off);
      c.call(hashIndexMap.get(t)!);
    }
  };
  const emitHashCombine = (c: Code, pushVal: () => void): void => {
    c.lget(1);
    pushVal();
    c.op(0x85);
    c.i64(0x100000001b3n);
    c.op(0x7e);
    c.lset(1);
  };
  for (const t of eqHashTypes) {
    const c = new Code();
    if (isStructName(t, mod)) {
      const st = structInfo(mod, t)!;
      const eqMethod = fnIndices.get(`${t}$eq`);
      if (eqMethod !== undefined) {
        c.lget(0);
        c.lget(1);
        c.call(eqMethod);
      } else {
        st.fields.forEach((f, k) => {
          const off = k * SLOT;
          emitEqEarlyReturn(
            c,
            f.type,
            () => emitEqPush(c, f.type, 0, off),
            () => emitEqPush(c, f.type, 1, off),
          );
        });
        c.i32(1);
      }
      generatedBodies.push(bodyBytes([], c));
    } else if (isEnumName(t, mod)) {
      const en = enumInfo(mod, t)!;
      c.lget(0);
      c.load32(0);
      c.lget(1);
      c.load32(0);
      c.op(0x46);
      c.op(0x45);
      c.ifVoid();
      c.i32(0);
      c.op(0x0f);
      c.end();
      en.variants.forEach((v, vi) => {
        if (v.fields.length === 0) return;
        c.lget(0);
        c.load32(0);
        c.i32(vi);
        c.op(0x46);
        c.ifVoid();
        v.fields.forEach((ft, k) => {
          const off = SLOT * (1 + k);
          emitEqEarlyReturn(
            c,
            ft,
            () => emitEqPush(c, ft, 0, off),
            () => emitEqPush(c, ft, 1, off),
          );
        });
        c.end();
      });
      c.i32(1);
      generatedBodies.push(bodyBytes([], c));
    } else if (isMapType(t) || isSetType(t)) {
      const parts = mapTypeParts(t);
      const valType = parts ? parts.value : "Bool";
      // locals: 2 i i64, 3 len i64, 4 keyBits i64, 5 found i32, 6 ptrA i32, 7 ptrB i32
      c.lget(0);
      c.load64(0);
      c.lget(1);
      c.load64(0);
      c.op(0x51);
      c.op(0x45);
      c.ifVoid();
      c.i32(0);
      c.op(0x0f);
      c.end();
      c.i64(0n);
      c.lset(2);
      c.lget(0);
      c.load64(0);
      c.lset(3);
      c.blockVoid();
      c.loopVoid();
      c.lget(2);
      c.lget(3);
      c.op(0x59);
      c.brIf(1);
      c.lget(0);
      c.load64(16);
      c.op(0xa7);
      c.lget(2);
      c.i64(8n);
      c.op(0x7e);
      c.op(0xa7);
      c.op(0x6a);
      c.load64(0);
      c.lset(4);
      c.lget(1);
      c.lget(4);
      c.call(helperIndices.map_find);
      c.lset(5);
      c.lget(5);
      c.op(0x45);
      c.ifVoid();
      c.i32(0);
      c.op(0x0f);
      c.end();
      c.lget(0);
      c.load64(24);
      c.op(0xa7);
      c.lget(2);
      c.i64(8n);
      c.op(0x7e);
      c.op(0xa7);
      c.op(0x6a);
      c.lset(6);
      c.lget(1);
      c.load64(24);
      c.op(0xa7);
      c.lget(5);
      c.i32(1);
      c.op(0x6b);
      c.op(0xad);
      c.i64(8n);
      c.op(0x7e);
      c.op(0xa7);
      c.op(0x6a);
      c.lset(7);
      if (valType === "Int") {
        emitEqEarlyReturn(c, "Int", () => { c.lget(6); c.load64(0); }, () => { c.lget(7); c.load64(0); });
      } else if (valType === "Float") {
        emitEqEarlyReturn(c, "Float", () => { c.lget(6); c.loadF64(0); }, () => { c.lget(7); c.loadF64(0); });
      } else if (valType === "Bool") {
        emitEqEarlyReturn(c, "Bool", () => { c.lget(6); c.load32(0); }, () => { c.lget(7); c.load32(0); });
      } else if (valType === "String") {
        emitEqEarlyReturn(c, "String", () => { c.lget(6); c.load32(0); }, () => { c.lget(7); c.load32(0); });
      } else {
        emitEqEarlyReturn(c, valType, () => { c.lget(6); c.load32(0); }, () => { c.lget(7); c.load32(0); });
      }
      c.lget(2);
      c.i64(1n);
      c.op(0x7c);
      c.lset(2);
      c.br(0);
      c.end();
      c.end();
      c.i32(1);
      generatedBodies.push(bodyBytes([I64, I64, I64, I32, I32, I32], c));
    } else if (isFnType(t)) {
      c.lget(0);
      c.lget(1);
      c.op(0x46);
      generatedBodies.push(bodyBytes([], c));
    } else {
      // List<T>
      const elem = listElemType(t)!;
      c.lget(0);
      c.load64(0);
      c.lget(1);
      c.load64(0);
      c.op(0x51);
      c.op(0x45);
      c.ifVoid();
      c.i32(0);
      c.op(0x0f);
      c.end();
      c.i64(0n);
      c.lset(2);
      c.lget(0);
      c.load64(0);
      c.lset(3);
      c.lget(0);
      c.load32(16);
      c.lset(4);
      c.lget(1);
      c.load32(16);
      c.lset(5);
      c.blockVoid();
      c.loopVoid();
      c.lget(2);
      c.lget(3);
      c.op(0x59);
      c.brIf(1);
      emitEqEarlyReturn(
        c,
        elem,
        () => emitEqPush(c, elem, 4, 0),
        () => emitEqPush(c, elem, 5, 0),
      );
      c.lget(4);
      c.i32(8);
      c.op(0x6a);
      c.lset(4);
      c.lget(5);
      c.i32(8);
      c.op(0x6a);
      c.lset(5);
      c.lget(2);
      c.i64(1n);
      c.op(0x7c);
      c.lset(2);
      c.br(0);
      c.end();
      c.end();
      c.i32(1);
      generatedBodies.push(bodyBytes([I64, I64, I32, I32], c));
    }
  }
  for (const t of eqHashTypes) {
    const c = new Code();
    if (isStructName(t, mod)) {
      const st = structInfo(mod, t)!;
      const hashMethod = fnIndices.get(`${t}$hash`);
      if (hashMethod !== undefined) {
        c.lget(0);
        c.call(hashMethod);
      } else {
        c.i64(0x14650fb0739d0383n);
        c.lset(1);
        st.fields.forEach((f, k) => {
          emitHashCombine(c, () => emitHashPush(c, f.type, 0, k * SLOT));
        });
        c.lget(1);
      }
      generatedBodies.push(bodyBytes([I64], c));
    } else if (isEnumName(t, mod)) {
      const en = enumInfo(mod, t)!;
      c.i64(0x14650fb0739d0383n);
      c.lset(1);
      emitHashCombine(c, () => { c.lget(0); c.load32(0); c.op(0xad); });
      en.variants.forEach((v, vi) => {
        if (v.fields.length === 0) return;
        c.lget(0);
        c.load32(0);
        c.i32(vi);
        c.op(0x46);
        c.ifVoid();
        v.fields.forEach((ft, k) => {
          emitHashCombine(c, () => emitHashPush(c, ft, 0, SLOT * (1 + k)));
        });
        c.end();
      });
      c.lget(1);
      generatedBodies.push(bodyBytes([I64], c));
    } else if (isMapType(t) || isSetType(t)) {
      const parts = mapTypeParts(t);
      const valType = parts ? parts.value : "Bool";
      // locals: 1 h i64, 2 i i64, 3 len i64, 4 keyBits i64, 5 valHash i64, 6 ptr i32
      c.i64(0n);
      c.lset(1);
      c.i64(0n);
      c.lset(2);
      c.lget(0);
      c.load64(0);
      c.lset(3);
      c.blockVoid();
      c.loopVoid();
      c.lget(2);
      c.lget(3);
      c.op(0x59);
      c.brIf(1);
      c.lget(0);
      c.load64(16);
      c.op(0xa7);
      c.lget(2);
      c.i64(8n);
      c.op(0x7e);
      c.op(0xa7);
      c.op(0x6a);
      c.load64(0);
      c.lset(4);
      c.lget(0);
      c.load64(24);
      c.op(0xa7);
      c.lget(2);
      c.i64(8n);
      c.op(0x7e);
      c.op(0xa7);
      c.op(0x6a);
      c.lset(6);
      emitHashPush(c, valType, 6, 0);
      c.lset(5);
      c.lget(1);
      c.lget(0);
      c.lget(4);
      c.call(helperIndices.map_hash);
      c.lget(5);
      c.i64(0x9e3779b97f4a7c15n);
      c.op(0x7e);
      c.op(0x85);
      c.op(0x7c);
      c.lset(1);
      c.lget(2);
      c.i64(1n);
      c.op(0x7c);
      c.lset(2);
      c.br(0);
      c.end();
      c.end();
      c.lget(1);
      c.lget(3);
      c.op(0x85);
      generatedBodies.push(bodyBytes([I64, I64, I64, I64, I64, I32], c));
    } else if (isFnType(t)) {
      c.lget(0);
      c.op(0xad);
      generatedBodies.push(bodyBytes([], c));
    } else {
      const elem = listElemType(t)!;
      // locals: 1 h i64, 2 i i64, 3 len i64, 4 data i32, 5 ptr i32
      c.i64(0x14650fb0739d0383n);
      c.lset(1);
      c.i64(0n);
      c.lset(2);
      c.lget(0);
      c.load64(0);
      c.lset(3);
      c.lget(0);
      c.load32(16);
      c.lset(4);
      c.blockVoid();
      c.loopVoid();
      c.lget(2);
      c.lget(3);
      c.op(0x59);
      c.brIf(1);
      c.lget(4);
      c.lget(2);
      c.i64(8n);
      c.op(0x7e);
      c.op(0xa7);
      c.op(0x6a);
      c.lset(5);
      emitHashCombine(c, () => emitHashPush(c, elem, 5, 0));
      c.lget(2);
      c.i64(1n);
      c.op(0x7c);
      c.lset(2);
      c.br(0);
      c.end();
      c.end();
      emitHashCombine(c, () => c.lget(3));
      c.lget(1);
      generatedBodies.push(bodyBytes([I64, I64, I64, I32, I32], c));
    }
  }


  // Cycle collector: trial deletion with a shared header field (trial/mark).
  // Mode 0 = decrement trial refs, 1 = mark reachable, 2 = prune garbage refs.
  {
    // gc_visit(child: i32, mode: i32)
    {
      const c = new Code();
      // locals: 2 hdr i32, 3 refs i32, 4 kind i32
      c.lget(0);
      c.op(0x45);
      c.ifVoid();
      c.op(0x0f);
      c.end();
      c.lget(0);
      c.i32(-HEADER);
      c.op(0x6a);
      c.lset(2);
      c.lget(2);
      c.load32(0);
      c.lset(3);
      c.lget(3);
      c.i32(0);
      c.op(0x48);
      c.ifVoid();
      c.op(0x0f);
      c.end();
      c.lget(2);
      c.load32(8);
      c.lset(4);
      c.lget(4);
      c.i32(0);
      c.op(0x4c);
      c.ifVoid();
      c.op(0x0f);
      c.end();
      // mode 0: trial refs -= 1
      c.lget(1);
      c.i32(0);
      c.op(0x46);
      c.ifVoid();
      c.lget(2);
      c.lget(2);
      c.load32(12);
      c.i32(1);
      c.op(0x6b);
      c.store32(12);
      c.end();
      // mode 1: if unmarked, mark and trace
      c.lget(1);
      c.i32(1);
      c.op(0x46);
      c.ifVoid();
      c.lget(2);
      c.load32(12);
      c.i32(-2147483648);
      c.op(0x71);
      c.op(0x45);
      c.ifVoid();
      c.lget(2);
      c.lget(2);
      c.load32(12);
      c.i32(-2147483648);
      c.op(0x72);
      c.store32(12);
      c.lget(0);
      c.i32(1);
      c.call(gcTraceIdx);
      c.end();
      c.end();
      // mode 2: if marked, prune one reference
      c.lget(1);
      c.i32(2);
      c.op(0x46);
      c.ifVoid();
      c.lget(2);
      c.load32(12);
      c.i32(-2147483648);
      c.op(0x71);
      c.ifVoid();
      c.lget(2);
      c.lget(2);
      c.load32(0);
      c.i32(1);
      c.op(0x6b);
      c.store32(0);
      c.end();
      c.end();
      generatedBodies.push(bodyBytes([I32, I32, I32], c));
    }
    // gc_trace(ptr: i32, mode: i32): dispatch on object kind and visit children.
    {
      const c = new Code();
      // locals: 2 tag i32, 3 i i64, 4 ptr i32, 5 len i64, 6 data i32
      const matchKind = (kind: number, emit: () => void): void => {
        c.lget(0);
        c.i32(-8);
        c.op(0x6a);
        c.load32(0);
        c.i32(kind);
        c.op(0x46);
        c.ifVoid();
        emit();
        c.op(0x0f);
        c.end();
      };
      const visitAt = (base: number, off: number, is64Slot = false): void => {
        c.lget(base);
        if (off) {
          c.i32(off);
          c.op(0x6a);
        }
        if (is64Slot) {
          c.load64(0);
          c.op(0xa7);
        } else {
          c.load32(0);
        }
        c.lget(1);
        c.call(gcVisitIdx);
      };
      // Strings have no children.
      matchKind(1, () => {});
      for (const t of dropTypes) {
        const kind = typeKindMap.get(t)!;
        if (isStructName(t, mod)) {
          const st = structInfo(mod, t)!;
          matchKind(kind, () => {
            st.fields.forEach((f, k) => {
              if (isHeapType(f.type, mod)) visitAt(0, k * SLOT);
            });
          });
        } else if (isEnumName(t, mod)) {
          const en = enumInfo(mod, t)!;
          matchKind(kind, () => {
            c.lget(0);
            c.load32(0);
            c.lset(2);
            en.variants.forEach((v, vi) => {
              if (v.fields.every((ft) => !isHeapType(ft, mod))) return;
              c.lget(2);
              c.i32(vi);
              c.op(0x46);
              c.ifVoid();
              v.fields.forEach((ft, k) => {
                if (isHeapType(ft, mod)) visitAt(0, SLOT * (1 + k));
              });
              c.end();
            });
          });
        } else if (isMapType(t) || isSetType(t)) {
          const mapParts = mapTypeParts(t);
          const keyType = mapParts ? mapParts.key : setElemType(t)!;
          const valType = mapParts ? mapParts.value : null;
          matchKind(kind, () => {
            c.i64(0n);
            c.lset(3);
            c.blockVoid();
            c.loopVoid();
            c.lget(3);
            c.lget(0);
            c.load64(0);
            c.op(0x59);
            c.brIf(1);
            const emitSlots = (fieldOff: number, elem: IrType): void => {
              if (!isHeapType(elem, mod)) return;
              c.lget(0);
              c.load64(fieldOff);
              c.op(0xa7);
              c.lset(4);
              c.lget(4);
              c.lget(3);
              c.i64(8n);
              c.op(0x7e);
              c.op(0xa7);
              c.op(0x6a);
              c.load32(0);
              c.lget(1);
              c.call(gcVisitIdx);
            };
            emitSlots(16, keyType);
            if (valType !== null) emitSlots(24, valType);
            c.lget(3);
            c.i64(1n);
            c.op(0x7c);
            c.lset(3);
            c.br(0);
            c.end();
            c.end();
          });
        } else {
          const elem = listElemType(t)!;
          matchKind(kind, () => {
            c.lget(0);
            c.load64(0);
            c.lset(5);
            c.lget(0);
            c.load32(16);
            c.lset(6);
            if (isHeapType(elem, mod)) {
              c.i64(0n);
              c.lset(3);
              c.blockVoid();
              c.loopVoid();
              c.lget(3);
              c.lget(5);
              c.op(0x59);
              c.brIf(1);
              c.lget(6);
              c.lget(3);
              c.i64(8n);
              c.op(0x7e);
              c.op(0xa7);
              c.op(0x6a);
              c.load32(0);
              c.lget(1);
              c.call(gcVisitIdx);
              c.lget(3);
              c.i64(1n);
              c.op(0x7c);
              c.lset(3);
              c.br(0);
              c.end();
              c.end();
            }
          });
        }
      }
      closurePlans.forEach((plan, k) => {
        const kind = 2 + dropTypes.length + k;
        matchKind(kind, () => {
          const caps = plan.target.captures ?? [];
          caps.forEach((cap, ci) => {
            if (isHeapType(cap.type, mod)) visitAt(0, SLOT * (2 + ci));
          });
        });
      });
      generatedBodies.push(bodyBytes([I32, I64, I32, I64, I32], c));
    }
    // gc_free(ptr: i32): free one dead object's payload buffers and block.
    {
      const c = new Code();
      // locals: 1 kind i32, 2 tmp i32
      c.lget(0);
      c.i32(-8);
      c.op(0x6a);
      c.load32(0);
      c.lset(1);
      const freeRaw = (local: number): void => {
        c.lget(local);
        c.call(helperIndices.free_raw);
      };
      const matchKind = (kind: number, emit: () => void): void => {
        c.lget(1);
        c.i32(kind);
        c.op(0x46);
        c.ifVoid();
        emit();
        c.op(0x0f);
        c.end();
      };
      matchKind(1, () => freeRaw(0));
      for (const t of dropTypes) {
        const kind = typeKindMap.get(t)!;
        if (isStructName(t, mod) || isEnumName(t, mod)) {
          matchKind(kind, () => freeRaw(0));
        } else if (isMapType(t) || isSetType(t)) {
          matchKind(kind, () => {
            for (const off of [16, 24, 32]) {
              c.lget(0);
              c.load64(off);
              c.op(0xa7);
              c.lset(2);
              c.lget(2);
              c.ifVoid();
              freeRaw(2);
              c.end();
            }
            freeRaw(0);
          });
        } else {
          matchKind(kind, () => {
            c.lget(0);
            c.load32(16);
            c.lset(2);
            c.lget(2);
            c.ifVoid();
            freeRaw(2);
            c.end();
            freeRaw(0);
          });
        }
      }
      closurePlans.forEach((_plan, k) => {
        matchKind(2 + dropTypes.length + k, () => freeRaw(0));
      });
      freeRaw(0);
      generatedBodies.push(bodyBytes([I32, I32], c));
    }
    // gc_collect(): trial deletion over the linear heap [heapStart, g0).
    {
      const c = new Code();
      if (profiling) {
        c.gget(6);
        c.i64(1n);
        c.op(0x7c);
        c.gset(6);
        c.call(profileGcStartIdx);
      }
      // locals: 0 h i32, 1 size i32, 2 kind i32, 3 tmp i32, 4 liveBytes i32
      c.i32(0);
      c.lset(4);
      const scanLoop = (body: () => void): void => {
        c.i32(heapStart);
        c.lset(0);
        c.blockVoid();
        c.loopVoid();
        c.lget(0);
        c.gget(0);
        c.op(0x4f);
        c.brIf(1);
        c.lget(0);
        c.lset(1);
        c.lget(1);
        c.load32(4);
        c.lset(1);
        c.lget(1);
        c.op(0x45);
        c.brIf(1);
        c.lget(0);
        c.load32(8);
        c.lset(2);
        // live allocated object: kind > 0 and refs >= 0
        c.lget(2);
        c.i32(0);
        c.op(0x4a);
        c.ifVoid();
        c.lget(0);
        c.load32(0);
        c.lset(3);
        c.lget(3);
        c.i32(0);
        c.op(0x4e);
        c.ifVoid();
        body();
        c.end();
        c.end();
        c.lget(0);
        c.lget(1);
        c.op(0x6a);
        c.lset(0);
        c.br(0);
        c.end();
        c.end();
      };
      // 1. trial = refs
      scanLoop(() => {
        c.lget(0);
        c.lget(3);
        c.store32(12);
      });
      // 2. subtract internal references
      scanLoop(() => {
        c.lget(0);
        c.i32(HEADER);
        c.op(0x6a);
        c.i32(0);
        c.call(gcTraceIdx);
      });
      // 3. mark roots (trial > 0)
      scanLoop(() => {
        c.lget(0);
        c.load32(12);
        c.lset(3);
        c.lget(3);
        c.i32(0);
        c.op(0x4a);
        c.ifVoid();
        c.lget(0);
        c.lget(3);
        c.i32(-2147483648);
        c.op(0x72);
        c.store32(12);
        c.lget(0);
        c.i32(HEADER);
        c.op(0x6a);
        c.i32(1);
        c.call(gcTraceIdx);
        c.end();
      });
      // 4. prune references held by unmarked (garbage) objects
      scanLoop(() => {
        c.lget(0);
        c.load32(12);
        c.lset(3);
        c.lget(3);
        c.i32(-2147483648);
        c.op(0x71);
        c.op(0x45);
        c.ifVoid();
        c.lget(0);
        c.i32(HEADER);
        c.op(0x6a);
        c.i32(2);
        c.call(gcTraceIdx);
        c.end();
      });
      // 5. sweep unmarked objects and total the bytes of live ones
      scanLoop(() => {
        c.lget(0);
        c.load32(12);
        c.lset(3);
        c.lget(3);
        c.i32(-2147483648);
        c.op(0x71);
        c.op(0x45);
        c.ifVoid();
        c.lget(0);
        c.i32(HEADER);
        c.op(0x6a);
        c.call(gcFreeIdx);
        c.elseOp();
        c.lget(4);
        c.lget(1);
        c.op(0x6a);
        c.lset(4);
        c.end();
      });
      // Adaptive budget: next collection waits for about twice the live heap bytes
      // (at least 64 KiB), so collection cost grows with live data, not allocations.
      c.lget(4);
      c.i32(1);
      c.op(0x74);
      c.gset(3);
      c.gget(3);
      c.i32(65536);
      c.op(0x49);
      c.ifVoid();
      c.i32(65536);
      c.gset(3);
      c.end();
      c.i32(0);
      c.gset(2);
      if (profiling) c.call(profileGcEndIdx);
      generatedBodies.push(bodyBytes([I32, I32, I32, I32, I32], c));
    }
    // gc_maybe(): collect when bytes allocated since the last collection reach the budget.
    {
      const c = new Code();
      c.gget(2);
      c.gget(3);
      c.op(0x4e);
      c.ifVoid();
      c.call(gcCollectIdx);
      c.end();
      generatedBodies.push(bodyBytes([], c));
    }
  }

  // Code section.
  {
    const w = new Writer();
    const bodies: number[][] = [];
    bodies.push(
      ...helperBodies(
        helperIndices,
        truePtr,
        falsePtr,
        helperTypeIdx.free_raw,
        keyHashType,
        keyEqType,
        profiling,
        usesListOob ? importIdxByName.get("list_oob")! : -1,
      ),
    );
    bodies.push(...generatedBodies);
    const ctx: WasmContext = {
      mod,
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
      dropIndex,
      cloneIndex,
      literalPtr: (value) => {
        const ptr = literalPointers.get(value);
        if (ptr === undefined) throw new Error("internal error: missing string literal");
        return ptr;
      },
      importNames,
      fnTypeIndex: (fnType) => {
        const idx = closureTypeByFnType.get(fnType);
        if (idx === undefined) throw new Error(`internal error: no closure type for ${fnType}`);
        return idx;
      },
      closureInfo: (fnName) => {
        const info = closureInfoMap.get(fnName);
        if (!info) throw new Error(`internal error: no closure entry for ${fnName}`);
        return info;
      },
      closureDirect: (fnName) => closureDirectMap.get(fnName) ?? null,
      eqIndex: (t) => {
        const idx = eqIndexMap.get(t);
        if (idx === undefined) throw new Error(`internal error: no eq helper for ${t}`);
        return idx;
      },
      hashIndex: (t) => {
        const idx = hashIndexMap.get(t);
        if (idx === undefined) throw new Error(`internal error: no hash helper for ${t}`);
        return idx;
      },
      keyTablePos: (t) => {
        const info = keyInfoMap.get(t);
        return info ? { hashTablePos: info.hashTablePos, eqTablePos: info.eqTablePos } : null;
      },
      typeKind: kindOfType,
      closureKind: (fnName) => closureKindMap.get(fnName) ?? 0,
      gcMaybeIndex: () => gcMaybeIdx,
      callDepthGlobal: profiling ? 12 : 4,
      recursionLimit: 4096,
    };
    for (const fn of mod.functions) {
      const f = new WasmFunction(fn, ctx);
      f.enterCall(fn.pos);
      f.gcMaybe();
      f.block(fn.body);
      bodies.push(f.finish());
    }
    for (const plan of closurePlans) {
      if (plan.wrapperIdx !== null) {
        const c = new Code();
        for (let k = 0; k < plan.target.params.length; k++) c.lget(1 + k);
        c.call(fnIndices.get(plan.target.name)!);
        bodies.push(bodyBytes([], c));
      }
      const c = new Code();
      const caps = plan.target.captures ?? [];
      for (let k = 0; k < caps.length; k++) {
        const cap = caps[k]!;
        if (isHeapType(cap.type, mod)) {
          c.lget(0);
          c.load32(SLOT * (2 + k));
          c.call(dropIndex(cap.type));
        }
      }
      bodies.push(bodyBytes([], c));
    }
    if (usesClosureGlue) {
      const c0 = new Code();
      c0.lget(0);
      c0.lget(0);
      c0.load32(0);
      c0.op(0x11);
      c0.uleb(callClosure0Type);
      c0.uleb(0);
      bodies.push(bodyBytes([], c0));
      const c1 = new Code();
      c1.lget(0);
      c1.lget(1);
      c1.lget(0);
      c1.load32(0);
      c1.op(0x11);
      c1.uleb(callClosure1Type);
      c1.uleb(0);
      bodies.push(bodyBytes([], c1));
    }
    if (usesFetch) {
      const cd = new Code();
      cd.lget(0);
      cd.lget(1);
      cd.lget(2);
      cd.lget(0);
      cd.load32(0);
      cd.op(0x11);
      cd.uleb(callFetchDoneType);
      cd.uleb(0);
      cd.lget(2);
      cd.call(helperIndices.drop_string);
      bodies.push(bodyBytes([], cd));
    }
    if (usesStringCallback) {
      const ce = new Code();
      ce.lget(0);
      ce.lget(1);
      ce.lget(0);
      ce.load32(0);
      ce.op(0x11);
      ce.uleb(callFetchErrorType);
      ce.uleb(0);
      ce.lget(1);
      ce.call(helperIndices.drop_string);
      bodies.push(bodyBytes([], ce));
    }
    for (const kt of structKeyTypes) {
      const ch = new Code();
      ch.lget(0);
      ch.call(fnIndices.get(`${kt}$hash`)!);
      bodies.push(bodyBytes([], ch));
      const ce = new Code();
      ce.lget(0);
      ce.lget(1);
      ce.call(fnIndices.get(`${kt}$eq`)!);
      bodies.push(bodyBytes([], ce));
    }
    w.vec(bodies);
    sections.push({ id: 10, data: w.bytes });
  }

  // Data section: string literals with their 16-byte headers.
  {
    const w = new Writer();
    w.uleb(literalBytes.length);
    for (const item of literalBytes) {
      w.byte(0x00);
      w.byte(0x41);
      w.sleb(BigInt(item.ptr), 32);
      w.byte(0x0b);
      w.vec(item.bytes.map((b) => [b]));
    }
    sections.push({ id: 11, data: w.bytes });
  }

  // Module.
  const out = new Writer();
  out.raw([0x00, 0x61, 0x73, 0x6d]);
  out.raw([0x01, 0x00, 0x00, 0x00]);
  for (const s of sections) {
    out.byte(s.id);
    out.uleb(s.data.length);
    out.raw(s.data);
  }
  return new Uint8Array(out.bytes);
}
