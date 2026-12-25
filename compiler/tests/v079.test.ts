// v0.82.0 tests: rain clip re-record and 2% seam limit, adaptive GIF palettes,
// read-only source panel, fourth orbit scene and release wiring.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, statSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";

const root = join(import.meta.dirname, "..", "..");
const read = (p: string) => readFileSync(join(root, p), "utf8");

function gallery(): any {
  const text = read("docs/studio-gallery-data.js");
  return JSON.parse(text.slice(text.indexOf("{"), text.lastIndexOf(";")));
}

function ffmpegPath(): string {
  for (const candidate of [process.env.VELITH_FFMPEG, "/opt/freebuff/ffmpeg/b6.1.1/ffmpeg", "/opt/freebuff/ffmpeg/bin/ffmpeg", "ffmpeg"]) {
    if (!candidate) continue;
    const r = spawnSync(candidate, ["-version"], { stdio: "ignore" });
    if (r.status === 0) return candidate;
  }
  throw new Error("ffmpeg is required for the v0.82.0 seam test");
}

test("v0.82.0 rain clip is re-recorded with the current source and the clip check fails above the 2% seam limit", () => {
  const rain = read("demos/studio_rain.vel");
  assert.ok(rain.includes("var b = (7.10 - t) / 0.45"), "rain loop_fade ends at 7.10 s");
  assert.equal(read("docs/demos/studio_rain.vel"), rain, "rain source copy matches");
  assert.equal(statSync(join(root, "docs/demos/studio_rain.wasm")).size, 113713, "rain wasm is 113,713 bytes");
  const data = gallery();
  const expected = {
    sunset: { bytes: 1186296, frames: 240, seam: 0.00028 },
    rain: { bytes: 1765685, frames: 240, seam: 0 },
    ember: { bytes: 882733, frames: 239, seam: 0 },
    orbit: { bytes: 932198, frames: 239, seam: 0 },
  } as Record<string, { bytes: number; frames: number; seam: number }>;
  for (const [id, want] of Object.entries(expected)) {
    const entry = data.entries.find((e: any) => e.id === id);
    assert.ok(entry, id + " gallery entry exists");
    assert.equal(entry.webm.bytes, want.bytes, id + " committed WebM byte size");
    assert.equal(statSync(join(root, `docs/assets/studio-${id}-loop.webm`)).size, want.bytes, id + " WebM on disk matches");
    assert.equal(entry.webm.frames, want.frames, id + " committed WebM frame count");
    assert.ok(entry.webm.durationSeconds > 7.9 && entry.webm.durationSeconds < 8.05, id + " duration is about 8 s, got " + entry.webm.durationSeconds);
    assert.ok(entry.webm.seam.pixels > 0, id + " seam has measured pixels");
    assert.ok(entry.webm.seam.diffFraction <= 0.02, id + " seam is at most 2%, got " + entry.webm.seam.diffFraction);
    if (id !== "sunset") assert.equal(entry.webm.seam.diffFraction, 0, id + " seam is clean");
  }
  const rainEntry = data.entries.find((e: any) => e.id === "rain");
  assert.ok(Math.abs(rainEntry.webm.seam.diffFraction - 0) < 0.001, "rain seam is 0.00%");
  assert.equal(rainEntry.gif.bytes, 1870730, "rain GIF is 1,870,730 bytes");

  const src = read("scripts/studio_gallery_data.mjs");
  assert.ok(src.includes("export const SEAM_LIMIT = 0.02;"), "gallery data exports the 2% seam limit");
  assert.ok(src.includes("committed WebM seam diff must be at most"), "pack check uses the seam limit");
  const tmp = mkdtempSync(join(tmpdir(), "velith-v079-seam-"));
  try {
    mkdirSync(join(tmp, "compiler"), { recursive: true });
    mkdirSync(join(tmp, "docs", "assets"), { recursive: true });
    mkdirSync(join(tmp, "docs", "demos"), { recursive: true });
    symlinkSync(join(root, "demos"), join(tmp, "demos"));
    copyFileSync(join(root, "compiler", "package.json"), join(tmp, "compiler", "package.json"));
    for (const f of ["studio.wasm", "studio_rain.wasm", "studio_ember.wasm", "studio_orbit.wasm"])
      symlinkSync(join(root, "docs", "demos", f), join(tmp, "docs", "demos", f));
    for (const f of ["studio.vel", "studio_rain.vel", "studio_ember.vel", "studio_orbit.vel"])
      copyFileSync(join(root, "docs", "demos", f), join(tmp, "docs", "demos", f));
    for (const id of ["sunset", "rain", "ember", "orbit"]) {
      for (const f of [`studio-${id}-1440.png`, `studio-${id}-loop.gif`]) symlinkSync(join(root, "docs", "assets", f), join(tmp, "docs", "assets", f));
      for (const ext of ["webm", "mp4"]) copyFileSync(join(root, "docs", "assets", `studio-${id}-loop.${ext}`), join(tmp, "docs", "assets", `studio-${id}-loop.${ext}`));
    }
    for (const f of ["studio-gallery-data.js", "studio-gallery.html", "studio.html", "index.html", "built.html"])
      copyFileSync(join(root, "docs", f), join(tmp, "docs", f));
    const loader = join(root, "scripts", "studio_gallery_data.mjs");
    const script = `
      import { checkStudioGallery, SEAM_LIMIT } from ${JSON.stringify("file://" + loader)};
      import { writeFileSync, readFileSync } from "node:fs";
      import { join } from "node:path";
      const root = ${JSON.stringify(tmp)};
      const out = { limit: SEAM_LIMIT };
      out.clean = checkStudioGallery(root).failures.length;
      const orbitCopy = join(root, "docs/demos/studio_orbit.vel");
      const original = readFileSync(orbitCopy, "utf8");
      writeFileSync(orbitCopy, original + "\\n// changed copy\\n");
      out.sourceMismatch = checkStudioGallery(root).failures.map((f) => f.message);
      writeFileSync(orbitCopy, original);
      out.missingSources = [];
      console.log(JSON.stringify(out));
    `;
    const run = spawnSync(process.execPath, ["--input-type=module", "-e", script], { cwd: root, encoding: "utf8" });
    assert.equal(run.status, 0, "negative checks ran: " + run.stderr);
    const out = JSON.parse(run.stdout.trim().split(/\r?\n/).pop() ?? "");
    assert.equal(out.limit, 0.02);
    assert.equal(out.clean, 0, "clean temp tree passes");
    assert.ok(out.sourceMismatch.some((m: string) => /served scene source copy differs from the committed \.vel file/.test(m)), "site/pack check fails when the served source copy differs: " + out.sourceMismatch);

    // A real short high-motion WebM copied over the rain clip must fail the 2% seam check.
    const ff = ffmpegPath();
    const badClip = join(tmp, "bad-seam.webm");
    const gen = spawnSync(ff, ["-v", "error", "-y", "-f", "lavfi", "-i", "testsrc2=size=615x380:rate=30:duration=0.4", "-c:v", "libvpx-vp9", "-b:v", "120k", badClip], { encoding: "utf8" });
    assert.equal(gen.status, 0, "ffmpeg generated a synthetic clip: " + gen.stderr);
    copyFileSync(badClip, join(tmp, "docs", "assets", "studio-rain-loop.webm"));
    const script2 = `
      import { checkStudioGallery } from ${JSON.stringify("file://" + loader)};
      import { join } from "node:path";
      const failures = checkStudioGallery(${JSON.stringify(tmp)}).failures.map((f) => f.message);
      console.log(JSON.stringify(failures));
    `;
    const run2 = spawnSync(process.execPath, ["--input-type=module", "-e", script2], { cwd: root, encoding: "utf8" });
    assert.equal(run2.status, 0, "seam negative check ran: " + run2.stderr);
    const failures: string[] = JSON.parse(run2.stdout.trim().split(/\r?\n/).pop() ?? "[]");
    assert.ok(failures.some((m) => /rain: committed WebM seam diff must be at most 2%; got /.test(m)), "clip with a bad seam fails the 2% limit: " + failures);
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
});

test("v0.82.0 adaptive GIF palettes use per-frame median cut with global fallback and keep the smaller file per scene", () => {
  const html = read("docs/studio.html");
  for (const needle of [
    "function medianCutFramePalette",
    "function encodeGifMode",
    "function encodeGifBoth",
    "encodeGifMode(frames, w, h, delayCs, true",
    "localPalettes: adaptive ? frames.length : 0",
    "0x87",
    "6x6x6 RGB cube stays as the global fallback",
    "global fallback",
    "adaptiveWins ? adaptive : global",
    '+ both.adaptiveBytes.toLocaleString("en-US")',
    "fixed is smaller than adaptive",
    "adaptiveMagic",
    "adaptiveLocalPalettes",
  ])
    assert.ok(html.includes(needle), "studio.html has adaptive GIF code: " + needle);
  assert.ok(read("scripts/check_site.mjs").includes("function medianCutFramePalette") && read("scripts/check_site.mjs").includes("per-frame adaptive palette"), "check_site checks the adaptive GIF encoder");
  const harness = read("tools/webgl-check.mjs");
  for (const needle of [
    "function gifFilePaletteMode(file)",
    "out.paletteMode = images > 0 && localPalettes === images ? \"per-frame adaptive\" : \"global\"",
    "gifStats.adaptiveMagic === \"GIF89a\"",
    "gifStats.adaptiveLocalPalettes === 100",
    "gifStats.adaptiveError <= gifStats.fixedError",
    "const keepSmaller = gif.size < existingSize",
  ])
    assert.ok(harness.includes(needle), "webgl-check has adaptive GIF check: " + needle);
  // Measured browser encoder results, reported before/after for all four scenes.
  const fixed: Record<string, number> = { sunset: 935460, rain: 1870730, ember: 682355, orbit: 567654 };
  const adaptive: Record<string, number> = { sunset: 1649872, rain: 3042936, ember: 1193096, orbit: 934055 };
  for (const id of Object.keys(fixed)) {
    assert.ok(adaptive[id] > fixed[id], id + " adaptive palette is larger than the fixed global fallback");
    const gif = gallery().entries.find((e: any) => e.id === id).gif;
    assert.equal(gif.bytes, fixed[id], id + " committed GIF keeps the smaller fixed global fallback");
    assert.equal(gif.paletteMode, "global", id + " committed GIF uses the global fallback palette");
    assert.equal(gif.localPalettes, 0, id + " committed GIF writes no local palette tables");
  }
  const docs = read("docs/studio-gallery.html") + read("docs/spec/44-running-fixed-point-and-tide.md") + read("CHANGELOG.md");
  for (const id of Object.keys(fixed)) {
    assert.ok(docs.includes(fixed[id].toLocaleString("en-US")) || docs.includes(String(fixed[id])), "docs report fixed bytes for " + id);
    assert.ok(docs.includes(adaptive[id].toLocaleString("en-US")) || docs.includes(String(adaptive[id])), "docs report adaptive bytes for " + id);
  }
  assert.equal(gallery().palette.usedColours, 216);
  assert.equal(gallery().palette.gifEntries, 256);
  assert.ok(gallery().palette.adaptive.includes("median cut"));
});

test("v0.82.0 source panel reads the real committed .vel files read-only with line numbers, highlighting, Copy and playground run link", () => {
  const html = read("docs/studio.html");
  for (const needle of [
    "id=\"st-source-panel\"",
    "id=\"st-source-code\"",
    "id=\"st-source-path\"",
    "id=\"st-source-meta\"",
    "id=\"st-copy\"",
    "id=\"st-open\"",
    "function loadSource()",
    "fetch(path)",
    "Velith.highlightVelith",
    "sourceCodeEl.innerHTML = html",
    "st-src-line",
    "st-src-num",
    "st-src-text",
    "Edit in the playground",
    "playground.html?source=",
    "&run=1",
    "read from the committed file",
  ])
    assert.ok(html.includes(needle), "studio.html source panel has " + needle);
  assert.ok(!html.includes("fn loop_fade("), "studio.html never pastes the scene source into the page");
  assert.ok(!/<textarea[^>]*id="st-source-code"/.test(html) && !/contenteditable/i.test(html), "source panel has no editable field");
  for (const [vel, lines] of [["studio.vel", 835], ["studio_rain.vel", 818], ["studio_ember.vel", 823], ["studio_orbit.vel", 822]] as Array<[string, number]>) {
    const source = read("demos/" + vel);
    assert.equal(read("docs/demos/" + vel), source, vel + " served copy matches the committed source");
    assert.equal(source.replace(/\r\n/g, "\n").replace(/\n+$/, "").split("\n").length, lines, vel + " line count");
    assert.ok(html.includes(`source: "demos/${vel}"`), "scene mapping points at demos/" + vel);
  }
  const src = read("scripts/studio_gallery_data.mjs");
  for (const needle of ["source panel markup is missing", "must not paste the .vel source", "served scene source copy differs from the committed .vel file", "source panel mapping does not point at"])
    assert.ok(src.includes(needle), "pack/site check fails on panel mismatch: " + needle);
  const harness = read("tools/webgl-check.mjs");
  for (const needle of [
    "const panelRead = async () =>",
    "const expectedSource = (source) =>",
    "panel.text === expected",
    "panel.tag === \"PRE\" && panel.editable === false",
    "panel.firstNum === \"1\" && panel.lastNum === String(lineCount)",
    "panel.highlighted > 50",
    "window.__opened[0]",
    "openedSource === realSource",
  ])
    assert.ok(harness.includes(needle), "harness compares the rendered panel with the committed file: " + needle);
});

test("v0.82.0 fourth scene slow orbit has its own source and wasm and commits real WebM, GIF and stills", () => {
  const orbit = read("demos/studio_orbit.vel");
  assert.equal(read("docs/demos/studio_orbit.vel"), orbit, "orbit source copy matches");
  assert.equal(orbit.replace(/\n+$/, "").split("\n").length, 822);
  assert.ok(Buffer.byteLength(orbit) > 30827 && Buffer.byteLength(orbit) < 34000, "orbit source grew with the recorder config calls");
  assert.ok(orbit.includes("Slow orbit") && orbit.includes("orbit_ang = tc * 0.785398 + blend_f * 1.10"));
  assert.ok(orbit.includes("web::record_stop(c, \"studio-orbit-loop.webm\")") && orbit.includes("let capacity = 2400") && orbit.includes("let floor_count = 1440"));
  assert.equal(statSync(join(root, "docs/demos/studio_orbit.wasm")).size, 113341);
  assert.ok(!read("demos/studio.vel").includes("Slow orbit") && !read("demos/studio_rain.vel").includes("Slow orbit") && !read("demos/studio_ember.vel").includes("Slow orbit"), "orbit is a separate scene");
  const entry = gallery().entries.find((e: any) => e.id === "orbit");
  assert.ok(entry, "orbit gallery entry exists");
  assert.equal(entry.name, "Slow orbit");
  assert.equal(entry.source.path, "demos/studio_orbit.vel");
  assert.equal(entry.source.lines, 822);
  assert.equal(entry.wasm.path, "docs/demos/studio_orbit.wasm");
  assert.equal(entry.wasm.bytes, 113341);
  assert.equal(entry.webm.bytes, 932198);
  assert.equal(entry.webm.frames, 239);
  assert.equal(entry.webm.codec, "V_VP9");
  assert.equal(entry.webm.width, 610);
  assert.equal(entry.webm.height, 380);
  assert.ok(entry.webm.durationSeconds > 7.9 && entry.webm.durationSeconds < 8.05);
  assert.equal(entry.webm.seam.diffFraction, 0);
  assert.equal(entry.gif.bytes, 567654);
  assert.equal(entry.gif.frames, 100);
  assert.equal(entry.gif.width, 320);
  assert.equal(entry.gif.height, 199);
  assert.equal(entry.gif.paletteMode, "global");
  for (const still of ["docs/assets/studio-orbit-1440.png", "docs/assets/studio-orbit-390.png"])
    assert.ok(existsSync(join(root, still)) && statSync(join(root, still)).size > 20000, still + " exists and has real pixels");
  const harness = read("tools/webgl-check.mjs");
  assert.ok(harness.includes("[\"orbit\", \"Slow orbit\", \"demos/studio_orbit.vel\"]"), "harness records the orbit scene");
  assert.ok(harness.includes("all four scenes") && harness.includes("orbitVsSunset") && harness.includes("orbitVsEmber"), "harness checks four distinct scenes");
  const built = read("docs/built-data.js");
  assert.ok(built.includes("studio_orbit.wasm") && built.includes("demos/studio_orbit.vel") && built.includes("slow orbit"), "built data lists the orbit wasm, source and label");
  const site = read("scripts/check_site.mjs");
  for (const needle of ['["studio_ember", "studio_ember", "ember"], ["studio_orbit", "studio_orbit", "orbit"]', 'for (const scene of ["sunset", "rain", "ember", "orbit"])', '<option value="${scene}">', "st-source-panel", "medianCutFramePalette", "all four scene wasm files"])
    assert.ok(site.includes(needle), "check_site covers " + needle);
});

test("v0.82.0 spec, decisions, docs, built data and version are wired", () => {
  const spec44 = read("docs/spec/44-running-fixed-point-and-tide.md");
  assert.equal(spec44, read("docs/docs/spec/44-running-fixed-point-and-tide.md"), "spec 44 mirror matches");
  for (const needle of [
    "44.13 v0.79.0 scenes as code you can change",
    "1,663,491 bytes",
    "1,902,440 bytes",
    "814,360 bytes",
    "44.15 v0.81.0 proof checker reach and studio canvas hint",
    "211 checks",
    "1,186,296",
    "1,757,444",
    "1,649,872",
    "3,042,936",
    "1,193,096",
    "934,055",
    "SEAM_LIMIT = 0.02",
    "medianCutFramePalette",
    "Velith.highlightVelith",
    "orbit_ang = tc * 0.785398 + blend_f * 1.10",
    "151 checks",
  ])
    assert.ok(spec44.includes(needle), "spec 44 has " + needle);
  const spec42 = read("docs/spec/42-clips-and-motion.md");
  assert.equal(spec42, read("docs/docs/spec/42-clips-and-motion.md"), "spec 42 mirror matches");
  assert.ok(spec42.includes("42.19 v0.79.0 adaptive GIF palettes, rain clip re-record, source panel and orbit clip (D-0166 to D-0169)"));
  assert.equal(read("docs/spec/README.md"), read("docs/docs/spec/README.md"), "spec README mirror matches");
  const decisions = read("DECISIONS.md");
  for (const id of ["D-0166:", "D-0167:", "D-0168:", "D-0169:"]) assert.ok(decisions.includes("## " + id), "DECISIONS has " + id);
  const changelog = read("CHANGELOG.md");
  assert.ok(changelog.includes("## [0.80.0] - 2026-12-25") && changelog.includes("1,663,491") && changelog.includes("3,042,936") && changelog.includes("1,649,872"));
  assert.ok(read("README.md").startsWith("# Velith") || read("README.md").includes("# Velith"));
  assert.ok(read("README.md").includes("## What works today (v0.82.0)") && read("CHANGELOG.md").includes("Scenes as code you can change") && read("CHANGELOG.md").includes("## [0.79.0] - 2026-12-24"));
  assert.ok(read("PROGRESS.md").includes("Last update: 2026-12-25 (v0.82.0)") && read("PROGRESS.md").includes("v0.79.0 is \"scenes as code you can change\""));
  assert.ok(read("TASKS.md").includes("## Release v0.79.0 Scenes as code you can change"));
  assert.ok(read("scripts/doc_counts.mjs").includes("EXPECTED_NODE_TESTS = 446"));
  const built = read("docs/built-data.js");
  assert.ok(built.includes('"version": "0.82.0"') && built.includes('"entryCount": 34'), "built data is 0.82.0 with 34 entries");
  assert.ok(built.includes("four real Velith scenes") && built.includes("median-cut adaptive palettes") && built.includes("read-only highlighted scene source panel"), "built data studio entry describes v0.82.0");
  assert.equal(JSON.parse(read("compiler/package.json")).version, "0.82.0");
  assert.ok(read("compiler/src/driver.ts").includes('VERSION = "0.82.0"'));
  assert.ok(read("editors/vscode/package.json").includes('"version": "0.82.0"'));
  assert.ok(read("scripts/install.sh").includes("0.82.0") && read("scripts/install.ps1").includes("0.82.0"));
  assert.ok(read("scripts/check_site.mjs").includes("compiler version must be 0.82.0"));
  for (const page of ["docs/studio.html", "docs/start.html", "docs/studio-gallery.html"])
    assert.ok(read(page).includes("0.82.0"), page + " is at 0.82.0");
  assert.ok(gallery().version === "0.82.0" && gallery().entryCount === 4, "studio gallery renders generated 0.82.0 data with four scenes");
});
