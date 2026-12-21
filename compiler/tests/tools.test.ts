// Tests for v0.8 developer tools: formatter, linter and test runner.

import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { CompileError } from "../src/diagnostics.ts";
import { formatSource } from "../src/formatter.ts";
import { lintSource } from "../src/linter.ts";
import { findTests, runTestFile } from "../src/test_runner.ts";

const CLI = fileURLToPath(new URL("../src/cli.ts", import.meta.url));
const ROOT = fileURLToPath(new URL("../../", import.meta.url));

function runCli(args: string[], cwd = ROOT): { status: number | null; stdout: string; stderr: string } {
  return spawnSync(process.execPath, [CLI, ...args], { encoding: "utf8", cwd });
}

function withTempDir<T>(fn: (dir: string) => T): T {
  const dir = mkdtempSync(join(tmpdir(), "velith-tools-"));
  try {
    return fn(dir);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

// ---------------------------------------------------------------------------
// Formatter
// ---------------------------------------------------------------------------

const FORMAT_SAMPLE = `// top comment
import format
import mathx as mx // import note

// struct docs
struct Point{x:Float,y:Float} // end point
enum Shape{Circle(Float),Rect(Float,Float),Empty}

/* block comment stays */
fn area(s:Shape)->Float{return match s{Shape::Circle(r)=>3.14159*r*r,Shape::Rect(w,h)=>w*h,Shape::Empty=>0.0}}

fn f(a:Int,b:String)->String{ // header comment
let x=a+1
if x>0{print("hi {b}")}else{print("no")}
fn inner(n:Int)->Int{return n*2}
// before return
return if x > 0 { "pos" } else { "neg" } // trailing return
}
`;

test("fmt: formats every construct and is idempotent", () => {
  const once = formatSource("sample.vel", FORMAT_SAMPLE);
  const twice = formatSource("sample.vel", once);
  assert.equal(twice, once);
  // Indentation, blocks, spacing and trailing commas.
  assert.match(once, /\n    let x = a \+ 1\n/);
  assert.match(once, /\n    if x > 0 \{\n        print\("hi \{b\}"\)\n    \} else \{\n        print\("no"\)\n    \}\n/);
  assert.match(once, /\n    fn inner\(n: Int\) -> Int \{\n        return n \* 2\n    \}\n/);
  assert.match(once, /\nstruct Point \{\n    x: Float,\n    y: Float,\n\} \/\/ end point\n/);
  assert.match(once, /\nenum Shape \{\n    Circle\(Float\),\n    Rect\(Float, Float\),\n    Empty,\n\}\n/);
  assert.match(once, /Shape::Circle\(r\) => 3\.14159 \* r \* r,\n/);
  assert.match(once, /\n    return if x > 0 \{ "pos" \} else \{ "neg" \} \/\/ trailing return\n/);
  // Imports stay at the top, one per line, no blank lines between them.
  assert.match(once, /^\/\/ top comment\nimport format\nimport mathx as mx \/\/ import note\n\n\/\/ struct docs\n/);
  // Comments survive with exact text.
  for (const c of ["// top comment", "// import note", "// struct docs", "// end point", "/* block comment stays */", "// header comment", "// before return", "// trailing return"]) {
    assert.ok(once.includes(c), `missing comment ${c}`);
  }
  // One blank line between top-level items (never two in a row).
  assert.ok(!once.includes("\n\n\n"));
});

test("fmt: comment text and trailing comment stay attached", () => {
  const src = `fn main() {\n    let x = 1 // keep me\n    // before y\n    let y = 2\n    print(x + y) // done\n}\n`;
  const out = formatSource("t.vel", src);
  assert.equal(out, src);
  assert.equal(formatSource("t.vel", out), out);
});

test("fmt: long containers wrap one item per line with trailing commas, binary chains wrap after operator", () => {
  const src = `fn main() {\n    let p = compute(alpha_value, beta_value, gamma_value, delta_value, epsilon_value, zeta_value, eta_value, theta_value)\n    let q = very_long_name_one + very_long_name_two + very_long_name_three + very_long_name_four + very_long_name_five + very_long_name_six\n    print(p)\n    print(q)\n}\n`;
  const out = formatSource("t.vel", src);
  assert.equal(formatSource("t.vel", out), out);
  const lines = out.split("\n");
  assert.ok(lines.some((l) => l === "    let p = compute("), "call should break after (");
  assert.ok(lines.some((l) => l === "        alpha_value,"), "each argument gets its own line and a trailing comma");
  assert.ok(lines.some((l) => l.trimEnd().endsWith(" +")), "binary chain should break after the operator");
  assert.ok(lines.includes("        very_long_name_six"), "continuation uses one extra indent level");
  for (const line of lines) {
    if (line.trimStart().startsWith("//")) continue;
    assert.ok(line.length <= 100, `line is longer than 100 columns: ${line.length} ${line}`);
  }
});

test("fmt: strings with escapes and interpolation survive", () => {
  const src = `fn main() {\n    print("tab\\there \\"quote\\" brace \\{x\\} newline\\n")\n}\n`;
  const out = formatSource("t.vel", src);
  assert.equal(formatSource("t.vel", out), out);
  assert.ok(out.includes(`"tab\\there \\"quote\\" brace \\{x\\} newline\\n"`));
});

test("fmt: every repo .vel file is already formatted and idempotent", () => {
  for (const dir of ["examples", "demos", "tests-project"]) {
    const full = join(ROOT, dir);
    for (const name of readdirSync(full).sort()) {
      if (!name.endsWith(".vel")) continue;
      const src = readFileSync(join(full, name), "utf8");
      const once = formatSource(join(dir, name), src);
      const twice = formatSource(join(dir, name), once);
      assert.equal(twice, once, `${dir}/${name} is not idempotent`);
      assert.equal(once, src, `${dir}/${name} is not formatted; run velith fmt`);
    }
  }
});

test("fmt --check lists changing files and exits 1, fmt writes, then --check exits 0", () => {
  withTempDir((dir) => {
    const file = join(dir, "messy.vel");
    const original = "fn main(){let x=1+2\nprint(x)}\n";
    writeFileSync(file, original, "utf8");
    const check1 = runCli(["fmt", "--check", file]);
    assert.equal(check1.status, 1);
    assert.match(check1.stdout, /would format .*messy\.vel/);
    assert.equal(readFileSync(file, "utf8"), original, "--check must not write");
    const fmt = runCli(["fmt", file]);
    assert.equal(fmt.status, 0);
    assert.match(fmt.stdout, /formatted .*messy\.vel/);
    const formatted = readFileSync(file, "utf8");
    assert.equal(formatted, "fn main() {\n    let x = 1 + 2\n    print(x)\n}\n");
    const check2 = runCli(["fmt", "--check", file]);
    assert.equal(check2.status, 0);
    assert.match(check2.stdout, /already formatted/);
  });
});

// ---------------------------------------------------------------------------
// Linter
// ---------------------------------------------------------------------------

function lint(src: string) {
  return lintSource("t.vel", src);
}

test("lint W0501 unused import, and used import is fine", () => {
  const unused = lint(`import format\nfn main() {\n    print("x")\n}\n`);
  const hit = unused.find((d) => d.code === "W0501");
  assert.ok(hit);
  assert.equal(hit.pos.line, 1);
  assert.equal(hit.pos.col, 8);
  assert.match(hit.message, /import `format` is never used/);

  const used = lint(`import format\nfn main() {\n    print(format::row(1))\n}\n`);
  assert.equal(used.filter((d) => d.code === "W0501").length, 0);
  assert.equal(used.length, 0);
});

test("lint W0502 unused local, used local is fine", () => {
  const diags = lint(`fn main() {\n    let unused = 1\n    let used = 2\n    print(used)\n}\n`);
  const hit = diags.find((d) => d.code === "W0502");
  assert.ok(hit);
  assert.equal(hit.pos.line, 2);
  assert.equal(hit.pos.col, 9);
  assert.match(hit.message, /local `unused` is never used/);
  assert.equal(diags.filter((d) => d.code === "W0502").length, 1);
});

test("lint W0503 unreachable code after return", () => {
  const diags = lint(`fn value() -> Int {\n    return 1\n    print("dead")\n}\nfn main() {\n    print(value())\n}\n`);
  const hit = diags.find((d) => d.code === "W0503");
  assert.ok(hit);
  assert.equal(hit.pos.line, 3);
  assert.equal(hit.pos.col, 5);
  assert.match(hit.message, /after `return`/);
});

test("lint W0504 shadowed name", () => {
  const diags = lint(`fn main() {\n    let x = 1\n    if true {\n        let x = 2\n        print(x)\n    }\n    print(x)\n}\n`);
  const hit = diags.find((d) => d.code === "W0504");
  assert.ok(hit);
  assert.equal(hit.pos.line, 4);
  assert.equal(hit.pos.col, 13);
  assert.match(hit.message, /name `x` is already declared/);
});

test("lint W0505 self comparison reports always true or always false", () => {
  const eq = lint(`fn main() {\n    let x = 1\n    if x == x {\n        print("same")\n    }\n}\n`);
  const hitEq = eq.find((d) => d.code === "W0505");
  assert.ok(hitEq);
  assert.equal(hitEq.pos.line, 3);
  assert.match(hitEq.message, /comparing `x` with itself is always true/);

  const ne = lint(`fn main() {\n    let x = 1\n    if x != x {\n        print("never")\n    }\n}\n`);
  const hitNe = ne.find((d) => d.code === "W0505");
  assert.ok(hitNe);
  assert.match(hitNe.message, /comparing `x` with itself is always false/);

  const fine = lint(`fn main() {\n    let x = 1\n    let y = 2\n    if x == y {\n        print("differ")\n    }\n}\n`);
  assert.equal(fine.filter((d) => d.code === "W0505").length, 0);
});

test("lint W0506 empty block", () => {
  const diags = lint(`fn main() {\n    if true {\n    }\n}\n`);
  const hit = diags.find((d) => d.code === "W0506");
  assert.ok(hit);
  assert.equal(hit.pos.line, 2);
  assert.match(hit.message, /block is empty/);
});

test("lint W0507 function never called, while main, tests and called helpers are fine", () => {
  const diags = lint(`fn unused_helper() -> Int {\n    return 1\n}\nfn used_helper() -> Int {\n    return 2\n}\nfn main() {\n    print(used_helper())\n}\n`);
  const hits = diags.filter((d) => d.code === "W0507");
  assert.equal(hits.length, 1);
  assert.equal(hits[0]!.pos.line, 1);
  assert.equal(hits[0]!.pos.col, 4);
  assert.match(hits[0]!.message, /function `unused_helper` is never called/);

  const testFile = lint(`#[test]\nfn test_only() {\n    assert(true)\n}\n`);
  assert.equal(testFile.filter((d) => d.code === "W0507").length, 0);
  assert.equal(testFile.length, 0);
});

test("lint --deny turns warnings into errors and exits 1; warnings exit 0", () => {
  withTempDir((dir) => {
    const file = join(dir, "warn.vel");
    writeFileSync(file, "fn helper() -> Int {\n    return 1\n}\n\nfn main() {\n    print(\"hi\")\n}\n", "utf8");
    const plain = runCli(["lint", file]);
    assert.equal(plain.status, 0);
    assert.match(plain.stdout, /warning\[W0507\]: function `helper` is never called/);
    assert.match(plain.stdout, /--> .*warn\.vel:1:4/);
    assert.match(plain.stdout, /\^/);
    assert.match(plain.stdout, /1 warning\(s\)/);

    const denied = runCli(["lint", "--deny", file]);
    assert.equal(denied.status, 1);
    assert.match(denied.stdout, /error\[W0507\]: function `helper` is never called/);
    assert.match(denied.stdout, /lint failed: 1 warning\(s\) treated as errors/);
  });
});

test("lint clean file exits 0", () => {
  withTempDir((dir) => {
    const file = join(dir, "clean.vel");
    writeFileSync(file, "fn main() {\n    print(\"clean\")\n}\n", "utf8");
    const r = runCli(["lint", file]);
    assert.equal(r.status, 0);
    assert.match(r.stdout, /lint passed \(1 file\(s\)\)/);
  });
});

// ---------------------------------------------------------------------------
// Test runner
// ---------------------------------------------------------------------------

const PROJECT = join(ROOT, "tests-project");
const PROJECT_TEST = join(PROJECT, "math_test.vel");

test("test runner: finds #[test] functions and rejects bad signatures", () => {
  const src = readFileSync(PROJECT_TEST, "utf8");
  const found = findTests(PROJECT_TEST, src);
  assert.deepEqual(
    found.map((t) => t.name),
    ["test_add", "test_square", "test_is_even", "test_negative_numbers"],
  );

  assert.throws(
    () => findTests("bad.vel", "#[test]\nfn bad(a: Int) {\n    assert(true)\n}\n"),
    (e: unknown) => e instanceof CompileError && e.diag.code === "E0202",
  );
  assert.throws(
    () => findTests("bad.vel", "#[test]\nfn bad() -> Int {\n    return 1\n}\n"),
    (e: unknown) => e instanceof CompileError && e.diag.code === "E0202",
  );
});

test("test runner: example project passes on both back ends", () => {
  const src = readFileSync(PROJECT_TEST, "utf8");
  const results = runTestFile(PROJECT_TEST, src);
  assert.equal(results.length, 4);
  for (const r of results) {
    assert.equal(r.passed, true, `${r.name}: native=${r.nativeError} wasm=${r.wasmError}`);
    assert.equal(r.nativeError, null);
    assert.equal(r.wasmError, null);
  }
});

test("test runner: filter picks matching tests only", () => {
  const src = readFileSync(PROJECT_TEST, "utf8");
  const results = runTestFile(PROJECT_TEST, src, "square");
  assert.deepEqual(results.map((r) => r.name), ["test_square"]);
  assert.equal(results[0]!.passed, true);
});

test("test runner: failing assert shows message and line on both back ends", () => {
  withTempDir((dir) => {
    const file = join(dir, "mixed_test.vel");
    const src = `#[test]\nfn test_bad_math() {\n    let x = 2 + 2\n    assert(x == 5, "x must be 5")\n}\n\n#[test]\nfn test_good() {\n    assert(1 + 1 == 2, "one plus one")\n}\n`;
    writeFileSync(file, src, "utf8");
    const results = runTestFile(file, src);
    assert.equal(results.length, 2);
    const bad = results.find((r) => r.name === "test_bad_math")!;
    const good = results.find((r) => r.name === "test_good")!;
    assert.equal(bad.passed, false);
    assert.equal(bad.line, 2);
    assert.equal(bad.nativeError, "runtime error: assertion failed at line 4: x must be 5");
    assert.equal(bad.wasmError, "runtime error: assertion failed at line 4: x must be 5");
    assert.equal(good.passed, true);

    const filtered = runTestFile(file, src, "good");
    assert.deepEqual(filtered.map((r) => r.name), ["test_good"]);
  });
});

test("test CLI: pass, filter and fail output with exit codes", () => {
  const pass = runCli(["test", PROJECT]);
  assert.equal(pass.status, 0, pass.stderr);
  assert.match(pass.stdout, /PASS test_add \(native \+ wasm\)/);
  assert.match(pass.stdout, /tests: 4 passed, 0 failed \(4 total\)/);

  const filtered = runCli(["test", "--filter", "is_even", PROJECT]);
  assert.equal(filtered.status, 0);
  assert.match(filtered.stdout, /PASS test_is_even \(native \+ wasm\)/);
  assert.match(filtered.stdout, /tests: 1 passed, 0 failed \(1 total\)/);
  assert.ok(!filtered.stdout.includes("test_add"));

  withTempDir((dir) => {
    const file = join(dir, "bad_test.vel");
    writeFileSync(file, `#[test]\nfn test_bad_math() {\n    let x = 2 + 2\n    assert(x == 5, "x must be 5")\n}\n\n#[test]\nfn test_good() {\n    assert(1 + 1 == 2, "one plus one")\n}\n`, "utf8");
    const fail = runCli(["test", dir]);
    assert.equal(fail.status, 1);
    assert.match(fail.stdout, /FAIL test_bad_math/);
    assert.match(fail.stdout, /native: runtime error: assertion failed at line 4: x must be 5/);
    assert.match(fail.stdout, /wasm: runtime error: assertion failed at line 4: x must be 5/);
    assert.match(fail.stdout, /PASS test_good \(native \+ wasm\)/);
    assert.match(fail.stdout, /tests: 1 passed, 1 failed \(2 total\)/);
  });
});
