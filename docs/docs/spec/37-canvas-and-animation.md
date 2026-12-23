# Canvas and animation (v0.64.0; current release v0.66.0)

Status: implemented for Wasm builds in the built-in `web` module. D-0119, D-0120.

## Problem

Velith could build browser apps with the DOM (`web::by_id`, `web::on`, text
and attributes), but it could not draw or animate anything itself. A page
that needed a canvas had to ship JavaScript for the drawing loop, move state
out of Velith, and call back into the DOM. The language needed a small 2D
drawing surface and a frame loop designed like the rest of the `web` module:
plain functions on a `Node` handle, a closure callback that reuses the
existing `web::on` glue, clear diagnostics, and honest limits.

## Design

All entries live in `compiler/src/web.ts` beside the DOM functions and use the
same checker and codegen path. A canvas is obtained by id and represented by
the existing `Node` type (`web::canvas(id) -> Node`); no new nominal type was
added. Strings are CSS colour strings (`"#FF4B1F"`, `"rgba(...)"`); floats
are CSS pixels; `List<Int>` pixel buffers use packed RGBA values
(`0xRRGGBBAA`, the same packing as `web::read_pixels`).

### Canvas and sizing

| Function | Signature | Behaviour |
| --- | --- | --- |
| `canvas` | `(String) -> Node` | Find the canvas element by id in the document. |
| `canvas_width` / `canvas_height` | `(Node) -> Int` | Backing-store size in device pixels. |
| `canvas_css_width` / `canvas_css_height` | `(Node) -> Int` | CSS layout size in CSS pixels. |
| `canvas_dpr` | `(Node) -> Float` | `devicePixelRatio` used for the backing store. |
| `canvas_resize` | `(Node, Int, Int) -> Unit` | Set CSS size to the given CSS pixels and backing store to CSS size × DPR, keeping the 2D transform scaled by DPR. The loader applies an initial resize when the canvas is first acquired if it has a CSS size. |

At DPR 2 a canvas with CSS size 640×360 gets a backing store of 1280×720;
resizing it to 390×300 CSS gives 780×600. One DPR-scaled transform means
drawing coordinates are always CSS pixels.

### Drawing

| Area | Functions |
| --- | --- |
| Clear and fills | `clear_canvas(Node, String)`, `fill_rect(Node, Float, Float, Float, Float, String)`, `stroke_rect(...)`, `fill_circle(Node, Float, Float, Float, String)`, `stroke_circle(...)` |
| Arcs and lines | `stroke_arc(Node, Float, Float, Float, Float, Float, String)`, `line(Node, Float, Float, Float, Float, String)`, `polyline(Node, List<Float>, String)`, `fill_polygon(Node, List<Float>, String)` |
| Paths | `path_begin(Node)`, `path_move_to(Node, Float, Float)`, `path_line_to(Node, Float, Float)`, `path_close(Node)`, `path_fill(Node, String)`, `path_stroke(Node, String)` |
| Paint state | `rgba(Int, Int, Int, Int) -> String`, `set_line_width(Node, Float)`, `set_alpha(Node, Float)`, `text_align(Node, String)` |
| Gradients | `set_linear_gradient(Node, Float, Float, Float, Float, String, String)`, `set_radial_gradient(Node, Float, Float, Float, Float, Float, Float, String, String)`, `fill_rect_current(Node, Float, Float, Float, Float)`, `fill_path_current(Node)` |
| Transforms and clip | `translate(Node, Float, Float)`, `rotate(Node, Float)`, `scale(Node, Float, Float)`, `save(Node)`, `restore(Node)`, `clip_rect(Node, Float, Float, Float, Float)`, `clip_reset(Node)` |
| Text | `text(Node, String, Float, Float, Float, String, String)` (text, x, y, size, family, colour) |
| Images | `draw_image(Node, String, Float, Float, Float, Float)` (source URL or data URL, x, y, w, h) |
| Pointer | `canvas_pointer_x(Node) -> Int`, `canvas_pointer_y(Node) -> Int` (CSS pixels relative to the canvas from the last pointer event) |

`clip_rect` saves the context state, applies a rectangular clip and leaves it
in place; `clip_reset` restores the saved state. `save`/`restore` are the
normal canvas stack calls.

### Frame loop

| Function | Signature | Behaviour |
| --- | --- | --- |
| `animation_start` | `(Node, fn(Int) -> Unit) -> Unit` | Reserve slot 95 in the `web` callback table (like `web::on`). Start a `requestAnimationFrame` loop that calls the closure with the delta in milliseconds since the previous tick, re-registering itself each frame. Starting again on the same canvas cancels the previous loop and drops its closure. The first tick reports delta 0 and sets the start time. |
| `animation_stop` | `(Node) -> Unit` | Cancel the loop on that canvas and drop the closure. |
| `frame_elapsed` | `() -> Int` | Elapsed milliseconds since the current loop started (0 outside a loop). |
| `frame_count` | `() -> Int` | Number of ticks delivered to the current loop. |

`animation_start` reuses the existing closure glue (`__vel_call_closure1`)
used by `web::on`; the callback signature is checked as `fn(Int) -> Unit`.
`usesClosureGlue` includes `animation_start` so closure environments are
kept alive exactly like event handlers.

### Buffered pixels

| Function | Signature | Behaviour |
| --- | --- | --- |
| `blit_pixels` | `(Node, Int, Int, List<Int>, Float, Float, Float) -> Unit` | Width, height, packed RGBA list, x, y, scale. The loader fills one `ImageData` from the list and calls `putImageData` once at `(x, y)` (scaling through a temporary canvas when scale is not 1). One host call, not one per pixel. |
| `read_pixels` | `(Node, Int, Int, Int, Int) -> List<Int>` | One `getImageData(x, y, w, h)` call, returned as packed RGBA `List<Int>`. |

`scripts/check_demos.mjs` compiles a Velith probe that blits two packed pixels
(`[4283171327, 16711808]`, i.e. `#FF4B1FFF` and `#00FF0080`) into a stub
canvas and reads them back as `2:4283171327,16711808`, and asserts the
`putImageData` call position. The flow demo itself draws vector paths, not
pixels.

### Errors and native builds

`web` is Wasm-only. A native build that uses `web::canvas` or any other
`web` function fails in the native C backend with:

```
error[E0401]: the `web` module works only in Wasm builds
  = help: build this program for the web with `velith build --target wasm`
```

No new diagnostic code was added.

## Demo and measured behaviour

`demos/flow.vel` is a 156-particle flow field with three modes (Flow, Vortex,
Weave), pointer attraction, pause and reset. Every frame Velith computes
particle positions, ages, field vectors, trail endpoints, colour grouping and
the smoothed frame time; the browser provides the 2D context calls, the
`requestAnimationFrame` clock and the DOM text. The frame callback writes
`web::frame_elapsed()`, smoothed delta milliseconds, computed fps and
`web::frame_count()` into the page every sixth tick.

`scripts/check_demos.mjs` drives `docs/demos/flow.wasm` against a stub 2D
canvas and fake clock and asserts: DPR-sized backing store (1280×720 at 640×360
CSS, DPR 2), one loop started, a radial gradient and full-stage fill, three
trail groups stroked per frame with 18 particle heads, canvas text, operations
changing between frames, tick 6 writing `16.3 ms`, `61` fps and frame `6`,
pointer move placing the attractor ring at the pointer's canvas coordinates,
mode buttons changing the drawn frame, pause freezing the frame, and resize
updating the backing store to 780×600 at 390×300 CSS. The stub check is not a
browser performance measurement; the live page measures real frame time. In a
cloud Chromium check at 390 px wide (DPR 1, canvas 311×300 CSS and backing),
the live readout settled at 17 ms and 59 fps with no horizontal overflow.

`demos/orbit.vel` (v0.66.0) is the second canvas demo: a 3D wireframe cube
(8 vertices, 12 edges) with a 96-point surface cloud, projected by Velith
with its own `project` function and element assignment into preallocated
projection lists. Pointer movement turns the cube and eases back to a slow
idle spin; pause and reset work like the flow demo. It draws at 390×300 CSS
(780×600 backing at DPR 2) with `web::line`, `web::stroke_arc` and `web::text`,
and `scripts/check_demos.mjs` drives `orbit.wasm` against a stub canvas to
assert changing frames, pointer turn, pause freeze, reset and the
ms/fps/yaw readout. The page is `docs/orbit.html`; no WebGL is used in this 2D demo (WebGL lives in chapter 39 and `docs/gl.html`).

## Honest limits

- No WebGL, WebGPU or shaders in this 2D canvas module; WebGL is a separate `web::gl_*` module documented in chapter 39 and the `docs/gl.html` and `docs/glfield.html` demos (v0.70.0).
- No offscreen workers, OffscreenCanvas or worker threads; animation runs on
  the main thread.
- No audio API.
- No bezier/quadratic curves, ellipse or dash patterns in paths.
- Image decoding is done by the browser `Image` object; Velith does not decode
  image files.
- Pixels are packed RGBA `Int` values in `List<Int>`, not bytes; large frames
  use one Int slot per pixel in Velith memory.
- No pointer pressure, tilt, capture, wheel or keyboard helpers.
- No native implementation of the `web` module.
