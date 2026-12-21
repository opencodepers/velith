import assert from "node:assert/strict";
import { test } from "node:test";
import { errorCode, example, runVelith, runVelithWasm } from "./helpers.ts";

test("structs: literal, field access, nested structs, copied on assignment", () => {
  const r = runVelith(`struct Point { x: Float, y: Float }
struct Rect { origin: Point, w: Float, h: Float }

fn make(x: Float, y: Float) -> Point {
    return Point { x: x, y: y }
}

fn moved(p: Point, dx: Float) -> Point {
    return Point { x: p.x + dx, y: p.y }
}

fn area(r: Rect) -> Float {
    return r.w * r.h
}

fn main() {
    let p = make(1.0, 2.0)
    print(p.x)
    print(p.y)
    var q = p
    q.x = 10.0
    print(p.x)
    print(q.x)
    let r = Rect { origin: p, w: 2.0, h: 3.0 }
    print(area(r))
    print(r.origin.y)
    let m = moved(p, 0.5)
    print(m.x)
}`);
  assert.equal(r.status, 0, r.stderr);
  assert.equal(r.stdout, "1\n2\n1\n10\n6\n2\n1.5\n");
});

test("structs: fields in any order, integer literals become Float, newline separated fields", () => {
  const r = runVelith(`struct Point {
    x: Float
    y: Float
}

fn main() {
    let a = Point { y: 2, x: 1 }
    print(a.x)
    print(a.y)
    if (Point { x: 1.0, y: 2.0 }.x == 1.0) {
        print("paren ok")
    }
}`);
  assert.equal(r.status, 0, r.stderr);
  assert.equal(r.stdout, "1\n2\nparen ok\n");
});

test("structs: inferred return type and field access on an inferred binding", () => {
  const r = runVelith(`struct Point { x: Int, y: Int }

fn make(x: Int, y: Int) {
    return Point { x: x, y: y }
}

fn main() {
    let p = make(3, 4)
    print(p.x + p.y)
    var q = make(1, 1)
    q.x = 9
    print(q.x)
}`);
  assert.equal(r.status, 0, r.stderr);
  assert.equal(r.stdout, "7\n9\n");
});

test("structs: field update through a function keeps the caller's copy unchanged", () => {
  const r = runVelith(`struct Counter { n: Int }

fn bump(c: Counter) -> Counter {
    return Counter { n: c.n + 1 }
}

fn main() {
    var c = Counter { n: 0 }
    c = bump(c)
    c = bump(c)
    print(c.n)
}`);
  assert.equal(r.stdout, "2\n");
});

test("structs: example points.vel", () => {
  const r = runVelith(example("points.vel"), "examples/points.vel");
  assert.equal(r.status, 0, r.stderr);
  assert.ok(r.stdout.length > 0);
});

test("structs: error codes", () => {
  const cases: [string, string][] = [
    [`fn main() { let p = Foo { x: 1 } }`, "E0320"],
    [`struct Point { x: Float }\nfn main() { let p = Point { y: 1.0 } }`, "E0320"],
    [`struct Point { x: Float, y: Float }\nfn main() { let p = Point { x: 1.0 } }`, "E0320"],
    [`struct Point { x: Float }\nfn main() { let p = Point { x: 1.0, x: 2.0 } }`, "E0320"],
    [`struct Point { x: Float }\nfn main() { let p = Point { x: 1.0, z: 2.0 } }`, "E0320"],
    [`struct Point { x: Float }\nfn main() { let p = Point { x: "s" } }`, "E0301"],
    [`struct Point { x: Float }\nfn main() { let p = Point { x: 1.0 }; print(p.y) }`, "E0320"],
    [`fn main() { let n = 1; print(n.x) }`, "E0320"],
    [`struct Point { x: Float }\nfn main() { let p = Point { x: 1.0 }; p.x = 2.0 }`, "E0306"],
    [`struct Point { x: Float }\nfn f(p: Point) { p.x = 2.0 }\nfn main() { }`, "E0306"],
    [`struct Point { x: Float }\nfn main() { var p = Point { x: 1.0 }; p.x = "s" }`, "E0301"],
    [`struct Point { x: Float }\nfn main() { var p = Point { x: 1.0 }; p.y = 2.0 }`, "E0320"],
    [`struct Point { x: Float }\nfn main() { print(Point { x: 1.0 }) }`, "E0301"],
    [`struct Point { x: Float }\nfn main() { let p = Point { x: 1.0 }; print(p == Point { x: 1.0 }) }`, "E0307"],
    [`struct Point { x: Float }\nfn main() { let p = Point { x: 1.0 }; print(p + p) }`, "E0307"],
    [`struct Node { next: Node }\nfn main() { }`, "E0320"],
    [`struct A { b: B }\nstruct B { a: A }\nfn main() { }`, "E0320"],
    [`struct S { }\nfn main() { }`, "E0320"],
    [`struct S { x: Int, x: Int }\nfn main() { }`, "E0320"],
    [`struct Int { x: Int }\nfn main() { }`, "E0320"],
    [`struct List { x: Int }\nfn main() { }`, "E0320"],
    [`enum Shape { Empty }\nfn main() { let s = Shape { } }`, "E0320"],
    [`struct Point { x: Float }\nfn main() { let p = Point { x: 1.0 }; print(p.x.y) }`, "E0320"],
    [`struct Point;\nfn main() { }`, "E0201"],
  ];
  for (const [src, code] of cases) {
    assert.equal(errorCode(src), code, `wrong code for: ${src}`);
  }
});

test("structs: recursive type through List is allowed by the checker", () => {
  const r = runVelith(`struct Node {
    value: Int
    children: List<Node>
}

fn main() {
    let leaf = Node { value: 2, children: [] }
    let root = Node { value: 1, children: [leaf] }
    print(root.value)
    print(len(root.children))
    print(root.children[0].value)
}`);
  assert.equal(r.status, 0, r.stderr);
  assert.equal(r.stdout, "1\n1\n2\n");
});

test("structs: Wasm literals, field read/write and value copy", () => {
  const r = runVelithWasm(`struct Point { x: Float, y: Float }
struct Rect { origin: Point, w: Float, h: Float }
fn make(x: Float, y: Float) -> Point { return Point { x: x, y: y } }
fn area(r: Rect) -> Float { return r.w * r.h }
fn main() {
    var p = make(1.0, 2.0)
    let q = p
    p.x = 10.0
    print(p.x)
    print(q.x)
    let r = Rect { origin: q, w: 2.0, h: 3.0 }
    print(area(r))
    print(r.origin.y)
}`);
  assert.deepEqual(r.output, ["10", "1", "6", "2"]);
});
