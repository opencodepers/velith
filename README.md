# Velith · [Get started in five minutes](https://opencodepers.github.io/velith/start.html)

Velith is a fast, readable and safe programming language for apps, websites,
AI training and heavy maths. It compiles to native code and to WebAssembly
from one codebase.

> Status: early development (v0.71.0, Phase 1 complete, Phase 2 tooling
> started, Phase 5 maths and AI started). The language core
> works: functions, nested functions, `let`/`var`, `if`/`else` and `if`
> expressions, `while`, `for`, `Int`, `Float`, `Bool`, `String`, `Unit`,
> structs, enums with `match`, `List<T>`, generic functions, modules and
> `import`/`as`, string interpolation, the built-ins `len`, `str`,
> `to_string`, `int`, `float`, `assert`, `push`, `map`, `filter` and `fold`,
> type inference, native
> builds and a Wasm back end for numbers, booleans, text, lists, structs,
> enums and `match`, with memory freeing. v0.7 adds the built-in `web` DOM
> module for Wasm, a real task list app written in Velith, and a browser
> playground that compiles and runs Velith in the page. v0.8 adds the
> developer tools: `velith fmt`, `velith lint` and `velith test`, with
> `#[test]` test functions and optional `assert` messages. v0.9 adds the
> standard library `tensor` and `nn` modules (CPU tensors with shape checks,
> reverse-mode autodiff, linear layers, MSE and SGD), a CLI XOR training
> example, an eleventh browser demo that trains with real Wasm, and a matmul
> benchmark. v0.10 turns the browser playground into a small multi-file IDE:
> project files with add, rename, delete and Entry, the same module rules as
> the CLI, the real `tensor` and `nn` sources bundled inline, five ready
> projects generated from the repository examples (six now), autosave, Ctrl/Cmd+Enter
> and clickable errors that jump to the file and line. v0.11 adds struct
> methods (`fn (p: Point) len() -> Float`, called as `p.len()`), enums as
> struct fields and in lists, function values with explicit `fn(...) -> T`
> types, closures that capture outer variables by value, and the `map`,
> `filter` and `fold` built-ins. v0.12 adds stateful `web::on` handlers
> that take capturing closures, a deeper standard library of string, list
> and math built-ins, and a second real app: a budget tracker in
> `demos/budget.vel`. v0.13 adds real command-line tools: `velith.toml`
> manifests with local path dependencies, `velith init`, project-mode
> `velith build` and `velith run`, the native-only `std/io` module, the
> `std/json` module on both back ends, and a real todo CLI in
> `examples/todo/`. v0.14 gives browser apps real persistence and network
> access: `web::storage_*`, `web::fetch` with callbacks and a timeout,
> `set_timeout`/`set_interval` with cancel, a budget app that saves expenses
> in browser storage, and a live weather page that reads Open-Meteo JSON.
> v0.15 adds proper error handling: `Result<T, E>` and `Option<T>` as
> built-in generic enums, the `?` operator, `unwrap`/`expect`/`panic` on both
> back ends, and honest fallible `parse_int`/`parse_float`, `std/io`,
> `std/json` and `web::fetch` APIs; todo, budget and weather use them, and
> `docs/errors.html` teaches the feature in five examples.
> v0.16 adds real collections: `Map<K, V>` and `Set<T>` built-in hash
> collections with insertion-ordered iteration, `String`/`Int`/`Float` keys,
> reference semantics and flat Wasm memory over 100,000 create/insert/remove/
> drop iterations; todo looks up ids with a `Map`, budget totals categories
> with a `Map`, a new `docs/wordfreq.html` counts words with `Map` and `Set`,
> and the playground has a tenth **Map and Set** preset.
> v0.17 fixes native memory: the C runtime reference-counts strings, lists,
> maps, sets, closures and captured environments, enum payloads and structs
> holding them, with a trial-deletion cycle collector at block exits and
> program exit; a counting-allocator leak harness in normal tests covers all
> of these plus the todo app and JSON, and a 1,000,000-iteration stress case
> peaks at 432 bytes and ends at 0 live bytes.
> v0.18 adds packages: a committed `velith.lock` with exact versions,
> sources, checksums and a lock hash; path, git (`tag`/`rev`/`branch`) and
> registry semver dependencies with transitive resolution, highest matching
> version, conflict detection and cycle errors; `velith add`, `velith
> install`, `velith update`, `velith publish`, `velith search` and `velith
> info`; a cache under the user's home; a git-backed JSON registry in this
> repo (`registry/index.json` plus archives) with two real packages,
> `velith-text` and `velith-stats`, used by `examples/packages/report`; a
> live `docs/packages.html` page; and a real captured session in
> `examples/packages/transcript.txt`. The registry is a git-backed index, not
> a hosted service.
> v0.19 closes the remaining language limits: tuples and destructuring, deep
> `==`/`!=` and `hash` on lists, maps, sets and tuples, user struct `Map`/`Set`
> keys with `hash`/`eq` methods, first-class anonymous functions, method and
> built-in values, and Wasm cycle collection proven flat over thousands of
> cycles. The **Map and Set** playground preset uses tuples, struct keys and an
> anonymous function, and `docs/language-v019.html` shows the new syntax with
> runnable playground links.
> v0.22 replaces the O(n²) insertion sort with stable O(n log n) merge sort for
> `sort` and `sort_by` on C and Wasm, adds `std::text::Builder` for loop string
> building, and rewrites `std::json` parse/serialize over UTF-8 bytes with
> `byte_at` and `Builder`; the same benchmark harness shows list sort from
> 826 ms to 7 ms and JSON parse from 1,198 ms to 74 ms.
> v0.23 makes JSON pure text: `std::json::parse_text` works on C and Wasm,
> native file reading moves to the native-only `std::json_file` helper, and a
> browser demo (`docs/json.html`) compiles and parses JSON with the real
> compiler in the tab. It also fixes the Wasm GC out-of-bounds crash on a 1 MB
> JSON document (now tested on both C and Wasm), adds one-lookup Map entry
> APIs (`get_or_insert`, `update`), and eliminates proven list bounds checks
> in loops on C and Wasm while keeping all unproven cases checked.
> v0.24 fixes the browser/Wasm slowdown: a Map string-hash offset bug that
> created huge collision chains, a best-fit allocator that scanned the whole
> free list per allocation, a fixed 1,024-allocation GC trigger, and host
> string calls that copied the whole string on every `slice`/`char_at`.
> Wasm now takes 246.76 ms on wordfreq (was 18.2 s), 303.68 ms on stringjoin
> (was 106.2 s) and 262.42 ms on jsonparse (was 31.4 s), within 10x of native
> Velith on all three; `scripts/profile-wasm.mjs` keeps the real-counter
> before/after profile, and `docs/json.html` output wraps and scrolls.
> v0.25 finishes the package manager: `velith remove [--dev] <name>` deletes a
> dependency from the manifest, updates `velith.lock`, removes cached files
> nothing else needs, and refuses with the requester's name when another
> package still needs it. `[dev-dependencies]` install for the project but are
> never resolved for a package that depends on it; `velith add --dev` and
> `velith remove --dev` edit that section, and lockfile version 2 records
> `dev = true` for dev-only packages with automatic version 1 migration.
> `velith login` saves a token in the user config folder with mode 600 (never
> in the project), `velith logout` removes it, and `velith publish` refuses
> without a token, never prints it, runs `velith test` in the package folder
> first, and supports `--skip-tests` with a warning. Pre-release versions such
> as `1.2.0-rc.1` order before `1.2.0` and install only when a range asks for
> one or `--pre` is passed. `docs/packages.html` describes the built commands.
> v0.21 adds a guided **Learn** page with 13 steps that compile and run in the
> page, a build script that verifies every snippet, an honest one-machine
> **Benchmarks** page (Velith native vs gcc -O2 C vs Node.js, with Wasm kept
> separate and gaps explained), and **Velith Sheets** polish: bold, italic,
> right-align, thousands/fixed-decimal number formats, a fill handle with
> relative-reference rewriting, drag-to-resize columns and rows with saved
> layout, and copy/paste relative rewriting.
> v0.20 ships the flagship app: **Velith Sheets**, a real spreadsheet written
> entirely in Velith and compiled to WebAssembly. It has an editable 80 x 26
> frozen-header grid, keyboard navigation and range selection, an `=` formula
> parser/evaluator in `demos/sheets_engine.vel` with cell and `$A$1` refs,
> ranges, precedence, concatenation, comparisons, `SUM`, `AVERAGE`, `MIN`,
> `MAX`, `COUNT`, `IF`, `ROUND`, `ABS`, `CONCAT`, `LEN`, `UPPER` and `LOWER`,
> propagating `#DIV/0!`/`#REF!`/`#NAME?`/`#VALUE!` values and `#CIRC!` cycle
> detection. Cell edits recalculate only dependants through a reverse
> dependency graph; a full rebuild of 2,000 filled cells is about 200 ms and
> an incremental edit is about 15 ms in Node's Wasm engine. It saves to
> `localStorage`, copies/pastes ranges as TSV, exports and imports CSV, and
> has undo/redo. The language gained the `web` APIs `event_key`,
> `event_shift`, `event_ctrl`, `event_alt`, `prevent_default`, `focus`,
> `select`, `copy_text`, `download` and `paste_text`; multiple `_` placeholder
> patterns in enum payloads; `-lm` for native C links; and a Wasm struct-clone
> fix for `Map`/`Set` fields. The playground has an eleventh preset, **Sheets
> formula engine**, using the real engine in a two-file project.
> v0.27 adds `scripts/install.ps1` for Windows (UNVERIFIED-WINDOWS), a
> no-compiler path with `velith run --wasm` plus automatic fallback when no C
> compiler is found, Wasm `io::args()`, a fix for the spec page URLs, and
> Windows/no-compiler branches on the getting started page.
> v0.28 closes the last known language holes: generic functions work as
> first-class values with explicit `::<...>` type arguments or expected-type
> inference, closures that assign to an outer `var` share a heap cell so
> writes are visible across closures and the outer scope on C and Wasm, and
> `Option`/`Result` gain `unwrap_or`, `map`, `map_err`, `and_then`, `ok_or`,
> `is_some`, `is_none`, `is_ok` and `is_err`. The budget demo uses a generic
> function value and a shared-state closure in its render loop.
> v0.29 adds proof on the site: a **Built with Velith** gallery at `docs/built.html`
> with generated data from real source and compiled files, and `docs/made.html`,
> a whole page whose header, rail, content, proof list and footer are created at
> run time by Velith code through the web DOM module.
> v0.30 adds editor support: a plain VS Code extension in `editors/vscode` with a
> TextMate grammar, language configuration and snippets; a minimal language server
> (`velith lsp`) that speaks JSON-RPC over stdin/stdout and publishes real compiler
> diagnostics and formatter edits; a `docs/editors.html` page that says what they
> do and do not do yet; and a clear, visible scroll hint for phone rails.
> v0.31 makes editing real: `velith lsp` adds compiler-backed completion, hover
> and go-to-definition over stdio; the VS Code extension starts and restarts
> that server with no npm dependencies, shares its diagnostics and forwards
> editor providers; real two-file LSP tests cover the features; and every
> page version label is checked against the package version.
> v0.32 adds the everyday app basics: `std/time` (wall clock and elapsed
> timing on C and Wasm, pure Velith date helpers, native-only `sleep_ms`),
> the full built-in `std/math` module (`sqrt`, `pow`, exp/log, trig,
> floor/ceil/round/trunc, min/max/clamp, abs, sign, hypot, `PI`, `E`), and
> decimal-safe `std/format` (`format_fixed`, `format_thousands`,
> `format_grouped`, `format_percent`, `round_half_up`) where `0.1 + 0.2` is
> `0.30` and `2.675` is `2.68` on both back ends. A new money app
> (`demos/money.vel`, `docs/money.html`) uses them for a loan payment, total
> interest, a savings table by month, a UTC clock line and saved inputs;
> the playground has a twelfth **Money, math, dates** preset.
> v0.33 lets Velith talk over the network: native-only TCP sockets in
> `std/net` (`connect`, `connect_timeout`, `listen`, `accept`, `read`,
> `write`, `write_all`, `set_timeout`, `close`, `SocketAddr`, `parse_addr`;
> `import std::net` still compiles on Wasm, a call gives E0401) and a pure
> Velith HTTP/1.1 server and client in `std/http` (request parsing, routing by
> method and path, response and JSON helpers, one request per connection, GET
> with headers and timeout). `examples/server/` is a real in-memory todo JSON
> API proved by `npm run test:http` (10 real requests, 28 assertions) with its
> transcript on `docs/server.html`; no TLS, no async, no chunked bodies and no
> WebSockets.
> v0.34 fixes phone rail chips that wrapped onto two lines, and makes the HTTP
> server concurrent without threads or async syntax: `std/net::poll(fds,
> timeout_ms) -> Result<List<Int>, String>` returns readable sockets, and
> `std/http` now uses one **single-threaded poll loop** with bounded
> connections (64; extra clients get a JSON 503) and a 5 s read timeout. The
> real HTTP test stalls a slow client while 20 parallel requests finish, then
> finishes the slow client; it now runs 32 requests, 97 assertions, 0 failed.
> Limits: single-threaded poll loop, bounded connections, a slowloris client
> can hold a slot until the read timeout, no TLS, no async syntax, no
> WebSockets.
> v0.35 adds `std/crypto` for the cryptographic pieces a TLS client needs:
> SHA-256, HMAC-SHA256, constant-time compare, base64 and hex in pure Velith
> on C and Wasm, plus native-only `random_bytes` from `/dev/urandom` (Wasm
> compiles `import std::crypto` and refuses a real call with E0401). Published
> FIPS 180-4, RFC 4231 and RFC 4648 vectors are checked by
> `npm run test:crypto` (also in `npm test`). A real password hashing and API
> signing demo runs on `docs/crypto.html`. It is hashing and signing, not
> encryption, and not Argon2; limits are no TLS, no AES, no X25519, no
> certificate parsing and no public-key signatures yet.
> v0.36 adds the TLS 1.3 primitive layer to `std/crypto` in pure Velith on C
> and Wasm: X25519 key agreement (RFC 7748, with a low-order point rejection),
> AES-128-GCM and AES-256-GCM AEAD with AAD and tag rejection (NIST SP
> 800-38D), HKDF-SHA256 extract/expand (RFC 5869) and PBKDF2-HMAC-SHA256
> (RFC 7914). `npm run test:crypto` now checks 207 assertions against published
> RFC 7748, NIST SP 800-38D, RFC 5869 and RFC 7914 vectors on native and Wasm.
> The crypto page password demo now uses PBKDF2-HMAC-SHA256 (2000 iterations)
> and records `velith-pbkdf2-sha256$2000$salt$hash`; the old v0.35
> `velith-sha256$1000$...` format is documented as legacy. The page says
> plainly that Velith still has no TLS client: record layer, handshake
> messages, certificate parsing and signature verification remain. Phone-width
> long hashes and records now wrap, with a `check_site.mjs` rule that fails a
> long unbreakable string outside code/pre/table or a broken wrap rule.
> v0.37 adds the TLS 1.3 handshake layer in `std/tls` on top of `std/crypto`:
> record protection, the key schedule, handshake message and extension codecs,
> transcript hashing and HelloRetryRequest. `npm run test:tls` checks 181
> assertions against RFC 8448 simple 1-RTT and HelloRetryRequest traces,
> byte-for-byte encrypted records and Finished for both sides, plus negative
> record tests. The new `docs/tls.html` page decodes a recorded handshake and
> gives an honest status: no certificate parsing, no public-key signature
> verification, no trust store, no P-256 ECDH, and no `https://` in `std/http`.
> The phone-width fix lets `.tool-head .label` wrap on narrow screens and
> `check_site.mjs` now fails a nowrap label/meta without a narrow override.
> v0.38 adds public-key signature verification in `std/sig` on C and Wasm,
> all in pure Velith: Ed25519 (RFC 8032), ECDSA P-256 with SHA-256 (DER and
> raw r||s), RSA-PSS with SHA-256 and salt 32, and RSA PKCS#1 v1.5 with
> SHA-256; P-256 key agreement (RFC 5903); strict TLS SignatureScheme dispatch
> for 0x0403, 0x0807, 0x0804, 0x0809 and 0x0401; and the RFC 8446 section 4.4.3
> CertificateVerify input helper in `std/tls` (64 spaces + label + 0x00 +
> 32-byte transcript hash). `std/crypto` adds SHA-512 and HMAC-SHA512.
> `npm run test:sig` checks 249 assertions on native and Wasm, including the
> RFC 8448 section 3 CertificateVerify signature against the public key in the
> RFC's certificate bytes, plus negative tests for every algorithm.
> `docs/signatures.html` explains what a signature proves and why a MAC cannot
> replace it, with worked accepted/tampered examples and measured timings.
> Honest status: no certificate parsing, no trust store, no handshake wiring,
> and not safe to connect anywhere yet.
> Syntax and features can change before v1.0.

## Get started in five minutes

Install Node.js 24 or newer. A C compiler (`clang` or `gcc`) is optional: with
no compiler, `velith run` falls back to the Wasm back end, or use
`velith run --wasm` directly.

Linux or macOS:

```sh
curl -fsSL https://raw.githubusercontent.com/opencodepers/velith/main/scripts/install.sh | bash
export PATH="$HOME/.velith/bin:$PATH"
velith new hello
cd hello
velith run
```

Windows (PowerShell, **UNVERIFIED-WINDOWS / NOT TESTED** in this release):

```powershell
powershell -ExecutionPolicy Bypass -Command "Invoke-WebRequest https://raw.githubusercontent.com/opencodepers/velith/main/scripts/install.ps1 -UseBasicParsing -OutFile $env:TEMP\velith-install.ps1; & $env:TEMP\velith-install.ps1"
velith --version
```

No C compiler path (Node.js only):

```sh
velith new hello
cd hello
velith run --wasm
velith run --wasm -- Velith
```

`velith new` makes a project from the default `cli` template, `lib`, or
`web`; `velith new --list` shows all three. The `web` template builds with
`velith build --target wasm` and its `index.html` loads the built Wasm. The
[getting started page](https://opencodepers.github.io/velith/start.html) has
Linux/macOS, Windows and no-compiler branches plus the browser steps.
macOS and Windows are not tested in this environment; the Windows installer
is marked UNVERIFIED-WINDOWS. Spec chapters are published at
`https://opencodepers.github.io/velith/spec/` (HTML from Jekyll) and at the
explicit chapter URLs such as
`https://opencodepers.github.io/velith/spec/07-toolchain.html`.

## Live demos

Twelve real demos written in Velith, compiled to WebAssembly and run in your
browser: **https://opencodepers.github.io/velith/**

Start with **Velith Sheets**, the featured app:
https://opencodepers.github.io/velith/sheets.html — a working spreadsheet in
the site design system with an editable frozen-header grid, formulas,
ranges, errors, CSV import/export, TSV copy/paste, browser storage and
undo/redo. It does not do cell formatting, charts, multiple sheets, a fill
handle, relative-reference rewriting or column resizing yet.

The money app is a real loan and savings calculator:
https://opencodepers.github.io/velith/money.html — monthly payment, total
interest, a savings growth table by month, decimal-safe money text, a UTC
clock line and inputs saved in browser storage.

One screen, eleven small demos plus the Sheets link in the rail: pick one in the left rail (or with keys 1 to 9 and
0 for the tenth), run it in place, read the `.vel` source beside it and copy
the source. The tenth demo, `ledger.vel`, is built from three Velith files
with imports. The eleventh demo, `train.vel`, trains a tiny XOR network with
the `tensor` and `nn` modules in Wasm and plays the loss and predictions live
with Start, Stop and an iteration count. Each demo has a share link, and the theme switch in the top bar
is saved in `localStorage`.

More pages use the same design system:

- **Velith Sheets:** https://opencodepers.github.io/velith/sheets.html — the
  flagship spreadsheet written in Velith (`demos/sheets.vel` +
  `demos/sheets_engine.vel`) and compiled to `docs/demos/sheets.wasm`.
- **Tasks app:** https://opencodepers.github.io/velith/app.html — a real
  interactive task list written in Velith (`demos/tasks.vel`) with `import
  web`, lists, structs, enum fields, a `Task.row()` method, `fold` with a
  function value, `match`, interpolation and DOM events.
- **Budget app:** https://opencodepers.github.io/velith/budget.html — a budget
  tracker written in Velith (`demos/budget.vel`) with `import web`,
  capturing `web::on` handlers, shared list state cells, add and delete,
  category filters in the rail, a total, per-category totals (now from a
  `Map<String, Float>`), and empty and error states. Expenses are saved in browser storage with
  `web::storage_set` as JSON and loaded on start, so they stay across
  reloads; Reset clears the list and removes the saved key. Storage errors
  (unavailable or full) appear in the status line.
- **Live weather:** https://opencodepers.github.io/velith/weather.html — a
  live reader written in Velith (`demos/weather.vel`) that calls the keyless
  Open-Meteo public API with `web::fetch`, parses the JSON with `std/json`,
  and shows temperature, humidity and wind for Berlin, Tokyo or New York.
  It has loading, error and Retry states and ignores late answers after a
  city change.
- **Packages:** https://opencodepers.github.io/velith/packages.html — reads
  the git-backed test registry index live and shows package names, versions,
  descriptions, copyable `velith add` commands and the honest limits.
- **Word frequency:** https://opencodepers.github.io/velith/wordfreq.html — a
  text counter written in Velith (`demos/wordfreq.vel`) that groups words in a
  `Map<String, Int>`, tracks distinct words in a `Set<String>`, sorts
  `keys()` by count and word, and shows totals and the top eight words. All
  counting runs in `wordfreq.wasm`; edit the sample and run it again.
- **JSON in the browser:** https://opencodepers.github.io/velith/json.html —
  a JSON parser demo that compiles a small Velith program with the real
  browser compiler bundle, runs it as Wasm, parses your JSON with
  `json::parse_text`, and prints `json::serialize` output or the normal
  `Result::Err` message. Nothing is uploaded and no file I/O is used.
- **Todo CLI walkthrough:** https://opencodepers.github.io/velith/todo.html —
  the `examples/todo/` project, its `velith.toml`, the `std/io` and
  `std/json` calls, and the recorded terminal transcript with commands and
  output.
- **Error handling guide:** https://opencodepers.github.io/velith/errors.html —
  five small examples with real outputs: `Result` and `match`, `?` error
  propagation, `Option` for missing values, `unwrap`/`expect`/`panic`, and
  fallible `std/json` / `parse_int_or` calls. The playground preset **Result
  and ? end to end** runs the same ideas in your browser.
- **Playground:** https://opencodepers.github.io/velith/playground.html —
  a small multi-file IDE in the browser. Add, rename, delete and pick `.vel`
  files and the Entry file; `import name` resolves project files, the bundled
  `tensor`, `nn`, `json`, `text`, `format` and `time` sources, and built-in
  `web`/`math` with the same E0406 rules as the CLI. Twelve ready projects are
  generated from the repository examples (XOR training, DOM panel, stateful
  handler, struct + match + list, two-file module, tensor shapes + matmul, JSON
  parse + edit, storage + fetch + timer, Result and `?` end to end, Map and
  Set, Sheets formula engine — the real Sheets engine in a two-file project —
  and Money, math, dates).
  Output from async fetch and timer callbacks appears as it arrives. The
  project autosaves in this browser; Ctrl/Cmd+Enter runs; errors show file,
  line and column and jump to the spot. Compilation is local; only programs
  that call `web::fetch` make a network request.

The demo sources are in [`demos/`](demos/) and the site is in [`docs/`](docs/).
The design reference is [`docs/design-system.html`](docs/design-system.html):
the site is built on GitHub Primer with vendored `@primer/primitives`
11.10.1, `@primer/css` 22.3.5, `@primer/view-components` 0.54.0 and
`@primer/octicons` 19.44.0 under `docs/vendor/` (site release v0.68.1; the
compiler release stays v0.68.0). Tokens, components, light/dark themes and
scrollbar rules are documented in `docs/spec/40-primer.md`.
See [demos/README.md](demos/README.md) to build and run it yourself.

## Goals

- **Clean syntax.** One clear way to write a thing. Easy to learn.
- **Static types with strong inference.** Few type annotations are needed.
- **Safe by default.** No null pointer crashes. Memory is managed for you.
- **Fast.** Compiles to native code through LLVM and to WebAssembly.
- **Batteries included.** Async, parallelism, maths, AI tensors and a UI kit
  are part of the ecosystem.
- **Clear errors.** Every error has a code, a location and a hint.

## A first program

```vel
fn fib(n: Int) -> Int {
    if n < 2 {
        return n
    }
    return fib(n - 1) + fib(n - 2)
}

fn main() {
    print(fib(10))
}
```

```sh
$ node compiler/src/cli.ts run examples/fib.vel
55
```

## Quick start (from source)

Requirements: Node.js 24 or later. A C compiler (`gcc` or `clang`) is needed
for native builds, but not for `velith run --wasm` or `velith build --target
wasm`; plain `velith run` falls back to Wasm when no compiler is found.

```sh
# Check a program
node compiler/src/cli.ts check examples/hello.vel

# Compile to C, build and run
node compiler/src/cli.ts run examples/hello.vel

# Build a native binary
node compiler/src/cli.ts build examples/fib.vel -o fib

# Print the generated C
node compiler/src/cli.ts emit-c examples/hello.vel

# Format files in place, or check that they are already formatted
node compiler/src/cli.ts fmt examples
node compiler/src/cli.ts fmt --check examples demos tests-project

# Lint files (warnings exit 0; --deny turns warnings into errors for CI)
node compiler/src/cli.ts lint examples
node compiler/src/cli.ts lint --deny examples/hello.vel

# Train XOR with tensors and autodiff (prints falling loss)
node compiler/src/cli.ts run examples/train_xor.vel --target wasm
node compiler/src/cli.ts run examples/train_xor.vel

# Run the matmul benchmark on Wasm and native
node scripts/bench_matmul.mjs

# Run the example test project on both back ends (native C and Wasm)
node compiler/src/cli.ts test tests-project
node compiler/src/cli.ts test --filter add tests-project

# Run the Velith Sheets formula-engine tests (12 tests, native + Wasm)
node compiler/src/cli.ts test demos/sheets_test.vel

# Make a project with velith.toml and build it from the manifest
node compiler/src/cli.ts new myapp
(cd myapp && node ../compiler/src/cli.ts build && node ../compiler/src/cli.ts run)

# Publish a package, add a dependency, install from the lockfile and run
(cd packages/velith-text && node ../../compiler/src/cli.ts publish)
(cd examples/packages/report && node ../../../compiler/src/cli.ts add velith-stats)
(cd examples/packages/report && node ../../../compiler/src/cli.ts install)
(cd examples/packages/report && node ../../../compiler/src/cli.ts run -- hello world)

# Build and use the real todo CLI in examples/todo
(cd examples/todo && node ../../compiler/src/cli.ts build)
examples/todo/dist/todo --file /tmp/todo-demo.json add Buy milk
examples/todo/dist/todo --file /tmp/todo-demo.json add "Pay rent"
examples/todo/dist/todo --file /tmp/todo-demo.json list

# Serve a real local site over HTTPS with one command
cd examples/serve-site && node ../../compiler/src/cli.ts serve . --port 8443 --tls --gzip
cd ../..

# Run a struct, enum, list or built-in example
node compiler/src/cli.ts run examples/points.vel
node compiler/src/cli.ts run examples/shapes.vel
node compiler/src/cli.ts run examples/lists.vel
node compiler/src/cli.ts run examples/catalog.vel
node compiler/src/cli.ts run examples/builtins.vel

# Build a WebAssembly module (same language features as native)
node compiler/src/cli.ts build --target wasm examples/fib.vel -o fib.wasm

# Run the compiler tests (no npm install needed)
cd compiler
npm test

# Rebuild the demo site modules and check them
node scripts/build_demos.mjs
node scripts/check_demos.mjs

# Rebuild the browser playground compiler bundle (needs esbuild)
cd compiler && npm install && cd ..
node scripts/build_playground.mjs
```

## Todo CLI walkthrough (v0.13)

`examples/todo/` is a `velith init` project with a `velith.toml` manifest. It
uses `std/io` for files, arguments and output, and `std/json` for its storage.
The full recorded terminal transcript is in
[`examples/todo/transcript.txt`](examples/todo/transcript.txt) and on the docs
site at https://opencodepers.github.io/velith/todo.html.

```sh
$ cd examples/todo
$ velith build
wrote dist/todo (compiled with gcc)
$ ./dist/todo add "Buy milk"
Added: Buy milk
$ ./dist/todo add "Pay rent"
Added: Pay rent
$ ./dist/todo add "Call Ada"
Added: Call Ada
$ ./dist/todo list
#1 [ ] Buy milk
#3 [ ] Call Ada
#2 [ ] Pay rent
$ ./dist/todo done 2
Done: Pay rent
$ ./dist/todo list open
#1 [ ] Buy milk
#3 [ ] Call Ada
$ ./dist/todo remove 1
Removed: Buy milk
$ ./dist/todo clear
Cleared 2 items.
$ cat todo.json
[]
```

Commands: `add <text...>`, `list [all|open|done]`, `done <id>`, `remove <id>`,
`clear` and `help`. Items live in `todo.json`; use `--file <path>` or
`VELITH_TODO_FILE` to pick another file. Open items come first, sorted by
title, then done items. Ids are 1-based and move down after `remove`.

## What works today (v0.82.0)

- Recursive enums and compiled Tree proofs v0.82.0: Velith enums can now recurse directly (`enum Tree { Leaf, Node(Int, Tree, Tree) }`) or mutually, type-check through enum-only cycles (struct cycles by value are still E0320), and compile to both native C and WebAssembly (recursive payloads are boxed pointers in C and i32 heap pointers in Wasm). `match` checks completeness (missing arm E0322), wrong enum pattern (E0322), binding count (E0322) and arm result type (E0301); it checks each variant once, with no guards or nested patterns. The real example `examples/treefold.vel` builds a four-node tree, folds it to size 4 and label sum 10, mirrors it with pattern matching and prints `tree size 4 fold 10 mirrored fold 10` on C and Wasm. `stdlib/wideproof.vel` now declares the real recursive enum and real `tsize`, `tsum` and `tmirror` functions; both Tree mirror proofs are `about tmirror`, and `velith prove` checks the Tree model bridge (P013) that the enum shape and function equations match the kernel model before the kernel proves them by `tree_induction`. `stdlib/wideproof.explain.txt` was regenerated and re-checked (109 claims, 10 theorems) and now explains `Function tmirror` and `about tmirror`; all six proof files still check 62 theorems / 467 steps. `compiler/tests/v082.test.ts` adds 7 tests (465 Node tests total) for C/Wasm example output, recursive enums in structs, lists and Option, missing arm / wrong arm type / wrong enum / binding count errors, mutual recursion, P013 bridge drift cases, explanation drift and a depths 0..8 fold/mirror runtime bridge on C and Wasm. Two flaky tests are fixed deterministically without lowering floors: `scripts/test_hardening.mjs` retries closed local sockets and reads the body inside the retry (72 checks), and `scripts/test_budget.mjs` polls until every sent message is persisted with unique text instead of a fixed 160 ms sleep (88 checks). Docs: `docs/proofs.html`, spec 38.14 + 38.9, spec 02/03 + mirrors, spec index, DECISIONS D-0180 to D-0183, built data 34 entries at 0.82.0. Limits: the Tree bridge is a syntactic check of source shape and equations, not a proof of the compiler or runtime; Tree is still the only enum proof type, with no general enum induction, no `List<Tree>`/`List<Int>`/`List<Bool>` lemmas, no sorted-list theorem and no general Int induction/commutativity; enum values still cannot use `==` or `print` directly; machine overflow and deep recursion/allocation limits are unproved; runtime bridges are testing, not proof. The live HTTPS JSON check (`scripts/test_https.mjs`) no longer uses the rate-limited unauthenticated `api.github.com` endpoint; it checks `jsonplaceholder.typicode.com/todos/1` for status 200, parsed JSON, `id` 1 and a non-empty title (same live HTTPS, certificate-chain, chunked, redirect and badssl checks).
- Proof checker reach v0.81.0: the proof universe grows from `Nat`/`List<Nat>` to `Bool`, `Int`, `List<Nat>` and a recursive `Tree` model, with no new axiom and no trusted hole. The single kernel `stdlib/proof.vel` grows 2347 -> 2970 formatted lines and adds two ordinary rules: `bool_cases` and `tree_induction`; parser proof types accept `Bool`, `Int`, `Tree`, and negative integer literals. New `stdlib/wideproof.vel` checks 10 theorems / 67 steps: Bool double negation (`wide_not_not`) by `bool_cases`, Bool and Int identity/cancellation laws (`wide_int_cancel`: `isub(iadd(a, b), b) == a`, `wide_int_sub_self`, `wide_int_add_neg`, `wide_int_literal`), local Nat helpers, and Tree mirror size/sum (`wide_tree_size_mirror`, `wide_tree_sum_mirror`) by `tree_induction`. `examples/walletproof.vel` is one honest end-to-end example application: a signed-delta wallet with three real Velith functions (`wallet_apply`, `wallet_undo`, `wallet_roundtrip`) and three checked properties, and `examples/walletproof.explain.txt` (21 claims) explains every function in plain text with its signature, source SHA-256 and proof steps. `stdlib/wideproof.explain.txt` has 109 claims. Together the new files check 13 theorems / 73 steps; all six proof files check 62 theorems / 467 steps. `compiler/tests/v081.test.ts` adds 5 tests (457 Node tests) including two 120-sample C/Wasm bridges over compiled Bool/Int and wallet functions. `docs/studio.html` drops its stale fixed canvas examples and points to the live measured share hint, and spec 44 states the responsive range (about 610x380 at 1440 px, 288-298x300 at 390 px). Docs/spec 38.13 + mirror, DECISIONS D-0174 to D-0177, built data 34 entries at 0.81.0. Limits: `Tree` proofs cover the kernel Tree model only (Velith has no recursive enum yet); no `List<Int>`/`List<Bool>`/`List<Tree>` lemmas, no sorted-list theorem and no general Int induction/commutativity; machine overflow uncovered; runtime bridges are testing, not proof.
- Studio with sound and MP4 v0.80.0: [docs/studio.html](https://opencodepers.github.io/velith/studio.html) records WebM or MP4 (VP9 video with a real stereo 48 kHz Opus track) and can turn sound on or off (`#st-format`, `#st-audio`); the soundtrack is synthesized in pure JavaScript by `docs/studio-sound.js` (8 s, peak 0.5 / -6 dBFS, RMS 0.1354-0.1587, seam 0), played through Web Audio into the recording stream. All four scenes commit both a WebM and an MP4 with audio plus a silent GIF (320x199, 100 frames, 12.5 fps, global fallback): WebM sunset 1,186,296 / rain 1,765,685 / ember 882,733 / orbit 932,198 bytes; MP4 sunset 1,196,600 / rain 1,757,444 / ember 863,976 / orbit 939,457 bytes (brand `isom`, fragmented VP9 + Opus, mean -17.4 to -15.9 dB, peak -6.0 to -5.8 dB); GIFs 935,460 / 1,870,730 / 682,355 / 567,654 bytes. Loop fades end at 7.80 s for sunset and 7.10 s for rain, ember and orbit for a clean 0.00-0.01% seam. New Web APIs: `web::record_config`, `web::record_name`, `web::record_audio`. `scripts/studio_gallery_data.mjs` parses fragmented MP4 boxes in pure Node, reads WebM audio tracks and measures loudness with ffmpeg `volumedetect`; `check_studio_pack.mjs` passes 211 checks. The browser harness adds `sitePhoneTest`: all 56 site pages fit at 390 and 320 px with no horizontal scroll, and `docs/design-system.html` wraps Primer labels on small screens. Built data 34 entries at 0.80.0, spec 44.14 + 42.20 plus mirrors, DECISIONS D-0170 to D-0173, 451 Node tests. Limits: synthesized soundtrack, not recorded audio; MP4 is VP9 + Opus, not H.264/AAC, and other browsers may not offer `video/mp4`; GIF silent; no server-side encoding; phone guard checks overflow in headless Chromium, not a physical phone; hardware GPU speed, macOS unverified.
- Scenes as code you can change v0.79.0: [docs/studio.html](https://opencodepers.github.io/velith/studio.html) runs four real Velith scenes, each compiled to its own Wasm from its own source, including the new slow orbit scene (`demos/studio_orbit.vel` 807 lines, `docs/demos/studio_orbit.wasm` 112,441 bytes) whose circular camera orbit shows motion and parallax a still frame cannot. The rain clip is re-recorded with the current source: `docs/assets/studio-rain-loop.webm` is 1,663,491 bytes, VP9, 615x380, 239 frames, 7.94 s, seam 0.00% (was 1,831,181 bytes, 4.30% seam); its committed GIF is 1,902,440 bytes (was 2,093,257). All committed clips are checked against a 2% seam limit; the harness seam check is tightened to 2%. The page reads the selected scene's real committed `.vel` file at runtime into a read-only highlighted source panel with line numbers, Copy, and Edit in the playground (`playground.html?source=...&run=1`); `check_site` fails when the served copy differs from the committed file or the panel wiring is missing. GIF export now encodes both a real per-frame median-cut adaptive palette (up to 256 local colours, 100 local tables) and the fixed 256-entry global fallback, downloads the smaller file and reports both byte sizes: fixed vs adaptive were sunset 949,059 vs 1,649,872, rain 1,902,440 vs 3,042,936, ember 691,538 vs 1,193,096, orbit 572,586 vs 934,055; adaptive had lower colour error but was bigger on all four, so the smaller global fallback is kept and committed (949,059 / 1,902,440 / 691,538 / 572,586 bytes). Orbit clip: 814,360 bytes, VP9, 615x380, 238 frames, 7.94 s, seam 0.00%; orbit GIF 572,586 bytes. `check_studio_pack.mjs` passes 151 checks, built data 34 entries at 0.79.0, spec 44.13 + 42.19 + mirrors, DECISIONS D-0166 to D-0169, 446 Node tests. Limits: adaptive palette did not win on size for any scene; no audio, no MP4, no server-side encoding; hardware GPU, macOS and phone unverified.
- Studio share pack v0.78.0: [docs/studio-gallery.html](https://opencodepers.github.io/velith/studio-gallery.html) collects every committed clip with a still frame, scene source file, Wasm size, real byte size, frame count, duration, download buttons and what it proves. All three scene WebM loops are committed: `docs/assets/studio-sunset-loop.webm` 1,062,140 bytes, `docs/assets/studio-rain-loop.webm` 1,831,181 bytes and `docs/assets/studio-ember-loop.webm` 791,188 bytes (all VP9, 615x380, 240 frames, 8.00 s by packet times, under 3 MB). The studio page also exports real animated GIFs in the browser with its own GIF89a LZW encoder from 100 frames captured during the recording: 320x198, 12.5 fps (8 cs), 8.00 s, fixed 256-entry palette (216 cube colours), infinite loop, no audio, no server; committed GIFs are 949,059 / 2,093,257 / 691,538 bytes. Download buttons per scene show WebM and GIF byte sizes before the click. `docs/studio-gallery-data.js` is generated from real files by `scripts/build_studio_gallery.mjs`; `scripts/check_studio_pack.mjs` fails when a clip is missing, has the wrong duration or a gallery entry disagrees with disk. Harness records all three scenes and both formats; `compiler/tests/v078.test.ts` adds 5 tests (441 total), spec 44.12 + 42.18 + mirrors, DECISIONS D-0161 to D-0163, built data 34 entries at 0.79.0, version 0.79.0. Limits: no audio, no MP4, no server-side encoding, fixed GIF palette, hardware GPU speed unverified.
- Animation studio scenes and WebM recording v0.77.0: [docs/studio.html](https://opencodepers.github.io/velith/studio.html) now runs three real Velith scenes, each compiled to Wasm from its own source: sunset crystal (`demos/studio.vel`), cold night rain (`demos/studio_rain.vel`) and warm ember ring (`demos/studio_ember.vel`). The scene selector swaps programs without a page reload by calling `program.dispose()` on the old program; switching is blocked while recording. **Record 8 s loop** captures 240 fixed-step frames at 30 fps from clock times 0, 1/30 ... 239/30 s through `canvas.captureStream(0)`, `requestFrame()` and `MediaRecorder` into a real full-resolution VP9/VP8 `.webm` download, with progress, real byte size, a clear unsupported-browser error and no watermark. Velith drives the recording frame schedule and fixed-step clock; the browser host helpers (`docs/velith.js`, also `demos/velith.js`) own capture, encoding and download. `tools/webgl-check.mjs` records a real clip headlessly, checks EBML magic, 240 frames, full 615x380 backing resolution, 7.98 s packet-derived duration, non-blank frames and a 0.12% clean-loop seam, switches all three scenes at 1440 and 390 px with pairwise pixel differences (sunset-rain 99.35%, sunset-ember 99.82%, rain-ember 95.93%) and no reload, writes six screenshots (`docs/assets/studio-{sunset,rain,ember}-{1440,390}.png`) and commits `docs/assets/studio-sunset-loop.webm` (1,062,140 bytes, under 3 MB). Honest limits: no audio; MediaRecorder timestamps are real time, so a stalled tab can stretch the clip past 8 s; no MP4/GIF/server-side encoding; rain and ember clips are not committed. Fixed in this release: `dkim_blank_b` accepts a valid `b=` starting with `h` (dkim suite 143 checks with Node RSA regression), `scripts/test_hardening.mjs` sends `connection: "close"` (72 checks, twice green), and the v0.76.0 TASKS release line is `[x]`. Built data 34 entries at 0.77.0 listing all three scenes, `compiler/tests/v077.test.ts`, spec 44.11 and 42.17 plus mirrors, DECISIONS D-0158 to D-0160, version 0.77.0. Frame budget unchanged: full CSS resolution, adaptive floor 1,440 of 2,400 (60%), studio 16.67 ms / 60 fps rAF at 1440 and 390 px in the final harness on SwiftShader (software, not hardware GPU speed).
- Animation studio v0.76.0: new [docs/studio.html](https://opencodepers.github.io/velith/studio.html) is a usable, shareable animation workbench built entirely in Velith (`demos/studio.vel` compiled to `docs/demos/studio.wasm`, loaded like motion and tide). A fixed-step 1/60 s clock advances a spring cascade of up to 2,400 additive point-sprite shards. Real controls all change what you see: play/pause, speed (0.5x/1x/2x), scrub over the 8 s loop, two camera path keys that bend a cubic Bezier fly-through, a colour knob that drives the proved fixed-point blend weight (`tl::fixed_blend_weight(raw, 1000)`) for the dusk-to-dawn palette and camera lift, a glow knob for size and light, and a shard count from 1,440 to 2,400. Every parameter flows into Velith through `web::`; Velith does the per-frame maths and the drawing (6-float vertices, stride 24, 11 static bases, six global trig calls per frame, one packed upload and one `gl.POINTS` draw). The page shows a live, honest proof-state line for the current frame (fixed-step clock and step count, blend weight 0..1000, spring landed count, latch state, what is not covered) and a generated "What is proven here" block with its own `velith prove stdlib/animproof.vel demos/studio.vel` capture (28 theorems, 203 steps), driven by `docs/proof-data.js`. `scripts/build_proof_data.mjs` exports `buildProofData`/`proofDataJs`, strips per-run timings so output is reproducible, and `scripts/check_site.mjs` now fails when `docs/proof-data.js` is stale. "Copy Velith source" copies the real `demos/studio.vel`; "Open in playground" opens `playground.html?source=<base64url>&run=1`. Full CSS resolution with no downscale, adaptive floor 1,440 (60% of 2,400), included in `tools/webgl-check.mjs` `fpsGuard` at 1440 and 390 px with sharpness, draw-floor and 50 fps guards, plus a full control/proof/share test and full-page screenshots in `docs/assets/studio-1440.png` and `docs/assets/studio-390.png`. Built data 34 entries at 0.76.0, `compiler/tests/v076.test.ts`, spec 44.10 and 42.16, DECISIONS D-0155 to D-0157. See below for the earlier motion and tide work.
- Motion cost cut and deterministic budget test v0.75.1: `motion.html` now draws all 10,000 / 10,000 shards at full resolution instead of sitting near the 60% floor. Offline cost cuts without touching the sharpness rule or floor: point-size scale 0.60 with a 24 px cap and a 0.60 base-size factor (was 1.05 / 64), a 6-float vertex (stride 24, was 10 floats / 40 bytes), one preallocated packed list reused each frame, 11 static bases precomputed once (x/z, wave sine/cosine and amplitude, base size, tint sine/cosine, glow squared, base angle sine/cosine), unused X-rotation cos/sin and per-shard shape rotation removed, six global trig calls per frame (three cos/sin pairs) instead of five trig calls per shard, colour/beacon/shade/latch/glow folded into the vertex shader and a single diamond-fade fragment shader (`v_color * f * (0.35 + 0.65 * f)`) with no discard, texture or extra pass. The HUD CPU readout now shows real pack plus upload time (1 to 2 ms for 10,000 shards; v0.75.0 left it at 0). The adaptive budget ignores the first 120 frames of warmup and needs 24 sustained slow frames above 18.5 ms before a 20% cut; floor stays 6,000 (60%). Measured on headless Chromium + SwiftShader in the final harness: motion 1440 px 16.67 ms / 60.0 fps rAF drawing 10,000 / 10,000 at 615x380 px @ 1x (user saw 49 fps at 6,000 / 20.2 ms in v0.75.0); motion 390 px 16.67 ms / 60.0 fps drawing 10,000 / 10,000 at 326x300 px @ 1x (user saw 52 fps at 6,000 / 19.1 ms); tide unchanged at 16.67 ms / 60 fps (1,441-1,801 / 1,801 at 1440 px, 1,801 / 1,801 at 390 px) with the sharpness and 60% draw-floor guard still enforced at both widths. `scripts/test_budget.mjs` now polls healthz for the real GC pass that removed rotations 1 and 2 (files 2, bytes `s1 + s2`, 15 ms interval, 15 s timeout) instead of racing a later within-budget pass that overwrote `chat_log_last_gc` with files 0; the assertion is not loosened and stays 88 checks. Spec chapter 44 section 44.9 and chapter 42 section 42.15, DECISIONS D-0153 and D-0154, `compiler/tests/v0751.test.ts`, built data 33 entries at 0.75.1.
- Full-resolution point sprites and sharpness guard v0.75.0: both `motion.html` and `tide.html` no longer shrink their canvas; the backing store is CSS pixels times device pixel ratio (615x380 px @ 1x at 1440 px, 326x300 px @ 1x at 390 px in the headless check) and the HUD shows the backing-store resolution, DPR, drawn count and frame time. The render path is now additive point sprites: one `gl.POINTS` vertex per object, one packed upload and one draw call, no quad geometry, no instancing fallback and no per-frame sort, so fill/rasterization drops without touching resolution. `tools/webgl-check.mjs` `fpsGuard` is a two-part guard: backing store at least 0.9x CSS and at least 1x DPR, adaptive count at least 60% of capacity (6,000 of 10,000 for motion, 1,081 of 1,801 for tide), real rAF average at least 50 fps and at most 20 ms at 1440 and 390 px; failures print the reason and the measured numbers. Measured on headless Chromium + SwiftShader (final harness): tide 1440 px 16.67 ms / 60 fps rAF drawing 1,801 / 1,801 at 615x380 px @ 1x; tide 390 px 16.67 ms / 60 fps rAF drawing 1,801 / 1,801 at 326x300 px @ 1x; motion 390 px 16.81 ms / 59.5 fps rAF drawing 10,000 / 10,000 at 326x300 px @ 1x; motion 1440 px 16.67 ms / 60.0 fps rAF drawing 8,000 / 10,000 at 615x380 px @ 1x. Rule (DECISIONS D-0150): never buy frame time by shrinking the canvas; if a sharp full-res scene cannot hold 50 fps at the 60% floor, the guard fails instead of downscaling. Spec chapter 44 section 44.7 and chapter 42 section 42.14, DECISIONS D-0150 to D-0152, `compiler/tests/v075.test.ts`, built data 33 entries at 0.75.0.
- Phone motion fix, running fixed-point core and Ember tide v0.74.0: `motion.html` now holds 50+ fps at 390 px on SwiftShader (16.67 ms / 60 fps real rAF average drawing 800 of 10,000 shards at 181x166; 1440 px 16.67 ms / 60 fps drawing 800 at 220x136) after replacing 24-index octahedra with 4-vertex/6-index billboard diamonds with a per-frame `u_right`/`u_up` camera basis, simplifying the shader, scaling FOV for portrait, capping the canvas backing store with `data-max-pixels="30000"`, adapting the drawn count in 20% steps (2,400 -> floor 800) when frame time stays over 16.8 ms, and using honest 0.72/0.28 frame-delta smoothing (settled before: 131.6 ms / 7.6 fps rAF at 390, 141.7 ms / 7.1 fps at 1440). `tools/webgl-check.mjs` adds `fpsGuard` requiring at least 50 fps and at most 20 ms real rAF average at 1440 and 390 px for motion and tide. The proof gap for running code is partly closed: `stdlib/animproof.vel` adds `fixed_scalar_num` and `fixed_weight` with five new kernel-checked theorems (28 theorems / 203 steps; 49 / 394 combined; 31 / 214 capture), `std::timeline` wraps them in `fixed_scalar_sample` / `fixed_blend_weight`, and `motion.vel` and the new `demos/tide.vel` -> [docs/tide.html](https://opencodepers.github.io/velith/tide.html) call them for visible camera lift and camera radius. Ember tide is built entirely in Velith: up to 1,801 billboard lanterns, spring cascade, curved camera orbit, latch ignite once at 2.4 s, dusk/dawn crossfade, adaptive budget, generated "What is proven here" block with its own `velith prove stdlib/animproof.vel demos/tide.vel` capture, and measured 16.7 ms / 60 fps at both 1440 and 390 px. Proven: Nat integer bounds and clamp of the running fixed core. Still only tested/assumptions: Float conversion/division rounding, negative inputs, Int overflow, compiled Float timeline functions, WebGL pixels, loop seams and real GPU speed. `compiler/tests/v074.test.ts` adds 4 tests (300-sample C/Wasm fixed wrapper bridge and P004 false bound). Spec chapter 44 + mirror, chapter 38.12, proofs page, DECISIONS D-0147 to D-0149, built data 33 entries, version 0.74.0.

- Animation proofs v0.73.0: the proof checker came onto animation. New `stdlib/animproof.vel` defines nine Nat-model animation functions and checks 23 theorems in 169 steps: clock time never goes backwards and fixed-step time never exceeds clip duration (whole-step model), scaled scalar stays within key min/max for non-overshooting weights, spring at the key-range end lands back on the key value, blend weight stays in 0..scale, latch fires at most once and stays on, and sample counts are split-independent for whole-step order/grouping plus five concrete fractional splits. The existing 18 maths theorems stay green; the combined four-file proof run checks 44 theorems, 360 steps. Self-contained `examples/animproof.vel` runs with one command (`node compiler/src/cli.ts prove examples/animproof.vel`, 3 theorems, 11 steps). Kernel grows from 2220 to 2347 lines with only Nat helpers `min`, `sub`, `div` and zero simplifications, no new rules. Generated `docs/proof-data.js` from real `velith prove` output drives "What is proven here" blocks on `anim.html` and `motion.html`, plainly marking each promise proven or only tested, plus a real terminal capture on `proofs.html`; `compiler/tests/v073.test.ts` adds 5 tests including a 300-sample C/Wasm bridge over models and real timeline code (testing, not proof). Spec chapter 43 + mirror, chapters 38 and proofs page, DECISIONS D-0143 to D-0146, built data 32 entries, version 0.73.0.

- Clips and motion v0.72.0: `stdlib/clip.vel` (`std::clip`) reads and writes a small line-based text clip format (`velanim 1`) with scalar, vec3, list, handle, cubic Bezier scalar/path and Catmull-Rom scalar/path tracks plus events, honest line-numbered errors and round-trip tests on C and Wasm. Four clips live in `docs/clips/` (`grid.velanim`, `bloom.velanim`, `motion_a.velanim`, `motion_b.velanim`). `stdlib/timeline.vel` adds scene crossfades (`blend_float`, `blend_vec3`, `blend_samples`, `blend_scene`) and stateful event latches (`EventLatch`, `latch_update_event`, `latch_update_loop`). Rebuilt `demos/anim.vel` -> [docs/anim.html](https://opencodepers.github.io/velith/anim.html) fetches the grid and bloom clips at runtime, crossfades them with the blend slider, packs 10 floats per instance into one upload per frame and draws 2,400 or 10,000 cubes. New `demos/motion.vel` -> [docs/motion.html](https://opencodepers.github.io/velith/motion.html) shows 10,000 instanced octahedron crystals on a spiral field with a Bezier camera path, Catmull-Rom glow beacon, blend slider, stateful ignite latch at 2.0 s, upload bench and in-shader colour grade on a direct draw. Final SwiftShader harness run PASS: upload bench 1845 ms per-object vs 26 ms packed (about 71x), motion 1440 px 71.5 ms / 14 fps and 390 px 68.2 ms / 15 fps, latch and blend same-time diffs 46.23% and 28.61%, anim 2,400 cube rAF 55.8 ms / 17.9 fps and 10,000 cube rAF 184.2 ms / 5.4 fps. `compiler/tests/v072.test.ts` adds 6 tests. `tools/webgl-check.mjs` checks motion.html, anim blend, same-time latch and blend diffs, the upload bench and keeps the FAIL self-test with full-page screenshots at 1440 and 390 px for both pages. DECISIONS D-0139 to D-0142 and spec chapters 41 and 42 record the API, grammar, numbers and honest limits. Version 0.72.0.

- Timeline animation v0.71.0: `stdlib/timeline.vel` adds per-key cubic-bezier handles (`handle_key`, `handle_track`, `cubic_bezier_ease`), scalar and vec3 cubic Bezier and Catmull-Rom spline tracks with control points set per track, a deterministic `FixedClock` (default 1/60 s steps with `.steps`/`.total_steps` report), delayed `Sequence`/`Group` composition, named events (`events_between`, `event_strength`), reverse and speed playback (`ScenePlayer`, `sample_sequence_dir`), and batched scalar sampling (`sample_track_batch`, `batch_times`) while keeping all six v0.70 easings working. Rebuilt `demos/anim.vel` -> [docs/anim.html](https://opencodepers.github.io/velith/anim.html): closed cubic Bezier camera path, Catmull-Rom beacon, handle track, two-part sequence with a 0.8 s delay, burst/sweep/pulse event flash, Fixed step switch, Count switch between 2,400 and 10,000 instanced cubes fed by the batched path, Play/Pause/Loop/Speed/Reset/scrub, sampled values, event and mode readouts, real ms/fps, Primer rail, HUD below the canvas so it does not cover the scene at 390 px. `compiler/tests/v071.test.ts` checks handles, splines, fixed-step determinism under different frame deltas, sequences/groups/events/reverse/speed and batch equality on C and Wasm. `benchmarks/timeline.vel` + `scripts/bench_timeline.mjs` measure 480,000 samples: native median 60 ms per-object vs 33 ms batched (1.82x), Wasm 141 ms vs 77 ms (1.83x). `tools/webgl-check.mjs` checks the new controls, real rAF cadence at both counts and fixed-step pixel identity (80x30 ms vs 48x50 ms at 2.4 s: 0 differing pixels of 168,510) and keeps the FAIL self-test; final SwiftShader run PASS. Measured on one VM's software renderer: 2,400 cubes 40.2 ms/24.9 fps, 10,000 cubes 115.3 ms/8.7 fps; 10,000 stays selectable. Limits: hardware GPU speed unmeasured; fixed-step test uses synthetic rAF timestamps and excludes the HUD; handles scalar only; spline/event/player limits are in spec chapter 41. DECISIONS D-0135 to D-0138 record the choices. Real screenshots: `tools/screenshots/anim-1440.png` and `anim-390.png`. Version 0.71.0.

- Timeline animation (v0.70.0): `stdlib/timeline.vel` adds typed keyframes, six first-class easing curves (`Linear`, `EaseIn`, `EaseOut`, `EaseInOut`, `Cubic`, `Spring` ease-out back), scalar, vec3 and list tracks with `Once`/`Loop`/`PingPong` loop modes, exact key hits and clamping outside the key range, a pure `Clock` advanced by delta time (`clock_new`, `clock_advance`, `clock_pause`, `clock_resume`, `clock_toggle`, `clock_seek`, `clock_set_speed`, `clock_set_loop`, `clock_time_at`), and whole-scene `Scene`/`sample_scene` sampling; pure Velith on the native C and Wasm backends. New demo `demos/anim.vel` -> [docs/anim.html](https://opencodepers.github.io/velith/anim.html): 2,400 lit instanced cubes driven by six scalar tracks using all six easings, a vec3 light track and a list palette track, with Play/Pause, Loop, Speed, Reset, a 0..6.4 s scrub bar, sampled values and real ms/fps readout, WebGL 2/ANGLE instancing with VAOs and a 320×240 post effect, fits 390 px. `compiler/tests/v070.test.ts` checks exact easing values at known points, clamping, key hits, loop and ping-pong, vec3/list interpolation, clock behaviour and scene sampling on C and Wasm; `tools/webgl-check.mjs` loads `anim.html` at 1440 and 390 px, proves playing frames differ, a paused clock repeats zero differing pixels, scrubbing changes the frame and the page reports no errors, and keeps the FAIL self-test. Real screenshots are kept in `tools/screenshots/anim-1440.png` and `anim-390.png`. Limits: browser frame times are SwiftShader software rendering on one VM, not hardware GPU speed; comparison excludes the HUD; easing is closed-form and interpolation is linear in key values; keys must be sorted; lists truncate to the shorter length. Spec chapter 41 records the API and limits; DECISIONS D-0133 and D-0134 record the choices. Version 0.70.0.


- WebGL scene engine (v0.69.0): `web::gl_*` extends the v0.67 WebGL 1 module with textures (`gl_texture`, `gl_bind_texture`, `gl_texture_rgba` from packed `0xRRGGBBAA` ints, `gl_texture_solid` 1x1, `gl_texture_image`, `gl_texture_filter` modes 0–5, `gl_texture_wrap` 0–2, `gl_texture_mipmaps`, `gl_texture_unit`), `gl_uniform_float`/`gl_uniform_int`, render to texture (`gl_framebuffer` with matching depth renderbuffer, `gl_bind_framebuffer`, `gl_viewport`, `gl_delete_framebuffer`), buffer/texture disposal (`gl_delete_buffer`, `gl_delete_texture`), WebGL1 instancing through `ANGLE_instanced_arrays` (`gl_instancing_path` reports 1 for the extension or 0 for the fallback draw loop, `gl_vertex_attrib_divisor`, `gl_draw_indexed_instanced`), and context loss/restore handling (`gl_is_context_lost`, host listeners prevent default and clear handles; the page rebuilds). Pure-Velith `stdlib/mat4.vel` adds `mat4_inverse`, `mat4_transpose`, `mat4_normal`, `mat4_translate` and `mat4_scale`. New demo `demos/glfield.vel` -> [docs/glfield.html](https://opencodepers.github.io/velith/glfield.html): 5,000 lit instanced cubes drifting over a textured 64×64 ground, rendered to a 320×240 framebuffer texture with a vignette/colour-grade post effect, pointer drag orbit, idle auto-rotate, Pause/Reset, and ms/fps/`5000 inst`/instancing-path readout; the readout count matches the draw, the fallback is 5,000 indexed draw calls, no external library, fits 390 px. `compiler/tests/v068.test.ts` tests the new matrix helpers on C and Wasm and the GL import surface; `check_demos` gains a stub texture/instancing/framebuffer/context-loss block plus fallback probe (suite now 1449 checks). GPU output, real fps and real context-loss behaviour can only be checked in a real browser — the docs and spec say so. Spec chapter 39 + mirror, `docs/glfield.html`, DECISIONS D-0127/D-0128, rebuilt `docs/built-data.js`, Node tests 370. Version 0.69.0.
- WebGL (v0.67.0): the Wasm-only `web` module adds `web::gl_*` for real 3D in the browser: `gl_context` on a canvas, `gl_compile_shader` and `gl_link_program` returning `Result<Int, String>` with the driver error text, `gl_attrib_location`, `gl_vertex_attrib`, `gl_buffer`, `gl_upload_floats`, `gl_upload_indices`, `gl_uniform_vec3`, `gl_uniform_mat4`, `gl_use_program`, `gl_draw_triangles`, `gl_draw_indexed`, `gl_draw_lines`, `gl_depth_test`, `gl_clear_color`, `gl_clear`, `gl_resize` (CSS size times device pixel ratio) and `gl_polygon_offset`. Native builds fail with E0401 like the other `web` calls. Pure-Velith `stdlib/mat4.vel` provides `Vec3`, `vec3_*`, `mat4_identity`, `mat4_perspective`, `mat4_look_at`, `mat4_rotate`/`_x`/`_y`/`_z` and `mat4_mul` in column-major layout. New demo `demos/gl.vel` -> [docs/gl.html](https://opencodepers.github.io/velith/gl.html): a lit, shaded rotating cube with a wireframe overlay, pointer drag to rotate, idle auto-spin, Pause/Reset and a measured ms/fps/vertex readout; 24 cube vertices, 36 indices, 24 wire-line vertices, no external library, fits 390 px and keeps the design tokens. `scripts/check_demos.mjs` drives `gl.wasm` against a stub WebGL context and fake clock (shader sources, two programs, uploads, uniforms, depth test, polygon offset, indexed triangles, lines, viewport/backing 780x600, idle spin, pointer drag, pause, reset, stats, Result::Err logs) and checks the page; `compiler/tests/v067.test.ts` checks the matrix helpers against known values on C and Wasm. GPU shader compilation, rendered pixels, depth output, real pointer input and real fps can only be checked in a real browser — the docs page says so and no browser fps is claimed. Spec chapter 39 + mirror, `docs/gl.html`, DECISIONS D-0125/D-0126, rebuilt `docs/built-data.js`, Node tests 367 (`check_demos` now 1348 checks). Version 0.67.0.
- List element assignment (v0.66.0): `xs[i] = value` and nested `m[1][0] = value` on C and Wasm, with compile-time type checking (`List<T>` element gets `T`), the index evaluated once, and a clear runtime error `runtime error: list index N is out of range (length M)` on both back ends. No compound forms (`xs[i] += 1`) because the language has none for any target; the formatter, linter, LSP hover and diagnostics accept assignments, and `compiler/tests/v066.test.ts` covers all element types, nested and shared-alias writes, out-of-range errors, compile errors and tooling. Spec chapters 02/03/04 and mirrors updated.
- Graphics depth (v0.66.0): `demos/flow.vel` now updates preallocated lists with element assignment instead of `set_f`/`set_i` helpers, and the `particles` benchmark updates four preallocated lists in place; all eight benchmarks were re-run on the same VM at v0.66.0. Particle time dropped from 60.30 ms to 27.28 ms native (-54.8%) and 343.59 ms to 90.48 ms Wasm (-73.7%) even though this VM run was 10-30% slower for the unchanged tasks; the benchmarks page reports every number, including those slower movements. New second canvas demo `demos/orbit.vel` -> `docs/orbit.html`: an interactive 3D wireframe cube and 96-point surface cloud that turns with the pointer, eases to idle spin, pauses and resets, fits 390 px, and is checked by `check_demos` against a stub canvas (suite now 1282 checks). Docs: `docs/orbit.html`, `docs/benchmarks.html`, `docs/built-data.js`, DECISIONS D-0123/D-0124, Node tests 364.
- Proof checker (v0.65.0): `stdlib/proof.vel` is a small kernel written in Velith and compiled to Wasm; proof blocks live in normal `.vel` files next to the function they are about and go through `velith fmt`, `velith lint` and LSP diagnostics/hover. `velith prove` checks every theorem (18 theorems, 180 steps across `stdlib/mathproof.vel` and `demos/mathx.vel`; 16 maths lemmas including append/reverse/length/map/sum_pos/mul_distrib and 2 demo theorems), prints each theorem with step count and time, supports `--json` and `--quiet`, and exits 1 with code, file, line, step and expected fact on six negative cases. `velith explain` writes committed plain-text explanations (`stdlib/mathproof.explain.txt` 227 claims, `demos/mathx.explain.txt` 21 claims) and `--check` fails with P012 naming any drifted claim. Runtime bridge tests compiled spec functions on C and Wasm with 200 random lists (testing, not proof). Honest limits: no compiler correctness, no overflow or memory-safety proof, no concurrency, no sort theorem, Nat/List<Nat> universe only. Docs page `docs/proofs.html`, spec chapter 38 + mirror, DECISIONS D-0121/D-0122, `compiler/tests/v065.test.ts`, Node tests 358, rebuilt `docs/built-data.js`. Version 0.65.0.
- Canvas drawing and animation (v0.64.0): the built-in `web` module for Wasm adds a 2D canvas surface and a `requestAnimationFrame` loop designed like the rest of `web`. `web::canvas(id)` returns the existing `Node` handle; `canvas_width/height`, `canvas_css_width/height`, `canvas_dpr` and `canvas_resize(canvas, css_w, css_h)` keep the backing store at CSS size times device pixel ratio (for example 640x360 CSS at DPR 2 gives 1280x720 pixels). Drawing: `clear_canvas`, `fill_rect`, `stroke_rect`, `fill_circle`, `stroke_circle`, `stroke_arc`, `line`, `polyline`, `fill_polygon`, paths (`path_begin`, `path_move_to`, `path_line_to`, `path_close`, `path_fill`, `path_stroke`), colours as strings plus `web::rgba(r,g,b,a)`, `set_line_width`, `set_alpha`, `translate`/`rotate`/`scale` with `save`/`restore`, `text` with size/family/colour and `text_align`, `set_linear_gradient`/`set_radial_gradient` with `fill_rect_current`/`fill_path_current`, `clip_rect`/`clip_reset`, `draw_image` from a URL or data URL, and `canvas_pointer_x/y` for CSS-pixel pointer coordinates inside a `web::on` handler. Buffered pixels: `blit_pixels(canvas, w, h, pixels, x, y, scale)` takes a `List<Int>` of packed `0xRRGGBBAA` values and calls `putImageData` once; `read_pixels(canvas, x, y, w, h)` returns packed values from one `getImageData`. Animation: `animation_start(canvas, callback)` starts a rAF loop whose `fn(Int) -> Unit` closure receives delta milliseconds and reuses the `web::on` closure glue; `animation_stop(canvas)`, `frame_elapsed()` and `frame_count()` complete the loop. The `web` module is Wasm-only: native builds fail with `E0401: the web module works only in Wasm builds`. **Animated demo:** `demos/flow.vel` draws a 156-particle flow field every frame from `flow.wasm`; `docs/flow.html` is a one-screen rail page with three modes, pointer attraction, pause/reset and a measured frame-time/fps/tick readout computed and written by Velith. `scripts/check_demos.mjs` drives `flow.wasm` against a stub canvas and fake clock (DPR resize, gradient, trails, text, changing frames, stats, pointer ring, mode change, pause freeze, resize) and compiles a probe that blits and reads back two packed pixels (**1235 assertions** at v0.64; **1282 assertions** at v0.66 after the orbit demo block). **Graphics benchmarks:** `benchmarks/pixelfill.{vel,c,js}` (320x180 RGBA fill plus 2x blit into 640x360, 12 passes) and `benchmarks/particles.{vel,c,js}` (12,000 particles, 60 steps, 3 passes) run with identical checksums across Velith, gcc -O2 and Node; all eight benchmarks re-run at v0.64.0 and v0.66.0 (v0.66 uses element assignment in `particles`), with `docs/benchmarks.html` rewritten with the new numbers, date, machine, the two graphics tasks and the v0.24.0 before/after table (wordfreq 1.3% slower reported as noise; the six sources are unchanged). Honest limits: 2D canvas only, no WebGL/WebGPU/shaders, no offscreen workers, no audio, no bezier/quadratic curves, no image decoding in Velith, pixels are packed Ints in `List<Int>`, no native implementation. `docs/canvas.html` documents the surface, frame loop, pixels, real code, measured numbers and limits; spec chapter 37 + mirror, DECISIONS D-0119/D-0120, `compiler/tests/v064.test.ts`, Node tests 352, rebuilt `docs/built-data.js`. Version 0.64.0.
- Workspace symbols, quick fixes and inlay hints (v0.63.0): **Workspace Symbols (Ctrl+T)** via `workspace/symbol` indexes every `.vel` file in the workspace roots the server knows plus open buffers and returns functions, structs, enums, variants, struct methods and `#[test]` functions with name, kind, file URI, full-line range and containing symbol; matching is case-insensitive substring and an empty query returns a bounded list (at most 100). Unsaved buffer text overrides disk, broken files are skipped without breaking the index, and Velith has no type-alias syntax so no type aliases are emitted. **Quick fixes** via `textDocument/codeAction` return `kind: "quickfix"` `CodeAction` items with a `WorkspaceEdit`: add a missing `import`, add a missing struct field with a typed default, fix a misspelled identifier to the nearest known name, remove an unused local (`W0502`), change `let` to `var` when reassigned, and insert a missing `;` at the next token; every fix is validated by re-running the real analysis so only compiling edits are offered, and clean code returns none. **Inlay hints** via `textDocument/inlayHint` return plain string-labelled hints for inferred `let`/`var` types and parameter names at call sites (functions, imported functions, methods, built-ins); annotated `let` bindings get no type hint. The server advertises `workspaceSymbolProvider: true`, `codeActionProvider: true` and `inlayHintProvider: true`; `editors/vscode/extension.js` registers WorkspaceSymbolProvider, CodeActionProvider and InlayHintsProvider. `scripts/test_lsp.mjs` is **203 assertions** (all 148 previous assertions retained; the unknown-method check now uses `textDocument/semanticTokens/full`), registered as `lsp: 203` in `scripts/doc_counts.mjs`; it covers workspace symbols across two files with one broken file and unsaved buffers, each quick fix applied then diagnostics clean, quick fixes absent when nothing applies, exact inlay-hint ranges and a negative per capability. `compiler/tests/v063.test.ts` covers the version, engines, LSP wiring, VS Code providers and docs. Docs: `docs/editors.html` examples for every new action and honest limits (still no semantic tokens, no call hierarchy, no snippets in completion, no incremental sync; interactive VS Code UI actions unverified), spec 07/10 + mirrors, spec README, DECISIONS D-0117/D-0118, rebuilt `docs/built-data.js`. Version 0.63.0.
- Editor intelligence, CLI anchor default v2 and shared LSP count (v0.63.0): **Rename (F2)** via `textDocument/prepareRename` + `textDocument/rename` works on locals, parameters, functions, nested functions, structs, enums, enum variants, struct methods and imported symbols (built-ins, `std/` members, keywords and unknown text return `null`), returns a `WorkspaceEdit` with `changes` keyed by file URI, updates declarations, calls, method call sites, enum variant paths, struct literals, field access `.field` when the field is the target, type annotations and imports across the module graph, refuses invalid identifiers and same-scope collisions with a clean error, and leaves unrelated files untouched. **References (Shift+F12)** respects `context.includeDeclaration`; **signature help** reports label, parameter labels and active parameter at parameters 0/1/2 with nested calls, strings and interpolation not advancing it, and returns `null` outside a call; **document symbols** return a hierarchical outline of structs with fields, enums with variants, functions, methods, `#[test]` functions and top-level declarations (Velith has no top-level `const` syntax). All four work on open unsaved buffers and open-buffer module overrides, return clean empty/partial/null results on broken files, and keep unknown methods as `-32601`. `editors/vscode/extension.js` registers RenameProvider with prepare support, ReferenceProvider, SignatureHelpProvider (triggers `(` and `,`) and DocumentSymbolProvider, and the server advertises those capabilities. `velith audit-anchor` now defaults to format v2 with no `hashes` for both CLI and server; `--format v1` remains the opt-in and v1 parsing, verifying and mixed ledgers are unchanged. `scripts/test_anchor.mjs` is **358 checks**; `scripts/test_lsp.mjs` is **203 assertions** (all 75 previous assertions retained; the unknown-method check now uses `textDocument/codeAction`), registered as `lsp: 203` in `scripts/doc_counts.mjs` so `check_site.mjs` covers the editors page and spec 07. `scripts/test_lsp.mjs` runs against temporary two-file projects with an `import` and covers exact rename edits by file and range, prepareRename targets, invalid/colliding names, references with/without declaration, cross-file references and renames, parameter 0/1/2 and outside-call signature help, nested variants/methods/`#[test]` document symbols, unsaved buffers and a broken file. `compiler/tests/v062.test.ts` covers the version, CLI default, LSP wiring, VS Code providers and docs. Docs: `docs/editors.html` updated with examples and honest limits (no code actions/quick fixes, no workspace symbol search, no semantic tokens, no call hierarchy, no inlay hints), spec chapter 07 + mirror updated, spec 10 editors page description, spec README, anchors/deploy/ops, DECISIONS D-0115/D-0116, rebuilt `docs/built-data.js`. Honest limit: the VS Code providers are wired and the server side is tested end to end by `scripts/test_lsp.mjs`, but interactive VS Code F2/Shift+F12/Signature Help/Outline UI actions were not run in this environment. Version 0.62.0.
- Fixed-size signed audit witness and shared check counts (v0.61.0): **Signed audit witnesses** get a fixed small off-machine artifact. `velith audit-witness --data <dir> [--key <pem>] [--out <file>] [--print] [--anchor <file>]` appends one signed line with fixed field order `version, kind, chain_id, seq, count, head, time, prev, root, pubkey, sig, hash`; `root` is the binary Merkle root over the whole witnessed range (same leaf/parent/promote rule as v2) and `prev` chains each witness `hash`. Lines are padded with trailing JSON whitespace to **768 bytes at 1,000, 100,000 and 1,000,000 records** (under 1 KB, identical size). `velith audit-verify --witness <file> [--anchor-key <pem.pub>]` checks the local log with the existing exit codes (`3` truncated, `4` diverged with a message saying plainly a witness alone cannot name the changed record and pointing to a v2 anchor plus `audit-proof`, `5` wrong key/bad signature, `6` malformed/broken witness chain); `velith audit-proof --witness <file> --record N` builds a Merkle inclusion proof against the witness root and `velith audit-verify --witness <file> --proof <file> --record N` verifies it with no local log. `chat-server --audit-witness-dir <dir>` / `VELITH_AUDIT_WITNESS_DIR` and `--audit-witness-key` (falls back to anchor key) append one witness per server anchor (v1/v2/mixed); `/healthz` adds `audit_last_witness_time` and `audit_last_witness_bytes`. Stale deploy/ops docs are fixed to describe v2/server flags/`/healthz` fields, documented suite counts and "all record hashes" checks now use one shared source `scripts/doc_counts.mjs` read by test scripts and `scripts/check_site.mjs`, which fails on a stale rendered `test:suite` count or "all record hashes" outside v1-history wording. `scripts/test_anchor.mjs` (`npm run test:anchor`, in `npm test`, **354 checks**) adds witness shape/order/root/chain/truncation/deleted log/malformed/wrong-key/edits/proofs/offline verify/mixed anchors/1k-100k-1M size/server health cases; spec chapter 36 + mirror, `docs/anchors.html` witness section, `docs/deploy.html` cron/timer witness copy script, DECISIONS D-0113/D-0114. Honest limits: a witness proves the log as of its creation time, only an off-machine copy defeats a data-dir rewriter, a witness holder can withhold, and a witness solves off-machine copy but **not localization** (v2 anchor + `audit-proof` localizes while local and grows by chunk; v1 stores every record hash). Version 0.61.0.
- Compact Merkle-chunk audit anchors, proofs and mixed ledger (v0.60.0): **Signed audit anchors** gain format v2, keeping v1 verification exactly as before. `velith audit-anchor --format v2 [--chunk-size 16|32|64|128|256]` writes `version: 2` anchors with fixed order `version, chain_id, seq, count, head, time, prev, chunk_size, chunks, root, pubkey, sig, hash` and no `hashes`; each chunk root is the Merkle root of that chunk's record hashes (leaf = record hash, parent = SHA-256 of raw `left||right`, odd last node promoted), and `root` is the Merkle root of the chunk roots. `velith audit-verify --anchor` accepts v1, v2 and mixed ledgers with the same exit codes 0/1/2/3/4/5/6; v2 reports the first record of the first differing chunk (boundary records exact). `velith audit-proof --data <dir> --anchor <file> --record N [--anchor-key <pem.pub>] [--out <file>]` prints a JSON Merkle path `{version:1, record, leaf, chunk_index, chunk_size, siblings, chunk_root, root, anchor_seq}`, and `velith audit-verify --anchor <file> [--anchor-key <pem.pub>] --proof <file>` verifies one record **without reading the local log** (tampered proof fails). v1 and v2 anchors chain by `prev` and may mix in one `audit-anchors.jsonl`. `chat-server --audit-anchor-format v1|v2` (default v2) and `--audit-anchor-chunk-size N`; `/healthz` keeps its fields and adds `audit_last_anchor_format` and `audit_last_anchor_bytes`; the server never writes v2 anchors with `hashes`. `scripts/test_anchor.mjs` (`npm run test:anchor`, in `npm test`, **178 checks**) covers v2 equal/truncated/shorter/malformed/diverged chunks, 100,000-record measured size, proofs without local log, mixed v1/v2 ledger, wrong key, and server flags/health. Spec chapter 35 + mirror, `docs/anchors.html` (v2 diagram/text, chunking, proof, measured sizes, mixed-ledger upgrade), DECISIONS D-0111/D-0112. Measured: v2 anchor over **100,000 records** at `chunk_size=64` is **105,392 bytes** (1,563 chunks); under 2 KB is mathematically impossible with one 64-hex root per 64 records. Honest limits: chunk roots cannot name the exact edited record inside a chunk (v1 can); Merkle leaves are local record hashes; an attacker who can rewrite the data directory can still rewrite the anchor file, so only an off-machine copy catches that; size grows per chunk; no rotation, key rotation or witness.
- Signed audit anchors and anchor verification (v0.59.0): the v0.53 audit hash chain gains a checkpoint layer without changing the audit record format. `velith audit-anchor --data <dir> [--key <pem>] [--out <file>] [--print]` signs an Ed25519 v1 checkpoint (`version, chain_id, seq, count, head, time, prev, hashes, pubkey, sig, hash`; `chain_id = sha256("velith-audit-chain-v1:" + firstAuditHash)`; `hashes` lists every record hash through `count`; `prev` chains anchors; `hash` covers the line including `sig`). Key from `--key`/`--anchor-key` or `VELITH_AUDIT_ANCHOR_KEY`; private key bytes are never printed or logged. Anchors append to append-only `<data>/audit-anchors.jsonl` under `audit-anchors.jsonl.lock` (flock, shared with the server) and are never rewritten. `velith audit-verify --data <dir> [--anchor <file>] [--anchor-key <pem.pub>]` and `--anchor-hash <hex> --anchor-seq <N>` check the local chain then compare with the anchor using distinct exit codes: `0` ok, `1` local_invalid, `2` no_anchor, `3` truncated, `4` diverged at record N, `5` signature (includes wrong public key), `6` malformed (includes broken anchor chain and malformed hash). Without an anchor it exits `2` and says only internal consistency was checked; a local chain longer than the anchor with a matching anchored prefix is OK. `chat-server --audit-anchor-every <n>` (env `VELITH_AUDIT_ANCHOR_EVERY`, default 0 off), `--audit-anchor-dir <dir>` (default `--data`) and `--audit-anchor-key`/`--anchor-key` anchor on audit write count; `/healthz` adds `audit_anchors`, `audit_last_anchor_seq`, `audit_last_anchor_time`; `/admin` shows the last anchor and verification result; an unreadable key logs once and the server keeps serving without anchoring. `scripts/test_anchor.mjs` (`npm run test:anchor`, in `npm test`, **88 checks**) uses real files and processes with exact exit codes, including server anchors every N writes with `/healthz` moving and missing key logging once. New `docs/anchors.html`, updates to `ops.html`, `chat.html` and `deploy.html` (off-machine cron/git/scp copy examples), spec chapter 35 + mirror, DECISIONS D-0109/D-0110; version 0.59.0. Honest limits: an attacker who can write the data directory can also write the anchor file there, so only an off-machine copy (git, email, paste, another host) detects tampering — a local anchor is not tamper-evident against tail truncation on its own; anchors grow linearly because they store all record hashes (no Merkle compaction or rotation); the audit log still keeps one `.1` rotation; no timer anchor, built-in remote upload, key rotation/revocation or witness service; single-machine locks, no SMS fallback, no HTTP/2.
- Server-enforced chat-log budget, retention and shared needed rule (v0.58.0): the server itself keeps disk bounded without an operator running gc. `--log-max-total-bytes` (env `VELITH_LOG_MAX_TOTAL_BYTES`, default `536870912` = 512 MiB; `0` turns the budget off) is the budget for all `chat-log*.jsonl` files in the data directory. `--log-retain-days` (env `VELITH_LOG_RETAIN_DAYS`, default `0` = off) drops rotations whose newest record is older than N days when they are not needed. After each rotation and on the serve tick at most every 30 s in both plain and TLS loops, the server checks total bytes and removes the oldest rotation that is NOT needed and passes retention, at most **8 files per pass**, stopping under budget or when nothing more can be removed. It never deletes the active file, never edits a record, and never deletes a needed rotation. Every removal logs `chat log gc removed <path> (<bytes> bytes, reason=budget|retention)` and writes its own audit entry (`event=chat_log_gc`, real bytes, trigger); a needed rotation refusal logs once per process, not every tick. Two processes take `chat-log.gc.lock` non-blocking, so only one prunes and the loser skips silently. If the budget still cannot be met, the server logs a clear warning and keeps serving. `/healthz` adds `chat_log_bytes`, `chat_log_rotations`, `chat_log_budget_bytes`, `chat_log_budget_ok` and `chat_log_last_gc` (`time`, `files`, `bytes`, `stopped`). The needed rule has one source of truth, `examples/chat-server/chatlog.vel`; the server calls it, TypeScript `velith chat-gc` mirrors it, and a fixture test checks both on **8 crafted cases** (no deletes, delete before/after/spanning boundary, many rooms, room rename, name change only, zero live records). `velith chat-gc` adds `--max-total-bytes N` (active plus remaining rotations fit N bytes); `docs/deploy.html` documents a systemd timer and cron line as a scheduled safety net. `scripts/test_budget.mjs` (`npm run test:budget`, in `npm test`, **88 checks**) covers the 8 shared-rule fixtures, real-server budget pruning after rotations with no lost/duplicate/out-of-order seq, only unneeded files removed, delete across a boundary after pruning, audit/log bytes, needed refusal logged once, retention keeping recent/needed rotations, `/healthz` fields, and two servers ticking at once where only one prunes. Measured: server removed **13,884 bytes in 2 rotations** and stayed at or under budget; v0.57 rate 270 bytes/message, 8 MiB ~31,000 messages per rotation. Spec chapter 34 + mirror; DECISIONS D-0107/D-0108; version 0.59.0. Honest limits: the budget is best effort, not a hard quota — needed rotations and the active file are never deleted, writes are not blocked, at most 8 removals per pass and one tick per 30 s, so disk use can stay above budget if all history must be kept or writes outpace pruning; no automatic deletion of needed history; single-machine locks, ordering only by log `seq`, no presence beyond bus files, no remote audit anchor, no SMS fallback, no HTTP/2.
- Log rotation, replay across rotations and `velith chat-gc` (v0.57.0): the active `<data>/chat-log.jsonl` rotates by size at `--log-max-bytes` (default 8 MiB, env `VELITH_LOG_MAX_BYTES`). Under `chat-log.jsonl.lock`, before an append would pass the limit, the writer renames the active file to the next `chat-log.<n>.jsonl` and appends the record to a fresh active file, so `seq` keeps increasing and no append fails during rotation; two processes never rotate at once. Start replays the active file plus the newest rotations, newest first, until each room has its 200 live messages, reading records newest first so deletes and account deletes stay in force across a rotation boundary; rotations alone are replayed if the active file is absent, and legacy migration runs only when no log or rotation exists. `velith chat-gc --data <dir> [--retain-days N] [--max-bytes N] [--dry-run]` reads the logs, checks whether removing each rotation would change any room's last 200 live messages, prints `would remove`/`removed` lines with real `stat` byte sizes and a byte summary, never removes the active file, and exits non-zero with a `refused:` line when a selected rotation is still needed. Measured from the real two-process test (170-character messages, 3 senders, 24 messages, 5 rotation files at `--log-max-bytes 1200`): **270 bytes per message**, so 8 MiB holds about **31,000 such messages** before one rotation; gc removed **9,084 bytes** of one unneeded rotation and refused **23,338 bytes** of still-needed rotations. `scripts/test_rotation.mjs` (`npm run test:rotation`, in `npm test`, **35 checks**) checks concurrent appends across two processes with no lost or duplicate seq, replay after five rotations in seq order, a delete across a rotation boundary, and gc dry-run, real run and refusal with exact byte counts. `scripts/test_claims.mjs` (`npm run test:claims`, in `npm test`, **24 checks**) renders 14 real server pages and checks CLI help, server source and all docs/spec files against the banned phrases `no email verification`, `no password reset`, `no account recovery`, `no passkeys`, `no suppression list`, `no DKIM signing`, naming the page and phrase on failure; the false 2FA, passkey and admin page claims were rewritten to the true recovery paths and limits (no SMS fallback, no remote audit anchor, no appeal flow). Docs `docs/chat.html` and `docs/deploy.html` state measured bytes per message, what 8 MiB buys, how rotation grows disk use, and what gc can and cannot reclaim; spec chapter 33 + mirror; DECISIONS D-0105, D-0106; version 0.57.0. Honest limits: no time-based expiry and no automatic byte cap on the data directory (disk use grows by about one rotation per full active log until gc or an operator archives old rotations); gc removes whole rotations only, never edits records or the active file, and cannot reclaim deleted-message tombstones or needed rotations; ordering only by log `seq`; no presence beyond bus files; single-machine bus, not shared storage across hosts; no remote audit anchor, no SMS fallback, no HTTP/2.
- Multi-process chat, shared log and file bus (v0.56.0): the chat server's authority is now the append-only `<data>/chat-log.jsonl` (one JSON record per line with `seq`, `room`, `user`, `text`, `time`, `type`; `message`, `delete`, `room`, `name`). Every append takes `chat-log.jsonl.lock` with `io::lock_file`, reads the maximum `seq` under the lock, assigns the next `seq` and appends one complete line, so two processes never interleave or lose a line. Start replays the log into each room's last 200 messages in `seq` order; a `delete` record removes a message on replay, and admin delete / account delete append delete records instead of rewriting a snapshot. A legacy `chat-state.json` is imported once if no log exists (message ids become `seq`). Cross-process fan-out uses `<data>/chat-bus/`: one locked `proc-<pid>.json` per process (`pid`, `started`, `rooms`) whose held `flock` is the liveness signal (dead files are pruned), and per-room `room-<hex>.log` files of newline JSON records with `origin`. A 20 ms `on_tick` in the existing serve loop tails each room from its cursor, skips own records, applies remote messages/deletes, and skips and logs corrupt lines; no new threads and no Redis. Bounds: 64 process files, 256 room files, and 65536 bytes per room bus file (compacted to the newest lines under 32768 bytes plus the new record when full), so one slow reader cannot grow a bus file without limit. `/healthz` adds `pid` (new native `io::process_id()`), `started_at`, `seq_read`, `connections`, `bus_enabled`, `bus_lock_healthy` and `bus_lock`; if another process holds the bus lock past the 50 ms probe, `status` becomes `degraded` and `bus_lock` names the timeout. `scripts/test_cluster.mjs` (`npm run test:cluster`, in `npm test`, **33 checks**) starts two real processes on two ports against one `--data` directory: login on A accepted by a socket on B, cross-process message latency measured **21 ms maximum** locally (under 100 ms), a **20-message concurrent burst** from both processes delivered complete in **40 ms** with **20 unique seqs** and zero corrupt lines, SIGKILL keeps B serving and prunes A's bus file, restart replays history, a corrupt bus line is skipped and logged, 40 large messages keep the room bus file at or below 65536 bytes, and a held bus lock makes health `degraded` then recover. `test_persist` is now **43 checks** (log records, append-only 205 messages, replay cap 200), `test_security` 271, `test_auth` 205, `test_ops` 122. Docs updated in `docs/chat.html`, `docs/deploy.html` (nginx sticky vs non-sticky, why no Redis, what it cannot do), `docs/auth.html`, `docs/ws.html`; spec chapter 32 + mirror; DECISIONS D-0103, D-0104; version 0.56.0. Honest limits: message order is guaranteed only by the log `seq` (live frames do not carry it), presence is only local members plus the bus process files, log growth bounded in v0.57 by size rotation and `velith chat-gc` (no time expiry), and the bus is a single-machine design, not shared storage across hosts (no NFS, no multi-host clustering). A killed process drops only its own sockets and clients reconnect and replay history.
- WebSockets and the production server (v0.44.0, v0.48.0): `stdlib/ws.vel`
  (`std/ws`) implements RFC 6455 in Velith, shared by server and client:
  SHA-1/base64 accept, version 13 only, `Connection`/`Upgrade` validation,
  one `Sec-WebSocket-Protocol`, 7/16/64-bit frame lengths, masking rules,
  text/binary/continuation fragmentation with a 1 MiB default cap, control
  frames <= 125 bytes, ping/pong, close code + reason, strict UTF-8 and
  fail-closed close codes (`1002`/`1007`/`1009`/`1000`). `std/http` adds
  `http::websocket(req)` and `server.ws("/ws", handler)` on the keep-alive
  server (plain and HTTPS). In v0.45 every peer has a non-blocking outbound
  queue: plain sockets queue frames, TLS sockets queue ciphertext from
  `ts::tls_server_encrypt`, and `ws_flush` writes only sockets reported
  writable by `net::poll_write` (`POLLOUT`) using `net::try_write_bytes` with
  an O(1) partial-write offset. The cap is configurable with
  `server.ws_queue_cap(frames, bytes)` (default 64 frames / 256 KiB) and
  overflow discards the queue, closes the slow peer with `1008 send queue
  full` and logs it without stalling healthy clients. Origin checking is on
  before the `101`: absent Origin is allowed, the Host host name and matching
  localhost are allowed, `server.ws_origin_allowed([...])` adds exact
  origins/bare hosts/`"*"`, and other origins get `403 origin not allowed`.
  `ws::connect(url, headers)` is a synchronous `ws://`/`wss://` client with
  full certificate checks and no bypass (`connect_with_trust` accepts a local
  trust store); Wasm wss fails with E0401 naming the native-only call. Browser
  Wasm pages use `web::ws_open`, `web::ws_send_text`, `web::ws_send_binary`,
  `web::ws_close` and `web::ws_ready_state` with live closures; the
  playground has a `ws` preset that says it needs a local server.
  `examples/chat-server/main.vel` serves the UI at `/`, JSON `/healthz`
  (`status`, `connections`, `rooms`, `messages`, `persisted`) and `/ws`
  (rooms and the last 200 messages per room replayed from the append-only
  `<data>/chat-log.jsonl` with `--data <dir>` or `VELITH_CHAT_DATA`, default
  `.velith-chat`, locked appends, legacy `chat-state.json` imported once,
  optional TLS; multiple processes on one host share the log and fan out
  through `<data>/chat-bus/`).
  `demos/chat.vel` compiles to `docs/chat.html` with rooms, name entry,
  messages, status, reconnect, keyboard send and an honest cannot-connect
  state; it says plainly that history survives a restart and where it is
  stored. `scripts/test_ws.mjs` (`npm run test:ws`, in `npm test`, **48
  checks**) covers two clients in one room, history, rename, close 1000 +
  reason, ping/pong, binary echo, wss with a generated cert, protocol
  failures, Origin allowed/refused/absent/allowlist, `/healthz` plain and
  HTTPS, and the slow-client scenario: three clients, one paused reader,
  23 x 128 KiB fills, healthy broadcast in **23 ms / 23 ms** (asserted
  < 100 ms) and slow peer close `1008`.   `scripts/test_persist.mjs`
  (`npm run test:persist`, in `npm test`, **43 checks**) kills the real chat
  server with `SIGKILL` and restarts it on the same `--data` directory: checks
  `chat-log.jsonl` records, the append-only log keeping all 205 bulk messages,
  replay capping each room at the last 200, restored accounts/sessions/rooms
  and no `.tmp` left. `scripts/test_cluster.mjs` adds 33 checks with two real
  processes sharing one data directory.
  `docs/ws.html` and `docs/deploy.html` are the rail pages; the deploy story
  ships real `deploy/nginx/velith-chat.conf`, `deploy/systemd/velith-chat.service`
  and `deploy/Dockerfile` files with a captured transcript
  (`examples/chat-server/transcript.txt`, 2026-12-22) of a Velith HTTPS
  server plus curl and a wss client; nginx, systemd and Docker rows are marked
  UNVERIFIED because those tools are absent in the capture environment.
  Limits: nginx/Docker/systemd unverified here, Origin checking is not
  authentication (absent Origin is allowed), multi-process chat works on one
  host only (ordering only by log `seq`, presence only local plus bus process
  files, log rotation and gc exist on one host since v0.57 but there is no time
  expiry, no shared storage across hosts or NFS),
  no permessage-deflate, no HTTP/2 or HTTP/3, no SSE, single-threaded poll
  loop per process with the shared 64-connection cap, one subprotocol only,
  and self-signed certificates are local only.
- RSA signing, stale-docs guard and RSA DKIM/certificates (v0.55.0): `std/sig` gains `rsa_sign_pkcs1_v1_5` with SHA-256/384/512 digest info prefixes and `rsa_sign_pss` with SHA-256 and salt 32, using the existing Montgomery exponentiation, and parses PKCS#8 and PKCS#1 (`RSAPRIVATEKEY`) RSA keys from PEM, refusing keys under 2048 bits and moduli that do not match the private key; RSA key generation in Velith is deliberately not added (use OpenSSL or another tool; `velith cert --key rsa` generates RSA only for local certificates). `scripts/test_rsasign.mjs` (79 checks) proves published/known-answer vectors, round trips through `std/sig` verifiers and Node `crypto.verify`, byte-for-byte PKCS#1 agreement with Node `crypto.sign`, flipped-byte failures, refusals and RSA certificates accepted by Node TLS. `std/dkim` selects `a=rsa-sha256` when the configured key is RSA and keeps `ed25519-sha256` as the default; the pure-Velith verifier accepts both. `velith cert --key rsa` / `--type rsa` makes an RSA 2048 certificate chain; `std/tls_server` signs RSA-PSS SHA-256 CertificateVerify and a Node TLS 1.3 client accepts it. `docs/email.html` Deliverability now states RSA is supported, key generation is external and no real provider was tested. Stale v0.52..v0.54 claims on `ops.html`, `email.html`, `auth.html`, `signatures.html`, `tls.html`, `crypto.html`, `https-server.html` and spec chapters were rewritten to honest current limits, and `check_site` now fails on a short exact forbidden-phrase list (`held during SMTP`, `no DKIM signing`, `no suppression list`, `no passkeys` outside Wasm context, `audit log is not tamper-evident` outside the truncation caveat) naming the page and phrase. Spec chapter 31 + mirror, DECISIONS D-0099..D-0102, CHANGELOG, PROGRESS, TASKS and `compiler/tests/v055.test.ts`; `scripts/test_dkim.mjs` 140 checks, `scripts/test_email.mjs` 92 checks, `scripts/test_tls_server.mjs` 77 checks. Honest limits: RSA signing in pure Velith is not constant-time or side-channel hardened, PSS uses a deterministic salt, RSA key generation is external, no real mail provider was tested, no remote audit anchor, no SMS recovery, single-process chat, no HTTP/2.
- DKIM signing and suppression (v0.54.0): pure-Velith `std/dkim` signs outgoing mail with ed25519-sha256 (RFC 6376/8463), `c=relaxed/relaxed`, fixed `h=from:to:subject:date:message-id` plus `content-type` when present, relaxed body canonicalization with empty-body and trailing-CRLF rules; `velith dkim-key --domain <domain> [--selector velith] [--out dir]` writes a mode-600 PKCS#8 Ed25519 key and prints the DNS TXT `v=DKIM1; k=ed25519; p=<base64>` (bare 32-byte key); chat flags `--dkim-key`, `--dkim-domain`, `--dkim-selector` (and `VELITH_DKIM_*`) sign every outgoing message through `smtp_send_dkim` and fail closed on a missing, unreadable or wrong-type key with one failed job, masked log and `dkim_sign_failed` audit; pure-Velith verifier `dkim_verify_message` used only by tests; locked `<data>/suppression.json` records permanent SMTP 5xx and permanent DSNs (4xx never suppresses), skips future sends and drops queued jobs with reason `suppressed`, logs/audits masked addresses, and admins view/clear entries at `/admin/suppression` (CSRF, audited); `docs/email.html` Deliverability section has exact DKIM/SPF/DMARC DNS records, commands and an UNVERIFIED no-real-provider note; `scripts/test_dkim.mjs` (124 checks) plus `scripts/test_email.mjs` (89 checks), spec chapter 30, DECISIONS D-0094..D-0098. Honest limits: no RSA DKIM, no BIMI, no ARC, no DMARC report parsing, suppression local to one data directory, audit chain local with no remote anchor.
- Passkeys, audit hash chain and email-change warning (v0.53.0): pure-Velith strict CBOR decoder `std/cbor` and ES256 P-256 WebAuthn verifier `std/webauthn` with typed errors (attestation `none`, origin/RP ID/challenge/flags/signature/counter rules, synced passkey 0+0 allowed, other algorithms refused); passkeys stored public-only in locked atomic `<data>/passkeys.json`; 32-byte single-use 5-minute challenges stored as hashes in `tokens.json` bound to account and ceremony; `/account/passkeys` list/register-options/register-finish/delete with CSRF, Origin, verified email and recent 15-minute session; passwordless `/login/passkey` with typed username or usernameless and a "Use a passkey instead" button on the 2FA step; `/passkey.js` progressive enhancement with plain fallback; last-passkey deletion warns clearly; audit `audit.jsonl` entries now carry `prev` and `hash` = SHA-256 over the canonical entry without `hash`, rotation keeps the chain from `.1`, and new `velith audit-verify [--data <dir>]` reports the first broken link or tampered entry with exit 1; `/admin/audit` states the chain and the honest limit (local, tail truncation not detectable); email change enqueues a warning mail to the old address naming the new address with no tokens or secrets; `scripts/test_passkeys.mjs` (157 checks), spec chapter 29, docs `auth.html`/`ops.html`/`email.html`. Honest limits: ES256 only, no attestation/AAGUID checks, counter rule is not clone detection, audit tail truncation not detectable, no email recovery beyond password/verified email.
- Hardening for the chat server (v0.52.0): verified-email gate (unverified accounts can sign in, open `/account` and post CSRF-protected rate-limited generic audited `/verify-email/resend`, but chat pages show a plain check-inbox page and `WS /ws` gets 403 until verified; accounts unverified after `--unverified-expire-days`, default 7, are refused login with a clear audited message; `--allow-unverified-chat` is a test-only override); breached-password check at signup, change and reset using the HIBP Pwned Passwords k-anonymity range API over HTTPS (only the 5-char SHA-1 prefix leaves the server, suffix compared locally, 1500 ms timeout) with an offline common-password list and fail-open fallback; mail worker claims one job under the lock as `inflight` with `--mail-lease-ms` (default 30000 ms), releases the lock during SMTP I/O, reacquires to record, and reclaims expired leases; 5xx records `smtp_code`/short reason, DSN blocks appended to `--bounce-file` mark the matching job failed, admin `/admin/mailq` Retry/Drop (CSRF, audited); Origin/Referer check on state-changing POSTs on top of CSRF; `/admin` marks configured `--admin` and own role fixed so self or configured admins cannot be demoted; `scripts/test_hardening.mjs` (72 checks), spec chapter 28, `docs/ops.html`/`auth.html`/`email.html` updates. Honest limits: incoming bounces must be appended to `--bounce-file`; no outgoing DSN, suppression list or DKIM signing; breach check fails open to the small offline list when the API is unreachable; audit log remains local and not tamper-evident.
- Operations for the chat server (v0.51.0): email verification and reset tokens live in locked, atomic `<data>/tokens.json` (SHA-256 hashes only, pruned on load, capped at 512, single-use consume under lock so two processes have exactly one winner, restart-safe); outgoing mail is persisted in locked `<data>/mailq.json` with a serve-loop `on_tick` worker, exponential backoff for transient 4xx/connection errors (1 m, 5 m, 25 m, 125 m; capped attempts), permanent 5xx marked failed and not retried, job/byte caps, masked logs, and admin-only `/admin/mailq`; local append-only `<data>/audit.jsonl` with a single `.1` rotation, admin-only escaped `/admin/audit`, no secrets and a plain statement that it is local and not tamper-evident; per-device `/account/sessions` listing with user-agent family and CSRF revoke that also drops pending 2FA challenges; admin `/admin/2fa-reset` clearing TOTP/recovery and revoking sessions; admin `/admin/role` for regular accounts; `scripts/test_ops.mjs` (122 checks), `docs/ops.html`, spec chapter 27. Honest limits: the audit log is local and editable by the file owner; the queue lock is held during SMTP I/O; configured admins stay fixed.
- Email accounts, std/smtp and encrypted TOTP secrets (v0.51.0): native `std/smtp` (`stdlib/smtp.vel`) sends real mail over implicit TLS (465) or STARTTLS (587) on the existing `std/tls_client` with the shipped CA bundle, full certificate and hostname checks, refusing plaintext unless `allow_insecure` is set explicitly; greeting/EHLO capabilities/STARTTLS upgrade/AUTH PLAIN or LOGIN/MAIL FROM/RCPT TO/DATA/QUIT, dot-stuffing, CRLF, multiline reply codes, timeouts and typed errors (connect, TLS, auth, rejected recipient, transient 4xx vs permanent 5xx). The message builder adds From/To/Subject/Date/Message-ID/MIME-Version/Content-Type text/plain charset=utf-8 and rejects `\r`/`\n` in header values; a file transport records mail for offline development and tests. Wasm gives E0401 (native only). Chat server: signup collects a validated lowercased email never shown to other users; unverified accounts can log in with a clear verify state; a single-use 24 h token stored only as SHA-256 and bound to account+email is sent as a link; GET renders a CSRF-protected confirm POST so mail scanners cannot consume it, POST marks verified; resend is limited (5/15 min IP, 3/15 min user). `/forgot` always answers generically (no enumeration, shared limits), reset tokens are single use and valid 60 min, hashed at rest, and success revokes every other session, rotates the CSRF token and stores an Argon2id password; change email requires verification at the new address and invalidates the old verification. Logs mask addresses (`a***@example.com`) and never contain tokens, passwords or mail bodies. TOTP secrets are AES-256-GCM encrypted at rest (`enc:v1:`) under a separate `<data>/totp.key` mode 600 generated on first run, never logged, account name as AAD; plaintext secrets migrate on load; losing the key locks out 2FA (documented with backup/rotation steps). `users.json` v5, `scripts/test_smtp.mjs` (57 checks), `scripts/test_email.mjs` (83 checks), `test:2fa` extended to 74 checks, `docs/email.html` rail page, `docs/auth.html` updates and spec chapter 26. Honest limits: no bounce handling, no DKIM/SPF advice beyond a note, no queue or retry daemon, single-process in-memory token store. See `docs/email.html` and `docs/spec/26-email-accounts-smtp.md`.
- Argon2id passwords and TOTP two-factor auth (v0.49.0): new password records are Argon2id v1.3 (RFC 9106) at m=64 MiB, t=3, p=1, 16-byte salt, 32-byte tag in PHC format (`$argon2id$v=19$m=65536,t=3,p=1$<salt>$<hash>`), implemented natively (`crypto::argon2_native`, `stdlib/argon2.vel`) with RFC 9106 id/i/d vectors and reference argon2-cffi known answers; measured about 140–190 ms/hash and 66,816 KiB peak RSS; PBKDF2 records still verify and rehash to Argon2id on next login. `std/crypto` adds SHA-1 and HMAC-SHA1; `stdlib/totp.vel` implements TOTP RFC 6238 (SHA-1/SHA-256 vectors, base32, 30 s, 6 digits, +/-1 skew, per-account replay gate, otpauth URI, recovery helpers); `stdlib/qr.vel` is a pure-Velith QR encoder/SVG renderer (ECC M, versions 1–9) pinned to a Python qrcode fixture and decoded with jsQR during development. Chat server: `/account/2fa` enrolment with secret, QR `/account/2fa/qr.svg` and code confirm, 10 single-use recovery codes shown once and stored only as salted SHA-256 hashes, `/account/2fa/disable` requiring password plus current code or recovery code, two-step `/login/2fa` with a 5-minute pending guest session, shared strict attempt limits, clear logs and `users.json` v4. Docs `auth.html` adds Argon2id/2FA sections and fixes the protected-vs-not table for phones (stacked cards under 620 px; `check_site` now rejects squeezed tables on every docs page). Honest limits remain: no email verification, no password reset yet, recovery codes are the only way back in, and the phone/email story is still missing. See `docs/auth.html` and `docs/spec/25-argon2-2fa.md`.
- Safe for the public internet (v0.48.0): every plain and HTTPS response now carries the strict CSP (`default-src 'none'; style-src 'self'; script-src 'self'; img-src 'self' data:; form-action 'self'; base-uri 'none'; frame-ancestors 'none'`), `X-Content-Type-Options: nosniff`, `Referrer-Policy: no-referrer`, `X-Frame-Options: DENY` and a minimal `Permissions-Policy`; `std/http` servers gained a server-level `add_header` map and wildcard fallback. The chat UI uses external `/app.css` and `/app.js` (no inline scripts or styles) and a real Chromium load records zero CSP violations. HSTS `max-age=300` is sent only over TLS or a trusted loopback `X-Forwarded-Proto: https`; `--https-redirect` is opt-in and returns `301 https://host/path?query`; nothing is enforced by default. Login lockout and per-IP limits moved to a shared, restart-safe `<data>/ratelimit.json` under `io::lock_file` with atomic writes, expired-bucket pruning and a 512-entry cap (signup 8/60 s per IP, login attempts 20/60 s per IP, 5 failures/15 min lockout, general requests 300/60 s per IP, per-user WebSocket messages 10/10 s with a `status:429 code:rate_limited retry_after` frame, log line and open socket). Admins come from repeatable `--admin <username>` and/or `--admin-file <path>`; `users.json` v3 stores `role`, `banned` and `last_seen`; `/admin` is admin-only and lists accounts and recent messages with escaped values, stating plainly that there is no appeal flow; the local audit log is not tamper-evident. Admins can ban/unban (ban revokes all sessions, blocks login with 403 and closes old/new WebSockets), delete a single message from live history and `chat-state.json`, and read role/created/last-seen. New `scripts/test_security.mjs` (`npm run test:security`, 252 checks) covers headers on pages/static/health/404 over plain and HTTPS, HSTS/redirect rules, shared limits across two processes and restart, prune 1100 -> 512 buckets (65,573 bytes), WS rate refusal without dropping, non-admin 403, ban/unban/delete persistence and admin-page escaping. `docs/auth.html` has a plain "what is protected now / what is still not" table, spec chapter 24 covers moderation, and honest limits remain: email verification, password reset, 2FA and Argon2id are still missing and come next. See `docs/auth.html`.
- Safer accounts, CSRF, escaping, lifecycle and shared sessions (v0.48.0):
  `std/auth` adds per-session CSRF tokens (`generate_csrf_token`,
  `verify_csrf_token` with constant time compare, `session_csrf`,
  `rotate_session`, guest sessions) and `std/http` adds `escape_html`
  (`& < > " '` only) and `csrf_field`. The chat server puts a hidden token on
  every rendered form and requires it on `/signup`, `/login`, `/logout` and
  the new `/account/password`, `/account/logout-all`, `/account/delete`
  POSTs; a mismatch gets `403`, a logged reason and no state change; login
  rotates the token. SameSite=Lax stays a second layer, not a substitute.
  Usernames are 3–20 chars of `a-z 0-9 _ -`; signup answers the same generic
  page for free and taken names and no longer logs in automatically. All
  rendered names, rooms and messages are HTML-escaped (a `<script>` username
  is rejected; a seeded legacy one renders escaped). Change password proves
  the current password, rehashes and revokes other sessions; log out
  everywhere revokes all; delete account proves the password and removes the
  account, sessions, memberships and its messages. New `std/io`
  `lock_file`/`unlock_file` (`flock`, timeout, clear errors) guards a shared
  atomic `<data>/sessions.json` (sessions + CSRF tokens; `users.json` keeps
  accounts and memberships), so a restart keeps logins and two chat processes
  on one data directory agree on sessions; when the lock is held the server
  fails closed and recovers. See `docs/auth.html`, deploy guide and spec
  chapter 23.
- Accounts, cookies and forms (v0.46.0): `std/http` parses a `Cookie` header
  into a map (`request.cookie(name)`, `parse_cookie_header`) and builds
  `Set-Cookie` with `http::cookie(name, value)` (`HttpOnly`, `Secure`,
  `SameSite=Lax|Strict`, `Path`, `Domain`, `Max-Age`), validates attributes,
  and supports multiple `Set-Cookie` lines via `with_cookie`; it parses
  `application/x-www-form-urlencoded` bodies with a size cap (default 16384),
  strict percent decoding, `+` as space, UTF-8 validation and repeated keys
  (`request.form(cap)`, `Form.first/values/count/has`). Malformed input gives a
  clear `400` and a logged reason. New `stdlib/auth.vel` (`std/auth`):
  PBKDF2-HMAC-SHA256 with a 16-byte random salt from `random_bytes`, stored as
  `pbkdf2-sha256$<iterations>$<salt hex>$<hash hex>` (default 210000
  iterations, native C fast path via `crypto::pbkdf2_hmac_sha256_native`),
  unknown algorithms/formats rejected, constant-time verify,
  `VerifyResult.needs_rehash` when iterations are below the default and a
  rehash-on-login path; 256-bit base64url session tokens (43 chars) stored
  only as their SHA-256, store with written 24 h sliding idle and 7-day
  absolute lifetimes, cleanup, single/all-session destroy; per-IP plus
  per-username rate limiter (default 5 failures in 15 min -> 15 min lockout)
  with expiry, reset rules and real lockout. New native `net::peer_addr` fills
  `Request.remote_addr`. `examples/chat-server/main.vel` is now an
  account-backed app: signup/login pages from the same binary, session cookie
  on HTTP and on the WebSocket handshake, accounts/sessions/memberships in
  atomic `<data>/users.json`, names tied to accounts, guests read only (`log
  in to post`), per-room membership, logout revokes an open socket, restart
  keeps accounts, sessions and history, `/healthz` adds `accounts` and
  `sessions`. The old anonymous quick-try with a chosen guest name was
  dropped. `scripts/test_auth.mjs` (`npm run test:auth`, in `npm test`, **107
  checks**) covers PBKDF2 vectors, wrong password, tampered hash, unknown
  formats, timing (30 ms vs 30 ms), token guessing (200/200 rejected),
  sliding/absolute expiry, lockout, Wasm E0401, the full HTTP + raw WebSocket
  flow, restart with accounts/sessions and rehash-on-login; measured restart
  loaded 2 ms, kill-to-verified 72 ms, HTTP lockout `401,401,401,401,429` with
  `Retry-After: 900`. `test:http` grows to 99 assertions, `test:ws` to 51
  checks, `test:persist` to 39 checks. New rail page `docs/auth.html` (what is
  protected, what is NOT, beginner checklist before the open internet), linked
  from the rail and deploy/ws/https-server/chat; spec chapter 23 plus updated
  chapter 22; `deploy/nginx/velith-chat.conf` overwrites `X-Forwarded-For`
  with `$remote_addr` and sends `X-Forwarded-Proto $scheme` (Secure cookie
  behind TLS termination). Limits at v0.46 were addressed in v0.47 and v0.48
  (CSRF tokens, shared sessions, shared rate limits, security headers and
  admin moderation); what remains missing is listed in `docs/auth.html`:
  email verification, password reset, 2FA and Argon2id are still absent.
- Cryptography (v0.36): `std/crypto` (`stdlib/crypto.vel`) is pure Velith on
  C and Wasm for SHA-256 (`sha256`, `sha256_hex`, `sha256_bytes_hex`),
  HMAC-SHA256 (`hmac_sha256`, `hmac_sha256_hex`), `constant_time_eq`,
  standard base64 (`base64_encode`, `base64_decode` with clear errors and
  padded/unpadded input), hex (`hex_encode`, `hex_decode`),
  `bytes_from_string`, X25519 (`x25519_public`, `x25519_shared`, RFC 7748,
  low-order points rejected), AES-128-GCM and AES-256-GCM
  (`aes_gcm_encrypt`/`aes_gcm_decrypt` plus `aes128_gcm_*`/`aes256_gcm_*`,
  12-byte nonce, 16-byte tag, AAD, bad tag rejected), HKDF-SHA256
  (`hkdf_extract`, `hkdf_expand`, `hkdf_sha256`, RFC 5869) and
  PBKDF2-HMAC-SHA256 (`pbkdf2_hmac_sha256`, RFC 7914). Bytes are `List<Int>`
  values 0..255 because `String` is UTF-8 text and Velith has no raw
  byte-string type. `random_bytes(n)` reads the OS (`/dev/urandom`, limit
  1 MiB) and is native only: `import std::crypto` compiles on Wasm, pure
  functions run there, and a real `random_bytes` call gives E0401.
  `npm run test:crypto` (also part of `npm test`) checks **207 assertions**
  against published FIPS 180-4 SHA-256, RFC 4231 HMAC-SHA256, RFC 4648
  base64/hex, RFC 7748 X25519, NIST SP 800-38D AES-GCM (TC1-4 and TC13-16,
  including authentication failures), RFC 5869 HKDF cases 1-3 and RFC 7914
  PBKDF2 vectors, exact error messages, native `random_bytes` and demo
  values, on native and Wasm. `docs/crypto.html` shows the vector tables,
  the live Wasm demo (PBKDF2-HMAC-SHA256 password record
  `velith-pbkdf2-sha256$2000$salt$hash`; the old v0.35
  `velith-sha256$1000$...` format is legacy; HMAC-SHA256 API request signer)
  and the native transcript in `examples/crypto/transcript.txt`. Velith is
  `std/crypto` also adds SHA-384 (`sha384`, `sha384_hex`, `sha384_bytes_hex`,
  FIPS 180-4 vectors in `npm run test:x509`), SHA-512 (`sha512`, `sha512_hex`,
  `sha512_bytes_hex`) and HMAC-SHA512 (`hmac_sha512`, `hmac_sha512_hex`) in
  pure Velith, checked by `npm run test:sig` against FIPS 180-4 boundaries and
  RFC 4231 cases. Velith is still not a complete TLS client: v0.37 adds
  `std/tls` with the record layer and handshake messages, v0.38 adds `std/sig`
  signature verification, v0.39 adds `std/x509` certificate parsing,
  hostname/validity checks, chain verification and PEM/DER trust stores, and
  v0.40 adds `std/tls_client`, a real TLS 1.3 client over `std/net` verified
  against local Node TLS 1.3 servers (not public internet servers yet), with
  no `https://` in `std/http`. No SHA-1, no Argon2/scrypt and no secure memory
  zeroing. See `compiler/tests/v035.test.ts` and `compiler/tests/v036.test.ts`.
- TLS 1.3 handshake layer (v0.37): `std/tls` (`stdlib/tls.vel`) is pure Velith
  on top of `std/crypto` with no network code: TLSCiphertext framing, inner
  content type and optional padding, nonce = IV XOR sequence, per-direction
  sequence numbers that fail closed instead of wrapping, alerts including
  `close_notify`, and typed errors with no partial plaintext on tag failure;
  the SHA-256 key schedule with exact `tls13 ` labels (early, derived,
  handshake, c/s handshake traffic, master, c/s application traffic, exporter
  and resumption master, resumption PSK, finished key and `verify_data`);
  ClientHello, ServerHello and HelloRetryRequest, EncryptedExtensions,
  Certificate, CertificateVerify, Finished, NewSessionTicket and KeyUpdate
  codecs; supported_versions, supported_groups, signature_algorithms,
  key_share (X25519 and secp256r1 codec), server_name, ALPN and a
  pre_shared_key decode stub; transcript hash with HRR `message_hash`.
  `npm run test:tls` (also part of `npm test`) checks **181 assertions**
  against RFC 8448 section 3 (simple 1-RTT) and section 5 (HelloRetryRequest),
  including byte-for-byte encrypted records, Finished for both sides and
  negative record tests. `docs/tls.html` shows the decoded trace and CSS state
  machine. v0.38 adds `certificate_verify_input`, `server_certificate_verify_input`
  and `client_certificate_verify_input` for the RFC 8446 section 4.4.3 signed
  bytes, tested in `npm run test:sig`; Certificate and CertificateVerify stay
  opaque in the codec. v0.39 adds the separate `std/x509` module for
  certificate parsing, hostname/validity checks, chain verification and
  trust-store loading; the low-level codec keeps Certificate and
  CertificateVerify opaque. Not covered: handshake certificate/signature
  wiring inside `std/tls` itself, P-256 key_share wiring (P-256 ECDH exists
  in `std/sig`), PSK resumption handshake, KeyUpdate state and AES-GCM usage
  limits and HTTPS in `std/http`. `compiler/tests/v037.test.ts` checks the
  docs and wiring.
- Signature verification (v0.38): `std/sig` (`stdlib/sig.vel`, import as
  `std::sig`) is pure Velith on C and Wasm with big integers as little-endian
  base-2^16 limbs and Montgomery multiplication for odd moduli. It verifies
  Ed25519 (RFC 8032 section 5.1.7, tests 1, 2, 3 and a 1024-byte message, plus
  rejection of bad lengths, non-canonical S/R, off-curve keys, small-order keys
  and R and wrong messages), ECDSA P-256 over SHA-256 (RFC 6979 and NIST CAVP
  vectors, strict DER or raw 64-byte r||s, negative r/s range and DER tests),
  RSA-PSS with SHA-256 and salt 32, and RSA PKCS#1 v1.5 with SHA-256 (2048 and
  3072-bit Node-generated keys, wrong padding/salt/message/tampered and
  modulus below 2048 rejected). It adds P-256 scalar multiplication, public
  key derivation, ECDH (RFC 5903) and point validation, the strict TLS
  SignatureScheme allow-list (0x0403, 0x0807, 0x0804, 0x0809, 0x0401) with
  `verify_dispatched`, and the RFC 8448 section 3 CertificateVerify check.
  `npm run test:sig` (also in `npm test`) reports **249 checks** on native and
  Wasm (124 outputs each) and prints per-operation timings (Ed25519 69 ms
  native / 155 ms Wasm; ECDSA 57 / 117; P-256 ECDH 44 / 87; RSA-PSS 2048
  18 / 38; RSA-PSS 3072 39 / 77; PKCS#1 2048 18 / 36). `docs/signatures.html`
  has the plain-language explanation, worked vectors, TLS code points, timing
  table and honest status. v0.39 adds RSA PKCS#1 SHA-384 and SHA-512
  verification (`rsa_pkcs1_verify_sha384`/`rsa_pkcs1_verify_sha512`) for X.509
  certificate signatures. Limits: verification only (no signing), X.509
  parsing/trust store live in `std/x509`, wired into the handshake by
  `std/tls_client` (v0.40) but not by `std/tls`, no P-384/P-521 or TLS
  SHA-384/512 schemes, no SHA-1, and the big-integer code is not constant-time
  and must not be used for private-key operations. `compiler/tests/v038.test.ts`
  checks the docs and wiring.
- X.509 certificates (v0.39): `std/x509` (`stdlib/x509.vel`, import as
  `std::x509`) is pure Velith on C and Wasm. A strict DER reader accepts
  definite-length TLV only and rejects indefinite or non-minimal lengths/tags,
  leading-zero lengths, length overruns, trailing bytes and nesting beyond 16
  with `Result` errors and no panics. Certificate parsing covers version,
  serial, inner/outer signature algorithm OID, raw issuer/subject DER, strict
  UTCTime/GeneralizedTime validity, SubjectPublicKeyInfo (RSA with NULL
  params, EC P-256 named curve, Ed25519) and extensions basicConstraints
  (CA/pathLen), keyUsage, extendedKeyUsage (serverAuth), subjectAltName
  (dNSName and iPAddress; malformed values rejected), SKI and AKI. Certificate
  signatures use the TBS algorithm and require outer == inner: RSA PKCS#1 v1.5
  SHA-256/384/512 on 2048+ bit keys, ECDSA P-256 SHA-256 and Ed25519. Hostname
  matching is ASCII-only (non-ASCII IDNA rejected; ASCII A-labels matched as
  raw bytes), exact or one left-most whole-label wildcard, no partial/multi
  label or `*.*` wildcards, wildcard suffix needs at least two labels,
  iPAddress SAN match, and no CN fallback at all. Validity uses a caller
  supplied Unix time and explicit clock skew. Chain verification takes leaf
  first (max 8 certs), matches issuer/subject DER, requires CA on issuers and
  rejects a CA leaf, honours pathLen, verifies every link, prefers AKI/SKI
  matching issuers and otherwise tries candidates, and trusts a root only
  because the exact certificate is in the caller's PEM/DER trust store (no
  hardcoded roots, no accept-anything). `testdata/x509/` commits a small
  OpenSSL test PKI (root, intermediate, leaf, ECDSA P-256, Ed25519, RSA
  SHA-384/512 and negative fixtures) plus real public DER roots (ISRG Root X1,
  GTS Root R1, DigiCert Global Root G2). `npm run test:x509` (also in
  `npm test`) checks 313 assertions on native and Wasm. `docs/tls.html#x509`
  shows a parsed chain and honest limits. Still missing: CRL/OCSP revocation,
  P-384/P-521 and ECDSA SHA-384/512 certificates, name constraints,
  Certificate Transparency, signing/key generation and handshake wiring.
  `compiler/tests/v039.test.ts` checks the docs, testdata and wiring.
- Network server loop (v0.34): `std/net::poll(fds, timeout_ms) ->
  Result<List<Int>, String>` waits on a list of socket descriptors and returns
  the readable ones; invalid sockets give `net::poll: invalid socket`, timeout
  returns an empty list, and on Wasm a call gives E0401 while `import
  std::net` still compiles. `std/http`'s `srv.serve()` now accepts new
  connections while older ones are still sending, using one single-threaded
  poll loop (no threads, no async syntax). Each connection still carries one
  request with `connection: close`, and there are still no chunked bodies or
  WebSockets. At most 64 connections stay open; a new client at the cap gets a
  JSON 503 (`{"error":"server busy: too many open connections"}`) and is
  closed. A client with no activity for 5 s is closed by the read timeout; a
  slowloris client can still hold a slot until then. The real test
  (`npm run test:http`) stalls a slow client, fires 20 parallel requests that
  all return 200 with correct JSON in about 10 ms, finishes the slow client
  with 200, and checks the 65th connection gets 503: **32 requests, 97
  assertions, 0 failed**. See `compiler/tests/v034.test.ts`. Limits: no TLS,
  no async syntax, one request per connection, no HTTP/1.1 chunked bodies, no
  WebSockets; response writes are blocking for a completed request. Phone rail
  chips now share one non-wrapping, non-shrinking rule (`white-space: nowrap`,
  `flex: 0 0 auto`) so every page's rail stays one scrolling line at 390 px;
  `scripts/check_site.mjs` checks the rule.
- Networking (v0.33): `std/net` is a native-only TCP API with no
  dependencies (`connect`, `connect_timeout`, `listen`, `accept`, `read`,
  `write`, `write_all`, `set_timeout`, `close`) returning `Result` values,
  closing file descriptors on error paths, plus pure Velith `SocketAddr`,
  `socket_addr` and `parse_addr("host:port")`. On Wasm, `import std::net`
  compiles but a socket call is refused with E0401. `std/http`
  (`stdlib/http.vel`) is plain Velith on `std/net` and `std/json`: it parses
  request lines and headers, routes by method and path with JSON 404/405
  answers, sends responses with status, headers and body (JSON helpers
  included), and always closes after one request (`connection: close`). The
  client offers `get` with headers and timeout plus `get_json`. The example
  server `examples/server/main.vel` serves an in-memory todo API (`GET /todos`,
  `POST /todos`, `GET /health`); `npm run test:http` builds it, starts it on a
  free port, sends real requests with Node `fetch`, checks JSON, 404 and bad
  JSON 400, then stops it cleanly (10 requests, 28 assertions, 0 failed).
  `docs/server.html` shows the transcript, the source, how to run
  `velith run examples/server`, and says plainly that GitHub Pages cannot host
  a server, so it is a walkthrough. Limits: no TLS, one request per
  connection, no HTTP/1.1 chunked bodies, no WebSockets. See
  `compiler/tests/v033.test.ts`.
- Everyday stdlib for apps (v0.32): `std/time` gives `now_ms`, `now_secs`,
  `elapsed_ms`, `elapsed_secs`, pure Velith date helpers (`days_from_date`,
  `date_from_days`, `weekday`, `iso_date`, `split_duration`, `pad_left`,
  `pad2`) and native-only `sleep_ms` (Wasm reports E0401 for a call, not an
  import). `std/math` is a built-in module with `sqrt`, `pow`, `exp`, `log`,
  `log10`, `sin`, `cos`, `tan`, `floor`, `ceil`, `round`, `trunc`, `min`,
  `max`, `clamp`, `abs`, `sign`, `hypot` and constants `PI` and `E`, with the
  same results on C and Wasm. `std/format` is pure Velith over decimal text:
  `format_fixed`, `format_thousands`, `format_grouped`, `format_percent`,
  `group_digits` and `round_half_up`, so `0.1 + 0.2` prints `0.30` and
  `2.675` rounds to `2.68`. The money app (`demos/money.vel`,
  `docs/money.html`) is a loan and savings calculator with keyboard entry, a
  result panel, a month-by-month table, custom scrollbars, phone layout and
  localStorage inputs. See `compiler/tests/v032.test.ts`.
- Lexer and parser with line and column positions and clear errors.
- Built with Velith gallery and made page (v0.29): `docs/built.html` shows
  every real app and example in the repository with one plain description,
  source files, compiled size read from real build output, features, live
  link and what it proves. `scripts/build_built.mjs` regenerates
  `docs/built-data.js`; `scripts/check_site.mjs` checks that it is fresh and
  that entries without a live link say why. The gallery is linked from every
  site header next to Learn and Start. `docs/made.html` is a nearly empty
  HTML file whose whole interface (header, rail, cards, list and footer) is
  built at run time by `demos/made.vel` through the web DOM module, and
  `scripts/build_demos.mjs` rebuilds `docs/demos/made.wasm`.
- Editor intelligence and server client (v0.31): `velith lsp` adds
  compiler-backed `textDocument/completion` (keywords, built-in types and
  functions, local/parameter/nested/module functions, struct/enum names, enum
  variants, list/map/set/option/result methods after a dot and `web::`, `io::`,
  `json::`, `math::`, `tensor::`, `text::` members, each with a kind),
  `textDocument/hover` (types, function/method signatures and one-line doc
  comments) and `textDocument/definition` (structs, enums, variants,
  functions, methods, locals, parameters and imported symbols across files).
  The VS Code extension runtime `editors/vscode/extension.js` (plain CommonJS,
  no npm dependencies) spawns `velith lsp`, stops/restarts on
  `velith.server.enabled` or `velith.server.command` changes, shows server
  diagnostics, forwards completion/hover/definition/formatting and shows one
  clear message when the binary is missing. Version labels on every page are
  checked against `compiler/package.json`; `docs/built.html` renders its
  version from generated `VELITH_BUILT.version`. See
  `scripts/test_lsp.mjs` (203 assertions on real temporary multi-file
  projects, including rename edits, cross-file references, signature help,
  document symbols, unsaved buffers and broken files),
  `compiler/tests/v030.test.ts` and `compiler/tests/v031.test.ts`.
- Editors and language server (v0.30): `editors/vscode` is a plain VS Code
  extension folder with no build step and no dependencies. It adds the `velith`
  language id, links `.vel` files, highlights keywords, types, struct/enum/impl
  names, function and method names, strings with escapes and interpolation,
  numbers, comments, `#[test]` attributes and the operators `-> => ? ::`, and
  ships language configuration and snippets (`fn`, `struct`, `enum`, `match`,
  `for`, `if let`, `test`). `velith lsp` runs a language server over
  stdin/stdout: `didOpen`, `didChange` and `didClose` publish real compiler
  diagnostics (code, message, line, column, help), and
  `textDocument/formatting` returns the formatter output as one `TextEdit`.
  `docs/editors.html` lists both and their limits.
- First-class generic functions (v0.28): a generic function can be stored,
  passed and returned as a function value. Give explicit type arguments with
  `::<...>` (`let f = map::<Int>`) or let the expected function type infer
  them at the assignment or call site (`let f: fn(Int) -> Int = identity`).
  A generic function value that cannot be resolved keeps E0326, and the
  message names the exact type arguments to add with a fixed example. Works
  on C and Wasm.
- Shared-state closures (v0.28): when a nested function or anonymous function
  assigns to an outer `var`, that variable is boxed into a heap cell shared
  by the outer scope and every closure over it, so two closures see each
  other's writes. Read-only captures still copy by value; assigning to a
  captured `let` or parameter stays E0318. Mutable cells use the existing
  reference-counting and cycle-collection rules, so long loops stay flat and
  closure/cell cycles collect on C and Wasm.
- Option/Result ergonomics (v0.28): `unwrap_or`, `map`, `map_err`,
  `and_then`, `ok_or`, `is_some`, `is_none`, `is_ok` and `is_err` on both
  back ends, usable with `?` (for example `lookup(xs, i).ok_or("missing")?`).
- Real apps: the budget demo uses a generic function value
  (`for_each_indexed::<Expense>`) and a `visit` closure that mutates captured
  `total`, `count` and `shown` cells in its render loop.
- Modules: `import name` and `import name as alias` load `.vel` files next
  to the importer; top-level functions, structs and enums are exported;
  cycles and missing files/exports give E0406. A multi-file project builds
  from its root file in the CLI and both back ends.
- Projects and manifests (v0.13): `velith.toml` has `name`, `version`,
  `entry` and `[dependencies]`. `velith new <name> [--template cli|web|lib]`
  creates a starter project with `velith.toml`, `src/main.vel` (or
  `src/lib.vel`), a README, and for `web` an `index.html` plus `velith.js`
  loader plus `serve.mjs`; it refuses a non-empty folder and prints the exact next commands.
  `velith new --list` lists the templates with one line each. `velith init
  <name>` remains as the minimal hello project. `scripts/install.sh` installs
  the compiler from a release archive into `~/.velith/bin` on Linux and
  macOS; `scripts/install.ps1` does the same on Windows (UNVERIFIED-WINDOWS)
  and writes `$HOME\.velith\bin\velith.cmd`. `velith run --wasm` runs a
  program with only Node.js through the Wasm back end; plain `velith run`
  falls back to Wasm with a clear note when no C compiler is found, and
  `--no-wasm-fallback` turns that off. `velith build`, `velith run` and
  `velith check` read the closest manifest when no file is given and write
  native builds to `dist/<name>` (`.wasm` with `--target wasm`). Local path
  dependencies use `greet = { path = "../lib" }`; `import greet` loads that
  package's entry and `import helper` searches its entry folder. Broken,
  missing or cyclic manifests give E0407 with the manifest location.
- Packages (v0.18, `docs/spec/08-package-manager.md`, D-0041): `velith.lock`
  records exact versions, sources, SHA-256 checksums and a `lock_hash`;
  `velith build`/`run`/`check` honor it and fail with E0408 when the
  manifest and lockfile disagree. Dependencies can be path, git (`tag`,
  `rev` or `branch`, locked to a commit) or registry semver ranges (`^`,
  `~`, comparisons, `*`, `||`). Resolution handles transitive deps, picks
  the highest matching version, reports conflicts with each requester and
  detects cycles (`dependency cycle: a -> b -> a`). `velith add <name>[@range]`
  edits the manifest, resolves and reports lock changes; `velith update`
  re-resolves; `velith install` restores locked packages into
  `~/.velith/cache` (or `VELITH_HOME`), never inside the project, and is
  idempotent. `velith publish` validates name, strict semver version, license,
  registry-only deps and version-not-taken, packs source files only (never
  build output) and records the release in a git-backed JSON registry
  (`registry/index.json` plus `registry/packages/*.tar.gz` in this repo).
  `velith search <term>` and `velith info <name>` read the index. Two real
  packages (`velith-text` 1.0.0, `velith-stats` 1.1.0) and
  `examples/packages/report` use the workflow; `examples/packages/transcript.txt`
  is a real captured session and `docs/packages.html` shows the index live.
  The registry is a git-backed static index, not a hosted service. v0.25 adds
  `velith remove [--dev] <name>` (removes manifest entry, lock entry and
  unused cached files; refuses when another package still needs it and names
  that package), `[dev-dependencies]` (`velith add --dev`/`remove --dev`;
  project-only, never resolved for a dependent package), lockfile version 2
  with `dev = true` and automatic version 1 migration, `velith login` and
  `velith logout` (token in `~/.velith/config/credentials`, mode 600, never
  in the project), publish requiring a saved token, running `velith test` in
  the package folder first and offering `--skip-tests` with a warning, and
  pre-release versions (`1.2.0-rc.1`) selected only when a range asks for one
  or `--pre` is passed. Foreign pip/npm/cargo packages, mirrors and multiple
  versions of one package name are still not built.
- Error handling (v0.15): `Result<T, E>` (`Ok`, `Err`) and `Option<T>`
  (`Some`, `None`) built-in enums with payloads, usable in return types,
  struct fields, list elements and `match`; `expr?` propagates `Err`/`None`
  in matching return types with E0327/E0301 suggestions otherwise;
  `unwrap()` and `expect(message)` report the file and line on failure;
  `panic(message)` stops with `panic: <message>` and exit 1 on native, and in
  Wasm logs through the console and throws into the page error state.
  Formatter, linter and tests support them; `docs/spec/16-error-handling.md`
  is the reference and `docs/errors.html` teaches five examples.
- Collections (v0.16): `Map<K, V>` and `Set<T>` built-in hash collections
  with reference semantics on C and Wasm (`docs/spec/17-collections.md`,
  D-0039). `Map::new()` and `Set::new()` take `String`, `Int` or `Float`
  keys (other key types are E0328 with a help line); Map methods are
  `insert`, `get` (`Option<V>`), `get_or`, `remove` (`Option<V>`),
  `contains`, `length`, `is_empty`, `clear`, `keys` and `values`; Set methods
  are `add`, `remove` (`Bool`), `contains`, `length`, `clear` and `to_list`.
  `keys()`, `values()` and `to_list()` are insertion-ordered lists; use
  `for key in map.keys()`, or build pairs as `List<(K, V)>` and destructure
  with `for (key, value) in pairs` (v0.19 tuples). Wasm map/set drop frees
  the table arrays and contained heap values; memory stays flat over 100,000
  create/insert/remove/drop iterations. Formatter and linter support the new
  types and methods.
- Language completeness (v0.19, `docs/spec/02-syntax.md`, `03-types.md`,
  `12-methods-and-functions.md`, `17-collections.md`): tuples with two or more
  slots (`(T1, T2)`, `(a, b)`, fields `.0`/`.1`, signatures, print, `==`),
  destructuring in `let`/`var`/`for` with nested patterns and `_` (E0329 for
  arity, E0301 for slot type); deep `==`/`!=` and `hash` on lists, maps (order
  independent), sets and tuples; struct `Map`/`Set` keys with required
  `hash() -> Int` and `eq(other) -> Bool` methods (E0328 names the missing
  method); anonymous `fn (x: Int) -> Int { ... }` expressions with captures,
  bound method references, built-in values and arbitrary callee calls; Wasm
  cycle collection with a long flat-memory test. `docs/language-v019.html`
  shows examples with runnable playground links and the **Map and Set** preset
  uses all three new language features.
- Native memory (v0.17, `docs/spec/18-native-memory.md`, D-0040): C reference
  counting frees heap strings, lists, maps, sets, closures and captured
  environments, enum payloads and structs that hold them; a trial-deletion
  cycle collector frees recursive list/map/closure cycles at block exits and
  program exit. The counting-allocator leak harness in `npm test` checks
  strings, lists, maps, sets, closures, enums, cycles, JSON and the todo CLI,
  plus a 1,000,000-iteration create/drop stress case (peak 432 bytes, final
  0 live bytes). Since v0.19 the Wasm back end also collects reference cycles
  with a generated trial-deletion collector; a 12,000-cycle loop stays at one
  Wasm memory page (v019 test).
- `std/io` (v0.13, native C back end and native CLI only; v0.15 Result
  returns): `read_file -> Result<String, String>`, `write_file ->
  Result<Bool, String>`, `append_file`, `file_exists`, `remove_file`,
  `make_dir`, `list_dir`, `args`, `env`, `read_line`, `print` and `eprintln`.
  `print` writes to stdout and `eprintln` to stderr, both without an added
  newline. `import std::io`, `import std/io` and `import io` all work. The
  Wasm back end supports `io::args()` through the `io_args` host import
  (v0.27), so the `cli` template runs with `velith run --wasm` and receives
  program arguments; files, stdin and environment calls still need native
  builds and fail with E0401.
- `std/json` (v0.13, C and Wasm; v0.15 `parse` Result): `stdlib/json.vel` is
  pure Velith with an `enum Json` for null, bool, number, string, array and
  object. Functions: `parse -> Result<Json, String>` (error text is `<reason>
  at byte N`), `serialize`, `get`, `set`, `get_index`, `set_index`,
  `array_push`, `length`, `null_value`, `boolean`, `number`, `integer`,
  `string`, `object`, `array`, `as_string`, `as_bool`, `as_number`, `as_int`.
  Wrong typed get/set has a clear runtime error. Since v0.22 parse and
  serialize scan bytes with `byte_at` and build text with `std::text::Builder`
  instead of allocating a string per character.
- `std/format` (v0.32, pure Velith, C and Wasm): `format_fixed`,
  `format_thousands`, `format_grouped`, `format_percent`, `group_digits` and
  `round_half_up`; decimal-safe rounding from `from_float` text.
- `std/math` (v0.32, built-in, C and Wasm): the numeric functions listed in
  the v0.32 bullet above plus `PI` and `E`; the older math built-ins stay.
- `std/time` (v0.32, C and Wasm): wall clock, elapsed helpers and pure date
  helpers; `sleep_ms` is native only.
- `std/net` (v0.33/v0.34, native only): low-level TCP sockets (`connect`,
  `connect_timeout`, `listen`, `accept`, `read`, `write`, `write_all`,
  `set_timeout`, `poll`, `close`) returning `Result`, plus `stdlib/net.vel`
  `SocketAddr`, `socket_addr`, `parse_addr` and `text()`. `poll(fds,
  timeout_ms)` returns the readable descriptors as `Result<List<Int>, String>`.
  On Wasm an import compiles and a call (including `poll`) gives E0401.
- `std/crypto` (v0.36, v0.38 adds SHA-512/HMAC-SHA512, v0.39 adds SHA-384, C and Wasm, pure Velith; `random_bytes` native only):
  byte lists are `List<Int>` 0..255; `bytes_from_string`, `sha256`,
  `sha256_hex`, `sha256_bytes_hex`, `hmac_sha256`, `hmac_sha256_hex`,
  `constant_time_eq`, `base64_encode`, `base64_decode`, `hex_encode`,
  `hex_decode`, `x25519_public`/`x25519_shared` (RFC 7748, low-order
  rejection), `aes_gcm_encrypt`/`aes_gcm_decrypt` and `aes128_gcm_*`/
  `aes256_gcm_*` (12-byte nonce, 16-byte tag, AAD, bad tag rejected),
  `hkdf_extract`/`hkdf_expand`/`hkdf_sha256` (RFC 5869),
  `pbkdf2_hmac_sha256` (RFC 7914) and `random_bytes(n) ->
  Result<List<Int>, String>` from the OS (`/dev/urandom`, limit 1 MiB).
  Also `sha384`, `sha384_hex`, `sha384_bytes_hex` (tested in `npm run test:x509`),
  `sha512`, `sha512_hex`, `sha512_bytes_hex`, `hmac_sha512` and
  `hmac_sha512_hex` (tested in `npm run test:sig`). Tested against FIPS 180-4,
  RFC 4231, RFC 4648, RFC 7748, NIST SP 800-38D, RFC 5869 and RFC 7914
  vectors; limits: no TLS client by itself (certificate parsing/trust store
  live in `std/x509`, signatures in `std/sig`), no ChaCha20-Poly1305, no
  SHA-1, no Argon2/scrypt.
- `std/tls` (v0.37, C and Wasm, pure Velith on `std/crypto`, no network):
  record layer (`record_state`, `record_encrypt`, `record_decrypt`,
  `record_encrypt_at`, `record_decrypt_at`, `record_nonce`,
  `record_close_notify`, `record_send_alert`, `record_fatal_alert`,
  `decode_alert`), SHA-256 key schedule (`hkdf_expand_label`,
  `derive_secret`, `early_secret`, `derived_secret`, `handshake_secret`,
  `master_secret`, traffic-secret helpers, `finished_key`, `verify_data`,
  `traffic_keys`, resumption/exporter helpers), handshake codecs
  (`encode_*`/`decode_*` for ClientHello, ServerHello, EncryptedExtensions,
  Certificate, CertificateVerify, Finished, NewSessionTicket, KeyUpdate),
  extension helpers and the transcript + HRR `message_hash` functions.
  v0.38 adds `certificate_verify_input`, `server_certificate_verify_input`
  and `client_certificate_verify_input`. Tested by `npm run test:tls` against
  RFC 8448 (181 assertions), and the CertificateVerify input and signature
  against RFC 8448 section 3 in `npm run test:sig`. Limits: no certificate
  parsing, no signature wiring inside `std/tls` (verification is in
  `std/sig`, certificates and trust store in `std/x509`; the live handshake
  wiring is in `std/tls_client` v0.40), no P-256 key_share wiring,
  pre_shared_key decode stub only, no KeyUpdate key rotation or AEAD usage
  limits, no sockets and no `https://` in `std/http`.
- `std/sig` (v0.38, C and Wasm, pure Velith): `ed25519_verify`,
  `p256_public_key_from_private`, `p256_ecdh`, `ecdsa_p256_verify_sha256`,
  `ecdsa_p256_verify_digest`, `ecdsa_p256_verify_digest_rs`,
  `rsa_pss_verify_sha256`, `rsa_pss_verify_sha256_salt`,
  `rsa_pkcs1_verify_sha256`, `PublicKey` and constructors,
  `tls_sig_scheme_supported`, `tls_sig_scheme_name`, `verify_dispatched`.
  Also `rsa_pkcs1_verify_sha384` and `rsa_pkcs1_verify_sha512` (v0.39, for
  X.509 certificate signatures). Tested by `npm run test:sig` (249 checks,
  native and Wasm). Limits: verification only, X.509 parsing/trust store live
  in `std/x509`, not constant-time for private-key use.
- `std/x509` (v0.39, C and Wasm, pure Velith): `parse_der_certificate` /
  `parse_der_certificate_hex`, strict DER `der_read_tlv` / `der_validate`,
  `certificate_verify_signature`, `certificate_verify_signature_by`,
  `certificate_valid_at`, RFC 6125 `match_hostname` and `match_ip_address`,
  `parse_ipv4`, `load_trust_store_pem` / `load_trust_store_der`,
  `verify_certificate_chain` and `verify_server_certificate`. Uses
  `std::sig` for RSA PKCS#1 SHA-256/384/512, ECDSA P-256 SHA-256 and Ed25519;
  supports RSA/EC P-256/Ed25519 SPKI, basicConstraints, keyUsage,
  extendedKeyUsage serverAuth, DNS/IP SAN, SKI/AKI and max depth 8. Tested by
  `npm run test:x509` (313 checks) against `testdata/x509/` and real public
  roots; limits: no CRL/OCSP, no P-384/P-521, no name constraints; wired into
  live handshakes by `std/tls_client` v0.40, not by `std/tls`.
- TLS 1.3 client (v0.40): `std/tls_client` (`stdlib/tls_client.vel`, import as
  `std::tls_client`, native only) is the first real TLS 1.3 client over
  `std/net`. `tls_client_options(connect_host, port, server_name, trust_pem,
  trust_der, unix_time, skew_seconds, timeout_ms)` builds options;
  `tls_client_connect(opts) -> Result<TlsClientConnection, String>` runs the
  handshake: ClientHello (TLS 1.3 only, `TLS_AES_128_GCM_SHA256`, X25519
  key_share, SNI for DNS names, ALPN `http/1.1`, signature schemes 0x0403,
  0x0807, 0x0804, 0x0401), strict ServerHello validation, X25519 key
  exchange, encrypted EncryptedExtensions/Certificate/CertificateVerify/
  Finished, mandatory `std/x509` chain verification against the caller's PEM
  or DER trust store with hostname/IP SAN, caller time + skew and leaf-key
  checks, `std/sig::verify_dispatched` over
  `server_certificate_verify_input`, server Finished MAC verification, real
  client Finished, application traffic secrets, application data and
  `close_notify`; then `tls_client_send`/`tls_client_send_text`,
  `tls_client_read`/`tls_client_receive`, `tls_client_read_to_close`,
  `tls_client_close`, `tls_client_peer_closed`, `tls_client_records_sent`,
  `tls_client_records_received` and `tls_client_scheme_name`. Fails closed on
  unoffered version/suite/group/scheme, missing/duplicate/out-of-order
  messages, changed ServerHello/transcript, bad record MAC, plaintext after
  ServerHello (except the exact compatibility ChangeCipherSpec), alerts,
  truncation, bad lengths and records over 16640 bytes. HelloRetryRequest is
  handled only for X25519 (other groups give a clear Err); NewSessionTicket is
  validated and ignored; KeyUpdate is refused with a clear Err. `std/net`
  also gains byte-safe `read_bytes(fd, max)` and
  `write_all_bytes(fd, bytes)` so NUL bytes survive. On Wasm, building a
  program that uses TLS networking gives E0401 saying TLS networking and
  `std/net` need the native target. `npm run test:tlsclient` (also in
  `npm test`, native only, skips cleanly in Wasm-only runs) checks **152
  assertions** against real Node `tls.createServer` TLS 1.3 servers with
  fresh OpenSSL RSA-PSS, ECDSA P-256 and Ed25519 certificates, IPv4 SAN and
  DER trust store, plus failure cases: empty trust store, wrong hostname,
  expired certificate, TLS 1.2-only server refused, close mid-handshake,
  plaintext alert and a relay tampering the encrypted Certificate record in
  flight. Real transcript: `examples/tls-client/transcript.txt`;
  `docs/tls.html#client` shows the captured session and failure list. v0.40
  limits fixed in v0.41.0: public HTTPS tests, `https://` in `std/http`,
  P-256 HelloRetryRequest, KeyUpdate rotation and AES-GCM usage limits. Still
  open: no CRL/OCSP revocation, no P-384/P-521 TLS key exchange, no PSK
  resumption/0-RTT, no client certificates, no IPv6 server_name in the
  client and one blocking connection at a time. `compiler/tests/v040.test.ts`
  checks the v0.40 docs and wiring.
- HTTPS client (v0.41): `std/http` now makes real `https://` requests on
  native builds over `std/tls_client` and `std/net`. `https_get(url,
  trust_store_pem_or_path)` and `https_get_default(url)` run GET;
  `https_post`/`https_post_default` and
  `https_request(method, url, headers, body, opts)` support POST with headers
  and body; `https_options`/`https_options_default` plus
  `https_with_timeout`, `https_with_redirects`,
  `https_with_max_response_bytes`, `https_with_user_agent` and
  `https_with_pin` build options; `https_get_pinned` and
  `https_get_default_pinned` add a leaf SPKI or certificate SHA-256 pin.
  The client splits the URL into host/port/path, writes `Host` including a
  non-default port, follows redirects with method rules and a limit (default
  10, maximum 20), decodes `Transfer-Encoding: chunked`, `Content-Length`
  and close-delimited bodies, caps headers at 64 KiB and responses at 4 MiB
  by default (options allow up to 8 MiB), caps request bodies at 1 MiB,
  times out (default 15 s), and returns clear `https:` `Err` values for TLS
  failures, bad status lines, oversized responses, timeouts, empty trust
  stores, pin mismatches and redirects to `http://` (HTTPS downgrade refused;
  there is no option to disable certificate checks). `ClientResponse` adds
  `final_url`, `redirects`, `cipher_suite`, `group`, `cert_subject`,
  `cert_issuer`, `chain_length`, `cert_sha256`, `spki_sha256`, `bytes_sent`,
  `bytes_received` and `elapsed_ms`.
  Trust store: `stdlib/ca-bundle.pem` ships 113 real CA certificates from
  `https://curl.se/ca/cacert.pem` (Mozilla CA data `Thu Dec 3 04:12:02 2026
  GMT`, fetched 2026-12-22), generated by `node
  scripts/update_ca_bundle.mjs` with source/date/count in the header. No
  roots are hardcoded; replace the file, set `VELITH_CA_BUNDLE`, or pass PEM
  text/path. The default lookup checks `VELITH_CA_BUNDLE`, then
  `stdlib/ca-bundle.pem`, `../stdlib/ca-bundle.pem`,
  `../../stdlib/ca-bundle.pem`, then
  `$HOME/.velith/share/velith-0.46.0/stdlib/ca-bundle.pem`. An empty trust
  store or missing bundle is refused before any connection. `std/x509` also
  verifies P-384 ECDSA SHA-384/512 certificate signatures (needed for public
  P-384 chains such as example.com); TLS key exchange remains X25519/P-256.
  TLS gaps: P-256 `key_share` answers a secp256r1 HelloRetryRequest over
  `std/sig::p256_ecdh`; server KeyUpdate is processed and rotates keys
  (sending a response update when requested); `tls_client_key_update` sends
  a client update; automatic rekeying happens at 2^20 records by default
  (configurable with `tls_client_set_rekey_limit`) and before the AES-GCM
  per-key ceiling of 2^24.5 full-size records. Unoffered groups, schemes,
  suites and versions still fail closed; Wasm builds that use TLS networking
  still give E0401. `scripts/test_https.mjs` (`npm run test:https`, also in
  `npm test`, native only) live-tests `https://example.com/` ("Example
  Domain"), `https://jsonplaceholder.typicode.com/todos/1` (JSON fields), a chunked server
  (`httpbin.org/stream/1`, fallback `httpbingo.org`), a redirect chain
  (`/redirect/2`), an explicit bundle path, empty trust store, HTTP
  downgrade refusal, SPKI pin success/mismatch and five badssl.com refusals
  (expired, wrong host, self-signed, untrusted root, TLS 1.2-only). It prints
  URL, suite/group, cert subject, chain length, result, bytes and time; when
  offline (`--skip-network`, `--offline`, `VELITH_SKIP_NETWORK=1` or
  `VELITH_SKIP_HTTPS_NETWORK=1`) or when a host is unreachable it reports
  SKIP plainly and never fakes a pass. On 2026-12-22 badssl.com refuses TLS
  1.3 with a plaintext `handshake_failure` alert before ServerHello, so the
  live refusals stop at the handshake; certificate-specific expired, wrong
  host, self-signed and untrusted-root refusals with a TLS 1.3 server are
  covered by local Node tests in `scripts/test_tls_client.mjs` (252 checks).
  `tls_client_key_update`/rekey/usage-limit behavior is covered there too.
  Real CLI transcript: `examples/https-get/transcript.txt` (example.com,
  api.github.com/zen, badssl refusals and a pin mismatch).
  `docs/https.html` shows the transcript, trust-store story, negatives,
  replace/pin guide and honest limits. Limits: no HTTP/2, no P-384/P-521
  TLS key exchange (P-384 certificate signatures are verified only for
  chains), no revocation (CRL/OCSP), no IPv6 host names, no proxy support,
  no cookie jar, no PSK resumption/0-RTT, no client certificates, no
  gzip/deflate decompression and one blocking connection at a time.
  `compiler/tests/v041.test.ts` checks the docs, tests and wiring.
- HTTPS server (v0.42): `velith cert` / `velith cert self-signed` writes a
  self-signed localhost certificate and key in PEM (`cert.pem`/`key.pem` by
  default; released in v0.42.0; SANs `localhost`, `127.0.0.1`, `::1` plus repeatable `--host`;
  P-256 or Ed25519 with `--type`; 30 days by default; random serial;
  `basicConstraints CA:false`, `keyUsage digitalSignature`, EKU
  `serverAuth`; refuses overwrite without `--force`; prints paths, SANs and
  leaf SHA-256 fingerprint; private key mode `0600`). `std/sig` gains Ed25519
  signing (RFC 8032), deterministic ECDSA P-256 signing (RFC 6979, SHA-256),
  PEM/DER private-key parsing for Ed25519 PKCS#8 and EC P-256 PKCS#8/SEC1,
  clear errors for unknown curves/lengths/encrypted/RSA keys, and a
  private-key/certificate SPKI match check. RSA PKCS#1 v1.5 SHA-256 signing
  was not implemented in v0.42; RSA private keys were refused with a clear
  error (superseded in v0.55: RSA signing, RSA certificates and RSA DKIM are
  supported).
  `std/tls_server` (native only, pure Velith over blocking `std/net`) is a
  strict TLS 1.3 server: ClientHello validation (version, random, session-id
  echo, offered suites, SNI, supported_groups, key_share,
  signature_algorithms, ALPN), X25519 and P-256 key shares plus
  HelloRetryRequest, `TLS_AES_128_GCM_SHA256` only, signature scheme only
  when offered and signable (0x0403 ECDSA P-256 or 0x0807 Ed25519),
  EncryptedExtensions, Certificate, CertificateVerify and Finished with
  client-Finished verification, application data both ways, `close_notify`,
  KeyUpdate send/receive, ALPN `http/1.1` only when offered, and fail-closed
  handling of bad MAC, reorder, duplicates, plaintext after ServerHello
  (compatibility CCS allowed), oversize records and post-handshake
  renegotiation. `std/http` adds `HttpsServer` with
  `https_server(host, port, cert_path, key_path)` + `.route(...)` +
  `.serve()`, `https_serve(port, cert_path, key_path, handler)` and
  `https_serve_on(...)`, reusing plain HTTP parsing and responses, the
  64-connection cap and the 5 s read timeout, with clear startup errors for
  unreadable cert, bad key or key/cert mismatch; Wasm builds fail with
  E0401 naming the native-only call. `npm run test:httpsserver`
  (`scripts/test_tls_server.mjs`, **77 checks** in v0.55, native only) drives real
  Velith TLS servers from real Node `tls.connect` clients: P-256, Ed25519 and
  RSA (v0.55) certs, SNI/ALPN, 200 over TLS, KeyUpdate with rotated keys, 131072-byte
  body, 40000-byte POST echo, raw HelloRetryRequest and forced failures
  (untrusted cert, wrong hostname, expired cert, key/cert mismatch, tampered
  Finished, unsupported ALPN, renegotiation attempt, bad files), plus plain
  HTTP unchanged and Wasm E0401. `examples/https-server/` holds the program,
  generated cert/key and a real `examples/https-server/transcript.txt` (curl -v TLS 1.3, leaf
  subject/fingerprint, 200 and body; a Node `tls.connect` second request; a
  different-CA curl refusal). `docs/https-server.html` gives the three
  commands, per-OS local trust steps, API, transcript and an honest
  "what it is NOT" list: not public hosting, no ACME/Let's Encrypt, no
  client certificates, no HTTP/2, no session resumption, no OCSP stapling, no
  wildcard issuance, no RSA signing in v0.42 (superseded in v0.55); self-signed means other machines will
  not trust it. `npm run test:sig` now runs **321 checks** including RFC 8032
  and RFC 6979 vectors and private-key parsing. Spec chapter 15 covers
  issuing local certificates; chapters 06/07/13/14 are updated.
- Keep-alive and `velith serve` (v0.43): the plain and HTTPS servers in `std/http` now handle several HTTP/1.1 requests, one after another, on one connection. Keep-alive is the default (sequential requests, no pipelining); `http::server_once` and `http::https_server_once` keep the old one-request-per-connection path (`examples/server` uses `server_once` so the v0.34 transcript stays valid). Idle connections close after 5 s, the 64-connection cap stays, `connection: close` from a client is honored, responses use `Content-Length` or chunked framing, malformed requests fail closed with a JSON 400 and a clear `http: malformed request:` / `https: malformed request:` log line, and SIGINT/SIGTERM closes open connections and the listener through `std/net::interrupted()`. New `velith serve [dir]` (native only; `--wasm` / `--target wasm` fail with E0401) serves static files on `127.0.0.1:8080` by default with `--port`, `--host`, `--tls`, `--cert`, `--key`, `--index` (default `index.html`), `--no-index`, `--gzip`, `--log`, `--quiet` and `--cors` (off). `--tls` with no cert/key generates `.velith/cert.pem` and `.velith/key.pem` with the `velith cert` code path and prints the leaf SHA-256 plus the exact `curl --cacert .velith/cert.pem https://localhost:<port>/` line. Path safety refuses raw `..`, encoded `%2e%2e`, encoded slashes `%2f`/`%5c`, NUL `%00`, literal backslashes, invalid encoding and symlinks that resolve outside the root, returning 400 with a clear message; directory listings are never generated and `--no-index` disables the index file. Static responses have correct Content-Type for html/css/js/json/wasm/svg/png/jpg/webp/ico/woff2/txt/md/pem, ETag and Last-Modified, 304 for If-None-Match/If-Modified-Since, identical HEAD headers with no body, single byte ranges 206 with Content-Range and 416 for unsatisfiable ranges, a site `404.html` page, 405 for other methods (OPTIONS 204 only with `--cors`), and `--gzip` only for compressible types when `Accept-Encoding: gzip` is sent, with `Vary: Accept-Encoding`, never for ranges, and with the size saving in the log line (method, path, status, bytes, duration, tls=yes/no; no headers or query values). `scripts/test_serve.mjs` (`npm run test:serve`, in `npm test`) starts real `velith serve` processes on loopback and makes real Node `http`/`https` requests: **127 checks**, covering 200, 404, 405, HEAD, 304 after ETag/If-Modified-Since, 206/416, keep-alive reuse on one socket (same client port, reused socket, `connection: keep-alive`), gzip on/off/ranges/non-compressible types and the logged saving, raw and encoded traversal attempts plus an escaping symlink, CORS, `--quiet`, TLS with a generated certificate and matching leaf fingerprint, HTTPS keep-alive, the 5 s idle timeout closing a socket, SIGINT closing an open connection, and `--wasm` E0401. `examples/serve-site/` is a real site (`index.html`, `style.css`, `app.js`, `logo.svg`, `tiny.wasm`, `404.html`) with a real `transcript.txt` captured on 2026-12-22 (start log, `curl -sv --cacert .velith/cert.pem https://localhost:8443/` showing ALPN `http/1.1`/`using HTTP/1.x` and `Connection: keep-alive`, `curl -I` 304, `curl -r 0-99` 206, traversal 400, gzip `1448->781 (46% saved)`, SIGINT log) and a real browser screenshot at `docs/assets/serve-local-https.png`. New rail page `docs/serve.html` links from the rails, `https-server.html`, `https.html`, `server.html` and `index.html`. Limits: local only, no ACME/Let's Encrypt, no HTTP/2, no compression for ranges, no caching proxy, no virtual hosts, no CGI, no process manager, single-threaded event/poll loop so one slow client can hold the loop, no directory listing, no auth; self-signed certificates stay local. `compiler/tests/v043.test.ts`; spec chapter 20 and chapters 06/07/13/14 updated and mirrored.

- `std/http` (v0.33/v0.34/v0.42/v0.43, native only, pure Velith): `Request`, `Response`,
  `Route`, `Server` and `ClientResponse`; request line/header/body parsing,
  method and path routing, response and JSON helpers, `srv.serve()` with a
  single-threaded poll loop, bounded connections (64, JSON 503 when full), a
  5 s idle timeout and keep-alive by default since v0.43 (sequential
  requests, no pipelining; `server_once` keeps one request per connection),
  and client `get`/`get_simple`/`get_json` with headers and timeout. Limits (server):
  single-threaded poll loop, bounded connections, a slowloris client can hold
  a slot until the timeout, no TLS in the plain server, no async syntax, no
  chunked request bodies, no WebSockets; response writes are blocking. v0.41
  adds the native-only `https://` client path described above (URL split, TLS
  1.3 via `std/tls_client`, chunked/Content-Length/close response decode,
  redirects, caps, timeout and a replaceable trust store). v0.42 adds the
  native-only HTTPS serving path described above (`HttpsServer`,
  `https_server`/`https_serve`, TLS 1.3 via `std/tls_server`). v0.43 adds
  keep-alive to both servers and `https_server_once`; `velith serve [dir]`
  uses its own native Node static server in `compiler/src/serve.ts` on the
  same certificate generator.
- `std::text` (v0.22, C and Wasm): `Builder { parts: List<String> }` with
  `push(text)`, `push_char(ch)`, `push_int(n)`, `push_float(n)`,
  `to_string()` and `length()`. `Builder` appends parts and joins once in
  `to_string`, so long loop-built strings avoid copying the whole result on
  every step. Also available as `text::Builder` via `import std::text`.
- Type checker with local inference: return types, `let` types, integer
  literals that become `Float` when a `Float` is expected.
- `if` used as an expression (`let x = if a { 1 } else { 2 }`) with both
  branches required and type-checked to the same type.
- Nested functions inside a block; a nested function that reads an outer
  variable captures it by value when the closure is made. Captured bindings
  are read-only (assigning gives E0318).
- Structs (value semantics), struct methods `fn (p: Point) len() -> Float`
  called as `p.len()` (v0.11), enums with `match` (exhaustive), enums as
  struct fields and in lists (v0.11), `List<T>` (shared handle, runtime
  bounds check), generic functions by monomorphization.
- Function values with the type `fn(T, ...) -> R`: pass, return, store in
  lists and struct fields, and call them like named functions (v0.11).
  Closures capture outer variables by value; Wasm frees closures and their
  captured values with reference counting. `map(xs, f)`, `filter(xs, pred)`
  and `fold(xs, init, f)` work on `List<T>` on both back ends (v0.11).
  `sort_by(xs, less)` takes a comparator function value and is stable.
- Standard library built-ins (v0.12, no import): strings `split`, `join`,
  `trim`, `replace`, `contains`, `index_of`, `starts_with`, `ends_with`,
  `upper`, `lower`, `parse_int`, `parse_float`, `parse_int_or`,
  `parse_float_or`, `char_at`, `slice`, `from_int`, `from_float`,
  `from_codepoint`; lists `pop`, `insert`, `remove_at`, `index_of`,
  `contains`, `find`, `sort`, `sort_by`, `reverse`, `slice`; math `abs`,
  `floor`, `ceil`, `round`, `min`, `max`, `pow`, `sqrt`, `random(seed)`.
  `index_of`, `contains` and `slice` work on `String` and `List` by first
  argument type. `sort` supports Int, Float and String elements; `sort_by`
  works for any element type. `random(seed)` is pure and gives the same value
  on C and Wasm.
- Strings: literals, `+` concatenation, `==`/`!=`, `len`, `str`/`to_string`,
  the v0.12 string built-ins above, and interpolation (`"total: {x}"`) with
  `\{` and `\}` for literal braces.
- Built-ins: `len`, `str`, `to_string`, `int`, `float`, `assert`, `push`,
  `map`, `filter`, `fold`, `panic`, plus the v0.12 string, list and math
  built-ins. `parse_int(s)` and `parse_float(s)` return `Result` since v0.15;
  `parse_int_or(s, default)` and `parse_float_or(s, default)` keep the old
  non-failing behavior. `assert(cond)` and `assert(cond, "message")` report
  the line and message on both back ends (v0.8).
- Built-in `web` DOM module for Wasm (D-0027): `import web` gives `by_id`,
  `create`, `append`, `set_text`, `set_attr`, `get_attr`, `get_value`,
  `set_value`, `on`, `clear_children` and `log`. Handles are real `i64`
  integers mapped to DOM elements by the small `velith.js` loader; event
  handlers call exported Wasm functions by name with no argument or one
  `Node` target, or a function value `fn() -> Unit` / `fn(Node) -> Unit`
  (v0.12). Function values may capture outer locals; state between clicks
  uses a shared `List<T>` cell changed with `push`, `insert`, `remove_at` or
  `pop`. The loader calls the event target (`ev.target`, else the bound
  node) and drops the old closure when the same node and event get a new
  handler; 100,000 rebinds keep Wasm memory flat. Wasm imports are
  `env.web_*` and only used ones are linked. v0.14 adds browser storage
  (`web::storage_available`, `storage_get`, `storage_set`, `storage_remove`,
  `storage_clear`), network `web::fetch(url, on_done, on_error[, timeout_ms])`
  with a default 10000 ms timeout, and timers (`set_timeout`, `set_interval`,
  `clear_timeout`, `clear_interval`). v0.15: `on_done(body: String) -> Unit`
  receives 2xx bodies and `on_error(message: String) -> Unit` handles
  network errors, timeouts and non-2xx HTTP responses (`HTTP <status>:
  <body>`). Fetch callbacks and timer callbacks keep their captures alive
  until they run and are dropped afterwards; JSON from `fetch` goes into
  `std/json` (`parse` returns `Result`). The C back end rejects `web` with
  E0401.
- Tensors (`import tensor`, v0.9): `Tensor` is a struct with a contiguous
  `List<Float>` buffer and a `List<Int>` shape. Constructors `zeros`, `ones`,
  `filled`, `from_list`, `variable`; element-wise `+ - * /` and `add`,
  `sub`, `mul`, `div`; scalar multiply; `matmul`; `relu`, `sigmoid`, `tanh`;
  `sum`, `mean`; `transpose`, `reshape`; `shape`, `item`, `to_float`,
  `shape_text`. Static shape mismatches are compile-time error E0325 naming
  the operation and both shapes; non-static shapes are checked at run time
  with the same clear text.
- Autodiff (`tensor::grad(loss, params)`, v0.9): reverse-mode gradients over
  add, sub, mul, div, scale, matmul, relu, sigmoid, tanh, sum, mean, reshape,
  transpose and augment. The loss is scalar, parameters come from
  `tensor::variable`, the graph is acyclic and is freed on Wasm by reference
  counting. `shape`, `item`, `to_float` and `shape_text` are not
  differentiable; constructors are constants.
- `nn` module (`import nn`, v0.9): `Linear`, `linear`, `forward`, `mse`,
  `sgd_one`, `sgd` and `predict`. `examples/train_xor.vel` trains a 2-4-1
  XOR network to near-zero loss in a few dozen readable lines.
- Formatter (`velith fmt`, v0.8): a deterministic, idempotent formatter for
  the whole grammar (imports, structs, enums, `match`, `if` expressions,
  nested functions, interpolation, escapes and comments). Rules are in
  `docs/spec/07-toolchain.md` and D-0028: 4-space indent, one blank line
  between top-level items, K&R braces, trailing commas in multiline lists,
  width 100 with wrapping after operators/brackets, comments kept word for
  word. `--check` lists files that would change and exits 1. All repo
  `examples/`, `demos/` and `tests-project/` files are formatted.
- Language server (`velith lsp`, v0.31; `compiler/src/lsp.ts` and
  `compiler/src/analysis.ts`): JSON-RPC 2.0 over stdin/stdout with
  `Content-Length` framing. Implements `initialize`, `shutdown`, `exit`,
  `textDocument/didOpen`, `didChange`, `didClose`, `textDocument/formatting`,
  `textDocument/completion`, `textDocument/hover` and
  `textDocument/definition`. Diagnostics come from the real compiler and keep
  the code (for example `E0301`), message, line, column and help. Formatting
  returns one `TextEdit` over the whole document (null when the file does not
  parse). Completion, hover and definition use the compiler's module graph,
  checker types and standard-library metadata; open editor buffers override
  imported files. The VS Code extension in `editors/vscode` starts the server
  itself and forwards these features. Rename, code actions, references,
  signature help, workspace symbols, semantic tokens, incremental sync and
  project `velith.toml` packages are still open. `docs/editors.html` documents
  both and their limits.
- Linter (`velith lint`, v0.8): warnings with a code, line, column, caret and
  plain message for unused import (W0501), unused local (W0502, a local
  captured by a nested handler counts as used), unreachable
  code after `return`/`break`/`continue` (W0503), shadowed name (W0504),
  self-comparison (W0505), empty block (W0506) and a top-level function that
  is never called (W0507, warning only). `--deny` makes warnings errors and
  exits 1 for CI.
- Test runner (`velith test`, v0.8): top-level functions marked `#[test]`
  run on both back ends; no parameters and no return value. Pass/fail per
  test, failure shows the assert message and line, summary line, exit 1 on
  failure, `--filter <text>` selects tests by name. Test files need no
  `main`. Example project in `tests-project/` (4 passing tests).
- Velith Sheets (`docs/sheets.html`, `demos/sheets.vel`,
  `demos/sheets_engine.vel`, `demos/sheets_test.vel`, v0.20): the flagship
  spreadsheet app written in Velith and compiled to Wasm. The engine is pure
  Velith with a Map-backed store, a recursive-descent formula parser and
  evaluator, reverse dependency graph with dependants-only recalc on edit
  and full recalc on load/import/undo, CSV import/export, TSV range copy and
  paste, serialization and per-cell/snapshot undo/redo. The app is an 80 x 26
  grid with frozen headers, custom scrollbars, arrow/Tab/Enter/Shift range/
  Home/End/PageUp/PageDown/Ctrl+Home/Ctrl+End navigation, formula bar,
  toolbar and localStorage save. It does not do formatting, charts, multiple
  sheets, a fill handle, relative-reference rewriting or column resizing
  yet. Engine tests live in `demos/sheets_test.vel` (12 `#[test]` functions,
  native C and Wasm); the demo build skips `_engine.vel` and `_test.vel` and
  `scripts/check_demos.mjs` exercises the engine helpers, UI handlers,
  copy/paste, CSV, undo/redo, persistence and page tokens.
- Tasks app (`docs/app.html`, `demos/tasks.vel`): a complete interactive
  list app written in Velith with structs, an enum, `match`, a list,
  interpolation, `if` and the DOM API. It runs from real Wasm on the site.
- Budget app (`docs/budget.html`, `demos/budget.vel`, v0.12; browser storage
  v0.14; error handling v0.15; Map totals v0.16): a real app in Velith with a rail category
  filter, add and delete expenses, total and per-category totals,
  invalid-amount and empty states, and capturing handlers sharing state
  lists in Wasm memory. Expenses are saved as JSON in browser storage
  (`velith-budget-expenses-v1`) and loaded on start; Reset removes the key
  and returns to the empty state; unavailable or full storage shows a clear
  status message. v0.15 uses `parse_float` for amounts, `Result`/`?` for
  stored JSON (invalid data shows `Saved data could not be read: ...`) and a
  `Result` wrapper for blocked storage (`Not saved: ...`). Since v0.16 the
  per-category totals come from a `Map<String, Float>` built with `get_or`
  and `insert`. Built from `budget.vel` to `budget.wasm` by
  `scripts/build_demos.mjs`.
- Live weather (`docs/weather.html`, `demos/weather.vel`, v0.14; error
  handling v0.15): fetches current weather JSON from the keyless Open-Meteo
  public API with `web::fetch`, parses it with `std/json` and shows
  temperature, humidity and wind for Berlin, Tokyo or New York with loading,
  error and Retry states. v0.15 uses `on_done(body)` and reports network,
  timeout, HTTP (`HTTP <status>: <body>`) and JSON parse errors through the
  error state. Built by `scripts/build_demos.mjs` from `weather.vel`.
- Todo CLI (`examples/todo/`, v0.13; v0.15 error handling; v0.16 Map ids): a real
  command-line app with a `velith.toml` manifest, JSON file storage, `add`,
  `list` with `all`/`open`/`done` filters, `done`, `remove`, `clear` and
  `help`. Open items come first and are sorted by title; ids are 1-based.
  `Result`/`?` handle file reads, writes and JSON, invalid JSON, missing ids
  and save failures print clear messages and exit 1, and since v0.16
  `id_index` resolves ids through a `Map<Int, Int>`. See
  `examples/todo/transcript.txt`, `examples/todo/README.md` and
  `docs/todo.html`.
- Browser playground (`docs/playground.html`, v0.10): a local TypeScript
  compiler bundle (`docs/playground-compiler.js`, built by
  `scripts/build_playground.mjs` with esbuild) compiles a multi-file project
  in the page and runs the entry file with the same loader. File tabs add,
  rename, delete and select files; Entry picks the root; the project saves in
  `localStorage`; Ctrl/Cmd+Enter runs; errors list file, line, column and a
  plain message and clicking one jumps to the spot. `import tensor`,
  `import nn` and `import web` work, and `import name` resolves project files
  with the CLI module rules. Ten ready projects come from the repository
  examples at build time, including a stateful handler preset, a JSON parse +
  edit preset, a storage + fetch + timer preset, a `Result`/`?` end-to-end
  preset and a **Map and Set** preset; output from async callbacks appears as
  it arrives. Bundle: 258,450 bytes (252.4 KB).
- Native `from_codepoint(Int) -> String` built-in (v0.13) on C and Wasm;
  used by `std/json` for `\u` escapes, including surrogate pairs.
- Typed IR shared by the back ends.
- C99 back end: built with `clang` (LLVM) or `gcc` into a native binary.
- WebAssembly back end: writes a `.wasm` binary directly. Supports numbers,
  booleans, `String`, `List<T>`, structs, enums, `match`, `for x in list`,
  generic instances, string concatenation, conversions and `assert`, with a
  free-list heap and reference counting that frees strings, lists and heap
  structs/enums at scope end.
- Demo site with eleven real demos on GitHub Pages, built as one screen with
a fixed rail (chips on a phone), dark and light themes, real error
messages, Reset, Copy, keyboard control and a share link per demo. The
tasks app, budget app and playground are separate pages in the same style,
linked from the top bar; the rail uses the same design system. The eleventh
panel trains XOR with Wasm tensor autodiff and plays loss and predictions
live. The budget page uses the same rail treatment for category filters.
- Design system in `docs/design-system.html`: a Primer showcase with live
  Box, Button, Label, Counter, Timeline, NavList/ActionList, Breadcrumb,
  Subhead, Flash, Blankslate, Table, layout and octicon examples, the exact
  vendored Primer versions and the Primer tokens used by every page. The
  site release v0.68.1 rebuilds all 51 pages on Primer (spec chapter 40);
  the compiler package version stays v0.68.0.

Known limits: generic functions cannot be used as values (E0326); imports
are whole-file only with no `pub` visibility; closures capture by value and
cannot capture mutable references; custom hash functions on built-in key
types are not built (use a wrapper struct with `hash` and `eq`); the C back
end rejects the `web` module and `std/io` with E0401; `std/io` works only on
native builds except `io::args()` on Wasm since v0.27; `velith run --wasm`
needs only Node.js and plain `velith run` falls back to Wasm when no C
compiler is found; C frees heap memory and collects cycles since v0.17;
path, git and registry dependencies work with `velith.lock` (v0.18), but
foreign pip/npm/cargo packages, mirrors, install scripts, package signing,
registry-side review and multiple versions of one package name are not built
yet; the registry is a git-backed JSON index in this repo, not a hosted
service; `velith remove`, `velith login`/`logout`, `dev-dependencies`,
pre-releases and package tests before publish are built since v0.25;
`std/json` numbers are `Float` (no separate integer type) and `serialize`
writes compact JSON only; `std/net` and `std/http` are native only and have a
single-threaded poll loop, bounded connections (64), a slowloris risk until
the idle/read timeout, no TLS in the plain server, no async syntax,
keep-alive sequential requests with no pipelining (`server_once` restores one
request per connection), no chunked request bodies and no WebSockets;
`velith serve` is local only (no ACME, HTTP/2, compression for ranges, caching
proxy, virtual hosts, CGI, process manager, directory listing or auth) and
native only (`--wasm` is E0401); `std/crypto` has SHA-256, SHA-512,
HMAC-SHA256, constant-time compare, base64, hex and native-only
`random_bytes`, but no TLS, no AES, no X25519, no certificate parsing, no
public-key signatures, no SHA-1 and no password-grade KDF; Wasm linear memory does not shrink after collection
(freed blocks are reused); host-created Wasm lists/maps are raw values outside
the managed GC kind table while host-created strings are tracked; the DOM API has no query selector, style setter, event object or
fetch helper; playground file names are flat `identifier.vel` names with no
folders or packages, the bundled stdlib is a build-time snapshot, the
compiler reports the first error per compile, and playground compilation runs
on the main thread; the linter works one file at a time, so a top-level
function called only from another file or from JavaScript still gets W0507
in its own file; formatter comments inside expressions may move to the next
statement boundary. Known v0.9 limits: CPU only (GPU back ends are blocked);
`Tensor / Float` is not included. Planned next: more standard library,
debugger, language server, foreign packages and `pub` visibility. See
[ROADMAP.md](ROADMAP.md) and [TASKS.md](TASKS.md).

## Repository layout

| Path | Contents |
| --- | --- |
| `compiler/src/` | The Velith compiler: lexer, parser, checker, IR, C and Wasm back ends, formatter, linter, test runner, CLI and package manager (`pkg/`) |
| `compiler/tests/` | Tests for the compiler, run with `node:test` |
| `demos/` | Velith demo sources (`tasks.vel`, `budget.vel` and `weather.vel` are the apps), the single-file Wasm loader with DOM glue and a README |
| `docs/` | Spec in `docs/spec/`, the design system, the static demo site, the tasks app (`app.html`), the budget app (`budget.html`), the live weather page (`weather.html`), the todo CLI walkthrough (`todo.html`), the HTTP server walkthrough (`server.html`), the packages page (`packages.html`) and the playground (`playground.html`) served by GitHub Pages |
| `examples/` | Runnable example programs (`train_xor.vel` trains with tensors; `examples/todo/` is the v0.13 CLI project; `examples/packages/report/` is the v0.18 package CLI with its transcript in `examples/packages/transcript.txt`; `examples/server/` is the v0.33 HTTP todo API with its transcript in `examples/server/transcript.txt`; `examples/playground/` holds playground preset sources) |
| `packages/` | Source of the published test packages `velith-text` 1.0.0 and `velith-stats` 1.1.0 (v0.18) |
| `registry/` | Git-backed test registry: `index.json` plus `packages/*.tar.gz` source archives (v0.18) |
| `stdlib/` | Standard library Velith modules: `tensor.vel`, `nn.vel`, `json.vel`, `json_file.vel`, `text.vel`, `format.vel`, `time.vel`, `net.vel`, `http.vel`, `crypto.vel` and `tls.vel` |
| `benchmarks/` | Matmul benchmark source and `scripts/bench_matmul.mjs` |
| `tests-project/` | Example Velith project with `#[test]` functions for `velith test` |
| `scripts/` | Repository lint, demo build and check, and the playground compiler bundle build (bundles `stdlib/` and generates presets from `examples/`) |
| `.github/workflows/` | CI: tests on Linux, macOS and Windows, lint, secret scan, dependency review |
| `PROGRESS.md` | What is done and what comes next |
| `TASKS.md` | Open tasks, grouped by phase |
| `DECISIONS.md` | Design decisions and the reasons for them |
| `CHANGELOG.md` | Release history |

## Documentation

- [Design system](docs/design-system.html)
- [Primer site rebuild (spec 40, v0.68.1)](docs/spec/40-primer.md)
- [Immersive front page — Beyond the Syntax (spec 45, v0.78.2, first shipped in v0.78.1)](docs/spec/45-immersive.md)
- [HTTP server walkthrough](docs/server.html)
- [Public-key signatures](docs/signatures.html)
- [TLS 1.3 handshake layer](docs/tls.html)
- [Specification index](docs/spec/README.md)
- [Toolchain and `fmt`/`lint`/`test` rules](docs/spec/07-toolchain.md)
- [Language overview](docs/spec/01-overview.md)
- [Roadmap](ROADMAP.md)

## Contributing

Read [CONTRIBUTING.md](CONTRIBUTING.md). All work goes through pull requests.

## Licence

MIT. See [LICENSE](LICENSE).
