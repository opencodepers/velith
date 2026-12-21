// v0.13 tests: manifests and path dependencies, native std/io, std/json and the todo CLI.
import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync, mkdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { CompileError, formatDiagnostic } from "../src/diagnostics.ts";
import { buildWasm, compileSource } from "../src/driver.ts";
import { formatSource } from "../src/formatter.ts";
import { lintSource } from "../src/linter.ts";
import { runTestFile } from "../src/test_runner.ts";
import { runVelith, runVelithWasm } from "./helpers.ts";

const CLI = fileURLToPath(new URL("../src/cli.ts", import.meta.url));
const ROOT = fileURLToPath(new URL("../../", import.meta.url));

function runCli(args: string[], cwd: string, opts: { input?: string; env?: Record<string, string> } = {}) {
  const r = spawnSync(process.execPath, [CLI, ...args], {
    cwd,
    encoding: "utf8",
    input: opts.input,
    env: { ...process.env, ...(opts.env ?? {}) },
  });
  if (r.error) throw r.error;
  return { status: r.status, stdout: r.stdout ?? "", stderr: r.stderr ?? "" };
}

function cleanJsonError(source: string, name = "test.vel"): CompileError {
  try {
    buildWasm(name, source);
  } catch (e) {
    if (e instanceof CompileError) return e;
    throw e;
  }
  throw new Error("expected a CompileError");
}

function velString(s: string): string {
  return '"' + s.replace(/\\/g, "\\\\").replace(/"/g, '\\"').replace(/{/g, "\\{").replace(/}/g, "\\}") + '"';
}

test("v0.13 manifest: init, build, run and path dependencies work", () => {
  const dir = mkdtempSync(join(tmpdir(), "velith-v013-manifest-"));
  try {
    const init = runCli(["init", "myapp"], dir);
    assert.equal(init.status, 0, init.stderr);
    assert.match(init.stdout, /created myapp\/velith\.toml/);
    assert.match(init.stdout, /created myapp\/src\/main\.vel/);
    assert.equal(readFileSync(join(dir, "myapp", "velith.toml"), "utf8"), 'name = "myapp"\nversion = "0.1.0"\nentry = "src/main.vel"\n\n[dependencies]\n');
    const app = join(dir, "myapp");
    const run = runCli(["run"], app);
    assert.equal(run.status, 0, run.stderr);
    assert.equal(run.stdout, "Hello from myapp!\n");
    const build = runCli(["build"], app);
    assert.equal(build.status, 0, build.stderr);
    assert.match(build.stdout, /wrote dist\/myapp/);
    const exe = join(app, "dist", "myapp");
    assert.ok(existsSync(exe));
    const r = spawnSync(exe, [], { encoding: "utf8" });
    assert.equal(r.status, 0);
    assert.equal(r.stdout, "Hello from myapp!\n");
    const wasm = runCli(["build", "--target", "wasm"], app);
    assert.equal(wasm.status, 0, wasm.stderr);
    assert.match(wasm.stdout, /wrote dist\/myapp\.wasm/);
    assert.ok(readFileSync(join(app, "dist", "myapp.wasm")).length > 0);

    // Init refuses an existing non-empty folder.
    const again = runCli(["init", "myapp"], dir);
    assert.equal(again.status, 1);
    assert.match(again.stderr, /E0407/);
    assert.match(again.stderr, /already exists and is not empty/);

    // Path dependency with its own manifest; import the package entry and a module from its entry folder.
    mkdirSync(join(dir, "lib", "src"), { recursive: true });
    writeFileSync(join(dir, "lib", "velith.toml"), 'name = "greet"\nversion = "0.2.0"\nentry = "src/main.vel"\n');
    writeFileSync(join(dir, "lib", "src", "main.vel"), 'fn hello(name: String) -> String {\n    return "Hello, {name}!"\n}\n');
    writeFileSync(join(dir, "lib", "src", "helper.vel"), "fn twice(n: Int) -> Int {\n    return n * 2\n}\n");
    mkdirSync(join(dir, "depapp", "src"), { recursive: true });
    writeFileSync(
      join(dir, "depapp", "velith.toml"),
      'name = "depapp"\nversion = "0.1.0"\nentry = "src/main.vel"\n\n[dependencies]\ngreet = { path = "../lib" }\n',
    );
    writeFileSync(
      join(dir, "depapp", "src", "main.vel"),
      'import greet\nimport helper\n\nfn main() {\n    print(greet::hello("Ada"))\n    print(from_int(helper::twice(21)))\n}\n',
    );
    const depRun = runCli(["run"], join(dir, "depapp"));
    assert.equal(depRun.status, 0, depRun.stderr);
    assert.equal(depRun.stdout, "Hello, Ada!\n42\n");
    assert.equal(runCli(["check"], join(dir, "depapp")).status, 0);
    const depBuild = runCli(["build"], join(dir, "depapp"));
    assert.equal(depBuild.status, 0, depBuild.stderr);
    assert.ok(existsSync(join(dir, "depapp", "dist", "depapp")));

    // [package] section, string shorthand and transitive path dependencies.
    mkdirSync(join(dir, "mid", "src"), { recursive: true });
    writeFileSync(
      join(dir, "mid", "velith.toml"),
      '[package]\nname = "mid"\nversion = "0.1.0"\nentry = "src/main.vel"\n\n[dependencies]\ngreet = "../lib"\n',
    );
    writeFileSync(join(dir, "mid", "src", "main.vel"), 'import greet\nfn hello2(name: String) -> String {\n    return greet::hello(name) + "!"\n}\n');
    mkdirSync(join(dir, "topapp", "src"), { recursive: true });
    writeFileSync(
      join(dir, "topapp", "velith.toml"),
      '[package]\nname = "topapp"\nversion = "0.1.0"\nentry = "src/main.vel"\n\n[dependencies]\nmid = { path = "../mid" }\n',
    );
    writeFileSync(
      join(dir, "topapp", "src", "main.vel"),
      'import mid\nimport greet\nimport helper\n\nfn main() {\n    print(mid::hello2("Ada"))\n    print(greet::hello("Lin"))\n    print(from_int(helper::twice(4)))\n}\n',
    );
    const topRun = runCli(["run"], join(dir, "topapp"));
    assert.equal(topRun.status, 0, topRun.stderr);
    assert.equal(topRun.stdout, "Hello, Ada!!\nHello, Lin!\n8\n");

    // Arguments after -- reach the program.
    mkdirSync(join(dir, "argapp", "src"), { recursive: true });
    writeFileSync(join(dir, "argapp", "velith.toml"), 'name = "argapp"\nversion = "0.1.0"\nentry = "src/main.vel"\n');
    writeFileSync(
      join(dir, "argapp", "src", "main.vel"),
      'import std::io\n\nfn main() {\n    print(join(io::args(), "|"))\n}\n',
    );
    const withArgs = runCli(["run", "--", "one", "two words"], join(dir, "argapp"));
    assert.equal(withArgs.status, 0, withArgs.stderr);
    assert.equal(withArgs.stdout, "one|two words\n");
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("v0.13 manifest: missing, broken and cyclic manifests give clear E0407 errors", () => {
  const dir = mkdtempSync(join(tmpdir(), "velith-v013-manifest-errors-"));
  try {
    const empty = join(dir, "empty");
    mkdirSync(empty);
    const noManifest = runCli(["build"], empty);
    assert.equal(noManifest.status, 1);
    assert.match(noManifest.stderr, /E0407/);
    assert.match(noManifest.stderr, /no velith\.toml found/);

    const broken = join(dir, "broken");
    mkdirSync(broken);
    writeFileSync(join(broken, "velith.toml"), 'name = "broken"\n');
    const missingVersion = runCli(["build"], broken);
    assert.equal(missingVersion.status, 1);
    assert.match(missingVersion.stderr, /E0407/);
    assert.match(missingVersion.stderr, /missing `version`/);
    assert.match(missingVersion.stderr, /name = "broken"/);

    writeFileSync(join(broken, "velith.toml"), 'name = "broken"\nversion = "0.1.0"\nentry = "src/nope.vel"\n');
    const missingEntry = runCli(["check"], broken);
    assert.equal(missingEntry.status, 1);
    assert.match(missingEntry.stderr, /entry file `src\/nope\.vel` does not exist/);

    const badDep = join(dir, "baddep");
    mkdirSync(badDep);
    writeFileSync(
      join(badDep, "velith.toml"),
      'name = "baddep"\nversion = "0.1.0"\nentry = "main.vel"\n\n[dependencies]\nlib = { path = "../missing" }\n',
    );
    writeFileSync(join(badDep, "main.vel"), "fn main() {}\n");
    const depErr = runCli(["build"], badDep);
    assert.equal(depErr.status, 1);
    assert.match(depErr.stderr, /dependency `lib` points to a missing folder `\.\.\/missing`/);

    // Cycle a -> b -> a.
    const a = join(dir, "a");
    const b = join(dir, "b");
    mkdirSync(a);
    mkdirSync(b);
    writeFileSync(join(a, "velith.toml"), 'name = "a"\nversion = "0.1.0"\nentry = "main.vel"\n\n[dependencies]\nb = { path = "../b" }\n');
    writeFileSync(join(b, "velith.toml"), 'name = "b"\nversion = "0.1.0"\nentry = "main.vel"\n\n[dependencies]\na = { path = "../a" }\n');
    writeFileSync(join(a, "main.vel"), "fn main() {}\n");
    writeFileSync(join(b, "main.vel"), "fn main() {}\n");
    const cycle = runCli(["check"], a);
    assert.equal(cycle.status, 1);
    assert.match(cycle.stderr, /dependency cycle: a -> b -> a/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("v0.13 std/io works on native and gives E0401 on Wasm", () => {
  const dir = mkdtempSync(join(tmpdir(), "velith-v013-io-"));
  try {
    const data = join(dir, "data");
    const note = join(data, "note.txt");
    const source = `import std::io

fn main() {
    io::make_dir("${data.replace(/\\/g, "\\\\")}/nested")
    io::write_file("${note.replace(/\\/g, "\\\\")}", "hello").unwrap()
    io::append_file("${note.replace(/\\/g, "\\\\")}", " world")
    print(io::read_file("${note.replace(/\\/g, "\\\\")}").unwrap())
    print(io::file_exists("${note.replace(/\\/g, "\\\\")}"))
    io::write_file("${data.replace(/\\/g, "\\\\")}/b.txt", "B").unwrap()
    io::write_file("${data.replace(/\\/g, "\\\\")}/a.txt", "A").unwrap()
    print(join(io::list_dir("${data.replace(/\\/g, "\\\\")}"), ","))
    io::remove_file("${note.replace(/\\/g, "\\\\")}")
    print(io::file_exists("${note.replace(/\\/g, "\\\\")}"))
    io::print("no newline:")
    io::print(" joined\\n")
    io::eprintln("stderr line")
    print("env=" + io::env("VELITH_V013_ENV"))
    print("missing=" + io::env("VELITH_V013_MISSING"))
    print("line=" + std::io::read_line())
    print(from_int(len(io::args())) + ":" + join(io::args(), "|"))
}
`;
    writeFileSync(join(dir, "prog.vel"), source);
    const r = runCli(["run", "prog.vel", "--", "alpha", "beta gamma"], dir, {
      input: "from stdin\n",
      env: { VELITH_V013_ENV: "ok" },
    });
    assert.equal(r.status, 0, r.stderr);
    assert.equal(
      r.stdout,
      "hello world\ntrue\na.txt,b.txt,nested,note.txt\nfalse\nno newline: joined\nenv=ok\nmissing=\nline=from stdin\n2:alpha|beta gamma\n",
    );
    assert.equal(r.stderr, "stderr line\n");

    // Missing file returns Err instead of stopping the program.
    writeFileSync(
      join(dir, "bad.vel"),
      'import std::io\nfn main() { let r = io::read_file("nope.txt")\n let text = match r { Ok(t) => t, Err(e) => "ERR:" + e }\n print(text) }\n',
    );
    const bad = runCli(["run", "bad.vel"], dir);
    assert.equal(bad.status, 0, bad.stderr);
    assert.match(bad.stdout, /^ERR:io::read_file: /);

    // io is native only; Wasm reports E0401 at the call site.
    const wasmSrc = 'import std::io\nfn main() { print(io::read_file("x").unwrap()) }\n';
    const wasmErr = cleanJsonError(wasmSrc);
    assert.equal(wasmErr.diag.code, "E0401");
    assert.match(wasmErr.message, /`io` module works only in native builds/);

    // Type and arity errors are clear.
    const missArg = runCli(["check", "missing-arg.vel"], dir);
    assert.equal(missArg.status, 1);
    writeFileSync(join(dir, "missing-arg.vel"), 'import std::io\nfn main() { io::write_file("x") }\n');
    const miss = runCli(["check", "missing-arg.vel"], dir);
    assert.equal(miss.status, 1);
    assert.match(miss.stderr, /E0303/);
    assert.match(miss.stderr, /`io::write_file` takes 2 arguments, but 1 was given/);
    writeFileSync(join(dir, "bad-type.vel"), 'import std::io\nfn main() { io::read_file(1) }\n');
    const typeErr = runCli(["check", "bad-type.vel"], dir);
    assert.equal(typeErr.status, 1);
    assert.match(typeErr.stderr, /E0301/);
    assert.match(typeErr.stderr, /argument 1 of `io::read_file` has type `String`/);
    writeFileSync(join(dir, "no-export.vel"), "import std::io\nfn main() { io::nope() }\n");
    const noExport = runCli(["check", "no-export.vel"], dir);
    assert.equal(noExport.status, 1);
    assert.match(noExport.stderr, /E0406/);
    assert.match(noExport.stderr, /has no export `nope`/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("v0.13 std/json parse, serialize, get and set work on C and Wasm", () => {
  const jsonDoc = '{"name":"Ada","age":36,"tags":["a","b"],"ok":true,"none":null,"nested":{"x":1.5},"esc":"line\\nquote\\"slash\\\\\\u00e9","emoji":"\\ud83d\\ude00"}';
  const source = `import std::json as json

fn main() {
    let doc = json::parse(${velString(jsonDoc)}).unwrap()
    print(json::as_string(json::get(doc, "name")))
    print(from_int(json::as_int(json::get(doc, "age"))))
    print(json::as_bool(json::get(doc, "ok")))
    let tags = json::get(doc, "tags")
    print(from_int(json::length(tags)))
    print(json::as_string(json::get_index(tags, 1)))
    print(json::serialize(json::get(doc, "nested")))
    print(json::serialize(json::get(doc, "none")))
    print(json::as_string(json::get(doc, "emoji")))
    print(json::as_string(json::get(doc, "esc")))
    let edited = json::set(doc, "name", json::string("Grace"))
    let edited2 = json::set(edited, "count", json::integer(2))
    print(json::serialize(json::get(edited2, "count")))
    print(json::serialize(json::set_index(tags, 0, json::string("z"))))
    let added = json::array_push(json::array(), json::object())
    let item = json::set(json::get_index(added, 0), "k", json::null_value())
    print(json::serialize(json::set_index(added, 0, item)))
    print(json::serialize(json::get(doc, "missing")))
    print(json::serialize(json::parse("[]").unwrap()))
    print(json::serialize(json::parse(${velString('{"a":[1,true,false,null,"x"]}')}).unwrap()))
}
`;
  const expected = [
    "Ada",
    "36",
    "true",
    "2",
    "b",
    '{"x":1.5}',
    "null",
    "😀",
    "line",
    'quote"slash\\é',
    "2",
    '["z","b"]',
    '[{"k":null}]',
    "null",
    "[]",
    '{"a":[1,true,false,null,"x"]}',
  ];
  const native = runVelith(source, "test.vel");
  assert.equal(native.status, 0, native.stderr);
  assert.deepEqual(native.stdout.trimEnd().split("\n"), expected);
  const wasm = runVelithWasm(source, "test.vel");
  assert.equal(wasm.output.join("\n"), expected.join("\n"));

  // Parse failures name the reason and position.
  const badInputs: [string, RegExp][] = [
    ["{", /unterminated object/],
    ["[1,]", /trailing comma in array/],
    ['{"a":}', /unexpected character .*}./],
    ["tru", /expected `true`/],
    ['"unterminated', /unterminated string/],
    ["01", /leading zero/],
    ['{"a" 1}', /expected `:` after object key/],
    ["[1] x", /unexpected text after value/],
    ['"\\q"', /unknown string escape/],
    ['"\\ud800"', /high surrogate must be followed by a low surrogate/],
  ];
  for (const [text, pattern] of badInputs) {
    const prog = `import std::json as json\nfn main() { let r = json::parse(${velString(text)})\n let msg = match r { Ok(doc) => "OK", Err(e) => "invalid JSON: " + e }\n print(msg) }\n`;
    const nativeBad = runVelith(prog, "bad.vel");
    assert.equal(nativeBad.status, 0, `native should report Err for ${text}: ${nativeBad.stderr}`);
    assert.match(nativeBad.stdout, /invalid JSON:/);
    assert.match(nativeBad.stdout, pattern);
    const wasmBad = runVelithWasm(prog, "bad.vel");
    const wasmText = wasmBad.output.join("\n");
    assert.match(wasmText, /invalid JSON:/);
    assert.match(wasmText, pattern);
  }

  // Wrong typed get/set has clear messages on both back ends.
  const wrongSet = 'import std::json as json\nfn main() { let x = json::set(json::string("x"), "k", json::null_value()) }\n';
  const wrongNative = runVelith(wrongSet, "wrong.vel");
  assert.notEqual(wrongNative.status, 0);
  assert.match(wrongNative.stderr, /json::set: value is not an object/);
  assert.throws(() => runVelithWasm(wrongSet, "wrong.vel"), /json::set: value is not an object/);
});

test("v0.13 todo CLI project works end to end", () => {
  const dir = mkdtempSync(join(tmpdir(), "velith-v013-todo-"));
  try {
    const bin = join(dir, process.platform === "win32" ? "todo.exe" : "todo");
    const build = runCli(["build", "-o", bin], join(ROOT, "examples", "todo"));
    assert.equal(build.status, 0, build.stderr);
    const data = join(dir, "todo.json");
    const run = (args: string[]) => {
      const r = spawnSync(bin, args, { encoding: "utf8" });
      if (r.error) throw r.error;
      return { status: r.status, stdout: r.stdout ?? "", stderr: r.stderr ?? "" };
    };
    const file = ["--file", data];
    const help = run(["help"]);
    assert.equal(help.status, 0);
    assert.match(help.stdout, /todo add <text\.\.\.>/);
    assert.match(help.stdout, /todo list \[all\|open\|done\]/);
    assert.match(help.stdout, /todo done <id>/);
    assert.match(help.stdout, /todo remove <id>/);
    assert.match(help.stdout, /todo clear/);
    assert.equal(run([...file, "list"]).stdout, "No items yet. Add one with: todo add <text>\n");
    assert.equal(run([...file, "add", "Buy milk"]).stdout, "Added: Buy milk\n");
    assert.equal(run([...file, "add", "Pay", "rent"]).stdout, "Added: Pay rent\n");
    assert.equal(run([...file, "add", "Call Ada"]).stdout, "Added: Call Ada\n");
    assert.equal(run([...file, "list"]).stdout, "#1 [ ] Buy milk\n#3 [ ] Call Ada\n#2 [ ] Pay rent\n");
    assert.equal(JSON.parse(readFileSync(data, "utf8").trim()).length, 3);
    assert.equal(run([...file, "done", "2"]).stdout, "Done: Pay rent\n");
    assert.equal(run([...file, "done", "2"]).stdout, "Already done: Pay rent\n");
    assert.equal(run([...file, "list", "open"]).stdout, "#1 [ ] Buy milk\n#3 [ ] Call Ada\n");
    assert.equal(run([...file, "list", "done"]).stdout, "#2 [x] Pay rent\n");
    assert.equal(run([...file, "list"]).stdout, "#1 [ ] Buy milk\n#3 [ ] Call Ada\n#2 [x] Pay rent\n");
    const badId = run([...file, "done", "9"]);
    assert.equal(badId.status, 1);
    assert.match(badId.stderr, /no item with id `9`/);
    assert.equal(run([...file, "remove", "1"]).stdout, "Removed: Buy milk\n");
    assert.equal(run([...file, "list"]).stdout, "#2 [ ] Call Ada\n#1 [x] Pay rent\n");
    assert.equal(run([...file, "clear"]).stdout, "Cleared 2 items.\n");
    assert.equal(run([...file, "list"]).stdout, "No items yet. Add one with: todo add <text>\n");
    assert.equal(readFileSync(data, "utf8"), "[]\n");
    const unknown = run([...file, "wat"]);
    assert.equal(unknown.status, 1);
    assert.match(unknown.stderr, /unknown command `wat`/);
    // Environment file path also works.
    const envFile = join(dir, "env.json");
    const envRun = spawnSync(bin, ["add", "Env item"], { encoding: "utf8", env: { ...process.env, VELITH_TODO_FILE: envFile } });
    assert.equal(envRun.status, 0);
    assert.match(readFileSync(envFile, "utf8"), /"Env item"/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("v0.13 formatter, linter and test runner handle new std imports and JSON", () => {
  const source = `import std::io as io
import std/json

fn main() {
  io::print("hi")
}
`;
  const once = formatSource("main.vel", source);
  assert.match(once, /^import std::io as io\nimport std\/json\n/);
  assert.equal(formatSource("main.vel", once), once);
  const unused = lintSource("main.vel", source);
  assert.ok(unused.some((d) => d.code === "W0501" && d.message.includes("json")));
  assert.ok(!unused.some((d) => d.code === "W0501" && d.message.includes("io")));
  const used = lintSource("main.vel", 'import std::io\nfn main() { io::print("x") }\n');
  assert.ok(!used.some((d) => d.code === "W0501"));

  const checkErr = (src: string): string => {
    try {
      compileSource("t.vel", src);
    } catch (e) {
      if (e instanceof CompileError) return formatDiagnostic(e.diag, src);
      throw e;
    }
    throw new Error("expected compile error");
  };
  assert.match(checkErr('import std::io\nfn main() { io::write_file("x") }\n'), /E0303/);
  assert.match(checkErr('import std::json\nfn main() { let x = json::parse(1) }\n'), /E0301/);

  const testFile = `import std::json as json

#[test]
fn json_round_trip() {
    let doc = json::parse(${velString('{"a":1}')}).unwrap()
    assert(json::as_int(json::get(doc, "a")) == 1)
    assert(json::serialize(json::set(doc, "b", json::boolean(true))) == ${velString('{"a":1,"b":true}')})
}
`;
  const results = runTestFile("json_test.vel", testFile);
  assert.equal(results.length, 1);
  assert.equal(results[0]!.passed, true, JSON.stringify(results[0]));
});
