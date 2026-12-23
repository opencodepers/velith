#!/usr/bin/env node
import { EXPECTED_SUITE_CHECKS } from "./doc_counts.mjs";
// Real TLS 1.3 server interop test (v0.42). Native only.
// Runs a compiled Velith HTTPS server (std/http + std/tls_server) on loopback
// and connects with real Node tls.connect clients. Covers P-256 and Ed25519
// certificates made by `velith cert`, ALPN, SNI, 200 responses over TLS, a
// client KeyUpdate round trip with Node keylog secrets, big bodies, HelloRetry
// Request emission, plain HTTP still working, and forced failures: untrusted
// cert, wrong hostname, expired cert, key/cert mismatch, bad startup files,
// tampered client Finished, renegotiation attempt and unsupported ALPN.
// Offline-safe; skips cleanly when Node TLS is unavailable. Run from the
// compiler folder: npm run test:httpsserver
// or from the repository root: node scripts/test_tls_server.mjs

import tls from "node:tls";
import net from "node:net";
import crypto from "node:crypto";
import { spawn, spawnSync } from "node:child_process";
import { chmodSync, existsSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { once } from "node:events";
import { tmpdir } from "node:os";
import path from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";
import { buildNative, buildWasm } from "../compiler/src/driver.ts";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const cli = path.join(root, "compiler", "src", "cli.ts");

if (process.env.VELITH_TARGET === "wasm" || process.env.VELITH_WASM_ONLY === "1" || process.argv.includes("--wasm-only")) {
  console.log("tls_server interop tests skipped: native sockets are required (Wasm gives E0401)");
  process.exit(0);
}
if (!tls || typeof tls.connect !== "function" || typeof crypto.createCipheriv !== "function" || typeof net.connect !== "function") {
  console.log("tls_server interop tests SKIPPED: Node TLS is unavailable in this runtime; no TLS server checks were run");
  process.exit(0);
}

let checks = 0;
let skipped = 0;
const failures = [];
function check(cond, label) {
  checks++;
  if (!cond) failures.push(label);
}
function checkEqual(actual, expected, label) {
  checks++;
  if (actual !== expected) failures.push(`${label}: expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`);
}
function skip(label) {
  skipped++;
  console.log("SKIP " + label);
}

function run(command, args, options = {}) {
  const r = spawnSync(command, args, { encoding: "utf8", ...options });
  if (r.error) throw r.error;
  if (r.status !== 0) throw new Error(`${command} ${args.join(" ")} failed: ${r.stderr || r.stdout}`);
  return r;
}

const dir = mkdtempSync(path.join(tmpdir(), "velith-tlsserver-"));
const allProcs = [];

function stopProc(p) {
  if (!p || p.exitCode !== null) return;
  try { p.kill("SIGKILL"); } catch { /* already gone */ }
}

async function freePort() {
  return await new Promise((resolve, reject) => {
    const s = net.createServer();
    s.once("error", reject);
    s.listen(0, "127.0.0.1", () => {
      const port = s.address().port;
      s.close(() => resolve(port));
    });
  });
}

function makeCert(type, outDir) {
  const r = spawnSync(process.execPath, [cli, "cert", "self-signed", "--type", type, "--out", outDir, "--host", "dev.local"], {
    encoding: "utf8",
    cwd: root,
  });
  if (r.status !== 0) throw new Error(`velith cert failed: ${r.stderr || r.stdout}`);
  return {
    certPath: path.join(outDir, "cert.pem"),
    keyPath: path.join(outDir, "key.pem"),
    stdout: r.stdout,
  };
}

function makeExpiredCert(outDir) {
  const ext = path.join(outDir, "expired.ext");
  writeFileSync(ext, "subjectAltName=DNS:localhost,IP:127.0.0.1\nbasicConstraints=critical,CA:FALSE\nkeyUsage=critical,digitalSignature\nextendedKeyUsage=serverAuth\n");
  run("openssl", ["req", "-new", "-newkey", "ec", "-pkeyopt", "ec_paramgen_curve:prime256v1", "-nodes", "-keyout", path.join(outDir, "expired.key"), "-out", path.join(outDir, "expired.csr"), "-subj", "/CN=localhost"], { cwd: outDir });
  run("openssl", ["x509", "-req", "-in", path.join(outDir, "expired.csr"), "-signkey", path.join(outDir, "expired.key"), "-out", path.join(outDir, "expired.pem"), "-days", "0", "-extfile", ext], { cwd: outDir });
  return { certPath: path.join(outDir, "expired.pem"), keyPath: path.join(outDir, "expired.key") };
}

const serverSource = `import std::http as http
import std::io as io

fn parse_port() -> Int {
    let parsed = parse_int(trim(io::env("PORT")))
    return match parsed {
        Result::Ok(v) => v,
        Result::Err(_) => 8443,
    }
}

fn handle(req: http::Request) -> http::Response {
    let headers: Map<String, String> = Map::new()
    headers.insert("content-type", "text/plain")
    if req.path == "/hello" {
        return http::Response { status: 200, headers: headers, body: "hello over velith https\\n" }
    }
    if req.path == "/echo" {
        return http::Response { status: 200, headers: headers, body: req.body }
    }
    if req.path == "/big" {
        var body = ""
        var i = 0
        while i < 4096 {
            body = body + "0123456789abcdef0123456789abcdef\\n"
            i = i + 1
        }
        return http::Response { status: 200, headers: headers, body: body }
    }
    return http::Response { status: 404, headers: headers, body: "not found\\n" }
}

fn main() {
    let port = parse_port()
    let s = http::https_server("127.0.0.1", port, io::env("CERT"), io::env("KEY"))
    s.route("GET", "/hello", handle)
    s.route("GET", "/big", handle)
    s.route("POST", "/echo", handle)
    let result = s.serve()
    match result {
        Result::Ok(_) => print("server stopped"),
        Result::Err(message) => print("ERR " + message),
    }
}
`;

const probeSource = `import std::net
import std::tls_server as ts
import std::io

fn parse_port() -> Int {
    let parsed = parse_int(trim(io::env("PORT")))
    return match parsed {
        Result::Ok(v) => v,
        Result::Err(_) => 8443,
    }
}

fn run(port: Int, cert: String, key: String) -> Result<Int, String> {
    let creds = ts::tls_server_load_credentials(cert, key)?
    let listener = net::listen("127.0.0.1", port)?
    print("probe listening")
    let stream = net::accept(listener)?
    let conn = ts::tls_server_accept(stream, creds)?
    print("probe_server_name=" + conn.server_name)
    print("probe_alpn=" + conn.alpn)
    print("probe_group=" + from_int(conn.group))
    print("probe_sig=" + from_int(conn.sig_scheme))
    let received = ts::tls_server_read(conn)?
    print("probe_received=" + from_int(len(received)))
    let closed = ts::tls_server_close(conn)
    let lc = net::close(listener)
    return Result::Ok(0)
}

fn main() {
    let port = parse_port()
    let result = run(port, io::env("CERT"), io::env("KEY"))
    match result {
        Result::Ok(_) => print("probe done"),
        Result::Err(message) => print("probe error: " + message),
    }
}
`;

const plainSource = `import std::http as http
import std::io as io

fn parse_port() -> Int {
    let parsed = parse_int(trim(io::env("PORT")))
    return match parsed {
        Result::Ok(v) => v,
        Result::Err(_) => 8080,
    }
}

fn handle(req: http::Request) -> http::Response {
    let headers: Map<String, String> = Map::new()
    headers.insert("content-type", "text/plain")
    return http::Response { status: 200, headers: headers, body: "plain http still works\\n" }
}

fn main() {
    let s = http::server("127.0.0.1", parse_port())
    s.route("GET", "/hello", handle)
    let result = s.serve()
    match result {
        Result::Ok(_) => print("server stopped"),
        Result::Err(message) => print("ERR " + message),
    }
}
`;

function spawnVelith(name, source, env) {
  const exe = path.join(dir, process.platform === "win32" ? `${name}.exe` : name);
  writeFileSync(path.join(dir, `${name}.vel`), source);
  buildNative(`${name}.vel`, source, exe);
  const child = spawn(exe, [], { env: { ...process.env, ...env }, stdio: ["ignore", "pipe", "pipe"] });
  allProcs.push(child);
  let out = "";
  let err = "";
  child.stdout.on("data", (d) => (out += d.toString()));
  child.stderr.on("data", (d) => (err += d.toString()));
  return { child, output: () => out + err, stdout: () => out, stderr: () => err };
}

async function waitForOutput(proc, needle, timeoutMs = 10000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    if (proc.output().includes(needle)) return;
    if (proc.child.exitCode !== null) {
      throw new Error(`process exited early (${proc.child.exitCode}) before "${needle}": ${proc.output()}`);
    }
    await new Promise((r) => setTimeout(r, 30));
  }
  throw new Error(`timeout waiting for "${needle}"; output: ${proc.output()}`);
}

async function waitExit(proc, timeoutMs = 10000) {
  if (proc.child.exitCode !== null) return proc.child.exitCode;
  return await new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(`timeout waiting for process exit: ${proc.output()}`)), timeoutMs);
    proc.child.once("exit", (code) => {
      clearTimeout(timer);
      resolve(code);
    });
  });
}

function startBuiltServer(exe, env) {
  const child = spawn(exe, [], { env: { ...process.env, ...env }, stdio: ["ignore", "pipe", "pipe"] });
  allProcs.push(child);
  let out = "";
  let err = "";
  child.stdout.on("data", (d) => (out += d.toString()));
  child.stderr.on("data", (d) => (err += d.toString()));
  return { child, output: () => out + err, stdout: () => out, stderr: () => err };
}

async function startServerFromExe(exe, { certPath, keyPath }) {
  const port = await freePort();
  const proc = startBuiltServer(exe, { PORT: String(port), CERT: certPath, KEY: keyPath });
  await waitForOutput(proc, "https server listening");
  return { port, proc };
}

function trackSocket(socket) {
  const state = { data: Buffer.alloc(0), error: null, ended: false, closed: false, secure: false };
  socket.on("data", (d) => { state.data = Buffer.concat([state.data, d]); });
  socket.on("error", (e) => { if (!state.error) state.error = e; });
  socket.on("end", () => { state.ended = true; });
  socket.on("close", () => { state.closed = true; });
  return state;
}

async function openTls(opts) {
  const keylog = [];
  let raw = null;
  let socket;
  const base = {
    servername: opts.servername === undefined ? "localhost" : opts.servername,
    rejectUnauthorized: opts.rejectUnauthorized !== false,
  };
  if (opts.ca !== undefined) base.ca = opts.ca;
  if (opts.alpn !== undefined) base.ALPNProtocols = opts.alpn;
  if (opts.raw) {
    raw = net.connect({ host: "127.0.0.1", port: opts.port });
    await once(raw, "connect");
    socket = tls.connect({ ...base, socket: raw });
  } else {
    socket = tls.connect({ ...base, host: "127.0.0.1", port: opts.port });
  }
  socket.on("keylog", (line) => {
    if (Buffer.isBuffer(line)) keylog.push(line.toString("utf8"));
    else if (line && line.data) keylog.push(Buffer.from(line.data).toString("utf8"));
    else keylog.push(String(line));
  });
  const state = trackSocket(socket);
  state.socket = socket;
  state.raw = raw;
  state.keylog = keylog;
  state.opts = opts;
  await new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error("timeout waiting for TLS secureConnect")), 8000);
    const onSecure = () => {
      clearTimeout(timer);
      state.secure = true;
      state.protocol = socket.getProtocol();
      state.alpnProtocol = socket.alpnProtocol;
      state.authorized = socket.authorized;
      state.peer = socket.getPeerCertificate();
      resolve();
    };
    const onError = (e) => {
      clearTimeout(timer);
      reject(e);
    };
    socket.once("secureConnect", onSecure);
    socket.once("error", onError);
    socket.once("close", () => {
      clearTimeout(timer);
      reject(new Error("socket closed before secureConnect" + (state.error ? `: ${state.error.message}` : "")));
    });
  });
  return state;
}

async function waitClosed(state, timeoutMs = 8000) {
  if (state.closed) return;
  await new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error("timeout waiting for socket close; data=" + JSON.stringify(state.data.toString()))), timeoutMs);
    state.socket.once("close", () => { clearTimeout(timer); resolve(); });
  });
}

function waitSecureOrError(socket, state) {
  return new Promise((resolve) => {
    const timer = setTimeout(() => resolve({ ok: false, error: new Error("timeout") }), 8000);
    socket.once("secureConnect", () => { clearTimeout(timer); resolve({ ok: true }); });
    socket.once("error", (e) => { clearTimeout(timer); resolve({ ok: false, error: e }); });
    socket.once("close", () => { clearTimeout(timer); resolve({ ok: false, error: state.error || new Error("closed") }); });
  });
}

async function expectTlsFailure(label, opts, expectRegex) {
  const keylog = [];
  const base = {
    servername: opts.servername === undefined ? "localhost" : opts.servername,
    rejectUnauthorized: opts.rejectUnauthorized !== false,
    keylog: (line) => keylog.push(line),
  };
  if (opts.ca !== undefined) base.ca = opts.ca;
  if (opts.alpn !== undefined) base.ALPNProtocols = opts.alpn;
  const socket = tls.connect({ ...base, host: "127.0.0.1", port: opts.port });
  const st = trackSocket(socket);
  const r = await waitSecureOrError(socket, st);
  socket.destroy();
  check(!r.ok, `${label}: TLS connection is refused`);
  const message = String(r.error ? r.error.message : "");
  if (expectRegex) check(expectRegex.test(message), `${label}: error matches ${expectRegex} (got ${message})`);
}

function parseHttpResponse(buf) {
  const text = buf.toString("utf8");
  const sep = text.indexOf("\r\n\r\n");
  if (sep < 0) return null;
  const lines = text.slice(0, sep).split("\r\n");
  const status = Number(lines[0].split(" ")[1]);
  const headers = {};
  for (const line of lines.slice(1)) {
    const i = line.indexOf(":");
    if (i > 0) headers[line.slice(0, i).trim().toLowerCase()] = line.slice(i + 1).trim();
  }
  return { status, headers, body: text.slice(sep + 4) };
}

async function httpsRequest(opts, method = "GET", reqPath = "/hello", body = "") {
  const st = await openTls(opts);
  await waitClosedLike(st, () => {
    let text = `${method} ${reqPath} HTTP/1.1\r\nhost: localhost\r\nconnection: close\r\n`;
    if (body.length > 0) text += `content-length: ${Buffer.byteLength(body)}\r\n`;
    text += "\r\n" + body;
    st.socket.write(text);
  });
  return st;
}

async function waitClosedLike(st, action) {
  action();
  await waitClosed(st);
}

// TLS 1.3 record helpers for the KeyUpdate and renegotiation injection tests.
function hkdfExpandLabel(secret, label, length) {
  const labelBytes = Buffer.from("tls13 " + label, "ascii");
  const info = Buffer.concat([
    Buffer.from([(length >> 8) & 0xff, length & 0xff]),
    Buffer.from([labelBytes.length]),
    labelBytes,
    Buffer.from([0]),
  ]);
  // All labels used here ask for at most 32 bytes, one SHA-256 block.
  const t = crypto.createHmac("sha256", secret).update(Buffer.concat([info, Buffer.from([1])])).digest();
  return t.subarray(0, length);
}

function encryptTls13Record(secret, seq, innerType, content) {
  const key = hkdfExpandLabel(secret, "key", 16);
  const iv = hkdfExpandLabel(secret, "iv", 12);
  const nonce = Buffer.from(iv);
  let s = BigInt(seq);
  for (let i = 0; i < 8; i++) {
    nonce[11 - i] ^= Number(s & 0xffn);
    s >>= 8n;
  }
  const inner = Buffer.concat([content, Buffer.from([innerType])]);
  const header = Buffer.from([23, 3, 3, 0, 0]);
  header.writeUInt16BE(inner.length + 16, 3);
  const cipher = crypto.createCipheriv("aes-128-gcm", key, nonce);
  cipher.setAAD(header);
  const ct = Buffer.concat([cipher.update(inner), cipher.final(), cipher.getAuthTag()]);
  return Buffer.concat([header, ct]);
}

function clientSecretFromKeylog(lines) {
  for (let i = lines.length - 1; i >= 0; i--) {
    const parts = lines[i].split(" ");
    if (parts[0] === "CLIENT_TRAFFIC_SECRET_0" && parts.length >= 3) return Buffer.from(parts[2], "hex");
  }
  return null;
}

async function waitForClientSecret(st, timeoutMs = 1500) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    const s = clientSecretFromKeylog(st.keylog);
    if (s) return s;
    await new Promise((r) => setTimeout(r, 20));
  }
  return null;
}

function startTamperProxy(targetPort) {
  return new Promise((resolve, reject) => {
    let tampered = false;
    const server = net.createServer((client) => {
      const upstream = net.connect({ host: "127.0.0.1", port: targetPort });
      let buf = Buffer.alloc(0);
      client.on("data", (chunk) => {
        buf = Buffer.concat([buf, chunk]);
        while (buf.length >= 5) {
          const len = buf.readUInt16BE(3);
          if (buf.length < 5 + len) break;
          let rec = Buffer.from(buf.subarray(0, 5 + len));
          buf = buf.subarray(5 + len);
          if (!tampered && rec[0] === 23) {
            // The first encrypted client handshake record is Finished: flip
            // its GCM tag so the server must reject the bad MAC.
            rec[rec.length - 1] ^= 0xff;
            tampered = true;
          }
          upstream.write(rec);
        }
      });
      upstream.on("data", (d) => client.write(d));
      client.on("error", () => upstream.destroy());
      upstream.on("error", () => client.destroy());
      client.on("close", () => upstream.destroy());
      upstream.on("close", () => client.destroy());
    });
    server.once("error", reject);
    server.listen(0, "127.0.0.1", () => resolve({ server, port: server.address().port, wasTampered: () => tampered }));
  });
}

function buildRawClientHello() {
  const rand = crypto.randomBytes(32);
  const sid = crypto.randomBytes(32);
  const ext = (type, data) => Buffer.concat([Buffer.from([(type >> 8) & 0xff, type & 0xff, (data.length >> 8) & 0xff, data.length & 0xff]), data]);
  const versions = ext(43, Buffer.from([2, 3, 4]));
  const groups = ext(10, Buffer.from([0, 4, 0, 23, 0, 24])); // P-256 and P-384 supported
  // key_share offers only P-384 (unsupported) so the server must send HRR for P-256.
  const shareData = Buffer.concat([Buffer.from([0, 101, 0, 24, 0, 97]), Buffer.alloc(97)]);
  const share = ext(51, shareData);
  const sigs = ext(13, Buffer.from([0, 4, 4, 3, 8, 7]));
  const sniName = Buffer.from("localhost", "ascii");
  const sniEntry = Buffer.concat([Buffer.from([0]), Buffer.from([(sniName.length >> 8) & 0xff, sniName.length & 0xff]), sniName]);
  const sni = ext(0, Buffer.concat([Buffer.from([(sniEntry.length >> 8) & 0xff, sniEntry.length & 0xff]), sniEntry]));
  const proto = Buffer.from("http/1.1", "ascii");
  const alpn = ext(16, Buffer.concat([Buffer.from([0, proto.length + 1, proto.length]), proto]));
  const exts = Buffer.concat([sni, groups, sigs, alpn, versions, share]);
  const body = Buffer.concat([
    Buffer.from([3, 3]), rand, Buffer.from([32]), sid,
    Buffer.from([0, 2, 0x13, 0x01]), Buffer.from([1, 0]),
    Buffer.from([(exts.length >> 8) & 0xff, exts.length & 0xff]), exts,
  ]);
  const msg = Buffer.concat([Buffer.from([1, (body.length >> 16) & 0xff, (body.length >> 8) & 0xff, body.length & 0xff]), body]);
  const rec = Buffer.concat([Buffer.from([22, 3, 3, (msg.length >> 8) & 0xff, msg.length & 0xff]), msg]);
  return { rec, sessionId: sid };
}

async function main() {
  // Wasm build must be refused with a clear E0401 naming the native-only call.
  let wasmMessage = "";
  try {
    buildWasm(
      "tls_server_wasm_check.vel",
      'import std::http as http\nfn handle(req: http::Request) -> http::Response {\n    let headers: Map<String, String> = Map::new()\n    return http::Response { status: 200, headers: headers, body: "no" }\n}\nfn main() {\n    let s = http::https_server("127.0.0.1", 8443, "cert.pem", "key.pem")\n    s.route("GET", "/", handle)\n    let r = s.serve()\n    print("unreachable")\n}\n',
    );
  } catch (e) {
    wasmMessage = String(e && e.message ? e.message : e);
  }
  check(wasmMessage.includes("E0401"), `Wasm build of HTTPS server gives E0401 (got: ${wasmMessage.slice(0, 160)})`);
  check(/native/i.test(wasmMessage), "Wasm E0401 says the native target is needed");

  // Certificates from the new `velith cert` tool.
  const p256Dir = path.join(dir, "cert-p256");
  const edDir = path.join(dir, "cert-ed25519");
  const rsaDir = path.join(dir, "cert-rsa");
  const otherDir = path.join(dir, "cert-other");
  const expiredDir = path.join(dir, "cert-expired");
  run("mkdir", ["-p", p256Dir, edDir, rsaDir, otherDir, expiredDir]);
  const p256 = makeCert("p256", p256Dir);
  const ed = makeCert("ed25519", edDir);
  const rsa = makeCert("rsa", rsaDir);
  const other = makeCert("p256", otherDir);
  const expired = makeExpiredCert(expiredDir);
  const p256Pem = readFileSync(p256.certPath);
  const edPem = readFileSync(ed.certPath);
  const rsaPem = readFileSync(rsa.certPath);
  check(rsa.stdout.includes("key type: rsa"), "velith cert --type rsa reports key type rsa");
  checkEqual(statSync(rsa.keyPath).mode & 0o777, 0o600, "velith cert writes the RSA private key with mode 600");
  const rsaX509 = new crypto.X509Certificate(rsaPem);
  check(rsaX509.verify(rsaX509.publicKey), "RSA certificate verifies with its own RSA public key");
  check(rsaX509.checkPrivateKey(crypto.createPrivateKey(readFileSync(rsa.keyPath))), "RSA certificate matches its private key");
  checkEqual(crypto.createPrivateKey(readFileSync(rsa.keyPath)).asymmetricKeyType, "rsa", "RSA certificate key is RSA");
  check(p256.stdout.includes("leaf SHA-256 fingerprint:"), "velith cert prints the leaf SHA-256 fingerprint");
  checkEqual(statSync(p256.keyPath).mode & 0o777, 0o600, "velith cert writes the private key with mode 600");
  checkEqual(statSync(ed.keyPath).mode & 0o777, 0o600, "velith cert writes the Ed25519 private key with mode 600");
  const x509 = new crypto.X509Certificate(p256Pem);
  checkEqual(x509.ca, false, "velith cert certificate has CA:FALSE");
  check(/DNS:localhost/.test(x509.subjectAltName || ""), "velith cert SAN includes localhost");
  check(/IP Address:127\.0\.0\.1/.test(x509.subjectAltName || ""), "velith cert SAN includes 127.0.0.1");
  check(x509.verify(x509.publicKey), "velith cert certificate verifies with its own public key");
  check(p256.stdout.includes("SANs: localhost, 127.0.0.1, ::1, dev.local"), "velith cert includes --host values in SANs");

  // Build the Velith server and probe binaries once.
  const serverExe = path.join(dir, process.platform === "win32" ? "https_srv.exe" : "https_srv");
  writeFileSync(path.join(dir, "https_srv.vel"), serverSource);
  buildNative("https_srv.vel", serverSource, serverExe);
  const probeExe = path.join(dir, process.platform === "win32" ? "tls_probe.exe" : "tls_probe");
  writeFileSync(path.join(dir, "tls_probe.vel"), probeSource);
  buildNative("tls_probe.vel", probeSource, probeExe);
  const plainExe = path.join(dir, process.platform === "win32" ? "plain_srv.exe" : "plain_srv");
  writeFileSync(path.join(dir, "plain_srv.vel"), plainSource);
  buildNative("plain_srv.vel", plainSource, plainExe);

  // P-256 certificate, ALPN, SNI and 200 response over TLS.
  {
    const srv = await startServerFromExe(serverExe, p256);
    const st = await httpsRequest({ port: srv.port, ca: p256Pem, alpn: ["http/1.1"], servername: "localhost" });
    const http = parseHttpResponse(st.data);
    checkEqual(st.protocol, "TLSv1.3", "P-256: TLS 1.3 negotiated");
    checkEqual(st.alpnProtocol, "http/1.1", "P-256: ALPN selects http/1.1");
    checkEqual(st.authorized, true, "P-256: Node trusts the generated cert");
    checkEqual(st.peer && st.peer.subject && st.peer.subject.CN, "localhost", "P-256: leaf subject CN=localhost");
    check(http !== null && http.status === 200, "P-256: 200 status over TLS");
    check(http !== null && http.body === "hello over velith https\n", "P-256: response body over TLS");
    stopProc(srv.proc.child);
  }

  // Ed25519 certificate, no ALPN offered is fine, SNI and 200 response.
  {
    const srv = await startServerFromExe(serverExe, ed);
    const st = await httpsRequest({ port: srv.port, ca: edPem, servername: "localhost" });
    const http = parseHttpResponse(st.data);
    checkEqual(st.protocol, "TLSv1.3", "Ed25519: TLS 1.3 negotiated");
    checkEqual(st.authorized, true, "Ed25519: Node trusts the generated Ed25519 cert");
    check(st.alpnProtocol === false || st.alpnProtocol === null || st.alpnProtocol === undefined, "Ed25519: no ALPN extension accepted");
    check(http !== null && http.status === 200 && http.body === "hello over velith https\n", "Ed25519: 200 response over TLS");
    stopProc(srv.proc.child);
  }

  // RSA 2048 certificate: Node TLS 1.3 client trusts it and accepts RSA-PSS CertificateVerify.
  {
    const srv = await startServerFromExe(serverExe, rsa);
    const st = await httpsRequest({ port: srv.port, ca: rsaPem, alpn: ["http/1.1"], servername: "localhost" });
    const http = parseHttpResponse(st.data);
    checkEqual(st.protocol, "TLSv1.3", "RSA: TLS 1.3 negotiated");
    checkEqual(st.alpnProtocol, "http/1.1", "RSA: ALPN selects http/1.1");
    checkEqual(st.authorized, true, "RSA: Node trusts the generated RSA certificate");
    check(st.peer && st.peer.subject && st.peer.subject.CN === "localhost", "RSA: leaf subject CN=localhost");
    check(http !== null && http.status === 200 && http.body === "hello over velith https\n", "RSA: 200 response over TLS");
    stopProc(srv.proc.child);
  }
  {
    const probePort = await freePort();
    const probe = startBuiltServer(probeExe, { PORT: String(probePort), CERT: rsa.certPath, KEY: rsa.keyPath });
    await waitForOutput(probe, "probe listening");
    const st = await openTls({ port: probePort, ca: rsaPem, alpn: ["http/1.1"], servername: "localhost" });
    st.socket.write("hi");
    await waitClosed(st);
    await waitExit(probe);
    const out = probe.output();
    check(out.includes("probe_sig=2052"), `RSA probe: RSA-PSS SHA-256 CertificateVerify scheme (output: ${out.trim()})`);
  }

  // SNI and ALPN observed on the server side via a direct std/tls_server probe.
  {
    const probePort = await freePort();
    const probe = startBuiltServer(probeExe, { PORT: String(probePort), CERT: p256.certPath, KEY: p256.keyPath });
    await waitForOutput(probe, "probe listening");
    const st = await openTls({ port: probePort, ca: p256Pem, alpn: ["http/1.1"], servername: "localhost" });
    st.socket.write("hi");
    await waitClosed(st);
    await waitExit(probe);
    const out = probe.output();
    check(out.includes("probe_server_name=localhost"), `SNI: server saw host_name localhost (output: ${out.trim()})`);
    check(out.includes("probe_alpn=http/1.1"), "SNI probe: server selected ALPN http/1.1");
    check(out.includes("probe_group=29"), "SNI probe: X25519 group selected");
    check(out.includes("probe_sig=1027"), "SNI probe: P-256 CertificateVerify scheme");
  }
  {
    // No ALPN, no SNI (connect by IP literal): both are optional and allowed.
    const probePort = await freePort();
    const probe = startBuiltServer(probeExe, { PORT: String(probePort), CERT: ed.certPath, KEY: ed.keyPath });
    await waitForOutput(probe, "probe listening");
    // tls.connect with host 127.0.0.1 and no servername sends no SNI.
    const socket = tls.connect({ host: "127.0.0.1", port: probePort, ca: edPem, rejectUnauthorized: true });
    const st = trackSocket(socket);
    const secure = await waitSecureOrError(socket, st);
    check(secure.ok, `No ALPN/No SNI: handshake succeeds (${secure.error ? secure.error.message : "ok"})`);
    socket.write("hi");
    await new Promise((r) => setTimeout(r, 200));
    socket.destroy();
    await waitExit(probe);
    const out = probe.output();
    check(out.includes("probe_alpn=\n"), "No ALPN: server reports empty ALPN");
    check(out.includes("probe_server_name=\n"), "No SNI: server reports empty server_name");
    check(out.includes("probe_sig=2055"), "Ed25519 probe: Ed25519 CertificateVerify scheme");
  }

  // Big response body and big request body over TLS.
  {
    const srv = await startServerFromExe(serverExe, p256);
    const st = await httpsRequest({ port: srv.port, ca: p256Pem, alpn: ["http/1.1"] }, "GET", "/big");
    const http = parseHttpResponse(st.data);
    const expectedBig = "0123456789abcdef0123456789abcdef\n".repeat(4096);
    check(http !== null && http.status === 200, "Big body: 200 status");
    check(http !== null && http.body.length === expectedBig.length && http.body === expectedBig, "Big body: full 131072-byte response received");
    const reqBody = "A".repeat(40000);
    const st2 = await httpsRequest({ port: srv.port, ca: p256Pem, alpn: ["http/1.1"] }, "POST", "/echo", reqBody);
    const http2 = parseHttpResponse(st2.data);
    check(http2 !== null && http2.status === 200 && http2.body === reqBody, "Big body: 40000-byte request echoed over TLS");
    stopProc(srv.proc.child);
  }

  // Client KeyUpdate: craft an encrypted KeyUpdate with Node's keylog secret,
  // then send the HTTP request under the rotated client keys. The 200 response
  // also proves Node accepted the server's KeyUpdate (server rotated its send
  // keys right after sending it).
  {
    const srv = await startServerFromExe(serverExe, p256);
    const st = await openTls({ port: srv.port, ca: p256Pem, alpn: ["http/1.1"], raw: true });
    const secret = await waitForClientSecret(st);
    // Let Node flush its client Finished and the server finish reading it
    // before we inject raw records after secureConnect.
    await new Promise((r) => setTimeout(r, 150));
    check(secret !== null, "KeyUpdate: Node keylog exposed CLIENT_TRAFFIC_SECRET_0");
    if (secret) {
      const ku = encryptTls13Record(secret, 0, 22, Buffer.from([24, 0, 0, 1, 1]));
      const next = hkdfExpandLabel(secret, "traffic upd", 32);
      const req = encryptTls13Record(next, 0, 23, Buffer.from("GET /hello HTTP/1.1\r\nhost: localhost\r\nconnection: close\r\n\r\n"));
      st.raw.write(Buffer.concat([ku, req]));
      await waitClosed(st);
      const http = parseHttpResponse(st.data);
      check(http !== null && http.status === 200 && http.body === "hello over velith https\n", "KeyUpdate: server accepted client KeyUpdate and sent its own; request under rotated keys got 200");
    }
    stopProc(srv.proc.child);
  }

  // Forced failure: client does not trust the certificate.
  {
    const srv = await startServerFromExe(serverExe, p256);
    await expectTlsFailure("Untrusted cert", { port: srv.port, ca: undefined }, /self-signed|unable to verify|self signed/i);
    await expectTlsFailure("Different CA", { port: srv.port, ca: readFileSync(other.certPath) }, /self-signed|unable to verify|self signed/i);
    stopProc(srv.proc.child);
  }

  // Forced failure: wrong hostname.
  {
    const srv = await startServerFromExe(serverExe, p256);
    await expectTlsFailure("Wrong hostname", { port: srv.port, ca: p256Pem, servername: "wrong.example" }, /altname|hostname|does not match|ERR_TLS_CERT_ALTNAME_INVALID/i);
    stopProc(srv.proc.child);
  }

  // Forced failure: expired certificate.
  {
    const srv = await startServerFromExe(serverExe, expired);
    await expectTlsFailure("Expired cert", { port: srv.port, ca: readFileSync(expired.certPath) }, /expired|CERT_HAS_EXPIRED/i);
    stopProc(srv.proc.child);
  }

  // Forced failure: ALPN offered without http/1.1 is refused.
  {
    const srv = await startServerFromExe(serverExe, p256);
    await expectTlsFailure("Unsupported ALPN h2", { port: srv.port, ca: p256Pem, alpn: ["h2"] }, /no_application_protocol|alert|ECONNRESET|socket hang up|closed|disconnected/i);
    stopProc(srv.proc.child);
  }

  // Forced failure: tampered client Finished through a TCP proxy. Node may
  // emit secureConnect as soon as it sends Finished, so the proof is that the
  // server rejects the bad Finished and no request/response succeeds over the
  // tampered connection.
  {
    const srv = await startServerFromExe(serverExe, p256);
    const proxy = await startTamperProxy(srv.port);
    let tamperedFailed = false;
    let tamperedData = "";
    try {
      const st = await openTls({ port: proxy.port, ca: p256Pem, alpn: ["http/1.1"] });
      st.socket.write("GET /hello HTTP/1.1\r\nhost: localhost\r\nconnection: close\r\n\r\n");
      await waitClosed(st);
      tamperedData = st.data.toString();
      tamperedFailed = st.data.length === 0;
    } catch {
      // Rejected during the handshake is also a refusal.
      tamperedFailed = true;
    }
    check(proxy.wasTampered(), "Tampered Finished: proxy actually flipped the Finished record");
    check(tamperedFailed, `Tampered Finished: server rejected the bad MAC and sent no HTTP response (got ${JSON.stringify(tamperedData.slice(0, 80))})`);
    check(!tamperedData.includes("HTTP/1.1 200"), "Tampered Finished: no 200 response over the tampered connection");
    proxy.server.close();
    // The server still answers a valid connection after rejecting the bad one.
    const st = await httpsRequest({ port: srv.port, ca: p256Pem, alpn: ["http/1.1"] });
    const http = parseHttpResponse(st.data);
    check(http !== null && http.status === 200, "Tampered Finished: server stays up and answers the next valid client");
    stopProc(srv.proc.child);
  }

  // Forced failure: renegotiation attempt (post-handshake ClientHello) is refused.
  {
    const srv = await startServerFromExe(serverExe, p256);
    const st = await openTls({ port: srv.port, ca: p256Pem, alpn: ["http/1.1"], raw: true });
    const secret = await waitForClientSecret(st);
    await new Promise((r) => setTimeout(r, 150));
    check(secret !== null, "Renegotiation: Node keylog exposed CLIENT_TRAFFIC_SECRET_0");
    if (secret) {
      // Handshake type 1 (ClientHello) with an empty body; the server refuses
      // renegotiation before it parses the body.
      st.raw.write(encryptTls13Record(secret, 0, 22, Buffer.from([1, 0, 0, 0])));
      await waitClosed(st);
      check(st.data.length === 0, "Renegotiation: server sent no HTTP response to the renegotiation attempt");
      check(!st.data.toString().includes("HTTP/1.1 200"), "Renegotiation: no 200 response was produced");
    }
    stopProc(srv.proc.child);
  }

  // Forced failure: key/cert mismatch and bad startup files.
  {
    const port = await freePort();
    const proc = startBuiltServer(serverExe, { PORT: String(port), CERT: p256.certPath, KEY: other.keyPath });
    await waitExit(proc);
    check(/does not match the certificate public key/i.test(proc.output()), `Key/cert mismatch (same type): clear startup error (got: ${proc.output().trim()})`);
    check(!proc.output().includes("https server listening"), "Key/cert mismatch: server never opens the listener");
  }
  {
    const port = await freePort();
    const proc = startBuiltServer(serverExe, { PORT: String(port), CERT: p256.certPath, KEY: ed.keyPath });
    await waitExit(proc);
    check(/does not match/i.test(proc.output()), `Key/cert mismatch (different type): clear startup error (got: ${proc.output().trim()})`);
    check(!proc.output().includes("https server listening"), "Key/cert mismatch (different type): server never opens the listener");
  }
  {
    const port = await freePort();
    const proc = startBuiltServer(serverExe, { PORT: String(port), CERT: path.join(dir, "missing.pem"), KEY: p256.keyPath });
    await waitExit(proc);
    check(/could not read certificate file/i.test(proc.output()), "Missing cert: clear startup error");
  }
  {
    const badKey = path.join(dir, "bad.key");
    writeFileSync(badKey, "not a private key\n");
    const port = await freePort();
    const proc = startBuiltServer(serverExe, { PORT: String(port), CERT: p256.certPath, KEY: badKey });
    await waitExit(proc);
    check(/invalid private key/i.test(proc.output()), `Bad key: clear startup error (got: ${proc.output().trim()})`);
  }

  // HelloRetryRequest: offer supported_groups P-256/P-384 with only a P-384
  // key_share, so the server must ask for P-256 in a HelloRetryRequest.
  {
    const srv = await startServerFromExe(serverExe, p256);
    const { rec, sessionId } = buildRawClientHello();
    const reply = await new Promise((resolve, reject) => {
      const sock = net.connect({ host: "127.0.0.1", port: srv.port }, () => sock.write(rec));
      let buf = Buffer.alloc(0);
      const timer = setTimeout(() => { sock.destroy(); reject(new Error("timeout waiting for HelloRetryRequest")); }, 5000);
      sock.on("data", (d) => {
        buf = Buffer.concat([buf, d]);
        if (buf.length >= 5) {
          const len = buf.readUInt16BE(3);
          if (buf.length >= 5 + len) {
            clearTimeout(timer);
            sock.destroy();
            resolve(buf.subarray(0, 5 + len));
          }
        }
      });
      sock.on("error", (e) => { clearTimeout(timer); reject(e); });
    });
    checkEqual(reply[0], 22, "HRR: reply is a plaintext handshake record");
    checkEqual(reply.readUInt16BE(1), 0x0303, "HRR: record legacy version 0x0303");
    const hs = reply.subarray(5);
    checkEqual(hs[0], 2, "HRR: handshake type ServerHello");
    const bodyStart = 4;
    const random = hs.subarray(bodyStart + 2, bodyStart + 34);
    const hrrRandom = Buffer.from("cf21ad74e59a6111be1d8c021e65b891c2a211167abb8c5e079e09e2c8a8339c", "hex");
    check(random.equals(hrrRandom), "HRR: magic HelloRetryRequest random");
    const sidLen = hs[bodyStart + 34];
    const sid = hs.subarray(bodyStart + 35, bodyStart + 35 + sidLen);
    check(sidLen === 32 && sid.equals(sessionId), "HRR: session id echoed");
    const csPos = bodyStart + 35 + sidLen;
    checkEqual(hs.readUInt16BE(csPos), 0x1301, "HRR: cipher suite 0x1301");
    checkEqual(hs[csPos + 2], 0, "HRR: compression null");
    const extLen = hs.readUInt16BE(csPos + 3);
    const exts = hs.subarray(csPos + 5, csPos + 5 + extLen);
    let p = 0;
    let sawVersions = false;
    let selectedGroup = -1;
    while (p + 4 <= exts.length) {
      const type = exts.readUInt16BE(p);
      const len = exts.readUInt16BE(p + 2);
      const data = exts.subarray(p + 4, p + 4 + len);
      if (type === 43 && len === 2) sawVersions = data.readUInt16BE(0) === 0x0304;
      if (type === 51 && len === 2) selectedGroup = data.readUInt16BE(0);
      p += 4 + len;
    }
    check(sawVersions, "HRR: supported_versions selects TLS 1.3");
    checkEqual(selectedGroup, 23, "HRR: key_share asks for P-256 (secp256r1)");
    stopProc(srv.proc.child);
  }

  // Plain HTTP server still works unchanged alongside the new HTTPS server.
  {
    const port = await freePort();
    const proc = startBuiltServer(plainExe, { PORT: String(port) });
    await waitForOutput(proc, "http server listening");
    const raw = await new Promise((resolve, reject) => {
      const sock = net.connect({ host: "127.0.0.1", port }, () => {
        sock.write("GET /hello HTTP/1.1\r\nhost: localhost\r\nconnection: close\r\n\r\n");
      });
      let data = "";
      sock.on("data", (d) => (data += d.toString()));
      sock.on("end", () => resolve(data));
      sock.on("error", reject);
    });
    check(raw.includes("HTTP/1.1 200 OK") && raw.includes("plain http still works"), "Plain HTTP server still answers unchanged");
    stopProc(proc.child);
  }
}

try {
  await main();
} catch (e) {
  failures.push("uncaught error: " + (e && e.stack ? e.stack : String(e)));
} finally {
  for (const p of allProcs) stopProc(p);
  try { rmSync(dir, { recursive: true, force: true }); } catch { /* windows locks */ }
}

if (failures.length > 0) {
  console.error(`tls_server interop tests failed: ${failures.length} problems, ${checks} checks, ${skipped} skipped`);
  for (const f of failures.slice(0, 30)) console.error("  - " + f);
  process.exit(1);
}
if (checks !== EXPECTED_SUITE_CHECKS["httpsserver"]) { console.error(`httpsserver: check count ${checks} does not match scripts/doc_counts.mjs=${EXPECTED_SUITE_CHECKS["httpsserver"]}`); process.exit(1); }
console.log(`tls_server interop tests passed: ${checks} checks, ${skipped} skipped (P-256, Ed25519, RSA, ALPN, SNI, 200, KeyUpdate, big body, HRR, plain HTTP, forced failures)`);
