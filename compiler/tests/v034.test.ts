// v0.34 tests: std/net::poll readiness, the poll-based HTTP server loop,
// the rail chip fix and release metadata.
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import net from "node:net";
import { tmpdir } from "node:os";
import path from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { CompileError, formatDiagnostic } from "../src/diagnostics.ts";
import { buildNative, buildWasm } from "../src/driver.ts";
import { wasmErrorCode } from "./helpers.ts";

const root = fileURLToPath(new URL("../../", import.meta.url));
const read = (rel: string) => readFileSync(new URL(`../../${rel}`, import.meta.url), "utf8");

function lines(stdout: string): string[] {
  return stdout.endsWith("\n") ? stdout.slice(0, -1).split("\n") : stdout.split("\n");
}

function runProcess(exe: string, env: Record<string, string> = {}): Promise<{ status: number | null; stdout: string; stderr: string }> {
  return new Promise((resolve, reject) => {
    const child = spawn(exe, [], { env: { ...process.env, ...env } });
    let stdout = "";
    let stderr = "";
    child.stdout.on("data", (d) => (stdout += d.toString()));
    child.stderr.on("data", (d) => (stderr += d.toString()));
    child.once("error", reject);
    child.once("exit", (status) => resolve({ status, stdout, stderr }));
  });
}

test("v0.34 std/net::poll returns only readable sockets, times out cleanly and is refused on Wasm while import std::net compiles", async () => {
  const sockets: net.Socket[] = [];
  let connection = 0;
  const server = net.createServer((socket) => {
    sockets.push(socket);
    connection++;
    const mine = connection;
    if (mine === 2) {
      setTimeout(() => socket.end("pong"), 150);
    }
    socket.on("error", () => {});
  });
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", () => resolve()));
  const port = (server.address() as net.AddressInfo).port;
  const dir = mkdtempSync(path.join(tmpdir(), "velith-v034-poll-"));
  try {
    const exe = path.join(dir, process.platform === "win32" ? "poll.exe" : "poll");
    const source = `import std::io as io
import std::net as net

fn main() {
    let port = parse_int(io::env("TEST_PORT")).unwrap()
    let idle = net::connect("127.0.0.1", port).unwrap()
    let active = net::connect("127.0.0.1", port).unwrap()
    let none = net::poll([idle, active], 30).unwrap()
    print(from_int(len(none)))
    let ready = net::poll([idle, active], 2000).unwrap()
    print(from_int(len(ready)))
    print(to_string(ready[0] == active))
    print(to_string(ready[0] == idle))
    let reply = net::read(active, 64).unwrap()
    print(reply)
    let empty = net::poll([], 0).unwrap()
    print(from_int(len(empty)))
    match net::poll([-1], 10) {
        Result::Ok(_) => print("bad"),
        Result::Err(message) => print(message),
    }
    print(to_string(net::close(active).unwrap()))
    print(to_string(net::close(idle).unwrap()))
}
`;
    buildNative("v034_poll.vel", source, exe);
    const r = await runProcess(exe, { TEST_PORT: String(port) });
    assert.equal(r.status, 0, r.stderr);
    assert.deepEqual(lines(r.stdout), [
      "0",
      "1",
      "true",
      "false",
      "pong",
      "0",
      "net::poll: invalid socket",
      "true",
      "true",
    ]);
  } finally {
    for (const socket of sockets) socket.destroy();
    server.close();
    rmSync(dir, { recursive: true, force: true });
  }

  const wasmImport = `import std::net as net

fn main() {
    let addr = net::parse_addr("127.0.0.1:8080").unwrap()
    print(addr.host)
}
`;
  const wasmDir = mkdtempSync(path.join(tmpdir(), "velith-v034-wasm-"));
  try {
    const wasm = buildWasm("v034_poll_import.vel", wasmImport);
    assert.ok(wasm.length > 0, "import std::net still compiles on Wasm");
  } finally {
    rmSync(wasmDir, { recursive: true, force: true });
  }
  const call = `import std::net as net

fn main() {
    let result = net::poll([], 0)
    match result {
        Result::Ok(items) => print(from_int(len(items))),
        Result::Err(message) => print(message),
    }
}
`;
  assert.equal(wasmErrorCode(call, "v034_poll_call.vel"), "E0401");
  try {
    buildWasm("v034_poll_call.vel", call);
    assert.fail("Wasm should reject net::poll");
  } catch (e) {
    assert.ok(e instanceof CompileError);
    const text = formatDiagnostic(e.diag, call);
    assert.match(text, /net::poll/);
    assert.match(text, /works only in native builds/);
  }
});

test("v0.34 poll loop transcript, docs, README, spec and rail CSS are documented and wired", () => {
  const pkg = JSON.parse(read("compiler/package.json"));
  assert.equal(pkg.version, "0.72.0");
  const transcript = read("examples/server/transcript.txt");
  assert.match(transcript, /parallel burst: 20\/20 responses 200 with correct JSON in \d+ ms/);
  assert.match(transcript, /slow client: HTTP\/1\.1 200 OK with correct JSON in \d+ ms after a \d+ ms stall/);
  assert.match(transcript, /HTTP\/1\.1 503 Service Unavailable/);
  assert.match(transcript, /HTTP test: 32 requests, 97 assertions, 0 failed/);

  const html = read("docs/server.html");
  const lower = html.toLowerCase();
  for (const needle of [
    "single-threaded poll loop",
    "bounded connections",
    "64",
    "slowloris",
    "read timeout",
    "no tls",
    "no async syntax",
    "no websockets",
    "503",
    "poll",
  ]) {
    assert.ok(lower.includes(needle), `server page mentions ${needle}`);
  }
  assert.ok(!html.includes("one blocking connection is handled at a time"), "server page no longer claims one blocking connection");
  for (const file of ["README.md", "docs/spec/13-apps-and-stdlib.md", "docs/spec/14-cli-packages-and-native-stdlib.md"]) {
    const text = read(file).toLowerCase();
    for (const needle of ["poll", "slowloris", "no tls", "no websockets"]) {
      assert.ok(text.includes(needle), `${file} mentions ${needle}`);
    }
  }
  assert.equal(read("docs/spec/14-cli-packages-and-native-stdlib.md"), read("docs/docs/spec/14-cli-packages-and-native-stdlib.md"));

  const css = read("docs/style.css");
  assert.match(css, /\.rail button,\s*\.rail \.rail-btn\s*\{/);
  const mobile = css.slice(css.indexOf("@media (max-width:900px){"));
  assert.match(mobile, /\.rail button,\s*\.rail \.rail-btn\s*\{[^}]*white-space:\s*nowrap[^}]*flex:\s*0 0 auto/);
});
