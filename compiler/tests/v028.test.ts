// v0.28 tests: generic functions as values, closures that mutate shared outer
// state, Option/Result ergonomics methods, and the rewritten budget demo.
import assert from "node:assert/strict";
import { test } from "node:test";
import { buildWasm, instantiateWasm } from "../src/driver.ts";
import { runVelith, runVelithWasm, errorCode, errorMessage, wasmErrorCode } from "./helpers.ts";
import { runLeakHarness, type LeakResult } from "./leak_harness.ts";

function lines(stdout: string): string[] {
  return stdout.endsWith("\n") ? stdout.slice(0, -1).split("\n") : stdout.split("\n");
}

function assertBoth(source: string, expected: string[], name = "test.vel"): void {
  const native = runVelith(source, name);
  assert.equal(native.status, 0, native.stderr + "\n" + native.cSource.slice(0, 2000));
  assert.deepEqual(lines(native.stdout), expected);
  const wasm = runVelithWasm(source, name);
  assert.deepEqual(wasm.output, expected);
}

function assertClean(r: LeakResult, label: string, peakLimit = 8 * 1024 * 1024): void {
  assert.equal(r.status, 0, `${label}: harness failed\n${r.stderr}`);
  assert.equal(r.summary.final_live_allocs, 0, `${label}: live allocations left: ${JSON.stringify(r.summary)}`);
  assert.equal(r.summary.final_live_bytes, 0, `${label}: live bytes left: ${JSON.stringify(r.summary)}`);
  assert.ok(r.summary.peak_bytes <= peakLimit, `${label}: peak ${r.summary.peak_bytes} exceeded ${peakLimit}`);
}

const GENERIC_VALUES = `fn identity<T>(x: T) -> T {
    return x
}

fn map_list<T, U>(xs: List<T>, f: fn(T) -> U) -> List<U> {
    let out: List<U> = []
    var i = 0
    while i < len(xs) {
        push(out, f(xs[i]))
        i = i + 1
    }
    return out
}

fn double(x: Int) -> Int {
    return x * 2
}

fn show(x: Int) -> String {
    return "v" + from_int(x)
}

fn apply(x: Int, f: fn(Int) -> Int) -> Int {
    return f(x)
}

fn main() {
    let explicit = identity::<Int>
    let angle = identity<Int>
    let inferred: fn(Int) -> Int = identity
    let inferred_map: fn(List<Int>, fn(Int) -> String) -> List<String> = map_list
    let explicit_map = map_list::<Int, String>
    print(from_int(explicit(4)))
    print(from_int(angle(5)))
    print(from_int(inferred(6)))
    print(from_int(apply(7, identity)))
    print(join(inferred_map([1, 2, 3], show), ","))
    print(join(explicit_map([4, 5], show), ","))
    print(from_int(identity::<Int>(8)))
    print(join(map_list::<Int, String>([2, 3], show), ","))
}
`;

test("v0.28 generic functions work as first-class values with explicit type arguments and expected-type inference on C and Wasm", () => {
  assertBoth(GENERIC_VALUES, ["4", "5", "6", "7", "v1,v2,v3", "v4,v5", "8", "v2,v3"]);
});

test("v0.28 unresolved generic function values keep E0326 with the exact type arguments and a fixed example", () => {
  const src = `fn identity<T>(x: T) -> T {
    return x
}
fn main() {
    let f = identity
    print(from_int(f(1)))
}
`;
  assert.equal(errorCode(src), "E0326");
  assert.equal(wasmErrorCode(src), "E0326");
  const msg = errorMessage(src);
  assert.match(msg, /generic function `identity` needs explicit type arguments/);
  assert.match(msg, /identity::<Int>/);
  assert.match(msg, /let f: fn\(\.\.\.\) -> \.\.\. = identity/);
});

test("v0.28 closures share mutable outer state and two closures see each other's writes on C and Wasm", () => {
  const src = `fn make_account() -> (fn(Int) -> Unit, fn(Int) -> Unit, fn() -> Int) {
    var total = 0
    fn add(n: Int) {
        total = total + n
    }
    fn sub(n: Int) {
        total = total - n
    }
    fn get() -> Int {
        return total
    }
    return (add, sub, get)
}

fn main() {
    let (add, sub, get) = make_account()
    add(10)
    add(5)
    sub(3)
    print(from_int(get()))
    var x = 1
    fn bump() {
        x = x + 4
    }
    bump()
    print(from_int(x))
    bump()
    print(from_int(x))
    let later = fn () -> Int { return x }
    x = 20
    print(from_int(later()))
    let immutable = 7
    fn read_immutable() -> Int { return immutable }
    print(from_int(read_immutable()))
}
`;
  assertBoth(src, ["12", "5", "9", "20", "7"]);
});

test("v0.28 immutable and parameter captures still reject writes with E0318", () => {
  const letWrite = `fn main() {
    let x = 1
    fn inner() { x = 2 }
    inner()
}
`;
  assert.equal(errorCode(letWrite), "E0318");
  assert.equal(wasmErrorCode(letWrite), "E0318");
  const paramWrite = `fn outer(n: Int) {
    fn inner() { n = 2 }
    inner()
}
fn main() { outer(1) }
`;
  assert.equal(errorCode(paramWrite), "E0318");
  assert.equal(wasmErrorCode(paramWrite), "E0318");
});

test("v0.28 C leak harness keeps mutable-closure loops flat and collects closure/cell cycles", () => {
  const flat = `fn make_counter(start: Int) -> fn() -> Int {
    var n = start
    fn next() -> Int {
        n = n + 1
        return n
    }
    return next
}

fn work(reps: Int) -> Int {
    var i = 0
    var total = 0
    while i < reps {
        let f = make_counter(i)
        total = total + f() + f()
        i = i + 1
    }
    return total
}

fn main() {
    print(from_int(work(300)))
}
`;
  const r = runLeakHarness(flat, { name: "v028-closure-flat.vel", reps: 5 });
  assertClean(r, "closure-flat", 4 * 1024 * 1024);
  assert.ok(r.summary.total_allocs > 1500, `expected many allocations: ${JSON.stringify(r.summary)}`);

  const cycles = `fn make_cycle(i: Int) -> Int {
    var fs: List<fn() -> Int> = []
    var n = 0
    fn f() -> Int {
        n = n + 1
        return len(fs) + n - n
    }
    push(fs, f)
    return n + i - i
}

fn work(reps: Int) -> Int {
    var i = 0
    var total = 0
    while i < reps {
        total = total + make_cycle(i)
        i = i + 1
    }
    return total
}

fn main() {
    print(from_int(work(100)))
}
`;
  const c = runLeakHarness(cycles, { name: "v028-closure-cycles.vel", reps: 3 });
  assertClean(c, "closure-cycles", 4 * 1024 * 1024);
});

test("v0.28 Wasm memory stays flat over long loops of mutable closures and closure/cell cycles", () => {
  const flatSrc = `fn make_counter(start: Int) -> fn() -> Int {
    var n = start
    fn next() -> Int {
        n = n + 1
        return n
    }
    return next
}

fn work(reps: Int) -> Int {
    var i = 0
    var total = 0
    while i < reps {
        let f = make_counter(i)
        total = total + f() + f()
        i = i + 1
    }
    return total
}

fn main() { print(from_int(work(100))) }
`;
  const bytes = buildWasm("v028-closure-flat.vel", flatSrc);
  const out: string[] = [];
  const p = instantiateWasm(bytes, (_k, text) => out.push(text));
  const work = p.instance.exports.work as (n: bigint) => bigint;
  const memory = p.instance.exports.memory as WebAssembly.Memory;
  const first = work(100n);
  const warm = memory.buffer.byteLength;
  for (let k = 0; k < 5; k++) work(10000n);
  const after = memory.buffer.byteLength;
  assert.equal(after, warm, `closure loop grew memory from ${warm} to ${after}`);
  assert.equal(work(100n), first);
  assert.ok(after <= 1024 * 1024, `closure loop heap too large: ${after}`);
  (p.instance.exports.main as () => void)();
  assert.deepEqual(out, [first.toString()]);

  const cycleSrc = `fn make_cycle(i: Int) -> Int {
    var fs: List<fn() -> Int> = []
    var n = 0
    fn f() -> Int {
        n = n + 1
        return len(fs) + n - n
    }
    push(fs, f)
    return n + i - i
}

fn work(reps: Int) -> Int {
    var i = 0
    var total = 0
    while i < reps {
        total = total + make_cycle(i)
        i = i + 1
    }
    return total
}

fn main() { print(from_int(work(100))) }
`;
  const cbytes = buildWasm("v028-closure-cycles.vel", cycleSrc);
  const cout: string[] = [];
  const cp = instantiateWasm(cbytes, (_k, text) => cout.push(text));
  const cwork = cp.instance.exports.work as (n: bigint) => bigint;
  const cmem = cp.instance.exports.memory as WebAssembly.Memory;
  const cfirst = cwork(100n);
  cwork(4000n);
  const cwarm = cmem.buffer.byteLength;
  for (let k = 0; k < 5; k++) cwork(4000n);
  const cafter = cmem.buffer.byteLength;
  assert.equal(cafter, cwarm, `closure cycle loop grew memory from ${cwarm} to ${cafter}`);
  assert.ok(cafter <= 2 * 1024 * 1024, `closure cycle loop heap too large: ${cafter}`);
  assert.equal(cwork(100n), cfirst);
  (cp.instance.exports.main as () => void)();
  assert.deepEqual(cout, [cfirst.toString()]);
});

const OPTION_RESULT = `fn double(x: Int) -> Int {
    return x * 2
}

fn need_positive(x: Int) -> Option<Int> {
    if x > 0 {
        return Some(x)
    }
    return None
}

fn maybe_halve(x: Int) -> Result<Int, String> {
    if x % 2 == 0 {
        return Ok(x / 2)
    }
    return Err("odd")
}

fn error_len(message: String) -> Int {
    return len(message)
}

fn lookup(values: Map<String, Int>, key: String) -> Result<Int, String> {
    let found = values.get(key).ok_or("missing key " + key)?
    return Ok(found * 2)
}

fn first_positive(values: List<Int>) -> Option<Int> {
    if len(values) == 0 {
        return None
    }
    let found = need_positive(values[0])?
    return Some(found)
}

fn main() {
    let some: Option<Int> = Some(3)
    let none: Option<Int> = None
    print(from_int(some.unwrap_or(9)))
    print(from_int(none.unwrap_or(9)))
    print(from_int(some.map(double).unwrap_or(0)))
    print(from_int(none.map(double).unwrap_or(0)))
    print(from_int(some.and_then(need_positive).unwrap_or(0)))
    if some.is_some() {
        print("some")
    }
    if none.is_none() {
        print("none")
    }
    let missing: Result<Int, String> = none.ok_or("missing")
    print(from_int(missing.unwrap_or(5)))
    print(from_int(missing.map_err(error_len).unwrap_or(0)))
    let ok: Result<Int, String> = Ok(4)
    let bad: Result<Int, String> = Err("bad")
    print(from_int(ok.unwrap_or(0)))
    print(from_int(bad.unwrap_or(6)))
    print(from_int(ok.map(double).unwrap_or(0)))
    print(from_int(ok.and_then(maybe_halve).unwrap_or(0)))
    print(from_int(bad.and_then(maybe_halve).unwrap_or(8)))
    print(from_int(ok.map_err(error_len).unwrap_or(0)))
    print(from_int(bad.map_err(error_len).unwrap_or(7)))
    if ok.is_ok() {
        print("ok")
    }
    if bad.is_err() {
        print("err")
    }
    let parsed = Ok(10)
    let checked: Result<Int, String> = parsed.and_then(maybe_halve)?
    print(from_int(checked))
    print(from_int(lookup(Map::new(), "k").unwrap_or(1)))
    print(from_int(lookup(Map::new(), "k").map_err(error_len).unwrap_or(2)))
    print(from_int(first_positive([]).unwrap_or(3)))
}
`;

test("v0.28 Option and Result ergonomics methods work with ? on C and Wasm", () => {
  // The final function returns Result; keep `?` in a helper and print from main.
  const src = OPTION_RESULT.replace(
    '    let parsed = Ok(10)\n    let checked: Result<Int, String> = parsed.and_then(maybe_halve)?\n    print(from_int(checked))',
    '    let parsed: Result<Int, String> = Ok(10)\n    print(from_int(parsed.and_then(maybe_halve).unwrap_or(0)))',
  );
  assertBoth(src, [
    "3", "9", "6", "0", "3", "some", "none", "5", "0", "4", "6", "8", "2", "8", "4", "7", "ok", "err", "5", "1", "2", "3",
  ]);
});

test("v0.28 ? propagates Result from ok_or and Option from ? after methods", () => {
  const src = `fn lookup(values: Map<String, Int>, key: String) -> Result<Int, String> {
    let found = values.get(key).ok_or("missing key " + key)?
    return Ok(found * 2)
}

fn double(x: Int) -> Int {
    return x * 2
}

fn main() {
    let values: Map<String, Int> = Map::new()
    values.insert("a", 4)
    print(from_int(lookup(values, "a").unwrap_or(0)))
    print(lookup(values, "b").map_err(len).unwrap_or(99))
    let bad = lookup(values, "b").map(double)
    print(from_int(bad.unwrap_or(12)))
}
`;
  assertBoth(src, ["8", "99", "12"]);
});

test("v0.28 Option/Result method diagnostics name the available methods", () => {
  const mapErrOption = "fn main() { let x: Option<Int> = None; x.map_err(fn (s: Int) -> Int { s }) }\n";
  assert.equal(errorCode(mapErrOption), "E0320");
  assert.equal(wasmErrorCode(mapErrOption), "E0320");
  assert.match(errorMessage(mapErrOption), /Option has no error value/);
  assert.equal(errorCode('fn main() { let x: Option<Int> = None; x.unwrap_or() }\n'), "E0303");
  assert.equal(errorCode('fn main() { let x: Result<Int, String> = Ok(1); x.is_ok(1) }\n'), "E0303");
});
