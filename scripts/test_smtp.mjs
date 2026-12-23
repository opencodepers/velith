#!/usr/bin/env node
// std/smtp tests (v0.50). Offline: a local Node SMTP server with test certs.
//   1. STARTTLS delivery (EHLO twice, AUTH PLAIN, multiline replies, dot-stuffing)
//   2. Implicit TLS delivery
//   3. Plain refused without allow_insecure; plain with allow_insecure works
//   4. Wrong trust / wrong hostname -> typed tls error; closed port -> connect
//   5. AUTH reject -> auth 535 not transient; AUTH LOGIN fallback
//   6. RCPT 550 -> recipient; RCPT 451 -> transient true
//   7. Header injection refused before any SMTP session
//   8. File transport writes the message and never touches the network
//   9. Timeout -> timeout transient true; chmod_file 0600; Wasm E0401
// Run from the repository root: node scripts/test_smtp.mjs

import { spawn, spawnSync } from "node:child_process";
import net from "node:net";
import tls from "node:tls";
import path from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync, statSync } from "node:fs";
import { tmpdir } from "node:os";
import assert from "node:assert/strict";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const cli = path.join(root, "compiler", "src", "cli.ts");

let checks = 0;
function check(cond, label) {
  checks++;
  assert.ok(cond, label);
}

function freePort() {
  return new Promise((resolve, reject) => {
    const srv = net.createServer();
    srv.once("error", reject);
    srv.listen(0, "127.0.0.1", () => {
      const port = srv.address().port;
      srv.close(() => resolve(port));
    });
  });
}

function run(command, args, options = {}) {
  const r = spawnSync(command, args, { encoding: "utf8", ...options });
  if (r.error) throw r.error;
  if (r.status !== 0) throw new Error(`${command} ${args.join(" ")} failed: ${r.stderr || r.stdout}`);
  return r;
}

function generateCerts(dir) {
  const certDir = path.join(dir, "certs");
  run("mkdir", ["-p", certDir]);
  const extRoot = path.join(certDir, "ext-root.cnf");
  const extLeaf = path.join(certDir, "ext-leaf.cnf");
  const extOther = path.join(certDir, "ext-other.cnf");
  writeFileSync(extRoot, "basicConstraints=critical,CA:TRUE\nkeyUsage=critical,keyCertSign,cRLSign\nsubjectKeyIdentifier=hash\n");
  writeFileSync(extLeaf, "basicConstraints=critical,CA:FALSE\nkeyUsage=critical,digitalSignature\nextendedKeyUsage=serverAuth\nsubjectAltName=DNS:localhost,IP:127.0.0.1\nauthorityKeyIdentifier=keyid,issuer\nsubjectKeyIdentifier=hash\n");
  writeFileSync(extOther, "basicConstraints=critical,CA:FALSE\nkeyUsage=critical,digitalSignature\nextendedKeyUsage=serverAuth\nsubjectAltName=DNS:other.example\nauthorityKeyIdentifier=keyid,issuer\nsubjectKeyIdentifier=hash\n");
  const o = { cwd: certDir };
  run("openssl", ["req", "-x509", "-newkey", "rsa:2048", "-nodes", "-keyout", "root.key", "-out", "root.pem", "-days", "365", "-subj", "/CN=Velith SMTP Test Root", "-addext", "basicConstraints=critical,CA:TRUE", "-addext", "keyUsage=critical,keyCertSign,cRLSign"], o);
  run("openssl", ["req", "-x509", "-newkey", "rsa:2048", "-nodes", "-keyout", "other.key", "-out", "other.pem", "-days", "365", "-subj", "/CN=Other Unrelated Root", "-addext", "basicConstraints=critical,CA:TRUE", "-addext", "keyUsage=critical,keyCertSign,cRLSign"], o);
  run("openssl", ["req", "-newkey", "rsa:2048", "-nodes", "-keyout", "leaf.key", "-out", "leaf.csr", "-subj", "/CN=localhost"], o);
  run("openssl", ["x509", "-req", "-in", "leaf.csr", "-CA", "root.pem", "-CAkey", "root.key", "-CAcreateserial", "-out", "leaf.pem", "-days", "365", "-extfile", extLeaf], o);
  return {
    root: path.join(certDir, "root.pem"),
    otherRoot: path.join(certDir, "other.pem"),
    leaf: path.join(certDir, "leaf.pem"),
    key: path.join(certDir, "leaf.key"),
  };
}

class SmtpTestServer {
  constructor(opts) {
    this.opts = opts;
    this.connections = 0;
    this.sessions = [];
    this.sockets = new Set();
    this.server = null;
    this.port = 0;
  }

  async start() {
    const { cert, key } = this.opts;
    const secureContext = tls.createSecureContext({ cert, key, minVersion: "TLSv1.3", maxVersion: "TLSv1.3", ALPNProtocols: ["http/1.1"] });
    this.secureContext = secureContext;
    if (this.opts.implicit) {
      this.server = tls.createServer({ cert, key, minVersion: "TLSv1.3", maxVersion: "TLSv1.3", ALPNProtocols: ["http/1.1"] }, (socket) => {
        this.track(socket);
        this.attach(socket, true);
      });
    } else {
      this.server = net.createServer((socket) => {
        this.track(socket);
        this.attach(socket, false);
      });
    }
    await new Promise((resolve) => this.server.listen(0, "127.0.0.1", resolve));
    this.port = this.server.address().port;
    return this;
  }

  track(socket) {
    this.sockets.add(socket);
    socket.on("close", () => this.sockets.delete(socket));
    socket.on("error", () => {});
  }

  attach(socket, secure, session) {
    let sock = socket;
    const s = session || {
      commands: [],
      dataRaw: "",
      dataUnstuffed: "",
      authUser: "",
      secure: false,
      authenticated: false,
    };
    if (!session) this.sessions.push(s);
    s.secure = secure;
    let buf = "";
    let mode = "cmd";
    let dataLines = [];
    let authStep = 0;
    let authUser = "";
    const opts = this.opts;

    const write = (text) => {
      try {
        sock.write(text);
      } catch {}
    };
    const line = (text) => write(text + "\r\n");

    const handleAuthResult = (user, pass) => {
      s.authUser = user;
      if (opts.users && Object.prototype.hasOwnProperty.call(opts.users, user) && opts.users[user] === pass) {
        s.authenticated = true;
        line("235 2.7.0 Authentication successful");
      } else {
        line("535 5.7.8 Authentication credentials invalid");
      }
    };

    const onLine = (text) => {
      if (mode === "data") {
        if (text === ".") {
          s.dataRaw = dataLines.join("\r\n") + "\r\n";
          const unstuffed = dataLines.map((l) => (l.startsWith("..") ? l.slice(1) : l));
          s.dataUnstuffed = unstuffed.join("\r\n") + "\r\n";
          s.dataLines = dataLines.slice();
          mode = "cmd";
          dataLines = [];
          line("250 2.0.0 Message accepted for delivery");
        } else {
          dataLines.push(text);
        }
        return;
      }
      if (authStep === 1) {
        authUser = Buffer.from(text, "base64").toString("utf8");
        authStep = 2;
        line("334 UGFzc3dvcmQ6");
        return;
      }
      if (authStep === 2) {
        authStep = 0;
        const pass = Buffer.from(text, "base64").toString("utf8");
        handleAuthResult(authUser, pass);
        return;
      }
      s.commands.push(text);
      const upper = text.toUpperCase();
      if (upper.startsWith("EHLO ")) {
        write("250-smtp.test.local\r\n");
        if (opts.startTls && !s.secure) write("250-STARTTLS\r\n");
        const modes = opts.authModes || [];
        if (modes.length > 0) write("250-AUTH " + modes.join(" ") + "\r\n");
        line("250 SIZE 10485760");
        return;
      }
      if (upper === "STARTTLS") {
        if (!opts.startTls || s.secure) {
          line("454 4.7.0 TLS not available");
          return;
        }
        line("220 2.0.0 Ready to start TLS");
        const plain = sock;
        plain.removeListener("data", onData);
        plain.removeAllListeners("data");
        const tlsSock = new tls.TLSSocket(plain, {
          isServer: true,
          secureContext: this.secureContext,
          ALPNProtocols: ["http/1.1"],
          minVersion: "TLSv1.3",
          maxVersion: "TLSv1.3",
        });
        this.track(tlsSock);
        tlsSock.on("error", () => {});
        sock = tlsSock;
        this.attach(tlsSock, true, s);
        return;
      }
      if (upper.startsWith("AUTH ")) {
        const rest = text.slice(5).trim();
        const parts = rest.split(/\s+/);
        const mech = (parts[0] || "").toUpperCase();
        const modes = opts.authModes || [];
        if (!modes.includes(mech)) {
          line("504 5.5.4 Unrecognized authentication type");
          return;
        }
        if (mech === "PLAIN") {
          const payload = parts[1] || "";
          if (!payload) {
            authStep = 3;
            line("334 ");
            return;
          }
          const decoded = Buffer.from(payload, "base64").toString("utf8");
          const bits = decoded.split("\0");
          handleAuthResult(bits[1] || "", bits[2] || "");
          return;
        }
        if (mech === "LOGIN") {
          authStep = 1;
          line("334 VXNlcm5hbWU6");
          return;
        }
        line("504 5.5.4 Unsupported AUTH");
        return;
      }
      if (upper.startsWith("MAIL FROM:")) {
        if (opts.requireAuth && !s.authenticated) {
          line("530 5.7.0 Authentication required");
          return;
        }
        line("250 2.1.0 Originator OK");
        return;
      }
      if (upper.startsWith("RCPT TO:")) {
        const m = text.match(/RCPT TO:<([^>]*)>/i);
        const addr = m ? m[1].toLowerCase() : "";
        if ((opts.rejectRcpt || []).includes(addr)) {
          line("550 5.1.1 No such recipient");
          return;
        }
        if ((opts.tempRcpt || []).includes(addr)) {
          line("451 4.2.1 Temporary local problem, try again");
          return;
        }
        line("250 2.1.5 Recipient OK");
        return;
      }
      if (upper === "DATA") {
        mode = "data";
        dataLines = [];
        line("354 End data with <CR><LF>.<CR><LF>");
        return;
      }
      if (upper === "QUIT") {
        line("221 2.0.0 Bye");
        sock.end();
        return;
      }
      if (upper === "RSET" || upper === "NOOP") {
        line("250 2.0.0 OK");
        return;
      }
      line("502 5.5.2 Command not implemented");
    };

    const onData = (chunk) => {
      buf += chunk.toString("latin1");
      while (true) {
        const idx = buf.indexOf("\r\n");
        if (idx < 0) break;
        const text = buf.slice(0, idx);
        buf = buf.slice(idx + 2);
        onLine(text);
      }
    };
    sock.on("data", onData);
    if (!s.greeted) {
      s.greeted = true;
      line("220 smtp.test.local ESMTP Velith test server");
    }
  }

  async stop() {
    for (const sock of this.sockets) {
      try {
        sock.destroy();
      } catch {}
    }
    if (this.server) {
      await new Promise((resolve) => {
        const timer = setTimeout(resolve, 500);
        this.server.close(() => {
          clearTimeout(timer);
          resolve();
        });
      });
    }
  }
}

function parseProbe(text) {
  const map = {};
  for (const line of text.split(/\r?\n/)) {
    const eq = line.indexOf("=");
    if (eq > 0) map[line.slice(0, eq)] = line.slice(eq + 1);
  }
  return map;
}

function runProbe(exe, args, timeoutMs = 20000) {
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
    child.on("close", (status) => {
      clearTimeout(timer);
      resolve({ status, stdout, stderr, map: parseProbe(stdout), killed });
    });
  });
}

function probeSource() {
  return `import std::smtp as smtp
import std::io as io
import std::crypto as c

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

fn bool_or(text: String) -> Bool {
    return text == "true" || text == "1"
}

fn print_err(e: smtp::SmtpError) {
    print("ERR")
    print("KIND=" + e.kind)
    print("CODE=" + from_int(e.code))
    print("TRANSIENT=" + (if e.transient { "true" } else { "false" }))
    print("MESSAGE=" + e.message)
}

fn build_message(kind: String) -> smtp::SmtpMessage {
    if kind == "subject" {
        return smtp::SmtpMessage { from: "a@example.com", to: "b@example.com", subject: "Hi\\r\\nBcc: evil@example.com", text: "body", message_id: "", date: "" }
    }
    if kind == "from" {
        return smtp::SmtpMessage { from: "a@example.com\\r\\nBcc: evil@example.com", to: "b@example.com", subject: "Hi", text: "body", message_id: "", date: "" }
    }
    if kind == "to" {
        return smtp::SmtpMessage { from: "a@example.com", to: "b@example.com\\nX-Evil: yes", subject: "Hi", text: "body", message_id: "", date: "" }
    }
    if kind == "date" {
        return smtp::SmtpMessage { from: "a@example.com", to: "b@example.com", subject: "Hi", text: "body", message_id: "", date: "Tue, 22 Dec 2026 00:00:00 +0000\\r\\nBcc: evil@example.com" }
    }
    if kind == "message_id" {
        return smtp::SmtpMessage { from: "a@example.com", to: "b@example.com", subject: "Hi", text: "body", message_id: "<x@example.com>\\r\\nBcc: evil@example.com", date: "" }
    }
    return smtp::SmtpMessage { from: "a@example.com", to: "b@example.com", subject: "Hello from Velith", text: "line one\\nline two\\n.dot line\\n", message_id: "", date: "" }
}

fn main() {
    let args = io::args
    let mode = arg_or(args, 0, "build")
    if mode == "build" {
        let kind = arg_or(args, 1, "ok")
        let msg = build_message(kind)
        let built = smtp::smtp_build_message(msg)
        if built.is_err() {
            print_err(match built { Result::Ok(_) => smtp::SmtpError { kind: "", code: 0, transient: false, message: "" }, Result::Err(e) => e })
            return
        }
        print("OK")
        print("MESSAGE_B64=" + c::base64_encode(c::bytes_from_string(built.unwrap())))
        return
    }
    if mode == "chmod" {
        let path = arg_or(args, 1, "")
        let r = io::chmod_file(path, 384)
        if r.is_err() {
            print("ERR")
            print("KIND=io")
            print("MESSAGE=" + match r { Result::Ok(_) => "", Result::Err(e) => e })
            return
        }
        print("OK")
        return
    }
    if mode == "file" {
        let path = arg_or(args, 1, "")
        let msg = smtp::SmtpMessage { from: "a@example.com", to: "b@example.com", subject: "File transport", text: "hello\\n.dot line\\n", message_id: "<file@example.com>", date: "Tue, 22 Dec 2026 00:00:00 +0000" }
        let cfg = smtp::SmtpConfig { transport: "file", host: "", port: 0, security: "implicit", username: "", password: "", from: "a@example.com", server_name: "", trust_path: "", timeout_ms: 1000, allow_insecure: false, file_path: path }
        let r = smtp::smtp_send(cfg, msg)
        if r.is_err() {
            print_err(match r { Result::Ok(_) => smtp::SmtpError { kind: "", code: 0, transient: false, message: "" }, Result::Err(e) => e })
            return
        }
        let res = r.unwrap()
        print("OK")
        print("TRANSPORT=" + res.transport)
        print("REPLY=" + res.reply)
        print("MESSAGE_B64=" + c::base64_encode(c::bytes_from_string(res.message)))
        return
    }
    // send host port security user pass trust server_name timeout allow_insecure from to subject bodyfile
    let host = arg_or(args, 1, "127.0.0.1")
    let port = parse_or(arg_or(args, 2, "25"), 25)
    let security = arg_or(args, 3, "starttls")
    let user = arg_or(args, 4, "")
    let pass = arg_or(args, 5, "")
    let trust = arg_or(args, 6, "")
    let server_name = arg_or(args, 7, "")
    let timeout_ms = parse_or(arg_or(args, 8, "5000"), 5000)
    let allow_insecure = bool_or(arg_or(args, 9, "false"))
    let from = arg_or(args, 10, "a@example.com")
    let to = arg_or(args, 11, "b@example.com")
    let subject = arg_or(args, 12, "Hello from Velith")
    let bodyfile = arg_or(args, 13, "")
    var text = "line one\\nline two\\n.dot line\\n"
    if len(bodyfile) > 0 {
        let read = io::read_file(bodyfile)
        if read.is_err() {
            print("ERR")
            print("KIND=io")
            print("MESSAGE=" + match read { Result::Ok(_) => "", Result::Err(e) => e })
            return
        }
        text = read.unwrap()
    }
    let msg = smtp::SmtpMessage { from: from, to: to, subject: subject, text: text, message_id: "", date: "" }
    let cfg = smtp::SmtpConfig { transport: "smtp", host: host, port: port, security: security, username: user, password: pass, from: from, server_name: server_name, trust_path: trust, timeout_ms: timeout_ms, allow_insecure: allow_insecure, file_path: "" }
    let r = smtp::smtp_send(cfg, msg)
    if r.is_err() {
        print_err(match r { Result::Ok(_) => smtp::SmtpError { kind: "", code: 0, transient: false, message: "" }, Result::Err(e) => e })
        return
    }
    let res = r.unwrap()
    print("OK")
    print("TRANSPORT=" + res.transport)
    print("REPLY=" + res.reply)
    print("ACCEPTED=" + res.accepted[0])
    print("MESSAGE_B64=" + c::base64_encode(c::bytes_from_string(res.message)))
}
`;
}

function decodeB64(s) {
  return s ? Buffer.from(s, "base64").toString("utf8") : "";
}

function sendArgs(port, opts) {
  return [
    "send",
    "127.0.0.1",
    String(port),
    opts.security || "starttls",
    opts.user === undefined ? "smtpuser" : opts.user,
    opts.pass === undefined ? "smtpsecret" : opts.pass,
    opts.trust || "",
    opts.serverName || "localhost",
    String(opts.timeout || 5000),
    opts.allowInsecure ? "true" : "false",
    opts.from || "a@example.com",
    opts.to || "b@example.com",
    opts.subject || "Hello from Velith",
    opts.bodyfile || "",
  ];
}

const dir = mkdtempSync(path.join(tmpdir(), "velith-smtp-"));
const exe = path.join(dir, "smtp-probe");
const servers = [];
try {
  const certs = generateCerts(dir);
  const cert = readFileSync(certs.leaf);
  const key = readFileSync(certs.key);
  const probeVel = path.join(dir, "smtp_probe.vel");
  writeFileSync(probeVel, probeSource(), "utf8");
  const build = spawnSync(process.execPath, [cli, "build", probeVel, "-o", exe], { cwd: root, encoding: "utf8" });
  check(build.status === 0 && existsSync(exe), "smtp probe compiles: " + (build.stderr || build.stdout || ""));

  const starttls = new SmtpTestServer({
    cert,
    key,
    startTls: true,
    authModes: ["PLAIN", "LOGIN"],
    users: { smtpuser: "smtpsecret" },
    requireAuth: true,
    rejectRcpt: ["bad@example.com"],
    tempRcpt: ["temp@example.com"],
  });
  await starttls.start();
  servers.push(starttls);
  const implicit = new SmtpTestServer({
    cert,
    key,
    implicit: true,
    authModes: ["PLAIN"],
    users: { smtpuser: "smtpsecret" },
    requireAuth: true,
  });
  await implicit.start();
  servers.push(implicit);
  const plain = new SmtpTestServer({
    cert,
    key,
    startTls: false,
    authModes: ["PLAIN"],
    users: { smtpuser: "smtpsecret" },
    requireAuth: true,
  });
  await plain.start();
  servers.push(plain);
  const login = new SmtpTestServer({
    cert,
    key,
    startTls: true,
    authModes: ["LOGIN"],
    users: { smtpuser: "smtpsecret" },
    requireAuth: true,
  });
  await login.start();
  servers.push(login);

  // 1. STARTTLS delivery.
  let r = await runProbe(exe, sendArgs(starttls.port, { trust: certs.root }));
  check(r.status === 0 && r.map.KIND === undefined, "STARTTLS delivery succeeds: " + r.stdout + r.stderr);
  check(r.map.TRANSPORT === "smtp" && r.map.ACCEPTED === "b@example.com", "STARTTLS returns smtp transport and accepted recipient");
  let sess = starttls.sessions[starttls.sessions.length - 1];
  check(sess.commands.filter((c) => c.startsWith("EHLO ")).length === 2, "STARTTLS sends EHLO before and after the upgrade");
  check(sess.commands.includes("STARTTLS"), "STARTTLS command sent");
  check(sess.commands.some((c) => c.startsWith("AUTH PLAIN ")), "AUTH PLAIN sent");
  check(sess.secure === true, "session was encrypted after STARTTLS");
  check(sess.commands.some((c) => c.startsWith("MAIL FROM:<a@example.com>")), "MAIL FROM sent");
  check(sess.commands.some((c) => c.startsWith("RCPT TO:<b@example.com>")), "RCPT TO sent");
  check(sess.commands.includes("DATA") && sess.commands.includes("QUIT"), "DATA and QUIT sent");
  const received = sess.dataUnstuffed;
  for (const header of [
    "From: a@example.com\r\n",
    "To: b@example.com\r\n",
    "Subject: Hello from Velith\r\n",
    "Date: ",
    "Message-ID: <",
    "MIME-Version: 1.0\r\n",
    "Content-Type: text/plain; charset=utf-8\r\n",
    "Content-Transfer-Encoding: 8bit\r\n",
  ]) {
    check(received.includes(header), "received message has header " + header.trim());
  }
  check(/\r\nDate: [A-Z][a-z]{2}, \d{2} [A-Z][a-z]{2} \d{4} \d{2}:\d{2}:\d{2} \+0000\r\n/.test(received), "Date header is RFC 5322 UTC");
  check(received.includes("line one\r\nline two\r\n.dot line\r\n"), "body normalized to CRLF and dot line unstuffed to .dot line");
  check(sess.dataRaw.includes("\r\n..dot line\r\n"), "wire DATA dot-stuffs a leading dot");
  check(!/[^\r]\n/.test(sess.dataRaw) && !/\r(?!\n)/.test(sess.dataRaw), "wire DATA uses CRLF only");
  check(!r.stdout.includes("smtpsecret") && !r.stdout.includes(Buffer.from("\0smtpuser\0smtpsecret").toString("base64")), "probe output and transcript do not leak AUTH secrets");

  // 2. Implicit TLS.
  r = await runProbe(exe, sendArgs(implicit.port, { security: "implicit", trust: certs.root }));
  check(r.map.KIND === undefined, "implicit TLS delivery succeeds: " + r.stdout);
  sess = implicit.sessions[implicit.sessions.length - 1];
  check(sess.secure === true && sess.commands.filter((c) => c.startsWith("EHLO ")).length === 1, "implicit TLS does one EHLO on TLS");
  check(!sess.commands.includes("STARTTLS"), "implicit TLS does not send STARTTLS");

  // 3. Plain refused without allow_insecure; plain with allow_insecure works.
  const beforePlain = plain.sessions.length;
  r = await runProbe(exe, sendArgs(plain.port, { security: "plain", trust: certs.root, allowInsecure: false }));
  check(r.map.KIND === "insecure" && r.map.TRANSIENT === "false", "plaintext SMTP refused with typed insecure error");
  check(plain.sessions.length === beforePlain, "refused plaintext makes no connection");
  r = await runProbe(exe, sendArgs(plain.port, { security: "plain", trust: certs.root, allowInsecure: true }));
  check(r.map.KIND === undefined, "plain with allow_insecure delivers: " + r.stdout);
  check(plain.sessions.length === beforePlain + 1, "allow_insecure plain opens one session");

  // 4. Trust / hostname / connect errors.
  r = await runProbe(exe, sendArgs(starttls.port, { trust: certs.otherRoot }));
  check(r.map.KIND === "tls" && r.map.TRANSIENT === "false", "wrong trust store gives typed tls error: " + r.stdout);
  r = await runProbe(exe, sendArgs(starttls.port, { trust: certs.root, serverName: "wrong.example" }));
  check(r.map.KIND === "tls" && r.map.TRANSIENT === "false", "wrong server name gives typed tls error");
  const closedPort = await freePort();
  r = await runProbe(exe, sendArgs(closedPort, { trust: certs.root }));
  check(r.map.KIND === "connect", "closed port gives typed connect error: " + r.stdout);

  // 5. AUTH reject and AUTH LOGIN fallback.
  r = await runProbe(exe, sendArgs(starttls.port, { trust: certs.root, pass: "wrong-password" }));
  check(r.map.KIND === "auth" && r.map.CODE === "535" && r.map.TRANSIENT === "false", "AUTH reject gives auth 535 not transient");
  check(!r.stdout.includes("wrong-password") && !r.stdout.includes(Buffer.from("\0smtpuser\0wrong-password").toString("base64")), "AUTH reject does not leak the password");
  r = await runProbe(exe, sendArgs(login.port, { trust: certs.root }));
  check(r.map.KIND === undefined, "AUTH LOGIN fallback delivers: " + r.stdout);
  sess = login.sessions[login.sessions.length - 1];
  check(sess.commands.includes("AUTH LOGIN"), "AUTH LOGIN command sent when only LOGIN is advertised");
  check(!r.stdout.includes(Buffer.from("smtpuser").toString("base64")) && !r.stdout.includes(Buffer.from("smtpsecret").toString("base64")), "AUTH LOGIN transcript redacts payloads");

  // 6. Recipient permanent vs transient.
  r = await runProbe(exe, sendArgs(starttls.port, { trust: certs.root, to: "bad@example.com" }));
  check(r.map.KIND === "recipient" && r.map.CODE === "550" && r.map.TRANSIENT === "false", "RCPT 550 gives recipient error, not transient");
  r = await runProbe(exe, sendArgs(starttls.port, { trust: certs.root, to: "temp@example.com" }));
  check(r.map.KIND === "transient" && r.map.CODE === "451" && r.map.TRANSIENT === "true", "RCPT 451 gives transient error, transient=true");

  // 7. Header injection refused before any session starts.
  const beforeInject = starttls.sessions.length;
  for (const kind of ["subject", "from", "to", "date", "message_id"]) {
    r = await runProbe(exe, ["build", kind]);
    check(r.map.KIND === "header" && /header injection refused/.test(r.map.MESSAGE || ""), `header injection in ${kind} is refused`);
  }
  r = await runProbe(exe, sendArgs(starttls.port, { trust: certs.root, subject: "Hi\r\nBcc: evil@example.com" }));
  check(r.map.KIND === "header", "smtp_send refuses injected subject before connecting");
  check(starttls.sessions.length === beforeInject, "refused header injection starts no SMTP session");

  // 8. File transport.
  const mailFile = path.join(dir, "mail.out");
  r = await runProbe(exe, ["file", mailFile]);
  check(r.map.KIND === undefined && r.map.TRANSPORT === "file" && r.map.REPLY === "file", "file transport succeeds");
  const saved = readFileSync(mailFile, "utf8");
  check(saved.includes("--- velith smtp file message ---\n"), "file transport uses a clear message separator");
  check(saved.includes("Subject: File transport\r\n") && saved.includes("hello\r\n.dot line\r\n"), "file transport writes the built CRLF message");
  check(decodeB64(r.map.MESSAGE_B64) === saved.slice(saved.indexOf("--- velith smtp file message ---\n") + "--- velith smtp file message ---\n".length, saved.lastIndexOf("\n")), "file result message matches the written message");
  const beforeFile = starttls.sessions.length;
  r = await runProbe(exe, ["file", mailFile]);
  check(r.map.KIND === undefined && starttls.sessions.length === beforeFile, "file transport uses no network");

  // 9. Timeout, chmod_file, Wasm E0401.
  const stallSockets = new Set();
  const stall = net.createServer((socket) => {
    stallSockets.add(socket);
    socket.on("error", () => {});
  });
  await new Promise((resolve) => stall.listen(0, "127.0.0.1", resolve));
  const stallPort = stall.address().port;
  r = await runProbe(exe, sendArgs(stallPort, { trust: certs.root, timeout: 250 }));
  check(r.map.KIND === "timeout" && r.map.TRANSIENT === "true", "stalled greeting gives timeout transient=true: " + r.stdout);
  for (const socket of stallSockets) socket.destroy();
  await new Promise((resolve) => stall.close(resolve));

  const chmodFile = path.join(dir, "key.bin");
  writeFileSync(chmodFile, "secret", { mode: 0o644 });
  r = await runProbe(exe, ["chmod", chmodFile]);
  check(r.map.KIND === undefined, "io::chmod_file succeeds: " + r.stdout);
  check((statSync(chmodFile).mode & 0o777) === 0o600, "io::chmod_file sets mode 0600");

  const wasmVel = path.join(dir, "smtp_wasm.vel");
  const wasmOut = path.join(dir, "smtp_wasm.wasm");
  writeFileSync(
    wasmVel,
    'import std::smtp as smtp\nfn main() {\n    let c = smtp::smtp_config_default("127.0.0.1", 2525, "starttls", "u", "p", "a@example.com")\n    let m = smtp::SmtpMessage { from: "a@example.com", to: "b@example.com", subject: "s", text: "t", message_id: "", date: "" }\n    let r = smtp::smtp_send(c, m)\n    print(match r { Result::Ok(_) => "ok", Result::Err(e) => e.kind })\n}\n',
    "utf8",
  );
  const wasmBuild = spawnSync(process.execPath, [cli, "build", "--target", "wasm", wasmVel, "-o", wasmOut], { cwd: root, encoding: "utf8" });
  const wasmText = (wasmBuild.stderr || "") + (wasmBuild.stdout || "");
  check(wasmBuild.status !== 0 && /E0401/.test(wasmText), "Wasm build of smtp_send fails with E0401: " + wasmText.slice(0, 300));
  check(/works only in native builds/.test(wasmText), "Wasm E0401 says the module needs the native target");

  console.log(
    `smtp: ${checks} checks; STARTTLS, implicit TLS, auth, dot-stuffing, header injection, typed transient/permanent errors and file transport verified`,
  );
} finally {
  for (const server of servers) await server.stop();
  rmSync(dir, { recursive: true, force: true });
}
