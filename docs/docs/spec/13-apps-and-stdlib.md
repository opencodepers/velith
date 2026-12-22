# 13. Stateful web handlers and the standard library

Status: v0.12 implements this design (D-0035). It extends the built-in `web`
module in [10-web-and-playground.md](10-web-and-playground.md), function values
in [12-methods-and-functions.md](12-methods-and-functions.md) and the built-ins
in [02-syntax.md](02-syntax.md).

## Event handlers that keep state

`web::on(node, "event", handler)` accepts two kinds of handler:

- a `String` with the name of a top-level function (v0.7; unchanged), or
- a function value of type `fn() -> Unit` or `fn(Node) -> Unit` (v0.12).

A function value may be a capturing closure created in `main` or in another
function. The closure is made in the usual way: outer locals and parameters
are copied into the closure when the function value is created. The closure
stays alive in the DOM listener until the same element and event get a new
handler, or until the page ends. A handler must return `Unit`; a function
value with other parameters or a result type is E0301. Wrong argument count
is E0303. A built-in or method used as a handler is rejected as a function
value (E0304/E0320), as before.

The target argument is the DOM event target (`ev.target` when present,
otherwise the bound element), so one listener on a list can handle clicks on
buttons inside its rows.

### State between clicks

Captured bindings are read-only (v0.11). To keep changing state between
clicks, create a shared `List<T>` in `main`, capture it in the handler
closures, and change the list contents with `push`, `insert`, `remove_at`,
`pop` or list element assignment when available. A list has reference
semantics, so every closure sees the same elements. This is the explicit
state cell pattern:

```vel
fn main() {
    let items: List<Expense> = []
    fn on_click(target: Node) {
        push(items, Expense { amount: 2.5, category: "Food" })
        render(items)
    }
    web::on(web::by_id("add"), "click", on_click)
    render(items)
}
```

Scalar captures are copies. Changing a scalar outer variable later does not
change the closure's copy, and a closure cannot assign to the captured scalar
(E0318). Use a list cell for state that must change. A closure may also call
other nested functions and methods, including helper render functions that
read the same list cell.

#The budget app (`demos/budget.vel`, page `docs/budget.html`) uses this
pattern: `main` makes a shared `List<Expense>` and a shared `List<String>`
filter cell; nested handlers capture both, add and delete rows, change the
filter from the rail buttons and call a top-level render function. The page
shares the design tokens, top navigation and rail treatment with the other
pages, and its expense list scrolls with the custom scrollbar rules.

## Memory and lifetime (Wasm)

A closure passed to `web::on` moves one owned reference into the JS listener
registry. The Wasm module exports `__vel_drop_closure(ptr)` and two dispatchers,
`__vel_call_closure0(ptr)` and `__vel_call_closure1(ptr, target)`. The loader
keeps one listener for each element and event. When `web::on` replaces that
listener, the loader removes the old listener and calls `__vel_drop_closure`
for an old closure handler. This keeps a loop that rebinds a handler at flat
memory. Closures held by live listeners are freed with the page; they are not
a leak during normal app use. Cycle collection is still not built.

The C back end still rejects every `web` program with E0401.

## Standard library built-ins

These functions are built-in and need no import, like `len`, `push`, `map`
and `filter`. Names are reserved (E0316).

### Text building (`std::text`)

Building a long string with repeated `+` copies the whole result on every step.
`import std::text` (v0.22) provides `text::Builder { parts: List<String> }` with
`push(text)`, `push_char(ch)`, `push_int(n)`, `push_float(n)`, `to_string()`
and `length()`. `push*` appends a part to the shared list without copying the
earlier parts, and `to_string()` joins the parts once with `join(parts, "")`.
It works on C and Wasm. The JSON parser/serializer, `tensor::shape_text` and the
wordfreq, train and Sheets engine demos use it for loop-built strings.

### Number formatting (`std::format`, v0.32)

`stdlib/format.vel` is pure Velith over the 15-digit decimal text from
`from_float`, so rounding is decimal-safe and never drifts with binary float
noise: `format_fixed(0.1 + 0.2, 2)` is `"0.30"` and `format_fixed(2.675, 2)`
is `"2.68"` on both C and Wasm (D-0056). It imports `std::text::Builder`.

| Function | Signature | Result |
| --- | --- | --- |
| `format_fixed` | `(Float, Int) -> String` | Fixed decimals without separators: `format_fixed(1234.5, 2)` -> `"1234.50"`. Clamps decimals to 0..12. |
| `group_digits` | `(String, String) -> String` | Inserts a separator every three whole digits: `group_digits("1234.50", ",")` -> `"1,234.50"`. |
| `format_grouped` | `(Float, Int, String) -> String` | Fixed decimals plus grouping: `format_grouped(1234.5, 2, "_")` -> `"1_234.50"`. |
| `format_thousands` | `(Float, Int) -> String` | Fixed decimals with comma thousands: `1234.5` -> `"1,234.50"`. |
| `format_percent` | `(Float, Int) -> String` | Ratio as percent: `format_percent(0.075, 2)` -> `"7.50%"`. |
| `round_half_up` | `(Float, Int) -> Float` | Half-away-from-zero rounding through decimal text: `round_half_up(2.675, 2)` -> `2.68`. |

### Math module (`std::math`, v0.32)

`import std::math` (or `import std/math`, `import std::math as m`) is a
built-in module available on C and Wasm. Values map to the C math library and
to Wasm host imports, and tests check the same results on both back ends.
`math::PI` and `math::E` are zero-argument constants used as `math::PI`.

| Call | Types | Result |
| --- | --- | --- |
| `sqrt(x)` | `Float -> Float` | Square root (negative gives NaN). |
| `pow(a, b)` | `Float, Float -> Float` | `a` to the power `b`. |
| `exp(x)`, `log(x)`, `log10(x)` | `Float -> Float` | Exponential, natural log and base-10 log. |
| `sin(x)`, `cos(x)`, `tan(x)` | `Float -> Float` | Radian trigonometric functions. |
| `floor(x)`, `ceil(x)`, `round(x)`, `trunc(x)` | `Float -> Float` | Integer-valued floats; `round` is halves away from zero on both back ends. |
| `min(a, b)`, `max(a, b)` | both `Int` or both `Float` | Smaller or larger value. |
| `clamp(x, lo, hi)` | all `Int` or all `Float` | `x` limited to `[lo, hi]`. |
| `abs(x)`, `sign(x)` | `Int -> Int` or `Float -> Float` | Absolute value; `-1`, `0` or `1`. |
| `hypot(a, b)` | `Float, Float -> Float` | `sqrt(a*a + b*b)` without overflow. |
| `PI`, `E` | constants | `3.141592653589793` and `2.718281828459045`. |

The older built-in math names (`abs`, `floor`, `ceil`, `round`, `min`, `max`,
`pow`, `sqrt`, `random`) remain available without an import.

### Time module (`std::time`, v0.32)

`stdlib/time.vel` wraps three hidden built-ins for the wall clock and adds
pure Velith date helpers that work on C and Wasm. Times are Unix epoch values
in UTC; there is no local time zone or calendar formatting beyond ISO dates.
`now_ms` and `now_secs` read `Date.now()` in Wasm and `clock_gettime` in C.
`sleep_ms` is injected as a native-only module member: importing `std::time`
still works on Wasm, but a call to `time::sleep_ms` gives E0401.

| Function | Signature | Result |
| --- | --- | --- |
| `now_ms`, `now_secs` | `() -> Int` | Milliseconds or whole seconds since 1970-01-01 UTC. |
| `elapsed_ms`, `elapsed_secs` | `(Int) -> Int` | Whole time since a start value, never below zero (monotonic-ish for short durations). |
| `sleep_ms` | `(Int) -> Unit` | Native only: sleep for a number of milliseconds; Wasm rejects the call with E0401. |
| `days_from_date` | `(Int, Int, Int) -> Int` | Days since 1970-01-01 for a Gregorian year, month and day. |
| `date_from_days` | `(Int) -> (Int, Int, Int)` | Gregorian `(year, month, day)` tuple. |
| `weekday` | `(Int) -> Int` | Weekday for days since epoch: 0 = Sunday to 6 = Saturday. |
| `iso_date` | `(Int) -> String` | ISO date for days since epoch: `iso_date(0)` -> `"1970-01-01"`. |
| `split_duration` | `(Int) -> (Int, Int, Int)` | Non-negative seconds split into `(hours, minutes, seconds)`. |
| `pad_left`, `pad2` | `(Int, Int) -> String`, `(Int) -> String` | Zero padding: `pad2(7)` -> `"07"`. |

The money app (`demos/money.vel`, `docs/money.html`) uses `std/time` for its
UTC clock line, `std/math::pow` for the loan formula, and `std/format` for
every money amount and saving table row.

## String functions

String indexes are UTF-8 byte offsets. `char_at` returns the UTF-8 character
that starts at a byte offset, or `""` when the offset is out of range or is
not a character start. `slice(s, start, end)` returns the bytes from `start`
to `end`, clamps both ends to `[0, len(s)]`, and returns `""` when `start >= end`.

| Call | Result | Notes |
| --- | --- | --- |
| `split(s, sep)` | `List<String>` | Splits on every `sep`; an empty `sep` gives one single-character string per character; `""` gives `[]`. |
| `join(list, sep)` | `String` | Joins `List<String>`; an empty list gives `""`. |
| `trim(s)` | `String` | Removes ASCII spaces, tabs, `\n` and `\r` at both ends. |
| `replace(s, from, to)` | `String` | Replaces every non-overlapping `from`; empty `from` returns `s`. |
| `contains(s, sub)` | `Bool` | True when `sub` occurs in `s`; empty `sub` is true. |
| `index_of(s, sub)` | `Int` | Byte index of the first `sub`, or `-1`; empty `sub` gives `0`. |
| `starts_with(s, prefix)` | `Bool` | Prefix test. |
| `ends_with(s, suffix)` | `Bool` | Suffix test. |
| `upper(s)`, `lower(s)` | `String` | ASCII letters change case; other bytes stay as they are. |
| `parse_int(s)`, `parse_float(s)` | `Result<Int, String>`, `Result<Float, String>` | v0.15: bad input returns `Err` instead of stopping (see chapter 16). The old fallback forms are `parse_int_or(s, default)` and `parse_float_or(s, default)`. |
| `char_at(s, i)` | `String` | One UTF-8 character at byte offset `i`, or `""`. |
| `byte_at(s, i)` | `Int` | v0.22: UTF-8 byte 0-255 at byte offset `i`, or `-1` out of range (negative or past the end). O(1) on Wasm. |
| `slice(s, start, end)` | `String` | Byte slice `[start, end)`. |
| `from_int(x)`, `from_float(x)` | `String` | Format like `str(x)`. |

### List functions

`push(list, value)` and `pop(list)` change the shared list. `insert` and
`remove_at` also change the shared list and return `Unit` / the removed
element. `map`, `filter`, `sort`, `sort_by`, `reverse` and `slice` return a
new list and do not change the input. The elements of a new list are copies
with the usual value semantics.

| Call | Result | Notes |
| --- | --- | --- |
| `pop(xs)` | `T` | Removes and returns the last element; empty list is a runtime error. |
| `insert(xs, i, value)` | `Unit` | Inserts before index `i` (`0..len(xs)`); bad index is a runtime error. |
| `remove_at(xs, i)` | `T` | Removes and returns element `i`; bad index is a runtime error. |
| `index_of(xs, value)` | `Int` | First index equal to `value`, or `-1`; supports `Int`, `Float`, `Bool` and `String` elements. |
| `contains(xs, value)` | `Bool` | True when `value` is in the list (same element types as `index_of`). |
| `find(xs, pred)` | `Int` | Index of the first element where `pred(x)` is true, or `-1`; `pred: fn(T) -> Bool`. |
| `sort(xs)` | `List<T>` | New ascending list; supports `Int`, `Float` and `String` elements; other element types are E0324. Since v0.22 this is a stable O(n log n) bottom-up merge sort on C and Wasm (O(n²) insertion sort before). |
| `sort_by(xs, less)` | `List<T>` | New stable sorted list; `less: fn(T, T) -> Bool` is true when the first value comes first. Since v0.22 also a stable bottom-up merge sort on C and Wasm, preserving the input order of equal keys at any list size. |
| `reverse(xs)` | `List<T>` | New list in reverse order. |
| `slice(xs, start, end)` | `List<T>` | New list with elements `[start, end)`, clamped like string `slice`. |

`index_of`, `contains` and `slice` are overloaded: the first argument type
chooses the String or List form.

### Math functions (built-ins)

| Call | Types | Result |
| --- | --- | --- |
| `abs(x)` | `Int -> Int` or `Float -> Float` | Absolute value. |
| `floor(x)`, `ceil(x)`, `round(x)` | `Float -> Float` | Round down, up, or to nearest with halves away from zero. |
| `min(a, b)`, `max(a, b)` | both `Int` or both `Float` | Smaller or larger value. |
| `pow(a, b)` | `Float, Float -> Float` | `a` to the power `b`. |
| `sqrt(x)` | `Float -> Float` | Square root (IEEE: negative gives NaN). |
| `random(seed)` | `Int -> Float` | Deterministic pseudo-random value in `[0, 1)`; same result on both back ends for the same seed. |

`random(seed)` is a pure function of the seed (SplitMix64-style mix). Call it
with different seeds to get a sequence.

### Cryptography (`std::crypto`, v0.35, D-0059)

`std/crypto` (`stdlib/crypto.vel`) is pure Velith for SHA-256, HMAC-SHA256,
base64, hex and constant-time comparison, so those functions run on C and Wasm.
The byte type is `List<Int>` with each value 0..255: `String` is UTF-8 text
and there is no raw byte-string type, while `List<Int>` already works on both
back ends and carries NUL and high bytes safely.

| Function | Result | Notes |
| --- | --- | --- |
| `bytes_from_string(text)` | `List<Int>` | UTF-8 bytes of `text` |
| `sha256(bytes)` / `sha256_bytes_hex(bytes)` | `List<Int>` / `String` | SHA-256 of raw bytes, 32 bytes or lowercase hex |
| `sha256_hex(text)` | `String` | SHA-256 of UTF-8 text as lowercase hex |
| `hmac_sha256(key, message)` / `hmac_sha256_hex(key, message)` | `List<Int>` / `String` | HMAC-SHA256 over byte lists; keys over 64 bytes are hashed first |
| `constant_time_eq(a, b)` | `Bool` | Equal-length compare with no early exit; different lengths return false |
| `base64_encode(data)` | `String` | Standard alphabet, always padded |
| `base64_decode(text)` | `Result<List<Int>, String>` | Accepts padded or unpadded input; clear errors for bad characters, length, padding and non-zero trailing bits |
| `hex_encode(data)` | `String` | Lowercase hex |
| `hex_decode(text)` | `Result<List<Int>, String>` | Lower or upper case; clear errors for odd length and bad characters |
| `random_bytes(n)` | `Result<List<Int>, String>` | Native only: reads the OS (`/dev/urandom` on POSIX), limit 1 MiB; negative size is an error. Wasm compiles the import and refuses a call with E0401 |

SHA-1 is deliberately omitted. `scripts/test_crypto.mjs` checks published
FIPS 180-4 SHA-256 vectors (empty, `"abc"`, 448-bit and 896-bit messages),
RFC 4231 HMAC-SHA256 cases 1, 2, 3, 4, 6 and 7, RFC 4648 base64 vectors
(padded encode, padded and unpadded decode), hex, error messages,
`constant_time_eq`, native `random_bytes` and the demo values on native and
Wasm. `npm run test:crypto` runs it and `npm test` includes it.

`demos/crypto.vel` (`docs/crypto.html`) shows a password record (`salt` + 1000
SHA-256 rounds, stored as `velith-sha256$rounds$salt_hex$hash_hex`, verified
with `constant_time_eq`) and an API request signer (`HMAC-SHA256` over
`method + "\n" + path + "\n" + body`). It is hashing and signing, not
encryption; the browser demo uses a fixed editable salt because
`random_bytes` is native only, and the native example `examples/crypto/main.vel`
records a real run with OS salt in `examples/crypto/transcript.txt`.

Limits: no TLS, no AES or AEAD, no X25519, no certificate parsing, no
public-key signatures, no SHA-1, no Argon2/scrypt/PBKDF2/HKDF and no secure
memory zeroing. The 1000-round SHA-256 password demo is not password-grade.
A TLS 1.3 client is the next planned step: HKDF from HMAC-SHA256, X25519,
AES-GCM/ChaCha20-Poly1305, minimal X.509 and Ed25519/ECDSA verification, then
the handshake and record layer over `std/net`.

### TCP and HTTP (`std::net` and `std::http`, v0.33, poll loop v0.34)

`std/net` is native only: `connect`, `connect_timeout`, `listen`, `accept`,
`read`, `write`, `write_all`, `set_timeout`, `poll(fds, timeout_ms) ->
Result<List<Int>, String>` and `close` all return `Result` values with
`net::<op>: ...` errors. `poll` waits on a list of descriptors and returns
the readable ones; a timeout returns an empty list and an invalid socket is
an `Err`. `import std::net` still compiles on Wasm, but calling a socket
function (including `poll`) gives E0401. `SocketAddr`, `socket_addr`,
`parse_addr("host:port")` and `addr.text()` are pure Velith helpers in
`stdlib/net.vel`.

`std/http` (`stdlib/http.vel`) is plain Velith on top of `std/net` and
`std/json`. It provides `Request`, `Response`, `Route`, `Server` and
`ClientResponse`; `parse_request`/`parse_head`/`read_request` parse the
request line and headers (stored lowercased by name) and a `content-length`
body; `srv.route(method, path, handler)` routes `fn(Request) -> Response`
handlers and `srv.dispatch` returns JSON 404/405 answers; `response`,
`text_response`, `json_response`, `error_response`, `with_header` and
`serialize_response` build and send replies; `request.parse_json()` and
`http::json_response` handle JSON bodies. The client has `get(host, port,
path, headers, timeout_ms)` returning status, headers and body, plus
`get_simple`, `get_json` and `resp.parse_json()`.

Since v0.34 `srv.serve()` uses one **single-threaded poll loop**: it polls the
listener and all open clients with `net::poll`, accepts new connections while
older ones are still sending, and reads partial request buffers without
blocking other clients. A deliberately slow client sending its request a byte
at a time does not block another client's request. It keeps a cap of **64 open
connections**; when a new client arrives at the cap it gets a JSON `503`
(`{"error":"server busy: too many open connections"}`) and is closed. A
client with no activity for 5 s is closed by the read timeout. Each connection
still carries one request and gets `Connection: close`.

The deliberate limits, also stated on `docs/server.html` and in chapter 14:
single-threaded poll loop (no threads or multi-core parallelism); bounded
connections (64, JSON 503 when full); a slowloris client can still hold a slot
until the read timeout (5 s without activity); no TLS; no async syntax
(handlers are plain `fn(Request) -> Response` functions, no `async`/`await` or
future library); one request per connection (always `Connection: close`); no
HTTP/1.1 chunked bodies; and no WebSockets. `std/http` is native only and is
not a hardened public web server.

## Errors and limits

- E0301/E0303 for wrong handler or built-in argument types or counts.
- E0324 for a list function that does not support the element type
  (`index_of`, `contains`, `sort`) or a non-list/non-string first argument.
- E0316 reserves all new built-in names.
- `insert`/`remove_at`/`pop` on an empty/out-of-range list stop with a clear
  runtime error on both back ends.
- Since v0.17 the C back end frees heap memory and collects cycles (chapter
  18, D-0040); Wasm reference cycles are still not collected.

## Velith Sheets engine v0.21 additions

The Sheets engine (`demos/sheets_engine.vel`) adds per-cell style flags in a
`Map<String, String>` on `Sheet` (`b` bold, `i` italic, `r` right align, `t`
thousands separators, `f` fixed 2 decimals), serialized as `!addr<TAB>style`
lines and cleared with the sheet. `get_display` remains plain for engine and
CSV tests; `get_display_styled` formats numeric values with `t`/`f` and
leaves text and errors alone. `rewrite_formula(raw, dRow, dCol)` shifts
relative cell references, keeps `$` anchors and string literals, and returns
`#REF!` for out-of-bounds results. `fill_rect` tiles a selection down/right
with rewritten references and pushes undo; `paste_tsv_from` rewrites relative
references for internal clipboard pastes and pushes undo. The app
(`demos/sheets.vel`) exposes bold/italic/right-align and number format
buttons, a fill handle on the active cell, header drag grips for column widths
and row heights, and layout persistence under `velith-sheets-layout-v1`.
