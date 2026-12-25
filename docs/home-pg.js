/* Real Velith compiler playground for the front page.
   Loads playground-compiler.js (the real TypeScript compiler bundle) only
   when the playground nears the viewport, compiles the editor source to
   Wasm and runs it with Velith.instantiate. Nothing is simulated. */
(function () {
  "use strict";
  var doc = document;
  var DATA = (window.VELITH_HOME_CODE && window.VELITH_HOME_CODE.files) || {};
  var section = doc.getElementById("playground");
  if (!section) return;
  var ORDER = ["hello", "catalog", "errors", "collections", "json"];
  var LABELS = {
    hello: "Hello, Velith!",
    catalog: "Structs, enums & match",
    errors: "Result & ?",
    collections: "Collections & closures",
    json: "JSON in the browser"
  };
  var sel = doc.getElementById("pgExample");
  var fileEl = doc.getElementById("pgFile");
  var runBtn = doc.getElementById("pgRun");
  var code = doc.getElementById("pgCode");
  var pre = doc.getElementById("pgPre");
  var gutter = doc.getElementById("pgGutter");
  var out = doc.getElementById("pgOut");
  var stateEl = doc.getElementById("pgState");
  var stateTxt = doc.getElementById("pgStateTxt");
  var foot = doc.getElementById("pgFootStatus");
  if (!sel || !runBtn || !code || !pre || !out) return;

  var compilerReady = false;
  var loading = false;
  var pendingRun = false;
  var autoRan = false;
  var current = "hello";

  function esc(s) {
    return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  }
  function hl(s) {
    if (window.VelithHome && typeof window.VelithHome.hl === "function") return window.VelithHome.hl(s);
    return esc(s);
  }
  function setState(kind, text) {
    if (stateEl) stateEl.setAttribute("data-state", kind);
    if (stateTxt) stateTxt.textContent = text;
  }
  function syncScroll() {
    pre.scrollTop = code.scrollTop;
    pre.scrollLeft = code.scrollLeft;
    if (gutter) gutter.scrollTop = code.scrollTop;
  }
  function paint() {
    var v = code.value.replace(/\r\n?/g, "\n");
    pre.innerHTML = hl(v) + "\n ";
    var lines = v.split("\n").length;
    var nums = "";
    for (var i = 1; i <= lines; i++) nums += i + (i === lines ? "" : "\n");
    if (gutter) gutter.textContent = nums;
    syncScroll();
  }
  function promptLine() {
    var p = doc.createElement("span");
    p.className = "o-prompt";
    p.textContent = "$ velith run main.vel\n";
    out.appendChild(p);
  }
  function clearOut(message) {
    out.textContent = "";
    promptLine();
    if (message) out.appendChild(doc.createTextNode(message));
  }
  function appendErr(text) {
    var e = doc.createElement("span");
    e.className = "o-err";
    e.textContent = text;
    out.appendChild(e);
    out.scrollTop = out.scrollHeight;
  }
  function renderLines(lines) {
    out.textContent = "";
    promptLine();
    out.appendChild(doc.createTextNode(lines.length ? lines.join("\n") : "(The program finished and printed nothing.)"));
    out.scrollTop = out.scrollHeight;
  }
  function diagText(d, i) {
    var file = d.file || "main.vel";
    var help = d.help ? "\n help: " + d.help : "";
    var head = "error[" + (d.code || "E0400") + "]: " + (d.message || "compile error");
    var extra = d.text && d.text !== d.message ? "\n " + d.text : "";
    return (i > 0 ? "\n\n" : "") + head + "\n --> " + file + ":" + (d.line || 1) + ":" + (d.col || 1) + extra + help;
  }
  function showErrors(res, cms) {
    res = res || {};
    var ds = Array.isArray(res.diagnostics) ? res.diagnostics.slice() : [];
    if (!ds.length) {
      ds = [{ code: res.code || "E0400", file: res.file || "main.vel", line: res.line || 1, col: res.col || 1, message: res.message || res.error || "Compile error", help: res.help }];
    }
    out.textContent = "";
    promptLine();
    appendErr(ds.map(diagText).join(""));
    setState("idle", "Compile failed");
    foot.textContent = "Compile failed in " + cms + " ms. Fix the source and press Run again.";
    runBtn.disabled = false;
  }
  function failLoad() {
    setState("idle", "Compiler did not load");
    foot.textContent = "The compiler bundle did not load. Reload the page or open the full playground.";
    out.textContent = "";
    promptLine();
    appendErr("The playground compiler did not load. Check your connection, then reload the page.");
    if (window.VelithHome && window.VelithHome.reduce) runBtn.disabled = false;
  }

  function runNow() {
    if (!compilerReady || !window.VelithPlayground || typeof window.VelithPlayground.compileProject !== "function") {
      pendingRun = true;
      loadCompiler();
      return;
    }
    pendingRun = false;
    autoRan = true;
    var src = code.value;
    setState("running", "Compiling");
    runBtn.disabled = true;
    out.textContent = "";
    promptLine();
    out.appendChild(doc.createTextNode("Compiling to WebAssembly..."));
    setTimeout(function () {
      var t0 = performance.now();
      var res = null;
      var thrown = null;
      try {
        res = window.VelithPlayground.compileProject([{ name: "main.vel", source: src }], "main.vel");
      } catch (e) { thrown = e; }
      var cms = Math.max(1, Math.round(performance.now() - t0));
      if (thrown) {
        out.textContent = "";
        promptLine();
        appendErr("The compiler failed: " + (thrown && thrown.message ? thrown.message : String(thrown)));
        setState("idle", "Compiler failed");
        foot.textContent = "The compiler threw an error.";
        runBtn.disabled = false;
        return;
      }
      if (!res || !res.ok) { showErrors(res, cms); return; }
      var bytes = res.wasm && res.wasm.length ? res.wasm.length : 0;
      var lines = [];
      var t1 = performance.now();
      try {
        if (!window.Velith || typeof window.Velith.instantiate !== "function") throw new Error("the Wasm loader did not load");
        var program = window.Velith.instantiate(res.wasm, function (line) { lines.push(String(line)); }, {
          document: doc,
          onLog: function (line) { lines.push("log: " + line); }
        });
        program.run("main");
      } catch (e) {
        var msg = e && e.message ? e.message : String(e);
        renderLines(lines);
        appendErr("Runtime error: " + msg + "\nThe program stopped before it finished.");
        setState("idle", "Runtime error");
        foot.textContent = "Compiled in " + cms + " ms, then stopped at run time.";
        runBtn.disabled = false;
        return;
      }
      var rms = Math.max(1, Math.round(performance.now() - t1));
      renderLines(lines);
      setState("ready", "Ran");
      foot.textContent = "Compiled in " + cms + " ms · ran in " + rms + " ms · " + lines.length + (lines.length === 1 ? " line" : " lines") + " · Wasm " + bytes + " B";
      runBtn.disabled = false;
    }, 40);
  }

  function loadCompiler() {
    if (compilerReady || loading) return;
    loading = true;
    setState("idle", "Loading compiler");
    foot.textContent = "Loading the real Velith compiler (about 0.9 MB, for this section only)...";
    var s = doc.createElement("script");
    s.src = "playground-compiler.js";
    s.async = true;
    s.onload = function () {
      loading = false;
      compilerReady = !!(window.VelithPlayground && typeof window.VelithPlayground.compileProject === "function");
      if (!compilerReady) { failLoad(); return; }
      runBtn.disabled = false;
      setState("ready", "Compiler ready");
      foot.textContent = "Ready. Press Run or Ctrl / ⌘ + Enter.";
      if (pendingRun || !autoRan) {
        pendingRun = false;
        runNow();
      }
    };
    s.onerror = function () { loading = false; compilerReady = false; failLoad(); };
    doc.head.appendChild(s);
  }

  function loadExample(key, run) {
    if (!DATA[key]) key = "hello";
    current = key;
    if (sel.value !== key) sel.value = key;
    code.value = DATA[key].source;
    if (fileEl) fileEl.textContent = DATA[key].path;
    paint();
    if (out) clearOut("Press Run to compile and execute this example.");
    if (run) {
      pendingRun = true;
      if (!compilerReady) loadCompiler(); else runNow();
    } else {
      setState(compilerReady ? "ready" : "idle", compilerReady ? "Compiler ready" : (loading ? "Loading compiler" : "Ready"));
      if (compilerReady) foot.textContent = "Ready. Press Run or Ctrl / ⌘ + Enter.";
    }
  }

  var opts = document.createDocumentFragment();
  ORDER.forEach(function (key) {
    if (!DATA[key]) return;
    var o = doc.createElement("option");
    o.value = key;
    o.textContent = LABELS[key] || key;
    opts.appendChild(o);
  });
  sel.textContent = "";
  sel.appendChild(opts);
  sel.addEventListener("change", function () { loadExample(sel.value, false); });
  runBtn.addEventListener("click", function () { loadCompiler(); runNow(); });
  code.addEventListener("input", function () {
    paint();
    setState(compilerReady ? "ready" : "idle", "Edited");
    foot.textContent = "Edited. Press Run or Ctrl / ⌘ + Enter.";
  });
  code.addEventListener("scroll", syncScroll, { passive: true });
  var tabEscape = false;
  code.addEventListener("keydown", function (ev) {
    if (ev.key === "Escape") {
      tabEscape = true;
      foot.textContent = "Editor escape on. Press Tab to leave the editor.";
    } else if (ev.key === "Tab" && !ev.shiftKey && !ev.ctrlKey && !ev.metaKey && !ev.altKey && !tabEscape) {
      ev.preventDefault();
      var st = code.selectionStart, en = code.selectionEnd;
      code.value = code.value.slice(0, st) + "  " + code.value.slice(en);
      code.selectionStart = code.selectionEnd = st + 2;
      paint();
      setState(compilerReady ? "ready" : "idle", "Edited");
      foot.textContent = "Inserted two spaces. Press Escape then Tab to leave the editor.";
    } else if (ev.key === "Tab") {
      tabEscape = false;
    } else if ((ev.ctrlKey || ev.metaKey) && ev.key === "Enter") {
      ev.preventDefault();
      loadCompiler();
      runNow();
    }
  });
  code.addEventListener("blur", function () { tabEscape = false; });
  code.addEventListener("focus", function () { tabEscape = false; });
  code.addEventListener("focus", function () { if (!compilerReady && !loading) loadCompiler(); }, { once: true });

  loadExample("hello", false);

  if ("IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { if (en.isIntersecting) { loadCompiler(); io.disconnect(); } });
    }, { rootMargin: "1000px 0px" });
    io.observe(section);
  } else {
    setTimeout(loadCompiler, 1200);
  }

  window.VelithHomePG = {
    loadExample: function (key, run) { loadExample(key, !!run); },
    run: function () { loadCompiler(); runNow(); }
  };
})();
