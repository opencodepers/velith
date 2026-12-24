#!/usr/bin/env node
// Generate docs/proof-data.js from real `velith prove` output (v0.76).
// Run from the repository root: node scripts/build_proof_data.mjs
// The demo and studio pages render their "What is proven here" blocks from
// this data, so the proven/tested split is computed from checker results, not
// hand typed. scripts/check_site.mjs regenerates the same text and fails when
// docs/proof-data.js is stale.

import { spawnSync } from "node:child_process";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const defaultRoot = join(dirname(fileURLToPath(import.meta.url)), "..");

function run(root, cli, args) {
  const r = spawnSync(process.execPath, [cli, ...args], { cwd: root, encoding: "utf8" });
  if (r.status !== 0) {
    throw new Error(`velith ${args.join(" ")} failed (${r.status}):\n${r.stderr || r.stdout}`);
  }
  return r.stdout;
}

export function buildProofData(root = defaultRoot) {
  const cli = join(root, "compiler", "src", "cli.ts");

  const proveArgs = ["prove", "stdlib/mathproof.vel", "stdlib/animproof.vel", "demos/mathx.vel", "examples/animproof.vel"];
  const jsonText = run(root, cli, ["--json", ...proveArgs]);
  const checked = JSON.parse(jsonText);
  if (!checked.ok) throw new Error("prove --json did not return ok: true");
  const byName = new Map(checked.theorems.map((t) => [t.name, t]));

  const captureArgs = ["prove", "stdlib/animproof.vel", "examples/animproof.vel"];
  const captureLines = run(root, cli, ["--json", ...captureArgs]);
  const capture = JSON.parse(captureLines);
  if (!capture.ok) throw new Error("animation prove --json did not return ok: true");
  // Strip per-run millisecond timings so the generated file is reproducible and
  // scripts/check_site.mjs can fail on any real staleness.
  const stable = (line) => line.replace(/, \d+(?:\.\d+)? ms$/, "").replace(/; checker .*$/, "");
  const captureText = run(root, cli, captureArgs).trimEnd().split("\n").map(stable);
  const tideCaptureArgs = ["prove", "stdlib/animproof.vel", "demos/tide.vel"];
  const tideCapture = JSON.parse(run(root, cli, ["--json", ...tideCaptureArgs]));
  if (!tideCapture.ok) throw new Error("tide prove --json did not return ok: true");
  const tideCaptureText = run(root, cli, tideCaptureArgs).trimEnd().split("\n").map(stable);
  const studioCaptureArgs = ["prove", "stdlib/animproof.vel", "demos/studio.vel"];
  const studioCapture = JSON.parse(run(root, cli, ["--json", ...studioCaptureArgs]));
  if (!studioCapture.ok) throw new Error("studio prove --json did not return ok: true");
  const studioCaptureText = run(root, cli, studioCaptureArgs).trimEnd().split("\n").map(stable);

  // Every promise names the theorems that make it proven. A theorem missing from
  // the checker output makes the build fail instead of printing "proven".
  const promiseSpecs = [
    {
      id: "clock_monotonic",
      label: "Clock time never goes backwards in fixed-step mode",
      scope: "Nat model of anim_clock_step: time + non-negative delta; fixed_clock_advance ignores negative deltas and advances studio.vel's 1/60 s clock in whole steps.",
      theorems: ["clock_never_backwards"],
      applies: ["motion", "anim", "tide", "studio"],
    },
    {
      id: "clock_fixed_duration",
      label: "Fixed-step clock time never exceeds the clip duration",
      scope: "Nat model of anim_fixed_time = min(steps, duration_steps); Float fixed clock and looping wrap are only tested. studio.vel loops its 8 s fixed-step clock.",
      theorems: ["clock_fixed_within_duration", "clock_fixed_concrete"],
      applies: ["motion", "anim", "tide", "studio"],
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
      scope: "Running integer core fixed_scalar_num and fixed_weight in stdlib/animproof.vel, called by std::timeline fixed_scalar_sample and fixed_blend_weight and used by motion.vel, tide.vel and studio.vel for the visible camera lift, camera radius and blend weight. Proven for Nat inputs with weight <= scale (scale = weight + slack) and clamp 0..scale; negative inputs, Int overflow and Float conversion/division rounding are only tested.",
      theorems: ["fixed_scalar_lower_bound", "fixed_scalar_upper_bound", "fixed_scalar_concrete", "fixed_weight_within_range", "fixed_weight_concrete"],
      applies: ["motion", "tide", "studio"],
    },
    {
      id: "spring_end",
      label: "Spring easing at the end of its key range lands back on the key value",
      scope: "Integer spring model with displacement d*d*coeff, which is zero at t = end = scale. Float spring curve shape is only tested. studio.vel calls tl::spring for each shard's rise.",
      theorems: ["spring_lands_on_key", "spring_concrete_end"],
      applies: ["motion", "anim", "tide", "studio"],
    },
    {
      id: "blend_weight",
      label: "Blend weight stays inside 0 to 1",
      scope: "Scaled integer clamp min(raw, scale) checked at 0 and scale. Float clamp_time and shader blending are only tested. studio.vel feeds the colour knob through tl::fixed_blend_weight(raw, 1000).",
      theorems: ["min_le_right", "blend_weight_within_range", "blend_weight_concrete"],
      applies: ["motion", "anim", "tide", "studio"],
    },
    {
      id: "latch_once",
      label: "A latch fires at most once per pass and stays on afterwards",
      scope: "Nat latch states 0/1 and fire counter model; scan of real event lists is only tested. studio.vel watches the spark event at 1.8 s.",
      theorems: ["latch_stays_on", "latch_state_cases", "latch_fires_at_most_once", "latch_fires_concrete"],
      applies: ["motion", "anim", "tide", "studio"],
    },
    {
      id: "sample_split",
      label: "The same elapsed time gives the same sample count at any delta split",
      scope: "Proven for whole-step counts (order and grouping) and five concrete fractional splits of 10 ticks at step 4; arbitrary fractional splits are only tested. studio.vel advances its fixed-step clock by whole 1/60 s steps.",
      theorems: ["samples_split_concrete", "samples_split_order", "samples_split_grouping"],
      applies: ["motion", "anim", "tide", "studio"],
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
      text: "The compiled Float timeline functions (clock_advance, fixed_clock_advance, sample_scalar_keys, spring, blend_samples, latch_update_event, latch_update_loop) and the running fixed-point wrappers fixed_scalar_sample / fixed_blend_weight are compared with reference models on 300 random samples on C and Wasm. studio.vel runs these compiled Float functions each frame.",
      source: "compiler/tests/v074.test.ts",
    },
    {
      text: "Float division rounding and conversion in fixed_scalar_sample, negative raw weights clamped to 0, and Int overflow in fixed_scalar_num; the kernel proofs cover Nat inputs with weight <= scale only.",
      source: "compiler/tests/v074.test.ts",
    },
    {
      text: "WebGL rendering, real-browser checks for blend, latch, fixed-step pixels and frame timing in headless Chromium with SwiftShader, and the camera Bezier path keys are only tested.",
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
  return {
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
      theorems: capture.theorems.length,
      steps: capture.theorems.reduce((n, t) => n + t.steps, 0),
      lines: captureText,
      summary: captureText[captureText.length - 1],
    },
    tideCapture: {
      command: `node compiler/src/cli.ts prove ${tideCaptureArgs.slice(1).join(" ")}`,
      theorems: tideCapture.theorems.length,
      steps: tideCapture.theorems.reduce((n, t) => n + t.steps, 0),
      lines: tideCaptureText,
      summary: tideCaptureText[tideCaptureText.length - 1],
    },
    studioCapture: {
      command: `node compiler/src/cli.ts prove ${studioCaptureArgs.slice(1).join(" ")}`,
      theorems: studioCapture.theorems.length,
      steps: studioCapture.theorems.reduce((n, t) => n + t.steps, 0),
      lines: studioCaptureText,
      summary: studioCaptureText[studioCaptureText.length - 1],
    },
  };
}

export function proofDataJs(data) {
  return (
    "// Generated by scripts/build_proof_data.mjs from real `velith prove` output. Do not edit.\n" +
    "// Run from the repository root: node scripts/build_proof_data.mjs\n" +
    "window.VELITH_PROOF_DATA = " +
    JSON.stringify(data, null, 2) +
    ";\n"
  );
}

function main() {
  const data = buildProofData(defaultRoot);
  writeFileSync(join(defaultRoot, "docs", "proof-data.js"), proofDataJs(data), "utf8");
  console.log(
    `wrote docs/proof-data.js: ${data.totals.theorems} theorem(s), ${data.totals.steps} step(s); ` +
      `${data.promises.length} proven promises; ${data.animation.theorems} animation theorem(s) in capture`,
  );
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main();
}
