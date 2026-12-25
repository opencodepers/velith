// v0.80.0 tests: studio share pack clips, real GIF export, generated gallery,
// failing clip checks, harness checks and release wiring.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, statSync, symlinkSync, unlinkSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";

const root = join(import.meta.dirname, "..", "..");
const read = (p: string) => readFileSync(join(root, p), "utf8");

function gallery(): any {
  const text = read("docs/studio-gallery-data.js");
  return JSON.parse(text.slice(text.indexOf("{"), text.lastIndexOf(";")));
}

const EXPECTED = {
  sunset: { webm: 1186296, gif: 935460, frames: 240 },
  rain: { webm: 1765685, gif: 1870730, frames: 240 },
  ember: { webm: 882733, gif: 682355, frames: 239 },
  orbit: { webm: 932198, gif: 567654, frames: 239 },
};

test("v0.80.0 four committed WebM clips have the recorded sizes, frame counts and durations", () => {
  const data = gallery();
  assert.equal(data.entries.length, 4);
  for (const id of Object.keys(EXPECTED) as Array<keyof typeof EXPECTED>) {
    const entry = data.entries.find((e: any) => e.id === id);
    assert.ok(entry, id + " gallery entry exists");
    const path = `docs/assets/studio-${id}-loop.webm`;
    assert.ok(existsSync(join(root, path)), path + " exists");
    assert.equal(statSync(join(root, path)).size, EXPECTED[id].webm, path + " byte size matches the recorded number");
    assert.equal(entry.webm.bytes, EXPECTED[id].webm, path + " gallery byte size matches");
    const head = readFileSync(join(root, path)).subarray(0, 4).toString("hex");
    assert.equal(head, "1a45dfa3", path + " has EBML magic");
    assert.equal(entry.webm.magic, "1a45dfa3");
    assert.equal(entry.webm.codec, "V_VP9");
    assert.equal(entry.webm.width, 610);
    assert.equal(entry.webm.height, 380);
    assert.equal(entry.webm.frames, EXPECTED[id].frames, path + " holds the recorded 238-240 frames");
    assert.ok(entry.webm.durationSeconds > 7.9 && entry.webm.durationSeconds < 8.1, path + " duration is about 8 s, got " + entry.webm.durationSeconds);
    assert.ok(entry.webm.bytes <= 3 * 1024 * 1024, path + " is at most about 3 MB");
  }
  const pack = spawnSync(process.execPath, ["scripts/check_studio_pack.mjs"], { cwd: root, encoding: "utf8" });
  assert.equal(pack.status, 0, "check_studio_pack passes: " + pack.stderr);
  assert.ok(pack.stdout.includes("studio pack check passed: 211 checks"), "pack check reports 211 checks");
});

test("v0.80.0 four committed GIFs are real GIF89a 320 px 100-frame 12.5 fps loops with honest limits", () => {
  const data = gallery();
  for (const id of Object.keys(EXPECTED) as Array<keyof typeof EXPECTED>) {
    const entry = data.entries.find((e: any) => e.id === id);
    const path = `docs/assets/studio-${id}-loop.gif`;
    assert.ok(existsSync(join(root, path)), path + " exists");
    assert.equal(statSync(join(root, path)).size, EXPECTED[id].gif, path + " byte size matches the recorded number");
    assert.equal(entry.gif.bytes, EXPECTED[id].gif, path + " gallery byte size matches");
    const bytes = readFileSync(join(root, path));
    assert.equal(bytes.subarray(0, 6).toString("latin1"), "GIF89a", path + " has a GIF89a header");
    assert.equal(bytes.readUInt16LE(6), 320, path + " is 320 px wide");
    assert.equal(bytes.readUInt16LE(8), 199, path + " is 199 px tall");
    assert.equal(entry.gif.width, 320);
    assert.equal(entry.gif.height, 199);
    assert.equal(entry.gif.frames, 100, path + " holds 100 frames");
    assert.equal(entry.gif.delayCs, 8, path + " uses 8 cs per frame");
    assert.equal(entry.gif.fps, 12.5);
    assert.ok(entry.gif.fps >= 12 && entry.gif.fps <= 15, "GIF fps is between 12 and 15");
    assert.equal(entry.gif.durationSeconds, 8);
    assert.equal(entry.gif.paletteEntries, 256);
    assert.equal(entry.gif.loop, true);
    assert.ok(entry.gif.bytes <= 3 * 1024 * 1024, path + " is at most about 3 MB");
    assert.ok(bytes.includes(Buffer.from("NETSCAPE2.0")), path + " loops through NETSCAPE2.0");
  }
  const html = read("docs/studio.html");
  for (const needle of [
    "GIF89a",
    "NETSCAPE2.0",
    "function lzwEncodeGif",
    "function encodeGif",
    "downloadBytes(gif, filename, \"image/gif\")",
    "takeGifFrames(",
    "id=\"st-gif\"",
    "id=\"st-gif-status\"",
    "id=\"st-gif-size\"",
    "12.5 fps",
    "per-frame adaptive palette",
    "global fallback",
    "medianCutFramePalette",
    "no audio",
    "not H.264 or AAC",
    "no server-side encoding",
    "Opus soundtrack",
  ])
    assert.ok(html.includes(needle), "studio.html has " + needle);
  const host = read("docs/velith.js");
  assert.equal(host, read("demos/velith.js"), "host helpers stay identical in docs and demos");
  for (const needle of ["GIF_WIDTH = 320", "GIF_FRAME_COUNT = 100", "captureGifFrame", "takeGifFrames: function"])
    assert.ok(host.includes(needle), "velith.js has " + needle);
});

test("v0.80.0 gallery data is generated from real files and the clip check fails on missing, wrong-duration and mismatched entries", () => {
  const data = gallery();
  assert.equal(data.version, "0.80.0");
  assert.equal(data.generatedBy, "scripts/build_studio_gallery.mjs");
  assert.equal(data.entryCount, 4);
  for (const entry of data.entries) {
    assert.ok(existsSync(join(root, entry.source.path)), entry.source.path + " exists");
    assert.equal(statSync(join(root, entry.source.path)).size, entry.source.bytes);
    assert.ok(entry.source.lines > 500);
    assert.ok(existsSync(join(root, entry.wasm.path)), entry.wasm.path + " exists");
    assert.equal(statSync(join(root, entry.wasm.path)).size, entry.wasm.bytes);
    assert.ok(entry.wasm.bytes > 100000);
    assert.ok(existsSync(join(root, entry.still.path)), entry.still.path + " exists");
    assert.equal(statSync(join(root, entry.still.path)).size, entry.still.bytes);
    assert.equal(entry.downloads.length, 3);
    for (const dl of entry.downloads) {
      assert.equal(statSync(join(root, dl.href)).size, dl.bytes, entry.id + " " + dl.kind + " download size matches disk");
      assert.ok(dl.bytes.toLocaleString("en-US").length > 0);
    }
  }
  for (const rel of ["docs/studio.html", "docs/index.html", "docs/built.html"])
    assert.ok(read(rel).includes("studio-gallery.html"), rel + " links studio-gallery.html");
  const galleryHtml = read("docs/studio-gallery.html");
  for (const needle of ["studio-gallery-data.js", "id=\"studio-gallery-grid\"", "Download WebM", "Download MP4", "Download GIF", "still frame", "Scene source file", "Wasm size", "What it proves", "Opus", "No server-side encoding", "always silent"])
    assert.ok(galleryHtml.includes(needle), "studio-gallery.html has " + needle);

  const tmp = mkdtempSync(join(tmpdir(), "velith-v078-"));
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
      import { checkStudioGallery } from ${JSON.stringify("file://" + loader)};
      import { unlinkSync, writeFileSync, readFileSync, copyFileSync } from "node:fs";
      import { join } from "node:path";
      const root = ${JSON.stringify(tmp)};
      const out = {};
      out.clean = checkStudioGallery(root).failures.length;
      unlinkSync(join(root, "docs/assets/studio-rain-loop.webm"));
      out.missing = checkStudioGallery(root).failures.map((f) => f.message);
      copyFileSync(join(root, "docs/assets/studio-sunset-loop.webm"), join(root, "docs/assets/studio-rain-loop.webm"));
      const full = readFileSync(join(root, "docs/assets/studio-ember-loop.webm"));
      writeFileSync(join(root, "docs/assets/studio-ember-loop.webm"), full.subarray(0, Math.floor(full.length / 4)));
      out.short = checkStudioGallery(root).failures.map((f) => f.message);
      writeFileSync(join(root, "docs/assets/studio-ember-loop.webm"), full);
      const dataPath = join(root, "docs/studio-gallery-data.js");
      const dataText = readFileSync(dataPath, "utf8").replace('"bytes": 935460', '"bytes": 1');
      const link = join(root, "docs/studio-gallery-mutated.js");
      writeFileSync(dataPath, dataText);
      out.mismatch = checkStudioGallery(root).failures.map((f) => f.message);
      console.log(JSON.stringify(out));
    `;
    const run = spawnSync(process.execPath, ["--input-type=module", "-e", script], { cwd: root, encoding: "utf8" });
    assert.equal(run.status, 0, "negative check harness ran: " + run.stderr);
    const result = JSON.parse(run.stdout.trim().split(/\r?\n/).pop() ?? "");
    assert.equal(result.clean, 0, "clean temp tree passes");
    assert.ok(result.missing.some((m: string) => /studio gallery file missing: docs\/assets\/studio-rain-loop\.webm|rain: committed WebM clip missing/.test(m)), "missing clip fails the check: " + result.missing);
    assert.ok(result.short.some((m: string) => /ember: committed WebM (must hold 240 frames|duration must be about 8 s|header magic|seam diff)/.test(m)), "truncated wrong-duration clip fails the check: " + result.short);
    assert.ok(result.mismatch.some((m: string) => /stale|does not match|disagrees/.test(m)), "gallery entry mismatch fails the check: " + result.mismatch);
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
});

test("v0.80.0 browser harness records all scenes and reads the real downloaded GIF bytes", () => {
  const harness = read("tools/webgl-check.mjs");
  for (const needle of [
    'version: "0.80.0"',
    "function analyzeGif(file, expectW = 320)",
    "const recordScenes = [[\"sunset\", \"Sunset crystal\", \"demos/studio.vel\"], [\"rain\", \"Cold night rain\", \"demos/studio_rain.vel\"], [\"ember\", \"Warm ember ring\", \"demos/studio_ember.vel\"], [\"orbit\", \"Slow orbit\", \"demos/studio_orbit.vel\"]]",
    "await page.click(\"#st-gif\")",
    "studio: GIF export downloads ${gifName}",
    "studio: GIF download has the real GIF89a header",
    "studio: GIF holds 100 decoded frames at about 12.5 fps",
    "studio: GIF frame delay is 8 cs (12.5 fps) across an 8 s loop",
    "studio: GIF has a 256-entry global fallback palette and loops forever",
    "studio: adaptive GIF writes 100 local 256-colour palettes",
    "studio: global fallback GIF uses the 216-colour cube",
    "studio: a decoded mid-GIF frame is not blank",
    "clip.audio && clip.audio.codec === \"opus\" && clip.audio.channels === 2 && clip.audio.sampleRate === 48000",
    "const replace = !existsSync(committed) || clip.size <= Math.floor(statSync(committed).size * 0.9) || !existingAudio || existingAudio.codec !== \"opus\"",
    "if (!existsSync(committedGif)) {",
    "const keepSmaller = gif.size < existingSize",
  ])
    assert.ok(harness.includes(needle), "webgl-check has " + needle);
});

test("v0.80.0 spec, decisions, docs, built data and version are wired", () => {
  const spec44 = read("docs/spec/44-running-fixed-point-and-tide.md");
  assert.equal(spec44, read("docs/docs/spec/44-running-fixed-point-and-tide.md"), "spec 44 mirror matches");
  for (const needle of [
    "44.12 v0.78.0 studio share pack: all scene clips, real GIF export and generated gallery",
    "1,663,491 bytes",
    "791,188 bytes",
    "1,062,140 bytes",
    "949,059 bytes",
    "1,902,440 bytes",
    "691,538 bytes",
    "814,360 bytes",
    "572,586 bytes",
    "GIF89a",
    "12.5 fps",
    "256-entry",
    "216 colours",
    "studio-gallery-data.js",
    "studio-gallery.html",
    "scripts/check_studio_pack.mjs",
  ])
    assert.ok(spec44.includes(needle), "spec 44 has " + needle);
  const spec42 = read("docs/spec/42-clips-and-motion.md");
  assert.equal(spec42, read("docs/docs/spec/42-clips-and-motion.md"), "spec 42 mirror matches");
  assert.ok(spec42.includes("42.18 v0.78.0 studio share pack formats (D-0161 to D-0163)"));
  assert.equal(read("docs/spec/README.md"), read("docs/docs/spec/README.md"), "spec README mirror matches");
  const decisions = read("DECISIONS.md");
  for (const id of ["D-0161:", "D-0162:", "D-0163:"]) assert.ok(decisions.includes("## " + id), "DECISIONS has " + id);
  const changelog = read("CHANGELOG.md");
  assert.ok(changelog.includes("## [0.80.0] - 2026-12-25") && changelog.includes("GIF89a") && changelog.includes("1,663,491") && changelog.includes("1,902,440"));
  assert.ok(read("README.md").includes("## What works today (v0.80.0)"));
  assert.ok(read("PROGRESS.md").includes("Last update: 2026-12-25 (v0.80.0)"));
  assert.ok(read("TASKS.md").includes("## Release v0.79.0 Scenes as code you can change"));
  assert.ok(read("scripts/doc_counts.mjs").includes("EXPECTED_NODE_TESTS = 446"));
  const built = read("docs/built-data.js");
  assert.ok(built.includes('"version": "0.80.0"') && built.includes('"entryCount": 34'), "built data is 0.80.0 with 34 entries");
  assert.ok(built.includes("generated studio gallery") && built.includes("in-page GIF89a LZW encoder") && built.includes("studio_orbit.wasm"), "built data studio entry mentions the generated gallery, GIF encoder and orbit wasm");
  assert.equal(JSON.parse(read("compiler/package.json")).version, "0.80.0");
  assert.ok(read("compiler/src/driver.ts").includes('VERSION = "0.80.0"'));
  assert.ok(read("editors/vscode/package.json").includes('"version": "0.80.0"'));
  assert.ok(read("scripts/install.sh").includes("0.80.0") && read("scripts/install.ps1").includes("0.80.0"));
  assert.ok(read("scripts/check_site.mjs").includes("compiler version must be 0.80.0"));
  for (const page of ["docs/studio.html", "docs/start.html"])
    assert.ok(read(page).includes("0.80.0"), page + " is at 0.80.0");
  assert.ok(gallery().version === "0.80.0" && read("docs/studio-gallery.html").includes("studio-gallery-data.js"), "studio gallery renders generated 0.80.0 data");
});
