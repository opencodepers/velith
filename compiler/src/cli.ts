#!/usr/bin/env node
// Velith command line: check, run, build, emit-c, fmt, lint, test.

import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { basename, dirname, join, relative, resolve } from "node:path";
import { CompileError, err, formatDiagnostic } from "./diagnostics.ts";
import { VERSION, buildNative, buildWasm, defaultOutput, emitC, readSource, runNative, runWasmBytes } from "./driver.ts";
import type { CCompiler } from "./driver.ts";
import { collectVelithFiles } from "./files.ts";
import { formatSource } from "./formatter.ts";
import { formatLintDiagnostic, lintSource } from "./linter.ts";
import { runLsp } from "./lsp.ts";
import type { ModuleLoadOptions } from "./modules.ts";
import { addDependency, installProject, loadProjectResolved, projectForFileResolved, removeDependency, updateProject } from "./pkg/packages.ts";
import { loginToken, logoutToken } from "./pkg/auth.ts";
import { publishProject } from "./pkg/publish.ts";
import { configuredRegistry, readRegistryIndex } from "./pkg/registry.ts";
import { sortVersionsDescending } from "./pkg/semver.ts";
import { createProject, isNewTemplate, templateListText } from "./new.ts";
import { runTestFile } from "./test_runner.ts";
import { generateSelfSignedCert, type CertKeyType } from "./cert.ts";
import { generateDkimKey } from "./dkim_key.ts";
import { runServe } from "./serve.ts";
import { verifyAuditLog } from "./audit_verify.ts";
import { CHUNK_SIZES, DEFAULT_CHUNK_SIZE, createAuditAnchor, createAuditProof, isValidChunkSize, verifyAuditAgainstAnchor, verifyAuditProofFile } from "./audit_anchor.ts";
import { createAuditWitness, createWitnessProof, verifyAuditAgainstWitness, verifyWitnessProofFile } from "./audit_witness.ts";
import { runChatGc } from "./chat_gc.ts";
import { runReplCommand } from "./repl.ts";
import { KERNEL_FILE, ProofError, explainFile, formatProofError, proofKernelLines, provePaths } from "./proof.ts";

const USAGE = `Velith compiler v${VERSION}

Usage:
  velith new <name> [--template cli|web|lib]      Make a starter project (default cli)
  velith new --list                               List the starter templates
  velith init <name>                              Make a minimal project with velith.toml
  velith check [file.vel]                         Type-check a program or the current project
  velith repl [--wasm]                            Start a line-based REPL (native by default)
  velith run [file.vel] [--wasm] [-- args...]     Build and run a program or project
                                                  Native by default; --wasm needs only Node.js
  velith build [file.vel] [-o <out>]              Build a native binary or project
  velith build --target wasm [file.vel] [-o <out.wasm>]
                                                  Build a WebAssembly module
  velith serve [dir] [--port 8080] [--host 127.0.0.1] [--tls]
  velith audit-anchor --data <dir> [--key <pem>] [--out <file>] [--print]
                [--format v1|v2] [--chunk-size 16|32|64|128|256]
                                                  Append a signed audit checkpoint (Ed25519); format defaults to v2 (v1 is opt-in)
  velith audit-verify --data <dir> [--anchor <file>] [--anchor-key <pem.pub>]
                [--anchor-hash <hex> --anchor-seq <count>]
                [--proof <file>]
                                                  Verify the audit log chain against a v1/v2 anchor, or verify one proof
  velith audit-witness --data <dir> [--key <pem>] [--out <file>] [--print] [--anchor <file>]
                                                  Append a fixed-size signed witness line (Ed25519)
  velith audit-verify --witness <file> [--proof <file> --record <N>] [--anchor-key <pem.pub>]
                                                  Verify the audit log or one proof against a witness
  velith audit-proof --data <dir> --anchor <file> --record <N> [--anchor-key <pem.pub>] [--out <file>]
                [--witness <file> --record <N>]
                                                  Print a Merkle inclusion proof for one anchored/witnessed record
  velith chat-gc --data <dir> [--retain-days N] [--max-bytes N] [--max-total-bytes N] [--dry-run]
                                                  Reclaim rotated chat logs that are not needed for replay
  velith dkim-key --domain <domain> [--selector velith] [--out <dir>] [--key <path>]
                [--force]                         Write an Ed25519 DKIM key and print the DNS TXT record
                                                  Serve static files over HTTP or HTTPS (native only)
  velith emit-c [file.vel]                        Print the generated C
  velith fmt [--check] [file|dir ...]             Format Velith files in place
  velith lint [--deny] [file|dir ...]             Report lint warnings
  velith test [--filter <text>] [file|dir ...]    Run #[test] functions on both back ends
  velith prove [--json] [--quiet] [file|dir ...]  Check every theorem in a file or project
  velith explain [--check] [--quiet] [file|dir ...]
                                                  Generate explanations, or re-check them against kernel and code
  velith lsp                                      Run the language server on stdin/stdout
  velith add [--dev] [--pre] <name>[@range]       Add a dependency and update velith.lock
  velith remove [--dev] <name>                    Remove a dependency and update velith.lock
  velith install                                  Restore every locked package into the cache
  velith update [--pre]                           Re-resolve dependencies and update velith.lock
  velith login                                    Save a registry token in user config (mode 600)
  velith logout                                   Remove the saved registry token
  velith publish [--skip-tests]                   Run package tests, pack and publish to the registry
  velith search <term>                            Search the registry index
  velith info <name>                              Show registry package details
  velith cert [self-signed] [--type p256|ed25519|rsa] Write a self-signed localhost cert and key (--key rsa is accepted as a type alias)
                [--host <name>]... [--out <dir>] [--cert <path>] [--key <path>]
                [--days <n>] [--force]             SANs: localhost, 127.0.0.1, ::1, --host
  velith --version                                Print the version
  velith --help                                   Show this help

Project mode:
  With no file, check, run and build read velith.toml in the current folder or
  a parent folder. The entry file comes from the manifest and build writes
  dist/<name> (or dist/<name>.wasm for --target wasm) in the project folder.
  Path dependencies from [dependencies] resolve imports by package name and
  from each dependency entry folder. [dev-dependencies] install for this
  project only and are never resolved for a package that depends on it.
  Registry and git dependencies need velith.lock: velith add, velith update,
  velith remove and velith install write or use it. Pre-release versions are
  chosen only when a range asks for one or --pre is passed.
  Arguments after -- go to the program when you run with: velith run -- args...
  If no C compiler is found, \`velith run\` falls back to the Wasm back end with
  a clear note; pass --no-wasm-fallback to turn that off. --wasm always uses
  the Wasm back end. The Wasm path supports io::args; other std/io functions
  need a native build.

Language server:
  \`velith lsp\` speaks JSON-RPC 2.0 over stdin/stdout. It publishes compiler
  diagnostics for opened and changed files (textDocument/didOpen, didChange,
  didClose) and returns formatter edits for textDocument/formatting. Other
  requests get Method not found (-32601). It has no completion, hover,
  go-to-definition or rename yet.

Packages:
  velith.lock records exact versions, sources, checksums and dependencies.
  Packages live in ~/.velith/cache (override with VELITH_HOME), never in the
  project. The official test registry is the registry/ folder in this repo,
  read from GitHub raw outside the repo; set VELITH_REGISTRY to a local
  registry folder or another registry URL. Publishing needs a saved token:
  pipe it to \`velith login\` (stored in ~/.velith/config/credentials with
  mode 600, never in the project). \`velith publish\` runs \`velith test\` in the
  package folder first; --skip-tests prints a warning and skips it. Publishing
  in this repo writes registry/; elsewhere it commits to the official GitHub
  registry with the saved token. Package names with '-' are imported with '_'.

Options:
  --template <name> For new: cli (default), lib or web
  --list           For new: show the templates with one line each
  --check          For fmt: list files that would change and exit 1 (no writes)
  --deny           For lint: treat warnings as errors (exit 1)
  --filter <text>  For test: run only tests whose name contains text
  --dev            For add/remove: use [dev-dependencies]
  --pre            For add/update: allow pre-release versions
  --skip-tests     For publish: skip running package tests (prints a warning)
`;

interface Options {
  command: string;
  paths: string[];
  output?: string;
  target: "native" | "wasm";
  check: boolean;
  deny: boolean;
  dev: boolean;
  pre: boolean;
  skipTests: boolean;
  list: boolean;
  wasm: boolean;
  noWasmFallback: boolean;
  force: boolean;
  template?: string;
  filter?: string;
  certType?: string;
  hosts: string[];
  outDir?: string;
  certPath?: string;
  keyPath?: string;
  dkimDomain?: string;
  dkimSelector?: string;
  days?: number;
  servePort?: number;
  serveHost?: string;
  tls: boolean;
  indexName?: string;
  auditDataDir?: string;
  anchorPath?: string;
  anchorKeyPath?: string;
  anchorHash?: string;
  anchorSeq?: number;
  anchorOut?: string;
  anchorFormat?: string;
  chunkSize?: number;
  proofPath?: string;
  proofRecord?: number;
  witnessPath?: string;
  printOutput: boolean;
  chatGcRetainDays?: number;
  chatGcMaxBytes?: number;
  chatGcMaxTotalBytes?: number;
  chatGcDryRun: boolean;
  noIndex: boolean;
  gzip: boolean;
  logRequests: boolean;
  quiet: boolean;
  json: boolean;
  cors: boolean;
  programArgs: string[];
  help: boolean;
  version: boolean;
}

function parseArgs(argv: string[]): Options {
  const opts: Options = { command: "", paths: [], target: "native", check: false, deny: false, dev: false, pre: false, skipTests: false, list: false, wasm: false, noWasmFallback: false, force: false, hosts: [], tls: false, noIndex: false, gzip: false, logRequests: false, quiet: false, json: false, cors: false, programArgs: [], help: false, version: false, auditDataDir: undefined, anchorPath: undefined, anchorKeyPath: undefined, anchorHash: undefined, anchorSeq: undefined, anchorOut: undefined, anchorFormat: undefined, chunkSize: undefined, proofPath: undefined, proofRecord: undefined, witnessPath: undefined, printOutput: false, dkimDomain: undefined, dkimSelector: undefined, chatGcRetainDays: undefined, chatGcMaxBytes: undefined, chatGcMaxTotalBytes: undefined, chatGcDryRun: false };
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
    else if (a === "--json") opts.json = true;
    else if (a === "--deny") opts.deny = true;
    else if (a === "--dev") opts.dev = true;
    else if (a === "--pre") opts.pre = true;
    else if (a === "--skip-tests") opts.skipTests = true;
    else if (a === "--list") opts.list = true;
    else if (a === "--data") {
      const v = argv[++i];
      if (v === undefined) throw err("E0405", "option `--data` needs a value", pos(), 6, "for example `--data .velith-chat`");
      opts.auditDataDir = v;
    } else if (a.startsWith("--data=")) {
      opts.auditDataDir = a.slice("--data=".length);
    } else if (a === "--retain-days") {
      const v = argv[++i];
      if (v === undefined) throw err("E0405", "option `--retain-days` needs a value", pos(), 13, "for example `--retain-days 30`");
      opts.chatGcRetainDays = Number(v);
    } else if (a.startsWith("--retain-days=")) {
      opts.chatGcRetainDays = Number(a.slice("--retain-days=".length));
    } else if (a === "--max-bytes") {
      const v = argv[++i];
      if (v === undefined) throw err("E0405", "option `--max-bytes` needs a value", pos(), 11, "for example `--max-bytes 16777216`");
      opts.chatGcMaxBytes = Number(v);
    } else if (a.startsWith("--max-bytes=")) {
      opts.chatGcMaxBytes = Number(a.slice("--max-bytes=".length));
    } else if (a === "--max-total-bytes") {
      const v = argv[++i];
      if (v === undefined) throw err("E0405", "option `--max-total-bytes` needs a value", pos(), 17, "for example `--max-total-bytes 536870912`");
      opts.chatGcMaxTotalBytes = Number(v);
    } else if (a.startsWith("--max-total-bytes=")) {
      opts.chatGcMaxTotalBytes = Number(a.slice("--max-total-bytes=".length));
    } else if (a === "--dry-run") {
      opts.chatGcDryRun = true;
    } else if (a === "--anchor") {
      const v = argv[++i];
      if (v === undefined) throw err("E0405", "option `--anchor` needs a value", pos(), 8, "for example `--anchor anchor.jsonl`");
      opts.anchorPath = v;
    } else if (a.startsWith("--anchor=")) {
      opts.anchorPath = a.slice("--anchor=".length);
    } else if (a === "--anchor-key") {
      const v = argv[++i];
      if (v === undefined) throw err("E0405", "option `--anchor-key` needs a value", pos(), 12, "for example `--anchor-key anchor.pub.pem`");
      opts.anchorKeyPath = v;
    } else if (a.startsWith("--anchor-key=")) {
      opts.anchorKeyPath = a.slice("--anchor-key=".length);
    } else if (a === "--anchor-hash") {
      const v = argv[++i];
      if (v === undefined) throw err("E0405", "option `--anchor-hash` needs a value", pos(), 13, "for example `--anchor-hash <64 hex>`");
      opts.anchorHash = v;
    } else if (a.startsWith("--anchor-hash=")) {
      opts.anchorHash = a.slice("--anchor-hash=".length);
    } else if (a === "--anchor-seq") {
      const v = argv[++i];
      if (v === undefined) throw err("E0405", "option `--anchor-seq` needs a value", pos(), 12, "for example `--anchor-seq 3`");
      opts.anchorSeq = Number(v);
    } else if (a.startsWith("--anchor-seq=")) {
      opts.anchorSeq = Number(a.slice("--anchor-seq=".length));
    } else if (a === "--format" || a === "--anchor-format") {
      const v = argv[++i];
      if (v === undefined) throw err("E0405", `option \`${a}\` needs a value`, pos(), a.length, "use v1 or v2");
      opts.anchorFormat = v;
    } else if (a.startsWith("--format=") || a.startsWith("--anchor-format=")) {
      opts.anchorFormat = a.slice(a.indexOf("=") + 1);
    } else if (a === "--chunk-size") {
      const v = argv[++i];
      if (v === undefined) throw err("E0405", "option `--chunk-size` needs a value", pos(), 12, "use 16, 32, 64, 128 or 256");
      opts.chunkSize = Number(v);
    } else if (a.startsWith("--chunk-size=")) {
      opts.chunkSize = Number(a.slice("--chunk-size=".length));
    } else if (a === "--witness") {
      const v = argv[++i];
      if (v === undefined) throw err("E0405", "option `--witness` needs a value", pos(), 9, "for example `--witness audit-witness.jsonl`");
      opts.witnessPath = v;
    } else if (a.startsWith("--witness=")) {
      opts.witnessPath = a.slice("--witness=".length);
    } else if (a === "--proof") {
      const v = argv[++i];
      if (v === undefined) throw err("E0405", "option `--proof` needs a value", pos(), 8, "for example `--proof record.proof.json`");
      opts.proofPath = v;
    } else if (a.startsWith("--proof=")) {
      opts.proofPath = a.slice("--proof=".length);
    } else if (a === "--record") {
      const v = argv[++i];
      if (v === undefined) throw err("E0405", "option `--record` needs a value", pos(), 8, "for example `--record 3`");
      opts.proofRecord = Number(v);
    } else if (a.startsWith("--record=")) {
      opts.proofRecord = Number(a.slice("--record=".length));
    } else if (a === "--print") {
      opts.printOutput = true;
    }
    else if (a === "--wasm") opts.wasm = true;
    else if (a === "--no-wasm-fallback") opts.noWasmFallback = true;
    else if (a === "--force") opts.force = true;
    else if (a === "--host") {
      const v = argv[++i];
      if (v === undefined) throw err("E0405", "option `--host` needs a value", pos(), 6, "for example `--host dev.local`");
      opts.hosts.push(v);
      opts.serveHost = v;
    } else if (a.startsWith("--host=")) {
      const hostValue = a.slice("--host=".length);
      opts.hosts.push(hostValue);
      opts.serveHost = hostValue;
    } else if (a === "--port") {
      const v = argv[++i];
      if (v === undefined) throw err("E0405", "option `--port` needs a value", pos(), 6, "for example `--port 8080`");
      opts.servePort = Number(v);
    } else if (a.startsWith("--port=")) {
      opts.servePort = Number(a.slice("--port=".length));
    } else if (a === "--tls") {
      opts.tls = true;
    } else if (a === "--index") {
      const v = argv[++i];
      if (v === undefined) throw err("E0405", "option `--index` needs a file name", pos(), 7, "for example `--index index.html`");
      opts.indexName = v;
    } else if (a.startsWith("--index=")) {
      opts.indexName = a.slice("--index=".length);
    } else if (a === "--no-index") {
      opts.noIndex = true;
    } else if (a === "--gzip") {
      opts.gzip = true;
    } else if (a === "--log") {
      opts.logRequests = true;
    } else if (a === "--quiet") {
      opts.quiet = true;
    } else if (a === "--cors") {
      opts.cors = true;
    } else if (a === "--type" || a === "--key-type") {
      const v = argv[++i];
      if (v === undefined) throw err("E0405", `option \`${a}\` needs a value`, pos(), a.length, "use `p256` or `ed25519`");
      opts.certType = v;
    } else if (a.startsWith("--type=")) {
      opts.certType = a.slice("--type=".length);
    } else if (a.startsWith("--key-type=")) {
      opts.certType = a.slice("--key-type=".length);
    } else if (a === "--out") {
      const v = argv[++i];
      if (v === undefined) throw err("E0405", "option `--out` needs a value", pos(), 5, "for example `--out certs`");
      opts.outDir = v;
    } else if (a.startsWith("--out=")) {
      opts.outDir = a.slice("--out=".length);
    } else if (a === "--cert") {
      const v = argv[++i];
      if (v === undefined) throw err("E0405", "option `--cert` needs a value", pos(), 6, "for example `--cert cert.pem`");
      opts.certPath = v;
    } else if (a.startsWith("--cert=")) {
      opts.certPath = a.slice("--cert=".length);
    } else if (a === "--key") {
      const v = argv[++i];
      if (v === undefined) throw err("E0405", "option `--key` needs a value", pos(), 5, "for example `--key key.pem`");
      opts.keyPath = v;
    } else if (a.startsWith("--key=")) {
      opts.keyPath = a.slice("--key=".length);
    } else if (a === "--domain") {
      const v = argv[++i];
      if (v === undefined) throw err("E0405", "option `--domain` needs a value", pos(), 8, "for example `--domain example.com`");
      opts.dkimDomain = v;
    } else if (a.startsWith("--domain=")) {
      opts.dkimDomain = a.slice("--domain=".length);
    } else if (a === "--selector") {
      const v = argv[++i];
      if (v === undefined) throw err("E0405", "option `--selector` needs a value", pos(), 10, "for example `--selector velith`");
      opts.dkimSelector = v;
    } else if (a.startsWith("--selector=")) {
      opts.dkimSelector = a.slice("--selector=".length);
    } else if (a === "--days") {
      const v = argv[++i];
      if (v === undefined) throw err("E0405", "option `--days` needs a value", pos(), 6, "for example `--days 30`");
      opts.days = Number(v);
    } else if (a.startsWith("--days=")) {
      opts.days = Number(a.slice("--days=".length));
    } else if (a === "--template") {
      const v = argv[++i];
      if (v === undefined) throw err("E0405", "option `--template` needs a value", pos(), 10, "for example `--template web`; run `velith new --list`");
      opts.template = v;
    } else if (a.startsWith("--template=")) {
      opts.template = a.slice("--template=".length);
    } else if (a === "--filter") {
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
  if (opts.command === "run" && opts.programArgs.length === 0 && positional.length > 1) {
    // `velith run file.vel arg...` passes the extra positionals to the program.
    opts.programArgs = positional.slice(1);
    opts.paths = positional.slice(0, 1);
  } else {
    opts.paths = positional;
  }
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
  // v0.85: named runtime errors from the Wasm loader print exactly like native C.
  if (/^error\[E033[012]\]/.test(msg)) {
    process.stderr.write(`${msg}\n`);
    return 1;
  }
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


function runProveCommand(opts: Options): number {
  const paths = opts.paths.length > 0 ? opts.paths : ["."];
  try {
    const checked = provePaths(paths);
    if (opts.json) {
      process.stdout.write(
        JSON.stringify({
          ok: true,
          kernel: KERNEL_FILE,
          kernelLines: proofKernelLines(),
          theorems: checked.theorems,
          totalSteps: checked.totalSteps,
          totalMs: Number(checked.totalMs.toFixed(3)),
          compileMs: Number(checked.compileMs.toFixed(3)),
        }) + "\n",
      );
      return 0;
    }
    if (!opts.quiet) {
      for (const t of checked.theorems) {
        process.stdout.write(`${t.file}:${t.line}: ${t.name} about ${t.about} - ${t.steps} steps, ${t.ms.toFixed(3)} ms\n`);
      }
      process.stdout.write(
        `checked ${checked.theorems.length} theorem(s), ${checked.totalSteps} step(s); checker ${checked.totalMs.toFixed(1)} ms, kernel compile ${checked.compileMs.toFixed(1)} ms\n`,
      );
    }
    return 0;
  } catch (e) {
    if (e instanceof ProofError) {
      if (opts.json) {
        process.stdout.write(
          JSON.stringify({
            ok: false,
            code: e.code,
            theorem: e.theorem,
            step: e.step,
            message: e.message,
            expected: e.expected,
            file: e.file,
            line: e.line,
            col: e.col,
          }) + "\n",
        );
      } else {
        process.stderr.write(formatProofError(e) + "\n");
      }
      return 1;
    }
    throw e;
  }
}

function runExplainCommand(opts: Options): number {
  const paths = opts.paths.length > 0 ? opts.paths : ["."];
  try {
    // Discover files with proofs through the normal project loader.
    const checked = provePaths(paths);
    const files: string[] = [];
    const seen = new Set<string>();
    for (const t of checked.theorems) {
      const key = t.file;
      if (!seen.has(key)) {
        seen.add(key);
        files.push(key);
      }
    }
    for (const file of files) {
      const res = explainFile(file, { checkOnly: opts.check });
      if (!opts.quiet) {
        const verb = opts.check ? "checked" : "wrote";
        process.stdout.write(`${verb} ${res.path}: ${res.claims} claims, ${res.model.checked.theorems.length} theorem(s)\n`);
      }
    }
    if (files.length === 0 && !opts.quiet && !opts.json) {
      process.stdout.write("no proof theorems found in those paths\n");
    }
    return 0;
  } catch (e) {
    if (e instanceof ProofError) {
      process.stderr.write(formatProofError(e) + "\n");
      return 1;
    }
    throw e;
  }
}

async function main(argv: string[]): Promise<number> {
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
  const known = ["new", "init", "check", "run", "build", "emit-c", "fmt", "lint", "test", "lsp", "add", "remove", "install", "update", "login", "logout", "publish", "search", "info", "cert", "serve", "audit-verify", "audit-anchor", "audit-proof", "audit-witness", "dkim-key", "chat-gc", "prove", "explain", "repl"];
  if (!known.includes(opts.command)) {
    return fail(err("E0405", `unknown command \`${opts.command}\``, pos(), opts.command.length, "run `velith --help` to see the commands"), null);
  }

  if (opts.command === "new") return runNew(opts);
  if (opts.command === "init") return runInit(opts);
  if (opts.command === "fmt") return runFmt(opts);
  if (opts.command === "lint") return runLint(opts);
  if (opts.command === "test") return runTest(opts);
  if (opts.command === "lsp") return await runLsp(process.stdin, process.stdout);
  if (opts.command === "add") return await runAdd(opts);
  if (opts.command === "remove") return await runRemove(opts);
  if (opts.command === "install") return await runInstall(opts);
  if (opts.command === "update") return await runUpdate(opts);
  if (opts.command === "login") return await runLogin(opts);
  if (opts.command === "logout") return await runLogout(opts);
  if (opts.command === "publish") return await runPublish(opts);
  if (opts.command === "search") return await runSearch(opts);
  if (opts.command === "info") return await runInfo(opts);
  if (opts.command === "cert") return runCert(opts);
  if (opts.command === "serve") return await runServeCommand(opts);
  if (opts.command === "audit-anchor") return runAuditAnchorCommand(opts);
  if (opts.command === "audit-verify") return runAuditVerifyCommand(opts);
  if (opts.command === "audit-proof") return runAuditProofCommand(opts);
  if (opts.command === "audit-witness") return runAuditWitnessCommand(opts);
  if (opts.command === "dkim-key") return runDkimKeyCommand(opts);
  if (opts.command === "chat-gc") return runChatGcCommand(opts);
  if (opts.command === "prove") return runProveCommand(opts);
  if (opts.command === "explain") return runExplainCommand(opts);
  if (opts.command === "repl") return await runReplCommand({ wasm: opts.wasm });

  let file: string;
  let modules: ModuleLoadOptions | undefined;
  let projectName: string | null = null;
  let projectDir: string | null = null;
  let source: string | null = null;
  try {
    if (opts.paths.length === 0) {
      // Project mode: read velith.toml from the current folder or a parent.
      const project = await loadProjectResolved(process.cwd());
      file = project.root.entry;
      modules = project.modules;
      projectName = project.root.name;
      projectDir = project.root.dir;
    } else {
      const fileOpt = singleFile(opts);
      if (fileOpt === null) return 1;
      if (existsSync(fileOpt) && statSync(fileOpt).isDirectory() && existsSync(join(fileOpt, "velith.toml"))) {
        // Explicit project folder: `velith run examples/server` behaves like running in that folder.
        const project = await loadProjectResolved(resolve(fileOpt));
        file = project.root.entry;
        modules = project.modules;
        projectName = project.root.name;
        projectDir = project.root.dir;
      } else {
        file = fileOpt;
        modules = (await projectForFileResolved(file))?.modules;
      }
    }
    source = readSource(file);
    switch (opts.command) {
      case "check": {
        // compileSource throws on any error.
        emitC(file, source, modules);
        return 0;
      }
      case "run": {
        if (opts.wasm) return runWasmCli(file, source, opts.programArgs, modules);
        try {
          const code = runNative(file, source, opts.programArgs, modules);
          return code;
        } catch (e) {
          if (opts.noWasmFallback || !(e instanceof CompileError) || e.diag.code !== "E0402") throw e;
          process.stderr.write("note: no C compiler found; running with the Wasm back end. Install clang or gcc for native builds, or pass --no-wasm-fallback to disable this fallback.\n");
          return runWasmCli(file, source, opts.programArgs, modules);
        }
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

async function runAdd(opts: Options): Promise<number> {
  if (opts.paths.length !== 1) {
    return fail(err("E0405", "`velith add` needs one package name", pos(), 4, "for example `velith add velith-text` or `velith add velith-text@^1.0.0`"), null);
  }
  try {
    const result = await addDependency(process.cwd(), opts.paths[0]!, { dev: opts.dev, pre: opts.pre });
    const sectionRe = new RegExp(`^\\s*${result.name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\s*=`, "m");
    const existed = sectionRe.test(result.dev
      ? result.oldManifestText.split("[dev-dependencies]")[1] ?? ""
      : result.oldManifestText.split("[dev-dependencies]")[0] ?? "");
    process.stdout.write(`${existed ? "updated" : "added"} ${result.name} = "${result.range}" in velith.toml${result.dev ? " (dev-dependencies)" : ""}\n`);
    process.stdout.write(`resolved ${result.resolution.lock.packages.length} package(s); ${result.name} ${result.version}\n`);
    const lines: string[] = [];
    for (const a of result.diff.added) lines.push(`  + ${a.name} ${a.version}`);
    for (const c of result.diff.changed) lines.push(`  ~ ${c.name} ${c.from} -> ${c.to}`);
    for (const r of result.diff.removed) lines.push(`  - ${r.name} ${r.version}`);
    if (lines.length === 0) process.stdout.write("velith.lock unchanged\n");
    else process.stdout.write(`velith.lock changed:\n${lines.join("\n")}\n`);
    process.stdout.write(`wrote ${displayPath(result.lockFile)}\n`);
    return 0;
  } catch (e) {
    return fail(e, null);
  }
}

async function runRemove(opts: Options): Promise<number> {
  if (opts.paths.length !== 1) {
    return fail(err("E0405", "`velith remove` needs one package name", pos(), 4, "for example `velith remove velith-text` or `velith remove --dev test-helper`"), null);
  }
  try {
    const result = await removeDependency(process.cwd(), opts.paths[0]!, { dev: opts.dev });
    process.stdout.write(`removed ${result.name} from [${result.dev ? "dev-dependencies" : "dependencies"}] in velith.toml\n`);
    const lines: string[] = [];
    for (const a of result.diff.added) lines.push(`  + ${a.name} ${a.version}`);
    for (const c of result.diff.changed) lines.push(`  ~ ${c.name} ${c.from} -> ${c.to}`);
    for (const r of result.diff.removed) lines.push(`  - ${r.name} ${r.version}`);
    if (lines.length === 0) process.stdout.write("velith.lock unchanged\n");
    else process.stdout.write(`velith.lock changed:\n${lines.join("\n")}\n`);
    process.stdout.write(`wrote ${displayPath(result.lockFile)}\n`);
    for (const entry of result.removedCache) {
      process.stdout.write(`removed cached files for ${entry.name} ${entry.version}: ${entry.paths.join(", ")}\n`);
    }
    return 0;
  } catch (e) {
    return fail(e, null);
  }
}

async function runUpdate(opts: Options): Promise<number> {
  if (opts.paths.length !== 0) {
    return fail(err("E0405", `unexpected argument \`${opts.paths[0]}\``, pos(), opts.paths[0]!.length, "`velith update` takes no arguments"), null);
  }
  try {
    const result = await updateProject(process.cwd(), { pre: opts.pre });
    process.stdout.write(`resolved ${result.resolution.lock.packages.length} package(s)\n`);
    const lines: string[] = [];
    for (const a of result.diff.added) lines.push(`  + ${a.name} ${a.version}`);
    for (const c of result.diff.changed) lines.push(`  ~ ${c.name} ${c.from} -> ${c.to}`);
    for (const r of result.diff.removed) lines.push(`  - ${r.name} ${r.version}`);
    if (lines.length === 0) process.stdout.write("velith.lock unchanged\n");
    else process.stdout.write(`velith.lock changed:\n${lines.join("\n")}\n`);
    process.stdout.write(`wrote ${displayPath(result.lockFile)}\n`);
    return 0;
  } catch (e) {
    return fail(e, null);
  }
}

async function runInstall(opts: Options): Promise<number> {
  if (opts.paths.length !== 0) {
    return fail(err("E0405", `unexpected argument \`${opts.paths[0]}\``, pos(), opts.paths[0]!.length, "`velith install` takes no arguments"), null);
  }
  try {
    const result = await installProject(process.cwd());
    if (result.migrated) process.stdout.write("migrated velith.lock to version 2\n");
    process.stdout.write(`installed ${result.packageCount} package(s) from velith.lock (fetched ${result.fetched}, cached ${result.cached})\n`);
    return 0;
  } catch (e) {
    return fail(e, null);
  }
}

async function runLogin(opts: Options): Promise<number> {
  if (opts.paths.length !== 0) {
    return fail(err("E0405", `unexpected argument \`${opts.paths[0]}\``, pos(), opts.paths[0]!.length, "`velith login` takes no arguments"), null);
  }
  try {
    if (process.stdin.isTTY) process.stderr.write("Paste the registry token, then press Ctrl-D:\n");
    let input = "";
    try {
      input = readFileSync(0, "utf8");
    } catch {
      input = "";
    }
    const token = input.trim();
    const file = loginToken(token);
    process.stdout.write(`saved token to ${displayPath(file)} (mode 600)\n`);
    return 0;
  } catch (e) {
    return fail(e, null);
  }
}

async function runLogout(opts: Options): Promise<number> {
  if (opts.paths.length !== 0) {
    return fail(err("E0405", `unexpected argument \`${opts.paths[0]}\``, pos(), opts.paths[0]!.length, "`velith logout` takes no arguments"), null);
  }
  const result = logoutToken();
  if (result.removed) process.stdout.write(`removed saved token at ${displayPath(result.path)}\n`);
  else process.stdout.write(`not logged in (no saved token at ${displayPath(result.path)})\n`);
  return 0;
}

async function runPublish(opts: Options): Promise<number> {
  if (opts.paths.length !== 0) {
    return fail(err("E0405", `unexpected argument \`${opts.paths[0]}\``, pos(), opts.paths[0]!.length, "`velith publish` publishes the package in the current folder"), null);
  }
  try {
    if (opts.skipTests) process.stderr.write("warning: skipping package tests (--skip-tests)\n");
    const result = await publishProject(process.cwd(), { skipTests: opts.skipTests });
    const m = result.manifest;
    process.stdout.write(`packed ${m.name} ${m.version} (${result.files.length} file(s), ${result.archiveBytes} bytes, ${result.checksum})\n`);
    process.stdout.write(`published ${m.name} ${m.version} to registry+${result.registry.id}\n`);
    return 0;
  } catch (e) {
    return fail(e, null);
  }
}

async function runSearch(opts: Options): Promise<number> {
  if (opts.paths.length !== 1) {
    return fail(err("E0405", "`velith search` needs one search term", pos(), 6, "for example `velith search text`"), null);
  }
  const term = opts.paths[0]!;
  try {
    const config = configuredRegistry(process.cwd());
    const index = await readRegistryIndex(config);
    const lower = term.toLowerCase();
    const hits = Object.values(index.packages)
      .filter((p) => p.name.toLowerCase().includes(lower) || (p.description ?? "").toLowerCase().includes(lower))
      .sort((a, b) => a.name.localeCompare(b.name));
    for (const p of hits) {
      const latest = sortVersionsDescending(Object.keys(p.versions))[0] ?? "0.0.0";
      process.stdout.write(`${p.name} ${latest} - ${p.description || "(no description)"}\n`);
    }
    if (hits.length === 0) process.stdout.write(`no packages match "${term}"\n`);
    return 0;
  } catch (e) {
    return fail(e, null);
  }
}

async function runInfo(opts: Options): Promise<number> {
  if (opts.paths.length !== 1) {
    return fail(err("E0405", "`velith info` needs one package name", pos(), 4, "for example `velith info velith-text`"), null);
  }
  const name = opts.paths[0]!;
  try {
    const config = configuredRegistry(process.cwd());
    const index = await readRegistryIndex(config);
    const pkg = index.packages[name];
    if (!pkg) {
      return fail(err("E0408", `package \`${name}\` is not in the registry \`${config.id}\``, { file: "<cli>", line: 1, col: 1, offset: 0 }, name.length, "use `velith search <term>` to find packages"), null);
    }
    const versions = sortVersionsDescending(Object.keys(pkg.versions));
    const latest = versions[0] ?? "0.0.0";
    process.stdout.write(`${pkg.name} ${latest}\n`);
    if (pkg.description) process.stdout.write(`${pkg.description}\n`);
    process.stdout.write(`license: ${pkg.license || "unknown"}\n`);
    process.stdout.write(`source: registry+${config.id}\n`);
    process.stdout.write("versions:\n");
    for (const v of versions) {
      const entry = pkg.versions[v]!;
      const deps = Object.entries(entry.dependencies ?? {}).map(([d, r]) => `${d} ${r}`).sort();
      process.stdout.write(`  ${v}  ${entry.checksum}  deps: ${deps.length > 0 ? deps.join(", ") : "none"}\n`);
    }
    process.stdout.write(`install:\n  velith add ${pkg.name}@^${latest}\n`);
    return 0;
  } catch (e) {
    return fail(e, null);
  }
}

function runWasmCli(file: string, source: string, args: string[], modules: ModuleLoadOptions | undefined): number {
  const bytes = buildWasm(file, source, modules);
  runWasmBytes(bytes, (_kind, text) => {
    process.stdout.write(text + "\n");
  }, { args });
  return 0;
}

async function runServeCommand(opts: Options): Promise<number> {
  try {
    if (opts.wasm || opts.target === "wasm") {
      throw err("E0401", "`velith serve` needs native sockets; it does not run on the Wasm target", pos(), 5, "omit `--wasm` / `--target wasm`; `velith serve` is a native-only command");
    }
    if (opts.paths.length > 1) {
      throw err("E0405", `serve takes at most one folder (got \`${opts.paths[1]}\`)`, pos(), 5, "for example `velith serve .` or `velith serve public`");
    }
    const port = opts.servePort ?? 8080;
    const host = opts.serveHost ?? "127.0.0.1";
    return await runServe({
      dir: opts.paths[0] ?? ".",
      port,
      host,
      tls: opts.tls,
      certPath: opts.certPath,
      keyPath: opts.keyPath,
      indexName: opts.indexName ?? "index.html",
      noIndex: opts.noIndex,
      gzip: opts.gzip,
      logRequests: opts.logRequests,
      quiet: opts.quiet,
      cors: opts.cors,
    });
  } catch (e) {
    return fail(e, null);
  }
}

function runAuditAnchorCommand(opts: Options): number {
  if (opts.paths.length > 0) {
    return fail(err("E0405", "`velith audit-anchor` takes no positional arguments", pos(), 13, "use `--data <dir>`, `--key <pem>`, optional `--format`, `--chunk-size`, `--out <file>` and `--print`"), null);
  }
  let format: 1 | 2 = 2;
  if (opts.anchorFormat !== undefined) {
    const f = opts.anchorFormat.trim().toLowerCase();
    if (f === "v1" || f === "1") format = 1;
    else if (f === "v2" || f === "2") format = 2;
    else return fail(err("E0405", `invalid anchor format \`${opts.anchorFormat}\``, pos(), 13, "use `--format v1` or `--format v2`"), null);
  }
  const chunkSize = opts.chunkSize ?? DEFAULT_CHUNK_SIZE;
  if (opts.chunkSize !== undefined && (!Number.isInteger(chunkSize) || !isValidChunkSize(chunkSize))) {
    return fail(err("E0405", `invalid chunk size \`${String(opts.chunkSize)}\``, pos(), 13, `use one of ${CHUNK_SIZES.join(", ")}`), null);
  }
  const dataDir = opts.auditDataDir !== undefined ? resolve(opts.auditDataDir) : resolve(process.cwd(), ".velith-chat");
  const keyPathRaw = opts.anchorKeyPath ?? opts.keyPath ?? (process.env.VELITH_AUDIT_ANCHOR_KEY ?? "");
  if (keyPathRaw.trim() === "") {
    return fail(err("E0405", "`velith audit-anchor` needs an Ed25519 private key: `--key <pem>` or `--anchor-key <pem>` or VELITH_AUDIT_ANCHOR_KEY", pos(), 13, "for example `velith audit-anchor --data .velith-chat --key anchor.key --print`"), null);
  }
  const keyPath = resolve(keyPathRaw);
  const outPath = opts.outDir !== undefined ? resolve(opts.outDir) : opts.anchorOut !== undefined ? resolve(opts.anchorOut) : undefined;
  const result = createAuditAnchor({ dataDir, keyPath, outPath, print: opts.printOutput, format, chunkSize });
  if (!result.ok) {
    process.stderr.write(`audit-anchor: ${result.message}\n`);
    return 1;
  }
  if (opts.printOutput) {
    process.stdout.write((result.line ?? "") + "\n");
  } else {
    process.stdout.write(result.message + "\n");
    if (outPath !== undefined) process.stdout.write(`audit-anchor: wrote anchor copy ${displayPath(outPath)}\n`);
  }
  return 0;
}

function readAnchorPublicKey(opts: Options, command: string): { ok: true; pem?: string } | { ok: false; code: number } {
  const anchorKeyPathRaw = opts.anchorKeyPath ?? (process.env.VELITH_AUDIT_ANCHOR_KEY ?? "");
  if (anchorKeyPathRaw.trim() === "") return { ok: true, pem: undefined };
  try {
    return { ok: true, pem: readFileSync(resolve(anchorKeyPathRaw), "utf8") };
  } catch (e) {
    process.stderr.write(`${command}: cannot read anchor public key ${displayPath(resolve(anchorKeyPathRaw))}: ${e instanceof Error ? e.message : String(e)}\n`);
    return { ok: false, code: 6 };
  }
}

function runAuditVerifyCommand(opts: Options): number {
  if (opts.paths.length > 0) {
    return fail(err("E0405", "`velith audit-verify` takes no positional arguments", pos(), 13, "use `--data <dir>` and an anchor option"), null);
  }
  const key = readAnchorPublicKey(opts, "audit-verify");
  if (!key.ok) return key.code;
  if (opts.proofPath !== undefined) {
    if (opts.witnessPath !== undefined) {
      const result = verifyWitnessProofFile({
        witnessPath: resolve(opts.witnessPath),
        proofPath: resolve(opts.proofPath),
        record: opts.proofRecord ?? Number.NaN,
        anchorKeyPem: key.pem,
      });
      if (result.ok) {
        process.stdout.write(`audit-verify: ${result.message}\n`);
        return 0;
      }
      process.stderr.write(`audit-verify: ${result.message}\n`);
      return result.exitCode;
    }
    if (opts.anchorPath === undefined) {
      process.stderr.write("audit-verify: --proof needs --anchor <file> (a version 2 anchor)\n");
      return 6;
    }
    const result = verifyAuditProofFile({
      anchorPath: resolve(opts.anchorPath),
      anchorKeyPem: key.pem,
      proofPath: resolve(opts.proofPath),
    });
    if (result.ok) {
      process.stdout.write(`audit-verify: ${result.message}\n`);
      return 0;
    }
    process.stderr.write(`audit-verify: ${result.message}\n`);
    return result.exitCode;
  }
  const dataDir = opts.auditDataDir !== undefined ? resolve(opts.auditDataDir) : resolve(process.cwd(), ".velith-chat");
  if (opts.witnessPath !== undefined) {
    const result = verifyAuditAgainstWitness({
      dataDir,
      witnessPath: resolve(opts.witnessPath),
      anchorKeyPem: key.pem,
    });
    if (result.ok) {
      process.stdout.write(`audit-verify: ${result.message} (${displayPath(dataDir)})\n`);
      return 0;
    }
    process.stderr.write(`audit-verify: ${result.message}\n`);
    return result.exitCode;
  }
  const anchorPath = opts.anchorPath !== undefined ? resolve(opts.anchorPath) : undefined;
  const result = verifyAuditAgainstAnchor({
    dataDir,
    anchorPath,
    anchorKeyPem: key.pem,
    anchorHash: opts.anchorHash,
    anchorSeq: opts.anchorSeq,
  });
  if (result.ok) {
    process.stdout.write(`audit-verify: ${result.message} (${displayPath(dataDir)})\n`);
    return 0;
  }
  if (result.code === "no_anchor") {
    // Local chain was internally consistent. Print that plainly on stdout,
    // then fail loudly on stderr: without an anchor there is no truncation proof.
    const detail = result.chain ?? { ok: false, entries: 0, hashes: [], head: "", chainId: "", message: result.message };
    if (detail.ok) process.stdout.write(`audit-verify: ${detail.message} (${displayPath(dataDir)})\n`);
    process.stderr.write(`audit-verify: ${result.message}\n`);
    return result.exitCode;
  }
  if (result.code === "local_invalid") {
    const where = result.chain?.file !== undefined ? `${displayPath(result.chain.file)}${result.chain.line ? `:${result.chain.line}` : ""}: ` : "";
    const msg = result.message.startsWith("audit log not found") ? `${where}${result.message}` : result.message;
    process.stderr.write(`audit-verify: ${msg}\n`);
    return result.exitCode;
  }
  process.stderr.write(`audit-verify: ${result.message}\n`);
  return result.exitCode;
}

function runAuditWitnessCommand(opts: Options): number {
  if (opts.paths.length > 0) {
    return fail(err("E0405", "`velith audit-witness` takes no positional arguments", pos(), 13, "use `--data <dir>`, `--key <pem>`, optional `--out <file>`, `--print` and `--anchor <file>`"), null);
  }
  const dataDir = opts.auditDataDir !== undefined ? resolve(opts.auditDataDir) : resolve(process.cwd(), ".velith-chat");
  const keyPathRaw = opts.anchorKeyPath ?? opts.keyPath ?? (process.env.VELITH_AUDIT_ANCHOR_KEY ?? "");
  if (keyPathRaw.trim() === "") {
    return fail(err("E0405", "`velith audit-witness` needs an Ed25519 private key: `--key <pem>` or `--anchor-key <pem>` or VELITH_AUDIT_ANCHOR_KEY", pos(), 13, "for example `velith audit-witness --data .velith-chat --key anchor.key --print`"), null);
  }
  const keyPath = resolve(keyPathRaw);
  const outPath = opts.outDir !== undefined ? resolve(opts.outDir) : opts.anchorOut !== undefined ? resolve(opts.anchorOut) : undefined;
  const anchorPath = opts.anchorPath !== undefined ? resolve(opts.anchorPath) : undefined;
  const result = createAuditWitness({ dataDir, keyPath, outPath, anchorPath });
  if (!result.ok) {
    process.stderr.write(`audit-witness: ${result.message}\n`);
    return result.exitCode || 1;
  }
  if (opts.printOutput) {
    process.stdout.write((result.line ?? "") + "\n");
  } else {
    process.stdout.write(result.message + "\n");
  }
  return 0;
}

function runAuditProofCommand(opts: Options): number {
  if (opts.paths.length > 0) {
    return fail(err("E0405", "`velith audit-proof` takes no positional arguments", pos(), 13, "use `--data <dir>`, `--anchor <file>`, `--record <N>` and optional `--out <file>`"), null);
  }
  if (opts.anchorPath === undefined && opts.witnessPath === undefined) {
    process.stderr.write("audit-proof: needs --anchor <file> (a version 2 anchor) or --witness <file>\n");
    return 6;
  }
  if (opts.proofRecord === undefined || !Number.isFinite(opts.proofRecord)) {
    process.stderr.write("audit-proof: needs --record <N> (a record number from 1)\n");
    return 6;
  }
  const key = readAnchorPublicKey(opts, "audit-proof");
  if (!key.ok) return key.code;
  const dataDir = opts.auditDataDir !== undefined ? resolve(opts.auditDataDir) : resolve(process.cwd(), ".velith-chat");
  let proofValue: unknown;
  if (opts.witnessPath !== undefined) {
    const wresult = createWitnessProof({ dataDir, witnessPath: resolve(opts.witnessPath), anchorKeyPem: key.pem, record: opts.proofRecord });
    if (!wresult.ok || wresult.proof === undefined) {
      process.stderr.write(`audit-proof: ${wresult.message}\n`);
      return wresult.exitCode || 1;
    }
    proofValue = wresult.proof;
  } else {
    const anchorPath = resolve(opts.anchorPath!);
    const result = createAuditProof({ dataDir, anchorPath, anchorKeyPem: key.pem, record: opts.proofRecord });
    if (!result.ok || result.proof === undefined) {
      process.stderr.write(`audit-proof: ${result.message}\n`);
      return result.exitCode || 1;
    }
    proofValue = result.proof;
  }
  const line = JSON.stringify(proofValue);
  process.stdout.write(line + "\n");
  const out = opts.outDir !== undefined ? resolve(opts.outDir) : opts.anchorOut !== undefined ? resolve(opts.anchorOut) : undefined;
  if (out !== undefined) {
    try {
      writeFileSync(out, line + "\n", "utf8");
      process.stderr.write(`audit-proof: wrote proof ${displayPath(out)}\n`);
    } catch (e) {
      process.stderr.write(`audit-proof: cannot write proof ${displayPath(out)}: ${e instanceof Error ? e.message : String(e)}\n`);
      return 1;
    }
  }
  return 0;
}

function runChatGcCommand(opts: Options): number {
  if (opts.paths.length > 0) {
    return fail(err("E0405", "`velith chat-gc` takes no positional arguments", pos(), 13, "use `--data <dir>` and optional `--retain-days N`, `--max-bytes N`, `--max-total-bytes N`, `--dry-run`"), null);
  }
  if (opts.chatGcRetainDays !== undefined && (!Number.isFinite(opts.chatGcRetainDays) || opts.chatGcRetainDays < 0)) {
    return fail(err("E0405", `invalid retain days \`${String(opts.chatGcRetainDays)}\``, pos(), 13, "use a whole number of days, 0 or more"), null);
  }
  if (opts.chatGcMaxBytes !== undefined && (!Number.isFinite(opts.chatGcMaxBytes) || opts.chatGcMaxBytes < 0)) {
    return fail(err("E0405", `invalid max bytes \`${String(opts.chatGcMaxBytes)}\``, pos(), 11, "use a whole number of bytes, 0 or more"), null);
  }
  const dataDir = opts.auditDataDir !== undefined ? resolve(opts.auditDataDir) : resolve(process.cwd(), ".velith-chat");
  const result = runChatGc({
    dataDir,
    retainDays: opts.chatGcRetainDays,
    maxBytes: opts.chatGcMaxBytes,
    maxTotalBytes: opts.chatGcMaxTotalBytes,
    dryRun: opts.chatGcDryRun,
  });
  for (const line of result.lines) process.stdout.write(line + "\n");
  return result.exitCode;
}

function runDkimKeyCommand(opts: Options): number {
  if (opts.paths.length > 0) {
    return fail(err("E0405", "`velith dkim-key` takes no positional arguments", pos(), 8, "use `velith dkim-key --domain example.com`"), null);
  }
  const domain = (opts.dkimDomain ?? "").trim();
  if (domain === "") {
    return fail(err("E0405", "`velith dkim-key` needs `--domain <domain>`", pos(), 8, "for example `velith dkim-key --domain example.com`"), null);
  }
  const selector = (opts.dkimSelector ?? "velith").trim();
  try {
    const outDir = opts.outDir !== undefined ? resolve(opts.outDir) : process.cwd();
    const keyPath = opts.keyPath !== undefined ? resolve(opts.keyPath) : join(outDir, "dkim.key");
    const result = generateDkimKey({ domain, selector, keyPath, force: opts.force });
    process.stdout.write(`wrote DKIM private key: ${displayPath(result.keyPath)} (mode 600, Ed25519 PKCS#8 PEM)\n`);
    process.stdout.write(`domain: ${result.domain}\n`);
    process.stdout.write(`selector: ${result.selector}\n`);
    process.stdout.write(`public key (base64, bare 32 bytes per RFC 8463): ${result.publicKeyB64}\n`);
    process.stdout.write(`DNS TXT record to publish:\n${result.txtRecord}\n`);
    return 0;
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    return fail(err("E0405", `dkim-key: ${msg}`, pos(), 8, "run `velith dkim-key --domain example.com` for a key and DNS record"), null);
  }
}

function runCert(opts: Options): number {
  if (opts.paths.length > 1 || (opts.paths.length === 1 && opts.paths[0] !== "self-signed")) {
    return fail(err("E0405", "`velith cert` takes only the optional word `self-signed`", pos(), 4, "for example `velith cert self-signed`"), null);
  }
  // Accept `--key rsa` (and p256/ed25519) as a key-type alias when no --type
  // was given; otherwise --key stays the output key path.
  let typeText = opts.certType;
  if (typeText === undefined && (opts.keyPath === "rsa" || opts.keyPath === "p256" || opts.keyPath === "ed25519")) {
    typeText = opts.keyPath;
    opts.keyPath = undefined;
  }
  const rawType = (typeText ?? "p256").toLowerCase();
  if (rawType !== "p256" && rawType !== "ed25519" && rawType !== "rsa") {
    return fail(err("E0405", `unknown certificate key type \`${typeText}\``, pos(), 6, "use `p256`, `ed25519` or `rsa`"), null);
  }
  const keyType = rawType as CertKeyType;
  const days = opts.days ?? 30;
  if (!Number.isInteger(days) || days < 1 || days > 3650) {
    return fail(err("E0405", `invalid validity days \`${String(opts.days)}\``, pos(), 6, "use an integer from 1 to 3650"), null);
  }
  try {
    const outDir = opts.outDir !== undefined ? resolve(opts.outDir) : process.cwd();
    const certPath = opts.certPath !== undefined ? resolve(opts.certPath) : join(outDir, "cert.pem");
    const keyPath = opts.keyPath !== undefined ? resolve(opts.keyPath) : join(outDir, "key.pem");
    const result = generateSelfSignedCert({ certPath, keyPath, keyType, hosts: opts.hosts, days, force: opts.force });
    process.stdout.write(`wrote certificate: ${displayPath(result.certPath)}\n`);
    process.stdout.write(`wrote private key: ${displayPath(result.keyPath)} (mode 600)\n`);
    process.stdout.write(`subject: ${result.subject}\n`);
    process.stdout.write(`SANs: ${result.sans.join(", ")}\n`);
    process.stdout.write(`key type: ${result.keyType}\n`);
    process.stdout.write(`valid until: ${result.notAfter}\n`);
    process.stdout.write(`leaf SHA-256 fingerprint: ${result.fingerprint}\n`);
    return 0;
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    return fail(err("E0405", `cert: ${msg}`, pos(), 4, "run `velith cert --help` for the options"), null);
  }
}

function runNew(opts: Options): number {
  if (opts.list) {
    process.stdout.write(templateListText());
    return 0;
  }
  if (opts.paths.length !== 1) {
    return fail(err("E0405", "`velith new` needs one project name", pos(), 4, "for example `velith new hello`; run `velith new --list` to see the templates"), null);
  }
  const raw = opts.paths[0]!;
  const template = opts.template ?? "cli";
  if (!isNewTemplate(template)) {
    return fail(err("E0405", `unknown template \`${template}\``, pos(), template.length, "use `cli`, `lib` or `web`; run `velith new --list`"), null);
  }
  try {
    const result = createProject(raw, template);
    for (const rel of result.files) process.stdout.write(`created ${displayPath(join(result.dir, rel))}\n`);
    process.stdout.write("\nNext steps:\n");
    for (const cmd of result.nextCommands) process.stdout.write(`  ${cmd}\n`);
    if (result.webUrl !== null) process.stdout.write(`Then open ${result.webUrl} in your browser.\n`);
    return 0;
  } catch (e) {
    return fail(e, null);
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

main(process.argv.slice(2)).then((code) => {
  process.exitCode = code;
});
