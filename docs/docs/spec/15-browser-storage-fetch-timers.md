# 15. Browser storage, fetch and timers (v0.14)

Status: **implemented in v0.14** (D-0037). Wasm back end only, through the
same `web` built-in module and `demos/velith.js` loader as the DOM API. The C
back end rejects every `web` use with E0401 (unchanged).

## Browser storage

`import web` also gives five storage functions. They work with the browser's
`localStorage` (one origin, persistent across reloads). Tests and the
playground can inject a storage object through `Velith.instantiate` options.

| Function | Signature | Result |
| --- | --- | --- |
| `storage_available` | `() -> Bool` | `true` when storage can be read and written; `false` when it is missing or blocked (for example private mode, disabled storage, or a security error). |
| `storage_get` | `(key: String) -> String` | The stored text, or `""` when the key is missing or storage is unavailable. Velith has no `Option<T>` yet, so `""` means "no value"; the app chooses whether an empty value is valid. |
| `storage_set` | `(key: String, value: String) -> String` | `""` on success, `"storage is not available"` when storage cannot be used, or `"storage is full"` when the browser quota is exceeded (`QuotaExceededError` / `NS_ERROR_DOM_QUOTA_REACHED`). |
| `storage_remove` | `(key: String) -> String` | `""` on success or a storage error string (same as `storage_set`). Removing a missing key succeeds. |
| `storage_clear` | `() -> String` | Removes every key for the origin and returns `""`, or a storage error string. |

Rules:

- All strings cross the loader as normal owned Velith strings. The loader
  allocates returned strings with `writeString` (refcount 1); Wasm drops the
  argument strings after the call. No extra memory rule is added.
- Error text is data, not a trap: callers check `len(err) > 0` and show it.
  `storage_get` never traps; missing, blocked or throwing storage gives `""`.
- `storage_available()` probes `getItem` inside a `try` block, so a blocked
  `localStorage` getter reports `false` instead of crashing the page.
- `storage_clear` clears the whole origin, including the site theme key. Apps
  that only own one key should use `storage_remove` for that key.

## Network fetch

`fetch(url: String, on_done: fn(String) -> Unit, on_error: fn(String) -> Unit[, timeout_ms: Int]) -> Unit`

Sends a GET request and returns at once. Exactly one callback runs. v0.15
changed the callback shapes from v0.14 (see chapter 16):

- `on_done(body)` runs for a 2xx HTTP response. `body` is the full response
  text. JSON can go straight into `std/json`: `json::parse(body)` now returns
  `Result<Json, String>`.
- `on_error(message)` runs for a network failure, a missing `fetch` function,
  a timeout, or a non-2xx HTTP response. Messages are `"fetch failed:
  <reason>"`, `"request timed out after N ms"`, and `"HTTP <status>: <body>"`
  (or `"HTTP <status>"` when the body is empty).
- `timeout_ms` defaults to `10000` ms when omitted. A value of zero or less
  also uses the default. The loader sets a timer and aborts the request with
  `AbortController` when available; a late response is ignored because the
  request is already settled.
- The two callbacks are function values (top-level functions or capturing
  closures). Both closures move to the loader when `fetch` is called. The
  loader calls exactly one of them once and then drops both closures, so a
  captured value stays alive until the answer arrives and is freed after it.
  The body or error text string is passed to the callback and dropped by the
  generated `__vel_call_closure1s` wrapper after the callback returns. The
  `__vel_call_closure2is` export is still generated for compatibility but the
  loader does not use it for fetch.
- Wasm imports: `web_fetch(url_ptr i32, timeout_ms i64, done_closure i32,
  error_closure i32) -> ()`. The URL string is read by the loader and then
  dropped by the caller.
- Callers that start a new request before an old one answers can use a
  shared token cell (a `List<Int>`) and ignore callbacks whose token is not
  current; the weather page does this.

## Timers

| Function | Signature | Result |
| --- | --- | --- |
| `set_timeout` | `(delay_ms: Int, callback: fn() -> Unit) -> Int` | Timer id. Runs the callback once after `delay_ms` (values below zero become 0). |
| `set_interval` | `(delay_ms: Int, callback: fn() -> Unit) -> Int` | Timer id. Runs the callback every `delay_ms` until cleared. |
| `clear_timeout` | `(id: Int) -> Unit` | Cancels a pending timeout and drops its closure. Unknown ids do nothing. |
| `clear_interval` | `(id: Int) -> Unit` | Stops an interval and drops its closure. Unknown ids do nothing. |

Rules:

- Timers use the same closure handling as `fetch` and `web::on`. The callback
  closure moves to the loader; it stays alive while scheduled and is dropped
  when a timeout fires, when an interval is cleared, or when an interval
  callback throws. An interval closure is kept across repeated runs until
  cleared.
- Timer ids are positive integers from a loader counter. If real timers are
  not available the loader falls back to the global `setTimeout` /
  `setInterval`. Tests can inject fake timer functions through
  `Velith.instantiate` options.
- Wasm imports: `web_set_timeout(i64, i32) -> i64`,
  `web_set_interval(i64, i32) -> i64`, `web_clear_timeout(i64) -> ()`,
  `web_clear_interval(i64) -> ()`. Generated exports
  `__vel_drop_closure`, `__vel_call_closure0` and `__vel_call_closure1` are
  shared with `web::on`; `__vel_call_closure1s` (and the compatibility
  `__vel_call_closure2is`) are added only when `fetch` is used.

## Loader options for tests

`Velith.instantiate(bytes, onLine, options)` keeps `document` and `onLog`.
New options for tests and the playground: `storage` (an object with
`getItem`, `setItem`, `removeItem`, `clear`; `null` means unavailable),
`fetch` (a `fetch(url, init)`-compatible function), and
`setTimeout` / `clearTimeout` / `setInterval` / `clearInterval`. When an
option is absent the loader uses the real browser object when present and
falls back safely when it is not. Pages use the defaults.

## Budget app storage

`demos/budget.vel` saves expenses under the key
`velith-budget-expenses-v1` as a JSON array of
`{"label": String, "amount": Float, "category": String}` made with
`std/json`. On start it calls `web::storage_get`; an empty result gives the
empty state and the note "No saved expenses yet. Add one above.". v0.15:
`load_expenses` returns `Result<Bool, String>` and uses `json::parse(text)?`,
so invalid stored JSON shows `Saved data could not be read: ...`; bad
amounts use `parse_float` and show `Enter an amount like 12.50.`;
`save_expenses` wraps `web::storage_set` errors as `Result` so blocked or
full storage shows `Not saved: ...` while the app keeps working in memory.
Every add, delete and reset saves the whole list with `web::storage_set` and
shows the returned error instead of hiding it. The
Reset button removes the key with `web::storage_remove` (not
`storage_clear`, so the site theme key stays), empties the list and returns
to All. Blocked storage shows "Browser storage is not available. Changes will
not be saved." and the app still works in memory for the page session.
`docs/budget.html` adds the Reset button and updated notes.

## Live weather page

`demos/weather.vel` builds to `docs/demos/weather.wasm` with the normal demo
build and runs on `docs/weather.html`. It uses the keyless public Open-Meteo
API:

`https://api.open-meteo.com/v1/forecast?latitude=...&longitude=...&current=temperature_2m,relative_humidity_2m,wind_speed_10m&timezone=auto`

The rail picks Berlin (52.52, 13.41), Tokyo (35.68, 139.69) or New York
(40.71, -74.01). States:

- **loading:** the city name, `...` placeholders, "Loading <city>..." and
  `data-state="loading"`.
- **ready:** temperature (`°C`), humidity (`%`), wind (`km/h`), and
  "Updated <city> at <time>." from `current.time`; `data-state="ready"`.
- **error:** a clear message for a network failure, timeout, non-2xx HTTP
  status (through `on_error`, including `HTTP <status>: <body>`) or invalid
  JSON, `data-state="error"`, and a Retry button that requests the current
  city again.
- A shared request token ignores a late answer for a city the user already
  replaced. The fetch timeout is 8000 ms.
- If the Wasm file itself fails to load, the page script shows a plain load
  error in the error and status lines.

The DOM event handlers are capturing closures (`on_city` captures the token
and current-city cells; the fetch callbacks capture the city and token), so
the page exercises `web::on`, `web::fetch`, `std/json` and closures together.

## Playground

A preset `live` comes from `examples/playground/live.vel`: it checks
storage, saves, loads and removes a key, fetches current Berlin weather from
Open-Meteo, parses it with `std/json` and runs a timeout. v0.15 adds a ninth
preset `errors` from `examples/playground/errors.vel` that shows `Result`,
`?`, `parse_int_or`, `match` and `expect` end to end. The playground now
updates `#pg-output` and the status line whenever a line arrives, so output
from fetch and timer callbacks appears after Run finishes; a run sequence
counter ignores late lines from an older run. `scripts/check_demos.mjs` runs
the preset with an injected fake storage, a fake fetch and awaits the async
lines. The bundle also keeps the `stdlib/json.vel` source.

## Diagnostics, formatter, linter and tests

- Wrong argument types or callback signatures give E0301 with the expected
  type, for example `fn(String) -> Unit` for `on_done` and `on_error`
  (v0.15) and `fn() -> Unit` for timer callbacks. Wrong arity
  gives E0303. `web::fetch` takes 3 or 4 arguments; timers take 2; clear
  functions take 1; storage calls take their declared arguments.
- Storage calls and `clear_timeout` / `clear_interval` return `String`,
  `Bool`, `Int` or `Unit` as listed; assigning them to the wrong type is
  E0301. Native builds still give E0401 for `web`.
- Formatter: no new syntax; calls format like other `web::` calls and long
  argument lists follow the normal rule. Linter: no new warning code.
- `compiler/tests/v014.test.ts` covers storage success/full/unavailable,
  fetch success/HTTP error/network error/timeout/default timeout/captures,
  JSON parsing in `on_done`, memory flat over 2500 fetches, timers
  fire/repeat/cancel/unknown id, timer closure memory flat over 5000
  closures, checker diagnostics, formatter/linter, budget persistence and
  reset with storage, weather loading/error/retry with a mock fetch, and a
  live Open-Meteo test that skips with a clear `network unavailable:` note
  when the probe fails.
- `scripts/check_demos.mjs` covers budget storage persistence/reset/errors,
  the weather page with a deterministic mock fetch (loading, stale answer,
  network error, HTTP 500, retry success), and the playground `live` preset.

## Limits

- Storage is per origin and synchronous; there is no IndexedDB, cookie or
  server-side storage API.
- `storage_get` returns `""` for both missing keys and unavailable storage;
  call `storage_available()` if an app must tell them apart.
- `fetch` is GET only, sends no custom headers and returns text only (no
  binary or streaming body). CORS rules of the browser apply to the target
  server.
- Timers are browser timers: delays are approximate and pause when the tab is
  in the background. There are no promises or `async`/`await` in Velith yet;
  callbacks are the async model.
- macOS, Windows, clang and iOS remain UNVERIFIED for the whole toolchain.

## Browser WebSockets in the Wasm web runtime (v0.44.0, D-0068)

The `web` module adds `web::ws_open(url, protocol, on_open, on_message,
on_error, on_close) -> Int`, `web::ws_send_text(id, text) -> Bool`,
`web::ws_send_binary(id, bytes) -> Bool`, `web::ws_close(id, code, reason)`
and `web::ws_ready_state(id) -> Int`. Callbacks are `fn() -> Unit`,
`fn(String) -> Unit`, `fn(String) -> Unit` and `fn(Int) -> Unit`; captured
state works like `web::fetch`. Binary messages are decoded as UTF-8 for
`on_message`; ready states are browser values 0 open, 1 connecting,
2 closing, 3 closed/unknown. The loader owns the JS `WebSocket` in a map keyed
by the numeric id; no JS object enters Velith memory. Closures move to the
loader and are dropped after they run or when the socket closes, and the map
entry is deleted on close. Missing `WebSocket` or constructor errors go to
`on_error` with a clear message. The playground has a `ws` preset that tries
`ws://127.0.0.1:8787/ws` and says honestly that it needs the local chat
server. Limits: no binary callback (decoded text only), no custom headers in
the browser API (the protocol argument only), one `on_message`/`on_error`
per socket, and same-origin/CORS rules of the browser apply as usual. Tested
by `compiler/tests/v044.test.ts`, `scripts/check_demos.mjs`, and the
two-tab `docs/chat.html` browser check.
