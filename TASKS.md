# Tasks

Status: `[ ]` open, `[x]` done, `[~]` in progress, `[!]` blocked.

## Phase 0: Spec, architecture, repo, CI

- [x] Check the name Velith (registries, GitHub, company registers)
- [x] Create `opencodepers/velith` (public, MIT); move off the wrong account `creagonlabs`
- [x] Write `DECISIONS.md` and record the name check
- [x] Write the spec in `docs/spec/`
- [x] Community files: CONTRIBUTING, CODE_OF_CONDUCT, SECURITY, CHANGELOG, ROADMAP
- [x] Issue and pull request templates
- [x] CI: build and test on Linux, macOS, Windows; lint
- [x] CI secret scan (gitleaks) and dependency review workflow
- [!] Push `.github/workflows/ci.yml` to GitHub: BLOCKED because the given token has no `workflow` scope. The file is ready in the working folder. Fix: push it with a token that has `workflow` scope, or paste it in the GitHub web editor.
- [ ] Enable secret scanning, push protection and Dependabot alerts in the `opencodepers/velith` repo settings
- [x] First pull request

## Phase 1: Lexer, parser, type checker, first compiler

- [x] Lexer with spans and clear errors
- [x] Parser for the v0.1 core grammar
- [x] Type checker with inference and clear errors
- [x] Typed IR
- [x] C back end (native through clang or gcc)
- [x] Wasm back end (Int, Float, Bool, Unit)
- [x] Wasm back end: String, concat, len, str/to_string, int/float conversions (v0.3)
- [x] Test runner and example programs (145 tests)
- [x] Run test programs end to end (exit test)
- [x] Release v0.1.0 (full history moved to `opencodepers/velith`)
- [x] Structs: declaration, literal, field access
- [x] Struct methods `fn (p: Point) len() -> Float`, called as `p.len()`, work on lists, fields and match results, in modules and on imported structs, with clear errors (v0.11)
- [x] Enums as struct fields and enums in lists on both back ends, with `match p.status` and payload reference counting (v0.11)
- [x] Function types and function values: pass, return, lists, struct fields; closures capture outer variables by value; E0318 on captured assignment (v0.11)
- [x] Built-ins `map`, `filter` and `fold` over `List<T>` on both back ends (v0.11)
- [x] Wasm reference-counted closures with per-target environment drop; memory reuse test (v0.11)
- [x] Formatter and linter support for methods, function types and `method_call`; W0507 counts function values as calls (v0.11)
- [x] Rewrite `demos/tasks.vel` with a `Task.row()` method and `fold` with a function value; rebuild demo; update `docs/app.html` notes (v0.11)
- [x] Enums and `match`
- [x] Lists and generics (`List<T>`)
- [x] Built-ins: `len`, `str`, `to_string`, `int`, `float`, `assert`, `push`
- [x] Release v0.2.0
- [x] Demo programs in Velith, loader, demo site in `docs/` (v0.3)
- [x] Build and check scripts for the demos (`scripts/build_demos.mjs`, `scripts/check_demos.mjs`)
- [x] Publish the demo site on GitHub Pages: https://opencodepers.github.io/velith/
- [x] Release v0.3.0
- [x] Design system in `docs/design-system.html`, linked from README as the design reference (v0.4)
- [x] Single-screen demo site in `docs/index.html`: rail, six live panels, dark/light theme saved in localStorage, plain-word errors, Reset, Copy, keyboard, share links, custom scrollbars, 44 px targets (v0.4)
- [x] Sixth demo: Collatz steps with real wasm size and call time (`demos/collatz.vel`)
- [x] Extend `scripts/check_demos.mjs` for the collatz demo and the new site controls (205 assertions)
- [x] Release v0.4.0
- [x] `for x in list_expr { ... }` loop syntax on both back ends (v0.5)
- [x] Wasm lists: linear-memory allocator, index, `len`, `push` growth, `for`, passing and returning lists (v0.5)
- [x] Wasm structs and enums: field layout, literals, field read/write, value copy, enum tags, `match` branches with payload binding (v0.5)
- [x] Wasm memory freeing: reference counting with per-type drop/clone and a best-fit free list; loop allocation test proves memory stops growing (v0.5)
- [x] Differential C/Wasm test over all examples plus struct/enum/list/`for` program (v0.5)
- [x] Examples `squares.vel`, `catalog.vel`, `alloc_loop.vel`; demos `stats.vel`, `shapes.vel`, `alloc.wasm`/`alloc.vel` on the rail (v0.5)
- [x] Extend `scripts/check_demos.mjs` to 9 panels and 14 visible controls (275 assertions)
- [x] Release v0.5.0
- [ ] Confirm CI passes on Linux, macOS and Windows runners
- [x] String concatenation with `+`
- [x] Modules and `import` (v0.6)
- [x] `if` as an expression (v0.6)
- [x] Nested functions with no captures and E0318 capture error (v0.6)
- [x] String interpolation with `{expr}` and `\{`/`\}` escapes (v0.6)
- [x] Multi-file demo on the rail: `ledger.vel` importing `format.vel` and `mathx.vel`; 10 panels, 15 visible controls, 296 demo assertions (v0.6)
- [x] Release v0.6.0
- [x] Built-in `web` DOM module for Wasm (`by_id`, `create`, `append`, `set_text`, `set_attr`, `get_attr`, `get_value`, `set_value`, `on`, `clear_children`, `log`), real `i64` handles, event handler dispatch by name and `env.web_*` imports; native E0401 (v0.7)
- [x] Interactive tasks app in Velith (`demos/tasks.vel`, `docs/app.html`) using lists, structs, `match`, interpolation and the DOM API, with DOM interaction checks in `scripts/check_demos.mjs` (v0.7)
- [x] Browser playground (`docs/playground.html`) with a locally bundled TypeScript compiler, four examples, plain errors with line and column, and `import web`; other imports E0406 (v0.7)
- [x] Release v0.7.0
- [x] `velith fmt`: deterministic idempotent whole-grammar formatter with comment preservation, `--check`, rules in spec and D-0028; all repo `.vel` files formatted (v0.8)
- [x] `velith lint`: W0501 to W0507 warnings with code, line, column and message; `--deny` turns warnings into errors (v0.8)
- [x] `velith test`: `#[test]` functions run on both back ends with assert message and line on failure, summary, exit 1 and `--filter`; example `tests-project/`; `assert(cond, "message")` (v0.8)
- [x] Repo checks: `npm run fmt:check`, `npm run lint`, `npm run test:velith` and `scripts/lint_repo.mjs`; playground bundle and demos rebuilt (v0.8)
- [x] Release v0.8.0
- [x] Release v0.9.0
- [x] Playground multi-file IDE: virtual project files with add, rename, delete and Entry, CLI module rules and E0406, clickable errors with file, line and column (v0.10)
- [x] Playground bundles `stdlib/tensor.vel` and `stdlib/nn.vel` at build time; five ready projects generated from `examples/`; `import web` still works (v0.10)
- [x] Playground autosave in `localStorage`, Reset, Ctrl/Cmd+Enter, compile/run status line, labels and focus rings (v0.10)
- [x] Release v0.10.0
- [x] Release v0.11.0 (struct methods, enum fields/lists, function values and closures, `map`/`filter`/`fold`)
- [x] Stateful `web::on` handlers: function values `fn() -> Unit` / `fn(Node) -> Unit`, capturing closures, shared `List<T>` state cells, loader listener replacement and closure drop, memory flat over 100,000 rebinds (v0.12)
- [x] Standard library built-ins for strings, lists and math without imports, on C and Wasm, with clear E0301/E0303/E0316/E0324 errors (v0.12)
- [x] Second real app: budget tracker `demos/budget.vel` -> `docs/budget.html` with add/delete, rail category filter, totals and per-category totals, empty and error states (v0.12)
- [x] Playground preset `state` from `examples/playground/state.vel`; six generated presets; playground bundle rebuilt (v0.12)
- [x] Formatter and linter updates for capturing handlers and state cells; all repo Velith files formatted (v0.12)
- [x] Release v0.12.0
- [x] `velith.toml` manifest (name, version, entry, `[dependencies]` path entries), `velith init <name>`, project-mode `velith build`/`run`/`check`, local path dependencies and `--` program arguments; clear E0407 manifest errors, cycles and transitive dependencies (v0.13)
- [x] Native `std/io` module (`read_file`, `write_file`, `append_file`, `file_exists`, `remove_file`, `make_dir`, `list_dir`, `args`, `env`, `read_line`, `print`, `eprintln`) on the C back end and native CLI; Wasm gives E0401 (v0.13)
- [x] `std/json` module (`stdlib/json.vel`) with `Json` values, `parse`, `serialize`, key/index get and set, array push, constructors and typed reads on C and Wasm; clear invalid-JSON errors; `from_codepoint` built-in (v0.13)
- [x] Real CLI app `examples/todo/` with manifest, JSON storage, add/list/done/remove/clear/help, filters, sorted open-first output, README, recorded `transcript.txt` and `docs/todo.html` walkthrough (v0.13)
- [x] Playground preset `json` from `examples/playground/json.vel`; seven presets; bundle rebuilt (v0.13)
- [x] Formatter, linter and tests for manifests, `std::io`, `std/json`, `from_codepoint` and the todo CLI; spec chapter 14, D-0036, README and CHANGELOG updated (v0.13)
- [x] Release v0.13.0
- [x] Browser storage in `web`: `storage_available`, `storage_get` (`""` when missing), `storage_set`, `storage_remove`, `storage_clear`; clear unavailable/full error strings; loader glue with refcounting (v0.14)
- [x] `web::fetch(url, on_done, on_error[, timeout_ms])` with `fn(Int, String) -> Unit` / `fn(String) -> Unit` callbacks, default 10000 ms timeout, clear network/timeout errors, closure drop after callback and flat memory test; JSON goes into `std/json`; real Open-Meteo test with skip note when offline (v0.14)
- [x] `web::set_timeout`, `web::set_interval`, `web::clear_timeout`, `web::clear_interval` with the same closure move/drop rules (v0.14)
- [x] Budget app persistence: JSON in browser storage (`velith-budget-expenses-v1`), empty first visit, save/load, Reset button removing the key, storage error status (v0.14)
- [x] Live weather page `demos/weather.vel` -> `docs/weather.html` using keyless Open-Meteo JSON with loading/error/retry states and rail cities, same design system (v0.14)
- [x] Playground preset `live` (storage + fetch + timer), async output update, eight presets, bundle rebuilt at 223,979 bytes (v0.14)
- [x] Formatter, linter, `v014.test.ts` (11 tests), spec chapter 15, D-0037, README, CHANGELOG, TASKS and PROGRESS for browser storage/fetch/timers (v0.14)
- [x] Release v0.14.0
- [x] `Result<T, E>` and `Option<T>` built-in generic enums with payloads (`Ok`, `Err`, `Some`, `None`), usable in return types, struct fields, list elements and `match` (v0.15)
- [x] `expr?` for Result and Option with matching-return-type checks and E0327/E0301 suggestions; `unwrap`/`expect` with file and line in failure messages; `panic(String)` on C and Wasm (Wasm console + page error state) (v0.15)
- [x] Honest fallible stdlib: `parse_int`/`parse_float` return Result with `_or` fallbacks, `std/json parse`, `std/io read_file`/`write_file`, `web::fetch` `on_done(String)` / HTTP errors to `on_error`; CHANGELOG migration notes (v0.15)
- [x] Update `examples/todo`, `demos/budget.vel`, `demos/weather.vel` and playground presets for Result/Option/`?`; add `errors` preset (nine presets) and rebuild bundle at 235,620 bytes (v0.15)
- [x] Teaching page `docs/errors.html` with five examples and real outputs, linked from the home page and playground (v0.15)
- [x] Formatter/linter support for `?`, Result/Option and new built-ins; `v015.test.ts` (10 tests), demo assertions, spec chapter 16, D-0038, README, CHANGELOG, TASKS and PROGRESS (v0.15)
- [x] Release v0.15.0
- [x] `Map<K, V>` built-in hash map with insert/replace, get (`Option<V>`), get_or, remove (`Option<V>`), contains, length, is_empty, clear, keys and values; `Set<T>` with add, remove, contains, length, clear and to_list; `String`/`Int`/`Float` keys with E0328 diagnostics (v0.16)
- [x] Deterministic insertion order on C and Wasm; reference semantics; `for key in map.keys()` documented (no tuple destructuring in grammar); Wasm flat memory over 100,000 create/insert/remove/drop iterations for Map and Set (v0.16)
- [x] Rewrite todo id lookup (`Map<Int, Int>`) and budget per-category totals (`Map<String, Float>`); add `demos/wordfreq.vel` and `docs/wordfreq.html` using Map and Set with real output (v0.16)
- [x] Playground `collections` preset showing Map and Set (ten presets), bundle rebuilt at 258,401 bytes; demo assertions updated to 745 (v0.16)
- [x] Formatter/linter support for Map/Set; `v016.test.ts` (5 tests), spec chapter 17, D-0039, README, CHANGELOG, TASKS and PROGRESS (v0.16)
- [x] Release v0.16.0
- [x] C runtime reference counting for heap strings, lists, maps, sets, closures and captured environments, enum payloads and structs holding heap values; managed object headers and per-type clone/drop/trace ops (v0.17)
- [x] C trial-deletion cycle collector at block/loop exits (thresholded) and program exit; recursive list/map/closure cycles freed in long loops without freeing reachable cycles (v0.17)
- [x] Counting-allocator leak harness in normal `npm test` over strings, lists, maps, sets, closures, enums, cycles, JSON parse/serialize, the real todo CLI, C/Wasm parity, and a 1,000,000-iteration stress case (measured peak 432 bytes, final 0 live bytes) (v0.17)
- [x] Docs and spec: `docs/spec/18-native-memory.md`, updated `04-memory.md`, D-0040, README, CHANGELOG, TASKS and PROGRESS; removed the C does not free heap memory limit (v0.17)
- [x] Release v0.17.0
- [x] `velith.lock` with exact version, source, content checksum and dependencies per package plus a `lock_hash`; `velith build`/`run`/`check` honor it and fail clearly when the manifest and lockfile disagree; `velith update` re-resolves (v0.18)
- [x] Path, git (`tag`/`rev`/`branch`) and registry semver dependencies with highest matching version, transitive resolution, conflict diagnostics and cycle detection; cache under `~/.velith/cache` (`VELITH_HOME`), never inside the project (v0.18)
- [x] `velith add <name>[@range]`, `velith install` (idempotent restore from lockfile on a clean cache), `velith update`, `velith publish` (name/version/semver/license validation, version-taken rejection, source-only packing), `velith search` and `velith info` (v0.18)
- [x] Git-backed test registry in `registry/` (`index.json` format 1 plus `packages/*.tar.gz`) documented in spec chapter 08; publish local or official GitHub token commit; honest limits note that it is a git-backed index, not a hosted service (v0.18)
- [x] Real packages `velith-text` 1.0.0 and `velith-stats` 1.1.0, `examples/packages/report` CLI with committed lockfile, real captured session in `examples/packages/transcript.txt`, and live `docs/packages.html` linked from the site rail (v0.18)
- [x] `v018.test.ts` (10 tests), updated README/CHANGELOG/TASKS/PROGRESS/D-0041, demo build and playground rebuild (v0.18)
- [x] Release v0.18.0

- [x] Tuples and destructuring (`(a, b)`, `.0`/`.1`, `let`/`var`/`for` patterns, nested, `_`, errors) (v0.19)
- [x] Collection equality/hash: deep `==`/`!=` and `hash` on lists, maps (order-independent), sets and tuples (v0.19)
- [x] User-defined struct `Map`/`Set` keys with `hash() -> Int` and `eq(other) -> Bool`, E0328 names missing method (v0.19)
- [x] First-class functions: anonymous `fn (...) -> T { ... }`, captures, struct fields/maps, method refs, built-in values, arbitrary callee calls (v0.19)
- [x] Wasm cycle collection with trial deletion, generated trace/free dispatch, safe points and flat-memory proof (v0.19)
- [x] Demo/preset rewrite (`examples/playground/collections.vel`) using tuples, struct keys and an anonymous function; `docs/language-v019.html` (v0.19)
- [x] `v019.test.ts` (10 tests), docs/spec 02/03/04/12/17/18, README/CHANGELOG/TASKS/PROGRESS/D-0042, demo and playground rebuild (v0.19)
- [x] Release v0.19.0
- [x] Velith Sheets engine in pure Velith: formula parser/evaluator, cell and `$A$1` refs, ranges, precedence, concat, comparisons, SUM/AVERAGE/MIN/MAX/COUNT/IF/ROUND/ABS/CONCAT/LEN/UPPER/LOWER, error values and propagation, `#CIRC!` cycles, Map-backed store, reverse deps with dependants-only recalc plus full recalc, CSV import/export, TSV ranges, serialization, undo/redo (v0.20)
- [x] Velith Sheets Wasm app `demos/sheets.vel`: 80 x 26 frozen-header grid, navigation keys, Shift range selection, formula bar, toolbar, clipboard, CSV panel, localStorage save, download (v0.20)
- [x] `demos/sheets_test.vel`: 12 `#[test]` functions run on native C and Wasm (v0.20)
- [x] `docs/sheets.html` in the site design system, linked as the featured app from the index rail and page; intro with what it does not do; viewport fit and phone layout (v0.20)
- [x] Web API v0.20 (`event_*`, `prevent_default`, `focus`, `select`, `copy_text`, `download`, `paste_text`), enum `_` placeholders, `-lm` native link, Wasm Map/Set struct clone; `v020.test.ts` (4 tests) (v0.20)
- [x] Demo build skips `_engine.vel`/`_test.vel`; `check_demos.mjs` Sheets assertions (889 total); playground preset **Sheets formula engine** (11 presets) (v0.20)
- [x] README/TASKS/PROGRESS/CHANGELOG/DECISIONS/spec chapters 02/03/04/07/10 updated; version 0.20.0 (v0.20)
- [x] Release v0.20.0
- [x] Guided `docs/learn.html` tutorial: 13 runnable steps in the rail/section pattern with progress bar, Back/Next without page scroll, embedded compiler runs, real output/errors, copy and Open in playground; snippets in `examples/learn/*.vel`; `scripts/build_learn.mjs` verifies every snippet compiles/runs and writes `docs/learn-data.js` (v0.21)
- [x] Playground `?source=` base64url snippet loading with `?run=1` (v0.21)
- [x] Honest one-machine benchmarks: `scripts/bench.mjs` + `benchmarks/runner.c`, matched Velith/C/Node programs for matmul, word frequency, string join, list sort, recursive Fibonacci and JSON parse; identical-output verification; build/runtime/RSS, hardware, flags, disclaimer, explained slowdowns; Wasm build/size kept separate (v0.21)
- [x] Sheets polish: bold/italic/right-align, number format (thousands/fixed 2), fill handle with relative rewriting, drag column/row resizing with saved layout, copy/paste relative rewriting, `#REF!` literal support, seeded styles; engine tests 15 (v0.21)
- [x] `web` pointer APIs `event_x`, `event_y`, `capture`, `element_at` and event-target handler nodes (v0.21)
- [x] `v021.test.ts` (3 tests), extended `sheets_test.vel` (15), `check_demos.mjs` Learn/bench/Sheets assertions; README/CHANGELOG/TASKS/PROGRESS/DECISIONS/spec chapters updated; version 0.21.0 (v0.21)
- [x] Release v0.21.0
- [x] v0.21.1 visual fixes: Learn card header/Copy button, footer insets and grid, `1 line` status and wrapping, step 1 copy, fitted cards; base button/input rules and classes on every built control; index header trimmed and wide links hidden below 980px; `.code-block` scrolls long guide lines; `scripts/check_site.mjs` static site sweep; version 0.21.1 (v0.21.1)
- [x] v0.22.0 stable sort and string/JSON performance: stable O(n log n) merge sort for `sort`/`sort_by` on C and Wasm with 200,000-element sorted/reverse/stability tests; `std::text::Builder` (`push`, `push_char`, `push_int`, `push_float`, `to_string`, `length`); `byte_at` built-in; byte-level `std::json` parse/serialize with Builder and unchanged API/Result errors; 1 MB generated JSON round-trip test; Builder in stdlib tensor and wordfreq/train/Sheets demos; rerun `scripts/bench.mjs` and add v0.21.0 -> v0.22.0 table to `docs/benchmarks.html`; README/TASKS/PROGRESS/CHANGELOG/DECISIONS/spec 02/13/14 updated; demos and playground rebuilt (v0.22)
- [x] Release v0.22.0
- [x] v0.23.0 pure-text JSON, Map entries and loop bounds: `std::json::parse_text` pure text on C/Wasm, native-only `std::json_file` (`read_text`, `parse_file`), `parse` kept as text-compatible alias; Wasm GC safe-point ordering fix for struct/enum field evaluation (the 1 MB JSON `memory access out of bounds` root cause) with the 1 MB round-trip test running on C and Wasm; Map `get_or_insert`/`update` on C and Wasm with capture-free named functions called directly; `compiler/src/loop_bounds.ts` removing proven `list[i]` bounds checks with OOB trap tests on both back ends; browser demo `docs/json.html` with real compiler bundle; Wasm benchmark runs in `scripts/bench.mjs` and `scripts/bench-wasm-run.mjs`; v0.22.0 -> v0.23.0 table with Wasm numbers on `docs/benchmarks.html`; README/TASKS/PROGRESS/CHANGELOG/DECISIONS/spec chapters 02/14/16/17 updated; `v023.test.ts` (5 tests), existing v0.22 JSON 1 MB test extended to Wasm; demos, Learn data and playground rebuilt; version 0.23.0 (v0.23)
- [x] Release v0.23.0
- [x] v0.24.0 Wasm string/map/allocator/GC performance: `scripts/profile-wasm.mjs` real-counter profiler; fix Wasm `map_hash` String offset bug (hash UTF-8 bytes in place without copying); size-class free-list allocator (512 bins, low-memory heads); adaptive byte-based GC budget (2x live heap bytes); driver host string views (no full-string copy for slice/char_at/index_of/sort); JSON page output wrap/vertical scroll; v0.23.0 -> v0.24.0 benchmark table with Wasm (all target tasks within 10x native); `v024.test.ts` (3 tests) with full Wasm benchmark checksums; README/TASKS/PROGRESS/CHANGELOG/DECISIONS/spec 04/07/17 updated; demos/Learn/playground rebuilt; version 0.24.0 (v0.24)
- [x] Release v0.24.0
- [x] v0.25.0 package manager completion: `velith remove [--dev] <name>` deletes manifest/lock/cache entries and refuses with the requester's name when another package still needs it; `[dev-dependencies]` with `velith add --dev`/`remove --dev` (project-only, never resolved for a package that depends on it); lockfile version 2 with `dev = true` and automatic version 1 migration; `velith login`/`logout` storing the token in `~/.velith/config/credentials` mode 600 (never in project), publish refusing without a token and never printing it; publish runs `velith test` in the package folder first with `--skip-tests` warning; pre-release semver versions and `--pre` gating; `v025.test.ts` (7 CLI/semver tests); README/TASKS/PROGRESS/CHANGELOG/DECISIONS D-0049/spec 08/14/docs/packages.html updated; version 0.25.0 (v0.25)
- [x] Release v0.25.0
- [x] v0.26.0 beginner path: `velith new <name> [--template cli|web|lib]` and `velith new --list`; starter templates with manifest, entry, README, web `index.html` and `velith.js`, refusal on non-empty folders and exact next commands; `scripts/install.sh` for Linux/macOS; fixed one-screen `docs/start.html` with copyable commands and honest Windows manual steps; Start link next to Learn in site headers and README first-line link; `v026.test.ts` (5 tests), 287 tests total; README/TASKS/PROGRESS/CHANGELOG/DECISIONS D-0050/spec 07/14 updated; version 0.26.0 (v0.26)
- [x] Release v0.26.0
- [x] v0.27.0 Windows installer, no-compiler run path and spec pages: `scripts/install.ps1` with Node.js 24+ check, zip download, `$HOME\.velith\share\velith-<version>`, `velith.cmd` shim for cmd.exe/PowerShell and current-user PATH line (UNVERIFIED-WINDOWS; pwsh not available); `velith run --wasm` on the existing Wasm back end with same output as native for cli/lib, args after `--`, `io::args` host import, clear E0401 for other `std/io`, automatic fallback when no C compiler is found with a note and `--no-wasm-fallback`; spec chapters served at `/velith/spec/<chapter>.html` (Jekyll) and mirrored under `docs/docs/spec/` so the cited URLs work; `docs/start.html` six-step rail with Windows and no-compiler branches and honest UNVERIFIED-WINDOWS labels; `v027.test.ts` (5 tests), 292 tests total; README/TASKS/PROGRESS/CHANGELOG/DECISIONS D-0051/spec 07/14 updated; version 0.27.0 (v0.27)
- [x] Release v0.27.0
- [x] v0.28.0 language holes closed: generic functions as first-class values with explicit `::<...>` arguments and expected-type inference, E0326 naming exact type arguments with a fixed example, C/Wasm tests and formatter support; shared mutable closure captures boxed in heap cells on C/Wasm with `list_set`, read-only captures unchanged, E0318 for `let`/parameters, flat-loop leak and cycle tests, two closures seeing each other's writes; Option/Result `unwrap_or`, `map`, `map_err`, `and_then`, `ok_or`, `is_some`, `is_none`, `is_ok`, `is_err` with `?` usage, spec chapter 16 and errors page; budget demo rewritten to use `for_each_indexed::<Expense>` and a shared-state `visit` closure; `v028.test.ts` (9 tests), 301 tests total; README/TASKS/PROGRESS/CHANGELOG/DECISIONS D-0052/spec 03/12/16 updated; playground bundle rebuilt; version 0.28.0 (v0.28)
- [x] Release v0.28.0
- [x] v0.29.0 Built with Velith proof page and whole-page made app: `docs/built.html` gallery on the one-screen rail layout with 22 real entries (made page, Sheets, tasks, budget, weather, wordfreq, JSON, todo CLI, packages report CLI, 13 Learn examples, 11 playground presets, 11 demos) showing description, source files, compiled size, features, live link and proves-this line; honest "cannot be shown live in a browser" reasons plus transcript links for the native todo and packages CLIs; `scripts/build_built.mjs`/`scripts/built_data.mjs` regenerate `docs/built-data.js` from real files and measured compiled sizes; `scripts/check_site.mjs` recomputes data, checks freshness, required entries, live targets and reasons; gallery linked from site headers next to Learn and Start; `docs/made.html` nearly empty with whole interface created by `demos/made.vel` through web DOM (header, rail, panels, proof list, footer, toggle/add/reset/rail clicks), rebuilt by `build_demos.mjs`; `v029.test.ts` (3 tests), 304 tests total; README/TASKS/PROGRESS/CHANGELOG/DECISIONS D-0053/spec 07/10 updated; version 0.29.0 (v0.29)
- [x] Release v0.29.0
- [x] v0.30.0 editors: plain VS Code extension in `editors/vscode` (language id `velith`, `.vel` association, TextMate grammar for keywords/types/struct-enum-impl names/function and method names/strings with escapes and interpolation/numbers/comments/`#[test]` attributes/`-> => ? ::`, language configuration with comments/brackets/auto-close/pairs/indent rules, snippets `fn`, `struct`, `enum`, `match`, `for`, `if let`, `test`, `.vscodeignore`, README, no build step or dependencies); `velith lsp` (`compiler/src/lsp.ts`) JSON-RPC over stdio with `initialize`/`shutdown`/`exit`, `didOpen`/`didChange`/`didClose` -> `publishDiagnostics` with real compiler code/message/line/column/help, `textDocument/formatting` -> one full-document `TextEdit`, `-32601` for other methods, `-32700` for bad JSON, safe partial files; `velith --help` and README mention; `docs/editors.html` linked from site headers and made.vel; phone rail fixed with right-edge fade and thin visible scrollbar in `docs/style.css` and the inline copy in `docs/design-system.html`, `check_site.mjs` checks every rail page and the phone rule; `scripts/test_lsp.mjs` + `npm run test:lsp` (29 assertions), `v030.test.ts` (4 tests), 308 tests total; README/TASKS/PROGRESS/CHANGELOG/DECISIONS D-0054/spec 07+10 updated; version 0.30.0 (v0.30)
- [x] Release v0.30.0
- [x] v0.31.0 editor intelligence: `velith lsp` compiler-backed `textDocument/completion` (keywords, built-in types/functions, local/parameter/nested/module functions, struct/enum names, enum variants, list/map/set/option/result methods after a dot, `web::`/`io::`/`json::`/`math::`/`tensor::`/`text::` members, LSP kinds), `textDocument/hover` (types, signatures, one-line doc comment), `textDocument/definition` (struct/enum/variant/function/method/local/parameter/imported symbols across module graph), open-buffer module loader overrides, safe partial files; `compiler/src/analysis.ts`; VS Code extension runtime `editors/vscode/extension.js` with dependency-free spawn of `velith lsp`, start/stop/restart on config change, shared diagnostics, completion/hover/definition/formatting providers, one clear missing-binary message; `editors/vscode/package.json` main/activationEvents/commands/settings; `scripts/test_lsp.mjs` real temporary two-file project with struct method (65 assertions, was 29); `v031.test.ts` (4 tests), 312 tests total; version labels fixed (built-data carries package version, built.html renders it from data, all kickers aligned, `check_site.mjs` rule fails on disagreement); `docs/editors.html` and `editors/vscode/README.md` updated; README/TASKS/PROGRESS/CHANGELOG/DECISIONS D-0055/spec 07+10 updated; version 0.31.0 (v0.31)
- [x] Release v0.31.0
- [x] v0.32.0 everyday app basics: `std/time` (`now_ms`, `now_secs`, `elapsed_ms`, `elapsed_secs`, pure Velith `days_from_date`, `date_from_days`, `weekday`, `iso_date`, `split_duration`, `pad_left`, `pad2`, native-only `sleep_ms` rejected on Wasm with E0401), built-in `std/math` (17 functions plus `PI`/`E`, C and Wasm host mappings, matching results), pure Velith decimal-safe `std/format` (`format_fixed`, `format_grouped`, `format_thousands`, `format_percent`, `group_digits`, `round_half_up`; `0.1 + 0.2` -> `0.30`, `2.675` -> `2.68`); `demos/money.vel` loan and savings calculator with keyboard entry, result panel, month-by-month table, UTC clock line, custom scrollbars, phone layout and localStorage inputs; `docs/money.html` with real Wasm build, rail and built-gallery links; `scripts/built_data.mjs` money entry, `scripts/check_demos.mjs` money and twelfth `numbers` preset checks, `examples/playground/numbers.vel`; LSP stdlib members/constants for math/time/format; editors layout wrap fix at 390 px; `v032.test.ts` (6 tests), 318 tests total; README/TASKS/PROGRESS/CHANGELOG/DECISIONS D-0056/spec 06/07/10/13 updated and mirrored; version 0.32.0 (v0.32)
- [x] Release v0.32.0
- [x] v0.33.0 networking: native-only `std/net` TCP sockets (`connect`, `connect_timeout`, `listen`, `accept`, `read`, `write`, `write_all`, `set_timeout`, `close`, all `Result`, fds closed on error paths, POSIX `getaddrinfo`/`poll` timeouts), pure Velith `SocketAddr`/`socket_addr`/`parse_addr`/`text()`, Wasm `import std::net` compiles and calls give E0401; pure Velith `std/http` (`Request`, `Response`, `Route`, `Server`, `ClientResponse`, request line/header/body parsing, method/path routing with JSON 404/405, response and JSON helpers, `connection: close` one request per connection, client `get` with headers and timeout, `get_json`); `examples/server/` in-memory todo JSON API (`GET /health`, `GET /todos`, `POST /todos`) with explicit project-folder CLI path and `velith run examples/server`; `scripts/test_http.mjs` / `npm run test:http` (10 real fetch requests, 28 assertions, 0 failed) with `examples/server/transcript.txt`; `docs/server.html` walkthrough with real transcript, source, run commands and GitHub Pages callout, linked from index rail and `scripts/built_data.mjs` gallery entry with `liveNote`; limits no TLS/no async/one request per connection/no HTTP/1.1 chunked bodies/no WebSockets in docs page and spec; LSP net/http completion (74 assertions); `v033.test.ts` (3 tests), 321 tests total; README/TASKS/PROGRESS/CHANGELOG/DECISIONS D-0057/spec 06/07/13/14 updated and mirrored; version 0.33.0 (v0.33)
- [x] Release v0.33.0
- [x] v0.34.0 poll loop and rail chips: native-only `std/net::poll(fds, timeout_ms) -> Result<List<Int>, String>` over POSIX `poll` returning readable descriptors in input order (timeout -> `Ok([])`, invalid socket -> `Err("net::poll: invalid socket")`, negative timeout waits forever), Wasm `import std::net` compiles and `net::poll` gives E0401; `std/http` server now uses one single-threaded poll loop that accepts new connections while older ones send, buffers partial requests per client, keeps at most 64 open connections with JSON 503 `{"error":"server busy: too many open connections"}` when full, closes idle clients after a 5 s read timeout, still one `connection: close` request per connection and no chunked bodies; `npm run test:http` adds a slow client sending in pieces while 20 parallel GET /health requests return 200 JSON in ~10 ms, finishes the slow client with 200 JSON, checks the 65th connection gets JSON 503, transcript now 32 requests, 97 assertions, 0 failed; `docs/server.html` updated with new transcript, `poll` API, poll loop, 64 cap, 503 and limits (single-threaded poll loop, bounded connections, slowloris holds a slot until read timeout, no TLS, no async syntax, no WebSockets); phone rail `.rail-btn` no-wrap/no-shrink fix in `docs/style.css` and design-system inline copy plus `scripts/check_site.mjs` one-line chip rule; `v034.test.ts` (2 tests), 323 tests total, LSP 75 assertions; README/TASKS/PROGRESS/CHANGELOG/DECISIONS D-0058/spec 06/07/13/14 updated and mirrored; version 0.34.0 (v0.34)
- [x] Release v0.34.0
- [x] v0.35.0 cryptography foundation: pure Velith `std/crypto` (`stdlib/crypto.vel`) with `List<Int>` 0..255 bytes, `bytes_from_string`, `sha256`, `sha256_hex`, `sha256_bytes_hex`, `hmac_sha256`, `hmac_sha256_hex`, `constant_time_eq`, `base64_encode`/`base64_decode` (standard alphabet, padded or unpadded input, clear errors) and `hex_encode`/`hex_decode`; native-only `random_bytes(n)` from `/dev/urandom` via `compiler/src/crypto.ts` and `vel_crypto_random_bytes` (limit 1 MiB, negative error), Wasm compiles `import std::crypto` and refuses a real call with E0401 while pure functions run; `scripts/test_crypto.mjs` (`npm run test:crypto`, also in `npm test`) checks 111 assertions against published FIPS 180-4 SHA-256 vectors (empty, `"abc"`, 448-bit, 896-bit), RFC 4231 HMAC-SHA256 cases 1, 2, 3, 4, 6, 7, RFC 4648 base64/hex vectors (padded encode, padded and unpadded decode), exact error messages, `constant_time_eq`, native `random_bytes` and demo values on native and Wasm; `demos/crypto.vel` + `docs/crypto.html` live Wasm demo of salted 1000-round SHA-256 password records and HMAC-SHA256 API request signing, plainly labelled hashing/signing not encryption and not Argon2, plus real vector tables, not-yet limits (no TLS, no AES, no X25519, no certificate parsing, no public-key signatures, no SHA-1, no password-grade KDF) and TLS 1.3 plan; `examples/crypto/main.vel` + `transcript.txt` native OS-salt run; `docs/built-data.js` crypto gallery entry, index rail link, `check_site.mjs` required id, `check_demos.mjs` crypto checks; `compiler/tests/v035.test.ts` (2 tests), 325 tests total; README/TASKS/PROGRESS/CHANGELOG/DECISIONS D-0059/spec 06/07/13/14 updated and mirrored; version 0.35.0 (v0.35)
- [x] v0.36.0 TLS primitives and phone-width wrap: pure Velith `std/crypto` adds X25519 (`x25519_public`, `x25519_shared`, RFC 7748, 32-byte keys, scalar clamp, low-order rejection with `x25519: low-order point rejected (shared secret is all zeros)`), AES-128-GCM and AES-256-GCM (`aes_gcm_encrypt`/`aes_gcm_decrypt` plus `aes128_gcm_*`/`aes256_gcm_*`, 12-byte nonce, 16-byte tag, AAD, constant-time tag check, `aes-gcm: authentication failed`), HKDF-SHA256 (`hkdf_extract`/`hkdf_expand`/`hkdf_sha256`, RFC 5869, 8160-byte limit) and PBKDF2-HMAC-SHA256 (`pbkdf2_hmac_sha256`, RFC 7914, 1024-byte limit); `scripts/test_crypto.mjs` grows to 207 assertions on native and Wasm with hard-coded RFC 7748 X25519 vectors and low-order rejection, NIST SP 800-38D AES-128 TC1-4 and AES-256 TC13-16 with tampered tag/ciphertext/AAD/nonce failures, RFC 5869 HKDF cases 1-3, RFC 7914 PBKDF2 vector and exact error messages; crypto demo and example replace hand-rolled 1000 SHA-256 rounds with PBKDF2-HMAC-SHA256 (2000 iterations, `velith-pbkdf2-sha256$2000$salt$hash`, old `velith-sha256$1000$...` documented as legacy), `examples/crypto/transcript.txt` regenerated; `docs/crypto.html` updated with new APIs, vector tables, honest PBKDF2 wording and a section on what is in place vs what TLS 1.3 still needs (record layer, handshake messages, certificate parsing, signature verification; no TLS claimed); phone-width fix adds wrap rules in `docs/style.css`, `crypto-output` classes in `docs/crypto.html`, and `scripts/check_site.mjs` rules for missing wrap CSS, missing output classes and long unbreakable strings outside code/pre/table (plus every docs page static check at 390 px rules); `compiler/tests/v036.test.ts` (2 tests), 327 tests total; README/TASKS/PROGRESS/CHANGELOG/DECISIONS D-0060/spec 06/07/13/14 updated and mirrored; version 0.36.0 (v0.36)
- [x] v0.37.0 TLS 1.3 handshake layer and nowrap guard: pure Velith `stdlib/tls.vel` on `std/crypto` adds the record layer (TLSCiphertext framing, inner content type and padding, nonce = IV XOR seq, per-direction fail-closed sequence numbers, alerts and `close_notify`, typed AEAD tag failure with no partial plaintext), the SHA-256 key schedule with exact `tls13 ` labels through finished key/verify_data and resumption/exporter master secrets, handshake codecs for ClientHello, ServerHello/HelloRetryRequest, EncryptedExtensions, Certificate, CertificateVerify, Finished, NewSessionTicket and KeyUpdate, extensions supported_versions/supported_groups/signature_algorithms/key_share/server_name/ALPN and a pre_shared_key decode stub, and transcript hashing with HRR `message_hash`; `scripts/test_tls.mjs` (`npm run test:tls`, also in `npm test`) checks 181 assertions against RFC 8448 section 3 and section 5 (simple 1-RTT and HRR, intermediate secrets, byte-for-byte encrypted records, Finished both sides, codecs, negative record tests); `docs/tls.html` adds the decoded RFC 8448 trace, CSS state machine diagram and honest status (NO certificate parsing, NO public-key signature verification, NO trust store, NO P-256 ECDH, NO PSK handshake, NO KeyUpdate state/AEAD usage limits, NO `https://` in `std/http`, not safe to connect yet); phone-width fix wraps `.tool-head .label` below 620 px, shortens the TLS label, and `scripts/check_site.mjs` fails nowrap label/meta rules without narrow override or nowrap labels over 40 chars; `compiler/tests/v037.test.ts`; README/CHANGELOG/TASKS/PROGRESS/DECISIONS D-0061/spec 06/07/13/14 updated and mirrored; version 0.37.0
- [x] v0.38.0 Public-key signature verification and CertificateVerify input: pure Velith `stdlib/sig.vel` (`std::sig`, C and Wasm) verifies Ed25519 (RFC 8032 test vectors 1, 2, 3 and 1024-byte message; bad length, non-canonical S/R, off-curve and non-canonical key, small-order key/R, forged identity and wrong message rejected), ECDSA P-256 over SHA-256 (RFC 6979 and NIST CAVP vectors, strict DER or raw r||s, wrong message/flipped bits/out-of-range r and s/malformed DER rejected), RSA-PSS SHA-256 salt 32 and RSA PKCS#1 v1.5 SHA-256 on 2048/3072-bit keys (wrong padding/salt/message/tampered and modulus below 2048 rejected); P-256 scalar multiply, public derivation, ECDH (RFC 5903) and point validation; strict TLS SignatureScheme dispatch (0x0403, 0x0807, 0x0804, 0x0809, 0x0401) and `verify_dispatched`; `std/tls` `certificate_verify_input`/`server_certificate_verify_input`/`client_certificate_verify_input` build the RFC 8446 section 4.4.3 bytes (64 spaces + label + 0x00 + 32-byte hash); `std/crypto` adds SHA-512 and HMAC-SHA512 checked against FIPS 180-4 and RFC 4231; `scripts/test_sig.mjs` (`npm run test:sig`, also in `npm test`) checks 249 assertions on native and Wasm including the RFC 8448 section 3 CertificateVerify against the RSA key in the RFC certificate bytes (scheme 0x0804; test-only min_bits 1024 because the RFC key is 1024-bit, default policy rejects below 2048); `docs/signatures.html` adds plain-language what a signature proves, why a MAC cannot replace it, worked accepted/tampered examples, TLS code points, measured timings and honest status (no certificate parsing, no trust store, not safe to connect anywhere); linked from rail, tls.html and crypto.html with updated still-needed lists; `compiler/tests/v038.test.ts`; README/CHANGELOG/TASKS/PROGRESS/DECISIONS D-0062/spec 06/07/13/14 updated and mirrored; version 0.38.0
- [x] Release v0.37.0
- [x] Release v0.38.0
- [x] v0.39.0 X.509 certificates and phone-width table fix: `.table-wrap` gets scrolling scroll-box CSS in `docs/style.css` (overflow-x/y auto, custom scrollbar, focus ring) and `tabindex="0" role="region" aria-label` on `docs/signatures.html` tables (plus design-system table wrap); `scripts/check_site.mjs` requires every static `<table>` inside a scrolling wrapper and flags fixed widths over 390 px; checked with a real browser at 390 px (signatures, tls, crypto, money: clientWidth 375 = scrollWidth 375, no page sideways scroll); pure Velith `stdlib/x509.vel` (`std::x509`, C and Wasm) adds strict DER reader (definite-length only, reject indefinite/non-minimal lengths/tags, leading-zero lengths, overruns, trailing bytes, depth cap 16), X.509 parsing (version, serial, inner/outer algorithm OID, raw issuer/subject DER, strict UTCTime/GeneralizedTime, SPKI RSA-NULL/EC P-256/Ed25519, basicConstraints, keyUsage, EKU serverAuth, SAN dNSName/iPAddress, SKI/AKI), certificate signature verification via `std/sig` (RSA PKCS#1 SHA-256/384/512 >=2048, ECDSA P-256 SHA-256, Ed25519; outer == inner), RFC 6125 hostname matching (ASCII only, IDNA non-ASCII rejected, A-labels raw, left-most whole-label wildcard only, no partial/multi/*.* wildcards, wildcard suffix needs two labels, no CN fallback) and iPAddress SAN match, validity with caller Unix time and explicit skew, chain building/verification (leaf first, DER issuer/subject match, CA issuers, leaf not CA, pathLen, every link signature, AKI/SKI preference, max 8, trust store only source of trust), PEM/DER trust-store loader with no hardcoded roots or accept-anything; `std/crypto` adds SHA-384 with FIPS vectors; `std/sig` adds RSA PKCS#1 SHA-384/512 verification; `testdata/x509/` commits OpenSSL test PKI (root/intermediate/leaf, partial-wildcard, CN-only, client-EKU, CA-leaf, pathlen, non-CA issuer, RSA-1024, EC P-256, Ed25519, RSA SHA-384/512, real ISRG/GTS/DigiCert DER roots); `scripts/test_x509.mjs` (`npm run test:x509`, in `npm test`) checks 313 assertions on native and Wasm (all required negatives: expired, not yet valid, skew, wrong host, wildcard abuses, CN fallback refused, wrong issuer, out-of-order, missing intermediate, non-CA issuer, CA leaf, pathLen exceeded, tampered TBS, mismatched algorithms, trailing bytes, huge lengths, deep nesting, 1024-bit RSA rejected); `docs/tls.html#x509` adds parsed chain, signature result, SANs, validity, real roots and still-missing list (CRL/OCSP, P-384/P-521, name constraints, handshake wiring); docs/signatures/crypto/index still-needed updated; `compiler/tests/v039.test.ts`; README/CHANGELOG/TASKS/PROGRESS/DECISIONS D-0063/spec 06/07/13/14 updated and mirrored; version 0.39.0
- [x] Release v0.39.0
- [x] v0.40.0 TLS 1.3 client: native-only `stdlib/tls_client.vel` (`std::tls_client`) state machine over blocking `std/net`: `tls_client_options`/`tls_client_connect` plus send/read/close/records/scheme helpers; offers only TLS 1.3 (0x0304), `TLS_AES_128_GCM_SHA256` (0x1301), X25519 key_share (0x001d), SNI for DNS names, ALPN `http/1.1`, signature schemes 0x0403/0x0807/0x0804/0x0401; ClientHello -> strict ServerHello -> encrypted EncryptedExtensions/Certificate/CertificateVerify/Finished -> client Finished -> application data -> `close_notify`; mandatory `std/x509` chain verification against caller PEM/DER trust store, hostname/IP SAN, caller time + skew, leaf-key checks, `std/sig::verify_dispatched` over `server_certificate_verify_input`; fails closed on unoffered parameters, missing/duplicate/out-of-order messages, changed ServerHello/transcript, bad MAC, plaintext after ServerHello, alerts, truncation, bad lengths and oversized records; X25519 HRR supported (other groups clear Err), NewSessionTicket validated/ignored, KeyUpdate refused clear Err; byte-safe `std/net::read_bytes`/`write_all_bytes`; Wasm E0401 says TLS networking and std/net need the native target; `scripts/test_tls_client.mjs` (`npm run test:tlsclient`, in `npm test`, native only, Wasm-only skip) starts real Node `tls.createServer` TLS 1.3 servers with fresh OpenSSL RSA-PSS/ECDSA P-256/Ed25519 chains, IPv4 SAN and DER trust, 152 checks passing including empty trust, wrong hostname, expired, TLS 1.2-only, close mid-handshake, plaintext alert, relay-tampered Certificate record and unsupported HRR group, plus Wasm E0401; `examples/tls-client/transcript.txt`; `docs/tls.html#client` captured session/failure list/honest status, index/crypto/signatures/README/CHANGELOG/spec 06/07/13/14 updated and mirrored; `compiler/tests/v040.test.ts`; version 0.40.0
- [x] Release v0.40.0
- [x] v0.41.0 HTTPS client and TLS gaps: `std/http` native-only `https://` over `std/tls_client`/`std/net` (`https_get`, `https_get_default`, `https_get_pinned`, `https_post`, `https_request`, options/timeout/redirect/cap/user-agent/pin builders; GET/POST headers/body, Host with non-default port, redirect rules with limit, chunked/Content-Length/close decode, caps, timeout, clear `https://` errors, empty trust and HTTP downgrade refusal); shipped replaceable `stdlib/ca-bundle.pem` (113 certs from `https://curl.se/ca/cacert.pem`, Mozilla data `Thu Dec 3 04:12:02 2026 GMT`, fetched 2026-12-22) generated by `scripts/update_ca_bundle.mjs` with source/date header and `VELITH_CA_BUNDLE`/path lookup, no hardcoded roots; SPKI/cert SHA-256 pinning; TLS gaps: P-256 key_share for secp256r1 HelloRetryRequest via `std/sig::p256_ecdh`, server/client KeyUpdate rotation (`tls_client_key_update`) and automatic rekey at 2^20 records / before AES-GCM 2^24.5 limit; `std/x509` P-384 ECDSA SHA-384/512 certificate verification and SPKI DER; live `scripts/test_https.mjs` (`npm run test:https`, skip flags/env, table URL/suite-group/subject/chain/result/bytes/time, positives example.com, api.github.com JSON, chunked, redirect chain; negatives badssl expired/wrong.host/self-signed/untrusted-root/TLS1.2-only with honest TLS 1.3 alert-40 caveat); `examples/https-get/main.vel` CLI with real transcript; `docs/https.html` rail page linked from rail/tls/index with transcript, trust story, negatives, replace/pin guide and honest missing list (no HTTP/2, no P-384/P-521 TLS key exchange, no revocation, no IPv6 host names, no proxy, no cookie jar); `scripts/test_tls_client.mjs` 252 checks; README/CHANGELOG/TASKS/PROGRESS/DECISIONS D-0065/spec 06/07/13/14 updated and mirrored; `compiler/tests/v041.test.ts`; version 0.41.0.
- [x] Release v0.41.0

## Phase 2: Standard library, package manager, tooling

- [ ] Built-ins: `input`
- [x] Formatter (`velith fmt`) (v0.8)
- [x] Linter (`velith lint`) (v0.8)
- [x] Test runner (`velith test`) (v0.8)
- [ ] Debugger
- [x] Language server (`velith lsp`: diagnostics, formatting, completion, hover and definition over stdio; v0.30-v0.31; rename, code actions, references, signature help and semantic tokens still open)
- [x] Editor extension (VS Code) (`editors/vscode`: grammar, language configuration, snippets and dependency-free LSP client starting `velith lsp`; v0.30-v0.31)
- [x] Package manager: manifest `velith.toml`, lockfile, path/git/registry sources, `add`/`remove`/`install`/`update`/`login`/`logout`/`publish`/`search`/`info`, git-backed test registry, real packages and site page (v0.13 manifest + path deps; v0.18 lockfile, registry, git, publish, add/install/update, packages page; v0.25 remove, dev-dependencies, login/logout, pre-releases, package tests before publish, lockfile v2 + migration). Still open: foreign sources and mirrors
- [x] Starter projects and beginner path: `velith new` templates (`cli`, `lib`, `web`), `--list`, `scripts/install.sh`, `docs/start.html` (v0.26)
- [x] Windows installer `scripts/install.ps1` (UNVERIFIED-WINDOWS) and no-compiler `velith run --wasm` with automatic fallback and Wasm `io::args()` (v0.27)
- [x] Real CLI app in Velith (`examples/todo/`, v0.13)

## Phase 3: Web and desktop targets

- [x] Wasm with String (linear memory, v0.3)
- [x] Wasm with lists, structs and enums, `match` and `for` (v0.5)
- [x] Wasm memory freeing: reference counting and free-list allocator (v0.5; C reference counting and cycle collector added in v0.17; Wasm cycles still leak)
- [x] Wasm with the web DOM API and a browser playground (v0.7)
- [ ] Desktop windowing (Linux, Windows)

## Phase 4: Mobile targets

- [ ] Android target
- [ ] iOS target (needs a Mac to verify: UNVERIFIED until then)

## Phase 5: Maths and AI

- [x] Tensors with shape checks: `stdlib/tensor.vel`, contiguous f64 buffer in linear memory, `zeros`, `ones`, `filled`, `from_list`, `+ - * /`, scalar multiply, `matmul`, `relu`, `sigmoid`, `tanh`, `sum`, `mean`, `transpose`, `reshape`; static E0325 and runtime shape errors name the op and both shapes (v0.9)
- [x] Automatic differentiation: reverse-mode `tensor::grad(loss, params)` over add, sub, mul, div, scale, matmul, relu, sigmoid, tanh, sum, mean, reshape, transpose and augment; graph freed by Wasm reference counting; clear errors for non-scalar loss, non-variable or absent parameters (v0.9)
- [x] CPU training loop: `stdlib/nn.vel` (`Linear`, `linear`, `forward`, `mse`, `sgd`, `predict`), `examples/train_xor.vel`, and eleventh rail demo `demos/train.vel` with live checkpoints, Start/Stop and iteration count (v0.9)
- [x] Matmul benchmark `benchmarks/matmul.vel` + `scripts/bench_matmul.mjs`; Wasm hot-loop field/index fast paths; numbers in `PROGRESS.md` (v0.9)
- [!] GPU back ends: CUDA, Metal, ROCm: BLOCKED (no GPU here; CPU only)
- [ ] Python ML library interop

## Phase 6: UI

- [x] Design system 1.0 for the repo (`docs/design-system.html`): tokens, type, mark, components, motion, scrollbars, voice
- [ ] Shared primitives and design tokens
- [ ] 50 components and 3 design systems
- [ ] Scale to 1000+ components and 100+ design systems
- [ ] Accessibility and visual checks

## Phase 7: Optimise, document, polish

- [ ] Benchmarks against C, Rust, Go, Python, TypeScript
- [ ] Direct LLVM IR back end
- [x] Docs site (GitHub Pages) and playground
- [ ] Improve the weakest area

## Blocked

- `.github/workflows/ci.yml` push: the given token has no `workflow` scope.
  Owner must add a token with `workflow` scope, or paste the file in the
  GitHub web editor.
- iOS builds: no Mac. UNVERIFIED.
- GPU tests (CUDA, Metal, ROCm): no GPU. UNVERIFIED.
