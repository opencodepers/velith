// v0.89 tests: multi-enum/Bool schema induction, Int division edge cases,
// product and sum_map_inc lemmas, E0340 mutable redeclaration and REPL :type.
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

function runCli(args: string[], opts: { cwd?: string; input?: string; env?: NodeJS.ProcessEnv } = {}) {
  return spawnSync(process.execPath, [cli, ...args], {
    cwd: opts.cwd ?? join(root, "compiler"),
    encoding: "utf8",
    input: opts.input,
    env: opts.env ?? process.env,
  });
}

function firstLine(text: string): string {
  return text.split(/\r?\n/)[0] ?? "";
}

test("v0.89 user enum schema handles several enums and Bool fields, and rejects false or drifted claims", () => {
  const wide = provePaths([join(root, "stdlib/wideproof.vel")]);
  assert.equal(wide.theorems.length, 48);
  assert.equal(wide.totalSteps, 197);
  const byName = new Map(wide.theorems.map((t) => [t.name, t]));
  for (const [name, about, steps] of [
    ["wide_blist_len_append", "bappend", 8],
    ["wide_blist_first", "bfirst", 2],
    ["wide_two_enums", "plen", 6],
    ["wide_int_div_zero_dividend", "wide_imul", 2],
    ["wide_int_rem_zero_dividend", "wide_imul", 2],
    ["wide_int_div_self_pos", "wide_imul", 2],
    ["wide_int_rem_self_pos", "wide_imul", 2],
    ["wide_int_div_neg_divisor_law", "wide_imul", 2],
    ["wide_int_rem_neg_divisor_law", "wide_imul", 2],
    ["wide_int_div_by_one", "wide_imul", 2],
    ["wide_int_rem_by_one", "wide_imul", 2],
    ["wide_int_div_by_neg_one", "wide_imul", 2],
    ["wide_int_rem_by_neg_one", "wide_imul", 2],
    ["wide_int_rem_bounds_neg", "wide_imul", 2],
  ] as const) {
    const t = byName.get(name);
    assert.ok(t, `${name} is checked`);
    assert.equal(t.about, about, `${name} about`);
    assert.equal(t.steps, steps, `${name} steps`);
  }

  const math = provePaths([join(root, "stdlib/mathproof.vel")]);
  assert.equal(math.theorems.length, 24);
  assert.equal(math.totalSteps, 220);
  const mathByName = new Map(math.theorems.map((t) => [t.name, t]));
  for (const [name, steps] of [
    ["sum_map_inc", 21],
    ["product_nil", 1],
    ["product_zero_elem", 2],
    ["product_single", 2],
  ] as const) {
    const t = mathByName.get(name);
    assert.ok(t, `${name} is checked`);
    assert.equal(t.steps, steps, `${name} steps`);
  }

  const human = runCli(["prove", "../stdlib/mathproof.vel", "../stdlib/wideproof.vel"]);
  assert.equal(human.status, 0, human.stderr);
  assert.match(human.stdout, /wide_blist_len_append about bappend - 8 steps/);
  assert.match(human.stdout, /sum_map_inc about map_inc - 21 steps/);
  assert.match(human.stdout, /checked 72 theorem\(s\), 417 step\(s\)/);

  const explain = runCli(["explain", "--check", "../stdlib/mathproof.vel", "../stdlib/wideproof.vel"]);
  assert.equal(explain.status, 0, explain.stderr);
  assert.match(explain.stdout, /mathproof\.explain\.txt: 308 claims, 24 theorem\(s\)/);
  assert.match(explain.stdout, /wideproof\.explain\.txt: 365 claims, 48 theorem\(s\)/);
  const wideExplain = read("stdlib/wideproof.explain.txt");
  const mathExplain = read("stdlib/mathproof.explain.txt");
  assert.match(wideExplain, /Theorem wide_blist_len_append/);
  assert.match(wideExplain, /Theorem wide_two_enums/);
  assert.match(mathExplain, /Theorem sum_map_inc/);
  assert.match(mathExplain, /Theorem product_zero_elem/);

  const dir = mkdtempSync(join(tmpdir(), "velith-v089-proof-"));
  try {
    const falseDivZero = join(dir, "false_div0.vel");
    writeFileSync(
      falseDivZero,
      read("stdlib/wideproof.vel") + `\nproof v089_false_div0 about wide_imul {\n  theorem idiv(7, 0) == 0\n  step main: idiv(7, 0) == 0 by reduce\n}\n`,
    );
    const badDiv0 = runCli(["prove", falseDivZero]);
    assert.equal(badDiv0.status, 1);
    assert.match(badDiv0.stderr, /P004/);
    assert.match(badDiv0.stderr, /left side reduces to `idiv\(7, 0\)`/);

    const falseRemZero = join(dir, "false_rem0.vel");
    writeFileSync(
      falseRemZero,
      read("stdlib/wideproof.vel") + `\nproof v089_false_rem0 about wide_imul {\n  theorem irem(7, 0) == 0\n  step main: irem(7, 0) == 0 by reduce\n}\n`,
    );
    const badRem0 = runCli(["prove", falseRemZero]);
    assert.equal(badRem0.status, 1);
    assert.match(badRem0.stderr, /P004/);
    assert.match(badRem0.stderr, /left side reduces to `irem\(7, 0\)`/);

    const falseProduct = join(dir, "false_product.vel");
    writeFileSync(
      falseProduct,
      read("stdlib/mathproof.vel") + `\nproof v089_false_product about product {\n  theorem product(cons(2, cons(3, nil))) == 7\n  step main: product(cons(2, cons(3, nil))) == 7 by reduce\n}\n`,
    );
    const badProduct = runCli(["prove", falseProduct]);
    assert.equal(badProduct.status, 1);
    assert.match(badProduct.stderr, /P004/);
    assert.match(badProduct.stderr, /left side reduces to `6`/);

    const drift = join(dir, "drift_bool_schema.vel");
    const drifted = read("stdlib/wideproof.vel").replace(
      "BList::BCons(flag, _) => flag",
      "BList::BCons(flag, _) => if true { flag } else { d }",
    );
    assert.notEqual(drifted, read("stdlib/wideproof.vel"));
    writeFileSync(drift, drifted);
    const badSchema = runCli(["prove", drift]);
    assert.equal(badSchema.status, 1);
    assert.match(badSchema.stderr, /P013/);
    assert.match(badSchema.stderr, /Enum schema bridge/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("v0.89 Int division edge cases have stated runtime rules and the same failures on C and Wasm", () => {
  const ok = `import math\nfn main() {\n    let lowest = -9223372036854775807 - 1\n    print(lowest % -1)\n    print(7 / -2)\n    print(-7 / 2)\n    print(-7 % 2)\n    print(7 % -2)\n    print(int(math::floor(-3.5)))\n    print(int(math::ceil(-3.5)))\n}\n`;
  const want = ["0", "-3", "-3", "-1", "1", "-4", "-3"];
  const native = runVelith(ok, "intedge.vel");
  assert.equal(native.status, 0, native.stderr);
  assert.deepEqual(native.stdout.trimEnd().split("\n"), want);
  assert.deepEqual(runVelithWasm(ok, "intedge.vel").output, want);

  const dir = mkdtempSync(join(tmpdir(), "velith-v089-intedge-"));
  try {
    const cases: [string, string, string, string][] = [
      ["divzero", "fn main() {\n    print(1 / 0)\n}\n", "E0331", "integer division by zero"],
      ["remzero", "fn main() {\n    print(1 % 0)\n}\n", "E0331", "integer remainder by zero"],
      ["mindiv", "fn main() {\n    let x = -9223372036854775807 - 1\n    print(x / -1)\n}\n", "E0330", "integer overflow: Int division result does not fit in the signed 64-bit range"],
      ["addov", "fn main() {\n    print(9223372036854775807 + 1)\n}\n", "E0330", "integer overflow: Int addition result does not fit in the signed 64-bit range"],
    ];
    for (const [name, src, code, msg] of cases) {
      const file = join(dir, `${name}.vel`);
      writeFileSync(file, src);
      const cRun = runCli(["run", file]);
      const wRun = runCli(["run", "--wasm", file]);
      assert.equal(cRun.status, 1, `${name} C status`);
      assert.equal(wRun.status, 1, `${name} Wasm status`);
      for (const run of [cRun, wRun]) {
        assert.match(run.stderr, new RegExp(`error\\[${code}\\]: ${msg} at .*${name}\\.vel:\\d+`), `${name} ${code}`);
      }
      assert.equal(firstLine(cRun.stderr), firstLine(wRun.stderr), `${name} first line C/Wasm`);
    }
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("v0.89 product and sum_map_inc runtime functions match the proved equations on C and Wasm", () => {
  const src = `fn mp_product(xs: List<Int>) -> Int {
    var total = 1
    var i = 0
    while i < len(xs) {
        total = total * xs[i]
        i = i + 1
    }
    return total
}
fn mp_map_inc(xs: List<Int>) -> List<Int> {
    let out: List<Int> = []
    var i = 0
    while i < len(xs) {
        push(out, xs[i] + 1)
        i = i + 1
    }
    return out
}
fn mp_sum(xs: List<Int>) -> Int {
    var total = 0
    var i = 0
    while i < len(xs) {
        total = total + xs[i]
        i = i + 1
    }
    return total
}
fn main() {
    print(mp_product([]))
    print(mp_product([2, 3, 4]))
    print(mp_product([0, 9]))
    print(mp_sum(mp_map_inc([1, 2, 3])))
    print(mp_sum(mp_map_inc([1, 2, 3])) == mp_sum([1, 2, 3]) + len([1, 2, 3]))
}
`;
  const want = ["1", "24", "0", "9", "true"];
  const native = runVelith(src, "math089.vel");
  assert.equal(native.status, 0, native.stderr);
  assert.deepEqual(native.stdout.trimEnd().split("\n"), want);
  assert.deepEqual(runVelithWasm(src, "math089.vel").output, want);
});

test("v0.89 E0340 names a same-scope mutable redeclaration with the same message, help and span on C and Wasm", () => {
  const dir = mkdtempSync(join(tmpdir(), "velith-v089-redeclare-"));
  try {
    const file = join(dir, "redeclare.vel");
    writeFileSync(file, "fn main() {\n    var x = 1\n    var x = 2\n    print(x)\n}\n");
    const cRun = runCli(["run", file]);
    const wRun = runCli(["run", "--wasm", file]);
    assert.equal(cRun.status, 1);
    assert.equal(wRun.status, 1);
    const want = "error[E0340]: binding `x` is already declared as a mutable binding in the same scope";
    assert.equal(firstLine(cRun.stderr), want);
    assert.equal(firstLine(wRun.stderr), firstLine(cRun.stderr));
    const helpC = cRun.stderr.split(/\r?\n/).find((l) => l.includes("= help:"));
    const helpW = wRun.stderr.split(/\r?\n/).find((l) => l.includes("= help:"));
    assert.equal(helpC, "  = help: assign to `x` instead of declaring it again");
    assert.equal(helpW, helpC);
    assert.match(cRun.stderr, /redeclare\.vel:3:9/);
    assert.match(wRun.stderr, /redeclare\.vel:3:9/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("v0.89 REPL :type reports inferred types for stored definitions and bindings on both back ends", () => {
  const input = `fn double(n: Int) -> Int { return n * 2 }
:type double(3)
:type "a" + "b"
let xs = [1, 2]
:type xs
:type nope
:type
:quit
`;
  for (const flag of [[], ["--wasm"]]) {
    const dir = mkdtempSync(join(tmpdir(), "velith-v089-repl-"));
    try {
      const env = { ...process.env, VELITH_REPL_HISTORY: join(dir, "history.json") };
      const r = runCli(["repl", ...flag], { cwd: dir, env, input });
      assert.equal(r.status, 0, r.stderr);
      assert.match(r.stdout, /^double\(3\): Int$/m);
      assert.match(r.stdout, /^"a" \+ "b": String$/m);
      assert.match(r.stdout, /^xs: List<Int>$/m);
      assert.match(r.stderr, /cannot find value `nope`/);
      assert.match(r.stderr, /error\[E0405\]: :type needs an expression/);
      const help = runCli(["repl"], { cwd: dir, env, input: ":help\n:quit\n" });
      assert.equal(help.status, 0, help.stderr);
      assert.match(help.stdout, /:type <expr> print the inferred type/);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  }
});

test("v0.89 formatter keeps the updated proof files canonical", () => {
  for (const p of ["stdlib/mathproof.vel", "stdlib/wideproof.vel"]) {
    const src = read(p);
    assert.equal(formatSource(p, src), src);
  }
});
