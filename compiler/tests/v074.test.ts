import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import {
  mkdtempSync,
  readFileSync,
  rmSync,
  existsSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { runVelith, runVelithWasm } from "./helpers.ts";
import { provePaths } from "../src/proof.ts";

const root = fileURLToPath(new URL("../../", import.meta.url));
const read = (p: string) => readFileSync(join(root, p), "utf8");
const cli = join(root, "compiler/src/cli.ts");

function runProve(args: string[]) {
  return spawnSync(process.execPath, [cli, "prove", ...args], {
    cwd: join(root, "compiler"),
    encoding: "utf8",
  });
}

function runExplain(args: string[]) {
  return spawnSync(process.execPath, [cli, "explain", ...args], {
    cwd: join(root, "compiler"),
    encoding: "utf8",
  });
}

test("v0.75.1 running fixed-point proofs are checked and the old proofs stay green", () => {
  const anim = provePaths([join(root, "stdlib/animproof.vel")]);
  assert.equal(anim.theorems.length, 28);
  assert.equal(anim.totalSteps, 203);
  const names = anim.theorems.map((t) => t.name);
  for (const n of [
    "fixed_scalar_lower_bound",
    "fixed_scalar_upper_bound",
    "fixed_scalar_concrete",
    "fixed_weight_within_range",
    "fixed_weight_concrete",
    "clock_never_backwards",
    "scalar_lower_bound",
    "blend_weight_within_range",
  ]) {
    assert.ok(
      names.includes(n),
      `fixed-point or animation theorem ${n} is checked`,
    );
  }
  const fixed = anim.theorems.filter((t) => t.name.startsWith("fixed_"));
  assert.equal(fixed.length, 5);
  for (const t of fixed) {
    assert.ok(
      t.about === "fixed_scalar_num" || t.about === "fixed_weight",
      `${t.name} is about the running fixed-point function`,
    );
  }
  const example = provePaths([join(root, "examples/animproof.vel")]);
  assert.equal(example.theorems.length, 3);
  assert.equal(example.totalSteps, 11);
  const all = provePaths([
    join(root, "stdlib/mathproof.vel"),
    join(root, "stdlib/animproof.vel"),
    join(root, "demos/mathx.vel"),
    join(root, "examples/animproof.vel"),
  ]);
  assert.equal(all.theorems.length, 49);
  assert.equal(all.totalSteps, 394);
  const old = provePaths([
    join(root, "stdlib/mathproof.vel"),
    join(root, "demos/mathx.vel"),
  ]);
  assert.equal(old.theorems.length, 18);
  assert.equal(old.totalSteps, 180);

  const human = runProve(["../stdlib/animproof.vel"]);
  assert.equal(human.status, 0, human.stderr);
  assert.match(human.stdout, /fixed_scalar_lower_bound about fixed_scalar_num/);
  assert.match(human.stdout, /checked 28 theorem\(s\), 203 step\(s\)/);
  const animExplain = runExplain(["--check", "../stdlib/animproof.vel"]);
  assert.equal(animExplain.status, 0, animExplain.stderr);
  assert.match(
    animExplain.stdout,
    /animproof\.explain\.txt: 309 claims, 28 theorem\(s\)/,
  );
  const exampleExplain = runExplain(["--check", "../examples/animproof.vel"]);
  assert.equal(exampleExplain.status, 0, exampleExplain.stderr);
  assert.match(
    exampleExplain.stdout,
    /animproof\.explain\.txt: 26 claims, 3 theorem\(s\)/,
  );
});

test("v0.75.1 false fixed-point bound is rejected by the existing kernel", () => {
  const dir = mkdtempSync(join(tmpdir(), "velith-v074-"));
  try {
    const file = join(dir, "bad_fixed.vel");
    writeFileSync(
      file,
      "fn fixed_scalar_num(lo: Int, span: Int, weight: Int, scale: Int) -> Int {\n    return lo * scale + span * weight\n}\n" +
        "proof false_fixed_bound about fixed_scalar_num {\n" +
        "    theorem forall lo: Nat. forall span: Nat. leq(add(mul(lo, 10), mul(span, 2)), mul(lo, 10)) == true\n" +
        "    step main: forall lo: Nat. forall span: Nat. leq(add(mul(lo, 10), mul(span, 2)), mul(lo, 10)) == true by intro {\n" +
        "        given lo: Nat\n" +
        "        given span: Nat\n" +
        "        step body: leq(add(mul(lo, 10), mul(span, 2)), mul(lo, 10)) == true by reduce\n" +
        "    }\n" +
        "}\n",
      "utf8",
    );
    const r = runProve([file]);
    assert.equal(r.status, 1);
    assert.match(r.stderr, /P004/);
    assert.match(r.stderr, /false_fixed_bound/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("v0.75.1 real fixed-point wrappers clamp and sample correctly on C and Wasm", () => {
  const bridge = `import std::animproof as ap
import std::timeline as tl

fn main() {
    var seed = 29
    var t = 0
    var fails = 0
    while t < 300 {
        seed = (seed * 1103515245 + 12345) % 2147483647
        let lo = seed % 40
        let span = (seed / 7) % 30
        let scale = 1 + (seed / 11) % 1000
        let raw = (seed / 13) % (scale + 1)
        let weight = tl::fixed_blend_weight(raw, scale)
        if weight < 0 || weight > scale { fails = fails + 1 }
        let core = ap::fixed_scalar_num(lo, span, weight, scale)
        let low = lo * scale
        let high = (lo + span) * scale
        if core < low || core > high { fails = fails + 1 }
        let sample = tl::fixed_scalar_sample(lo, span, weight, scale)
        let expect = float(core) / float(scale)
        let diff = sample - expect
        if diff < -0.000001 || diff > 0.000001 { fails = fails + 1 }
        if sample < float(lo) - 0.000001 || sample > float(lo + span) + 0.000001 { fails = fails + 1 }
        // Negative raw weights clamp to 0; too-large raw weights clamp to scale.
        if tl::fixed_blend_weight(0 - 25, scale) != 0 { fails = fails + 1 }
        if tl::fixed_blend_weight(scale + 50, scale) != scale { fails = fails + 1 }
        if tl::fixed_scalar_sample(lo, span, 0, scale) < float(lo) - 0.000001 { fails = fails + 1 }
        if scale <= 0 && tl::fixed_scalar_sample(lo, span, raw, scale) < float(lo) - 0.000001 { fails = fails + 1 }
        t = t + 1
    }
    if fails == 0 { print("fixed bridge ok") } else { print("fixed bridge FAIL") }
    print(fails)
    print(t)
}
`;
  const native = runVelith(bridge, "fixed_bridge.vel");
  assert.equal(native.status, 0, native.stderr);
  const wasm = runVelithWasm(bridge, "fixed_bridge.vel");
  assert.equal(native.stdout.trim(), "fixed bridge ok\n0\n300");
  assert.deepEqual(wasm.output.join("\n"), "fixed bridge ok\n0\n300");
});

test("v0.75.1 motion fix, tide demo, proof data, docs and release wiring are present", () => {
  // Motion: additive point sprites at full resolution, adaptive floor, honest readout.
  const motion = read("demos/motion.vel");
  for (const needle of [
    "a_center",
    "a_meta",
    "gl_PointSize",
    "gl_PointCoord",
    "draw_counts",
    "adapt_wait",
    "6000",
    "18.5",
    "0.72",
    "0.28",
    "tl::fixed_blend_weight",
    "tl::fixed_scalar_sample",
    "web::gl_draw_points",
    "web::gl_blend_additive",
    "res_text",
  ]) {
    assert.ok(motion.includes(needle), "motion.vel has " + needle);
  }
  assert.ok(
    !motion.includes("gl_draw_indexed_instanced"),
    "motion no longer draws instanced quads",
  );
  const motionHtml = read("docs/motion.html");
  for (const needle of [
    "0.9x CSS",
    "60% of capacity",
    "point sprites",
    "fixed-point",
    'data-proof-block="motion"',
    "v0.75.1",
  ]) {
    assert.ok(motionHtml.includes(needle), "motion.html has " + needle);
  }
  const velithJs = read("demos/velith.js");
  assert.ok(
    !velithJs.includes("data-max-pixels") &&
      !read("docs/velith.js").includes("data-max-pixels") &&
      velithJs.includes(
        "never shrink the backing store below CSS pixels or device pixel ratio",
      ),
    "web runtime never shrinks the backing store",
  );
  const harness = read("tools/webgl-check.mjs");
  for (const needle of [
    'version: "0.75.1"',
    "async function fpsGuard",
    "real rAF average holds at least 50 fps",
    "avgMs <= 20.0",
    '["tide.html", "ti-ms", "ti-status", "#tide-canvas"]',
    "assertTidePage",
    "allPages.length === 10",
    "at or above 60% of the 10000-shard field",
    "sharpness floor",
    "60% of scene capacity",
  ]) {
    assert.ok(harness.includes(needle), "harness has " + needle);
  }

  // Tide demo built in Velith, page with proof block and its own prove capture.
  const tide = read("demos/tide.vel");
  for (const needle of [
    "import std::timeline as tl",
    "tl::spring(",
    "tl::blend_scene(",
    "tl::latch_update_loop(",
    "tl::fixed_blend_weight",
    "tl::fixed_scalar_sample",
    "draw_counts",
    "adapt_wait",
    "gl_PointSize",
    "gl_PointCoord",
    "floor_count",
    "web::gl_draw_points",
    "web::gl_blend_additive",
    "res_text",
  ]) {
    assert.ok(tide.includes(needle), "tide.vel has " + needle);
  }
  assert.ok(
    existsSync(join(root, "docs/demos/tide.wasm")),
    "tide.wasm is built",
  );
  assert.ok(
    statSync(join(root, "docs/demos/tide.wasm")).size > 50000,
    "tide.wasm has real code",
  );
  const tideHtml = read("docs/tide.html");
  for (const needle of [
    "Ember tide",
    'id="tide-canvas"',
    'id="ti-res"',
    "0.9x CSS",
    "60% of capacity",
    'data-proof-block="tide"',
    "proof-data.js",
    "proof-render.js",
    "demos/tide.wasm",
    "What is proven here",
    "v0.75.1",
  ]) {
    assert.ok(tideHtml.includes(needle), "tide.html has " + needle);
  }

  // Generated proof data: running fixed core promise, honest tested-only scope, tide capture.
  const proofText = read("docs/proof-data.js");
  const start = proofText.indexOf("window.VELITH_PROOF_DATA = ");
  const end = proofText.lastIndexOf(";");
  const data = JSON.parse(
    proofText.slice(start + "window.VELITH_PROOF_DATA = ".length, end),
  );
  assert.equal(data.totals.theorems, 49);
  assert.equal(data.totals.steps, 394);
  assert.equal(data.animation.theorems, 31);
  assert.equal(data.animation.steps, 214);
  const fixedPromise = data.promises.find(
    (p: { id: string }) => p.id === "fixed_sampler_bounds",
  );
  assert.ok(fixedPromise, "fixed_sampler_bounds promise exists");
  assert.equal(fixedPromise.status, "proven");
  assert.ok(
    fixedPromise.applies.includes("tide") &&
      fixedPromise.applies.includes("motion"),
  );
  assert.ok(
    fixedPromise.scope.includes("fixed_scalar_num") &&
      fixedPromise.scope.includes("only tested"),
  );
  assert.deepEqual(
    fixedPromise.theorems.map((t: { name: string }) => t.name),
    [
      "fixed_scalar_lower_bound",
      "fixed_scalar_upper_bound",
      "fixed_scalar_concrete",
      "fixed_weight_within_range",
      "fixed_weight_concrete",
    ],
  );
  assert.ok(
    data.testedOnly.some(
      (t: { text: string }) =>
        /Float division rounding/.test(t.text) &&
        /negative raw weights/.test(t.text) &&
        /Int overflow/.test(t.text),
    ),
  );
  assert.ok(
    data.testedOnly.some(
      (t: { text: string }) =>
        /WebGL pixels/.test(t.text) && /loop seams/.test(t.text),
    ),
  );
  assert.match(data.capture.summary, /checked 31 theorem\(s\), 214 step\(s\)/);
  assert.ok(data.tideCapture, "tide capture exists");
  assert.match(
    data.tideCapture.command,
    /stdlib\/animproof\.vel demos\/tide\.vel/,
  );
  assert.match(
    data.tideCapture.summary,
    /checked 28 theorem\(s\), 203 step\(s\)/,
  );
  assert.ok(
    data.tideCapture.lines.some((l: string) =>
      l.includes("fixed_scalar_lower_bound"),
    ),
  );
  assert.ok(
    read("docs/proof-render.js").includes("fixed_scalar_num") &&
      read("docs/proof-render.js").includes("loop seams"),
  );

  // Built data entry for tide, index and spec wiring.
  const built = read("docs/built-data.js");
  assert.ok(
    (built.includes('"version": "0.75.1"') ||
      built.includes('"version":"0.75.1"')) &&
      built.includes('"entryCount": 33'),
    "built data is 0.75.1 with 33 entries",
  );
  assert.ok(
    built.includes('"id": "tide"') || built.includes('"id":"tide"'),
    "built data has tide entry",
  );
  assert.ok(
    read("docs/index.html").includes("tide.html"),
    "demos index links tide",
  );
  const spec = read("docs/spec/44-running-fixed-point-and-tide.md");
  for (const needle of [
    "v0.75.1",
    "fixed_scalar_num",
    "fixed_weight",
    "fixed_scalar_sample",
    "tide.vel",
    "demos/velith.js",
    "50 fps",
    "data-max-pixels",
    "only tested",
  ]) {
    assert.ok(spec.includes(needle), "spec 44 covers " + needle);
  }
  assert.equal(spec, read("docs/docs/spec/44-running-fixed-point-and-tide.md"));
  assert.ok(
    read("docs/spec/38-proofs.md").includes(
      "## 38.12 v0.74 additions: running fixed-point core",
    ),
  );
  assert.equal(
    read("docs/spec/38-proofs.md"),
    read("docs/docs/spec/38-proofs.md"),
  );
  const decisions = read("DECISIONS.md");
  for (const id of ["D-0147:", "D-0148:", "D-0149:"])
    assert.ok(decisions.includes("## " + id), "DECISIONS has " + id);
  const changelog = read("CHANGELOG.md");
  assert.ok(
    changelog.includes("## [0.75.1] - 2026-12-24") &&
      changelog.includes("tide") &&
      changelog.includes("50 fps"),
  );
  for (const page of ["README.md", "PROGRESS.md", "TASKS.md"]) {
    assert.ok(read(page).includes("v0.75.1"), page + " mentions v0.75.1");
  }
  assert.equal(JSON.parse(read("compiler/package.json")).version, "0.75.1");
  assert.ok(read("compiler/src/driver.ts").includes('VERSION = "0.75.1"'));
  assert.ok(read("scripts/check_site.mjs").includes('version === "0.75.1"'));
});
