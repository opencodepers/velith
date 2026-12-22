// v0.17 tests: C reference counting, cycle collector, counting-allocator leak harness and stress case.
import assert from "node:assert/strict";
import { test } from "node:test";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { loadProject } from "../src/manifest.ts";
import { runVelith, runVelithWasm } from "./helpers.ts";
import { runLeakHarness, type LeakResult } from "./leak_harness.ts";

const ROOT = fileURLToPath(new URL("../../", import.meta.url));

function assertClean(r: LeakResult, label: string, peakLimit = 8 * 1024 * 1024): void {
  assert.equal(r.status, 0, `${label}: harness failed\n${r.stderr}`);
  assert.equal(r.summary.final_live_allocs, 0, `${label}: live allocations left: ${JSON.stringify(r.summary)}`);
  assert.equal(r.summary.final_live_bytes, 0, `${label}: live bytes left: ${JSON.stringify(r.summary)}`);
  assert.ok(r.summary.peak_bytes <= peakLimit, `${label}: peak ${r.summary.peak_bytes} exceeded ${peakLimit}`);
}

const STRINGS = `fn work(n: Int) -> Int {
    var i = 0
    var total = 0
    while i < n {
        let s = "pre-" + from_int(i) + "-suffix"
        let t = trim("  " + upper(s) + "  ")
        let parts = split(t, "-")
        let joined = join(parts, "/")
        let rep = replace(joined, "pre", "POST")
        total = total + len(rep) + len(lower(rep)) + len(slice(rep, 0, 3)) + len(char_at(rep, 0)) + len(from_codepoint(65))
        if contains(rep, "POST") {
            total = total + 1
        }
        total = total + index_of(rep, "/") + 1
        if starts_with(rep, "POST") && ends_with(rep, "SUFFIX") {
            total = total + 1
        }
        i = i + 1
    }
    return total
}
fn main() {
    print(work(300))
}
`;

const LISTS = `fn work(n: Int) -> Int {
    fn nonempty(s: String) -> Bool { return len(s) > 0 }
    var i = 0
    var total = 0
    while i < n {
        let xs: List<String> = ["a", from_int(i), "c"]
        push(xs, "d")
        let y = pop(xs)
        insert(xs, 0, "z")
        let r = remove_at(xs, 1)
        let rev = reverse(xs)
        let srt = sort(xs)
        let sl = slice(xs, 0, 2)
        let found = find(xs, nonempty)
        total = total + len(xs) + len(y) + len(r) + len(rev) + len(srt) + len(sl) + len(join(rev, ",")) + found
        i = i + 1
    }
    return total
}
fn main() {
    print(work(300))
}
`;

const MAPS = `fn work(n: Int) -> Int {
    var i = 0
    var total = 0
    while i < n {
        let m: Map<String, String> = Map::new()
        let k = "k-" + from_int(i)
        m.insert(k, "v-" + from_int(i))
        m.insert(k, "w-" + from_int(i))
        let got = m.get_or(k, "none")
        let has = m.contains("missing")
        let ks = m.keys()
        let vs = m.values()
        let removed = match m.remove(k) {
            Some(v) => len(v),
            None => 999,
        }
        m.insert("x" + from_int(i), "y")
        m.clear()
        total = total + len(got) + len(ks) + len(vs) + removed + m.length()
        if has {
            total = total + 100
        } else {
            total = total + 1
        }
        i = i + 1
    }
    return total
}
fn main() {
    print(work(300))
}
`;

const SETS = `fn work(n: Int) -> Int {
    var i = 0
    var total = 0
    while i < n {
        let s: Set<String> = Set::new()
        let k = "set-" + from_int(i)
        s.add(k)
        s.add(k)
        s.add("other-" + from_int(i))
        let xs = s.to_list()
        let has = s.contains(k)
        let removed = s.remove(k)
        total = total + s.length() + len(xs) + len(join(xs, ","))
        if has && removed {
            total = total + 1
        }
        s.clear()
        total = total + s.length()
        i = i + 1
    }
    return total
}
fn main() {
    print(work(300))
}
`;

const CLOSURES = `fn work(n: Int) -> Int {
    var i = 0
    var total = 0
    while i < n {
        let prefix = "cap-" + from_int(i)
        fn add_suffix(x: String) -> String { return prefix + ":" + x }
        fn positive(x: Int) -> Bool { return x > 0 }
        fn join_item(acc: String, item: String) -> String { return acc + "-" + item }
        let xs = ["a", "b", "c"]
        let ys = map(xs, add_suffix)
        let kept = filter([-1, 0, 2, 3], positive)
        let folded = fold(ys, prefix, join_item)
        let f: fn(String) -> String = add_suffix
        let called = f("z")
        total = total + len(folded) + len(kept) + len(called) + len(join(ys, ","))
        i = i + 1
    }
    return total
}
fn main() {
    print(work(300))
}
`;

const STRUCT_ENUM = `enum Shape {
    Named(String),
    Pair(String, List<String>),
    Empty,
}

struct Item {
    name: String,
    tags: List<String>,
    shape: Shape,
}

fn describe(s: Shape) -> String {
    return match s {
        Shape::Named(n) => "named:" + n,
        Shape::Pair(n, xs) => "pair:" + n + ":" + join(xs, ","),
        Shape::Empty => "empty",
    }
}

fn work(n: Int) -> Int {
    var i = 0
    var total = 0
    while i < n {
        var item = Item { name: "item-" + from_int(i), tags: ["a", "b"], shape: Shape::Named("n" + from_int(i)) }
        total = total + len(describe(item.shape))
        item.name = "renamed-" + from_int(i)
        item.shape = Shape::Pair("p" + from_int(i), split("x-y-z", "-"))
        total = total + len(describe(item.shape)) + len(item.name) + len(item.tags)
        let copy = item
        total = total + len(copy.name) + len(describe(copy.shape))
        i = i + 1
    }
    return total
}
fn main() {
    print(work(300))
}
`;

const CYCLES = `struct Node {
    value: String,
    children: List<Node>,
}

struct MNode {
    name: String,
    kids: Map<String, MNode>,
}

fn make_list_cycle(i: Int) -> Int {
    let xs: List<Node> = []
    let node = Node { value: "cycle-" + from_int(i), children: xs }
    push(xs, node)
    let child = Node { value: "child-" + from_int(i), children: xs }
    push(xs, child)
    return len(xs)
}

fn make_map_cycle(i: Int) -> Int {
    let kids: Map<String, MNode> = Map::new()
    let node = MNode { name: "m-" + from_int(i), kids: kids }
    kids.insert("self", node)
    return kids.length()
}

fn make_closure_cycle(i: Int) -> Int {
    let fs: List<fn(Int) -> Int> = []
    fn f(x: Int) -> Int { return x + len(fs) + i - i }
    push(fs, f)
    return len(fs)
}

fn main() {
    var i = 0
    var total = 0
    while i < 5000 {
        total = total + make_list_cycle(i) + make_map_cycle(i) + make_closure_cycle(i)
        i = i + 1
    }
    print(total)
}
`;

const JSON_WORK = `import std::json as json

fn work(n: Int) -> Int {
    var i = 0
    var total = 0
    while i < n {
        let text = "\\{\\"name\\":\\"Ada\\",\\"age\\":" + from_int(i) + ",\\"tags\\":[\\"a\\",\\"b\\"],\\"nested\\":\\{\\"x\\":1.5\\}\\}"
        let doc = json::parse(text).unwrap()
        let edited = json::set(doc, "name", json::string("Grace"))
        let s = json::serialize(edited)
        let doc2 = json::parse(s).unwrap()
        total = total + len(s) + json::as_int(json::get(doc2, "age"))
        i = i + 1
    }
    return total
}
fn main() {
    print(work(200))
}
`;

const STRESS = `fn work(n: Int) -> Int {
    var i = 0
    var total = 0
    while i < n {
        let s = "x" + from_int(i)
        let xs: List<String> = [s, "tail"]
        let m: Map<String, Int> = Map::new()
        m.insert(s, len(s))
        let got = m.get_or(s, 0)
        total = total + len(xs) + got
        i = i + 1
    }
    return total
}
fn main() {
    print(work(1000000))
}
`;

test("v0.17 C leak harness: strings, lists, maps and sets stay flat in loops", () => {
  for (const [label, source] of [
    ["strings", STRINGS],
    ["lists", LISTS],
    ["maps", MAPS],
    ["sets", SETS],
  ] as Array<[string, string]>) {
    const r = runLeakHarness(source, { name: `v017-${label}.vel`, reps: 10 });
    assertClean(r, label);
  }
});

test("v0.17 C leak harness: closures, structs, enums and nested values stay flat", () => {
  for (const [label, source] of [
    ["closures", CLOSURES],
    ["struct-enum", STRUCT_ENUM],
  ] as Array<[string, string]>) {
    const r = runLeakHarness(source, { name: `v017-${label}.vel`, reps: 10 });
    assertClean(r, label);
  }
});

test("v0.17 C cycle collector frees recursive list, map and closure cycles in a long loop", () => {
  const r = runLeakHarness(CYCLES, { name: "v017-cycles.vel", reps: 3, argv: [] });
  assertClean(r, "cycles", 4 * 1024 * 1024);
  assert.ok(r.summary.total_allocs > 100000, `cycles workload should allocate a lot: ${JSON.stringify(r.summary)}`);
});

test("v0.17 C cycle collector keeps reachable cycles alive and releases garbage-to-live edges", () => {
  const source = `struct Node {
    value: String,
    children: List<Node>,
}

fn make_cycle_with_shared(i: Int) -> String {
    let xs: List<Node> = []
    let v = "shared-" + from_int(i)
    let node = Node { value: v, children: xs }
    push(xs, node)
    return xs[0].value
}

fn main() {
    let xs: List<Node> = []
    let node = Node { value: "alive", children: xs }
    push(xs, node)
    var i = 0
    var total = 0
    while i < 3000 {
        let noise = "noise-" + from_int(i)
        let shared = make_cycle_with_shared(i)
        total = total + len(noise) + len(shared)
        i = i + 1
    }
    print(xs[0].value + " " + from_int(len(xs)) + " " + from_int(total))
}
`;
  const r = runLeakHarness(source, { name: "v017-cycle-live.vel", reps: 3 });
  assertClean(r, "cycle-live", 4 * 1024 * 1024);
  assert.match(r.stdout, /^alive 1 \d+\n(alive 1 \d+\n)*$/);
});

test("v0.17 C leak harness: JSON parse/serialize and the todo app stay flat", () => {
  const json = runLeakHarness(JSON_WORK, { name: "v017-json.vel", reps: 6 });
  assertClean(json, "json", 16 * 1024 * 1024);

  const dir = mkdtempSync(join(tmpdir(), "velith-v017-todo-"));
  try {
    const dataFile = join(dir, "todo.json");
    writeFileSync(dataFile, '[{"title":"Buy milk","done":false},{"title":"Pay rent","done":true}]\n');
    const project = loadProject(join(ROOT, "examples", "todo"));
    const source = readFileSync(project.root.entry, "utf8");
    const todo = runLeakHarness(source, {
      name: project.root.entry,
      modules: project.modules,
      argv: ["--file", dataFile, "list"],
      reps: 20,
    });
    assertClean(todo, "todo");
    assert.match(todo.stdout, /Buy milk/);
    assert.match(todo.stdout, /Pay rent/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("v0.17 C 1,000,000-iteration create/drop stress case stays bounded and ends at zero live bytes", () => {
  const r = runLeakHarness(STRESS, { name: "v017-stress.vel", reps: 1 });
  assertClean(r, "stress", 8 * 1024 * 1024);
  console.log(`v0.17 stress (1,000,000 iterations): peak_bytes=${r.summary.peak_bytes} final_live_bytes=${r.summary.final_live_bytes} final_live_allocs=${r.summary.final_live_allocs} total_allocs=${r.summary.total_allocs}`);
});

test("v0.17 memory ownership semantics match on C and Wasm", () => {
  const source = `import std::json as json

struct Node {
    value: String,
    children: List<Node>,
}

struct Holder {
    name: String,
    tags: List<String>,
}

enum Kind {
    Named(String),
    Pair(Int, String),
}

fn describe(k: Kind) -> String {
    return match k {
        Kind::Named(s) => "named:" + s,
        Kind::Pair(n, s) => "pair:" + from_int(n) + ":" + s,
    }
}

fn main() {
    var h = Holder { name: "first", tags: ["a", "b"] }
    let copy = h
    h.name = "second"
    push(h.tags, "c")
    print(h.name + " " + join(h.tags, ","))
    print(copy.name + " " + join(copy.tags, ","))
    let kinds: List<Kind> = [Kind::Named("x"), Kind::Pair(2, "y")]
    for k in kinds {
        print(describe(k))
    }
    let m: Map<String, List<String>> = Map::new()
    m.insert("k", ["one", "two"])
    let got = m.get_or("k", ["none"])
    print(join(got, "+"))
    let s: Set<String> = Set::new()
    s.add("b")
    s.add("a")
    s.add("b")
    print(join(s.to_list(), "-"))
    let leaf = Node { value: "leaf", children: [] }
    let root = Node { value: "root", children: [leaf] }
    print(root.children[0].value)
    let xs = ["x", "y"]
    fn bang(v: String) -> String { return v + "!" }
    let ys = map(xs, bang)
    print(join(ys, ""))
    let doc = json::parse("\\{\\"a\\":1,\\"b\\":[true,null]\\}").unwrap()
    print(json::serialize(doc))
}
`;
  const native = runVelith(source, "v017-parity.vel");
  assert.equal(native.status, 0, native.stderr);
  const wasm = runVelithWasm(source, "v017-parity.vel");
  assert.deepEqual(wasm.output, native.stdout.trimEnd().split("\n"));
});
