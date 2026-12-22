// velith.toml manifest loader and project resolver (v0.13, extended v0.18).
// Supports a small, clear TOML subset:
//   name = "app"              (or [package] name = "app")
//   version = "0.1.0"
//   entry = "src/main.vel"
//   description = "..."       optional
//   license = "MIT"           optional
//   files = ["src", "README"] optional package files
//   authors = ["..."]         optional
//   [dependencies]
//   util = { path = "../util" }
//   text = "1.0"              registry range (or { version = "^1.0" })
//   lib = { git = "url", tag = "v1.0.0" }  (tag, rev or branch)
//   [dev-dependencies]        same entry forms; used only for the project itself

import { existsSync, readFileSync, statSync } from "node:fs";
import { basename, dirname, join, resolve } from "node:path";
import { err } from "./diagnostics.ts";
import type { ModuleLoadOptions, PackageInfo } from "./modules.ts";
import { isSemverRange, parseVersion } from "./pkg/semver.ts";

export type GitRefKind = "tag" | "rev" | "branch";

export type DependencySource =
  | { kind: "path"; path: string; dir: string }
  | { kind: "git"; url: string; refKind: GitRefKind; ref: string }
  | { kind: "registry"; range: string };

export interface DependencySpec {
  name: string;
  source: DependencySource;
  line: number;
}

export interface Manifest {
  dir: string;
  file: string;
  name: string;
  version: string;
  entry: string;
  entryText: string;
  description: string;
  license: string;
  files: string[] | null;
  authors: string[];
  dependencies: DependencySpec[];
  /** Dependencies for this project only; never resolved for packages that depend on it. */
  devDependencies: DependencySpec[];
}

export interface Project {
  root: Manifest;
  packages: Map<string, PackageInfo>;
  modules: ModuleLoadOptions;
}

export function manifestError(file: string, line: number, message: string, help?: string) {
  return err("E0407", message, { file, line, col: 1, offset: 0 }, 1, help);
}

export function packageError(message: string, help?: string) {
  return err("E0408", message, { file: "velith.toml", line: 1, col: 1, offset: 0 }, 1, help);
}

function stripComment(line: string): string {
  let quote = false;
  let bracket = 0;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i]!;
    if (ch === "\"" && line[i - 1] !== "\\") quote = !quote;
    else if (!quote && ch === "[") bracket++;
    else if (!quote && ch === "]") bracket = Math.max(0, bracket - 1);
    else if (ch === "#" && !quote && bracket === 0) return line.slice(0, i);
  }
  return line;
}

function parseString(raw: string, file: string, line: number, what: string): string {
  const text = raw.trim();
  if (text.length < 2 || text[0] !== "\"" || text[text.length - 1] !== "\"") {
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
    else if (next === "\"" || next === "\\") out += next;
    else throw manifestError(file, line, `unknown escape \\${next} in ${what}`, "use \\n, \\t, \\r, \\\" or \\\\");
  }
  return out;
}

function splitTopLevel(text: string, sep: string): string[] {
  const parts: string[] = [];
  let quote = false;
  let depth = 0;
  let start = 0;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i]!;
    if (ch === "\"" && text[i - 1] !== "\\") quote = !quote;
    else if (!quote && (ch === "[" || ch === "{")) depth++;
    else if (!quote && (ch === "]" || ch === "}")) depth--;
    else if (!quote && depth === 0 && ch === sep) {
      parts.push(text.slice(start, i));
      start = i + 1;
    }
  }
  parts.push(text.slice(start));
  return parts;
}

function parseStringArray(raw: string, file: string, line: number, what: string): string[] {
  const text = raw.trim();
  if (!text.startsWith("[") || !text.endsWith("]")) {
    throw manifestError(file, line, `${what} must be a list of strings`, `write ${what} = ["src", "README.md"]`);
  }
  const inner = text.slice(1, -1).trim();
  if (inner === "") return [];
  return splitTopLevel(inner, ",").map((part, idx) => {
    const t = part.trim();
    if (t === "") throw manifestError(file, line, `${what} has an empty item`, "remove the extra comma");
    return parseString(t, file, line, `${what} item ${idx + 1}`);
  });
}

function parseInlineTable(raw: string, file: string, line: number, depName: string): Map<string, string> {
  const text = raw.trim();
  if (!text.startsWith("{") || !text.endsWith("}")) {
    throw manifestError(file, line, `dependency \`${depName}\` has a bad value`, `write ${depName} = { version = "^1.0" } or ${depName} = { path = "../folder" }`);
  }
  const inner = text.slice(1, -1).trim();
  const map = new Map<string, string>();
  if (inner === "") return map;
  for (const part of splitTopLevel(inner, ",")) {
    const t = part.trim();
    if (t === "") continue;
    const eq = t.indexOf("=");
    if (eq <= 0) throw manifestError(file, line, `dependency \`${depName}\` has a bad entry \`${t}\``, "use key = value pairs");
    const key = t.slice(0, eq).trim();
    const value = t.slice(eq + 1).trim();
    if (!/^[A-Za-z_][A-Za-z0-9_-]*$/.test(key)) {
      throw manifestError(file, line, `dependency \`${depName}\` has a bad field \`${key}\``, "use letters, digits, `_` or `-`");
    }
    if (map.has(key)) throw manifestError(file, line, `dependency \`${depName}\` gives \`${key}\` more than once`, "keep one value for each field");
    map.set(key, value);
  }
  return map;
}

function looksLikePath(text: string): boolean {
  if (isSemverRange(text)) return false;
  return true;
}

export function parseDependencyValue(raw: string, file: string, line: number, depName: string, manifestDir: string): DependencySpec {
  const text = raw.trim();
  if (text.startsWith("\"")) {
    const value = parseString(text, file, line, `dependency \`${depName}\``);
    if (value === "") throw manifestError(file, line, `dependency \`${depName}\` must not be empty`, "give a version range or a path");
    if (looksLikePath(value)) {
      return { name: depName, source: { kind: "path", path: value, dir: resolve(manifestDir, value) }, line };
    }
    return { name: depName, source: { kind: "registry", range: value }, line };
  }
  if (!text.startsWith("{")) {
    throw manifestError(file, line, `dependency \`${depName}\` has a bad value`, `write ${depName} = { path = "../folder" } or ${depName} = { version = "^1.0" }`);
  }
  const fields = parseInlineTable(text, file, line, depName);
  const hasPath = fields.has("path");
  const hasGit = fields.has("git") || fields.has("url");
  const hasRegistry = fields.has("version") || fields.has("registry");
  const sources = Number(hasPath) + Number(hasGit) + Number(hasRegistry);
  if (sources !== 1) {
    throw manifestError(file, line, `dependency \`${depName}\` must have exactly one source`, `use { path = "..." }, { git = "...", tag|rev|branch = "..." } or { version = "^1.0" }`);
  }
  const allowed = hasPath ? new Set(["path"]) : hasGit ? new Set(["git", "url", "tag", "rev", "branch"]) : new Set(["version", "registry"]);
  for (const key of fields.keys()) {
    if (!allowed.has(key)) {
      throw manifestError(file, line, `dependency \`${depName}\` has unknown field \`${key}\``, `known fields here are ${[...allowed].join(", ")}`);
    }
  }
  if (hasPath) {
    const value = parseString(fields.get("path")!, file, line, `path for dependency \`${depName}\``);
    if (value.trim() === "") throw manifestError(file, line, `dependency \`${depName}\` has an empty path`, "give a folder path");
    return { name: depName, source: { kind: "path", path: value, dir: resolve(manifestDir, value) }, line };
  }
  if (hasGit) {
    if (fields.has("git") && fields.has("url")) {
      throw manifestError(file, line, `dependency \`${depName}\` gives both \`git\` and \`url\``, "use one URL field");
    }
    const url = parseString(fields.get("git") ?? fields.get("url")!, file, line, `url for dependency \`${depName}\``);
    const refs: { kind: GitRefKind; value: string }[] = [];
    if (fields.has("tag")) refs.push({ kind: "tag", value: parseString(fields.get("tag")!, file, line, `tag for dependency \`${depName}\``) });
    if (fields.has("rev")) refs.push({ kind: "rev", value: parseString(fields.get("rev")!, file, line, `rev for dependency \`${depName}\``) });
    if (fields.has("branch")) refs.push({ kind: "branch", value: parseString(fields.get("branch")!, file, line, `branch for dependency \`${depName}\``) });
    if (refs.length !== 1) {
      throw manifestError(file, line, `git dependency \`${depName}\` needs exactly one of tag, rev or branch`, `write ${depName} = { git = "${url}", tag = "v1.0.0" }`);
    }
    const ref = refs[0]!;
    if (url.trim() === "" || ref.value.trim() === "") throw manifestError(file, line, `git dependency \`${depName}\` has an empty url or ref`, "give a URL and a tag, rev or branch");
    return { name: depName, source: { kind: "git", url, refKind: ref.kind, ref: ref.value }, line };
  }
  const rangeKey = fields.has("version") ? "version" : "registry";
  const range = parseString(fields.get(rangeKey)!, file, line, `version for dependency \`${depName}\``);
  if (!isSemverRange(range)) {
    throw manifestError(file, line, `dependency \`${depName}\` has a bad version range \`${range}\``, "use a range like ^1.2.3, ~1.2.3, >=1.2.0, <2.0.0, 1.2.3 or *");
  }
  return { name: depName, source: { kind: "registry", range }, line };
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
  const deps: DependencySpec[] = [];
  const devDeps: DependencySpec[] = [];
  const seenDeps = new Set<string>();
  const seenDevDeps = new Set<string>();
  const lines = source.split(/\r?\n/);
  for (let i = 0; i < lines.length; i++) {
    const lineNo = i + 1;
    const text = stripComment(lines[i]!).trim();
    if (text === "") continue;
    if (text.startsWith("[")) {
      if (!text.endsWith("]")) throw manifestError(file, lineNo, "section header is not closed", "write [dependencies] on its own line");
      const name = text.slice(1, -1).trim();
      if (name === "package" || name === "dependencies" || name === "dev-dependencies") {
        section = name;
        continue;
      }
      throw manifestError(file, lineNo, `unknown section \`[${name}]\``, "known sections are [package], [dependencies] and [dev-dependencies]");
    }
    const eq = text.indexOf("=");
    if (eq <= 0) throw manifestError(file, lineNo, `expected \`key = "value"\``, "write one key and value on each line");
    const key = text.slice(0, eq).trim();
    const rawValue = text.slice(eq + 1).trim();
    if (!/^[A-Za-z_][A-Za-z0-9_-]*$/.test(key)) {
      throw manifestError(file, lineNo, `bad key \`${key}\``, "use letters, digits, `_` or `-`");
    }
    if (section === "dependencies" || section === "dev-dependencies") {
      const targetSeen = section === "dependencies" ? seenDeps : seenDevDeps;
      const otherSeen = section === "dependencies" ? seenDevDeps : seenDeps;
      if (targetSeen.has(key)) throw manifestError(file, lineNo, `dependency \`${key}\` is given more than once`, "keep one entry for each dependency");
      if (otherSeen.has(key)) {
        throw manifestError(file, lineNo, `dependency \`${key}\` is given in both [dependencies] and [dev-dependencies]`, "keep it in one section");
      }
      targetSeen.add(key);
      const spec = parseDependencyValue(rawValue, file, lineNo, key, dir);
      if (section === "dependencies") deps.push(spec);
      else devDeps.push(spec);
    } else {
      if (values.has(key)) throw manifestError(file, lineNo, `key \`${key}\` is given more than once`, "keep one value for each key");
      values.set(key, { value: rawValue, line: lineNo });
    }
  }
  const allowed = new Set(["name", "version", "entry", "description", "license", "files", "authors"]);
  for (const key of values.keys()) {
    if (!allowed.has(key)) {
      throw manifestError(file, values.get(key)!.line, `unknown key \`${key}\` in velith.toml`, "known keys are name, version, entry, description, license, files and authors");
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
  const optionalString = (key: string): string => {
    const v = values.get(key);
    if (!v) return "";
    return parseString(v.value, file, v.line, key);
  };
  const description = optionalString("description");
  const license = optionalString("license");
  let files: string[] | null = null;
  if (values.has("files")) {
    const v = values.get("files")!;
    files = parseStringArray(v.value, file, v.line, "files");
  }
  let authors: string[] = [];
  if (values.has("authors")) {
    const v = values.get("authors")!;
    authors = parseStringArray(v.value, file, v.line, "authors");
  }
  const entry = resolve(dir, out.entry!);
  if (!existsSync(entry) || !statSync(entry).isFile()) {
    const line = values.get("entry")!.line;
    throw manifestError(file, line, `entry file \`${out.entry}\` does not exist`, "create the file or fix `entry` in velith.toml");
  }
  return {
    dir,
    file: resolve(file),
    name: out.name!,
    version: out.version!,
    entry,
    entryText: out.entry!,
    description,
    license,
    files,
    authors,
    dependencies: deps,
    devDependencies: devDeps,
  };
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

/** Load the project that owns `startDir` using path dependencies only (legacy sync loader). */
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
  for (const dep of [...root.dependencies, ...root.devDependencies]) {
    if (dep.source.kind !== "path") {
      throw packageError(
        `dependency \`${dep.name}\` is not a path dependency; use the CLI with velith.lock`,
        "run `velith update` or `velith install` in the project",
      );
    }
  }
  const packages = new Map<string, PackageInfo>();
  const searchDirs: string[] = [];
  const visiting = new Set<string>();
  const loaded = new Map<string, Manifest>();
  const walk = (manifest: Manifest, stack: string[], includeDev: boolean): void => {
    const key = manifest.file;
    if (visiting.has(key)) {
      const idx = stack.indexOf(key);
      const cycle = [...stack.slice(idx < 0 ? 0 : idx), key].map((f) => basename(dirname(f))).join(" -> ");
      throw manifestError(manifest.file, 1, `dependency cycle: ${cycle}`, "remove one path dependency from the cycle");
    }
    if (loaded.has(key)) return;
    visiting.add(key);
    const children = includeDev ? [...manifest.dependencies, ...manifest.devDependencies] : manifest.dependencies;
    for (const dep of children) {
      if (dep.source.kind !== "path") {
        throw packageError(
          `dependency \`${dep.name}\` is not a path dependency; use the CLI with velith.lock`,
          "run `velith update` or `velith install` in the project",
        );
      }
      const depDir = dep.source.dir;
      const depPath = dep.source.path;
      const depManifestFile = join(depDir, "velith.toml");
      if (!existsSync(depDir) || !statSync(depDir).isDirectory()) {
        throw manifestError(manifest.file, 1, `dependency \`${dep.name}\` points to a missing folder \`${depPath}\``, "check the path in [dependencies]");
      }
      if (!existsSync(depManifestFile)) {
        throw manifestError(manifest.file, 1, `dependency \`${dep.name}\` has no velith.toml in \`${depPath}\``, "each path dependency needs its own velith.toml");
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
      walk(child, [...stack, key], false);
    }
    visiting.delete(key);
    loaded.set(key, manifest);
  };
  walk(root, [], true);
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

/** True when a version string is strict MAJOR.MINOR.PATCH. */
export function validManifestVersion(version: string): boolean {
  return parseVersion(version) !== null;
}
