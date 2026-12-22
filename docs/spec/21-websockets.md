# 21. WebSockets (v0.44.0)

Status: **Implemented** in v0.44.0; the production write queue, Origin policy and
configurable caps added in v0.45.0 are in [22-production-server.md](22-production-server.md). Native server and client, and browser
WebSockets in the Wasm web runtime.

## What a WebSocket is

A WebSocket is one long-lived TCP connection that starts as an HTTP/1.1
request with an `Upgrade: websocket` handshake. The server answers
`101 Switching Protocols` with a `Sec-WebSocket-Accept` value derived from the
client's `Sec-WebSocket-Key` (SHA-1 + base64). After that, both sides exchange
RFC 6455 frames (text, binary, continuation, ping, pong, close) in either
direction without a new HTTP request. Messages can be fragmented and are
reassembled; control frames are small and never fragmented.

## `std/ws` (`stdlib/ws.vel`)

`std/ws` is pure Velith and shared by the server and the client. It provides:

- **Handshake:** `accept_for_key(key)` (SHA-1 + base64 of
  `key + 258EAFA5-E914-47DA-95CA-C5AB0DC85B11`), `server_handshake(method,
  version, headers, protocol) -> Result<Handshake, WsError>`,
  `handshake_response(h)`, and the client-side `connect` /
  `connect_with_trust`. Only HTTP/1.1, version 13, `Upgrade: websocket`,
  `Connection` with the `upgrade` token, a base64 16-byte key and one
  configured subprotocol are accepted. Every rejection returns a clear
  `WsError`; the server answers bad upgrades with HTTP 400 and the reason.
- **Frames:** `Stream` with `stream_new(expect_mask, max_bytes)` and
  `feed(stream, bytes) -> Result<List<Message>, WsError>`. Decodes FIN/RSV/
  opcode, 7/16/64-bit lengths, masking (clients must mask, servers must not),
  text/binary/continuation reassembly, ping/pong/close, and strict UTF-8
  including fragmented text. Any protocol violation returns the close code
  to send first: `1002` protocol error, `1007` invalid UTF-8, `1009` message
  over the cap (default 1 MiB, caller-configurable), `1000` normal close.
  RSV bits, fragmented control frames, control payloads over 125 bytes,
  continuation errors, invalid close codes and close reasons over 123 bytes
  are all rejected.
- **Writers:** `encode_text_frame`, `encode_binary_frame`, `encode_close_frame`,
  `encode_ping_frame`, `encode_pong_frame`, `close_payload`. Client writers
  always mask; server writers never mask.
- **Messages:** `Message { kind, text, binary, code, reason }` where `kind` is
  `"text"`, `"binary"`, `"ping"`, `"pong"` or `"close"`.
- **Client:** `Client` with synchronous `recv()`, `send_text(text)`,
  `send_binary(bytes)`, `ping(payload)`, `pong(payload)`, and
  `close(code, reason)`. `close` sends the close frame, waits briefly for the
  peer close frame, then closes the socket. `recv` answers pings and ignores
  pongs.

## Server side in `std/http`

- `server.ws(path, handler)` and `server.ws_protocol(path, protocol, handler)`
  register upgrade routes on the existing plain and HTTPS servers.
  `http::websocket(request)` / `http::websocket_with_protocol(request, protocol)`
  validate a `Request` manually.
- The upgrade writes `101 Switching Protocols` on the same socket, removes
  that socket from the HTTP buffer/client lists, moves it to a `WsHub`, and
  the HTTP parser never reads it again. The request log line is
  `<scheme>: 101 Switching Protocols <path> (websocket id=N, tls=yes|no ...)`.
- The handler is event-driven: `fn(WsConn) -> Unit` runs on connect, once per
  complete text/binary message, and once on close (`conn.is_closed()`).
  `conn.recv()` returns the current message; `conn.id`, `send_text`,
  `send_binary`, `ping`, `close`, `send_to(id, text)`, `broadcast_text(text)`
  and `close_peer` are the connection helpers. The event model lets one
  single-threaded poll loop serve many clients and broadcast to rooms.
- HTTP and HTTPS share the same `WsHub` mechanics. Plain nonblocking flushes
  use `net::try_write_bytes` (new in v0.44.0); HTTPS flushes use
  `ts::tls_server_send`. A per-connection outbox is capped at 64 frames /
  256 KiB; exceeding the cap drops the slow client. The server sends
  keep-alive pings every 2 s and closes idle clients with `1001` after the 5 s
  read timeout. The 64-connection cap covers HTTP and WebSocket sockets.
- The close frame from a peer is echoed with the same code and reason, then
  the socket is dropped after a short wait. Protocol errors send the close
  code first, then fail closed.

## Client side

`ws::connect(url, headers)` accepts `ws://` and `wss://`. `wss://` uses
`std/tls_client` with the shipped CA bundle (`stdlib/ca-bundle.pem` or
`VELITH_CA_BUNDLE`); there is no certificate bypass. `connect_with_trust(url,
headers, pemOrPath)` performs the same checks with an explicit trust store
(used by the generated-certificate tests). The handshake validates the
server's `Sec-WebSocket-Accept` and rejects a bad accept value. On Wasm,
`wss://` fails with `E0401` naming the native-only networking call
(`net::read_bytes` in `std/tls_client`).

## Browser side (Wasm web runtime)

- `web::ws_open(url, protocol, on_open, on_message, on_error, on_close) -> Int`
  opens a browser `WebSocket` and returns a numeric id. `protocol` is `""`
  for none.
- Callbacks: `on_open: fn() -> Unit`, `on_message: fn(String) -> Unit`,
  `on_error: fn(String) -> Unit`, `on_close: fn(Int) -> Unit`. Captures follow
  the same rules as `web::fetch` (live closures with shared mutable state).
  Binary messages are decoded as UTF-8 text for `on_message`.
- `web::ws_send_text(id, text) -> Bool`, `web::ws_send_binary(id, bytes) -> Bool`,
  `web::ws_close(id, code, reason)`, `web::ws_ready_state(id) -> Int`
  (0 open, 1 connecting, 2 closing, 3 closed/unknown).
- The JS `WebSocket` object stays in the loader's `Map(id -> entry)` and is
  never stored in Velith memory. All closures are dropped after they run or
  when the socket closes, and the map entry is removed on close. A missing
  `WebSocket` or a constructor failure reports a clear message to `on_error`.

## Chat example and docs

- `examples/chat-server/main.vel`: one binary serves the HTML UI at `/` and
  the WebSocket endpoint at `/ws`; rooms, names, the last 200 messages in
  memory, join/leave/rename notices, app ping/pong, protocol ping/pong,
  binary echo, keep-alive pings, idle timeout and the queue cap. Optional
  `--cert`/`--key` serve the same routes over HTTPS/`wss://`.
- `demos/chat.vel` -> `docs/chat.html` (Wasm): room list, name entry, message
  list, connection status, reconnect button, keyboard send, custom scrollbar,
  and an honest cannot-connect state that shows the two local commands.
- Run locally:

  ```text
  velith run examples/chat-server/main.vel
  python3 -m http.server 3000 --directory docs
  ```

  Then open `http://localhost:3000/chat.html` in two tabs. GitHub Pages has
  no server, so the live page shows the cannot-connect state.
- `scripts/test_ws.mjs` (`npm run test:ws`, in `npm test`) covers two clients
  in one room, history replay, rename, close 1000 + reason, ping/pong, binary
  echo, wss with a generated certificate, bad accept, unmasked client frame
  -> 1002, oversized -> 1009, invalid UTF-8 -> 1007, control > 125 -> 1002,
  fragmented reassembly, RSV -> 1002, fragmented control -> 1002, bad
  handshake version -> 400, and silent client idle timeout -> 1001.
- Docs page: `docs/ws.html`; chat page: `docs/chat.html` with screenshot
  `docs/assets/chat-two-tabs.png`.

## What it is NOT

- No permessage-deflate and no other extensions (RSV bits are rejected).
- No HTTP/2 or HTTP/3; the upgrade is HTTP/1.1 on the existing `std/http` server.
- No Server-Sent Events (SSE).
- No origin checking for you; add your own policy if needed.
- Single-threaded poll loop: the 64-connection cap applies to HTTP and
  WebSocket sockets together; handlers must return quickly.
- No clustering, shared state or multiple processes; rooms and history live in
  one process.
- No auth, accounts, tokens or persistence; message history is memory only
  (last 200) and is lost on restart.
- One subprotocol only; multiple offers or a missing required protocol fail.
- Self-signed certificates are local only; nothing bypasses certificate checks.
