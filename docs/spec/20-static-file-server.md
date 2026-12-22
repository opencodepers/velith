# Static file server, keep-alive and path safety (v0.43.0, D-0067)

`velith serve [dir]` turns a folder into a local website over HTTP or HTTPS
with one command. The plain and HTTPS Velith servers in `std/http` also handle
several requests per connection now. This chapter specifies the command,
flags, certificate behavior, path safety, response rules, logging, tests and
the honest limits.

## Keep-alive in `std/http`

- `http::server(host, port)` and `http::https_server(host, port, cert, key)`
  default to keep-alive. A connection handles several HTTP/1.1 requests, one
  after another, in order. The next request is read only after the previous
  response is fully written; pipelining is not supported.
- Responses send `connection: keep-alive`. A client `Connection: close` header
  ends the connection after the response. HTTP/1.0 clients must ask for
  keep-alive explicitly.
- The idle timeout is 5 s. The existing 64-connection cap stays: a 65th plain
  client gets a JSON 503 and is closed; a 65th HTTPS client is closed before
  the handshake.
- Responses use `Content-Length`. A handler that sets
  `transfer-encoding: chunked` gets chunked framing. `HEAD` gets the same
  headers as GET and no body.
- Malformed requests fail closed: JSON 400 plus a clear
  `http: malformed request: ...` or `https: malformed request: ...` log line,
  never a panic. Oversized headers or bodies are refused.
- SIGINT and SIGTERM close open connections and the listener and return
  `Ok(true)`. The C runtime installs the handler at `net::listen`, `net::poll`
  returns early when interrupted, and `std/net::interrupted()` exposes the
  flag to the serve loops.
- `http::server_once` and `http::https_server_once` keep the old
  one-request-per-connection path with `connection: close`.
  `examples/server/main.vel` uses `server_once` so the v0.34 transcript and
  connection-cap checks stay unchanged.
- The Velith server path is native only: Wasm calls fail with E0401 naming the
  native-only call.

## Command and flags

`velith serve [dir]` serves `dir` (default `.`) on `127.0.0.1:8080`. It is a
native-only CLI command (`compiler/src/serve.ts`); `--wasm` and
`--target wasm` fail with E0401.

| Flag | Default | Meaning |
| --- | --- | --- |
| `[dir]` | `.` | Root folder. Resolved paths and symlinks must stay inside it. |
| `--port N` | `8080` | TCP port from 1 to 65535. |
| `--host H` | `127.0.0.1` | Listen address. Loopback by default. |
| `--tls` | off | Serve HTTPS. |
| `--cert PATH` | generated | Certificate PEM for `--tls`; must be paired with `--key`. |
| `--key PATH` | generated | Private-key PEM for `--tls`; must be paired with `--cert`. |
| `--index NAME` | `index.html` | File served for a directory request. |
| `--no-index` | off | Do not serve the index file; directory requests return 404. There is never a directory listing. |
| `--gzip` | off | Compress compressible responses when the client accepts gzip. |
| `--log` | on | Request log line per request (on by default; accepted explicitly). |
| `--quiet` | off | Suppress startup and request logs. |
| `--cors` | off | Add `Access-Control-Allow-Origin: *` and answer OPTIONS with 204. |

Unknown flags, bad port values, a missing folder, only one of `--cert`/`--key`,
`--cert`/`--key` without `--tls`, and an empty or invalid `--index` name fail
with clear diagnostics.

## TLS certificate behavior

With `--tls` and no `--cert`/`--key`, `velith serve` generates
`.velith/cert.pem` and `.velith/key.pem` through the existing
`generateSelfSignedCert` code path from `compiler/src/cert.ts` (same as
`velith cert`), with P-256, SANs for `localhost`, `127.0.0.1`, `::1` and the
chosen host, 30 days and key mode 0600. If both files already exist they are
reused. The start log prints the generated/reused paths, the leaf SHA-256
fingerprint computed from the certificate DER, and the exact command
`curl --cacert .velith/cert.pem https://localhost:<port>/`. HTTPS speaks
HTTP/1.1 only (ALPN selects `http/1.1` when offered); it does not offer HTTP/2.
Self-signed certificates stay local: other machines do not trust them unless
the certificate is added there.

## Path safety

- The request target must start with `/`. Encoded slash `%2f`/`%5c`, literal
  backslashes, NUL/`%00`, invalid percent-encoding, raw `..`, encoded
  `%2e%2e` (any case) and `..`/`.` segments after decoding are refused with
  400 and a plain message such as ``400 bad request: `..` is not allowed in a
  request path``.
- The decoded path is resolved against the served root and must stay inside
  it. The resolved real path of an existing file (after symlinks) must also
  stay inside the real root; a symlink that escapes the root gets 400 and is
  never read.
- No directory listing is ever generated. A directory serves `--index` when
  present and allowed; otherwise the request returns 404, using the site's
  `404.html` when present.
- Only GET and HEAD are allowed. Other methods get 405 with an `Allow` header
  listing GET/HEAD (and OPTIONS only when `--cors` is on).

## Responses, caching, ranges and gzip

- Content-Type is set for `.html`/`.htm` (`text/html; charset=utf-8`), `.css`
  (`text/css; charset=utf-8`), `.js`/`.mjs` (`application/javascript;
  charset=utf-8`), `.json`, `.wasm` (`application/wasm`), `.svg`
  (`image/svg+xml`), `.png`, `.jpg`/`.jpeg`, `.webp`, `.ico` (`image/x-icon`),
  `.woff2` (`font/woff2`), `.txt`, `.md` (`text/markdown; charset=utf-8`) and
  `.pem` (`application/x-pem-file`); unknown extensions get
  `application/octet-stream`.
- File responses include `ETag`, `Last-Modified` and `Accept-Ranges: bytes`.
  `If-None-Match` (matching tag or `*`) and `If-Modified-Since` return 304
  with no body. `HEAD` sends the same headers as GET and no body.
- A single `Range: bytes=start-end`, `bytes=start-` or `bytes=-suffix` returns
  206 with `Content-Range: bytes start-end/size` and the requested slice. An
  unsatisfiable range returns 416 with `Content-Range: bytes */size`. Multi
  range or malformed range headers are served as a full 200 response.
- `--gzip` compresses only compressible types (html/css/js/json/wasm/svg/txt/md/
  pem), only when the client sends `Accept-Encoding: gzip`, and always sends
  `Vary: Accept-Encoding`. A range response is never gzipped. png/jpg/webp/ico
  and woff2 are never compressed. The request log states the saving, for
  example `gzip=1448->781 (46% saved)`.
- One log line per request records method, path without query values, status,
  bytes sent, duration and `tls=yes|no`. Request headers and query values are
  not logged. `--quiet` suppresses logs.

## Tests and proof

- `scripts/test_serve.mjs` (`npm run test:serve`, in `npm test`) runs **127
  checks** with real `velith serve` processes on loopback and real Node
  `http`/`https` clients: 200, 404 page, 405, HEAD, 304 after ETag and
  If-Modified-Since, 206 and 416, keep-alive reuse on one socket (same client
  port, reused socket, `connection: keep-alive`), client `Connection: close`,
  gzip on/off/ranges/non-compressible types and the logged saving, log format
  and query redaction, `--quiet`, CORS, TLS with a generated certificate and
  matching leaf fingerprint, HTTPS keep-alive, traversal attempts (raw `..`,
  `%2e%2e`, encoded slash, NUL, backslash, stacked encodings) plus an escaping
  symlink, the 5 s idle timeout closing a socket, SIGINT closing an open
  connection, and `--wasm` E0401.
- Existing `npm run test:http` (97 assertions for `server_once`) and
  `npm run test:httpsserver` (66 checks) still pass. The HTTPS keep-alive path
  was also checked with a real TLS 1.3 curl session reusing one connection for
  two requests and with SIGINT shutting the server down.
- `examples/serve-site/` contains `index.html`, `style.css`, `app.js`,
  `logo.svg`, `tiny.wasm`, `404.html` and a real `transcript.txt` recorded on
  2026-12-22 (start log with generated certificate and leaf SHA-256,
  `curl -sv --cacert .velith/cert.pem https://localhost:8443/` showing ALPN
  `http/1.1`, `using HTTP/1.x`, `Connection: keep-alive` and
  `Keep-Alive: timeout=5`, `curl -I` 304, `curl -r 0-99` 206, traversal 400,
  gzip saving and SIGINT shutdown).
- `docs/assets/serve-local-https.png` is a real browser screenshot of that
  local HTTPS site (the page, CSS, JS, SVG and `tiny.wasm` all loaded from the
  server; the status pill shows the Wasm module validated). `docs/serve.html`
  shows the screenshot, commands, flags table, keep-alive explanation, path
  security rules, transcript excerpt, tests and what it is not.

## What it is not

`velith serve` is local development tooling only:

- Local only (default `127.0.0.1`); not public hosting and not hardened for
  the public internet.
- No ACME / Let's Encrypt and no renewal; self-signed certificates stay local
  and other machines do not trust them unless added there.
- No HTTP/2: HTTPS speaks HTTP/1.1 only.
- No compression for ranges.
- No caching proxy, no upstream proxying.
- No virtual hosts: one folder and one host/port per process.
- No CGI, script execution or dynamic routes; use a Velith program with
  `std/http` for dynamic routes.
- No process manager: one foreground process.
- Single-threaded event/poll loop: one slow client can hold the loop (the
  Velith `std/http` servers use one poll loop; `velith serve` uses Node's
  single-threaded event loop). Idle connections close after 5 s.
- No directory listing: listings are off and there is no flag to enable them.
  If a listing is ever added, every name must be escaped and `..` must never
  be followed.
- No auth: no passwords, tokens, client certificates, IP allow-lists or access
  control.
- Native only: `--wasm` and `--target wasm` fail with E0401. The Velith
  `std/http` server path is native only too.
- Not verified: CI push is blocked by token workflow scope and Windows/macOS
  builds were not run. The v0.41 badssl alert-40 caveat remains: badssl.com
  refuses TLS 1.3 before ServerHello, so the live badssl rows prove handshake
  refusal, not certificate rejection.
