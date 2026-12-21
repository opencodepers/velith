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
import { loadProgram } from "./modules.ts";

export const VERSION = "0.10.0";

/** Lex, parse, type-check and lower to typed IR. Throws CompileError. */
export function compileSource(file: string, source: string, options: CheckOptions = {}): IrModule {
  const program = loadProgram(file, source);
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
export function buildNative(file: string, source: string, outPath: string): { cSource: string; compiler: string } {
  const ir = compileSource(file, source);
  const cSource = generateC(ir);
  const cc = findCCompiler();
  const dir = mkdtempSync(join(tmpdir(), "velith-"));
  try {
    const cFile = join(dir, "out.c");
    writeFileSync(cFile, cSource, "utf8");
    const r = spawnSync(cc.command, [...cc.args, ...C_FLAGS, cFile, "-o", outPath], { encoding: "utf8" });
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
export function runNative(file: string, source: string): number {
  const dir = mkdtempSync(join(tmpdir(), "velith-run-"));
  const exe = join(dir, process.platform === "win32" ? "program.exe" : "program");
  try {
    buildNative(file, source, exe);
    const r = spawnSync(exe, [], { stdio: "inherit" });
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
    const c = spawnSync(cc.command, [...cc.args, ...C_FLAGS, cFile, "-o", exe], { encoding: "utf8" });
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

export function emitC(file: string, source: string): string {
  return generateC(compileSource(file, source));
}

export function buildWasm(file: string, source: string): Uint8Array {
  return generateWasm(compileSource(file, source));
}

export type PrintKind = "Int" | "Float" | "Bool" | "String";

export interface WasmProgram {
  instance: WebAssembly.Instance;
  /** Read a Velith String from the module memory at an i32 pointer. */
  readString(ptr: number): string;
  /** Write a JS string into the module memory with __vel_alloc; returns the i32 pointer. */
  writeString(text: string): number;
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
): WasmProgram {
  let instance: WebAssembly.Instance | null = null;
  const memory = (): WebAssembly.Memory => instance!.exports.memory as WebAssembly.Memory;
  const readString = (ptr: number): string => {
    const buf = memory().buffer;
    const len = new DataView(buf).getInt32(ptr, true);
    return new TextDecoder().decode(new Uint8Array(buf, ptr + 4, len));
  };
  const writeString = (text: string): number => {
    const encoded = new TextEncoder().encode(text);
    const alloc = instance!.exports.__vel_alloc as (n: number) => number;
    const ptr = alloc(encoded.length + 5);
    const buf = memory().buffer;
    new DataView(buf).setInt32(ptr, encoded.length, true);
    new Uint8Array(buf).set(encoded, ptr + 4);
    new Uint8Array(buf)[ptr + 4 + encoded.length] = 0;
    return ptr;
  };
  const imports = {
    env: {
      print_i64: (v: bigint): void => onPrint("Int", v.toString()),
      print_f64: (v: number): void => onPrint("Float", formatG(v)),
      print_bool: (v: number): void => onPrint("Bool", v !== 0 ? "true" : "false"),
      print_str: (ptr: number): void => onPrint("String", readString(ptr)),
      str_f64: (v: number): number => writeString(formatG(v)),
      parse_i64: (ptr: number): bigint => parseVelithI64(readString(ptr)),
      parse_f64: (ptr: number): number => parseVelithF64(readString(ptr)),
      assert_fail: (ptr: number, line: bigint): void => {
        const msg = ptr ? readString(ptr) : "";
        const where = `assertion failed at line ${line.toString()}${msg ? `: ${msg}` : ""}`;
        throw new WebAssembly.RuntimeError(`unreachable: ${where}`);
      },
    },
  };
  const module = new WebAssembly.Module(bytes as unknown as BufferSource);
  instance = new WebAssembly.Instance(module, imports);
  return { instance, readString, writeString };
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
): number | bigint | void {
  const program = instantiateWasm(bytes, onPrint);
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
