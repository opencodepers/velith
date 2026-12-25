import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { emitC } from "../src/driver.ts";

const read = (p: string) => readFileSync(new URL(`../../${p}`, import.meta.url), "utf8");

test("v0.64 canvas drawing, frame animation, flow demo, graphics benchmarks and docs", () => {
  for (const rel of [
    "demos/flow.vel",
    "docs/demos/flow.wasm",
    "docs/flow.html",
    "docs/canvas.html",
    "docs/spec/37-canvas-and-animation.md",
    "docs/docs/spec/37-canvas-and-animation.md",
    "benchmarks/pixelfill.vel",
    "benchmarks/pixelfill.c",
    "benchmarks/pixelfill.js",
    "benchmarks/particles.vel",
    "benchmarks/particles.c",
    "benchmarks/particles.js",
    "compiler/tests/v064.test.ts",
    "docs/benchmarks-data.js",
  ]) {
    assert.ok(existsSync(fileURLToPath(new URL(`../../${rel}`, import.meta.url))), `${rel} exists`);
  }

  // version everywhere
  const pkg = JSON.parse(read("compiler/package.json"));
  assert.equal(pkg.version, "0.82.0");
  assert.ok(read("compiler/src/driver.ts").includes('VERSION = "0.82.0"'));
  assert.ok(read("editors/vscode/package.json").includes('"version": "0.82.0"'));
  assert.ok(read("scripts/install.sh").includes("0.82.0"));
  assert.ok(read("scripts/install.ps1").includes("0.82.0"));

  // web module entries and compiler wiring
  const web = read("compiler/src/web.ts");
  for (const name of [
    "canvas", "canvas_width", "canvas_height", "canvas_css_width", "canvas_css_height",
    "canvas_dpr", "canvas_resize", "canvas_pointer_x", "canvas_pointer_y",
    "clear_canvas", "fill_rect", "stroke_rect", "fill_circle", "stroke_circle",
    "stroke_arc", "line", "polyline", "fill_polygon",
    "path_begin", "path_move_to", "path_line_to", "path_close", "path_fill", "path_stroke",
    "rgba", "set_line_width", "set_alpha", "translate", "rotate", "scale", "save", "restore",
    "text", "text_align", "set_linear_gradient", "set_radial_gradient",
    "fill_rect_current", "fill_path_current", "clip_rect", "clip_reset", "draw_image",
    "blit_pixels", "read_pixels", "animation_start", "animation_stop", "frame_elapsed", "frame_count",
  ]) {
    assert.ok(web.includes(`${name}:`), `web.ts has ${name}`);
  }
  assert.ok(/WEB_CALLBACK_OPS[^]*animation_start/.test(web), "animation_start is a web callback op");
  const checker = read("compiler/src/checker.ts");
  assert.ok(checker.includes('"animation_start"'), "checker special-cases animation_start");
  const codegen = read("compiler/src/codegen_wasm.ts");
  for (const needle of [
    "web_animation_start",
    "animation_start",
    "WEB_CALLBACK_OPS",
    "usesClosureGlue",
  ]) {
    assert.ok(codegen.includes(needle), `codegen_wasm.ts contains ${needle}`);
  }

  // native web use fails with E0401 (checked with the real compiler)
  let nativeErr: unknown = null;
  try {
    emitC("native_canvas.vel", 'import web\nfn main() {\n    let c = web::canvas("x")\n    web::fill_rect(c, 0.0, 0.0, 10.0, 10.0, "#FF4B1F")\n}\n');
  } catch (e) {
    nativeErr = e;
  }
  assert.ok(nativeErr, "native canvas program fails");
  assert.equal((nativeErr as { diag?: { code?: string } }).diag?.code, "E0401");

  // loader host implementation
  const loader = read("demos/velith.js");
  for (const name of [
    "web_canvas:", "web_canvas_resize:", "web_canvas_pointer_x:", "web_canvas_pointer_y:",
    "web_clear_canvas:", "web_fill_rect:", "web_stroke_rect:", "web_fill_circle:", "web_stroke_circle:",
    "web_stroke_arc:", "web_line:", "web_polyline:", "web_fill_polygon:",
    "web_path_begin:", "web_path_move_to:", "web_path_line_to:", "web_path_close:",
    "web_path_fill:", "web_path_stroke:", "web_rgba:", "web_set_line_width:", "web_set_alpha:",
    "web_translate:", "web_rotate:", "web_scale:", "web_save:", "web_restore:",
    "web_text:", "web_text_align:", "web_set_linear_gradient:", "web_set_radial_gradient:",
    "web_fill_rect_current:", "web_fill_path_current:", "web_clip_rect:", "web_clip_reset:",
    "web_draw_image:", "web_blit_pixels:", "web_read_pixels:",
    "web_animation_start:", "web_animation_stop:", "web_frame_elapsed:", "web_frame_count:",
  ]) {
    assert.ok(loader.includes(name), `loader has ${name}`);
  }
  assert.ok(loader.includes("requestAnimationFrame") && loader.includes("cancelAnimationFrame"));
  assert.ok(loader.includes("devicePixelRatio"));

  // demo source and page
  const flow = read("demos/flow.vel");
  for (const needle of [
    "web::canvas(\"flow-canvas\")", "web::animation_start(c, on_frame)", "web::frame_elapsed",
    "web::frame_count", "web::canvas_resize", "web::canvas_pointer_x", "web::canvas_pointer_y",
    "web::on(c, \"pointermove\"", "web::set_radial_gradient", "web::path_stroke", "web::text(",
  ]) {
    assert.ok(flow.includes(needle), `flow.vel contains ${needle}`);
  }
  assert.ok(flow.includes("156") || flow.includes("let count = 156"));
  const flowHtml = read("docs/flow.html");
  for (const needle of [
    "flow-canvas", "flow-ms", "flow-fps", "flow-frames", "flow.wasm", "demos/flow.vel",
    "Instrument+Serif", "IBM+Plex+Mono", "What runs where",
    "No WebGL", "no shaders", "no offscreen workers", "no audio", "measured", "requestAnimationFrame",
  ]) {
    assert.ok(flowHtml.toLowerCase().includes(needle.toLowerCase()), `flow.html contains ${needle}`);
  }
  assert.ok(flowHtml.includes("style.css") && flowHtml.includes('class="rail"'));

  // canvas docs page and spec mirror
  const canvasHtml = read("docs/canvas.html");
  for (const needle of [
    "Canvas and animation", "v0.82.0", "web::canvas", "canvas_resize", "animation_start",
    "frame_elapsed", "frame_count", "blit_pixels", "read_pixels", "E0401",
    "No WebGL", "no shaders", "no offscreen workers", "no audio", "what is not done yet",
    "demos/flow.vel", "418 drawing operations", "16.3 ms", "17 ms", "59 fps", "style.css", 'class="rail"',
  ]) {
    assert.ok(canvasHtml.toLowerCase().includes(needle.toLowerCase()), `canvas.html contains ${needle}`);
  }
  assert.equal(read("docs/spec/37-canvas-and-animation.md"), read("docs/docs/spec/37-canvas-and-animation.md"));
  const spec = read("docs/spec/37-canvas-and-animation.md");
  for (const needle of ["D-0119", "D-0120", "requestAnimationFrame", "E0401", "No WebGL", "No audio", "blit_pixels", "read_pixels"]) {
    assert.ok(spec.includes(needle), `spec 37 contains ${needle}`);
  }
  assert.ok(read("docs/spec/README.md").includes("37-canvas-and-animation.md"));
  assert.equal(read("docs/spec/README.md"), read("docs/docs/spec/README.md"));

  // every rail page links the canvas docs, and the flow demo
  for (const file of ["weather.html", "budget.html", "built.html", "index.html", "canvas.html", "flow.html"]) {
    const html = read(`docs/${file}`);
    if (file !== "canvas.html") assert.ok(html.includes('href="canvas.html"'), `${file} links canvas.html`);
    if (file !== "flow.html") assert.ok(html.includes('href="flow.html"'), `${file} links flow.html`);
  }

  // check_demos covers real drawing and frame behaviour plus pixel read-back
  const demoChecks = read("scripts/check_demos.mjs");
  for (const needle of [
    "flow.wasm", "flow-frames", "pointermove", "paused frames keep the same particles",
    "resize sets backing width", "createRadialGradient", "blit_pixels", "read_pixels", "putImageData",
  ]) {
    assert.ok(demoChecks.includes(needle), `check_demos.mjs contains ${needle}`);
  }
  assert.ok(demoChecks.includes("EXPECTED_SUITE_CHECKS") && read("scripts/doc_counts.mjs").includes("demos: 1471"));
  assert.equal(readFileSync(new URL("../../scripts/doc_counts.mjs", import.meta.url), "utf8").includes("EXPECTED_NODE_TESTS = 446"), true);

  // benchmarks: eight tasks, identical outputs, graphics tasks present, Wasm ran
  const benchSrc = read("docs/benchmarks-data.js");
  const json = benchSrc.slice(benchSrc.indexOf("window.VELITH_BENCH = ") + "window.VELITH_BENCH = ".length).replace(/;\s*$/, "");
  const data = JSON.parse(json);
  assert.equal(data.machine.velith, "0.66.0");
  assert.equal(data.tasks.length, 8);
  const ids = data.tasks.map((t: { id: string }) => t.id);
  for (const id of ["matmul", "wordfreq", "stringjoin", "listsort", "fib", "jsonparse", "pixelfill", "particles"]) {
    assert.ok(ids.includes(id), `benchmark ${id} recorded`);
  }
  for (const t of data.tasks as { id: string; output: string; native: { velith: { runMs: number }; c: { runMs: number }; node: { runMs: number } }; wasm: { status: string; runMs?: number } }[]) {
    assert.ok(t.output.length > 0 && t.native.velith.runMs > 0 && t.native.c.runMs > 0 && t.native.node.runMs > 0, `${t.id} has numbers`);
    assert.equal(t.wasm.status, "built", `${t.id} Wasm built`);
    assert.ok(typeof t.wasm.runMs === "number" && t.wasm.runMs > 0, `${t.id} Wasm ran`);
  }
  assert.ok(data.disclaimer.includes("one machine"));
  const benchHtml = read("docs/benchmarks.html");
  for (const needle of ["v0.66.0", "Before and after v0.24.0", "Particle update loop", "Pixel fill", "eight programs", "gcc -O2", "Node.js", "No regression is hidden"]) {
    assert.ok(benchHtml.includes(needle), `benchmarks.html contains ${needle}`);
  }
  // graphics sources agree on the same shape
  for (const id of ["pixelfill", "particles"]) {
    const vel = read(`benchmarks/${id}.vel`);
    const c = read(`benchmarks/${id}.c`);
    const js = read(`benchmarks/${id}.js`);
    assert.ok(vel.includes('print("') && c.includes('printf("') && js.includes("console.log(`"), `${id} prints one result`);
  }
  assert.ok(read("benchmarks/particles.vel").includes("12000") && read("benchmarks/pixelfill.vel").includes("640"));
  assert.ok(read("scripts/bench.mjs").includes('id: "pixelfill"') && read("scripts/bench.mjs").includes('id: "particles"'));

  // docs, decisions, counts, gallery
  for (const file of ["README.md", "PROGRESS.md", "TASKS.md", "CHANGELOG.md", "DECISIONS.md"]) {
    const text = read(file);
    assert.ok(text.includes("v0.82.0") || text.includes("0.82.0"), `${file} mentions 0.82.0`);
  }
  assert.ok(read("DECISIONS.md").includes("D-0119") && read("DECISIONS.md").includes("D-0120"));
  assert.ok(read("CHANGELOG.md").includes("## [0.82.0] - 2026-12-25"));
  assert.ok(read("PROGRESS.md").includes("Last update: 2026-12-25 (v0.82.0)"));
  assert.ok(read("README.md").includes("v0.82.0") && read("CHANGELOG.md").includes("## [0.64.0] - 2026-12-23") && read("CHANGELOG.md").includes("Canvas drawing"));
  assert.ok(read("TASKS.md").includes("Release v0.82.0"));
  const builtData = read("docs/built-data.js");
  assert.ok(builtData.includes("0.82.0"));
  const builtJson = JSON.parse(builtData.slice(builtData.indexOf("=") + 1).replace(/;\s*$/, "").trim());
  const flowEntry = builtJson.entries.find((e: { id: string }) => e.id === "flow");
  assert.ok(flowEntry, "gallery has flow entry");
  assert.ok(flowEntry.sources.some((s: { path: string }) => s.path === "demos/flow.vel"));
  assert.ok(flowEntry.compilations.some((c: { kind: string; bytes: number }) => c.kind === "Wasm" && c.bytes > 0));
  assert.equal(flowEntry.live.href, "flow.html");
});
