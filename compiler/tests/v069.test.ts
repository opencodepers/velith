import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { buildWasm } from "../src/driver.ts";

const read = (p: string) => readFileSync(new URL(`../../${p}`, import.meta.url), "utf8");

const NEW_API = [
  "gl_api_level", "gl_has_uint_indices", "gl_upload_indices32", "gl_vertex_array",
  "gl_bind_vertex_array", "gl_delete_vertex_array", "gl_delete_shader", "gl_delete_program",
  "gl_object_count", "gl_framebuffer_extra", "gl_read_pixel", "gl_texture_image_file",
  "gl_texture_file_state",
];

test("v0.69 web::gl_* additions compile to Wasm imports and the host implements every call", () => {
  const web = read("compiler/src/web.ts");
  const loader = read("demos/velith.js");
  for (const name of NEW_API) {
    assert.ok(web.includes(`${name}: {`), `web.ts defines ${name}`);
    assert.ok(loader.includes(`web_${name}: function`), `loader implements web_${name}`);
  }
  const src = `import web
fn main() {
    let c = web::by_id("x")
    let g = web::gl_context(c)
    let b = web::gl_buffer(g)
    let t = web::gl_texture(g)
    print(str(web::gl_api_level(g)))
    if web::gl_has_uint_indices(g) {
        print(str(web::gl_upload_indices32(g, b, [0, 1, 2])))
    }
    let v = web::gl_vertex_array(g)
    web::gl_bind_vertex_array(g, v)
    web::gl_delete_vertex_array(g, v)
    let fb = web::gl_framebuffer(g, t)
    print(str(web::gl_framebuffer_extra(g, fb, t)))
    print(str(web::gl_read_pixel(g, 0, 0)))
    print(str(web::gl_texture_image_file(g, t, "a.png")))
    print(str(web::gl_texture_file_state(g, t)))
    print(str(web::gl_object_count(g)))
    web::gl_delete_shader(g, b)
    web::gl_delete_program(g, b)
}
`;
  const binary = Buffer.from(buildWasm("gl069.vel", src)).toString("latin1");
  for (const name of NEW_API) {
    assert.ok(binary.includes(`web_${name}`), `Wasm imports web_${name}`);
  }
});

test("v0.69 host tries WebGL 2 first, keeps WebGL 1 fallback and reports the live path", () => {
  const loader = read("demos/velith.js");
  for (const needle of [
    'getContext("webgl2"', 'getContext("webgl"', 'getContext("experimental-webgl"',
    'isWebGL2', "drawElementsInstanced", "vertexAttribDivisor",
    '"ANGLE_instanced_arrays"', '"OES_element_index_uint"', '"OES_vertex_array_object"',
    "createVertexArray", "bindVertexArray", "deleteShader", "deleteProgram",
    "COLOR_ATTACHMENT1", "36065", "readPixels", "new ImageCtor()", "texImage2D",
  ]) {
    assert.ok(loader.includes(needle), `loader handles ${needle}`);
  }
  assert.equal(loader, read("docs/velith.js"), "docs/velith.js is a copy of demos/velith.js");
});

test("v0.69 glfield uses the new API in the live scene and keeps the one-screen rail", () => {
  const src = read("demos/glfield.vel");
  for (const needle of [
    "web::gl_api_level", "web::gl_has_uint_indices", "web::gl_upload_indices32",
    "web::gl_vertex_array", "web::gl_bind_vertex_array", "web::gl_delete_shader",
    "web::gl_object_count", "web::gl_framebuffer_extra", "web::gl_read_pixel",
    "web::gl_texture_image_file", "web::gl_texture_file_state", "gf-bench",
    "gf-vao-stats", "VAO bench", "400", "draw_bench", "WebGL 2 native instancing",
  ]) {
    assert.ok(src.includes(needle), `glfield.vel uses ${needle}`);
  }
  const html = read("docs/glfield.html");
  for (const needle of [
    "gf-bench", "gf-vao-stats", "gf-objects", "gf-tex", "gf-pixel", "gf-path",
    "assets/glfield-ground.png", "VAO bench", "gl_upload_indices32", "gl_read_pixel",
    "gl_object_count", "gl_framebuffer_extra", "gl_texture_image_file", "SwiftShader",
    'class="rail"', "390",
  ]) {
    assert.ok(html.includes(needle), `glfield.html contains ${needle}`);
  }
  const css = read("docs/style.css");
  assert.ok(css.includes("#glfield-canvas{display:block; width:100%; height:clamp(240px, 44vh, 380px)"), "glfield CSS keeps the fluid stage");
  const png = readFileSync(new URL("../../docs/assets/glfield-ground.png", import.meta.url));
  assert.equal(png[0], 0x89);
  assert.equal(png.toString("latin1", 1, 4), "PNG");
  assert.equal(png.readUInt32BE(16), 64, "ground PNG width 64");
  assert.equal(png.readUInt32BE(20), 64, "ground PNG height 64");
});

test("v0.69 real-browser harness covers real pixels, events, self-test, screenshots and loud SKIP", () => {
  const harness = read("tools/webgl-check.mjs");
  for (const needle of [
    "playwright", "chromium.launch", "--use-angle=swiftshader", "glfield.html", "gl.html",
    "distinctColors", "nonBackgroundFraction", "5000 inst", "ground texture 64x64",
    "post effect on (FBO 320x240)", "WEBGL_lose_context", "loseContext", "restoreContext",
    "webglcontextrestored", "selfTest", "deliberately wrong", "report.json", "screenshot",
    "1440", "390", "SKIP", "VAO bench", "parseVaoStats", "gf-objects", "gf-tex", "gf-pixel",
  ]) {
    assert.ok(harness.includes(needle), `harness includes ${needle}`);
  }
  assert.ok(harness.includes("process.exit(0)") && harness.includes("SKIP"), "SKIP exits clearly instead of silently passing");
  assert.ok(harness.includes("allPass ? \"PASS\" : \"FAIL\""), "report status is PASS or FAIL");
});

test("v0.69 package scripts and normal checks wire the WebGL browser check", () => {
  const pkg = JSON.parse(read("compiler/package.json"));
  assert.equal(pkg.version, "0.69.0");
  assert.equal(pkg.scripts["check:webgl"], "node ../tools/webgl-check.mjs");
  assert.ok(pkg.scripts.test.endsWith("node ../tools/webgl-check.mjs"), "npm test runs the real-browser check last");
  assert.ok(read("scripts/doc_counts.mjs").includes("demos: 1469"), "doc_counts demos count updated");
});

test("v0.69 check_demos covers Uint32 indices, VAOs, image upload, readback, deletion and the bench", () => {
  const demos = read("scripts/check_demos.mjs");
  for (const needle of [
    "OES_vertex_array_object", "OES_element_index_uint", "createVertexArrayOES",
    "bindVertexArrayOES", "5125", "deleteShader", "texImage2DImage", "imageSrc",
    "readPixels", "gf-objects", "gf-vao-stats", "gf-bench", "VAO bench",
  ]) {
    assert.ok(demos.includes(needle), `check_demos covers ${needle}`);
  }
});

test("v0.69 spec chapter 39 and mirror document the new API, harness and honest limits", () => {
  const spec = read("docs/spec/39-webgl.md");
  assert.equal(spec, read("docs/docs/spec/39-webgl.md"), "spec 39 mirror matches");
  for (const needle of [
    "v0.69.0", "D-0131", "D-0132", "gl_api_level", "gl_has_uint_indices", "gl_upload_indices32",
    "gl_vertex_array", "gl_bind_vertex_array", "gl_delete_vertex_array", "gl_delete_shader",
    "gl_delete_program", "gl_object_count", "gl_framebuffer_extra", "gl_read_pixel",
    "gl_texture_image_file", "gl_texture_file_state", "tools/webgl-check.mjs", "SwiftShader",
    "real browser", "Real GPU speed is unmeasured", "software-rendering", "COLOR_ATTACHMENT1",
    "not an active draw buffer", "16 measured frames", "SKIP", "self-test",
  ]) {
    assert.ok(spec.includes(needle), `spec 39 contains ${needle}`);
  }
  const index = read("docs/spec/README.md");
  assert.equal(index, read("docs/docs/spec/README.md"), "spec README mirror matches");
  assert.ok(index.includes("tools/webgl-check.mjs"), "spec README names the harness");
});

test("v0.69 docs, built data, decisions and changelog mention the harness and the new limits", () => {
  const built = read("docs/built-data.js");
  assert.ok(built.includes("0.69.0"), "built-data version 0.69.0");
  assert.ok(built.includes("tools/webgl-check.mjs"), "built-data mentions the harness");
  assert.ok(read("scripts/built_data.mjs").includes("tools/webgl-check.mjs"), "built_data source mentions the harness");
  const changelog = read("CHANGELOG.md");
  assert.ok(changelog.includes("## [0.69.0] - 2026-12-23"), "CHANGELOG has 0.69.0");
  assert.ok(changelog.includes("hardware GPU speed is unmeasured"), "CHANGELOG states the GPU limit");
  assert.ok(changelog.includes("tools/webgl-check.mjs"), "CHANGELOG names the harness");
  const decisions = read("DECISIONS.md");
  assert.ok(decisions.includes("D-0131") && decisions.includes("D-0132"), "DECISIONS has D-0131/D-0132");
  assert.ok(read("PROGRESS.md").includes("tools/webgl-check.mjs"), "PROGRESS mentions the harness");
  assert.ok(read("TASKS.md").includes("Release v0.69.0"), "TASKS marks the release");
  assert.ok(existsSync(new URL("../../tools/webgl-check.mjs", import.meta.url)));
});

test("v0.69 old WebGL calls stay available for WebGL 1 fallback", () => {
  const web = read("compiler/src/web.ts");
  for (const name of [
    "gl_context", "gl_compile_shader", "gl_link_program", "gl_texture_rgba", "gl_framebuffer",
    "gl_instancing_path", "gl_draw_indexed_instanced", "gl_is_context_lost", "gl_delete_buffer",
    "gl_delete_texture", "gl_delete_framebuffer",
  ]) {
    assert.ok(web.includes(`${name}: {`), `web.ts keeps ${name}`);
  }
});

test("v0.69 harness self-test feed contains wrong values and no rubber-stamp defaults", () => {
  const harness = read("tools/webgl-check.mjs");
  assert.ok(harness.includes('countText: "4000 inst"'), "wrong instance count fed to self-test");
  assert.ok(harness.includes('msText: "-- ms"'), "wrong frame time fed to self-test");
  assert.ok(harness.includes("misMatch") === false);
  assert.ok(harness.includes("distinctColors: 1, nonBackgroundFraction: 0"), "blank canvas fed to self-test");
  assert.ok(harness.includes("off 0 ms, on 0 ms"), "zero VAO timing fed to self-test");
});
