# 39. WebGL

Status: current in v0.67.0 (D-0125, D-0126).

Velith draws real 3D in the browser through a small WebGL 1 module in `web`,
named `web::gl_*`, plus pure-Velith vec3 and mat4 helpers in
`stdlib/mat4.vel`. The module is Wasm-only: a native build that reaches any
`web` call fails with `E0401: the web module works only in Wasm builds`, the
same rule as the other browser APIs. The JavaScript host in
`demos/velith.js` (copied to `docs/velith.js`) holds the WebGL context,
shader objects, programs and buffers; Velith tells it what to compile, upload
and draw.

## Context, shaders and programs

| Function | Meaning |
| --- | --- |
| `web::gl_context(canvas: Node) -> Int` | Get a WebGL 1 context on a canvas (`webgl`, then `experimental-webgl`). Returns a context handle, or `0` if the browser has no WebGL. |
| `web::gl_compile_shader(ctx, kind, source) -> Result<Int, String>` | Compile one GLSL shader: `kind` is `0` for a vertex shader and `1` for a fragment shader. `Ok` holds the shader handle; `Err` holds the driver's `getShaderInfoLog` text. |
| `web::gl_link_program(ctx, vs, fs) -> Result<Int, String>` | Link a vertex shader and a fragment shader. `Ok` holds the program handle; `Err` holds the `getProgramInfoLog` text (or a message for an invalid shader handle). |
| `web::gl_use_program(ctx, program)` | Make a linked program current. |
| `web::gl_attrib_location(ctx, program, name) -> Int` | Look up an attribute location by name; `-1` when absent. |

Errors are values, not panics. `gl_compile_shader` and `gl_link_program`
return `Result<Int, String>`, so a page can show the compiler or linker log in
its own status line. The host builds the `Result` enum in linear memory: tag
`0` with an `i64` payload for `Ok`, tag `1` with a string pointer for `Err`.
The host cleans up failed shader objects and programs (`deleteShader`,
`deleteProgram`) so a failed compile does not leak a GPU object.

## Vertex data and draw calls

| Function | Meaning |
| --- | --- |
| `web::gl_buffer(ctx) -> Int` | Create a buffer handle (`gl.createBuffer`). |
| `web::gl_upload_floats(ctx, buffer, values: List<Float>)` | Bind `ARRAY_BUFFER` and upload the floats as `Float32Array` with `STATIC_DRAW`. |
| `web::gl_upload_indices(ctx, buffer, values: List<Int>)` | Bind `ELEMENT_ARRAY_BUFFER` and upload the values as `Uint16Array` with `STATIC_DRAW`. |
| `web::gl_vertex_attrib(ctx, buffer, loc, size, stride, offset)` | Bind `ARRAY_BUFFER`, enable attribute `loc`, and call `vertexAttribPointer` with `FLOAT`, `normalized=false`, the byte stride and byte offset. WebGL 1 has no vertex array objects, so the buffer is passed explicitly. |
| `web::gl_uniform_vec3(ctx, program, name, x, y, z)` | Set a `vec3` uniform on `program` (for example a light direction or a colour). |
| `web::gl_uniform_mat4(ctx, program, name, values: List<Float>)` | Set a `mat4` uniform from 16 floats in column-major order, `transpose=false`. |
| `web::gl_draw_triangles(ctx, first, count)` | `drawArrays(TRIANGLES, first, count)`. |
| `web::gl_draw_indexed(ctx, buffer, count)` | Bind `ELEMENT_ARRAY_BUFFER` and call `drawElements(TRIANGLES, count, UNSIGNED_SHORT, 0)`. |
| `web::gl_draw_lines(ctx, first, count)` | `drawArrays(LINES, first, count)` for wireframe overlays. |

Uniform locations are looked up by name and cached per program in the host; a
missing uniform or attribute is skipped safely, not a crash. The handle value
`0` is not a valid WebGL object.

## State, clears and viewport

| Function | Meaning |
| --- | --- |
| `web::gl_depth_test(ctx, on: Bool)` | Enable or disable `DEPTH_TEST`; enabling also sets the default `LESS` depth function. |
| `web::gl_clear_color(ctx, r, g, b, a)` | Set the clear colour. |
| `web::gl_clear(ctx)` | Clear `COLOR_BUFFER_BIT` and `DEPTH_BUFFER_BIT`. |
| `web::gl_resize(ctx)` | Read the canvas CSS size and `window.devicePixelRatio`, set `canvas.width` and `canvas.height` to CSS size times DPR (at least 1), and call `gl.viewport(0, 0, width, height)`. |
| `web::gl_polygon_offset(ctx, factor, units)` | Enable `POLYGON_OFFSET_FILL` with the given factor and units, used to keep a wireframe overlay from z-fighting with the shaded faces. |

`gl_resize` reads the canvas CSS width and height through the existing
`clientWidth`/`clientHeight` layout values; it does not create a 2D context.
It runs before the first frame and can be called again on layout changes.
Calling `gl_depth_test(ctx, false)` disables the depth test.

## Matrix and vector helpers (`stdlib/mat4.vel`)

`stdlib/mat4.vel` is pure Velith with no `web` imports, so it compiles and runs
on C and Wasm. Matrices are `List<Float>` of 16 values in column-major order,
matching WebGL's `uniformMatrix4fv` with `transpose=false`. `Vec3` is a struct
with `x`, `y`, `z` fields.

- `mat4_identity() -> List<Float>`.
- `mat4_perspective(fovy: Float, aspect: Float, near: Float, far: Float) -> List<Float>` — fovy in radians; standard OpenGL perspective with `-1` at index 11 and `-1` at index 14.
- `mat4_look_at(eye: Vec3, target: Vec3, up: Vec3) -> List<Float>` — view matrix with the translation in the last column.
- `mat4_rotate(angle: Float, ax: Float, ay: Float, az: Float) -> List<Float>` — rotation by radians about an arbitrary axis (Rodrigues). `angle` is in radians.
- `mat4_rotate_x(angle)`, `mat4_rotate_y(angle)`, `mat4_rotate_z(angle)` — axis rotations in radians.
- `mat4_mul(a, b) -> List<Float>` — matrix product `a * b` in the same column-major layout.
- `vec3(x, y, z)`, `vec3_add`, `vec3_sub`, `vec3_scale`, `vec3_dot`, `vec3_cross`, `vec3_length`, `vec3_normalize`.

`compiler/tests/v067.test.ts` checks the helpers against known values on both
C and Wasm: identity; `mat4_perspective(pi/2, 1, 0.1, 100)`; rotations about Z,
X and Y by 90 degrees; the `rotate_x * rotate_y` composition; `mat4_look_at`
with the eye at `(0, 0, 5)`; and `vec3_cross`/`vec3_dot`. Floats are compared
with a small tolerance after rounding.

## Demo: `demos/gl.vel` -> `docs/gl.html`

`demos/gl.vel` draws a lit, shaded rotating cube with a wireframe overlay:

- 24 cube vertices (6 faces x 4 vertices, position plus normal interleaved,
  stride 24 bytes) and 36 triangle indices; a second position-only buffer
  holds 24 wireframe line vertices for the 12 cube edges.
- Two shader programs: a lit solid program (attributes `a_pos`, `a_normal`;
  uniforms `u_model`, `u_mvp`, `u_light`, `u_color`; Lambert shading plus a
  small rim term) and a flat wire program (attribute `a_pos`; uniforms
  `u_mvp`, `u_color`).
- Each frame Velith computes `model = rotate_y(yaw) * rotate_x(pitch)`,
  `proj = mat4_perspective(50 degrees, aspect, 0.1, 50)` and
  `mvp = proj * view * model`, clears colour and depth, enables depth testing
  and polygon offset, draws 36 indexed triangles, then draws 24 wireframe
  line vertices with the same `mvp`.
- Pointer drag turns the cube with yaw and pitch deltas; idle frames
  auto-spin around Y. The rail has Pause/Resume and Reset buttons. A HUD over
  the stage shows measured frame time in ms, computed fps and `24 verts`,
  written by Velith every sixth tick from the same `requestAnimationFrame`
  clock the canvas demos use.
- The page is the demo: a 390x300 CSS canvas at narrow widths, the existing
  rail and design tokens, no external library. Shader sources are Velith
  string functions with braces escaped as `\{` and `\}` so the string
  interpolation does not treat GLSL braces as expressions.

## What the automated checks cover, and what only a browser can check

`scripts/check_demos.mjs` drives `docs/demos/gl.wasm` against a stub WebGL 1
context, a stub canvas at 390x300 CSS with DPR 2 and a fake animation clock.
It asserts: context creation; two shader programs compiled from two vertex and
two fragment GLSL sources; buffer uploads of 144 cube floats, 36 indices and 72
wire floats; attribute pointers with stride 24 and normal offset 12; mat4 and
vec3 uniform calls; depth test and polygon offset enabled; clear colour and
depth clear; `drawElements(TRIANGLES, 36, UNSIGNED_SHORT, 0)`;
`drawArrays(LINES, 0, 24)`; `viewport(0, 0, 780, 600)` and canvas backing
store 780x600; changing `u_mvp` between idle frames; pointer drag changing the
matrix; pause freezing the draw calls; reset; the ms/fps/vertex readout; and a
compiled probe whose stub returns shader and linker logs to confirm both
`Result::Err` paths carry the driver text. It also checks the page HTML, CSS
and source references.

A stub is not a GPU. **Only a real browser can check** actual GLSL compilation
on a GPU driver, the rendered pixels and shading, depth-buffer occlusion,
polygon-offset behaviour, pointer drag on a real touch or mouse, responsive
layout at 390 px, and real frame rate. The automated stub's fps and ms values
come from the test clock and are not performance measurements. This chapter
does not claim any measured browser fps for the WebGL demo.

## Honest limits

- WebGL 1 only. No WebGL 2, WebGPU, compute shaders, textures, framebuffers,
  render targets, instancing, MSAA control, VAOs or multiple render passes.
- No shader uniform matrices other than mat4 (plus vec3); no mat3, mat2, int,
  bool or sampler uniforms; no uniform arrays or blocks.
- Indices are `Uint16Array` (up to 65,535); `gl_upload_indices` takes
  `List<Int>` and does not validate the range.
- No error callbacks for context loss, no `webglcontextlost`/`restored`
  handling; no texture or image upload; no depth texture or shadow maps.
- No culling, blending, scissor, stencil, line width control or viewport
  helper other than `gl_resize`.
- The JS host keeps GL objects alive for the page lifetime; there is no
  `deleteBuffer` or explicit resource disposal API in Velith.
- `web::gl_*` is Wasm-only, native builds fail with E0401, and there is no
  native GL implementation.
- The `Result<Int, String>` value built by the host uses a tag and payload in
  linear memory; it is valid for immediate `match` handling. Long-lived stored
  shader error strings are not a supported pattern.
