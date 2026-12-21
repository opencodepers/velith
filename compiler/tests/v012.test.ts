import assert from "node:assert/strict";
import { test } from "node:test";
import { buildWasm } from "../src/driver.ts";
import { formatSource } from "../src/formatter.ts";
import { lintSource } from "../src/linter.ts";
import { errorCode, errorMessage, runVelith, runVelithWasm, wasmErrorCode } from "./helpers.ts";

const velithUrl = new URL("../../demos/velith.js", import.meta.url).href;
await import(velithUrl);
const Velith = (globalThis as unknown as { Velith: any }).Velith;

class FakeElement {
  tagName: string;
  textContent = "";
  attrs = new Map<string, string>();
  children: FakeElement[] = [];
  firstChild: FakeElement | null = null;
  listeners = new Map<string, (ev: unknown) => void>();
  constructor(tag: string) {
    this.tagName = tag;
  }
  setAttribute(name: string, value: string): void {
    this.attrs.set(name, String(value));
  }
  getAttribute(name: string): string | null {
    return this.attrs.has(name) ? this.attrs.get(name)! : null;
  }
  appendChild(child: FakeElement): FakeElement {
    this.children.push(child);
    this.firstChild = this.children[0] ?? null;
    return child;
  }
  removeChild(child: FakeElement): FakeElement {
    const i = this.children.indexOf(child);
    if (i >= 0) this.children.splice(i, 1);
    this.firstChild = this.children[0] ?? null;
    return child;
  }
  addEventListener(name: string, fn: (ev: unknown) => void): void {
    this.listeners.set(name, fn);
  }
  removeEventListener(name: string, _fn: (ev: unknown) => void): void {
    this.listeners.delete(name);
  }
  dispatch(name: string): void {
    const fn = this.listeners.get(name);
    if (fn) fn({ currentTarget: this, target: this });
  }
  dispatchFrom(target: FakeElement, name: string): void {
    const fn = this.listeners.get(name);
    if (fn) fn({ currentTarget: this, target });
  }
}

function fakeDoc(elements: Record<string, FakeElement>) {
  return {
    getElementById: (id: string) => elements[id] ?? null,
    createElement: (tag: string) => new FakeElement(tag),
  };
}

function runWeb(source: string, elements: Record<string, FakeElement>) {
  const logs: string[] = [];
  const bytes = buildWasm("web.vel", source);
  const program = Velith.instantiate(bytes, (line: string) => logs.push(`out:${line}`), {
    document: fakeDoc(elements),
    onLog: (line: string) => logs.push(`log:${line}`),
  });
  return { program, logs };
}

function assertBoth(source: string, expected: string): void {
  const native = runVelith(source);
  assert.equal(native.status, 0, native.stderr);
  assert.equal(native.stdout, expected, "C output");
  const wasm = runVelithWasm(source);
  assert.deepEqual(
    wasm.output,
    expected.endsWith("\n") ? expected.slice(0, -1).split("\n") : expected.split("\n"),
    "Wasm output",
  );
}

test("v0.12 string, list and math built-ins work on both back ends", () => {
  const source = `fn to_str(n: Int) -> String {
    return from_int(n)
}

fn is_even(n: Int) -> Bool {
    return n % 2 == 0
}

fn by_desc(a: Int, b: Int) -> Bool {
    return a > b
}

fn join_ints(xs: List<Int>) -> String {
    return join(map(xs, to_str), ",")
}

fn main() {
    print(trim("  hi \\t\\n"))
    let parts = split("a,b,,c", ",")
    print(len(parts))
    print(join(parts, "|"))
    let chars = split("abc", "")
    print(join(chars, "-"))
    print(len(split("", ",")))
    print(replace("a-b-a", "a", "X"))
    print(replace("abc", "", "X"))
    print(contains("hello", "ell"))
    print(index_of("hello", "l"))
    print(index_of("hello", ""))
    print(index_of("hello", "z"))
    print(starts_with("hello", "he"))
    print(ends_with("hello", "lo"))
    print(upper("aZ-9"))
    print(lower("Az-9"))
    print(parse_int(" 42 ").unwrap())
    print(parse_float("2.5").unwrap())
    print(from_int(-7))
    print(from_float(1.5))
    print(char_at("hello", 1))
    print(char_at("hello", 9))
    print(char_at("héllo", 1))
    print(slice("hello", 1, 4))
    print(slice("hello", -2, 99))
    let ws = ["b", "a", "c"]
    print(index_of(ws, "a"))
    print(index_of(ws, "z"))
    print(contains(ws, "c"))
    print(contains(ws, "z"))
    print(join(sort(ws), ""))
    var xs: List<Int> = [3, 1, 2]
    push(xs, 4)
    print(pop(xs))
    insert(xs, 0, 9)
    print(remove_at(xs, 1))
    print(join_ints(xs))
    print(index_of(xs, 1))
    print(contains(xs, 1))
    print(find(xs, is_even))
    print(find([1, 3], is_even))
    let sorted = sort([3, 1, 2])
    print(join_ints(sorted))
    print(join_ints(sort_by([3, 1, 2], by_desc)))
    print(join_ints(reverse(sorted)))
    print(join_ints(slice(sorted, 1, 3)))
    print(join_ints(slice(sorted, -5, 2)))
    print(join_ints(slice(sorted, 2, 1)))
    print(join(sort(["b", "a"]), ""))
    print(join(reverse(["b", "a"]), ""))
    print(abs(-5))
    print(abs(-2.5))
    print(floor(2.7))
    print(ceil(2.1))
    print(round(2.5))
    print(round(-2.5))
    print(min(3, 5))
    print(max(3.5, 2.0))
    print(pow(2.0, 3.0))
    print(sqrt(9.0))
    print(random(42))
    print(random(42) == random(42))
    print(random(42) != random(43))
}
`;
  assertBoth(
    source,
    [
      "hi",
      "4",
      "a|b||c",
      "a-b-c",
      "0",
      "X-b-X",
      "abc",
      "true",
      "2",
      "0",
      "-1",
      "true",
      "true",
      "AZ-9",
      "az-9",
      "42",
      "2.5",
      "-7",
      "1.5",
      "e",
      "",
      "é",
      "ell",
      "hello",
      "1",
      "-1",
      "true",
      "false",
      "abc",
      "4",
      "3",
      "9,1,2",
      "1",
      "true",
      "2",
      "-1",
      "1,2,3",
      "3,2,1",
      "3,2,1",
      "2,3",
      "1,2",
      "",
      "ab",
      "ab",
      "5",
      "2.5",
      "2",
      "3",
      "3",
      "-3",
      "3",
      "3.5",
      "8",
      "3",
      "0.741564878771823",
      "true",
      "true",
    ].join("\n") + "\n",
  );
});

test("v0.12 checker rejects bad standard library calls with clear codes", () => {
  assert.equal(errorCode(`fn main() { print(trim(1)) }\n`), "E0301");
  assert.equal(errorCode(`fn main() { let x = split("a", 1) }\n`), "E0301");
  assert.equal(errorCode(`fn main() { print(parse_int(1)) }\n`), "E0301");
  assert.equal(errorCode(`fn main() { let n = 1; print(floor(n)) }\n`), "E0301");
  assert.equal(errorCode(`fn main() { let xs = [1]; print(sort_by(xs, 1)) }\n`), "E0301");
  assert.equal(errorCode(`fn main() { print(index_of([1], "x")) }\n`), "E0301");
  assert.equal(errorCode(`struct P { x: Int }\nfn main() { print(contains([P { x: 1 }], P { x: 1 })) }\n`), "E0324");
  assert.equal(errorCode(`struct P { x: Int }\nfn main() { let xs = [P { x: 1 }]; print(sort(xs)) }\n`), "E0324");
  assert.equal(wasmErrorCode(`fn main() { print(reverse(1)) }\n`), "E0324");
  const msg = errorMessage(`fn double(x: Int) -> Int { return x * 2 }\nfn main() { let xs = [1]; print(sort_by(xs, double)) }\n`);
  assert.match(msg, /sort_by/);
});

test("v0.12 web::on accepts capturing handlers with shared state and a Node target", () => {
  const btn = new FakeElement("button");
  const row = new FakeElement("li");
  const out = new FakeElement("p");
  const { program } = runWeb(
    `import web

fn main() {
  var clicks: List<Int> = []
  fn bump() {
    insert(clicks, 0, 1)
    web::set_text(web::by_id("out"), "clicks {from_int(len(clicks))}")
  }
  fn mark(target: Node) {
    insert(clicks, 0, 2)
    web::set_text(target, "marked {from_int(len(clicks))}")
  }
  web::on(web::by_id("btn"), "click", bump)
  web::on(web::by_id("row"), "click", mark)
}
`,
    { btn, row, out },
  );
  program.run("main");
  btn.dispatch("click");
  assert.equal(out.textContent, "clicks 1");
  btn.dispatch("click");
  assert.equal(out.textContent, "clicks 2");
  row.dispatchFrom(row, "click");
  assert.equal(row.textContent, "marked 3");
});

test("v0.12 replacing a web::on closure listener drops the old closure and keeps memory flat", () => {
  const btn = new FakeElement("button");
  const out = new FakeElement("p");
  const { program } = runWeb(
    `import web

fn work(n: Int) -> Int {
  var i = 0
  var total = 0
  while i < n {
    let tag = "payload-for-handler-" + from_int(i)
    fn on_click() {
      if len(tag) == 999999 {
        web::set_text(web::by_id("out"), tag)
      }
    }
    web::on(web::by_id("btn"), "click", on_click)
    total = total + len(tag)
    i = i + 1
  }
  return total
}
fn main() { print(work(1)) }
`,
    { btn, out },
  );
  program.run("main");
  btn.dispatch("click");
  assert.equal(out.textContent, "");
  const work = program.instance.exports.work as (n: bigint) => bigint;
  const memory = program.instance.exports.memory as WebAssembly.Memory;
  const first = work(1000n);
  const warm = memory.buffer.byteLength;
  for (let k = 0; k < 5; k++) work(20000n);
  const after = memory.buffer.byteLength;
  assert.equal(after, warm, `memory grew from ${warm} to ${after} bytes over 100000 handler bindings`);
  assert.equal(work(1000n), first);
  assert.ok(after <= 1024 * 1024, `heap should stay small, got ${after} bytes`);
});

test("v0.12 web::on rejects bad handler values with clear diagnostics", () => {
  assert.equal(errorCode(`import web\nfn main() { web::on(web::by_id("a"), "click", 1) }\n`), "E0301");
  assert.equal(errorCode(`import web\nfn f(x: Int) -> Int { return x }\nfn main() { web::on(web::by_id("a"), "click", f) }\n`), "E0301");
  assert.equal(errorCode(`import web\nfn f() -> Int { return 1 }\nfn main() { web::on(web::by_id("a"), "click", f) }\n`), "E0301");
  assert.equal(errorCode(`import web\nfn f() -> Unit { }\nfn main() { web::on(web::by_id("a"), "click", f, 1) }\n`), "E0303");
  const msg = errorMessage(`import web\nfn f(x: Int) -> Int { return x }\nfn main() { web::on(web::by_id("a"), "click", f) }\n`);
  assert.match(msg, /fn\(\) -> Unit/);
});

test("v0.12 sort_by and find work with struct elements and sort_by is stable on both back ends", () => {
  const source = `struct P {
    name: String,
    score: Int,
}

fn by_score(a: P, b: P) -> Bool {
    return a.score < b.score
}

fn is_high(p: P) -> Bool {
    return p.score >= 10
}

fn main() {
    let ps: List<P> = [P { name: "b", score: 2 }, P { name: "a", score: 1 }, P { name: "c", score: 2 }]
    let sorted = sort_by(ps, by_score)
    print(sorted[0].name)
    print(sorted[1].name)
    print(sorted[2].name)
    print(ps[0].name)
    print(find(ps, is_high))
    let qs: List<P> = [P { name: "x", score: 3 }, P { name: "y", score: 12 }]
    print(find(qs, is_high))
    let r = sort_by(qs, by_score)
    print(r[0].name)
    print(r[1].name)
}
`;
  assertBoth(source, "a\nb\nc\nb\n-1\n1\nx\ny\n");
});

test("v0.12 list runtime errors are clear on C and trap on Wasm", () => {
  const popEmpty = runVelith(`fn main() { let xs: List<Int> = []; print(pop(xs)) }\n`);
  assert.equal(popEmpty.status, 1);
  assert.match(popEmpty.stderr, /cannot pop from an empty list/);
  const badInsert = runVelith(`fn main() { let xs = [1]; insert(xs, 5, 2) }\n`);
  assert.equal(badInsert.status, 1);
  assert.match(badInsert.stderr, /insert index 5 is out of range \(length 1\)/);
  const badRemove = runVelith(`fn main() { let xs = [1]; print(remove_at(xs, 1)) }\n`);
  assert.equal(badRemove.status, 1);
  assert.match(badRemove.stderr, /remove_at index 1 is out of range \(length 1\)/);
  assert.throws(() => runVelithWasm(`fn main() { let xs: List<Int> = []; print(pop(xs)) }\n`), /unreachable/);
  assert.throws(() => runVelithWasm(`fn main() { let xs = [1]; print(remove_at(xs, 3)) }\n`), /unreachable/);
});

test("v0.12 formatter and linter handle capturing handlers and state cells", () => {
  const src = `import web\n\nfn main() {\n    var items: List<String> = ["a"]\n    var unused = 1\n    fn on_click() {\n        push(items, "b")\n        web::set_text(web::by_id("out"), join(items, ","))\n    }\n    web::on(web::by_id("btn"), "click", on_click)\n}\n`;
  const once = formatSource("new.vel", src);
  assert.equal(formatSource("new.vel", once), once);
  assert.ok(once.includes('web::on(web::by_id("btn"), "click", on_click)'), once);
  const diags = lintSource("new.vel", once);
  assert.ok(!diags.some((d) => d.code === "W0502" && d.message.includes("`items`")), "captured state cell is used");
  assert.ok(diags.some((d) => d.code === "W0502" && d.message.includes("`unused`")), "truly unused local still warns");
  const bad = `fn main() {\n    let x = [1]\n    print(index_of(x, "a"))\n}\n`;
  assert.equal(errorCode(bad), "E0301");
  const reserved = `fn split(x: Int) -> Int { return x }\nfn main() { print(split(1)) }\n`;
  assert.equal(errorCode(reserved), "E0316");
});
