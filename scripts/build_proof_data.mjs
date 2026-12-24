#!/usr/bin/env node
// Generate docs/proof-data.js from real `velith prove` output (v0.75).
// Run from the repository root: node scripts/build_proof_data.mjs
// The demo pages render their "What is proven here" blocks from this data,
// so the proven/tested split is computed from checker results, not hand typed.

import { spawnSync } from "node:child_process";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const cli = join(root, "compiler", "src", "cli.ts");

function run(args) {
  const r = spawnSync(process.execPath, [cli, ...args], { cwd: root, encoding: "utf8" });
  if (r.status !== 0) {
    throw new Error(`velith ${args.join(" ")} failed (${r.status}):\n${r.stderr || r.stdout}`);
  }
  return r.stdout;
}

const proveArgs = ["prove", "stdlib/mathproof.vel", "stdlib/animproof.vel", "demos/mathx.vel", "examples/animproof.vel"];
const jsonText = run(["--json", ...proveArgs]);
const checked = JSON.parse(jsonText);
if (!checked.ok) throw new Error("prove --json did not return ok: true");
const byName = new Map(checked.theorems.map((t) => [t.name, t]));

const captureArgs = ["prove", "stdlib/animproof.vel", "examples/animproof.vel"];
const captureLines = run(["--json", ...captureArgs]);
const capture = JSON.parse(captureLines);
if (!capture.ok) throw new Error("animation prove --json did not return ok: true");
const captureText = run(captureArgs).trimEnd().split("\n");
const tideCaptureArgs = ["prove", "stdlib/animproof.vel", "demos/tide.vel"];
const tideCapture = JSON.parse(run(["--json", ...tideCaptureArgs]));
if (!tideCapture.ok) throw new Error("tide prove --json did not return ok: true");
const tideCaptureText = run(tideCaptureArgs).trimEnd().split("\n");

// Every promise names the theorems that make it proven. A theorem missing from
// the checker output makes the build fail instead of printing "proven".
const promiseSpecs = [
  {
    id: "clock_monotonic",
    label: "Clock time never goes backwards in fixed-step mode",
    scope: "Nat model of anim_clock_step: time + non-negative delta; fixed_clock_advance ignores negative deltas.",
    theorems: ["clock_never_backwards"],
    applies: ["motion", "anim", "tide"],
  },
  {
    id: "clock_fixed_duration",
    label: "Fixed-step clock time never exceeds the clip duration",
    scope: "Nat model of anim_fixed_time = min(steps, duration_steps); Float fixed clock and looping wrap are only tested.",
    theorems: ["clock_fixed_within_duration", "clock_fixed_concrete"],
    applies: ["motion", "anim", "tide"],
  },
  {
    id: "scalar_bounds",
    label: "Sampled scalar stays inside the min and max of its key values for non-overshooting easings",
    scope: "Nat model of the scaled integer sample: range check is scale = weight + slack, so 0 <= weight <= scale. The running fixed-point integer core is covered by fixed_sampler_bounds; Float key sampling is only tested.",
    theorems: ["scalar_lower_bound", "scalar_upper_bound", "scalar_concrete"],
    applies: ["motion", "anim", "tide"],
  },
  {
    id: "fixed_sampler_bounds",
    label: "The running fixed-point sampler stays inside its key bounds and clamps weight in range",
    scope: "Running integer core fixed_scalar_num and fixed_weight in stdlib/animproof.vel, called by std::timeline fixed_scalar_sample and fixed_blend_weight and used by motion.vel and tide.vel for the visible camera lift and camera radius. Proven for Nat inputs with weight <= scale (scale = weight + slack) and clamp 0..scale; negative inputs, Int overflow and Float conversion/division rounding are only tested.",
    theorems: ["fixed_scalar_lower_bound", "fixed_scalar_upper_bound", "fixed_scalar_concrete", "fixed_weight_within_range", "fixed_weight_concrete"],
    applies: ["motion", "tide"],
  },
  {
    id: "spring_end",
    label: "Spring easing at the end of its key range lands back on the key value",
    scope: "Integer spring model with displacement d*d*coeff, which is zero at t = end = scale. Float spring curve shape is only tested.",
    theorems: ["spring_lands_on_key", "spring_concrete_end"],
    applies: ["motion", "anim", "tide"],
  },
  {
    id: "blend_weight",
    label: "Blend weight stays inside 0 to 1",
    scope: "Scaled integer clamp min(raw, scale) checked at 0 and scale. Float clamp_time and shader blending are only tested.",
    theorems: ["min_le_right", "blend_weight_within_range", "blend_weight_concrete"],
    applies: ["motion", "anim", "tide"],
  },
  {
    id: "latch_once",
    label: "A latch fires at most once per pass and stays on afterwards",
    scope: "Nat latch states 0/1 and fire counter model; scan of real event lists is only tested.",
    theorems: ["latch_stays_on", "latch_state_cases", "latch_fires_at_most_once", "latch_fires_concrete"],
    applies: ["motion", "anim", "tide"],
  },
  {
    id: "sample_split",
    label: "The same elapsed time gives the same sample count at any delta split",
    scope: "Proven for whole-step counts (order and grouping) and five concrete fractional splits of 10 ticks at step 4; arbitrary fractional splits are only tested.",
    theorems: ["samples_split_concrete", "samples_split_order", "samples_split_grouping"],
    applies: ["motion", "anim", "tide"],
  },
];

const promises = promiseSpecs.map((spec) => {
  const found = spec.theorems.map((name) => {
    const t = byName.get(name);
    if (!t) throw new Error(`promise ${spec.id} refers to missing theorem ${name}`);
    return { name: t.name, about: t.about, file: t.file, line: t.line, steps: t.steps };
  });
  return {
    id: spec.id,
    label: spec.label,
    scope: spec.scope,
    status: "proven",
    applies: spec.applies,
    steps: found.reduce((n, t) => n + t.steps, 0),
    theorems: found,
  };
});

const testedOnly = [
  {
    text: "The compiled Float timeline functions (clock_advance, fixed_clock_advance, sample_scalar_keys, spring, blend_samples, latch_update_event, latch_update_loop) and the running fixed-point wrappers fixed_scalar_sample / fixed_blend_weight are compared with reference models on 300 random samples on C and Wasm.",
    source: "compiler/tests/v074.test.ts",
  },
  {
    text: "Float division rounding and conversion in fixed_scalar_sample, negative raw weights clamped to 0, and Int overflow in fixed_scalar_num; the kernel proofs cover Nat inputs with weight <= scale only.",
    source: "compiler/tests/v074.test.ts",
  },
  {
    text: "WebGL rendering and real-browser checks for blend, latch, fixed-step pixels and frame timing in headless Chromium with SwiftShader.",
    source: "tools/webgl-check.mjs",
  },
  {
    text: "WebGL pixels, loop seams after crossfades, arbitrary fractional delta splits and real hardware GPU speed are only tested or unmeasured; Int overflow, negative Int inputs and Float rounding are outside the Nat proof universe.",
    source: "docs/spec/38-proofs.md",
  },
];
for (const item of testedOnly) {
  if (!existsSync(join(root, item.source))) throw new Error(`tested-only source missing: ${item.source}`);
}

const kernelLineCount = readFileSync(join(root, checked.kernel), "utf8").split("\n").length - 1;
const data = {
  generatedBy: "scripts/build_proof_data.mjs",
  command: `node compiler/src/cli.ts prove ${proveArgs.slice(1).join(" ")}`,
  kernel: checked.kernel,
  kernelLines: kernelLineCount,
  totals: {
    theorems: checked.theorems.length,
    steps: checked.theorems.reduce((n, t) => n + t.steps, 0),
  },
  animation: {
    theorems: capture.theorems.length,
    steps: capture.theorems.reduce((n, t) => n + t.steps, 0),
  },
  files: [...new Set(checked.theorems.map((t) => t.file))].map((file) => {
    const ts = checked.theorems.filter((t) => t.file === file);
    return { file, theorems: ts.length, steps: ts.reduce((n, t) => n + t.steps, 0) };
  }),
  theorems: checked.theorems.map((t) => ({
    name: t.name,
    about: t.about,
    file: t.file,
    line: t.line,
    steps: t.steps,
  })),
  promises,
  testedOnly,
  capture: {
    command: `node compiler/src/cli.ts prove ${captureArgs.slice(1).join(" ")}`,
    lines: captureText,
    summary: captureText[captureText.length - 1],
  },
  tideCapture: {
    command: `node compiler/src/cli.ts prove ${tideCaptureArgs.slice(1).join(" ")}`,
    lines: tideCaptureText,
    summary: tideCaptureText[tideCaptureText.length - 1],
  },
};

const out = join(root, "docs", "proof-data.js");
writeFileSync(
  out,
  "// Generated by scripts/build_proof_data.mjs from real `velith prove` output. Do not edit.\n" +
    "// Run from the repository root: node scripts/build_proof_data.mjs\n" +
    "window.VELITH_PROOF_DATA = " +
    JSON.stringify(data, null, 2) +
    ";\n",
  "utf8",
);
console.log(
  `wrote docs/proof-data.js: ${data.totals.theorems} theorem(s), ${data.totals.steps} step(s); ` +
    `${data.promises.length} proven promises; ${data.animation.theorems} animation theorem(s) in capture`,
);
