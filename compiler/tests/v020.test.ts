// v0.20: Velith Sheets app support — web event/clipboard APIs, enum `_` placeholders,
// Wasm Map/Set struct cloning, and the Velith formula engine test suite.
import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { buildWasm } from "../src/driver.ts";
import { runVelith, runVelithWasm } from "./helpers.ts";

const velithUrl = new URL("../../demos/velith.js", import.meta.url).href;
await import(velithUrl);
const Velith = (globalThis as unknown as { Velith: any }).Velith;

class FakeElement {
  tagName: string;
  textContent = "";
  value = "";
  attrs = new Map<string, string>();
  children: FakeElement[] = [];
  firstChild: FakeElement | null = null;
  listeners = new Map<string, (ev: any) => void>();
  focused = false;
  selected = false;
  constructor(tag: string) {
    this.tagName = tag;
  }
  setAttribute(name: string, value: string): void {
    this.attrs.set(name, String(value));
  }
  getAttribute(name: string): string | null {
    return this.attrs.has(name) ? this.attrs.get(name)! : null;
  }
  appendChild(child: FakeElement): FakeElement {
    this.children.push(child);
    this.firstChild = this.children[0] ?? null;
    return child;
  }
  removeChild(child: FakeElement): FakeElement {
    const i = this.children.indexOf(child);
    if (i >= 0) this.children.splice(i, 1);
    this.firstChild = this.children[0] ?? null;
    return child;
  }
  addEventListener(name: string, fn: (ev: any) => void): void {
    this.listeners.set(name, fn);
  }
  removeEventListener(name: string): void {
    this.listeners.delete(name);
  }
  focus(): void {
    this.focused = true;
  }
  select(): void {
    this.selected = true;
  }
  dispatch(name: string, extra: Record<string, unknown> = {}): Record<string, unknown> {
    const fn = this.listeners.get(name);
    const ev: any = { currentTarget: this, target: this, defaultPrevented: false, preventDefault() { this.defaultPrevented = true; }, ...extra };
    if (fn) fn(ev);
    return ev;
  }
}

test("v0.20 web: event state, focus/select, copy, download and paste_text callback", async () => {
  const out = new FakeElement("p");
  const field = new FakeElement("input");
  const doc = { getElementById: (id: string) => (id === "out" ? out : id === "field" ? field : null), createElement: (tag: string) => new FakeElement(tag) };
  const clipboard = {
    written: "",
    writeText(text: string) {
      this.written = String(text);
      return Promise.resolve();
    },
    readText() {
      return Promise.resolve("from clipboard");
    },
  };
  const downloads: { name: string; text: string }[] = [];
  const bytes = buildWasm(
    "web.vel",
    `import web
fn main() {
  let field = web::by_id("field")
  let on_key = fn (target: Node) {
    let k = web::event_key()
    var mods = ""
    if web::event_shift() { mods = mods + "S" }
    if web::event_ctrl() { mods = mods + "C" }
    if web::event_alt() { mods = mods + "A" }
    web::prevent_default()
    web::set_text(web::by_id("out"), k + " " + mods)
    web::focus(target)
    web::select(target)
    let copied = web::copy_text("copied " + k)
    let saved = web::download("table.csv", "a,b\\n1,2")
    if !copied || !saved { web::set_text(web::by_id("out"), "failed") }
  }
  web::on(field, "keydown", on_key)
  let on_paste = fn (text: String) { web::set_text(web::by_id("out"), "pasted:" + text) }
  web::paste_text(on_paste)
}
`,
  );
  const mod = new WebAssembly.Module(bytes as unknown as BufferSource);
  const imports = WebAssembly.Module.imports(mod).map((i) => i.name);
  const exports = WebAssembly.Module.exports(mod).map((e) => e.name);
  for (const name of ["web_event_key", "web_event_shift", "web_event_ctrl", "web_event_alt", "web_prevent_default", "web_focus", "web_select", "web_copy_text", "web_download", "web_paste_text"]) {
    assert.ok(imports.includes(name), `imports ${name}`);
  }
  assert.ok(exports.includes("__vel_call_closure1s"), "paste_text exports the string callback bridge without fetch");
  const program = Velith.instantiate(bytes, () => {}, { document: doc, clipboard, download: (name: string, text: string) => downloads.push({ name, text }) });
  program.run("main");
  const ev = field.dispatch("keydown", { key: "ArrowDown", shiftKey: true, ctrlKey: true, altKey: false });
  assert.equal(ev.defaultPrevented, true);
  assert.equal(out.textContent, "ArrowDown SC");
  assert.equal(field.focused, true);
  assert.equal(field.selected, true);
  assert.equal(clipboard.written, "copied ArrowDown");
  assert.deepEqual(downloads, [{ name: "table.csv", text: "a,b\n1,2" }]);
  await new Promise((r) => setTimeout(r, 20));
  assert.equal(out.textContent, "pasted:from clipboard");
});

test("v0.20 enum patterns: multiple _ placeholders compile and run on native and Wasm", () => {
  const source = `enum Shape {
    Pair(Int, Int),
    Single(Int),
    None,
}
fn score(s: Shape) -> Int {
    return match s {
        Shape::Pair(_, _) => 10,
        Shape::Single(_) => 5,
        Shape::None => 0,
    }
}
fn main() {
    print(score(Shape::Pair(1, 2)))
    print(score(Shape::Single(7)))
    print(score(Shape::None))
}
`;
  const native = runVelith(source);
  assert.equal(native.status, 0, native.stderr);
  assert.equal(native.stdout, "10\n5\n0\n");
  const wasm = runVelithWasm(source);
  assert.deepEqual(wasm.output, ["10", "5", "0"]);
});

test("v0.20 Wasm struct clone keeps Map and Set fields", () => {
  const source = `struct Bag {
    name: String,
    items: Map<String, Int>,
    tags: Set<String>,
}
fn make() -> Bag {
    let m: Map<String, Int> = Map::new()
    m.insert("x", 1)
    let s: Set<String> = Set::new()
    s.add("t")
    return Bag { name: "b", items: m, tags: s }
}
fn keep(b: Bag) -> Bag {
    return b
}
fn main() {
    let a = make()
    let b = keep(a)
    print(b.name)
    print(b.items.get_or("x", 0))
    print(b.tags.contains("t"))
    a.items.insert("y", 2)
    print(b.items.length())
}
`;
  const native = runVelith(source);
  assert.equal(native.status, 0, native.stderr);
  const wasm = runVelithWasm(source);
  assert.deepEqual(wasm.output, native.stdout.trimEnd().split("\n"));
  assert.equal(wasm.output[0], "b");
  assert.equal(wasm.output[1], "1");
  assert.equal(wasm.output[2], "true");
});

test("v0.20 Velith Sheets engine tests pass on native C and Wasm (extended in v0.21)", () => {
  const cli = fileURLToPath(new URL("../src/cli.ts", import.meta.url));
  const r = spawnSync(process.execPath, [cli, "test", "../demos/sheets_test.vel"], { encoding: "utf8", cwd: fileURLToPath(new URL("..", import.meta.url)) });
  assert.equal(r.status, 0, `${r.stdout}\n${r.stderr}`);
  assert.match(r.stdout, /tests: 15 passed, 0 failed/);
  assert.match(r.stdout, /PASS test_incremental_dependencies \(native \+ wasm\)/);
});
