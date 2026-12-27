// Driver: ties the pipeline together and runs the C compiler.

import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, join } from "node:path";
import { checkProgram, type CheckOptions } from "./checker.ts";
import { generateC } from "./codegen_c.ts";
import { generateWasm } from "./codegen_wasm.ts";
import { err } from "./diagnostics.ts";
import { buildIr } from "./ir_builder.ts";
import type { IrModule } from "./ir.ts";
import { loadProgram, type ModuleLoadOptions } from "./modules.ts";

export const VERSION = "0.89.0";

export interface CompileOptions extends CheckOptions {
  /** Project context from velith.toml: path dependencies and module folders. */
  modules?: ModuleLoadOptions;
}

/** Lex, parse, type-check and lower to typed IR. Throws CompileError. */
export function compileSource(file: string, source: string, options: CompileOptions = {}): IrModule {
  const program = loadProgram(file, source, options.modules ?? {});
  const checked = checkProgram(program, options);
  return buildIr(checked);
}

export function readSource(file: string): string {
  try {
    return readFileSync(file, "utf8");
  } catch {
    throw err("E0404", `cannot read file \`${file}\``, { file, line: 1, col: 1, offset: 0 }, 1, "check that the path is correct");
  }
}

export interface CCompiler {
  command: string;
  args: string[];
}

let cachedCc: CCompiler | null = null;

/** Find a C compiler. Uses $CC first, then clang, then gcc. */
export function findCCompiler(): CCompiler {
  if (cachedCc) return cachedCc;
  const candidates: CCompiler[] = [];
  if (process.env.CC) {
    candidates.push({ command: process.env.CC, args: [] });
  }
  candidates.push({ command: "clang", args: [] });
  candidates.push({ command: "gcc", args: [] });
  candidates.push({ command: "cc", args: [] });
  for (const c of candidates) {
    const r = spawnSync(c.command, ["--version"], { stdio: "ignore" });
    if (!r.error && r.status === 0) {
      cachedCc = c;
      return c;
    }
  }
  throw err(
    "E0402",
    "no C compiler was found",
    { file: "<driver>", line: 1, col: 1, offset: 0 },
    1,
    "install `clang` or `gcc`, or set the CC environment variable",
  );
}

export function resetCCompilerCache(): void {
  cachedCc = null;
}

const C_FLAGS = ["-O2", "-std=c99", "-fwrapv"];

/** Compile a Velith program to a native binary at outPath. Returns the generated C. */
export function buildNative(file: string, source: string, outPath: string, modules?: ModuleLoadOptions): { cSource: string; compiler: string } {
  const ir = compileSource(file, source, { modules });
  const cSource = generateC(ir);
  const cc = findCCompiler();
  const dir = mkdtempSync(join(tmpdir(), "velith-"));
  try {
    const cFile = join(dir, "out.c");
    writeFileSync(cFile, cSource, "utf8");
    const r = spawnSync(cc.command, [...cc.args, ...C_FLAGS, cFile, "-o", outPath, "-lm"], { encoding: "utf8" });
    if (r.error) {
      throw err("E0403", `cannot run the C compiler \`${cc.command}\``, { file, line: 1, col: 1, offset: 0 }, 1, r.error.message);
    }
    if (r.status !== 0) {
      throw err(
        "E0403",
        "the C compiler rejected the generated code (this is a compiler bug)",
        { file, line: 1, col: 1, offset: 0 },
        1,
        (r.stderr || "").trim().split("\n").slice(0, 6).join(" | ") || undefined,
      );
    }
    return { cSource, compiler: cc.command };
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

/** Build and run a native program. Returns the exit code. */
export function runNative(file: string, source: string, args: string[] = [], modules?: ModuleLoadOptions): number {
  const dir = mkdtempSync(join(tmpdir(), "velith-run-"));
  const exe = join(dir, process.platform === "win32" ? "program.exe" : "program");
  try {
    buildNative(file, source, exe, modules);
    const r = spawnSync(exe, args, { stdio: "inherit" });
    if (r.error) {
      throw err("E0403", "cannot start the compiled program", { file, line: 1, col: 1, offset: 0 }, 1, r.error.message);
    }
    return r.status ?? 1;
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

export interface NativeEntryResult {
  status: number | null;
  stdout: string;
  stderr: string;
}

/** Build a C entry point for `entry` from already lowered IR, run it, and capture output. */
export function runNativeIR(ir: IrModule, entry: string): NativeEntryResult {
  const cSource = generateC(ir, entry);
  const cc = findCCompiler();
  const dir = mkdtempSync(join(tmpdir(), "velith-test-"));
  const exe = join(dir, process.platform === "win32" ? "test.exe" : "test");
  try {
    const cFile = join(dir, "out.c");
    writeFileSync(cFile, cSource, "utf8");
    const c = spawnSync(cc.command, [...cc.args, ...C_FLAGS, cFile, "-o", exe, "-lm"], { encoding: "utf8" });
    if (c.error) {
      throw err("E0403", `cannot run the C compiler \`${cc.command}\``, { file: entry, line: 1, col: 1, offset: 0 }, 1, c.error.message);
    }
    if (c.status !== 0) {
      throw err(
        "E0403",
        "the C compiler rejected the generated code (this is a compiler bug)",
        { file: entry, line: 1, col: 1, offset: 0 },
        1,
        (c.stderr || "").trim().split("\n").slice(0, 6).join(" | ") || undefined,
      );
    }
    const r = spawnSync(exe, [], { encoding: "utf8" });
    if (r.error) {
      throw err("E0403", "cannot start the compiled test program", { file: entry, line: 1, col: 1, offset: 0 }, 1, r.error.message);
    }
    return { status: r.status, stdout: r.stdout ?? "", stderr: r.stderr ?? "" };
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

export function emitC(file: string, source: string, modules?: ModuleLoadOptions): string {
  return generateC(compileSource(file, source, { modules }));
}

export function buildWasm(file: string, source: string, modules?: ModuleLoadOptions): Uint8Array {
  return generateWasm(compileSource(file, source, { modules }));
}

/** Build Wasm with runtime profiling counters and GC timing hooks. */
export function buildWasmProfiled(file: string, source: string, modules?: ModuleLoadOptions): Uint8Array {
  return generateWasm(compileSource(file, source, { modules }), { profile: true });
}

export type PrintKind = "Int" | "Float" | "Bool" | "String";

export interface WasmProfileStats {
  /** Wall time spent inside gc_collect, measured by host hooks around the collector. */
  gcMs: number;
  /** Bytes copied into newly allocated Wasm strings by host string imports. */
  hostCopyBytes: number;
}

export interface WasmProgram {
  instance: WebAssembly.Instance;
  /** Read a Velith String from the module memory at an i32 pointer. */
  readString(ptr: number): string;
  /** Write a JS string into the module memory with __vel_alloc; returns the i32 pointer. */
  writeString(text: string): number;
  /** Runtime profile hooks (GC time and host string-copy bytes). */
  profile: WasmProfileStats;
}

/** Parse an Int string with the same rules as the C back end (strtoll, range checked). */
export function parseVelithI64(s: string): bigint {
  const m = /^\s*([+-]?\d+)\s*$/.exec(s);
  if (!m) throw new Error(`runtime error: cannot convert "${s}" to Int`);
  const v = BigInt(m[1]!);
  if (v < -(2n ** 63n) || v > 2n ** 63n - 1n) throw new Error(`runtime error: cannot convert "${s}" to Int`);
  return v;
}

/** Parse a Float string in decimal or exponent form (range checked). */
export function parseVelithF64(s: string): number {
  const m = /^\s*([+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?)\s*$/.exec(s);
  if (!m) throw new Error(`runtime error: cannot convert "${s}" to Float`);
  const v = Number(m[1]!);
  if (!Number.isFinite(v)) throw new Error(`runtime error: cannot convert "${s}" to Float`);
  return v;
}

/** Instantiate a Wasm module with the host imports the Velith Wasm ABI uses. */
export function instantiateWasm(
  bytes: Uint8Array,
  onPrint: (kind: PrintKind, text: string) => void,
  options: { profile?: boolean; args?: string[] } = {},
): WasmProgram {
  let instance: WebAssembly.Instance | null = null;
  const profile: WasmProfileStats = { gcMs: 0, hostCopyBytes: 0 };
  let gcStart = 0;
  const memory = (): WebAssembly.Memory => instance!.exports.memory as WebAssembly.Memory;
  const decoder = new TextDecoder();
  const encoder = new TextEncoder();
  const readString = (ptr: number): string => {
    const buf = memory().buffer;
    const len = new DataView(buf).getInt32(ptr, true);
    return decoder.decode(new Uint8Array(buf, ptr + 4, len));
  };
  const writeString = (text: string): number => {
    const encoded = encoder.encode(text);
    const alloc = instance!.exports.__vel_alloc as (n: number) => number;
    const ptr = alloc(encoded.length + 5);
    if (options.profile) profile.hostCopyBytes += encoded.length;
    const buf = memory().buffer;
    // Mark host-created strings with the runtime String object kind (1).
    const dv = new DataView(buf);
    dv.setInt32(ptr - 8, 1, true);
    dv.setInt32(ptr, encoded.length, true);
    new Uint8Array(buf).set(encoded, ptr + 4);
    new Uint8Array(buf)[ptr + 4 + encoded.length] = 0;
    return ptr;
  };
  const alloc = (n: number): number => (instance!.exports.__vel_alloc as (n: number) => number)(n);
  // View into Wasm memory (no copy); callers must finish reading before any allocation
  // that can grow memory. Avoids copying the whole string on every byte_at/slice/index_of.
  const readBytes = (ptr: number): Uint8Array => {
    const buf = memory().buffer;
    const len = new DataView(buf).getInt32(ptr, true);
    return new Uint8Array(buf, ptr + 4, len);
  };
  const byteIndexOf = (hay: Uint8Array, needle: Uint8Array): number => {
    if (needle.length === 0) return 0;
    outer: for (let i = 0; i + needle.length <= hay.length; i++) {
      for (let j = 0; j < needle.length; j++) if (hay[i + j] !== needle[j]) continue outer;
      return i;
    }
    return -1;
  };
  const utf8Len = (c: number): number => {
    if (c < 0x80) return 1;
    if ((c & 0xe0) === 0xc0) return 2;
    if ((c & 0xf0) === 0xe0) return 3;
    if ((c & 0xf8) === 0xf0) return 4;
    return 1;
  };
  const buildStringList = (parts: string[]): number => {
    const ptrs = parts.map((p) => writeString(p));
    const n = ptrs.length;
    const dataPtr = n > 0 ? alloc(n * 8) : 0;
    const listPtr = alloc(24);
    const dv = new DataView(memory().buffer);
    dv.setBigInt64(listPtr, BigInt(n), true);
    dv.setBigInt64(listPtr + 8, BigInt(n), true);
    dv.setInt32(listPtr + 16, dataPtr, true);
    for (let i = 0; i < n; i++) {
      dv.setInt32(dataPtr + i * 8, ptrs[i]!, true);
      dv.setInt32(dataPtr + i * 8 + 4, 0, true);
    }
    return listPtr;
  };
  const f64FromBits = (bits: bigint): number => {
    const b = new ArrayBuffer(8);
    const dv = new DataView(b);
    dv.setBigInt64(0, bits, true);
    return dv.getFloat64(0, true);
  };
  const retainPtr = (ptr: number): void => {
    if (!ptr) return;
    const dv = new DataView(memory().buffer);
    const ref = dv.getInt32(ptr - 16, true);
    if (ref !== -1) dv.setInt32(ptr - 16, ref + 1, true);
  };
  const compareUtf8 = (a: Uint8Array, b: Uint8Array): number => {
    const n = Math.min(a.length, b.length);
    for (let i = 0; i < n; i++) if (a[i] !== b[i]) return a[i]! < b[i]! ? -1 : 1;
    return a.length === b.length ? 0 : a.length < b.length ? -1 : 1;
  };
  const splitMix = (seed: bigint): number => {
    const mask = (1n << 64n) - 1n;
    let x = BigInt.asUintN(64, seed + 0x9e3779b97f4a7c15n);
    x = BigInt.asUintN(64, (x ^ (x >> 30n)) * 0xbf58476d1ce4e5b9n);
    x = BigInt.asUintN(64, (x ^ (x >> 27n)) * 0x94d049bb133111ebn);
    x = BigInt.asUintN(64, x ^ (x >> 31n));
    return Number((x >> 11n) & mask) / 9007199254740992;
  };
  const env: Record<string, (...args: never[]) => unknown> = {
    profile_gc_start: ((): void => {
      gcStart = performance.now();
    }) as never,
    profile_gc_end: ((): void => {
      profile.gcMs += performance.now() - gcStart;
    }) as never,
    print_i64: ((v: bigint): void => onPrint("Int", v.toString())) as never,
    print_f64: ((v: number): void => onPrint("Float", formatG(v))) as never,
    print_bool: ((v: number): void => onPrint("Bool", v !== 0 ? "true" : "false")) as never,
    print_str: ((ptr: number): void => onPrint("String", readString(ptr))) as never,
    io_args: ((): number => buildStringList(options.args ?? [])) as never,
    str_f64: ((v: number): number => writeString(formatG(v))) as never,
    parse_i64: ((ptr: number): bigint => parseVelithI64(readString(ptr))) as never,
    parse_f64: ((ptr: number): number => parseVelithF64(readString(ptr))) as never,
    parse_i64_ok: ((ptr: number): number => {
      try {
        parseVelithI64(readString(ptr));
        return 1;
      } catch {
        return 0;
      }
    }) as never,
    parse_f64_ok: ((ptr: number): number => {
      try {
        parseVelithF64(readString(ptr));
        return 1;
      } catch {
        return 0;
      }
    }) as never,
    panic: ((ptr: number): void => {
      const msg = ptr ? readString(ptr) : "";
      throw new WebAssembly.RuntimeError(`panic: ${msg}`);
    }) as never,
    arith_fail: ((kind: number, line: bigint, filePtr: number): void => {
      const file = readString(filePtr);
      const where = `${file}:${line.toString()}`;
      const messages: Record<number, string> = {
        0: `error[E0330]: integer overflow: Int addition result does not fit in the signed 64-bit range at ${where}`,
        1: `error[E0330]: integer overflow: Int subtraction result does not fit in the signed 64-bit range at ${where}`,
        2: `error[E0330]: integer overflow: Int multiplication result does not fit in the signed 64-bit range at ${where}`,
        3: `error[E0330]: integer overflow: Int negation result does not fit in the signed 64-bit range at ${where}`,
        4: `error[E0331]: integer division by zero at ${where}`,
        5: `error[E0331]: integer remainder by zero at ${where}`,
        6: `error[E0330]: integer overflow: Int division result does not fit in the signed 64-bit range at ${where}`,
      };
      throw new WebAssembly.RuntimeError(messages[kind] ?? `runtime error: unknown arithmetic failure at ${where}`);
    }) as never,
    recursion_fail: ((line: bigint, filePtr: number): void => {
      const file = readString(filePtr);
      throw new WebAssembly.RuntimeError(`error[E0332]: recursion limit exceeded: maximum call depth is 4096 frames at ${file}:${line.toString()}`);
    }) as never,
    list_oob: ((index: bigint, length: bigint): void => {
      throw new WebAssembly.RuntimeError(`runtime error: list index ${index.toString()} is out of range (length ${length.toString()})`);
    }) as never,
    assert_fail: ((ptr: number, line: bigint): void => {
      const msg = ptr ? readString(ptr) : "";
      const where = `assertion failed at line ${line.toString()}${msg ? `: ${msg}` : ""}`;
      throw new WebAssembly.RuntimeError(`unreachable: ${where}`);
    }) as never,
    str_split: ((ptr: number, sepPtr: number): number => {
      const s = readString(ptr);
      const sep = readString(sepPtr);
      if (s.length === 0) return buildStringList([]);
      return buildStringList(sep.length === 0 ? Array.from(s) : s.split(sep));
    }) as never,
    str_join: ((listPtr: number, sepPtr: number): number => {
      const dv = new DataView(memory().buffer);
      const len = Number(dv.getBigInt64(listPtr, true));
      const data = dv.getInt32(listPtr + 16, true);
      const parts: string[] = [];
      for (let i = 0; i < len; i++) parts.push(readString(dv.getInt32(data + i * 8, true)));
      return writeString(parts.join(readString(sepPtr)));
    }) as never,
    str_trim: ((ptr: number): number => writeString(readString(ptr).replace(/^[ \t\n\r]+|[ \t\n\r]+$/g, ""))) as never,
    str_replace: ((ptr: number, fromPtr: number, toPtr: number): number => {
      const s = readString(ptr);
      const from = readString(fromPtr);
      const to = readString(toPtr);
      return writeString(from.length === 0 ? s : s.split(from).join(to));
    }) as never,
    str_contains: ((ptr: number, subPtr: number): number => (readString(ptr).includes(readString(subPtr)) ? 1 : 0)) as never,
    str_index_of: ((ptr: number, subPtr: number): bigint => {
      const hay = readBytes(ptr);
      const needle = readBytes(subPtr);
      return BigInt(byteIndexOf(hay, needle));
    }) as never,
    str_starts_with: ((ptr: number, prefixPtr: number): number => (readString(ptr).startsWith(readString(prefixPtr)) ? 1 : 0)) as never,
    str_ends_with: ((ptr: number, suffixPtr: number): number => (readString(ptr).endsWith(readString(suffixPtr)) ? 1 : 0)) as never,
    str_upper: ((ptr: number): number => writeString(readString(ptr).replace(/[a-z]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 32)))) as never,
    str_lower: ((ptr: number): number => writeString(readString(ptr).replace(/[A-Z]/g, (c) => String.fromCharCode(c.charCodeAt(0) + 32)))) as never,
    str_char_at: ((ptr: number, idx: bigint): number => {
      const bytes = readBytes(ptr);
      const i = Number(idx);
      if (i < 0 || i >= bytes.length) return writeString("");
      if ((bytes[i]! & 0xc0) === 0x80) return writeString("");
      let len = utf8Len(bytes[i]!);
      if (i + len > bytes.length) len = 1;
      return writeString(decoder.decode(bytes.subarray(i, i + len)));
    }) as never,
    str_byte_at: ((ptr: number, idx: bigint): bigint => {
      const buf = memory().buffer;
      const len = new DataView(buf).getInt32(ptr, true);
      const i = Number(idx);
      if (i < 0 || i >= len) return -1n;
      return BigInt(new Uint8Array(buf)[ptr + 4 + i]!);
    }) as never,
    from_codepoint: ((cp: bigint): number => {
      const n = Number(cp);
      if (!Number.isInteger(n) || n < 0 || n > 0x10ffff || (n >= 0xd800 && n <= 0xdfff)) return writeString("");
      return writeString(String.fromCodePoint(n));
    }) as never,
    str_slice: ((ptr: number, start: bigint, end: bigint): number => {
      const bytes = readBytes(ptr);
      let s = Number(start);
      let e = Number(end);
      if (s < 0) s = 0;
      if (e > bytes.length) e = bytes.length;
      if (s >= e) return writeString("");
      return writeString(decoder.decode(bytes.subarray(s, e)));
    }) as never,
    list_index_of: ((listPtr: number, valueBits: bigint, kind: number): bigint => {
      const dv = new DataView(memory().buffer);
      const len = Number(dv.getBigInt64(listPtr, true));
      const data = dv.getInt32(listPtr + 16, true);
      const vPtr = Number(valueBits & 0xffffffffn);
      const vStr = kind === 3 ? readString(vPtr) : "";
      for (let i = 0; i < len; i++) {
        const addr = data + i * 8;
        const d = new DataView(memory().buffer);
        if (kind === 0) {
          if (d.getBigInt64(addr, true) === valueBits) return BigInt(i);
        } else if (kind === 1) {
          if (d.getFloat64(addr, true) === f64FromBits(valueBits)) return BigInt(i);
        } else if (kind === 2) {
          if ((d.getInt32(addr, true) !== 0) === ((valueBits & 1n) !== 0n)) return BigInt(i);
        } else if (readString(d.getInt32(addr, true)) === vStr) {
          return BigInt(i);
        }
      }
      return -1n;
    }) as never,
    list_sort: ((listPtr: number, kind: number): number => {
      const dv = new DataView(memory().buffer);
      const len = Number(dv.getBigInt64(listPtr, true));
      const data = dv.getInt32(listPtr + 16, true);
      const vals: { bits: bigint; ptr: number; num: number; bytes: Uint8Array }[] = [];
      for (let i = 0; i < len; i++) {
        const addr = data + i * 8;
        if (kind === 0) {
          vals.push({ bits: dv.getBigInt64(addr, true), ptr: 0, num: 0, bytes: new Uint8Array() });
        } else if (kind === 1) {
          vals.push({ bits: 0n, ptr: 0, num: dv.getFloat64(addr, true), bytes: new Uint8Array() });
        } else {
          const p = dv.getInt32(addr, true);
          vals.push({ bits: 0n, ptr: p, num: 0, bytes: readBytes(p) });
        }
      }
      const cmp = (a: (typeof vals)[number], b: (typeof vals)[number]): number => {
        if (kind === 0) return a.bits < b.bits ? -1 : a.bits > b.bits ? 1 : 0;
        if (kind === 1) return a.num < b.num ? -1 : a.num > b.num ? 1 : 0;
        return compareUtf8(a.bytes, b.bytes);
      };
      // Stable bottom-up merge sort (O(n log n)).
      for (let width = 1; width < len; width *= 2) {
        const merged: typeof vals = new Array(len);
        for (let start = 0; start < len; start += width * 2) {
          const mid = Math.min(start + width, len);
          const end = Math.min(start + width * 2, len);
          let li = start;
          let ri = mid;
          let oi = start;
          while (li < mid && ri < end) {
            if (cmp(vals[li]!, vals[ri]!) <= 0) merged[oi++] = vals[li++]!;
            else merged[oi++] = vals[ri++]!;
          }
          while (li < mid) merged[oi++] = vals[li++]!;
          while (ri < end) merged[oi++] = vals[ri++]!;
        }
        for (let i = 0; i < len; i++) vals[i] = merged[i]!;
      }
      const dataOut = len > 0 ? alloc(len * 8) : 0;
      const listOut = alloc(24);
      const out = new DataView(memory().buffer);
      out.setBigInt64(listOut, BigInt(len), true);
      out.setBigInt64(listOut + 8, BigInt(len), true);
      out.setInt32(listOut + 16, dataOut, true);
      for (let i = 0; i < len; i++) {
        const v = vals[i]!;
        if (kind === 0) out.setBigInt64(dataOut + i * 8, v.bits, true);
        else if (kind === 1) out.setFloat64(dataOut + i * 8, v.num, true);
        else {
          retainPtr(v.ptr);
          out.setInt32(dataOut + i * 8, v.ptr, true);
          out.setInt32(dataOut + i * 8 + 4, 0, true);
        }
      }
      return listOut;
    }) as never,
    pow_f64: ((a: number, b: number): number => Math.pow(a, b)) as never,
    exp_f64: ((x: number): number => Math.exp(x)) as never,
    log_f64: ((x: number): number => Math.log(x)) as never,
    log10_f64: ((x: number): number => Math.log10(x)) as never,
    sin_f64: ((x: number): number => Math.sin(x)) as never,
    cos_f64: ((x: number): number => Math.cos(x)) as never,
    tan_f64: ((x: number): number => Math.tan(x)) as never,
    hypot_f64: ((a: number, b: number): number => Math.hypot(a, b)) as never,
    round_f64: ((x: number): number => (x < 0 ? -Math.floor(-x + 0.5) : Math.floor(x + 0.5))) as never,
    random_f64: ((seed: bigint): number => splitMix(seed)) as never,
    time_now_ms: ((): bigint => BigInt(Date.now())) as never,
    time_now_secs: ((): bigint => BigInt(Math.floor(Date.now() / 1000))) as never,
  };
  const imports = { env };
  const module = new WebAssembly.Module(bytes as unknown as BufferSource);
  instance = new WebAssembly.Instance(module, imports);
  return { instance, readString, writeString, profile };
}

/** Build a Wasm module and run it with host print imports that write to a callback. */
export function runWasm(
  file: string,
  source: string,
  onPrint: (kind: PrintKind, text: string) => void,
): number | bigint | void {
  const bytes = buildWasm(file, source);
  return runWasmBytes(bytes, onPrint);
}

export function runWasmBytes(
  bytes: Uint8Array,
  onPrint: (kind: PrintKind, text: string) => void,
  options: { args?: string[] } = {},
): number | bigint | void {
  const program = instantiateWasm(bytes, onPrint, options);
  const main = program.instance.exports.main as ((...args: unknown[]) => number | bigint | void) | undefined;
  if (!main) throw new Error("internal error: Wasm module has no main export");
  return main();
}

/** Format a float like C `%.15g` (15 significant digits, trailing zeros removed). */
export function formatG(v: number): string {
  if (Number.isNaN(v)) return "nan";
  if (!Number.isFinite(v)) return v > 0 ? "inf" : "-inf";
  const s = v.toPrecision(15);
  if (s === "0.00000000000000") return "0";
  if (!s.includes("e")) {
    return s.includes(".") ? s.replace(/\.?0+$/, "") : s;
  }
  const [mant, exp] = s.split("e");
  const m = mant!.includes(".") ? mant!.replace(/\.?0+$/, "") : mant!;
  const expNum = Number(exp);
  return `${m}e${expNum >= 0 ? "+" : "-"}${String(Math.abs(expNum)).padStart(2, "0")}`;
}

/** Output file name for a Velith source file, without an extension for native. */
export function defaultOutput(file: string, wasm: boolean): string {
  const base = basename(file).replace(/\.vel$/, "");
  if (wasm) return `${base}.wasm`;
  return process.platform === "win32" ? `${base}.exe` : base;
}
