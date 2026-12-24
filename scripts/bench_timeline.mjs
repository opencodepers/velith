#!/usr/bin/env node
// Timeline sampling benchmark runner (v0.71).
// Builds benchmarks/timeline.vel for native and Wasm, runs the per-object
// sample_track path and the batched sample_track_batch path for the same
// phase-shifted instance times, and reports medians. All three runs of the
// same target must print the same sample checksum.
//
// Usage: node scripts/bench_timeline.mjs [--runs 5]
import { spawnSync } from "node:child_process";
import { mkdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const buildDir = join(root, "benchmarks", "build");
mkdirSync(buildDir, { recursive: true });
const args = process.argv.slice(2);
let runs = 5;
for (let i = 0; i < args.length; i++) {
  if (args[i] === "--runs" && args[i + 1]) runs = Math.max(1, parseInt(args[++i], 10) || 5);
}

function median(values) {
  const s = [...values].sort((a, b) => a - b);
  const mid = Math.floor(s.length / 2);
  return s.length % 2 ? s[mid] : (s[mid - 1] + s[mid]) / 2;
}
const round = (n, d = 2) => Number(n.toFixed(d));

function parseLine(line) {
  const m = String(line || "").trim().match(
    /^timeline count=(\d+) reps=(\d+) samples=(\d+) single_ms=(\d+) batch_ms=(\d+) single_sum_diff=([0-9.eE+-]+) warm_single=([0-9.eE+-]+) warm_batch=([0-9.eE+-]+)$/
  );
  if (!m) return null;
  const warmSingle = Number(m[7]);
  const warmBatch = Number(m[8]);
  return {
    count: Number(m[1]),
    reps: Number(m[2]),
    samples: Number(m[3]),
    singleMs: Number(m[4]),
    batchMs: Number(m[5]),
    sumDiff: Number(m[6]),
    warmDiff: Math.abs(warmSingle - warmBatch),
  };
}

const nativeOut = join(buildDir, "timeline_vel");
const b = spawnSync("node", ["compiler/src/cli.ts", "build", "benchmarks/timeline.vel", "-o", nativeOut], { cwd: root, encoding: "utf8" });
if (b.status !== 0) throw new Error("native build failed:\n" + (b.stdout || "") + (b.stderr || ""));

const wasmOut = join(buildDir, "timeline.wasm");
const wb = spawnSync("node", ["compiler/src/cli.ts", "build", "--target", "wasm", "benchmarks/timeline.vel", "-o", wasmOut], { cwd: root, encoding: "utf8" });
if (wb.status !== 0) throw new Error("wasm build failed:\n" + (wb.stdout || "") + (wb.stderr || ""));

function runNative() {
  const r = spawnSync(nativeOut, [], { cwd: root, encoding: "utf8" });
  if (r.status !== 0) throw new Error("native run failed: " + (r.stderr || r.stdout));
  return parseLine(r.stdout.trim().split(/\r?\n/).pop());
}
function runWasm() {
  const r = spawnSync("node", ["scripts/bench-wasm-run.mjs", wasmOut], { cwd: root, encoding: "utf8" });
  if (r.status !== 0) throw new Error("wasm run failed: " + (r.stderr || r.stdout));
  return parseLine((r.stdout || "").trim().split(/\r?\n/).pop());
}

const native = [];
for (let i = 0; i < runs; i++) native.push(runNative());
const wasm = [runWasm()];
const first = native[0];
if (!first) throw new Error("could not parse benchmark output");
for (const r of [...native, ...wasm]) {
  if (!r) throw new Error("could not parse benchmark output");
  if (r.count !== first.count || r.reps !== first.reps || r.samples !== first.samples) throw new Error("benchmark shape changed between runs");
  if (r.sumDiff > 0.001 || r.warmDiff > 0.001) throw new Error("single and batch checksums differ: " + JSON.stringify(r));
}

const nativeSummary = {
  runs: native.length,
  singleMsMedian: median(native.map((r) => r.singleMs)),
  batchMsMedian: median(native.map((r) => r.batchMs)),
  singleRuns: native.map((r) => r.singleMs),
  batchRuns: native.map((r) => r.batchMs),
};
nativeSummary.speedup = round(nativeSummary.singleMsMedian / nativeSummary.batchMsMedian, 2);
nativeSummary.samplesPerMsSingle = Math.round(first.samples / nativeSummary.singleMsMedian);
nativeSummary.samplesPerMsBatch = Math.round(first.samples / nativeSummary.batchMsMedian);

const w = wasm[0];
const wasmSummary = {
  runs: 1,
  singleMs: w.singleMs,
  batchMs: w.batchMs,
  speedup: w.batchMs > 0 ? round(w.singleMs / w.batchMs, 2) : null,
  samplesPerMsSingle: w.singleMs > 0 ? Math.round(w.samples / w.singleMs) : null,
  samplesPerMsBatch: w.batchMs > 0 ? Math.round(w.samples / w.batchMs) : null,
};

const result = {
  benchmark: "timeline sampling: per-object sample_track vs batched sample_track_batch",
  source: "benchmarks/timeline.vel",
  instances: first.count,
  reps: first.reps,
  samples: first.samples,
  note: "In-process wall time from std::time::now_ms over all reps. The two paths do the same checksum sum; results differ between runs and machines. This measures sampling only, not GPU upload or rendering.",
  native: nativeSummary,
  wasm: wasmSummary,
};
console.log(JSON.stringify(result, null, 2));
