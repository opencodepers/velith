#!/usr/bin/env node
// Check the built demo modules with the same loader the pages use,
// and check the demo site HTML/CSS controls and design-system tokens.
// Run from the repository root after scripts/build_demos.mjs: node scripts/check_demos.mjs

import assert from "node:assert/strict";
import { EXPECTED_SUITE_CHECKS } from "./doc_counts.mjs";
import { buildWasm } from "../compiler/src/driver.ts";
import vm from "node:vm";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import "../demos/velith.js";

const Velith = globalThis.Velith;
const root = join(dirname(fileURLToPath(import.meta.url)), "..");
let checks = 0;

function check(actual, expected, label) {
  assert.equal(actual, expected, label);
  checks++;
}

function load(name) {
  const bytes = readFileSync(join(root, "docs", "demos", `${name}.wasm`));
  const lines = [];
  const program = Velith.instantiate(bytes, (line) => lines.push(line));
  assert.ok(program.has("main"), `${name}: no main export`);
  program.run("main");
  return { program, lines };
}

// calculator
{
  const { program, lines } = load("calculator");
  check(lines.length, 1, "calculator main prints one line");
  assert.ok(lines[0].includes("Calculator") || lines[0].includes("operation"), "calculator main text");
  const calc = (a, op, b) => program.readString(program.call("calc", a, op, b));
  check(calc(12.5, 0n, 3.5), "16", "calc add");
  check(calc(12.5, 1n, 3.5), "9", "calc subtract");
  check(calc(7.0, 2n, 6.0), "42", "calc multiply");
  check(calc(7.0, 3n, 2.0), "3.5", "calc divide");
  check(calc(1.0, 3n, 0.0), "Cannot divide by zero", "calc divide by zero");
  check(calc(1.0, 9n, 2.0), "Unknown operation", "calc unknown op");
}

// compound interest
{
  const { program, lines } = load("interest");
  check(lines.length, 1, "interest main prints one line");
  const compound = (p, r, y) => program.readString(program.call("compound", p, r, y));
  check(compound(1000.0, 5.0, 10n), "Final amount: 1628.89\nInterest earned: 628.89", "interest 10 years");
  check(compound(0.0, 5.0, 10n), "Final amount: 0\nInterest earned: 0", "interest zero principal");
  check(compound(1000.0, 0.0, 5n), "Final amount: 1000\nInterest earned: 0", "interest zero rate");
  check(compound(-1.0, 5.0, 1n), "Principal must be zero or more.", "interest bad principal");
  check(compound(1000.0, 5.0, 101n), "Use 100 years or less.", "interest too many years");
}

// rock, paper, scissors
{
  const { program, lines } = load("rps");
  check(lines.length, 1, "rps main prints one line");
  const play = (p, seed) => program.readString(program.call("play", p, seed));
  check(play(0n, 2n), "You win! rock beats scissors.", "rps rock wins");
  check(play(1n, 0n), "You win! paper beats rock.", "rps paper wins");
  check(play(2n, 1n), "You win! scissors beats paper.", "rps scissors wins");
  check(play(0n, 1n), "Computer wins. paper beats rock.", "rps computer wins");
  check(play(0n, 3n), "Draw! Both chose rock.", "rps draw");
  check(play(9n, 0n), "Pick rock, paper or scissors.", "rps bad choice");
}

// guess the number
{
  const { program, lines } = load("guess");
  check(lines.length, 1, "guess main prints one line");
  const guess = (n) => program.readString(program.call("guess", n));
  check(guess(42n), "Correct! The secret number is 42.", "guess correct");
  check(guess(10n), "Too low. Try a bigger number.", "guess low");
  check(guess(90n), "Too high. Try a smaller number.", "guess high");
  check(guess(0n), "Enter a whole number from 1 to 100.", "guess out of range");
}

// text tool
{
  const { program, lines } = load("text");
  check(lines.length, 1, "text main prints one line");
  const describe = (s) => program.readString(program.call("describe", program.writeString(s)));
  check(describe("Velith"), "You said: Velith\nBytes: 6\nShout: Velith!!!", "text describe");
  check(describe("héllo"), "You said: héllo\nBytes: 6\nShout: héllo!!!", "text utf-8 bytes");
  check(describe(""), "Type some text first.", "text empty");
}

// collatz steps
{
  const { program, lines } = load("collatz");
  check(lines.length, 1, "collatz main prints one line");
  const collatz = (n) => program.readString(program.call("collatz", n));
  check(collatz(1n), "1 reaches 1 in 0 steps.", "collatz 1");
  check(collatz(6n), "6 reaches 1 in 8 steps.", "collatz 6");
  check(collatz(27n), "27 reaches 1 in 111 steps.", "collatz 27");
  check(collatz(0n), "Use a whole number from 1 or more.", "collatz below range");
  check(collatz(10000001n), "Use a number up to 10000000.", "collatz above range");
}

// square list
{
  const { program, lines } = load("stats");
  check(lines.length, 1, "stats main prints one line");
  const summarize = (n) => program.readString(program.call("summarize", n));
  check(summarize(5n), "Squares of 1..5: 1, 4, 9, 16, 25\nCount: 5\nSum: 55", "stats squares 5");
  check(summarize(1n), "Squares of 1..1: 1\nCount: 1\nSum: 1", "stats squares 1");
  check(summarize(12n), "Squares of 1..12: 1, 4, 9, 16, 25, 36, 49, 64, 81, 100, 121, 144\nCount: 12\nSum: 650", "stats squares 12");
  check(summarize(0n), "Use a whole number from 1 or more.", "stats below range");
  check(summarize(21n), "Use 20 or less.", "stats above range");
}

// shape match
{
  const { program, lines } = load("shapes");
  check(lines.length, 1, "shapes main prints one line");
  const describe = (kind, size) => program.readString(program.call("describe_shape", kind, size));
  check(describe(0n, 3n), "Circle r=3 area=28.2743338823081", "shapes circle");
  check(describe(1n, 3n), "Rectangle 3 x 6 area=18", "shapes rectangle");
  check(describe(2n, 4n), "Square side=4 area=16", "shapes square");
  check(describe(9n, 3n), "Pick circle, rectangle or square.", "shapes bad kind");
  check(describe(0n, 0n), "Use a size from 1 or more.", "shapes below range");
  check(describe(0n, 21n), "Use 20 or less.", "shapes above range");
}

// allocation loop
{
  const { program, lines } = load("alloc");
  check(lines.length, 1, "alloc main prints one line");
  const stress = (n) => program.readString(program.call("stress", n));
  check(stress(10n), "Allocated 10 strings and lists in a loop.\nTotal length: 110\nMemory is freed and reused.", "alloc 10");
  check(stress(1000n), "Allocated 1000 strings and lists in a loop.\nTotal length: 12890\nMemory is freed and reused.", "alloc 1000");
  check(stress(0n), "Use a whole number from 1 or more.", "alloc below range");
  check(stress(200001n), "Use 200000 or less.", "alloc above range");
}

// ledger report (multi-file demo: imports format.vel and mathx.vel)
{
  const { program, lines } = load("ledger");
  check(lines.length, 1, "ledger main prints one line");
  const report = (n) => program.readString(program.call("report", n));
  check(report(3n), "Ledger 1..3\n  1: odd\n  2: even\n  3: odd\nTotal: 6\nEnds on 3 (odd)", "ledger 3");
  check(report(4n), "Ledger 1..4\n  1: odd\n  2: even\n  3: odd\n  4: even\nTotal: 10\nEnds on 4 (even)", "ledger 4");
  check(report(0n), "Use a whole number from 1 or more.", "ledger below range");
  check(report(11n), "Use 10 or less.", "ledger above range");
}

// train demo (tensor + nn training in Wasm)
{
  const { program, lines } = load("train");
  check(lines.length, 1, "train main prints one line");
  const report = (steps, lr) => program.readString(program.call("train_report", steps, lr));
  const full = report(200n, 0.5);
  const rows = full.split("\n").map((row) => row.split("|"));
  assert.ok(rows.length >= 20, "train report has checkpoints");
  checks++;
  check(rows[0][0], "0", "train starts at step 0");
  const firstLoss = Number(rows[0][1]);
  assert.ok(firstLoss > 0.5 && firstLoss < 1.0, "train initial loss is near 0.75");
  checks++;
  const last = rows[rows.length - 1];
  check(last[0], "200", "train ends at the requested step");
  assert.ok(Number(last[1]) < 0.001, "train loss falls below 0.001");
  checks++;
  assert.ok(Number(last[2]) < 0.05 && Number(last[3]) > 0.95 && Number(last[4]) > 0.95 && Number(last[5]) < 0.05, "train learns XOR predictions");
  checks++;
  check(report(0n, 0.5), "Use steps from 1 to 2000.", "train rejects zero steps");
  check(report(10n, -1.0), "Use a learning rate above 0 and up to 2.", "train rejects negative learning rate");
}

// crypto demo (v0.35): password record, constant-time verify and API signer.
{
  class CryptoEl {
    constructor(tag) {
      this.tagName = tag;
      this.textContent = "";
      this.value = "";
      this.attrs = new Map();
      this.children = [];
      this.firstChild = null;
      this.listeners = new Map();
    }
    setAttribute(name, value) { this.attrs.set(name, String(value)); }
    getAttribute(name) { return this.attrs.has(name) ? this.attrs.get(name) : null; }
    appendChild(child) { this.children.push(child); this.firstChild = this.children[0] || null; return child; }
    addEventListener(name, fn) { this.listeners.set(name, fn); }
    dispatch(name) { const fn = this.listeners.get(name); if (fn) fn({ currentTarget: this, target: this }); }
  }
  const ids = [
    "pw-input", "pw-salt", "pw-hash", "pw-verify", "pw-record", "pw-status",
    "sig-secret", "sig-method", "sig-path", "sig-body", "sig-sign", "sig-output", "sig-status",
  ];
  const ce = {};
  for (const id of ids) ce[id] = new CryptoEl("div");
  const cdoc = { getElementById: (id) => ce[id] || null, createElement: (tag) => new CryptoEl(tag) };
  const cbytes = readFileSync(join(root, "docs", "demos", "crypto.wasm"));
  const cdirect = Velith.instantiate(cbytes, () => {}, { document: null });
  const strPtr = (text) => cdirect.writeString(text);
  const sig = cdirect.readString(cdirect.call("sign_request", strPtr("demo-api-secret"), strPtr("POST"), strPtr("/v1/todos"), strPtr('{"title":"Ship v0.35"}')));
  check(sig, "918e7325e23a9f0f4c8bca48cb45c84b99fdea28d8b4365d60ac46c11a818449", "crypto Wasm sign_request matches the recorded API signature");
  const header = cdirect.readString(cdirect.call("signature_header", strPtr("demo-api-secret"), strPtr("POST"), strPtr("/v1/todos"), strPtr('{"title":"Ship v0.35"}')));
  check(header, "X-Velith-Signature: sha256=918e7325e23a9f0f4c8bca48cb45c84b99fdea28d8b4365d60ac46c11a818449", "crypto Wasm signature_header has the sha256 prefix");
  const capp = Velith.instantiate(cbytes, () => {}, { document: cdoc });
  assert.ok(capp.has("main"), "crypto: no main export");
  capp.run("main");
  check(ce["pw-record"].textContent, "velith-pbkdf2-sha256$2000$00112233445566778899aabbccddeeff$3c7c8bfad364bdb51e404d0ff2fe753d9762a271e868c9371d9b2718ca3280bd", "crypto demo stores the 2000-iteration PBKDF2-HMAC-SHA256 record");
  check(ce["pw-status"].textContent, "Match: password verified in constant time.", "crypto demo verifies the seeded password");
  check(ce["sig-output"].textContent, "X-Velith-Signature: sha256=918e7325e23a9f0f4c8bca48cb45c84b99fdea28d8b4365d60ac46c11a818449", "crypto demo signs the seeded API request");
  check(ce["sig-status"].textContent, "Signed over: POST\n/v1/todos\n{\"title\":\"Ship v0.35\"}", "crypto demo shows the canonical method, path and body");
  ce["pw-input"].value = "wrong password";
  ce["pw-verify"].dispatch("click");
  check(ce["pw-status"].textContent, "No match: wrong password or changed stored record.", "crypto demo rejects a wrong password");
  ce["pw-salt"].value = "xyz";
  ce["pw-hash"].dispatch("click");
  check(ce["pw-status"].textContent, "Salt must be an even-length hex string.", "crypto demo explains a bad salt");
  const cryptoHtml = readFileSync(join(root, "docs", "crypto.html"), "utf8");
  for (const needle of [
    "stdlib/crypto.vel", "demos/crypto.wasm", "pw-record", "sig-output", "not encryption", "not</strong> password-grade",
    "HTTPS in std/http since v0.41.0", "stdlib/ca-bundle.pem", "No ChaCha20-Poly1305", "X.509 parsing and chain verification live in std/x509", "Public-key signatures live in std/sig",
    "RFC 7748", "RFC 5869", "RFC 7914", "SP 800-38D", "TLS 1.3", "X25519", "AES-128-GCM", "AES-256-GCM",
    "HKDF-SHA256", "PBKDF2-HMAC-SHA256", "velith-pbkdf2-sha256$2000$", "legacy",
    "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855",
    "b0344c61d8db38535ca8afceaf0bf12b881dc200c9833da726e9376c2e32cff7", "Zm9vYmFy",
    "8520f0098930a754748b7ddcb43ef75a0dbf3a0d26381af4eba4a98eaa9b4e6a",
    "4a5d9d5ba4ce2de1728e3bf480350f25e07e21c947d19e3376f09b3c1e161742",
    "58e2fccefa7e3061367f1d57a4e7455a", "b094dac5d93471bdec1a502270e3cc6c",
    "077709362c2e32df0ddc3f0dc47bba6390b6c73bb50f9c3122ec844ad7c2b3e5",
    "55ac046e56e3089fec1691c22544b605f94185216dde0465e68b9d57c20dacbc49ca9cccf179b645991664b39d77ef317c71b845b1e30bd509112041d3a19783",
  ]) {
    assert.ok(cryptoHtml.includes(needle), `crypto.html contains ${needle}`);
    checks++;
  }
  assert.ok(cryptoHtml.includes(`href="tls.html"`), "crypto.html links the TLS 1.3 page"); checks++;
  assert.ok(cryptoHtml.includes(`href="signatures.html"`), "crypto.html links the signatures page"); checks++;
  assert.ok(readFileSync(join(root, "docs", "index.html"), "utf8").includes(`href="tls.html"`), "index rail links tls.html"); checks++;
  assert.ok(readFileSync(join(root, "docs", "index.html"), "utf8").includes(`href="signatures.html"`), "index rail links signatures.html"); checks++;
  assert.ok(readFileSync(join(root, "docs", "index.html"), "utf8").includes(`href="https.html"`), "index rail links https.html"); checks++;
  const httpsHtml = readFileSync(join(root, "docs", "https.html"), "utf8");
  for (const needle of [
    "stdlib/ca-bundle.pem", "scripts/update_ca_bundle.mjs", "curl.se/ca/cacert.pem", "VELITH_CA_BUNDLE",
    "https_get", "https_get_default", "--pin-spki", "Example Domain", "api.github.com", "expired.badssl.com",
    "wrong.host.badssl.com", "self-signed.badssl.com", "untrusted-root.badssl.com", "tls-v1-2.badssl.com",
    "no HTTP/2", "no P-384/P-521", "no revocation", "no IPv6 host names", "no proxy support", "no cookie jar",
    "https://github.com/opencodepers/velith/blob/main/examples/https-get/transcript.txt", `href="tls.html"`, `href="index.html"`,
  ]) {
    assert.ok(httpsHtml.includes(needle), `https.html contains ${needle}`);
    checks++;
  }
  const tlsHtml = readFileSync(join(root, "docs", "tls.html"), "utf8");
  for (const needle of [
    "stdlib/tls.vel", "scripts/test_tls.mjs", "RFC 8448", "181", "message_hash", "fsm-step", "17030302a2",
    "tls13 ", "P-256", "HTTPS in std/http with live public tests", "KeyUpdate", "close_notify", "record authentication failed",
    "CertificateVerify input (v0.39.0)", "signatures.html", "X.509 certificates (v0.39.0", "std/x509", "313",
    "std/tls_client", "stdlib/tls_client.vel", "scripts/test_tls_client.mjs", "test:tlsclient", "252", "0x1301", "0x001d",
    "rsa_pss_rsae_sha256", "ecdsa_secp256r1_sha256", "ed25519", "velith tls 1.3 interop ok", "tampered Certificate",
    "HelloRetryRequest requested unsupported group", "E0401", "not a general-purpose TLS client", "examples/tls-client/transcript.txt",
  ]) {
    assert.ok(tlsHtml.includes(needle), `tls.html contains ${needle}`);
    checks++;
  }
  const sigHtml = readFileSync(join(root, "docs", "signatures.html"), "utf8");
  for (const needle of [
    "stdlib/sig.vel", "scripts/test_sig.mjs", "RFC 8448", "249", "Ed25519", "ECDSA", "RSA-PSS", "PKCS#1",
    "0x0403", "0x0807", "0x0804", "0x0809", "0x0401", "What a signature proves", "MAC cannot replace",
    "Certificate parsing lives in std/x509", "Trust store exists only in std/x509", "not safe to connect", "69 ms", "155 ms", "1024", "std/x509", "313",
  ]) {
    assert.ok(sigHtml.includes(needle), `signatures.html contains ${needle}`);
    checks++;
  }
  assert.ok(sigHtml.includes(`href="tls.html"`), "signatures.html links the TLS page"); checks++;
  assert.ok(sigHtml.includes(`href="crypto.html"`), "signatures.html links the crypto page"); checks++;
}

// loader helpers
{
  const html = Velith.highlightVelith('fn calc(a: Float) -> String {\n    return "x" // note\n}');
  assert.ok(html.includes('class="c-kw"'), "highlighter marks keywords");
  assert.ok(html.includes('class="c-fn"'), "highlighter marks function names");
  assert.ok(html.includes('class="c-str"'), "highlighter marks strings");
  assert.ok(html.includes('class="c-cm"'), "highlighter marks comments");
  checks += 4;
  check(typeof Velith.boot, "function", "loader exposes boot");
}

// Web DOM module + interactive tasks app (v0.7).
{
  class FakeElement {
    constructor(tag) {
      this.tagName = tag;
      this.textContent = "";
      this.value = "";
      this.attrs = new Map();
      this.children = [];
      this.firstChild = null;
      this.listeners = new Map();
    }
    setAttribute(name, value) { this.attrs.set(name, String(value)); }
    getAttribute(name) { return this.attrs.has(name) ? this.attrs.get(name) : null; }
    appendChild(child) {
      this.children.push(child);
      this.firstChild = this.children[0] || null;
      return child;
    }
    removeChild(child) {
      const i = this.children.indexOf(child);
      if (i >= 0) this.children.splice(i, 1);
      this.firstChild = this.children[0] || null;
      return child;
    }
    addEventListener(name, fn) { this.listeners.set(name, fn); }
    dispatch(name) {
      const fn = this.listeners.get(name);
      if (fn) fn({ currentTarget: this, target: this });
    }
  }
  const elements = {
    "task-input": new FakeElement("input"),
    "add-task": new FakeElement("button"),
    "clear-tasks": new FakeElement("button"),
    "task-list": new FakeElement("ul"),
    "task-count": new FakeElement("span"),
  };
  const doc = {
    getElementById: (id) => elements[id] || null,
    createElement: (tag) => new FakeElement(tag),
  };
  const bytes = readFileSync(join(root, "docs", "demos", "tasks.wasm"));
  const loader = readFileSync(join(root, "docs", "velith.js"), "utf8");
  const logs = [];
  const errors = [];
  const oldError = console.error;
  console.error = (...args) => errors.push(args.join(" "));
  let app;
  try {
    app = Velith.instantiate(bytes, (line) => logs.push(line), { document: doc });
    assert.ok(app.has("main"), "tasks: no main export");
    app.run("main");
    check(elements["task-list"].children.length, 3, "tasks app renders 3 seed tasks");
    check(elements["task-list"].children[0].children[1].textContent, "Try the playground", "tasks app renders seed text");
    check(elements["task-list"].children[0].children[0].textContent, "done", "tasks app uses match for done status");
    check(elements["task-list"].children[1].children[0].textContent, "open", "tasks app uses match for open status");
    check(elements["task-count"].textContent, "3 sample tasks ready.", "tasks app sets the count line");

    // click a row toggle: the Wasm handler receives its Node target
    elements["task-list"].children[1].children[0].dispatch("click");
    check(elements["task-list"].children[1].children[0].textContent, "done", "tasks app toggles open to done");
    check(elements["task-list"].children[1].children[0].getAttribute("data-status"), "done", "tasks app updates data-status");
    check(elements["task-count"].textContent, "Task is now done.", "tasks app updates the count line on toggle");
    elements["task-list"].children[1].children[0].dispatch("click");
    check(elements["task-list"].children[1].children[0].textContent, "open", "tasks app toggles done back to open");

    // type into the input and add a task
    elements["task-input"].value = "Ship v0.7.0 ✓";
    elements["add-task"].dispatch("click");
    check(elements["task-list"].children.length, 4, "tasks app adds a row from the input value");
    check(elements["task-list"].children[3].children[1].textContent, "Ship v0.7.0 ✓", "tasks app copies UTF-8 input text");
    check(elements["task-input"].value, "", "tasks app clears the input after add");
    check(elements["task-count"].textContent, "Added: Ship v0.7.0 ✓", "tasks app confirms the added task");

    // an empty input does not add a row
    elements["add-task"].dispatch("click");
    check(elements["task-list"].children.length, 4, "tasks app ignores an empty input");
    check(elements["task-count"].textContent, "Type a task, then press Add task.", "tasks app shows a plain hint for empty input");

    // Clear list removes every child
    elements["clear-tasks"].dispatch("click");
    check(elements["task-list"].children.length, 0, "tasks app clears the list");
    check(elements["task-count"].textContent, "List cleared. Add a task to start again.", "tasks app confirms clear");
    check(logs.length, 0, "tasks app prints nothing extra");
    check(errors.length, 0, "tasks app logs no console errors");
  } finally {
    console.error = oldError;
  }
  assert.ok(loader.includes("web_by_id") && loader.includes("web_on") && loader.includes("web_get_value"), "loader has the web DOM glue");
  checks++;
  assert.ok(loader.includes("handleFor") && loader.includes("nodeFor"), "loader maps i64 handles to elements");
  checks++;
  assert.ok(existsSync(join(root, "docs", "demos", "tasks.vel")), "docs/demos/tasks.vel exists");
  checks++;

  // Budget app (v0.14): expenses persist in browser storage, reset clears them.
  {
    function makeBudgetPage() {
      const ids = [
        "add-expense", "reset-expenses", "expense-label", "expense-amount", "expense-category", "expense-list",
        "budget-status", "budget-total", "budget-count", "expense-empty",
        "total-food", "total-home", "total-travel", "total-other",
        "filter-all", "filter-food", "filter-home", "filter-travel", "filter-other",
      ];
      const be = {};
      for (const id of ids) be[id] = new FakeElement(id === "expense-category" ? "select" : "div");
      be["expense-amount"].value = "";
      be["expense-label"].value = "";
      be["expense-category"].value = "Food";
      for (const [cat, id] of [["All", "filter-all"], ["Food", "filter-food"], ["Home", "filter-home"], ["Travel", "filter-travel"], ["Other", "filter-other"]]) {
        be[id].setAttribute("data-filter", cat);
      }
      const bdoc = {
        getElementById: (id) => be[id] || null,
        createElement: (tag) => new FakeElement(tag),
      };
      return { be, bdoc };
    }
    function makeFakeStorage() {
      const map = new Map();
      return {
        map,
        failQuota: false,
        getItem(k) { return map.has(k) ? map.get(k) : null; },
        setItem(k, v) {
          if (this.failQuota) {
            const err = new Error("quota");
            err.name = "QuotaExceededError";
            throw err;
          }
          map.set(k, String(v));
        },
        removeItem(k) { map.delete(k); },
        clear() { map.clear(); },
      };
    }
    const bbytes = readFileSync(join(root, "docs", "demos", "budget.wasm"));
    const store = makeFakeStorage();
    const KEY = "velith-budget-expenses-v1";
    let { be, bdoc } = makeBudgetPage();
    let bapp = Velith.instantiate(bbytes, () => {}, { document: bdoc, storage: store });
    assert.ok(bapp.has("main"), "budget: no main export");
    bapp.run("main");
    check(be["expense-list"].children.length, 0, "budget starts empty on first visit");
    check(be["budget-total"].textContent, "$0.00", "budget total starts at $0.00");
    check(be["budget-count"].textContent, "No expenses yet", "budget count starts empty");
    check(be["expense-empty"].textContent, "No expenses yet. Add one above.", "budget shows the empty state");
    check(be["budget-status"].textContent, "No saved expenses yet. Add one above.", "budget explains the empty first visit");

    // Invalid amount gives an error state and keeps the list unchanged.
    be["expense-label"].value = "Snack";
    be["expense-amount"].value = "12,50";
    be["expense-category"].value = "Other";
    be["add-expense"].dispatch("click");
    check(be["expense-list"].children.length, 0, "budget ignores an invalid amount");
    check(be["expense-amount"].getAttribute("aria-invalid"), "true", "budget marks the invalid input");
    check(be["budget-status"].textContent, "Enter an amount like 12.50.", "budget gives a plain amount hint");

    // Add five expenses; each add saves the JSON list in browser storage.
    for (const [label, amount, category] of [
      ["Coffee", "4.50", "Food"],
      ["Groceries", "62.30", "Food"],
      ["Rent", "24.99", "Home"],
      ["Train", "32.00", "Travel"],
      ["Snack", "10.00", "Other"],
    ]) {
      be["expense-label"].value = label;
      be["expense-amount"].value = amount;
      be["expense-category"].value = category;
      be["add-expense"].dispatch("click");
    }
    check(be["expense-list"].children.length, 5, "budget adds five expenses");
    check(be["expense-list"].children[0].children[0].textContent, "Coffee", "budget row label");
    check(be["expense-list"].children[0].children[1].textContent, "Food", "budget row category tag");
    check(be["expense-list"].children[0].children[2].textContent, "$4.50", "budget row amount is formatted");
    check(be["budget-total"].textContent, "$133.79", "budget total after adds");
    check(be["budget-count"].textContent, "5 expenses saved in browser storage", "budget count line");
    check(be["total-food"].textContent, "$66.80", "budget food total");
    check(be["total-home"].textContent, "$24.99", "budget home total");
    check(be["total-travel"].textContent, "$32.00", "budget travel total");
    check(be["total-other"].textContent, "$10.00", "budget other total");
    check(be["filter-all"].getAttribute("aria-current"), "true", "budget starts on All filter");
    check(be["budget-status"].textContent, "Added Snack: $10.00.", "budget confirms the added expense");
    check(be["expense-amount"].value, "", "budget clears the amount input");
    assert.ok(store.map.has(KEY), "budget saves expenses under the storage key");
    checks++;
    const saved = JSON.parse(store.map.get(KEY));
    check(Array.isArray(saved) && saved.length, 5, "budget stores a JSON array of five expenses");
    check(saved[0].label, "Coffee", "budget stored label");
    check(saved[0].amount, 4.5, "budget stored amount");
    check(saved[0].category, "Food", "budget stored category");

    // Filter by Food through the rail.
    be["filter-food"].dispatch("click");
    check(be["expense-list"].children.length, 2, "budget filters to Food");
    check(be["expense-list"].children[0].children[0].textContent, "Coffee", "budget filtered row 1");
    check(be["expense-list"].children[1].children[0].textContent, "Groceries", "budget filtered row 2");
    check(be["budget-count"].textContent, "2 of 5 expenses shown", "budget filter count line");
    check(be["filter-food"].getAttribute("aria-current"), "true", "budget marks the active filter");
    check(be["filter-all"].getAttribute("aria-current"), "false", "budget clears the old filter mark");
    check(be["budget-status"].textContent, "Filter: Food.", "budget confirms the filter change");

    // Filter to Other and delete the only row by clicking its delete target.
    be["filter-other"].dispatch("click");
    check(be["expense-list"].children.length, 1, "budget filters to Other");
    const otherDel = be["expense-list"].children[0].children[3];
    check(otherDel.getAttribute("data-index"), "4", "budget delete button carries the expense index");
    be["expense-list"].listeners.get("click")({ currentTarget: be["expense-list"], target: otherDel });
    check(be["expense-list"].children.length, 0, "budget deletes the expense through the list listener");
    check(be["expense-empty"].textContent, "No expenses in Other yet.", "budget shows the empty filter state");
    check(be["budget-status"].textContent, "Deleted Snack: $10.00.", "budget confirms the delete");
    check(be["budget-total"].textContent, "$123.79", "budget total drops after delete");
    check(be["total-other"].textContent, "$0.00", "budget other total returns to zero");
    check(JSON.parse(store.map.get(KEY)).length, 4, "budget saves four expenses after delete");

    // Back to All and delete the first row.
    be["filter-all"].dispatch("click");
    check(be["expense-list"].children.length, 4, "budget shows all rows again");
    const firstDel = be["expense-list"].children[0].children[3];
    be["expense-list"].listeners.get("click")({ currentTarget: be["expense-list"], target: firstDel });
    check(be["expense-list"].children.length, 3, "budget deletes a row in All view");
    check(be["expense-list"].children[0].children[0].textContent, "Groceries", "budget remaining rows shift up");
    check(be["budget-total"].textContent, "$119.29", "budget total after deleting Coffee");
    check(be["budget-count"].textContent, "3 expenses saved in browser storage", "budget count after delete");
    check(be["budget-status"].textContent, "Deleted Coffee: $4.50.", "budget delete message names the row");

    // Unknown target data-index is ignored safely.
    const stray = new FakeElement("button");
    be["expense-list"].listeners.get("click")({ currentTarget: be["expense-list"], target: stray });
    check(be["expense-list"].children.length, 3, "budget ignores a click with no data-index");

    // A second instance loads the saved expenses from the same storage.
    ({ be, bdoc } = makeBudgetPage());
    bapp = Velith.instantiate(bbytes, () => {}, { document: bdoc, storage: store });
    bapp.run("main");
    check(be["expense-list"].children.length, 3, "budget loads saved expenses on start");
    check(be["expense-list"].children[0].children[0].textContent, "Groceries", "budget loaded row label");
    check(be["expense-list"].children[0].children[2].textContent, "$62.30", "budget loaded row amount");
    check(be["budget-total"].textContent, "$119.29", "budget loaded total");
    check(be["budget-count"].textContent, "3 expenses saved in browser storage", "budget loaded count");
    check(be["budget-status"].textContent, "Loaded 3 saved expenses.", "budget confirms loaded expenses");

    // Reset clears the list and removes the storage key; the empty state returns.
    be["reset-expenses"].dispatch("click");
    check(be["expense-list"].children.length, 0, "budget reset clears the list");
    check(be["budget-total"].textContent, "$0.00", "budget reset clears the total");
    check(be["budget-count"].textContent, "No expenses yet", "budget reset clears the count line");
    check(be["expense-empty"].textContent, "No expenses yet. Add one above.", "budget reset shows the empty state");
    check(be["budget-status"].textContent, "Reset: all expenses removed.", "budget reset confirms the action");
    check(be["filter-all"].getAttribute("aria-current"), "true", "budget reset returns to All filter");
    check(store.map.has(KEY), false, "budget reset removes the storage key");

    // A full storage shows a clear save error and keeps the row in memory.
    store.failQuota = true;
    be["expense-label"].value = "Tea";
    be["expense-amount"].value = "3.00";
    be["expense-category"].value = "Food";
    be["add-expense"].dispatch("click");
    check(be["expense-list"].children.length, 1, "budget keeps the row in memory when storage is full");
    check(be["budget-status"].textContent, "Not saved: storage is full.", "budget shows the storage full error");
    store.failQuota = false;

    // Unavailable storage shows a clear note on start and no crash.
    ({ be, bdoc } = makeBudgetPage());
    bapp = Velith.instantiate(bbytes, () => {}, { document: bdoc, storage: null });
    bapp.run("main");
    check(be["expense-list"].children.length, 0, "budget starts empty without storage");
    check(be["budget-status"].textContent, "Browser storage is not available. Changes will not be saved.", "budget notes unavailable storage");
  }

  // Word frequency demo (v0.16): Map and Set counting in Wasm, plus the page.
  {
    const { program, lines } = load("wordfreq");
    check(lines.length, 1, "wordfreq main prints one report");
    assert.ok(lines[0].startsWith("Words: 23\nUnique: 14\nRepeated: 5"), "wordfreq main report totals");
    checks++;
    assert.ok(lines[0].includes("1. fox - 4") && lines[0].includes("2. the - 4"), "wordfreq main ranking is stable");
    checks++;
    const analyze = (text) => program.readString(program.call("analyze", program.writeString(text)));
    check(
      analyze("One fish, two fish. Red fish, blue fish!"),
      "Words: 8\nUnique: 5\nRepeated: 1\n\nMost common:\n1. fish - 4\n2. blue - 1\n3. one - 1\n4. red - 1\n5. two - 1",
      "wordfreq analyze counts words with Map and Set",
    );
    check(analyze("   "), "Type some words first.", "wordfreq handles empty text");
    const wordfreqHtml = readFileSync(join(root, "docs", "wordfreq.html"), "utf8");
    for (const needle of [
      "wordfreq.wasm", "wordfreq-text", "wordfreq-run", "wordfreq-reset", "wordfreq-output",
      "wordfreq.vel source", "style.css", "velith.js", "Velith.initTheme()", "theme.js",
      "M5.6 4.5h6.6L16 15.1", 'href="index.html"', 'href="playground.html"', 'href="budget.html"',
      "Map&lt;String, Int&gt;", "Set&lt;String&gt;",
    ]) {
      assert.ok(wordfreqHtml.includes(needle), `wordfreq.html contains ${needle}`);
      checks++;
    }
    const wordCss = readFileSync(join(root, "docs", "style.css"), "utf8");
    for (const needle of [".wordfreq-input", ".wordfreq-output", ".wordfreq-actions"]) {
      assert.ok(wordCss.includes(needle), `wordfreq styles include ${needle}`);
      checks++;
    }
    assert.ok(readFileSync(join(root, "docs", "index.html"), "utf8").includes('href="wordfreq.html"'), "index links the word frequency page");
    checks++;
    assert.ok(readFileSync(join(root, "docs", "playground.html"), "utf8").includes('href="wordfreq.html"'), "playground links the word frequency page");
    checks++;
    const wordSource = readFileSync(join(root, "demos", "wordfreq.vel"), "utf8");
    assert.ok(wordSource.includes("Map<String, Int>") && wordSource.includes("Set<String>"), "wordfreq.vel uses Map and Set");
    checks++;
    const budgetSource = readFileSync(join(root, "demos", "budget.vel"), "utf8");
    assert.ok(budgetSource.includes("Map<String, Float>") && budgetSource.includes("totals.get_or("), "budget.vel totals categories with a Map");
    checks++;
    const todoSource = readFileSync(join(root, "examples", "todo", "src", "main.vel"), "utf8");
    assert.ok(todoSource.includes("Map<Int, Int>") && todoSource.includes("ids.get(id)"), "todo looks up ids with a Map");
    checks++;
  }

  // Live weather page (v0.14): fetch, loading, stale answers, errors and retry.
  {
    const ids = [
      "city-berlin", "city-tokyo", "city-new-york", "weather-retry",
      "weather-panel", "weather-city", "weather-temp", "weather-humidity", "weather-wind",
      "weather-error", "weather-status",
    ];
    const we = {};
    for (const id of ids) we[id] = new FakeElement("div");
    we["city-berlin"].setAttribute("data-city", "Berlin");
    we["city-tokyo"].setAttribute("data-city", "Tokyo");
    we["city-new-york"].setAttribute("data-city", "New York");
    const wdoc = {
      getElementById: (id) => we[id] || null,
      createElement: (tag) => new FakeElement(tag),
    };
    const pending = [];
    const fakeFetch = (url, init) => new Promise((resolve, reject) => {
      pending.push({ url, init, resolve, reject });
    });
    const settle = () => new Promise((resolve) => setTimeout(resolve, 0));
    const weatherBytes = readFileSync(join(root, "docs", "demos", "weather.wasm"));
    const wapp = Velith.instantiate(weatherBytes, () => {}, { document: wdoc, fetch: fakeFetch });
    assert.ok(wapp.has("main"), "weather: no main export");
    wapp.run("main");
    check(pending.length, 1, "weather starts one fetch for Berlin");
    assert.ok(pending[0].url.includes("latitude=52.52") && pending[0].url.includes("longitude=13.41"), "weather Berlin URL uses Berlin coordinates");
    checks++;
    assert.ok(pending[0].url.startsWith("https://api.open-meteo.com/v1/forecast?"), "weather calls the Open-Meteo public API");
    checks++;
    check(we["weather-panel"].getAttribute("data-state"), "loading", "weather starts in loading state");
    check(we["weather-city"].textContent, "Berlin", "weather shows the loading city");
    check(we["weather-temp"].textContent, "...", "weather shows loading placeholders");
    check(we["weather-status"].textContent, "Loading Berlin...", "weather status says loading");
    check(we["city-berlin"].getAttribute("aria-current"), "true", "weather marks Berlin in the rail");

    const openMeteo = (temp, humidity, wind, time) => JSON.stringify({
      current: { time, temperature_2m: temp, relative_humidity_2m: humidity, wind_speed_10m: wind },
    });
    pending[0].resolve({ status: 200, text: async () => openMeteo(5.6, 93, 6.0, "2026-12-21T23:30") });
    await settle();
    check(we["weather-panel"].getAttribute("data-state"), "ready", "weather reaches the ready state");
    check(we["weather-temp"].textContent, "5.6 °C", "weather shows temperature from JSON");
    check(we["weather-humidity"].textContent, "93 %", "weather shows humidity from JSON");
    check(we["weather-wind"].textContent, "6 km/h", "weather shows wind from JSON");
    check(we["weather-error"].textContent, "", "weather clears the error after success");
    check(we["weather-status"].textContent, "Updated Berlin at 2026-12-21T23:30.", "weather status names the update time");

    // Pick Tokyo, then Berlin again before Tokyo answers: the late Tokyo answer is ignored.
    we["city-tokyo"].dispatch("click");
    check(pending.length, 2, "weather fetches Tokyo when the city is chosen");
    assert.ok(pending[1].url.includes("latitude=35.68") && pending[1].url.includes("longitude=139.69"), "weather Tokyo URL uses Tokyo coordinates");
    checks++;
    check(we["city-tokyo"].getAttribute("aria-current"), "true", "weather marks Tokyo in the rail");
    check(we["city-berlin"].getAttribute("aria-current"), "false", "weather clears the old city mark");
    we["city-berlin"].dispatch("click");
    check(pending.length, 3, "weather starts a new Berlin fetch");
    pending[1].resolve({ status: 200, text: async () => openMeteo(12.0, 50, 3.0, "2026-12-21T23:30") });
    await settle();
    check(we["weather-city"].textContent, "Berlin", "weather ignores a late Tokyo answer");
    check(we["weather-temp"].textContent, "...", "weather stays loading after a stale answer");

    // Network error path.
    pending[2].reject(new Error("offline"));
    await settle();
    check(we["weather-panel"].getAttribute("data-state"), "error", "weather shows the error state");
    check(we["weather-error"].textContent, "Could not load Berlin: fetch failed: offline. Press Retry to try again.", "weather shows a clear network error");
    check(we["weather-status"].textContent, "Request failed. Press Retry to try again.", "weather status explains the failure");
    check(we["weather-temp"].textContent, "—", "weather clears stale values on error");

    // Retry with an HTTP error status.
    we["weather-retry"].dispatch("click");
    check(pending.length, 4, "weather retry sends a new request");
    assert.ok(pending[3].url.includes("latitude=52.52"), "weather retry uses the current city");
    checks++;
    pending[3].resolve({ status: 500, text: async () => "server error" });
    await settle();
    check(we["weather-panel"].getAttribute("data-state"), "error", "weather shows an error for HTTP 500");
    check(we["weather-error"].textContent, "Could not load Berlin: HTTP 500: server error. Press Retry to try again.", "weather reports the HTTP status");

    // Retry succeeds.
    we["weather-retry"].dispatch("click");
    check(pending.length, 5, "weather retry sends another request");
    pending[4].resolve({ status: 200, text: async () => openMeteo(7.2, 81, 11.5, "2026-12-21T23:45") });
    await settle();
    check(we["weather-panel"].getAttribute("data-state"), "ready", "weather recovers after retry");
    check(we["weather-temp"].textContent, "7.2 °C", "weather shows the retried temperature");
    check(we["weather-humidity"].textContent, "81 %", "weather shows the retried humidity");
    check(we["weather-wind"].textContent, "11.5 km/h", "weather shows the retried wind");
    check(we["weather-error"].textContent, "", "weather clears the error after retry");
    check(we["weather-status"].textContent, "Updated Berlin at 2026-12-21T23:45.", "weather status updates after retry");

    // Weather page structure and links.
    const weatherHtml = readFileSync(join(root, "docs", "weather.html"), "utf8");
    for (const needle of [
      "id=\"weather-retry\"", "id=\"weather-panel\"", "id=\"weather-city\"", "id=\"weather-temp\"",
      "id=\"weather-humidity\"", "id=\"weather-wind\"", "id=\"weather-error\"", "id=\"weather-status\"",
      "id=\"city-berlin\"", "id=\"city-tokyo\"", "id=\"city-new-york\"",
      "class=\"rail\"", "demos/weather.wasm", "weather.vel source", "style.css", "velith.js",
      "Velith.initTheme()", "theme.js", "Velith.instantiate(bytes, null, { document: document })",
      "M5.6 4.5h6.6L16 15.1", "href=\"index.html\"", "href=\"budget.html\"", "Open-Meteo",
    ]) {
      assert.ok(weatherHtml.includes(needle), `weather.html contains ${needle}`);
      checks++;
    }
    const styleCss = readFileSync(join(root, "docs", "style.css"), "utf8");
    for (const needle of [".weather-panel", ".weather-grid", ".weather-error", ".weather-metric"]) {
      assert.ok(styleCss.includes(needle), `weather styles contain ${needle}`);
      checks++;
    }
    assert.ok(loader.includes("web_storage_set") && loader.includes("web_storage_get") && loader.includes("web_storage_clear"), "loader has browser storage glue");
    checks++;
    assert.ok(loader.includes("web_fetch") && loader.includes("__vel_call_closure2is") && loader.includes("__vel_call_closure1s"), "loader has fetch callback glue");
    checks++;
    assert.ok(loader.includes("web_set_timeout") && loader.includes("web_set_interval") && loader.includes("web_clear_interval"), "loader has timer glue");
    checks++;
    const idxHtml2 = readFileSync(join(root, "docs", "index.html"), "utf8");
    assert.ok(idxHtml2.includes('href="weather.html"'), "index links the weather page");
    checks++;
    const budgetHtml2 = readFileSync(join(root, "docs", "budget.html"), "utf8");
    assert.ok(budgetHtml2.includes('href="weather.html"'), "budget page links the weather page");
    checks++;
  }

    // Budget page structure and links.
    const budgetHtml = readFileSync(join(root, "docs", "budget.html"), "utf8");
    for (const needle of [
      "id=\"expense-label\"", "id=\"expense-amount\"", "id=\"expense-category\"", "id=\"add-expense\"",
      "id=\"expense-list\"", "id=\"budget-total\"", "id=\"budget-count\"", "id=\"expense-empty\"",
      "id=\"filter-all\"", "id=\"filter-food\"", "id=\"filter-home\"", "id=\"filter-travel\"", "id=\"filter-other\"",
      "id=\"reset-expenses\"", "class=\"rail\"", "demos/budget.wasm", "budget.vel source", "style.css", "velith.js",
      "Velith.initTheme()", "theme.js", "Velith.instantiate(bytes, null, { document: document })",
      "M5.6 4.5h6.6L16 15.1", "href=\"index.html\"", "href=\"app.html\"",
    ]) {
      assert.ok(budgetHtml.includes(needle), `budget.html contains ${needle}`);
      checks++;
    }
    const budgetCss = readFileSync(join(root, "docs", "style.css"), "utf8");
    for (const needle of [".budget-fields", ".expense-list", ".expense-row", ".expense-list::-webkit-scrollbar", "--accent"]) {
      assert.ok(budgetCss.includes(needle), `budget styles contain ${needle}`);
      checks++;
    }
    assert.ok(budgetCss.includes(".expense-list{") && budgetCss.includes("overflow-y:auto"), "budget list scrolls with custom scrollbars");
    checks++;
    const idxHtml = readFileSync(join(root, "docs", "index.html"), "utf8");
    assert.ok(idxHtml.includes('href="budget.html"'), "index links the budget app");
    checks++;
    const taskHtml = readFileSync(join(root, "docs", "app.html"), "utf8");
    assert.ok(taskHtml.includes('href="budget.html"'), "tasks app links the budget app");
    checks++;
    assert.ok(loader.includes("web_on_closure") && loader.includes("__vel_drop_closure") && loader.includes("__vel_call_closure1"), "loader has closure handler glue");
    checks++;

  // App page
  const appHtml = readFileSync(join(root, "docs", "app.html"), "utf8");
  for (const needle of [
    "id=\"task-input\"",
    "id=\"task-list\"",
    "id=\"add-task\"",
    "id=\"clear-tasks\"",
    "id=\"task-count\"",
    "demos/tasks.wasm",
    "velith.js",
    "style.css",
    "Velith.initTheme()",
    "theme.js",
    "tasks.vel source",
    "M5.6 4.5h6.6L16 15.1",
  ]) {
    assert.ok(appHtml.includes(needle), `app.html contains ${needle}`);
    checks++;
  }
  assert.ok(appHtml.includes("Velith.instantiate(bytes, null, { document: document })"), "app page passes the real document to the loader");
  checks++;
  assert.ok(indexHasLink(appHtml, "style.css"), "app page uses the same stylesheet");
  checks++;
  function indexHasLink(html, href) { return html.includes(`href="${href}"`) || html.includes(`src="${href}"`); }
}

// Money app (v0.32): loan formula, decimal-safe formatting, savings table and storage.
{
  class MoneyEl {
    constructor(tag) {
      this.tagName = tag;
      this.textContent = "";
      this.value = "";
      this.attrs = new Map();
      this.children = [];
      this.firstChild = null;
      this.listeners = new Map();
    }
    setAttribute(name, value) { this.attrs.set(name, String(value)); }
    getAttribute(name) { return this.attrs.has(name) ? this.attrs.get(name) : null; }
    appendChild(child) {
      this.children.push(child);
      this.firstChild = this.children[0] || null;
      return child;
    }
    removeChild(child) {
      const i = this.children.indexOf(child);
      if (i >= 0) this.children.splice(i, 1);
      this.firstChild = this.children[0] || null;
      return child;
    }
    addEventListener(name, fn) { this.listeners.set(name, fn); }
    dispatch(name, extra) {
      const fn = this.listeners.get(name);
      if (fn) fn(Object.assign({ currentTarget: this, target: this }, extra || {}));
    }
  }
  const moneyIds = [
    "loan-principal", "loan-rate", "loan-years", "savings-start", "savings-monthly",
    "savings-rate", "savings-months", "loan-calc", "savings-calc", "money-reset",
    "loan-payment", "loan-total", "loan-interest", "loan-detail", "savings-final",
    "savings-contributed", "savings-interest", "savings-rows", "money-status", "money-clock",
  ];
  function makeMoneyPage() {
    const me = {};
    for (const id of moneyIds) me[id] = new MoneyEl(id === "savings-rows" ? "tbody" : "div");
    const mdoc = {
      getElementById: (id) => me[id] || null,
      createElement: (tag) => new MoneyEl(tag),
    };
    return { me, mdoc };
  }
  const mstore = new Map();
  const storage = {
    get length() { return mstore.size; },
    key(i) { return [...mstore.keys()][i] ?? null; },
    getItem(k) { return mstore.has(k) ? mstore.get(k) : null; },
    setItem(k, v) { mstore.set(k, String(v)); },
    removeItem(k) { mstore.delete(k); },
    clear() { mstore.clear(); },
  };
  const mbytes = readFileSync(join(root, "docs", "demos", "money.wasm"));
  const direct = Velith.instantiate(mbytes, () => {}, { document: null, storage: null });
  assert.ok(Math.abs(Number(direct.call("monthly_payment", 250000, 6.5, 360n)) - 1580.17) < 0.001, "money monthly_payment matches the annuity formula");
  checks++;
  check(Number(direct.call("monthly_payment", 1200, 0, 12n)), 100, "money monthly_payment handles a zero rate");
  assert.ok(Math.abs(Number(direct.call("savings_balance", 5000, 400, 5, 12n)) - 10167.35168605505) < 0.001, "money savings_balance compounds monthly");
  checks++;
  check(Number(direct.call("savings_balance", 0, 100, 0, 10n)), 1000, "money savings_balance handles a zero rate");

  let { me, mdoc } = makeMoneyPage();
  let mapp = Velith.instantiate(mbytes, () => {}, { document: mdoc, storage });
  assert.ok(mapp.has("main"), "money: no main export");
  mapp.run("main");
  check(me["loan-principal"].value, "250000", "money seeds default loan amount");
  check(me["loan-payment"].textContent, "$1,580.17", "money shows monthly payment with grouping and two decimals");
  check(me["loan-interest"].textContent, "$318,861.20", "money shows total interest");
  check(me["loan-total"].textContent, "$568,861.20", "money shows total paid");
  check(me["loan-detail"].textContent, "360 monthly payments at 6.50% a year.", "money shows the loan term detail");
  check(me["savings-rows"].children.length, 12, "money builds one savings row per month");
  check(me["savings-rows"].children[0].children.map((c) => c.textContent).join("|"), "1|$5,400.00|$20.83|$5,420.83", "money first savings row has contributed, growth and balance");
  check(me["savings-final"].textContent, "$10,167.35", "money shows final savings balance");
  check(me["savings-contributed"].textContent, "$9,800.00", "money shows total contributed");
  check(me["savings-interest"].textContent, "$367.35", "money shows savings growth");
  assert.ok(/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2} UTC$/.test(me["money-clock"].textContent), "money shows a UTC clock line from std/time");
  checks++;
  check(storage.getItem("velith-money-inputs-v1"), "250000|6.5|30|5000|400|5|12", "money saves inputs in browser storage");

  // Enter in a loan field recalculates; button click recalculates savings.
  me["loan-principal"].value = "1200";
  me["loan-rate"].value = "0";
  me["loan-years"].value = "1";
  me["loan-principal"].dispatch("keydown", { key: "Enter" });
  check(me["loan-payment"].textContent, "$100.00", "money Enter recalculates a zero-rate loan");
  me["savings-months"].value = "2";
  me["savings-calc"].dispatch("click");
  check(me["savings-rows"].children.length, 2, "money savings button rebuilds the table");
  check(me["savings-final"].textContent, "$5,843.42", "money savings final after two months");

  // Bad input is marked and explained; reset clears saved inputs and restores defaults.
  me["loan-principal"].value = "-5";
  me["loan-calc"].dispatch("click");
  check(me["loan-principal"].getAttribute("aria-invalid"), "true", "money marks bad input");
  assert.ok(me["money-status"].textContent.includes("Enter a loan amount above 0"), "money explains bad loan input");
  checks++;
  me["money-reset"].dispatch("click");
  check(storage.getItem("velith-money-inputs-v1"), null, "money reset removes saved inputs");
  check(me["loan-principal"].value, "250000", "money reset restores defaults");
  check(me["loan-payment"].textContent, "$1,580.17", "money reset recalculates the loan");

  // A second instance loads inputs saved by the first.
  mstore.set("velith-money-inputs-v1", "100000|5|15|1000|100|4|6");
  ({ me, mdoc } = makeMoneyPage());
  mapp = Velith.instantiate(mbytes, () => {}, { document: mdoc, storage });
  mapp.run("main");
  check(me["loan-principal"].value, "100000", "money reloads a saved loan amount");
  check(me["savings-months"].value, "6", "money reloads saved savings months");
  check(me["savings-rows"].children.length, 6, "money recalculates from loaded inputs");
  assert.ok(me["money-status"].textContent.includes("Loaded saved inputs"), "money reports loaded inputs");
  checks++;
  check(me["loan-principal"].getAttribute("aria-invalid"), "false", "money clears invalid marks on load");

  const moneyHtml = readFileSync(join(root, "docs", "money.html"), "utf8");
  for (const needle of [
    "id=\"loan-principal\"", "id=\"loan-rate\"", "id=\"loan-years\"", "id=\"loan-calc\"",
    "id=\"loan-payment\"", "id=\"loan-interest\"", "id=\"loan-total\"", "id=\"loan-detail\"",
    "id=\"savings-start\"", "id=\"savings-monthly\"", "id=\"savings-rate\"", "id=\"savings-months\"",
    "id=\"savings-calc\"", "id=\"savings-rows\"", "id=\"savings-final\"", "id=\"money-status\"",
    "id=\"money-clock\"", "id=\"money-reset\"", "class=\"rail\"", "demos/money.wasm",
    "money.vel source", "style.css", "velith.js", "Velith.initTheme()", "theme.js",
    "Velith.instantiate(bytes, null, { document: document })", "M5.6 4.5h6.6L16 15.1",
    "href=\"index.html\"", "href=\"built.html\"", "href=\"budget.html\"",
  ]) {
    assert.ok(moneyHtml.includes(needle), `money.html contains ${needle}`);
    checks++;
  }
  const moneyCss = readFileSync(join(root, "docs", "style.css"), "utf8");
  for (const needle of [".money-grid", ".money-fields", ".money-big", ".money-table-wrap", ".money-table-wrap::-webkit-scrollbar", "--accent"]) {
    assert.ok(moneyCss.includes(needle), `money styles contain ${needle}`);
    checks++;
  }
  assert.ok(moneyCss.includes(".money-table-wrap{") && moneyCss.includes("overflow:auto"), "money table scrolls with custom scrollbars");
  checks++;
  const idxHtml = readFileSync(join(root, "docs", "index.html"), "utf8");
  assert.ok(idxHtml.includes('href="money.html"'), "index rail links the money app");
  checks++;
  const builtHtml = readFileSync(join(root, "docs", "built.html"), "utf8");
  assert.ok(builtHtml.includes('href="money.html"'), "built page rail links the money app");
  checks++;
  const moneySource = readFileSync(join(root, "demos", "money.vel"), "utf8");
  for (const needle of ["import std::math", "import std::format", "import std::time", "monthly_payment", "savings_balance", "web::storage_set", "fmt::format_thousands"]) {
    assert.ok(moneySource.includes(needle), `demos/money.vel uses ${needle}`);
    checks++;
  }
}

// Velith Sheets (v0.20): the flagship spreadsheet app, engine helpers and page.
{
  class SheetEl {
    constructor(tag, doc) {
      this.tagName = tag;
      this.textContent = "";
      this.value = "";
      this.attrs = new Map();
      this.children = [];
      this.firstChild = null;
      this.listeners = new Map();
      this.doc = doc;
    }
    setAttribute(name, value) {
      this.attrs.set(name, String(value));
      if (name === "id" && this.doc) this.doc.byId.set(String(value), this);
    }
    getAttribute(name) { return this.attrs.has(name) ? this.attrs.get(name) : null; }
    appendChild(child) {
      this.children.push(child);
      this.firstChild = this.children[0] || null;
      return child;
    }
    removeChild(child) {
      const i = this.children.indexOf(child);
      if (i >= 0) this.children.splice(i, 1);
      this.firstChild = this.children[0] || null;
      return child;
    }
    addEventListener(name, fn) { this.listeners.set(name, fn); }
    removeEventListener(name) { this.listeners.delete(name); }
    focus() { if (this.doc) this.doc.focused = this; }
    select() { if (this.doc) this.doc.selected = this; }
    dispatch(name, extra) {
      const fn = this.listeners.get(name);
      if (!fn) return null;
      const ev = Object.assign({ currentTarget: this, target: this, defaultPrevented: false }, extra || {});
      if (!ev.target) ev.target = this;
      if (!ev.currentTarget) ev.currentTarget = this;
      if (typeof ev.preventDefault !== "function") ev.preventDefault = function () { this.defaultPrevented = true; };
      fn(ev);
      return ev;
    }
  }
  function makeSheetPage() {
    const byId = new Map();
    const doc = { byId, focused: null, selected: null, pointTarget: null, getElementById: (id) => byId.get(id) || null, createElement: (tag) => new SheetEl(tag, doc), elementFromPoint: () => doc.pointTarget };
    const ids = [
      "sheet-grid", "sheet-new", "sheet-undo", "sheet-redo", "sheet-copy", "sheet-paste",
      "sheet-export", "sheet-import", "sheet-save", "sheet-address", "sheet-formula", "sheet-range",
      "sheet-status", "sheet-io", "sheet-io-title", "sheet-csv", "sheet-io-copy", "sheet-io-load", "sheet-io-close",
      "sheet-bold", "sheet-italic", "sheet-align", "sheet-numfmt",
    ];
    for (const id of ids) {
      const el = new SheetEl(id.startsWith("sheet-") && id.endsWith("io") ? "div" : "div", doc);
      byId.set(id, el);
    }
    byId.get("sheet-io").setAttribute("style", "display:none");
    return { doc, byId, el: (id) => byId.get(id) };
  }
  function makeStore() {
    const map = new Map();
    return {
      map,
      getItem(k) { return map.has(k) ? map.get(k) : null; },
      setItem(k, v) { map.set(k, String(v)); },
      removeItem(k) { map.delete(k); },
      clear() { map.clear(); },
    };
  }
  const sbytes = readFileSync(join(root, "docs", "demos", "sheets.wasm"));
  const direct = Velith.instantiate(sbytes, () => {}, { document: null, storage: null });
  const evalCell = (formula, csv) => direct.readString(direct.call("sheets_eval_cell", direct.writeString(formula), direct.writeString(csv)));
  check(evalCell("=SUM(A1:B1)+ROUND(A2,1)", "1,2\n3.14159,4"), "6.1", "sheets exported eval helper uses the Velith engine");
  check(evalCell("=IF(A1>10,\"yes\",\"no\")", "12"), "yes", "sheets exported eval helper runs IF");
  check(evalCell("=1/0", ""), "#DIV/0!", "sheets exported eval helper returns an error value");
  check(direct.readString(direct.call("sheets_bench_run", 2000n, 1n)), "8069", "sheets fills and recalculates 2,000 cells in Wasm");
  check(String(direct.call("sheets_bench_edit", 2000n, 1n)), "2000", "sheets edits a 2,000-cell sheet with dependants-only recalc");

  const storage = makeStore();
  const clipboard = { lastText: "", nextText: "", writeText(t) { this.lastText = String(t); return Promise.resolve(); }, readText() { return Promise.resolve(this.nextText); } };
  const downloads = [];
  let page = makeSheetPage();
  const sapp = Velith.instantiate(sbytes, () => {}, { document: page.doc, storage, clipboard, download: (name, text) => downloads.push({ name, text }) });
  assert.ok(sapp.has("main"), "sheets: no main export");
  sapp.run("main");
  const el = page.el;
  check(el("sheet-grid").children.length, 2188, "sheets builds the frozen header grid: 80x26 cells plus headers and fill handle");
  check(el("cell-A1").value, "Item", "sheets seeds a sample sheet on first load");
  check(el("cell-D2").value, "14.00", "sheets evaluates =B2*C2 on load, fixed 2 decimals");
  check(el("cell-D6").value, "50.00", "sheets evaluates =SUM(D2:D4) on load, fixed 2 decimals");
  check(el("cell-D7").value, "16.67", "sheets evaluates ROUND(AVERAGE()) on load");
  check(el("cell-D8").value, "24", "sheets evaluates MAX on load");
  check(el("cell-D9").value, "yes", "sheets evaluates IF on load");
  check(el("sheet-address").textContent, "A1", "sheets starts with A1 active");
  check(el("sheet-formula").value, "Item", "sheets formula bar shows the raw active cell");
  check(storage.map.has("velith-sheets-v1"), true, "sheets saves to localStorage storage");

  // Keyboard navigation and shift range selection.
  let ev = el("cell-A1").dispatch("keydown", { key: "ArrowDown" });
  check(ev.defaultPrevented, true, "sheets prevents default on arrow navigation");
  check(el("sheet-address").textContent, "A2", "sheets arrow down moves the selection");
  check(el("sheet-formula").value, "Notebook", "sheets formula bar follows the selection");
  el("cell-A2").dispatch("keydown", { key: "ArrowDown", shiftKey: true });
  check(el("sheet-range").textContent, "A2:A3 · 2 cells", "sheets Shift+arrow extends the range");
  el("cell-A3").dispatch("keydown", { key: "Home" });
  check(el("sheet-address").textContent, "A3", "sheets Home stays in the row");
  el("cell-A3").dispatch("keydown", { key: "End" });
  check(el("sheet-address").textContent, "Z3", "sheets End moves to the last column");
  el("cell-Z3").dispatch("keydown", { key: "PageDown" });
  check(el("sheet-address").textContent, "Z18", "sheets PageDown moves by a page");
  el("cell-Z18").dispatch("keydown", { key: "ArrowLeft" });
  el("cell-Y18").dispatch("keydown", { key: "Tab" });
  check(el("sheet-address").textContent, "Z18", "sheets Tab moves one cell right");
  el("cell-Z18").dispatch("keydown", { key: "Tab" });
  check(el("sheet-address").textContent, "A19", "sheets Tab wraps to the next row");
  el("cell-A19").dispatch("keydown", { key: "Enter" });
  check(el("sheet-address").textContent, "A20", "sheets Enter moves down one row");

  // Shift+click range and direct cell edit with recalculation.
  el("cell-B2").dispatch("click");
  check(el("sheet-address").textContent, "B2", "sheets click selects a cell");
  el("cell-C3").dispatch("click", { shiftKey: true });
  check(el("sheet-range").textContent, "B2:C3 · 4 cells", "sheets Shift+click extends the range");
  el("cell-B2").dispatch("click");
  el("cell-B2").value = "5";
  el("cell-B2").dispatch("change");
  check(el("cell-D2").value, "17.50", "sheets recalculates dependants after an edit");
  check(el("cell-D6").value, "53.50", "sheets updates a range SUM after an edit");
  check(el("sheet-status").textContent.includes("Edited B2"), true, "sheets reports the edited cell");
  check(el("sheet-save").textContent, "Saved locally", "sheets reports saved state");

  // Editing through the cell then pressing Enter commits and moves down.
  el("cell-B2").value = "6";
  el("cell-B2").dispatch("keydown", { key: "Enter" });
  check(el("cell-B2").value, "6", "sheets Enter commits the cell value");
  check(el("cell-D2").value, "21.00", "sheets Enter recalculates dependants");
  check(el("sheet-address").textContent, "B3", "sheets Enter moves down after commit");

  // Formula bar edit.
  el("cell-C1").dispatch("click");
  el("sheet-formula").value = "=SUM(B2:B3)";
  el("sheet-formula").dispatch("keydown", { key: "Enter" });
  check(el("cell-C1").value, "16", "sheets formula bar Enter edits the active cell");

  // Error values render and propagate through dependants.
  el("cell-A30").dispatch("click");
  el("cell-A30").value = "=1/0";
  el("cell-A30").dispatch("change");
  check(el("cell-A30").value, "#DIV/0!", "sheets renders #DIV/0!");
  el("cell-B30").dispatch("click");
  el("cell-B30").value = "=A30+1";
  el("cell-B30").dispatch("change");
  check(el("cell-B30").value, "#DIV/0!", "sheets propagates errors through dependants");
  el("cell-C30").dispatch("click");
  el("cell-C30").value = "=C30";
  el("cell-C30").dispatch("change");
  check(el("cell-C30").value, "#CIRC!", "sheets detects a circular reference");

  // Copy range as TSV and paste back from the clipboard.
  el("cell-D6").dispatch("click");
  el("cell-D6").dispatch("keydown", { key: "c", ctrlKey: true });
  check(clipboard.lastText, "=SUM(D2:D4)", "sheets Ctrl+C copies the selected cell formula as TSV");
  check(el("sheet-status").textContent.includes("Copied 1 cells"), true, "sheets status confirms copy");
  el("cell-A40").dispatch("click");
  clipboard.nextText = "7\t8\n9\t=SUM(A40:B40)";
  el("sheet-paste").dispatch("click");
  await new Promise((r) => setTimeout(r, 30));
  check(el("cell-A40").value, "7", "sheets paste writes the first pasted cell");
  check(el("cell-B40").value, "8", "sheets paste writes the second pasted cell");
  check(el("cell-B41").value, "15", "sheets paste parses a pasted formula and recalculates");
  check(el("sheet-range").textContent, "A40:B41 · 4 cells", "sheets selects the pasted range");

  // Undo and redo work across paste and cell edits.
  el("sheet-undo").dispatch("click");
  check(el("cell-A40").value, "", "sheets undo restores the sheet before paste");
  check(el("sheet-status").textContent, "Undo", "sheets reports undo");
  el("sheet-redo").dispatch("click");
  check(el("cell-B41").value, "15", "sheets redo restores the pasted cells");

  // CSV export opens the copyable panel and calls download.
  el("sheet-export").dispatch("click");
  check(downloads.length, 1, "sheets export calls download once");
  check(downloads[0].name, "velith-sheets.csv", "sheets export file name");
  assert.ok(downloads[0].text.startsWith("Item,Qty,16,Total\nNotebook,6,3.5,21"), "sheets CSV export starts with the header and rows");
  checks++;
  check(el("sheet-io").getAttribute("style"), "display:flex", "sheets export shows the CSV panel");
  check(el("sheet-io-copy").getAttribute("style"), "display:inline-flex", "sheets export shows Copy CSV");
  check(el("sheet-io-load").getAttribute("style"), "display:none", "sheets export hides Load CSV");
  check(el("sheet-io-title").textContent, "CSV export", "sheets export panel title");
  assert.ok(el("sheet-csv").value.includes("\"a,b \"\"quoted\"\"\"") || el("sheet-csv").value.includes("Item"), "sheets export fills the textarea");
  checks++;
  el("sheet-io-copy").dispatch("click");
  check(clipboard.lastText, downloads[0].text, "sheets Copy CSV copies the export text");
  el("sheet-io-close").dispatch("click");
  check(el("sheet-io").getAttribute("style"), "display:none", "sheets Close hides the CSV panel");

  // CSV import.
  el("sheet-import").dispatch("click");
  check(el("sheet-io-title").textContent, "Import CSV", "sheets import panel title");
  check(el("sheet-io-load").getAttribute("style"), "display:inline-flex", "sheets import shows Load CSV");
  el("sheet-csv").value = "x,\"y,z\"\n1,=A2*2";
  el("sheet-io-load").dispatch("click");
  check(el("cell-A1").value, "x", "sheets import writes cell A1");
  check(el("cell-B1").value, "y,z", "sheets import handles quoted commas");
  check(el("cell-B2").value, "2", "sheets import parses formulas and evaluates them");
  check(el("sheet-io").getAttribute("style"), "display:none", "sheets import closes the panel");

  // Persistence across a reload and New sheet.
  el("cell-A2").dispatch("click");
  el("cell-A2").value = "hello";
  el("cell-A2").dispatch("change");
  let page2 = makeSheetPage();
  let sapp2 = Velith.instantiate(sbytes, () => {}, { document: page2.doc, storage, clipboard, download: () => {} });
  sapp2.run("main");
  check(page2.el("cell-A2").value, "hello", "sheets loads saved cells from storage on reload");
  page2.el("sheet-new").dispatch("click");
  check(page2.el("cell-A1").value, "", "sheets New clears the grid");
  check(storage.map.get("velith-sheets-v1"), "v1\n", "sheets New saves an empty sheet marker");
  let page3 = makeSheetPage();
  let sapp3 = Velith.instantiate(sbytes, () => {}, { document: page3.doc, storage, clipboard, download: () => {} });
  sapp3.run("main");
  check(page3.el("cell-A1").value, "", "sheets reload after New stays blank");

  // Page markup and design checks.
  const sheetsHtml = readFileSync(join(root, "docs", "sheets.html"), "utf8");
  for (const needle of [
    "demos/sheets.wasm", "id=\"sheet-grid\"", "id=\"sheet-formula\"", "id=\"sheet-status\"",
    "id=\"sheet-new\"", "id=\"sheet-undo\"", "id=\"sheet-redo\"", "id=\"sheet-copy\"", "id=\"sheet-paste\"",
    "id=\"sheet-export\"", "id=\"sheet-import\"", "demos/sheets.vel", "style.css", "velith.js",
    "Velith.initTheme()", "theme.js", "Instrument+Serif", "IBM+Plex+Mono", "theme.js",
    "M5.6 4.5h6.6L16 15.1", "Not yet:", "overflow: auto", "position: sticky", "100dvh", "overflow: hidden", "resize: vertical",
    "grid-template-columns: 46px repeat(26, 88px)", "::-webkit-scrollbar", "@media (max-width: 760px)",
    "href=\"index.html\"", "href=\"playground.html\"", "aria-label=\"About Velith Sheets\"",
  ]) {
    assert.ok(sheetsHtml.includes(needle), `sheets.html contains ${needle}`);
    checks++;
  }
  const indexHtml = readFileSync(join(root, "docs", "index.html"), "utf8");
  assert.ok(indexHtml.includes('href="sheets.html"'), "index links Velith Sheets");
  checks++;
  assert.ok(indexHtml.includes('id="showcase"') && indexHtml.includes('Velith Sheets'), "home showcase features Velith Sheets");
  checks++;
  assert.ok(readFileSync(join(root, "docs", "playground.html"), "utf8").includes('href="sheets.html"'), "playground links Velith Sheets");
  checks++;
  const sheetsSource = readFileSync(join(root, "demos", "sheets.vel"), "utf8");
  assert.ok(sheetsSource.includes("import sheets_engine as se") && sheetsSource.includes("web::paste_text"), "sheets.vel uses the Velith engine and clipboard API");
  checks++;
  const loaderSrc = readFileSync(join(root, "docs", "velith.js"), "utf8");
  assert.ok(loaderSrc.includes("web_event_key") && loaderSrc.includes("web_copy_text") && loaderSrc.includes("web_download") && loaderSrc.includes("web_paste_text"), "loader has the v0.20 web APIs");
  checks++;
  assert.ok(loaderSrc.includes("web_event_x") && loaderSrc.includes("web_event_y") && loaderSrc.includes("web_capture") && loaderSrc.includes("web_element_at"), "loader has the v0.21 pointer APIs");
  checks++;
  assert.ok(sheetsSource.includes("se::fill_rect") && sheetsSource.includes("se::style_set_number") && sheetsSource.includes("se::paste_tsv_from") && sheetsSource.includes("get_display_styled"), "sheets.vel uses v0.21 fill, format and rewrite helpers");
  checks++;

  // v0.21 initial seeded styles: headers bold, totals fixed 2 decimals.
  const seedStore = makeStore();
  const seedPage = makeSheetPage();
  const seedApp = Velith.instantiate(sbytes, () => {}, { document: seedPage.doc, storage: seedStore, clipboard, download: () => {} });
  seedApp.run("main");
  assert.ok(seedPage.el("cell-A1").getAttribute("class").includes("sh-b"), "seed header A1 is bold");
  checks++;
  assert.ok(seedPage.el("cell-A1").getAttribute("class").includes("sh-active"), "seed active cell keeps active class");
  checks++;
  check(seedPage.el("cell-D6").value, "50.00", "seed total D6 is fixed 2 decimals");
  check(seedPage.el("cell-D2").value, "14.00", "seed line total D2 is fixed 2 decimals");

  // v0.21 formatting, fill handle, internal copy rewrite and drag resize on a fresh sheet.
  const p3 = page3;
  const click3 = (addr) => p3.el("cell-" + addr).dispatch("click");
  const edit3 = (addr, value) => { p3.el("cell-" + addr).value = value; p3.el("cell-" + addr).dispatch("change"); };
  edit3("A1", "2");
  edit3("B1", "5");
  edit3("A2", "=A1*2");
  edit3("C1", "1234.5");
  click3("C1");
  p3.el("sheet-bold").dispatch("click");
  p3.el("sheet-italic").dispatch("click");
  p3.el("sheet-align").dispatch("click");
  check(p3.el("sheet-numfmt").textContent, "Number: General", "sheets numfmt label starts General");
  assert.ok(p3.el("cell-C1").getAttribute("class").includes("sh-b") && p3.el("cell-C1").getAttribute("class").includes("sh-i") && p3.el("cell-C1").getAttribute("class").includes("sh-r"), "sheets bold, italic and right-align apply to the selection");
  checks++;
  p3.el("sheet-numfmt").dispatch("click");
  check(p3.el("cell-C1").value, "1,234.5", "sheets number format adds thousands separators");
  check(p3.el("sheet-numfmt").textContent, "Number: #,##0", "sheets numfmt label shows thousands");
  p3.el("sheet-numfmt").dispatch("click");
  check(p3.el("cell-C1").value, "1,234.50", "sheets number format fixed 2 decimals");
  check(p3.el("sheet-numfmt").textContent, "Number: 0.00", "sheets numfmt label shows 0.00");
  p3.el("sheet-numfmt").dispatch("click");
  check(p3.el("cell-C1").value, "1234.5", "sheets number format cycles back to General");
  assert.ok(storage.map.get("velith-sheets-v1").includes("!C1\tbi"), "sheets persists style flags in storage");
  checks++;

  // Fill handle drag from A2 to A5 rewrites formulas.
  click3("A2");
  const handle3 = p3.el("sheet-fill-handle");
  assert.ok(handle3 && handle3.getAttribute("data-fill") === "1", "sheets has a fill handle element");
  checks++;
  const grid3 = p3.el("sheet-grid");
  grid3.dispatch("pointerdown", { target: handle3, clientX: 0, clientY: 0 });
  p3.doc.pointTarget = p3.el("cell-A5");
  grid3.dispatch("pointermove", { target: handle3, clientX: 0, clientY: 40 });
  grid3.dispatch("pointerup", { target: handle3, clientX: 0, clientY: 40 });
  check(p3.el("cell-A3").value, "8", "sheets fill handle copies formula down and rewrites refs (A3)");
  check(p3.el("cell-A4").value, "16", "sheets fill handle copies formula down and rewrites refs (A4)");
  check(p3.el("cell-A5").value, "32", "sheets fill handle copies formula down and rewrites refs (A5)");
  assert.ok(p3.el("sheet-status").textContent.includes("Filled 3 cells"), "sheets status reports filled cells");
  checks++;

  // Internal copy/paste rewrites relative references.
  click3("A2");
  p3.el("cell-A2").dispatch("keydown", { key: "c", ctrlKey: true });
  check(clipboard.lastText, "=A1*2", "sheets internal copy saves formula text");
  click3("B2");
  clipboard.nextText = clipboard.lastText;
  p3.el("sheet-paste").dispatch("click");
  await new Promise((r) => setTimeout(r, 20));
  check(p3.el("cell-B2").value, "10", "sheets internal paste rewrites =A1*2 to =B1*2");
  click3("B2");
  check(p3.el("sheet-formula").value, "=B1*2", "sheets internal paste stores the rewritten formula");

  // Drag column A and row 1 wider/taller.
  const colGrip = grid3.children[1].children[1];
  check(colGrip.getAttribute("data-resize"), "col", "sheets column header has a resize grip");
  grid3.dispatch("pointerdown", { target: colGrip, clientX: 100, clientY: 0 });
  grid3.dispatch("pointermove", { target: colGrip, clientX: 140, clientY: 0 });
  grid3.dispatch("pointerup", { target: colGrip, clientX: 140, clientY: 0 });
  assert.ok(grid3.getAttribute("style").includes("grid-template-columns: 46px 128px"), "sheets column drag changes column A width");
  checks++;
  assert.ok(storage.map.get("velith-sheets-layout-v1").startsWith("128,"), "sheets persists column widths");
  checks++;
  const rowGrip = grid3.children[27].children[1];
  check(rowGrip.getAttribute("data-resize"), "row", "sheets row header has a resize grip");
  grid3.dispatch("pointerdown", { target: rowGrip, clientX: 0, clientY: 50 });
  grid3.dispatch("pointermove", { target: rowGrip, clientX: 0, clientY: 62 });
  grid3.dispatch("pointerup", { target: rowGrip, clientX: 0, clientY: 62 });
  assert.ok(grid3.getAttribute("style").includes("grid-template-rows: 28px 40px"), "sheets row drag changes row 1 height");
  checks++;
  assert.ok(storage.map.get("velith-sheets-layout-v1").split("\n")[1].startsWith("40,"), "sheets persists row heights");
  checks++;
  for (const needle of ["id=\"sheet-bold\"", "id=\"sheet-italic\"", "id=\"sheet-align\"", "id=\"sheet-numfmt\"", ".sh-fill-handle", ".sh-grip-x", ".sh-grip-y", ".sh-btn.on", ".sh-cell.sh-b", ".sh-cell.sh-i", ".sh-cell.sh-r"]) {
    assert.ok(sheetsHtml.includes(needle), `sheets.html contains ${needle}`);
    checks++;
  }
}

// v0.21 Learn tutorial, benchmarks and index links.
{
  const idx = readFileSync(join(root, "docs", "index.html"), "utf8");
  for (const needle of ['href="learn.html"', 'href="benchmarks.html"', "Start guide", "Learn Velith", "Benchmarks"]) {
    assert.ok(idx.includes(needle), `index features ${needle}`);
    checks++;
  }
  const learnHtml = readFileSync(join(root, "docs", "learn.html"), "utf8");
  for (const needle of ["id=\"lr-prev\"", "id=\"lr-next\"", "id=\"lr-count\"", "id=\"lr-bar-fill\"", "id=\"lr-code\"", "id=\"lr-output\"", "id=\"lr-error\"", "id=\"lr-open\"", "id=\"lr-steps\"", "playground-compiler.js", "learn-data.js", "learn.js", "100dvh", "overflow: hidden"]) {
    assert.ok(learnHtml.includes(needle), `learn.html contains ${needle}`);
    checks++;
  }
  const learnData = readFileSync(join(root, "docs", "learn-data.js"), "utf8");
  const learnBox = { window: {} };
  new Function("window", learnData)(learnBox.window);
  check(learnBox.window.VELITH_LEARN.steps.length, 13, "learn-data.js has 13 verified steps");
  check(learnBox.window.VELITH_LEARN.steps.every((s) => s.output.length > 0), true, "every learn step has real recorded output");
  const learnJs = readFileSync(join(root, "docs", "learn.js"), "utf8");
  assert.ok(learnJs.includes("compileProject") && learnJs.includes("Velith.instantiate") && learnJs.includes("playgroundUrl"), "learn.js compiles and runs each step in the page");
  checks++;
  const pgJs = readFileSync(join(root, "docs", "playground.js"), "utf8");
  assert.ok(pgJs.includes("qSource") && pgJs.includes("sharedSource"), "playground loads ?source= snippets");
  checks++;
  const bmHtml = readFileSync(join(root, "docs", "benchmarks.html"), "utf8");
  for (const needle of ["id=\"bm-native\"", "id=\"bm-wasm\"", "id=\"bm-disclaimer\"", "id=\"bm-method\"", "benchmarks-data.js", "one machine", "gcc -O2"]) {
    assert.ok(bmHtml.includes(needle), `benchmarks.html contains ${needle}`);
    checks++;
  }
  const bmData = readFileSync(join(root, "docs", "benchmarks-data.js"), "utf8");
  const bmBox = { window: {} };
  new Function("window", bmData)(bmBox.window);
  check(bmBox.window.VELITH_BENCH.tasks.length, 8, "benchmarks-data.js has 8 tasks");
  const bmSource = readFileSync(join(root, "scripts", "bench.mjs"), "utf8");
  assert.ok(bmSource.includes("bench_input.json") && bmSource.includes("median") && bmSource.includes("runner.c"), "bench.mjs measures with the C runner and builds the JSON input");
  checks++;
}

// Playground page and bundled compiler (v0.7, multi-file IDE in v0.10).
{
  const pgHtml = readFileSync(join(root, "docs", "playground.html"), "utf8");
  const pgJs = readFileSync(join(root, "docs", "playground.js"), "utf8");
  const pgCss = readFileSync(join(root, "docs", "style.css"), "utf8");
  const bundlePath = join(root, "docs", "playground-compiler.js");
  assert.ok(existsSync(bundlePath), "docs/playground-compiler.js exists");
  checks++;
  const bundle = readFileSync(bundlePath, "utf8");
  const size = Buffer.byteLength(bundle, "utf8");
  // v0.82.0 ships the recursive enum compiler and proof Tree bridge in the browser bundle; the 1.2 MB ceiling was set for the v0.75.0 compiler.
  assert.ok(size > 40000 && size < 1600000, `playground compiler bundle stays small (${size} bytes)`);
  checks++;
  for (const needle of [
    "id=\"pg-source\"",
    "id=\"pg-files\"",
    "id=\"pg-entry\"",
    "id=\"pg-filename\"",
    "id=\"pg-add\"",
    "id=\"pg-rename\"",
    "id=\"pg-delete\"",
    "id=\"pg-run\"",
    "id=\"pg-reset\"",
    "id=\"pg-examples\"",
    "id=\"pg-output\"",
    "id=\"pg-error\"",
    "id=\"pg-status\"",
    "id=\"playground-live\"",
    "data-theme-select",
    "playground-compiler.js",
    "playground.js",
    "velith.js",
    "style.css",
    "theme.js",
    "M5.6 4.5h6.6L16 15.1",
    "import tensor",
    "role=\"group\" aria-label=\"Project files\"",
    "aria-label=\"Entry file\"",
    "aria-label=\"File name for add or rename\"",
    "aria-label=\"Program output\"",
    "role=\"status\"",
    "Ctrl / Cmd + Enter",
    "Reset project",
  ]) {
    assert.ok(pgHtml.includes(needle), `playground.html contains ${needle}`);
    checks++;
  }
  for (const needle of [
    "compileProject",
    "PRESETS",
    "localStorage",
    "STORAGE_KEY",
    "ctrlKey",
    "metaKey",
    "jumpTo",
    "showDiagnostics",
    "Compile ",
    "Runtime error",
    "Reset to ",
    "Entry file is ",
    "Add file",
    "runSeq",
  ]) {
    assert.ok(pgJs.includes(needle) || pgHtml.includes(needle), `playground has ${needle}`);
    checks++;
  }
  for (const needle of [".pg-files", ".pg-filebar", ".pg-select", ".pg-input", ".pg-error-item", ".pg-error[hidden]", "focus-visible", "overflow-x:auto"]) {
    assert.ok(pgCss.includes(needle), `playground styles include ${needle}`);
    checks++;
  }
  assert.ok(bundle.includes("VelithPlayground"), "bundle exposes VelithPlayground");
  checks++;
  assert.ok(!bundle.includes("node:fs\"") || bundle.includes("file imports are not available"), "bundle does not require node:fs at runtime");
  checks++;

  // Run the bundled compiler in a browser-like VM context.
  const ctx = { console, TextEncoder, TextDecoder, WebAssembly, Uint8Array, DataView, Map, Set, BigInt, Math, Number, String, Array, Object, Error, TypeError, RangeError, JSON };
  ctx.globalThis = ctx;
  vm.createContext(ctx);
  vm.runInContext(bundle, ctx, { filename: "playground-compiler.js" });
  assert.equal(typeof ctx.VelithPlayground.compile, "function", "bundle exposes compile()");
  checks++;
  assert.equal(typeof ctx.VelithPlayground.compileProject, "function", "bundle exposes compileProject()");
  checks++;
  assert.ok(Array.isArray(ctx.VelithPlayground.PRESETS), "bundle exposes generated presets");
  checks++;

  class FakeLive {
    constructor() { this.textContent = ""; this.attrs = new Map(); this.listeners = new Map(); }
    setAttribute(k, v) { this.attrs.set(k, String(v)); }
    getAttribute(k) { return this.attrs.has(k) ? this.attrs.get(k) : null; }
    addEventListener(name, fn) { this.listeners.set(name, fn); }
    removeEventListener(name) { this.listeners.delete(name); }
    dispatch(name) {
      const fn = this.listeners.get(name);
      if (fn) fn({ currentTarget: this, target: this });
    }
  }
  async function runPreset(preset) {
    const res = ctx.VelithPlayground.compileProject(preset.files, preset.entry);
    assert.ok(res && res.ok, `preset ${preset.id} compiles: ${res && res.error ? res.error : ""}`);
    checks++;
    const live = new FakeLive();
    const doc = { getElementById: (id) => (id === "playground-live" ? live : null), createElement: () => null };
    const lines = [];
    const wsUrls = [];
    const opts = { document: doc };
    if (preset.id === "ws") {
      opts.WebSocket = class {
        constructor(url, proto) {
          this.url = url;
          this.protocol = proto || "";
          this.readyState = 0;
          this.binaryType = "blob";
          wsUrls.push(url);
        }
        send() {}
        close() {}
      };
    }
    if (preset.id === "live") {
      const store = new Map();
      opts.storage = {
        getItem: (k) => (store.has(k) ? store.get(k) : null),
        setItem: (k, v) => store.set(k, String(v)),
        removeItem: (k) => store.delete(k),
        clear: () => store.clear(),
      };
      opts.fetch = async (url) => {
        assert.ok(String(url).startsWith("https://api.open-meteo.com/v1/forecast?"), "live preset fetches Open-Meteo");
        return {
          status: 200,
          text: async () => JSON.stringify({ current: { temperature_2m: 5.6, relative_humidity_2m: 93, wind_speed_10m: 6.0 } }),
        };
      };
    }
    const program = Velith.instantiate(res.wasm, (line) => lines.push(line), opts);
    program.run("main");
    if (preset.id === "live") {
      const start = Date.now();
      while (lines.length < 6 && Date.now() - start < 1000) await new Promise((r) => setTimeout(r, 2));
    }
    return { lines, live, wasm: res.wasm, wsUrls };
  }

  const presets = ctx.VelithPlayground.PRESETS;
  check(presets.map((p) => p.id).join(","), "xor,dom,state,treefold,struct,modules,tensor,json,live,ws,errors,collections,sheets,sums,intdiv,numbers", "playground has the sixteen generated presets");
  const presetExpected = {
    xor: [
      "epoch 0  loss 0.76540389830492",
      "epoch 50  loss 0.0761812523389258",
      "epoch 100  loss 4.25569181831929e-10",
      "epoch 150  loss 2.5183332365962e-20",
      "epoch 200  loss 6.75848033965902e-31",
      "predictions for [0,0] [0,1] [1,0] [1,1]:",
      "1.04947910163285e-15, 1, 1, 1.20072827056187e-15",
    ],
    dom: ["Set the text of #playground-live and counted 3 words."],
    ws: ["WebSocket demo: needs a local server at ws://127.0.0.1:8787/ws; run velith run examples/chat-server/main.vel"],
    state: ["Capturing handler bound. Click the DOM target to add items."],
    struct: ["Ada (lead): 20", "Grace (coder): 13", "Linus (tester): 9", "Team total: 42"],
    modules: ["add(4, 5) = 9", "square(6) = 36", "sum of squares = 25"],
    tensor: [
      "a shape: [2, 3]",
      "b shape: [3, 2]",
      "transpose shape: [3, 2]",
      "reshape shape: [3, 2]",
      "c shape: [2, 2]",
      "c values: 4, 5, 10, 11",
    ],
    json: [
      '["math","code","json"]',
      '{"name":"Grace","tags":["math","code"],"active":true,"count":2}',
    ],
    live: [
      "storage available: true",
      "save: []",
      "load: hello",
      "remove: []",
      "Berlin 5.6 °C",
      "timer fired",
    ],
    errors: [
      "valid ok: Ada is 36",
      "bad text error: invalid integer",
      "negative error: age must be zero or more",
      "fallback: 0",
      "answer: 42",
    ],
    treefold: [
      "tree size 4 fold 10 mirrored fold 10",
    ],
    collections: [
      "words: 3",
      "red = 3",
      "blue = 2",
      "green = 1",
      "unique: 3",
      "red, blue, green",
      "lookup 2: two",
      "has 3: false",
      "key red: 3",
      "key green: 1",
      "key unique: 3",
      "red x2 = 6",
      "blue x2 = 4",
      "green x2 = 2",
      "next red: 4",
    ],
    sums: ["10", "6"],
    intdiv: ["-3", "-1", "-3", "1"],
    numbers: [
      "payment: 1,580.17",
      "sum 0.1 + 0.2: 0.30",
      "2.675: 2.68",
      "percent: 7.50%",
      "sqrt 2: 1.414214",
      "date: 2024-02-29",
      "duration: 01:02:05",
    ],
    sheets: [
      "C2 = 13.5",
      "C3 = 20",
      "Sum = 33.5",
      "Avg = 16.75",
      "Big? = yes",
      "Error = #DIV/0!",
      "CSV:",
      "Qty,Price,Total",
      "3,4.5,13.5",
      "2,10,20",
      ",,",
      "Sum,,33.5",
      "Avg,,16.75",
      "Big?,,yes",
      "Error,,#DIV/0!",
    ],
  };
  for (const preset of presets) {
    const run = await runPreset(preset);
    check(run.lines.join("\n"), presetExpected[preset.id].join("\n"), `preset ${preset.id} runs with expected output`);
    if (preset.id === "xor") {
      const losses = run.lines.filter((l) => l.startsWith("epoch ")).map((l) => Number(l.trim().split(/\s+/).pop()));
      assert.ok(losses.length === 5 && losses[4] < losses[0], "XOR preset loss falls");
      checks++;
    }
    if (preset.id === "ws") {
      check(run.wsUrls.join(","), "ws://127.0.0.1:8787/ws", "ws preset targets the local chat server");
    }
    if (preset.id === "dom") {
      check(run.live.textContent, "Hello from the DOM, Velith!", "DOM preset updates #playground-live");
      check(run.live.getAttribute("data-ran"), "yes", "DOM preset sets an attribute");
    }
    if (preset.id === "state") {
      check(run.live.textContent, "Clicks: 0 · 1 items: Write Velith", "state preset sets its initial DOM text");
      run.live.dispatch("click");
      check(run.live.textContent, "Clicks: 1 · 2 items: Item 2, Write Velith", "state preset handler keeps state across clicks");
      run.live.dispatch("click");
      check(run.live.textContent, "Clicks: 2 · 3 items: Item 3, Item 2, Write Velith", "state preset handler adds another item");
    }
    if (preset.id === "modules") {
      check(preset.files.length, 2, "modules preset has two files");
      assert.ok(preset.files.some((f) => f.name === "math.vel"), "modules preset includes math.vel");
      checks++;
    }
  }

  // compile() stays compatible for single-file callers and bundled stdlib imports.
  const badType = ctx.VelithPlayground.compile('fn main() {\n  let x: Int = "no"\n}');
  check(badType.ok, false, "playground rejects a type mismatch");
  check(badType.code, "E0301", "playground reports E0301");
  check(badType.line, 2, "playground reports the error line");
  check(badType.col, 16, "playground reports the error column");
  assert.ok(badType.error.includes("error[E0301]") && badType.error.includes("playground.vel:2:16"), "playground error names the line and column");
  checks++;
  assert.ok(Array.isArray(badType.diagnostics) && badType.diagnostics[0].file === "playground.vel", "playground error has a diagnostics list with a file");
  checks++;
  const badImport = ctx.VelithPlayground.compile("import fs\nfn main() {}\n");
  check(badImport.code, "E0406", "playground rejects a missing import with E0406");
  check(badImport.line, 1, "playground E0406 has a line");
  assert.ok(badImport.error.includes("error[E0406]") && badImport.error.includes("cannot find module file \`fs.vel\`"), "playground E0406 uses the standard error format");
  checks++;
  const webOnly = await runPreset({
    id: "web",
    files: [{ name: "main.vel", source: 'import web\nfn main() { web::set_text(web::by_id("playground-live"), "web ok") }\n' }],
    entry: "main.vel",
  });
  check(webOnly.live.textContent, "web ok", "playground accepts import web");
  const tensorOnly = await runPreset({
    id: "tensor",
    files: [{ name: "main.vel", source: "import tensor\nfn main() { print(tensor::shape_text(tensor::shape(tensor::zeros([2, 3])))) }\n" }],
    entry: "main.vel",
  });
  check(tensorOnly.lines.join("\n"), "[2, 3]", "playground compiles import tensor from the bundled stdlib");
  const nnOnly = await runPreset({
    id: "nn",
    files: [
      {
        name: "main.vel",
        source: "import tensor\nimport nn\nfn main() { let l = nn::linear(2, 1, 1)\n print(tensor::shape_text(tensor::shape(l.weight))) }\n",
      },
    ],
    entry: "main.vel",
  });
  check(nnOnly.lines.join("\n"), "[3, 1]", "playground compiles import nn and tensor together");

  // Multi-file rules match the CLI: local imports, cycles, missing files, missing exports.
  const localProject = await runPreset({
    id: "local",
    files: [
      { name: "main.vel", source: "import lib\nfn main() { print(lib::double(21)) }\n" },
      { name: "lib.vel", source: "fn double(n: Int) -> Int { return n * 2 }\n" },
    ],
    entry: "main.vel",
  });
  check(localProject.lines.join("\n"), "42", "playground compiles a local import from the project");
  const cycle = ctx.VelithPlayground.compileProject(
    [
      { name: "main.vel", source: "import a\nfn main() { print(a::one()) }\n" },
      { name: "a.vel", source: "import b\nfn one() -> Int { return b::two() }\n" },
      { name: "b.vel", source: "import a\nfn two() -> Int { return 2 }\n" },
    ],
    "main.vel",
  );
  check(cycle.ok, false, "playground rejects an import cycle");
  check(cycle.code, "E0406", "playground cycle is E0406");
  assert.ok(cycle.error.includes("circular import: a.vel -> b.vel -> a.vel"), "playground cycle names the cycle path");
  checks++;
  check(cycle.diagnostics[0].file, "b.vel", "cycle diagnostic names the importing file");
  check(cycle.diagnostics[0].line, 1, "cycle diagnostic has a line");
  assert.ok(cycle.diagnostics[0].col > 0, "cycle diagnostic has a column");
  checks++;
  const missingExport = ctx.VelithPlayground.compileProject(
    [
      { name: "main.vel", source: "import lib\nfn main() { print(lib::missing()) }\n" },
      { name: "lib.vel", source: "fn here() -> Int { return 1 }\n" },
    ],
    "main.vel",
  );
  check(missingExport.code, "E0406", "playground missing export is E0406");
  assert.ok(missingExport.error.includes("has no export \`missing\`") && missingExport.diagnostics[0].file === "main.vel", "missing export names the file and export");
  checks++;
  const badLib = ctx.VelithPlayground.compileProject(
    [
      { name: "main.vel", source: "import lib\nfn main() { print(lib::ok()) }\n" },
      { name: "lib.vel", source: 'fn ok() -> Int {\n  let x: Int = "no"\n  return x\n}\n' },
    ],
    "main.vel",
  );
  check(badLib.code, "E0301", "playground reports an error in another file");
  check(badLib.diagnostics[0].file, "lib.vel", "error from an imported file names lib.vel");
  check(badLib.diagnostics[0].line, 2, "error from an imported file has its line");
  assert.ok(badLib.error.includes("lib.vel:2:16"), "error from an imported file shows file and position");
  checks++;
  const missingEntry = ctx.VelithPlayground.compileProject([{ name: "other.vel", source: "fn main() {}\n" }], "main.vel");
  check(missingEntry.code, "E0406", "missing entry file gives E0406");
}

// Each old demo URL is a redirect page to the new single-screen app.
const pages = ["calculator", "interest", "rps", "guess", "text", "collatz", "stats", "shapes", "alloc", "ledger", "train"];
for (const name of pages) {
  const html = readFileSync(join(root, "docs", `${name}.html`), "utf8");
  assert.ok(html.includes("Built in Velith."), `${name}.html says it is built in Velith`);
  assert.ok(html.includes(`index.html#${name}`), `${name}.html redirects to index.html#${name}`);
  assert.ok(html.includes('http-equiv="refresh"'), `${name}.html has a meta refresh`);
  checks += 3;
}

// Single-screen app: rail, panels, all controls, sources and tokens.
const index = readFileSync(join(root, "docs", "index.html"), "utf8");
const css = readFileSync(join(root, "docs", "style.css"), "utf8");
const loader = readFileSync(join(root, "docs", "velith.js"), "utf8");
const homeCore = readFileSync(join(root, "docs", "home-core.js"), "utf8");
const labStart = index.indexOf('<details class="lab-annex"');
const labEnd = index.indexOf('<section class="section" id="showcase"');
const labHtml = labStart >= 0 && labEnd > labStart ? index.slice(labStart, labEnd) : index;

check((index.match(/class="panel/g) || []).length, 11, "index has 11 demo panels");
check((index.match(/data-demo="/g) || []).length, 22, "index has 11 rail buttons and 11 panels");
check((index.match(/data-form/g) || []).length, 11, "index has 11 demo forms");
check((index.match(/data-result/g) || []).length, 11, "index has 11 result outputs");
check((index.match(/data-reset/g) || []).length, 11, "index has 11 Reset buttons");
check((index.match(/data-copy/g) || []).length, 11, "index has 11 Copy buttons");
check((index.match(/data-wasm-meta/g) || []).length, 11, "index has 11 wasm meta slots");
check((index.match(/data-time/g) || []).length, 11, "index has 11 call time slots");
check((index.match(/data-output/g) || []).length, 11, "index has 11 program hint slots");
check((index.match(/data-source-text/g) || []).length, 11, "index has 11 source code blocks");
check((index.match(/data-result aria-live="polite">Run to see the output\.</g) || []).length, 11, "results start with no demo numbers");
check((index.match(/class="btn accent"/g) || []).length, 11, "each demo has one accent run button");

for (const name of pages) {
  assert.ok(index.includes(`data-demo="${name}"`), `rail/panel entry for ${name}`);
  assert.ok(index.includes(`data-wasm="demos/${name}.wasm"`), `panel loads demos/${name}.wasm`);
  assert.ok(index.includes(`data-source="demos/${name}.vel"`), `panel loads demos/${name}.vel`);
  assert.ok(index.includes(`demos/${name}.vel">${name}.vel source</a>`), `panel links the ${name}.vel source`);
  assert.ok(index.includes(`href="${name}.html">share this demo</a>`), `panel has a share link for ${name}`);
  assert.ok(index.includes(`class="n" aria-hidden="true">${String(pages.indexOf(name) + 1).padStart(2, "0")}</span>`), `rail numbers ${name}`);
  checks += 6;
  assert.ok(existsSync(join(root, "docs", "demos", `${name}.vel`)), `docs/demos/${name}.vel exists`);
  checks++;
}

// Accessible controls: every visible input and select has an id, a label, and an error slot link.
{
  const controls = [...labHtml.matchAll(/<(input|select)\b[^>]*>/g)].map((m) => m[0]);
  let visible = 0;
  for (const tag of controls) {
    if (tag.includes('type="hidden"')) continue;
    visible++;
    const id = /id="([^"]+)"/.exec(tag);
    assert.ok(id, `control has id: ${tag}`);
    assert.ok(tag.includes("data-arg"), `control has data-arg: ${tag}`);
    assert.ok(tag.includes("data-type="), `control has data-type: ${tag}`);
    assert.ok(labHtml.includes(`<label for="${id[1]}">`), `label for ${id[1]}`);
    checks += 4;
    if (tag.startsWith("<input")) {
      assert.ok(tag.includes(`aria-describedby="${id[1]}-err"`), `error link for ${id[1]}`);
      assert.ok(labHtml.includes(`<span class="err" id="${id[1]}-err" data-err></span>`), `error slot for ${id[1]}`);
      checks += 2;
    }
  }
  check(visible, 17, "visible form controls count");
  assert.ok(labHtml.includes('data-type="Seed"'), "rps has a hidden Seed argument");
  checks++;
  assert.ok(labHtml.includes('type="hidden" data-arg data-type="Seed"'), "Seed input is hidden and typed");
  checks++;
  assert.ok(labHtml.includes("data-fn=\"calc\"") && labHtml.includes("data-fn=\"play\"") && labHtml.includes("data-fn=\"collatz\""), "forms carry their Velith function names");
  checks++;
  assert.ok(index.includes('id="menuBtn"') && index.includes('aria-controls="mobileMenu"') && index.includes('aria-expanded="false"'), "home menu button has accessible state");
  checks++;
  assert.ok(index.includes('class="skip" href="#main"'), "skip link exists");
  checks++;
  assert.ok(index.includes('M2.5 3h4.7L12 12.2 16.8 3h4.7L14 21h-4z'), "top bar carries the Velith mark");
  checks++;
  assert.ok(homeCore.includes("Velith.boot()"), "home-core boots the Lab loader");
  checks++;
  assert.ok(index.includes("data-trainer"), "train panel is a live trainer");
  checks++;
  assert.ok(index.includes("data-train-stop") && index.includes("data-train-iter"), "train panel has Stop and iteration count");
  checks++;
  assert.ok(homeCore.includes('getElementById("lab")') && index.includes('id="lab"'), "Lab annex is wired in home-core");
  checks++;
  assert.ok(index.includes('href="design-system.html"'), "index links the design system");
  checks++;
}

// Design system tokens and controls live in one place.
for (const token of [
  "--serif:\"Instrument Serif\"",
  "--sans:\"Inter\"",
  "--mono:\"IBM Plex Mono\"",
  "--accent:#FF4B1F",
  "--on-accent:#0A0A0B",
  "--bg:#08080A",
  "[data-theme=\"light\"]",
  "--accent:#C43A10",
  "cubic-bezier(.16,1,.3,1)",
  "prefers-reduced-motion",
]) {
  assert.ok(css.includes(token), `style.css has design token ${token}`);
  checks++;
}
assert.ok(css.includes("min-height:44px"), "controls have 44px touch targets");
checks++;
assert.ok(css.includes("scrollbar-color") && css.includes("::-webkit-scrollbar"), "custom scrollbars exist");
checks++;

for (const msg of ["Use a number, for example ", "Use a whole number, for example ", "Fix the marked field, then run again."]) {
  assert.ok(loader.includes(msg), `loader has plain error text: ${msg}`);
  checks++;
}
assert.ok(loader.includes("localStorage.setItem(\"velith-theme\""), "loader saves the theme in localStorage");
checks++;
assert.ok(loader.includes("performance.now"), "loader measures real call time");
checks++;
assert.ok(loader.includes("fix the marked") === false, "no placeholder copy");
checks++;

// The design reference is in the repo and is the real design system.
const dsPath = join(root, "docs", "design-system.html");
assert.ok(existsSync(dsPath), "docs/design-system.html exists");
checks++;
const ds = readFileSync(dsPath, "utf8");
for (const needle of [
  "velith-tokens.css",
  "--accent:#FF4B1F",
  "Instrument Serif",
  "IBM Plex Mono",
  "A 4 px grid",
  "Say it straight.",
  "Scrollbars",
  "M5.6 4.5h6.6L16 15.1",
]) {
  assert.ok(ds.includes(needle), `design system contains ${needle}`);
  checks++;
}

// v0.13 todo CLI project, manifest, transcript and docs walkthrough.
{
  const todoDir = join(root, "examples", "todo");
  const manifest = readFileSync(join(todoDir, "velith.toml"), "utf8");
  const todoMain = readFileSync(join(todoDir, "src", "main.vel"), "utf8");
  const transcript = readFileSync(join(todoDir, "transcript.txt"), "utf8");
  for (const needle of ['name = "todo"', 'version = "0.1.0"', 'entry = "src/main.vel"', "[dependencies]"]) {
    assert.ok(manifest.includes(needle), `todo manifest has ${needle}`);
    checks++;
  }
  for (const needle of ["import std::io", "import std::json", "todo add <text...>", "todo list [all|open|done]", "todo done <id>", "todo remove <id>", "todo clear", "VELITH_TODO_FILE"]) {
    assert.ok(todoMain.includes(needle), `todo source has ${needle}`);
    checks++;
  }
  for (const needle of [
    "$ velith build",
    "wrote dist/todo",
    'Added: Pay rent',
    '#1 [ ] Buy milk',
    '#3 [x] Call Ada',
    'Done: Pay rent',
    'Already done: Call Ada',
    'Removed: Buy milk',
    'Cleared 3 items.',
    '[]',
  ]) {
    assert.ok(transcript.includes(needle), `todo transcript has ${needle}`);
    checks++;
  }
  const todoHtml = readFileSync(join(root, "docs", "todo.html"), "utf8");
  for (const needle of [
    "Todo CLI walkthrough",
    "examples/todo/",
    "velith.toml",
    "std/io",
    "std/json",
    "examples/todo/transcript.txt",
    'href="playground.html"',
    'href="index.html"',
    "Cleared 3 items.",
  ]) {
    assert.ok(todoHtml.includes(needle), `docs/todo.html has ${needle}`);
    checks++;
  }
  for (const page of ["index.html", "app.html", "budget.html", "playground.html"]) {
    assert.ok(readFileSync(join(root, "docs", page), "utf8").includes('href="todo.html"'), `${page} links the todo walkthrough`);
    checks++;
  }
  const jsonStdlib = readFileSync(join(root, "stdlib", "json.vel"), "utf8");
  for (const needle of ["enum Json", "fn parse(", "fn serialize(", "fn get(", "fn set(", "fn get_index(", "fn set_index(", "fn array_push("]) {
    assert.ok(jsonStdlib.includes(needle), `stdlib/json.vel has ${needle}`);
    checks++;
  }
  const budgets = readFileSync(join(root, "docs", "playground.html"), "utf8");
  assert.ok(!budgets.includes("six generated presets"), "playground copy does not say six presets");
  checks++;

  // v0.15 teaching page and new APIs.
  const errorsHtml = readFileSync(join(root, "docs", "errors.html"), "utf8");
  assert.ok(existsSync(join(root, "docs", "errors.html")), "docs/errors.html exists");
  checks++;
  for (const needle of [
    "Result&lt;T, E&gt;",
    "Option&lt;T&gt;",
    "fn half(n: Int) -&gt; Result&lt;Int, String&gt;",
    "7 -&gt; error: odd number",
    "error: must be positive",
    "even: 5",
    "panic: need a number: bad input at errors.vel:3",
    "json error: trailing comma in array at byte 3",
    "fallback: 0",
    "parse_int_or",
    "style.css",
    "Velith.initTheme()",
  ]) {
    assert.ok(errorsHtml.includes(needle), `errors.html contains ${needle}`);
    checks++;
  }
  assert.ok(errorsHtml.includes('href="index.html"') && errorsHtml.includes('href="playground.html"') && errorsHtml.includes('href="weather.html"'), "errors page links home, playground and weather");
  checks++;
  const indexHtmlErrors = readFileSync(join(root, "docs", "index.html"), "utf8");
  assert.ok(indexHtmlErrors.includes('href="errors.html"'), "index links the error handling guide");
  checks++;
  assert.ok(budgets.includes('href="errors.html"'), "playground links the error handling guide");
  checks++;
  assert.ok(loader.includes("parse_i64_ok") && loader.includes("parse_f64_ok") && loader.includes("panic:"), "loader has v0.15 parse and panic glue");
  checks++;
  assert.ok(loader.includes("res.status < 200 || res.status >= 300") && loader.includes('finishError("HTTP "'), "loader maps non-2xx to HTTP errors");
  checks++;
  const specErrors = readFileSync(join(root, "docs", "spec", "16-error-handling.md"), "utf8");
  for (const needle of ["Result and Option", "The `?` operator", "unwrap, expect and panic", "Fallible standard library calls", "fetch error path"]) {
    assert.ok(specErrors.includes(needle), `spec chapter 16 has ${needle}`);
    checks++;
  }

  // v0.18 packages page, live registry copy, real packages and transcript.
  assert.ok(existsSync(join(root, "docs", "packages.html")), "docs/packages.html exists");
  checks++;
  const packagesHtml = readFileSync(join(root, "docs", "packages.html"), "utf8");
  for (const needle of [
    "registry/index.json",
    'fetch("registry/index.json"',
    "velith add ",
    "velith publish",
    "velith install",
    "git-backed JSON index",
    "not a hosted service",
    "velith login",
    "dev-dependencies",
    "--skip-tests",
    "1.2.0-rc.1",
    "style.css",
    "Velith.initTheme()",
    "theme.js",
    "var(--accent)",
    "var(--mono)",
    "animation:rise",
    "prefers-reduced-motion",
    'href="index.html"',
    'href="playground.html"',
    "M5.6 4.5h6.6L16 15.1",
  ]) {
    assert.ok(packagesHtml.includes(needle), `packages.html contains ${needle}`);
    checks++;
  }
  assert.ok(index.includes('href="packages.html"'), "index links the packages page from the site rail");
  checks++;
  const registryIndexPath = join(root, "docs", "registry", "index.json");
  assert.ok(existsSync(registryIndexPath), "docs/registry/index.json is shipped with the site");
  checks++;
  assert.equal(readFileSync(registryIndexPath, "utf8"), readFileSync(join(root, "registry", "index.json"), "utf8"), "docs registry copy matches registry/");
  checks++;
  const registryIndex = JSON.parse(readFileSync(registryIndexPath, "utf8"));
  assert.equal(registryIndex.format, 1, "registry index format is 1");
  checks++;
  for (const pkgName of ["velith-text", "velith-stats"]) {
    assert.ok(registryIndex.packages[pkgName], `registry has ${pkgName}`);
    checks++;
    const versions = Object.keys(registryIndex.packages[pkgName].versions);
    assert.ok(versions.length >= 1, `${pkgName} has a published version`);
    checks++;
    const archive = join(root, "registry", registryIndex.packages[pkgName].versions[versions[0]].archive);
    assert.ok(existsSync(archive), `${pkgName} archive exists`);
    checks++;
  }
  const packagesTranscript = readFileSync(join(root, "examples", "packages", "transcript.txt"), "utf8");
  for (const needle of [
    "published velith-text 1.0.0",
    "published velith-stats 1.1.0",
    "added velith-text = \"^1.0.0\" in velith.toml",
    "installed 2 package(s) from velith.lock (fetched 2, cached 0)",
    "installed 2 package(s) from velith.lock (fetched 0, cached 2)",
    "wrote dist/report",
    "slug: the-quick-brown-fox-jumps-over-the-lazy-dog",
    "mean length: 3.88888888888889",
  ]) {
    assert.ok(packagesTranscript.includes(needle), `packages transcript has ${needle}`);
    checks++;
  }
  assert.ok(readFileSync(join(root, "docs", "index.html"), "utf8").includes('href="packages.html"'), "index rail links packages");
  checks++;
  // v0.26 getting started page, Start header link and README first-line link.
  const startHtml = readFileSync(join(root, "docs", "start.html"), "utf8");
  for (const needle of [
    "velith new hello",
    "velith run",
    "velith run --wasm",
    "velith run --wasm -- Velith",
    "--no-wasm-fallback",
    "scripts/install.ps1",
    "UNVERIFIED-WINDOWS",
    "velith new --list",
    "velith new hello-web --template web",
    "velith build --target wasm",
    "node serve.mjs",
    "Hello, world! This is hello.",
    "Hello from hello-web!",
    "curl -fsSL https://raw.githubusercontent.com/opencodepers/velith/main/scripts/install.sh | bash",
    "Windows is not tested",
    "data-copy",
    "st-rail",
    "st-panel",
  ]) {
    assert.ok(startHtml.includes(needle), `start.html contains ${needle}`);
    checks++;
  }
  const indexStart = readFileSync(join(root, "docs", "index.html"), "utf8");
  assert.ok(indexStart.includes('<a href="start.html">Documentation</a>') && indexStart.includes('href="learn.html"'), "home header links Documentation and home links Learn");
  checks++;
  assert.ok(readFileSync(join(root, "README.md"), "utf8").split("\n")[0].includes("https://opencodepers.github.io/velith/start.html"), "README first line links the getting started page");
  checks++;
}


// Canvas and animation (v0.64): drive docs/demos/flow.wasm against a stub 2D
// canvas and a fake requestAnimationFrame clock, and compile a small probe
// for buffered pixels and read-back.
{
  const ops = [];
  const makeCtx = (el) => ({
    canvas: el,
    set fillStyle(v) { ops.push(["fillStyle", typeof v === "string" ? v : "gradient"]); },
    set strokeStyle(v) { ops.push(["strokeStyle", v]); },
    set lineWidth(v) { ops.push(["lineWidth", v]); },
    set globalAlpha(v) { ops.push(["globalAlpha", v]); },
    set font(v) { ops.push(["font", v]); },
    set textAlign(v) { ops.push(["textAlign", v]); },
    save() { ops.push(["save"]); }, restore() { ops.push(["restore"]); },
    setTransform(...a) { ops.push(["setTransform", ...a]); },
    fillRect(...a) { ops.push(["fillRect", ...a]); }, strokeRect(...a) { ops.push(["strokeRect", ...a]); },
    beginPath() { ops.push(["beginPath"]); }, closePath() { ops.push(["closePath"]); },
    arc(...a) { ops.push(["arc", ...a]); }, fill() { ops.push(["fill"]); }, stroke() { ops.push(["stroke"]); },
    moveTo(...a) { ops.push(["moveTo", ...a]); }, lineTo(...a) { ops.push(["lineTo", ...a]); },
    translate(...a) { ops.push(["translate", ...a]); }, rotate(...a) { ops.push(["rotate", ...a]); }, scale(...a) { ops.push(["scale", ...a]); },
    fillText(...a) { ops.push(["fillText", ...a]); },
    createLinearGradient(...a) { ops.push(["createLinearGradient", ...a]); return { addColorStop(o, c) { ops.push(["stop", o, c]); } }; },
    createRadialGradient(...a) { ops.push(["createRadialGradient", ...a]); return { addColorStop(o, c) { ops.push(["stop", o, c]); } }; },
    rect(...a) { ops.push(["rect", ...a]); }, clip() { ops.push(["clip"]); },
    drawImage() { ops.push(["drawImage"]); },
    createImageData(w, h) { return { width: w, height: h, data: new Uint8ClampedArray(w * h * 4) }; },
    putImageData(img, x, y) { el.pixelData = Array.from(img.data); ops.push(["putImageData", img.width, img.height, x, y]); },
    getImageData(x, y, w, h) { return { width: w, height: h, data: new Uint8ClampedArray(el.pixelData.slice(0, w * h * 4)) }; },
  });
  const makeEl = (id) => ({
    id, listeners: {}, attrs: {}, textContent: "", style: {}, width: 0, height: 0, clientWidth: 0, clientHeight: 0,
    addEventListener(e, f) { (this.listeners[e] ||= []).push(f); },
    setAttribute(k, v) { this.attrs[k] = String(v); },
    getAttribute(k) { return this.attrs[k] ?? ""; },
    dispatch(type, ev = {}) { this.listeners[type]?.[0]?.(ev); },
    focus() {}, select() {}, setPointerCapture() {},
  });
  const canvas = makeEl("flow-canvas");
  canvas.clientWidth = 640; canvas.clientHeight = 360;
  canvas.getBoundingClientRect = () => ({ left: 10, top: 20, width: canvas.clientWidth, height: canvas.clientHeight });
  canvas.getContext = () => (canvas._ctx ||= makeCtx(canvas));
  const dom = { "flow-canvas": canvas };
  for (const id of ["flow-ms", "flow-fps", "flow-frames", "mode-flow", "mode-vortex", "mode-weave", "flow-pause", "flow-reset"]) dom[id] = makeEl(id);
  const doc = {
    getElementById(id) { return dom[id] || null; },
    createElement(tag) { const el = makeEl(tag); el.getContext = () => makeCtx(el); return el; },
  };
  let rafSeq = 0; const rafs = new Map();
  const opts = {
    document: doc, devicePixelRatio: 2,
    requestAnimationFrame(fn) { const id = ++rafSeq; rafs.set(id, fn); return id; },
    cancelAnimationFrame(id) { rafs.delete(id); }, now() { return 1000; },
  };
  const program = Velith.instantiate(readFileSync(join(root, "docs", "demos", "flow.wasm")), null, opts);
  program.run("main");
  check(canvas.width, 1280, "flow canvas backing width uses devicePixelRatio");
  check(canvas.height, 720, "flow canvas backing height uses devicePixelRatio");
  check(canvas.style.width, "640px", "flow canvas CSS width kept in pixels");
  check(rafs.size, 1, "flow starts one requestAnimationFrame loop");
  ops.length = 0;
  const step = (ts) => { for (const [id, fn] of [...rafs.entries()]) { rafs.delete(id); fn(ts); } };
  const take = () => ops.splice(0, ops.length);
  step(1000); const f1 = take();
  step(1016); const f2 = take();
  step(1033); take();
  step(1050); take();
  step(1066); const f6 = take();
  step(1083); take();
  assert.ok(f1.some((o) => o[0] === "fillRect" && o[1] === 0 && o[2] === 0 && o[3] === 640 && o[4] === 360), "flow fills the stage");
  assert.ok(f1.some((o) => o[0] === "createRadialGradient"), "flow paints a radial gradient");
  assert.ok(f1.filter((o) => o[0] === "beginPath").length >= 3 && f1.filter((o) => o[0] === "stroke").length >= 3, "flow strokes three trail groups per frame");
  assert.ok(f1.some((o) => o[0] === "fillText" && String(o[1]).includes("FLOW FIELD")), "flow draws the canvas label with text");
  assert.ok(f1.some((o) => o[0] === "arc" && o[3] === 1.35), "flow draws particle heads");
  assert.ok(JSON.stringify(f1) !== JSON.stringify(f2), "particles move between frames");
  check(dom["flow-frames"].textContent, "6", "frame counter updates from the real loop");
  assert.match(dom["flow-ms"].textContent, /^\d+(\.\d)? ms$/, "measured frame time is written to the page");
  assert.match(dom["flow-fps"].textContent, /^\d+$/, "measured frames per second is written to the page");
  canvas.dispatch("pointermove", { clientX: 110, clientY: 70, type: "pointermove" });
  step(1100);
  const f7 = take();
  assert.ok(f7.some((o) => o[0] === "arc" && o[1] === 100 && o[2] === 50 && o[3] > 16), "pointer move places the attractor ring under the pointer");
  dom["mode-vortex"].dispatch("click", { target: dom["mode-vortex"] });
  check(dom["mode-vortex"].attrs["aria-current"], "true", "mode button becomes current");
  check(dom["mode-flow"].attrs["aria-current"], "false", "old mode button is cleared");
  step(1117);
  const f8 = take();
  assert.ok(JSON.stringify(f7) !== JSON.stringify(f8), "changing the mode changes the drawn frame");
  dom["flow-pause"].dispatch("click", { target: dom["flow-pause"] });
  check(dom["flow-pause"].textContent, "Resume", "pause button toggles its label");
  check(dom["flow-pause"].attrs["aria-pressed"], "true", "pause button exposes aria-pressed");
  step(1133);
  const paused = take();
  step(1150);
  assert.equal(JSON.stringify(take()), JSON.stringify(paused), "paused frames keep the same particles");
  dom["mode-weave"].dispatch("click", { target: dom["mode-weave"] });
  dom["flow-pause"].dispatch("click", { target: dom["flow-pause"] });
  canvas.clientWidth = 390; canvas.clientHeight = 300;
  step(1167);
  check(canvas.width, 780, "resize sets backing width to CSS width times devicePixelRatio");
  check(canvas.height, 600, "resize sets backing height to CSS height times devicePixelRatio");
  check(canvas.style.width, "390px", "resize updates CSS width");
  const flowHtml = readFileSync(join(root, "docs", "flow.html"), "utf8");
  for (const needle of [
    "flow.wasm", "demos/flow.vel", "flow-ms", "flow-fps", "flow-frames", "flow-canvas",
    "mode-flow", "mode-vortex", "mode-weave", "flow-pause", "flow-reset",
    "What runs where", "No WebGL", "no shaders", "no offscreen workers", "no audio", "requestAnimationFrame",
  ]) {
    assert.ok(flowHtml.includes(needle), `flow.html contains ${needle}`);
    checks++;
  }
  assert.ok(!flowHtml.includes('href="flow.html"'), "flow.html does not link itself from the rail");
  checks++;
}

// Orbit wireframe (v0.66): drive docs/demos/orbit.wasm against a stub 2D
// canvas at a 390 px phone width, then check pointer, pause, reset and HTML.
{
  const ops = [];
  const makeCtx = (el) => ({
    canvas: el,
    set fillStyle(v) { ops.push(["fillStyle", typeof v === "string" ? v : "gradient"]); },
    set strokeStyle(v) { ops.push(["strokeStyle", v]); },
    set lineWidth(v) { ops.push(["lineWidth", v]); },
    set globalAlpha(v) { ops.push(["globalAlpha", v]); },
    set font(v) { ops.push(["font", v]); },
    set textAlign(v) { ops.push(["textAlign", v]); },
    save() { ops.push(["save"]); }, restore() { ops.push(["restore"]); },
    setTransform(...a) { ops.push(["setTransform", ...a]); },
    fillRect(...a) { ops.push(["fillRect", ...a]); }, strokeRect(...a) { ops.push(["strokeRect", ...a]); },
    beginPath() { ops.push(["beginPath"]); }, closePath() { ops.push(["closePath"]); },
    arc(...a) { ops.push(["arc", ...a]); }, fill() { ops.push(["fill"]); }, stroke() { ops.push(["stroke"]); },
    moveTo(...a) { ops.push(["moveTo", ...a]); }, lineTo(...a) { ops.push(["lineTo", ...a]); },
    translate(...a) { ops.push(["translate", ...a]); }, rotate(...a) { ops.push(["rotate", ...a]); }, scale(...a) { ops.push(["scale", ...a]); },
    fillText(...a) { ops.push(["fillText", ...a]); },
    createLinearGradient(...a) { ops.push(["createLinearGradient", ...a]); return { addColorStop(o, c) { ops.push(["stop", o, c]); } }; },
    createRadialGradient(...a) { ops.push(["createRadialGradient", ...a]); return { addColorStop(o, c) { ops.push(["stop", o, c]); } }; },
    rect(...a) { ops.push(["rect", ...a]); }, clip() { ops.push(["clip"]); },
    drawImage() { ops.push(["drawImage"]); },
    createImageData(w, h) { return { width: w, height: h, data: new Uint8ClampedArray(w * h * 4) }; },
    putImageData() {},
    getImageData(w, h) { return { width: w, height: h, data: new Uint8ClampedArray(w * h * 4) }; },
  });
  const makeEl = (id) => ({
    id, listeners: {}, attrs: {}, textContent: "", style: {}, width: 0, height: 0, clientWidth: 0, clientHeight: 0,
    addEventListener(e, f) { (this.listeners[e] ||= []).push(f); },
    setAttribute(k, v) { this.attrs[k] = String(v); },
    getAttribute(k) { return this.attrs[k] ?? ""; },
    dispatch(type, ev = {}) { this.listeners[type]?.[0]?.(ev); },
    focus() {}, select() {}, setPointerCapture() {},
  });
  const canvas = makeEl("orbit-canvas");
  canvas.clientWidth = 390; canvas.clientHeight = 300;
  canvas.getBoundingClientRect = () => ({ left: 10, top: 20, width: canvas.clientWidth, height: canvas.clientHeight });
  canvas.getContext = () => (canvas._ctx ||= makeCtx(canvas));
  const dom = { "orbit-canvas": canvas };
  for (const id of ["orbit-ms", "orbit-fps", "orbit-angle", "orbit-pause", "orbit-reset"]) dom[id] = makeEl(id);
  const doc = {
    getElementById(id) { return dom[id] || null; },
    createElement(tag) { const el = makeEl(tag); el.getContext = () => makeCtx(el); return el; },
  };
  let rafSeq = 0; const rafs = new Map();
  const opts = {
    document: doc, devicePixelRatio: 2,
    requestAnimationFrame(fn) { const id = ++rafSeq; rafs.set(id, fn); return id; },
    cancelAnimationFrame(id) { rafs.delete(id); }, now() { return 1000; },
  };
  const program = Velith.instantiate(readFileSync(join(root, "docs", "demos", "orbit.wasm")), null, opts);
  program.run("main");
  check(canvas.width, 780, "orbit canvas backing width fits 390 CSS px at DPR 2");
  check(canvas.height, 600, "orbit canvas backing height fits 300 CSS px at DPR 2");
  check(canvas.style.width, "390px", "orbit canvas CSS width stays at the 390 px screen width");
  check(rafs.size, 1, "orbit starts one requestAnimationFrame loop");
  ops.length = 0;
  const step = (ts) => { for (const [id, fn] of [...rafs.entries()]) { rafs.delete(id); fn(ts); } };
  const take = () => ops.splice(0, ops.length);
  step(1000); const f1 = take();
  step(1016); const f2 = take();
  assert.ok(f1.some((o) => o[0] === "fillRect" && o[1] === 0 && o[2] === 0 && o[3] === 390 && o[4] === 300), "orbit fills the 390x300 stage");
  checks++;
  assert.ok(f1.some((o) => o[0] === "createRadialGradient"), "orbit paints a radial gradient");
  checks++;
  assert.ok(f1.filter((o) => o[0] === "arc").length >= 104, "orbit draws the 8 cube corners and 96 cloud points");
  checks++;
  assert.ok(f1.filter((o) => o[0] === "stroke").length >= 12, "orbit strokes the 12 cube edges");
  checks++;
  assert.ok(f1.some((o) => o[0] === "fillText" && String(o[1]).includes("WIREFRAME CUBE")), "orbit draws the canvas label with text");
  checks++;
  assert.ok(JSON.stringify(f1) !== JSON.stringify(f2), "orbit rotates between idle frames");
  checks++;
  canvas.dispatch("pointermove", { clientX: 390, clientY: 40, type: "pointermove" });
  step(1033); const f3 = take();
  assert.ok(JSON.stringify(f2) !== JSON.stringify(f3), "pointer move turns the cube");
  checks++;
  dom["orbit-pause"].dispatch("click", { target: dom["orbit-pause"] });
  check(dom["orbit-pause"].textContent, "Resume", "orbit pause button toggles its label");
  check(dom["orbit-pause"].attrs["aria-pressed"], "true", "orbit pause button exposes aria-pressed");
  step(1050); const p1 = take();
  step(1066); const p2 = take();
  assert.equal(JSON.stringify(p1), JSON.stringify(p2), "paused orbit frames keep the same drawing");
  checks++;
  dom["orbit-reset"].dispatch("click", { target: dom["orbit-reset"] });
  dom["orbit-pause"].dispatch("click", { target: dom["orbit-pause"] });
  for (let k = 0; k < 5; k++) { step(1083 + k * 17); take(); }
  assert.match(dom["orbit-ms"].textContent, /^\d+(\.\d)? ms$/, "orbit writes measured frame time to the page");
  checks++;
  assert.match(dom["orbit-fps"].textContent, /^\d+$/, "orbit writes measured frames per second to the page");
  checks++;
  assert.match(dom["orbit-angle"].textContent, /^-?\d+°$/, "orbit writes the yaw angle to the page");
  checks++;
  const orbitHtml = readFileSync(join(root, "docs", "orbit.html"), "utf8");
  for (const needle of [
    "orbit.wasm", "demos/orbit.vel", "orbit-ms", "orbit-fps", "orbit-angle", "orbit-canvas",
    "orbit-pause", "orbit-reset", "What runs where", "No WebGL", "no shaders",
    "requestAnimationFrame", "list element assignment", "390 px", "style.css", 'href="flow.html"',
  ]) {
    assert.ok(orbitHtml.includes(needle), `orbit.html contains ${needle}`);
    checks++;
  }
  assert.ok(!orbitHtml.includes('href="orbit.html"'), "orbit.html does not link itself from the rail");
  checks++;
  const flowSource = readFileSync(join(root, "demos", "flow.vel"), "utf8");
  assert.ok(!flowSource.includes("set_f(") && !flowSource.includes("set_i("), "flow.vel has no remove_at/insert setter helpers");
  checks++;
  for (const needle of ["px[i] = nx", "py[i] = ny", "age[i] = age[i] + dt", "cells[4] = cells[4] * 0.94"]) {
    assert.ok(flowSource.includes(needle), `flow.vel uses element assignment ${needle}`);
    checks++;
  }
  const particlesSource = readFileSync(join(root, "benchmarks", "particles.vel"), "utf8");
  assert.ok(!particlesSource.includes("push(nx") && !particlesSource.includes("let nx: List<Float> = []"), "particles benchmark does not rebuild lists per step");
  checks++;
  for (const needle of ["x[i] = px", "y[i] = py", "vx[i] = ux", "vy[i] = uy", "var x: List<Float> = []"]) {
    assert.ok(particlesSource.includes(needle), `particles benchmark uses preallocated element assignment ${needle}`);
    checks++;
  }
  const flowHtml = readFileSync(join(root, "docs", "flow.html"), "utf8");
  assert.ok(flowHtml.includes("px[i] = nx") && !flowHtml.includes("set_f("), "flow.html excerpt shows the v0.66 element assignment loop");
  checks++;
  const indexHtml = readFileSync(join(root, "docs", "index.html"), "utf8");
  assert.ok(indexHtml.includes('href="orbit.html"'), "index rail links the orbit demo");
  checks++;
}

// Buffered pixels, read-back and the wider 2D surface, compiled from Velith.
{
  const src = `import web
fn main() {
    let c = web::canvas("probe")
    web::clear_canvas(c, "#08080A")
    let px: List<Int> = [4283171327, 16711808]
    web::blit_pixels(c, 2, 1, px, 3.0, 4.0, 1.0)
    let back = web::read_pixels(c, 0, 0, 2, 1)
    print(from_int(len(back)) + ":" + from_int(back[0]) + "," + from_int(back[1]))
    web::stroke_rect(c, 1.0, 2.0, 30.0, 20.0, web::rgba(242, 239, 231, 255))
    web::line(c, 0.0, 0.0, 10.0, 10.0, "#FF4B1F")
    let pts: List<Float> = [0.0, 0.0, 10.0, 5.0, 20.0, 0.0]
    web::polyline(c, pts, "#FF4B1F")
    web::fill_polygon(c, pts, "#FF4B1F")
    web::save(c)
    web::translate(c, 4.0, 5.0)
    web::rotate(c, 0.25)
    web::scale(c, 2.0, 2.0)
    web::set_linear_gradient(c, 0.0, 0.0, 10.0, 0.0, "#FF4B1F", "#08080A")
    web::clip_rect(c, 0.0, 0.0, 40.0, 40.0)
    web::restore(c)
    web::clip_reset(c)
    web::draw_image(c, "data:image/png;base64,AAAA", 0.0, 0.0, 8.0, 8.0)
    web::text(c, "hi", 5.0, 6.0, 12.0, "Inter, sans-serif", "#F2EFE7")
}`;
  const probeOps = [];
  const probeEl = {
    id: "probe", style: {}, width: 0, height: 0, clientWidth: 32, clientHeight: 16, listeners: {},
    addEventListener() {}, setAttribute() {}, getAttribute() { return ""; },
    getBoundingClientRect() { return { left: 0, top: 0, width: 32, height: 16 }; },
  };
  probeEl.getContext = () => ({
    set fillStyle(v) { probeOps.push(["fillStyle", typeof v === "string" ? v : "gradient"]); },
    set strokeStyle(v) { probeOps.push(["strokeStyle", v]); },
    set lineWidth(v) { probeOps.push(["lineWidth", v]); }, set globalAlpha(v) { probeOps.push(["globalAlpha", v]); },
    set font(v) { probeOps.push(["font", v]); }, set textAlign(v) { probeOps.push(["textAlign", v]); },
    save() { probeOps.push(["save"]); }, restore() { probeOps.push(["restore"]); }, setTransform() {},
    fillRect(...a) { probeOps.push(["fillRect", ...a]); }, strokeRect(...a) { probeOps.push(["strokeRect", ...a]); },
    beginPath() {}, closePath() {}, moveTo() {}, lineTo() {},
    arc(...a) { probeOps.push(["arc", ...a]); }, fill() { probeOps.push(["fill"]); }, stroke() { probeOps.push(["stroke"]); },
    translate(...a) { probeOps.push(["translate", ...a]); }, rotate(...a) { probeOps.push(["rotate", ...a]); }, scale(...a) { probeOps.push(["scale", ...a]); },
    fillText(...a) { probeOps.push(["fillText", ...a]); },
    createLinearGradient(...a) { probeOps.push(["createLinearGradient", ...a]); return { addColorStop(o, c) { probeOps.push(["stop", o, c]); } }; },
    createRadialGradient() { return { addColorStop() {} }; },
    rect(...a) { probeOps.push(["rect", ...a]); }, clip() { probeOps.push(["clip"]); },
    drawImage(...a) { probeOps.push(["drawImage", ...a]); },
    createImageData(w, h) { return { width: w, height: h, data: new Uint8ClampedArray(w * h * 4) }; },
    putImageData(img, x, y) { probeEl.pixelData = Array.from(img.data); probeOps.push(["putImageData", img.width, img.height, x, y]); },
    getImageData(x, y, w, h) { return { width: w, height: h, data: new Uint8ClampedArray((probeEl.pixelData || []).slice(0, w * h * 4)) }; },
  });
  const doc = { getElementById(id) { return id === "probe" ? probeEl : null; }, createElement() { return { style: {}, getContext: () => probeEl.getContext() }; } };
  const probeBytes = buildWasm("probe.vel", src);
  assert.ok(probeBytes.length > 0, "canvas probe compiles to Wasm");
  checks++;
  const out = [];
  class StubImage { set src(v) { this._src = v; this.width = 8; this.height = 8; if (this.onload) this.onload(); } get src() { return this._src; } }
  const prog = Velith.instantiate(probeBytes, (l) => out.push(l), { document: doc, devicePixelRatio: 1, Image: StubImage });
  prog.run("main");
  check(out.join(""), "2:4283171327,16711808", "blit_pixels puts packed RGBA pixels and read_pixels returns them");
  assert.ok(probeOps.some((o) => o[0] === "putImageData" && o[1] === 2 && o[2] === 1 && o[3] === 3 && o[4] === 4), "blit_pixels calls putImageData at x,y");
  checks++;
  for (const [kind, pred] of [
    ["strokeRect", (o) => o[1] === 1 && o[2] === 2 && o[3] === 30 && o[4] === 20],
    ["fillPolygon", (o) => o[0] === "fill"],
    ["polyline", (o) => o[0] === "stroke"],
    ["line", (o) => o[0] === "stroke"],
    ["save/restore", (o) => o[0] === "save" || o[0] === "restore"],
    ["translate", (o) => o[0] === "translate" && o[1] === 4 && o[2] === 5],
    ["rotate", (o) => o[0] === "rotate" && o[1] === 0.25],
    ["scale", (o) => o[0] === "scale" && o[1] === 2 && o[2] === 2],
    ["linear gradient", (o) => o[0] === "createLinearGradient"],
    ["clip rect", (o) => o[0] === "rect" && o[3] === 40 && o[4] === 40],
    ["drawImage", (o) => o[0] === "drawImage"],
    ["text", (o) => o[0] === "fillText" && o[1] === "hi" && o[2] === 5 && o[3] === 6],
  ]) {
    assert.ok(probeOps.some(pred), `canvas probe exercises ${kind}`);
    checks++;
  }
}

// WebGL lit cube (v0.67): drive docs/demos/gl.wasm against a stub WebGL 1
// context, then check shader error Result paths, pointer drag, pause, reset,
// HTML and CSS. Real GPU compilation and pixels are browser-only checks.
{
  const glOps = [];
  let failLink = false;
  const makeGl = () => ({
    createShader(kind) { const sh = { kind, source: "" }; glOps.push(["createShader", kind]); return sh; },
    shaderSource(shader, src) { shader.source = String(src); glOps.push(["shaderSource", shader.kind, String(src).includes("gl_Position") ? "vertex" : "fragment"]); },
    compileShader(shader) { glOps.push(["compileShader"]); },
    getShaderParameter(shader, pname) { return !shader.source.includes("bad shader"); },
    getShaderInfoLog() { return "ERROR: bad shader"; },
    deleteShader() { glOps.push(["deleteShader"]); },
    createProgram() { const p = { shaders: [] }; glOps.push(["createProgram"]); return p; },
    attachShader(program, shader) { program.shaders.push(shader); glOps.push(["attachShader"]); },
    linkProgram() { glOps.push(["linkProgram"]); },
    getProgramParameter() { return !failLink; },
    getProgramInfoLog() { return "ERROR: bad link"; },
    deleteProgram() {},
    useProgram() { glOps.push(["useProgram"]); },
    getAttribLocation(program, name) { return name === "a_normal" ? 1 : 0; },
    getUniformLocation(program, name) { return name; },
    createBuffer() { glOps.push(["createBuffer"]); return {}; },
    bindBuffer(target, buffer) { glOps.push(["bindBuffer", target]); },
    bufferData(target, data, usage) { glOps.push(["bufferData", target, data.length, usage]); },
    enableVertexAttribArray(loc) { glOps.push(["enableVertexAttribArray", loc]); },
    vertexAttribPointer(loc, size, type, norm, stride, off) { glOps.push(["vertexAttribPointer", loc, size, type, stride, off]); },
    uniformMatrix4fv(loc, transpose, data) { glOps.push(["uniformMatrix4fv", loc, Array.from(data)]); },
    uniform3f(loc, x, y, z) { glOps.push(["uniform3f", loc, x, y, z]); },
    drawElements(mode, count, type, off) { glOps.push(["drawElements", mode, count, type, off]); },
    drawArrays(mode, first, count) { glOps.push(["drawArrays", mode, first, count]); },
    viewport(x, y, w, h) { glOps.push(["viewport", x, y, w, h]); },
    clearColor(r, g, b, a) { glOps.push(["clearColor", r, g, b, a]); },
    clear(mask) { glOps.push(["clear", mask]); },
    enable(cap) { glOps.push(["enable", cap]); },
    disable(cap) { glOps.push(["disable", cap]); },
    depthFunc(f) { glOps.push(["depthFunc", f]); },
    polygonOffset(f, u) { glOps.push(["polygonOffset", f, u]); },
  });
  const makeEl = (id) => ({
    id, listeners: {}, attrs: {}, textContent: "", style: {}, width: 0, height: 0, clientWidth: 0, clientHeight: 0,
    addEventListener(e, f) { (this.listeners[e] ||= []).push(f); },
    setAttribute(k, v) { this.attrs[k] = String(v); },
    getAttribute(k) { return this.attrs[k] ?? ""; },
    dispatch(type, ev = {}) { this.listeners[type]?.[0]?.(ev); },
    focus() {}, select() {}, setPointerCapture() {},
  });
  const canvas = makeEl("gl-canvas");
  canvas.clientWidth = 390; canvas.clientHeight = 300;
  canvas.getBoundingClientRect = () => ({ left: 10, top: 20, width: canvas.clientWidth, height: canvas.clientHeight });
  let gl = null;
  canvas.getContext = (type) => {
    if (type === "webgl" || type === "experimental-webgl") return (gl ||= makeGl());
    return null;
  };
  const dom = { "gl-canvas": canvas };
  for (const id of ["gl-status", "gl-ms", "gl-fps", "gl-verts", "gl-pause", "gl-reset"]) dom[id] = makeEl(id);
  const doc = { getElementById(id) { return dom[id] || null; }, createElement(tag) { return makeEl(tag); } };
  let rafSeq = 0; const rafs = new Map();
  const opts = {
    document: doc, devicePixelRatio: 2,
    requestAnimationFrame(fn) { const id = ++rafSeq; rafs.set(id, fn); return id; },
    cancelAnimationFrame(id) { rafs.delete(id); }, now() { return 1000; },
  };
  const program = Velith.instantiate(readFileSync(join(root, "docs", "demos", "gl.wasm")), null, opts);
  assert.ok(program.has("main"), "gl has main export");
  program.run("main");
  assert.ok(dom["gl-status"].textContent.includes("WebGL ready"), "gl setup reports WebGL ready");
  checks++;
  check(canvas.width, 780, "gl canvas backing width fits 390 CSS px at DPR 2");
  check(canvas.height, 600, "gl canvas backing height fits 300 CSS px at DPR 2");
  check(rafs.size, 1, "gl starts one requestAnimationFrame loop");
  assert.ok(glOps.some((o) => o[0] === "viewport" && o[1] === 0 && o[2] === 0 && o[3] === 780 && o[4] === 600), "gl_resize sets the viewport to CSS size times DPR");
  checks++;
  assert.equal(glOps.filter((o) => o[0] === "createProgram").length, 2, "gl links two shader programs (solid and wire)");
  checks++;
  assert.equal(glOps.filter((o) => o[0] === "shaderSource" && o[2] === "vertex").length >= 2 && glOps.filter((o) => o[0] === "shaderSource" && o[2] === "fragment").length >= 2, true, "gl compiles vertex and fragment GLSL sources");
  checks++;
  assert.ok(glOps.some((o) => o[0] === "bufferData" && o[1] === 34962 && o[2] === 144), "gl uploads 24 interleaved cube vertices (144 floats)");
  checks++;
  assert.ok(glOps.some((o) => o[0] === "bufferData" && o[1] === 34963 && o[2] === 36), "gl uploads 36 triangle indices");
  checks++;
  assert.ok(glOps.some((o) => o[0] === "bufferData" && o[1] === 34962 && o[2] === 72), "gl uploads 24 wireframe line vertices (72 floats)");
  checks++;
  // First frame operations.
  const step = (ts) => { for (const [id, fn] of [...rafs.entries()]) { rafs.delete(id); fn(ts); } };
  const take = () => glOps.splice(0, glOps.length);
  step(1000); const f1 = take();
  step(1016); const f2 = take();
  assert.ok(f1.some((o) => o[0] === "enable" && o[1] === 2929) && f1.some((o) => o[0] === "depthFunc" && o[1] === 515), "gl enables depth testing");
  checks++;
  assert.ok(f1.some((o) => o[0] === "polygonOffset" && o[1] === 1 && o[2] === 1), "gl applies polygon offset for the wire overlay");
  checks++;
  assert.ok(f1.some((o) => o[0] === "clearColor" && o[1] === 0.031 && o[2] === 0.031 && o[3] === 0.039 && o[4] === 1) && f1.some((o) => o[0] === "clear" && o[1] === 16640), "gl clears colour and depth");
  checks++;
  assert.ok(f1.some((o) => o[0] === "drawElements" && o[1] === 4 && o[2] === 36 && o[3] === 5123 && o[4] === 0), "gl draws 36 indexed triangles");
  checks++;
  assert.ok(f1.some((o) => o[0] === "drawArrays" && o[1] === 1 && o[2] === 0 && o[3] === 24), "gl draws 24 wireframe line vertices");
  checks++;
  assert.ok(f1.some((o) => o[0] === "uniformMatrix4fv" && o[1] === "u_mvp" && o[2].length === 16) && f1.some((o) => o[0] === "uniformMatrix4fv" && o[1] === "u_model"), "gl sets mat4 uniforms");
  checks++;
  assert.ok(f1.some((o) => o[0] === "uniform3f" && o[1] === "u_light") && f1.some((o) => o[0] === "uniform3f" && o[1] === "u_color"), "gl sets vec3 uniforms");
  checks++;
  assert.ok(f1.some((o) => o[0] === "vertexAttribPointer" && o[1] === 0 && o[2] === 3 && o[4] === 24 && o[5] === 0) && f1.some((o) => o[0] === "vertexAttribPointer" && o[1] === 1 && o[5] === 12), "gl binds interleaved position and normal attributes with stride 24");
  checks++;
  const mvp1 = f1.filter((o) => o[0] === "uniformMatrix4fv" && o[1] === "u_mvp").map((o) => o[2]);
  const mvp2 = f2.filter((o) => o[0] === "uniformMatrix4fv" && o[1] === "u_mvp").map((o) => o[2]);
  assert.ok(JSON.stringify(mvp1) !== JSON.stringify(mvp2), "idle frames auto-spin the cube (mvp changes)");
  checks++;
  // Pointer drag: down then move changes rotation immediately.
  canvas.dispatch("pointerdown", { clientX: 200, clientY: 150, type: "pointerdown" });
  canvas.dispatch("pointermove", { clientX: 300, clientY: 175, type: "pointermove" });
  step(1033); const f3 = take();
  const mvp3 = f3.filter((o) => o[0] === "uniformMatrix4fv" && o[1] === "u_mvp").map((o) => o[2]);
  assert.ok(JSON.stringify(mvp2) !== JSON.stringify(mvp3), "pointer drag turns the cube");
  checks++;
  canvas.dispatch("pointerup", { clientX: 300, clientY: 175, type: "pointerup" });
  dom["gl-pause"].dispatch("click", { target: dom["gl-pause"] });
  check(dom["gl-pause"].textContent, "Resume", "gl pause button toggles its label");
  check(dom["gl-pause"].attrs["aria-pressed"], "true", "gl pause button exposes aria-pressed");
  step(1050); const p1 = take();
  step(1066); const p2 = take();
  assert.equal(JSON.stringify(p1), JSON.stringify(p2), "paused gl frames keep the same draw calls and uniforms");
  checks++;
  dom["gl-reset"].dispatch("click", { target: dom["gl-reset"] });
  dom["gl-pause"].dispatch("click", { target: dom["gl-pause"] });
  for (let k = 0; k < 5; k++) { step(1083 + k * 17); take(); }
  assert.match(dom["gl-ms"].textContent, /^\d+(\.\d)? ms$/, "gl writes measured frame time to the page");
  checks++;
  assert.match(dom["gl-fps"].textContent, /^\d+$/, "gl writes measured frames per second to the page");
  checks++;
  check(dom["gl-verts"].textContent, "24 verts", "gl writes the vertex count to the page");
  // Shader and program errors come back as Result::Err with the driver log.
  const probeHtml = 'import web\nfn main() {\n    let c = web::by_id("probe-gl")\n    let g = web::gl_context(c)\n    match web::gl_compile_shader(g, 0, "bad shader") {\n        Result::Ok(_) => print("ok"),\n        Result::Err(e) => print("err:" + e),\n    }\n    let vs = match web::gl_compile_shader(g, 0, "ok vs") {\n        Result::Ok(v) => v,\n        Result::Err(_) => 0,\n    }\n    let fs = match web::gl_compile_shader(g, 1, "ok fs") {\n        Result::Ok(v) => v,\n        Result::Err(_) => 0,\n    }\n    match web::gl_link_program(g, vs, fs) {\n        Result::Ok(_) => print("link ok"),\n        Result::Err(e) => print("link err:" + e),\n    }\n}\n';
  const probeCanvas = makeEl("probe-gl");
  failLink = true;
  probeCanvas.getContext = (type) => (type === "webgl" || type === "experimental-webgl" ? makeGl() : null);
  const probeDoc = { getElementById(id) { return id === "probe-gl" ? probeCanvas : null; }, createElement(tag) { return makeEl(tag); } };
  const probeBytes = buildWasm("glprobe.vel", probeHtml);
  const probeOut = [];
  const probe = Velith.instantiate(probeBytes, (line) => probeOut.push(line), { document: probeDoc, devicePixelRatio: 1 });
  probe.run("main");
  check(probeOut.join("|"), "err:ERROR: bad shader|link err:ERROR: bad link", "gl shader and link failures return Result::Err with the driver log text");
  failLink = false;
  const glHtml = readFileSync(join(root, "docs", "gl.html"), "utf8");
  for (const needle of [
    "gl.wasm", "demos/gl.vel", "gl-canvas", "gl-ms", "gl-fps", "gl-verts", "gl-pause", "gl-reset",
    "What runs where", "What only a real browser can check", "WebGL", "Result&lt;Int, String&gt;",
    "390", "std::mat4", "style.css", 'class="rail"', 'href="orbit.html"', 'href="canvas.html"',
  ]) {
    assert.ok(glHtml.includes(needle), `gl.html contains ${needle}`);
    checks++;
  }
  assert.ok(!glHtml.includes('href="gl.html"'), "gl.html does not link itself from the rail");
  checks++;
  const glSource = readFileSync(join(root, "demos", "gl.vel"), "utf8");
  for (const needle of [
    "web::gl_context", "web::gl_compile_shader", "web::gl_link_program", "web::gl_uniform_mat4",
    "web::gl_uniform_vec3", "web::gl_draw_indexed", "web::gl_draw_lines", "web::gl_upload_floats",
    "web::gl_upload_indices", "web::gl_depth_test", "web::gl_resize", "web::gl_polygon_offset",
    "m::mat4_perspective", "m::mat4_look_at", "m::mat4_rotate_y", "m::mat4_rotate_x", "m::mat4_mul",
  ]) {
    assert.ok(glSource.includes(needle), `gl.vel uses ${needle}`);
    checks++;
  }
  const glCss = readFileSync(join(root, "docs", "style.css"), "utf8");
  assert.ok(glCss.includes("#gl-canvas{display:block; width:100%; height:clamp(240px, 44vh, 380px)") && glCss.includes(".gl-hud{"), "gl CSS keeps the stage treatment and fluid width");
  checks++;
  assert.ok(readFileSync(join(root, "docs", "index.html"), "utf8").includes('href="gl.html"'), "index rail links gl.html");
  checks++;
  assert.ok(readFileSync(join(root, "README.md"), "utf8").includes("gl.html"), "README links the WebGL demo");
  checks++;
}

// WebGL instanced field (v0.69): drive docs/demos/glfield.wasm against a stub
// WebGL 1 context with ANGLE_instanced_arrays, textures, mipmaps, framebuffer
// and context loss/restore. Real GPU output, fps and real context loss are
// browser-only checks.
{
  const ops = [];
  let extPresent = true;
  let vaoPresent = true;
  let uintPresent = true;
  const makeGl = () => {
    let seq = 0;
    const ext = {
      vertexAttribDivisorANGLE(loc, d) { ops.push(["vertexAttribDivisorANGLE", loc, d]); },
      drawElementsInstancedANGLE(mode, count, type, off, instances) { ops.push(["drawElementsInstancedANGLE", mode, count, type, off, instances]); },
    };
    const vaoExt = {
      createVertexArrayOES() { const v = { kind: "vao", id: ++seq }; ops.push(["createVertexArrayOES", v.id]); return v; },
      bindVertexArrayOES(v) { ops.push(["bindVertexArrayOES", v ? v.id : 0]); },
      deleteVertexArrayOES(v) { ops.push(["deleteVertexArrayOES", v ? v.id : 0]); },
    };
    return {
      createShader(kind) { const sh = { kind, source: "" }; ops.push(["createShader", kind]); return sh; },
      shaderSource(shader, src) { shader.source = String(src); ops.push(["shaderSource", shader.kind, String(src).includes("gl_Position") ? "vertex" : "fragment"]); },
      compileShader() { ops.push(["compileShader"]); },
      getShaderParameter(shader) { return !shader.source.includes("bad shader"); },
      getShaderInfoLog() { return "ERROR: bad shader"; },
      deleteShader() { ops.push(["deleteShader"]); },
      createProgram() { const p = { shaders: [] }; ops.push(["createProgram"]); return p; },
      attachShader(program, shader) { program.shaders.push(shader); ops.push(["attachShader"]); },
      linkProgram() { ops.push(["linkProgram"]); },
      getProgramParameter() { return true; },
      getProgramInfoLog() { return "ERROR: bad link"; },
      deleteProgram(p) { ops.push(["deleteProgram"]); },
      useProgram() { ops.push(["useProgram"]); },
      getAttribLocation(program, name) { return name === "a_normal" ? 1 : name === "a_inst" ? 2 : name === "a_uv" ? 1 : 0; },
      getUniformLocation(program, name) { return name; },
      createBuffer() { ops.push(["createBuffer"]); return { kind: "buffer", id: ++seq }; },
      bindBuffer(target, buffer) { ops.push(["bindBuffer", target]); },
      bufferData(target, data, usage) { ops.push(["bufferData", target, data.length, usage]); },
      enableVertexAttribArray(loc) { ops.push(["enableVertexAttribArray", loc]); },
      vertexAttribPointer(loc, size, type, norm, stride, off) { ops.push(["vertexAttribPointer", loc, size, type, stride, off]); },
      uniformMatrix4fv(loc, transpose, data) { ops.push(["uniformMatrix4fv", loc, Array.from(data)]); },
      uniform3f(loc, x, y, z) { ops.push(["uniform3f", loc, x, y, z]); },
      uniform1f(loc, value) { ops.push(["uniform1f", loc, value]); },
      uniform1i(loc, value) { ops.push(["uniform1i", loc, value]); },
      drawElements(mode, count, type, off) { ops.push(["drawElements", mode, count, type, off]); },
      drawArrays(mode, first, count) { ops.push(["drawArrays", mode, first, count]); },
      viewport(x, y, w, h) { ops.push(["viewport", x, y, w, h]); },
      clearColor(r, g, b, a) { ops.push(["clearColor", r, g, b, a]); },
      clear(mask) { ops.push(["clear", mask]); },
      enable(cap) { ops.push(["enable", cap]); },
      disable(cap) { ops.push(["disable", cap]); },
      depthFunc(f) { ops.push(["depthFunc", f]); },
      polygonOffset(f, u) { ops.push(["polygonOffset", f, u]); },
      getExtension(name) { ops.push(["getExtension", name]); if (name === "ANGLE_instanced_arrays") return extPresent ? ext : null; if (name === "OES_vertex_array_object") return vaoPresent ? vaoExt : null; if (name === "OES_element_index_uint") return uintPresent ? {} : null; return null; },
      activeTexture(unit) { ops.push(["activeTexture", unit]); },
      createTexture() { ops.push(["createTexture"]); return { kind: "texture", id: ++seq }; },
      bindTexture(target, tex) { ops.push(["bindTexture", target, tex ? tex.id : 0]); },
      pixelStorei(pname, value) { ops.push(["pixelStorei", pname, value]); },
      texImage2D(target, level, ifmt, a, b, c, d, e, f) { if (arguments.length === 6) { ops.push(["texImage2DImage", target, level, ifmt, c && c.width, c && c.height]); } else { ops.push(["texImage2D", target, level, ifmt, a, b, c, d, e, f ? f.length : 0, f ? Array.from(f.slice(0, 4)) : null]); } },
      texParameteri(target, pname, param) { ops.push(["texParameteri", target, pname, param]); },
      generateMipmap(target) { ops.push(["generateMipmap", target]); },
      createFramebuffer() { ops.push(["createFramebuffer"]); return { kind: "framebuffer", id: ++seq }; },
      bindFramebuffer(target, fb) { ops.push(["bindFramebuffer", target, fb ? fb.id : 0]); },
      framebufferTexture2D(target, attachment, textarget, tex, level) { ops.push(["framebufferTexture2D", target, attachment, textarget, tex ? tex.id : 0, level]); },
      createRenderbuffer() { ops.push(["createRenderbuffer"]); return { kind: "renderbuffer", id: ++seq }; },
      bindRenderbuffer(target, rb) { ops.push(["bindRenderbuffer", target, rb ? rb.id : 0]); },
      renderbufferStorage(target, fmt, w, h) { ops.push(["renderbufferStorage", target, fmt, w, h]); },
      framebufferRenderbuffer(target, attachment, rbtarget, rb) { ops.push(["framebufferRenderbuffer", target, attachment, rbtarget, rb ? rb.id : 0]); },
      checkFramebufferStatus(target) { ops.push(["checkFramebufferStatus", target]); return 36053; },
      readPixels(x, y, w, h, format, type, px) { ops.push(["readPixels", x, y, w, h, format, type]); if (px) { px[0] = 128; px[1] = 64; px[2] = 32; px[3] = 255; } },
      deleteFramebuffer(fb) { ops.push(["deleteFramebuffer"]); },
      deleteRenderbuffer(rb) { ops.push(["deleteRenderbuffer"]); },
      deleteTexture(tex) { ops.push(["deleteTexture"]); },
      deleteBuffer(buf) { ops.push(["deleteBuffer"]); },
    };
  };
  const makeEl = (id) => ({
    id, listeners: {}, attrs: {}, textContent: "", style: {}, width: 0, height: 0, clientWidth: 0, clientHeight: 0,
    addEventListener(e, f) { (this.listeners[e] ||= []).push(f); },
    setAttribute(k, v) { this.attrs[k] = String(v); },
    getAttribute(k) { return this.attrs[k] ?? ""; },
    dispatch(type, ev = {}) { for (const f of this.listeners[type] || []) f(ev); },
    focus() {}, select() {}, setPointerCapture() {},
  });
  const canvas = makeEl("glfield-canvas");
  canvas.clientWidth = 390; canvas.clientHeight = 300;
  canvas.getBoundingClientRect = () => ({ left: 10, top: 20, width: canvas.clientWidth, height: canvas.clientHeight });
  let gl = null;
  canvas.getContext = (type) => {
    if (type === "webgl" || type === "experimental-webgl") return (gl ||= makeGl());
    return null;
  };
  const dom = { "glfield-canvas": canvas };
  for (const id of ["gf-status", "gf-ms", "gf-fps", "gf-count", "gf-path", "gf-objects", "gf-tex", "gf-pixel", "gf-vao-stats", "gf-pause", "gf-reset", "gf-bench"]) dom[id] = makeEl(id);
  const doc = { getElementById(id) { return dom[id] || null; }, createElement(tag) { return makeEl(tag); } };
  let rafSeq = 0; const rafs = new Map();
  class FakeImage {
    constructor() { this.width = 64; this.height = 64; }
    set src(url) { ops.push(["imageSrc", String(url)]); if (this.onload) this.onload(); }
  }
  const opts = {
    document: doc, devicePixelRatio: 2, Image: FakeImage,
    requestAnimationFrame(fn) { const id = ++rafSeq; rafs.set(id, fn); return id; },
    cancelAnimationFrame(id) { rafs.delete(id); }, now() { return 1000; },
  };
  const program = Velith.instantiate(readFileSync(join(root, "docs", "demos", "glfield.wasm")), null, opts);
  program.run("main");
  const setupOps = ops.splice(0, ops.length);
  assert.ok(dom["gf-status"].textContent.includes("WebGL field ready: 5000 instances via ANGLE_instanced_arrays + VAO + Uint32"), "glfield setup reports 5000 instances and the extension path");
  checks++;
  assert.ok(dom["gf-status"].textContent.includes("post effect on (FBO 320x240)"), "glfield setup reports the framebuffer post effect");
  checks++;
  check(canvas.width, 780, "glfield canvas backing width fits 390 CSS px at DPR 2");
  check(canvas.height, 600, "glfield canvas backing height fits 300 CSS px at DPR 2");
  check(rafs.size, 1, "glfield starts one requestAnimationFrame loop");
  check(dom["gf-count"].textContent, "5000 inst", "glfield readout starts at the drawn instance count");
  check(dom["gf-path"].textContent, "ANGLE_instanced_arrays + VAO + Uint32", "glfield readout shows the instancing path");
  assert.ok(setupOps.some((o) => o[0] === "getExtension" && o[1] === "ANGLE_instanced_arrays"), "glfield asks for ANGLE_instanced_arrays");
  checks++;
  assert.ok(setupOps.some((o) => o[0] === "getExtension" && o[1] === "OES_vertex_array_object") && setupOps.some((o) => o[0] === "getExtension" && o[1] === "OES_element_index_uint"), "glfield asks for VAO and 32-bit index extensions on WebGL 1");
  checks++;
  assert.ok(setupOps.some((o) => o[0] === "createVertexArrayOES") && setupOps.some((o) => o[0] === "bindVertexArrayOES") && setupOps.some((o) => o[0] === "vertexAttribDivisorANGLE" && o[1] === 2 && o[2] === 1), "glfield creates and binds VAOs and captures the instance divisor once at setup");
  checks++;
  assert.ok(setupOps.filter((o) => o[0] === "deleteShader").length === 6 && setupOps.some((o) => o[0] === "imageSrc" && o[1] === "assets/glfield-ground.png") && setupOps.some((o) => o[0] === "texImage2DImage" && o[4] === 64 && o[5] === 64), "glfield deletes six shaders and loads the ground image file");
  checks++;
  assert.equal(setupOps.filter((o) => o[0] === "createProgram").length, 3, "glfield compiles three programs (cube, ground, post)");
  checks++;
  assert.ok(setupOps.filter((o) => o[0] === "bufferData" && o[1] === 34962 && o[2] === 144).length === 1, "glfield uploads 24 cube vertices (144 floats)");
  checks++;
  assert.ok(setupOps.some((o) => o[0] === "bufferData" && o[1] === 34963 && o[2] === 36), "glfield uploads 36 cube indices");
  checks++;
  assert.ok(setupOps.some((o) => o[0] === "bufferData" && o[1] === 34962 && o[2] === 30), "glfield uploads the 6-vertex textured ground quad (30 floats)");
  checks++;
  assert.ok(setupOps.some((o) => o[0] === "bufferData" && o[1] === 34962 && o[2] === 15000), "glfield uploads 5,000 instance offsets (15000 floats)");
  checks++;
  assert.ok(setupOps.some((o) => o[0] === "bufferData" && o[1] === 34962 && o[2] === 24), "glfield uploads the 6-vertex full-screen post quad (24 floats)");
  checks++;
  assert.ok(setupOps.some((o) => o[0] === "texImage2D" && o[4] === 64 && o[5] === 64 && o[9] === 16384 && JSON.stringify(o[10]) === "[106,59,44,255]"), "glfield uploads 64x64 RGBA ground pixels from packed ints");
  checks++;
  assert.ok(setupOps.some((o) => o[0] === "texParameteri" && o[2] === 10241 && o[3] === 9987) && setupOps.some((o) => o[0] === "texParameteri" && o[2] === 10240 && o[3] === 9729), "glfield sets linear mipmap filtering on the ground texture");
  checks++;
  assert.equal(setupOps.filter((o) => o[0] === "texParameteri" && o[2] === 10242 && o[3] === 10497).length, 1, "glfield sets repeat wrap on the ground texture");
  checks++;
  assert.equal(setupOps.filter((o) => o[0] === "texParameteri" && o[2] === 10242 && o[3] === 33071).length, 2, "glfield sets clamp wrap on the target and extra textures");
  checks++;
  assert.ok(setupOps.some((o) => o[0] === "generateMipmap" && o[1] === 3553), "glfield generates ground mipmaps");
  checks++;
  assert.ok(setupOps.some((o) => o[0] === "texImage2D" && o[4] === 320 && o[5] === 240 && o[9] === 0), "glfield allocates a 320x240 render texture with no pixel data");
  checks++;
  assert.ok(setupOps.some((o) => o[0] === "framebufferTexture2D" && o[2] === 36064), "glfield attaches the colour texture to the framebuffer");
  checks++;
  assert.ok(setupOps.some((o) => o[0] === "renderbufferStorage" && o[2] === 33189 && o[3] === 320 && o[4] === 240) && setupOps.some((o) => o[0] === "framebufferRenderbuffer" && o[2] === 36096), "glfield attaches a 320x240 depth renderbuffer");
  checks++;
  assert.ok(setupOps.some((o) => o[0] === "checkFramebufferStatus"), "glfield checks framebuffer completeness");
  checks++;
  assert.ok(setupOps.some((o) => o[0] === "bindFramebuffer" && o[2] === 0), "glfield leaves the default framebuffer bound after setup");
  checks++;
  // Frames with the extension path.
  const step = (ts) => { for (const [id, fn] of [...rafs.entries()]) { rafs.delete(id); fn(ts); } };
  const take = () => ops.splice(0, ops.length);
  step(1000); const f1 = take();
  step(1016); const f2 = take();
  assert.ok(f1.some((o) => o[0] === "bindFramebuffer" && o[2] !== 0) && f1.some((o) => o[0] === "viewport" && o[1] === 0 && o[3] === 320 && o[4] === 240), "glfield renders the scene into the 320x240 framebuffer");
  checks++;
  assert.ok(f1.some((o) => o[0] === "drawArrays" && o[1] === 4 && o[2] === 0 && o[3] === 6), "glfield draws the textured ground quad");
  checks++;
  const instCall = f1.find((o) => o[0] === "drawElementsInstancedANGLE");
  assert.ok(instCall && instCall[1] === 4 && instCall[2] === 36 && instCall[3] === 5125 && instCall[4] === 0 && instCall[5] === 5000, "glfield draws 36 Uint32 indexed triangles for 5,000 instances in one extension call");
  checks++;
  assert.ok(f1.some((o) => o[0] === "bindVertexArrayOES" && o[1] !== 0) && !f1.some((o) => o[0] === "vertexAttribPointer"), "glfield binds VAOs in frames instead of re-specifying attributes");
  checks++;
  assert.ok(f1.some((o) => o[0] === "uniform1f" && o[1] === "u_time") && f1.some((o) => o[0] === "uniform3f" && o[1] === "u_offset" && o[2] === 0 && o[3] === 0 && o[4] === 0), "glfield sets u_time and zero u_offset on the extension path");
  checks++;
  assert.ok(f1.some((o) => o[0] === "uniform1i" && o[1] === "u_tex" && o[2] === 0) && f1.some((o) => o[0] === "uniform1i" && o[1] === "u_scene" && o[2] === 0), "glfield binds the ground and scene samplers to texture unit 0");
  checks++;
  assert.ok(f1.some((o) => o[0] === "enable" && o[1] === 2929) && f1.some((o) => o[0] === "disable" && o[1] === 2929), "glfield enables depth for the scene and disables it for the post quad");
  checks++;
  assert.equal(f1.filter((o) => o[0] === "drawArrays" && o[1] === 4 && o[3] === 6).length, 2, "glfield draws ground and post quad as two 6-vertex arrays");
  checks++;
  assert.ok(f1.some((o) => o[0] === "viewport" && o[3] === 780 && o[4] === 600) && f1.some((o) => o[0] === "bindFramebuffer" && o[2] === 0), "glfield switches back to the default framebuffer at canvas size for the post pass");
  checks++;
  assert.ok(JSON.stringify(f1) !== JSON.stringify(f2), "glfield frames change with idle auto-rotate and drift");
  checks++;
  canvas.dispatch("pointerdown", { clientX: 200, clientY: 150 });
  canvas.dispatch("pointermove", { clientX: 360, clientY: 230 });
  step(1033); const f3 = take();
  assert.ok(JSON.stringify(f2) !== JSON.stringify(f3), "pointer drag orbits the camera");
  checks++;
  canvas.dispatch("pointerup", { clientX: 360, clientY: 230 });
  dom["gf-pause"].dispatch("click", { target: dom["gf-pause"] });
  check(dom["gf-pause"].textContent, "Resume", "glfield pause button toggles its label");
  check(dom["gf-pause"].attrs["aria-pressed"], "true", "glfield pause button exposes aria-pressed");
  step(1050); const p1 = take();
  step(1066); const p2 = take();
  assert.equal(JSON.stringify(p1), JSON.stringify(p2), "paused glfield frames keep the same draw calls and uniforms");
  checks++;
  dom["gf-reset"].dispatch("click", { target: dom["gf-reset"] });
  dom["gf-pause"].dispatch("click", { target: dom["gf-pause"] });
  for (let k = 0; k < 5; k++) { step(1083 + k * 17); take(); }
  assert.match(dom["gf-ms"].textContent, /^\d+(\.\d)? ms$/, "glfield writes measured frame time to the page");
  checks++;
  assert.match(dom["gf-fps"].textContent, /^\d+$/, "glfield writes measured frames per second to the page");
  checks++;
  assert.equal(dom["gf-count"].textContent, "5000 inst", "glfield readout count matches the 5000 submitted instances");
  checks++;
  assert.equal(dom["gf-path"].textContent, "ANGLE_instanced_arrays + VAO + Uint32", "glfield readout names the extension path");
  checks++;
  assert.ok(/^\d+ objects$/.test(dom["gf-objects"].textContent) && parseInt(dom["gf-objects"].textContent, 10) > 0, "glfield reports the live GL object count");
  checks++;
  assert.equal(dom["gf-tex"].textContent, "image file", "glfield reports the image-file ground texture after it loads");
  checks++;
  assert.ok(/^\d+$/.test(dom["gf-pixel"].textContent) && dom["gf-pixel"].textContent === "8405024", "glfield reports the pixel read back from the framebuffer (128,64,32 packed RGB)");
  checks++;
  dom["gf-bench"].dispatch("click", { target: dom["gf-bench"] });
  for (let k = 0; k < 45; k++) { step(k * 17 + 1); take(); }
  assert.ok(/VAO bench, 400 draws\/frame: off \d+(\.\d+)? ms, on \d+(\.\d+)? ms\./.test(dom["gf-vao-stats"].textContent), `glfield VAO bench measures real frame deltas in the stub clock (saw ${dom["gf-vao-stats"].textContent})`);
  checks++;
  // Context lost: host prevents default and clears handles; Velith skips draws.
  let prevented = false;
  canvas.dispatch("webglcontextlost", { preventDefault() { prevented = true; } });
  assert.equal(prevented, true, "glfield preventDefaults webglcontextlost");
  checks++;
  assert.ok(dom["gf-status"].textContent.includes("context lost"), "glfield status reports the lost context");
  checks++;
  take();
  step(1200); const lostFrame = take();
  assert.equal(lostFrame.length, 0, "glfield performs no WebGL calls while the context is lost");
  checks++;
  // Context restored: host clears state, Velith rebuilds all programs and textures.
  canvas.dispatch("webglcontextrestored", {});
  const restoredOps = take();
  assert.ok(dom["gf-status"].textContent.includes("restored") && dom["gf-status"].textContent.includes("scene rebuilt"), "glfield status reports the rebuilt scene after restore");
  checks++;
  assert.equal(restoredOps.filter((o) => o[0] === "createProgram").length, 3, "glfield recreates three programs after restore");
  checks++;
  assert.ok(restoredOps.some((o) => o[0] === "getExtension" && o[1] === "ANGLE_instanced_arrays") && restoredOps.some((o) => o[0] === "texImage2D" && o[4] === 64), "glfield reacquires instancing and re-uploads textures after restore");
  checks++;
  step(1233); const afterRestore = take();
  assert.ok(afterRestore.some((o) => o[0] === "drawElementsInstancedANGLE" && o[3] === 5125 && o[5] === 5000), "glfield draws the 5000 instances again after restore");
  checks++;
  // Fallback probe: no extension -> gl_instancing_path 0 and drawElements loop;
  // 1x1 solid texture, texture/framebuffer creation and disposal calls.
  extPresent = false;
  const probeHtml = 'import web\nfn main() {\n    let c = web::by_id("probe-inst")\n    let g = web::gl_context(c)\n    print(str(web::gl_instancing_path(g)))\n    let b = web::gl_buffer(g)\n    web::gl_upload_indices(g, b, [0, 1, 2])\n    web::gl_draw_indexed_instanced(g, b, 3, 4)\n    web::gl_delete_buffer(g, b)\n    let t = web::gl_texture(g)\n    web::gl_texture_solid(g, t, 1.0, 0.5, 0.0, 1.0)\n    web::gl_delete_texture(g, t)\n    let rt = web::gl_texture(g)\n    web::gl_texture_image(g, rt, 8, 8)\n    let fb = web::gl_framebuffer(g, rt)\n    print(str(fb > 0))\n    web::gl_delete_framebuffer(g, fb)\n    web::gl_delete_texture(g, rt)\n}\n';
  const probeCanvas = makeEl("probe-inst");
  probeCanvas.getContext = (type) => (type === "webgl" || type === "experimental-webgl" ? makeGl() : null);
  const probeDoc = { getElementById(id) { return id === "probe-inst" ? probeCanvas : null; }, createElement(tag) { return makeEl(tag); } };
  const probeBytes = buildWasm("glfield_probe.vel", probeHtml);
  const probeOut = [];
  const probe = Velith.instantiate(probeBytes, (line) => probeOut.push(line), { document: probeDoc, devicePixelRatio: 1 });
  take();
  probe.run("main");
  const probeOps = take();
  check(probeOut.join("|"), "0|true", "gl_instancing_path reports the fallback and the framebuffer probe succeeds");
  assert.equal(probeOps.filter((o) => o[0] === "drawElements" && o[1] === 4 && o[2] === 3).length, 4, "gl_draw_indexed_instanced falls back to one drawElements call per instance");
  checks++;
  assert.ok(!probeOps.some((o) => o[0] === "drawElementsInstancedANGLE"), "fallback path never calls drawElementsInstancedANGLE");
  checks++;
  assert.ok(probeOps.some((o) => o[0] === "texImage2D" && o[4] === 1 && o[5] === 1 && JSON.stringify(o[10]) === "[255,128,0,255]"), "gl_texture_solid uploads a 1x1 RGBA colour");
  checks++;
  assert.ok(probeOps.some((o) => o[0] === "deleteBuffer") && probeOps.some((o) => o[0] === "deleteTexture") && probeOps.some((o) => o[0] === "deleteFramebuffer") && probeOps.some((o) => o[0] === "deleteRenderbuffer"), "disposal calls reach WebGL for buffers, textures and framebuffers");
  checks++;
  extPresent = true;
  // Page, source and CSS checks.
  const gfHtml = readFileSync(join(root, "docs", "glfield.html"), "utf8");
  for (const needle of [
    "glfield.wasm", "demos/glfield.vel", "glfield-canvas", "gf-ms", "gf-fps", "gf-count", "gf-path",
    "gf-pause", "gf-reset", "What runs where", "What only a real browser can check", "WebGL",
    "ANGLE_instanced_arrays", "fallback draw loop", "texture", "framebuffer", "context loss", "post effect",
    "390", "std::mat4", "mat4_inverse", "mat4_normal", "style.css", 'class="rail"', 'href="gl.html"',
  ]) {
    assert.ok(gfHtml.includes(needle), `glfield.html contains ${needle}`);
    checks++;
  }
  assert.ok(!gfHtml.includes('href="glfield.html"'), "glfield.html does not link itself from the rail");
  checks++;
  const gfSource = readFileSync(join(root, "demos", "glfield.vel"), "utf8");
  for (const needle of [
    "web::gl_texture_rgba", "web::gl_texture_filter", "web::gl_texture_wrap", "web::gl_texture_mipmaps",
    "web::gl_framebuffer", "web::gl_bind_framebuffer", "web::gl_viewport", "web::gl_instancing_path",
    "web::gl_vertex_attrib_divisor", "web::gl_draw_indexed_instanced", "web::gl_draw_indexed",
    "web::gl_is_context_lost", "webglcontextlost", "webglcontextrestored", "5000",
    "web::gl_uniform_float", "web::gl_texture_unit", "web::gl_delete_texture",
    "web::gl_api_level", "web::gl_has_uint_indices", "web::gl_upload_indices32",
    "web::gl_vertex_array", "web::gl_bind_vertex_array", "web::gl_delete_shader",
    "web::gl_object_count", "web::gl_framebuffer_extra", "web::gl_read_pixel",
    "web::gl_texture_image_file", "web::gl_texture_file_state", "gf-bench", "gf-vao-stats",
  ]) {
    assert.ok(gfSource.includes(needle), `glfield.vel uses ${needle}`);
    checks++;
  }
  const gfCss = readFileSync(join(root, "docs", "style.css"), "utf8");
  assert.ok(gfCss.includes("#glfield-canvas{display:block; width:100%; height:clamp(240px, 44vh, 380px)"), "glfield CSS keeps the stage treatment and fluid width");
  checks++;
  assert.ok(readFileSync(join(root, "docs", "index.html"), "utf8").includes('href="glfield.html"'), "index rail links glfield.html");
  checks++;
  assert.ok(readFileSync(join(root, "README.md"), "utf8").includes("glfield.html"), "README links the WebGL field demo");
  checks++;
}

assert.equal(checks, EXPECTED_SUITE_CHECKS.demos, `demo check count ${checks} does not match scripts/doc_counts.mjs=${EXPECTED_SUITE_CHECKS.demos}`);
console.log(`demo checks passed (${checks} assertions).`);
