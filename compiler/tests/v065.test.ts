import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { runVelith, runVelithWasm } from "./helpers.ts";
import { proofHoverAt, provePaths, proofKernelLines } from "../src/proof.ts";
import { VelithLspServer } from "../src/lsp.ts";

const root = fileURLToPath(new URL("../../", import.meta.url));
const read = (p: string) => readFileSync(join(root, p), "utf8");
const cli = join(root, "compiler/src/cli.ts");

function runProve(args: string[]) {
  return spawnSync(process.execPath, [cli, "prove", ...args], { cwd: join(root, "compiler"), encoding: "utf8" });
}

test("v0.65 kernel and maths library check", () => {
  assert.ok(proofKernelLines() > 100, "kernel is a real source file");
  const checked = provePaths([join(root, "stdlib/mathproof.vel"), join(root, "demos/mathx.vel")]);
  assert.equal(checked.theorems.length, 18);
  assert.equal(checked.totalSteps, 180);
  assert.ok(checked.totalMs > 0);
  const names = checked.theorems.map((t) => t.name);
  for (const n of ["append_nil", "append_assoc", "len_append", "reverse_append", "reverse_reverse", "add_comm", "add_assoc", "len_reverse", "map_len", "map_fusion", "sum_pos_ge_len", "mul_distrib", "sum_to_ge_n"]) {
    assert.ok(names.includes(n), `theorem ${n} is checked`);
  }
});

test("v0.65 velith prove human, json and quiet modes", () => {
  const human = runProve(["../stdlib/mathproof.vel", "../demos/mathx.vel"]);
  assert.equal(human.status, 0, human.stderr);
  assert.match(human.stdout, /checked 18 theorem\(s\), 180 step\(s\)/);
  const json = runProve(["--json", "../stdlib/mathproof.vel", "../demos/mathx.vel"]);
  assert.equal(json.status, 0, json.stderr);
  const parsed = JSON.parse(json.stdout);
  assert.equal(parsed.ok, true);
  assert.equal(parsed.theorems.length, 18);
  assert.equal(parsed.kernel, "stdlib/proof.vel");
  const quiet = runProve(["--quiet", "../stdlib/mathproof.vel", "../demos/mathx.vel"]);
  assert.equal(quiet.status, 0);
  assert.equal(quiet.stdout.trim(), "");
});

test("v0.65 negative proof tests fail with the right code and message", () => {
  const dir = mkdtempSync(join(tmpdir(), "velith-v065-"));
  try {
    const fn = "fn f(n: Int) -> Int { return n }\n";
    const cases: { name: string; src: string; code: string; step: string; needle: string }[] = [
      {
        name: "false.vel",
        src: fn + `proof false_p about f {
    theorem forall n: Nat. add(n, 0) == succ(n)
    step main: forall n: Nat. add(n, 0) == succ(n) by intro {
        given n: Nat
        step body: add(n, 0) == succ(n) by reduce
    }
}
`,
        code: "P004",
        step: "body",
        needle: "reduce cannot prove this equality",
      },
      {
        name: "missing.vel",
        src: fn + `proof missing_case about f {
    theorem forall n: Nat. add(n, 0) == n
    step base: add(0, 0) == 0 by reduce
    step main: forall n: Nat. add(n, 0) == n by nat_induction using base
}
`,
        code: "P005",
        step: "main",
        needle: "needs two facts",
      },
      {
        name: "badih.vel",
        src: fn + `proof bad_ih about f {
    theorem forall n: Nat. add(n, 0) == n
    step base: add(0, 0) == 0 by reduce
    step step: forall n: Nat. (add(succ(n), 0) == succ(n)) -> add(succ(n), 0) == succ(n) by intro {
        given n: Nat
        assume ih: add(succ(n), 0) == succ(n)
        step wrong: add(succ(n), 0) == succ(n) by hyp using ih
    }
    step main: forall n: Nat. add(n, 0) == n by nat_induction using base, step
}
`,
        code: "P006",
        step: "main",
        needle: "induction hypothesis",
      },
      {
        name: "fact.vel",
        src: fn + `proof unavailable about f {
    theorem 0 == 0
    step main: 0 == 0 by hyp using nope
}
`,
        code: "P002",
        step: "main",
        needle: "unknown fact `nope`",
      },
      {
        name: "unproved.vel",
        src: fn + `proof a about f {
    theorem 0 == 0
    step main: 0 == 0 by hyp using b
}
proof b about f {
    theorem 0 == 0
    step main: 0 == 0 by reduce
}
`,
        code: "P008",
        step: "main",
        needle: "unproved lemmas cannot be used",
      },
      {
        name: "cycle.vel",
        src: fn + `proof p1 about f {
    theorem 0 == 0
    step main: 0 == 0 by hyp using p2
}
proof p2 about f {
    theorem 0 == 0
    step main: 0 == 0 by hyp using p1
}
`,
        code: "P008",
        step: "main",
        needle: "proof dependency cycle: p1 -> p2 -> p1",
      },
    ];
    for (const c of cases) {
      const file = join(dir, c.name);
      writeFileSync(file, c.src, "utf8");
      const r = runProve(["--json", file]);
      assert.equal(r.status, 1, `${c.name} exits 1`);
      const err = JSON.parse(r.stdout);
      assert.equal(err.ok, false, `${c.name} ok false`);
      assert.equal(err.code, c.code, `${c.name} code`);
      assert.equal(err.step, c.step, `${c.name} step`);
      assert.ok(String(err.message).includes(c.needle), `${c.name} message includes ${c.needle}: ${err.message}`);
      assert.ok(err.file && err.line > 0, `${c.name} reports file and line`);
      assert.ok(err.expected, `${c.name} reports expected`);
    }
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("v0.65 explain checks claims and names drift", () => {
  const good = spawnSync(process.execPath, [cli, "explain", "--check", "../stdlib/mathproof.vel", "../demos/mathx.vel"], { cwd: join(root, "compiler"), encoding: "utf8" });
  assert.equal(good.status, 0, good.stderr);
  assert.match(good.stdout, /checked .*mathproof\.explain\.txt: 227 claims, 16 theorem\(s\)/);
  assert.match(good.stdout, /checked .*mathx\.explain\.txt: 21 claims, 2 theorem\(s\)/);

  const dir = mkdtempSync(join(tmpdir(), "velith-explain-"));
  try {
    const srcPath = join(dir, "mathx.vel");
    const expPath = join(dir, "mathx.explain.txt");
    writeFileSync(srcPath, read("demos/mathx.vel"), "utf8");
    const gen = spawnSync(process.execPath, [cli, "explain", srcPath], { cwd: join(root, "compiler"), encoding: "utf8" });
    assert.equal(gen.status, 0, gen.stderr);
    const exp = readFileSync(expPath, "utf8");
    assert.ok(exp.includes("Claim proof leq_n_add: checked 7 steps"));
    writeFileSync(expPath, exp.replace("Claim proof leq_n_add: checked 7 steps", "Claim proof leq_n_add: checked 8 steps"), "utf8");
    const drifted = spawnSync(process.execPath, [cli, "explain", "--check", srcPath], { cwd: join(root, "compiler"), encoding: "utf8" });
    assert.equal(drifted.status, 1);
    assert.match(drifted.stderr, /P012/);
    assert.match(drifted.stderr, /proof leq_n_add/);
    // Source drift: change the function, keep the old explanation.
    writeFileSync(expPath, exp, "utf8");
    const changed = read("demos/mathx.vel").replace("var i = 1", "var i = 0");
    writeFileSync(srcPath, changed, "utf8");
    const codeDrift = spawnSync(process.execPath, [cli, "explain", "--check", srcPath], { cwd: join(root, "compiler"), encoding: "utf8" });
    assert.equal(codeDrift.status, 1);
    assert.match(codeDrift.stderr, /P012/);
    assert.match(codeDrift.stderr, /code sum_to/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("v0.65 runtime bridge tests compiled spec functions on C and Wasm", () => {
  const bridge = `import std::mathproof as mp

fn ref_append(xs: List<Int>, ys: List<Int>) -> List<Int> {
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

fn ref_map_inc(xs: List<Int>) -> List<Int> {
    let out: List<Int> = []
    var i = 0
    while i < len(xs) {
        push(out, xs[i] + 1)
        i = i + 1
    }
    return out
}

fn ref_sum(xs: List<Int>) -> Int {
    var total = 0
    var i = 0
    while i < len(xs) {
        total = total + xs[i]
        i = i + 1
    }
    return total
}

fn same(a: List<Int>, b: List<Int>) -> Bool {
    if len(a) != len(b) { return false }
    var i = 0
    while i < len(a) {
        if a[i] != b[i] { return false }
        i = i + 1
    }
    return true
}

fn main() {
    var seed = 7
    var t = 0
    var fails = 0
    while t < 200 {
        seed = (seed * 1103515245 + 12345) % 2147483647
        let lx = seed % 9
        var xs: List<Int> = []
        var i = 0
        while i < lx {
            seed = (seed * 1103515245 + 12345) % 2147483647
            push(xs, seed % 6)
            i = i + 1
        }
        seed = (seed * 1103515245 + 12345) % 2147483647
        let ly = seed % 6
        var ys: List<Int> = []
        i = 0
        while i < ly {
            seed = (seed * 1103515245 + 12345) % 2147483647
            push(ys, seed % 6)
            i = i + 1
        }
        let r = mp::reverse(xs)
        if len(r) != len(xs) { fails = fails + 1 }
        if !same(mp::reverse(r), xs) { fails = fails + 1 }
        if !same(mp::append(xs, ys), ref_append(xs, ys)) { fails = fails + 1 }
        if len(mp::append(xs, ys)) != len(xs) + len(ys) { fails = fails + 1 }
        if !same(mp::map_inc(xs), ref_map_inc(xs)) { fails = fails + 1 }
        if len(mp::map_inc(xs)) != len(xs) { fails = fails + 1 }
        if !same(mp::map_inc(mp::map_inc(xs)), mp::map_inc2(xs)) { fails = fails + 1 }
        if mp::sum(xs) != ref_sum(xs) { fails = fails + 1 }
        if mp::sum_pos(xs) < len(xs) { fails = fails + 1 }
        if mp::sum_pos(xs) != mp::sum(xs) + len(xs) { fails = fails + 1 }
        let a = seed % 20
        let b = (seed / 7) % 20
        if mp::add(a, b) != b + a { fails = fails + 1 }
        if mp::mul(a, b + 3) != mp::add(mp::mul(a, b), mp::mul(a, 3)) { fails = fails + 1 }
        if !mp::leq(a, mp::add(a, b)) { fails = fails + 1 }
        t = t + 1
    }
    if fails == 0 { print("bridge ok") } else { print("bridge FAIL") }
    print(fails)
    print(t)
}
`;
  const native = runVelith(bridge, "bridge.vel");
  assert.equal(native.status, 0, native.stderr);
  const wasm = runVelithWasm(bridge, "bridge.vel");
  assert.equal(native.stdout.trim(), "bridge ok\n0\n200");
  assert.deepEqual(wasm.output.join("\n"), "bridge ok\n0\n200");
});

test("v0.65 LSP and hover on proof steps", () => {
  const good = read("demos/mathx.vel");
  const hover = proofHoverAt(good, good.indexOf("step body: leq(0"));
  assert.ok(hover && hover.includes("step `body`") && hover.includes("by `reduce`"), String(hover));
  assert.ok(hover.includes("goal:"));
  const messages: any[] = [];
  const server = new VelithLspServer((m) => messages.push(m));
  server.handle({ jsonrpc: "2.0", id: 1, method: "initialize", params: {} } as any);
  const goodUri = "file:///tmp/v065_good.vel";
  server.handle({ jsonrpc: "2.0", method: "textDocument/didOpen", params: { textDocument: { uri: goodUri, languageId: "velith", version: 1, text: good } } } as any);
  const goodDiag = messages.filter((m) => m.method === "textDocument/publishDiagnostics").pop();
  assert.equal(goodDiag.params.diagnostics.length, 0);
  const bad = `fn f(n: Int) -> Int { return n }
proof bad about f {
    theorem 0 == 0
    step main: 0 == 0 by hyp using nope
}
`;
  const badUri = "file:///tmp/v065_bad.vel";
  server.handle({ jsonrpc: "2.0", method: "textDocument/didOpen", params: { textDocument: { uri: badUri, languageId: "velith", version: 1, text: bad } } } as any);
  const badDiag = messages.filter((m) => m.method === "textDocument/publishDiagnostics").pop();
  assert.equal(badDiag.params.diagnostics.length, 1);
  assert.equal(badDiag.params.diagnostics[0].code, "P002");
  assert.match(badDiag.params.diagnostics[0].message, /bad step main/);
  messages.length = 0;
  const line = good.split("\n").findIndex((l) => l.includes("step body: leq(0"));
  server.handle({ jsonrpc: "2.0", id: 2, method: "textDocument/hover", params: { textDocument: { uri: goodUri }, position: { line, character: 10 } } } as any);
  const hoverResp = messages.find((m) => m.id === 2);
  assert.ok(hoverResp && hoverResp.result && String(hoverResp.result.contents.value).includes("step `body`"));
});
