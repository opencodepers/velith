// v0.15 tests: Result, Option, `?`, unwrap/expect/panic, fallible stdlib and updated apps.
import assert from "node:assert/strict";
import { test } from "node:test";
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { CompileError } from "../src/diagnostics.ts";
import { buildNative, buildWasm } from "../src/driver.ts";
import { formatSource } from "../src/formatter.ts";
import { lintSource } from "../src/linter.ts";
import { errorCode, errorMessage, runVelith, runVelithWasm } from "./helpers.ts";

const velithUrl = new URL("../../demos/velith.js", import.meta.url).href;
await import(velithUrl);
const Velith = (globalThis as unknown as { Velith: any }).Velith;

const CLI = fileURLToPath(new URL("../src/cli.ts", import.meta.url));
const ROOT = fileURLToPath(new URL("../../", import.meta.url));

function runCli(args: string[], cwd: string) {
  const r = spawnSync(process.execPath, [CLI, ...args], { cwd, encoding: "utf8" });
  if (r.error) throw r.error;
  return { status: r.status, stdout: r.stdout ?? "", stderr: r.stderr ?? "" };
}

test("v0.15 Result and Option work as return types, struct fields, list elements and match on C and Wasm", () => {
  const source = `struct Job {
    name: String,
    result: Result<Int, String>,
    note: Option<String>,
}

fn ok_job(name: String) -> Job {
    return Job { name: name, result: Ok(3), note: Some("ready") }
}

fn bad_job() -> Job {
    return Job { name: "bad", result: Result::Err("missing"), note: None }
}

fn show_job(job: Job) {
    match job.result {
        Ok(n) => print(job.name + " result ok " + from_int(n)),
        Err(e) => print(job.name + " result err " + e),
    }
    match job.note {
        Some(note) => print(job.name + " note " + note),
        None => print(job.name + " no note"),
    }
}

fn show_result(value: Result<Int, String>) {
    match value {
        Ok(n) => print("list ok " + from_int(n)),
        Err(e) => print("list err " + e),
    }
}

fn main() {
    let jobs: List<Job> = [ok_job("ada"), bad_job(), Job { name: "lin", result: Ok(-1), note: Some("later") }]
    var i = 0
    while i < len(jobs) {
        show_job(jobs[i])
        i = i + 1
    }
    let values: List<Result<Int, String>> = [Ok(1), Err("two"), Result::Ok(3)]
    i = 0
    while i < len(values) {
        show_result(values[i])
        i = i + 1
    }
    let opt: Option<Int> = Some(9)
    let none: Option<Int> = Option::None
    let total = match opt {
        Some(n) => n,
        None => 0,
    }
    print("opt " + from_int(total))
    print(match none {
        Some(n) => "some " + from_int(n),
        None => "none",
    })
}
`;
  const expected = [
    "ada result ok 3",
    "ada note ready",
    "bad result err missing",
    "bad no note",
    "lin result ok -1",
    "lin note later",
    "list ok 1",
    "list err two",
    "list ok 3",
    "opt 9",
    "none",
  ];
  const native = runVelith(source, "v015.vel");
  assert.equal(native.status, 0, native.stderr);
  assert.deepEqual(native.stdout.trimEnd().split("\n"), expected);
  const wasm = runVelithWasm(source, "v015.vel");
  assert.deepEqual(wasm.output, expected);
});

test("v0.15 ? propagates Result errors and Option None on C and Wasm", () => {
  const source = `fn parse_positive(text: String) -> Result<Int, String> {
    let value = parse_int(text)?
    if value <= 0 {
        return Err("not positive")
    }
    return Ok(value)
}

fn first_even(values: List<Int>) -> Option<Int> {
    var i = 0
    while i < len(values) {
        if values[i] % 2 == 0 {
            return Some(values[i])
        }
        i = i + 1
    }
    return None
}

fn bump_first_even(values: List<Int>) -> Option<Int> {
    let value = first_even(values)?
    return Some(value + 1)
}

fn describe_positive(text: String) -> Result<String, String> {
    let value = parse_positive(text)?
    return Ok("ok " + from_int(value))
}

fn main() {
    match describe_positive("7") {
        Ok(text) => print(text),
        Err(err) => print("err " + err),
    }
    match describe_positive("x") {
        Ok(text) => print(text),
        Err(err) => print("err " + err),
    }
    match describe_positive("-2") {
        Ok(text) => print(text),
        Err(err) => print("err " + err),
    }
    match bump_first_even([1, 3, 4, 6]) {
        Some(value) => print("even " + from_int(value)),
        None => print("no even"),
    }
    match bump_first_even([1, 3, 5]) {
        Some(value) => print("even " + from_int(value)),
        None => print("no even"),
    }
    let found = first_even([1, 2]).unwrap()
    print("base " + from_int(found))
}
`;
  const native = runVelith(source, "v015.vel");
  assert.equal(native.status, 0, native.stderr);
  assert.deepEqual(native.stdout.trimEnd().split("\n"), [
    "ok 7",
    "err invalid integer: x",
    "err not positive",
    "even 5",
    "no even",
    "base 2",
  ]);
  const wasm = runVelithWasm(source, "v015.vel");
  assert.deepEqual(wasm.output, [
    "ok 7",
    "err invalid integer",
    "err not positive",
    "even 5",
    "no even",
    "base 2",
  ]);
});

test("v0.15 ? and method diagnostics give clear codes and suggestions", () => {
  assert.equal(errorCode('fn main() { let n = parse_int("1")? }\n'), "E0327");
  const mainMsg = errorMessage('fn main() { let n = parse_int("1")? }\n');
  assert.match(mainMsg, /cannot return from function `main`/);
  assert.match(mainMsg, /move this code into a function that returns `-> Result<\.\.\., String>`/);

  const optionInResult = errorMessage(
    "fn pick(flag: Bool) -> Result<Int, String> {\n    let x = opt(flag)?\n    return Ok(x)\n}\nfn opt(flag: Bool) -> Option<Int> {\n    if flag { return Some(1) }\n    return None\n}\n",
  );
  assert.match(optionInResult, /E0327/);
  assert.match(optionInResult, /change the return type of `pick` to `Option<\.\.\.>`/);

  const errMismatch = errorMessage(
    'fn f() -> Result<Int, Int> {\n    let n = parse_int("1")?\n    return Ok(n)\n}\n',
  );
  assert.match(errMismatch, /E0301/);
  assert.match(errMismatch, /error type must match/);
  assert.match(errMismatch, /Result<Int, String>/);
  assert.match(errMismatch, /Result<Int, Int>/);

  assert.equal(errorCode('fn main() { let x = 5? }\n'), "E0327");
  assert.match(errorMessage('fn main() { let x = 5? }\n'), /needs a `Result<T, E>` or an `Option<T>` value/);
  assert.equal(errorCode("fn main() { let x = 5.unwrap() }\n"), "E0320");
  assert.equal(errorCode("fn main() { let x = parse_int(\"1\").expect() }\n"), "E0303");
  assert.equal(errorCode('fn main() { let x = parse_int("1").expect(1) }\n'), "E0301");
  assert.equal(errorCode("fn main() { panic(1) }\n"), "E0301");
  assert.equal(errorCode("fn main() { panic() }\n"), "E0303");
});

test("v0.15 unwrap, expect and panic stop native and Wasm programs with clear messages", () => {
  const sources: Array<{ label: string; source: string; native: RegExp; where: RegExp }> = [
    {
      label: "result unwrap",
      source: 'fn main() {\n    let r: Result<Int, String> = Err("no value")\n    print(from_int(r.unwrap()))\n}\n',
      native: /panic: called unwrap on Result::Err: no value at test\.vel:3/,
      where: /called unwrap on Result::Err: no value at test\.vel:3/,
    },
    {
      label: "option unwrap",
      source: "fn main() {\n    let o: Option<Int> = None\n    print(from_int(o.unwrap()))\n}\n",
      native: /panic: called unwrap on Option::None at test\.vel:3/,
      where: /called unwrap on Option::None at test\.vel:3/,
    },
    {
      label: "result expect",
      source: 'fn main() {\n    let r: Result<Int, String> = Err("bad input")\n    print(from_int(r.expect("need a number")))\n}\n',
      native: /panic: need a number: bad input at test\.vel:3/,
      where: /need a number: bad input at test\.vel:3/,
    },
    {
      label: "option expect",
      source: 'fn main() {\n    let o: Option<Int> = None\n    print(from_int(o.expect("missing item")))\n}\n',
      native: /panic: missing item at test\.vel:3/,
      where: /missing item at test\.vel:3/,
    },
    {
      label: "panic builtin",
      source: 'fn main() {\n    print("before")\n    panic("stopped here")\n}\n',
      native: /panic: stopped here/,
      where: /panic: stopped here/,
    },
  ];
  for (const item of sources) {
    const native = runVelith(item.source, "test.vel");
    assert.notEqual(native.status, 0, `${item.label} native should fail`);
    assert.match(native.stderr, item.native, item.label);
    if (item.label === "panic builtin") assert.equal(native.stdout, "before\n");
    const bytes = buildWasm("test.vel", item.source);
    assert.throws(() => {
      const program = Velith.instantiate(bytes, (line: string) => void line, {});
      program.run("main");
    }, item.where, `${item.label} Wasm loader message`);
  }
});

test("v0.15 Wasm panic reports through console and the page error state", () => {
  const source = 'fn main() {\n    panic("bad weather payload")\n}\n';
  const bytes = buildWasm("panic.vel", source);
  const errors: string[] = [];
  const oldError = console.error;
  console.error = (...args: unknown[]) => errors.push(args.map(String).join(" "));
  try {
    const page = { state: "loading", error: "", result: "" };
    let program: any;
    try {
      program = Velith.instantiate(bytes, () => {}, {});
      program.run("main");
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      page.state = "error";
      page.error = msg;
      page.result = "Runtime error: " + msg + "\nThe program stopped before it finished.";
    }
    assert.equal(page.state, "error");
    assert.match(page.error, /panic: bad weather payload/);
    assert.match(page.result, /The program stopped before it finished/);
    assert.ok(program, "the loader returned a program before the panic");
  } finally {
    console.error = oldError;
  }
  assert.ok(errors.some((line) => line.includes("panic: bad weather payload")), `console.error lines: ${errors.join(" | ")}`);
});

test("v0.15 parse_int and parse_float return Result, with clearly named _or forms", () => {
  const source = `fn show_int(r: Result<Int, String>) {
    match r {
        Ok(v) => print("int " + from_int(v)),
        Err(e) => print("int-err " + e),
    }
}

fn show_float(r: Result<Float, String>) {
    match r {
        Ok(v) => print("float " + from_float(v)),
        Err(e) => print("float-err " + e),
    }
}

fn main() {
    show_int(parse_int(" 42 "))
    show_int(parse_int("x"))
    show_float(parse_float("2.5"))
    show_float(parse_float("nope"))
    print("or-int " + from_int(parse_int_or("x", 7)))
    print("or-float " + from_float(parse_float_or("x", 1.25)))
}
`;
  const native = runVelith(source, "v015.vel");
  assert.equal(native.status, 0, native.stderr);
  assert.deepEqual(native.stdout.trimEnd().split("\n"), [
    "int 42",
    "int-err invalid integer: x",
    "float 2.5",
    "float-err invalid float: nope",
    "or-int 7",
    "or-float 1.25",
  ]);
  const wasm = runVelithWasm(source, "v015.vel");
  assert.deepEqual(wasm.output, [
    "int 42",
    "int-err invalid integer",
    "float 2.5",
    "float-err invalid float",
    "or-int 7",
    "or-float 1.25",
  ]);
});

test("v0.15 std/io read_file and write_file return Result and report failure paths", () => {
  const dir = mkdtempSync(join(tmpdir(), "velith-v015-io-"));
  try {
    const missing = join(dir, "missing.txt").replace(/\\/g, "\\\\");
    const badWrite = join(dir, "no-such-dir", "out.txt").replace(/\\/g, "\\\\");
    const good = join(dir, "ok.txt").replace(/\\/g, "\\\\");
    const source = `import std::io as io

fn show_read(r: Result<String, String>) {
    match r {
        Ok(text) => print("read " + text),
        Err(err) => print("read-err " + err),
    }
}

fn show_write(r: Result<Bool, String>) {
    match r {
        Ok(ok) => print("write " + str(ok)),
        Err(err) => print("write-err " + err),
    }
}

fn main() {
    show_write(io::write_file("${good}", "hello"))
    show_read(io::read_file("${good}"))
    show_read(io::read_file("${missing}"))
    show_write(io::write_file("${badWrite}", "x"))
}
`;
    const r = runVelith(source, "io.vel");
    assert.equal(r.status, 0, r.stderr);
    const lines = r.stdout.trimEnd().split("\n");
    assert.equal(lines[0], "write true");
    assert.equal(lines[1], "read hello");
    assert.match(lines[2]!, /^read-err io::read_file: /);
    assert.match(lines[3]!, /^write-err io::write_file: /);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("v0.15 todo CLI reports invalid JSON, missing ids and file write errors", () => {
  const dir = mkdtempSync(join(tmpdir(), "velith-v015-todo-"));
  try {
    const bin = join(dir, process.platform === "win32" ? "todo.exe" : "todo");
    const build = runCli(["build", "-o", bin], join(ROOT, "examples", "todo"));
    assert.equal(build.status, 0, build.stderr);
    const run = (args: string[]) => {
      const r = spawnSync(bin, args, { encoding: "utf8" });
      if (r.error) throw r.error;
      return { status: r.status, stdout: r.stdout ?? "", stderr: r.stderr ?? "" };
    };
    const badJson = join(dir, "bad.json");
    writeFileSync(badJson, "{bad");
    const badLoad = run(["--file", badJson, "list"]);
    assert.equal(badLoad.status, 1);
    assert.match(badLoad.stderr, /todo: cannot load `.*bad\.json`: /);

    const data = join(dir, "todo.json");
    assert.equal(run(["--file", data, "add", "Buy milk"]).status, 0);
    const missing = run(["--file", data, "done", "9"]);
    assert.equal(missing.status, 1);
    assert.match(missing.stderr, /no item with id `9`/);
    const nonNumeric = run(["--file", data, "done", "abc"]);
    assert.equal(nonNumeric.status, 1);
    assert.match(nonNumeric.stderr, /no item with id `abc`/);

    const noDir = join(dir, "nope", "todo.json");
    const badSave = run(["--file", noDir, "add", "Will fail"]);
    assert.equal(badSave.status, 1);
    assert.match(badSave.stderr, /todo: cannot save `.*nope.*todo\.json`: io::write_file: /);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("v0.15 formatter and linter support ?, Result, Option and the new built-ins", () => {
  const source = `fn pick(n: Int) -> Result<Int, String> {
  let value = parse_int("4")?
  if n < 0 { return Err("negative") }
  return Ok(value + n)
}

fn maybe(flag: Bool) -> Option<Int> {
  if flag { return Some(1) }
  return None
}

fn main() {
  let result = pick(2).expect("pick worked")
  let item = maybe(true).unwrap()
  print(from_int(result + item))
  let fallback = parse_int_or("x", 0)
  panic("boom " + from_int(fallback))
}
`;
  const once = formatSource("new.vel", source);
  assert.equal(formatSource("new.vel", once), once);
  assert.ok(once.includes('let value = parse_int("4")?'), once);
  assert.ok(once.includes("return Result::Ok(value + n)") || once.includes("return Ok(value + n)"), once);
  assert.ok(once.includes('.expect("pick worked")') && once.includes(".unwrap()"), once);
  const diags = lintSource("new.vel", once);
  assert.ok(!diags.some((d) => d.message.includes("parse_int") || d.message.includes("`value`") || d.message.includes("`result`")), JSON.stringify(diags));
});

test("v0.15 demos and playground presets use Result, Option and ?", () => {
  const budget = readFileSync(join(ROOT, "demos", "budget.vel"), "utf8");
  assert.match(budget, /parse_float\(/);
  assert.match(budget, /Result<Bool, String>/);
  assert.match(budget, /json::parse\(text\)\?/);
  const weather = readFileSync(join(ROOT, "demos", "weather.vel"), "utf8");
  assert.match(weather, /fn on_done\(body: String\)/);
  assert.match(weather, /let parsed = json::parse\(body\)/);
  const errors = readFileSync(join(ROOT, "examples", "playground", "errors.vel"), "utf8");
  assert.match(errors, /parse_int\(text\)\?/);
  assert.match(errors, /parse_age\(age\)\?/);
  assert.match(errors, /parse_int\("42"\)\.expect\(/);
});
