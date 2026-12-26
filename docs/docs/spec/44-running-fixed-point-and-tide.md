# Chapter 44: Running fixed-point core, motion phone fix and Ember tide (v0.74.0)

Status: implemented and tested in v0.74.0. Decisions: D-0147 (running
fixed-point core), D-0148 (motion phone framerate fix and honest readout),
D-0149 (Ember tide demo and release wiring).

## 44.1 What was wrong

Two defects and one proof gap were open after v0.74.0:

1. `motion.html` was slow on the software renderer. On headless Chromium with
   SwiftShader at 390 px the original page measured about 131.6 ms / 7.6 fps
   with a settled HUD and 144.9 ms / 7 fps in the HUD at steady state (about
   141.7 ms / 7.1 fps rAF at 1440 px, 148.8 ms in the HUD). The early harness
   readout was lower because the old HUD smoothing (`cells[0] * 0.88 + delta *
   0.12`) took seconds to converge, so it reported 59.9 ms / 17 fps at 1440 px
   and 71.4 ms / 14 fps at 390 px after only 700 ms of warm-up. The readout was
   underreporting the real frame time; that was a defect too.
2. The v0.73 animation theorems were about Nat models (`anim_scalar_sample`,
   `anim_blend_weight`, and so on), not about any function the running Float
   timeline or demos called.
3. There was no small shareable demo that showed proven animation as
   something a person would open on a phone.

## 44.2 What actually costs time per frame in motion.html

Measurements used headless Chromium with SwiftShader on the same machine, at
1440 px and 390 px, with `time::now_ms` around packing and upload and a
separate `requestAnimationFrame` average over 2.5 s after settling.

- **Packing and upload are not the cost.** Packing all 10,000 transforms and
  doing one `gl_upload_floats` call measured about 0.6 ms CPU in the HUD.
  Disabling the draw call with the full 10,000-instance pack measured 16.7 ms
  / 60 fps (the rAF lock), so pack and upload fit under a 60 fps frame with
  room to spare.
- **Draw and rasterization dominate.** The cost grew with the number of drawn
  instances and with screen coverage. Original octahedron shards at 10,000
  instances were about 145 ms per frame; 2,400 original shards were about
  54 ms; 1,000 original shards were about 21 ms. With billboard diamonds and a
  smaller pixel budget, 1,000 instances measured about 20.5 ms and 2,000 about
  26 ms at 390 px. The SwiftShader software rasterizer's cost per drawn
  instance and pixel is the specific limit that cannot be beaten at 10,000
  full-size shards on a software phone target.
- **Resolution matters.** The CSS canvas is 326x300 at 390 px and 615x380 at
  1440 px, so the backing store at DPR 1 is 97,800 and 233,700 pixels. Capping
  the backing store to 30,000 pixels (`data-max-pixels="30000"` on the canvas,
  read by `web_gl_resize` in `demos/velith.js`) cut frame time by roughly a
  quarter in the billboard tests. On a real phone at DPR 3 this also stops
  the buffer from growing to nine times the pixels.
- **HUD work is small.** Throttling the wide readout rows to every sixth
  frame while keeping the frame/fps readout live removed redundant DOM writes;
  it was not the dominant cost.
- **Antialiasing off did not help** in the tested prototype (noise, not a
  clear gain), so antialiasing stays on.

## 44.3 Motion changes and measured result

`demos/motion.vel` keeps the 10,000-shard field layout, two runtime clips,
Bezier camera, Catmull-Rom beacon, blend slider and one-shot latch, and
changes the render path:

- **Billboard diamond shards:** 4 vertices, 6 indices instead of 8 faces / 24
  vertices / 24 indices. The camera basis is computed once per frame in
  Velith and passed as `u_right` and `u_up`, so the vertex shader does not
  normalize a basis per vertex. The fragment shader uses a diamond core and a
  short rational tone map instead of the octahedron lighting and `pow` calls.
- **Portrait field of view:** vertical FOV stays 0.80 at wide aspect; below
  1.4 aspect it scales by `0.80 * 1.4 / aspect` so the field does not cover
  the whole portrait canvas.
- **Adaptive draw budget:** the 10,000-shard field and the 10,000-object
  upload bench stay. The page draws `2,400` shards initially and cuts the
  drawn count by 20% steps (floor `800`) when the measured frame time stays
  above 16.8 ms for 8 frames; each cut resets the average. The HUD shows the
  real drawn count as `drawn / 10000 inst`. This is the honest reduction
  around the SwiftShader limit; it is not a claim that 10,000 full-size
  shards run at 50 fps on software.
- **Honest frame readout:** smoothing is `cells[0] * 0.72 + delta * 0.28` per
  frame instead of `0.88/0.12`, so the HUD converges in a fraction of a
  second instead of several seconds and no longer underreports during warm-up.
  The HUD still reports the real smoothed frame delta; it is not a fixed
  number.
- **Pixel budget:** `docs/motion.html` sets `data-max-pixels="30000"` on the
  canvas. `demos/velith.js` / `docs/velith.js` honor that attribute in
  `web_gl_resize`.

Measured after (headless Chromium + SwiftShader, `deviceScaleFactor: 1`, real
rAF average over 2 s after 1.8 s settle; final full-harness run, see
`tools/webgl-check.mjs` `fpsGuard` and `tools/webgl-out/report.json`):

| page | width | before settled HUD / rAF | after rAF average | after drawn count | after canvas |
| --- | --- | --- | --- | --- | --- |
| motion.html | 390 px | 144.9 ms / 7 fps HUD, 131.6 ms / 7.6 fps rAF | **16.67 ms / 60.0 fps** | 800 / 10,000 | 181x166 |
| motion.html | 1440 px | 148.8 ms / 7 fps HUD, 141.7 ms / 7.1 fps rAF | **16.67 ms / 60.0 fps** | 800 / 10,000 | 220x136 |

The 390 px rAF result meets the at-least-50-fps requirement. On a faster GPU
the adaptive loop stays closer to its 2,400 starting budget; on a slower or
busier software run it can drop to the 800 floor. Frame times on this shared
software VM vary between runs; the harness records the actual measured values
in `tools/webgl-out/report.json` and saves screenshots at 1440 and 390 px.

### Regression guard

`tools/webgl-check.mjs` now runs `fpsGuard`: on `motion.html` and
`tide.html`, at both 1440 and 390 px, it waits for the real page to be ready,
settles for 1.8 s, then samples `requestAnimationFrame` timestamps for 2 s.
Each sample must average **at least 50 fps and at most 20.0 ms**, and the
report's overall PASS requires the guard to PASS. A future change that halves
the framerate fails the harness instead of quietly passing a loose smoke
check. The guard is an average over a real rAF window, so it measures the
running page, not a synthetic loop.

## 44.4 Running fixed-point core (closing the proof gap)

v0.74 adds two real Velith functions to `stdlib/animproof.vel`:

```velith
fn fixed_scalar_num(lo: Int, span: Int, weight: Int, scale: Int) -> Int {
    return lo * scale + span * weight
}

fn fixed_weight(raw: Int, scale: Int) -> Int {
    if raw < 0 { return 0 }
    if raw > scale { return scale }
    return raw
}
```

`stdlib/timeline.vel` wraps them in the real functions that demos call:

- `tl::fixed_blend_weight(raw, scale)` calls `ap::fixed_weight(raw, scale)`.
- `tl::fixed_scalar_sample(lo, span, weight, scale)` returns
  `float(ap::fixed_scalar_num(lo, span, weight, scale)) / float(scale)` (or
  `float(lo)` for non-positive scale).

`demos/motion.vel` uses these to compute a visible camera lift (`fixed_w`,
`fixed_lift` in its HUD) and `demos/tide.vel` uses them for the visible camera
radius `16..21` and lift. There is no separate proof-only model for these
values: the same compiled Velith functions run in the Wasm page and are
called by the demo packing code.

Five new theorems are checked by the existing kernel with no new proof rule:

- `fixed_scalar_lower_bound` about `fixed_scalar_num`: with
  `scale = weight + slack`, `lo * scale <= lo * scale + span * weight`.
- `fixed_scalar_upper_bound` about `fixed_scalar_num`: with the same
  substitution, `lo * scale + span * weight <= lo * scale + span * scale`.
- `fixed_scalar_concrete` about `fixed_scalar_num`: lo=3, span=5, weight=2,
  scale=10 gives 40 inside 30..80.
- `fixed_weight_within_range` about `fixed_weight`: `min(raw, scale)` stays
  inside `0..scale` (Nat model of the clamp).
- `fixed_weight_concrete` about `fixed_weight`: 0, 2, 6 and 9 clamp to 0, 2,
  6, 6 at scale 6.

`stdlib/animproof.vel` now checks **28 theorems, 203 steps**; the combined run
with the maths library and example checks **49 theorems, 394 steps**; the
animation library + example capture checks **31 theorems, 214 steps**.
`stdlib/animproof.explain.txt` has 309 claims for 28 theorems;
`examples/animproof.explain.txt` has 26 claims for 3 theorems.

### What is proven about running code, and what is only tested

Proven for the running fixed-point integer core (Nat inputs, no Int overflow,
`weight <= scale` represented by `scale = weight + slack`):

- the integer numerator `lo * scale + span * weight` is at least `lo * scale`
  and at most `lo * scale + span * scale`;
- the Nat-model clamp stays inside `0..scale`;
- concrete sample and clamp cases.

Only tested, not proved:

- Float conversion and division rounding in `tl::fixed_scalar_sample`: the C
  and Wasm bridge in `compiler/tests/v074.test.ts` checks 300 random samples
  with a 1e-6 tolerance against `float(core) / float(scale)`;
- negative raw weights clamped to 0, raw weights above scale, and non-positive
  `scale` in the Float wrapper;
- any `Int` overflow (Int is fixed-width in compiled code; the proof universe
  is Nat without overflow);
- the compiled Float timeline functions (`clock_advance`, `spring`,
  `blend_samples`, latch scans), WebGL pixels, loop seams after crossfades,
  arbitrary fractional delta splits, and real hardware GPU speed;
- the kernel itself and compiler/runtime (trusted base), and proof blocks do
  not change code generation.

## 44.5 Ember tide demo

`demos/tide.vel` compiles to `docs/demos/tide.wasm` and runs on
`docs/tide.html`. It is built entirely in Velith and has:

- up to 1,801 instances (1 beacon moon + 1,800 lanterns) rendered as billboard
  diamonds with one packed upload and one instanced draw; the adaptive budget
  starts at 1,401 and cuts in 20% steps down to floor 700 when the measured
  frame time stays above 16.8 ms;
- a 38,000-pixel backing-store budget (`data-max-pixels="38000"`) and the
  same portrait FOV fix;
- a spring rise cascade per lantern (`tl::spring` with a seed delay), a curved
  camera orbit around the field, a dusk/dawn crossfade via
  `tl::blend_scene(dusk, dawn, lt, blend)`, and a latch that ignites the
  beacon once at 2.4 s via `tl::latch_update_loop` and stays on until Reset;
- a visible fixed-point camera radius `tl::fixed_scalar_sample(16, 5, w, 1000)`
  and lift from the running proved integer core;
- its page carries a generated "What is proven here" block
  (`data-proof-block="tide"`) from `docs/proof-data.js`, including the
  `fixed_sampler_bounds` promise and a real `node compiler/src/cli.ts prove
  stdlib/animproof.vel demos/tide.vel` terminal capture, plus an honest frame
  readout and drawn count.

Measured on the same headless Chromium + SwiftShader setup (final harness):
at 390 px, `tide.html` runs at **16.67 ms / 60 fps rAF** drawing 1,401 /
1,801 instances at a 203x187 backing store; at 1440 px it runs at **16.67 ms
/ 60 fps rAF** drawing 897 / 1,801 at 248x153. Screenshots are saved as
`tools/screenshots/tide-1440.png` and `tools/screenshots/tide-390.png`.

## 44.6 Honest limits after v0.74

- Motion and tide run at 50+ fps on SwiftShader by drawing fewer instances
  (and fewer pixels) than the full field layout; the full 10,000-shard budget
  is not claimed to run at 50 fps on a software renderer.
- The fixed-point proofs are over Nat integers without overflow; Float
  conversion, division rounding, negative inputs, WebGL pixels, loop seams
  and real GPU speed are tested only or unmeasured.
- `fpsGuard` measures a real rAF average on one software VM; results vary
  with machine load and are not a hardware phone benchmark.
- The harness checks the WebGL 2 instancing path; the fallback uniform loop is
  implemented but not exercised on the real pages.
- The proof kernel remains trusted and unchanged (2347 formatted lines).

## 44.7 v0.75 sharpness rule and point-sprite rendering

v0.74 held 60 fps on SwiftShader by shrinking the backing store
(`data-max-pixels`: motion 30,000, tide 38,000) and lowering the adaptive
draw floor (800 of 10,000 for motion, 700 of 1,801 for tide). On the live
tide page at 1440 px the canvas was 615x380 CSS pixels but the backing store
was only 248x153 (0.4x), and the adaptive budget could drop to 718 of 1,801.
That is blurry and it is not acceptable.

**Rule (D-0150): never buy frame time by shrinking the canvas.** `web_gl_resize`
now always sets the backing store to CSS pixels times device pixel ratio. The
`data-max-pixels` cap was removed from `demos/velith.js`, `docs/velith.js`
and both demo pages. Both pages display backing-store size and DPR in the HUD
next to the drawn count and frame time.

**Two-part guard.** `tools/webgl-check.mjs` `fpsGuard` checks real rAF over
2 s after 1.8 s settle on motion.html and tide.html at 1440 and 390 px:
sharpness floor (backing width and height >= 0.9x CSS pixels and >= 1x device
pixel ratio), draw-budget floor (drawn count >= 60% of capacity: 6,000 of
10,000 for motion, 1,081 of 1,801 for tide), and framerate floor (>= 50 fps
and <= 20 ms). The page assertions enforce the same sharpness and draw floors.
A page that meets 60 fps by shrinking pixels or dropping instances fails, and
the harness prints the reason with backing, CSS, DPR, ratio, drawn and capacity
numbers.

**Cost measurement and design change (D-0151).** With the pixel cap removed,
the old instanced quad path could not hold 50 fps at full resolution with the
required instance count. HUD CPU (pack and upload) measured 0 to 4 ms per frame;
fill/rasterization of overlapping quads dominated. Both demos now draw one
additive point sprite per object: one `gl.POINTS` draw call, one 10-float
vertex record per object, no quad index buffer, no instancing path, no depth
test, no per-frame sort and no texture. The fragment shader computes a
procedural diamond glow with cheap multiply/add math, and `gl_PointSize` comes
from view depth. `web::gl_draw_points` and `web::gl_blend_additive` were added
to the web host declarations and runtime. This cuts fill because each object
covers a small soft diamond instead of a large overlapping quad; it keeps the
rising tide of glowing lanterns and the spiral shard field on the curved
camera paths.

**Measured on headless Chromium + SwiftShader, deviceScaleFactor 1** (each
number is fps next to backing store and drawn count):

| page | viewport | backing store | CSS size | drawn | real rAF |
| --- | --- | --- | --- | --- | --- |
| motion.html | 390 px | 326x300 px @ 1x | 326x300 | 10,000 / 10,000 | 16.81 ms / 59.5 fps |
| motion.html | 1440 px | 615x380 px @ 1x | 615x380 | 8,000 / 10,000 | 16.95 ms / 59.0 fps |
| tide.html | 390 px | 326x300 px @ 1x | 326x300 | 1,801 / 1,801 | 16.67 ms / 60.0 fps |
| tide.html | 1440 px | 615x380 px @ 1x | 615x380 | 1,801 / 1,801 | 16.67 ms / 60.0 fps |

The adaptive floor remains: motion starts at 10,000 and can cut in 20% steps to
6,000 (60%); tide starts at 1,801 and can cut to 1,081 (60%); cuts trigger
only when the smoothed frame time stays above 18.5 ms. Both pages never render
below CSS resolution at 1x DPR, and the sharpness guard rejects any future
change that does. On SwiftShader the full-resolution tide scene held 60 fps
drawing 1,801 of 1,801 lanterns at both widths in the final harness run; motion
held 59.0 fps at 1440 px (8,000 / 10,000) and 59.5 fps at 390 px (10,000 /
10,000), both above the 50 fps guard and above the 60% floor. Drawn counts vary
run to run with the adaptive budget. Real hardware phone GPU speed is still not
measured.

## 44.8 Honest limits after v0.75

- The guard and all measured numbers are software rendering on one shared VM
  (headless Chromium + SwiftShader, deviceScaleFactor 1); real phone GPU speed
  and DPR above 1 are not measured. The runtime now uses the reported device
  pixel ratio, so a high-DPR phone renders a larger backing store and may draw
  fewer instances down to the 60% floor; the guard fails if the floor cannot
  hold 50 fps rather than downscaling.
- The fixed-point proofs and their Nat-input limits are unchanged: Float
  conversion, division rounding, negative inputs, Int overflow, WebGL pixels,
  loop seams and arbitrary fractional splits are tested only or unmeasured.
- `fpsGuard` numbers vary with machine load; the reported values are from the
  final clean harness run.
- The proof kernel remains trusted and unchanged (2347 formatted lines).

## 44.9 v0.76.0 motion cost cut and test_budget determinism

v0.76.0 keeps the D-0150 sharpness rule and the 60% draw floor unchanged, and cuts real cost in `motion.vel`: point-size scale 0.60 with a 24 px cap and a 0.60 base-size factor (was 1.05 / 64), a 6-float vertex record (center xyz, size, glow, tint; stride 24 instead of 10 floats / 40 bytes), one preallocated list reused each frame, 11 static bases precomputed once (x/z, wave sine/cosine and amplitude, base size, tint sine/cosine, glow squared, base angle sine/cosine), unused X-rotation cos/sin and per-shard shape rotation removed, and six global trig calls per frame (three cos/sin pairs) instead of five trig calls per shard. The vertex shader folds colour, beacon, shade, latch warmth and glow; the fragment shader is one diamond fade `<code>v_color * f * (0.35 + 0.65 * f)</code>` with no discard, texture or extra pass. The HUD CPU readout now reports real pack plus upload time (1 to 2 ms for 10,000 shards; v0.75.0 left it at 0 due to a missing assignment). The adaptive budget still starts at 10,000 and cuts in 20% steps down to 6,000 (60%), but ignores the first 120 frames of warmup and requires 24 sustained slow frames above 18.5 ms before a cut.

**Measured on headless Chromium + SwiftShader, deviceScaleFactor 1, final harness:**

| page | viewport | before (v0.75.0) | after (v0.76.0) | drawn after | backing |
| --- | --- | --- | --- | --- | --- |
| motion.html | 1440 px | 16.95 ms / 59.0 fps (8,000 / 10,000; user saw 49 fps at 6,000 / 20.2 ms) | 16.67 ms / 60.0 fps | 10,000 / 10,000 | 615x380 px @ 1x |
| motion.html | 390 px | 16.81 ms / 59.5 fps (10,000 / 10,000; user saw 52 fps at 6,000 / 19.1 ms) | 16.67 ms / 60.0 fps | 10,000 / 10,000 | 326x300 px @ 1x |
| tide.html | 1440 px | 16.67 ms / 60.0 fps (1,801 / 1,801) | 16.67 ms / 60.0 fps | 1,441-1,801 / 1,801 | 615x380 px @ 1x |
| tide.html | 390 px | 16.67 ms / 60.0 fps (1,801 / 1,801) | 16.67 ms / 60.0 fps | 1,801 / 1,801 | 326x300 px @ 1x |

Counts vary slightly run to run with the adaptive budget; both motion widths now hold all 10,000 shards well above the 50 fps guard and the old 8,000 target. `scripts/test_budget.mjs` now polls healthz while messages fill and prune (15 ms interval, 15 s timeout) and captures the GC pass that reports files 2 and bytes `s1 + s2`, so a later within-budget pass cannot overwrite `chat_log_last_gc` before the check; the assertion is unchanged and check count stays 88. See DECISIONS D-0153 and D-0154.

## 44.10 v0.76.0 animation studio

`docs/studio.html` runs `docs/demos/studio.wasm`, compiled from `demos/studio.vel` and loaded the same way as motion and tide. The page is a live workbench built in the existing Primer + rail design, one screen with no sideways scroll at 390 and 1440 px. `demos/studio.vel` runs a fixed-step 1/60 s clock (`tl::fixed_clock_new(1/60)`, `fixed_clock_advance`, `fixed_clock_seek`, `fixed_clock_time_at`) over an 8 s loop and advances up to 2,400 additive point-sprite shards in a spring cascade. Every frame packs 6-float vertices (center xyz, size, glow, tint; stride 24) from 11 static bases, calls six global trig functions, uploads one packed list and issues one `gl.POINTS` draw. The canvas stays at full CSS resolution with no downscale. The page share hint (`#st-hint-size`) reads the measured canvas rectangle live: about 610x380 px @ 1x at 1440 px and 288-298x300 px @ 1x at 390 px depending on the scrollbar width (the old fixed 615x380 / 326x300 examples are gone); the adaptive budget starts at the requested count (2,000 by default), ignores 120 warmup frames, needs 24 sustained slow frames above 18.5 ms before a 20% cut and floors at 1,440 of 2,400 (60%).

Controls all flow into Velith through `web::` and change the scene or readout: play/pause, speed cycle 0.5x/1x/2x, scrub over 0..8 s, camera key A and key B (control heights of `tl::bezier_vec3_eval(p0, p1, p2, p3, lt / 8)`), colour knob (dusk-to-dawn palette and camera lift from the proved fixed-point core `tl::fixed_blend_weight(raw, 1000)` and `tl::fixed_scalar_sample(0, 10, w, 1000)`), glow knob (shard size and light), and shard count 1,440 to 2,400. Reset rewinds the clock and clears the latch. `tl::spring` drives each shard's rise; `tl::latch_update_loop` watches the `spark` event at 1.8 s and stays on across loop wraps. A live proof-state line reports the current frame's fixed-step clock step and time, blend weight in 0..1000, spring landed count, latch state and the truthful not-covered line (Float rounding, camera path shape and WebGL pixels are only tested).

The generated "What is proven here" block uses `docs/proof-data.js` and a `studioCapture` from `node compiler/src/cli.ts prove stdlib/animproof.vel demos/studio.vel` (28 theorems, 203 steps). Studio promises: `clock_monotonic`, `clock_fixed_duration`, `fixed_sampler_bounds`, `spring_end`, `blend_weight`, `latch_once` and `sample_split`; `scalar_bounds` is not claimed because the studio uses no Float scalar key track. `scripts/build_proof_data.mjs` exports `buildProofData` and `proofDataJs`, strips per-run timings, and `scripts/check_site.mjs` fails when `docs/proof-data.js` is stale. Sharing: "Copy Velith source" copies the real `demos/studio.vel`; "Open in playground" opens `playground.html?source=<base64url>&run=1`; screenshots live at `docs/assets/studio-1440.png` and `docs/assets/studio-390.png`. `tools/webgl-check.mjs` checks the studio page at 1440 and 390 px, drives every control with pixel and label assertions, and includes the studio in `fpsGuard` (sharpness floor, 60% draw floor, at least 50 fps and at most 20 ms at both widths). Final harness: studio 1440 px and 390 px 16.67 ms / 60 fps rAF; motion still 10,000 / 10,000 at 16.67 ms / 60 fps and tide 16.67 ms / 60 fps at both widths. See D-0155, D-0156 and D-0157.

## 44.11 v0.77.0 studio scenes and real WebM loop recording

`docs/studio.html` now runs three real Velith scenes compiled separately to Wasm: sunset crystal (`demos/studio.vel` -> `docs/demos/studio.wasm`, 113,317 bytes), cold night rain (`demos/studio_rain.vel` -> `docs/demos/studio_rain.wasm`, 112,812 bytes) and warm ember ring (`demos/studio_ember.vel` -> `docs/demos/studio_ember.wasm`, 112,788 bytes). Each scene is its own Velith source with its own shader, bases, palette and Bezier camera path, while reusing the same proved fixed-point core (`tl::fixed_blend_weight`, `tl::fixed_scalar_sample`), `tl::spring`, `tl::latch_update_loop` and point-sprite pack/draw path. The `<select id="st-scene">` selector swaps programs without a page reload: `docs/studio.html` calls `program.dispose()` on the old program (stopping its animation, removing DOM listeners, clearing timers and recorders) before fetching and running the next wasm. Switching is blocked while a recording runs. The built data entry lists all three sources and wasm artifacts; `check_site.mjs` checks the selector options, source copies, wasm files and assets.

The **Record 8 s loop** button (`st-record`) records a real `.webm`: Velith drives 240 frames at clock times 0, 1/30, ... 239/30 s from the fixed 1/60 s clock (two steps per captured frame), gates the 30 fps cap by real elapsed time so frames are neither skipped nor drawn twice, draws each frame once, calls `web::record_frame`, updates progress (`st-rec-progress`, max 240), status and real byte size (`st-rec-size`), then stops after a one-rAF flush so the last requestFrame is encoded. The host helpers in `docs/velith.js` (`web_record_start`, `web_record_frame`, `web_record_stop`, `web_record_bytes`, `web_record_state`, `web_record_error`) use `canvas.captureStream(0)`, `requestFrame()`, `MediaRecorder` with VP9/VP8 WebM and a Blob download anchor at full backing resolution with no watermark and no browser UI (`studio-sunset-loop.webm`, `studio-rain-loop.webm`, `studio-ember-loop.webm`). `loop_fade(t)` fades in over 0..0.45 s and fades out ending at 7.95 s so first and last frames are the same background for a clean loop seam. Unsupported browsers (no `captureStream`, `requestFrame` or WebM MediaRecorder) show a clear `Cannot record:` error, reset the button/progress and produce no file.

Honest limits: the file has no audio; MediaRecorder timestamps are real time, so a stalling tab can make the clip longer than 8 s even though all fixed-step frames are captured in order; there is no MP4, GIF or server-side encoding. Chromium's MediaRecorder WebM omits Duration metadata, so `ffprobe` reports duration 0 and the harness sums packet PTS + duration to measure the clip. `tools/webgl-check.mjs` records a real clip headlessly, validates EBML magic, VP8/VP9, 615x380 backing resolution, 240 frames, 7.98 s, non-blank mid frame (277 colours, 99.19% non-background), 0.12% first/late seam diff and size <= 3 MB; it switches all three scenes at 1440 and 390 px with no reload, pairwise canvas differences (sunset-rain 99.35%, sunset-ember 99.82%, rain-ember 95.93%), 390 px fit for the new controls, and the unsupported-browser error path. It writes six screenshots `docs/assets/studio-{sunset,rain,ember}-{1440,390}.png` and commits `docs/assets/studio-sunset-loop.webm` (1,062,140 bytes, under 3 MB). Fixes carried in v0.77.0: `dkim_blank_b` accepts a valid `b=` starting with `h` (dkim suite 143 checks), `test_hardening.mjs` sends `connection: "close"` (72 checks, twice green), and TASKS marks v0.76.0 `[x]`. See D-0158 to D-0160.

## 44.12 v0.78.0 studio share pack: all scene clips, real GIF export and generated gallery

The studio now gives people files they can take away and post. Two missing scene clips are committed next to the v0.77.0 sunset clip: `docs/assets/studio-rain-loop.webm` (1,831,181 bytes, VP9, 615x380, 240 frames, 8.00 s by packet times) and `docs/assets/studio-ember-loop.webm` (791,188 bytes, VP9, 615x380, 240 frames, 8.00 s by packet times). The sunset clip stays `docs/assets/studio-sunset-loop.webm` (1,062,140 bytes, VP9, 615x380, 240 frames, 8.00 s by packet times). The ember scene fade now finishes at 7.25 s so its last frames are pure background and the committed ember clip seam diff is 0.00%; the rain clip seam diff is 4.30% and the sunset clip seam diff is 0.12% as measured on the harness run that produced the committed clip. Each committed WebM is at most about 3 MB and is checked by pure Node EBML parsing.

The page also exports a real animated GIF with no server. During the 8 s WebM recording, `docs/velith.js` (identical to `demos/velith.js`) copies 100 canvas frames at 320 px wide and full aspect height (320x198 at 1x) from the captured recording frames, at clock times from 0 to 7.96 s. After the WebM is saved, the **Export GIF** button runs the page's own GIF89a writer: a fixed 256-entry global palette using a 6x6x6 RGB cube (216 colours used), a 100-frame animation, an 8 cs delay per frame (12.5 fps, 8.00 s), a NETSCAPE2.0 infinite loop extension and no audio. GIF timing is stored in centiseconds, so 12.5 fps is exact in players. The GIF downloads as `studio-sunset-loop.gif`, `studio-rain-loop.gif` or `studio-ember-loop.gif`. Committed GIFs: sunset 949,059 bytes, rain 2,093,257 bytes, ember 691,538 bytes; all are 320x198, 100 frames, 8 cs / 12.5 fps, 256-entry palette and loop. Limits: the GIF palette is fixed, not adaptive per frame; no audio; no MP4; no server-side encoding; GIF export needs the frames captured during an 8 s recording; unsupported capture or encoding shows a clear error and produces no file.

`docs/studio-gallery-data.js` is generated from real files by `scripts/build_studio_gallery.mjs` using `scripts/studio_gallery_data.mjs`, the same generated-data pattern as `docs/built-data.js`. `docs/studio-gallery.html` renders every committed clip with a still frame (`docs/assets/studio-{sunset,rain,ember}-1440.png`), the scene source file and its size, the compiled Wasm size, the WebM and GIF byte sizes, frame counts and durations, download buttons with byte sizes shown before the click, and what each clip proves. The gallery is linked from `docs/studio.html`, `docs/index.html` and `docs/built.html`; `docs/studio.html` also has a generated share pack card per scene with WebM and GIF download buttons and sizes. `scripts/check_studio_pack.mjs` (also imported by `scripts/check_site.mjs`) fails when a committed clip is missing, has the wrong duration or frame count, has a bad header, or a gallery entry disagrees with the files on disk. The browser harness records all three scenes, downloads both the WebM and the GIF from the page, reads the GIF header (`GIF89a`), parses all 100 frames and 8 cs delays, decodes mid frames with ffmpeg and commits missing clips only while under 3 MB. Software SwiftShader numbers are not hardware GPU speed.

## 44.13 v0.79.0 scenes as code you can change: rain re-record, adaptive palettes, source panel and orbit scene

The committed rain clip is re-recorded from the current `demos/studio_rain.vel` source, whose `loop_fade` ends at 7.25 s. `docs/assets/studio-rain-loop.webm` is now 1,663,491 bytes, VP9, 615x380, 239 frames, 7.94 s by packet times, seam 0.00% (was 1,831,181 bytes, 240 frames, 8.00 s, 4.30% seam). Its committed GIF is now 1,902,440 bytes (was 2,093,257 bytes), same 320x198, 100 frames, 8 cs / 12.5 fps, 8.00 s, loop and global fallback palette. `scripts/studio_gallery_data.mjs` exports `SEAM_LIMIT = 0.02`; `measureWebmSeam` compares the first frame with the frame at 7.9 s (or the last frame when a clip ends before 7.9 s), and `scripts/check_studio_pack.mjs` fails when any committed clip's measured seam is above 2%. The browser harness seam check is tightened from 15% to 2%. `docs/assets/studio-sunset-loop.webm` stays 1,062,140 bytes (240 frames, 8.00 s, seam 0.12%), `docs/assets/studio-ember-loop.webm` stays 791,188 bytes (240 frames, 8.00 s, seam 0.00%), and the new orbit clip is described below.

`docs/studio.html` now implements real per-frame adaptive GIF palettes beside the global fallback. For every captured frame, `medianCutFramePalette` splits 4-bit RGB bins by median cut and returns up to 256 local colours plus an index map; `encodeGifMode(..., true, pal)` writes a 100-frame GIF89a with a 256-entry local colour table (`0x87`) per frame, disposal 1, 8 cs delays and LZW minimum code size 8. The fixed 256-entry global palette from the 6x6x6 RGB cube (216 colours used) stays in the file header as the fallback. `encodeGifBoth` encodes the same frames both ways, compares real byte lengths and colour error, downloads the smaller file for that scene, and shows both sizes and the chosen mode in `#st-gif-status`; `window.__studioLastGif` exposes scene, chosen mode, byte size, fixed and adaptive byte sizes, errors, magic and local palette count. Measured fixed vs adaptive bytes: sunset 949,059 vs 1,649,872; rain 1,902,440 vs 3,042,936; ember 691,538 vs 1,193,096; orbit 572,586 vs 934,055. Adaptive palette error is lower or equal on every scene, but every adaptive file is larger because it keeps up to 256 per-frame colours and 100 local tables instead of one coarse 216-colour cube. The page keeps the smaller file per scene, so all four committed GIFs use the fixed global fallback palette: 949,059 / 1,902,440 / 691,538 / 572,586 bytes. The harness checks `adaptiveMagic === "GIF89a"`, `adaptiveLocalPalettes === 100`, the smaller-size choice, `adaptiveError <= fixedError`, and that the downloaded GIF palette mode matches the palette winner; commit logic replaces a committed GIF only when the fresh chosen file is smaller.

The read-only source panel on `docs/studio.html` (`#st-source-panel`, `#st-source-path`, `#st-source-meta`, `#st-copy`, `#st-open`, `#st-share`, `#st-source-code`) fetches the selected scene's committed `.vel` file at runtime with `loadSource()` / `fetch(path)` and a stale-response token, then renders each line as `.st-src-line` with `.st-src-num` line numbers and `.st-src-text` highlighted by `Velith.highlightVelith` inside a read-only `<pre>` with no editable field. It never pastes source code into the page. **Copy** copies the fetched text; **Edit in the playground** opens `playground.html?source=<base64url>&run=1` with the full scene source and `run=1`. `scripts/studio_gallery_data.mjs` fails when the panel markup, fetch or highlight wiring is missing, when `docs/studio.html` contains `fn loop_fade(`, when a scene mapping points at the wrong path, or when a served `docs/demos/*.vel` copy differs from its root `demos/*.vel` file. The harness compares the rendered `.st-src-text` lines with the real files for sunset (820 lines), rain (803), ember (808) and orbit (807), and checks read-only tag, line numbers, syntax highlighting, Copy and playground URL. Blank lines use CSS `:empty::before` so the text content stays equal to the file.

The fourth real scene, slow orbit, is `demos/studio_orbit.vel` (807 lines, 30,827 bytes) compiled to `docs/demos/studio_orbit.wasm` (112,441 bytes), with source copy `docs/demos/studio_orbit.vel`. It has its own cyan cluster geometry, shader palette and a slow circular camera orbit `orbit_ang = tc * 0.785398 + blend_f * 1.10` (one full turn over 8 s) around a lit cluster, so depth, parallax and motion show in the clip while a single still frame hides them. It reuses the fixed-step clock, spring cascade, fixed-point blend weight, latch and recorder helpers; its `loop_fade` ends at 7.25 s. The harness records it like the other scenes and commits `docs/assets/studio-orbit-loop.webm` (814,360 bytes, VP9, 615x380, 238 frames, 7.94 s, seam 0.00%), `docs/assets/studio-orbit-loop.gif` (572,586 bytes, GIF89a, 320x198, 100 frames, 8 cs / 12.5 fps, 8.00 s, loop, global fallback) and stills `docs/assets/studio-orbit-1440.png` and `docs/assets/studio-orbit-390.png`. Scene diffs at 1440 px: sunset-rain 98.99%, sunset-ember 99.45%, rain-ember 95.58%, sunset-orbit 98.84%, rain-orbit 89.41%, ember-orbit 74.01%. The gallery has four scenes, the gallery data lists four WebM clips and four GIFs, and `scripts/check_studio_pack.mjs` passes 151 checks. Built data has 34 entries at 0.79.0 with the orbit source and wasm. `compiler/tests/v079.test.ts` adds 5 tests (446 Node tests total). See D-0166 to D-0169. Limits: adaptive palettes are larger on all four scenes, so committed and downloaded GIFs use the global fallback; seam is sampled at 7.9 s or the last frame; no audio, no MP4, no server-side encoding; hardware GPU speed, macOS and a real phone remain unclaimed.

## 44.14 v0.80.0 studio with sound and MP4, plus the phone-width guard

The studio now records sound and MP4 as well as WebM, and every site page is checked at phone width in a real browser.

**Synthesized scene soundtrack.** `docs/studio-sound.js` (new, pure JavaScript, no dependencies, runs in the browser and in Node) exposes `VelithStudioSound.SCENES` (`sunset`, `rain`, `ember`, `orbit`) and `render(scene, { sampleRate })`. Each scene renders 8 s of stereo 48 kHz PCM (384,000 frames) from seeded noise and pad partials, normalizes the peak to 0.5 (-6 dBFS) and fades out to a clean seam: `FADE_END_SECONDS = 7.80` (rain filter fade ends at 7.10 s). Measured in Node: peak 0.5 for all four, RMS sunset 0.1354, rain 0.1398, ember 0.1587, orbit 0.1518, first/last sample seam 0, render 73-127 ms. During recording `docs/velith.js` plays the buffer through `AudioContext` into `createMediaStreamDestination` and adds its track to the canvas `captureStream`. The scene `loop_fade` also ends earlier (sunset `(7.80 - t) / 0.45`; rain, ember and orbit `(7.10 - t) / 0.45`) so the frame at the 7.9 s seam probe is already at background: fresh recordings measure seam 0.00-0.05% for both containers.

**Format and sound controls.** `docs/studio.html` adds two selects in the recorder row: `#st-format` (`webm` selected, `mp4`) and `#st-audio` (`on` selected, `off`). The compiler gains three Web API entries in `compiler/src/web.ts`: `web::record_config(c, fmt, scene, aud)`, `web::record_name(c)` and `web::record_audio(c)`. Each `demos/studio*.vel` scene reads the selects with `web::get_value`, calls `web::record_config(c, fmt, "<scene>", aud)`, resets its started-ms on the first `on_frame` so the MediaRecorder starts with frame 0, and builds its status from `web::record_name(c)` and `web::record_audio(c)`: `Saved studio-<scene>-loop.webm|mp4 · 240 frames at 30 fps · canvas WxH px · <size> · Opus soundtrack` (or `no audio`). The download file extension follows the real container. Error text is `This browser cannot record video.` The GIF export is always silent and keeps the wording that GIF has no sound track. Source line counts after these edits: sunset 835, rain 818, ember 823, orbit 822; compiled Wasm sizes: `studio.wasm` 114,215, `studio_rain.wasm` 113,713, `studio_ember.wasm` 113,688, `studio_orbit.wasm` 113,341 bytes.

**MP4 recording and committed clips.** Headless Chromium `MediaRecorder` accepts `video/mp4` and muxes VP9 video with the Opus track into a fragmented MP4 (`ftyp` brand `isom`, `moov` + `mvex`, `moof` + `mdat`). The harness records all four scenes in both formats with sound on, reads each download back with ffprobe/ffmpeg, checks the container header, codec, canvas backing size 610x380, about 8 s, 238-242 frames, a non-blank mid frame, frame change across the loop, a seam of at most 2%, a stereo 48 kHz Opus track (`volumedetect` mean above -40 dB and peak at or below 0 dB) and a file size of at most 3 MB, then commits the clip when it is missing, at least 10% smaller than the committed file, or the committed file has no Opus track (real-time MediaRecorder output varies by 1-2% in size, so the 10% margin stops clip churn). Committed clips:

| Scene | WebM bytes / frames / s / seam / mean dB | MP4 bytes / frames / s / seam / mean dB | GIF bytes |
| --- | --- | --- | --- |
| sunset | 1,186,296 / 240 / 8.007 / 0.03% / -17.4 | 1,196,600 / 239 / 7.951 / 0.01% / -17.3 | 935,460 |
| rain | 1,765,685 / 240 / 7.989 / 0.00% / -17.2 | 1,757,444 / 238 / 7.932 / 0.00% / -17.1 | 1,870,730 |
| ember | 882,733 / 239 / 7.961 / 0.00% / -16.0 | 863,976 / 239 / 7.942 / 0.00% / -15.9 | 682,355 |
| orbit | 932,198 / 239 / 7.963 / 0.00% / -16.4 | 939,457 / 239 / 7.989 / 0.00% / -16.3 | 567,654 |

All eight clips carry Opus 2 channels at 48,000 Hz, peak between -6.0 and -5.8 dB and no clipping; all four GIFs are GIF89a 320x199, 100 frames, 8 cs / 12.5 fps, 8.00 s, loop, global fallback palette. `scripts/studio_gallery_data.mjs` parses MP4 boxes in pure Node (top-level `ftyp`/`moov`/`moof`/`mdat`, `tkhd` track ids, `stsd` sample entries, fragmented `traf`/`tfhd`/`trun` sample counts, 133 Opus samples per clip) and the WebM parser now filters blocks by video track number and reads the `A_OPUS` track (channels, sample rate). Audio loudness comes from ffmpeg `volumedetect`. `scripts/check_studio_pack.mjs` passes 211 checks across 4 WebM clips, 4 MP4 clips, 4 GIF clips and the generated gallery; `docs/studio-gallery.html` and `docs/studio.html` show MP4 download buttons and the Opus facts. Harness recording checks pass for every scene and format; the suite records 8 clips plus 4 GIFs.

**Phone-width guard.** `tools/webgl-check.mjs` adds `sitePhoneTest`: it opens every `docs/*.html` page (56 pages) at 390x844 and 320x700 in headless Chromium and fails when `document.documentElement.scrollWidth` is more than 1 px wider than `window.innerWidth`. The sweep found only `docs/design-system.html` overflowing at 360 px and below: a Primer `span.Label` chip with long text inside a grid Box stayed 356 px wide (page `scrollWidth` 387 at 320 px). The page now wraps labels inside the main column with `.ds-main .Label{white-space:normal; overflow-wrap:anywhere; max-width:100%}`. All 56 pages fit at 390 px and at 320 px. `docs/sheets.html` is a fixed page whose hidden overflow is on `body`; its document width matches the viewport.

**Docs, version and limits.** Version 0.80.0 across `compiler/package.json`, `compiler/src/driver.ts`, `editors/vscode/package.json`, install scripts, `tools/webgl-check.mjs` and site labels; built data 34 entries at 0.80.0; spec 44.14 and 42.20 plus mirrors; DECISIONS D-0170 to D-0173; `compiler/tests/v080.test.ts`. Limits: the soundtrack is synthesized, not recorded audio; MP4 is fragmented VP9 + Opus as produced by Chromium `MediaRecorder`, not H.264/AAC, and other browsers may not offer `video/mp4` (the page then shows a clear error); GIF stays silent; no server-side encoding; the phone guard checks horizontal overflow in headless Chromium at 390 and 320 px, not a physical phone; hardware GPU speed and macOS are unverified. See D-0170 to D-0173.

## 44.15 v0.81.0 proof checker reach and studio canvas hint (D-0174 to D-0177)

The proof checker gains `Bool`, `Int`, `List<Nat>` and a recursive `Tree` kernel model without a new axiom or trusted hole; `stdlib/proof.vel` grows 2347 -> 2970 formatted lines and adds `bool_cases` and `tree_induction`. `stdlib/wideproof.vel` checks 10 theorems / 67 steps, `examples/walletproof.vel` is one end-to-end example application with 3 real Velith functions and 3 checked properties (3 theorems / 6 steps), and generated explanations carry 109 and 21 claims. All six proof files check 62 theorems / 467 steps. Spec 38.13 records the universe, rules and honest limits (`Tree` covers the kernel model only because Velith has no recursive enum yet; `List<Int>`, `List<Bool>`, `List<Tree>`, sorted lists and general Int induction are not checked; machine overflow is uncovered). `compiler/tests/v081.test.ts` adds 5 tests (457 Node tests).

**Studio hint text uses live numbers.** The studio recorder prose no longer quotes a fixed canvas size; it points to the live measured `#st-hint-size` (`610x380 px @ 1x` at 1440 px and `288-298x300 px @ 1x` at 390 px depending on scrollbar width) and to the HUD. The old fixed 615x380 / 326x300 examples are gone, and `scripts/check_site.mjs` rejects stale fixed sizes in `docs/studio.html` and requires this responsive range text. Version 0.81.0 across `compiler/package.json`, `compiler/src/driver.ts`, `editors/vscode/package.json`, install scripts, `tools/webgl-check.mjs` and site labels; built data 34 entries at 0.81.0; spec 38.13 and 44.15 plus mirrors; DECISIONS D-0174 to D-0177; README, PROGRESS, TASKS, CHANGELOG.

## 44.16 v0.82.0 recursive enums, compiled Tree proofs and deterministic flaky tests (D-0180 to D-0183)

v0.82.0 adds recursive enums on both C and WebAssembly, with completeness-checked
`match` (E0322) and arm type checking (E0301), and a real fold example
`examples/treefold.vel` that prints `tree size 4 fold 10 mirrored fold 10` on both
back ends. `stdlib/wideproof.vel` declares the compiled enum `Tree` with real
`tsize`, `tsum` and `tmirror`; both Tree mirror proofs are `about tmirror`, and
`velith prove` checks the P013 Tree model bridge for enum shape and exact kernel
equations before the kernel checks them by `tree_induction` (10 theorems / 67
steps; 62 theorems / 467 steps across the six proof files). The regenerated
`stdlib/wideproof.explain.txt` has 109 claims and names `Function tmirror` and
`about tmirror`. `compiler/tests/v082.test.ts` adds 7 Node tests (465 total).
`scripts/test_hardening.mjs` retries closed local sockets and reads the body
inside the retry (72 checks, unchanged); `scripts/test_budget.mjs` polls until all
sent messages are persisted with unique text instead of a fixed 160 ms sleep (88
checks, unchanged). Version 0.82.0 is wired across `compiler/package.json`,
`compiler/src/driver.ts`, `editors/vscode/package.json`, install scripts,
`tools/webgl-check.mjs` and site labels; built data 34 entries at 0.82.0; spec
38.14 and 44.16 plus mirrors; DECISIONS D-0180 to D-0183; README, PROGRESS,
TASKS and CHANGELOG. Limits: the Tree bridge is a syntactic check, not a proof of
C/Wasm execution; no general enum induction, no `List<Tree>` lemmas, no
sorted-list theorem and no general Int induction/commutativity; enum values still
cannot use `==` or `print` directly; runtime bridges are testing, not proof.


## 44.17 v0.84.0 checked integers, measured recursion limit and Int induction

v0.84.0 replaces silent 64-bit wrapping with always-checked `Int` arithmetic
on C and Wasm: overflow of `+ - * /` and unary `-` stops with `E0330`
(including `MIN / -1` and `-MIN`), division/remainder by zero with `E0331`,
and `MIN % -1` is `0`; there is no fast-wrap release mode. Messages carry the
operation, file and line and are identical on both back ends. A published
recursion limit turns stack crashes into `E0332`: 4096 active user calls
including `main`, measured at the boundary (`rec(4094)` passes, `rec(4095)`
fails on both back ends); unguarded measured crash points were 6825 frames
max (6826 fails) on Node Wasm after checked-arithmetic codegen and about
523,815 frames on native C in this VM (varies with stack layout). The proof
kernel adds `int_induction` (base, up and down facts) and checks
`wide_int_add_comm` = `forall a b: Int. iadd(a, b) == iadd(b, a)` (13 steps);
`wideproof.vel` is 11 theorems / 80 steps with 125 explanation claims and the
six-file proof run is 63 theorems / 480 steps. `compiler/tests/v084.test.ts`
adds 4 Node tests (476 total). Spec chapter 46 records the rules and limits.
Limits: no Mac, hardware GPU or physical phone verification; browser stack
depth and huge-frame stack safety are unverified; sorted-list theorem and
general enum induction remain unproved. Version 0.84.0 is wired across
`compiler/package.json`, `compiler/src/driver.ts`, `editors/vscode/package.json`,
install scripts, `tools/webgl-check.mjs` and generated data; spec 02/03/16/38/44/46
plus mirrors; DECISIONS D-0189; README, PROGRESS, TASKS and CHANGELOG.
