# Progress

Last update: 2026-12-21 (v0.3.0).

## Current phase

Phase 0: complete. Phase 1: first compiler works; v0.3 adds `String` in the
Wasm back end, string concatenation, `to_string`, and a live demo site on
GitHub Pages. Release v0.3.0. Phase 1 continues with modules, `if` as an
expression, nested functions and string interpolation.

## Done

- Name check; public repo `opencodepers/velith` (MIT). The earlier pushes to
  `creagonlabs/velith` were to the wrong account; the owner will remove that
  repo (D-0020).
- Phase 0 spec in `docs/spec/` (9 documents plus index).
- Community files: CONTRIBUTING, CODE_OF_CONDUCT, SECURITY, ROADMAP,
  CHANGELOG, issue templates, pull request template.
- Compiler in `compiler/src/` (TypeScript, Node 24, zero runtime deps):
  lexer, parser, type checker with inference, typed IR, C99 back end, Wasm
  back end, CLI (`check`, `run`, `build`, `build --target wasm`, `emit-c`).
- v0.2 language features: structs, enums and exhaustive `match`, `List<T>`,
  generic functions by monomorphization, built-ins `len`, `str`, `int`,
  `float`, `assert`, `push`.
- v0.3 Wasm features (D-0021): `String` (i32 pointer to length + UTF-8 +
  NUL), exported `memory` and `__vel_alloc`, string literals in a data
  segment, bump allocator, `String + String`, byte-wise `==`/`!=`,
  `len(String)`, `str`/`to_string`, `int(String)`, `float(String)`. Host
  imports `print_str`, `str_f64`, `parse_i64`, `parse_f64` are emitted only
  when used. Lists, structs, enums, `match` and `push` still give E0401.
- `to_string` alias and `String + String` on the C back end too.
- 108 tests pass locally with gcc (`npm test`, `npm run typecheck`,
  `node scripts/lint_repo.mjs` all pass).
- Demo programs in `demos/`: calculator, compound interest, rock paper
  scissors, guess the number, text tools. Single-file loader
  `demos/velith.js`, no dependencies, no build step. `demos/README.md`.
- Demo site in `docs/` (home page and five demo pages, one dark responsive
  stylesheet with custom scrollbars). `scripts/build_demos.mjs` builds every
  demo to `docs/demos/*.wasm`; `scripts/check_demos.mjs` loads each module
  with the real loader and passes 49 assertions.
- GitHub Pages enabled from `main` branch, folder `/docs` (API returned
  201). Live site: https://opencodepers.github.io/velith/ (Pages build
  status `built`; the live calculator page was run in a real browser and
  returned `16`).
- Examples: `hello.vel`, `fib.vel`, `factorial.vel`, `pi.vel`, `points.vel`,
  `shapes.vel`, `lists.vel`, `builtins.vel`.
- CI workflow (ubuntu, macos, windows; gcc and clang; lint; gitleaks;
  dependency review) and `scripts/lint_repo.mjs`. BLOCKED: `.github/workflows/ci.yml`
  is in the working folder but not pushed, because the given token has no
  `workflow` scope. Until it is pushed, GitHub CI does not run.
- v0.1.0 and v0.2.0 were tagged in the git history, which was moved to
  `opencodepers/velith`. Release v0.3.0 is published with notes and a
  `SHA256SUMS` asset: https://github.com/opencodepers/velith/releases/tag/v0.3.0
  Source archives v0.3.0: tar.gz sha256 052e11cf702803892afd69b1e9fb973ccbad409ff678fdc93e9de5b209461467,
  zip sha256 d7a49f7d013a96152f7b3f110d3c90d66868cbbf9ade9782802333e48157cb57.

## Next steps (exact)

1. Push `.github/workflows/ci.yml` with a token that has `workflow` scope
   (or paste it in the GitHub web editor), then check the first CI run for
   Linux, macOS and Windows and fix any platform problem. (macOS and Windows
   are UNVERIFIED until then.)
2. Enable secret scanning, push protection and Dependabot alerts in the new
   repo settings if the API allows it.
3. Phase 1 next: modules and `import`, `if` as an expression, nested
   functions, string interpolation. Spec change in `docs/spec/` + DECISIONS
   first. Add tests for both back ends.
4. Standard library and tooling: formatter, linter, test runner, package
   manager.
5. Free list and string memory (allocator design) and Wasm support for
   lists, structs, enums and `match` (phase 3).

## Open questions

None.
