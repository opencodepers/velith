#!/usr/bin/env node
// Velith command line: check, run, build, emit-c, fmt, lint, test.

import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { basename, dirname, join, relative, resolve } from "node:path";
import { CompileError, err, formatDiagnostic } from "./diagnostics.ts";
import { VERSION, buildNative, buildWasm, defaultOutput, emitC, readSource, runNative } from "./driver.ts";
import type { CCompiler } from "./driver.ts";
import { collectVelithFiles } from "./files.ts";
import { formatSource } from "./formatter.ts";
import { formatLintDiagnostic, lintSource } from "./linter.ts";
import { loadProject, projectForFile } from "./manifest.ts";
import type { ModuleLoadOptions } from "./modules.ts";
import { runTestFile } from "./test_runner.ts";

const USAGE = `Velith compiler v${VERSION}

Usage:
  velith init <name>                              Make a new project with velith.toml
  velith check [file.vel]                         Type-check a program or the current project
  velith run [file.vel] [-- args...]              Build and run a native program or project
  velith build [file.vel] [-o <out>]              Build a native binary or project
  velith build --target wasm [file.vel] [-o <out.wasm>]
                                                  Build a WebAssembly module
  velith emit-c [file.vel]                        Print the generated C
  velith fmt [--check] [file|dir ...]             Format Velith files in place
  velith lint [--deny] [file|dir ...]             Report lint warnings
  velith test [--filter <text>] [file|dir ...]    Run #[test] functions on both back ends
  velith --version                                Print the version
  velith --help                                   Show this help

Project mode:
  With no file, check, run and build read velith.toml in the current folder or
  a parent folder. The entry file comes from the manifest and build writes
  dist/<name> (or dist/<name>.wasm for --target wasm) in the project folder.
  Path dependencies from [dependencies] resolve imports by package name and
  from each dependency entry folder. Arguments after -- go to the program
  when you run with: velith run -- args...

Options:
  --check          For fmt: list files that would change and exit 1 (no writes)
  --deny           For lint: treat warnings as errors (exit 1)
  --filter <text>  For test: run only tests whose name contains text
`;

interface Options {
  command: string;
  paths: string[];
  output?: string;
  target: "native" | "wasm";
  check: boolean;
  deny: boolean;
  filter?: string;
  programArgs: string[];
  help: boolean;
  version: boolean;
}

function parseArgs(argv: string[]): Options {
  const opts: Options = { command: "", paths: [], target: "native", check: false, deny: false, programArgs: [], help: false, version: false };
  const positional: string[] = [];
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i]!;
    if (a === "--") {
      opts.programArgs = argv.slice(i + 1);
      break;
    }
    if (a === "--help" || a === "-h") opts.help = true;
    else if (a === "--version" || a === "-V") opts.version = true;
    else if (a === "--check") opts.check = true;
    else if (a === "--deny") opts.deny = true;
    else if (a === "--filter") {
      const v = argv[++i];
      if (v === undefined) throw err("E0405", "option `--filter` needs a value", pos(), 8, "for example `--filter add`");
      opts.filter = v;
    } else if (a.startsWith("--filter=")) {
      opts.filter = a.slice("--filter=".length);
    } else if (a === "-o" || a === "--output") {
      const v = argv[++i];
      if (v === undefined) throw err("E0405", `option \`${a}\` needs a value`, pos(), a.length, "for example `-o program`");
      opts.output = v;
    } else if (a === "--target") {
      const v = argv[++i];
      if (v !== "native" && v !== "wasm") {
        throw err("E0405", `unknown target \`${v ?? ""}\``, pos(), 6, "known targets are `native` and `wasm`");
      }
      opts.target = v;
    } else if (a.startsWith("-") && a !== "-") {
      throw err("E0405", `unknown option \`${a}\``, pos(), a.length, "run `velith --help` to see the options");
    } else {
      positional.push(a);
    }
  }
  if (opts.command === "" && positional.length > 0) opts.command = positional.shift()!;
  opts.paths = positional;
  return opts;
}

function pos() {
  return { file: "<cli>", line: 1, col: 1, offset: 0 };
}

function fail(e: unknown, source: string | null): number {
  if (e instanceof CompileError) {
    let text = source ?? "";
    if (source === null && e.diag.pos.file && e.diag.pos.file !== "<cli>" && existsSync(e.diag.pos.file)) {
      try {
        text = readFileSync(e.diag.pos.file, "utf8");
      } catch {
        text = "";
      }
    }
    process.stderr.write(formatDiagnostic(e.diag, text) + "\n");
    return 1;
  }
  const msg = e instanceof Error ? e.message : String(e);
  process.stderr.write(`internal error: ${msg}\n`);
  return 2;
}

function displayPath(abs: string): string {
  const rel = relative(process.cwd(), abs);
  return rel === "" ? "." : rel;
}

function singleFile(opts: Options): string | null {
  if (opts.paths.length === 0) {
    fail(err("E0405", `command \`${opts.command}\` needs a source file`, pos(), opts.command.length, `for example \`velith ${opts.command} main.vel\``), null);
    return null;
  }
  if (opts.paths.length > 1) {
    fail(err("E0405", `unexpected argument \`${opts.paths[1]}\``, pos(), opts.paths[1]!.length, "one source file per command"), null);
    return null;
  }
  return opts.paths[0]!;
}

function main(argv: string[]): number {
  let opts: Options;
  try {
    opts = parseArgs(argv);
  } catch (e) {
    return fail(e, null);
  }
  if (opts.version) {
    process.stdout.write(`velith ${VERSION}\n`);
    return 0;
  }
  if (opts.help || opts.command === "" || opts.command === "help") {
    process.stdout.write(USAGE);
    return opts.command === "" && !opts.help ? 1 : 0;
  }
  const known = ["init", "check", "run", "build", "emit-c", "fmt", "lint", "test"];
  if (!known.includes(opts.command)) {
    return fail(err("E0405", `unknown command \`${opts.command}\``, pos(), opts.command.length, "run `velith --help` to see the commands"), null);
  }

  if (opts.command === "init") return runInit(opts);
  if (opts.command === "fmt") return runFmt(opts);
  if (opts.command === "lint") return runLint(opts);
  if (opts.command === "test") return runTest(opts);

  let file: string;
  let modules: ModuleLoadOptions | undefined;
  let projectName: string | null = null;
  let projectDir: string | null = null;
  let source: string | null = null;
  try {
    if (opts.paths.length === 0) {
      // Project mode: read velith.toml from the current folder or a parent.
      const project = loadProject(process.cwd());
      file = project.root.entry;
      modules = project.modules;
      projectName = project.root.name;
      projectDir = project.root.dir;
    } else {
      const fileOpt = singleFile(opts);
      if (fileOpt === null) return 1;
      file = fileOpt;
      modules = projectForFile(file)?.modules;
    }
    source = readSource(file);
    switch (opts.command) {
      case "check": {
        // compileSource throws on any error.
        emitC(file, source, modules);
        return 0;
      }
      case "run": {
        const code = runNative(file, source, opts.programArgs, modules);
        return code;
      }
      case "build": {
        const wasm = opts.target === "wasm";
        const out = opts.output ?? (projectName !== null && projectDir !== null
          ? join(projectDir, "dist", projectName + (wasm ? ".wasm" : process.platform === "win32" ? ".exe" : ""))
          : defaultOutput(file, wasm));
        const absOut = resolve(out);
        mkdirSync(dirname(absOut), { recursive: true });
        if (wasm) {
          const bytes = buildWasm(file, source, modules);
          writeFileSync(absOut, bytes);
          process.stdout.write(`wrote ${displayPath(absOut)} (${bytes.length} bytes)\n`);
        } else {
          const r: { compiler: CCompiler | string } = buildNative(file, source, absOut, modules);
          process.stdout.write(`wrote ${displayPath(absOut)} (compiled with ${typeof r.compiler === "string" ? r.compiler : r.compiler.command})\n`);
        }
        return 0;
      }
      case "emit-c": {
        process.stdout.write(emitC(file, source, modules));
        return 0;
      }
    }
    return 0;
  } catch (e) {
    return fail(e, source);
  }
}

function runInit(opts: Options): number {
  if (opts.paths.length !== 1) {
    return fail(err("E0405", "`velith init` needs one project name", pos(), 4, "for example `velith init todo`"), null);
  }
  const raw = opts.paths[0]!;
  const dir = resolve(raw);
  const name = basename(dir);
  if (!/^[A-Za-z0-9_-]+$/.test(name) || name === "." || name === "..") {
    return fail(err("E0405", `bad project name \`${raw}\``, pos(), raw.length, "use letters, digits, `_` or `-`"), null);
  }
  if (existsSync(dir)) {
    if (!statSync(dir).isDirectory()) {
      return fail(err("E0407", `\`${raw}\` already exists and is not a folder`, pos(), raw.length, "choose a new folder name"), null);
    }
    if (readdirSync(dir).length > 0) {
      return fail(err("E0407", `folder \`${raw}\` already exists and is not empty`, pos(), raw.length, "choose a new folder name or remove its files"), null);
    }
  }
  const srcDir = join(dir, "src");
  mkdirSync(srcDir, { recursive: true });
  const manifestPath = join(dir, "velith.toml");
  const mainPath = join(srcDir, "main.vel");
  const manifest = `name = "${name}"\nversion = "0.1.0"\nentry = "src/main.vel"\n\n[dependencies]\n`;
  const mainSource = `fn main() {\n    print("Hello from ${name}!")\n}\n`;
  writeFileSync(manifestPath, manifest, "utf8");
  writeFileSync(mainPath, mainSource, "utf8");
  process.stdout.write(`created ${displayPath(manifestPath)}\n`);
  process.stdout.write(`created ${displayPath(mainPath)}\n`);
  process.stdout.write(`\nNext steps:\n  cd ${displayPath(dir)}\n  velith run\n`);
  return 0;
}

function runFmt(opts: Options): number {
  let files: string[];
  try {
    files = collectVelithFiles(opts.paths.length > 0 ? opts.paths : ["."]);
  } catch (e) {
    return fail(e, null);
  }
  let changed = 0;
  for (const file of files) {
    let source: string;
    try {
      source = readFileSync(file, "utf8");
    } catch {
      return fail(err("E0404", `cannot read file \`${displayPath(file)}\``, { file: displayPath(file), line: 1, col: 1, offset: 0 }), null);
    }
    let formatted: string;
    try {
      formatted = formatSource(displayPath(file), source);
    } catch (e) {
      return fail(e, source);
    }
    if (formatted === source) continue;
    changed++;
    if (opts.check) {
      process.stdout.write(`would format ${displayPath(file)}\n`);
    } else {
      writeFileSync(file, formatted, "utf8");
      process.stdout.write(`formatted ${displayPath(file)}\n`);
    }
  }
  if (opts.check) {
    if (changed > 0) {
      process.stdout.write(`${changed} file(s) would change.\n`);
      return 1;
    }
    process.stdout.write(`${files.length} file(s) already formatted.\n`);
    return 0;
  }
  if (changed === 0) process.stdout.write(`All ${files.length} file(s) already formatted.\n`);
  return 0;
}

function runLint(opts: Options): number {
  let files: string[];
  try {
    files = collectVelithFiles(opts.paths.length > 0 ? opts.paths : ["."]);
  } catch (e) {
    return fail(e, null);
  }
  let count = 0;
  let parseErrors = 0;
  for (const file of files) {
    let source: string;
    try {
      source = readFileSync(file, "utf8");
    } catch {
      return fail(err("E0404", `cannot read file \`${displayPath(file)}\``, { file: displayPath(file), line: 1, col: 1, offset: 0 }), null);
    }
    let diags;
    try {
      diags = lintSource(displayPath(file), source);
    } catch (e) {
      parseErrors++;
      fail(e, source);
      continue;
    }
    for (const d of diags) {
      process.stdout.write(formatLintDiagnostic(d, source, opts.deny) + "\n\n");
      count++;
    }
  }
  if (parseErrors > 0) return 1;
  if (count === 0) {
    process.stdout.write(`lint passed (${files.length} file(s)).\n`);
    return 0;
  }
  if (opts.deny) {
    process.stdout.write(`lint failed: ${count} warning(s) treated as errors in ${files.length} file(s).\n`);
    return 1;
  }
  process.stdout.write(`${count} warning(s) in ${files.length} file(s).\n`);
  return 0;
}

function runTest(opts: Options): number {
  let files: string[];
  try {
    files = collectVelithFiles(opts.paths.length > 0 ? opts.paths : ["."]);
  } catch (e) {
    return fail(e, null);
  }
  let total = 0;
  let passed = 0;
  let failed = 0;
  for (const file of files) {
    let source: string;
    try {
      source = readFileSync(file, "utf8");
    } catch {
      return fail(err("E0404", `cannot read file \`${displayPath(file)}\``, { file: displayPath(file), line: 1, col: 1, offset: 0 }), null);
    }
    let results;
    try {
      results = runTestFile(file, source, opts.filter);
    } catch (e) {
      return fail(e, source);
    }
    for (const r of results) {
      total++;
      if (r.passed) {
        passed++;
        process.stdout.write(`PASS ${r.name} (native + wasm)\n`);
      } else {
        failed++;
        process.stdout.write(`FAIL ${r.name}\n`);
        if (r.nativeError !== null) process.stdout.write(`  native: ${r.nativeError}\n`);
        if (r.wasmError !== null) process.stdout.write(`  wasm: ${r.wasmError}\n`);
      }
    }
  }
  if (total === 0) {
    if (opts.filter) process.stdout.write(`No tests matched filter "${opts.filter}".\n`);
    else process.stdout.write("No tests found.\n");
    return 0;
  }
  process.stdout.write(`tests: ${passed} passed, ${failed} failed (${total} total)\n`);
  return failed > 0 ? 1 : 0;
}

process.exitCode = main(process.argv.slice(2));
