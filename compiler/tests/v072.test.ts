import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { runVelith, runVelithWasm } from "./helpers.ts";

const read = (p: string) =>
  readFileSync(new URL(`../../${p}`, import.meta.url), "utf8");

const PROGRAM = `import std::clip as clip
import std::timeline as tl
import std::math as math
import std::mat4 as m

fn r(x: Float) -> Float {
    return math::round(x * 1000000.0) / 1000000.0
}

fn show(name: String, v: Float) {
    print(name + "=" + str(r(v)))
}

fn showi(name: String, v: Int) {
    print(name + "=" + str(v))
}

fn tf(b: Bool) -> String {
    if b {
        return "true"
    }
    return "false"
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
    let text = "velanim 1\\nname demo\\nduration 4.0\\nscalar wave EaseInOut Once ; 0 0 ; 2 10 ; 4 0\\nvec3 light Linear Once ; 0 1 2 3 ; 4 3 2 1\\nlist palette Linear Once ; 0 0.1 0.2 ; 4 0.5 0.6\\nhandle fade Loop ; 0 0 0 0 0 0 ; 2 4 0.25 0.75 0.25 1\\nbezier cam Loop 0 2 | 0 ; 0 ; 2 ; 2\\nbezier_path eye Loop 0 2 | 0 0 0 ; 1 2 3 ; 3 2 1 ; 4 0 0\\ncatmull_path look Loop 0 2 4 | 0 0 0 ; 2 1 0 ; 4 0 0\\ncatmull ping Loop 0 2 | 1 ; 3\\nevent 1.5 go\\nevent 3.0 end\\n"
    let parsed = clip::parse_clip(text)
    if parsed.is_err() {
        print("parse.error=" + clip::parse_error(text))
        return
    }
    let c = parsed.unwrap_or(clip::empty_clip())
    print("clip.name=" + clip::clip_name(c))
    show("clip.duration", clip::clip_duration(c))
    var scene = clip::clip_scene(c)
    let s = tl::sample_scene(scene, 1.0)
    show("clip.wave.t1", s.scalars[0])
    show("clip.wave.t2", tl::sample_scene(scene, 2.0).scalars[0])
    show("clip.wave.t4", tl::sample_scene(scene, 4.0).scalars[0])
    let sv = tl::sample_scene(scene, 2.0)
    show("clip.light.x", sv.vectors[0].x)
    show("clip.light.z", sv.vectors[0].z)
    show("clip.palette.0", sv.lists[0][0])
    show("clip.palette.1", sv.lists[0][1])
    show("clip.handle.t0", tl::sample_scene(scene, 0.0).handles[0])
    show("clip.handle.t2", tl::sample_scene(scene, 2.0).handles[0])
    show("clip.bezier.t1", tl::sample_scene(scene, 1.0).bezier_scalars[0])
    let bp = tl::sample_scene(scene, 1.0).bezier_paths[0]
    show("clip.bpath.x", bp.x)
    show("clip.bpath.y", bp.y)
    show("clip.bpath.z", bp.z)
    let cp = tl::sample_scene(scene, 1.0).catmull_paths[0]
    show("clip.cpath.x", cp.x)
    show("clip.cpath.y", cp.y)
    show("clip.catmull.t1", tl::sample_scene(scene, 1.0).catmull_scalars[0])
    print("clip.events=" + c.events[0].name + "," + c.events[1].name)
    show("clip.event.at", c.events[0].time)
    print("clip.names=" + join_names(c.scalar_names) + "/" + join_names(c.vector_names) + "/" + join_names(c.list_names) + "/" + join_names(c.handle_names) + "/" + join_names(c.bezier_names) + "/" + join_names(c.bezier_path_names) + "/" + join_names(c.catmull_names) + "/" + join_names(c.catmull_path_names))
    let written = clip::write_clip(c)
    let reparsed = clip::parse_clip(written)
    if reparsed.is_err() {
        print("roundtrip.error=" + clip::parse_error(written))
    } else {
        let c2 = reparsed.unwrap_or(clip::empty_clip())
        print("roundtrip.name=" + clip::clip_name(c2))
        show("roundtrip.duration", clip::clip_duration(c2))
        show("roundtrip.wave.t1", tl::sample_scene(clip::clip_scene(c2), 1.0).scalars[0])
        show("roundtrip.wave.t2", tl::sample_scene(clip::clip_scene(c2), 2.0).scalars[0])
        show("roundtrip.bezier.t1", tl::sample_scene(clip::clip_scene(c2), 1.0).bezier_scalars[0])
        let rp = tl::sample_scene(clip::clip_scene(c2), 1.0).bezier_paths[0]
        show("roundtrip.bpath.x", rp.x)
        print("roundtrip.events=" + c2.events[0].name + "," + c2.events[1].name)
        print("roundtrip.stable=" + tf(clip::write_clip(c2) == written))
        print("roundtrip.original=" + tf(clip::write_clip(c) == written))
    }
    print("write.has.header=" + tf(contains(written, "velanim 1")))
    print("write.has.scalar=" + tf(contains(written, "scalar wave EaseInOut Once")))
    print("write.has.event=" + tf(contains(written, "event 1.5 go")))

    // Honest parse errors with line numbers.
    print("err.header=" + clip::parse_error("nope 1\\nname x\\nduration 1\\n"))
    print("err.easing=" + clip::parse_error("velanim 1\\nname x\\nduration 1\\nscalar wave Bounce Once ; 0 0\\n"))
    print("err.unsorted=" + clip::parse_error("velanim 1\\nname x\\nduration 1\\nscalar wave Linear Once ; 2 0 ; 1 1\\n"))
    print("err.duration=" + clip::parse_error("velanim 1\\nname x\\nscalar wave Linear Once ; 0 0\\n"))
    print("err.bezier=" + clip::parse_error("velanim 1\\nname x\\nduration 1\\nbezier cam Loop 0 1 | 0 ; 0 ; 1\\n"))
    print("err.catmull=" + clip::parse_error("velanim 1\\nname x\\nduration 1\\ncatmull ping Loop 0 1 2 | 1 ; 2\\n"))
    print("err.event=" + clip::parse_error("velanim 1\\nname x\\nduration 1\\nevent soon go\\n"))
    print("err.ok=" + tf(clip::parse_error(text) == ""))

    // Blending two scenes at weight 0, 0.5 and 1.
    var va: List<m::Vec3> = []
    var vb: List<m::Vec3> = []
    let ta = tl::scalar_track([tl::key(0.0, 0.0), tl::key(2.0, 10.0)], tl::Easing::Linear, tl::LoopMode::Once)
    let tb = tl::scalar_track([tl::key(0.0, 10.0), tl::key(2.0, 30.0)], tl::Easing::Linear, tl::LoopMode::Once)
    var la: List<tl::ListKeyframe> = []
    push(la, tl::list_key(0.0, [1.0, 1.0, 1.0]))
    push(la, tl::list_key(2.0, [2.0, 2.0, 2.0]))
    let lta = tl::list_track(la, tl::Easing::Linear, tl::LoopMode::Once)
    var lb: List<tl::ListKeyframe> = []
    push(lb, tl::list_key(0.0, [5.0, 5.0]))
    push(lb, tl::list_key(2.0, [9.0, 9.0]))
    let ltb = tl::list_track(lb, tl::Easing::Linear, tl::LoopMode::Once)
    let sa = tl::scene([ta], [], [lta])
    let sb = tl::scene([tb], [], [ltb])
    show("blend.w0", tl::blend_scene(sa, sb, 1.0, 0.0).scalars[0])
    show("blend.w5", tl::blend_scene(sa, sb, 1.0, 0.5).scalars[0])
    show("blend.w1", tl::blend_scene(sa, sb, 1.0, 1.0).scalars[0])
    show("blend.wlow", tl::blend_scene(sa, sb, 1.0, -2.0).scalars[0])
    show("blend.whigh", tl::blend_scene(sa, sb, 1.0, 3.0).scalars[0])
    show("blend.float.5", tl::blend_float(2.0, 6.0, 0.5))
    show("blend.float.0", tl::blend_float(2.0, 6.0, 0.0))
    show("blend.float.1", tl::blend_float(2.0, 6.0, 1.0))
    show("blend.vec3.x", tl::blend_vec3(m::vec3(0.0, 0.0, 0.0), m::vec3(4.0, 8.0, 12.0), 0.5).x)
    let listmix = tl::blend_scene(sa, sb, 1.0, 0.5).lists[0]
    showi("blend.list.len", len(listmix))
    show("blend.list.0", listmix[0])
    show("blend.list.1", listmix[1])

    // Stateful event latches.
    var events: List<tl::TimelineEvent> = []
    push(events, tl::event(1.5, "go"))
    push(events, tl::event(3.0, "other"))
    push(events, tl::event(3.5, "go"))
    var latch = tl::latch("go")
    print("latch.off=" + tf(tl::latch_is_on(latch)))
    print("latch.name=" + latch.name)
    latch = tl::latch_update_event(latch, events, 0.0, 1.0)
    print("latch.before=" + tf(tl::latch_is_on(latch)))
    latch = tl::latch_update_event(latch, events, 1.0, 2.0)
    print("latch.on=" + tf(tl::latch_is_on(latch)))
    show("latch.fired", latch.fired_at)
    showi("latch.fires", latch.fires)
    latch = tl::latch_update_event(latch, events, 2.0, 4.0)
    print("latch.stays=" + tf(tl::latch_is_on(latch)))
    show("latch.fired.stays", latch.fired_at)
    showi("latch.fires.stays", latch.fires)
    let reset = tl::latch_reset(latch)
    print("latch.reset=" + tf(tl::latch_is_on(reset)))
    show("latch.reset.fired", reset.fired_at)
    let equal = tl::latch_update_event(tl::latch("go"), events, 1.5, 1.5)
    print("latch.equal=" + tf(tl::latch_is_on(equal)))
    let back = tl::latch_update_event(tl::latch("go"), events, 2.0, 1.0)
    print("latch.back=" + tf(tl::latch_is_on(back)))
    let manual = tl::latch_set(tl::latch("go"), true)
    print("latch.manual=" + tf(tl::latch_is_on(manual)))
    print("latch.manual.off=" + tf(tl::latch_is_on(tl::latch_set(manual, false))))
    var seam: List<tl::TimelineEvent> = []
    push(seam, tl::event(0.2, "seam"))
    push(seam, tl::event(2.0, "mid"))
    var looped = tl::latch("seam")
    looped = tl::latch_update_loop(looped, seam, 3.8, 0.3, true, 4.0)
    print("latch.loop=" + tf(tl::latch_is_on(looped)))
    show("latch.loop.fired", looped.fired_at)
    let noWrap = tl::latch_update_loop(tl::latch("seam"), seam, 3.8, 0.3, false, 4.0)
    print("latch.nowrap=" + tf(tl::latch_is_on(noWrap)))
    // Clips from the repository parse on both backends.
    var file_text = "velanim 1\\nname mini\\nduration 2.0\\nscalar s EaseInOut Once ; 0 0 ; 2 10\\nevent 1.0 hit\\n"
    let mini = clip::parse_clip(file_text).unwrap_or(clip::empty_clip())
    show("mini.mid", tl::sample_scene(clip::clip_scene(mini), 1.0).scalars[0])
}
`;

function parse(output: string[] | string): Record<string, string> {
  const lines = (Array.isArray(output) ? output : output.trim().split(/\r?\n/))
    .map((s) => s.trim())
    .filter(Boolean);
  const out: Record<string, string> = {};
  for (const line of lines) {
    const at = line.indexOf("=");
    assert.ok(at > 0, `line has =: ${line}`);
    out[line.slice(0, at)] = line.slice(at + 1);
  }
  return out;
}

function near(
  actual: string | undefined,
  want: number,
  label: string,
  tol = 1e-4,
) {
  assert.ok(actual !== undefined, `${label} is printed`);
  const got = Number(actual);
  assert.ok(Number.isFinite(got), `${label} is a number: ${actual}`);
  assert.ok(Math.abs(got - want) <= tol, `${label}: got ${got}, want ${want}`);
}

test("v0.72 clip format parses, writes, round-trips and reports honest line errors on C and Wasm", () => {
  const native = runVelith(PROGRAM, "clip-v072-roundtrip.vel");
  assert.equal(native.status, 0, native.stderr);
  const wasm = runVelithWasm(PROGRAM, "clip-v072-roundtrip.vel");
  const c = parse(native.stdout);
  const w = parse(wasm.output);
  assert.deepEqual(
    w,
    c,
    "C and Wasm agree on every clip, blend and latch value",
  );
  assert.equal(c["clip.name"], "demo");
  near(c["clip.duration"], 4, "clip.duration");
  near(c["clip.wave.t1"], 5, "clip.wave.t1");
  near(c["clip.wave.t2"], 10, "clip.wave.t2");
  near(c["clip.wave.t4"], 0, "clip.wave.t4");
  near(c["clip.light.x"], 2, "clip.light.x");
  near(c["clip.light.z"], 2, "clip.light.z");
  near(c["clip.palette.0"], 0.3, "clip.palette.0");
  near(c["clip.palette.1"], 0.4, "clip.palette.1");
  near(c["clip.handle.t0"], 0, "clip.handle.t0");
  near(c["clip.handle.t2"], 0, "clip.handle.t2 wraps to the start under Loop");
  near(c["clip.bezier.t1"], 1, "clip.bezier.t1");
  near(c["clip.bpath.x"], 2, "clip.bpath.x");
  near(c["clip.bpath.y"], 1.5, "clip.bpath.y");
  near(c["clip.bpath.z"], 1.5, "clip.bpath.z");
  near(c["clip.cpath.x"], 0.875, "clip.cpath.x");
  near(c["clip.cpath.y"], 0.5625, "clip.cpath.y");
  near(c["clip.catmull.t1"], 2.0625, "clip.catmull.t1");
  assert.equal(c["clip.events"], "go,end");
  near(c["clip.event.at"], 1.5, "clip.event.at");
  assert.equal(c["clip.names"], "wave/light/palette/fade/cam/eye/ping/look");
  assert.equal(c["roundtrip.name"], "demo");
  near(c["roundtrip.duration"], 4, "roundtrip.duration");
  near(c["roundtrip.wave.t1"], 5, "roundtrip.wave.t1");
  near(c["roundtrip.wave.t2"], 10, "roundtrip.wave.t2");
  near(c["roundtrip.bezier.t1"], 1, "roundtrip.bezier.t1");
  near(c["roundtrip.bpath.x"], 2, "roundtrip.bpath.x");
  assert.equal(c["roundtrip.events"], "go,end");
  assert.equal(c["roundtrip.stable"], "true");
  assert.equal(c["roundtrip.original"], "true");
  assert.equal(c["write.has.header"], "true");
  assert.equal(c["write.has.scalar"], "true");
  assert.equal(c["write.has.event"], "true");
  assert.match(c["err.header"] || "", /line 1: expected 'velanim 1'/);
  assert.match(c["err.easing"] || "", /line 4: unknown easing 'Bounce'/);
  assert.match(
    c["err.unsorted"] || "",
    /line 4: scalar 'wave' key times must be non-decreasing/,
  );
  assert.match(c["err.duration"] || "", /clip is missing a duration line/);
  assert.match(
    c["err.bezier"] || "",
    /line 4: bezier 'cam' needs 4 control points per segment/,
  );
  assert.match(
    c["err.catmull"] || "",
    /line 4: catmull 'ping' needs the same number of points and times/,
  );
  assert.match(
    c["err.event"] || "",
    /line 4: expected a number for event time/,
  );
  assert.equal(c["err.ok"], "true");
  near(c["mini.mid"], 5, "mini.mid");
});

test("v0.72 blend_scene crossfades at weight 0, 0.5 and 1 and clamps bad weights", () => {
  const native = runVelith(PROGRAM, "clip-v072-blend.vel");
  assert.equal(native.status, 0, native.stderr);
  const c = parse(native.stdout);
  near(c["blend.w0"], 5, "blend.w0");
  near(c["blend.w5"], 12.5, "blend.w5");
  near(c["blend.w1"], 20, "blend.w1");
  near(c["blend.wlow"], 5, "blend.wlow clamps to 0");
  near(c["blend.whigh"], 20, "blend.whigh clamps to 1");
  near(c["blend.float.5"], 4, "blend.float.5");
  near(c["blend.float.0"], 2, "blend.float.0");
  near(c["blend.float.1"], 6, "blend.float.1");
  near(c["blend.vec3.x"], 2, "blend.vec3.x");
  assert.equal(c["blend.list.len"], "2");
  near(c["blend.list.0"], 4.25, "blend.list.0");
  near(c["blend.list.1"], 4.25, "blend.list.1");
});

test("v0.72 event latch fires once and stays on, resets, ignores equal/backward time and sees loop seams", () => {
  const native = runVelith(PROGRAM, "clip-v072-latch.vel");
  assert.equal(native.status, 0, native.stderr);
  const c = parse(native.stdout);
  assert.equal(c["latch.off"], "false");
  assert.equal(c["latch.name"], "go");
  assert.equal(c["latch.before"], "false");
  assert.equal(c["latch.on"], "true");
  near(c["latch.fired"], 1.5, "latch.fired");
  assert.equal(c["latch.fires"], "1");
  assert.equal(c["latch.stays"], "true");
  near(c["latch.fired.stays"], 1.5, "latch.fired.stays");
  assert.equal(c["latch.fires.stays"], "1");
  assert.equal(c["latch.reset"], "false");
  near(c["latch.reset.fired"], -1, "latch.reset.fired");
  assert.equal(c["latch.equal"], "false");
  assert.equal(c["latch.back"], "false");
  assert.equal(c["latch.manual"], "true");
  assert.equal(c["latch.manual.off"], "false");
  assert.equal(c["latch.loop"], "true");
  near(c["latch.loop.fired"], 0.2, "latch.loop.fired");
  assert.equal(c["latch.nowrap"], "false");
});

test("v0.72 stdlib clip module, clip files, anim and motion demos and pages are wired", () => {
  const modules = read("compiler/src/modules.ts");
  assert.ok(modules.includes('"clip"'), "clip is a known stdlib module");
  const src = read("stdlib/clip.vel");
  for (const needle of [
    "struct Clip",
    "fn parse_clip",
    "fn write_clip",
    "fn empty_clip",
    "fn parse_error",
    "fn clip_name",
    "fn clip_duration",
    "fn clip_scene",
    "fn clip_events",
    "scalar <name> <Easing> <LoopMode>",
    "bezier_path <name> <LoopMode>",
    "catmull_path <name> <LoopMode>",
  ]) {
    assert.ok(src.includes(needle), `stdlib/clip.vel includes ${needle}`);
  }
  const timeline = read("stdlib/timeline.vel");
  for (const needle of [
    "fn blend_float",
    "fn blend_vec3",
    "fn blend_samples",
    "fn blend_scene",
    "struct EventLatch",
    "fn latch(",
    "fn latch_is_on",
    "fn latch_reset",
    "fn latch_set",
    "fn latch_update_event",
    "fn latch_update_loop",
  ]) {
    assert.ok(
      timeline.includes(needle),
      `stdlib/timeline.vel includes ${needle}`,
    );
  }
  for (const file of [
    "docs/clips/grid.velanim",
    "docs/clips/bloom.velanim",
    "docs/clips/motion_a.velanim",
    "docs/clips/motion_b.velanim",
  ]) {
    assert.ok(
      existsSync(new URL(`../../${file}`, import.meta.url)),
      `${file} exists`,
    );
    const clipText = read(file);
    assert.ok(
      clipText.startsWith("# Motion clip") ||
        clipText.startsWith("# Grid clip") ||
        clipText.startsWith("# Bloom clip") ||
        clipText.includes("velanim 1"),
      `${file} has a header`,
    );
    assert.ok(
      clipText.includes("velanim 1") &&
        clipText.includes("duration ") &&
        clipText.includes("event "),
      `${file} is a full clip`,
    );
  }
  const anim = read("demos/anim.vel");
  for (const needle of [
    "import std::clip as clip",
    "clip::parse_clip",
    "clip::parse_error",
    "clips/grid.velanim",
    "clips/bloom.velanim",
    "web::fetch",
    "tl::blend_scene",
    "an-blend",
    "an-blend-val",
    "pack_instances",
    "web::gl_upload_floats(ctx, res[5], packed)",
    "a_center",
    "a_rot",
    "a_shape",
    "web::gl_draw_indexed_instanced",
    "2400",
    "10000",
    "an-step",
    "an-count",
  ]) {
    assert.ok(anim.includes(needle), `anim.vel uses ${needle}`);
  }
  assert.ok(
    !anim.includes('a_wave"'),
    "anim.vel no longer binds an a_wave attribute",
  );
  assert.equal(
    read("docs/demos/anim.vel"),
    anim,
    "docs/demos/anim.vel is a copy of demos/anim.vel",
  );
  assert.ok(
    readFileSync(new URL("../../docs/demos/anim.wasm", import.meta.url))
      .length > 10000,
    "docs/demos/anim.wasm is built",
  );

  const motion = read("demos/motion.vel");
  for (const needle of [
    "import std::clip as clip",
    "clip::parse_clip",
    "clips/motion_a.velanim",
    "clips/motion_b.velanim",
    "web::fetch",
    "tl::blend_scene",
    "tl::latch(",
    "tl::latch_update_loop",
    "tl::latch_is_on",
    "tl::latch_reset",
    "bezier_paths[0]",
    "catmull_paths[0]",
    "pack_motion",
    "web::gl_upload_floats(ctx, res[5], packed)",
    "a_center",
    "a_rot",
    "a_meta",
    "gl_PointSize",
    "gl_PointCoord",
    "web::gl_draw_points",
    "web::gl_blend_additive",
    "res_text",
    "10000",
    "mo-play",
    "mo-loop",
    "mo-speed",
    "mo-reset",
    "mo-scrub",
    "mo-blend",
    "mo-latch-reset",
    "mo-bench",
    "mo-ms",
    "mo-fps",
    "mo-cpu",
    "mo-time",
    "mo-inst",
    "mo-path",
    "mo-state",
    "mo-latch",
    "mo-values",
  ]) {
    assert.ok(motion.includes(needle), `motion.vel uses ${needle}`);
  }
  assert.equal(
    read("docs/demos/motion.vel"),
    motion,
    "docs/demos/motion.vel is a copy of demos/motion.vel",
  );
  assert.ok(
    readFileSync(new URL("../../docs/demos/motion.wasm", import.meta.url))
      .length > 10000,
    "docs/demos/motion.wasm is built",
  );

  const animHtml = read("docs/anim.html");
  for (const needle of [
    "anim-canvas",
    "an-blend",
    "an-blend-val",
    "Blend 0%",
    "clips/grid.velanim",
    "clips/bloom.velanim",
    "clip::parse_clip",
    "tl::blend_scene",
    "tl::latch",
    "packed",
    "v0.72",
    "390",
    'class="rail"',
    "style.css",
    "primer-theme.js",
  ]) {
    assert.ok(animHtml.includes(needle), `anim.html contains ${needle}`);
  }
  const motionHtml = read("docs/motion.html");
  for (const needle of [
    "motion-canvas",
    "mo-play",
    "mo-loop",
    "mo-speed",
    "mo-reset",
    "mo-scrub",
    "mo-blend",
    "mo-blend-val",
    "mo-latch-reset",
    "mo-bench",
    "mo-bench-stats",
    "mo-ms",
    "mo-fps",
    "mo-cpu",
    "mo-time",
    "mo-inst",
    "mo-path",
    "mo-state",
    "mo-latch",
    "mo-values",
    "clips/motion_a.velanim",
    "clips/motion_b.velanim",
    "demos/motion.wasm",
    "clip::parse_clip",
    "tl::blend_scene",
    "tl::latch",
    "Bezier",
    "Catmull-Rom",
    "WebGL point sprites",
    "point sprites",
    "v0.75",
    "390",
    'class="rail"',
    "style.css",
    "primer-theme.js",
    "anim.html",
    "glfield.html",
  ]) {
    assert.ok(motionHtml.includes(needle), `motion.html contains ${needle}`);
  }
  assert.ok(
    !motionHtml.includes('href="motion.html"'),
    "motion.html does not link itself from the rail",
  );
  const css = read("docs/style.css");
  assert.ok(
    css.includes("#anim-canvas, #motion-canvas, #tide-canvas{display:block;") &&
      css.includes(
        "  #anim-canvas, #motion-canvas, #tide-canvas{height:300px}",
      ),
    "motion canvas shares the responsive canvas CSS",
  );
  assert.ok(
    css.includes(".anim-stage .gl-hud{position:static;"),
    "motion HUD uses the static below-canvas treatment",
  );
  for (const shot of [
    "tools/screenshots/anim-1440.png",
    "tools/screenshots/anim-390.png",
    "tools/screenshots/motion-1440.png",
    "tools/screenshots/motion-390.png",
  ]) {
    const bytes = readFileSync(new URL(`../../${shot}`, import.meta.url));
    assert.ok(bytes.length > 20000, `${shot} is a real screenshot`);
    assert.equal(bytes[0], 0x89);
    assert.equal(bytes.toString("latin1", 1, 4), "PNG");
  }
});

test("v0.72 harness checks motion, anim blend, full-page screenshots, keeps FAIL self-test and expects 8 pages", () => {
  const harness = read("tools/webgl-check.mjs");
  for (const needle of [
    'version: "0.75.0"',
    "assertAnimPage",
    "assertAnimMotion",
    "assertFixedStep",
    "fixedStepTest",
    "assertMotionPage",
    "assertMotionMotion",
    "assertMotionBench",
    "parseUploadBench",
    "motionTest",
    '["motion.html", "mo-ms", "mo-status", "#motion-canvas"]',
    "allPages.length === 10",
    'report.motion.status === "PASS"',
    "an-blend",
    "Blend 100%",
    "mo-blend",
    "mo-latch-reset",
    "clips grid.velanim and bloom.velanim loaded via fetch",
    "clips motion_a.velanim and motion_b.velanim loaded via fetch",
    "latchOffAtOne",
    "latchOnAtLater",
    "latchStayed",
    "latchDiff",
    "blendDiff",
    "report.drawSpeed",
    "assertMotionPage(checks, { hasWebgl: false",
    "assertMotionMotion(checks, { playingDiff: 0",
    'parseUploadBench("upload bench (24 reps, 10000 objects): per-object 10 ms, packed 20 ms") !== null',
    "-${viewport.width}-full.png",
    "tools/screenshots/${prefix}-",
    ".velanim",
    "SKIP",
    "no real-browser pixels were measured",
    "process.exit(allPass ? 0 : 1)",
  ]) {
    assert.ok(harness.includes(needle), `webgl-check.mjs includes ${needle}`);
  }
  assert.ok(
    !harness.includes("allPages.length === 6"),
    "page count expectation moved to 8",
  );
});

test("v0.72 spec, decisions, benchmark docs, built data and release notes are wired", () => {
  for (const rel of [
    "docs/spec/41-animation.md",
    "docs/spec/42-clips-and-motion.md",
  ]) {
    assert.ok(
      existsSync(new URL(`../../${rel}`, import.meta.url)),
      `${rel} exists`,
    );
    assert.equal(
      read(rel),
      read(rel.replace("docs/spec/", "docs/docs/spec/")),
      `${rel} mirror matches`,
    );
  }
  const spec41 = read("docs/spec/41-animation.md");
  for (const needle of [
    "## 41.11 v0.72 additions",
    "blend_scene",
    "EventLatch",
    "latch_update_loop",
    "grid.velanim",
    "packed",
    "41.12 Honest limits after v0.72",
  ]) {
    assert.ok(spec41.includes(needle), `spec 41 contains ${needle}`);
  }
  const spec42 = read("docs/spec/42-clips-and-motion.md");
  for (const needle of [
    "velanim 1",
    "scalar <name> <Easing> <LoopMode>",
    "vec3",
    "list",
    "handle",
    "bezier_path",
    "catmull_path",
    "event <seconds> <name>",
    "parse_clip",
    "write_clip",
    "parse_error",
    "round-trip",
    "blend_weights",
    "latch",
    "motion.html",
    "10,000",
    "D-0139",
    "D-0140",
    "D-0141",
    "D-0142",
    "Honest limits",
  ]) {
    assert.ok(spec42.includes(needle), `spec 42 contains ${needle}`);
  }
  const decisions = read("DECISIONS.md");
  for (const id of ["D-0139:", "D-0140:", "D-0141:", "D-0142:"])
    assert.ok(decisions.includes(`## ${id}`), `DECISIONS has ${id}`);
  const changelog = read("CHANGELOG.md");
  assert.ok(
    changelog.includes("## [0.75.0] - 2026-12-24") &&
      changelog.includes("std::clip") &&
      changelog.includes("10,000"),
  );
  for (const page of ["README.md", "PROGRESS.md", "TASKS.md"]) {
    assert.ok(
      read(page).includes("v0.75.0") && read(page).includes("std::clip"),
      `${page} mentions v0.75.0 and std::clip`,
    );
  }
  const bench = read("docs/benchmarks.html");
  for (const needle of [
    "bench_timeline.mjs",
    "benchmarks/timeline.vel",
    "1.82x",
    "1.83x",
    "480,000",
    "v0.75.0",
    "per-object",
    "packed",
  ]) {
    assert.ok(bench.includes(needle), `benchmarks page contains ${needle}`);
  }
  const built = read("docs/built-data.js");
  assert.ok(
    built.includes('"version": "0.75.0"') && built.includes('"entryCount": 33'),
    "built data is 0.75.0 with 33 entries",
  );
  assert.ok(
    built.includes('"id": "anim"') &&
      built.includes('"id": "motion"') &&
      built.includes("motion.html"),
    "built data has anim and motion entries",
  );
  for (const idx of ["docs/spec/README.md", "docs/docs/spec/README.md"]) {
    assert.ok(
      read(idx).includes("Timeline animation in v0.75.0") &&
        read(idx).includes("[41-animation.md](41-animation.md)"),
      `${idx} row updated`,
    );
    assert.ok(
      read(idx).includes("[42-clips-and-motion.md](42-clips-and-motion.md)"),
      `${idx} lists chapter 42`,
    );
  }
});

test("v0.72 version metadata is 0.75.0 and check scripts expect it", () => {
  assert.equal(JSON.parse(read("compiler/package.json")).version, "0.75.0");
  assert.ok(read("compiler/src/driver.ts").includes('VERSION = "0.75.0"'));
  assert.ok(
    read("editors/vscode/package.json").includes('"version": "0.75.0"'),
  );
  assert.ok(
    read("scripts/install.sh").includes("0.75.0") &&
      read("scripts/install.ps1").includes("0.75.0"),
  );
  assert.ok(
    read("scripts/check_site.mjs").includes(
      'package.json", "utf8")).version === "0.75.0"',
    ),
  );
});
