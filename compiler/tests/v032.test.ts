// v0.32 tests: std/time, std/math, std/format and the money app data.
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { test } from "node:test";
import { completionsAt, CompletionKind } from "../src/analysis.ts";
import { buildWasm } from "../src/driver.ts";
import { CompileError, formatDiagnostic } from "../src/diagnostics.ts";
import { runVelith, runVelithWasm, errorCode, wasmErrorCode } from "./helpers.ts";

const root = fileURLToPath(new URL("../../", import.meta.url));
const read = (rel: string) => readFileSync(new URL(`../../${rel}`, import.meta.url), "utf8");

function lines(stdout: string): string[] {
  return stdout.endsWith("\n") ? stdout.slice(0, -1).split("\n") : stdout.split("\n");
}

function assertBoth(source: string, expected: string[], name = "v032.vel"): void {
  const native = runVelith(source, name);
  assert.equal(native.status, 0, native.stderr + "\n" + native.cSource.slice(0, 2000));
  assert.deepEqual(lines(native.stdout), expected, "native output");
  const wasm = runVelithWasm(source, name);
  assert.deepEqual(wasm.output, expected, "Wasm output");
}

test("v0.32 std/time gives the same date helpers on C and Wasm and a working elapsed clock", () => {
  const src = `import std::time as time

fn main() {
    print(time::iso_date(0))
    print(time::iso_date(time::days_from_date(1969, 12, 31)))
    print(time::iso_date(time::days_from_date(2024, 2, 29)))
    let days = time::days_from_date(2024, 2, 29)
    let (y, m, d) = time::date_from_days(days)
    print(from_int(y) + "-" + from_int(m) + "-" + from_int(d))
    print(from_int(time::weekday(0)))
    print(from_int(time::weekday(days)))
    print(time::pad_left(7, 3))
    print(time::pad_left(-7, 3))
    print(time::pad2(7))
    let (h, mi, s) = time::split_duration(3725)
    print(time::pad2(h) + ":" + time::pad2(mi) + ":" + time::pad2(s))
    let startSecs = time::now_secs()
    print(to_string(startSecs > 1700000000))
    print(to_string(time::elapsed_secs(startSecs) >= 0))
    let startMs = time::now_ms()
    print(to_string(startMs > 1700000000000))
    print(to_string(time::elapsed_ms(startMs) >= 0))
}
`;
  assertBoth(src, [
    "1970-01-01",
    "1969-12-31",
    "2024-02-29",
    "2024-2-29",
    "4",
    "4",
    "007",
    "-007",
    "07",
    "01:02:05",
    "true",
    "true",
    "true",
    "true",
  ]);
});

test("v0.32 time::sleep_ms works in native builds and Wasm rejects it with E0401", () => {
  const src = `import std::time as time

fn main() {
    let start = time::now_ms()
    time::sleep_ms(20)
    let waited = time::elapsed_ms(start)
    if waited < 10 {
        print("too short")
    } else {
        print("slept " + to_string(waited >= 10))
    }
}
`;
  const native = runVelith(src, "v032_sleep.vel");
  assert.equal(native.status, 0, native.stderr);
  assert.deepEqual(lines(native.stdout), ["slept true"]);

  assert.equal(wasmErrorCode(src, "v032_sleep.vel"), "E0401");
  try {
    buildWasm("v032_sleep.vel", src);
    assert.fail("Wasm should reject time::sleep_ms");
  } catch (e) {
    assert.ok(e instanceof CompileError);
    const text = formatDiagnostic(e.diag, src);
    assert.match(text, /time::sleep_ms/);
    assert.match(text, /works only in native builds/);
  }

  const importOnly = `import std::time as time

fn main() {
    print(time::iso_date(0))
}
`;
  assert.deepEqual(runVelithWasm(importOnly, "v032_time_import.vel").output, ["1970-01-01"]);
});

test("v0.32 std/math has the same numeric results on C and Wasm", () => {
  const src = `import std::format as fmt
import std::math as math

fn main() {
    print(fmt::format_fixed(math::sqrt(2.0), 6))
    print(fmt::format_fixed(math::pow(2.0, 10.0), 6))
    print(fmt::format_fixed(math::exp(1.0), 6))
    print(fmt::format_fixed(math::log(math::exp(1.0)), 6))
    print(fmt::format_fixed(math::log10(1000.0), 6))
    print(fmt::format_fixed(math::sin(0.0), 6))
    print(fmt::format_fixed(math::cos(0.0), 6))
    print(fmt::format_fixed(math::tan(0.0), 6))
    print(fmt::format_fixed(math::floor(-1.5), 6))
    print(fmt::format_fixed(math::ceil(1.2), 6))
    print(fmt::format_fixed(math::round(2.5), 6))
    print(fmt::format_fixed(math::round(-2.5), 6))
    print(fmt::format_fixed(math::trunc(-1.9), 6))
    print(from_int(math::min(3, 5)))
    print(fmt::format_fixed(math::max(3.5, 5.5), 6))
    print(from_int(math::clamp(15, 0, 10)))
    print(fmt::format_fixed(math::clamp(-1.5, 0.0, 10.0), 6))
    print(fmt::format_fixed(math::abs(-2.5), 6))
    print(from_int(math::abs(-4)))
    print(fmt::format_fixed(math::sign(-2.0), 6))
    print(from_int(math::sign(9)))
    print(fmt::format_fixed(math::hypot(3.0, 4.0), 6))
    print(fmt::format_fixed(math::PI, 6))
    print(fmt::format_fixed(math::E, 6))
}
`;
  assertBoth(src, [
    "1.414214",
    "1024.000000",
    "2.718282",
    "1.000000",
    "3.000000",
    "0.000000",
    "1.000000",
    "0.000000",
    "-2.000000",
    "2.000000",
    "3.000000",
    "-3.000000",
    "-1.000000",
    "3",
    "5.500000",
    "10",
    "0.000000",
    "2.500000",
    "4",
    "-1.000000",
    "1",
    "5.000000",
    "3.141593",
    "2.718282",
  ]);
});

test("v0.32 std/format gives decimal-safe fixed, grouped, percent and rounded text on C and Wasm", () => {
  const src = `import std::format as fmt

fn main() {
    print(fmt::format_fixed(0.1 + 0.2, 2))
    print(fmt::format_fixed(2.675, 2))
    print(fmt::format_fixed(-2.675, 2))
    print(fmt::format_fixed(1234.5, 2))
    print(fmt::format_thousands(1234.5, 2))
    print(fmt::format_grouped(1234.5, 2, "_"))
    print(fmt::format_percent(0.075, 2))
    print(fmt::format_fixed(fmt::round_half_up(2.675, 2), 2))
    print(fmt::format_fixed(0.0, 2))
    print(fmt::format_fixed(-0.001, 2))
    print(fmt::format_thousands(-1234567.891, 2))
    print(fmt::format_fixed(12.0, 0))
}
`;
  assertBoth(src, [
    "0.30",
    "2.68",
    "-2.68",
    "1234.50",
    "1,234.50",
    "1_234.50",
    "7.50%",
    "2.68",
    "0.00",
    "0.00",
    "-1,234,567.89",
    "12",
  ]);
});

test("v0.32 LSP completion lists the new stdlib modules and constants", () => {
  const mathItems = completionsAt("probe.vel", "import std::math as math\nfn main() {\n    math::\n}\n", { line: 2, character: 10 }, null);
  assert.ok(mathItems.some((it) => it.label === "math::exp" && it.kind === CompletionKind.Function), "math::exp is a function");
  assert.ok(mathItems.some((it) => it.label === "math::PI" && it.kind === CompletionKind.Constant), "math::PI is a constant");
  assert.ok(mathItems.some((it) => it.label === "math::hypot"), "math::hypot is listed");
  const timeItems = completionsAt("probe.vel", "import std::time as time\nfn main() {\n    time::\n}\n", { line: 2, character: 10 }, null);
  for (const name of ["now_ms", "now_secs", "elapsed_ms", "iso_date", "split_duration", "sleep_ms"]) {
    assert.ok(timeItems.some((it) => it.label === `time::${name}`), `time::${name} is listed`);
  }
  const fmtText = "import std::format as fmt\nfn main() {\n    fmt::\n}\n";
  const formatItems = completionsAt("probe.vel", fmtText, { line: 2, character: 9 }, null);
  assert.ok(formatItems.some((it) => it.label === "fmt::format_fixed" && it.kind === CompletionKind.Function), "fmt::format_fixed is listed under its alias");
  const genText = "import std::math as math\nfn main() {\n    \n}\n";
  const general = completionsAt("probe.vel", genText, { line: 2, character: 4 }, null);
  assert.ok(!general.some((it) => it.label.startsWith("__")), "hidden time builtins are not listed in general completion");
});

test("v0.32 money app, page and stdlib sources are present and documented", () => {
  const pkg = JSON.parse(read("compiler/package.json"));
  assert.equal(pkg.version, "0.64.0");
  const builtText = read("docs/built-data.js");
  const built = JSON.parse(builtText.slice(builtText.indexOf("{"), builtText.lastIndexOf(";")));
  assert.equal(built.version, pkg.version);
  const money = built.entries.find((e: any) => e.id === "money");
  assert.ok(money, "built gallery has the money entry");
  assert.equal(money.live.href, "money.html");
  assert.ok(money.sources.some((s: any) => s.path === "demos/money.vel"));
  assert.ok(existsSync(fileURLToPath(new URL("../../docs/money.html", import.meta.url))));
  assert.ok(existsSync(fileURLToPath(new URL("../../docs/demos/money.wasm", import.meta.url))));
  assert.match(read("docs/money.html"), /demos\/money\.wasm/);
  assert.match(read("docs/index.html"), /href="money\.html"/);
  assert.match(read("docs/built.html"), /href="money\.html"/);
  for (const f of ["stdlib/time.vel", "stdlib/format.vel", "compiler/src/math.ts"]) {
    assert.ok(existsSync(fileURLToPath(new URL(`../../${f}`, import.meta.url))), `${f} exists`);
  }
});
