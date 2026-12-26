// v0.82.0 tests: synthesized studio soundtrack, WebM/MP4 format and sound
// controls, committed MP4 clips with Opus audio, and the phone-width guard.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { createRequire } from "node:module";
import { existsSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";

const root = join(import.meta.dirname, "..", "..");
const read = (p: string) => readFileSync(join(root, p), "utf8");
const require = createRequire(join(root, "compiler", "package.json"));

function gallery(): any {
  const text = read("docs/studio-gallery-data.js");
  return JSON.parse(text.slice(text.indexOf("{"), text.lastIndexOf(";")));
}

function soundModule(): any {
  const mod = require(join(root, "docs", "studio-sound.js"));
  delete require.cache[require.resolve(join(root, "docs", "studio-sound.js"))];
  return mod;
}

test("v0.82.0 studio soundtrack renders deterministic 8 s stereo 48 kHz PCM with peak 0.5 and a clean seam", () => {
  const sound = soundModule();
  assert.deepEqual(sound.SCENES, ["sunset", "rain", "ember", "orbit"], "four scene soundtracks exist");
  assert.equal(sound.SAMPLE_RATE, 48000);
  assert.equal(sound.SECONDS, 8);
  assert.equal(sound.FADE_END_SECONDS, 7.80, "fade ends at 7.80 s so the seam probe sits at background");
  const expectedRms: Record<string, number> = { sunset: 0.1354, rain: 0.1398, ember: 0.1587, orbit: 0.1518 };
  const all: Record<string, unknown> = {};
  for (const scene of sound.SCENES) {
    const r = sound.render(scene, { sampleRate: 48000 });
    const channels: Float32Array[] = [r.left, r.right];
    assert.equal(r.channels, 2, scene + " is stereo");
    assert.equal(r.sampleRate, 48000);
    assert.equal(r.frames, 384000, scene + " holds 8 s at 48 kHz");
    assert.equal(channels[0].length, 384000, scene + " left channel holds 384,000 frames");
    assert.equal(channels[1].length, 384000, scene + " right channel holds 384,000 frames");
    assert.ok(Math.abs(r.peak - 0.5) < 1e-4, scene + " reports peak 0.5 (-6 dBFS), got " + r.peak);
    assert.ok(Math.abs(r.rms - expectedRms[scene]) < 0.0005, scene + " RMS is " + expectedRms[scene] + ", got " + r.rms);
    assert.ok(r.rms > 0.1, scene + " is audible, not silence");
    let peak = 0;
    let sum = 0;
    for (let i = 0; i < channels[0].length; i++) {
      const l = channels[0][i];
      const rt = channels[1][i];
      assert.ok(Number.isFinite(l) && Number.isFinite(rt), scene + " sample is finite");
      peak = Math.max(peak, Math.abs(l), Math.abs(rt));
      sum += l * l + rt * rt;
    }
    const rms = Math.sqrt(sum / (channels[0].length * 2));
    assert.ok(Math.abs(peak - 0.5) < 1e-4, scene + " peak is normalized to 0.5 (-6 dBFS), got " + peak);
    assert.ok(Math.abs(rms - expectedRms[scene]) < 0.0005, scene + " measured RMS matches " + expectedRms[scene]);
    for (let c = 0; c < 2; c++) {
      const ch = channels[c];
      assert.ok(Math.abs(ch[0]) < 0.001, scene + " channel " + c + " starts at silence");
      assert.ok(Math.abs(ch[ch.length - 1]) < 0.001, scene + " channel " + c + " ends at silence for a clean loop seam");
      assert.ok(Math.abs(ch[Math.round(7.85 * 48000)]) < 0.002, scene + " is faded out before 7.85 s");
    }
    // Deterministic: a second render yields identical samples.
    const again = sound.render(scene, { sampleRate: 48000 });
    let identical = true;
    for (let i = 0; i < channels[0].length; i += 997) {
      if (again.left[i] !== channels[0][i] || again.right[i] !== channels[1][i]) identical = false;
    }
    assert.ok(identical, scene + " render is deterministic");
    all[scene] = r;
  }
  assert.notDeepEqual(Array.from(sound.render("sunset", { sampleRate: 48000 }).left.subarray(0, 4000)), Array.from(sound.render("rain", { sampleRate: 48000 }).left.subarray(0, 4000)), "scenes have different soundtracks");
  const src = read("docs/studio-sound.js");
  assert.ok(src.includes("FADE_END_SECONDS = 7.80") && src.includes("PEAK_TARGET = 0.5") && src.includes("FADE_IN_SECONDS = 0.45"), "sound module keeps the shared fade constants");
  assert.ok(src.includes("No samples, no microphone, no network"), "sound module states its honest scope");
});

test("v0.82.0 studio format and sound controls are wired through the compiler and all four scenes", () => {
  const html = read("docs/studio.html");
  assert.ok(/id="st-format"[\s\S]*?<option value="webm" selected>[\s\S]*?<option value="mp4">/.test(html), "format selector defaults to WebM and offers MP4");
  assert.ok(/id="st-audio"[\s\S]*?<option value="on" selected>[\s\S]*?<option value="off">/.test(html), "sound selector defaults to on and offers off");
  assert.ok(/<script src="studio-sound\.js"><\/script>/.test(html), "studio page loads the soundtrack module");
  for (const needle of ["Opus soundtrack", "Cannot record:", "not H.264 or AAC", "GIF export is always silent", "no server-side encoding", "fade out to 7.80 s"])
    assert.ok(html.includes(needle), "studio page explains: " + needle);
  assert.ok(!html.includes("no MP4"), "studio page no longer claims it has no MP4 output");
  assert.ok(html.includes('id="st-hint-size"') && !html.includes("615x380") && !html.includes("610x380"), "studio recorder prose points to the live measured canvas hint and quotes no stale fixed size");
  const css = read("docs/style.css");
  assert.ok(css.includes(".st-format-row{") && css.includes(".st-select-inline{"), "style.css has format/sound selector rules");
  assert.ok(css.includes(".st-format-row label{flex:0 0 100%}") && css.includes(".st-select-inline{flex:1 1 100%; width:100%}"), "style.css has 520 px phone rules for the format/sound selects");

  const web = read("compiler/src/web.ts");
  for (const entry of ['record_config: { params: ["Node", "String", "String", "String"], ret: "Unit" }', 'record_name: { params: ["Node"], ret: "String" }', 'record_audio: { params: ["Node"], ret: "Int" }'])
    assert.ok(web.includes(entry), "web.ts declares " + entry);
  const host = read("docs/velith.js");
  assert.equal(host, read("demos/velith.js"), "recording host stays identical in docs and demos");
  for (const needle of [
    "web_record_config: function (nodeHandle, formatPtr, scenePtr, audioPtr)",
    "web_record_name: function (nodeHandle)",
    "web_record_audio: function (nodeHandle)",
    "VelithStudioSound",
    "createMediaStreamDestination",
    "video/mp4",
    "video/webm",
    "video/mp4;codecs=vp9,opus",
    "video/webm;codecs=vp9,opus",
    "var recordConfigs = new Map()",
    "function recordAudioStop(rec)",
    "rec.recorder = new MR(rec.stream, options)",
    "rec.recorderStarted = false",
    'This browser cannot record " + (wantsMp4 ? "MP4" : "WebM") + " video."',
  ])
    assert.ok(host.includes(needle), "velith.js has " + needle);
  const scenes: Array<[string, string, number, string]> = [
    ["demos/studio.vel", "sunset", 114215, "(7.80 - t) / 0.45"],
    ["demos/studio_rain.vel", "rain", 113713, "(7.10 - t) / 0.45"],
    ["demos/studio_ember.vel", "ember", 113688, "(7.10 - t) / 0.45"],
    ["demos/studio_orbit.vel", "orbit", 113341, "(7.10 - t) / 0.45"],
  ];
  for (const [vel, id, wasmBytes, fade] of scenes) {
    const src = read(vel);
    assert.equal(read(`docs/demos/${vel.slice("demos/".length)}`), src, vel + " source copy matches");
    assert.ok(src.includes(`web::record_config(c, fmt, "${id}", aud)`), vel + " configures format and scene soundtrack");
    assert.ok(src.includes("web::record_name(c)") && src.includes("web::record_audio(c)"), vel + " reports the real file name and audio state");
    assert.ok(src.includes("web::get_value") && src.includes("st-format") && src.includes("st-audio"), vel + " reads the format and sound selects");
    assert.ok(src.includes("rec_start_ms[0] = 0") && src.includes("rec_start_ms[0] = time::now_ms"), vel + " starts the recorder with frame 0");
    assert.ok(src.includes(fade), vel + " loop fade ends earlier");
    const wasmPath = `docs/demos/${vel.slice("demos/".length).replace(/\.vel$/, ".wasm")}`;
    assert.equal(statSync(join(root, wasmPath)).size, wasmBytes, wasmPath + " byte size");
  }
});

test("v0.82.0 committed WebM and MP4 clips carry real Opus audio and the pure Node checks pass", () => {
  const data = gallery();
  assert.equal(data.entryCount, 4);
  const expected: Record<string, { webm: number; mp4: number; gif: number; wf: number; mf: number }> = {
    sunset: { webm: 1186296, mp4: 1196600, gif: 935460, wf: 240, mf: 239 },
    rain: { webm: 1765685, mp4: 1757444, gif: 1870730, wf: 240, mf: 238 },
    ember: { webm: 882733, mp4: 863976, gif: 682355, wf: 239, mf: 239 },
    orbit: { webm: 932198, mp4: 939457, gif: 567654, wf: 239, mf: 239 },
  };
  for (const [id, want] of Object.entries(expected)) {
    const entry = data.entries.find((e: any) => e.id === id);
    assert.ok(entry, id + " gallery entry exists");
    for (const [kind, ext] of [["webm", "webm"], ["mp4", "mp4"], ["gif", "gif"]] as Array<[string, string]>) {
      const rel = `docs/assets/studio-${id}-loop.${ext}`;
      assert.ok(existsSync(join(root, rel)), rel + " exists");
      assert.equal(statSync(join(root, rel)).size, (want as any)[kind], rel + " byte size matches the gallery");
      assert.equal(entry[kind].bytes, (want as any)[kind], id + " gallery " + kind + " bytes match disk");
    }
    assert.equal(entry.webm.frames, want.wf, id + " WebM frames");
    assert.equal(entry.mp4.frames, want.mf, id + " MP4 frames");
    assert.equal(entry.webm.width, 610);
    assert.equal(entry.webm.height, 380);
    assert.equal(entry.mp4.width, 610);
    assert.equal(entry.mp4.height, 380);
    assert.equal(entry.webm.codec, "V_VP9");
    assert.equal(entry.mp4.codec, "vp9");
    assert.equal(entry.mp4.brand, "isom", "MP4 ftyp brand is isom");
    assert.equal(entry.mp4.hasMoov, true);
    assert.equal(entry.mp4.hasMdat, true);
    assert.ok(entry.mp4.durationSeconds > 7.9 && entry.mp4.durationSeconds < 8.1, id + " MP4 duration is about 8 s");
    assert.ok(entry.webm.seam.diffFraction <= 0.02 && entry.mp4.seam.diffFraction <= 0.02, id + " WebM and MP4 seams are at most 2%");
    for (const kind of ["webm", "mp4"]) {
      const audio = entry[kind].audio;
      assert.ok(/opus/i.test(audio.codec), id + " " + kind + " audio codec is Opus, got " + audio.codec);
      assert.equal(audio.channels, 2, id + " " + kind + " audio is stereo");
      assert.equal(audio.sampleRate, 48000, id + " " + kind + " audio is 48 kHz");
      assert.ok(audio.meanDb > -40, id + " " + kind + " audio is audible, got " + audio.meanDb + " dB");
      assert.ok(audio.maxDb <= 0, id + " " + kind + " audio does not clip, got " + audio.maxDb + " dB");
    }
    assert.equal(entry.mp4.audio.samples, 133, id + " MP4 holds 133 Opus audio samples");
    const mp4 = readFileSync(join(root, `docs/assets/studio-${id}-loop.mp4`));
    assert.equal(mp4.subarray(4, 8).toString("latin1"), "ftyp", "MP4 starts with a box size then ftyp");
    assert.equal(entry.downloads.length, 3, id + " offers three downloads");
    assert.deepEqual(entry.downloads.map((d: any) => d.kind), ["WebM", "MP4", "GIF"], id + " download kinds include MP4");
  }
  const src = read("scripts/studio_gallery_data.mjs");
  for (const needle of ["export function parseMp4Bytes", "export function parseWebmBytes", "tfhd", "trun", "A_OPUS", "volumedetect", "committed WebM must carry a stereo 48 kHz Opus audio track"])
    assert.ok(src.includes(needle), "studio_gallery_data.mjs has " + needle);
  const pack = spawnSync(process.execPath, ["scripts/check_studio_pack.mjs"], { cwd: root, encoding: "utf8" });
  assert.equal(pack.status, 0, "check_studio_pack passes: " + pack.stderr);
  assert.ok(pack.stdout.includes("211 checks across 4 WebM clips, 4 MP4 clips (with audio), 4 GIF clips and the generated studio gallery"), "pack check reports 211 checks with MP4 audio: " + pack.stdout);
});

test("v0.82.0 harness and check_site guard MP4 audio, phone width and honest limits", () => {
  const harness = read("tools/webgl-check.mjs");
  for (const needle of [
    'version: "0.84.0"',
    "async function sitePhoneTest(browser, base)",
    "report.phoneWidth = await sitePhoneTest(browser, base)",
    'report.phoneWidth.status === "PASS"',
    "phone width ${width}px: every site page fits the viewport with no sideways scroll",
    "for (const width of [390, 320])",
    'readdirSync(docs).filter((f) => f.endsWith(".html"))',
    'for (const fmt of ["webm", "mp4"])',
    'await page.selectOption("#st-format", fmt)',
    'await page.selectOption("#st-audio", "on")',
    "carries a real stereo 48 kHz Opus track",
    "audio is audible and does not clip",
    'clipHead.subarray(4, 8).toString("latin1") === "ftyp"',
    "clip.audio.meanDb > -40 && clip.audio.maxDb !== null && clip.audio.maxDb <= 0",
    'existingAudio.codec !== "opus"',
    "audioTrackInfo(committed)",
    "for (const sec of [7.9, 7.85, 7.8, 7.7])",
  ])
    assert.ok(harness.includes(needle), "webgl-check has " + needle);
  const site = read("scripts/check_site.mjs");
  for (const needle of [
    'const SITE_RELEASE = "0.82.0";',
    'compiler version must be 0.84.0',
    '"st-format", "st-audio"',
    "studio format and sound selectors are missing or do not default to WebM with sound on",
    "studio page does not load studio-sound.js for the scene soundtrack",
    'recording host is missing record_config, record_audio or record_name',
    "recording host does not wire the Web Audio soundtrack or MP4 recording",
    "studio soundtrack module is missing or has the wrong fade end",
    '["mp4", 50000, "MP4 clip"]',
    "committed studio ${scene} MP4 has no ftyp box",
    '"not H.264 or AAC"',
    '"always silent"',
  ])
    assert.ok(site.includes(needle), "check_site has " + needle);
  const ds = read("docs/design-system.html");
  assert.ok(ds.includes(".ds-main .Label{white-space:normal; overflow-wrap:anywhere; max-width:100%}"), "design-system wraps Primer labels on small screens");
});

test("v0.82.0 spec, decisions, docs, built data and version are wired", () => {
  const spec44 = read("docs/spec/44-running-fixed-point-and-tide.md");
  assert.equal(spec44, read("docs/docs/spec/44-running-fixed-point-and-tide.md"), "spec 44 mirror matches");
  for (const needle of [
    "44.14 v0.80.0 studio with sound and MP4, plus the phone-width guard",
    "VelithStudioSound",
    "FADE_END_SECONDS = 7.80",
    "createMediaStreamDestination",
    "web::record_config(c, fmt, scene, aud)",
    "Saved studio-<scene>-loop.webm|mp4",
    "brand `isom`",
    "1,186,296",
    "1,765,685",
    "882,733",
    "932,198",
    "1,196,600",
    "1,757,444",
    "863,976",
    "939,457",
    "211 checks",
    "All 56 pages fit at 390 px",
    "sitePhoneTest",
    "white-space:normal; overflow-wrap:anywhere; max-width:100%",
    "not H.264/AAC",
    "synthesized, not recorded audio",
  ])
    assert.ok(spec44.includes(needle), "spec 44 has " + needle);
  const spec42 = read("docs/spec/42-clips-and-motion.md");
  assert.equal(spec42, read("docs/docs/spec/42-clips-and-motion.md"), "spec 42 mirror matches");
  assert.ok(spec42.includes("42.20 v0.80.0 studio soundtracks, MP4 recording and phone-width guard (D-0170 to D-0173)"));
  assert.ok(read("docs/spec/README.md") === read("docs/docs/spec/README.md"), "spec README mirror matches");
  assert.ok(read("docs/spec/README.md").includes("44.14") && read("docs/spec/README.md").includes("42.20"), "spec index lists 44.14 and 42.20");
  const decisions = read("DECISIONS.md");
  for (const id of ["D-0170:", "D-0171:", "D-0172:", "D-0173:"]) assert.ok(decisions.includes("## " + id), "DECISIONS has " + id);
  assert.ok(decisions.includes("createMediaStreamDestination") && decisions.includes("sitePhoneTest") && decisions.includes("isom"), "DECISIONS records audio wiring, MP4 and the phone guard");
  const changelog = read("CHANGELOG.md");
  assert.ok(changelog.includes("## [0.80.0] - 2026-12-25") && changelog.includes("sitePhoneTest") && changelog.includes("1,196,600") && changelog.includes("Opus soundtrack") && changelog.includes("211 checks"), "CHANGELOG records v0.82.0");
  const readme = read("README.md");
  assert.ok(readme.includes("## What works today (v0.84.0)") && changelog.includes("Studio with sound and MP4") && changelog.includes("sitePhoneTest"), "README and CHANGELOG record v0.84.0 and the v0.80 history");
  assert.ok(read("PROGRESS.md").includes("Last update: 2026-12-25 (v0.82.0)") && read("PROGRESS.md").includes('v0.80.0 is "studio with sound and MP4"'), "PROGRESS records v0.82.0");
  assert.ok(read("TASKS.md").includes("## Release v0.80.0 Studio with sound and MP4 (2026-12-25)"), "TASKS records v0.82.0");
  const built = read("docs/built-data.js");
  assert.ok(built.includes('"version": "0.84.0"') && built.includes('"entryCount": 34'), "built data is 0.84.0 with 34 entries");
  assert.ok(built.includes("113,341") || built.includes("113341"), "built data lists the rebuilt orbit wasm size");
  assert.equal(JSON.parse(read("compiler/package.json")).version, "0.84.0");
  assert.ok(read("compiler/src/driver.ts").includes('VERSION = "0.84.0"'));
  assert.ok(read("editors/vscode/package.json").includes('"version": "0.84.0"'));
  assert.ok(read("scripts/install.sh").includes("0.84.0") && read("scripts/install.ps1").includes("0.84.0"));
  for (const page of ["docs/index.html", "docs/studio.html", "docs/studio-gallery.html", "docs/start.html"])
    assert.ok(read(page).includes("0.82.0"), page + " is at 0.82.0");
  assert.equal(gallery().version, "0.84.0");
  assert.ok(read("docs/studio-gallery.html").includes("Download MP4") && read("docs/studio-gallery.html").includes("not H.264 or AAC"), "gallery page shows MP4 downloads and honest codec limits");
  assert.ok(read("docs/studio.html").includes("studio-sound.js") && read("docs/studio.html").includes("st-format"), "studio page embeds the new recorder controls");
});
