// File discovery for the CLI tools (fmt, lint, test).

import { existsSync, readdirSync, statSync } from "node:fs";
import { join, resolve } from "node:path";
import { err } from "./diagnostics.ts";

const SKIP_DIRS = new Set(["node_modules", ".git", ".velith", "dist", "build", "out", "target"]);

function walk(dir: string, out: string[]): void {
  const entries = readdirSync(dir).sort();
  for (const name of entries) {
    if (SKIP_DIRS.has(name)) continue;
    const path = join(dir, name);
    const st = statSync(path);
    if (st.isDirectory()) walk(path, out);
    else if (name.endsWith(".vel")) out.push(path);
  }
}

/** Expand file and directory arguments into a sorted list of `.vel` files. */
export function collectVelithFiles(paths: string[]): string[] {
  const out: string[] = [];
  for (const input of paths) {
    const abs = resolve(input);
    if (!existsSync(abs)) {
      throw err("E0404", `cannot find path \`${input}\``, { file: input, line: 1, col: 1, offset: 0 }, 1, "check that the path is correct");
    }
    const st = statSync(abs);
    if (st.isDirectory()) walk(abs, out);
    else if (abs.endsWith(".vel")) out.push(abs);
    else {
      throw err("E0404", `\`${input}\` is not a Velith file or directory`, { file: input, line: 1, col: 1, offset: 0 }, 1, "give a `.vel` file or a folder that contains `.vel` files");
    }
  }
  return [...new Set(out)].sort();
}
