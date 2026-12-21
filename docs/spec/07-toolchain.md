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

### Browser compiler bundle (v0.7)

`compiler/src/browser.ts` is the browser entry: it parses, loads, checks and
emits Wasm for one file. `scripts/build_playground.mjs` bundles it with
esbuild into `docs/playground-compiler.js` (esbuild is a dev-only dependency;
no Node built-ins are in the bundle; `node:fs` and `node:path` use small
browser shims). The playground page calls `VelithPlayground.compile(source)`,
which returns Wasm bytes or a diagnostic with code, message, line and column.

### Front end

| Stage | File | Job |
| --- | --- | --- |
| Lexer | `compiler/src/lexer.ts` | Turns text into tokens. Skips comments and spaces. Reports bad characters and unterminated strings or comments. |
| Parser | `compiler/src/parser.ts` | Builds the AST from tokens. Reports syntax errors with a hint. |
| Module loader | `compiler/src/modules.ts` | Resolves `import name` / `import name as alias` to `.vel` files next to the importer, rejects cycles and missing exports with E0406, renames imported items with a unique internal prefix and merges all files into one program. `import web` resolves to the built-in DOM module (v0.7). |
| Type checker | `compiler/src/checker.ts` | Infers and checks types. Builds the typed IR. Reports type errors. |

### Typed IR

The typed IR (`compiler/src/ir.ts`) is a small tree of functions, statements
and expressions. Every expression has a resolved type. Both back ends read
only the IR, never the AST. This keeps the back ends independent and makes
new back ends easy to add.

### Back ends

| Back end | File | Output | Status |
| --- | --- | --- | --- |
| C99 | `compiler/src/codegen_c.ts` | C source, built with `clang` (LLVM) or `gcc` | Implemented for all current features (structs, enums, match, lists, generics, built-ins, `if` expressions, interpolation lowered to string concatenation, nested/module functions) |
| WebAssembly | `compiler/src/codegen_wasm.ts` | `.wasm` binary, written directly (no external assembler) | Implemented for all current language features: `Int`, `Float`, `Bool`, `String`, `Unit`, `List<T>`, structs, enums, `match`, `for`, generics, string concat/equality, `len`, `str`/`to_string`, `int`/`float` conversions, `push` and `assert`, with reference-counted freeing (v0.5); `if` expressions use result-typed Wasm `if` blocks, interpolation lowers to string concat, nested functions (`outer$inner`) and imported module functions (`__modN__name`) are not exported (v0.6) |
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
  a function `__vel_alloc(size: i32) -> i32`. `__vel_alloc` is a best-fit
  free-list allocator with a bump top: it scans the free list for the
  smallest fitting block, splits it when the remainder is at least 32 bytes,
  and grows memory with `memory.grow` only when nothing fits. Freed blocks
  go back on the free list through `free_raw(ptr)`. `drop_string`, generated
  per-type drop functions and generated clone functions handle ownership.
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
  traps with `unreachable` when the condition is false.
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
- Generated C is C99. It compiles with `clang -O2` and `gcc -O2`.

## Command line

The command is `velith` (run from source as `node compiler/src/cli.ts`).

| Command | Job | Status |
| --- | --- | --- |
| `velith check <file>` | Lex, parse and type-check. Print errors. No output files. | Implemented |
| `velith run <file>` | Build for the host and run the program. | Implemented |
| `velith build <file> -o <out>` | Build a native binary. | Implemented |
| `velith build --target wasm <file> -o <out.wasm>` | Build a Wasm module. | Implemented |

All commands take the root `.vel` file of a project. `import` resolves files next to the importing file, so `velith run app.vel` builds `app.vel` plus every module it imports.
| `velith emit-c <file>` | Print the generated C to standard output. | Implemented |
| `velith fmt` | Format source files. | Planned (phase 2) |
| `velith lint` | Report style and likely bugs. | Planned (phase 2) |
| `velith test` | Find and run `test` blocks. | Planned (phase 2) |
| `velith add`, `remove`, `install`, `publish` | Package manager commands. | Planned (phase 2) |
| `velith repl` | Interactive prompt. | Planned (phase 2) |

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
| `E04xx` | Driver and back ends | file not found, unsupported feature for a target, C compiler failed |

The exact list of codes lives in the compiler source and grows with it.

## Planned tools

| Tool | Job | Phase |
| --- | --- | --- |
| Formatter | One canonical style. No options to argue about. | 2 |
| Linter | Style rules and likely bugs, with fixes where safe. | 2 |
| Test runner | `test "name" { ... }` blocks, clear pass and fail output. | 2 |
| Debugger | Breakpoints and stepping through DWARF debug info from the C back end. | 2 |
| Language server (LSP) | Completion, go to definition, find references, inline errors, formatting. | 2 |
| Editor extension | VS Code first, then others that use LSP. | 2 |
| Docs site | Generated reference plus guides. Hosted on GitHub Pages. | 7 |
| Playground | Compile and run Velith in the browser with the Wasm back end. Hosted on GitHub Pages. | 7 |

## Testing

- Unit tests for the lexer, parser and type checker.
- End-to-end tests: compile each example to C, build it, run it, compare the
  output. Compile to Wasm, run it in Node.js with host imports, compare the
  output. String programs are run on both back ends and compared.
- Demo checks: `node scripts/build_demos.mjs` builds every demo to
  `docs/demos/*.wasm`; `node scripts/check_demos.mjs` loads each module with
  `demos/velith.js` and checks the demo results.
- CI runs the tests on Linux, macOS and Windows for every pull request.
