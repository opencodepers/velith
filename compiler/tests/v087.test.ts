// v0.87 tests: Chain induction, more Int laws, stdlib text helpers, E0338, REPL.
import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { provePaths } from "../src/proof.ts";
import { formatSource } from "../src/formatter.ts";
import { runVelith, runVelithWasm } from "./helpers.ts";

const root = fileURLToPath(new URL("../../", import.meta.url));
const cli = join(root, "compiler/src/cli.ts");
const read = (p: string) => readFileSync(join(root, p), "utf8");

function runCli(args: string[], input?: string) {
  return spawnSync(process.execPath, [cli, ...args], {
    cwd: join(root, "compiler"),
    encoding: "utf8",
    input,
  });
}

function firstLine(text: string): string {
  return text.split(/\r?\n/)[0] ?? "";
}

test("v0.87 Chain induction and Int laws are proved; false claims and drifted bridges are rejected", () => {
  const checked = provePaths([join(root, "stdlib/wideproof.vel")]);
  assert.equal(checked.theorems.length, 23);
  assert.equal(checked.totalSteps, 136);
  const byName = new Map(checked.theorems.map((t) => [t.name, t]));
  for (const [name, about] of [
    ["wide_int_mul_sub_distrib", "wide_imul"],
    ["wide_int_mul_sub_distrib_left", "wide_imul"],
    ["wide_int_mul_neg_neg", "wide_imul"],
    ["wide_int_mul_neg_one", "wide_imul"],
    ["wide_int_add_sub_right", "wide_isub"],
  ] as const) {
    const t = byName.get(name);
    assert.ok(t, `${name} is checked`);
    assert.equal(t.about, about);
  }
  const chain = byName.get("wide_chain_len_append");
  assert.ok(chain, "wide_chain_len_append is checked");
  assert.equal(chain.about, "cappend");
  assert.equal(chain.steps, 8);

  const human = runCli(["prove", "../stdlib/wideproof.vel"]);
  assert.equal(human.status, 0, human.stderr);
  assert.match(human.stdout, /wide_chain_len_append about cappend - 8 steps/);
  assert.match(human.stdout, /checked 23 theorem\(s\), 136 step\(s\)/);
  const explain = runCli(["explain", "--check", "../stdlib/wideproof.vel"]);
  assert.equal(explain.status, 0, explain.stderr);
  assert.match(explain.stdout, /wideproof\.explain\.txt: 221 claims, 23 theorem\(s\)/);

  const dir = mkdtempSync(join(tmpdir(), "velith-v087-proof-"));
  try {
    const falseInt = join(dir, "false_int.vel");
    writeFileSync(
      falseInt,
      read("stdlib/wideproof.vel") +
        `\nproof wide_false_int about wide_imul {\n  theorem forall a: Int. imul(a, 2) == a\n  step main: forall a: Int. imul(a, 2) == a by intro {\n    given a: Int\n    step body: imul(a, 2) == a by reduce\n  }\n}\n`,
    );
    const badInt = runCli(["prove", falseInt]);
    assert.equal(badInt.status, 1);
    assert.match(badInt.stderr, /P004/);

    const falseChain = join(dir, "false_chain.vel");
    writeFileSync(
      falseChain,
      read("stdlib/wideproof.vel") +
        `\nproof wide_false_chain about cappend {\n  theorem clen(cappend(end(), end())) == 1\n  step main: clen(cappend(end(), end())) == 1 by reduce\n}\n`,
    );
    const badChain = runCli(["prove", falseChain]);
    assert.equal(badChain.status, 1);
    assert.match(badChain.stderr, /P004/);

    const driftedBridge = join(dir, "drift_chain.vel");
    const drifted = read("stdlib/wideproof.vel").replace(
      "Chain::Link(v, cappend(rest, b))",
      "Chain::Link(v, b)",
    );
    assert.notEqual(drifted, read("stdlib/wideproof.vel"));
    writeFileSync(driftedBridge, drifted);
    const badBridge = runCli(["prove", driftedBridge]);
    assert.equal(badBridge.status, 1);
    assert.match(badBridge.stderr, /P013/);
    assert.match(badBridge.stderr, /Chain model bridge/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("v0.87 text starts_with, ends_with and replace_all work on C and Wasm", () => {
  const src = `import text

fn main() {
    print(text::starts_with("velith", "vel"))
    print(text::starts_with("velith", ""))
    print(text::starts_with("vel", "velith"))
    print(text::ends_with("velith", "ith"))
    print(text::ends_with("velith", ""))
    print(text::ends_with("v", "velith"))
    print(text::replace_all("a-b-a-b", "a", "xy"))
    print(text::replace_all("aaaa", "aa", "b"))
    print(text::replace_all("abc", "", "x"))
    print(text::replace_all("abc", "z", "x"))
}
`;
  const native = runVelith(src, "text087.vel");
  const wasm = runVelithWasm(src, "text087.vel");
  const want = ["true", "true", "false", "true", "true", "false", "xy-b-xy-b", "bb", "abc", "abc"];
  assert.deepEqual(native.stdout.trimEnd().split("\n"), want);
  assert.deepEqual(wasm.output, want);
});

test("v0.87 E0338 names a bad match guard with the same message and help on C and Wasm", () => {
  const src = `enum Flag { On, Off }
fn pick(f: Flag) -> Int {
    return match f {
        Flag::On if 7 => 1,
        Flag::Off => 0,
    }
}
fn main() {
    print(pick(Flag::On))
}
`;
  // Use a temporary file for the real C and Wasm runs.
  const dir = mkdtempSync(join(tmpdir(), "velith-v087-guard-"));
  try {
    const file = join(dir, "badguard.vel");
    writeFileSync(file, src);
    const cRun = runCli(["run", file]);
    const wRun = runCli(["run", "--wasm", file]);
    assert.equal(cRun.status, 1);
    assert.equal(wRun.status, 1);
    assert.equal(firstLine(cRun.stderr), "error[E0338]: match guard must be `Bool`, found `Int`");
    assert.equal(firstLine(wRun.stderr), firstLine(cRun.stderr));
    assert.match(cRun.stderr, /= help: write a Bool condition after `if`, for example `if n > 0`/);
    assert.match(wRun.stderr, /= help: write a Bool condition after `if`, for example `if n > 0`/);
    const helpC = cRun.stderr.split(/\r?\n/).find((l) => l.includes("= help:"));
    const helpW = wRun.stderr.split(/\r?\n/).find((l) => l.includes("= help:"));
    assert.equal(helpC, helpW);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("v0.87 REPL stores definitions and bindings, prints values and recovers on errors on C and Wasm", () => {
  const input = `:show
fn add1(n: Int) -> Int { return n + 1 }
let base = 10
base + add1(4)
1 / 0
base + 1
:show
:reset
:show
:quit
`;
  for (const flag of [[], ["--wasm"]]) {
    const r = runCli(["repl", ...flag], input);
    assert.equal(r.status, 0, r.stderr);
    assert.match(r.stdout, /^15$/m);
    assert.match(r.stdout, /^11$/m);
    assert.match(r.stdout, /fn add1\(n: Int\) -> Int \{ return n \+ 1 \}/);
    assert.match(r.stdout, /let base = 10/);
    assert.match(r.stdout, /\(empty\)/);
    assert.match(r.stdout, /REPL state cleared/);
    assert.doesNotMatch(r.stdout, /^velith> /m);
    assert.match(r.stderr, /error/);
  }
  const help = runCli(["repl"], ":help\n:quit\n");
  assert.equal(help.status, 0, help.stderr);
  assert.match(help.stdout, /REPL commands:/);
  assert.match(help.stdout, /:reset/);
});

test("v0.87 formatter keeps new text helpers canonical", () => {
  const src = read("stdlib/text.vel");
  assert.equal(formatSource("text.vel", src), src);
});
