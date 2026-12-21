// Browser entry for the Velith playground compiler bundle (v0.10).
// No Node.js built-ins are bundled; node:fs and node:path are replaced by
// browser shims in scripts/build_playground.mjs when the CLI loader is used
// outside a virtual project. The playground always passes virtual files.

import { checkProgram } from "./checker.ts";
import { generateWasm } from "./codegen_wasm.ts";
import { CompileError, formatDiagnostic } from "./diagnostics.ts";
import { buildIr } from "./ir_builder.ts";
import { loadProgram } from "./modules.ts";
import { PRESETS as GENERATED_PRESETS } from "virtual:velith-presets";
import { STDLIB_SOURCES } from "virtual:velith-stdlib";

export interface PlaygroundFile {
  name: string;
  source: string;
}

export interface PlaygroundPreset {
  id: string;
  name: string;
  description: string;
  entry: string;
  files: PlaygroundFile[];
}

export interface PlaygroundDiagnostic {
  code: string;
  file: string;
  line: number;
  col: number;
  message: string;
  help?: string;
  /** Full Velith diagnostic with a code frame, for plain display. */
  text: string;
}

export interface PlaygroundCompileResult {
  ok: boolean;
  wasm?: Uint8Array;
  diagnostics?: PlaygroundDiagnostic[];
  code?: string;
  file?: string;
  line?: number;
  col?: number;
  message?: string;
  help?: string;
  error?: string;
}

/** Ready projects generated from the repository sources at bundle build time. */
export const PRESETS: PlaygroundPreset[] = GENERATED_PRESETS;

const STDLIB_MAP = new Map<string, string>(Object.entries(STDLIB_SOURCES));

function sourceFor(file: string, files: Map<string, string>): string {
  if (file.startsWith("stdlib/") && file.endsWith(".vel")) {
    return STDLIB_SOURCES[file.slice("stdlib/".length, -4)] ?? "";
  }
  return files.get(file) ?? "";
}

function failed(e: unknown, entry: string, files: Map<string, string>): PlaygroundCompileResult {
  if (e instanceof CompileError) {
    const d = e.diag;
    const text = formatDiagnostic(d, sourceFor(d.pos.file, files));
    const diag: PlaygroundDiagnostic = {
      code: d.code,
      file: d.pos.file,
      line: d.pos.line,
      col: d.pos.col,
      message: d.message,
      help: d.help,
      text,
    };
    return {
      ok: false,
      diagnostics: [diag],
      code: d.code,
      file: d.pos.file,
      line: d.pos.line,
      col: d.pos.col,
      message: d.message,
      help: d.help,
      error: text,
    };
  }
  const message = e instanceof Error ? e.message : String(e);
  const text = `Internal compiler error: ${message}`;
  return {
    ok: false,
    diagnostics: [{ code: "E0400", file: entry, line: 1, col: 1, message, text }],
    code: "E0400",
    file: entry,
    line: 1,
    col: 1,
    message,
    error: text,
  };
}

/**
 * Compile one Velith project to Wasm bytes or a diagnostic list.
 * Imports resolve to `.vel` files in the same project, then to the bundled
 * standard library (`tensor`, `nn`), then `web` is the built-in DOM module.
 */
export function compileProject(files: PlaygroundFile[], entry: string): PlaygroundCompileResult {
  const fileMap = new Map<string, string>();
  for (const f of files) fileMap.set(f.name, f.source);
  const rootSource = fileMap.get(entry);
  if (rootSource === undefined) {
    const message = `entry file \`${entry}\` is not in this project`;
    return {
      ok: false,
      diagnostics: [{ code: "E0406", file: entry, line: 1, col: 1, message, text: `error[E0406]: ${message}` }],
      code: "E0406",
      file: entry,
      line: 1,
      col: 1,
      message,
      error: `error[E0406]: ${message}`,
    };
  }
  try {
    const program = loadProgram(entry, rootSource, { files: fileMap, stdlib: STDLIB_MAP });
    const checked = checkProgram(program);
    const ir = buildIr(checked);
    const wasm = generateWasm(ir);
    return { ok: true, wasm };
  } catch (e) {
    return failed(e, entry, fileMap);
  }
}

/** Compile one Velith source file. Kept for older callers and single-file tests. */
export function compile(source: string): PlaygroundCompileResult {
  return compileProject([{ name: "playground.vel", source }], "playground.vel");
}
