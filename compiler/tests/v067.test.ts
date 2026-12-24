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
    show(m::mat4_identity())
    show(m::mat4_perspective(1.5707963267948966, 1.0, 0.1, 100.0))
    show(m::mat4_rotate(1.5707963267948966, 0.0, 0.0, 1.0))
    show(m::mat4_rotate(1.5707963267948966, 1.0, 0.0, 0.0))
    show(m::mat4_rotate(1.5707963267948966, 0.0, 1.0, 0.0))
    let rx = m::mat4_rotate(1.5707963267948966, 1.0, 0.0, 0.0)
    let ry = m::mat4_rotate(1.5707963267948966, 0.0, 1.0, 0.0)
    show(m::mat4_mul(rx, ry))
    show(m::mat4_look_at(m::vec3(0.0, 0.0, 5.0), m::vec3(0.0, 0.0, 0.0), m::vec3(0.0, 1.0, 0.0)))
    let cross = m::vec3_cross(m::vec3(1.0, 0.0, 0.0), m::vec3(0.0, 1.0, 0.0))
    print(str(cross.x) + "," + str(cross.y) + "," + str(cross.z) + "," + str(m::vec3_dot(cross, m::vec3(0.0, 0.0, 1.0))))
}
`;

test("v0.67 mat4 and vec3 helpers match known values on C and Wasm", () => {
  const expected = [
    // identity
    [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1],
    // perspective(pi/2, 1, 0.1, 100): column-major
    [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, -1.002, -1, 0, 0, -0.2, 0],
    // rotate z +90 degrees
    [0, 1, 0, 0, -1, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1],
    // rotate x +90 degrees
    [1, 0, 0, 0, 0, 0, 1, 0, 0, -1, 0, 0, 0, 0, 0, 1],
    // rotate y +90 degrees
    [0, 0, -1, 0, 0, 1, 0, 0, 1, 0, 0, 0, 0, 0, 0, 1],
    // rotate_x * rotate_y composition
    [0, 1, 0, 0, 0, 0, 1, 0, 1, 0, 0, 0, 0, 0, 0, 1],
    // look_at eye (0,0,5), target origin, up +Y
    [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, -5, 1],
  ];
  const native = runVelith(MATRIX_PROGRAM, "mat4.vel");
  assert.equal(native.status, 0, native.stderr);
  const wasm = runVelithWasm(MATRIX_PROGRAM, "mat4.vel");
  assert.equal(wasm.output.length, expected.length * 16 + 1, "seven matrices plus the vec3 line");
  const checkOutput = (tokens: string[], label: string) => {
    let at = 0;
    for (let m = 0; m < expected.length; m++) {
      for (let k = 0; k < 16; k++) {
        const actual = Number(tokens[at++]);
        assert.ok(Number.isFinite(actual), `${label} matrix ${m} index ${k} is a number`);
        assert.ok(Math.abs(actual - expected[m]![k]!) < 0.002, `${label} matrix ${m} index ${k}: got ${actual}, want ${expected[m]![k]}`);
      }
    }
    assert.equal(tokens[at], "0,0,1,1", `${label} vec3 cross and dot`);
  };
  checkOutput(native.stdout.trim().split(/\s+/), "C");
  const wasmTokens = wasm.output.join(" ").trim().split(/\s+/);
  checkOutput(wasmTokens, "Wasm");
});

test("v0.67 web::gl_* compiles to Wasm imports and native builds give E0401", () => {
  const glNames = [
    "gl_context", "gl_compile_shader", "gl_link_program", "gl_use_program", "gl_attrib_location",
    "gl_vertex_attrib", "gl_buffer", "gl_upload_floats", "gl_upload_indices", "gl_uniform_vec3",
    "gl_uniform_mat4", "gl_draw_triangles", "gl_draw_indexed", "gl_draw_lines", "gl_depth_test",
    "gl_clear_color", "gl_clear", "gl_resize", "gl_polygon_offset",
  ];
  const web = read("compiler/src/web.ts");
  for (const name of glNames) {
    assert.ok(web.includes(`${name}: {`), `web.ts defines ${name}`);
  }
  const src = `import web
fn main() {
    let c = web::by_id("x")
    let g = web::gl_context(c)
    let r = web::gl_compile_shader(g, 0, "vs")
    let p = match r {
        Result::Ok(v) => v,
        Result::Err(_) => 0,
    }
    let lr = match web::gl_link_program(g, p, p) {
        Result::Ok(_) => 1,
        Result::Err(_) => 0,
    }
    let loc = web::gl_attrib_location(g, p, "a")
    let b = web::gl_buffer(g)
    web::gl_upload_floats(g, b, [1.0, 2.0, 3.0])
    web::gl_vertex_attrib(g, b, loc, 3, 12, 0)
    web::gl_upload_indices(g, b, [0, 1, 2])
    web::gl_uniform_mat4(g, p, "u_mvp", [1.0, 0.0, 0.0, 0.0, 0.0, 1.0, 0.0, 0.0, 0.0, 0.0, 1.0, 0.0, 0.0, 0.0, 0.0, 1.0])
    web::gl_uniform_vec3(g, p, "u_color", 1.0, 0.0, 0.0)
    web::gl_use_program(g, p)
    web::gl_draw_triangles(g, 0, 3)
    web::gl_draw_indexed(g, b, 3)
    web::gl_draw_lines(g, 0, 2)
    web::gl_depth_test(g, true)
    web::gl_clear_color(g, 0.0, 0.0, 0.0, 1.0)
    web::gl_clear(g)
    web::gl_resize(g)
    web::gl_polygon_offset(g, 1.0, 1.0)
}
`;
  const bytes = buildWasm("glprobe.vel", src);
  const binary = Buffer.from(bytes).toString("latin1");
  for (const name of glNames) {
    assert.ok(binary.includes(`web_${name}`), `Wasm imports web_${name}`);
  }
  assert.ok(binary.includes("web_gl_compile_shader") && binary.includes("web_gl_link_program"), "shader functions are Wasm imports");
  let nativeErr: unknown = null;
  try {
    emitC("gl_native.vel", 'import web\nfn main() { let c = web::by_id("x")\n let g = web::gl_context(c)\n print(str(g)) }\n');
  } catch (e) {
    nativeErr = e;
  }
  assert.ok(nativeErr, "native WebGL program fails");
  assert.equal((nativeErr as { diag?: { code?: string } }).diag?.code, "E0401");
  const loader = read("demos/velith.js");
  for (const name of glNames) {
    assert.ok(loader.includes(`web_${name}: function`), `loader implements web_${name}`);
  }
  assert.ok(loader.includes("getContext(\"webgl\"") && loader.includes("uniformMatrix4fv") && loader.includes("drawElements("), "loader uses WebGL 1 calls");
  assert.ok(loader.includes("glResult") && loader.includes("getShaderInfoLog") && loader.includes("getProgramInfoLog"), "loader returns Result enums with shader/link logs");
  assert.equal(loader, read("docs/velith.js"), "docs/velith.js is a copy of demos/velith.js");
});

test("v0.67 WebGL docs, version, spec mirror and demo files are consistent", () => {
  assert.equal(JSON.parse(read("compiler/package.json")).version, "0.75.0");
  for (const path of ["stdlib/mat4.vel", "demos/gl.vel", "docs/gl.html", "docs/demos/gl.wasm", "docs/demos/gl.vel"]) {
    assert.ok(existsSync(new URL(`../../${path}`, import.meta.url)), `${path} exists`);
  }
  const mat4 = read("stdlib/mat4.vel");
  for (const fn of ["mat4_identity", "mat4_perspective", "mat4_look_at", "mat4_rotate", "mat4_mul", "vec3_cross", "vec3_dot"]) {
    assert.ok(mat4.includes(`fn ${fn}(`), `stdlib/mat4.vel defines ${fn}`);
  }
  for (const spec of ["02-syntax.md", "37-canvas-and-animation.md", "39-webgl.md"]) {
    const a = read(`docs/spec/${spec}`);
    assert.equal(a, read(`docs/docs/spec/${spec}`), `${spec} mirror matches`);
  }
  const spec = read("docs/spec/39-webgl.md");
  for (const needle of ["v0.69", "web::gl_context", "web::gl_compile_shader", "Result<Int, String>", "mat4_perspective", "mat4_look_at", "mat4_rotate", "mat4_mul", "gl_resize", "real browser"]) {
    assert.ok(spec.includes(needle), `spec 39 contains ${needle}`);
  }
  const glHtml = read("docs/gl.html");
  for (const needle of ["gl.wasm", "demos/gl.vel", "gl-canvas", "What only a real browser can check", "WebGL"]) {
    assert.ok(glHtml.includes(needle), `gl.html contains ${needle}`);
  }
  for (const file of ["index.html", "built.html", "canvas.html", "flow.html"]) {
    assert.ok(read(`docs/${file}`).includes('href="gl.html"'), `${file} links gl.html`);
  }
  assert.ok(read("README.md").includes("gl.html"), "README links gl.html");
  assert.ok(read("scripts/doc_counts.mjs").includes("demos: "), "doc_counts has demos count");
});
