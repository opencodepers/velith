#!/usr/bin/env node
// Check the built demo modules with the same loader the pages use.
// Run from the repository root after scripts/build_demos.mjs: node scripts/check_demos.mjs

import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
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

// The demo pages exist and load the right module.
const pages = ["calculator", "interest", "rps", "guess", "text"];
for (const name of pages) {
  const html = readFileSync(join(root, "docs", `${name}.html`), "utf8");
  assert.ok(html.includes("Built in Velith."), `${name}.html says it is built in Velith`);
  assert.ok(html.includes(`demos/${name}.wasm`), `${name}.html loads its wasm`);
  assert.ok(html.includes(`demos/${name}.vel`), `${name}.html links to its .vel source`);
  checks += 3;
}
const index = readFileSync(join(root, "docs", "index.html"), "utf8");
for (const name of pages) {
  assert.ok(index.includes(`${name}.html`), `index.html links to ${name}.html`);
  checks++;
}

console.log(`demo checks passed (${checks} assertions).`);
