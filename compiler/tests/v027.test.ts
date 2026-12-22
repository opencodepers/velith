// v0.27 tests: Wasm-only run path, no-compiler fallback, io::args and clear io errors.
import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildWasm, runWasmBytes } from "../src/driver.ts";

const CLI = fileURLToPath(new URL("../src/cli.ts", import.meta.url));
const ROOT = fileURLToPath(new URL("../../", import.meta.url));

function runCli(args: string[], cwd: string, env: Record<string, string> = {}) {
  const r = spawnSync(process.execPath, [CLI, ...args], {
    cwd,
    encoding: "utf8",
    env: { ...process.env, ...env },
  });
  if (r.error) throw r.error;
  return { status: r.status, stdout: r.stdout ?? "", stderr: r.stderr ?? "" };
}

test("v0.27 run --wasm matches native for the cli template with args and no C compiler", () => {
  const dir = mkdtempSync(join(tmpdir(), "velith-v027-cli-"));
  try {
    const emptyBin = join(dir, "empty-bin");
    mkdirSync(emptyBin);
    const env = { VELITH_HOME: join(dir, "home") };
    const made = runCli(["new", "cli-app"], dir, env);
    assert.equal(made.status, 0, made.stderr);
    const app = join(dir, "cli-app");

    const nativeDefault = runCli(["run"], app, env);
    assert.equal(nativeDefault.status, 0, nativeDefault.stderr);
    const wasmDefault = runCli(["run", "--wasm"], app, { ...env, PATH: emptyBin, CC: "" });
    assert.equal(wasmDefault.status, 0, wasmDefault.stderr);
    assert.equal(wasmDefault.stdout, nativeDefault.stdout);
    assert.equal(wasmDefault.stdout, "Hello, world! This is cli-app.\n");

    const nativeArgs = runCli(["run", "--", "Ada", "two words"], app, env);
    assert.equal(nativeArgs.status, 0, nativeArgs.stderr);
    const wasmArgs = runCli(["run", "--wasm", "--", "Ada", "two words"], app, { ...env, PATH: emptyBin, CC: "" });
    assert.equal(wasmArgs.status, 0, wasmArgs.stderr);
    assert.equal(wasmArgs.stdout, nativeArgs.stdout);
    assert.equal(wasmArgs.stdout, "Hello, Ada! This is cli-app.\n");
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("v0.27 run --wasm matches native for the lib template", () => {
  const dir = mkdtempSync(join(tmpdir(), "velith-v027-lib-"));
  try {
    const emptyBin = join(dir, "empty-bin");
    mkdirSync(emptyBin);
    const env = { VELITH_HOME: join(dir, "home") };
    const made = runCli(["new", "lib-app", "--template", "lib"], dir, env);
    assert.equal(made.status, 0, made.stderr);
    const app = join(dir, "lib-app");

    const nativeRun = runCli(["run"], app, env);
    assert.equal(nativeRun.status, 0, nativeRun.stderr);
    const wasmRun = runCli(["run", "--wasm"], app, { ...env, PATH: emptyBin, CC: "" });
    assert.equal(wasmRun.status, 0, wasmRun.stderr);
    assert.equal(wasmRun.stdout, nativeRun.stdout);
    assert.equal(wasmRun.stdout, "Hello, Velith! This is lib-app.\n");
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("v0.27 run without a C compiler falls back to Wasm with a clear note, unless disabled", () => {
  const dir = mkdtempSync(join(tmpdir(), "velith-v027-fallback-"));
  try {
    const emptyBin = join(dir, "empty-bin");
    mkdirSync(emptyBin);
    const env = { VELITH_HOME: join(dir, "home") };
    const made = runCli(["new", "fallback-app"], dir, env);
    assert.equal(made.status, 0, made.stderr);
    const app = join(dir, "fallback-app");
    const noCompiler = { ...env, PATH: emptyBin, CC: "" };

    const fallback = runCli(["run", "--", "Zed"], app, noCompiler);
    assert.equal(fallback.status, 0, fallback.stderr);
    assert.equal(fallback.stdout, "Hello, Zed! This is fallback-app.\n");
    assert.match(fallback.stderr, /no C compiler found; running with the Wasm back end/);
    assert.match(fallback.stderr, /--no-wasm-fallback/);

    const refused = runCli(["run", "--no-wasm-fallback", "--", "Zed"], app, noCompiler);
    assert.equal(refused.status, 1);
    assert.match(refused.stderr, /E0402/);
    assert.match(refused.stderr, /no C compiler was found/);
    assert.doesNotMatch(refused.stderr, /running with the Wasm back end/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("v0.27 Wasm io::args receives program args; other std/io calls fail clearly", () => {
  const dir = mkdtempSync(join(tmpdir(), "velith-v027-io-"));
  try {
    const argsSource = 'import std::io\n\nfn main() {\n    print(join(io::args(), "|"))\n}\n';
    const bytes = buildWasm("args.vel", argsSource);
    const out: string[] = [];
    runWasmBytes(bytes, (_kind, text) => out.push(text), { args: ["one", "two words"] });
    assert.deepEqual(out, ["one|two words"]);

    const env = { VELITH_HOME: join(dir, "home") };
    const envPath = join(dir, "env.vel");
    writeFileSync(envPath, 'import std::io\n\nfn main() {\n    print(io::env("HOME"))\n}\n', "utf8");
    const envErr = runCli(["run", "--wasm", envPath], dir, env);
    assert.equal(envErr.status, 1);
    assert.match(envErr.stderr, /E0401/);
    assert.match(envErr.stderr, /the `io` module works only in native builds/);
    assert.match(envErr.stderr, /Wasm backend supports only io::args/);

    const readPath = join(dir, "read.vel");
    writeFileSync(readPath, 'import std::io\n\nfn main() {\n    print(io::read_file("x").unwrap())\n}\n', "utf8");
    const readErr = runCli(["run", "--wasm", readPath], dir, env);
    assert.equal(readErr.status, 1);
    assert.match(readErr.stderr, /E0401/);
    assert.match(readErr.stderr, /Wasm backend supports only io::args/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("v0.27 Windows installer script carries the Linux installer behaviour", () => {
  const ps1 = readFileSync(join(ROOT, "scripts", "install.ps1"), "utf8");
  for (const needle of [
    "Node.js 24",
    ".velith\\share\\velith-",
    ".velith\\bin",
    "velith.cmd",
    "Path",
    "velith-v$Version.zip",
    "Expand-Archive",
  ]) {
    assert.ok(ps1.includes(needle), `install.ps1 contains ${needle}`);
  }
});
