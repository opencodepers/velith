import assert from "node:assert/strict";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { buildWasm, instantiateWasm } from "../src/driver.ts";
import { formatSource } from "../src/formatter.ts";
import { lintSource } from "../src/linter.ts";
import { errorCode, errorMessage, runVelith, runVelithWasm, wasmErrorCode } from "./helpers.ts";

function withFiles(files: Record<string, string>, fn: (dir: string) => void): void {
  const dir = mkdtempSync(join(tmpdir(), "velith-v011-"));
  try {
    for (const [name, content] of Object.entries(files)) writeFileSync(join(dir, name), content, "utf8");
    fn(dir);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

function assertBoth(source: string, expected: string): void {
  const native = runVelith(source);
  assert.equal(native.status, 0, native.stderr);
  assert.equal(native.stdout, expected, "C output");
  const wasm = runVelithWasm(source);
  assert.deepEqual(wasm.output, expected.endsWith("\n") ? expected.slice(0, -1).split("\n") : expected.split("\n"), "Wasm output");
}

test("v0.11 methods work on variables, list elements, fields and match results on both back ends", () => {
  const source = `struct Point {
    x: Int,
    y: Int,
}

enum Kind {
    Near,
    Far,
}

struct Item {
    p: Point,
    kind: Kind,
}

fn (p: Point) sum() -> Int {
    return p.x + p.y
}

fn (p: Point) scaled(k: Int) -> Point {
    return Point { x: p.x * k, y: p.y * k }
}

fn (i: Item) label() -> String {
    return match i.kind {
        Kind::Near => "near {i.p.sum()}",
        Kind::Far => "far {i.p.sum()}",
    }
}

fn pick(n: Int) -> Point {
    return if n > 0 { Point { x: 2, y: 3 } } else { Point { x: 1, y: 1 } }
}

fn main() {
    let p = Point { x: 3, y: 4 }
    print(p.sum())
    print(p.scaled(2).sum())
    let ps = [Point { x: 1, y: 2 }, Point { x: 5, y: 6 }]
    print(ps[1].sum())
    var item = Item { p: Point { x: 7, y: 8 }, kind: Kind::Near }
    print(item.label())
    item.kind = Kind::Far
    print(item.label())
    print(pick(1).sum())
    print((Point { x: 10, y: 20 }).sum())
}
`;
  assertBoth(source, "7\n14\n11\nnear 15\nfar 15\n5\n30\n");
});

test("v0.11 method errors are clear", () => {
  const wrongType = `fn main() {\n    let x = 3\n    print(x.sum())\n}\n`;
  assert.equal(errorCode(wrongType), "E0320");
  assert.equal(wasmErrorCode(wrongType), "E0320");
  const unknown = `struct P { x: Int }\nfn main() {\n    let p = P { x: 1 }\n    print(p.nope())\n}\n`;
  assert.equal(errorCode(unknown), "E0320");
  assert.equal(wasmErrorCode(unknown), "E0320");
  const args = `struct P { x: Int }\nfn (p: P) add(n: Int) -> Int { return p.x + n }\nfn main() {\n    let p = P { x: 1 }\n    print(p.add())\n}\n`;
  assert.equal(errorCode(args), "E0303");
  assert.equal(wasmErrorCode(args), "E0303");
  const argType = `struct P { x: Int }\nfn (p: P) add(n: Int) -> Int { return p.x + n }\nfn main() {\n    let p = P { x: 1 }\n    print(p.add("no"))\n}\n`;
  assert.equal(errorCode(argType), "E0301");
  assert.equal(wasmErrorCode(argType), "E0301");
  const receiver = `fn (x: Int) twice() -> Int { return x * 2 }\nfn main() { print(1) }\n`;
  assert.equal(errorCode(receiver), "E0320");
  assert.equal(wasmErrorCode(receiver), "E0320");
  const dup = `struct P { x: Int }\nfn (p: P) a() -> Int { return 1 }\nfn (p: P) a() -> Int { return 2 }\nfn main() { print(1) }\n`;
  assert.equal(errorCode(dup), "E0311");
  const value = `struct P { x: Int }\nfn (p: P) a() -> Int { return 1 }\nfn main() {\n    let p = P { x: 1 }\n    let f = p.a\n    print(f())\n}\n`;
  assert.equal(runVelith(value).stdout, "1\n");
});

test("v0.11 enum fields, enum lists and match on fields/elements work on both back ends", () => {
  const source = `enum Status {
    Open,
    Done,
    Note(String),
}

struct Task {
    text: String,
    status: Status,
}

fn next(s: Status) -> Status {
    return match s {
        Status::Open => Status::Done,
        Status::Done => Status::Open,
        Status::Note(t) => Status::Note("again {t}"),
    }
}

fn label(s: Status) -> String {
    return match s {
        Status::Open => "open",
        Status::Done => "done",
        Status::Note(t) => "note: {t}",
    }
}

fn main() {
    let tasks: List<Task> = [
        Task { text: "a", status: Status::Open },
        Task { text: "b", status: Status::Note("hello") },
    ]
    print(label(tasks[0].status))
    print(label(tasks[1].status))
    let statuses: List<Status> = [Status::Open, Status::Done, Status::Note("x")]
    for s in statuses {
        print(label(next(s)))
    }
    var t = tasks[0]
    t.status = Status::Done
    print(label(t.status))
    print(label(tasks[0].status))
}
`;
  assertBoth(source, "open\nnote: hello\ndone\nopen\nnote: again x\ndone\nopen\n");
});

test("v0.11 function values, passing, returning and captures by value work on both back ends", () => {
  const source = `fn double(x: Int) -> Int {
    return x * 2
}

fn apply(x: Int, f: fn(Int) -> Int) -> Int {
    return f(x)
}

fn make_adder(n: Int) -> fn(Int) -> Int {
    fn add(x: Int) -> Int {
        return x + n
    }
    return add
}

fn apply_twice(x: Int, f: fn(Int) -> Int) -> Int {
    return f(f(x))
}

fn main() {
    let f: fn(Int) -> Int = double
    print(f(5))
    print(apply(7, double))
    print(apply(7, f))
    let add3 = make_adder(3)
    print(add3(4))
    print(apply(4, make_adder(10)))
    print(apply_twice(2, add3))
    var n = 1
    fn capture() -> Int {
        return n
    }
    let c: fn() -> Int = capture
    n = 99
    print(c())
    print(capture())
    let fs: List<fn(Int) -> Int> = [double, add3]
    for g in fs {
        print(g(6))
    }
}
`;
  assertBoth(source, "10\n14\n14\n7\n14\n8\n1\n99\n12\n9\n");
});

test("v0.11 recursive closures that capture a value work on both back ends", () => {
  const source = `fn make(n: Int) -> fn(Int) -> Int {
    fn f(x: Int) -> Int {
        if x <= 1 { return n }
        return x * f(x - 1)
    }
    return f
}

fn main() {
    let g = make(3)
    print(g(5))
    print(g(4))
    var factor = 2
    fn scale(x: Int) -> Int {
        if x <= 1 { return factor }
        return factor * scale(x - 1)
    }
    print(scale(4))
}
`;
  assertBoth(source, "360\n72\n16\n");
});

test("v0.11 map, filter and fold work on both back ends", () => {
  const source = `struct Point {
    x: Int,
    y: Int,
}

fn (p: Point) total() -> Int {
    return p.x + p.y
}

fn square(x: Int) -> Int {
    return x * x
}

fn is_even(x: Int) -> Bool {
    return x % 2 == 0
}

fn add(a: Int, b: Int) -> Int {
    return a + b
}

fn join_text(a: String, b: Int) -> String {
    return a + str(b)
}

fn main() {
    let xs = [1, 2, 3, 4, 5]
    let squares = map(xs, square)
    for x in squares { print(x) }
    let evens = filter(xs, is_even)
    for x in evens { print(x) }
    print(fold(xs, 0, add))
    print(fold(evens, 0, add))
    let factor = 10
    fn mul(x: Int) -> Int { return x * factor }
    let ys = map([2, 3], mul)
    for y in ys { print(y) }
    let pts = [Point { x: 1, y: 2 }, Point { x: 4, y: 5 }]
    print(fold(pts, 0, total_pair))
}

fn total_pair(acc: Int, p: Point) -> Int {
    return acc + p.total()
}
`;
  assertBoth(source, "1\n4\n9\n16\n25\n2\n4\n15\n6\n20\n30\n12\n");
});

test("v0.11 methods and enum fields work across module imports on both back ends", () => {
  withFiles(
    {
      "shapes.vel": `enum Kind {
    Round,
    Box,
}

struct Point {
    x: Int,
    y: Int,
    kind: Kind,
}

fn (p: Point) total() -> Int {
    return match p.kind {
        Kind::Round => p.x + p.y,
        Kind::Box => p.x * p.y,
    }
}

fn (p: Point) moved(dx: Int) -> Point {
    return Point { x: p.x + dx, y: p.y, kind: p.kind }
}
`,
      "main.vel": `import shapes
import shapes as s

fn (p: s::Point) doubled() -> Int {
    return p.total() * 2
}

fn main() {
    let p = s::Point { x: 3, y: 4, kind: shapes::Kind::Round }
    print(p.total())
    print(p.moved(2).doubled())
    var q = s::Point { x: 3, y: 4, kind: s::Kind::Box }
    print(q.total())
    q.kind = s::Kind::Round
    print(q.total())
    let ps = [p, q]
    print(ps[1].doubled())
}
`,
    },
    (dir) => {
      const root = join(dir, "main.vel");
      const source = `import shapes
import shapes as s

fn (p: s::Point) doubled() -> Int {
    return p.total() * 2
}

fn main() {
    let p = s::Point { x: 3, y: 4, kind: shapes::Kind::Round }
    print(p.total())
    print(p.moved(2).doubled())
    var q = s::Point { x: 3, y: 4, kind: s::Kind::Box }
    print(q.total())
    q.kind = s::Kind::Round
    print(q.total())
    let ps = [p, q]
    print(ps[1].doubled())
}
`;
      const native = runVelith(source, root);
      assert.equal(native.status, 0, native.stderr);
      assert.equal(native.stdout, "7\n18\n12\n7\n14\n");
      const wasm = runVelithWasm(source, root);
      assert.deepEqual(wasm.output, ["7", "18", "12", "7", "14"]);
    },
  );
});

test("v0.11 Wasm reference counting reuses closure, enum and function-field memory", () => {
  const src = `enum Box {
    Full(String),
    Empty,
}

struct Item {
    box: Box,
    f: fn(Int) -> Int,
}

fn add(a: Int, b: Int) -> Int {
    return a + b
}

fn positive(x: Int) -> Bool {
    return x > 0
}

fn work(n: Int) -> Int {
    var i = 0
    var total = 0
    while i < n {
        let tag = "payload-text-for-the-heap-" + str(i)
        fn tag_len() -> Int {
            return len(tag)
        }
        fn countdown(x: Int) -> Int {
            if x <= 1 { return len(tag) }
            return 1 + countdown(x - 1)
        }
        let f: fn(Int) -> Int = add_two
        let item = Item { box: Box::Full(tag), f: f }
        let extra = match item.box {
            Box::Full(s) => len(s),
            Box::Empty => 0,
        }
        let xs = map([1, 2, 3, 4], item.f)
        let kept = filter(xs, positive)
        total = total + tag_len() + countdown(5) + extra + fold(kept, 0, add_pair)
        i = i + 1
    }
    return total
}

fn add_two(x: Int) -> Int {
    return x + 2
}

fn add_pair(a: Int, b: Int) -> Int {
    return a + b
}

fn main() { print(work(4)) }
`;
  const bytes = buildWasm("v011mem.vel", src);
  const out: string[] = [];
  const p = instantiateWasm(bytes, (_kind, text) => out.push(text));
  const work = p.instance.exports.work as (n: bigint) => bigint;
  const memory = p.instance.exports.memory as WebAssembly.Memory;
  const first = work(1000n);
  const warm = memory.buffer.byteLength;
  for (let k = 0; k < 5; k++) work(20000n);
  const after = memory.buffer.byteLength;
  assert.equal(after, warm, `memory grew from ${warm} to ${after} bytes`);
  assert.equal(work(1000n), first);
  assert.ok(after <= 1024 * 1024, `heap should stay small, got ${after} bytes`);
});

test("v0.11 formatter and linter handle methods, function types and function values", () => {
  const src = `struct Point {\n    x: Int,\n    y: Int,\n}\n\nfn (p: Point) add(a: Int, b: Int, c: Int) -> Int {\n    return p.x + p.y + a + b + c + very_long_helper_name_that_makes_the_call_wrap(1, 2, 3, 4, 5, 6, 7, 8)\n}\n\nfn very_long_helper_name_that_makes_the_call_wrap(a: Int, b: Int, c: Int, d: Int, e: Int, f: Int, g: Int, h: Int) -> Int {\n    return a + b + c + d + e + f + g + h\n}\n\nfn double(x: Int) -> Int {\n    return x * 2\n}\n\nfn apply(x: Int, f: fn(Int) -> Int) -> Int {\n    return f(x)\n}\n\nfn main() {\n    let p = Point { x: 1, y: 2 }\n    let f: fn(Int) -> Int = double\n    print(p.add(1, 2, 3))\n    print(apply(4, f))\n    print(apply(4, double))\n    let xs = map([1, 2], double)\n    let ys = filter(xs, positive)\n    print(fold(ys, 0, add_pair))\n}\n\nfn positive(x: Int) -> Bool {\n    return x > 0\n}\n\nfn add_pair(a: Int, b: Int) -> Int {\n    return a + b\n}\n`;
  const once = formatSource("new.vel", src);
  assert.equal(formatSource("new.vel", once), once);
  assert.match(once, /fn \(p: Point\) add\(/);
  assert.match(once, /f: fn\(Int\) -> Int/);
  const diags = lintSource("new.vel", once);
  assert.ok(Array.isArray(diags));
  assert.ok(!diags.some((d) => d.message.includes("never called")), JSON.stringify(diags));
});

test("v0.11 capture rules and function value errors", () => {
  const mutate = `fn main() {\n    var x = 1\n    fn inner() { x = 2 }\n    inner()\n    print(x)\n}\n`;
  assert.equal(errorCode(mutate), "E0318");
  assert.equal(wasmErrorCode(mutate), "E0318");
  const generic = `fn id<T>(x: T) -> T { return x }\nfn main() {\n    let f: fn(Int) -> Int = id\n    print(f(1))\n}\n`;
  assert.equal(errorCode(generic), "E0326");
  assert.equal(wasmErrorCode(generic), "E0326");
  const notFn = `fn main() {\n    let x = 1\n    x(2)\n}\n`;
  assert.equal(errorCode(notFn), "E0304");
  assert.equal(wasmErrorCode(notFn), "E0304");
  const wrongArgs = `fn double(x: Int) -> Int { return x * 2 }\nfn main() {\n    let f: fn(Int) -> Int = double\n    print(f())\n}\n`;
  assert.equal(errorCode(wrongArgs), "E0303");
  assert.equal(wasmErrorCode(wrongArgs), "E0303");
  const wrongType = `fn double(x: Int) -> Int { return x * 2 }\nfn main() {\n    let f: fn(Int) -> Int = double\n    print(f("x"))\n}\n`;
  assert.equal(errorCode(wrongType), "E0301");
  assert.equal(wasmErrorCode(wrongType), "E0301");
  const mapBad = `fn main() {\n    print(map([1, 2], 3))\n}\n`;
  assert.equal(errorCode(mapBad), "E0301");
  const mapNonList = `fn odd(x: Int) -> Bool { return true }\nfn main() {\n    print(filter(3, odd))\n}\n`;
  assert.equal(errorCode(mapNonList), "E0324");
  const strFn = `fn double(x: Int) -> Int { return x * 2 }\nfn main() {\n    let f: fn(Int) -> Int = double\n    print(str(f))\n}\n`;
  assert.equal(errorCode(strFn), "E0324");
  const message = errorMessage(`struct P { x: Int }\nfn main() {\n    let p = P { x: 1 }\n    print(p.nope())\n}\n`);
  assert.ok(message.includes("has no method"), message);
});
