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

fn show3(name: String, v: m::Vec3) {
    print(name + "=" + str(r(v.x)) + "," + str(r(v.y)) + "," + str(r(v.z)))
}

fn showl(name: String, v: List<Float>) {
    var text = name + "="
    var i = 0
    while i < len(v) {
        if i > 0 {
            text = text + ","
        }
        text = text + str(r(v[i]))
        i = i + 1
    }
    print(text)
}

fn main() {
    show("linear.0", tl::ease(tl::Easing::Linear, 0.0))
    show("linear.25", tl::ease(tl::Easing::Linear, 0.25))
    show("linear.5", tl::ease(tl::Easing::Linear, 0.5))
    show("linear.75", tl::ease(tl::Easing::Linear, 0.75))
    show("linear.1", tl::ease(tl::Easing::Linear, 1.0))
    show("easein.25", tl::ease(tl::Easing::EaseIn, 0.25))
    show("easein.5", tl::ease(tl::Easing::EaseIn, 0.5))
    show("easein.75", tl::ease(tl::Easing::EaseIn, 0.75))
    show("easeout.25", tl::ease(tl::Easing::EaseOut, 0.25))
    show("easeout.5", tl::ease(tl::Easing::EaseOut, 0.5))
    show("easeout.75", tl::ease(tl::Easing::EaseOut, 0.75))
    show("easeinout.25", tl::ease(tl::Easing::EaseInOut, 0.25))
    show("easeinout.5", tl::ease(tl::Easing::EaseInOut, 0.5))
    show("easeinout.75", tl::ease(tl::Easing::EaseInOut, 0.75))
    show("cubic.25", tl::ease(tl::Easing::Cubic, 0.25))
    show("cubic.5", tl::ease(tl::Easing::Cubic, 0.5))
    show("cubic.75", tl::ease(tl::Easing::Cubic, 0.75))
    show("spring.0", tl::ease(tl::Easing::Spring, 0.0))
    show("spring.25", tl::ease(tl::Easing::Spring, 0.25))
    show("spring.5", tl::ease(tl::Easing::Spring, 0.5))
    show("spring.75", tl::ease(tl::Easing::Spring, 0.75))
    show("spring.1", tl::ease(tl::Easing::Spring, 1.0))
    show("clamp.low", tl::ease(tl::Easing::Linear, -2.0))
    show("clamp.high", tl::ease(tl::Easing::Linear, 3.0))

    var keys: List<tl::Keyframe> = []
    push(keys, tl::key(0.0, 0.0))
    push(keys, tl::key(1.0, 10.0))
    push(keys, tl::key(2.0, 4.0))
    let once = tl::scalar_track(keys, tl::Easing::Linear, tl::LoopMode::Once)
    show("once.below", tl::sample_track(once, -5.0))
    show("once.t0", tl::sample_track(once, 0.0))
    show("once.mid", tl::sample_track(once, 0.5))
    show("once.t1", tl::sample_track(once, 1.0))
    show("once.mid2", tl::sample_track(once, 1.5))
    show("once.t2", tl::sample_track(once, 2.0))
    show("once.above", tl::sample_track(once, 9.0))

    let eased = tl::scalar_track(keys, tl::Easing::EaseIn, tl::LoopMode::Once)
    show("eased.mid", tl::sample_track(eased, 0.5))
    let looped = tl::scalar_track(keys, tl::Easing::Linear, tl::LoopMode::Loop)
    show("loop.wrap", tl::sample_track(looped, 2.5))
    show("loop.edge", tl::sample_track(looped, 4.0))
    let ping = tl::scalar_track(keys, tl::Easing::Linear, tl::LoopMode::PingPong)
    show("ping.reflect", tl::sample_track(ping, 2.5))
    show("ping.peak", tl::sample_track(ping, 3.0))
    show("ping.end", tl::sample_track(ping, 4.0))

    var vkeys: List<tl::Vec3Keyframe> = []
    push(vkeys, tl::vec3_key(0.0, m::vec3(0.0, 0.0, 0.0)))
    push(vkeys, tl::vec3_key(2.0, m::vec3(4.0, 8.0, 12.0)))
    let vt = tl::vec3_track(vkeys, tl::Easing::Linear, tl::LoopMode::Once)
    show3("vec.below", tl::sample_vec3_track(vt, -1.0))
    show3("vec.mid", tl::sample_vec3_track(vt, 1.0))
    show3("vec.above", tl::sample_vec3_track(vt, 5.0))
    let vet = tl::vec3_track(vkeys, tl::Easing::EaseIn, tl::LoopMode::Once)
    show3("vec.eased", tl::sample_vec3_track(vet, 1.0))

    var lkeys: List<tl::ListKeyframe> = []
    push(lkeys, tl::list_key(0.0, [0.0, 10.0]))
    push(lkeys, tl::list_key(2.0, [4.0, 20.0]))
    let lt = tl::list_track(lkeys, tl::Easing::Linear, tl::LoopMode::Once)
    showl("list.below", tl::sample_list_track(lt, -3.0))
    showl("list.mid", tl::sample_list_track(lt, 1.0))
    showl("list.t2", tl::sample_list_track(lt, 2.0))
    showl("list.above", tl::sample_list_track(lt, 9.0))

    var clock = tl::clock_new(1.5, true)
    clock = tl::clock_advance(clock, 2.0)
    show("clock.t1", clock.time)
    show("clock.d1", clock.delta)
    clock = tl::clock_pause(clock)
    clock = tl::clock_advance(clock, 1.0)
    show("clock.paused.t", clock.time)
    show("clock.paused.d", clock.delta)
    clock = tl::clock_seek(clock, 5.0)
    show("clock.seek", clock.time)
    clock = tl::clock_resume(clock)
    clock = tl::clock_set_speed(clock, 0.5)
    clock = tl::clock_advance(clock, 2.0)
    show("clock.t2", clock.time)
    show("clock.d2", clock.delta)
    show("clock.wrap", tl::clock_time_at(clock, 4.0))

    var sk2: List<tl::Keyframe> = []
    push(sk2, tl::key(0.0, 0.0))
    push(sk2, tl::key(1.0, 4.0))
    let st2 = tl::scalar_track(sk2, tl::Easing::EaseIn, tl::LoopMode::Once)
    var scalars: List<tl::ScalarTrack> = []
    push(scalars, once)
    push(scalars, st2)
    var vectors: List<tl::Vec3Track> = []
    push(vectors, vt)
    var lists: List<tl::ListTrack> = []
    push(lists, lt)
    let sc = tl::scene(scalars, vectors, lists)
    let sample = tl::sample_scene(sc, 0.5)
    show("scene.s0", sample.scalars[0])
    show("scene.s1", sample.scalars[1])
    show3("scene.v0", sample.vectors[0])
    showl("scene.l0", sample.lists[0])
    let empty = tl::sample_scene(tl::empty_scene(), 1.0)
    show("scene.empty", 1.0 * 0.0 + float(len(empty.scalars)))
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

function near(actual: string, want: number, label: string) {
  const got = Number(actual);
  assert.ok(Number.isFinite(got), `${label} is a number: ${actual}`);
  assert.ok(Math.abs(got - want) < 0.000003, `${label}: got ${got}, want ${want}`);
}

test("v0.71 easing curves hit exact known values on C and Wasm", () => {
  const native = runVelith(PROGRAM, "timeline-ease.vel");
  assert.equal(native.status, 0, native.stderr);
  const wasm = runVelithWasm(PROGRAM, "timeline-ease.vel");
  const c = parse(native.stdout);
  const w = parse(wasm.output);
  assert.deepEqual(w, c, "C and Wasm agree on every timeline value");
  const expected: Record<string, number> = {
    "linear.0": 0, "linear.25": 0.25, "linear.5": 0.5, "linear.75": 0.75, "linear.1": 1,
    "easein.25": 0.0625, "easein.5": 0.25, "easein.75": 0.5625,
    "easeout.25": 0.4375, "easeout.5": 0.75, "easeout.75": 0.9375,
    "easeinout.25": 0.125, "easeinout.5": 0.5, "easeinout.75": 0.875,
    "cubic.25": 0.015625, "cubic.5": 0.125, "cubic.75": 0.421875,
    "spring.0": 0, "spring.25": 0.8174105, "spring.5": 1.0876975, "spring.75": 1.0641366, "spring.1": 1,
    "clamp.low": 0, "clamp.high": 1,
  };
  for (const [key, want] of Object.entries(expected)) near(c[key]!, want, key);
  assert.ok(Number(c["spring.5"]) > 1, "Spring overshoots past 1 before settling");
});

test("v0.71 scalar interpolation clamps outside keys, hits keys exactly and obeys easing and loop modes", () => {
  const native = runVelith(PROGRAM, "timeline-scalar.vel");
  assert.equal(native.status, 0, native.stderr);
  const c = parse(native.stdout);
  const expected: Record<string, number> = {
    "once.below": 0, "once.t0": 0, "once.mid": 5, "once.t1": 10, "once.mid2": 7,
    "once.t2": 4, "once.above": 4, "eased.mid": 2.5,
    "loop.wrap": 5, "loop.edge": 0,
    "ping.reflect": 7, "ping.peak": 10, "ping.end": 0,
  };
  for (const [key, want] of Object.entries(expected)) near(c[key]!, want, key);
});

test("v0.71 vec3 and list interpolation hit keys exactly and clamp outside the key range", () => {
  const native = runVelith(PROGRAM, "timeline-vec.vel");
  assert.equal(native.status, 0, native.stderr);
  const c = parse(native.stdout);
  assert.equal(c["vec.below"], "0,0,0");
  assert.equal(c["vec.mid"], "2,4,6");
  assert.equal(c["vec.above"], "4,8,12");
  assert.equal(c["vec.eased"], "1,2,3");
  assert.equal(c["list.below"], "0,10");
  assert.equal(c["list.mid"], "2,15");
  assert.equal(c["list.t2"], "4,20");
  assert.equal(c["list.above"], "4,20");
});

test("v0.71 clock advances by scaled delta, pauses, seeks, changes speed and wraps", () => {
  const native = runVelith(PROGRAM, "timeline-clock.vel");
  assert.equal(native.status, 0, native.stderr);
  const c = parse(native.stdout);
  const expected: Record<string, number> = {
    "clock.t1": 3, "clock.d1": 3, "clock.paused.t": 3, "clock.paused.d": 0,
    "clock.seek": 5, "clock.t2": 6, "clock.d2": 1, "clock.wrap": 2,
  };
  for (const [key, want] of Object.entries(expected)) near(c[key]!, want, key);
});

test("v0.71 sample_scene samples every scalar, vec3 and list track at one time", () => {
  const native = runVelith(PROGRAM, "timeline-scene.vel");
  assert.equal(native.status, 0, native.stderr);
  const c = parse(native.stdout);
  near(c["scene.s0"]!, 5, "scene.s0");
  near(c["scene.s1"]!, 1, "scene.s1");
  assert.equal(c["scene.v0"], "1,2,3");
  assert.equal(c["scene.l0"], "1,12.5");
  near(c["scene.empty"]!, 0, "scene.empty");
});

test("v0.71 timeline module is registered in the compiler stdlib list and documented", () => {
  const modules = read("compiler/src/modules.ts");
  assert.ok(modules.includes('"timeline"'), "timeline is a known stdlib module");
  assert.ok(existsSync(new URL("../../stdlib/timeline.vel", import.meta.url)), "stdlib/timeline.vel exists");
});

test("v0.71 anim demo and page use timeline tracks, all six easings, controls and 2,400 instanced cubes", () => {
  const src = read("demos/anim.vel");
  for (const needle of [
    "import std::timeline as tl", "tl::sample_scene", "tl::clock_advance", "tl::clock_seek",
    "tl::clock_toggle", "tl::clock_set_loop", "tl::clock_set_speed", "tl::clock_time_at",
    "tl::Easing::Linear", "tl::Easing::EaseIn", "tl::Easing::EaseOut", "tl::Easing::EaseInOut",
    "tl::Easing::Cubic", "tl::Easing::Spring", "tl::LoopMode::Loop", "tl::LoopMode::PingPong",
    "tl::LoopMode::Once", "tl::vec3_track", "tl::list_track", "build_instances(initial_inst, 2400)",
    "web::gl_draw_indexed_instanced", "web::gl_draw_indexed", "web::gl_bind_vertex_array",
    "web::gl_framebuffer", "an-play", "an-loop", "an-speed", "an-reset", "an-scrub", "an-ms", "an-fps",
  ]) {
    assert.ok(src.includes(needle), `anim.vel uses ${needle}`);
  }
  assert.equal(read("docs/demos/anim.vel"), src, "docs/demos/anim.vel is a copy of demos/anim.vel");
  assert.ok(readFileSync(new URL("../../docs/demos/anim.wasm", import.meta.url)).length > 10000, "docs/demos/anim.wasm is built");
  const html = read("docs/anim.html");
  for (const needle of [
    "anim-canvas", "an-play", "an-loop", "an-speed", "an-reset", "an-scrub", "an-ms", "an-fps",
    "an-time", "an-inst", "an-path", "an-state", "an-values", "2400 inst", "demos/anim.wasm",
    "std::timeline", "v0.71", "390", 'class="rail"', "style.css", "primer-theme.js",
  ]) {
    assert.ok(html.includes(needle), `anim.html contains ${needle}`);
  }
  assert.ok(!html.includes('href="anim.html"'), "anim.html does not link itself from the rail");
  const css = read("docs/style.css");
  assert.ok(css.includes("#anim-canvas{display:block; width:100%") && css.includes(".anim-controls{"), "anim CSS keeps the stage treatment and controls");
});

test("v0.71 harness checks animation motion, paused frames, scrubbing and keeps a FAIL self-test", () => {
  const harness = read("tools/webgl-check.mjs");
  for (const needle of [
    'version: "0.71.0"', "assertAnimPage", "assertAnimMotion", "animationTest", "pixelDiff",
    "playingDiff > 0.01", "pausedDiff === 0", "scrubDiff > 0.01", "scrubValuesChanged",
    "pausedTimeSame", "scrubPausedAfter", 'anim.html", "an-ms"', "tools\", \"screenshots",
    'playingDiff: 0, playingTimeChanged: false, pausedTimeSame: false, pausedDiff: 0.25',
    'animInst: "1200 inst"', "allPages.length === 6", "report.animation.status === \"PASS\"",
  ]) {
    assert.ok(harness.includes(needle), `webgl-check.mjs includes ${needle}`);
  }
});

test("v0.71 spec chapter 41, mirrors, decisions and release notes are wired", () => {
  const spec = read("docs/spec/41-animation.md");
  assert.equal(read("docs/docs/spec/41-animation.md"), spec, "spec 41 mirror matches");
  for (const needle of [
    "# 41. Timeline animation", "D-0133", "D-0134", "Easing::Linear", "Easing::Spring",
    "Once", "Loop", "PingPong", "sample_scene", "clock_advance", "demos/anim.vel",
    "docs/anim.html", "2,400", "SwiftShader", "51.64%", "52.98%", "diff 0 pixels",
    "Honest limits", "not hardware GPU speed", "tools/screenshots/anim-1440.png",
  ]) {
    assert.ok(spec.includes(needle), `spec 41 contains ${needle}`);
  }
  for (const readme of ["docs/spec/README.md", "docs/docs/spec/README.md"]) {
    assert.ok(read(readme).includes("[41-animation.md](41-animation.md)"), `${readme} lists chapter 41`);
  }
  const changelog = read("CHANGELOG.md");
  assert.ok(changelog.includes("## [0.71.0] - 2026-12-23"), "CHANGELOG has 0.71.0");
  assert.ok(changelog.includes("not hardware GPU speed") && changelog.includes("51.64%"));
  const decisions = read("DECISIONS.md");
  assert.ok(decisions.includes("## D-0133:") && decisions.includes("## D-0134:"), "DECISIONS has D-0133/D-0134");
  assert.ok(read("README.md").includes("v0.71.0") && read("README.md").includes("stdlib/timeline.vel"));
  assert.ok(read("PROGRESS.md").includes("Last update: 2026-12-23 (v0.71.0)") && read("PROGRESS.md").includes("anim.html"));
  assert.ok(read("TASKS.md").includes("Release v0.71.0") && read("TASKS.md").includes("stdlib/timeline.vel"));
  const built = read("docs/built-data.js");
  assert.ok(built.includes('"version": "0.71.0"') && built.includes('"entryCount": 31'), "built data is version 0.71.0 with 31 entries");
  assert.ok(built.includes('"id": "anim"') && built.includes("stdlib/timeline.vel"), "built data lists the animation demo and module");
});

test("v0.71 version metadata, screenshots and harness fallback coverage are in place", () => {
  assert.equal(JSON.parse(read("compiler/package.json")).version, "0.71.0");
  assert.ok(read("compiler/src/driver.ts").includes('VERSION = "0.71.0"'));
  assert.ok(read("editors/vscode/package.json").includes('"version": "0.71.0"'));
  assert.ok(read("scripts/install.sh").includes("0.71.0") && read("scripts/install.ps1").includes("0.71.0"));
  assert.ok(read("scripts/check_site.mjs").includes('package.json", "utf8")).version === "0.71.0"'));
  for (const shot of ["tools/screenshots/anim-1440.png", "tools/screenshots/anim-390.png"]) {
    const bytes = readFileSync(new URL(`../../${shot}`, import.meta.url));
    assert.ok(bytes.length > 20000, `${shot} is a real screenshot`);
    assert.equal(bytes[0], 0x89);
    assert.equal(bytes.toString("latin1", 1, 4), "PNG");
  }
  const harness = read("tools/webgl-check.mjs");
  assert.ok(harness.includes('pagePath === "anim.html"') && harness.includes("repoScreenshot"));
  assert.ok(harness.includes("SKIP") && harness.includes("no real-browser pixels were measured"));
});
