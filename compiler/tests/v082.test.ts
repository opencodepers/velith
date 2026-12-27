import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { errorCode, errorMessage, runVelith, runVelithWasm } from "./helpers.ts";
import { provePaths } from "../src/proof.ts";

const root = fileURLToPath(new URL("../../", import.meta.url));
const read = (p: string) => readFileSync(join(root, p), "utf8");
const cli = join(root, "compiler/src/cli.ts");

function run(args: string[]) {
  return spawnSync(process.execPath, [cli, ...args], { cwd: join(root, "compiler"), encoding: "utf8" });
}

test("v0.82 recursive enum Tree builds, folds and mirrors on C and Wasm", () => {
  const src = read("examples/treefold.vel");
  const native = runVelith(src, "treefold.vel");
  assert.equal(native.status, 0, native.stderr);
  assert.equal(native.stdout.trim(), "tree size 4 fold 10 mirrored fold 10");
  const wasm = runVelithWasm(src, "treefold.vel");
  assert.deepEqual(wasm.output.join("\n"), "tree size 4 fold 10 mirrored fold 10");
  // C stores recursive enum payloads as boxed pointers; Wasm uses i32 heap pointers.
  assert.match(native.cSource, /struct Vel_Tree \{[^}]*Vel_Tree\* _1/);
});

test("v0.82 recursive enum works in structs, lists and Option values on both targets", () => {
  const src = `enum Tree { Leaf, Node(Int, Tree, Tree) }
struct Holder { name: String, tree: Tree }
fn tree_size(t: Tree) -> Int {
    return match t {
        Tree::Leaf => 0,
        Tree::Node(_, l, r) => 1 + (tree_size(l) + tree_size(r)),
    }
}
fn maybe(t: Tree, yes: Bool) -> Option<Tree> {
    if yes { return Option::Some(t) }
    return Option::None
}
fn sum_list(xs: List<Tree>) -> Int {
    var total = 0
    for x in xs { total = total + tree_size(x) }
    return total
}
fn main() {
    let t = Tree::Node(1, Tree::Node(2, Tree::Leaf, Tree::Leaf), Tree::Node(3, Tree::Leaf, Tree::Leaf))
    let h = Holder { name: "tree" + "!", tree: t }
    let m = tree_size(h.tree)
    let o = maybe(t, true)
    let got = match o {
        Option::Some(x) => x,
        Option::None => Tree::Leaf,
    }
    let xs = [t, got, Tree::Leaf]
    print(h.name + " " + from_int(m) + " " + from_int(sum_list(xs)) + " " + from_int(tree_size(got)))
}
`;
  const expected = "tree! 3 6 3";
  const native = runVelith(src, "treestruct.vel");
  assert.equal(native.status, 0, native.stderr);
  assert.equal(native.stdout.trim(), expected);
  const wasm = runVelithWasm(src, "treestruct.vel");
  assert.deepEqual(wasm.output.join("\n"), expected);
});

test("v0.82 pattern checking reports missing arms, wrong arm type and wrong enum", () => {
  const base = `enum Tree { Leaf, Node(Int, Tree, Tree) }
enum Colour { Red, Blue }
fn size(t: Tree) -> Int {
    return match t {
        Tree::Leaf => 0,
`;
  assert.equal(errorCode(base + "    }\n}\nfn main() {}\n", "missing.vel"), "E0322");
  assert.match(errorMessage(base + "    }\n}\nfn main() {}\n", "missing.vel"), /`match` does not cover `Tree::Node`[\s\S]*add an arm for `Tree::Node`/);
  assert.equal(errorCode(base + "        Tree::Node(_, l, r) => \"wrong\",\n    }\n}\nfn main() {}\n", "wrongtype.vel"), "E0301");
  assert.match(errorMessage(base + "        Tree::Node(_, l, r) => \"wrong\",\n    }\n}\nfn main() {}\n", "wrongtype.vel"), /all arms of a `match` must have the same type/);
  assert.equal(errorCode(base + "        Tree::Node(_, l, r) => 1,\n        Colour::Red => 2,\n    }\n}\nfn main() {}\n", "wrongenum.vel"), "E0322");
  assert.match(errorMessage(base + "        Tree::Node(_, l, r) => 1,\n        Colour::Red => 2,\n    }\n}\nfn main() {}\n", "wrongenum.vel"), /pattern `Colour::Red` does not match an enum of type `Tree`/);
  const tooFew = base + "        Tree::Node(_, l) => 1,\n    }\n}\nfn main() {}\n";
  assert.match(errorMessage(tooFew, "bindings.vel"), /needs 3 bindings|3 bindings/);
});

test("v0.82 struct recursion by value is still rejected while mutual enum recursion works", () => {
  assert.equal(errorCode("struct Node { next: Node }\nfn main() {}\n", "badstruct.vel"), "E0320");
  assert.match(errorMessage("struct Node { next: Node }\nfn main() {}\n", "badstruct.vel"), /contains itself by value/);
  const mutual = `enum A { End, B(B) }
enum B { End, A(A) }
fn depth(a: A) -> Int {
    return match a {
        A::End => 0,
        A::B(b) => 1 + depth2(b),
    }
}
fn depth2(b: B) -> Int {
    return match b {
        B::End => 0,
        B::A(a) => 1 + depth(a),
    }
}
fn main() {
    let x = A::B(B::A(A::End))
    print(from_int(depth(x)))
}
`;
  const native = runVelith(mutual, "mutual.vel");
  assert.equal(native.status, 0, native.stderr);
  assert.equal(native.stdout.trim(), "2");
  const wasm = runVelithWasm(mutual, "mutual.vel");
  assert.deepEqual(wasm.output.join("\n"), "2");
});

test("v0.82 Tree proofs check the compiled enum and the Tree model bridge rejects drift", () => {
  const checked = provePaths([join(root, "stdlib/wideproof.vel")]);
  assert.equal(checked.theorems.length, 34);
  assert.equal(checked.totalSteps, 159);
  const size = checked.theorems.find((t) => t.name === "wide_tree_size_mirror");
  const sum = checked.theorems.find((t) => t.name === "wide_tree_sum_mirror");
  assert.equal(size?.about, "tmirror");
  assert.equal(sum?.about, "tmirror");

  const dir = mkdtempSync(join(tmpdir(), "velith-v082-"));
  try {
    const good = `enum Tree { Leaf, Node(Int, Tree, Tree) }
fn tsize(t: Tree) -> Int {
    return match t {
        Tree::Leaf => 0,
        Tree::Node(_, l, r) => 1 + (tsize(l) + tsize(r)),
    }
}
fn tmirror(t: Tree) -> Tree {
    return match t {
        Tree::Leaf => Tree::Leaf,
        Tree::Node(v, l, r) => Tree::Node(v, tmirror(r), tmirror(l)),
    }
}
fn f(t: Tree) -> Tree { return tmirror(t) }
proof tree_size_drift about tmirror {
    theorem forall t: Tree. tsize(tmirror(t)) == tsize(t)
    step base: tsize(tmirror(leaf())) == tsize(leaf()) by reduce
    step step: forall n: Nat. forall l: Tree. forall r: Tree. tsize(tmirror(l)) == tsize(l) -> tsize(tmirror(r)) == tsize(r) -> tsize(tmirror(node(n, l, r))) == tsize(node(n, l, r)) by intro {
        given n: Nat
        given l: Tree
        given r: Tree
        assume ihl: tsize(tmirror(l)) == tsize(l)
        assume ihr: tsize(tmirror(r)) == tsize(r)
        step red: tsize(tmirror(node(n, l, r))) == succ(add(tsize(tmirror(r)), tsize(tmirror(l)))) by reduce
        step marker1: succ(add(tsize(tmirror(r)), tsize(tmirror(l)))) == succ(add(tsize(tmirror(r)), tsize(tmirror(l)))) by refl
        step s1: succ(add(tsize(tmirror(r)), tsize(tmirror(l)))) == succ(add(tsize(r), tsize(tmirror(l)))) by subst using ihr, marker1
        step marker2: succ(add(tsize(r), tsize(tmirror(l)))) == succ(add(tsize(r), tsize(tmirror(l)))) by refl
        step s2: succ(add(tsize(r), tsize(tmirror(l)))) == succ(add(tsize(r), tsize(l))) by subst using ihl, marker2
        step s3a: tsize(tmirror(node(n, l, r))) == succ(add(tsize(r), tsize(tmirror(l)))) by trans using red, s1
        step s3: tsize(tmirror(node(n, l, r))) == succ(add(tsize(r), tsize(l))) by trans using s3a, s2
        step comm1: forall c2: Nat. add(tsize(r), c2) == add(c2, tsize(r)) by forall_elim using wide_add_comm with tsize(r)
        step comm2: add(tsize(r), tsize(l)) == add(tsize(l), tsize(r)) by forall_elim using comm1 with tsize(l)
        step marker3: succ(add(tsize(r), tsize(l))) == succ(add(tsize(r), tsize(l))) by refl
        step s4: succ(add(tsize(r), tsize(l))) == succ(add(tsize(l), tsize(r))) by subst using comm2, marker3
        step s5: tsize(tmirror(node(n, l, r))) == succ(add(tsize(l), tsize(r))) by trans using s3, s4
        step rhs: succ(add(tsize(l), tsize(r))) == tsize(node(n, l, r)) by reduce
        step body: tsize(tmirror(node(n, l, r))) == tsize(node(n, l, r)) by trans using s5, rhs
    }
    step main: forall t: Tree. tsize(tmirror(t)) == tsize(t) by tree_induction using base, step
}
`;
    const dirFile = join(dir, "good.vel");
    writeFileSync(dirFile, good);
    // Sanity: the proof and compiled enum functions validate together only when the
    // preceding wide_add_comm lemma is present; check the bridge directly on wideproof instead.
    const badMirror = good.replace("Tree::Node(v, l, r) => Tree::Node(v, tmirror(r), tmirror(l)),", "Tree::Node(v, l, r) => Tree::Node(v, tmirror(l), tmirror(r)),");
    const badMirrorFile = join(dir, "badmirror.vel");
    writeFileSync(badMirrorFile, badMirror);
    const badShape = good.replace("Node(Int, Tree, Tree)", "Node(Int, Tree)").replace("Tree::Node(v, l, r) => Tree::Node(v, tmirror(r), tmirror(l)),", "Tree::Node(v, r) => Tree::Node(v, tmirror(r)),").replace("fn tsize(t: Tree) -> Int {\n    return match t {\n        Tree::Leaf => 0,\n        Tree::Node(_, l, r) => 1 + (tsize(l) + tsize(r)),\n    }\n}\n", "fn tsize(t: Tree) -> Int { return 0 }\n");
    const badShapeFile = join(dir, "badshape.vel");
    writeFileSync(badShapeFile, badShape);
    // Bridge errors are reported before the kernel, without needing the helper theorem.
    const mirrorOut = run(["prove", join(dir, "badmirror.vel")]);
    assert.equal(mirrorOut.status, 1);
    assert.match(mirrorOut.stderr, /P013/);
    assert.match(mirrorOut.stderr, /tmirror does not match the kernel equation/);
    const shapeOut = run(["prove", join(dir, "badshape.vel")]);
    assert.equal(shapeOut.status, 1);
    assert.match(shapeOut.stderr, /P013/);
    assert.match(shapeOut.stderr, /does not match the kernel equation|does not have the kernel shape/);
    const missing = good.replace(/fn tsize\(t: Tree\) -> Int \{[\s\S]*?\n\}\n/, "");
    const missingFile = join(dir, "missing.vel");
    writeFileSync(missingFile, missing);
    const missingOut = run(["prove", missingFile]);
    assert.equal(missingOut.status, 1);
    assert.match(missingOut.stderr, /P013/);
    assert.match(missingOut.stderr, /no compiled fn tsize/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("v0.82 Tree explanation is regenerated for the compiled enum and stays in sync", () => {
  const wide = run(["explain", "--check", "../stdlib/wideproof.vel"]);
  assert.equal(wide.status, 0, wide.stderr);
  assert.match(wide.stdout, /wideproof\.explain\.txt: 281 claims, 34 theorem\(s\)/);
  const explain = read("stdlib/wideproof.explain.txt");
  assert.match(explain, /Function tmirror \(line \d+\)/);
  assert.match(explain, /Theorem wide_tree_size_mirror \(line \d+\), about tmirror/);
  assert.ok(!explain.includes("wide_tree_model"), "old model marker is gone");
  assert.ok(explain.includes("compiled enum"), "explanation says compiled enum");
});

test("v0.82 compiled Tree fold/mirror runtime bridge on C and Wasm", () => {
  const example = read("examples/treefold.vel");
  const cut = example.indexOf("\n// Build a small tree");
  assert.ok(cut > 0, "treefold main marker exists");
  const bridge = example.slice(0, cut) + `
fn build(seed: Int, depth: Int) -> Tree {
    if depth <= 0 { return Tree::Leaf }
    return Tree::Node(seed, build(seed + 1, depth - 1), build(seed + 2, depth - 1))
}
fn main() {
    var fails = 0
    var d = 0
    while d <= 8 {
        let t = build(d, d)
        let m = tree_mirror(t)
        if tree_fold(m) != tree_fold(t) { fails = fails + 1 }
        if tree_size(m) != tree_size(t) { fails = fails + 1 }
        if tree_fold(tree_mirror(m)) != tree_fold(t) { fails = fails + 1 }
        d = d + 1
    }
    if fails == 0 { print("tree bridge ok") } else { print("tree bridge FAIL") }
    print(fails)
    print(d)
}
`;
  const native = runVelith(bridge, "treebridge.vel");
  assert.equal(native.status, 0, native.stderr);
  assert.equal(native.stdout.trim(), "tree bridge ok\n0\n9");
  const wasm = runVelithWasm(bridge, "treebridge.vel");
  assert.deepEqual(wasm.output.join("\n"), "tree bridge ok\n0\n9");
});
