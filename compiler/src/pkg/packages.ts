// High-level project loading and package commands (v0.18).

import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import {
  findManifest,
  loadProject,
  manifestError,
  packageError,
  readManifest,
  type Manifest,
  type Project,
} from "../manifest.ts";
import { diffLocks, materializeLockfile, resolveProject, type LockDiff, type Resolution } from "./resolver.ts";
import { readLockfile, serializeLockfile, validateLockfileForManifest, type Lockfile, type LockPackage } from "./lockfile.ts";
import { configuredRegistry, readRegistryIndex } from "./registry.ts";
import { parseRange, sortVersionsDescending } from "./semver.ts";

export interface LoadedProject extends Project {
  lock: Lockfile | null;
  fetched: number;
  cached: number;
}

function rootManifestFile(startDir: string): string {
  const file = findManifest(startDir);
  if (file === null) {
    throw manifestError(
      join(resolve(startDir), "velith.toml"),
      1,
      `no velith.toml found in \`${resolve(startDir)}\` or its parent folders`,
      "run `velith init <name>` to make a project, or pass a source file to build or run",
    );
  }
  return file;
}

/** Load a project for build/run/check, honoring velith.lock and fetching locked packages if needed. */
export async function loadProjectResolved(startDir: string = process.cwd()): Promise<LoadedProject> {
  const file = rootManifestFile(startDir);
  const root = readManifest(file);
  const lockFile = join(root.dir, "velith.lock");
  const configured = configuredRegistry(root.dir);
  if (existsSync(lockFile)) {
    const lock = readLockfile(lockFile);
    if (lock === null) throw packageError("velith.lock is missing", "run `velith update`");
    validateLockfileForManifest(root, lock, configured);
    const mat = await materializeLockfile(root, lock, configured);
    return { root, packages: mat.modules.packages!, modules: mat.modules, lock, fetched: mat.fetched, cached: mat.cached };
  }
  if (root.dependencies.every((d) => d.source.kind === "path")) {
    const legacy = loadProject(root.dir);
    return { ...legacy, lock: null, fetched: 0, cached: 0 };
  }
  throw packageError("velith.lock is missing; this project has registry or git dependencies", "run `velith install` or `velith update` to write velith.lock");
}

/** Project context for an explicit source file, honoring the closest project's lockfile. */
export async function projectForFileResolved(file: string): Promise<LoadedProject | null> {
  const found = findManifest(dirname(resolve(file)));
  if (found === null) return null;
  return await loadProjectResolved(dirname(found));
}

/** Insert or replace a registry dependency line in velith.toml, preserving other text. */
export function editManifestDependency(manifest: Manifest, name: string, range: string): string {
  const original = readFileSync(manifest.file, "utf8");
  const lines = original.split(/\r?\n/);
  let start = lines.findIndex((l) => l.trim() === "[dependencies]");
  const entry = `${name} = "${range}"`;
  if (start < 0) {
    let text = original;
    if (!text.endsWith("\n")) text += "\n";
    text += `\n[dependencies]\n${entry}\n`;
    return text;
  }
  let end = lines.length;
  for (let i = start + 1; i < lines.length; i++) {
    if (lines[i]!.trim().startsWith("[")) {
      end = i;
      break;
    }
  }
  const keyRe = new RegExp(`^\\s*${name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\s*=`);
  for (let i = start + 1; i < end; i++) {
    if (keyRe.test(lines[i]!)) {
      lines[i] = entry;
      return lines.join("\n");
    }
  }
  // Insert after the last non-empty dependency line (or right after the header).
  let insert = start + 1;
  for (let i = start + 1; i < end; i++) {
    if (lines[i]!.trim() !== "") insert = i + 1;
  }
  lines.splice(insert, 0, entry);
  return lines.join("\n");
}

function parseAddArg(arg: string): { name: string; range: string | null } {
  const at = arg.indexOf("@");
  if (at < 0) return { name: arg, range: null };
  const name = arg.slice(0, at);
  const range = arg.slice(at + 1);
  if (name === "" || range === "") throw packageError(`bad \`velith add\` argument \`${arg}\``, "write `velith add <name>` or `velith add <name>@<range>`");
  return { name, range };
}

export interface AddResult {
  manifestText: string;
  oldManifestText: string;
  name: string;
  range: string;
  version: string;
  resolution: Resolution;
  lockFile: string;
  diff: LockDiff;
}

export async function addDependency(startDir: string, arg: string): Promise<AddResult> {
  const file = rootManifestFile(startDir);
  const root = readManifest(file);
  const configured = configuredRegistry(root.dir);
  const parsed = parseAddArg(arg);
  if (!/^[a-z][a-z0-9_-]*$/.test(parsed.name)) {
    throw packageError(`bad package name \`${parsed.name}\``, "registry package names use lowercase letters, digits, `_` and `-`, and start with a letter");
  }
  let range = parsed.range;
  if (range !== null) {
    if (!parseRange(range)) throw packageError(`bad version range \`${range}\``, "use a range like ^1.2.3, ~1.2.3, >=1.2.0, <2.0.0, 1.2.3 or *");
  } else {
    const index = await readRegistryIndex(configured);
    const pkg = index.packages[parsed.name];
    if (!pkg) {
      throw packageError(`package \`${parsed.name}\` is not in the registry \`${configured.id}\``, "check the package name or publish it first");
    }
    const versions = sortVersionsDescending(Object.keys(pkg.versions));
    if (versions.length === 0 || !/^\d+\.\d+\.\d+$/.test(versions[0]!)) {
      throw packageError(`package \`${parsed.name}\` has no published versions`, "publish a version first");
    }
    range = `^${versions[0]!}`;
  }
  const oldManifest = readFileSync(file, "utf8");
  const oldLockFile = join(root.dir, "velith.lock");
  let oldLock: Lockfile | null = null;
  if (existsSync(oldLockFile)) {
    try {
      oldLock = readLockfile(oldLockFile);
    } catch {
      oldLock = null;
    }
  }
  const updated = editManifestDependency({ ...root, file }, parsed.name, range);
  writeFileSync(file, updated, "utf8");
  let resolution: Resolution;
  let newRoot: Manifest;
  try {
    newRoot = readManifest(file);
    resolution = await resolveProject(newRoot, configured);
  } catch (e) {
    writeFileSync(file, oldManifest, "utf8");
    throw e;
  }
  const lockFile = join(newRoot.dir, "velith.lock");
  writeFileSync(lockFile, resolution.lockText, "utf8");
  const target = resolution.lock.packages.find((p) => p.name === parsed.name);
  return {
    manifestText: updated,
    oldManifestText: oldManifest,
    name: parsed.name,
    range,
    version: target?.version ?? "",
    resolution,
    lockFile,
    diff: diffLocks(oldLock?.packages ?? null, resolution.lock.packages),
  };
}

export interface UpdateResult {
  resolution: Resolution;
  lockFile: string;
  diff: LockDiff;
}

export async function updateProject(startDir: string): Promise<UpdateResult> {
  const file = rootManifestFile(startDir);
  const root = readManifest(file);
  const configured = configuredRegistry(root.dir);
  const lockFile = join(root.dir, "velith.lock");
  let oldPackages: LockPackage[] | null = null;
  if (existsSync(lockFile)) {
    try {
      oldPackages = readLockfile(lockFile)?.packages ?? null;
    } catch {
      oldPackages = null;
    }
  }
  const resolution = await resolveProject(root, configured);
  writeFileSync(lockFile, resolution.lockText, "utf8");
  return { resolution, lockFile, diff: diffLocks(oldPackages, resolution.lock.packages) };
}

export interface InstallResult {
  root: Manifest;
  lock: Lockfile;
  fetched: number;
  cached: number;
  packageCount: number;
}

export async function installProject(startDir: string): Promise<InstallResult> {
  const file = rootManifestFile(startDir);
  const root = readManifest(file);
  const lockFile = join(root.dir, "velith.lock");
  if (!existsSync(lockFile)) {
    throw packageError("velith.lock is missing; `velith install` needs a lockfile", "run `velith update` to resolve dependencies and write velith.lock");
  }
  const lock = readLockfile(lockFile);
  if (lock === null) throw packageError("velith.lock is missing", "run `velith update`");
  const configured = configuredRegistry(root.dir);
  validateLockfileForManifest(root, lock, configured);
  const mat = await materializeLockfile(root, lock, configured);
  return { root, lock, fetched: mat.fetched, cached: mat.cached, packageCount: mat.packages.size };
}

/** Write the lockfile text for a resolution (helper for tests and callers). */
export function lockfileTextFor(packages: LockPackage[]): string {
  return serializeLockfile(packages);
}
