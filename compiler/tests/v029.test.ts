// v0.29 tests: the Built with Velith gallery data and the made page built by Velith.
import assert from "node:assert/strict";
import { readFileSync, statSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { test } from "node:test";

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
  owner: FakeDocument | null = null;
  constructor(tag: string) {
    this.tagName = tag;
  }
  setAttribute(name: string, value: string): void {
    this.attrs.set(name, String(value));
    if (name === "id" && this.owner) this.owner.byId.set(String(value), this);
  }
  getAttribute(name: string): string | null {
    return this.attrs.has(name) ? this.attrs.get(name)! : null;
  }
  appendChild(child: FakeElement): FakeElement {
    child.owner = this.owner;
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
  removeEventListener(name: string, _fn: (ev: unknown) => void): void {
    this.listeners.delete(name);
  }
  dispatch(name: string): void {
    const fn = this.listeners.get(name);
    if (fn) fn({ currentTarget: this, target: this });
  }
}

class FakeDocument {
  byId = new Map<string, FakeElement>();
  created: FakeElement[] = [];
  getElementById(id: string): FakeElement | null {
    return this.byId.get(id) ?? null;
  }
  createElement(tag: string): FakeElement {
    const el = new FakeElement(tag);
    el.owner = this;
    this.created.push(el);
    return el;
  }
}

function allByTag(root: FakeElement, tag: string): FakeElement[] {
  const out: FakeElement[] = [];
  const visit = (node: FakeElement) => {
    if (node.tagName === tag) out.push(node);
    for (const child of node.children) visit(child);
  };
  visit(root);
  return out;
}

function runMade(): { program: any; doc: FakeDocument; root: FakeElement } {
  const doc = new FakeDocument();
  const root = new FakeElement("div");
  root.setAttribute("id", "made-root");
  doc.byId.set("made-root", root);
  const bytes = readFileSync(fileURLToPath(new URL("../../docs/demos/made.wasm", import.meta.url)));
  const program = Velith.instantiate(bytes, null, { document: doc });
  program.run("main");
  return { program, doc, root };
}

test("v0.29 Built with Velith gallery data uses real files and real compiled sizes", () => {
  const dataText = readFileSync(fileURLToPath(new URL("../../docs/built-data.js", import.meta.url)), "utf8");
  const data = JSON.parse(dataText.slice(dataText.indexOf("{"), dataText.lastIndexOf(";")));
  assert.equal(data.generatedBy, "scripts/build_built.mjs");
  assert.equal(data.entryCount, data.entries.length);
  assert.ok(data.entries.length >= 20, "the gallery should cover all real apps and examples");
  const ids = data.entries.map((e: any) => e.id);
  for (const required of ["made", "sheets", "tasks", "budget", "weather", "wordfreq", "json", "todo", "report", "learn", "playground"]) {
    assert.ok(ids.includes(required), `missing gallery entry ${required}`);
  }
  for (const entry of data.entries) {
    assert.ok(entry.description.length > 20, `${entry.id}: description`);
    assert.ok(entry.proves.length > 20, `${entry.id}: proves`);
    assert.ok(entry.features.length > 0, `${entry.id}: features`);
    assert.ok(entry.sources.length > 0, `${entry.id}: sources`);
    assert.ok(entry.compilations.length > 0, `${entry.id}: compilations`);
    for (const src of entry.sources) {
      const path = fileURLToPath(new URL(`../../${src.path}`, import.meta.url));
      assert.equal(statSync(path).size, src.bytes, `${entry.id}: source bytes for ${src.path}`);
      assert.ok(src.lines > 0, `${entry.id}: source lines for ${src.path}`);
    }
    for (const c of entry.compilations) {
      assert.ok(c.bytes > 0, `${entry.id}: compiled size`);
      assert.ok(c.kind === "Wasm" || c.kind === "Native", `${entry.id}: compiled kind`);
      if (c.artifact.startsWith("docs/demos/")) {
        const path = fileURLToPath(new URL(`../../${c.artifact}`, import.meta.url));
        assert.equal(statSync(path).size, c.bytes, `${entry.id}: compiled artifact ${c.artifact}`);
      }
    }
    if (!entry.live) assert.ok(entry.liveNote && entry.liveNote.length > 20, `${entry.id}: no live link needs a reason`);
  }
  const made = data.entries.find((e: any) => e.id === "made");
  assert.equal(made.live.href, "made.html");
  assert.match(made.tagline, /whole page came out of Velith/i);
  const todo = data.entries.find((e: any) => e.id === "todo");
  assert.equal(todo.live, null);
  assert.match(todo.liveNote, /Cannot be shown live in a browser/);
  const report = data.entries.find((e: any) => e.id === "report");
  assert.equal(report.live, null);
  assert.match(report.liveNote, /Cannot be shown live in a browser/);
  const json = data.entries.find((e: any) => e.id === "json");
  assert.ok(json.compilations[0].bytes > 0);
  const learn = data.entries.find((e: any) => e.id === "learn");
  assert.equal(learn.sources.length, 13);
  assert.equal(learn.compilations.length, 13);
});

test("v0.29 site headers link the gallery and made.html is nearly empty", () => {
  for (const name of ["index.html", "sheets.html", "start.html", "learn.html", "budget.html", "benchmarks.html", "todo.html", "packages.html"]) {
    const html = readFileSync(fileURLToPath(new URL(`../../docs/${name}`, import.meta.url)), "utf8");
    const header = html.slice(html.indexOf("<header"), html.indexOf("</header>"));
    assert.match(header, /href="built\.html"/, `${name} header does not link built.html`);
  }
  const made = readFileSync(fileURLToPath(new URL("../../docs/made.html", import.meta.url)), "utf8");
  assert.match(made, /id="made-root"/);
  assert.match(made, /fetch\("demos\/made\.wasm"\)/);
  const body = made.slice(made.indexOf("<body>"));
  const ui = body
    .replace(/<script[\s\S]*?<\/script>/g, "")
    .replace(/<body>/, "")
    .replace(/<div id="made-root"><\/div>/, "")
    .replace(/<\/body>|<\/html>/g, "")
    .trim();
  assert.equal(ui, "", "made.html must not contain hand-written interface markup");
});

test("v0.29 made.wasm builds the whole interface and reacts to list, add, reset and rail clicks", () => {
  const { doc, root } = runMade();

  assert.equal(root.children[0]!.tagName, "a");
  assert.equal(root.children[0]!.getAttribute("class"), "skip");
  const header = root.children[1]!;
  assert.equal(header.tagName, "header");
  assert.equal(header.getAttribute("class"), "top");
  assert.equal(allByTag(header, "a").some((a) => a.getAttribute("href") === "built.html"), true);
  assert.ok(doc.getElementById("themeBtn"), "theme button was not built");
  assert.equal(doc.getElementById("themeTxt")!.textContent, "Dark");

  const shell = root.children[2]!;
  assert.equal(shell.getAttribute("class"), "shell");
  const rail = allByTag(shell, "aside")[0]!;
  assert.equal(rail.getAttribute("class"), "rail");
  assert.equal(allByTag(rail, "button").length, 3);
  assert.ok(doc.getElementById("main"), "main landmark was not built");
  assert.equal(doc.getElementById("panel-checklist")!.getAttribute("class"), "panel on");
  assert.equal(doc.getElementById("panel-features")!.getAttribute("class"), "panel");
  assert.equal(allByTag(shell, "footer").length, 1);

  const list = doc.getElementById("proof-list")!;
  assert.equal(list.tagName, "ul");
  assert.equal(list.children.length, 3);
  assert.equal(doc.getElementById("proof-status")!.textContent, "Proven 1 of 3 · actions 0");

  // Toggle the first row: a closure updates shared list state and the shared action cell.
  doc.getElementById("proof-toggle-0")!.dispatch("click");
  assert.equal(doc.getElementById("proof-status")!.textContent, "Proven 0 of 3 · actions 1");
  assert.equal(doc.getElementById("proof-toggle-0")!.getAttribute("data-status"), "open");

  // Add a new proof row through the Add button.
  const input = doc.getElementById("proof-input")!;
  input.value = "Built by a closure";
  doc.getElementById("add-proof")!.dispatch("click");
  assert.equal(list.children.length, 4);
  assert.equal(doc.getElementById("proof-status")!.textContent, "Proven 0 of 4 · actions 2");
  assert.equal(input.value, "");
  assert.equal(doc.getElementById("proof-toggle-3")!.textContent, "open");

  // Reset clears the shared list and the rendered rows.
  doc.getElementById("reset-proof")!.dispatch("click");
  assert.equal(list.children.length, 0);
  assert.equal(doc.getElementById("proof-status")!.textContent, "Proven 0 of 0 · actions 3");

  // Rail navigation calls exported Velith functions by name.
  doc.getElementById("nav-features")!.dispatch("click");
  assert.equal(doc.getElementById("panel-features")!.getAttribute("class"), "panel on");
  assert.equal(doc.getElementById("panel-checklist")!.getAttribute("class"), "panel");
  assert.equal(doc.getElementById("nav-features")!.getAttribute("aria-current"), "true");
  assert.equal(doc.getElementById("nav-checklist")!.getAttribute("aria-current"), "false");
});
