import test from "node:test";
import assert from "node:assert/strict";
import { runVelith, runVelithWasm, errorMessage } from "./helpers.ts";
import { formatSource } from "../src/formatter.ts";
import { lintSource } from "../src/linter.ts";
import { analyzeProject, hoverAt } from "../src/analysis.ts";
import { readFileSync, existsSync } from "node:fs";

const ASSIGN_SOURCE = `struct Point { x: Int, y: Int }

fn bump(xs: List<Int>, i: Int) {
    xs[i] = xs[i] + 1
}

fn main() {
    let xs = [1, 2, 3]
    xs[1] = 9
    bump(xs, 2)
    var fs = [1.0, 2.0]
    fs[0] = 2.5
    let ss = ["a", "b"]
    ss[1] = "z"
    let pts = [Point { x: 1, y: 2 }, Point { x: 3, y: 4 }]
    pts[0] = Point { x: 5, y: 6 }
    let grid = [[1, 2], [3, 4]]
    grid[1][0] = 7
    let alias = xs
    xs[0] = 8
    print(xs[0] + xs[1] + xs[2])
    print(fs[0])
    print(ss[1])
    print(pts[0].x + pts[1].y)
    print(grid[1][0])
    print(alias[0])
}`;

test("v0.66 list element assignment updates Int, Float, String, struct and nested lists", () => {
  const native = runVelith(ASSIGN_SOURCE);
  assert.equal(native.status, 0, native.stderr);
  assert.equal(native.stdout, "21\n2.5\nz\n9\n7\n8\n");
  const wasm = runVelithWasm(ASSIGN_SOURCE);
  assert.deepEqual(wasm.output, ["21", "2.5", "z", "9", "7", "8"]);
});

test("v0.66 list element assignment works on a captured list and evaluates the index once", () => {
  const captured = `fn main() {
    let xs = [1, 2]
    fn set() { xs[0] = 9 }
    set()
    print(xs[0])
}`;
  assert.equal(runVelith(captured).stdout, "9\n");
  assert.deepEqual(runVelithWasm(captured).output, ["9"]);

  const once = `fn main() {
    let calls: List<Int> = [0]
    fn idx() -> Int {
        calls[0] = calls[0] + 1
        return 1
    }
    let xs = [4, 5]
    xs[idx()] = 12
    print(xs[1])
    print(calls[0])
}`;
  const r = runVelith(once);
  assert.equal(r.status, 0, r.stderr);
  assert.equal(r.stdout, "12\n1\n");
  assert.deepEqual(runVelithWasm(once).output, ["12", "1"]);
});

test("v0.66 list element assignment bounds-checks on both back ends with a clear error", () => {
  for (const source of [
    "fn main() { let xs = [1, 2]; xs[5] = 3; print(xs[0]) }",
    "fn main() { let xs = [1, 2]; xs[-1] = 3; print(xs[0]) }",
    "fn main() { let xs: List<Int> = []; xs[0] = 3; print(len(xs)) }",
  ]) {
    const native = runVelith(source);
    assert.equal(native.status, 1);
    assert.match(native.stderr, /runtime error: list index -?\d+ is out of range \(length \d+\)/);
    assert.match(native.cSource, /vel_list_at\(/);
    assert.throws(() => runVelithWasm(source), /runtime error: list index -?\d+ is out of range \(length \d+\)/);
  }
});

test("v0.66 list element assignment is checked at compile time", () => {
  assert.match(errorMessage('fn main() { let xs = [1]; xs[0] = "a" }'), /error\[E0301\]: type mismatch/);
  assert.match(errorMessage("fn main() { let xs = 1; xs[0] = 1 }"), /error\[E0323\]: only a `List` can be indexed/);
  assert.match(errorMessage('fn main() { let xs = [1]; xs["a"] = 1 }'), /a list index must be `Int`/);
  assert.match(errorMessage("fn main() { let xs = [true]; xs[0] = 1 }"), /error\[E0301\]: type mismatch/);
});

test("v0.66 formatter, linter and hover accept list element assignment", () => {
  const source = "fn main() {\n    let xs = [1, 2]\n    xs[ 1 ]=3\n    xs[0] = xs[1]\n}\n";
  const formatted = formatSource("t.vel", source);
  assert.equal(formatted, "fn main() {\n    let xs = [1, 2]\n    xs[1] = 3\n    xs[0] = xs[1]\n}\n");
  assert.equal(formatSource("t.vel", formatted), formatted);
  assert.deepEqual(lintSource("t.vel", formatted).map((d) => d.code), []);
  const analysis = analyzeProject("t.vel", formatted);
  assert.ok(analysis, "analysis builds");
  const hover = hoverAt("t.vel", formatted, { line: 2, character: 5 }, analysis);
  assert.ok(hover && /let xs: List<Int>/.test(hover.contents), "hover on the indexed list shows its type");
});

test("v0.66 docs, version, new orbit demo and spec mirrors are consistent", () => {
  const read = (path: string) => readFileSync(new URL(`../../${path}`, import.meta.url), "utf8");
  assert.equal(JSON.parse(read("compiler/package.json")).version, "0.68.0");
  assert.ok(read("compiler/src/driver.ts").includes('"0.68.0"'));
  for (const path of ["demos/orbit.vel", "docs/orbit.html", "docs/demos/orbit.wasm", "docs/demos/orbit.vel"]) {
    assert.ok(existsSync(new URL(`../../${path}`, import.meta.url)), `${path} exists`);
  }
  const orbit = read("demos/orbit.vel");
  for (const needle of ["web::canvas", "web::animation_start", "web::on", "web::canvas_pointer_x", "web::line", "web::stroke_arc"]) {
    assert.ok(orbit.includes(needle), `orbit.vel uses ${needle}`);
  }
  const flow = read("demos/flow.vel");
  assert.ok(flow.includes("cells[6] =") && !flow.includes("set_f(") && !flow.includes("set_i("));
  const particles = read("benchmarks/particles.vel");
  assert.ok(particles.includes("x[i] = px") && !particles.includes("xs = []"));
  for (const spec of ["02-syntax.md", "03-types.md", "04-memory.md"]) {
    const a = read(`docs/spec/${spec}`);
    assert.equal(a, read(`docs/docs/spec/${spec}`), `${spec} mirror matches`);
    assert.ok(a.includes("xs[i] = value") && a.includes("v0.66"), `${spec} covers list element assignment`);
  }
  const bench = read("docs/benchmarks-data.js");
  assert.ok(bench.includes('"velith": "0.66.0"'));
  const benchHtml = read("docs/benchmarks.html");
  for (const needle of ["27.28 ms", "90.48 ms", "123.78 ms", "No regression is hidden", "v0.66.0"]) {
    assert.ok(benchHtml.includes(needle), `benchmarks.html has ${needle}`);
  }
  assert.ok(read("docs/orbit.html").includes("orbit.wasm") && read("docs/orbit.html").includes("style.css"));
  for (const file of ["index.html", "built.html", "canvas.html", "flow.html"]) {
    assert.ok(read(`docs/${file}`).includes('href="orbit.html"'), `${file} links orbit.html`);
  }
});
