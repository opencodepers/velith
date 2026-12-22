#!/usr/bin/env node
// Verify and package the guided Learn tutorial.
// Run from the repository root after scripts/build_playground.mjs:
//   node scripts/build_learn.mjs
// Every snippet in examples/learn/*.vel is compiled with the bundled
// playground compiler, run on the Wasm loader, and its real output is stored
// in docs/learn-data.js. A snippet that fails to compile or run stops the build.

import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import vm from "node:vm";
import "../demos/velith.js";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const Velith = globalThis.Velith;

const bundle = readFileSync(join(root, "docs", "playground-compiler.js"), "utf8");
const context = { console, TextEncoder, TextDecoder, Uint8Array, ArrayBuffer, WebAssembly, performance };
vm.createContext(context);
vm.runInContext(bundle + "\nthis.VelithPlayground = VelithPlayground;", context);
const compiler = context.VelithPlayground;
if (!compiler || typeof compiler.compileProject !== "function") {
  console.error("build_learn: docs/playground-compiler.js did not expose compileProject");
  process.exit(1);
}

const meta = [
  {
    id: "hello",
    file: "01_hello.vel",
    kicker: "01 / First run",
    title: "Hello, Velith.",
    lead: "A program is a main function. print writes one line to the output.",
    body: "Every executable Velith file has <code>fn main()</code>. Comments start with <code>//</code>. The run panel compiles this file to WebAssembly and runs it as soon as the step opens. Use <strong>Run again</strong> to repeat it.",
  },
  {
    id: "values",
    file: "02_values.vel",
    kicker: "02 / Values and types",
    title: "Values with <em>types.</em>",
    lead: "Int, Float, Bool and String are checked before the program runs.",
    body: "<code>let</code> binds a value once; <code>var</code> lets you change it. Type names after a colon are checked by the compiler. <code>from_int</code> and <code>str</code> turn numbers into text for printing.",
  },
  {
    id: "functions",
    file: "03_functions.vel",
    kicker: "03 / Functions",
    title: "Small functions, <em>named.</em>",
    lead: "Functions declare parameter types and a return type.",
    body: "Call a function by name with values in the declared order. A function with <code>-&gt; String</code> must return a String on every path the checker can see.",
  },
  {
    id: "control",
    file: "04_control_flow.vel",
    kicker: "04 / Control flow",
    title: "Choose and <em>repeat.</em>",
    lead: "if picks a branch, while repeats while true, for walks a list.",
    body: "Braces group statements. Conditions are Bool expressions; comparisons like <code>&lt;</code> and <code>&gt;=</code> work on numbers. Use <code>let</code> for values that do not change and <code>var</code> for a running total.",
  },
  {
    id: "collections",
    file: "05_lists_maps.vel",
    kicker: "05 / Lists and maps",
    title: "Lists keep order. <em>Maps look up.</em>",
    lead: "Grow a list with push. Count with a Map keyed by String.",
    body: "Lists and maps use reference semantics: a function that receives one can change it. <code>Map::new()</code> makes an empty map; <code>get_or</code> supplies a default when a key is missing.",
  },
  {
    id: "structs",
    file: "06_structs.vel",
    kicker: "06 / Structs and methods",
    title: "Group fields, add <em>methods.</em>",
    lead: "A struct names its fields. A method is a function with a receiver.",
    body: "Create a struct with field names in braces. The receiver <code>p</code> is available inside <code>fn (p: Point) length_sq()</code>; call it as <code>p.length_sq()</code>.",
  },
  {
    id: "enums",
    file: "07_enums.vel",
    kicker: "07 / Enums and match",
    title: "One value, <em>several shapes.</em>",
    lead: "An enum variant can carry data; match takes it apart.",
    body: "Each match arm binds the payload of its variant. The compiler checks that every variant is covered, so adding a new shape later produces errors at each match that needs updating.",
  },
  {
    id: "results",
    file: "08_results.vel",
    kicker: "08 / Results and ?",
    title: "Errors as <em>values.</em>",
    lead: "Result<Int, String> is either Ok with a value or Err with a message.",
    body: "<code>?</code> returns early on an Err, passing the error to the caller. That lets <code>double_it</code> call <code>parse_positive</code> without a nested match. Match at the edge of the program to print or log the result.",
  },
  {
    id: "tuples",
    file: "09_tuples.vel",
    kicker: "09 / Tuples and destructuring",
    title: "Return <em>two things.</em>",
    lead: "A tuple packs fixed positions; destructuring gives them names.",
    body: "<code>tuple&lt;Int, Int&gt;</code> is a pair of Ints. <code>let (lo, hi) = ...</code> unpacks it in one step. The same pattern works in <code>for (name, value) in pairs</code>.",
  },
  {
    id: "closures",
    file: "10_closures.vel",
    kicker: "10 / Closures and first-class functions",
    title: "Functions as <em>values.</em>",
    lead: "Pass functions to functions; closures keep the values they capture.",
    body: "The type <code>fn(Int) -&gt; Int</code> describes a function value. <code>make_adder</code> returns a closure that remembers <code>n</code>. List helpers such as <code>map</code> take function values too.",
  },
  {
    id: "events",
    file: "11_web_events.vel",
    kicker: "11 / The web module and events",
    title: "Reach the page, <em>handle events.</em>",
    lead: "web::by_id finds a DOM node. web::on binds a handler that runs later.",
    body: "When this step is shown, the program runs and binds a click handler to the target button in the run panel. Click the target to see the handler append a line to the output. The handler keeps state in a captured list, like the stateful playground preset.",
    target: "Click the learn target",
  },
  {
    id: "storage",
    file: "12_storage.vel",
    kicker: "12 / Browser storage",
    title: "Remember a <em>string.</em>",
    lead: "web storage saves small values in the browser for the next visit.",
    body: "<code>web::storage_set</code> returns an empty string on success or an error message. <code>storage_get</code> returns an empty string for a missing key. The learn runner uses an in-memory store instead of localStorage so the step leaves nothing behind.",
  },
  {
    id: "program",
    file: "13_full_program.vel",
    kicker: "13 / A full program",
    title: "All the pieces, <em>one program.</em>",
    lead: "A gradebook uses structs, methods, enums, match, Result, ?, lists, maps and closures.",
    body: "Parsing rows with <code>?</code> stops on the first bad score inside that row while other rows still succeed. Methods turn a Student into a Status, match prints a label, and a Map counts passes and fails. Open this in the playground to change the rows and run it again.",
  },
];

const files = readdirSync(join(root, "examples", "learn")).filter((f) => f.endsWith(".vel")).sort();
const known = new Set(meta.map((m) => m.file));
for (const file of files) {
  if (!known.has(file)) {
    console.error(`build_learn: examples/learn/${file} has no tutorial step`);
    process.exit(1);
  }
}

function runSnippet(code) {
  const result = compiler.compileProject([{ name: "main.vel", source: code }], "main.vel");
  if (!result || !result.ok) {
    const diag = (result && result.diagnostics ? result.diagnostics : []).map((d) => `  ${d.file || "main.vel"}:${d.line || 0}:${d.col || 0} ${d.message}`).join("\n");
    throw new Error("compile failed\n" + diag);
  }
  const store = new Map();
  const lines = [];
  const storage = {
    getItem(k) { return store.has(k) ? store.get(k) : null; },
    setItem(k, v) { store.set(k, String(v)); },
    removeItem(k) { store.delete(k); },
    clear() { store.clear(); },
  };
  const program = Velith.instantiate(result.wasm, (line) => lines.push(line), { document: null, storage, clipboard: null, download: null });
  program.run("main");
  if (lines.length === 0) throw new Error("program printed no output");
  return { lines, wasmSize: result.wasm.length };
}

const steps = [];
for (const step of meta) {
  const code = readFileSync(join(root, "examples", "learn", step.file), "utf8");
  let run;
  try {
    run = runSnippet(code);
  } catch (e) {
    console.error(`build_learn: ${step.file}: ${e.message}`);
    process.exit(1);
  }
  steps.push({
    id: step.id,
    file: "examples/learn/" + step.file,
    kicker: step.kicker,
    title: step.title,
    lead: step.lead,
    body: step.body,
    target: step.target || "",
    code,
    output: run.lines.join("\n"),
  });
  console.log(`ok ${step.file} -> ${run.lines.length} line(s), ${run.wasmSize} B wasm: ${run.lines[0]}`);
}

const out = "// Generated by scripts/build_learn.mjs from examples/learn/*.vel. Do not edit by hand.\nwindow.VELITH_LEARN = " + JSON.stringify({ steps }, null, 2) + ";\n";
writeFileSync(join(root, "docs", "learn-data.js"), out, "utf8");
console.log(`built docs/learn-data.js (${steps.length} steps, all snippets compiled and ran)`);
