// Build the real data for docs/studio-gallery.html and docs/studio.html's
// share pack from the committed files in this repository (v0.79.0).
// Clip sizes, frame counts, durations and GIF facts are measured from the
// files on disk; nothing here is typed by hand.

import { existsSync, readFileSync, statSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const defaultRoot = join(dirname(fileURLToPath(import.meta.url)), "..");

// Committed clips must close their loop seam at 2% or less of pixels.
export const SEAM_LIMIT = 0.02;

export const STUDIO_SCENES = [
  {
    id: "sunset",
    name: "Sunset crystal",
    label: "Sunset crystal",
    vel: "demos/studio.vel",
    wasm: "studio.wasm",
    proves:
      "Velith computes the fixed-step 1/60 s clock, spring rise, Bezier camera path, fixed-point blend weight and latch in real Wasm. The page records 240 fixed-step frames to a real WebM and 100 captured frames to a real GIF with no server.",
  },
  {
    id: "rain",
    name: "Cold night rain",
    label: "Cold night rain",
    vel: "demos/studio_rain.vel",
    wasm: "studio_rain.wasm",
    proves:
      "A second real Velith scene compiled from its own source runs without a page reload. Its cold rain shards and slow high drift record to both WebM and GIF from the same fixed-step clock.",
  },
  {
    id: "ember",
    name: "Warm ember ring",
    label: "Warm ember ring",
    vel: "demos/studio_ember.vel",
    wasm: "studio_ember.wasm",
    proves:
      "A third real Velith scene compiled from its own source. The warm ember ring and tight close orbit record to both WebM and GIF from the same fixed-step clock.",
  },
  {
    id: "orbit",
    name: "Slow orbit",
    label: "Slow orbit",
    vel: "demos/studio_orbit.vel",
    wasm: "studio_orbit.wasm",
    proves:
      "A fourth real Velith scene compiled from its own source. The camera makes one slow circular orbit around a lit cluster, so depth, parallax and motion show clearly in the clip while any single still frame hides them.",
  },
];

const TOP_IDS = new Set([0x18538067, 0x1549a966, 0x1654ae6b, 0x1f43b675, 0x1c53bb6b, 0x1254c367, 0x114d9b74]);

function readVint(buf, pos, keepMarker) {
  const first = buf[pos];
  if (first === undefined) throw new Error("unexpected end of file in EBML variable integer");
  let len = 1;
  let mask = 0x80;
  while (len <= 8 && !(first & mask)) {
    mask >>= 1;
    len++;
  }
  if (len > 8 || pos + len > buf.length) throw new Error("bad EBML variable integer at byte " + pos);
  if (keepMarker) {
    let v = 0;
    for (let i = 0; i < len; i++) v = v * 256 + buf[pos + i];
    return { value: v, len };
  }
  let v = first & (mask - 1);
  for (let i = 1; i < len; i++) v = v * 256 + buf[pos + i];
  const unknown = v === Math.pow(2, 7 * len) - 1;
  return { value: v, len, unknown };
}

function readUnsigned(buf, start, len) {
  let v = 0;
  for (let i = 0; i < len; i++) v = v * 256 + buf[start + i];
  return v;
}

function readFloat(buf, start, len) {
  if (len === 4) return buf.readFloatBE(start);
  if (len === 8) return buf.readDoubleBE(start);
  return readUnsigned(buf, start, len);
}

// Pure Node WebM/Matroska reader for the committed clips. MediaRecorder WebM
// files omit the Duration element, so duration comes from the packet times:
// last frame timestamp plus the last frame step, from time 0.
export function parseWebmBytes(buf) {
  const info = { magic: buf.subarray(0, 4).toString("hex"), bytes: buf.length, width: 0, height: 0, codec: "", frames: 0, firstPts: 0, lastPts: 0, durationSeconds: 0 };
  if (info.magic !== "1a45dfa3") throw new Error("missing EBML/WebM header magic");
  let pos = 0;
  let segStart = -1;
  let segEnd = buf.length;
  while (pos < buf.length) {
    const id = readVint(buf, pos, true);
    const size = readVint(buf, pos + id.len, false);
    pos += id.len + size.len;
    if (id.value === 0x18538067) {
      segStart = pos;
      if (!size.unknown) segEnd = Math.min(buf.length, pos + size.value);
      break;
    }
    if (size.unknown) throw new Error("unknown-size element before Segment");
    pos += size.value;
  }
  if (segStart < 0) throw new Error("WebM Segment element missing");
  let defaultDuration = 0;
  let infoDuration = 0;
  let timeScale = 1000000;
  const times = [];
  const parseTracks = (start, end) => {
    let q = start;
    while (q < end) {
      const id = readVint(buf, q, true);
      const sz = readVint(buf, q + id.len, false);
      q += id.len + sz.len;
      if (sz.unknown) throw new Error("unknown-size Tracks child");
      const ce = q + sz.value;
      if (ce > end) throw new Error("Tracks child overruns parent");
      if (id.value === 0xae) {
        let r = q;
        while (r < ce) {
          const cid = readVint(buf, r, true);
          const csz = readVint(buf, r + cid.len, false);
          r += cid.len + csz.len;
          const cs = r + csz.value;
          if (cid.value === 0x23e383) defaultDuration = readUnsigned(buf, r, csz.value);
          if (cid.value === 0xe0) {
            let v = r;
            while (v < cs) {
              const vid = readVint(buf, v, true);
              const vsz = readVint(buf, v + vid.len, false);
              v += vid.len + vsz.len;
              const ve = v + vsz.value;
              if (vid.value === 0xb0) info.width = readUnsigned(buf, v, vsz.value);
              if (vid.value === 0xba) info.height = readUnsigned(buf, v, vsz.value);
              v = ve;
            }
          }
          if (cid.value === 0x86) info.codec = buf.subarray(r, cs).toString("latin1").replace(/\0+$/, "");
          r = cs;
        }
      }
      q = ce;
    }
  };
  const parseInfo = (start, end) => {
    let q = start;
    while (q < end) {
      const id = readVint(buf, q, true);
      const sz = readVint(buf, q + id.len, false);
      q += id.len + sz.len;
      const ce = q + sz.value;
      if (id.value === 0x2ad7b1) timeScale = readUnsigned(buf, q, sz.value);
      if (id.value === 0x4489) infoDuration = readFloat(buf, q, sz.value);
      q = Math.min(ce, end);
    }
  };
  const blockTime = (payloadStart) => {
    const tn = readVint(buf, payloadStart, false);
    return buf.readInt16BE(payloadStart + tn.len);
  };
  const parseCluster = (start, sizeUnknown, endLimit) => {
    let q = start;
    let clusterTc = 0;
    while (q < endLimit) {
      const id = readVint(buf, q, true);
      let hlen = id.len;
      const sz = readVint(buf, q + hlen, false);
      hlen += sz.len;
      if (sizeUnknown && TOP_IDS.has(id.value)) return q;
      if (sz.unknown) throw new Error("unknown-size Cluster child");
      const ce = q + hlen + sz.value;
      if (ce > endLimit) break;
      if (id.value === 0xe7) clusterTc = readUnsigned(buf, q + hlen, sz.value);
      else if (id.value === 0xa3) times.push(clusterTc + blockTime(q + hlen));
      else if (id.value === 0xa0) {
        let r = q + hlen;
        while (r < ce) {
          const bid = readVint(buf, r, true);
          const bsz = readVint(buf, r + bid.len, false);
          r += bid.len + bsz.len;
          if (bid.value === 0xa1) times.push(clusterTc + blockTime(r));
          r += bsz.value;
        }
      }
      q = ce;
    }
    return endLimit;
  };
  let p = segStart;
  while (p < segEnd) {
    const id = readVint(buf, p, true);
    const sz = readVint(buf, p + id.len, false);
    const start = p + id.len + sz.len;
    if (id.value === 0x1549a966) {
      if (!sz.unknown) parseInfo(start, Math.min(segEnd, start + sz.value));
      p = sz.unknown ? segEnd : start + sz.value;
    } else if (id.value === 0x1654ae6b) {
      if (!sz.unknown) parseTracks(start, Math.min(segEnd, start + sz.value));
      p = sz.unknown ? segEnd : start + sz.value;
    } else if (id.value === 0x1f43b675) {
      const next = parseCluster(start, sz.unknown, segEnd);
      if (next <= start) break;
      p = next;
    } else {
      if (sz.unknown) break;
      p = start + sz.value;
    }
    if (p <= start && !(id.value === 0x1549a966 || id.value === 0x1654ae6b)) break;
  }
  times.sort((a, b) => a - b);
  const scale = timeScale / 1e9;
  const pts = times.map((t) => t * scale);
  info.frames = times.length;
  info.firstPts = pts.length ? pts[0] : 0;
  info.lastPts = pts.length ? pts[pts.length - 1] : 0;
  if (defaultDuration > 0 && pts.length) info.durationSeconds = pts[pts.length - 1] + defaultDuration / 1e9 - pts[0];
  else if (pts.length > 1) info.durationSeconds = pts[pts.length - 1] + (pts[pts.length - 1] - pts[pts.length - 2]) - pts[0];
  else if (infoDuration > 0) info.durationSeconds = infoDuration * scale;
  return info;
}

export function parseGifBytes(buf) {
  const out = { magic: buf.subarray(0, 6).toString("latin1"), bytes: buf.length, width: buf.readUInt16LE(6), height: buf.readUInt16LE(8), paletteEntries: 0, frames: 0, delayCs: -1, fps: 0, durationSeconds: 0, loop: false };
  if (out.magic !== "GIF89a") throw new Error("missing GIF89a header");
  const packed = buf[10];
  out.paletteEntries = packed & 0x80 ? 1 << ((packed & 7) + 1) : 0;
  let p = 13 + (out.paletteEntries ? 3 * out.paletteEntries : 0);
  const delays = [];
  let localPalettes = 0;
  let localPaletteEntries = 0;
  const skipSub = () => {
    while (p < buf.length) {
      const n = buf[p++];
      if (n === 0) return;
      p += n;
    }
    throw new Error("unterminated GIF sub-block");
  };
  while (p < buf.length) {
    const v = buf[p++];
    if (v === 0x3b) break;
    if (v === 0x21) {
      const label = buf[p++];
      if (label === 0xf9) {
        const n = buf[p++];
        if (n !== 4) throw new Error("bad GIF Graphic Control Extension");
        delays.push(buf.readUInt16LE(p + 1));
        p += n;
        if (buf[p++] !== 0) throw new Error("bad GIF Graphic Control Extension terminator");
      } else if (label === 0xff) {
        const n = buf[p++];
        const app = buf.subarray(p, p + n).toString("latin1");
        p += n;
        if (app === "NETSCAPE2.0") {
          const sn = buf[p++];
          if (sn === 3 && buf[p] === 1 && buf.readUInt16LE(p + 1) === 0) out.loop = true;
          p += sn;
          if (buf[p++] !== 0) throw new Error("bad GIF application extension terminator");
        } else skipSub();
      } else skipSub();
    } else if (v === 0x2c) {
      out.frames++;
      p += 8;
      const ip = buf[p++];
      if (ip & 0x80) {
        localPalettes++;
        localPaletteEntries = 1 << ((ip & 7) + 1);
        p += 3 * localPaletteEntries;
      }
      p++;
      skipSub();
    } else {
      throw new Error("unexpected GIF block 0x" + v.toString(16));
    }
  }
  out.delayCs = delays.length && delays.every((d) => d === delays[0]) ? delays[0] : -1;
  out.durationSeconds = delays.reduce((sum, d) => sum + d, 0) / 100;
  out.fps = out.durationSeconds > 0 ? out.frames / out.durationSeconds : 0;
  out.localPalettes = localPalettes;
  out.localPaletteEntries = localPalettes === out.frames && out.frames > 0 ? localPaletteEntries : 0;
  out.paletteMode = out.frames > 0 && localPalettes === out.frames ? "per-frame adaptive" : "global";
  return out;
}

let cachedFfmpeg = null;
function ffmpegPath() {
  if (cachedFfmpeg) return cachedFfmpeg;
  const candidates = [
    process.env.VELITH_FFMPEG,
    "/opt/freebuff/ffmpeg/b6.1.1/ffmpeg",
    "/opt/freebuff/ffmpeg/bin/ffmpeg",
    "ffmpeg",
  ].filter(Boolean);
  for (const candidate of candidates) {
    try {
      execFileSync(candidate, ["-version"], { stdio: "ignore", timeout: 10000 });
      cachedFfmpeg = candidate;
      return candidate;
    } catch (e) {}
  }
  throw new Error("ffmpeg is required to measure the committed clip seam");
}

// Decode the first and late frames (7.9 s, or the last frame for a shorter clip) with ffmpeg and count changed pixels
// with the same threshold the browser harness uses.
export function measureWebmSeam(file, width, height, durationSeconds = 8.0) {
  const ff = ffmpegPath();
  const grab = (sec) =>
    execFileSync(
      ff,
      ["-v", "error", "-ss", String(sec), "-i", file, "-frames:v", "1", "-f", "rawvideo", "-pix_fmt", "rgba", "-"],
      { maxBuffer: 64 * 1024 * 1024, timeout: 30000 },
    );
  const a = grab(0.0);
  let b = grab(7.9);
  if (b.length < width * height * 4) {
    b = execFileSync(
      ff,
      ["-v", "error", "-sseof", "-0.01", "-i", file, "-frames:v", "1", "-f", "rawvideo", "-pix_fmt", "rgba", "-"],
      { maxBuffer: 64 * 1024 * 1024, timeout: 30000 },
    );
  }
  const n = Math.min(Math.floor(a.length / 4), Math.floor(b.length / 4), width * height);
  let changed = 0;
  for (let i = 0; i < n; i++) {
    const p = i * 4;
    if (Math.abs(a[p] - b[p]) + Math.abs(a[p + 1] - b[p + 1]) + Math.abs(a[p + 2] - b[p + 2]) > 24) changed++;
  }
  return { pixels: n, diffPixels: changed, diffFraction: n ? changed / n : 1 };
}

function countLines(text) {
  if (text.length === 0) return 0;
  const trimmed = text.endsWith("\n") ? text.slice(0, -1) : text;
  return trimmed.split(/\r?\n/).length;
}

export function buildStudioGalleryData(root = defaultRoot) {
  const abs = (rel) => join(root, rel);
  const read = (rel) => readFileSync(abs(rel), "utf8");
  const entries = STUDIO_SCENES.map((scene) => {
    const sourcePath = scene.vel;
    const wasmRel = `docs/demos/${scene.wasm}`;
    const webmRel = `docs/assets/studio-${scene.id}-loop.webm`;
    const gifRel = `docs/assets/studio-${scene.id}-loop.gif`;
    const stillRel = `docs/assets/studio-${scene.id}-1440.png`;
    for (const rel of [sourcePath, wasmRel, webmRel, gifRel, stillRel]) {
      if (!existsSync(abs(rel))) throw new Error("studio gallery file missing: " + rel);
    }
    const webmBytes = readFileSync(abs(webmRel));
    const gifBytes = readFileSync(abs(gifRel));
    const webm = parseWebmBytes(webmBytes);
    const seam = measureWebmSeam(abs(webmRel), webm.width, webm.height, webm.durationSeconds);
    const gif = parseGifBytes(gifBytes);
    const sourceText = read(sourcePath);
    return {
      id: scene.id,
      name: scene.name,
      label: scene.label,
      proves: scene.proves,
      studioHref: `studio.html#${scene.id}`,
      source: { path: sourcePath, bytes: statSync(abs(sourcePath)).size, lines: countLines(sourceText), local: `demos/${scene.id === "sunset" ? "studio" : "studio_" + scene.id}.vel` },
      wasm: { path: wasmRel, bytes: statSync(abs(wasmRel)).size },
      webm: { path: webmRel, bytes: webmBytes.length, magic: webm.magic, codec: webm.codec, width: webm.width, height: webm.height, frames: webm.frames, durationSeconds: webm.durationSeconds, seam },
      gif: { path: gifRel, bytes: gifBytes.length, magic: gif.magic, width: gif.width, height: gif.height, frames: gif.frames, paletteEntries: gif.paletteEntries, paletteMode: gif.paletteMode, localPalettes: gif.localPalettes, localPaletteEntries: gif.localPaletteEntries, delayCs: gif.delayCs, fps: gif.fps, durationSeconds: gif.durationSeconds, loop: gif.loop },
      still: { path: stillRel, bytes: statSync(abs(stillRel)).size },
      downloads: [
        { kind: "WebM", label: "Download WebM", href: webmRel, bytes: webmBytes.length },
        { kind: "GIF", label: "Download GIF", href: gifRel, bytes: gifBytes.length },
      ],
    };
  });
  return {
    version: JSON.parse(read("compiler/package.json")).version,
    generatedBy: "scripts/build_studio_gallery.mjs",
    entryCount: entries.length,
    palette: { gifEntries: 256, usedColours: 216, cube: "6x6x6 RGB", fallback: "global 6x6x6 RGB cube (216 colours)", adaptive: "per-frame median cut over 4-bit RGB bins, up to 256 local colours", gifWidth: 320, gifFps: 12.5, gifDelayCs: 8 },
    entries,
  };
}

export function studioGalleryDataJs(data) {
  return `// Generated by scripts/build_studio_gallery.mjs. Do not edit by hand.\nwindow.VELITH_STUDIO_GALLERY = ${JSON.stringify(data, null, 2)};\n`;
}

// Real checks for the committed clips and the generated gallery. Returns
// { checks, failures } where every failure is { file, message }. A missing
// clip, a clip with the wrong duration or frame count, a bad GIF header, or a
// gallery entry that disagrees with the files on disk each fails here.
export function checkStudioGallery(root = defaultRoot) {
  const failures = [];
  let checks = 0;
  const ok = (cond, file, message) => {
    checks++;
    if (!cond) failures.push({ file, message });
  };
  const abs = (rel) => join(root, rel);
  let fresh = null;
  let freshText = "";
  try {
    fresh = buildStudioGalleryData(root);
    freshText = studioGalleryDataJs(fresh);
  } catch (e) {
    ok(false, "docs/assets", String(e && e.message ? e.message : e));
  }
  const dataRel = "docs/studio-gallery-data.js";
  let storedText = "";
  let stored = null;
  if (existsSync(abs(dataRel))) {
    storedText = readFileSync(abs(dataRel), "utf8");
    ok(true, dataRel, "gallery data file exists");
    try {
      stored = JSON.parse(storedText.slice(storedText.indexOf("{"), storedText.lastIndexOf(";")));
      ok(true, dataRel, "gallery data is valid JSON");
    } catch (e) {
      ok(false, dataRel, "gallery data is not valid JSON");
    }
  } else {
    ok(false, dataRel, "studio gallery data missing; run node scripts/build_studio_gallery.mjs");
  }
  if (fresh) {
    ok(storedText === freshText, dataRel, "studio gallery data is stale; run node scripts/build_studio_gallery.mjs");
    ok(stored && stored.entryCount === stored.entries.length && stored.entryCount === STUDIO_SCENES.length, dataRel, "gallery entryCount must match the four scenes");
    ok(stored && stored.version === JSON.parse(readFileSync(abs("compiler/package.json"), "utf8")).version, dataRel, "gallery version disagrees with compiler/package.json");
    for (const entry of fresh.entries) {
      const id = entry.id;
      const w = entry.webm;
      const g = entry.gif;
      ok(existsSync(abs(w.path)), w.path, `${id}: committed WebM clip missing`);
      ok(w.bytes === statSync(abs(w.path)).size, w.path, `${id}: WebM byte size disagrees with disk`);
      ok(w.bytes > 50000 && w.bytes <= 3 * 1024 * 1024, w.path, `${id}: committed WebM clip must be over 50 KB and at most about 3 MB; got ${w.bytes}`);
      ok(w.magic === "1a45dfa3", w.path, `${id}: WebM header magic is missing`);
      ok(w.frames >= 238 && w.frames <= 242, w.path, `${id}: committed WebM must hold 240 frames; got ${w.frames}`);
      ok(w.durationSeconds >= 7.5 && w.durationSeconds <= 8.3, w.path, `${id}: committed WebM duration must be about 8 s; got ${w.durationSeconds.toFixed(3)} s`);
      ok(w.width > 0 && w.height > 0 && /^V_?VP(8|9)$/i.test(w.codec), w.path, `${id}: committed WebM must be a VP8/VP9 video with real dimensions`);
      ok(w.seam && w.seam.pixels > 0 && w.seam.diffFraction <= SEAM_LIMIT, w.path, `${id}: committed WebM seam diff must be at most ${(SEAM_LIMIT * 100).toFixed(0)}%; got ${w.seam ? (w.seam.diffFraction * 100).toFixed(2) + "%" : "unmeasured"}`);
      ok(existsSync(abs(g.path)), g.path, `${id}: committed GIF clip missing`);
      ok(g.bytes === statSync(abs(g.path)).size, g.path, `${id}: GIF byte size disagrees with disk`);
      ok(g.bytes >= 15000 && g.bytes <= 3 * 1024 * 1024, g.path, `${id}: committed GIF must be over 15 KB and at most about 3 MB; got ${g.bytes}`);
      ok(g.magic === "GIF89a", g.path, `${id}: GIF89a header is missing`);
      ok(g.width === 320 && g.height >= 100, g.path, `${id}: committed GIF must be 320 px wide with full aspect height; got ${g.width}x${g.height}`);
      ok(g.frames === 100, g.path, `${id}: committed GIF must hold 100 frames; got ${g.frames}`);
      ok(g.delayCs === 8 && g.fps >= 12 && g.fps <= 15, g.path, `${id}: committed GIF must be 8 cs per frame (12.5 fps); got ${g.delayCs} cs / ${g.fps} fps`);
      ok(g.loop && g.paletteEntries === 256, g.path, `${id}: committed GIF must loop and use a 256-entry global fallback palette`);
      ok(g.paletteMode === "per-frame adaptive" || g.paletteMode === "global", g.path, `${id}: committed GIF palette mode must be per-frame adaptive or global fallback`);
      ok(g.paletteMode === "per-frame adaptive" ? g.localPalettes === g.frames && g.localPaletteEntries === 256 : g.localPalettes === 0, g.path, `${id}: committed GIF local palette tables disagree with its palette mode`);
      ok(Math.abs(g.durationSeconds - 8.0) < 0.05, g.path, `${id}: committed GIF duration must be 8.0 s; got ${g.durationSeconds} s`);
      const storedEntry = stored && Array.isArray(stored.entries) ? stored.entries.find((e) => e.id === id) : null;
      ok(!!storedEntry, dataRel, `${id}: gallery entry missing`);
      if (storedEntry) {
        ok(storedEntry.webm.bytes === w.bytes && storedEntry.gif.bytes === g.bytes, dataRel, `${id}: gallery byte sizes do not match files on disk`);
        ok(Math.abs(storedEntry.webm.durationSeconds - w.durationSeconds) < 0.001 && storedEntry.webm.frames === w.frames, dataRel, `${id}: gallery WebM duration or frame count does not match the file on disk`);
        ok(!!storedEntry.webm.seam && Math.abs(storedEntry.webm.seam.diffFraction - w.seam.diffFraction) < 0.001 && storedEntry.webm.seam.diffPixels === w.seam.diffPixels, dataRel, `${id}: gallery WebM seam measurement does not match the file on disk`);
        ok(storedEntry.gif.frames === g.frames && storedEntry.gif.width === g.width && storedEntry.gif.delayCs === g.delayCs && storedEntry.gif.paletteMode === g.paletteMode && storedEntry.gif.localPalettes === g.localPalettes, dataRel, `${id}: gallery GIF facts do not match the file on disk`);
        ok(storedEntry.wasm.bytes === statSync(abs(storedEntry.wasm.path)).size && storedEntry.wasm.bytes > 100000, storedEntry.wasm.path, `${id}: wasm size in gallery does not match disk`);
        ok(storedEntry.source.bytes === statSync(abs(storedEntry.source.path)).size, storedEntry.source.path, `${id}: source size in gallery does not match disk`);
        ok(existsSync(abs(storedEntry.still.path)) && storedEntry.still.bytes === statSync(abs(storedEntry.still.path)).size && storedEntry.still.bytes > 20000, storedEntry.still.path, `${id}: still frame missing or size mismatch`);
        for (const dl of storedEntry.downloads) {
          ok(existsSync(abs(dl.href)) && dl.bytes === statSync(abs(dl.href)).size, dl.href, `${id}: ${dl.kind} download link or size does not match disk`);
        }
      }
    }
    const galleryHtml = abs("docs/studio-gallery.html");
    ok(existsSync(galleryHtml), "docs/studio-gallery.html", "studio gallery page missing");
    if (existsSync(galleryHtml)) {
      const gh = readFileSync(galleryHtml, "utf8");
      ok(/<script src="studio-gallery-data\.js"><\/script>/.test(gh), "docs/studio-gallery.html", "studio gallery does not load its generated data");
      ok(/id="studio-gallery-grid"/.test(gh) && /Download WebM/.test(gh) && /Download GIF/.test(gh), "docs/studio-gallery.html", "studio gallery does not render clip cards and download buttons");
    }
    for (const rel of ["docs/studio.html", "docs/index.html", "docs/built.html"]) {
      ok(readFileSync(abs(rel), "utf8").includes("studio-gallery.html"), rel, "page does not link studio-gallery.html");
    }
    const studioPath = abs("docs/studio.html");
    if (existsSync(studioPath)) {
      const sh = readFileSync(studioPath, "utf8");
      ok(/id="st-source-panel"/.test(sh) && /id="st-source-code"/.test(sh) && /id="st-source-path"/.test(sh), "docs/studio.html", "studio source panel markup is missing");
      ok(/Velith\.highlightVelith/.test(sh) && /function loadSource\(\)/.test(sh) && /fetch\(path\)/.test(sh), "docs/studio.html", "studio source panel must fetch and highlight the committed .vel file");
      ok(/st-src-num/.test(sh) && /line-numbers|st-src-line/.test(sh), "docs/studio.html", "studio source panel line number rendering is missing");
      ok(!sh.includes("fn loop_fade("), "docs/studio.html", "studio source panel must not paste the .vel source into the page");
      for (const scene of STUDIO_SCENES) {
        const rel = scene.vel;
        const copyRel = "docs/" + rel;
        ok(existsSync(abs(rel)), rel, `${scene.id}: committed scene source missing`);
        ok(existsSync(abs(copyRel)) && readFileSync(abs(rel), "utf8") === readFileSync(abs(copyRel), "utf8"), copyRel, `${scene.id}: served scene source copy differs from the committed .vel file`);
        ok(sh.includes(`source: "${rel}"`), "docs/studio.html", `${scene.id}: source panel mapping does not point at ${rel}`);
        ok(sh.includes(`<option value="${scene.id}">`), "docs/studio.html", `${scene.id}: studio scene option missing`);
      }
      const gh2 = existsSync(galleryHtml) ? readFileSync(galleryHtml, "utf8") : "";
      for (const scene of STUDIO_SCENES) {
        ok(gh2.includes(`href="#${scene.id}"`), "docs/studio-gallery.html", `${scene.id}: gallery rail anchor missing`);
      }
    }
  }
  return { checks, failures };
}
