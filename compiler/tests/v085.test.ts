import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { formatSource } from "../src/formatter.ts";
import { errorCode } from "./helpers.ts";
import { provePaths } from "../src/proof.ts";
import { runVelith, runVelithWasm } from "./helpers.ts";

const root = fileURLToPath(new URL("../../", import.meta.url));
const cli = join(root, "compiler/src/cli.ts");
const read = (p: string) => readFileSync(join(root, p), "utf8");

function runCli(args: string[]) {
  return spawnSync(process.execPath, [cli, ...args], { cwd: join(root, "compiler"), encoding: "utf8" });
}

function firstLine(text: string): string {
  return text.split(/\r?\n/)[0] ?? "";
}

test("v0.85 Wasm CLI prints E0330, E0331 and E0332 without the internal error prefix", () => {
  const dir = mkdtempSync(join(tmpdir(), "velith-v085-cli-"));
  try {
    const cases: { name: string; source: string; expected: RegExp }[] = [
      {
        name: "overflow.vel",
        source: "fn main() {\n  let x: Int = 9223372036854775807\n  print(x + 1)\n}\n",
        expected: /^error\[E0330\]: integer overflow: Int addition result does not fit in the signed 64-bit range at .*overflow\.vel:3$/,
      },
      {
        name: "divzero.vel",
        source: "fn main() {\n  let z: Int = 0\n  print(10 / z)\n}\n",
        expected: /^error\[E0331\]: integer division by zero at .*divzero\.vel:3$/,
      },
      {
        name: "remzero.vel",
        source: "fn main() {\n  let z: Int = 0\n  print(10 % z)\n}\n",
        expected: /^error\[E0331\]: integer remainder by zero at .*remzero\.vel:3$/,
      },
      {
        name: "rec.vel",
        source: "fn rec(n: Int) -> Int {\n  if n == 0 { return 0 }\n  return 1 + rec(n - 1)\n}\nfn main() {\n  print(rec(4095))\n}\n",
        expected: /^error\[E0332\]: recursion limit exceeded: maximum call depth is 4096 frames at .*rec\.vel:1$/,
      },
    ];
    for (const c of cases) {
      const file = join(dir, c.name);
      writeFileSync(file, c.source);
      const cRun = runCli(["run", file]);
      const wRun = runCli(["run", "--wasm", file]);
      assert.equal(cRun.status, 1, `${c.name} C exit: ${cRun.stderr}`);
      assert.equal(wRun.status, 1, `${c.name} Wasm exit: ${wRun.stderr}`);
      assert.equal(firstLine(wRun.stderr), firstLine(cRun.stderr), `${c.name} first line must match`);
      assert.doesNotMatch(wRun.stderr, /internal error:/, `${c.name} Wasm CLI must not add the internal error prefix`);
      assert.match(firstLine(cRun.stderr), c.expected, `${c.name} C diagnostic`);
    }
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("v0.85 pub exports public items and keeps private items inside explicit-export modules", () => {
  const dir = mkdtempSync(join(tmpdir(), "velith-v085-pub-"));
  try {
    const lib = `pub fn open(x: Int) -> Int {
    return closed(x) + 1
}

fn closed(x: Int) -> Int {
    return x
}

pub struct Point {
    x: Int,
}

struct Secret {
    v: Int,
}

pub enum Color {
    Red,
    Green,
}

enum Hidden {
    A,
    B,
}
`;
    writeFileSync(join(dir, "lib.vel"), lib);
    const good = `import lib

fn main() {
    let p = lib::Point { x: 4 }
    print(lib::open(p.x))
    match lib::Color::Red {
        lib::Color::Red => print("red"),
        lib::Color::Green => print("green"),
    }
}
`;
    const mainFile = join(dir, "main.vel");
    writeFileSync(mainFile, good);
    const cGood = runCli(["run", mainFile]);
    const wGood = runCli(["run", "--wasm", mainFile]);
    assert.equal(cGood.status, 0, cGood.stderr);
    assert.equal(wGood.status, 0, wGood.stderr);
    assert.equal(cGood.stdout, "5\nred\n");
    assert.equal(wGood.stdout, "5\nred\n");

    const badCases: { name: string; source: string; code: string; needle: RegExp }[] = [
      {
        name: "private_fn_call",
        source: "import lib\nfn main() {\n    print(lib::closed(1))\n}\n",
        code: "E0333",
        needle: /function `lib::closed` is private in module `lib`/,
      },
      {
        name: "private_fn_value",
        source: "import lib\nfn main() {\n    let f = lib::closed\n    print(f(1))\n}\n",
        code: "E0333",
        needle: /function `lib::closed` is private in module `lib`/,
      },
      {
        name: "private_struct_literal",
        source: "import lib\nfn main() {\n    let s = lib::Secret { v: 1 }\n    print(s.v)\n}\n",
        code: "E0334",
        needle: /struct `lib::Secret` is private in module `lib`/,
      },
      {
        name: "private_struct_type",
        source: "import lib\nfn use_secret(s: lib::Secret) -> Int {\n    return s.v\n}\nfn main() {\n    print(1)\n}\n",
        code: "E0334",
        needle: /struct `lib::Secret` is private in module `lib`/,
      },
      {
        name: "private_enum_value",
        source: "import lib\nfn main() {\n    let h: Int = 1\n    match lib::Hidden::A {\n        lib::Hidden::A => print(1),\n        lib::Hidden::B => print(2),\n    }\n}\n",
        code: "E0335",
        needle: /enum `lib::Hidden` is private in module `lib`/,
      },
      {
        name: "private_enum_type",
        source: "import lib\nfn use_hidden(h: lib::Hidden) -> Int {\n    return 1\n}\nfn main() {\n    print(1)\n}\n",
        code: "E0335",
        needle: /enum `lib::Hidden` is private in module `lib`/,
      },
    ];
    for (const c of badCases) {
      const file = join(dir, c.name + ".vel");
      writeFileSync(file, c.source);
      const cRun = runCli(["run", file]);
      const wRun = runCli(["run", "--wasm", file]);
      assert.equal(cRun.status, 1, `${c.name} C must fail`);
      assert.equal(wRun.status, 1, `${c.name} Wasm must fail`);
      const cErr = firstLine(cRun.stderr);
      const wErr = firstLine(wRun.stderr);
      assert.equal(wErr, cErr, `${c.name} C and Wasm diagnostics must agree`);
      assert.match(cErr, new RegExp(`^error\\[${c.code}\\]:`), `${c.name} code`);
      assert.match(cErr, c.needle, `${c.name} message`);
    }

    // A module with no `pub` item keeps the v0.6 all-exported compatibility rule.
    writeFileSync(join(dir, "legacy.vel"), "fn legacy_add(a: Int, b: Int) -> Int {\n    return a + b\n}\n");
    const legacyMain = join(dir, "legacy_main.vel");
    writeFileSync(legacyMain, "import legacy\nfn main() {\n    print(legacy::legacy_add(2, 3))\n}\n");
    const cLegacy = runCli(["run", legacyMain]);
    const wLegacy = runCli(["run", "--wasm", legacyMain]);
    assert.equal(cLegacy.status, 0, cLegacy.stderr);
    assert.equal(wLegacy.status, 0, wLegacy.stderr);
    assert.equal(cLegacy.stdout, "5\n");
    assert.equal(wLegacy.stdout, "5\n");
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("v0.85 pub syntax errors, parser and formatter", () => {
  assert.equal(errorCode("pub(pkg) fn f() { }\nfn main() { }\n", "p.vel"), "E0202");
  const pubProof = runCli(["check", join(root, "examples/hello.vel")]);
  assert.equal(pubProof.status, 0);
  const dir = mkdtempSync(join(tmpdir(), "velith-v085-pubsyn-"));
  try {
    const pkg = join(dir, "pkg.vel");
    writeFileSync(pkg, "pub(pkg) fn f() -> Int { return 1 }\nfn main() { }\n");
    const r1 = runCli(["check", pkg]);
    assert.equal(r1.status, 1);
    assert.match(firstLine(r1.stderr), /^error\[E0202\]: `pub\(pkg\)` visibility is not supported yet/);

    const nested = join(dir, "nested.vel");
    writeFileSync(nested, "fn main() {\n    pub fn f() { }\n}\n");
    const r2 = runCli(["check", nested]);
    assert.equal(r2.status, 1);
    assert.match(firstLine(r2.stderr), /^error\[E0203\]: `pub` is only allowed on top-level declarations/);

    const src = "pub struct P {\n    x: Int,\n}\n\npub enum E {\n    A,\n    B,\n}\n\npub fn f(p: P) -> Int {\n    return p.x\n}\n";
    const formatted = formatSource("lib.vel", src);
    assert.match(formatted, /^pub struct P \{/m);
    assert.match(formatted, /^pub enum E \{/m);
    assert.match(formatted, /^pub fn f\(/m);
    assert.equal(formatSource("lib.vel", formatted), formatted);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("v0.85 sorted-list proof checks sorted_cons, rejects the unsorted pair and runs sorted on C and Wasm", () => {
  const checked = provePaths([join(root, "stdlib/mathproof.vel")]);
  assert.equal(checked.theorems.length, 20);
  assert.equal(checked.totalSteps, 194);
  const byName = new Map(checked.theorems.map((t) => [t.name, t]));
  assert.ok(byName.has("sorted_cons"), "sorted_cons is checked");
  assert.ok(byName.has("sorted_unsorted_pair"), "sorted_unsorted_pair is checked");
  assert.equal(byName.get("sorted_cons")!.about, "sorted");

  const bridge = `import std::mathproof as mp

fn main() {
    let empty: List<Int> = []
    let one: List<Int> = [7]
    let two: List<Int> = [1, 2]
    let dup: List<Int> = [1, 2, 2, 3]
    let bad: List<Int> = [2, 1]
    let bad3: List<Int> = [1, 3, 2]
    if mp::sorted(empty) { print("empty true") } else { print("empty false") }
    if mp::sorted(one) { print("one true") } else { print("one false") }
    if mp::sorted(two) { print("two true") } else { print("two false") }
    if mp::sorted(dup) { print("dup true") } else { print("dup false") }
    if mp::sorted(bad) { print("bad true") } else { print("bad false") }
    if mp::sorted(bad3) { print("bad3 true") } else { print("bad3 false") }
}
`;
  const expected = ["empty true", "one true", "two true", "dup true", "bad false", "bad3 false"];
  const c = runVelith(bridge, "sorted_bridge.vel");
  assert.equal(c.status, 0, c.stderr);
  assert.deepEqual(c.stdout.trimEnd().split("\n"), expected);
  const w = runVelithWasm(bridge, "sorted_bridge.vel");
  assert.deepEqual(w.output, expected);

  const dir = mkdtempSync(join(tmpdir(), "velith-v085-sorted-"));
  try {
    const badProof = join(dir, "sorted_bad.vel");
    writeFileSync(badProof, `fn sorted(xs: List<Int>) -> Bool {
    return true
}

proof sorted_claim about sorted {
    theorem sorted(cons(2, cons(1, nil))) == true
    step main: sorted(cons(2, cons(1, nil))) == true by reduce
}
`);
    const r = runCli(["prove", badProof]);
    assert.equal(r.status, 1, "the unsorted pair must be rejected");
    assert.match(r.stderr, /P004/);
    assert.match(r.stderr, /left side reduces to `false`/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("v0.85 std::text adds repeat, trim_start, trim_end and split_lines with limits", () => {
  const program = `import std::text

fn main() {
    print(text::repeat("ab", 3))
    print(text::repeat("x", 0))
    print(text::repeat("x", -2))
    print("[" + text::trim_start(" \\t\\r\\n hi \\t") + "]")
    print("[" + text::trim_start("abc") + "]")
    print("[" + text::trim_start("   ") + "]")
    print("[" + text::trim_end(" \\t hi \\t\\r\\n ") + "]")
    print("[" + text::trim_end("abc") + "]")
    let none = text::split_lines("")
    let lines = text::split_lines("a\\r\\nb\\n\\nc\\n")
    let bare = text::split_lines("x\\ry\\rz")
    print(from_int(len(none)))
    print(from_int(len(lines)))
    var i = 0
    while i < len(lines) {
        print("<" + lines[i] + ">")
        i = i + 1
    }
    print(from_int(len(bare)))
    print(bare[0])
}
`;
  const expected = [
    "ababab",
    "",
    "",
    "[hi \t]",
    "[abc]",
    "[]",
    "[ \t hi]",
    "[abc]",
    "0",
    "4",
    "<a>",
    "<b>",
    "<>",
    "<c>",
    "1",
    "x\ry\rz",
  ];
  const c = runVelith(program, "text85.vel");
  assert.equal(c.status, 0, c.stderr);
  assert.deepEqual(c.stdout.trimEnd().split("\n"), expected);
  const w = runVelithWasm(program, "text85.vel");
  assert.deepEqual(w.output, expected);
});
