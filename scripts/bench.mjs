#!/usr/bin/env node
// Honest one-machine benchmarks for Velith native, gcc -O2 C and Node.js.
// Run from the repository root after building the compiler:
//   node scripts/bench.mjs
// Output: docs/benchmarks-data.js and a summary on stdout.
// Every run is verified: all three implementations must print the same output.

import { execFileSync, spawnSync } from "node:child_process";
import { mkdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { cpus, totalmem } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { performance } from "node:perf_hooks";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const buildDir = join(root, "benchmarks", "build");
mkdirSync(buildDir, { recursive: true });

const C_FLAGS = ["-O2", "-std=c99", "-fwrapv"];
const TASKS = [
  {
    id: "matmul",
    title: "Matrix multiply",
    work: "320x320 Float matrices, i-j-k dot products, 3 passes",
    desc: "Dense float matrix multiplication with the same loop order in each language.",
  },
  {
    id: "wordfreq",
    title: "Map-heavy word frequency",
    work: "3,000,000 tokens over a 4,096-word vocabulary, 3 passes of 1,000,000",
    desc: "Builds a string key per token and counts it in a hash map (Velith Map, JS Map, C open-addressing table).",
  },
  {
    id: "stringjoin",
    title: "String build and join",
    work: "600,000 short strings (200,000 per pass, 3 passes), joined with commas",
    desc: "Builds item-<i> strings into a list/array/buffer and joins the whole result.",
  },
  {
    id: "listsort",
    title: "List sort",
    work: "60,000 generated Ints (20,000 per pass, 3 passes)",
    desc: "Sorts pseudo-random 31-bit integers with each language's standard list sort (Velith sort, C qsort, JS Array.sort).",
  },
  {
    id: "fib",
    title: "Recursion: Fibonacci",
    work: "fib(38), called 3 times (about 189,000,000 recursive calls)",
    desc: "Naive double recursion; measures call and return overhead.",
  },
  {
    id: "pixelfill",
    title: "Pixel fill and 2x blit",
    work: "320x180 RGBA source frame filled and nearest-scaled into a 640x360 buffer, 12 passes",
    desc: "Fills every source pixel with a deterministic RGBA value, then blits the whole frame into a larger buffer with 2x nearest-neighbour scaling and checksums every destination pixel. Same byte buffer sizes as a small canvas frame; no browser canvas API is timed.",
  },
  {
    id: "particles",
    title: "Particle update loop",
    work: "12,000 particles (x, y, vx, vy), 60 steps per pass, 3 passes",
    desc: "Updates position and velocity for 12,000 particles with a simple attractor field and 640x360 wrapping, and checksums positions each step. All three versions preallocate flat arrays/lists and update every particle in place with element assignment; the Velith lists are not rebuilt with push per frame.",
  },
  {
    id: "jsonparse",
    title: "JSON parse",
    work: "1,500-record generated JSON document (about 130 KB), parsed 3 times",
    desc: "Parses the same generated file and checksums id, score, name length, active flag and tags length. Node uses JSON.parse and Velith uses std::json; C uses a compact hand-written streaming parser for this document.",
  },
];

// Deterministic JSON input shared by all three implementations.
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
const jsonPath = join(root, "benchmarks", "bench_input.json");
writeFileSync(jsonPath, JSON.stringify(records), "utf8");

function cmdVersion(cmd, args) {
  const r = spawnSync(cmd, args, { encoding: "utf8" });
  if (r.status !== 0) return "unavailable";
  return (r.stdout || r.stderr || "").trim().split("\n")[0];
}

function osPrettyName() {
  try {
    const m = readFileSync("/etc/os-release", "utf8").match(/^PRETTY_NAME="(.*)"$/m);
    return m ? m[1] : "Linux";
  } catch (e) {
    return "Linux";
  }
}

// Measure one child process: wall time in ms including child startup, and peak RSS in KiB.
// The small C runner (benchmarks/runner.c) keeps the fork baseline near 1.5 MB.
const runnerBin = join(buildDir, "runner");
function buildRunner() {
  const r = spawnSync("gcc", ["-O2", "-std=c99", "benchmarks/runner.c", "-o", runnerBin], { cwd: root, encoding: "utf8" });
  if (r.status !== 0) throw new Error(`runner build failed: ${r.stderr || r.stdout}`);
}
function runMeasured(cmd) {
  const r = spawnSync(runnerBin, cmd, { cwd: root, encoding: "utf8", maxBuffer: 16 * 1024 * 1024 });
  if (r.status !== 0) throw new Error(`benchmark failed for ${cmd.join(" ")}: ${r.stderr || r.stdout}`);
  const m = (r.stderr || "").match(/BENCH_STATS wall_ms=([0-9.]+) rss_kb=(\d+) rc=(\d+)/);
  if (!m) throw new Error(`measurement runner printed no stats for ${cmd.join(" ")}: ${r.stderr}`);
  if (m[3] !== "0") throw new Error(`${cmd.join(" ")} exited ${m[3]}: ${r.stderr || r.stdout}`);
  return { wallMs: Number(m[1]), rssKb: Number(m[2]), out: (r.stdout || "").trim() };
}

function median(values) {
  const s = [...values].sort((a, b) => a - b);
  const mid = Math.floor(s.length / 2);
  return s.length % 2 ? s[mid] : (s[mid - 1] + s[mid]) / 2;
}

const round = (n, digits) => Number(n.toFixed(digits));

function buildVelith(id) {
  const out = join(buildDir, `${id}_vel`);
  const t0 = performance.now();
  const r = spawnSync("node", ["compiler/src/cli.ts", "build", `benchmarks/${id}.vel`, "-o", out], { cwd: root, encoding: "utf8" });
  const buildMs = performance.now() - t0;
  if (r.status !== 0) throw new Error(`Velith build failed for ${id}:\n${r.stdout}\n${r.stderr}`);
  return { bin: out, buildMs };
}

function buildC(id) {
  const out = join(buildDir, `${id}_c`);
  const t0 = performance.now();
  const r = spawnSync("gcc", [...C_FLAGS, `benchmarks/${id}.c`, "-o", out], { cwd: root, encoding: "utf8" });
  const buildMs = performance.now() - t0;
  if (r.status !== 0) throw new Error(`gcc build failed for ${id}:\n${r.stdout}\n${r.stderr}`);
  return { bin: out, buildMs };
}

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

// Wasm has no filesystem. For jsonparse, build a Wasm variant of the same
// program with the same bench_input.json bytes embedded as a string literal,
// and without the native-only std::json_file import. The parser work and the
// parsed document are identical; only the input loading differs.
function prepareJsonparseWasm() {
  const source = readFileSync(join(root, "benchmarks", "jsonparse.vel"), "utf8");
  const input = readFileSync(jsonPath, "utf8");
  const patched = source
    .replace(/^import std::json_file as json_file\n/m, "")
    .replace(
      /    let text = json_file::read_text\("benchmarks\/bench_input\.json"\)\.expect\("read bench_input\.json"\)/,
      `    let text = ${velithStringLiteral(input)}`
    );
  const file = join(buildDir, "jsonparse_wasm.vel");
  writeFileSync(file, patched, "utf8");
  return { file, label: "benchmarks/jsonparse.vel with bench_input.json embedded; native-only std::json_file removed because Wasm has no filesystem" };
}

function buildWasm(id) {
  const out = join(buildDir, `${id}.wasm`);
  let source = `benchmarks/${id}.vel`;
  let variant = null;
  if (id === "jsonparse") {
    const prepared = prepareJsonparseWasm();
    source = prepared.file;
    variant = prepared.label;
  }
  const t0 = performance.now();
  const r = spawnSync("node", ["compiler/src/cli.ts", "build", "--target", "wasm", source, "-o", out], { cwd: root, encoding: "utf8" });
  const buildMs = performance.now() - t0;
  if (r.status !== 0) return { error: (r.stderr || r.stdout || "wasm build failed").trim().split("\n")[0] };
  return { file: out, buildMs, bytes: statSync(out).size, variant };
}

function runWasmMeasured(file) {
  const r = spawnSync("node", ["scripts/bench-wasm-run.mjs", file], { cwd: root, encoding: "utf8", maxBuffer: 16 * 1024 * 1024 });
  if (r.status !== 0) throw new Error(`Wasm benchmark failed for ${file}: ${r.stderr || r.stdout}`);
  const m = (r.stderr || "").match(/BENCH_WASM run_ms=([0-9.]+) instantiate_ms=([0-9.]+) memory_bytes=(\d+)/);
  if (!m) throw new Error(`Wasm runner printed no stats for ${file}: ${r.stderr}`);
  return { runMs: Number(m[1]), instantiateMs: Number(m[2]), memoryBytes: Number(m[3]), out: (r.stdout || "").trim() };
}

const machine = {
  cpu: (cpus()[0] && cpus()[0].model) || "unknown",
  cores: cpus().length,
  memoryGiB: round(totalmem() / (1024 ** 3), 2),
  os: osPrettyName(),
  gcc: cmdVersion("gcc", ["--version"]),
  node: process.version,
  velith: JSON.parse(readFileSync(join(root, "compiler", "package.json"), "utf8")).version,
};
const flags = {
  velithNative: `velith build <file>.vel -o <bin> (driver C flags: ${C_FLAGS.join(" ")})`,
  c: `gcc ${C_FLAGS.join(" ")} <file>.c -o <bin>`,
  node: "node <file>.js (no flags)",
  wasm: "velith build --target wasm <file>.vel -o <file>.wasm",
};

buildRunner();
const RUNS = 3;
const WASM_RUNS = 1;
const tasks = [];
console.log(`Benchmarks on ${machine.cpu} (${machine.cores} online CPU(s)), ${machine.memoryGiB} GiB RAM, ${machine.os}`);
console.log(`gcc: ${machine.gcc} | node: ${machine.node} | velith ${machine.velith}`);
console.log("");

for (const task of TASKS) {
  const vBuild = buildVelith(task.id);
  const cBuild = buildC(task.id);
  const outV = [], outC = [], outJ = [];
  const timesV = [], timesC = [], timesJ = [];
  const rssV = [], rssC = [], rssJ = [];
  for (let i = 0; i < RUNS; i++) {
    const rv = runMeasured([vBuild.bin]);
    outV.push(rv.out); timesV.push(rv.wallMs); rssV.push(rv.rssKb);
    const rc = runMeasured([cBuild.bin]);
    outC.push(rc.out); timesC.push(rc.wallMs); rssC.push(rc.rssKb);
    const rj = runMeasured(["node", `benchmarks/${task.id}.js`]);
    outJ.push(rj.out); timesJ.push(rj.wallMs); rssJ.push(rj.rssKb);
  }
  const output = outV[0];
  if (!output) throw new Error(`${task.id}: Velith printed no output`);
  if (outV.some((o) => o !== output) || outC.some((o) => o !== output) || outJ.some((o) => o !== output)) {
    throw new Error(`${task.id}: outputs differ\nVelith: ${outV.join(" | ")}\nC: ${outC.join(" | ")}\nNode: ${outJ.join(" | ")}`);
  }
  const velMs = median(timesV);
  const cMs = median(timesC);
  const nodeMs = median(timesJ);
  const wasmBuild = buildWasm(task.id);
  let wasm = null;
  if (wasmBuild.error) {
    wasm = { status: "build failed", error: wasmBuild.error, buildMs: null, bytes: null };
  } else {
    const wasmTimes = [];
    const wasmInst = [];
    const wasmMem = [];
    const wasmOut = [];
    for (let i = 0; i < WASM_RUNS; i++) {
      const rw = runWasmMeasured(wasmBuild.file);
      wasmTimes.push(rw.runMs);
      wasmInst.push(rw.instantiateMs);
      wasmMem.push(rw.memoryBytes);
      wasmOut.push(rw.out);
    }
    if (wasmOut.some((o) => o !== output)) {
      throw new Error(`${task.id}: Wasm output differs\nNative: ${output}\nWasm: ${wasmOut.join(" | ")}`);
    }
    wasm = {
      status: "built",
      ran: true,
      buildMs: round(wasmBuild.buildMs, 1),
      bytes: wasmBuild.bytes,
      runMs: round(median(wasmTimes), 2),
      instantiateMs: round(median(wasmInst), 2),
      memoryBytes: Math.round(median(wasmMem)),
      runs: wasmTimes.map((n) => round(n, 2)),
      runsInstantiateMs: wasmInst.map((n) => round(n, 2)),
      variant: wasmBuild.variant,
    };
  }
  const entry = {
    id: task.id,
    title: task.title,
    work: task.work,
    desc: task.desc,
    output,
    native: {
      velith: {
        buildMs: round(vBuild.buildMs, 1),
        runMs: round(velMs, 2),
        rssKb: Math.round(median(rssV)),
        runs: timesV.map((n) => round(n, 2)),
        runsRssKb: rssV,
      },
      c: {
        buildMs: round(cBuild.buildMs, 1),
        runMs: round(cMs, 2),
        rssKb: Math.round(median(rssC)),
        runs: timesC.map((n) => round(n, 2)),
        runsRssKb: rssC,
      },
      node: {
        buildMs: null,
        runMs: round(nodeMs, 2),
        rssKb: Math.round(median(rssJ)),
        runs: timesJ.map((n) => round(n, 2)),
        runsRssKb: rssJ,
      },
    },
    ratios: {
      velithVsC: round(velMs / cMs, 2),
      velithVsNode: round(velMs / nodeMs, 2),
    },
    wasm,
  };
  tasks.push(entry);
  console.log(
    `${task.id.padEnd(10)} Velith ${entry.native.velith.runMs.toFixed(2).padStart(7)} ms (build ${String(entry.native.velith.buildMs).padStart(5)} ms, ${entry.native.velith.rssKb} KB) | ` +
    `C ${entry.native.c.runMs.toFixed(2).padStart(7)} ms (build ${String(entry.native.c.buildMs).padStart(5)} ms, ${entry.native.c.rssKb} KB) | ` +
    `Node ${entry.native.node.runMs.toFixed(2).padStart(7)} ms (${entry.native.node.rssKb} KB) | ` +
    `V/C ${entry.ratios.velithVsC}x V/Node ${entry.ratios.velithVsNode}x | wasm ${wasm.status} build ${wasm.buildMs ?? "-"} ms ${wasm.bytes ?? "-"} B${wasm.runMs !== undefined ? ` run ${wasm.runMs.toFixed(2)} ms` : ""}`
  );
}

const data = {
  generated: new Date().toISOString().slice(0, 10),
  disclaimer: "These are numbers from one machine, measured once for this page. They are not a general claim about Velith, C or Node.js performance.",
  machine,
  flags,
  methods: {
    runs: RUNS,
    wasmRuns: WASM_RUNS,
    runtime: "Median of 3 wall-clock runs of the whole process, measured by benchmarks/runner.c with CLOCK_MONOTONIC around fork/exec. Native runtimes include process startup (about 1-2 ms for a small native binary; Node.js startup is about 35-45 ms).",
    memory: "Peak RSS of the whole child process (ru_maxrss, KiB) from wait4 in benchmarks/runner.c; median of 3 runs. Native numbers include the runner's small fork baseline (about 1.5 MB). For Node.js this includes the V8 runtime baseline.",
    build: "One clean build per program measured with performance.now around the build command; the Velith time includes Node compiler startup plus the driver's gcc invocation. Node.js has no build step. The JSON document generation in benchmarks/bench_input.json is outside the timed run.",
    wasm: "Separate from the native comparison and not mixed into it. Each Velith benchmark is compiled to WebAssembly with the same compiler and run once in Node's WebAssembly engine via scripts/bench-wasm-run.mjs. The reported Wasm run time is one timed run of main() after module compile and instantiate; it excludes Node.js startup (about 40-60 ms) and module instantiation (reported separately), while native run times include process startup. Wasm memory is the final size of the module's linear memory after main(), not peak RSS. For jsonparse, the Wasm build embeds the same bench_input.json bytes as a string literal instead of calling native-only std::json_file; the parser work is the same.",
  },
  tasks,
};
writeFileSync(
  join(root, "docs", "benchmarks-data.js"),
  "// Generated by scripts/bench.mjs. Do not edit by hand.\nwindow.VELITH_BENCH = " + JSON.stringify(data, null, 2) + ";\n",
  "utf8"
);
console.log("");
console.log("built docs/benchmarks-data.js");
