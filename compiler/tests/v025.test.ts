// v0.25 tests: remove/dev-dependencies, login/logout/publish auth, pre-releases,
// publish package tests and lockfile v1 -> v2 migration on the real CLI.
import assert from "node:assert/strict";
import { test } from "node:test";
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { parseLockfile, serializeLockfile } from "../src/pkg/lockfile.ts";
import { compareSemver, parseVersion, satisfiesRange, sortVersionsDescending } from "../src/pkg/semver.ts";

const CLI = fileURLToPath(new URL("../src/cli.ts", import.meta.url));
const FAKE_TOKEN = "fake-local-velith-token-123";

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
  return { dir, registry, home, env: { VELITH_REGISTRY: registry, VELITH_HOME: home } };
}

function runCli(args: string[], cwd: string, session: Session, input?: string) {
  const r = spawnSync(process.execPath, [CLI, ...args], {
    cwd,
    encoding: "utf8",
    env: { ...process.env, ...session.env },
    input: input ?? "",
  });
  if (r.error) throw r.error;
  return { status: r.status, stdout: r.stdout ?? "", stderr: r.stderr ?? "" };
}

function login(session: Session, token = FAKE_TOKEN): void {
  const r = runCli(["login"], session.dir, session, `${token}\n`);
  assert.equal(r.status, 0, `login: ${r.stderr}`);
}

function writePackage(
  session: Session,
  name: string,
  version: string,
  source: string,
  opts: { deps?: Record<string, string>; devDeps?: Record<string, string>; license?: string } = {},
): string {
  const dir = join(session.dir, "packages", `${name}-${version}`);
  mkdirSync(join(dir, "src"), { recursive: true });
  let manifest = `[package]\nname = "${name}"\nversion = "${version}"\ndescription = "Test package ${name}"\nlicense = "${opts.license ?? "MIT"}"\nentry = "src/main.vel"\nfiles = ["src"]\n`;
  const deps = opts.deps ?? {};
  if (Object.keys(deps).length > 0) {
    manifest += "\n[dependencies]\n";
    for (const [d, r] of Object.entries(deps)) manifest += `${d} = "${r}"\n`;
  }
  const devDeps = opts.devDeps ?? {};
  if (Object.keys(devDeps).length > 0) {
    manifest += "\n[dev-dependencies]\n";
    for (const [d, r] of Object.entries(devDeps)) manifest += `${d} = "${r}"\n`;
  }
  writeFileSync(join(dir, "velith.toml"), manifest);
  writeFileSync(join(dir, "src", "main.vel"), source);
  return dir;
}

function publishOk(session: Session, name: string, version: string, source: string, opts: { deps?: Record<string, string>; devDeps?: Record<string, string> } = {}): string {
  login(session);
  const dir = writePackage(session, name, version, source, opts);
  const r = runCli(["publish", "--skip-tests"], dir, session);
  assert.equal(r.status, 0, `publish ${name} ${version}: ${r.stderr}`);
  assert.match(r.stdout, new RegExp(`published ${name} ${version.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")} to registry\\+`));
  return dir;
}

function writeApp(
  session: Session,
  name: string,
  source: string,
  deps: Record<string, string | Record<string, string>> = {},
  devDeps: Record<string, string> = {},
): string {
  const dir = join(session.dir, "apps", name);
  mkdirSync(join(dir, "src"), { recursive: true });
  let manifest = `[package]\nname = "${name}"\nversion = "0.1.0"\nentry = "src/main.vel"\n`;
  if (Object.keys(deps).length > 0) {
    manifest += "\n[dependencies]\n";
    for (const [d, spec] of Object.entries(deps)) {
      if (typeof spec === "string") manifest += `${d} = "${spec}"\n`;
      else manifest += `${d} = { ${Object.entries(spec).map(([k, v]) => `${k} = "${v}"`).join(", ")} }\n`;
    }
  }
  if (Object.keys(devDeps).length > 0) {
    manifest += "\n[dev-dependencies]\n";
    for (const [d, r] of Object.entries(devDeps)) manifest += `${d} = "${r}"\n`;
  }
  writeFileSync(join(dir, "velith.toml"), manifest);
  writeFileSync(join(dir, "src", "main.vel"), source);
  return dir;
}

const helloSource = (label: string): string =>
  `fn hello() -> String {\n    return "${label}"\n}\n`;

function scanFilesForText(root: string, text: string, skipDirs: string[] = []): string[] {
  const hits: string[] = [];
  const needle = Buffer.from(text, "utf8");
  const walk = (dir: string): void => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const full = join(dir, entry.name);
      if (entry.isDirectory()) {
        if (skipDirs.some((s) => full === s || full.startsWith(s + "/"))) continue;
        walk(full);
      } else if (entry.isFile() && readFileSync(full).includes(needle)) {
        hits.push(full);
      }
    }
  };
  walk(root);
  return hits;
}

test("v0.25 semver: pre-release parsing, ordering and range gating", () => {
  assert.deepEqual(parseVersion("1.2.0-rc.1"), { major: 1, minor: 2, patch: 0, prerelease: ["rc", "1"] });
  assert.equal(parseVersion("1.2.0-01"), null);
  assert.equal(parseVersion("1.2.0-"), null);
  const cmp = (a: string, b: string): number => compareSemver(parseVersion(a)!, parseVersion(b)!);
  assert.equal(cmp("1.2.0-rc.1", "1.2.0-rc.2"), -1);
  assert.equal(cmp("1.2.0-rc.2", "1.2.0"), -1);
  assert.equal(cmp("1.2.0-alpha", "1.2.0-alpha.1"), -1);
  assert.equal(cmp("1.2.0-1", "1.2.0-alpha"), -1);
  assert.deepEqual(
    sortVersionsDescending(["1.2.0", "1.2.0-rc.1", "1.2.0-rc.2", "1.10.0", "bad"]),
    ["1.10.0", "1.2.0", "1.2.0-rc.2", "1.2.0-rc.1", "bad"],
  );
  assert.equal(satisfiesRange("1.2.0-rc.1", "^1.2.0"), false);
  assert.equal(satisfiesRange("1.2.0-rc.2", "^1.2.0-rc.1"), true);
  assert.equal(satisfiesRange("1.2.0", "^1.2.0-rc.1"), true);
  assert.equal(satisfiesRange("1.3.0-rc.1", "^1.2.0-rc.1"), false);
  assert.equal(satisfiesRange("1.3.0-rc.1", "^1.2.0", { includePrerelease: true }), true);
});

test("v0.25 CLI pre-releases: install only when the range asks or --pre is passed", () => {
  const s = makeSession("velith-v025-pre-");
  try {
    publishOk(s, "prerank", "1.2.0-rc.1", helloSource("rc1"));
    publishOk(s, "prerank", "1.2.0-rc.2", helloSource("rc2"));
    publishOk(s, "prelib", "1.2.0-rc.1", helloSource("prelib rc.1"));
    publishOk(s, "prelib", "1.2.0", helloSource("prelib stable"));
    publishOk(s, "prelib", "1.3.0-rc.1", helloSource("prelib rc.2"));

    const preOnly = writeApp(s, "preonly", "fn main() { print(\"ok\") }\n");
    let r = runCli(["add", "prerank"], preOnly, s);
    assert.equal(r.status, 1);
    assert.match(r.stderr, /has no stable published versions/);
    assert.match(r.stderr, /--pre/);
    assert.ok(!/prerank =/.test(readFileSync(join(preOnly, "velith.toml"), "utf8")));
    assert.ok(!existsSync(join(preOnly, "velith.lock")));

    r = runCli(["add", "prerank", "--pre"], preOnly, s);
    assert.equal(r.status, 0, r.stderr);
    assert.match(r.stdout, /added prerank = "\^1\.2\.0-rc\.2" in velith\.toml/);
    assert.match(readFileSync(join(preOnly, "velith.lock"), "utf8"), /version = "1\.2\.0-rc\.2"/);

    const rangeApp = writeApp(s, "prerange", 'import prerank\n\nfn main() {\n    print(prerank::hello())\n}\n', { prerank: "^1.2.0-rc.1" });
    r = runCli(["update"], rangeApp, s);
    assert.equal(r.status, 0, r.stderr);
    assert.match(readFileSync(join(rangeApp, "velith.lock"), "utf8"), /version = "1\.2\.0-rc\.2"/);
    r = runCli(["run"], rangeApp, s);
    assert.equal(r.status, 0, r.stderr);
    assert.equal(r.stdout, "rc2\n");

    const preApp = writeApp(s, "preapp", 'import prelib\n\nfn main() {\n    print(prelib::hello())\n}\n', { prelib: "^1.0.0" });
    r = runCli(["update"], preApp, s);
    assert.equal(r.status, 0, r.stderr);
    assert.match(readFileSync(join(preApp, "velith.lock"), "utf8"), /version = "1\.2\.0"/);
    assert.ok(!/1\.3\.0-rc\.1/.test(readFileSync(join(preApp, "velith.lock"), "utf8")));
    r = runCli(["run"], preApp, s);
    assert.equal(r.status, 0, r.stderr);
    assert.equal(r.stdout, "prelib stable\n");

    r = runCli(["update", "--pre"], preApp, s);
    assert.equal(r.status, 0, r.stderr);
    assert.match(r.stdout, /~ prelib 1\.2\.0 -> 1\.3\.0-rc\.1/);
    assert.match(readFileSync(join(preApp, "velith.lock"), "utf8"), /version = "1\.3\.0-rc\.1"/);
    r = runCli(["run"], preApp, s);
    assert.equal(r.status, 0, r.stderr);
    assert.equal(r.stdout, "prelib rc.2\n");
  } finally {
    rmSync(s.dir, { recursive: true, force: true });
  }
});

test("v0.25 velith remove: updates manifest/lock/cache and refuses when another package needs it", () => {
  const s = makeSession("velith-v025-remove-");
  try {
    publishOk(s, "leaf", "1.0.0", helloSource("leaf"));
    publishOk(s, "mid", "1.0.0", helloSource("mid"), { deps: { leaf: "^1.0.0" } });
    publishOk(s, "solo", "1.0.0", helloSource("solo"));
    const app = writeApp(s, "remapp", "fn main() { print(\"ok\") }\n", {
      mid: "^1.0.0",
      leaf: "^1.0.0",
      solo: "^1.0.0",
    });
    let r = runCli(["update"], app, s);
    assert.equal(r.status, 0, r.stderr);
    assert.ok(existsSync(join(s.home, "cache", "registry", "solo", "1.0.0")));
    const originalManifest = readFileSync(join(app, "velith.toml"), "utf8");
    const originalLock = readFileSync(join(app, "velith.lock"), "utf8");

    r = runCli(["remove", "leaf"], app, s);
    assert.equal(r.status, 1);
    assert.match(r.stderr, /E0408/);
    assert.match(r.stderr, /cannot remove `leaf`: package `mid` still needs it/);
    assert.equal(readFileSync(join(app, "velith.toml"), "utf8"), originalManifest);
    assert.equal(readFileSync(join(app, "velith.lock"), "utf8"), originalLock);

    r = runCli(["remove", "solo"], app, s);
    assert.equal(r.status, 0, r.stderr);
    assert.match(r.stdout, /removed solo from \[dependencies\] in velith\.toml/);
    assert.match(r.stdout, /- solo 1\.0\.0/);
    assert.match(r.stdout, /removed cached files for solo 1\.0\.0:/);
    assert.ok(!/solo =/.test(readFileSync(join(app, "velith.toml"), "utf8")));
    assert.ok(!/name = "solo"/.test(readFileSync(join(app, "velith.lock"), "utf8")));
    assert.ok(!existsSync(join(s.home, "cache", "registry", "solo", "1.0.0")), "removed package files leave the cache");

    r = runCli(["remove", "solo"], app, s);
    assert.equal(r.status, 1);
    assert.match(r.stderr, /is not a dependency in velith\.toml/);

    // Removing mid from a project that only needs mid drops mid and its exclusive leaf.
    const exApp = writeApp(s, "exapp", "fn main() { print(\"ok\") }\n", { mid: "^1.0.0" });
    r = runCli(["update"], exApp, s);
    assert.equal(r.status, 0, r.stderr);
    assert.ok(existsSync(join(s.home, "cache", "registry", "mid", "1.0.0")));
    assert.ok(existsSync(join(s.home, "cache", "registry", "leaf", "1.0.0")));
    r = runCli(["remove", "leaf"], exApp, s);
    assert.equal(r.status, 1);
    assert.match(r.stderr, /cannot remove `leaf`: package `mid` still needs it/);
    r = runCli(["remove", "mid"], exApp, s);
    assert.equal(r.status, 0, r.stderr);
    assert.match(r.stdout, /removed mid from \[dependencies\] in velith\.toml/);
    assert.match(r.stdout, /- leaf 1\.0\.0/);
    assert.match(r.stdout, /- mid 1\.0\.0/);
    assert.ok(!existsSync(join(s.home, "cache", "registry", "mid", "1.0.0")));
    assert.ok(!existsSync(join(s.home, "cache", "registry", "leaf", "1.0.0")));
    assert.ok(!/name = "leaf"|name = "mid"/.test(readFileSync(join(exApp, "velith.lock"), "utf8")));
  } finally {
    rmSync(s.dir, { recursive: true, force: true });
  }
});

test("v0.25 dev-dependencies: project-only in manifest/lock, ignored for dependants, removable", () => {
  const s = makeSession("velith-v025-dev-");
  try {
    publishOk(s, "devkit", "1.0.0", helloSource("devkit"));
    const parentDir = writeApp(s, "parentlib", helloSource("parent"), {}, { devkit: "^1.0.0" });
    const consumer = writeApp(s, "consumer", 'import parentlib\n\nfn main() {\n    print(parentlib::hello())\n}\n', {
      parentlib: { path: "../parentlib" },
    });
    let r = runCli(["update"], consumer, s);
    assert.equal(r.status, 0, r.stderr);
    const consumerLock = parseLockfile(readFileSync(join(consumer, "velith.lock"), "utf8"));
    assert.deepEqual(consumerLock.packages.map((p) => `${p.name} ${p.version}`), ["parentlib 0.1.0"]);
    assert.equal(consumerLock.packages.find((p) => p.name === "parentlib")!.dev, false);
    assert.ok(!existsSync(join(s.home, "cache", "registry", "devkit", "1.0.0")), "dependant's dev dependency is not installed");
    assert.ok(existsSync(join(parentDir, "velith.toml")));

    const devApp = writeApp(
      s,
      "devapp",
      'import parentlib\nimport devkit\n\nfn main() {\n    print(parentlib::hello())\n    print(devkit::hello())\n}\n',
      { parentlib: { path: "../parentlib" } },
    );
    r = runCli(["add", "--dev", "devkit@^1.0.0"], devApp, s);
    assert.equal(r.status, 0, r.stderr);
    assert.match(r.stdout, /added devkit = "\^1\.0\.0" in velith\.toml \(dev-dependencies\)/);
    assert.match(r.stdout, /resolved 2 package\(s\); devkit 1\.0\.0/);
    const devManifest = readFileSync(join(devApp, "velith.toml"), "utf8");
    assert.match(devManifest, /\[dev-dependencies\]\ndevkit = "\^1\.0\.0"/);
    const devLockText = readFileSync(join(devApp, "velith.lock"), "utf8");
    assert.match(devLockText, /^version = 2$/m);
    assert.match(devLockText, /name = "devkit"[\s\S]*?dev = true/);
    const devLock = parseLockfile(devLockText);
    assert.equal(devLock.packages.find((p) => p.name === "devkit")!.dev, true);
    assert.equal(devLock.packages.find((p) => p.name === "parentlib")!.dev, false);
    assert.ok(existsSync(join(s.home, "cache", "registry", "devkit", "1.0.0")), "dev dependency installs for the project");
    r = runCli(["run"], devApp, s);
    assert.equal(r.status, 0, r.stderr);
    assert.equal(r.stdout, "parent\ndevkit\n");

    rmSync(join(s.home, "cache"), { recursive: true, force: true });
    r = runCli(["install"], devApp, s);
    assert.equal(r.status, 0, r.stderr);
    assert.match(r.stdout, /installed 2 package\(s\)/);

    r = runCli(["remove", "devkit"], devApp, s);
    assert.equal(r.status, 1);
    assert.match(r.stderr, /is in \[dev-dependencies\], not in \[dependencies\]/);
    assert.match(r.stderr, /--dev/);

    r = runCli(["remove", "--dev", "devkit"], devApp, s);
    assert.equal(r.status, 0, r.stderr);
    assert.match(r.stdout, /removed devkit from \[dev-dependencies\] in velith\.toml/);
    assert.match(r.stdout, /- devkit 1\.0\.0/);
    assert.match(r.stdout, /removed cached files for devkit 1\.0\.0:/);
    assert.ok(!/devkit =/.test(readFileSync(join(devApp, "velith.toml"), "utf8")));
    const afterLock = parseLockfile(readFileSync(join(devApp, "velith.lock"), "utf8"));
    assert.deepEqual(afterLock.packages.map((p) => p.name), ["parentlib"]);
    assert.ok(!existsSync(join(s.home, "cache", "registry", "devkit", "1.0.0")));
  } finally {
    rmSync(s.dir, { recursive: true, force: true });
  }
});

test("v0.25 login/logout/publish: token only in home config mode 600, publish refuses without it", () => {
  const s = makeSession("velith-v025-auth-");
  try {
    const pkg = writePackage(s, "authpkg", "1.0.0", helloSource("auth"));
    let r = runCli(["publish"], pkg, s);
    assert.equal(r.status, 1);
    assert.match(r.stderr, /publishing needs a registry token; run `velith login` first/);
    assert.ok(!existsSync(join(s.registry, "index.json")), "no registry write without a token");

    r = runCli(["login"], pkg, s, "\n");
    assert.equal(r.status, 1);
    assert.match(r.stderr, /no token given on standard input/);

    r = runCli(["login"], pkg, s, `${FAKE_TOKEN}\n`);
    assert.equal(r.status, 0, r.stderr);
    assert.ok(!r.stdout.includes(FAKE_TOKEN), "login must not print the token");
    assert.ok(!r.stderr.includes(FAKE_TOKEN), "login must not log the token");
    const cred = join(s.home, "config", "credentials");
    assert.ok(existsSync(cred), "token is stored in the home config folder");
    assert.equal(statSync(cred).mode & 0o777, 0o600, "credentials file mode is 600");
    assert.ok(!existsSync(join(pkg, ".velith")), "no token or config inside the project");
    assert.equal(existsSync(join(pkg, "credentials")), false);
    assert.ok(!scanFilesForText(pkg, FAKE_TOKEN, [join(s.home)]).length, "project files do not contain the token");

    r = runCli(["publish"], pkg, s);
    assert.equal(r.status, 0, r.stderr);
    assert.ok(!r.stdout.includes(FAKE_TOKEN));
    assert.ok(!r.stderr.includes(FAKE_TOKEN));
    assert.match(r.stdout, /published authpkg 1\.0\.0 to registry\+/);
    const projectFiles = scanFilesForText(join(s.dir, "packages", "authpkg-1.0.0"), FAKE_TOKEN);
    assert.deepEqual(projectFiles, [], "packed package has no token");
    const registryFiles = scanFilesForText(s.registry, FAKE_TOKEN);
    assert.deepEqual(registryFiles, [], "registry has no token");

    r = runCli(["logout"], pkg, s);
    assert.equal(r.status, 0, r.stderr);
    assert.match(r.stdout, /removed saved token at/);
    assert.ok(!existsSync(cred), "logout removes the credentials file");
    r = runCli(["publish"], pkg, s);
    assert.equal(r.status, 1);
    assert.match(r.stderr, /publishing needs a registry token; run `velith login` first/);
  } finally {
    rmSync(s.dir, { recursive: true, force: true });
  }
});

test("v0.25 publish runs package tests first, stops on failure and supports --skip-tests warning", () => {
  const s = makeSession("velith-v025-pubtests-");
  try {
    login(s);
    const failPkg = writePackage(
      s,
      "failpkg",
      "1.0.0",
      'fn value() -> Int {\n    return 1\n}\n\n#[test]\nfn test_fails() {\n    assert(value() == 2, "intentional failure")\n}\n',
    );
    let r = runCli(["publish"], failPkg, s);
    assert.equal(r.status, 1);
    assert.match(r.stdout, /FAIL test_fails/);
    assert.match(r.stderr, /package tests failed for `failpkg`; publish stopped/);
    assert.ok(!existsSync(join(s.registry, "packages", "failpkg-1.0.0.tar.gz")));
    assert.ok(!existsSync(join(s.registry, "index.json")) || !JSON.parse(readFileSync(join(s.registry, "index.json"), "utf8")).packages.failpkg);

    r = runCli(["publish", "--skip-tests"], failPkg, s);
    assert.equal(r.status, 0, r.stderr);
    assert.match(r.stderr, /warning: skipping package tests \(--skip-tests\)/);
    assert.match(r.stdout, /published failpkg 1\.0\.0 to registry\+/);
    assert.ok(existsSync(join(s.registry, "packages", "failpkg-1.0.0.tar.gz")));

    const passPkg = writePackage(
      s,
      "passpkg",
      "1.0.0",
      'fn value() -> Int {\n    return 2\n}\n\n#[test]\nfn test_value() {\n    assert(value() == 2, "value")\n}\n',
    );
    r = runCli(["publish"], passPkg, s);
    assert.equal(r.status, 0, r.stderr);
    assert.match(r.stdout, /PASS test_value \(native \+ wasm\)/);
    assert.match(r.stdout, /tests: 1 passed, 0 failed \(1 total\)/);
    assert.match(r.stdout, /published passpkg 1\.0\.0 to registry\+/);
    assert.ok(JSON.parse(readFileSync(join(s.registry, "index.json"), "utf8")).packages.passpkg);
  } finally {
    rmSync(s.dir, { recursive: true, force: true });
  }
});

test("v0.25 old version 1 lockfiles migrate to version 2 on install", () => {
  const s = makeSession("velith-v025-migrate-");
  try {
    publishOk(s, "mig", "1.0.0", helloSource("mig"));
    const app = writeApp(s, "migapp", 'import mig\n\nfn main() {\n    print(mig::hello())\n}\n', { mig: "^1.0.0" });
    let r = runCli(["update"], app, s);
    assert.equal(r.status, 0, r.stderr);
    const current = parseLockfile(readFileSync(join(app, "velith.lock"), "utf8"));
    const oldText = serializeLockfile(current.packages.map(({ dev: _dev, ...p }) => p), 1);
    assert.match(oldText, /^version = 1$/m);
    writeFileSync(join(app, "velith.lock"), oldText, "utf8");
    rmSync(join(s.home, "cache"), { recursive: true, force: true });

    r = runCli(["install"], app, s);
    assert.equal(r.status, 0, r.stderr);
    assert.match(r.stdout, /migrated velith\.lock to version 2/);
    assert.match(r.stdout, /installed 1 package\(s\) from velith\.lock \(fetched 1, cached 0\)/);
    const migratedText = readFileSync(join(app, "velith.lock"), "utf8");
    assert.match(migratedText, /^version = 2$/m);
    assert.ok(!/^version = 1$/m.test(migratedText));
    const migrated = parseLockfile(migratedText);
    assert.deepEqual(migrated.packages.map((p) => `${p.name} ${p.version}`), ["mig 1.0.0"]);
    assert.equal(migrated.packages[0]!.dev, false);
    r = runCli(["run"], app, s);
    assert.equal(r.status, 0, r.stderr);
    assert.equal(r.stdout, "mig\n");
  } finally {
    rmSync(s.dir, { recursive: true, force: true });
  }
});
