// v0.16 tests: Map<K, V> and Set<T>, diagnostics, flat Wasm memory, formatter/linter and real apps.
import assert from "node:assert/strict";
import { test } from "node:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildWasm, instantiateWasm } from "../src/driver.ts";
import { formatSource } from "../src/formatter.ts";
import { lintSource } from "../src/linter.ts";
import { errorCode, errorMessage, runVelith, runVelithWasm } from "./helpers.ts";

const ROOT = fileURLToPath(new URL("../../", import.meta.url));

test("v0.16 Map and Set work on C and Wasm with insertion order and all methods", () => {
  const source = `fn make_map() -> Map<String, Int> {
    let m: Map<String, Int> = Map::new()
    m.insert("a", 1)
    return m
}

fn main() {
    let m: Map<String, Int> = Map::new()
    print(to_string(m.is_empty()) + " " + from_int(m.length()))
    print(to_string(m.contains("a")))
    m.insert("a", 1)
    m.insert("b", 2)
    m.insert("a", 3)
    print("len " + from_int(m.length()))
    print("or " + from_int(m.get_or("a", 0)) + " " + from_int(m.get_or("q", -1)))
    match m.get("b") {
        Some(v) => print("get b " + from_int(v)),
        None => print("get b none"),
    }
    match m.get("q") {
        Some(v) => print("get q " + from_int(v)),
        None => print("get q none"),
    }
    let ks = m.keys()
    print("keys " + join(ks, ","))
    let vs = m.values()
    print("values " + from_int(vs[0]) + "," + from_int(vs[1]))
    let removed = match m.remove("a") {
        Some(v) => v,
        None => -1,
    }
    print("removed " + from_int(removed))
    match m.remove("a") {
        Some(v) => print("again " + from_int(v)),
        None => print("again none"),
    }
    print("after " + from_int(m.length()) + " " + to_string(m.contains("a")))
    m.insert("c", 9)
    m.clear()
    print("clear " + to_string(m.is_empty()) + " " + from_int(m.length()) + " " + from_int(len(m.keys())))

    let ids: Map<Int, String> = Map::new()
    ids.insert(2, "two")
    ids.insert(1, "one")
    ids.insert(2, "TWO")
    print("int " + ids.get_or(2, "?") + " " + ids.get_or(1, "?") + " " + to_string(ids.contains(3)))

    let f: Map<Float, Int> = Map::new()
    f.insert(1.5, 10)
    f.insert(-2.0, 20)
    f.insert(1.5, 11)
    print("float " + from_int(f.length()) + " " + from_int(f.get_or(-2.0, 0)) + " " + from_int(f.get_or(1.5, 0)))

    let out: Map<Int, String> = Map::new()
    out.insert(5, "five")
    out.insert(6, "six")
    for k in out.keys() {
        print("for " + from_int(k) + " " + out.get_or(k, "?"))
    }

    let s: Set<String> = Set::new()
    print("empty " + to_string(s.length() == 0))
    s.add("x")
    s.add("y")
    s.add("x")
    let before_remove = s.length()
    let has_y = s.contains("y")
    let first_remove = s.remove("x")
    let second_remove = s.remove("x")
    print("set " + from_int(before_remove) + " " + to_string(has_y) + " " + to_string(first_remove) + " " + to_string(second_remove))
    print("setlist " + join(s.to_list(), ","))
    s.clear()
    print("setclear " + from_int(s.length()) + " " + to_string(s.contains("y")))

    let si: Set<Int> = Set::new()
    si.add(4)
    si.add(-1)
    si.add(4)
    let si_list = si.to_list()
    print("setint " + from_int(si.length()) + " " + from_int(si_list[0]) + " " + from_int(si_list[1]))
    let sf: Set<Float> = Set::new()
    sf.add(0.5)
    sf.add(1.5)
    sf.remove(0.5)
    let sl = sf.to_list()
    print("setfloat " + from_int(sf.length()) + " " + str(sl[0]))

    let a = make_map()
    let b = a
    b.insert("z", 9)
    print("shared " + from_int(a.length()) + " " + from_int(a.get_or("z", 0)))

    let big: Map<Int, Int> = Map::new()
    var i = 0
    while i < 40 {
        big.insert(i, i * 2)
        i = i + 1
    }
    var sum = 0
    for k in big.keys() {
        sum = sum + k
    }
    let first_keys = big.keys()
    print("big " + from_int(big.length()) + " " + from_int(sum) + " " + from_int(first_keys[0]) + " " + from_int(first_keys[39]))
    i = 0
    while i < 40 {
        if i % 3 == 0 {
            big.remove(i)
        }
        i = i + 1
    }
    let bk = big.keys()
    print("big2 " + from_int(big.length()) + " " + from_int(bk[0]) + " " + from_int(bk[len(bk) - 1]))
}
`;
  const expected = [
    "true 0",
    "false",
    "len 2",
    "or 3 -1",
    "get b 2",
    "get q none",
    "keys a,b",
    "values 3,2",
    "removed 3",
    "again none",
    "after 1 false",
    "clear true 0 0",
    "int TWO one false",
    "float 2 20 11",
    "for 5 five",
    "for 6 six",
    "empty true",
    "set 2 true true false",
    "setlist y",
    "setclear 0 false",
    "setint 2 4 -1",
    "setfloat 1 1.5",
    "shared 2 9",
    "big 40 780 0 39",
    "big2 26 1 38",
  ];
  const native = runVelith(source, "v016.vel");
  assert.equal(native.status, 0, native.stderr);
  assert.deepEqual(native.stdout.trimEnd().split("\n"), expected);
  const wasm = runVelithWasm(source, "v016.vel");
  assert.deepEqual(wasm.output, expected);
});

test("v0.16 Map and Set Wasm memory stays flat over 100,000 create/insert/remove/drop iterations", () => {
  const source = `fn work_map(n: Int) -> Int {
    var i = 0
    var total = 0
    while i < n {
        let m: Map<String, String> = Map::new()
        let k = "key-" + from_int(i)
        m.insert(k, "value-" + from_int(i))
        m.insert(k, "second-" + from_int(i))
        if m.contains(k) {
            total = total + m.length()
        }
        let ks = m.keys()
        let vs = m.values()
        total = total + len(ks) + len(vs)
        let old = match m.remove(k) {
            Some(v) => len(v),
            None => 1000,
        }
        total = total + old
        i = i + 1
    }
    return total
}

fn work_set(n: Int) -> Int {
    var i = 0
    var total = 0
    while i < n {
        let s: Set<String> = Set::new()
        let k = "set-" + from_int(i)
        s.add(k)
        s.add(k)
        if s.contains(k) {
            total = total + s.length()
        }
        let xs = s.to_list()
        total = total + len(xs)
        if s.remove(k) {
            total = total + len(k)
        }
        i = i + 1
    }
    return total
}

fn main() {
    print(work_map(10) + work_set(10))
}
`;
  const bytes = buildWasm("v016-memory.vel", source);
  const program = instantiateWasm(bytes, () => {});
  const memory = program.instance.exports.memory as WebAssembly.Memory;
  for (const name of ["work_map", "work_set"]) {
    const work = program.instance.exports[name] as (n: bigint) => bigint;
    const first = work(1000n);
    const warm = memory.buffer.byteLength;
    for (let k = 0; k < 5; k++) work(20000n);
    const after = memory.buffer.byteLength;
    assert.equal(after, warm, `${name}: memory grew from ${warm} to ${after} bytes over 100000 iterations`);
    assert.equal(work(1000n), first, `${name}: repeated work returns the same result`);
    assert.ok(after <= 1024 * 1024, `${name}: heap should stay small, got ${after} bytes`);
  }
  const native = runVelith(source, "v016-memory.vel");
  assert.equal(native.status, 0, native.stderr);
  const lines = runVelithWasm(source, "v016-memory.vel").output;
  assert.deepEqual(lines, native.stdout.trimEnd().split("\n"));
});

test("v0.16 Map and Set diagnostics are clear for bad keys, methods, arguments and loops", () => {
  for (const [src, pattern] of [
    ['fn main() {\n    let m: Map<Bool, Int> = Map::new()\n}\n', /E0328[\s\S]*Map keys must be `String`, `Int` or `Float`, found `Bool`[\s\S]*help: use a `String`, `Int` or `Float` key type/],
    ["fn main() {\n    let s: Set<List<Int>> = Set::new()\n}\n", /E0328[\s\S]*Set keys must be `String`, `Int` or `Float`, found `List<Int>`/],
    ["struct Key { id: Int }\nfn main() {\n    let m: Map<Key, Int> = Map::new()\n}\n", /E0328[\s\S]*found `Key`/],
    ["fn main() {\n    let m: Map<String, Int> = Map::new()\n    m.insert(1, 2)\n}\n", /E0301[\s\S]*expected `String`, found `Int`[\s\S]*argument 1 of `Map.insert`/],
    ['fn main() {\n    let m: Map<String, Int> = Map::new()\n    let x = m.get("a") + 1\n}\n', /E0301[\s\S]*expected `Option<Int>`, found `Int`/],
    ["fn main() {\n    let m: Map<String, Int> = Map::new()\n    m.push(1)\n}\n", /E0320[\s\S]*`Map<String, Int>` has no method `push`[\s\S]*methods of Map: insert, get, get_or, remove, contains, length, is_empty, clear, keys, values/],
    ['fn main() {\n    let s: Set<String> = Set::new()\n    s.insert("a")\n}\n', /E0320[\s\S]*`Set<String>` has no method `insert`[\s\S]*methods of Set: add, remove, contains, length, clear, to_list/],
    ["fn main() {\n    let m: Map<String, Int> = Map::new()\n    for x in m { print(x) }\n}\n", /E0301[\s\S]*must be a `List`, found `Map<String, Int>`[\s\S]*iterate with `for key in map.keys\(\)`/],
    ["fn main() {\n    let m: Map<String> = Map::new()\n}\n", /E0323[\s\S]*`Map` needs two type arguments/],
    ["fn main() {\n    let s: Set = Set::new()\n}\n", /E0323[\s\S]*`Set` needs one type argument/],
    ["fn main() {\n    let s: Set<Bool> = Set::new()\n    s.add(true)\n}\n", /E0328[\s\S]*Set keys must be `String`, `Int` or `Float`, found `Bool`/],
  ] as Array<[string, RegExp]>) {
    assert.match(errorMessage(src), pattern);
  }
  assert.equal(errorCode('fn main() {\n    let m: Map<Bool, Int> = Map::new()\n}\n'), "E0328");
  assert.equal(errorCode('fn main() {\n    let m: Map<String, Int> = Map::new()\n    m.insert("a")\n}\n'), "E0303");
  assert.equal(errorCode('fn main() {\n    let s: Set<Int> = Set::new()\n    s.add("x")\n}\n'), "E0301");
});

test("v0.16 formatter and linter support Map and Set", () => {
  const source = `fn main() {
  let counts: Map<String, Int> = Map::new()
  counts.insert("a", 1)
  let old = counts.get_or("a", 0)
  let found = match counts.get("a") {
    Some(v) => from_int(v),
    None => "none",
  }
  let removed = match counts.remove("a") {
    Some(v) => from_int(v),
    None => "none",
  }
  let keys = counts.keys()
  let values = counts.values()
  let empty = counts.is_empty()
  let seen: Set<String> = Set::new()
  seen.add("a")
  let has = seen.contains("a")
  let list = seen.to_list()
  for key in keys {
    print(key + " " + from_int(old))
  }
  seen.clear()
  counts.clear()
  print(
    to_string(empty) + " " + to_string(has) + " " + from_int(len(values)) + " " + from_int(len(list)) +
        found + removed,
  )
}
`;
  const once = formatSource("new.vel", source);
  assert.ok(once.includes("let counts: Map<String, Int> = Map::new()"), once);
  assert.ok(once.includes("let seen: Set<String> = Set::new()"), once);
  assert.ok(once.includes('counts.insert("a", 1)'), once);
  assert.ok(once.includes('counts.get_or("a", 0)'), once);
  assert.ok(once.includes("for key in keys"), once);
  assert.equal(formatSource("new.vel", once), once, "formatter is idempotent");
  const diags = lintSource("new.vel", once);
  assert.ok(!diags.some((d) => d.message.includes("Map") || d.message.includes("Set") || d.message.includes("`found`") || d.message.includes("`removed`") || d.message.includes("`counts`") || d.message.includes("`seen`")), JSON.stringify(diags));
});

test("v0.16 real code uses Map and Set: todo, budget, wordfreq and playground", () => {
  const todo = readFileSync(join(ROOT, "examples", "todo", "src", "main.vel"), "utf8");
  assert.match(todo, /Map<Int, Int>/);
  assert.match(todo, /fn id_index\(items: json::Json, id: Int\) -> Int/);
  assert.match(todo, /ids\.insert\(i \+ 1, i\)/);
  assert.match(todo, /ids\.get\(id\)/);

  const budget = readFileSync(join(ROOT, "demos", "budget.vel"), "utf8");
  assert.match(budget, /Map<String, Float>/);
  assert.match(budget, /totals\.get_or\(e\.category, 0\.0\)/);
  assert.match(budget, /totals\.insert\(e\.category, prior \+ e\.amount\)/);
  assert.match(budget, /totals\.get_or\("Food", 0\.0\)/);

  const wordfreq = readFileSync(join(ROOT, "demos", "wordfreq.vel"), "utf8");
  assert.match(wordfreq, /Map<String, Int>/);
  assert.match(wordfreq, /Set<String>/);
  assert.match(wordfreq, /fn analyze\(text: String\) -> String/);
  const native = runVelith(wordfreq, "wordfreq.vel");
  assert.equal(native.status, 0, native.stderr);
  const wasm = runVelithWasm(wordfreq, "wordfreq.vel");
  assert.equal(wasm.output.join("\n"), native.stdout.trimEnd());
  const report = wasm.output.join("\n").split("\n");
  assert.equal(report[0], "Words: 23");
  assert.equal(report[1], "Unique: 14");
  assert.equal(report[2], "Repeated: 5");
  assert.ok(report.includes("1. fox - 4"));
  assert.ok(report.includes("2. the - 4"));

  const collections = readFileSync(join(ROOT, "examples", "playground", "collections.vel"), "utf8");
  assert.match(collections, /Map<String, Int>/);
  assert.match(collections, /Set<String>/);
  const play = runVelithWasm(collections, "collections.vel").output;
  assert.deepEqual(play.slice(0, 8), [
    "words: 3",
    "red = 3",
    "blue = 2",
    "green = 1",
    "unique: 3",
    "red, blue, green",
    "lookup 2: two",
    "has 3: false",
  ]);
  const playground = readFileSync(join(ROOT, "scripts", "build_playground.mjs"), "utf8");
  assert.ok(playground.includes('id: "collections"') && playground.includes("Map and Set"));
  const page = readFileSync(join(ROOT, "docs", "wordfreq.html"), "utf8");
  for (const needle of ["wordfreq.wasm", "wordfreq.vel", "wordfreq-text", "wordfreq-run", "wordfreq-output", "style.css", "Velith.initTheme()", "Map&lt;String, Int&gt;", "Set&lt;String&gt;"]) {
    assert.ok(page.includes(needle), `wordfreq.html contains ${needle}`);
  }
  assert.ok(readFileSync(join(ROOT, "docs", "index.html"), "utf8").includes('href="wordfreq.html"'), "index links the word frequency page");
});
