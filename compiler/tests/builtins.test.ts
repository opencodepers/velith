import assert from "node:assert/strict";
import { test } from "node:test";
import { errorCode, example, runVelith, runVelithWasm, wasmErrorCode } from "./helpers.ts";

test("builtins: len on String counts bytes", () => {
  const r = runVelith(`fn main() {
    print(len("hello"))
    print(len(""))
    print(len("héllo"))
    print(len("a\\nb"))
}`);
  assert.equal(r.status, 0, r.stderr);
  // "héllo" is 6 bytes in UTF-8 (é is two bytes).
  assert.equal(r.stdout, "5\n0\n6\n3\n");
});

test("builtins: str formats Int, Float, Bool and String like print", () => {
  const r = runVelith(`fn main() {
    print(str(42))
    print(str(-7))
    print(str(1.5))
    print(str(1.0))
    print(str(true))
    print(str(false))
    print(str("already"))
    print(len(str(12345)))
}`);
  assert.equal(r.status, 0, r.stderr);
  assert.equal(r.stdout, "42\n-7\n1.5\n1\ntrue\nfalse\nalready\n5\n");
});

test("builtins: int and float conversions", () => {
  const r = runVelith(`fn main() {
    print(int(3.9))
    print(int(-3.9))
    print(int(2.0))
    print(int("42"))
    print(int(" -17 "))
    print(int("+5"))
    print(float(3))
    print(float(2) + 0.5)
    print(float("2.5"))
    print(float("-1e2"))
    print(float(" 0.25 "))
    print(float("1.5") * 2.0)
}`);
  assert.equal(r.status, 0, r.stderr);
  assert.equal(r.stdout, "3\n-3\n2\n42\n-17\n5\n3\n2.5\n2.5\n-100\n0.25\n3\n");
});

test("builtins: int and float failures stop the program", () => {
  const bad = [
    [`int("abc")`, /cannot convert "abc" to Int/],
    [`int("12x")`, /cannot convert "12x" to Int/],
    [`int("")`, /cannot convert "" to Int/],
    [`int(" ")`, /cannot convert " " to Int/],
    [`int("99999999999999999999")`, /cannot convert .* to Int/],
    [`int(1.0e30)`, /Float value is out of the Int range/],
    [`int(0.0 / 0.0)`, /Float value is out of the Int range/],
    [`float("bad")`, /cannot convert "bad" to Float/],
    [`float("1.5x")`, /cannot convert "1.5x" to Float/],
    [`float("")`, /cannot convert "" to Float/],
  ] as [string, RegExp][];
  for (const [expr, pattern] of bad) {
    const r = runVelith(`fn main() { print(${expr}) }`);
    assert.equal(r.status, 1, `expected failure for ${expr}`);
    assert.match(r.stderr, pattern, `wrong message for ${expr}`);
  }
});

test("builtins: assert passes and fails", () => {
  const ok = runVelith(`fn main() {
    assert(1 < 2)
    assert(true)
    print("after")
}`);
  assert.equal(ok.status, 0, ok.stderr);
  assert.equal(ok.stdout, "after\n");
  const bad = runVelith(`fn main() {
    print("before")
    assert(1 > 2)
    print("after")
}`);
  assert.equal(bad.status, 1);
  assert.equal(bad.stdout, "before\n");
  assert.match(bad.stderr, /runtime error: assertion failed/);
});

test("builtins: example builtins.vel", () => {
  const r = runVelith(example("builtins.vel"), "examples/builtins.vel");
  assert.equal(r.status, 0, r.stderr);
  assert.ok(r.stdout.length > 0);
});

test("builtins: error codes", () => {
  const cases: [string, string][] = [
    [`fn main() { print(len(1)) }`, "E0324"],
    [`fn main() { print(len(true)) }`, "E0324"],
    [`fn main() { print(len()) }`, "E0303"],
    [`fn main() { print(len("a", "b")) }`, "E0303"],
    [`fn main() { print(int(1)) }`, "E0324"],
    [`fn main() { print(int(true)) }`, "E0324"],
    [`fn main() { print(float(1.5)) }`, "E0324"],
    [`fn main() { print(float(true)) }`, "E0324"],
    [`fn main() { print(str()) }`, "E0303"],
    [`fn main() { print(str(1, 2)) }`, "E0303"],
    [`fn main() { assert(1) }`, "E0301"],
    [`fn main() { assert() }`, "E0303"],
    [`fn len(x: Int) { }\nfn main() { }`, "E0316"],
    [`fn main() { let str = 1 }`, "E0316"],
    [`fn main() { let x = int }`, "E0304"],
    [`struct S { x: Int }\nfn main() { print(str(S { x: 1 })) }`, "E0324"],
    [`struct S { x: Int }\nfn main() { print(len(S { x: 1 })) }`, "E0324"],
    [`fn main() { let s = int("42"); print(s + 1) }`, ""],
    [`fn main() { let x: Float = float(3); print(x / 2.0) }`, ""],
  ];
  for (const [src, code] of cases) {
    if (code === "") {
      assert.doesNotThrow(() => runVelith(src), `expected ok: ${src}`);
      continue;
    }
    assert.equal(errorCode(src), code, `wrong code for: ${src}`);
  }
});

test("builtins: Wasm supports int(Float), float(Int) and assert(Bool)", () => {
  const r = runVelithWasm(`fn main() {
    print(int(3.9))
    print(int(-3.9))
    print(float(3))
    print(float(2) + 0.5)
    assert(1 < 2)
    assert(true)
}`);
  assert.deepEqual(r.output, ["3", "-3", "3", "2.5"]);
  assert.throws(() => runVelithWasm("fn main() { assert(1 > 2); print(1) }"), /unreachable|RuntimeError/);
  assert.throws(() => runVelithWasm("fn main() { print(int(1.0e30)) }"), /unreachable|RuntimeError/);
  assert.throws(() => runVelithWasm("fn main() { print(int(0.0 / 0.0)) }"), /unreachable|RuntimeError/);
  assert.equal(wasmErrorCode('fn main() { print(len("abc")) }'), "E0401");
  assert.equal(wasmErrorCode('fn main() { print(str(1)) }'), "E0401");
  assert.equal(wasmErrorCode('fn main() { print(int("42")) }'), "E0401");
  assert.equal(wasmErrorCode('fn main() { print(float("1.5")) }'), "E0401");
});
