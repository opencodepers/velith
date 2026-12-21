import assert from "node:assert/strict";
import { test } from "node:test";
import { errorCode, example, runVelith, runVelithWasm } from "./helpers.ts";

test("lists: literal, index, len, push, loop", () => {
  const r = runVelith(`fn sum(xs: List<Int>) -> Int {
    var total = 0
    var i = 0
    while i < len(xs) {
        total = total + xs[i]
        i = i + 1
    }
    return total
}

fn main() {
    let xs = [1, 2, 3]
    print(len(xs))
    print(xs[0])
    print(xs[2])
    push(xs, 4)
    print(len(xs))
    print(sum(xs))
    var ys: List<Float> = [1, 2.5]
    push(ys, 3)
    print(ys[2])
    print(len(ys))
    let empty: List<String> = []
    print(len(empty))
    push(empty, "hi")
    print(empty[0])
}`);
  assert.equal(r.status, 0, r.stderr);
  assert.equal(r.stdout, "3\n1\n3\n4\n10\n3\n3\n0\nhi\n");
});

test("lists: shared handle on copy, list of structs, nested lists", () => {
  const r = runVelith(`struct Point { x: Int, y: Int }

fn main() {
    let a = [1, 2]
    let b = a
    push(b, 3)
    print(len(a))
    print(a[2])
    let pts = [Point { x: 1, y: 2 }, Point { x: 3, y: 4 }]
    print(pts[1].x)
    push(pts, Point { x: 5, y: 6 })
    print(len(pts))
    print(pts[2].y)
    let m = [[1, 2], [3, 4, 5]]
    print(len(m))
    print(len(m[1]))
    print(m[1][2])
}`);
  assert.equal(r.status, 0, r.stderr);
  assert.equal(r.stdout, "3\n3\n3\n3\n6\n2\n3\n5\n");
});

test("lists: bounds errors stop the program", () => {
  const r1 = runVelith("fn main() { let xs = [1, 2]; print(xs[5]) }");
  assert.equal(r1.status, 1);
  assert.match(r1.stderr, /list index 5 is out of range \(length 2\)/);
  const r2 = runVelith("fn main() { let xs = [1, 2]; print(xs[-1]) }");
  assert.equal(r2.status, 1);
  assert.match(r2.stderr, /list index -1 is out of range/);
  const r3 = runVelith("fn main() { let xs: List<Int> = []; print(xs[0]) }");
  assert.equal(r3.status, 1);
});

test("lists: closure over index expression and annotation coercion", () => {
  const r = runVelith(`fn main() {
    let xs: List<Float> = [1, 2, 3]
    let i: Int = 1
    print(xs[i + 1])
    print(xs[i] + 0.5)
}`);
  assert.equal(r.status, 0, r.stderr);
  assert.equal(r.stdout, "3\n2.5\n");
});

test("generics: generic functions, inferred type arguments and monomorphization", () => {
  const r = runVelith(`fn first<T>(xs: List<T>) -> T {
    return xs[0]
}

fn second<T>(xs: List<T>) -> T {
    return xs[1]
}

fn id<T>(x: T) -> T {
    return x
}

fn head_or<T>(xs: List<T>, fallback: T) -> T {
    if len(xs) == 0 {
        return fallback
    }
    return xs[0]
}

fn last<T>(xs: List<T>) -> T {
    return xs[len(xs) - 1]
}

fn first_of_first<U>(xss: List<List<U>>) -> U {
    return first(xss[0])
}

fn duplicate_first<T>(xs: List<T>) {
    if len(xs) > 0 {
        push(xs, xs[0])
    }
}

struct Point { x: Int, y: Int }

fn main() {
    let xs = [1, 2, 3]
    print(first(xs))
    print(second(xs))
    print(first(["a", "b"]))
    let fs = [1.5, 2.5, 3.5]
    print(first(fs))
    print(id(7))
    print(id("text"))
    print(id(2.5))
    print(id(true))
    let empty: List<Int> = []
    print(head_or(empty, 99))
    print(head_or(xs, 99))
    print(last([10, 20, 30]))
    let pts = [Point { x: 1, y: 2 }, Point { x: 3, y: 4 }]
    print(first(pts).y)
    let m = [[1, 2], [3, 4]]
    print(first_of_first(m))
    duplicate_first(xs)
    print(len(xs))
    print(xs[3])
}`);
  assert.equal(r.status, 0, r.stderr);
  assert.equal(r.stdout, "1\n2\na\n1.5\n7\ntext\n2.5\ntrue\n99\n1\n30\n2\n1\n4\n1\n");
});

test("generics: inferred return type and two type parameters", () => {
  const r = runVelith(`fn first_plain<T>(xs: List<T>) {
    return xs[0]
}

fn second_of<T>(xs: List<T>, fallback: T) -> T {
    if len(xs) < 2 {
        return fallback
    }
    return xs[1]
}

fn main() {
    print(first_plain([9, 8]))
    print(first_plain(["x"]))
    print(second_of([1], 0))
    print(second_of([1, 2], 0))
}`);
  assert.equal(r.status, 0, r.stderr);
  assert.equal(r.stdout, "9\nx\n0\n2\n");
});

test("lists: example lists.vel", () => {
  const r = runVelith(example("lists.vel"), "examples/lists.vel");
  assert.equal(r.status, 0, r.stderr);
  assert.ok(r.stdout.length > 0);
});

test("lists and generics: error codes", () => {
  const cases: [string, string][] = [
    [`fn main() { let xs = [] }`, "E0323"],
    [`fn main() { let xs: List<Int> = [1, "a"] }`, "E0301"],
    [`fn main() { let xs = [1, 2.5] }\n`, ""],
    [`fn main() { let m = [[1], [2.5]]; print(m[1][0]) }`, ""],
    [`fn main() { let xs = [1, true] }`, "E0301"],
    [`fn main() { let xs = [1, 2]; print(xs["a"]) }`, "E0301"],
    [`fn main() { let n = 1; print(n[0]) }`, "E0323"],
    [`fn main() { print("abc"[0]) }`, "E0323"],
    [`fn main() { let xs = [1]; print(xs == xs) }`, "E0307"],
    [`fn main() { let xs = [1]; print(xs) }`, "E0301"],
    [`fn main() { let xs = [1]; push(xs) }`, "E0303"],
    [`fn main() { print(push(1, 2)) }`, "E0324"],
    [`fn main() { let xs: List<Int> = [1]; push(xs, "s") }`, "E0301"],
    [`fn main() { let xs: List<Int> = [1]; print(len(xs, 1)) }`, "E0303"],
    [`fn main() { let xs = [[1], ["a"]] }`, "E0301"],
    [`fn main() { let xs: List<Int, Int> = [] }`, "E0323"],
    [`fn main() { let x: List = [] }`, "E0323"],
    [`fn main() { let x: List<Unknown> = [] }`, "E0314"],
    [`fn first<T>(xs: List<T>) -> T { return xs[0] + xs[0] }\nfn main() { }`, "E0307"],
    [`fn first<T>(xs: List<T>) -> T { print(xs[0]); return xs[0] }\nfn main() { }`, "E0301"],
    [`fn first<T>(xs: List<T>) -> T { return str(xs[0]) }\nfn main() { }`, "E0301"],
    [`fn first<T>(xs: List<T>) -> T { return xs[0].x }\nfn main() { }`, "E0320"],
    [`fn bad<T>() -> Int { return 1 }\nfn main() { print(bad()) }`, "E0323"],
    [`fn same<T>(a: T, b: T) -> T { return a }\nfn main() { print(same(1, "s")) }`, "E0301"],
    [`fn id<T>(x: T) -> T { return x }\nfn main() { print(id()) }`, "E0303"],
    [`fn f<T, T>(x: T) -> T { return x }\nfn main() { }`, "E0323"],
    [`struct T { x: Int }\nfn f<T>(x: T) -> T { return x }\nfn main() { }`, "E0323"],
    [`fn f<T>(x: T) -> U { return x }\nfn main() { }`, "E0314"],
    [`fn main() { let x = unknown(1) }`, "E0302"],
    [`fn first<T>(xs: List<T>) -> T { return xs[0] }\nfn main() { let m = [[1], ["a"]]; print(first(m)) }`, "E0301"],
    [`fn empty() -> List<Int> { return [] }\nfn main() { print(len(empty())) }`, ""],
    [`fn main() { let xs = [1, 2]; print(len(xs)) }`, ""],
  ];
  for (const [src, code] of cases) {
    if (code === "") {
      assert.doesNotThrow(() => runVelith(src), `expected ok: ${src}`);
      continue;
    }
    let got: string;
    try {
      got = errorCode(src);
    } catch {
      throw new Error(`compiled, but expected ${code}: ${src}`);
    }
    assert.equal(got, code, `wrong code for: ${src}`);
  }
});

test("lists: Wasm supports lists and generic functions", () => {
  const lists = runVelithWasm(`fn first(xs: List<Int>) -> Int { return xs[0] }
fn main() {
    let xs = [1, 2, 3]
    push(xs, 4)
    print(len(xs))
    print(xs[3])
    print(first(xs))
    let ys: List<String> = []
    push(ys, "hi")
    print(ys[0])
}`);
  assert.deepEqual(lists.output, ["4", "4", "1", "hi"]);
  const r = runVelithWasm(`fn id<T>(x: T) -> T { return x }
fn main() {
    print(id(42))
    print(id(1.5))
    print(id(true))
    print(id(3) + 4)
}`);
  assert.deepEqual(r.output, ["42", "1.5", "true", "7"]);
});
