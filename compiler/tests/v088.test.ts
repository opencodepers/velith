// v0.88 tests: user enum schema induction, Int division/remainder/ordering
// laws, sum list lemmas, E0339 shadow diagnostic and REPL history/save/load.
import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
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

test("v0.88 user enum schema induction, Int division and ordering laws are proved; false claims and drifted schemas are rejected", () => {
  const wide = provePaths([join(root, "stdlib/wideproof.vel")]);
  assert.equal(wide.theorems.length, 48);
  assert.equal(wide.totalSteps, 197);
  const byName = new Map(wide.theorems.map((t) => [t.name, t]));
  for (const name of [
    "wide_int_div_rem_pos",
    "wide_int_div_rem_neg",
    "wide_int_div_toward_zero",
    "wide_int_rem_sign_dividend",
    "wide_int_div_neg_divisor",
    "wide_int_rem_neg_divisor",
    "wide_int_rem_bounds_pos",
    "wide_int_leq_add_right",
    "wide_int_leq_add_cancel",
    "wide_plist_len_append",
    "wide_plist_len_two",
  ]) {
    assert.ok(byName.get(name), `${name} is checked`);
  }
  const plist = byName.get("wide_plist_len_append")!;
  assert.equal(plist.about, "pappend");
  assert.equal(plist.steps, 8);

  const math = provePaths([join(root, "stdlib/mathproof.vel")]);
  assert.equal(math.theorems.length, 24);
  assert.equal(math.totalSteps, 220);
  assert.ok(math.theorems.some((t) => t.name === "sum_append"));
  assert.ok(math.theorems.some((t) => t.name === "sum_reverse"));

  const human = runCli(["prove", "../stdlib/mathproof.vel", "../stdlib/wideproof.vel"]);
  assert.equal(human.status, 0, human.stderr);
  assert.match(human.stdout, /wide_plist_len_append about pappend - 8 steps/);
  assert.match(human.stdout, /checked 72 theorem\(s\), 417 step\(s\)/);

  const explain = runCli(["explain", "--check", "../stdlib/mathproof.vel", "../stdlib/wideproof.vel"]);
  assert.equal(explain.status, 0, explain.stderr);
  assert.match(explain.stdout, /mathproof\.explain\.txt: 308 claims, 24 theorem\(s\)/);
  assert.match(explain.stdout, /wideproof\.explain\.txt: 365 claims, 48 theorem\(s\)/);
  const wideExplain = read("stdlib/wideproof.explain.txt");
  const mathExplain = read("stdlib/mathproof.explain.txt");
  assert.match(wideExplain, /Theorem wide_plist_len_append/);
  assert.match(wideExplain, /enum_induction/);
  assert.match(mathExplain, /Theorem sum_append/);
  assert.match(mathExplain, /Theorem sum_reverse/);

  const dir = mkdtempSync(join(tmpdir(), "velith-v088-proof-"));
  try {
    const falseDiv = join(dir, "false_div.vel");
    writeFileSync(falseDiv, read("stdlib/wideproof.vel") + `\nproof v088_false_round about wide_imul {\n  theorem idiv(-7, 2) == -4\n  step main: idiv(-7, 2) == -4 by reduce\n}\n`);
    const badDiv = runCli(["prove", falseDiv]);
    assert.equal(badDiv.status, 1);
    assert.match(badDiv.stderr, /P004/);
    assert.match(badDiv.stderr, /left side reduces to `-3`/);

    const falseRem = join(dir, "false_rem.vel");
    writeFileSync(falseRem, read("stdlib/wideproof.vel") + `\nproof v088_false_rem about wide_imul {\n  theorem irem(-7, 2) == 1\n  step main: irem(-7, 2) == 1 by reduce\n}\n`);
    const badRem = runCli(["prove", falseRem]);
    assert.equal(badRem.status, 1);
    assert.match(badRem.stderr, /P004/);

    const falsePlist = join(dir, "false_plist.vel");
    writeFileSync(falsePlist, read("stdlib/wideproof.vel") + `\nproof v088_false_plist about plen {\n  theorem plen(pcons(1, pnil())) == 2\n  step main: plen(pcons(1, pnil())) == 2 by reduce\n}\n`);
    const badPlist = runCli(["prove", falsePlist]);
    assert.equal(badPlist.status, 1);
    assert.match(badPlist.stderr, /P004/);
    assert.match(badPlist.stderr, /left side reduces to `1`/);

    const drift = join(dir, "drift_schema.vel");
    const drifted = read("stdlib/wideproof.vel").replace("PList::PCons(_, rest) => 1 + plen(rest)", "PList::PCons(_, rest) => len(rest)");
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

test("v0.88 sum_append and sum_reverse runtime model matches the proved equations on C and Wasm", () => {
  const src = `fn mp_append(xs: List<Int>, ys: List<Int>) -> List<Int> {
    let out: List<Int> = []
    var i = 0
    while i < len(xs) {
        push(out, xs[i])
        i = i + 1
    }
    i = 0
    while i < len(ys) {
        push(out, ys[i])
        i = i + 1
    }
    return out
}
fn mp_reverse(xs: List<Int>) -> List<Int> {
    let out: List<Int> = []
    var i = len(xs) - 1
    while i >= 0 {
        push(out, xs[i])
        i = i - 1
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
    print(mp_sum(mp_append([1, 2], [3, 4])))
    print(mp_sum(mp_reverse([1, 2, 3])))
}
`;
  const native = runVelith(src, "mathsums.vel");
  const wasm = runVelithWasm(src, "mathsums.vel");
  assert.deepEqual(native.stdout.trimEnd().split("\n"), ["10", "6"]);
  assert.deepEqual(wasm.output, ["10", "6"]);
});

test("v0.88 E0339 names a same-scope shadow of an immutable binding with the same message and help on C and Wasm", () => {
  const dir = mkdtempSync(join(tmpdir(), "velith-v088-shadow-"));
  try {
    const file = join(dir, "shadow.vel");
    writeFileSync(file, "fn main() {\n    let x = 1\n    let x = 2\n    print(x)\n}\n");
    const cRun = runCli(["run", file]);
    const wRun = runCli(["run", "--wasm", file]);
    assert.equal(cRun.status, 1);
    assert.equal(wRun.status, 1);
    const want = "error[E0339]: let binding `x` shadows an immutable binding `x` in the same scope";
    assert.equal(firstLine(cRun.stderr), want);
    assert.equal(firstLine(wRun.stderr), firstLine(cRun.stderr));
    const helpC = cRun.stderr.split(/\r?\n/).find((l) => l.includes("= help:"));
    const helpW = wRun.stderr.split(/\r?\n/).find((l) => l.includes("= help:"));
    assert.equal(helpC, "  = help: use a new name, for example `x2`, or declare `var x` and assign to it");
    assert.equal(helpW, helpC);
    assert.match(cRun.stderr, /shadow\.vel:3:9/);

    const ok = runCli(["run", file.replace("shadow.vel", "shadow_ok.vel")]);
    assert.equal(ok.status, 1);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("v0.88 REPL persists history and saves/loads a session across restarts on C and Wasm", () => {
  for (const flag of [[], ["--wasm"]]) {
    const dir = mkdtempSync(join(tmpdir(), "velith-v088-repl-"));
    try {
      const env = { ...process.env, VELITH_REPL_HISTORY: join(dir, "history.json") };
      const s1 = runCli(["repl", ...flag], {
        cwd: dir,
        env,
        input: "fn double(n: Int) -> Int { return n * 2 }\nlet base = 5\nbase + double(3)\n:save session.json\n:quit\n",
      });
      assert.equal(s1.status, 0, s1.stderr);
      assert.match(s1.stdout, /^11$/m);
      assert.match(s1.stdout, /Saved 1 definition\(s\) and 1 binding\(s\)/);
      assert.ok(existsSync(join(dir, "session.json")), "session file is written");
      assert.ok(existsSync(join(dir, "history.json")), "history file is written");

      const s2 = runCli(["repl", ...flag], {
        cwd: dir,
        env,
        input: ":load session.json\nbase + double(4)\n:history\n:quit\n",
      });
      assert.equal(s2.status, 0, s2.stderr);
      assert.match(s2.stdout, /Loaded 1 definition\(s\) and 1 binding\(s\)/);
      assert.match(s2.stdout, /^13$/m);
      assert.match(s2.stdout, /let base = 5/);
      assert.match(s2.stdout, /:save session\.json/);
      const hist = JSON.parse(readFileSync(join(dir, "history.json"), "utf8"));
      assert.ok(Array.isArray(hist) && hist.includes(":load session.json"), "history survives restart");

      const bad = runCli(["repl", ...flag], { cwd: dir, env, input: ":load missing.json\n:quit\n" });
      assert.equal(bad.status, 0);
      assert.match(bad.stderr, /does not exist/);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  }
});

test("v0.88 formatter keeps new proof files and REPL source canonical", () => {
  for (const p of ["stdlib/mathproof.vel", "stdlib/wideproof.vel"]) {
    const src = read(p);
    assert.equal(formatSource(p, src), src);
  }
});
