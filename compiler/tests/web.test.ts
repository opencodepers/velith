import assert from "node:assert/strict";
import { test } from "node:test";
import { CompileError } from "../src/diagnostics.ts";
import { buildNative, buildWasm } from "../src/driver.ts";
import { wasmErrorCode } from "./helpers.ts";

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
  listeners = new Map<string, (ev: unknown) => void>();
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
  addEventListener(name: string, fn: (ev: unknown) => void): void {
    this.listeners.set(name, fn);
  }
  dispatch(name: string): void {
    const fn = this.listeners.get(name);
    if (fn) fn({ currentTarget: this, target: this });
  }
}

function fakeDoc(elements: Record<string, FakeElement>) {
  const created: FakeElement[] = [];
  return {
    created,
    doc: {
      getElementById: (id: string) => elements[id] ?? null,
      createElement: (tag: string) => {
        const el = new FakeElement(tag);
        created.push(el);
        return el;
      },
    },
  };
}

function runWeb(source: string, elements: Record<string, FakeElement>) {
  const logs: string[] = [];
  const { doc, created } = fakeDoc(elements);
  const bytes = buildWasm("web.vel", source);
  const program = Velith.instantiate(bytes, (line: string) => logs.push(`out:${line}`), {
    document: doc,
    onLog: (line: string) => logs.push(`log:${line}`),
  });
  return { program, logs, created, doc };
}

test("web: by_id, create, append, set_text, set_attr and get_attr cross the boundary", () => {
  const root = new FakeElement("ul");
  const { program, logs } = runWeb(
    `import web
fn main() {
  let list = web::by_id("list")
  let li = web::create("li")
  web::set_attr(li, "class", "row")
  web::set_attr(li, "data-title", "naïve 🚀")
  let label = web::create("span")
  let title = web::get_attr(li, "data-title")
  web::set_text(label, "Task {title}")
  web::append(li, label)
  web::append(list, li)
  let cls = web::get_attr(li, "class")
  web::set_text(web::by_id("out"), "wrote {cls}")
  web::log("done: {title}")
}
`,
    { list: root, out: new FakeElement("p") },
  );
  program.run("main");
  assert.equal(root.children.length, 1);
  const row = root.children[0]!;
  assert.equal(row.tagName, "li");
  assert.equal(row.children.length, 1);
  assert.equal(row.children[0]!.tagName, "span");
  assert.equal(row.children[0]!.textContent, "Task naïve 🚀");
  assert.deepEqual(logs, ["log:done: naïve 🚀"]);
});

test("web: set_text and get_attr write into real fake elements with UTF-8", () => {
  const out = new FakeElement("p");
  const { program } = runWeb(
    `import web
fn main() {
  let el = web::by_id("out")
  web::set_attr(el, "data-x", "héllo")
  let x = web::get_attr(el, "data-x")
  web::set_text(el, "Value: {x} ✓")
}
`,
    { out },
  );
  program.run("main");
  assert.equal(out.getAttribute("data-x"), "héllo");
  assert.equal(out.textContent, "Value: héllo ✓");
});

test("web: event handlers run by exported function name with 0 args and with a Node target", () => {
  const btn = new FakeElement("button");
  const row = new FakeElement("li");
  const out = new FakeElement("p");
  const { program } = runWeb(
    `import web
fn bump() {
  web::set_text(web::by_id("out"), "bumped")
}
fn mark(target: Node) {
  let old = web::get_attr(target, "data-state")
  if old == "on" {
    web::set_attr(target, "data-state", "off")
    web::set_text(web::by_id("out"), "turned off")
  } else {
    web::set_attr(target, "data-state", "on")
    web::set_text(web::by_id("out"), "turned on")
  }
}
fn main() {
  web::on(web::by_id("btn"), "click", "bump")
  web::set_attr(web::by_id("row"), "data-state", "off")
  web::on(web::by_id("row"), "click", "mark")
}
`,
    { btn, row, out },
  );
  program.run("main");
  assert.equal(out.textContent, "");
  btn.dispatch("click");
  assert.equal(out.textContent, "bumped");
  row.dispatch("click");
  assert.equal(row.getAttribute("data-state"), "on");
  assert.equal(out.textContent, "turned on");
  row.dispatch("click");
  assert.equal(row.getAttribute("data-state"), "off");
  assert.equal(out.textContent, "turned off");
});

test("web: input value get and set crosses the boundary, and repeated clicks see new input", () => {
  const input = new FakeElement("input");
  const add = new FakeElement("button");
  const list = new FakeElement("ul");
  const count = new FakeElement("span");
  const { program } = runWeb(
    `import web
fn add_task() {
  let input = web::by_id("input")
  let text = web::get_value(input)
  if len(text) == 0 {
    web::set_text(web::by_id("count"), "empty")
    return
  }
  let item = web::create("li")
  web::set_text(item, text)
  web::append(web::by_id("list"), item)
  web::set_value(input, "")
  web::set_text(web::by_id("count"), "added {text}")
}
fn main() {
  web::set_value(web::by_id("input"), "seed")
  web::on(web::by_id("add"), "click", "add_task")
}
`,
    { input, add, list, count },
  );
  program.run("main");
  assert.equal(input.value, "seed");
  add.dispatch("click");
  assert.equal(list.children.length, 1);
  assert.equal(list.children[0]!.textContent, "seed");
  assert.equal(input.value, "");
  assert.equal(count.textContent, "added seed");
  add.dispatch("click");
  assert.equal(list.children.length, 1);
  assert.equal(count.textContent, "empty");
  input.value = "next ✓";
  add.dispatch("click");
  assert.equal(list.children.length, 2);
  assert.equal(list.children[1]!.textContent, "next ✓");
  assert.equal(count.textContent, "added next ✓");
});

test("web: missing nodes use handle 0 and operations are safe no-ops", () => {
  const { program, logs } = runWeb(
    `import web
fn main() {
  let missing = web::by_id("does-not-exist")
  web::set_text(missing, "ignored")
  web::set_attr(missing, "a", "b")
  web::set_value(missing, "ignored")
  web::append(missing, web::create("div"))
  web::clear_children(missing)
  let attr = web::get_attr(missing, "a")
  let value = web::get_value(missing)
  web::set_text(web::by_id("out"), "attr=[{attr}] value=[{value}]")
  web::log("missing ok")
}
`,
    { out: new FakeElement("p") },
  );
  program.run("main");
  assert.deepEqual(logs, ["log:missing ok"]);
});

test("web: clear_children removes every child", () => {
  const list = new FakeElement("ul");
  list.appendChild(new FakeElement("li"));
  list.appendChild(new FakeElement("li"));
  const { program } = runWeb(
    `import web
fn main() {
  web::clear_children(web::by_id("list"))
}
`,
    { list },
  );
  program.run("main");
  assert.equal(list.children.length, 0);
  assert.equal(list.firstChild, null);
});

test("web: only the used web imports are linked into the Wasm module", () => {
  const bytes = buildWasm(
    "web.vel",
    `import web
fn main() {
  web::set_text(web::by_id("out"), "hi")
}
`,
  );
  const mod = new WebAssembly.Module(bytes as unknown as BufferSource);
  const names = WebAssembly.Module.imports(mod).filter((i) => i.module === "env").map((i) => i.name);
  assert.ok(names.includes("web_by_id"));
  assert.ok(names.includes("web_set_text"));
  assert.ok(!names.includes("web_log"));
  assert.ok(!names.includes("web_on"));
});

test("web: alias import works for functions and Node type", () => {
  const out = new FakeElement("p");
  const { program } = runWeb(
    `import web as w
fn write(node: w::Node, text: String) {
  w::set_text(node, text)
}
fn main() {
  let node: w::Node = w::by_id("out")
  write(node, "aliased")
}
`,
    { out },
  );
  program.run("main");
  assert.equal(out.textContent, "aliased");
});

test("web: compile errors for bad calls are plain and typed", () => {
  assert.equal(wasmErrorCode(`import web\nfn main() { web::set_text(web::by_id("a")) }`), "E0303");
  assert.equal(wasmErrorCode(`import web\nfn main() { web::set_text("a", "b") }`), "E0301");
  assert.equal(wasmErrorCode(`import web\nfn main() { web::append(1, 2) }`), "E0301");
  assert.equal(wasmErrorCode(`import web\nfn main() { let x: Int = web::by_id("a") }`), "E0301");
  buildWasm("web.vel", `import web\nfn main() { web::log("x") }`);
});

test("web: the native C back end rejects the web module with E0401", () => {
  try {
    buildNative("web.vel", `import web\nfn main() { web::log("x") }`, "/tmp/velith-never-built");
    assert.fail("expected E0401");
  } catch (e) {
    assert.ok(e instanceof CompileError);
    assert.equal(e.diag.code, "E0401");
    assert.match(e.diag.message, /Wasm builds/);
    assert.equal(e.diag.pos.line, 2);
  }
});
