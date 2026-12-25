// v0.83 tests: wildcard patterns, nested patterns, match guards and honest exhaustiveness.
import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { compileSource, instantiateWasm, runNativeIR, runWasmBytes } from "../src/driver.ts";
import { generateC } from "../src/codegen_c.ts";
import { generateWasm } from "../src/codegen_wasm.ts";
import { errorCode, errorMessage, runVelith, runVelithWasm } from "./helpers.ts";
import { runLeakHarness } from "./leak_harness.ts";

const root = fileURLToPath(new URL("../../", import.meta.url));

test("v0.83 wildcard and nested patterns match and bind on C and Wasm", () => {
  const src = `enum Tree { Leaf, Node(Int, Tree, Tree) }
enum Colour { Red, Green, Blue }

fn size(t: Tree) -> Int {
    return match t {
        Tree::Leaf => 0,
        Tree::Node(_, l, r) => 1 + (size(l) + size(r)),
    }
}

fn special(t: Tree, limit: Int) -> String {
    return match t {
        Tree::Node(n, Tree::Leaf, _) if n > limit => "big-left " + from_int(n),
        Tree::Node(n, _, Tree::Leaf) if n == 0 => "zero-right",
        Tree::Node(n, l, r) => "node " + from_int(n) + " " + from_int(size(l)) + " " + from_int(size(r)),
        Tree::Leaf => "leaf",
    }
}

fn nested_option(t: Tree) -> String {
    return match Option::Some(t) {
        Option::Some(Tree::Node(n, Tree::Leaf, Tree::Leaf)) => "pair " + from_int(n),
        Option::Some(Tree::Node(n, _, _)) => "other node " + from_int(n),
        Option::Some(Tree::Leaf) => "leaf",
        Option::None => "none",
    }
}

fn colour(c: Colour) -> String {
    return match c {
        Colour::Red => "red",
        _ => "not red",
    }
}

fn main() {
    let t1 = Tree::Node(5, Tree::Leaf, Tree::Leaf)
    let t2 = Tree::Node(0, Tree::Node(1, Tree::Leaf, Tree::Leaf), Tree::Leaf)
    print(special(t1, 3))
    print(special(t2, 3))
    print(special(Tree::Node(2, Tree::Leaf, Tree::Leaf), 3))
    print(special(Tree::Leaf, 3))
    print(nested_option(t1))
    print(nested_option(t2))
    print(nested_option(Tree::Leaf))
    print(nested_option(Tree::Node(1, Tree::Leaf, t2)))
    print(colour(Colour::Red))
    print(colour(Colour::Blue))
}
`;
  const expected = [
    "big-left 5",
    "zero-right",
    "node 2 0 0",
    "leaf",
    "pair 5",
    "other node 0",
    "leaf",
    "other node 1",
    "red",
    "not red",
  ];
  const native = runVelith(src, "patterns.vel");
  assert.equal(native.status, 0, native.stderr);
  assert.deepEqual(native.stdout.trim().split("\n"), expected);
  const wasm = runVelithWasm(src, "patterns.vel");
  assert.deepEqual(wasm.output, expected);
});

test("v0.83 guards fall through to later arms and run only when the pattern matches", () => {
  const src = `enum Tree { Leaf, Node(Int, Tree, Tree) }

fn check(n: Int) -> Bool {
    print("check " + from_int(n))
    return n > 10
}

fn classify(t: Tree) -> String {
    return match t {
        Tree::Node(n, _, _) if check(n) => "big " + from_int(n),
        Tree::Node(n, Tree::Leaf, _) if n == 0 => "zero-left",
        Tree::Node(n, _, _) => "small " + from_int(n),
        Tree::Leaf => "leaf",
    }
}

fn main() {
    print(classify(Tree::Node(20, Tree::Leaf, Tree::Leaf)))
    print(classify(Tree::Node(5, Tree::Leaf, Tree::Leaf)))
    print(classify(Tree::Leaf))
}
`;
  const expected = [
    "check 20",
    "big 20",
    "check 5",
    "small 5",
    "leaf",
  ];
  const native = runVelith(src, "guards.vel");
  assert.equal(native.status, 0, native.stderr);
  assert.deepEqual(native.stdout.trim().split("\n"), expected);
  const wasm = runVelithWasm(src, "guards.vel");
  assert.deepEqual(wasm.output, expected);
});

test("v0.83 nested patterns reject missing cases, bad guards and unreachable arms with E0322/E0315/E0301", () => {
  const base = `enum Tree { Leaf, Node(Int, Tree, Tree) }
enum Colour { Red, Blue }
fn f(t: Tree) -> Int {
    return match t {
`;
  const missing = base + "        Tree::Leaf => 0,\n        Tree::Node(_, Tree::Leaf, _) => 1,\n    }\n}\nfn main() {}\n";
  assert.equal(errorCode(missing, "missing.vel"), "E0322");
  assert.match(errorMessage(missing, "missing.vel"), /`match` does not cover `Tree::Node\(_, Tree::Node\(_, _, _\), _\)`/);
  const guardOnly = base + "        Tree::Node(n, _, _) if n > 0 => n,\n        Tree::Leaf => 0,\n    }\n}\nfn main() {}\n";
  assert.equal(errorCode(guardOnly, "guardcover.vel"), "E0322");
  assert.match(errorMessage(guardOnly, "guardcover.vel"), /`match` does not cover `Tree::Node`/);
  const badGuard = base + "        Tree::Node(n, _, _) if n => n,\n        Tree::Leaf => 0,\n    }\n}\nfn main() {}\n";
  assert.equal(errorCode(badGuard, "badguard.vel"), "E0301");
  assert.match(errorMessage(badGuard, "badguard.vel"), /type mismatch: expected `Bool`, found `Int`/);
  const wrongNestedType = `enum Tree { Leaf, Node(Int, Tree, Tree) }
fn f(o: Option<Int>) -> Int {
    return match o {
        Option::Some(Tree::Leaf) => 1,
        Option::Some(_) => 2,
        Option::None => 0,
    }
}
fn main() {}
`;
  assert.equal(errorCode(wrongNestedType, "nestedtype.vel"), "E0322");
  assert.match(errorMessage(wrongNestedType, "nestedtype.vel"), /pattern `Leaf` needs an enum value, found `Int`/);
  const wrongArity = base + "        Tree::Leaf => 0,\n        Tree::Node(_, Tree::Node(_, _), _) => 1,\n        _ => 2,\n    }\n}\nfn main() {}\n";
  assert.equal(errorCode(wrongArity, "nestedarity.vel"), "E0322");
  assert.match(errorMessage(wrongArity, "nestedarity.vel"), /pattern `Tree::Node` needs 3 bindings, but 2 were given/);
  const duplicate = base + "        Tree::Node(x, Tree::Node(x, _, _), _) => x,\n        _ => 0,\n    }\n}\nfn main() {}\n";
  assert.equal(errorCode(duplicate, "nesteddup.vel"), "E0315");
  assert.match(errorMessage(duplicate, "nesteddup.vel"), /binding `x` is given more than once/);
  const unreachableWild = `enum Colour { Red, Blue }
fn f(c: Colour) -> Int {
    return match c {
        _ => 0,
        Colour::Red => 1,
    }
}
fn main() {}
`;
  assert.equal(errorCode(unreachableWild, "unreachable.vel"), "E0322");
  assert.match(errorMessage(unreachableWild, "unreachable.vel"), /arm is unreachable: an earlier `_` arm already covers every value/);
  const unreachableNested = base + "        Tree::Node(_, Tree::Leaf, _) => 1,\n        Tree::Node(_, Tree::Leaf, _) => 2,\n        Tree::Leaf => 0,\n        Tree::Node(_, Tree::Node(_, _, _), _) => 3,\n    }\n}\nfn main() {}\n";
  assert.equal(errorCode(unreachableNested, "unreachable_nested.vel"), "E0322");
  assert.match(errorMessage(unreachableNested, "unreachable_nested.vel"), /arm is unreachable: pattern `Tree::Node\(_, Tree::Leaf, _\)` is already covered by earlier arms/);
});

test("v0.83 a guarded arm before an identical unguarded arm is allowed and can execute the fallback", () => {
  const src = `enum Tree { Leaf, Node(Int, Tree, Tree) }
fn classify(t: Tree) -> Int {
    return match t {
        Tree::Node(n, _, _) if n > 10 => 1,
        Tree::Node(n, _, _) => 2,
        Tree::Leaf => 3,
    }
}
fn main() {
    print(classify(Tree::Node(20, Tree::Leaf, Tree::Leaf)))
    print(classify(Tree::Node(5, Tree::Leaf, Tree::Leaf)))
}
`;
  const native = runVelith(src, "guardok.vel");
  assert.equal(native.status, 0, native.stderr);
  assert.equal(native.stdout.trim(), "1\n2");
  const wasm = runVelithWasm(src, "guardok.vel");
  assert.deepEqual(wasm.output, ["1", "2"]);
});

test("v0.83 a missing runtime arm panics loudly with a clear message on C and Wasm", () => {
  // The checker rejects non-exhaustive source matches, so build valid IR and remove
  // its arms to exercise the back ends' fallback guard directly.
  const src = `enum Colour { Red, Blue }
fn main() {
    let c = Colour::Red
    let n = match c {
        Colour::Red => 1,
        Colour::Blue => 2,
    }
    print(n)
}
`;
  const ir = compileSource("noarm.vel", src);
  const main = ir.functions.find((f) => f.name === "main")!;
  const letStmt = main.body.stmts.find((s) => s.kind === "let" && s.name === "n");
  assert.ok(letStmt && letStmt.kind === "let");
  assert.equal(letStmt.init.kind, "match");
  letStmt.init.arms = [];

  const cSource = generateC(ir);
  assert.match(cSource, /vel_panic\("no match arm matched"\)/);
  const native = runNativeIR(ir, "main");
  assert.notEqual(native.status, 0);
  assert.match(native.stderr, /panic: no match arm matched/);

  const bytes = generateWasm(ir);
  assert.throws(() => runWasmBytes(bytes, () => {}), /panic: no match arm matched/);
});

test("v0.83 nested match bindings do not leak heap values on C or Wasm", () => {
  const src = `enum Tree { Leaf, Node(String, Tree, Tree) }

fn pick(t: Tree) -> String {
    return match t {
        Tree::Node(tag, Tree::Node(inner, Tree::Leaf, _), _) => tag + ":" + inner,
        Tree::Node(tag, _, _) => tag,
        Tree::Leaf => "leaf",
    }
}

fn work(n: Int) -> Int {
    var i = 0
    var total = 0
    while i < n {
        let a = Tree::Node("a-" + from_int(i), Tree::Node("b-" + from_int(i), Tree::Leaf, Tree::Leaf), Tree::Leaf)
        let b = Tree::Node("c-" + from_int(i), Tree::Leaf, Tree::Leaf)
        total = total + len(pick(a)) + len(pick(b))
        i = i + 1
    }
    return total
}

fn main() {
    print(work(10))
}
`;
  const leak = runLeakHarness(src, { name: "v083-patterns.vel", reps: 5 });
  assert.equal(leak.status, 0, leak.stderr);
  assert.equal(leak.summary.final_live_allocs, 0, JSON.stringify(leak.summary));
  assert.equal(leak.summary.final_live_bytes, 0, JSON.stringify(leak.summary));

  const bytes = generateWasm(compileSource("v083-heap.vel", src));
  const out: string[] = [];
  const p = instantiateWasm(bytes, (_kind, text) => out.push(text));
  const work = p.instance.exports.work as (n: bigint) => bigint;
  const memory = p.instance.exports.memory as WebAssembly.Memory;
  work(1000n);
  const warm = memory.buffer.byteLength;
  for (let k = 0; k < 4; k++) work(20000n);
  const after = memory.buffer.byteLength;
  assert.equal(after, warm, `Wasm memory grew from ${warm} to ${after}`);
  assert.ok(after <= 1024 * 1024, `Wasm heap should stay small, got ${after} bytes`);
});

test("v0.83 formatter keeps nested patterns and guards canonical and parses them back", () => {
  const cli = join(root, "compiler/src/cli.ts");
  const src = `enum Tree { Leaf, Node(Int, Tree, Tree) }
fn f(t: Tree) -> Int {
return match t{
Tree::Node( n ,Tree::Leaf,_)if n> 1=>n,
_=>0,
}
}
fn main(){print(f(Tree::Leaf))}
`;
  const dir = mkdtempSync(join(tmpdir(), "velith-v083-fmt-"));
  const file = join(dir, "fmt.vel");
  try {
    writeFileSync(file, src, "utf8");
    const r = spawnSync(process.execPath, [cli, "fmt", file], { cwd: join(root, "compiler"), encoding: "utf8" });
    assert.equal(r.status, 0, r.stderr);
    const formatted = readFileSync(file, "utf8");
    assert.match(formatted, /Tree::Node\(n, Tree::Leaf, _\) if n > 1 => n,/);
    assert.match(formatted, /_ => 0,/);
    const run = spawnSync(process.execPath, [cli, "run", file], { cwd: join(root, "compiler"), encoding: "utf8" });
    assert.equal(run.status, 0, run.stderr);
    assert.equal(run.stdout.trim(), "0");
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
