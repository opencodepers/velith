// Real-browser WebGL proof harness (v0.72).
// Starts headless Chromium through Playwright with SwiftShader WebGL, serves
// the local docs/ copy over a static server, loads the real pages, samples
// real screenshots, fires a real context loss/restore and checks that the
// timeline animation page moves, pauses, scrubs and reports no errors.
//
// Usage: node tools/webgl-check.mjs [--base-url http://...] [--out tools/webgl-out]
// Exits 0 for PASS, 1 for FAIL. If Playwright or Chromium is unavailable it
// prints SKIP and writes a report with status SKIP (never a silent pass).
import { createServer } from "node:http";
import { createRequire } from "node:module";
import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { execFileSync, spawnSync } from "node:child_process";
import { extname, join, normalize, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(fileURLToPath(new URL("..", import.meta.url)));
const docs = join(root, "docs");
const require = createRequire(join(root, "compiler", "package.json"));

const args = process.argv.slice(2);
const shotsDir = join(root, "tools", "screenshots");
let baseArg = null;
let outDir = join(root, "tools", "webgl-out");
for (let i = 0; i < args.length; i++) {
  if (args[i] === "--base-url") baseArg = args[++i];
  if (args[i] === "--out") outDir = resolve(args[++i]);
}
mkdirSync(outDir, { recursive: true });
mkdirSync(shotsDir, { recursive: true });

const report = {
  tool: "tools/webgl-check.mjs",
  version: "0.88.0",
  startedAt: new Date().toISOString(),
  mode: baseArg ? "published" : "local-docs-static-server",
  status: "FAIL",
  browser: null,
  launch: null,
  pages: {},
  contextLoss: null,
  vaoBench: null,
  animation: null,
  motion: null,
  studio: null,
  studioScenes: null,
  phoneWidth: null,
  heroLayout: null,
  fpsGuard: null,
  drawSpeed: null,
  selfTest: null,
  misses: [],
  errors: [],
};

function writeReport() {
  report.finishedAt = new Date().toISOString();
  writeFileSync(join(outDir, "report.json"), JSON.stringify(report, null, 2) + "\n");
}

function printSkip(reason) {
  report.status = "SKIP";
  report.misses.push(reason);
  writeReport();
  console.log("WebGL browser check SKIP: " + reason);
  console.log("Report: " + join(outDir, "report.json"));
  process.exit(0);
}

let chromium = null;
try {
  chromium = require("playwright").chromium;
} catch (e) {
  printSkip("Playwright is not installed (run `npm install --no-save playwright` and `npx playwright install chromium` in compiler/).");
}

const mime = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".wasm": "application/wasm",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".txt": "text/plain; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".md": "text/markdown; charset=utf-8",
  ".velanim": "text/plain; charset=utf-8",
};

function startServer() {
  return new Promise((resolveServer, reject) => {
    const server = createServer((req, res) => {
      try {
        const urlPath = decodeURIComponent((req.url || "/").split("?")[0]);
        let rel = normalize(urlPath).replace(/^([/\\])+/, "");
        if (rel === "" || rel.endsWith("/")) rel += "index.html";
        const path = resolve(docs, rel);
        if (!path.startsWith(docs) || !existsSync(path)) {
          res.writeHead(404, { "content-type": "text/plain" });
          res.end("not found: " + urlPath);
          return;
        }
        res.writeHead(200, {
          "content-type": mime[extname(path)] || "application/octet-stream",
          "cache-control": "no-store",
        });
        res.end(readFileSync(path));
      } catch (e) {
        res.writeHead(500, { "content-type": "text/plain" });
        res.end(String(e && e.message ? e.message : e));
      }
    });
    server.on("error", reject);
    server.listen(0, "127.0.0.1", () => resolveServer(server));
  });
}

class Checks {
  constructor(label) {
    this.label = label;
    this.items = [];
  }
  ok(cond, name, detail) {
    this.items.push({ name, pass: !!cond, detail: detail === undefined ? null : detail });
    return !!cond;
  }
  eq(actual, expected, name) {
    return this.ok(actual === expected, name, { actual, expected });
  }
  result() {
    const failed = this.items.filter((i) => !i.pass);
    return { label: this.label, pass: failed.length === 0, total: this.items.length, failed: failed.length, checks: this.items };
  }
}

// Assertions for the field page metrics. Kept as a pure function so the
// self-test can feed a deliberately wrong value through the exact same path.
function assertFieldPage(checks, state, metrics) {
  checks.ok(state.hasWebgl, "WebGL context exists on the live canvas", state.contextType || null);
  checks.ok(state.countText === "5000 inst", "page reports 5000 instances", { countText: state.countText });
  checks.ok(state.pathText.length > 0 && !/^--/.test(state.pathText), "page reports the instancing path", { pathText: state.pathText });
  checks.ok(/^(ANGLE_instanced_arrays|fallback draw loop|VAO|WebGL 2|WebGL 1)/.test(state.pathText) && /(WebGL|VAO|ANGLE|fallback)/.test(state.pathText), "instancing path text names the live path", { pathText: state.pathText });
  const ms = state.msText.match(/^(\d+(?:\.\d+)?) ms$/);
  const fps = state.fpsText.match(/^(\d+)$/);
  checks.ok(!!ms && Number(ms[1]) > 0, "frame time is a real measured number in ms", { msText: state.msText });
  checks.ok(!!fps && Number(fps[1]) > 0, "fps is a real measured number", { fpsText: state.fpsText });
  checks.ok(state.status.includes("ground texture 64x64"), "ground texture is on", { status: state.status });
  checks.ok(state.status.includes("post effect on (FBO 320x240)"), "post effect is on", { status: state.status });
  checks.ok(metrics && metrics.width > 0 && metrics.height > 0, "canvas screenshot has pixels", metrics);
  checks.ok(metrics && metrics.distinctColors >= 12, "canvas is not blank: distinct colour spread", { distinctColors: metrics && metrics.distinctColors, floor: 12 });
  checks.ok(metrics && metrics.nonBackgroundFraction >= 0.04, "canvas is not blank: non-background coverage", { nonBackgroundFraction: metrics && metrics.nonBackgroundFraction, floor: 0.04 });
  checks.ok(state.texText === "image file", "ground texture loaded from the image file", { texText: state.texText });
  checks.ok(/^\d+ objects$/.test(state.objectsText || "") && parseInt(state.objectsText, 10) > 0, "live GL object count is reported", { objectsText: state.objectsText });
  checks.ok(/^\d+$/.test(state.pixelText || "") && parseInt(state.pixelText, 10) > 0, "framebuffer pixel readback is non-zero", { pixelText: state.pixelText });
  if (state.pathText.includes("WebGL 2")) checks.ok(state.contextType === "webgl2", "WebGL2 path matches a live WebGL2 context", { contextType: state.contextType });
  if (state.pathText.includes("VAO")) checks.ok(/\+ VAO/.test(state.pathText), "VAO path is reported", { pathText: state.pathText });
  if (state.pathText.includes("Uint32")) checks.ok(/\+ Uint32/.test(state.pathText), "32-bit index path is reported", { pathText: state.pathText });
}

function assertCubePage(checks, state, metrics) {
  checks.ok(state.hasWebgl, "WebGL context exists on the live canvas", state.contextType || null);
  checks.ok(state.status.includes("WebGL ready"), "cube page reports WebGL ready", { status: state.status });
  const ms = state.msText.match(/^(\d+(?:\.\d+)?) ms$/);
  checks.ok(!!ms && Number(ms[1]) > 0, "cube frame time is a real measured number in ms", { msText: state.msText });
  checks.ok(metrics && metrics.width > 0 && metrics.height > 0, "cube canvas screenshot has pixels", metrics);
  checks.ok(metrics && metrics.distinctColors >= 8, "cube canvas is not blank: distinct colour spread", { distinctColors: metrics && metrics.distinctColors, floor: 8 });
  checks.ok(metrics && metrics.nonBackgroundFraction >= 0.02, "cube canvas is not blank: non-background coverage", { nonBackgroundFraction: metrics && metrics.nonBackgroundFraction, floor: 0.02 });
}

function assertAnimPage(checks, state, metrics) {
  checks.ok(state.hasWebgl, "animation: WebGL context exists on the live canvas", state.contextType || null);
  checks.ok(state.status.includes("Animation ready"), "animation: page reports ready", { status: state.status });
  checks.ok(state.status.includes("clips grid.velanim and bloom.velanim loaded via fetch and parsed by std::clip"), "animation: both clip files loaded and parsed at runtime", { status: state.status });
  checks.ok(state.animInst === "2400 inst", "animation: page reports 2400 instances", { animInst: state.animInst });
  checks.ok(/^(WebGL 2 native instancing|ANGLE instancing|fallback draw loop)/.test(state.animPath || "") && /(WebGL|ANGLE|fallback)/.test(state.animPath || ""), "animation: path text names the live path", { animPath: state.animPath });
  if ((state.animPath || "").includes("WebGL 2")) checks.ok(state.contextType === "webgl2", "animation: WebGL2 path matches a live WebGL2 context", { contextType: state.contextType });
  const ms = (state.msText || "").match(/^(\d+(?:\.\d+)?) ms$/);
  const fps = (state.fpsText || "").match(/^(\d+)$/);
  checks.ok(!!ms && Number(ms[1]) > 0, "animation: frame time is a real measured number in ms", { msText: state.msText });
  checks.ok(!!fps && Number(fps[1]) > 0, "animation: fps is a real measured number", { fpsText: state.fpsText });
  checks.ok(/^(playing|paused) /.test(state.animState || ""), "animation: state readout names clock state, speed and loop", { animState: state.animState });
  checks.ok(/^\d+(\.\d+)? s$/.test(state.animTime || ""), "animation: clock time is shown", { animTime: state.animTime });
  checks.ok(/wave .*twist .*breath .*hue .*pulse .*lift/.test(state.animValues || ""), "animation: sampled timeline values are shown", { animValues: state.animValues });
  checks.ok(/seq .*handle/.test(state.animValues || ""), "animation: sequence accent and per-key handle values are shown", { animValues: state.animValues });
  checks.ok(state.animMode === "frame delta", "animation: clock mode starts as frame delta", { animMode: state.animMode });
  checks.ok(state.animEvent === "none", "animation: event readout starts at none", { animEvent: state.animEvent });
  checks.ok(metrics && metrics.width > 0 && metrics.height > 0, "animation: canvas screenshot has pixels", metrics && { width: metrics.width, height: metrics.height });
  checks.ok(metrics && metrics.distinctColors >= 28, "animation: canvas is not blank on distinct colour spread", { distinctColors: metrics && metrics.distinctColors, floor: 28 });
  checks.ok(metrics && metrics.nonBackgroundFraction >= 0.1, "animation: canvas is not blank on non-background coverage", { nonBackgroundFraction: metrics && metrics.nonBackgroundFraction, floor: 0.1 });
  checks.ok(metrics && metrics.meanLuma > 12, "animation: canvas is not near black", { meanLuma: metrics && metrics.meanLuma, floor: 12 });
}

// Pure animation-motion assertions. The self-test feeds wrong values through
// this same function and requires it to fail.
function assertAnimMotion(checks, m) {
  checks.ok(m.playingDiff > 0.01, "animation: pixels differ between two sampled times while playing", { playingDiff: m.playingDiff, floor: 0.01 });
  checks.ok(m.playingTimeChanged, "animation: clock time advances while playing", { before: m.playingTimeBefore, after: m.playingTimeAfter });
  checks.ok(m.pausedTimeSame, "animation: clock time does not move while paused", { before: m.pausedTimeBefore, after: m.pausedTimeAfter });
  checks.ok(m.pausedDiff === 0, "animation: paused clock draws the same pixels", { pausedDiff: m.pausedDiff });
  checks.ok(m.scrubTimeChanged, "animation: scrubbing changes the clock time", { before: m.scrubTimeBefore, after: m.scrubTimeAfter });
  checks.ok(m.scrubValuesChanged, "animation: scrubbing changes sampled timeline values", { before: m.scrubValuesBefore, after: m.scrubValuesAfter });
  checks.ok(m.scrubDiff > 0.01, "animation: scrubbing changes the frame pixels", { scrubDiff: m.scrubDiff, floor: 0.01 });
  checks.ok(!m.scrubPausedAfter, "animation: clock stays paused after scrubbing", { state: m.scrubState });
}

function parseUploadBench(text) {
  const m = String(text || "").match(/upload bench \((\d+) reps, (\d+) objects\): per-object (\d+) ms, packed (\d+) ms/);
  if (!m) return null;
  const reps = Number(m[1]);
  const objects = Number(m[2]);
  const perObjectMs = Number(m[3]);
  const packedMs = Number(m[4]);
  if (!(reps > 0) || !(objects > 0) || !(perObjectMs > 0) || !(packedMs >= 0) || !(packedMs < perObjectMs)) return null;
  return { reps, objects, perObjectMs, packedMs, speedup: perObjectMs / Math.max(packedMs, 0.0001), text: String(text || "") };
}

function assertMotionPage(checks, state, metrics) {
  checks.ok(state.hasWebgl, "motion: WebGL context exists on the live canvas", state.contextType || null);
  checks.ok(state.status.includes("Motion ready"), "motion: page reports ready", { status: state.status });
  checks.ok(state.status.includes("clips motion_a.velanim and motion_b.velanim loaded via fetch and parsed by std::clip"), "motion: both clip files loaded and parsed at runtime", { status: state.status });
  const moInstMatch = (state.moInst || "").match(/^(\d+) \/ 10000 inst$/);
  checks.ok(!!moInstMatch && Number(moInstMatch[1]) >= 6000 && Number(moInstMatch[1]) <= 10000, "motion: page reports an adaptive draw count at or above 60% of the 10000-shard field", { moInst: state.moInst, floor: 6000 });
  checks.ok(/^WebGL point sprites$/.test(state.moPath || ""), "motion: path text names the live point-sprite path", { moPath: state.moPath });
  checks.ok(/^\d+x\d+ px @ \d+(\.\d+)?x$/.test(state.moRes || ""), "motion: HUD shows backing-store resolution and DPR", { moRes: state.moRes });
  { const sw = state.canvasWidth / Math.max(1, state.canvasCssWidth), sh = state.canvasHeight / Math.max(1, state.canvasCssHeight); const dpr = state.devicePixelRatio || 1; const need = Math.max(0.9, dpr); checks.ok(sw >= need - 0.001 && sh >= need - 0.001, "motion: sharpness floor backing store >= 0.9x CSS and >= 1x DPR", { backing: [state.canvasWidth, state.canvasHeight], css: [state.canvasCssWidth, state.canvasCssHeight], dpr, ratio: [sw, sh], need }); }
  if ((state.moPath || "").includes("WebGL 2")) checks.ok(state.contextType === "webgl2", "motion: WebGL2 path matches a live WebGL2 context", { contextType: state.contextType });
  const ms = (state.msText || "").match(/^(\d+(?:\.\d+)?) ms$/);
  const fps = (state.fpsText || "").match(/^(\d+)$/);
  checks.ok(!!ms && Number(ms[1]) > 0, "motion: frame time is a real measured number in ms", { msText: state.msText });
  checks.ok(!!fps && Number(fps[1]) > 0, "motion: fps is a real measured number", { fpsText: state.fpsText });
  checks.ok(/^(\d+(?:\.\d+)?) ms$/.test(state.moCpu || ""), "motion: CPU pack and upload time is shown", { moCpu: state.moCpu });
  checks.ok(/^(playing|paused) /.test(state.moState || ""), "motion: state readout names clock state, speed and loop", { moState: state.moState });
  checks.ok(/^\d+(\.\d+)? s$/.test(state.moTime || ""), "motion: clock time is shown", { moTime: state.moTime });
  checks.ok(/^(off|on @ \d+(\.\d+)? s)$/.test(state.moLatch || ""), "motion: latch readout starts as off or a fired time", { moLatch: state.moLatch });
  checks.ok(/wave .*twist .*breath .*hue .*pulse .*orbit .*fixed w .*lift .*latch .*blend/.test(state.moValues || ""), "motion: sampled clip and fixed-point values are shown", { moValues: state.moValues });
  checks.ok(state.moBlendVal === "Blend 0%", "motion: blend slider starts at 0%", { moBlendVal: state.moBlendVal });
  checks.ok(metrics && metrics.width > 0 && metrics.height > 0, "motion: canvas screenshot has pixels", metrics && { width: metrics.width, height: metrics.height });
  checks.ok(metrics && metrics.distinctColors >= 28, "motion: canvas is not blank on distinct colour spread", { distinctColors: metrics && metrics.distinctColors, floor: 28 });
  checks.ok(metrics && metrics.nonBackgroundFraction >= 0.08, "motion: canvas is not blank on non-background coverage", { nonBackgroundFraction: metrics && metrics.nonBackgroundFraction, floor: 0.08 });
  checks.ok(metrics && metrics.meanLuma > 10, "motion: canvas is not near black", { meanLuma: metrics && metrics.meanLuma, floor: 10 });
}

function assertTidePage(checks, state, metrics) {
  checks.ok(state.hasWebgl, "tide: WebGL context exists on the live canvas", state.contextType || null);
  checks.ok(state.status.includes("Tide ready"), "tide: page reports ready", { status: state.status });
  checks.ok(/^WebGL point sprites$/.test(state.tiPath || ""), "tide: path text names the live point-sprite path", { tiPath: state.tiPath });
  const inst = (state.tiInst || "").match(/^(\d+) \/ 1801 inst$/);
  checks.ok(!!inst && Number(inst[1]) >= 1081 && Number(inst[1]) <= 1801, "tide: page reports an adaptive draw count at or above 60% of the 1801-lantern field", { tiInst: state.tiInst, floor: 1081 });
  checks.ok(/^\d+x\d+ px @ \d+(\.\d+)?x$/.test(state.tiRes || ""), "tide: HUD shows backing-store resolution and DPR", { tiRes: state.tiRes });
  { const sw = state.canvasWidth / Math.max(1, state.canvasCssWidth), sh = state.canvasHeight / Math.max(1, state.canvasCssHeight); const dpr = state.devicePixelRatio || 1; const need = Math.max(0.9, dpr); checks.ok(sw >= need - 0.001 && sh >= need - 0.001, "tide: sharpness floor backing store >= 0.9x CSS and >= 1x DPR", { backing: [state.canvasWidth, state.canvasHeight], css: [state.canvasCssWidth, state.canvasCssHeight], dpr, ratio: [sw, sh], need }); }
  const ms = (state.msText || "").match(/^(\d+(?:\.\d+)?) ms$/);
  const fps = (state.fpsText || "").match(/^(\d+)$/);
  checks.ok(!!ms && Number(ms[1]) > 0, "tide: frame time is a real measured number in ms", { msText: state.msText });
  checks.ok(!!fps && Number(fps[1]) > 0, "tide: fps is a real measured number", { fpsText: state.fpsText });
  checks.ok(/^(\d+(?:\.\d+)?) ms$/.test(state.tiCpu || ""), "tide: CPU pack and upload time is shown", { tiCpu: state.tiCpu });
  checks.ok(/^(off|on @ \d+(\.\d+)? s)$/.test(state.tiLatch || ""), "tide: latch readout starts as off or a fired time", { tiLatch: state.tiLatch });
  checks.ok(/^\d+(\.\d+)? s$/.test(state.tiTime || ""), "tide: clock time is shown", { tiTime: state.tiTime });
  checks.ok(/blend .*fixed w .*radius .*spring .*latch/.test(state.tiValues || ""), "tide: crossfade, fixed-point, spring and latch values are shown", { tiValues: state.tiValues });
  checks.ok((state.tideProof || "").startsWith("true|") && state.tideProof.includes("fixed_sampler_bounds") && state.tideProof.includes("prove stdlib/animproof.vel demos/tide.vel"), "tide: generated proof block names the running fixed sampler and its own prove capture", { proof: (state.tideProof || "").slice(0, 180) });
  checks.ok(metrics && metrics.width > 0 && metrics.height > 0, "tide: canvas screenshot has pixels", metrics && { width: metrics.width, height: metrics.height });
  checks.ok(metrics && metrics.distinctColors >= 28, "tide: canvas is not blank on distinct colour spread", { distinctColors: metrics && metrics.distinctColors, floor: 28 });
  checks.ok(metrics && metrics.nonBackgroundFraction >= 0.08, "tide: canvas is not blank on non-background coverage", { nonBackgroundFraction: metrics && metrics.nonBackgroundFraction, floor: 0.08 });
  checks.ok(metrics && metrics.meanLuma > 10, "tide: canvas is not near black", { meanLuma: metrics && metrics.meanLuma, floor: 10 });
}

function assertStudioPage(checks, state, metrics) {
  checks.ok(state.hasWebgl, "studio: WebGL context exists on the live canvas", state.contextType || null);
  checks.ok(state.status.includes("Studio ready"), "studio: page reports ready", { status: state.status });
  checks.ok(/^WebGL point sprites$/.test(state.stPath || ""), "studio: path text names the live point-sprite path", { stPath: state.stPath });
  const inst = (state.stInst || "").match(/^(\d+) \/ 2400 inst$/);
  checks.ok(!!inst && Number(inst[1]) >= 1440 && Number(inst[1]) <= 2400, "studio: page reports an adaptive draw count at or above 60% of the 2400-shard capacity", { stInst: state.stInst, floor: 1440 });
  checks.ok(/^\d+x\d+ px @ \d+(\.\d+)?x$/.test(state.stRes || ""), "studio: HUD shows backing-store resolution and DPR", { stRes: state.stRes });
  { const sw = state.canvasWidth / Math.max(1, state.canvasCssWidth), sh = state.canvasHeight / Math.max(1, state.canvasCssHeight); const dpr = state.devicePixelRatio || 1; const need = Math.max(0.9, dpr); checks.ok(sw >= need - 0.001 && sh >= need - 0.001, "studio: sharpness floor backing store >= 0.9x CSS and >= 1x DPR", { backing: [state.canvasWidth, state.canvasHeight], css: [state.canvasCssWidth, state.canvasCssHeight], dpr, ratio: [sw, sh], need }); }
  const ms = (state.msText || "").match(/^(\d+(?:\.\d+)?) ms$/);
  const fps = (state.fpsText || "").match(/^(\d+)$/);
  checks.ok(!!ms && Number(ms[1]) > 0, "studio: frame time is a real measured number in ms", { msText: state.msText });
  checks.ok(!!fps && Number(fps[1]) > 0, "studio: fps is a real measured number", { fpsText: state.fpsText });
  checks.ok(/^(\d+(\.\d+)?) ms$/.test(state.stCpu || ""), "studio: CPU pack and upload time is shown", { stCpu: state.stCpu });
  checks.ok(/^(off|on @ \d+(\.\d+)? s)$/.test(state.stLatch || ""), "studio: latch readout starts as off or a fired time", { stLatch: state.stLatch });
  checks.ok(/^\d+(\.\d+)? s$/.test(state.stTime || ""), "studio: clock time is shown", { stTime: state.stTime });
  checks.ok(/blend w \d+ \/ 1000 .*spring \d+ \/ \d+ landed .*step \d+ .*glow \d+% .*cam keys \d+\/\d+/.test(state.stValues || ""), "studio: fixed-point blend weight, spring, steps, glow and camera keys are shown", { stValues: state.stValues });
  checks.ok(/^Live state on this frame: fixed-step 1\/60 s clock at step \d+ \(t \d+(\.\d+)? s\); blend weight \d+ in 0\.\.1000; spring landed \d+ of \d+ drawn shards; latch (off|on @\d+(\.\d+)?s)\. Not covered by proof: Float rounding, camera path shape and WebGL pixels \(tested only\)\.$/.test(state.stLive || ""), "studio: live proof-state line is honest and names the uncovered parts", { stLive: state.stLive });
  checks.ok((state.stProof || "").startsWith("true|") && state.stProof.includes("The running fixed-point sampler stays inside its key bounds") && state.stProof.includes("prove stdlib/animproof.vel demos/studio.vel") && state.stProof.includes("28 animation theorems, 203 steps"), "studio: generated proof block names the running primitives and its own prove capture", { proof: (state.stProof || "").slice(0, 200) });
  checks.ok(state.stScene === "sunset" && state.stSceneVal === "Sunset crystal", "studio: scene selector starts on the sunset scene", { scene: state.stScene, label: state.stSceneVal });
  checks.ok(state.stOptions === "sunset,rain,ember,orbit", "studio: scene selector offers sunset, rain, ember and orbit", { options: state.stOptions });
  checks.ok(state.stRecord === "Record 8 s loop" && state.stRecProgress === "0" && state.stRecSize === "0 B" && /^No recording yet\./.test(state.stRecStatus || ""), "studio: recording controls start idle with honest text", { record: state.stRecord, progress: state.stRecProgress, size: state.stRecSize, status: state.stRecStatus });
  checks.ok(state.stFormat === "webm" && state.stFormatOptions === "webm,mp4", "studio: format selector starts on WebM and offers WebM and MP4", { format: state.stFormat, options: state.stFormatOptions });
  checks.ok(state.stAudio === "on" && state.stAudioOptions === "on,off", "studio: sound selector starts on and offers on and off", { audio: state.stAudio, options: state.stAudioOptions });
  checks.ok(metrics && metrics.width > 0 && metrics.height > 0, "studio: canvas screenshot has pixels", metrics && { width: metrics.width, height: metrics.height });
  checks.ok(metrics && metrics.distinctColors >= 28, "studio: canvas is not blank on distinct colour spread", { distinctColors: metrics && metrics.distinctColors, floor: 28 });
  checks.ok(metrics && metrics.nonBackgroundFraction >= 0.08, "studio: canvas is not blank on non-background coverage", { nonBackgroundFraction: metrics && metrics.nonBackgroundFraction, floor: 0.08 });
  checks.ok(metrics && metrics.meanLuma > 10, "studio: canvas is not near black", { meanLuma: metrics && metrics.meanLuma, floor: 10 });
}

function assertMotionMotion(checks, m) {
  checks.ok(m.playingDiff > 0.01, "motion: pixels differ between two sampled times while playing", { playingDiff: m.playingDiff, floor: 0.01 });
  checks.ok(m.timeChanged, "motion: clock time advances while playing", { before: m.timeBefore, after: m.timeAfter });
  checks.ok(m.pausedTimeSame, "motion: clock time does not move while paused", { before: m.pausedTimeBefore, after: m.pausedTimeAfter });
  checks.ok(m.pausedDiff === 0, "motion: paused clock draws the same pixels", { pausedDiff: m.pausedDiff });
  checks.ok(m.scrubTimeChanged, "motion: scrubbing changes the clock time", { before: m.scrubTimeBefore, after: m.scrubTimeAfter });
  checks.ok(m.scrubDiff > 0.01, "motion: scrubbing changes the frame pixels", { scrubDiff: m.scrubDiff, floor: 0.01 });
  checks.ok(m.latchOffAtOne === "off", "motion: latch is off before the ignite event at 2.0 s", { latchOffAtOne: m.latchOffAtOne });
  checks.ok(m.latchOnAtLater === "on @ 2 s" || /^on @ 2(\.0+)? s$/.test(m.latchOnAtLater || ""), "motion: latch turns on at the ignite event and reports its fired time", { latchOnAtLater: m.latchOnAtLater });
  checks.ok(m.latchStayed, "motion: latch stays on after later scrubbing", { latchStayed: m.latchStayed, latchLater: m.latchLater });
  checks.ok(m.latchDiff > 0.01, "motion: latch state changes the pixels at the same clock time", { latchDiff: m.latchDiff, floor: 0.01 });
  checks.ok(m.blendDiff > 0.01, "motion: blend slider changes the pixels while paused at the same time", { blendDiff: m.blendDiff, floor: 0.01 });
  checks.ok(m.blendEnd === "Blend 100%", "motion: blend slider reports its value", { blendEnd: m.blendEnd });
  checks.ok(/blend 100/.test(m.valuesAtBlendEnd || ""), "motion: sampled values show the blend weight", { valuesAtBlendEnd: m.valuesAtBlendEnd });
}

function assertMotionBench(checks, b) {
  checks.ok(b.reps === 24 && b.objects === 10000, "upload bench: exact reps and object count", { reps: b.reps, objects: b.objects });
  checks.ok(b.perObjectMs > 0, "upload bench: per-object uniform timing is a real positive number", { perObjectMs: b.perObjectMs });
  checks.ok(b.packedMs >= 0 && b.packedMs < b.perObjectMs, "upload bench: one packed upload is faster than per-object uniform calls", { perObjectMs: b.perObjectMs, packedMs: b.packedMs });
}

function assertFixedStep(checks, f) {
  checks.ok(f.modeA === "fixed 1/60" && f.modeB === "fixed 1/60", "fixed step: both runs report fixed 1/60 mode", { modeA: f.modeA, modeB: f.modeB });
  checks.ok(f.timeA === "2.4 s" && f.timeB === "2.4 s", "fixed step: both runs reach the same clock time", { timeA: f.timeA, timeB: f.timeB });
  checks.ok(/^paused /.test(f.stateA || "") && /^paused /.test(f.stateB || ""), "fixed step: both runs are paused for the comparison", { stateA: f.stateA, stateB: f.stateB });
  checks.ok(f.deltaA === 30 && f.deltaB === 50 && f.framesA === 80 && f.framesB === 48, "fixed step: the two runs use different frame delta sizes and frame counts", { deltaA: f.deltaA, deltaB: f.deltaB, framesA: f.framesA, framesB: f.framesB });
  checks.ok(!!f.diff && f.diff.diffFraction === 0, "fixed step: different frame deltas at the same time draw identical pixels", { diff: f.diff && f.diff.diffFraction });
}

function parseVaoStats(text) {
  const m = String(text || "").match(/VAO bench, 400 draws\/frame: off (\d+(?:\.\d+)?) ms, on (\d+(?:\.\d+)?) ms/);
  if (!m) return null;
  const offMs = Number(m[1]);
  const onMs = Number(m[2]);
  if (!(offMs > 0) || !(onMs > 0)) return null;
  return { offMs, onMs, speedup: offMs / onMs, text: String(text || "") };
}

function selfTest() {
  const checks = new Checks("self-test");
  const wrongState = {
    hasWebgl: false, contextType: null, countText: "4000 inst", pathText: "--", msText: "-- ms", fpsText: "--", status: "no ground texture, post effect off",
    texText: "procedural", objectsText: "--", pixelText: "0",
  };
  const blankMetrics = { width: 780, height: 600, distinctColors: 1, nonBackgroundFraction: 0, meanLuma: 8 };
  assertFieldPage(checks, wrongState, blankMetrics);
  assertCubePage(checks, { hasWebgl: false, contextType: null, status: "not ready", msText: "-- ms" }, blankMetrics);
  assertAnimPage(checks, { hasWebgl: false, contextType: null, status: "not ready", animInst: "1200 inst", animPath: "--", msText: "-- ms", fpsText: "--", animState: "stopped", animTime: "--", animValues: "wave --", animMode: "unknown", animEvent: "burst" }, blankMetrics);
  assertAnimMotion(checks, { playingDiff: 0, playingTimeChanged: false, pausedTimeSame: false, pausedDiff: 0.25, scrubTimeChanged: false, scrubValuesChanged: false, scrubDiff: 0, scrubPausedAfter: true });
  assertFixedStep(checks, { modeA: "frame delta", modeB: "frame delta", timeA: "1 s", timeB: "2 s", stateA: "playing", stateB: "playing", deltaA: 16, deltaB: 16, framesA: 10, framesB: 10, diff: { diffFraction: 0.4 } });
  assertMotionPage(checks, { hasWebgl: false, contextType: null, status: "not ready", moInst: "100 inst", moPath: "--", msText: "-- ms", fpsText: "--", moCpu: "--", moState: "stopped", moTime: "--", moLatch: "broken", moValues: "wave --", moBlendVal: "Blend --", moRes: "1x1 px @ 1x" }, blankMetrics);
  assertTidePage(checks, { hasWebgl: false, contextType: null, status: "not ready", tiPath: "--", msText: "-- ms", fpsText: "--", tiCpu: "--", tiLatch: "broken", tiTime: "--", tiInst: "1 / 1801 inst", tiValues: "blend --", tideProof: "", tiRes: "1x1 px @ 1x" }, blankMetrics);
  assertStudioPage(checks, { hasWebgl: false, contextType: null, status: "not ready", stPath: "--", msText: "-- ms", fpsText: "--", stCpu: "--", stLatch: "broken", stTime: "--", stInst: "1 / 2400 inst", stValues: "blend --", stLive: "", stProof: "", stRes: "1x1 px @ 1x" }, blankMetrics);
  assertMotionMotion(checks, { playingDiff: 0, timeChanged: false, pausedTimeSame: false, pausedDiff: 0.3, scrubTimeChanged: false, scrubDiff: 0, latchOffAtOne: "on @ 2 s", latchOnAtLater: "off", latchStayed: false, latchDiff: 0, blendDiff: 0, blendEnd: "Blend 0%", valuesAtBlendEnd: "blend 0" });
  assertMotionBench(checks, { reps: 1, objects: 10, perObjectMs: 0, packedMs: 5 });
  assertMotionBench(checks, { reps: 24, objects: 10000, perObjectMs: 10, packedMs: 20 });
  const vaoChecks = new Checks("self-test-vao");
  vaoChecks.ok(parseVaoStats("VAO bench, 400 draws/frame: off 0 ms, on 0 ms.") !== null, "self-test: zero VAO timings rejected");
  vaoChecks.ok(parseUploadBench("upload bench (24 reps, 10000 objects): per-object 0 ms, packed 0 ms") !== null, "self-test: zero upload bench timings rejected");
  vaoChecks.ok(parseUploadBench("upload bench (24 reps, 10000 objects): per-object 10 ms, packed 20 ms") !== null, "self-test: slower packed upload rejected");
  const failed = checks.items.filter((i) => !i.pass).length;
  const result = { feeder: "deliberately wrong values (4000 inst, -- ms, no post, blank canvas, stopped animation, wrong fixed-step values, wrong motion values and zero or reversed upload bench timings)", expected: "FAIL", observed: failed > 0 && vaoChecks.items.every((i) => !i.pass) ? "FAIL" : "PASS", failedAssertions: failed, totalAssertions: checks.items.length, passed: failed > 0 && vaoChecks.items.every((i) => !i.pass) };
  return result;
}

function ffTool(name) {
  const bundled = "/opt/freebuff/ffmpeg/bin/" + name;
  return existsSync(bundled) ? bundled : name;
}

function rgbaStats(buf, width, height) {
  const total = Math.max(1, width * height);
  const n = Math.min(total, Math.floor(buf.length / 4));
  const colors = new Set();
  let nonBg = 0, luma = 0;
  for (let i = 0; i < n; i++) {
    const p = i * 4;
    const r = buf[p], g = buf[p + 1], b = buf[p + 2];
    colors.add(((r >> 4) << 8) | ((g >> 4) << 4) | (b >> 4));
    if (Math.abs(r - 8) + Math.abs(g - 8) + Math.abs(b - 10) > 24) nonBg++;
    luma += 0.2126 * r + 0.7152 * g + 0.0722 * b;
  }
  return { pixels: n, distinctColors: colors.size, nonBackgroundFraction: nonBg / n, meanLuma: luma / n };
}

function rgbaDiff(a, b) {
  const n = Math.min(Math.floor(a.length / 4), Math.floor(b.length / 4));
  let changed = 0;
  for (let i = 0; i < n; i++) {
    const p = i * 4;
    if (Math.abs(a[p] - b[p]) + Math.abs(a[p + 1] - b[p + 1]) + Math.abs(a[p + 2] - b[p + 2]) > 24) changed++;
  }
  return { diffPixels: changed, diffFraction: n ? changed / n : 1 };
}

function audioTrackInfo(file) {
  try {
    const probe = execFileSync(ffTool("ffprobe"), ["-v", "error", "-select_streams", "a:0", "-show_entries", "stream=codec_name,channels,sample_rate", "-of", "json", file], { encoding: "utf8", timeout: 30000 });
    const info = JSON.parse(probe);
    const st = info.streams && info.streams[0] ? info.streams[0] : null;
    return st ? { codec: st.codec_name || "", channels: Number(st.channels) || 0, sampleRate: Number(st.sample_rate) || 0 } : null;
  } catch (e) {
    return null;
  }
}

function analyzeWebm(file, expectW, expectH) {
  const out = { file, error: null };
  try {
    const bytes = readFileSync(file);
    out.size = bytes.length;
    out.magic = Array.from(bytes.subarray(0, 4)).map((x) => x.toString(16).padStart(2, "0")).join("");
    const probe = execFileSync(ffTool("ffprobe"), ["-v", "error", "-count_frames", "-select_streams", "v:0", "-show_entries", "stream=codec_name,width,height,avg_frame_rate,nb_read_frames:format=duration,format_name,size", "-of", "json", file], { encoding: "utf8", timeout: 30000 });
    const info = JSON.parse(probe);
    const stream = info.streams && info.streams[0] ? info.streams[0] : {};
    const format = info.format || {};
    out.codec = stream.codec_name || "";
    out.width = Number(stream.width) || 0;
    out.height = Number(stream.height) || 0;
    out.fps = stream.avg_frame_rate && stream.avg_frame_rate !== "0/0" ? stream.avg_frame_rate : "";
    out.frames = Number(stream.nb_read_frames) || 0;
    out.duration = Number(format.duration) || 0;
    out.format = format.format_name || "";
    out.expectedSize = [expectW, expectH];
    const at = audioTrackInfo(file);
    out.audio = { codec: at ? at.codec : "", channels: at ? at.channels : 0, sampleRate: at ? at.sampleRate : 0, meanDb: null, maxDb: null };
    if (at) {
      const ffVol = ffTool("ffmpeg");
      const volRun = spawnSync(ffVol, ["-hide_banner", "-i", file, "-af", "volumedetect", "-vn", "-f", "null", "-"], { encoding: "utf8", timeout: 30000 });
      const volText = String(volRun.stdout || "") + String(volRun.stderr || "");
      const mean = /mean_volume:\s*(-?[\d.]+) dB/.exec(volText);
      const max = /max_volume:\s*(-?[\d.]+) dB/.exec(volText);
      out.audio.meanDb = mean ? Number(mean[1]) : null;
      out.audio.maxDb = max ? Number(max[1]) : null;
    }
    const probePath = ffTool("ffprobe");
    const packetCsv = execFileSync(probePath, ["-v", "error", "-select_streams", "v:0", "-show_entries", "packet=pts_time,duration_time", "-of", "csv=p=0", file], { encoding: "utf8", timeout: 30000 });
    let maxEnd = 0, lastPts = 0, firstPts = 0, packetCount = 0;
    for (const line of packetCsv.trim().split(/\r?\n/)) {
      if (!line) continue;
      const parts = line.split(",");
      const pts = Number(parts[0]);
      if (!Number.isFinite(pts)) continue;
      if (packetCount === 0) firstPts = pts;
      const dur = Number(parts[1]);
      const end = pts + (Number.isFinite(dur) && dur > 0 ? dur : 1 / 30);
      if (end > maxEnd) maxEnd = end;
      if (pts > lastPts) lastPts = pts;
      packetCount++;
    }
    out.packetCount = packetCount;
    out.firstPts = firstPts;
    out.lastPts = lastPts;
    if (!(out.duration > 0) && maxEnd > 0) out.duration = maxEnd - firstPts;
    if (!out.fps && out.duration > 0 && out.frames > 0) out.fps = (out.frames / out.duration).toFixed(2);
    if (expectW && expectH) out.expectedSize = [expectW, expectH];
    const ff = ffTool("ffmpeg");
    const grab = (sec) => execFileSync(ff, ["-v", "error", "-ss", String(sec), "-i", file, "-frames:v", "1", "-f", "rawvideo", "-pix_fmt", "rgba", "-"], { maxBuffer: 64 * 1024 * 1024, timeout: 30000 });
    const first = grab(0.0);
    const mid = grab(4.0);
    let late = Buffer.alloc(0);
    for (const sec of [7.9, 7.85, 7.8, 7.7]) {
      late = grab(sec);
      if (late.length >= out.width * out.height * 4) break;
    }
    out.first = rgbaStats(first, out.width, out.height);
    out.mid = rgbaStats(mid, out.width, out.height);
    out.late = rgbaStats(late, out.width, out.height);
    out.seam = rgbaDiff(first, late);
    out.midVsFirst = rgbaDiff(mid, first);
  } catch (e) {
    out.error = String(e && e.message ? e.message : e);
  }
  return out;
}

function gifFilePaletteMode(file) {
  const b = readFileSync(file);
  let p = 13 + (b[10] & 0x80 ? 3 * (1 << ((b[10] & 7) + 1)) : 0);
  let frames = 0, local = 0;
  const skip = () => { while (p < b.length) { const n = b[p++]; if (n === 0) return; p += n; } };
  while (p < b.length) {
    const v = b[p++];
    if (v === 0x3b) break;
    if (v === 0x21) {
      const label = b[p++];
      if (label === 0xf9) { const n = b[p++]; p += n; p++; }
      else if (label === 0xff) {
        const n = b[p++]; const app = b.subarray(p, p + n).toString("latin1"); p += n;
        if (app === "NETSCAPE2.0") { const sn = b[p++]; p += sn; p++; } else skip();
      } else skip();
    } else if (v === 0x2c) {
      frames++; p += 8; const ip = b[p++];
      if (ip & 0x80) { local++; p += 3 * (1 << ((ip & 7) + 1)); }
      p++; skip();
    } else break;
  }
  return local === frames && frames > 0 ? "per-frame adaptive" : "global";
}

function analyzeGif(file, expectW = 320) {
  const out = { file, error: null };
  try {
    const b = readFileSync(file);
    out.size = b.length;
    out.magic = b.subarray(0, 6).toString("latin1");
    out.version = b.subarray(3, 6).toString("latin1");
    out.width = b.readUInt16LE(6);
    out.height = b.readUInt16LE(8);
    const packed = b[10];
    out.paletteEntries = packed & 0x80 ? 1 << ((packed & 7) + 1) : 0;
    out.usedPaletteEntries = 0;
    let p = 13 + (out.paletteEntries ? 3 * out.paletteEntries : 0);
    const delays = [];
    let loop = false;
    let images = 0;
    let localPalettes = 0;
    let localPaletteEntries = 0;
    const skipSub = () => {
      while (p < b.length) {
        const n = b[p++];
        if (n === 0) return;
        p += n;
      }
      throw new Error("unterminated GIF sub-block");
    };
    while (p < b.length) {
      const v = b[p++];
      if (v === 0x3b) break;
      if (v === 0x21) {
        const label = b[p++];
        if (label === 0xf9) {
          const n = b[p++];
          if (n !== 4) throw new Error("bad Graphic Control Extension size " + n);
          delays.push(b.readUInt16LE(p + 1));
          p += n;
          if (b[p++] !== 0) throw new Error("bad Graphic Control Extension terminator");
        } else if (label === 0xff) {
          const n = b[p++];
          const app = b.subarray(p, p + n).toString("latin1");
          p += n;
          if (app === "NETSCAPE2.0") {
            const sn = b[p++];
            if (sn === 3 && b[p] === 1 && b.readUInt16LE(p + 1) === 0) loop = true;
            p += sn;
            if (b[p++] !== 0) throw new Error("bad application extension terminator");
          } else skipSub();
        } else skipSub();
      } else if (v === 0x2c) {
        images++;
        p += 8;
        const ip = b[p++];
        if (ip & 0x80) {
          localPalettes++;
          localPaletteEntries = 1 << ((ip & 7) + 1);
          p += 3 * localPaletteEntries;
        }
        p++;
        skipSub();
      } else {
        throw new Error("unexpected GIF block 0x" + v.toString(16) + " at byte " + (p - 1));
      }
    }
    out.frames = images;
    out.localPalettes = localPalettes;
    out.localPaletteEntries = localPalettes === images && images > 0 ? localPaletteEntries : 0;
    out.paletteMode = images > 0 && localPalettes === images ? "per-frame adaptive" : "global";
    out.usedPaletteEntries = out.paletteMode === "global" ? 216 : 0;
    out.delaysCs = delays;
    out.delayCs = delays.length && delays.every((d) => d === delays[0]) ? delays[0] : -1;
    out.loop = loop;
    out.durationSeconds = delays.reduce((sum, d) => sum + d, 0) / 100;
    out.fps = out.durationSeconds > 0 ? images / out.durationSeconds : 0;
    out.expectedWidth = expectW;
    const probe = execFileSync(ffTool("ffprobe"), ["-v", "error", "-count_frames", "-select_streams", "v:0", "-show_entries", "stream=codec_name,width,height,nb_read_frames:format=duration", "-of", "json", file], { encoding: "utf8", timeout: 60000 });
    const info = JSON.parse(probe);
    const stream = info.streams && info.streams[0] ? info.streams[0] : {};
    out.codec = stream.codec_name || "";
    out.probeFrames = Number(stream.nb_read_frames) || 0;
    out.probeWidth = Number(stream.width) || 0;
    out.probeHeight = Number(stream.height) || 0;
    const ff = ffTool("ffmpeg");
    const grab = (sec) => execFileSync(ff, ["-v", "error", "-ss", String(sec), "-i", file, "-frames:v", "1", "-f", "rawvideo", "-pix_fmt", "rgba", "-"], { maxBuffer: 64 * 1024 * 1024, timeout: 60000 });
    const first = grab(0.0);
    const mid = grab(4.0);
    const late = grab(7.8);
    out.first = rgbaStats(first, out.width, out.height);
    out.mid = rgbaStats(mid, out.width, out.height);
    out.late = rgbaStats(late, out.width, out.height);
    out.midVsFirst = rgbaDiff(mid, first);
    out.lateVsFirst = rgbaDiff(late, first);
  } catch (e) {
    out.error = String(e && e.message ? e.message : e);
  }
  return out;
}

async function sampleCanvas(page, canvasSelector) {
  const el = await page.$(canvasSelector);
  if (!el) return null;
  const shot = await el.screenshot();
  return await page.evaluate(async ({ b64, selector }) => {
    const img = new Image();
    img.src = "data:image/png;base64," + b64;
    await img.decode();
    const c = document.createElement("canvas");
    c.width = img.width;
    c.height = img.height;
    const ctx = c.getContext("2d");
    ctx.drawImage(img, 0, 0);
    const data = ctx.getImageData(0, 0, c.width, c.height).data;
    const colors = new Set();
    let nonBg = 0;
    let lumaSum = 0;
    const total = c.width * c.height;
    for (let i = 0; i < data.length; i += 4) {
      const r = data[i], g = data[i + 1], b = data[i + 2];
      colors.add(((r >> 4) << 8) | ((g >> 4) << 4) | (b >> 4));
      if (Math.abs(r - 8) + Math.abs(g - 8) + Math.abs(b - 10) > 24) nonBg++;
      lumaSum += 0.2126 * r + 0.7152 * g + 0.0722 * b;
    }
    const canvas = document.querySelector(selector);
    let hasWebgl = false;
    let contextType = null;
    try {
      let gl = null;
      if (canvas) {
        gl = canvas.getContext("webgl2") || canvas.getContext("webgl") || canvas.getContext("experimental-webgl");
        if (gl) {
          contextType = typeof WebGL2RenderingContext !== "undefined" && gl instanceof WebGL2RenderingContext ? "webgl2" : "webgl";
          hasWebgl = true;
        }
      }
    } catch (e) {
      contextType = "error: " + (e && e.message ? e.message : String(e));
    }
    return {
      width: c.width, height: c.height,
      distinctColors: colors.size,
      nonBackgroundFraction: total ? nonBg / total : 0,
      meanLuma: total ? lumaSum / total : 0,
      hasWebgl, contextType,
    };
  }, { b64: shot.toString("base64"), selector: canvasSelector });
}

async function waitForText(page, selector, test, timeout = 30000) {
  const start = Date.now();
  let last = "";
  while (Date.now() - start < timeout) {
    last = await page.$eval(selector, (el) => (el.textContent || "").trim()).catch(() => "");
    if (test(last)) return last;
    await page.waitForTimeout(100);
  }
  return last;
}

async function runPage(browser, base, pagePath, msId, statusId, viewport, canvasSelector) {
  const context = await browser.newContext({ viewport, deviceScaleFactor: 1 });
  const page = await context.newPage();
  const consoleErrors = [];
  const pageErrors = [];
  page.on("console", (msg) => { if (msg.type() === "error") consoleErrors.push(msg.text()); });
  page.on("pageerror", (err) => pageErrors.push(String(err && err.stack ? err.stack : err)));
  const url = base + "/" + pagePath;
  const result = { url, viewport, status: "FAIL", checks: null, metrics: null, state: null, consoleErrors, pageErrors, screenshots: [] };
  try {
    await page.goto(url, { waitUntil: "load", timeout: 45000 });
    const statusText = await waitForText(page, "#" + statusId, (t) => {
      if (!(t.length > 0 && !/^Loading /.test(t))) return false;
      if (pagePath === "anim.html") return t.includes("Animation ready") && t.includes("clips grid.velanim and bloom.velanim loaded via fetch");
      if (pagePath === "motion.html") return t.includes("Motion ready") && t.includes("clips motion_a.velanim and motion_b.velanim loaded via fetch");
      if (pagePath === "tide.html") return t.includes("Tide ready");
      if (pagePath === "studio.html") return t.includes("Studio ready");
      return true;
    }, 30000);
    // Give the animation loop time to write real measured frame stats.
    await page.waitForFunction((id) => {
      const el = document.getElementById(id);
      return !!el && /^\d+(\.\d+)? ms$/.test((el.textContent || "").trim());
    }, msId, { timeout: 20000 }).catch(() => {});
    await page.waitForTimeout(700);
    const state = await page.evaluate(({ msId, statusId, canvasSelector }) => {
      const text = (id) => (document.getElementById(id)?.textContent || "").trim();
      const val = (id) => (document.getElementById(id)?.value ?? "").toString();
      const canvas = document.querySelector(canvasSelector);
      let hasWebgl = false, contextType = null;
      try {
        if (canvas) {
          const gl = canvas.getContext("webgl2") || canvas.getContext("webgl") || canvas.getContext("experimental-webgl");
          if (gl) {
            contextType = typeof WebGL2RenderingContext !== "undefined" && gl instanceof WebGL2RenderingContext ? "webgl2" : "webgl";
            hasWebgl = true;
          }
        }
      } catch (e) { contextType = "error: " + (e && e.message ? e.message : String(e)); }
      return {
        status: text(statusId), msText: text(msId), fpsText: text("gf-fps") || text("gl-fps") || text("an-fps") || text("mo-fps") || text("ti-fps") || text("st-fps"),
        countText: text("gf-count"), pathText: text("gf-path"),
        texText: text("gf-tex"), objectsText: text("gf-objects"), pixelText: text("gf-pixel"),
        animInst: text("an-inst"), animPath: text("an-path"), animTime: text("an-time"),
        animState: text("an-state"), animValues: text("an-values"), animMs: text("an-ms"), animFps: text("an-fps"),
        animMode: text("an-mode"), animEvent: text("an-event"),
        moInst: text("mo-inst"), moRes: text("mo-res"), moPath: text("mo-path"), moTime: text("mo-time"), moState: text("mo-state"),
        moValues: text("mo-values"), moLatch: text("mo-latch"), moCpu: text("mo-cpu"), moBlendVal: text("mo-blend-val"),
        tiInst: text("ti-inst"), tiRes: text("ti-res"), tiPath: text("ti-path"), tiTime: text("ti-time"),
        tiValues: text("ti-values"), tiLatch: text("ti-latch"), tiCpu: text("ti-cpu"),
        tideProof: (() => { const m = document.querySelector('[data-proof-block="tide"]'); return m ? m.getAttribute("data-proof-rendered") + "|" + (m.textContent || "") : ""; })(),
        stInst: text("st-inst"), stRes: text("st-res"), stPath: text("st-path"), stTime: text("st-time"),
        stValues: text("st-values"), stLatch: text("st-latch"), stCpu: text("st-cpu"), stLive: text("st-proof-live"), stState: text("st-state"),
        stScene: val("st-scene"), stSceneVal: text("st-scene-val"), stOptions: Array.from(document.querySelectorAll("#st-scene option")).map((o) => o.value).join(","), stRecord: text("st-record"), stRecStatus: text("st-rec-status"), stRecProgress: val("st-rec-progress"), stRecSize: text("st-rec-size"),
        stFormat: val("st-format"), stFormatOptions: Array.from(document.querySelectorAll("#st-format option")).map((o) => o.value).join(","), stAudio: val("st-audio"), stAudioOptions: Array.from(document.querySelectorAll("#st-audio option")).map((o) => o.value).join(","),
        stProof: (() => { const m = document.querySelector('[data-proof-block="studio"]'); return m ? m.getAttribute("data-proof-rendered") + "|" + (m.textContent || "") : ""; })(),
        hasWebgl, contextType,
        scrollWidth: document.documentElement.scrollWidth, innerWidth: window.innerWidth,
        canvasWidth: canvas ? canvas.width : 0, canvasHeight: canvas ? canvas.height : 0,
        canvasCssWidth: canvas ? canvas.clientWidth : 0, canvasCssHeight: canvas ? canvas.clientHeight : 0,
        devicePixelRatio: window.devicePixelRatio,
      };
    }, { msId, statusId, canvasSelector });
    result.state = state;
    const metrics = await sampleCanvas(page, canvasSelector);
    result.metrics = metrics;
    const checks = new Checks(pagePath);
    if (pagePath === "glfield.html") {
      assertFieldPage(checks, { ...state, status: statusText }, metrics);
      checks.ok(state.scrollWidth <= state.innerWidth + 1, "no horizontal overflow at viewport", { scrollWidth: state.scrollWidth, innerWidth: state.innerWidth });
    } else if (pagePath === "anim.html") {
      assertAnimPage(checks, { ...state, status: statusText }, metrics);
      checks.ok(state.scrollWidth <= state.innerWidth + 1, "no horizontal overflow at viewport", { scrollWidth: state.scrollWidth, innerWidth: state.innerWidth });
    } else if (pagePath === "motion.html") {
      assertMotionPage(checks, { ...state, status: statusText }, metrics);
      checks.ok(state.scrollWidth <= state.innerWidth + 1, "no horizontal overflow at viewport", { scrollWidth: state.scrollWidth, innerWidth: state.innerWidth });
    } else if (pagePath === "tide.html") {
      assertTidePage(checks, { ...state, status: statusText }, metrics);
      checks.ok(state.scrollWidth <= state.innerWidth + 1, "no horizontal overflow at viewport", { scrollWidth: state.scrollWidth, innerWidth: state.innerWidth });
    } else if (pagePath === "studio.html") {
      assertStudioPage(checks, { ...state, status: statusText }, metrics);
      checks.ok(state.scrollWidth <= state.innerWidth + 1, "no horizontal overflow at viewport", { scrollWidth: state.scrollWidth, innerWidth: state.innerWidth });
    } else {
      assertCubePage(checks, { ...state, status: statusText }, metrics);
      checks.ok(state.scrollWidth <= state.innerWidth + 1, "no horizontal overflow at viewport", { scrollWidth: state.scrollWidth, innerWidth: state.innerWidth });
    }
    // Full-page screenshot at this viewport plus the canvas screenshot.
    const shotName = `${pagePath.replace(/\.html$/, "")}-${viewport.width}.png`;
    await page.screenshot({ path: join(outDir, shotName), fullPage: false });
    result.screenshots.push(shotName);
    if (pagePath === "anim.html" || pagePath === "motion.html" || pagePath === "tide.html" || pagePath === "studio.html") {
      // Canonical full-page screenshots are kept in the repo for review.
      // Full-page capture from the top shows the title, canvas and controls together.
      await page.evaluate(() => window.scrollTo(0, 0));
      const prefix = pagePath.replace(/\.html$/, "");
      const fullName = `${prefix}-${viewport.width}-full.png`;
      await page.screenshot({ path: join(outDir, fullName), fullPage: true });
      result.screenshots.push(fullName);
      copyFileSync(join(outDir, fullName), join(shotsDir, `${prefix}-${viewport.width}.png`));
      result.repoScreenshot = `tools/screenshots/${prefix}-${viewport.width}.png`;
      if (pagePath === "studio.html") copyFileSync(join(outDir, fullName), join(root, "docs", "assets", `studio-${viewport.width}.png`));
    }
    const canvasShot = await page.$(canvasSelector);
    if (canvasShot) {
      const cname = `${pagePath.replace(/\.html$/, "")}-${viewport.width}-canvas.png`;
      await canvasShot.screenshot({ path: join(outDir, cname) });
      result.screenshots.push(cname);
    }
    if (pagePath === "glfield.html") {
      if (viewport.width === 1440) {
        await page.click("#gf-bench");
        const vaoText = await waitForText(page, "#gf-vao-stats", (t) => /VAO bench, 400 draws\/frame: off /.test(t), 90000);
        const vao = parseVaoStats(vaoText);
        result.vao = vao || { text: vaoText, offMs: null, onMs: null };
        report.vaoBench = result.vao;
        checks.ok(!!vao, "VAO bench reports real before/after frame times", result.vao);
        checks.ok(/\+ VAO/.test(state.pathText), "demo uses VAOs on this context for the bench", { pathText: state.pathText });
      }
    }
    checks.ok(consoleErrors.length === 0, "no console errors", consoleErrors);
    checks.ok(pageErrors.length === 0, "no uncaught page exceptions", pageErrors);
    result.checks = checks.result();
    result.status = result.checks.pass ? "PASS" : "FAIL";
  } catch (e) {
    result.status = "FAIL";
    result.error = String(e && e.stack ? e.stack : e);
  }
  await context.close();
  return result;
}

async function contextLossTest(browser, base) {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
  const page = await context.newPage();
  const pageErrors = [];
  page.on("pageerror", (err) => pageErrors.push(String(err && err.stack ? err.stack : err)));
  const checks = new Checks("context-loss");
  const out = { status: "FAIL", checks: null, pageErrors, metricsBefore: null, metricsAfter: null, lostStatus: "", restoredStatus: "", objectsBefore: null, objectsAfter: null, events: null };
  try {
    await page.goto(base + "/glfield.html", { waitUntil: "load", timeout: 45000 });
    await waitForText(page, "#gf-status", (t) => t.includes("WebGL field ready"), 30000);
    const before = await sampleCanvas(page, "#glfield-canvas");
    out.metricsBefore = before;
    const stateBefore = await page.evaluate(() => ({
      status: document.getElementById("gf-status")?.textContent || "",
      path: document.getElementById("gf-path")?.textContent || "",
      objects: document.getElementById("gf-objects")?.textContent || "",
      tex: document.getElementById("gf-tex")?.textContent || "",
      pixel: document.getElementById("gf-pixel")?.textContent || "",
    }));
    out.stateBefore = stateBefore;
    checks.ok(/^\d+ objects$/.test(stateBefore.objects) && parseInt(stateBefore.objects, 10) > 0, "object count is live before loss", { objects: stateBefore.objects });
    const lost = await page.evaluate(async () => {
      const canvas = document.getElementById("glfield-canvas");
      const gl = canvas.getContext("webgl2") || canvas.getContext("webgl") || canvas.getContext("experimental-webgl");
      if (!gl) return { ok: false, reason: "no context" };
      const ext = gl.getExtension("WEBGL_lose_context");
      if (!ext) return { ok: false, reason: "no WEBGL_lose_context" };
      window.__webglCheckGl = gl;
      window.__webglCheckExt = ext;
      window.__webglCheckEvents = { lost: 0, restored: 0 };
      canvas.addEventListener("webglcontextlost", function () { window.__webglCheckEvents.lost++; }, false);
      canvas.addEventListener("webglcontextrestored", function () { window.__webglCheckEvents.restored++; }, false);
      ext.loseContext();
      return { ok: true };
    });
    checks.ok(lost.ok, "WEBGL_lose_context extension fired loseContext", lost);
    const lostStatus = await waitForText(page, "#gf-status", (t) => /context lost/i.test(t), 8000);
    out.lostStatus = lostStatus;
    checks.ok(/context lost/i.test(lostStatus), "page reports the lost context from the real event", { lostStatus });
    await page.waitForTimeout(300);
    const restored = await page.evaluate(() => {
      const ext = window.__webglCheckExt;
      if (!ext) return { ok: false, reason: "lose extension missing before loss" };
      ext.restoreContext();
      return { ok: true };
    });
    checks.ok(restored.ok, "restoreContext fired", restored);
    const restoredStatus = await waitForText(page, "#gf-status", (t) => /restored/i.test(t) && /rebuilt/i.test(t), 12000);
    out.restoredStatus = restoredStatus;
    checks.ok(/restored/i.test(restoredStatus) && /rebuilt/i.test(restoredStatus), "page reports the rebuilt scene after the real restore event", { restoredStatus });
    await page.waitForFunction(() => {
      const el = document.getElementById("gf-ms");
      return !!el && /^\d+(\.\d+)? ms$/.test((el.textContent || "").trim());
    }, null, { timeout: 15000 }).catch(() => {});
    await page.waitForTimeout(800);
    const after = await sampleCanvas(page, "#glfield-canvas");
    out.metricsAfter = after;
    checks.ok(after && after.distinctColors >= 12 && after.nonBackgroundFraction >= 0.04, "canvas draws again after restore", { distinctColors: after && after.distinctColors, nonBackgroundFraction: after && after.nonBackgroundFraction });
    const stateAfter = await page.evaluate(() => ({
      status: document.getElementById("gf-status")?.textContent || "",
      count: document.getElementById("gf-count")?.textContent || "",
      path: document.getElementById("gf-path")?.textContent || "",
      objects: document.getElementById("gf-objects")?.textContent || "",
      tex: document.getElementById("gf-tex")?.textContent || "",
      pixel: document.getElementById("gf-pixel")?.textContent || "",
      objectsRaw: typeof window.__velithGlObjects === "number" ? window.__velithGlObjects : null,
    }));
    out.stateAfter = stateAfter;
    const events = await page.evaluate(() => window.__webglCheckEvents || { lost: 0, restored: 0 });
    out.events = events;
    checks.ok(events.lost >= 1 && events.restored >= 1, "real webglcontextlost and webglcontextrestored events were delivered", events);
    checks.ok(stateAfter.status.includes("WebGL field ready") || stateAfter.status.includes("scene rebuilt"), "status stays healthy after restore", stateAfter);
    checks.ok(/^\d+ objects$/.test(stateAfter.objects) && parseInt(stateAfter.objects, 10) > 0, "object table is rebuilt with live objects after restore", { objects: stateAfter.objects });
    checks.ok(stateAfter.path === stateBefore.path, "instancing/VAO path matches before and after restore", { before: stateBefore.path, after: stateAfter.path });
    checks.ok(/^\d+$/.test(stateAfter.pixel) && parseInt(stateAfter.pixel, 10) > 0, "framebuffer readback works after restore", { pixel: stateAfter.pixel });
    checks.ok(pageErrors.length === 0, "no uncaught exception during context loss/restore", pageErrors);
    const shotName = "glfield-context-restored-1440.png";
    await page.screenshot({ path: join(outDir, shotName), fullPage: false });
    out.screenshots = [shotName];
    out.checks = checks.result();
    out.status = out.checks.pass ? "PASS" : "FAIL";
  } catch (e) {
    out.status = "FAIL";
    out.error = String(e && e.stack ? e.stack : e);
  }
  await context.close();
  return out;
}

async function canvasShot(page, selector) {
  const el = await page.$(selector);
  if (!el) throw new Error("canvas not found: " + selector);
  // Screenshot the canvas element itself, then crop the top 72% (the scene
  // area above the HUD overlay; HUD frame-time text changes every few frames
  // even when the WebGL scene is paused and identical). Element capture does
  // not depend on page scroll, unlike a page.screenshot clip.
  const raw = await el.screenshot();
  const b64 = await page.evaluate(async ({ png }) => {
    const img = new Image();
    img.src = "data:image/png;base64," + png;
    await img.decode();
    const c = document.createElement("canvas");
    c.width = img.width;
    c.height = Math.max(40, Math.floor(img.height * 0.72));
    const ctx = c.getContext("2d");
    ctx.drawImage(img, 0, 0);
    return c.toDataURL("image/png").split(",")[1];
  }, { png: raw.toString("base64") });
  return Buffer.from(b64, "base64");
}

async function measureFrameCadence(page, windowMs) {
  return await page.evaluate(async (ms) => {
    const start = performance.now();
    let last = start;
    let frames = 0;
    const deltas = [];
    await new Promise((resolve) => {
      function tick() {
        const now = performance.now();
        if (now - start >= ms) {
          resolve();
          return;
        }
        frames++;
        deltas.push(now - last);
        last = now;
        requestAnimationFrame(tick);
      }
      requestAnimationFrame(tick);
    });
    const wall = performance.now() - start;
    const sorted = deltas.slice(1).sort((a, b) => a - b);
    const median = sorted.length ? sorted[Math.floor(sorted.length / 2)] : 0;
    return { frames, wallMs: wall, avgMs: wall / Math.max(1, frames), medianMs: median, fps: frames / (wall / 1000) };
  }, windowMs);
}

async function pixelDiff(page, a, b) {
  return await page.evaluate(async ({ a64, b64 }) => {
    async function load(b64) {
      const img = new Image();
      img.src = "data:image/png;base64," + b64;
      await img.decode();
      const c = document.createElement("canvas");
      c.width = img.width;
      c.height = img.height;
      const ctx = c.getContext("2d");
      ctx.drawImage(img, 0, 0);
      return ctx.getImageData(0, 0, c.width, c.height);
    }
    const da = await load(a64);
    const db = await load(b64);
    if (da.width !== db.width || da.height !== db.height) {
      return { width: da.width, height: da.height, diffPixels: da.width * da.height, total: da.width * da.height, diffFraction: 1 };
    }
    let diff = 0;
    const total = da.width * da.height;
    for (let i = 0; i < da.data.length; i += 4) {
      if (Math.abs(da.data[i] - db.data[i]) + Math.abs(da.data[i + 1] - db.data[i + 1]) + Math.abs(da.data[i + 2] - db.data[i + 2]) > 18) diff++;
    }
    return { width: da.width, height: da.height, diffPixels: diff, total, diffFraction: total ? diff / total : 0 };
  }, { a64: a.toString("base64"), b64: b.toString("base64") });
}

async function readAnimState(page) {
  return await page.evaluate(() => {
    const text = (id) => (document.getElementById(id)?.textContent || "").trim();
    return {
      status: text("an-status"),
      ms: text("an-ms"), fps: text("an-fps"), time: text("an-time"), inst: text("an-inst"),
      path: text("an-path"), state: text("an-state"), values: text("an-values"),
      playText: text("an-play"), loopText: text("an-loop"), speedText: text("an-speed"),
      loopPressed: document.getElementById("an-loop")?.getAttribute("aria-pressed") || "",
      mode: text("an-mode"), event: text("an-event"),
      stepText: text("an-step"), stepPressed: document.getElementById("an-step")?.getAttribute("aria-pressed") || "",
      countText: text("an-count"), countPressed: document.getElementById("an-count")?.getAttribute("aria-pressed") || "",
      scrub: document.getElementById("an-scrub")?.value || "",
      blendVal: text("an-blend-val"),
    };
  });
}

async function animationTest(browser, base) {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
  const page = await context.newPage();
  const consoleErrors = [];
  const pageErrors = [];
  page.on("console", (msg) => { if (msg.type() === "error") consoleErrors.push(msg.text()); });
  page.on("pageerror", (err) => pageErrors.push(String(err && err.stack ? err.stack : err)));
  const checks = new Checks("animation");
  const out = { status: "FAIL", checks: null, motion: null, initial: null, paused: null, scrub: null, controls: null, counts: null, newControls: null, consoleErrors, pageErrors };
  try {
    await page.goto(base + "/anim.html", { waitUntil: "load", timeout: 45000 });
    await waitForText(page, "#an-status", (t) => t.includes("Animation ready") && t.includes("clips grid.velanim and bloom.velanim loaded via fetch"), 30000);
    await page.waitForFunction(() => /^\d+(\.\d+)? ms$/.test((document.getElementById("an-ms")?.textContent || "").trim()), null, { timeout: 20000 }).catch(() => {});
    await page.waitForTimeout(700);
    const initial = await readAnimState(page);
    out.initial = initial;
    checks.ok(/^playing /.test(initial.state), "starts playing", { state: initial.state });
    checks.ok(initial.playText === "Pause", "play button shows Pause while playing", { playText: initial.playText });
    const shotA = await canvasShot(page, "#anim-canvas");
    await page.waitForTimeout(300);
    await page.waitForFunction((prev) => (document.getElementById("an-time")?.textContent || "").trim() !== prev, initial.time, { timeout: 12000 });
    await page.waitForTimeout(450);
    const playing = await readAnimState(page);
    const shotB = await canvasShot(page, "#anim-canvas");
    const playingDiff = await pixelDiff(page, shotA, shotB);

    // Pause: the clock stops and two frames must be the same pixels.
    await page.click("#an-play");
    await waitForText(page, "#an-state", (t) => /^paused /.test(t), 10000);
    await page.waitForTimeout(400);
    const p1 = await readAnimState(page);
    const shotP1 = await canvasShot(page, "#anim-canvas");
    await page.waitForTimeout(650);
    const p2 = await readAnimState(page);
    const shotP2 = await canvasShot(page, "#anim-canvas");
    const pausedDiff = await pixelDiff(page, shotP1, shotP2);
    out.paused = { before: p1, after: p2, diff: pausedDiff };
    checks.ok(p1.playText === "Play", "play button shows Play while paused", { playText: p1.playText });

    // Scrub while paused to two different times: the frame must change.
    await page.$eval("#an-scrub", (el) => { el.value = "100"; el.dispatchEvent(new Event("input", { bubbles: true })); });
    await page.waitForFunction(() => {
      const scrub = document.getElementById("an-scrub")?.value || "";
      const t = parseFloat(document.getElementById("an-time")?.textContent || "NaN");
      return scrub === "100" && Math.abs(t - 1.0) < 0.02;
    }, null, { timeout: 10000 });
    await page.waitForTimeout(300);
    const s1 = await readAnimState(page);
    const shotS1 = await canvasShot(page, "#anim-canvas");
    await page.$eval("#an-scrub", (el) => { el.value = "450"; el.dispatchEvent(new Event("input", { bubbles: true })); });
    await page.waitForFunction(() => {
      const scrub = document.getElementById("an-scrub")?.value || "";
      const t = parseFloat(document.getElementById("an-time")?.textContent || "NaN");
      return scrub === "450" && Math.abs(t - 4.5) < 0.02;
    }, null, { timeout: 10000 });
    await page.waitForTimeout(300);
    const s2 = await readAnimState(page);
    const shotS2 = await canvasShot(page, "#anim-canvas");
    const scrubDiff = await pixelDiff(page, shotS1, shotS2);
    out.scrub = { before: s1, after: s2, diff: scrubDiff };

    const motion = {
      playingDiff: playingDiff.diffFraction,
      playingTimeBefore: initial.time,
      playingTimeAfter: playing.time,
      playingTimeChanged: playing.time !== initial.time,
      pausedTimeBefore: p1.time,
      pausedTimeAfter: p2.time,
      pausedTimeSame: p1.time === p2.time,
      pausedDiff: pausedDiff.diffFraction,
      scrubTimeBefore: s1.time,
      scrubTimeAfter: s2.time,
      scrubTimeChanged: s2.time !== s1.time,
      scrubValuesBefore: s1.values,
      scrubValuesAfter: s2.values,
      scrubValuesChanged: s2.values !== s1.values,
      scrubDiff: scrubDiff.diffFraction,
      scrubPausedAfter: !/^paused /.test(s2.state) || s2.playText !== "Play",
      scrubState: s2.state,
      playingDiffDetail: playingDiff,
      pausedDiffDetail: pausedDiff,
      scrubDiffDetail: scrubDiff,
    };
    out.motion = motion;
    assertAnimMotion(checks, motion);

    // v0.72 blend slider: fade the grid clip into the bloom clip while paused.
    const blendShot0 = await canvasShot(page, "#anim-canvas");
    await page.$eval("#an-blend", (el) => { el.value = "100"; el.dispatchEvent(new Event("input", { bubbles: true })); });
    await waitForText(page, "#an-blend-val", (t) => t === "Blend 100%", 10000);
    await page.waitForTimeout(350);
    const blendState100 = await readAnimState(page);
    const blendShot100 = await canvasShot(page, "#anim-canvas");
    const blendDiff = await pixelDiff(page, blendShot0, blendShot100);
    await page.$eval("#an-blend", (el) => { el.value = "50"; el.dispatchEvent(new Event("input", { bubbles: true })); });
    await waitForText(page, "#an-blend-val", (t) => t === "Blend 50%", 10000);
    await page.waitForTimeout(350);
    const blendShot50 = await canvasShot(page, "#anim-canvas");
    const blendDiff50 = await pixelDiff(page, blendShot0, blendShot50);
    await page.$eval("#an-blend", (el) => { el.value = "0"; el.dispatchEvent(new Event("input", { bubbles: true })); });
    await waitForText(page, "#an-blend-val", (t) => t === "Blend 0%", 10000);
    await page.waitForTimeout(350);
    const blendState0 = await readAnimState(page);
    out.blend = { diff100: blendDiff, diff50: blendDiff50, state100: blendState100, state0: blendState0 };
    checks.ok(blendDiff.diffFraction > 0.01, "blend slider changes the pixels while paused", { blendDiff: blendDiff.diffFraction, floor: 0.01 });
    checks.ok(blendDiff50.diffFraction > 0.005, "blend at 50% differs from the grid clip too", { blendDiff50: blendDiff50.diffFraction, floor: 0.005 });
    checks.ok(blendState100.blendVal === "Blend 100%" && blendState0.blendVal === "Blend 0%", "blend slider reports 100% and back to 0%", { at100: blendState100.blendVal, at0: blendState0.blendVal });
    checks.ok(blendState100.values !== s2.values, "blend at 100% changes sampled bloom clip values", { grid: s2.values, bloom: blendState100.values });

    // Loop and speed controls must change visible state.
    await page.click("#an-loop");
    const loopOff = await readAnimState(page);
    await page.click("#an-loop");
    const loopOn = await readAnimState(page);
    await page.click("#an-speed");
    const speedFast = await readAnimState(page);
    await page.click("#an-speed");
    const speedSlow = await readAnimState(page);
    out.controls = { loopOff, loopOn, speedFast, speedSlow };
    checks.ok(loopOff.loopText === "Loop: off" && loopOff.loopPressed === "false", "loop button switches loop off", { loopText: loopOff.loopText, pressed: loopOff.loopPressed });
    checks.ok(loopOn.loopText === "Loop: on" && loopOn.loopPressed === "true", "loop button switches loop on", { loopText: loopOn.loopText, pressed: loopOn.loopPressed });
    checks.ok(speedFast.speedText === "Speed 2x", "speed button steps 1x to 2x", { speedText: speedFast.speedText });
    checks.ok(speedSlow.speedText === "Speed 0.25x", "speed button steps 2x to 0.25x", { speedText: speedSlow.speedText });
    // New v0.71 controls: fixed-step switch.
    await page.click("#an-step");
    await waitForText(page, "#an-mode", (t) => t === "fixed 1/60", 10000);
    const stepOn = await readAnimState(page);
    await page.click("#an-step");
    await waitForText(page, "#an-mode", (t) => t === "frame delta", 10000);
    const stepOff = await readAnimState(page);
    // Event readout: scrub back to 4.2 s fires the named event sweep.
    await page.$eval("#an-scrub", (el) => { el.value = "420"; el.dispatchEvent(new Event("input", { bubbles: true })); });
    await waitForText(page, "#an-event", (t) => t.includes("sweep"), 10000);
    const eventState = await readAnimState(page);
    const eventDiff = await pixelDiff(page, shotS2, await canvasShot(page, "#anim-canvas"));
    // Count switch: 2,400 -> 10,000 and back, with honest measurements at each.
    // Let the smoothed HUD settle, then measure real requestAnimationFrame
    // cadence for 2.5 s at each count so the comparison does not depend on one
    // stale smoothed value.
    await page.waitForTimeout(800);
    const cadence2400 = await measureFrameCadence(page, 2500);
    const beforeCount = await readAnimState(page);
    const count2400Metrics = await sampleCanvas(page, "#anim-canvas");
    await page.click("#an-count");
    await waitForText(page, "#an-inst", (t) => t === "10000 inst", 10000);
    await page.waitForTimeout(1200);
    const cadence10000 = await measureFrameCadence(page, 2500);
    const count10000 = await readAnimState(page);
    const count10000Metrics = await sampleCanvas(page, "#anim-canvas");
    await page.click("#an-count");
    await waitForText(page, "#an-inst", (t) => t === "2400 inst", 10000);
    const countBack = await readAnimState(page);
    out.newControls = { stepOn, stepOff, eventState, beforeCount, cadence2400, cadence10000, count2400Metrics, count10000, count10000Metrics, countBack };
    out.counts = {
      n2400: { ms: beforeCount.ms, fps: beforeCount.fps, raf: cadence2400, metrics: count2400Metrics, state: beforeCount.state },
      n10000: { ms: count10000.ms, fps: count10000.fps, raf: cadence10000, metrics: count10000Metrics, state: count10000.state },
    };
    checks.ok(stepOn.stepText === "Fixed step: on" && stepOn.stepPressed === "true" && stepOn.mode === "fixed 1/60", "fixed-step button switches the clock to fixed 1/60 mode", { stepText: stepOn.stepText, pressed: stepOn.stepPressed, mode: stepOn.mode });
    checks.ok(stepOff.stepText === "Fixed step: off" && stepOff.stepPressed === "false" && stepOff.mode === "frame delta", "fixed-step button switches back to frame delta mode", { stepText: stepOff.stepText, pressed: stepOff.stepPressed, mode: stepOff.mode });
    checks.ok(eventState.event.includes("sweep"), "named event sweep fires when the clock crosses 4.2 s", { event: eventState.event });
    checks.ok(eventDiff.diffFraction > 0.005, "named event flash changes the frame pixels", { diff: eventDiff.diffFraction });
    checks.ok(count2400Metrics && count2400Metrics.distinctColors >= 28, "count 2,400: canvas is not blank", count2400Metrics);
    checks.ok(count10000.inst === "10000 inst" && count10000.countText === "Count: 10,000" && count10000.countPressed === "true", "count button switches to 10,000 instanced cubes", { inst: count10000.inst, countText: count10000.countText, pressed: count10000.countPressed });
    checks.ok(count10000Metrics && count10000Metrics.distinctColors >= 20 && count10000Metrics.nonBackgroundFraction >= 0.1, "count 10,000: canvas draws the batched cube field", count10000Metrics);
    checks.ok(/^\d+(\.\d+)? ms$/.test(count10000.ms) && Number(count10000.ms.split(" ")[0]) > 0, "count 10,000: frame time is a real measured number in ms", { ms: count10000.ms, fps: count10000.fps });
    checks.ok(cadence2400.frames > 0 && cadence2400.avgMs > 0 && cadence10000.frames > 0 && cadence10000.avgMs > 0, "both counts measure real rAF frame cadence", { n2400: cadence2400, n10000: cadence10000 });
    checks.ok(cadence10000.avgMs > cadence2400.avgMs, "10,000 cubes take longer per frame than 2,400 cubes on this renderer", { avgMs2400: cadence2400.avgMs, avgMs10000: cadence10000.avgMs });
    checks.ok(countBack.inst === "2400 inst" && countBack.countText === "Count: 2,400" && countBack.countPressed === "false", "count button switches back to 2,400 cubes", { inst: countBack.inst, countText: countBack.countText, pressed: countBack.countPressed });
    checks.ok(consoleErrors.length === 0, "animation: no console errors", consoleErrors);
    checks.ok(pageErrors.length === 0, "animation: no uncaught page exceptions", pageErrors);
    out.checks = checks.result();
    out.status = out.checks.pass ? "PASS" : "FAIL";
  } catch (e) {
    out.status = "FAIL";
    out.error = String(e && e.stack ? e.stack : e);
  }
  await context.close();
  return out;
}

async function studioTest(browser, base) {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
  const page = await context.newPage();
  const consoleErrors = [];
  const pageErrors = [];
  page.on("console", (msg) => { if (msg.type() === "error") consoleErrors.push(msg.text()); });
  page.on("pageerror", (err) => pageErrors.push(String(err && err.stack ? err.stack : err)));
  const checks = new Checks("studio");
  const out = { status: "FAIL", checks: null, initial: null, controls: null, consoleErrors, pageErrors };
  const read = async () => await page.evaluate(() => {
    const text = (id) => (document.getElementById(id)?.textContent || "").trim();
    const val = (id) => String(document.getElementById(id)?.value ?? "");
    return {
      status: text("st-status"), time: text("st-time"), state: text("st-state"), inst: text("st-inst"), ms: text("st-ms"), fps: text("st-fps"),
      play: text("st-play").replace(/^\d+\s*/, ""), speed: text("st-speed").replace(/^\d+\s*/, ""), scrubVal: text("st-scrub-val"),
      colourVal: text("st-colour-val"), glowVal: text("st-glow-val"), countVal: text("st-count-val"), camVal: text("st-cam-val"), camBVal: text("st-cam-b-val"),
      values: text("st-values"), latch: text("st-latch"), live: text("st-proof-live"), share: text("st-share"),
      scene: val("st-scene"), sceneVal: text("st-scene-val"), record: text("st-record"), recStatus: text("st-rec-status"), recProgress: val("st-rec-progress"), recSize: text("st-rec-size"),
      scrub: val("st-scrub"), colour: val("st-colour"), glow: val("st-glow"), count: val("st-count"), camA: val("st-cam-a"), camB: val("st-cam-b"),
    };
  });
  const setRange = async (id, value) => {
    await page.$eval(id, (el, v) => { el.value = String(v); el.dispatchEvent(new Event("input", { bubbles: true })); }, value);
  };
  try {
    await page.goto(base + "/studio.html", { waitUntil: "load", timeout: 45000 });
    await waitForText(page, "#st-status", (t) => t.includes("Studio ready"), 30000);
    await page.waitForFunction(() => /^\d+(\.\d+)? ms$/.test((document.getElementById("st-ms")?.textContent || "").trim()), null, { timeout: 20000 }).catch(() => {});
    await page.waitForTimeout(700);
    const initial = await read();
    out.initial = initial;
    checks.ok(/^playing /.test(initial.state), "studio: starts playing", { state: initial.state });
    checks.ok(initial.play === "Pause", "studio: play button shows Pause while playing", { play: initial.play });
    checks.ok(initial.speed === "Speed 1x", "studio: speed starts at 1x", { speed: initial.speed });
    checks.ok(/^\d+(\.\d+)? s \/ 8 s$/.test(initial.scrubVal), "studio: scrub label shows seconds of the 8 s loop", { scrubVal: initial.scrubVal });
    checks.ok(initial.colourVal === "45%" && initial.glowVal === "55%" && initial.countVal === "2000", "studio: knob labels start at their real values", { colourVal: initial.colourVal, glowVal: initial.glowVal, countVal: initial.countVal });
    checks.ok(initial.camVal === "A 35 · B 70", "studio: camera key label shows both keys", { camVal: initial.camVal });
    checks.ok(initial.scene === "sunset" && initial.sceneVal === "Sunset crystal", "studio: scene selector starts on sunset crystal", { scene: initial.scene, sceneVal: initial.sceneVal });
    checks.ok(initial.record === "Record 8 s loop" && initial.recProgress === "0" && initial.recSize === "0 B" && /^No recording yet\./.test(initial.recStatus), "studio: recording row starts idle with honest text", { record: initial.record, recProgress: initial.recProgress, recSize: initial.recSize, recStatus: initial.recStatus });

    const shotA = await canvasShot(page, "#studio-canvas");
    await page.waitForFunction((prev) => (document.getElementById("st-time")?.textContent || "").trim() !== prev, initial.time, { timeout: 12000 });
    await page.waitForTimeout(450);
    const playing = await read();
    const shotB = await canvasShot(page, "#studio-canvas");
    const playingDiff = (await pixelDiff(page, shotA, shotB)).diffFraction;
    checks.ok(playingDiff > 0.01, "studio: pixels differ between two sampled times while playing", { playingDiff, floor: 0.01 });
    checks.ok(playing.time !== initial.time, "studio: clock time advances while playing", { before: initial.time, after: playing.time });

    await page.click("#st-play");
    await waitForText(page, "#st-state", (t) => /^paused /.test(t), 10000);
    await page.waitForTimeout(350);
    const p1 = await read();
    const shotP1 = await canvasShot(page, "#studio-canvas");
    await page.waitForTimeout(600);
    const p2 = await read();
    const shotP2 = await canvasShot(page, "#studio-canvas");
    const pausedDiff = (await pixelDiff(page, shotP1, shotP2)).diffFraction;
    checks.ok(p1.play === "Play", "studio: play button shows Play while paused", { play: p1.play });
    checks.ok(p1.time === p2.time, "studio: clock time does not move while paused", { before: p1.time, after: p2.time });
    checks.ok(pausedDiff === 0, "studio: paused clock draws the same pixels", { pausedDiff });

    await page.click("#st-reset");
    await page.waitForTimeout(180);
    const afterReset = await read();
    checks.ok(afterReset.latch === "off", "studio: reset clears the latch", { latch: afterReset.latch });
    checks.ok(afterReset.scrubVal === "0 s / 8 s" && afterReset.scrub === "0", "studio: reset rewinds scrub and label", { scrubVal: afterReset.scrubVal, scrub: afterReset.scrub });
    await page.click("#st-play");
    await waitForText(page, "#st-state", (t) => /^paused /.test(t), 10000);

    await setRange("#st-scrub", 100);
    await page.waitForFunction(() => {
      const t = parseFloat(document.getElementById("st-time")?.textContent || "NaN");
      return Math.abs(t - 1.0) < 0.03;
    }, null, { timeout: 10000 });
    await page.waitForTimeout(300);
    const s1 = await read();
    const shotS1 = await canvasShot(page, "#studio-canvas");
    checks.ok(s1.latch === "off", "studio: latch is off at 1.0 s before the spark at 1.8 s", { latch: s1.latch });
    checks.ok(/blend w 450 \/ 1000/.test(s1.values), "studio: colour knob at 45% produces fixed blend weight 450 / 1000", { values: s1.values });
    await setRange("#st-scrub", 220);
    await page.waitForFunction(() => {
      const t = parseFloat(document.getElementById("st-time")?.textContent || "NaN");
      return Math.abs(t - 2.2) < 0.03;
    }, null, { timeout: 10000 });
    await page.waitForTimeout(300);
    const s2 = await read();
    const shotS2 = await canvasShot(page, "#studio-canvas");
    const scrubDiff = (await pixelDiff(page, shotS1, shotS2)).diffFraction;
    checks.ok(s2.latch === "on @ 1.8 s", "studio: latch fires at the 1.8 s spark and reports its fired time", { latch: s2.latch });
    checks.ok(scrubDiff > 0.01, "studio: scrubbing changes the clock time and the pixels", { scrubDiff, floor: 0.01 });
    await setRange("#st-scrub", 600);
    await page.waitForFunction(() => {
      const t = parseFloat(document.getElementById("st-time")?.textContent || "NaN");
      return Math.abs(t - 6.0) < 0.03;
    }, null, { timeout: 10000 });
    await page.waitForTimeout(300);
    const s3 = await read();
    checks.ok(s3.latch === "on @ 1.8 s", "studio: latch stays on after later scrubbing", { latch: s3.latch });

    await page.click("#st-reset");
    await page.waitForTimeout(150);
    await page.click("#st-play");
    await waitForText(page, "#st-state", (t) => /^paused /.test(t), 10000);
    await setRange("#st-scrub", 400);
    await page.waitForFunction(() => {
      const t = parseFloat(document.getElementById("st-time")?.textContent || "NaN");
      return Math.abs(t - 4.0) < 0.03;
    }, null, { timeout: 10000 });
    await page.waitForTimeout(300);
    const baseShot = await canvasShot(page, "#studio-canvas");

    await setRange("#st-colour", 0);
    await waitForText(page, "#st-colour-val", (t) => t === "0%", 5000);
    await page.waitForFunction(() => /blend w 0 \/ 1000/.test(document.getElementById("st-values")?.textContent || ""), null, { timeout: 5000 });
    await page.waitForTimeout(220);
    const shotHue0 = await canvasShot(page, "#studio-canvas");
    const colourFromBase = (await pixelDiff(page, baseShot, shotHue0)).diffFraction;
    checks.ok(colourFromBase > 0.01, "studio: colour knob changes the pixels at the same clock time", { colourFromBase, floor: 0.01 });
    await setRange("#st-colour", 100);
    await waitForText(page, "#st-colour-val", (t) => t === "100%", 5000);
    await page.waitForFunction(() => /blend w 1000 \/ 1000/.test(document.getElementById("st-values")?.textContent || ""), null, { timeout: 5000 });
    await page.waitForTimeout(220);
    const shotHue100 = await canvasShot(page, "#studio-canvas");
    const colourDiff = (await pixelDiff(page, shotHue0, shotHue100)).diffFraction;
    checks.ok(colourDiff > 0.02, "studio: colour knob spans dusk to dawn through the proved blend weight", { colourDiff, floor: 0.02 });

    await setRange("#st-glow", 0);
    await waitForText(page, "#st-glow-val", (t) => t === "0%", 5000);
    await page.waitForFunction(() => /glow 0%/.test(document.getElementById("st-values")?.textContent || ""), null, { timeout: 5000 });
    await page.waitForTimeout(220);
    const shotGlow0 = await canvasShot(page, "#studio-canvas");
    await setRange("#st-glow", 100);
    await waitForText(page, "#st-glow-val", (t) => t === "100%", 5000);
    await page.waitForFunction(() => /glow 100%/.test(document.getElementById("st-values")?.textContent || ""), null, { timeout: 5000 });
    await page.waitForTimeout(220);
    const shotGlow100 = await canvasShot(page, "#studio-canvas");
    const glowDiff = (await pixelDiff(page, shotGlow0, shotGlow100)).diffFraction;
    checks.ok(glowDiff > 0.01, "studio: glow knob changes the pixels at the same clock time", { glowDiff, floor: 0.01 });

    await setRange("#st-count", 1440);
    await waitForText(page, "#st-count-val", (t) => t === "1440", 5000);
    await page.waitForFunction(() => (document.getElementById("st-inst")?.textContent || "").trim() === "1440 / 2400 inst", null, { timeout: 5000 });
    await page.waitForTimeout(220);
    const shotCount1440 = await canvasShot(page, "#studio-canvas");
    await setRange("#st-count", 2400);
    await waitForText(page, "#st-count-val", (t) => t === "2400", 5000);
    await page.waitForFunction(() => (document.getElementById("st-inst")?.textContent || "").trim() === "2400 / 2400 inst", null, { timeout: 5000 });
    await page.waitForTimeout(220);
    const shotCount2400 = await canvasShot(page, "#studio-canvas");
    const countDiff = (await pixelDiff(page, shotCount1440, shotCount2400)).diffFraction;
    checks.ok(countDiff > 0.002, "studio: shard count changes the drawn pixels", { countDiff, floor: 0.002 });

    await setRange("#st-cam-a", 100);
    await waitForText(page, "#st-cam-val", (t) => t === "A 100 · B 70", 5000);
    await page.waitForFunction(() => /cam keys 100\/70/.test(document.getElementById("st-values")?.textContent || ""), null, { timeout: 5000 });
    await page.waitForTimeout(220);
    const shotCamA = await canvasShot(page, "#studio-canvas");
    const camADiff = (await pixelDiff(page, shotCount2400, shotCamA)).diffFraction;
    checks.ok(camADiff > 0.005, "studio: camera key A changes the pixels at the same clock time", { camADiff, floor: 0.005 });
    await setRange("#st-cam-b", 0);
    await waitForText(page, "#st-cam-b-val", (t) => t === "B 0", 5000);
    await page.waitForFunction(() => /cam keys 100\/0/.test(document.getElementById("st-values")?.textContent || ""), null, { timeout: 5000 });
    await page.waitForTimeout(220);
    const shotCamB = await canvasShot(page, "#studio-canvas");
    const camBDiff = (await pixelDiff(page, shotCamA, shotCamB)).diffFraction;
    checks.ok(camBDiff > 0.005, "studio: camera key B changes the pixels at the same clock time", { camBDiff, floor: 0.005 });
    checks.ok((await read()).values.includes("cam keys 100/0"), "studio: HUD reports both camera keys", {});

    await page.click("#st-speed");
    await waitForText(page, "#st-speed", (t) => t === "Speed 2x", 5000);
    await page.click("#st-speed");
    await waitForText(page, "#st-speed", (t) => t === "Speed 0.5x", 5000);
    await page.click("#st-speed");
    await waitForText(page, "#st-speed", (t) => t === "Speed 1x", 5000);
    checks.ok((await read()).speed === "Speed 1x", "studio: speed button cycles 1x, 2x, 0.5x and back", {});

    const panelRead = async () => await page.evaluate(() => {
      const code = document.getElementById("st-source-code");
      const lines = code ? Array.from(code.querySelectorAll(".st-src-line")) : [];
      const texts = Array.from(code ? code.querySelectorAll(".st-src-text") : []).map((n) => n.textContent);
      const nums = Array.from(code ? code.querySelectorAll(".st-src-num") : []).map((n) => n.textContent);
      return {
        tag: code ? code.tagName : "",
        path: (document.getElementById("st-source-path")?.textContent || "").trim(),
        meta: (document.getElementById("st-source-meta")?.textContent || "").trim(),
        text: texts.join("\n"),
        lines: lines.length,
        firstNum: nums[0] || "",
        lastNum: nums[nums.length - 1] || "",
        highlighted: code ? code.querySelectorAll(".c-kw, .c-str, .c-num, .c-cm").length : 0,
        editable: code ? code.isContentEditable || "value" in code : true,
        scrollWidth: code ? code.scrollWidth : 0,
        clientWidth: code ? code.clientWidth : 0,
      };
    });
    const expectedSource = (source) => readFileSync(join(docs, source), "utf8").replace(/\r\n/g, "\n").replace(/\n+$/, "");
    const realSource = readFileSync(join(docs, "demos", "studio.vel"), "utf8");
    await page.waitForFunction(() => document.getElementById("st-source-path")?.textContent === "demos/studio.vel" && document.querySelectorAll("#st-source-code .st-src-line").length > 500, null, { timeout: 10000 });
    const initialPanel = await panelRead();
    const initialPanelExpected = expectedSource("demos/studio.vel");
    checks.ok(initialPanel.tag === "PRE" && initialPanel.editable === false && initialPanel.path === "demos/studio.vel" && initialPanel.text === initialPanelExpected, "studio: source panel is read-only and matches the committed demos/studio.vel file", { tag: initialPanel.tag, editable: initialPanel.editable, path: initialPanel.path, matches: initialPanel.text === initialPanelExpected });
    checks.ok(initialPanel.lines === initialPanelExpected.split("\n").length && initialPanel.firstNum === "1" && initialPanel.lastNum === String(initialPanelExpected.split("\n").length) && initialPanel.highlighted > 50, "studio: source panel has syntax highlighting and real line numbers", { lines: initialPanel.lines, first: initialPanel.firstNum, last: initialPanel.lastNum, highlighted: initialPanel.highlighted });
    checks.ok(initialPanel.meta.includes("read from the committed file"), "studio: source panel says it read the committed file", { meta: initialPanel.meta });
    await page.evaluate(() => {
      window.__copied = null;
      window.__opened = [];
      try {
        Object.defineProperty(navigator, "clipboard", { value: { writeText: (t) => { window.__copied = t; return Promise.resolve(); } }, configurable: true });
      } catch (e) {}
      window.open = (u) => { window.__opened.push(String(u)); return null; };
    });
    await page.click("#st-copy");
    await page.waitForFunction(() => window.__copied !== null || /^Copied demos\/studio\.vel/.test((document.getElementById("st-share")?.textContent || "").trim()), null, { timeout: 10000 });
    const copied = await page.evaluate(() => window.__copied);
    const shareAfterCopy = (await read()).share;
    checks.ok(copied === realSource || /^Copied demos\/studio\.vel \(\d+ characters\) from the running page\.$/.test(shareAfterCopy), "studio: copy Velith source copies the real demos/studio.vel text", { copiedMatches: copied === realSource, share: shareAfterCopy });
    await page.click("#st-open");
    await page.waitForFunction(() => window.__opened.length > 0, null, { timeout: 10000 });
    const opened = await page.evaluate(() => window.__opened[0] || "");
    let openedSource = "";
    try {
      const m = opened.match(/^playground\.html\?source=([^&]+)&run=1$/);
      if (m) openedSource = Buffer.from(decodeURIComponent(m[1]).replace(/-/g, "+").replace(/_/g, "/"), "base64").toString("utf8");
    } catch (e) {}
    checks.ok(opened.startsWith("playground.html?source=") && opened.endsWith("&run=1") && openedSource === realSource, "studio: open in playground passes the real source and run=1", { opened: opened.slice(0, 80), matches: openedSource === realSource });

    // Scene switching without a page reload.
    const pauseAt = async (t) => {
      await page.click("#st-reset");
      await page.waitForTimeout(140);
      const st = await read();
      if (/^playing /.test(st.state)) {
        await page.click("#st-play");
        await waitForText(page, "#st-state", (v) => /^paused /.test(v), 5000);
      }
      await setRange("#st-scrub", Math.round(t * 100));
      await page.waitForFunction((want) => {
        const v = parseFloat(document.getElementById("st-time")?.textContent || "NaN");
        return Math.abs(v - want) < 0.03;
      }, t, { timeout: 20000 });
      await page.waitForTimeout(280);
    };
    const setScene = async (name, label, source) => {
      await page.selectOption("#st-scene", name);
      await waitForText(page, "#st-status", (t) => t.includes("Studio ready") && t.includes(label), 20000);
      await page.waitForFunction((want) => document.getElementById("st-scene")?.value === want, name, { timeout: 10000 });
      const r = await read();
      checks.ok(r.scene === name && r.sceneVal === label, "studio: scene selector switches to " + name, { scene: r.scene, sceneVal: r.sceneVal });
      checks.ok(r.share.includes(source), "studio: share text names the " + name + " source", { share: r.share });
      checks.ok(r.status.includes(label), "studio: scene ready status names " + label, { status: r.status });
      await page.waitForFunction((want) => document.getElementById("st-source-path")?.textContent === want && document.querySelectorAll("#st-source-code .st-src-line").length > 500, source, { timeout: 10000 });
      const panel = await panelRead();
      const expected = expectedSource(source);
      const lineCount = expected.split("\n").length;
      checks.ok(panel.tag === "PRE" && panel.editable === false, "studio: source panel is read-only on " + name, { tag: panel.tag, editable: panel.editable });
      checks.ok(panel.path === source && panel.text === expected, "studio: source panel reads and matches the committed " + source + " file", { path: panel.path, matches: panel.text === expected });
      checks.ok(panel.lines === lineCount && panel.firstNum === "1" && panel.lastNum === String(lineCount), "studio: source panel shows real line numbers for " + name, { lines: panel.lines, expected: lineCount, first: panel.firstNum, last: panel.lastNum });
      checks.ok(panel.highlighted > 50, "studio: source panel syntax-highlights " + name, { highlighted: panel.highlighted });
    };
    await page.evaluate(() => { window.__studioNoReload = 1; });
    await setScene("rain", "Cold night rain", "demos/studio_rain.vel");
    await pauseAt(4.2);
    const rainShot = await canvasShot(page, "#studio-canvas");
    const rainMetrics = await sampleCanvas(page, "#studio-canvas");
    await setScene("ember", "Warm ember ring", "demos/studio_ember.vel");
    await pauseAt(4.2);
    const emberShot = await canvasShot(page, "#studio-canvas");
    const emberMetrics = await sampleCanvas(page, "#studio-canvas");
    await setScene("orbit", "Slow orbit", "demos/studio_orbit.vel");
    await pauseAt(4.2);
    const orbitShot = await canvasShot(page, "#studio-canvas");
    const orbitMetrics = await sampleCanvas(page, "#studio-canvas");
    await setScene("sunset", "Sunset crystal", "demos/studio.vel");
    await pauseAt(4.2);
    const sunsetShot = await canvasShot(page, "#studio-canvas");
    const sunsetMetrics = await sampleCanvas(page, "#studio-canvas");
    const noReload = await page.evaluate(() => ({ marker: window.__studioNoReload, navs: performance.getEntriesByType("navigation").length }));
    checks.ok(noReload.marker === 1 && noReload.navs === 1, "studio: switching all four scenes never reloads the page", noReload);
    const rainVsSunset = (await pixelDiff(page, rainShot, sunsetShot)).diffFraction;
    const emberVsSunset = (await pixelDiff(page, emberShot, sunsetShot)).diffFraction;
    const rainVsEmber = (await pixelDiff(page, rainShot, emberShot)).diffFraction;
    const orbitVsSunset = (await pixelDiff(page, orbitShot, sunsetShot)).diffFraction;
    const orbitVsRain = (await pixelDiff(page, orbitShot, rainShot)).diffFraction;
    const orbitVsEmber = (await pixelDiff(page, orbitShot, emberShot)).diffFraction;
    checks.ok(rainVsSunset > 0.02 && emberVsSunset > 0.02 && rainVsEmber > 0.02 && orbitVsSunset > 0.02 && orbitVsRain > 0.02 && orbitVsEmber > 0.02, "studio: all four scenes draw different pixels at the same paused clock time", { rainVsSunset, emberVsSunset, rainVsEmber, orbitVsSunset, orbitVsRain, orbitVsEmber });
    checks.ok(rainMetrics && rainMetrics.nonBackgroundFraction >= 0.05 && emberMetrics && emberMetrics.nonBackgroundFraction >= 0.05 && orbitMetrics && orbitMetrics.nonBackgroundFraction >= 0.05 && sunsetMetrics && sunsetMetrics.nonBackgroundFraction >= 0.08, "studio: each scene draws non-blank pixels", { rain: rainMetrics && rainMetrics.nonBackgroundFraction, ember: emberMetrics && emberMetrics.nonBackgroundFraction, orbit: orbitMetrics && orbitMetrics.nonBackgroundFraction, sunset: sunsetMetrics && sunsetMetrics.nonBackgroundFraction });
    out.scenes = { rainVsSunset, emberVsSunset, rainVsEmber, orbitVsSunset, orbitVsRain, orbitVsEmber, rain: rainMetrics, ember: emberMetrics, orbit: orbitMetrics, sunset: sunsetMetrics, noReload };

    // Real 8 s WebM and MP4 downloads with the Opus soundtrack and real GIF
    // export, one scene at a time.
    const recordScenes = [["sunset", "Sunset crystal", "demos/studio.vel"], ["rain", "Cold night rain", "demos/studio_rain.vel"], ["ember", "Warm ember ring", "demos/studio_ember.vel"], ["orbit", "Slow orbit", "demos/studio_orbit.vel"]];
    const recordings = {};
    const gifs = {};
    for (const [sceneName, sceneLabel, sceneSource] of recordScenes) {
      if (sceneName !== "sunset") {
        await setScene(sceneName, sceneLabel, sceneSource);
      }
      await pauseAt(4.2);
      const dims = await page.evaluate(() => { const c = document.getElementById("studio-canvas"); return { w: c ? c.width : 0, h: c ? c.height : 0 }; });
      for (const fmt of ["webm", "mp4"]) {
        await page.selectOption("#st-format", fmt);
        await page.selectOption("#st-audio", "on");
        await page.waitForTimeout(80);
        const gifName = `studio-${sceneName}-loop.gif`;
        const fileName = `studio-${sceneName}-loop.${fmt}`;
        const clipPath = join(outDir, fileName);
        const dlPromise = page.waitForEvent("download", { timeout: 45000 });
        await page.click("#st-record");
        await page.waitForFunction(() => document.getElementById("studio-canvas")?.getAttribute("data-recording") === "1", null, { timeout: 5000 });
        await page.waitForFunction(() => Number(document.getElementById("st-rec-progress")?.value || 0) >= 5, null, { timeout: 10000 });
        const recMid = await read();
        checks.ok(/^recording 8 s loop/.test(recMid.state), "studio: recording state is shown in the HUD", { state: recMid.state });
        checks.ok(Number(recMid.recProgress) >= 5 && Number(recMid.recProgress) <= 239, "studio: recording progress advances frame by frame", { progress: recMid.recProgress });
        checks.ok(/^Recording \d+ \/ 240 frames · \d+(\.\d+)? s of 8 s · \d+(\.\d+)? (B|KB|MB) · \d+x\d+ px$/.test(recMid.recStatus), "studio: recording status reports frames, clock, bytes and backing resolution", { recStatus: recMid.recStatus });
        checks.ok(/^Recording \d+ \/ 240$/.test(recMid.record), "studio: record button shows frame progress", { record: recMid.record });
        if (sceneName === "sunset" && fmt === "webm") {
          await page.selectOption("#st-scene", "rain");
          await page.waitForTimeout(220);
          const blocked = await read();
          checks.ok(blocked.scene === "sunset" && /Scene switching waits/.test(blocked.share), "studio: scene switching is blocked while recording", { scene: blocked.scene, share: blocked.share });
        }
        const download = await dlPromise;
        await download.saveAs(clipPath);
        checks.ok(download.suggestedFilename() === fileName, `studio: recording downloads ${fileName}`, { suggested: download.suggestedFilename() });
        await waitForText(page, "#st-rec-status", (t) => t.startsWith(`Saved ${fileName}`), 15000);
        const recDone = await read();
        const recAttr = await page.$eval("#studio-canvas", (el) => el.getAttribute("data-recording"));
        checks.ok(recDone.record === "Record 8 s loop" && recDone.recProgress === "240" && recDone.recSize !== "0 B" && new RegExp(`^Saved studio-${sceneName}-loop\\.${fmt} · 240 frames at 30 fps · canvas \\d+x\\d+ px · \\d+(\\.\\d+)? (B|KB|MB) · Opus soundtrack$`).test(recDone.recStatus), "studio: finished recording reports saved file, 240 frames, real size and soundtrack", { scene: sceneName, format: fmt, record: recDone.record, progress: recDone.recProgress, size: recDone.recSize, status: recDone.recStatus });
        checks.ok(recAttr === "0" && /^paused /.test(recDone.state), "studio: recording unlock returns the scene to paused and idle", { recAttr, state: recDone.state });
        const clip = analyzeWebm(clipPath, dims.w, dims.h);
        recordings[`${sceneName}-${fmt}`] = { path: clipPath, download: download.suggestedFilename(), scene: sceneName, format: fmt, ...clip };
        if (sceneName === "sunset" && fmt === "webm") out.recording = recordings[`${sceneName}-${fmt}`];
        checks.ok(clip.error === null, `studio: ffprobe and ffmpeg can read the recorded ${fmt.toUpperCase()}`, { scene: sceneName, format: fmt, error: clip.error });
        if (!clip.error) {
          const clipHead = readFileSync(clipPath).subarray(0, 12);
const containerOk = fmt === "mp4" ? clipHead.subarray(4, 8).toString("latin1") === "ftyp" && /mp4|mov/.test(clip.format) : clipHead.subarray(0, 4).toString("hex") === "1a45dfa3" && /webm|matroska/.test(clip.format);
          checks.ok(containerOk, `studio: recorded ${fmt.toUpperCase()} has the real container header`, { scene: sceneName, format: fmt, head: clipHead.toString("latin1").replace(/[^\x20-\x7e]/g, "."), container: clip.format });
          checks.ok(clip.size > 50000, `studio: recorded ${fmt.toUpperCase()} is a real non-trivial file`, { scene: sceneName, format: fmt, size: clip.size });
          checks.ok(/^(vp9|vp8)$/.test(clip.codec), `studio: recorded ${fmt.toUpperCase()} uses a VP8/VP9 video stream`, { scene: sceneName, format: fmt, codec: clip.codec, format: clip.format });
          checks.ok(clip.width === dims.w && clip.height === dims.h && dims.w > 0 && dims.h > 0, `studio: recorded ${fmt.toUpperCase()} keeps the full canvas backing resolution`, { scene: sceneName, format: fmt, video: [clip.width, clip.height], canvas: [dims.w, dims.h] });
          checks.ok(clip.duration >= 7.3 && clip.duration <= 10.5, `studio: recorded ${fmt.toUpperCase()} duration is about 8 s`, { scene: sceneName, format: fmt, duration: clip.duration, lastPts: clip.lastPts, packets: clip.packetCount });
          checks.ok(clip.frames >= 238 && clip.frames <= 242, `studio: recorded ${fmt.toUpperCase()} holds 240 real video frames`, { scene: sceneName, format: fmt, frames: clip.frames, packetCount: clip.packetCount, fps: clip.fps });
          checks.ok(clip.mid.distinctColors >= 28 && clip.mid.nonBackgroundFraction >= 0.05 && clip.mid.meanLuma > 8, `studio: a mid-clip decoded ${fmt.toUpperCase()} frame is not blank`, { scene: sceneName, format: fmt, mid: clip.mid });
          checks.ok(clip.midVsFirst.diffFraction > 0.01, `studio: decoded ${fmt.toUpperCase()} frames change across the loop`, { scene: sceneName, format: fmt, midVsFirst: clip.midVsFirst });
          checks.ok(clip.seam.diffFraction < 0.02, `studio: first and late ${fmt.toUpperCase()} frames fade to the same background for a clean loop seam (at most 2%)`, { scene: sceneName, format: fmt, seam: clip.seam });
          checks.ok(clip.audio && clip.audio.codec === "opus" && clip.audio.channels === 2 && clip.audio.sampleRate === 48000, `studio: recorded ${fmt.toUpperCase()} carries a real stereo 48 kHz Opus track`, { scene: sceneName, format: fmt, audio: clip.audio });
          checks.ok(clip.audio && clip.audio.meanDb !== null && clip.audio.meanDb > -40 && clip.audio.maxDb !== null && clip.audio.maxDb <= 0, `studio: recorded ${fmt.toUpperCase()} audio is audible and does not clip`, { scene: sceneName, format: fmt, audio: clip.audio });
          checks.ok(clip.size <= 3 * 1024 * 1024, `studio: recorded ${fmt.toUpperCase()} clip stays at or below about 3 MB`, { scene: sceneName, format: fmt, size: clip.size, limit: 3 * 1024 * 1024 });
          if (clip.size <= 3 * 1024 * 1024) {
            const committed = join(root, "docs", "assets", fileName);
            const existingAudio = existsSync(committed) ? audioTrackInfo(committed) : null;
            const replace = !existsSync(committed) || clip.size <= Math.floor(statSync(committed).size * 0.9) || !existingAudio || existingAudio.codec !== "opus";
            if (replace) copyFileSync(clipPath, committed);
            if (sceneName === "sunset" && fmt === "webm") out.clipCommitted = "docs/assets/studio-sunset-loop.webm";
            recordings[`${sceneName}-${fmt}`].committed = existsSync(committed) ? `docs/assets/${fileName}` : "";
          }
        }
        if (fmt === "webm") {
      // Real GIF export from the frames captured during that recording.
      await page.waitForFunction(() => {
        const b = document.getElementById("st-gif");
        return b && !b.disabled && /^GIF ready from 100 recorded frames/.test((document.getElementById("st-gif-status")?.textContent || "").trim());
      }, null, { timeout: 60000 });
      const gifReady = await page.evaluate(() => ({
        status: (document.getElementById("st-gif-status")?.textContent || "").trim(),
        size: (document.getElementById("st-gif-size")?.textContent || "").trim(),
        disabled: !!document.getElementById("st-gif")?.disabled,
      }));
      checks.ok(/^GIF ready from 100 recorded frames \(320x\d+ px, 12\.5 fps, per-frame adaptive palette with 256-entry global fallback, no audio\)/.test(gifReady.status) && gifReady.size === "not encoded yet" && gifReady.disabled === false, "studio: GIF export becomes ready after recording from 100 captured frames", { scene: sceneName, ...gifReady });
      const gifDlPromise = page.waitForEvent("download", { timeout: 60000 });
      await page.click("#st-gif");
      const gifDownload = await gifDlPromise;
      const gifPath = join(outDir, gifName);
      await gifDownload.saveAs(gifPath);
      checks.ok(gifDownload.suggestedFilename() === gifName, `studio: GIF export downloads ${gifName}`, { suggested: gifDownload.suggestedFilename() });
      await waitForText(page, "#st-gif-status", (t) => t.startsWith(`Saved ${gifName}`), 60000);
      const gifDone = await page.evaluate(() => ({
        status: (document.getElementById("st-gif-status")?.textContent || "").trim(),
        size: (document.getElementById("st-gif-size")?.textContent || "").trim(),
        disabled: !!document.getElementById("st-gif")?.disabled,
      }));
      const gif = analyzeGif(gifPath, 320);
      const gifStats = await page.evaluate(() => window.__studioLastGif);
      gifs[sceneName] = { ...gif, scene: sceneName, download: gifDownload.suggestedFilename(), encoding: gifStats };
      checks.ok(new RegExp(`^Saved studio-${sceneName}-loop\\.gif · (?:adaptive \\d[\\d,]* B \\(fixed \\d[\\d,]* B\\)|fixed global \\d[\\d,]* B \\(fixed is smaller than adaptive \\d[\\d,]* B\\)) · 320x\\d+ px · 100 frames at 12\\.5 fps · (?:per-frame adaptive palette \\(256 local colours, 256-entry global fallback\\)|256-colour global fallback palette) · no audio · encoded in \\d+ ms$`).test(gifDone.status.replace(`Saved ${gifName}`, `Saved studio-${sceneName}-loop.gif`)) && /^\d[\d,]* B$/.test(gifDone.size), "studio: finished GIF export reports both palette byte sizes, chosen file, frames and palette", { scene: sceneName, ...gifDone });
      checks.ok(!!gifStats && gifStats.scene === sceneName && gifStats.frames === 100 && gifStats.bytes === gif.size && gifStats.fixedBytes > 15000 && gifStats.adaptiveBytes > 15000, "studio: GIF encoder reports real fixed and adaptive byte sizes for " + sceneName, { scene: sceneName, stats: gifStats });
      checks.ok(!!gifStats && gifStats.chosenMode === (gifStats.adaptiveBytes <= gifStats.fixedBytes ? "per-frame adaptive" : "global fallback") && gifStats.adaptiveMagic === "GIF89a" && gifStats.adaptiveLocalPalettes === 100, "studio: adaptive GIF path produced a 100-local-palette GIF89a and the smaller file was downloaded for " + sceneName, { scene: sceneName, stats: gifStats });
      checks.ok(!!gifStats && gifStats.adaptiveError <= gifStats.fixedError, "studio: adaptive palette has lower or equal colour error than the fixed cube for " + sceneName, { scene: sceneName, fixedError: gifStats && gifStats.fixedError, adaptiveError: gifStats && gifStats.adaptiveError });
      checks.ok(gif.error === null, "studio: ffprobe and ffmpeg can read the exported GIF", { scene: sceneName, error: gif.error });
      if (!gif.error) {
        checks.ok(gif.magic === "GIF89a" && gif.version === "89a", "studio: GIF download has the real GIF89a header", { scene: sceneName, magic: gif.magic });
        checks.ok(gif.width === 320 && gif.height >= 100 && gif.probeWidth === 320 && gif.probeHeight === gif.height, "studio: GIF keeps 320 px width and full aspect height", { scene: sceneName, size: [gif.width, gif.height], probe: [gif.probeWidth, gif.probeHeight] });
        checks.ok(gif.frames === 100 && gif.probeFrames === 100 && gif.codec === "gif", "studio: GIF holds 100 decoded frames at about 12.5 fps", { scene: sceneName, frames: gif.frames, probeFrames: gif.probeFrames, codec: gif.codec });
        checks.ok(gif.delayCs === 8 && gif.fps >= 12 && gif.fps <= 15 && Math.abs(gif.durationSeconds - 8.0) < 0.05, "studio: GIF frame delay is 8 cs (12.5 fps) across an 8 s loop", { scene: sceneName, delayCs: gif.delayCs, fps: gif.fps, duration: gif.durationSeconds });
        checks.ok(gif.paletteEntries === 256 && gif.loop, "studio: GIF has a 256-entry global fallback palette and loops forever", { scene: sceneName, palette: gif.paletteEntries, loop: gif.loop });
        if (gif.paletteMode === "per-frame adaptive") {
          checks.ok(gif.localPalettes === 100 && gif.localPaletteEntries === 256, "studio: adaptive GIF writes 100 local 256-colour palettes", { scene: sceneName, localPalettes: gif.localPalettes, localPaletteEntries: gif.localPaletteEntries });
        } else {
          checks.ok(gif.localPalettes === 0 && gif.usedPaletteEntries === 216, "studio: global fallback GIF uses the 216-colour cube", { scene: sceneName, localPalettes: gif.localPalettes, used: gif.usedPaletteEntries });
        }
        checks.ok((gifStats && gifStats.chosenMode === "per-frame adaptive") === (gif.paletteMode === "per-frame adaptive"), "studio: downloaded GIF palette mode matches the palette winner for " + sceneName, { scene: sceneName, mode: gif.paletteMode, chosen: gifStats && gifStats.chosenMode });
        checks.ok(gif.size > 15000 && gif.size <= 3 * 1024 * 1024, "studio: GIF is a real non-trivial file at or below about 3 MB", { scene: sceneName, size: gif.size });
        checks.ok(gif.mid.distinctColors >= 12 && gif.mid.nonBackgroundFraction >= 0.04 && gif.mid.meanLuma > 7, "studio: a decoded mid-GIF frame is not blank", { scene: sceneName, mid: gif.mid });
        checks.ok(gif.midVsFirst.diffFraction > 0.01, "studio: decoded GIF frames change across the loop", { scene: sceneName, midVsFirst: gif.midVsFirst });
        if (gif.size <= 3 * 1024 * 1024) {
          const committedGif = join(root, "docs", "assets", gifName);
          if (!existsSync(committedGif)) {
            copyFileSync(gifPath, committedGif);
          } else {
            const existingSize = statSync(committedGif).size;
            const existingMode = gifFilePaletteMode(committedGif);
            const freshAdaptive = gifStats && gifStats.chosenMode === "per-frame adaptive" && gif.paletteMode === "per-frame adaptive";
            const keepSmaller = gif.size < existingSize && (!freshAdaptive || existingMode === "global" || existingSize > gif.size);
            if (keepSmaller) copyFileSync(gifPath, committedGif);
          }
          gifs[sceneName].committed = existsSync(committedGif) ? `docs/assets/${gifName}` : "";
        }
      }
        }
      }
    }
    out.recordings = recordings;
    out.gifs = gifs;

    // Unsupported-browser error path: remove captureStream and require a clear error, no download.
    const errContext = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
    const errPage = await errContext.newPage();
    const errPageErrors = [];
    errPage.on("pageerror", (e) => errPageErrors.push(String(e)));
    await errPage.addInitScript(() => {
      try {
        Object.defineProperty(HTMLCanvasElement.prototype, "captureStream", { value: undefined, configurable: true });
      } catch (e) {}
    });
    await errPage.goto(base + "/studio.html", { waitUntil: "load", timeout: 45000 });
    await waitForText(errPage, "#st-status", (t) => t.includes("Studio ready"), 30000);
    await errPage.click("#st-record");
    const errStatus = await waitForText(errPage, "#st-rec-status", (t) => /^Cannot record:/.test(t), 5000);
    const errState = await errPage.evaluate(() => ({
      record: (document.getElementById("st-record")?.textContent || "").trim(),
      progress: String(document.getElementById("st-rec-progress")?.value ?? ""),
      size: (document.getElementById("st-rec-size")?.textContent || "").trim(),
      data: document.getElementById("studio-canvas")?.getAttribute("data-recording"),
    }));
    checks.ok(/^Cannot record: This browser cannot capture the canvas \(captureStream is not available\)\.$/.test(errStatus), "studio: unsupported browser shows a clear captureStream error", { errStatus });
    checks.ok(errState.record === "Record 8 s loop" && errState.progress === "0" && errState.size === "0 B" && errState.data !== "1", "studio: unsupported browser leaves the recorder idle with no bytes", errState);
    checks.ok(errPageErrors.length === 0, "studio: unsupported browser error path has no uncaught exceptions", errPageErrors);
    await errContext.close();

    checks.ok(consoleErrors.length === 0, "studio: no console errors", consoleErrors);
    checks.ok(pageErrors.length === 0, "studio: no uncaught page exceptions", pageErrors);
    out.controls = { playingDiff, scrubDiff, colourDiff, glowDiff, countDiff, camADiff, camBDiff, pausedDiff, timeChanged: playing.time !== initial.time, latch: s2.latch };
    out.checks = checks.result();
    out.status = out.checks.pass ? "PASS" : "FAIL";
  } catch (e) {
    out.status = "FAIL";
    out.error = String(e && e.stack ? e.stack : e);
  }
  await context.close();
  return out;
}

async function studioScenesTest(browser, base) {
  const checks = new Checks("studio-scenes");
  const out = { status: "FAIL", checks: null, widths: {}, consoleErrors: [], pageErrors: [] };
  try {
    for (const width of [1440, 390]) {
      const context = await browser.newContext({ viewport: { width, height: width === 390 ? 844 : 900 }, deviceScaleFactor: 1 });
      const page = await context.newPage();
      page.on("console", (msg) => { if (msg.type() === "error") out.consoleErrors.push(width + ": " + msg.text()); });
      page.on("pageerror", (err) => out.pageErrors.push(width + ": " + String(err && err.stack ? err.stack : err)));
      const setRange = async (id, value) => {
        await page.$eval(id, (el, v) => { el.value = String(v); el.dispatchEvent(new Event("input", { bubbles: true })); }, value);
      };
      const pauseAt = async (t) => {
        await page.click("#st-reset");
        await page.waitForTimeout(140);
        const state = await page.$eval("#st-state", (el) => (el.textContent || "").trim());
        if (/^playing /.test(state)) {
          await page.click("#st-play");
          await waitForText(page, "#st-state", (v) => /^paused /.test(v), 5000);
        }
        await setRange("#st-scrub", Math.round(t * 100));
        await page.waitForFunction((want) => {
          const v = parseFloat(document.getElementById("st-time")?.textContent || "NaN");
          return Math.abs(v - want) < 0.03;
        }, t, { timeout: 20000 });
        await page.waitForTimeout(300);
      };
      await page.goto(base + "/studio.html", { waitUntil: "load", timeout: 45000 });
      await waitForText(page, "#st-status", (t) => t.includes("Studio ready"), 30000);
      await page.evaluate(() => { window.__scenesNoReload = 1; });
      const shots = {};
      const metrics = {};
      for (const [name, label] of [["sunset", "Sunset crystal"], ["rain", "Cold night rain"], ["ember", "Warm ember ring"], ["orbit", "Slow orbit"]]) {
        if (name !== "sunset") {
          await page.selectOption("#st-scene", name);
          await waitForText(page, "#st-status", (t) => t.includes("Studio ready") && t.includes(label), 20000);
          await page.waitForFunction((want) => document.getElementById("st-scene")?.value === want, name, { timeout: 10000 });
        }
        await pauseAt(4.2);
        const fullPath = join(root, "docs", "assets", `studio-${name}-${width}.png`);
        await page.evaluate(() => window.scrollTo(0, 0));
        await page.screenshot({ path: fullPath, fullPage: true });
        copyFileSync(fullPath, join(shotsDir, `studio-${name}-${width}.png`));
        if (name === "sunset") {
          copyFileSync(fullPath, join(root, "docs", "assets", `studio-${width}.png`));
          copyFileSync(fullPath, join(shotsDir, `studio-${width}.png`));
        }
        out.widths[`${name}-${width}`] = `docs/assets/studio-${name}-${width}.png`;
        metrics[name] = await sampleCanvas(page, "#studio-canvas");
        shots[name] = await canvasShot(page, "#studio-canvas");
        const m = metrics[name];
        checks.ok(m && m.nonBackgroundFraction >= 0.05 && m.distinctColors >= 20 && m.meanLuma > 7, `studio scenes @ ${width}px: ${name} is not blank`, { scene: name, width, metrics: m });
        const layout = await page.evaluate(() => {
          const rect = (id) => {
            const el = document.getElementById(id);
            if (!el) return null;
            const r = el.getBoundingClientRect();
            return { left: r.left, right: r.right, top: r.top, bottom: r.bottom, width: r.width, height: r.height };
          };
          return {
            innerWidth: window.innerWidth,
            scrollWidth: document.documentElement.scrollWidth,
            scene: rect("st-scene"), record: rect("st-record"), progress: rect("st-rec-progress"), status: rect("st-rec-status"),
            recordText: (document.getElementById("st-record")?.textContent || "").trim(),
            statusText: (document.getElementById("st-rec-status")?.textContent || "").trim(),
          };
        });
        const fits = (r) => r && r.width > 20 && r.height > 4 && r.left >= -1 && r.right <= layout.innerWidth + 1;
        checks.ok(layout.scrollWidth <= layout.innerWidth + 1, `studio scenes @ ${width}px: no horizontal overflow on ${name}`, { scrollWidth: layout.scrollWidth, innerWidth: layout.innerWidth });
        checks.ok(fits(layout.scene) && fits(layout.record) && fits(layout.progress) && fits(layout.status), `studio scenes @ ${width}px: scene select, record button, progress and status fit the viewport on ${name}`, { width, scene: layout.scene, record: layout.record, progress: layout.progress, status: layout.status });
        checks.ok(layout.recordText === "Record 8 s loop" && /^No recording yet\./.test(layout.statusText), `studio scenes @ ${width}px: recording controls stay idle on ${name}`, { record: layout.recordText, status: layout.statusText });
      }
      const noReload = await page.evaluate(() => ({ marker: window.__scenesNoReload, navs: performance.getEntriesByType("navigation").length }));
      checks.ok(noReload.marker === 1 && noReload.navs === 1, `studio scenes @ ${width}px: all four scenes switch without reloading the page`, noReload);
      const diffSR = (await pixelDiff(page, shots.sunset, shots.rain)).diffFraction;
      const diffSE = (await pixelDiff(page, shots.sunset, shots.ember)).diffFraction;
      const diffRE = (await pixelDiff(page, shots.rain, shots.ember)).diffFraction;
      const diffSO = (await pixelDiff(page, shots.sunset, shots.orbit)).diffFraction;
      const diffRO = (await pixelDiff(page, shots.rain, shots.orbit)).diffFraction;
      const diffEO = (await pixelDiff(page, shots.ember, shots.orbit)).diffFraction;
      checks.ok(diffSR > 0.02 && diffSE > 0.02 && diffRE > 0.02 && diffSO > 0.02 && diffRO > 0.02 && diffEO > 0.02, `studio scenes @ ${width}px: scene canvas pixels are pairwise different`, { sunsetRain: diffSR, sunsetEmber: diffSE, rainEmber: diffRE, sunsetOrbit: diffSO, rainOrbit: diffRO, emberOrbit: diffEO });
      out.widths[`diffs-${width}`] = { sunsetRain: diffSR, sunsetEmber: diffSE, rainEmber: diffRE, sunsetOrbit: diffSO, rainOrbit: diffRO, emberOrbit: diffEO };
      await context.close();
    }
    checks.ok(out.consoleErrors.length === 0, "studio scenes: no console errors at either width", out.consoleErrors);
    checks.ok(out.pageErrors.length === 0, "studio scenes: no uncaught page exceptions at either width", out.pageErrors);
    out.checks = checks.result();
    out.status = out.checks.pass ? "PASS" : "FAIL";
  } catch (e) {
    out.status = "FAIL";
    out.error = String(e && e.stack ? e.stack : e);
  }
  return out;
}

async function fixedStepTest(browser, base) {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
  const page = await context.newPage();
  const consoleErrors = [];
  const pageErrors = [];
  page.on("console", (msg) => { if (msg.type() === "error") consoleErrors.push(msg.text()); });
  page.on("pageerror", (err) => pageErrors.push(String(err && err.stack ? err.stack : err)));
  const checks = new Checks("fixed-step");
  const out = { status: "FAIL", checks: null, modeA: null, modeB: null, timeA: null, timeB: null, stateA: null, stateB: null, deltaA: 30, deltaB: 50, framesA: 80, framesB: 48, diff: null, metrics: null, consoleErrors, pageErrors };
  try {
    // Inject a manual requestAnimationFrame queue so the harness can deliver
    // exact frame deltas (30 ms vs 50 ms) that sum to the same elapsed time.
    await page.addInitScript(() => {
      window.__rafQueue = [];
      window.__rafSeq = 1;
      window.__pumpNow = 0;
      window.requestAnimationFrame = function (cb) {
        const id = window.__rafSeq++;
        window.__rafQueue.push({ id, cb });
        return id;
      };
      window.cancelAnimationFrame = function (id) {
        window.__rafQueue = window.__rafQueue.filter((item) => item.id !== id);
      };
      window.__pumpFrame = function (deltaMs) {
        window.__pumpNow += deltaMs;
        const queue = window.__rafQueue;
        window.__rafQueue = [];
        for (const item of queue) item.cb(window.__pumpNow);
        return window.__rafQueue.length;
      };
    });
    await page.goto(base + "/anim.html", { waitUntil: "load", timeout: 45000 });
    await waitForText(page, "#an-status", (t) => t.includes("Animation ready") && t.includes("clips grid.velanim and bloom.velanim loaded via fetch"), 30000);
    await page.click("#an-step");
    await waitForText(page, "#an-mode", (t) => t === "fixed 1/60", 10000);
    // One warm-up frame lets the loop set its previous timestamp; its delta is
    // zero. After that each pumped frame delivers exactly the chosen delta.
    await page.evaluate(() => { window.__pumpFrame(0); });
    // Run A: 80 frames x 30 ms = 2.4 s elapsed -> 144 fixed steps.
    await page.click("#an-reset");
    await page.evaluate(() => { for (let i = 0; i < 80; i++) window.__pumpFrame(30); });
    await page.evaluate(() => { for (let i = 0; i < 6; i++) window.__pumpFrame(0); });
    await page.waitForFunction(() => (document.getElementById("an-time")?.textContent || "").trim() === "2.4 s", null, { timeout: 10000 });
    await page.click("#an-play");
    await page.evaluate(() => { for (let i = 0; i < 6; i++) window.__pumpFrame(0); });
    const a = await readAnimState(page);
    const shotA = await canvasShot(page, "#anim-canvas");
    out.modeA = a.mode;
    out.timeA = a.time;
    out.stateA = a.state;
    out.metrics = await sampleCanvas(page, "#anim-canvas");
    // Run B: reset, then 48 frames x 50 ms = 2.4 s elapsed -> 144 fixed steps.
    await page.click("#an-reset");
    await page.evaluate(() => { for (let i = 0; i < 48; i++) window.__pumpFrame(50); });
    await page.evaluate(() => { for (let i = 0; i < 6; i++) window.__pumpFrame(0); });
    await page.waitForFunction(() => (document.getElementById("an-time")?.textContent || "").trim() === "2.4 s", null, { timeout: 10000 });
    await page.click("#an-play");
    await page.evaluate(() => { for (let i = 0; i < 6; i++) window.__pumpFrame(0); });
    const b = await readAnimState(page);
    const shotB = await canvasShot(page, "#anim-canvas");
    out.modeB = b.mode;
    out.timeB = b.time;
    out.stateB = b.state;
    out.diff = await pixelDiff(page, shotA, shotB);
    out.runA = a;
    out.runB = b;
    assertFixedStep(checks, out);
    checks.ok(out.metrics && out.metrics.distinctColors >= 20, "fixed step: the compared canvas frame is not blank", out.metrics);
    checks.ok(consoleErrors.length === 0, "fixed step: no console errors", consoleErrors);
    checks.ok(pageErrors.length === 0, "fixed step: no uncaught page exceptions", pageErrors);
    out.checks = checks.result();
    out.status = out.checks.pass ? "PASS" : "FAIL";
  } catch (e) {
    out.status = "FAIL";
    out.error = String(e && e.stack ? e.stack : e);
  }
  await context.close();
  return out;
}

async function readMotionState(page) {
  return await page.evaluate(() => {
    const text = (id) => (document.getElementById(id)?.textContent || "").trim();
    return {
      status: text("mo-status"),
      ms: text("mo-ms"), fps: text("mo-fps"), cpu: text("mo-cpu"), time: text("mo-time"), inst: text("mo-inst"),
      path: text("mo-path"), state: text("mo-state"), latch: text("mo-latch"), values: text("mo-values"),
      playText: text("mo-play"), loopText: text("mo-loop"), speedText: text("mo-speed"),
      loopPressed: document.getElementById("mo-loop")?.getAttribute("aria-pressed") || "",
      blendVal: text("mo-blend-val"), benchStats: text("mo-bench-stats"),
      scrub: document.getElementById("mo-scrub")?.value || "",
    };
  });
}

async function motionTest(browser, base) {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
  const page = await context.newPage();
  const consoleErrors = [];
  const pageErrors = [];
  page.on("console", (msg) => { if (msg.type() === "error") consoleErrors.push(msg.text()); });
  page.on("pageerror", (err) => pageErrors.push(String(err && err.stack ? err.stack : err)));
  const checks = new Checks("motion");
  const out = { status: "FAIL", checks: null, motion: null, initial: null, paused: null, scrub: null, latch: null, blend: null, bench: null, controls: null, consoleErrors, pageErrors };
  try {
    await page.goto(base + "/motion.html", { waitUntil: "load", timeout: 45000 });
    await waitForText(page, "#mo-status", (t) => t.includes("Motion ready") && t.includes("clips motion_a.velanim and motion_b.velanim loaded via fetch"), 30000);
    await page.waitForFunction(() => /^\d+(\.\d+)? ms$/.test((document.getElementById("mo-ms")?.textContent || "").trim()), null, { timeout: 20000 }).catch(() => {});
    await page.waitForTimeout(700);
    const initial = await readMotionState(page);
    out.initial = initial;
    checks.ok(/^playing /.test(initial.state), "motion: starts playing", { state: initial.state });
    checks.ok(initial.playText === "Pause", "motion: play button shows Pause while playing", { playText: initial.playText });
    const shotA = await canvasShot(page, "#motion-canvas");
    await page.waitForTimeout(300);
    await page.waitForFunction((prev) => (document.getElementById("mo-time")?.textContent || "").trim() !== prev, initial.time, { timeout: 12000 });
    await page.waitForTimeout(450);
    const playing = await readMotionState(page);
    const shotB = await canvasShot(page, "#motion-canvas");
    const playingDiff = await pixelDiff(page, shotA, shotB);

    // Pause and prove identical pixels while the clock is still.
    await page.click("#mo-play");
    await waitForText(page, "#mo-state", (t) => /^paused /.test(t), 10000);
    await page.waitForTimeout(400);
    const p1 = await readMotionState(page);
    const shotP1 = await canvasShot(page, "#motion-canvas");
    await page.waitForTimeout(650);
    const p2 = await readMotionState(page);
    const shotP2 = await canvasShot(page, "#motion-canvas");
    const pausedDiff = await pixelDiff(page, shotP1, shotP2);
    out.paused = { before: p1, after: p2, diff: pausedDiff };
    checks.ok(p1.playText === "Play", "motion: play button shows Play while paused", { playText: p1.playText });

    // Reset clears the latch and rewinds to time 0, then pause again so scrub checks are stable.
    await page.click("#mo-reset");
    await page.waitForTimeout(150);
    await page.click("#mo-play");
    await waitForText(page, "#mo-state", (t) => /^paused /.test(t), 10000);
    const resetState = await readMotionState(page);
    checks.ok(resetState.latch === "off", "motion: reset clears the latch", { latch: resetState.latch });
    await page.$eval("#mo-scrub", (el) => { el.value = "100"; el.dispatchEvent(new Event("input", { bubbles: true })); });
    await page.waitForFunction(() => {
      const scrub = document.getElementById("mo-scrub")?.value || "";
      const t = parseFloat(document.getElementById("mo-time")?.textContent || "NaN");
      return scrub === "100" && Math.abs(t - 1.0) < 0.02;
    }, null, { timeout: 10000 });
    await page.waitForTimeout(350);
    const s1 = await readMotionState(page);
    const shotS1 = await canvasShot(page, "#motion-canvas");
    checks.ok(s1.latch === "off", "motion: latch is off at 1.0 s before ignite", { latch: s1.latch });
    // Scrub past ignite at 2.0 s to 5.5 s.
    await page.$eval("#mo-scrub", (el) => { el.value = "550"; el.dispatchEvent(new Event("input", { bubbles: true })); });
    await page.waitForFunction(() => {
      const scrub = document.getElementById("mo-scrub")?.value || "";
      const t = parseFloat(document.getElementById("mo-time")?.textContent || "NaN");
      return scrub === "550" && Math.abs(t - 5.5) < 0.02;
    }, null, { timeout: 10000 });
    await page.waitForTimeout(350);
    const s2 = await readMotionState(page);
    const shotS2 = await canvasShot(page, "#motion-canvas");
    const scrubDiff = await pixelDiff(page, shotS1, shotS2);
    out.scrub = { before: s1, after: s2, diff: scrubDiff };
    // Latch on at 5.5 s, capture pixels, reset latch, capture off pixels at same time, then
    // re-arm by scrubbing back to 1.0 s and forward to 5.5 s to compare at the same time.
    const latchOnState = await readMotionState(page);
    const shotLatchOn = await canvasShot(page, "#motion-canvas");
    await page.click("#mo-latch-reset");
    await waitForText(page, "#mo-latch", (t) => t === "off", 10000);
    await page.waitForTimeout(350);
    const latchOffState = await readMotionState(page);
    const shotLatchOff = await canvasShot(page, "#motion-canvas");
    const latchDiff = await pixelDiff(page, shotLatchOn, shotLatchOff);
    await page.$eval("#mo-scrub", (el) => { el.value = "100"; el.dispatchEvent(new Event("input", { bubbles: true })); });
    await page.waitForFunction(() => {
      const scrub = document.getElementById("mo-scrub")?.value || "";
      const t = parseFloat(document.getElementById("mo-time")?.textContent || "NaN");
      return scrub === "100" && Math.abs(t - 1.0) < 0.05;
    }, null, { timeout: 10000 });
    await page.waitForTimeout(400);
    await page.$eval("#mo-scrub", (el) => { el.value = "550"; el.dispatchEvent(new Event("input", { bubbles: true })); });
    await page.waitForFunction(() => {
      const scrub = document.getElementById("mo-scrub")?.value || "";
      const t = parseFloat(document.getElementById("mo-time")?.textContent || "NaN");
      const latch = (document.getElementById("mo-latch")?.textContent || "").trim();
      return scrub === "550" && Math.abs(t - 5.5) < 0.05 && /^on @ 2/.test(latch);
    }, null, { timeout: 10000 });
    await page.waitForTimeout(300);
    const latchRearmedState = await readMotionState(page);
    // Latch stays on when scrubbing further forward to 7.0 s.
    await page.$eval("#mo-scrub", (el) => { el.value = "700"; el.dispatchEvent(new Event("input", { bubbles: true })); });
    await page.waitForFunction(() => {
      const scrub = document.getElementById("mo-scrub")?.value || "";
      const t = parseFloat(document.getElementById("mo-time")?.textContent || "NaN");
      return scrub === "700" && Math.abs(t - 7.0) < 0.05;
    }, null, { timeout: 10000 });
    await page.waitForTimeout(350);
    const latchLaterState = await readMotionState(page);
    out.latch = { latchOnState, latchOffState, latchRearmedState, latchLaterState, latchDiff };
    checks.ok(latchOnState.latch === "on @ 2 s" || /^on @ 2(\.0+)? s$/.test(latchOnState.latch), "motion: latch turns on at 2.0 s", { latch: latchOnState.latch });
    checks.ok(/latch 1/.test(latchOnState.values), "motion: latch value shows on in sampled values", { values: latchOnState.values });
    checks.ok(latchOffState.latch === "off" && /latch 0/.test(latchOffState.values), "motion: reset latch turns it off", { latch: latchOffState.latch, values: latchOffState.values });
    checks.ok(/^on @ 2(\.0+)? s$/.test(latchLaterState.latch) && /latch 1/.test(latchLaterState.values), "motion: latch stays on after scrubbing to 7.0 s", { latch: latchLaterState.latch, values: latchLaterState.values });
    checks.ok(latchDiff.diffFraction > 0.01, "motion: latch state changes pixels at the same time", { latchDiff: latchDiff.diffFraction, floor: 0.01 });

    // Blend slider while paused at 7.0 s: 0 -> 100 changes pixels and values at the same time.
    const shotBlendStart = await canvasShot(page, "#motion-canvas");
    await page.$eval("#mo-blend", (el) => { el.value = "100"; el.dispatchEvent(new Event("input", { bubbles: true })); });
    await waitForText(page, "#mo-blend-val", (t) => t === "Blend 100%", 10000);
    await page.waitForTimeout(350);
    const blendEndState = await readMotionState(page);
    const shotBlendEnd = await canvasShot(page, "#motion-canvas");
    const blendDiff = await pixelDiff(page, shotBlendStart, shotBlendEnd);
    await page.$eval("#mo-blend", (el) => { el.value = "0"; el.dispatchEvent(new Event("input", { bubbles: true })); });
    await waitForText(page, "#mo-blend-val", (t) => t === "Blend 0%", 10000);
    await page.waitForTimeout(300);
    out.blend = { blendEndState, blendDiff };
    checks.ok(blendEndState.blendVal === "Blend 100%", "motion: blend slider reports 100%", { blendVal: blendEndState.blendVal });
    checks.ok(/blend 100/.test(blendEndState.values), "motion: sampled values show blend 100", { values: blendEndState.values });
    checks.ok(blendDiff.diffFraction > 0.01, "motion: blend 100% changes pixels at the same time", { blendDiff: blendDiff.diffFraction, floor: 0.01 });

    // Loop and speed buttons.
    await page.click("#mo-loop");
    const loopOff = await readMotionState(page);
    await page.click("#mo-loop");
    const loopOn = await readMotionState(page);
    await page.click("#mo-speed");
    const speedFast = await readMotionState(page);
    await page.click("#mo-speed");
    const speedSlow = await readMotionState(page);
    out.controls = { loopOff, loopOn, speedFast, speedSlow };
    checks.ok(loopOff.loopText === "Loop: off" && loopOff.loopPressed === "false", "motion: loop button switches loop off", { loopText: loopOff.loopText });
    checks.ok(loopOn.loopText === "Loop: on" && loopOn.loopPressed === "true", "motion: loop button switches loop on", { loopText: loopOn.loopText });
    checks.ok(speedFast.speedText === "Speed 2x", "motion: speed button steps 1x to 2x", { speedText: speedFast.speedText });
    checks.ok(speedSlow.speedText === "Speed 0.25x", "motion: speed button steps 2x to 0.25x", { speedText: speedSlow.speedText });

    // Upload bench: per-object uniform calls versus one packed upload.
    await page.click("#mo-bench");
    const benchText = await waitForText(page, "#mo-bench-stats", (t) => /upload bench \(\d+ reps, \d+ objects\): per-object \d+ ms, packed \d+ ms/.test(t), 90000);
    const bench = parseUploadBench(benchText);
    out.bench = { text: benchText, parsed: bench };
    report.drawSpeed = { source: "motion.html upload bench (24 reps x 10,000 objects)", text: benchText, parsed: bench };
    checks.ok(!!bench, "motion: upload bench reports real per-object and packed timings", { text: benchText });
    if (bench) assertMotionBench(checks, bench);

    const motion = {
      playingDiff: playingDiff.diffFraction,
      timeBefore: initial.time, timeAfter: playing.time, timeChanged: playing.time !== initial.time,
      pausedTimeBefore: p1.time, pausedTimeAfter: p2.time, pausedTimeSame: p1.time === p2.time,
      pausedDiff: pausedDiff.diffFraction,
      scrubTimeBefore: s1.time, scrubTimeAfter: s2.time, scrubTimeChanged: s2.time !== s1.time,
      scrubDiff: scrubDiff.diffFraction,
      latchOffAtOne: s1.latch,
      latchOnAtLater: s2.latch,
      latchStayed: /^on @ 2(\.0+)? s$/.test(latchLaterState.latch) && /latch 1/.test(latchLaterState.values),
      latchLater: latchLaterState.latch,
      latchDiff: latchDiff.diffFraction,
      blendDiff: blendDiff.diffFraction,
      blendEnd: blendEndState.blendVal,
      valuesAtBlendEnd: blendEndState.values,
    };
    out.motion = motion;
    assertMotionMotion(checks, motion);
    checks.ok(consoleErrors.length === 0, "motion: no console errors", consoleErrors);
    checks.ok(pageErrors.length === 0, "motion: no uncaught page exceptions", pageErrors);
    out.checks = checks.result();
    out.status = out.checks.pass ? "PASS" : "FAIL";
  } catch (e) {
    out.status = "FAIL";
    out.error = String(e && e.stack ? e.stack : e);
  }
  await context.close();
  return out;
}

async function measureRafFps(page, windowMs) {
  return await page.evaluate((windowMs) => new Promise((resolve) => {
    const text = (id) => (document.getElementById(id)?.textContent || "").trim();
    const times = [];
    const start = performance.now();
    function tick(ts) {
      times.push(ts);
      if (ts - start < windowMs) requestAnimationFrame(tick);
      else {
        const n = times.length - 1;
        const avg = n > 0 ? (times[times.length - 1] - times[0]) / n : 0;
        resolve({
          frames: n,
          avgMs: Math.round(avg * 100) / 100,
          fps: avg > 0 ? Math.round((1000 / avg) * 10) / 10 : 0,
          hudMs: text("mo-ms") || text("ti-ms") || text("st-ms"),
          hudFps: text("mo-fps") || text("ti-fps") || text("st-fps"),
          inst: text("mo-inst") || text("ti-inst") || text("st-inst"),
          res: text("mo-res") || text("ti-res") || text("st-res"),
          dpr: window.devicePixelRatio || 1,
          canvas: (() => { const c = document.getElementById("motion-canvas") || document.getElementById("tide-canvas") || document.getElementById("studio-canvas"); return c ? [c.width, c.height, c.clientWidth, c.clientHeight] : null; })(),
        });
      }
    }
    requestAnimationFrame(tick);
  }), windowMs);
}

async function fpsGuard(browser, base) {
  const checks = new Checks("fps-guard");
  const out = { status: "FAIL", checks: null, samples: {} };
  try {
    for (const [pagePath, statusId, ready] of [["motion.html", "mo-status", "Motion ready"], ["tide.html", "ti-status", "Tide ready"], ["studio.html", "st-status", "Studio ready"]]) {
      for (const width of [1440, 390]) {
        const context = await browser.newContext({ viewport: { width, height: width === 390 ? 844 : 900 }, deviceScaleFactor: 1 });
        const page = await context.newPage();
        await page.goto(base + "/" + pagePath, { waitUntil: "load", timeout: 45000 });
        await waitForText(page, "#" + statusId, (t) => t.includes(ready), 30000);
        await page.waitForTimeout(1800);
        const sample = await measureRafFps(page, 2000);
        const key = pagePath + "-" + width;
        out.samples[key] = sample;
        checks.ok(sample.frames >= 10, pagePath + ": real rAF sampling collected frames at " + width + "px", sample);
        // Sharpness floor: backing store >= 0.9x CSS pixels and >= 1x device pixel ratio.
        const cv = sample.canvas || [0, 0, 0, 0];
        const scaleW = cv[2] > 0 ? cv[0] / cv[2] : 0, scaleH = cv[3] > 0 ? cv[1] / cv[3] : 0;
        const dpr = Number(sample.dpr) > 0 ? Number(sample.dpr) : 1;
        const needWidth = Math.max(Math.round(cv[2] * 0.9), Math.round(cv[2] * dpr));
        const needHeight = Math.max(Math.round(cv[3] * 0.9), Math.round(cv[3] * dpr));
        const sharpDetail = { backing: [cv[0], cv[1]], css: [cv[2], cv[3]], ratio: [Math.round(scaleW * 1000) / 1000, Math.round(scaleH * 1000) / 1000], dpr, requiredBacking: [needWidth, needHeight] };
        checks.ok(cv[2] > 0 && cv[3] > 0 && scaleW >= 0.9 && scaleH >= 0.9, pagePath + " @ " + width + "px: sharpness floor, backing store is at least 0.9x CSS pixels", sharpDetail);
        checks.ok(cv[2] > 0 && cv[3] > 0 && scaleW >= dpr - 0.001 && scaleH >= dpr - 0.001, pagePath + " @ " + width + "px: sharpness floor, backing store is at least 1x device pixel ratio (" + dpr + "x)", sharpDetail);
        checks.ok(cv[0] >= needWidth && cv[1] >= needHeight, pagePath + " @ " + width + "px: sharpness floor combined (>=0.9x CSS and >=1x DPR)", sharpDetail);
        // Adaptive draw budget must stay at or above 60% of the scene capacity.
        const instMatch = String(sample.inst || "").match(/^(\d+)\s*\/\s*(\d+)\s+inst$/);
        const drawn = instMatch ? Number(instMatch[1]) : 0;
        const capacity = instMatch ? Number(instMatch[2]) : 0;
        const floor = Math.ceil(capacity * 0.6);
        checks.ok(!!instMatch && capacity > 0 && drawn >= floor, pagePath + " @ " + width + "px: adaptive draw budget stays at or above 60% of scene capacity (" + floor + " of " + capacity + ")", { inst: sample.inst, drawn, capacity, floor });
        checks.ok(sample.fps >= 50, pagePath + " @ " + width + "px: real rAF average holds at least 50 fps", { fps: sample.fps, avgMs: sample.avgMs, backing: [cv[0], cv[1]], css: [cv[2], cv[3]], drawn, capacity });
        checks.ok(sample.avgMs <= 20.0, pagePath + " @ " + width + "px: real rAF average frame time stays within 20 ms", { fps: sample.fps, avgMs: sample.avgMs, backing: [cv[0], cv[1]], css: [cv[2], cv[3]], drawn, capacity });
        await context.close();
      }
    }
    out.checks = checks.result();
    out.status = out.checks.pass ? "PASS" : "FAIL";
  } catch (e) {
    out.status = "FAIL";
    out.error = String(e && e.stack ? e.stack : e);
  }
  return out;
}

async function sitePhoneTest(browser, base) {
  const checks = new Checks("site-phone");
  const out = { status: "FAIL", checks: null, widths: {}, consoleErrors: [], pageErrors: [] };
  try {
    const pages = readdirSync(docs).filter((f) => f.endsWith(".html")).sort();
    for (const width of [390, 320]) {
      const context = await browser.newContext({ viewport: { width, height: width === 390 ? 844 : 700 }, deviceScaleFactor: 1 });
      const page = await context.newPage();
      const overflow = [];
      for (const name of pages) {
        try {
          await page.goto(base + "/" + name, { waitUntil: "load", timeout: 30000 });
          await page.waitForTimeout(name === "index.html" ? 1200 : 120);
          const m = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, bw: document.body.scrollWidth, vw: window.innerWidth }));
          if (m.sw > m.vw + 1) overflow.push({ name, sw: m.sw, bw: m.bw, vw: m.vw });
        } catch (e) {
          overflow.push({ name, error: String(e && e.message ? e.message : e).slice(0, 120) });
        }
      }
      out.widths[width] = { pages: pages.length, overflow };
      checks.ok(overflow.length === 0, `phone width ${width}px: every site page fits the viewport with no sideways scroll`, overflow);
      await context.close();
    }
    out.checks = checks.result();
    out.status = out.checks.pass ? "PASS" : "FAIL";
  } catch (e) {
    out.status = "FAIL";
    out.error = String(e && e.stack ? e.stack : e);
  }
  return out;
}

// v0.83.0 site patch: home hero fit check. At phone, tablet and desktop widths
// the display headline must keep line boxes at least 1.0em, no hero block may
// overlap another block, the bottom rail must stay on one line and every hero
// block must sit fully inside the viewport fold with no horizontal overflow.
async function heroLayoutTest(browser, base) {
  const checks = new Checks("hero-layout");
  const out = { status: "FAIL", checks: null, widths: {}, pageErrors: [] };
  try {
    const widths = [[360, 780], [390, 844], [414, 896], [768, 1024], [1440, 900]];
    for (const [width, height] of widths) {
      const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1, reducedMotion: "reduce" });
      const page = await context.newPage();
      const errors = [];
      page.on("pageerror", (e) => errors.push(String(e && e.message ? e.message : e)));
      await page.goto(base + "/index.html", { waitUntil: "load", timeout: 30000 });
      await page.evaluate(() => document.fonts.ready);
      await page.waitForTimeout(250);
      const m = await page.evaluate(() => {
        const q = (s) => document.querySelector(s);
        const rect = (el) => {
          const b = el.getBoundingClientRect();
          return { left: +b.left.toFixed(2), top: +b.top.toFixed(2), right: +b.right.toFixed(2), bottom: +b.bottom.toFixed(2), width: +b.width.toFixed(2), height: +b.height.toFixed(2) };
        };
        const font = (el) => {
          const c = getComputedStyle(el);
          return { size: parseFloat(c.fontSize), line: parseFloat(c.lineHeight), ratio: +(parseFloat(c.lineHeight) / parseFloat(c.fontSize)).toFixed(3) };
        };
        const overlaps = (a, b) => Math.min(a.right, b.right) - Math.max(a.left, b.left) > 0.5 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 0.5;
        const lineCount = (el) => {
          const tops = new Set();
          const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
          let node;
          while ((node = walker.nextNode())) {
            if (!node.nodeValue.trim()) continue;
            const range = document.createRange();
            range.selectNodeContents(node);
            for (const r of range.getClientRects()) {
              if (r.width > 0.5 && r.height > 0.5) tops.add(Math.round(r.top * 2));
            }
          }
          return tops.size;
        };
        const h1 = q(".hero h1");
        const tag = q(".hero-tag");
        const deck = q(".hero-deck");
        const actions = q(".hero-actions");
        const foot = q(".hero-foot");
        const meta = q(".hero-meta");
        const hero = q(".hero");
        const rises = [
          ["h1", h1.querySelector(".hero-rise")],
          ...Array.from(tag.querySelectorAll(".hero-rise")).map((el, i) => [`tag${i + 1}`, el]),
        ].map(([name, el]) => ({ name, box: rect(el), scrollHeight: el.scrollHeight, clientHeight: el.clientHeight }));
        const buttons = Array.from(actions.querySelectorAll("a,button")).map((el) => ({ text: el.textContent.trim().replace(/\s+/g, " "), box: rect(el) }));
        const railKids = Array.from(foot.children).filter((el) => getComputedStyle(el).display !== "none" && el.getBoundingClientRect().width > 0).map((el) => ({
          text: el.textContent.trim().replace(/\s+/g, " "), box: rect(el), lines: lineCount(el), scrollWidth: el.scrollWidth, clientWidth: el.clientWidth,
        }));
        const blocks = {
          h1: rect(h1), tag: rect(tag), deck: rect(deck), actions: rect(actions), foot: rect(foot), meta: rect(meta),
        };
        return {
          innerWidth: window.innerWidth, innerHeight: window.innerHeight,
          clientWidth: document.documentElement.clientWidth,
          scrollWidth: document.documentElement.scrollWidth,
          hero: rect(hero), blocks,
          h1Font: font(h1), tagFont: font(tag),
          rises, buttons, rail: { box: rect(foot), kids: railKids },
        };
      });
      out.widths[width] = {
        h1: m.h1Font, tag: m.tagFont, h1Box: m.blocks.h1, tagBox: m.blocks.tag, footBox: m.blocks.foot,
        railLines: m.rail.kids.map((k) => k.lines), errors: errors.length,
      };
      if (errors.length) out.pageErrors.push({ width, errors });
      checks.ok(errors.length === 0, `hero ${width}px: no page errors`, errors);
      checks.ok(m.h1Font.ratio >= 0.999, `hero ${width}px: headline line-height is at least 1.0em`, m.h1Font);
      checks.ok(m.tagFont.ratio >= 0.999, `hero ${width}px: display tag line-height is at least 1.0em`, m.tagFont);
      checks.ok(m.scrollWidth <= m.clientWidth + 1, `hero ${width}px: no sideways page overflow`, { scrollWidth: m.scrollWidth, clientWidth: m.clientWidth });
      const pairs = [
        ["h1", "tag"], ["h1", "deck"], ["h1", "actions"], ["h1", "foot"], ["h1", "meta"],
        ["tag", "deck"], ["tag", "actions"], ["tag", "foot"], ["tag", "meta"],
        ["deck", "actions"], ["deck", "foot"], ["deck", "meta"], ["actions", "foot"], ["actions", "meta"],
      ];
      const overlapList = [];
      for (const [a, b] of pairs) {
        const ra = m.blocks[a], rb = m.blocks[b];
        if (Math.min(ra.right, rb.right) - Math.max(ra.left, rb.left) > 0.5 && Math.min(ra.bottom, rb.bottom) - Math.max(ra.top, rb.top) > 0.5) overlapList.push(`${a}/${b}`);
      }
      checks.ok(overlapList.length === 0, `hero ${width}px: no hero block overlaps another block`, { overlaps: overlapList, blocks: m.blocks });
      const clipped = [];
      const checkVisible = (name, box, extraTop = 0) => {
        if (box.left < -0.5 || box.top < -0.5 + extraTop || box.right > m.clientWidth + 0.5 || box.bottom > m.innerHeight + 0.5 || box.bottom > m.hero.bottom + 0.5) clipped.push({ name, box });
      };
      for (const [name, box] of Object.entries(m.blocks)) checkVisible(name, box);
      for (const b of m.buttons) checkVisible("button:" + b.text, b.box);
      for (const k of m.rail.kids) checkVisible("rail:" + k.text, k.box);
      checks.ok(clipped.length === 0, `hero ${width}px: headline, tag, deck, buttons and rail sit fully inside the fold and viewport`, clipped);
      const riseProblems = m.rises.filter((r) => r.scrollHeight > r.clientHeight + 1 || r.box.height < 1);
      checks.ok(riseProblems.length === 0, `hero ${width}px: display line boxes do not clip their glyphs`, riseProblems);
      const railWrapped = m.rail.kids.filter((k) => k.lines !== 1 || k.scrollWidth > k.clientWidth + 1);
      checks.ok(railWrapped.length === 0, `hero ${width}px: bottom rail items stay on one line`, railWrapped);
      const railOutside = m.rail.kids.filter((k) => k.box.left < m.rail.box.left - 0.5 || k.box.right > m.rail.box.right + 0.5);
      checks.ok(railOutside.length === 0, `hero ${width}px: bottom rail items stay inside the rail`, { foot: m.rail.box, kids: m.rail.kids });
      const railOverlap = [];
      for (let i = 0; i < m.rail.kids.length; i++) for (let j = i + 1; j < m.rail.kids.length; j++) {
        const a = m.rail.kids[i].box, b = m.rail.kids[j].box;
        if (Math.min(a.right, b.right) - Math.max(a.left, b.left) > 0.5 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 0.5) railOverlap.push([m.rail.kids[i].text, m.rail.kids[j].text]);
      }
      checks.ok(railOverlap.length === 0, `hero ${width}px: bottom rail items do not overlap`, railOverlap);
      await context.close();
    }
    out.checks = checks.result();
    out.status = out.checks.pass ? "PASS" : "FAIL";
  } catch (e) {
    out.status = "FAIL";
    out.error = String(e && e.stack ? e.stack : e);
  }
  return out;
}

async function main() {
  const st = selfTest();
  report.selfTest = st;
  if (!st.passed) {
    report.status = "FAIL";
    report.errors.push("self-test did not report FAIL on deliberately wrong values");
    writeReport();
    console.error("WebGL browser check self-test FAILED");
    process.exit(1);
  }
  console.log("Self-test: deliberately wrong values -> " + st.observed + " (" + st.failedAssertions + "/" + st.totalAssertions + " assertions failed)");
  let server = null;
  let browser = null;
  try {
    const base = baseArg || await (async () => {
      server = await startServer();
      const addr = server.address();
      return `http://127.0.0.1:${addr.port}`;
    })();
    report.base = base;
    try {
      browser = await chromium.launch({
        headless: true,
        args: [
          "--use-gl=angle",
          "--use-angle=swiftshader",
          "--enable-unsafe-swiftshader",
          "--ignore-gpu-blocklist",
          "--disable-gpu-sandbox",
        ],
      });
    } catch (e) {
      const msg = String(e && e.message ? e.message : e).split("\n")[0];
      printSkip("Chromium could not start (" + msg + "). Install Playwright Chromium and its system libraries, or run in an environment with them; no real-browser pixels were measured.");
    }
    report.browser = await browser.version();
    report.launch = { headless: true, args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist", "--disable-gpu-sandbox"] };
    const viewports = [{ width: 1440, height: 900 }, { width: 390, height: 844 }];
    for (const [pagePath, msId, statusId, canvasSel] of [
      ["glfield.html", "gf-ms", "gf-status", "#glfield-canvas"],
      ["gl.html", "gl-ms", "gl-status", "#gl-canvas"],
      ["anim.html", "an-ms", "an-status", "#anim-canvas"],
      ["motion.html", "mo-ms", "mo-status", "#motion-canvas"],
      ["tide.html", "ti-ms", "ti-status", "#tide-canvas"],
      ["studio.html", "st-ms", "st-status", "#studio-canvas"],
    ]) {
      report.pages[pagePath] = [];
      for (const vp of viewports) {
        const r = await runPage(browser, base, pagePath, msId, statusId, vp, canvasSel);
        report.pages[pagePath].push(r);
        console.log(`${pagePath} @ ${vp.width}px: ${r.status}` + (r.metrics ? ` (${r.metrics.distinctColors} colours, ${(r.metrics.nonBackgroundFraction * 100).toFixed(1)}% non-bg, ${r.state.msText}, ${r.state.fpsText} fps)` : ""));
        if (r.status !== "PASS") {
          for (const c of r.checks ? r.checks.checks : []) if (!c.pass) console.log("  FAIL: " + c.name + " " + JSON.stringify(c.detail));
          if (r.error) console.log("  ERROR: " + r.error.split("\n")[0]);
        }
      }
    }
    if (report.vaoBench) console.log(`VAO bench @ 1440px: off ${report.vaoBench.offMs} ms, on ${report.vaoBench.onMs} ms` + (report.vaoBench.speedup ? ` (${report.vaoBench.speedup.toFixed(2)}x)` : ""));
    report.contextLoss = await contextLossTest(browser, base);
    console.log("Context loss/restore: " + report.contextLoss.status);
    if (report.contextLoss.status !== "PASS") {
      for (const c of report.contextLoss.checks ? report.contextLoss.checks.checks : []) if (!c.pass) console.log("  FAIL: " + c.name + " " + JSON.stringify(c.detail));
      if (report.contextLoss.error) console.log("  ERROR: " + report.contextLoss.error.split("\n")[0]);
    }
    report.animation = await animationTest(browser, base);
    console.log("Animation motion/pause/scrub: " + report.animation.status);
    if (report.animation.status !== "PASS") {
      for (const c of report.animation.checks ? report.animation.checks.checks : []) if (!c.pass) console.log("  FAIL: " + c.name + " " + JSON.stringify(c.detail));
      if (report.animation.error) console.log("  ERROR: " + report.animation.error.split("\n")[0]);
    }
    if (report.animation.counts) {
      const c24 = report.animation.counts.n2400;
      const c10 = report.animation.counts.n10000;
      console.log(`Animation counts @ 1440px (HUD / rAF avg over 2.5 s): 2,400 -> ${c24.ms} / ${c24.fps} fps HUD, ${c24.raf.avgMs.toFixed(1)} ms / ${c24.raf.fps.toFixed(1)} fps rAF; 10,000 -> ${c10.ms} / ${c10.fps} fps HUD, ${c10.raf.avgMs.toFixed(1)} ms / ${c10.raf.fps.toFixed(1)} fps rAF`);
    }
    report.motion = await motionTest(browser, base);
    console.log("Motion play/pause/scrub/latch/blend/bench @ 1440px: " + report.motion.status);
    if (report.motion.status !== "PASS") {
      for (const c of report.motion.checks ? report.motion.checks.checks : []) if (!c.pass) console.log("  FAIL: " + c.name + " " + JSON.stringify(c.detail));
      if (report.motion.error) console.log("  ERROR: " + report.motion.error.split("\n")[0]);
    }
    if (report.motion.bench) console.log("Upload bench: " + report.motion.bench.text);
    if (report.motion.motion) {
      const mm = report.motion.motion;
      console.log(`Motion diffs: playing ${(mm.playingDiff * 100).toFixed(2)}%, paused ${mm.pausedDiff}, scrub ${(mm.scrubDiff * 100).toFixed(2)}%, latch same-time ${(mm.latchDiff * 100).toFixed(2)}%, blend same-time ${(mm.blendDiff * 100).toFixed(2)}%; latch ${mm.latchOffAtOne} -> ${mm.latchOnAtLater} -> ${mm.latchLater}`);
    }
    report.fpsGuard = await fpsGuard(browser, base);
    console.log("FPS regression guard (real rAF avg over 2 s): " + report.fpsGuard.status);
    if (report.fpsGuard.samples) for (const k of Object.keys(report.fpsGuard.samples)) { const v = report.fpsGuard.samples[k]; const cv = v.canvas || [0,0,0,0]; console.log(`  ${k}: ${v.avgMs.toFixed(2)} ms / ${v.fps} fps rAF (HUD ${v.hudMs}, ${v.hudFps} fps, ${v.inst}, backing ${cv[0]}x${cv[1]} / CSS ${cv[2]}x${cv[3]} @ ${v.dpr}x, HUD res ${v.res})`); }
    if (report.fpsGuard.status !== "PASS") {
      for (const c of report.fpsGuard.checks ? report.fpsGuard.checks.checks : []) if (!c.pass) console.log("  FAIL: " + c.name + " " + JSON.stringify(c.detail));
      if (report.fpsGuard.error) console.log("  ERROR: " + report.fpsGuard.error.split("\n")[0]);
    }
    report.studio = await studioTest(browser, base);
    console.log("Studio controls, proof state and share actions @ 1440px: " + report.studio.status);
    if (report.studio.status !== "PASS") {
      for (const c of report.studio.checks ? report.studio.checks.checks : []) if (!c.pass) console.log("  FAIL: " + c.name + " " + JSON.stringify(c.detail));
      if (report.studio.error) console.log("  ERROR: " + report.studio.error.split("\n")[0]);
    }
    if (report.studio.controls) {
      const sc = report.studio.controls;
      console.log(`Studio diffs: playing ${(sc.playingDiff * 100).toFixed(2)}%, scrub ${(sc.scrubDiff * 100).toFixed(2)}%, colour ${(sc.colourDiff * 100).toFixed(2)}%, glow ${(sc.glowDiff * 100).toFixed(2)}%, count ${(sc.countDiff * 100).toFixed(2)}%, cam A ${(sc.camADiff * 100).toFixed(2)}%, cam B ${(sc.camBDiff * 100).toFixed(2)}%`);
    }
    if (report.studio.recording) {
      const rc = report.studio.recording;
      if (rc.error) console.log("Studio recording analysis error: " + rc.error);
      else console.log(`Studio recording: ${rc.size} bytes, ${rc.codec}, ${rc.width}x${rc.height}, ${rc.frames} frames, ${rc.duration.toFixed(2)} s, seam diff ${(rc.seam.diffFraction * 100).toFixed(2)}%, mid non-bg ${(rc.mid.nonBackgroundFraction * 100).toFixed(2)}%` + (report.studio.clipCommitted ? ` · committed ${report.studio.clipCommitted}` : ""));
    }
    for (const [name, rc] of Object.entries(report.studio.recordings || {})) {
      if (rc.error) console.log(`Studio ${name} clip analysis error: ${rc.error}`);
      else console.log(`Studio ${name} clip: ${rc.size} bytes, ${rc.codec}, ${rc.width}x${rc.height}, ${rc.frames} frames, ${rc.duration.toFixed(2)} s, seam diff ${(rc.seam.diffFraction * 100).toFixed(2)}%, mid non-bg ${(rc.mid.nonBackgroundFraction * 100).toFixed(2)}%, audio ${rc.audio ? rc.audio.codec + " " + rc.audio.channels + "ch " + rc.audio.sampleRate + " Hz mean " + rc.audio.meanDb + " dB max " + rc.audio.maxDb + " dB" : "none"}` + (rc.committed ? ` · committed ${rc.committed}` : ""));
    }
    for (const [name, gf] of Object.entries(report.studio.gifs || {})) {
      if (gf.error) console.log(`Studio ${name} GIF analysis error: ${gf.error}`);
      else console.log(`Studio ${name} GIF: ${gf.size} bytes, ${gf.magic}, ${gf.width}x${gf.height}, ${gf.frames} frames, ${gf.delayCs} cs / ${gf.fps.toFixed(1)} fps, ${gf.durationSeconds.toFixed(2)} s, ${gf.paletteMode || "global"} palette, loop ${gf.loop}` + (gf.encoding ? ` · fixed ${gf.encoding.fixedBytes} B, adaptive ${gf.encoding.adaptiveBytes} B, chosen ${gf.encoding.chosenMode}` : "") + (gf.committed ? ` · committed ${gf.committed}` : ""));
    }
    if (report.studio.scenes) console.log("Studio scene diffs @ 1440px: sunset-rain " + (report.studio.scenes.rainVsSunset * 100).toFixed(2) + "%, sunset-ember " + (report.studio.scenes.emberVsSunset * 100).toFixed(2) + "%, rain-ember " + (report.studio.scenes.rainVsEmber * 100).toFixed(2) + "%, sunset-orbit " + (report.studio.scenes.orbitVsSunset * 100).toFixed(2) + "%, rain-orbit " + (report.studio.scenes.orbitVsRain * 100).toFixed(2) + "%, ember-orbit " + (report.studio.scenes.orbitVsEmber * 100).toFixed(2) + "%");
    report.studioScenes = await studioScenesTest(browser, base);
    console.log("Studio scenes screenshots and 390/1440 layout: " + report.studioScenes.status);
    if (report.studioScenes.status !== "PASS") {
      for (const c of report.studioScenes.checks ? report.studioScenes.checks.checks : []) if (!c.pass) console.log("  FAIL: " + c.name + " " + JSON.stringify(c.detail));
      if (report.studioScenes.error) console.log("  ERROR: " + report.studioScenes.error.split("\n")[0]);
    }
    if (report.studioScenes.status === "PASS") {
      // The still frames are regenerated above, so rebuild the generated gallery
      // data from the files on disk before leaving the gate.
      execFileSync(process.execPath, [join(root, "scripts", "build_studio_gallery.mjs")], { cwd: root, stdio: "inherit" });
      report.gallery = "rebuilt after studio screenshots";
    }
    report.phoneWidth = await sitePhoneTest(browser, base);
    console.log("Site phone width sweep (all docs pages @ 390 and 320px): " + report.phoneWidth.status + (report.phoneWidth.widths ? ` (${report.phoneWidth.widths[390].pages} pages at 390 px, ${report.phoneWidth.widths[320].pages} pages at 320 px)` : ""));
    if (report.phoneWidth.status !== "PASS") {
      for (const c of report.phoneWidth.checks ? report.phoneWidth.checks.checks : []) if (!c.pass) console.log("  FAIL: " + c.name + " " + JSON.stringify(c.detail));
      if (report.phoneWidth.error) console.log("  ERROR: " + report.phoneWidth.error.split("\n")[0]);
    }
    report.heroLayout = await heroLayoutTest(browser, base);
    console.log("Home hero layout (360/390/414/768/1440px): " + report.heroLayout.status);
    if (report.heroLayout.status !== "PASS") {
      for (const c of report.heroLayout.checks ? report.heroLayout.checks.checks : []) if (!c.pass) console.log("  FAIL: " + c.name + " " + JSON.stringify(c.detail));
      if (report.heroLayout.error) console.log("  ERROR: " + report.heroLayout.error.split("\n")[0]);
    }
    report.fixedStep = await fixedStepTest(browser, base);
    console.log("Fixed-step pixel identity: " + report.fixedStep.status + (report.fixedStep.diff ? ` (${report.fixedStep.diff.diffPixels} differing pixels, 30 ms x ${report.fixedStep.framesA} frames vs 50 ms x ${report.fixedStep.framesB} frames)` : ""));
    if (report.fixedStep.status !== "PASS") {
      for (const c of report.fixedStep.checks ? report.fixedStep.checks.checks : []) if (!c.pass) console.log("  FAIL: " + c.name + " " + JSON.stringify(c.detail));
      if (report.fixedStep.error) console.log("  ERROR: " + report.fixedStep.error.split("\n")[0]);
    }
    const allPages = Object.values(report.pages).flat();
    const allPass = allPages.length === 12 && allPages.every((p) => p.status === "PASS") && report.contextLoss.status === "PASS" && report.animation.status === "PASS" && report.motion.status === "PASS" && report.studio.status === "PASS" && report.fpsGuard.status === "PASS" && report.studioScenes.status === "PASS" && report.phoneWidth.status === "PASS" && report.heroLayout.status === "PASS" && report.fixedStep.status === "PASS";
    report.status = allPass ? "PASS" : "FAIL";
    writeReport();
    console.log("WebGL browser check: " + report.status);
    console.log("Report: " + join(outDir, "report.json"));
    process.exit(allPass ? 0 : 1);
  } finally {
    if (browser) await browser.close().catch(() => {});
    if (server) await new Promise((r) => server.close(r));
  }
}

main().catch((e) => {
  report.status = "FAIL";
  report.errors.push(String(e && e.stack ? e.stack : e));
  writeReport();
  console.error("WebGL browser check FAIL: " + (e && e.message ? e.message : String(e)));
  process.exit(1);
});
