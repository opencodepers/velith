import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { checkProgram } from "../src/checker.ts";
import { generateWasm } from "../src/codegen_wasm.ts";
import { CompileError } from "../src/diagnostics.ts";
import { runWasmBytes } from "../src/driver.ts";
import { buildIr } from "../src/ir_builder.ts";
import { loadProgram } from "../src/modules.ts";

function stdlib(): Map<string, string> {
  return new Map([
    ["tensor", readFileSync(new URL("../../stdlib/tensor.vel", import.meta.url), "utf8")],
    ["nn", readFileSync(new URL("../../stdlib/nn.vel", import.meta.url), "utf8")],
    ["text", readFileSync(new URL("../../stdlib/text.vel", import.meta.url), "utf8")],
    ["json", readFileSync(new URL("../../stdlib/json.vel", import.meta.url), "utf8")],
    ["json_file", readFileSync(new URL("../../stdlib/json_file.vel", import.meta.url), "utf8")],
  ]);
}

function compileVirtual(files: Record<string, string>, entry = "main.vel"): Uint8Array {
  const program = loadProgram(entry, files[entry]!, { files: new Map(Object.entries(files)), stdlib: stdlib() });
  const checked = checkProgram(program);
  const ir = buildIr(checked);
  return generateWasm(ir);
}

test("v0.10 virtual project: local modules, tensor and nn compile and run like the CLI", () => {
  const bytes = compileVirtual({
    "main.vel": `import lib
import tensor
import nn

fn main() {
  let l = nn::linear(2, 1, 1)
  print(lib::double(21))
  print(tensor::shape_text(tensor::shape(l.weight)))
}
`,
    "lib.vel": "fn double(n: Int) -> Int {\n  return n * 2\n}\n",
  });
  const lines: string[] = [];
  runWasmBytes(bytes, (_kind, text) => lines.push(text));
  assert.deepEqual(lines, ["42", "[3, 1]"]);
});

test("v0.10 virtual project: import rules report E0406 and file positions", () => {
  const virtualStdlib = stdlib();
  const cycleFiles = new Map([
    ["main.vel", "import a\nfn main() { print(a::one()) }\n"],
    ["a.vel", "import b\nfn one() -> Int { return b::two() }\n"],
    ["b.vel", "import a\nfn two() -> Int { return 2 }\n"],
  ]);
  let cycle: CompileError | null = null;
  try {
    loadProgram("main.vel", cycleFiles.get("main.vel")!, { files: cycleFiles, stdlib: virtualStdlib });
  } catch (e) {
    cycle = e as CompileError;
  }
  assert.ok(cycle instanceof CompileError);
  assert.equal(cycle.diag.code, "E0406");
  assert.match(cycle.message, /circular import: a\.vel -> b\.vel -> a\.vel/);
  assert.equal(cycle.diag.pos.file, "b.vel");
  assert.equal(cycle.diag.pos.line, 1);

  const badLib = new Map([
    ["main.vel", "import lib\nfn main() { print(lib::ok()) }\n"],
    ["lib.vel", 'fn ok() -> Int {\n  let x: Int = "no"\n  return x\n}\n'],
  ]);
  let typeError: CompileError | null = null;
  try {
    const program = loadProgram("main.vel", badLib.get("main.vel")!, { files: badLib, stdlib: virtualStdlib });
    checkProgram(program);
  } catch (e) {
    typeError = e as CompileError;
  }
  assert.ok(typeError instanceof CompileError);
  assert.equal(typeError.diag.code, "E0301");
  assert.equal(typeError.diag.pos.file, "lib.vel");
  assert.equal(typeError.diag.pos.line, 2);
  assert.equal(typeError.diag.pos.col, 16);

  const missing = new Map([["main.vel", "import nope\nfn main() {}\n"]]);
  assert.throws(
    () => loadProgram("main.vel", missing.get("main.vel")!, { files: missing, stdlib: virtualStdlib }),
    (e: unknown) => e instanceof CompileError && e.diag.code === "E0406" && /cannot find module file `nope\.vel`/.test(e.message),
  );
});
