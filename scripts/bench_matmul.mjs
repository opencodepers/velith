#!/usr/bin/env node
// Matmul benchmark: times benchmarks/matmul.vel on the Wasm and native backends.
// Run from the repository root: node scripts/bench_matmul.mjs
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { performance } from "node:perf_hooks";
import { fileURLToPath } from "node:url";
import { buildNative, buildWasm, instantiateWasm } from "../compiler/src/driver.ts";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const file = "benchmarks/matmul.vel";
const source = readFileSync(join(root, file), "utf8");

const cases = [
  { n: 16, reps: 20000 },
  { n: 32, reps: 4000 },
  { n: 64, reps: 600 },
  { n: 96, reps: 180 },
];

const wasmBytes = buildWasm(file, source);
const lines = [];
const program = instantiateWasm(wasmBytes, (_kind, text) => lines.push(text));
const wasmFn = program.instance.exports.matmul_bench;
if (typeof wasmFn !== "function") {
  console.error("matmul_bench export is missing");
  process.exit(1);
}

function timeWasm(n, reps) {
  const started = performance.now();
  const checksum = wasmFn(BigInt(n), BigInt(reps));
  const ms = performance.now() - started;
  return { ms, checksum: Number(checksum) };
}

function timeNative(n, reps) {
  const dir = mkdtempSync(join(tmpdir(), "velith-bench-"));
  const exe = join(dir, process.platform === "win32" ? "bench.exe" : "bench");
  const body = source.replace(/fn main\(\) \{[\s\S]*\}\s*$/, "");
  const wrapper = `${body}\nfn main() {\n    print(matmul_bench(${n}, ${reps}))\n}\n`;
  try {
    buildNative("benchmarks/matmul_bench.vel", wrapper, exe);
    const started = performance.now();
    const run = spawnSync(exe, [], { encoding: "utf8" });
    const ms = performance.now() - started;
    if (run.error) throw run.error;
    if (run.status !== 0) throw new Error(`native benchmark failed: ${run.stderr}`);
    return { ms, checksum: Number(run.stdout.trim()) };
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

function fmt(v) {
  return v >= 100 ? v.toFixed(1) : v.toFixed(3);
}

console.log("Velith matmul benchmark (2*n^3 multiply-adds per repetition)");
console.log("size  reps     Wasm ms   Wasm GFLOP/s   Native ms   Native GFLOP/s");
for (const c of cases) {
  const flops = 2 * c.n * c.n * c.n * c.reps;
  // Warm up Wasm once, then measure a second run.
  timeWasm(c.n, Math.max(1, Math.floor(c.reps / 20)));
  const wasm = timeWasm(c.n, c.reps);
  const native = timeNative(c.n, c.reps);
  if (!Number.isFinite(wasm.checksum) || !Number.isFinite(native.checksum)) {
    console.error("benchmark returned a non-finite checksum");
    process.exit(1);
  }
  const wasmG = flops / (wasm.ms / 1000) / 1e9;
  const nativeG = flops / (native.ms / 1000) / 1e9;
  console.log(
    `${String(c.n).padEnd(5)} ${String(c.reps).padEnd(8)} ${fmt(wasm.ms).padStart(8)}   ${fmt(wasmG).padStart(11)}   ${fmt(native.ms).padStart(9)}   ${fmt(nativeG).padStart(13)}`,
  );
}
