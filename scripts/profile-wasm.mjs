#!/usr/bin/env node
// Profile the three Wasm-heavy benchmarks with real runtime counters.
// Run from the repository root:
//   node scripts/profile-wasm.mjs [wordfreq] [stringjoin] [jsonparse]
// Counters come from globals maintained inside the Wasm runtime (allocations,
// allocated bytes, GC runs, string-copy bytes) and from host hooks around GC
// and string imports (GC time, host string-copy bytes).
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { performance } from "node:perf_hooks";
import { buildWasmProfiled, instantiateWasm } from "../compiler/src/driver.ts";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
process.chdir(root);
const buildDir = join(root, "benchmarks", "build");
mkdirSync(buildDir, { recursive: true });

function velithStringLiteral(text) {
  let out = '"';
  for (const ch of text) {
    if (ch === "\\") out += "\\\\";
    else if (ch === '"') out += '\\"';
    else if (ch === "\n") out += "\\n";
    else if (ch === "\r") out += "\\r";
    else if (ch === "\t") out += "\\t";
    else if (ch === "{") out += "\\{";
    else if (ch === "}") out += "\\}";
    else out += ch;
  }
  return out + '"';
}

function jsonInput() {
  const p = join(root, "benchmarks", "bench_input.json");
  try {
    return readFileSync(p, "utf8");
  } catch {
    const records = [];
    for (let i = 0; i < 1500; i++) {
      records.push({
        id: i,
        name: "user_" + (i % 97),
        score: ((i * 37) % 1000) + (i % 7) * 0.25,
        active: i % 2 === 0,
        tags: ["alpha", "beta", "g" + (i % 11)],
      });
    }
    const text = JSON.stringify(records);
    writeFileSync(p, text, "utf8");
    return text;
  }
}

function prepareJsonparseWasm() {
  const source = readFileSync(join(root, "benchmarks", "jsonparse.vel"), "utf8");
  const patched = source
    .replace(/^import std::json_file as json_file\n/m, "")
    .replace(
      /    let text = json_file::read_text\("benchmarks\/bench_input\.json"\)\.expect\("read bench_input\.json"\)/,
      `    let text = ${velithStringLiteral(jsonInput())}`,
    );
  const file = join(buildDir, "jsonparse_wasm.vel");
  writeFileSync(file, patched, "utf8");
  return file;
}

const TASKS = {
  wordfreq: () => ({ file: "benchmarks/wordfreq.vel", source: readFileSync("benchmarks/wordfreq.vel", "utf8") }),
  stringjoin: () => ({ file: "benchmarks/stringjoin.vel", source: readFileSync("benchmarks/stringjoin.vel", "utf8") }),
  jsonparse: () => {
    const file = prepareJsonparseWasm();
    return { file, source: readFileSync(file, "utf8") };
  },
};

const requested = process.argv.slice(2).filter((a) => !a.startsWith("--"));
const names = requested.length ? requested : Object.keys(TASKS);
const results = [];
for (const name of names) {
  const make = TASKS[name];
  if (!make) {
    console.error(`unknown task ${name}; choose from ${Object.keys(TASKS).join(", ")}`);
    process.exit(2);
  }
  const { file, source } = make();
  const bytes = buildWasmProfiled(file, source);
  const lines = [];
  const program = instantiateWasm(bytes, (_kind, text) => lines.push(text), { profile: true });
  const main = program.instance.exports.main;
  if (!main) throw new Error(`${name}: wasm module has no main export`);
  const t0 = performance.now();
  main();
  const runMs = performance.now() - t0;
  const exp = program.instance.exports;
  const num = (key) => Number(exp[key]?.value ?? 0n);
  const allocCount = num("__vel_profile_alloc_count");
  const allocBytes = num("__vel_profile_alloc_bytes");
  const gcRuns = num("__vel_profile_gc_runs");
  const runtimeCopyBytes = num("__vel_profile_str_copy_bytes");
  const hostCopyBytes = program.profile.hostCopyBytes;
  const mapProbes = num("__vel_profile_map_probes");
  const mapHashBytes = num("__vel_profile_map_hash_bytes");
  const mapFinds = num("__vel_profile_map_finds");
  const maxBucketCap = num("__vel_profile_max_bucket_cap");
  const memory = exp.memory;
  const r = {
    task: name,
    runMs: Number(runMs.toFixed(3)),
    allocCount,
    allocBytes,
    gcRuns,
    gcMs: Number(program.profile.gcMs.toFixed(3)),
    runtimeStringCopyBytes: runtimeCopyBytes,
    hostStringCopyBytes: hostCopyBytes,
    stringCopyBytes: runtimeCopyBytes + hostCopyBytes,
    mapProbes,
    mapHashBytes,
    mapFinds,
    maxBucketCap,
    memoryBytes: memory ? memory.buffer.byteLength : 0,
    output: lines.join("\n"),
  };
  results.push(r);
  console.log(`PROFILE ${JSON.stringify(r)}`);
}
console.log("");
console.log("task        run_ms   allocs    alloc_bytes  gc_runs  gc_ms   str_copy_bytes  memory");
for (const r of results) {
  console.log(
    `${r.task.padEnd(11)} ${r.runMs.toFixed(0).padStart(8)} ${String(r.allocCount).padStart(8)} ${String(r.allocBytes).padStart(12)} ${String(r.gcRuns).padStart(8)} ${r.gcMs.toFixed(0).padStart(7)} ${String(r.stringCopyBytes).padStart(14)} ${String(r.memoryBytes).padStart(9)}`,
  );
}
