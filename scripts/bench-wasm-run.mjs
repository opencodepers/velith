#!/usr/bin/env node
// Run one Velith benchmark Wasm module in Node's WebAssembly engine and measure
// only the call to main(). Compile/instantiate and Node startup are outside the
// timed region; scripts/bench.mjs labels this separately from native wall time.
import { readFileSync } from "node:fs";
import { performance } from "node:perf_hooks";
import { instantiateWasm } from "../compiler/src/driver.ts";

const file = process.argv[2];
if (!file) {
  console.error("usage: node scripts/bench-wasm-run.mjs <file.wasm>");
  process.exit(2);
}
const bytes = readFileSync(file);
const lines = [];
const instantiateStart = performance.now();
const program = instantiateWasm(bytes, (_kind, text) => lines.push(text));
const instantiateMs = performance.now() - instantiateStart;
const main = program.instance.exports.main;
if (!main) {
  console.error("wasm module has no main export");
  process.exit(1);
}
const runStart = performance.now();
main();
const runMs = performance.now() - runStart;
const memory = program.instance.exports.memory;
const memoryBytes = memory ? memory.buffer.byteLength : 0;
console.log(lines.join("\n"));
console.error(
  `BENCH_WASM run_ms=${runMs.toFixed(3)} instantiate_ms=${instantiateMs.toFixed(3)} memory_bytes=${memoryBytes}`,
);
