import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { formatSource } from "../src/formatter.ts";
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

test("v0.86 Int multiplication laws are proved and false multiplication claims are rejected", () => {
  const checked = provePaths([join(root, "stdlib/wideproof.vel")]);
  assert.equal(checked.theorems.length, 23);
  assert.equal(checked.totalSteps, 136);
  const byName = new Map(checked.theorems.map((t) => [t.name, t]));
  for (const name of [
    "wide_int_mul_comm",
    "wide_int_mul_assoc",
    "wide_int_mul_distrib",
    "wide_int_mul_zero",
    "wide_int_mul_one",
    "wide_int_mul_neg",
  ]) {
    const t = byName.get(name);
    assert.ok(t, `${name} is checked`);
    assert.equal(t.about, "wide_imul", `${name} is about wide_imul`);
  }
  assert.equal(byName.get("wide_int_mul_comm")!.steps, 13);
  assert.equal(byName.get("wide_int_mul_assoc")!.steps, 17);
  assert.equal(byName.get("wide_int_mul_distrib")!.steps, 2);

  const human = runCli(["prove", "../stdlib/wideproof.vel"]);
  assert.equal(human.status, 0, human.stderr);
  assert.match(human.stdout, /wide_int_mul_comm about wide_imul - 13 steps/);
  assert.match(human.stdout, /checked 23 theorem\(s\), 136 step\(s\)/);
  const explain = runCli(["explain", "--check", "../stdlib/wideproof.vel"]);
  assert.equal(explain.status, 0, explain.stderr);
  assert.match(explain.stdout, /wideproof\.explain\.txt: 221 claims, 23 theorem\(s\)/);

  const dir = mkdtempSync(join(tmpdir(), "velith-v086-mul-"));
  try {
    const good = join(dir, "mul_good.vel");
    writeFileSync(
      good,
      read("stdlib/wideproof.vel") +
        `\nproof mul_literal about wide_imul {\n  theorem imul(2, 3) == 6\n  step main: imul(2, 3) == 6 by reduce\n}\n\nproof mul_negative about wide_imul {\n  theorem imul(-2, 3) == -6\n  step main: imul(-2, 3) == -6 by reduce\n}\n`,
    );
    const ok = runCli(["prove", good]);
    assert.equal(ok.status, 0, ok.stderr);

    const bad = join(dir, "mul_bad.vel");
    writeFileSync(
      bad,
      `fn wide_imul(a: Int, b: Int) -> Int {\n  return a * b\n}\n\nproof mul_false about wide_imul {\n  theorem imul(2, 3) == 7\n  step main: imul(2, 3) == 7 by reduce\n}\n`,
    );
    const rejected = runCli(["prove", bad]);
    assert.equal(rejected.status, 1);
    assert.match(rejected.stderr, /P004/);
    assert.match(rejected.stderr, /left side reduces to `6`/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("v0.86 private struct fields are checked on C and Wasm with E0336", () => {
  const dir = mkdtempSync(join(tmpdir(), "velith-v086-field-"));
  try {
    const lib = `pub struct Account {
    pub id: Int,
    secret: Int,
}

pub fn make(id: Int, secret: Int) -> Account {
    return Account { id: id, secret: secret }
}

pub fn leak(a: Account) -> Int {
    return a.secret
}

pub struct Open {
    value: Int,
}
`;
    writeFileSync(join(dir, "lib.vel"), lib);
    const good = `import lib

fn main() {
    let a = lib::make(7, 9)
    print(a.id)
    print(lib::leak(a))
    let o = lib::Open { value: 3 }
    print(o.value)
}
`;
    const goodFile = join(dir, "good.vel");
    writeFileSync(goodFile, good);
    const cGood = runCli(["run", goodFile]);
    const wGood = runCli(["run", "--wasm", goodFile]);
    assert.equal(cGood.status, 0, cGood.stderr);
    assert.equal(wGood.status, 0, wGood.stderr);
    assert.equal(cGood.stdout, "7\n9\n3\n");
    assert.equal(wGood.stdout, "7\n9\n3\n");

    const badCases: { name: string; source: string; needle: RegExp }[] = [
      {
        name: "read_private",
        source: `import lib\nfn main() {\n    let a = lib::make(7, 9)\n    print(a.secret)\n}\n`,
        needle: /^error\[E0336\]: field `lib::Account\.secret` is private in module `lib`/,
      },
      {
        name: "literal_private",
        source: `import lib\nfn main() {\n    let a = lib::Account { id: 1, secret: 2 }\n    print(a.id)\n}\n`,
        needle: /^error\[E0336\]: field `lib::Account\.secret` is private in module `lib`/,
      },
      {
        name: "assign_private",
        source: `import lib\nfn main() {\n    var a = lib::make(1, 2)\n    a.secret = 5\n    print(a.id)\n}\n`,
        needle: /^error\[E0336\]: field `lib::Account\.secret` is private in module `lib`/,
      },
    ];
    for (const c of badCases) {
      const file = join(dir, `${c.name}.vel`);
      writeFileSync(file, c.source);
      const cRun = runCli(["run", file]);
      const wRun = runCli(["run", "--wasm", file]);
      assert.equal(cRun.status, 1, `${c.name} C status`);
      assert.equal(wRun.status, 1, `${c.name} Wasm status`);
      assert.equal(firstLine(wRun.stderr), firstLine(cRun.stderr), `${c.name} first line must match`);
      assert.match(firstLine(cRun.stderr), c.needle, `${c.name} diagnostic`);
    }
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("v0.86 private methods are checked on C and Wasm with E0337 and pub fields/methods format", () => {
  const dir = mkdtempSync(join(tmpdir(), "velith-v086-method-"));
  try {
    const lib = `pub struct Vault {
    pub value: Int,
}

pub fn (v: Vault) open() -> Int {
    return v.value
}

fn (v: Vault) hidden() -> Int {
    return v.value
}

pub fn reveal(v: Vault) -> Int {
    return v.hidden()
}

pub struct Plain {
    n: Int,
}

fn (p: Plain) twice() -> Int {
    return p.n * 2
}
`;
    writeFileSync(join(dir, "lib.vel"), lib);
    const good = `import lib

fn main() {
    let v = lib::Vault { value: 4 }
    print(v.open())
    print(lib::reveal(v))
    let p = lib::Plain { n: 5 }
    print(p.twice())
}
`;
    const goodFile = join(dir, "good.vel");
    writeFileSync(goodFile, good);
    const cGood = runCli(["run", goodFile]);
    const wGood = runCli(["run", "--wasm", goodFile]);
    assert.equal(cGood.status, 0, cGood.stderr);
    assert.equal(wGood.status, 0, wGood.stderr);
    assert.equal(cGood.stdout, "4\n4\n10\n");
    assert.equal(wGood.stdout, "4\n4\n10\n");

    const badCases: { name: string; source: string; needle: RegExp }[] = [
      {
        name: "call_private",
        source: `import lib\nfn main() {\n    let v = lib::Vault { value: 1 }\n    print(v.hidden())\n}\n`,
        needle: /^error\[E0337\]: method `lib::Vault\.hidden` is private in module `lib`/,
      },
      {
        name: "ref_private",
        source: `import lib\nfn main() {\n    let v = lib::Vault { value: 1 }\n    let f = v.hidden\n    print(f())\n}\n`,
        needle: /^error\[E0337\]: method `lib::Vault\.hidden` is private in module `lib`/,
      },
    ];
    for (const c of badCases) {
      const file = join(dir, `${c.name}.vel`);
      writeFileSync(file, c.source);
      const cRun = runCli(["run", file]);
      const wRun = runCli(["run", "--wasm", file]);
      assert.equal(cRun.status, 1, `${c.name} C status`);
      assert.equal(wRun.status, 1, `${c.name} Wasm status`);
      assert.equal(firstLine(wRun.stderr), firstLine(cRun.stderr), `${c.name} first line must match`);
      assert.match(firstLine(cRun.stderr), c.needle, `${c.name} diagnostic`);
    }

    const src = "pub struct P {\n    pub x: Int,\n    hidden: Int,\n}\n\npub fn (p: P) open() -> Int {\n    return p.x\n}\n";
    const formatted = formatSource("lib.vel", src);
    assert.match(formatted, /^pub struct P \{/m);
    assert.match(formatted, /^    pub x: Int,$/m);
    assert.match(formatted, /^    hidden: Int,$/m);
    assert.match(formatted, /^pub fn \(p: P\) open\(\) -> Int \{/m);
    assert.equal(formatSource("lib.vel", formatted), formatted);

    const enumPub = join(dir, "enumpub.vel");
    writeFileSync(enumPub, "enum E {\n    pub A,\n}\nfn main() { }\n");
    const r1 = runCli(["check", enumPub]);
    assert.equal(r1.status, 1);
    assert.match(firstLine(r1.stderr), /^error\[E0203\]: `pub` is only allowed on top-level declarations and struct fields/);

    const fieldPkg = join(dir, "fieldpkg.vel");
    writeFileSync(fieldPkg, "struct P {\n    pub(pkg) x: Int,\n}\nfn main() { }\n");
    const r2 = runCli(["check", fieldPkg]);
    assert.equal(r2.status, 1);
    assert.match(firstLine(r2.stderr), /^error\[E0202\]: `pub\(pkg\)` visibility is not supported yet/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("v0.86 std::text adds split_words, indent_lines and count_occurrences on C and Wasm", () => {
  const program = `import std::text

fn main() {
    let words = text::split_words("  a\\tb\\n\\nc  ")
    print(from_int(len(words)))
    var i = 0
    while i < len(words) {
        print("<" + words[i] + ">")
        i = i + 1
    }
    print(from_int(len(text::split_words("   \\t\\n"))))
    print(from_int(len(text::split_words(""))))
    print("[" + replace(text::indent_lines("a\\nb", "> "), "\\n", "|") + "]")
    print("[" + replace(text::indent_lines("a\\n", "> "), "\\n", "|") + "]")
    print("[" + text::indent_lines("", "> ") + "]")
    print("[" + replace(text::indent_lines("a\\r\\nb", "-"), "\\n", "|") + "]")
    print(from_int(text::count_occurrences("aaaa", "aa")))
    print(from_int(text::count_occurrences("abcabc", "bc")))
    print(from_int(text::count_occurrences("abc", "")))
    print(from_int(text::count_occurrences("abc", "z")))
}
`;
  const expected = [
    "3",
    "<a>",
    "<b>",
    "<c>",
    "0",
    "0",
    "[> a|> b]",
    "[> a|]",
    "[]",
    "[-a\r|-b]",
    "2",
    "2",
    "0",
    "0",
  ];
  const c = runVelith(program, "text86.vel");
  assert.equal(c.status, 0, c.stderr);
  assert.deepEqual(c.stdout.trimEnd().split("\n"), expected);
  const w = runVelithWasm(program, "text86.vel");
  assert.deepEqual(w.output, expected);
});

test("v0.86 std::time adds iso_datetime, days_from_iso and weekday_name on C and Wasm", () => {
  const program = `import std::time

fn main() {
    print(time::iso_datetime(0))
    print(time::iso_datetime(-1))
    print(time::iso_datetime(951782400))
    print(time::weekday_name(0))
    print(time::weekday_name(-1))
    print(match time::days_from_iso("1970-01-01") { Ok(v) => from_int(v), Err(e) => e })
    print(match time::days_from_iso("2024-02-29") { Ok(v) => from_int(v), Err(e) => e })
    print(match time::days_from_iso("2023-02-29") { Ok(v) => from_int(v), Err(e) => e })
    print(match time::days_from_iso("2024-13-01") { Ok(v) => from_int(v), Err(e) => e })
    print(match time::days_from_iso("2024-00-10") { Ok(v) => from_int(v), Err(e) => e })
    print(match time::days_from_iso("2024-01-00") { Ok(v) => from_int(v), Err(e) => e })
    print(match time::days_from_iso("2024-1-01") { Ok(v) => from_int(v), Err(e) => e })
    print(match time::days_from_iso("abcd-01-01") { Ok(v) => from_int(v), Err(e) => e })
    print(match time::days_from_iso("10000-01-01") { Ok(v) => from_int(v), Err(e) => e })
    print(time::iso_date(19782))
}
`;
  const expected = [
    "1970-01-01T00:00:00Z",
    "1969-12-31T23:59:59Z",
    "2000-02-29T00:00:00Z",
    "Thursday",
    "Wednesday",
    "0",
    "19782",
    "days_from_iso: day out of range for month",
    "days_from_iso: month out of range 1..12",
    "days_from_iso: month out of range 1..12",
    "days_from_iso: day out of range for month",
    "days_from_iso: expected YYYY-MM-DD",
    "days_from_iso: expected digits in YYYY-MM-DD",
    "days_from_iso: expected YYYY-MM-DD",
    "2024-02-29",
  ];
  const c = runVelith(program, "time86.vel");
  assert.equal(c.status, 0, c.stderr);
  assert.deepEqual(c.stdout.trimEnd().split("\n"), expected);
  const w = runVelithWasm(program, "time86.vel");
  assert.deepEqual(w.output, expected);
});
