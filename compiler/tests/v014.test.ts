import assert from "node:assert/strict";
import { test } from "node:test";
import { readFileSync } from "node:fs";
import { buildNative, buildWasm } from "../src/driver.ts";
import { CompileError } from "../src/diagnostics.ts";
import { formatSource } from "../src/formatter.ts";
import { lintSource } from "../src/linter.ts";
import { errorCode, errorMessage } from "./helpers.ts";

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
  removeEventListener(name: string, _fn: (ev: unknown) => void): void {
    this.listeners.delete(name);
  }
  dispatch(name: string): void {
    const fn = this.listeners.get(name);
    if (fn) fn({ currentTarget: this, target: this });
  }
  dispatchFrom(target: FakeElement, name: string): void {
    const fn = this.listeners.get(name);
    if (fn) fn({ currentTarget: this, target });
  }
}

function fakeDoc(elements: Record<string, FakeElement>) {
  return {
    getElementById: (id: string) => elements[id] ?? null,
    createElement: (tag: string) => new FakeElement(tag),
  };
}

interface FakeStorage {
  map: Map<string, string>;
  failQuota: boolean;
  getItem(k: string): string | null;
  setItem(k: string, v: string): void;
  removeItem(k: string): void;
  clear(): void;
}

function makeStorage(): FakeStorage {
  const map = new Map<string, string>();
  const store: FakeStorage = {
    map,
    failQuota: false,
    getItem(k) {
      return map.has(k) ? map.get(k)! : null;
    },
    setItem(k, v) {
      if (store.failQuota) {
        const err = new Error("quota");
        err.name = "QuotaExceededError";
        throw err;
      }
      map.set(k, String(v));
    },
    removeItem(k) {
      map.delete(k);
    },
    clear() {
      map.clear();
    },
  };
  return store;
}

function instantiate(source: string, opts: Record<string, unknown> = {}) {
  const lines: string[] = [];
  const bytes = buildWasm("v014.vel", source);
  const program = Velith.instantiate(bytes, (line: string) => lines.push(line), opts);
  return { program, lines };
}

async function waitFor(check: () => boolean, timeoutMs = 2000, label = "condition"): Promise<void> {
  const start = Date.now();
  while (!check()) {
    if (Date.now() - start > timeoutMs) {
      throw new Error(`timed out waiting for ${label}`);
    }
    await new Promise((resolve) => setTimeout(resolve, 2));
  }
}

function fakeScheduler() {
  let now = 0;
  let seq = 0;
  const jobs = new Map<number, { at: number; interval: number | null; fn: () => void }>();
  return {
    setTimeout(fn: () => void, ms: number) {
      const id = ++seq;
      jobs.set(id, { at: now + ms, interval: null, fn });
      return id;
    },
    clearTimeout(id: number) {
      jobs.delete(id);
    },
    setInterval(fn: () => void, ms: number) {
      const id = ++seq;
      jobs.set(id, { at: now + ms, interval: ms, fn });
      return id;
    },
    clearInterval(id: number) {
      jobs.delete(id);
    },
    tick(ms: number) {
      now += ms;
      for (;;) {
        let next: [number, { at: number; interval: number | null; fn: () => void }] | null = null;
        for (const entry of jobs.entries()) {
          if (entry[1].at <= now && (next === null || entry[1].at < next[1].at)) next = entry;
        }
        if (next === null) break;
        const [id, job] = next;
        if (job.interval === null) {
          jobs.delete(id);
        } else {
          job.at += job.interval;
        }
        job.fn();
      }
    },
    pending() {
      return jobs.size;
    },
  };
}

test("v0.14 browser storage set/get/remove/clear works through the loader", () => {
  const store = makeStorage();
  const { program, lines } = instantiate(
    `import web

fn main() {
  print("avail=" + str(web::storage_available()))
  print("set=[" + web::storage_set("k", "v") + "]")
  print("get=" + web::storage_get("k"))
  print("missing=[" + web::storage_get("nope") + "]")
  print("remove=[" + web::storage_remove("k") + "]")
  print("gone=[" + web::storage_get("k") + "]")
  print("set2=[" + web::storage_set("a", "1") + "]")
  print("set3=[" + web::storage_set("b", "2") + "]")
  print("clear=[" + web::storage_clear() + "]")
  print("after=[" + web::storage_get("a") + "]")
}
`,
    { storage: store },
  );
  program.run("main");
  assert.deepEqual(lines, [
    "avail=true",
    "set=[]",
    "get=v",
    "missing=[]",
    "remove=[]",
    "gone=[]",
    "set2=[]",
    "set3=[]",
    "clear=[]",
    "after=[]",
  ]);
  assert.equal(store.map.size, 0);
});

test("v0.14 browser storage gives clear errors when full or unavailable", () => {
  const store = makeStorage();
  store.failQuota = true;
  const fullSource = `import web
fn main() {
  print("avail=" + str(web::storage_available()))
  print("set=[" + web::storage_set("k", "v") + "]")
  print("get=[" + web::storage_get("k") + "]")
}
`;
  const full = instantiate(fullSource, { storage: store });
  full.program.run("main");
  assert.deepEqual(full.lines, ["avail=true", "set=[storage is full]", "get=[]"]);

  const unavailable = instantiate(
    `import web
fn main() {
  print("avail=" + str(web::storage_available()))
  print("get=[" + web::storage_get("k") + "]")
  print("set=[" + web::storage_set("k", "v") + "]")
  print("remove=[" + web::storage_remove("k") + "]")
  print("clear=[" + web::storage_clear() + "]")
}
`,
    { storage: null },
  );
  unavailable.program.run("main");
  assert.deepEqual(unavailable.lines, [
    "avail=false",
    "get=[]",
    "set=[storage is not available]",
    "remove=[storage is not available]",
    "clear=[storage is not available]",
  ]);

  const blocked = {
    getItem() {
      throw new Error("access denied");
    },
    setItem() {
      throw new Error("access denied");
    },
    removeItem() {},
    clear() {},
  };
  const denied = instantiate(unavailableSource(), { storage: blocked });
  denied.program.run("main");
  assert.equal(denied.lines[0], "avail=false");
  assert.equal(denied.lines[2], "set=[storage is not available]");
});

function unavailableSource(): string {
  return `import web
fn main() {
  print("avail=" + str(web::storage_available()))
  print("get=[" + web::storage_get("k") + "]")
  print("set=[" + web::storage_set("k", "v") + "]")
}
`;
}

test("v0.14 fetch sends status and body to on_done, JSON to std/json, and clear errors to on_error", async () => {
  const recorded: number[] = [];
  const fakeFetch = (url: string) => {
    if (url.endsWith("/ok")) {
      return Promise.resolve({ status: 200, text: async () => '{"temp":5.6}' });
    }
    if (url.endsWith("/500")) {
      return Promise.resolve({ status: 500, text: async () => "nope" });
    }
    if (url.endsWith("/fail")) {
      return Promise.reject(new Error("offline"));
    }
    return new Promise(() => {});
  };
  const { program, lines } = instantiate(
    `import web
import std::json as json

fn run() {
  let prefix = "cap-"
  fn on_done(status: Int, body: String) {
    if status == 200 {
      let data = json::parse(body)
      print(prefix + from_float(json::as_number(json::get(data, "temp"))))
    } else {
      print(prefix + "http:" + from_int(status) + " " + body)
    }
  }
  fn on_error(msg: String) {
    print(prefix + "err:" + msg)
  }
  web::fetch("https://api.example/ok", on_done, on_error, 500)
  web::fetch("https://api.example/500", on_done, on_error)
  web::fetch("https://api.example/fail", on_done, on_error, 500)
  web::fetch("https://api.example/hang", on_done, on_error, 25)
}
fn main() {
  run()
}
`,
    {
      fetch: fakeFetch,
      setTimeout: (fn: () => void, ms: number) => {
        recorded.push(ms);
        return setTimeout(fn, ms);
      },
      clearTimeout: (id: ReturnType<typeof setTimeout>) => clearTimeout(id),
    },
  );
  program.run("main");
  await waitFor(() => lines.length >= 4, 2000, "four fetch callbacks");
  assert.deepEqual([...lines].sort(), [
    "cap-5.6",
    "cap-err:fetch failed: offline",
    "cap-err:request timed out after 25 ms",
    "cap-http:500 nope",
  ]);
  assert.ok(recorded.includes(10000), `three-argument fetch should use the 10000 ms default timeout, got ${recorded.join(",")}`);
  assert.ok(recorded.includes(500), "explicit timeout should be passed to the loader");
});

test("v0.14 fetch keeps memory flat and drops callback closures after each callback", async () => {
  const source = `import web

fn fire(n: Int) {
  let prefix = "captured-prefix-"
  fn on_done(status: Int, body: String) {
    print(prefix + from_int(status) + ":" + body)
  }
  fn on_error(msg: String) {
    print(prefix + msg)
  }
  var i = 0
  while i < n {
    web::fetch("https://api.example/ok", on_done, on_error, 5000)
    i = i + 1
  }
}
fn main() {
}
`;
  let timerSeq = 0;
  const { program, lines } = instantiate(source, {
    fetch: () => Promise.resolve({ status: 200, text: async () => "ok" }),
    setTimeout: () => ++timerSeq,
    clearTimeout: () => {},
  });
  const fire = program.instance.exports.fire as (n: bigint) => bigint;
  const memory = program.instance.exports.memory as WebAssembly.Memory;
  fire(200n);
  await waitFor(() => lines.length === 200, 2000, "warm-up fetches");
  const warm = memory.buffer.byteLength;
  for (let round = 0; round < 5; round++) {
    const before: number = lines.length;
    fire(500n);
    await waitFor(() => lines.length === before + 500, 2000, "round fetches");
  }
  const after = memory.buffer.byteLength;
  assert.equal(lines.length, 2700);
  assert.ok(lines[0]!.startsWith("captured-prefix-200:ok"));
  assert.equal(after, warm, `memory grew from ${warm} to ${after} bytes over 2500 fetches`);
  assert.ok(after <= 1024 * 1024, `heap should stay small, got ${after} bytes`);
});

test("v0.14 timers fire, repeat, cancel and drop their closures", () => {
  const scheduler = fakeScheduler();
  const { program, lines } = instantiate(
    `import web

fn main() {
  fn on_fire() {
    print("fired")
  }
  let a = web::set_timeout(100, on_fire)
  print("a=" + from_int(a))
  let b = web::set_timeout(100, on_fire)
  web::clear_timeout(b)
  let count: List<Int> = [0]
  fn on_tick() {
    let n = count[0]
    print("tick" + from_int(n))
    remove_at(count, 0)
    insert(count, 0, n + 1)
  }
  let c = web::set_interval(50, on_tick)
  print("c=" + from_int(c))
  fn stop() {
    web::clear_interval(c)
  }
  web::set_timeout(220, stop)
  web::clear_timeout(9999)
  web::clear_interval(9999)
}
`,
    {
      setTimeout: scheduler.setTimeout,
      clearTimeout: scheduler.clearTimeout,
      setInterval: scheduler.setInterval,
      clearInterval: scheduler.clearInterval,
    },
  );
  program.run("main");
  assert.deepEqual(lines, ["a=1", "c=3"]);
  scheduler.tick(49);
  assert.deepEqual(lines, ["a=1", "c=3"]);
  scheduler.tick(1);
  assert.deepEqual(lines, ["a=1", "c=3", "tick0"]);
  scheduler.tick(50);
  assert.ok(lines.includes("fired"), "set_timeout fires at its delay");
  assert.ok(lines.includes("tick1"), "set_interval repeats");
  scheduler.tick(50);
  scheduler.tick(50);
  scheduler.tick(1000);
  const fired = lines.filter((line) => line === "fired").length;
  assert.equal(fired, 1, "cleared timeout never fires");
  assert.deepEqual(
    lines.filter((line) => line.startsWith("tick")),
    ["tick0", "tick1", "tick2", "tick3"],
    "clear_interval stops further ticks",
  );
  assert.equal(scheduler.pending(), 0, "all native timer handles are cleared");
});

test("v0.14 timer closures stay flat in memory when they fire or are cleared", () => {
  const scheduler = fakeScheduler();
  const source = `import web

fn schedule(n: Int) {
  let prefix = "timer-prefix-"
  var i = 0
  while i < n {
    fn later() {
      print(prefix + "tick")
    }
    web::set_timeout(10, later)
    i = i + 1
  }
}
fn cancelMany(n: Int) {
  let prefix = "cleared-prefix-"
  var i = 0
  while i < n {
    fn later() {
      print(prefix + "never")
    }
    let id = web::set_timeout(10, later)
    web::clear_timeout(id)
    i = i + 1
  }
}
fn main() {
}
`;
  const { program, lines } = instantiate(source, {
    setTimeout: scheduler.setTimeout,
    clearTimeout: scheduler.clearTimeout,
    setInterval: scheduler.setInterval,
    clearInterval: scheduler.clearInterval,
  });
  const schedule = program.instance.exports.schedule as (n: bigint) => bigint;
  const cancelMany = program.instance.exports.cancelMany as (n: bigint) => bigint;
  const memory = program.instance.exports.memory as WebAssembly.Memory;
  schedule(200n);
  scheduler.tick(10);
  cancelMany(200n);
  assert.equal(lines.length, 200);
  const warm = memory.buffer.byteLength;
  for (let round = 0; round < 5; round++) {
    const before: number = lines.length;
    schedule(500n);
    scheduler.tick(10);
    cancelMany(500n);
    assert.equal(lines.length, before + 500, "only fired timeouts print");
  }
  const after = memory.buffer.byteLength;
  assert.equal(scheduler.pending(), 0);
  assert.equal(after, warm, `memory grew from ${warm} to ${after} bytes over 5000 timer closures`);
  assert.ok(after <= 1024 * 1024, `heap should stay small, got ${after} bytes`);
});

test("v0.14 checker rejects bad storage, fetch and timer calls with clear diagnostics", () => {
  assert.equal(errorCode(`import web\nfn main() { let x: Int = web::storage_get("k") }\n`), "E0301");
  assert.equal(errorCode(`import web\nfn main() { web::storage_set(1, "v") }\n`), "E0301");
  assert.equal(errorCode(`import web\nfn main() { web::storage_remove(1) }\n`), "E0301");
  assert.equal(errorCode(`import web\nfn main() { web::storage_get() }\n`), "E0303");
  assert.equal(errorCode(`import web\nfn ok(s: Int, b: String) {}\nfn er(m: String) {}\nfn main() { web::fetch(1, ok, er) }\n`), "E0301");
  assert.equal(errorCode(`import web\nfn f(s: String) {}\nfn main() { web::fetch("u", f, f) }\n`), "E0301");
  assert.equal(errorCode(`import web\nfn f(s: Int, b: String) {}\nfn main() { web::fetch("u", f, f) }\n`), "E0301");
  assert.equal(errorCode(`import web\nfn main() { web::fetch("u") }\n`), "E0303");
  assert.equal(errorCode(`import web\nfn f(s: Int, b: String) -> Int { return s }\nfn er(m: String) {}\nfn main() { web::fetch("u", f, er) }\n`), "E0301");
  assert.equal(errorCode(`import web\nfn ok(s: Int, b: String) {}\nfn er(m: String) {}\nfn main() { web::fetch("u", ok, er, "soon") }\n`), "E0301");
  assert.equal(errorCode(`import web\nfn main() { web::set_timeout(10, 1) }\n`), "E0301");
  assert.equal(errorCode(`import web\nfn f(x: Int) {}\nfn main() { web::set_interval(10, f) }\n`), "E0301");
  assert.equal(errorCode(`import web\nfn f() {}\nfn main() { web::set_timeout("10", f) }\n`), "E0301");
  assert.equal(errorCode(`import web\nfn f() {}\nfn main() { web::set_timeout(10, f, 1) }\n`), "E0303");
  assert.equal(errorCode(`import web\nfn main() { web::clear_timeout("x") }\n`), "E0301");
  assert.equal(errorCode(`import web\nfn main() { web::clear_interval("x") }\n`), "E0301");
  const msg = errorMessage(`import web\nfn f(s: String) {}\nfn main() { web::fetch("u", f, f) }\n`);
  assert.match(msg, /on_done/);
  assert.match(msg, /fn\(Int, String\) -> Unit/);
  const timerMsg = errorMessage(`import web\nfn f(x: Int) {}\nfn main() { web::set_timeout(10, f) }\n`);
  assert.match(timerMsg, /timer/);
  assert.match(timerMsg, /fn\(\) -> Unit/);
  try {
    buildNative("web.vel", `import web\nfn main() { web::storage_set("k", "v") }\n`, "/tmp/velith-never-built-v014");
    assert.fail("expected E0401 on the native back end");
  } catch (e) {
    assert.ok(e instanceof CompileError);
    assert.equal(e.diag.code, "E0401");
    assert.match(e.diag.message, /Wasm builds/);
  }
});

test("v0.14 formatter and linter handle storage, fetch and timer calls", () => {
  const src = `import web

fn main() {
    let value = web::storage_get("k")
    fn on_done(status: Int, body: String) {
        print(from_int(status) + body + value)
    }
    fn on_error(msg: String) {
        print(msg)
    }
    web::fetch("https://example.test", on_done, on_error, 500)
    fn on_tick() {
        print(value)
    }
    let id = web::set_interval(100, on_tick)
    web::clear_interval(id)
    print(web::storage_set("k", value))
}
`;
  const once = formatSource("new.vel", src);
  assert.equal(formatSource("new.vel", once), once);
  assert.ok(once.includes('web::fetch("https://example.test", on_done, on_error, 500)'), once);
  assert.ok(once.includes("let id = web::set_interval(100, on_tick)"), once);
  assert.ok(once.includes('web::storage_set("k", value)'), once);
  const diags = lintSource("new.vel", once);
  assert.ok(!diags.some((d) => d.code === "W0502" && d.message.includes("`value`")), "storage value is used");
  assert.ok(!diags.some((d) => d.code === "W0502" && d.message.includes("`on_tick`")), "timer callback is used");
});

test("v0.14 budget app saves, loads and resets expenses through browser storage", () => {
  const source = readFileSync(new URL("../../demos/budget.vel", import.meta.url), "utf8");
  const bytes = buildWasm("demos/budget.vel", source);
  const store = makeStorage();
  const KEY = "velith-budget-expenses-v1";
  function page() {
    const ids = [
      "add-expense", "reset-expenses", "expense-label", "expense-amount", "expense-category", "expense-list",
      "budget-status", "budget-total", "budget-count", "expense-empty",
      "total-food", "total-home", "total-travel", "total-other",
      "filter-all", "filter-food", "filter-home", "filter-travel", "filter-other",
    ];
    const el: Record<string, FakeElement> = {};
    for (const id of ids) el[id] = new FakeElement(id === "expense-category" ? "select" : "div");
    el["expense-category"]!.value = "Food";
    for (const [cat, id] of [["All", "filter-all"], ["Food", "filter-food"], ["Home", "filter-home"], ["Travel", "filter-travel"], ["Other", "filter-other"]]) {
      el[id]!.setAttribute("data-filter", cat!);
    }
    const program = Velith.instantiate(bytes, () => {}, { document: fakeDoc(el), storage: store });
    program.run("main");
    return { el, program };
  }
  let { el } = page();
  assert.equal(el["expense-list"]!.children.length, 0);
  assert.equal(el["budget-total"]!.textContent, "$0.00");
  assert.equal(el["expense-empty"]!.textContent, "No expenses yet. Add one above.");
  assert.equal(el["budget-status"]!.textContent, "No saved expenses yet. Add one above.");
  el["expense-label"]!.value = "Coffee";
  el["expense-amount"]!.value = "4.50";
  el["expense-category"]!.value = "Food";
  el["add-expense"]!.dispatch("click");
  assert.equal(el["expense-list"]!.children.length, 1);
  assert.equal(el["budget-total"]!.textContent, "$4.50");
  assert.ok(store.map.has(KEY));
  assert.deepEqual(JSON.parse(store.map.get(KEY)!), [{ label: "Coffee", amount: 4.5, category: "Food" }]);

  // Reload in a new Wasm instance: the expense comes back from storage.
  ({ el } = page());
  assert.equal(el["expense-list"]!.children.length, 1);
  assert.equal(el["expense-list"]!.children[0]!.children[0]!.textContent, "Coffee");
  assert.equal(el["budget-total"]!.textContent, "$4.50");
  assert.equal(el["budget-status"]!.textContent, "Loaded 1 saved expenses.");
  el["reset-expenses"]!.dispatch("click");
  assert.equal(el["expense-list"]!.children.length, 0);
  assert.equal(el["budget-total"]!.textContent, "$0.00");
  assert.equal(el["budget-status"]!.textContent, "Reset: all expenses removed.");
  assert.equal(store.map.has(KEY), false);
});

test("v0.14 weather page builds and shows loading, error and retry states with a mock fetch", async () => {
  const source = readFileSync(new URL("../../demos/weather.vel", import.meta.url), "utf8");
  const bytes = buildWasm("demos/weather.vel", source);
  const ids = [
    "city-berlin", "city-tokyo", "city-new-york", "weather-retry",
    "weather-panel", "weather-city", "weather-temp", "weather-humidity", "weather-wind",
    "weather-error", "weather-status",
  ];
  const el: Record<string, FakeElement> = {};
  for (const id of ids) el[id] = new FakeElement("div");
  el["city-berlin"]!.setAttribute("data-city", "Berlin");
  el["city-tokyo"]!.setAttribute("data-city", "Tokyo");
  el["city-new-york"]!.setAttribute("data-city", "New York");
  const pending: Array<{ resolve: (v: unknown) => void; reject: (e: Error) => void }> = [];
  const fakeFetch = () => new Promise((resolve, reject) => pending.push({ resolve, reject }));
  const program = Velith.instantiate(bytes, () => {}, { document: fakeDoc(el), fetch: fakeFetch });
  program.run("main");
  assert.equal(pending.length, 1);
  assert.equal(el["weather-panel"]!.getAttribute("data-state"), "loading");
  assert.equal(el["weather-temp"]!.textContent, "...");
  pending[0]!.reject(new Error("offline"));
  await waitFor(() => el["weather-panel"]!.getAttribute("data-state") === "error", 1000, "weather error state");
  assert.match(el["weather-error"]!.textContent, /Could not load Berlin: fetch failed: offline/);
  el["weather-retry"]!.dispatch("click");
  assert.equal(pending.length, 2);
  pending[1]!.resolve({
    status: 200,
    text: async () => JSON.stringify({
      current: { time: "2026-12-21T23:30", temperature_2m: 5.6, relative_humidity_2m: 93, wind_speed_10m: 6.0 },
    }),
  });
  await waitFor(() => el["weather-panel"]!.getAttribute("data-state") === "ready", 1000, "weather ready state");
  assert.equal(el["weather-temp"]!.textContent, "5.6 °C");
  assert.equal(el["weather-humidity"]!.textContent, "93 %");
  assert.equal(el["weather-wind"]!.textContent, "6 km/h");
  assert.equal(el["weather-error"]!.textContent, "");
  assert.equal(el["weather-status"]!.textContent, "Updated Berlin at 2026-12-21T23:30.");
});

test("v0.14 live weather page calls the real Open-Meteo endpoint", async (t) => {
  const probeUrl = "https://api.open-meteo.com/v1/forecast?latitude=52.52&longitude=13.41&current=temperature_2m&timezone=auto";
  try {
    const res = await fetch(probeUrl, { signal: AbortSignal.timeout(8000) });
    if (!res.ok) {
      t.skip(`network unavailable: Open-Meteo probe returned HTTP ${res.status}`);
      return;
    }
    await res.arrayBuffer();
  } catch (e) {
    t.skip(`network unavailable: ${e instanceof Error ? e.message : String(e)}`);
    return;
  }
  const source = readFileSync(new URL("../../demos/weather.vel", import.meta.url), "utf8");
  const bytes = buildWasm("demos/weather.vel", source);
  const ids = [
    "city-berlin", "city-tokyo", "city-new-york", "weather-retry",
    "weather-panel", "weather-city", "weather-temp", "weather-humidity", "weather-wind",
    "weather-error", "weather-status",
  ];
  const el: Record<string, FakeElement> = {};
  for (const id of ids) el[id] = new FakeElement("div");
  el["city-berlin"]!.setAttribute("data-city", "Berlin");
  el["city-tokyo"]!.setAttribute("data-city", "Tokyo");
  el["city-new-york"]!.setAttribute("data-city", "New York");
  // Real browser fetch, no mock: default loader fetch resolves globalThis.fetch.
  const program = Velith.instantiate(bytes, () => {}, { document: fakeDoc(el) });
  program.run("main");
  await waitFor(
    () => el["weather-panel"]!.getAttribute("data-state") !== "loading",
    12000,
    "live Open-Meteo weather response",
  );
  if (el["weather-panel"]!.getAttribute("data-state") === "error") {
    const message = el["weather-error"]!.textContent;
    if (/fetch failed|request timed out/.test(message)) {
      t.skip(`network unavailable: ${message}`);
      return;
    }
    assert.fail(`live weather failed: ${message}`);
  }
  assert.match(el["weather-temp"]!.textContent, /^-?\d+(\.\d+)? °C$/);
  assert.match(el["weather-humidity"]!.textContent, /^\d+(\.\d+)? %$/);
  assert.match(el["weather-wind"]!.textContent, /^\d+(\.\d+)? km\/h$/);
  assert.match(el["weather-status"]!.textContent, /^Updated Berlin at /);
  assert.equal(el["weather-error"]!.textContent, "");
});
