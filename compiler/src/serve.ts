// `velith serve [dir]`: local static file server over HTTP or HTTPS (v0.43).
// Native only: the command runs on Node's native sockets and rejects --wasm
// with E0401. Directory listings are never generated. Path traversal is
// refused before the filesystem is touched, and symlinks that resolve outside
// the root are refused too.

import { createHash, X509Certificate } from "node:crypto";
import { existsSync, readFileSync, realpathSync, statSync } from "node:fs";
import { createServer as createHttpServer } from "node:http";
import type { IncomingMessage, ServerResponse } from "node:http";
import { createServer as createHttpsServer } from "node:https";
import { basename, extname, join, relative, resolve, sep } from "node:path";
import process from "node:process";
import { gzipSync } from "node:zlib";
import { err } from "./diagnostics.ts";
import { formatFingerprint, generateSelfSignedCert } from "./cert.ts";

export interface ServeOptions {
  dir: string;
  port: number;
  host: string;
  tls: boolean;
  certPath?: string;
  keyPath?: string;
  indexName: string;
  noIndex: boolean;
  gzip: boolean;
  logRequests: boolean;
  quiet: boolean;
  cors: boolean;
}

const MIME_TYPES: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".htm": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".mjs": "application/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".wasm": "application/wasm",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".ico": "image/x-icon",
  ".woff2": "font/woff2",
  ".txt": "text/plain; charset=utf-8",
  ".md": "text/markdown; charset=utf-8",
  ".pem": "application/x-pem-file",
};

const COMPRESSIBLE = new Set([
  "text/html; charset=utf-8",
  "text/css; charset=utf-8",
  "application/javascript; charset=utf-8",
  "application/json; charset=utf-8",
  "application/wasm",
  "image/svg+xml",
  "text/plain; charset=utf-8",
  "text/markdown; charset=utf-8",
  "application/x-pem-file",
]);

function contentTypeFor(filePath: string): string {
  const ext = extname(filePath).toLowerCase();
  return MIME_TYPES[ext] ?? "application/octet-stream";
}

function displayPath(p: string): string {
  const rel = relative(process.cwd(), p);
  if (rel === "" || (!rel.startsWith("..") && !rel.startsWith(sep))) return rel === "" ? "." : rel;
  return p;
}

function nowIso(): string {
  return new Date().toISOString();
}

function badPathReason(rawPath: string): string | null {
  if (!rawPath.startsWith("/")) return "request path must start with `/`";
  if (rawPath.includes("\\")) return "backslash is not allowed in a request path";
  if (rawPath.includes("\0")) return "NUL is not allowed in a request path";
  const lowerRaw = rawPath.toLowerCase();
  if (lowerRaw.includes("%00")) return "encoded NUL is not allowed in a request path";
  if (lowerRaw.includes("%2f") || lowerRaw.includes("%5c")) return "encoded slash is not allowed in a request path";
  if (/(\.|%2e){2}/i.test(rawPath)) return "`..` is not allowed in a request path";
  let decoded: string;
  try {
    decoded = decodeURIComponent(rawPath);
  } catch {
    return "request path is not valid percent-encoding";
  }
  if (decoded.includes("\0")) return "NUL is not allowed in a request path";
  if (decoded.includes("\\")) return "backslash is not allowed in a request path";
  if (decoded.includes("..")) return "`..` is not allowed in a request path";
  const segments = decoded.split("/");
  for (const segment of segments) {
    if (segment === ".." || segment === ".") return "`..` and `.` segments are not allowed in a request path";
  }
  return null;
}

function parseRange(header: string, size: number): { start: number; end: number } | "unsatisfiable" | null {
  const match = /^bytes=(\d*)-(\d*)$/.exec(header.trim());
  if (!match) return null;
  const startText = match[1] ?? "";
  const endText = match[2] ?? "";
  if (startText === "" && endText === "") return "unsatisfiable";
  if (startText === "") {
    const suffix = Number(endText);
    if (!Number.isFinite(suffix) || suffix <= 0 || size === 0) return "unsatisfiable";
    const start = Math.max(0, size - suffix);
    return { start, end: size - 1 };
  }
  const start = Number(startText);
  if (!Number.isFinite(start) || start >= size) return "unsatisfiable";
  let end = endText === "" ? size - 1 : Number(endText);
  if (!Number.isFinite(end) || end < start) return "unsatisfiable";
  if (end >= size) end = size - 1;
  return { start, end };
}

function etagFor(size: number, mtimeMs: number): string {
  return `"${size.toString(16)}-${Math.floor(mtimeMs).toString(16)}"`;
}

function fingerprintOfCert(certPath: string): string {
  const pem = readFileSync(certPath);
  const x509 = new X509Certificate(pem);
  const der = x509.raw;
  return formatFingerprint(createHash("sha256").update(der).digest("hex"));
}

function writeLine(text: string, quiet = false): void {
  if (!quiet) process.stdout.write(text + "\n");
}

export async function runServe(options: ServeOptions): Promise<number> {
  const root = resolve(options.dir);
  if (!existsSync(root) || !statSync(root).isDirectory()) {
    throw err("E0405", `serve: folder \`${options.dir}\` does not exist or is not a directory`, { file: "<cli>", line: 1, col: 1, offset: 0 }, 5, "pass a folder path, for example `velith serve .`");
  }
  const realRoot = realpathSync(root);
  if (!Number.isInteger(options.port) || options.port < 1 || options.port > 65535) {
    throw err("E0405", `serve: port must be an integer from 1 to 65535 (got \`${String(options.port)}\`)`, { file: "<cli>", line: 1, col: 1, offset: 0 }, 5, "for example `--port 8080`");
  }
  if (options.host.trim() === "") {
    throw err("E0405", "serve: host must not be empty", { file: "<cli>", line: 1, col: 1, offset: 0 }, 6, "for example `--host 127.0.0.1`");
  }
  const indexName = options.indexName.trim();
  if (indexName === "" || indexName.includes("/") || indexName.includes("\\") || indexName.includes("..")) {
    throw err("E0405", `serve: bad index file name \`${options.indexName}\``, { file: "<cli>", line: 1, col: 1, offset: 0 }, 5, "use a file name such as `index.html`");
  }
  let certPath: string | undefined = options.certPath !== undefined ? resolve(options.certPath) : undefined;
  let keyPath: string | undefined = options.keyPath !== undefined ? resolve(options.keyPath) : undefined;
  if ((certPath === undefined) !== (keyPath === undefined)) {
    throw err("E0405", "serve: `--cert` and `--key` must be given together", { file: "<cli>", line: 1, col: 1, offset: 0 }, 6, "pass both files, or omit both with `--tls` to generate a local certificate");
  }
  if (!options.tls && (certPath !== undefined || keyPath !== undefined)) {
    throw err("E0405", "serve: `--cert` and `--key` need `--tls`", { file: "<cli>", line: 1, col: 1, offset: 0 }, 6, "add `--tls` to serve over HTTPS");
  }
  let generated = false;
  let fingerprint: string | null = null;
  if (options.tls) {
    if (certPath === undefined || keyPath === undefined) {
      const velithDir = join(process.cwd(), ".velith");
      certPath = join(velithDir, "cert.pem");
      keyPath = join(velithDir, "key.pem");
      if (!(existsSync(certPath) && existsSync(keyPath))) {
        generateSelfSignedCert({ certPath, keyPath, keyType: "p256", hosts: [options.host], days: 30, force: true });
        generated = true;
      }
    }
    if (!existsSync(certPath) || !existsSync(keyPath)) {
      throw err("E0405", `serve: certificate or key file is missing (cert: ${displayPath(certPath)}, key: ${displayPath(keyPath)})`, { file: "<cli>", line: 1, col: 1, offset: 0 }, 6, "check `--cert` and `--key` paths");
    }
    fingerprint = fingerprintOfCert(certPath);
  }

  const sockets = new Set<import("node:net").Socket>();
  const quiet = options.quiet;
  const requestLogs = options.logRequests || !quiet;

  const logRequest = (
    req: IncomingMessage,
    method: string,
    pathOnly: string,
    status: number,
    bytes: number,
    extra: string,
  ): void => {
    if (!requestLogs) return;
    const start = (req as IncomingMessage & { __start?: number }).__start ?? performance.now();
    const elapsed = `${(performance.now() - start).toFixed(1)}ms`;
    writeLine(
      `[serve ${nowIso()}] ${method} ${pathOnly} ${status} ${bytes} ${elapsed} tls=${options.tls ? "yes" : "no"}${extra}`,
      quiet,
    );
  };

  const sendText = (
    req: IncomingMessage,
    res: ServerResponse,
    method: string,
    pathOnly: string,
    status: number,
    message: string,
    extraHeaders: Record<string, string> = {},
    extraLog = "",
  ): void => {
    const body = Buffer.from(message, "utf8");
    const headers: Record<string, string | number> = {
      "content-type": "text/plain; charset=utf-8",
      "content-length": body.length,
      "x-content-type-options": "nosniff",
      ...extraHeaders,
    };
    if (options.cors) headers["access-control-allow-origin"] = "*";
    if (options.gzip && COMPRESSIBLE.has("text/plain; charset=utf-8")) headers["vary"] = "Accept-Encoding";
    res.writeHead(status, headers);
    if (method === "HEAD") res.end();
    else res.end(body);
    logRequest(req, method, pathOnly, status, method === "HEAD" ? 0 : body.length, extraLog);
  };

  const handler = (req: IncomingMessage, res: ServerResponse): void => {
    (req as IncomingMessage & { __start?: number }).__start = performance.now();
    const method = (req.method ?? "GET").toUpperCase();
    const rawUrl = req.url ?? "/";
    const rawPath = rawUrl.split("?")[0] ?? "/";
    const pathOnly = rawPath;
    if (method === "OPTIONS" && options.cors) {
      const headers: Record<string, string | number> = {
        "access-control-allow-origin": "*",
        "access-control-allow-methods": "GET, HEAD, OPTIONS",
        "access-control-allow-headers": req.headers["access-control-request-headers"] ?? "*",
        "content-length": 0,
      };
      res.writeHead(204, headers);
      res.end();
      logRequest(req, method, pathOnly, 204, 0, "");
      return;
    }
    if (method !== "GET" && method !== "HEAD") {
      const headers: Record<string, string> = { allow: options.cors ? "GET, HEAD, OPTIONS" : "GET, HEAD" };
      sendText(req, res, method, pathOnly, 405, "405 method not allowed: use GET or HEAD\n", headers);
      return;
    }
    const unsafe = badPathReason(rawPath);
    if (unsafe !== null) {
      sendText(req, res, method, pathOnly, 400, `400 bad request: ${unsafe}\n`);
      return;
    }
    const decoded = decodeURIComponent(rawPath);
    let candidate = resolve(root, `.${decoded}`);
    if (candidate !== root && !candidate.startsWith(root + sep)) {
      sendText(req, res, method, pathOnly, 400, "400 bad request: path escapes the served folder\n");
      return;
    }
    let stat;
    try {
      stat = statSync(candidate);
    } catch {
      sendNotFound(req, res, method, pathOnly, candidate);
      return;
    }
    if (stat.isDirectory()) {
      if (options.noIndex) {
        sendNotFound(req, res, method, pathOnly, candidate);
        return;
      }
      const indexPath = join(candidate, indexName);
      let indexStat;
      try {
        indexStat = statSync(indexPath);
      } catch {
        sendNotFound(req, res, method, pathOnly, candidate);
        return;
      }
      if (!indexStat.isFile()) {
        sendNotFound(req, res, method, pathOnly, candidate);
        return;
      }
      candidate = indexPath;
      stat = indexStat;
    }
    if (!stat.isFile()) {
      sendNotFound(req, res, method, pathOnly, candidate);
      return;
    }
    let realTarget: string;
    try {
      realTarget = realpathSync(candidate);
    } catch {
      sendNotFound(req, res, method, pathOnly, candidate);
      return;
    }
    if (realTarget !== realRoot && !realTarget.startsWith(realRoot + sep)) {
      sendText(req, res, method, pathOnly, 400, "400 bad request: path escapes the served folder\n");
      return;
    }
    const type = contentTypeFor(candidate);
    const etag = etagFor(stat.size, stat.mtimeMs);
    const lastModified = stat.mtime.toUTCString();
    const baseHeaders: Record<string, string | number> = {
      "content-type": type,
      "etag": etag,
      "last-modified": lastModified,
      "accept-ranges": "bytes",
      "x-content-type-options": "nosniff",
    };
    if (options.cors) baseHeaders["access-control-allow-origin"] = "*";
    const ifNoneMatch = typeof req.headers["if-none-match"] === "string" ? req.headers["if-none-match"] : undefined;
    let notModified = false;
    if (ifNoneMatch !== undefined) {
      const tags = ifNoneMatch.split(",").map((t) => t.trim());
      if (tags.includes("*") || tags.includes(etag) || tags.includes(`W/${etag}`)) notModified = true;
    } else if (typeof req.headers["if-modified-since"] === "string") {
      const since = Date.parse(req.headers["if-modified-since"]);
      if (Number.isFinite(since) && Math.floor(stat.mtimeMs / 1000) * 1000 <= since) notModified = true;
    }
    if (notModified) {
      baseHeaders["content-length"] = 0;
      res.writeHead(304, baseHeaders);
      res.end();
      logRequest(req, method, pathOnly, 304, 0, "");
      return;
    }
    const buffer = readFileSync(candidate);
    const rangeHeader = typeof req.headers.range === "string" ? req.headers.range : undefined;
    if (rangeHeader !== undefined) {
      const range = parseRange(rangeHeader, buffer.length);
      if (range === "unsatisfiable") {
        baseHeaders["content-range"] = `bytes */${buffer.length}`;
        baseHeaders["content-length"] = 0;
        res.writeHead(416, baseHeaders);
        res.end();
        logRequest(req, method, pathOnly, 416, 0, " range=unsatisfiable");
        return;
      }
      if (range !== null) {
        const part = buffer.subarray(range.start, range.end + 1);
        const headers: Record<string, string | number> = {
          ...baseHeaders,
          "content-range": `bytes ${range.start}-${range.end}/${buffer.length}`,
          "content-length": part.length,
        };
        res.writeHead(206, headers);
        if (method === "HEAD") res.end();
        else res.end(part);
        logRequest(req, method, pathOnly, 206, method === "HEAD" ? 0 : part.length, ` range=${range.start}-${range.end}/${buffer.length}`);
        return;
      }
      // A malformed or multi-range header falls through to a full 200 response.
    }
    let payload = buffer;
    let gzipSaving = "";
    if (options.gzip && COMPRESSIBLE.has(type)) {
      baseHeaders["vary"] = "Accept-Encoding";
      const accept = typeof req.headers["accept-encoding"] === "string" ? req.headers["accept-encoding"].toLowerCase() : "";
      if (accept.includes("gzip")) {
        const compressed = gzipSync(buffer);
        payload = compressed;
        baseHeaders["content-encoding"] = "gzip";
        const saved = buffer.length === 0 ? 0 : Math.round((1 - compressed.length / buffer.length) * 100);
        gzipSaving = ` gzip=${buffer.length}->${compressed.length} (${saved}% saved)`;
      }
    }
    baseHeaders["content-length"] = payload.length;
    res.writeHead(200, baseHeaders);
    if (method === "HEAD") res.end();
    else res.end(payload);
    logRequest(req, method, pathOnly, 200, method === "HEAD" ? 0 : payload.length, gzipSaving);
  };

  const sendNotFound = (req: IncomingMessage, res: ServerResponse, method: string, pathOnly: string, candidate: string): void => {
    void candidate;
    const notFoundPath = join(root, "404.html");
    let body = Buffer.from("404 not found\n", "utf8");
    let type = "text/plain; charset=utf-8";
    try {
      if (statSync(notFoundPath).isFile()) {
        body = readFileSync(notFoundPath);
        type = contentTypeFor(notFoundPath);
      }
    } catch {
      // use the short plain text 404
    }
    const headers: Record<string, string | number> = {
      "content-type": type,
      "content-length": body.length,
      "x-content-type-options": "nosniff",
    };
    if (options.cors) headers["access-control-allow-origin"] = "*";
    if (options.gzip && COMPRESSIBLE.has(type)) {
      headers["vary"] = "Accept-Encoding";
      const accept = typeof req.headers["accept-encoding"] === "string" ? req.headers["accept-encoding"].toLowerCase() : "";
      if (accept.includes("gzip")) {
        const compressed = gzipSync(body);
        body = compressed;
        headers["content-encoding"] = "gzip";
        headers["content-length"] = body.length;
      }
    }
    res.writeHead(404, headers);
    if (method === "HEAD") res.end();
    else res.end(body);
    logRequest(req, method, pathOnly, 404, method === "HEAD" ? 0 : body.length, "");
  };

  const server = options.tls
    ? createHttpsServer({ cert: readFileSync(certPath!), key: readFileSync(keyPath!) }, handler)
    : createHttpServer(handler);
  const httpsServer = options.tls ? (server as import("node:https").Server) : null;
  server.keepAliveTimeout = 5000;
  server.headersTimeout = 10000;
  server.requestTimeout = 30000;
  server.on("connection", (socket) => {
    sockets.add(socket);
    socket.on("close", () => sockets.delete(socket));
  });
  if (httpsServer !== null) {
    httpsServer.on("secureConnection", (tlsSocket) => {
      sockets.add(tlsSocket);
      tlsSocket.on("close", () => sockets.delete(tlsSocket));
    });
  }
  const scheme = options.tls ? "https" : "http";
  const listenHost = options.host;
  await new Promise<void>((resolveListen, rejectListen) => {
    const onError = (error: NodeJS.ErrnoException) => {
      rejectListen(
        err("E0405", `serve: cannot listen on ${listenHost}:${options.port}: ${error.code ?? error.message}`, { file: "<cli>", line: 1, col: 1, offset: 0 }, 5, error.code === "EADDRINUSE" ? "choose another port with `--port`" : "check the host and port"),
      );
    };
    server.once("error", onError);
    server.listen(options.port, options.host, () => {
      server.off("error", onError);
      resolveListen();
    });
  });
  const port = (server.address() as import("node:net").AddressInfo).port;
  writeLine(`[serve ${nowIso()}] listening on ${scheme}://${options.host === "0.0.0.0" ? "127.0.0.1" : options.host}:${port} root=${root} tls=${options.tls ? "yes" : "no"} gzip=${options.gzip ? "on" : "off"} cors=${options.cors ? "on" : "off"}`, quiet);
  if (options.tls && certPath !== undefined) {
    writeLine(`[serve ${nowIso()}] ${generated ? "generated" : "using"} certificate ${displayPath(certPath)} (key ${displayPath(keyPath!)})`, quiet);
    writeLine(`[serve ${nowIso()}] leaf SHA-256 fingerprint: ${fingerprint}`, quiet);
    const shownCert = displayPath(certPath);
    const loopback = options.host === "0.0.0.0" || options.host === "::" || options.host === "127.0.0.1" || options.host === "::1";
    const urlHost = loopback ? "localhost" : options.host;
    writeLine(`[serve ${nowIso()}] trust it locally: curl --cacert ${shownCert} https://${urlHost}:${port}/`, quiet);
  } else {
    writeLine(`[serve ${nowIso()}] open ${scheme}://${options.host === "0.0.0.0" ? "127.0.0.1" : options.host}:${port}/`, quiet);
  }

  return await new Promise<number>((resolveDone) => {
    let stopping = false;
    const stop = (signalName: string) => {
      if (stopping) return;
      stopping = true;
      writeLine(`[serve ${nowIso()}] ${signalName}: closing ${sockets.size} open connection(s) and stopping`, quiet);
      for (const socket of sockets) socket.destroy();
      sockets.clear();
      server.close(() => {
        resolveDone(0);
      });
      // closeAllConnections also drops any socket the tracking set missed.
      server.closeAllConnections();
      setTimeout(() => resolveDone(0), 250).unref();
    };
    process.once("SIGINT", () => stop("SIGINT"));
    process.once("SIGTERM", () => stop("SIGTERM"));
    server.on("error", (error) => {
      process.stderr.write(`serve: server error: ${error.message}\n`);
      resolveDone(1);
    });
  });
}
