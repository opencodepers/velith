// v0.19: tuples, collection equality/hash, user key types, first-class functions, Wasm cycles.
import test from "node:test";
import assert from "node:assert/strict";
import { errorCode, errorMessage, runVelith, runVelithWasm, wasmErrorCode } from "./helpers.ts";
import { buildWasm, instantiateWasm } from "../src/driver.ts";

function lines(stdout: string): string[] {
  return stdout.endsWith("\n") ? stdout.slice(0, -1).split("\n") : stdout.split("\n");
}

function parity(src: string): string[] {
  const native = runVelith(src);
  const wasm = runVelithWasm(src);
  assert.equal(native.status, 0, native.stderr);
  assert.deepEqual(wasm.output, lines(native.stdout));
  return wasm.output;
}

test("v0.19 tuples: syntax, fields, signatures, printing and equality on both back ends", () => {
  const out = parity(`
fn swap(p: (Int, String)) -> (String, Int) {
    return (p.1, p.0)
}

fn main() {
    let p = (42, "answer")
    print(p.0)
    print(p.1)
    let q = swap(p)
    print(q)
    print((1, "a") == (1, "a"))
    print((1, "a") != (2, "a"))
    print(q == ("answer", 42))
}
`);
  assert.deepEqual(out, ["42", "answer", "(answer, 42)", "true", "true", "true"]);
});

test("v0.19 tuple destructuring: let, var, for and nested patterns with _", () => {
  const out = parity(`
fn main() {
    let (a, b) = (1, "two")
    print(a)
    print(b)
    var (x, y) = (3, 4)
    x = x + 10
    print(x + y)
    let (n, (m, _)) = (5, (6, "ignored"))
    print(n + m)
    let pairs: List<(Int, String)> = [(1, "a"), (2, "b"), (3, "c")]
    var total = 0
    var text = ""
    for (num, label) in pairs {
        total = total + num
        text = text + label
    }
    print(total)
    print(text)
    for (_, label) in pairs {
        print(label)
    }
}
`);
  assert.deepEqual(out, ["1", "two", "17", "11", "6", "abc", "a", "b", "c"]);
});

test("v0.19 tuple errors: arity and type mismatches are clear", () => {
  const arity = 'fn main() { let (a, b) = (1, 2, 3) }';
  assert.equal(errorCode(arity), "E0329");
  assert.match(errorMessage(arity), /2 slots.*3/);
  assert.equal(wasmErrorCode(arity), "E0329");
  const scalar = 'fn main() { let (a, b) = 5 }';
  assert.equal(errorCode(scalar), "E0329");
  const typ = 'fn main() { let x: (Int, String) = (1, 2) }';
  assert.equal(errorCode(typ), "E0301");
  assert.match(errorMessage(typ), /tuple element 2/);
  assert.equal(wasmErrorCode(typ), "E0301");
});

test("v0.19 collection equality and hash: lists, maps, sets and tuples", () => {
  const out = parity(`
fn main() {
    let a = [1, 2, 3]
    let b = [1, 2, 3]
    let c = [1, 2, 4]
    print(a == b)
    print(a != c)
    print(hash(a) == hash(b))
    let m1: Map<String, Int> = Map::new()
    let m2: Map<String, Int> = Map::new()
    m1.insert("a", 1)
    m1.insert("b", 2)
    m2.insert("b", 2)
    m2.insert("a", 1)
    print(m1 == m2)
    m2.insert("c", 9)
    print(m1 == m2)
    print(m1 != m2)
    let s1: Set<Int> = Set::new()
    let s2: Set<Int> = Set::new()
    s1.add(1)
    s1.add(2)
    s2.add(2)
    s2.add(1)
    print(s1 == s2)
    print(hash(s1) == hash(s2))
    print((1, "x") == (1, "x"))
    print(hash((1, "x")) == hash((1, "x")))
    let nested: List<Map<String, Int>> = [m1, m1]
    let nested2: List<Map<String, Int>> = [m2, m2]
    print(nested == nested2)
}
`);
  assert.deepEqual(out, ["true", "true", "true", "true", "false", "true", "true", "true", "true", "true", "false"]);
});

test("v0.19 user key types: struct Map/Set keys use hash and eq methods", () => {
  const out = parity(`
struct Key { a: Int, b: String }
fn (k: Key) hash() -> Int { return k.a * 31 + len(k.b) }
fn (k: Key) eq(other: Key) -> Bool { return k.a == other.a && k.b == other.b }

fn main() {
    let k1 = Key { a: 1, b: "x" }
    let k2 = Key { a: 1, b: "x" }
    let k3 = Key { a: 2, b: "y" }
    let m: Map<Key, String> = Map::new()
    m.insert(k1, "one")
    m.insert(k3, "two")
    print(m.get_or(k2, "miss"))
    print(m.get_or(Key { a: 9, b: "z" }, "miss"))
    print(m.contains(k2))
    m.remove(k1)
    print(m.length())
    let s: Set<Key> = Set::new()
    s.add(k1)
    s.add(k2)
    s.add(k3)
    print(s.length())
    print(s.contains(Key { a: 2, b: "y" }))
}
`);
  assert.deepEqual(out, ["one", "miss", "true", "1", "2", "true"]);
});

test("v0.19 user key errors name the missing method", () => {
  const missingHash = 'struct K { x: Int }\nfn main() { let m: Map<K, Int> = Map::new() }';
  assert.equal(errorCode(missingHash), "E0328");
  assert.match(errorMessage(missingHash), /missing method `hash`/);
  assert.equal(wasmErrorCode(missingHash), "E0328");
  const missingEq = 'struct K { x: Int }\nfn (k: K) hash() -> Int { return k.x }\nfn main() { let m: Map<K, Int> = Map::new() }';
  assert.equal(errorCode(missingEq), "E0328");
  assert.match(errorMessage(missingEq), /missing method `eq`/);
  const setKey = 'struct K { x: Int }\nfn main() { let s: Set<K> = Set::new() }';
  assert.equal(errorCode(setKey), "E0328");
  assert.match(errorMessage(setKey), /missing method `hash`/);
  const badKey = 'fn main() { let m: Map<Bool, Int> = Map::new() }';
  assert.equal(errorCode(badKey), "E0328");
});

test("v0.19 first-class functions: anonymous expressions, captures, fields, maps and methods", () => {
  const out = parity(`
struct Counter { step: Int }
fn (c: Counter) add(x: Int) -> Int { return x + c.step }
struct Box { f: fn(Int) -> Int }
fn apply(f: fn(Int) -> Int, x: Int) -> Int { return f(x) }

fn main() {
    let triple = fn (x: Int) -> Int { x * 3 }
    print(apply(triple, 4))
    let base = 10
    let plusBase = fn (x: Int) -> Int { x + base }
    print(plusBase(5))
    let box = Box { f: plusBase }
    print(box.f(7))
    let ctr = Counter { step: 100 }
    let bound = ctr.add
    print(bound(1))
    print(apply(bound, 2))
    let table: Map<String, fn(Int) -> Int> = Map::new()
    table.insert("triple", triple)
    table.insert("bound", bound)
    print(table.get_or("triple", triple)(6))
    print(table.get_or("bound", bound)(6))
    let nums = [1, 2, 3, 4]
    let doubled = nums.map(triple)
    print(doubled[3])
    let evens = nums.filter(fn (v: Int) -> Bool { v % 2 == 0 })
    print(evens[0] + evens[1])
    print(apply(hash, 9))
    print(apply(bound, 5))
}
`);
  assert.deepEqual(out, ["12", "15", "17", "101", "102", "18", "106", "12", "6", "9", "105"]);
});

test("v0.19 first-class function errors stay clear", () => {
  const callInt = 'fn main() { let x = 3; x(2) }';
  assert.equal(errorCode(callInt), "E0304");
  assert.equal(wasmErrorCode(callInt), "E0304");
  const wrongArg = 'fn main() { let f = fn (x: Int) -> Int { x + 1 }; f("no") }';
  assert.equal(errorCode(wrongArg), "E0301");
  assert.equal(wasmErrorCode(wrongArg), "E0301");
});

test("v0.19 Wasm cycle collector stays flat over thousands of garbage cycles", () => {
  const src = (n: number): string => `
struct Node { name: String, kids: List<Node> }
fn main() {
  var i = 0;
  var last = 0;
  while i < ${n} {
    var a = Node { name: "node", kids: [] };
    push(a.kids, a);
    last = len(a.kids);
    i = i + 1;
  }
  print(str(last))
}
`;
  const measure = (n: number): { pages: number; out: string[] } => {
    const bytes = buildWasm("gc.vel", src(n));
    const out: string[] = [];
    const program = instantiateWasm(bytes, (_k, text) => out.push(text));
    (program.instance.exports.main as () => void)();
    const memory = program.instance.exports.memory as WebAssembly.Memory;
    return { pages: memory.buffer.byteLength / 65536, out };
  };
  const small = measure(1200);
  const large = measure(12000);
  assert.deepEqual(small.out, ["1"]);
  assert.deepEqual(large.out, ["1"]);
  assert.ok(large.pages <= small.pages, `pages grew: ${small.pages} -> ${large.pages}`);
  assert.ok(large.pages <= 2, `expected flat small heap, got ${large.pages} pages`);
});

test("v0.19 Wasm cycle collector keeps reachable cycles alive", () => {
  const src = `
struct Node { name: String, kids: List<Node>, tag: Int }
fn main() {
  var live = Node { name: "root", kids: [], tag: 7 };
  push(live.kids, live);
  var i = 0;
  while i < 3000 {
    var a = Node { name: "trash", kids: [], tag: 0 };
    push(a.kids, a);
    i = i + 1;
  }
  print(str(len(live.kids)))
  print(live.name)
  print(str(live.kids[0].tag))
  print(live.kids[0].name)
}
`;
  const wasm = runVelithWasm(src);
  assert.deepEqual(wasm.output, ["1", "root", "7", "root"]);
  const native = runVelith(src);
  assert.deepEqual(wasm.output, lines(native.stdout));
});
