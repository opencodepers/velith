# Progress

Last update: 2026-12-21 (v0.5.0).

## Current phase

Phase 0: complete. Phase 1: first compiler works. v0.3 added `String` in the
Wasm back end and a live demo site. v0.4 rebuilt the demo site as one screen
that follows the Velith design system. v0.5 closes the Wasm feature gap:
lists, structs, enums, `match`, `for x in list`, a reference-counted
free-list heap that frees strings and lists, a differential C/Wasm test over
all examples, and three more demos on the same rail (nine total). Phase 1
continues with modules, `if` as an expression, nested functions and string
interpolation.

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
- v0.5 Wasm features (D-0025): lists (literal, index bounds check, `len`,
  `push` growth, pass/return, `for`), structs (fields in declaration order,
  literals, read/write, value copy), enums (tag plus payload slots), `match`
  lowered to branches with payload binding, and `for x in list { ... }` with
  `break`/`continue` on both back ends.
- v0.5 memory: every Wasm heap block has a 16-byte header (refcount, size,
  kind, free-list next). Strings, lists and heap structs/enums are reference
  counted; scope end, `break`/`continue`/`return` and field overwrite drop
  owned values; a best-fit free-list allocator with splitting reuses freed
  blocks and grows memory with `memory.grow` only when needed. Cycles leak
  (documented limit); the C back end still does not free heap memory.
- v0.5 tests: 124 pass (`npm test`), including new Wasm list/struct/enum/
  `match`/`for` tests, a loop-allocation test that checks Wasm memory stays
  at 65536 bytes across 100000 iterations, and a differential test that runs
  every `examples/*.vel` through both back ends and compares output.
- v0.5 examples: `squares.vel`, `catalog.vel`, `alloc_loop.vel`.
- v0.5 demos: `stats.vel` (lists), `shapes.vel` (structs + enum + `match`),
  `alloc.vel` (allocation loop); site rail has nine panels, 14 visible
  controls, keys 1 to 9; `check_demos.mjs` has 275 assertions.
- `to_string` alias and `String + String` on the C back end too.
- 108 tests pass locally with gcc (`npm test`, `npm run typecheck`,
  `node scripts/lint_repo.mjs` all pass).
- v0.4 design system: `docs/design-system.html` (Velith design system 1.0)
  is in the repo and linked from the README as the design reference (D-0023).
- v0.4 demo site (D-0024): `docs/index.html` is one screen with a fixed rail
  of six numbered demos (chips on a phone) and six panels that swap in
  place. Each panel shows the running demo, the `.vel` source in a dark code
  block with Copy, one line about what it shows and a share link. Dark is
  the default; the light theme switch in the top bar saves `velith-theme` in
  `localStorage`. Skip link, visible focus rings, aria labels, 44 px touch
  targets and custom scrollbars. Plain-word field errors, Reset, keyboard
  submit, keys 1 to 6 to switch demos, hash routes and redirect pages for
  the old demo URLs.
- Sixth demo `demos/collatz.vel`: counts Collatz steps and shows the real
  wasm size and call time. All six demos are in `demos/`; the site shows
  live numbers only (result from the Wasm call, size from the fetched bytes,
  time from `performance.now()`).
- `scripts/build_demos.mjs` builds every `demos/*.vel` to
  `docs/demos/<name>.wasm`, copies each `.vel` source to `docs/demos/` and
  copies the loader to `docs/velith.js`. `scripts/check_demos.mjs` loads each
  module with the real loader and checks the site controls, links, aria
  wiring and design tokens: 205 assertions pass.
- Browser check (Chromium on the local preview): all six demos auto-run and
  answer correct results, field errors show plain words, Reset and Copy
  work, Enter submits the guess, key 4 switches demos, the theme switch
  survives a reload (light stays light, code block stays dark), and the
  layout is right at 360 px (chips row, one column, no horizontal page
  scroll) and 1440 px (fixed rail, two columns, no overflow). Controls
  measure 44 px tall.
- GitHub Pages enabled from `main` branch, folder `/docs`. Live site:
  https://opencodepers.github.io/velith/
- Examples: `hello.vel`, `fib.vel`, `factorial.vel`, `pi.vel`, `points.vel`,
  `shapes.vel`, `lists.vel`, `builtins.vel`, `squares.vel`, `catalog.vel`,
  `alloc_loop.vel`.
- CI workflow (ubuntu, macos, windows; gcc and clang; lint; gitleaks;
  dependency review) and `scripts/lint_repo.mjs`. BLOCKED: `.github/workflows/ci.yml`
  is in the working folder but not pushed, because the given token has no
  `workflow` scope. Until it is pushed, GitHub CI does not run.
- v0.1.0, v0.2.0 and v0.3.0 were tagged and released. Release v0.3.0 has
  notes and a `SHA256SUMS` asset:
  https://github.com/opencodepers/velith/releases/tag/v0.3.0
  Source archives v0.3.0: tar.gz sha256 052e11cf702803892afd69b1e9fb973ccbad409ff678fdc93e9de5b209461467,
  zip sha256 d7a49f7d013a96152f7b3f110d3c90d66868cbbf9ade9782802333e48157cb57.
- Release v0.4.0 is published with notes and a `SHA256SUMS` asset:
  https://github.com/opencodepers/velith/releases/tag/v0.4.0
  Pages build `built` for `ed39941`; live index, collatz.wasm
  (`application/wasm`), collatz.vel and design-system.html all return 200.
  Source archives v0.4.0: tar.gz sha256 c51c1a7d3fa8dbc941f4e8af202e7ab0fea18a9e2495f73efd07ca47c39fc27a,
  zip sha256 aa0fd6d0fcdfc2d7d9471ac8bf921d35406e86dd9d9a84bbe7bca609b953f554.
- Release v0.5.0 is published with notes listing what moved and what is still
  unsupported: https://github.com/opencodepers/velith/releases/tag/v0.5.0
  Assets: `velith-v0.5.0.tar.gz` (sha256 3fb9e629cb5be7f946f51cef438f210c450c219538fbcaadffdd74ac21606b91),
  `velith-v0.5.0.zip` (sha256 36582307446b80c867224213ddff34634aeaf40df3c948cd0436708f8611285f)
  and `SHA256SUMS.txt`.
  Pages build `built` for `87838a8`; live browser check on
  https://opencodepers.github.io/velith/ shows nine panels, all six old demos
  still answer correctly, and the new stats, shapes and alloc demos return
  their expected results (alloc default 50000 iterations shows Total length
  738890). `alloc.wasm` size 2.1 KB in the live panel.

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
5. Phase 3 next: Wasm DOM API and browser playground. Optional: add freeing
   to the C back end and a cycle collector for Wasm reference cycles.

## Open questions

None.
