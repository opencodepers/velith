# 07. Toolchain architecture

## The compiler

The compiler is written in TypeScript and runs on Node.js 24 or later. It has
no runtime dependencies (decision D-0002 in [DECISIONS.md](../../DECISIONS.md)).
Node 24 runs TypeScript files directly, so the compiler needs no build step.
Tests use the built-in `node:test` runner. `typescript` and `@types/node` are
development-only dependencies.

The compiler is a bootstrap tool. Hot parts may later be rewritten in Velith
(self-hosting). No decision on that yet.

## Pipeline

```
source (.vel) + imported .vel files
  -> module loader resolves imports, rejects cycles, merges files
  -> lexer        tokens with line and column
  -> parser       AST
  -> type checker typed IR (all types resolved, no inference left)
  -> back ends
       C99        -> clang (LLVM) or gcc -> native binary
       Wasm       -> .wasm binary
```

### Browser compiler bundle (v0.7, updated v0.14)

`compiler/src/browser.ts` is the browser entry: it parses, loads, checks and
emits Wasm for a multi-file project. `scripts/build_playground.mjs` bundles it
with esbuild into `docs/playground-compiler.js` (esbuild is a dev-only
dependency; no Node built-ins are in the bundle; `node:fs` and `node:path` use
small browser shims). At build time the script reads every `stdlib/*.vel`
file and the playground example sources from `examples/`, then injects them
as virtual modules (`virtual:velith-stdlib`, `virtual:velith-presets`); no
stdlib or preset text is copied by hand. The playground calls
`VelithPlayground.compileProject(files, entry)`, which returns Wasm bytes or a
diagnostics list with code, file, line, column, message, help and text;
`VelithPlayground.compile(source)` remains for single-file callers. The
bundle is 223,979 bytes (218.7 KB) in v0.14, with eight generated presets
and the bundled `stdlib/json.vel`. The module loader accepts
virtual project and stdlib maps so the browser uses the same import and E0406
rules as the CLI; see [10-web-and-playground.md](10-web-and-playground.md).

### Front end

| Stage | File | Job |
| --- | --- | --- |
| Lexer | `compiler/src/lexer.ts` | Turns text into tokens. Skips comments and spaces. Reports bad characters and unterminated strings or comments. |
| Parser | `compiler/src/parser.ts` | Builds the AST from tokens. Reports syntax errors with a hint. |
| Module loader | `compiler/src/modules.ts` | Resolves `import name` / `import name as alias` to `.vel` files next to the importer, then (v0.13) dependency package entries and modules, the `tensor`/`nn`/`json`, `std/crypto`, `std/tls`, `std/sig` and `std/x509` stdlib, and built-ins `web` (v0.7) and `io` (v0.13). Accepts `::` and `/` module paths, rejects cycles and missing exports with E0406, renames imported items with a unique internal prefix and merges all files into one program. v0.36 X25519, AES-GCM, HKDF and PBKDF2 are pure Velith in `stdlib/crypto.vel`; only native `random_bytes` uses compiler metadata and runtime support. v0.37 adds `stdlib/tls.vel` as a pure Velith stdlib module importing `std::crypto`, with `tls` in the stdlib module list and LSP source discovery. v0.38 adds `stdlib/sig.vel` (importing only `std::crypto`) with `sig` in the stdlib module list and LSP source discovery; SHA-512/HMAC-SHA512 stay in `stdlib/crypto.vel`. v0.39 adds `stdlib/x509.vel` (importing only `std::crypto` and `std::sig`) with `x509` in the stdlib module list and LSP source discovery; SHA-384 stays in `stdlib/crypto.vel` and RSA PKCS#1 SHA-384/512 in `stdlib/sig.vel`. v0.40 adds `stdlib/tls_client.vel` (importing `std::net`, `std::crypto`, `std::tls`, `std::sig`, `std::x509`) with `tls_client` in the stdlib module list and LSP source discovery; `std::net` gains native-only byte-safe `read_bytes`/`write_all_bytes`; Wasm E0401 says TLS networking and `std/net` need the native target. |
| Manifest loader | `compiler/src/manifest.ts` | Reads `velith.toml` (name, version, entry, `[dependencies]` path entries), loads transitive local path dependencies, rejects missing/broken/cyclic manifests with E0407, and finds the closest manifest upward from the current folder (v0.13). |
| Type checker | `compiler/src/checker.ts` | Infers and checks types. Builds the typed IR. Reports type errors. |

### Typed IR

The typed IR (`compiler/src/ir.ts`) is a small tree of functions, statements
and expressions. Every expression has a resolved type. Both back ends read
only the IR, never the AST. This keeps the back ends independent and makes
new back ends easy to add.

### Back ends

| Back end | File | Output | Status |
| --- | --- | --- | --- |
| C99 | `compiler/src/codegen_c.ts` | C source, built with `clang` (LLVM) or `gcc` | Implemented for all current features (structs, enums, match, lists, generics, built-ins including `from_codepoint`, `if` expressions, interpolation lowered to string concatenation, nested/module functions, native `std/io`, native TCP built-ins for `std/net` (v0.33), `main(int argc, char** argv)` with program args) |
| WebAssembly | `compiler/src/codegen_wasm.ts` | `.wasm` binary, written directly (no external assembler) | Implemented for all current language features: `Int`, `Float`, `Bool`, `String`, `Unit`, `List<T>`, structs, enums, `match`, `for`, generics, string concat/equality, `len`, `str`/`to_string`, `int`/`float` conversions, `push` and `assert`, with reference-counted freeing (v0.5); `if` expressions use result-typed Wasm `if` blocks, interpolation lowers to string concat, nested functions (`outer$inner`) and imported module functions (`__modN__name`) are not exported (v0.6); `from_codepoint` host import (v0.13), `web` storage / fetch / timer host imports and closure callback wrappers (v0.14); `io::args()` is a host import (v0.27); other `std/io` calls are rejected with E0401; `import std::net` compiles but every `std/net` call (including `poll`) is rejected with E0401 because Wasm has no TCP sockets (v0.33/v0.34) |
| LLVM IR | planned | `.ll` file for `llc` and `opt` | Planned (phase 7) |

Why C first: `clang` compiles C with LLVM, and `gcc` is on almost every
machine. This gives native code on Linux, Windows and macOS early, without
writing an LLVM IR emitter by hand. A direct LLVM IR back end comes in phase
7 for better speed, debug info and optimization control.

### Wasm back end details (v0.5, updated v0.6)

- Each Velith function becomes one Wasm function. Every non-generic
  top-level function of the root file is exported by its Velith name.
  Generic instances, nested functions (`outer$inner`) and imported module
  functions (`__modN__name`) are not exported.
- `Int` is `i64`, `Float` is `f64`, `Bool` is `i32`, `Unit` is no value,
  `String`, `List<T>`, structs and enums are `i32` payload pointers into
  linear memory.
- Every heap block has a 16-byte header before the payload pointer: refcount
  `i32` at `ptr-16` (`-1` for immortal string literals), total block size at
  `ptr-12`, kind at `ptr-8`, free-list next at `ptr-4`.
- A `String` payload is a 4-byte little-endian byte length, then the UTF-8
  bytes, then a zero byte. This is the same layout for string literals and
  for strings built at run time.
- A `List<T>` payload is 24 bytes: `len i64` at offset 0, `cap i64` at 8,
  data pointer `i32` at 16. Data is a heap block of 8-byte element slots;
  `push` grows it (capacity 4, then doubled) by allocating, copying and
  freeing the old block. An out-of-range index traps with `unreachable`.
- A struct payload is 8 bytes per field in declaration order (`Int`/`Float`
  are 8-byte loads/stores, `Bool`/pointers 4-byte). An enum payload is the
  tag `i32` in an 8-byte slot at offset 0 followed by 8 bytes per payload
  field. Structs and enums are copied by generated clone functions; strings
  and lists are retained as shared handles. `match` lowers to tag checks and
  branches, binding payload values into locals.
- String literals live in a data segment at the low end of memory. Heap
  blocks start after them. The module exports one memory named `memory` and
  a function `__vel_alloc(size: i32) -> i32`. `__vel_alloc` (v0.24) is a
  size-class free-list allocator with a bump top: 512 bin heads live in low
  memory (bytes 16..2063), small blocks use exact 8-byte size classes up to
  4 KiB and larger blocks share the last bin; allocation scans from the
  requested class upward for a block large enough, reuses small blocks in
  O(1), splits when the remainder is at least 32 bytes, and grows memory with
  `memory.grow` only when nothing fits. Freed blocks go into their size-class
  bin through `free_raw(ptr)`. `drop_string`, generated per-type drop
  functions and generated clone functions handle ownership. Host string
  reads (`slice`, `char_at`, `index_of`, `sort`) use views into linear memory
  instead of copying whole strings.
- An `if` expression compiles to a Wasm `if` with the branch result type (i64,
  f64, i32 or void); string interpolation is lowered before codegen to
  `String + String` concatenations and `str(...)` calls, so it needs no
  special Wasm helper.
- `for x in list_expr { ... }` evaluates the list once into hidden locals,
  loads each element into the loop binding and releases it each round;
  `continue` goes to the increment and `break` leaves the loop.
- `print` calls host imports in module `env`: `print_i64`, `print_f64`,
  `print_bool` and `print_str(ptr)`. The host (browser or Node.js) supplies
  them, and reads a string with the length-prefix layout above.
- `from_codepoint(n)` (v0.13) calls the host import `from_codepoint_code(cp)
  -> i32`; the host writes the UTF-8 bytes for the code point into memory
  and returns a pointer, or returns `0` for an invalid code point. `print`
  writes to stdout; `std/io` is rejected with E0401 on Wasm.
- `str(Float)` calls the host import `str_f64(f64) -> i32`; the host formats
  the number like `%.15g`, writes it into memory with `__vel_alloc` and
  returns the pointer. `int(String)` calls `parse_i64(ptr) -> i64` and
  `float(String)` calls `parse_f64(ptr) -> f64`. These imports follow the
  same rules as the native back end and fail (throw or trap) on bad input.
- Imports are emitted only when the program uses them. A program that does
  not use prints or host string conversions has no imports.
- `str(Int)`, `str(Bool)` and `String + String` are pure Wasm helpers.
  `str(Bool)` returns a pointer to the constant `"true"` or `"false"`.
  String `==` and `!=` compare bytes.
- `len(String)` loads the 4-byte length and widens it to `i64`; it counts
  UTF-8 bytes, as on native.
- Lists, structs, enums, `match`, `push` and `len(List)` are supported;
  `for` loops and generic instances on lists/structs/enums work too.
- Generic functions are monomorphized before codegen. Instances on scalar,
  `String`, list, struct and enum types work in Wasm.
- `int(Float)` traps on NaN or a value out of the `Int` range, like the
  native back end stops. `float(Int)` uses `f64.convert_i64_s`. `assert`
  traps with `unreachable` when the condition is false. From v0.8, a failing
  assert calls the host import `assert_fail(ptr: i32, line: i64)` (linked
  only when the program uses `assert`); the pointer is the optional message
  string or `0`. The Node driver and `demos/velith.js` read the message and
  throw `runtime error: assertion failed at line N: message`.
- Integer division by zero traps, as Wasm requires.
- The JavaScript loader in `demos/velith.js` implements this ABI, and
  `compiler/src/driver.ts` (`instantiateWasm`) implements it for Node.js
  tests. The `scripts/check_demos.mjs` check loads each demo with the same
  loader the demo pages use.

### C back end details (v0.1)

- Function names get the prefix `vel_` to avoid clashes with C names.
- Integer division and remainder call small helper functions that check for
  zero and stop the program with a message on standard error.
- `print` uses `printf` with `%lld` for `Int`, `%.15g` for `Float`, and
  `true`/`false` for `Bool`.
- From v0.8, `assert` calls `vel_assert(cond, line, message)` which prints
  `runtime error: assertion failed at line N` (plus `: message` when a
  message is given) to standard error and exits with code 1.
- `std/io` calls lower to `vel_io_*` helpers in the runtime header (v0.13):
  file reads/writes/appends, existence, remove, recursive `make_dir`,
  sorted `list_dir`, `args`, `env`, `read_line`, `print` (no added newline)
  and `eprintln` (one newline, stderr). Runtime failures print
  `runtime error: io::<name>: ...` and exit 1. Program arguments come from the
  native `main(int argc, char** argv)`.
- `std/net` low-level calls lower to `vel_net_*` helpers in the runtime
  header (v0.33): POSIX sockets with `getaddrinfo`, non-blocking connect plus
  `poll` for `connect_timeout`, `SO_REUSEADDR` on listen,   `SO_RCVTIMEO` and `SO_SNDTIMEO` for timeouts, and `MSG_NOSIGNAL` writes.
  Since v0.34 `vel_net_poll_list` wraps POSIX `poll` over a `List<Int>` of
  descriptors; it returns a new `List<Int>` with the readable ones (plus
  `POLLHUP`/`POLLERR` so EOF is noticed), an empty list on timeout, and
  `Err("net::poll: invalid socket")` for a negative or invalid descriptor.
  Every call returns a `Result`; failures produce managed strings
  `net::<op>: ...`. Failed connect/listen/accept paths close their file
  descriptors before returning `Err`. The hidden built-ins are injected only
  for the stdlib `net` module, so `import std::net` compiles on Wasm and only
  a real call fails E0401 (`the net::<op> function works only in native
  builds`).
- `from_codepoint(n)` is emitted inline on C and shared with Wasm semantics:
  valid code point gives its UTF-8 bytes, otherwise `""`.
- Generated C is C99. It compiles with `clang -O2` and `gcc -O2`.

## Command line

The command is `velith` (run from source as `node compiler/src/cli.ts`).

| Command | Job | Status |
| --- | --- | --- |
| `velith new <name> [--template cli\|lib\|web]` | Create a starter project: `velith.toml`, `src/main.vel` or `src/lib.vel`, README, and for `web` `index.html` plus `velith.js`. Refuse a non-empty folder and print the exact next commands. | Implemented (v0.26) |
| `velith new --list` | List the three starter templates with one line each. | Implemented (v0.26) |
| `velith init <name>` | Create the minimal `<name>/velith.toml` and `<name>/src/main.vel`. | Implemented (v0.13) |
| `velith check [<file>]` | Lex, parse and type-check. With no file, use the closest `velith.toml` entry. Print errors. No output files. | Implemented |
| `velith run [<file>] [--wasm] [-- args...]` | Build for the host and run. With no file, use the project entry; arguments after `--` reach `io::args()`. Without a C compiler, plain `velith run` prints a note and falls back to the Wasm back end; `--no-wasm-fallback` turns that off. `--wasm` always runs through Wasm and needs only Node.js (v0.27). | Implemented (project mode v0.13; Wasm run v0.27) |
| `velith build [<file>] [-o <out>]` | Build a native binary. With no file, write `dist/<name>` from the manifest. | Implemented (project mode v0.13) |
| `velith build --target wasm [<file>] [-o <out.wasm>]` | Build a Wasm module. With no file, write `dist/<name>.wasm`. | Implemented (project mode v0.13) |
| `velith emit-c [<file>]` | Print the generated C to standard output. | Implemented |
| `velith fmt [--check] [file\|dir ...]` | Format source files in place; `--check` lists files that would change and exits 1 without writing. | Implemented (v0.8) |
| `velith lint [--deny] [file\|dir ...]` | Report warnings with code, line, column and message; `--deny` makes them errors (exit 1). | Implemented (v0.8) |
| `velith test [--filter <text>] [file\|dir ...]` | Find `#[test]` functions and run each on both back ends. | Implemented (v0.8) |
| `velith add`, `remove`, `install`, `update`, `login`, `logout`, `publish`, `search`, `info` | Package manager commands. | Implemented (v0.18, completed v0.25) |
| `velith repl [--wasm]` | Line-based read-eval-print loop: stored top-level definitions, persistent `let`/`var`, expression auto-print, `:help`, `:reset`, `:show`, `:history`, `:save`, `:load`, `:type <expr>` (v0.89), `:quit`; native by default. Persistent history and JSON sessions (v0.88); `:type` prints the inferred type text without running the expression and keeps the session on errors. | Implemented (v0.87, extended v0.88/v0.89) |

`scripts/install.sh` installs the compiler from a GitHub release archive on
Linux and macOS into `~/.velith/bin` and prints the PATH line.
`scripts/install.ps1` does the same on Windows (Node.js 24+ check, archive
download, install under `$HOME\.velith\share\velith-<version>`, a
`$HOME\.velith\bin\velith.cmd` shim for cmd.exe and PowerShell, PATH line
for the current user). It is **UNVERIFIED-WINDOWS**: no PowerShell was
available to test it, and the getting started page marks it NOT TESTED.
`scripts/install.sh` also prints a note when no C compiler is found, pointing
to `velith run --wasm` and web builds.

`check`, `run`, `build` and `emit-c` take an optional root `.vel` file. With
no file they read the closest `velith.toml` upward from the current folder
and use its `entry`; `velith build` creates `dist/` when needed. An explicit
file still works and picks up the closest manifest's dependencies. `import`
resolves local files first, then dependency packages (entry by package name,
plain module names in dependency entry folders), then stdlib (`tensor`, `nn`,
`json`) and built-ins (`web`, `io`). See
`tls` (v0.37), `sig` (v0.38), `x509` (v0.39) and `tls_client` (v0.40). [14-cli-packages-and-native-stdlib.md](14-cli-packages-and-native-stdlib.md). `fmt`, `lint` and `test` take
one or more `.vel` files or directories (default `.`), walk directories in
sorted order and skip `node_modules`, `.git`, `.velith`, `dist`, `build`,
`out` and `target`.

## Developer tools (v0.8)

### Imports and new names (v0.13)

`velith fmt` prints import module paths with `::` or `/` as written
(`import std::io as io`, `import std/json`). Calls and type annotations with
`std::io::read_file`, `json::parse`, `std::json::Json` and `from_codepoint(n)`
format like other calls and paths. Postfix `?` (v0.15) prints directly after
its operand (`value?`) and parenthesizes when needed. `velith lint` computes
the default alias of `std::io` / `std/io` as `io` and `std::json` /
`std/json` as `json`, counts full-path calls as uses of the import (W0501),
and handles `try` expressions and the `panic`/`parse_*_or` built-ins. The
reserved built-in names include `panic`, `parse_int_or` and `parse_float_or`
(E0316).

### `velith fmt`

The formatter works from the parsed AST plus a separate comment scanner, so
every grammar item in `docs/spec/02-syntax.md` is covered. The style has no
options:

- **Indentation:** 4 spaces per level, LF line endings, no tabs, one final
  newline, no trailing whitespace.
- **Top-level items:** imports stay at the top, one per line, with no blank
  lines between them; one blank line after the import group; one blank line
  between every pair of top-level items.
- **Braces:** K&R style, with `{` on the same line as the header. `else` and
  `else if` follow the previous `}` on the same line (`} else {`,
  `} else if cond {`). Empty blocks are written as `{` then a new line then
  `}`.
- **Spacing:** spaces around binary operators, `=`, `->` and `=>`; one space
  after `,` and `:`; no spaces inside `()`, `[]`, `<>`, and around `::` and
  `.`.
- **Trailing commas:** every multiline list, argument list, parameter list,
  struct, enum and match arm ends each entry with `,`. Single-line lists and
  struct literals use `, ` between entries and no trailing comma.
- **Width and wrapping:** target width is 100 columns including indentation.
  A long function header breaks one parameter per line. A long call,
  variant call, list literal or struct literal breaks after `(` or `{`, puts
  one item per line indented one level, and adds a trailing comma. A long
  binary chain breaks after the operator and continues one extra indent
  level. A long `match` or `if` expression breaks its condition the same
  way. An `if` expression that fits stays on one line.
- **Comments:** comment text is never changed. A standalone comment stays
  with the next item or statement, at the item's indent level. A trailing
  comment stays on the previous line. Block comments keep their exact text
  and line layout. A comment inside an expression may move to before the
  next statement or block boundary, but it is never dropped.
- **Determinism:** formatting is idempotent: formatting already formatted
  output changes nothing.
- **Check mode:** `velith fmt --check` writes nothing, prints one
  `would format <path>` line per file that would change, prints a count, and
  exits with code 1 when any file would change.

### `velith lint`

The linter parses one file at a time and never changes it. It prints each
diagnostic with a code, a line, a column, the source line with a caret and a
short help line. All rules are warnings (exit code 0) unless `--deny` is
given; `--deny` prints `error[Wxxxx]` and exits 1 if any warning exists.

| Code | Rule | Plain message example |
| --- | --- | --- |
| `W0501` | unused import | import `format` is never used |
| `W0502` | unused local (`let`/`var`); a local read by a nested handler or function counts as used (v0.12) | local `unused` is never used |
| `W0503` | unreachable code after `return`, `break` or `continue` | this code cannot run because it comes after `return` |
| `W0504` | shadowed name | name `x` is already declared in this scope |
| `W0505` | comparing a value with itself (`==` / `!=`) | comparing `x` with itself is always true |
| `W0506` | empty block | this block is empty |
| `W0507` | top-level function never called (warning only; `main` and `#[test]` functions are roots) | function `helper` is never called |

`W0502` follows nested functions into outer scopes, so a shared state cell
captured by a `web::on` closure is not reported as unused. `velith fmt`
formats capturing handlers and state-cell code with the same rules as other
calls and blocks. Known limits: the linter checks one file at a time, so a top-level function
called only from another file or from JavaScript still gets `W0507` in its
own file. `W0507` does not count a function that only calls itself.

### `velith test`

Test syntax is a `#[test]` attribute above a top-level function:

```vel
#[test]
fn test_add() {
    assert(add(2, 3) == 5, "2 + 3 = 5")
}
```

A test function takes no parameters and returns no value; a wrong signature
gives E0202. Tests live in the root file given to `velith test`; imported
modules are loaded as normal. A test file needs no `main`. `velith test`
finds the tests, compiles the file once, and runs each selected test on the
native C back end (each test as the C entry point) and on the Wasm back end
(each test as a fresh Wasm instance). It prints one line per test:

- pass: `PASS test_name (native + wasm)`
- fail: `FAIL test_name` followed by `native: ...` and/or `wasm: ...` with
  the runtime error, including the assert message and line number.

The last line is a summary: `tests: P passed, F failed (T total)`. The exit
code is 1 if any test fails on either back end and 0 otherwise. `--filter
<text>` runs only tests whose function name contains `text`. The example
project in `tests-project/` has four passing tests.

## Diagnostics

Every error has this shape:

```
error[E0101]: expected expression
 --> examples/bad.vel:4:13
  |
4 |     let x =
  |             ^ expected an expression
  = help: write a value after `=`
```

- The first line gives the severity (`error` or `warning`), a code and a
  short message.
- The second line gives the file, line and column.
- The source line is shown with a caret under the problem.
- An optional `= help:` line gives a hint.
- Warnings use the same shape with `warning[Wxxxx]`.

Error code groups:

| Range | Stage | Examples |
| --- | --- | --- |
| `E01xx` | Lexer | bad character, unterminated string, unterminated block comment |
| `E02xx` | Parser | expected expression, missing `}`, bad statement |
| `E03xx` | Type checker | type mismatch, unknown name, wrong argument count, missing return |
| `E04xx` | Driver and back ends | file not found (E0405), module/import errors (E0406), manifest errors and dependency cycles (E0407), unsupported feature for a target (`web`/`std/io` on the wrong back end, E0401), C compiler failed |

The exact list of codes lives in the compiler source and grows with it.

## Tools

| Tool | Job | Status |
| --- | --- | --- |
| Formatter (`velith fmt`) | One canonical style. No options to argue about. | Implemented (v0.8) |
| Linter (`velith lint`) | Style rules and likely bugs; warnings with `--deny` for CI. | Implemented (v0.8) |
| Test runner (`velith test`) | `#[test]` functions run on both back ends with clear pass and fail output. | Implemented (v0.8) |
| Debugger | Breakpoints and stepping through DWARF debug info from the C back end. | Planned (phase 2) |
| Language server (LSP) | Completion, go to definition, find references, inline errors, formatting. | Planned (phase 2) |
| Editor extension | VS Code first, then others that use LSP. | Planned (phase 2) |
| Docs site | Generated reference plus guides. Hosted on GitHub Pages. | Implemented (v0.7) |
| Playground | Compile and run Velith in the browser with the Wasm back end. Hosted on GitHub Pages. | Implemented (v0.7) |

## v0.20 app build notes

Native C links pass `-lm` after the object so math functions resolve on Linux
and other toolchains. `scripts/build_demos.mjs` skips `*_engine.vel`,
`*_test.vel` and `_*` files (library/test modules without `main`) and builds
`demos/sheets.vel` into `docs/demos/sheets.wasm`. `velith test
demos/sheets_test.vel` runs the 15 Sheets engine tests on native C and Wasm;
`compiler/tests/v020.test.ts` adds 4 tests for the v0.20 web APIs, enum `_`
patterns, Wasm Map/Set struct cloning and the engine suite.

## v0.21 learn and benchmark builds

`scripts/build_playground.mjs` still bundles the compiler, stdlib and
presets. `scripts/build_learn.mjs` loads that bundle, compiles and runs every
`examples/learn/*.vel` snippet (13 steps) with the Wasm loader and a no-DOM
host, verifies non-empty output, and writes `docs/learn-data.js`; a compile or
runtime failure stops the build. The Learn page repeats the compile and run
in the browser with `docs/playground-compiler.js`, and
`docs/playground.js` accepts `?source=<base64url>` to load the exact snippet.

`scripts/bench.mjs` builds matched Velith, C and Node.js benchmark sources in
`benchmarks/`, compiles the C measurement helper `benchmarks/runner.c`, runs
each program three times, checks that all three print the same output, and
writes `docs/benchmarks-data.js` for `docs/benchmarks.html`. Native Velith
uses the driver C flags `-O2 -std=c99 -fwrapv`; C uses the same flags; Node
has no build step. Wasm build time and module size are stored separately and
no Wasm runtime claim is made. Every task's output must match before data is
written.

## Editors and language server (v0.31, editor intelligence v0.62, workspace symbols / quick fixes / inlay hints v0.63)

`editors/vscode` is a plain VS Code extension folder with no build step and no
npm dependencies. `package.json` contributes the `velith` language id, `.vel`
file association, a TextMate grammar, language configuration, snippets,
commands `velith.restartServer` and `velith.stopServer`, settings
`velith.server.enabled` and `velith.server.command` (default `velith`), and a
CommonJS entry `extension.js`. The grammar covers keywords, built-in and user
types, struct/enum/impl names, function and method names, strings with escapes
and `{...}` interpolation, numbers, line and block comments, attributes such
as `#[test]`, and the operators `->`, `=>`, `?` and `::`. Language
configuration sets comments, brackets, auto-closing/surrounding pairs and
indentation rules. Snippets cover `fn`, `struct`, `enum`, `match`, `for`,
`if let` and `test`; because Velith has no `if let` syntax yet, the `if let`
snippet inserts the matching `match` form. Velith also has no `impl` keyword:
methods are written `fn (receiver: Type) name(...)`, and the grammar colors an
`impl Name` header only for future syntax.

`extension.js` spawns `velith lsp` with Node's `child_process.spawn` over
stdio (no `vscode-languageclient`), performs the `initialize`/`initialized`
handshake, sends `didOpen`/`didChange`/`didClose` for `.vel` documents, shares
`textDocument/publishDiagnostics` through a `DiagnosticCollection`, and
forwards completion, hover, definition, formatting, rename, references,
signature help, document symbol, workspace symbol, code action and inlay hint
providers. Rename registers a prepare provider, references use the built-in
Shift+F12 binding, signature help uses trigger characters `(` and `,`, document
symbols use the built-in outline, workspace symbols use the Ctrl+T picker, code
actions supply Quick Fix menu items and inlay hints use the editor's Inlay
Hints toggle.
It stops and restarts when `velith.server.enabled` or `velith.server.command`
changes. If
the command cannot be spawned (`ENOENT`), it shows one clear error message and
does not retry in a loop; an unexpected exit logs to the output channel and
waits for `Velith: Restart Language Server`.

`velith lsp` (`compiler/src/lsp.ts`, with `compiler/src/analysis.ts`,
`compiler/src/editor_intel.ts` and `compiler/src/editor_more.ts`) is a Language
Server Protocol server. It reads JSON-RPC 2.0 messages with
`Content-Length` headers from stdin and writes replies to stdout. Implemented
methods:

- `initialize` returns server info `velith-lsp` and capabilities:
  `textDocumentSync` open/close with full-text change (`change: 1`),
  `documentFormattingProvider: true`, `completionProvider` with trigger
  characters `.` and `:`, `hoverProvider: true`, `definitionProvider: true`,
  `renameProvider: { prepareProvider: true }`, `referencesProvider: true`,
  `signatureHelpProvider` with trigger characters `(` and `,`,
  `documentSymbolProvider: true`, `workspaceSymbolProvider: true`,
  `codeActionProvider: true` and `inlayHintProvider: true`.
- `textDocument/didOpen`, `textDocument/didChange` and
  `textDocument/didClose` store or drop the document text and send
  `textDocument/publishDiagnostics`. Diagnostics come from `compileSource` on
  the unsaved text with open-buffer overrides for imported files and
  `allowNoMain` so module files open clean; they keep the compiler code (for
  example `E0301`), message, 1-based line and column converted to a zero-based
  LSP range, severity 1, source `velith` and the compiler help text in
  `data.help`. Closing a file clears its diagnostics.
- `textDocument/formatting` calls the existing `formatSource` and returns one
  `TextEdit` covering the whole document with the formatted text. A file with
  a parse error returns `null` (the parse diagnostics were already sent).
- `textDocument/completion` uses compiler facts and returns items with LSP
  kinds: keywords and built-in types (Keyword), built-in and user functions
  (Function), local variables/parameters (Variable), struct names (Struct),
  enum names and variants (Enum/EnumMember), methods and fields after a dot
  (Method/Field), and module paths `web::`, `io::`, `json::`, `math::`,
  `tensor::`, `text::` and imported aliases (Module). Members after `web::` or
  `io::` come from `WEB_FUNCTIONS`/`IO_FUNCTIONS`, after `json::`/`tensor::`/
  `text::` from parsing the real `stdlib/*.vel`, after `math::` from the
  checker's built-in numeric functions. Members are labelled with their
  module prefix (`web::fetch`). List/map/set/option/result methods follow the
  checker's method tables. Incomplete buffers fall back to a lexical token scan
  for local names and dot receiver types.
- `textDocument/hover` shows variable/field types, struct/enum shapes, function
  and method signatures, and a one-line `//` doc comment directly above the
  declaration when present.
- `textDocument/definition` returns the declaration location of a struct,
  enum, variant, function, struct method, local, parameter or imported symbol,
  across files in the same module graph.
- `textDocument/prepareRename` returns a range plus placeholder for renameable
  locals, parameters, functions, nested functions, structs, enums, enum
  variants, struct methods and imported symbols, or `null` for built-ins,
  `std/` members, keywords and unknown text; it never throws.
- `textDocument/rename` returns a `WorkspaceEdit` with `changes` keyed by file
  URI, updating the declaration, calls, method call sites, enum variant paths,
  struct literals, field access `.field` when the field is the target, type
  annotations and imports across the module graph. Renaming scans the primary
  module graph plus sibling `.vel` files and open-buffer overrides that import
  the root module, skipping `stdlib/` and builtin files. An invalid identifier
  or a new name that collides with an existing declaration in the same scope
  returns a clean JSON-RPC error; unrelated files are untouched.
- `textDocument/references` returns every use across the module graph; the
  declaration is included only when `context.includeDeclaration` is true.
- `textDocument/signatureHelp` returns the signature label, parameter labels
  and active parameter from the caret position, with correct order and types
  for functions, struct methods, imported functions, built-in functions that
  take arguments and `std/` members. Commas inside nested calls, strings and
  `{...}` interpolation do not advance the active parameter; outside a call
  the result is `null`.
- `textDocument/documentSymbol` returns a hierarchical outline: structs with
  their fields, enums with their variants, functions, struct methods,
  `#[test]` functions and top-level declarations, each with its LSP kind and a
  full-line range. Velith has no top-level `const` declaration syntax, so no
  top-level constants are listed.
- `workspace/symbol` indexes every `.vel` file under the workspace roots the
  server knows (from `initialize` `rootUri`/`rootPath`/`workspaceFolders`, plus
  open-file roots that contain `velith.toml`; open documents are always
  overlaid with their unsaved text) and returns functions, structs, enums,
  enum variants, struct methods and `#[test]` functions with name, LSP kind,
  file URI, full-line range and containing symbol (struct for methods, enum for
  variants, empty for top-level items). Matching is case-insensitive substring
  on name and container. An empty query returns a bounded list of at most 100
  items. Broken files are skipped without failing the index. Velith has no
  type-alias syntax, so no type aliases are emitted.
- `textDocument/codeAction` returns `CodeAction` items with `kind: "quickfix"`
  and a `WorkspaceEdit` (`edit.changes` keyed by file URI) for real compiler
  diagnostics: add a missing `import`, add a missing struct field with a typed
  default value, change a misspelled identifier to the nearest known name, remove
  an unused local (`W0502`), change `let` to `var` when a `let` binding is
  reassigned, and insert a missing `;` at the next token. Each candidate edit is
  validated by re-running the real analysis, so an action is offered only when
  the resulting code compiles; a clean file returns an empty list.
- `textDocument/inlayHint` returns plain hints (string labels, no resolve step):
  inferred types for unannotated `let`/`var` bindings (`: Int`, `: Point`,
  kind 1) and parameter name hints at call sites for functions, imported
  functions, struct methods and built-ins (`a:`, kind 2). Annotated `let`
  bindings get no type hint; a range without hints and a broken file return an
  empty list.
- `shutdown` returns `null`; the `exit` notification stops the server, with
  exit code 1 if `shutdown` was not received first.

Unknown requests return JSON-RPC error `-32601` Method not found. Invalid
JSON or a missing/bad `Content-Length` returns `-32700` and the server keeps
running. Files cut off mid-function, mid-string or mid-comment produce a
compiler diagnostic; completion, hover, definition, references, prepare-rename,
rename, signature help, document symbols, workspace symbols, code actions and
inlay hints return clean empty or null results and the server keeps running.
Rename, references, signature help, document symbols, workspace symbols, code
actions and inlay hints also run on open unsaved buffers and open-buffer module
overrides. The server uses full-text sync only. It still has no semantic tokens,
no call hierarchy, no snippets in completion and no incremental sync, and it
does not load project `velith.toml` packages yet; workspace symbols index `.vel`
files in known workspace roots plus open buffers, and quick fixes cover only the
listed diagnostics and require the fixed source to compile. There is one
diagnostic per publish because the compiler stops at the first error.

## Testing

- Unit tests for the lexer, parser and type checker.
- End-to-end tests: compile each example to C, build it, run it, compare the
  output. Compile to Wasm, run it in Node.js with host imports, compare the
  output. String programs are run on both back ends and compared.
- Demo checks: `node scripts/build_demos.mjs` builds every demo to
  `docs/demos/*.wasm`; `node scripts/check_demos.mjs` loads each module with
  `demos/velith.js` and checks the demo results. `docs/demos/made.wasm` is
  built from `demos/made.vel` the same way.
- Gallery checks: `node scripts/build_built.mjs` regenerates
  `docs/built-data.js` from real source and build output;
  `node scripts/check_site.mjs` recomputes it, validates that every gallery
  entry and live target exists and checks that `docs/made.html` has only a
  mount point and loader script.
- Tool checks: `cd compiler && npm run fmt:check`, `npm run lint` and
  `npm run test:velith` run the formatter, linter and test runner on the
  repository's own `.vel` files. `node scripts/lint_repo.mjs` runs them too.
- Language server checks (v0.31): `node scripts/test_lsp.mjs` (or
  `cd compiler && npm run test:lsp`) spawns `velith lsp`, sends `initialize`,
  opens a file with a known `E0301` error and checks the diagnostic code and
  line/column, checks `didChange` and `didClose`, checks formatting returns
  one `TextEdit` with formatter output, checks unknown methods and bad JSON,
  opens partial files (mid-function, mid-string, mid-comment), then uses a
  real temporary two-file project with a struct method to assert `web::fetch`
  after `web::`, `json::`/`math::`/`tensor::`/`io::` members, dot methods for
  List/Map/Option, completion kinds, hover on a variable/function/method,
  cross-file and local definitions, and clean shutdown; v0.32 adds `math::exp`,
  `math::PI` as a constant, `time::now_ms`, `time::sleep_ms` and `fmt::format_fixed`;
  v0.33 adds `net::connect`, `net::parse_addr`, `http::get_json` and
  `http::server` and v0.34 `net::poll`; v0.62 adds editor intelligence on a
  real temporary two-file project: exact rename edits by file and range,
  prepareRename on renameable and non-renameable targets, invalid and colliding
  new names refused, references with and without declaration, cross-file
  references and renames, signature help at parameter 0/1/2 and outside a
  call, document symbols with nested fields/variants/methods/`#[test]`,
  unsaved-buffer behaviour and broken-file safety; v0.63 adds `workspace/symbol`
  across two files with one broken file and unsaved buffers, each of the six
  quick fixes applied and then re-checked that diagnostics go clean (plus no
  action when nothing applies), and inlay hints with exact inferred-type and
  parameter-name ranges and negative cases (test:lsp — 203 assertions;
  `node scripts/test_lsp.mjs` prints `lsp test passed: 203 assertions.`).
  `compiler/tests/v030.test.ts` and `compiler/tests/v031.test.ts` add tests for
  the extension files, server protocol, analysis facts, version labels,
  extension client contract, editors page/phone rail and CLI help;
  `compiler/tests/v062.test.ts` covers the v0.62 CLI default, LSP wiring,
  extension providers and docs; `compiler/tests/v063.test.ts` covers v0.63
  workspace symbols, quick fixes, inlay hints, VS Code providers and docs.
- CI runs the tests on Linux, macOS and Windows for every pull request.


## HTTPS client checks (v0.41.0, D-0065)

- `scripts/test_https.mjs` (`npm run test:tlsclient` remains the local Node
  interop set; `npm run test:https` is the live suite and is also part of
  `npm test`): native only, can be skipped with `--skip-network`, `--offline`,
  `VELITH_SKIP_NETWORK=1` or `VELITH_SKIP_HTTPS_NETWORK=1`, prints a table of
  URL, suite/group, cert subject, chain length, result, bytes and time, and
  marks unreachable hosts SKIP instead of passing them. Positives:
  `https://example.com/` ("Example Domain"), `https://jsonplaceholder.typicode.com/todos/1` JSON
  field, a chunked server and a redirect chain. Negatives: badssl.com
  expired, wrong.host, self-signed, untrusted-root and TLS 1.2-only hosts,
  plus empty trust store, HTTP downgrade redirect and wrong SPKI pin. On
  2026-12-22 badssl.com refuses TLS 1.3 with alert 40 before ServerHello;
  the test reports that refusal honestly and local Node TLS 1.3 tests cover
  certificate-specific negatives.
- `stdlib/ca-bundle.pem` is generated by `node scripts/update_ca_bundle.mjs`
  from `https://curl.se/ca/cacert.pem` with source, Mozilla data date, fetch
  date and count in the header; `check_site.mjs` and `v041.test.ts` verify it.
- `examples/https-get/main.vel` is built and run against real URLs by
  `scripts/test_https.mjs`; its transcript is
  `examples/https-get/transcript.txt`.
- `velith run file.vel <url>` forwards extra positionals through
  `programArgs` so the CLI example gets its URL and flags.
- Full property coverage for the new TLS gaps is in
  `scripts/test_tls_client.mjs` (252 checks): P-256 HelloRetryRequest,
  unsupported HRR group 0x0018, HRR group already offered, KeyUpdate,
  automatic rekey and chain/hash outputs.

## HTTPS server and cert checks (v0.42.0, D-0066)

- `velith cert [self-signed]` is a native compiler command in
  `compiler/src/cert.ts` using Node crypto and hand-built X.509 DER; it writes
  `cert.pem`/`key.pem` by default and takes `--type p256|ed25519|rsa` (and `--key rsa` as a type alias), repeatable
  `--host`, `--out`, `--cert`, `--key`, `--days` and `--force`. Existing files
  need `--force`; key mode is `0600`; output prints paths, SANs, key type,
  validity end and leaf SHA-256 fingerprint. See
  [19-issuing-certificates.md](19-issuing-certificates.md).
- `stdlib/sig.vel` (v0.42, RSA v0.55) adds Ed25519 (RFC 8032), deterministic
  ECDSA P-256 (RFC 6979) and RSA PKCS#1 v1.5 SHA-256/384/512 / RSA-PSS
  SHA-256 salt 32 signing, PEM/DER private-key parsing for Ed25519 PKCS#8,
  EC P-256 PKCS#8/SEC1 and RSA PKCS#8/PKCS#1 `RSA PRIVATE KEY`, and SPKI
  matching. RSA key generation is not in Velith (use OpenSSL or another
  tool); keys under 2048 bits or with a mismatched modulus are refused.
  `npm run test:sig` runs 321 checks on native and Wasm; `npm run test:rsasign`
  runs 79 checks on RSA signing, vectors, refusals and Node cross-checks.
- `stdlib/tls_server.vel` is registered in `compiler/src/modules.ts` and
  `compiler/src/analysis.ts` as `tls_server`; it is a native-only TLS 1.3
  server over blocking `std/net`, and Wasm calls give E0401 naming the
  native-only call. Its API and limits are in
  [06-modules.md](06-modules.md).
- `scripts/test_tls_server.mjs` (`npm run test:httpsserver`, also in
  `npm test`, native only, offline-safe, skips when Node TLS is unavailable)
  runs real Node `tls.connect` clients against real Velith TLS servers on
  loopback: P-256 and Ed25519 certs, SNI/ALPN probes, 200 over TLS, KeyUpdate
  with rotated keys, 131072-byte body, 40000-byte POST echo, raw HRR,
  untrusted cert, wrong hostname, expired cert, key/cert mismatch, tampered
  Finished, unsupported ALPN, renegotiation injection, bad cert/key files,
  plain HTTP unchanged and Wasm E0401; 77 checks including P-256, Ed25519
  and RSA (RSA-PSS SHA-256 CertificateVerify 0x0804) certificates.
- `examples/https-server/` contains `main.vel`, the generated `cert.pem` and
  `key.pem`, and a real `transcript.txt` captured on 2026-12-22 (curl -v over
  TLS 1.3 with subject and leaf fingerprint, 200 and body; a Node
  `tls.connect` second request; a different-CA curl refusal with exit 60).
  `docs/https-server.html` is linked from the docs rails, `https.html`,
  `tls.html` and `index.html`; `docs/https.html` and `docs/tls.html` list the
  v0.42.0 server and remaining limits.
- Honest caveats: RSA signing and RSA certificates exist since v0.55, but RSA key generation for arbitrary keys stays external (OpenSSL or another tool), no real mail provider was tested, and the pure-Velith RSA code is not side-channel hardened; CI push is still blocked by
  token scope; Windows/macOS builds are not run in this workspace; the
  badssl.com rows in `test:https` still prove handshake refusal (alert 40
  before ServerHello), not certificate rejection.


## Keep-alive and `velith serve` (v0.43.0, D-0067)

Keep-alive is now the default in `std/http::server` and
`std/http::https_server`: several HTTP/1.1 requests are served one after
another on one connection, in order, with no pipelining (the next request is
read only after the previous response is fully written). Responses send
`connection: keep-alive`; a client `Connection: close` closes the connection;
an idle connection closes after 5 s; the 64-connection cap stays; responses
use `Content-Length` or chunked framing when a handler sets
`transfer-encoding: chunked`; malformed requests get a JSON 400 and a clear
`http: malformed request:` / `https: malformed request:` log line; and
SIGINT/SIGTERM closes open connections and the listener through
`std/net::interrupted()` and C runtime signal handling. `http::server_once`
and `http::https_server_once` keep the old one-request-per-connection path.

`velith serve [dir]` is a new native-only CLI command (`compiler/src/serve.ts`,
`compiler/src/cli.ts`); `--wasm` / `--target wasm` fail with E0401. Flags:
`--port` (8080), `--host` (127.0.0.1), `--tls`, `--cert`, `--key`, `--index`
(index.html), `--no-index`, `--gzip`, `--log`, `--quiet`, `--cors` (off).
With `--tls` and no cert/key it generates `.velith/cert.pem` and
`.velith/key.pem` with the same generator as `velith cert` (or reuses both
when present), prints the leaf SHA-256 fingerprint and the exact
`curl --cacert .velith/cert.pem https://localhost:<port>/` command. Path
safety, MIME types, ETag/Last-Modified/304, HEAD, single Range 206/416, the
site 404 page, 405, CORS, gzip rules and logging are specified in
[20-static-file-server.md](20-static-file-server.md). Tested by
`scripts/test_serve.mjs` (`npm run test:serve`, 127 checks) with real
`velith serve` processes on loopback and Node http/https clients. Docs page:
`docs/serve.html`. Limits: local only, no ACME, no HTTP/2, no compression for
ranges, no caching proxy, no virtual hosts, no CGI, no process manager,
single-threaded event loop, no directory listing and no auth; self-signed
certificates stay local. Honest gaps: CI push is blocked by token workflow
scope and Windows/macOS builds were not run; the badssl.com alert-40 caveat
from v0.41 remains (badssl refuses TLS 1.3 before ServerHello, so the live
negative rows prove handshake refusal, not certificate rejection).

## WebSockets (v0.44.0, D-0068)

Wasm `web` host imports `web_ws_open`, `web_ws_send_text`, `web_ws_send_binary`,
`web_ws_close` and `web_ws_ready_state`; `ws_open` uses closure glue
`__vel_call_closure0`, `__vel_call_closure1` and `__vel_call_closure1s` and
`ws_send_binary` passes a `List<Int>` pointer. Native `std/ws` adds SHA-1,
masking helpers and `net::try_write_bytes` (nonblocking write for the WS
outbox; `MSG_DONTWAIT`, returns Ok(0) on EAGAIN). `stdlib/http` upgrades
sockets in both plain and HTTPS loops. `scripts/test_ws.mjs` (`npm run
test:ws`, in `npm test`) checks 31 items with real `velith run
examples/chat-server/main.vel` processes, Node 24 WebSocket, raw frames,
generated-cert `wss://` and idle timeout; `docs/ws.html` is the docs page.
Limits: no permessage-deflate, no HTTP/2 or HTTP/3, no SSE, no origin check,
single-threaded poll loop with the 64-connection cap, no clustering, no auth
or persistence, memory-only history and one subprotocol only. Honest gaps:
CI push is blocked by token workflow scope; Windows/macOS builds were not
run; the badssl.com alert-40 caveat from v0.41 remains.
