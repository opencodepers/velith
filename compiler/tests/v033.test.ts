// v0.33 tests: native TCP sockets (std/net), the Velith HTTP server/client (std/http)
// and the example server, docs and release metadata.
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import http from "node:http";
import net from "node:net";
import { tmpdir } from "node:os";
import path from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { CompileError, formatDiagnostic } from "../src/diagnostics.ts";
import { buildNative, buildWasm } from "../src/driver.ts";
import { runVelithWasm, wasmErrorCode } from "./helpers.ts";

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

test("v0.33 std/net socket calls work on native and are refused on Wasm while import std::net compiles", async () => {
  const importOk = `import std::net as net

fn main() {
    let addr = net::parse_addr("127.0.0.1:8080").unwrap()
    print(addr.host)
    print(from_int(addr.port))
    print(to_string(net::parse_addr("no-port").is_err()))
}
`;
  assert.deepEqual(runVelithWasm(importOk, "v033_net_import.vel").output, ["127.0.0.1", "8080", "true"]);

  const call = `import std::net as net

fn main() {
    let result = net::connect("127.0.0.1", 80)
    match result {
        Result::Ok(fd) => print(from_int(fd)),
        Result::Err(message) => print(message),
    }
}
`;
  assert.equal(wasmErrorCode(call, "v033_net_call.vel"), "E0401");
  try {
    buildWasm("v033_net_call.vel", call);
    assert.fail("Wasm should reject net::connect");
  } catch (e) {
    assert.ok(e instanceof CompileError);
    const text = formatDiagnostic(e.diag, call);
    assert.match(text, /net::connect/);
    assert.match(text, /works only in native builds/);
  }

  const server = net.createServer((socket) => {
    socket.on("data", (data) => {
      socket.write("echo:" + data.toString());
      socket.end();
    });
  });
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", () => resolve()));
  const port = (server.address() as net.AddressInfo).port;
  const dir = mkdtempSync(path.join(tmpdir(), "velith-v033-net-"));
  try {
    const exe = path.join(dir, process.platform === "win32" ? "net.exe" : "net");
    const source = `import std::io as io
import std::net as net

fn main() {
    let port = parse_int(io::env("TEST_PORT")).unwrap()
    let addr = net::parse_addr("127.0.0.1:" + from_int(port)).unwrap()
    print(addr.text())
    let stream = net::connect(addr.host, addr.port).unwrap()
    let wrote = net::write_all(stream, "ping").unwrap()
    print(from_int(wrote))
    let reply = net::read(stream, 64).unwrap()
    print(reply)
    print(to_string(net::close(stream).unwrap()))
    match net::close(-1) {
        Result::Ok(_) => print("bad"),
        Result::Err(message) => print(message),
    }
    match net::parse_addr("127.0.0.1:70000") {
        Result::Ok(_) => print("bad"),
        Result::Err(message) => print(message),
    }
}
`;
    buildNative("v033_net.vel", source, exe);
    const r = await runProcess(exe, { TEST_PORT: String(port) });
    assert.equal(r.status, 0, r.stderr);
    assert.deepEqual(lines(r.stdout), [
      `127.0.0.1:${port}`,
      "4",
      "echo:ping",
      "true",
      "net::close: invalid socket",
      "bad port `70000`: expected a number from 1 to 65535",
    ]);
  } finally {
    server.close();
    rmSync(dir, { recursive: true, force: true });
  }
});

test("v0.33 std/http client does a GET with headers and timeout, returns status, headers, body and parses JSON", async () => {
  const seenHeaders: string[] = [];
  const server = http.createServer((req, res) => {
    seenHeaders.push(String(req.headers["x-test"] ?? ""));
    if (req.url === "/slow") {
      setTimeout(() => {
        if (!res.destroyed) {
          res.writeHead(200, { "content-type": "application/json", "content-length": "11" });
          res.end('{"ok":"yes"}');
        }
      }, 400);
      return;
    }
    const body = '{"ok":"yes"}';
    res.writeHead(200, { "content-type": "application/json", "content-length": String(body.length) });
    res.end(body);
  });
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", () => resolve()));
  const port = (server.address() as net.AddressInfo).port;
  const dir = mkdtempSync(path.join(tmpdir(), "velith-v033-http-"));
  try {
    const exe = path.join(dir, process.platform === "win32" ? "client.exe" : "client");
    const source = `import std::http as http
import std::json as json
import std::io as io

fn main() {
    let port = parse_int(io::env("TEST_PORT")).unwrap()
    let headers: Map<String, String> = Map::new()
    headers.insert("x-test", "velith")
    let resp = http::get("127.0.0.1", port, "/json", headers, 2000).unwrap()
    print(from_int(resp.status))
    print(resp.header("content-type"))
    print(resp.body)
    let doc = resp.parse_json().unwrap()
    print(json::as_string(json::get(doc, "ok")))
    let direct = http::get_json("127.0.0.1", port, "/json", headers, 2000).unwrap()
    print(json::as_string(json::get(direct, "ok")))
    let slow = http::get_simple("127.0.0.1", port, "/slow", 100)
    match slow {
        Result::Ok(_) => print("unexpected success"),
        Result::Err(message) => print(message),
    }
}
`;
    buildNative("v033_client.vel", source, exe);
    const r = await runProcess(exe, { TEST_PORT: String(port) });
    assert.equal(r.status, 0, r.stderr);
    const output = lines(r.stdout);
    assert.deepEqual(output.slice(0, 5), ["200", "application/json", '{"ok":"yes"}', "yes", "yes"]);
    assert.match(output[5] ?? "", /timed out/);
    assert.ok(seenHeaders.length >= 2 && seenHeaders[0] === "velith" && seenHeaders[1] === "velith", "custom request header reached the server");
  } finally {
    server.closeAllConnections();
    server.close();
    rmSync(dir, { recursive: true, force: true });
  }
});

test("v0.33 example server, transcript, docs, gallery and package metadata are wired", () => {
  const pkg = JSON.parse(read("compiler/package.json"));
  assert.equal(pkg.scripts["test:http"], "node ../scripts/test_http.mjs");
  const transcript = read("examples/server/transcript.txt");
  assert.match(transcript, /> GET \/health/);
  assert.match(transcript, /< HTTP\/1\.1 200 OK/);
  assert.match(transcript, /> GET \/missing/);
  assert.match(transcript, /< HTTP\/1\.1 404 Not Found/);
  assert.match(transcript, /< HTTP\/1\.1 400 Bad Request/);
  assert.match(transcript, /HTTP test: \d+ requests, \d+ assertions, 0 failed/);
  const serverSource = read("examples/server/main.vel");
  assert.match(serverSource, /srv\.route\("GET", "\/health", health\)/);
  assert.match(serverSource, /srv\.route\("GET", "\/todos", list_todos\)/);
  assert.match(serverSource, /srv\.route\("POST", "\/todos", create_todo\)/);

  const html = read("docs/server.html");
  for (const needle of [
    "velith run examples/server",
    "npm run test:http",
    "cannot be hosted on GitHub Pages",
    "no TLS",
    "no async",
    "one request per connection",
    "chunked",
    "WebSockets",
    "GET /health",
    "POST /todos",
    "std/net",
    "std/http",
  ]) {
    assert.ok(html.toLowerCase().includes(needle.toLowerCase()), `server page mentions ${needle}`);
  }
  assert.match(html, /style\.css/);
  assert.match(html, /class="rail"/);
  assert.match(read("docs/index.html"), /href="server\.html"/);
  const builtDataText = read("docs/built-data.js");
  assert.match(builtDataText, /"id": "server"/);
  assert.match(builtDataText, /server\.html/);
  const apiDocs = read("stdlib/http.vel");
  for (const name of ["parse_request", "parse_head", "route", "dispatch", "serialize_response", "json_response", "get_json", "get_simple", "set_timeout"]) {
    assert.ok(apiDocs.includes(name), `stdlib/http.vel has ${name}`);
  }
});
