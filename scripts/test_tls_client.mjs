#!/usr/bin/env node
import { EXPECTED_SUITE_CHECKS } from "./doc_counts.mjs";
// Real TLS 1.3 client interop test (v0.40). Native only.
// Starts real Node tls.createServer instances (TLS 1.3 only, ALPN http/1.1)
// with fresh OpenSSL-generated RSA, ECDSA P-256 and Ed25519 certificate chains,
// runs a compiled Velith std/tls_client program against them, checks the HTTP
// response, and checks failure cases: empty trust store, wrong hostname,
// expired certificate, TLS 1.2-only server (no downgrade), close mid-handshake,
// plaintext alert, tampered encrypted Certificate record in flight, and an
// HelloRetryRequest for P-256 (secp256r1) success, unsupported HelloRetryRequest
// group (P-384) and KeyUpdate send/receive plus automatic rekey.
// Run from the compiler folder: npm run test:tlsclient
// or from the repository root: node scripts/test_tls_client.mjs
// Wasm-only runs skip cleanly; the script also checks that building
// std/tls_client for Wasm gives a clear native-only E0401 error.

import tls from "node:tls";
import net from "node:net";
import { spawn, spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";
import { buildNative, buildWasm } from "../compiler/src/driver.ts";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

if (process.env.VELITH_TARGET === "wasm" || process.env.VELITH_WASM_ONLY === "1" || process.argv.includes("--wasm-only")) {
  console.log("tls_client interop tests skipped: native sockets are required (Wasm gives E0401)");
  process.exit(0);
}

let checks = 0;
const failures = [];
function check(cond, label) {
  checks++;
  if (!cond) failures.push(label);
}
function checkEqual(actual, expected, label) {
  checks++;
  if (actual !== expected) failures.push(`${label}: expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`);
}

const TEST_TIME = Math.floor(Date.now() / 1000) + 60;
const EXPIRED_TIME = 4102444800; // 2100-01-01T00:00:00Z, after the generated certs
const MARKER = "velith tls 1.3 interop ok";

const dir = mkdtempSync(path.join(tmpdir(), "velith-tlsclient-"));
const certDir = path.join(dir, "certs");

function run(command, args, options = {}) {
  const r = spawnSync(command, args, { encoding: "utf8", ...options });
  if (r.error) throw r.error;
  if (r.status !== 0) throw new Error(`${command} ${args.join(" ")} failed: ${r.stderr || r.stdout}`);
  return r;
}

function generateCerts() {
  run("mkdir", ["-p", certDir]);
  const extRoot = path.join(certDir, "ext-root.cnf");
  const extInter = path.join(certDir, "ext-inter.cnf");
  const extLeaf = path.join(certDir, "ext-leaf.cnf");
  writeFileSync(extRoot, "basicConstraints=critical,CA:TRUE\nkeyUsage=critical,keyCertSign,cRLSign\nsubjectKeyIdentifier=hash\n");
  writeFileSync(extInter, "basicConstraints=critical,CA:TRUE,pathlen:0\nkeyUsage=critical,keyCertSign,cRLSign\nsubjectKeyIdentifier=hash\nauthorityKeyIdentifier=keyid,issuer\n");
  writeFileSync(extLeaf, "basicConstraints=critical,CA:FALSE\nkeyUsage=critical,digitalSignature\nextendedKeyUsage=serverAuth\nsubjectAltName=DNS:localhost,IP:127.0.0.1\nauthorityKeyIdentifier=keyid,issuer\nsubjectKeyIdentifier=hash\n");
  const o = { cwd: certDir };
  run("openssl", ["req", "-x509", "-newkey", "rsa:2048", "-nodes", "-keyout", "root.key", "-out", "root.pem", "-days", "3650", "-subj", "/CN=Velith Interop Root", "-addext", "basicConstraints=critical,CA:TRUE", "-addext", "keyUsage=critical,keyCertSign,cRLSign"], o);
  run("openssl", ["req", "-newkey", "rsa:2048", "-nodes", "-keyout", "inter.key", "-out", "inter.csr", "-subj", "/CN=Velith Interop Intermediate"], o);
  run("openssl", ["x509", "-req", "-in", "inter.csr", "-CA", "root.pem", "-CAkey", "root.key", "-CAcreateserial", "-out", "inter.pem", "-days", "3650", "-extfile", extInter], o);
  for (const [mode, keygen, csrExtra] of [
    ["rsa", ["req", "-newkey", "rsa:2048", "-nodes", "-keyout", "leaf-rsa.key", "-out", "leaf-rsa.csr", "-subj", "/CN=localhost"], []],
    ["ec", ["ecparam", "-name", "prime256v1", "-genkey", "-noout", "-out", "leaf-ec.key"], ["req", "-new", "-key", "leaf-ec.key", "-out", "leaf-ec.csr", "-subj", "/CN=localhost"]],
    ["ed", ["genpkey", "-algorithm", "ED25519", "-out", "leaf-ed.key"], ["req", "-new", "-key", "leaf-ed.key", "-out", "leaf-ed.csr", "-subj", "/CN=localhost"]],
  ]) {
    run("openssl", keygen, o);
    if (csrExtra.length) run("openssl", csrExtra, o);
    run("openssl", ["x509", "-req", "-in", `leaf-${mode}.csr`, "-CA", "inter.pem", "-CAkey", "inter.key", "-CAcreateserial", "-out", `leaf-${mode}.pem`, "-days", "365", "-extfile", extLeaf], o);
    writeFileSync(path.join(certDir, `chain-${mode}.pem`), readFileSync(path.join(certDir, `leaf-${mode}.pem`), "utf8") + readFileSync(path.join(certDir, "inter.pem"), "utf8"));
  }
}

const clientSource = `import std::io as io
import std::tls_client as tc
import std::crypto as c

fn bytes_text(xs: List<Int>) -> String {
    var out = ""
    var i = 0
    while i < len(xs) {
        out = out + from_codepoint(xs[i] % 256)
        i = i + 1
    }
    return out
}

fn arg_or(args: List<String>, index: Int, fallback: String) -> String {
    if index < len(args) {
        return args[index]
    }
    return fallback
}

fn parse_or(text: String, fallback: Int) -> Int {
    let r = parse_int(text)
    if r.is_ok() {
        return r.unwrap()
    }
    return fallback
}

fn main() {
    let args = io::args
    let port = parse_or(arg_or(args, 0, "0"), 0)
    let server_name = arg_or(args, 1, "localhost")
    let trust_path = arg_or(args, 2, "")
    let unix_time = parse_or(arg_or(args, 3, "1798761600"), 1798761600)
    let trust_der_hex = arg_or(args, 4, "")
    let op = arg_or(args, 5, "default")
    var trust = ""
    var trust_der: List<Int> = []
    if len(trust_der_hex) > 0 {
        let decoded = c::hex_decode(trust_der_hex)
        if decoded.is_err() {
            print("ERR=tls_client: bad DER trust hex")
            return
        }
        trust_der = decoded.unwrap()
    } else if len(trust_path) > 0 {
        let read = io::read_file(trust_path)
        if read.is_err() {
            print("ERR=tls_client: cannot read trust store: " + match read { Result::Ok(_) => "", Result::Err(e) => e })
            return
        }
        trust = read.unwrap()
    }
    let opts = tc::tls_client_options("127.0.0.1", port, server_name, trust, trust_der, unix_time, 0, 8000)
    let conn_res = tc::tls_client_connect(opts)
    if conn_res.is_err() {
        print("ERR=" + match conn_res { Result::Ok(_) => "", Result::Err(e) => e })
        return
    }
    let conn = conn_res.unwrap()
    print("suite=0x" + c::hex_encode([conn.cipher_suite / 256, conn.cipher_suite % 256]))
    print("group=0x" + c::hex_encode([conn.group / 256, conn.group % 256]))
    print("sig=" + tc::tls_client_scheme_name(conn.sig_scheme) + " 0x" + c::hex_encode([conn.sig_scheme / 256, conn.sig_scheme % 256]))
    print("subject=" + conn.cert_subject)
    print("issuer=" + conn.cert_issuer)
    print("alpn=" + conn.alpn)
    print("handshake_complete=" + to_string(conn.handshake_complete))
    print("chain_length=" + from_int(conn.chain_length))
    print("cert_sha256=" + conn.cert_sha256)
    print("spki_sha256=" + conn.spki_sha256)
    if op == "keyupdate" {
        let ku_res = tc::tls_client_key_update(conn, true)
        if ku_res.is_err() {
            print("ERR=" + match ku_res { Result::Ok(_) => "", Result::Err(e) => e })
            let closed = tc::tls_client_close(conn)
            return
        }
    }
    var request = "GET / HTTP/1.1\\r\\nHost: " + server_name + "\\r\\nConnection: close\\r\\n\\r\\n"
    if op == "rekey" {
        let limit_res = tc::tls_client_set_rekey_limit(conn, 2)
        if limit_res.is_err() {
            print("ERR=" + match limit_res { Result::Ok(_) => "", Result::Err(e) => e })
            let closed = tc::tls_client_close(conn)
            return
        }
        var pad = ""
        var pi = 0
        while pi < 40000 {
            pad = pad + "A"
            pi = pi + 1
        }
        request = "GET / HTTP/1.1\\r\\nHost: " + server_name + "\\r\\nX-Pad: " + pad + "\\r\\nConnection: close\\r\\n\\r\\n"
    }
    let sent_res = tc::tls_client_send_text(conn, request)
    if sent_res.is_err() {
        print("ERR=" + match sent_res { Result::Ok(_) => "", Result::Err(e) => e })
        let closed = tc::tls_client_close(conn)
        return
    }
    let resp_res = tc::tls_client_read_to_close(conn)
    if resp_res.is_err() {
        print("ERR=" + match resp_res { Result::Ok(_) => "", Result::Err(e) => e })
        let closed = tc::tls_client_close(conn)
        return
    }
    let resp = resp_res.unwrap()
    print("bytes_sent=" + from_int(sent_res.unwrap()))
    print("bytes_received=" + from_int(len(resp)))
    print("peer_closed=" + to_string(tc::tls_client_peer_closed(conn)))
    print("records_sent=" + from_int(tc::tls_client_records_sent(conn)))
    print("records_received=" + from_int(tc::tls_client_records_received(conn)))
    print("response=" + trim(replace(bytes_text(resp), "\\r\\n", " | ")))
    print("key_updates_sent=" + from_int(tc::tls_client_key_updates_sent(conn)))
    print("key_updates_received=" + from_int(tc::tls_client_key_updates_received(conn)))
    print("rekey_limit=" + from_int(tc::tls_client_rekey_limit(conn)))
    let close_res = tc::tls_client_close(conn)
    if close_res.is_err() {
        print("ERR=" + match close_res { Result::Ok(_) => "", Result::Err(e) => e })
        return
    }
    print("close=ok")
}
`;

function parsePairs(stdout) {
  const map = new Map();
  for (const line of stdout.split("\n")) {
    if (!line) continue;
    const i = line.indexOf("=");
    if (i < 0) continue;
    map.set(line.slice(0, i), line.slice(i + 1));
  }
  return map;
}

function runClient(exe, args, timeoutMs = 15000) {
  return new Promise((resolve) => {
    const child = spawn(exe, args, { stdio: ["ignore", "pipe", "pipe"] });
    let stdout = "";
    let stderr = "";
    let killed = false;
    const timer = setTimeout(() => {
      killed = true;
      child.kill("SIGKILL");
    }, timeoutMs);
    child.stdout.on("data", (d) => (stdout += d.toString()));
    child.stderr.on("data", (d) => (stderr += d.toString()));
    child.on("error", (e) => {
      clearTimeout(timer);
      resolve({ status: -1, stdout, stderr: String(e), map: parsePairs(stdout), killed });
    });
    child.on("close", (status) => {
      clearTimeout(timer);
      resolve({ status, stdout, stderr, map: parsePairs(stdout), killed });
    });
  });
}

async function closeServer(server, sockets) {
  for (const s of sockets) {
    try {
      s.destroy();
    } catch {}
  }
  await new Promise((resolve) => {
    const timer = setTimeout(resolve, 1000);
    try {
      server.close(() => {
        clearTimeout(timer);
        resolve();
      });
    } catch {
      clearTimeout(timer);
      resolve();
    }
  });
}

async function startTlsServer({ mode, minVersion = "TLSv1.3", maxVersion = "TLSv1.3", response = true, ecdhCurve = undefined }) {
  const cert = readFileSync(path.join(certDir, `chain-${mode}.pem`));
  const key = readFileSync(path.join(certDir, `leaf-${mode}.key`));
  const serverOptions = { cert, key, minVersion, maxVersion, ALPNProtocols: ["http/1.1"] };
  if (ecdhCurve) serverOptions.ecdhCurve = ecdhCurve;
  const sockets = new Set();
  const sessions = [];
  const errors = [];
  const server = tls.createServer(serverOptions, (socket) => {
    sockets.add(socket);
    const session = {
      protocol: typeof socket.getProtocol === "function" ? socket.getProtocol() : "",
      cipher: typeof socket.getCipher === "function" ? socket.getCipher()?.name ?? "" : "",
      alpn: socket.alpnProtocol ?? "",
      servername: socket.servername ?? "",
      request: "",
      responded: false,
    };
    sessions.push(session);
    socket.on("close", () => sockets.delete(socket));
    socket.on("error", () => {});
    socket.on("data", (chunk) => {
      session.request += chunk.toString("utf8");
      if (response && !session.responded && session.request.includes("\r\n\r\n")) {
        session.responded = true;
        const body = MARKER + "\n";
        socket.write(
          "HTTP/1.1 200 OK\r\nContent-Type: text/plain\r\nContent-Length: " +
            Buffer.byteLength(body) +
            "\r\nConnection: close\r\n\r\n" +
            body,
        );
        socket.end();
      }
    });
  });
  server.on("tlsClientError", (e) => errors.push(e.message));
  await new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(0, "127.0.0.1", resolve);
  });
  return {
    port: server.address().port,
    sessions,
    errors,
    sockets,
    close: () => closeServer(server, sockets),
  };
}

async function startRawServer(handler) {
  const sockets = new Set();
  const server = net.createServer((socket) => {
    sockets.add(socket);
    socket.on("close", () => sockets.delete(socket));
    socket.on("error", () => {});
    handler(socket);
  });
  await new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(0, "127.0.0.1", resolve);
  });
  return { port: server.address().port, close: () => closeServer(server, sockets) };
}

async function startTamperRelay(upstreamPort, encryptedRecordToTamper) {
  const sockets = new Set();
  let encryptedSeen = 0;
  let tampered = false;
  const server = net.createServer((client) => {
    sockets.add(client);
    const upstream = net.connect(upstreamPort, "127.0.0.1");
    sockets.add(upstream);
    const drop = () => {
      try {
        client.destroy();
      } catch {}
      try {
        upstream.destroy();
      } catch {}
    };
    client.on("error", drop);
    upstream.on("error", drop);
    client.on("close", () => {
      sockets.delete(client);
      try {
        upstream.destroy();
      } catch {}
    });
    upstream.on("close", () => {
      sockets.delete(upstream);
      try {
        client.destroy();
      } catch {}
    });
    client.on("data", (chunk) => {
      if (!upstream.destroyed) upstream.write(chunk);
    });
    let pending = Buffer.alloc(0);
    upstream.on("data", (chunk) => {
      pending = Buffer.concat([pending, chunk]);
      while (pending.length >= 5) {
        const len = pending.readUInt16BE(3);
        if (pending.length < 5 + len) break;
        let record = pending.subarray(0, 5 + len);
        pending = pending.subarray(5 + len);
        if (record[0] === 23) {
          encryptedSeen++;
          if (!tampered && encryptedSeen === encryptedRecordToTamper) {
            const copy = Buffer.from(record);
            copy[copy.length - 1] ^= 0x01;
            record = copy;
            tampered = true;
          }
        }
        if (!client.destroyed) client.write(record);
      }
    });
  });
  await new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(0, "127.0.0.1", resolve);
  });
  return { port: server.address().port, close: () => closeServer(server, sockets), wasTampered: () => tampered };
}

function buildClientHelloHrr(sessionId, group) {
  const random = Buffer.from("cf21ad74e59a6111be1d8c021e65b891c2a211167abb8c5e079e09e2c8a8339c", "hex");
  const extSupported = Buffer.from([0x00, 0x2b, 0x00, 0x02, 0x03, 0x04]);
  const extKeyShare = Buffer.from([0x00, 0x33, 0x00, 0x02, group >> 8, group & 0xff]);
  const exts = Buffer.concat([extSupported, extKeyShare]);
  const body = Buffer.concat([
    Buffer.from([0x03, 0x03]),
    random,
    Buffer.from([sessionId.length]),
    sessionId,
    Buffer.from([0x13, 0x01]),
    Buffer.from([0x00]),
    Buffer.from([exts.length >> 8, exts.length & 0xff]),
    exts,
  ]);
  const msg = Buffer.concat([Buffer.from([0x02, (body.length >> 16) & 0xff, (body.length >> 8) & 0xff, body.length & 0xff]), body]);
  const header = Buffer.from([0x16, 0x03, 0x03, msg.length >> 8, msg.length & 0xff]);
  return Buffer.concat([header, msg]);
}

function extractClientHelloSessionId(data) {
  // TLS record header 5, handshake header 4, legacy_version 2, random 32, then session id length byte.
  const sidLenPos = 5 + 4 + 2 + 32;
  if (data.length <= sidLenPos) return Buffer.alloc(0);
  const len = data[sidLenPos];
  if (data.length < sidLenPos + 1 + len || len > 32) return Buffer.alloc(0);
  return data.subarray(sidLenPos + 1, sidLenPos + 1 + len);
}

const transcript = [];
let exe = "";
let allServers = [];

async function main() {
  generateCerts();
  exe = path.join(dir, process.platform === "win32" ? "tlsclient.exe" : "tlsclient");
  buildNative("tls_client_interop.vel", clientSource, exe);
  const rootPemPath = path.join(certDir, "root.pem");
  const rootDerBase64 = readFileSync(path.join(certDir, "root.pem"), "utf8")
    .replace(/-----[^-]+-----/g, "")
    .replace(/\s+/g, "");
  const rootDer = Buffer.from(rootDerBase64, "base64");
  const rootDerHex = rootDer.toString("hex");

  // Wasm build must be refused with a clear E0401 error.
  let wasmMessage = "";
  try {
    buildWasm("tls_client_wasm_check.vel", 'import std::tls_client as tc\nfn main() {\n    let opts = tc::tls_client_options("127.0.0.1", 443, "localhost", "", [], 1798761600, 0, 1000)\n    let r = tc::tls_client_connect(opts)\n    print("unreachable")\n}\n');
  } catch (e) {
    wasmMessage = String(e && e.message ? e.message : e);
  }
  check(wasmMessage.includes("E0401"), "Wasm build of std/tls_client gives E0401");
  check(/native/i.test(wasmMessage) && /TLS networking/i.test(wasmMessage), "Wasm E0401 says TLS networking needs native");

  async function successCase(label, { mode, serverName, expectedSig, trustDer = false, expectSni = "", expectedGroup = "0x001d", op = "default", hrr = false }) {
    const srv = await startTlsServer({ mode, ecdhCurve: hrr ? "prime256v1" : undefined });
    allServers.push(srv);
    try {
      const args = trustDer
        ? [String(srv.port), serverName, "", String(TEST_TIME), rootDerHex, op]
        : [String(srv.port), serverName, rootPemPath, String(TEST_TIME), "", op];
      const r = await runClient(exe, args);
      checkEqual(r.status, 0, `${label}: client exit status`);
      check(r.stdout.includes("suite="), `${label}: client completed a session (stdout: ${r.stdout.trim()})`);
      checkEqual(r.map.get("suite"), "0x1301", `${label}: negotiated TLS_AES_128_GCM_SHA256`);
      checkEqual(r.map.get("group"), expectedGroup, `${label}: negotiated expected group`);
      checkEqual(r.map.get("sig"), expectedSig, `${label}: CertificateVerify scheme`);
      checkEqual(r.map.get("subject"), "CN=localhost", `${label}: server certificate subject`);
      checkEqual(r.map.get("issuer"), "CN=Velith Interop Intermediate", `${label}: server certificate issuer`);
      checkEqual(r.map.get("alpn"), "http/1.1", `${label}: ALPN http/1.1`);
      checkEqual(r.map.get("handshake_complete"), "true", `${label}: handshake marked complete`);
      checkEqual(r.map.get("peer_closed"), "true", `${label}: server close_notify received`);
      checkEqual(r.map.get("close"), "ok", `${label}: client close_notify sent`);
      checkEqual(r.map.get("chain_length"), "2", `${label}: chain length reported`);
      check(/^[0-9a-f]{64}$/.test(r.map.get("cert_sha256") ?? ""), `${label}: leaf certificate SHA-256 reported`);
      check(/^[0-9a-f]{64}$/.test(r.map.get("spki_sha256") ?? ""), `${label}: leaf SPKI SHA-256 reported`);
      if (op === "keyupdate") {
        check(Number(r.map.get("key_updates_sent") ?? 0) >= 1, `${label}: client sent a KeyUpdate`);
        check(Number(r.map.get("key_updates_received") ?? 0) >= 1, `${label}: client processed server KeyUpdate`);
      }
      if (op === "rekey") {
        check(Number(r.map.get("key_updates_sent") ?? 0) >= 2, `${label}: automatic rekey sent KeyUpdate before limit`);
        checkEqual(r.map.get("rekey_limit"), "2", `${label}: custom rekey limit reported`);
      }
      const response = r.map.get("response") ?? "";
      check(response.startsWith("HTTP/1.1 200 OK"), `${label}: HTTP status line in decrypted response`);
      check(response.includes(MARKER), `${label}: marker in decrypted response body`);
      const bytesSent = Number(r.map.get("bytes_sent") ?? 0);
      const bytesReceived = Number(r.map.get("bytes_received") ?? 0);
      const recordsSent = Number(r.map.get("records_sent") ?? 0);
      const recordsReceived = Number(r.map.get("records_received") ?? 0);
      check(bytesSent > 0 && bytesReceived > 0, `${label}: sent/received application bytes`);
      check(recordsSent >= 3, `${label}: client sent at least ClientHello, Finished and application records`);
      check(recordsReceived >= 7, `${label}: client received handshake and application records`);
      checkEqual(srv.sessions.length, 1, `${label}: one TLS session on the server`);
      if (srv.sessions.length > 0) {
        const s = srv.sessions[0];
        checkEqual(s.protocol, "TLSv1.3", `${label}: server saw TLS 1.3`);
        checkEqual(s.cipher, "TLS_AES_128_GCM_SHA256", `${label}: server cipher suite`);
        checkEqual(s.alpn, "http/1.1", `${label}: server ALPN`);
        check(s.request.includes("GET / HTTP/1.1"), `${label}: server received HTTP GET`);
        checkEqual(s.servername || "", expectSni, `${label}: SNI value`);
      }
      transcript.push({
        label,
        suite: r.map.get("suite"),
        group: r.map.get("group"),
        sig: r.map.get("sig"),
        subject: r.map.get("subject"),
        issuer: r.map.get("issuer"),
        alpn: r.map.get("alpn"),
        serverName,
        responseLine: response.split(" | ")[0],
        responseBody: MARKER,
        bytesSent,
        bytesReceived,
        recordsSent,
        recordsReceived,
        trustStore: trustDer ? "DER bytes" : "PEM bundle",
      });
    } finally {
      await srv.close();
    }
  }

  await successCase("rsa", { mode: "rsa", serverName: "localhost", expectedSig: "rsa_pss_rsae_sha256 0x0804", expectSni: "localhost" });
  await successCase("ecdsa", { mode: "ec", serverName: "localhost", expectedSig: "ecdsa_secp256r1_sha256 0x0403", expectSni: "localhost" });
  await successCase("ed25519", { mode: "ed", serverName: "localhost", expectedSig: "ed25519 0x0807", expectSni: "localhost" });
  await successCase("ipv4-san", { mode: "rsa", serverName: "127.0.0.1", expectedSig: "rsa_pss_rsae_sha256 0x0804", expectSni: "" });
  await successCase("der-trust", { mode: "ec", serverName: "localhost", expectedSig: "ecdsa_secp256r1_sha256 0x0403", trustDer: true, expectSni: "localhost" });
  check(rootDer.length > 300, "generated root DER bytes are non-trivial for the DER trust-store live test");

  async function failureCase(label, args, substrings, precheck) {
    const r = await runClient(exe, args);
    checkEqual(r.status, 0, `${label}: client exited 0 after reporting an error`);
    check(!r.stdout.includes("suite="), `${label}: client never completed a session (stdout: ${r.stdout.trim()})`);
    const msg = (r.map.get("ERR") ?? "").trim();
    check(msg.length > 0, `${label}: client returned a clear Err (stdout: ${r.stdout.trim()})`);
    for (const part of substrings) {
      check(msg.toLowerCase().includes(part.toLowerCase()), `${label}: error ${JSON.stringify(msg)} contains ${JSON.stringify(part)}`);
    }
    if (precheck) precheck(r, msg);
  }

  // 1. Empty trust store (untrusted root).
  {
    const srv = await startTlsServer({ mode: "rsa" });
    allServers.push(srv);
      await successCase("hrr-p256", { mode: "rsa", serverName: "localhost", expectedSig: "rsa_pss_rsae_sha256 0x0804", expectSni: "localhost", expectedGroup: "0x0017", hrr: true });
  await successCase("keyupdate", { mode: "rsa", serverName: "localhost", expectedSig: "rsa_pss_rsae_sha256 0x0804", expectSni: "localhost", op: "keyupdate" });
  await successCase("rekey", { mode: "rsa", serverName: "localhost", expectedSig: "rsa_pss_rsae_sha256 0x0804", expectSni: "localhost", op: "rekey" });
await failureCase("empty trust store", [String(srv.port), "localhost", "", String(TEST_TIME)], ["trust store is empty"]);
    checkEqual(srv.sessions.length, 0, "empty trust store: no TLS session completed");
    await srv.close();
  }
  // 2. Wrong hostname.
  {
    const srv = await startTlsServer({ mode: "rsa" });
    allServers.push(srv);
    await failureCase("wrong hostname", [String(srv.port), "wrong.example", rootPemPath, String(TEST_TIME)], ["does not match wrong.example"]);
    await srv.close();
  }
  // 3. Expired certificate via caller time far in the future.
  {
    const srv = await startTlsServer({ mode: "rsa" });
    allServers.push(srv);
    await failureCase("expired certificate", [String(srv.port), "localhost", rootPemPath, String(EXPIRED_TIME)], ["certificate expired"]);
    await srv.close();
  }
  // 4. TLS 1.2-only server: must be refused, never downgraded.
  {
    const srv = await startTlsServer({ mode: "rsa", minVersion: "TLSv1.2", maxVersion: "TLSv1.2" });
    allServers.push(srv);
    await failureCase("TLS 1.2-only server", [String(srv.port), "localhost", rootPemPath, String(TEST_TIME)], ["alert", "protocol_version"]);
    checkEqual(srv.sessions.length, 0, "TLS 1.2-only server: no session was accepted");
    await srv.close();
  }
  // 5. Server closes mid-handshake after receiving ClientHello.
  {
    const raw = await startRawServer((socket) => {
      socket.once("data", () => socket.end());
    });
    allServers.push(raw);
    await failureCase("close mid-handshake", [String(raw.port), "localhost", rootPemPath, String(TEST_TIME)], ["connection closed"]);
    await raw.close();
  }
  // 6. Server sends a plaintext fatal alert.
  {
    const raw = await startRawServer((socket) => {
      socket.once("data", () => {
        socket.write(Buffer.from([21, 3, 3, 0, 2, 2, 70]));
        socket.end();
      });
    });
    allServers.push(raw);
    await failureCase("plaintext alert", [String(raw.port), "localhost", rootPemPath, String(TEST_TIME)], ["alert", "protocol_version"]);
    await raw.close();
  }
  // 7. Tampered encrypted server Certificate record in flight (relay flips tag byte of record 2 type 23).
  {
    const srv = await startTlsServer({ mode: "rsa" });
    allServers.push(srv);
    const relay = await startTamperRelay(srv.port, 2);
    allServers.push(relay);
    await failureCase("tampered server Certificate record", [String(relay.port), "localhost", rootPemPath, String(TEST_TIME)], ["record authentication failed"]);
    check(relay.wasTampered(), "tampered server Certificate record: relay flipped bytes in flight");
    await relay.close();
    await srv.close();
  }
  // 8. HelloRetryRequest for an unsupported group (P-384) gives a clear Err.
  {
    const raw = await startRawServer((socket) => {
      let received = Buffer.alloc(0);
      let sent = false;
      socket.on("data", (chunk) => {
        received = Buffer.concat([received, chunk]);
        if (!sent && received.length > 5) {
          const len = received.readUInt16BE(3);
          if (received.length >= 5 + len) {
            sent = true;
            const sid = extractClientHelloSessionId(received);
            socket.write(buildClientHelloHrr(sid, 0x0018));
          }
        }
      });
    });
    allServers.push(raw);
    await failureCase("HelloRetryRequest unsupported group", [String(raw.port), "localhost", rootPemPath, String(TEST_TIME)], ["HelloRetryRequest", "unsupported group", "0x0018"]);
    await raw.close();
  }
  // 9. HelloRetryRequest for a group already offered in key_share (X25519) is refused.
  {
    const raw = await startRawServer((socket) => {
      let received = Buffer.alloc(0);
      let sent = false;
      socket.on("data", (chunk) => {
        received = Buffer.concat([received, chunk]);
        if (!sent && received.length > 5) {
          const len = received.readUInt16BE(3);
          if (received.length >= 5 + len) {
            sent = true;
            const sid = extractClientHelloSessionId(received);
            socket.write(buildClientHelloHrr(sid, 0x001d));
          }
        }
      });
    });
    allServers.push(raw);
    await failureCase("HelloRetryRequest already offered group", [String(raw.port), "localhost", rootPemPath, String(TEST_TIME)], ["HelloRetryRequest", "already offered", "0x001d"]);
    await raw.close();
  }
}

try {
  await main();
} catch (e) {
  failures.push(`fatal: ${e && e.stack ? e.stack : e}`);
} finally {
  for (const s of allServers) {
    try {
      await s.close();
    } catch {}
  }
  rmSync(dir, { recursive: true, force: true });
}

console.log("TLS client interop transcript samples:");
for (const t of transcript) {
  console.log(`  ${t.label}: suite=${t.suite} group=${t.group} sig=${t.sig} subject=${t.subject} issuer=${t.issuer} alpn=${t.alpn} server_name=${t.serverName} trust=${t.trustStore} response="${t.responseLine}" body="${t.responseBody}" records_sent=${t.recordsSent} records_received=${t.recordsReceived} bytes_sent=${t.bytesSent} bytes_received=${t.bytesReceived}`);
}
if (failures.length > 0) {
  console.error(`tls_client interop FAILED (${failures.length} problems, ${checks} checks):`);
  for (const f of failures) console.error("  - " + f);
  process.exit(1);
}
if (checks !== EXPECTED_SUITE_CHECKS["tlsclient"]) { console.error(`tlsclient: check count ${checks} does not match scripts/doc_counts.mjs=${EXPECTED_SUITE_CHECKS["tlsclient"]}`); process.exit(1); }
console.log(`tls_client interop tests passed: ${checks} checks (real Node TLS 1.3 servers: RSA-PSS, ECDSA P-256, Ed25519, IPv4 SAN, DER trust store; failures: empty trust, wrong host, expired, TLS 1.2 refused, close mid-handshake, alert, tampered Certificate record, HRR P-256 success, HRR unsupported and already-offered groups, KeyUpdate and auto rekey; Wasm E0401)`);
