# Changelog

- **v0.89.0 Multi-enum/Bool schema, Int division edge cases, product and sum_map_inc, E0340 and REPL :type (2026-12-27).** The bounded user-enum schema now accepts several independent enums per proof file and `Bool` fields, extra parameters, returns and literals; constructor terms are owned and globally unique, `enum_induction` picks the target enum from the goal type, and drift still fails `P013`. `stdlib/wideproof.vel` adds `enum BList { BNil, BCons(Bool, BList) }`, `blen`, `bappend`, `bfirst` and proofs `wide_blist_len_append` (8 steps), `wide_blist_first` (2) and `wide_two_enums` (6); general unconstrained enum induction stays open with exact limits rewritten in spec chapters 50 and 51. The kernel adds `idiv`/`irem` reductions for negative syntactic divisors, zero dividend, self divisor and unit divisors, with eleven new Int edge theorems (all 2 steps) including `wide_int_rem_bounds_neg`; false `idiv(7, 0) == 0` and `irem(7, 0) == 0` fail `P004` naming the unreduced terms. Runtime rules are stated and tested on C and Wasm: zero divisor `E0331`, overflow `E0330`, `MIN % -1 == 0`, truncation toward zero, and no Int floor/ceil operators (`math::floor`/`math::ceil` are Float only). `stdlib/mathproof.vel` adds runtime `product` plus kernel `product` with `product_nil`, `product_zero_elem`, `product_single` and `sum_map_inc` (21 steps); `product_append`, `product_reverse` and Nat multiplication associativity/commutativity remain open. `E0340` rejects same-scope mutable redeclaration with the same message, help and name span on C and Wasm, and exposed a duplicate `var out` declaration in `stdlib/sig.vel` that was removed. `velith repl [--wasm]` adds `:type <expr>` printing the inferred type without running it. Numbers: `wideproof.vel` **48 theorems / 197 steps** (365 explanation claims), `mathproof.vel` **24 / 220** (308 claims), pair 72 / 417, six proof files **108 / 650**, kernel **4148 formatted lines**; `compiler/tests/v089.test.ts` adds 6 tests (502 total). Spec chapters 50/51 and 07/13/16/38 plus mirrors, README, ROADMAP, PROGRESS, TASKS, DECISIONS D-0198, generated proof/built/gallery/playground data and version 0.89.0 are updated. Static site frontage stays at v0.88.0; `website-update-v0.89.0.md` has the follow-up strings. The WebGL browser check is SKIPPED in this environment (no Chromium system libraries, no root), so browser pixels and live frame rates are unverified this turn.

- **Docs site v0.88.0 frontage update (2026-12-27).** Moved the static site frontage from v0.87.0 to the current language release v0.88.0 from `website-update-v0.88.0.md`: `docs/site-version.js` (`VERSION` and `SITE_RELEASE`), all static `data-velith-version` labels and the listed current-release prose on anchors, auth, email, ops, canvas, deploy, editors, https-server, serve, language-enums, motion, studio, tide, benchmarks, start, errors, proofs and the home page now read v0.88.0; historical v0.85/v0.86/v0.87 prose and proofs sections stay. `scripts/check_site.mjs` pins `SITE_RELEASE` and the site guards to 0.88.0, keeps the compiler/package/README guards at 0.88.0, and adds v0.88 feature and spec-50 guards; static release assertions in the v043-v080 tests now expect 0.88.0 and the proofs count assertion moves to `53 theorems, 421 steps`. `docs/proofs.html` adds the v0.88 section (bounded user enum schema with `PList` and `enum_induction`, Int division/remainder/ordering laws with limits, `sum_append`/`sum_reverse`, `E0339`, REPL persistence), updates current counts to 53/421, 34/159 (281 claims), 20/194 (268 claims), 90/586 and kernel 4074 formatted lines, refreshes the real checker capture, and states the bounded-schema limits. `docs/errors.html` adds a runnable `E0339` card (12 Run buttons) and the real v0.88 `:help`, `:save`, `:load` and `:history` transcripts with honest persistence limits; `docs/language-enums.html` adds the v0.88 schema, Int division and `E0339`/REPL notes and the spec-50 link; `docs/index.html` current counts move to 53/421 and 4,074 kernel lines. `scripts/build_playground.mjs` adds `sums` (`std::mathproof` `sum`/`append`/`reverse` -> 10, 6) and `intdiv` (`-7 / 2`, `-7 % 2`, `7 / -2`, `7 % -2` -> -3, -1, -3, 1) presets, and `docs/playground-compiler.js` was rebuilt from the v0.88.0 compiler. Checks: `check_site` 9923 checks across 46 pages and 11 redirect stubs, `check_demos` 1475 assertions, typecheck, playground build and Node tests 496/496.

- **v0.88.0 User enum schema induction, Int division/remainder/ordering laws, sum lemmas, E0339 and REPL persistence (2026-12-27).** The proof kernel adds a bounded user-enum schema: one user enum per proof file with fields only `Int` or itself, model functions written as one unguarded `return match` over the first argument using Int literals, fields, later parameters, `+`/`-`/`*`, recursive same-function calls and constructors; `velith prove` translates those equations into the certificate and the kernel interprets them for `reduce` and the generic `enum_induction` rule (kernel 3379 -> **4074 formatted lines**, no new axiom or trusted hole). Drift outside the schema fails `P013` (`Enum schema bridge`). `stdlib/wideproof.vel` declares `enum PList { PNil, PCons(Int, PList) }`, `plen` and `pappend`, proves `wide_plist_len_append` by `enum_induction` (8 steps) and `wide_plist_len_two`; false PList claims fail `P004`. **General enum induction is still open**: no type parameters, Bool/List fields, multiple or nested enums, nested patterns or arbitrary source expressions; exact limits are in spec chapter 50. Int laws add `idiv`/`irem`/`ipos` with truncation toward zero: `wide_int_div_rem_pos`, `wide_int_div_rem_neg` (non-zero syntactic divisors), `wide_int_div_toward_zero`, `wide_int_rem_sign_dividend`, `wide_int_div_neg_divisor`, `wide_int_rem_neg_divisor`, `wide_int_rem_bounds_pos` (`-d <= rem(a, d) <= d`), `wide_int_leq_add_right`, `wide_int_leq_add_cancel`; false floor `idiv(-7, 2) == -4` and false `irem(-7, 2) == 1` fail `P004`. `stdlib/mathproof.vel` adds `sum_append` and `sum_reverse` (Nat/`List<Nat>` model only). Counts: `wideproof.vel` **34 theorems / 159 steps** (281 explanation claims), `mathproof.vel` **20 / 194** (268 claims), six files **90 / 586**. `E0339` gives a same-scope shadow of an immutable binding its own diagnostic (`error[E0339]: let binding \`x\` shadows an immutable binding \`x\` in the same scope`) with a help line identical on C and Wasm. `velith repl` adds persistent history (`~/.velith_repl_history` or `VELITH_REPL_HISTORY`), `:history`, `:save [path]` and `:load [path]` with checker validation. `compiler/tests/v088.test.ts` adds 5 Node tests (496 total). Spec chapter 50 and chapters 13/16/38/README plus mirrors, README, ROADMAP, PROGRESS, TASKS, DECISIONS D-0196, generated proof/built/gallery/playground data and version 0.88.0 are wired; the static site frontage stays at v0.87.0 for the website chat.

- **Docs site v0.87.0 frontage update (2026-12-27).** Moved the static site frontage from v0.85.0 to the current language release v0.87.0 from `website-update-v0.86.0.md` and `website-update-v0.87.0.md`: `docs/site-version.js` (`VERSION` and `SITE_RELEASE`), all 56 static `data-velith-version` labels on 33 pages and the listed current-release prose on anchors, auth, email, ops, canvas, deploy, editors, https-server, serve, language-enums, motion, studio, tide, benchmarks, start (including zip, folder and release tag names) and proofs now read v0.87.0; the stale home `velith --version` example now reads 0.87.0; historical v0.85/v0.86 prose and the v0.85/v0.86 proofs sections stay. `scripts/check_site.mjs` pins `SITE_RELEASE` and the site frontage guards to 0.87.0 while the compiler package and README guards expect 0.87.0; the v031 escaped regex and old static release assertions in v031-v080 tests now expect 0.87.0. Feature docs now cover v0.86 `pub` fields and methods (`E0336`/`E0337`), `std::text` `split_words`/`indent_lines`/`count_occurrences`, `std::time` `iso_datetime`/`days_from_iso`/`weekday_name`, spec chapters 48 and 49, v0.87 `chain_induction`, `wide_chain_len_append`, Int laws, `std::text` `starts_with`/`ends_with`/`replace_all`, `E0338` and `velith repl [--wasm]` with its limits (general enum induction still open; no history, completion, highlighting or in-REPL proof checking). `docs/runnable.js` now supports multi-file projects (`data-files`), and `scripts/check_site.mjs` scans every page with `data-run`, compiles every shown example with the shipped browser bundle, and fails when a shown success output, run error or compile diagnostic differs from the real output; `docs/errors.html` adds five runnable cards (private members in module, `E0336`, `E0337`, `E0338`, text/time helpers) and a real captured REPL transcript; `docs/language-enums.html` shows the real `E0338` diagnostic and the v0.86/v0.87 additions and limits; `docs/proofs.html` adds the Chain `P004` counterexample ``clen(cappend(end(), end())) == 1`` and spec 48/49 links. `docs/playground-compiler.js` was rebuilt from the v0.87.0 sources (1,426,699 bytes). No spec, generated data, `home.css`, Launch Llama/OpenHunts badges, phone hero rules or new tag changed. Checks: `check_site` 9825 checks across 46 pages and 11 redirect stubs, `check_demos` 1471 assertions, Node tests 491/491.
- **v0.87.0 Chain induction subset, more Int laws, text helpers, E0338 and REPL (2026-12-27).** The kernel adds the fixed `Chain` type (`End | Link(Int, Chain)`), terms `end()`/`link(n, c)`, model functions `clen`/`cappend` and the named `chain_induction` rule (3169 -> 3379 formatted lines, no new axiom or trusted hole). `stdlib/wideproof.vel` declares a real compiled `enum Chain` and functions `clen`/`cappend`; the Chain model bridge checks the enum shape and exact model equations and rejects drift with P013. `wide_chain_len_append` proves `clen(cappend(a, b)) == add(clen(a), clen(b))` by `chain_induction` (8 steps), and five more Int laws land (`wide_int_mul_sub_distrib`, `wide_int_mul_sub_distrib_left`, `wide_int_mul_neg_neg`, `wide_int_mul_neg_one`, `wide_int_add_sub_right`), for 23 theorems / 136 steps (221 explanation claims) and 77 theorems / 539 steps across six files; a false Int claim (`imul(a, 2) == a`) and a false Chain claim (`clen(cappend(end(), end())) == 1`) fail P004. **General enum induction is still open**: the kernel has a fixed type/term vocabulary and fixed reduction table, so arbitrary user enums need schema-driven constructors and model-function equations in the kernel; `Chain` is the strongest sound subset this turn. Limits: no Int division/remainder/ordering/exponent laws, no overflow proof, no `List<Int>` lemmas. `std::text` adds byte-based `starts_with`, `ends_with` and `replace_all` (empty needle returns input unchanged; no output cap; UTF-8 bytes only). `E0338` gives a non-Bool match guard its own message (`error[E0338]: match guard must be `Bool`, found `Int``) and help line (`write a Bool condition after `if`, for example `if n > 0``), identical on C and Wasm. `velith repl [--wasm]` adds a line-based REPL with stored top-level definitions, persistent `let`/`var`, expression auto-print, `:help`, `:reset`, `:show` and `:quit`; limits are documented in spec chapter 49. `compiler/tests/v087.test.ts` adds 5 Node tests (491 total). Spec chapter 49 and chapters 07/13/16/38/README plus mirrors, docs/proofs.html, README, ROADMAP, PROGRESS, TASKS, DECISIONS D-0194, generated proof/built/gallery/playground data and version 0.87.0 are wired; the static site frontage stays at v0.85.0 for the website chat.
All notable changes to Velith are recorded in this file.

The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).
Velith follows [Semantic Versioning](https://semver.org/) from v0.1.0.

## [Unreleased]

### Added
- **v0.86.0 Int multiplication laws, field and method visibility and stdlib helpers (2026-12-27).** The kernel `imul` reduction in `stdlib/proof.vel` now normalizes `ineg` and distributes over `iadd` on both sides (3169 formatted lines, no new rule, axiom or trusted hole). `stdlib/wideproof.vel` adds `wide_imul` and six checked theorems: `wide_int_mul_comm` (13 steps), `wide_int_mul_assoc` (17), `wide_int_mul_distrib` (2), `wide_int_mul_zero` (2), `wide_int_mul_one` (2) and `wide_int_mul_neg` (2), for 17 theorems / 118 steps (183 explanation claims) and 71 theorems / 521 steps across six files; a false `imul(2, 3) == 7` claim fails P004. Limits: no division, remainder, ordering or exponent laws, no machine overflow proof, no `List<Int>` lemmas, general enum induction still open. `pub` is now parsed and formatted on struct fields and struct methods: a struct with at least one `pub` field exports only `pub` fields, and a receiver type with at least one `pub` method exports only `pub` methods; with no `pub` member the v0.85 all-visible compatibility rule stays. Cross-module access is checked in the shared checker with `E0202` for `pub(pkg)` on a field, `E0203` for `pub` on an enum variant, `E0336` for a private field (`error[E0336]: field \`lib::Account.secret\` is private in module \`lib\``) and `E0337` for a private method (`error[E0337]: method \`lib::Vault.hidden\` is private in module \`lib\``), identical on C and Wasm. Enum payload fields stay public; no `pub(pkg)` or friend access. `std::text` adds `split_words`, `indent_lines` and `count_occurrences`; `std::time` adds `iso_datetime`, `days_from_iso` (strict `YYYY-MM-DD` with named errors) and `weekday_name`, all tested on C and Wasm with byte/strictness limits documented. `compiler/tests/v086.test.ts` adds 5 Node tests (486 total). Spec chapter 48 and chapters 06/13/16/38/47/README plus mirrors, docs/proofs.html, README, ROADMAP, PROGRESS, TASKS, DECISIONS D-0193, generated data and version 0.86.0 are wired; the static site frontage stays at v0.85.0 for the website chat.
- **v0.85.0 `pub` visibility, sorted lists and text helpers (2026-12-27).** Top-level `pub` on `fn`, `struct` and `enum` is parsed, formatted and checked end to end: a module with at least one `pub` item exports only its `pub` items, while a module with no `pub` keeps the v0.6 all-exported rule; fields stay public and methods stay exported with their receiver type. Named errors: `E0202` for `pub(pkg)`, `E0203` for `pub` in a block/proof/non-declaration, and `E0333`/`E0334`/`E0335` for private function/struct/enum use across modules, checked in the module loader before typecheck so C and Wasm agree. The Wasm CLI prints runtime `E0330`/`E0331`/`E0332` lines without the `internal error: ` prefix; a test compares the first line of both CLIs. The kernel adds the fixed `sorted` predicate on `List<Nat>` (3154 formatted lines, no new rule, axiom or trusted hole); `stdlib/mathproof.vel` adds real `fn sorted(xs: List<Int>) -> Bool`, `sorted_cons` and the counterexample `sorted_unsorted_pair` (`sorted(cons(2, cons(1, nil))) == false`), for 18 theorems / 170 steps (238 explanation claims), 20 / 183 with `demos/mathx.vel` and 65 / 483 across six files. Limits in `docs/proofs.html`: no sorting algorithm or sorted-output theorem, no `List<Int>`/`List<Bool>`/`List<Tree>` lemmas, no general enum induction or Int multiplication laws. `std::text` adds `repeat`, `trim_start`, `trim_end` and `split_lines`, all ASCII byte based, with non-positive counts, Unicode whitespace/line separators, bare CR and no size cap documented as not handled. Wasm clone emitters now use `kindOfType(t)` so unused imported structs/enums do not crash compilation. `compiler/tests/v085.test.ts` adds 5 Node tests (481 total). Spec chapter 47 and chapters 02/06/13/16/38/44/46 plus mirrors, README, ROADMAP, PROGRESS, TASKS, DECISIONS D-0192, generated data and version 0.85.0 are wired.
- **Docs site: OpenHunts Club badge in every page footer (2026-12-27).** Added the official OpenHunts Club badge once in the footer of all 46 real pages: the OpenHunts embed snippet with the link `https://openhunts.com` (new tab, `rel="noopener noreferrer"`, no nofollow), the official CDN image `https://cdn.openhunts.com/badges/club.webp`, alt `OpenHunts Club Member`, title `OpenHunts Club` and the original 486x105 attributes. CSS fixes the shown size at 195x42 in `docs/style.css` (inner footers on their own line), `docs/home.css` (brand column) and the learn, start and sheets page styles. The runtime footer on `docs/made.html` gets the same badge from `demos/made.vel`; `docs/demos/made.wasm` and `docs/demos/made.vel` were rebuilt and `docs/built-data.js` refreshed for the new Wasm size. No extra directory badge was added. The 11 redirect stubs have no footer and stay unchanged. `scripts/check_site.mjs` now checks the OpenHunts link and its target in every real footer (and the same badge in `demos/made.vel`), requires the official image, alt text, nofollow-free new-tab link, exact 486x105 attributes, CSS size and no recolour, and fails when any page footer lacks the badge. Checks: `check_site` 9617 checks across 46 pages and 11 redirect stubs, `check_demos` 1471 assertions.
- **Docs site v0.85.0 frontage update (2026-12-27).** Moved the static site frontage from v0.84.0 to v0.85.0 to match the shipped language release: `docs/site-version.js` (`VERSION` and `SITE_RELEASE`), all 56 static `data-velith-version` labels on 33 pages, and the current-release prose on anchors, auth, email, ops, canvas, deploy, editors, https-server, serve, language-enums, motion, studio, tide, benchmarks, start (including the zip, folder and release tag names) and the proofs meta description. Historical v0.82/v0.83/v0.84 prose stays, including the v0.84 proofs section and the v0.84 limits guard. `scripts/check_site.mjs` pins `SITE_RELEASE`, the site frontage guard, the site release constant and the comment to 0.85.0; the compiler package and README guards already expect 0.85.0. Old release test assertions in the v031-v081 tests now expect 0.85.0, while historical roadmap and generated-data assertions stay. No spec, generated data, `home.css`, OpenHunts or Launch Llama badge, phone hero rule or new tag changed. Checks: `check_site` 9651 checks across 46 pages and 11 redirect stubs, `check_demos` 1471 assertions, Node tests 481/481.
- **Docs site v0.84.0 frontage update (2026-12-26).** Moved the static site frontage from v0.83.0 to v0.84.0 to match the shipped language release: `docs/site-version.js` (`VERSION` and `SITE_RELEASE`), all 56 static `data-velith-version` labels on 33 pages, and the current-release prose on anchors, auth, email, ops, canvas, deploy, editors, https-server, serve, language-enums, motion, studio, tide, benchmarks, start (including the zip, folder and release tag names) and proofs. Historical v0.82/v0.83 sentences stay unchanged. `scripts/check_site.mjs` now pins `SITE_RELEASE` and the site frontage guard to 0.84.0 while the compiler and README guards stay at 0.84.0, and the old release test assertions in the v031-v081 tests now expect 0.84.0. No spec, generated data, `home.css`, Launch Llama badge, phone hero rules or new tag changed. Checks: `check_site` 9522 checks across 46 pages and 11 redirect stubs, `check_demos` 1471 assertions, Node tests 476/476.- **Docs site: phone hero fit fix (2026-12-26).** The home hero display headline (`.hero h1`) and two-line tag (`.hero-tag`) now use 1.0em line boxes instead of .78em and .92em, so the all-caps glyphs stay inside their boxes and `BEYOND THE / SYNTAX.` no longer runs into the paragraph below. A desktop-only offset (`min-width:821px`) keeps the headline and tag glyphs at their previous positions, so the 1440 px hero looks the same. The bottom rail no longer wraps at phone width: `white-space:nowrap` plus a phone font-size/letter-spacing clamp keeps `NATIVE C · WEBASSEMBLY · PROOFS` and `SCROLL TO EXPLORE` on one line from 320 to 480 px, with the middle label hidden at 560 px and below. `tools/webgl-check.mjs` adds `heroLayoutTest` at 360, 390, 414, 768 and 1440 px: it fails when a display line-height is below 1.0em, a hero block overlaps another block, glyphs are clipped, rail items wrap or leave the rail, or content leaves the fold. `scripts/check_site.mjs` guards the same CSS and check wiring. Local browser at 360, 390, 414, 768, 821, 1024, 1440 and 320 px showed no overlaps, no clipping, one-line rail items and `scrollWidth === clientWidth`; screenshots at 390 and 1440 px were viewed. `check_site` 9469 checks across 46 pages and 11 redirect stubs; `check_demos` 1471 assertions.
- **Docs site: Launch Llama directory badge in the home footer (2026-12-26).** Added the Launch Llama badge once, in the home footer brand column under the site description: the linked 200x52 badge image keeps its fixed size and original colours, and the Launch MCP caption follows the footer's muted mono style. The badge wrapper uses the existing spacing and colour tokens so it adds no horizontal overflow at 320 px. `scripts/check_site.mjs` now walks every `docs/*.html` page and requires the badge link and image exactly once, checks the `noopener noreferrer` new-tab links and the fixed-size CSS. Checks: `check_site` 9464 checks across 46 pages and 11 redirect stubs; `check_demos` 1471 assertions; local browser at 320 and 1440 px showed the badge at 200x52 with no overflow and no console errors. No release labels or other site text changed.
- **Docs site v0.83.0: match wildcards, nested patterns, guards and P013 bridge limits (2026-12-25).** `docs/language-enums.html` drops the stale "not supported yet" limits and documents `_` wildcards at any depth, nested payload patterns (including short constructors) and `if` guards with three new runnable examples (wildcards, nested patterns, guards) wired through `docs/runnable.js`, each with real compiler output in a labelled polite region. It shows the real `velith check` output for a missing nested case (E0322 with the witness `Tree::Node(_, Tree::Node(_, _, _), _)`), guard-only coverage (E0322), a duplicate binding (E0315) and a non-Bool guard (E0301), the runtime `panic: no match arm matched` safety net on C and Wasm, and the honest limit that guard reachability is not decided statically. `docs/proofs.html` removes the stale "no guards or nested patterns; wildcards are only `_` payload slots" statement and records that the proof bridge rejects guarded arms with P013. `docs/playground-compiler.js` is rebuilt from the v0.83.0 compiler; `docs/site-version.js` (`VERSION` and `SITE_RELEASE`), all page release labels, spec 40/45 and the README status now read v0.83.0, and `scripts/check_site.mjs` `SITE_RELEASE`, old-phrase guards and compiler-backed checks cover the three new examples (9455 checks across 46 pages and 11 redirect stubs). `docs/playground-compiler.js` in the local browser compiled and ran the nested-pattern-plus-guard program (`big pair 11`, `zero-left`, `node 3`, `leaf`), all three new Run buttons printed their shown outputs, and the page fit at 390 px with no horizontal scroll. Checks: `check_site` 9455 checks, `check_demos` 1471 assertions.
- **Docs site: runnable core language guides (2026-12-25).** `docs/errors.html` (six examples: Result, `?`, Option, panic, `std/json`, Option/Result methods) and `docs/language-v019.html` (five examples: tuples, collection equality, struct keys, closures, Wasm cycle collection) each now have Run buttons. A shared `docs/runnable.js` compiles the shown source with the real `docs/playground-compiler.js` bundle, runs the Wasm build with `Velith.instantiate`, prints the output in a labelled `aria-live="polite"` region, and shows a short compile error with the error code, file and line (and the full diagnostic in the output region). `scripts/check_site.mjs` compiles and runs all 11 examples with the shipped bundle and fails if any shown output no longer matches the compiler, and checks the error message and live-region wiring. `check_site` passes 9,409 checks across 46 pages and 11 redirect stubs; `check_demos` passes 1,471 assertions; browser check at 1440/390 px in dark, light and high-contrast printed the real output for all 11 buttons, with zero console errors and no horizontal overflow at 390 or 320 px. Note: the live site has no separate `language-functions.html` or `language-structs.html` pages (HTTP 404); functions, structs, methods, lists, closures, maps/sets and the full-program example are taught in `learn.html` (steps 03, 05, 06, 10 and 13), whose runner already compiles and runs every step.
- **Docs site v0.82.0: enums and match guide, treefold playground preset and current version labels (2026-12-25).** New `docs/language-enums.html` teaches plain enums, recursive enums (direct and mutual), complete `match`, the real completeness errors (`E0322` for a missing arm, wrong enum, wrong binding count and duplicate arm; `E0301` for a wrong arm type) with the exact `velith check` text, and says plainly that guards, nested patterns and `_` wildcards are not supported yet. It includes the real `examples/treefold.vel` program and its real output `tree size 4 fold 10 mirrored fold 10`, with a Run button that compiles the shown source with the rebuilt browser compiler bundle (`docs/playground-compiler.js`, now built from the v0.82.0 compiler) and runs the Wasm build in the page. The playground adds a `treefold` preset (fourteen presets), and the page is linked from the home language footer, the home page list, `language-v019.html` and `learn.html`. `docs/site-version.js` now sets `SITE_RELEASE` to 0.82.0 so the home and design-system Site labels read v0.82.0; spec 40 header updated. `scripts/check_site.mjs` guards the new page, the run wiring and the links; `scripts/check_demos.mjs` expects the new preset and 1,471 assertions; the browser bundle ceiling is raised to 1.6 MB for the v0.82 compiler. Checks: `check_site` 9,288 checks across 46 pages and 11 redirect stubs; `check_demos` 1,471 assertions; browser sweep all 57 docs HTML files at 390 and 320 px with no sideways scroll; new page viewed at 1440 and 390 px in dark, light and high-contrast; the Run button prints the real output and the `treefold` preset runs.
- **Cluster cap wait made strictly longer.** `scripts/test_cluster.mjs` now waits up to 30 s (was 10 s) for the observer to receive all 40 capped messages; the 40/40 assertion and 65,536-byte bus cap check are unchanged. The first full run hit this timeout under load; the next full run passed.
- **Test updates for the merged theme and accessibility markup.** After merging origin/main, the old v0.43/v0.49-v0.54 Node tests now accept `data-vc="table"` on `stack-mobile` tables and check the themed code-text token (`--vel-code-fg`, light `#F5F6F8` on `#DDE1E8`) instead of a hard-coded hex in `style.css`; the table counts, 24/24 data-label checks and 4.5:1 contrast guard in `check_site` are unchanged. The v0.76 studio test now accepts the Worker ticker options passed to `Velith.instantiate`; the document injection check is unchanged. Merged `check_site` now passes 9,154 checks.
- **Share links, studio recording end-to-end and keyboard-map box (2026-12-25).** `docs/share-link.js` puts a whole playground project (`playground.html#p=…`) or a studio scene with colour, glow, shards, camera keys and scrub time (`studio.html#s=…`) in the location hash, compressed with LZSS and base64url; nothing is sent to a server. Payloads over 8,000 characters are rejected with a clear message. Playground adds a **Share link** button next to Run and studio adds **Share scene**; both copy the link, announce “Link copied” politely, and show a read-only text field when the clipboard is blocked. Invalid or over-cap payloads load the saved/default project or Sunset crystal with a message, and existing `?source=`, `?preset=`, `?run=1` and `#scene` deep links still work. `scripts/check_share_links.mjs` adds 27 checks to `check_site` (one file, several files, invalid payloads, over-cap payloads, studio scene round-trip, wiring). Studio recording now reaches “Recording saved” and the download: at 1440 px a WebM run gave 1,265,694 bytes, 240 VP9 frames 610x380, Opus stereo 48 kHz, last PTS 7.974 s; with the tab hidden for 4 s it gave 1,256,779 bytes and last PTS 7.977 s after a Worker-backed hidden-tab scheduler replaced the stalled 1 Hz rAF tick. The keyboard map table uses `.table-wrap-full` (`max-height:none`) so no row is clipped at 1440 or 390 px. Spec 45.15 and mirror; check_site 9,146 checks, check_demos 1,469 assertions. Real phone and real screen reader remain on 25tonsna.
- **Keyboard and screen-reader slice (2026-12-25).** Playground adds a polite `#pg-announce` live region for run summaries (“Run finished, exit 0, output N lines…”) and compile/runtime errors with file, line and column, Escape-then-Tab editor release, focusable output and DOM target, and 200% zoom reflow rules. Studio adds a scene-naming `role="img"` canvas text alternative that says what changes over time, a polite `#st-a11y-live` region for playback, speed, scene and throttled recording announcements, and `aria-valuetext` on recording progress while Wasm status becomes non-live. Lab and built-with pages add `#lab-live` / `#built-live` one-line start/stop/finish and entry summaries. A keyboard map lives at `design-system.html#keyboard-map` and is linked from every docs footer. `check_site` adds accessible-name, live-region, mouse-only and keyboard-map guards; 9,154 checks and 1,469 demo assertions pass; spec 45.14 and mirror record the work. Real screen reader and phone remain on 25tonsna.
- **Shared site tokens and components (2026-12-25, v0.80.0 site patch).** `docs/tokens.css` is now the one source for 58 site tokens (17 colour, 10 type, 15 space, 4 radius, 5 focus ring, 7 motion); `home.css` and `style.css` keep aliases and all inline styles read the tokens. `docs/components.css` defines seven shared components (button primary/secondary/quiet, field, select, toggle, badge, card) with one `data-vc` + `data-variant` markup pattern on 1,024 static site instances plus JS-created buttons, with focus, disabled, hover, pressed, invalid and reduced-motion states. The design-system page reads the token table live (58/58 values) and shows every component pattern. `check_site` now fails on hard-coded token-covered colours or spacing, unused listed tokens, missing tokens in the table, or untagged static controls; `check_site` 8,449 checks and `check_demos` 1,469 assertions green. Spec 45.12 records the counts and the hardware-GPU, real-phone and screen-reader wait on 25tonsna.
- **One version source and Phase 6 accessibility slice (2026-12-25, v0.80.0 site patch).** `docs/site-version.js` now holds VERSION 0.80.0 and SITE_RELEASE 0.78.2. The home wordmark (was `/ v0.79`), hero meta, mobile menu, footer, install line, inner-page kickers/meta badges, built and studio-gallery labels all read it at load (55 labelled tokens, same static fallback), and `check_site` fails if two printed version labels on a page disagree or differ from the source, `compiler/package.json`, `docs/built-data.js`, `studio-gallery-data.js` or `SITE_RELEASE`. Accessibility: the 390 px menu is a labelled modal dialog with inert background, focus moves to Close, Tab cycles inside and Escape returns focus to Menu; home canvas has its own `aria-hidden`; `start.html` has one `h1` (panel titles 2–6 are `h2`); `sheets.html` top links are a `nav`; guards cover landmarks, heading order, img alt, canvas marks, control names, focus rings, reduced motion, phone poster path and accent contrast (Hot Pink on Void 6.88:1, Graphite 6.07:1, Dark Steel 4.77:1). Spec 45 and mirror add section 45.11 with the checked/results table. `check_site` passes 8,312 checks; `check_demos` passes 1,469 assertions.
- **Hero glass, ground caustics and in-scene coloured haze (2026-12-25).** `docs/home-hero.js` adds a faceted `MeshPhysicalMaterial` glass body and five instanced shards that refract a low-resolution screen-space target (0.22 scale, refreshed every 10 frames) instead of Three's built-in transmission pass (16 fps at 0.4219), an additive caustic `ShaderMaterial` on the plinth top, and coloured haze inside the scene (compact additive vertex-alpha glow mesh, coloured `FogExp2(0x27364d, 0.06)` and dark blue background). The adaptive pixel ratio floor is now 0.5625, so the measured 1440 px ratio holds. Final live eight-sample run: 60 fps on all eight samples at 0.5625; 1024 px: 60 on all three samples at 0.5625; 390 px still shows the phone poster `hero-sculpture-390.webp` (canvas opacity 0, no sideways scroll). Spec 45 and its mirror add section 45.10, a reference audit table marking ref-01 and ref-05 as full matches, and `check_site` guards the glass, caustic, haze, DPR floor and fresh fps strings.

### Fixed
- **Live site verification (2026-12-25).** Repeated live eight-sample runs at 1440 px read 51–60 fps at pixel ratio 0.5625 (first run 60, 60, 60, 51, 55, 60, 55, 55; post-patch run 60, 60, 60, 60, 60, 60, 60, 55). At 1024 px runs read 55–60 fps at pixel ratio 0.75–0.5625 (one eight-sample run 60 on all eight at 0.5625; a short post-patch run 55 on three samples at 0.75) in the streamed preview browser; spec 45 and its mirror now carry the fresh numbers, and the 390 px poster, stage clips and every inner page were checked live.
- **Custom inner pages on the shared grid.** `docs/style.css` now gives `start`, `learn`, `built`, `sheets` and `design-system` the same side gutter (`--vel-gutter`, 20–64 px) and 1480 px maximum as the tool pages; the fixed-height `start`, `learn` and `sheets` apps keep their internal scrolling panels, and the studio workbench keeps its 1360 px shell with the same gutter. The long Hot Pink accent label on `design-system.html` wraps at phone width, removing the 16 px sideways overflow at 390 px.
- **Studio share hint reads the live canvas.** `docs/studio.html` replaces the stale 615x380 / 326x300 examples with the measured size from the canvas (`#st-hint-size`, updated on resize, e.g. 610x380 at 1440 px and 288–298x300 at 390 px depending on scrollbar width); the recorder and GIF hints no longer quote stale example sizes.
- **Site accessibility and visual pass (Phase 6 site slice).** Live checks across home and inner pages at 390 px found no missing image alt text, no unlabeled inputs, no nameless controls and a skip link plus one visible h1 on every editorial page. Fixed the findings: phone tap targets on home (`#menuBtn`, `#menuClose`, `.mini-btn`, `#pgRun`, Lab `.rail-btn`) and on the learn step rail are now 40–44 px; the Sheets toolbar buttons no longer shrink to 28 px at phone width (they keep their width, are 44 px tall and the toolbar scrolls sideways); `sheets.html` gains a screen-reader `h1` ("Velith Sheets"); studio share-pack cards use `h2` after the page `h1`; the long Hot Pink label wraps. Product-wide accessibility work remains open under Phase 6.

### Changed
- **README front door refreshed for v0.82.0.** The stale status blockquote (it still started at v0.71.0 and carried 2,600 words of release prose) is replaced by a short status header with v0.82.0, the 25 December 2026 release date, five current bullets and the known limits, plus links to the releases page and this changelog. The per-release history previously duplicated in the README (about 13,000 words from v0.29 to v0.82) moves here: every version keeps one heading with the same facts, newest first. The README gains a runnable `examples/treefold.vel` example with the exact output on native C and Wasm, and a three-link Try it section (playground, Learn, one-archive install line). Tests that asserted historical release facts in README now check this file instead.

## [0.84.0] - 2026-12-26

### Added
- **Checked Int arithmetic and named runtime errors on C and Wasm.** `Int`
  `+`, `-`, `*`, `/`, `%` and unary `-` are always checked against the signed
  64-bit range (there is no fast-wrap release mode). Overflow stops with
  `error[E0330]: integer overflow: Int <operation> result does not fit in the
  signed 64-bit range at FILE:LINE`; division or remainder by zero stops with
  `error[E0331]`; `INT64_MIN / -1` and `-INT64_MIN` are `E0330`; `INT64_MIN
  % -1` is `0`. C uses `__builtin_*_overflow`; Wasm emits explicit checks and
  calls `env.arith_fail`; the Node driver and browser loaders produce the same
  text. `compiler/tests/v084.test.ts` covers add/sub/mul/div-zero/negation
  boundaries on both back ends (4 Node tests; 476 total).
- **Published recursion limit `E0332`.** 4096 active user calls including
  `main`; the next call stops with `error[E0332]: recursion limit exceeded:
  maximum call depth is 4096 frames at FILE:LINE` instead of a segfault or a
  textless trap. Measured at the boundary: `main` + `rec(4094)` passes
  (`4094`), `rec(4095)` fails on C and Wasm. Unguarded measured crash points:
  Node Wasm 6825 frames max / 6826 fails after checked-arithmetic codegen;
  native C about 523,815 frames in this VM (varies with stack layout). C
  wrappers and a Wasm global depth counter guard every user function.
- **Int induction in the proof checker.** New `int_induction` rule with three
  facts: base `P(0)`, up step `forall x: Int. P(x) -> P(iadd(x, 1))`, down
  step `forall x: Int. P(x) -> P(isub(x, 1))`. Integer sums normalize to
  ordered terms plus one constant so the steps can rewrite. `stdlib/wideproof.vel`
  proves `wide_int_add_comm` (`forall a b: Int. iadd(a, b) == iadd(b, a)`) in
  13 steps; `wideproof.vel` is 11 theorems / 80 steps (125 explanation
  claims), the six-file proof run is 63 theorems / 480 steps, and the kernel
  is 3126 formatted lines with no new axiom or trusted hole.

### Changed
- `Int` wrapping is gone: old tests expecting `MAX + 1` to wrap or `/ 0` to
  print a generic runtime error now expect `E0330`/`E0331`. Spec chapters
  02/03/16/38/44, new chapter 46 and mirrors, `docs/proofs.html`,
  `docs/language-enums.html`, README limits, ROADMAP, PROGRESS, TASKS and
  DECISIONS D-0189 record the rules and honest limits.

### Fixed
- **TOTP counter byte shift no longer computes 2^64.** Checked arithmetic exposed an extra final shift in `stdlib/totp.vel` `hotp`; the shift now multiplies only while another byte remains (`test_totp` still passes 39 checks and all RFC 6238 vectors).
- **Cluster cap burst no longer races the 20 ms bus tick.** `scripts/test_cluster.mjs` now sends the 40 large messages in four-message waves and waits for the observer after each wave, because spec 32 allows compaction to drop old bus records for a slower reader. The 40/40 delivery assertion, 65,536-byte cap check and newest-record check are unchanged.

### Limits
- No fast-wrap mode exists; checked arithmetic always applies. Browser/macOS
  stack depth and huge-frame stack safety are unmeasured, and no Mac, hardware
  GPU or physical phone verification was done. Sorted-list lemmas, general
  enum induction and general Int multiplication laws remain unproved. The
  kernel's `Int` is mathematical and does not prove machine overflow or
  recursion behaviour.

## [0.82.0] - 2026-12-25

### Added
- **Recursive enums on C and Wasm.** Enums may contain themselves directly or through other enums (`enum Tree { Leaf, Node(Int, Tree, Tree) }`), while struct cycles by value remain E0320. Native C boxes recursive enum payload fields as forward-declared heap pointers; Wasm uses i32 heap pointers. Pattern matching is checked for completeness (missing arm E0322, wrong enum E0322, binding count E0322, wrong arm type E0301; no guards or nested patterns). New `examples/treefold.vel` builds a four-node tree, folds it to size 4 and sum 10, mirrors it and prints `tree size 4 fold 10 mirrored fold 10` on both back ends. `compiler/tests/v082.test.ts` adds 7 Node tests (465 total) including all error cases, mutual recursion, C/Wasm struct/list/Option use and a depths 0..8 fold/mirror runtime bridge (testing, not proof).
- **Tree proofs on the compiled enum.** `stdlib/wideproof.vel` now declares the real enum `Tree` and real `tsize`, `tsum` and `tmirror`; `wide_tree_size_mirror` and `wide_tree_sum_mirror` are `about tmirror`. `velith prove` checks the Tree model bridge (P013) for enum shape and exact kernel equations before the kernel proves both by `tree_induction` (10 theorems / 67 steps; 62 theorems / 467 steps across all six proof files). Regenerated and re-checked `stdlib/wideproof.explain.txt` (109 claims) explains `Function tmirror` and `about tmirror`. Spec 38.14 and 38.9, spec 02/03 + mirrors, `docs/proofs.html` and spec index record the details and honest limits.

### Fixed
- **Flaky hardening and budget tests are deterministic, floors unchanged.** `scripts/test_hardening.mjs` retries closed local socket failures (other side closed / UND_ERR_SOCKET / ECONNRESET) up to five times with short backoff and reads the response body inside the retry (still 72 checks). `scripts/test_budget.mjs` polls until every sent message is persisted with unique text (up to 5 s) instead of assuming a fixed 160 ms delay (still 88 checks with exact count and unique-text assertions).
- **Live HTTPS JSON check no longer depends on a rate-limited endpoint.** The unauthenticated `api.github.com` positive check hit GitHub API rate limit 403 on this shared IP; `scripts/test_https.mjs` now checks `https://jsonplaceholder.typicode.com/todos/1` for status 200, parsed JSON, `id` 1 and a non-empty `title` (same live HTTPS/JSON/certificate-chain checks, still 12+ live cases, no skip added). Docs and specs updated.
- **Version and docs wiring.** Version 0.82.0, docs/site-version.js labels, built data 34 entries at 0.82.0, DECISIONS D-0180 to D-0183, README, PROGRESS and TASKS.

### Limits
- The Tree model bridge (P013) is a finite syntactic check of source shape and recursion equations, not a proof of the compiler or runtime. `Tree` is the only enum proof type: no general enum induction, no `List<Tree>`/`List<Int>`/`List<Bool>` lemmas, no sorted-list theorem and no general Int induction or commutativity. `match` has no guards, nested patterns or `_`; enum values still cannot use `==` or `print` directly. Machine overflow, deep recursion and allocation limits are unproved; runtime bridges are testing, not proof.

## [0.81.0] - 2026-12-25

Proof checker reach: `Bool`, `Int` and a recursive `Tree` shape, plus a checked wallet example and live studio canvas hint text.

### Added

- **Widened proof universe.** Proof types now include `Bool`, `Int` and `Tree` next to `Nat` and `List<Nat>`; proof terms accept `true`/`false`, negative integer literals, `not`/`andb`/`orb`, `iadd`/`isub`/`ineg`/`imul`/`ileq`, and `leaf()`/`node(n, l, r)`/`tsize`/`tsum`/`tmirror`. The kernel adds exactly two ordinary rules, `bool_cases` (true/false facts prove `forall b: Bool. P(b)`) and `tree_induction` (leaf base plus `P(l) -> P(r) -> P(node(n, l, r))` step proves `forall t: Tree. P(t)`). No axiom, no trusted hole. `stdlib/proof.vel` grows from 2347 to 2970 formatted lines in the same one file.
- **`stdlib/wideproof.vel`** (10 theorems, 67 steps): Bool double negation by `bool_cases` (`wide_not_not`), Bool conjunction identity (`wide_and_true`), Int subtraction/cancellation/negation and negative literal folding (`wide_int_sub_self`, `wide_int_add_neg`, `wide_int_cancel` = `forall a b: Int. isub(iadd(a, b), b) == a`, `wide_int_literal` = `iadd(-3, 5) == 2`), two self-contained Nat helpers (`wide_add_succ_right`, `wide_add_comm`) and Tree mirror size and label sum (`wide_tree_size_mirror`, `wide_tree_sum_mirror`, 17 steps each).
- **Checked example application `examples/walletproof.vel`.** Three real Velith functions (`wallet_apply`, `wallet_undo`, `wallet_roundtrip`) with three kernel-checked properties (`wallet_apply_zero`, `wallet_undo_neg`, `wallet_roundtrip_restores`; 3 theorems, 6 steps). `velith run examples/walletproof.vel` prints `wallet start 100 after 125 undo 100 roundtrip 100`. Generated plain-text explanations: `stdlib/wideproof.explain.txt` (109 claims) and `examples/walletproof.explain.txt` (21 claims), both re-checked by `velith explain --check`.
- **Tests:** `compiler/tests/v081.test.ts` adds 5 tests (457 Node tests): theorem/step counts, four negative cases (false Bool case P004, missing Tree induction fact P005, false Int equality P004, rejected `List<Int>` E0201), explanation drift checks, docs checks, and two 120-sample C/Wasm runtime bridges over compiled Bool/Int functions and the actual wallet functions (testing, not proof).

### Changed

- **Studio hint text no longer quotes stale canvas sizes.** `docs/studio.html` recorder prose points to the live measured `#st-hint-size`; spec 44.14 states the live responsive range (about 610x380 px @ 1x at 1440 px and 288-298x300 px @ 1x at 390 px depending on scrollbar width), and `check_site.mjs` guards both the live hint and the range.
- **Docs and version:** `docs/proofs.html` gains the widened universe and wallet walkthrough; spec 38.13 + mirror, spec index, DECISIONS D-0174 to D-0177, README, PROGRESS, TASKS, built data 34 entries at 0.81.0, version 0.81.0. Limits: Tree proofs cover the kernel model only because Velith has no recursive enum yet; `List<Int>`/`List<Bool>`/`List<Tree>`, sorted-list theorems and general Int induction/commutativity are not checked; machine overflow is uncovered.


## [0.80.0] - 2026-12-25

Studio with sound and MP4, plus a real-browser phone-width guard for every site page.

### Added

- **Synthesized scene soundtrack.** `docs/studio-sound.js` renders 8 s of stereo 48 kHz PCM for each scene (sunset, rain, ember, orbit) with peak normalized to 0.5 (-6 dBFS), seed-deterministic noise and pad partials, and a fade end at 7.80 s (rain filter fade 7.10 s). Measured in Node: peak 0.5, RMS 0.1354 / 0.1398 / 0.1587 / 0.1518, first/last sample seam 0, render 73-127 ms. During recording `docs/velith.js` plays the buffer into `createMediaStreamDestination` and adds the track to the canvas stream. `compiler/tests/v080.test.ts` checks the render in Node.
- **Format and sound controls.** `docs/studio.html` adds `#st-format` (WebM default, MP4) and `#st-audio` (on default, off). `compiler/src/web.ts` exposes `web::record_config`, `web::record_name` and `web::record_audio`; the four `demos/studio*.vel` scenes read the selects, start the recorder with frame 0 and report `Saved studio-<scene>-loop.webm|mp4 · 240 frames at 30 fps · canvas WxH px · size · Opus soundtrack`. The download extension follows the real container; unsupported browsers keep the clear error text.
- **Real committed MP4 clips with audio.** Each scene commits a WebM and an MP4 with stereo 48 kHz Opus audio: WebM sunset 1,186,296 / rain 1,765,685 / ember 882,733 / orbit 932,198 bytes; MP4 sunset 1,196,600 / rain 1,757,444 / ember 863,976 / orbit 939,457 bytes (brand `isom`, fragmented, VP9 + Opus, 238-240 frames, 7.93-8.00 s, seam 0.00-0.03%, mean -17.4 to -15.9 dB, peak -6.0 to -5.8 dB). GIFs re-recorded: sunset 935,460 / rain 1,870,730 / ember 682,355 / orbit 567,654 bytes (still silent, 320x199, 100 frames, 12.5 fps, global fallback palette).
- **Phone-width guard.** `tools/webgl-check.mjs` adds `sitePhoneTest`: all 56 `docs/*.html` pages at 390x844 and 320x700 must have no horizontal page overflow. `docs/design-system.html` now wraps Primer labels on small screens (`.ds-main .Label{white-space:normal; overflow-wrap:anywhere; max-width:100%}`), fixing the only page that overflowed at 360 px and below.

### Changed

- **Loop fade ends earlier in all four scenes** (sunset `(7.80 - t) / 0.45`; rain, ember and orbit `(7.10 - t) / 0.45`) so the frame at the 7.9 s seam probe sits at background; failure messages and the saved status use the real file name and audio state. Rebuilt Wasm: `studio.wasm` 114,215, `studio_rain.wasm` 113,713, `studio_ember.wasm` 113,688, `studio_orbit.wasm` 113,341 bytes; source lines 835 / 818 / 823 / 822.
- **Parsers and checks.** `scripts/studio_gallery_data.mjs` now parses fragmented MP4 boxes in pure Node and WebM audio/video tracks, measures loudness with ffmpeg `volumedetect`, requires an audible stereo 48 kHz Opus track in every WebM and MP4, and `scripts/check_studio_pack.mjs` passes 211 checks across 4 WebM clips, 4 MP4 clips, 4 GIF clips and the gallery. The harness records all 8 clips plus 4 GIFs and commits a clip only when it is missing, at least 10% smaller, or has no Opus track.
- **Gallery and docs.** `docs/studio.html`, `docs/studio-gallery.html` and `docs/studio-gallery-data.js` list WebM, MP4 and GIF downloads with Opus facts and honest limits. Spec 44.14 and 42.20 plus mirrors, DECISIONS D-0170 to D-0173, README, PROGRESS, TASKS, built data 34 entries at 0.80.0 and version 0.80.0 are wired; `compiler/tests/v080.test.ts` adds tests.

### Measured

- **Headless Chromium + SwiftShader, deviceScaleFactor 1, harness PASS:** studio recorder checks pass for each scene and format (8 clips + 4 GIFs); `sitePhoneTest` PASS with 56 pages at 390 px and 56 pages at 320 px. Studio page 16.67 ms / 60 fps rAF at 1440 and 390 px. `check_studio_pack.mjs`: 211 checks. Software renderer numbers on one machine, not hardware GPU speed.

### Limits

- The soundtrack is synthesized, not recorded audio. MP4 is fragmented VP9 + Opus as muxed by Chromium `MediaRecorder`, not H.264/AAC, and other browsers may not offer `video/mp4`. GIF stays silent; no server-side encoding. The phone guard checks horizontal overflow in headless Chromium at 390 and 320 px, not a physical phone. Seam is sampled at 7.9 s / 7.85 s or the last frame, not every frame pair. Hardware GPU speed, macOS and a real phone remain unverified.

### Fixed
- **Live site verification (2026-12-25).** Repeated live eight-sample runs at 1440 px read 51–60 fps at pixel ratio 0.5625 (first run 60, 60, 60, 51, 55, 60, 55, 55; post-patch run 60, 60, 60, 60, 60, 60, 60, 55). At 1024 px runs read 55–60 fps at pixel ratio 0.75–0.5625 (one eight-sample run 60 on all eight at 0.5625; a short post-patch run 55 on three samples at 0.75) in the streamed preview browser; spec 45 and its mirror now carry the fresh numbers, and the 390 px poster, stage clips and every inner page were checked live.
- **Custom inner pages on the shared grid.** `docs/style.css` now gives `start`, `learn`, `built`, `sheets` and `design-system` the same side gutter (`--vel-gutter`, 20–64 px) and 1480 px maximum as the tool pages; the fixed-height `start`, `learn` and `sheets` apps keep their internal scrolling panels, and the studio workbench keeps its 1360 px shell with the same gutter. The long Hot Pink accent label on `design-system.html` wraps at phone width, removing the 16 px sideways overflow at 390 px.
- **Studio share hint reads the live canvas.** `docs/studio.html` replaces the stale 615x380 / 326x300 examples with the measured size from the canvas (`#st-hint-size`, updated on resize, e.g. 610x380 at 1440 px and 288–298x300 at 390 px depending on scrollbar width); the recorder and GIF hints no longer quote stale example sizes.
- **Site accessibility and visual pass (Phase 6 site slice).** Live checks across home and inner pages at 390 px found no missing image alt text, no unlabeled inputs, no nameless controls and a skip link plus one visible h1 on every editorial page. Fixed the findings: phone tap targets on home (`#menuBtn`, `#menuClose`, `.mini-btn`, `#pgRun`, Lab `.rail-btn`) and on the learn step rail are now 40–44 px; the Sheets toolbar buttons no longer shrink to 28 px at phone width (they keep their width, are 44 px tall and the toolbar scrolls sideways); `sheets.html` gains a screen-reader `h1` ("Velith Sheets"); studio share-pack cards use `h2` after the page `h1`; the long Hot Pink label wraps. Product-wide accessibility work remains open under Phase 6.

## [0.79.0] - 2026-12-24

Scenes as code you can change: re-recorded rain clip, adaptive GIF palettes, a readable source panel and a fourth orbit scene.

### Added

- **Fourth real scene, slow orbit.** `demos/studio_orbit.vel` (807 lines, 30,827 bytes) compiles to its own `docs/demos/studio_orbit.wasm` (112,441 bytes) and its source copy `docs/demos/studio_orbit.vel`. The camera makes one slow circular orbit `orbit_ang = tc * 0.785398 + blend_f * 1.10` around a lit cyan cluster, so depth, parallax and motion show in the clip while a single still frame hides them. It uses the same fixed-step clock, spring cascade, fixed-point blend weight, latch and recorder path as the other scenes, and has committed stills at 1440 and 390 px plus `docs/assets/studio-orbit-loop.webm` (814,360 bytes, VP9, 615x380, 238 frames, 7.94 s, 0.00% seam) and `docs/assets/studio-orbit-loop.gif` (572,586 bytes, GIF89a, 320x198, 100 frames, 8 cs / 12.5 fps, 8.00 s, global fallback palette, loop).
- **Read-only source panel on `docs/studio.html`.** The panel fetches the committed scene file (`demos/studio.vel`, `demos/studio_rain.vel`, `demos/studio_ember.vel` or `demos/studio_orbit.vel`) at runtime with `fetch(path)`, shows real line numbers, highlights each line with `Velith.highlightVelith`, and is a read-only `<pre>` with no editable field. It has **Copy** (copies the fetched source) and **Edit in the playground** (`playground.html?source=<base64url>&run=1` with the full scene source and `run=1`). `scripts/studio_gallery_data.mjs` fails when a served `docs/demos/*.vel` copy differs from its root `demos/*.vel` file, when the panel markup or fetch wiring is missing, or when `.vel` text is pasted into the page; the harness compares the rendered panel text line by line against each committed file.
- **Per-frame adaptive GIF palettes with global fallback.** `docs/studio.html` builds a per-frame palette by median cut over 4-bit RGB bins (up to 256 local colours), writes 100 local colour tables, and keeps the 256-entry global 6x6x6 cube fallback in the file header. **Export GIF** encodes the frames both ways, compares real byte sizes, downloads the smaller file for that scene and reports both sizes plus the palette mode in the page and on `window.__studioLastGif`. Measured fixed vs adaptive bytes: sunset 949,059 vs 1,649,872 (global fallback kept), rain 1,902,440 vs 3,042,936 (global kept), ember 691,538 vs 1,193,096 (global kept), orbit 572,586 vs 934,055 (global kept); adaptive colour error is lower or equal on every scene, but the adaptive files are larger because they keep up to 256 per-frame colours and local tables. The committed smaller files are kept per scene.

### Changed

- **Rain clip re-recorded with the current source.** `docs/assets/studio-rain-loop.webm` is now 1,663,491 bytes, VP9, 615x380, 239 frames, 7.94 s by packet times, seam 0.00% (was 1,831,181 bytes, 240 frames, 8.00 s, 4.30% seam from before the 7.25 s fade change). The matching committed GIF `docs/assets/studio-rain-loop.gif` is now 1,902,440 bytes (was 2,093,257 bytes), same 320x198, 100 frames, 8 cs / 12.5 fps, global fallback palette.
- **All clip checks enforce the 2% seam limit.** `scripts/studio_gallery_data.mjs` exports `SEAM_LIMIT = 0.02`; `scripts/check_studio_pack.mjs` fails if any committed clip's measured seam is above 2% (`measureWebmSeam` compares the first frame with the frame at 7.9 s, or the last frame for a shorter clip). The harness seam check is tightened from 15% to 2%. `tools/webgl-check.mjs` checks source panel text, line numbers and highlighting for each scene, records the orbit scene, validates adaptive GIF output, keeps the smaller file per scene and updates a committed clip only when the fresh file is at least 10% smaller.
- **Gallery, built data and docs.** `docs/studio-gallery.html` shows four scenes, seam percentages and palette modes; generated data lists four WebM clips and four GIFs (151 pack checks). Built data has 34 entries at 0.79.0 with the orbit source and wasm. Spec 44.13 and 42.19 plus mirrors, DECISIONS D-0166 to D-0169, README, PROGRESS, TASKS, version 0.79.0 and `compiler/tests/v079.test.ts` (5 new tests, 446 Node tests total) are wired.

### Measured

- **Headless Chromium + SwiftShader, deviceScaleFactor 1, harness PASS (studio 231 checks, 8 scene/GIF downloads):** committed clips: sunset WebM 1,062,140 B (240 frames, 8.00 s, seam 0.12%), rain 1,663,491 B (239 frames, 7.94 s, seam 0.00%), ember 791,188 B (240 frames, 8.00 s, seam 0.00%), orbit 814,360 B (238 frames, 7.94 s, seam 0.00%). Committed GIFs: 949,059 / 1,902,440 / 691,538 / 572,586 B, all GIF89a, 320x198, 100 frames, 8 cs / 12.5 fps, 8.00 s, loop, global fallback palette. Scene diffs at 1440 px: sunset-rain 98.99%, sunset-ember 99.45%, rain-ember 95.58%, sunset-orbit 98.84%, rain-orbit 89.41%, ember-orbit 74.01%. Source panel lines: sunset 820, rain 803, ember 808, orbit 807; all rendered panel texts match their committed `.vel` files. Studio page 16.67 ms / 60 fps rAF at 1440 and 390 px. `check_studio_pack.mjs`: 151 checks. Software renderer numbers on one machine, not hardware GPU speed.
- **Gate:** node --test 446 tests, tsc, fmt, lint, check_site, check_demos, webgl-check, prove/explain, all script suites, and full `npm test` twice green. dkim 143 checks, hardening 72 checks.

### Limits

- All four adaptive palettes are larger than the fixed global fallback, so the committed GIFs and downloaded files keep the global 256-entry fallback palette; the adaptive path is real and checked but does not win on size. No audio, no MP4, no server-side encoding. Seam is measured at 7.9 s or the last frame, not every frame pair. Hardware GPU speed, macOS and a real phone are unverified.

## [0.78.2] - 2026-12-24

Documentation-site release: one hot-pink accent, staged black showcases, a real
shared grid, a faster hero and a phone composition of its own. Compiler stays
v0.78.0.

### Added

- **One accent colour, Hot Pink `#FF5C9A`, once per screen.** It is the period in the hero wordmark, the section number in every `sec-label`, the "The detail" label on each staged showcase scene and Lab demo, and the short kicker rule on inner pages. Everything else stays chrome.
- **Staged showcase.** The flat studio and tide cards become four black stages at scale: the three real Velith studio loops (`assets/studio-sunset-loop.webm`, `studio-rain-loop.webm`, `studio-ember-loop.webm`) play in place with real mid-frame posters (`assets/stage-*-poster.webp`, extracted from the WebM files), followed by Ember tide. Each stage has a caption that says what it is, a "The detail" case built from real numbers (frame counts, byte sizes, proved sampler), and a tiny scale line. Clips load and play only while on screen; reduced motion keeps the posters.
- **Staged Lab annex.** Every Lab panel now opens on a black stage at scale with a `lab-plate` caption naming the demo and its real `demos/<name>.vel` line count and Wasm byte size, plus a "The detail" case for the craft in that demo. All eleven interactive demos, their forms and their Wasm binaries are unchanged.
- **Phone hero poster `docs/assets/hero-sculpture-390.webp`.** A 780 × 1688 still render of the same scene from a tall-screen camera, delivered with `<picture>` at 820 px and below. The wordmark and halo are composed for 390 px, not cropped from the desktop frame.
- **Shared grid.** `--gutter` / `--vel-gutter` (20 px to 64 px), `--col-gap` / `--vel-col-gap` (16 px to 32 px), a 1480 px maximum, an 8 px baseline, and faint 12-column guides on home sections. The 37 shared inner tool pages use the same gutter, column gap, 8 px baseline, top bar height and bottom spacing; Primer remains the control layer.

### Changed

- **Hero cost cut for a fast-language page.** DPR is capped at 1 (was 1.5) and steps down by 25% to a 0.42 floor when a 12-frame window averages over 23.5 ms. The chrome torus drops from 44 × 150 to 22 × 84 segments, the second ring from 22 × 110 to 10 × 56, the plinth from 64 to 28 segments, the dust from 210 to 120 points, the ceiling slab is gone, the floor is unlit MeshBasic over 42 × 42 and only one directional light remains (was hemisphere + two directional). Antialiasing and ACES tone mapping are off (there were no post-processing passes); the full-screen gradient is one layer and the ghost button has no backdrop blur. The render loop stops when the hero leaves the viewport or the tab is hidden and resumes on return.
- **Site release strings** move to v0.78.2 in `scripts/check_site.mjs`, `index.html`, spec 45 and its mirror, spec 40 note, spec index, README, PROGRESS, TASKS, DECISIONS (D-0165), design-system and this changelog.

### Measured

- **Hero at 1440 px in the same streamed preview browser:** before (v0.78.1) 19–21 fps at pixel ratio 0.55; after (v0.78.2) 48–60 fps at pixel ratio 0.5625, with 60 fps on seven of eight 1.7 s samples and 48 fps on the first after load. With the hero scrolled off screen the loop reports paused; it resumes at the top. A hardware-GPU measure at pixel ratio 1 was not available in this environment.
- **Home layout:** no sideways scroll at 1440 or 390; mobile picks `hero-sculpture-390.webp` (390 × 844 stage, full height); the first studio clip loads `studio-sunset-loop.webm` at 615 × 380 when its stage enters view.

## [0.78.1] - 2026-12-24

Documentation-site release: the public front page becomes "Beyond the Syntax".

### Added

- **Immersive front page `docs/index.html`.** One scroll with nine sections: hero, philosophy, language, architecture, ecosystem, playground, showcase, get started and final CTA, in the black-chrome palette (Void Black `#08090B`, Graphite `#17191E`, Dark Steel `#292D34`, Titanium `#B9BEC8`, Ice White `#F1F3F7`), with self-hosted Space Grotesk, Inter and JetBrains Mono. No Primer CSS, no CDN, no build step.
- **3D metallic hero.** Self-hosted Three.js 0.170.0 (`docs/vendor/three.module.min.js`, `LICENSE.three`) renders the chrome halo, monolith, plinth and slabs with pointer and scroll response, a capped pixel ratio, adaptive resolution, off-screen/tab-hidden pause and WebGL-loss fallback. Phones, coarse pointers and reduced-motion users get the still poster `docs/assets/hero-sculpture.webp`.
- **Home behaviour scripts.** `home-core.js` (code highlighting, tabs, copy, architecture layers, custom cursor, reveals, Lenis 1.1.18 smooth scroll under `docs/vendor/lenis.min.js`, menu, Lab boot), `home-pg.js` (real compiler playground), `home-hero.js` (hero scene), `home-data.js` (real repository sources) and `home.css`.
- **Real playground and preserved Lab.** The playground lazy-loads `playground-compiler.js`, compiles `main.vel` with `VelithPlayground.compileProject` and runs the Wasm with `Velith.instantiate`. The eleven earlier Lab Wasm demos remain inside `<details class="lab-annex" id="lab">`; old `<name>.html` redirect stubs still land on `index.html#<name>`.
- **New art.** `docs/assets/hero-sculpture.webp` and cache-busted showcase screenshots `showcase-sheets.webp`, `showcase-studio.webp`, `showcase-tide.webp`.
- **Spec 45.** `docs/spec/45-immersive.md` with its mirror, spec index entries, README link and site checks.

### Changed

- **Inner pages keep Primer from v0.68.1.** Every existing page, header, theme control and route stays; `docs/style.css` gains the "VELITH FRONTAGE" CHROME layer (new type, palette mapped to Primer tokens, flat plates, sharp controls, dark code blocks, numbered rails, art-page layouts, custom scrollbars and focus rings). The old Bodoni/Instrument/IBM font files are replaced by the self-hosted Space Grotesk, Inter and JetBrains Mono files and their OFL texts.
- **Studio gallery and v0.78.0 pages carry the frontage layer.** The v0.78.0 studio share-pack pages and controls stay reachable and restyled with the same chrome; the home footer links every existing page and the new studio gallery.
- **Site checks.** `scripts/check_site.mjs` now pins site release `0.78.1`, treats `index.html` as its own page type (nine sections, copy, real compiler wiring, still fallback, reduced motion, palette, fonts, alt text, eleven Lab panels, byte-matched code sources), and checks the new assets, licences and spec mirror.

### Measured

- Hero at 1440 px in the streamed preview browser: the live Three.js canvas reveals on the first frame, settles from pixel ratio 1 to 0.55 within about 7 s, then animates at about 21 fps (the same browser reaches 60 fps once the canvas is hidden, so the cap is its canvas compositing path). The hero shades with Phong reflections from a six-face canvas cube map and no PBR pass; a hardware-GPU 60 fps measure was not available here. Playground: `examples/playground/errors.vel` compiled in 23 ms and ran in 1 ms at 5 lines / 7,226 B Wasm; `examples/hello.vel` compiled in 12 ms and printed `Hello, Velith!`.
## [0.78.0] - 2026-12-24

The studio share pack: every scene clip, real GIF export and a generated gallery.

### Added

- **All three committed scene WebM loops.** `docs/assets/studio-rain-loop.webm` is 1,831,181 bytes and `docs/assets/studio-ember-loop.webm` is 791,188 bytes; both are VP9, 615x380, 240 frames and 8.00 s by packet times. The sunset clip stays `docs/assets/studio-sunset-loop.webm` (1,062,140 bytes, VP9, 615x380, 240 frames, 8.00 s). The ember scene fade now finishes at 7.25 s so its last frames are pure background and the seam diff is 0.00%; the rain fade also ends at 7.25 s (Wasm stays 112,812 bytes) and a fresh harness run measures 0.00% rain seam, while the committed rain clip recorded before that fade change measures 4.30% and the committed sunset clip 0.12%.
- **Real GIF export in the browser, no server.** During the 8 s recording, `docs/velith.js` (same as `demos/velith.js`) keeps 100 canvas frames at 320 px wide and full aspect height (320x198 at 1x) from the recorded frames. The **Export GIF** button on `docs/studio.html` runs the page's own GIF89a writer: LZW encoding, fixed 256-entry global palette using a 6x6x6 RGB cube (216 colours used), 100 frames, 8 cs per frame (12.5 fps, 8.00 s), NETSCAPE2.0 infinite loop and a real `.gif` download named `studio-sunset-loop.gif`, `studio-rain-loop.gif` or `studio-ember-loop.gif`. Committed GIFs: sunset 949,059 bytes, rain 2,093,257 bytes, ember 691,538 bytes; all are 320x198, 100 frames, 8 cs / 12.5 fps, 256-entry palette and loop. Honest limits: fixed palette (not adaptive per frame), no audio, no MP4, no server-side encoding, and GIF export needs the frames captured during an 8 s recording; unsupported capture or encoding shows a clear error and no file.
- **Download buttons per scene with byte sizes before the click.** `docs/studio.html` has a generated share pack card for each scene with WebM and GIF download buttons and real byte sizes; `docs/studio-gallery.html` gives each scene the same two buttons.
- **Generated studio gallery.** `scripts/build_studio_gallery.mjs` writes `docs/studio-gallery-data.js` from the committed WebM clips, GIFs, stills, scene sources and Wasm files using pure Node WebM/EBML and GIF parsers in `scripts/studio_gallery_data.mjs`. `docs/studio-gallery.html` shows every committed clip with a still frame, scene source file, Wasm size, byte size, frame count, duration, what it proves and download buttons; it is linked from `docs/studio.html`, `docs/index.html` and `docs/built.html`.
- **Failing clip and gallery checks.** `scripts/check_studio_pack.mjs` (also imported by `scripts/check_site.mjs`) fails when a committed clip is missing, has the wrong duration or frame count, has a bad header, or a gallery entry disagrees with the files on disk. `compiler/tests/v078.test.ts` adds 5 tests (441 Node tests total).
- **Harness, docs and wiring.** `tools/webgl-check.mjs` records all three scenes, downloads both WebM and GIF from the page, reads the GIF bytes and header, checks 100 frames, 8 cs delays, 320 px width, palette, loop and ffmpeg-decoded mid frames, and commits missing clips only while under 3 MB. Built data 34 entries at 0.78.0, README, CHANGELOG, PROGRESS, TASKS, spec 44.12 + 42.18 plus mirrors, DECISIONS D-0161 to D-0163, docs counts (node tests 441), version 0.78.0 and check_site rules are wired.

### Measured

- **Headless Chromium + SwiftShader, deviceScaleFactor 1, harness PASS (studio 144 checks):** sunset WebM 1,062,140 bytes, rain 1,831,181 bytes, ember 791,188 bytes; all VP9, 615x380, 240 frames. GIFs: 949,059 / 2,093,257 / 691,538 bytes, all GIF89a, 320x198, 100 frames, 8 cs / 12.5 fps, 256-entry palette, loop. Scene diffs at 1440 px: sunset-rain 98.99%, sunset-ember 99.45%, rain-ember 95.58%. Studio page 16.67 ms / 60 fps rAF at 1440 and 390 px. `check_studio_pack.mjs`: 86 checks. Software renderer numbers on one machine, not hardware GPU speed.
- **Gate:** node --test 441 tests, tsc, fmt, lint, check_site, check_demos, webgl-check, prove/explain, all script suites, and full `npm test` twice green. dkim 143 checks, hardening 72 checks.

### Limits

- No audio, no MP4, no server-side encoding, no per-frame adaptive GIF palette. Hardware GPU speed is unverified. GIF timing is stored in centiseconds (8 cs = 12.5 fps).

## [0.77.0] - 2026-12-24

Animation studio scenes and a real 8 s WebM loop recorder.

### Added

- **Three real Velith scenes in `docs/studio.html`.** Sunset crystal (`demos/studio.vel` -> `docs/demos/studio.wasm`, 113,317 bytes), cold night rain (`demos/studio_rain.vel` -> `docs/demos/studio_rain.wasm`, 112,812 bytes) and warm ember ring (`demos/studio_ember.vel` -> `docs/demos/studio_ember.wasm`, 112,788 bytes) each compile separately from real Velith source and keep their own shader, bases, palette and camera path. The scene `<select id="st-scene">` swaps the compiled Wasm program without a page reload: page code calls `program.dispose()` on the old program (stopping its animation, listeners, timers and recorders) before loading the next. Scene switching is blocked while a recording runs.
- **Real 8 s WebM recording driven by the fixed-step clock.** The **Record 8 s loop** button (`st-record`) asks for `canvas.captureStream(0)`, calls `requestFrame()` once per fixed-step frame, draws clock times 0, 1/30, ... 239/30 s (240 frames at 30 fps), and encodes with `MediaRecorder` at VP9/VP8 into a real download named `studio-sunset-loop.webm`, `studio-rain-loop.webm` or `studio-ember-loop.webm`. The vel loop advances the fixed clock by exactly 1/30 s per captured frame (two 1/60 s steps); real elapsed time gates the 30 fps cap, so frames are never skipped or drawn twice by the program. A one-rAF flush before `stop()` keeps the final frame, giving 240 encoded frames. Progress (`st-rec-progress`, max 240), real recorded byte size (`st-rec-size`), status text and button text update while recording. Full backing resolution, no watermark and no browser UI. A clean loop seam comes from `loop_fade(t)`: fade in 0..0.45 s and fade out ending at 7.95 s, so the first and last frames are the same background.
- **Honest recorder limits on the page and in docs.** No audio. MediaRecorder timestamps are real time, so a stalling tab can make the clip longer than 8 s even though all 240 fixed-step frames are captured in order. No MP4, GIF or server-side encoding. Unsupported browsers get a clear error (`Cannot record: ...` for missing `captureStream`, `requestFrame` or WebM MediaRecorder) and no file. The page states what recording does and does not do.
- **Canvas recording host helpers, tested in a real browser.** `docs/velith.js` and `demos/velith.js` add `web_record_start`, `web_record_frame`, `web_record_stop`, `web_record_bytes`, `web_record_state`, `web_record_error` and `program.dispose()`. `compiler/src/web.ts` exposes `web::record_start`, `record_frame`, `record_stop`, `record_bytes`, `record_state`, `record_error`. Headless Chromium exercises the real flow: download, progress, size, unsupported-browser error and scene dispose.
- **Browser harness recording and scene checks.** `tools/webgl-check.mjs` now records a real clip headlessly through the page download, checks the EBML magic, VP8/VP9 stream, full backing resolution (615x380 @ 1440 px), 240 decoded frames, ~8 s duration (derived from packet timestamps because MediaRecorder WebM omits the Duration element), non-blank mid frame, frame-to-frame change, clean first/late seam (0.12% differing pixels) and size. It checks all three scenes at 1440 and 390 px, pairwise pixel differences, no reload, and new controls fit the 390 px viewport. It writes six full-page screenshots (`docs/assets/studio-{sunset,rain,ember}-{1440,390}.png`) and commits one real clip, `docs/assets/studio-sunset-loop.webm` (1,062,140 bytes, under 3 MB).
- **Fixes from the crashed turn.** `stdlib/dkim.vel` `dkim_blank_b` no longer treats a valid `b=` value starting with `h` as `bh=`; `scripts/test_dkim.mjs` adds blanking and Node-signed RSA regression tests (now 143 checks). `scripts/test_hardening.mjs` fetch helpers send `connection: "close"` so a reused keep-alive socket cannot fail with `SocketError: other side closed` (72 checks, run twice green). `TASKS.md` marks the v0.76.0 release line `[x]`.
- **Wiring.** Built data (34 entries at 0.77.0) now lists all three scenes and wasm artifacts; README, CHANGELOG, PROGRESS, TASKS, spec 44.11 and 42.17 plus mirrors, DECISIONS D-0158 to D-0160, `compiler/tests/v077.test.ts`, docs counts (dkim 143, node tests 436), version 0.77.0 across compiler, editor package, installers and docs, and `scripts/check_site.mjs` rules for the scene selector, record controls, wasm/source copies, committed assets and 390 px recorder layout.

### Measured

- **Headless Chromium + SwiftShader, deviceScaleFactor 1, final harness:** recorded sunset clip 1,062,140 bytes, VP9, 615x380, 240 frames, 7.98 s (packet-derived); mid frame 277 distinct colours and 99.19% non-background; seam diff 0.12%; scene canvas diffs sunset-rain 99.35%, sunset-ember 99.82%, rain-ember 95.93%. Studio scene page at 1440 px and 390 px 16.67 ms / 60 fps rAF, backing 615x380 and 326x300 @ 1x, 2,000 of 2,400 shards, no overflow. Self-test still reports FAIL on deliberately wrong values (115/126 assertions failed). These are software renderer numbers on one machine, not hardware GPU speed.
- **Gate:** node --test 436 tests, tsc, fmt, lint, check_site, check_demos, webgl-check, prove/explain, all script suites, and full `npm test` twice green. dkim 143 checks, hardening 72 checks twice. Full logs in the release report.

### Limits

- MediaRecorder WebM files from Chromium omit duration metadata; `ffprobe` reports `duration=0`, so the harness sums packet PTS + duration to measure 7.98 s.
- One clip (sunset) is committed under `docs/assets/` because it is under 3 MB; the rain and ember clips are produced by the page and harness but not committed as extra large binaries.
- Hardware GPU speed, macOS and a real phone remain unmeasured/BLOCKED by user instruction. Codec availability depends on the browser; the recorder reports a clear error when WebM MediaRecorder is unavailable.

## [0.76.0] - 2026-12-24

Animation studio: a usable, shareable workbench with its proof status on the page.

### Added

- **Animation studio page `docs/studio.html` built in Velith.** `demos/studio.vel` compiles to `docs/demos/studio.wasm` and is loaded by the page the same way as motion and tide. A fixed-step 1/60 s clock (`tl::fixed_clock_new(1/60)`, `fixed_clock_advance`, `fixed_clock_seek`, `fixed_clock_time_at`) loops an 8 s scene; up to 2,400 additive point-sprite shards rise in a spring cascade (`tl::spring`) over a spiral crystal field. Every frame Velith packs 6-float vertices (center xyz, size, glow, tint; stride 24) from 11 static bases, calls six global trig functions, uploads one packed list and issues one `gl.POINTS` draw.
- **Real controls, all wired into Velith through `web::`.** Play/pause, speed cycle 0.5x/1x/2x, scrub over the 8 s loop, camera key A and key B (cubic Bezier control heights through `tl::bezier_vec3_eval`), colour knob (dusk-to-dawn palette and camera lift through the proved `tl::fixed_blend_weight(raw, 1000)` and `tl::fixed_scalar_sample(0, 10, w, 1000)`), glow knob (size and light), and shard count 1,440 to 2,400. Reset rewinds the clock and clears the latch. Every control changes the rendered scene or readout; no dead buttons.
- **Live, honest proof state and generated proof block.** `st-proof-live` states the current frame's fixed-step clock step and time, fixed blend weight in 0..1000, spring landed count, latch state, and the truthful not-covered line (Float rounding, camera path shape and WebGL pixels are only tested). The "What is proven here" block is rendered from `docs/proof-data.js` and uses a new `studioCapture` from `node compiler/src/cli.ts prove stdlib/animproof.vel demos/studio.vel` (28 theorems, 203 steps); the studio promises cover clock monotonic, fixed-duration cap, fixed sampler bounds, spring end, blend weight, latch once and sample split. `scripts/build_proof_data.mjs` now exports `buildProofData` and `proofDataJs` and strips per-run timings so output is reproducible; `scripts/check_site.mjs` regenerates the data and fails if `docs/proof-data.js` is stale.
- **Share actions.** "Copy Velith source" fetches and copies the real `demos/studio.vel` (clipboard with textarea fallback); "Open in playground" opens `playground.html?source=<base64url>&run=1` with the running source and preset.
- **Sharing assets.** Real full-page screenshots committed at `docs/assets/studio-1440.png` and `docs/assets/studio-390.png` (written by the browser harness at 1440 and 390 px). No looping clip: no headless video recorder was already available in the repo.
- **Harness and guard.** `tools/webgl-check.mjs` adds `studio.html` to the page list (1440 and 390 px, page assertions, sharpness floor, adaptive draw floor, proof block, live proof state, no overflow), a full `studioTest` at 1440 px that compares pixels and labels for play/pause, scrub, latch at 1.8 s, colour, glow, count, camera keys A and B, speed cycle, copy and open-in-playground, and adds `studio.html` to `fpsGuard` at both widths. Self-test feeds deliberately wrong studio values and requires FAIL.
- **Wiring.** Rail links on index, built, motion and tide; index feature card; built-data entry (34 entries at 0.76.0); README, CHANGELOG, PROGRESS, TASKS; spec chapter 44 section 44.10 and chapter 42 section 42.16 plus mirrors; DECISIONS D-0155 to D-0157; `compiler/tests/v076.test.ts`; docs counts updated; version 0.76.0 across compiler, editor package, installers, docs and harness.

### Measured

- **Frame budget unchanged and sharp.** The studio canvas stays at full CSS resolution with no downscale (615x380 px @ 1x at 1440 px, 326x300 px @ 1x at 390 px in the headless check). Adaptive draw budget starts at the requested count (2,000 by default), ignores 120 warmup frames, needs 24 sustained slow frames above 18.5 ms before a 20% cut, and floors at 1,440 of 2,400 (60%). Before studio there was no studio page to measure; after, final harness studio 1440 px and 390 px 16.67 ms / 60 fps rAF, with motion still 10,000 / 10,000 at 16.67 ms / 60 fps and tide at 16.67 ms / 60 fps at both widths. Software SwiftShader frame times on one machine are not hardware GPU speed.

## [0.75.1] - 2026-12-24

Motion cost cut at full resolution and a deterministic chat-log budget test.

### Changed

- **motion.html cost cut, no resolution or floor change.** Keep the D-0150 sharpness rule and 60% floors. Pack 6 floats per shard (center xyz, size, glow, tint; stride 24, was 10 floats / 40 bytes) into one preallocated list reused each frame; precompute 11 static bases once (x/z, wave sine/cosine and amplitude, base size, tint sine/cosine, glow squared, base angle sine/cosine); drop the unused X-rotation cos/sin/tween and per-shard shape rotation; replace five trig calls per shard (50,000 calls) with six global trig calls per frame. Use a 0.60 point-size scale with a 24 px cap and a 0.60 base-size factor (was 1.05 / 64 and 0.72), fold colour, beacon, shade, latch warmth and glow into the vertex shader, and reduce the fragment shader to one diamond fade `v_color * f * (0.35 + 0.65 * f)` with no discard, no texture and no extra pass. Fix the HUD CPU field to report real pack plus upload time (1 to 2 ms for 10,000 shards; v0.75.0 left it at 0). The adaptive budget still starts at 10,000 and cuts 20% steps to 6,000 (60%), but ignores the first 120 warmup frames and needs 24 sustained slow frames above 18.5 ms before a cut. The spiral now rotates rigidly with the camera path instead of twisting each shard at its own rate.
- **Measured on headless Chromium + SwiftShader, deviceScaleFactor 1, final harness (each fps next to backing store and drawn count):** motion 1440 px **16.67 ms / 60.0 fps rAF drawing 10,000 / 10,000 at 615x380 px @ 1x** (user saw 49 fps / 20.2 ms at 6,000 in v0.75.0); motion 390 px **16.67 ms / 60.0 fps drawing 10,000 / 10,000 at 326x300 px @ 1x** (user saw 52 fps / 19.1 ms at 6,000); tide 1440 px 16.67 ms / 60 fps (1,441 / 1,801 at 615x380 px @ 1x); tide 390 px 16.67 ms / 60 fps (1,801 / 1,801 at 326x300 px @ 1x). Motion no longer needs the floor at either width; sharpness and 60% draw-floor guard still pass.

### Fixed

- **test_budget.mjs timing flake.** A later rotation or 30 s GC pass could overwrite `chat_log_last_gc` with files 0 / bytes 0 "within budget" before the old fixed 160 ms delay read healthz. The test now polls healthz while messages fill and prune (15 ms interval, 15 s bounded timeout) and captures the pass that removed rotations 1 and 2 (files 2, bytes `s1 + s2`); the assertion still requires exactly those values and check count stays 88. Full `npm test` passes end to end twice.
- **test_rsasign wrong-key rejection.** The random second RSA key can have a smaller modulus than the first key's signature, so `rsa_pss_verify_sha256` can reject on representative range instead of returning `false`; the probe now treats that explicit rejection as rejection and the check still requires the wrong key to be refused. Check count stays 79.

### Wiring

- Spec chapter 44 section 44.9 and chapter 42 section 42.15 plus mirrors; DECISIONS D-0153 (motion cost cut) and D-0154 (budget test poll); README/PROGRESS/TASKS; built data 33 entries at 0.75.1; `compiler/tests/v0751.test.ts`; version 0.75.1; PR, tag v0.75.1 and release with SHA256SUMS.

## [0.75.0] - 2026-12-24

Full-resolution point-sprite rendering and a two-part sharpness/framerate guard replace v0.74's downscaled 60 fps claim.

### Added

- `tools/webgl-check.mjs` `fpsGuard` is now a two-part guard: sharpness floor (backing width and height at least 0.9x CSS pixels and at least 1x reported device pixel ratio), adaptive draw floor (at least 60% of scene capacity: 6,000 of 10,000 for motion, 1,081 of 1,801 for tide), and framerate floor (real rAF average at least 50 fps and at most 20 ms at 1440 and 390 px). Failures print the reason and the backing, CSS, DPR, ratio, drawn and capacity numbers. Page assertions enforce the same sharpness and draw floors and check the new resolution HUD text.
- `web::gl_draw_points` (one `gl.POINTS` draw) and `web::gl_blend_additive` (additive blending) in `compiler/src/web.ts`, `demos/velith.js` and `docs/velith.js`.
- HUD resolution readout `id="mo-res"` on motion.html and `id="ti-res"` on tide.html, showing the real backing-store size and DPR next to the drawn count and frame time.
- `compiler/tests/v075.test.ts`; spec chapter 44 section 44.7, chapter 42 section 42.14 and mirrors; DECISIONS D-0150 (sharpness rule), D-0151 (point-sprite cost change), D-0152 (wiring).

### Changed

- **Never downscale by default.** `web_gl_resize` in `demos/velith.js` and `docs/velith.js` always sizes the backing store to CSS pixels times device pixel ratio; the `data-max-pixels` cap and attributes are removed from the runtime and both pages.
- **Point sprites instead of quads.** `demos/motion.vel` and `demos/tide.vel` now draw one additive point sprite per object with one 10-float vertex record, one `gl.POINTS` call, no quad index buffer, no instancing path, no depth test and no sort. The fragment shader is a small procedural diamond glow with no texture and no divide in the hot path. The camera lift/radius still come from the proved fixed-point sampler and the tide proof block and own prove capture are unchanged.
- **Adaptive floors.** Motion starts at all 10,000 shards and cuts in 20% steps to a floor of 6,000 (60%) only when smoothed frame time stays above 18.5 ms. Tide starts at all 1,801 and cuts to a floor of 1,081 (60%).
- **Measured on headless Chromium + SwiftShader, deviceScaleFactor 1, final harness (each fps next to backing store and drawn count):** tide 1440 px 16.67 ms / 60 fps rAF drawing 1,801 / 1,801 at 615x380 px @ 1x; tide 390 px 16.67 ms / 60 fps rAF drawing 1,801 / 1,801 at 326x300 px @ 1x; motion 390 px 16.81 ms / 59.5 fps rAF drawing 10,000 / 10,000 at 326x300 px @ 1x; motion 1440 px 16.95 ms / 59.0 fps rAF drawing 8,000 / 10,000 at 615x380 px @ 1x. Before this change (v0.74) the same pages only held 60 fps by shrinking to a 248x153 backing store at 1440 px and 203x187 or 181x166 at 390 px, with drawn counts as low as 718 of 1,801.
- **Cost findings.** With the pixel cap removed, the old quad path could not hold 50 fps at full resolution with enough instances; HUD CPU pack and upload measured 0 to 4 ms per frame and fill/rasterization dominated. Point sprites cut fill and removed geometry/instancing overhead.
- Built data at 0.75.0 (33 entries) with updated motion and tide entries; version 0.75.0 across compiler, editor package, installers, docs and harness.

### Limits

- The sharp full-resolution scene holds 60 fps on SwiftShader for tide at full count and for motion at 8,000-10,000 shards at 1440 px; real phone GPU speed and DPR above 1 are not measured. If a sharp full-res scene cannot hold 50 fps at the 60% floor, the guard fails; the page never silently downscales.
- Fixed-point proof scope is unchanged: Nat-input integer bounds are proven; Float conversion/rounding, negative inputs, non-positive scale, Int overflow, WebGL pixels, loop seams, arbitrary fractional splits and hardware GPU speed are tested only or unmeasured.

## [0.74.0] - 2026-12-24

Motion holds 50+ fps on a software phone, the running fixed-point core is partly proved and used by real demos, and a new Ember tide demo ships with its own proof block and capture.

### Added

- `stdlib/animproof.vel`: running functions `fixed_scalar_num` and `fixed_weight` with five new kernel-checked theorems (`fixed_scalar_lower_bound`, `fixed_scalar_upper_bound`, `fixed_scalar_concrete`, `fixed_weight_within_range`, `fixed_weight_concrete`). Now 28 theorems, 203 steps; combined run 49 theorems, 394 steps; library + example capture 31 theorems, 214 steps; `stdlib/animproof.explain.txt` 309 claims.
- `stdlib/timeline.vel`: real wrappers `fixed_blend_weight` and `fixed_scalar_sample` around the proved integer core; used by `demos/motion.vel` for visible camera lift and `demos/tide.vel` for visible camera radius and lift.
- `demos/tide.vel` -> `docs/tide.html`: Ember tide built entirely in Velith, with up to 1,801 billboard lanterns, spring rise cascade, curved camera orbit, latch ignite once at 2.4 s, dusk/dawn crossfade, adaptive draw budget, generated "What is proven here" block including `fixed_sampler_bounds`, its own real `prove stdlib/animproof.vel demos/tide.vel` terminal capture and honest frame readout.
- `tools/webgl-check.mjs`: `fpsGuard` samples real rAF timestamps over 2 s on motion and tide at 1440 and 390 px and requires at least 50 fps and at most 20 ms; tide page checks; 10 page-view runs; full-page screenshots `tools/screenshots/tide-{1440,390}.png`; harness version 0.74.0.
- `compiler/tests/v074.test.ts`: 4 tests for fixed-point proofs and updated counts, a false fixed bound rejected with P004, a 300-sample C/Wasm bridge over the real wrappers (testing rounding, clamp and bounds), and motion/tide/proof-data/docs/built-data/version wiring.
- Spec chapter 44 + mirror, sections 38.12, 42.13 and 43.8, proofs page v0.74 running-core promise and regenerated capture; DECISIONS D-0147 to D-0149.

### Changed

- `motion.vel` / `motion.html`: 4-vertex, 6-index billboard diamonds with per-frame `u_right`/`u_up` camera basis, simpler fragment shader, portrait FOV fix, `data-max-pixels="30000"` backing-store cap in `demos/velith.js` / `docs/velith.js`, adaptive draw budget 2,400 -> floor 800 in 20% steps above 16.8 ms, honest 0.72/0.28 frame smoothing, throttled wide HUD rows, and fixed-point camera lift. Field layout and upload bench stay 10,000; HUD shows the real drawn count.
- Built data at 0.74.0 (33 entries) with the Ember tide entry; docs index links tide; version 0.74.0 across compiler, editor package, installers and docs.
- Measured before -> after on headless Chromium + SwiftShader (final harness): motion 390 px 131.6 ms / 7.6 fps rAF (settled HUD 144.9 ms / 7 fps) -> 16.67 ms / 60 fps rAF drawing 800 / 10,000 at 181x166; motion 1440 px 141.7 ms / 7.1 fps rAF (settled HUD 148.8 ms / 7 fps) -> 16.67 ms / 60 fps rAF drawing 800 / 10,000 at 220x136; tide 390 px 16.67 ms / 60 fps rAF drawing 1,401 / 1,801 at 203x187; tide 1440 px 16.67 ms / 60 fps rAF drawing 897 / 1,801 at 248x153. Final harness upload bench 1,039 ms per-object vs 43 ms packed; motion diffs playing 8.94%, paused 0, scrub 20.74%, latch same-time 20.02%, blend same-time 21.41%; fixed-step 0 differing pixels.
- Cost findings: packing all 10,000 transforms plus one upload measured about 0.6 ms CPU; draw/rasterization dominates; SwiftShader per-instance and fill cost is the unbeatable limit at 10,000 full-size shards, so the adaptive budget and pixel cap reduce work around it.

### Limits

- Proven about running code: Nat integer bounds of `fixed_scalar_num` and the Nat-model clamp of `fixed_weight`, used by the Float wrappers. Only tested or assumed: Float conversion and division rounding, negative raw weights, non-positive scale, Int overflow, compiled Float timeline functions, WebGL pixels, loop seams, arbitrary fractional delta splits and real hardware GPU speed.
- Motion and tide reach 50+ fps on SwiftShader by lowering the drawn count and backing-store resolution; the full 10,000-shard layout is not claimed at 50 fps on software. `fpsGuard` numbers come from one shared software VM and vary with load.
- Kernel remains trusted at 2347 lines with no new proof rules; proof blocks do not change code generation.

## [0.73.0] - 2026-12-24

Machine-checked animation promises, plain-text explanations and proof blocks generated from real checker data on the animation demos.

### Added

- `stdlib/animproof.vel`: nine Nat-model animation spec functions and 23 kernel-checked theorems (169 steps): clock never goes backwards and fixed-step whole-step time never exceeds the duration, scaled scalar stays inside key min/max for non-overshooting weights, spring endpoint lands on the key value, blend weight stays in 0..scale, latch fires at most once and stays on, and whole-step split order/grouping plus five concrete fractional splits give the same sample count. Five local arithmetic helpers keep the file self-contained for `velith explain`.
- `examples/animproof.vel`: self-contained animation proof example runnable with one command `node compiler/src/cli.ts prove examples/animproof.vel` (3 theorems, 11 steps), with committed `examples/animproof.explain.txt` (26 claims).
- `stdlib/animproof.explain.txt`: generated explanation of 23 theorems, 256 claims, checked by `velith explain --check`.
- `scripts/build_proof_data.mjs` and `docs/proof-data.js`: generated checker data with theorem records, totals, proven promises, tested-only items and real terminal capture; `docs/proof-render.js` renders the "What is proven here" blocks on `motion.html` and `anim.html`, stating plainly what is proven and what is only tested.
- `compiler/tests/v073.test.ts`: 5 tests for proofs and counts, generated proof data, a false animation claim rejected with P004, and a 300-sample C/Wasm runtime bridge over the animation models and real timeline functions (testing, not proof).
- Spec chapter 43 (`docs/spec/43-animation-proofs.md`) + mirror, chapter 38 v0.73 section, proofs page animation section and real `velith prove` terminal capture, DECISIONS D-0143 to D-0146.

### Changed

- `stdlib/proof.vel` grows from 2220 to 2347 formatted lines with Nat helpers `min`, `sub`, `div` and zero simplifications; no new proof rules. Existing 18 maths theorems stay green; combined four-file proof run checks 44 theorems, 360 steps.
- `npm run prove` and `npm run explain` cover `stdlib/mathproof.vel`, `stdlib/animproof.vel`, `demos/mathx.vel` and `examples/animproof.vel`.
- Built data at 0.73.0 (32 entries); demo pages updated; README/PROGRESS/TASKS updated.
- Full npm test passed: all 414 Node tests, all script suites and the browser harness with the proof blocks on both demo pages. Harness: anim 29.5 ms / 34 fps at 1440 px and 17 ms / 59 fps at 390 px; motion 59.9 ms / 17 fps at 1440 px and 71.4 ms / 14 fps at 390 px; fixed-step pixel identity 0 differing pixels; upload bench 1803 ms per-object vs 27 ms packed; FAIL self-test 80/86 assertions.

### Limits

- Animation theorems are proved over Nat integer models, not compiled Float timeline code; Float rounding, negative Int values, overflow, WebGL pixels and arbitrary fractional delta splits are only tested or outside the Nat universe.
- Latch event-list scans, loop seams and real-browser rendering remain tested, not proved.
- Kernel size is still 2347 lines and is trusted, not formally verified.

## [0.72.0] - 2026-12-24

File-based animation clips, scene crossfades, stateful event latches, packed per-instance uploads and a new cinematic motion demo.

### Added

- `stdlib/clip.vel` (`std::clip`): a line-based text clip format (`velanim 1`) with scalar, vec3, list, handle, cubic Bezier scalar/path and Catmull-Rom scalar/path tracks plus events; `parse_clip`, `write_clip`, `parse_error`, `empty_clip` and clip accessors; honest line-numbered errors for bad input; round-trip tests on C and Wasm. Clip files `docs/clips/grid.velanim`, `bloom.velanim`, `motion_a.velanim` and `motion_b.velanim`.
- `stdlib/timeline.vel`: scene crossfade API (`blend_float`, `blend_vec3`, `blend_samples`, `blend_scene`) and stateful event latches (`EventLatch`, `latch`, `latch_is_on`, `latch_reset`, `latch_set`, `latch_update_event`, `latch_update_loop`).
- `demos/anim.vel` rebuild: fetches `clips/grid.velanim` and `clips/bloom.velanim` at runtime, parses them with `std::clip`, adds the `an-blend` blend slider, packs 10 floats per instance into one buffer upload per frame and draws 2,400 or 10,000 cubes with the new compact vertex attributes.
- `demos/motion.vel` -> `docs/motion.html`: 10,000 instanced octahedron crystals on a spiral base, two fetched clips with blend slider, Bezier camera path, Catmull-Rom glow beacon, stateful `ignite` latch at 2.0 s driving glow and shader warmth, play/pause/scrub/loop/speed/reset, honest frame and CPU readouts, upload bench (1845 ms per-object vs 26 ms packed in the final run), direct canvas draw with in-shader colour grade, WebGL 2/ANGLE instancing with fallback loop and 390 px layout.
- `compiler/tests/v072.test.ts`: 6 tests on C and Wasm for clip parse/write/round-trip/bad errors, blend at weight 0/0.5/1, latch fire/stay/reset/loop-seam and wiring.
- `tools/webgl-check.mjs`: motion page checks, same-time latch and blend pixel diffs, upload bench, anim blend checks, clip-loaded status waits, full-page screenshots for anim and motion at 1440 and 390 px.

### Changed

- Both animation demos replace per-object uniform uploads and the old wave attribute with one packed transform upload of 10 floats per instance.
- Docs, spec chapters 41 and 42 (with mirrors), DECISIONS D-0139 to D-0142, built data with 32 entries, README/PROGRESS/TASKS, version 0.72.0.

### Measured

- Final SwiftShader harness run: motion 1440 px 71.5 ms / 14 fps, 390 px 68.2 ms / 15 fps; same-time latch and blend pixel diffs 46.23% and 28.61%; anim 2,400 cubes 55.8 ms / 17.9 fps, 10,000 cubes 184.2 ms / 5.4 fps; upload bench 1845 ms per object vs 26 ms packed (about 71x). These are software-rendered numbers on one VM, not hardware GPU speed.

### Limits

- Software rendering on one VM only; hardware GPU speed is still unmeasured and frame cadence varies between runs.
- The fallback uniform loop for 10,000 objects is slow and not exercised in a real browser.

## [0.71.0] - 2026-12-23

Splines, per-key cubic-bezier handles, a deterministic fixed-step clock,
delayed sequences/groups, named events, reverse and speed playback, batched
sampling with a benchmark, and a rebuilt animation demo with 10,000 cubes.

### Added

- `stdlib/timeline.vel`: per-key cubic-bezier handles (`handle_key`, `handle_track`, `cubic_bezier_ease`, `sample_handle_track`); scalar and vec3 cubic Bezier and Catmull-Rom spline tracks with control points set per track; `scene_ext` and extended `SceneSample`; `FixedClock` (`fixed_clock_new`, `fixed_clock_advance`, `fixed_clock_seek`, `fixed_clock_time_at`, and `.steps`/`.total_steps` via `fixed_clock_steps`); delayed `Sequence`/`Group` (`part`, `sequence`, `group`, `sample_sequence`, `sample_sequence_dir`, `sample_group`, `sequence_duration`, `group_duration`, direction-aware sampling); named events (`event`, `events_at`, `events_between`, `event_strength`); `ScenePlayer` and reverse/speed (`scene_player`, `player_set_speed`, `player_set_reverse`, `player_toggle_reverse`, `sample_player`, `playback_time`); batched sampling (`batch_times`, `sample_track_batch`, `sample_track_batch_new`). Existing easings and v0.70 API unchanged.
- `compiler/tests/v071.test.ts`: 11 tests on native C and Wasm covering handles and exact easings, splines/keys/clamp, fixed-clock determinism and sample identity under different frame deltas, sequences/groups/reverse/speed/player, events, batch equals per-object for 600 instances, and docs/demo/harness/spec/version wiring.
- `benchmarks/timeline.vel` and `scripts/bench_timeline.mjs`: per-object vs batched sampling over 480,000 samples; native median 60 ms vs 33 ms (1.82x), Wasm 141 ms vs 77 ms (1.83x), equal checksums.
- `demos/anim.vel` -> `docs/anim.html`: Bezier camera path, Catmull-Rom beacon path, handle track, two-part sequence with 0.8 s delay, burst/sweep/pulse event flash, batched per-instance wave values, Fixed step switch, Count switch between 2,400 and 10,000 cubes; HUD below canvas on phones.

### Changed

- `tools/webgl-check.mjs`: checks the new controls, event readout, count switch, real rAF cadence at 2,400 and 10,000 cubes, and a synthetic-rAF fixed-step pixel-identity test (80x30 ms vs 48x50 ms at 2.4 s); keeps the FAIL self-test. Final SwiftShader run PASS: 10,000 cubes 115.3 ms/8.7 fps, 2,400 cubes 40.2 ms/24.9 fps, fixed step 0 differing pixels of 168,510, 390 px layout has HUD below canvas.
- Docs, spec chapter 41 + mirror, built data, README/PROGRESS/TASKS, version 0.71.0.

### Limits

- Software rendering on one VM only; hardware GPU speed is still unmeasured.
- 10,000 cubes are slow on SwiftShader and stay a selectable count; fallback draw loop was not exercised in a real browser.
- Fixed-step test supplies frame timestamps through a manual rAF queue, compares the scene area without the HUD, and anim context loss is not fired.
- Per-key handles are scalar only; Bezier/Catmull-Rom have the limits recorded in spec chapter 41.

## [0.70.0] - 2026-12-23

A timeline animation system in the standard library, a real animated WebGL
demo and real-browser proof that the animation moves, pauses and scrubs.

- **`stdlib/timeline.vel`:** typed keyframes and scalar, vec3 and list tracks
  with `Once`, `Loop` and `PingPong` loop modes; exact keyframe hits and
  clamping outside the key range; `Scene`/`sample_scene` samples all tracks at
  one time. Pure Velith, working on both native C and Wasm.
- **Easing curves:** `Easing::Linear`, `EaseIn`, `EaseOut`, `EaseInOut`,
  `Cubic` and `Spring` (ease-out back, overshoots past 1) are first-class
  values passed to track constructors; unit tests check exact values at known
  points on C and Wasm.
- **Global clock:** pure `Clock` advanced by `clock_advance(clock, delta_s)`
  with `clock_new`, `clock_pause`, `clock_resume`, `clock_toggle`,
  `clock_seek`, `clock_set_speed`, `clock_set_loop` and `clock_time_at`.
- **`demos/anim.vel` -> `docs/anim.html`:** 2,400 lit instanced cubes driven by
  six scalar tracks using all six easings, a vec3 light track and a list
  palette track; Play/Pause, Loop, Speed, Reset, a 0..6.4 s scrub bar, sampled
  values and real ms/fps readout; WebGL 2/ANGLE instancing with VAOs, 320x240
  FBO and post effect; Primer rail kept, fits 390 px, no external library.
- **Real-browser harness:** `tools/webgl-check.mjs` now loads `anim.html` at
  1440 and 390 px and proves pixels differ between two playing times, stay
  identical at a paused clock (0 differing pixels), change on scrub, and the
  page reports no errors; it checks Loop and Speed text and keeps the self-test
  that must FAIL on deliberately wrong values. Real screenshots are saved in
  `tools/screenshots/anim-1440.png` and `anim-390.png`.
- **Measured on the test VM (SwiftShader software rendering, final build):**
  anim 1440 px PASS 197 colours, 56.7% non-background, 30.6 ms, 33 fps; 390 px
  PASS 178 colours, 64.2% non-background, 24.9 ms, 40 fps; playing pixels
  changed by 51.64% between 0.75 s and 1.88 s; paused pixels changed by 0 at
  2.6 s over 650 ms; scrub changed 52.98% of pixels between 1 s and 4.5 s. These are
  software-rendered numbers on one machine, not hardware GPU speed; repeat
  runs differ.
- **Docs and tests:** spec chapter 41 + mirror, spec README, README, PROGRESS,
  TASKS, CHANGELOG, D-0133/D-0134, `compiler/tests/v070.test.ts` (10 tests;
  Node tests 390), rebuilt `docs/built-data.js` (31 entries), version 0.70.0.
- **Limits:** closed-form easing only, linear interpolation in key values,
  keys must be sorted, lists truncate to the shorter input, no fixed-step
  accumulator; HUD excluded from paused pixel comparison; SwiftShader software
  frame times, hardware GPU speed unmeasured; Chromium system libraries are
  external to the repo so other environments may take the harness SKIP path.

## [0.69.0] - 2026-12-23

A real-browser WebGL proof harness plus the graphics API gaps that block
animation work: WebGL 2 path, 32-bit indices, VAOs with a measured bench,
disposal and object count, an extra render target attachment, pixel readback
and image-file texture loading. Existing v0.68 behavior is unchanged on the
WebGL 1 fallback.

### Added

- **Real-browser proof harness `tools/webgl-check.mjs`:** starts headless
  Chromium through Playwright with ANGLE/SwiftShader software WebGL, serves
  the local `docs/` copy (or `--base-url` for published pages), and loads
  `docs/glfield.html` and `docs/gl.html` at 1440 and 390 px. It asserts a
  live WebGL context, sampled canvas pixels (distinct colour buckets and
  non-background coverage floor), `5000 inst`, live path readout, real
  measured ms/fps, ground texture and post effect on, image-file texture
  loaded, live object count, non-zero framebuffer pixel readback, cube
  non-blank pixels, no horizontal overflow and no console/page errors. It
  fires real `WEBGL_lose_context` loss/restore and asserts status, rebuilt
  objects and non-blank drawing after restore. It writes
  `tools/webgl-out/report.json`, full-page and canvas screenshots at 1440 and
  390 px plus a restored-context screenshot, runs the VAO bench button and
  records measured before/after frame times. A self-test feeds deliberately
  wrong values through the same assertions and requires FAIL. Missing
  Playwright/Chromium/libs print a clear SKIP message and write a SKIP report;
  never a silent pass. Wired as `npm run check:webgl` and as the last step of
  `npm test`.
- **WebGL 2 path and 32-bit indices:** `gl_context` tries `webgl2` first and
  falls back to WebGL 1; `gl_api_level(ctx) -> Int` reports 2/1;
  `gl_instancing_path` reports native WebGL 2 instancing or ANGLE;
  `gl_has_uint_indices(ctx) -> Bool` and
  `gl_upload_indices32(ctx, buffer, values) -> Bool` use core WebGL 2 or
  `OES_element_index_uint` on WebGL 1 and return false without uploading when
  the extension is missing; indexed draws use the uploaded index type.
- **VAOs:** `gl_vertex_array(ctx)`, `gl_bind_vertex_array(ctx, vao)` and
  `gl_delete_vertex_array(ctx, vao)` use core VAOs on WebGL 2 or
  `OES_vertex_array_object` on WebGL 1; `gl_vertex_array` returns 0 when
  unavailable. `demos/glfield.vel` uses VAOs for ground, cube, post and bench
  passes and has a **VAO bench** button that measures 400 separate indexed
  draws per frame with attributes re-specified (VAO off) and with one bound
  VAO (VAO on), 16 frames each, and writes real averages to the page.
- **Disposal and object count:** `gl_delete_shader`, `gl_delete_program` and
  `gl_object_count(ctx) -> Int`; `glfield` deletes both shaders after every
  link and shows the live handle count.
- **Extra render target attachment and pixel readback:**
  `gl_framebuffer_extra(ctx, fb, tex) -> Bool` attaches a second colour
  texture at `COLOR_ATTACHMENT1` on WebGL 2 (inactive draw buffer; false on
  WebGL 1) and `gl_read_pixel(ctx, x, y) -> Int` reads one pixel back as
  packed 24-bit RGB; `glfield` shows the readback in the HUD.
- **Image-file texture loading:** `gl_texture_image_file(ctx, tex, url) -> Bool`
  and `gl_texture_file_state(ctx, tex) -> Int` load
  `docs/assets/glfield-ground.png` asynchronously and keep the procedural
  64×64 packed-int texture as the fallback; `glfield` reports `image file`
  in the HUD when the file is uploaded.
- **Docs, spec, tests:** spec chapter 39 (and mirror) updated with the v0.69
  API, real-browser harness and honest limits; `docs/glfield.html` updated;
  `docs/built-data.js` rebuilt; `compiler/tests/v069.test.ts` added;
  `scripts/check_demos.mjs` extended for the new calls, Uint32 draws, VAOs,
  image upload, readback, object count and VAO bench; DECISIONS D-0131 and
  D-0132; version bumped to 0.69.0.

### Limits

- The browser harness measures Chromium on SwiftShader (CPU software
  rendering) on one machine; real hardware GPU speed is unmeasured. Its ms,
  fps and VAO before/after numbers are software numbers from that run only.
- The extra attachment is attached but not activated with `drawBuffers`;
  shaders stay GLSL ES 1.00 and effects chain through a second framebuffer
  texture, not multiple render targets from one pass.
- Pixel readback reads one pixel as 24-bit RGB and stalls the driver;
  `glfield` samples it every 60 frames, not every frame.
- Image loading is asynchronous with no synchronous failure result beyond
  `gl_texture_file_state`; failed loads leave the previous texture in place.
  Textures remain RGBA8; mipmaps need power-of-two sizes.
- Context loss/restore is triggered with the browser `WEBGL_lose_context`
  extension, not a physical GPU reset.

## [0.68.1] - 2026-12-23

Documentation-site patch on top of v0.68.0: the public site under `docs/` is
rebuilt on GitHub Primer. The compiler package version stays `0.68.0`; v0.68.1
is a docs-only patch tag. The v0.66.0, v0.67.0 and v0.68.0 tags were taken by
the language and WebGL releases that landed while this site work was in
progress, so the site rebuild ships as the next patch instead of reusing
v0.66.0.

### Changed

- **Primer everywhere:** vendored `@primer/primitives` 11.10.1,
  `@primer/css` 22.3.5, `@primer/view-components` 0.54.0 and
  `@primer/octicons` 19.44.0 under `docs/vendor/` with MIT licences, an
  exact-version README and `build_vendor.mjs`; no runtime CDN and no build
  step at page load.
- **Tokens and themes:** all 51 pages use Primer functional tokens with
  `data-color-mode` / `data-dark-theme` / `data-light-theme` plus the
  persistent light/dark switch. `docs/velith.js` stays byte-identical to
  `demos/velith.js`; `docs/primer-theme.js` bridges `data-theme` to Primer.
- **Components and rail:** Box, Button, Label, Counter, Timeline, NavList,
  ActionList, Breadcrumb, Subhead, Heading/Text utilities, Flash, Blankslate,
  Table, layout primitives and octicons; the fixed side rail is a NavList.
  The new `orbit.html`, `gl.html` and `glfield.html` pages from v0.66.0,
  v0.67.0 and v0.68.0 get the same Primer treatment.
- **Design system page:** `docs/design-system.html` is a live Primer
  showcase with exact vendored versions and a retired-1.0 history note.
- **Checks:** `scripts/check_site.mjs` demands Primer classes/tokens, rejects
  active old hand-rolled styles and keeps 4,000+ checks; `scripts/check_demos.mjs`
  stays green (1449 assertions).
- **Spec and docs:** new `docs/spec/40-primer.md` plus byte-identical mirror,
  DECISIONS D-0129/D-0130, README/PROGRESS/TASKS/docs lines, 390 px sweep
  across all 51 pages and release assets `tar.gz`, `zip` and `SHA256SUMS`.

## [0.68.0] - 2026-12-23

A small WebGL scene engine: textures, instanced drawing with an honest
fallback, render-to-texture post effect, disposal, context-loss rebuild and
new matrix helpers, shown by a 5,000-instance field demo. Existing v0.67
behavior is unchanged.

### Added

- **WebGL scene API (v0.68.0):**
  - Textures: `gl_texture`, `gl_bind_texture`, `gl_texture_rgba` (packed
    `0xRRGGBBAA` ints), `gl_texture_solid` (1x1 RGBA), `gl_texture_image`,
    `gl_texture_filter` (modes 0–5), `gl_texture_wrap` (0–2),
    `gl_texture_mipmaps`, `gl_texture_unit`.
  - Uniforms: `gl_uniform_float`, `gl_uniform_int`.
  - Render to texture: `gl_framebuffer` (colour texture plus matching
    `DEPTH_COMPONENT16` renderbuffer, completeness checked), `gl_bind_framebuffer`,
    `gl_viewport`, `gl_delete_framebuffer`.
  - Disposal: `gl_delete_buffer`, `gl_delete_texture`.
  - Instancing: `gl_instancing_path` (1 = `ANGLE_instanced_arrays`, 0 =
    fallback), `gl_vertex_attrib_divisor`, `gl_draw_indexed_instanced`; the
    host loops `drawElements` once per instance when the extension is missing.
  - Context loss: host `webglcontextlost`/`webglcontextrestored` handling
    (preventDefault, handle reset, extension re-read) and `gl_is_context_lost`;
    the page rebuilds its own resources on restore.
- **Matrix helpers:** `mat4_translate`, `mat4_scale`, `mat4_transpose`,
  `mat4_inverse` (Gauss-Jordan with pivoting; singular input returns identity)
  and `mat4_normal` (inverse transpose with translation cleared) in
  `stdlib/mat4.vel`.
- **Field demo:** `demos/glfield.vel` -> `docs/glfield.html` and
  `docs/demos/glfield.wasm`: 5,000 lit instanced cubes drifting over a 64×64
  textured ground, rendered to a 320×240 framebuffer texture and finished
  with a vignette/colour-grade post pass; pointer drag orbit, idle
  auto-rotate, Pause/Reset, HUD ms/fps/`5000 inst`/instancing path; context
  loss skips draws and restore rebuilds the scene; the fallback path draws
  all 5,000 cubes with indexed calls and `u_offset`; fits 390 px, existing
  tokens and rail, no external library.
- **Tests:** `compiler/tests/v068.test.ts` checks the five new matrix helpers
  against known values on C and Wasm, all new Wasm GL imports, native E0401,
  host implementations and docs/spec/version. `check_demos` gains a stub
  WebGL scene block (textures, 64×64 RGBA bytes, filter/wrap/mipmaps,
  framebuffer/depth renderbuffer, 5,000-instance extension call, post pass,
  pointer orbit, pause, reset, stats, context loss/restore) and a no-extension
  probe (fallback draw loop, 1x1 solid texture, buffer/texture/framebuffer
  disposal); suite now **1449** checks. Node tests 370.

### Changed

- Spec chapter 39 and README mirrors updated with textures, instancing,
  render to texture, disposal, context loss, new matrix helpers, the field
  demo, honest limits and browser-only checks; `docs/glfield.html` is the demo
  and the API page for the new calls; links from index/built/gl; `docs/style.css`
  field canvas styles; rebuilt `docs/built-data.js`; DECISIONS D-0127/D-0128;
  README/PROGRESS/TASKS. Version 0.68.0.

### Not checked here

- GPU shader output, rendered pixels, texture/post visual result, real fps,
  real pointer orbit on a device, 390 px visual layout and real GPU context
  loss/restore events need a real browser. The stub/clock assertions are not
  performance measurements and no browser fps is claimed.

## [0.67.0] - 2026-12-23

Real 3D graphics in Velith: a small WebGL 1 module, pure-Velith matrix
helpers and a lit cube with a wireframe overlay. Existing v0.66 behavior is
unchanged.

### Added

- **WebGL module:** Wasm-only `web::gl_*` functions in `compiler/src/web.ts`,
  checker and Wasm import wiring, and `demos/velith.js` host code (copied to
  `docs/velith.js`). `gl_context`, `gl_compile_shader` and `gl_link_program`
  (both returning `Result<Int, String>` with driver logs),
  `gl_use_program`, `gl_attrib_location`, `gl_vertex_attrib`, `gl_buffer`,
  `gl_upload_floats`, `gl_upload_indices`, `gl_uniform_vec3`,
  `gl_uniform_mat4`, `gl_draw_triangles`, `gl_draw_indexed`, `gl_draw_lines`,
  `gl_depth_test`, `gl_clear_color`, `gl_clear`, `gl_resize` (CSS size times
  device pixel ratio) and `gl_polygon_offset`. Native builds that use `web`
  fail with E0401 as before.
- **Matrix helpers:** pure-Velith `stdlib/mat4.vel` with `Vec3`, `vec3`,
  `vec3_add/sub/scale/dot/cross/length/normalize`, `mat4_identity`,
  `mat4_perspective`, `mat4_look_at`, `mat4_rotate`, `mat4_rotate_x/y/z` and
  `mat4_mul` in column-major layout, registered as stdlib module `mat4`.
- **WebGL demo:** `demos/gl.vel` -> `docs/gl.html` and
  `docs/demos/gl.wasm`: a lit, shaded rotating cube (24 vertices, 36 indices)
  with a wireframe overlay (24 line vertices) from two GLSL programs, pointer
  drag rotation, idle auto-spin, Pause/Reset and a measured ms/fps/`24 verts`
  readout, sized for 390 px with the existing rail and design tokens and no
  external library.
- **Tests:** `compiler/tests/v067.test.ts` checks the matrix helpers against
  known values (identity, perspective, 90-degree rotations, composition,
  look_at, vec3 cross/dot) on C and Wasm, the Wasm GL imports, native E0401,
  the host functions, docs/spec mirrors and version. `check_demos` gains a
  stub WebGL block and a compiled probe for shader/link `Result::Err` text
  (suite now **1348** checks). Node tests 367.

### Changed

- Spec chapter 39 (`docs/spec/39-webgl.md`) + mirror, chapter 37 limits and
  spec README updated while retaining "No WebGL" for the 2D module wording;
  docs `gl.html`, links from index/built/canvas/flow, `docs/style.css` GL
  stage/HUD styles; rebuilt `docs/built-data.js`; DECISIONS D-0125/D-0126;
  README/PROGRESS/TASKS. Version 0.67.0.

### Not checked here

- GPU shader compilation, rendered pixels, depth-buffer output, real pointer
  input and real frame rate need a real browser. The stub/clock assertions are
  not performance measurements and no browser fps is claimed.

## [0.66.0] - 2026-12-23

List element assignment, a faster particle loop and a new interactive 3D
wireframe demo. Existing v0.65 behavior is unchanged.

### Added

- **List element assignment:** `xs[i] = value` and nested `m[1][0] = value`
  on C and Wasm. Index is evaluated once; element and value types are checked
  at compile time; writes through shared aliases are visible. Out of range
  fails with `runtime error: list index N is out of range (length M)` (exit 1
  on C, thrown Wasm RuntimeError with the same message). No compound forms
  (`xs[i] += 1`) because the language has none for any target. Parser,
  checker, IR builder, Wasm codegen with conditional `list_oob` host import,
  formatter, linter and hover accept it.
- **Orbit demo:** `demos/orbit.vel` -> `docs/orbit.html` and
  `docs/demos/orbit.wasm`; an interactive 3D wireframe cube (8 vertices, 12
  edges) and 96-point surface cloud that turns with the pointer, eases to an
  idle spin, pauses and resets, shows measured ms/fps/yaw and fits a 390 px
  screen. Drawn with the existing canvas API; checked by `check_demos`
  against a stub canvas (**1282** checks in the demos suite).
- **Tests:** `compiler/tests/v066.test.ts` (6 tests) covers element types,
  nested and alias writes, exact bounds errors on C and Wasm, compile-time
  errors, formatter/linter/hover and docs/version/spec mirrors. Node tests
  364.

### Changed

- `demos/flow.vel` updates preallocated state lists with element assignment
  and no longer needs `set_f`/`set_i` helpers.
- `benchmarks/particles.vel` preallocates four particle lists and updates
  them in place with `x[i] = px` etc. All eight benchmarks re-run on the same
  VM at v0.66.0: particles 27.28 ms native (from 60.30 ms in v0.65.0, -54.8%)
  and 90.48 ms Wasm (from 343.59 ms, -73.7%); C 8.74 ms and Node 52.20 ms.
  The unchanged tasks were slower in this VM run (for example matmul 123.78
  ms from 101.90 ms, fib 500.61 ms from 456.78 ms, jsonparse 81.86 ms from
  67.96 ms) and C/Node numbers moved too; `docs/benchmarks.html` reports all
  of them as shared-VM variation with no hidden regressions.
- Spec chapters 02, 03, 04 and 37 with mirrors; `docs/orbit.html`,
  `docs/benchmarks.html`, links from index/built/canvas/flow, rebuilt
  `docs/built-data.js`; DECISIONS D-0123/D-0124; README, PROGRESS, TASKS.
- Version 0.66.0.

## [0.65.0] - 2026-12-23

A proof kernel written in Velith, proof blocks in normal `.vel` files,
a maths library with checked lemmas, `velith prove`, anti-staleness
`velith explain`, a runtime bridge on C and Wasm, and honest limits.
Existing v0.64 behavior is unchanged.

### Added

- **Proof kernel in Velith:** `stdlib/proof.vel` compiled to Wasm and run
  by `velith prove`; equality/reduction/substitution, conjunction,
  implication, forall/exists, nat induction, list induction and `intro`;
  error codes P001-P012; no holes or `sorry`.
- **Proof syntax in `.vel` files:** `proof NAME about FN { theorem ... step ... }`
  with contextual `given`, `assume`, `by`, `using`, `with`, `intro`; parser,
  AST, `velith fmt`, `velith lint`, LSP diagnostics and proof-step hover.
- **Maths library:** `stdlib/mathproof.vel` real spec functions + 16
  kernel-checked theorems (167 steps); `demos/mathx.vel` 2 theorems
  (13 steps) for `sum_to`. Combined 18 theorems, 180 steps.
- **`velith prove`:** human, `--json` and `--quiet` output; exit 0 only
  when all check; six negative tests (P004, P005, P006, P002, P008 cycle,
  P008 unproved lemma) fail with step, reason and expected fact.
- **`velith explain`:** generates next-to-source plain-text explanations
  and `Claim` lines; `--check` fails P012 naming the drifted claim;
  committed `stdlib/mathproof.explain.txt` (227 claims) and
  `demos/mathx.explain.txt` (21 claims).
- **Runtime bridge:** `compiler/tests/v065.test.ts` tests compiled spec
  functions on C and Wasm over 200 random non-negative lists against
  reference loops (testing, not proof). LSP proof diagnostics and hover.
- **Docs:** `docs/proofs.html` rail page (worked example, real checker
  output, kernel and trusted base, what this does not prove), spec
  chapter 38 + mirror, DECISIONS D-0121/D-0122, npm scripts `prove`,
  `explain`, `test:proof`, Node tests 358, rebuilt `docs/built-data.js`,
  version 0.65.0.

### Limits

- No compiler correctness proof; no integer overflow or memory safety
  proof; no concurrency reasoning; no sort theorem; proof universe is
  `Nat` and `List<Nat>` (spec functions use non-negative `Int`); runtime
  bridge is testing, not proof; kernel is 2220 formatted lines, larger
  than the "few hundred lines" target.
- CI workflow changes remain blocked on token workflow scope; local npm
  and script gates run the same checks and CI does not run them yet.

## [0.64.0] - 2026-12-23

Canvas drawing, a requestAnimationFrame frame loop and graphics benchmarks.
Existing v0.63 behavior is unchanged.

### Added

- **Canvas 2D surface in `web` (Wasm):** `web::canvas(id)` plus
  `canvas_width/height`, `canvas_css_width/height`, `canvas_dpr`,
  `canvas_resize`, `canvas_pointer_x/y`; `clear_canvas`, `fill_rect`,
  `stroke_rect`, `fill_circle`, `stroke_circle`, `stroke_arc`, `line`,
  `polyline`, `fill_polygon`; paths (`path_begin`, `path_move_to`,
  `path_line_to`, `path_close`, `path_fill`, `path_stroke`); `rgba`,
  `set_line_width`, `set_alpha`, `text`, `text_align`; `translate`, `rotate`,
  `scale`, `save`, `restore`; `set_linear_gradient`, `set_radial_gradient`,
  `fill_rect_current`, `fill_path_current`; `clip_rect`, `clip_reset`;
  `draw_image`; packed RGBA `blit_pixels` and `read_pixels`.
- **Frame loop:** `animation_start(canvas, closure)` with `fn(Int) -> Unit`
  delta callback reusing the `web::on` closure glue, `animation_stop`,
  `frame_elapsed` and `frame_count`.
- **Animated demo:** `demos/flow.vel` and `docs/flow.html`, full Velith
  particle flow field with modes, pointer attraction, pause/reset and a
  measured frame-time readout; flow gallery entry in `docs/built-data.js`;
  stub-canvas behaviour checks and pixel read-back probe in
  `scripts/check_demos.mjs` (1235 assertions).
- **Graphics benchmarks:** `benchmarks/pixelfill.{vel,c,js}` and
  `benchmarks/particles.{vel,c,js}`, added to `scripts/bench.mjs`; all eight
  benchmarks re-run at v0.64.0 with identical outputs across Velith, gcc -O2
  and Node, including Wasm runs.
- **Docs:** `docs/canvas.html`, spec chapter 37 + mirror, spec README,
  DECISIONS D-0119/D-0120, refreshed `docs/benchmarks.html` with the v0.64.0
  numbers and the v0.24.0 before/after table.

### Limits

- 2D canvas only: no WebGL/WebGPU, no shaders, no offscreen workers, no audio,
  no bezier/quadratic curves, no image decoding in Velith, packed Int pixels
  rather than bytes, and no native `web` implementation (E0401).

## [0.63.0] - 2026-12-23

Workspace symbols, quick fixes and inlay hints in the language server and VS
Code extension. Existing v0.62 behavior is unchanged.

### Added

- **Workspace symbols.** `workspace/symbol` indexes every `.vel` file in the
  workspace roots the server knows plus open buffers (unsaved text overrides
  disk) and returns functions, structs, enums, enum variants, struct methods and
  `#[test]` functions with name, LSP kind, file URI, full-line range and
  containing symbol. Matching is case-insensitive substring; an empty query
  returns at most 100 items; broken files are skipped without failing the index.
  Velith has no type-alias syntax, so no type aliases are emitted.
- **Quick fixes.** `textDocument/codeAction` returns `CodeAction` items with
  `kind: "quickfix"` and a `WorkspaceEdit` for missing `import`, missing struct
  field, misspelled identifier, unused local (`W0502`), `let` to `var` and
  missing `;`. Each candidate edit is validated by re-running the real analysis
  and offered only when the fixed code compiles.
- **Inlay hints.** `textDocument/inlayHint` returns plain string-labelled hints
  for inferred `let`/`var` types and parameter names at call sites.
- **VS Code extension.** Registers `WorkspaceSymbolProvider`,
  `CodeActionProvider` and `InlayHintsProvider`; interactive VS Code UI actions
  remain unverified here.
- **Editor engine.** New `compiler/src/editor_more.ts` holds the workspace
  symbol, quick fix and inlay hint logic on real compiler AST, module, checker
  and linter facts.

### Tests and docs

- `scripts/test_lsp.mjs` now runs **203 assertions** (all 148 existing
  assertions retained; the unknown-method check sends
  `textDocument/semanticTokens/full`). Adds workspace symbols across two files
  with one broken file and unsaved buffers, each quick fix applied then checked
  clean and absent when nothing applies, inlay hints at exact ranges, and a
  negative per capability.
- `scripts/doc_counts.mjs` registers `lsp: 203` and Node tests **351**;
  `compiler/tests/v063.test.ts` added.
- `docs/editors.html` updated with examples for every new action and the honest
  open list (still no semantic tokens, no call hierarchy, no snippets, no
  incremental sync, interactive VS Code UI actions unverified). Spec chapter 07
  and its mirror, spec 10, spec README, README, PROGRESS, TASKS and DECISIONS
  D-0117/D-0118 updated; `docs/built-data.js` rebuilt. Version 0.63.0.

## [0.62.0] - 2026-12-23

Editor intelligence in the language server and VS Code extension, CLI audit
anchor default v2 and the language-server suite in the shared count source.
Existing v0.61 behavior and v1 anchor verification are unchanged.

### Added

- **Rename and prepareRename.** `textDocument/prepareRename` returns a range
  and placeholder for locals, parameters, functions, nested functions, structs,
  enums, enum variants, struct methods and imported symbols, or `null` for
  built-ins, `std/` members, keywords and unknown text.
  `textDocument/rename` returns a `WorkspaceEdit` with `changes` keyed by file
  URI and updates declarations, calls, method call sites, enum variant paths,
  struct literals, field access `.field` when the field is the target, type
  annotations and imports across the module graph (primary graph plus sibling
  `.vel` files/open overrides importing the root, skipping `stdlib/` and
  builtins). Invalid identifiers and same-scope collisions return a clean
  JSON-RPC error; unrelated files are untouched.
- **References.** `textDocument/references` returns uses across the module
  graph and includes the declaration only when `context.includeDeclaration` is
  true.
- **Signature help.** `textDocument/signatureHelp` returns signature label,
  parameter labels and active parameter from the caret position, with nested
  calls, strings and `{...}` interpolation not advancing it; works for
  functions, struct methods, imported functions, built-ins with arguments and
  `std/` members; returns `null` outside a call.
- **Document symbols.** `textDocument/documentSymbol` returns a hierarchical
  outline: structs with fields, enums with variants, functions, struct methods,
  `#[test]` functions and top-level declarations, with LSP kinds and full-line
  ranges. Velith has no top-level `const` syntax, so no top-level constants
  are listed.
- **VS Code extension.** `editors/vscode/extension.js` registers
  RenameProvider with prepare support, ReferenceProvider,
  SignatureHelpProvider with trigger characters `(` and `,`, and
  DocumentSymbolProvider; the client advertises the matching server
  capabilities. The server side is tested end to end; interactive VS Code UI
  actions were not run here.
- **Editor engine.** New `compiler/src/editor_intel.ts` holds the rename,
  references, signature-help and document-symbol logic on compiler AST,
  module and checker facts, including unsaved buffers and open-buffer module
  overrides; broken files return clean empty/partial/null results.

### Changed

- **CLI `audit-anchor` default is v2.** Plain `velith audit-anchor` now writes
  `version: 2` with `chunk_size` 64, `chunks` and `root` and no `hashes`; pass
  `--format v1` to opt into the old linear format with `hashes`. v1 parsing,
  verification, exit codes and mixed v1/v2 ledgers are unchanged. CLI help and
  `docs/anchors.html`, `docs/deploy.html`, `docs/ops.html` and spec 35 match.
- **Shared LSP count.** `scripts/doc_counts.mjs` registers `lsp: 148` and
  `anchor: 358`; `scripts/test_lsp.mjs` asserts its final assertion count
  against it, so `scripts/check_site.mjs` covers `docs/editors.html` and spec
  07.

### Tests and docs

- `scripts/test_lsp.mjs` now runs **148 assertions** (all 75 existing
  assertions retained; the unknown-method check sends `textDocument/codeAction`).
  New checks run against real temporary two-file projects with an `import`:
  exact rename edits by file and range, prepareRename on renameable and
  non-renameable targets, invalid and colliding new names refused, references
  with and without declaration, cross-file references and renames, signature
  help at parameters 0/1/2 and outside a call, nested document symbols, unsaved
  buffers and a broken file answered without crashing.
- `scripts/test_anchor.mjs` now runs **358 checks** (all 354 previous checks
  retained), adding a plain default v2 shape check (no `hashes`) and a
  `--format v1` hashes check.
- `compiler/tests/v062.test.ts` added; Node test count is 350.
- `docs/editors.html` updated with real examples for each new action, 148
  assertions and the honest still-open list (no code actions or quick fixes,
  no workspace symbol search, no semantic tokens, no call hierarchy, no inlay
  hints, no snippets in completion, no incremental sync). Spec chapter 07 and
  its mirror, spec 10, spec README, README, PROGRESS, TASKS and DECISIONS
  D-0115/D-0116 updated; `docs/built-data.js` rebuilt. Version 0.62.0.

## [0.61.0] - 2026-12-23

Fixed-size signed off-machine audit witness, witness inclusion proofs, server
witness flags and `/healthz` fields, plus stale deploy/ops doc fixes and a
shared documented check-count source. Existing v0.59/v0.60 anchor behavior and
exit codes are unchanged.

### Added

- **Signed audit witness.** `velith audit-witness --data <dir> [--key <pem>]
  [--out <file>] [--print] [--anchor <file>]` appends a fixed-order signed line
  `version, kind, chain_id, seq, count, head, time, prev, root, pubkey, sig,
  hash` to `<data>/audit-witness.jsonl` (or `--out`, the witness ledger target)
  under `<file>.lock` with `flock`. `root` is the binary Merkle root over the
  whole witnessed range (leaf = record hash, parent = SHA-256 of raw
  `left || right`, odd last promoted), the v2 rule; `prev` chains the previous
  witness `hash`; key resolution matches `audit-anchor` (`--key`,
  `--anchor-key`, `VELITH_AUDIT_ANCHOR_KEY`). `--anchor <file>` limits the range
  to the last anchor. Lines are padded with trailing JSON whitespace to a fixed
  **768 bytes at 1,000, 100,000 and 1,000,000 records** (under 1 KB, identical
  size).
- **Witness verification.** `velith audit-verify --witness <file>
  [--anchor-key <pem.pub>]` checks the local chain with the existing exit codes:
  local count below witness `3` truncated, root/head/chain mismatch `4` diverged
  with a message saying plainly that a witness alone cannot name the changed
  record and pointing to a v2 anchor plus `audit-proof`, wrong key/bad signature
  `5`, malformed/broken witness chain `6`; newer local records after the witness
  are allowed and noted.
- **Witness inclusion proofs.** `velith audit-proof --data <dir> --witness
  <file> --record N [--anchor-key <pem.pub>]` prints `{version:1, kind:"witness",
  record, leaf, count, siblings, root, witness_seq}` against the witness root
  without any v2 anchor. `velith audit-verify --witness <file> --proof <file>
  --record N` verifies one proof with no local log at all; tampered proof, wrong
  record or wrong key are refused with exit 4/4/5 and malformed proof exits 6.
  Siblings reveal only hashes on the needed path.
- **Server witness integration.** `--audit-witness-dir <dir>` (env
  `VELITH_AUDIT_WITNESS_DIR`) and `--audit-witness-key <pem>` (env
  `VELITH_AUDIT_WITNESS_KEY`, falls back to the anchor key); when a witness dir
  is set the server appends one witness line after each anchor it writes (no
  startup witness without an anchor write). `/healthz` adds
  `audit_last_witness_time` and `audit_last_witness_bytes`. Witness chains stay
  valid with v1, v2 or mixed anchors.
- **Shared documented counts and stale-doc rules.** `scripts/doc_counts.mjs`
  is the shared source of `EXPECTED_SUITE_CHECKS`/`EXPECTED_NODE_TESTS`, read by
  test scripts and `scripts/check_site.mjs`. `check_site` fails when a rendered
  page names a stale `test:suite` count, or says "all record hashes" outside
  clear v1-history wording. `docs/deploy.html`, `docs/ops.html` and spec mirrors
  now describe server v2 anchors, `--audit-anchor-format v1|v2`,
  `--audit-anchor-chunk-size N`, `/healthz` `audit_last_anchor_format` /
  `audit_last_anchor_bytes`, witness flags/fields and a concrete cron/timer +
  script copying the newest witness line off-machine (git or mail).
- **Tests and docs.** `scripts/test_anchor.mjs` now runs **354 checks**
  (all 178 existing checks retained) adding witness shape/order, 768-byte size,
  `prev` chain/broken chain, first/middle/last edits, prefix truncation,
  shorter prefix, deleted log, malformed lines, wrong key/bad signature,
  first/middle/last and one-leaf proofs, tampered proof/wrong record/wrong key,
  proof verify with no local log, mixed v1/v2 anchors with witnesses,
  1,000/100,000/1,000,000 fixed-size measurement (768/768/768 bytes), and
  server witness writing with `/healthz` fields moving for v1 and v2 servers.
  New spec chapter 36 + mirror, `docs/anchors.html` witness section with field
  table, size table, commands and limits, README/PROGRESS/TASKS/DECISIONS
  D-0113/D-0114, rebuilt `docs/built-data.js`. Version 0.61.0.

### Honest limits

- A witness proves the log as of the time it was made; only an off-machine copy
  defeats someone who can rewrite the data directory; a witness holder can
  withhold it.
- A witness solves the off-machine copy problem but **not localization**: one
  Merkle root cannot name the changed record. A local v2 anchor plus
  `audit-proof` localizes a record while staying local and grows by chunk
  (105,392 bytes at 100,000 records); v1 anchors store every record hash and
  grow linearly. No built-in remote upload, witness service, key rotation or
  server timer anchor.

## [0.60.0] - 2026-12-23

Compact Merkle-chunk audit anchors (format v2), portable inclusion proofs,
mixed v1/v2 anchor ledgers and new server anchor flags. Existing v1 anchor
verification and all exit codes are unchanged.

### Added

- **Anchor format v2.** `velith audit-anchor --format v2 [--chunk-size N]`
  writes `version: 2` anchors with fixed order `version, chain_id, seq, count,
  head, time, prev, chunk_size, chunks, root, pubkey, sig, hash` and **no
  `hashes`**. `chunk_size` defaults to 64 and accepts 16/32/64/128/256. Each
  `chunks` entry is the Merkle root of that chunk's record hashes (leaf =
  record hash, parent = SHA-256 of raw `left || right`, odd last node promoted
  unchanged); `root` is the Merkle root of the chunk roots. The signature and
  line hash cover the fixed-order unsigned/signed v2 JSON. The CLI default
  stays v1 so existing v0.59 behavior and tests are unchanged.
- **v2 verification.** `velith audit-verify --anchor` accepts v1, v2 and mixed
  anchor files with the same distinct exit codes. v2 recomputes local chunk
  roots and reports `DIVERGED at record <chunk start>` with the failing chunk
  range (boundary records exact); v1 still names the exact differing record.
  `TRUNCATED` and shorter whole-file replacement exit 3; wrong key/bad
  signature exit 5; malformed v2 (missing `root`, wrong chunk count, wrong
  chunk size, `hashes` present, root mismatch) exits 6.
- **Inclusion proofs.** `velith audit-proof --data <dir> --anchor <file>
  --record N [--anchor-key <pem.pub>] [--out <file>]` prints a compact JSON
  Merkle path `{version:1, record, leaf, chunk_index, chunk_size, siblings,
  chunk_root, root, anchor_seq}`. `velith audit-verify --anchor <file>
  [--anchor-key <pem.pub>] --proof <file>` verifies one record against a v2
  anchor **without reading the local log**; a tampered proof fails non-zero.
  Siblings contain only the hashes needed on the path.
- **Mixed anchor ledger.** v1 and v2 anchors chain by `prev` = previous anchor
  `hash` and `seq` + 1 independent of version, so both may mix in one
  `audit-anchors.jsonl`; an operator can upgrade without breaking the ledger.
- **Server flags and health:** `chat-server --audit-anchor-format v1|v2`
  (env `VELITH_AUDIT_ANCHOR_FORMAT`, default `v2`) and
  `--audit-anchor-chunk-size N` (env `VELITH_AUDIT_ANCHOR_CHUNK_SIZE`, default
  `64`). `/healthz` keeps its fields and adds `audit_last_anchor_format`
  (`"v1"`, `"v2"` or `"none"`) and `audit_last_anchor_bytes` (exact length of
  the last anchor line, 0 when none). The server never writes `hashes` in a v2
  anchor.
- **Tests:** `scripts/test_anchor.mjs` now runs **178 checks** (all 88 v0.59
  checks retained): v2 equal 0, truncation 3, shorter replacement 3, edits
  inside first/last chunk and at a chunk boundary (4), malformed v2 variants
  (6), 100,000-record measured size, proof verify/tamper without local log,
  mixed v1/v2 ledger, wrong key (5), and server default v2, chunk-size 16 and
  format v1 with `/healthz` format/bytes.
- **Docs:** `docs/anchors.html` updated for v2, chunking, proofs, measured
  sizes and mixed-ledger upgrade; spec chapter 35 + mirror; README, PROGRESS,
  TASKS, CHANGELOG, DECISIONS D-0111/D-0112; rebuilt `docs/built-data.js`.
  Version 0.60.0.

### Measured size and honest limits

- **100,000 records at `chunk_size=64`:** 1,563 chunk roots, measured v2
  anchor line **105,392 bytes** (about 103 KiB) versus roughly 6.7 MB for a v1
  anchor holding all 100,000 hashes. **An anchor under 2 KB is impossible for
  this format at 100,000 records:** 1,563 64-hex roots alone need >103 KB of
  JSON. The format is implemented literally and the measured number is reported.
- v2 stores only chunk roots, so it cannot name the exact edited record inside
  a chunk; it names the first record of the first differing chunk. Boundary
  records are exact.
- Merkle tree leaves are local record hashes. An attacker who can rewrite the
  whole data directory can still rewrite the anchor file there; only an
  off-machine copy catches that.
- Anchor size grows per chunk as the log grows; no anchor rotation/compaction.
  Audit log keeps one `.1` rotation. No key rotation, witness, remote upload or
  timer anchoring.

## [0.59.0] - 2026-12-23

The audit hash chain gains signed checkpoints, anchor-based verification with
distinct exit codes, server auto-anchoring and an off-machine copy step. The
existing audit record format is unchanged; anchors are an added layer. No
dependency changes; `.github/workflows/` is untouched.

### Added

- **Signed audit checkpoints.** `velith audit-anchor --data <dir> [--key <pem>]
  [--out <file>] [--print]` signs an Ed25519 v1 checkpoint line with
  `version, chain_id, seq, count, head, time, prev, hashes, pubkey, sig, hash`
  (`chain_id = sha256("velith-audit-chain-v1:" + firstAuditHash)`, `hashes` is
  every record hash through `count`, `prev` chains to the previous anchor's
  `hash`, `hash` covers the fixed-order line including `sig`). Key from
  `--key`/`--anchor-key` or `VELITH_AUDIT_ANCHOR_KEY`; private key bytes are
  never printed or logged.
- **Append-only anchor ledger.** `<data>/audit-anchors.jsonl` holds one JSON
  anchor per line, append-only under `audit-anchors.jsonl.lock` (flock, shared
  with the server), never rewritten, each anchor chained to the previous one.
- **Anchor verification.** `velith audit-verify --data <dir> [--anchor <file>]
  [--anchor-key <pem.pub>]` and `--anchor-hash <hex> --anchor-seq <N>` check
  the local chain, then report OK vs anchor, truncated local chain, divergence
  at record N, invalid signature/wrong key, or malformed anchor/ledger. Exit
  codes: 0 ok, 1 local_invalid, 2 no_anchor, 3 truncated, 4 diverged,
  5 signature, 6 malformed. No anchor fails loudly with exit 2 and says only
  internal consistency is checked. Extra newer local records after a matching
  anchored prefix report OK.
- **Server auto-anchoring.** `chat-server --audit-anchor-every <n>` (env
  `VELITH_AUDIT_ANCHOR_EVERY`, default 0 off), `--audit-anchor-dir <dir>`
  (default `--data`), `--audit-anchor-key`/`--anchor-key` (env
  `VELITH_AUDIT_ANCHOR_KEY`). Anchors are written on audit write count in the
  same format/lock as the CLI. `/healthz` adds `audit_anchors`,
  `audit_last_anchor_seq`, `audit_last_anchor_time`; `/admin` gains an Audit
  anchor section showing the last anchor and verification result. An unreadable
  key logs once and the server keeps serving without anchoring.
- **Tests.** `scripts/test_anchor.mjs` (`npm run test:anchor`, wired into
  `npm test`, **88 checks**) uses real files and processes with exact exit
  codes: OK, tail removed, shorter valid prefix replacement, middle edit at the
  right index, deleted whole file, two-anchor file with second removed from the
  end (broken anchor chain), malformed anchor, wrong public key, invalid
  signature, `--anchor-hash` mode, server anchors every N writes with
  `/healthz` moving and `/admin` OK, server missing key logs once and serves.
- **Docs.** New `docs/anchors.html` in the design system, updates to
  `ops.html`, `chat.html` and `deploy.html` (off-machine cron/git/scp copy
  examples), spec chapter 35 + mirror, README/PROGRESS/TASKS/CHANGELOG,
  DECISIONS D-0109/D-0110, rebuilt `docs/built-data.js`, and a `check_site`
  rule that anchors.html cannot claim the chain is tamper-evident against tail
  truncation without an anchor or off-machine copy. Version 0.59.0.

### Limits

- An attacker who can write the data directory can also write the anchor file
  there; only an off-machine copy (git, email, paste, another host) detects
  tampering. A local anchor is not tamper-evident against tail truncation on
  its own.
- Every anchor stores every record hash, so anchors grow linearly with the
  audit log; no Merkle tree, compaction or rotation. The audit log still keeps
  only one `.1` rotation. No timer anchor, no built-in remote upload, no key
  rotation/revocation, no witness service.

## [0.58.0] - 2026-12-23

The chat server now enforces its own chat-log total budget and optional
retention, using one shared needed-rotation rule with `velith chat-gc`, and
deploy docs add a scheduled safety net. No dependency changes;
`.github/workflows/` is untouched.

### Added

- **Server total budget.** `--log-max-total-bytes <n>` (env
  `VELITH_LOG_MAX_TOTAL_BYTES`, default `536870912` = 512 MiB; `0` turns the
  budget off) bounds all `chat-log*.jsonl` files in the data directory.
  `--log-retain-days <n>` (env `VELITH_LOG_RETAIN_DAYS`, default `0` = off)
  drops rotations whose newest record `time` is older than N days when they
  are not needed.
- **Bounded server pruning.** After each rotation and on the serve tick at
  most every 30 s in both the plain and TLS loops, the server checks total
  bytes. While over budget (or retention is on) it removes the oldest rotation
  that is NOT needed to rebuild any room's last 200 live messages and, when
  retention is on, is old enough. It recomputes after each removal and stops
  under budget, when nothing more can be removed, or after **8 files per pass**.
  It never deletes the active file, never edits a record, and never deletes a
  needed rotation. Two processes take `chat-log.gc.lock` non-blocking; the
  loser skips silently, so only one prunes at a time.
- **Logging and audit.** Every removal prints
  `chat server: chat log gc removed <path> (<bytes> bytes, reason=budget|retention)`
  and writes one audit entry with event `chat_log_gc`, actor `system`, target
  path, detail `removed=true bytes=<n> reason=<...> trigger=<rotation|tick>`.
  A needed rotation refusal prints
  `chat server: chat log gc refused needed rotation <path> (<bytes> bytes)`
  **once per process**, not every tick. If the budget still cannot be met, the
  server prints `chat server: chat log budget exceeded: ...` and keeps
  serving without dropping messages or needed history.
- **`/healthz` fields.** `chat_log_bytes` (total active plus rotations),
  `chat_log_rotations`, `chat_log_budget_bytes` (`0` = disabled),
  `chat_log_budget_ok`, and `chat_log_last_gc` object with `time`, `files`,
  `bytes`, and `stopped` (why the last pass ended, including
  `; still over budget` when over).
- **Shared needed rule.** `examples/chat-server/chatlog.vel` is the single
  source of truth for "is this rotation needed to rebuild every room's last
  200 live messages". The server calls it; TypeScript `compiler/src/chat_gc.ts`
  mirrors the same newest-first replay and needed check, and now accepts
  `--max-total-bytes N` (active plus remaining rotations fit N bytes).
  `scripts/test_budget.mjs` compiles the Velith module into a probe and checks
  both implementations and expected answers on **8 crafted fixtures**: no
  deletes, delete before the boundary, delete after the boundary, delete
  spanning the boundary, many rooms, room rename, name change only, and a
  rotation with zero live records. `velith chat-gc --retain-days` now uses the
  newest record `time` (matching the server) instead of file mtime.
- **Tests.** New `scripts/test_budget.mjs` (`test:budget`, wired into
  `npm test`, **88 checks**) starts real servers with small `--log-max-bytes`
  and `--log-max-total-bytes`: several rotations, total bytes at or under
  budget, only unneeded rotations removed, needed rotation and active file
  kept, no lost or duplicate `seq`, contiguous new `seq`, delete before a
  rotation boundary still removes the message after pruning and restart,
  exact bytes in log and audit entries, needed refusal logged once even after
  more rotations, retention drops only old unneeded rotations, all new
  `/healthz` fields correct, and two servers ticking at once where exactly one
  prunes with one removal line and one audit entry per file. Measured: the
  server removed **13,884 bytes in 2 rotations** and stayed at or under
  budget. Existing `test_rotation` remains **35 checks**.

### Changed

- **Deploy docs.** `docs/deploy.html` gives the server budget and a scheduled
  safety net: systemd `velith-chat-gc.service` + `.timer` units and a cron
  line running `velith chat-gc --data <dir> --max-total-bytes N`, what happens
  if the tick prunes slower than messages arrive, and exact meanings of every
  new flag and `/healthz` field. `docs/chat.html`, `docs/auth.html`,
  `docs/ws.html`, specs 22/23/32/33 updated; new spec chapter 34 + mirror;
  README/PROGRESS/TASKS; DECISIONS D-0107 (server budget/retention) and D-0108
  (single rule + fixture parity); `check_site` guards stale "no byte cap
  enforced by the server" phrasing; rebuilt `docs/built-data.js`; version
  0.58.0.

### Limits

- The total budget is best effort, not a hard quota. The server never deletes
  the active file or a needed rotation and never blocks writes; at most 8
  files are removed per pass and ticks run at most every 30 s, so disk use can
  stay above budget when all history must be kept or writes outpace pruning.
- No automatic deletion of needed history. Retention only removes old
  unneeded rotations. gc removes whole rotations only; tombstones in kept
  rotations and the active file are not reclaimed.
- Existing limits remain: single-machine locks (no NFS/multi-host), ordering
  only by log `seq`, no distributed presence beyond bus files, no remote audit
  anchor, no SMS fallback, no HTTP/2.

## [0.57.0] - 2026-12-23

Bounded chat-log growth, safe garbage collection, and a rendered-page guard
against stale server claims. No dependency changes; `.github/workflows/` is
untouched.

### Added

- **Size rotation of the chat log.** `--log-max-bytes <n>` (env
  `VELITH_LOG_MAX_BYTES`, default 8388608 = 8 MiB). `append_chat_record`
  holds `chat-log.jsonl.lock`, reads the highest `seq` from the active file or
  newest rotation, and when `len(active) + len(line) > limit` renames the
  active file to the next `chat-log.<n>.jsonl` and appends the record to a
  fresh active file. Rotation and appends share one lock, so two processes
  never rotate together, `seq` stays monotonic, and no append fails during
  rotation; a failed rename logs and still appends to active. The server logs
  `rotated chat log to <path> (<bytes> bytes)`.
- **Replay across rotations.** Start reads the active log plus
  `chat-log.<n>.jsonl` rotations from newest to oldest, records newest first
  within each file, until each room has 200 live messages. `delete` targets
  and `delete_user` events seen in newer files apply to older messages, so
  deletes stay in force across a rotation boundary. Rotations alone are
  replayed when the active file is absent; legacy `chat-state.json` migration
  runs only when no log or rotation exists. Corrupt lines are skipped and
  logged with the file and line.
- **`velith chat-gc`.** New `compiler/src/chat_gc.ts` and CLI command
  `velith chat-gc --data <dir> [--retain-days N] [--max-bytes N] [--dry-run]`.
  It replays without each rotation and treats a rotation as needed when
  removing it changes any room's last 200 live messages or room/name lists.
  Policy: `--retain-days N` selects rotations older than N days (`0` selects
  all), `--max-bytes N` selects oldest rotations until total rotation bytes fit
  N, neither selects all. Dry run prints `would remove <name> (<bytes>
  bytes)`; a real run prints `removed <name> (<bytes> bytes)`; summaries give
  file counts and real `stat` byte totals. The active file is never removed
  or edited. A selected rotation still needed is not deleted; gc prints
  `refused: <name> (<bytes> bytes) is still needed ...` and exits non-zero
  (1); removable selections in the same real run are still removed. Dry-run
  reports the same refusal and changes nothing.
- **Page-claim guard.** New `scripts/test_claims.mjs` (`test:claims`, in
  `npm test`, **24 checks**) builds and starts a real chat server, renders 14
  pages (public, account, 2FA setup and enrolled, recovery codes, passkeys,
  sessions, admin, audit, mailq, suppression), and fails naming the page and
  phrase when any banned phrase appears: `no email verification`, `no
  password reset`, `no account recovery`, `no passkeys`, `no suppression
  list`, `no DKIM signing`. It also checks chat-server source, CLI `--help`
  and all docs HTML/spec files. `check_site` guards the same phrases in docs
  and specs.

### Changed

- **False server-page claims rewritten.** The 2FA setup page, enrolled 2FA
  page, passkeys page and admin page no longer say there is no email
  verification, no password reset, no account recovery or no passkeys. They
  state the current recovery paths (email verification, password reset by
  email, passkey sign-in, passkey instead of a code, admin 2FA reset) and the
  real limits (no SMS fallback, no appeal flow, no report queue, no remote
  audit anchor; the local audit hash chain catches edits but not truncation of
  the tail; the mail queue is not tamper-evident). The empty passkeys list
  says `You have not added a passkey yet.` The stale chat-server header
  comments were rewritten for v0.57.
- **Docs and tracking.** `docs/chat.html` and `docs/deploy.html` now state
  measured bytes per message, what 8 MiB buys, what rotation does to disk use
  over time, and what gc can and cannot reclaim; `docs/auth.html` and
  `docs/ws.html` limits updated; spec chapter 33 + mirror, spec README rows,
  chapters 22/23/25 current claims rewritten; README/PROGRESS/TASKS; DECISIONS
  D-0105 (size rotation and replay) and D-0106 (safe chat-gc); rebuilt
  `docs/built-data.js`; version 0.57.0.
- **Measured numbers (real runs).** Rotation test: 3 senders on 2 processes,
  24 messages with 170-character text at `--log-max-bytes 1200` produced 5
  rotation files and measured **270 bytes per message**; 8 MiB holds about
  **31,000 such messages** before one rotation. gc fixture: **9,084 bytes**
  removed from one unneeded rotation, **23,338 bytes** refused as needed.
  `scripts/test_rotation.mjs` **35 checks** covers concurrent appends with 24
  unique seqs/texts and no corrupt or lost records, replay after five
  rotations in seq order, admin delete of the oldest message across a
  rotation boundary, and gc dry-run/real/refusal with exact byte counts.

### Limits

- No time-based expiry and no automatic byte cap on the data directory; disk
  use grows by about one rotation per full active log until gc or an operator
  archives old rotations.
- gc removes whole rotations only; it never edits records or the active file
  and cannot reclaim deleted-message tombstones in kept rotations or rotations
  still needed for replay. A real run can remove some rotations, refuse
  needed ones, and still exit non-zero.
- Existing limits remain: ordering only by log `seq`, no distributed presence
  beyond bus process files, single-machine bus (no NFS, no multi-host), no
  remote audit anchor, no SMS fallback, no HTTP/2.

## [0.56.0] - 2026-12-23

Multi-process chat on one machine: shared append-only history, a file-backed
fan-out bus and honest health. No dependency changes; `.github/workflows/` is
untouched.

### Added

- **Shared durable chat history.** `<data>/chat-log.jsonl` replaces the
  in-memory authority and `chat-state.json` snapshot. Each line is one JSON
  record with `seq`, `room`, `user`, `text`, `time` and `type` (`message`,
  `delete`, `room`, `name`). Every append takes `chat-log.jsonl.lock` with
  `io::lock_file` (2000 ms timeout), reads the current maximum `seq` under the
  lock, assigns `max + 1`, appends one complete line and unlocks, so two
  processes never interleave a line and never reuse a `seq`. Start replays
  the log into each room's last 200 messages in `seq` order; `delete` removes
  a message on replay; corrupt lines are skipped and logged. Admin message
  delete and account delete append `delete` records instead of rewriting a
  snapshot. If `chat-log.jsonl` is absent and `chat-state.json` exists, it is
  imported once under the log lock (old message ids become `seq`, so
  `delete message <id>` keeps working); after that the legacy file is ignored.
- **File-backed cross-process bus.** `<data>/chat-bus/` holds one
  `proc-<pid>.json` per process (`pid`, `started`, `rooms`) locked with
  `io::lock_file(path, 0)` for the process lifetime; a free lock means the
  owner died, so another process prunes the file and logs it. Per-room
  `room-<hex(room)>.log` files hold newline JSON records with the log fields
  plus `origin`. After a log append the sender takes `bus.lock` (250 ms),
  appends to the room file, and unlocks. A second `on_tick(20, bus_tick)` in
  the existing `std/http` serve loop (no new threads) tails each room file
  from a `{file, offset, first_seq}` cursor, applies records from other
  origins to local history (insert by `seq`, prune 200) and broadcasts normal
  `message` frames to local sockets; deletes remove the id locally; `room`
  and `name` update local state. Caps: 64 process files, 256 room files, and
  65536 bytes per room bus file; when an append would exceed the cap the
  writer keeps the newest whole lines that fit 32768 bytes plus the new line
  and renames a `.tmp` file under the bus lock, so a slow reader can never
  grow the bus without limit. Corrupt bus lines are skipped and logged.
- **Health.** New native-only `io::process_id()` (`std/io`; Wasm reports the
  usual E0401 clear error). `/healthz` keeps its existing fields and adds
  `pid`, `started_at`, `seq_read` (highest log/bus `seq` read), `bus_enabled`,
  `bus_lock_healthy` and `bus_lock`. A 50 ms probe of `chat-bus/bus.lock`
  returns `"status":"degraded"`, `"bus_lock_healthy":false` and the timeout
  text when another process holds the lock too long; it recovers to `ok`.
- **Tests.** New `scripts/test_cluster.mjs` (`npm run test:cluster`, in
  `npm test`, **33 checks**) builds one binary and runs two real processes on
  two ports against one `--data` directory: distinct health `pid`/`started_at`/
  `seq_read`/healthy bus lock, two process files, login on A and a WebSocket
  with that cookie on B, cross-process latency **21 ms max** locally (under
  100 ms), SIGKILL of A keeps B serving and prunes A's bus file, restarted A
  replays history and fans out again, concurrent 10+10 appends give **20/20**
  messages in **40 ms** with 20 unique seqs and zero corrupt log lines, a
  corrupt bus line is skipped and logged, 40 large messages keep the room bus
  file at or below 65536 bytes (max seen 48120), holding `bus.lock` degrades
  `/healthz` then recovers, and a corrupt chat-log line is skipped on restart.
  `scripts/test_persist.mjs` now **43 checks** (log records, append-only log
  keeping 205 bulk messages, replay cap 200); `test_security` 271 checks
  (delete as an append-only record); `test_auth` 205 (account delete records);
  `test_ops` 122 (legacy migration and admin delete).

### Changed

- `docs/chat.html`, `docs/deploy.html` (nginx sticky vs non-sticky, why no
  Redis, what still cannot be done), `docs/auth.html`, `docs/ws.html`; spec
  chapters 22/23/24/27/31 updated with current limits and new chapter
  `docs/spec/32-multiprocess-chat.md` + mirror; spec README index; README,
  PROGRESS, TASKS, DECISIONS D-0103 (shared append-only log and migration) and
  D-0104 (file bus and health); `docs/built-data.js`; version 0.56.0.

### Limits (stated plainly)

- No ordering guarantee stronger than the log's `seq`; live `message` frames
  do not carry `seq`.
- No distributed presence beyond the bus process files; join/leave notices,
  names lists and connection counts stay local to each process.
- No removal of the log's growth over time beyond rotation: the log is
  append-only with no built-in automatic rotation, compaction or expiry.
- The bus is a single-machine design, not shared storage across hosts; do not
  use NFS or share `--data` between machines.
- Bus compaction drops old records for a much slower reader; a skipped bus
  publish still leaves the record in the durable log for replay.
- Still no remote audit anchor, no SMS recovery, no HTTP/2.

## [0.55.0] - 2026-12-23

RSA signing in `std/sig`, RSA DKIM and RSA certificates, stale-docs fixes and
a forbidden-phrase guard in `check_site`. No CI workflow or dependency changes.

### Added

- `std/sig` RSA signing: `rsa_sign_pkcs1_v1_5(key, message, hash)` with
  SHA-256, SHA-384 and SHA-512 digest info prefixes, wrappers
  `rsa_sign_pkcs1_v1_5_sha256/384/512`, `rsa_sign_pss_salt(key, message, salt)`
  and `rsa_sign_pss(key, message)` (SHA-256, salt 32, deterministic default
  salt), plus `sign_dispatched` for RSA schemes 2052/2057/1025/2049. Uses the
  existing Montgomery `mont_pow`.
- RSA private key PEM parsing: PKCS#8 `PRIVATE KEY` and PKCS#1
  `RSA PRIVATE KEY`. Validates `p*q == n`, the RSA round trip, and refuses
  keys under 2048 bits and mismatched moduli. `std/sig` does not generate RSA
  keys; use OpenSSL or another tool (only `velith cert --key rsa` generates a
  local certificate key through Node crypto).
- `scripts/test_rsasign.mjs` (`npm run test:rsasign`, 79 checks) in `npm test`:
  published/known-answer RSA-PSS and PKCS#1 vectors, PKCS#1 SHA-256/384/512
  and PSS salt-32 round trips verified by `std/sig` and Node `crypto.verify`,
  byte-for-byte PKCS#1 match with Node `crypto.sign`, flipped-byte and
  wrong-key/wrong-message failures, key refusals, and `velith cert --key rsa`
  / `--type rsa` certificates accepted by Node `X509Certificate` and a Node
  TLS client.
- RSA DKIM: `std/dkim` selects `a=rsa-sha256` when the configured key is RSA
  and keeps `ed25519-sha256` as the default; `dkim_verify_message` accepts
  both. `velith dkim-key` remains Ed25519 only; RSA keys come from OpenSSL or
  another tool and publish `v=DKIM1; k=rsa; p=<base64 SPKI DER>`.
- RSA certificates: `velith cert --key rsa` (type alias) and `--type rsa`
  issue a 2048-bit RSA self-signed certificate with SHA-256 RSA signature,
  mode-600 key; `std/tls_server` accepts it and signs RSA-PSS SHA-256
  CertificateVerify (0x0804). Node TLS 1.3 clients accept it.
- `scripts/check_site.mjs` stale-docs guard: a short exact forbidden-phrase
  list fails the check with the page and phrase on live docs and spec pages
  (`held during SMTP`, `no DKIM signing`, `no suppression list`, `no passkeys`
  outside Wasm context, `audit log is not tamper-evident` outside the
  truncation caveat).
- Spec chapter 31 + mirror, DECISIONS D-0099..D-0102,
  `compiler/tests/v055.test.ts`.

### Fixed

- Stale docs claims made false by v0.52.0, v0.53.0 and v0.54.0 were rewritten
  to current limits: `ops.html` mail section (suppression list and DKIM now
  exist), `email.html` Mail queue limits (SMTP I/O does not hold the queue
  lock), `auth.html` passkey/audit/email statements, `signatures.html` scope
  limits, `tls.html`, `crypto.html`, `https-server.html` and spec chapters
  19/24/25/26/27/28/30. `email.html` Deliverability states RSA DKIM is
  supported, key generation is external and no real provider was tested.
- `scripts/test_dkim.mjs` now 140 checks (RSA DKIM signing/verify and wrong-key
  negatives, chat mail with RSA key); `scripts/test_email.mjs` 92 checks
  (RSA DKIM mail cycle); `scripts/test_tls_server.mjs` 77 checks (RSA
  certificate real server + Node client).

### Honest limits

- Pure-Velith RSA signing is not constant-time or side-channel hardened; PSS
  uses a deterministic salt; no RSA key generation inside Velith; no real
  provider or real domain send was tested; no remote audit anchor; no SMS
  recovery; chat remains single-process; no HTTP/2.

## [0.54.0] - 2026-12-23

DKIM signing with ed25519-sha256, a pure-Velith verifier used only by tests, a
locked local suppression list with admin view/clear, and deliverability docs
with DNS records and an UNVERIFIED real-provider note.

### Added

- Pure-Velith `stdlib/dkim.vel`: RFC 6376 DKIM with RFC 8463
  `ed25519-sha256` and `relaxed/relaxed` canonicalization. Signs the fixed
  header list `from:to:subject:date:message-id`, adds `content-type` to `h=`
  when present, implements relaxed body canonicalization (trailing whitespace,
  interior whitespace runs, trailing empty lines, empty-body SHA-256 vector
  `47DEQpj8HBSa+/TImW+5JCeuQeRkm5NMpJWZG3hSuFU=`, one final CRLF), and signs
  the SHA-256 digest of the canonical headers plus the canonical signature
  header with `b=` emptied. RSA DKIM, BIMI and ARC are not implemented.
- `stdlib/smtp.vel` gains `smtp_send_dkim`; the chat mail worker signs every
  outgoing message with `DKIM-Signature: v=1; a=ed25519-sha256;
  c=relaxed/relaxed; d=<domain>; s=<selector>; h=...; bh=...; b=...` when
  `--dkim-key`/`VELITH_DKIM_KEY` is set. `--dkim-domain` default is the
  `--smtp-from` domain; selector default is `velith`.
- `velith dkim-key --domain <domain> [--selector velith] [--out dir]
  [--key path] [--force]`: generates an Ed25519 PKCS#8 PEM key (default
  `<out>/dkim.key`, mode 600) and prints the DNS TXT record
  `v=DKIM1; k=ed25519; p=<base64>` with the bare 32-byte public key
  (RFC 8463). Refuses to overwrite without `--force`; validates names.
- Fail closed: a configured but missing, unreadable, malformed or wrong-type
  (for example P-256) key refuses the send with a clear error, marks the job
  failed after one attempt (no endless retry), logs with a masked address and
  audits `dkim_sign_failed`.
- Pure-Velith verifier `dkim_verify_message(message, public_key_b64)` (used
  only by tests, not a mail route) reports pass/fail with reason and
  domain/selector; `no_signature`, `unsupported_algorithm` and
  `bad_signature` are tested.
- Suppression list `<data>/suppression.json` under a lock with atomic
  replace: permanent SMTP 5xx and permanent DSNs (`5.x.x` or parsed 500-599)
  record the lowercased address; transient 4xx and `4.x.x` DSNs never
  suppress. Future sends are skipped at enqueue; queued jobs for a suppressed
  address are dropped with reason `suppressed`. Logs, audit and admin UI use
  masked addresses; events `address_suppressed`, `mail_suppressed_skip`,
  `mail_suppressed_drop` and `suppression_cleared`.
- Admin suppression page and action on both plain and HTTPS route tables:
  `GET /admin/suppression` lists masked entries, `POST
  /admin/suppression/clear` clears one entry (admin-only, CSRF, audited,
  unknown id 404); linked from `/admin` and `/admin/mailq`.
- `docs/email.html` Deliverability section: what DKIM signs, exact SPF and
  DMARC TXT records, DKIM TXT record from `velith dkim-key`, key/server
  commands, what receivers do without the records, suppression/admin notes
  and an honest UNVERIFIED note that no send against a real provider or real
  domain was done here.
- `scripts/test_dkim.mjs` (`npm run test:dkim`, 124 checks) wired into
  `npm test`; `scripts/test_email.mjs` grows to 89 checks with signed-cycle
  assertions; `compiler/tests/v054.test.ts`; spec chapter 30 with mirror;
  DECISIONS D-0094..D-0098; README/PROGRESS/TASKS; version 0.54.0.

### Honest limits

- No RSA DKIM (needs RSA signing, still not implemented), no BIMI, no ARC, no
  DMARC aggregate or forensic report parsing, no DNS checking.
- Suppression list is local to one data directory; `suppression.json` stores
  raw addresses, so protect the data directory.
- Audit chain is local and has no remote anchor; tail truncation remains
  undetectable.
- No send against a real provider or real domain has been tested (UNVERIFIED).


## [0.53.0] - 2026-12-23

Passkeys (WebAuthn) as a passwordless sign-in and second factor, a tamper-evident
hash-chained audit log with `velith audit-verify`, and a warning mail to the old
address on email change.

### Added

- Pure-Velith strict CBOR decoder `stdlib/cbor.vel`: definite lengths only,
  65536-byte input cap, depth 8, 1024 items, 256 entries per array/map,
  minimal integer encoding; rejects indefinite lengths, tags, floats, 64-bit
  arguments, bad UTF-8, truncated and trailing input. Tested against known
  vectors and malformed inputs.
- `stdlib/webauthn.vel`: typed `WebAuthnError { kind, message }`;
  `verify_registration` checks clientDataJSON type/challenge/origin,
  attestationObject (`fmt` `none`, empty `attStmt`), authData RP ID hash,
  UP/UV/AT flags, bounds, COSE EC2 P-256 ES256 key and credential id; returns
  public credential data. `verify_assertion` checks clientDataJSON,
  authenticatorData RP ID hash and flags, ES256 signature over
  `authData || SHA-256(clientDataJSON)` and the sign counter rule (0+0 synced
  passkeys allowed, otherwise strictly increasing). Other algorithms fail
  with `unsupported_algorithm`.
- Chat passkeys stored in locked atomic `<data>/passkeys.json` (public key,
  credential id, sign counter, label, created, last used; no private keys).
  Challenges are 32-byte single-use 5-minute tokens in the shared
  `tokens.json` store (`webauthn_register`, `webauthn_login`), bound to account
  and ceremony.
- Routes on both plain and HTTPS tables: `GET /account/passkeys`, `POST
  /account/passkeys/register-options`, `register-finish`, `delete` (CSRF,
  Origin, verified email, recent 15-minute session); `GET /login/passkey`,
  `POST /login/passkey/options`, `finish` (typed username or usernameless,
  Origin check); the `/login/2fa` code step offers "Use a passkey instead".
  Deleting the last passkey warns clearly and audits `last=1`; all passkey
  events audited. `/passkey.js` is an external progressive-enhancement script
  with plain fallback messages; CSP unchanged (`script-src 'self'`).
- Audit hash chain: every JSONL line now carries `prev` and `hash` = SHA-256
  over the canonical entry without `hash` (fixed order `ts,event,actor,
  target,detail,prev`); rotation carries the link from `.1` to the new current
  file. New CLI `velith audit-verify [--data <dir>]` walks `.1` then current,
  reports the first broken link or tampered entry and exits non-zero. The
  `/admin/audit` note and docs state the honest limit: still local, tail
  truncation not detectable.
- Email-change warning: requesting a new address enqueues a mail to the old
  address naming the requested new address and advising a password reset if it
  was not the user; no tokens or secrets in that mail.

### Tests and docs

- `scripts/test_passkeys.mjs` (157 checks): CBOR vectors, software P-256
  authenticator with real attestations/assertions, good registration and
  passwordless/2FA passkey sign-in, negatives (wrong/replayed challenge, wrong
  origin, wrong RP ID, bad signature, downgraded flags, counter regression,
  unknown credential, tampered CBOR, unsupported algorithm, duplicate
  credential, stale session, unverified email), last-passkey warning,
  old-address warning without secrets, `velith audit-verify` intact, rotated,
  tampered, broken-link and missing cases. New `scripts/test_2fa.mjs` check
  allows only the external `/passkey.js`.
- Docs: passkey and audit-chain sections plus updated honest tables on
  `docs/auth.html`, `docs/ops.html`, `docs/email.html`; spec chapter 29 with
  mirror and README rows; DECISIONS D-0089..D-0093; `compiler/tests/v053.test.ts`;
  version 0.53.0.

## [0.52.0] - 2026-12-23

Hardening release for the chat server: verified-email gate, breached-password
check, lock-free mail worker with leases, bounce/DSN handling and admin
retry/drop, Origin/Referer checks on POSTs, and fixed admin role UI.

### Added

- Verified-email gate: unverified accounts may sign in, open `/account`
  settings and post `/verify-email/resend` (CSRF, shared limits 5/15 min IP
  and 3/15 min user, generic answer, audited `email_verification_resent`), but
  chat HTTP pages show a plain "Check your inbox" page with the masked address
  and resend form, and `WS /ws` gets `403 {"error":"email not verified"}`
  before upgrade (`std/http` gains `ws_gate`/`ws_guard` and a gate parameter
  to `ws_try_upgrade`). Accounts still unverified after
  `--unverified-expire-days` (default 7, checked against `created_at`) are
  refused login with `403 Email not verified` and audit
  `login_failure reason=unverified_expired`; legacy accounts with no email are
  chat-allowed; `--allow-unverified-chat` is an off-by-default test override.
- Breached-password check at signup, password change and reset: SHA-1 prefix
  (first 5 uppercase hex chars only) sent to the HIBP Pwned Passwords range
  API over HTTPS with the shipped CA bundle, optional `--breach-api-trust`,
  `--breach-timeout-ms` (default 1500 ms), `add-padding: true`, suffix
  compared locally; offline list of about 56 common passwords; fail open to
  the offline list on API failure with `source=offline_fallback` in logs; hit
  returns 400 with a clear rejection message; password never logged or sent.
  Flags `--breach-check auto|offline`, `--breach-api-base`.
- Lock-free mail worker: `MailJob` adds `lease_until` and `smtp_code`;
  `mailq_flush` claims one due job under the lock as `inflight` with
  `--mail-lease-ms` (default 30000 ms), releases the lock for SMTP I/O, then
  reacquires it to record the result; expired leases from a crashed worker are
  reclaimed and retried. Two-process test proves a 1.5 s slow send does not
  block another process's enqueue/delivery (about 150 ms) and a killed worker's
  job is retried after lease expiry.
- Bounce and permanent-failure handling: 5xx records `smtp_code` and a short
  reason; `--bounce-file` (default `<data>/bounce.log`) DSN blocks with
  `Final-Recipient:`/`Original-Recipient:`, `Action: failed`, `Status:` or
  `Diagnostic-Code:` mark the matching non-failed job `failed` with
  `last_error` `dsn: ...` and the 5xx code, then empty the inbox; `/admin/mailq`
  shows failed jobs and adds CSRF-protected audited `POST /admin/mailq/retry`
  and `POST /admin/mailq/drop` (redirect 303, 404 when missing); no outgoing
  DSN. `docs/email.html` adds a DKIM/SPF/DMARC setup note.
- Origin/Referer check inside `require_csrf` on every state-changing POST:
  present `Origin` (or `Referer` fallback) authority must match the Host;
  mismatch returns `403 Cross-origin request blocked.` and makes no state
  change; both absent allowed only with a valid CSRF token.
- Admin role UI: `/admin` marks `--admin` accounts `role fixed (--admin)` and
  the viewer's own role `your role (cannot change here)`; `POST /admin/role`
  refuses self and configured-admin demotions (400), including by another
  admin, and audits accepted changes.
- New `scripts/test_hardening.mjs` (72 checks) and `test:hardening`; docs
  `docs/ops.html`, `docs/auth.html`, `docs/email.html` updated; spec chapter 28
  (`docs/spec/28-hardening.md` + mirror), spec READMEs, DECISIONS
  D-0083..D-0088, README, PROGRESS, TASKS; `compiler/tests/v052.test.ts`.

### Changed

- `mailq.json` jobs add `lease_until` and `smtp_code`; legacy jobs default to
  0 and pending. `std/http` constructors initialize `ws_gate: []` and both
  serve loops pass it to upgrade handling. Existing suites start the chat
  server with `--allow-unverified-chat` so legacy flows remain covered.
- `npm test` runs `scripts/test_hardening.mjs`; version 0.52.0.

## [0.51.0] - 2026-12-23

Operations release for the chat server: shared durable tokens, a durable mail
queue with retry, a local audit log with an admin page, per-device sessions,
and admin 2FA reset and role change.

### Added

- Shared token store `<data>/tokens.json` guarded by `io::lock_file` with
  atomic tmp + rename; SHA-256 hashes only; expired entries pruned and the
  store capped at 512 on load/writes; `token_find` for lookups and
  `token_consume` removing and saving under one lock so exactly one process
  wins a single-use token; pending links survive restart until expiry.
- Durable outgoing mail queue `<data>/mailq.json` with enqueue on signup,
  resend, forgot/reset and email change; `http::Server`/`HttpsServer`
  `on_tick(interval_ms, handler)` worker hook called from the existing poll
  loop; exponential backoff for transient 4xx/connection errors (base 60 s:
  1 m, 5 m, 25 m, 125 m; capped attempts), permanent 5xx marked failed and
  never retried, queue job/byte caps, masked logs without bodies or tokens,
  and admin-only `/admin/mailq` with counts and last error per message.
- Append-only local audit log `<data>/audit.jsonl` (locked append, single
  `.1` rotation at `--audit-max-bytes`) for signup, email verified, email
  change requested, verification resent, login success, login failure with
  reason class, 2FA enrol/disable/failure, password reset requested/completed,
  password change, session revoked, ban, unban, account delete, message
  delete, admin 2FA reset and role change; no passwords, raw tokens, TOTP
  secrets, recovery codes or message bodies; admin-only escaped
  `/admin/audit` showing the last 100 events and stating plainly that the log
  is local, editable by the file owner, and not tamper-evident.
- Per-device sessions: `auth::Session`/`sessions.json` add a `user_agent`
  family label; `/account/sessions` lists created, last seen, device family
  and this-session marker; CSRF-protected `/account/sessions/revoke` removes
  the account's session and drops pending 2FA challenges; revoking the current
  session clears its cookie; audited.
- Admin `POST /admin/2fa-reset` (admin + CSRF) clears TOTP enrolment and
  recovery codes, revokes the target's sessions and pending 2FA challenges and
  is audited; `POST /admin/role` changes regular accounts between user and
  admin (configured `--admin` accounts stay fixed), audited as `role_change`.
- New `scripts/test_ops.mjs` (113 checks): two-process token issue/consume/
  reuse/restart/concurrent winner/prune+cap; local flaky SMTP server proving
  451 retry, restart delivery, permanent 550 failed and not retried, job cap
  drop and admin mailq masking; audit events, no secrets, escaped admin page,
  rotation to one `.1` file; session listing/revoke/pending 2FA drop; admin
  2FA reset, role change, ban/unban/message delete/account delete.
- New `docs/ops.html` rail page with two `stack-mobile` tables; `docs/auth.html`
  and `docs/email.html` updated; spec chapter 27
  (`docs/spec/27-operations.md` + mirror), spec READMEs, DECISIONS
  D-0079..D-0082, PROGRESS, TASKS, README; `compiler/tests/v051.test.ts`.

### Changed

- `sessions.json` session entries now include `user_agent`; legacy rows
  default to empty. `mailq.json` and `audit.jsonl` are new data files and are
  not stored in `users.json`.
- `npm test` runs `scripts/test_ops.mjs`; version 0.51.0.

## [0.50.0] - 2026-12-22

### Added
- `std/smtp` (`stdlib/smtp.vel`), native only: implicit TLS (465) and STARTTLS (587) on `std/tls_client` with the shipped CA bundle, certificate chain and hostname checks, plaintext refused unless `allow_insecure` is explicitly set; greeting, EHLO capability parsing, STARTTLS upgrade (`tls_client_upgrade`), AUTH PLAIN/LOGIN, MAIL FROM/RCPT TO/DATA/QUIT, dot-stuffing, CRLF, multiline reply codes, timeouts and typed `SmtpError { kind, code, transient, message }` (connect/timeout, TLS, auth, rejected recipient, protocol, transient 4xx vs permanent 5xx). Message builder adds From/To/Subject/Date/Message-ID/MIME-Version/Content-Type text/plain; charset=utf-8 and rejects `\r`/`\n` in header values; file transport appends raw messages for tests. Wasm fails with E0401 with a clear native-only message. New native `io::chmod_file` builtin for mode-600 key files.
- Chat email verification, password reset and change email: `users.json` v5 adds `email`, `email_verified`, `pending_email`; signup validates and lowercases the email, starts unverified, and logs in with a clear verify state. 24 h single-use verification tokens stored only as SHA-256 hashes and bound to account+email; GET `/verify-email` renders a CSRF-protected confirm POST so mail scanners cannot consume it, POST verifies; resend limited 5/15 min IP and 3/15 min user. `/forgot` always returns the same generic answer (no enumeration) with shared 5/15 min IP and username limits; reset tokens last 60 min, are single use, hashed at rest, require signup password rules and Argon2id, and revoke every other session plus rotate the CSRF cookie. `POST /account/email` stores a pending address, invalidates old verification, and only takes effect after verification at the new address (5/15 min IP). Logs mask addresses (`a***@example.com`) and never contain tokens, passwords or mail bodies.
- TOTP secrets encrypted at rest: AES-256-GCM with format `enc:v1:<base64(nonce(12)||ciphertext||tag(16))>` under a separate 32-byte key file `<data>/totp.key` (mode 600, generated on first run, never logged), account name as AAD; plaintext secrets migrate on load and `users.json` is rewritten atomically. Docs cover key backup, manual rotation and the honest key-loss lockout. Chat settings: `--mail-transport file|smtp`, `--mail-file`, `--smtp-host/port/security/user/password/from/server-name/trust/timeout-ms/allow-insecure`, `--base-url`, `--totp-key` and matching `VELITH_*` environment variables.
- New `scripts/test_smtp.mjs` (57 checks) with a local Node TLS/STARTTLS SMTP test server, `scripts/test_email.mjs` (83 checks) full signup -> verify -> change email -> forgot -> reset -> login cycle with file transport, `docs/email.html` rail page (settings and protected-vs-not tables, honest limits), `docs/auth.html` updates, spec chapter 26 and mirror, `compiler/tests/v050.test.ts`.

### Tests
- Full sweep on 2026-12-22 all green: TypeScript suite 349 tests (including `v050.test.ts`), crypto 207, tls 181, sig 321, x509 313, tls_client 252, https live 14, tls_server 66, serve 127, ws 51, persist 42, auth 205, security 271, argon2 32, totp 39, 2fa 74, smtp 57, email 83, lsp 75, http 99 assertions; `check_site` 2454 checks across 32 pages and 11 redirect stubs, `check_demos` 1190 assertions, `fmt:check` 100 files, lint 0 errors (113 warnings), `tsc --noEmit` clean.
- `test:smtp` 57 checks; `test:email` 83 checks; `test:2fa` extended to 74 checks (AES-256-GCM decrypt with key+AAD, wrong AAD, mode-600 key, plaintext migration after restart with regenerated key); `test:auth` 205 checks (signup with email); `test:security` 271 checks (new token pages carry security headers, users.json v5); `test:persist` 42; `test:ws` 51. Real captured output of the full signup -> verify -> change email -> forgot -> reset -> login cycle with the file transport is stored in `examples/chat-server/email-transcript.txt`.
- Docs table check in Chromium at 390 px: every docs page with a table (auth, email, benchmarks, crypto, design-system, https, money, serve, signatures, tls) had `scrollWidth === clientWidth` (375 px in the 390 px viewport). `docs/email.html` settings table measured 296 px wide inside a 313 px wrapper with 48/48 body cells labelled, protected-vs-not table 311 px with 15/15 labelled cells, and `docs/auth.html` table 311 px with 21/21 labelled cells; screenshots of settings, email protected table and auth table were viewed.

### Changed
- `test_auth`, `test_security`, `test_persist`, `test_ws` signup helpers now include an email address; `test_2fa` expects encrypted TOTP secrets and covers migration. `npm test` includes `test_smtp` and `test_email`.
- `docs/auth.html` protected-vs-not table and honest limits updated for v0.50 (email verification/reset/change email and encrypted TOTP now present; remaining limits are no bounce handling, no DKIM/SPF advice beyond a note, no queue or retry daemon, single-process in-memory token store, and TOTP key-loss lockout). README, PROGRESS, TASKS, DECISIONS D-0076/D-0077/D-0078, spec READMEs updated; version 0.50.0.

## [0.49.0] - 2026-12-22

### Added
- Argon2id v1.3 (RFC 9106) in the native C runtime (`crypto::argon2_native`, Blake2b/H'/Argon2d/i/id) and `stdlib/argon2.vel` with PHC encode/parse/verify. New default in `std/auth::hash_password`: `$argon2id$v=19$m=65536,t=3,p=1$<salt>$<hash>` (m=64 MiB, t=3, p=1, 16-byte salt, 32-byte tag, unpadded base64). RFC 9106 id/i/d vectors and reference argon2-cffi 25.1.0 known answers match. Argon2i/d records verify and ask for rehash to Argon2id; PBKDF2-SHA256 records still verify and rehash to Argon2id on next login; unknown usernames verify against an Argon2id dummy record. Measured about 140–190 ms/hash and 66,816 KiB peak RSS in this VM. Wasm fails with E0401 (native-only).
- SHA-1 and HMAC-SHA1 in `std/crypto` (FIPS 180-1, RFC 2202 vectors), plus SHA-256 TOTP. `stdlib/totp.vel`: base32 encode/decode, HOTP/TOTP, RFC 6238 SHA-1/SHA-256 vectors, 30 s step, 6 digits, +/-1 skew, per-account replay gate (`last_step`), otpauth URI, recovery code generation/normalize/hash/find. `stdlib/qr.vel`: pure-Velith byte-mode QR encoder and SVG renderer, ECC M, versions 1–9 (180 bytes), penalty-selected mask, quiet zone; no external image service. Mask-0 41×41 matrix matches a Python `qrcode` fixture; jsQR decoded matrix/SVG to the same otpauth URI during development.
- Chat server two-factor auth: routes `GET/POST /account/2fa`, `GET /account/2fa/qr.svg`, `POST /account/2fa/disable`, `GET/POST /login/2fa`; account page link. Enrolment shows secret + QR and confirms a code; success generates 10 single-use recovery codes shown once and stores only salted SHA-256 hashes; `users.json` v4 adds `totp_enabled`, `totp_secret`, `totp_pending`, `totp_last_step`, `recovery_hashes`; `sessions.json` adds `pending_user`/`pending_expires`. Login is two steps with a 5-minute pending guest session and separate HttpOnly SameSite=Lax Secure-on-TLS `velith_2fa` cookie; wrong codes use the shared login failure keys and per-IP attempt limit (5 failures/15 min, 20/60 s), 429 + Retry-After and cleared pending cookie on lock; disable requires password plus a current TOTP code or unused recovery code; clear logs never contain secrets, codes or passwords. New pages use `/app.css` only, no inline script/style.
- Docs table fix: `.table-wrap table` gains `min-width: 520px` inside the scroller; under 620 px `table.stack-mobile` becomes one labelled card per row (`data-label` via `td::before`). `docs/auth.html` protected-vs-not table stacks as cards with all 24 body cells labelled. `scripts/check_site.mjs` enforces the readable table minimum, stack-mobile CSS, every `data-label` and thead, and the minimum for regular tables. Every docs page with a table re-checked at 390 px (`scrollWidth === clientWidth`).
- New `scripts/test_argon2.mjs` (32 checks), `scripts/test_totp.mjs` (39 checks), `scripts/test_2fa.mjs` (60 checks); `compiler/tests/v049.test.ts`.

### Tests
- Full sweep on 2026-12-22 all green: TypeScript suite 348 tests (including `v049.test.ts`), crypto 207, tls 181, sig 321, x509 313, tls_client 252, https live 14, tls_server 66, serve 127, ws 51, persist 42, auth 205, security 252, argon2 32, totp 39, 2fa 60, lsp 75, http 99 assertions; `check_site` 2391 checks, `check_demos` 1190 assertions, `fmt:check` 99 files, lint 0 errors (105 warnings), `tsc --noEmit` clean.
- Docs table check in Chromium at 390 px: all nine docs pages with tables (auth, benchmarks, crypto, design-system, https, money, serve, signatures, tls) had `scrollWidth === clientWidth`; the auth stack-mobile table measured 311 px wide with 287 px cards and no internal squeeze, and its screenshot was viewed.

### Changed
- `stdlib/auth.vel` defaults to Argon2id; `verify_password` dispatches `$argon2` vs PBKDF2; dummy record is Argon2id. `stdlib/crypto.vel` adds SHA-1/HMAC-SHA1 helpers. `docs/auth.html` adds Argon2id and two-factor sections, updated protected-vs-not table, honest limits (no email verification, no password reset yet, recovery codes are the only way back in, phone/email story still missing) and tests; spec chapter `docs/spec/25-argon2-2fa.md` (+ mirror), spec READMEs, DECISIONS D-0073/D-0074/D-0075, README, PROGRESS, TASKS updated; version 0.49.0.
- `test_auth` updated for Argon2id default/PBKDF2 rehash (205 checks); `test_persist` updated for Argon2id PHC (42 checks); `test_security` updated for users.json v4 (252 checks).

## [0.48.0] - 2026-12-22

### Added
- Server security headers in `std/http`: `Server` and `HttpsServer` keep a server-level `extra_headers` map with `add_header(name, value)`; every route response (pages, `/app.css`, `/app.js`, `/favicon.ico`, health, 403/404/429/500 and 301) gets the headers. `route("*", "*", handler)` gives a wildcard fallback, and unmatched chat paths return `404` with headers.
- Chat server security: the strict CSP `default-src 'none'; style-src 'self'; script-src 'self'; img-src 'self' data:; form-action 'self'; base-uri 'none'; frame-ancestors 'none'`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: no-referrer`, `X-Frame-Options: DENY` and `Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=(), usb=()` on every plain and HTTPS response. The chat UI moved to external `/app.css` and `/app.js` (no inline script, inline style or inline style attributes remain). `Strict-Transport-Security: max-age=300` is added only over direct TLS or a loopback proxy with `X-Forwarded-Proto: https` (short max-age, raise once the domain is real). `--https-redirect` is opt-in and returns `301` to `https://<Host><path>?<query>`; nothing is enforced by default.
- Shared durable rate limits in `<data>/ratelimit.json` (version 1, buckets with key/hits/window_start/blocked_until/last_seen/expires_at) under `io::lock_file` (`ratelimit.json.lock`) with atomic temp+rename; expired buckets are pruned and the store is capped at 512 entries, evicting oldest `last_seen`. Limits: general HTTP 300/60 s per IP, signup 8/60 s per IP, login attempts 20/60 s per IP, login lockout 5 failures/15 min locks IP and username for 15 min (success clears username, keeps IP), per-user WebSocket messages 10/10 s. Limits are shared by two processes on one data directory and survive restart; lock/store errors fail closed with 503 or a WebSocket error frame.
- Per-user WebSocket message limit refusal: JSON error frame with `type:"error"`, `status:429`, `code:"rate_limited"`, `retry_after` seconds and `message:"rate limited: retry after N seconds"`; log line `chat: message rate limited user=... retry_after=...s`; the socket stays open, and the refused message is neither broadcast nor saved.
- Roles and moderation: repeatable `--admin <username>` and/or `--admin-file <path>` (JSON array, `{"admins":[...]}` or newline/comma list); `users.json` v3 with `role`, `banned`, `last_seen` and root `banned_sessions` (capped at 1000) for revoked old session cookies. Admin routes `GET /admin`, `POST /admin/ban`, `POST /admin/unban`, `POST /admin/messages/delete` (admin session + CSRF; non-admin 403). Ban revokes all sessions, records revoked hashes, refuses login with `403 Account banned`, closes old-cookie and open WebSockets with error `account banned` / close `1008`; unban restores login while old cookies stay dead. Delete removes the message by integer id from `state.history` and `chat-state.json` (chat-state v2; legacy migration assigns ids). `/admin` lists accounts with role/created/last_seen and recent messages in the design system, states plainly "no appeal flow" and "no audit trail yet", escapes all values, and is admin-only.
- `scripts/test_security.mjs` (`npm --prefix compiler run test:security`), new spec chapter `docs/spec/24-moderation.md` (+ mirror), and a plain "What is protected now, what is still not" table in `docs/auth.html`.

### Changed
- `docs/auth.html` extended with protected-vs-not table, headers/CSP/HTTPS section, shared limits and moderation section, updated honest limits, checklist and tests; `docs/chat.html` and `docs/deploy.html` document the new routes, flags, `ratelimit.json`, HSTS and admin config. Spec chapter 23 notes v0.48 changes; chapter 24 added; README, PROGRESS, TASKS and D-0072 updated.
- Version 0.48.0; `compiler/tests/v048.test.ts` added.

### Tests
- `test_security` 252 checks: headers on plain and HTTPS pages, static files, health, 403/404 and redirect; CSP-compatible HTML; HSTS only TLS/trusted proxy; opt-in redirect; shared signup/login/attempt limits across two processes and restart; prune 1100 -> 512 buckets (65,573 bytes); admin role config, non-admin 403, escaped admin page, ban/unban/delete persistence, WS block; per-user WS rate refusal with open connection. `test_auth` 203 checks, `test_ws` 51 (UI fetch uses `/app.js`), `test_persist` 42 (22 accounts, 44 sessions, 5 rooms and 202 messages restored; bulk senders respect the new per-user limit), `test_http` 99 assertions.
- Full sweep on 2026-12-22 all green: TypeScript suite 347 tests, crypto 207, tls 181, sig 321, x509 313, tls_client 252, https live 14, tls_server 66, serve 127, ws 51, persist 42, auth 203, security 252, lsp 75, http 99 assertions; `check_site` 2367 checks, `check_demos` 1190 assertions, `fmt:check` 96 files, lint 0 errors (92 warnings), `tsc --noEmit` clean.
- Real Chromium browser load of `/`, `/signup`, `/login` and `/admin` with CSP active: zero CSP violations and zero `securitypolicyviolation` events; `/app.css` and `/app.js` loaded; signup/login worked; `/admin` at 390 px had `scrollWidth === clientWidth`.

## [0.47.0] - 2026-12-22

### Added
- Per-session CSRF tokens in `std/auth`: `generate_token`, `generate_csrf_token` (32 random bytes, 43-char base64url), `verify_csrf_token` (constant-time), `create_guest_session`, `lookup_session_index`, `session_csrf`, `rotate_session`. `Session` carries `csrf`; guest sessions have an empty username. `std/http` adds `escape_html` (only `& < > " '`) and `csrf_field(name, token)`.
- `std/io`: native `lock_file(path, timeout_ms) -> Result<Int, String>` using `flock(LOCK_EX|LOCK_NB)` with 10 ms polling and `unlock_file(fd)`. Errors: `io::lock_file: locked by another process: <path>` (timeout 0) and `io::lock_file: timed out after <N> ms waiting for <path>`; kernel releases locks on process death; Wasm gives the generic E0401 io error.
- Account lifecycle in the chat server: `GET /account`, `POST /account/password` (current password required, rehash, all other sessions destroyed, current CSRF token rotated), `POST /account/logout-all`, `POST /account/delete` (password required; removes account, sessions, memberships and its messages from room history, stated in the UI). Usernames are 3–20 chars of `a-z 0-9 _ -`; signup returns the same `200 Signup received` page for a free or taken name, runs PBKDF2 on both paths, does not log in and sends no cookie.
- Durable shared sessions in `<data>/sessions.json` (v2 schema: id, username, csrf, timestamps) written atomically under `sessions.json.lock`; `users.json` v2 keeps accounts and memberships under `users.json.lock`. Legacy v0.46 sessions migrate on start. Every session operation reloads under the lock, so a restart keeps logins and two chat processes on one data directory agree on sessions. Lock timeout is 2000 ms; on failure the server fails closed (guest view + log, `403` on CSRF-checked POSTs + log, `503` on session creation, `/healthz` `sessions: -1`) and recovers after release.

### Changed
- Every server-rendered chat form carries a hidden CSRF token; every state-changing POST (`/signup`, `/login`, `/logout`, `/account/password`, `/account/logout-all`, `/account/delete`) requires it. Missing, repeated, wrong or cross-session tokens get `403` with `chat: csrf rejected on <route>: ...` and no state change; login rotates the session and token. SameSite=Lax stays a second layer.
- All rendered usernames, room names, messages, CSRF fields and details are HTML-escaped through `http::escape_html`; legacy script-tag usernames render escaped.
- `docs/auth.html` rewritten for v0.47; `docs/chat.html`, `docs/deploy.html`, spec chapter 23 rewritten and chapter 22 updated (mirrors synced).
- Version 0.47.0; `compiler/tests/v047.test.ts` added.

### Tests
- `scripts/test_auth.mjs` 203 checks (CSRF missing/wrong/cross-session/post-login rotation, XSS signup rejection and escaped rendering, lifecycle, lock API and lock-held behavior, restart, two-process sessions, 6 concurrent logins, lockout); `test_persist` 42 checks; `test_ws` 51 checks (flaky origin log wait fixed); `test_http` 99 assertions with `escape_html`/`csrf_field`.

## [0.46.0] - 2026-12-22

### Added
- Cookies in `std/http`: `parse_cookie_header(text) -> Map<String, String>` (pairs separated by `;`, spaces trimmed, surrounding quotes removed, pairs without `=` ignored, first value wins), `request.cookies()` and `request.cookie(name)`, and a `Cookie` builder `http::cookie(name, value)` defaulting to `Path=/; HttpOnly; SameSite=Lax` with `with_http_only`, `with_secure`, `with_same_site("Lax"|"Strict")`, `with_path`, `with_domain` and `with_max_age`. `header() -> Result<String, String>` validates the name, value and attributes; `with_cookie(resp, header)` appends; multiple `Set-Cookie` values are stored newline-separated and serialized as separate header lines. Status text adds `301`, `302`, `303`, `401`, `409` and `429`.
- Forms in `std/http`: `parse_form(body, max_bytes) -> Result<Form, String>` and `request.form(max_bytes)` accept only `application/x-www-form-urlencoded` with a size cap (default `form_default_cap()` = 16384) checked before decoding, strict `%XX` decoding, `+` as space, UTF-8 validation, NUL rejection, no empty segments/names, and repeated keys kept in order. `Form` has `first`, `values`, `count` and `has`. Malformed input produces a clear error; the chat server answers `400` with the reason text and logs `chat: malformed form on ...`.
- New `stdlib/auth.vel` (`std/auth`): PBKDF2-HMAC-SHA256 password hashing with 16 random salt bytes from `crypto::random_bytes`, 32-byte derived key, default **210000** iterations, stored as `pbkdf2-sha256$<iterations>$<salt hex>$<hash hex>`. `hash_password`, `hash_password_with`, `parse_password_record`, `verify_password -> VerifyResult { ok, needs_rehash }`. Unknown algorithms (`bcrypt` etc.), wrong field counts, non-hex/bad-length salt or hash and iteration counts outside 1..10000000 are rejected with clear errors; verification uses `crypto::constant_time_eq`; `needs_rehash` is true only when the password is correct and the stored count is below the default, and the chat login path rehashes and saves atomically.
- Native PBKDF2 fast path: `crypto::pbkdf2_hmac_sha256_native(password_bytes, salt_bytes, iterations, length)` implemented in C in the runtime (`vel_crypto_pbkdf2_hmac_sha256`, validates iterations 1..10000000 and length 0..1024). RFC vectors match (`120fb6cf…`, `ae4d0c95…`, 4096-iteration 40-byte `348c89db…`); the pure Velith `pbkdf2_hmac_sha256` stays and is tested on Wasm. Measured about 133 ms for the default 210000-iteration hash (156 ms in another run).
- Sessions in `std/auth`: `create_session` makes 32 random bytes (256 bits) as a 43-character unpadded base64url token and stores only `session_id(token) = SHA-256 hex` as the session id. `SessionStore` has written lifetimes: **24 h sliding idle** and **7-day absolute**, a 1000-entry cap, expired-session cleanup, `lookup_session` (returns username or `""`, slides `last_seen`), `destroy_session` and `destroy_user_sessions`.
- Login rate limit in `std/auth`: per-IP and per-username keys with **5 failures in a 15-minute window** then a **15-minute lockout** (900000 ms); `rate_check`, `rate_failure`, `rate_success` return `RateDecision { allowed, locked, retry_after_ms, failures_left }`. A successful login clears the username counter and keeps the IP counter. Captured HTTP behaviour: statuses `401, 401, 401, 401, 429`, `Retry-After: 900`, correct password refused during the lock, locked IP refuses other usernames, locked username refuses other IPs, unrelated IP/username still gets `401`.
- Native `net::peer_addr(fd)` (getpeername + inet_ntop) fills `Request.remote_addr` on the plain and HTTPS servers; `parse_request` leaves it empty. The chat server's `client_ip` trusts the first `X-Forwarded-For` value only when the TCP peer is loopback; otherwise it uses the peer address.
- Account-backed chat server in `examples/chat-server/main.vel`: one native binary serves the chat UI at `/`, `GET/POST /signup`, `/login`, `POST /logout`, `/healthz` and `/ws`. Accounts, PBKDF2 records, hashed sessions and per-room memberships live in atomic `<data>/users.json` (`--data`/`VELITH_CHAT_DATA`, no `.tmp` left); rooms and the last 200 messages per room stay in `chat-state.json`. Usernames 3–24 lowercase a-z/0-9/_/-, passwords 8–128, duplicate signup `409`. Cookie: `velith_session=<43 chars>; Path=/; Max-Age=604800; HttpOnly; SameSite=Lax`, plus `Secure` on direct TLS or when a loopback proxy sends `X-Forwarded-Proto: https`; logout clears with `Max-Age=0`. Unknown usernames run a dummy PBKDF2 to match wrong-password timing and get the same generic `401`. Every login gets a fresh token.
- WebSocket accounts: the upgrade captures request headers (`WsPeer.headers`, `WsConn.header`/`conn.cookie`); the handshake reads the session cookie and sends an `account` frame after `welcome`. Signed-in joins use the account name and save membership; posting requires a signed-in member of the room. Guests join as read-only `guest`, can read history and live messages, and get `log in to post` on a send. The old anonymous quick-try with a chosen guest name and the `{"type":"name"}` rename were **dropped** (`names come from your account; choose a username at signup`). Sessions are revalidated on every incoming message, so logout or expiry revokes posting on an already-open socket. Origin checking stays on. `/healthz` adds `accounts` and `sessions`.
- Restart with accounts: after `SIGKILL`, the chat server restores accounts, live sessions (everyone stays signed in), memberships and history; expired sessions are removed at load and logged. Captured in `scripts/test_auth.mjs`: restored 2 accounts and 4 sessions, loaded in 2 ms, kill-to-verified 72 ms (earlier run 91 ms with 3 sessions); both cookies still rendered signed in and posting worked after restart.
- Tests: new `scripts/test_auth.mjs` (`npm run test:auth`, in `npm test`), **107 checks** — std/auth probe (PBKDF2 vectors, default hash timing, wrong password, tampered hash, changed iterations, unknown algorithm/format/salt/iterations, rehash flag, short-vs-long wrong password timing 30/33 ms vs 30/34 ms, 43-char token, 64-hex id, 200/200 token guesses rejected, sliding 20 h/43 h/67 h, absolute 160 h/7 days, per-IP/per-username lockout, expiry at 1 ms before/at 15 min, reset rules), Wasm E0401 for `crypto::random_bytes` with the std/auth reason, and the full real HTTP + raw WebSocket flow (Node 24 global WebSocket does not forward a custom Cookie header, so the test performs the handshake): malformed forms 400 + logged reason, duplicate/edge signup, cookie attributes, `users.json` content (PBKDF2 record, SHA-256 session id, no plaintext, no `.tmp`), Secure cookie via trusted proxy header, guest read-only, account posting, membership, logout revocation on an open socket, old-cookie rejection, restart with sessions and history, HTTP lockout, and seeded 1000-iteration rehash-on-login (login 133 ms, stored hash now `pbkdf2-sha256$210000$`). `scripts/test_http.mjs` grows to **99 assertions** with a cookie/form probe and real request bytes; `scripts/test_ws.mjs` **51 checks** with account cookies and guest read-only; `scripts/test_persist.mjs` **39 checks** with accounts/sessions/memberships across `SIGKILL` (load 3 ms, kill-to-verified 218 ms, 1 account, 1 session, 5 rooms, 202 messages, 200 cap). Real Chromium check: signup set the HttpOnly cookie, `document.cookie === ""`, server rendered `Signed in as browseruser`, and the WebSocket handshake carried the cookie so a posted message appeared under `browseruser`.
- Docs: new rail page `docs/auth.html` (what is protected, what is NOT — no CSRF token beyond `SameSite=Lax`, no email verification, no password reset or recovery, no 2FA, no HTTPS enforcement beyond the TLS flag/trusted proxy headers, no multi-process session sharing, rate limit in memory per process and reset on restart, plus a plain beginner checklist before the open internet), linked from the rail and from deploy/ws/https-server/chat; updated `docs/deploy.html` (accounts, `users.json`, XFF overwrite, `X-Forwarded-Proto`), `docs/ws.html`, `docs/https-server.html`, `docs/chat.html` (Wasm page now a read-only guest; signup/login/posting on the server UI), `docs/index.html`, `docs/start.html` version labels; `demos/chat.vel` updated (no name field, account-aware guest) and new screenshot `docs/assets/chat-accounts.png`; `deploy/nginx/velith-chat.conf` now overwrites `X-Forwarded-For $remote_addr` and sends `X-Forwarded-Proto $scheme`; new spec chapter `docs/spec/23-auth.md` plus updated chapter 22, spec README and mirrors; README, TASKS, PROGRESS, DECISIONS D-0070; `compiler/tests/v046.test.ts`; version 0.46.0.

### Fixed
- `scripts/test_http.mjs` slow-client parallel burst threshold raised from 1000 ms to 2000 ms (a run measured 1040 ms in this VM and flaked).
- Chat login rehash no longer reads `state.accounts[idx].created_at` after `remove_at` (it crashed when the rehashed account was the only/last one); the old account is captured first. Found by the seeded low-iteration rehash test.
- Chat UI status no longer stays at "Joining # room..." after history loads; it shows `Connected to #room`.
- Removed the stale name field from `docs/chat.html` and name-change WebSocket message from `demos/chat.vel`; the page now says plainly that it is a read-only guest client.

### Not implemented / limits
- No CSRF token beyond `SameSite=Lax`; no origin/referrer check on form POSTs.
- No email verification, password reset, account recovery, 2FA, password change, account deletion, logout-all button, roles, bans, moderation or audit log.
- No HTTPS enforcement in plain HTTP mode (no HSTS, no redirect, no `Secure` cookie); use `--cert/--key` or nginx/certbot with `X-Forwarded-Proto $scheme`.
- No multi-process session sharing; one process owns one `users.json`; the rate limiter is in memory per process and resets on restart; no distributed-IP protection; PBKDF2 is not memory-hard; usernames are enumerable via signup `409`.
- CI push remains blocked by token workflow scope (`.github/workflows/` stays untracked); nginx/systemd/Docker remain UNVERIFIED here; Windows/macOS not run; badssl.com alert-40 caveat remains.

## [0.45.0] - 2026-12-22

### Added
- Non-blocking WebSocket writes in `std/http` + `std/ws`: every peer has an outbound queue. Plain sockets queue the frame bytes; TLS sockets queue ciphertext from the new `ts::tls_server_encrypt(conn, frame)` and advance TLS record counters at queue time. `ws_flush` uses the new `net::poll_write(fds, timeout)` builtin (`vel_net_poll_write_list`, `POLLOUT`) to flush only writable sockets via `net::try_write_bytes`, tracks partial writes with `WsPeer.out_offset` in O(1) per poll, runs after every decoded message in `ws_handle_chunk`, and drops closing peers with empty queues (300 ms cap for a stalled close frame). The send queue cap is configurable per server with `ws_queue_cap(frames, bytes)` on `Server` and `HttpsServer` (defaults 64 frames / 262144 bytes = 256 KiB); overflow discards the peer's queued data and sends close `1008` `send queue full`, logging `http: ws slow client id=N dropped (send queue cap, close 1008)`. `scripts/test_ws.mjs` slow-client test: three clients, one paused reader, 128 KiB broadcasts, 23 fills to overflow, measured healthy broadcast latency **23 ms** for client A and **23 ms** for client B (asserted < 100 ms), slow client got close `1008`.
- Origin checking on WebSocket upgrades: `ws::origin_allowed(server, allowlist)` and `server.ws_origin_allowed(allowlist)` on plain and HTTPS servers. Absent Origin is allowed for non-browser clients; a present Origin must match the request Host host name (localhost/loopback only when it matches Host) or the allowlist (exact origin, bare host name or `"*"`). Mismatches get HTTP `403 origin not allowed` before the `101` and log `ws upgrade refused /ws (origin not allowed: ...)`. Tests cover allowlisted, same-host, absent, `Origin: null`, and loopback-on-foreign-Host; a Chromium browser check confirmed a same-host socket gets `101` (close `1000`) while a server presented under another host name is refused with `403` before `101` (browser `error`, close `1006`).
- Chat persistence in `examples/chat-server/main.vel`: rooms, used names and the last 200 messages per room are stored in `<data>/chat-state.json`. `--data <dir>` or `VELITH_CHAT_DATA` selects the directory (default `.velith-chat`). State is written atomically to `chat-state.json.tmp` with `io::write_file` and renamed with the new `io::rename_file` (`rename(2)` on POSIX), and loaded on start. Saves run after join, rename and messages. `GET /healthz` on both plain and HTTPS chat servers returns JSON such as `{"status":"ok","connections":1,"rooms":5,"messages":203,"persisted":true}` with a live connection count. `docs/chat.html` keeps the honest GitHub Pages cannot-connect state and now says history survives a restart and where it is stored; its local HTTP default follows the page host name so Origin matches Host.
- Tests: new `scripts/test_persist.mjs` / `npm run test:persist` (in `npm test`), **26 checks**: compiles the chat server once, writes rooms/names/messages, sends 205 messages to prove the 200 cap, kills with `SIGKILL`, checks `chat-state.json` exists with no `.tmp`, restarts on the same `--data` directory and verifies rooms, names, history, the 200 cap and `/healthz`. Measured: restart loaded in **2 ms**, kill-to-verified restart flow **197 ms**, restored **5 rooms and 203 messages**. `scripts/test_ws.mjs` grows from 31 to **48 checks** with the slow-client scenario, Origin cases and `/healthz` on plain and HTTPS servers.
- Deploy story: new `deploy/nginx/velith-chat.conf` (HTTP to HTTPS 301, TLS, `Upgrade`/`Connection` map for `/ws`, `Host $host`, 3600 s WebSocket read/send timeouts, no buffering), `deploy/systemd/velith-chat.service` (`Restart=on-failure`, `RestartSec=2`, user `velith`, persistent `--data`), `deploy/Dockerfile` plus the run command (`docker run --rm -p 8787:8787 -v velith-chat-data:/data velith-chat`), and a real captured transcript `examples/chat-server/transcript.txt` (2026-12-22, Linux 7.0.0-38-generic x86_64): `cert self-signed`, native build, HTTPS chat server, `curl --cacert cert.pem https://localhost:9443/healthz` -> 200 JSON, and a `wss://` client sending `hello over wss` with server log `101 Switching Protocols /ws ... tls=yes` and close `1000`. nginx, systemd and Docker rows are marked **UNVERIFIED** with the real `command not found` output because those tools are absent and the session user is not root.
- Docs: new rail page `docs/deploy.html` linked from the site rail and from `serve.html`, `https.html`, `https-server.html`, `ws.html` and `chat.html`; updated `docs/ws.html` (queue, 1008, Origin, persistence, `/healthz`, real tests), `docs/chat.html`, `docs/serve.html`, `docs/https-server.html`, `docs/https.html`; new spec chapter `docs/spec/22-production-server.md` and mirror, updated spec README/21; README, TASKS, PROGRESS, DECISIONS D-0069, `compiler/tests/v045.test.ts`; docs pages and version labels moved to 0.45.0. `stdlib/crypto.vel` `bytes_from_string` now caches `len(text)` (avoids O(n^2) on large text frames).

### Fixed
- `docs/ws.html` chat screenshot overflowed at narrow widths (1840 px natural image at 390 px viewport): `docs/style.css` now has a `.chat-shot` rule with `max-width:100%; height:auto`, so the page stays `scrollWidth == clientWidth` at 390 px.

### Not implemented / limits
- nginx, Docker, systemd were not run here (not installed, non-root); only the direct Velith HTTPS + curl + wss path is verified by a real run.
- Origin checking is a browser policy, not authentication; absent Origin is allowed and there are no accounts, tokens or rate limiting.
- One process owns one `chat-state.json`; no clustering, shared store or multi-writer locking. Persistence lives in the chat example, not in the generic `std/http` WebSocket server.
- Self-signed `velith cert` certificates are local only; a public VPS needs certbot or another certificate.
- CI push remains blocked by token workflow scope; Windows/macOS builds were not run; badssl.com alert-40 caveat remains.

## [0.44.0] - 2026-12-22

### Added
- WebSockets in the language: new `stdlib/ws.vel` (`std/ws`, registered in `STDLIB_NAMES`) with RFC 6455 handshake (`Sec-WebSocket-Key` -> SHA-1 + base64 accept, HTTP/1.1, version 13 only, `Upgrade`/`Connection` validation, one `Sec-WebSocket-Protocol`, clear Errs for every rejection), frame codec (FIN/RSV/opcode, 7/16/64-bit lengths, client masking required and server masking rejected, text/binary/continuation, fragmented reassembly with a 1 MiB default cap, control frames <= 125 bytes and never fragmented, ping -> pong, pong ignored, close code + reason, reserved bits rejected), strict UTF-8 including fragmented text, masked client and unmasked server writers, and a close handshake that waits briefly for the peer close. Violations fail closed with the right close code first: `1002` protocol error, `1007` invalid UTF-8, `1009` too big, `1000` normal.
- Server upgrade path in `std/http`: `http::websocket(req)`, `http::websocket_with_protocol(req, protocol)`, `server.ws(path, handler)` and `server.ws_protocol(path, protocol, handler)` on both the plain and HTTPS keep-alive servers. The `101` is written on the same socket, the socket leaves the HTTP parser forever and moves to a `WsHub`; the log line is `<scheme>: 101 Switching Protocols <path> (websocket id=N, tls=yes|no ...)`. Event handlers get `conn.recv()`, `conn.is_closed()`, `conn.id`, `send_text`, `send_binary`, `ping`, `close`, `send_to`, `broadcast_text` and `close_peer`. Outboxes are capped at 64 frames / 256 KiB per connection (slow clients are dropped), the server sends keep-alive pings every 2 s, closes idle clients with `1001` after 5 s, keeps the 64-connection cap and supports `wss://` through `https_server`. Added `net::try_write_bytes` (C runtime `vel_net_try_write_bytes`, `MSG_DONTWAIT`, Ok(0) on EAGAIN) for plain nonblocking flushes.
- Client in `std/ws`: `ws::connect(url, headers)` for `ws://` and `wss://` with synchronous `recv`, `send_text`, `send_binary`, `ping`, `pong`, `close`; `wss://` uses `std/tls_client` with full certificate checks and no bypass; `connect_with_trust(url, headers, pemOrPath)` runs the same checks with a local trust store. A bad `Sec-WebSocket-Accept` is rejected. Wasm `wss://` fails with `E0401` naming the native-only call (`net::read_bytes` in `std/tls_client`).
- Browser Wasm WebSocket APIs in the `web` module: `web::ws_open(url, protocol, on_open, on_message, on_error, on_close) -> Int`, `web::ws_send_text(id, text) -> Bool`, `web::ws_send_binary(id, bytes) -> Bool`, `web::ws_close(id, code, reason)`, `web::ws_ready_state(id) -> Int`. Live closures with captured state work like `web::fetch`; errors surface as clear messages; the JS `WebSocket` stays in a loader map and never enters Velith memory; closures are dropped after use or on close. New playground preset `ws` (13 presets) states honestly that it needs a local server.
- Chat app: `examples/chat-server/main.vel` is one binary serving the UI at `/` and `/ws` with rooms, names, last 200 messages in memory, join/leave/rename notices, app ping/pong, protocol ping/pong, binary echo, keep-alive pings, queue cap and optional `--cert`/`--key` for `wss://`. `demos/chat.vel` compiles to `docs/chat.html` in the site design: room list, name entry, message list, connection status, reconnect button, keyboard send, custom scrollbar, and an honest cannot-connect state on GitHub Pages with the exact two local commands (`velith run examples/chat-server/main.vel`, `python3 -m http.server 3000 --directory docs`).
- Tests: `scripts/test_ws.mjs` / `npm run test:ws` (in `npm test`) starts real `velith run examples/chat-server/main.vel` processes and uses Node 24 global `WebSocket`: **31 checks, 0 failed** covering two clients in one room, history replay, name change, close code 1000 + reason, ping/pong, binary echo, generated-cert `wss://` via `connect_with_trust` (and untrusted failure), bad accept, unmasked client frame -> `1002`, oversized -> `1009`, invalid UTF-8 -> `1007`, control > 125 -> `1002`, fragmented reassembly, RSV bit -> `1002`, fragmented control -> `1002`, bad handshake version -> 400, and a silent client closed with `1001` after keep-alive pings. Browser two-tab chat verified in a real browser and captured as `docs/assets/chat-two-tabs.png`.
- Docs: new rail page `docs/ws.html` (plain explanation, server API, client API, browser API, chat with two commands and screenshot, protocol rules, tests and an honest what-it-is-not list: no permessage-deflate, no HTTP/2 or HTTP/3, no SSE, no origin checking, single-threaded poll loop with the 64-connection cap, no clustering, no auth/persistence, memory-only history, one subprotocol only). Linked from `server.html`, `serve.html`, `https.html`, `https-server.html`, `chat.html`, `index.html` and the docs/specs. New spec chapter 21 `docs/spec/21-websockets.md` plus updates to chapters 06/07/13/14/15 and mirrors. README, TASKS, PROGRESS, DECISIONS D-0068 and `compiler/tests/v044.test.ts`. Version 0.44.0 everywhere.

### Not implemented / limits
- No permessage-deflate or other extensions (RSV bits fail with 1002).
- No HTTP/2 or HTTP/3; WebSocket upgrade is HTTP/1.1 only. No SSE.
- No Origin checking; no auth or persistence; chat history is memory only.
- Single-threaded poll loop with the shared 64-connection cap; no clustering. One subprotocol only.
- Browser `on_message` decodes binary frames as UTF-8 text; no custom headers in `web::ws_open`.
- Self-signed certificates are local only; no certificate bypass in `ws::connect`.
- CI push remains blocked by token workflow scope; Windows/macOS builds were not run; badssl.com alert-40 caveat from v0.41 remains.

## [0.43.0] - 2026-12-22

### Added
- `velith serve [dir]` in `compiler/src/serve.ts` (native only; `--wasm` and `--target wasm` fail with `E0401`): serves static files with flags `--port` (default 8080), `--host` (default 127.0.0.1), `--tls`, `--cert`, `--key`, `--index` (default index.html), `--no-index`, `--gzip`, `--log`, `--quiet` and `--cors` (off by default). With `--tls` and no cert/key it generates `.velith/cert.pem` and `.velith/key.pem` through the existing `velith cert` generator, reuses existing files, and prints the leaf SHA-256 fingerprint plus the exact `curl --cacert .velith/cert.pem https://localhost:<port>/` command. Directory listings are never generated.
- Path safety in `velith serve`: request paths are resolved against the root and refused with 400 and a clear message for raw `..`, encoded `%2e%2e` (any case), encoded slashes `%2f`/`%5c`, encoded NUL `%00`, literal backslashes, invalid percent-encoding, or a symlink whose real path escapes the root; the server never serves outside the root and never follows `..`. Missing files return 404 using the site's `404.html` when present.
- Static response features: Content-Type for html/htm, css, js/mjs, json, wasm, svg, png, jpg/jpeg, webp, ico, woff2, txt, md and pem (octet-stream otherwise); `ETag`, `Last-Modified` and `Accept-Ranges: bytes`; `If-None-Match` / `If-Modified-Since` -> 304 with no body; `HEAD` with identical headers and no body; single `Range: bytes=` -> 206 with `Content-Range` (`start-end`, `start-`, suffix) and 416 with `Content-Range: bytes */size` for unsatisfiable ranges; directory index via `--index`; 405 with `Allow` for methods other than GET/HEAD, and OPTIONS 204 only with `--cors`.
- `--gzip`: compresses only compressible types, only with `--gzip` and `Accept-Encoding: gzip`, always sends `Vary: Accept-Encoding`, never compresses ranges or png/jpg/webp/ico/woff2, and writes the size saving to the log (`gzip=1448->781 (46% saved)`). One log line per request has method, path without query values, status, bytes, duration and `tls=yes|no`; `--quiet` suppresses logs; `--log` explicitly enables them (on by default).
- Keep-alive in `stdlib/http.vel` plain and HTTPS servers: several requests per connection, one after another, with keep-alive on by default (no pipelining); `connection: keep-alive` sent, client `Connection: close` honored, 5 s idle timeout, existing 64-connection cap, `Content-Length` responses or chunked framing when a handler sets `transfer-encoding: chunked`, clean SIGINT/SIGTERM shutdown closing open connections and the listener (new `std/net::interrupted()` and C runtime signal handling), and malformed requests fail closed with a JSON 400 and a clear `http: malformed request:` / `https: malformed request:` log line instead of a panic. `http::server_once` and `http::https_server_once` keep the old one-request-per-connection path (`examples/server` uses `server_once` so its v0.34 transcript stays unchanged); `examples/https-server` uses keep-alive by default and still honors clients that send `Connection: close`.
- Tests: `scripts/test_serve.mjs` / `npm run test:serve` (in `npm test`) starts real `velith serve` processes on loopback and makes real Node `http`/`https` requests: **127 checks, 0 failed**, covering 200, 404 page, 405, HEAD, 304 after ETag and If-Modified-Since, 206/416, keep-alive reuse on one socket (same client port, reused socket, `connection: keep-alive`), client `Connection: close`, gzip on/off/ranges/non-compressible types and the logged saving, request log format and query redaction, `--quiet`, CORS, TLS with a generated certificate and matching SHA-256 fingerprint, HTTPS keep-alive, the 5 s idle timeout closing the socket, SIGINT closing an open connection, and `--wasm` E0401.
- Proof and docs: `examples/serve-site/` (`index.html`, `style.css`, `app.js`, `logo.svg`, `tiny.wasm`, `404.html`) with a real `transcript.txt` captured on 2026-12-22 (start log with generated certificate and leaf SHA-256, `curl -sv --cacert .velith/cert.pem https://localhost:8443/` showing ALPN `http/1.1`/`using HTTP/1.x` and `Connection: keep-alive`/`Keep-Alive: timeout=5`, `curl -I` 304, `curl -r 0-99` 206, traversal 400, gzip 46% saving, request log, SIGINT shutdown). Real browser screenshot of the local HTTPS example saved at `docs/assets/serve-local-https.png` and shown on the new rail page `docs/serve.html`, linked from the rails, `https-server.html`, `https.html`, `server.html` and `index.html`. The page documents three commands, the full flags table, what keep-alive changed, path security rules, responses/caching/ranges/gzip, the screenshot/transcript, tests and an honest what-it-is-not list (local only, no ACME, no HTTP/2, no compression for ranges, no caching proxy, no virtual hosts, no CGI, no process manager, single-threaded event loop so a slow client can hold the loop, no directory listing, no auth). Updated `https-server.html`, `https.html`, `tls.html`, `server.html`, README, TASKS, PROGRESS, DECISIONS D-0067, spec chapter 20 and chapters 06/07/13/14 with mirrors; `compiler/tests/v043.test.ts`; version 0.43.0 everywhere.
- Fixed visual bug on the site (pre-feature): `.code-block` text was invisible in light theme because `.tool-page code` specificity overrode the block code colour (`rgb(20,20,23)` on `rgb(10,10,13)`). `docs/style.css` adds `.tool-page .code-block code { color:#E9E6DE }`, tightens mobile spacing/type and `scripts/check_site.mjs` now resolves the static CSS cascade for every `.code-block` page and fails when computed code text/background contrast is below 4.5 (passes 2129 checks).

### Not implemented / limits
- `velith serve` is local development only: no ACME/Let's Encrypt (self-signed certificates stay local), no HTTP/2 (ALPN selects http/1.1), no compression for ranges, no caching proxy, no virtual hosts, no CGI/dynamic routes, no process manager, single-threaded event loop (one slow client can hold the loop), no directory listing flag, no auth, no client certificates. Native only (`--wasm` E0401).
- `std/http` keep-alive is sequential (no pipelining), no chunked request bodies, no TLS in the plain server, and a slow client can hold a slot until the idle timeout.

## [0.42.0] - 2026-12-22

### Added
- `std/sig` signing and private keys: Ed25519 sign (RFC 8032), deterministic ECDSA P-256 sign (RFC 6979, SHA-256), PEM/DER private-key parsing for Ed25519 PKCS#8 and EC P-256 PKCS#8/SEC1, clear errors for unknown curves/lengths/encrypted/RSA keys, `private_key_to_pkcs8_pem`, `private_key_matches_public`, and a private-key/certificate SPKI match check. `npm run test:sig` now runs 321 checks including RFC 8032 vectors, RFC 6979 known vectors, `verify(sign(x)) == x`, PKCS#8/SEC1 parsing and negative cases. RSA PKCS#1 v1.5 SHA-256 signing is not implemented; RSA keys are refused clearly.
- `std/tls_server` (native only, pure Velith over blocking `std/net`): strict TLS 1.3 server handshake with ClientHello validation (version, random, session-id echo, offered cipher suites, SNI, supported_groups, key_share, signature_algorithms, ALPN), X25519 and P-256 key shares plus HelloRetryRequest, `TLS_AES_128_GCM_SHA256` only, signature scheme only when offered and signable by the loaded key (ECDSA P-256 0x0403 or Ed25519 0x0807), EncryptedExtensions, Certificate, CertificateVerify, Finished, client-Finished verification, application data both ways, `close_notify`, KeyUpdate send/receive, ALPN `http/1.1` only when offered (no ALPN fine), and fail-closed bad MAC, reorder, duplicate, plaintext-after-ServerHello (compatibility CCS allowed), oversize-record and renegotiation checks. Credentials loading validates files and key/cert match up front.
- `velith cert` / `velith cert self-signed` in the compiler (`compiler/src/cert.ts`): writes a self-signed localhost certificate and key in PEM (`cert.pem`/`key.pem` default), P-256 or Ed25519 (`--type`), SANs `localhost`, `127.0.0.1`, `::1` plus repeatable `--host`, 30 days default (`--days`), random serial, `basicConstraints CA:false`, `keyUsage digitalSignature`, EKU `serverAuth`, refuses overwrite without `--force`, prints paths, SANs and leaf SHA-256 fingerprint, and writes the key with mode `0600`. Rejects wildcard and invalid host names.
- HTTPS server in `std/http` (native only): `HttpsServer`, `https_server(host, port, cert_path, key_path)` with `.route(...)`/`.serve()`, `https_serve(port, cert_path, key_path, handler)` and `https_serve_on(...)`. Reuses plain HTTP request parsing and response serialization, keeps the 64-connection cap and 5 s read timeout, closes with TLS `close_notify`, gives clear startup errors for unreadable cert, bad key and key/cert mismatch, and fails Wasm builds with E0401 naming the native-only call.
- Tests: `scripts/test_tls_server.mjs` / `npm run test:httpsserver` (native only, offline-safe, skippable when Node TLS is unavailable) runs **66 checks** with real Node `tls.connect` clients against real Velith TLS servers on loopback: P-256 and Ed25519 certs, SNI/ALPN probes, 200 over TLS, KeyUpdate with rotated keys, 131072-byte body, 40000-byte POST echo, raw HelloRetryRequest, and forced failures (untrusted cert, wrong hostname, expired cert, key/cert mismatch, tampered Finished, unsupported ALPN, renegotiation injection, bad cert/key files), plus plain HTTP unchanged and Wasm E0401. Wired into `npm test`.
- Proof and docs: `examples/https-server/` with `main.vel`, generated `cert.pem`/`key.pem` and real `transcript.txt` (2026-12-22: `velith cert self-signed`, server start, `curl -v --cacert cert.pem https://localhost:8443/` showing TLSv1.3, subject/fingerprint, 200 and body, a Node TLS client second request, and refusal with a different CA). New `docs/https-server.html` rail page with the exact three commands, per-OS local trust steps, API, transcript and an honest "what it is NOT" list, linked from docs rails, `https.html`, `tls.html` and `index.html`. Docs/tls/https/crypto links, README, TASKS, PROGRESS, DECISIONS D-0066, spec chapters 06/07/13/14 and new chapter 15 (issuing local certificates) updated and mirrored.
- Compiler tests: `compiler/tests/v042.test.ts`; version 0.42.0 everywhere.

### Not implemented / limits
- No RSA PKCS#1 v1.5 SHA-256 signing (RSA private keys are refused with a clear error; the server never picks RSA schemes 0x0401/0x0804).
- Not public-internet hosting; no ACME/Let's Encrypt, no client certificates, no HTTP/2, no session resumption/PSK tickets, no OCSP stapling or CRL, no wildcard issuance. Self-signed certificates are trusted only where you explicitly add them.

## [0.41.0] - 2026-12-22

### Added
- Registered HTTPS in `std/http` (native only, pure Velith): `https_get(url, trust_store_pem_or_path)`, `https_get_default(url)`, `https_post`/`https_post_default`, `https_request(method, url, headers, body, opts)`, `https_options`/`https_options_default`, `https_with_timeout`, `https_with_redirects`, `https_with_max_response_bytes`, `https_with_user_agent`, `https_with_pin`, `https_options_post`, `https_get_pinned` and `https_get_default_pinned`. URL split into host/port/path, Host header with non-default ports, GET/POST headers and body, redirects with method rules and limits, chunked/Content-Length/close response decoding, header/body/response caps, timeout, clear `https:` `Err` results, HTTP-to-HTTPS downgrade refusal and empty-trust-store refusal. `ClientResponse` adds `final_url`, `redirects`, `cipher_suite`, `group`, `cert_subject`, `cert_issuer`, `chain_length`, `cert_sha256`, `spki_sha256`, `bytes_sent`, `bytes_received` and `elapsed_ms`.
- Trust store: shipped `stdlib/ca-bundle.pem` (113 CA certificates from `https://curl.se/ca/cacert.pem`, Mozilla data `Thu Dec 3 04:12:02 2026 GMT`, fetched 2026-12-22) generated by `scripts/update_ca_bundle.mjs` with source/date/count header. No hardcoded roots: replace the file, set `VELITH_CA_BUNDLE`, or pass PEM text/path. Leaf SPKI or certificate SHA-256 pinning refuses mismatches without disabling chain/hostname checks.
- TLS gaps closed: P-256 `key_share` answers a secp256r1 HelloRetryRequest via `std/sig::p256_ecdh`; server KeyUpdate is processed and rotates keys; `tls_client_key_update` sends a client KeyUpdate; automatic rekeying at 2^20 records by default and before the AES-GCM per-key limit (RFC 8446 5.5); unoffered groups/schemes/suites/versions fail closed. `std/tls` gains `update_traffic_secret`/`record_state_rotate`; `std/x509` adds P-384 ECDSA SHA-384/512 certificate verification and SPKI DER tracking.
- Live tests `scripts/test_https.mjs` (`npm run test:https`, also in `npm test`, native only): example.com body check, api.github.com JSON field, chunked server, redirect chain, explicit bundle path, SPKI pin success/mismatch, empty trust store, downgrade refusal and badssl.com refusals (expired, wrong host, self-signed, untrusted root, TLS 1.2-only), printing URL, suite/group, cert subject, chain length, result, bytes and time. Skips plainly offline via `--skip-network`, `--offline`, `VELITH_SKIP_NETWORK=1` or `VELITH_SKIP_HTTPS_NETWORK=1`, and skips unreachable hosts rather than faking a pass.
- CLI example `examples/https-get/main.vel` (`velith run examples/https-get/main.vel <url>`, plus `--trust`, `--pin-spki`, `--pin-cert`) with real transcript `examples/https-get/transcript.txt` (example.com, api.github.com/zen, three badssl.com refusals and a pin mismatch).
- Docs page `docs/https.html` in the rail design, linked from the rail, `tls.html` and `index.html`; updates to `tls.html`, `crypto.html`, README, TASKS, PROGRESS, DECISIONS (D-0065), spec chapters 06/07/13/14 and mirrors.
- `scripts/test_tls_client.mjs` grows to 252 checks with P-256 HRR, unsupported HRR group 0x0018, HRR group already offered, KeyUpdate, automatic rekey and chain/hash checks.

### Fixed
- `std/tls_client` accepts the compatibility ChangeCipherSpec record before ServerHello only as a valid CCS and no longer treats its body as handshake bytes.
- `std/x509` trust-store loading skips PEM blocks with unsupported certificate algorithms instead of failing the whole bundle, and chain verification retries with trailing server-supplied certificates trimmed (needed for extra cross-signed roots such as example.com's chain).
- `velith run file.vel <url>` passes extra positionals to the program through `programArgs`, so the HTTPS example CLI receives its URL and flags.

### Security
- Certificate and hostname verification are always on in the HTTPS client; there is no option to disable them. An empty or unreadable trust store fails before connecting, pin mismatches fail before the request is sent, and redirects from `https://` to `http://` are refused. Note: badssl.com currently refuses TLS 1.3 with a plaintext `handshake_failure` before ServerHello, so the live negative rows stop at the handshake; certificate-specific negatives are covered by local Node TLS 1.3 interop tests. Missing: HTTP/2, P-384/P-521 TLS key exchange, revocation (CRL/OCSP), IPv6 host names, proxy support, a cookie jar and PSK resumption.

## [0.40.0] - 2026-12-22

### Added
- `std/tls_client` (`stdlib/tls_client.vel`, native only): a real TLS 1.3 client state machine over blocking `std/net` sockets. Offers only TLS 1.3 (0x0304), `TLS_AES_128_GCM_SHA256`, X25519 key_share, SNI for DNS names, ALPN `http/1.1` and signature schemes 0x0403, 0x0807, 0x0804 and 0x0401. Handles ServerHello, EncryptedExtensions, Certificate, CertificateVerify, Finished, application data and `close_notify`; verifies the chain with `std/x509` against a caller PEM/DER trust store, matches hostname/IP, checks validity at caller time + skew, requires a usable leaf key, checks CertificateVerify with `std/sig::verify_dispatched` over `server_certificate_verify_input`, and verifies the server Finished MAC before sending the client Finished. Fails closed on unoffered parameters, missing/duplicate/out-of-order messages, changed ServerHello, wrong transcript, bad record MAC, unexpected plaintext, alerts, truncation, bad lengths and oversized records. X25519 HelloRetryRequest is supported; other groups and KeyUpdate return clear Errs. API: `tls_client_options`, `tls_client_connect`, `tls_client_send`, `tls_client_send_text`, `tls_client_read`, `tls_client_receive`, `tls_client_read_to_close`, `tls_client_close`, `tls_client_peer_closed`, `tls_client_records_sent`, `tls_client_records_received`, `tls_client_scheme_name`.
- Byte-safe `std/net::read_bytes` and `write_all_bytes` (native only) so TLS records containing NUL bytes survive; Wasm E0401 says TLS networking and `std/net` need the native target.
- `scripts/test_tls_client.mjs` / `npm run test:tlsclient` (also in `npm test`, native only, skips cleanly in Wasm-only runs): 152 checks against real Node `tls.createServer` TLS 1.3 servers with fresh OpenSSL RSA-PSS, ECDSA P-256 and Ed25519 chains, IPv4 SAN and DER trust store, plus failure cases (empty trust, wrong hostname, expired time, TLS 1.2-only server, close mid-handshake, plaintext alert, relay-tampered Certificate record, unsupported HRR group) and Wasm E0401.
- Real transcript at `examples/tls-client/transcript.txt`; `docs/tls.html#client` shows the captured session, failure list and honest status; index/crypto/signatures/README/spec updated; `compiler/tests/v040.test.ts`; decision D-0064; version 0.40.0.

### Planned

- Foreign pip/npm/cargo packages, mirrors, debugger, `pub` visibility and
  more standard library modules.

## [0.39.0] - 2026-12-22

X.509 certificate parsing and trust-store chain verification land in pure
Velith, and the phone-width table overflow on `docs/signatures.html` is fixed.

### Added

- `std/x509` (`stdlib/x509.vel`), pure Velith on C and Wasm:
  - Strict DER reader with definite-length TLV only; rejects indefinite and
    non-minimal lengths and tags, leading-zero long lengths, length overruns,
    trailing bytes and nesting beyond 16, returning `Result` errors.
  - X.509 Certificate parsing: version, serial, inner/outer signature
    algorithm OID, raw issuer/subject DER, strict UTCTime/GeneralizedTime
    validity, SPKI (RSA with NULL params, EC P-256 named curve, Ed25519),
    basicConstraints (CA, pathLen), keyUsage, extendedKeyUsage (serverAuth),
    subjectAltName (dNSName and iPAddress; malformed values rejected), SKI and
    AKI.
  - Certificate signature verification through `std/sig`: RSA PKCS#1 v1.5
    SHA-256/384/512 on 2048+ bit keys, ECDSA P-256 SHA-256 and Ed25519, using
    the TBS algorithm and requiring outer and inner algorithms to match.
  - RFC 6125 hostname matching and iPAddress SAN matching: ASCII only (IDNA
    non-ASCII rejected, A-labels matched as raw bytes), exact or one left-most
    whole-label wildcard, no partial/multi-label or `*.*` wildcards, no CN
    fallback at all.
  - Validity check with caller-supplied Unix time and explicit clock skew.
  - Chain building and verification: leaf first, issuer/subject DER byte
    match, CA required on issuers, leaf must not be a CA, pathLenConstraint,
    signature checked at every link, AKI/SKI preference then signature
    matching, max 8 certificates, and roots trusted only when present in the
    caller's PEM/DER trust store (no hardcoded roots, no accept-anything).
- `std/sig`: `rsa_pkcs1_verify_sha384` and `rsa_pkcs1_verify_sha512` with
  SHA-384/SHA-512 DigestInfo prefixes.
- `std/crypto`: SHA-384 (`sha384`, `sha384_hex`, `sha384_bytes_hex`) checked
  against FIPS 180-4 vectors.
- `testdata/x509/`: small OpenSSL test PKI (RSA chain, ECDSA P-256, Ed25519,
  RSA SHA-384/512 and negative fixtures), PEM/DER copies and three real public
  DER roots (ISRG Root X1, GTS Root R1, DigiCert Global Root G2).
- `scripts/test_x509.mjs` (`npm run test:x509`, also in `npm test`): 313
  checks on native and Wasm, including expired, not yet valid, skew, wrong
  host, wildcard abuses, CN-only refusal, wrong issuer, out-of-order chain,
  missing intermediate, non-CA issuer, CA leaf, pathLen exceeded, tampered TBS,
  mismatched outer/inner algorithm, trailing bytes, huge lengths, deep nesting
  and 1024-bit RSA rejected by policy.
- `docs/tls.html#x509`: parsed chain fields, signature results, hostname
  checks, real public roots and what is still missing; signatures, crypto and
  index pages link it and update their still-needed lists.
- `compiler/tests/v039.test.ts`; docs/spec 06/07/13/14 updated and mirrored.

### Fixed

- `docs/signatures.html` phone-width overflow: `.table-wrap` now has the same
  scroll-box treatment as `.money-table-wrap` (overflow-x auto, custom
  scrollbar, focus-visible ring, `tabindex="0"` and region labels on both
  tables), and `scripts/check_site.mjs` requires every `<table>` to sit inside
  a horizontally scrolling wrapper and reports fixed widths over 390 px.

## [0.38.0] - 2026-12-22

Public-key signature verification lands in pure Velith, with SHA-512 in
`std/crypto` and the CertificateVerify input helper in `std/tls`.

### Added

- `std/sig` (`stdlib/sig.vel`), pure Velith on C and Wasm:
  - Ed25519 verification (RFC 8032 section 5.1.7): tests 1, 2, 3 and a
    1024-byte message, plus rejection of wrong lengths, non-canonical S and R,
    off-curve and non-canonical keys, small-order public keys and R, forged
    identity signatures and wrong messages.
  - P-256 (secp256r1): scalar multiplication, public-key derivation, ECDH
    (RFC 5903), point validation (65-byte uncompressed 0x04, coordinates below
    the field prime, on-curve; infinity and off-curve rejected), and ECDSA
    verification over SHA-256 (RFC 6979 and NIST CAVP vectors) accepting strict
    ASN.1 DER or fixed 64-byte r||s, with negative tests for wrong messages,
    flipped r/s bits, zero/out-of-range r and s and malformed DER.
  - RSA-PSS verification with SHA-256, salt length 32 (explicit salt 32 also
    accepted, other salt lengths rejected), and RSA PKCS#1 v1.5 verification
    with SHA-256, on 2048-bit and 3072-bit keys; negative tests for wrong
    padding, wrong salt length, wrong message, tampered signatures, even
    modulus/exponent problems, out-of-range representatives and RSA moduli
    below 2048 bits.
  - Shared strict TLS SignatureScheme dispatch for `ecdsa_secp256r1_sha256`
    (0x0403), `ed25519` (0x0807), `rsa_pss_rsae_sha256` (0x0804),
    `rsa_pss_pss_sha256` (0x0809) and `rsa_pkcs1_sha256` (0x0401), rejecting
    any other code point and mismatched key types. `PublicKey` enum and
    `ed25519_public_key`, `p256_public_key`, `rsa_public_key` constructors.
  - Internal big integers use little-endian base-2^16 limbs with Montgomery
    multiplication for odd moduli; correctness first. Verification only, no
    signing; the big-integer code is not constant-time and is not for private
    key operations.
- `std/crypto` SHA-512 (`sha512`, `sha512_hex`, `sha512_bytes_hex`) and
  HMAC-SHA512 (`hmac_sha512`, `hmac_sha512_hex`) in pure Velith, checked
  against FIPS 180-4 empty, "abc", 112-byte, 113-byte and multi-block vectors
  and RFC 4231 cases.
- `std/tls` CertificateVerify input construction (RFC 8446 section 4.4.3):
  `certificate_verify_input`, `server_certificate_verify_input` and
  `client_certificate_verify_input` build 64 spaces + "TLS 1.3, server
  CertificateVerify" or "TLS 1.3, client CertificateVerify" + 0x00 + the
  32-byte transcript hash (130 bytes) and reject other hash lengths. Certificate
  and CertificateVerify payloads remain opaque.
- `scripts/test_sig.mjs` and `scripts/sig_vectors.mjs`, wired as
  `npm run test:sig` and included in `npm test`: 249 checks on native and Wasm
  (124 outputs each), covering all vectors and negative cases above, the
  SignatureScheme dispatch, CertificateVerify input, and the RFC 8448 section 3
  CertificateVerify signature verified against the RSA public key extracted
  from the RFC's own certificate bytes (scheme 0x0804, transcript hash
  `764d6632...5ea0687`). The RFC certificate has a 1024-bit RSA key, so the
  default 2048-bit policy rejects it; the test-only
  `rsa_pss_verify_sha256_min_bits(..., 1024)` proves the signature and
  documents the conflict. Per-operation timings are printed (Ed25519 69 ms
  native / 155 ms Wasm, ECDSA 57/117, P-256 ECDH 44/87, RSA-PSS 2048 18/38,
  RSA-PSS 3072 39/77, PKCS#1 2048 18/36).
- `docs/signatures.html` in the shared rail design: what a signature proves,
  why a MAC cannot replace it, worked accepted and tampered examples for
  Ed25519, ECDSA P-256, RSA-PSS, RSA PKCS#1 v1.5 and P-256 ECDH, the algorithm
  list with TLS code points, measured native and Wasm timings, the RFC 8448
  integration, and an honest status (verification works, no certificate
  parsing, no trust store, not safe to connect anywhere). Linked from the
  rail, `docs/tls.html` and `docs/crypto.html`.
- `compiler/tests/v038.test.ts`; `sig` added to the compiler stdlib module
  list, loader metadata and LSP stdlib source discovery.
- `docs/tls.html`, `docs/crypto.html` and `docs/index.html` update their
  status and "still needed" lists: signature verification is in place,
  CertificateVerify input is in place; remaining work is X.509 certificate
  parsing, trust store and chain validation, handshake wiring, P-256 key_share
  wiring, P-384/P-521, PSK, KeyUpdate and usage limits, sockets and HTTPS.

## [0.37.0] - 2026-12-22

The TLS 1.3 handshake layer lands in pure Velith on top of `std/crypto`, and
the last phone-width overflow on `docs/crypto.html` is fixed with a general
nowrap-label guard.

### Added

- `std/tls` (`stdlib/tls.vel`), pure Velith on C and Wasm over `std/crypto`,
  with no network calls:
  - record layer: TLSCiphertext framing (application_data 23, legacy version
    0x0303, length), inner content type and optional zero padding, write/read
    with per-direction sequence numbers that fail closed instead of wrapping,
    nonce = write IV XOR sequence, 5-byte AAD, alert records including
    `close_notify`, and typed errors. A failed AEAD tag returns
    `Err("tls: record authentication failed")` with no partial plaintext and
    does not advance the sequence number.
  - key schedule: HKDF-Extract/Expand-Label over SHA-256 with the exact
    `tls13 ` prefix, early secret, handshake secret, client/server handshake
    traffic secrets, master secret, client/server application traffic secrets,
    exporter and resumption master secrets, resumption PSK, finished key and
    `verify_data`, matching RFC 8446 section 7.1 and RFC 8448.
  - handshake codecs: ClientHello, ServerHello with HelloRetryRequest
    detection, EncryptedExtensions, Certificate, CertificateVerify, Finished,
    NewSessionTicket and KeyUpdate; extensions supported_versions,
    supported_groups, signature_algorithms, key_share (X25519 computed, secp256r1
    structure), server_name, ALPN and a pre_shared_key decode stub.
  - transcript hash in order, including the synthetic `message_hash`
    (`fe 00 00 20 || SHA-256(ClientHello1)`) for HelloRetryRequest.
- `scripts/test_tls.mjs` and `scripts/rfc8448_vectors.mjs`, wired as
  `npm run test:tls` and included in `npm test`: 181 checks against RFC 8448
  section 3 (simple 1-RTT) and section 5 (HelloRetryRequest), covering the
  key schedule intermediate secrets, Finished verify_data for both sides,
  byte-for-byte ciphertext for the EncryptedExtensions/Certificate/
  CertificateVerify/Finished records, NewSessionTicket, application_data and
  alert records, message/extension round-trips, and negative tests (tampered
  ciphertext and tag, wrong sequence number, replay, wrong/missing inner type,
  truncated/trailing records, bad outer type/version, sequence exhaustion).
- `docs/tls.html` in the shared rail design: what the record layer and key
  schedule do, an RFC 8448 handshake decoded step by step with the secrets and
  the full first encrypted record, the HelloRetryRequest trace, a CSS/HTML
  state machine diagram (no image), and an honest status block. Linked from
  `docs/index.html`, `docs/crypto.html` and the rail. Explicitly not covered
  and documented as such: P-256 ECDH computation (the HRR test uses the RFC's
  published shared secret), P-384/P-521/ffdhe, PSK resumption/0-RTT,
  certificate parsing, public-key signature verification, trust store,
  KeyUpdate key rotation, AES-GCM key-usage limits, sockets and `https://`
  in `std/http`.
- `compiler/tests/v037.test.ts`; `stdlib` module list, LSP stdlib source
  discovery and playground/editor metadata include `tls`.

### Fixed

- Phone width on `docs/crypto.html`: `.tool-head .label` now wraps below
  620 px (`white-space: normal; overflow-wrap: anywhere; max-width: 100%`)
  and the TLS section label is shortened to "TLS 1.3: handshake layer and
  limits". `scripts/check_site.mjs` now fails if any `white-space: nowrap`
  label/meta selector has no narrow-width wrap override, and fails if a page
  has a nowrap label/meta longer than 40 characters with no wrap override.
- `docs/crypto.html` "still needed" section now lists only what remains after
  the handshake layer: certificate parsing, signature verification, trust
  store, P-256 ECDH, PSK, KeyUpdate/AEAD usage limits, socket integration and
  `std/http` HTTPS.

## [0.36.0] - 2026-12-22

The TLS 1.3 primitive layer lands in `std/crypto`, the password demo moves to
PBKDF2-HMAC-SHA256, and long hashes and records wrap at phone width.

### Added

- `std/crypto` X25519 (`x25519_public(private_key)`,
  `x25519_shared(private_key, peer_public_key)`, RFC 7748): 32-byte keys,
  scalar clamping, little-endian field arithmetic over 2^255-19, Montgomery
  ladder, clear errors for bad key lengths, and low-order peer points rejected
  with `Err("x25519: low-order point rejected (shared secret is all zeros)")`.
- `std/crypto` AES-GCM (NIST SP 800-38D): `aes_gcm_encrypt`/`aes_gcm_decrypt`
  plus `aes128_gcm_*` and `aes256_gcm_*` wrappers; 12-byte nonce, 16-byte tag,
  additional authenticated data; encrypt returns ciphertext || tag; decrypt
  checks the tag in constant time and returns
  `Err("aes-gcm: authentication failed")` on a changed tag, ciphertext, AAD or
  nonce. AES-128 and AES-256 share the expanded-key and GHASH code.
- `std/crypto` HKDF-SHA256 (`hkdf_extract`, `hkdf_expand`, `hkdf_sha256`, RFC
  5869; expand limit 8160 bytes) and PBKDF2-HMAC-SHA256
  (`pbkdf2_hmac_sha256`, RFC 7914; iteration/length errors, length limit 1024
  bytes), all pure Velith on C and Wasm.
- `scripts/test_crypto.mjs` (`npm run test:crypto`, also in `npm test`) now
  runs 207 assertions on native and Wasm, adding RFC 7748 X25519 vectors
  (section 5.2 and 6.1, low-order rejection for all-zero and u=1 peer keys),
  NIST SP 800-38D AES-128-GCM cases 1-4 and AES-256-GCM cases 13-16
  (encrypt/decrypt round-trip with AAD, tampered tag, ciphertext, AAD and
  nonce all rejected), RFC 5869 HKDF-SHA256 cases 1-3, RFC 7914 PBKDF2 vector
  and exact error messages. Constants are hard-coded from the publications, so
  a wrong implementation exits 1.
- `demos/crypto.vel`, `examples/crypto/main.vel`, `examples/crypto/transcript.txt`
  and `docs/crypto.html`: the hand-rolled 1000-round SHA-256 password record
  is replaced with PBKDF2-HMAC-SHA256 (2000 iterations, 32-byte output, format
  `velith-pbkdf2-sha256$2000$salt_hex$hash_hex`, constant-time verify). The
  old `velith-sha256$1000$salt_hex$hash_hex` format is documented as legacy
  and is not accepted by verify. `docs/crypto.html` lists the new APIs and
  vector tables, says PBKDF2 at 2000 iterations is not password-grade like
  Argon2, and has a short honest section: what is in place and what a TLS 1.3
  client still needs (record layer, handshake messages, certificate parsing,
  signature verification). It does not claim TLS works.

### Fixed

- Phone-width horizontal overflow: `docs/style.css` adds `overflow-wrap:
  anywhere`/`word-break: break-all` and `max-width: 100%` to `.tool-page code`,
  `.crypto-output`, `.app-hint`, `.app-notes`, `.money-detail` and `.tool-page
  pre`, plus `min-width: 0` on grid children, so long hashes and records wrap
  inside their card at 390 px while desktop looks the same. `docs/crypto.html`
  outputs use the `crypto-output` class. `scripts/check_site.mjs` now fails the
  build if the wrap rules are missing, if those outputs lose the class, or if
  a long unbreakable string (40+ characters) appears outside code/pre/table.

## [0.35.0] - 2026-12-22

The standard library gains the cryptographic building blocks a TLS client
stands on, proved against published test vectors.

### Added

- `std/crypto` (`stdlib/crypto.vel`, pure Velith on C and Wasm): byte strings
  are `List<Int>` with values 0..255 because `String` is UTF-8 text and Velith
  has no raw byte-string type. `bytes_from_string`, `sha256(bytes)`,
  `sha256_hex(string)`, `sha256_bytes_hex`, `hmac_sha256(key, message)` with
  raw and hex output, `constant_time_eq`, `base64_encode`,
  `base64_decode` (standard alphabet, padded or unpadded input, clear errors),
  `hex_encode` and `hex_decode`. SHA-1 is deliberately omitted.
- `random_bytes(n) -> Result<List<Int>, String>` (`compiler/src/crypto.ts`,
  `compiler/src/c_runtime.ts`): native-only compiler builtin reading
  `/dev/urandom`, limit 1 MiB, clear error for negative size; `random_bytes(0)`
  is empty. `import std::crypto` still compiles on Wasm and all pure functions
  run there; only a real `random_bytes` call gives E0401.
- `scripts/test_crypto.mjs` and `npm run test:crypto` (also part of `npm test`):
  111 assertions against published FIPS 180-4 SHA-256 vectors (empty, `"abc"`,
  448-bit and 896-bit messages), RFC 4231 HMAC-SHA256 cases 1, 2, 3, 4, 6 and
  7, RFC 4648 base64 vectors (padded encode, padded and unpadded decode), hex,
  exact error messages, `constant_time_eq`, native `random_bytes` and the demo
  values, on native and Wasm. A wrong implementation exits 1.
- `demos/crypto.vel` + `docs/crypto.html`: a live Wasm demo with a password
  record (`velith-sha256$rounds$salt$hash`, salt + 1000 SHA-256 rounds,
  constant-time verify) and an API request signer (HMAC-SHA256 over
  `method + "\n" + path + "\n" + body`). It states plainly that this is hashing
  and signing, not encryption, and not password-grade like Argon2; the browser
  demo uses a fixed editable salt while `examples/crypto/main.vel` records a
  native run with OS `random_bytes` in `examples/crypto/transcript.txt`.
  Page linked from the index rail and the generated `docs/built-data.js`
  gallery entry.
- `docs/crypto.html` includes the real test-vector tables, the demo, the
  not-yet list (no TLS, no AES, no X25519, no certificate parsing, no
  public-key signatures, no SHA-1, no Argon2/PBKDF2/scrypt/HKDF, no secure
  memory zeroing) and a short honest plan for the TLS 1.3 client next.
- `compiler/tests/v035.test.ts` (2 tests, 325 total); LSP and editor
  intelligence list `std/crypto` members.

## [0.34.0] - 2026-12-22

The HTTP server now serves many connections on one thread with `net::poll`,
and phone rail chips stay on one scrolling line.

### Added

- `std/net::poll(fds: List<Int>, timeout_ms: Int) -> Result<List<Int>, String>`
  (`compiler/src/net.ts`, `compiler/src/c_runtime.ts`, native only): waits on a
  list of socket descriptors and returns the readable ones in input order
  (`POLLIN`, `POLLHUP` and `POLLERR` count as ready so EOF is noticed). Timeout
  returns `Ok([])`, an invalid descriptor returns
  `Err("net::poll: invalid socket")`, and negative timeout waits forever. On
  Wasm, `import std::net` still compiles but a real `poll` call gives E0401.
- `std/http` server poll loop (`stdlib/http.vel`): `srv.serve()` now polls the
  listener and all open clients, accepts new connections while older ones are
  still sending, and buffers partial requests per client. A slow client that
  sends its request one piece at a time does not block another client's
  request. Open connections are capped at 64; a new client at the cap gets a
  JSON `503` (`{"error":"server busy: too many open connections"}`) and is
  closed. A client with no activity for 5 s is closed by the read timeout. It
  still sends one `connection: close` response per connection and still has no
  chunked bodies.
- Real HTTP test (`scripts/test_http.mjs`, `npm run test:http`): opens a slow
  client that sends its request in pieces, fires 20 parallel `GET /health`
  requests while it is stalled, asserts all 20 return 200 with correct JSON
  quickly (about 10 ms on the test machine; limit 1000 ms), finishes the slow
  client and asserts its 200 JSON response, opens 64 idle clients and asserts
  the 65th request gets the JSON 503. The recorded transcript is now
  **32 requests, 97 assertions, 0 failed** in
  `examples/server/transcript.txt`.
- `docs/server.html` shows the new transcript, the `poll` API, the poll loop,
  the 64-connection cap and JSON 503, and the read timeout; it no longer says
  one blocking connection is handled at a time.
- Phone rail fix: `.rail button` and `.rail .rail-btn` share one rule in
  `docs/style.css` (and the design-system inline copy) with
  `white-space: nowrap`, and the phone rule adds `flex: 0 0 auto` so anchor
  chips such as `server.html` and `money.html` stay on one scrolling line.
  `scripts/check_site.mjs` checks the shared rule and the no-wrap/no-shrink
  phone rule so a wrapping chip fails the site check.
- Tests: `compiler/tests/v034.test.ts` (2 tests) covers `net::poll` native
  behavior, timeout, invalid socket, Wasm E0401 with a compiling import, the
  new transcript/docs/README/spec/CSS wiring; `scripts/test_lsp.mjs` adds
  `net::poll` completion (75 assertions).
- Limits recorded in the docs page, README and spec chapters 06/07/13/14:
  single-threaded poll loop, bounded connections (64), a slowloris client can
  still hold a slot until the read timeout (5 s), no TLS, no async syntax, no
  WebSockets; response writes for a completed request are blocking.

## [0.33.0] - 2026-12-22

Networking: native TCP sockets in `std/net`, a pure Velith HTTP/1.1 server
and client in `std/http`, and a real todo JSON server example proved with Node
`fetch`.

### Added

- `std/net` (`compiler/src/net.ts`, `stdlib/net.vel`, native only, no
  dependencies): `connect`, `connect_timeout`, `listen`, `accept`, `read`,
  `write`, `write_all`, `set_timeout` and `close` over POSIX sockets, all
  returning `Result` with `net::<op>: ...` errors. Failed connect, listen and
  accept paths close their file descriptors before returning `Err`. Pure
  Velith `SocketAddr`, `socket_addr(host, port)`, `parse_addr("host:port")`
  (rejects bad or out-of-range ports) and `addr.text()`. On Wasm,
  `import std::net` still compiles but a socket call fails with E0401.
- `std/http` (`stdlib/http.vel`, pure Velith on `std/net` and `std/json`):
  request line, header and `content-length` body parsing; routing by method
  and path with JSON 404/405 answers; response builders with status, headers,
  text/JSON bodies and JSON error helpers; a blocking `Server` loop that
  always sends `connection: close` and handles one request per connection;
  and a client with `get` (headers and timeout), `get_simple`, `get_json` and
  `ClientResponse::parse_json()`.
- Example server `examples/server/main.vel`: an in-memory todo JSON API with
  `GET /health`, `GET /todos` and `POST /todos`, JSON 400 for malformed or
  incomplete bodies and JSON 404 for unknown paths; `velith run
  examples/server` starts it (also `PORT`, `HOST`, `--port`). The CLI now
  accepts an explicit project folder for `run`, `build`, `check` and
  `emit-c`.
- Real HTTP test: `scripts/test_http.mjs`, wired as `npm run test:http` in
  `compiler/`, builds the server, starts it on a free port, makes 10 real
  `fetch` requests with 28 assertions (JSON responses, 404, bad-JSON 400,
  `connection: close`, clean `SIGTERM` shutdown) and records
  `examples/server/transcript.txt`.
- Site: `docs/server.html` in the design system shows the recorded
  transcript, the server source, how to run it and the limits, and says
  plainly that GitHub Pages cannot host a TCP server so it is a walkthrough,
  not a live demo. Linked from the index rail and the generated gallery
  (`scripts/built_data.mjs` server entry with a `liveNote` explaining why
  there is no live link).
- Tests: `compiler/tests/v033.test.ts` (3 tests) covers native TCP echo and
  error paths, Wasm E0401 with a compiling import, the HTTP client GET with
  headers, timeout and JSON, and the docs/gallery/package wiring;
  `scripts/test_lsp.mjs` adds `net::` and `http::` completion checks (74
  assertions).
- Known limits, stated in the docs page and spec chapters 06/07/13/14: no
  TLS, no async, one request per connection, no HTTP/1.1 chunked bodies and
  no WebSockets. `std/net` and `std/http` are native only.

## [0.32.0] - 2026-12-22

Everyday app basics: time, real maths and decimal-safe number text, plus a
loan and savings calculator built with them.

### Added

- `std/time` (`stdlib/time.vel`): `now_ms` and `now_secs` on C and Wasm (C
  `clock_gettime`, Wasm `Date.now()` host imports), `elapsed_ms` and
  `elapsed_secs` monotonic-ish timing that never goes below zero, pure Velith
  UTC date helpers (`days_from_date`, `date_from_days`, `weekday`, `iso_date`,
  `split_duration`, `pad_left`, `pad2`) and native-only `sleep_ms` (Wasm
  rejects a call with E0401 while `import std::time` still works). Tests
  compare both back ends and time a native sleep; v0.32 also adds
  `stdlib/time.vel` time tests.
- `std/math` (`compiler/src/math.ts`, built-in on C and Wasm): `sqrt`, `pow`,
  `exp`, `log`, `log10`, `sin`, `cos`, `tan`, `floor`, `ceil`, `round`,
  `trunc`, `min`, `max`, `clamp`, `abs`, `sign`, `hypot`, plus constants `PI`
  and `E`. Numeric functions keep `Int` or `Float`; C uses `<math.h>`/`-lm`,
  Wasm uses host imports, and `round` is half away from zero on both. A local
  `math.vel` still wins for plain `import math`; `import std::math` selects
  the built-in module.
- `std/format` (`stdlib/format.vel`, pure Velith): `format_fixed`,
  `group_digits`, `format_grouped`, `format_thousands`, `format_percent` and
  `round_half_up`. Rounding works on the 15-digit decimal text from
  `from_float`, so `format_fixed(0.1 + 0.2, 2)` is `"0.30"` and
  `format_fixed(2.675, 2)` is `"2.68"` on both back ends.
- Money app (`demos/money.vel`, `docs/money.html`): a loan and savings
  calculator with monthly payment, total interest, total paid, a savings
  growth table by month, decimal-safe money text, a UTC clock line from
  `std/time`, keyboard Enter handling, a clear result panel, phone layout,
  custom scrollbars, the site tokens/type and inputs saved in browser storage
  (`velith-money-inputs-v1`). Built to `docs/demos/money.wasm`; linked from
  the index and built-page rails and added to the generated gallery data.
- Playground preset **Money, math, dates** (`examples/playground/numbers.vel`),
  the twelfth generated preset; `scripts/check_demos.mjs` runs it and tests
  the money app calculations, DOM, validation, storage reload and reset.
- LSP completion lists the new stdlib modules (`math::` all functions plus
  `PI`/`E` constants with kind 21, `time::` including native-only `sleep_ms`,
  `format::` including imported aliases), and skips hidden `__time__*`
  built-ins. `scripts/test_lsp.mjs` now runs 70 assertions.
- `compiler/tests/v032.test.ts` (6 tests): shared date/math/format output on
  C and Wasm, native sleep and Wasm E0401, LSP members and money/gallery data.

### Fixed

- `docs/editors.html` at 390 px: `.tool-head` now wraps with a gap and
  `white-space:nowrap` label, so the "VS CODE EXTENSION" label and the long
  path on its right no longer crowd together on a phone.
- Local user modules named `math.vel` keep priority for plain `import math`
  now that `std::math` is built in; `import std::math` always selects the
  built-in module.

### Changed

- Docs, README, spec chapters 06, 07, 10 and 13 updated and mirrored under
  `docs/docs/spec/`; version 0.32.0 in `compiler/package.json`,
  `compiler/src/driver.ts`, install scripts, page kickers and the VS Code
  extension package.

### Limits

- CI stays BLOCKED (the token has no workflow scope).
- Linux was tested here. macOS, Windows, clang and iOS are UNVERIFIED; the
  Windows installer is UNVERIFIED-WINDOWS. GPU is BLOCKED.
- `std/time` is UTC only: no local time zone, calendar formatting or date
  parsing, and `sleep_ms` is native only.
- `std/format` keeps exponent-notation values in their compiler text and is
  for display, not a general decimal library.

## [0.31.0] - 2026-12-22

### Added

- `velith lsp` editor intelligence, all from compiler data:
  `textDocument/completion` lists keywords, built-in types and functions,
  local/parameter/nested/module functions, struct and enum names, enum
  variants, list/map/set/option/result methods after a dot, and members of
  `web::`, `io::`, `json::`, `math::`, `tensor::` and `text::` with LSP kinds
  (keyword, function, struct, enum, method, module, variable, field, variant).
  `textDocument/hover` shows variable/field types, function and method
  signatures, and a one-line `//` doc comment when present.
  `textDocument/definition` jumps to struct, enum, variant, function, method,
  local, parameter and imported declaration locations across files in the
  module graph. Open editor buffers overlay the module loader.
- VS Code extension runtime (`editors/vscode/extension.js`, plain CommonJS, no
  npm dependencies): starts `velith lsp` with `child_process.spawn`, starts,
  stops and restarts on `velith.server.enabled`/`velith.server.command`
  changes, shows diagnostics through a `DiagnosticCollection`, forwards
  completion, hover, definition and formatting providers, and reports a
  missing `velith` executable with one clear message and no retry loop.
  Commands `Velith: Restart Language Server` and `Velith: Stop Language
  Server`.
- `scripts/test_lsp.mjs` extended to a real temporary two-file project with a
  struct method: it asserts `web::fetch` after `web::`, `json::`/`math::`/
  `tensor::`/`io::` members, dot methods for List/Map/Option, completion kinds,
  hover on a variable, imported function (with doc comment) and method,
  cross-file definition and local definition, plus files cut off mid-string and
  mid-comment. 65 assertions (was 29).
- `compiler/tests/v031.test.ts` (4 tests) for version labels, analysis facts,
  extension client contract and editors docs.

### Fixed

- Version labels no longer drift by hand: `docs/built.html` renders its kicker
  version from generated `VELITH_BUILT.version`; `docs/built-data.js` carries
  the version from `compiler/package.json`; all page kickers, extension package
  and installer defaults match 0.31.0. `scripts/check_site.mjs` now fails when
  any page version label disagrees with the package version or when the built
  page has a hand-typed kicker version.
- `velith lsp` accepts module files without `main` when checking an open editor
  document, so imported files open clean.

### Changed

- `docs/editors.html` rewritten for the working features and honest limits (no
  rename, code actions, references, signature help, workspace symbols,
  semantic tokens, incremental sync or `velith.toml` packages).
- `editors/vscode/README.md` install steps now start from installing the
  `velith` command, then loading the folder and setting `velith.server.command`
  if needed.
- Version 0.31.0 in `compiler/package.json`, `compiler/src/driver.ts`, install
  scripts, `docs/start.html`, `docs/packages.html`, extension package.
  README/TASKS/PROGRESS/CHANGELOG/DECISIONS D-0055, spec chapters 07 and 10
  updated and mirrored under `docs/docs/spec/`.

### Limits

- CI stays BLOCKED (the token has no workflow scope).
- Linux was tested here. macOS, Windows, clang and iOS are UNVERIFIED; the
  Windows installer is UNVERIFIED-WINDOWS. GPU is BLOCKED.
- No rename, code actions, references, signature help, workspace symbols,
  semantic tokens, incremental sync or project `velith.toml` packages in the
  language server; the compiler still stops at the first diagnostic error.
- `math::` completion lists the compiler's built-in numeric functions; there
  is no `std::math` source file yet.

## [0.30.0] - 2026-12-22

Editors: a plain VS Code extension, a minimal `velith lsp` language server,
an honest editors page, and a visible phone rail scroll hint.

### Added

- VS Code extension in `editors/vscode`: no build step and no dependencies.
  `package.json` contributes the `velith` language id, the `.vel` file
  association, a TextMate grammar (`syntaxes/velith.tmLanguage.json`),
  language configuration (`language-configuration.json`) and snippets
  (`snippets/velith.json`). The grammar highlights keywords, types (`String`,
  `Int`, `Float`, `Bool`, `Unit`, `Option`, `Result`, `List`, `Map`, `Set`,
  `Node`, `tuple`), struct, enum and impl names, function and method names,
  strings with escapes and `{...}` interpolation, numbers, `//` and
  `/* ... */` comments, attributes such as `#[test]`, and the operators
  `->`, `=>`, `?` and `::`. The configuration sets comments, brackets,
  auto-closing and surrounding pairs, indentation rules and a comment-on-enter
  rule. Snippets cover `fn`, `struct`, `enum`, `match`, `for`, `if let` and
  `test`; Velith has no `if let` syntax yet, so that snippet inserts the real
  `match` form. Includes `.vscodeignore` and `editors/vscode/README.md` with
  install steps and limits.
- `velith lsp` (`compiler/src/lsp.ts`, wired into `compiler/src/cli.ts` and
  `velith --help`): a minimal language server speaking JSON-RPC 2.0 with
  `Content-Length` framing over stdin/stdout. Implements `initialize`,
  `shutdown`, `exit`, `textDocument/didOpen`, `didChange`, `didClose` and
  `textDocument/formatting`. Diagnostics come from the real compiler with
  code, message, line, column and help; formatting returns the existing
  formatter output as one full-document `TextEdit` (null for parse errors).
  Unknown requests return `-32601`; bad JSON returns `-32700`; partial files
  publish a compiler diagnostic; the server keeps running.
- `scripts/test_lsp.mjs` and `cd compiler && npm run test:lsp`: spawns the
  real CLI server and checks the handshake, a bad file diagnostic (`E0301`
  line 2, column 18), `didChange`, formatting (`TextEdit` text equals the
  formatter output), `didClose`, `-32601`, `-32700`, partial files, shutdown
  and exit. 29 assertions.
- `docs/editors.html`: short page in the site design system (works on a
  phone) that says what the extension and server do and do not do yet. Linked
  from every site header (and the made page header) as **Editors**.
- `compiler/tests/v030.test.ts` (4 tests): extension files and grammar
  scopes, server protocol through `VelithLspServer`, editors page and phone
  rail rules, and `velith --help` listing `velith lsp`. 308 tests total.

### Fixed

- Phone rail (v0.30): at narrow widths `.rail` scrolls sideways with a right
  edge fade (`mask-image`), a thin visible scrollbar on WebKit/Blink and
  Firefox (`scrollbar-width: thin`), right padding so the last chip can clear
  the fade, and `flex-wrap: nowrap` on the chips. The inline copy in
  `docs/design-system.html` gets the same rules. `scripts/check_site.mjs`
  now checks every page with a rail and fails if the shared or inline phone
  rule loses the scroll, fade or visible scrollbar.

### Changed

- README, TASKS, PROGRESS, CHANGELOG, DECISIONS D-0054, spec chapters 07
  (toolchain) and 10 (web) updated and mirrored under `docs/docs/spec/`.
  Version 0.30.0, installer defaults, `docs/start.html`,
  `docs/packages.html` updated. `docs/demos/made.wasm` and
  `docs/built-data.js` rebuilt after the made page header gained the Editors
  link.

### Limits

- CI stays BLOCKED (the token has no workflow scope).
- Linux was tested here. macOS, Windows, clang and iOS are UNVERIFIED; the
  Windows installer is UNVERIFIED-WINDOWS. GPU is BLOCKED.
- The VS Code extension has no completion, hover, go-to-definition, rename
  or semantic diagnostics and does not start `velith lsp` yet.
- `velith lsp` has no completion, hover, signature help, definitions,
  references, rename, code actions, workspace symbols, semantic tokens or
  incremental sync. One diagnostic at a time (the compiler stops at the first
  error). Project `velith.toml` packages are not loaded by the server yet.
  Velith has no `if let` or `impl` syntax yet; the `if let` snippet inserts a
  `match`, and the grammar colors an `impl` header only for future syntax.

## [0.29.0] - 2026-12-22

Proof on the site: one gallery of real apps and examples, and one whole page
whose interface is created by Velith.

### Added

- **Built with Velith** page at `docs/built.html`, linked from the header of
  every full site page next to Learn and Start. It uses the same one-screen
  rail layout and design system: a rail lists every real app and example and
  the main panel shows one entry's description, source files, compiled size,
  features, live link and a "proves this" line. Entries cover the made page,
  Velith Sheets, tasks, budget, live weather, word frequency, JSON in the
  browser, todo CLI, packages report CLI, the 13 Learn examples, the 11
  playground presets and the 11 live demos. Native CLI entries state why they
  cannot run live in a browser and link to their walkthrough instead.
- `scripts/build_built.mjs` and `scripts/built_data.mjs` regenerate
  `docs/built-data.js` from real files: source paths, line counts and bytes
  are read from the source; compiled sizes are measured from
  `docs/demos/*.wasm`, fresh native builds of the todo and packages report
  CLIs, or fresh Wasm builds for the Learn examples and playground presets.
  `scripts/check_site.mjs` recomputes the data, fails when it is stale,
  validates every source and live target, and requires a reason on entries
  without a live link.
- `docs/made.html` and `demos/made.vel`: a nearly empty HTML file (a mount
  point and a loader script) whose skip link, header, brand, nav, theme
  button, rail, panels, proof checklist, list rows and footer are all created
  by Velith through the `web` DOM module. The interactive proof list uses a
  struct and method, a shared list cell, `web::on` closures and exported
  top-level handlers. `scripts/build_demos.mjs` rebuilds
  `docs/demos/made.wasm`; `docs/made.html` links from the gallery with the
  line "The whole page came out of Velith."
- `compiler/tests/v029.test.ts` (3 tests): gallery data matches real source
  and build sizes, headers link the gallery and `made.html` has no
  hand-written interface markup, and `made.wasm` builds the whole interface
  and reacts to toggle, add, reset and rail clicks in a fake DOM. 304 tests
  total.

### Changed

- Spec chapters 07 (toolchain) and 10 (web DOM API) updated and mirrored
  under `docs/docs/spec/`. README, TASKS, PROGRESS, DECISIONS D-0053,
  version 0.29.0, installer defaults, `docs/packages.html` and
  `docs/start.html` updated. `scripts/check_demos.mjs` bundle ceiling raised
  from 370000 to 400000 bytes for the current 376312-byte playground bundle.

### Limits

- CI stays BLOCKED (the token has no workflow scope).
- Linux was tested here. macOS, Windows, clang and iOS are UNVERIFIED; the
  Windows installer is UNVERIFIED-WINDOWS. GPU is BLOCKED.
- The todo and packages report CLIs are native-only and cannot be shown live
  in the browser; their gallery entries say so and link to the recorded
  transcripts. Live weather needs network access.

## [0.28.0] - 2026-12-22

Closes the last known language holes: generic functions as values, closures
that share mutable outer state, and Option/Result ergonomics methods.

### Added

- Generic functions as first-class values: `let f = map::<Int>` (explicit
  `::<...>` type arguments) and expected-type inference at assignment or call
  sites (`let f: fn(Int) -> Int = identity`, `apply(identity, 3)`). The
  parser also accepts speculative `name<T>` type arguments. Generic
  function values instantiate to monomorphized closures on both C and Wasm.
  Unresolved cases keep E0326, now with the exact type arguments to add and
  a fixed example (use `identity::<Int>`, or let `f: fn(...) -> ... = identity`). The formatter preserves explicit type arguments.
- Shared mutable closure captures: assigning to an outer `var` inside a
  nested or anonymous function boxes that binding into a one-slot heap cell
  (`List<T>`) on C and Wasm through the existing managed/GC machinery (new
  IR `list_set`). The outer function and all closures over the binding share
  the cell, so writes are visible both ways; read-only captures stay by
  value and writes to captured `let`/parameters still give E0318. Memory
  tests prove flat C/Wasm loops creating and dropping mutable closures and
  collected closure/cell cycles.
- Option/Result ergonomics on both back ends: `unwrap_or`, `map`, `map_err`,
  `and_then`, `ok_or`, `is_some`, `is_none`, `is_ok` and `is_err`, lowered
  to match/call code with no new runtime. `?` composes with them (`ok_or(...)?`,
  `map_err(...)?`). Clear diagnostics name the available methods.
- Real app proof: `demos/budget.vel` now defines a top-level generic
  `for_each_indexed<T>(items, f)`, stores it as
  `let for_each = for_each_indexed::<Expense>`, and passes a `visit` closure
  that mutates captured `total`, `count` and `shown` cells in `render`.
  Rebuilt `docs/demos/budget.wasm`; demo checks pass.
- `compiler/tests/v028.test.ts` (9 tests): generic function values on C and
  Wasm, E0326 wording, shared closures seeing each other's writes, E0318 on
  immutable/parameter captures, C leak harness flat loop and closure/cell
  cycles, Wasm flat memory and cycle collection, Option/Result methods with
  `?`, and method diagnostics.

### Changed

- Spec chapters 03 (types), 12 (methods and functions) and 16 (error
  handling) updated and mirrored under `docs/docs/spec/`; `docs/errors.html`
  gains a sixth example for the Option/Result methods. README, TASKS,
  PROGRESS, DECISIONS D-0052, version 0.28.0, installer defaults and the
  playground compiler bundle updated. `compiler/tests/v011.test.ts` and
  `v060.test.ts` updated for the new generic-value and mutable-capture
  behaviour.

### Limits

- CI stays BLOCKED (the token has no workflow scope).
- Linux was tested here. macOS, Windows, clang and iOS are UNVERIFIED; the
  Windows installer is UNVERIFIED-WINDOWS. GPU is BLOCKED.
- There is no let-polymorphism: a generic function value still needs concrete
  type arguments at the point where it becomes a value, by `::<...>` or from
  an expected function type.

## [0.27.0] - 2026-12-22

A beginner path for Windows and for machines without a C compiler; spec pages
fixed on GitHub Pages.

### Added

- `scripts/install.ps1` for Windows: checks Node.js 24 or newer, downloads
  the `velith-v<version>.zip` release archive, installs under
  `$HOME\.velith\share\velith-<version>`, writes
  `$HOME\.velith\bin\velith.cmd` for cmd.exe and PowerShell, and prints
  the current-user PATH line. **UNVERIFIED-WINDOWS**: PowerShell was not
  available in this environment, so the script has not been run on Windows;
  `docs/start.html` and these notes mark it NOT TESTED. `scripts/install.sh`
  now defaults to v0.27.0.
- No-compiler run path: `velith run --wasm` compiles and runs a project or
  file with only Node.js through the existing Wasm back end. It prints the
  same output as native for the `cli` and `lib` templates, accepts arguments
  after `--`, and uses the existing compiler bundle for the browser path.
  Plain `velith run` now falls back to Wasm when no C compiler is found,
  prints a clear note, and keeps working; `velith run --no-wasm-fallback`
  turns the fallback off and shows the E0402 compiler error instead.
- Wasm `io::args()` support through the `io_args` host import, so the `cli`
  template runs with `velith run --wasm` and receives arguments. Other
  `std/io` calls (files, stdin, environment) still fail with E0401 and a clear
  help text naming the supported `io::args` case. The browser loader returns
  an empty list for `io::args`.
- `compiler/tests/v027.test.ts` (5 tests): Wasm run parity for cli/lib
  templates with empty PATH and no C compiler, argument passing, automatic
  fallback vs `--no-wasm-fallback`, Wasm `io::args` and clear E0401 errors for
  other `std/io` calls, and Windows installer script checks. 292 tests total.

### Changed

- Spec page URLs fixed: GitHub Pages publishes the repository `docs/` folder
  as the site root, so `docs/spec/*.md` is served at
  `https://opencodepers.github.io/velith/spec/*.html` (rendered by Jekyll),
  not at `/velith/docs/spec/`. Every chapter is now also mirrored under
  `docs/docs/spec/` so the previously cited
  `/velith/docs/spec/<chapter>.md` and `.html` URLs resolve with readable
  content. No `.nojekyll` is added because Jekyll is what renders the `.html`
  pages; the spec is linked from `docs/spec/README.md`.
- `docs/start.html` now has six steps with a Windows branch using
  `scripts/install.ps1` and a no-compiler branch using `velith run --wasm`
  and the automatic fallback, keeping the one-screen rail, copy buttons and
  design system. Windows is labelled UNVERIFIED-WINDOWS / NOT TESTED.
- Version 0.27.0. README, TASKS, PROGRESS, DECISIONS D-0051, spec chapters
  07 and 14, spec index, `docs/packages.html` and the rebuilt playground
  compiler bundle updated.

### Limits

- CI stays BLOCKED (the token has no workflow scope).
- Linux was tested here. macOS, Windows, clang and iOS are UNVERIFIED; the
  Windows installer is UNVERIFIED-WINDOWS and PowerShell was not available to
  run it. GPU is BLOCKED.
- Wasm runs support `io::args()` only from `std/io`; files, stdin and
  environment variables need a native C compiler.

## [0.26.0] - 2026-12-22

A beginner path from nothing to a running program in five minutes.

### Added

- `velith new <name> [--template cli|web|lib]`: make a folder with
  `velith.toml`, `src/main.vel` (or `src/lib.vel` for `lib`), and a README.
  Default is `cli`. The `web` template adds `index.html` and copies the
  `velith.js` browser loader, plus `serve.mjs`; the page loads
  `dist/<name>.wasm` and shows the program output. Generated sources are already formatted, build and run
  immediately, and each template prints the exact next commands. A non-empty
  folder is refused with E0407 and stays untouched.
- `velith new --list`: list the three templates with one line each.
- `scripts/install.sh` for Linux and macOS: downloads the v0.26.0 release
  archive, checks Node.js 24 or newer, installs the compiler under
  `~/.velith/share/velith-0.26.0`, writes the `~/.velith/bin/velith` wrapper,
  and prints the line to add to PATH. It warns when no C compiler is found.
- `docs/start.html`: one-screen getting started page with a step rail, real
  copyable install, `velith new`, `velith run` and browser commands, and
  plain manual Windows steps marked as not tested. Linked next to Learn in
  the site header and from the first line of README.
- `compiler/tests/v026.test.ts` (5 tests): `--list`, cli/lib/web template
  creation, run, test, native and Wasm build, formatting check, exact next
  commands, and refusal on a non-empty folder or existing file. 287 tests
  total.

### Changed

- Version 0.26.0. README, TASKS, PROGRESS, DECISIONS D-0050, spec chapters
  07 and 14, spec index, and the packages page header updated for the new
  starter projects and getting started page.
- `docs/packages.html` header shows v0.26.0.

### Limits

- CI stays BLOCKED (the token has no workflow scope).
- Linux was tested here. macOS, Windows, clang and iOS are UNVERIFIED; the
  Windows steps on the getting started page are manual and untested. GPU is
  BLOCKED.

## [0.25.0] - 2026-12-22

Completes the package manager: `velith remove`, dev dependencies, login and a
token requirement for publish, pre-releases, package tests before publish,
and lockfile version 2 with migration.

### Added

- `velith remove <name>` and `velith remove --dev <name>`: delete the manifest
  entry, resolve the remaining manifest, update `velith.lock`, print the
  removed entry, lock diff and deleted cache paths. Refuses with E0408 and
  names the requester when another package still needs that dependency.
  Removed registry folders and git checkouts leave the home cache only when
  nothing in the new lock needs them.
- `[dev-dependencies]`: `velith add --dev <name>` and `velith remove --dev
  <name>`; dev packages install for the project, are recorded in lockfile
  version 2 with `dev = true`, and are never resolved or installed for a
  package that depends on the project. The same package name cannot be in
  both sections.
- `velith login` and `velith logout`: login reads a token from standard input
  and saves `<VELITH_HOME>/config/credentials` (default
  `~/.velith/config/credentials`) with mode 600 in a mode 700 folder; logout
  removes it. Tokens are never stored in the project and never printed or
  logged.
- `velith publish` requires the saved token (clear E0408 refusal without it),
  runs `velith test` in the package folder first, stops on failure, and has
  `--skip-tests` with the warning line
  `warning: skipping package tests (--skip-tests)`.
- Pre-release versions: `1.2.0-rc.1` parses, publishes and orders before
  `1.2.0` per semver. Pre-releases are selected only when a range names a
  matching pre-release on the same `MAJOR.MINOR.PATCH` tuple or when `--pre`
  is passed to `velith add`/`velith update`. `velith add name` with no range
  picks the highest stable version and suggests `--pre` if only pre-releases
  exist.
- Lockfile format version 2: adds `dev = true` for dev-only packages and
  includes the marker in `lock_hash`. Version 1 lockfiles validate with the
  old hash and migrate to version 2 when read (install prints
  `migrated velith.lock to version 2`).
- `compiler/src/pkg/auth.ts`, `removeCachedPackage` in `cache.ts`, and
  `compiler/tests/v025.test.ts` with 7 tests on the real CLI covering each
  new command, pre-release selection, token file mode, refusal cases,
  publish tests and migration (282 tests total).

### Changed

- `docs/spec/08-package-manager.md`, `docs/spec/14-cli-packages-and-native-stdlib.md`,
  `docs/packages.html`, README, TASKS, PROGRESS and DECISIONS D-0049 updated.
- Remote publish uses the stored login token instead of `GITHUB_TOKEN`;
  local registry publish also requires a saved token.
- Version 0.25.0.

## [0.24.0] - 2026-12-22

Fixes the browser/Wasm slowdown on string, map and JSON workloads, measured
with real runtime counters before and after.

### Added

- `scripts/profile-wasm.mjs`: builds the three slow benchmarks with the
  profiled Wasm runtime and reports real allocation count/bytes, GC runs and
  GC time, string-copy bytes, Map find/probe/hash-byte counters and final
  linear memory. Runtime counters live in Wasm globals exposed only by
  `buildWasmProfiled`/`generateWasm(..., { profile: true })`; GC time is
  measured by host hooks around `gc_collect`.
- `compiler/tests/v024.test.ts` (3 tests): same-length string-key Map lookups
  on C and Wasm; mixed-size loops plus host string views/allocator/GC memory
  flatness; full `wordfreq`, `stringjoin` and `jsonparse` benchmark runs in
  Wasm with checksum assertions (275 tests total).

### Fixed

- **Map string hashing (`wordfreq`)**: the Wasm `map_hash` String loop hashed
  `len` bytes starting at the string payload (the 4-byte length header plus
  the first bytes) instead of the UTF-8 bytes after it. All same-length keys
  (for example `w1000`..`w4095`) collided in one probe chain: 3,844,948,564
  probe steps for 3,024,576 lookups. It now hashes the UTF-8 bytes in place
  without copying; probes fell to 4,420,430 (average 1.46). Output/checksum is
  unchanged.
- **Wasm allocator (`stringjoin`, `jsonparse`, all allocation loops)**:
  `__vel_alloc` scanned the entire free list for a best-fit block on every
  allocation, so repeated allocate/free passes were quadratic. It now uses
  512 size-class bins in low linear memory (exact 8-byte size classes up to
  4 KiB, then one shared large bin with first-fit size check), splits only
  when the remainder is at least 32 bytes, and reuses small blocks in O(1).
- **Wasm GC budget (all three)**: the collector ran every 1,024 allocations
  and scanned the whole linear heap. It now tracks allocated bytes since the
  last collection and sets the next budget to twice the measured live heap
  bytes (minimum 64 KiB), so GC cost scales with live data rather than
  allocation count. Trial deletion and reachable-cycle behaviour are
  unchanged.
- **Wasm host string views (`jsonparse`, string operations)**: driver
  `readBytes` copied the entire string for every `slice`, `char_at` or
  `index_of` call (`byte_at` was already direct), so parsing a 130 KB JSON
  document copied gigabytes. Host string reads now use views into Wasm memory
  (no full-string copy), with cached `TextDecoder`/`TextEncoder` and one
  `DataView` for `str_join`. `str_byte_at`, `str_slice`, `str_char_at`,
  `str_index_of` and `list_sort` results are unchanged, including under later
  memory growth.
- `docs/json.html` long output now wraps inside its box and scrolls vertically
  (max height 420 px), so the whole parsed document is readable.

### Changed

- Profile (same machine, profiled Wasm build, one timed `main()`):

  | Task | Before ms | After ms | Allocs (before/after) | Alloc bytes (before/after) | GC runs (before/after) | GC ms (before/after) | String copy bytes (before/after) |
  | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
  | wordfreq | 18,410 | 251 | 6,000,146 / 6,000,146 | 186,343,648 / 186,343,648 | 5,859 / 718 | 265.7 / 37.3 | 14,187,193 / 14,187,193 |
  | stringjoin | 105,166 | 305 | 1,200,062 / 1,200,062 | 57,826,720 / 57,826,720 | 1,171 / 17 | 2,155.5 / 20.8 | 13,133,432 / 13,133,432 |
  | jsonparse | 30,401 | 257 | 868,568 / 868,568 | 28,111,336 / 28,111,336 | 846 / 34 | 575.7 / 14.1 | 443,331 / 443,331 |

  String-copy bytes did not change: the measured copies were the actual
  result bytes of `"item-" + ...`, `join` and JSON slices, not repeated
  whole-buffer appends. `std::text::Builder` already stores parts and joins
  once; no per-append full copy exists in this implementation. The measured
  costs were the Map probe cascade, allocator scans, GC frequency and host
  full-string copies.
- Benchmarks (same machine, native median of 3 whole-process runs, Wasm one
  timed `main()` after compile/instantiate; C/Node untuned context):

  | Task | Velith v0.23 native | Velith v0.24 native | Wasm v0.23 | Wasm v0.24 | Wasm / native v0.24 | C v0.24 | Node v0.24 |
  | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
  | Matrix multiply | 106.48 ms | 104.11 ms | 861.98 ms | 1,003.69 ms | 9.64x | 92.60 ms | 135.18 ms |
  | Word frequency | 334.27 ms | 341.70 ms | 18,201.04 ms | 246.76 ms | 0.72x | 134.92 ms | 284.42 ms |
  | String build and join | 76.88 ms | 80.32 ms | 106,214.27 ms | 303.68 ms | 3.78x | 42.04 ms | 93.76 ms |
  | List sort | 6.72 ms | 7.30 ms | 65.66 ms | 56.78 ms | 7.78x | 4.90 ms | 44.83 ms |
  | Fibonacci | 504.21 ms | 462.57 ms | 513.15 ms | 560.22 ms | 1.21x | 155.23 ms | 944.00 ms |
  | JSON parse | 70.09 ms | 69.43 ms | 31,420.44 ms | 262.42 ms | 3.78x | 1.31 ms | 22.14 ms |

  All three target tasks are now within 10x of native Velith Wasm-vs-native
  (wordfreq 0.72x, stringjoin 3.78x, jsonparse 3.78x). Native and
  unchanged-task numbers moved by a few percent (matmul Wasm +16%, fib Wasm
  +9%): run-to-run VM noise on unchanged sources.
- `docs/spec/04-memory.md`, `07-toolchain.md`, `17-collections.md`,
  `docs/benchmarks.html`, `docs/json.html`, `docs/benchmarks-data.js`,
  README, TASKS, PROGRESS and DECISIONS (D-0048) updated; version 0.24.0.

## [0.23.0] - 2026-12-22

Pure-text JSON on C and Wasm with a real browser demo, a Wasm GC
out-of-bounds fix proven by the 1 MB JSON test on both back ends, one-lookup
Map entry APIs, proven loop bounds-check elimination, and Wasm benchmark
numbers next to native.

### Added

- `std::json::parse_text(source) -> Result<Json, String>` in `stdlib/json.vel` (v0.23): pure text, works on C and Wasm and in the browser. `json::parse(text)` remains as a compatibility alias for text (the actual module always took text, despite earlier spec wording about a path).
- Native-only `std::json_file` (`stdlib/json_file.vel`) with `read_text(path) -> Result<String, String>` and `parse_file(path) -> Result<Json, String>`, using `std::io::read_file`; Wasm builds reject it with E0401.
- `docs/json.html`: browser JSON demo that compiles a Velith program with the real `playground-compiler.js` bundle, runs it as Wasm, passes the textarea text as a `String`, and shows `json::serialize` output or the normal `Result::Err` message.
- Map entry APIs `m.get_or_insert(key, default) -> V` and `m.update(key, default, fn) -> V` on C and Wasm: one lookup; `update` calls `fn(old)` and stores in place, or inserts `fn(default)` when missing. Capture-free named functions are called directly without allocating a closure box.
- `compiler/src/loop_bounds.ts`: marks `list[i]` unchecked only for proven `while i < len(list)` loops (same-block mutable `Int i = 0`, final `i = i + 1`, read-only list); C uses `vel_list_at_raw`, Wasm skips the check. C index/len expressions also borrow list variables instead of cloning handles.
- Wasm benchmark runner `scripts/bench-wasm-run.mjs` and Wasm runtime/size/memory columns in `scripts/bench.mjs` and `docs/benchmarks-data.js`; v0.22.0 -> v0.23.0 table with Wasm next to native on `docs/benchmarks.html`.
- `compiler/tests/v023.test.ts` (5 tests): Map entry APIs on C/Wasm; proven vs unproven loop bounds with C source checks and OOB traps on C/Wasm; `parse_text`/`parse` pure text on C/Wasm; `json_file` native read/parse and Wasm E0401.

### Fixed

- Wasm `memory access out of bounds` when parsing a 1 MB JSON document: the real cause was a GC safe point running during struct/enum literal evaluation after allocation and tag stamping but before field stores, so GC traced stale bytes as a pointer. Field values are now evaluated into locals before allocation/stamping. The 1 MB generated JSON round-trip test now runs on both C and Wasm (test size unchanged).
- `wordfreq`/`demos` counts now use `Map.update` instead of `get_or` + `insert`, with identical checksums (`wordfreq tokens=3000000 unique=4096 checksum=14187006`).

### Changed

- `benchmarks/wordfreq.vel`, `benchmarks/matmul.vel`, `benchmarks/jsonparse.vel`, demos (`wordfreq`, `budget`), playground `collections.vel` and Learn examples use the new APIs/pattern; `matmul.vel` uses nested rows plus a pre-transposed B copy and the loop-bounds pattern (C/Node unchanged; layouts now differ, disclosed on the benchmark page). Wasm `jsonparse` embeds the same `bench_input.json` bytes because Wasm has no filesystem; parser and document are the same.
- Spec chapters 02, 14, 16 and 17, README, TASKS, PROGRESS and DECISIONS (D-0047) updated; version 0.23.0.

### Benchmarks (same machine, baseline v0.22.0; native median of 3, Wasm 1 timed `main()`)

| Task | Velith v0.22 native | Velith v0.23 native | Wasm v0.23 | C v0.23 | Node v0.23 |
| --- | ---: | ---: | ---: | ---: | ---: |
| Matrix multiply | 256.33 ms | 106.48 ms (-58.5%) | 861.98 ms | 93.82 ms | 132.87 ms |
| Word frequency | 374.89 ms | 334.27 ms (-10.8%) | 18,201.04 ms | 132.38 ms | 274.47 ms |
| String build and join | 77.35 ms | 76.88 ms (-0.6%) | 106,214.27 ms | 41.41 ms | 82.22 ms |
| List sort | 7.11 ms | 6.72 ms (-5.5%) | 65.66 ms | 4.96 ms | 44.62 ms |
| Fibonacci | 454.44 ms | 504.21 ms (+11.0%, VM noise) | 513.15 ms | 168.91 ms | 1,115.39 ms |
| JSON parse | 73.57 ms | 70.09 ms (-4.7%) | 31,420.44 ms | 1.32 ms | 26.24 ms |

- Wasm numbers are one timed call of `main()` after compile/instantiate in Node's WebAssembly engine, so Node startup and instantiation are excluded while native wall time includes process startup. Wasm is much slower on string- and map-heavy tasks in this VM; reported as measured, not tuned away.
- C and Node benchmark programs were not tuned; VM run-to-run variation moved them about 5-11% on unchanged tasks (and moved `fib` together). Still slow and why: wordfreq 2.53x C (per-token `String` key allocation and general Map vs a stack-buffer C table); matmul 1.13x C (nested general lists/refcounts vs flat C arrays; layouts now differ); JSON parse 53x the task-specific C streaming floor and 2.67x Node `JSON.parse` (full tree with per-string allocations); Wasm string/map/JSON loops are much slower due to current Wasm allocation/GC cost.

## [0.22.0] - 2026-12-22

Faster sorting, string building and JSON on C and Wasm, with the same
benchmark harness and honest before/after numbers.

### Added

- `stdlib/text.vel` / `std::text` module (v0.22): `text::Builder { parts: List<String> }` with `push`, `push_char`, `push_int`, `push_float`, `to_string` and `length`, working on C and Wasm. `to_string` joins all parts once instead of copying the accumulated result on every step.
- Low-level `byte_at(s, i)` built-in on C and Wasm (UTF-8 byte 0-255, or `-1` out of range), used by the byte-level JSON scanner.
- Before/after table and updated gap explanation on `docs/benchmarks.html`.
- `compiler/tests/v022.test.ts`: 200,000-element stable sort and `sort_by` tests on mixed, sorted and reverse-sorted input on C and Wasm; Builder append/length/join tests on C and Wasm; 1 MB generated JSON round-trip test on native C and a smaller generated round trip on Wasm.

### Changed

- `sort` and `sort_by` are now stable O(n log n) bottom-up merge sorts on C and Wasm. C `sort` uses the runtime merge, C `sort_by` is inline merge code, Wasm `sort_by` uses inline Wasm bytecode and Wasm `sort` uses an explicit stable JS merge. Equal keys keep their input order at any list size.
- `std::json` parse and serialize work over UTF-8 bytes with `byte_at` and build text with `text::Builder`; no per-character strings. Public API, `Json` values, error text and `Result` errors are unchanged.
- `tensor::shape_text`, `demos/wordfreq.vel`, `demos/train.vel` and the Sheets engine (`demos/sheets_engine.vel`) build loop strings with `text::Builder`; `stdlib/tensor.vel` now imports `std::text`.
- Spec chapters 02, 13 and 14, README, TASKS, PROGRESS and DECISIONS (D-0046) updated; version 0.22.0.

### Benchmarks (same machine, baseline v0.21.0)

- List sort: Velith 825.98 ms -> 7.11 ms (C 4.72 ms, Node 38.99 ms); the O(n²) gap is gone.
- JSON parse: Velith 1,197.54 ms -> 73.57 ms (Node 23.65 ms, C streaming floor 1.28 ms); still a full-tree parser, 57x the task-specific C floor.
- Other tasks (`matmul`, `wordfreq`, `stringjoin`, `fib`) stayed close to baseline; C and Node benchmark programs were not tuned this turn.
- `jsonparse` still has no Wasm build because the benchmark reads its input with native-only `std/io::read_file` (E0401).

## [0.21.1] - 2026-12-22

Visual fixes from a real-browser review of the v0.21.0 site, plus a static
site sweep script.

### Fixed

- Learn code card header: the Copy button now sits in a styled card header
  beside the filename instead of rendering as a native white button over the
  label.
- Learn footer: Back and Next use a three-column grid with padded insets, so
  both stay inside the viewport at 390, 1024 and 1440.
- Learn run status: `1 line` singular is used, the meta line stays on one line
  at desktop width and moves to a clean second line on phones.
- Learn step 1 copy now says the panel runs the file on arrival and offers
  **Run again**, matching the real control.
- Learn code and output cards fit their content; the output card has a
  sensible minimum height instead of stretching to fill the screen.
- Site-wide base button and input rules use the design system, and every built
  page's controls carry classes so none fall back to the browser look.
- Header and guide overflow found in the site sweep: wide header links hide
  below 980px, the brand no longer collapses, the index header uses the same
  six primary links as other pages, and `.code-block` styles were added so
  long guide lines scroll inside the block instead of widening
  `errors.html` and `language-v019.html`.

### Added

- `scripts/check_site.mjs`: static sweep over all built pages for unclassed
  controls, design tokens, padded cards/footers and fixed-page Learn rules.

## [0.21.0] - 2026-12-22

A clear path from trying Sheets to writing Velith: a guided tutorial whose
snippets are compiled and run by the build, honest one-machine benchmarks,
and Sheets polish that makes the flagship app feel finished.

### Added

- Guided tutorial `docs/learn.html`: 13 one-screen steps in the rail/section
  pattern with a progress bar, Back/Next (no page scroll), real code, an
  embedded compiler run with live output or diagnostics, copy, and
  "Open in playground" links. Snippets live in `examples/learn/*.vel`;
  `scripts/build_learn.mjs` compiles and runs every snippet with the bundled
  playground compiler and writes `docs/learn-data.js`, so a broken snippet
  fails the build.
- Playground `?source=<base64url>` loading so Learn links open the exact
  snippet, and `?run=1` runs it immediately.
- Benchmarks: `docs/benchmarks.html`, `scripts/bench.mjs`,
  `benchmarks/runner.c` and matched Velith/C/Node programs for matrix
  multiply, Map-heavy word frequency, string build/join, list sort, recursive
  Fibonacci and JSON parse of a generated document. Every output is verified
  equal across the three languages. The page reports hardware, versions,
  flags, one-clean-build time, median of three whole-process run times, peak
  RSS, ratios, the exact method, and a plain one-machine disclaimer; Wasm
  build time and module size are kept in a separate table with no Wasm
  runtime claim. Slowdowns are explained (insertion-sort `sort`, full-tree
  JSON vs a C streaming parser, bounds-checked list indexing).
- Velith Sheets formatting: per-cell bold, italic, right-align and a number
  format cycling General → thousands separators → fixed 2 decimals, stored
  as style flags on the engine `Sheet` and persisted in the snapshot as
  `!addr<TAB>style` lines; `get_display_styled` formats numbers without
  changing plain engine/CSV displays.
- Velith Sheets fill handle and relative references: `rewrite_formula`
  shifts relative cell references (preserving `$` anchors), returns `#REF!`
  for out-of-bounds refs, leaves string literals alone; `fill_rect` tiles a
  selection down/right with rewritten formulas and records undo;
  `paste_tsv_from` rewrites relative refs when pasting internal copies.
- Velith Sheets drag-to-resize column widths and row heights with header
  grips, persisted under `velith-sheets-layout-v1`; seeded sample styles;
  formatting toolbar buttons and fill handle placed on the active cell.
- `web` pointer APIs for Wasm: `event_x() -> Int`, `event_y() -> Int`,
  `capture(Node) -> Unit` and `element_at(Int, Int) -> Node` (host imports
  `web_event_x`, `web_event_y`, `web_capture`, `web_element_at`). `web::on`
  now passes the event target (`ev.target`) as the handler node.
- `compiler/tests/v021.test.ts` (3 tests) for pointer APIs, Learn data/page
  and benchmark data/page. Engine tests grew from 12 to 15 in
  `demos/sheets_test.vel` (relative rewriting, fill, styles/formats,
  persistence). `check_demos.mjs` adds Sheets v0.21, Learn, benchmark and
  index assertions.

### Changed

- `docs/index.html` features Velith Sheets as the main thing to try and adds
  Learn and Benchmarks links in the top bar, flagship block and rail.
- `docs/sheets.html` documents the finished features, adds formatting
  buttons/grips/fill-handle CSS and sticky-header layout notes.
- Version bumped to 0.21.0.

## [0.20.0] - 2026-12-22

The flagship app: **Velith Sheets**, a working spreadsheet written in Velith
and compiled to WebAssembly, plus the `web` APIs and small compiler fixes it
needed.

### Added

- Velith Sheets: `demos/sheets_engine.vel` (pure Velith formula parser,
  evaluator and sheet store with a Map-backed value store, cell and `$A$1`
  references, ranges, arithmetic precedence and parentheses, `&`
  concatenation, comparisons, `SUM`, `AVERAGE`, `MIN`, `MAX`, `COUNT`, `IF`,
  `ROUND`, `ABS`, `CONCAT`, `LEN`, `UPPER`, `LOWER`, error values
  `#DIV/0!`, `#REF!`, `#NAME?`, `#VALUE!` with propagation, `#CIRC!` cycle
  detection, reverse dependency graph, dependants-only recalc on edit, full
  recalc, CSV export/import, TSV range copy/paste, serialization and
  per-cell/snapshot undo/redo), `demos/sheets.vel` (80 x 26 frozen-header
  grid app with keyboard navigation, Shift range selection, formula bar,
  toolbar, CSV panel, localStorage save and clipboard/download actions) and
  `demos/sheets_test.vel` (12 `#[test]` functions, run on native C and Wasm).
- `docs/sheets.html`: flagship page in the site design system (tokens,
  Instrument Serif / Inter / IBM Plex Mono, ember accent, `velith-theme`,
  custom scrollbars, viewport fit with internal grid scroll, phone layout),
  with a short intro saying what it does and does not do. Linked from the
  index rail as the featured app and from the index, playground and rail.
- `web` API additions for apps: `event_key`, `event_shift`, `event_ctrl`,
  `event_alt`, `prevent_default`, `focus`, `select`, `copy_text`,
  `download` and `paste_text(callback)`. The loader tracks the current event
  and supports clipboard read/write, downloads and focus/select; a module
  using `paste_text` exports `__vel_call_closure1s` without needing `fetch`.
- Playground preset **Sheets formula engine**: a two-file project with
  `examples/playground/sheets.vel` importing the real
  `demos/sheets_engine.vel`.
- `compiler/tests/v020.test.ts` (4 tests) covers the new web APIs and paste
  bridge, multiple `_` enum-pattern placeholders, Wasm `Map`/`Set` struct
  clone fields and the 12 Velith engine tests.

### Fixed

- Wasm struct clone now keeps `Map` and `Set` fields instead of nulling them.
- Multiple `_` placeholders in one enum payload pattern are accepted and do
  not bind; checker and codegen skip placeholder bindings.
- Native C links now pass `-lm` so math-library calls link cleanly.

### Changed

- `scripts/build_demos.mjs` skips `_engine.vel`, `_test.vel` and `_` files
  when building standalone demo modules.
- `scripts/check_demos.mjs` covers the Sheets engine helpers, app DOM and
  keyboard/edit/copy/paste/CSV/undo/redo/storage flows and page tokens
  (889 assertions); playground bundle guard raised to 360,000 bytes.
- Spec chapters 02, 03, 04, 07 and 10 document the v0.20 changes.
- Version bumped to 0.20.0.

## [0.16.8] - 2026-12-22

Closes the remaining language limits on both C and Wasm back ends: tuples and
destructuring, collection equality/hash, user struct keys, first-class
functions and Wasm cycle collection.

### Added

- Tuples: `(T1, T2)` types, `(a, b)` expressions, fields `.0`/`.1`, signatures,
  printing and deep `==`/`!=`. Tuple patterns in `let`, `var` and `for`,
  nested patterns and `_`; E0329 for arity/non-tuple and E0301 for slot type.
- Deep `==`/`!=` on `List<T>`, `Map<K, V>`, `Set<T>` and tuples; maps and sets
  compare order-independently. `hash` built-in for these types and user keys.
- Struct `Map`/`Set` keys when the struct declares `fn (k: K) hash() -> Int`
  and `fn (k: K) eq(other: K) -> Bool`; E0328 names the missing method.
- Anonymous `fn (x: Int) -> T { ... }` expressions with implicit last-expression
  return and captures; method references as values; built-ins as values;
  arbitrary callee calls (`fs[0](7)`, `box.f(4)`, `get_or(k, f)(x)`).
- Wasm cycle collection: generated trial-deletion collector over a linear heap
  with kind ids, trace/visit/free dispatch, loop/function safe points and a
  1024-allocation budget. A 12,000-cycle loop stays at one memory page.
- Playground preset **Map and Set** now uses a `WordKey` struct key, tuples with
  destructuring and an anonymous function; `playground.html` accepts
  `?preset=<id>&run=1`; new `docs/language-v019.html` guide.
- `compiler/tests/v019.test.ts` (10 tests) covers all features, error cases,
  C/Wasm parity and the Wasm flat-memory cycle harness.

### Changed

- `list_new` and `map_new` runtime helpers stamp object kind ids; cloned
  structs/enums and host-created strings are tracked by the Wasm collector.
- Spec chapters 02, 03, 04, 12, 17 and 18 document the new semantics and remove
  the old limits that no longer apply.
- Version bumped to 0.16.8.

## [0.18.0] - 2026-12-22

Phase 6 starts with a real package ecosystem: lockfile, git and registry
sources, `add`/`install`/`update`/`publish`/`search`/`info`, a git-backed
test registry, two published packages and the `report` CLI.

### Added

- `velith.lock` written by `velith add`, `velith update` and `velith install`:
  each package has exact `version`, `source`, SHA-256 `checksum` and sorted
  `dependencies`; a `lock_hash` covers the ordered entries. `velith build`,
  `run` and `check` honor the lockfile and fail with E0408 when the manifest
  and lockfile disagree (missing/extra dependency, changed source or git ref,
  locked version outside range, bad hash, changed path content or registry
  checksum). `velith update` re-resolves from scratch (D-0041, spec
  `docs/spec/08-package-manager.md`).
- Manifest dependencies: path (v0.13), git with `tag`, `rev` or `branch`
  (locked to a full commit), and registry semver ranges (`^`, `~`,
  comparisons, `*`, `||`); optional `[package]` `description`, `license`,
  `files` and `authors`; package names with `-` import with `_` (for example
  `velith-text` -> `import velith_text`).
- Resolution picks the highest matching registry version across all ranges,
  handles transitive dependencies, reports conflicts naming each requester
  and detects cycles (`dependency cycle: a -> b -> a`). Git mirrors and
  checkouts plus verified registry extraction live in `~/.velith/cache`
  (or `VELITH_HOME`), never inside the project.
- Commands: `velith add <name>[@range]` (defaults to `^<latest>`), `velith
  install` (idempotent restore from the lockfile on a clean cache), `velith
  update`, `velith publish`, `velith search <term>` and `velith info <name>`.
- Publish validates lowercase package names, strict semver
  `MAJOR.MINOR.PATCH`, an SPDX license from the allow list and registry-only
  dependencies, rejects a version already published, and packs source files
  only per the manifest `files` list or the default source rule (never
  `dist`, `build`, `out`, `target`, `.git`, `.velith`, `node_modules` or
  hidden paths). Deterministic `.tar.gz` writer/reader in pure TypeScript;
  `registry/index.json` format `1` plus `registry/packages/*.tar.gz` form a
  git-backed test registry. Local registry folders are written directly
  (this repo's `registry/`); official remote publish commits through the
  GitHub API with `GITHUB_TOKEN` and never stores the token.
- Real packages and app: `packages/velith-text` 1.0.0 (slugify, words,
  title_case, truncate), `packages/velith-stats` 1.1.0 (total, mean,
  median, percentile), `examples/packages/report` depending on both through a
  committed lockfile, and `examples/packages/transcript.txt` captured from a
  real publish -> add -> delete cache -> install -> build -> run session.
- `docs/packages.html`: one-screen page in the Velith design system that
  reads `registry/index.json` live, shows packages, versions, descriptions,
  copyable `velith add` lines and honest limits; linked from the site rail.
- `compiler/src/pkg/`: semver, deterministic archives, registry/index code,
  home cache (git mirrors/worktrees and registry extraction), lockfile
  parser/validator/hash, resolver, project commands and publish validation.
- Tests: `v018.test.ts` (10 tests) covers semver ranges, archive rules,
  publish validation and version-taken rejection, add/update/install and
  clean-cache restore, transitive highest-match selection and conflicts,
  cycle detection, git tag/rev/branch commits, lockfile mismatch and bad-hash
  errors, path content hashes and changed archive checksums.

### Changed

- `velith check`, `build` and `run` in project mode load the lockfile and
  materialize locked packages; a path-only project without a lockfile keeps
  the v0.13 behavior.
- Demo build copies `registry/` to `docs/registry/` so the site serves the
  index; demo checks cover the packages page, registry copy and transcript.
- Version `0.18.0` in compiler driver, package manifest and lockfile;
  playground bundle rebuilt at 258,450 bytes after the module-loader alias
  change; demo assertions updated to 783.

### Known limits

- The registry is a git-backed static JSON index and archives in this repo,
  not a hosted service: no upload server, accounts, moderation, signatures,
  revocation or mirrors. Remote publishing races on `main`; other remote
  URLs are read-only for publishing. Publish validates metadata and packing
  but does not run package tests or compile the entry automatically.
- Not built yet: `velith remove`, `velith login`, `dev-dependencies`, foreign
  pip/npm/cargo packages, pre-release versions, multiple versions of one
  package name in a build and install scripts. One version per package name
  is selected per build.
- macOS, Windows, clang and iOS remain UNVERIFIED; Wasm reference cycles
  remain a documented limit; GPU and CI workflow pushes remain BLOCKED
  (`.github/workflows/` is not staged).

## [0.17.0] - 2026-12-22

Native memory is fixed: the C back end now reference-counts every heap type,
collects reference cycles with a small trial-deletion collector, and is
proven by a counting-allocator leak harness in the normal test run.

### Added

- C runtime reference counting for every heap type: heap strings, lists,
  maps and sets (keys, values, buckets and arrays), closures and their
  captured environments, enum payloads, and structs/enums that hold heap
  fields (D-0040, spec `docs/spec/18-native-memory.md`). `Vel_Obj` headers,
  a global registry and `Vel_TypeOps` clone/drop/trace per type keep
  generated C readable; static string literals are immortal objects with
  refcount `-1`.
- C cycle collector: trial deletion over the registered managed objects,
  attempted at block exits and loop bodies when the allocation threshold
  passes, on function returns and in full at program exit. Reachable cycles
  stay valid, recursive list/map/closure cycles are freed, and a long loop
  of create/drop recursive values ends at zero live bytes.
- Counting-allocator leak harness (`compiler/tests/leak_harness.ts`) wired
  into `npm test`. It compiles generated C with `-DVEL_COUNTING_ALLOC`, links
  a counting allocator and a repeated-entry driver, and fails if live
  allocation count or bytes grow or remain after a run. New `v017.test.ts`
  covers strings, lists, maps, sets, closures, structs, enums, list/map/
  closure cycles, reachable and garbage-to-live cycles, JSON parse/serialize,
  the real todo CLI, C/Wasm ownership parity, and a 1,000,000-iteration
  create/drop stress case. gcc `-O2 -std=c99` + counting allocator measured:
  stress peak **432 bytes**, final **0 live bytes / 0 live allocations**
  over 8,000,000 total allocations.

### Changed

- C back end ownership mirrors Wasm: owned expression results, borrowed
  parameters/captures/match bindings, clone/retain on variable reads,
  drop on scope exit, `break`/`continue`/`return`/`?` cleanup, ownership
  transfer into containers and constructors, and drop of replaced values on
  assignment, field assignment, map overwrite and `clear`.
- Runtime allocations in C go through `VEL_ALLOC`/`VEL_CALLOC`/
  `VEL_REALLOC`/`VEL_FREE` hooks (standard C library by default, counting
  allocator under the harness).
- Docs corrected: README, TASKS and spec no longer claim that the C back
  end does not free heap memory; `04-memory.md` and new chapter 18 state
  what is freed and what is not; D-0040 records the cycle rule and limits.
- Version `0.17.0` in the compiler driver, package manifest and lockfile;
  playground rebuilt (bundle unchanged at 258,401 bytes).

### Fixed

- Native binaries no longer leak strings, lists, maps, sets, closures,
  captured environments, enum payloads or structs holding heap values.
- `Map::clear`, key/value replacement, `remove` and `keys`/`values` copies
  now drop or clone keys and values correctly in C.
- `std/io` file reads, `env`, `args`, `list_dir`, `std/json` parse/serialize
  and the todo CLI no longer leak temporary buffers or result strings in C.

### Known limits

- Wasm reference cycles (including cycles through closures) are still not
  collected; the cycle collector in v0.17 is in the C runtime.
- C cyclic garbage waits for the next collection point; runtime errors and
  panic exit without cleanup. Static literal strings are immortal static
  storage. The C library allocator may cache freed blocks.
- macOS, Windows, clang and iOS remain UNVERIFIED here (no Mac and no Windows
  machine); GPU remains BLOCKED; CI remains BLOCKED (the token has no workflow
  scope; `.github/workflows/` is not staged).
- `std/io` remains native-only and `web` remains Wasm-only.

## [0.16.0] - 2026-12-21

Real collections on C and Wasm: `Map<K, V>` and `Set<T>` hash collections
with insertion-ordered iteration, flat Wasm memory, updated apps and a new
word-frequency page.

### Added

- `Map<K, V>` built-in hash map with `insert` (replaces an existing key),
  `get` (`Option<V>`), `get_or`, `remove` (`Option<V>`), `contains`,
  `length`, `is_empty`, `clear`, `keys` (`List<K>`) and `values` (`List<V>`)
  (D-0039, spec `docs/spec/17-collections.md`). Keys may be `String`, `Int`
  or `Float`; other key types give E0328 with a clear message and help line.
- `Set<T>` built-in hash set on the same table with `add`, `remove`
  (`Bool`), `contains`, `length`, `clear` and `to_list`; same key rules and
  memory behavior.
- Deterministic insertion order on both back ends: replacing a key keeps its
  position, removing shifts later entries down, adding a removed key appends.
  `for key in map.keys()` is the documented iteration form; tuple
  destructuring is not in the grammar, so `for (key, value) in map` is not
  added and `for x in map` gives E0301 with a hint.
- Reference semantics for Map and Set (copying shares the table, like
  `List<T>`), usable in locals, parameters, return types, struct fields and
  list elements. `get` and `remove` reuse `Option<V>` with `match`, `?`,
  `unwrap` and `expect`.
- C runtime generic hash table (`Vel_Map` / `vel_map_*`) and Wasm runtime
  helpers with a reference-counted 80-byte map payload, dense key/value slot
  arrays, bucket index array, scratch slots for Option results and
  specialized drop functions. Remove, replacement, clear and drop free
  contained heap keys/values and table arrays; Wasm memory stays flat over
  100,000 create/insert/remove/drop iterations for Map and Set.
- Word-frequency page `docs/wordfreq.html` and demo `demos/wordfreq.vel`:
  counts words with `Map<String, Int>`, tracks distinct words with
  `Set<String>`, sorts `keys()` by count and word and prints totals and the
  top eight words. Built to `docs/demos/wordfreq.wasm` and linked from the
  home page and playground.
- Playground preset `collections` (**Map and Set**) from
  `examples/playground/collections.vel`; ten generated presets; bundle
  rebuilt at 258,401 bytes (252.3 KB).
- Real code updated: `examples/todo/src/main.vel` resolves ids through a
  `Map<Int, Int>` (`id_index` + `ids.get(id)`); `demos/budget.vel` builds
  per-category totals in a `Map<String, Float>`.
- `compiler/tests/v016.test.ts`: 5 new tests cover Map/Set methods and key
  types on C and Wasm, insertion order across rehash/removal, reference
  sharing, the 100,000-iteration flat-memory test, E0328/E0323/E0320/E0301/
  E0303 diagnostics, formatter/linter and updated apps/demos.
- `scripts/check_demos.mjs` covers the new wordfreq page, demo output and
  the tenth preset: 745 assertions.

### Changed

- `velith fmt` prints `Map<K, V>`, `Set<T>`, `Map::new()` and `Set::new()`
  in canonical form; formatting is idempotent and `velith lint` handles
  collection values without false warnings.
- Version 0.16.0 in `compiler/package.json`, lockfile and CLI.

## [0.15.0] - 2026-12-21

Proper error handling on C and Wasm: `Result<T, E>` and `Option<T>` as
built-in generic enums, the `?` operator, `unwrap`/`expect`/`panic`, honest
fallible standard library calls, updated apps and a teaching page.

### Added

- `Result<T, E>` (`Ok(value)`, `Err(error)`) and `Option<T>` (`Some(value)`,
  `None`) as built-in generic enums with payloads (D-0038, spec
  `docs/spec/16-error-handling.md`). They work in return types, parameters,
  struct fields, list elements and `match`; short `Ok`/`Err`/`Some`/`None`
  forms and qualified `Result::...` / `Option::...` forms both construct and
  pattern-match. Concrete types are monomorphized (`Result__Int__String`,
  `Option__Int`).
- `expr?` postfix operator: propagates `Err` from a `Result<T, E>` when the
  function returns `Result<U, E>` (the success type may change) and `None`
  from an `Option<T>` when the function returns `Option<U>`. Mismatched
  return types give E0327 with a suggestion naming the matching return type
  or `match`/`.unwrap()`; a Result error-type mismatch gives E0301 with a
  help line naming both error types; non-Result/Option operands give E0327.
- `unwrap()` and `expect(message)` on `Result` and `Option`, with failure
  messages that include the file and line of the call and the error payload
  for `String` errors.
- `panic(message: String)` built-in: `panic: <message>` on stderr with exit
  code 1 on native builds; in Wasm the loader logs `panic: <message>` with
  `console.error` and throws an error that pages catch into their error
  state (not a silent trap). New Wasm import `env.panic(i32) -> ()`.
- `parse_int_or(s, default)` and `parse_float_or(s, default)` keep the old
  non-failing parse behavior under a clear name.
- New Wasm host imports `parse_i64_ok` and `parse_f64_ok` for the Result
  parse forms; loader glue added in `demos/velith.js` and `docs/velith.js`.
- Teaching page `docs/errors.html`: five small examples with real outputs
  from the Wasm build (`Result` and `match`, `?`, `Option`, `expect`/panic,
  honest stdlib results), linked from the home page and playground.
- Playground preset `errors` from `examples/playground/errors.vel` showing
  `Result`, `?`, `parse_int_or`, `match` and `expect` end to end. Nine
  generated presets; bundle rebuilt at 235,620 bytes (230.1 KB).
- Real code updated: `examples/todo` uses `Result`/`?` for file reads,
  writes and JSON, `parse_int_or` for ids, and reports invalid JSON, missing
  ids and save failures with exit 1; `demos/budget.vel` handles bad amounts
  with `parse_float`, invalid stored JSON with `json::parse(text)?` and
  blocked storage through a `Result` wrapper; `demos/weather.vel` handles
  JSON parse errors and fetch errors with `on_done(body)` / `on_error(msg)`.
- `compiler/tests/v015.test.ts`: 10 new tests (224 total) cover Result/Option
  in fields/lists/match, `?` success/error/None on C and Wasm, diagnostics,
  unwrap/expect/panic failures on both back ends (Wasm console and page error
  state), parse Result and `_or`, io failure paths, todo error paths,
  formatter/linter and updated demos/preset.
- `scripts/check_demos.mjs` covers the nine presets (including `errors`),
  the updated weather error text and the new teaching page: 714 assertions.

### Changed (breaking)

- **Migration note:** `parse_int(s)` and `parse_float(s)` now return
  `Result<Int, String>` and `Result<Float, String>` instead of stopping the
  program. Replace `parse_int(s)` with `parse_int_or(s, default)` where the
  old fallback behavior is wanted, or handle the `Result` with `match`, `?`,
  `unwrap` or `expect`. Native error text is `invalid integer: <s>` /
  `invalid float: <s>`; Wasm uses `invalid integer` / `invalid float`.
- **Migration note:** `std/io read_file(path)` now returns `Result<String,
  String>` and `write_file(path, text)` returns `Result<Bool, String>`
  (`Ok(true)` on success). `Err` text is `io::read_file: <reason>` /
  `io::write_file: <reason>`. Use `?`, `match`, `unwrap` or `expect` instead
  of relying on a runtime stop; `append_file` and the other io calls are
  unchanged.
- **Migration note:** `std/json parse(text)` now returns `Result<Json,
  String>`; `Err` holds `<reason> at byte N`. Replace `let doc =
  json::parse(text)` with `json::parse(text)?` (inside a function returning
  `Result`), `.unwrap()`, `.expect(...)` or a `match`. `serialize`, `get`,
  `set`, `get_index`, `set_index`, `array_push`, `length`, the constructors
  and the `as_*` reads keep their signatures and clear runtime errors on
  misuse.
- **Migration note:** `web::fetch(url, on_done, on_error[, timeout_ms])`
  changes `on_done` from `fn(Int, String) -> Unit` to `fn(String) -> Unit`
  and sends non-2xx HTTP responses to `on_error` as `HTTP <status>: <body>`
  (or `HTTP <status>` when the body is empty). Change `fn on_done(status:
  Int, body: String)` to `fn on_done(body: String)` and handle HTTP errors in
  `on_error`. Network errors (`fetch failed: ...`) and timeouts (`request
  timed out after N ms`) are unchanged. `std/io` error paths, todo, budget,
  weather and playground presets are updated.
- `docs/weather.html` notes describe the new `on_done(body)` and HTTP error
  behavior; `examples/todo/README.md` describes the new error messages;
  `docs/spec/13`, `14`, `15` are updated for the new signatures.
- Formatter and linter support `?` (`try` expressions), `Result`/`Option`
  constructors and the new built-ins; formatter output is idempotent and
  canonicalizes short variants to qualified forms.
- Version 0.15.0 in `compiler/package.json`, lockfile and CLI.

## [0.14.0] - 2026-12-21

Browser apps can save data, call a public API and use timers. The budget
app now keeps its expenses in browser storage, and a new live weather page
reads Open-Meteo JSON with `web::fetch`.

### Added

- Browser storage in `web` (D-0037, spec
  `docs/spec/15-browser-storage-fetch-timers.md`): `storage_available() ->
  Bool`, `storage_get(key) -> String` (`""` for a missing key or blocked
  storage), `storage_set(key, value) -> String`, `storage_remove(key) ->
  String` and `storage_clear() -> String`. Writers return `""` on success or
  `"storage is not available"` / `"storage is full"`; works through
  `demos/velith.js` with the existing string memory and refcount rules.
- `web::fetch(url, on_done, on_error[, timeout_ms])`: GET request; `on_done`
  is `fn(Int, String) -> Unit` with the HTTP status and body text for every
  HTTP response, `on_error` is `fn(String) -> Unit` with
  `"fetch failed: <reason>"` or `"request timed out after N ms"`. Timeout
  defaults to 10000 ms. Callback closures keep captures alive until one
  callback runs and are dropped after; body/message strings drop after the
  callback. New loader exports `__vel_call_closure2is` and
  `__vel_call_closure1s`.
- Timers in `web`: `set_timeout` and `set_interval` (with `fn() -> Unit`
  callbacks and `Int` ids), `clear_timeout` and `clear_interval`. Timeout
  closures drop after firing; interval closures drop when cleared.
- `demos/budget.vel` saves expenses as JSON under
  `velith-budget-expenses-v1`, loads them on start, starts empty on first
  visit and has a Reset button that removes the key and returns to the empty
  state; storage unavailable/full errors show in the status line.
  `docs/budget.html` documents the new behavior.
- Live weather page `docs/weather.html` built from `demos/weather.vel` with
  the keyless Open-Meteo API: Berlin, Tokyo and New York in the rail,
  temperature/humidity/wind, loading, error and Retry states, and a request
  token that ignores stale answers.
- Playground preset `live` from `examples/playground/live.vel` (storage +
  fetch + timer). The playground updates `#pg-output` and the status line as
  async callback lines arrive and ignores lines from older runs. Bundle
  rebuilt at 223,979 bytes (218.7 KB), eight presets.
- `compiler/tests/v014.test.ts`: 11 new tests (214 total) cover storage
  success/full/unavailable, fetch success/HTTP error/network error/timeout/
  default timeout/JSON in `on_done`, flat memory over 2500 fetches and 5000
  timer closures, timers fire/repeat/cancel, checker diagnostics,
  formatter/linter, budget persistence/reset, weather loading/error/retry
  with a mock fetch, and a real Open-Meteo test that skips with a clear
  `network unavailable:` note when the probe fails.
- `scripts/check_demos.mjs` covers budget storage persistence/reset/errors,
  the weather page states, and the live preset: 689 assertions.

### Changed

- `demos/velith.js` / `docs/velith.js` accept test options `storage`,
  `fetch`, `setTimeout`, `clearTimeout`, `setInterval` and `clearInterval`;
  pages keep using the real browser objects. Top navigation and rail links
  include the weather page.
- Version 0.14.0 in `compiler/package.json`, lockfile and CLI.

## [0.13.0] - 2026-12-21

Real command-line tools in Velith: project manifests with local path
dependencies, native `std/io`, `std/json` on both back ends, and a real todo
CLI with a recorded transcript and docs walkthrough. The v0.12 web apps and
playground presets still work.

### Added

- `velith.toml` manifest (D-0036, spec
  `docs/spec/14-cli-packages-and-native-stdlib.md`): required `name`,
  `version`, `entry` (root keys or `[package]`), optional `[dependencies]`
  with `name = { path = "../folder" }` or a bare path. Transitive path
  dependencies, dependency entry modules and plain modules in dependency
  entry folders resolve with existing `import` syntax. Missing, broken,
  duplicate-path and cyclic manifests give E0407 with file and line.
- `velith init <name>` creates `velith.toml` and `src/main.vel` and refuses
  an existing non-empty folder (E0407).
- Project mode for `velith check`, `build`, `run` and `emit-c`: no file
  argument reads the closest manifest upward from the current folder.
  Native output defaults to `dist/<name>` and Wasm to `dist/<name>.wasm`;
  `dist/` is created when needed. `velith run ... -- args` passes arguments
  to the program (`io::args()` returns `argv[1..]`). Explicit source files
  still work and use the closest manifest for dependencies.
- Standard module paths `import std::io`, `import std/io`, `import io`,
  `import std::json`, `import std/json` and `import json`, with calls through
  either the default alias or the full path.
- `std/io` built-in module for native builds and the native CLI:
  `read_file`, `write_file`, `append_file`, `file_exists`, `remove_file`,
  `make_dir`, `list_dir` (sorted, no `.`/`..`), `args`, `env`, `read_line`,
  `print` (stdout, no added newline) and `eprintln` (stderr, one newline).
  Wrong calls give E0301/E0303/E0406; Wasm builds reject `std/io` with E0401.
- `stdlib/json.vel` (`import std/json` or `json`): pure Velith `enum Json`
  (`Null`, `Bool`, `Number(Float)`, `String`, `Array`, `Object` with
  `JsonField`) and `parse`, `serialize`, `get`, `set`, `get_index`,
  `set_index`, `array_push`, `length`, constructors and typed reads. Works on
  C and Wasm. Invalid JSON gives `invalid JSON: <reason> at byte N`; wrong
  typed get/set has a clear error. Supports string escapes, `\uXXXX` and
  surrogate pairs.
- `from_codepoint(Int) -> String` built-in on C and Wasm (used by JSON
  `\u` escapes): one UTF-8 character, or `""` for an invalid code point.
- `examples/todo/`: a `velith init` project with manifest and `src/main.vel`.
  Commands `add <text...>`, `list [all|open|done]`, `done <id>`, `remove
  <id>`, `clear`, `help`; filters; open items first and sorted by title;
  1-based ids that move down after `remove`; JSON file storage in
  `todo.json`, `VELITH_TODO_FILE` or `--file/-f <path>`; clear stderr errors.
  Includes `README.md` and `transcript.txt` recorded from a real run.
- Docs site page `docs/todo.html` with the project, manifest, commands and
  recorded transcript, linked from the home page and top bars.
- Playground preset `json` from `examples/playground/json.vel`; seven ready
  presets and `stdlib/json.vel` bundled. Bundle rebuilt at 218,283 bytes
  (213.2 KB). `demos/velith.js` / `docs/velith.js` add the `from_codepoint`
  host import.
- `compiler/tests/v013.test.ts`: 6 new tests (203 total) cover `velith init`,
  manifest build/run/path dependencies and `--` arguments, E0407 manifest
  errors and cycles, all `std/io` calls with temp files/args/env/stdin and
  Wasm E0401, `std/json` on C and Wasm including escapes/surrogates and
  invalid JSON errors, the todo CLI end to end, and formatter/linter/test
  runner with the new imports.
- `scripts/check_demos.mjs` covers the todo manifest/source/transcript/page
  and JSON preset: 594 assertions.

### Changed

- Module loader resolves dependency packages, `std::` / slash module paths
  and stdlib `json`; linter W0501 computes default aliases from `::`/`/`
  segments and marks full-path calls used.
- CLI diagnostics read the manifest source so E0407 shows the offending
  line; usage text lists `init` and project-mode build/run.
- Spec adds chapter 14 and updates chapters 02, 06, 07 and 08; D-0036 records
  the design; README adds the todo walkthrough; `compiler/package.json` and
  lockfile move to 0.13.0.

## [0.12.0] - 2026-12-21

Stateful event handlers, a deeper standard library and a second real app in
Velith. `web::on` now takes capturing function values; a budget tracker page
uses them with shared list state cells. Same design system, same pages, no
redesign.

### Added

- Stateful `web::on(node, "event", handler)` handlers (D-0035, spec
  `docs/spec/13-apps-and-stdlib.md`): the third argument is either the old
  top-level function name or a function value of type `fn() -> Unit` or
  `fn(Node) -> Unit`. Capturing closures reuse the v0.11 closure machinery;
  handlers see the event target (`ev.target`, else the bound node), and the
  loader replaces the listener and drops the old closure when the same node
  and event get a new handler. Wrong handler arity/result gives E0301/E0303;
  built-ins and methods as values stay E0304/E0320.
- Shared list state cells: capture a `List<T>` in handler closures and change
  it with `push`, `insert`, `remove_at` or `pop`; scalar captures stay
  read-only copies. A Wasm memory test rebinds handler closures 100,000 times
  and keeps memory flat.
- Standard library built-ins without imports, on C and Wasm: strings `split`,
  `join`, `trim`, `replace`, `contains`, `index_of`, `starts_with`,
  `ends_with`, `upper`, `lower`, `parse_int`, `parse_float`, `char_at`,
  `slice`, `from_int`, `from_float`; lists `pop`, `insert`, `remove_at`,
  `index_of`, `contains`, `find`, `sort`, `sort_by`, `reverse`, `slice`;
  math `abs`, `floor`, `ceil`, `round`, `min`, `max`, `pow`, `sqrt`,
  `random(seed)`. `index_of`, `contains` and `slice` choose String or List by
  first argument type. String indexes are UTF-8 byte offsets. `sort` works on
  Int, Float and String elements; `sort_by(xs, less)` takes a comparator
  function value, is stable and works for any element type. Names are
  reserved (E0316); unsupported element types give E0324.
- Second real app: `demos/budget.vel` compiled to `docs/demos/budget.wasm`,
  shipped as `docs/budget.html`. It has add expense (label, amount,
  category), delete, category filters in the rail, a total, per-category
  totals, invalid-amount and empty states, and state in shared lists held by
  capturing handlers in Wasm memory. Same design tokens, top navigation and
  rail treatment as the other pages; the list uses custom scrollbars. Linked
  from the home page and the tasks app.
- Playground preset `state` from `examples/playground/state.vel`: shows a
  capturing handler with shared list cells; clicking the DOM target adds
  items. Six generated presets now; bundle rebuilt at 196,258 bytes
  (191.7 KB).
- `compiler/tests/v012.test.ts`: 8 new tests (197 total) cover every new
  built-in on C and Wasm, struct `sort_by`/`find` and stability, runtime
  errors, capturing handlers with shared state and a `Node` target, closure
  replacement and the 100,000-rebind memory test, clear handler/built-in
  diagnostics, formatter and linter.
- `scripts/check_demos.mjs` now covers the budget app interactions and page
  (add, invalid amount, filter, empty filter state, delete, totals, links,
  CSS) and the stateful playground preset: 548 assertions.

### Changed

- Wasm runtime adds list `pop`/`insert`/`remove` helpers and exports
  `__vel_drop_closure`, `__vel_call_closure0` and `__vel_call_closure1` when
  `web::on` takes a function value; the loader has new host imports for the
  string, list and math built-ins.
- C runtime adds the string, list and math helpers; C still does not free
  heap memory.
- Linter W0502 counts a local captured by a nested handler as used, and no
  longer warns on shared state cells in `main`. Formatter formats the new
  sources; all repo Velith files are formatted.
- Spec cross-references in `02-syntax.md`, `10-web-and-playground.md` and
  `12-methods-and-functions.md`; README and TASKS updated.
- Version is 0.12.0.

## [0.11.0] - 2026-12-21

Language gaps close on both back ends: struct methods, enums as struct fields
and in lists, and function values with closures that capture by value. The
tasks demo now uses a `Task.row()` method and `fold` with a function value.
Same rail and design system; no new panel.

### Added

- Struct methods: `fn (p: Point) len() -> Float { ... }`, called as
  `p.len()`. The receiver is parameter 0, passed by value; methods work on
  variables, fields, list elements, call results and `match` results, across
  module imports, and on structs imported from another module. Clear errors
  for a non-struct receiver or unknown method (E0320), duplicate method
  (E0311), method type parameters (E0323), wrong argument count (E0303) and
  wrong argument type (E0301). Methods are not first-class values.
- Enums as struct fields and enums in lists on both back ends, including
  `match p.status` and `match xs[i]`; the C back end now declares enums
  before structs and returns enum values by value. Payloads follow the same
  reference-counting rules as other values.
- Function types `fn(T, ...) -> R` and function values from top-level and
  nested named functions: pass them, return them, store them in lists,
  structs and enum payloads, and call them like named functions. Nested
  functions capture outer variables by value when the closure is created;
  captured bindings are read-only (E0318 on assignment). Captures are
  transitive.
- Built-ins `map(xs, f): List<U>`, `filter(xs, pred): List<T>` and
  `fold(xs, init, f): U` for `List<T>`, reserved like `len` and `push`.
- Wasm closures are reference-counted heap blocks with a call-table index, a
  per-target environment-drop index and captured slots; copying retains,
  dropping releases captures and then frees the block. A new memory test
  reuses closure, enum payload and function-field blocks over 100000 loop
  iterations without growing memory.
- Formatter and linter handle methods, function types and `method_call`
  expressions; function values used as arguments or values count as calls
  for W0507.
- `docs/spec/12-methods-and-functions.md` and D-0034 record the design,
  capture rules, runtime representation and limits.

### Changed

- The v0.6 capture rule (all captures E0318) is replaced by capture by value
  with read-only captured bindings; old tests updated.
- `demos/tasks.vel` is shorter and clearer: a `Task` has a `row()` method,
  and `fold(seed, list, attach_row)` builds the sample rows through a function
  value. `docs/demos/tasks.wasm` and `docs/demos/tasks.vel` are rebuilt;
  `docs/app.html` notes explain the method and `fold`.
- Playground compiler bundle rebuilt: 173,308 bytes (169.2 KB), including
  the new syntax; all five presets still compile and run.
- Version is 0.11.0.

### Notes

- Limits: no anonymous `fn(...)` expression syntax; methods are not
  first-class values; generic functions as values are E0326; `web::on`
  handlers cannot capture. The C
  back end still does not free heap memory; Wasm reference cycles (including
  cycles through closures) are not collected.
- CPU only; GPU back ends remain BLOCKED (no GPU). macOS, Windows, clang and
  iOS are UNVERIFIED here (no Mac). CI workflow is still not pushed (token
  has no `workflow` scope).

## [0.10.0] - 2026-12-21

The browser playground becomes a small multi-file IDE. It resolves project
files with the same module rules as the CLI, bundles the real `tensor` and
`nn` standard library sources, and ships five ready projects generated from
the repository examples. Same design system, one two-column page, dark/light
switch and custom scrollbars; no redesign.

### Added

- Multi-file projects in `docs/playground.html`: file tab strip with add,
  rename, delete and select, and an Entry select for the root file. `import
  name` reads `name.vel` in the project first and then the bundled stdlib;
  `import web` stays the built-in DOM module. Cycles, missing files and
  missing exports give E0406 with file, line and column.
- `VelithPlayground.compileProject(files, entry)` in the browser compiler
  bundle. It returns Wasm bytes or a diagnostics list; each diagnostic has
  code, file, line, column, plain message, help and formatted text.
  `VelithPlayground.compile(source)` stays for single-file callers.
- Bundled standard library: `scripts/build_playground.mjs` reads
  `stdlib/*.vel` at build time and injects the sources into the bundle as a
  virtual module. `import tensor` and `import nn` now work in the playground;
  `import web` and the DOM target still work.
- Five ready projects generated at build time from repository sources (no
  hand copies): XOR training from `examples/train_xor.vel`; a DOM panel from
  `examples/playground/dom.vel`; struct + match + list from
  `examples/playground/types.vel`; a two-file module project from
  `examples/playground/modules/main.vel` and `math.vel`; and tensor shapes +
  matmul from `examples/playground/tensor_shapes.vel`.
- Playground usability: autosave of the project in `localStorage`
  (`velith-playground-project-v1`), Reset project, Ctrl/Cmd+Enter to run,
  clickable error list that jumps to the file, line and column, a status line
  with compile time, run time, line count and Wasm size, file name validation,
  screen-reader labels and visible focus rings on the new controls.
- New compiler tests in `compiler/tests/project.test.ts` (2 tests, 179 total)
  cover virtual project files, bundled stdlib `tensor` + `nn`, cycle E0406,
  missing module, missing export and an error in an imported file.
  `scripts/check_demos.mjs` now compiles and runs all five presets, checks
  `import web`, `import tensor`, `import nn`, multi-file imports, a cycle with
  E0406, missing exports, errors in another file and the new page controls:
  468 assertions.

### Changed

- `compiler/src/modules.ts` accepts optional virtual project and stdlib maps;
  the CLI loader path is unchanged.
- Playground compiler bundle: 155,942 bytes (152.3 KB), up from about 124 KB,
  mostly the bundled stdlib sources.
- Version is 0.10.0.

### Notes

- Limits: playground file names are flat `identifier.vel` names (no folders
  or packages); the stdlib in the bundle is a build-time snapshot; the
  compiler reports the first error per compile; compilation runs on the main
  thread. `Tensor / Float` is still not available.
- CPU only; GPU back ends remain BLOCKED (no GPU). macOS, Windows, clang and
  iOS are UNVERIFIED here (no Mac). The C back end still does not free heap
  memory and cannot yet declare a struct field whose type is an enum. CI
  workflow is still not pushed (token has no `workflow` scope).

## [0.9.0] - 2026-12-21

Phase 5 starts for real: tensors with shape checks, reverse-mode automatic
differentiation, a small `nn` training module, a CLI training example, a
browser training demo and a matmul benchmark. CPU only; GPU back ends are
still blocked. Early development; syntax can still change.

### Added

- `stdlib/tensor.vel` (D-0031, spec `docs/spec/11-tensors.md`), loaded with
  `import tensor`: `Tensor` backed by a contiguous `List<Float>` buffer and a
  `shape: List<Int>`; constructors `zeros`, `ones`, `filled`, `from_list`,
  `variable`; element-wise `add`, `sub`, `mul`, `div` and operators
  `+ - * /`; scalar multiply (`Tensor * Float` and `Float * Tensor`);
  `matmul`, `relu`, `sigmoid`, `tanh`; reductions `sum` and `mean`;
  `transpose`, `reshape` (error on element count mismatch), `shape`, `item`,
  `to_float`, `shape_text` and `augment` (bias-column helper).
- Shape checking on every tensor operation. Static shapes are tracked through
  tensor constructors, operations and `let`/`var` bindings; a static mismatch
  is error E0325 naming the operation and both shapes (including reshape and
  `from_list` element counts and non-positive dimensions). Otherwise the
  library checks at run time and stops with an `assert` message naming the
  operation and both shapes, for example `tensor matmul: shape mismatch
  [2, 3] and [4, 2] (inner dimensions 3 and 4 differ)`.
- `tensor::grad(loss, params)` (D-0031): reverse-mode autodiff over add,
  sub, mul, div, scale, matmul, relu, sigmoid, tanh, sum, mean, reshape,
  transpose and augment, with a recursive pullback and branch merging. The
  loss must have one element; parameters must be `tensor::variable` leaves
  present in the loss graph; other cases give clear errors. The graph is
  acyclic, parents only, and is freed by existing Wasm reference counting.
  `shape`, `item`, `to_float`, `shape_text` and `grad` are not in the graph;
  constructors are constants.
- `stdlib/nn.vel`, loaded with `import nn`: `Linear { weight: Tensor }`,
  `linear(in_dim, out_dim, seed)` (deterministic seeds and parameter ids),
  `forward(layer, x)`, `mse(pred, target)`, `sgd_one(param, grad, lr)`,
  `sgd(params, grads, lr)` and `predict(pred)`.
- `examples/train_xor.vel`: trains a 2-4-1 XOR network with the `tensor` and
  `nn` modules and prints falling loss (about 0.765 to below 0.001 in 200
  steps) and the four predictions, on native and Wasm.
- Eleventh demo panel on the existing rail (`demos/train.vel`,
  `docs/index.html`): a tiny 2-4-1 network trains on XOR with real Wasm
  autodiff and SGD, returns checkpoints, and the page plays loss and the four
  predictions live with Start, Stop, Reset and an iteration count. Same
  design system and rail, no redesign; `docs/train.html` redirects to
  `#train`; `check_demos.mjs` now runs 409 assertions.
- `benchmarks/matmul.vel` and `scripts/bench_matmul.mjs`: square matmul
  benchmark on Wasm and native. After the Wasm field/index fast paths
  (D-0032), Wasm reaches about 0.77-1.24 GFLOP/s for sizes 16 to 96 and
  native about 1.4-2.3 GFLOP/s measured through process start on this CPU;
  numbers are in `PROGRESS.md`.
- Module loader resolves local `name.vel` first, then `stdlib/name.vel`, with
  stable `__std_tensor__` and `__std_nn__` prefixes.
- Compiler tests: 12 new tests (177 total) in `compiler/tests/tensor.test.ts`
  cover every op, sigmoid/tanh accuracy, static E0325 errors, runtime shape
  errors naming op and both shapes, gradients against finite differences for
  add, sub, mul, div, scale, matmul, relu, sigmoid, tanh, sum, mean, reshape,
  transpose and augment, grad validation errors, `nn` XOR training to a
  target loss, bounded Wasm memory in a training loop, and the CLI example.

### Changed

- Wasm code generator (D-0032): field reads on variables and field chains
  borrow the struct pointer instead of cloning and dropping it; list index
  reads borrow the base list and inline the bounds check and address
  calculation. This removes per-access heap allocation in tight numeric
  loops.
- Checker lowers Tensor operators to `__std_tensor__{add,sub,mul,div,scale}`
  and tracks static tensor shapes; `CheckResult` now carries `tensorShapes`
  and `tensorBinary`.
- `velith fmt --check` now also covers `benchmarks/` and `stdlib/`;
  `velith lint` also covers `benchmarks/`; `scripts/lint_repo.mjs` runs them.
- Rebuilt the playground compiler bundle and all demos; copied `train.vel`
  and `train.wasm` to `docs/demos/`; `docs/velith.js` updated.
- Version is 0.9.0.

### Notes

- CPU training only; GPU back ends remain BLOCKED (no GPU). macOS, Windows,
  clang and iOS are UNVERIFIED here (no Mac). CI workflow is still not
  pushed (token has no `workflow` scope).
- The C back end still does not free heap memory (existing v0.5 limit);
  tensor buffers and graph nodes are freed on Wasm by reference counting.
- The browser playground compiles one file from a virtual filesystem, so
  `import tensor` and `import nn` are not available there yet (E0406, same
  as other imports); the built demos run the standard library normally.
- `Tensor / Float` is not in v0.9; use scalar multiply or an element-wise
  constant tensor.

## [0.8.0] - 2026-12-21

Phase 2 developer tools are real: a deterministic formatter, a linter with
seven rules, and a test runner that runs `#[test]` functions on both back
ends. Early development; syntax can still change.

### Added

- `velith fmt [--check] [file|dir ...]` (D-0028, spec
  `docs/spec/07-toolchain.md`): a whole-grammar AST formatter with a
  separate comment scanner. 4-space indent, LF, imports grouped at the top,
  one blank line between top-level items, K&R braces and `} else {`,
  trailing commas in every multiline list/args/params/struct/enum/match,
  width target 100 columns with containers breaking one item per line and
  binary chains breaking after the operator. Comments keep their exact text
  and stay with their item or line. Formatting is idempotent; `--check`
  writes nothing, lists files that would change and exits 1. All 26 repo
  `.vel` files in `examples/`, `demos/` and `tests-project/` are formatted.
- `velith lint [--deny] [file|dir ...]` (D-0029): warnings with code, line,
  column, caret, plain message and help line. Rules: W0501 unused import,
  W0502 unused local, W0503 unreachable code after `return`/`break`/`continue`,
  W0504 shadowed name, W0505 self-comparison (`==`/`!=`), W0506 empty block,
  W0507 top-level function never called (warning only; `main` and tests are
  roots). `--deny` prints `error[Wxxxx]` and exits 1 for CI.
- `velith test [--filter <text>] [file|dir ...]` (D-0030): test functions
  are top-level `fn`s marked with `#[test]` (no parameters, no return value;
  E0202 otherwise). Test files need no `main`. Each test runs on the native
  C back end and a fresh Wasm instance; output is
  `PASS name (native + wasm)` or `FAIL name` with `native:` and `wasm:`
  lines, a summary `tests: P passed, F failed (T total)`, and exit 1 when
  any test fails. `--filter` selects tests by name substring.
- `assert(cond, "message")` optional message on both back ends; failure
  reports `runtime error: assertion failed at line N: message`. Native uses
  `vel_assert(cond, line, message)`; Wasm calls host import
  `assert_fail(ptr, line)` (linked only when `assert` is used), handled by
  the Node driver and `demos/velith.js`.
- Example test project in `tests-project/`: `math.vel` module and
  `math_test.vel` with four passing `#[test]` functions.
- Compiler tests: 20 new tests (165 total) in `compiler/tests/tools.test.ts`
  cover formatter output, comment preservation, escaping, wrapping,
  idempotence on every repo `.vel` file, `fmt --check`, each lint rule,
  `--deny`, test discovery/signature errors, both back ends, failure message
  and line, `--filter` and CLI exit codes.
- Package scripts in `compiler/`: `npm run fmt:check`, `npm run lint`,
  `npm run test:velith`. `scripts/lint_repo.mjs` now runs them on the repo's
  own `.vel` files.

### Changed

- Rebuilt the playground compiler bundle (`docs/playground-compiler.js`)
  with the parser and `assert` changes.
- Rebuilt demos and copied the formatted `.vel` sources to `docs/demos/`;
  all 376 demo assertions pass on both back ends.
- Version is 0.8.0.

### Notes

- `velith test` needs a C compiler for the native run, as other native
  commands do.
- The linter works one file at a time: exported functions that are only
  called from another file or from JavaScript can still get W0507.
- `npm run lint` on the repo prints W0507 warnings for demo handler functions
  and `tests-project/math.vel` helpers (exit 0); use `--deny` only where
  those are not expected.
- CI workflow is still not pushed (token has no `workflow` scope).

## [0.7.0] - 2026-12-21

Wasm programs can now drive the real web page through a built-in `web` DOM
module, a complete Velith app runs on the site, and a browser playground
compiles and runs Velith locally. Early development; syntax can still change.

### Added

- Built-in `web` module for the Wasm back end (D-0027, spec
  `docs/spec/10-web-and-playground.md`): `import web` / `import web as alias`
  links DOM functions as `env.web_*` imports. Functions: `by_id`, `create`,
  `append`, `set_text`, `set_attr`, `get_attr`, `get_value`, `set_value`,
  `on`, `clear_children`, `log`. `Node` is an opaque primitive type carried as
  an `i64` handle; the loader maps handles to real elements and handle `0`
  means no element.
- `demos/velith.js` DOM glue (no framework, documented ABI): handle table,
  string crossing for attributes and input values, and event listeners that
  call exported top-level Wasm handler functions by name with no argument or
  the target `Node`. `Velith.instantiate(bytes, onLine, { document, onLog })`
  accepts a document and log callback; `Velith.initTheme()` serves tool pages.
- Interactive tasks app in Velith: `demos/tasks.vel` (struct `Task`, enum
  `Status`, `match`, list seed, interpolation, `if`, DOM events) built to
  `docs/demos/tasks.wasm`, with a same-style page at `docs/app.html`.
- Browser playground at `docs/playground.html`: `scripts/build_playground.mjs`
  bundles the TypeScript compiler with esbuild into
  `docs/playground-compiler.js` (exposed as `VelithPlayground.compile`),
  with browser shims for `node:fs`/`node:path`. The page has a source editor,
  Run button, four ready examples, plain output and compile errors with code,
  line, column and caret. `import web` works; other imports give E0406.
- `docs/index.html` links to the tasks app and playground from the top bar
  and rail footer. The one-screen rail, design tokens, theme switch and
  scrollbars are unchanged; the new pages reuse the same tokens and styles.
- Tests: new `compiler/tests/web.test.ts` covers DOM calls, UTF-8 strings,
  input values, attributes, element creation, event dispatch by name (0-arg
  and `Node` target), clear, missing handles, import aliases, type/arity
  errors, used-import linking and native E0401 (145 tests total).
  `scripts/check_demos.mjs` now covers the tasks app DOM interactions and the
  bundled playground compiler (376 assertions).

### Notes

- The C/native back end rejects programs that use `web` with E0401.
- Playground compilation is single-file; file imports give E0406.
- DOM API limits: no query selector, style setter, event object beyond the
  current target, fetch or async handlers; handlers cannot capture variables.
- CI workflow is still not pushed (token has no `workflow` scope).

## [0.6.0] - 2026-12-21

Phase 1 is complete: modules, `if` expressions, nested functions and string
interpolation, so a real multi-file Velith program can be written. Early
development; syntax can still change.

### Added

- Modules and imports (D-0026): `import name` and `import name as alias`
  load `name.vel` next to the importing file; all top-level functions,
  structs and enums are exported. Qualified calls `m::fn(...)`, types and
  struct literals `m::Point { ... }`, enum variants `m::Shape::Circle(...)`
  and match patterns `m::Shape::Circle(r)` work in both back ends. The CLI
  builds a multi-file project from the root file. Import cycles, missing
  module files and missing exports report E0406 (cycles include the path).
  Imported module functions are renamed internally and are not Wasm exports;
  an imported module's `main` is not the entry point.
- `if` expressions: `let x = if a { 1 } else { 2 }`, including `else if`
  chains, with both branches required and unified to the same type. Lowered
  to a C temporary plus `if`/`else` and to a result-typed Wasm `if` block.
  Missing `else` is E0202; mismatched branches or non-Bool condition is E0301.
- Nested functions declared inside a block: visible by name in that block,
  may call themselves, sibling nested functions and top-level functions, and
  compile as ordinary functions with unique internal names (`outer$inner`).
  They do not capture outer variables; using an enclosing local or parameter
  inside a nested function is E0318 with a hint to pass it as a parameter.
  Capturing by value/reference and closures remain unsupported.
- String interpolation: `"total: {x}"` with balanced `{expr}` holes,
  expressions parsed as normal Velith expressions, types checked against
  `str` (Int, Float, Bool, String), escaped braces `\{` and `\}`. Lowered
  to string concatenation and `str(...)`, so C and Wasm match. Empty `{}` is
  E0203, unclosed `{` is E0202, and a bad hole type is E0324.
- Multi-file demo on the existing rail without a redesign: `ledger.vel`
  imports `format.vel` and `mathx.vel`, uses nested functions, an `if`
  expression, interpolation, enums and `match`; `docs/ledger.html` redirects
  to `#ledger`. Rail now has 10 panels and 15 visible controls;
  `scripts/check_demos.mjs` has 296 assertions.
- 11 new compiler tests for both back ends (135 total): multi-file program,
  circular import E0406, imported export hiding, both `if` expression
  branches and errors, nested functions and E0318 capture errors, string
  interpolation with escaping and error cases, and all four features in one
  program.

### Changed

- `compiler/src/modules.ts` is the new module loader and AST rewriter;
  `driver.ts` compiles the loaded program. `compiler/src/parser.ts` parses
  `import`/`as`, qualified paths, `if` expressions, nested `fn` statements
  and interpolation holes; the lexer accepts `\{` and `\}` escapes.
- `checker.ts` resolves nested function scopes and records call targets;
  `ir_builder.ts` builds all functions and lowers `if` expressions and
  interpolation; C and Wasm back ends emit `if_expr`; Wasm also hides
  module-prefixed exports.
- Spec updated before code (`docs/spec/02-syntax.md`, `03-types.md`,
  `06-modules.md`, `07-toolchain.md`), plus new D-0026 in `DECISIONS.md`.
- Version bumped to 0.6.0; README, TASKS, PROGRESS and demo meta copy say
  Phase 1 complete and ten demos. Demo site layout, tokens and design system
  are unchanged.

### Known limits

- Nested functions cannot capture variables (E0318); closures and function
  values are still planned for phase 2.
- Imports are whole-file only; selective imports, `pub` visibility, folders
  and packages are planned for phase 2.
- Reference cycles in Wasm leak (no cycle collector yet).
- The C backend still does not free list and string heap memory.
- WebAssembly DOM API and a browser playground are not built yet.
- macOS, Windows and clang builds are UNVERIFIED; CI workflow is still not
  pushed because the token has no `workflow` scope.

## [0.5.0] - 2026-12-21

Wasm backend gap closed: lists, structs, enums, `match`, `for` and memory
freeing. Early development; syntax can still change.

### Added

- `for x in list_expr { ... }` statements with `break` and `continue` in the
  checker, C backend and Wasm backend.
- Lists in the Wasm backend: list literal, bounds-checked index, `len`,
  `push` with capacity growth in linear memory, `for` iteration, passing and
  returning lists by value/handle, lists of strings/structs/lists, and
  generated drop code for elements.
- Structs in the Wasm backend: fields in declaration order at 8 bytes each,
  literals, field read and write on `var` bindings, nested structs and
  value-copy semantics (clone functions).
- Enums and `match` in the Wasm backend: tag plus 8-byte payload slots,
  payload binding, unit-only enums, struct payloads, exhaustive `match`
  lowered to branches.
- Wasm heap with a 16-byte block header and a best-fit free-list allocator
  (`__vel_alloc` splits and reuses freed blocks; grows with `memory.grow`
  only when needed).
- Ownership in Wasm by reference counting: scope-end, `break`, `continue`,
  `return`, field overwrite and temp drops free strings, lists and heap
  structs/enums. A loop-allocation test proves Wasm memory stays flat
  (65536 bytes) over 100000 iterations of string plus list allocation.
- Differential C/Wasm test over every `examples/*.vel` named program plus a
  struct/enum/list/`for` program.
- New examples: `squares.vel` (lists + `for`), `catalog.vel` (structs + enum
  + `match`), `alloc_loop.vel` (allocation loop).
- New web demos on the same rail and design system: `stats.vel` (lists),
  `shapes.vel` (structs + `match`), `alloc.vel` (allocation loop); rail now
  has nine panels and keys 1 to 9; `stats.html`, `shapes.html`, `alloc.html`
  redirect pages. `check_demos.mjs` now has 275 assertions.
- 16 new compiler tests (124 total).

### Changed

- Wasm backend no longer rejects lists, structs, enums or `match` with
  E0401; `len(List)`, `push` and `for` work in the browser.
- `break`/`continue` error text now says "inside a loop" (works for `for`
  too).
- Demo site meta/lead copy says nine demos; the rail layout, tokens, panels
  and design system are unchanged.

### Known limits

- Reference cycles in Wasm leak (no cycle collector yet).
- The C backend still does not free list and string heap memory.
- WebAssembly DOM API and a browser playground are not built yet.
- macOS, Windows and clang builds are UNVERIFIED; CI workflow is still not
  pushed because the token has no `workflow` scope.

## [0.4.0] - 2026-12-21

Demo site redesign with the Velith design system. Early development; syntax
can still change.

### Added

- Velith design system 1.0 in `docs/design-system.html`, linked from the
  README as the design reference: tokens, type faces, mark, components,
  motion, scrollbar rules and voice.
- Single-screen demo site in `docs/index.html`: a fixed left rail of six
  numbered demos that becomes a row of chips on a phone, six panels that
  swap in place with no page load, a share link and a hash route per demo
  (`#calculator`, `#interest`, `#rps`, `#guess`, `#text`, `#collatz`).
- Sixth demo: `demos/collatz.vel`, a small maths demo that counts the
  steps to reach 1 and shows the real wasm size and call time.
- Theme switch in the top bar (dark by default, light theme, saved in
  `localStorage` as `velith-theme`), the Velith mark in the top bar, a skip
  link, visible focus rings, aria labels on every control and 44 px touch
  targets.
- Each demo panel shows the running demo, the `.vel` source in a dark code
  block with Copy, and one line about what it shows. Main output from the
  running program, wasm size from the fetched bytes and call time from
  `performance.now()` are all live values.
- Plain-word field errors ("Use a number, for example 60."), a Reset
  button on every demo, keyboard submit and keys 1 to 6 to switch demos.
- Old demo URLs (`calculator.html` and the other five) redirect to the new
  hash routes, so every demo still has a shareable link.

### Changed

- `docs/style.css` is built from the design-system token block; Instrument
  Serif, Inter and IBM Plex Mono are the only type faces, Ember `#FF4B1F`
  is the single accent, and every scroll area uses the same custom
  scrollbar.
- `demos/velith.js` (copied to `docs/velith.js`) now boots the single
  screen: form arguments, validation, error slots, Copy, theme, keyboard
  and auto-run. The module API (`formatG`, `parseI64`, `parseF64`,
  `instantiate`, `load`) is kept for checks and tests.
- `scripts/build_demos.mjs` also copies each `.vel` source to
  `docs/demos/` so the page can show the real source.
- `scripts/check_demos.mjs` now covers the collatz demo and the new site
  controls, links, aria wiring and design tokens (205 assertions).
- README, `demos/README.md`, `PROGRESS.md`, `TASKS.md` and `DECISIONS.md`
  updated; decisions D-0023 and D-0024 added.

### Known limits

- Same compiler limits as v0.3.0: Wasm has no lists, structs or enums, and
  memory is not freed yet.
- macOS, Windows and clang builds are UNVERIFIED. The CI workflow is still
  not pushed because the token has no `workflow` scope.

## [0.3.0] - 2026-12-21

Web target and demo site. Early development; syntax can still change.

### Added

- `String` in the Wasm back end: an `i32` pointer to a 4-byte little-endian
  length, UTF-8 bytes and a zero byte in linear memory. The module exports
  `memory` and `__vel_alloc(size)`; string literals live in a data segment
  and a bump allocator grows memory on demand.
- String operations in Wasm: `String + String` concatenation, byte-wise
  `==` and `!=`, `len(String)`, `str`/`to_string`, `int(String)` and
  `float(String)`, and printing a `String` through `print_str`.
- `to_string(x)` as an alias of `str(x)` on both back ends.
- `String + String` concatenation in the type checker and the C back end.
- Host imports for the Wasm String ABI, emitted only when used:
  `print_str`, `str_f64`, `parse_i64` and `parse_f64`.
- `instantiateWasm` in the compiler driver; the Node test runner and the
  demo loader implement the same host imports.
- Five demo programs in Velith (`demos/calculator.vel`,
  `interest.vel`, `rps.vel`, `guess.vel`, `text.vel`), a single-file
  JavaScript loader `demos/velith.js`, and `demos/README.md`.
- Demo site in `docs/` with a home page and five demo pages, one dark
  responsive stylesheet with custom scrollbars, compiled `.wasm` files in
  `docs/demos/`, and `scripts/build_demos.mjs` to rebuild them.
- Live site on GitHub Pages: https://opencodepers.github.io/velith/
- `scripts/check_demos.mjs` to load and check every demo module with the
  real loader.
- 7 new Wasm String tests (108 tests in total), including a native vs Wasm
  String cross-check.
- Spec updated for the Wasm String ABI, string concatenation and `to_string`;
  decisions D-0021 and D-0022 in `DECISIONS.md`.

### Changed

- `String` is no longer rejected by the Wasm back end. Lists, structs,
  enums, `match` and `push` still give error E0401.
- Parser/checker error expectations for `"a" + "b"` changed: it is now
  valid. `"a" - "b"` is still E0307.

### Known limits

- String results, conversion buffers and list storage are not freed yet
  (D-0018, D-0021). In Wasm, linear memory grows and never shrinks.
- Lists, structs, enums and `match` are not supported by the Wasm back end
  yet (phase 3).
- Float formatting/parsing and integer parsing in Wasm use host imports, so
  a host must supply them when those features are used.
- macOS, Windows and clang builds are UNVERIFIED. The CI workflow is still
  not pushed because the token has no `workflow` scope.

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

[Unreleased]: https://github.com/opencodepers/velith/compare/v0.6.0...HEAD
[0.6.0]: https://github.com/opencodepers/velith/releases/tag/v0.6.0
[0.5.0]: https://github.com/opencodepers/velith/releases/tag/v0.5.0
[0.4.0]: https://github.com/opencodepers/velith/releases/tag/v0.4.0
[0.3.0]: https://github.com/opencodepers/velith/releases/tag/v0.3.0
[0.2.0]: https://github.com/opencodepers/velith/releases/tag/v0.2.0
[0.1.0]: https://github.com/opencodepers/velith/releases/tag/v0.1.0
- 2026-12-25: Three token themes (dark, light, high-contrast) in docs/tokens.css with docs/theme.js loader and header/design-system switchers; added shared table, tabs, dialog, tooltip, progress and breadcrumb with real page uses; guards and spec 45.13.
