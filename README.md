# Velith · [Get started in five minutes](https://opencodepers.github.io/velith/start.html)

Velith is a fast, readable and safe programming language for apps, websites,
AI training and heavy maths. It compiles to native code and to WebAssembly
from one codebase.

> **Status: early development — v0.89.0, released 27 December 2026.**
>
> - One source compiles to native C and WebAssembly, with strings, lists,
>   structs, generic functions, modules with `pub` visibility, `Result`/`Option`, and managed memory.
> - Enums can recurse (`enum Tree { Leaf, Node(Int, Tree, Tree) }`), and
>   `match` must cover every variant; errors give a code, a file and a line.
> - `Int` arithmetic is always checked on both back ends (E0330 overflow,
>   E0331 divide/remainder by zero; no wrapping fast mode), and recursion stops
>   at 4096 active user calls with E0332 instead of crashing the stack.
> - The standard library covers JSON, HTTP and TLS/crypto, tensors and
>   autodiff, a timeline/animation module, and browser DOM and WebGL APIs.
> - Tools: `velith fmt`, `lint`, `test`, `prove` and `explain`, a language
>   server, a package manager, a browser playground and a format-and-run studio.
> - Known limits: proofs cover Nat, Bool, Int, Tree, a fixed Chain type and a
>   bounded user-enum schema (several independent enums per proof, Int/Bool/self
>   fields, single-match structural model functions; there is still no general
>   enum induction; v0.89 adds multi-enum/Bool schema, Int edge laws with
>   runtime rules, `product`/`sum_map_inc`, `E0340` and REPL `:type`; v0.88 adds
>   `enum_induction`, Int division/remainder/ordering laws, the sum lemmas and
>   `E0339`; v0.87 adds Chain `chain_induction`; v0.85 checks `sorted_cons` and
>   the `[2, 1]` counterexample but no sorting algorithm theorem; Int laws are
>   proved over the mathematical Int model, without machine overflow); `match`
>   guards do not count toward exhaustiveness and guard-dependent reachability
>   is not decided statically; overflow and stack safety are unproved; phone,
>   screen-reader, hardware-GPU and macOS checks are not done.
>
> [All releases](https://github.com/opencodepers/velith/releases) · [CHANGELOG](CHANGELOG.md)

## A real example

`examples/treefold.vel` uses a recursive enum and complete `match` expressions
to count, fold and mirror a small tree. Run it with `--target wasm` to use the
WebAssembly back end.

```vel
// Velith recursive enum example (v0.82).
// Builds a binary tree with the recursive enum Tree, folds it to count nodes
// and sum labels, mirrors it with pattern matching, and prints the results.
enum Tree {
    Leaf,
    Node(Int, Tree, Tree),
}

// Count the nodes in a Tree.
fn tree_size(t: Tree) -> Int {
    return match t {
        Tree::Leaf => 0,
        Tree::Node(_, l, r) => 1 + (tree_size(l) + tree_size(r)),
    }
}

// Fold the Tree to the sum of its labels.
fn tree_fold(t: Tree) -> Int {
    return match t {
        Tree::Leaf => 0,
        Tree::Node(v, l, r) => v + (tree_fold(l) + tree_fold(r)),
    }
}

// Mirror the Tree by swapping the left and right children at each Node.
fn tree_mirror(t: Tree) -> Tree {
    return match t {
        Tree::Leaf => Tree::Leaf,
        Tree::Node(v, l, r) => Tree::Node(v, tree_mirror(r), tree_mirror(l)),
    }
}

// Build a small tree, fold it, mirror it, and print the measured values.
fn main() {
    let t = Tree::Node(
        1,
        Tree::Node(2, Tree::Leaf, Tree::Node(4, Tree::Leaf, Tree::Leaf)),
        Tree::Node(3, Tree::Leaf, Tree::Leaf),
    )
    let folded = tree_fold(t)
    let mirrored = tree_mirror(t)
    print(
        "tree size " + from_int(tree_size(t)) + " fold " + from_int(folded) + " mirrored fold " +
            from_int(tree_fold(mirrored)),
    )
}
```

Both back ends print the same line:

```sh
$ node compiler/src/cli.ts run examples/treefold.vel
tree size 4 fold 10 mirrored fold 10
$ node compiler/src/cli.ts run examples/treefold.vel --target wasm
tree size 4 fold 10 mirrored fold 10
```

## Try it

- **Browser playground:** https://opencodepers.github.io/velith/playground.html
- **Learn Velith:** https://opencodepers.github.io/velith/learn.html
- **Install from one archive** (Node.js 24 or newer; Linux or macOS):

```sh
curl -fsSL https://raw.githubusercontent.com/opencodepers/velith/main/scripts/install.sh | bash
```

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
- **WebGL demos:** https://opencodepers.github.io/velith/gl.html and
  https://opencodepers.github.io/velith/glfield.html — a lit rotating cube and
  a 5,000-instance instanced field, both written in Velith and run as Wasm.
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

## What works today (v0.89.0)

Current capabilities are listed below. v0.89.0 extends the bounded user-enum
schema to several independent enums and `Bool` (`BList`, `wide_two_enums`;
general enum induction is still open and the exact limits are in spec chapters
50 and 51), adds the remaining Int division/remainder edge laws with stated
runtime rules (`E0331` zero divisor, `E0330` overflow, no Int floor/ceil
operators; false `idiv(7, 0) == 0` and `irem(7, 0) == 0` fail `P004`), adds
`product` and `sum_map_inc` to `stdlib/mathproof.vel`, the named `E0340`
same-scope mutable redeclaration diagnostic (same message, help and span on C
and Wasm) and REPL `:type <expr>`. Earlier: v0.88.0 added a bounded user-enum
schema for proof induction (`enum_induction`, `PList` in `stdlib/wideproof.vel`,
`wide_plist_len_append`), checked Int division/remainder/ordering laws with
`P004` false-claim evidence, the `sum_append`/`sum_reverse` list-sum lemmas in
`stdlib/mathproof.vel`, the `E0339` same-scope shadow diagnostic and persistent
REPL history with `:save`/`:load`. Earlier releases: v0.87.0 added the sound `Chain` subset
of enum induction (`chain_induction` plus the compiled Chain bridge), five Int
laws (`wide_int_mul_sub_distrib`, `wide_int_mul_sub_distrib_left`,
`wide_int_mul_neg_neg`, `wide_int_mul_neg_one`, `wide_int_add_sub_right`),
`std::text` `starts_with`/`ends_with`/`replace_all`, the named `E0338`
match-guard diagnostic and the line-based `velith repl [--wasm]`; v0.86.0 added six checked Int
multiplication laws, `pub` on struct fields and methods with `E0336`/`E0337`
and `std::text`/`std::time` helpers; v0.85.0 added
top-level `pub` visibility (`E0333`/`E0334`/`E0335`), the `sorted` predicate with
`sorted_cons` and the `[2, 1]` counterexample, and four `std::text` helpers;
v0.82.0 added recursive enums and compiled Tree proofs; v0.83.0 added `match`
wildcards, nested patterns and guards. Release-by-release history is in
[CHANGELOG.md](CHANGELOG.md), newest first, one heading per version.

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
- `std/math` (v0.32, built-in, C and Wasm): `sqrt`, `pow`, `exp`, `log`,
  `log10`, `sin`, `cos`, `tan`, `floor`, `ceil`, `round`, `trunc`, `min`,
  `max`, `clamp`, `abs`, `sign`, `hypot` and constants `PI` and `E`; the older
  math built-ins stay.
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

- Checked numbers and bounded recursion (v0.84): `Int` `+`, `-`, `*`, `/`, `%`
  and unary `-` are always checked on C and Wasm. Overflow stops with named
  error `E0330` (including `INT64_MIN / -1`, `-INT64_MIN` and intermediate
  results), division or remainder by zero with `E0331`, and `INT64_MIN % -1`
  is `0`; there is no fast-wrap release mode. Messages carry the operation,
  file and line and match on both back ends. Recursion is limited to 4096
  active user calls including `main`; the next call stops with `E0332`
  `recursion limit exceeded: maximum call depth is 4096 frames` (measured
  boundary `rec(4094)` passes and `rec(4095)` fails on both back ends;
  unguarded measured crashes were 6825 frames max on Node Wasm after checked
  codegen and about 523,815 on native C in this VM). The proof kernel adds
  `int_induction` (base at 0, up step +1, down step -1) and proves
  `wide_int_add_comm` (`forall a b: Int. iadd(a, b) == iadd(b, a)`) in 13
  steps; `stdlib/wideproof.vel` is 11 theorems / 80 steps and 125 explanation
  claims. Limits: no wrapping mode; browser/macOS stack depth and huge-frame
  stack safety are unmeasured; sorted-list and general enum induction remain
  unproved. Spec chapter 46. `compiler/tests/v084.test.ts` adds 4 Node tests
  (476 total).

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
statement boundary. `Int` is always checked (no wrapping fast mode): overflow
is `E0330` and division/remainder by zero is `E0331`; recursion is capped at
4096 active user calls with `E0332` (not a proof of stack safety for huge
frames, and browser/macOS stack depth is unmeasured); machine overflow and
stack depth are not proved. Known v0.9 limits: CPU only (GPU back ends are
blocked); `Tensor / Float` is not included. Planned next: more standard
library, debugger, language server and foreign packages. See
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
- [Checked integers, recursion limit and Int induction (spec 46, v0.84.0)](docs/spec/46-checked-integers-recursion-and-int-induction.md)
- [`pub` visibility, sorted lists and text helpers (spec 47, v0.85.0)](docs/spec/47-pub-visibility-sorted-lists-and-text-helpers.md)
- [Int multiplication laws, field and method visibility and stdlib helpers (spec 48, v0.86.0)](docs/spec/48-int-multiplication-field-and-method-visibility-and-stdlib-helpers.md)
- [Chain induction, Int laws, text helpers, E0338 and the REPL (spec 49, v0.87.0)](docs/spec/49-chain-induction-int-laws-text-helpers-e0338-and-repl.md)
- [User enum schema induction, Int division/remainder/ordering, sum lemmas, E0339 and REPL persistence (spec 50, v0.88.0)](docs/spec/50-user-enum-schema-int-division-sum-lemmas-e0339-and-repl-persistence.md)
- [Multi-enum/Bool schema, Int division edge cases, product and sum_map_inc, E0340 and REPL :type (spec 51, v0.89.0)](docs/spec/51-multi-enum-bool-schema-int-edges-product-e0340-repl-type.md)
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
