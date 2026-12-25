// v0.80.0: deterministic 8 s scene soundtracks for the Animation studio.
// Pure JavaScript: renders stereo 48 kHz Float32 PCM from fixed formulas, with
// the same loop fade as the scenes (fade in 0..0.45 s, fade out to 7.80 s).
// The page plays the buffer through Web Audio into the recorded stream; the
// same file runs in Node for tests. No samples, no microphone, no network.
(function (global) {
  "use strict";
  var SAMPLE_RATE = 48000;
  var SECONDS = 8.0;
  var FADE_IN_SECONDS = 0.45;
  var FADE_END_SECONDS = 7.80;
  var PEAK_TARGET = 0.5;
  var TAU = Math.PI * 2;

  // pad entries: [hz, amp, lfoHz, lfoPhase]; bell: a soft strike at the 1.8 s latch.
  var SCENES = {
    sunset: {
      pad: [[220.0, 0.34, 0.5, 0.0], [277.18, 0.24, 0.5, 0.3], [329.63, 0.26, 0.5, 0.6], [493.88, 0.18, 0.25, 0.0], [659.25, 0.09, 0.125, 0.4]],
      bell: { t: 1.8, hz: 880.0, amp: 0.22, decay: 1.4 }
    },
    rain: {
      pad: [[110.0, 0.30, 0.5, 0.0], [164.81, 0.22, 0.5, 0.5], [329.63, 0.10, 0.25, 0.2]],
      noise: { amp: 0.10, seed: 0x51a7c3, high: 0.92 },
      bell: { t: 1.8, hz: 659.25, amp: 0.10, decay: 1.0 }
    },
    ember: {
      pad: [[98.0, 0.36, 1.0, 0.0], [146.83, 0.26, 1.0, 0.25], [196.0, 0.18, 0.5, 0.5], [293.66, 0.10, 0.25, 0.0]],
      bell: { t: 1.8, hz: 440.0, amp: 0.14, decay: 1.6 }
    },
    orbit: {
      pad: [[293.66, 0.24, 0.25, 0.0], [440.0, 0.20, 0.25, 0.25], [587.33, 0.14, 0.5, 0.5], [880.0, 0.07, 0.25, 0.75]],
      bell: { t: 1.8, hz: 1174.66, amp: 0.10, decay: 1.2 }
    }
  };

  function loopFade(t) {
    var a = t / FADE_IN_SECONDS;
    if (a > 1.0) a = 1.0;
    var b = (FADE_END_SECONDS - t) / FADE_IN_SECONDS;
    if (b > 1.0) b = 1.0;
    if (b < 0.0) b = 0.0;
    return a < b ? a : b;
  }

  function render(scene, opts) {
    var name = Object.prototype.hasOwnProperty.call(SCENES, scene) ? scene : "sunset";
    var cfg = SCENES[name];
    var sr = opts && opts.sampleRate ? Math.round(opts.sampleRate) : SAMPLE_RATE;
    var frames = Math.round(sr * SECONDS);
    var left = new Float32Array(frames);
    var right = new Float32Array(frames);
    var rng = cfg.noise ? (cfg.noise.seed >>> 0) : 0;
    var prevNoise = 0.0;
    var bell = cfg.bell;
    var pad = cfg.pad;
    var noise = cfg.noise || null;
    var i, k;
    for (i = 0; i < frames; i++) {
      var t = i / sr;
      var l = 0.0, r = 0.0;
      for (k = 0; k < pad.length; k++) {
        var p = pad[k];
        // Left and right detune by 0.3 Hz so the pad beats gently across the stereo field.
        var env = 1.0 + 0.35 * Math.sin(TAU * p[2] * t + p[3]);
        l += p[1] * env * Math.sin(TAU * (p[0] + 0.3) * t + p[3]);
        r += p[1] * env * Math.sin(TAU * (p[0] - 0.3) * t + p[3] * 1.3);
      }
      if (noise) {
        // Deterministic 32-bit LCG rain: high-passed noise with a slow swell.
        rng = (Math.imul(rng, 1664525) + 1013904223) >>> 0;
        var raw = (rng / 4294967296) * 2.0 - 1.0;
        var hp = raw - noise.high * prevNoise;
        prevNoise = raw;
        var swell = 0.7 + 0.3 * Math.sin(TAU * 0.25 * t);
        l += noise.amp * swell * hp;
        r += noise.amp * swell * (raw * 0.7 - hp * 0.35);
      }
      if (bell && t >= bell.t) {
        var dt = t - bell.t;
        var be = Math.exp(-3.0 * dt / bell.decay);
        var bw = bell.amp * be * (Math.sin(TAU * bell.hz * dt) + 0.35 * Math.sin(TAU * bell.hz * 2.0 * dt));
        l += bw;
        r += bw * 0.85;
      }
      var gain = loopFade(t);
      left[i] = l * gain;
      right[i] = r * gain;
    }
    var peak = 0.0, sum = 0.0;
    for (i = 0; i < frames; i++) {
      var al = Math.abs(left[i]), ar = Math.abs(right[i]);
      if (al > peak) peak = al;
      if (ar > peak) peak = ar;
      sum += left[i] * left[i] + right[i] * right[i];
    }
    var scale = peak > 0 ? PEAK_TARGET / peak : 0;
    peak = 0.0;
    for (i = 0; i < frames; i++) {
      left[i] = Math.round(left[i] * scale * 1000000) / 1000000;
      right[i] = Math.round(right[i] * scale * 1000000) / 1000000;
      if (Math.abs(left[i]) > peak) peak = Math.abs(left[i]);
      if (Math.abs(right[i]) > peak) peak = Math.abs(right[i]);
    }
    return {
      scene: name,
      sampleRate: sr,
      channels: 2,
      frames: frames,
      seconds: SECONDS,
      left: left,
      right: right,
      peak: peak,
      rms: Math.sqrt(sum / (frames * 2)) * scale,
      fadeInSeconds: FADE_IN_SECONDS,
      fadeEndSeconds: FADE_END_SECONDS,
      loopSeam: Math.abs(left[0]) + Math.abs(right[0]) + Math.abs(left[frames - 1]) + Math.abs(right[frames - 1])
    };
  }

  var api = {
    SCENES: Object.keys(SCENES),
    SAMPLE_RATE: SAMPLE_RATE,
    SECONDS: SECONDS,
    FADE_IN_SECONDS: FADE_IN_SECONDS,
    FADE_END_SECONDS: FADE_END_SECONDS,
    PEAK_TARGET: PEAK_TARGET,
    loopFade: loopFade,
    render: render
  };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  if (global) global.VelithStudioSound = api;
})(typeof window !== "undefined" ? window : null);
