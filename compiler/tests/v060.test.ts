import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { buildWasm, compileSource } from "../src/driver.ts";
import { errorCode, runVelith, runVelithWasm, wasmErrorCode } from "./helpers.ts";

function withFiles(files: Record<string, string>, fn: (dir: string) => void): void {
  const dir = mkdtempSync(join(tmpdir(), "velith-mod-"));
  try {
    for (const [name, content] of Object.entries(files)) writeFileSync(join(dir, name), content, "utf8");
    fn(dir);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

function assertBoth(source: string, expected: string, name = "test.vel"): void {
  const native = runVelith(source, name);
  assert.equal(native.status, 0);
  assert.equal(native.stdout, expected);
  const wasm = runVelithWasm(source, name);
  assert.deepEqual(wasm.output, expected.trimEnd().split("\n"));
}

test("v0.6 modules: multi-file program with alias, struct, enum and match on both back ends", () => {
  withFiles(
    {
      "math.vel": `struct Point { x: Int, y: Int }
enum Shape { Circle(Int), Rect(Int, Int) }

fn add(a: Int, b: Int) -> Int {
  return a + b
}

fn area(s: Shape) -> Int {
  return match s {
    Shape::Circle(r) => 3 * r * r,
    Shape::Rect(w, h) => w * h,
  }
}

fn main() {
  print("imported module main must not run")
}
`,
      "util.vel": `fn origin() -> Int {
  return 0
}
`,
      "app.vel": `import math
import math as m
import util

fn main() {
  let p = m::Point { x: 3, y: 4 }
  let c = math::Shape::Circle(2)
  let r = math::Shape::Rect(3, 5)
  let total = math::add(p.x, p.y) + m::area(c) + m::area(r) + util::origin()
  print("{total}")
}
`,
    },
    (dir) => {
      const root = join(dir, "app.vel");
      const source = "import math\nimport math as m\nimport util\n\nfn main() {\n  let p = m::Point { x: 3, y: 4 }\n  let c = math::Shape::Circle(2)\n  let r = math::Shape::Rect(3, 5)\n  let total = math::add(p.x, p.y) + m::area(c) + m::area(r) + util::origin()\n  print(\"{total}\")\n}\n";
      const native = runVelith(source, root);
      assert.equal(native.status, 0);
      assert.equal(native.stdout, "34\n");
      const wasm = runVelithWasm(source, root);
      assert.deepEqual(wasm.output, ["34"]);
    },
  );
});

test("v0.6 modules: circular import gives E0406 with the cycle path", () => {
  withFiles(
    {
      "a.vel": "import b\nfn fa() -> Int { return 1 }\n",
      "b.vel": "import a\nfn fb() -> Int { return 2 }\n",
      "root.vel": "import a\nfn main() { print(a::fa()) }\n",
    },
    (dir) => {
      const root = join(dir, "root.vel");
      const source = "import a\nfn main() { print(a::fa()) }\n";
      assert.equal(errorCode(source, root), "E0406");
      assert.equal(wasmErrorCode(source, root), "E0406");
      let message = "";
      try {
        compileSource(root, source);
      } catch (e) {
        message = String((e as Error).message);
      }
      assert.match(message, /circular import: a\.vel -> b\.vel -> a\.vel/);
    },
  );
});

test("v0.6 modules: missing module, missing export and duplicate alias give E0406", () => {
  withFiles(
    {
      "lib.vel": "fn one() -> Int { return 1 }\n",
      "root.vel": "import lib\nfn main() { print(lib::one()) }\n",
    },
    (dir) => {
      const root = join(dir, "root.vel");
      assert.equal(errorCode("import nope\nfn main() {}\n", root), "E0406");
      assert.equal(wasmErrorCode("import lib\nfn main() { print(lib::missing()) }\n", root), "E0406");
      assert.equal(errorCode("import lib\nimport lib\nfn main() {}\n", root), "E0406");
      assert.equal(errorCode("import lib as l\nimport util as l\nfn main() {}\n", root), "E0406");
    },
  );
});

test("v0.6 modules: imported helper functions are not Wasm exports and imported main is ignored", () => {
  withFiles(
    {
      "lib.vel": "fn bump(x: Int) -> Int { return x + 1 }\nfn main() { print(\"bad\") }\n",
      "root.vel": "import lib\nfn main() { print(lib::bump(41)) }\n",
    },
    (dir) => {
      const root = join(dir, "root.vel");
      const source = "import lib\nfn main() { print(lib::bump(41)) }\n";
      const native = runVelith(source, root);
      assert.equal(native.stdout, "42\n");
      const bytes = buildWasm(root, source);
      const mod = new WebAssembly.Module(bytes as unknown as BufferSource);
      const exports = WebAssembly.Module.exports(mod).map((e) => e.name);
      assert.ok(exports.includes("main"));
      assert.ok(!exports.some((n) => n.startsWith("__mod")));
      const wasm = runVelithWasm(source, root);
      assert.deepEqual(wasm.output, ["42"]);
    },
  );
});

test("v0.6 if expression: chooses both branches and type-checks on both back ends", () => {
  const source = `fn pick(a: Int) -> String {
  return if a > 0 { "positive" } else { "zero or less" }
}

fn main() {
  let a = 5
  let b = 0
  let x = if a > 0 { 1 } else { 2 }
  let y = if b > 0 { 1 } else { 2 }
  let z = if a > 0 { 10 } else if b > 0 { 20 } else { 30 }
  print("{x} {y} {z}")
  print(pick(a))
  print(pick(b))
}
`;
  assertBoth(source, "1 2 10\npositive\nzero or less\n");
});

test("v0.6 if expression errors: missing else and mismatched branch types", () => {
  assert.equal(errorCode("fn main() {\n  let x = if true { 1 }\n  print(x)\n}\n"), "E0202");
  assert.equal(wasmErrorCode("fn main() {\n  let x = if true { 1 }\n  print(x)\n}\n"), "E0202");
  const bad = "fn main() {\n  let x = if true { 1 } else { \"two\" }\n  print(x)\n}\n";
  assert.equal(errorCode(bad), "E0301");
  assert.equal(wasmErrorCode(bad), "E0301");
  const cond = "fn main() {\n  let x = if 1 { 2 } else { 3 }\n  print(x)\n}\n";
  assert.equal(errorCode(cond), "E0301");
});

test("v0.6 nested functions: no captures, self and sibling calls work on both back ends", () => {
  const source = `fn main() {
  fn gcd(a: Int, b: Int) -> Int {
    return if b == 0 { a } else { gcd(b, a % b) }
  }
  fn twice(x: Int) -> Int {
    return x * 2
  }
  fn combined(x: Int) -> Int {
    return twice(x) + 1
  }
  let a = 84
  let b = 36
  print("{gcd(a, b)} {twice(7)} {combined(10)}")
}
`;
  assertBoth(source, "12 14 21\n");
});

test("v0.6/v0.11 nested functions: captures are read-only by value, E0318 on write", () => {
  const local = `fn main() {
  let x = 1
  fn inner() -> Int { return x }
  print(inner())
}
`;
  assertBoth(local, "1\n");
  const param = `fn outer(n: Int) -> Int {
  fn inner() -> Int { return n }
  return inner()
}
fn main() { print(outer(4)) }
`;
  assertBoth(param, "4\n");
  const mutate = `fn main() {
  let x = 1
  fn inner() { x = 2 }
  inner()
  print(x)
}
`;
  assert.equal(errorCode(mutate), "E0318");
  assert.equal(wasmErrorCode(mutate), "E0318");
  const shared = `fn main() {
  var x = 1
  fn inner() { x = 2 }
  inner()
  print(x)
}
`;
  assertBoth(shared, "2\n");
});

test("v0.6 string interpolation: values, expressions and escaped braces on both back ends", () => {
  const source = `fn main() {
  let x = 7
  let f = 1.5
  let b = true
  let s = "ok"
  let n = x + 3
  print("total: {x}")
  print("mixed {x} {f} {b} {s} {n}")
  print("expr: {x * 2 + 1} {if b { 10 } else { 20 }}")
  print("braces: \\{x\\} and \\{\\} and {x}")
}
`;
  assertBoth(source, "total: 7\nmixed 7 1.5 true ok 10\nexpr: 15 10\nbraces: {x} and {} and 7\n");
});

test("v0.6 string interpolation errors: empty, unclosed and bad type", () => {
  assert.equal(errorCode('fn main() { print("{}") }\n'), "E0203");
  assert.equal(wasmErrorCode('fn main() { print("{}") }\n'), "E0203");
  assert.equal(errorCode('fn main() { print("a {x") }\n'), "E0202");
  const bad = "struct P { x: Int }\nfn main() {\n  let p = P { x: 1 }\n  print(\"{p}\")\n}\n";
  assert.equal(errorCode(bad), "E0324");
  assert.equal(wasmErrorCode(bad), "E0324");
  const list = "fn main() {\n  let xs = [1, 2]\n  print(\"{xs}\")\n}\n";
  assert.equal(errorCode(list), "E0324");
});

test("v0.6 features together: modules, nested functions, if expression and interpolation differ correctly", () => {
  withFiles(
    {
      "words.vel": `fn label(n: Int) -> String {
  return if n % 2 == 0 { "even" } else { "odd" }
}
`,
      "root.vel": `import words as w

fn main() {
  fn describe(n: Int) -> String {
    return "n={n} is {w::label(n)}"
  }
  var i = 0
  while i < 4 {
    print(describe(i))
    i = i + 1
  }
}
`,
    },
    (dir) => {
      const root = join(dir, "root.vel");
      const source = "import words as w\n\nfn main() {\n  fn describe(n: Int) -> String {\n    return \"n={n} is {w::label(n)}\"\n  }\n  var i = 0\n  while i < 4 {\n    print(describe(i))\n    i = i + 1\n  }\n}\n";
      assertBoth(source, "n=0 is even\nn=1 is odd\nn=2 is even\nn=3 is odd\n", root);
    },
  );
});
