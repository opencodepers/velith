/* Velith WebAssembly loader and demo page binder.
 * One file, no dependencies, no build step.
 *
 * String ABI (v0.3): a Velith String is an i32 pointer into linear memory.
 * The module exports `memory` and `__vel_alloc(size)`.
 * At the pointer: 4-byte little-endian byte length, UTF-8 bytes, then 0.
 */
(function (root) {
  "use strict";

  function formatG(v) {
    if (Number.isNaN(v)) return "nan";
    if (!Number.isFinite(v)) return v > 0 ? "inf" : "-inf";
    var s = v.toPrecision(15);
    if (s === "0.00000000000000") return "0";
    if (s.indexOf("e") < 0) {
      return s.indexOf(".") >= 0 ? s.replace(/\.?0+$/, "") : s;
    }
    var parts = s.split("e");
    var mant = parts[0];
    var m = mant.indexOf(".") >= 0 ? mant.replace(/\.?0+$/, "") : mant;
    var exp = Number(parts[1]);
    return m + "e" + (exp >= 0 ? "+" : "-") + String(Math.abs(exp)).padStart(2, "0");
  }

  function parseI64(text) {
    var m = /^\s*([+-]?\d+)\s*$/.exec(text);
    if (!m) throw new Error('runtime error: cannot convert "' + text + '" to Int');
    var v = BigInt(m[1]);
    if (v < -(1n << 63n) || v > (1n << 63n) - 1n) {
      throw new Error('runtime error: cannot convert "' + text + '" to Int');
    }
    return v;
  }

  function parseF64(text) {
    var m = /^\s*([+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?)\s*$/.exec(text);
    if (!m) throw new Error('runtime error: cannot convert "' + text + '" to Float');
    var v = Number(m[1]);
    if (!Number.isFinite(v)) throw new Error('runtime error: cannot convert "' + text + '" to Float');
    return v;
  }

  function instantiate(bytes, onLine, options) {
    var instance = null;
    var lines = [];
    var opts = options || {};
    var doc = opts.document || (typeof document !== "undefined" ? document : null);
    var onLog = typeof opts.onLog === "function" ? opts.onLog : null;

    // v0.14 browser capabilities. Tests may inject storage, fetch and timer
    // functions through options; pages use the real browser objects.
    var storage = null;
    if (Object.prototype.hasOwnProperty.call(opts, "storage")) {
      storage = opts.storage || null;
    } else {
      try { storage = typeof localStorage !== "undefined" ? localStorage : null; } catch (e) { storage = null; }
    }
    var fetchFn = typeof opts.fetch === "function" ? opts.fetch : (typeof fetch === "function" ? fetch : null);
    var timerSetTimeout = typeof opts.setTimeout === "function" ? opts.setTimeout : null;
    var timerClearTimeout = typeof opts.clearTimeout === "function" ? opts.clearTimeout : null;
    var timerSetInterval = typeof opts.setInterval === "function" ? opts.setInterval : null;
    var timerClearInterval = typeof opts.clearInterval === "function" ? opts.clearInterval : null;
    var timeouts = new Map();
    var intervals = new Map();
    var timerSeq = 0;
    var lastEvent = null;
    var clipboard = opts.clipboard !== undefined ? opts.clipboard : (typeof navigator !== "undefined" ? navigator.clipboard : null);
    var downloadFn = typeof opts.download === "function" ? opts.download : null;

    // DOM handle table (v0.7): a Velith Node is an i64 handle; this table maps
    // it to the real element. Handle 0 means "no element".
    var nodes = new Map();
    var nextHandle = 1n;
    function handleFor(el) {
      if (!el) return 0n;
      if (el.__velHandle && nodes.get(el.__velHandle) === el) return el.__velHandle;
      var h = nextHandle++;
      nodes.set(h, el);
      try { el.__velHandle = h; } catch (e) {}
      return h;
    }
    function nodeFor(h) {
      if (typeof h === "bigint") return nodes.get(h) || null;
      return nodes.get(BigInt(h)) || null;
    }

    function memory() {
      return instance.exports.memory;
    }

    function readString(ptr) {
      var p = ptr >>> 0;
      var buf = memory().buffer;
      var len = new DataView(buf).getInt32(p, true);
      return new TextDecoder().decode(new Uint8Array(buf, p + 4, len));
    }

    function writeString(text) {
      var enc = new TextEncoder().encode(text);
      var alloc = instance.exports.__vel_alloc;
      var ptr = alloc(enc.length + 5);
      var buf = memory().buffer;
      new DataView(buf).setInt32(ptr, enc.length, true);
      new Uint8Array(buf).set(enc, ptr + 4);
      new Uint8Array(buf)[ptr + 4 + enc.length] = 0;
      return ptr;
    }

    function emit(line) {
      lines.push(line);
      if (onLine) onLine(line);
    }

    function allocBytes(n) {
      return instance.exports.__vel_alloc(n);
    }
    function readBytes(ptr) {
      var buf = memory().buffer;
      var len = new DataView(buf).getInt32(ptr, true);
      return new Uint8Array(buf, ptr + 4, len).slice();
    }
    function byteIndexOf(hay, needle) {
      if (needle.length === 0) return 0;
      outer: for (var i = 0; i + needle.length <= hay.length; i++) {
        for (var j = 0; j < needle.length; j++) if (hay[i + j] !== needle[j]) continue outer;
        return i;
      }
      return -1;
    }
    function utf8Len(c) {
      if (c < 0x80) return 1;
      if ((c & 0xe0) === 0xc0) return 2;
      if ((c & 0xf0) === 0xe0) return 3;
      if ((c & 0xf8) === 0xf0) return 4;
      return 1;
    }
    function buildStringList(parts) {
      var ptrs = parts.map(function (p) { return writeString(p); });
      var n = ptrs.length;
      var dataPtr = n > 0 ? allocBytes(n * 8) : 0;
      var listPtr = allocBytes(24);
      var dv = new DataView(memory().buffer);
      dv.setBigInt64(listPtr, BigInt(n), true);
      dv.setBigInt64(listPtr + 8, BigInt(n), true);
      dv.setInt32(listPtr + 16, dataPtr, true);
      for (var i = 0; i < n; i++) {
        dv.setInt32(dataPtr + i * 8, ptrs[i], true);
        dv.setInt32(dataPtr + i * 8 + 4, 0, true);
      }
      return listPtr;
    }
    function f64FromBits(bits) {
      var dv = new DataView(new ArrayBuffer(8));
      dv.setBigInt64(0, bits, true);
      return dv.getFloat64(0, true);
    }
    function retainPtr(ptr) {
      if (!ptr) return;
      var dv = new DataView(memory().buffer);
      var ref = dv.getInt32(ptr - 16, true);
      if (ref !== -1) dv.setInt32(ptr - 16, ref + 1, true);
    }
    function compareUtf8(a, b) {
      var n = Math.min(a.length, b.length);
      for (var i = 0; i < n; i++) if (a[i] !== b[i]) return a[i] < b[i] ? -1 : 1;
      return a.length === b.length ? 0 : a.length < b.length ? -1 : 1;
    }
    function splitMix(seed) {
      var x = BigInt.asUintN(64, seed + BigInt("0x9e3779b97f4a7c15"));
      x = BigInt.asUintN(64, (x ^ (x >> BigInt(30))) * BigInt("0xbf58476d1ce4e5b9"));
      x = BigInt.asUintN(64, (x ^ (x >> BigInt(27))) * BigInt("0x94d049bb133111eb"));
      x = BigInt.asUintN(64, x ^ (x >> BigInt(31)));
      return Number(x >> BigInt(11)) / 9007199254740992;
    }
    var closureHandlers = typeof WeakMap !== "undefined" ? new WeakMap() : null;
    // DOM listeners registered by web::on / web::on_closure, removed on dispose (v0.77).
    var domListeners = [];

    function storageAvailable() {
      if (!storage || typeof storage.getItem !== "function" || typeof storage.setItem !== "function") return false;
      try {
        storage.getItem("__velith_storage_probe__");
        return true;
      } catch (e) {
        return false;
      }
    }
    function storageError(e) {
      var name = e && e.name ? String(e.name) : "";
      var msg = e && e.message ? String(e.message) : "";
      if (name === "QuotaExceededError" || name === "NS_ERROR_DOM_QUOTA_REACHED" || (e && (e.code === 22 || e.code === 1014)) || /quota/i.test(msg)) {
        return "storage is full";
      }
      return "storage is not available";
    }
    function storageWrite(fn) {
      if (!storageAvailable()) return "storage is not available";
      try {
        fn();
        return "";
      } catch (e) {
        return storageError(e);
      }
    }
    function dropClosure(ptr) {
      if (!ptr || !instance || typeof instance.exports.__vel_drop_closure !== "function") return;
      try { instance.exports.__vel_drop_closure(ptr); } catch (e) {}
    }
    function callClosure0(ptr) {
      if (!instance || typeof instance.exports.__vel_call_closure0 !== "function") return;
      instance.exports.__vel_call_closure0(ptr);
    }
    function callClosure2is(ptr, status, body) {
      if (!instance || typeof instance.exports.__vel_call_closure2is !== "function") return;
      var bodyPtr = writeString(body);
      instance.exports.__vel_call_closure2is(ptr, BigInt(status), bodyPtr);
    }
    function callClosure1s(ptr, message) {
      if (!instance || typeof instance.exports.__vel_call_closure1s !== "function") return;
      var msgPtr = writeString(message);
      instance.exports.__vel_call_closure1s(ptr, msgPtr);
    }
    function callClosure1i(ptr, value) {
      if (!instance || typeof instance.exports.__vel_call_closure1 !== "function") return;
      instance.exports.__vel_call_closure1(ptr, BigInt(value));
    }
    var wsSockets = new Map();
    var wsSeq = 0;
    function wsScheduleError(entry, message) {
      var schedule = timerSetTimeout || function (fn) { return setTimeout(fn, 0); };
      schedule(function () {
        if (entry.closures && entry.closures.error) {
          var ptr = entry.closures.error;
          entry.closures.error = 0;
          try { callClosure1s(ptr, message); } finally { dropClosure(ptr); }
        }
        wsDropAll(entry);
      }, 0);
    }
    function wsDropAll(entry) {
      if (!entry.closures) return;
      var c = entry.closures;
      entry.closures = null;
      [c.open, c.message, c.error, c.close].forEach(function (ptr) {
        if (ptr) dropClosure(ptr);
      });
    }
    function wsDecodeData(data, done) {
      if (typeof data === "string") { done(data); return; }
      if (typeof Blob === "function" && data instanceof Blob) {
        data.arrayBuffer().then(function (buf) {
          done(new TextDecoder().decode(new Uint8Array(buf)));
        }).catch(function () { done(""); });
        return;
      }
      if (data instanceof ArrayBuffer) {
        done(new TextDecoder().decode(new Uint8Array(data)));
        return;
      }
      if (data && data.buffer instanceof ArrayBuffer) {
        done(new TextDecoder().decode(new Uint8Array(data.buffer, data.byteOffset || 0, data.byteLength)));
        return;
      }
      done(String(data == null ? "" : data));
    }

    var WebSocketCtor = typeof opts.WebSocket === "function" ? opts.WebSocket : (typeof WebSocket === "function" ? WebSocket : null);

    // Canvas, buffered pixels and requestAnimationFrame (v0.64).
    // A canvas is a normal DOM Node handle; the 2D context is cached per handle.
    var canvasStates = new Map();
    // WebGL state (v0.67): contexts, shaders, programs and buffers are held
    // here and named by integer handles. Handles are scoped to one context.
    var glStates = new Map();
    var nextGlContext = 1;
    function glStateRaw(bits) {
      return glStates.get(Number(bits)) || null;
    }
    function glState(bits) {
      var st = glStates.get(Number(bits)) || null;
      if (!st || st.lost) return null;
      return st;
    }
    function glObject(st, bits) {
      return st ? (st.objects.get(Number(bits)) || null) : null;
    }
    function glResult(tag, payload) {
      var ptr = allocBytes(16);
      var dv = new DataView(memory().buffer);
      dv.setInt32(ptr, tag, true);
      dv.setBigInt64(ptr + 8, 0n, true);
      if (tag === 0) dv.setBigInt64(ptr + 8, BigInt(payload), true);
      else dv.setInt32(ptr + 8, payload, true);
      return ptr;
    }
    function glOk(value) {
      return glResult(0, value);
    }
    function glErr(message) {
      return glResult(1, writeString(String(message)));
    }
    function glUniformLoc(st, programBits, namePtr) {
      var program = glObject(st, programBits);
      if (!program || program.kind !== "program") return null;
      var name = readString(namePtr);
      var key = String(Number(programBits)) + ":" + name;
      if (st.uniforms.has(key)) return st.uniforms.get(key);
      var loc = null;
      try { loc = st.gl.getUniformLocation(program.value, name); } catch (e) { loc = null; }
      st.uniforms.set(key, loc);
      return loc;
    }
    var animations = new Map();
    var frameElapsedMs = 0;
    var frameCount = 0;
    // v0.77 canvas recording: CanvasCaptureMediaStreamTrack.requestFrame() driven
    // by the program's fixed-step clock. No automatic captureStream(fps) sampling.
    var recordings = new Map();
    // v0.78 GIF capture: during an 8 s WebM recording, keep 100 frames at
    // 320 px wide and 8 cs (12.5 fps) for the page's own LZW GIF encoder.
    var GIF_WIDTH = 320;
    var GIF_FRAME_COUNT = 100;
    var GIF_LAST_WEBM_FRAME = 239;
    // v0.80 recording format (webm or mp4) and soundtrack choice per canvas.
    var recordConfigs = new Map();
    function recordAudioStop(rec) {
      if (!rec) return;
      try { if (rec.audioSrc) { rec.audioSrc.stop(); rec.audioSrc.disconnect(); } } catch (e) {}
      rec.audioSrc = null;
      try { if (rec.audioCtx && rec.audioCtx.state !== "closed" && typeof rec.audioCtx.close === "function") rec.audioCtx.close(); } catch (e) {}
      rec.audioCtx = null;
    }
    function captureGifFrame(rec) {
      if (!rec || !rec.gifEnabled || !rec.el || rec.gifFrames.length >= GIF_FRAME_COUNT) return;
      try {
        var el = rec.el;
        var sw = Number(el.width) || 0;
        var sh = Number(el.height) || 0;
        if (sw <= 0 || sh <= 0) { rec.gifError = "The canvas has no drawable pixels."; rec.gifEnabled = false; return; }
        var gh = Math.max(1, Math.round(sh * GIF_WIDTH / sw));
        if (!rec.gifCanvas) {
          if (!doc || typeof doc.createElement !== "function") { rec.gifError = "This browser cannot create a GIF capture canvas."; rec.gifEnabled = false; return; }
          rec.gifCanvas = doc.createElement("canvas");
          rec.gifCanvas.width = GIF_WIDTH;
          rec.gifCanvas.height = gh;
          rec.gifCtx = rec.gifCanvas.getContext("2d", { willReadFrequently: true });
          rec.gifHeight = gh;
        }
        if (!rec.gifCtx) { rec.gifError = "This browser cannot read 2D canvas pixels for GIF export."; rec.gifEnabled = false; return; }
        rec.gifCtx.drawImage(el, 0, 0, GIF_WIDTH, rec.gifHeight);
        var img = rec.gifCtx.getImageData(0, 0, GIF_WIDTH, rec.gifHeight);
        rec.gifFrames.push(new Uint8ClampedArray(img.data.buffer.slice(0)));
      } catch (e) {
        rec.gifError = "Could not capture a GIF frame: " + (e && e.message ? e.message : String(e));
        rec.gifEnabled = false;
      }
    }
    function recordDownload(rec) {
      try {
        if (!doc || typeof Blob !== "function" || typeof URL === "undefined" || typeof URL.createObjectURL !== "function") {
          rec.state = 4;
          rec.error = "This browser cannot create a download for the recorded file.";
          return;
        }
        var fallbackMime = rec.format === "mp4" ? "video/mp4" : "video/webm";
        var blob = new Blob(rec.chunks, { type: rec.mime || fallbackMime });
        rec.bytes = blob.size;
        var url = URL.createObjectURL(blob);
        rec.url = url;
        var a = doc.createElement("a");
        a.href = url;
        a.download = rec.name || (rec.format === "mp4" ? "studio-loop.mp4" : "studio-loop.webm");
        a.style.display = "none";
        if (doc.body && doc.body.appendChild) doc.body.appendChild(a);
        if (typeof a.click === "function") a.click();
        if (doc.body && doc.body.removeChild) doc.body.removeChild(a);
        setTimeout(function () {
          try { if (rec.url && typeof URL.revokeObjectURL === "function") URL.revokeObjectURL(rec.url); } catch (e) {}
          rec.url = "";
        }, 60000);
      } catch (e) {
        rec.state = 4;
        rec.error = "Could not save the recording: " + (e && e.message ? e.message : String(e));
      }
    }
    function deviceRatio() {
      var d = typeof opts.devicePixelRatio === "number" ? opts.devicePixelRatio : (typeof devicePixelRatio === "number" ? devicePixelRatio : 1);
      return d > 0 ? d : 1;
    }
    function readIntList(ptr) {
      var dv = new DataView(memory().buffer);
      var n = Number(dv.getBigInt64(ptr, true));
      var data = dv.getInt32(ptr + 16, true);
      var out = [];
      for (var i = 0; i < n; i++) out.push(Number(dv.getBigInt64(data + i * 8, true)));
      return out;
    }
    function readFloatList(ptr) {
      var dv = new DataView(memory().buffer);
      var n = Number(dv.getBigInt64(ptr, true));
      var data = dv.getInt32(ptr + 16, true);
      var out = [];
      for (var i = 0; i < n; i++) out.push(dv.getFloat64(data + i * 8, true));
      return out;
    }
    function buildIntList(vals) {
      var n = vals.length;
      var dataPtr = n > 0 ? allocBytes(n * 8) : 0;
      var listPtr = allocBytes(24);
      var dv = new DataView(memory().buffer);
      dv.setBigInt64(listPtr, BigInt(n), true);
      dv.setBigInt64(listPtr + 8, BigInt(n), true);
      dv.setInt32(listPtr + 16, dataPtr, true);
      for (var i = 0; i < n; i++) dv.setBigInt64(dataPtr + i * 8, BigInt(vals[i]), true);
      return listPtr;
    }
    function canvasCtx(handle) {
      var el = nodeFor(handle);
      var key = Number(handle);
      var st = canvasStates.get(key);
      if (!st) {
        var ctx = null;
        try { ctx = el && typeof el.getContext === "function" ? el.getContext("2d") : null; } catch (e) { ctx = null; }
        st = { el: el, ctx: ctx, dpr: deviceRatio() };
        canvasStates.set(key, st);
      }
      return st;
    }
    function sizeCanvas(st, cssW, cssH) {
      var el = st.el;
      if (!el) return;
      st.dpr = deviceRatio();
      var w = Math.max(1, Math.round(cssW * st.dpr));
      var h = Math.max(1, Math.round(cssH * st.dpr));
      el.width = w;
      el.height = h;
      if (el.style) {
        el.style.width = String(cssW) + "px";
        el.style.height = String(cssH) + "px";
      }
      if (st.ctx && typeof st.ctx.setTransform === "function") st.ctx.setTransform(st.dpr, 0, 0, st.dpr, 0, 0);
    }
    function canvasLogical(st) {
      var el = st.el;
      var dpr = st.dpr || 1;
      return { w: el ? Number(el.width) / dpr : 0, h: el ? Number(el.height) / dpr : 0 };
    }
    function rgbaText(r, g, b, a) {
      function clamp(v) { return Math.max(0, Math.min(255, Math.round(Number(v)))); }
      var alpha = clamp(a) / 255;
      var at = alpha === 0 ? "0" : alpha === 1 ? "1" : String(Number(alpha.toFixed(3)));
      return "rgba(" + clamp(r) + ", " + clamp(g) + ", " + clamp(b) + ", " + at + ")";
    }
    function nowMs() {
      if (typeof opts.now === "function") return Number(opts.now());
      if (typeof performance !== "undefined" && typeof performance.now === "function") return performance.now();
      return Date.now();
    }
    var rafFn = typeof opts.requestAnimationFrame === "function" ? opts.requestAnimationFrame : (typeof requestAnimationFrame === "function" ? function (fn) { return requestAnimationFrame(fn); } : function (fn) { return setTimeout(function () { fn(nowMs()); }, 16); });
    var cafFn = typeof opts.cancelAnimationFrame === "function" ? opts.cancelAnimationFrame : (typeof cancelAnimationFrame === "function" ? function (id) { cancelAnimationFrame(id); } : function (id) { clearTimeout(id); });

    var env = {
      print_i64: function (v) {
        emit(String(v));
      },
      print_f64: function (v) {
        emit(formatG(v));
      },
      print_bool: function (v) {
        emit(v !== 0 ? "true" : "false");
      },
      print_str: function (ptr) {
        emit(readString(ptr));
      },
      io_args: function () {
        return buildStringList([]);
      },
      str_f64: function (v) {
        return writeString(formatG(v));
      },
      from_codepoint: function (cp) {
        var n = Number(cp);
        if (!Number.isInteger(n) || n < 0 || n > 0x10ffff || (n >= 0xd800 && n <= 0xdfff)) return writeString("");
        return writeString(String.fromCodePoint(n));
      },
      parse_i64: function (ptr) {
        return parseI64(readString(ptr));
      },
      parse_f64: function (ptr) {
        return parseF64(readString(ptr));
      },
      parse_i64_ok: function (ptr) {
        try { parseI64(readString(ptr)); return 1; } catch (e) { return 0; }
      },
      parse_f64_ok: function (ptr) {
        try { parseF64(readString(ptr)); return 1; } catch (e) { return 0; }
      },
      panic: function (ptr) {
        var msg = ptr ? readString(ptr) : "";
        var text = "panic: " + msg;
        if (typeof console !== "undefined" && console.error) console.error(text);
        throw new Error(text);
      },
      arith_fail: function (kind, line, filePtr) {
        var where = readString(filePtr) + ":" + String(line);
        var messages = {
          0: "error[E0330]: integer overflow: Int addition result does not fit in the signed 64-bit range at " + where,
          1: "error[E0330]: integer overflow: Int subtraction result does not fit in the signed 64-bit range at " + where,
          2: "error[E0330]: integer overflow: Int multiplication result does not fit in the signed 64-bit range at " + where,
          3: "error[E0330]: integer overflow: Int negation result does not fit in the signed 64-bit range at " + where,
          4: "error[E0331]: integer division by zero at " + where,
          5: "error[E0331]: integer remainder by zero at " + where,
          6: "error[E0330]: integer overflow: Int division result does not fit in the signed 64-bit range at " + where
        };
        var text = messages[kind] || ("runtime error: unknown arithmetic failure at " + where);
        if (typeof console !== "undefined" && console.error) console.error(text);
        throw new Error(text);
      },
      recursion_fail: function (line, filePtr) {
        var text = "error[E0332]: recursion limit exceeded: maximum call depth is 4096 frames at " + readString(filePtr) + ":" + String(line);
        if (typeof console !== "undefined" && console.error) console.error(text);
        throw new Error(text);
      },
      list_oob: function (index, length) {
        var text = "runtime error: list index " + String(index) + " is out of range (length " + String(length) + ")";
        if (typeof console !== "undefined" && console.error) console.error(text);
        throw new Error(text);
      },
      str_split: function (ptr, sepPtr) {
        var s = readString(ptr);
        var sep = readString(sepPtr);
        if (s.length === 0) return buildStringList([]);
        return buildStringList(sep.length === 0 ? Array.from(s) : s.split(sep));
      },
      str_join: function (listPtr, sepPtr) {
        var dv = new DataView(memory().buffer);
        var len = Number(dv.getBigInt64(listPtr, true));
        var data = dv.getInt32(listPtr + 16, true);
        var parts = [];
        for (var i = 0; i < len; i++) {
          parts.push(readString(new DataView(memory().buffer).getInt32(data + i * 8, true)));
        }
        return writeString(parts.join(readString(sepPtr)));
      },
      str_trim: function (ptr) {
        return writeString(readString(ptr).replace(/^[ \t\n\r]+|[ \t\n\r]+$/g, ""));
      },
      str_replace: function (ptr, fromPtr, toPtr) {
        var s = readString(ptr);
        var from = readString(fromPtr);
        var to = readString(toPtr);
        return writeString(from.length === 0 ? s : s.split(from).join(to));
      },
      str_contains: function (ptr, subPtr) {
        return readString(ptr).indexOf(readString(subPtr)) >= 0 ? 1 : 0;
      },
      str_index_of: function (ptr, subPtr) {
        return BigInt(byteIndexOf(readBytes(ptr), readBytes(subPtr)));
      },
      str_starts_with: function (ptr, prefixPtr) {
        return readString(ptr).indexOf(readString(prefixPtr)) === 0 ? 1 : 0;
      },
      str_ends_with: function (ptr, suffixPtr) {
        var s = readString(ptr);
        var suffix = readString(suffixPtr);
        return suffix.length <= s.length && s.slice(s.length - suffix.length) === suffix ? 1 : 0;
      },
      str_upper: function (ptr) {
        return writeString(readString(ptr).replace(/[a-z]/g, function (c) {
          return String.fromCharCode(c.charCodeAt(0) - 32);
        }));
      },
      str_lower: function (ptr) {
        return writeString(readString(ptr).replace(/[A-Z]/g, function (c) {
          return String.fromCharCode(c.charCodeAt(0) + 32);
        }));
      },
      str_char_at: function (ptr, idx) {
        var bytes = readBytes(ptr);
        var i = Number(idx);
        if (i < 0 || i >= bytes.length) return writeString("");
        if ((bytes[i] & 0xc0) === 0x80) return writeString("");
        var len = utf8Len(bytes[i]);
        if (i + len > bytes.length) len = 1;
        return writeString(new TextDecoder().decode(bytes.subarray(i, i + len)));
      },
      str_byte_at: function (ptr, idx) {
        var buf = memory().buffer;
        var len = new DataView(buf).getInt32(ptr, true);
        var i = Number(idx);
        if (i < 0 || i >= len) return BigInt(-1);
        return BigInt(new Uint8Array(buf)[ptr + 4 + i]);
      },
      str_slice: function (ptr, start, end) {
        var bytes = readBytes(ptr);
        var s = Number(start);
        var e = Number(end);
        if (s < 0) s = 0;
        if (e > bytes.length) e = bytes.length;
        if (s >= e) return writeString("");
        return writeString(new TextDecoder().decode(bytes.subarray(s, e)));
      },
      list_index_of: function (listPtr, valueBits, kind) {
        var dv = new DataView(memory().buffer);
        var len = Number(dv.getBigInt64(listPtr, true));
        var data = dv.getInt32(listPtr + 16, true);
        var vPtr = Number(valueBits & BigInt("0xffffffff"));
        var vStr = kind === 3 ? readString(vPtr) : "";
        for (var i = 0; i < len; i++) {
          var addr = data + i * 8;
          var d = new DataView(memory().buffer);
          if (kind === 0) {
            if (d.getBigInt64(addr, true) === valueBits) return BigInt(i);
          } else if (kind === 1) {
            if (d.getFloat64(addr, true) === f64FromBits(valueBits)) return BigInt(i);
          } else if (kind === 2) {
            if ((d.getInt32(addr, true) !== 0) === ((valueBits & BigInt(1)) !== BigInt(0))) return BigInt(i);
          } else if (readString(d.getInt32(addr, true)) === vStr) {
            return BigInt(i);
          }
        }
        return BigInt(-1);
      },
      list_sort: function (listPtr, kind) {
        var dv = new DataView(memory().buffer);
        var len = Number(dv.getBigInt64(listPtr, true));
        var data = dv.getInt32(listPtr + 16, true);
        var vals = [];
        for (var i = 0; i < len; i++) {
          var addr = data + i * 8;
          if (kind === 0) {
            vals.push({ bits: dv.getBigInt64(addr, true), ptr: 0, num: 0, bytes: new Uint8Array() });
          } else if (kind === 1) {
            vals.push({ bits: BigInt(0), ptr: 0, num: dv.getFloat64(addr, true), bytes: new Uint8Array() });
          } else {
            var p = dv.getInt32(addr, true);
            vals.push({ bits: BigInt(0), ptr: p, num: 0, bytes: readBytes(p) });
          }
        }
        function cmp(a, b) {
          if (kind === 0) return a.bits < b.bits ? -1 : a.bits > b.bits ? 1 : 0;
          if (kind === 1) return a.num < b.num ? -1 : a.num > b.num ? 1 : 0;
          return compareUtf8(a.bytes, b.bytes);
        }
        // Stable bottom-up merge sort (O(n log n)).
        for (var width = 1; width < len; width *= 2) {
          var merged = new Array(len);
          for (var start = 0; start < len; start += width * 2) {
            var mid = Math.min(start + width, len);
            var end = Math.min(start + width * 2, len);
            var li = start;
            var ri = mid;
            var oi = start;
            while (li < mid && ri < end) {
              if (cmp(vals[li], vals[ri]) <= 0) merged[oi++] = vals[li++];
              else merged[oi++] = vals[ri++];
            }
            while (li < mid) merged[oi++] = vals[li++];
            while (ri < end) merged[oi++] = vals[ri++];
          }
          vals = merged;
        }
        var dataOut = len > 0 ? allocBytes(len * 8) : 0;
        var listOut = allocBytes(24);
        var out = new DataView(memory().buffer);
        out.setBigInt64(listOut, BigInt(len), true);
        out.setBigInt64(listOut + 8, BigInt(len), true);
        out.setInt32(listOut + 16, dataOut, true);
        for (var k = 0; k < len; k++) {
          var v = vals[k];
          if (kind === 0) out.setBigInt64(dataOut + k * 8, v.bits, true);
          else if (kind === 1) out.setFloat64(dataOut + k * 8, v.num, true);
          else {
            retainPtr(v.ptr);
            out.setInt32(dataOut + k * 8, v.ptr, true);
            out.setInt32(dataOut + k * 8 + 4, 0, true);
          }
        }
        return listOut;
      },
      pow_f64: function (a, b) {
        return Math.pow(a, b);
      },
      exp_f64: function (x) {
        return Math.exp(x);
      },
      log_f64: function (x) {
        return Math.log(x);
      },
      log10_f64: function (x) {
        return Math.log10(x);
      },
      sin_f64: function (x) {
        return Math.sin(x);
      },
      cos_f64: function (x) {
        return Math.cos(x);
      },
      tan_f64: function (x) {
        return Math.tan(x);
      },
      hypot_f64: function (a, b) {
        return Math.hypot(a, b);
      },
      round_f64: function (x) {
        return x < 0 ? -Math.floor(-x + 0.5) : Math.floor(x + 0.5);
      },
      random_f64: function (seed) {
        return splitMix(seed);
      },
      time_now_ms: function () {
        return BigInt(Date.now());
      },
      time_now_secs: function () {
        return BigInt(Math.floor(Date.now() / 1000));
      },
      assert_fail: function (ptr, line) {
        var msg = ptr ? readString(ptr) : "";
        var where = "runtime error: assertion failed at line " + String(line) + (msg ? ": " + msg : "");
        throw new Error(where);
      },

      // Built-in `web` DOM module (v0.7). See docs/spec/10-web-and-playground.md.
      web_by_id: function (ptr) {
        if (!doc) return 0n;
        return handleFor(doc.getElementById(readString(ptr)));
      },
      web_create: function (ptr) {
        if (!doc) return 0n;
        return handleFor(doc.createElement(readString(ptr)));
      },
      web_append: function (parentHandle, childHandle) {
        var parent = nodeFor(parentHandle);
        var child = nodeFor(childHandle);
        if (parent && child) parent.appendChild(child);
      },
      web_set_text: function (nodeHandle, ptr) {
        var el = nodeFor(nodeHandle);
        if (el) el.textContent = readString(ptr);
      },
      web_set_attr: function (nodeHandle, namePtr, valuePtr) {
        var el = nodeFor(nodeHandle);
        if (el) el.setAttribute(readString(namePtr), readString(valuePtr));
      },
      web_get_attr: function (nodeHandle, namePtr) {
        var el = nodeFor(nodeHandle);
        var name = readString(namePtr);
        var value = el ? el.getAttribute(name) : "";
        return writeString(value == null ? "" : String(value));
      },
      web_get_value: function (nodeHandle) {
        var el = nodeFor(nodeHandle);
        var value = el && el.value != null ? String(el.value) : "";
        return writeString(value);
      },
      web_set_value: function (nodeHandle, ptr) {
        var el = nodeFor(nodeHandle);
        if (el) el.value = readString(ptr);
      },
      web_clear_children: function (nodeHandle) {
        var el = nodeFor(nodeHandle);
        if (!el) return;
        while (el.firstChild) el.removeChild(el.firstChild);
      },
      web_on: function (nodeHandle, eventPtr, handlerPtr) {
        var el = nodeFor(nodeHandle);
        if (!el) return;
        var eventName = readString(eventPtr);
        var handlerName = readString(handlerPtr);
        var listener = function (ev) {
          var fn = instance && instance.exports[handlerName];
          if (typeof fn !== "function") {
            if (typeof console !== "undefined" && console.error) {
              console.error("Velith web: event handler " + handlerName + " is not an exported function");
            }
            return;
          }
          lastEvent = ev || null;
          var targetEl = (ev && ev.target) ? ev.target : ((ev && ev.currentTarget) ? ev.currentTarget : el);
          var targetHandle = handleFor(targetEl);
          if (fn.length >= 1) fn(targetHandle);
          else fn();
        };
        el.addEventListener(eventName, listener);
        domListeners.push({ el: el, eventName: eventName, listener: listener });
      },
      web_on_closure: function (nodeHandle, eventPtr, closurePtr, arity) {
        var el = nodeFor(nodeHandle);
        if (!el) return;
        var eventName = readString(eventPtr);
        var map = closureHandlers ? closureHandlers.get(el) : null;
        if (closureHandlers && !map) {
          map = Object.create(null);
          closureHandlers.set(el, map);
        }
        var prev = map ? map[eventName] : null;
        if (prev) {
          if (typeof el.removeEventListener === "function") el.removeEventListener(eventName, prev.listener);
          if (prev.closure && instance && typeof instance.exports.__vel_drop_closure === "function") {
            instance.exports.__vel_drop_closure(prev.closure);
          }
        }
        var handlerClosure = closurePtr;
        var listener = function (ev) {
          if (!instance) return;
          lastEvent = ev || null;
          var targetEl = (ev && ev.target) ? ev.target : ((ev && ev.currentTarget) ? ev.currentTarget : el);
          var targetHandle = handleFor(targetEl);
          if (arity >= 1) instance.exports.__vel_call_closure1(handlerClosure, targetHandle);
          else instance.exports.__vel_call_closure0(handlerClosure);
        };
        el.addEventListener(eventName, listener);
        domListeners.push({ el: el, eventName: eventName, listener: listener });
        if (map) map[eventName] = { listener: listener, closure: handlerClosure };
      },
      // v0.20 event state, focus, clipboard and downloads.
      web_event_key: function () {
        var key = lastEvent && lastEvent.key != null ? String(lastEvent.key) : "";
        return writeString(key);
      },
      web_event_shift: function () {
        return lastEvent && lastEvent.shiftKey ? 1 : 0;
      },
      web_event_ctrl: function () {
        return lastEvent && (lastEvent.ctrlKey || lastEvent.metaKey) ? 1 : 0;
      },
      web_event_alt: function () {
        return lastEvent && lastEvent.altKey ? 1 : 0;
      },
      web_event_x: function () {
        return BigInt(lastEvent && lastEvent.clientX != null ? Math.round(Number(lastEvent.clientX)) : 0);
      },
      web_event_y: function () {
        return BigInt(lastEvent && lastEvent.clientY != null ? Math.round(Number(lastEvent.clientY)) : 0);
      },
      web_capture: function (nodeHandle) {
        var el = nodeFor(nodeHandle);
        try {
          if (el && typeof el.setPointerCapture === "function" && lastEvent && lastEvent.pointerId != null) el.setPointerCapture(lastEvent.pointerId);
        } catch (e) {}
      },
      web_element_at: function (x, y) {
        var el = null;
        try {
          if (doc && typeof doc.elementFromPoint === "function") el = doc.elementFromPoint(Number(x), Number(y));
        } catch (e) {}
        if (!el && doc && doc.body) el = doc.body;
        return handleFor(el);
      },
      web_prevent_default: function () {
        if (lastEvent && typeof lastEvent.preventDefault === "function") lastEvent.preventDefault();
      },
      web_focus: function (nodeHandle) {
        var el = nodeFor(nodeHandle);
        if (el && typeof el.focus === "function") el.focus();
      },
      web_select: function (nodeHandle) {
        var el = nodeFor(nodeHandle);
        if (el && typeof el.select === "function") el.select();
      },
      web_copy_text: function (ptr) {
        var text = readString(ptr);
        if (clipboard && typeof clipboard.writeText === "function") {
          try {
            Promise.resolve(clipboard.writeText(text)).catch(function () {});
            return 1;
          } catch (e) {
            return 0;
          }
        }
        if (!doc) return 0;
        try {
          var ta = doc.createElement("textarea");
          ta.value = text;
          ta.setAttribute("readonly", "");
          ta.style.position = "fixed";
          ta.style.opacity = "0";
          if (doc.body && doc.body.appendChild) doc.body.appendChild(ta);
          if (typeof ta.select === "function") ta.select();
          var ok = !!(doc.execCommand && doc.execCommand("copy"));
          if (doc.body && doc.body.removeChild) doc.body.removeChild(ta);
          return ok ? 1 : 0;
        } catch (e) {
          return 0;
        }
      },
      web_download: function (namePtr, textPtr) {
        var name = readString(namePtr);
        var text = readString(textPtr);
        if (downloadFn) {
          try {
            downloadFn(name, text);
            return 1;
          } catch (e) {
            return 0;
          }
        }
        try {
          if (!doc || typeof Blob !== "function" || typeof URL === "undefined" || typeof URL.createObjectURL !== "function") return 0;
          var blob = new Blob([text], { type: "text/csv;charset=utf-8" });
          var url = URL.createObjectURL(blob);
          var a = doc.createElement("a");
          a.href = url;
          a.download = name;
          if (doc.body && doc.body.appendChild) doc.body.appendChild(a);
          if (typeof a.click === "function") a.click();
          if (doc.body && doc.body.removeChild) doc.body.removeChild(a);
          URL.revokeObjectURL(url);
          return 1;
        } catch (e) {
          return 0;
        }
      },
      web_paste_text: function (closurePtr) {
        var schedule = timerSetTimeout || function (fn) { return setTimeout(fn, 0); };
        function deliver(text) {
          try { callClosure1s(closurePtr, text); } finally { dropClosure(closurePtr); }
        }
        if (clipboard && typeof clipboard.readText === "function") {
          try {
            Promise.resolve(clipboard.readText()).then(function (text) {
              schedule(function () { deliver(text == null ? "" : String(text)); }, 0);
            }).catch(function () {
              schedule(function () { deliver(""); }, 0);
            });
            return;
          } catch (e) {
            // fall through to an empty paste
          }
        }
        schedule(function () { deliver(""); }, 0);
      },
      // Browser WebSockets (v0.44). The JS socket never leaves the loader:
      // Velith holds an Int id, and the loader owns every closure and drops it
      // here (on error, on close, or when the socket cannot be created).
      web_ws_open: function (urlPtr, protoPtr, openPtr, messagePtr, errorPtr, closePtr) {
        var url = readString(urlPtr);
        var proto = readString(protoPtr);
        var id = ++wsSeq;
        var entry = { socket: null, closures: { open: openPtr, message: messagePtr, error: errorPtr, close: closePtr } };
        wsSockets.set(id, entry);
        var Ctor = WebSocketCtor;
        if (!Ctor) {
          wsScheduleError(entry, "WebSocket is not available in this browser");
          return BigInt(id);
        }
        var socket;
        try {
          socket = proto ? new Ctor(url, proto) : new Ctor(url);
        } catch (e) {
          wsScheduleError(entry, "WebSocket open failed: " + (e && e.message ? e.message : String(e)));
          return BigInt(id);
        }
        entry.socket = socket;
        try { socket.binaryType = "arraybuffer"; } catch (e) {}
        socket.onopen = function () {
          if (!entry.closures || !entry.closures.open) return;
          var ptr = entry.closures.open;
          entry.closures.open = 0;
          try { callClosure0(ptr); } finally { dropClosure(ptr); }
        };
        socket.onmessage = function (ev) {
          if (!entry.closures || !entry.closures.message) return;
          wsDecodeData(ev ? ev.data : "", function (text) {
            if (!entry.closures || !entry.closures.message) return;
            try { callClosure1s(entry.closures.message, text); } catch (e) {
              if (typeof console !== "undefined" && console.error) console.error(e);
            }
          });
        };
        socket.onerror = function () {
          if (!entry.closures || !entry.closures.error) return;
          var ptr = entry.closures.error;
          entry.closures.error = 0;
          try { callClosure1s(ptr, "WebSocket connection error"); } finally { dropClosure(ptr); }
        };
        socket.onclose = function (ev) {
          var c = entry.closures;
          wsSockets.delete(id);
          if (!c) return;
          if (c.close) {
            var ptr = c.close;
            c.close = 0;
            var code = ev && typeof ev.code === "number" ? ev.code : 1006;
            try { callClosure1i(ptr, code); } finally { dropClosure(ptr); }
          }
          wsDropAll(entry);
        };
        return BigInt(id);
      },
      web_ws_send_text: function (idBits, textPtr) {
        var entry = wsSockets.get(Number(idBits));
        if (!entry || !entry.socket || entry.socket.readyState !== 1) return 0;
        try { entry.socket.send(readString(textPtr)); return 1; } catch (e) { return 0; }
      },
      web_ws_send_binary: function (idBits, bytesPtr) {
        var entry = wsSockets.get(Number(idBits));
        if (!entry || !entry.socket || entry.socket.readyState !== 1) return 0;
        try {
          var bytes = readBytes(bytesPtr);
          entry.socket.send(bytes.slice());
          return 1;
        } catch (e) { return 0; }
      },
      web_ws_close: function (idBits, codeBits, reasonPtr) {
        var entry = wsSockets.get(Number(idBits));
        if (!entry || !entry.socket) return;
        try {
          var code = Number(codeBits);
          var reason = readString(reasonPtr);
          if (code >= 1000 && code <= 4999) entry.socket.close(code, reason);
          else entry.socket.close();
        } catch (e) {}
      },
      web_ws_ready_state: function (idBits) {
        var entry = wsSockets.get(Number(idBits));
        if (!entry) return BigInt(3);
        if (!entry.socket) return BigInt(3);
        return BigInt(entry.socket.readyState);
      },
      // Canvas drawing, buffered pixels and animation (v0.64).
      web_canvas: function (ptr) {
        var el = doc && typeof doc.getElementById === "function" ? doc.getElementById(readString(ptr)) : null;
        if (!el) return 0n;
        var h = handleFor(el);
        var st = canvasCtx(h);
        var cw = Number(el.clientWidth) || Number(el.width) || 300;
        var ch = Number(el.clientHeight) || Number(el.height) || 150;
        sizeCanvas(st, cw, ch);
        return h;
      },
      web_canvas_width: function (handle) {
        var st = canvasCtx(handle);
        return BigInt(st.el ? Number(st.el.width) || 0 : 0);
      },
      web_canvas_height: function (handle) {
        var st = canvasCtx(handle);
        return BigInt(st.el ? Number(st.el.height) || 0 : 0);
      },
      web_canvas_css_width: function (handle) {
        var st = canvasCtx(handle);
        if (!st.el) return 0n;
        if (Number(st.el.clientWidth) > 0) return BigInt(Math.round(Number(st.el.clientWidth)));
        return BigInt(Math.round(Number(st.el.width) / (st.dpr || 1)));
      },
      web_canvas_css_height: function (handle) {
        var st = canvasCtx(handle);
        if (!st.el) return 0n;
        if (Number(st.el.clientHeight) > 0) return BigInt(Math.round(Number(st.el.clientHeight)));
        return BigInt(Math.round(Number(st.el.height) / (st.dpr || 1)));
      },
      web_canvas_dpr: function (handle) {
        var st = canvasCtx(handle);
        return st.dpr;
      },
      web_canvas_resize: function (handle, w, h) {
        var st = canvasCtx(handle);
        sizeCanvas(st, Math.max(1, Number(w)), Math.max(1, Number(h)));
      },
      web_canvas_pointer_x: function (handle) {
        var st = canvasCtx(handle);
        if (!st.el || !lastEvent || lastEvent.clientX == null) return 0n;
        var rect = typeof st.el.getBoundingClientRect === "function" ? st.el.getBoundingClientRect() : { left: 0, top: 0, width: Number(st.el.clientWidth) || 0, height: Number(st.el.clientHeight) || 0 };
        return BigInt(Math.round(Number(lastEvent.clientX) - Number(rect.left || 0)));
      },
      web_canvas_pointer_y: function (handle) {
        var st = canvasCtx(handle);
        if (!st.el || !lastEvent || lastEvent.clientY == null) return 0n;
        var rect = typeof st.el.getBoundingClientRect === "function" ? st.el.getBoundingClientRect() : { left: 0, top: 0, width: Number(st.el.clientWidth) || 0, height: Number(st.el.clientHeight) || 0 };
        return BigInt(Math.round(Number(lastEvent.clientY) - Number(rect.top || 0)));
      },
      web_clear_canvas: function (handle, colorPtr) {
        var st = canvasCtx(handle);
        if (!st.ctx) return;
        var size = canvasLogical(st);
        if (typeof st.ctx.save === "function") st.ctx.save();
        if (typeof st.ctx.setTransform === "function") st.ctx.setTransform(st.dpr, 0, 0, st.dpr, 0, 0);
        st.ctx.fillStyle = readString(colorPtr);
        st.ctx.fillRect(0, 0, size.w, size.h);
        if (typeof st.ctx.restore === "function") st.ctx.restore();
      },
      web_fill_rect: function (handle, x, y, w, h, colorPtr) {
        var st = canvasCtx(handle);
        if (!st.ctx) return;
        st.ctx.fillStyle = readString(colorPtr);
        st.ctx.fillRect(Number(x), Number(y), Number(w), Number(h));
      },
      web_stroke_rect: function (handle, x, y, w, h, colorPtr) {
        var st = canvasCtx(handle);
        if (!st.ctx) return;
        st.ctx.strokeStyle = readString(colorPtr);
        st.ctx.strokeRect(Number(x), Number(y), Number(w), Number(h));
      },
      web_fill_circle: function (handle, cx, cy, r, colorPtr) {
        var st = canvasCtx(handle);
        if (!st.ctx) return;
        st.ctx.fillStyle = readString(colorPtr);
        st.ctx.beginPath();
        st.ctx.arc(Number(cx), Number(cy), Math.max(0, Number(r)), 0, Math.PI * 2);
        st.ctx.fill();
      },
      web_stroke_circle: function (handle, cx, cy, r, colorPtr) {
        var st = canvasCtx(handle);
        if (!st.ctx) return;
        st.ctx.strokeStyle = readString(colorPtr);
        st.ctx.beginPath();
        st.ctx.arc(Number(cx), Number(cy), Math.max(0, Number(r)), 0, Math.PI * 2);
        st.ctx.stroke();
      },
      web_stroke_arc: function (handle, cx, cy, r, start, end, colorPtr) {
        var st = canvasCtx(handle);
        if (!st.ctx) return;
        st.ctx.strokeStyle = readString(colorPtr);
        st.ctx.beginPath();
        st.ctx.arc(Number(cx), Number(cy), Math.max(0, Number(r)), Number(start), Number(end));
        st.ctx.stroke();
      },
      web_line: function (handle, x1, y1, x2, y2, colorPtr) {
        var st = canvasCtx(handle);
        if (!st.ctx) return;
        st.ctx.strokeStyle = readString(colorPtr);
        st.ctx.beginPath();
        st.ctx.moveTo(Number(x1), Number(y1));
        st.ctx.lineTo(Number(x2), Number(y2));
        st.ctx.stroke();
      },
      web_polyline: function (handle, listPtr, colorPtr) {
        var st = canvasCtx(handle);
        if (!st.ctx) return;
        var pts = readFloatList(listPtr);
        if (pts.length < 4) return;
        st.ctx.strokeStyle = readString(colorPtr);
        st.ctx.beginPath();
        st.ctx.moveTo(pts[0], pts[1]);
        for (var i = 2; i + 1 < pts.length; i += 2) st.ctx.lineTo(pts[i], pts[i + 1]);
        st.ctx.stroke();
      },
      web_fill_polygon: function (handle, listPtr, colorPtr) {
        var st = canvasCtx(handle);
        if (!st.ctx) return;
        var pts = readFloatList(listPtr);
        if (pts.length < 6) return;
        st.ctx.fillStyle = readString(colorPtr);
        st.ctx.beginPath();
        st.ctx.moveTo(pts[0], pts[1]);
        for (var i = 2; i + 1 < pts.length; i += 2) st.ctx.lineTo(pts[i], pts[i + 1]);
        st.ctx.closePath();
        st.ctx.fill();
      },
      web_path_begin: function (handle) {
        var st = canvasCtx(handle);
        if (st.ctx) st.ctx.beginPath();
      },
      web_path_move_to: function (handle, x, y) {
        var st = canvasCtx(handle);
        if (st.ctx) st.ctx.moveTo(Number(x), Number(y));
      },
      web_path_line_to: function (handle, x, y) {
        var st = canvasCtx(handle);
        if (st.ctx) st.ctx.lineTo(Number(x), Number(y));
      },
      web_path_close: function (handle) {
        var st = canvasCtx(handle);
        if (st.ctx) st.ctx.closePath();
      },
      web_path_fill: function (handle, colorPtr) {
        var st = canvasCtx(handle);
        if (!st.ctx) return;
        st.ctx.fillStyle = readString(colorPtr);
        st.ctx.fill();
      },
      web_path_stroke: function (handle, colorPtr) {
        var st = canvasCtx(handle);
        if (!st.ctx) return;
        st.ctx.strokeStyle = readString(colorPtr);
        st.ctx.stroke();
      },
      web_rgba: function (r, g, b, a) {
        return writeString(rgbaText(Number(r), Number(g), Number(b), Number(a)));
      },
      web_set_line_width: function (handle, w) {
        var st = canvasCtx(handle);
        if (st.ctx) st.ctx.lineWidth = Math.max(0, Number(w));
      },
      web_set_alpha: function (handle, a) {
        var st = canvasCtx(handle);
        if (st.ctx) st.ctx.globalAlpha = Math.max(0, Math.min(1, Number(a)));
      },
      web_translate: function (handle, x, y) {
        var st = canvasCtx(handle);
        if (st.ctx) st.ctx.translate(Number(x), Number(y));
      },
      web_rotate: function (handle, angle) {
        var st = canvasCtx(handle);
        if (st.ctx) st.ctx.rotate(Number(angle));
      },
      web_scale: function (handle, sx, sy) {
        var st = canvasCtx(handle);
        if (st.ctx) st.ctx.scale(Number(sx), Number(sy));
      },
      web_save: function (handle) {
        var st = canvasCtx(handle);
        if (st.ctx) st.ctx.save();
      },
      web_restore: function (handle) {
        var st = canvasCtx(handle);
        if (st.ctx) st.ctx.restore();
      },
      web_text: function (handle, textPtr, x, y, size, familyPtr, colorPtr) {
        var st = canvasCtx(handle);
        if (!st.ctx) return;
        st.ctx.font = String(Number(size)) + "px " + readString(familyPtr);
        st.ctx.fillStyle = readString(colorPtr);
        if (typeof st.ctx.fillText === "function") st.ctx.fillText(readString(textPtr), Number(x), Number(y));
      },
      web_text_align: function (handle, alignPtr) {
        var st = canvasCtx(handle);
        if (st.ctx) st.ctx.textAlign = readString(alignPtr);
      },
      web_set_linear_gradient: function (handle, x0, y0, x1, y1, c0Ptr, c1Ptr) {
        var st = canvasCtx(handle);
        if (!st.ctx || typeof st.ctx.createLinearGradient !== "function") return;
        var g = st.ctx.createLinearGradient(Number(x0), Number(y0), Number(x1), Number(y1));
        g.addColorStop(0, readString(c0Ptr));
        g.addColorStop(1, readString(c1Ptr));
        st.ctx.fillStyle = g;
      },
      web_set_radial_gradient: function (handle, x0, y0, r0, x1, y1, r1, c0Ptr, c1Ptr) {
        var st = canvasCtx(handle);
        if (!st.ctx || typeof st.ctx.createRadialGradient !== "function") return;
        var g = st.ctx.createRadialGradient(Number(x0), Number(y0), Number(r0), Number(x1), Number(y1), Number(r1));
        g.addColorStop(0, readString(c0Ptr));
        g.addColorStop(1, readString(c1Ptr));
        st.ctx.fillStyle = g;
      },
      web_fill_rect_current: function (handle, x, y, w, h) {
        var st = canvasCtx(handle);
        if (st.ctx) st.ctx.fillRect(Number(x), Number(y), Number(w), Number(h));
      },
      web_fill_path_current: function (handle) {
        var st = canvasCtx(handle);
        if (st.ctx) st.ctx.fill();
      },
      web_clip_rect: function (handle, x, y, w, h) {
        var st = canvasCtx(handle);
        if (!st.ctx) return;
        st.ctx.save();
        st.ctx.beginPath();
        st.ctx.rect(Number(x), Number(y), Number(w), Number(h));
        st.ctx.clip();
      },
      web_clip_reset: function (handle) {
        var st = canvasCtx(handle);
        if (st.ctx) st.ctx.restore();
      },
      web_draw_image: function (handle, srcPtr, x, y, w, h) {
        var st = canvasCtx(handle);
        if (!st.ctx) return;
        var Img = opts.Image || (typeof Image !== "undefined" ? Image : null);
        if (!Img) return;
        var img = new Img();
        var draw = function () { st.ctx.drawImage(img, Number(x), Number(y), Number(w), Number(h)); };
        img.onload = draw;
        img.src = readString(srcPtr);
      },
      web_blit_pixels: function (handle, w, h, listPtr, x, y, scale) {
        var st = canvasCtx(handle);
        if (!st.ctx) return;
        var width = Math.max(0, Number(w));
        var height = Math.max(0, Number(h));
        if (width === 0 || height === 0) return;
        var vals = readIntList(listPtr);
        var img = typeof st.ctx.createImageData === "function" ? st.ctx.createImageData(width, height) : null;
        if (!img && doc && typeof doc.createElement === "function") {
          var probe = doc.createElement("canvas").getContext("2d");
          if (probe && typeof probe.createImageData === "function") img = probe.createImageData(width, height);
        }
        if (!img) return;
        var n = Math.min(vals.length, width * height);
        for (var i = 0; i < n; i++) {
          var v = vals[i] >>> 0;
          img.data[i * 4] = (v >>> 24) & 255;
          img.data[i * 4 + 1] = (v >>> 16) & 255;
          img.data[i * 4 + 2] = (v >>> 8) & 255;
          img.data[i * 4 + 3] = v & 255;
        }
        var sc = Number(scale);
        if (!(sc > 0)) sc = 1;
        if (sc === 1 && typeof st.ctx.putImageData === "function") {
          st.ctx.putImageData(img, Math.round(Number(x)), Math.round(Number(y)));
          return;
        }
        if (doc && typeof doc.createElement === "function" && typeof st.ctx.drawImage === "function") {
          var off = doc.createElement("canvas");
          off.width = width;
          off.height = height;
          var octx = off.getContext("2d");
          if (octx && typeof octx.putImageData === "function") {
            octx.putImageData(img, 0, 0);
            st.ctx.drawImage(off, Number(x), Number(y), width * sc, height * sc);
          }
        }
      },
      web_read_pixels: function (handle, x, y, w, h) {
        var st = canvasCtx(handle);
        if (!st.ctx || typeof st.ctx.getImageData !== "function") return buildIntList([]);
        var img = st.ctx.getImageData(Number(x), Number(y), Math.max(0, Number(w)), Math.max(0, Number(h)));
        var vals = [];
        var d = img.data;
        for (var i = 0; i + 3 < d.length; i += 4) {
          vals.push(((d[i] << 24) | (d[i + 1] << 16) | (d[i + 2] << 8) | d[i + 3]) >>> 0);
        }
        return buildIntList(vals);
      },
      web_animation_start: function (handle, closurePtr) {
        var key = Number(handle);
        var prev = animations.get(key);
        if (prev) {
          prev.stopped = true;
          if (prev.raf != null) cafFn(prev.raf);
          dropClosure(prev.closure);
        }
        var state = { stopped: false, closure: closurePtr, raf: null, started: false, last: 0, start: 0, elapsed: 0, count: 0 };
        animations.set(key, state);
        var tick = function (ts) {
          if (state.stopped) return;
          var now = typeof ts === "number" ? ts : nowMs();
          if (!state.started) {
            state.started = true;
            state.start = now;
            state.last = now;
          }
          var delta = Math.max(0, Math.round(now - state.last));
          state.last = now;
          state.elapsed = Math.max(0, Math.round(now - state.start));
          state.count++;
          frameElapsedMs = state.elapsed;
          frameCount = state.count;
          try {
            if (state.closure) callClosure1i(state.closure, delta);
          } catch (e) {
            state.stopped = true;
            animations.delete(key);
            if (state.closure) { var ptr = state.closure; state.closure = 0; dropClosure(ptr); }
            throw e;
          }
          if (!state.stopped) state.raf = rafFn(tick);
        };
        state.raf = rafFn(tick);
      },
      web_animation_stop: function (handle) {
        var key = Number(handle);
        var state = animations.get(key);
        if (!state) return;
        state.stopped = true;
        if (state.raf != null) cafFn(state.raf);
        animations.delete(key);
        if (state.closure) { var ptr = state.closure; state.closure = 0; dropClosure(ptr); }
      },
      web_frame_elapsed: function () {
        return BigInt(frameElapsedMs);
      },
      web_frame_count: function () {
        return BigInt(frameCount);
      },
      web_record_config: function (nodeHandle, formatPtr, scenePtr, audioPtr) {
        var key = Number(nodeHandle);
        var fmt = (readString(formatPtr) || "webm").toLowerCase();
        var aud = (readString(audioPtr) || "").toLowerCase();
        recordConfigs.set(key, {
          format: fmt === "mp4" ? "mp4" : "webm",
          soundScene: readString(scenePtr) || "",
          soundOn: aud === "" || aud === "on" || aud === "1" || aud === "true" || aud === "yes"
        });
      },
      web_record_start: function (nodeHandle) {
        var el = nodeFor(nodeHandle);
        var key = Number(nodeHandle);
        var old = recordings.get(key);
        if (old) {
          try {
            if (old.recorder && old.recorder.state !== "inactive") {
              old.recorder.onstop = null;
              old.recorder.ondataavailable = null;
              old.recorder.stop();
            }
            recordAudioStop(old);
            if (old.stream && old.stream.getTracks) old.stream.getTracks().forEach(function (t) { try { t.stop(); } catch (e) {} });
          } catch (e) {}
        }
        var cfg = recordConfigs.get(key) || { format: "webm", soundScene: "", soundOn: false };
        var rec = { state: 0, error: "", chunks: [], bytes: 0, mime: "", stream: null, track: null, recorder: null, name: cfg.format === "mp4" ? "studio-loop.mp4" : "studio-loop.webm", url: "",
          el: el, frameIndex: 0, gifEnabled: true, gifFrames: [], gifWidth: GIF_WIDTH, gifHeight: 0, gifCanvas: null, gifCtx: null, gifError: "",
          format: cfg.format, soundScene: cfg.soundScene, soundOn: cfg.soundOn, audio: false, audioCtx: null, audioSrc: null, audioStarted: false };
        recordings.set(key, rec);
        if (!el || typeof el.captureStream !== "function") {
          rec.state = 4;
          rec.error = "This browser cannot capture the canvas (captureStream is not available).";
          return 0n;
        }
        var MR = typeof MediaRecorder !== "undefined" ? MediaRecorder : null;
        if (!MR) {
          rec.state = 4;
          rec.error = "This browser cannot record video (MediaRecorder is not available).";
          return 0n;
        }
        var wantsMp4 = cfg.format === "mp4";
        var mime = "";
        var candidates = wantsMp4
          ? ["video/mp4;codecs=vp9,opus", "video/mp4"]
          : ["video/webm;codecs=vp9,opus", "video/webm;codecs=vp9", "video/webm;codecs=vp8,opus", "video/webm;codecs=vp8", "video/webm"];
        for (var ci = 0; ci < candidates.length; ci++) {
          if (typeof MR.isTypeSupported === "function" && MR.isTypeSupported(candidates[ci])) { mime = candidates[ci]; break; }
        }
        if (!mime && typeof MR.isTypeSupported === "function") {
          rec.state = 4;
          rec.error = "This browser cannot record " + (wantsMp4 ? "MP4" : "WebM") + " video.";
          return 0n;
        }
        try {
          rec.stream = el.captureStream(0);
          rec.track = rec.stream.getVideoTracks()[0];
          if (!rec.track || typeof rec.track.requestFrame !== "function") {
            rec.state = 4;
            rec.error = "This browser cannot capture single canvas frames (requestFrame is not available).";
            return 0n;
          }
        } catch (e) {
          rec.state = 4;
          rec.error = "Could not start canvas capture: " + (e && e.message ? e.message : String(e));
          return 0n;
        }
        try {
          if (rec.soundOn && rec.soundScene) {
            var AC = typeof AudioContext !== "undefined" ? AudioContext : (typeof webkitAudioContext !== "undefined" ? webkitAudioContext : null);
            var Snd = typeof VelithStudioSound !== "undefined" ? VelithStudioSound : null;
            if (AC && Snd && typeof Snd.render === "function") {
              rec.audioCtx = new AC();
              if (rec.audioCtx.state === "suspended" && typeof rec.audioCtx.resume === "function") {
                rec.audioCtx.resume().catch(function () {});
              }
              var sr = rec.audioCtx.sampleRate || Snd.SAMPLE_RATE;
              var sound = Snd.render(rec.soundScene, { sampleRate: sr });
              var buf = rec.audioCtx.createBuffer(2, sound.frames, sr);
              buf.getChannelData(0).set(sound.left);
              buf.getChannelData(1).set(sound.right);
              var dest = rec.audioCtx.createMediaStreamDestination();
              var src = rec.audioCtx.createBufferSource();
              src.buffer = buf;
              src.connect(dest);
              var ats = dest.stream.getAudioTracks ? dest.stream.getAudioTracks() : [];
              if (ats.length > 0 && typeof rec.stream.addTrack === "function") {
                rec.stream.addTrack(ats[0]);
                rec.audio = true;
                rec.audioSrc = src;
              }
              if (!rec.audio) recordAudioStop(rec);
            }
          }
        } catch (e) {
          rec.audio = false;
          recordAudioStop(rec);
        }
        try {
          var w = Number(el.width) || 0;
          var h = Number(el.height) || 0;
          var bitrate = Math.max(1200000, Math.min(4000000, Math.round(w * h * 30 * 0.10)));
          var options = mime ? { mimeType: mime, videoBitsPerSecond: bitrate } : { videoBitsPerSecond: bitrate };
          rec.recorder = new MR(rec.stream, options);
          rec.mime = rec.recorder.mimeType || mime || (wantsMp4 ? "video/mp4" : "video/webm");
          rec.recorder.ondataavailable = function (e) {
            if (e.data && e.data.size) {
              rec.chunks.push(e.data);
              rec.bytes += e.data.size;
            }
          };
          rec.recorder.onerror = function (e) {
            rec.state = 4;
            rec.error = "MediaRecorder error: " + (e && e.error ? (e.error.message || e.error.name) : "unknown");
            recordAudioStop(rec);
          };
          rec.recorder.onstop = function () {
            rec.state = 3;
            recordAudioStop(rec);
            recordDownload(rec);
          };
          rec.recorderStarted = false;
          rec.state = 1;
          return 1n;
        } catch (e) {
          rec.state = 4;
          rec.error = "Could not start recording: " + (e && e.message ? e.message : String(e));
          recordAudioStop(rec);
          return 0n;
        }
      },
      web_record_frame: function (nodeHandle) {
        var rec = recordings.get(Number(nodeHandle));
        if (!rec || rec.state !== 1 || !rec.track) return 0n;
        try {
          // The MediaRecorder starts with the first requested frame, so the
          // media timeline and the soundtrack begin together at frame 0
          // instead of after the audio setup work inside record_start.
          if (!rec.recorderStarted) {
            rec.recorderStarted = true;
            rec.recorder.start(250);
            if (rec.audioSrc && !rec.audioStarted) {
              rec.audioStarted = true;
              try { rec.audioSrc.start(); } catch (e) {}
            }
          }
          if (rec.gifFrames.length < GIF_FRAME_COUNT) {
            var nextGifFrame = Math.round(rec.gifFrames.length * GIF_LAST_WEBM_FRAME / (GIF_FRAME_COUNT - 1));
            if (rec.frameIndex === nextGifFrame) captureGifFrame(rec);
          }
          rec.frameIndex++;
          rec.track.requestFrame();
          return 1n;
        } catch (e) {
          rec.state = 4;
          rec.error = "Canvas frame capture failed: " + (e && e.message ? e.message : String(e));
          return 0n;
        }
      },
      web_record_stop: function (nodeHandle, namePtr) {
        var rec = recordings.get(Number(nodeHandle));
        if (!rec) return;
        var raw = readString(namePtr) || "studio-loop";
        var base = String(raw).replace(/\.(webm|mp4)$/i, "");
        rec.name = base + (/mp4/i.test(rec.mime || "") || rec.format === "mp4" ? ".mp4" : ".webm");
        if (rec.state !== 1) return;
        rec.state = 2;
        try {
          rec.recorder.stop();
        } catch (e) {
          rec.state = 4;
          rec.error = "Could not finish the recording: " + (e && e.message ? e.message : String(e));
        }
      },
      web_record_bytes: function (nodeHandle) {
        var rec = recordings.get(Number(nodeHandle));
        return BigInt(rec ? rec.bytes : 0);
      },
      web_record_state: function (nodeHandle) {
        var rec = recordings.get(Number(nodeHandle));
        return BigInt(rec ? rec.state : 0);
      },
      web_record_error: function (nodeHandle) {
        var rec = recordings.get(Number(nodeHandle));
        return writeString(rec ? rec.error : "");
      },
      web_record_name: function (nodeHandle) {
        var rec = recordings.get(Number(nodeHandle));
        return writeString(rec ? rec.name : "");
      },
      web_record_audio: function (nodeHandle) {
        var rec = recordings.get(Number(nodeHandle));
        return BigInt(rec && rec.audio ? 1 : 0);
      },
      // WebGL 1 3D drawing (v0.67). Enum numbers are the standard WebGL values.
      web_gl_context: function (nodeHandle) {
        var el = nodeFor(nodeHandle);
        if (!el || typeof el.getContext !== "function") return 0n;
        var gl = null;
        var isWebGL2 = false;
        try {
          var glOpts = { alpha: false, antialias: true, depth: true };
          gl = el.getContext("webgl2", glOpts);
          if (gl) isWebGL2 = true;
          else gl = el.getContext("webgl", glOpts) || el.getContext("experimental-webgl", glOpts);
        } catch (e) { gl = null; isWebGL2 = false; }
        if (!gl) return 0n;
        var id = nextGlContext++;
        var st = { el: el, gl: gl, isWebGL2: isWebGL2, objects: new Map(), nextObject: 1, uniforms: new Map(), ext: null, vaoExt: null, uintExt: null, lost: false };
        try { st.vaoExt = isWebGL2 ? null : (gl.getExtension("OES_vertex_array_object") || null); } catch (e) { st.vaoExt = null; }
        try { st.uintExt = isWebGL2 ? true : (gl.getExtension("OES_element_index_uint") || null); } catch (e) { st.uintExt = null; }
        try { st.ext = isWebGL2 ? null : (gl.getExtension("ANGLE_instanced_arrays") || null); } catch (e) { st.ext = null; }
        st.onLost = function (ev) {
          if (ev && typeof ev.preventDefault === "function") ev.preventDefault();
          st.lost = true;
          st.objects.clear();
          st.uniforms.clear();
        };
        st.onRestored = function () {
          st.lost = false;
          st.objects.clear();
          st.uniforms.clear();
          try { st.vaoExt = st.isWebGL2 ? null : (st.gl.getExtension("OES_vertex_array_object") || null); } catch (e) { st.vaoExt = null; }
          try { st.uintExt = st.isWebGL2 ? true : (st.gl.getExtension("OES_element_index_uint") || null); } catch (e) { st.uintExt = null; }
          try { st.ext = st.isWebGL2 ? null : (st.gl.getExtension("ANGLE_instanced_arrays") || null); } catch (e) { st.ext = null; }
        };
        if (typeof el.addEventListener === "function") {
          el.addEventListener("webglcontextlost", st.onLost, false);
          el.addEventListener("webglcontextrestored", st.onRestored, false);
        }
        glStates.set(id, st);
        return BigInt(id);
      },
      web_gl_compile_shader: function (ctxBits, kindBits, sourcePtr) {
        var st = glState(ctxBits);
        if (!st) return glErr("no WebGL context");
        try {
          var kind = Number(kindBits) === 0 ? 35633 : 35632;
          var shader = st.gl.createShader(kind);
          if (!shader) return glErr("createShader failed");
          st.gl.shaderSource(shader, readString(sourcePtr));
          st.gl.compileShader(shader);
          if (!st.gl.getShaderParameter(shader, 35713)) {
            var log = String(st.gl.getShaderInfoLog(shader) || "shader compile failed");
            try { st.gl.deleteShader(shader); } catch (e) {}
            return glErr(log);
          }
          var id = st.nextObject++;
          st.objects.set(id, { kind: "shader", value: shader });
          return glOk(id);
        } catch (e) {
          return glErr("compile error: " + (e && e.message ? e.message : String(e)));
        }
      },
      web_gl_link_program: function (ctxBits, vsBits, fsBits) {
        var st = glState(ctxBits);
        if (!st) return glErr("no WebGL context");
        var vs = glObject(st, vsBits);
        var fs = glObject(st, fsBits);
        if (!vs || vs.kind !== "shader" || !fs || fs.kind !== "shader") return glErr("invalid shader handle");
        try {
          var program = st.gl.createProgram();
          if (!program) return glErr("createProgram failed");
          st.gl.attachShader(program, vs.value);
          st.gl.attachShader(program, fs.value);
          st.gl.linkProgram(program);
          if (!st.gl.getProgramParameter(program, 35714)) {
            var log = String(st.gl.getProgramInfoLog(program) || "program link failed");
            try { st.gl.deleteProgram(program); } catch (e) {}
            return glErr(log);
          }
          var id = st.nextObject++;
          st.objects.set(id, { kind: "program", value: program });
          return glOk(id);
        } catch (e) {
          return glErr("link error: " + (e && e.message ? e.message : String(e)));
        }
      },
      web_gl_use_program: function (ctxBits, programBits) {
        var st = glState(ctxBits);
        var program = glObject(st, programBits);
        if (!st || !program || program.kind !== "program") return;
        st.gl.useProgram(program.value);
      },
      web_gl_attrib_location: function (ctxBits, programBits, namePtr) {
        var st = glState(ctxBits);
        var program = glObject(st, programBits);
        if (!st || !program || program.kind !== "program") return -1n;
        var loc = -1;
        try { loc = Number(st.gl.getAttribLocation(program.value, readString(namePtr))); } catch (e) { loc = -1; }
        if (!Number.isFinite(loc)) loc = -1;
        return BigInt(loc);
      },
      web_gl_vertex_attrib: function (ctxBits, bufferBits, locationBits, sizeBits, strideBits, offsetBits) {
        var st = glState(ctxBits);
        var buffer = glObject(st, bufferBits);
        if (!st || !buffer || buffer.kind !== "buffer") return;
        st.gl.bindBuffer(34962, buffer.value);
        st.gl.enableVertexAttribArray(Number(locationBits));
        st.gl.vertexAttribPointer(Number(locationBits), Number(sizeBits), 5126, false, Number(strideBits), Number(offsetBits));
      },
      web_gl_buffer: function (ctxBits) {
        var st = glState(ctxBits);
        if (!st) return 0n;
        var buffer = null;
        try { buffer = st.gl.createBuffer(); } catch (e) { buffer = null; }
        if (!buffer) return 0n;
        var id = st.nextObject++;
        st.objects.set(id, { kind: "buffer", value: buffer });
        return BigInt(id);
      },
      web_gl_upload_floats: function (ctxBits, bufferBits, dataPtr) {
        var st = glState(ctxBits);
        var buffer = glObject(st, bufferBits);
        if (!st || !buffer || buffer.kind !== "buffer") return;
        st.gl.bindBuffer(34962, buffer.value);
        st.gl.bufferData(34962, new Float32Array(readFloatList(dataPtr)), 35044);
      },
      web_gl_upload_indices: function (ctxBits, bufferBits, dataPtr) {
        var st = glState(ctxBits);
        var buffer = glObject(st, bufferBits);
        if (!st || !buffer || buffer.kind !== "buffer") return;
        st.gl.bindBuffer(34963, buffer.value);
        st.gl.bufferData(34963, new Uint16Array(readIntList(dataPtr)), 35044);
        buffer.indexType = 5123;
      },
      web_gl_uniform_vec3: function (ctxBits, programBits, namePtr, x, y, z) {
        var st = glState(ctxBits);
        var loc = glUniformLoc(st, programBits, namePtr);
        if (!st || loc === null) return;
        st.gl.uniform3f(loc, Number(x), Number(y), Number(z));
      },
      web_gl_uniform_mat4: function (ctxBits, programBits, namePtr, dataPtr) {
        var st = glState(ctxBits);
        var loc = glUniformLoc(st, programBits, namePtr);
        if (!st || loc === null) return;
        st.gl.uniformMatrix4fv(loc, false, new Float32Array(readFloatList(dataPtr)));
      },
      web_gl_draw_triangles: function (ctxBits, firstBits, countBits) {
        var st = glState(ctxBits);
        if (!st) return;
        st.gl.drawArrays(4, Number(firstBits), Number(countBits));
      },
      web_gl_draw_indexed: function (ctxBits, bufferBits, countBits) {
        var st = glState(ctxBits);
        var buffer = glObject(st, bufferBits);
        if (!st || !buffer || buffer.kind !== "buffer") return;
        st.gl.bindBuffer(34963, buffer.value);
        st.gl.drawElements(4, Number(countBits), buffer.indexType || 5123, 0);
      },
      web_gl_draw_lines: function (ctxBits, firstBits, countBits) {
        var st = glState(ctxBits);
        if (!st) return;
        st.gl.drawArrays(1, Number(firstBits), Number(countBits));
      },
      web_gl_draw_points: function (ctxBits, firstBits, countBits) {
        var st = glState(ctxBits);
        if (!st) return;
        st.gl.drawArrays(0, Number(firstBits), Number(countBits));
      },
      web_gl_blend_additive: function (ctxBits) {
        var st = glState(ctxBits);
        if (!st) return;
        st.gl.enable(3042);
        st.gl.blendFunc(1, 1);
      },
      web_gl_depth_test: function (ctxBits, onBits) {
        var st = glState(ctxBits);
        if (!st) return;
        if (Number(onBits) !== 0) {
          st.gl.enable(2929);
          st.gl.depthFunc(515);
        } else {
          st.gl.disable(2929);
        }
      },
      web_gl_clear_color: function (ctxBits, r, g, b, a) {
        var st = glState(ctxBits);
        if (!st) return;
        st.gl.clearColor(Number(r), Number(g), Number(b), Number(a));
      },
      web_gl_clear: function (ctxBits) {
        var st = glState(ctxBits);
        if (!st) return;
        st.gl.clear(16640);
      },
      web_gl_resize: function (ctxBits) {
        var st = glState(ctxBits);
        if (!st || !st.el) return;
        var dpr = deviceRatio();
        st.dpr = dpr;
        var cssW = Number(st.el.clientWidth) || (Number(st.el.width) / dpr) || 300;
        var cssH = Number(st.el.clientHeight) || (Number(st.el.height) / dpr) || 150;
        // v0.75: never shrink the backing store below CSS pixels or device pixel ratio.
        var w = Math.max(1, Math.round(cssW * dpr));
        var h = Math.max(1, Math.round(cssH * dpr));
        if (st.el.width !== w) st.el.width = w;
        if (st.el.height !== h) st.el.height = h;
        st.gl.viewport(0, 0, w, h);
      },
      web_gl_polygon_offset: function (ctxBits, factor, units) {
        var st = glState(ctxBits);
        if (!st) return;
        st.gl.enable(32823);
        st.gl.polygonOffset(Number(factor), Number(units));
      },
      // WebGL 1 textures, framebuffers, instancing and context loss (v0.69).
      web_gl_texture: function (ctxBits) {
        var st = glState(ctxBits);
        if (!st) return 0n;
        var texture = null;
        try { texture = st.gl.createTexture(); } catch (e) { texture = null; }
        if (!texture) return 0n;
        var id = st.nextObject++;
        st.objects.set(id, { kind: "texture", value: texture, width: 0, height: 0 });
        return BigInt(id);
      },
      web_gl_bind_texture: function (ctxBits, unitBits, texBits) {
        var st = glState(ctxBits);
        if (!st) return;
        var tex = glObject(st, texBits);
        if (Number(texBits) !== 0 && (!tex || tex.kind !== "texture")) return;
        var unit = Math.max(0, Number(unitBits) || 0);
        st.gl.activeTexture(33984 + unit);
        st.gl.bindTexture(3553, Number(texBits) === 0 ? null : tex.value);
      },
      web_gl_texture_rgba: function (ctxBits, texBits, widthBits, heightBits, dataPtr) {
        var st = glState(ctxBits);
        var tex = glObject(st, texBits);
        if (!st || !tex || tex.kind !== "texture") return;
        var w = Math.max(1, Number(widthBits) || 1);
        var h = Math.max(1, Number(heightBits) || 1);
        var src = readIntList(dataPtr);
        var bytes = new Uint8Array(w * h * 4);
        for (var i = 0; i < w * h; i++) {
          var v = i < src.length ? (Number(src[i]) >>> 0) : 0;
          bytes[i * 4] = (v >>> 24) & 255;
          bytes[i * 4 + 1] = (v >>> 16) & 255;
          bytes[i * 4 + 2] = (v >>> 8) & 255;
          bytes[i * 4 + 3] = v & 255;
        }
        st.gl.bindTexture(3553, tex.value);
        st.gl.pixelStorei(3317, 1);
        st.gl.texImage2D(3553, 0, 6408, w, h, 0, 6408, 5121, bytes);
        tex.width = w;
        tex.height = h;
      },
      web_gl_texture_solid: function (ctxBits, texBits, r, g, b, a) {
        var st = glState(ctxBits);
        var tex = glObject(st, texBits);
        if (!st || !tex || tex.kind !== "texture") return;
        var ch = function (x) { return Math.max(0, Math.min(255, Math.round(Number(x) * 255))); };
        var bytes = new Uint8Array([ch(r), ch(g), ch(b), ch(a)]);
        st.gl.bindTexture(3553, tex.value);
        st.gl.pixelStorei(3317, 1);
        st.gl.texImage2D(3553, 0, 6408, 1, 1, 0, 6408, 5121, bytes);
        tex.width = 1;
        tex.height = 1;
      },
      web_gl_texture_image: function (ctxBits, texBits, widthBits, heightBits) {
        var st = glState(ctxBits);
        var tex = glObject(st, texBits);
        if (!st || !tex || tex.kind !== "texture") return;
        var w = Math.max(1, Number(widthBits) || 1);
        var h = Math.max(1, Number(heightBits) || 1);
        st.gl.bindTexture(3553, tex.value);
        st.gl.texImage2D(3553, 0, 6408, w, h, 0, 6408, 5121, null);
        tex.width = w;
        tex.height = h;
      },
      web_gl_texture_mipmaps: function (ctxBits, texBits) {
        var st = glState(ctxBits);
        var tex = glObject(st, texBits);
        if (!st || !tex || tex.kind !== "texture") return;
        st.gl.bindTexture(3553, tex.value);
        st.gl.generateMipmap(3553);
      },
      web_gl_texture_filter: function (ctxBits, texBits, minBits, magBits) {
        var st = glState(ctxBits);
        var tex = glObject(st, texBits);
        if (!st || !tex || tex.kind !== "texture") return;
        var modes = [9728, 9729, 9984, 9985, 9986, 9987];
        var min = modes[Number(minBits)] ?? 9729;
        var mag = Number(magBits) === 0 ? 9728 : 9729;
        st.gl.bindTexture(3553, tex.value);
        st.gl.texParameteri(3553, 10241, min);
        st.gl.texParameteri(3553, 10240, mag);
      },
      web_gl_texture_wrap: function (ctxBits, texBits, sBits, tBits) {
        var st = glState(ctxBits);
        var tex = glObject(st, texBits);
        if (!st || !tex || tex.kind !== "texture") return;
        var wraps = [10497, 33071, 33648];
        st.gl.bindTexture(3553, tex.value);
        st.gl.texParameteri(3553, 10242, wraps[Number(sBits)] ?? 10497);
        st.gl.texParameteri(3553, 10243, wraps[Number(tBits)] ?? 10497);
      },
      web_gl_texture_unit: function (ctxBits, programBits, namePtr, unitBits) {
        var st = glState(ctxBits);
        var loc = glUniformLoc(st, programBits, namePtr);
        if (!st || loc === null) return;
        st.gl.uniform1i(loc, Number(unitBits) || 0);
      },
      web_gl_uniform_int: function (ctxBits, programBits, namePtr, valueBits) {
        var st = glState(ctxBits);
        var loc = glUniformLoc(st, programBits, namePtr);
        if (!st || loc === null) return;
        st.gl.uniform1i(loc, Number(valueBits) || 0);
      },
      web_gl_uniform_float: function (ctxBits, programBits, namePtr, value) {
        var st = glState(ctxBits);
        var loc = glUniformLoc(st, programBits, namePtr);
        if (!st || loc === null) return;
        st.gl.uniform1f(loc, Number(value));
      },
      web_gl_framebuffer: function (ctxBits, texBits) {
        var st = glState(ctxBits);
        var tex = glObject(st, texBits);
        if (!st || !tex || tex.kind !== "texture") return 0n;
        var fb = null;
        var rb = null;
        try {
          fb = st.gl.createFramebuffer();
          if (!fb) return 0n;
          st.gl.bindFramebuffer(36160, fb);
          st.gl.framebufferTexture2D(36160, 36064, 3553, tex.value, 0);
          if (tex.width > 0 && tex.height > 0) {
            rb = st.gl.createRenderbuffer();
            if (rb) {
              st.gl.bindRenderbuffer(36161, rb);
              st.gl.renderbufferStorage(36161, 33189, tex.width, tex.height);
              st.gl.framebufferRenderbuffer(36160, 36096, 36161, rb);
            }
          }
          var status = st.gl.checkFramebufferStatus(36160);
          if (status !== 36053) {
            st.gl.bindFramebuffer(36160, null);
            try { st.gl.deleteFramebuffer(fb); } catch (e) {}
            if (rb) { try { st.gl.deleteRenderbuffer(rb); } catch (e2) {} }
            return 0n;
          }
          st.gl.bindFramebuffer(36160, null);
          if (rb) st.gl.bindRenderbuffer(36161, null);
          var id = st.nextObject++;
          st.objects.set(id, { kind: "framebuffer", value: fb, renderbuffer: rb });
          return BigInt(id);
        } catch (e) {
          try { if (fb) st.gl.deleteFramebuffer(fb); } catch (e2) {}
          try { if (rb) st.gl.deleteRenderbuffer(rb); } catch (e3) {}
          return 0n;
        }
      },
      web_gl_bind_framebuffer: function (ctxBits, fbBits) {
        var st = glState(ctxBits);
        if (!st) return;
        var fb = glObject(st, fbBits);
        if (Number(fbBits) !== 0 && (!fb || fb.kind !== "framebuffer")) return;
        st.gl.bindFramebuffer(36160, Number(fbBits) === 0 ? null : fb.value);
      },
      web_gl_delete_framebuffer: function (ctxBits, fbBits) {
        var st = glState(ctxBits);
        var fb = glObject(st, fbBits);
        if (!st || !fb || fb.kind !== "framebuffer") return;
        try { st.gl.deleteFramebuffer(fb.value); } catch (e) {}
        if (fb.renderbuffer) { try { st.gl.deleteRenderbuffer(fb.renderbuffer); } catch (e2) {} }
        st.objects.delete(Number(fbBits));
      },
      web_gl_viewport: function (ctxBits, widthBits, heightBits) {
        var st = glState(ctxBits);
        if (!st) return;
        st.gl.viewport(0, 0, Math.max(1, Number(widthBits) || 1), Math.max(1, Number(heightBits) || 1));
      },
      web_gl_instancing_path: function (ctxBits) {
        var st = glState(ctxBits);
        if (!st) return 0n;
        return (st.isWebGL2 || st.ext) ? 1n : 0n;
      },
      web_gl_vertex_attrib_divisor: function (ctxBits, bufferBits, locationBits, sizeBits, strideBits, offsetBits, divisorBits) {
        var st = glState(ctxBits);
        var buffer = glObject(st, bufferBits);
        if (!st || !buffer || buffer.kind !== "buffer") return;
        var loc = Number(locationBits);
        st.gl.bindBuffer(34962, buffer.value);
        st.gl.enableVertexAttribArray(loc);
        st.gl.vertexAttribPointer(loc, Number(sizeBits), 5126, false, Number(strideBits), Number(offsetBits));
        if (st.isWebGL2 && typeof st.gl.vertexAttribDivisor === "function") {
          st.gl.vertexAttribDivisor(loc, Number(divisorBits) || 0);
        } else if (st.ext && typeof st.ext.vertexAttribDivisorANGLE === "function") {
          st.ext.vertexAttribDivisorANGLE(loc, Number(divisorBits) || 0);
        }
      },
      web_gl_draw_indexed_instanced: function (ctxBits, bufferBits, countBits, instancesBits) {
        var st = glState(ctxBits);
        var buffer = glObject(st, bufferBits);
        if (!st || !buffer || buffer.kind !== "buffer") return;
        st.gl.bindBuffer(34963, buffer.value);
        var count = Number(countBits) || 0;
        var instances = Math.max(0, Math.floor(Number(instancesBits) || 0));
        var idxType = buffer.indexType || 5123;
        if (st.isWebGL2 && typeof st.gl.drawElementsInstanced === "function") {
          st.gl.drawElementsInstanced(4, count, idxType, 0, instances);
        } else if (st.ext && typeof st.ext.drawElementsInstancedANGLE === "function") {
          st.ext.drawElementsInstancedANGLE(4, count, idxType, 0, instances);
        } else {
          for (var i = 0; i < instances; i++) st.gl.drawElements(4, count, idxType, 0);
        }
      },
      web_gl_delete_buffer: function (ctxBits, bufferBits) {
        var st = glState(ctxBits);
        var buffer = glObject(st, bufferBits);
        if (!st || !buffer || buffer.kind !== "buffer") return;
        try { st.gl.deleteBuffer(buffer.value); } catch (e) {}
        st.objects.delete(Number(bufferBits));
      },
      web_gl_delete_texture: function (ctxBits, texBits) {
        var st = glState(ctxBits);
        var tex = glObject(st, texBits);
        if (!st || !tex || tex.kind !== "texture") return;
        try { st.gl.deleteTexture(tex.value); } catch (e) {}
        st.objects.delete(Number(texBits));
      },
      web_gl_is_context_lost: function (ctxBits) {
        var st = glStateRaw(ctxBits);
        return !st || st.lost ? 1 : 0;
      },
      // WebGL2 path, 32-bit indices, VAOs, deletion, object count, extra
      // render target attachment, pixel readback and image-file textures (v0.69).
      web_gl_api_level: function (ctxBits) {
        var st = glState(ctxBits);
        if (!st) return 0n;
        return BigInt(st.isWebGL2 ? 2 : 1);
      },
      web_gl_has_uint_indices: function (ctxBits) {
        var st = glState(ctxBits);
        return st && st.uintExt ? 1 : 0;
      },
      web_gl_upload_indices32: function (ctxBits, bufferBits, dataPtr) {
        var st = glState(ctxBits);
        var buffer = glObject(st, bufferBits);
        if (!st || !buffer || buffer.kind !== "buffer") return 0;
        if (!st.uintExt) return 0;
        try {
          st.gl.bindBuffer(34963, buffer.value);
          st.gl.bufferData(34963, new Uint32Array(readIntList(dataPtr)), 35044);
          buffer.indexType = 5125;
          return 1;
        } catch (e) { return 0; }
      },
      web_gl_vertex_array: function (ctxBits) {
        var st = glState(ctxBits);
        if (!st) return 0n;
        var vao = null;
        try {
          if (st.isWebGL2 && typeof st.gl.createVertexArray === "function") vao = st.gl.createVertexArray();
          else if (st.vaoExt && typeof st.vaoExt.createVertexArrayOES === "function") vao = st.vaoExt.createVertexArrayOES();
        } catch (e) { vao = null; }
        if (!vao) return 0n;
        var id = st.nextObject++;
        st.objects.set(id, { kind: "vao", value: vao });
        return BigInt(id);
      },
      web_gl_bind_vertex_array: function (ctxBits, vaoBits) {
        var st = glState(ctxBits);
        if (!st) return;
        var vao = glObject(st, vaoBits);
        if (Number(vaoBits) !== 0 && (!vao || vao.kind !== "vao")) return;
        if (st.isWebGL2 && typeof st.gl.bindVertexArray === "function") st.gl.bindVertexArray(Number(vaoBits) === 0 ? null : vao.value);
        else if (st.vaoExt && typeof st.vaoExt.bindVertexArrayOES === "function") st.vaoExt.bindVertexArrayOES(Number(vaoBits) === 0 ? null : vao.value);
      },
      web_gl_delete_vertex_array: function (ctxBits, vaoBits) {
        var st = glState(ctxBits);
        var vao = glObject(st, vaoBits);
        if (!st || !vao || vao.kind !== "vao") return;
        try {
          if (st.isWebGL2 && typeof st.gl.deleteVertexArray === "function") st.gl.deleteVertexArray(vao.value);
          else if (st.vaoExt && typeof st.vaoExt.deleteVertexArrayOES === "function") st.vaoExt.deleteVertexArrayOES(vao.value);
        } catch (e) {}
        st.objects.delete(Number(vaoBits));
      },
      web_gl_delete_shader: function (ctxBits, shaderBits) {
        var st = glState(ctxBits);
        var shader = glObject(st, shaderBits);
        if (!st || !shader || shader.kind !== "shader") return;
        try { st.gl.deleteShader(shader.value); } catch (e) {}
        st.objects.delete(Number(shaderBits));
      },
      web_gl_delete_program: function (ctxBits, programBits) {
        var st = glState(ctxBits);
        var program = glObject(st, programBits);
        if (!st || !program || program.kind !== "program") return;
        try { st.gl.deleteProgram(program.value); } catch (e) {}
        st.objects.delete(Number(programBits));
      },
      web_gl_object_count: function (ctxBits) {
        var st = glState(ctxBits);
        if (!st) return 0n;
        return BigInt(st.objects.size);
      },
      web_gl_framebuffer_extra: function (ctxBits, fbBits, texBits) {
        var st = glState(ctxBits);
        var fb = glObject(st, fbBits);
        var tex = glObject(st, texBits);
        if (!st || !fb || fb.kind !== "framebuffer" || !tex || tex.kind !== "texture") return 0;
        if (!st.isWebGL2) return 0;
        try {
          st.gl.bindFramebuffer(36160, fb.value);
          // Attach as COLOR_ATTACHMENT1 (36065) but leave drawBuffers at color 0.
          st.gl.framebufferTexture2D(36160, 36065, 3553, tex.value, 0);
          var status = st.gl.checkFramebufferStatus(36160);
          st.gl.bindFramebuffer(36160, null);
          if (status === 36053) {
            fb.extra = Number(texBits);
            return 1;
          }
        } catch (e) {}
        return 0;
      },
      web_gl_read_pixel: function (ctxBits, xBits, yBits) {
        var st = glState(ctxBits);
        if (!st) return -1n;
        try {
          var px = new Uint8Array(4);
          st.gl.readPixels(Math.max(0, Math.floor(Number(xBits) || 0)), Math.max(0, Math.floor(Number(yBits) || 0)), 1, 1, 6408, 5121, px);
          return BigInt(px[0] * 65536 + px[1] * 256 + px[2]);
        } catch (e) { return -1n; }
      },
      web_gl_texture_image_file: function (ctxBits, texBits, urlPtr) {
        var st = glState(ctxBits);
        var tex = glObject(st, texBits);
        if (!st || !tex || tex.kind !== "texture") return 0;
        var ImageCtor = (typeof opts !== "undefined" && opts && opts.Image) || (typeof Image !== "undefined" ? Image : null);
        if (!ImageCtor) return 0;
        try {
          var img = new ImageCtor();
          tex.fileState = 0;
          img.onload = function () {
            if (st.lost) { tex.fileState = -1; return; }
            try {
              st.gl.bindTexture(3553, tex.value);
              st.gl.pixelStorei(3317, 1);
              st.gl.texImage2D(3553, 0, 6408, 6408, 5121, img);
              tex.width = Number(img.width) || Number(img.naturalWidth) || 0;
              tex.height = Number(img.height) || Number(img.naturalHeight) || 0;
              tex.fileState = 1;
            } catch (e) { tex.fileState = -1; }
          };
          img.onerror = function () { tex.fileState = -1; };
          img.src = readString(urlPtr);
          return 1;
        } catch (e) { return 0; }
      },
      web_gl_texture_file_state: function (ctxBits, texBits) {
        var st = glState(ctxBits);
        var tex = glObject(st, texBits);
        if (!st || !tex || tex.kind !== "texture") return -1n;
        return BigInt(tex.fileState || 0);
      },
      web_log: function (ptr) {
        var text = readString(ptr);
        if (onLog) onLog(text);
        else if (typeof console !== "undefined" && console.log) console.log(text);
      },

      // Browser storage (v0.14). storage_set/remove/clear return "" on success
      // or a clear error string; storage_get returns "" for a missing key.
      web_storage_available: function () {
        return storageAvailable() ? 1 : 0;
      },
      web_storage_get: function (keyPtr) {
        if (!storageAvailable()) return writeString("");
        try {
          var value = storage.getItem(readString(keyPtr));
          return writeString(value == null ? "" : String(value));
        } catch (e) {
          return writeString("");
        }
      },
      web_storage_set: function (keyPtr, valuePtr) {
        var key = readString(keyPtr);
        var value = readString(valuePtr);
        return writeString(storageWrite(function () { storage.setItem(key, value); }));
      },
      web_storage_remove: function (keyPtr) {
        var key = readString(keyPtr);
        return writeString(storageWrite(function () { storage.removeItem(key); }));
      },
      web_storage_clear: function () {
        return writeString(storageWrite(function () { storage.clear(); }));
      },

      // Timers (v0.14): closures stay alive until the timeout fires or the
      // interval is cleared, then the loader drops them.
      web_set_timeout: function (delayBits, closurePtr) {
        var id = ++timerSeq;
        var delay = Number(delayBits);
        if (!(delay >= 0)) delay = 0;
        var entry = { nativeId: null, closure: closurePtr };
        timeouts.set(id, entry);
        var schedule = timerSetTimeout || function (fn, ms) { return setTimeout(fn, ms); };
        entry.nativeId = schedule(function () {
          var cur = timeouts.get(id);
          if (!cur) return;
          timeouts.delete(id);
          try { callClosure0(cur.closure); } finally { dropClosure(cur.closure); }
        }, delay);
        return BigInt(id);
      },
      web_clear_timeout: function (idBits) {
        var id = Number(idBits);
        var entry = timeouts.get(id);
        if (!entry) return;
        timeouts.delete(id);
        var cancel = timerClearTimeout || function (handle) { clearTimeout(handle); };
        cancel(entry.nativeId);
        dropClosure(entry.closure);
      },
      web_set_interval: function (delayBits, closurePtr) {
        var id = ++timerSeq;
        var delay = Number(delayBits);
        if (!(delay >= 0)) delay = 0;
        var entry = { nativeId: null, closure: closurePtr };
        intervals.set(id, entry);
        var schedule = timerSetInterval || function (fn, ms) { return setInterval(fn, ms); };
        entry.nativeId = schedule(function () {
          var cur = intervals.get(id);
          if (!cur) return;
          try {
            callClosure0(cur.closure);
          } catch (e) {
            var cancel = timerClearInterval || function (handle) { clearInterval(handle); };
            cancel(cur.nativeId);
            intervals.delete(id);
            dropClosure(cur.closure);
            throw e;
          }
        }, delay);
        return BigInt(id);
      },
      web_clear_interval: function (idBits) {
        var id = Number(idBits);
        var entry = intervals.get(id);
        if (!entry) return;
        intervals.delete(id);
        var cancel = timerClearInterval || function (handle) { clearInterval(handle); };
        cancel(entry.nativeId);
        dropClosure(entry.closure);
      },

      // Network fetch (v0.14): on_done(status, body) or on_error(message);
      // closures move to the loader and are dropped after one callback runs.
      web_fetch: function (urlPtr, timeoutBits, donePtr, errorPtr) {
        var url = readString(urlPtr);
        var timeoutMs = Number(timeoutBits);
        if (!(timeoutMs > 0)) timeoutMs = 10000;
        var settled = false;
        var timerId = null;
        var controller = typeof AbortController === "function" ? new AbortController() : null;
        var doneClosure = donePtr;
        var errorClosure = errorPtr;
        var schedule = timerSetTimeout || function (fn, ms) { return setTimeout(fn, ms); };
        var cancel = timerClearTimeout || function (handle) { clearTimeout(handle); };
        function cleanupTimer() {
          if (timerId !== null) {
            cancel(timerId);
            timerId = null;
          }
        }
        function dropBoth() {
          dropClosure(doneClosure);
          dropClosure(errorClosure);
        }
        function finishDone(text) {
          if (settled) return;
          settled = true;
          cleanupTimer();
          try { callClosure1s(doneClosure, text); } finally { dropBoth(); }
        }
        function finishError(message) {
          if (settled) return;
          settled = true;
          cleanupTimer();
          try { callClosure1s(errorClosure, message); } finally { dropBoth(); }
        }
        timerId = schedule(function () {
          timerId = null;
          if (settled) return;
          settled = true;
          if (controller) { try { controller.abort(); } catch (e) {} }
          try { callClosure1s(errorClosure, "request timed out after " + timeoutMs + " ms"); } finally { dropBoth(); }
        }, timeoutMs);
        var request;
        try {
          if (typeof fetchFn !== "function") throw new Error("fetch is not available");
          request = fetchFn(url, controller ? { signal: controller.signal } : undefined);
        } catch (err) {
          var thrown = err && err.message ? String(err.message) : String(err);
          Promise.resolve().then(function () { finishError("fetch failed: " + thrown); });
          return;
        }
        Promise.resolve(request).then(function (res) {
          if (settled || !res) return;
          return Promise.resolve(res.text()).then(function (body) {
            if (settled) return;
            var text = body == null ? "" : String(body);
            if (res.status < 200 || res.status >= 300) {
              finishError("HTTP " + res.status + (text ? ": " + text : ""));
              return;
            }
            finishDone(text);
          });
        }).catch(function (err) {
          if (settled) return;
          var msg = err && err.message ? String(err.message) : String(err);
          finishError("fetch failed: " + msg);
        });
      },
    };

    var module = new WebAssembly.Module(bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes));
    instance = new WebAssembly.Instance(module, { env: env });

    return {
      instance: instance,
      lines: lines,
      readString: readString,
      writeString: writeString,
      has: function (name) {
        return typeof instance.exports[name] === "function";
      },
      call: function (name) {
        var fn = instance.exports[name];
        if (typeof fn !== "function") throw new Error("Velith module has no function " + name);
        var args = Array.prototype.slice.call(arguments, 1);
        return fn.apply(null, args);
      },
      run: function (name) {
        var fnName = name || "main";
        if (typeof instance.exports[fnName] !== "function") return null;
        return instance.exports[fnName]();
      },
      takeGifFrames: function (nodeHandle) {
        var rec = null;
        if (nodeHandle && typeof nodeHandle === "object") {
          recordings.forEach(function (r) { if (!rec && r.el === nodeHandle) rec = r; });
        } else if (nodeHandle !== undefined) {
          rec = recordings.get(Number(nodeHandle)) || null;
        }
        if (!rec) recordings.forEach(function (r) { if (!rec) rec = r; });
        if (!rec) return null;
        var fileName = rec.name || "studio-loop.webm";
        var base = String(fileName).replace(/\.(webm|mp4)$/i, "");
        return {
          width: rec.gifWidth || GIF_WIDTH,
          height: rec.gifHeight || 0,
          frames: rec.gifFrames.slice(),
          expectedFrames: GIF_FRAME_COUNT,
          delayCs: 8,
          fps: 12.5,
          totalRecordedFrames: rec.frameIndex,
          error: rec.gifError || "",
          baseName: base,
          fileName: fileName,
          format: /\.mp4$/i.test(fileName) ? "mp4" : "webm",
          audio: !!rec.audio
        };
      },
      dispose: function () {
        animations.forEach(function (state) {
          state.stopped = true;
          if (state.raf != null) cafFn(state.raf);
          if (state.closure) { var ptr = state.closure; state.closure = 0; dropClosure(ptr); }
        });
        animations.clear();
        domListeners.forEach(function (entry) {
          try { entry.el.removeEventListener(entry.eventName, entry.listener); } catch (e) {}
        });
        domListeners = [];
        timeouts.forEach(function (id) { try { clearTimeout(id); } catch (e) {} });
        intervals.forEach(function (id) { try { clearInterval(id); } catch (e) {} });
        timeouts.clear();
        intervals.clear();
        recordings.forEach(function (rec) {
          try {
            if (rec.recorder && rec.recorder.state !== "inactive") {
              rec.recorder.onstop = null;
              rec.recorder.ondataavailable = null;
              rec.recorder.stop();
            }
            recordAudioStop(rec);
            if (rec.stream && rec.stream.getTracks) rec.stream.getTracks().forEach(function (t) { try { t.stop(); } catch (e) {} });
            if (rec.url && typeof URL.revokeObjectURL === "function") URL.revokeObjectURL(rec.url);
          } catch (e) {}
        });
        recordings.clear();
        recordConfigs.clear();
        websockets.forEach(function (ws) { try { ws.close(); } catch (e) {} });
        websockets.clear();
      },
    };
  }

  async function load(url, onLine) {
    var res = await fetch(url);
    if (!res.ok) throw new Error("cannot fetch " + url + " (HTTP " + res.status + ")");
    var bytes = await res.arrayBuffer();
    return instantiate(bytes, onLine);
  }

  function escapeHtml(text) {
    return String(text).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  }

  var KEYWORDS = {
    fn: 1, let: 1, var: 1, if: 1, else: 1, while: 1, return: 1, break: 1,
    continue: 1, true: 1, false: 1, match: 1, struct: 1, enum: 1, print: 1,
    import: 1, as: 1,
  };

  function highlightVelith(source) {
    var lines = String(source).replace(/\r\n/g, "\n").split("\n");
    return lines.map(function (line) {
      var code = line;
      var comment = "";
      var inStr = false;
      var esc = false;
      for (var i = 0; i < line.length; i++) {
        var ch = line[i];
        if (inStr) {
          if (esc) esc = false;
          else if (ch === "\\") esc = true;
          else if (ch === '"') inStr = false;
        } else if (ch === '"') {
          inStr = true;
        } else if (ch === "/" && line[i + 1] === "/") {
          code = line.slice(0, i);
          comment = line.slice(i);
          break;
        }
      }
      var out = "";
      var prevFn = false;
      var re = /("(?:\\.|[^"\\])*")|(\b\d[\d_]*(?:\.\d[\d_]*)?\b)|([A-Za-z_][A-Za-z0-9_]*)|(\s+|.)/g;
      var m;
      while ((m = re.exec(code)) !== null) {
        if (m[1]) {
          out += '<span class="c-str">' + escapeHtml(m[1]) + "</span>";
          prevFn = false;
        } else if (m[2]) {
          out += '<span class="c-num">' + escapeHtml(m[2]) + "</span>";
          prevFn = false;
        } else if (m[3]) {
          var w = m[3];
          if (w === "fn") {
            out += '<span class="c-kw">' + escapeHtml(w) + "</span>";
            prevFn = true;
          } else if (KEYWORDS[w]) {
            out += '<span class="c-kw">' + escapeHtml(w) + "</span>";
            prevFn = false;
          } else if (prevFn) {
            out += '<span class="c-fn">' + escapeHtml(w) + "</span>";
            prevFn = false;
          } else {
            out += escapeHtml(w);
            prevFn = false;
          }
        } else {
          out += escapeHtml(m[4]);
        }
      }
      if (comment) out += '<span class="c-cm">' + escapeHtml(comment) + "</span>";
      return out;
    }).join("\n");
  }

  function formatSize(bytes) {
    if (bytes < 1024) return bytes + " B";
    return (bytes / 1024).toFixed(1) + " KB";
  }

  function plainError(err) {
    var msg = err && err.message ? err.message : String(err);
    if (/cannot convert/.test(msg)) return "That value cannot be converted. Check the number and try again.";
    if (/unreachable/.test(msg)) return "The program stopped on an assertion.";
    return "Runtime error: " + msg;
  }

  function legacyCopy(text) {
    try {
      var ta = document.createElement("textarea");
      ta.value = text;
      ta.setAttribute("readonly", "");
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      var ok = document.execCommand("copy");
      ta.remove();
      return ok;
    } catch (e) {
      return false;
    }
  }

  function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(text).then(
        function () { return true; },
        function () { return legacyCopy(text); }
      );
    }
    return Promise.resolve(legacyCopy(text));
  }

  /** Theme is owned by theme.js (three token themes, saved choice, first-visit preference). */
  function initTheme() {
    if (window.VelithTheme) { window.VelithTheme.apply(window.VelithTheme.get(), false); return; }
    var docEl = document.documentElement;
    var themeBtn = document.getElementById("themeBtn");
    var themeTxt = document.getElementById("themeTxt");
    function applyTheme(t) {
      docEl.setAttribute("data-theme", t);
      if (themeTxt) themeTxt.textContent = t === "dark" ? "Dark" : t === "light" ? "Light" : "High contrast";
      if (themeBtn) themeBtn.setAttribute("aria-label", "Switch theme");
    }
    var savedTheme = null;
    try { savedTheme = localStorage.getItem("velith-theme"); } catch (e) {}
    applyTheme(savedTheme === "light" ? "light" : savedTheme === "high-contrast" ? "high-contrast" : "dark");
    if (themeBtn) {
      themeBtn.addEventListener("click", function () {
        var cur = docEl.getAttribute("data-theme");
        var next = cur === "dark" ? "light" : cur === "light" ? "high-contrast" : "dark";
        applyTheme(next);
        try { localStorage.setItem("velith-theme", next); } catch (e) {}
      });
    }
  }

  var booted = false;

  async function boot() {
    if (booted) return;
    booted = true;

    var docEl = document.documentElement;
    var navBtns = Array.prototype.slice.call(document.querySelectorAll(".rail [data-demo]"));
    var panels = Array.prototype.slice.call(document.querySelectorAll(".panel[data-demo]"));
    var names = navBtns.map(function (b) { return b.getAttribute("data-demo"); });
    var states = {};
    var toastEl = document.getElementById("toast");
    var toastTimer = null;
    var labLive = document.getElementById("lab-live");
    var activeLab = "";
    function announceLab(text) {
      if (!labLive) return;
      labLive.textContent = "";
      setTimeout(function () { labLive.textContent = text; }, 20);
    }

    function toast(msg) {
      if (!toastEl) return;
      toastEl.textContent = msg;
      toastEl.classList.add("on");
      clearTimeout(toastTimer);
      toastTimer = setTimeout(function () { toastEl.classList.remove("on"); }, 1500);
    }

    function clearFieldError(st, el) {
      var errId = el.getAttribute("aria-describedby");
      if (errId) {
        var errEl = st.panel.querySelector("#" + errId);
        if (errEl) errEl.textContent = "";
      }
      el.removeAttribute("aria-invalid");
      var field = el.closest(".field");
      if (field) field.classList.remove("bad");
    }

    function setFieldError(st, el, msg) {
      var errId = el.getAttribute("aria-describedby");
      if (errId) {
        var errEl = st.panel.querySelector("#" + errId);
        if (errEl) errEl.textContent = msg;
      }
      el.setAttribute("aria-invalid", "true");
      var field = el.closest(".field");
      if (field) field.classList.add("bad");
    }

    function clearErrors(st) {
      st.controls.forEach(function (el) { clearFieldError(st, el); });
      st.result.classList.remove("is-error");
    }

    function fieldErrorText(type, el) {
      var example = el.getAttribute("data-example") || "60";
      if (type === "Int") return "Use a whole number, for example " + example + ".";
      return "Use a number, for example " + example + ".";
    }

    function stopTraining(st) {
      if (st.trainTimer) {
        clearInterval(st.trainTimer);
        st.trainTimer = null;
        announceLab("Training demo stopped: " + st.name + ".");
      }
      st.playing = false;
    }

    function formatLoss(value) {
      if (value === 0) return "0";
      if (Math.abs(value) < 0.0001) return value.toExponential(3);
      return value.toFixed(4);
    }

    function formatPred(value) {
      if (value === 0) return "0.000";
      if (Math.abs(value) < 0.0005) return "0.000";
      if (Math.abs(value) > 0.9995) return "1.000";
      return value.toFixed(3);
    }

    function renderCheckpoint(st, cp) {
      if (st.iterEl) st.iterEl.textContent = "iteration " + cp.step + " / " + st.totalSteps;
      st.result.textContent =
        "Loss  " + formatLoss(cp.loss) + "\n" +
        "[0,0] " + formatPred(cp.p0) + "   [0,1] " + formatPred(cp.p1) + "\n" +
        "[1,0] " + formatPred(cp.p2) + "   [1,1] " + formatPred(cp.p3);
    }

    function startPlayback(st, text, args) {
      stopTraining(st);
      var rows = String(text).split("\n");
      var checkpoints = [];
      for (var i = 0; i < rows.length; i++) {
        var row = rows[i].trim();
        if (!row) continue;
        var parts = row.split("|");
        if (parts.length !== 6) continue;
        var step = parseInt(parts[0], 10);
        var loss = Number(parts[1]);
        var p0 = Number(parts[2]);
        var p1 = Number(parts[3]);
        var p2 = Number(parts[4]);
        var p3 = Number(parts[5]);
        if (!isFinite(step) || !isFinite(loss) || !isFinite(p0) || !isFinite(p1) || !isFinite(p2) || !isFinite(p3)) continue;
        checkpoints.push({ step: step, loss: loss, p0: p0, p1: p1, p2: p2, p3: p3 });
      }
      if (checkpoints.length === 0) {
        st.result.textContent = String(text);
        return;
      }
      st.checkpoints = checkpoints;
      st.totalSteps = Number(args[0]);
      st.cpIndex = 0;
      st.playing = true;
      renderCheckpoint(st, checkpoints[0]);
      announceLab("Training demo started: " + st.name + ".");
      st.trainTimer = setInterval(function () {
        if (!st.playing) return;
        st.cpIndex += 1;
        if (st.cpIndex >= st.checkpoints.length) {
          st.cpIndex = st.checkpoints.length - 1;
          stopTraining(st);
          return;
        }
        renderCheckpoint(st, st.checkpoints[st.cpIndex]);
        if (st.cpIndex >= st.checkpoints.length - 1) {
          stopTraining(st);
        }
      }, 70);
    }

    function runForm(st, silent) {
      clearErrors(st);
      if (!st.program) return;
      if (!silent) announceLab("Demo started: " + st.name + ".");
      var args = [];
      var bad = null;
      for (var i = 0; i < st.controls.length; i++) {
        var el = st.controls[i];
        var type = el.getAttribute("data-type");
        var raw = el.value;
        if (type === "Seed") { args.push(BigInt(Date.now())); continue; }
        if (type === "String") { args.push(st.program.writeString(raw)); continue; }
        if (type === "Int") {
          var s = String(raw).trim();
          if (!/^[+-]?\d+$/.test(s)) {
            setFieldError(st, el, fieldErrorText("Int", el));
            bad = bad || el;
            args.push(0n);
            continue;
          }
          var v = BigInt(s);
          if (v < -(1n << 63n) || v > (1n << 63n) - 1n) {
            setFieldError(st, el, "That number is out of range. Use a smaller whole number.");
            bad = bad || el;
            args.push(0n);
            continue;
          }
          args.push(v);
          continue;
        }
        if (type === "Float") {
          var fs = String(raw).trim();
          if (!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/.test(fs)) {
            setFieldError(st, el, fieldErrorText("Float", el));
            bad = bad || el;
            args.push(0);
            continue;
          }
          var f = Number(fs);
          if (!Number.isFinite(f)) {
            setFieldError(st, el, "That number is out of range. Use a smaller number.");
            bad = bad || el;
            args.push(0);
            continue;
          }
          args.push(f);
          continue;
        }
        if (type === "Bool") { args.push(el.checked ? 1 : 0); continue; }
        args.push(0);
      }
      if (bad) {
        if (!silent) {
          st.result.textContent = "Fix the marked field, then run again.";
          st.result.classList.add("is-error");
          if (st.time) st.time.textContent = "";
          announceLab("Demo stopped: " + st.name + ". Fix the marked field, then run again.");
          bad.focus();
        }
        return;
      }
      var fnName = st.form.getAttribute("data-fn");
      var ret = st.form.getAttribute("data-returns") || "String";
      var started = (typeof performance !== "undefined" && performance.now) ? performance.now() : Date.now();
      try {
        var value = st.program.call.apply(st.program, [fnName].concat(args));
        var ended = (typeof performance !== "undefined" && performance.now) ? performance.now() : Date.now();
        var text;
        if (ret === "String") text = st.program.readString(value);
        else if (ret === "Int") text = String(value);
        else if (ret === "Float") text = formatG(Number(value));
        else if (ret === "Bool") text = value ? "true" : "false";
        else text = String(value);
        if (st.trainer) {
          startPlayback(st, text, args);
          st.result.classList.remove("is-error");
          if (st.time) st.time.textContent = "trained in " + (ended - started).toFixed(2) + " ms";
          return;
        }
        st.result.textContent = text;
        st.result.classList.remove("is-error");
        if (st.time) st.time.textContent = "call " + (ended - started).toFixed(2) + " ms";
        if (!silent) announceLab("Demo finished: " + st.name + ".");
      } catch (err) {
        st.result.textContent = plainError(err);
        st.result.classList.add("is-error");
        if (st.time) st.time.textContent = "";
        announceLab("Demo stopped: " + st.name + ". " + plainError(err));
      }
    }

    function resetForm(st) {
      st.controls.forEach(function (el) {
        var type = el.getAttribute("data-type");
        if (type === "Seed") return;
        if (el.type === "checkbox" || el.type === "radio") el.checked = !!el._velInitialChecked;
        else el.value = el._velInitial;
      });
      runForm(st, false);
      var first = st.controls.filter(function (el) { return el.type !== "hidden"; })[0];
      if (first) first.focus();
    }

    function copySource(st, btn) {
      if (!st.source) {
        toast("The source is not loaded yet.");
        return;
      }
      copyText(st.source).then(function (ok) {
        if (ok) {
          toast("Copied " + st.name + ".vel");
          if (btn) {
            btn.textContent = "Copied";
            setTimeout(function () { btn.textContent = "Copy"; }, 1400);
          }
        } else {
          toast("Could not copy. Select the code and press Ctrl C.");
        }
      });
    }

    function bindState(st) {
      st.controls.forEach(function (el) {
        el._velInitial = el.value;
        el._velInitialChecked = !!el.checked;
        el.addEventListener("input", function () { clearFieldError(st, el); });
        el.addEventListener("change", function () { clearFieldError(st, el); });
      });
      st.form.addEventListener("submit", function (e) {
        e.preventDefault();
        runForm(st, false);
      });
      var resetBtn = st.panel.querySelector("[data-reset]");
      if (resetBtn) resetBtn.addEventListener("click", function () { resetForm(st); });
      var copyBtn = st.panel.querySelector("[data-copy]");
      if (copyBtn) copyBtn.addEventListener("click", function () { copySource(st, copyBtn); });
      if (st.trainStop) st.trainStop.addEventListener("click", function () { stopTraining(st); });
    }

    function stateFor(name) {
      if (states[name]) return states[name];
      var panel = document.getElementById("panel-" + name);
      var form = panel.querySelector("form[data-form]");
      var st = {
        name: name,
        panel: panel,
        form: form,
        program: null,
        source: "",
        bytes: 0,
        auto: false,
        ready: null,
        controls: Array.prototype.slice.call(form.querySelectorAll("[data-arg]")),
        result: panel.querySelector("[data-result]"),
        time: panel.querySelector("[data-time]"),
        meta: panel.querySelector("[data-wasm-meta]"),
        hint: panel.querySelector("[data-output]"),
        trainer: form.hasAttribute("data-trainer"),
        iterEl: panel.querySelector("[data-train-iter]"),
        trainStop: panel.querySelector("[data-train-stop]"),
        trainTimer: null,
        playing: false,
        checkpoints: null,
        totalSteps: 0,
        cpIndex: 0,
      };
      states[name] = st;
      bindState(st);
      return st;
    }

    function loadState(st) {
      if (st.ready) return st.ready;
      st.ready = (async function () {
        var codeEl = st.panel.querySelector("[data-source-text]");
        try {
          var res = await fetch(st.panel.getAttribute("data-source"));
          if (!res.ok) throw new Error("HTTP " + res.status);
          st.source = await res.text();
          if (codeEl) codeEl.innerHTML = highlightVelith(st.source);
        } catch (err) {
          if (codeEl) codeEl.textContent = "Could not load the source. Reload the page to try again.";
        }
        try {
          var wres = await fetch(st.panel.getAttribute("data-wasm"));
          if (!wres.ok) throw new Error("HTTP " + wres.status);
          var buf = await wres.arrayBuffer();
          st.bytes = buf.byteLength;
          st.program = instantiate(buf, function (line) {
            if (!st.hint) return;
            st.hint.textContent = st.hint.textContent ? st.hint.textContent + "\n" + line : line;
          });
          if (st.meta) st.meta.textContent = st.name + ".wasm · " + formatSize(st.bytes);
          if (st.program.has("main")) {
            if (st.hint) st.hint.textContent = "";
            st.program.run("main");
          }
        } catch (err) {
          st.result.textContent = "This demo did not load. Reload the page to try again.";
          st.result.classList.add("is-error");
          if (st.meta) st.meta.textContent = "not loaded";
        }
      })();
      return st.ready;
    }

    async function activate(name, updateHash) {
      if (names.indexOf(name) < 0) name = names[0];
      var previousLab = activeLab;
      activeLab = name;
      Object.keys(states).forEach(function (n) {
        if (n !== name && states[n]) stopTraining(states[n]);
      });
      navBtns.forEach(function (b) {
        if (b.getAttribute("data-demo") === name) b.setAttribute("aria-current", "true");
        else b.removeAttribute("aria-current");
      });
      panels.forEach(function (p) {
        p.classList.toggle("on", p.getAttribute("data-demo") === name);
      });
      if (updateHash && location.hash !== "#" + name) {
        try { history.replaceState(null, "", "#" + name); } catch (e) { location.hash = name; }
      }
      var st = stateFor(name);
      await loadState(st);
      if (st.program && !st.auto) {
        st.auto = true;
        runForm(st, true);
      }
      if (previousLab && previousLab !== name) announceLab("Demo stopped: " + previousLab + ". Demo started: " + name + ".");
      else announceLab("Demo started: " + name + ".");
    }

    // Theme is owned by theme.js; bind the legacy header control through it.
    var themeBtn = document.getElementById("themeBtn");
    var themeTxt = document.getElementById("themeTxt");
    if (themeBtn && window.VelithTheme) {
      themeBtn.addEventListener("click", function () {
        window.VelithTheme.cycle();
        if (toastEl) toast((window.VelithTheme.LABEL[window.VelithTheme.get()] || "Dark") + " theme on");
      });
    }

    navBtns.forEach(function (b) {
      b.addEventListener("click", function () { activate(b.getAttribute("data-demo"), true); });
    });

    document.addEventListener("keydown", function (e) {
      if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey) return;
      var t = e.target;
      if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.tagName === "SELECT" || t.isContentEditable)) return;
      var n = parseInt(e.key, 10);
      if (n >= 1 && n <= names.length) {
        activate(names[n - 1], true);
        var btn = navBtns[n - 1];
        if (btn) btn.focus();
      }
    });

    window.addEventListener("hashchange", function () {
      var h = location.hash.slice(1);
      activate(h || names[0], false);
    });

    await activate(location.hash.slice(1) || names[0], false);
  }

  root.Velith = {
    formatG: formatG,
    parseI64: parseI64,
    parseF64: parseF64,
    instantiate: instantiate,
    load: load,
    highlightVelith: highlightVelith,
    initTheme: initTheme,
    boot: boot,
  };
})(typeof globalThis !== "undefined" ? globalThis : this);
