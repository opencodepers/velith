// Shared Run buttons for docs guides (v0.82, multi-file and compile errors v0.87).
// Each button has data-run, data-source, data-output, data-status, an optional
// data-entry (default main.vel) and optional data-files (comma-separated
// name=id pairs for other project files). The shown source is compiled with the
// real browser compiler bundle, run with the Wasm loader, and its output (or
// full compile diagnostic) is printed in the labelled polite region on the page.
(function () {
  function formatCompileError(result, entry) {
    var diag = result && result.diagnostics && result.diagnostics[0];
    var code = (diag && diag.code) || (result && result.code) || "E0400";
    var file = (diag && diag.file) || (result && result.file) || entry || "main.vel";
    var line = (diag && diag.line) || (result && result.line) || 1;
    var col = (diag && diag.col) || (result && result.col);
    var message = (diag && diag.message) || (result && result.message) || "compile failed";
    return {
      short: "Compile failed: " + code + " at " + file + ":" + line + (col ? ":" + col : "") + ": " + message,
      text: (diag && diag.text) || (result && result.error) || ("error[" + code + "]: " + message),
    };
  }

  function boot() {
    var buttons = Array.prototype.slice.call(document.querySelectorAll("[data-run]"));
    if (!buttons.length) return;
    var compiler = window.VelithPlayground;
    var loader = window.Velith;
    var ready = compiler && typeof compiler.compileProject === "function" && loader && typeof loader.instantiate === "function";
    buttons.forEach(function (btn) {
      var sourceEl = document.getElementById(btn.getAttribute("data-source"));
      var statusEl = document.getElementById(btn.getAttribute("data-status"));
      var outputEl = document.getElementById(btn.getAttribute("data-output"));
      var entry = btn.getAttribute("data-entry") || "main.vel";
      var files = [{ name: entry, source: sourceEl.textContent }];
      var extra = (btn.getAttribute("data-files") || "").split(",").filter(function (pair) { return pair.indexOf("=") > 0; });
      var missingFile = false;
      extra.forEach(function (pair) {
        var eq = pair.indexOf("=");
        var fileEl = document.getElementById(pair.slice(eq + 1));
        if (!fileEl) { missingFile = true; return; }
        files.push({ name: pair.slice(0, eq), source: fileEl.textContent });
      });
      var wasm = null;
      if (!sourceEl || !statusEl || !outputEl || missingFile) return;
      if (!ready) {
        statusEl.textContent = "The browser compiler did not load. Reload the page to try again.";
        btn.disabled = true;
        return;
      }
      statusEl.textContent = "Ready. Press Run to compile and run this example.";
      btn.addEventListener("click", function () {
        var now = function () {
          return (typeof performance !== "undefined" && performance.now) ? performance.now() : Date.now();
        };
        if (!wasm) {
          statusEl.textContent = "Compiling with the browser compiler...";
          var result = compiler.compileProject(files, entry);
          if (!result || !result.ok || !result.wasm) {
            var problem = formatCompileError(result, entry);
            statusEl.textContent = problem.short;
            outputEl.textContent = problem.text;
            return;
          }
          wasm = result.wasm;
        }
        var lines = [];
        var start = now();
        try {
          var program = loader.instantiate(wasm, function (line) { lines.push(line); }, {});
          program.run("main");
        } catch (runErr) {
          var stopped = runErr && runErr.message ? runErr.message : String(runErr);
          outputEl.textContent = stopped;
          statusEl.textContent = "Run stopped: " + stopped;
          return;
        }
        var ms = Math.max(1, Math.round(now() - start));
        outputEl.textContent = lines.length ? lines.join("\n") : "(The program finished and printed nothing.)";
        statusEl.textContent = "Run finished, exit 0, output " + lines.length + (lines.length === 1 ? " line" : " lines") + " in " + ms + " ms.";
      });
    });
  }

  window.VelithRunnable = { formatCompileError: formatCompileError, boot: boot };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
