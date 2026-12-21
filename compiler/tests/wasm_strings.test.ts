import assert from "node:assert/strict";
import { test } from "node:test";
import { buildWasm, instantiateWasm, runWasmBytes } from "../src/driver.ts";
import { runVelith, runVelithWasm } from "./helpers.ts";

test("wasm: print strings and concatenate", () => {
  const r = runVelithWasm(`fn main() {
  let name = "Velith"
  print("Hello, " + name + "!")
  print("a" + "b" == "ab")
  print("a" == "b")
  print("x" != "y")
  print("")
}`);
  assert.deepEqual(r.output, ["Hello, Velith!", "true", "false", "true", ""]);
});

test("wasm: len on strings counts UTF-8 bytes", () => {
  const r = runVelithWasm(`fn main() {
  print(len(""))
  print(len("abc"))
  print(len("héllo"))
  print(len("a" + "bc"))
}`);
  assert.deepEqual(r.output, ["0", "3", "6", "3"]);
});

test("wasm: str and to_string for Int, Float, Bool and String", () => {
  const r = runVelithWasm(`fn main() {
  print(str(0))
  print(str(-42))
  print(str(9223372036854775807))
  let smallest = -9223372036854775807 - 1
  print(str(smallest))
  print(str(1.5))
  print(str(0.25 + 0.5))
  print(str(true))
  print(str(false))
  print(str("same"))
  print(to_string(99))
  print(to_string(2.5))
}`);
  assert.deepEqual(r.output, [
    "0",
    "-42",
    "9223372036854775807",
    "-9223372036854775808",
    "1.5",
    "0.75",
    "true",
    "false",
    "same",
    "99",
    "2.5",
  ]);
});

test("wasm: int and float conversions both ways", () => {
  const r = runVelithWasm(`fn main() {
  print(int("  -123 "))
  print(int("42") + 1)
  print(float("2.5") * 2.0)
  print(float(7))
  print(str(int(float("3.9"))))
  print(str(int(-2.9)))
}`);
  assert.deepEqual(r.output, ["-123", "43", "5", "7", "3", "-2"]);
});

test("wasm: a bad string conversion stops the program", () => {
  const bytes = buildWasm("t.vel", `fn main() { print(int("abc")) }`);
  assert.throws(() => runWasmBytes(bytes, () => {}), /cannot convert "abc" to Int/);
  const bytes2 = buildWasm("t.vel", `fn main() { print(float("1.2.3")) }`);
  assert.throws(() => runWasmBytes(bytes2, () => {}), /cannot convert "1\.2\.3" to Float/);
});

test("wasm: exported functions take and return String", () => {
  const bytes = buildWasm(
    "t.vel",
    `fn greet(name: String) -> String {
  return "Hello, " + name + "!"
}
fn byte_len(s: String) -> Int { return len(s) }
fn main() { print(greet("world")) }`,
  );
  const lines: string[] = [];
  const program = instantiateWasm(bytes, (_kind, text) => lines.push(text));
  const greet = program.instance.exports.greet as (p: number) => number;
  const byteLen = program.instance.exports.byte_len as (p: number) => bigint;
  const ptr = program.writeString("Velith");
  assert.equal(program.readString(greet(ptr)), "Hello, Velith!");
  assert.equal(byteLen(ptr), 6n);
  (program.instance.exports.main as () => void)();
  assert.deepEqual(lines, ["Hello, world!"]);
});

test("wasm: a String program matches the native output (cross check)", () => {
  const src = `fn main() {
  let xs = "ab" + "cd"
  print(xs)
  print(len(xs))
  print(str(12) + ":" + str(1.25))
  print(int("10") + int(5.9))
  print(float("1.5") + float(2))
  print(xs == "abcd")
  print(to_string(false))
}`;
  const native = runVelith(src);
  const wasm = runVelithWasm(src);
  assert.equal(native.stdout, wasm.output.join("\n") + "\n");
});
