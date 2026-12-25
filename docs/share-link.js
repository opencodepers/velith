// Velith share links (v0.82).
// Project and studio scene state travel in the location hash only. The JSON
// payload is compressed with a small LZSS codec and encoded as base64url, so a
// link works offline and nothing is sent to a server. Deep links that use query
// parameters or a plain #scene hash stay valid.
(function (root, factory) {
  var api = factory();
  if (typeof module === "object" && module && module.exports) module.exports = api;
  if (root) root.VelithShare = api;
})(typeof globalThis !== "undefined" ? globalThis : (typeof self !== "undefined" ? self : this), function () {
  "use strict";

  // Maximum length of the payload after the #p= or #s= marker. A full link is
  // about 40 characters longer than this.
  var MAX_PAYLOAD = 8000;
  var MAX_DECODED_BYTES = 512 * 1024;
  var NAME_RE = /^[A-Za-z_][A-Za-z0-9_]*\.vel$/;
  var SCENES = ["sunset", "rain", "ember", "orbit"];

  function b64urlFromBytes(bytes) {
    var bin = "";
    for (var i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
    return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  }

  function bytesFromB64url(text) {
    if (!/^[A-Za-z0-9_-]*$/.test(text)) throw new Error("bad base64");
    var b64 = text.replace(/-/g, "+").replace(/_/g, "/");
    while (b64.length % 4) b64 += "=";
    var bin = atob(b64);
    var out = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  }

  // LZSS: window 4096 bytes, match length 3..18. Each group of 8 tokens starts
  // with a flag byte; bit 1 means a 2-byte match token, bit 0 a literal byte.
  function lzCompress(src) {
    var n = src.length;
    var out = [];
    var head = new Int32Array(4096);
    var prev = new Int32Array(n);
    for (var z = 0; z < 4096; z++) head[z] = -1;
    for (var p = 0; p < n; p++) prev[p] = -1;
    function hashAt(i) {
      return (((src[i] << 8) ^ (src[i + 1] << 4) ^ src[i + 2]) & 0xfff);
    }
    function insert(i) {
      if (i + 2 >= n) return -1;
      var h = hashAt(i);
      var old = head[h];
      prev[i] = old;
      head[h] = i;
      return old;
    }
    var i = 0;
    var flagPos = -1;
    var flagIndex = 8;
    var flagBits = 0;
    function pushFlag(bit) {
      if (flagIndex === 8) {
        flagPos = out.length;
        out.push(0);
        flagIndex = 0;
      }
      if (bit) out[flagPos] |= (1 << flagIndex);
      flagIndex++;
    }
    while (i < n) {
      var bestLen = 0;
      var bestOff = 0;
      var cand = insert(i);
      var chain = 0;
      var maxLen = Math.min(18, n - i);
      while (cand >= 0 && i - cand <= 4095 && chain < 48) {
        chain++;
        if (src[cand + bestLen] === src[i + bestLen] && src[cand] === src[i]) {
          var len = 0;
          while (len < maxLen && src[cand + len] === src[i + len]) len++;
          if (len > bestLen) {
            bestLen = len;
            bestOff = i - cand;
            if (bestLen === maxLen) break;
          }
        }
        cand = prev[cand];
      }
      if (bestLen >= 3) {
        pushFlag(1);
        out.push(((bestLen - 3) << 4) | ((bestOff >> 8) & 0x0f));
        out.push(bestOff & 0xff);
        for (var k = 1; k < bestLen; k++) insert(i + k);
        i += bestLen;
      } else {
        pushFlag(0);
        out.push(src[i]);
        i++;
      }
    }
    return Uint8Array.from(out);
  }

  function lzDecompress(src) {
    var out = [];
    var i = 0;
    while (i < src.length) {
      var flags = src[i++];
      for (var bit = 0; bit < 8 && i < src.length; bit++) {
        if (flags & (1 << bit)) {
          if (i + 1 >= src.length) throw new Error("truncated match");
          var b0 = src[i++];
          var b1 = src[i++];
          var len = (b0 >> 4) + 3;
          var off = ((b0 & 0x0f) << 8) | b1;
          if (off <= 0 || off > out.length) throw new Error("bad offset");
          for (var k = 0; k < len; k++) {
            out.push(out[out.length - off]);
            if (out.length > MAX_DECODED_BYTES) throw new Error("payload too large");
          }
        } else {
          if (i >= src.length) throw new Error("truncated literal");
          out.push(src[i++]);
          if (out.length > MAX_DECODED_BYTES) throw new Error("payload too large");
        }
      }
    }
    return Uint8Array.from(out);
  }

  function encodeObject(obj) {
    var json = JSON.stringify(obj);
    var bytes = new TextEncoder().encode(json);
    return "1" + b64urlFromBytes(lzCompress(bytes));
  }

  function decodeObject(payload) {
    if (typeof payload !== "string" || payload.length === 0) {
      return { ok: false, error: "The shared link has no data." };
    }
    if (payload.length > MAX_PAYLOAD) {
      return {
        ok: false,
        tooBig: true,
        limit: MAX_PAYLOAD,
        length: payload.length,
        error: "This shared link is too large. The limit is " + MAX_PAYLOAD + " characters."
      };
    }
    if (payload.charAt(0) !== "1") return { ok: false, error: "This shared link is not valid." };
    try {
      var comp = bytesFromB64url(payload.slice(1));
      var bytes = lzDecompress(comp);
      var obj = JSON.parse(new TextDecoder().decode(bytes));
      if (!obj || typeof obj !== "object" || Array.isArray(obj)) return { ok: false, error: "This shared link is not valid." };
      return { ok: true, obj: obj };
    } catch (e) {
      return { ok: false, error: "This shared link is not valid." };
    }
  }

  function cleanBase(base) {
    var text = String(base || "");
    var cut = text.search(/[?#]/);
    return cut >= 0 ? text.slice(0, cut) : text;
  }

  function projectError() {
    return { ok: false, error: "This shared link does not hold a valid project." };
  }

  function validateProject(obj) {
    if (obj.v !== 1 || !Array.isArray(obj.f) || obj.f.length === 0) return projectError();
    var files = [];
    var seen = {};
    for (var i = 0; i < obj.f.length; i++) {
      var item = obj.f[i];
      if (!Array.isArray(item) || item.length !== 2 || typeof item[0] !== "string" || typeof item[1] !== "string") return projectError();
      if (!NAME_RE.test(item[0]) || seen[item[0]]) return projectError();
      seen[item[0]] = true;
      files.push({ name: item[0], source: item[1] });
    }
    if (typeof obj.e !== "string" || typeof obj.a !== "string" || !seen[obj.e] || !seen[obj.a]) return projectError();
    return { ok: true, project: { entry: obj.e, active: obj.a, files: files } };
  }

  function encodeProject(project) {
    if (!project || !Array.isArray(project.files) || project.files.length === 0) throw new Error("project files required");
    var files = [];
    for (var i = 0; i < project.files.length; i++) {
      var f = project.files[i];
      if (!f || typeof f.name !== "string" || typeof f.source !== "string" || !NAME_RE.test(f.name)) throw new Error("invalid project file");
      files.push([f.name, f.source]);
    }
    return encodeObject({ v: 1, e: project.entry, a: project.active, f: files });
  }

  function decodeProject(payload) {
    var decoded = decodeObject(payload);
    if (!decoded.ok) return decoded;
    return validateProject(decoded.obj);
  }

  function buildProjectLink(base, project) {
    var payload;
    try {
      payload = encodeProject(project);
    } catch (e) {
      return { ok: false, error: "This project cannot be put in a link. Check the file names and try again." };
    }
    if (payload.length > MAX_PAYLOAD) {
      return {
        ok: false,
        tooBig: true,
        length: payload.length,
        limit: MAX_PAYLOAD,
        error: "This project is too large for a share link. The link needs " + payload.length + " characters; the limit is " + MAX_PAYLOAD + ". Remove some code and try again."
      };
    }
    return { ok: true, url: cleanBase(base) + "#p=" + payload, payload: payload, length: payload.length };
  }

  function parseProjectHash(hash) {
    var text = String(hash || "");
    if (text.indexOf("#p=") !== 0) return null;
    return decodeProject(text.slice(3));
  }

  function clampNumber(v, lo, hi, def) {
    var n = typeof v === "number" ? v : Number(v);
    if (!isFinite(n)) return def;
    n = Math.round(n);
    if (n < lo) return lo;
    if (n > hi) return hi;
    return n;
  }

  function encodeScene(scene) {
    if (!scene || SCENES.indexOf(scene.scene) < 0) throw new Error("invalid scene");
    return encodeObject({
      v: 1,
      s: scene.scene,
      c: clampNumber(scene.colour, 0, 100, 45),
      g: clampNumber(scene.glow, 0, 100, 55),
      n: clampNumber(scene.count, 1440, 2400, 2000),
      a: clampNumber(scene.camA, 0, 100, 35),
      b: clampNumber(scene.camB, 0, 100, 70),
      t: clampNumber(scene.scrub, 0, 800, 0)
    });
  }

  function validateScene(obj) {
    if (obj.v !== 1 || typeof obj.s !== "string" || SCENES.indexOf(obj.s) < 0) {
      return { ok: false, error: "This shared link does not hold a valid studio scene." };
    }
    for (var i = 0; i < ["c", "g", "n", "a", "b", "t"].length; i++) {
      var key = ["c", "g", "n", "a", "b", "t"][i];
      if (typeof obj[key] !== "number" || !isFinite(obj[key])) return { ok: false, error: "This shared link does not hold a valid studio scene." };
    }
    return {
      ok: true,
      scene: {
        scene: obj.s,
        colour: clampNumber(obj.c, 0, 100, 45),
        glow: clampNumber(obj.g, 0, 100, 55),
        count: clampNumber(obj.n, 1440, 2400, 2000),
        camA: clampNumber(obj.a, 0, 100, 35),
        camB: clampNumber(obj.b, 0, 100, 70),
        scrub: clampNumber(obj.t, 0, 800, 0)
      }
    };
  }

  function decodeScene(payload) {
    var decoded = decodeObject(payload);
    if (!decoded.ok) return decoded;
    return validateScene(decoded.obj);
  }

  function buildSceneLink(base, scene) {
    var payload;
    try {
      payload = encodeScene(scene);
    } catch (e) {
      return { ok: false, error: "This scene cannot be put in a link." };
    }
    if (payload.length > MAX_PAYLOAD) {
      return {
        ok: false,
        tooBig: true,
        length: payload.length,
        limit: MAX_PAYLOAD,
        error: "This scene is too large for a share link. The limit is " + MAX_PAYLOAD + " characters."
      };
    }
    return { ok: true, url: cleanBase(base) + "#s=" + payload, payload: payload, length: payload.length };
  }

  function parseSceneHash(hash) {
    var text = String(hash || "");
    if (text.indexOf("#s=") !== 0) return null;
    return decodeScene(text.slice(3));
  }

  return {
    MAX_PAYLOAD: MAX_PAYLOAD,
    encodeProject: encodeProject,
    decodeProject: decodeProject,
    buildProjectLink: buildProjectLink,
    parseProjectHash: parseProjectHash,
    encodeScene: encodeScene,
    decodeScene: decodeScene,
    buildSceneLink: buildSceneLink,
    parseSceneHash: parseSceneHash
  };
});
