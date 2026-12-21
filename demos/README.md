# Velith demos

Real demos written in Velith and compiled to WebAssembly. The site in
`docs/` is static: no framework, no build tools on the page side, no
dependencies.

## Demos

| Demo | Source | What it does |
| --- | --- | --- |
| Calculator | `demos/calculator.vel` | Add, subtract, multiply and divide two numbers |
| Compound interest | `demos/interest.vel` | Shows the final amount and interest earned |
| Rock, paper, scissors | `demos/rps.vel` | Plays one round against the computer |
| Guess the number | `demos/guess.vel` | Says low, high or correct for a secret number 1 to 100 |
| Text tools | `demos/text.vel` | Echoes text, counts UTF-8 bytes and shouts it |

## Build and run

From the repository root:

```sh
# Build every demos/*.vel to docs/demos/<name>.wasm and copy the loader
node scripts/build_demos.mjs

# Serve the site (any static server works)
python3 -m http.server 8000 --directory docs
```

Open <http://localhost:8000/>. The pages need a web server because
`fetch` cannot read local files from `file://`.

To check the built modules without a browser:

```sh
node scripts/build_demos.mjs
node scripts/check_demos.mjs
```

The check script loads each `.wasm` with the same loader file the pages
use, starts `main`, calls the demo functions and compares the results.

## How a page uses Velith

`demos/velith.js` (copied to `docs/velith.js` by the build script) is the
only JavaScript file. It fetches the `.wasm` module, creates the host
imports the Wasm ABI needs, calls `main`, puts the printed lines into the
element with `data-output`, and binds buttons:

```html
<button data-call="calc" data-args="a:Float,op:Int,b:Float" data-returns="String">Calculate</button>
```

On a click the loader reads the arguments from elements with those `id`s,
calls the exported Velith function, and puts the returned text into the
element with `data-result`. Argument types are `Int`, `Float`, `String`,
`Bool`, `Seed` (the current time as an `Int`, used for the random move),
and fixed values such as `player:Int=0`.

## Wasm ABI (v0.3)

This is the interface between a Velith `.wasm` module and the loader:

- `memory` and `__vel_alloc(size: i32) -> i32` are exported.
- A `String` value is an `i32` pointer into linear memory. At that address
  there is a 4-byte little-endian byte length, then the UTF-8 bytes, then a
  zero byte.
- Every non-generic Velith function is exported by its name. `Int` is
  `i64` (`BigInt` in JavaScript), `Float` is `f64`, `Bool` is `i32`
  (0 or 1), `String` is `i32`, and `Unit` returns nothing.
- Host imports in module `env`, used only when the program needs them:
  `print_i64`, `print_f64`, `print_bool`, `print_str(ptr)`,
  `str_f64(f64) -> i32`, `parse_i64(ptr) -> i64` and
  `parse_f64(ptr) -> f64`.
- `Lists`, structs, enums and `match` are not supported by the Wasm back
  end yet. Programs that use them get error E0401. Use `--target native`
  for those features.

The interface is described in `docs/spec/07-toolchain.md`.
