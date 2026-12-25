import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { runVelith, runVelithWasm } from "./helpers.ts";

const read = (p: string) => readFileSync(new URL(`../../${p}`, import.meta.url), "utf8");

const PROGRAM = `import std::math as math
import std::mat4 as m
import std::timeline as tl

fn r(x: Float) -> Float {
    return math::round(x * 1000000.0) / 1000000.0
}

fn show(name: String, v: Float) {
    print(name + "=" + str(r(v)))
}

fn showi(name: String, v: Int) {
    print(name + "=" + str(v))
}

fn show3(name: String, v: m::Vec3) {
    print(name + "=" + str(r(v.x)) + "," + str(r(v.y)) + "," + str(r(v.z)))
}

fn join_names(names: List<String>) -> String {
    var text = ""
    var i = 0
    while i < len(names) {
        if i > 0 {
            text = text + "|"
        }
        text = text + names[i]
        i = i + 1
    }
    return text
}

fn main() {
    // Existing easings are unchanged.
    show("old.linear.5", tl::ease(tl::Easing::Linear, 0.5))
    show("old.easein.5", tl::ease(tl::Easing::EaseIn, 0.5))
    show("old.easeout.5", tl::ease(tl::Easing::EaseOut, 0.5))
    show("old.easeinout.5", tl::ease(tl::Easing::EaseInOut, 0.5))
    show("old.cubic.5", tl::ease(tl::Easing::Cubic, 0.5))
    show("old.spring.5", tl::ease(tl::Easing::Spring, 0.5))

    // Per-key cubic-bezier handles map to a cubic-bezier easing.
    show("ease.linear.25", tl::cubic_bezier_ease(0.0, 0.0, 1.0, 1.0, 0.25))
    show("ease.linear.5", tl::cubic_bezier_ease(0.0, 0.0, 1.0, 1.0, 0.5))
    show("ease.css.5", tl::cubic_bezier_ease(0.25, 0.1, 0.25, 1.0, 0.5))
    show("ease.inout.25", tl::cubic_bezier_ease(0.42, 0.0, 0.58, 1.0, 0.25))
    show("ease.inout.5", tl::cubic_bezier_ease(0.42, 0.0, 0.58, 1.0, 0.5))
    show("ease.inout.75", tl::cubic_bezier_ease(0.42, 0.0, 0.58, 1.0, 0.75))
    show("ease.clamp.low", tl::cubic_bezier_ease(0.42, 0.0, 0.58, 1.0, -2.0))
    show("ease.clamp.high", tl::cubic_bezier_ease(0.42, 0.0, 0.58, 1.0, 4.0))
    show("ease.overshoot", tl::cubic_bezier_ease(0.3, 0.0, 0.7, 1.6, 0.8))

    var hk: List<tl::HandleKey> = []
    push(hk, tl::handle_key(0.0, 0.0, 0.25, 0.1, 0.0, 0.0))
    push(hk, tl::handle_key(1.0, 10.0, 0.25, 0.75, 0.25, 1.0))
    push(hk, tl::handle_key(2.0, 4.0, 0.0, 0.0, 0.75, 0.25))
    let ht = tl::handle_track(hk, tl::LoopMode::Once)
    show("handle.below", tl::sample_handle_track(ht, -1.0))
    show("handle.t0", tl::sample_handle_track(ht, 0.0))
    show("handle.mid", tl::sample_handle_track(ht, 0.5))
    show("handle.t1", tl::sample_handle_track(ht, 1.0))
    show("handle.mid2", tl::sample_handle_track(ht, 1.5))
    show("handle.t2", tl::sample_handle_track(ht, 2.0))
    show("handle.above", tl::sample_handle_track(ht, 9.0))

    // Scalar cubic Bezier spline track with control points set per track.
    let bt = tl::bezier_track([0.0, 1.0, 2.0], [0.0, 0.0, 10.0, 10.0, 10.0, 20.0, 10.0, 0.0], tl::LoopMode::Once)
    show("bez.below", tl::sample_bezier_track(bt, -1.0))
    show("bez.t0", tl::sample_bezier_track(bt, 0.0))
    show("bez.mid0", tl::sample_bezier_track(bt, 0.5))
    show("bez.t1", tl::sample_bezier_track(bt, 1.0))
    show("bez.mid1", tl::sample_bezier_track(bt, 1.5))
    show("bez.t2", tl::sample_bezier_track(bt, 2.0))
    show("bez.above", tl::sample_bezier_track(bt, 5.0))

    // Vec3 cubic Bezier path track.
    var bp: List<m::Vec3> = []
    push(bp, m::vec3(0.0, 0.0, 0.0))
    push(bp, m::vec3(1.0, 2.0, 0.0))
    push(bp, m::vec3(2.0, 2.0, 0.0))
    push(bp, m::vec3(3.0, 0.0, 0.0))
    push(bp, m::vec3(3.0, 0.0, 0.0))
    push(bp, m::vec3(4.0, -2.0, 0.0))
    push(bp, m::vec3(5.0, -2.0, 0.0))
    push(bp, m::vec3(6.0, 0.0, 0.0))
    let bpt = tl::bezier_path_track([0.0, 1.0, 2.0], bp, tl::LoopMode::Once)
    show3("bpath.below", tl::sample_bezier_path_track(bpt, -1.0))
    show3("bpath.t0", tl::sample_bezier_path_track(bpt, 0.0))
    show3("bpath.mid0", tl::sample_bezier_path_track(bpt, 0.5))
    show3("bpath.t1", tl::sample_bezier_path_track(bpt, 1.0))
    show3("bpath.mid1", tl::sample_bezier_path_track(bpt, 1.5))
    show3("bpath.t2", tl::sample_bezier_path_track(bpt, 2.0))
    show3("bpath.above", tl::sample_bezier_path_track(bpt, 5.0))

    // Catmull-Rom scalar and vec3 spline tracks pass through their points.
    let ct = tl::catmull_rom_track([0.0, 1.0, 2.0], [0.0, 10.0, 0.0], tl::LoopMode::Once)
    show("cat.below", tl::sample_catmull_rom_track(ct, -1.0))
    show("cat.mid0", tl::sample_catmull_rom_track(ct, 0.5))
    show("cat.t1", tl::sample_catmull_rom_track(ct, 1.0))
    show("cat.mid1", tl::sample_catmull_rom_track(ct, 1.5))
    show("cat.t2", tl::sample_catmull_rom_track(ct, 2.0))
    show("cat.above", tl::sample_catmull_rom_track(ct, 5.0))
    var cp: List<m::Vec3> = []
    push(cp, m::vec3(0.0, 0.0, 0.0))
    push(cp, m::vec3(2.0, 2.0, 0.0))
    push(cp, m::vec3(4.0, 0.0, 0.0))
    let cpt = tl::catmull_rom_path_track([0.0, 1.0, 2.0], cp, tl::LoopMode::Once)
    show3("catpath.mid0", tl::sample_catmull_rom_path_track(cpt, 0.5))
    show3("catpath.t1", tl::sample_catmull_rom_path_track(cpt, 1.0))
    show3("catpath.t2", tl::sample_catmull_rom_path_track(cpt, 2.0))

    // Fixed-step clock: same elapsed time, different frame deltas.
    let step = 1.0 / 60.0
    var f1 = tl::fixed_clock_new(step)
    var i = 0
    while i < 60 {
        f1 = tl::fixed_clock_advance(f1, step)
        i = i + 1
    }
    var f2 = tl::fixed_clock_new(step)
    i = 0
    while i < 30 {
        f2 = tl::fixed_clock_advance(f2, 1.0 / 30.0)
        i = i + 1
    }
    var f3 = tl::fixed_clock_new(step)
    f3 = tl::fixed_clock_advance(f3, 0.25)
    f3 = tl::fixed_clock_advance(f3, 0.25)
    f3 = tl::fixed_clock_advance(f3, 0.5)
    show("fixed.t1", f1.time)
    showi("fixed.steps1", f1.steps)
    showi("fixed.total1", f1.total_steps)
    show("fixed.t2", f2.time)
    showi("fixed.total2", f2.total_steps)
    show("fixed.t3", f3.time)
    showi("fixed.total3", f3.total_steps)
    showi("fixed.steps3", f3.steps)
    var f4 = tl::fixed_clock_new(step)
    f4 = tl::fixed_clock_advance(f4, 0.20)
    showi("fixed.f4.a", f4.total_steps)
    f4 = tl::fixed_clock_advance(f4, 0.005)
    showi("fixed.f4.b", f4.total_steps)
    showi("fixed.f4.stepsb", f4.steps)
    show("fixed.f4.timeb", f4.time)
    f4 = tl::fixed_clock_advance(f4, 0.0116666667)
    showi("fixed.f4.c", f4.total_steps)
    showi("fixed.f4.stepsc", f4.steps)
    show("fixed.f4.timec", f4.time)
    showi("fixed.due", tl::fixed_clock_steps(f4, 0.05))
    var fseek = tl::fixed_clock_seek(f4, 1.01)
    showi("fixed.seek.total", fseek.total_steps)
    show("fixed.seek.time", fseek.time)
    show("fixed.neg", tl::fixed_clock_advance(f4, -5.0).time)

    // Same samples for the same elapsed time under different delta splits.
    var sk: List<tl::Keyframe> = []
    push(sk, tl::key(0.0, 0.0))
    push(sk, tl::key(1.0, 10.0))
    let fixed_track = tl::scalar_track(sk, tl::Easing::EaseIn, tl::LoopMode::Once)
    var fa = tl::fixed_clock_new(step)
    i = 0
    while i < 30 {
        fa = tl::fixed_clock_advance(fa, step)
        i = i + 1
    }
    var fb = tl::fixed_clock_new(step)
    fb = tl::fixed_clock_advance(fb, 0.1)
    fb = tl::fixed_clock_advance(fb, 0.4)
    show("fixed.sampleA", tl::sample_track(fixed_track, fa.time))
    show("fixed.sampleB", tl::sample_track(fixed_track, fb.time))
    showi("fixed.sameTimeSteps", fa.total_steps - fb.total_steps)
    show("fixed.loopTime", tl::fixed_clock_time_at(tl::fixed_clock_seek(fa, 7.0), 6.4, true))

    // Sequences and groups with delays.
    var ak: List<tl::Keyframe> = []
    push(ak, tl::key(0.0, 0.0))
    push(ak, tl::key(2.0, 20.0))
    var bk: List<tl::Keyframe> = []
    push(bk, tl::key(0.0, 100.0))
    push(bk, tl::key(1.0, 200.0))
    let sa = tl::scene([tl::scalar_track(ak, tl::Easing::Linear, tl::LoopMode::Once)], [], [])
    let sb = tl::scene([tl::scalar_track(bk, tl::Easing::Linear, tl::LoopMode::Once)], [], [])
    var parts: List<tl::ScenePart> = []
    push(parts, tl::part(sa, 0.0, 2.0))
    push(parts, tl::part(sb, 0.5, 1.0))
    let seq = tl::sequence(parts)
    show("seq.duration", tl::sequence_duration(seq))
    let q0 = tl::sample_sequence(seq, 0.5)
    show("seq.t0.5.a", q0[0].scalars[0])
    show("seq.t0.5.b", q0[1].scalars[0])
    let q1 = tl::sample_sequence(seq, 2.0)
    show("seq.t2.a", q1[0].scalars[0])
    show("seq.t2.b", q1[1].scalars[0])
    let q2 = tl::sample_sequence(seq, 3.0)
    show("seq.t3.a", q2[0].scalars[0])
    show("seq.t3.b", q2[1].scalars[0])
    let q3 = tl::sample_sequence(seq, 4.0)
    show("seq.t4.b", q3[1].scalars[0])
    var gparts: List<tl::ScenePart> = []
    push(gparts, tl::part(sa, 0.0, 2.0))
    push(gparts, tl::part(sb, 1.0, 1.0))
    let grp = tl::group(gparts)
    show("grp.duration", tl::group_duration(grp))
    let g0 = tl::sample_group(grp, 0.5)
    show("grp.t0.5.a", g0[0].scalars[0])
    show("grp.t0.5.b", g0[1].scalars[0])
    let g1 = tl::sample_group(grp, 1.5)
    show("grp.t1.5.a", g1[0].scalars[0])
    show("grp.t1.5.b", g1[1].scalars[0])
    let g2 = tl::sample_group(grp, 4.0)
    show("grp.t4.a", g2[0].scalars[0])
    show("grp.t4.b", g2[1].scalars[0])

    // Reverse and speed for a whole sequence, group and scene.
    let rseq = tl::sample_sequence_dir(seq, 0.5, 1.0, true)
    show("seq.rev.a", rseq[0].scalars[0])
    show("seq.rev.b", rseq[1].scalars[0])
    let sseq = tl::sample_sequence_dir(seq, 0.5, 2.0, false)
    show("seq.speed.a", sseq[0].scalars[0])
    let rsseq = tl::sample_sequence_dir(seq, 0.25, 2.0, true)
    show("seq.revspeed.b", rsseq[1].scalars[0])
    let rgrp = tl::sample_group_dir(grp, 0.25, 1.0, true)
    show("grp.rev.a", rgrp[0].scalars[0])
    show("grp.rev.b", rgrp[1].scalars[0])
    var player = tl::scene_player(sa, 2.0, 1.0, false)
    show("player.t0.5", tl::sample_player(player, 0.5).scalars[0])
    player = tl::player_set_speed(player, 2.0)
    show("player.speed", tl::sample_player(player, 0.25).scalars[0])
    player = tl::player_set_reverse(player, true)
    show("player.rev.start", tl::sample_player(player, 0.0).scalars[0])
    show("player.rev.mid", tl::sample_player(player, 0.5).scalars[0])
    player = tl::player_set_loop(player, true)
    show("player.rev.loop", tl::sample_player(player, 1.25).scalars[0])
    show("playback.time", tl::playback_time(1.5, 4.0, 2.0, true))

    // Named events: exact, forward, reverse, equal-time and envelope.
    var evs: List<tl::TimelineEvent> = []
    push(evs, tl::event(1.0, "go"))
    push(evs, tl::event(1.0, "ping"))
    push(evs, tl::event(2.5, "end"))
    print("ev.at=" + join_names(tl::events_at(evs, 1.0)))
    print("ev.f0=" + join_names(tl::events_between(evs, 0.0, 1.0)))
    print("ev.f1=" + join_names(tl::events_between(evs, 1.0, 2.5)))
    print("ev.same=" + join_names(tl::events_between(evs, 1.0, 1.0)))
    print("ev.rev=" + join_names(tl::events_between(evs, 2.5, 0.5)))
    print("ev.rev2=" + join_names(tl::events_between(evs, 1.0, 0.0)))
    print("ev.at.none=" + join_names(tl::events_at(evs, 1.5)))
    show("ev.s0", tl::event_strength(evs, 1.0, 0.5))
    show("ev.s1", tl::event_strength(evs, 1.25, 0.5))
    show("ev.s2", tl::event_strength(evs, 1.5, 0.5))
    show("ev.s3", tl::event_strength(evs, 0.9, 0.5))

    // Batched sampling equals per-object sampling for N=600 phase-shifted instances.
    var wave_keys: List<tl::Keyframe> = []
    push(wave_keys, tl::key(0.0, 0.0))
    push(wave_keys, tl::key(1.0, 10.0))
    push(wave_keys, tl::key(2.0, 0.0))
    push(wave_keys, tl::key(3.0, 6.0))
    let wave = tl::scalar_track(wave_keys, tl::Easing::Cubic, tl::LoopMode::Loop)
    let count = 600
    var offsets: List<Float> = []
    i = 0
    while i < count {
        push(offsets, float(i) * 0.011 - 1.0)
        i = i + 1
    }
    var times: List<Float> = []
    tl::batch_times(2.3, offsets, times)
    var batch_out: List<Float> = []
    tl::sample_track_batch(wave, times, batch_out)
    var max_diff = 0.0
    var sum_batch = 0.0
    var sum_single = 0.0
    i = 0
    while i < count {
        let single = tl::sample_track(wave, 2.3 + offsets[i])
        let d = math::abs(batch_out[i] - single)
        if d > max_diff {
            max_diff = d
        }
        sum_batch = sum_batch + batch_out[i]
        sum_single = sum_single + single
        i = i + 1
    }
    showi("batch.count", len(batch_out))
    show("batch.maxdiff", max_diff)
    show("batch.sumdiff", math::abs(sum_batch - sum_single))
    show("batch.first", batch_out[0])
    show("batch.last", batch_out[count - 1])
    var empty_out: List<Float> = []
    let empty_track = tl::scalar_track([], tl::Easing::Linear, tl::LoopMode::Once)
    tl::sample_track_batch(empty_track, [0.0, 1.0, 2.0], empty_out)
    showi("batch.empty.count", len(empty_out))
    show("batch.empty.value", empty_out[2])
    var new_out = tl::sample_track_batch_new(wave, [0.0, 1.0, 2.0])
    show("batch.new.1", new_out[1])
}
`;

function parse(output: string[] | string): Record<string, string> {
  const lines = (Array.isArray(output) ? output : output.trim().split(/\r?\n/)).map((s) => s.trim()).filter(Boolean);
  const out: Record<string, string> = {};
  for (const line of lines) {
    const at = line.indexOf("=");
    assert.ok(at > 0, `line has =: ${line}`);
    out[line.slice(0, at)] = line.slice(at + 1);
  }
  return out;
}

function near(actual: string | undefined, want: number, label: string, tol = 1e-4) {
  assert.ok(actual !== undefined, `${label} is printed`);
  const got = Number(actual);
  assert.ok(Number.isFinite(got), `${label} is a number: ${actual}`);
  assert.ok(Math.abs(got - want) <= tol, `${label}: got ${got}, want ${want}`);
}

test("v0.71 existing easings still work and per-key cubic-bezier handles map to cubic-bezier easing", () => {
  const native = runVelith(PROGRAM, "timeline-v071-handles.vel");
  assert.equal(native.status, 0, native.stderr);
  const wasm = runVelithWasm(PROGRAM, "timeline-v071-handles.vel");
  const c = parse(native.stdout);
  const w = parse(wasm.output);
  assert.deepEqual(w, c, "C and Wasm agree on every timeline value");
  near(c["old.linear.5"], 0.5, "old.linear.5");
  near(c["old.easein.5"], 0.25, "old.easein.5");
  near(c["old.easeout.5"], 0.75, "old.easeout.5");
  near(c["old.easeinout.5"], 0.5, "old.easeinout.5");
  near(c["old.cubic.5"], 0.125, "old.cubic.5");
  near(c["old.spring.5"], 1.0876975, "old.spring.5");
  near(c["ease.linear.25"], 0.25, "ease.linear.25");
  near(c["ease.linear.5"], 0.5, "ease.linear.5");
  near(c["ease.css.5"], 0.802403, "ease.css.5");
  near(c["ease.inout.25"], 0.129162, "ease.inout.25");
  near(c["ease.inout.5"], 0.5, "ease.inout.5");
  near(c["ease.inout.75"], 0.870838, "ease.inout.75");
  near(c["ease.clamp.low"], 0, "ease.clamp.low");
  near(c["ease.clamp.high"], 1, "ease.clamp.high");
  assert.ok(Number(c["ease.overshoot"]) > 1, "bezier handles with y > 1 overshoot");
  for (const [key, want] of Object.entries({
    "handle.below": 0, "handle.t0": 0, "handle.t1": 10, "handle.t2": 4, "handle.above": 4,
  })) near(c[key], want, key);
  // key0 out (0.25,0.1) and key1 in (0.25,1.0): cubic-bezier(0.25,0.1,0.25,1.0) at 0.5 -> 0.802403
  near(c["handle.mid"], 8.024034, "handle.mid");
  // key1 out (0.25,0.75) and key2 in (0.75,0.25): symmetric middle -> 0.5 at half.
  near(c["handle.mid2"], 7.0, "handle.mid2");
});

test("v0.71 cubic Bezier and Catmull-Rom spline tracks use per-track control points, hit keys and clamp", () => {
  const native = runVelith(PROGRAM, "timeline-v071-splines.vel");
  assert.equal(native.status, 0, native.stderr);
  const c = parse(native.stdout);
  for (const [key, want] of Object.entries({
    "bez.below": 0, "bez.t0": 0, "bez.mid0": 5, "bez.t1": 10, "bez.mid1": 12.5, "bez.t2": 0, "bez.above": 0,
  })) near(c[key], want, key);
  assert.equal(c["bpath.below"], "0,0,0");
  assert.equal(c["bpath.t0"], "0,0,0");
  assert.equal(c["bpath.mid0"], "1.5,1.5,0");
  assert.equal(c["bpath.t1"], "3,0,0");
  assert.equal(c["bpath.mid1"], "4.5,-1.5,0");
  assert.equal(c["bpath.t2"], "6,0,0");
  assert.equal(c["bpath.above"], "6,0,0");
  near(c["cat.below"], 0, "cat.below");
  near(c["cat.mid0"], 5.625, "cat.mid0");
  near(c["cat.t1"], 10, "cat.t1");
  near(c["cat.mid1"], 5.625, "cat.mid1");
  near(c["cat.t2"], 0, "cat.t2");
  near(c["cat.above"], 0, "cat.above");
  assert.equal(c["catpath.mid0"], "0.875,1.125,0");
  assert.equal(c["catpath.t1"], "2,2,0");
  assert.equal(c["catpath.t2"], "4,0,0");
});

test("v0.71 fixed-step clock takes whole steps and gives same samples for same elapsed time with different frame deltas", () => {
  const native = runVelith(PROGRAM, "timeline-v071-fixed.vel");
  assert.equal(native.status, 0, native.stderr);
  const c = parse(native.stdout);
  near(c["fixed.t1"], 1, "fixed.t1");
  near(c["fixed.t2"], 1, "fixed.t2");
  near(c["fixed.t3"], 1, "fixed.t3");
  assert.equal(c["fixed.steps1"], "1");
  assert.equal(c["fixed.total1"], "60");
  assert.equal(c["fixed.total2"], "60");
  assert.equal(c["fixed.total3"], "60");
  assert.equal(c["fixed.steps3"], "30");
  assert.equal(c["fixed.f4.a"], "12");
  assert.equal(c["fixed.f4.b"], "12");
  assert.equal(c["fixed.f4.stepsb"], "0");
  near(c["fixed.f4.timeb"], 0.2, "fixed.f4.timeb");
  assert.equal(c["fixed.f4.c"], "13");
  assert.equal(c["fixed.f4.stepsc"], "1");
  near(c["fixed.f4.timec"], 13 / 60, "fixed.f4.timec");
  assert.equal(c["fixed.due"], "3");
  assert.equal(c["fixed.seek.total"], "61");
  near(c["fixed.seek.time"], 61 / 60, "fixed.seek.time");
  near(c["fixed.neg"], 13 / 60, "fixed.neg");
  near(c["fixed.sampleA"], 2.5, "fixed.sampleA");
  assert.equal(c["fixed.sampleB"], c["fixed.sampleA"], "same elapsed time gives the same sample for 1/60 steps and 0.1+0.4 deltas");
  assert.equal(c["fixed.sameTimeSteps"], "0");
  near(c["fixed.loopTime"], 0.6, "fixed.loopTime");
});

test("v0.71 sequences and groups with delays compose timed parts, and scenes support reverse and speed", () => {
  const native = runVelith(PROGRAM, "timeline-v071-compose.vel");
  assert.equal(native.status, 0, native.stderr);
  const c = parse(native.stdout);
  near(c["seq.duration"], 3.5, "seq.duration");
  near(c["seq.t0.5.a"], 5, "seq.t0.5.a");
  near(c["seq.t0.5.b"], 100, "seq.t0.5.b before its start shows local 0");
  near(c["seq.t2.a"], 20, "seq.t2.a");
  near(c["seq.t2.b"], 100, "seq.t2.b");
  near(c["seq.t3.a"], 20, "seq.t3.a clamped at end");
  near(c["seq.t3.b"], 150, "seq.t3.b");
  near(c["seq.t4.b"], 200, "seq.t4.b clamped at end");
  near(c["grp.duration"], 2, "grp.duration");
  near(c["grp.t0.5.a"], 5, "grp.t0.5.a");
  near(c["grp.t0.5.b"], 100, "grp.t0.5.b before delay");
  near(c["grp.t1.5.a"], 15, "grp.t1.5.a");
  near(c["grp.t1.5.b"], 150, "grp.t1.5.b");
  near(c["grp.t4.a"], 20, "grp.t4.a");
  near(c["grp.t4.b"], 200, "grp.t4.b");
  near(c["seq.rev.a"], 20, "seq.rev.a");
  near(c["seq.rev.b"], 150, "seq.rev.b");
  near(c["seq.speed.a"], 10, "seq.speed.a");
  near(c["seq.revspeed.b"], 150, "seq.revspeed.b");
  near(c["grp.rev.a"], 17.5, "grp.rev.a");
  near(c["grp.rev.b"], 175, "grp.rev.b");
  near(c["player.t0.5"], 5, "player.t0.5");
  near(c["player.speed"], 5, "player.speed");
  near(c["player.rev.start"], 20, "player.rev.start");
  near(c["player.rev.mid"], 10, "player.rev.mid");
  near(c["player.rev.loop"], 15, "player.rev.loop");
  near(c["playback.time"], 1, "playback.time");
});

test("v0.71 named events fire at a time, between times, never on equal time and reverse correctly", () => {
  const native = runVelith(PROGRAM, "timeline-v071-events.vel");
  assert.equal(native.status, 0, native.stderr);
  const c = parse(native.stdout);
  assert.equal(c["ev.at"], "go|ping");
  assert.equal(c["ev.f0"], "go|ping");
  assert.equal(c["ev.f1"], "end");
  assert.equal(c["ev.same"], "");
  assert.equal(c["ev.rev"], "ping|go");
  assert.equal(c["ev.rev2"], "");
  assert.equal(c["ev.at.none"], "");
  near(c["ev.s0"], 1, "ev.s0");
  near(c["ev.s1"], 0.5, "ev.s1");
  near(c["ev.s2"], 0, "ev.s2");
  near(c["ev.s3"], 0, "ev.s3");
});

test("v0.71 batched sampling fills a list for N instances and matches the per-object path", () => {
  const native = runVelith(PROGRAM, "timeline-v071-batch.vel");
  assert.equal(native.status, 0, native.stderr);
  const c = parse(native.stdout);
  assert.equal(c["batch.count"], "600");
  near(c["batch.maxdiff"], 0, "batch.maxdiff", 1e-9);
  near(c["batch.sumdiff"], 0, "batch.sumdiff", 1e-6);
  near(c["batch.new.1"], 10, "batch.new.1");
  assert.equal(c["batch.empty.count"], "3");
  near(c["batch.empty.value"], 0, "batch.empty.value");
});

test("v0.71 timeline module exports splines, fixed clock, composition, events, playback and batching", () => {
  const src = read("stdlib/timeline.vel");
  for (const needle of [
    "struct HandleKey", "cubic_bezier_ease", "sample_handle_track", "struct BezierTrack",
    "sample_bezier_track", "struct BezierPathTrack", "sample_bezier_path_track",
    "struct CatmullRomTrack", "sample_catmull_rom_track", "struct CatmullRomPathTrack",
    "sample_catmull_rom_path_track", "struct FixedClock", "fixed_clock_advance",
    "fixed_clock_steps", "struct Sequence", "struct Group", "sample_sequence", "sample_group",
    "events_between", "event_strength", "struct ScenePlayer", "sample_player",
    "sample_track_batch", "sample_track_batch_new", "batch_times",
  ]) {
    assert.ok(src.includes(needle), `stdlib/timeline.vel includes ${needle}`);
  }
  assert.ok(existsSync(new URL("../../stdlib/timeline.vel", import.meta.url)));
});

test("v0.71 anim demo, page and screenshots use splines, delayed sequence, events, fixed step, count and batch", () => {
  const src = read("demos/anim.vel");
  for (const needle of [
    "import std::timeline as tl", "import std::clip as clip", "clip::parse_clip", "tl::blend_scene",
    "tl::events_between", "tl::event_strength", "clips/grid.velanim", "clips/bloom.velanim",
    "web::fetch", "pack_instances", "web::gl_upload_floats(ctx, res[5], packed)",
    "tl::fixed_clock_new", "tl::fixed_clock_advance", "tl::fixed_clock_seek",
    "an-step", "an-count", "an-mode", "an-event", "an-blend", "2400", "10000",
    "web::gl_draw_indexed_instanced", "an-play", "an-loop", "an-speed", "an-reset", "an-scrub", "an-ms", "an-fps",
  ]) {
    assert.ok(src.includes(needle), `anim.vel uses ${needle}`);
  }
  assert.equal(read("docs/demos/anim.vel"), src, "docs/demos/anim.vel is a copy of demos/anim.vel");
  assert.ok(readFileSync(new URL("../../docs/demos/anim.wasm", import.meta.url)).length > 10000, "docs/demos/anim.wasm is built");
  const html = read("docs/anim.html");
  for (const needle of [
    "anim-canvas", "an-play", "an-loop", "an-speed", "an-reset", "an-scrub", "an-ms", "an-fps",
    "an-time", "an-inst", "an-path", "an-state", "an-values", "an-step", "an-count", "an-mode", "an-event",
    "Fixed step: off", "Count: 2,400", "2,400 / 10,000", "anim-stage", "demos/anim.wasm",
    "std::timeline", "v0.72", "390", 'class="rail"', "style.css", "primer-theme.js", "sample_track_batch",
  ]) {
    assert.ok(html.includes(needle), `anim.html contains ${needle}`);
  }
  assert.ok(!html.includes('href="anim.html"'), "anim.html does not link itself from the rail");
  const css = read("docs/style.css");
  assert.ok(css.includes(".anim-stage .gl-hud{position:static;"), "animation HUD is static below the canvas on small screens");
  for (const shot of ["tools/screenshots/anim-1440.png", "tools/screenshots/anim-390.png"]) {
    const bytes = readFileSync(new URL(`../../${shot}`, import.meta.url));
    assert.ok(bytes.length > 20000, `${shot} is a real screenshot`);
    assert.equal(bytes[0], 0x89);
    assert.equal(bytes.toString("latin1", 1, 4), "PNG");
  }
});

test("v0.71 harness checks new controls, counts, fixed-step pixels and keeps the FAIL self-test", () => {
  const harness = read("tools/webgl-check.mjs");
  for (const needle of [
    'version: "0.82.0"', "assertAnimPage", "assertAnimMotion", "assertFixedStep", "fixedStepTest",
    "pixelDiff", "playingDiff > 0.01", "pausedDiff === 0", "scrubDiff > 0.01", "pausedTimeSame",
    "scrubPausedAfter", "an-step", "an-count", "an-mode", "an-event", "__pumpFrame",
    "Fixed step: on", "Count: 10,000", "report.fixedStep", "allPass", "report.fixedStep.status === \"PASS\"",
    "assertFixedStep(checks, { modeA: \"frame delta\", modeB: \"frame delta\", timeA: \"1 s\", timeB: \"2 s\"",
    "tools\", \"screenshots", "SKIP", "no real-browser pixels were measured",
  ]) {
    assert.ok(harness.includes(needle), `webgl-check.mjs includes ${needle}`);
  }
});

test("v0.71 spec, decisions, benchmark docs, built data and release notes are wired", () => {
  const spec = read("docs/spec/41-animation.md");
  assert.equal(read("docs/docs/spec/41-animation.md"), spec, "spec 41 mirror matches");
  for (const needle of [
    "## 41.8 v0.71 additions", "D-0135", "D-0136", "D-0137", "D-0138",
    "handle_key", "cubic_bezier_ease", "BezierTrack", "CatmullRomTrack", "FixedClock",
    "fixed_clock_advance", "part(scene, delay, duration)", "events_between", "event_strength",
    "playback_time", "sample_track_batch", "1.82x", "1.83x", "168,510", "115.3 ms",
    "8.7 fps", "24.9 fps", "41.10 Honest limits after v0.71", "Hardware GPU speed is still unmeasured",
  ]) {
    assert.ok(spec.includes(needle), `spec 41 contains ${needle}`);
  }
  const decisions = read("DECISIONS.md");
  for (const id of ["D-0135:", "D-0136:", "D-0137:", "D-0138:"]) assert.ok(decisions.includes(`## ${id}`), `DECISIONS has ${id}`);
  const changelog = read("CHANGELOG.md");
  assert.ok(changelog.includes("## [0.82.0] - 2026-12-25") && changelog.includes("sample_track_batch"));
  for (const page of ["CHANGELOG.md", "PROGRESS.md", "TASKS.md"]) {
    assert.ok(read(page).includes("v0.82.0") && read(page).includes("sample_track_batch"), `${page} mentions v0.82.0 and batched sampling`);
  }
  for (const file of ["benchmarks/timeline.vel", "scripts/bench_timeline.mjs"]) assert.ok(existsSync(new URL(`../../${file}`, import.meta.url)), `${file} exists`);
  const bench = read("docs/benchmarks.html");
  for (const needle of ["bench_timeline.mjs", "benchmarks/timeline.vel", "1.82x", "1.83x", "480,000"]) assert.ok(bench.includes(needle), `benchmarks page contains ${needle}`);
  const built = read("docs/built-data.js");
  assert.ok(built.includes('"version": "0.82.0"') && built.includes('"entryCount": 34'), "built data is 0.82.0 with 32 entries");
  assert.ok(built.includes('"id": "anim"') && built.includes("10,000") && built.includes("sample_track_batch"));
  for (const idx of ["docs/spec/README.md", "docs/docs/spec/README.md"]) {
    assert.ok(read(idx).includes("Timeline animation in v0.71.0") && read(idx).includes("[41-animation.md](41-animation.md)"), `${idx} row updated`);
  }
});

test("v0.71 version metadata is 0.82.0 and the check scripts expect it", () => {
  assert.equal(JSON.parse(read("compiler/package.json")).version, "0.82.0");
  assert.ok(read("compiler/src/driver.ts").includes('VERSION = "0.82.0"'));
  assert.ok(read("editors/vscode/package.json").includes('"version": "0.82.0"'));
  assert.ok(read("scripts/install.sh").includes("0.82.0") && read("scripts/install.ps1").includes("0.82.0"));
  assert.ok(read("scripts/check_site.mjs").includes('package.json", "utf8")).version === "0.82.0"'));
});
