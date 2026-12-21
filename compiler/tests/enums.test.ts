import assert from "node:assert/strict";
import { test } from "node:test";
import { errorCode, example, runVelith, runVelithWasm } from "./helpers.ts";

test("enums: variants, payloads and match expression", () => {
  const r = runVelith(`enum Shape {
    Circle(Float),
    Rect(Float, Float),
    Empty,
}

fn area(s: Shape) -> Float {
    return match s {
        Shape::Circle(r) => 3.141592653589793 * r * r,
        Shape::Rect(w, h) => w * h,
        Shape::Empty => 0.0,
    }
}

fn describe(s: Shape) {
    match s {
        Shape::Circle(r) => print(r),
        Shape::Rect(w, h) => print(w * h),
        Shape::Empty => print("empty"),
    }
}

fn main() {
    let c = Shape::Circle(2.0)
    print(area(c))
    describe(Shape::Rect(2.0, 3.0))
    describe(Shape::Empty)
    var s = Shape::Empty
    s = Shape::Circle(1.0)
    print(area(s))
    match Shape::Rect(2.0, 4.0) {
        Shape::Circle(r) => print(0.0),
        Shape::Rect(w, h) => print(w + h),
        Shape::Empty => print(-1.0),
    }
}`);
  assert.equal(r.status, 0, r.stderr);
  assert.equal(r.stdout, "12.5663706143592\n6\nempty\n3.14159265358979\n6\n");
});

test("enums: unit-only enum, nested enum and struct in a payload", () => {
  const r = runVelith(`enum Color { Red, Green, Blue }
struct Point { x: Int, y: Int }
enum Shape {
    Dot(Point),
    Ring(Int),
    None,
}

fn point_x(p: Point) -> Int { return p.x }

fn main() {
    let c = Color::Green
    let name = match c {
        Color::Red => 1,
        Color::Green => 2,
        Color::Blue => 3,
    }
    print(name)
    let s = Shape::Dot(Point { x: 7, y: 8 })
    let v = match s {
        Shape::Dot(p) => point_x(p),
        Shape::Ring(r) => r,
        Shape::None => -1,
    }
    print(v)
}`);
  assert.equal(r.status, 0, r.stderr);
  assert.equal(r.stdout, "2\n7\n");
});

test("enums: match bindings do not change outer variables", () => {
  const r = runVelith(`enum Box { Full(Int), Empty }
fn main() {
    let x = 100
    let b = Box::Full(5)
    let y = match b {
        Box::Full(x) => x + 1,
        Box::Empty => 0,
    }
    print(y)
    print(x)
}`);
  assert.equal(r.stdout, "6\n100\n");
});

test("enums: example shapes.vel", () => {
  const r = runVelith(example("shapes.vel"), "examples/shapes.vel");
  assert.equal(r.status, 0, r.stderr);
  assert.ok(r.stdout.length > 0);
});

test("enums: error codes", () => {
  const cases: [string, string][] = [
    [`enum Shape { Circle(Float) }\nfn main() { let s = Shape::Round }`, "E0321"],
    [`enum Shape { Circle(Float) }\nfn main() { let s = Shape::Circle }`, "E0321"],
    [`enum Shape { Circle(Float) }\nfn main() { let s = Shape::Circle(1.0, 2.0) }`, "E0321"],
    [`enum Shape { Circle(Float) }\nfn main() { let s = Shape::Circle("s") }`, "E0301"],
    [`enum Shape { Empty }\nfn main() { let s = Shape::Empty(); }`, ""],
    [`enum Shape { Empty }\nfn main() { let s = Other::Empty }`, "E0321"],
    [`struct Point { x: Int }\nfn main() { let p = Point::Empty }`, "E0321"],
    [`enum E { A, A }\nfn main() { }`, "E0321"],
    [`enum E { }\nfn main() { }`, "E0321"],
    [`enum Int { A }\nfn main() { }`, "E0321"],
    [`enum E { A }\nenum E { B }\nfn main() { }`, "E0321"],
    [`enum E { A, B }\nfn main() { let e = E::A; print(e == E::A) }`, "E0307"],
    [`enum E { A }\nfn main() { print(E::A) }`, "E0301"],
    [`enum E { A, B }\nfn f(e: E) -> Int { return match e { E::A => 1 } }\nfn main() { }`, "E0322"],
    [`enum E { A, B }\nfn f(e: E) -> Int { return match e { E::A => 1, E::A => 2, E::B => 3 } }\nfn main() { }`, "E0322"],
    [`enum E { A(Int, Int), B }\nfn f(e: E) -> Int { return match e { E::A(x) => x, E::B => 0 } }\nfn main() { }`, "E0322"],
    [`enum E { A(Int), B }\nfn f(e: E) -> Int { return match e { E::A(x, y) => x, E::B => 0 } }\nfn main() { }`, "E0322"],
    [`enum E { A, B }\nfn f(e: E) -> Int { return match e { E::C => 1, E::A => 2, E::B => 3 } }\nfn main() { }`, "E0322"],
    [`enum E { A }\nfn f(e: E) -> Int { return match e { F::A => 1 } }\nfn main() { }`, "E0322"],
    [`enum E { A }\nfn main() { let n = 1; print(match n { E::A => 1 }) }`, "E0322"],
    [`enum E { A, B }\nfn f(e: E) -> Int { return match e { E::A => 1, E::B => "s" } }\nfn main() { }`, "E0301"],
    [`enum E { A(Int), B }\nfn f(e: E) -> Int { return match e { E::A(x) => x, E::B => 0 } }\nfn main() { let e = E::A(1); print(f(e)) }`, ""],
  ];
  for (const [src, code] of cases) {
    if (code === "") {
      assert.doesNotThrow(() => runVelith(src));
      continue;
    }
    assert.equal(errorCode(src), code, `wrong code for: ${src}`);
  }
});

test("enums: Wasm tags, payload binding and match branches", () => {
  const r = runVelithWasm(`enum Shape { Circle(Float), Rect(Float, Float), Empty }
fn area(s: Shape) -> Float {
    return match s {
        Shape::Circle(r) => 3.141592653589793 * r * r,
        Shape::Rect(w, h) => w * h,
        Shape::Empty => 0.0,
    }
}
fn main() {
    print(area(Shape::Circle(2.0)))
    print(area(Shape::Rect(2.0, 3.0)))
    print(area(Shape::Empty))
    var s = Shape::Empty
    s = Shape::Rect(4.0, 5.0)
    match s {
        Shape::Circle(r) => print(r),
        Shape::Rect(w, h) => print(w + h),
        Shape::Empty => print("empty"),
    }
}`);
  assert.deepEqual(r.output, ["12.5663706143592", "6", "0", "9"]);
});
