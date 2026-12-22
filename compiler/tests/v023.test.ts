import assert from "node:assert/strict";
import { test } from "node:test";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { emitC } from "../src/driver.ts";
import { runVelith, runVelithWasm, wasmErrorCode } from "./helpers.ts";

const MAP_PROGRAM = `fn bump(n: Int) -> Int {
    return n + 1
}

fn bang(s: String) -> String {
    return s + "!"
}

fn main() {
    let m: Map<String, Int> = Map::new()
    let a = m.get_or_insert("a", 7)
    let b = m.get_or_insert("a", 9)
    print(a)
    print(b)
    print(m.get_or("a", -1))
    print(m.update("a", 0, bump))
    print(m.update("b", 5, bump))
    print(m.get_or("b", -1))
    print(m.length())
    let s: Map<String, String> = Map::new()
    print(s.get_or_insert("k", "v"))
    print(s.update("k", "x", bang))
    print(s.update("fresh", "new", bang))
    print(s.get_or("fresh", "missing"))
    let in_place = m.update("a", 0, bump)
    print(in_place)
    print(m.get_or("a", -1))
}
`;

test("v0.23 Map get_or_insert and update change entries in place on C and Wasm", () => {
  const expected = ["7", "7", "7", "8", "6", "6", "2", "v", "v!", "new!", "new!", "9", "9"];
  const native = runVelith(MAP_PROGRAM, "map_entry.vel");
  assert.equal(native.status, 0, native.stderr);
  assert.deepEqual(native.stdout.trimEnd().split("\n"), expected);
  const wasm = runVelithWasm(MAP_PROGRAM, "map_entry.vel");
  assert.deepEqual(wasm.output, expected);
});

const OPTIMIZED_LOOP = `fn main() {
    let xs = [1, 2, 3, 4, 5]
    var sum = 0
    var i = 0
    while i < len(xs) {
        sum = sum + xs[i]
        i = i + 1
    }
    print(sum)
}
`;

const OOB_OFFSET_LOOP = `fn main() {
    let xs = [10, 20, 30]
    var i = 0
    while i < len(xs) {
        print(xs[i + 1])
        i = i + 1
    }
}
`;

const OOB_LE_LOOP = `fn main() {
    let xs = [10, 20, 30]
    var i = 0
    while i <= len(xs) {
        print(xs[i])
        i = i + 1
    }
}
`;

function mainBodyC(c: string): string {
  const at = c.indexOf("vel_fn_main(");
  const end = c.lastIndexOf("int main(");
  assert.ok(at >= 0 && end > at, "generated C should contain vel_fn_main and main");
  return c.slice(at, end);
}

test("v0.23 loop bounds elimination uses the unchecked path only for the proven loop pattern", () => {
  const c = mainBodyC(emitC("bounds_ok.vel", OPTIMIZED_LOOP));
  assert.match(c, /vel_list_at_raw/);
  assert.doesNotMatch(c, /vel_list_at\(/);
  const native = runVelith(OPTIMIZED_LOOP, "bounds_ok.vel");
  assert.equal(native.status, 0, native.stderr);
  assert.equal(native.stdout.trim(), "15");
  assert.deepEqual(runVelithWasm(OPTIMIZED_LOOP, "bounds_ok.vel").output, ["15"]);
});

test("v0.23 unproven indexes still bounds-check and out-of-range access traps on C and Wasm", () => {
  const offC = mainBodyC(emitC("bounds_off.vel", OOB_OFFSET_LOOP));
  assert.match(offC, /vel_list_at\(/);
  assert.doesNotMatch(offC, /vel_list_at_raw/);
  const offNative = runVelith(OOB_OFFSET_LOOP, "bounds_off.vel");
  assert.notEqual(offNative.status, 0);
  assert.match(offNative.stderr, /out of range \(length 3\)/);
  assert.throws(() => runVelithWasm(OOB_OFFSET_LOOP, "bounds_off.vel"), /unreachable|RuntimeError|out of bounds/);

  const leC = mainBodyC(emitC("bounds_le.vel", OOB_LE_LOOP));
  assert.match(leC, /vel_list_at\(/);
  assert.doesNotMatch(leC, /vel_list_at_raw/);
  const leNative = runVelith(OOB_LE_LOOP, "bounds_le.vel");
  assert.notEqual(leNative.status, 0);
  assert.match(leNative.stderr, /out of range \(length 3\)/);
  assert.throws(() => runVelithWasm(OOB_LE_LOOP, "bounds_le.vel"), /unreachable|RuntimeError|out of bounds/);
});

const JSON_TEXT_PROGRAM = `import std::json as json

fn main() {
    let q = from_codepoint(34)
    let lb = from_codepoint(123)
    let rb = from_codepoint(125)
    var source = lb + q + "name" + q + ":" + q + "Ada" + q + "," + q + "tags" + q + ":["
    source = source + q + "math" + q + "," + q + "code" + q + "]"
    source = source + "," + q + "active" + q + ":true," + q + "n" + q + ":3" + rb
    let doc = json::parse_text(source).unwrap()
    print(json::serialize(doc))
    print(json::serialize(json::parse(source).unwrap()) == json::serialize(doc))
    match json::parse_text("[1,]") {
        Result::Ok(doc2) => print("unexpected ok"),
        Result::Err(err) => print(err),
    }
}
`;

test("v0.23 std::json::parse_text works as pure text on C and Wasm and parse remains a text alias", () => {
  const native = runVelith(JSON_TEXT_PROGRAM, "json_text.vel");
  assert.equal(native.status, 0, native.stderr);
  const lines = native.stdout.trimEnd().split("\n");
  assert.equal(lines[0], JSON.stringify({ name: "Ada", tags: ["math", "code"], active: true, n: 3 }));
  assert.equal(lines[1], "true");
  assert.match(lines[2]!, /at byte/);
  const wasm = runVelithWasm(JSON_TEXT_PROGRAM, "json_text.vel");
  assert.deepEqual(wasm.output, lines);
});

test("v0.23 std::json_file reads and parses files natively and stays native-only on Wasm", () => {
  const dir = mkdtempSync(join(tmpdir(), "velith-jf-"));
  try {
    const path = join(dir, "doc.json");
    writeFileSync(path, '{"a":[1,true,null],"b":"x"}', "utf8");
    const program = `import std::json as json
import std::json_file as json_file

fn main() {
    let text = json_file::read_text(${JSON.stringify(path)}).unwrap()
    print(text)
    let doc = json_file::parse_file(${JSON.stringify(path)}).unwrap()
    print(json::serialize(doc))
    match json_file::read_text(${JSON.stringify(join(dir, "missing.json"))}) {
        Result::Ok(_) => print("unexpected ok"),
        Result::Err(_) => print("missing err"),
    }
}
`;
    const native = runVelith(program, "json_file.vel");
    assert.equal(native.status, 0, native.stderr);
    assert.deepEqual(native.stdout.trimEnd().split("\n"), [
      '{"a":[1,true,null],"b":"x"}',
      '{"a":[1,true,null],"b":"x"}',
      "missing err",
    ]);
    assert.equal(wasmErrorCode(program, "json_file.vel"), "E0401");
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
