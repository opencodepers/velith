# 41. Timeline animation in the standard library (v0.70.0)

Status: accepted. Decisions D-0133 and D-0134. Introduced in v0.70.0.

v0.70.0 adds `stdlib/timeline.vel`, a typed animation module written in pure
Velith, and `demos/anim.vel` -> `docs/anim.html`, a real WebGL scene driven by
it. The module works on the native C backend and the Wasm backend. There are no
external libraries and no JavaScript animation code.

## 41.1 Easing curves as first-class values

`Easing` is an enum with six variants. Pass a value to any track constructor.

| Variant | Formula for t in [0, 1] | Known points |
| --- | --- | --- |
| `Easing::Linear` | `t` | 0.25 -> 0.25, 0.5 -> 0.5, 0.75 -> 0.75 |
| `Easing::EaseIn` | `t*t` | 0.25 -> 0.0625, 0.5 -> 0.25, 0.75 -> 0.5625 |
| `Easing::EaseOut` | `1-(1-t)^2` | 0.25 -> 0.4375, 0.5 -> 0.75, 0.75 -> 0.9375 |
| `Easing::EaseInOut` | `2t^2` below 0.5, else `1-(-2t+2)^2/2` | 0.25 -> 0.125, 0.5 -> 0.5, 0.75 -> 0.875 |
| `Easing::Cubic` | `t^3` | 0.25 -> 0.015625, 0.5 -> 0.125, 0.75 -> 0.421875 |
| `Easing::Spring` | ease-out back: `1 + 2.70158*u^3 + 1.70158*u^2`, `u = t-1` | 0.25 -> 0.81741, 0.5 -> 1.0876975, 0.75 -> 1.0641366 |

`ease(kind, t)` clamps t to [0, 1] before evaluating. Every curve starts at 0
and ends at 1. `Easing::Spring` overshoots above 1 around the middle and settles
back to 1.

## 41.2 Keys, tracks and loop modes

Times are seconds. Keys in one track must be in non-decreasing time order.

- `Keyframe { time: Float, value: Float }` with `key(time, value)`.
- `Vec3Keyframe { time: Float, value: Vec3 }` with `vec3_key(time, value)`.
- `ListKeyframe { time: Float, value: List<Float> }` with `list_key(time, value)`.
- `ScalarTrack { keys, easing, loop_mode }` with `scalar_track(keys, easing, loop_mode)`.
- `Vec3Track` and `ListTrack` with `vec3_track` and `list_track`.
- `LoopMode` is `Once`, `Loop` or `PingPong`.

`sample_track(track, t)`, `sample_vec3_track(track, t)` and
`sample_list_track(track, t)` sample one track. `Once` clamps time to the first
and last key. `Loop` wraps time modulo the track duration. `PingPong` reflects
time at both ends with period `2 * duration`. Time before the first key in a
`Loop` or `PingPong` track wraps too; a `Once` track clamps.

Within a segment the segment position `u = (t - t0) / (t1 - t0)` runs through
the track easing and the result is linearly interpolated between the two key
values. A sample at a keyframe time returns that keyframe value exactly. A
sample outside the first/last key on a `Once` track returns the nearest key
value. A track with no keys samples to 0 (or an empty list). Lists interpolate
component by component up to the shorter input length, and results are new
lists, not aliases of key values.

## 41.3 Whole-scene sampling

`Scene { scalar_tracks: List<ScalarTrack>, vector_tracks: List<Vec3Track>, list_tracks: List<ListTrack> }`
is built by `scene(scalars, vectors, lists)`; `empty_scene()` builds an empty
scene. `sample_scene(scene, t) -> SceneSample` returns
`SceneSample { scalars: List<Float>, vectors: List<Vec3>, lists: List<List<Float>> }`
with results in track order. The whole scene is sampled at one time t.

## 41.4 Global clock

`Clock { time: Float, delta: Float, speed: Float, paused: Bool, looping: Bool }`.

- `clock_new(speed, looping) -> Clock` starts at time 0, playing.
- `clock_advance(clock, delta_seconds) -> Clock` adds `delta_seconds * speed`
  to `time` and stores the scaled step in `delta`. A paused clock keeps its
  time and reports delta 0. Speed may be negative.
- `clock_pause`, `clock_resume`, `clock_toggle`, `clock_seek`, `clock_set_speed`
  and `clock_set_loop` return a new clock value.
- `clock_time_at(clock, duration)` wraps `time` into [0, duration) when the
  clock loops and returns `time` unchanged otherwise.

The clock and tracks are independent: a caller chooses `Loop`/`PingPong` on
tracks and decides whether to wrap clock time. The demo builds a looping scene
and a once-only scene and picks one from the clock's `looping` flag.

## 41.5 Demo: demos/anim.vel -> docs/anim.html

`demos/anim.vel` builds 2,400 instanced lit cubes on a 60x40 grid, cube and
post shaders, a 320x240 framebuffer target and a post pass, then draws them
through the v0.69 WebGL path (WebGL 2 native instancing or ANGLE instancing
with VAOs, or a 2,400-draw fallback loop; direct draw if the framebuffer is
incomplete). The scene has six scalar tracks (wave EaseInOut, twist Cubic,
breath Spring, hue Linear, pulse EaseIn, lift EaseOut PingPong), one vec3 track
for the light and one list track for the six-value palette. Every track is
sampled by `tl::sample_scene` at the clock time, and the sampled values are
uniforms and readouts; nothing in the shader advances on its own when the clock
is paused.

The page keeps the Primer rail and tokens: Play/Pause, Loop on/off, Speed
(0.25x, 0.5x, 1x, 2x), Reset, a scrub range from 0 to 6.4 s in 0.01 s steps and
a readout of sampled track values. The HUD shows smoothed real frame time in ms,
fps, clock time, `2400 inst`, the live instancing path and clock state. At
390 px the page has no horizontal overflow.

## 41.6 Tests and real-browser proof

`compiler/tests/v070.test.ts` runs one timeline program on both the native C
backend and Wasm and asserts they agree. It checks exact easing values at known
points, clamping outside the key range on scalar, vec3 and list tracks, exact
hits on keyframe times, easing passed to a track, loop wrap and ping-pong
reflection, clock advance/pause/seek/speed/wrap and whole-scene sampling. It
also checks the demo source/page, the harness hooks and docs.

`tools/webgl-check.mjs` loads `anim.html` at 1440 and 390 px, checks real
rendered pixels, the 2,400 instance readout, live path, real ms/fps, sampled
track values and no overflow/errors, and saves screenshots (`tools/screenshots/anim-1440.png` and `tools/screenshots/anim-390.png` are kept in the repo). It then:
pauses the clock and compares two frames after 650 ms (must have zero differing
pixels and the same time); lets the clock play and compares frames at two
different times (pixels must differ and time must advance); scrubs the paused
clock to 1.0 s and 4.5 s (pixels and sampled values must change, clock must stay
paused); toggles Loop and Speed and checks the on-screen text. The self-test
feeds deliberately wrong animation values through the same assertion function
and must report FAIL.

Measured on the test VM (headless Chromium, SwiftShader software rendering,
one 1440x900 run, final v0.70.0 build): anim at 1440 px PASS 197 colours, 56.7%
non-background, 30.6 ms, 33 fps; at 390 px PASS 178 colours, 64.2%
non-background, 24.9 ms, 40 fps; playing diff 51.64% of scene pixels between
0.75 s and 1.88 s; paused diff 0 pixels at 2.6 s over 650 ms; scrub diff 52.98%
between 1 s and 4.5 s. The harness self-test reported FAIL with 38 of 41
assertions failed on deliberately wrong values.
These are software-rendered frame times on one machine, not hardware GPU speed.
Repeat runs give different ms/fps values.

## 41.7 Honest limits

- Browser frame times are software rendering (SwiftShader) on one VM, not a
  hardware GPU measurement.
- The browser harness compares the scene area above the HUD overlay; HUD frame
  time text is excluded from pixel equality checks.
- Easing is closed-form, not a physical spring solver; `Spring` is an ease-out
  back overshoot with a fixed constant.
- Interpolation is linear in key values after easing; there is no cubic spline
  or bezier-handle interpolation.
- Keys must be sorted; the module does not sort them and does not reject
  unsorted keys.
- Lists interpolate only up to the shorter list; there is no error on length
  mismatch.
- Times are `Float` seconds; there is no wall-clock integration, dropped-frame
  compensation or fixed-step accumulator.
- `clock_advance` is pure and returns a new clock; callers store the result.
- The demo's fallback draw loop submits 2,400 indexed draws per frame and is
  slow; the normal path is one instanced draw.
- Context loss/restore uses the browser `WEBGL_lose_context` extension in the
  harness; a physical GPU reset is not tested.
- Automated checks use locally supplied Chromium system libraries outside the
  repo; other environments may print SKIP.

## 41.8 v0.71 additions: splines, handles, fixed step, composition, events, reverse/speed and batch

`stdlib/timeline.vel` keeps every v0.70 type and function working and adds:

Decisions D-0135, D-0136, D-0137 and D-0138 record the v0.71 choices, with limits in section 41.10.

- **Per-key cubic-bezier handles.** `HandleKey { time, value, out_x, out_y, in_x, in_y }`, `handle_key(time, value, out_x, out_y, in_x, in_y) -> HandleKey`, `HandleTrack { keys, loop_mode }`, `handle_track(keys, loop_mode)`. Between key A and key B the segment progress `u` maps through `cubic_bezier_ease(A.out_x, A.out_y, B.in_x, B.in_y, u)` and the value is `A.value + (B.value - A.value) * eased`. `cubic_bezier_ease(x1, y1, x2, y2, u)` clamps x handles and u to [0, 1], solves x(s) = u with 40 fixed bisection steps, then returns y(s); y handles may overshoot. Handles are scalar only; vec3 and list tracks keep the six `Easing` curves.
- **Cubic Bezier spline tracks with per-track control points.** `BezierTrack { times, points, loop_mode }` is scalar and `BezierPathTrack { times, points, loop_mode }` is vec3. `points` holds 4 control points per segment; `times` holds one boundary time per segment end plus the start (`len(points)/4 + 1`). `bezier_eval` and `bezier_vec3_eval` evaluate the cubic Bernstein form at `u`; `sample_bezier_track` and `sample_bezier_path_track` clamp or loop by `LoopMode`. Segment starts are not forced equal to the previous segment end; set both equal for a continuous path. The demo sets a closed camera path on the track.
- **Catmull-Rom spline tracks with per-track points.** `CatmullRomTrack` is scalar and `CatmullRomPathTrack` is vec3. `catmull_scalar_eval` and `catmull_vec3_eval` use the uniform Catmull-Rom basis (tension 0.5) with end points duplicated. `sample_catmull_rom_track` and `sample_catmull_rom_path_track` pass through every point at its time. Loop mode wraps time but does not wrap points across the seam; repeat the first point at the end for a closed loop.
- **`scene_ext`** builds a `Scene` with handle tracks, scalar and vec3 Bezier tracks, and scalar and vec3 Catmull-Rom tracks. `sample_scene` returns `SceneSample` with the original `scalars`, `vectors`, `lists` plus `handles`, `bezier_scalars`, `bezier_paths`, `catmull_scalars` and `catmull_paths`.
- **Fixed-step clock.** `FixedClock { step, time, accumulator, steps, total_steps }`; `fixed_clock_new(step)` (defaults to 1/60 s for step <= 0); `fixed_clock_advance(clock, delta_s)` takes `floor((accumulator + delta_s + 1e-7) / step)` whole steps, keeps the rest in `accumulator`, sets `steps` to this call's count, adds `total_steps`, and sets `time = total_steps * step`. `fixed_clock_steps(clock, delta_s)` reports the count without changing the clock; `fixed_clock_seek(clock, t)` snaps to the nearest step; `fixed_clock_time_at(clock, duration, looping)` wraps for display. Negative deltas are ignored. Same total elapsed time gives the same `total_steps`, time and samples under different frame delta splits.
- **Composition.** `ScenePart { scene, delay, duration }`, `part(scene, delay, duration)`. `Sequence { parts }` plays parts one after another: each part waits its own `delay`, then runs for `duration`; `sequence_duration` is the sum of delays and durations; `sample_sequence(seq, t)` returns one `SceneSample` per part at local time clamped to [0, duration]. `Group { parts }` plays parts in parallel: local time is `t - delay` clamped; `group_duration` is the largest delay + duration; `sample_group(grp, t)` returns one sample per part. There is no crossfade between parts.
- **Named events.** `TimelineEvent { name, time }`, `event(time, name)`. `events_at(events, t)` returns names within 1e-6 s. `events_between(events, from, to)` fires events crossed forward (`from < time <= to`, input order) or in reverse (`to <= time < from`, reversed list order); equal times return nothing, so a paused clock never repeats an event. `event_strength(events, t, decay)` returns the strongest linear envelope in [0, 1] for events in [t - decay, t], independent of frame deltas.
- **Reverse and speed.** `playback_time(t, duration, speed, reverse)` maps raw time: `u = t * speed`, then `u = duration - u` when reverse is true. `ScenePlayer { scene, duration, speed, reverse, looping }` with `scene_player`, `player_set_speed`, `player_set_reverse`, `player_toggle_reverse`, `player_set_loop`, `player_time` and `sample_player` samples a whole scene with speed, reverse and loop/clamp. `sample_sequence_dir(seq, t, speed, reverse)` and `sample_group_dir(grp, t, speed, reverse)` do the same for compositions.
- **Batched sampling.** `batch_times(base, offsets, out)` appends `base + offsets[i]`. `sample_track_batch(track, times, out)` reads keys, easing, base time, last time, span and loop mode once, then appends one scalar sample per time in input order; `sample_track_batch_new` returns a new list. It matches `sample_track` for every sample (unit test: 600 phase-shifted times, max difference 0).

## 41.9 Demo and harness in v0.71

`demos/anim.vel` -> `docs/demos/anim.wasm` -> `docs/anim.html` now has:

- scalar tracks using all six original easings, a vec3 light track, a list palette track and a `HandleTrack`;
- a 4-segment closed cubic Bezier camera path (`BezierPathTrack`) and a 5-point Catmull-Rom beacon path (`CatmullRomPathTrack`) whose sampled point drives a glow in the cube shader;
- a two-part `Sequence`: part one runs 0..1 s, part two waits a 0.8 s delay and runs 1.2 s (so the accent plays from 1.8 s to 3.0 s);
- named events `burst` at 1.8 s, `sweep` at 4.2 s and `pulse` at 5.6 s; `events_between` updates the on-screen event readout and `event_strength` drives a visible flash in the shader;
- a **Fixed step** button that switches between frame delta time and deterministic 1/60 s fixed steps;
- a **Count** button that switches between 2,400 cubes (60x40 grid, 0.31 spacing) and 10,000 cubes (100x100 grid, 0.185 spacing); every frame calls `batch_times` and `sample_track_batch` once for the current count, uploads the resulting wave values as the `a_wave` per-instance attribute and draws one instanced call;
- Play/Pause, Loop, Speed, Reset, scrub, sampled values (including `seq` and `handle`), mode readout, event readout, ms/fps readout, Primer rail and 390 px support. The HUD sits below the canvas in a static row, so HUD text covers no part of the scene at any width.

`tools/webgl-check.mjs` v0.71 keeps the v0.70 checks and adds: fixed-step button on/off text, mode text and `aria-pressed`; the `sweep` event readout and a pixel change after scrubbing to 4.2 s; count switch to 10,000 and back with canvas metrics at each count; real requestAnimationFrame cadence measured for 2.5 s at both counts; and a dedicated fixed-step test. It loads `anim.html` in a fresh page with a manual `requestAnimationFrame` queue and delivers either 80 frames x 30 ms or 48 frames x 50 ms (both 2.4 s elapsed = 144 fixed steps) from reset, pauses at 2.4 s, and compares the scene pixels. Both runs must report `fixed 1/60`, time `2.4 s`, state `paused 1x loop on`, different frame counts/deltas, and 0 differing pixels. The harness self-test feeds deliberately wrong fixed-step values through the same assertion function and requires FAIL.

Final v0.71.0 measured run (headless Chromium, SwiftShader software rendering, one VM):

- `anim.html` @ 1440 px: PASS, 209 colours, 56.6% non-background, 30 ms, 33 fps.
- `anim.html` @ 390 px: PASS, 206 colours, 61.7% non-background, 24.8 ms, 40 fps.
- Playing diff 50.38% of scene pixels between 0.7 s and 2.34 s; paused diff 0 pixels at 3.31 s over 650 ms; scrub diff 53.66% between 1.0 s and 4.5 s; sampled values changed and the clock stayed paused.
- Count 2,400 @ 1440 px: HUD 40 ms / 25 fps; rAF average over 2.5 s 40.2 ms / 24.9 fps (63 frames); 146 colours, 61.9% non-background.
- Count 10,000 @ 1440 px: HUD 114.2 ms / 9 fps; rAF average over 2.5 s 115.3 ms / 8.7 fps (22 frames); 140 colours, 70.3% non-background.
- Fixed step: 30 ms x 80 frames vs 50 ms x 48 frames both at 2.4 s paused; 0 differing pixels of 168,510; compared frame has 190 colours and 28.1% non-background.
- Event control: `sweep` readout appeared after scrubbing to 4.2 s; fixed-step and count buttons passed their checks.
- Self-test: FAIL (46 of 49 assertions failed on deliberately wrong values).
- `glfield.html` @ 1440: PASS, 282 colours, 91.9% non-bg, 167.1 ms, 6 fps; @ 390: PASS, 279 colours, 91.6% non-bg, 91.3 ms, 11 fps. `gl.html` @ 1440: PASS, 68 colours, 23.5% non-bg, 17 ms, 59 fps; @ 390: PASS, 80 colours, 35.4% non-bg, 17 ms, 59 fps. Context loss/restore: PASS. VAO bench @ 1440: off 47 ms, on 19 ms (2.47x).

Timeline sampling benchmark (`node scripts/bench_timeline.mjs --runs 5`):

- Source `benchmarks/timeline.vel`: one scalar track with Cubic easing and loop mode over 12,000 phase-shifted instance times, 40 repetitions = 480,000 samples per path; both paths compute the same checksum sum.
- Native C, median of 5 runs: per-object `sample_track` 60 ms (runs 60, 62, 60, 60, 96 ms), batched `sample_track_batch` 33 ms (runs 33, 33, 33, 34, 34 ms) -> 1.82x faster batched, about 8,000 vs 14,545 samples/ms.
- Wasm, one run in Node's WebAssembly engine: per-object 141 ms, batched 77 ms -> 1.83x, about 3,404 vs 6,234 samples/ms.
- The benchmark measures sampling only; it excludes GPU buffer upload and rendering. Numbers vary between runs and machines.

## 41.10 Honest limits after v0.71

- Browser frame times are SwiftShader software rendering on one VM, not hardware GPU speed. Hardware GPU speed is still unmeasured.
- On SwiftShader, 10,000 cubes are much slower than 2,400 (about 8.7 vs 24.9 rAF fps at 1440 px); 10,000 stays a selectable count. Real GPU and phone performance are unmeasured.
- The fixed-step pixel test supplies 30 ms and 50 ms frame timestamps through a manual requestAnimationFrame queue in the harness; it is not an OS-level comparison of different display pacing. It compares the top 72% of the canvas, excluding the HUD.
- Fixed-step determinism assumes the same total elapsed time within the 1e-7 accumulator tolerance; there is no maximum-steps-per-frame cap, so a very large delta takes very many steps.
- Cubic Bezier tracks use exactly 4 control points per segment and times for segment boundaries; adjacent segments are not forced continuous. Catmull-Rom is uniform Catmull-Rom (fixed 0.5 basis), and loop mode does not wrap points across the seam.
- Per-key cubic-bezier handles are scalar only; the solver uses 40 bisection steps (deterministic, approximate). Vec3 and list tracks use the original six easing curves.
- Sequences and groups clamp local time to [0, duration] and do not crossfade between parts; negative durations are treated as 0.
- `events_between` reverse firing order follows reversed event-list order, not sorted event times; event time comparisons use a 1e-7 s tolerance. The module's `event_strength` is a time envelope, not a stateful latch; the demo wraps time each loop, so events repeat at their timeline positions.
- `sample_track_batch` is scalar-track only and appends to `out`; it reduces repeated per-sample track setup but still examines keys per sample. The benchmark measures sampling only (no upload or draw).
- The demo changes the instance list and uploads the batch values on count switches; the WebGL 1 fallback draw loop submits 2,400 or 10,000 indexed draws per frame and is slow. The checked path is WebGL 2 native instancing + VAO; the fallback loop was not exercised in a real browser.
- Context loss/restore is checked on `glfield.html` only, with `WEBGL_lose_context`; `anim.html` has handlers but the harness does not fire a loss on it. Physical GPU resets are not tested.
- The event readout and frame change are checked in the browser; the isolated effect of a single flash is covered by unit tests of `event_strength`, not by an isolated pixel diff.
- The 390 px layout is checked for horizontal overflow programmatically and viewed in the saved full-page screenshot; there is no automatic per-element overlap detector. The animation HUD is moved below the canvas in CSS so it cannot cover the scene.
- Automated browser checks need Chromium system libraries supplied outside the repo; other environments may print SKIP.

## 41.11 v0.72 additions: clips, crossfades, latches and packed uploads

v0.72 keeps every v0.70 and v0.71 API in this chapter and adds:

- **Clip files and `std::clip`:** `stdlib/clip.vel` parses and writes the
  `velanim 1` text format described in chapter 42. `clip::parse_clip(text) ->
  Result<Clip, String>`, `clip::write_clip(clip) -> String`,
  `clip::parse_error(text) -> String` and `clip::empty_clip()` are pure Velith
  and run on C and Wasm. A `Clip` holds `name`, `duration`, `scene`, `events`
  and ordered name lists. `demos/anim.vel` loads `clips/grid.velanim` and
  `clips/bloom.velanim` at runtime with `web::fetch` and starts the clock only
  after both parse. Four clips live in `docs/clips/`; round-trip and bad-input
  tests are in `compiler/tests/v072.test.ts`.
- **Scene crossfades:** `tl::blend_float(a, b, w)`, `tl::blend_vec3(a, b, w)`,
  `tl::blend_samples(a, b, w)` and `tl::blend_scene(a, b, t, w)` mix two
  scenes by weight. Weight clamps to [0, 1]; 0 returns scene a, 1 returns
  scene b, 0.5 mixes them, and lists mix up to the shorter length. Tests check
  0, 0.5 and 1 plus clamp at -2 and 3. `anim.html` has the `an-blend` slider
  from grid to bloom; `motion.html` has `mo-blend` from nova to ember.
- **Stateful event latches:** `EventLatch {name, on, fired_at, fires}` with
  `tl::latch`, `latch_is_on`, `latch_reset`, `latch_set`,
  `latch_update_event(l, events, from, to)` and `latch_update_loop(l, events,
  from, to, looping, duration)`. The latch turns on once at the named event,
  records `fired_at`, stays on for later frames, ignores equal or backward
  time, and the loop helper scans the seam when time wraps. The motion demo
  uses `tl::latch_update_loop` on the `ignite` event at 2.0 s to keep the core
  lit until reset.
- **Packed per-instance transforms:** both animation demos pack 10 floats per
  instance in Velith (center xyz, Y and X rotation cos/sin, size, glow,
  tint/seed) and upload the whole buffer with one `web::gl_upload_floats` call
  per frame. The instanced vertex shader reads `a_center`, `a_rot` (vec4) and
  `a_shape`/`a_meta` (vec3) with divisor 1; the fallback loop sets matching
  uniforms from the same packed list. The old per-instance wave attribute and
  the per-object uniform upload path are gone.

## 41.12 Honest limits after v0.72

- SwiftShader software rendering on one VM is the browser evidence. Hardware
  GPU speed is still unmeasured, and frame cadence on this shared VM varies
  between runs. On SwiftShader the raster work is the full-frame wall: packed
  uploads remove per-object host calls, not fragment cost.
- The upload bench (`mo-bench`) times 24 passes of 4 uniform calls per object
  for 10,000 objects against 24 passes of one packed upload to a separate
  buffer. It measures host CPU command time without drawing and does not
  measure GPU execution.
- Packing 100,000 floats on the Wasm CPU every frame costs real CPU time, and
  the page converts the list to a Float32Array before upload.
- The WebGL 1 fallback draw loop submits one indexed draw and several uniform
  calls per object; it shares the packed list but is slow at 10,000 objects
  and is not exercised in a real browser.
- Clips are strict `velanim 1` text: no includes, no binary form, track names
  are labels only, key times must be in order, and writing does not preserve
  comments or exact input spacing.
- Blending mixes samples numerically, not track structures; lists blend up to
  the shorter length. A latch listens to one event name, moves forward only
  and is caller-owned.
- Context loss/restore is checked on `glfield.html` only; `anim.html` and
  `motion.html` have handlers but the harness does not fire a loss on them.
- The fixed-step pixel test uses a synthetic requestAnimationFrame queue and
  excludes the HUD. The 390 px layout is checked for horizontal overflow and
  viewed in saved full-page screenshots; there is no automatic per-element
  overlap detector.
- Automated browser checks need Chromium system libraries supplied outside the
  repo; other environments print SKIP.
