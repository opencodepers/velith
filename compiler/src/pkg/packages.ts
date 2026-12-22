// High-level project loading and package commands (v0.18, remove/dev v0.25).

import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import {
  findManifest,
  loadProject,
  manifestError,
  packageError,
  readManifest,
  type DependencySpec,
  type Manifest,
  type Project,
} from "../manifest.ts";
import { removeCachedPackage } from "./cache.ts";
import { diffLocks, materializeLockfile, resolveProject, type LockDiff, type Resolution } from "./resolver.ts";
import { CURRENT_LOCK_VERSION, readLockfile, serializeLockfile, validateLockfileForManifest, type Lockfile, type LockPackage } from "./lockfile.ts";
import { configuredRegistry, readRegistryIndex } from "./registry.ts";
import { parseRange, parseVersion, sortVersionsDescending } from "./semver.ts";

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
    if (lock.migratedFrom === 1) {
      writeFileSync(lockFile, serializeLockfile(lock.packages, CURRENT_LOCK_VERSION), "utf8");
    }
    const mat = await materializeLockfile(root, lock, configured);
    return { root, packages: mat.modules.packages!, modules: mat.modules, lock, fetched: mat.fetched, cached: mat.cached };
  }
  if (root.dependencies.every((d) => d.source.kind === "path") && root.devDependencies.every((d) => d.source.kind === "path")) {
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

function dependencyKeyRe(name: string): RegExp {
  return new RegExp(`^\\s*${name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\s*=`);
}

function sectionBounds(lines: string[], heading: string): { start: number; end: number } | null {
  const start = lines.findIndex((l) => l.trim() === `[${heading}]`);
  if (start < 0) return null;
  let end = lines.length;
  for (let i = start + 1; i < lines.length; i++) {
    if (lines[i]!.trim().startsWith("[")) {
      end = i;
      break;
    }
  }
  return { start, end };
}

/** Insert or replace a registry dependency line in velith.toml, preserving other text. */
export function editManifestDependency(manifest: Manifest, name: string, range: string, dev = false): string {
  const original = readFileSync(manifest.file, "utf8");
  const lines = original.split(/\r?\n/);
  const heading = dev ? "dev-dependencies" : "dependencies";
  const bounds = sectionBounds(lines, heading);
  const entry = `${name} = "${range}"`;
  if (bounds === null) {
    let text = original;
    if (!text.endsWith("\n")) text += "\n";
    if (text.trim() !== "") text += "\n";
    text += `[${heading}]\n${entry}\n`;
    return text;
  }
  const keyRe = dependencyKeyRe(name);
  for (let i = bounds.start + 1; i < bounds.end; i++) {
    if (keyRe.test(lines[i]!)) {
      lines[i] = entry;
      return lines.join("\n");
    }
  }
  // Insert after the last non-empty dependency line (or right after the header).
  let insert = bounds.start + 1;
  for (let i = bounds.start + 1; i < bounds.end; i++) {
    if (lines[i]!.trim() !== "") insert = i + 1;
  }
  lines.splice(insert, 0, entry);
  return lines.join("\n");
}

function removeManifestDependencyLine(manifest: Manifest, name: string, dev: boolean): string | null {
  const original = readFileSync(manifest.file, "utf8");
  const lines = original.split(/\r?\n/);
  const heading = dev ? "dev-dependencies" : "dependencies";
  const bounds = sectionBounds(lines, heading);
  if (bounds === null) return null;
  const keyRe = dependencyKeyRe(name);
  for (let i = bounds.start + 1; i < bounds.end; i++) {
    if (keyRe.test(lines[i]!)) {
      lines.splice(i, 1);
      return lines.join("\n");
    }
  }
  return null;
}

function parseAddArg(arg: string): { name: string; range: string | null } {
  const at = arg.indexOf("@");
  if (at < 0) return { name: arg, range: null };
  const name = arg.slice(0, at);
  const range = arg.slice(at + 1);
  if (name === "" || range === "") throw packageError(`bad \`velith add\` argument \`${arg}\``, "write `velith add <name>` or `velith add <name>@<range>`");
  return { name, range };
}

export interface AddOptions {
  dev?: boolean;
  pre?: boolean;
}

export interface AddResult {
  manifestText: string;
  oldManifestText: string;
  name: string;
  range: string;
  version: string;
  dev: boolean;
  resolution: Resolution;
  lockFile: string;
  diff: LockDiff;
}

export async function addDependency(startDir: string, arg: string, opts: AddOptions = {}): Promise<AddResult> {
  const file = rootManifestFile(startDir);
  const root = readManifest(file);
  const configured = configuredRegistry(root.dir);
  const parsed = parseAddArg(arg);
  const dev = opts.dev === true;
  const pre = opts.pre === true;
  if (!/^[a-z][a-z0-9_-]*$/.test(parsed.name)) {
    throw packageError(`bad package name \`${parsed.name}\``, "registry package names use lowercase letters, digits, `_` and `-`, and start with a letter");
  }
  const target = dev ? root.devDependencies : root.dependencies;
  const other = dev ? root.dependencies : root.devDependencies;
  if (!target.some((d) => d.name === parsed.name) && other.some((d) => d.name === parsed.name)) {
    const otherSection = dev ? "dependencies" : "dev-dependencies";
    throw packageError(
      `package \`${parsed.name}\` is already in [${otherSection}]`,
      `remove it first or use \`velith add${dev ? "" : " --dev"} ${parsed.name}\``,
    );
  }
  let range = parsed.range;
  if (range !== null) {
    if (!parseRange(range)) throw packageError(`bad version range \`${range}\``, "use a range like ^1.2.3, ~1.2.3, >=1.2.0, <2.0.0, 1.2.3, 1.2.3-rc.1 or *");
  } else {
    const index = await readRegistryIndex(configured);
    const pkg = index.packages[parsed.name];
    if (!pkg) {
      throw packageError(`package \`${parsed.name}\` is not in the registry \`${configured.id}\``, "check the package name or publish it first");
    }
    const all = sortVersionsDescending(Object.keys(pkg.versions)).filter((v) => parseVersion(v) !== null);
    const versions = pre ? all : all.filter((v) => {
      const parsedVersion = parseVersion(v)!;
      return !parsedVersion.prerelease || parsedVersion.prerelease.length === 0;
    });
    if (versions.length === 0) {
      if (!pre && all.length > 0) {
        throw packageError(`package \`${parsed.name}\` has no stable published versions`, "pass --pre to allow a pre-release version");
      }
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
  const updated = editManifestDependency({ ...root, file }, parsed.name, range, dev);
  writeFileSync(file, updated, "utf8");
  let resolution: Resolution;
  let newRoot: Manifest;
  try {
    newRoot = readManifest(file);
    resolution = await resolveProject(newRoot, configured, { includePrerelease: pre });
  } catch (e) {
    writeFileSync(file, oldManifest, "utf8");
    throw e;
  }
  const lockFile = join(newRoot.dir, "velith.lock");
  writeFileSync(lockFile, resolution.lockText, "utf8");
  const targetEntry = resolution.lock.packages.find((p) => p.name === parsed.name);
  return {
    manifestText: updated,
    oldManifestText: oldManifest,
    name: parsed.name,
    range,
    version: targetEntry?.version ?? "",
    dev,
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

export async function updateProject(startDir: string, opts: { pre?: boolean } = {}): Promise<UpdateResult> {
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
  const resolution = await resolveProject(root, configured, { includePrerelease: opts.pre === true });
  writeFileSync(lockFile, resolution.lockText, "utf8");
  return { resolution, lockFile, diff: diffLocks(oldPackages, resolution.lock.packages) };
}

export interface InstallResult {
  root: Manifest;
  lock: Lockfile;
  fetched: number;
  cached: number;
  packageCount: number;
  migrated: boolean;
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
  const migrated = lock.migratedFrom === 1;
  if (migrated) writeFileSync(lockFile, serializeLockfile(lock.packages, CURRENT_LOCK_VERSION), "utf8");
  return { root, lock, fetched: mat.fetched, cached: mat.cached, packageCount: mat.packages.size, migrated };
}

export interface RemoveOptions {
  dev?: boolean;
}

export interface RemovedCacheEntry {
  name: string;
  version: string;
  paths: string[];
}

export interface RemoveResult {
  manifestText: string;
  oldManifestText: string;
  name: string;
  dev: boolean;
  lockFile: string;
  resolution: Resolution;
  diff: LockDiff;
  removedCache: RemovedCacheEntry[];
}

export async function removeDependency(startDir: string, name: string, opts: RemoveOptions = {}): Promise<RemoveResult> {
  const file = rootManifestFile(startDir);
  const root = readManifest(file);
  const dev = opts.dev === true;
  const target = dev ? root.devDependencies : root.dependencies;
  const other = dev ? root.dependencies : root.devDependencies;
  const lockFile = join(root.dir, "velith.lock");
  let oldLock: Lockfile | null = null;
  if (existsSync(lockFile)) {
    try {
      oldLock = readLockfile(lockFile);
    } catch {
      oldLock = null;
    }
  }
  const requesters = (oldLock?.packages ?? [])
    .filter((p) => p.name !== name && p.dependencies.some((dep) => dep.split(" ")[0] === name))
    .map((p) => p.name)
    .sort();
  if (!target.some((d) => d.name === name)) {
    if (other.some((d) => d.name === name)) {
      const otherSection = dev ? "dependencies" : "dev-dependencies";
      throw packageError(`package \`${name}\` is in [${otherSection}], not in [${dev ? "dev-dependencies" : "dependencies"}]`, `run \`velith remove${dev ? "" : " --dev"} ${name}\``);
    }
    if (requesters.length > 0) {
      throw packageError(`cannot remove \`${name}\`: package \`${requesters[0]}\` still needs it`, `remove \`${requesters[0]}\` first`);
    }
    throw packageError(`package \`${name}\` is not a dependency in velith.toml`, "check the package name in velith.toml");
  }
  if (requesters.length > 0) {
    const list = requesters.map((r) => `\`${r}\``).join(", ");
    throw packageError(
      `cannot remove \`${name}\`: ${requesters.length === 1 ? "package" : "packages"} ${list} still needs it`,
      `remove ${list} first`,
    );
  }
  const oldManifest = readFileSync(file, "utf8");
  const updated = removeManifestDependencyLine(root, name, dev);
  if (updated === null) {
    throw packageError(`package \`${name}\` is not a dependency in velith.toml`, "check the package name in velith.toml");
  }
  writeFileSync(file, updated, "utf8");
  const configured = configuredRegistry(root.dir);
  const oldPackages = oldLock?.packages ?? null;
  const hadPrerelease = (oldPackages ?? []).some((p) => {
    const v = parseVersion(p.version);
    return Boolean(v?.prerelease && v.prerelease.length > 0);
  });
  let resolution: Resolution;
  let newRoot: Manifest;
  try {
    newRoot = readManifest(file);
    resolution = await resolveProject(newRoot, configured, { includePrerelease: hadPrerelease });
  } catch (e) {
    writeFileSync(file, oldManifest, "utf8");
    throw e;
  }
  writeFileSync(lockFile, resolution.lockText, "utf8");
  const diff = diffLocks(oldPackages, resolution.lock.packages);
  const oldByName = new Map((oldPackages ?? []).map((p) => [p.name, p]));
  const removedCache: RemovedCacheEntry[] = [];
  for (const removed of diff.removed) {
    const oldEntry = oldByName.get(removed.name);
    if (!oldEntry) continue;
    if (oldEntry.source.startsWith("git+") && resolution.lock.packages.some((p) => p.source === oldEntry.source)) continue;
    const paths = removeCachedPackage(removed.name, removed.version, oldEntry.source);
    if (paths.length > 0) removedCache.push({ name: removed.name, version: removed.version, paths });
  }
  return {
    manifestText: updated,
    oldManifestText: oldManifest,
    name,
    dev,
    lockFile,
    resolution,
    diff,
    removedCache,
  };
}

/** Write the lockfile text for a resolution (helper for tests and callers). */
export function lockfileTextFor(packages: LockPackage[]): string {
  return serializeLockfile(packages, CURRENT_LOCK_VERSION);
}
