import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { test } from "node:test";
import { example, runVelith, runVelithWasm } from "./helpers.ts";

// Every example program must print the same lines on the native C backend and the Wasm backend.
const names = readdirSync(new URL("../../examples/", import.meta.url))
  .filter((f) => f.endsWith(".vel"))
  .sort();

for (const name of names) {
  test(`diff: examples/${name} gives the same output on C and Wasm`, () => {
    const src = example(name);
    const native = runVelith(src, `examples/${name}`);
    assert.equal(native.status, 0, native.stderr);
    const wasm = runVelithWasm(src, `examples/${name}`);
    const expected = native.stdout.endsWith("\n") ? native.stdout.slice(0, -1).split("\n") : native.stdout.split("\n");
    assert.deepEqual(wasm.output, expected, `output differs for examples/${name}`);
    assert.ok(wasm.output.length > 0, `examples/${name} printed nothing`);
  });
}

test("diff: structs, match, lists and for loop agree on both backends", () => {
  const src = `enum Shape { Circle(Float), Rect(Float, Float), Empty }
struct Box { name: String, side: Int }
fn area(s: Shape) -> Float {
    return match s {
        Shape::Circle(r) => 3.141592653589793 * r * r,
        Shape::Rect(w, h) => w * h,
        Shape::Empty => 0.0,
    }
}
fn main() {
    let boxes = [Box { name: "a", side: 2 }, Box { name: "b", side: 3 }]
    for b in boxes {
        print(b.name)
        print(b.side * b.side)
    }
    let shapes = [Shape::Circle(2.0), Shape::Rect(2.0, 3.0), Shape::Empty]
    for s in shapes {
        print(area(s))
    }
    var xs: List<Int> = []
    var i = 0
    while i < 4 {
        push(xs, i)
        i = i + 1
    }
    for x in xs { print(x * x) }
}`;
  const native = runVelith(src);
  const wasm = runVelithWasm(src);
  assert.equal(native.status, 0, native.stderr);
  assert.equal(native.stdout, wasm.output.join("\n") + "\n");
});
