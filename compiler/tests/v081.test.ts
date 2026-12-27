import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { runVelith, runVelithWasm } from "./helpers.ts";
import { provePaths } from "../src/proof.ts";

const root = fileURLToPath(new URL("../../", import.meta.url));
const read = (p: string) => readFileSync(join(root, p), "utf8");
const cli = join(root, "compiler/src/cli.ts");

function run(args: string[]) {
  return spawnSync(process.execPath, [cli, ...args], { cwd: join(root, "compiler"), encoding: "utf8" });
}

test("v0.81 widened kernel checks Bool, Int and Tree lemmas and the wallet example", () => {
  const checked = provePaths([join(root, "stdlib/wideproof.vel"), join(root, "examples/walletproof.vel")]);
  assert.equal(checked.theorems.length, 20);
  assert.equal(checked.totalSteps, 124);
  const names = checked.theorems.map((t) => t.name);
  for (const n of [
    "wide_not_not",
    "wide_and_true",
    "wide_int_sub_self",
    "wide_int_add_neg",
    "wide_int_cancel",
    "wide_int_literal",
    "wide_tree_size_mirror",
    "wide_tree_sum_mirror",
    "wallet_apply_zero",
    "wallet_undo_neg",
    "wallet_roundtrip_restores",
  ]) {
    assert.ok(names.includes(n), `theorem ${n} is checked`);
  }
  const human = run(["prove", "../stdlib/wideproof.vel", "../examples/walletproof.vel"]);
  assert.equal(human.status, 0, human.stderr);
  assert.match(human.stdout, /checked 20 theorem\(s\), 124 step\(s\)/);
});

test("v0.81 new proof rules reject false claims with the right error", () => {
  const dir = mkdtempSync(join(tmpdir(), "velith-v081-"));
  try {
    const fn = "fn f(n: Int) -> Int { return n }\n";
    const cases: { name: string; src: string; code: string; needle: string }[] = [
      {
        name: "boolfalse.vel",
        src: fn + `proof bad_bool about f {\n    theorem forall b: Bool. not(not(b)) == b\n    step case_true: not(not(true)) == false by reduce\n    step case_false: not(not(false)) == false by reduce\n    step main: forall b: Bool. not(not(b)) == b by bool_cases using case_true, case_false\n}\n`,
        code: "P004",
        needle: "reduce cannot prove this equality",
      },
      {
        name: "treebase.vel",
        src: fn + `proof bad_tree about f {\n    theorem forall t: Tree. tsize(tmirror(t)) == tsize(t)\n    step base: tsize(tmirror(leaf())) == tsize(leaf()) by reduce\n    step step: forall n: Nat. forall l: Tree. forall r: Tree. 1 == 1 by intro {\n        given n: Nat\n        given l: Tree\n        given r: Tree\n        step body: 1 == 1 by refl\n    }\n    step main: forall t: Tree. tsize(tmirror(t)) == tsize(t) by tree_induction using base\n}\n`,
        code: "P005",
        needle: "needs two facts",
      },
      {
        name: "intfalse.vel",
        src: fn + `proof bad_int about f {\n    theorem forall x: Int. isub(x, x) == 1\n    step main: forall x: Int. isub(x, x) == 1 by intro {\n        given x: Int\n        step body: isub(x, x) == 1 by reduce\n    }\n}\n`,
        code: "P004",
        needle: "reduce cannot prove this equality",
      },
    ];
    for (const c of cases) {
      const file = join(dir, c.name);
      writeFileSync(file, c.src);
      const res = run(["prove", file]);
      assert.equal(res.status, 1, `${c.name} should fail`);
      assert.match(res.stderr, new RegExp(c.code), c.name);
      assert.match(res.stderr, new RegExp(c.needle), c.name);
    }
    const badType = join(dir, "listint.vel");
    writeFileSync(badType, fn + `proof bad_type about f {\n    theorem forall xs: List<Int>. len(xs) == len(xs)\n    step main: forall xs: List<Int>. len(xs) == len(xs) by intro {\n        given xs: List<Int>\n        step body: len(xs) == len(xs) by refl\n    }\n}\n`);
    const res = run(["prove", badType]);
    assert.equal(res.status, 1);
    assert.match(res.stderr, /E0201|List<Int>/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("v0.81 explanations for the widened proofs and wallet stay in sync", () => {
  const wide = run(["explain", "--check", "../stdlib/wideproof.vel"]);
  assert.equal(wide.status, 0, wide.stderr);
  assert.match(wide.stdout, /wideproof\.explain\.txt: 183 claims, 17 theorem\(s\)/);
  const wallet = run(["explain", "--check", "../examples/walletproof.vel"]);
  assert.equal(wallet.status, 0, wallet.stderr);
  assert.match(wallet.stdout, /walletproof\.explain\.txt: 21 claims, 3 theorem\(s\)/);
  const explain = read("examples/walletproof.explain.txt");
  for (const fn of ["wallet_apply", "wallet_undo", "wallet_roundtrip"]) {
    assert.match(explain, new RegExp(`Function ${fn} \\(line \\d+\\)`));
    assert.match(explain, new RegExp(`Claim code ${fn}: [0-9a-f]{64}`));
    assert.match(explain, new RegExp(`Claim description ${fn}: `));
  }
  assert.match(explain, /What it does: Undo a signed delta by subtracting it from the balance\./);
});

test("v0.81 runtime bridge checks compiled Bool, Int and wallet functions on C and Wasm", () => {
  const wideBridge = `import std::wideproof as wp\n\nfn same(a: List<Int>, b: List<Int>) -> Bool {\n    if len(a) != len(b) { return false }\n    var i = 0\n    while i < len(a) {\n        if a[i] != b[i] { return false }\n        i = i + 1\n    }\n    return true\n}\n\nfn main() {\n    var fails = 0\n    var t = 0\n    while t < 120 {\n        let a = (t % 13) - 6\n        let b = ((t / 5) % 11) - 5\n        if wp::wide_iadd(a, b) != a + b { fails = fails + 1 }\n        if wp::wide_isub(a, b) != a - b { fails = fails + 1 }\n        if wp::wide_ineg(a) != 0 - a { fails = fails + 1 }\n        if wp::wide_isub(wp::wide_iadd(a, b), b) != a { fails = fails + 1 }\n        if wp::wide_iadd(a, 0) != a { fails = fails + 1 }\n        if wp::wide_not(true) != false { fails = fails + 1 }\n        if wp::wide_not(false) != true { fails = fails + 1 }\n        if wp::wide_not(wp::wide_not(t % 2 == 0)) != (t % 2 == 0) { fails = fails + 1 }\n        if wp::wide_and(t % 2 == 0, t % 3 == 0) != (t % 6 == 0) { fails = fails + 1 }\n        if wp::wide_or(t % 2 == 0, t % 3 == 0) != (t % 2 == 0 || t % 3 == 0) { fails = fails + 1 }\n        t = t + 1\n    }\n    if fails == 0 { print(\"wide bridge ok\") } else { print(\"wide bridge FAIL\") }\n    print(fails)\n    print(t)\n}\n`;
  const native = runVelith(wideBridge, "widebridge.vel");
  assert.equal(native.status, 0, native.stderr);
  const wasm = runVelithWasm(wideBridge, "widebridge.vel");
  assert.equal(native.stdout.trim(), "wide bridge ok\n0\n120");
  assert.deepEqual(wasm.output.join("\n"), "wide bridge ok\n0\n120");

  const walletSrc = read("examples/walletproof.vel");
  const cut = walletSrc.indexOf("\n// Run the wallet on sample values");
  assert.ok(cut > 0, "wallet main marker exists");
  const walletBridge = walletSrc.slice(0, cut) + `\nfn main() {\n    var fails = 0\n    var t = 0\n    while t < 120 {\n        let b = ((t % 17) - 8) * 10\n        let d = ((t / 3) % 13) - 6\n        if wallet_apply(b, d) != b + d { fails = fails + 1 }\n        if wallet_undo(b, d) != b - d { fails = fails + 1 }\n        if wallet_roundtrip(b, d) != b { fails = fails + 1 }\n        if wallet_apply(b, 0) != b { fails = fails + 1 }\n        t = t + 1\n    }\n    if fails == 0 { print(\"wallet bridge ok\") } else { print(\"wallet bridge FAIL\") }\n    print(fails)\n    print(t)\n}\n`;
  const wNative = runVelith(walletBridge, "walletbridge.vel");
  assert.equal(wNative.status, 0, wNative.stderr);
  const wWasm = runVelithWasm(walletBridge, "walletbridge.vel");
  assert.equal(wNative.stdout.trim(), "wallet bridge ok\n0\n120");
  assert.deepEqual(wWasm.output.join("\n"), "wallet bridge ok\n0\n120");
});

test("v0.81 docs and studio hint record the widened universe and live canvas size", () => {
  const spec = read("docs/spec/38-proofs.md");
  const mirror = read("docs/docs/spec/38-proofs.md");
  assert.equal(spec, mirror);
  for (const needle of ["Bool", "Int", "Tree", "bool_cases", "tree_induction", "wideproof.vel", "walletproof.vel", "stdlib/wideproof.explain.txt", "walletproof.explain.txt", "86 steps"]) {
    assert.ok(spec.includes(needle), `spec 38 mentions ${needle}`);
  }
  const html = read("docs/proofs.html");
  for (const needle of ["v0.85.0", "bool_cases", "tree_induction", "Tree", "walletproof.vel", "wideproof.vel", "wallet_roundtrip_restores"]) {
    assert.ok(html.includes(needle), `proofs page mentions ${needle}`);
  }
  const studio = read("docs/studio.html");
  assert.ok(studio.includes('id="st-hint-size"'), "studio live hint exists");
  assert.ok(!studio.includes("for example 610x380"), "studio prose has no fixed example size");
  assert.ok(!/615x380|326x300/.test(studio), "studio page has no stale canvas sizes");
  const s44 = read("docs/spec/44-running-fixed-point-and-tide.md");
  assert.equal(s44, read("docs/docs/spec/44-running-fixed-point-and-tide.md"));
  assert.ok(s44.includes("about 610x380 px @ 1x at 1440 px and 288-298x300 px @ 1x at 390 px"), "spec 44 states the responsive studio canvas range");
});
