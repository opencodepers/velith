// velith.toml manifest loader and project resolver (v0.13).
// Supports a small, clear TOML subset:
//   name = "app"
//   version = "0.1.0"
//   entry = "src/main.vel"
//   [dependencies]
//   util = { path = "../util" }

import { existsSync, readFileSync, statSync } from "node:fs";
import { basename, dirname, join, resolve } from "node:path";
import { err } from "./diagnostics.ts";
import type { ModuleLoadOptions, PackageInfo } from "./modules.ts";

export interface DependencySpec {
  name: string;
  path: string;
  dir: string;
}

export interface Manifest {
  dir: string;
  file: string;
  name: string;
  version: string;
  entry: string;
  entryText: string;
  dependencies: DependencySpec[];
}

export interface Project {
  root: Manifest;
  packages: Map<string, PackageInfo>;
  modules: ModuleLoadOptions;
}

function manifestError(file: string, line: number, message: string, help?: string) {
  return err("E0407", message, { file, line, col: 1, offset: 0 }, 1, help);
}

function stripComment(line: string): string {
  let quote = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i]!;
    if (ch === '"' && line[i - 1] !== "\\") quote = !quote;
    else if (ch === "#" && !quote) return line.slice(0, i);
  }
  return line;
}

function parseString(raw: string, file: string, line: number, what: string): string {
  const text = raw.trim();
  if (text.length < 2 || text[0] !== '"' || text[text.length - 1] !== '"') {
    throw manifestError(file, line, `${what} must be a quoted string`, `write ${what} = "..."`);
  }
  const inner = text.slice(1, -1);
  let out = "";
  for (let i = 0; i < inner.length; i++) {
    const ch = inner[i]!;
    if (ch !== "\\") {
      out += ch;
      continue;
    }
    const next = inner[++i];
    if (next === undefined) throw manifestError(file, line, `${what} has a broken escape`, "end the string with a closing quote");
    if (next === "n") out += "\n";
    else if (next === "t") out += "\t";
    else if (next === "r") out += "\r";
    else if (next === '"' || next === "\\") out += next;
    else throw manifestError(file, line, `unknown escape \\${next} in ${what}`, "use \\n, \\t, \\r, \\\" or \\\\");
  }
  return out;
}

function parsePathValue(raw: string, file: string, line: number, depName: string): string {
  const text = raw.trim();
  if (text.startsWith("\"")) return parseString(text, file, line, `path for dependency \`${depName}\``);
  if (text.startsWith("{") && text.endsWith("}")) {
    const inner = text.slice(1, -1).trim();
    const m = /^path\s*=\s*("(?:\\.|[^"\\])*")$/.exec(inner);
    if (!m) {
      throw manifestError(file, line, `dependency \`${depName}\` needs a \`path\``, `write ${depName} = { path = "../folder" }`);
    }
    return parseString(m[1]!, file, line, `path for dependency \`${depName}\``);
  }
  throw manifestError(file, line, `dependency \`${depName}\` has a bad value`, `write ${depName} = { path = "../folder" }`);
}

/** Parse one velith.toml file. Entry and dependency paths are resolved against its folder. */
export function readManifest(file: string): Manifest {
  let source: string;
  try {
    source = readFileSync(file, "utf8");
  } catch {
    throw manifestError(file, 1, `cannot read manifest \`${file}\``, "check that the file exists and can be read");
  }
  const dir = dirname(resolve(file));
  let section = "root";
  const values = new Map<string, { value: string; line: number }>();
  const deps: { name: string; path: string; line: number }[] = [];
  const lines = source.split(/\r?\n/);
  for (let i = 0; i < lines.length; i++) {
    const lineNo = i + 1;
    const text = stripComment(lines[i]!).trim();
    if (text === "") continue;
    if (text.startsWith("[")) {
      if (!text.endsWith("]")) throw manifestError(file, lineNo, "section header is not closed", "write [dependencies] on its own line");
      const name = text.slice(1, -1).trim();
      if (name === "package" || name === "dependencies") {
        section = name;
        continue;
      }
      throw manifestError(file, lineNo, `unknown section \`[${name}]\``, "known sections are [package] and [dependencies]");
    }
    const eq = text.indexOf("=");
    if (eq <= 0) throw manifestError(file, lineNo, `expected \`key = "value"\``, "write one key and value on each line");
    const key = text.slice(0, eq).trim();
    const rawValue = text.slice(eq + 1).trim();
    if (!/^[A-Za-z_][A-Za-z0-9_-]*$/.test(key)) {
      throw manifestError(file, lineNo, `bad key \`${key}\``, "use letters, digits, `_` or `-`");
    }
    if (section === "dependencies") {
      const pathText = parsePathValue(rawValue, file, lineNo, key);
      deps.push({ name: key, path: pathText, line: lineNo });
    } else {
      if (values.has(key)) throw manifestError(file, lineNo, `key \`${key}\` is given more than once`, "keep one value for each key");
      values.set(key, { value: rawValue, line: lineNo });
    }
  }
  const allowed = new Set(["name", "version", "entry"]);
  for (const key of values.keys()) {
    if (!allowed.has(key)) {
      throw manifestError(file, values.get(key)!.line, `unknown key \`${key}\` in velith.toml`, "known keys are name, version and entry");
    }
  }
  const needed = ["name", "version", "entry"] as const;
  const out: Record<string, string> = {};
  for (const key of needed) {
    const v = values.get(key);
    if (!v) throw manifestError(file, 1, `velith.toml is missing \`${key}\``, `add ${key} = "..."`);
    const parsed = parseString(v.value, file, v.line, key);
    if (parsed.trim() === "") throw manifestError(file, v.line, `\`${key}\` must not be empty`, `add a value for ${key}`);
    out[key] = parsed;
  }
  if (!/^[A-Za-z0-9_-]+$/.test(out.name!)) {
    throw manifestError(file, values.get("name")!.line, `package name \`${out.name}\` has bad characters`, "use letters, digits, `_` or `-`");
  }
  const entry = resolve(dir, out.entry!);
  if (!existsSync(entry) || !statSync(entry).isFile()) {
    const line = values.get("entry")!.line;
    throw manifestError(file, line, `entry file \`${out.entry}\` does not exist`, "create the file or fix `entry` in velith.toml");
  }
  const dependencies = deps.map((d) => {
    const depDir = resolve(dir, d.path);
    return { name: d.name, path: d.path, dir: depDir };
  });
  return { dir, file: resolve(file), name: out.name!, version: out.version!, entry, entryText: out.entry!, dependencies };
}

/** Find velith.toml in this folder or the closest parent folder. */
export function findManifest(startDir: string): string | null {
  let dir = resolve(startDir);
  for (;;) {
    const file = join(dir, "velith.toml");
    if (existsSync(file) && statSync(file).isFile()) return file;
    const parent = dirname(dir);
    if (parent === dir) return null;
    dir = parent;
  }
}

/** Load the project that owns `startDir`, or give a clear E0407 error when no manifest exists. */
export function loadProject(startDir: string = process.cwd()): Project {
  const file = findManifest(startDir);
  if (file === null) {
    throw manifestError(
      join(resolve(startDir), "velith.toml"),
      1,
      `no velith.toml found in \`${resolve(startDir)}\` or its parent folders`,
      "run `velith init <name>` to make a project, or pass a source file to build or run",
    );
  }
  const root = readManifest(file);
  const packages = new Map<string, PackageInfo>();
  const searchDirs: string[] = [];
  const visiting = new Set<string>();
  const loaded = new Map<string, Manifest>();
  const walk = (manifest: Manifest, stack: string[]): void => {
    const key = manifest.file;
    if (visiting.has(key)) {
      const idx = stack.indexOf(key);
      const cycle = [...stack.slice(idx < 0 ? 0 : idx), key].map((f) => basename(dirname(f))).join(" -> ");
      throw manifestError(manifest.file, 1, `dependency cycle: ${cycle}`, "remove one path dependency from the cycle");
    }
    if (loaded.has(key)) return;
    visiting.add(key);
    for (const dep of manifest.dependencies) {
      const depManifestFile = join(dep.dir, "velith.toml");
      if (!existsSync(dep.dir) || !statSync(dep.dir).isDirectory()) {
        throw manifestError(manifest.file, 1, `dependency \`${dep.name}\` points to a missing folder \`${dep.path}\``, "check the path in [dependencies]");
      }
      if (!existsSync(depManifestFile)) {
        throw manifestError(manifest.file, 1, `dependency \`${dep.name}\` has no velith.toml in \`${dep.path}\``, "each path dependency needs its own velith.toml");
      }
      const child = readManifest(depManifestFile);
      if (child.name !== dep.name) {
        throw manifestError(manifest.file, 1, `dependency \`${dep.name}\` points to a package named \`${child.name}\``, "make the dependency key match the package name in its velith.toml");
      }
      const existing = packages.get(child.name);
      if (existing && existing.entry !== child.entry) {
        throw manifestError(manifest.file, 1, `dependency \`${child.name}\` resolves to two different folders`, "use one path for each package name");
      }
      if (!existing) {
        packages.set(child.name, { name: child.name, entry: child.entry, dir: child.dir });
        const entryDir = dirname(child.entry);
        if (!searchDirs.includes(entryDir)) searchDirs.push(entryDir);
      }
      walk(child, [...stack, key]);
    }
    visiting.delete(key);
    loaded.set(key, manifest);
  };
  walk(root, []);
  const modules: ModuleLoadOptions = { packages, searchDirs };
  return { root, packages, modules };
}

/** Project context for an explicit source file: use the closest velith.toml when present. */
export function projectForFile(file: string): Project | null {
  const found = findManifest(dirname(resolve(file)));
  if (found === null) return null;
  const project = loadProject(dirname(found));
  return project;
}
