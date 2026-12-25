// v0.82.0 tests: full-resolution point sprites, sharpness floor and 60% draw floor.
import assert from "node:assert/strict";
import { existsSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";

const root = join(import.meta.dirname, "..", "..");
const read = (p: string) => readFileSync(join(root, p), "utf8");

test("v0.82.0 runtime and both demos use point sprites and never shrink the canvas", () => {
  const web = read("compiler/src/web.ts");
  assert.ok(
    web.includes(
      'gl_draw_points: { params: ["Int", "Int", "Int"], ret: "Unit" }',
    ),
    "web.ts declares gl_draw_points",
  );
  assert.ok(
    web.includes('gl_blend_additive: { params: ["Int"], ret: "Unit" }'),
    "web.ts declares gl_blend_additive",
  );
  for (const f of ["demos/velith.js", "docs/velith.js"]) {
    const js = read(f);
    assert.ok(
      js.includes("web_gl_draw_points: function") &&
        js.includes("web_gl_blend_additive: function") &&
        js.includes("drawArrays(0,"),
      f + " implements points and additive blend",
    );
    assert.ok(
      !js.includes("data-max-pixels") && !js.includes("maxPix"),
      f + " has no backing-store pixel cap",
    );
    assert.ok(
      js.includes(
        "never shrink the backing store below CSS pixels or device pixel ratio",
      ),
      f + " keeps full backing store",
    );
  }
  for (const [demo, page] of [
    ["demos/motion.vel", "docs/motion.html"],
    ["demos/tide.vel", "docs/tide.html"],
  ]) {
    const src = read(demo);
    for (const needle of [
      "web::gl_draw_points",
      "web::gl_blend_additive",
      "gl_PointSize",
      "gl_PointCoord",
      "18.5",
      "floor_count",
      "res_text",
    ])
      assert.ok(src.includes(needle), demo + " has " + needle);
    assert.ok(!src.includes("data-max-pixels"), demo + " has no pixel cap");
    assert.ok(
      !src.includes("gl_draw_indexed_instanced"),
      demo + " does not use instanced quads",
    );
    const html = read(page);
    assert.ok(
      !html.includes("data-max-pixels"),
      page + " has no pixel cap attribute",
    );
    for (const needle of ["px @ "])
      assert.ok(
        html.includes(needle),
        page + " documents resolution HUD format",
      );
  }
  assert.ok(
    read("demos/motion.vel").includes("6000") &&
      read("demos/tide.vel").includes("1081"),
    "60% adaptive floors are 6000 and 1081",
  );
  for (const wasm of ["docs/demos/motion.wasm", "docs/demos/tide.wasm"]) {
    assert.ok(
      existsSync(join(root, wasm)) && statSync(join(root, wasm)).size > 50000,
      wasm + " is built",
    );
  }
  assert.equal(read("docs/demos/motion.vel"), read("demos/motion.vel"));
  assert.equal(read("docs/demos/tide.vel"), read("demos/tide.vel"));
});

test("v0.82.0 webgl-check has the two-part sharpness and framerate guard with printed reasons", () => {
  const harness = read("tools/webgl-check.mjs");
  for (const needle of [
    'version: "0.82.0"',
    "sharpness floor, backing store is at least 0.9x CSS pixels",
    "sharpness floor, backing store is at least 1x device pixel ratio",
    "sharpness floor combined",
    "adaptive draw budget stays at or above 60% of scene capacity",
    "real rAF average holds at least 50 fps",
    "avgMs <= 20.0",
    "needWidth",
    "needHeight",
    "sharpDetail",
    "backing ${cv[0]}x${cv[1]} / CSS ${cv[2]}x${cv[3]}",
    ">= 6000",
    ">= 1081",
    "moRes",
    "tiRes",
  ])
    assert.ok(harness.includes(needle), "harness has " + needle);
  assert.ok(
    harness.includes('pagePath + " @ " + width + "px: sharpness floor'),
    "sharpness failures are printed by name",
  );
  for (const page of ["docs/motion.html", "docs/tide.html"]) {
    const html = read(page);
    assert.ok(
      html.includes('id="mo-res"') || html.includes('id="ti-res"'),
      page + " has a resolution HUD element",
    );
    assert.ok(
      html.includes("0.9x CSS") && html.includes("60%"),
      page + " states the guard rule",
    );
  }
});

test("v0.82.0 spec, decisions, docs and version are wired", () => {
  const spec = read("docs/spec/44-running-fixed-point-and-tide.md");
  assert.equal(
    spec,
    read("docs/docs/spec/44-running-fixed-point-and-tide.md"),
    "spec 44 mirror matches",
  );
  for (const needle of [
    "44.7 v0.75 sharpness rule and point-sprite rendering",
    "never buy frame time by shrinking the canvas",
    "0.9x CSS",
    "60% of capacity",
    "615x380",
    "326x300",
    "1,801 / 1,801",
    "8,000 / 10,000",
    "10,000 / 10,000",
    "16.67 ms / 60.0 fps",
    "16.95 ms / 59.0 fps",
    "16.81 ms / 59.5 fps",
    "18.5 ms",
  ])
    assert.ok(spec.includes(needle), "spec 44 has " + needle);
  const spec42 = read("docs/spec/42-clips-and-motion.md");
  assert.equal(spec42, read("docs/docs/spec/42-clips-and-motion.md"));
  assert.ok(
    spec42.includes("42.14 v0.75 motion") && spec42.includes("615x380"),
  );
  const decisions = read("DECISIONS.md");
  for (const id of ["D-0150:", "D-0151:", "D-0152:"])
    assert.ok(decisions.includes("## " + id), "DECISIONS has " + id);
  assert.ok(decisions.includes("never buy frame time by shrinking the canvas"));
  const changelog = read("CHANGELOG.md");
  assert.ok(
    changelog.includes("## [0.82.0] - 2026-12-25") &&
      changelog.includes("sharpness floor") &&
      changelog.includes("1,801 / 1,801"),
  );
  assert.ok(read("README.md").includes("v0.82.0"));
  for (const page of ["CHANGELOG.md", "PROGRESS.md", "TASKS.md"])
    assert.ok(
      read(page).includes("v0.82.0") && (read(page).includes("point sprites") || read(page).includes("point-sprite")),
      page + " mentions v0.82.0 and point sprites",
    );
  assert.ok(read("PROGRESS.md").includes("Last update: 2026-12-25 (v0.82.0)"));
  assert.ok(read("TASKS.md").includes("Release v0.82.0"));
  const built = read("docs/built-data.js");
  assert.ok(
    (built.includes('"version": "0.82.0"') ||
      built.includes('"version":"0.82.0"')) &&
      built.includes('"entryCount": 34'),
    "built data is 0.82.0 with 34 entries",
  );
  assert.ok(built.includes("point-sprite") && built.includes("60% floor"));
  assert.equal(JSON.parse(read("compiler/package.json")).version, "0.82.0");
  assert.ok(read("compiler/src/driver.ts").includes('VERSION = "0.82.0"'));
  assert.ok(
    read("editors/vscode/package.json").includes('"version": "0.82.0"'),
  );
  assert.ok(
    read("scripts/install.sh").includes("0.82.0") &&
      read("scripts/install.ps1").includes("0.82.0"),
  );
  assert.ok(
    read("scripts/check_site.mjs").includes("compiler version must be 0.82.0"),
  );
});

test("v0.82.0 HUD shows resolution and drawn count and adaptive floors stay at 60%", () => {
  const motion = read("demos/motion.vel");
  const tide = read("demos/tide.vel");
  assert.ok(
    motion.includes("let floor_count = 6000") &&
      tide.includes("let floor_count = 1081"),
  );
  assert.ok(
    motion.includes("let draw_counts: List<Int> = [motion_count]") &&
      tide.includes("let draw_counts: List<Int> = [capacity]"),
  );
  assert.ok(motion.includes("18.5") && tide.includes("18.5"));
  for (const page of ["docs/motion.html", "docs/tide.html"]) {
    const html = read(page);
    assert.ok(html.includes('id="mo-res"') || html.includes('id="ti-res"'));
    assert.ok(
      !html.includes('<b id="mo-inst">2400 /') &&
        !html.includes('<b id="ti-inst">1401 /'),
    );
    assert.ok(html.includes("60%") && html.includes("0.9x CSS"));
  }
  assert.ok(
    read("docs/motion.html").includes('<b id="mo-inst">10000 / 10000 inst</b>'),
  );
  assert.ok(
    read("docs/tide.html").includes('<b id="ti-inst">1801 / 1801 inst</b>'),
  );
  assert.ok(
    !read("docs/motion.html").includes("data-max-pixels") &&
      !read("docs/tide.html").includes("data-max-pixels"),
  );
});
