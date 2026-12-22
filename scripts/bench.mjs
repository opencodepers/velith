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

function buildWasm(id) {
  const out = join(buildDir, `${id}.wasm`);
  const t0 = performance.now();
  const r = spawnSync("node", ["compiler/src/cli.ts", "build", "--target", "wasm", `benchmarks/${id}.vel`, "-o", out], { cwd: root, encoding: "utf8" });
  const buildMs = performance.now() - t0;
  if (r.status !== 0) return { error: (r.stderr || r.stdout || "wasm build failed").trim().split("\n")[0] };
  return { file: out, buildMs, bytes: statSync(out).size };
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
    wasm = { status: "built", buildMs: round(wasmBuild.buildMs, 1), bytes: wasmBuild.bytes };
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
    `V/C ${entry.ratios.velithVsC}x V/Node ${entry.ratios.velithVsNode}x | wasm ${wasm.status} build ${wasm.buildMs ?? "-"} ms ${wasm.bytes ?? "-"} B`
  );
}

const data = {
  generated: new Date().toISOString().slice(0, 10),
  disclaimer: "These are numbers from one machine, measured once for this page. They are not a general claim about Velith, C or Node.js performance.",
  machine,
  flags,
  methods: {
    runs: RUNS,
    runtime: "Median of 3 wall-clock runs of the whole process, measured by benchmarks/runner.c with CLOCK_MONOTONIC around fork/exec. Native runtimes include process startup (about 1-2 ms for a small native binary; Node.js startup is about 35-45 ms).",
    memory: "Peak RSS of the whole child process (ru_maxrss, KiB) from wait4 in benchmarks/runner.c; median of 3 runs. Native numbers include the runner's small fork baseline (about 1.5 MB). For Node.js this includes the V8 runtime baseline.",
    build: "One clean build per program measured with performance.now around the build command; the Velith time includes Node compiler startup plus the driver's gcc invocation. Node.js has no build step. The JSON document generation in benchmarks/bench_input.json is outside the timed run.",
    wasm: "Separate from the native comparison and not mixed into it. Each Velith benchmark is also compiled to WebAssembly with the same compiler; the table reports that build time and the module size only. Wasm runtime and memory are not measured on this page. Earlier trial runs of the Map and JSON programs in the Wasm loader were much slower than native, so no Wasm runtime claim is made here.",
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
