// v0.24: Wasm runtime performance fixes (string-key hash, allocator reuse,
// adaptive GC budget, host string views) and benchmark Wasm checks.
import assert from "node:assert/strict";
import { test } from "node:test";
import { readFileSync } from "node:fs";
import { buildWasm, instantiateWasm } from "../src/driver.ts";
import { runVelith, runVelithWasm } from "./helpers.ts";

function lines(stdout: string): string[] {
  return stdout.endsWith("\n") ? stdout.slice(0, -1).split("\n") : stdout.split("\n");
}

test("v0.24 Wasm Map string keys hash their UTF-8 bytes and handle many same-length keys", () => {
  const src = `fn bump(n: Int) -> Int {
    return n + 1
}

fn main() {
    let m: Map<String, Int> = Map::new()
    var i = 0
    while i < 1000 {
        let key = "key-" + from_int(1000 + i)
        m.update(key, 0, bump)
        m.update(key, 0, bump)
        i = i + 1
    }
    print(m.length())
    var total = 0
    var j = 0
    while j < 1000 {
        let key = "key-" + from_int(1000 + j)
        total = total + m.get_or(key, -1)
        j = j + 1
    }
    print(total)
    print(m.contains("key-1000"))
    print(m.contains("key-2000"))
}
`;
  const expected = ["1000", "2000", "true", "false"];
  const native = runVelith(src, "map_same_len.vel");
  assert.equal(native.status, 0, native.stderr);
  assert.deepEqual(lines(native.stdout), expected);
  const wasm = runVelithWasm(src, "map_same_len.vel");
  assert.deepEqual(wasm.output, expected);
});

test("v0.24 Wasm string views, allocator size classes and GC budget keep a mixed-size loop flat", () => {
  const src = `fn work(n: Int) -> Int {
    var total = 0
    var i = 0
    while i < n {
        let s = "prefix-" + from_int(i) + "-middle-text-for-the-heap-" + from_int(i) + "-suffix"
        var xs: List<Int> = []
        var j = 0
        while j < 90 {
            push(xs, i + j)
            j = j + 1
        }
        let text = join(["alpha", "beta", "gamma", "delta", "epsilon"], ",")
        let part = slice(s, 7, 7 + (i % 5) + 1)
        let idx = index_of(text, "gamma")
        let ch = char_at(text, idx)
        total = total + len(s) + len(xs) + len(part) + idx + len(ch)
        i = i + 1
    }
    return total
}
fn main() { print(work(10)) }
`;
  const bytes = buildWasm("mixed_heap.vel", src);
  const out: string[] = [];
  const p = instantiateWasm(bytes, (_kind, text) => out.push(text));
  const work = p.instance.exports.work as (n: bigint) => bigint;
  const memory = p.instance.exports.memory as WebAssembly.Memory;
  const first = work(100n);
  const warm = memory.buffer.byteLength;
  for (let k = 0; k < 5; k++) work(1000n);
  const after = memory.buffer.byteLength;
  assert.equal(after, warm, `memory grew from ${warm} to ${after} bytes over mixed-size loops`);
  assert.equal(work(100n), first);
  assert.equal(work(10n), 1470n);
  (p.instance.exports.main as () => void)();
  assert.deepEqual(out, ["1470"]);
});

test("v0.24 Wasm runs wordfreq, stringjoin and jsonparse benchmark checksums", () => {
  const wordfreq = readFileSync(new URL("../../benchmarks/wordfreq.vel", import.meta.url), "utf8");
  const stringjoin = readFileSync(new URL("../../benchmarks/stringjoin.vel", import.meta.url), "utf8");
  assert.deepEqual(runVelithWasm(wordfreq, "benchmarks/wordfreq.vel").output, [
    "wordfreq tokens=3000000 unique=4096 checksum=14187006",
  ]);
  assert.deepEqual(runVelithWasm(stringjoin, "benchmarks/stringjoin.vel").output, [
    "stringjoin pieces=600000 length=6866667",
  ]);

  const jsonSource = readFileSync(new URL("../../benchmarks/jsonparse.vel", import.meta.url), "utf8");
  const input = readFileSync(new URL("../../benchmarks/bench_input.json", import.meta.url), "utf8");
  let literal = '"';
  for (const ch of input) {
    if (ch === "\\") literal += "\\\\";
    else if (ch === '"') literal += '\\"';
    else if (ch === "\n") literal += "\\n";
    else if (ch === "\r") literal += "\\r";
    else if (ch === "\t") literal += "\\t";
    else if (ch === "{") literal += "\\{";
    else if (ch === "}") literal += "\\}";
    else literal += ch;
  }
  literal += '"';
  const patched = jsonSource
    .replace(/^import std::json_file as json_file\n/m, "")
    .replace(
      /    let text = json_file::read_text\("benchmarks\/bench_input\.json"\)\.expect\("read bench_input\.json"\)/,
      `    let text = ${literal}`,
    );
  assert.deepEqual(runVelithWasm(patched, "benchmarks/jsonparse.vel").output, [
    "jsonparse records=4500 checksum=5672196",
  ]);
});
