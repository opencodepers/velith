// Velith playground page controller (v0.7).
// Compiles the textarea with VelithPlayground.compile, then runs the Wasm
// with the same Velith.instantiate loader the demos use.
(function () {
  "use strict";

  var EXAMPLES = [
    {
      name: "Hello world",
      source: 'fn main() {\n  let name = "Velith"\n  let count = 3\n  print("Hello from {name}!")\n  print("This program ran {count} lines in your browser.")\n}\n',
    },
    {
      name: "FizzBuzz",
      source: 'fn main() {\n  var n = 1\n  while n <= 15 {\n    if n % 15 == 0 {\n      print("FizzBuzz")\n    } else if n % 3 == 0 {\n      print("Fizz")\n    } else if n % 5 == 0 {\n      print("Buzz")\n    } else {\n      print("{n}")\n    }\n    n = n + 1\n  }\n}\n',
    },
    {
      name: "Shapes match",
      source: 'enum Shape {\n  Circle(Float),\n  Rect(Float, Float),\n}\n\nfn area(shape: Shape) -> Float {\n  return match shape {\n    Shape::Circle(r) => 3.14159 * r * r,\n    Shape::Rect(w, h) => w * h,\n  }\n}\n\nfn describe(shape: Shape) -> String {\n  return match shape {\n    Shape::Circle(r) => "Circle r={r}",\n    Shape::Rect(w, h) => "Rect {w} x {h}",\n  }\n}\n\nfn main() {\n  let shapes: List<Shape> = [Shape::Circle(2.0), Shape::Rect(3.0, 4.0)]\n  for s in shapes {\n    let label = describe(s)\n    let a = area(s)\n    print("{label} -> area {a}")\n  }\n}\n',
    },
    {
      name: "DOM + list",
      source: 'import web\n\nfn main() {\n  let target = web::by_id("playground-live")\n  let name = "Velith"\n  web::set_text(target, "Hello from the DOM, {name}!")\n  web::set_attr(target, "data-ran", "yes")\n  let words: List<String> = ["Web", "DOM", "Wasm"]\n  var count = 0\n  for word in words {\n    count = count + 1\n  }\n  print("Set the text of #playground-live and counted {count} words.")\n}\n',
    },
  ];

  var sourceEl = document.getElementById("pg-source");
  var metaEl = document.getElementById("pg-meta");
  var examplesEl = document.getElementById("pg-examples");
  var runEl = document.getElementById("pg-run");
  var resetEl = document.getElementById("pg-reset");
  var outputEl = document.getElementById("pg-output");
  var errorEl = document.getElementById("pg-error");
  var statusEl = document.getElementById("pg-status");

  var current = 0;

  function selectExample(index, focusSource) {
    current = index;
    sourceEl.value = EXAMPLES[index].source;
    metaEl.textContent = "example " + (index + 1) + " of " + EXAMPLES.length;
    var buttons = examplesEl.querySelectorAll("button");
    for (var i = 0; i < buttons.length; i++) {
      buttons[i].setAttribute("aria-pressed", i === index ? "true" : "false");
    }
    outputEl.textContent = "";
    errorEl.hidden = true;
    errorEl.textContent = "";
    statusEl.textContent = "Ready. Press Run.";
    var live = document.getElementById("playground-live");
    if (live) {
      live.textContent = "No DOM program has run yet.";
      live.removeAttribute("data-ran");
    }
    if (focusSource) sourceEl.focus();
  }

  function showError(text, status) {
    outputEl.textContent = "";
    errorEl.hidden = false;
    errorEl.textContent = text;
    statusEl.textContent = status;
  }

  function run() {
    var source = sourceEl.value;
    errorEl.hidden = true;
    errorEl.textContent = "";
    outputEl.textContent = "";
    statusEl.textContent = "Compiling...";

    if (!window.VelithPlayground || typeof window.VelithPlayground.compile !== "function") {
      showError("The playground compiler did not load. Reload the page to try again.", "Compiler not loaded.");
      return;
    }
    if (!window.Velith || typeof window.Velith.instantiate !== "function") {
      showError("The WebAssembly loader did not load. Reload the page to try again.", "Loader not loaded.");
      return;
    }

    var started = (typeof performance !== "undefined" && performance.now) ? performance.now() : Date.now();
    var result;
    try {
      result = window.VelithPlayground.compile(source);
    } catch (e) {
      showError("The compiler failed: " + (e && e.message ? e.message : String(e)), "Compiler failed.");
      return;
    }
    if (!result || !result.ok) {
      var detail = result && result.error ? result.error : "Compile failed without a diagnostic.";
      var status = "Compile failed";
      if (result && result.code) status += " (" + result.code + ")";
      if (result && result.line) status += " at line " + result.line + ", column " + result.col;
      showError(detail, status + ".");
      return;
    }

    var lines = [];
    try {
      var program = window.Velith.instantiate(result.wasm, function (line) { lines.push(line); }, {
        document: document,
        onLog: function (line) { lines.push("log: " + line); },
      });
      program.run("main");
    } catch (e) {
      var msg = e && e.message ? e.message : String(e);
      showError("Runtime error: " + msg + "\nThe program stopped before it finished.", "Runtime error.");
      return;
    }

    var ended = (typeof performance !== "undefined" && performance.now) ? performance.now() : Date.now();
    var ms = Math.max(1, Math.round(ended - started));
    outputEl.textContent = lines.length ? lines.join("\n") : "(The program finished and printed nothing.)";
    statusEl.textContent = "Ran in " + ms + " ms · Wasm " + result.wasm.length + " B";
  }

  for (var i = 0; i < EXAMPLES.length; i++) {
    (function (index) {
      var b = document.createElement("button");
      b.type = "button";
      b.className = "pg-example";
      b.textContent = EXAMPLES[index].name;
      b.setAttribute("aria-pressed", "false");
      b.addEventListener("click", function () { selectExample(index, false); });
      examplesEl.appendChild(b);
    })(i);
  }

  runEl.addEventListener("click", run);
  resetEl.addEventListener("click", function () { selectExample(current, true); });
  sourceEl.addEventListener("keydown", function (e) {
    if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
      e.preventDefault();
      run();
      return;
    }
    if (e.key === "Tab" && !e.shiftKey && !e.ctrlKey && !e.metaKey && !e.altKey) {
      e.preventDefault();
      var start = sourceEl.selectionStart;
      var end = sourceEl.selectionEnd;
      sourceEl.value = sourceEl.value.slice(0, start) + "  " + sourceEl.value.slice(end);
      sourceEl.selectionStart = sourceEl.selectionEnd = start + 2;
    }
  });

  if (window.Velith && typeof window.Velith.initTheme === "function") window.Velith.initTheme();
  selectExample(0, false);
})();
