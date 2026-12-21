# Changelog

All notable changes to Velith are recorded in this file.

The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).
Velith follows [Semantic Versioning](https://semver.org/) from v0.1.0.

## [Unreleased]

### Planned

- Modules and `import`, `if` as an expression, nested functions, string
  concatenation and interpolation.
- Standard library, formatter, linter, test runner and package manager.

## [0.2.0] - 2026-12-21

Language extension for Phase 1. Early development; syntax can still change.

### Added

- Structs: declaration, literal, field read and field assignment (on `var`
  bindings only). Structs have value semantics. Recursive-by-value types are
  error E0320; recursion through `List<T>` is allowed.
- Enums: declaration, `Enum::Variant` and `Enum::Variant(value)`, plus `match`
  as an expression with single-expression arms. `match` must be exhaustive
  (E0322). The scrutinee must have a known enum type.
- `List<T>`: list literals, index read and write, list length, and
  `push(list, value)`. Lists have shared-handle reference semantics and a
  runtime bounds check.
- Generic functions `fn name<T, U>(...)`, compiled by monomorphization.
  Type arguments are inferred from call arguments only (missing inference is
  E0323). A bare `T` value is opaque: storage, passing, returning and
  `List<T>` operations only.
- Built-ins: `len`, `str`, `int`, `float`, `assert` and `push`. New error code
  E0324 for a wrong built-in argument type.
- New checker error codes E0320 to E0324.
- C back end support for structs, enums, `match`, lists, generic instances
  and all new built-ins.
- Wasm back end: generic scalar instances, `int(Float)`, `float(Int)` and
  `assert`. `String`, `List<T>`, structs, enums, `match`, `len`, `str`,
  `push` and `int`/`float` on strings return error E0401.
- Tests for structs, enums, lists and built-ins, on both back ends where the
  Wasm back end applies. 101 tests in total.
- Examples: `points.vel`, `shapes.vel`, `lists.vel`, `builtins.vel`.
- Spec updated: `docs/spec/02-syntax.md`, `03-types.md`, `04-memory.md`,
  `07-toolchain.md`, `01-overview.md`.
- Decisions D-0012 to D-0020 in `DECISIONS.md`.

### Changed

- The project repository is now `github.com/opencodepers/velith` (D-0020).
- Parser errors E0314 and E0316 are now checker errors.
- `[1, 2.5]` and `[[1], [2.5]]` become `Float` lists.

### Known limits

- List heap memory is not freed yet (known memory leak, D-0018).
- Wasm still does not support `String`, lists, structs or enums (phase 3).
- Struct methods and `if` as an expression are not done yet.
- Native builds use GCC or Clang through generated C; a direct LLVM IR back
  end is planned for phase 7.
- No prebuilt binaries: run the compiler from source with Node.js 24.

## [0.1.0] - 2026-12-21

First release. Early development; the language core is experimental.

### Added

- Project setup: public repository, MIT licence, tracking files, community
  files, issue and pull request templates.
- Phase 0 specification in `docs/spec/`: overview, syntax, types, memory
  model, concurrency model, modules, toolchain, package manager design,
  roadmap and release plan.
- CI: compiler tests on Linux, macOS and Windows; tests with both gcc and
  clang on Linux; strict TypeScript type check; repository lint; secret scan;
  dependency review on pull requests.
- Compiler written in TypeScript for Node.js 24 with zero runtime
  dependencies (dev-only: `typescript`, `@types/node`):
  - lexer with line and column tracking and error codes E01xx;
  - parser for the v0.1 core with error codes E02xx;
  - type checker with inference, return-path checks and error codes E03xx;
  - typed IR shared by both back ends;
  - C99 back end, built with clang (LLVM) or gcc;
  - WebAssembly back end for `Int`, `Float`, `Bool` and `Unit` (`String`
    returns error E0401);
- Command line: `velith check`, `run`, `build`, `build --target wasm`,
  `emit-c`, `--version`, `--help`.
- Examples: `hello.vel`, `fib.vel`, `factorial.vel`, `pi.vel`.
- 70 compiler tests covering the lexer, parser, type checker, diagnostics,
  the native back end and the Wasm back end.

### Known limits

- `String` is not supported by the Wasm back end yet (planned for phase 3).
- No structs, enums, lists, generics or modules yet.
- No formatter, linter, package manager or standard library yet.
- Native builds use GCC or Clang through generated C; a direct LLVM IR back
  end is planned for phase 7.
- No prebuilt binaries: run the compiler from source with Node.js 24.

[Unreleased]: https://github.com/opencodepers/velith/compare/v0.2.0...HEAD
[0.2.0]: https://github.com/opencodepers/velith/releases/tag/v0.2.0
[0.1.0]: https://github.com/opencodepers/velith/releases/tag/v0.1.0
