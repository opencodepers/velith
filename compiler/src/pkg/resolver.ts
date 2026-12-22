// Dependency resolution: highest matching versions, transitive deps, cycle detection (v0.18).

import { relative, sep } from "node:path";
import { err } from "../diagnostics.ts";
import { readManifest, type DependencySpec, type Manifest } from "../manifest.ts";
import type { ModuleLoadOptions, PackageInfo } from "../modules.ts";
import { contentHashDir } from "./archive.ts";
import {
  checkoutGitCommit,
  gitSourceString,
  materializeLocalPackage,
  materializeRegistryLockPackage,
  materializeRegistryPackage,
  pathSourceString,
  readCheckedOutManifest,
  resolveGitRef,
  type MaterializedPackage,
} from "./cache.ts";
import { computeLockHash, serializeLockfile, type Lockfile, type LockPackage } from "./lockfile.ts";
import { readRegistryIndex, registrySource, type RegistryConfig, type RegistryIndex, type RegistryVersion } from "./registry.ts";
import { parseVersion, satisfiesRange, sortVersionsDescending } from "./semver.ts";

export interface Resolution {
  lock: Lockfile;
  lockText: string;
  packages: Map<string, MaterializedPackage>;
  modules: ModuleLoadOptions;
  fetched: number;
  cached: number;
}

interface Constraint {
  from: string;
  fromKind: "root" | "path" | "git" | "registry";
  dep: DependencySpec;
}

interface Candidate {
  name: string;
  version: string;
  source: string;
  checksum: string;
  kind: "path" | "git" | "registry";
  deps: DependencySpec[];
  dir?: string;
  manifest?: Manifest;
  fromCache?: boolean;
  registryEntry?: RegistryVersion;
}

function depError(message: string, help?: string) {
  return err("E0408", message, { file: "velith.toml", line: 1, col: 1, offset: 0 }, 1, help);
}

function expectedPathSource(root: Manifest, depDir: string): string {
  const rel = relative(root.dir, depDir).split(sep).join("/");
  return pathSourceString(rel === "" ? "." : rel);
}

function describeSource(dep: DependencySpec): string {
  const s = dep.source;
  if (s.kind === "path") return `path ${s.path}`;
  if (s.kind === "git") return `git ${s.url} (${s.refKind} ${s.ref})`;
  return `registry ${s.range}`;
}

function registryDeps(entry: RegistryVersion): DependencySpec[] {
  return Object.keys(entry.dependencies ?? {}).sort().map((name) => ({
    name,
    source: { kind: "registry", range: entry.dependencies[name]! },
    line: 1,
  }));
}

async function chooseCandidate(
  name: string,
  constraints: Constraint[],
  root: Manifest,
  configured: RegistryConfig,
  indexes: Map<string, RegistryIndex>,
  includePrerelease: boolean,
): Promise<Candidate> {
  const kinds = new Set(constraints.map((c) => c.dep.source.kind));
  if (kinds.size > 1) {
    const parts = constraints.map((c) => `${c.from} needs ${describeSource(c.dep)}`).join("; ");
    throw depError(`dependency \`${name}\` has conflicting sources: ${parts}`, "use one source (path, git or registry) for each package name");
  }
  const kind = constraints[0]!.dep.source.kind;
  if (kind === "path") {
    let dir: string | null = null;
    for (const c of constraints) {
      const s = c.dep.source;
      if (s.kind !== "path") continue;
      if (dir === null) dir = s.dir;
      else if (dir !== s.dir) {
        const parts = constraints.map((x) => `${x.from} needs ${describeSource(x.dep)}`).join("; ");
        throw depError(`dependency \`${name}\` points to two folders: ${parts}`, "use one folder for each package name");
      }
      if (c.fromKind === "git" || c.fromKind === "registry") {
        throw depError(`package \`${c.from}\` uses path dependency \`${name}\`, but only local projects and path packages can use path dependencies`, "use a registry or git dependency in a published or git package");
      }
    }
    const depDir = dir!;
    const manifest = readCheckedOutManifest(depDir, name);
    const checksum = contentHashDir(depDir, manifest);
    return {
      name,
      version: manifest.version,
      source: expectedPathSource(root, depDir),
      checksum,
      kind: "path",
      deps: manifest.dependencies,
      dir: depDir,
      manifest,
    };
  }
  if (kind === "git") {
    const first = constraints[0]!.dep.source;
    if (first.kind !== "git") throw depError(`internal source error for \`${name}\``);
    for (const c of constraints) {
      const s = c.dep.source;
      if (s.kind !== "git" || s.url !== first.url || s.refKind !== first.refKind || s.ref !== first.ref) {
        const parts = constraints.map((x) => `${x.from} needs ${describeSource(x.dep)}`).join("; ");
        throw depError(`dependency \`${name}\` has conflicting git sources: ${parts}`, "use the same git URL and ref for each package name");
      }
    }
    const commit = resolveGitRef(first.url, first.refKind, first.ref);
    const checkout = checkoutGitCommit(first.url, commit);
    const manifest = readCheckedOutManifest(checkout.dir, name);
    const checksum = contentHashDir(checkout.dir, manifest);
    return {
      name,
      version: manifest.version,
      source: gitSourceString(first.url, first.refKind, first.ref, commit),
      checksum,
      kind: "git",
      deps: manifest.dependencies,
      dir: checkout.dir,
      manifest,
      fromCache: checkout.fromCache,
    };
  }
  // Registry: every constraint is a semver range.
  let index = indexes.get(configured.id);
  if (!index) {
    index = await readRegistryIndex(configured);
    indexes.set(configured.id, index);
  }
  const pkg = index.packages[name];
  if (!pkg) {
    const who = constraints.map((c) => `${c.from} needs ${describeSource(c.dep)}`).join("; ");
    throw depError(`package \`${name}\` is not in the registry \`${configured.id}\` (${who})`, "check the package name or publish it first");
  }
  const ranges: { from: string; range: string }[] = [];
  for (const c of constraints) {
    if (c.dep.source.kind !== "registry") continue;
    ranges.push({ from: c.from, range: c.dep.source.range });
  }
  const versions = sortVersionsDescending(Object.keys(pkg.versions)).filter((v) => {
    if (!parseVersion(v)) return false;
    return ranges.every((r) => satisfiesRange(v, r.range, { includePrerelease }));
  });
  if (versions.length === 0) {
    const ask = ranges.map((r) => `${r.from} needs ${r.range}`).join("; ");
    const all = sortVersionsDescending(Object.keys(pkg.versions)).join(", ") || "none";
    throw depError(`no version of \`${name}\` satisfies all requirements (${ask}); registry versions: ${all}`, "widen a version range in velith.toml, ask for a pre-release range, or pass --pre");
  }
  const version = versions[0]!;
  const entry = pkg.versions[version]!;
  return {
    name,
    version,
    source: registrySource(configured),
    checksum: entry.checksum,
    kind: "registry",
    deps: registryDeps(entry),
    registryEntry: entry,
  };
}

function candidateKey(c: Candidate | undefined): string {
  if (!c) return "none";
  return `${c.kind}|${c.version}|${c.source}|${c.checksum}`;
}

/** Resolve root's dependencies from scratch and materialize every package into the cache. */
export async function resolveProject(
  root: Manifest,
  configured: RegistryConfig,
  options: { includePrerelease?: boolean } = {},
): Promise<Resolution> {
  const includePrerelease = options.includePrerelease === true;
  const indexes = new Map<string, RegistryIndex>();
  let selected = new Map<string, Candidate>();
  let constraints = new Map<string, Constraint[]>();
  let stable = false;
  for (let iter = 0; iter < 100; iter++) {
    constraints = new Map<string, Constraint[]>();
    // [dev-dependencies] are roots only for this project; candidate deps use
    // only each package's regular [dependencies].
    const rootDeps = [...root.dependencies, ...root.devDependencies];
    const queue: Constraint[] = rootDeps.map((dep) => ({ from: root.name, fromKind: "root", dep }));
    const expanded = new Set<string>();
    while (queue.length > 0) {
      const c = queue.shift()!;
      const list = constraints.get(c.dep.name) ?? [];
      list.push(c);
      constraints.set(c.dep.name, list);
      if (!expanded.has(c.dep.name)) {
        expanded.add(c.dep.name);
        const cand = selected.get(c.dep.name);
        if (cand) {
          for (const child of cand.deps) {
            queue.push({ from: c.dep.name, fromKind: cand.kind, dep: child });
          }
        }
      }
    }
    const next = new Map<string, Candidate>();
    for (const [name, cons] of constraints) {
      const cand = await chooseCandidate(name, cons, root, configured, indexes, includePrerelease);
      next.set(name, cand);
    }
    let same = true;
    for (const [name, cand] of next) {
      if (candidateKey(selected.get(name)) !== candidateKey(cand)) {
        same = false;
        break;
      }
    }
    selected = next;
    if (same) {
      stable = true;
      break;
    }
  }
  if (!stable) {
    throw depError("dependency resolution did not settle; check for conflicting version ranges", "use compatible ranges in velith.toml");
  }

  // Cycle detection over the selected dependency graph.
  const visiting = new Set<string>();
  const visited = new Set<string>();
  const visit = (name: string, stack: string[]): void => {
    if (visiting.has(name)) {
      const idx = stack.indexOf(name);
      const cycle = [...stack.slice(idx < 0 ? 0 : idx), name].join(" -> ");
      throw depError(`dependency cycle: ${cycle}`, "remove one dependency from the cycle");
    }
    if (visited.has(name)) return;
    visiting.add(name);
    const cand = selected.get(name);
    if (cand) {
      for (const dep of cand.deps) {
        if (!selected.has(dep.name)) throw depError(`internal error: dependency \`${dep.name}\` was not resolved`);
        visit(dep.name, [...stack, name]);
      }
    }
    visiting.delete(name);
    visited.add(name);
  };
  for (const dep of [...root.dependencies, ...root.devDependencies]) visit(dep.name, []);

  const runtimeReach = new Set<string>();
  const markRuntime = (name: string): void => {
    if (runtimeReach.has(name)) return;
    const cand = selected.get(name);
    if (!cand) return;
    runtimeReach.add(name);
    for (const dep of cand.deps) markRuntime(dep.name);
  };
  for (const dep of root.dependencies) markRuntime(dep.name);

  const lockPackages: LockPackage[] = [];
  for (const name of [...selected.keys()].sort()) {
    const c = selected.get(name)!;
    const deps = [...new Set(c.deps.map((d) => d.name))].sort().map((d) => {
      const target = selected.get(d);
      if (!target) throw depError(`internal error: dependency \`${d}\` was not resolved`);
      return `${d} ${target.version}`;
    });
    lockPackages.push({ name: c.name, version: c.version, source: c.source, checksum: c.checksum, dependencies: deps, dev: !runtimeReach.has(name) });
  }
  const lockHash = computeLockHash(2, lockPackages);
  const lock: Lockfile = { version: 2, lockHash, packages: lockPackages };
  const lockText = serializeLockfile(lockPackages, 2);

  // Materialize every selected package into the cache (registry archives are verified here).
  const packages = new Map<string, MaterializedPackage>();
  let fetched = 0;
  let cached = 0;
  for (const name of [...selected.keys()].sort()) {
    const c = selected.get(name)!;
    let pkg: MaterializedPackage;
    if (c.kind === "registry") {
      pkg = await materializeRegistryPackage(configured, c.name, c.version, c.registryEntry!);
      // The archive manifest must agree with the index metadata used for resolution.
      const manifestDeps = pkg.manifest.dependencies;
      const want = c.registryEntry!.dependencies ?? {};
      const gotNames = manifestDeps.map((d) => d.name).sort();
      const wantNames = Object.keys(want).sort();
      const sameNames = gotNames.length === wantNames.length && gotNames.every((d, i) => d === wantNames[i]);
      const sameRanges = sameNames && manifestDeps.every((d) => d.source.kind === "registry" && d.source.range === want[d.name]);
      if (!sameNames || !sameRanges) {
        throw depError(`registry index dependencies for \`${c.name}\` ${c.version} do not match its velith.toml`, "fix the registry index entry");
      }
    } else {
      pkg = {
        name: c.name,
        version: c.version,
        dir: c.dir!,
        manifest: c.manifest!,
        fromCache: c.fromCache ?? true,
      };
    }
    if (pkg.fromCache) cached++;
    else fetched++;
    packages.set(name, pkg);
  }
  return { lock, lockText, packages, modules: modulesFor(root, packages), fetched, cached };
}

export function modulesFor(root: Manifest, packages: Map<string, MaterializedPackage>): ModuleLoadOptions {
  const infos = new Map<string, PackageInfo>();
  const searchDirs: string[] = [];
  for (const [name, pkg] of packages) {
    infos.set(name, { name, entry: pkg.manifest.entry, dir: pkg.manifest.dir });
    const entryDir = pkg.manifest.entry.slice(0, Math.max(pkg.manifest.entry.lastIndexOf("/"), pkg.manifest.entry.lastIndexOf("\\")));
    if (entryDir !== "" && !searchDirs.includes(entryDir)) searchDirs.push(entryDir);
  }
  return { packages: infos, searchDirs };
}

/** Materialize every locked package and verify its checksum; used by install and build. */
export async function materializeLockfile(
  root: Manifest,
  lock: Lockfile,
  configured: RegistryConfig,
): Promise<{ packages: Map<string, MaterializedPackage>; modules: ModuleLoadOptions; fetched: number; cached: number }> {
  const packages = new Map<string, MaterializedPackage>();
  let fetched = 0;
  let cached = 0;
  for (const entry of lock.packages) {
    let pkg: MaterializedPackage;
    if (entry.source.startsWith("registry+")) {
      pkg = await materializeRegistryLockPackage(entry.source, entry.name, entry.version, entry.checksum, configured);
    } else if (entry.source.startsWith("git+")) {
      pkg = materializeLocalPackage("git", entry.source, root.dir, entry.name, entry.version, entry.checksum);
    } else if (entry.source.startsWith("path+")) {
      pkg = materializeLocalPackage("path", entry.source, root.dir, entry.name, entry.version, entry.checksum);
    } else {
      throw err("E0408", `velith.lock has an unknown source \`${entry.source}\` for \`${entry.name}\``, { file: "velith.lock", line: 1, col: 1, offset: 0 }, 1, "run `velith update`");
    }
    if (pkg.fromCache) cached++;
    else fetched++;
    packages.set(entry.name, pkg);
  }
  return { packages, modules: modulesFor(root, packages), fetched, cached };
}

export interface LockDiff {
  added: { name: string; version: string }[];
  removed: { name: string; version: string }[];
  changed: { name: string; from: string; to: string }[];
}

export function diffLocks(before: LockPackage[] | null, after: LockPackage[]): LockDiff {
  const oldMap = new Map((before ?? []).map((p) => [p.name, p.version]));
  const newMap = new Map(after.map((p) => [p.name, p.version]));
  const added: LockDiff["added"] = [];
  const removed: LockDiff["removed"] = [];
  const changed: LockDiff["changed"] = [];
  for (const [name, version] of newMap) {
    if (!oldMap.has(name)) added.push({ name, version });
    else if (oldMap.get(name) !== version) changed.push({ name, from: oldMap.get(name)!, to: version });
  }
  for (const [name, version] of oldMap) {
    if (!newMap.has(name)) removed.push({ name, version });
  }
  const byName = (a: { name: string }, b: { name: string }): number => a.name.localeCompare(b.name);
  return { added: added.sort(byName), removed: removed.sort(byName), changed: changed.sort(byName) };
}
