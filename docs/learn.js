// Velith Learn page controller (v0.21).
// Each step compiles and runs in the page with the bundled playground compiler
// and the same Wasm loader the demos and playground use.
(function () {
  "use strict";

  var data = window.VELITH_LEARN || { steps: [] };
  var steps = Array.isArray(data.steps) ? data.steps : [];
  var labels = [
    "Hello",
    "Values & types",
    "Functions",
    "Control flow",
    "Lists & maps",
    "Structs",
    "Enums & match",
    "Results & ?",
    "Tuples",
    "Closures",
    "Web & events",
    "Storage",
    "Full program",
  ];
  var state = { index: 0, seq: 0, program: null };
  var byId = function (id) { return document.getElementById(id); };
  var el = {
    count: byId("lr-count"),
    bar: byId("lr-bar-fill"),
    nav: byId("lr-steps"),
    kicker: byId("lr-kicker"),
    title: byId("lr-title"),
    lead: byId("lr-lead"),
    body: byId("lr-body"),
    file: byId("lr-file"),
    code: byId("lr-code"),
    status: byId("lr-status"),
    output: byId("lr-output"),
    error: byId("lr-error"),
    targetSlot: byId("lr-target-slot"),
    stepnum: byId("lr-stepnum"),
    prev: byId("lr-prev"),
    next: byId("lr-next"),
    run: byId("lr-run"),
    open: byId("lr-open"),
    open2: byId("lr-open2"),
    copy: byId("lr-copy"),
    copy2: byId("lr-copy2"),
    copy3: byId("lr-copy3"),
  };

  function encodeSource(code) {
    var bytes = new TextEncoder().encode(code);
    var bin = "";
    for (var i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
    return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  }

  function playgroundUrl(code) {
    return "playground.html?source=" + encodeSource(code) + "&run=1";
  }

  function now() {
    return typeof performance !== "undefined" && performance.now ? performance.now() : Date.now();
  }

  function memoryStorage() {
    var map = new Map();
    return {
      getItem: function (k) { return map.has(k) ? map.get(k) : null; },
      setItem: function (k, v) { map.set(k, String(v)); },
      removeItem: function (k) { map.delete(k); },
      clear: function () { map.clear(); },
    };
  }

  function setStatus(text) {
    el.status.textContent = text;
  }

  function lineCount(n) {
    return n + (n === 1 ? " line" : " lines");
  }

  function showError(text) {
    el.error.hidden = false;
    el.error.textContent = text;
  }

  function clearError() {
    el.error.hidden = true;
    el.error.textContent = "";
  }

  function renderRail() {
    el.nav.textContent = "";
    for (var i = 0; i < steps.length; i++) {
      (function (index) {
        var step = steps[index];
        var b = document.createElement("button");
        b.type = "button";
        b.className = "rail-btn";
        b.setAttribute("data-vc", "button");
        b.setAttribute("data-variant", "quiet");
        b.setAttribute("data-step", step.id);
        var n = document.createElement("span");
        n.className = "n";
        n.textContent = String(index + 1).padStart(2, "0");
        var label = document.createElement("span");
        label.className = "lr-step-label";
        label.textContent = labels[index] || step.id;
        b.appendChild(n);
        b.appendChild(label);
        b.setAttribute("aria-label", "Step " + (index + 1) + ": " + (labels[index] || step.id));
        b.addEventListener("click", function () { go(index); });
        el.nav.appendChild(b);
      })(i);
    }
  }

  function updateRail(index) {
    var buttons = el.nav.querySelectorAll("button");
    for (var i = 0; i < buttons.length; i++) {
      if (i === index) buttons[i].setAttribute("aria-current", "true");
      else buttons[i].removeAttribute("aria-current");
    }
    var total = steps.length || 1;
    el.count.textContent = "Step " + (index + 1) + " of " + total;
    el.bar.style.width = (((index + 1) / total) * 100).toFixed(1) + "%";
    el.stepnum.textContent = String(index + 1);
  }

  function copyCode() {
    var step = steps[state.index];
    if (!step) return;
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(step.code).then(function () {
        setStatus("Copied step code.");
      }, function () {
        setStatus("Clipboard was blocked; select the code and copy it.");
      });
    } else {
      setStatus("Clipboard is not available; select the code and copy it.");
    }
  }

  function runCurrent() {
    var step = steps[state.index];
    if (!step) return;
    var seq = ++state.seq;
    clearError();
    el.output.textContent = "Compiling...";
    setStatus("Compiling...");
    state.program = null;
    el.targetSlot.textContent = "";
    if (step.target) {
      var target = document.createElement("button");
      target.type = "button";
      target.id = "learn-event-target";
      target.className = "lr-target";
      target.setAttribute("data-vc", "button");
      target.setAttribute("data-variant", "secondary");
      target.textContent = step.target;
      el.targetSlot.appendChild(target);
    }
    if (!window.VelithPlayground || typeof window.VelithPlayground.compileProject !== "function") {
      el.output.textContent = "";
      showError("The playground compiler did not load. Reload the page to try again.");
      setStatus("Compiler not loaded.");
      return;
    }
    if (!window.Velith || typeof window.Velith.instantiate !== "function") {
      el.output.textContent = "";
      showError("The WebAssembly loader did not load. Reload the page to try again.");
      setStatus("Loader not loaded.");
      return;
    }
    var t0 = now();
    var result;
    try {
      result = window.VelithPlayground.compileProject([{ name: "main.vel", source: step.code }], "main.vel");
    } catch (e) {
      el.output.textContent = "";
      showError("The compiler failed: " + (e && e.message ? e.message : String(e)));
      setStatus("Compiler failed.");
      return;
    }
    var compileMs = Math.max(1, Math.round(now() - t0));
    if (!result || !result.ok) {
      var diags = (result && result.diagnostics) ? result.diagnostics : [];
      var text = diags.map(function (d) {
        return (d.file || "main.vel") + ":" + (d.line || 1) + ":" + (d.col || 1) + " " + (d.message || "compile error");
      }).join("\n");
      el.output.textContent = "";
      showError("Compile error\n" + (text || (result && result.error) || "Unknown compile error"));
      setStatus("Compile error · " + compileMs + " ms");
      return;
    }
    var lines = [];
    var renderLines = function () {
      if (seq !== state.seq) return;
      el.output.textContent = lines.length ? lines.join("\n") : "(The program finished and printed nothing.)";
    };
    var onLine = function (line) {
      if (seq !== state.seq) return;
      lines.push(line);
      renderLines();
      setStatus(lineCount(lines.length));
    };
    var runStart = now();
    try {
      var program = window.Velith.instantiate(result.wasm, onLine, {
        document: document,
        storage: memoryStorage(),
        onLog: function (line) { onLine("log: " + line); },
      });
      state.program = program;
      program.run("main");
    } catch (e) {
      if (seq === state.seq) {
        showError("Runtime error: " + (e && e.message ? e.message : String(e)) + "\nThe program stopped before it finished.");
        setStatus("Runtime error.");
      }
      return;
    }
    if (seq !== state.seq) return;
    var runMs = Math.max(1, Math.round(now() - runStart));
    renderLines();
    setStatus("Compile " + compileMs + " ms · Run " + runMs + " ms · " + lineCount(lines.length) + " · Wasm " + result.wasm.length + " B");
    if (step.target) {
      setStatus("Compile " + compileMs + " ms · Run " + runMs + " ms · " + lineCount(lines.length) + " · click the target button");
    }
  }

  function renderStep(index) {
    state.index = index;
    var step = steps[index];
    if (!step) return;
    el.kicker.textContent = step.kicker;
    el.title.innerHTML = step.title;
    el.lead.textContent = step.lead;
    el.body.innerHTML = step.body;
    el.file.textContent = step.file.split("/").pop();
    el.file.setAttribute("href", step.file);
    el.code.textContent = step.code;
    el.open.setAttribute("href", playgroundUrl(step.code));
    el.open2.setAttribute("href", playgroundUrl(step.code));
    el.prev.disabled = index === 0;
    el.next.disabled = index === steps.length - 1;
    el.prev.setAttribute("aria-label", index > 0 ? "Back to step " + index + ": " + (labels[index - 1] || "") : "Back (first step)");
    el.next.setAttribute("aria-label", index < steps.length - 1 ? "Next: step " + (index + 2) + " " + (labels[index + 1] || "") : "Next (last step)");
    el.run.disabled = false;
    updateRail(index);
    try { history.replaceState(null, "", "#" + step.id); } catch (e) {}
    runCurrent();
  }

  function go(index) {
    if (index < 0 || index >= steps.length || index === state.index) return;
    renderStep(index);
    if (el.code && typeof el.code.scrollIntoView === "function") {
      // Keep the page still; only reset inner scroll positions in the content.
      var codePre = el.code.parentElement;
      if (codePre) codePre.scrollTop = 0;
      if (el.output) el.output.scrollTop = 0;
      var ws = document.querySelector(".lr-workspace");
      if (ws) ws.scrollTop = 0;
    }
  }

  function indexFromHash() {
    var h = (location.hash || "").replace(/^#/, "");
    if (!h) return 0;
    for (var i = 0; i < steps.length; i++) {
      if (steps[i].id === h || h === "step-" + (i + 1)) return i;
    }
    return 0;
  }

  el.prev.addEventListener("click", function () { go(state.index - 1); });
  el.next.addEventListener("click", function () { go(state.index + 1); });
  el.run.addEventListener("click", function () { runCurrent(); });
  el.copy.addEventListener("click", copyCode);
  el.copy2.addEventListener("click", copyCode);
  el.copy3.addEventListener("click", copyCode);
  window.addEventListener("hashchange", function () {
    var index = indexFromHash();
    if (index !== state.index) renderStep(index);
  });
  document.addEventListener("keydown", function (e) {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    var tag = (e.target && e.target.tagName) ? e.target.tagName.toLowerCase() : "";
    if (tag === "input" || tag === "textarea" || tag === "select") return;
    if (e.key === "ArrowLeft") {
      e.preventDefault();
      go(state.index - 1);
    } else if (e.key === "ArrowRight") {
      e.preventDefault();
      go(state.index + 1);
    }
  });

  renderRail();
  if (!steps.length) {
    el.code.textContent = "The tutorial data did not load. Reload the page to try again.";
    setStatus("Tutorial data missing.");
    return;
  }
  renderStep(indexFromHash());
})();
