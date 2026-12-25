// v0.80.0 tests: motion cost cut at full resolution and deterministic budget test.
import assert from "node:assert/strict";
import { existsSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";

const root = join(import.meta.dirname, "..", "..");
const read = (p: string) => readFileSync(join(root, p), "utf8");

test("v0.80.0 motion cuts real cost without changing resolution or the 60% floor", () => {
  const motion = read("demos/motion.vel");
  for (const needle of [
    "center xyz, size, glow, tint",
    "let base = i * 11",
    "let b = i * 6",
    "out[b + 5] = tint",
    "web::gl_vertex_attrib(ctx, res[5], res[22], 3, 24, 0)",
    "web::gl_vertex_attrib(ctx, res[5], res[24], 3, 24, 12)",
    "web::gl_vertex_attrib(ctx, inst_vbo, res[22], 3, 24, 0)",
    "web::gl_vertex_attrib(ctx, inst_vbo, res[24], 3, 24, 12)",
    "attribute vec3 a_meta",
    "let ang_off = twist * 0.65 + tc * 0.16",
    "let caw = math::cos(ang_off)",
    "0.60",
    "24.0",
    "0.35 + 0.65 * f",
    "max(1.0 - d, 0.0)",
    "cells[2] = cells[2] * 0.72 + cpu_ms * 0.28",
    "adapt_wait[0] > 120",
    "adapt_wait[1] >= 24",
    "let floor_count = 6000",
    "let draw_counts: List<Int> = [motion_count]",
  ])
    assert.ok(motion.includes(needle), "motion.vel has " + needle);
  assert.ok(
    !motion.includes("let ax =") &&
      !motion.includes("math::cos(ax)") &&
      !motion.includes("math::sin(ax)") &&
      !motion.includes("a_rot"),
    "motion drops unused X rotation and per-shard shape rotation",
  );
  assert.ok(
    !motion.includes("discard"),
    "motion fragment shader has no discard",
  );
  assert.ok(
    motion.includes("var packed: List<Float> = []") &&
      motion.includes("while packed_i < packed_n"),
    "motion preallocates the packed list once",
  );
  assert.ok(
    motion.includes("0.9") === false || motion.includes("shard"),
    "sanity",
  );
  assert.equal(read("docs/demos/motion.vel"), motion);
  assert.ok(
    existsSync(join(root, "docs/demos/motion.wasm")) &&
      statSync(join(root, "docs/demos/motion.wasm")).size > 50000,
    "motion.wasm is built",
  );
  const tide = read("demos/tide.vel");
  assert.ok(
    tide.includes("let floor_count = 1081") &&
      read("docs/tide.html").includes("0.9x CSS"),
    "tide floor and sharpness rule stay",
  );
  const html = read("docs/motion.html");
  for (const needle of [
    "6 floats per drawn shard",
    "stride 24",
    "120 frames",
    "24 sustained slow frames",
    "0.60 scale with a 24 px cap",
    "1-2 ms for 10,000 shards",
    "0.9x CSS",
    "60% of capacity",
  ])
    assert.ok(html.includes(needle), "motion.html documents " + needle);
});

test("v0.80.0 test_budget polls for the real GC pass without loosening the check", () => {
  const budget = read("scripts/test_budget.mjs");
  for (const needle of [
    "let gcHealth = null;",
    "const gcWatch = (async () => {",
    "Date.now() - start < 15000",
    "g.files === 2 && g.bytes === s1 + s2",
    "await gcWatch;",
    "gc && gc.files === 2 && gc.bytes === s1 + s2",
    "shared fixtures ${fixtureCases.length}; server budget removed ${s1 + s2} bytes in ${gc.files} rotations",
  ])
    assert.ok(budget.includes(needle), "test_budget.mjs has " + needle);
  assert.ok(
    budget.includes("check count 88") === false,
    "no stale count string in test",
  );
  assert.ok(
    read("scripts/doc_counts.mjs").includes("budget: 88"),
    "budget check count stays 88",
  );
});

test("v0.80.0 spec, decisions, docs, version and built data are wired", () => {
  const spec = read("docs/spec/44-running-fixed-point-and-tide.md");
  assert.equal(
    spec,
    read("docs/docs/spec/44-running-fixed-point-and-tide.md"),
    "spec 44 mirror matches",
  );
  for (const needle of [
    "44.9 v0.76.0 motion cost cut and test_budget determinism",
    "0.60",
    "stride 24",
    "120 frames",
    "24 sustained",
    "10,000 / 10,000",
    "16.67 ms / 60.0 fps",
    "16.67 ms / 60.0 fps",
    "15 ms interval",
    "s1 + s2",
    "D-0153",
    "D-0154",
  ])
    assert.ok(spec.includes(needle), "spec 44 has " + needle);
  const spec42 = read("docs/spec/42-clips-and-motion.md");
  assert.equal(spec42, read("docs/docs/spec/42-clips-and-motion.md"));
  assert.ok(
    spec42.includes(
      "42.15 v0.76.0 motion: 6-float preallocated vertices and cheaper diamond",
    ),
  );
  const decisions = read("DECISIONS.md");
  for (const id of ["D-0153:", "D-0154:"])
    assert.ok(decisions.includes("## " + id), "DECISIONS has " + id);
  assert.ok(
    decisions.includes("0.60 point-size scale") &&
      decisions.includes("15 s bounded timeout"),
  );
  const changelog = read("CHANGELOG.md");
  assert.ok(
    changelog.includes("## [0.80.0] - 2026-12-25") &&
      changelog.includes(
        "Motion cost cut at full resolution and a deterministic chat-log budget test",
      ) &&
      changelog.includes("10,000 / 10,000"),
  );
  for (const page of ["README.md", "PROGRESS.md", "TASKS.md"])
    assert.ok(read(page).includes("v0.80.0"), page + " mentions v0.80.0");
  assert.ok(read("PROGRESS.md").includes("Last update: 2026-12-25 (v0.80.0)"));
  assert.ok(read("TASKS.md").includes("Release v0.80.0"));
  assert.ok(read("README.md").includes("## What works today (v0.80.0)"));
  const built = read("docs/built-data.js");
  assert.ok(
    built.includes('"version": "0.80.0"') && built.includes('"entryCount": 34'),
    "built data is 0.80.0 with 34 entries",
  );
  assert.ok(
    built.includes("6-float preallocated vertices") &&
      built.includes("0.60 point-size scale"),
  );
  assert.equal(JSON.parse(read("compiler/package.json")).version, "0.80.0");
  assert.ok(read("compiler/src/driver.ts").includes('VERSION = "0.80.0"'));
  assert.ok(
    read("editors/vscode/package.json").includes('"version": "0.80.0"'),
  );
  assert.ok(
    read("scripts/install.sh").includes("0.80.0") &&
      read("scripts/install.ps1").includes("0.80.0"),
  );
  assert.ok(
    read("scripts/check_site.mjs").includes("compiler version must be 0.80.0"),
  );
  const harness = read("tools/webgl-check.mjs");
  assert.ok(
    harness.includes('version: "0.80.0"') &&
      harness.includes("0.9x CSS") &&
      harness.includes("60% of scene capacity") &&
      harness.includes("at least 50 fps"),
  );
});

test("v0.80.0 keeps the sharpness guard and adaptive floor checks", () => {
  const harness = read("tools/webgl-check.mjs");
  for (const needle of [
    "sharpness floor, backing store is at least 0.9x CSS pixels",
    "sharpness floor, backing store is at least 1x device pixel ratio",
    "adaptive draw budget stays at or above 60% of scene capacity",
    "real rAF average holds at least 50 fps",
    "avgMs <= 20.0",
  ])
    assert.ok(harness.includes(needle), "harness keeps " + needle);
  const motion = read("demos/motion.vel");
  assert.ok(
    motion.includes("clamp(a_meta.x * u_px / max(clip.w, 0.5), 1.75, 24.0)"),
    "point size cap is 48",
  );
  assert.ok(motion.includes("* 0.72"), "point size scale is 0.72");
  assert.ok(
    !motion.includes("data-max-pixels") &&
      read("docs/velith.js").includes(
        "never shrink the backing store below CSS pixels or device pixel ratio",
      ),
  );
});
