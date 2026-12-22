import assert from "node:assert/strict";
import { test } from "node:test";
import { runVelith, runVelithWasm } from "./helpers.ts";

const SORT_PROGRAM = `struct Item {
    key: Int,
    id: Int,
}

fn less_item(a: Item, b: Item) -> Bool {
    return a.key < b.key
}

fn is_sorted(xs: List<Int>) -> Bool {
    var i = 1
    while i < len(xs) {
        if xs[i - 1] > xs[i] {
            return false
        }
        i = i + 1
    }
    return true
}

fn is_stable_sorted(xs: List<Item>) -> Bool {
    var i = 0
    var prevKey = -1
    var prevId = -1
    while i < len(xs) {
        let it = xs[i]
        if it.key < prevKey {
            return false
        }
        if it.key == prevKey && it.id <= prevId {
            return false
        }
        prevKey = it.key
        prevId = it.id
        i = i + 1
    }
    return true
}

fn main() {
    let n = 200000
    let mixed: List<Int> = []
    var i = 0
    while i < n {
        push(mixed, (i * 1103515245 + 12345) % 100000)
        i = i + 1
    }
    let sMixed = sort(mixed)
    if len(sMixed) == n && is_sorted(sMixed) {
        print("sort mixed ok")
    } else {
        print("sort mixed FAIL")
    }
    let asc: List<Int> = []
    let desc: List<Int> = []
    i = 0
    while i < n {
        push(asc, i)
        push(desc, n - 1 - i)
        i = i + 1
    }
    let sAsc = sort(asc)
    if len(sAsc) == n && sAsc[0] == 0 && sAsc[n - 1] == n - 1 && is_sorted(sAsc) {
        print("sort sorted ok")
    } else {
        print("sort sorted FAIL")
    }
    let sDesc = sort(desc)
    if len(sDesc) == n && sDesc[0] == 0 && sDesc[n - 1] == n - 1 && is_sorted(sDesc) {
        print("sort reverse ok")
    } else {
        print("sort reverse FAIL")
    }
    let rev: List<Item> = []
    i = 0
    while i < n {
        push(rev, Item { key: (n - 1 - i) / 100, id: i })
        i = i + 1
    }
    let sRev = sort_by(rev, less_item)
    if len(sRev) == n && is_stable_sorted(sRev) {
        print("sort_by reverse stable ok")
    } else {
        print("sort_by reverse stable FAIL")
    }
    let sortedItems: List<Item> = []
    i = 0
    while i < n {
        push(sortedItems, Item { key: i / 100, id: i })
        i = i + 1
    }
    let sItems = sort_by(sortedItems, less_item)
    if len(sItems) == n && is_stable_sorted(sItems) {
        print("sort_by sorted stable ok")
    } else {
        print("sort_by sorted stable FAIL")
    }
}
`;

test("v0.22 stable merge sort handles 200,000 elements, sorted, reverse and sort_by stability on both back ends", () => {
  const expected = [
    "sort mixed ok",
    "sort sorted ok",
    "sort reverse ok",
    "sort_by reverse stable ok",
    "sort_by sorted stable ok",
  ];
  const native = runVelith(SORT_PROGRAM, "sort.vel");
  assert.equal(native.status, 0, native.stderr);
  assert.deepEqual(native.stdout.trimEnd().split("\n"), expected);
  const wasm = runVelithWasm(SORT_PROGRAM, "sort.vel");
  assert.deepEqual(wasm.output, expected);
});

const BUILDER_PROGRAM = `import std::text

fn main() {
    let b = text::Builder { parts: [] }
    b.push("ab")
    b.push_char("c")
    b.push_int(42)
    b.push(":")
    b.push_float(1.5)
    b.push_char("!")
    print(b.to_string())
    print(b.length())
    print(b.to_string() == "abc42:1.5!")
    let big = text::Builder { parts: [] }
    var i = 0
    while i < 20000 {
        big.push("abc")
        i = i + 1
    }
    let s = big.to_string()
    print(len(s))
    print(big.length())
    print(len(char_at(s, 0)))
    print(byte_at("abc", 1))
    print(byte_at("abc", 3))
}
`;

test("v0.22 std::text::Builder appends and joins on both back ends", () => {
  const expected = ["abc42:1.5!", "10", "true", "60000", "60000", "1", "98", "-1"];
  const native = runVelith(BUILDER_PROGRAM, "builder.vel");
  assert.equal(native.status, 0, native.stderr);
  assert.deepEqual(native.stdout.trimEnd().split("\n"), expected);
  const wasm = runVelithWasm(BUILDER_PROGRAM, "builder.vel");
  assert.deepEqual(wasm.output, expected);
});

const JSON_PROGRAM = `import std::json
import std::text

fn main() {
    let chunk = text::Builder { parts: [] }
    var j = 0
    while j < 100 {
        chunk.push("abcdefghij")
        j = j + 1
    }
    let block = chunk.to_string()
    let n = 1000
    let q = from_codepoint(34)
    let lb = from_codepoint(123)
    let rb = from_codepoint(125)
    let b = text::Builder { parts: [] }
    b.push("[")
    var i = 0
    while i < n {
        if i > 0 {
            b.push(",")
        }
        b.push(lb + q + "id" + q + ":")
        b.push_int(i)
        b.push("," + q + "name" + q + ":" + q + "user_")
        b.push_int(i % 97)
        b.push(q + "," + q + "active" + q + ":")
        if i % 2 == 0 {
            b.push("true")
        } else {
            b.push("false")
        }
        b.push("," + q + "text" + q + ":" + q)
        b.push(block)
        b.push(q + rb)
        i = i + 1
    }
    b.push("]")
    let doc = b.to_string()
    let v = json::parse_text(doc).unwrap()
    let out = json::serialize(v)
    print(len(doc))
    print(len(out))
    print(out == doc)
}
`;

test("v0.22 std::json parses and re-serializes a 1 MB generated document identically on C and Wasm", () => {
  const native = runVelith(JSON_PROGRAM, "jsonbig.vel");
  assert.equal(native.status, 0, native.stderr);
  const lines = native.stdout.trimEnd().split("\n");
  assert.equal(lines.length, 3);
  assert.equal(lines[0], lines[1]);
  assert.ok(Number(lines[0]) >= 1000000, `document should be at least 1 MB, got ${lines[0]}`);
  assert.equal(lines[2], "true");
  const wasm = runVelithWasm(JSON_PROGRAM, "jsonbig.vel");
  assert.deepEqual(wasm.output, lines);
});

const JSON_SMALL_WASM = `import std::json
import std::text

fn main() {
    let q = from_codepoint(34)
    let lb = from_codepoint(123)
    let rb = from_codepoint(125)
    let b = text::Builder { parts: [] }
    b.push(lb + q + "items" + q + ":[")
    var i = 0
    while i < 50 {
        if i > 0 {
            b.push(",")
        }
        b.push(lb + q + "id" + q + ":")
        b.push_int(i)
        b.push("," + q + "tags" + q + ":[" + q + "a" + q + "," + q + "b" + q + "]")
        b.push(rb)
        i = i + 1
    }
    b.push("]}")
    let doc = b.to_string()
    let out = json::serialize(json::parse(doc).unwrap())
    print(len(doc))
    print(out == doc)
}
`;

test("v0.22 std::json byte scanner works on Wasm", () => {
  const native = runVelith(JSON_SMALL_WASM, "jsonsmall.vel");
  assert.equal(native.status, 0, native.stderr);
  const expected = native.stdout.trimEnd().split("\n");
  const wasm = runVelithWasm(JSON_SMALL_WASM, "jsonsmall.vel");
  assert.deepEqual(wasm.output, expected);
  assert.equal(expected[1], "true");
});
