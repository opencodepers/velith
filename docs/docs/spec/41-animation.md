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
