# 39. WebGL

Status: current in v0.68.0 (D-0125, D-0126, D-0127, D-0128).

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
- `mat4_translate(x, y, z)` — translation matrix with the offset in the last column.
- `mat4_scale(x, y, z)` — scale matrix on the three axes.
- `mat4_transpose(a)` — transpose of a column-major 4x4 matrix.
- `mat4_inverse(a)` — general 4x4 inverse by Gauss-Jordan elimination with row pivoting; a singular matrix returns the identity.
- `mat4_normal(m)` — normal matrix for lighting: inverse transpose of `m` with the translation cleared and the bottom row set to `0, 0, 0, 1`. Pass it as a mat4 uniform and use `mat3(u_normal)` in the shader for non-uniform scales.

`compiler/tests/v067.test.ts` checks the helpers against known values on both
C and Wasm: identity; `mat4_perspective(pi/2, 1, 0.1, 100)`; rotations about Z,
X and Y by 90 degrees; the `rotate_x * rotate_y` composition; `mat4_look_at`
with the eye at `(0, 0, 5)`; and `vec3_cross`/`vec3_dot`. Floats are compared
with a small tolerance after rounding.

## Textures (v0.68)

| Function | Meaning |
| --- | --- |
| `web::gl_texture(ctx) -> Int` | Create a texture handle, or `0` on failure. |
| `web::gl_bind_texture(ctx, unit, tex)` | Set the active texture unit to `TEXTURE0 + unit` and bind the texture; `tex = 0` unbinds it. |
| `web::gl_texture_rgba(ctx, tex, w, h, pixels: List<Int>)` | Upload RGBA8 data from packed `0xRRGGBBAA` `Int` values. Sets `UNPACK_ALIGNMENT` to 1. Short lists are padded with zeros. |
| `web::gl_texture_solid(ctx, tex, r, g, b, a)` | Upload a 1x1 RGBA colour from components in 0..1 (clamped and rounded to bytes). |
| `web::gl_texture_image(ctx, tex, w, h)` | Allocate an empty RGBA8 texture of size w×h, used as a render target. |
| `web::gl_texture_filter(ctx, tex, min, mag)` | Set filtering. Modes: 0 nearest, 1 linear, 2 nearest-mipmap-nearest, 3 linear-mipmap-nearest, 4 nearest-mipmap-linear, 5 linear-mipmap-linear. `mag` accepts 0 or 1. |
| `web::gl_texture_wrap(ctx, tex, s, t)` | Set wrap on S and T: 0 repeat, 1 clamp-to-edge, 2 mirrored-repeat. |
| `web::gl_texture_mipmaps(ctx, tex)` | Call `generateMipmap(TEXTURE_2D)`. Power-of-two sizes are required by WebGL 1. |
| `web::gl_texture_unit(ctx, program, name, unit)` | Set a sampler uniform to a texture unit. |
| `web::gl_uniform_int(ctx, program, name, value)` | Set an integer uniform. |
| `web::gl_uniform_float(ctx, program, name, value)` | Set a float uniform. |

Texture configuration and upload functions bind the texture on the current
active unit; call `gl_texture_unit` to point a sampler at the unit and
`gl_bind_texture` before drawing. Texture handles track their width and
height so `gl_framebuffer` can attach a matching depth renderbuffer.

## Instancing (v0.68)

WebGL 1 has no core instancing. The host asks for the
`ANGLE_instanced_arrays` extension when it creates the context and reports
which path the page got:

- `web::gl_instancing_path(ctx) -> Int` returns `1` when
  `ANGLE_instanced_arrays` is present and `0` for the fallback draw loop.
- `web::gl_vertex_attrib_divisor(ctx, buffer, loc, size, stride, offset, divisor)` binds the buffer, enables the attribute, calls `vertexAttribPointer` and, when the extension exists, calls `vertexAttribDivisorANGLE`. Without the extension it sets no divisor.
- `web::gl_draw_indexed_instanced(ctx, ibo, count, instances)` binds the index buffer and calls `drawElementsInstancedANGLE(TRIANGLES, count, UNSIGNED_SHORT, 0, instances)` when the extension exists. Without the extension the host calls `drawElements` once per instance in a loop—the honest fallback draw loop.

The fallback loop cannot vary a divisor attribute, so a page that wants the
same visual result on both paths should also provide a per-instance uniform
path (as `glfield.vel` does with `u_offset`) and use the path from
`gl_instancing_path` to choose. The readout must show the path actually used
and the same instance count that is drawn.

## Render to texture (v0.68)

| Function | Meaning |
| --- | --- |
| `web::gl_framebuffer(ctx, tex) -> Int` | Create a framebuffer, attach `tex` as `COLOR_ATTACHMENT0`, attach a `DEPTH_COMPONENT16` renderbuffer when the texture has a size, and check completeness. Returns a framebuffer handle, or `0` if incomplete (failed objects are deleted). |
| `web::gl_bind_framebuffer(ctx, fb)` | Bind the framebuffer; `fb = 0` binds the screen. |
| `web::gl_viewport(ctx, w, h)` | Set the viewport to `(0, 0, max(1,w), max(1,h))`. |
| `web::gl_delete_framebuffer(ctx, fb)` | Delete the framebuffer and its depth renderbuffer. |

`gl_resize` still handles the canvas backing store and the screen viewport;
use `gl_viewport` when rendering into a fixed-size target, then bind `0` and
call `gl_resize` again for the post pass. The demo renders the scene into a
320×240 colour texture with a depth renderbuffer, then draws a full-screen
quad that samples that texture with a vignette and colour grade.

## Disposal and context loss (v0.68)

- `web::gl_delete_buffer(ctx, buf)` deletes one buffer handle.
- `web::gl_delete_texture(ctx, tex)` deletes one texture handle.
- `web::gl_delete_framebuffer(ctx, fb)` is described above.
- `web::gl_is_context_lost(ctx) -> Bool` is true when the context is lost (or the handle is invalid).

`gl_context` registers `webglcontextlost` and `webglcontextrestored`
listeners on the canvas. On loss the host calls `preventDefault`, marks the
context lost, clears the object and uniform-location tables and makes every
`web::gl_*` call a safe no-op; the Velith frame loop keeps ticking and can
skip draws with `gl_is_context_lost`. On restore the host clears the tables
again, re-reads `ANGLE_instanced_arrays` and marks the context usable; the
Velith page rebuilds its programs, buffers, textures and framebuffer. The
host does not recreate resources by itself: the page must handle the
restored event and rebuild.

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

## Demo: `demos/glfield.vel` -> `docs/glfield.html` (v0.68)

`demos/glfield.vel` is a small scene engine demo:

- 5,000 instanced cubes whose offsets are generated deterministically in Velith and uploaded as a 15,000-float instance buffer; cube geometry is 24 vertices / 36 indices. A cube shader drifts and spins each cube from `u_time` and tints it from world position, with Lambert lighting and a rim term. The instance attribute `a_inst` carries the offset on the extension path; the fallback path uses the `u_offset` uniform and 5,000 indexed draw calls.
- A 18×18 textured ground quad at y = -1.65 with a 64×64 RGBA checker/grid texture generated in Velith from packed `0xRRGGBBAA` ints, linear-mipmap-linear filtering, repeat wrap and generated mipmaps.
- Render to texture: a 320×240 RGBA target texture with a depth renderbuffer is drawn depth-tested, then a full-screen post quad samples it for a vignette and colour grade. If the framebuffer is incomplete the demo reports that and draws directly without the post pass.
- Pointer drag orbits the camera; idle frames auto-rotate yaw. The rail has Pause/Resume and Reset. The HUD shows smoothed ms, computed fps, `5000 inst`, and the instancing path (`ANGLE_instanced_arrays` or `fallback draw loop`), written by Velith from the same counter used for drawing.
- Context loss is caught and shown in the status line; while lost, frames skip draws. On restore, Velith rebuilds all programs, buffers, textures, the framebuffer and the instancing path, then continues drawing.
- The page is the demo and the API page for the new calls, with the existing rail and design tokens, a 390×300 CSS stage at narrow widths and no external library.

`scripts/check_demos.mjs` drives `glfield.wasm` against a stub WebGL context
with `ANGLE_instanced_arrays`, at 390×300 CSS DPR 2 and a fake clock. It
checks: three programs; buffer uploads (144, 36, 30, 15000 and 24 values);
64×64 RGBA pixel bytes and mipmap generation; filter and wrap enums; the
320×240 target texture, depth renderbuffer and completeness check; the
extension draw with 36 indices and 5,000 instances; divisor 1 on `a_inst`;
`u_time`, `u_offset`, `u_light`, `u_eye`, `u_tex` and `u_scene` uniforms;
depth test on for the scene and off for post; the switch from the framebuffer
viewport to the 780×600 canvas viewport; ground and post quads; changing
frames; pointer orbit; pause freeze; reset; the ms/fps/`5000 inst`/path
readout; context loss (preventDefault, no WebGL calls while lost) and restore
(three programs recreated, textures re-uploaded, 5,000 instances drawn
again). A separate compiled probe with no extension checks
`gl_instancing_path` returning `0`, four `drawElements` calls for four
instances, the 1x1 solid colour upload with RGBA bytes, and buffer, texture,
framebuffer and renderbuffer disposal.

A stub is not a GPU. **Only a real browser can check** GPU shader
compilation, the rendered pixels, lighting, the visible texture and post
effect, real instancing speed, real frame rate, pointer orbit on a real
device, responsive layout at 390 px, and actual `webglcontextlost` /
`webglcontextrestored` events from a real GPU reset. The stub's ms and fps
values come from the test clock and are not performance measurements. This
chapter claims no measured browser fps for the WebGL field demo.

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

- WebGL 1 only. No WebGL 2, WebGPU, compute shaders, MSAA control, VAOs or
  multiple render targets.
- Textures are RGBA8 only: no upload from `Image`/`HTMLImageElement`, no
  compressed or float textures, no cube maps, no depth textures, no shadow
  maps, and no texture format/type choice. Mipmaps need power-of-two sizes.
- One render target at a time; `gl_framebuffer` allocates a matching
  `DEPTH_COMPONENT16` renderbuffer and has no option for stencil or no depth.
  There is no automatic resize of a render target.
- Instanced drawing needs `ANGLE_instanced_arrays`; without it the host falls
  back to a draw loop and cannot vary a divisor attribute. A page that needs
  identical visuals on both paths must supply its own per-instance uniform
  path.
- Index buffers are `Uint16Array` (up to 65,535); `gl_upload_indices` does
  not validate the range.
- Disposal exists for buffers, textures and framebuffers only; there is no
  delete for shaders or programs. The host keeps a handle table until the
  page deletes an object or the context is lost.
- Context loss/restore handling only clears host tables and re-reads the
  instancing extension; the Velith page must rebuild every resource itself on
  `webglcontextrestored`. There are no texture/image loaders, and no error
  callbacks beyond the shader/link `Result` values.
- No culling, blending, scissor, stencil, line width control, depth masks or
  polygon modes; `gl_polygon_offset` is the only polygon state helper.
- No shader uniform types beyond float, int, vec3 and mat4; no mat3, mat2,
  bool or vec arrays; no uniform blocks.
- `web::gl_*` is Wasm-only, native builds fail with E0401, and there is no
  native GL implementation.
- The `Result<Int, String>` value built by the host uses a tag and payload in
  linear memory; it is valid for immediate `match` handling. Long-lived stored
  shader error strings are not a supported pattern.
