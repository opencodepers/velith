# Velith

Velith is a fast, readable and safe programming language for apps, websites,
AI training and heavy maths. It compiles to native code and to WebAssembly
from one codebase.

> Status: early development (v0.5.0, Phase 1). The language core works:
> functions, `let`/`var`, `if`/`else`, `while`, `Int`, `Float`, `Bool`,
> `String`, `Unit`, structs, enums with `match`, `List<T>`, generic
> functions, the built-ins `len`, `str`, `to_string`, `int`, `float`,
> `assert` and `push`, type inference, native builds and a Wasm back end for
> numbers, booleans, text, lists, structs, enums and `match`, with memory freeing. Syntax and features can change before v1.0.

## Live demos

Nine real demos written in Velith, compiled to WebAssembly and run in your
browser: **https://opencodepers.github.io/velith/**

One screen, nine demos: pick one in the left rail (or with keys 1 to 9), run
it in place, read the `.vel` source beside it and copy the source. Each demo
has a share link, and the theme switch in the top bar is saved in
`localStorage`.

The demo sources are in [`demos/`](demos/) and the site is in [`docs/`](docs/).
The design reference is [`docs/design-system.html`](docs/design-system.html):
the tokens, type faces, mark, components, motion and scrollbar rules that
the site follows.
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

Requirements: Node.js 24 or later and a C compiler (`gcc` or `clang`).

```sh
# Check a program
node compiler/src/cli.ts check examples/hello.vel

# Compile to C, build and run
node compiler/src/cli.ts run examples/hello.vel

# Build a native binary
node compiler/src/cli.ts build examples/fib.vel -o fib

# Print the generated C
node compiler/src/cli.ts emit-c examples/hello.vel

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
```

## What works today (v0.5.0)

- Lexer and parser with line and column positions and clear errors.
- Type checker with local inference: return types, `let` types, integer
  literals that become `Float` when a `Float` is expected.
- Structs (value semantics), enums with `match` (exhaustive), `List<T>`
  (shared handle, runtime bounds check), generic functions by
  monomorphization.
- Strings: literals, `+` concatenation, `==`/`!=`, `len`, `str`/`to_string`.
- Built-ins: `len`, `str`, `to_string`, `int`, `float`, `assert`, `push`.
- Typed IR shared by the back ends.
- C99 back end: built with `clang` (LLVM) or `gcc` into a native binary.
- WebAssembly back end: writes a `.wasm` binary directly. Supports numbers,
  booleans, `String`, `List<T>`, structs, enums, `match`, `for x in list`,
  generic instances, string concatenation, conversions and `assert`, with a
  free-list heap and reference counting that frees strings, lists and heap
  structs/enums at scope end.
- Demo site with nine real demos on GitHub Pages, built as one screen with
a fixed rail (chips on a phone), dark and light themes, real error
messages, Reset, Copy, keyboard control and a share link per demo.
- Design system in `docs/design-system.html`: tokens, type, mark, components,
motion, scrollbar rules and voice. The demo site uses those tokens as the
only source of colour, type, spacing, radius and motion.

Known limits: the C back end does not free heap memory yet; reference cycles
in Wasm are not collected; WebAssembly DOM APIs and a browser playground are
not built yet. Planned next: modules and `import`,
`if` as an expression, string interpolation, the standard library, the
formatter, the linter and the package manager. See [ROADMAP.md](ROADMAP.md)
and [TASKS.md](TASKS.md).

## Repository layout

| Path | Contents |
| --- | --- |
| `compiler/src/` | The Velith compiler: lexer, parser, checker, IR, C and Wasm back ends, CLI |
| `compiler/tests/` | Tests for the compiler, run with `node:test` |
| `demos/` | Velith demo sources, the single-file Wasm loader and a README |
| `docs/` | Spec in `docs/spec/`, the design system in `docs/design-system.html` and the static demo site served by GitHub Pages |
| `examples/` | Runnable example programs |
| `scripts/` | Repository lint, demo build and demo check scripts |
| `.github/workflows/` | CI: tests on Linux, macOS and Windows, lint, secret scan, dependency review |
| `PROGRESS.md` | What is done and what comes next |
| `TASKS.md` | Open tasks, grouped by phase |
| `DECISIONS.md` | Design decisions and the reasons for them |
| `CHANGELOG.md` | Release history |

## Documentation

- [Design system](docs/design-system.html)
- [Specification index](docs/spec/README.md)
- [Language overview](docs/spec/01-overview.md)
- [Roadmap](ROADMAP.md)

## Contributing

Read [CONTRIBUTING.md](CONTRIBUTING.md). All work goes through pull requests.

## Licence

MIT. See [LICENSE](LICENSE).
