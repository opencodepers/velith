/* Velith WebAssembly loader and small page binder.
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

  function instantiate(bytes, onLine) {
    var instance = null;
    var lines = [];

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
      str_f64: function (v) {
        return writeString(formatG(v));
      },
      parse_i64: function (ptr) {
        return parseI64(readString(ptr));
      },
      parse_f64: function (ptr) {
        return parseF64(readString(ptr));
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
    };
  }

  async function load(url, onLine) {
    var res = await fetch(url);
    if (!res.ok) throw new Error("cannot fetch " + url + " (HTTP " + res.status + ")");
    var bytes = await res.arrayBuffer();
    return instantiate(bytes, onLine);
  }

  function readArg(program, id, spec) {
    var eq = spec.indexOf("=");
    var type = spec;
    var literal = null;
    if (eq >= 0) {
      type = spec.slice(0, eq);
      literal = spec.slice(eq + 1);
    }
    if (type === "Seed") return BigInt(Date.now());
    if (literal !== null) {
      if (type === "Int") return BigInt(literal);
      if (type === "Float") return Number(literal);
      if (type === "String") return program.writeString(literal);
      if (type === "Bool") return literal === "true" || literal === "1" ? 1 : 0;
      throw new Error("Unknown argument type " + type);
    }
    var el = document.getElementById(id);
    if (!el) throw new Error("Missing input " + id);
    if (type === "Bool") return el.checked ? 1 : 0;
    var raw = el.value;
    if (type === "Int") {
      if (!/^\s*[+-]?\d+\s*$/.test(raw)) throw new Error("Enter a whole number.");
      var v = BigInt(raw.trim());
      if (v < -(1n << 63n) || v > (1n << 63n) - 1n) throw new Error("Number is out of range.");
      return v;
    }
    if (type === "Float") {
      var s = String(raw).trim();
      if (!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/.test(s)) throw new Error("Enter a number.");
      var f = Number(s);
      if (!Number.isFinite(f)) throw new Error("Number is out of range.");
      return f;
    }
    if (type === "String") return program.writeString(raw);
    throw new Error("Unknown argument type " + type);
  }

  async function start(opts) {
    opts = opts || {};
    var outEl = document.querySelector(opts.output || "[data-output]");
    var resultEl = document.querySelector(opts.result || "[data-result]");

    function showResult(text) {
      if (resultEl) resultEl.textContent = text;
    }

    var program;
    try {
      program = await load(opts.wasm, function (line) {
        if (!outEl) return;
        outEl.textContent = outEl.textContent ? outEl.textContent + "\n" + line : line;
      });
    } catch (err) {
      if (outEl) outEl.textContent = "Could not load the demo: " + (err && err.message ? err.message : String(err));
      return;
    }

    if (program.has("main")) {
      try {
        program.run("main");
      } catch (err) {
        if (outEl) outEl.textContent += "\nRuntime error: " + (err && err.message ? err.message : String(err));
      }
    }

    var buttons = document.querySelectorAll("[data-call]");
    for (var i = 0; i < buttons.length; i++) {
      buttons[i].addEventListener("click", function (event) {
        event.preventDefault();
        var btn = event.currentTarget;
        var fn = btn.getAttribute("data-call");
        var spec = (btn.getAttribute("data-args") || "").trim();
        var args = [];
        try {
          if (spec.length > 0) {
            var parts = spec.split(",");
            for (var k = 0; k < parts.length; k++) {
              var p = parts[k].trim();
              var c = p.indexOf(":");
              if (c < 0) throw new Error("Bad argument spec: " + p);
              args.push(readArg(program, p.slice(0, c), p.slice(c + 1)));
            }
          }
          var ret = btn.getAttribute("data-returns") || "String";
          var value = program.call.apply(program, [fn].concat(args));
          var text;
          if (ret === "String") text = program.readString(value);
          else if (ret === "Int") text = String(value);
          else if (ret === "Float") text = formatG(Number(value));
          else if (ret === "Bool") text = value ? "true" : "false";
          else text = "";
          showResult(text);
        } catch (err) {
          showResult("Error: " + (err && err.message ? err.message : String(err)));
        }
      });
    }
  }

  root.Velith = {
    formatG: formatG,
    parseI64: parseI64,
    parseF64: parseF64,
    instantiate: instantiate,
    load: load,
    start: start,
  };
})(typeof globalThis !== "undefined" ? globalThis : this);
