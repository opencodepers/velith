#!/usr/bin/env node
// Check the built demo modules with the same loader the pages use,
// and check the demo site HTML/CSS controls and design-system tokens.
// Run from the repository root after scripts/build_demos.mjs: node scripts/check_demos.mjs

import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import "../demos/velith.js";

const Velith = globalThis.Velith;
const root = join(dirname(fileURLToPath(import.meta.url)), "..");
let checks = 0;

function check(actual, expected, label) {
  assert.equal(actual, expected, label);
  checks++;
}

function load(name) {
  const bytes = readFileSync(join(root, "docs", "demos", `${name}.wasm`));
  const lines = [];
  const program = Velith.instantiate(bytes, (line) => lines.push(line));
  assert.ok(program.has("main"), `${name}: no main export`);
  program.run("main");
  return { program, lines };
}

// calculator
{
  const { program, lines } = load("calculator");
  check(lines.length, 1, "calculator main prints one line");
  assert.ok(lines[0].includes("Calculator") || lines[0].includes("operation"), "calculator main text");
  const calc = (a, op, b) => program.readString(program.call("calc", a, op, b));
  check(calc(12.5, 0n, 3.5), "16", "calc add");
  check(calc(12.5, 1n, 3.5), "9", "calc subtract");
  check(calc(7.0, 2n, 6.0), "42", "calc multiply");
  check(calc(7.0, 3n, 2.0), "3.5", "calc divide");
  check(calc(1.0, 3n, 0.0), "Cannot divide by zero", "calc divide by zero");
  check(calc(1.0, 9n, 2.0), "Unknown operation", "calc unknown op");
}

// compound interest
{
  const { program, lines } = load("interest");
  check(lines.length, 1, "interest main prints one line");
  const compound = (p, r, y) => program.readString(program.call("compound", p, r, y));
  check(compound(1000.0, 5.0, 10n), "Final amount: 1628.89\nInterest earned: 628.89", "interest 10 years");
  check(compound(0.0, 5.0, 10n), "Final amount: 0\nInterest earned: 0", "interest zero principal");
  check(compound(1000.0, 0.0, 5n), "Final amount: 1000\nInterest earned: 0", "interest zero rate");
  check(compound(-1.0, 5.0, 1n), "Principal must be zero or more.", "interest bad principal");
  check(compound(1000.0, 5.0, 101n), "Use 100 years or less.", "interest too many years");
}

// rock, paper, scissors
{
  const { program, lines } = load("rps");
  check(lines.length, 1, "rps main prints one line");
  const play = (p, seed) => program.readString(program.call("play", p, seed));
  check(play(0n, 2n), "You win! rock beats scissors.", "rps rock wins");
  check(play(1n, 0n), "You win! paper beats rock.", "rps paper wins");
  check(play(2n, 1n), "You win! scissors beats paper.", "rps scissors wins");
  check(play(0n, 1n), "Computer wins. paper beats rock.", "rps computer wins");
  check(play(0n, 3n), "Draw! Both chose rock.", "rps draw");
  check(play(9n, 0n), "Pick rock, paper or scissors.", "rps bad choice");
}

// guess the number
{
  const { program, lines } = load("guess");
  check(lines.length, 1, "guess main prints one line");
  const guess = (n) => program.readString(program.call("guess", n));
  check(guess(42n), "Correct! The secret number is 42.", "guess correct");
  check(guess(10n), "Too low. Try a bigger number.", "guess low");
  check(guess(90n), "Too high. Try a smaller number.", "guess high");
  check(guess(0n), "Enter a whole number from 1 to 100.", "guess out of range");
}

// text tool
{
  const { program, lines } = load("text");
  check(lines.length, 1, "text main prints one line");
  const describe = (s) => program.readString(program.call("describe", program.writeString(s)));
  check(describe("Velith"), "You said: Velith\nBytes: 6\nShout: Velith!!!", "text describe");
  check(describe("héllo"), "You said: héllo\nBytes: 6\nShout: héllo!!!", "text utf-8 bytes");
  check(describe(""), "Type some text first.", "text empty");
}

// collatz steps
{
  const { program, lines } = load("collatz");
  check(lines.length, 1, "collatz main prints one line");
  const collatz = (n) => program.readString(program.call("collatz", n));
  check(collatz(1n), "1 reaches 1 in 0 steps.", "collatz 1");
  check(collatz(6n), "6 reaches 1 in 8 steps.", "collatz 6");
  check(collatz(27n), "27 reaches 1 in 111 steps.", "collatz 27");
  check(collatz(0n), "Use a whole number from 1 or more.", "collatz below range");
  check(collatz(10000001n), "Use a number up to 10000000.", "collatz above range");
}

// square list
{
  const { program, lines } = load("stats");
  check(lines.length, 1, "stats main prints one line");
  const summarize = (n) => program.readString(program.call("summarize", n));
  check(summarize(5n), "Squares of 1..5: 1, 4, 9, 16, 25\nCount: 5\nSum: 55", "stats squares 5");
  check(summarize(1n), "Squares of 1..1: 1\nCount: 1\nSum: 1", "stats squares 1");
  check(summarize(12n), "Squares of 1..12: 1, 4, 9, 16, 25, 36, 49, 64, 81, 100, 121, 144\nCount: 12\nSum: 650", "stats squares 12");
  check(summarize(0n), "Use a whole number from 1 or more.", "stats below range");
  check(summarize(21n), "Use 20 or less.", "stats above range");
}

// shape match
{
  const { program, lines } = load("shapes");
  check(lines.length, 1, "shapes main prints one line");
  const describe = (kind, size) => program.readString(program.call("describe_shape", kind, size));
  check(describe(0n, 3n), "Circle r=3 area=28.2743338823081", "shapes circle");
  check(describe(1n, 3n), "Rectangle 3 x 6 area=18", "shapes rectangle");
  check(describe(2n, 4n), "Square side=4 area=16", "shapes square");
  check(describe(9n, 3n), "Pick circle, rectangle or square.", "shapes bad kind");
  check(describe(0n, 0n), "Use a size from 1 or more.", "shapes below range");
  check(describe(0n, 21n), "Use 20 or less.", "shapes above range");
}

// allocation loop
{
  const { program, lines } = load("alloc");
  check(lines.length, 1, "alloc main prints one line");
  const stress = (n) => program.readString(program.call("stress", n));
  check(stress(10n), "Allocated 10 strings and lists in a loop.\nTotal length: 110\nMemory is freed and reused.", "alloc 10");
  check(stress(1000n), "Allocated 1000 strings and lists in a loop.\nTotal length: 12890\nMemory is freed and reused.", "alloc 1000");
  check(stress(0n), "Use a whole number from 1 or more.", "alloc below range");
  check(stress(200001n), "Use 200000 or less.", "alloc above range");
}

// ledger report (multi-file demo: imports format.vel and mathx.vel)
{
  const { program, lines } = load("ledger");
  check(lines.length, 1, "ledger main prints one line");
  const report = (n) => program.readString(program.call("report", n));
  check(report(3n), "Ledger 1..3\n  1: odd\n  2: even\n  3: odd\nTotal: 6\nEnds on 3 (odd)", "ledger 3");
  check(report(4n), "Ledger 1..4\n  1: odd\n  2: even\n  3: odd\n  4: even\nTotal: 10\nEnds on 4 (even)", "ledger 4");
  check(report(0n), "Use a whole number from 1 or more.", "ledger below range");
  check(report(11n), "Use 10 or less.", "ledger above range");
}

// loader helpers
{
  const html = Velith.highlightVelith('fn calc(a: Float) -> String {\n    return "x" // note\n}');
  assert.ok(html.includes('class="c-kw"'), "highlighter marks keywords");
  assert.ok(html.includes('class="c-fn"'), "highlighter marks function names");
  assert.ok(html.includes('class="c-str"'), "highlighter marks strings");
  assert.ok(html.includes('class="c-cm"'), "highlighter marks comments");
  checks += 4;
  check(typeof Velith.boot, "function", "loader exposes boot");
}

// Each old demo URL is a redirect page to the new single-screen app.
const pages = ["calculator", "interest", "rps", "guess", "text", "collatz", "stats", "shapes", "alloc", "ledger"];
for (const name of pages) {
  const html = readFileSync(join(root, "docs", `${name}.html`), "utf8");
  assert.ok(html.includes("Built in Velith."), `${name}.html says it is built in Velith`);
  assert.ok(html.includes(`index.html#${name}`), `${name}.html redirects to index.html#${name}`);
  assert.ok(html.includes('http-equiv="refresh"'), `${name}.html has a meta refresh`);
  checks += 3;
}

// Single-screen app: rail, panels, all controls, sources and tokens.
const index = readFileSync(join(root, "docs", "index.html"), "utf8");
const css = readFileSync(join(root, "docs", "style.css"), "utf8");
const loader = readFileSync(join(root, "docs", "velith.js"), "utf8");

check((index.match(/class="panel/g) || []).length, 10, "index has 10 demo panels");
check((index.match(/data-demo="/g) || []).length, 20, "index has 10 rail buttons and 10 panels");
check((index.match(/data-form/g) || []).length, 10, "index has 10 demo forms");
check((index.match(/data-result/g) || []).length, 10, "index has 10 result outputs");
check((index.match(/data-reset/g) || []).length, 10, "index has 10 Reset buttons");
check((index.match(/data-copy/g) || []).length, 10, "index has 10 Copy buttons");
check((index.match(/data-wasm-meta/g) || []).length, 10, "index has 10 wasm meta slots");
check((index.match(/data-time/g) || []).length, 10, "index has 10 call time slots");
check((index.match(/data-output/g) || []).length, 10, "index has 10 program hint slots");
check((index.match(/data-source-text/g) || []).length, 10, "index has 10 source code blocks");
check((index.match(/data-result aria-live="polite">Run to see the output\.</g) || []).length, 10, "results start with no demo numbers");
check((index.match(/class="btn accent"/g) || []).length, 10, "each demo has one accent run button");

for (const name of pages) {
  assert.ok(index.includes(`data-demo="${name}"`), `rail/panel entry for ${name}`);
  assert.ok(index.includes(`data-wasm="demos/${name}.wasm"`), `panel loads demos/${name}.wasm`);
  assert.ok(index.includes(`data-source="demos/${name}.vel"`), `panel loads demos/${name}.vel`);
  assert.ok(index.includes(`demos/${name}.vel">${name}.vel source</a>`), `panel links the ${name}.vel source`);
  assert.ok(index.includes(`href="${name}.html">share this demo</a>`), `panel has a share link for ${name}`);
  assert.ok(index.includes(`class="n" aria-hidden="true">${String(pages.indexOf(name) + 1).padStart(2, "0")}</span>`), `rail numbers ${name}`);
  checks += 6;
  assert.ok(existsSync(join(root, "docs", "demos", `${name}.vel`)), `docs/demos/${name}.vel exists`);
  checks++;
}

// Accessible controls: every visible input and select has an id, a label, and an error slot link.
{
  const controls = [...index.matchAll(/<(input|select)\b[^>]*>/g)].map((m) => m[0]);
  let visible = 0;
  for (const tag of controls) {
    if (tag.includes('type="hidden"')) continue;
    visible++;
    const id = /id="([^"]+)"/.exec(tag);
    assert.ok(id, `control has id: ${tag}`);
    assert.ok(tag.includes("data-arg"), `control has data-arg: ${tag}`);
    assert.ok(tag.includes("data-type="), `control has data-type: ${tag}`);
    assert.ok(index.includes(`<label for="${id[1]}">`), `label for ${id[1]}`);
    checks += 4;
    if (tag.startsWith("<input")) {
      assert.ok(tag.includes(`aria-describedby="${id[1]}-err"`), `error link for ${id[1]}`);
      assert.ok(index.includes(`<span class="err" id="${id[1]}-err" data-err></span>`), `error slot for ${id[1]}`);
      checks += 2;
    }
  }
  check(visible, 15, "visible form controls count");
  assert.ok(index.includes('data-type="Seed"'), "rps has a hidden Seed argument");
  checks++;
  assert.ok(index.includes('type="hidden" data-arg data-type="Seed"'), "Seed input is hidden and typed");
  checks++;
  assert.ok(index.includes("data-fn=\"calc\"") && index.includes("data-fn=\"play\"") && index.includes("data-fn=\"collatz\""), "forms carry their Velith function names");
  checks++;
  assert.ok(index.includes('aria-label="Switch to light theme"'), "theme switch has an aria label");
  checks++;
  assert.ok(index.includes('class="skip" href="#main"'), "skip link exists");
  checks++;
  assert.ok(index.includes('M5.6 4.5h6.6L16 15.1 19.8 4.5h6.6L19.6 22.6h-7.2z'), "top bar carries the Velith mark");
  checks++;
  assert.ok(index.includes("Velith.boot()"), "index boots the loader");
  checks++;
  assert.ok(index.includes("velith-theme"), "index reads the saved theme");
  checks++;
  assert.ok(index.includes('href="design-system.html"'), "index links the design system");
  checks++;
}

// Design system tokens and controls live in one place.
for (const token of [
  "--serif:\"Instrument Serif\"",
  "--sans:\"Inter\"",
  "--mono:\"IBM Plex Mono\"",
  "--accent:#FF4B1F",
  "--on-accent:#0A0A0B",
  "--bg:#08080A",
  "[data-theme=\"light\"]",
  "--accent:#C43A10",
  "cubic-bezier(.16,1,.3,1)",
  "prefers-reduced-motion",
]) {
  assert.ok(css.includes(token), `style.css has design token ${token}`);
  checks++;
}
assert.ok(css.includes("min-height:44px"), "controls have 44px touch targets");
checks++;
assert.ok(css.includes("scrollbar-color") && css.includes("::-webkit-scrollbar"), "custom scrollbars exist");
checks++;

for (const msg of ["Use a number, for example ", "Use a whole number, for example ", "Fix the marked field, then run again."]) {
  assert.ok(loader.includes(msg), `loader has plain error text: ${msg}`);
  checks++;
}
assert.ok(loader.includes("localStorage.setItem(\"velith-theme\""), "loader saves the theme in localStorage");
checks++;
assert.ok(loader.includes("performance.now"), "loader measures real call time");
checks++;
assert.ok(loader.includes("fix the marked") === false, "no placeholder copy");
checks++;

// The design reference is in the repo and is the real design system.
const dsPath = join(root, "docs", "design-system.html");
assert.ok(existsSync(dsPath), "docs/design-system.html exists");
checks++;
const ds = readFileSync(dsPath, "utf8");
for (const needle of [
  "velith-tokens.css",
  "--accent:#FF4B1F",
  "Instrument Serif",
  "IBM Plex Mono",
  "A 4 px grid",
  "Say it straight.",
  "Scrollbars",
  "M5.6 4.5h6.6L16 15.1",
]) {
  assert.ok(ds.includes(needle), `design system contains ${needle}`);
  checks++;
}

console.log(`demo checks passed (${checks} assertions).`);
