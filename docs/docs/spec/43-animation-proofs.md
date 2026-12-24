# 43. Animation proofs in Velith (v0.74.0)

Status: **Implemented** in v0.74.0 (D-0143 to D-0146). Tests:
`compiler/tests/v073.test.ts` (5 Node tests).

This chapter records the v0.73 proof checker work on animation: the integer
models in `stdlib/animproof.vel`, the 23 new kernel-checked theorems, the
example under `examples/animproof.vel`, the generated proof data behind the
"What is proven here" blocks on `anim.html` and `motion.html`, and the honest
line between machine-checked promises and runtime tests.

## 43.1 What is promised and where it is checked

`stdlib/animproof.vel` mirrors `stdlib/timeline.vel` and the animation demos
with nine real Velith spec functions over non-negative `Int` values:

- `anim_clock_step(time, delta) = time + delta`
- `anim_fixed_time(steps, duration_steps)` = the smaller of the two (whole steps)
- `anim_scalar_sample(lo, span, weight, scale)` = `lo * scale + span * weight`
  (a scaled numerator; the value is numerator / scale)
- `anim_spring_sample(lo, span, t, end, scale, coeff)` =
  `lo * scale + span * (scale + (t - end) * (t - end) * coeff)`
- `anim_blend_weight(raw, scale)` clamps `raw` to `0..scale`
- `anim_latch_state(on, hit)` returns 1 once on or hit, otherwise 0
- `anim_latch_fires(on, fires, hit)` adds 1 only from off with hit 1
- `anim_fixed_count(delta, step)` = `delta / step` for positive `step`
- `anim_fixed_split_count(d1, d2, step)` carries the remainder across one split

The kernel proves statements about these names by their kernel definitions.
The proof universe stays `Nat` and `List<Nat>`; no new proof rule was added.

| Promise | Theorems in `stdlib/animproof.vel` | Steps |
| --- | --- | --- |
| Clock time never goes backwards | `clock_never_backwards` | 7 |
| Fixed-step time never exceeds clip duration (whole-step model) | `clock_fixed_within_duration`, `clock_fixed_concrete` | 14 |
| Non-overshooting scalar stays in key min/max | `scalar_lower_bound`, `scalar_upper_bound`, `scalar_concrete` | 22 |
| Spring at the end of its key range lands on the key value | `spring_lands_on_key`, `spring_concrete_end` | 3 |
| Blend weight stays in 0..1 | `min_le_right`, `blend_weight_within_range`, `blend_weight_concrete` | 21 |
| Latch fires at most once and stays on | `latch_stays_on`, `latch_state_cases`, `latch_fires_at_most_once`, `latch_fires_concrete` | 16 |
| Same elapsed time gives same sample count at a split | `samples_split_concrete`, `samples_split_order`, `samples_split_grouping` | 16 |

The remaining steps are five local arithmetic helper lemmas:
`anim_add_zero_right` (5), `anim_add_succ_right` (8), `anim_add_comm` (13),
`anim_add_assoc` (9) and `anim_mul_distrib` (35). They keep
`stdlib/animproof.vel` self-contained so `velith explain stdlib/animproof.vel`
works on that file alone. In total the file checks **23 theorems, 169 steps**.

The existing maths library is untouched: `stdlib/mathproof.vel` checks 16
theorems and 167 steps; `demos/mathx.vel` checks 2 theorems and 13 steps. A
combined run of all four proof files checks **44 theorems, 360 steps**:
mathproof 16/167, animproof 23/169, mathx 2/13, example 3/11.

## 43.2 What the proofs do and do not cover

The promises are stated over the **Nat integer models** above, plus concrete
cases checked by reduction and range-checked cases:

- Clock: the raw step advances by a non-negative Nat delta; the fixed-step
  model caps the step count at the duration in whole steps
  (`min(steps, duration_steps)`). Negative Float deltas, Float rounding and
  looping wrap in `fixed_clock_time_at` are not proved.
- Scalar bounds: the scaled numerator lies between `lo * scale` and
  `lo * scale + span * scale` when the weight is in range, encoded by the
  range check `scale = weight + slack`. Only non-overshooting weights are in
  this model; the overshooting Spring curve is not claimed to stay in range.
- Spring end: the integer displacement term `d * d * coeff` is zero at
  `t = end = scale`, so the sample lands on the end key
  `lo * scale + span * scale`. The exact Float spring polynomial shape is
  only tested.
- Blend: `min(raw, scale)` is proved to be at most `scale`, and 0 is a lower
  bound for every Nat. Negative inputs and compiled Float `clamp_time` are
  outside the Nat universe or only tested.
- Latch: states 0/1 and a fire counter are proved to stay on, only increment
  from off with hit 1 and remain unchanged on later hits. Scanning real event
  lists and loop seams is only tested.
- Sample count: whole-step splits are proved independent of order and
  grouping; five concrete fractional splits of 10 ticks at step 4 are proved
  equal to 2. Arbitrary fractional splits at every step size are only tested.

This is the same honest proven vs only-tested split that the demo pages show:
proven means checked by `velith prove` over these models; compiled Float
timeline code, WebGL pixels, negative values and overflow are only tested.

## 43.3 Kernel changes

`stdlib/proof.vel` grows from 2220 to **2347 formatted lines** (127 lines).
The only additions are:

- three Nat value functions `min`, `sub` (truncated subtraction) and `div`,
  with their type checks in `ty_of` and reductions in `norm_term`;
- `add(x, 0) -> x`, `mul(x, 0) -> 0`, `min(x, x) -> x`, `sub(x, x) -> 0`
  simplifications.

There are no new rules, no tactics and no automation. The trusted base still
includes the Velith compiler, the Wasm runtime and the TypeScript loader.

## 43.4 Commands and example

```sh
# Check the animation library alone (23 theorems, 169 steps)
node compiler/src/cli.ts prove stdlib/animproof.vel

# Run the self-contained example from the repository root (3 theorems, 11 steps)
node compiler/src/cli.ts prove examples/animproof.vel

# Check the whole proof library and example (44 theorems, 360 steps)
node compiler/src/cli.ts prove stdlib/mathproof.vel stdlib/animproof.vel demos/mathx.vel examples/animproof.vel

# Re-check generated explanations
node compiler/src/cli.ts explain --check stdlib/mathproof.vel stdlib/animproof.vel demos/mathx.vel examples/animproof.vel
```

`compiler/package.json` `npm run prove` and `npm run explain` include all four
files. Explanations committed next to the sources:
`stdlib/animproof.explain.txt` (256 claims, 23 theorems) and
`examples/animproof.explain.txt` (26 claims, 3 theorems).

## 43.5 Generated demo blocks and checker data

`scripts/build_proof_data.mjs` runs `velith prove --json` over the four proof
files and a second real `velith prove` run over
`stdlib/animproof.vel examples/animproof.vel`. It writes
`docs/proof-data.js` with the checker's theorem records, real step counts,
totals, the real terminal capture lines and the promise-to-theorem mapping. If
a named theorem is missing or the checker exits non-zero, the script fails
instead of emitting "proven". The tested-only list names the test sources and
the script checks those files exist.

`docs/proof-render.js` renders that data into the `data-proof-block` mount on
`docs/anim.html` and `docs/motion.html`. Each block names every promise, marks
it **proven** only when the checker data contains its theorems, states the
scope in plain text, lists what is only tested and carries a collapsible
terminal capture of the real animation `velith prove` output. `docs/proofs.html`
also contains the promise table, the real terminal capture and the proven vs
only-tested statement, with the kernel line count updated.

`compiler/tests/v073.test.ts` checks that the generated data agrees with a
fresh `provePaths` run and that every proven promise's theorem is in checker
output.

## 43.6 Runtime bridge (testing, not proof)

`compiler/tests/v073.test.ts` compiles a Velith bridge importing
`std::animproof` and `std::timeline` to native C and Wasm, runs 300 random
samples on both back ends and checks:

- the nine `animproof` model functions against independent reference checks
  (monotonic clock, capped time, scalar bounds, spring end, clamp range, latch
  state/fire rules, split count and remainder);
- real `std::timeline` functions on the same samples: clock advance
  monotonicity, negative fixed delta ignored, `clamp_time` range, `spring(1.0)`
  near 1, `sample_scalar_keys` inside key values for Linear, EaseIn, EaseOut,
  EaseInOut and Cubic, and an event latch firing once and staying on.

Both back ends must print `bridge ok`, `0` failures, `300` samples. This is
testing, not proof, and does not verify the compiler, runtime, Float rounding
or hardware.

## 43.7 Honest limits

- The proofs are over Nat integer models, not over compiled Float animation.
- The general arbitrary fractional delta split is tested, not proved; only
  whole-step order/grouping and five concrete fractional splits are proved.
- Latch event scans, loop seams, WebGL pixels, real-browser frame timing,
  negative Int inputs and overflow are outside the proved claims.
- The kernel is trusted; it is not formally verified and grew to 2347 lines.
- Proof blocks do not change code generation; the C/Wasm back ends ignore them.

## 43.8 v0.74 update: running fixed-point core

The v0.73 theorems remain checked unchanged. v0.74 adds five theorems about
the running integer functions `fixed_scalar_num` and `fixed_weight` in
`stdlib/animproof.vel` (**28 theorems, 203 steps**; combined with the original
maths library and example **49 theorems, 394 steps**; library + example
capture **31 theorems, 214 steps**). The Float wrappers in `std::timeline`
(`fixed_scalar_sample`, `fixed_blend_weight`) are called by the real
`motion.vel` and `tide.vel` demos. Proven: Nat input bounds and clamp range
for the integer core. Only tested: Float conversion/division rounding,
negative inputs, Int overflow, WebGL pixels, loop seams and arbitrary
fractional splits. `stdlib/animproof.explain.txt` now has 309 claims.
Details and the Ember tide demo are in chapter 44.
