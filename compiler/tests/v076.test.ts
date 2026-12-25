// v0.82.0 tests: animation studio page, real studio.vel, generated proof data and release wiring.
import assert from "node:assert/strict";
import { existsSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";

const root = join(import.meta.dirname, "..", "..");
const read = (p: string) => readFileSync(join(root, p), "utf8");

test("v0.82.0 studio demo is real Velith compiled to Wasm and wired into built data", () => {
  const studio = read("demos/studio.vel");
  for (const needle of [
    'web::by_id("studio-canvas")',
    "tl::fixed_clock_new(1.0 / 60.0)",
    "tl::fixed_clock_advance",
    "tl::fixed_clock_seek",
    "tl::fixed_clock_time_at",
    "tl::fixed_blend_weight(raw_w, 1000)",
    "tl::fixed_scalar_sample(0, 10, fixed_w, 1000)",
    "tl::bezier_vec3_eval(p0, p1, p2, p3, u)",
    "tl::spring(st)",
    "tl::latch_update_loop(latches[0], evs, cells[1], t, true, 8.0)",
    "tl::event(1.8, \"spark\")",
    'let capacity = 2400',
    'let floor_count = 1440',
    'let counts: List<Int> = [2000, capacity, floor_count]',
    'let draw_counts: List<Int> = [2000]',
    'let ui: List<Float> = [55.0, 45.0, 35.0, 70.0]',
    "let base = i * 11",
    "let b = i * 6",
    "out[b + 5] = tint",
    "web::gl_vertex_attrib(ctx, res[5], res[22], 3, 24, 0)",
    "web::gl_vertex_attrib(ctx, res[5], res[24], 3, 24, 12)",
    "web::gl_upload_floats(ctx, res[5], packed)",
    "web::gl_blend_additive(ctx)",
    "web::gl_draw_points(ctx, 0, count)",
    "web::gl_draw_points(",
    "draw_counts[0],",
    'web::on(web::by_id("st-play"), "click", on_play)',
    'web::on(web::by_id("st-speed"), "click", on_speed)',
    'web::on(web::by_id("st-reset"), "click", on_reset)',
    'web::on(web::by_id("st-scrub"), "input", on_scrub)',
    'web::on(web::by_id("st-colour"), "input", on_colour)',
    'web::on(web::by_id("st-glow"), "input", on_glow)',
    'web::on(web::by_id("st-count"), "input", on_count)',
    'web::on(web::by_id("st-cam-a"), "input", on_cam_a)',
    'web::on(web::by_id("st-cam-b"), "input", on_cam_b)',
    "adapt_wait[0] > 120",
    "adapt_wait[1] >= 24",
    "cells[0] > 18.5",
    "Not covered by proof",
  ])
    assert.ok(studio.includes(needle), "studio.vel has " + needle);
  assert.equal(read("docs/demos/studio.vel"), studio, "docs/demos/studio.vel matches the source");
  assert.ok(
    existsSync(join(root, "docs/demos/studio.wasm")) &&
      statSync(join(root, "docs/demos/studio.wasm")).size > 50000,
    "studio.wasm is built",
  );
  const built = read("docs/built-data.js");
  assert.ok(built.includes('"id": "studio"') && built.includes('"href": "studio.html"'));
  assert.ok(built.includes("Animation studio") && built.includes("studio.vel"));
  assert.ok(built.includes('"entryCount": 34'), "built data has 34 entries");
  assert.ok(read("scripts/built_data.mjs").includes('wasmArtifact("studio")'));
});

test("v0.82.0 studio page has working controls, live proof state and share actions", () => {
  const html = read("docs/studio.html");
  for (const needle of [
    "<canvas id=\"studio-canvas\"",
    'demos/studio.wasm',
    'Velith.instantiate(',
    "Velith.instantiate(bytes, null, { document: document, requestAnimationFrame: studioRaf.request, cancelAnimationFrame: studioRaf.cancel })",
    'program.run("main")',
    'data-proof-block="studio"',
    '<script src="proof-data.js"></script>',
    '<script src="proof-render.js"></script>',
    'id="st-play"',
    'id="st-speed"',
    'id="st-reset"',
    'id="st-scrub" type="range" min="0" max="800"',
    'id="st-colour" type="range" min="0" max="100"',
    'id="st-glow" type="range" min="0" max="100"',
    'id="st-count" type="range" min="1440" max="2400" step="80"',
    'id="st-cam-a" type="range" min="0" max="100"',
    'id="st-cam-b" type="range" min="0" max="100"',
    'id="st-proof-live"',
    'id="st-copy"',
    'id="st-open"',
    'playground.html?source=',
    '&run=1',
    'demos/studio.vel',
    "navigator.clipboard",
    "execCommand(\"copy\")",
    "0.9x CSS",
    "60%",
    "v0.82.0",
  ])
    assert.ok(html.includes(needle), "studio.html has " + needle);
  assert.ok(
    !/style="[^"]*width:\s*\d+px/.test(html),
    "studio page does not hard-code fixed pixel widths",
  );
  assert.ok(html.includes('href="tide.html"') && html.includes('href="motion.html"'));
  assert.ok(html.includes('href="index.html"') && html.includes('href="built.html"'));
});

test("v0.82.0 proof data is generated, includes the studio capture and fails the site check when stale", () => {
  const src = read("docs/proof-data.js");
  const data = JSON.parse(src.slice(src.indexOf("{"), src.lastIndexOf(";")));
  assert.equal(data.totals.theorems, 49);
  assert.equal(data.totals.steps, 394);
  assert.ok(data.studioCapture, "studio capture exists");
  assert.match(data.studioCapture.command, /stdlib\/animproof\.vel demos\/studio\.vel/);
  assert.match(data.studioCapture.summary, /checked 28 theorem\(s\), 203 step\(s\)/);
  assert.equal(data.studioCapture.theorems, 28);
  assert.equal(data.studioCapture.steps, 203);
  assert.ok(
    data.studioCapture.lines.some((l: string) => l.includes("fixed_scalar_lower_bound")),
    "studio capture lists the fixed-point theorem",
  );
  for (const id of [
    "clock_monotonic",
    "clock_fixed_duration",
    "fixed_sampler_bounds",
    "spring_end",
    "blend_weight",
    "latch_once",
    "sample_split",
  ]) {
    const p = data.promises.find((x: { id: string }) => x.id === id);
    assert.ok(p, "promise " + id + " exists");
    assert.equal(p.status, "proven");
    assert.ok(p.applies.includes("studio"), "promise " + id + " applies to studio");
    assert.ok(p.steps > 0);
  }
  const scalar = data.promises.find((x: { id: string }) => x.id === "scalar_bounds");
  assert.ok(!scalar.applies.includes("studio"), "studio does not claim the unused Float scalar key bounds promise");
  for (const item of data.promises) {
    assert.ok(typeof item.scope === "string" && item.scope.length > 20);
    for (const t of item.theorems) assert.ok(t.name && t.steps > 0);
  }
  assert.ok(
    data.testedOnly.some((t: { text: string }) => /studio\.vel/.test(t.text)) &&
      data.testedOnly.some((t: { text: string }) => /WebGL pixels/.test(t.text)),
    "tested-only list is honest about studio and WebGL pixels",
  );
  const builder = read("scripts/build_proof_data.mjs");
  assert.ok(
    builder.includes("export function buildProofData") &&
      builder.includes("export function proofDataJs") &&
      builder.includes("pathToFileURL"),
    "proof data builder exports the generator for staleness checks",
  );
  assert.ok(
    builder.includes('"studio"') && builder.includes("studioCaptureArgs"),
    "builder captures the studio proof run",
  );
  const check = read("scripts/check_site.mjs");
  assert.ok(
    check.includes('import { buildProofData, proofDataJs } from "./build_proof_data.mjs"') &&
      check.includes("proof data is stale; run node scripts/build_proof_data.mjs"),
    "check_site fails when proof data is stale",
  );
  assert.ok(
    read("docs/proof-render.js").includes('page === "studio" && data.studioCapture'),
    "proof renderer uses the studio capture",
  );
});

test("v0.82.0 studio is in the browser harness, fps guard and share screenshots", () => {
  const harness = read("tools/webgl-check.mjs");
  for (const needle of [
    '["studio.html", "st-ms", "st-status", "#studio-canvas"]',
    '["studio.html", "st-status", "Studio ready"]',
    "function assertStudioPage",
    "assertStudioPage(checks,",
    "async function studioTest",
    "report.studio = await studioTest(browser, base)",
    'report.studio.status === "PASS"',
    "allPages.length === 12",
    "studio: copy Velith source copies the real demos/studio.vel text",
    "studio: open in playground passes the real source and run=1",
    "studio: colour knob spans dusk to dawn through the proved blend weight",
    "studio: camera key A changes the pixels at the same clock time",
    "studio: camera key B changes the pixels at the same clock time",
    "studio: shard count changes the drawn pixels",
    "studio: glow knob changes the pixels at the same clock time",
    "studio: latch fires at the 1.8 s spark and reports its fired time",
    'copyFileSync(join(outDir, fullName), join(root, "docs", "assets", `studio-${viewport.width}.png`))',
  ])
    assert.ok(harness.includes(needle), "webgl-check has " + needle);
  assert.ok(
    read("scripts/check_site.mjs").includes('proofDataSrc === proofDataJs(buildProofData(root))'),
    "site check compares the proof data bytes",
  );
  assert.ok(existsSync(join(root, "docs/assets")), "docs/assets exists");
});

test("v0.82.0 spec, decisions, docs and version are wired", () => {
  const spec = read("docs/spec/44-running-fixed-point-and-tide.md");
  assert.equal(spec, read("docs/docs/spec/44-running-fixed-point-and-tide.md"), "spec 44 mirror matches");
  for (const needle of [
    "44.10 v0.76.0 animation studio",
    "studio.vel",
    "1,440 of 2,400",
    "1.8 s",
    "D-0155",
    "D-0156",
    "D-0157",
  ])
    assert.ok(spec.includes(needle), "spec 44 has " + needle);
  const spec42 = read("docs/spec/42-clips-and-motion.md");
  assert.equal(spec42, read("docs/docs/spec/42-clips-and-motion.md"));
  assert.ok(spec42.includes("42.16 v0.76.0 studio: real controls, live proof state and sharing"));
  const decisions = read("DECISIONS.md");
  for (const id of ["D-0155:", "D-0156:", "D-0157:"])
    assert.ok(decisions.includes("## " + id), "DECISIONS has " + id);
  assert.ok(decisions.includes("Animation studio") && decisions.includes("proof-data.js"));
  const changelog = read("CHANGELOG.md");
  assert.ok(
    changelog.includes("## [0.82.0] - 2026-12-25") &&
      changelog.includes("Animation studio") &&
      changelog.includes("studio.html") &&
      changelog.includes("1,440"),
  );
  for (const page of ["README.md", "PROGRESS.md", "TASKS.md"])
    assert.ok(read(page).includes("v0.82.0"), page + " mentions v0.82.0");
  assert.ok(read("PROGRESS.md").includes("Last update: 2026-12-25 (v0.82.0)"));
  assert.ok(read("TASKS.md").includes("Release v0.82.0"));
  assert.ok(read("README.md").includes("## What works today (v0.82.0)"));
  assert.ok(read("CHANGELOG.md").includes("studio.html") && read("CHANGELOG.md").includes("Animation studio"));
  const index = read("docs/index.html");
  assert.ok(index.includes('href="studio.html"'), "index rail/footer links the studio");
  assert.ok(index.includes("Animation studio"), "index features the studio");
  assert.ok(read("docs/start.html").includes("v0.82.0"));
  assert.ok(read("docs/editors.html").includes("v0.82.0"));
  const built = read("docs/built-data.js");
  assert.ok(
    built.includes('"version": "0.83.0"') && built.includes('"entryCount": 34'),
    "built data is 0.82.0 with 34 entries",
  );
  assert.equal(JSON.parse(read("compiler/package.json")).version, "0.83.0");
  assert.ok(read("compiler/src/driver.ts").includes('VERSION = "0.83.0"'));
  assert.ok(read("editors/vscode/package.json").includes('"version": "0.83.0"'));
  assert.ok(read("scripts/install.sh").includes("0.83.0") && read("scripts/install.ps1").includes("0.83.0"));
  assert.ok(read("scripts/check_site.mjs").includes("compiler version must be 0.83.0"));
  assert.ok(read("tools/webgl-check.mjs").includes('version: "0.83.0"'));
});
