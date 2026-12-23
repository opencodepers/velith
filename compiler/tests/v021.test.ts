// v0.21: pointer APIs for Sheets drag handles/resizing, the guided Learn
// tutorial data, and the benchmark page/data.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { buildWasm } from "../src/driver.ts";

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
  lastPointerId: number | null = null;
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
  setPointerCapture(id: number): void {
    this.lastPointerId = Number(id);
  }
  dispatch(name: string, extra: Record<string, unknown> = {}): Record<string, unknown> {
    const fn = this.listeners.get(name);
    const ev: any = { currentTarget: this, target: this, defaultPrevented: false, preventDefault() { this.defaultPrevented = true; }, ...extra };
    if (fn) fn(ev);
    return ev;
  }
}

test("v0.21 web pointer APIs: event_x, event_y, capture and element_at", () => {
  const target = new FakeElement("div");
  const out = new FakeElement("p");
  const cell = new FakeElement("input");
  cell.setAttribute("data-addr", "A5");
  let pointTarget: FakeElement | null = cell;
  const doc = {
    getElementById: (id: string) => (id === "target" ? target : id === "out" ? out : null),
    createElement: (tag: string) => new FakeElement(tag),
    elementFromPoint: () => pointTarget,
  };
  const bytes = buildWasm(
    "pointer.vel",
    `import web
fn main() {
  let target = web::by_id("target")
  let on_down = fn (node: Node) {
    web::capture(node)
    let hit = web::element_at(web::event_x(), web::event_y())
    web::set_text(web::by_id("out"), web::get_attr(hit, "data-addr") + " " + from_int(web::event_x()) + "," + from_int(web::event_y()))
  }
  web::on(target, "pointerdown", on_down)
}
`,
  );
  const mod = new WebAssembly.Module(bytes as unknown as BufferSource);
  const imports = WebAssembly.Module.imports(mod).map((i) => i.name);
  for (const name of ["web_event_x", "web_event_y", "web_capture", "web_element_at"]) {
    assert.ok(imports.includes(name), `imports ${name}`);
  }
  const program = Velith.instantiate(bytes, () => {}, { document: doc });
  program.run("main");
  target.dispatch("pointerdown", { clientX: 12.4, clientY: 34.6, pointerId: 7 });
  assert.equal(target.lastPointerId, 7);
  assert.equal(out.textContent, "A5 12,35");
  pointTarget = null;
  target.dispatch("pointerdown", { clientX: 1, clientY: 2, pointerId: 8 });
  assert.equal(target.lastPointerId, 8);
  assert.equal(out.textContent, " 1,2");
});

test("v0.21 Learn tutorial: 13 snippets, generated data and page", () => {
  const root = new URL("../../", import.meta.url);
  const snippets = readdirSync(new URL("examples/learn/", root)).filter((f) => f.endsWith(".vel")).sort();
  assert.equal(snippets.length, 13);
  assert.equal(snippets[0], "01_hello.vel");
  assert.equal(snippets[12], "13_full_program.vel");
  const dataText = readFileSync(new URL("docs/learn-data.js", root), "utf8");
  assert.match(dataText, /window\.VELITH_LEARN = /);
  const sandbox: { window: { VELITH_LEARN?: any } } = { window: {} };
  new Function("window", dataText)(sandbox.window);
  const steps = sandbox.window.VELITH_LEARN.steps;
  assert.equal(steps.length, 13);
  for (const step of steps) {
    assert.ok(step.code.length > 20, `${step.file} has code`);
    assert.ok(step.output.length > 0, `${step.file} has verified output`);
    const snippet = readFileSync(new URL(step.file, root), "utf8");
    assert.equal(step.code, snippet, `${step.file} data matches the file`);
  }
  const html = readFileSync(new URL("docs/learn.html", root), "utf8");
  for (const needle of ["id=\"lr-prev\"", "id=\"lr-next\"", "id=\"lr-count\"", "id=\"lr-bar-fill\"", "id=\"lr-code\"", "id=\"lr-output\"", "id=\"lr-open\"", "playground-compiler.js", "learn-data.js", "learn.js", "overflow: hidden"]) {
    assert.ok(html.includes(needle), `learn.html contains ${needle}`);
  }
  const pg = readFileSync(new URL("docs/playground.js", root), "utf8");
  assert.ok(pg.includes("qSource") && pg.includes("sharedSource") && pg.includes("TextDecoder"), "playground accepts ?source=");
});

test("v0.21 Benchmarks: eight tasks, data with all three languages and Wasm kept separate", () => {
  const root = new URL("../../", import.meta.url);
  const html = readFileSync(new URL("docs/benchmarks.html", root), "utf8");
  for (const needle of ["id=\"bm-native\"", "id=\"bm-wasm\"", "id=\"bm-disclaimer\"", "id=\"bm-method\"", "gcc -O2", "one machine", "benchmarks-data.js"]) {
    assert.ok(html.includes(needle), `benchmarks.html contains ${needle}`);
  }
  const dataText = readFileSync(new URL("docs/benchmarks-data.js", root), "utf8");
  const sandbox: { window: { VELITH_BENCH?: any } } = { window: {} };
  new Function("window", dataText)(sandbox.window);
  const data = sandbox.window.VELITH_BENCH;
  assert.equal(data.tasks.length, 8);
  const ids = data.tasks.map((t: any) => t.id).sort();
  assert.deepEqual(ids, ["fib", "jsonparse", "listsort", "matmul", "particles", "pixelfill", "stringjoin", "wordfreq"]);
  for (const task of data.tasks) {
    for (const lang of ["velith", "c", "node"]) {
      assert.ok(task.native[lang].runMs > 0, `${task.id} ${lang} runMs`);
      assert.ok(task.native[lang].rssKb > 0, `${task.id} ${lang} rssKb`);
      assert.equal(task.native[lang].runs.length, 3, `${task.id} ${lang} has 3 runs`);
    }
    assert.ok(task.native.velith.buildMs > 0);
    assert.ok(task.native.c.buildMs > 0);
    assert.equal(task.native.node.buildMs, null);
    assert.ok(task.output.length > 0);
    assert.ok(task.ratios.velithVsC > 0 && task.ratios.velithVsNode > 0);
    assert.ok(task.wasm && (task.wasm.status === "built" || task.wasm.status === "build failed"));
  }
  assert.match(data.disclaimer, /one machine/i);
  for (const file of ["matmul", "wordfreq", "stringjoin", "listsort", "fib", "jsonparse", "pixelfill", "particles"]) {
    for (const ext of ["vel", "c", "js"]) {
      const src = readFileSync(new URL(`benchmarks/${file}.${ext}`, root), "utf8");
      assert.ok(src.length > 100, `${file}.${ext} exists`);
    }
  }
});
