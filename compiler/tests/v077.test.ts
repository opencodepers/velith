// v0.82.0 tests: four real Velith studio scenes, real WebM recording, harness proof,
// crashed-turn fixes and release wiring.
import assert from "node:assert/strict";
import { existsSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";

const root = join(import.meta.dirname, "..", "..");
const read = (p: string) => readFileSync(join(root, p), "utf8");

test("v0.82.0 four real Velith scenes compile to separate Wasm and are listed in built data", () => {
  const scenes: Array<[string, string, string]> = [
    ["studio.vel", "studio.wasm", "studio-sunset-loop.webm"],
    ["studio_rain.vel", "studio_rain.wasm", "studio-rain-loop.webm"],
    ["studio_ember.vel", "studio_ember.wasm", "studio-ember-loop.webm"],
    ["studio_orbit.vel", "studio_orbit.wasm", "studio-orbit-loop.webm"],
  ];
  for (const [vel, wasm, clip] of scenes) {
    const source = read("demos/" + vel);
    for (const needle of [
      "fn loop_fade(t: Float) -> Float",
      "web::record_start(c)",
      "web::record_frame(c)",
      "web::record_stop(c, \"" + clip + "\")",
      "rec_wait[0] == 2",
      "rec_active[0] == 1 || rec_wait[0] != 0",
      "tl::fixed_clock_new(1.0 / 60.0)",
      "tl::fixed_blend_weight(raw_w, 1000)",
      "tl::fixed_scalar_sample(0, 10, fixed_w, 1000)",
      "tl::latch_update_loop(latches[0], evs, cells[1], t, true, 8.0)",
      "web::gl_draw_points(ctx, 0, count)",
      "let capacity = 2400",
      "let floor_count = 1440",
    ])
      assert.ok(source.includes(needle), `${vel} has ${needle}`);
    assert.equal(read("docs/demos/" + vel), source, `${vel} docs source copy matches`);
    assert.ok(existsSync(join(root, "docs/demos", wasm)), `${wasm} exists`);
    assert.ok(statSync(join(root, "docs/demos", wasm)).size > 100000, `${wasm} is a real Wasm module`);
  }
  const rain = read("demos/studio_rain.vel");
  const ember = read("demos/studio_ember.vel");
  assert.ok(rain.includes("Cold night rain") && rain.includes("0.10 + 0.10 * blend_f") && rain.includes("0.85 + 0.10 * blend_f"));
  assert.ok(ember.includes("Warm ember ring") && ember.includes("1.00,") && ember.includes("0.24 + 0.16 * blend_f"));
  const orbit = read("demos/studio_orbit.vel");
  assert.ok(orbit.includes("Slow orbit") && orbit.includes("orbit_ang = tc * 0.785398 + blend_f * 1.10") && orbit.includes("web::record_stop(c, \"studio-orbit-loop.webm\")"));
  assert.ok(rain.includes("gl_PointSize = clamp(a_meta.x * u_px * 2.2") && ember.includes("gl_PointSize = clamp(a_meta.x * u_px /") && read("demos/studio.vel").includes("abs(p.x) * 1.9 + abs(p.y)"));
  const built = read("docs/built-data.js");
  assert.ok(built.includes('"version": "0.82.0"') && built.includes('"entryCount": 34'), "built data is 0.82.0 with 34 entries");
  for (const name of ["studio.wasm", "studio_rain.wasm", "studio_ember.wasm", "studio_orbit.wasm", "demos/studio_rain.vel", "demos/studio_ember.vel", "demos/studio_orbit.vel"])
    assert.ok(built.includes(name), "built data lists " + name);
});

test("v0.82.0 studio page switches scenes without reload and records real WebM with honest limits", () => {
  const html = read("docs/studio.html");
  for (const needle of [
    'id="st-scene"',
    '<option value="sunset">Sunset crystal</option>',
    '<option value="rain">Cold night rain</option>',
    '<option value="ember">Warm ember ring</option>',
    '<option value="orbit">Slow orbit</option>',
    'id="st-record"',
    'id="st-rec-progress"',
    'id="st-rec-status"',
    'id="st-rec-size"',
    'max="240"',
    "demos/studio.wasm",
    "demos/studio_rain.wasm",
    "demos/studio_ember.wasm",
    "demos/studio_orbit.wasm",
    "currentProgram.dispose()",
    "data-recording",
    "captureStream(0)",
    "requestFrame()",
    "MediaRecorder",
    "does not do",
    "no audio",
    "Cannot record",
    "st-scene-val",
  ])
    assert.ok(html.includes(needle), "studio.html has " + needle);
  assert.ok(read("docs/velith.js") === read("demos/velith.js"), "host helpers stay identical in docs and demos");
  const host = read("docs/velith.js");
  for (const needle of [
    "web_record_start: function",
    "web_record_frame: function",
    "web_record_stop: function",
    "web_record_bytes: function",
    "web_record_state: function",
    "web_record_error: function",
    "dispose: function ()",
    "captureStream(0)",
    "requestFrame()",
    "new MR(rec.stream, options)",
    "captureStream is not available",
    "This browser cannot record video (MediaRecorder is not available).",
    "This browser cannot capture single canvas frames (requestFrame is not available).",
    "Could not save the recording:",
    "recordDownload(rec)",
  ])
    assert.ok(host.includes(needle), "velith.js has " + needle);
  const web = read("compiler/src/web.ts");
  for (const op of ["record_start", "record_frame", "record_stop", "record_bytes", "record_state", "record_error"])
    assert.ok(web.includes(op), "web.ts exposes web::" + op);
  const css = read("docs/style.css");
  for (const needle of [".st-select{", ".st-rec-row{", ".st-progress{", "@media (max-width:520px)"])
    assert.ok(css.includes(needle), "style.css has " + needle);
  const phone = css.slice(css.indexOf("@media (max-width:520px)"));
  assert.ok(phone.includes(".st-rec-row") && phone.includes(".st-progress") && phone.includes("width:100%"), "390 px recorder layout rules exist");
});

test("v0.82.0 browser harness validates the real recording and all four scenes", () => {
  const harness = read("tools/webgl-check.mjs");
  for (const needle of [
    'version: "0.82.0"',
    "function analyzeWebm(file, expectW, expectH)",
    "async function studioScenesTest",
    "report.studioScenes = await studioScenesTest(browser, base)",
    'report.studioScenes.status === "PASS"',
    "studio: recording progress advances frame by frame",
    'studio: recording downloads',
    "studio: finished recording reports saved file, 240 frames, real size and soundtrack",
    "studio: recorded ${fmt.toUpperCase()} has the real container header",
    "studio: recorded ${fmt.toUpperCase()} uses a VP8/VP9 video stream",
    "studio: recorded ${fmt.toUpperCase()} keeps the full canvas backing resolution",
    "studio: recorded ${fmt.toUpperCase()} duration is about 8 s",
    "studio: recorded ${fmt.toUpperCase()} holds 240 real video frames",
    "studio: a mid-clip decoded ${fmt.toUpperCase()} frame is not blank",
    "studio: first and late ${fmt.toUpperCase()} frames fade to the same background for a clean loop seam",
    "studio: recorded ${fmt.toUpperCase()} clip stays at or below about 3 MB",
    "studio: scene switching is blocked while recording",
    "studio: unsupported browser shows a clear captureStream error",
    "studio: switching all four scenes never reloads the page",
    "studio: all four scenes draw different pixels at the same paused clock time",
    "studio scenes @ ${width}px: scene select, record button, progress and status fit the viewport",
    "copyFileSync(clipPath, committed)",
    'copyFileSync(fullPath, join(shotsDir, `studio-${name}-${width}.png`))',
  ])
    assert.ok(harness.includes(needle), "webgl-check has " + needle);
  const clipPath = join(root, "docs/assets/studio-sunset-loop.webm");
  assert.ok(existsSync(clipPath), "committed sunset loop clip exists");
  const clip = readFileSync(clipPath);
  assert.ok(clip.length > 50000 && clip.length <= 3 * 1024 * 1024, "clip is under about 3 MB");
  assert.deepEqual(Array.from(clip.subarray(0, 4)), [0x1a, 0x45, 0xdf, 0xa3], "clip has EBML magic");
  for (const width of [1440, 390])
    for (const scene of ["sunset", "rain", "ember"]) {
      const rel = `docs/assets/studio-${scene}-${width}.png`;
      assert.ok(existsSync(join(root, rel)), rel + " exists");
      assert.ok(statSync(join(root, rel)).size > 20000, rel + " is a real screenshot");
    }
});

test("v0.82.0 crashed-turn fixes are in place with real regression counts", () => {
  const dkim = read("stdlib/dkim.vel");
  assert.ok(dkim.includes("fn dkim_blank_b(field: String) -> String"));
  assert.ok(!dkim.includes("next_ok"), "dkim_blank_b no longer has the next_ok bh-style check");
  const dkimTest = read("scripts/test_dkim.mjs");
  for (const needle of [
    "DKIM b= starting with h is blanked",
    "found a valid RSA signature whose b= starts with h",
    "valid RSA DKIM with b= starting with h verifies",
    'mode == "blankb"',
  ])
    assert.ok(dkimTest.includes(needle), "test_dkim.mjs has " + needle);
  const hardening = read("scripts/test_hardening.mjs");
  assert.equal((hardening.match(/connection: "close"/g) || []).length, 2, "both hardening fetch helpers send connection close");
  const counts = read("scripts/doc_counts.mjs");
  assert.ok(counts.includes("dkim: 143,"), "dkim expected checks are 143");
  assert.ok(counts.includes("EXPECTED_NODE_TESTS = 446"), "node test count is 446");
  for (const rel of ["docs/email.html", "docs/spec/30-dkim-suppression.md", "docs/docs/spec/30-dkim-suppression.md", "docs/spec/31-rsa-signing.md", "docs/docs/spec/31-rsa-signing.md"])
    assert.ok(read(rel).includes("143 checks"), rel + " names 143 dkim checks");
  const tasks = read("TASKS.md");
  assert.ok(tasks.includes("- [x] Release v0.76.0:"), "v0.76.0 release line is marked done");
  assert.ok(tasks.includes("## Release v0.77.0 Studio scenes and WebM recording"));
});

test("v0.82.0 spec, decisions, docs and version are wired", () => {
  const spec = read("docs/spec/44-running-fixed-point-and-tide.md");
  assert.equal(spec, read("docs/docs/spec/44-running-fixed-point-and-tide.md"), "spec 44 mirror matches");
  for (const needle of [
    "44.11 v0.77.0 studio scenes and real WebM loop recording",
    "studio_rain.vel",
    "studio_ember.vel",
    "program.dispose()",
    "captureStream(0)",
    "requestFrame()",
    "MediaRecorder",
    "1,062,140 bytes",
    "0.12%",
    "240 frames",
    "7.98 s",
  ])
    assert.ok(spec.includes(needle), "spec 44 has " + needle);
  const spec42 = read("docs/spec/42-clips-and-motion.md");
  assert.equal(spec42, read("docs/docs/spec/42-clips-and-motion.md"), "spec 42 mirror matches");
  assert.ok(spec42.includes("42.17 v0.77.0 studio scenes and WebM recording"));
  assert.ok(read("docs/spec/README.md") === read("docs/docs/spec/README.md"), "spec README mirror matches");
  const decisions = read("DECISIONS.md");
  for (const id of ["D-0158:", "D-0159:", "D-0160:"])
    assert.ok(decisions.includes("## " + id), "DECISIONS has " + id);
  assert.ok(decisions.includes("WebM") && decisions.includes("program.dispose()"));
  const changelog = read("CHANGELOG.md");
  assert.ok(
    changelog.includes("## [0.82.0] - 2026-12-25") &&
      changelog.includes("studio_rain.vel") &&
      changelog.includes("1,062,140") &&
      changelog.includes("143 checks") &&
      changelog.includes('connection: "close"') &&
      changelog.includes("captureStream(0)"),
  );
  assert.ok(read("README.md").includes("## What works today (v0.82.0)") && read("CHANGELOG.md").includes("Record 8 s loop"));
  assert.ok(read("PROGRESS.md").includes("Last update: 2026-12-25 (v0.82.0)"));
  assert.ok(read("TASKS.md").includes("## Release v0.79.0 Scenes as code you can change"));
  assert.ok(read("docs/index.html").includes("cold night rain") && read("docs/index.html").includes("WebM"));
  assert.ok(read("docs/start.html").includes("v0.82.0"));
  const built = read("docs/built-data.js");
  assert.ok(built.includes('"version": "0.82.0"') && built.includes('"entryCount": 34'));
  assert.equal(JSON.parse(read("compiler/package.json")).version, "0.82.0");
  assert.ok(read("compiler/src/driver.ts").includes('VERSION = "0.82.0"'));
  assert.ok(read("editors/vscode/package.json").includes('"version": "0.82.0"'));
  assert.ok(read("scripts/install.sh").includes("0.82.0") && read("scripts/install.ps1").includes("0.82.0"));
  const check = read("scripts/check_site.mjs");
  assert.ok(check.includes("compiler version must be 0.82.0"));
  assert.ok(check.includes('missing studio scene option') && check.includes("studio recorder controls have no 390 px phone layout rules"));
  assert.ok(read("tools/webgl-check.mjs").includes('version: "0.82.0"'));
});
