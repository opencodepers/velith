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
import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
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
  version: "0.76.0",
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
    const val = (id) => document.getElementById(id)?.value || "";
    return {
      status: text("st-status"), time: text("st-time"), state: text("st-state"), inst: text("st-inst"), ms: text("st-ms"), fps: text("st-fps"),
      play: text("st-play").replace(/^\d+\s*/, ""), speed: text("st-speed").replace(/^\d+\s*/, ""), scrubVal: text("st-scrub-val"),
      colourVal: text("st-colour-val"), glowVal: text("st-glow-val"), countVal: text("st-count-val"), camVal: text("st-cam-val"), camBVal: text("st-cam-b-val"),
      values: text("st-values"), latch: text("st-latch"), live: text("st-proof-live"), share: text("st-share"),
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

    const realSource = readFileSync(join(docs, "demos", "studio.vel"), "utf8");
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
    report.fixedStep = await fixedStepTest(browser, base);
    console.log("Fixed-step pixel identity: " + report.fixedStep.status + (report.fixedStep.diff ? ` (${report.fixedStep.diff.diffPixels} differing pixels, 30 ms x ${report.fixedStep.framesA} frames vs 50 ms x ${report.fixedStep.framesB} frames)` : ""));
    if (report.fixedStep.status !== "PASS") {
      for (const c of report.fixedStep.checks ? report.fixedStep.checks.checks : []) if (!c.pass) console.log("  FAIL: " + c.name + " " + JSON.stringify(c.detail));
      if (report.fixedStep.error) console.log("  ERROR: " + report.fixedStep.error.split("\n")[0]);
    }
    const allPages = Object.values(report.pages).flat();
    const allPass = allPages.length === 12 && allPages.every((p) => p.status === "PASS") && report.contextLoss.status === "PASS" && report.animation.status === "PASS" && report.motion.status === "PASS" && report.studio.status === "PASS" && report.fpsGuard.status === "PASS" && report.fixedStep.status === "PASS";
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
