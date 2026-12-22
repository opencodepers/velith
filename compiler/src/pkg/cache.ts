// Package cache under the user's home (v0.18): git mirrors/checkouts and registry archives.
// The cache is never placed inside the project folder.

import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { err } from "../diagnostics.ts";
import { readManifest, type GitRefKind, type Manifest } from "../manifest.ts";
import { contentHashDir, extractPackageArchive, sha256Hex, sha256Tag } from "./archive.ts";
import { fetchRegistryArchive, readRegistryIndex, registryConfigForSource, type RegistryConfig } from "./registry.ts";

export interface MaterializedPackage {
  name: string;
  version: string;
  dir: string;
  manifest: Manifest;
  fromCache: boolean;
}

export function velithHome(): string {
  const override = process.env.VELITH_HOME;
  if (override && override.trim() !== "") return resolve(override.trim());
  return join(homedir(), ".velith");
}

export function cacheRoot(): string {
  return join(velithHome(), "cache");
}

function packageError(file: string, message: string, help?: string) {
  return err("E0408", message, { file, line: 1, col: 1, offset: 0 }, 1, help);
}

export interface GitSourceParts {
  url: string;
  refKind: GitRefKind;
  ref: string;
  commit: string;
}

export function gitSourceString(url: string, refKind: GitRefKind, ref: string, commit: string): string {
  return `git+${url}?${refKind}=${ref}#${commit}`;
}

export function parseGitSource(source: string): GitSourceParts | null {
  const m = /^git\+(.+)\?(tag|rev|branch)=([^#]+)#([0-9a-f]{40})$/.exec(source);
  if (!m) return null;
  return { url: m[1]!, refKind: m[2] as GitRefKind, ref: m[3]!, commit: m[4]! };
}

export function pathSourceString(relPosix: string): string {
  return `path+${relPosix}`;
}

function runGit(args: string[], cwd?: string): { status: number; stdout: string; stderr: string } {
  const r = spawnSync("git", args, { cwd, encoding: "utf8", env: { ...process.env, GIT_TERMINAL_PROMPT: "0" } });
  if (r.error) {
    throw packageError("git", `cannot run git: ${r.error.message}`, "install git and put it on PATH");
  }
  return { status: r.status ?? 1, stdout: r.stdout ?? "", stderr: r.stderr ?? "" };
}

function gitMirrorDir(url: string): { base: string; repo: string } {
  const base = join(cacheRoot(), "git", sha256Hex(url).slice(0, 16));
  return { base, repo: join(base, "repo.git") };
}

function ensureGitMirror(url: string, fetch: boolean): string {
  const { base, repo } = gitMirrorDir(url);
  let newlyCreated = false;
  if (!existsSync(repo)) {
    mkdirSync(base, { recursive: true });
    let r = runGit(["init", "--bare", repo]);
    if (r.status !== 0) throw packageError(url, `cannot create git cache for \`${url}\``, r.stderr.trim());
    r = runGit(["--git-dir", repo, "remote", "add", "origin", url]);
    if (r.status !== 0) throw packageError(url, `cannot configure git cache for \`${url}\``, r.stderr.trim());
    newlyCreated = true;
  }
  if (fetch || newlyCreated) {
    const r = runGit(["--git-dir", repo, "fetch", "--tags", "origin", "+refs/heads/*:refs/remotes/origin/*"]);
    if (r.status !== 0) {
      throw packageError(url, `cannot fetch git dependency \`${url}\``, r.stderr.trim().split("\n").slice(0, 3).join(" | "));
    }
  }
  return repo;
}

export function resolveGitRef(url: string, refKind: GitRefKind, ref: string): string {
  const repo = ensureGitMirror(url, true);
  const candidates: string[] = [];
  if (refKind === "tag") candidates.push(`refs/tags/${ref}^{commit}`);
  else if (refKind === "branch") candidates.push(`refs/remotes/origin/${ref}^{commit}`);
  else candidates.push(`${ref}^{commit}`);
  for (const candidate of candidates) {
    let r = runGit(["--git-dir", repo, "rev-parse", "--verify", "--quiet", candidate]);
    if (r.status === 0 && /^[0-9a-f]{40}$/.test(r.stdout.trim())) return r.stdout.trim();
    if (refKind === "rev") {
      const f = runGit(["--git-dir", repo, "fetch", "origin", ref]);
      if (f.status === 0) {
        r = runGit(["--git-dir", repo, "rev-parse", "--verify", "--quiet", candidate]);
        if (r.status === 0 && /^[0-9a-f]{40}$/.test(r.stdout.trim())) return r.stdout.trim();
      }
    }
  }
  const what = refKind === "tag" ? "tag" : refKind === "branch" ? "branch" : "rev";
  throw packageError(url, `git dependency \`${url}\` has no ${what} \`${ref}\``, "check the ref in velith.toml");
}

export function checkoutGitCommit(url: string, commit: string): { dir: string; fromCache: boolean } {
  const { base } = gitMirrorDir(url);
  const repo = ensureGitMirror(url, false);
  const dir = join(base, "checkouts", commit);
  const marker = join(dir, ".velith-ok");
  if (existsSync(marker)) return { dir, fromCache: true };
  // Make sure the commit is present in the mirror.
  let hasCommit = runGit(["--git-dir", repo, "cat-file", "-e", `${commit}^{commit}`]).status === 0;
  if (!hasCommit) {
    const f = runGit(["--git-dir", repo, "fetch", "origin", commit]);
    hasCommit = f.status === 0 && runGit(["--git-dir", repo, "cat-file", "-e", `${commit}^{commit}`]).status === 0;
  }
  if (!hasCommit) throw packageError("velith.lock", `git dependency \`${url}\` is missing commit \`${commit}\``, "check the lockfile or run `velith update`");
  mkdirSync(join(base, "checkouts"), { recursive: true });
  if (existsSync(dir)) rmSync(dir, { recursive: true, force: true });
  runGit(["--git-dir", repo, "worktree", "prune"]);
  let r = runGit(["--git-dir", repo, "worktree", "add", "--detach", dir, commit]);
  if (r.status !== 0) {
    if (existsSync(dir)) rmSync(dir, { recursive: true, force: true });
    const clone = runGit(["clone", "--quiet", "--no-checkout", repo, dir]);
    if (clone.status !== 0) throw packageError(url, `cannot check out git dependency \`${url}\``, clone.stderr.trim());
    r = runGit(["-C", dir, "checkout", "--quiet", "--detach", commit]);
    if (r.status !== 0) throw packageError(url, `cannot check out git dependency \`${url}\` at \`${commit}\``, r.stderr.trim());
  }
  writeFileSync(marker, `${commit}\n`, "utf8");
  return { dir, fromCache: false };
}

export function readCheckedOutManifest(dir: string, expectedName?: string, expectedVersion?: string): Manifest {
  const file = join(dir, "velith.toml");
  if (!existsSync(file)) {
    throw packageError(dir, `package folder \`${dir}\` has no velith.toml`, "each package must have a velith.toml at its root");
  }
  const manifest = readManifest(file);
  if (expectedName !== undefined && manifest.name !== expectedName) {
    throw packageError(file, `package \`${expectedName}\` resolved to a package named \`${manifest.name}\``, "make the dependency name match the package's velith.toml name");
  }
  if (expectedVersion !== undefined && manifest.version !== expectedVersion) {
    throw packageError(file, `package \`${manifest.name}\` version ${expectedVersion} has manifest version ${manifest.version}`, "the archive or git checkout does not match its metadata");
  }
  return manifest;
}

export async function materializeRegistryPackage(
  config: RegistryConfig,
  name: string,
  version: string,
  entry: { checksum: string; archive: string; dependencies: Record<string, string> },
  expectedChecksum?: string,
): Promise<MaterializedPackage> {
  const dir = join(cacheRoot(), "registry", name, version);
  const marker = join(dir, ".velith-checksum");
  if (existsSync(marker) && existsSync(join(dir, "velith.toml")) && readFileSync(marker, "utf8").trim() === entry.checksum) {
    const manifest = readCheckedOutManifest(dir, name, version);
    return { name, version, dir, manifest, fromCache: true };
  }
  if (expectedChecksum !== undefined && expectedChecksum !== entry.checksum) {
    throw packageError("velith.lock", `registry checksum for \`${name}\` ${version} is ${entry.checksum}, but velith.lock has ${expectedChecksum}`, "run `velith update`");
  }
  const archive = await fetchRegistryArchive(config, entry);
  if (sha256Tag(archive) !== entry.checksum) {
    throw packageError("velith.lock", `registry archive for \`${name}\` ${version} has a bad checksum`, "the registry archive changed or is damaged");
  }
  const parent = dirname(dir);
  mkdirSync(parent, { recursive: true });
  const tmp = join(parent, `.${version}.tmp-${process.pid}-${Date.now()}`);
  rmSync(tmp, { recursive: true, force: true });
  try {
    mkdirSync(tmp, { recursive: true });
    extractPackageArchive(archive, tmp);
    const manifest = readCheckedOutManifest(tmp, name, version);
    writeFileSync(join(tmp, ".velith-checksum"), `${entry.checksum}\n`, "utf8");
    if (existsSync(dir)) rmSync(dir, { recursive: true, force: true });
    renameSync(tmp, dir);
    return { name, version, dir, manifest, fromCache: false };
  } finally {
    if (existsSync(tmp)) rmSync(tmp, { recursive: true, force: true });
  }
}

export async function materializeRegistryFromIndex(
  config: RegistryConfig,
  name: string,
  version: string,
  expectedChecksum?: string,
): Promise<MaterializedPackage> {
  const index = await readRegistryIndex(config);
  const pkg = index.packages[name];
  if (!pkg) throw packageError("velith.lock", `registry \`${config.id}\` has no package \`${name}\``, "run `velith update`");
  const entry = pkg.versions[version];
  if (!entry) throw packageError("velith.lock", `package \`${name}\` has no version ${version} in registry \`${config.id}\``, "run `velith update`");
  return materializeRegistryPackage(config, name, version, entry, expectedChecksum);
}

/** Delete cached files for a package that no remaining lock entry needs. */
export function removeCachedPackage(name: string, version: string, source: string): string[] {
  const removed: string[] = [];
  if (source.startsWith("registry+")) {
    const dir = join(cacheRoot(), "registry", name, version);
    if (existsSync(dir)) {
      rmSync(dir, { recursive: true, force: true });
      removed.push(dir);
    }
  } else if (source.startsWith("git+")) {
    const parts = parseGitSource(source);
    if (parts) {
      const { base } = gitMirrorDir(parts.url);
      const dir = join(base, "checkouts", parts.commit);
      if (existsSync(dir)) {
        rmSync(dir, { recursive: true, force: true });
        removed.push(dir);
      }
    }
  }
  return removed;
}

/** Verify and materialize a git or path dependency; returns the package folder and manifest. */
export function materializeLocalPackage(
  kind: "git" | "path",
  source: string,
  rootDir: string,
  expectedName: string,
  expectedVersion: string,
  expectedChecksum?: string,
): MaterializedPackage {
  if (kind === "path") {
    if (!source.startsWith("path+")) throw packageError("velith.lock", `bad path source \`${source}\``, "run `velith update`");
    const rel = source.slice("path+".length);
    const dir = resolve(rootDir, rel);
    const manifest = readCheckedOutManifest(dir, expectedName, expectedVersion);
    const checksum = contentHashDir(dir, manifest);
    if (expectedChecksum !== undefined && checksum !== expectedChecksum) {
      throw packageError("velith.lock", `path dependency \`${expectedName}\` changed since velith.lock was written`, "run `velith update`");
    }
    return { name: expectedName, version: expectedVersion, dir, manifest, fromCache: true };
  }
  const parts = parseGitSource(source);
  if (!parts) throw packageError("velith.lock", `bad git source \`${source}\``, "run `velith update`");
  const checkout = checkoutGitCommit(parts.url, parts.commit);
  const manifest = readCheckedOutManifest(checkout.dir, expectedName, expectedVersion);
  const checksum = contentHashDir(checkout.dir, manifest);
  if (expectedChecksum !== undefined && checksum !== expectedChecksum) {
    throw packageError("velith.lock", `git dependency \`${expectedName}\` content does not match velith.lock`, "run `velith update`");
  }
  return { name: expectedName, version: expectedVersion, dir: checkout.dir, manifest, fromCache: checkout.fromCache };
}

/** Materialize a registry lock entry using its lock source, honoring the lock checksum. */
export async function materializeRegistryLockPackage(
  source: string,
  name: string,
  version: string,
  expectedChecksum: string,
  configured?: RegistryConfig,
): Promise<MaterializedPackage> {
  const config = registryConfigForSource(source, configured);
  return materializeRegistryFromIndex(config, name, version, expectedChecksum);
}
