// Browser entry for the Velith playground compiler bundle (v0.7).
// No Node.js built-ins are bundled; node:fs and node:path are replaced by
// browser shims in scripts/build_playground.mjs.

import { checkProgram } from "./checker.ts";
import { generateWasm } from "./codegen_wasm.ts";
import { CompileError, formatDiagnostic } from "./diagnostics.ts";
import { buildIr } from "./ir_builder.ts";
import { loadProgram } from "./modules.ts";

export interface PlaygroundCompileResult {
  ok: boolean;
  wasm?: Uint8Array;
  code?: string;
  line?: number;
  col?: number;
  message?: string;
  help?: string;
  error?: string;
}

/** Compile one Velith source file to Wasm bytes or a plain diagnostic. */
export function compile(source: string): PlaygroundCompileResult {
  try {
    const program = loadProgram("playground.vel", source);
    const checked = checkProgram(program);
    const ir = buildIr(checked);
    const wasm = generateWasm(ir);
    return { ok: true, wasm };
  } catch (e) {
    if (e instanceof CompileError) {
      const d = e.diag;
      return {
        ok: false,
        code: d.code,
        line: d.pos.line,
        col: d.pos.col,
        message: d.message,
        help: d.help,
        error: formatDiagnostic(d, source),
      };
    }
    const message = e instanceof Error ? e.message : String(e);
    return { ok: false, code: "E0400", line: 1, col: 1, message, error: `Internal compiler error: ${message}` };
  }
}
