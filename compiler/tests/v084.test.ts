// v0.84 tests: checked Int arithmetic, measured recursion limit and Int induction.
import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { provePaths } from "../src/proof.ts";
import { runVelith, runVelithWasm } from "./helpers.ts";

const root = fileURLToPath(new URL("../../", import.meta.url));
const read = (p: string) => readFileSync(join(root, p), "utf8");
const cli = join(root, "compiler/src/cli.ts");

function run(args: string[]) {
  return spawnSync(process.execPath, [cli, ...args], { cwd: join(root, "compiler"), encoding: "utf8" });
}

function wasmError(source: string, file: string): string {
  try {
    runVelithWasm(source, file);
  } catch (e) {
    return e instanceof Error ? e.message : String(e);
  }
  throw new Error("expected a Wasm runtime error, but the program completed");
}

function checkBoth(label: string, source: string, file: string, code: string, needle: string) {
  const native = runVelith(source, file);
  assert.equal(native.status, 1, `${label}: native status`);
  assert.match(native.stderr, new RegExp(code), `${label}: native code`);
  assert.ok(native.stderr.includes(needle), `${label}: native message ${native.stderr}`);
  assert.match(native.stderr, new RegExp(`at ${file.replace(".", "\\.")}:\\d+`), `${label}: native file/line`);
  const wasm = wasmError(source, file);
  assert.match(wasm, new RegExp(code), `${label}: wasm code`);
  assert.ok(wasm.includes(needle), `${label}: wasm message ${wasm}`);
  assert.match(wasm, new RegExp(`at ${file.replace(".", "\\.")}:\\d+`), `${label}: wasm file/line`);
}

test("v0.84 checked Int add and sub boundaries fail with E0330 in C and Wasm", () => {
  checkBoth(
    "add overflow",
    "fn main() {\n  print(9223372036854775807 + 1)\n}\n",
    "add.vel",
    "E0330",
    "Int addition result does not fit in the signed 64-bit range",
  );
  checkBoth(
    "sub overflow",
    "fn main() {\n  print(-9223372036854775807 - 2)\n}\n",
    "sub.vel",
    "E0330",
    "Int subtraction result does not fit in the signed 64-bit range",
  );
  const ok = `fn main() {\n  print(9223372036854775807 - 1)\n  print(-9223372036854775807 - 1)\n  print(-9223372036854775807 - 1 - 1 == 0)\n}\n`;
  // The last expression overflows; the first two are the valid boundaries.
  const c = runVelith(`fn main() {\n  print(9223372036854775807 - 1)\n  print(-9223372036854775807 - 1)\n}\n`, "ok.vel");
  assert.equal(c.status, 0, c.stderr);
  assert.equal(c.stdout, "9223372036854775806\n-9223372036854775808\n");
  const w = runVelithWasm(`fn main() {\n  print(9223372036854775807 - 1)\n  print(-9223372036854775807 - 1)\n}\n`, "ok.vel");
  assert.deepEqual(w.output, ["9223372036854775806", "-9223372036854775808"]);
  assert.ok(ok.length > 0);
});

test("v0.84 checked Int mul, div and negation boundaries fail with E0330/E0331 in C and Wasm", () => {
  checkBoth(
    "mul overflow",
    "fn main() {\n  print(3037000500 * 3037000500)\n}\n",
    "mul.vel",
    "E0330",
    "Int multiplication result does not fit in the signed 64-bit range",
  );
  checkBoth(
    "mul min by -1",
    "fn main() {\n  let x = -9223372036854775807 - 1\n  print(x * -1)\n}\n",
    "mulmin.vel",
    "E0330",
    "Int multiplication result does not fit in the signed 64-bit range",
  );
  checkBoth(
    "negation of min",
    "fn main() {\n  let x = -9223372036854775807 - 1\n  print(-x)\n}\n",
    "neg.vel",
    "E0330",
    "Int negation result does not fit in the signed 64-bit range",
  );
  checkBoth(
    "division by zero",
    "fn main() {\n  print(1 / 0)\n}\n",
    "div0.vel",
    "E0331",
    "integer division by zero",
  );
  checkBoth(
    "remainder by zero",
    "fn main() {\n  print(1 % 0)\n}\n",
    "rem0.vel",
    "E0331",
    "integer remainder by zero",
  );
  checkBoth(
    "min divided by -1",
    "fn main() {\n  let x = -9223372036854775807 - 1\n  print(x / -1)\n}\n",
    "divmin.vel",
    "E0330",
    "Int division result does not fit in the signed 64-bit range",
  );
  const src = `fn main() {\n  let x = -9223372036854775807 - 1\n  print(x % -1)\n  print(7 / 2)\n  print(-7 % 2)\n}\n`;
  const c = runVelith(src, "arith.vel");
  assert.equal(c.status, 0, c.stderr);
  assert.equal(c.stdout, "0\n3\n-1\n");
  const w = runVelithWasm(src, "arith.vel");
  assert.deepEqual(w.output, ["0", "3", "-1"]);
});

test("v0.84 recursion limit is 4096 frames with E0332 in C and Wasm", () => {
  const rec = (n: number) =>
    `fn rec(n: Int) -> Int {\n  if n == 0 { return 0 }\n  return 1 + rec(n - 1)\n}\nfn main() {\n  print(rec(${n}))\n}\n`;
  // main + (n + 1) rec frames = n + 2 active calls.
  for (const [label, runOne] of [
    ["native", (src: string) => {
      const r = runVelith(src, "rec.vel");
      return { ok: r.status === 0, out: r.stdout.trim(), err: r.stderr };
    }],
    ["wasm", (src: string) => {
      try {
        const r = runVelithWasm(src, "rec.vel");
        return { ok: true, out: r.output.join("\n"), err: "" };
      } catch (e) {
        return { ok: false, out: "", err: e instanceof Error ? e.message : String(e) };
      }
    }],
  ] as const) {
    const pass = runOne(rec(4094));
    assert.equal(pass.ok, true, `${label} at 4096 frames: ${pass.err}`);
    assert.equal(pass.out, "4094", `${label} output`);
    const fail = runOne(rec(4095));
    assert.equal(fail.ok, false, `${label} at 4097 frames must fail`);
    assert.match(fail.err, /error\[E0332\]: recursion limit exceeded: maximum call depth is 4096 frames at rec\.vel:1/, label);
  }
});

test("v0.84 Int induction proves Int addition commutativity and rejects bad uses", () => {
  const checked = provePaths([join(root, "stdlib/wideproof.vel")]);
  assert.equal(checked.theorems.length, 34);
  assert.equal(checked.totalSteps, 159);
  const theorem = checked.theorems.find((t) => t.name === "wide_int_add_comm");
  assert.ok(theorem, "wide_int_add_comm is checked");
  assert.equal(theorem.steps, 13);
  const human = run(["prove", "../stdlib/wideproof.vel"]);
  assert.equal(human.status, 0, human.stderr);
  assert.match(human.stdout, /wide_int_add_comm .* 13 steps/);
  assert.match(human.stdout, /checked 34 theorem\(s\), 159 step\(s\)/);
  const explain = run(["explain", "--check", "../stdlib/wideproof.vel"]);
  assert.equal(explain.status, 0, explain.stderr);
  assert.match(explain.stdout, /wideproof\.explain\.txt: 281 claims, 34 theorem\(s\)/);

  const dir = mkdtempSync(join(tmpdir(), "velith-v084-"));
  try {
    const fn = "fn f(n: Int) -> Int { return n }\n";
    const few = join(dir, "few.vel");
    writeFileSync(few, fn + `proof bad_int_ind about f {\n  theorem forall x: Int. iadd(x, 0) == x\n  step base: iadd(0, 0) == 0 by reduce\n  step up: forall x: Int. iadd(x, 0) == x by intro {\n    given x: Int\n    step body: iadd(x, 0) == x by reduce\n  }\n  step down: forall x: Int. iadd(x, 0) == x by intro {\n    given x: Int\n    step body: iadd(x, 0) == x by reduce\n  }\n  step main: forall x: Int. iadd(x, 0) == x by int_induction using base, up\n}\n`);
    const r1 = run(["prove", few]);
    assert.equal(r1.status, 1);
    assert.match(r1.stderr, /P005/);
    assert.match(r1.stderr, /needs three facts/);

    const nat = join(dir, "nat.vel");
    writeFileSync(nat, fn + `proof bad_nat_ind about f {\n  theorem forall n: Nat. n == n\n  step base: 0 == 0 by refl\n  step up: 0 == 0 by refl\n  step down: 0 == 0 by refl\n  step main: forall n: Nat. n == n by int_induction using base, up, down\n}\n`);
    const r2 = run(["prove", nat]);
    assert.equal(r2.status, 1);
    assert.match(r2.stderr, /P004/);
    assert.match(r2.stderr, /needs a forall over Int/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
