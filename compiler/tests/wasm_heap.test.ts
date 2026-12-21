import assert from "node:assert/strict";
import { test } from "node:test";
import { buildWasm, instantiateWasm } from "../src/driver.ts";
import { runVelith, runVelithWasm } from "./helpers.ts";

test("wasm: list growth, iteration, passing and returning lists", () => {
  const r = runVelithWasm(`fn squares(n: Int) -> List<Int> {
    let out: List<Int> = []
    var i = 1
    while i <= n {
        push(out, i * i)
        i = i + 1
    }
    return out
}
fn sum(items: List<Int>) -> Int {
    var total = 0
    for item in items {
        total = total + item
    }
    return total
}
fn main() {
    let xs = squares(5)
    print(len(xs))
    print(xs[0])
    print(xs[4])
    print(sum(xs))
    push(xs, 36)
    print(len(xs))
    print(sum(xs))
    var empty: List<String> = []
    push(empty, "a")
    push(empty, "b")
    for s in empty { print(s) }
    let copy = xs
    push(copy, 0)
    print(len(xs))
}`);
  assert.deepEqual(r.output, ["5", "1", "25", "55", "6", "91", "a", "b", "7"]);
});

test("wasm: for loop with break and continue matches the native backend", () => {
  const src = `fn main() {
    let xs = [3, 1, 4, 1, 5, 9]
    var total = 0
    for x in xs {
        if x == 1 { continue }
        if x == 9 { break }
        total = total + x
    }
    print(total)
    var i = 0
    while i < 3 {
        i = i + 1
        for y in [1, 2, 3] {
            if y == 2 { continue }
            print(i * 10 + y)
        }
    }
}`;
  const wasm = runVelithWasm(src);
  const native = runVelith(src);
  assert.deepEqual(wasm.output, ["12", "11", "13", "21", "23", "31", "33"]);
  assert.equal(native.stdout, wasm.output.join("\n") + "\n");
});

test("wasm: structs and enums with lists, nested fields and string updates", () => {
  const r = runVelithWasm(`struct Node { value: String, children: List<Node> }
enum Outcome { Good(Int), Bad(String), Nothing }
struct Holder { name: String, result: Outcome }
fn describe(r: Outcome) -> String {
    return match r {
        Outcome::Good(n) => "ok " + str(n),
        Outcome::Bad(msg) => "err " + msg,
        Outcome::Nothing => "nothing",
    }
}
fn main() {
    let leaf = Node { value: "leaf", children: [] }
    let root = Node { value: "root", children: [leaf] }
    print(root.children[0].value)
    var h = Holder { name: "first", result: Outcome::Good(1) }
    print(h.name)
    print(describe(h.result))
    h.name = "second"
    h.result = Outcome::Bad("bad")
    print(h.name)
    print(describe(h.result))
    h.result = Outcome::Nothing
    print(describe(h.result))
    let names = ["a", "b"]
    h.name = names[1]
    print(h.name)
    print(describe(h.result))
}`);
  assert.deepEqual(r.output, ["leaf", "first", "ok 1", "second", "err bad", "nothing", "b", "nothing"]);
});

test("wasm: allocating strings and lists in a loop reuses memory", () => {
  const src = `fn work(n: Int) -> Int {
    var i = 0
    var total = 0
    while i < n {
        let s = str(i) + "-some-longer-text-for-the-heap"
        let xs = [i, i + 1, i + 2, i + 3, i + 4, i + 5]
        push(xs, i)
        let more: List<String> = []
        push(more, s)
        push(more, "tail")
        total = total + len(s) + len(xs) + len(more[0])
        i = i + 1
    }
    return total
}
fn main() { print(work(10)) }`;
  const bytes = buildWasm("heap.vel", src);
  const out: string[] = [];
  const p = instantiateWasm(bytes, (_kind, text) => out.push(text));
  const work = p.instance.exports.work as (n: bigint) => bigint;
  const memory = p.instance.exports.memory as WebAssembly.Memory;
  const first = work(1000n);
  const warm = memory.buffer.byteLength;
  for (let k = 0; k < 5; k++) work(20000n);
  const after = memory.buffer.byteLength;
  assert.equal(after, warm, `memory grew from ${warm} to ${after} bytes over 100000 loop iterations`);
  assert.equal(work(1000n), first);
  assert.ok(after <= 1024 * 1024, `heap should stay small, got ${after} bytes`);
});
