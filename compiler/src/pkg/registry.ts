// Git-backed package registry: index reading, archive fetching and publishing (v0.18).
// The official test registry is the `registry/` folder in opencodepers/velith.
// It is a JSON index plus content-addressed tar.gz archives, not a hosted service.

import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { basename, dirname, join, resolve } from "node:path";
import { err } from "../diagnostics.ts";
import type { Manifest } from "../manifest.ts";
import { sha256Tag } from "./archive.ts";

export const OFFICIAL_REGISTRY_ID = "https://github.com/opencodepers/velith";

export interface RegistryVersion {
  checksum: string;
  archive: string;
  dependencies: Record<string, string>;
}

export interface RegistryPackage {
  name: string;
  description: string;
  license: string;
  versions: Record<string, RegistryVersion>;
}

export interface RegistryIndex {
  format: 1;
  packages: Record<string, RegistryPackage>;
}

export interface RegistryConfig {
  /** Lockfile source id, used as `registry+<id>`. */
  id: string;
  kind: "local" | "remote";
  dir?: string;
  baseUrl?: string;
  github?: { owner: string; repo: string };
}

function emptyIndex(): RegistryIndex {
  return { format: 1, packages: {} };
}

function parseGithubRepo(url: string): { owner: string; repo: string } | null {
  const m = /^https?:\/\/github\.com\/([^/]+)\/([^/#?]+?)(?:\.git)?\/?$/.exec(url);
  if (!m) return null;
  return { owner: m[1]!, repo: m[2]! };
}

function isOfficialLocalDir(dir: string): boolean {
  const abs = resolve(dir);
  return basename(abs) === "registry" && existsSync(join(dirname(abs), "compiler", "package.json"));
}

/** Find the local official registry checkout that owns `startDir` (or null). */
export function findLocalOfficialRegistry(startDir: string): string | null {
  let dir = resolve(startDir);
  for (;;) {
    if (existsSync(join(dir, "registry", "index.json")) && existsSync(join(dir, "compiler", "package.json"))) {
      return join(dir, "registry");
    }
    const parent = dirname(dir);
    if (parent === dir) return null;
    dir = parent;
  }
}

function configFromLocalDir(dir: string): RegistryConfig {
  const abs = resolve(dir);
  if (isOfficialLocalDir(abs)) return { id: OFFICIAL_REGISTRY_ID, kind: "local", dir: abs };
  return { id: abs, kind: "local", dir: abs };
}

function configFromRemoteUrl(url: string): RegistryConfig {
  const id = url.replace(/^git\+/, "");
  const gh = parseGithubRepo(id);
  if (gh) return { id: id.replace(/\/$/, ""), kind: "remote", github: gh, baseUrl: `https://raw.githubusercontent.com/${gh.owner}/${gh.repo}/main/registry` };
  return { id: id.replace(/\/$/, ""), kind: "remote", baseUrl: id.replace(/\/$/, "") };
}

/** Registry configuration for resolution and publishing. */
export function configuredRegistry(startDir: string = process.cwd()): RegistryConfig {
  const env = process.env.VELITH_REGISTRY;
  if (env && env.trim() !== "") {
    const raw = env.trim();
    if (/^https?:\/\//.test(raw) || raw.startsWith("git+https://") || raw.startsWith("git+http://")) return configFromRemoteUrl(raw);
    return configFromLocalDir(raw);
  }
  const local = findLocalOfficialRegistry(startDir);
  if (local) return configFromLocalDir(local);
  return configFromRemoteUrl(OFFICIAL_REGISTRY_ID);
}

/** Resolve the registry config that a lockfile source string points to. */
export function registryConfigForSource(source: string, configured?: RegistryConfig): RegistryConfig {
  if (!source.startsWith("registry+")) {
    throw err("E0408", `bad registry source \`${source}\``, { file: "velith.lock", line: 1, col: 1, offset: 0 }, 1, "run `velith update`");
  }
  const id = source.slice("registry+".length);
  const conf = configured ?? configuredRegistry();
  if (conf.kind === "local" && conf.id === id) return conf;
  if (id === OFFICIAL_REGISTRY_ID && conf.kind === "local" && conf.id === OFFICIAL_REGISTRY_ID) return conf;
  if (id.startsWith("http://") || id.startsWith("https://")) return configFromRemoteUrl(id);
  return configFromLocalDir(id);
}

function validateIndex(raw: unknown, where: string): RegistryIndex {
  if (!raw || typeof raw !== "object") {
    throw err("E0408", `registry index at \`${where}\` is not a JSON object`, { file: where, line: 1, col: 1, offset: 0 }, 1, "fix the registry index");
  }
  const obj = raw as Record<string, unknown>;
  if (obj.format !== 1 || typeof obj.packages !== "object" || obj.packages === null) {
    throw err("E0408", `registry index at \`${where}\` has a bad format`, { file: where, line: 1, col: 1, offset: 0 }, 1, "expected {\"format\": 1, \"packages\": {...}}");
  }
  return obj as unknown as RegistryIndex;
}

async function fetchText(url: string, what: string): Promise<string> {
  let response: Response;
  try {
    response = await fetch(url, { headers: { "User-Agent": "velith-package-manager" } });
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    throw err("E0408", `cannot reach the registry for ${what}`, { file: url, line: 1, col: 1, offset: 0 }, 1, msg);
  }
  if (!response.ok) {
    throw err("E0408", `registry request failed with HTTP ${response.status} for ${what}`, { file: url, line: 1, col: 1, offset: 0 }, 1, "check the registry URL and your network connection");
  }
  return await response.text();
}

async function fetchBytes(url: string, what: string): Promise<Buffer> {
  let response: Response;
  try {
    response = await fetch(url, { headers: { "User-Agent": "velith-package-manager" } });
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    throw err("E0408", `cannot reach the registry for ${what}`, { file: url, line: 1, col: 1, offset: 0 }, 1, msg);
  }
  if (!response.ok) {
    throw err("E0408", `registry download failed with HTTP ${response.status} for ${what}`, { file: url, line: 1, col: 1, offset: 0 }, 1, "check the registry URL and your network connection");
  }
  return Buffer.from(await response.arrayBuffer());
}

export async function readRegistryIndex(config: RegistryConfig, opts: { allowMissing?: boolean } = {}): Promise<RegistryIndex> {
  if (config.kind === "local") {
    const file = join(config.dir!, "index.json");
    if (!existsSync(file)) {
      if (opts.allowMissing) return emptyIndex();
      throw err("E0408", `registry index not found at \`${file}\``, { file, line: 1, col: 1, offset: 0 }, 1, "check VELITH_REGISTRY or publish a package first");
    }
    try {
      return validateIndex(JSON.parse(readFileSync(file, "utf8")), file);
    } catch (e) {
      if (e instanceof Error && "diag" in e) throw e;
      throw err("E0408", `registry index at \`${file}\` is not valid JSON`, { file, line: 1, col: 1, offset: 0 }, 1, e instanceof Error ? e.message : undefined);
    }
  }
  const url = `${config.baseUrl}/index.json`;
  if (opts.allowMissing) {
    try {
      const response = await fetch(url, { headers: { "User-Agent": "velith-package-manager" } });
      if (response.status === 404) return emptyIndex();
      if (!response.ok) {
        throw err("E0408", `registry request failed with HTTP ${response.status}`, { file: url, line: 1, col: 1, offset: 0 }, 1, "check the registry URL and your network connection");
      }
      return validateIndex(await response.json(), url);
    } catch (e) {
      if (e instanceof Error && "diag" in e) throw e;
      const msg = e instanceof Error ? e.message : String(e);
      throw err("E0408", "cannot reach the registry", { file: url, line: 1, col: 1, offset: 0 }, 1, msg);
    }
  }
  const text = await fetchText(url, "the package index");
  try {
    return validateIndex(JSON.parse(text), url);
  } catch (e) {
    if (e instanceof Error && "diag" in e) throw e;
    throw err("E0408", `registry index at \`${url}\` is not valid JSON`, { file: url, line: 1, col: 1, offset: 0 }, 1, e instanceof Error ? e.message : undefined);
  }
}

export async function fetchRegistryArchive(config: RegistryConfig, version: RegistryVersion): Promise<Buffer> {
  let data: Buffer;
  if (config.kind === "local") {
    const file = resolve(config.dir!, version.archive);
    if (!file.startsWith(resolve(config.dir!) + "/") && file !== resolve(config.dir!)) {
      throw err("E0408", `registry archive path \`${version.archive}\` escapes the registry`, { file: "velith.lock", line: 1, col: 1, offset: 0 }, 1, "fix the registry index");
    }
    if (!existsSync(file)) {
      throw err("E0408", `registry archive \`${version.archive}\` is missing`, { file: file, line: 1, col: 1, offset: 0 }, 1, "the registry index points to a missing archive");
    }
    data = readFileSync(file);
  } else {
    const url = `${config.baseUrl}/${version.archive.replace(/^\/+/, "")}`;
    data = await fetchBytes(url, `archive ${version.archive}`);
  }
  const actual = sha256Tag(data);
  if (actual !== version.checksum) {
    throw err("E0408", `archive checksum mismatch: expected ${version.checksum}, got ${actual}`, { file: "velith.lock", line: 1, col: 1, offset: 0 }, 1, "the registry archive changed or is damaged");
  }
  return data;
}

function sortedIndex(index: RegistryIndex): RegistryIndex {
  const packages: Record<string, RegistryPackage> = {};
  for (const name of Object.keys(index.packages).sort()) {
    const p = index.packages[name]!;
    const versions: Record<string, RegistryVersion> = {};
    for (const v of Object.keys(p.versions).sort()) {
      const entry = p.versions[v]!;
      const deps: Record<string, string> = {};
      for (const d of Object.keys(entry.dependencies ?? {}).sort()) deps[d] = entry.dependencies[d]!;
      versions[v] = { archive: entry.archive, checksum: entry.checksum, dependencies: deps };
    }
    packages[name] = { name: p.name, description: p.description, license: p.license, versions };
  }
  return { format: 1, packages };
}

export function writeLocalRegistryIndex(dir: string, index: RegistryIndex): void {
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, "index.json"), JSON.stringify(sortedIndex(index), null, 2) + "\n", "utf8");
}

function dependenciesFromManifest(manifest: Manifest): Record<string, string> {
  const deps: Record<string, string> = {};
  for (const dep of manifest.dependencies) {
    if (dep.source.kind !== "registry") {
      throw err(
        "E0408",
        `package \`${manifest.name}\` has a ${dep.source.kind} dependency \`${dep.name}\`; registry packages may depend only on registry packages`,
        { file: manifest.file, line: dep.line, col: 1, offset: 0 },
        1,
        "use a registry version range in [dependencies] before publishing",
      );
    }
    deps[dep.name] = dep.source.range;
  }
  return deps;
}

export interface PublishInput {
  manifest: Manifest;
  archive: Buffer;
  archiveName: string;
}

export interface PublishResult {
  registry: RegistryConfig;
  index: RegistryIndex;
  archivePath: string;
}

async function publishRemote(config: RegistryConfig, input: PublishInput, index: RegistryIndex, token: string): Promise<void> {
  const gh = config.github;
  if (!gh) {
    throw err("E0408", `cannot publish to remote registry \`${config.id}\`: only the official GitHub registry supports token publish`, { file: input.manifest.file, line: 1, col: 1, offset: 0 }, 1, "set VELITH_REGISTRY to a local registry folder or use the official registry");
  }
  if (!token) {
    throw err("E0408", "publishing needs a registry token; run `velith login` first", { file: input.manifest.file, line: 1, col: 1, offset: 0 }, 1, "save a token with `velith login`; it is never stored in the project");
  }
  const api = `https://api.github.com/repos/${gh.owner}/${gh.repo}`;
  const headers = { Authorization: `Bearer ${token}`, Accept: "application/vnd.github+json", "Content-Type": "application/json", "User-Agent": "velith-package-manager" };
  const enc = (s: string): string => Buffer.from(s, "utf8").toString("base64");
  const refRes = await fetch(`${api}/git/ref/heads/main`, { headers });
  const ref = await refRes.json() as { object?: { sha?: string }; message?: string };
  if (!refRes.ok || !ref.object?.sha) {
    throw err("E0408", `cannot read the registry repository main branch`, { file: input.manifest.file, line: 1, col: 1, offset: 0 }, 1, ref.message);
  }
  const commitRes = await fetch(`${api}/git/commits/${ref.object.sha}`, { headers });
  const commit = await commitRes.json() as { tree?: { sha?: string }; message?: string };
  if (!commitRes.ok || !commit.tree?.sha) {
    throw err("E0408", "cannot read the registry repository tree", { file: input.manifest.file, line: 1, col: 1, offset: 0 }, 1, commit.message);
  }
  const mkBlob = async (content: string, encoding: "utf-8" | "base64"): Promise<string> => {
    const r = await fetch(`${api}/git/blobs`, { method: "POST", headers, body: JSON.stringify({ content, encoding }) });
    const b = await r.json() as { sha?: string; message?: string };
    if (!r.ok || !b.sha) throw err("E0408", "cannot create a registry blob", { file: input.manifest.file, line: 1, col: 1, offset: 0 }, 1, b.message);
    return b.sha;
  };
  const archiveBlob = await mkBlob(input.archive.toString("base64"), "base64");
  const indexBlob = await mkBlob(enc(JSON.stringify(sortedIndex(index), null, 2) + "\n"), "utf-8");
  const treeRes = await fetch(`${api}/git/trees`, {
    method: "POST",
    headers,
    body: JSON.stringify({
      base_tree: commit.tree.sha,
      tree: [
        { path: `registry/${input.archiveName}`, mode: "100644", type: "blob", sha: archiveBlob },
        { path: "registry/index.json", mode: "100644", type: "blob", sha: indexBlob },
      ],
    }),
  });
  const tree = await treeRes.json() as { sha?: string; message?: string };
  if (!treeRes.ok || !tree.sha) throw err("E0408", "cannot create the registry tree", { file: input.manifest.file, line: 1, col: 1, offset: 0 }, 1, tree.message);
  const newCommitRes = await fetch(`${api}/git/commits`, {
    method: "POST",
    headers,
    body: JSON.stringify({
      message: `Publish ${input.manifest.name} ${input.manifest.version}`,
      tree: tree.sha,
      parents: [ref.object.sha],
    }),
  });
  const newCommit = await newCommitRes.json() as { sha?: string; message?: string };
  if (!newCommitRes.ok || !newCommit.sha) throw err("E0408", "cannot create the registry commit", { file: input.manifest.file, line: 1, col: 1, offset: 0 }, 1, newCommit.message);
  const updRes = await fetch(`${api}/git/refs/heads/main`, {
    method: "PATCH",
    headers,
    body: JSON.stringify({ sha: newCommit.sha, force: false }),
  });
  if (!updRes.ok) {
    const upd = await updRes.json() as { message?: string };
    throw err("E0408", "cannot update the registry main branch", { file: input.manifest.file, line: 1, col: 1, offset: 0 }, 1, upd.message);
  }
}

/** Record a package release in a local or official git-backed registry index. */
export async function publishPackage(config: RegistryConfig, input: PublishInput, token = ""): Promise<PublishResult> {
  const { manifest, archive, archiveName } = input;
  const index = await readRegistryIndex(config, { allowMissing: config.kind === "local" });
  const existing = index.packages[manifest.name];
  if (existing && existing.versions[manifest.version]) {
    throw err(
      "E0408",
      `version ${manifest.version} of package \`${manifest.name}\` is already published`,
      { file: manifest.file, line: 1, col: 1, offset: 0 },
      1,
      "bump `version` in velith.toml; a published version cannot be changed",
    );
  }
  const deps = dependenciesFromManifest(manifest);
  const checksum = sha256Tag(archive);
  const pkg: RegistryPackage = existing ?? { name: manifest.name, description: manifest.description, license: manifest.license, versions: {} };
  pkg.description = manifest.description || pkg.description;
  if (manifest.license) pkg.license = manifest.license;
  pkg.versions[manifest.version] = { archive: archiveName, checksum, dependencies: deps };
  index.packages[manifest.name] = pkg;

  if (config.kind === "local") {
    const dir = config.dir!;
    const archivePath = join(dir, archiveName);
    mkdirSync(dirname(archivePath), { recursive: true });
    writeFileSync(archivePath, archive);
    writeLocalRegistryIndex(dir, index);
    return { registry: config, index: sortedIndex(index), archivePath };
  }
  await publishRemote(config, input, index, token);
  return { registry: config, index: sortedIndex(index), archivePath: `registry/${archiveName}` };
}

export function registrySource(config: RegistryConfig): string {
  return `registry+${config.id}`;
}
