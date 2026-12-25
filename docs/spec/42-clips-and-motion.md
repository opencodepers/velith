# 42. Clip files, crossfades, event latches, packed uploads and motion (v0.74.0)

This chapter documents the v0.72 additions: the `velanim 1` text clip format
and its `std::clip` parser/writer, scene crossfades and stateful event latches
in `std::timeline`, the packed per-instance upload path, and the new
`demos/motion.vel` page. Decisions D-0139 to D-0142 record the choices.
Chapter 41 covers the timeline API that clips compile into.

## 42.1 File-based clips

A clip is plain UTF-8 text. One record sits on each line. Empty lines and lines
whose first non-space character is `#` are ignored. Tokens are separated by
spaces or tabs. The grammar is:

```
velanim 1
name <word>
duration <seconds>
scalar <name> <Easing> <LoopMode> ; <t> <v> ; <t> <v> ; ...
vec3 <name> <Easing> <LoopMode> ; <t> <x> <y> <z> ; ...
list <name> <Easing> <LoopMode> ; <t> <v> <v> ... ; ...
handle <name> <LoopMode> ; <t> <v> <out_x> <out_y> <in_x> <in_y> ; ...
bezier <name> <LoopMode> <t> <t> ... | <p> <p> <p> <p> ...
bezier_path <name> <LoopMode> <t> <t> ... | <x> <y> <z> ; ...
catmull <name> <LoopMode> <t> <t> ... | <p> <p> ...
catmull_path <name> <LoopMode> <t> <t> ... | <x> <y> <z> ; ...
event <seconds> <name>
```

- `velanim 1` must be the first non-comment line.
- `name` is one word. `duration` is a number greater than 0 and is required.
- `<Easing>` is one of `Linear`, `EaseIn`, `EaseOut`, `EaseInOut`, `Cubic`
  and `Spring`.
- `<LoopMode>` is one of `Once`, `Loop` and `PingPong`.
- Scalar, vec3 and list keys have strictly non-decreasing times; each key is
  separated by `;`. Scalar keys need 2 values (`t v`), vec3 keys need 4
  (`t x y z`) and list keys need `t` plus at least one value.
- Handle keys need 6 values (`t v out_x out_y in_x in_y`); easing is the
  cubic-bezier created from each key's outgoing and the next key's incoming
  handle, as in `tl::handle_track`.
- `bezier` / `bezier_path` need one `|` between times and points. For N times
  there are N-1 segments and exactly `4 * (N-1)` control points. A scalar
  point is one number; a path point is `x y z` with points separated by `;`.
- `catmull` / `catmull_path` need one `|` and exactly the same number of
  points as times: one number per point, or `x y z` per point.
- Track order is preserved and names are labels for writers and callers. The
  clip stores the resulting `tl::Scene`, ordered name lists and its
  `TimelineEvent` list.
- Spline and event times must be non-decreasing.

The four committed clips are `docs/clips/grid.velanim` (grid, 6.4 s, events
burst 1.8, sweep 4.2, pulse 5.6), `docs/clips/bloom.velanim` (bloom, 6.4 s,
events flare 2.4, wave 4.8), `docs/clips/motion_a.velanim` (nova, 8.0 s,
events ignite 2.0, surge 5.5) and `docs/clips/motion_b.velanim` (ember, 8.0 s,
event ignite 2.0). Each is a complete clip with six scalars, one vec3 light, a
palette list, a handle track, a Bezier camera path and a Catmull-Rom beacon
path.

## 42.2 `std::clip` API and errors

`import std::clip as clip` (module name `clip` is registered in
`compiler/src/modules.ts`) provides:

| Function | Result |
| --- | --- |
| `clip::parse_clip(text)` | `Result<Clip, String>` |
| `clip::write_clip(clip)` | `String` text that parses back to the same clip |
| `clip::parse_error(text)` | first error message, or `""` when the text parses |
| `clip::empty_clip()` | empty `Clip` value |
| `clip::clip_name(c)` / `clip_duration(c)` | `String` / `Float` |
| `clip::clip_scene(c)` / `clip_events(c)` | `tl::Scene` / `List<tl::TimelineEvent>` |

`Clip` fields are `name`, `duration`, `scene`, `events`, plus `scalar_names`,
`vector_names`, `list_names`, `handle_names`, `bezier_names`,
`bezier_path_names`, `catmull_names` and `catmull_path_names`.

Bad input returns `Result::Err` with the line number and the reason. Examples
checked by tests: `line 1: expected 'velanim 1'`, `line 4: unknown easing
'Bounce'`, `line 4: scalar 'wave' key times must be non-decreasing`, `clip is missing a duration line`, `line 4: bezier 'cam' needs 4 control points per segment`,
`line 4: catmull 'ping' needs the same number of points and times`, and a line
error for a bad event time. The round-trip is exact: writing then parsing then
writing again produces identical text; sampling the reparsed clip matches the
original values on both C and Wasm (`compiler/tests/v072.test.ts`).

The parser is strict: track names are labels only, numbers are plain decimal
floats, comments are whole-line `#` comments, and keys must be in order.

## 42.3 Scene crossfades

`stdlib/timeline.vel` adds:

- `blend_float(a, b, weight)` — linear mix of two scalars.
- `blend_vec3(a, b, weight)` — linear mix of two vec3 values.
- `blend_samples(a, b, weight)` — mixes two `SceneSample` values track by
  track; lists mix up to the shorter list length.
- `blend_scene(a, b, t, weight)` — samples scene `a` and scene `b` at `t` and
  blends the samples.

The weight clamps to [0, 1]: 0 returns scene `a` exactly, 1 returns scene `b`
exactly, and 0.5 mixes the two. Tests check scalar values 5 / 12.5 / 20 for two
scenes whose values at t=1 are 5 and 20, check clamp at -2 and 3, check
`blend_float`, `blend_vec3` and list mixing up to the shorter length (two
elements of 3 and 2). `demos/anim.vel` uses the blend slider (`an-blend`) to
fade `grid.velanim` into `bloom.velanim`; `demos/motion.vel` keeps the slider
weight in `blend_weights[0]` and fades nova into ember.

## 42.4 Stateful event latches

`EventLatch` has fields `name: String`, `on: Bool`, `fired_at: Float` and
`fires: Int`. It starts off with `fired_at = -1` and `fires = 0`.

- `latch(name)` — new latch.
- `latch_is_on(l)` — current state.
- `latch_reset(l)` — off, `fired_at = -1`, `fires = 0`.
- `latch_set(l, on)` — turn on or off by hand.
- `latch_update_event(l, events, from, to)` — scan forward time `from` to `to`
  for the named event. If it fires, set `on`, record the event time in
  `fired_at` and add one to `fires`. Once on, the latch stays on; equal or
  backward times do not fire it.
- `latch_update_loop(l, events, from, to, looping, duration)` — like
  `latch_update_event`, and when looping is on and `to < from` it scans
  `from..duration` and then `0..to` so an event near the loop seam still
  fires.

Tests cover off before the event, on at 1.5 s, `fires = 1`, staying on across
later events (fired time and count unchanged), reset, equal time, backward
time, manual set, loop seam firing at 0.2 s and no wrap when looping is off.
The motion demo watches `ignite` at 2.0 s; when it fires the latch stays on and
drives the shard glow and the warm shader grade until **Reset latch** or
**Reset**.

## 42.5 Packed per-instance uploads and the measured bottleneck

Both animation demos build 10 floats per instance on the CPU each frame:
center `x y z`, Y rotation `cos, sin`, X rotation `cos, sin`, size, glow and
tint/seed (anim uses size, glow, tint, seed packed into `a_shape`; motion uses
size, glow, tint in `a_meta`). The list is sent with one
`web::gl_upload_floats` call per frame. On WebGL 2 or ANGLE instancing the
vertex shader reads `a_center`, `a_rot` (vec4) and `a_shape`/`a_meta` (vec3)
with divisor 1; the fallback loop reads the same list and sets the matching
uniforms (`u_center`, `u_rot_a`, `u_sinx`, `u_shape`/`u_meta`) per object.

The motion page has an **Bench upload** button (`mo-bench`) that times 24
passes of the per-object path (4 uniform calls per object for 10,000 objects =
960,000 calls) against 24 passes of one packed upload of 100,000 floats to a
separate buffer, using `std::time::now_ms`. On SwiftShader software rendering
the full-frame wall is rasterization: the anim 10,000-cube rAF time stayed in
the same range as v0.71 (within VM noise), and the motion frame time is tens
of milliseconds per frame. The host CPU upload path itself improved from
per-object uniform calls to one packed upload by the factor reported in the
final run below. This is a CPU command-cost result, not a hardware GPU
speedup: hardware GPU speed is still unmeasured.

## 42.6 Motion demo page

`demos/motion.vel` -> `docs/motion.html` builds 10,000 octahedron crystal
shards on a spiral base with 8 triangular faces and 24 indices. The scene is
driven by two clips fetched at runtime with `web::fetch`: `motion_a.velanim`
(nova) and `motion_b.velanim` (ember). The blend slider crossfades the scenes
with `tl::blend_scene`; the camera eye comes from the blended Bezier path
(`bezier_paths[0]`) and the glow beacon from the blended Catmull-Rom path
(`catmull_paths[0]`); the `ignite` latch from 2.0 s drives shard glow and a
warm shade. The page renders direct to the canvas; the fragment shader applies
a Reinhard tone map, a soft gamma lift and a latch warmth mix in the same draw,
so no framebuffer post pass is used. Controls: Play/Pause, Loop, Speed and Reset on the Primer
rail, plus scrub (0 to 8 s), blend (0 to 100%), Reset latch and Bench upload.
Readouts: frame ms, fps, CPU pack+upload ms, time, instance count, live path,
state, latch state, sampled values and blend. On WebGL 2 or ANGLE the path
label says native/ANGLE instancing with VAO; without either it says fallback
draw loop, which is correct but slow at 10,000 objects. The HUD sits below the
canvas and the page fits 390 px with no horizontal overflow. `anim.html` also
has the blend slider and the new clip text while keeping its fixed-step and
count checks.

## 42.7 Harness coverage

`tools/webgl-check.mjs` v0.72 keeps the self-test and page loop, and adds:

- `motion.html` to the page loop (8 page runs: 4 pages at 1440 and 390 px).
- waits for the clip-loaded status on both anim and motion pages.
- new pure assertions `assertMotionPage`, `assertMotionMotion`,
  `assertMotionBench` and parser `parseUploadBench`, with deliberately wrong
  values in the self-test (zero timings and reversed timings rejected).
- motion play/pause/scrub checks, latch off at 1.0 s, on at 2.0 s when
  scrubbing to 5.5 s, latch staying on at 7.0 s, reset latch off, and a
  same-time latch pixel diff (reset then re-arm to 5.5 s).
- same-time blend pixel diff from 0% to 100% at 7.0 s.
- loop and speed button checks, upload bench timings and the `mo-bench-stats`
  text, plus real frame/CPU readout checks.
- anim blend checks at 0%, 50% and 100% while paused with pixel diffs and
  sampled value change.
- full-page screenshots of `anim.html` and `motion.html` at 1440 and 390 px,
  copied to `tools/screenshots/anim-{1440,390}.png` and
  `tools/screenshots/motion-{1440,390}.png`, plus the per-page canvas shots.
- `.velanim` served as `text/plain; charset=utf-8` by the local static server.

Decisions D-0139 (clip format), D-0140 (scene crossfades and event latches),
D-0141 (packed per-instance upload) and D-0142 (motion page and harness) record
the v0.72 choices.

## 42.8 Final v0.74.0 measured run

Values below come from the final `node tools/webgl-check.mjs` run in headless
Chromium with SwiftShader software rendering on one shared VM, and from
`compiler/tests/v072.test.ts` on native C and Wasm. Frame times vary between
runs on this VM; the numbers are recorded, not smoothed.

Final run values (2026-12-24, headless Chromium + SwiftShader, one VM):

- `node --test compiler/tests/*.test.ts`: 408 tests, 408 pass, 0 fail.
- Upload bench in `motion.html` (24 reps x 10,000 objects): per-object
  uniform calls 1845 ms, one packed upload 26 ms -> about 71x lower host CPU
  command time.
- `motion.html` page run: 1440 px 48 colours, 9.6% non-bg, 71.5 ms / 14 fps;
  390 px 47 colours, 14.7% non-bg, 68.2 ms / 15 fps.
- Motion pixel diffs: playing 26.33%, paused 0%, scrub 23.81%, latch same-time
  46.23%, blend same-time 28.61%. Latch: off -> on @ 2 s -> on @ 2 s after
  scrubbing to 7.0 s.
- Anim rAF cadence at 1440 px: 2,400 cubes 55.8 ms / 17.9 fps; 10,000 cubes
  184.2 ms / 5.4 fps.
- `anim.html` page run: 1440 px 29.1 ms / 34 fps, 390 px 17 ms / 59 fps.
- Fixed-step pixel identity: 0 differing pixels (80x30 ms vs 48x50 ms at 2.4 s).
- Harness self-test: deliberately wrong values -> FAIL (80/86 assertions
  failed). Harness overall: PASS on 8 page runs.
- `node scripts/check_site.mjs`: 5024 checks across 42 pages and 11 redirect
  stubs, pass. `node scripts/check_demos.mjs`: 1469 assertions, pass.

## 42.9 Honest limits after v0.72

- SwiftShader software rendering is the evidence; hardware GPU speed is still
  unmeasured. Frame cadence varies a lot between runs on this shared VM
  (for example `glfield.html` moved from about 160 ms to 276 ms between two
  consecutive runs with unchanged code).
- Packing 100,000 floats each frame costs real Wasm CPU time and the browser
  copies the list into a Float32Array before upload. The packed path removes
  per-object host calls, not rasterization cost.
- The upload bench compares host CPU work for uniform calls and one buffer
  upload to separate buffers; it does not draw during the timed passes, and it
  does not measure GPU execution.
- The WebGL 1 fallback loop submits 10,000 indexed draws per frame and sets
  uniforms per object; it is implemented and shares the packed list, but the
  harness checks the WebGL 2/ANGLE instanced path only.
- Clip parsing is strict and small: no includes, no binary form, no schema
  version beyond `velanim 1`, track names are labels only, and key times must
  be in order. Writer output is deterministic but may not keep comments or
  the exact spacing of input.
- Blending mixes samples numerically; it does not blend track structures, so
  two scenes should have the same track layout for predictable results. Lists
  blend up to the shorter length.
- One latch listens to one event name, detects events only when time moves
  forward, and is caller-owned; it is not serialized.
- The motion page renders direct to the canvas with an in-shader colour grade;
  it does not use a framebuffer post pass. The fallback path was not exercised
  in a real browser on this page.
- Context-loss restore is checked on `glfield.html` only. `anim.html` and
  `motion.html` have handlers but the harness does not fire a loss on them.
- The fixed-step pixel test uses a synthetic requestAnimationFrame queue and
  excludes the HUD; it is not an OS-level comparison of display pacing.
- 390 px layout is checked for horizontal overflow and viewed in the saved
  full-page screenshots; there is no automatic per-element overlap detector.
- Automated browser checks need Chromium system libraries outside the repo;
  other environments print SKIP instead of a silent pass.

## 42.13 v0.74 motion phone fix and honest numbers

The v0.72 motion page was about 145 ms per frame on SwiftShader at both 1440
and 390 px in steady state (the first 700 ms HUD read 59.9 ms / 17 fps and
71.4 ms / 14 fps because the old 0.88/0.12 smoothing had not converged).
v0.74 replaces the 24-vertex octahedron with a 4-vertex, 6-index billboard
diamond using a per-frame `u_right`/`u_up` camera basis, simplifies the
fragment shader, scales vertical FOV for portrait, caps the canvas backing
store with `data-max-pixels="30000"` in `web_gl_resize`, cuts the drawn count
in 20% adaptive steps from 2,400 to a floor of 800 when the smoothed frame
time stays above 16.8 ms, and speeds HUD convergence with 0.72/0.28
smoothing. The field layout and upload bench remain 10,000 shards/objects; the
HUD shows the real drawn count (`drawn / 10000 inst`). Measured after on
headless Chromium + SwiftShader: 390 px 16.67 ms / 60 fps rAF (800 drawn,
181x166 buffer), 1440 px 16.67 ms / 60 fps rAF (800 drawn, 220x136 buffer).
`tools/webgl-check.mjs` `fpsGuard` requires a real rAF average of at least 50
fps and at most 20 ms at both widths for motion and tide. The cost findings
(pack and upload about 0.6 ms; draw/raster dominates; SwiftShader per-instance
and fill cost is the unbeatable limit at 10,000 full-size shards) and all
honest limits are in chapter 44.

## 42.14 v0.75 motion: full-resolution point sprites and sharpness guard

v0.75 removes the `data-max-pixels` backing-store cap from motion and from
the runtime and replaces instanced billboard diamonds with additive point
sprites: one `gl.POINTS` vertex per shard, `gl_PointSize` from view depth,
procedural diamond glow in the fragment shader, no sort, no depth test. The
HUD shows backing-store resolution and DPR (`615x380 px @ 1x` at 1440 px,
`326x300 px @ 1x` at 390 px) next to the drawn count and frame time. The
adaptive budget starts at all 10,000 shards and cuts in 20% steps only to
6,000 (60% of capacity) when smoothed frame time stays above 18.5 ms. Measured
on headless Chromium + SwiftShader on the final harness: 390 px 16.81 ms / 59.5
fps rAF drawing 10,000 / 10,000 at 326x300; 1440 px 16.67 ms / 60.0 fps rAF
drawing 8,000 / 10,000 at 615x380. `tools/webgl-check.mjs` `fpsGuard`
requires at least 0.9x CSS and 1x DPR backing store, at least 60% of capacity
drawn, and at least 50 fps within 20 ms. See chapter 44 section 44.7 for the
rule (D-0150) and the point-sprite cost change (D-0151).

## 42.15 v0.76.0 motion: 6-float preallocated vertices and cheaper diamond

Motion keeps full-resolution additive point sprites and the 60% floor. The pack is 6 floats per shard (center xyz, size, glow, tint; stride 24), written into one preallocated list reused each frame; 11 static bases store x/z, wave sine/cosine and amplitude, base size, tint sine/cosine, glow squared and base angle sine/cosine; per-shard shape rotation and the unused X-rotation cos/sin are gone; six global trig calls per frame replace five trig calls per shard. `gl_PointSize` uses a 0.60 scale with a 24 px cap and a 0.60 base-size factor; the fragment shader is a single diamond fade `v_color * f * (0.35 + 0.65 * f)` with no discard; the vertex shader folds in colour, beacon, shade, latch warmth and glow. The HUD CPU field reports real pack plus upload time (1 to 2 ms for 10,000 shards). Adaptive cuts wait for a 120-frame warmup and 24 sustained slow frames above 18.5 ms, then cut in 20% steps to 6,000 (60%).

Final harness: motion 1440 px 16.67 ms / 60.0 fps rAF drawing 10,000 / 10,000 at 615x380 px @ 1x; motion 390 px 16.67 ms / 60.0 fps drawing 10,000 / 10,000 at 326x300 px @ 1x. See chapter 44 section 44.9 and DECISIONS D-0153.

## 42.16 v0.76.0 studio: real controls, live proof state and sharing

`demos/studio.vel` is a workbench built entirely in Velith: fixed-step 1/60 s clock over an 8 s loop, per-shard `tl::spring` cascade of up to 2,400 point-sprite shards, cubic Bezier camera path with two live keys, colour knob through the running proved fixed-point core (`tl::fixed_blend_weight` and `tl::fixed_scalar_sample`, driving palette and camera lift), glow knob, shard count and a one-shot latch at 1.8 s. The pack is the same 6-float record (stride 24) from 11 static bases with six global trig calls per frame, one packed upload and one `gl.POINTS` draw; full CSS resolution stays and the adaptive floor is 1,440 of 2,400 (60%). `docs/studio.html` exposes play/pause, speed, scrub, camera keys A and B, colour, glow and count, shows a live proof-state line and a generated proof block (own `prove stdlib/animproof.vel demos/studio.vel` capture, 28 theorems, 203 steps), and offers copy-source and open-in-playground (`?source=<base64url>&run=1`). `tools/webgl-check.mjs` drives every control and includes the studio in the 1440/390 fps guard; final harness studio 1440 px and 390 px 16.67 ms / 60 fps rAF, motion still 10,000 / 10,000 and tide 60 fps. See chapter 44 section 44.10 and D-0155 to D-0157.

## 42.17 v0.77.0 studio scenes and WebM recording

`docs/studio.html` runs three real Velith scenes selectable without reload: sunset crystal (`demos/studio.vel`), cold night rain (`demos/studio_rain.vel`) and warm ember ring (`demos/studio_ember.vel`), each compiled to its own Wasm and disposed via `program.dispose()` before switching. The Record 8 s loop control captures 240 fixed-step frames at 30 fps (clock times 0, 1/30, ... 239/30 s, two 1/60 s steps each) through `captureStream(0)`, `requestFrame()` and `MediaRecorder` into a full-resolution VP9/VP8 `.webm` download with progress, real byte size, a clean loop fade and a clear unsupported-browser error; no audio and no MP4/GIF/server encoding, and real-time MediaRecorder timestamps can stretch a stalled tab. `tools/webgl-check.mjs` records and validates the real clip (1,062,140 bytes, 240 frames, 7.98 s, 615x380, seam diff 0.12%), checks all three scenes differ at 1440 and 390 px without reload, fits the new controls at 390 px, and writes six scene screenshots plus `docs/assets/studio-sunset-loop.webm`. See chapter 44 section 44.11 and D-0158 to D-0160.

## 42.18 v0.78.0 studio share pack formats (D-0161 to D-0163)

Committed studio WebM clips use VP9 in WebM/Matroska at 615x380 (the 1440 px @ 1x backing store), 240 frames and about 8 s: sunset `docs/assets/studio-sunset-loop.webm` 1,062,140 bytes, rain `docs/assets/studio-rain-loop.webm` 1,831,181 bytes and ember `docs/assets/studio-ember-loop.webm` 791,188 bytes. Duration is measured from packet timestamps because Chromium MediaRecorder WebM files omit the Duration element. Committed GIF clips are GIF89a animated files written by the page's own encoder from 100 frames captured at 320 px wide, full aspect height (320x198), 8 cs per frame (12.5 fps), 8.00 s, infinite loop and a fixed 256-entry global palette using a 216-colour 6x6x6 RGB cube: sunset 949,059 bytes, rain 2,093,257 bytes and ember 691,538 bytes. GIF limits: fixed palette, no per-frame adaptive palette, no audio. WebM limits: no audio, real-time MediaRecorder timestamps can stretch a stalled tab. Neither format uses MP4 or server-side encoding. `scripts/studio_gallery_data.mjs` parses both formats in pure Node for the generated gallery and the failing checks in `scripts/check_studio_pack.mjs`; `tools/webgl-check.mjs` checks the real downloads and decoded frames in headless Chromium.

## 42.19 v0.79.0 adaptive GIF palettes, rain clip re-record, source panel and orbit clip (D-0166 to D-0169)

Committed studio clips are checked against a 2% seam limit (`SEAM_LIMIT = 0.02`) measured from the first frame to the frame at 7.9 s, or the last frame for a clip that ends earlier. The re-recorded rain WebM is `docs/assets/studio-rain-loop.webm` 1,663,491 bytes, VP9, 615x380, 239 frames, 7.94 s, seam 0.00% (old clip 1,831,181 bytes, 240 frames, 4.30%). The other committed WebMs: sunset 1,062,140 bytes (240 frames, 8.00 s, seam 0.12%), ember 791,188 bytes (240 frames, 8.00 s, seam 0.00%), orbit 814,360 bytes (238 frames, 7.94 s, seam 0.00%). GIF clips are GIF89a animated files, 320x198, 100 frames, 8 cs per frame (12.5 fps), 8.00 s, infinite loop. The page encoder supports two palette modes: a per-frame adaptive median-cut palette with up to 256 local colours and 100 local tables (`0x87`), and the fixed 256-entry global palette from a 216-colour 6x6x6 RGB cube kept as header fallback. The page encodes both ways, downloads the smaller file and reports both byte sizes. Fixed vs adaptive measured bytes: sunset 949,059 vs 1,649,872; rain 1,902,440 vs 3,042,936; ember 691,538 vs 1,193,096; orbit 572,586 vs 934,055. Adaptive palette error is lower or equal but all adaptive files are larger, so all four committed GIFs use the global fallback palette: 949,059 / 1,902,440 / 691,538 / 572,586 bytes (rain changed from 2,093,257 bytes). GIF limits: no audio, no MP4, no server-side encoding. WebM limits: no audio, real-time MediaRecorder timestamps can stretch a stalled tab; clips hold 238-240 frames depending on capture timing. `scripts/studio_gallery_data.mjs` parses palette modes and local tables in pure Node, and `scripts/check_studio_pack.mjs` fails on missing clips, wrong duration or frame count, bad headers, seams above 2%, or gallery values that disagree with disk (151 checks).

## 42.20 v0.80.0 studio soundtracks, MP4 recording and phone-width guard (D-0170 to D-0173)

Studio clips now carry a synthesized Opus soundtrack and can be recorded as WebM or fragmented MP4 (VP9 + Opus, brand `isom`), in addition to silent GIF export. `docs/studio-sound.js` renders 8 s stereo 48 kHz PCM per scene (peak 0.5, seam 0, fade end 7.80 s); `web::record_config`, `web::record_name` and `web::record_audio` select format and sound and report the real file name and audio state. WebM and MP4 clips for sunset, rain, ember and orbit are committed with real Opus audio (mean -17.4 to -15.9 dB, peak -6.0 to -5.8 dB), verified by pure Node parsers plus ffmpeg `volumedetect` and checked by `scripts/check_studio_pack.mjs` (211 checks). Full numbers, parsers and limits are in spec 44.14. Section 44.14 also records the browser phone-width guard: the harness opens all 56 docs pages at 390 and 320 px and requires no horizontal page overflow; `docs/design-system.html` wraps Primer labels on small screens.
