# Velith demos

Real demos written in Velith and compiled to WebAssembly. The site in
`docs/` is static: no framework, no build tools on the page side, no
dependencies. It follows the Velith design system in
[`docs/design-system.html`](../docs/design-system.html).

## Demos

| Demo | Source | What it does |
| --- | --- | --- |
| Calculator | `demos/calculator.vel` | Add, subtract, multiply and divide two numbers |
| Compound interest | `demos/interest.vel` | Shows the final amount and interest earned |
| Rock, paper, scissors | `demos/rps.vel` | Plays one round against the computer |
| Guess the number | `demos/guess.vel` | Says low, high or correct for a secret number 1 to 100 |
| Text tools | `demos/text.vel` | Echoes text, counts UTF-8 bytes and shouts it |
| Collatz steps | `demos/collatz.vel` | Counts the steps to reach 1 and shows the real call time |
| Square list | `demos/stats.vel` | Builds a list with `push`, returns it from a function and reads it with `for` |
| Shape match | `demos/shapes.vel` | Structs and enums; `match` picks a shape branch and binds its values |
| Alloc loop | `demos/alloc.vel` | Allocates a string and a list in a loop; Wasm frees and reuses the memory |

## The site

`docs/index.html` is one screen with nine panels. A fixed rail of numbered
demos on desktop becomes a row of chips on a phone. Picking a demo swaps
the stage in place, updates the hash (`#calculator`, `#interest`, `#rps`,
`#guess`, `#text`, `#collatz`, `#stats`, `#shapes`, `#alloc`) and runs the demo with its default inputs.
Each panel shows the running demo, the `.vel` source in a dark code block
with a Copy button, and one line about what it shows.

The old demo URLs (`calculator.html`, `interest.html`, `rps.html`,
`guess.html`, `text.html`, `collatz.html`, `stats.html`, `shapes.html`,
`alloc.html`) are redirect pages to
`index.html#<name>`, so a link can be shared either way.

Every number in a result, wasm size line or call time comes from the
running program: the result comes back from the Wasm call, the size comes
from the fetched `.wasm` bytes, and the time is measured around the call
with `performance.now()`. Input defaults are only starting values.

Keys `1` to `9` switch demos when focus is not in a field. Input errors
use plain words ("Use a number, for example 60.") and mark the field with
`aria-invalid`. Reset puts the starting values back and reruns the demo.
The theme switch in the top bar saves `dark` or `light` in `localStorage`
under `velith-theme`.

## Tasks app and playground (v0.7)

`demos/tasks.vel` is a complete task list app written in Velith. It imports
the built-in `web` module, keeps its rows in the page DOM, and uses a
`Task` struct, a `Status` enum with `match`, a list seed, `if` and string
interpolation. Its page is `docs/app.html`; `scripts/build_demos.mjs` builds
it to `docs/demos/tasks.wasm` like the other demos. `scripts/check_demos.mjs`
drives it with a small fake DOM: seed rows, status toggle, typed input add,
empty-input hint and Clear list.

`docs/playground.html` compiles and runs Velith in the browser. Build its
local compiler bundle with:

```sh
cd compiler && npm install && cd ..
node scripts/build_playground.mjs
```

That writes `docs/playground-compiler.js` (a small minified IIFE exposing
`VelithPlayground.compile(source)`), with browser shims for `node:fs` and
`node:path`. `docs/playground.js` edits the source, shows formatted compile
errors with line and column, and runs the Wasm with `Velith.instantiate`.
`import web` works in the playground; other imports give E0406.

## Build and run

From the repository root:

```sh
# Build every demos/*.vel to docs/demos/<name>.wasm, copy each .vel source
# to docs/demos/, and copy the loader to docs/velith.js
node scripts/build_demos.mjs

# Serve the site (any static server works)
python3 -m http.server 8000 --directory docs
```

Open <http://localhost:8000/>. The pages need a web server because
`fetch` cannot read local files from `file://`.

To check the built modules and the site markup without a browser:

```sh
node scripts/build_demos.mjs
node scripts/check_demos.mjs
```

The check script loads each `.wasm` with the same loader file the pages
use, starts `main`, calls the demo functions, compares the results, and
checks the site controls, links and design tokens.

## How a page uses Velith

`demos/velith.js` (copied to `docs/velith.js` by the build script) is the
shared loader for the site, the app and the playground. It fetches the
`.wasm` module and the `.vel` source, creates the host imports the Wasm ABI
needs, calls `main` and puts the printed lines into `[data-output]`, then
binds each panel form. `Velith.instantiate(bytes, onLine, options)` also
accepts `{ document, onLog }` for the DOM module and tool pages use
`Velith.initTheme()`:

```html
<form data-form data-fn="calc" data-returns="String">
  <input data-arg data-type="Float" data-example="60">
  <select data-arg data-type="Int">...</select>
  <button type="submit">Calculate</button>
  <button type="button" data-reset>Reset</button>
</form>
```

On submit the loader reads the arguments from `[data-arg]` controls, calls
the exported Velith function, and puts the returned text into
`[data-result]`. Argument types are `Int`, `Float`, `String`, `Bool` and
`Seed` (the current time as an `Int`, used for the random move). Each
panel also has `[data-copy]`, `[data-source-text]`, `[data-wasm-meta]`,
`[data-time]` and `[data-output]` slots.

## Wasm ABI (v0.5)

This is the interface between a Velith `.wasm` module and the loader:

- `memory` and `__vel_alloc(size: i32) -> i32` are exported. Every heap
  block has a 16-byte header before the returned payload pointer: refcount
  `i32` at `ptr-16`, block size at `ptr-12`, kind at `ptr-8`, free-list next
  at `ptr-4`. The allocator is a best-fit free list that splits blocks and
  grows memory with `memory.grow` only when needed; reference counting frees
  strings, lists and heap structs/enums at scope end.
- A `String` value is an `i32` payload pointer into linear memory. At that
  address there is a 4-byte little-endian byte length, then the UTF-8 bytes,
  then a zero byte.
- Every non-generic Velith function is exported by its name. `Int` is
  `i64` (`BigInt` in JavaScript), `Float` is `f64`, `Bool` is `i32`
  (0 or 1), `String`, `List<T>`, structs and enums are `i32` payload
  pointers, and `Unit` returns nothing.
- Host imports in module `env`, used only when the program needs them:
  `print_i64`, `print_f64`, `print_bool`, `print_str(ptr)`,
  `str_f64(f64) -> i32`, `parse_i64(ptr) -> i64` and
  `parse_f64(ptr) -> f64`.
- DOM imports in module `env` (v0.7, only when the program uses them):
  `web_by_id(ptr) -> i64`, `web_create(ptr) -> i64`,
  `web_append(parent: i64, child: i64)`, `web_set_text(node: i64, ptr)`,
  `web_set_attr(node: i64, name: i64, value: i64)`,
  `web_get_attr(node: i64, name: i64) -> i32`,
  `web_get_value(node: i64) -> i32`, `web_set_value(node: i64, ptr)`,
  `web_on(node: i64, event: i64, handler: i64)`,
  `web_clear_children(node: i64)` and `web_log(ptr)`. A `Node` value is an
  `i64` handle into the loader table; handle `0` means no element. Returned
  strings are fresh Wasm strings made with `__vel_alloc`.
- `List<T>`, structs, enums, `match`, `for`, `push` and `len(List)` work in
  Wasm. Reference cycles leak (known limit); the C back end still does not
  free heap memory.

The interface is described in `docs/spec/07-toolchain.md`.
