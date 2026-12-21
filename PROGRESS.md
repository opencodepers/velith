# Progress

Last update: 2026-12-21 (v0.2.0).

## Current phase

Phase 0: complete. Phase 1: first compiler works; the v0.2 language extension
(structs, enums, `match`, `List<T>`, generics, built-ins) works and is tested
on Linux with gcc. Release v0.2.0. Phase 1 continues with modules, `if` as an
expression, nested functions and string operations.

## Done

- Name check; public repo `opencodepers/velith` (MIT). The earlier pushes to
  `creagonlabs/velith` were to the wrong account; the owner will remove that
  repo (D-0020).
- Phase 0 spec in `docs/spec/` (9 documents plus index).
- Community files: CONTRIBUTING, CODE_OF_CONDUCT, SECURITY, ROADMAP,
  CHANGELOG, issue templates, pull request template.
- Compiler in `compiler/src/` (TypeScript, Node 24, zero runtime deps):
  lexer, parser, type checker with inference, typed IR, C99 back end, Wasm
  back end (Int, Float, Bool, Unit), CLI (`check`, `run`, `build`,
  `build --target wasm`, `emit-c`).
- v0.2.0 language features: structs (value semantics), enums and exhaustive
  `match`, `List<T>` (shared handle, runtime bounds check), generic
  functions by monomorphization, built-ins `len`, `str`, `int`, `float`,
  `assert`, `push`.
- Wasm back end: generic scalar instances, `int(Float)`, `float(Int)`,
  `assert`. String, List, struct, enum and match give error E0401.
- 101 tests pass locally with gcc; `npm test`, `npm run typecheck` and
  `node scripts/lint_repo.mjs` pass.
- Examples: `hello.vel`, `fib.vel`, `factorial.vel`, `pi.vel`, `points.vel`,
  `shapes.vel`, `lists.vel`, `builtins.vel`.
- CI workflow (ubuntu, macos, windows; gcc and clang; lint; gitleaks;
  dependency review) and `scripts/lint_repo.mjs`. BLOCKED: `.github/workflows/ci.yml`
  is in the working folder but not pushed, because the given token has no
  `workflow` scope. Until it is pushed, GitHub CI does not run.
- First pull request merged (#1, in the old repo); v0.1.0 tagged and released
  there. The full history including tag v0.1.0 is pushed to
  `opencodepers/velith`. Release v0.2.0 is published with notes and a
  `SHA256SUMS` asset: https://github.com/opencodepers/velith/releases/tag/v0.2.0
  Source archives v0.2.0: tar.gz sha256 e576355643cb59226d08f3ec0c36409e4ff4d7ecea2918ee5d381db9ac7f8b9b,
  zip sha256 cc7097107d6211a81f3e685c4ec7de0298ac4f84ea2b916eb4bad3324a9a70b4.

## Next steps (exact)

1. Push `.github/workflows/ci.yml` with a token that has `workflow` scope
   (or paste it in the GitHub web editor), then check the first CI run for
   Linux, macOS and Windows and fix any platform problem. (macOS and Windows
   are UNVERIFIED until then.)
2. Enable secret scanning, push protection and Dependabot alerts in the new
   repo settings if the API allows it.
3. Phase 1 next: modules and `import`, `if` as an expression, nested
   functions, string concatenation and interpolation. Spec change in
   `docs/spec/` + DECISIONS first. Add tests for both back ends.
4. Standard library and tooling: formatter, linter, test runner, package
   manager.
5. Free list memory (allocator design) and Wasm String support (phase 3)
   with a linear memory layout and a string print import.

## Open questions

None.
