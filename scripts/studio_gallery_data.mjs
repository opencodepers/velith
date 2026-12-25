// Build the real data for docs/studio-gallery.html and docs/studio.html's
// share pack from the committed files in this repository (v0.80.0).
// Clip sizes, frame counts, durations and GIF facts are measured from the
// files on disk; nothing here is typed by hand.

import { existsSync, readFileSync, statSync } from "node:fs";
import { execFileSync, spawnSync } from "node:child_process";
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
  const info = { magic: buf.subarray(0, 4).toString("hex"), bytes: buf.length, width: 0, height: 0, codec: "", audioCodec: "", audioChannels: 0, audioSampleRate: 0, frames: 0, firstPts: 0, lastPts: 0, durationSeconds: 0 };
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
  let videoTrack = 0;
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
        let trackNumber = 0;
        let trackType = 0;
        let trackDefaultDuration = 0;
        while (r < ce) {
          const cid = readVint(buf, r, true);
          const csz = readVint(buf, r + cid.len, false);
          r += cid.len + csz.len;
          const cs = r + csz.value;
          if (cid.value === 0x23e383) trackDefaultDuration = readUnsigned(buf, r, csz.value);
          if (cid.value === 0xd7) trackNumber = readUnsigned(buf, r, csz.value);
          if (cid.value === 0x83) trackType = readUnsigned(buf, r, csz.value);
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
          if (cid.value === 0xe1) {
            let v = r;
            while (v < cs) {
              const aid = readVint(buf, v, true);
              const asz = readVint(buf, v + aid.len, false);
              v += aid.len + asz.len;
              const ae = v + asz.value;
              if (aid.value === 0x9f) info.audioChannels = readUnsigned(buf, v, asz.value);
              if (aid.value === 0xb5) info.audioSampleRate = readFloat(buf, v, asz.value);
              v = ae;
            }
          }
          if (cid.value === 0x86) {
            const codecName = buf.subarray(r, cs).toString("latin1").replace(/\0+$/, "");
            if (/^A_/i.test(codecName)) info.audioCodec = codecName;
            else if (!info.codec) info.codec = codecName;
            else info.audioCodec = codecName;
          }
          r = cs;
        }
        if (trackType === 1 && trackNumber > 0 && !videoTrack) {
          videoTrack = trackNumber;
          defaultDuration = trackDefaultDuration;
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
  // SimpleBlock/Block payload starts with the track number vint, then the
  // signed 16-bit timecode relative to the cluster. Only the video track's
  // blocks count as frames; audio packets are ignored here.
  const blockTime = (payloadStart) => {
    const tn = readVint(buf, payloadStart, false);
    const track = tn.value;
    const ms = buf.readInt16BE(payloadStart + tn.len);
    return videoTrack && track !== videoTrack ? null : ms;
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
      else if (id.value === 0xa3) {
        const bt = blockTime(q + hlen);
        if (bt !== null) times.push(clusterTc + bt);
      } else if (id.value === 0xa0) {
        let r = q + hlen;
        while (r < ce) {
          const bid = readVint(buf, r, true);
          const bsz = readVint(buf, r + bid.len, false);
          r += bid.len + bsz.len;
          if (bid.value === 0xa1) {
            const bt = blockTime(r);
            if (bt !== null) times.push(clusterTc + bt);
          }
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

function readBoxHeader(buf, pos, end) {
  if (pos + 8 > end) return null;
  let size = buf.readUInt32BE(pos);
  const type = buf.subarray(pos + 4, pos + 8).toString("latin1");
  let header = 8;
  if (size === 1) {
    if (pos + 16 > end) return null;
    size = Number(buf.readBigUInt64BE(pos + 8));
    header = 16;
  } else if (size === 0) {
    size = end - pos;
  }
  if (size < header || pos + size > end) return null;
  return { type, start: pos + header, end: pos + size, size };
}

function childBoxes(buf, start, end) {
  const out = [];
  let p = start;
  while (p + 8 <= end) {
    const b = readBoxHeader(buf, p, end);
    if (!b) break;
    out.push(b);
    p += b.size;
  }
  return out;
}

function findBox(buf, start, end, type) {
  for (const b of childBoxes(buf, start, end)) if (b.type === type) return b;
  return null;
}

// Pure Node ISO BMFF (MP4) reader for the committed clips. Reads ftyp brand,
// video and audio track sample entries, durations and sample counts. No ffmpeg.
export function parseMp4Bytes(buf) {
  const info = { magic: buf.subarray(4, 8).toString("latin1"), bytes: buf.length, brand: "", width: 0, height: 0, codec: "", videoTimescale: 0, videoSamples: 0, videoDuration: 0, audioCodec: "", audioChannels: 0, audioSampleRate: 0, audioSamples: 0, audioDuration: 0, durationSeconds: 0, tracks: 0, hasMoov: false, hasMdat: false };
  if (info.magic !== "ftyp") throw new Error("missing MP4 ftyp box");
  const top = childBoxes(buf, 0, buf.length);
  const ftyp = top.find((b) => b.type === "ftyp");
  const moov = top.find((b) => b.type === "moov");
  if (ftyp) info.brand = buf.subarray(ftyp.start, ftyp.start + 4).toString("latin1");
  info.hasMdat = top.some((b) => b.type === "mdat");
  if (!moov) throw new Error("MP4 moov box missing");
  info.hasMoov = true;
  const trackMap = new Map();
  const mvhd = findBox(buf, moov.start, moov.end, "mvhd");
  if (mvhd) {
    const version = buf[mvhd.start];
    if (version === 1) {
      info.movieTimescale = buf.readUInt32BE(mvhd.start + 20);
      info.movieDuration = Number(buf.readBigUInt64BE(mvhd.start + 24));
    } else {
      info.movieTimescale = buf.readUInt32BE(mvhd.start + 12);
      info.movieDuration = buf.readUInt32BE(mvhd.start + 16);
    }
  }
  for (const trak of childBoxes(buf, moov.start, moov.end).filter((b) => b.type === "trak")) {
    const tkhd = findBox(buf, trak.start, trak.end, "tkhd");
    let trackId = 0;
    if (tkhd) trackId = buf.readUInt32BE(tkhd.start + (buf[tkhd.start] === 1 ? 20 : 12));
    const mdia = findBox(buf, trak.start, trak.end, "mdia");
    if (!mdia) continue;
    const hdlr = findBox(buf, mdia.start, mdia.end, "hdlr");
    const handler = hdlr ? buf.subarray(hdlr.start + 8, hdlr.start + 12).toString("latin1") : "";
    const mdhd = findBox(buf, mdia.start, mdia.end, "mdhd");
    let timescale = 0, duration = 0;
    if (mdhd) {
      const version = buf[mdhd.start];
      if (version === 1) {
        timescale = buf.readUInt32BE(mdhd.start + 20);
        duration = Number(buf.readBigUInt64BE(mdhd.start + 24));
      } else {
        timescale = buf.readUInt32BE(mdhd.start + 12);
        duration = buf.readUInt32BE(mdhd.start + 16);
      }
    }
    const minf = findBox(buf, mdia.start, mdia.end, "minf");
    const stbl = minf ? findBox(buf, minf.start, minf.end, "stbl") : null;
    const stsd = stbl ? findBox(buf, stbl.start, stbl.end, "stsd") : null;
    const stts = stbl ? findBox(buf, stbl.start, stbl.end, "stts") : null;
    let samples = 0;
    if (stts) {
      const n = buf.readUInt32BE(stts.start + 4);
      for (let i = 0; i < n; i++) {
        const off = stts.start + 8 + i * 8;
        if (off + 8 <= stts.end) samples += buf.readUInt32BE(off);
      }
    }
    let fourcc = "";
    if (stsd) {
      const entryCount = buf.readUInt32BE(stsd.start + 4);
      if (entryCount > 0) {
        const es = stsd.start + 8;
        const esize = buf.readUInt32BE(es);
        fourcc = buf.subarray(es + 4, es + 8).toString("latin1");
        if (handler === "vide") {
          info.width = buf.readUInt16BE(es + 32);
          info.height = buf.readUInt16BE(es + 34);
        } else if (handler === "soun") {
          info.audioChannels = buf.readUInt16BE(es + 24);
          info.audioSampleRate = buf.readUInt32BE(es + 32) / 65536;
        }
      }
    }
    const codec = fourcc === "vp09" ? "vp9" : fourcc === "vp08" ? "vp8" : fourcc === "avc1" ? "h264" : fourcc === "Opus" ? "opus" : fourcc.toLowerCase();
    trackMap.set(trackId, { handler, timescale, samples, duration });
    if (handler === "vide") {
      info.codec = codec;
      info.videoTimescale = timescale;
      info.videoSamples = samples;
      info.videoDuration = timescale > 0 ? duration / timescale : 0;
      info.tracks++;
    } else if (handler === "soun") {
      info.audioCodec = codec;
      info.audioSamples = samples;
      info.audioDuration = timescale > 0 ? duration / timescale : 0;
      info.tracks++;
    }
  }
  // MediaRecorder writes fragmented MP4 (moov + moof/mdat): count samples and
  // durations from each moof track fragment (tfhd + trun).
  const frag = new Map();
  for (const moof of top.filter((b) => b.type === "moof")) {
    for (const traf of childBoxes(buf, moof.start, moof.end).filter((b) => b.type === "traf")) {
      const tfhd = findBox(buf, traf.start, traf.end, "tfhd");
      const trun = findBox(buf, traf.start, traf.end, "trun");
      if (!tfhd || !trun) continue;
      const tfFlags = buf.readUInt32BE(tfhd.start) & 0xffffff;
      const trackId = buf.readUInt32BE(tfhd.start + 4);
      let toff = tfhd.start + 8;
      if (tfFlags & 0x1) toff += 8;
      if (tfFlags & 0x2) toff += 4;
      const defaultSampleDuration = tfFlags & 0x8 ? buf.readUInt32BE(toff) : 0;
      const tFlags = buf.readUInt32BE(trun.start) & 0xffffff;
      const count = buf.readUInt32BE(trun.start + 4);
      let off = trun.start + 8;
      if (tFlags & 0x1) off += 4;
      if (tFlags & 0x4) off += 4;
      let totalDuration = 0;
      let stride = 0;
      if (tFlags & 0x100) stride += 4;
      if (tFlags & 0x200) stride += 4;
      if (tFlags & 0x400) stride += 4;
      if (tFlags & 0x800) stride += 4;
      if (stride > 0) {
        for (let i = 0; i < count && off + stride <= trun.end; i++, off += stride) {
          totalDuration += tFlags & 0x100 ? buf.readUInt32BE(off) : defaultSampleDuration;
        }
      } else {
        totalDuration = count * defaultSampleDuration;
      }
      const cur = frag.get(trackId) || { samples: 0, duration: 0 };
      cur.samples += count;
      cur.duration += totalDuration;
      frag.set(trackId, cur);
    }
  }
  for (const [trackId, f] of frag) {
    const t = trackMap.get(trackId);
    if (!t) continue;
    if (f.samples > 0) t.samples = Math.max(t.samples, f.samples);
    if (f.duration > 0 && t.timescale > 0) t.duration = f.duration;
  }
  for (const t of trackMap.values()) {
    if (t.handler === "vide") {
      info.videoSamples = t.samples;
      info.videoDuration = t.timescale > 0 ? t.duration / t.timescale : 0;
    } else if (t.handler === "soun") {
      info.audioSamples = t.samples;
      info.audioDuration = t.timescale > 0 ? t.duration / t.timescale : 0;
    }
  }
  info.durationSeconds = Math.max(info.videoDuration, info.audioDuration);
  return info;
}

// Decode the audio stream with ffmpeg volumedetect to prove the clip carries
// real, non-silent sound that does not clip.
export function measureAudio(file) {
  const ff = ffmpegPath();
  const r = spawnSync(ff, ["-hide_banner", "-i", file, "-af", "volumedetect", "-vn", "-f", "null", "-"], { encoding: "utf8", timeout: 30000 });
  const text = String(r.stderr || "") + String(r.stdout || "");
  const mean = /mean_volume:\s*(-?[\d.]+) dB/.exec(text);
  const max = /max_volume:\s*(-?[\d.]+) dB/.exec(text);
  return { meanDb: mean ? Number(mean[1]) : null, maxDb: max ? Number(max[1]) : null, ok: !!mean && !!max };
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
  let b = Buffer.alloc(0);
  for (const sec of [7.9, 7.85, 7.8, 7.7]) {
    if (sec > durationSeconds + 0.2) continue;
    b = grab(sec);
    if (b.length >= width * height * 4) break;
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
    const mp4Rel = `docs/assets/studio-${scene.id}-loop.mp4`;
    const gifRel = `docs/assets/studio-${scene.id}-loop.gif`;
    const stillRel = `docs/assets/studio-${scene.id}-1440.png`;
    for (const rel of [sourcePath, wasmRel, webmRel, mp4Rel, gifRel, stillRel]) {
      if (!existsSync(abs(rel))) throw new Error("studio gallery file missing: " + rel);
    }
    const webmBytes = readFileSync(abs(webmRel));
    const mp4Bytes = readFileSync(abs(mp4Rel));
    const gifBytes = readFileSync(abs(gifRel));
    const webm = parseWebmBytes(webmBytes);
    const mp4 = parseMp4Bytes(mp4Bytes);
    const seam = measureWebmSeam(abs(webmRel), webm.width, webm.height, webm.durationSeconds);
    const mp4Seam = measureWebmSeam(abs(mp4Rel), mp4.width, mp4.height, mp4.durationSeconds);
    const webmAudio = measureAudio(abs(webmRel));
    const mp4Audio = measureAudio(abs(mp4Rel));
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
      webm: { path: webmRel, bytes: webmBytes.length, magic: webm.magic, codec: webm.codec, width: webm.width, height: webm.height, frames: webm.frames, durationSeconds: webm.durationSeconds, seam, audio: { codec: webm.audioCodec, channels: webm.audioChannels, sampleRate: webm.audioSampleRate, meanDb: webmAudio.meanDb, maxDb: webmAudio.maxDb } },
      mp4: { path: mp4Rel, bytes: mp4Bytes.length, magic: mp4.magic, brand: mp4.brand, codec: mp4.codec, width: mp4.width, height: mp4.height, frames: mp4.videoSamples, durationSeconds: mp4.durationSeconds, seam: mp4Seam, hasMoov: mp4.hasMoov, hasMdat: mp4.hasMdat, audio: { codec: mp4.audioCodec, channels: mp4.audioChannels, sampleRate: mp4.audioSampleRate, samples: mp4.audioSamples, meanDb: mp4Audio.meanDb, maxDb: mp4Audio.maxDb } },
      gif: { path: gifRel, bytes: gifBytes.length, magic: gif.magic, width: gif.width, height: gif.height, frames: gif.frames, paletteEntries: gif.paletteEntries, paletteMode: gif.paletteMode, localPalettes: gif.localPalettes, localPaletteEntries: gif.localPaletteEntries, delayCs: gif.delayCs, fps: gif.fps, durationSeconds: gif.durationSeconds, loop: gif.loop },
      still: { path: stillRel, bytes: statSync(abs(stillRel)).size },
      downloads: [
        { kind: "WebM", label: "Download WebM", href: webmRel, bytes: webmBytes.length },
        { kind: "MP4", label: "Download MP4", href: mp4Rel, bytes: mp4Bytes.length },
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
      ok(/^A_OPUS$/i.test(w.audio.codec) && w.audio.channels === 2 && Math.round(w.audio.sampleRate) === 48000, w.path, `${id}: committed WebM must carry a stereo 48 kHz Opus audio track; got ${w.audio.codec} ${w.audio.channels}ch ${w.audio.sampleRate}Hz`);
      ok(w.audio.meanDb !== null && w.audio.meanDb > -40 && w.audio.maxDb !== null && w.audio.maxDb <= 0, w.path, `${id}: committed WebM audio must be audible and not clip; got mean ${w.audio.meanDb} dB, max ${w.audio.maxDb} dB`);
      const m = entry.mp4;
      ok(existsSync(abs(m.path)), m.path, `${id}: committed MP4 clip missing`);
      ok(m.bytes === statSync(abs(m.path)).size, m.path, `${id}: MP4 byte size disagrees with disk`);
      ok(m.bytes > 50000 && m.bytes <= 3 * 1024 * 1024, m.path, `${id}: committed MP4 clip must be over 50 KB and at most about 3 MB; got ${m.bytes}`);
      ok(m.magic === "ftyp" && ["isom", "mp42", "iso5", "iso6"].includes(m.brand) && m.hasMoov && m.hasMdat, m.path, `${id}: committed MP4 must have ftyp, moov and mdat boxes; got magic ${m.magic} brand ${m.brand}`);
      ok(m.frames >= 238 && m.frames <= 242, m.path, `${id}: committed MP4 must hold 240 video samples; got ${m.frames}`);
      ok(m.durationSeconds >= 7.5 && m.durationSeconds <= 8.3, m.path, `${id}: committed MP4 duration must be about 8 s; got ${m.durationSeconds.toFixed(3)} s`);
      ok(m.width > 0 && m.height > 0 && /^(vp9|vp8)$/.test(m.codec), m.path, `${id}: committed MP4 must be a VP8/VP9 video track with real dimensions; got ${m.codec} ${m.width}x${m.height}`);
      ok(m.seam && m.seam.pixels > 0 && m.seam.diffFraction <= SEAM_LIMIT, m.path, `${id}: committed MP4 seam diff must be at most ${(SEAM_LIMIT * 100).toFixed(0)}%; got ${m.seam ? (m.seam.diffFraction * 100).toFixed(2) + "%" : "unmeasured"}`);
      ok(m.audio.codec === "opus" && m.audio.channels === 2 && Math.round(m.audio.sampleRate) === 48000 && m.audio.samples > 100, m.path, `${id}: committed MP4 must carry a stereo 48 kHz Opus audio track; got ${m.audio.codec} ${m.audio.channels}ch ${m.audio.sampleRate}Hz ${m.audio.samples} samples`);
      ok(m.audio.meanDb !== null && m.audio.meanDb > -40 && m.audio.maxDb !== null && m.audio.maxDb <= 0, m.path, `${id}: committed MP4 audio must be audible and not clip; got mean ${m.audio.meanDb} dB, max ${m.audio.maxDb} dB`);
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
        ok(storedEntry.webm.bytes === w.bytes && storedEntry.gif.bytes === g.bytes && storedEntry.mp4 && storedEntry.mp4.bytes === m.bytes, dataRel, `${id}: gallery byte sizes do not match files on disk`);
        ok(storedEntry.webm.audio && storedEntry.webm.audio.codec === w.audio.codec && storedEntry.webm.audio.meanDb === w.audio.meanDb && storedEntry.mp4.audio && storedEntry.mp4.audio.codec === m.audio.codec && storedEntry.mp4.audio.meanDb === m.audio.meanDb, dataRel, `${id}: gallery audio facts do not match the files on disk`);
        ok(storedEntry.mp4.frames === m.frames && storedEntry.mp4.width === m.width && storedEntry.mp4.height === m.height && !!storedEntry.mp4.seam && Math.abs(storedEntry.mp4.seam.diffFraction - m.seam.diffFraction) < 0.001, dataRel, `${id}: gallery MP4 facts do not match the file on disk`);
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
      ok(/id="studio-gallery-grid"/.test(gh) && /Download WebM/.test(gh) && /Download MP4/.test(gh) && /Download GIF/.test(gh), "docs/studio-gallery.html", "studio gallery does not render clip cards and download buttons");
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
