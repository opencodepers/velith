// Velith test runner (v0.8): finds `#[test]` functions and runs each on the
// native C back end and the Wasm back end. See docs/spec/07-toolchain.md.

import { err, CompileError, type Pos } from "./diagnostics.ts";
import { generateWasm } from "./codegen_wasm.ts";
import { compileSource, instantiateWasm, runNativeIR } from "./driver.ts";
import { parseProgram } from "./parser.ts";
import type { FnDecl } from "./ast.ts";

export interface TestCase {
  name: string;
  pos: Pos;
  decl: FnDecl;
}

export interface TestResult {
  file: string;
  name: string;
  line: number;
  passed: boolean;
  nativeError: string | null;
  wasmError: string | null;
}

/**
 * Find top-level functions marked with `#[test]` in one source file.
 * A test function must take no parameters and must not return a value.
 */
export function findTests(file: string, source: string): TestCase[] {
  const program = parseProgram(file, source);
  const tests: TestCase[] = [];
  for (const item of program.items) {
    if (item.kind !== "fn" || !item.test) continue;
    if (item.params.length > 0) {
      throw err("E0202", `test function \`${item.name.name}\` must take no parameters`, item.name.pos, item.name.name.length, "write `#[test] fn name() { ... }`");
    }
    if (item.returnType && item.returnType.name !== "Unit") {
      throw err("E0202", `test function \`${item.name.name}\` must not return a value`, item.returnType.pos, item.returnType.name.length, "remove the return type; tests pass by reaching the end or failing an `assert`");
    }
    tests.push({ name: item.name.name, pos: item.name.pos, decl: item });
  }
  return tests;
}

function cleanWasmError(e: unknown): string {
  const raw = e instanceof Error ? e.message : String(e);
  if (raw.startsWith("unreachable: ")) return `runtime error: ${raw.slice("unreachable: ".length)}`;
  if (raw === "unreachable" || raw.includes("unreachable")) return "runtime error: unreachable";
  return raw.startsWith("runtime error:") ? raw : `runtime error: ${raw}`;
}

function firstLine(text: string): string {
  const line = text.trim().split(/\r?\n/).find((l) => l.trim().length > 0);
  return line ? line.trim() : "";
}

/** Run the tests in one file on both back ends. */
export function runTestFile(file: string, source: string, filter?: string): TestResult[] {
  const tests = findTests(file, source);
  const selected = filter ? tests.filter((t) => t.name.includes(filter)) : tests;
  if (selected.length === 0) return [];

  const ir = compileSource(file, source, { allowNoMain: true });
  let wasmBytes: Uint8Array | null = null;
  let wasmBuildError: string | null = null;
  try {
    wasmBytes = generateWasm(ir);
  } catch (e) {
    wasmBuildError = cleanWasmError(e);
  }

  const results: TestResult[] = [];
  for (const test of selected) {
    let nativeError: string | null = null;
    let wasmError: string | null = null;

    try {
      const native = runNativeIR(ir, test.name);
      if (native.status !== 0) {
        const message = firstLine(native.stderr) || `exited with code ${native.status ?? "unknown"}`;
        nativeError = message.startsWith("runtime error:") ? message : `runtime error: ${message}`;
      }
    } catch (e) {
      if (e instanceof CompileError) nativeError = `error[${e.diag.code}]: ${e.diag.message}`;
      else nativeError = `runtime error: ${e instanceof Error ? e.message : String(e)}`;
    }

    if (wasmBuildError !== null) {
      wasmError = wasmBuildError;
    } else if (wasmBytes === null) {
      wasmError = "runtime error: Wasm build failed";
    } else {
      try {
        const program = instantiateWasm(wasmBytes, () => {});
        const fn = (program.instance.exports as Record<string, unknown>)[test.name];
        if (typeof fn !== "function") {
          wasmError = `runtime error: Wasm module has no exported function \`${test.name}\``;
        } else {
          (fn as () => void)();
        }
      } catch (e) {
        wasmError = cleanWasmError(e);
      }
    }

    results.push({
      file,
      name: test.name,
      line: test.pos.line,
      passed: nativeError === null && wasmError === null,
      nativeError,
      wasmError,
    });
  }
  return results;
}
