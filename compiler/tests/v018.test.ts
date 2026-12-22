// v0.18 tests: lockfile, git and registry dependencies, add/install/update, publish, search/info and cycles.
import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { extractPackageArchive, createPackageArchive, sha256Tag } from "../src/pkg/archive.ts";
import { parseVersion, satisfiesRange, sortVersionsDescending } from "../src/pkg/semver.ts";
import { readManifest } from "../src/manifest.ts";
import { parseLockfile } from "../src/pkg/lockfile.ts";

const CLI = fileURLToPath(new URL("../src/cli.ts", import.meta.url));

interface Session {
  dir: string;
  registry: string;
  home: string;
  env: Record<string, string>;
}

function makeSession(prefix: string): Session {
  const dir = mkdtempSync(join(tmpdir(), prefix));
  const registry = join(dir, "registry");
  const home = join(dir, "home");
  mkdirSync(home, { recursive: true });
  const env = { VELITH_REGISTRY: registry, VELITH_HOME: home };
  return { dir, registry, home, env };
}

function runCli(args: string[], cwd: string, env: Record<string, string>) {
  const r = spawnSync(process.execPath, [CLI, ...args], {
    cwd,
    encoding: "utf8",
    env: { ...process.env, ...env },
  });
  if (r.error) throw r.error;
  return { status: r.status, stdout: r.stdout ?? "", stderr: r.stderr ?? "" };
}

function writePackage(
  session: Session,
  name: string,
  version: string,
  source: string,
  opts: { deps?: Record<string, string>; extra?: Record<string, string>; license?: string } = {},
): string {
  const dir = join(session.dir, "packages", `${name}-${version}`);
  mkdirSync(join(dir, "src"), { recursive: true });
  const deps = opts.deps ?? {};
  let manifest = `[package]\nname = "${name}"\nversion = "${version}"\ndescription = "Test package ${name}"\nlicense = "${opts.license ?? "MIT"}"\nentry = "src/main.vel"\nfiles = ["src"]\n`;
  if (Object.keys(deps).length > 0) {
    manifest += "\n[dependencies]\n";
    for (const [d, r] of Object.entries(deps)) manifest += `${d} = "${r}"\n`;
  }
  writeFileSync(join(dir, "velith.toml"), manifest);
  writeFileSync(join(dir, "src", "main.vel"), source);
  for (const [rel, text] of Object.entries(opts.extra ?? {})) {
    mkdirSync(join(dir, rel, ".."), { recursive: true });
    writeFileSync(join(dir, rel), text);
  }
  return dir;
}

function loginSession(session: Session): void {
  if (existsSync(join(session.home, "config", "credentials"))) return;
  const r = spawnSync(process.execPath, [CLI, "login"], {
    cwd: session.dir,
    encoding: "utf8",
    env: { ...process.env, ...session.env },
    input: "velith-fake-test-token\n",
  });
  if (r.error) throw r.error;
  assert.equal(r.status, 0, `login: ${r.stderr}`);
}

function publishPackage(session: Session, dir: string) {
  loginSession(session);
  return runCli(["publish"], dir, session.env);
}

function publishOk(session: Session, name: string, version: string, source: string, opts: { deps?: Record<string, string>; extra?: Record<string, string> } = {}): string {
  const dir = writePackage(session, name, version, source, opts);
  const r = publishPackage(session, dir);
  assert.equal(r.status, 0, `publish ${name} ${version}: ${r.stderr}`);
  assert.match(r.stdout, new RegExp(`published ${name} ${version} to registry\\+`));
  return dir;
}

function writeApp(session: Session, name: string, source: string, deps: Record<string, string | Record<string, string>> = {}): string {
  const dir = join(session.dir, "apps", name);
  mkdirSync(join(dir, "src"), { recursive: true });
  let manifest = `[package]\nname = "${name}"\nversion = "0.1.0"\nentry = "src/main.vel"\n`;
  if (Object.keys(deps).length > 0) {
    manifest += "\n[dependencies]\n";
    for (const [d, spec] of Object.entries(deps)) {
      if (typeof spec === "string") manifest += `${d} = "${spec}"\n`;
      else {
        const fields = Object.entries(spec).map(([k, v]) => `${k} = "${v}"`).join(", ");
        manifest += `${d} = { ${fields} }\n`;
      }
    }
  }
  writeFileSync(join(dir, "velith.toml"), manifest);
  writeFileSync(join(dir, "src", "main.vel"), source);
  return dir;
}

const helloSource = (label: string): string =>
  `fn hello() -> String {\n    return "${label}"\n}\nfn add(a: Int, b: Int) -> Int {\n    return a + b\n}\n`;

test("v0.18 semver: versions, ranges and descending sort", () => {
  assert.deepEqual(parseVersion("1.2.3"), { major: 1, minor: 2, patch: 3 });
  assert.equal(parseVersion("1.2"), null);
  assert.equal(parseVersion("v1.2.3"), null);
  assert.deepEqual(parseVersion("1.2.3-beta"), { major: 1, minor: 2, patch: 3, prerelease: ["beta"] });
  assert.equal(satisfiesRange("1.2.3", "^1.2.3"), true);
  assert.equal(satisfiesRange("1.9.9", "^1.2.3"), true);
  assert.equal(satisfiesRange("2.0.0", "^1.2.3"), false);
  assert.equal(satisfiesRange("1.2.2", "^1.2.3"), false);
  assert.equal(satisfiesRange("0.2.9", "^0.2.3"), true);
  assert.equal(satisfiesRange("0.3.0", "^0.2.3"), false);
  assert.equal(satisfiesRange("0.0.3", "^0.0.3"), true);
  assert.equal(satisfiesRange("0.0.4", "^0.0.3"), false);
  assert.equal(satisfiesRange("1.2.9", "~1.2.3"), true);
  assert.equal(satisfiesRange("1.3.0", "~1.2.3"), false);
  assert.equal(satisfiesRange("1.5.0", ">=1.2.0, <2.0.0"), true);
  assert.equal(satisfiesRange("2.0.0", ">=1.2.0, <2.0.0"), false);
  assert.equal(satisfiesRange("9.0.0", "*"), true);
  assert.equal(satisfiesRange("1.2.7", "1.2"), true);
  assert.equal(satisfiesRange("1.3.0", "1.2"), false);
  assert.equal(satisfiesRange("1.2.3", "1.2.3"), true);
  assert.equal(satisfiesRange("1.2.4", "1.2.3"), false);
  assert.equal(satisfiesRange("1.2.3", "^1.0 || ^2.0"), true);
  assert.equal(satisfiesRange("2.9.0", "^1.0 || ^2.0"), true);
  assert.deepEqual(sortVersionsDescending(["1.0.0", "2.0.0", "1.10.0", "bad"]), ["2.0.0", "1.10.0", "1.0.0", "bad"]);
});

test("v0.18 archive: package files follow the manifest and never include build output", () => {
  const dir = mkdtempSync(join(tmpdir(), "velith-v018-archive-"));
  try {
    mkdirSync(join(dir, "src"), { recursive: true });
    mkdirSync(join(dir, "dist"), { recursive: true });
    writeFileSync(
      join(dir, "velith.toml"),
      '[package]\nname = "arc"\nversion = "1.0.0"\ndescription = "archive test"\nlicense = "MIT"\nentry = "src/main.vel"\nfiles = ["src", "README.md"]\n',
    );
    writeFileSync(join(dir, "src", "main.vel"), "fn hi() -> String {\n    return \"hi\"\n}\n");
    writeFileSync(join(dir, "README.md"), "# arc\n");
    writeFileSync(join(dir, "dist", "binary.txt"), "build output\n");
    writeFileSync(join(dir, "secret.txt"), "not packed\n");
    const manifest = readManifest(join(dir, "velith.toml"));
    const { buffer, files } = createPackageArchive(dir, manifest);
    assert.deepEqual(files, ["README.md", "src/main.vel", "velith.toml"]);
    const out = join(dir, "extract");
    const extracted = extractPackageArchive(buffer, out);
    assert.deepEqual(extracted, ["README.md", "src/main.vel", "velith.toml"]);
    assert.equal(readFileSync(join(out, "src", "main.vel"), "utf8"), "fn hi() -> String {\n    return \"hi\"\n}\n");
    assert.ok(!existsSync(join(out, "dist", "binary.txt")));
    assert.ok(!existsSync(join(out, "secret.txt")));
    const again = createPackageArchive(dir, manifest);
    assert.equal(sha256Tag(again.buffer), sha256Tag(buffer), "archive bytes are deterministic");
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("v0.18 publish: validates name, version, license, dependencies and rejects a taken version", () => {
  const s = makeSession("velith-v018-publish-");
  try {
    const badName = writePackage(s, "BadName", "1.0.0", helloSource("Bad"));
    let r = publishPackage(s, badName);
    assert.equal(r.status, 1);
    assert.match(r.stderr, /E0408/);
    assert.match(r.stderr, /is not valid for the registry/);

    const badVersion = writePackage(s, "badver", "1.0", helloSource("Bad"));
    r = publishPackage(s, badVersion);
    assert.equal(r.status, 1);
    assert.match(r.stderr, /not valid semver/);

    const badLicense = writePackage(s, "badlic", "1.0.0", helloSource("Bad"), { license: "GPL-3.0" });
    r = publishPackage(s, badLicense);
    assert.equal(r.status, 1);
    assert.match(r.stderr, /license `GPL-3\.0` is not allowed/);

    const pathDep = writePackage(s, "pathdep", "1.0.0", helloSource("Bad"), { deps: { other: "^1.0.0" } });
    const manifestFile = join(pathDep, "velith.toml");
    writeFileSync(manifestFile, readFileSync(manifestFile, "utf8").replace('other = "^1.0.0"', 'other = { path = "../other" }'));
    r = publishPackage(s, pathDep);
    assert.equal(r.status, 1);
    assert.match(r.stderr, /has a path dependency `other`/);

    const good = publishOk(s, "pubkit", "1.0.0", helloSource("hello from pubkit"), {
      extra: { "dist/out.txt": "never packed", "src/extra.vel": "fn extra() -> Int {\n    return 7\n}\n" },
    });
    const index = JSON.parse(readFileSync(join(s.registry, "index.json"), "utf8"));
    assert.equal(index.format, 1);
    assert.equal(index.packages.pubkit.name, "pubkit");
    assert.equal(index.packages.pubkit.license, "MIT");
    assert.deepEqual(Object.keys(index.packages.pubkit.versions), ["1.0.0"]);
    const archive = readFileSync(join(s.registry, "packages", "pubkit-1.0.0.tar.gz"));
    assert.equal(index.packages.pubkit.versions["1.0.0"].checksum, sha256Tag(archive));
    const out = join(s.dir, "unpacked");
    const files = extractPackageArchive(archive, out);
    assert.ok(files.includes("src/main.vel"));
    assert.ok(files.includes("velith.toml"));
    assert.ok(!files.some((f) => f.startsWith("dist/")), "build output is not packed");

    const again = publishPackage(s, good);
    assert.equal(again.status, 1);
    assert.match(again.stderr, /version 1\.0\.0 of package `pubkit` is already published/);

    const search = runCli(["search", "pubkit"], s.dir, s.env);
    assert.equal(search.status, 0, search.stderr);
    assert.match(search.stdout, /pubkit 1\.0\.0 - Test package pubkit/);
    const info = runCli(["info", "pubkit"], s.dir, s.env);
    assert.equal(info.status, 0, info.stderr);
    assert.match(info.stdout, /pubkit 1\.0\.0/);
    assert.match(info.stdout, /license: MIT/);
    assert.match(info.stdout, /velith add pubkit@\^1\.0\.0/);
    const missingInfo = runCli(["info", "nope"], s.dir, s.env);
    assert.equal(missingInfo.status, 1);
    assert.match(missingInfo.stderr, /is not in the registry/);
  } finally {
    rmSync(s.dir, { recursive: true, force: true });
  }
});

test("v0.18 registry resolution: add picks highest matching, lockfile fields, clean-cache install and run", () => {
  const s = makeSession("velith-v018-registry-");
  try {
    publishOk(s, "libalpha", "1.0.0", helloSource("alpha 1.0.0"));
    publishOk(s, "libalpha", "1.5.0", helloSource("alpha 1.5.0"));
    publishOk(s, "libalpha", "2.0.0", helloSource("alpha 2.0.0"));
    const app = writeApp(s, "app", 'import libalpha\n\nfn main() {\n    print(libalpha::hello())\n    print(from_int(libalpha::add(2, 3)))\n}\n');

    const add = runCli(["add", "libalpha@^1.0.0"], app, s.env);
    assert.equal(add.status, 0, add.stderr);
    assert.match(add.stdout, /added libalpha = "\^1\.0\.0" in velith\.toml/);
    assert.match(add.stdout, /resolved 1 package\(s\); libalpha 1\.5\.0/);
    assert.match(add.stdout, /\+ libalpha 1\.5\.0/);
    assert.match(readFileSync(join(app, "velith.toml"), "utf8"), /libalpha = "\^1\.0\.0"/);

    const lockText = readFileSync(join(app, "velith.lock"), "utf8");
    assert.match(lockText, /^version = 2$/m);
    assert.match(lockText, /^lock_hash = "sha256:[0-9a-f]{64}"$/m);
    assert.match(lockText, /name = "libalpha"/);
    assert.match(lockText, /version = "1\.5\.0"/);
    assert.match(lockText, new RegExp(`source = "registry\\+${s.registry.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}"`));
    assert.match(lockText, /checksum = "sha256:[0-9a-f]{64}"/);
    const parsed = parseLockfile(lockText);
    assert.equal(parsed.packages.length, 1);
    assert.ok(existsSync(join(s.home, "cache", "registry", "libalpha", "1.5.0", "velith.toml")), "package cached under the home folder");
    assert.ok(!existsSync(join(app, ".velith")), "no cache inside the project");

    const clean = runCli(["install"], app, s.env);
    assert.equal(clean.status, 0, clean.stderr);
    assert.match(clean.stdout, /installed 1 package\(s\) from velith\.lock \(fetched 0, cached 1\)/);

    rmSync(join(s.home, "cache"), { recursive: true, force: true });
    const restored = runCli(["install"], app, s.env);
    assert.equal(restored.status, 0, restored.stderr);
    assert.match(restored.stdout, /installed 1 package\(s\) from velith\.lock \(fetched 1, cached 0\)/);
    const lockAfter = readFileSync(join(app, "velith.lock"), "utf8");
    assert.equal(lockAfter, lockText, "install does not change the lockfile");
    const second = runCli(["install"], app, s.env);
    assert.equal(second.status, 0, second.stderr);
    assert.match(second.stdout, /fetched 0, cached 1/);

    const build = runCli(["build"], app, s.env);
    assert.equal(build.status, 0, build.stderr);
    assert.match(build.stdout, /wrote dist\/app/);
    const run = runCli(["run"], app, s.env);
    assert.equal(run.status, 0, run.stderr);
    assert.equal(run.stdout, "alpha 1.5.0\n5\n");

    // A new add defaults to caret of the latest version.
    const app2 = writeApp(s, "app2", 'import libalpha\n\nfn main() {\n    print(libalpha::hello())\n}\n');
    const addLatest = runCli(["add", "libalpha"], app2, s.env);
    assert.equal(addLatest.status, 0, addLatest.stderr);
    assert.match(addLatest.stdout, /added libalpha = "\^2\.0\.0" in velith\.toml/);
    assert.match(readFileSync(join(app2, "velith.lock"), "utf8"), /version = "2\.0\.0"/);
  } finally {
    rmSync(s.dir, { recursive: true, force: true });
  }
});

test("v0.18 transitive deps resolve the highest match and report conflicts clearly", () => {
  const s = makeSession("velith-v018-transitive-");
  try {
    publishOk(s, "leaf", "1.0.0", helloSource("leaf 1.0.0"));
    publishOk(s, "leaf", "1.2.0", helloSource("leaf 1.2.0"));
    publishOk(s, "leaf", "2.0.0", helloSource("leaf 2.0.0"));
    publishOk(s, "mid", "1.0.0", 'import leaf\n\nfn from_mid() -> String {\n    return "mid+" + leaf::hello()\n}\n', { deps: { leaf: "^1.0.0" } });
    const app = writeApp(s, "transapp", 'import mid\nimport leaf\n\nfn main() {\n    print(mid::from_mid())\n    print(leaf::hello())\n}\n', { mid: "^1.0.0" });
    const update = runCli(["update"], app, s.env);
    assert.equal(update.status, 0, update.stderr);
    assert.match(update.stdout, /resolved 2 package\(s\)/);
    const lock = parseLockfile(readFileSync(join(app, "velith.lock"), "utf8"));
    assert.deepEqual(lock.packages.map((p) => `${p.name} ${p.version}`), ["leaf 1.2.0", "mid 1.0.0"]);
    assert.deepEqual(lock.packages.find((p) => p.name === "mid")!.dependencies, ["leaf 1.2.0"]);
    const run = runCli(["run"], app, s.env);
    assert.equal(run.status, 0, run.stderr);
    assert.equal(run.stdout, "mid+leaf 1.2.0\nleaf 1.2.0\n");

    // Two packages asking for incompatible leaf majors: clear conflict.
    publishOk(s, "needs1", "1.0.0", helloSource("needs1"), { deps: { leaf: "^1.0.0" } });
    publishOk(s, "needs2", "1.0.0", helloSource("needs2"), { deps: { leaf: "^2.0.0" } });
    const conflict = writeApp(s, "conflict", "fn main() {}\n", { needs1: "^1.0.0", needs2: "^1.0.0" });
    const bad = runCli(["update"], conflict, s.env);
    assert.equal(bad.status, 1);
    assert.match(bad.stderr, /E0408/);
    assert.match(bad.stderr, /no version of `leaf` satisfies all requirements/);
    assert.match(bad.stderr, /needs1 needs \^1\.0\.0/);
    assert.match(bad.stderr, /needs2 needs \^2\.0\.0/);
  } finally {
    rmSync(s.dir, { recursive: true, force: true });
  }
});

test("v0.18 dependency cycle detection names the cycle", () => {
  const s = makeSession("velith-v018-cycle-");
  try {
    publishOk(s, "cyc-a", "1.0.0", helloSource("a"), { deps: { "cyc-b": "^1.0.0" } });
    publishOk(s, "cyc-b", "1.0.0", helloSource("b"), { deps: { "cyc-a": "^1.0.0" } });
    const app = writeApp(s, "cycleapp", "fn main() {}\n", { "cyc-a": "^1.0.0" });
    const r = runCli(["update"], app, s.env);
    assert.equal(r.status, 1);
    assert.match(r.stderr, /E0408/);
    assert.match(r.stderr, /dependency cycle: cyc-a -> cyc-b -> cyc-a/);
  } finally {
    rmSync(s.dir, { recursive: true, force: true });
  }
});

function git(cwd: string, args: string[]): string {
  const r = spawnSync("git", args, { cwd, encoding: "utf8", env: { ...process.env, GIT_AUTHOR_NAME: "Velith Test", GIT_AUTHOR_EMAIL: "test@example.invalid", GIT_COMMITTER_NAME: "Velith Test", GIT_COMMITTER_EMAIL: "test@example.invalid" } });
  if (r.error) throw r.error;
  assert.equal(r.status, 0, `git ${args.join(" ")}: ${r.stderr}`);
  return (r.stdout ?? "").trim();
}

test("v0.18 git dependencies: tag and rev lock to a commit, use the home cache and build", () => {
  const s = makeSession("velith-v018-git-");
  try {
    const repo = join(s.dir, "gitlib");
    mkdirSync(join(repo, "src"), { recursive: true });
    writeFileSync(join(repo, "velith.toml"), '[package]\nname = "gitlib"\nversion = "1.0.0"\ndescription = "git package"\nlicense = "MIT"\nentry = "src/main.vel"\n');
    writeFileSync(join(repo, "src", "main.vel"), helloSource("git 1.0.0").replace('"git 1.0.0"', '"git 1.0.0"'));
    git(repo, ["init", "-q"]);
    git(repo, ["checkout", "-q", "-b", "main"]);
    git(repo, ["add", "."]);
    git(repo, ["commit", "-q", "-m", "first"]);
    const firstCommit = git(repo, ["rev-parse", "HEAD"]);
    git(repo, ["tag", "v1.0.0"]);
    writeFileSync(join(repo, "velith.toml"), '[package]\nname = "gitlib"\nversion = "1.1.0"\ndescription = "git package"\nlicense = "MIT"\nentry = "src/main.vel"\n');
    writeFileSync(join(repo, "src", "main.vel"), helloSource("git 1.1.0"));
    git(repo, ["add", "."]);
    git(repo, ["commit", "-q", "-m", "second"]);
    const secondCommit = git(repo, ["rev-parse", "HEAD"]);

    const tagApp = writeApp(s, "tagapp", 'import gitlib\n\nfn main() {\n    print(gitlib::hello())\n}\n', { gitlib: { git: repo, tag: "v1.0.0" } });
    const update = runCli(["update"], tagApp, s.env);
    assert.equal(update.status, 0, update.stderr);
    const lockText = readFileSync(join(tagApp, "velith.lock"), "utf8");
    assert.match(lockText, new RegExp(`source = "git\\+.*\\?tag=v1\\.0\\.0#${firstCommit}"`));
    const run = runCli(["run"], tagApp, s.env);
    assert.equal(run.status, 0, run.stderr);
    assert.equal(run.stdout, "git 1.0.0\n");
    assert.ok(existsSync(join(s.home, "cache", "git")), "git mirror lives in the home cache");
    assert.ok(!existsSync(join(tagApp, ".velith")), "no git cache inside the project");

    // Clean cache: install and build restore the exact locked commit.
    rmSync(join(s.home, "cache"), { recursive: true, force: true });
    const install = runCli(["install"], tagApp, s.env);
    assert.equal(install.status, 0, install.stderr);
    assert.match(install.stdout, /installed 1 package\(s\) from velith\.lock \(fetched 1, cached 0\)/);
    const build = runCli(["build"], tagApp, s.env);
    assert.equal(build.status, 0, build.stderr);

    const revApp = writeApp(s, "revapp", 'import gitlib\n\nfn main() {\n    print(gitlib::hello())\n}\n', { gitlib: { git: repo, rev: firstCommit } });
    const revUpdate = runCli(["update"], revApp, s.env);
    assert.equal(revUpdate.status, 0, revUpdate.stderr);
    assert.match(readFileSync(join(revApp, "velith.lock"), "utf8"), new RegExp(`source = "git\\+.*\\?rev=${firstCommit}#${firstCommit}"`));

    const branchApp = writeApp(s, "branchapp", 'import gitlib\n\nfn main() {\n    print(gitlib::hello())\n}\n', { gitlib: { git: repo, branch: "main" } });
    const branchUpdate = runCli(["update"], branchApp, s.env);
    assert.equal(branchUpdate.status, 0, branchUpdate.stderr);
    assert.match(readFileSync(join(branchApp, "velith.lock"), "utf8"), new RegExp(`source = "git\\+.*\\?branch=main#${secondCommit}"`));
    const branchRun = runCli(["run"], branchApp, s.env);
    assert.equal(branchRun.status, 0, branchRun.stderr);
    assert.equal(branchRun.stdout, "git 1.1.0\n");
  } finally {
    rmSync(s.dir, { recursive: true, force: true });
  }
});

test("v0.18 lockfile mismatch: build and run fail clearly, update re-resolves", () => {
  const s = makeSession("velith-v018-mismatch-");
  try {
    publishOk(s, "mm", "1.0.0", helloSource("one"));
    publishOk(s, "mm", "1.1.0", helloSource("two"));
    const app = writeApp(s, "mmapp", 'import mm\n\nfn main() {\n    print(mm::hello())\n}\n', { mm: "^1.0.0" });
    assert.equal(runCli(["update"], app, s.env).status, 0);
    const originalLock = readFileSync(join(app, "velith.lock"), "utf8");
    const manifestPath = join(app, "velith.toml");
    const originalManifest = readFileSync(manifestPath, "utf8");

    // Manifest range no longer matches the locked version.
    writeFileSync(manifestPath, originalManifest.replace('mm = "^1.0.0"', 'mm = "^2.0.0"'));
    const rangeErr = runCli(["build"], app, s.env);
    assert.equal(rangeErr.status, 1);
    assert.match(rangeErr.stderr, /E0408/);
    assert.match(rangeErr.stderr, /does not satisfy velith\.toml range `\^2\.0\.0`/);
    assert.match(rangeErr.stderr, /run `velith update`/);

    // Manifest has a dependency missing from the lockfile.
    writeFileSync(manifestPath, originalManifest + 'newdep = "^1.0.0"\n');
    const missingErr = runCli(["run"], app, s.env);
    assert.equal(missingErr.status, 1);
    assert.match(missingErr.stderr, /missing dependency `newdep`/);

    // Lockfile hash must protect its contents.
    writeFileSync(manifestPath, originalManifest);
    writeFileSync(join(app, "velith.lock"), originalLock.replace('version = "1.1.0"', 'version = "1.0.0"'));
    const hashErr = runCli(["build"], app, s.env);
    assert.equal(hashErr.status, 1);
    assert.match(hashErr.stderr, /velith\.lock hash does not match its contents/);

    // Missing lockfile for a registry dependency.
    rmSync(join(app, "velith.lock"));
    const noLock = runCli(["build"], app, s.env);
    assert.equal(noLock.status, 1);
    assert.match(noLock.stderr, /velith\.lock is missing; this project has registry or git dependencies/);

    // update re-resolves to the newest matching version and rewrites the lock.
    writeFileSync(join(app, "velith.lock"), originalLock);
    writeFileSync(manifestPath, originalManifest);
    publishOk(s, "mm", "1.2.0", helloSource("three"));
    const update = runCli(["update"], app, s.env);
    assert.equal(update.status, 0, update.stderr);
    assert.match(update.stdout, /~ mm 1\.1\.0 -> 1\.2\.0/);
    assert.match(readFileSync(join(app, "velith.lock"), "utf8"), /version = "1\.2\.0"/);
    const run = runCli(["run"], app, s.env);
    assert.equal(run.status, 0, run.stderr);
    assert.equal(run.stdout, "three\n");
  } finally {
    rmSync(s.dir, { recursive: true, force: true });
  }
});

test("v0.18 path dependency lock: content hash mismatch stops build after edits", () => {
  const s = makeSession("velith-v018-path-");
  try {
    const lib = join(s.dir, "apps", "pathlib");
    mkdirSync(join(lib, "src"), { recursive: true });
    writeFileSync(join(lib, "velith.toml"), '[package]\nname = "pathlib"\nversion = "1.0.0"\nentry = "src/main.vel"\n');
    writeFileSync(join(lib, "src", "main.vel"), helloSource("path one"));
    const app = writeApp(s, "pathapp", 'import pathlib\n\nfn main() {\n    print(pathlib::hello())\n}\n', { pathlib: { path: "../pathlib" } });
    const update = runCli(["update"], app, s.env);
    assert.equal(update.status, 0, update.stderr);
    assert.match(readFileSync(join(app, "velith.lock"), "utf8"), /source = "path\+\.\.\/pathlib"/);
    const first = runCli(["run"], app, s.env);
    assert.equal(first.status, 0, first.stderr);
    assert.equal(first.stdout, "path one\n");

    writeFileSync(join(lib, "src", "main.vel"), helloSource("path two"));
    const stale = runCli(["build"], app, s.env);
    assert.equal(stale.status, 1);
    assert.match(stale.stderr, /path dependency `pathlib` changed since velith\.lock was written/);
    assert.match(stale.stderr, /run `velith update`/);
    assert.equal(runCli(["update"], app, s.env).status, 0);
    const second = runCli(["run"], app, s.env);
    assert.equal(second.status, 0, second.stderr);
    assert.equal(second.stdout, "path two\n");
  } finally {
    rmSync(s.dir, { recursive: true, force: true });
  }
});

test("v0.18 install rejects a changed registry archive checksum", () => {
  const s = makeSession("velith-v018-checksum-");
  try {
    publishOk(s, "tamper", "1.0.0", helloSource("ok"));
    const app = writeApp(s, "tamperapp", 'import tamper\n\nfn main() {\n    print(tamper::hello())\n}\n', { tamper: "^1.0.0" });
    assert.equal(runCli(["update"], app, s.env).status, 0);
    rmSync(join(s.home, "cache"), { recursive: true, force: true });
    const archivePath = join(s.registry, "packages", "tamper-1.0.0.tar.gz");
    writeFileSync(archivePath, Buffer.concat([readFileSync(archivePath), Buffer.from("x")]));
    const install = runCli(["install"], app, s.env);
    assert.equal(install.status, 1);
    assert.match(install.stderr, /E0408/);
    assert.match(install.stderr, /archive checksum mismatch/);
    // The lockfile remains untouched after a failed install.
    assert.match(readFileSync(join(app, "velith.lock"), "utf8"), /name = "tamper"/);
  } finally {
    rmSync(s.dir, { recursive: true, force: true });
  }
});
