import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { runVelith, runVelithWasm } from "./helpers.ts";
import { buildWasm, emitC } from "../src/driver.ts";

const read = (p: string) => readFileSync(new URL(`../../${p}`, import.meta.url), "utf8");

const MATRIX_PROGRAM = `import std::math as math
import std::mat4 as m

fn show(v: List<Float>) {
    var i = 0
    while i < len(v) {
        print(str(math::round(v[i] * 1000.0) / 1000.0))
        i = i + 1
    }
}

fn main() {
    show(m::mat4_translate(2.0, 3.0, -4.0))
    show(m::mat4_scale(2.0, 4.0, 0.5))
    show(m::mat4_transpose(m::mat4_translate(2.0, 3.0, 4.0)))
    show(m::mat4_inverse(m::mat4_translate(2.0, 3.0, -4.0)))
    show(m::mat4_inverse(m::mat4_scale(2.0, 4.0, 0.5)))
    let rs = m::mat4_mul(m::mat4_translate(1.0, 2.0, 3.0), m::mat4_mul(m::mat4_rotate_y(0.5), m::mat4_scale(2.0, 3.0, 4.0)))
    show(m::mat4_mul(rs, m::mat4_inverse(rs)))
    show(m::mat4_normal(m::mat4_scale(2.0, 4.0, 0.5)))
    show(m::mat4_normal(m::mat4_mul(m::mat4_translate(5.0, 6.0, 7.0), m::mat4_scale(2.0, 4.0, 0.5))))
    show(m::mat4_normal(m::mat4_mul(m::mat4_rotate_y(1.5707963267948966), m::mat4_scale(2.0, 1.0, 1.0))))
    show(m::mat4_inverse(m::mat4_scale(0.0, 1.0, 1.0)))
}
`;

test("v0.69 mat4 translate, scale, transpose, inverse and normal helpers match known values on C and Wasm", () => {
  const identity = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
  const expected: number[][] = [
    // translate(2, 3, -4)
    [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 2, 3, -4, 1],
    // scale(2, 4, 0.5)
    [2, 0, 0, 0, 0, 4, 0, 0, 0, 0, 0.5, 0, 0, 0, 0, 1],
    // transpose of translate(2, 3, 4)
    [1, 0, 0, 2, 0, 1, 0, 3, 0, 0, 1, 4, 0, 0, 0, 1],
    // inverse of translate(2, 3, -4)
    [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, -2, -3, 4, 1],
    // inverse of scale(2, 4, 0.5)
    [0.5, 0, 0, 0, 0, 0.25, 0, 0, 0, 0, 2, 0, 0, 0, 0, 1],
    // translate * rotate * scale followed by its inverse is the identity
    identity,
    // normal matrix of scale(2, 4, 0.5) is inverse transpose (diagonal)
    [0.5, 0, 0, 0, 0, 0.25, 0, 0, 0, 0, 2, 0, 0, 0, 0, 1],
    // normal matrix clears the translation
    [0.5, 0, 0, 0, 0, 0.25, 0, 0, 0, 0, 2, 0, 0, 0, 0, 1],
    // normal matrix of rotate_y(90) * scale(2, 1, 1) is rotate_y(90) * scale(0.5, 1, 1)
    [0, 0, -0.5, 0, 0, 1, 0, 0, 1, 0, 0, 0, 0, 0, 0, 1],
    // singular matrix inverse falls back to the identity
    identity,
  ];
  const native = runVelith(MATRIX_PROGRAM, "mat4-new.vel");
  assert.equal(native.status, 0, native.stderr);
  const wasm = runVelithWasm(MATRIX_PROGRAM, "mat4-new.vel");
  assert.equal(wasm.output.length, expected.length * 16, "ten matrices on Wasm");
  const nativeTokens = native.stdout.trim().split(/\s+/);
  assert.equal(nativeTokens.length, expected.length * 16, "ten matrices on C");
  let at = 0;
  for (let m = 0; m < expected.length; m++) {
    for (let k = 0; k < 16; k++) {
      const actual = Number(nativeTokens[at++]);
      assert.ok(Math.abs(actual - expected[m]![k]!) < 0.002, `C matrix ${m} index ${k}: got ${actual}, want ${expected[m]![k]}`);
    }
  }
  const wasmTokens = wasm.output.join(" ").trim().split(/\s+/);
  assert.equal(wasmTokens.length, expected.length * 16);
  at = 0;
  for (let m = 0; m < expected.length; m++) {
    for (let k = 0; k < 16; k++) {
      const actual = Number(wasmTokens[at++]);
      assert.ok(Math.abs(actual - expected[m]![k]!) < 0.002, `Wasm matrix ${m} index ${k}: got ${actual}, want ${expected[m]![k]}`);
    }
  }
});

test("v0.69 web::gl_* scene API compiles to Wasm imports and the host implements every call", () => {
  const names = [
    "gl_texture", "gl_bind_texture", "gl_texture_rgba", "gl_texture_solid", "gl_texture_image",
    "gl_texture_mipmaps", "gl_texture_filter", "gl_texture_wrap", "gl_texture_unit", "gl_uniform_int",
    "gl_uniform_float", "gl_framebuffer", "gl_bind_framebuffer", "gl_delete_framebuffer", "gl_viewport",
    "gl_instancing_path", "gl_vertex_attrib_divisor", "gl_draw_indexed_instanced", "gl_delete_buffer",
    "gl_delete_texture", "gl_is_context_lost",
  ];
  const web = read("compiler/src/web.ts");
  for (const name of names) {
    assert.ok(web.includes(`${name}: {`), `web.ts defines ${name}`);
  }
  const src = `import web
fn main() {
    let c = web::by_id("x")
    let g = web::gl_context(c)
    let p = web::gl_buffer(g)
    let t = web::gl_texture(g)
    web::gl_bind_texture(g, 0, t)
    web::gl_texture_rgba(g, t, 1, 1, [106, 59, 44, 255])
    web::gl_texture_solid(g, t, 1.0, 0.5, 0.0, 1.0)
    web::gl_texture_image(g, t, 4, 4)
    web::gl_texture_mipmaps(g, t)
    web::gl_texture_filter(g, t, 5, 1)
    web::gl_texture_wrap(g, t, 0, 0)
    web::gl_texture_unit(g, p, "u_tex", 0)
    web::gl_uniform_int(g, p, "u_int", 0)
    web::gl_uniform_float(g, p, "u_time", 1.0)
    let fb = web::gl_framebuffer(g, t)
    web::gl_bind_framebuffer(g, fb)
    web::gl_viewport(g, 320, 240)
    let path = web::gl_instancing_path(g)
    web::gl_vertex_attrib_divisor(g, p, 2, 3, 12, 0, 1)
    web::gl_draw_indexed_instanced(g, p, 3, 4)
    let lost = web::gl_is_context_lost(g)
    web::gl_delete_buffer(g, p)
    web::gl_delete_texture(g, t)
    web::gl_delete_framebuffer(g, fb)
    if lost {
        print(str(path))
    }
}
`;
  const bytes = buildWasm("glscene.vel", src);
  const binary = Buffer.from(bytes).toString("latin1");
  for (const name of names) {
    assert.ok(binary.includes(`web_${name}`), `Wasm imports web_${name}`);
  }
  let nativeErr: unknown = null;
  try {
    emitC("glscene_native.vel", 'import web\nfn main() { let c = web::by_id("x")\n let g = web::gl_context(c)\n let t = web::gl_texture(g)\n print(str(t)) }\n');
  } catch (e) {
    nativeErr = e;
  }
  assert.ok(nativeErr, "native GL program fails");
  assert.equal((nativeErr as { diag?: { code?: string } }).diag?.code, "E0401");
  const loader = read("demos/velith.js");
  for (const name of names) {
    assert.ok(loader.includes(`web_${name}: function`), `loader implements web_${name}`);
  }
  for (const needle of [
    "webglcontextlost", "webglcontextrestored", "preventDefault", "ANGLE_instanced_arrays",
    "vertexAttribDivisorANGLE", "drawElementsInstancedANGLE", "generateMipmap", "createFramebuffer",
    "framebufferRenderbuffer", "deleteBuffer", "deleteTexture", "uniform1f",
  ]) {
    assert.ok(loader.includes(needle), `loader handles ${needle}`);
  }
  assert.equal(loader, read("docs/velith.js"), "docs/velith.js is a copy of demos/velith.js");
});

test("v0.69 WebGL field demo, mat4 additions, version and spec mirrors are consistent", () => {
  assert.equal(JSON.parse(read("compiler/package.json")).version, "0.77.0");
  for (const path of ["demos/glfield.vel", "docs/glfield.html", "docs/demos/glfield.wasm", "docs/demos/glfield.vel", "stdlib/mat4.vel"]) {
    assert.ok(existsSync(new URL(`../../${path}`, import.meta.url)), `${path} exists`);
  }
  const mat4 = read("stdlib/mat4.vel");
  for (const fn of ["mat4_inverse", "mat4_transpose", "mat4_normal", "mat4_translate", "mat4_scale"]) {
    assert.ok(mat4.includes(`fn ${fn}(`), `stdlib/mat4.vel defines ${fn}`);
  }
  for (const spec of ["02-syntax.md", "37-canvas-and-animation.md", "39-webgl.md"]) {
    const a = read(`docs/spec/${spec}`);
    assert.equal(a, read(`docs/docs/spec/${spec}`), `${spec} mirror matches`);
  }
  const spec = read("docs/spec/39-webgl.md");
  for (const needle of [
    "v0.69", "gl_texture", "gl_texture_rgba", "gl_texture_solid", "gl_texture_filter", "gl_texture_wrap",
    "gl_texture_mipmaps", "gl_framebuffer", "gl_bind_framebuffer", "gl_instancing_path",
    "gl_vertex_attrib_divisor", "gl_draw_indexed_instanced", "gl_delete_buffer", "gl_delete_texture",
    "gl_is_context_lost", "mat4_inverse", "mat4_transpose", "mat4_normal", "mat4_translate", "mat4_scale",
    "glfield", "real browser", "fallback",
  ]) {
    assert.ok(spec.includes(needle), `spec 39 contains ${needle}`);
  }
  const gfHtml = read("docs/glfield.html");
  for (const needle of ["glfield.wasm", "demos/glfield.vel", "glfield-canvas", "gf-count", "gf-path", "What only a real browser can check", "ANGLE_instanced_arrays"]) {
    assert.ok(gfHtml.includes(needle), `glfield.html contains ${needle}`);
  }
  for (const file of ["index.html", "built.html", "gl.html"]) {
    assert.ok(read(`docs/${file}`).includes('href="glfield.html"'), `${file} links glfield.html`);
  }
  assert.ok(read("README.md").includes("glfield.html"), "README links glfield.html");
  assert.ok(read("PROGRESS.md").includes("glfield"), "PROGRESS mentions glfield");
  assert.ok(read("CHANGELOG.md").includes("## [0.77.0] - 2026-12-24"), "CHANGELOG has 0.77.0");
  assert.ok(read("DECISIONS.md").includes("D-0127") && read("DECISIONS.md").includes("D-0128"), "DECISIONS has D-0127/D-0128");
});
