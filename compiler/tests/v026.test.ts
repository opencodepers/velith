// v0.26 tests: velith new templates, --list, next commands and refusal rules.
import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync, mkdirSync, statSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const CLI = fileURLToPath(new URL("../src/cli.ts", import.meta.url));
const ROOT = fileURLToPath(new URL("../../", import.meta.url));

function runCli(args: string[], cwd: string, env: Record<string, string> = {}) {
  const r = spawnSync(process.execPath, [CLI, ...args], {
    cwd,
    encoding: "utf8",
    env: { ...process.env, ...env },
  });
  if (r.error) throw r.error;
  return { status: r.status, stdout: r.stdout ?? "", stderr: r.stderr ?? "" };
}

test("v0.26 new --list shows the three templates with one line each", () => {
  const dir = mkdtempSync(join(tmpdir(), "velith-v026-list-"));
  try {
    const r = runCli(["new", "--list"], dir, { VELITH_HOME: join(dir, "home") });
    assert.equal(r.status, 0, r.stderr);
    assert.match(r.stdout, /Templates for `velith new`:/);
    for (const [name, needle] of [
      ["cli", "command-line program"],
      ["lib", "reusable library"],
      ["web", "browser app"],
    ] as const) {
      const line = r.stdout.split("\n").find((l) => l.trim().startsWith(name + " "));
      assert.ok(line, `list has a ${name} line: ${r.stdout}`);
      assert.match(line!, new RegExp(needle));
    }
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("v0.26 new makes a cli project that runs and builds", () => {
  const dir = mkdtempSync(join(tmpdir(), "velith-v026-cli-"));
  try {
    const env = { VELITH_HOME: join(dir, "home") };
    const made = runCli(["new", "cli-app"], dir, env);
    assert.equal(made.status, 0, made.stderr);
    assert.match(made.stdout, /created cli-app\/velith\.toml/);
    assert.match(made.stdout, /created cli-app\/src\/main\.vel/);
    assert.match(made.stdout, /created cli-app\/README\.md/);
    assert.match(made.stdout, /Next steps:\n  cd cli-app\n  velith run\n  velith build/);

    const app = join(dir, "cli-app");
    assert.equal(
      readFileSync(join(app, "velith.toml"), "utf8"),
      'name = "cli-app"\nversion = "0.1.0"\nentry = "src/main.vel"\n\n[dependencies]\n',
    );
    assert.ok(existsSync(join(app, "src", "main.vel")));
    assert.ok(readFileSync(join(app, "README.md"), "utf8").includes("velith run"));
    assert.ok(!existsSync(join(app, "src", "lib.vel")));

    const run = runCli(["run"], app, env);
    assert.equal(run.status, 0, run.stderr);
    assert.equal(run.stdout, "Hello, world! This is cli-app.\n");
    const args = runCli(["run", "--", "Ada"], app, env);
    assert.equal(args.status, 0, args.stderr);
    assert.equal(args.stdout, "Hello, Ada! This is cli-app.\n");

    const build = runCli(["build"], app, env);
    assert.equal(build.status, 0, build.stderr);
    assert.match(build.stdout, /wrote dist\/cli-app/);
    const exe = join(app, "dist", "cli-app");
    assert.ok(existsSync(exe));
    const ran = spawnSync(exe, [], { encoding: "utf8" });
    assert.equal(ran.status, 0);
    assert.equal(ran.stdout, "Hello, world! This is cli-app.\n");

    const fmt = runCli(["fmt", "--check", "."], app, env);
    assert.equal(fmt.status, 0, fmt.stderr);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("v0.26 new --template lib uses src/lib.vel and runs, tests and builds", () => {
  const dir = mkdtempSync(join(tmpdir(), "velith-v026-lib-"));
  try {
    const env = { VELITH_HOME: join(dir, "home") };
    const made = runCli(["new", "lib-app", "--template", "lib"], dir, env);
    assert.equal(made.status, 0, made.stderr);
    assert.match(made.stdout, /created lib-app\/src\/lib\.vel/);
    assert.match(made.stdout, /Next steps:\n  cd lib-app\n  velith run\n  velith test\n  velith build/);

    const app = join(dir, "lib-app");
    assert.equal(
      readFileSync(join(app, "velith.toml"), "utf8"),
      'name = "lib-app"\nversion = "0.1.0"\nentry = "src/lib.vel"\n\n[dependencies]\n',
    );
    const source = readFileSync(join(app, "src", "lib.vel"), "utf8");
    assert.match(source, /fn greet\(who: String\) -> String/);
    assert.match(source, /#\[test\]/);
    assert.ok(readFileSync(join(app, "README.md"), "utf8").includes("velith test"));
    assert.ok(!existsSync(join(app, "src", "main.vel")));

    const run = runCli(["run"], app, env);
    assert.equal(run.status, 0, run.stderr);
    assert.equal(run.stdout, "Hello, Velith! This is lib-app.\n");
    const tests = runCli(["test"], app, env);
    assert.equal(tests.status, 0, tests.stderr);
    assert.match(tests.stdout, /PASS greets \(native \+ wasm\)/);
    assert.match(tests.stdout, /tests: 1 passed, 0 failed \(1 total\)/);
    const build = runCli(["build"], app, env);
    assert.equal(build.status, 0, build.stderr);
    assert.ok(existsSync(join(app, "dist", "lib-app")));
    const fmt = runCli(["fmt", "--check", "."], app, env);
    assert.equal(fmt.status, 0, fmt.stderr);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("v0.26 new --template web makes index.html and builds a Wasm page app", () => {
  const dir = mkdtempSync(join(tmpdir(), "velith-v026-web-"));
  try {
    const env = { VELITH_HOME: join(dir, "home") };
    const made = runCli(["new", "web-app", "--template", "web"], dir, env);
    assert.equal(made.status, 0, made.stderr);
    assert.match(made.stdout, /created web-app\/src\/main\.vel/);
    assert.match(made.stdout, /created web-app\/index\.html/);
    assert.match(made.stdout, /created web-app\/velith\.js/);
    assert.match(made.stdout, /created web-app\/serve\.mjs/);
    assert.match(made.stdout, /Next steps:\n  cd web-app\n  velith run\n  velith build --target wasm\n  node serve\.mjs/);
    assert.match(made.stdout, /Then open http:\/\/localhost:8080\/ in your browser\./);

    const app = join(dir, "web-app");
    const html = readFileSync(join(app, "index.html"), "utf8");
    assert.match(html, /<script src="velith\.js"><\/script>/);
    assert.match(html, /Velith\.load\("dist\/web-app\.wasm"/);
    assert.match(html, /id="output"/);
    assert.ok(existsSync(join(app, "serve.mjs")));
    assert.match(readFileSync(join(app, "README.md"), "utf8"), /node serve\.mjs/);
    assert.ok(existsSync(join(app, "velith.js")));
    assert.equal(
      statSync(join(app, "velith.js")).size,
      statSync(join(ROOT, "demos", "velith.js")).size,
      "web template copies the browser loader",
    );

    const run = runCli(["run"], app, env);
    assert.equal(run.status, 0, run.stderr);
    assert.equal(run.stdout, "Hello from web-app!\n");
    const build = runCli(["build"], app, env);
    assert.equal(build.status, 0, build.stderr);
    const wasm = runCli(["build", "--target", "wasm"], app, env);
    assert.equal(wasm.status, 0, wasm.stderr);
    assert.match(wasm.stdout, /wrote dist\/web-app\.wasm/);
    const bytes = readFileSync(join(app, "dist", "web-app.wasm"));
    assert.ok(bytes.length > 0);
    assert.equal(Buffer.from(bytes.slice(0, 4)).toString("hex"), "0061736d");
    const fmt = runCli(["fmt", "--check", "."], app, env);
    assert.equal(fmt.status, 0, fmt.stderr);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("v0.26 new refuses a non-empty folder and writes nothing into it", () => {
  const dir = mkdtempSync(join(tmpdir(), "velith-v026-refuse-"));
  try {
    const env = { VELITH_HOME: join(dir, "home") };
    const taken = join(dir, "taken");
    mkdirSync(taken);
    writeFileSync(join(taken, "keep.txt"), "do not touch\n", "utf8");
    for (const extra of [[], ["--template", "web"], ["--template", "lib"]]) {
      const r = runCli(["new", "taken", ...extra], dir, env);
      assert.equal(r.status, 1);
      assert.match(r.stderr, /E0407/);
      assert.match(r.stderr, /already exists and is not empty/);
      assert.equal(readFileSync(join(taken, "keep.txt"), "utf8"), "do not touch\n");
      assert.ok(!existsSync(join(taken, "velith.toml")));
      assert.ok(!existsSync(join(taken, "src")));
    }

    // A file with the target name is refused too, and bad templates write nothing.
    writeFileSync(join(dir, "afile"), "x\n", "utf8");
    const file = runCli(["new", "afile"], dir, env);
    assert.equal(file.status, 1);
    assert.match(file.stderr, /already exists and is not a folder/);
    const bad = runCli(["new", "fresh", "--template", "nope"], dir, env);
    assert.equal(bad.status, 1);
    assert.match(bad.stderr, /E0405/);
    assert.match(bad.stderr, /unknown template `nope`/);
    assert.ok(!existsSync(join(dir, "fresh")));
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
