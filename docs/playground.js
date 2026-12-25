// Velith playground page controller (v0.10).
// Multi-file project: compiles with VelithPlayground.compileProject, then
// runs the Wasm with the same Velith.instantiate loader the demos use.
(function () {
  "use strict";

  var STORAGE_KEY = "velith-playground-project-v1";
  var api = window.VelithPlayground || {};
  var PRESETS = Array.isArray(api.PRESETS) ? api.PRESETS : [];
  var NAME_RE = /^[A-Za-z_][A-Za-z0-9_]*\.vel$/;

  var presetGroupEl = document.getElementById("pg-examples");
  var filesEl = document.getElementById("pg-files");
  var entryEl = document.getElementById("pg-entry");
  var fileNameEl = document.getElementById("pg-filename");
  var addEl = document.getElementById("pg-add");
  var renameEl = document.getElementById("pg-rename");
  var deleteEl = document.getElementById("pg-delete");
  var sourceEl = document.getElementById("pg-source");
  var metaEl = document.getElementById("pg-meta");
  var runEl = document.getElementById("pg-run");
  var shareEl = document.getElementById("pg-share");
  var shareRowEl = document.getElementById("pg-share-row");
  var shareFieldEl = document.getElementById("pg-share-field");
  var resetEl = document.getElementById("pg-reset");
  var outputEl = document.getElementById("pg-output");
  var errorEl = document.getElementById("pg-error");
  var statusEl = document.getElementById("pg-status");
  var announceEl = document.getElementById("pg-announce");

  var state = {
    presetId: PRESETS.length ? PRESETS[0].id : "",
    entry: "main.vel",
    active: "main.vel",
    files: [{ name: "main.vel", source: "" }],
    modified: false,
  };

  function copyFiles(files) {
    var out = [];
    for (var i = 0; i < files.length; i++) out.push({ name: files[i].name, source: files[i].source });
    return out;
  }

  function presetIndex(id) {
    for (var i = 0; i < PRESETS.length; i++) {
      if (PRESETS[i].id === id) return i;
    }
    return -1;
  }

  function currentPreset() {
    var i = presetIndex(state.presetId);
    return i >= 0 ? PRESETS[i] : null;
  }

  function findFile(name) {
    for (var i = 0; i < state.files.length; i++) {
      if (state.files[i].name === name) return state.files[i];
    }
    return null;
  }

  function activeFile() {
    var file = findFile(state.active);
    return file || state.files[0];
  }

  function saveProject() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({
        v: 1,
        presetId: state.presetId,
        entry: state.entry,
        active: state.active,
        files: state.files,
      }));
    } catch (e) {
      // Storage can be off or full; the editor still works for this visit.
    }
  }

  function restoreProject() {
    var raw = null;
    try {
      raw = localStorage.getItem(STORAGE_KEY);
    } catch (e) {
      return false;
    }
    if (!raw) return false;
    var data;
    try {
      data = JSON.parse(raw);
    } catch (e) {
      return false;
    }
    if (!data || data.v !== 1 || !Array.isArray(data.files) || data.files.length === 0) return false;
    var files = [];
    var seen = {};
    for (var i = 0; i < data.files.length; i++) {
      var f = data.files[i];
      if (!f || typeof f.name !== "string" || typeof f.source !== "string" || !NAME_RE.test(f.name) || seen[f.name]) return false;
      seen[f.name] = true;
      files.push({ name: f.name, source: f.source });
    }
    if (!seen[data.entry] || !seen[data.active]) return false;
    state.presetId = presetIndex(data.presetId) >= 0 ? data.presetId : (PRESETS.length ? PRESETS[0].id : "");
    state.entry = data.entry;
    state.active = data.active;
    state.files = files;
    state.modified = Boolean(data.modified);
    return true;
  }

  function setStatus(text) {
    statusEl.textContent = text;
  }

  function announce(text) {
    if (!announceEl) return;
    announceEl.textContent = "";
    setTimeout(function () { announceEl.textContent = text; }, 20);
  }

  function locFromText(text) {
    var m = /line[^\d]*(\d+)[^\n]*?column[^\d]*(\d+)/i.exec(text);
    if (m) return { line: m[1], col: m[2] };
    m = /:(\d+):(\d+)\b/.exec(text);
    return m ? { line: m[1], col: m[2] } : null;
  }

  function clearOutput() {
    outputEl.textContent = "";
    errorEl.hidden = true;
    errorEl.textContent = "";
  }

  function clearDomTarget() {
    var live = document.getElementById("playground-live");
    if (live) {
      live.textContent = "No DOM program has run yet.";
      live.removeAttribute("data-ran");
    }
  }

  function markModified() {
    state.modified = true;
    saveProject();
    renderMeta();
  }

  function renderMeta() {
    var preset = currentPreset();
    var name = preset ? preset.name : "Custom project";
    var count = state.files.length;
    metaEl.textContent = name + " · " + count + " " + (count === 1 ? "file" : "files") + (state.modified ? " · edited" : "");
  }

  function renderPresets() {
    presetGroupEl.textContent = "";
    for (var i = 0; i < PRESETS.length; i++) {
      (function (index) {
        var preset = PRESETS[index];
        var b = document.createElement("button");
        b.type = "button";
        b.className = "pg-example";
        b.setAttribute("data-vc", "toggle");
        b.setAttribute("data-variant", "quiet");
        b.textContent = preset.name;
        b.title = preset.description || "";
        b.setAttribute("aria-pressed", preset.id === state.presetId ? "true" : "false");
        b.addEventListener("click", function () {
          loadPreset(index, true);
        });
        presetGroupEl.appendChild(b);
      })(i);
    }
  }

  function renderFiles() {
    filesEl.textContent = "";
    for (var i = 0; i < state.files.length; i++) {
      (function (file) {
        var b = document.createElement("button");
        b.type = "button";
        b.className = "pg-file";
        b.setAttribute("data-vc", "toggle");
        b.setAttribute("data-variant", "quiet");
        b.setAttribute("data-file", file.name);
        b.setAttribute("aria-pressed", file.name === state.active ? "true" : "false");
        b.textContent = file.name;
        if (file.name === state.entry) {
          var tag = document.createElement("span");
          tag.className = "pg-root";
          tag.textContent = "entry";
          b.appendChild(tag);
          b.setAttribute("aria-label", file.name + " (entry file)");
        }
        b.addEventListener("click", function () {
          selectFile(file.name, true);
        });
        filesEl.appendChild(b);
      })(state.files[i]);
    }

    entryEl.textContent = "";
    for (var j = 0; j < state.files.length; j++) {
      var opt = document.createElement("option");
      opt.value = state.files[j].name;
      opt.textContent = state.files[j].name;
      entryEl.appendChild(opt);
    }
    entryEl.value = state.entry;
    sourceEl.value = activeFile().source;
    deleteEl.disabled = state.files.length <= 1;
    renderMeta();
  }

  function renderAll() {
    renderPresets();
    renderFiles();
  }

  function selectFile(name, focus) {
    if (!findFile(name)) return;
    state.active = name;
    sourceEl.value = findFile(name).source;
    renderFiles();
    saveProject();
    if (focus) sourceEl.focus();
  }

  function loadPreset(index, focus) {
    var preset = PRESETS[index];
    if (!preset) return;
    state.presetId = preset.id;
    state.entry = preset.entry;
    state.active = preset.entry;
    state.files = copyFiles(preset.files);
    state.modified = false;
    saveProject();
    renderAll();
    clearOutput();
    clearDomTarget();
    setStatus("Ready. Press Run.");
    if (focus) sourceEl.focus();
  }

  function normalizeName(raw) {
    var name = String(raw || "").trim();
    if (name === "") return { error: "Type a file name, for example util.vel." };
    if (name.indexOf(".") < 0) name = name + ".vel";
    if (!NAME_RE.test(name)) return { error: "Use a name like util.vel: letters, digits and underscores, starting with a letter." };
    return { name: name };
  }

  function addFile() {
    var norm = normalizeName(fileNameEl.value);
    if (norm.error) {
      setStatus(norm.error);
      return;
    }
    if (findFile(norm.name)) {
      setStatus("A file named " + norm.name + " is already in this project.");
      return;
    }
    state.files.push({ name: norm.name, source: "// " + norm.name + "\n" });
    state.active = norm.name;
    fileNameEl.value = "";
    markModified();
    renderFiles();
    setStatus("Added " + norm.name + ". Entry is still " + state.entry + ".");
    sourceEl.focus();
  }

  function renameFile() {
    var oldName = state.active;
    var norm = normalizeName(fileNameEl.value);
    if (norm.error) {
      setStatus(norm.error);
      return;
    }
    var file = findFile(oldName);
    if (!file) return;
    if (norm.name === oldName) {
      setStatus("That file already has this name.");
      return;
    }
    if (findFile(norm.name)) {
      setStatus("A file named " + norm.name + " is already in this project.");
      return;
    }
    file.name = norm.name;
    state.active = norm.name;
    if (state.entry === oldName) state.entry = norm.name;
    fileNameEl.value = "";
    markModified();
    renderFiles();
    setStatus("Renamed " + oldName + " to " + norm.name + ".");
    sourceEl.focus();
  }

  function deleteFile() {
    if (state.files.length <= 1) {
      setStatus("A project needs at least one file.");
      return;
    }
    var index = -1;
    for (var i = 0; i < state.files.length; i++) {
      if (state.files[i].name === state.active) index = i;
    }
    if (index < 0) index = 0;
    var removed = state.files[index].name;
    state.files.splice(index, 1);
    if (state.entry === removed) state.entry = state.files[0].name;
    var next = state.files[Math.min(index, state.files.length - 1)];
    state.active = next.name;
    markModified();
    renderFiles();
    setStatus("Deleted " + removed + ". Current file is " + state.active + ".");
    sourceEl.focus();
  }

  function showRuntimeError(text, status) {
    outputEl.textContent = "";
    errorEl.hidden = false;
    errorEl.textContent = "";
    var p = document.createElement("p");
    p.className = "pg-error-plain";
    p.textContent = text;
    errorEl.appendChild(p);
    var loc = locFromText(text);
    var spoken = loc
      ? "Runtime error at line " + loc.line + ", column " + loc.col + ": " + text
      : "Runtime error: " + text + " No line and column were reported.";
    setStatus(loc ? "Runtime error at line " + loc.line + ", column " + loc.col + "." : status);
    announce(spoken);
  }

  function showDiagnostics(result, compileMs) {
    var diagnostics = Array.isArray(result.diagnostics) ? result.diagnostics : [];
    if (diagnostics.length === 0 && result.error) {
      diagnostics = [{ code: result.code || "E0400", file: result.file || "", line: result.line || 1, col: result.col || 1, message: result.message || "", help: result.help, text: result.error }];
    }
    outputEl.textContent = "";
    errorEl.hidden = false;
    errorEl.textContent = "";
    for (var i = 0; i < diagnostics.length; i++) {
      (function (d) {
        var b = document.createElement("button");
        b.type = "button";
        b.className = "pg-error-item";
        b.setAttribute("data-vc", "button");
        b.setAttribute("data-variant", "quiet");
        b.setAttribute("data-file", d.file || "");
        b.setAttribute("data-line", String(d.line || 1));
        b.setAttribute("data-col", String(d.col || 1));
        var label = (d.file || "project") + ":" + (d.line || 1) + ":" + (d.col || 1) + " · " + (d.code || "E0400");
        b.setAttribute("aria-label", "Go to " + (d.file || "project") + " line " + (d.line || 1) + ", column " + (d.col || 1) + ": " + (d.message || "compile error"));
        var loc = document.createElement("span");
        loc.className = "pg-error-loc";
        loc.textContent = label;
        var msg = document.createElement("span");
        msg.className = "pg-error-msg";
        msg.textContent = (d.message || "Compile error.") + (d.help ? " " + d.help : "");
        b.appendChild(loc);
        b.appendChild(msg);
        b.addEventListener("click", function () { jumpTo(d); });
        errorEl.appendChild(b);
      })(diagnostics[i]);
    }
    var first = diagnostics[0] || { file: result.file || "project", line: result.line || 1, col: result.col || 1, code: result.code || "E0400", message: result.message || "Compile error." };
    var loc = (first.file || "project") + " line " + (first.line || 1) + ", column " + (first.col || 1);
    var status = "Compile failed at " + loc + " (" + (first.code || "E0400") + ")";
    status += compileMs !== null ? " in " + compileMs + " ms." : ".";
    setStatus(status);
    announce("Compile failed at " + loc + ": " + (first.message || "Compile error.") + (diagnostics.length > 1 ? " " + diagnostics.length + " errors." : ""));
  }

  function jumpTo(d) {
    var file = d.file || "";
    if (!findFile(file)) {
      setStatus("This error is in " + (file || "the compiler") + " at line " + (d.line || 1) + ", column " + (d.col || 1) + ".");
      return;
    }
    if (state.active !== file) selectFile(file, false);
    var lines = sourceEl.value.split("\n");
    var line = Math.max(1, Math.min(d.line || 1, lines.length));
    var offset = 0;
    for (var i = 0; i < line - 1; i++) offset += lines[i].length + 1;
    var col = Math.max(1, Math.min(d.col || 1, (lines[line - 1] || "").length + 1));
    var start = offset + col - 1;
    sourceEl.focus();
    sourceEl.setSelectionRange(start, Math.min(start + 1, sourceEl.value.length));
    sourceEl.scrollTop = Math.max(0, (line - 4) * 21);
    setStatus("At " + file + " line " + line + ", column " + col + ".");
  }

  var runSeq = 0;

  function run() {
    if (!window.VelithPlayground || typeof window.VelithPlayground.compileProject !== "function") {
      showRuntimeError("The playground compiler did not load. Reload the page to try again.", "Compiler not loaded.");
      return;
    }
    if (!window.Velith || typeof window.Velith.instantiate !== "function") {
      showRuntimeError("The WebAssembly loader did not load. Reload the page to try again.", "Loader not loaded.");
      return;
    }

    clearOutput();
    setStatus("Compiling...");
    var now = function () {
      return (typeof performance !== "undefined" && performance.now) ? performance.now() : Date.now();
    };
    var compileStart = now();
    var result;
    try {
      result = window.VelithPlayground.compileProject(copyFiles(state.files), state.entry);
    } catch (e) {
      showRuntimeError("The compiler failed: " + (e && e.message ? e.message : String(e)), "Compiler failed.");
      return;
    }
    var compileMs = Math.max(1, Math.round(now() - compileStart));
    if (!result || !result.ok) {
      showDiagnostics(result || {}, compileMs);
      return;
    }

    var lines = [];
    var runSeqNow = ++runSeq;
    var runMs = 0;
    var wasmSize = result.wasm.length;
    var renderLines = function () {
      if (runSeqNow !== runSeq) return;
      outputEl.textContent = lines.length ? lines.join("\n") : "(The program finished and printed nothing.)";
    };
    var writeStatus = function () {
      if (runSeqNow !== runSeq) return;
      setStatus("Compile " + compileMs + " ms · Run " + runMs + " ms · " + lines.length + " lines · Wasm " + wasmSize + " B");
    };
    var onLine = function (line) {
      if (runSeqNow !== runSeq) return;
      lines.push(line);
      renderLines();
      if (runMs > 0) writeStatus();
    };
    var runStart = now();
    try {
      var program = window.Velith.instantiate(result.wasm, onLine, {
        document: document,
        onLog: function (line) { onLine("log: " + line); },
      });
      program.run("main");
    } catch (e) {
      if (runSeqNow === runSeq) runSeq++;
      var msg = e && e.message ? e.message : String(e);
      showRuntimeError("Runtime error: " + msg + "\nThe program stopped before it finished.", "Runtime error.");
      return;
    }
    if (runSeqNow !== runSeq) return;
    runMs = Math.max(1, Math.round(now() - runStart));
    renderLines();
    var lineWord = lines.length === 1 ? "line" : "lines";
    setStatus("Run finished, exit 0, output " + lines.length + " " + lineWord + " · Compile " + compileMs + " ms · Run " + runMs + " ms · Wasm " + wasmSize + " B");
    announce("Run finished, exit 0, output " + lines.length + " " + lineWord + " in " + runMs + " ms.");
    saveProject();
  }

  function shareBase() {
    return String(window.location.href || "").split("#")[0].split("?")[0];
  }

  function hideShareField() {
    if (shareRowEl) shareRowEl.hidden = true;
  }

  function copyShareLink(url) {
    function copied() {
      hideShareField();
      setStatus("Share link copied to the clipboard.");
      announce("Link copied");
    }
    function fallback() {
      if (!shareRowEl || !shareFieldEl) {
        setStatus("Clipboard was blocked. Copy the link from the address bar.");
        announce("Clipboard blocked. Copy the link from the address bar.");
        return;
      }
      shareFieldEl.value = url;
      shareRowEl.hidden = false;
      try { shareFieldEl.focus(); shareFieldEl.select(); } catch (e) {}
      setStatus("Clipboard was blocked. Copy the share link from the text field.");
      announce("Clipboard blocked. The share link is in a text field.");
    }
    if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
      try {
        navigator.clipboard.writeText(url).then(copied, fallback);
      } catch (e) {
        fallback();
      }
    } else {
      fallback();
    }
  }

  function shareProject() {
    if (!window.VelithShare || typeof window.VelithShare.buildProjectLink !== "function") {
      hideShareField();
      setStatus("Sharing is not available on this page. Reload to try again.");
      announce("Sharing is not available. Reload to try again.");
      return;
    }
    var result = window.VelithShare.buildProjectLink(shareBase(), {
      entry: state.entry,
      active: state.active,
      files: state.files,
    });
    if (!result.ok) {
      hideShareField();
      setStatus(result.error || "This project cannot be put in a share link.");
      announce(result.error || "This project cannot be put in a share link.");
      return;
    }
    copyShareLink(result.url);
  }

  presetGroupEl.textContent = "";
  renderPresets();
  entryEl.addEventListener("change", function () {
    if (!findFile(entryEl.value)) return;
    state.entry = entryEl.value;
    markModified();
    renderFiles();
    setStatus("Entry file is " + state.entry + ".");
    sourceEl.focus();
  });
  addEl.addEventListener("click", addFile);
  renameEl.addEventListener("click", renameFile);
  deleteEl.addEventListener("click", deleteFile);
  runEl.addEventListener("click", run);
  if (shareEl) shareEl.addEventListener("click", shareProject);
  resetEl.addEventListener("click", function () {
    var index = presetIndex(state.presetId);
    loadPreset(index >= 0 ? index : 0, true);
    setStatus("Reset to " + (currentPreset() ? currentPreset().name : "the first project") + ". Press Run.");
  });
  sourceEl.addEventListener("input", function () {
    var file = activeFile();
    if (!file) return;
    file.source = sourceEl.value;
    markModified();
  });
  var tabEscape = false;
  sourceEl.addEventListener("keydown", function (e) {
    if (e.key === "Escape") {
      tabEscape = true;
      setStatus("Editor escape on. Press Tab to leave the editor.");
      return;
    }
    if (e.key === "Tab" && !e.shiftKey && !e.ctrlKey && !e.metaKey && !e.altKey && !tabEscape) {
      e.preventDefault();
      var start = sourceEl.selectionStart;
      var end = sourceEl.selectionEnd;
      sourceEl.value = sourceEl.value.slice(0, start) + "  " + sourceEl.value.slice(end);
      sourceEl.selectionStart = sourceEl.selectionEnd = start + 2;
      var file = activeFile();
      if (file) {
        file.source = sourceEl.value;
        markModified();
      }
      setStatus("Inserted two spaces. Press Escape then Tab to leave the editor.");
      return;
    }
    if (e.key === "Tab") tabEscape = false;
  });
  sourceEl.addEventListener("blur", function () { tabEscape = false; });
  sourceEl.addEventListener("focus", function () { tabEscape = false; });
  document.addEventListener("keydown", function (e) {
    if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
      e.preventDefault();
      run();
    }
  });

  if (window.Velith && typeof window.Velith.initTheme === "function") window.Velith.initTheme();
  var query = null;
  try { query = new URLSearchParams(window.location.search); } catch (e) {}
  var qPreset = query ? query.get("preset") : null;
  var qRun = query ? query.get("run") : null;
  var qSource = query ? query.get("source") : null;
  var hashShared = null;
  if (window.VelithShare && typeof window.VelithShare.parseProjectHash === "function") {
    try { hashShared = window.VelithShare.parseProjectHash(window.location.hash || ""); } catch (e) { hashShared = { ok: false, error: "This shared link is not valid." }; }
  }
  var sharedSource = null;
  if (qSource) {
    try {
      var b64 = qSource.replace(/-/g, "+").replace(/_/g, "/");
      while (b64.length % 4) b64 += "=";
      var bin = atob(b64);
      var bytes = new Uint8Array(bin.length);
      for (var si = 0; si < bin.length; si++) bytes[si] = bin.charCodeAt(si);
      sharedSource = new TextDecoder().decode(bytes);
    } catch (e) {
      sharedSource = null;
    }
  }
  var startupError = "";
  if (hashShared && !hashShared.ok) {
    var shareLimit = (window.VelithShare && window.VelithShare.MAX_PAYLOAD) || 8000;
    startupError = hashShared.tooBig
      ? "This share link is too large to open. The limit is " + shareLimit + " characters, so the saved project was loaded."
      : "This share link is not valid, so the saved project was loaded.";
  }
  if (hashShared && hashShared.ok) {
    var sharedProject = hashShared.project;
    state.presetId = "";
    state.entry = sharedProject.entry;
    state.active = sharedProject.active;
    state.files = copyFiles(sharedProject.files);
    state.modified = true;
    clearOutput();
    clearDomTarget();
    renderAll();
    setStatus("Opened the shared project from the link. Press Run or edit it.");
    announce("Shared project loaded. Press Run.");
    if (qRun === "1") run();
  } else if (sharedSource !== null) {
    state.presetId = "";
    state.entry = "main.vel";
    state.active = "main.vel";
    state.files = [{ name: "main.vel", source: sharedSource }];
    state.modified = true;
    clearOutput();
    clearDomTarget();
    renderAll();
    setStatus("Loaded the shared snippet. Press Run or edit it.");
    if (qRun === "1") run();
  } else if (qPreset && presetIndex(qPreset) >= 0) {
    loadPreset(presetIndex(qPreset), false);
    if (qRun === "1" && !startupError) run();
  } else if (!restoreProject()) {
    if (PRESETS.length > 0) {
      loadPreset(0, false);
    } else {
      renderAll();
      setStatus("No presets were generated. Reload the page to try again.");
    }
  } else {
    renderAll();
    setStatus("Restored your saved project. Press Run.");
  }
  if (startupError) {
    setStatus(startupError);
    announce(startupError);
  }
})();
