# Progress

- **v0.89.0 Multi-enum/Bool schema, Int division edge cases, product and sum_map_inc, E0340 and REPL :type (2026-12-27).** The bounded user-enum schema now accepts several independent enums and `Bool` fields, extra parameters, returns and literals with owned, globally unique constructor terms; `enum_induction` selects the target enum from the goal type. `stdlib/wideproof.vel` adds `enum BList`, `blen`, `bappend`, `bfirst`, `wide_blist_len_append` (8 steps), `wide_blist_first` (2), `wide_two_enums` (6) and eleven Int division/remainder edge theorems (zero dividend, self divisor, unit divisors, negative-divisor sign laws, negative divisor remainder bound; each 2 steps). False `idiv(7, 0) == 0` and `irem(7, 0) == 0` fail `P004`; runtime `E0331` zero-divisor, `E0330` overflow and `MIN % -1 == 0` rules are tested on C and Wasm, and the language has no Int floor/ceil operators. `stdlib/mathproof.vel` adds runtime `product` and proofs `product_nil`, `product_zero_elem`, `product_single`, `sum_map_inc`. `E0340` names a same-scope mutable redeclaration with identical message, help and span on C and Wasm; REPL `:type <expr>` prints inferred types. Numbers: wideproof 48/197 (365 claims), mathproof 24/220 (308 claims), six proof files 108/650, kernel 4148 formatted lines, `compiler/tests/v089.test.ts` 6 tests (502 total). Spec chapters 50/51 and 07/13/16/38 plus mirrors, README, ROADMAP, TASKS, DECISIONS D-0198, generated data, playground bundle and version 0.89.0 are updated. General enum induction, `product_append`/`product_reverse`, machine overflow proofs and the debugger stay open; static site frontage stays v0.88.0 for `website-update-v0.89.0.md`; WebGL browser check SKIPPED in this environment.

- **Docs site v0.88.0 frontage update (2026-12-27).** The static site frontage now reads v0.88.0 (`docs/site-version.js`, all labels and listed current-release prose, `check_site` guards, v043-v080 static assertions, proofs count 53/421), historical v0.85/v0.86/v0.87 prose stays, and the v0.88 proofs section covers bounded user enum schema (`PList`, `enum_induction`), Int division/remainder/ordering laws with limits, `sum_append`/`sum_reverse`, `E0339` and REPL persistence. `docs/errors.html` adds the runnable `E0339` card and real `:help`/`:save`/`:load`/`:history` transcripts; `docs/language-enums.html` adds the v0.88 notes and spec 50 link; `docs/index.html` updates its proof counts. `docs/playground-compiler.js` was rebuilt from v0.88.0 with `sums` and `intdiv` presets. Checks: `check_site` 9923 checks, `check_demos` 1475 assertions, typecheck, playground build and Node tests 496/496.

- **v0.88.0 User enum schema induction, Int division/remainder/ordering laws, sum lemmas, E0339 and REPL persistence (2026-12-27).** The proof kernel adds bounded schema-driven constructors and model-function equations for one user enum per proof file (fields only `Int` or itself; single-match structural model functions; drift fails `P013`) and the generic `enum_induction` rule (kernel 3379 -> 4074 formatted lines, no new axiom). `stdlib/wideproof.vel` proves `wide_plist_len_append` for user enum `PList` by `enum_induction` (8 steps) and adds `idiv`/`irem`/`ipos` reductions with nine Int division/remainder/ordering theorems (recombination under non-zero syntactic divisors, trunc-toward-zero literals, remainder magnitude bound, ordering preservation/cancellation); false floor/remainder and PList claims fail `P004`. `stdlib/mathproof.vel` adds `sum_append` and `sum_reverse` (Nat/`List<Nat>` only). Counts: wideproof 34/159 (281 claims), mathproof 20/194 (268 claims), six files 90/586. `E0339` names a same-scope immutable shadow identically on C and Wasm. `velith repl` adds persistent history, `:history`, `:save` and `:load`. `compiler/tests/v088.test.ts` adds 5 tests (496 total). Spec chapter 50, mirrors, README, ROADMAP, TASKS, DECISIONS D-0196, generated data, playground bundle and version 0.88.0 are updated; general enum induction is still open with exact limits stated, and the static site frontage stays at v0.87.0 for `website-update-v0.88.0.md`.

- **Docs site v0.87.0 frontage update (2026-12-27).** The static site frontage now reads v0.87.0 (`docs/site-version.js`, 56 labels on 33 pages, current-release prose and `check_site` guards), historical v0.85/v0.86 proof prose stays, and the v031-v080 tests expect v0.87.0. Feature docs cover v0.86 `pub` fields and methods (`E0336`/`E0337`), stdlib text/time helpers and v0.87 `chain_induction` on the fixed `Chain` type with `wide_chain_len_append`, the `P004` counterexample `clen(cappend(end(), end())) == 1`, five more Int laws, `std::text` `starts_with`/`ends_with`/`replace_all`, `E0338` and `velith repl [--wasm]`; limits plainly state general enum induction is still open and the REPL has no history, completion, highlighting or in-REPL proof checking. `docs/errors.html` adds five runnable examples (private members, `E0336`, `E0337`, `E0338`, text/time helpers) plus a real captured REPL transcript; `docs/language-enums.html` shows the real `E0338` diagnostic; `docs/proofs.html` adds the Chain `P004` counterexample. `docs/runnable.js` supports multi-file projects and `scripts/check_site.mjs` now compiles every `data-run` example on every page and fails on any shown output or diagnostic drift. `docs/playground-compiler.js` was rebuilt from v0.87.0 source. Checks: `check_site` 9825 checks, `check_demos` 1471 assertions, Node tests 491/491.
- **v0.87.0 Chain induction subset, more Int laws, text helpers, E0338 and REPL (2026-12-27).** The proof kernel adds the fixed `Chain` enum type (`End | Link(Int, Chain)`), `end()`/`link` terms, `clen`/`cappend` model functions and the named `chain_induction` rule (3169 -> 3379 formatted lines, no new axiom or trusted hole). `stdlib/wideproof.vel` declares real `enum Chain` with `clen`/`cappend`, checks `wide_chain_len_append` by `chain_induction` (8 steps), and adds five Int laws (`wide_int_mul_sub_distrib`, `wide_int_mul_sub_distrib_left`, `wide_int_mul_neg_neg`, `wide_int_mul_neg_one`, `wide_int_add_sub_right`), for 23 theorems / 136 steps (221 explanation claims) and 77 theorems / 539 steps across six files; false Int and Chain claims fail P004 and Chain bridge drift fails P013. General enum induction remains open because the kernel has a fixed type/term vocabulary and fixed reduction table; arbitrary enums need schema-driven constructors and model-function equations. `std::text` adds byte-based `starts_with`, `ends_with` and `replace_all` with limits. `E0338` names a non-Bool match guard (`error[E0338]: match guard must be `Bool`, found `Int``) with a help line identical on C and Wasm. `velith repl [--wasm]` adds a line-based REPL with stored definitions, persistent `let`/`var`, expression auto-print, `:help`/`:reset`/`:show`/`:quit`. `compiler/tests/v087.test.ts` adds 5 Node tests (491 total). Spec chapter 49 and chapters 07/13/16/38/README plus mirrors, docs/proofs.html, README, ROADMAP, TASKS, DECISIONS D-0194, generated data and version 0.87.0 are wired; the static site frontage stays at v0.85.0 for the website chat.
- **v0.86.0 Int multiplication laws, field and method visibility and stdlib helpers (2026-12-27).** `stdlib/proof.vel` `imul` now normalizes signs and distributes over `iadd` on both sides (3154 -> 3169 formatted lines, no new rule, axiom or trusted hole). `stdlib/wideproof.vel` adds `wide_imul` and six checked Int multiplication laws: `wide_int_mul_comm` (13 steps), `wide_int_mul_assoc` (17), `wide_int_mul_distrib` (2), `wide_int_mul_zero` (2), `wide_int_mul_one` (2), `wide_int_mul_neg` (2), taking `wideproof.vel` to 17 theorems / 118 steps (183 explanation claims) and the six-file run to 71 theorems / 521 steps; `imul(2, 3) == 7` fails P004. Limits: no Int division/remainder/ordering/exponent laws, no overflow proof, no `List<Int>` lemmas, general enum induction still open. `pub` on struct fields and methods is parsed, formatted and checked end to end: with at least one `pub` member only `pub` members export, with none every member stays visible (v0.85 compatibility); cross-module private access gives `E0336` field (`error[E0336]: field \`lib::Account.secret\` is private in module \`lib\``) and `E0337` method (`error[E0337]: method \`lib::Vault.hidden\` is private in module \`lib\``) identically on C and Wasm; `pub(pkg)` field is `E0202`, `pub` on an enum variant is `E0203`; enum payload fields stay public. `std::text` adds `split_words`, `indent_lines` and `count_occurrences`; `std::time` adds `iso_datetime`, `days_from_iso` and `weekday_name`, with ASCII/strict-format limits written down. `compiler/tests/v086.test.ts` adds 5 Node tests (486 total). Spec chapter 48 and chapters 06/13/16/38/47/README plus mirrors, docs/proofs.html, README, ROADMAP, CHANGELOG, DECISIONS D-0193, generated data and playground bundle, version 0.86.0 are wired; static site frontage stays v0.85.0. Limits: no general enum induction, no debugger shipped, no `pub(pkg)` or per-variant field visibility, no macOS/Windows/hardware-GPU/physical-phone verification.
- **v0.85.0 `pub` visibility, sorted-list proof and text helpers (2026-12-27).** Top-level `pub` on `fn`/`struct`/`enum` is parsed, formatted and checked end to end: a module with at least one `pub` item exports only its `pub` items, while a module with no `pub` keeps the v0.6 all-exported rule; fields stay public and methods stay exported with their receiver type. Named errors: `E0202` for `pub(pkg)`, `E0203` for `pub` in a block/proof/non-declaration, `E0333`/`E0334`/`E0335` for private function/struct/enum use across modules; checked in the module loader before typecheck so C and Wasm agree. Wasm CLI now prints `error[E0330]`, `E0331` and `E0332` without the `internal error: ` prefix, with a test comparing the first line of both CLIs. The kernel adds the fixed `sorted` predicate on `List<Nat>` (3154 formatted lines, no new axiom or rule); `stdlib/mathproof.vel` checks real `fn sorted(xs: List<Int>) -> Bool`, `sorted_cons` and counterexample `sorted_unsorted_pair` (`[2, 1]` is false), 18 theorems / 170 steps (238 explanation claims), 20 / 183 with `demos/mathx.vel`, 65 / 483 across six files; limits (no sorting algorithm/sorted-output theorem, no `List<Int>` lemmas) are in `docs/proofs.html`. `std::text` adds `repeat`, `trim_start`, `trim_end` and `split_lines` with ASCII byte limits documented. Wasm clone emitters now use `kindOfType(t)` so unused imported types do not crash. `compiler/tests/v085.test.ts` adds 5 Node tests (481 total). Spec chapter 47 and chapters 02/06/13/16/38/44/46 plus mirrors, README, ROADMAP, CHANGELOG, DECISIONS D-0192, generated proof/explain data and version 0.85.0 are wired. Limits: no `pub(pkg)`, per-field or method visibility; no sort-preservation theorem; text helpers do not handle Unicode whitespace/line separators; no Mac, hardware GPU or physical phone verification.
- **Docs site: OpenHunts Club badge in every page footer (2026-12-27).** Added the official OpenHunts Club badge to the footer of all 45 real site pages, with the OpenHunts link `https://openhunts.com` in a new tab with `rel="noopener noreferrer"` (no nofollow), the official CDN image `https://cdn.openhunts.com/badges/club.webp`, alt `OpenHunts Club Member`, title `OpenHunts Club` and the original 486x105 attributes. CSS fixes the displayed size at 195x42: inner `.foot` footers get their own line in `docs/style.css`, the home footer adds it under the Launch Llama badge in `docs/home.css`, and the learn, start and sheets page styles keep their footer controls in place. The runtime footer on `docs/made.html` gets the same badge from `demos/made.vel`; `docs/demos/made.wasm` was rebuilt from the source and `docs/built-data.js` refreshed for the new Wasm size. No other directory badge was added. The 11 redirect stubs have no footer and stay unchanged. `scripts/check_site.mjs` checks the OpenHunts link and target on every real page footer (and the same badge in `demos/made.vel`), requires the official image, alt, title, attributes and CSS, forbids nofollow and recolour, and fails when a footer lacks the badge. Checks: `check_site` 9617 checks across 46 pages and 11 redirect stubs; `check_demos` 1471 assertions. Local browser at 1440 and 390 px: badge shows at 195x42, no sideways scroll, footer links stay in place on the standard footers.
- **Docs site v0.85.0 frontage update (2026-12-27).** Moved the static site frontage from v0.84.0 to v0.85.0 to match the shipped language release: `docs/site-version.js` (`VERSION` and `SITE_RELEASE`), 56 static `data-velith-version` labels on 33 pages, and the current-release prose on anchors (meta, Protected now header and 7 data-labels), auth (header and 8 data-labels), email (header and 5 data-labels), ops (header and 5 data-labels), canvas/deploy/editors/https-server/serve meta descriptions, language-enums (two compiler-message sentences and the compiler-run sentence), motion/studio/tide badges and links, benchmarks headings, start (release archive, `velith 0.85.0`, `velith-v0.85.0.zip`, `velith-0.85.0` install folder, release tag and folder name) and the proofs meta description. Historical v0.82/v0.83/v0.84 prose stays, including the v0.84 proofs section and the v0.84 limits guard. `scripts/check_site.mjs` sets `SITE_RELEASE`, the site frontage guard, the site release constant and the comment to 0.85.0; the compiler and README guards already expect 0.85.0. Old release assertions in v031-v081 tests now expect 0.85.0, while historical roadmap checks and generated-data checks stay. Generated data was rebuilt and stayed byte-identical (`built-data.js`, `proof-data.js`, `studio-gallery-data.js`, `learn-data.js`); `playground-compiler.js` and `velith.js` were already at 0.85.0. No spec, `home.css`, OpenHunts or Launch Llama badge, phone hero rule or new tag touched. `check_site` 9651 checks across 46 pages and 11 redirect stubs; `check_demos` 1471 assertions; Node tests 481/481.
- **Docs site v0.84.0 frontage update (2026-12-26).** Moved the static site frontage from v0.83.0 to v0.84.0 to match the shipped language release: `docs/site-version.js` (`VERSION` and `SITE_RELEASE`), 56 static `data-velith-version` labels on 33 pages, and the current-release prose on anchors (meta, Protected now header and 7 data-labels), auth (header and 8 data-labels), email (header and 5 data-labels), ops (header and 5 data-labels), canvas/deploy/editors/https-server/serve meta descriptions, language-enums (two compiler-message sentences), motion/studio/tide badges and links, benchmarks headings, start (release archive, `velith 0.84.0`, `velith-v0.84.0.zip`, `velith-0.84.0` install folder, release tag and folder name) and the proofs kicker. Historical v0.82/v0.83 prose stays unchanged. `scripts/check_site.mjs` sets `SITE_RELEASE` and the site frontage guard to 0.84.0 and keeps the compiler and README 0.84.0 guards; old release assertions in v031-v081 tests now expect 0.84.0, with the v072 release-note loop checking the current version only. No spec, generated data, `home.css`, Launch Llama badge, phone hero rules or new tag touched. `check_site` 9522 checks across 46 pages and 11 redirect stubs; `check_demos` 1471 assertions; Node tests 476/476.- **v0.84.0 checked integers, measured recursion limit and Int induction (2026-12-26).** `Int` `+ - * / %` and unary `-` are always checked on C and Wasm: overflow stops with named `E0330` (including `INT64_MIN / -1` and `-INT64_MIN`), division/remainder by zero with `E0331`, and `INT64_MIN % -1` is `0`; there is no fast-wrap release mode. Messages carry the operation, file and line and match on both back ends. Recursion is capped at 4096 active user calls including `main` with `E0332` naming the limit; measured boundary `rec(4094)` passes and `rec(4095)` fails on both back ends, after unguarded crashes at 6825 Wasm frames (6826 fails, Node engine after checked codegen) and about 523,815 native C frames in this VM (stack-layout dependent). The proof kernel adds `int_induction` (base 0, up +1, down -1); `stdlib/wideproof.vel` checks `wide_int_add_comm` (`forall a b: Int. iadd(a, b) == iadd(b, a)`, 13 steps), 11 theorems / 80 steps, 125 explanation claims; the six-file run checks 63 theorems / 480 steps and the kernel is 3126 formatted lines. `compiler/tests/v084.test.ts` adds 4 Node tests (476 total); old wrap tests now expect the named errors. Spec chapter 46 and chapters 02/03/16/38/44 plus mirrors, `docs/proofs.html`, `docs/language-enums.html`, README limits, ROADMAP, TASKS, CHANGELOG, DECISIONS D-0189, generated data and version 0.84.0 are wired. Limits: checked arithmetic has no wrapping mode; browser/macOS stack depth and huge-frame safety unmeasured; sorted-list theorem and general enum induction unproved; overflow/recursion not proved; no Mac, hardware GPU or physical phone verification.

Last update: 2026-12-27 (v0.86.0).

- **Docs site: phone hero fit fix (2026-12-26).** Fixed the mobile hero at 390 px and below: `.hero h1` and `.hero-tag` line boxes are 1.0em (were .78em and .92em), so the tall all-caps display glyphs stay inside their boxes and `BEYOND THE / SYNTAX.` no longer overlaps the paragraph. A `min-width:821px` offset keeps the desktop headline and tag glyphs at their old positions, so the 1440 px hero is unchanged in shape and placement. The bottom rail stays on one line at phone widths with nowrap plus a `clamp(7px,2.2vw,9px)` font size and tighter letter-spacing at 480 px and below, and the middle label hides at 560 px and below. `tools/webgl-check.mjs` adds `heroLayoutTest` for 360, 390, 414, 768 and 1440 px (1.0em line-height, no hero block overlap, no clipping, one-line rail inside the rail and the fold); `scripts/check_site.mjs` guards the CSS and the harness wiring. Local browser at 360, 390, 414, 768, 821, 1024, 1440 and 320 px: zero overlaps, zero clipped blocks, rail items one line, `scrollWidth === clientWidth`; after screenshots at 390 and 1440 px viewed. `check_site` passes with the new guards; `check_demos` 1471 assertions.
- **Docs site: Launch Llama directory badge in the home footer (2026-12-26).** Added the Launch Llama badge and Launch MCP caption once, in the home footer brand column under the description, using footer spacing and colour tokens; the linked image stays fixed at 200x52 with its original colours. `scripts/check_site.mjs` walks all docs HTML pages and requires exactly one badge link and image, checks the new-tab `noopener noreferrer` links and the 200x52 CSS. `check_site` 9464 checks across 46 pages and 11 redirect stubs; `check_demos` 1471 assertions; local browser at 320 and 1440 px showed the badge at 200x52 with no horizontal overflow and no console errors. No release labels changed.
- **Docs site v0.83.0: match wildcards, nested patterns, guards and P013 bridge limits (2026-12-25).** `docs/language-enums.html` now documents `_` wildcards, nested payload patterns and `if` guards with three runnable examples using `docs/runnable.js`, the real E0322 nested-witness and guard-only coverage errors, E0315 duplicate binding, E0301 non-Bool guard, the runtime `panic: no match arm matched` safety net, and the honest limit that guard reachability is not decided statically. `docs/proofs.html` drops the stale no-guards/no-nested-patterns statement and notes that the proof bridge rejects guarded arms with P013. Rebuilt `docs/playground-compiler.js` from the v0.83.0 compiler; moved `docs/site-version.js` (`VERSION` and `SITE_RELEASE`), all page release labels, spec 40/45 and the README status to v0.83.0; extended `check_site` guards (`SITE_RELEASE`, stale-phrase guards, compiler runs for the three new examples, 9455 checks across 46 pages and 11 redirect stubs; `check_demos` 1471 assertions). Local browser: all three new Run buttons printed their shown outputs, a nested-pattern-plus-guard program compiled and ran in the page with output `big pair 11`, `zero-left`, `node 3`, `leaf`, the kicker read v0.83.0 and the page fit at 390 px.
- **Docs site: runnable core language guides (2026-12-25).** Added Run buttons to all six `docs/errors.html` examples and all five `docs/language-v019.html` examples, backed by a shared `docs/runnable.js` that compiles the shown source with the real browser bundle and runs the Wasm build. Outputs stay in labelled polite regions; compile failures show the error code, file and line plus the full diagnostic. `scripts/check_site.mjs` now compiles and runs all 11 examples with the shipped bundle and fails on any shown-output drift; `check_site` 9,409 checks across 46 pages and 11 redirect stubs, `check_demos` 1,471 assertions. Browser check at 1440 and 390 px in dark, light and high-contrast produced the real outputs for all 11 buttons, zero console errors, and no horizontal overflow at 390 or 320 px. The live site has no separate `language-functions.html` or `language-structs.html` pages (both 404); those topics are covered by the already-runnable Learn steps (03 functions, 05 lists/maps, 06 structs/methods, 10 closures, 13 full program).
- **Docs site v0.82.0: enums and match guide (2026-12-25).** Added `docs/language-enums.html` with plain and recursive enums, real `match` checks, the exact `E0322`/`E0301` compiler messages, the limits (no guards, nested patterns or `_` wildcards), the real `examples/treefold.vel` source and output `tree size 4 fold 10 mirrored fold 10`, and a Run button wired to the rebuilt v0.82.0 browser compiler bundle and Wasm loader. Added the `treefold` playground preset (fourteen presets), linked the page from the home language footer, the home page list, `language-v019.html` and `learn.html`, and moved every current release label to v0.82.0 (`docs/site-version.js` `SITE_RELEASE` 0.82.0; home and design-system Site labels; spec 40 header). `check_site` 9,277 checks across 46 pages and 11 redirect stubs; `check_demos` 1,471 assertions; all 57 docs HTML files fit at 390 and 320 px; browser check at 1440 and 390 px showed the Run button finishing with exit 0 and the real output, the playground preset running, all three themes readable and no console errors.

Last update: 2026-12-25 (v0.83.0).

v0.82.0 is "recursive enums and compiled Tree proofs". Velith now supports real recursive enums (direct and mutual): the type checker allows enum-only cycles and still rejects any cycle containing a struct by value (E0320); `match` checks completeness (missing arm E0322), wrong enum pattern (E0322), binding count (E0322) and arm result type (E0301), with no guards or nested patterns. C code generation boxes recursive enum payload fields as forward-declared `Vel_Type*` heap pointers (constructors allocate, patterns borrow, clone/drop/trace/eq/hash recurse); Wasm already stores enum fields as i32 heap pointers. `examples/treefold.vel` builds a four-node tree, folds it to size 4 and sum 10, mirrors it and prints `tree size 4 fold 10 mirrored fold 10` on C and Wasm. `stdlib/wideproof.vel` declares the real recursive enum and real `tsize`, `tsum` and `tmirror`; `wide_tree_size_mirror` and `wide_tree_sum_mirror` are now `about tmirror`, and `velith prove` checks the Tree model bridge (P013) requiring enum shape `Leaf | Node(Int, Tree, Tree)` and the exact kernel recursion equations for used model functions before the kernel proves both theorems by `tree_induction` (10 theorems / 67 steps). `stdlib/wideproof.explain.txt` is regenerated and re-checked (109 claims) and now explains `Function tmirror` and `about tmirror`, with `wide_tree_model` gone; the six-file proof run still checks 62 theorems / 467 steps. `compiler/tests/v082.test.ts` adds 7 Node tests (465 total) for C/Wasm example output, recursive enums in structs, lists and Option, the four error cases, mutual recursion and rejected struct recursion, P013 bridge drift cases, explanation drift, and a depths 0..8 fold/mirror runtime bridge (testing, not proof). Flaky tests fixed without lowering floors: `scripts/test_hardening.mjs` retries closed local sockets (other side closed / UND_ERR_SOCKET / ECONNRESET) up to 5 times and reads the body inside the retry (72 checks); `scripts/test_budget.mjs` polls until all sent messages are persisted with unique text instead of a fixed 160 ms delay (88 checks). Docs: `docs/proofs.html`, spec 38.14 + 38.9 + mirror, spec 02/03 + mirrors, spec index, DECISIONS D-0180 to D-0183, README, TASKS, CHANGELOG, built data 34 entries and version 0.82.0 wired. Limits: the Tree bridge is a finite syntactic check of source shape and equations, not proof of the compiler or runtime; files without `enum Tree` keep the v0.81 kernel-model behaviour; Tree is the only enum proof type with no general enum induction or `List<Tree>` lemmas; no sorted-list theorem or general Int induction/commutativity; enum values still cannot use `==` or `print` directly; machine overflow, deep recursion stack and allocation costs are uncovered; runtime bridges are testing, not proof. The live HTTPS JSON check (`scripts/test_https.mjs`) now uses `https://jsonplaceholder.typicode.com/todos/1` instead of the rate-limited unauthenticated `api.github.com` endpoint (same status 200, JSON field, certificate-chain, chunked, redirect and badssl checks; measured 13 passed, 1 skipped, 0 failed when run alone).

- **Share links, recording end-to-end and keyboard-map box (2026-12-25).** `docs/share-link.js` shares a playground project in `#p=` and a studio scene (scene, colour, glow, shards, camera keys, scrub) in `#s=`, LZSS + base64url, 8,000-character payload cap, nothing sent to a server. Share link / Share scene buttons copy the URL, announce “Link copied” through the polite live regions, and fall back to a read-only text field when the clipboard is blocked. Invalid or over-cap payloads load the saved/default project or Sunset crystal with a clear message; existing deep links stay valid. `scripts/check_share_links.mjs` adds 27 checks to `check_site`. Studio 8 s recording was verified end-to-end to “Recording saved” and the download at 1440 px: WebM 1,265,694 bytes, 240 VP9 frames 610x380, Opus stereo 48 kHz, last PTS 7.974 s; with the tab hidden for 4 s: 1,256,779 bytes, last PTS 7.977 s after a Worker-backed hidden-tab scheduler replaced the stalled 1 Hz rAF tick. Keyboard-map table `.table-wrap-full` (`max-height:none`) shows every row, no mid-line clip at 1440 or 390 px. Spec 45.15 and mirror; real phone and real screen reader still wait on 25tonsna.
- **Keyboard and screen-reader slice (2026-12-25).** Playground, studio, Lab and built-with pages are keyboard operable and announce state through polite live regions; keyboard map at `design-system.html#keyboard-map` linked from docs footers; `check_site` guards accessible names, live regions and mouse-only controls (9,154 checks; 1,469 demo assertions; spec 45.14). Real screen reader and phone still wait on 25tonsna.
2026-12-25 v0.80.0 site patch: Phase 6 shared primitives, tokens and seven shared components. `docs/tokens.css` defines 58 tokens once (17 colour, 10 type, 15 space, 4 radius, 5 focus ring, 7 motion); `home.css` and `style.css` keep aliases only and every HTML page loads `tokens.css` then `components.css`. `docs/components.css` supplies button (primary, secondary, quiet), field, select, toggle, badge and card with one `data-vc` markup pattern: 504 buttons, 38 fields, 9 selects, 18 toggles, 238 badges and 217 cards on the site pages, plus tagged JS-created buttons; states cover focus, hover, disabled, pressed, invalid and reduced motion. The design-system token table reads 58/58 live values and lists where each token is used. `check_site` guards hard-coded token-covered colours and spacing (0 violations), unused listed tokens (0), missing table rows and untagged static controls; `home.css`/`style.css` look is preserved (0 computed-style differences on checked home and inner controls) and `check_site` 8,449 checks + `check_demos` 1,469 assertions pass. Spec 45.12 records the slice and the note that hardware-GPU frame rate at pixel ratio 1, a real phone and a real screen reader still wait on 25tonsna.

Last update: 2026-12-25 (v0.81.0).

v0.81.0 is "proof checker reach". The proof universe grows from `Nat`/`List<Nat>` to include `Bool`, `Int` and a recursive `Tree` shape with no new axiom and no trusted hole: `stdlib/proof.vel` grows 2347 -> 2970 formatted lines and adds two rules, `bool_cases` and `tree_induction`; proof terms accept negative integer literals, Bool `not`/`andb`/`orb`, Int `iadd`/`isub`/`ineg`/`imul`/`ileq`, and Tree `leaf()`/`node`/`tsize`/`tsum`/`tmirror`. `stdlib/wideproof.vel` checks 10 theorems / 67 steps (Bool double negation, Bool/Int identities and cancellation, negative literal folding, local Nat helpers, Tree mirror size and sum by `tree_induction`), and `stdlib/wideproof.explain.txt` carries 109 generated claims. `examples/walletproof.vel` is the end-to-end example application: three real Velith functions (`wallet_apply`, `wallet_undo`, `wallet_roundtrip`) with three checked properties (3 theorems / 6 steps), printing `wallet start 100 after 125 undo 100 roundtrip 100`; `examples/walletproof.explain.txt` has 21 claims with the signature, description and source SHA-256 of each function. Together the new files check 13 theorems / 73 steps; all six proof files check 62 theorems / 467 steps. `compiler/tests/v081.test.ts` adds 5 tests (457 Node tests) including two 120-sample C/Wasm bridges over compiled Bool/Int and wallet functions (testing, not proof). `docs/proofs.html`, spec 38.13 + mirror, spec index, DECISIONS D-0174 to D-0177, README, TASKS, CHANGELOG, built data 34 entries and version 0.81.0 are wired. `docs/studio.html` drops the stale fixed canvas examples and points to the live measured `#st-hint-size`; spec 44 states the live responsive range (about 610x380 at 1440 px, 288-298x300 at 390 px) and `check_site.mjs` guards it. Limits: Tree proofs cover the kernel model only (Velith has no recursive enum yet); no `List<Int>`/`List<Bool>`/`List<Tree>`, sorted-list theorem or general Int induction/commutativity; machine overflow is uncovered.

Last update: 2026-12-25 (v0.80.0).

v0.80.0 is "studio with sound and MP4". `docs/studio-sound.js` synthesizes an 8 s stereo 48 kHz soundtrack per scene (peak 0.5 / -6 dBFS, seam 0, fade end 7.80 s; RMS sunset 0.1354, rain 0.1398, ember 0.1587, orbit 0.1518; render 73-127 ms in Node), and the studio page adds format (`#st-format`: WebM default, MP4) and sound (`#st-audio`: on default, off) controls. `compiler/src/web.ts` exposes `web::record_config`, `web::record_name` and `web::record_audio`; the four scenes read the selects, start the MediaRecorder on frame 0 and report `Saved studio-<scene>-loop.webm|mp4 · 240 frames at 30 fps · canvas WxH px · size · Opus soundtrack`. The loop fade now ends at 7.80 s for sunset and 7.10 s for rain, ember and orbit so the seam probe lands at background. Every scene commits both a WebM and an MP4 with real stereo 48 kHz Opus audio: WebM sunset 1,186,296 / rain 1,765,685 / ember 882,733 / orbit 932,198 bytes (240/240/239/239 frames, 8.007/7.989/7.961/7.963 s, seam 0.03/0.00/0.00/0.00%, mean -17.4/-17.2/-16.0/-16.4 dB); MP4 sunset 1,196,600 / rain 1,757,444 / ember 863,976 / orbit 939,457 bytes (239/238/239/239 frames, 7.951/7.932/7.942/7.989 s, seam 0.01/0.00/0.00/0.00%, mean -17.3/-17.1/-15.9/-16.3 dB, brand `isom`, VP9 + Opus, peak -6.0 to -5.8 dB); GIFs 935,460 / 1,870,730 / 682,355 / 567,654 bytes (320x199, 100 frames, 8 cs, global fallback, silent). `scripts/studio_gallery_data.mjs` parses fragmented MP4 boxes in pure Node and WebM audio tracks, measures loudness with ffmpeg `volumedetect`, and `scripts/check_studio_pack.mjs` passes 211 checks across 4 WebM + 4 MP4 + 4 GIF + gallery. The harness records all 8 clips and 4 GIFs, replaces a committed clip only when it is missing, has no Opus track, or the fresh file is at least 10% smaller, and adds `sitePhoneTest`: all 56 `docs/*.html` pages at 390 and 320 px must fit with no horizontal page overflow; `docs/design-system.html` was the only page failing at 360 px and below (a 356 px Primer `span.Label` in a grid Box, page `scrollWidth` 387 at 320 px) and now wraps labels via `.ds-main .Label{white-space:normal; overflow-wrap:anywhere; max-width:100%}`. Source lines 835/818/823/822; Wasm 114,215/113,713/113,688/113,341 bytes. Built data 34 entries at 0.80.0, spec 44.14 + 42.20 plus mirrors, DECISIONS D-0170 to D-0173, `compiler/tests/v080.test.ts`, README, CHANGELOG, TASKS wired. Limits: synthesized pad not recorded audio; MP4 is fragmented VP9 + Opus, not H.264/AAC, and other browsers may not offer `video/mp4`; GIF silent; no server-side encoding; the phone guard checks horizontal overflow in headless Chromium at 390 and 320 px, not a physical phone; hardware GPU speed and macOS unverified.

2026-12-25 v0.80.0 site patch: Phase 6 shared primitives, tokens and seven shared components. `docs/tokens.css` defines 58 tokens once (17 colour, 10 type, 15 space, 4 radius, 5 focus ring, 7 motion); `home.css` and `style.css` keep aliases only and every HTML page loads `tokens.css` then `components.css`. `docs/components.css` supplies button (primary, secondary, quiet), field, select, toggle, badge and card with one `data-vc` markup pattern: 504 buttons, 38 fields, 9 selects, 18 toggles, 238 badges and 217 cards on the site pages, plus tagged JS-created buttons; states cover focus, hover, disabled, pressed, invalid and reduced motion. The design-system token table reads 58/58 live values and lists where each token is used. `check_site` guards hard-coded token-covered colours and spacing (0 violations), unused listed tokens (0), missing table rows and untagged static controls; `home.css`/`style.css` look is preserved (0 computed-style differences on checked home and inner controls) and `check_site` 8,449 checks + `check_demos` 1,469 assertions pass. Spec 45.12 records the slice and the note that hardware-GPU frame rate at pixel ratio 1, a real phone and a real screen reader still wait on 25tonsna.

Last update: 2026-12-25 (v0.80.0 tokens and shared components slice).

2026-12-25 v0.80.0 site patch: printed version labels now read one source (`docs/site-version.js`: VERSION 0.80.0, SITE_RELEASE 0.78.2). The stale home wordmark `/ v0.79` is now `/ v0.80.0`; 55 labels across home and inner pages carry `data-velith-version` and are rewritten at load, while built and studio-gallery read the same source. `check_site` fails if two labels on a page disagree or differ from the source/package/built data. The Phase 6 accessibility slice: home keyboard order and 2 px Ice focus rings verified on nav, hero actions, playground and all 21 Lab controls; mobile menu is a modal dialog with inert background, focus moves to Close, Tab stays inside and Escape returns focus to Menu; `start.html` panel titles are `h2` after one `h1`; `sheets.html` top links are a `nav`; home canvas has explicit `aria-hidden`, poster is decorative and never wraps content; 390 px poster path leaves h1/buttons/nav visible to assistive tech; accent contrast measured (Hot Pink 6.88/6.07/4.77:1 on Void/Graphite/Dark Steel); reduced motion hides the canvas, stops Lenis and jumps scroll on home and inner pages. Spec 45 + mirror add section 45.11 table; `check_site` passes 8,312 checks; `check_demos` passes 1,469 assertions. Hardware-GPU DPR 1, real-phone and screen-reader runs remain open.

Last update: 2026-12-25 (v0.79.0 site verification + hero glass, caustics and haze).

2026-12-25 hero pass: the two partial references on the live home hero are closed. `docs/home-hero.js` now draws a faceted `MeshPhysicalMaterial` glass body and five instanced glass shards that refract a small screen-space target (0.22 scale, refreshed every 10 frames; Three's built-in transmission pass measured 16 fps at 0.4219 and was rejected), an additive caustic `ShaderMaterial` on the plinth top, and coloured haze inside the WebGL scene (compact additive vertex-alpha glow mesh, coloured `FogExp2(0x27364d, 0.06)`, dark blue background; no CSS haze). The adaptive pixel ratio floor moved from 0.42 to 0.5625 with a two-slow-window guard, so the 1440 px ratio holds. Final live eight-sample 1.7 s run read 60 fps on all eight samples at 0.5625; 1024 px read 60 on all three at 0.5625; 390 px keeps the `hero-sculpture-390.webp` poster with no sideways scroll; `start.html` gutters read 20 px at 390 px and 63.36 px at 1440 px with no overflow. Spec 45 + mirror now carry section 45.10, a reference audit table (ref-01 and ref-05 full matches), plus CHANGELOG, DECISIONS D-0171, TASKS and new `check_site` guards. Hardware-GPU DPR 1 and real-phone speed remain open.

2026-12-25: confirmed the live site on top of v0.79.0 in the streamed preview browser. Repeated live eight-sample hero runs at 1440 px read 51–60 fps at pixel ratio 0.5625 (first run 60, 60, 60, 51, 55, 60, 55, 55; post-patch run 60, 60, 60, 60, 60, 60, 60, 55); at 1024 px runs read 55–60 fps at pixel ratio 0.75–0.5625 (one eight-sample run 60 on all eight at 0.5625; a short post-patch run 55 on three samples at 0.75); at 390 px the real tall poster `assets/hero-sculpture-390.webp` shows with no sideways scroll. Every inner page was audited live; the 37 shared tool pages already matched the shared grid, and `start`, `learn`, `built`, `sheets` and `design-system` were moved onto the same 20–64 px side gutter and 1480 px maximum by a new `docs/style.css` layer; the 16 px overflow on `design-system.html` at 390 px (long Hot Pink label) is fixed. The studio share hint now reads the live canvas size (610x380 at 1440 px, 288–298x300 at 390 px depending on scrollbar width) instead of the stale 615x380 / 326x300 examples. Live hero numbers moved slightly from the earlier v0.78.2 note (48–60 fps), so spec 45 + mirror, CHANGELOG and this file record the new measurement. A site-scope accessibility and visual pass ran across home and inner pages (skip links, landmarks, heading order, alt text, accessible names, focus rings, reduced motion, 320/390 overflow, phone tap targets); product-wide accessibility stays open under Phase 6. Limits: hardware-GPU FPS at pixel ratio 1 and real-phone speed are still unverified.

v0.79.0 is "scenes as code you can change". The committed rain clip is re-recorded from the current source: `docs/assets/studio-rain-loop.webm` is 1,663,491 bytes, VP9, 615x380, 239 frames, 7.94 s by packet times, seam 0.00% (old clip 1,831,181 bytes, 240 frames, 4.30% seam); rain GIF is 1,902,440 bytes (was 2,093,257). `scripts/studio_gallery_data.mjs` exports `SEAM_LIMIT = 0.02`; `scripts/check_studio_pack.mjs` fails when any committed clip's measured seam is above 2% (first frame vs 7.9 s, or last frame for a shorter clip), and the harness seam check is tightened to 2%. All four committed GIFs are GIF89a 320x198, 100 frames, 8 cs / 12.5 fps, 8.00 s, loop, 256-entry global fallback palette: sunset 949,059, rain 1,902,440, ember 691,538, orbit 572,586 bytes. `docs/studio.html` now encodes a real per-frame median-cut adaptive palette (up to 256 local colours, 100 local colour tables) next to the fixed global 6x6x6 cube fallback, compares the real byte sizes, downloads the smaller file and reports both sizes and the chosen mode. Measured fixed vs adaptive: sunset 949,059 vs 1,649,872; rain 1,902,440 vs 3,042,936; ember 691,538 vs 1,193,096; orbit 572,586 vs 934,055. Adaptive palette error is lower or equal on every scene, but every adaptive file is larger, so the smaller global fallback is kept per scene and committed. The page shows the selected scene's real committed `.vel` file in a read-only highlighted panel with line numbers, Copy and Edit in the playground (`playground.html?source=...&run=1`), fetched at runtime; the harness compares the rendered panel text line by line with each committed file (820/803/808/807 lines). A fourth real scene, slow orbit (`demos/studio_orbit.vel`, 807 lines, 30,827 bytes, `docs/demos/studio_orbit.wasm` 112,441 bytes), orbits a lit cyan cluster and commits `docs/assets/studio-orbit-loop.webm` (814,360 bytes, VP9, 615x380, 238 frames, 7.94 s, seam 0.00%) and `docs/assets/studio-orbit-loop.gif` (572,586 bytes). Built data 34 entries at 0.79.0, spec 44.13 + 42.19 plus mirrors, DECISIONS D-0166 to D-0169, `compiler/tests/v079.test.ts` adds 5 tests (446 Node tests), `check_studio_pack.mjs` passes 151 checks. Limits: adaptive palettes are bigger on all scenes so the committed/downloaded GIFs use the global fallback; seam is sampled at 7.9 s or the last frame; no audio, no MP4, no server-side encoding; hardware GPU speed, macOS and a real phone unverified.

v0.78.2 closes the second design pass on the same home. One deliberate accent, Hot Pink `#FF5C9A`, appears once per screen: the hero period, each section number, each "The detail" label and the inner-page kicker rule. The showcase replaces flat studio and tide cards with four black stages at scale: three real studio WebM loops with real mid-frame posters extracted from the video files and Ember tide, each with a caption that says what it is, a craft case built from real line/byte/frame numbers and a tiny scale tag; clips load and play only on screen and reduced motion keeps posters. The Lab annex panels sit on black stages at scale with a real `demos/<name>.vel` line count and Wasm byte size plus a per-demo craft case. The home and the 37 shared inner tool pages now share the same gutter (20-64 px), column gap (16-32 px), 1480 px maximum, 8 px baseline and faint 12-column guides. The hero cuts cost: DPR cap 1 with 25% steps to a 0.42 floor on a 12-frame 23.5 ms budget, one directional light, antialias off, NoToneMapping, MeshBasic floor, fewer torus/plinth/dust segments and slabs, one gradient layer, no ghost-button backdrop blur, and a loop that pauses off screen. Measured in the same streamed preview browser at 1440 px: v0.78.1 ran 19-21 fps at pixel ratio 0.55; v0.78.2 runs 48-60 fps at pixel ratio 0.5625 (60 fps on seven of eight samples, 48 on the first). The phone gets its own 780x1688 hero poster rendered from a tall camera (`docs/assets/hero-sculpture-390.webp`, 8,056 bytes) instead of a desktop crop. `check_site.mjs` pins site release 0.78.2 and checks the accent, grid tokens, stages, Lab plates, clip posters, phone poster, hero cost cuts and spec mirror; compiler stays v0.78.0. Limits: hardware-GPU frame rate at pixel ratio 1 and real-phone speed are not measured; no post-processing passes existed to drop.

v0.78.1 is the documentation-site release "Beyond the Syntax": a new nine-section, black-chrome front page at `docs/index.html` with a Three.js metal hero and still-poster fallback, Lenis smooth scroll gated on reduced motion, real-code samples, a real compiler playground and the preserved eleven-demo Lab annex. Inner pages keep Primer from v0.68.1 with a new CHROME layer in `docs/style.css`, and the v0.78.0 studio share-pack pages stay intact and reachable from the new home footer. Spec 45, `scripts/check_site.mjs`, the design-system showcase and the site release strings are updated; the compiler stays v0.78.0.

v0.78.0 is the studio share pack. All three scene WebM loops are committed: `docs/assets/studio-sunset-loop.webm` 1,062,140 bytes, `docs/assets/studio-rain-loop.webm` 1,831,181 bytes and `docs/assets/studio-ember-loop.webm` 791,188 bytes, each VP9, 615x380, 240 frames and 8.00 s by packet times (the ember fade now ends at 7.25 s for a 0.00% seam; rain seam 4.30%, sunset seam 0.12% on the harness run that produced the clips). `docs/studio.html` adds real GIF export in the browser with no server: during the 8 s WebM recording the runtime keeps 100 frames at 320 px wide (320x198), and the page's own GIF89a LZW encoder writes a 100-frame, 8 cs (12.5 fps), 8.00 s looping GIF with a fixed 256-entry global palette using a 216-colour 6x6x6 RGB cube, no audio. Committed GIFs: sunset 949,059 bytes, rain 2,093,257 bytes, ember 691,538 bytes. Each scene has WebM and GIF download buttons with byte sizes shown before the click. `docs/studio-gallery.html` is generated from real files: `scripts/studio_gallery_data.mjs` parses the committed WebM and GIF bytes in pure Node and `scripts/build_studio_gallery.mjs` writes `docs/studio-gallery-data.js`; `scripts/check_studio_pack.mjs` (also in `check_site.mjs`) fails when a clip is missing, has the wrong duration or frame count, has a bad header, or a gallery entry disagrees with disk (86 checks). The gallery is linked from studio.html, index.html and built.html. `tools/webgl-check.mjs` records all three scenes and downloads both WebM and GIF, reads the GIF header and bytes, checks 100 frames, 8 cs delays, 320 px width, palette, loop, decoded mid frames and commits missing clips only under 3 MB; harness PASS. `compiler/tests/v078.test.ts` adds 5 tests (441 Node tests), spec 44.12 + 42.18 plus mirrors, DECISIONS D-0161 to D-0163, built data 34 entries at 0.78.0, version 0.78.0. Limits: no audio, no MP4, no server-side encoding, fixed GIF palette, hardware GPU speed, macOS and a real phone unverified/unclaimed.

v0.77.0 adds three real Velith scenes and real 8 s WebM loop recording to the Animation studio. `docs/studio.html` selects sunset crystal (`demos/studio.vel` -> 113,317-byte wasm), cold night rain (`demos/studio_rain.vel` -> 112,812-byte wasm) and warm ember ring (`demos/studio_ember.vel` -> 112,788-byte wasm) without a page reload by disposing the old Velith program before loading another; switching is blocked while recording. The Record 8 s loop button captures 240 fixed-step frames at 30 fps from clock times 0, 1/30 ... 239/30 s through `canvas.captureStream(0)`, `requestFrame()` and `MediaRecorder`, with progress, real recorded byte size, a full-resolution VP9/VP8 `.webm` download (no watermark, no browser UI), a clear unsupported-browser error and an honest statement of limits (no audio; real-time timestamps can stretch a stalled tab; no MP4/GIF/server encoding). A loop fade makes the first and last frames the same background. The recording host helpers in `docs/velith.js`/`demos/velith.js` and `program.dispose()` are tested in headless Chromium. `tools/webgl-check.mjs` records a real clip through the page download, checks EBML magic, codec, 615x380 full backing resolution, 240 frames, 7.98 s packet-derived duration, non-blank mid frame, 0.12% seam diff and under-3 MB size; it switches all three scenes at 1440 and 390 px, confirms pairwise pixel differences (sunset-rain 99.35%, sunset-ember 99.82%, rain-ember 95.93%), no reload and 390 px fit for the new controls, writes `docs/assets/studio-{sunset,rain,ember}-{1440,390}.png` and commits `docs/assets/studio-sunset-loop.webm` (1,062,140 bytes). Fixes: `stdlib/dkim.vel` `dkim_blank_b` accepts a valid `b=` starting with `h` (dkim suite 143 checks with Node RSA regression), `scripts/test_hardening.mjs` sends `connection: "close"` (72 checks, twice green), and TASKS marks v0.76.0 `[x]`. Wiring: built data 34 entries at 0.77.0 listing all three scenes, spec 44.11 + 42.17 + mirrors, DECISIONS D-0158 to D-0160, `compiler/tests/v077.test.ts`, docs counts (dkim 143, node tests 436), README/CHANGELOG/TASKS, version 0.77.0, check_site rules, full gate and `npm test` twice green. Not done: extra clips for rain/ember are not committed; hardware GPU speed, macOS and a real phone are not measured/claimed.

v0.76.0 adds the Animation studio (`docs/studio.html` backed by real Velith `demos/studio.vel` -> `docs/demos/studio.wasm`), a usable workbench where every control flows into the Wasm program and changes the scene: play/pause, speed 0.5x/1x/2x, scrub over an 8 s loop, camera keys A and B bending a cubic Bezier fly-through, colour knob driving the proved fixed-point blend weight (dusk-to-dawn palette and camera lift), glow knob for size and light, and shard count 1,440 to 2,400. Velith runs a fixed-step 1/60 s clock, per-shard `tl::spring`, `tl::fixed_blend_weight`/`fixed_scalar_sample`, `tl::bezier_vec3_eval` and a one-shot `tl::latch_update_loop` spark at 1.8 s; it packs 6-float vertices (stride 24) from 11 bases, six global trig calls, one packed upload and one `gl.POINTS` draw. The page shows a live honest proof-state line for the frame and a generated "What is proven here" block with its own `prove stdlib/animproof.vel demos/studio.vel` capture (28 theorems, 203 steps); `build_proof_data.mjs` now exports `buildProofData`/`proofDataJs` with stable timings, and `check_site.mjs` fails when `docs/proof-data.js` is stale. Sharing: copy real `demos/studio.vel`, open in playground with `?source=<base64url>&run=1`, screenshots `docs/assets/studio-1440.png` and `docs/assets/studio-390.png`. Frame budget: full CSS resolution, adaptive floor 1,440 of 2,400 (60%), studio in `fpsGuard` at 1440 and 390 px plus full control/proof/share test; final harness studio 16.67 ms / 60 fps rAF at both widths, motion still 10,000 / 10,000 and tide 60 fps at both widths. Wiring: spec 44.10, 42.16 + mirrors, DECISIONS D-0155 to D-0157, README/PROGRESS/TASKS/CHANGELOG, built data 34 entries at 0.76.0, `compiler/tests/v076.test.ts`, version 0.76.0, full gate and npm test green. Not done: looping video clip (no headless recorder already available); macOS and real phone remain BLOCKED by user instruction.

v0.75.1 cuts real cost in `motion.html` without touching resolution or the 60% floor, and makes `test_budget.mjs` deterministic. Problem after v0.75.0: motion sat on the floor (6,000 of 10,000) on the user's machine and dipped to 49 fps / 20.2 ms at 1440 px (390 px 52 fps / 19.1 ms at 6,000); our final v0.75.0 harness drew 8,000 at 1440 px. Changes: 6-float vertex (stride 24; center xyz, size, glow, tint), one preallocated packed list reused each frame, 11 static bases precomputed once (x/z, wave sine/cosine and amplitude, base size, tint sine/cosine, glow squared, base angle sine/cosine), unused X-rotation cos/sin and per-shard shape rotation removed, six global trig calls per frame instead of five trig calls per shard (50,000 calls), point-size scale 0.60 with a 24 px cap and 0.60 base-size factor (was 1.05 / 64), colour/beacon/shade/latch/glow folded into the vertex shader, fragment shader reduced to one diamond fade `v_color * f * (0.35 + 0.65 * f)` without discard/texture/extra pass, HUD CPU fixed to report real pack + upload time (1-2 ms for 10,000; was always 0), adaptive budget ignores first 120 warmup frames and needs 24 sustained slow frames above 18.5 ms before a 20% cut, floor still 6,000 (60%). Measured final harness: motion 1440 px 16.67 ms / 60.0 fps rAF drawing 10,000 / 10,000 at 615x380 px @ 1x; motion 390 px 16.67 ms / 60.0 fps drawing 10,000 / 10,000 at 326x300 px @ 1x; tide 1440 px 16.67 ms / 60 fps (1,441 / 1,801 at 615x380), tide 390 px 16.67 ms / 60 fps (1,801 / 1,801 at 326x300). `test_budget.mjs`: root cause was a later rotation or 30 s GC pass overwriting `chat_log_last_gc` with files 0 / bytes 0 "within budget" before the old fixed 160 ms delay read healthz; the test now polls healthz while messages fill and prune (15 ms interval, 15 s timeout) and captures the real pass with files 2 and bytes `s1 + s2`, keeping the same assertion and 88 checks. Wiring: spec 44.9 and 42.15 + mirrors, DECISIONS D-0153/D-0154, README/PROGRESS/TASKS/CHANGELOG, built data 33 entries at 0.75.1, `compiler/tests/v0751.test.ts`, version 0.75.1, full npm test twice green.

v0.75.0 fixes the blurry-canvas defect in v0.74's 60 fps fix and replaces it with full-resolution point sprites and a two-part sharpness/framerate guard. Problem: v0.74 met 60 fps on SwiftShader by shrinking the backing store with `data-max-pixels` (tide at 1440 px was a 615x380 CSS canvas with a 248x153 backing store, 0.4x; adaptive could drop to 718 of 1,801). Changes: `web_gl_resize` in `demos/velith.js` and `docs/velith.js` never shrinks the canvas (backing = CSS x DPR); `data-max-pixels` removed from runtime and pages; `web::gl_draw_points` and `web::gl_blend_additive` added to `compiler/src/web.ts` and the runtime; `demos/motion.vel` and `demos/tide.vel` rewritten to additive point sprites (one `gl.POINTS` vertex per object, one packed upload per frame, procedural diamond glow, no quads, no instancing fallback, no depth test, no sort); adaptive floors 60% (motion 10,000 -> floor 6,000; tide 1,801 -> floor 1,081) above 18.5 ms; HUD adds `mo-res` / `ti-res` resolution and DPR. Guard: `tools/webgl-check.mjs` `fpsGuard` checks sharpness (backing >= 0.9x CSS and >= 1x DPR), draw floor (>=60% capacity) and framerate (>=50 fps, <=20 ms) at 1440 and 390 px and prints reasons; page assertions enforce the same. Measured on headless Chromium + SwiftShader (final harness): tide 1440 px 16.67 ms / 60 fps rAF drawing 1,801 / 1,801 at 615x380 px @ 1x; tide 390 px 16.67 ms / 60 fps rAF drawing 1,801 / 1,801 at 326x300 px @ 1x; motion 390 px 16.81 ms / 59.5 fps rAF drawing 10,000 / 10,000 at 326x300 px @ 1x; motion 1440 px 16.67 ms / 60.0 fps rAF drawing 8,000 / 10,000 at 615x380 px @ 1x. Cost finding: pack/upload CPU 0-4 ms; old quad fill/rasterization was the limit; point sprites cut fill and removed geometry overhead. Rule D-0150: never buy frame time by shrinking the canvas; no silent downscale. Wiring: spec 44.7, 42.14 + mirrors, DECISIONS D-0150 to D-0152, tests v075, built data 33 entries, version 0.75.0. Prior v0.74.0 fixed the phone framerate defect in `motion.html`, closes part of the proof gap with a running fixed-point core, and adds the Ember tide demo. Motion: baseline settled HUD/rAF was 144.9 ms / 7 fps HUD and 131.6 ms / 7.6 fps rAF at 390 px, 148.8 ms / 7 fps HUD and 141.7 ms / 7.1 fps rAF at 1440 px (the old 0.88/0.12 HUD smoothing underreported 59.9 ms / 17 fps and 71.4 ms / 14 fps after 700 ms warm-up). Cost findings: packing all 10,000 transforms plus one upload is about 0.6 ms CPU; draw/rasterization dominates and SwiftShader per-instance and fill cost is the unbeaten limit at 10,000 full-size shards. Changes: 4-vertex/6-index billboard diamonds, per-frame camera basis uniforms, simpler fragment shader, portrait FOV fix, `data-max-pixels="30000"` backing-store cap in `web_gl_resize`, adaptive draw budget 2,400 -> floor 800 in 20% steps above 16.8 ms, honest 0.72/0.28 smoothing, throttled wide HUD rows, fixed-point camera lift. After: motion 390 px 16.67 ms / 60 fps rAF (800 drawn, 181x166 buffer), 1440 px 16.67 ms / 60 fps rAF (800 drawn, 220x136 buffer). `tools/webgl-check.mjs` adds `fpsGuard` (real rAF 2 s average >=50 fps and <=20 ms at both widths for motion and tide), tide page checks, 10 page-view runs and screenshots. Proof gap: five new theorems about running `fixed_scalar_num` / `fixed_weight` in `stdlib/animproof.vel` (28 theorems / 203 steps; combined 49 / 394; capture 31 / 214; animproof explain 309 claims / 28 theorems), wrappers `tl::fixed_scalar_sample` / `tl::fixed_blend_weight` called by `motion.vel` and `tide.vel` for visible camera lift and radius; `compiler/tests/v074.test.ts` adds 4 tests including a 300-sample C/Wasm bridge and false fixed bound P004. New `demos/tide.vel` -> `docs/tide.html`: 1,801-instance lantern field, spring cascade, curved camera orbit, latch ignite at 2.4 s, dusk/dawn crossfade, adaptive budget, own generated proof block and `prove stdlib/animproof.vel demos/tide.vel` capture; measured 16.7 ms / 60 fps at both 1440 and 390 px. Proven: Nat integer bounds and clamp of the running fixed core. Only tested: Float conversion/division rounding, negative inputs, non-positive scale, Int overflow, Float timeline, WebGL pixels, loop seams, arbitrary fractional splits, hardware speed. Spec chapters 38.12, 42.13, 43.8, 44 + mirrors, DECISIONS D-0147 to D-0149, built data 33 entries, proofs page capture regenerated.

v0.73.0 brought the proof checker onto animation. New `stdlib/animproof.vel` defines nine Nat-model animation functions and checks 23 kernel theorems in 169 steps (plus five self-contained local arithmetic helpers): clock time never goes backwards and fixed-step time never exceeds clip duration (whole-step model), scaled scalar stays inside key min/max for non-overshooting weights, spring at the key-range end lands back on the key value, blend weight stays in 0..scale, latch fires at most once and stays on, and whole-step sample-count order/grouping plus five concrete fractional splits agree. Existing 18 maths theorems stay green (16 mathproof + 2 mathx, 180 steps); combined proof run checks 44 theorems, 360 steps. Kernel `stdlib/proof.vel` grows 2220 -> 2347 lines with Nat helpers `min`, `sub`, `div` and zero simplifications, no new rules. New self-contained `examples/animproof.vel` runs with one command (3 theorems, 11 steps; explanation 26 claims) and `stdlib/animproof.explain.txt` has 256 claims/23 theorems. `scripts/build_proof_data.mjs` runs real `velith prove` and writes `docs/proof-data.js`; `docs/proof-render.js` renders generated "What is proven here" blocks on `anim.html` and `motion.html` marking each promise proven (7/7 from checker data) or only tested, with a real capture command on `proofs.html`. `compiler/tests/v073.test.ts` adds 5 tests including false-claim P004 and a 300-sample C/Wasm bridge over models and real timeline code (testing, not proof). Final harness run in the full npm test PASS: anim 29.5 ms / 34 fps at 1440 px, 17 ms / 59 fps at 390 px; motion 59.9 ms / 17 fps at 1440 px, 71.4 ms / 14 fps at 390 px; diffs playing 33.30%, scrub 23.81%, latch same-time 46.23%, blend same-time 28.61%; fixed-step 0 differing pixels of 168,510; upload bench per-object 1803 ms vs packed 27 ms; self-test FAIL 80/86 assertions. Full npm test exited 0: all 414 Node tests passed (0 failed), followed by all script suites and the WebGL harness. Full-page screenshots `tools/screenshots/{anim,motion}-{1440,390}.png` viewed: proof blocks render on both pages at both widths. Full Node suite: 414 tests pass across all test files in the full npm test run; `velith prove` 44/360, explain check 4 files, fmt 120 files, lint and tsc pass. Limits: proofs cover Nat integer models only; compiled Float timeline code, WebGL pixels, arbitrary fractional delta splits, negative Ints and overflow are only tested or outside the Nat universe; latch event-list scans and kernel size (2347 trusted lines) remain unproved. Spec chapters 38 and 43 + mirrors, DECISIONS D-0143 to D-0146, built data 32 entries at 0.74.0.

v0.72.0 makes animation clips reusable files and speeds up the per-instance draw path. New `stdlib/clip.vel` (`std::clip`) reads and writes a line-based `velanim 1` text format with scalar, vec3, list, handle, cubic Bezier scalar/path and Catmull-Rom scalar/path tracks plus events, with honest line-numbered errors and round-trip tests on C and Wasm. `stdlib/timeline.vel` adds scene crossfades (`blend_float`, `blend_vec3`, `blend_samples`, `blend_scene`) and stateful event latches (`EventLatch`, `latch_update_event`, `latch_update_loop`). `demos/anim.vel` fetches `clips/grid.velanim` and `clips/bloom.velanim` at runtime, parses them, adds the blend slider, packs 10 floats per instance into one upload per frame and draws 2,400 or 10,000 cubes. New `demos/motion.vel` -> `docs/motion.html` shows 10,000 instanced octahedron crystals on a spiral field with a Bezier camera path, Catmull-Rom glow beacon, crossfade blend, stateful ignite latch at 2.0 s, upload bench (1845 ms per-object vs 26 ms packed), direct draw with in-shader colour grade and honest frame/CPU readouts. `compiler/tests/v072.test.ts` adds 6 tests. `tools/webgl-check.mjs` checks motion.html, anim blend, same-time latch and blend diffs, the upload bench, and keeps the FAIL self-test with full-page screenshots at 1440 and 390 px for both pages. Final harness run PASS: motion 1440 px 71.5 ms / 14 fps, 390 px 68.2 ms / 15 fps; latch same-time diff 46.23%, blend same-time diff 28.61%; anim 2,400 cubes rAF 55.8 ms / 17.9 fps, 10,000 cubes 184.2 ms / 5.4 fps. Limits: software rendering on one VM, hardware GPU speed unmeasured, fallback loop slow and not exercised in a browser.

v0.71.0 extends `stdlib/timeline.vel` with per-key cubic-bezier handles, scalar and vec3 cubic Bezier and Catmull-Rom spline tracks with per-track control points, a deterministic fixed-step clock (1/60 s, reports steps), delayed sequences and groups, named events, reverse/speed playback and batched scalar sampling (`sample_track_batch`), keeping the v0.70 easings. `compiler/tests/v071.test.ts` adds 11 tests on C and Wasm. `benchmarks/timeline.vel` + `scripts/bench_timeline.mjs` measure 480,000 samples: native median 60 ms per-object vs 33 ms batched (1.82x), Wasm 141 ms vs 77 ms (1.83x), equal checksums. `demos/anim.vel` -> `docs/anim.html` now has a closed cubic Bezier camera path, Catmull-Rom beacon, handle track, delayed sequence, event flash, Fixed step switch, Count switch (2,400/10,000 cubes) and the HUD moved below the canvas at 390 px. `tools/webgl-check.mjs` final run PASS: anim 1440 px 30 ms/33 fps, 390 px 24.8 ms/40 fps; paused diff 0; scrub diff 53.66%; playing diff 50.38%; 2,400 cubes rAF 40.2 ms/24.9 fps, 10,000 cubes 115.3 ms/8.7 fps (SwiftShader software on this VM); fixed-step 80x30 ms vs 48x50 ms at 2.4 s has 0 differing pixels of 168,510; event `sweep` fires at 4.2 s; self-test FAIL 46/49. Limits: hardware GPU speed still unmeasured, 10,000 cubes slow on SwiftShader and selectable only, fixed-step test uses synthetic rAF timestamps and excludes the HUD, fallback draw loop untested in browser, handles scalar only. Spec chapter 41 + mirror record the API, benchmark, numbers and limits; DECISIONS D-0135 to D-0138 record the choices. Real screenshots `tools/screenshots/anim-1440.png` and `anim-390.png` viewed.

v0.70.0 adds `stdlib/timeline.vel`, a typed animation system on C and Wasm: keyframes, six easing curves as first-class values, scalar/vec3/list tracks, looping and ping-pong, a clock advanced by delta time and whole-scene `sample_scene`. New demo `demos/anim.vel` -> `docs/anim.html` shows 2,400 lit instanced cubes whose six scalar tracks use all six easings plus a vec3 light track and a list palette track, with Play/Pause, Loop, Speed, Reset, scrub, sampled values and real ms/fps readout on the v0.69 WebGL path. `compiler/tests/v070.test.ts` checks exact easing values, clamping, exact key hits, loop/ping-pong, vec3/list interpolation, clock behaviour and scene sampling on both backends. `tools/webgl-check.mjs` now loads `anim.html` at 1440 and 390 px and proves real pixels differ while playing, stay identical when paused and change on scrub, with screenshots saved under `tools/screenshots/`. Limits: SwiftShader software frame times, not hardware GPU speed; HUD excluded from pixel comparison; closed-form easing and linear interpolation; sorted keys required; list length mismatch truncates. Spec chapter 41 records the API and limits; DECISIONS D-0133 and D-0134 record the choices.

v0.69.0 adds a real-browser WebGL proof harness (`tools/webgl-check.mjs`, `npm run check:webgl`) that checks real pixels, measured frame times, real context loss/restore and a VAO bench in headless Chromium on SwiftShader, and widens the WebGL API: WebGL 2-first context with WebGL 1 fallback, 32-bit indices with honest failure, VAOs, shader/program deletion and live object count, an extra render target attachment, framebuffer pixel readback and image-file texture loading. Limits: software rendering only (hardware GPU speed unmeasured), extra attachment not an active draw buffer, one-pixel RGB readback, async image loads, GLSL ES 1.00 shaders. Spec chapter 39 records the API and limits; DECISIONS D-0131 and D-0132 record the choices.

## Current phase

Phase 0: complete. Phase 1: complete in v0.6.0. v0.3 added `String` in the
Wasm back end and a live demo site. v0.4 rebuilt the demo site as one screen
that follows the Velith design system. v0.5 closed the Wasm feature gap:
lists, structs, enums, `match`, `for x in list`, a reference-counted
free-list heap that frees strings and lists, a differential C/Wasm test over
all examples, and three more demos on the same rail (nine total). v0.6 adds
modules/`import`, `if` expressions, nested functions without capture and
string interpolation, with a three-file `ledger` demo on the same rail (ten
demos total). v0.7 adds the built-in `web` DOM module for Wasm, an
interactive tasks app written in Velith, and a browser playground that
compiles and runs Velith locally. v0.8 adds the Phase 2 developer tools:
`velith fmt`, `velith lint` and `velith test`, with `#[test]` test functions
and optional `assert` messages. v0.9 starts Phase 5 with real maths and AI
on CPU: the standard library `tensor` and `nn` modules, static and runtime
shape checks, reverse-mode autodiff, an XOR training example, an eleventh
training demo on the rail and a matmul benchmark. v0.10 turns the browser
playground into a multi-file IDE: project files with add, rename, delete and
Entry, CLI module rules, bundled `tensor`/`nn` stdlib sources, five generated
presets, autosave, Ctrl/Cmd+Enter and clickable errors. v0.11 closes language
gaps: struct methods, enums as struct fields and list elements, function
values with capture-by-value closures, recursive capturing closures, and the
`map`/`filter`/`fold` built-ins on both back ends; the tasks demo uses a
method and `fold` with a function value. v0.12 makes real interactive apps
practical: `web::on` takes capturing closures, state lives in shared `List<T>`
cells, string/list/math built-ins fill out the standard library, and a
budget tracker app ships on the site; the playground has a stateful handler
preset. v0.13 makes Velith able to build real CLI tools: `velith.toml`
projects with local path dependencies, `velith init`, project-mode
`velith build`/`run`, native `std/io`, `std/json` on C and Wasm, and a real
todo CLI in `examples/todo/` with a recorded transcript and docs page; the
playground has a JSON preset. v0.14 gives browser apps persistence and
network access: `web::storage_*`, `web::fetch` with callbacks and a timeout,
`set_timeout`/`set_interval` with cancel, a budget app saved in browser
storage with Reset, and a live Open-Meteo weather page with loading, error
and retry states; the playground has a live preset with async output. v0.15
adds proper error handling: `Result<T, E>` and `Option<T>` as built-in
generic enums, the `?` operator with clear diagnostics, `unwrap`/`expect`
and `panic` on C and Wasm, honest fallible `parse_int`/`parse_float`,
`std/io`, `std/json` and `web::fetch` APIs, updated todo/budget/weather
code, nine playground presets and a teaching page with five examples. v0.16
adds real collections: `Map<K, V>` and `Set<T>` built-in hash collections
with insertion-ordered iteration, `String`/`Int`/`Float` keys, C and Wasm
back ends, flat Wasm memory over 100,000 create/insert/remove/drop
iterations, updated todo/budget code, a word-frequency page and a tenth
playground preset. v0.17 fixes native memory: the C runtime reference-counts
strings, lists, maps, sets, closures and captured environments, enum payloads
and structs holding heap values, collects list/map/closure cycles with a
trial-deletion collector at block/loop exits and program exit, and proves it
with a counting-allocator leak harness in normal tests plus a
1,000,000-iteration stress case. v0.18 starts Phase 6 with a real package
ecosystem: `velith.lock` with exact versions, sources, checksums and a lock
hash; path, git and registry semver dependencies with transitive resolution,
highest matching version, conflict messages and cycle errors; `velith add`,
`install`, `update`, `publish`, `search` and `info`; a cache under the
user's home; a git-backed JSON test registry in this repo with two real
packages, `report` CLI and a captured real session; `docs/packages.html`
shows the registry index live. Next is the rest of Phase 2 and Phase 5:
debugger, language server, foreign sources, `pub` visibility, and GPU back
ends when hardware is available. v0.25 completes the package manager:
`velith remove`, `[dev-dependencies]`, `velith login`/`logout`, pre-releases
and package tests before publish. v0.19 closes the remaining language limits on C and Wasm: tuples
and destructuring, deep collection equality/hash, user struct keys, first-class
anonymous functions, and Wasm cycle collection. v0.20 ships the flagship app
**Velith Sheets**: a spreadsheet written entirely in Velith and compiled to
Wasm, with an 80 x 26 frozen-header grid, keyboard and range selection,
formula engine (`=` formulas, refs, ranges, functions, propagating errors,
`#CIRC!`), dependants-only recalc on edit plus full recalc, CSV import/export,
TSV copy/paste, localStorage and undo/redo, plus ten `web` APIs, enum `_`
placeholders, `-lm`, a Wasm `Map`/`Set` struct-clone fix and an eleventh
playground preset.
v0.21 gives the site a path after Sheets: a 13-step guided **Learn** page
whose snippets are compiled and run by a build script, **honest benchmarks**
on one machine with build/run/RSS numbers and plain explanations of the gaps,
and **Sheets polish** (bold/italic/right-align, number formats, fill handle
with relative rewriting, drag row/column resizing, copy/paste rewriting and
a saved layout). v0.22 replaces insertion sort with a stable O(n log n) merge
sort for `sort`/`sort_by` on C and Wasm, adds `std::text::Builder` for loop
string building, and rewrites `std::json` parse/serialize over bytes with
`byte_at` and Builder; the same benchmark harness now shows sort near C and
JSON about 17x faster than v0.21.0 while still naming the remaining gaps.
v0.23 makes JSON pure text: `std::json::parse_text` returns `Result<Json,
String>` on C and Wasm, native file reading moves to `std::json_file`, and
`docs/json.html` compiles and runs JSON parsing in the browser with the real
compiler bundle. The Wasm `memory access out of bounds` crash on a 1 MB JSON
document was a GC safe point running between box allocation and field storage
in a struct/enum expression; field values are now evaluated into locals first,
and the 1 MB round-trip test runs on C and Wasm. Map gains `get_or_insert` and
`update` on both back ends (one lookup; capture-free named functions are
called directly), and `compiler/src/loop_bounds.ts` removes bounds checks for
proven `i < len(xs)` loops while keeping all other checks. Benchmarks now run
Wasm modules alongside native where a task compiles, with the before/after
table updated. v0.26 gives a beginner path from nothing to a running program:
`velith new` with `cli`, `lib` and `web` templates, `--list`, exact next
commands and refusal on non-empty folders; `scripts/install.sh` for Linux and
macOS; a fixed one-screen `docs/start.html` with copyable commands and
honest Windows manual steps. v0.27 adds a Windows installer
(`scripts/install.ps1`, UNVERIFIED-WINDOWS), the no-compiler `velith run
--wasm` path with automatic fallback and `io::args()` on Wasm, a fix for the
spec page URLs, and Windows/no-compiler branches on `docs/start.html`.
v0.28 closes the last known language holes so a program that works on paper
also works when a function is passed around or a closure changes an outer
variable: generic functions work as first-class values with explicit
`::<...>` type arguments or expected-type inference; closures that assign to
an outer `var` share a heap cell with the outer scope and other closures on
C and Wasm while immutable/parameter writes stay E0318; Option/Result gain
`unwrap_or`, `map`, `map_err`, `and_then`, `ok_or`, `is_some`, `is_none`,
`is_ok` and `is_err`; and the budget demo uses a generic function value plus
a shared-state closure in its render loop. v0.29 adds proof on the site: a
"Built with Velith" gallery at `docs/built.html` generated by
`scripts/build_built.mjs` from real source files and compiled output (sizes,
line counts, features, live links and honest reasons for the two native CLIs
that cannot run in a browser), linked from every site header next to Learn
and Start; and `docs/made.html`, a nearly empty HTML file whose whole page
interface is created by `demos/made.vel` through the web DOM module, with an
interactive proof list and a rebuild by `scripts/build_demos.mjs`. v0.30 adds
editor support: `editors/vscode` is a plain, dependency-free VS Code extension
with a TextMate grammar, language configuration and snippets; `velith lsp`
runs a minimal JSON-RPC language server over stdin/stdout with real compiler
diagnostics and formatter edits; `docs/editors.html` states the limits; and
the phone rail now shows a right-edge fade and a thin visible scrollbar so
cut-off chips clearly scroll. v0.31 adds compiler-backed editor intelligence:
completion, hover and go-to-definition in `velith lsp`; a dependency-free
VS Code client that starts/restarts the server, shares diagnostics and
forwards editor features; real two-file LSP tests; and generated or checked
version labels on every page.

## Done

### v0.69.0: WebGL textures, instancing, framebuffer post effect and field demo

- `web::gl_*` scene API: textures (`gl_texture`, `gl_bind_texture`, `gl_texture_rgba`, `gl_texture_solid`, `gl_texture_image`, `gl_texture_filter`, `gl_texture_wrap`, `gl_texture_mipmaps`, `gl_texture_unit`), `gl_uniform_float`/`gl_uniform_int`, `gl_viewport`, framebuffer (`gl_framebuffer` with depth renderbuffer, `gl_bind_framebuffer`, `gl_delete_framebuffer`), disposal (`gl_delete_buffer`, `gl_delete_texture`), instancing (`gl_instancing_path`, `gl_vertex_attrib_divisor`, `gl_draw_indexed_instanced` with extension path and draw-loop fallback), and context loss/restore (`gl_is_context_lost`, host listeners clear tables and re-read the extension; the page rebuilds).
- `stdlib/mat4.vel`: `mat4_translate`, `mat4_scale`, `mat4_transpose`, `mat4_inverse` (Gauss-Jordan with pivoting, identity on singular input), `mat4_normal`; unit-tested on C and Wasm.
- `demos/glfield.vel` -> `docs/glfield.html` / `docs/demos/glfield.wasm`: 5,000 instanced lit cubes drift over a textured 64×64 ground, scene rendered into a 320×240 framebuffer texture with depth renderbuffer and finished with a vignette/colour-grade post pass; pointer drag orbit, idle auto-rotate, Pause/Reset, HUD ms/fps/`5000 inst`/instancing path, context-loss skip and restore rebuild; fallback path draws the same 5,000 cubes with per-instance `u_offset` and indexed draws; 390 px stage with existing rail/tokens, no external library.
- Tests: `compiler/tests/v068.test.ts` (new matrix values on C and Wasm, GL import/host surface, docs/spec/version); `check_demos` stub WebGL block for textures/mipmaps/framebuffer/instancing/context loss plus no-extension fallback probe and 1x1 solid/disposal checks.
- Docs/spec: chapter 39 + README mirrors updated, docs page `glfield.html` (demo + new API notes), links from index/built/gl, CSS `#glfield-canvas`, rebuilt `docs/built-data.js`, DECISIONS D-0127/D-0128, README/TASKS/CHANGELOG, version 0.69.0, Node tests 370.
- Open: real browser GPU rendering, real fps, real context-loss events and 390 px visual check are not verified in this environment; stub checks use a fake clock.

### v0.67.0: WebGL module, mat4 helpers and lit cube demo

- `web::gl_*` (Wasm only, native E0401): WebGL 1 context on a canvas, shader compile and program link returning `Result<Int, String>` with driver logs, attribute lookup and vertex attributes, buffers with float and Uint16 index uploads, vec3 and mat4 uniforms, indexed triangle, array triangle and line draws, depth test, clear colour and depth, DPR-aware `gl_resize`, polygon offset. Host code in `demos/velith.js` (copied to `docs/velith.js`); checker and Wasm import wiring updated for `Result<Int, String>`.
- `stdlib/mat4.vel` pure-Velith vec3 and column-major mat4 helpers (`mat4_identity`, `mat4_perspective`, `mat4_look_at`, `mat4_rotate`, `mat4_rotate_x/y/z`, `mat4_mul`, `vec3_*`), added to the stdlib module list.
- `demos/gl.vel` -> `docs/gl.html` / `docs/demos/gl.wasm`: lit shaded cube (24 vertices, 36 indices) plus wireframe overlay (24 line vertices) from two GLSL programs, pointer drag, idle auto-spin, Pause/Reset, measured ms/fps and `24 verts` readout, 390 px stage with existing rail/tokens, no external library.
- Tests and checks: `compiler/tests/v067.test.ts` (matrix helpers on C and Wasm against known values, Wasm imports and native E0401, loader/pages/spec mirrors); `check_demos` stub WebGL block plus a compiled probe for shader/link `Result::Err` text; stub checks are not GPU measurements.
- Docs/spec: chapter 39 + mirror, chapter 37 and README spec mirrors, `docs/gl.html`, links from index/built/canvas/flow, rebuilt `docs/built-data.js`, DECISIONS D-0125/D-0126, README/TASKS/CHANGELOG, version 0.67.0, Node tests 367, `check_demos` 1348.
- Open: real browser GPU compilation, pixels, depth output, pointer input and fps are not verified in this environment; the stub and clock-only checks are honest about that.

### v0.66.0: List element assignment, faster particle loop and orbit demo

- List element assignment `xs[i] = value` (nested `m[1][0] = value` too) on native C and Wasm: parser bracket-chain detection, checker element type unification, IR `list_set`, Wasm conditional `list_oob` host import, index evaluated once, shared-alias mutation; out-of-range is `runtime error: list index N is out of range (length M)` with exit 1 on C and a thrown Wasm RuntimeError with the same message. No compound forms because the language has none for any target. Formatter, linter, hover and diagnostics accept the form. `compiler/tests/v066.test.ts` has 6 tests (Int/Float/String/struct/nested/alias, bounds errors C+Wasm, compile-time errors, fmt/lint/hover, docs/version/mirrors).
- `demos/flow.vel` rewritten to element assignment without `set_f`/`set_i`; `benchmarks/particles.vel` updates four preallocated lists in place (checksum unchanged). All eight benchmarks re-run at 0.66.0 on the same VM: particles 27.28 ms native (was 60.30 ms, -54.8%), Wasm 90.48 ms (was 343.59 ms, -73.7%); C 8.74 ms, Node 52.20 ms. All six unchanged tasks and several C/Node numbers were 10-30% slower in this run, reported honestly as shared-VM variation in `docs/benchmarks.html` (matmul 123.78 ms, wordfreq 393.44 ms, stringjoin 95.17 ms, listsort 7.66 ms, fib 500.61 ms, pixelfill 30.64 ms, jsonparse 81.86 ms; no hidden regressions).
- New second canvas demo `demos/orbit.vel` -> `docs/orbit.html` / `docs/demos/orbit.wasm`: 3D wireframe cube (8 vertices, 12 edges) + 96-point surface cloud, tuple-returning `project` and preallocated projection lists with element assignment, pointer turn with easing, idle spin, pause/reset, measured ms/fps/yaw; 390×300 CSS canvas (780×600 backing at DPR 2). `scripts/check_demos.mjs` stub-canvas block asserts drawing, pointer change, pause freeze, reset and stats; demos suite now 1282 checks.
- Spec 02/03/04 + 37 and mirrors updated; docs orbit/benchmarks/index/built/canvas/flow links; built-data rebuilt; DECISIONS D-0123/D-0124; README/TASKS/CHANGELOG; Node tests 364; version 0.66.0.

### v0.65.0: Proof checker, maths library and checked explanations

- `stdlib/proof.vel` (~2220 formatted lines) is a proof kernel written in Velith, compiled to Wasm by the same compiler and run by `velith prove`; named rules refl/reduce/unfold/sym/trans/subst/hyp/and/imp/forall/exists/nat_induction/list_induction/intro; error codes P001-P012; no holes or sorry.
- Proof syntax in normal `.vel` source (`proof name about fn { theorem ... step ... }`) with contextual words; parser, formatter, linter and LSP diagnostics + step hover.
- `stdlib/mathproof.vel` real spec functions and 16 kernel-checked theorems (167 steps): append_nil/cons/assoc, len_append, reverse_append, reverse_reverse, len_reverse, add_zero_right/add_succ_right/add_comm/add_assoc, map_len, map_fusion, exists_add_one, sum_pos_ge_len, mul_distrib. `demos/mathx.vel` proves leq_n_add and sum_to_ge_n (2 theorems, 13 steps). Combined `velith prove`: 18 theorems, 180 steps; checker about 90-130 ms, kernel compile about 75-100 ms; `--json` and `--quiet`; six negative cases fail with P004/P005/P006/P002/P008 and messages.
- Runtime bridge in `compiler/tests/v065.test.ts`: 200 random non-negative lists on C and Wasm against reference loops, both print `bridge ok` with 0 failures; testing, not proof. LSP publishes proof diagnostics and hover on proof steps.
- `velith explain` generates and `--check` re-checks committed `stdlib/mathproof.explain.txt` (227 claims) and `demos/mathx.explain.txt` (21 claims); drifted claim or changed function fails P012 naming the claim. `npm run prove`, `npm run explain`, `npm run test:proof`.
- Docs: `docs/proofs.html` rail page with worked example, real output, kernel/trusted base size, explain rule, runtime bridge and explicit "what this does not prove"; spec 38 + mirror; DECISIONS D-0121/D-0122; spec README, README, TASKS, CHANGELOG; doc_counts Node tests 358; rebuilt built-data.js; version 0.65.0. Honest limits: no compiler correctness, no overflow or memory safety proof, no concurrency, Nat/List<Nat> only, no sort theorem, kernel is larger than the few-hundred-line target (2220 formatted lines).

### v0.64.0: Canvas drawing, requestAnimationFrame loop and graphics benchmarks

- **Canvas API in `web` (Wasm):** `compiler/src/web.ts` adds `canvas`,
  `canvas_width/height/css_width/css_height/dpr`, `canvas_resize`,
  `canvas_pointer_x/y`, shapes (`clear_canvas`, `fill_rect`, `stroke_rect`,
  `fill_circle`, `stroke_circle`, `stroke_arc`, `line`, `polyline`,
  `fill_polygon`), paths (`path_begin/move_to/line_to/close/fill/stroke`),
  `rgba`, `set_line_width`, `set_alpha`, transforms (`translate`, `rotate`,
  `scale`, `save`, `restore`), `text`, `text_align`, linear and radial
  gradients with current-fill helpers, `clip_rect`/`clip_reset`,
  `draw_image`, packed RGBA `blit_pixels`/`read_pixels`, and the frame loop
  (`animation_start`, `animation_stop`, `frame_elapsed`, `frame_count`).
  `animation_start` takes a `fn(Int) -> Unit` closure, reuses the `web::on`
  closure glue and codegen path; checker/codegen handle `Float`,
  `List<Int>` and `List<Float>` web types. Native builds fail with E0401
  (`web` module is Wasm-only). Loader `demos/velith.js` implements every host
  call, DPR-aware resizing, pointer coordinates, image loading, packed pixel
  put/get and the rAF loop.
- **Animated demo:** `demos/flow.vel` is a 156-particle flow field with three
  modes, pointer attraction, pause and reset, drawn every frame by Velith;
  `docs/flow.html` is the one-screen rail page with the measured frame time,
  fps and tick readout written by Velith. `scripts/check_demos.mjs` drives
  `flow.wasm` against a stub canvas and fake clock (DPR resize, gradient,
  trails, text, changing frames, stats, pointer ring, mode change, pause
  freeze, resize) and compiles a Velith probe for `blit_pixels`/`read_pixels`
  read-back; **1235 assertions**. Added the flow entry to
  `scripts/built_data.mjs` and rebuilt `docs/built-data.js`.
- **Graphics benchmarks:** `benchmarks/pixelfill.{vel,c,js}` (320x180 RGBA
  fill + 2x nearest blit into 640x360, 12 passes) and
  `benchmarks/particles.{vel,c,js}` (12,000 particles x 60 steps x 3 passes)
  added to `scripts/bench.mjs`; all eight benchmarks re-run at v0.64.0 on the
  same VM, identical checksums checked across Velith, gcc -O2 and Node, and
  all eight compiled and ran in Wasm too. Measured native: pixelfill Velith
  24.70 ms vs C 13.28 vs Node 48.73; particles Velith 60.30 ms vs C 7.51 vs
  Node 42.03 (8.02x C because Velith rebuilds flat lists per step with no list
  element assignment); Wasm 74.89 ms and 343.59 ms. `docs/benchmarks.html`
  rewritten with v0.64.0 numbers, date/machine, the two graphics tasks and
  the v0.24.0 before/after table (wordfreq +1.3% reported as noise).
- **Docs and version:** `docs/canvas.html` docs page in the rail design
  (surface, frame loop, pixels, real code, measured numbers, honest limits),
  linked from the rail footer of every rail page; spec chapter
  `37-canvas-and-animation.md` + byte-identical mirror; spec README,
  README, TASKS, CHANGELOG, DECISIONS D-0119/D-0120. Version 0.64.0
  everywhere; Node tests 352 with `compiler/tests/v064.test.ts`;
  `scripts/doc_counts.mjs` Node count 352; `docs/built-data.js` rebuilt.

### v0.63.0: Workspace symbols, quick fixes and inlay hints

- **Workspace symbols:** `compiler/src/editor_more.ts` adds `workspaceSymbolsFor`;
  `workspace/symbol` indexes `.vel` files in workspace roots from `initialize`,
  open-file roots with `velith.toml`, and open buffers (unsaved text overrides
  disk), returning functions, structs, enums, enum variants, struct methods and
  `#[test]` functions with name, kind, file URI, full-line range and containing
  symbol. Case-insensitive substring match, empty query bounded to 100, broken
  files skipped, no type aliases (Velith has no syntax for them).
- **Quick fixes:** `textDocument/codeAction` returns `kind: "quickfix"`
  `CodeAction` items with `WorkspaceEdit` for missing `import`, missing struct
  field, misspelled identifier (nearest known name), unused local (`W0502`),
  `let` to `var` on reassignment and missing `;` at the next token. Each edit is
  validated with the real compiler before it is returned.
- **Inlay hints:** `textDocument/inlayHint` returns plain hints for inferred
  `let`/`var` types and call-site parameter names with exact positions.
- **LSP and VS Code:** `compiler/src/lsp.ts` advertises `workspaceSymbolProvider:
  true`, `codeActionProvider: true`, `inlayHintProvider: true` and wires the
  handlers; `editors/vscode/extension.js` registers WorkspaceSymbolProvider,
  CodeActionProvider and InlayHintsProvider.
- **Tests and docs:** `scripts/test_lsp.mjs` **203 assertions** (all 148
  previous retained), `lsp: 203` in `scripts/doc_counts.mjs`;
  `compiler/tests/v063.test.ts`; Node tests 351. Docs: `docs/editors.html`
  examples for each action and honest limits (still no semantic tokens, no call
  hierarchy, no snippets, no incremental sync, interactive VS Code UI actions
  unverified), spec 07/10 + mirrors, spec README, README, TASKS, CHANGELOG,
  DECISIONS D-0117/D-0118, rebuilt `docs/built-data.js`. Version 0.63.0.

### v0.62.0: Editor intelligence (rename, references, signature help, document symbols), CLI anchor default v2 and shared LSP count

- **CLI anchor default v2:** `compiler/src/audit_anchor.ts` default format 2 and
  `compiler/src/cli.ts` no longer forces v1; plain `velith audit-anchor` writes
  `version: 2` with `chunk_size` 64, `chunks` and `root` and no `hashes`, while
  `--format v1` still writes the linear `hashes` form. v1 parsing/verifying and
  mixed ledgers are unchanged. CLI help, `docs/anchors.html`, `docs/deploy.html`,
  `docs/ops.html` and spec 35 updated; `scripts/test_anchor.mjs` **358 checks**
  adds default-v2 and v1 opt-in checks (all 354 previous checks retained).
- **Editor intelligence engine:** new `compiler/src/editor_intel.ts` built on
  compiler parse/module/checker facts. `prepareRenameAt` returns range plus
  placeholder for locals, parameters, functions, nested functions, structs,
  enums, variants, struct methods and imported symbols, `null` for built-ins,
  `std/` members, keywords and unknown text. `renameAt` returns a
  `WorkspaceEdit` keyed by file URI updating declarations, calls, method calls,
  enum variant paths, struct literals, field access `.field` when the field is
  the target, type annotations and imports across the module graph (primary
  graph plus sibling `.vel` files/open overrides importing the root, skipping
  `stdlib/` and builtins); invalid identifiers and same-scope collisions return
  clean errors and unrelated files stay untouched. `referencesAt` respects
  `includeDeclaration`. `signatureHelpAt` computes label, parameter labels and
  active parameter with nested calls, strings and interpolation handled, works
  for functions, struct methods, imported functions, built-ins with arguments
  and `std/` members, `null` outside a call. `documentSymbolsFor` returns a
  hierarchical outline with struct fields, enum variants, functions, methods,
  `#[test]` functions and top-level declarations (no top-level `const` syntax
  exists in Velith).
- **LSP:** `compiler/src/lsp.ts` handles `textDocument/prepareRename`,
  `textDocument/rename`, `textDocument/references`,
  `textDocument/signatureHelp` and `textDocument/documentSymbol`; `initialize`
  advertises `renameProvider: { prepareProvider: true }`,
  `referencesProvider: true`, `signatureHelpProvider` triggers `(` and `,`,
  and `documentSymbolProvider: true`; unknown methods remain `-32601`.
  Unsaved buffers and open-buffer module overrides work; broken files return
  empty/null results without crashing.
- **VS Code extension:** `editors/vscode/extension.js` registers
  RenameProvider (prepare + edits, propagates errors), ReferenceProvider,
  SignatureHelpProvider and DocumentSymbolProvider; `package.json` version
  0.62.0. Interactive VS Code UI actions were not run; the server end is tested
  end to end.
- **Tests:** `scripts/test_lsp.mjs` **148 assertions** (all 75 existing
  assertions retained; unknown-method test now sends `textDocument/codeAction`),
  asserts its count against `scripts/doc_counts.mjs` (`lsp: 148`), and tests a
  real temporary two-file project with imports: exact rename edits by file and
  range, prepareRename targets/non-targets, invalid/colliding names, references
  with/without declaration, cross-file references and renames, signature help
  parameter 0/1/2 and outside call, nested document symbols, unsaved buffers,
  and a broken file. `compiler/tests/v062.test.ts` added (Node test count 350).
- **Docs:** `docs/editors.html` updated with real examples, 148 assertions and
  honest limits (no code actions/quick fixes, no workspace symbol search, no
  semantic tokens, no call hierarchy, no inlay hints); spec chapter 07 + mirror
  updated for new methods/capabilities/limits/tests; spec 10 editors page
  description; spec README, README, TASKS, CHANGELOG, DECISIONS D-0115/D-0116,
  rebuilt `docs/built-data.js`.
- **Honest limits:** VS Code provider wiring is checked statically and through
  the server tests; no live VS Code window was driven. No code actions/quick
  fixes, workspace symbol search, semantic tokens, call hierarchy, inlay hints,
  snippets in completion or incremental sync.

### v0.61.0: Fixed-size signed audit witness, witness proofs and stale-doc/count sweep

- **Stale docs fixed first:** `docs/deploy.html`, `docs/ops.html` and spec
  mirrors now state server anchors default to v2 (no `hashes`), list
  `--audit-anchor-format v1|v2`, `--audit-anchor-chunk-size N`, `/healthz`
  `audit_last_anchor_format`/`audit_last_anchor_bytes` and witness fields, and
  no longer claim "all record hashes" for current anchors outside v1 history.
- **Shared counts:** `scripts/doc_counts.mjs` holds `EXPECTED_SUITE_CHECKS` and
  `EXPECTED_NODE_TESTS`; test scripts assert their final counts against it and
  `scripts/check_site.mjs` fails on stale rendered `test:suite` counts and on
  "all record hashes" outside clear v1-history wording. Existing stale numbers
  (sig 249->321, email 83->92, persist 42->43, httpsserver 66->77, http
  97->99, tlsclient 152->252, ws/auth/security spec values) were corrected.
- **Witness:** `velith audit-witness` writes fixed order `version, kind,
  chain_id, seq, count, head, time, prev, root, pubkey, sig, hash`, binary
  Merkle root over the whole witnessed range, `prev` chain, under lock;
  `audit-witness.jsonl` default or `--out` target; `--anchor` range; same key
  resolution as `audit-anchor`. Lines are padded to **768 bytes at 1,000,
  100,000 and 1,000,000 records** (identical size, under 1 KB).
- **Verification/proofs:** `audit-verify --witness` keeps exit codes 0/1/2/3/4/5/6;
  truncation 3; root mismatch 4 with a plain message that a witness alone cannot
  name the changed record and points to v2 anchor + `audit-proof`; malformed or
  broken witness chain 6; wrong key/bad signature 5. `audit-proof --witness
  --record N` builds a proof against the witness root; `audit-verify --witness
  --proof --record N` verifies with no local log; tampered/wrong-record/wrong-key
  refused; siblings reveal only path hashes.
- **Server:** `--audit-witness-dir` / `VELITH_AUDIT_WITNESS_DIR`,
  `--audit-witness-key` / `VELITH_AUDIT_WITNESS_KEY` with anchor-key fallback;
  one witness line per server-written anchor; `/healthz`
  `audit_last_witness_time` and `audit_last_witness_bytes`; valid with v1, v2
  and mixed anchors.
- **Docs/deploy:** `docs/anchors.html` witness section (why two artifacts, field
  table, size table, commands, limits), spec chapter 36 + mirror, `docs/deploy.html`
  cron/timer + script copying the newest witness line off-machine (git/mail),
  README/PROGRESS/TASKS/CHANGELOG/DECISIONS D-0113/D-0114, rebuilt
  `docs/built-data.js`.
- **Tests:** `scripts/test_anchor.mjs` **358 checks** (all 178 existing
  retained): witness shape/order/padding, root equal, prev chain/broken chain,
  first/middle/last edits, prefix/short prefix/deleted log, malformed lines,
  wrong key/bad signature, first/middle/last/one-leaf proofs, tampered proof,
  wrong record/number/key, proof verify without local log, mixed v1/v2 anchors
  with witnesses, 1k/100k/1M size measurement, server witnesses and `/healthz`
  moving for v1 and v2.
- **Honest limits:** a witness proves the log as of the time it was made; only
  an off-machine copy defeats a data-directory rewriter; a witness holder can
  withhold; the witness solves off-machine copy but not localization, while a
  local v2 anchor + `audit-proof` localizes a record and grows by chunk (105,392
  bytes at 100,000 records) and v1 stores every record hash.

### v0.60.0: Compact Merkle-chunk audit anchors, inclusion proofs and mixed v1/v2 ledger

- Anchor format v2: fixed order `version, chain_id, seq, count, head, time,
  prev, chunk_size, chunks, root, pubkey, sig, hash`; `chunk_size` default 64
  (allowed 16/32/64/128/256); each chunk is a Merkle root over record hashes
  (leaf = record hash, parent = SHA-256 of raw `left || right`, odd last node
  promoted unchanged); `root` over chunk roots; `hashes` absent. CLI
  `audit-anchor --format v2 --chunk-size N`; CLI default remains v1.
- Verification: v1 unchanged; v2 compares local chunk roots, reports
  `DIVERGED at record <chunk start>` plus chunk range (boundary records exact;
  exact intra-chunk index is impossible from chunk roots alone). Exit codes
  unchanged 0..6.
- Proofs: `velith audit-proof --data <dir> --anchor <file> --record N
  [--anchor-key <pem.pub>] [--out <file>]` prints `{version:1, record, leaf,
  chunk_index, chunk_size, siblings, chunk_root, root, anchor_seq}`;
  `velith audit-verify --anchor <file> --proof <file>` verifies inclusion
  without the local log; malformed proof 6, mismatch 4, bad anchor key 5.
- Mixed ledger: v1/v2 chain by `prev` and `seq` in one
  `audit-anchors.jsonl`; upgrade does not break the ledger. Documented.
- Server: `--audit-anchor-format v1|v2` default v2, `--audit-anchor-chunk-size
  N` (env names `VELITH_AUDIT_ANCHOR_FORMAT`/`VELITH_AUDIT_ANCHOR_CHUNK_SIZE`);
  `/healthz` adds `audit_last_anchor_format` and `audit_last_anchor_bytes`;
  v2 anchors never include `hashes`.
- Tests: `scripts/test_anchor.mjs` **178 checks** (88 existing kept + 90 new).
- Measured: 100,000-record v2 anchor at chunk_size 64 = **105,392 bytes**
  (1,563 chunks). Under 2 KB is impossible with one 64-hex root per 64 records.
- Docs: spec chapter 35 + mirror, `docs/anchors.html`, README, PROGRESS, TASKS,
  CHANGELOG, DECISIONS D-0111/D-0112, rebuilt `docs/built-data.js`; version
  0.60.0.
- Limits: chunk roots cannot locate the exact edited record inside a chunk;
  Merkle leaves are local record hashes; a data-directory writer can still
  rewrite the anchor file, so only an off-machine copy catches tampering; size
  grows per chunk; no rotation/compaction, key rotation, witness, remote upload
  or timer anchor.

### v0.59.0: Signed audit anchors, anchor verification exit codes and server auto-anchoring

- Added a checkpoint layer over the v0.53 audit hash chain without changing the
  audit record format. `velith audit-anchor --data <dir> [--key <pem>]
  [--out <file>] [--print]` signs a fixed-order v1 checkpoint JSON line with
  Ed25519 (key from `--key`/`--anchor-key` or `VELITH_AUDIT_ANCHOR_KEY`):
  `version, chain_id, seq, count, head, time, prev, hashes, pubkey, sig, hash`.
  `chain_id = sha256("velith-audit-chain-v1:" + firstAuditHash)`; `hashes` is
  the full list of record hashes through `count`; `prev` chains each anchor to
  the previous anchor's `hash`; `hash` covers the fixed-order line including
  `sig`. Private key bytes are never printed or logged.
- Anchor ledger `<data>/audit-anchors.jsonl` is append-only, one JSON object per
  line, never rewritten, with appends under `audit-anchors.jsonl.lock` using
  `flock` (same lock file as the Velith server's `io::lock_file`).
- `velith audit-verify --data <dir> [--anchor <file>] [--anchor-key <pem.pub>]`
  and `--anchor-hash <hex> --anchor-seq <N>` recompute the local chain, reject
  local tamper first, then compare with the anchor with distinct exit codes:
  0 ok, 1 local_invalid, 2 no_anchor, 3 truncated, 4 diverged (names record N),
  5 signature (includes wrong public key), 6 malformed (includes malformed
  anchor, missing anchor file, broken anchor chain, malformed hash). No anchor
  fails loudly with exit 2 and stderr says only internal consistency is checked.
  Extra newer local records after a matching anchored prefix report OK.
- `chat-server` gains `--audit-anchor-every <n>` (env
  `VELITH_AUDIT_ANCHOR_EVERY`, default 0 off), `--audit-anchor-dir <dir>`
  (default `--data`) and `--audit-anchor-key`/`--anchor-key` (env
  `VELITH_AUDIT_ANCHOR_KEY`). It anchors on audit write count, appends in the
  same line format and lock, `/healthz` adds `audit_anchors`,
  `audit_last_anchor_seq`, `audit_last_anchor_time`, and `/admin` gains an
  Audit anchor section with the last anchor and verification result. An
  unreadable key logs once and the server keeps serving without anchoring.
- `scripts/test_anchor.mjs` (`npm run test:anchor`, wired into `npm test`) uses
  real files and real processes, **88 checks** with exact exit codes: OK vs
  anchor, tail removed, shorter older prefix replacement, middle edit at right
  index, deleted whole file, two-anchor file with second removed from end
  (anchor chain breaks), malformed anchor, wrong public key, invalid signature,
  `--anchor-hash` mode, server anchors every 2 writes with `/healthz` moving
  0->1->2 and `/admin` showing OK, and server missing key logs once and serves.
- Docs: new `docs/anchors.html` (rail layout, custom scrollbars, honest limits),
  updates to `ops.html`, `chat.html`, `deploy.html` (off-machine cron/git/scp
  copy examples), auth/email/ws/deploy stale-limit text, spec chapter 35 +
  `docs/docs/spec/35-audit-anchors.md` mirror, README/PROGRESS/TASKS/CHANGELOG,
  DECISIONS D-0109 (anchor format/chain) and D-0110 (exit codes), rebuilt
  `docs/built-data.js`, and a `check_site` rule that anchors.html cannot claim
  the chain is tamper-evident against tail truncation without an anchor or
  off-machine copy. Version 0.59.0.
- Honest limits: an attacker who can write the data directory can also write
  `audit-anchors.jsonl` there, so only an off-machine copy (git, email, paste,
  another host) detects tampering; local anchors catch only a naive cut or edit
  when the anchor is not also rewritten. Anchors store every record hash, so
  they grow linearly (no Merkle compaction); audit log keeps one `.1` rotation;
  no timer anchor, no built-in remote upload, no key rotation/revocation, no
  witness service, single-machine locks, no SMS fallback, no HTTP/2.

### v0.58.0: Server-enforced chat-log budget, retention, shared needed rule and deploy safety net

- **Server budget and retention.** `--log-max-total-bytes` (env
  `VELITH_LOG_MAX_TOTAL_BYTES`, default 512 MiB = 536870912, `0` disables)
  bounds all `chat-log*.jsonl` files; `--log-retain-days` (env
  `VELITH_LOG_RETAIN_DAYS`, default 0 off) drops rotations whose newest record
  is older than N days when not needed. After each rotation and on a serve tick
  at most every 30 s (both plain and TLS loops), the server removes the oldest
  rotation that is not needed and passes retention, at most 8 files per pass,
  stopping under budget or when nothing more can be removed. Every removal
  prints path and real bytes and writes its own audit entry (`chat_log_gc`,
  target path, bytes, reason, trigger). Needed refusal logs once per process.
  Two processes take `chat-log.gc.lock` non-blocking so only one prunes and the
  other skips silently. Over-budget still unmet logs a clear warning and keeps
  serving. `/healthz` adds `chat_log_bytes`, `chat_log_rotations`,
  `chat_log_budget_bytes`, `chat_log_budget_ok` and `chat_log_last_gc` (`time`,
  `files`, `bytes`, `stopped`).
- **One shared needed rule.** `examples/chat-server/chatlog.vel` is the single
  source of truth for "is this rotation needed to rebuild every room's last
  200 live messages". The server calls it before removal; TypeScript
  `compiler/src/chat_gc.ts` mirrors it and adds `--max-total-bytes N` for the
  scheduled safety net. `scripts/test_budget.mjs` compiles the Velith module
  into a native probe and checks both implementations and expected answers on
  8 crafted fixtures (no deletes, delete before/after/spanning boundary, many
  rooms, room rename, name change only, zero live records).
- **Tests and numbers.** New `scripts/test_budget.mjs` (`test:budget`, in
  `npm test`, **88 checks**) starts real servers with small `--log-max-bytes`
  and `--log-max-total-bytes`: several rotations, total bytes at or under
  budget, only unneeded rotations removed, needed rotation and active kept, no
  lost or duplicate seq, contiguous new seq, delete across a rotation boundary
  after pruning and restart, exact bytes in log and audit entries, healthz
  fields, needed refusal logged once across more rotations, retention keeping
  recent and needed rotations, and two servers ticking at once where exactly
  one prunes. Measured: server removed **13,884 bytes in 2 rotations** and
  stayed at or under budget; 8 shared-rule fixtures; v0.57 rate still 270
  bytes/message and 8 MiB about 31,000 messages. `test_rotation` remains 35
  checks; retention in `chat-gc` now uses newest record `time`.
- **Docs and tracking.** `docs/deploy.html` adds the server budget, exact
  flag and `/healthz` meanings, systemd timer unit and cron line for
  `velith chat-gc --data <dir> --max-total-bytes N`, and what happens if the
  tick prunes slower than messages arrive; `docs/chat.html`, `docs/auth.html`,
  `docs/ws.html`, spec chapters 22/23/32/33 updated; new spec chapter 34 +
  mirror and index; README/PROGRESS/CHANGELOG/TASKS; DECISIONS D-0107 (server
  budget/retention) and D-0108 (single rule + fixtures); `check_site` guards
  stale "no byte cap enforced by the server" claims; rebuilt
  `docs/built-data.js`; version 0.58.0. Honest limits: best-effort budget, not
  a hard quota; never deletes active file or needed rotations; writes are not
  blocked; at most 8 removals per pass and one tick per 30 s, so disk can stay
  above budget; single-machine locks; no automatic deletion of needed history.

### v0.57.0: Log rotation, replay across rotations, safe chat-gc and page-claim guard

- **False page claims fixed and guarded.** The 2FA setup page, enrolled 2FA
  page, passkeys page and admin page no longer claim there is no email
  verification, no password reset, no account recovery or that pages lack
  current recovery paths. They now state what exists (email verification,
  password reset by email, passkeys, admin 2FA reset) and the real remaining
  limits (no SMS fallback, no appeal flow, no remote audit anchor, audit hash
  chain catches edits but not tail truncation). `scripts/test_claims.mjs`
  (24 checks) renders 14 real server pages (public, account, 2FA setup and
  enrolled, recovery codes, passkeys, sessions, admin, audit, mailq,
  suppression), checks chat-server source, CLI `--help` and all docs/spec
  files for the six banned phrases, and names the page and phrase on failure.
- **Size rotation.** `--log-max-bytes` (default 8 MiB, env
  `VELITH_LOG_MAX_BYTES`) rotates the active log under
  `chat-log.jsonl.lock` before an append would pass the limit: rename to the
  next `chat-log.<n>.jsonl`, append the record to a fresh active file, `seq`
  read from active or newest rotation; no append fails during rotation and two
  processes never rotate together. Start replays active plus newest rotations,
  newest first, until each room has 200 live messages, honoring deletes and
  account deletes across rotation boundaries. Measured: **270 bytes per
  message** with 170-character text; 8 MiB holds about **31,000 such
  messages** before one rotation.
- **`velith chat-gc`.** `--data <dir> [--retain-days N] [--max-bytes N]
  [--dry-run]`; checks each rotation by replaying without it and comparing
  each room's last 200 live messages and room/name lists; removes only
  selected unneeded rotations; prints `would remove`/`removed` and real byte
  counts and a summary; never deletes the active file; prints `refused:` and
  exits non-zero when a selected rotation is needed. Test run: removed
  **9,084 bytes** and refused **23,338 bytes** of needed rotations; gc dry-run
  and real run verified exact byte counts.
- **Tests.** New `scripts/test_rotation.mjs` (`test:rotation`, in `npm test`)
  **35 checks**: two processes, three senders, 24 concurrent messages, five
  rotation files, 24 unique seqs and texts, no corrupt lines, restart replays
  all 24 in seq order across rotations, admin delete of the oldest message
  forces a delete across a rotation boundary and replay removes it after
  restart, gc dry-run/real/refusal byte counts and file checks.
- **Docs and tracking.** `docs/chat.html`, `docs/deploy.html` state measured
  bytes per message, what 8 MiB buys, what rotation does to disk over time,
  and what gc can and cannot reclaim; `docs/auth.html`, `docs/ws.html` limits
  updated; spec chapters 22/23/25 current claims and new chapter 33 + mirror;
  README/CHANGELOG/TASKS/DECISIONS D-0105, D-0106; `check_site` guards the
  banned phrases; rebuilt `docs/built-data.js`; version 0.57.0. Honest limits:
  no time-based expiry, no automatic byte cap on the data directory, gc
  removes whole rotations only and cannot reclaim tombstones or the active
  file, single-machine bus, ordering only by seq, no presence beyond bus
  files, no SMS fallback, no remote audit anchor, no HTTP/2.

### v0.56.0: Multi-process chat, shared log and file bus

- **Append-only chat history.** `<data>/chat-log.jsonl` is the authority; each
  line has `seq`, `room`, `user`, `text`, `time` and `type` (`message`,
  `delete`, `room`, `name`). Appends take `chat-log.jsonl.lock`, read the
  maximum `seq` under the lock, assign `max + 1`, and append one line; two
  processes never interleave or lose a message. Start replays the log to each
  room's last 200 messages ordered by `seq`; delete is a record replayed as a
  removal; corrupt lines are skipped and logged. `chat-state.json` is imported
  once when no log exists, preserving old message ids as `seq`.
- **Cross-process bus.** `<data>/chat-bus/` has one locked `proc-<pid>.json`
  per process (`pid`, `started`, `rooms`) whose held `flock` is the liveness
  signal (dead files pruned) and per-room `room-<hex>.log` newline records
  with `origin`. A 20 ms tick in the existing serve loop tails each room from
  its offset (and resets on first-seq/size change after compaction); own
  origin is skipped; remote messages/deletes update local history and local
  sockets. Caps: 64 process files, 256 room files, 65536 bytes per room file
  (compacted to the newest lines under 32768 bytes plus the new record when
  full). No new threads, no Redis, no dependencies.
- **Health.** New native `std/io::process_id()`; `/healthz` adds `pid`,
  `started_at`, `seq_read`, `bus_enabled`, `bus_lock_healthy` and `bus_lock`.
  A 50 ms probe of `chat-bus/bus.lock` reports `status: degraded` with the
  lock timeout text when another process holds it too long, then recovers.
- **Tests.** New `scripts/test_cluster.mjs` (`test:cluster`, in `npm test`)
  **33 checks** with two real processes: latency max **21 ms**, concurrent
  10+10 burst **20/20** messages in **40 ms** with 20 unique seqs and no
  corrupt lines, SIGKILL pruning/restart, corrupt bus and log line skips,
  65536-byte bus cap (max seen 48120 bytes), health degraded/recovered, login
  on A and socket on B. `test_persist` **43 checks** (`chat-log.jsonl`,
  append-only 205, replay cap 200); `test_security` 271; `test_auth` 205;
  `test_ops` 122.
- **Docs and tracking.** `docs/chat.html`, `docs/deploy.html` (sticky vs
  non-sticky nginx, why no Redis, what still cannot be done), `docs/auth.html`,
  `docs/ws.html`; spec chapters 22/23/24/27/31 notes and new chapter 32 +
  mirror; README/CHANGELOG/TASKS/DECISIONS D-0103, D-0104; version 0.56.0.
  Honest limits: order only by log `seq` (live frames carry no `seq`), no
  distributed presence beyond bus files, no removal of log growth beyond
  rotation (superseded in v0.57 by size rotation and chat-gc; still no time expiry), bus is single-machine only (no
  NFS or shared storage across hosts); remote audit anchor, SMS recovery and
  HTTP/2 remain absent.

### v0.55.0: RSA signing, RSA DKIM/certificates and stale-docs guard

- **RSA signing in std/sig.** `rsa_sign_pkcs1_v1_5` (SHA-256/384/512 digest
  info prefixes) and `rsa_sign_pss` (SHA-256, salt 32, deterministic default
  salt from key and message), wrappers, and `sign_dispatched` RSA schemes use
  the existing Montgomery exponentiation. PEM parsing accepts PKCS#8 and
  PKCS#1 `RSAPRIVATEKEY`, validates `p*q == n` and the RSA round trip, and
  refuses keys under 2048 bits or with a mismatched modulus. RSA key
  generation is not in Velith: use OpenSSL or another tool, or
  `velith cert --key rsa` for a local certificate key.
- **RSA DKIM.** `std/dkim` picks `a=rsa-sha256` when the configured key is
  RSA and keeps `ed25519-sha256` as the default; the pure-Velith verifier
  accepts rsa-sha256 with an SPKI DER `p=`. Deliverability docs say RSA is
  supported, key generation is external and no real provider was tested.
- **RSA certificates and TLS.** `velith cert --key rsa` (alias) or
  `--type rsa` creates a 2048-bit RSA certificate and mode-600 key;
  `std/tls_server` accepts it, checks the key against the leaf SPKI and signs
  RSA-PSS SHA-256 CertificateVerify (0x0804). A real Node TLS 1.3 client
  accepts the cert and gets a 200 over TLS.
- **Stale docs fixed and guarded.** `ops.html`, `email.html`, `auth.html`,
  `signatures.html`, `tls.html`, `crypto.html`, `https-server.html` and spec
  chapters 19/24/25/26/27/28/30 were corrected to current limits. `check_site`
  fails with page and phrase on a short exact forbidden-phrase list (the old
  SMTP-lock and DKIM/suppression/passkey/audit-log absence claims; passkeys
  and audit wording allowed only with the Wasm or truncation context).
- **Tests and numbers.** `scripts/test_rsasign.mjs` 79 checks wired into
  `npm test` and `test:rsasign`; `scripts/test_dkim.mjs` 140 checks;
  `scripts/test_email.mjs` 92 checks; `scripts/test_tls_server.mjs` 77
  checks; `scripts/test_sig.mjs` 321 checks; `check_site` 3060 checks; spec
  chapter 31 + mirror; DECISIONS D-0099..D-0102; `compiler/tests/v055.test.ts`.
  Honest limits: pure-Velith RSA is not side-channel hardened, PSS salt is
  deterministic, RSA key generation is external, no real-provider send was
  tested, audit chain has no remote anchor, no SMS recovery, single-process
  chat (superseded in v0.56: one-host multi-process chat with chapter 32
  limits), no HTTP/2.

### v0.54.0: DKIM signing, verifier, suppression and deliverability

- **DKIM (ed25519-sha256).** Pure-Velith `std/dkim` signs outgoing chat mail
  with `v=1; a=ed25519-sha256; c=relaxed/relaxed`, fixed `h=` list plus
  `content-type` when present, relaxed header/body canonicalization with
  empty-body and trailing-CRLF rules; `velith dkim-key` writes a mode-600
  PKCS#8 Ed25519 key and prints the bare 32-byte `p=` DNS TXT record.
  Signing is off without `--dkim-key`; a missing, unreadable or wrong-type key
  fails closed with a clear error, one failed job and `dkim_sign_failed` audit.
- **Pure-Velith verifier (tests only).** `dkim_verify_message` proves a signed
  round trip and rejects one body byte, one signed header byte, domain,
  selector, From header, wrong key and unsigned messages; cross-checked with
  Node `crypto.verify`.
- **Suppression list.** Locked `<data>/suppression.json` records permanent
  SMTP 5xx and permanent DSNs (never 4xx); future sends skip and queued jobs
  drop with reason `suppressed`; masked logs/audit; admin view/clear at
  `/admin/suppression` (CSRF, audited, unknown id 404).
- **Deliverability docs.** `docs/email.html` has exact DKIM/SPF/DMARC DNS
  records, key/server commands, receiver behaviour and an UNVERIFIED note:
  no send against a real provider or real domain was tested.
- Tests: `scripts/test_dkim.mjs` (124 checks) in `npm test`,
  `scripts/test_email.mjs` (89 checks), `compiler/tests/v054.test.ts`; spec
  chapter 30 + mirror; DECISIONS D-0094..D-0098. Limits at v0.54: no RSA DKIM (superseded in v0.55: RSA DKIM is supported), no
  BIMI, no ARC, no DMARC report parsing, suppression local to one data
  directory, audit chain has no remote anchor.

### v0.53.0: Passkeys, audit hash chain and email-change warning

- **Passkeys (WebAuthn).** Pure-Velith strict CBOR decoder (`std/cbor`) and
  ES256 P-256 verifier (`std/webauthn`) with typed errors; 32-byte single-use
  challenges in the shared token store bound to account and ceremony;
  public-only passkeys in locked atomic `passkeys.json`; account routes
  `/account/passkeys` (list, register-options, register-finish, delete) with
  CSRF, Origin, verified email and recent 15-minute session; passwordless
  `/login/passkey` with typed username or usernameless; a "Use a passkey
  instead" button on the 2FA code step; `/passkey.js` progressive
  enhancement; deleting the last passkey warns clearly. ES256 only,
  attestation `none`, counter rule with synced 0+0 accepted.
- **Tamper-evident audit log.** Each JSONL entry carries `prev` and
  `hash = SHA-256(canonical entry without hash)`; rotation links `.1` to the
  current file; `velith audit-verify [--data <dir>]` reports the first broken
  link or tampered entry with exit 1. Honest limit: local file, tail
  truncation not detectable.
- **Email-change warning.** A change request enqueues a warning mail to the
  old address naming the new address and advising a password reset; no
  tokens or secrets in it.
- Tests: `scripts/test_passkeys.mjs` (157 checks: CBOR vectors, software
  P-256 authenticator, HTTP registration/sign-in/2FA/delete, all negatives,
  email warning, audit verify intact/rotated/tampered/broken/missing);
  `compiler/tests/v053.test.ts`; docs `auth.html`/`ops.html`/`email.html`;
  spec chapter 29 + mirror; DECISIONS D-0089..D-0093.

### v0.52.0: Hardening: verified gate, breach passwords, mail leases, bounces and request origin

- **Verified-email gate.** Unverified accounts can sign in, open `/account`
  settings and post `/verify-email/resend` (CSRF, shared resend limits,
  generic answer, audited `email_verification_resent`); chat HTTP pages render
  a plain "Check your inbox" page with the masked address and resend form and
  the WebSocket handshake returns 403 until verified. Accounts still
  unverified after `--unverified-expire-days` (default 7) are refused login
  with a clear message and audited `unverified_expired`. `std/http` gains
  `ws_gate`/`ws_guard` on both servers; legacy accounts without an email are
  chat-allowed; `--allow-unverified-chat` is an off-by-default test override.
- **Breach-password check.** Signup, password change and reset call
  `breach_check_password`: HIBP Pwned Passwords range API over HTTPS with only
  the first 5 uppercase SHA-1 hex chars leaving the server, suffix compared
  locally, `add-padding: true`, 1500 ms timeout, optional trust PEM and base
  override; offline list of about 56 common passwords; fail open to the
  offline list on API failure; 400 refusal message; password never logged or
  sent.
- **Lock-free mail worker.** Jobs carry `lease_until` and `smtp_code`;
  `mailq_flush` claims one due job under the lock as `inflight`, releases the
  lock for SMTP I/O, then reacquires it to record the result; expired leases
  from a crashed worker are retried. Two-process test with a 1.5 s slow SMTP
  recipient proves another process enqueues and delivers in about 150 ms, and
  a killed worker's job is delivered after lease expiry.
- **Bounce/DSN and admin retry/drop.** Permanent 5xx stores `smtp_code` and a
  short reason; DSN blocks in `--bounce-file` (default `<data>/bounce.log`)
  mark the matching non-failed job failed with `dsn: ...` and the 5xx code and
  empty the inbox. `/admin/mailq` lists failed jobs with CSRF-protected,
  audited Retry and Drop actions (`mail_retry`, `mail_drop`). No outgoing DSN;
  `docs/email.html` carries the DKIM/SPF/DMARC setup note.
- **Origin/Referer and admin roles.** `post_origin_matches` runs inside
  `require_csrf`: present Origin or Referer authority must match the Host or
  the POST gets 403 and no state change; absent both is allowed with a valid
  CSRF token. `/admin` marks configured `--admin` accounts and the viewer's
  own role as fixed; self/configured-admin demotions are refused.
- **Tests and release.** New `scripts/test_hardening.mjs` (72 checks);
  `test_ops` 122, `test_email` 83, `test_2fa` 74, `test_auth` 205,
  `test_security` 271, `test_persist` 42, `test_ws` 51 all pass with the
  test-only `--allow-unverified-chat` flag on legacy suites. Docs updated
  (`ops.html`, `auth.html`, `email.html`), spec chapter 28 + mirror,
  DECISIONS D-0083..D-0088, CHANGELOG, README, TASKS, `compiler/tests/v052.test.ts`,
  version 0.52.0.

### v0.51.0: Operations: shared tokens, mail queue, audit, sessions and admin reset

- **Shared token store.** `ChatState.email_tokens` memory is replaced by
  locked atomic `<data>/tokens.json` storing SHA-256 digests only, pruned on
  load and capped at 512; `token_consume` removes and saves under one lock so
  exactly one process wins; restarts keep links valid until expiry. Two-process
  test covers issue/consume/reuse, restart, concurrent single win and seed
  prune/cap.
- **Mail queue and tick hook.** `http::Server`/`HttpsServer` gain
  `on_tick(interval_ms, handler)` called from the existing poll loop. Signup,
  resend, reset and email-change mail is enqueued in locked atomic
  `<data>/mailq.json`; transient 4xx/connection errors back off 1 m, 5 m, 25 m,
  125 m with capped attempts, permanent 5xx is marked failed and not retried,
  jobs/bytes are capped, retry survives restart, logs never contain bodies or
  tokens, and admin `/admin/mailq` shows counts and masked recipients.
- **Audit log.** Append-only `<data>/audit.jsonl` (locked append, single `.1`
  rotation at `--audit-max-bytes`) records signup, email verified, login
  success/failure reason classes, 2FA enrol/disable/failure, password reset
  requested/completed, password change, session revoked, ban, unban, account
  delete, message delete, admin 2FA reset and role change. No passwords, raw
  tokens, TOTP secrets or message bodies; emails masked. Admin-only escaped
  `/admin/audit` shows the last 100 events and says plainly the log is local
  and not tamper-evident.
- **Sessions and admin.** `sessions.json` adds a UA family label;
  `/account/sessions` lists created, last seen, family and this-session marker
  with CSRF revoke that removes only the account's session and drops pending
  2FA challenges; `/admin/2fa-reset` and `/admin/role` require admin + CSRF,
  revoke or update as appropriate and are audited.
- **Tests and docs.** `scripts/test_ops.mjs` (122 checks) with two chat
  binaries, a local flaky SMTP server and real chat pages; `docs/ops.html`
  rail page with two stack-mobile tables; `docs/auth.html` and
  `docs/email.html` updated; spec chapter 27 + mirror, spec READMEs, DECISIONS
  D-0079..D-0082, README, CHANGELOG, TASKS; version 0.51.0. Honest limits:
  audit log local/editable and not tamper-evident; queue is one file with the
  lock held during SMTP I/O and stores bodies; configured admins stay fixed.

### v0.50.0: Email accounts, std/smtp and encrypted TOTP secrets

- **std/smtp (native only).** `stdlib/smtp.vel` adds a real SMTP submission
  client: implicit TLS (465) and STARTTLS (587) on `std/tls_client` with the
  shipped CA bundle, full certificate and hostname checks, refusing plaintext
  unless `allow_insecure` is set. Greeting, EHLO capability parsing,
  STARTTLS via `tls_client_upgrade`, AUTH PLAIN/LOGIN, MAIL FROM/RCPT TO/DATA/
  QUIT, dot-stuffing, CRLF, multiline replies, timeouts and typed
  `SmtpError { kind, code, transient, message }` (connect/timeout, TLS, auth,
  rejected recipient, protocol, transient 4xx vs permanent 5xx). The message
  builder adds From/To/Subject/Date/Message-ID/MIME-Version/Content-Type
  text/plain charset=utf-8 and refuses `\r`/`\n` in headers. A file transport
  records mail for development and tests. Wasm gives E0401 with a clear
  native-only message. `io::chmod_file` added for mode-600 key files.
- **Email verification, reset and change email.** `users.json` v5 adds
  `email`, `email_verified`, `pending_email`; signup validates and lowercases
  the email, starts unverified, and mails a 24 h single-use token stored only
  as SHA-256 and bound to account+email. GET `/verify-email` renders a
  CSRF-protected confirm page without consuming; POST marks verified and
  consumes. Resend and change email (`POST /account/email`, pending only,
  invalidates old verification, new address must be verified before it takes
  effect) are rate limited. `/forgot` always answers generically (no
  enumeration, shared limits); reset tokens last 60 min, are hashed at rest
  and single use, require signup password rules + Argon2id, revoke every other
  session and rotate the CSRF cookie. Logs show masked addresses only and
  never tokens, passwords or mail bodies.
- **TOTP secrets encrypted at rest.** AES-256-GCM with `enc:v1:` format,
  fresh nonce, account name as AAD, under a separate `<data>/totp.key` (32
  random bytes hex, mode 600, generated on first run, never logged). Plaintext
  secrets migrate on load and users.json is rewritten. Docs cover key backup,
  rotation and the honest key-loss lockout.
- **Tests.** `scripts/test_smtp.mjs` 57 checks with a local Node TLS/STARTTLS
  SMTP server; `scripts/test_email.mjs` 83 checks with real chat server and
  file transport (signup -> verify -> change email -> forgot -> reset ->
  login, CSRF, enumeration, single-use, rate limits, masked logs, key mode);
  `scripts/test_2fa.mjs` extended to 74 checks (AES-256-GCM/AAD/wrong AAD,
  migration after restart); `test_auth` 205, `test_security` 271 (new token
  pages headers, users.json v5), `test_persist` 42, `test_ws` 51;
  `compiler/tests/v050.test.ts`. Real cycle output is captured in
  `examples/chat-server/email-transcript.txt`. Full sweep: TypeScript 349,
  crypto 207, tls 181, sig 321, x509 313, tls_client 252, https 14,
  tls_server 66, serve 127, ws 51, persist 42, auth 205, security 271,
  argon2 32, totp 39, 2fa 74, smtp 57, email 83, lsp 75, http 99;
  `check_site` 2454 across 32 pages + 11 redirect stubs, `check_demos` 1190,
  `fmt:check` 100 files, lint 0 errors (113 warnings), `tsc` clean. Chromium
  390 px checks: all 10 table pages had `scrollWidth === clientWidth` (375);
  email settings table 296 px (48/48 labels), email protected table 311 px
  (15/15), auth table 311 px (21/21); screenshots viewed.
- **Docs and release.** `docs/email.html` in the rail design with settings
  and protected-vs-not tables, `docs/auth.html` updates, spec chapter 26 and
  mirror, spec README rows, DECISIONS D-0076/D-0077/D-0078, README,
  CHANGELOG, TASKS; version 0.50.0. Honest limits: no bounce handling, no
  DKIM/SPF advice beyond a note, no queue or retry daemon, single-process
  in-memory token store, and losing the TOTP key locks out 2FA.

### v0.49.0: Argon2id, TOTP two-factor auth and readable docs tables

- **Docs table squeeze fixed.** `docs/style.css`: `.table-wrap table` keeps
  `min-width: 520px` inside the scroller; under 620 px `table.stack-mobile`
  becomes one labelled card per row (`data-label` via `td::before`, thead
  hidden, `min-width: 0`). `docs/auth.html`'s protected-vs-not table stacks as
  cards on a phone (long CSP value readable), wider screens keep the table.
  `scripts/check_site.mjs` now fails if a table loses the readable minimum,
  if stack-mobile CSS or any `data-label` is missing, or if a stack-mobile
  table has no thead. Every docs page with a table was checked at 390 px with
  `scrollWidth === clientWidth`; the auth table screenshot was viewed.
- **Argon2id v1.3 (RFC 9106).** Native `vel_crypto_argon2_native` in the C
  runtime with Blake2b, H' and Argon2d/i/id; `crypto::argon2_native` and
  `stdlib/argon2.vel` PHC encode/parse/verify. RFC 9106 section 5 vectors for
  id (`0d640df5…`), i (`c814d9d1…`) and d (`512b391b…`) match, plus reference
  argon2-cffi 25.1.0 known answers for `password`/`somesalt` (m=65536 t=3 p=1
  `9e8789c8…`, t=2 `09316115…`, m=32768 p=4 id, p=1 i/d, 16-byte tag).
  Default: m=65536 KiB (64 MiB), t=3, p=1, 16-byte salt, 32-byte tag,
  `$argon2id$v=19$m=65536,t=3,p=1$<salt>$<hash>`. Measured about **140–190
  ms/hash** (136 ms avg of 3 warm hashes; 176–185 ms cold single runs) and
  **66,816 KiB peak RSS** per hash. A stolen `users.json` costs an attacker
  64 MiB and roughly 5–7 guesses/second per CPU core, memory-hard against GPU
  farms but still no help for weak/reused passwords. PBKDF2 records verify and
  rehash to Argon2id on next login; dummy record is Argon2id. Wasm gives E0401.
- **TOTP two-factor auth (RFC 6238).** `std/crypto` gained SHA-1 and
  HMAC-SHA1 (FIPS 180-1 and RFC 2202 vectors) alongside SHA-256.
  `stdlib/totp.vel`: base32, HOTP/TOTP SHA-1/SHA-256, RFC 6238 8-digit vectors,
  30 s / 6 digits, +/-1 skew, per-account `totp_last_step` replay gate,
  otpauth URI, recovery helpers. `stdlib/qr.vel`: pure-Velith byte-mode QR, ECC
  M, versions 1–9 (180 bytes), penalty mask pick, SVG; mask-0 41×41 matrix
  matches Python `qrcode` fixture; jsQR decoded matrix and SVG to the same
  otpauth URI during development. Chat: `/account/2fa` enrol (secret + QR
  `/account/2fa/qr.svg` + confirm), 10 single-use recovery codes shown once
  and stored only as salted SHA-256 hashes, `/account/2fa/disable` needs
  password + current TOTP or unused recovery code, `/login/2fa` two-step login
  with 5-minute pending guest session and separate HttpOnly `velith_2fa`
  cookie, wrong codes count toward shared 5-failures/15-min lockout and
  20/60 s IP limit, 429 + Retry-After and cleared pending cookie on lock, clear
  logs with no secrets/codes/passwords, `users.json` v4. Honest limits: no
  email verification, no password reset yet, recovery codes are the only way
  back in, phone/email story still missing; TOTP secret stored in users.json.
- **Tests:** new `test:argon2` 32 checks, `test:totp` 39 checks, `test:2fa` 60
  checks; `test:auth` 205, `test:persist` 42, `test:security` 252; docs auth
  updated, spec chapter 25 + mirror, spec READMEs, DECISIONS D-0073/0074/0075,
  CHANGELOG, README, TASKS, version 0.49.0, `compiler/tests/v049.test.ts`.
- **Full sweep:** TypeScript suite 348 tests pass; crypto 207, tls 181, sig
  321, x509 313, tls_client 252, https live 14, tls_server 66, serve 127, ws 51,
  persist 42, auth 205, security 252, argon2 32, totp 39, 2fa 60, lsp 75, http
  99 assertions; check_site 2391 checks, check_demos 1190 assertions,
  fmt:check 99 files, lint 0 errors (105 warnings), tsc clean. Chromium at
  390 px: all 9 docs pages with tables had `scrollWidth === clientWidth`; auth
  stack-mobile cards measured 287 px wide, screenshot viewed.

- v0.48.0: safe for the public internet. `std/http` servers gained a server-level `extra_headers` map (`add_header`) applied to every plain/HTTPS response, plus `route("*","*",...)` wildcard fallback. Chat server: exact CSP `default-src 'none'; style-src 'self'; script-src 'self'; img-src 'self' data:; form-action 'self'; base-uri 'none'; frame-ancestors 'none'`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: no-referrer`, `X-Frame-Options: DENY`, minimal `Permissions-Policy` on every response including `/app.css`, `/app.js`, `/favicon.ico`, health, 403/404/429 and 301; external `/app.css`/`/app.js` replace all inline script/style/style attributes; HSTS `max-age=300` only over direct TLS or trusted loopback `X-Forwarded-Proto: https`; opt-in `--https-redirect` 301 keeps host/path/query; nothing enforced by default. Shared durable rate limits in `<data>/ratelimit.json` (v1 buckets) under `io::lock_file` with atomic writes, expired-bucket pruning and 512-entry cap (oldest `last_seen` evicted): general 300/60 s per IP, signup 8/60 s per IP, login attempts 20/60 s per IP, login lockout 5/15 min -> 15 min (shared across two processes, kept across restart), per-user WebSocket messages 10/10 s with `status:429 code:rate_limited retry_after` JSON error, log line, open socket, no broadcast/save. Roles/moderation: repeatable `--admin` and `--admin-file` (JSON array/object/newline), `users.json` v3 role/banned/last_seen + banned_sessions, admin-only `/admin` (non-admin 403) showing accounts and recent messages, no appeal flow / no audit trail yet, escaped values; ban revokes sessions, blocks login 403 and old/new WS with error/close 1008; unban restores login while old cookies stay dead; delete removes one message from live history and `chat-state.json` v2 (ids; legacy migration). Tests: new `scripts/test_security.mjs` 252 checks (headers plain+HTTPS, CSP HTML, HSTS/redirect, shared limits 2 processes + restart, prune 1100 -> 512 in 65,573 bytes, moderation, WS limit 10 then 429 no drop); `test_auth` 203, `test_ws` 51, `test_persist` 42, `test_http` 99; real Chromium load of chat/signup/login/admin had zero CSP violations, signup/login worked, `/admin` 390 px scrollWidth==clientWidth. Docs: `docs/auth.html` protected-vs-not table and sections, `docs/chat.html`, `docs/deploy.html`, spec chapter 24 + mirror, spec 23 notes, README/CHANGELOG/TASKS/DECISIONS D-0072, `compiler/tests/v048.test.ts`; version 0.48.0. Full sweep 2026-12-22 all green: TS 347, crypto 207, tls 181, sig 321, x509 313, tls_client 252, https 14, tls_server 66, serve 127, ws 51, persist 42, auth 203, security 252, lsp 75, http 99 assertions, site 2367, demos 1190, fmt 96 files, lint 0 errors, tsc clean. Honest remaining limits: email verification, password reset, 2FA and Argon2id still missing; HSTS short and opt-in redirect; rate limits per data directory not distributed; moderation has no appeal flow/audit trail; chat history single-process; CI workflow push still blocked by token scope.
- v0.45.0: run it for real. `std/http` + `std/ws` WebSocket writes are non-blocking: each peer has an outbound queue (plain frame bytes, TLS ciphertext from new `ts::tls_server_encrypt` with record sequence advanced at queue time), `ws_flush` flushes only sockets reported writable by new `net::poll_write` (`vel_net_poll_write_list`, `POLLOUT`), tracks partial writes with `out_offset`, runs after each decoded message, and drops closing peers with empty queues (300 ms stalled-close cap). Queue caps are configurable with `ws_queue_cap(frames, bytes)` (default 64 frames / 256 KiB); overflow still discards queued data and closes `1008 send queue full`. `ws_origin_allowed(allowlist)` / `ws::origin_allowed` adds Origin checking before the 101: absent Origin allowed, same Host host name and matching localhost allowed, allowlist exact origin/host/`*`, other origins HTTP `403 origin not allowed`; tests cover allowed, refused, absent, `Origin: null`, loopback mismatch, and a real Chromium browser check got `101`/close `1000` same-host and `403` before `101` (browser `error`, close `1006`) when the server was presented under another host name. `examples/chat-server/main.vel` persists rooms, names and last 200 messages per room to `<data>/chat-state.json` (`--data <dir>` or `VELITH_CHAT_DATA`, default `.velith-chat`) with atomic `.tmp` + new `io::rename_file`, loads on start and serves `/healthz` JSON (`status`, `connections`, `rooms`, `messages`, `persisted`) on plain and HTTPS; `docs/chat.html` states history survives restart and where it is stored. New `scripts/test_persist.mjs` (`npm run test:persist`, in `npm test`) passes 26 checks with a real `SIGKILL` restart (loaded in 2 ms, kill-to-verified 197 ms, restored 5 rooms and 203 messages, 200 bulk cap, no `.tmp`); `scripts/test_ws.mjs` passes 48 checks including the slow-client test (three clients, one paused, 23 x 128 KiB fills, healthy broadcast 23 ms / 23 ms, slow close 1008). New deploy files `deploy/nginx/velith-chat.conf`, `deploy/systemd/velith-chat.service`, `deploy/Dockerfile`; new `examples/chat-server/transcript.txt` (2026-12-22, Linux 7.0.0-38-generic x86_64) with real `cert self-signed`, build, HTTPS server, curl healthz 200 JSON and wss client close 1000; nginx/systemd/Docker rows marked UNVERIFIED with captured `command not found` (tools absent, non-root). New rail page `docs/deploy.html` linked from rail and serve/https/https-server/ws/chat; `docs/ws.html` updated (queue, 1008, Origin, persistence, healthz, 48 checks); new spec chapter 22 + mirror; `compiler/tests/v045.test.ts`; README/CHANGELOG/TASKS/DECISIONS D-0069; version 0.45.0. Limits: nginx/Docker/systemd unverified here, Origin is not auth, one process owns one state file, self-signed certs local only, CI push blocked by token workflow scope, Windows/macOS not run, badssl alert-40 caveat remains.
- v0.47.0: safer accounts, CSRF, escaping, lifecycle and shared sessions. `std/auth` adds per-session `csrf` (256-bit base64url from `random_bytes`), constant-time `verify_csrf_token`, `create_guest_session`, `lookup_session_index`, `session_csrf` and `rotate_session`; `std/http` adds `escape_html` (`& < > " '` only) and `csrf_field`. `std/io` adds native `lock_file(path, timeout_ms)` / `unlock_file(fd)` using `flock(LOCK_EX|LOCK_NB)` polling every 10 ms with clear timeout errors and kernel release on death. Chat server: every rendered form has a hidden CSRF field; `/signup`, `/login`, `/logout`, `/account/password`, `/account/logout-all`, `/account/delete` require it (missing/repeated/wrong/cross-session -> 403, `chat: csrf rejected on <route>: ...`, no state change; login rotates token); all rendered names/rooms/messages escaped; usernames 3–20 chars `a-z 0-9 _ -`; signup same generic 200 page for free/taken and no auto-login; `/account` change password (proves current, rehashes, revokes other sessions, rotates current token), log out everywhere, delete account (proves password; removes account, sessions, memberships and its messages from history, stated in UI). Sessions moved to atomic `<data>/sessions.json` under `sessions.json.lock` (users.json v2 accounts+memberships under `users.json.lock`), legacy sessions migrate, two processes on one data dir agree (tested: A-created session accepted by B, logout on B seen by A, 6 concurrent logins -> 7 sessions, both healthz 25/25), restart keeps logins, lock held -> fail closed (guest + log, 403 POST, 503 session create, healthz sessions -1) and recovers. `test_auth` 203 checks, `test_persist` 42, `test_ws` 51 (flaky origin log wait fixed), `test_http` 99 assertions. Docs: `docs/auth.html` rewrite, chat page note, deploy guide, spec 23 rewrite + 22, mirrors, README/CHANGELOG/TASKS/DECISIONS D-0071, `compiler/tests/v047.test.ts`; version 0.47.0.
- v0.46.0: accounts, so people can use an app. `std/http` adds Cookie parsing (`parse_cookie_header`, `request.cookies`/`request.cookie`) and a `Set-Cookie` builder (`http::cookie`, `with_http_only/secure/same_site/path/domain/max_age`, validation, `with_cookie` appending multiple lines split by the serializer), plus urlencoded form parsing (`parse_form`, `request.form(cap)`, `Form.first/values/count/has`, default cap 16384, strict percent decoding, `+` as space, UTF-8 checks, NUL rejection, repeated keys, clear 400 + logged reason) and status texts 301/302/303/401/409/429. New `stdlib/auth.vel` (`std/auth`): PBKDF2-HMAC-SHA256 passwords with 16-byte salt from `crypto::random_bytes`, stored as `pbkdf2-sha256$<iterations>$<salt hex>$<hash hex>` (default 210000; native C fast path `crypto::pbkdf2_hmac_sha256_native` in the runtime, RFC vectors 120fb6cf/ae4d0c95/348c89db match; pure Velith PBKDF2 remains for Wasm), unknown algorithm/format/iteration/salt/hash rejected, constant-time verify, `VerifyResult.needs_rehash` + rehash-on-login; 256-bit tokens (43 base64url chars) stored only as SHA-256 `session_id`, session store with written 24 h sliding idle and 7-day absolute lifetimes, 1000-entry cap and cleanup, destroy one/all; per-IP + per-username limiter (5 failures / 15 min -> 15 min lockout, `Retry-After`) with expiry and reset rules. New native `net::peer_addr` fills `Request.remote_addr`; chat `client_ip` trusts first `X-Forwarded-For` only from loopback; nginx config overwrites `X-Forwarded-For $remote_addr` and sends `X-Forwarded-Proto $scheme` so the session cookie gets `Secure` behind TLS termination. `examples/chat-server/main.vel` is now an account-backed app: `/signup`, `/login`, `/logout` pages and POST handlers from the same binary, `Set-Cookie: velith_session=...; Path=/; Max-Age=604800; HttpOnly; SameSite=Lax` (+`Secure` on HTTPS/trusted proxy), atomic `<data>/users.json` with users/sessions/memberships beside `chat-state.json`, HTML-escaped account names, guest read-only WebSockets (anonymous quick-try with chosen names dropped; `{"type":"name"}` refused), per-room membership, session revalidated on every WS message so logout/expiry revokes posting, dummy PBKDF2 verify for unknown users, lockout 429 with `Retry-After: 900`, `/healthz` adds `accounts`/`sessions`, restart keeps accounts/sessions/history. New `scripts/test_auth.mjs` (`npm run test:auth`, in `npm test`): 107 checks — std/auth probe (vectors, wrong password 133 ms default hash, tampered hash, changed iterations, unknown formats, rehash, timing 30/30 ms short vs long, 43-char token / 64-hex id, 200/200 token guesses rejected, sliding 20/43/67 h, absolute 160 h/7 d, per-IP and per-user lock, 1 ms before/at 15 min, reset rules), Wasm E0401, full HTTP + raw WS cookie flow, malformed form 400+log, logout revocation, restart after SIGKILL restored 2 accounts and 4 sessions (load 2 ms, kill-to-verified 72 ms), HTTP lockout statuses 401,401,401,401,429 + Retry-After 900 and correct password refused, seeded 1000-iteration rehash-on-login 133 ms. `test_http` 99 assertions with cookie/form probes; slow-client parallel burst threshold raised 1000 -> 2000 ms after a 1040 ms flake; `test_ws` 51 checks (25/26 ms healthy, close 1008); `test_persist` 39 checks (load 3 ms, kill-to-verified 218 ms, 1 account/1 session/5 rooms/202 messages). Real Chromium browser through the preview proxy signed up as browseruser, got the HttpOnly cookie (`document.cookie === ""`), saw server-rendered `Signed in as browseruser`, and posted through the WebSocket handshake carrying the cookie. New rail page `docs/auth.html` (protected vs NOT: no CSRF beyond SameSite=Lax, no email verification/password reset/recovery/2FA/HTTPS enforcement beyond flag, no multi-process sessions, in-memory per-process limiter; beginner checklist) linked from the rail and deploy/ws/https-server/chat; `docs/chat.html` and `demos/chat.vel` now describe the Wasm page as a read-only guest and point to the server UI for accounts; new screenshot `docs/assets/chat-accounts.png`; spec chapter 23 + updated 22 + mirrors; README/CHANGELOG/TASKS/DECISIONS D-0070; `compiler/tests/v046.test.ts`; version 0.46.0. Limits: see `docs/auth.html`, no multi-process store, no reset/2FA, rate limit resets on restart, CI workflow still untracked, nginx/systemd/Docker unverified here.
- v0.44.0: WebSockets in the language, both sides, with a live two-tab chat. New `stdlib/ws.vel` (`std/ws`) implements RFC 6455 handshake and frames in Velith: SHA-1/base64 accept, version 13 only, `Upgrade`/`Connection` checks, one `Sec-WebSocket-Protocol`, FIN/RSV/opcode, 7/16/64-bit lengths, masking rules, text/binary/continuation reassembly with a 1 MiB default cap, control frames <= 125 bytes and never fragmented, ping/pong, close code + reason, strict UTF-8 including fragmented text, masked client/unmasked server writers, and fail-closed close codes `1002`/`1007`/`1009`/`1000`. `std/http` adds `http::websocket(req)`, `http::websocket_with_protocol`, `server.ws` / `server.ws_protocol` on plain and HTTPS keep-alive servers: the 101 is written on the same socket, the HTTP parser stops reading it, the log reports 101 with id and tls, event handlers (`recv`, `is_closed`, `id`, `send_text`, `send_binary`, `ping`, `close`, `send_to`, `broadcast_text`, `close_peer`) serve a `WsHub` with a 64-frame / 256 KiB outbox cap, 2 s keep-alive pings, 5 s idle timeout (`1001`) and the existing 64-connection cap; new `net::try_write_bytes` for plain nonblocking flushes and `ts::tls_server_send` for HTTPS. `ws::connect(url, headers)` / `connect_with_trust` is a synchronous `ws://`/`wss://` client through `std/tls_client` with full certificate checks and no bypass; Wasm wss fails E0401 naming the native-only call. Browser Wasm APIs `web::ws_open`, `ws_send_text`, `ws_send_binary`, `ws_close`, `ws_ready_state` work with live closures and a loader-owned JS socket; playground gains a `ws` preset that says it needs a local server. `examples/chat-server/main.vel` is one binary serving the UI and `/ws` with rooms, names, last-200 memory history, join/leave/rename notices, ping, queue cap and optional TLS; `demos/chat.vel` builds `docs/chat.html` with room list, name entry, message list, status, reconnect, keyboard send, custom scrollbar and an honest cannot-connect state with the two local commands; two-tab browser check captured in `docs/assets/chat-two-tabs.png`. `scripts/test_ws.mjs` (`npm run test:ws`, in `npm test`) passes 31 checks with real `velith run examples/chat-server/main.vel` processes, Node 24 WebSocket, raw frames, generated-cert wss and idle timeout. New `docs/ws.html` rail page, `compiler/tests/v044.test.ts`, README/CHANGELOG/TASKS/DECISIONS D-0068/spec chapter 21 + 06/07/13/14/15 mirrors; version 0.44.0. Limits: no permessage-deflate/extensions, no HTTP/2 or HTTP/3, no SSE, no origin checking, single-threaded poll loop with the shared 64 cap, no clustering, no auth/persistence, memory-only history, one subprotocol only, self-signed certs local only. Honest gaps: CI push blocked by token workflow scope, Windows/macOS builds not run, badssl.com alert-40 caveat remains.
- v0.43.0: keep-alive, `velith serve` and light-theme code-block fix. The live site bug where `.code-block` rendered as a black rectangle in light theme is fixed in `docs/style.css` with a more specific block code colour (`#E9E6DE` on `#0A0A0D`), mobile spacing was tightened and `scripts/check_site.mjs` now resolves the static CSS cascade for every `.code-block` page and requires contrast >= 4.5 (2129 checks). `stdlib/http.vel` plain and HTTPS servers now keep connections alive by default for sequential requests (no pipelining), send `connection: keep-alive`, honor client `Connection: close`, frame with `Content-Length` or chunked when a handler sets it, close idle connections after 5 s, keep the 64-connection cap, close open connections cleanly on SIGINT/SIGTERM (`std/net::interrupted()` + C runtime signal handling) and fail closed on malformed requests with a JSON 400 and clear log line; `server_once`/`https_server_once` keep the one-request path (`examples/server` stays on it). New `velith serve [dir]` in `compiler/src/serve.ts` (native only; `--wasm` E0401) serves static files with `--port`, `--host`, `--tls`, `--cert`, `--key`, `--index`, `--no-index`, `--gzip`, `--log`, `--quiet` and `--cors`, auto-generates/reuses `.velith/cert.pem` via the `velith cert` generator and prints the leaf SHA-256 plus the exact `--cacert` command, refuses traversal before reading (raw `..`, `%2e%2e`, encoded slash, NUL, backslash, escaping symlink), never lists directories, sends correct MIME types, ETag/Last-Modified/304/HEAD/206/416/404 page/405/CORS, gzips only compressible non-range responses when accepted with Vary and logs the saving, and logs method/path/status/bytes/duration/tls without query values or headers. `scripts/test_serve.mjs` (`npm run test:serve`, in `npm test`) starts real processes and checks 127 items (including keep-alive reuse on one socket, generated TLS cert, HTTPS keep-alive, traversal attempts, gzip on/off, idle timeout and SIGINT close). `examples/serve-site/` is a real site with a 2026-12-22 `transcript.txt` and real browser screenshot `docs/assets/serve-local-https.png`; new `docs/serve.html` rail page links from rails, `https-server.html`, `https.html`, `server.html` and `index.html`. README/CHANGELOG/TASKS/DECISIONS D-0067/spec chapter 20 + chapters 06/07/13/14 updated and mirrored; `compiler/tests/v043.test.ts`; version 0.43.0.
- v0.42.0: HTTPS server and signing. `std/sig` adds Ed25519 signing (RFC 8032), deterministic ECDSA P-256 signing (RFC 6979, SHA-256), PEM/DER private-key parsing (Ed25519 PKCS#8, EC P-256 PKCS#8/SEC1), `private_key_to_pkcs8_pem`, `private_key_matches_public`, and clear errors for unknown curves/lengths/encrypted/RSA keys; RSA PKCS#1 v1.5 SHA-256 signing is not implemented and RSA keys are refused. `stdlib/tls_server.vel` (native only, pure Velith over blocking `std/net`) implements strict TLS 1.3 server: ClientHello validation (version, random, session-id echo, offered suites, SNI, supported_groups, key_share, signature_algorithms, ALPN), X25519 and P-256 key shares plus HelloRetryRequest, `TLS_AES_128_GCM_SHA256` only, signable offered schemes (0x0403 ECDSA P-256 / 0x0807 Ed25519), EncryptedExtensions/Certificate/CertificateVerify/Finished, client-Finished verification, app data both ways, `close_notify`, KeyUpdate send/receive, ALPN `http/1.1` only when offered, and fail-closed bad MAC/reorder/duplicate/plaintext-after-ServerHello (compat CCS allowed)/oversize/renegotiation checks; credentials loading validates key/cert SPKI match before handshake. `compiler/src/cert.ts` + `velith cert` / `velith cert self-signed`: localhost PEM cert/key, SANs localhost/127.0.0.1/::1 + repeatable `--host`, P-256 or Ed25519 (`--type`), 30 days (`--days`), random serial, CA:false, keyUsage digitalSignature, EKU serverAuth, no overwrite without `--force`, prints paths/SANs/leaf SHA-256 fingerprint, key mode 0600; wildcard and invalid hosts refused. `stdlib/http.vel` adds `HttpsServer`, `https_server(host, port, cert_path, key_path)` + `.route`/`.serve`, `https_serve`, `https_serve_on` with plain HTTP parser/response reuse, cap 64, 5 s timeout, clear startup cert/key/mismatch errors, `close_notify`, Wasm E0401 naming native-only call. `scripts/test_tls_server.mjs` (`npm run test:httpsserver`, in `npm test`, native only, offline-safe, skip when Node TLS unavailable) passes 66 checks against real Node `tls.connect` clients and real Velith TLS servers: P-256 and Ed25519 certs, SNI/ALPN probes, 200 over TLS, KeyUpdate with rotated keys, 131072-byte response, 40000-byte POST echo, raw HRR, forced failures (untrusted cert, wrong hostname, expired cert, key/cert mismatch, tampered Finished, unsupported ALPN, renegotiation injection, bad cert/key files), plain HTTP unchanged and Wasm E0401. `scripts/test_sig.mjs` now 321 checks (RFC 8032 and RFC 6979 vectors, roundtrips, PKCS#8/SEC1, negatives). `examples/https-server/` has `main.vel`, generated cert/key and real `transcript.txt` (2026-12-22): `velith cert self-signed`, server start, `curl -v --cacert cert.pem https://localhost:8443/` showing TLSv1.3/TLS_AES_128_GCM_SHA256/X25519/ALPN http/1.1, subject CN=localhost, leaf SHA-256 fingerprint, 200 and body, Node `tls.connect` second request to `/health`, and curl exit 60 refusal with a different CA. `docs/https-server.html` rail page linked from docs rails, https.html, tls.html and index.html; https/tls/crypto/README/CHANGELOG/TASKS/DECISIONS D-0066/spec 06/07/13/14 + new chapter 15 updated and mirrored; `compiler/tests/v042.test.ts`; version 0.42.0.
- v0.41.0: real HTTPS in `std/http`, TLS gaps and live public tests. `stdlib/http.vel` adds native-only `https://` GET/POST over `std/tls_client`/`std/net`: URL split, Host with non-default port, headers/body, redirects with method rules and limit, chunked/Content-Length/close response decode, caps (64 KiB headers, 1 MiB request body, 4 MiB default response, up to 8 MiB option), timeout, clear `https:` `Err`s, empty trust-store and HTTP-downgrade refusal, SPKI/cert SHA-256 pinning, and extended `ClientResponse` (`final_url`, `redirects`, `cipher_suite`, `group`, cert subject/issuer/hashes, `chain_length`, bytes, `elapsed_ms`). Trust store: `stdlib/ca-bundle.pem` with 113 real certs from `https://curl.se/ca/cacert.pem` (Mozilla data `Thu Dec 3 04:12:02 2026 GMT`, fetched 2026-12-22), generator `scripts/update_ca_bundle.mjs`, no hardcoded roots, replaceable file or `VELITH_CA_BUNDLE`, default lookup in `stdlib/`, `../stdlib/`, `../../stdlib/` and installed share path. TLS gaps: X25519 + P-256 key_share with secp256r1 HelloRetryRequest via `std/sig::p256_ecdh`, server KeyUpdate processing/rotation and response, `tls_client_key_update` send API, automatic rekey (default 2^20 records, hard cap before AES-GCM 2^24.5), `std/tls::update_traffic_secret`/`record_state_rotate`; `std/x509` P-384 ECDSA SHA-384/512 certificate verification, SPKI DER and chain retry for trailing cross-signed certs. `scripts/test_tls_client.mjs` 252 checks (P-256 HRR, unsupported HRR group, HRR already offered, KeyUpdate, auto rekey, hashes/chain). Live `scripts/test_https.mjs` (`npm run test:https`, in `npm test`, native only, skip flags/env) prints URL/Suite-Group/Cert subject/Chain/Result/Bytes/Time and tests example.com, api.github.com JSON, chunked server, redirect chain, explicit bundle, pin success/mismatch, empty trust, downgrade refusal and five badssl.com refusals (honest TLS 1.3 alert-40 caveat; local TLS 1.3 negatives cover certificate cases). CLI `examples/https-get/main.vel` with real transcript `examples/https-get/transcript.txt`; `docs/https.html` rail page linked from rail/tls/index; tls/crypto/README/CHANGELOG/TASKS/DECISIONS D-0065/spec 06/07/13/14 updated and mirrored; `compiler/tests/v041.test.ts`; version 0.41.0.
- v0.40.0: real TLS 1.3 client. `stdlib/tls_client.vel` (`std::tls_client`, native only) adds the TLS 1.3 client state machine over blocking `std/net`: `tls_client_options`/`tls_client_connect`, `tls_client_send`, `tls_client_send_text`, `tls_client_read`/`tls_client_receive`, `tls_client_read_to_close`, `tls_client_close`, `tls_client_peer_closed`, `tls_client_records_sent`/`received`, `tls_client_scheme_name`; only TLS 1.3 (0x0304), `TLS_AES_128_GCM_SHA256`, X25519 key_share, SNI for DNS names, ALPN `http/1.1` and schemes 0x0403/0x0807/0x0804/0x0401; strict ServerHello/EncryptedExtensions/Certificate/CertificateVerify/Finished handling; mandatory `std/x509` trust-store chain and hostname/IP checks at caller time + skew with leaf-key checks; `std/sig::verify_dispatched` over `server_certificate_verify_input`; server Finished MAC, client Finished, application data and `close_notify`; fail-closed downgrade/order/transcript/MAC/plaintext/alert/truncation/length/size checks; X25519 HRR supported (other groups clear Err), NewSessionTicket validated/ignored, KeyUpdate refused clear Err. `std/net` adds byte-safe `read_bytes`/`write_all_bytes`; Wasm E0401 says TLS networking and `std/net` need the native target. `scripts/test_tls_client.mjs` (`npm run test:tlsclient`, in `npm test`, native only, Wasm-only skip) checks 152 assertions against real Node `tls.createServer` TLS 1.3 servers with fresh OpenSSL RSA-PSS, ECDSA P-256 and Ed25519 certificates, IPv4 SAN, DER trust store and required failures including empty trust, wrong hostname, expired, TLS 1.2-only, close mid-handshake, plaintext alert, relay-tampered Certificate record and unsupported HRR group; real transcript `examples/tls-client/transcript.txt`; `docs/tls.html#client` captured session/failure list/honest status, index/crypto/signatures/README/CHANGELOG/TASKS/DECISIONS D-0064/spec 06/07/13/14 updated and mirrored; `compiler/tests/v040.test.ts`; version 0.40.0.
- v0.39.0: X.509 certificates and phone-width table fix. `stdlib/x509.vel`
  (`std::x509`, pure Velith on C and Wasm) adds a strict DER reader
  (definite-length TLV only, rejecting indefinite/non-minimal lengths and tags,
  leading-zero lengths, overruns, trailing bytes and nesting beyond 16), X.509
  parsing (version, serial, inner/outer algorithm OIDs, raw issuer/subject DER,
  strict UTCTime/GeneralizedTime, SPKI RSA/EC P-256/Ed25519, basicConstraints,
  keyUsage, EKU serverAuth, SAN dNSName/iPAddress, SKI/AKI), certificate
  signature verification through `std/sig` (RSA PKCS#1 SHA-256/384/512 on
  2048+ bits, ECDSA P-256 SHA-256, Ed25519, outer == inner), RFC 6125
  hostname/IP matching (ASCII only, IDNA non-ASCII rejected, A-labels raw,
  left-most whole-label wildcard only, no partial/multi/`*.*` wildcards, no CN
  fallback), caller-time validity with explicit skew, chain verification
  (issuer/subject DER match, CA issuers, leaf not CA, pathLen, signature each
  link, AKI/SKI preference, max 8, trust store only source of trust) and
  PEM/DER trust-store loading with no hardcoded roots. `std/crypto` adds
  SHA-384; `std/sig` adds RSA PKCS#1 SHA-384/512. `testdata/x509/` commits a
  small OpenSSL PKI plus real DER roots (ISRG Root X1, GTS Root R1, DigiCert
  Global Root G2); `scripts/test_x509.mjs` (`npm run test:x509`, also in
  `npm test`) checks 313 assertions on native and Wasm including all required
  negatives. `docs/tls.html#x509` shows a parsed chain, SANs, validity,
  signature results, real roots and the still-missing list (CRL/OCSP,
  P-384/P-521, name constraints, handshake wiring). Phone-width fix:
  `.table-wrap` now scrolls like `.money-table-wrap` with custom scrollbar and
  focus ring, `docs/signatures.html` tables are labelled regions, the
  design-system durations table is wrapped, and `scripts/check_site.mjs`
  requires every static `<table>` in a scrolling wrapper and flags fixed
  widths over 390 px; a real 390 px browser check gave clientWidth 375 ==
  scrollWidth 375 on signatures, tls, crypto and money pages. Still open:
  handshake state machine over `std/net` (next turn), no real network/TLS
  connection yet, CRL/OCSP, P-384/P-521, name constraints, KeyUpdate/usage
  limits, P-256 key_share wiring, macOS/Windows/clang/iOS/GPU builds
  unverified, CI workflow push blocked by token scope.
- v0.38.0: Public-key signature verification. `stdlib/sig.vel` (`std::sig`,
  pure Velith on C and Wasm) adds Ed25519 verification (RFC 8032 tests 1, 2, 3,
  1024-byte message and negative vectors), ECDSA P-256 over SHA-256 (RFC 6979
  and NIST CAVP, strict DER and raw r||s, negative tests), RSA-PSS SHA-256
  salt 32 and RSA PKCS#1 v1.5 SHA-256 (2048/3072-bit keys, negative tests,
  reject modulus below 2048), P-256 scalar multiply/public derivation/ECDH
  (RFC 5903) and point validation, strict TLS SignatureScheme dispatch and
  `verify_dispatched`. `std/crypto.vel` adds SHA-512 and HMAC-SHA512.
  `stdlib/tls.vel` adds `certificate_verify_input`,
  `server_certificate_verify_input` and `client_certificate_verify_input`
  (64 spaces + label + 0x00 + 32-byte transcript hash). Certificate and
  CertificateVerify stay opaque. `scripts/test_sig.mjs` (`npm run test:sig`,
  also in `npm test`) checks 249 assertions on native and Wasm, including the
  RFC 8448 section 3 CertificateVerify against the public key extracted from
  the RFC certificate bytes (scheme 0x0804; test-only min_bits 1024 because
  the RFC key is 1024-bit; default rejects below 2048). Measured single-run
  timings: Ed25519 69/155 ms, ECDSA 57/117, ECDH 44/87, RSA-PSS 2048 18/38,
  RSA-PSS 3072 39/77, PKCS#1 2048 18/36 (native/Wasm). `docs/signatures.html`
  adds the plain-language signature explanation, worked accepted/tampered
  examples, TLS code points, timing table and honest status; linked from the
  rail, `tls.html` and `crypto.html`, whose still-needed lists now say
  certificate parsing, trust store, handshake wiring and P-256 key_share
  wiring remain. `compiler/tests/v038.test.ts` added; README, CHANGELOG,
  TASKS, DECISIONS D-0062 and spec 06/07/13/14 updated and mirrored. Still
  open: no certificate parsing or trust store, no handshake wiring, no real
  TLS connection, macOS/Windows/clang/iOS/GPU builds unverified, CI workflow
  push blocked by token scope.
- v0.37.0: TLS 1.3 handshake layer and last phone-width fix. `stdlib/tls.vel`
  adds a pure-Velith handshake layer on `std/crypto` with no network:
  TLSCiphertext record write/read (inner type and padding, nonce XOR sequence,
  fail-closed per-direction sequence numbers, alerts and `close_notify`, typed
  AEAD failure without partial plaintext), the SHA-256 key schedule with exact
  `tls13 ` labels, handshake message and extension codecs, transcript hash and
  HelloRetryRequest `message_hash`. `scripts/test_tls.mjs` (`npm run test:tls`,
  also in `npm test`) checks 181 assertions against RFC 8448 simple 1-RTT and
  HelloRetryRequest traces, including byte-for-byte encrypted records and
  Finished for both sides, plus negative record tests. `docs/tls.html` has the
  decoded trace, a CSS state machine and an honest status (no certificate
  parsing, no signature verification, no trust store, no P-256 ECDH, no PSK
  handshake, no KeyUpdate state/AEAD usage limits, no sockets, no `https://` in
  `std/http`). `.tool-head .label` wraps below 620 px and
  `scripts/check_site.mjs` guards nowrap label/meta rules and long labels.
  `compiler/tests/v037.test.ts` added; README, CHANGELOG, TASKS, DECISIONS
  D-0061 and spec 06/07/13/14 updated and mirrored.
- v0.36.0: TLS 1.3 primitives and phone-width wrap. `stdlib/crypto.vel` adds
  pure Velith X25519 (`x25519_public`, `x25519_shared`, RFC 7748, low-order
  point rejection), AES-128-GCM and AES-256-GCM (`aes_gcm_encrypt`,
  `aes_gcm_decrypt`, `aes128_gcm_*`, `aes256_gcm_*`, 12-byte nonce, 16-byte
  tag, AAD, bad tag rejected), HKDF-SHA256 (`hkdf_extract`, `hkdf_expand`,
  `hkdf_sha256`, RFC 5869) and PBKDF2-HMAC-SHA256
  (`pbkdf2_hmac_sha256`, RFC 7914). `scripts/test_crypto.mjs` now checks 207
  assertions on native and Wasm with hard-coded published vectors: FIPS
  180-4, RFC 4231, RFC 4648, RFC 7748 X25519 section 5.2/6.1 and low-order
  rejection, NIST SP 800-38D AES-128-GCM TC1-4 and AES-256-GCM TC13-16 with
  authentication failures, RFC 5869 cases 1-3 and RFC 7914 PBKDF2, plus exact
  error messages. The crypto demo, example and transcript replace hand-rolled
  1000 SHA-256 rounds with PBKDF2-HMAC-SHA256 (2000 iterations,
  `velith-pbkdf2-sha256$2000$salt$hash`; old `velith-sha256$1000$...` is
  legacy). `docs/crypto.html` has the new API list, vector tables, honest
  PBKDF2 wording and an in-place vs still-needed TLS section (record layer,
  handshake messages, certificate parsing, signature verification; no TLS
  claimed). Phone width: `docs/style.css` wrap rules, `crypto-output` classes
  in `docs/crypto.html`, and `scripts/check_site.mjs` checks for wrap CSS,
  output classes and long unbreakable strings outside code/pre/table;
  `compiler/tests/v036.test.ts` adds 2 tests (327 total). README, TASKS,
  PROGRESS, CHANGELOG, DECISIONS D-0060 and spec 06/07/13/14 updated and
  mirrored. Still open: no TLS client, macOS/Windows/clang/iOS/GPU builds
  unverified, CI workflow push blocked by token scope.
- v0.35.0: Cryptography foundation. `stdlib/crypto.vel` implements SHA-256
  (`sha256`, `sha256_hex`, `sha256_bytes_hex`), HMAC-SHA256 (`hmac_sha256`,
  `hmac_sha256_hex`), `constant_time_eq`, standard base64
  (`base64_encode`, `base64_decode` with padded/unpadded input and clear
  errors), hex (`hex_encode`, `hex_decode`) and `bytes_from_string` in pure
  Velith on C and Wasm. Bytes are `List<Int>` values 0..255 because `String`
  is UTF-8 text and there is no raw byte-string type. `compiler/src/crypto.ts`
  and `compiler/src/c_runtime.ts` add native-only `random_bytes(n)` from
  `/dev/urandom` (limit 1 MiB) while Wasm compiles `import std::crypto` and
  refuses only a real call with E0401. `scripts/test_crypto.mjs`
  (`npm run test:crypto`, also in `npm test`) proves the code against
  published FIPS 180-4 SHA-256 vectors (empty, `"abc"`, 448-bit, 896-bit),
  RFC 4231 HMAC-SHA256 cases 1, 2, 3, 4, 6 and 7, RFC 4648 base64/hex vectors
  (including unpadded decode), exact error messages, `constant_time_eq`,
  native `random_bytes` and demo values: 111 assertions on native and Wasm.
  `demos/crypto.vel` and `docs/crypto.html` show a real live Wasm password
  hashing demo (salt + 1000 SHA-256 rounds, stored record, verify) and API
  request signer (HMAC over method + path + body), plainly labelled hashing
  and signing, not encryption, and not Argon2. `examples/crypto/main.vel`
  records a native run with OS salt in `examples/crypto/transcript.txt`.
  `docs/crypto.html` has the real test-vector tables, limits and a short
  TLS 1.3 client plan; linked from the index rail and `docs/built-data.js`.
  `compiler/tests/v035.test.ts` adds 2 tests (325 total); README, TASKS,
  PROGRESS, CHANGELOG, DECISIONS D-0059 and spec 06/07/13/14 updated and
  mirrored.
- v0.34.0: Poll loop and rail chips. `std/net::poll(fds, timeout_ms) ->
  Result<List<Int>, String>` is a native-only compiler builtin over POSIX
  `poll` that returns readable descriptors in input order (`POLLIN`,
  `POLLHUP`, `POLLERR`); a timeout returns `Ok([])`, an invalid socket returns
  `Err("net::poll: invalid socket")`, and Wasm still compiles `import std::net`
  while rejecting a real call with E0401. `stdlib/http.vel`'s `srv.serve()`
  now uses one single-threaded poll loop over the listener and all open
  clients, accepts while older clients are still sending, buffers partial
  requests per client, caps open connections at 64 with a JSON 503
  (`{"error":"server busy: too many open connections"}`), and closes idle
  clients after a 5 s read timeout, while keeping one `connection: close`
  request per connection. `scripts/test_http.mjs` adds a slow client sending
  request pieces, 20 parallel `GET /health` requests that all return 200 JSON
  in about 10 ms, the slow client's completed 200 JSON response, and a 64-idle
  / 65th-503 cap check; transcript is 32 requests, 97 assertions, 0 failed.
  `docs/server.html` has the new transcript, poll API and limits (single-threaded
  poll loop, bounded connections, slowloris can hold a slot until the read
  timeout, no TLS, no async syntax, no WebSockets). Phone rail chips now share
  `.rail button, .rail .rail-btn` with `white-space: nowrap` and mobile
  `flex: 0 0 auto`; `scripts/check_site.mjs` fails if a chip can wrap or shrink.
  `v034.test.ts` adds 2 tests (323 total, LSP 75 assertions). README, TASKS,
  PROGRESS, CHANGELOG, DECISIONS D-0058 and spec 06/07/13/14 updated and
  mirrored.
- v0.33.0: Networking. `compiler/src/net.ts` defines the low-level TCP
  built-ins (`connect`, `connect_timeout`, `listen`, `accept`, `read`,
  `write`, `write_all`, `set_timeout`, `close`) injected into `std::net`,
  lowered to POSIX socket helpers in `compiler/src/c_runtime.ts` with `poll`
  and `SO_RCVTIMEO`/`SO_SNDTIMEO` timeouts, `Result` errors and fd cleanup on
  error paths. `stdlib/net.vel` adds `SocketAddr`, `socket_addr`, `parse_addr`
  and `text()`. Wasm still compiles `import std::net` and refuses socket calls
  with E0401. `stdlib/http.vel` is a pure Velith HTTP/1.1 server and client on
  `std/net` and `std/json`: request line/header/body parsing, method/path
  routing with JSON 404/405, response and JSON helpers, a blocking server with
  `connection: close` and one request per connection, and client `get` with
  headers and timeout plus `get_json`. `examples/server/` is an in-memory todo
  JSON API (`GET /health`, `GET /todos`, `POST /todos`) run with
  `velith run examples/server`; `scripts/test_http.mjs` (`npm run test:http`)
  builds it, starts it on a free port, makes 10 real `fetch` requests with 28
  assertions and records `examples/server/transcript.txt`. `docs/server.html`
  shows the transcript, source, run commands and the GitHub Pages walkthrough
  callout, linked from the index rail and `scripts/built_data.mjs`. Limits are
  stated in the page and spec: no TLS, no async, one request per connection,
  no HTTP/1.1 chunked bodies, no WebSockets. `v033.test.ts` adds 3 tests (321
  total), `scripts/test_lsp.mjs` 74 assertions. README, TASKS, PROGRESS,
  CHANGELOG, DECISIONS D-0057 and spec 06/07/13/14 updated and mirrored.
- v0.32.0: Everyday app basics. `stdlib/time.vel` adds epoch clocks and
  elapsed helpers over hidden built-ins on C and Wasm, pure UTC date helpers
  (`days_from_date`, `date_from_days`, `weekday`, `iso_date`,
  `split_duration`, `pad_left`, `pad2`) and native-only `sleep_ms` (Wasm
  rejects a call with E0401 while an import still compiles). `compiler/src/math.ts`
  is the shared metadata table for built-in `std/math` (17 functions and `PI`/`E`),
  mapped to C `<math.h>` and Wasm host imports with identical results.
  `stdlib/format.vel` rounds decimal text from `from_float` for fixed decimals,
  separators, percent and half-up rounding (`0.1 + 0.2` -> `0.30`, `2.675` ->
  `2.68`). `demos/money.vel` is a loan and savings calculator with a result
  panel, month-by-month table, UTC clock line, keyboard entry, validation and
  saved inputs; `docs/money.html` ships its real Wasm build with rail and
  gallery links. The playground has the twelfth preset `numbers`, the LSP
  lists math/time/format members and constants, and `docs/style.css` wraps
  `.tool-head` so the editors label and path do not crowd at 390 px.
  `v032.test.ts` adds 6 tests (318 total), `scripts/test_lsp.mjs` 70
  assertions, `scripts/check_demos.mjs` 1060 assertions. README, TASKS,
  PROGRESS, CHANGELOG, DECISIONS D-0056 and spec 06/07/10/13 updated.
- v0.31.0: Editor intelligence and version-label fixes. `compiler/src/analysis.ts`
  builds per-document compiler facts (parse, module graph, checker, stdlib
  metadata) and the server adds `textDocument/completion`, `hover` and
  `definition` with LSP kinds, signatures, doc comments and cross-file
  locations; open buffers override imported files via `ModuleLoadOptions.overrides`.
  `editors/vscode/extension.js` spawns `velith lsp` with no dependencies,
  handles start/stop/restart, diagnostics, providers and a single
  missing-binary message. `scripts/test_lsp.mjs` now 65 assertions on a real
  two-file project; `v031.test.ts` 4 tests; 312 tests total. `built-data.js`
  carries the package version, `built.html` renders it, all kickers align and
  `check_site.mjs` checks them. Docs, README, spec 07/10 and D-0055 updated.
- v0.30.0: Editors and language server. `editors/vscode` (no build step, no
  dependencies) contributes the `velith` language id, `.vel`, a TextMate
  grammar (keywords, types, struct/enum/impl names, function and method
  names, strings with escapes and interpolation, numbers, comments, `#[test]`
  attributes, `-> => ? ::`), language configuration and snippets (`fn`,
  `struct`, `enum`, `match`, `for`, `if let`, `test`; `if let` inserts the
  real `match` form). `velith lsp` in `compiler/src/lsp.ts` speaks JSON-RPC
  2.0 over stdio: `initialize`, `shutdown`, `exit`, `didOpen`/`didChange`/
  `didClose` publish real compiler diagnostics (code, message, line, column,
  help), `textDocument/formatting` returns one full-document `TextEdit`,
  unknown requests get `-32601`, bad JSON gets `-32700`, and partial files do
  not stop the server. `scripts/test_lsp.mjs` (`npm run test:lsp`) spawns the
  server and passes 29 assertions; `v030.test.ts` adds 4 tests (308 total).
  `docs/editors.html` linked from every site header and the made page. Phone
  rails get a right-edge fade, thin visible scrollbar and nowrap chips in
  `style.css` and the design-system inline copy; `check_site.mjs` checks
  every rail page. README, TASKS, PROGRESS, CHANGELOG, DECISIONS D-0054,
  spec 07/10 (mirrored), version 0.30.0 and site version notes updated.
  Made page rebuilt for the Editors link.
- v0.29.0: Built with Velith gallery and made page. `docs/built.html` lists
  22 real entries (made page, Sheets, tasks, budget, weather, wordfreq, JSON,
  todo CLI, packages report CLI, Learn examples, playground presets and 11
  demos) on the one-screen rail layout. `scripts/build_built.mjs` regenerates
  `docs/built-data.js` from real source bytes/lines and measured compiled
  sizes (Wasm artifacts, fresh native builds for todo/report, fresh Wasm
  builds for Learn/playground sources). `scripts/check_site.mjs` recomputes
  the data, checks freshness, required entries, live targets and a reason on
  entries without a live link; headers on every full page link the gallery
  next to Learn and Start. `docs/made.html` has only a mount point and loader
  script; `demos/made.vel` builds header, rail, panels, proof list and footer
  with the web DOM module and handles toggle, add, reset and rail clicks.
  Build_demos builds `docs/demos/made.wasm`. `v029.test.ts` adds 3 tests (304
  total). README, TASKS, PROGRESS, CHANGELOG, DECISIONS D-0053, spec 07/10
  (mirrored), version 0.29.0 and site version notes updated. Live URLs and
  release assets are checked after deploy.
- v0.28.0: generic function values, shared mutable closures, Option/Result
  methods and real demo proof. Generic functions resolve as values through
  explicit `::<...>` type arguments or the expected function type at
  assignment/call sites, instantiate to monomorphized closures on C and
  Wasm, and unresolved cases keep E0326 with the exact arguments to add and
  a fixed example. Mutable `var` captures are boxed into one-slot heap list
  cells shared by the outer scope and all closures, using the existing
  reference-counting/cycle-collection machinery; read-only captures stay by
  value and `let`/parameter writes remain E0318. Option/Result add
  `unwrap_or`, `map`, `map_err`, `and_then`, `ok_or`, `is_some`, `is_none`,
  `is_ok`, `is_err`, usable with `?`. The budget demo renders through
  `for_each_indexed::<Expense>` and a `visit` closure mutating captured
  `total`, `count` and `shown`. `v028.test.ts` adds 9 tests (301 total).
  README, TASKS, PROGRESS, CHANGELOG, DECISIONS D-0052, spec 03/12/16
  (mirrored), `docs/errors.html`, version 0.28.0 and the playground bundle
  updated. Live URLs and release assets are checked after deploy.
- v0.27.0: Windows installer, no-compiler run path and spec pages.
  `scripts/install.ps1` mirrors `install.sh` for Windows: Node.js 24+ check,
  `velith-v<version>.zip` download (or `VELITH_ARCHIVE`), install under
  `$HOME\.velith\share\velith-<version>`, a `$HOME\.velith\bin\velith.cmd`
  shim for cmd.exe and PowerShell, version check, no-compiler warning and
  current-user PATH line. PowerShell was not available here, so it is
  labelled UNVERIFIED-WINDOWS and NOT TESTED in docs and release notes; no
  Windows transcript is claimed. `velith run --wasm` uses the existing Wasm
  back end and prints the same output as native for the `cli` and `lib`
  templates, passes arguments after `--`, and needs only Node.js. Plain
  `velith run` catches E0402 when no C compiler is found, prints a clear note
  and falls back to Wasm; `--no-wasm-fallback` disables the fallback and
  shows the normal compiler error. Wasm now supports `io::args()` through an
  `io_args` host import (Node passes program args; browser loader returns an
  empty list); other `std/io` calls still fail with E0401 and help text
  naming `io::args` as the Wasm-supported case. `docs/start.html` keeps the
  fixed one-screen rail and design system with six steps: Linux/macOS
  install, Windows installer (UNVERIFIED-WINDOWS / NOT TESTED), no-compiler
  Wasm run, make a project, run it, browser. Spec pages: Pages source is
  `main` + `/docs`, so the real live root is `/velith/spec/` where Jekyll
  renders `.html` and serves `.md`; the old `/velith/docs/spec/` 404 was a
  path-prefix error. Every chapter is mirrored under `docs/docs/spec/` so
  both URL forms resolve. `v027.test.ts` adds 5 tests (292 total). README,
  TASKS, PROGRESS, CHANGELOG, DECISIONS D-0051, spec 07/14, spec index,
  `docs/packages.html` and the playground compiler bundle updated. Live
  URLs and release assets are checked after deploy.
- v0.26.0: beginner path and starter projects. `velith new <name>
  [--template cli|web|lib]` creates a folder with `velith.toml`, a formatted
  `src/main.vel` (or `src/lib.vel` for `lib`) and a README; the web template
  adds `index.html` and copies the `velith.js` loader, and the page loads
  `dist/<name>.wasm` and shows program output. Every template builds and runs
  immediately and prints the exact next commands. Non-empty folders and
  existing files are refused with E0407. `velith new --list` shows the three
  templates with one line each. `scripts/install.sh` installs the v0.26.0
  release archive into `~/.velith/share/velith-0.26.0` with a
  `~/.velith/bin/velith` wrapper on Linux and macOS and prints the PATH line.
  `docs/start.html` is a fixed one-screen five-step page in the site design
  system with copyable install/new/run/browser commands and manual Windows
  steps marked untested. Start is linked next to Learn in site headers and
  from README line one. `v026.test.ts` adds 5 tests (287 total), covering
  `--list`, each template's files, run/build/test path, formatter cleanliness,
  web loader copy and refusal on non-empty folders. README, TASKS, PROGRESS,
  CHANGELOG, DECISIONS D-0050, spec chapters 07/14 and the packages page
  header updated; version 0.26.0. Live site and release checked from outside.
- v0.25.0: package manager completion. `velith remove [--dev] <name>` removes
  a manifest line, resolves the rest, writes `velith.lock`, removes cached
  files for packages nothing else needs, and refuses with E0408 naming the
  requester when another lock package still needs the dependency. Manifest
  parsing adds `[dev-dependencies]`; `velith add --dev`/`remove --dev` edit
  it; dev packages install for the root project but are never resolved for a
  package that depends on it. Lockfile format version 2 marks dev-only
  packages with `dev = true`; version 1 lockfiles validate with the old hash
  and migrate to version 2 when read by install/add/remove/update or project
  build/run/check. `velith login` reads a token from stdin and writes
  `<VELITH_HOME>/config/credentials` with mode 600 (never in the project);
  `velith logout` removes it; publish refuses without a token, never prints
  or logs it, runs `velith test` in the package folder first, stops on
  failure, and `--skip-tests` prints a warning line. Semver accepts
  `1.2.0-rc.1`, orders pre-releases before `1.2.0`, and selects them only
  when a range names a matching pre-release or `add`/`update` gets `--pre`.
  `v025.test.ts` adds 7 tests (semver ordering/gating, CLI pre-release
  selection, remove success/refusal/cache deletion, dev dependencies ignored
  for dependants and removal, login/logout/token security, publish tests and
  `--skip-tests`, lockfile v1 migration), 282 tests total. README, TASKS,
  PROGRESS, CHANGELOG, DECISIONS D-0049, spec chapters 08/14 and
  `docs/packages.html` updated; version 0.25.0. Live site and release checked
  from outside: `https://opencodepers.github.io/velith/`,
  `packages.html`, and the GitHub release assets.
- v0.24.0: Wasm runtime performance fixes measured with real counters.
  `scripts/profile-wasm.mjs` builds the three slow tasks with profiling
  globals (alloc count/bytes, GC runs/time, string-copy bytes, Map
  probe/hash/find counters) and prints before/after numbers. Fixed the Wasm
  `map_hash` String offset bug (was hashing length-header bytes, causing
  same-length-key collision cascades: 3,844,948,564 probes -> 4,420,430);
  replaced whole-free-list best-fit with 512 size-class bins in low memory
  (O(1) small-block reuse, size-checked large bin); changed the GC trigger
  from 1,024 allocations to bytes since last GC with the next budget set to
  2x marked-live heap bytes (min 64 KiB); and made driver host string reads
  use views instead of copying the whole string on every `slice`/`char_at`.
  Profile (profiled Wasm, one timed `main()`): wordfreq 18,410 -> 251 ms
  (allocs 6,000,146 both; bytes 186,343,648 both; GC runs 5,859 -> 718; GC
  time 265.7 -> 37.3 ms; string copies 14,187,193 both); stringjoin
  105,166 -> 305 ms (allocs 1,200,062; bytes 57,826,720; GC 1,171 -> 17;
  GC time 2,155.5 -> 20.8 ms; copies 13,133,432 both); jsonparse
  30,401 -> 257 ms (allocs 868,568; bytes 28,111,336; GC 846 -> 34; GC time
  575.7 -> 14.1 ms; copies 443,331 both). Benchmarks (native median of 3,
  Wasm one timed `main()`): Wasm wordfreq 18,201.04 -> 246.76 ms (0.72x
  native), stringjoin 106,214.27 -> 303.68 ms (3.78x native), jsonparse
  31,420.44 -> 262.42 ms (3.78x native); all three target tasks are within
  10x of native. Native moved by noise (wordfreq 334.27 -> 341.70 ms,
  stringjoin 76.88 -> 80.32 ms, jsonparse 70.09 -> 69.43 ms). `docs/json.html`
  output now wraps and scrolls vertically (`docs/style.css`); v0.23.0 ->
  v0.24.0 table with Wasm on `docs/benchmarks.html`; `v024.test.ts` adds 3
  tests (Map same-length keys, flat mixed-size/GC/string-view loop, all three
  benchmark checksums in Wasm), 275 tests total. README/TASKS/PROGRESS/
  CHANGELOG/DECISIONS D-0048/spec 04/07/17 updated; demos, Learn and
  playground rebuilt; version 0.24.0. Live site and release checked from
  outside: `https://opencodepers.github.io/velith/`, `benchmarks.html`,
  `benchmarks-data.js`, `json.html`, `playground-compiler.js`, `velith.js`,
  `wordfreq.html`, and the GitHub release assets.
- v0.23.0: `std::json::parse_text` pure text on C and Wasm; native-only
  `stdlib/json_file.vel` (`read_text`, `parse_file`) and `parse` text alias;
  Wasm GC struct/enum literal evaluation-order fix; 1 MB JSON round trip on C
  and Wasm; Map `get_or_insert`/`update` on C and Wasm plus direct named
  closure calls; loop bounds-check elimination pass with OOB trap tests;
  browser JSON demo `docs/json.html`; Wasm benchmark runner and v0.22.0 ->
  v0.23.0 table with Wasm numbers; `v023.test.ts` (5 tests).
- v0.22.0: stable O(n log n) merge sort for `sort` and `sort_by` on C and
  Wasm (`vel_list_sorted`, inline C/WasM merge, stable JS merge in the Wasm
  host); `std::text::Builder` in `stdlib/text.vel` (`push`, `push_char`,
  `push_int`, `push_float`, `to_string`, `length`) and `byte_at` built-in;
  byte-level `std::json` parse/serialize with Builder preserving API and
  errors; Builder used by `tensor::shape_text`, JSON, wordfreq, train and the
  Sheets engine; 1 MB generated JSON round-trip test; before/after table on
  `docs/benchmarks.html`; `v022.test.ts` (4 tests).
- v0.21.1: visual fixes for Learn (styled code header and Copy button, footer
  grid with insets, one-line desktop meta and singular `1 line`, corrected
  step 1 copy, fitted code/output cards); base design-system button/input
  rules and classes on every built control; `scripts/check_site.mjs` static
  sweep over all 25 HTML files (14 pages, 11 redirect stubs). Sweep fixes:
  header links hide below 980px, brand cannot collapse, index header uses the
  same six primary links, and `.code-block` scrolls long guide lines inside
  the block.
- v0.21.0: guided Learn tutorial (`docs/learn.html`, `docs/learn.js`,
  `docs/learn-data.js`, 13 `examples/learn/*.vel`, `scripts/build_learn.mjs`),
  playground `?source=` loading, honest one-machine benchmarks
  (`docs/benchmarks.html`, `scripts/bench.mjs`, `benchmarks/` matching
  Velith/C/Node programs plus `runner.c`; every output verified equal;
  Wasm kept separate) and Sheets polish: engine style flags and number
  formats, `rewrite_formula`, `fill_rect`, `paste_tsv_from`, `#REF!` literals,
  app formatting toolbar, fill handle, resizable headers with
  `velith-sheets-layout-v1`, copy/paste relative rewriting; `web` pointer
  APIs `event_x`, `event_y`, `capture`, `element_at`; 15 engine tests,
  `v021.test.ts` (3 tests) and extended demo checks.

- v0.20.0: flagship **Velith Sheets** spreadsheet app. Pure Velith engine in
  `demos/sheets_engine.vel`: recursive-descent formula parser and evaluator
  over a Map-backed store, cell and `$A$1` refs, ranges, arithmetic
  precedence/parentheses, `&`, comparisons, SUM/AVERAGE/MIN/MAX/COUNT/IF/
  ROUND/ABS/CONCAT/LEN/UPPER/LOWER, propagating `#DIV/0!`/`#REF!`/`#NAME?`/
  `#VALUE!` and `#CIRC!`, reverse dependency graph with dependants-only
  recalc on edits and full recalc on load/import/undo, CSV import/export,
  TSV range copy/paste, serialization and per-cell/snapshot undo/redo.
  `demos/sheets.vel` (83,640 bytes Wasm) builds the 80 x 26 frozen-header
  grid with arrow/Tab/Enter/Shift range/Home/End/PageUp/PageDown/Ctrl+Home/
  Ctrl+End navigation, formula bar, toolbar, CSV panel, clipboard and
  download actions and localStorage under `velith-sheets-v1`.
  `docs/sheets.html` is the flagship page in the site design system (tokens,
  Instrument Serif / Inter / IBM Plex Mono, ember accent, `velith-theme`,
  custom scrollbars, viewport fit with internal grid scroll, phone rules)
  linked from the index rail, index panel and playground; intro states
  what it does not do (formatting, charts, multiple sheets, fill handle,
  relative-reference rewriting, column resizing). Language/compiler changes:
  `web` adds `event_key`, `event_shift`, `event_ctrl`, `event_alt`,
  `prevent_default`, `focus`, `select`, `copy_text`, `download` and
  `paste_text`; `__vel_call_closure1s` exports for `paste_text` without
  `fetch`; multiple `_` enum payload placeholders; native `-lm`; Wasm struct
  clone keeps `Map`/`Set` fields. Tests: `demos/sheets_test.vel` 12 `#[test]`
  functions pass on native C and Wasm; `compiler/tests/v020.test.ts` adds 4
  tests; full suite 260 tests pass; `check_demos.mjs` 889 assertions (Sheets
  engine helpers, app DOM/keyboard/edit/error/copy/paste/CSV/undo/redo/
  storage flows and page tokens); fmt/typecheck/lint/repo lint pass.
  Playground bundle 340,997 bytes with eleventh preset **Sheets formula
  engine** (two-file project using the real engine). Measured in Node's Wasm
  VM: filling 2,000 cells (25 x 80, 1,200 formulas) and one full recalc takes
  219–259 ms; setup plus 20 dependants-only edits takes 577 ms, about 15 ms
  per incremental edit including undo record and serialization. Docs/spec 02/
  03/04/07/10, README, CHANGELOG, TASKS, DECISIONS D-0043 updated. CI remains
  BLOCKED; macOS/Windows/clang/iOS UNVERIFIED; GPU BLOCKED.
- v0.16.8: language limits closed on C and Wasm. Tuples `(T1, T2)` / `(a, b)`
  with `.0`/`.1`, signatures, printing, deep equality, and tuple patterns in
  `let`/`var`/`for` with nesting and `_` (E0329/E0301 errors). Deep `==`/`!=`
  and `hash` on lists, maps (order-independent), sets and tuples. Struct
  `Map`/`Set` keys with required `hash() -> Int` and `eq(other) -> Bool`
  methods; E0328 names the missing method. Anonymous
  `fn (x: Int) -> T { ... }` expressions with captures, bound method refs,
  built-in values and arbitrary callee calls. Wasm trial-deletion cycle
  collector: kind ids, traced/freed payloads and closure captures, safe points
  at function entry and loop headers every 1024 allocations; a 12,000-cycle
  Wasm loop stays at one memory page and a reachable cycle survives. The
  **Map and Set** playground preset uses a struct key, tuples and an anonymous
  function; `docs/language-v019.html` shows runnable examples; `v019.test.ts`
  adds 10 tests (suite 256 tests, demo checks 783 assertions, bundle 294,393
  bytes). Docs/spec 02/03/04/12/17/18, README, CHANGELOG, TASKS, DECISIONS
  D-0042 updated.
- Release v0.16.8 is published with notes, commands, checks and limits:
  https://github.com/opencodepers/velith/releases/tag/v0.16.8
  Assets: `velith-v0.16.8.tar.gz` (sha256 173cdfbd74700dc42a2cbb746c8499191aff94e89e36ed56ed58233330ebf8c6),
  `velith-v0.16.8.zip` (sha256 cb2c82423752f3733379094a591251acdb69d72d4460f73ed2d00b24450ef08a)
  and `SHA256SUMS.txt` (173 bytes). PR #40 merged as `51a106e`; tag `v0.16.8`
  is on `51a106e`; Pages build status `built` for `51a106e`.
  Live checks from outside: all 22 shipped HTML pages returned 200, including
  new `language-v019.html` (10,202 bytes); `style.css` (25,131), `velith.js`
  (46,243), `playground.js` (16,877) and `playground-compiler.js` (294,393
  bytes, byte-identical to local and containing the `WordKey` preset) returned
  200; `demos/wordfreq.wasm` (9,909 bytes) returned 200 with
  `application/wasm` and was byte-identical; `registry/index.json` returned
  200; all three release assets returned 200 and were byte-identical to local
  archives; tag `v0.16.8` points at `51a106e`.
- v0.18.0: Phase 6 packages. `velith.lock` (exact version, source, content
  checksum, dependencies, `lock_hash`) enforced by build/run/check with
  clear E0408 manifest/lock mismatch errors; `velith update` re-resolves.
  Manifest supports path, git (`tag`/`rev`/`branch`, locked to a commit) and
  registry semver ranges (`^`, `~`, comparisons, `*`, `||`), optional
  description/license/files/authors; package names with `-` import with `_`.
  Semver resolver picks the highest matching version, handles transitive
  deps, names conflicting requesters and detects cycles. Cache under
  `~/.velith/cache` (`VELITH_HOME` override), never inside the project; git
  mirrors/checkouts and verified registry extraction; `velith install`
  restores from the lockfile and is idempotent. Commands: `add`, `install`,
  `update`, `publish`, `search`, `info`. Publish validates name/version/
  license/deps, rejects a taken version, packs source files only (never
  build output) into deterministic `.tar.gz`; git-backed test registry
  `registry/index.json` format 1 + `registry/packages/*.tar.gz`; local
  publish writes files, official remote publish commits through GitHub API
  with `GITHUB_TOKEN` (token never stored). Two real packages:
  `velith-text` 1.0.0 (slugify, words, title_case, truncate) and
  `velith-stats` 1.1.0 (total, mean, median, percentile);
  `examples/packages/report` depends on both via committed lock;
  `examples/packages/transcript.txt` captured from a real publish/add/
  delete-cache/install/build/run session. `docs/packages.html` live index
  page in the design system, linked from the site rail; demo build copies
  `registry/` to `docs/registry/`. Spec chapter 08 updated, D-0041,
  README/TASKS/CHANGELOG/PROGRESS updated. `v018.test.ts` (10 tests) covers
  semver, archive rules, publish validation and version-taken, registry
  resolution/add/install clean-cache/build/run, transitive deps and
  conflicts, cycles, git tag/rev/branch, lockfile mismatch/hash/path
  mismatch and archive checksum failure; suite is 246 tests and demo checks
  are 783 assertions; playground bundle rebuilt at 258,450 bytes. Registry
  is a git-backed index, not a hosted service;
  `remove`/`login`/`dev-dependencies`/foreign sources are not built yet.
- Release v0.18.0 is published with notes, commands, checks and limits:
  https://github.com/opencodepers/velith/releases/tag/v0.18.0
  Assets: `velith-v0.18.0.tar.gz` (sha256 e301114e5c309105c2ee0f771cdace036daa299be0b71fb02e3de3f5a642a5a6),
  `velith-v0.18.0.zip` (sha256 7f38456377c4f13eeacf166f6dc7100f6718520428b425a4b89e9cd047ad6c1f)
  and `SHA256SUMS.txt`. PR #38 merged as `521067c`; tag `v0.18.0` is on
  `521067c`. Pages build status `built` for `521067c`.
  Live checks from outside: all 21 shipped HTML pages returned 200, including
  new `packages.html` (12,738 bytes) and updated `index.html` (34,760);
  `style.css` (25,131), `velith.js` (46,243), `playground.js` (16,556) and
  `playground-compiler.js` (258,450 bytes, byte-identical to local) returned
  200; `registry/index.json` (864 bytes), `registry/packages/velith-text-1.0.0.tar.gz`
  (1,020 bytes) and `registry/packages/velith-stats-1.1.0.tar.gz` (867 bytes)
  returned 200; `spec/08-package-manager.md` (14,492), `spec/18-native-memory.md`,
  `spec/17-collections.md`, `spec/04-memory.md` and `spec/README.md` returned
  200; all 26 `demos/*.wasm` files returned 200 with `application/wasm` and
  were byte-identical to local, and all `demos/*.vel` returned 200. Latest
  release is `v0.18.0` on `521067c`; all three release assets returned 200 and
  were byte-identical to local archives; tag `v0.18.0` points at `521067c`.
  External CLI check from `/tmp` outside the repo using the official raw
  registry: `velith search text` and `velith info velith-text` showed
  `velith-text 1.0.0`; `velith update` wrote source
  `registry+https://github.com/opencodepers/velith`; after deleting cache,
  `velith install` fetched 1 package; `velith build` and `velith run` printed
  `live-registry-check` and `Hello Velith`; publishing the same version from
  outside the repo failed with E0408 "version 1.0.0 of package `velith-text`
  is already published". Local checks before release: 246 tests pass (236
  existing + 10 new v0.18 tests), 783 demo assertions, typecheck, fmt check
  (49 files), lint (25 known warnings) and repository lint pass; demo build
  and playground build were rerun (bundle 258,450 bytes).
- v0.17.0: native memory fixed with C reference counting for every heap
  type (strings, lists, maps/sets, closures and captured environments, enum
  payloads, structs holding heap values) via `Vel_Obj` headers and per-type
  clone/drop/trace ops; trial-deletion cycle collector at block exits (when
  the allocation threshold passes), function returns/loop bodies and full
  program exit; counting-allocator leak harness (`compiler/tests/leak_harness.ts`)
  in normal `npm test` over strings, lists, maps, sets, closures, structs,
  enums, list/map/closure cycles, reachable and garbage-to-live cycles, JSON
  parse/serialize, the real todo CLI, C/Wasm parity, and a 1,000,000-iteration
  create/drop stress case (measured peak 432 bytes, final 0 live bytes /
  0 live allocations over 8,000,000 total allocations); `v017.test.ts` (7
  tests) brings the suite to 236 tests; 745 demo assertions; spec chapter 18,
  updated chapter 04/02, D-0040, README, TASKS and CHANGELOG. Wasm reference
  cycles remain a known limit.
- Release v0.17.0 is published with notes, commands, checks and limits:
  https://github.com/opencodepers/velith/releases/tag/v0.17.0
  Assets: `velith-v0.17.0.tar.gz` (sha256 81ef639bd0cc810baccb58318f82b246bf85591c92db1f94a127080fd00074f0),
  `velith-v0.17.0.zip` (sha256 364b926a123b401c451c99c2bbee23ba37b6d9176ba3948f463c8e075a0371ee)
  and `SHA256SUMS.txt`. PR #36 merged as `3721d0d`; tag `v0.17.0` is on
  `3721d0d`. Pages build status `built` for `3721d0d`.
  Live checks from outside: all 20 shipped HTML pages returned 200, including
  `index.html` (34,650 bytes), `app.html` (6,090), `budget.html` (9,888),
  `weather.html` (8,194), `errors.html` (10,510), `todo.html` (9,260),
  `design-system.html` (50,835), `playground.html` (6,362), `wordfreq.html`
  (7,343) and the 12 rail pages; `style.css` (25,131), `velith.js` (46,243),
  `playground.js` (16,556) and `playground-compiler.js` (258,401 bytes,
  byte-identical to local) returned 200; `spec/18-native-memory.md` (11,032),
  `spec/17-collections.md`, `spec/16-error-handling.md`, `spec/04-memory.md`
  and `spec/README.md` returned 200; all 26 `demos/*.wasm` files returned
  200 with `application/wasm` and were byte-identical to local (including
  `wordfreq.wasm` 7,759 bytes, `budget.wasm` 39,953, `weather.wasm` 34,146,
  `tasks.wasm` 7,096), and all `demos/*.vel` returned 200. Latest release is
  `v0.17.0` on `3721d0d`; all three release assets returned 200 and were
  byte-identical to the local archives; tag `v0.17.0` points at `3721d0d`.
  Local checks before release: 236 tests pass (229 existing + 7 new v0.17
  tests), 745 demo assertions, typecheck, fmt check (46 files), lint (19
  known warnings) and repository lint pass; demo build and playground build
  were rerun (bundle 258,401 bytes). Leak stress measured peak 432 bytes and
  final 0 live bytes / 0 live allocations over 8,000,000 total allocations.
- v0.16.0: `Map<K, V>` and `Set<T>` built-in hash collections with
  insertion order, `String`/`Int`/`Float` keys and E0328 diagnostics,
  reference semantics, C generic table and Wasm reference-counted table with
  flat memory over 100,000 create/insert/remove/drop iterations; todo id
  lookup and budget category totals use Map; word-frequency demo
  `demos/wordfreq.vel` + `docs/wordfreq.html`; playground `collections`
  preset (ten total, bundle 258,401 bytes); spec chapter 17, D-0039;
  229 tests and 745 demo assertions.
- v0.15.0: `Result<T, E>` and `Option<T>` built-in generic enums with
  payloads (`Ok`, `Err`, `Some`, `None`), `expr?` for Result and Option with
  E0327/E0301 return-type diagnostics and suggestions, `unwrap`/`expect`
  with file and line in failure messages, `panic(String)` (native stderr and
  exit 1; Wasm console and page error state through the loader), fallible
  `parse_int`/`parse_float` Result with `parse_int_or`/`parse_float_or`
  fallbacks, `std/json parse`, `std/io read_file`/`write_file`, and
  `web::fetch` `on_done(String)` / non-2xx HTTP errors to `on_error`;
  updated `examples/todo`, `demos/budget.vel`, `demos/weather.vel` and
  playground presets plus the `errors` preset (nine total, bundle 235,620
  bytes), teaching page `docs/errors.html`, spec chapter 16 and D-0038;
  224 tests and 714 demo assertions.
- v0.14.0: browser storage (`web::storage_available`, `storage_get`,
  `storage_set`, `storage_remove`, `storage_clear`), `web::fetch` with
  `on_done(status, body)` / `on_error(message)` callbacks and timeout,
  `set_timeout`/`set_interval` with cancel, closure drop and flat memory,
  budget app persistence and Reset, live weather page `docs/weather.html`
  from `demos/weather.vel`, playground `live` preset and async output,
  spec chapter 15 and D-0037; 214 tests and 689 demo assertions.
- v0.13.0: `velith.toml` manifest with local path dependencies, `velith init`,
  project-mode `velith build`/`run`/`check`, native `std/io`, `std/json` on C
  and Wasm (`stdlib/json.vel`), `from_codepoint`, real todo CLI in
  `examples/todo/` with transcript and `docs/todo.html`, playground JSON
  preset, spec chapter 14 and D-0036; 203 tests and 594 demo assertions.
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
  (documented limit). The C back end did not free heap memory at v0.5;
  v0.17 (D-0040) adds C reference counting and a cycle collector.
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
- v0.6.0: modules and `import` / `import name as alias` (whole-file namespace,
  cycle detection E0406, missing file/export E0406, imported items prefixed
  and hidden from Wasm exports); `if` expressions with both branches required
  and unified, including `else if`; nested functions with sibling/self calls
  and explicit E0318 on outer-variable capture; string interpolation with
  `{expr}` holes, type checks (E0324), `\{`/`\}` escapes and E0202/E0203
  diagnostics. Spec updated first (`docs/spec/02-syntax.md`, `03-types.md`,
  `06-modules.md`, `07-toolchain.md`, D-0026). 11 new tests (135 total) cover
  C and Wasm; differential tests for all examples stay green; typecheck,
  build/check demos and lint pass. New multi-file demo `demos/ledger.vel`
  imports `demos/format.vel` and `demos/mathx.vel`; site has 10 panels, 15
  visible controls, 296 demo assertions, and `docs/ledger.html` redirects to
  `#ledger` without a redesign.
- v0.7.0: built-in `web` DOM module for Wasm (D-0027, spec
  `docs/spec/10-web-and-playground.md`): `import web` gives `by_id`, `create`,
  `append`, `set_text`, `set_attr`, `get_attr`, `get_value`, `set_value`,
  `on`, `clear_children`, `log`; `Node` is an opaque primitive carried as an
  `i64` handle, linked as `env.web_*` imports only when used. `demos/velith.js`
  maps handles to real elements, crosses UTF-8 strings, and dispatches events
  to exported Wasm handlers by name (no argument or one target `Node`). The C
  back end rejects `web` with E0401. New interactive tasks app
  `demos/tasks.vel` + `docs/app.html` uses structs, an enum with `match`, a
  list, `if`, interpolation and DOM events. New browser playground
  `docs/playground.html` uses `docs/playground-compiler.js` (esbuild bundle of
  the TypeScript compiler from `scripts/build_playground.mjs`, local compile,
  shims for `node:fs`/`node:path`), four examples, plain errors with code,
  line and column; other imports E0406. Site top bar and rail footer link the
  two pages; the ten-panel rail, tokens, theme switch and scrollbars are
  unchanged. 10 new tests (145 total) cover the web module, strings, event
  dispatch, aliases, type/arity errors and E0401; `check_demos.mjs` has 376
  assertions covering the app DOM flow and the bundled playground compiler.
  Typecheck, build/check demos and lint pass.

- Release v0.9.0 is published with notes, commands, checks and limits:
  https://github.com/opencodepers/velith/releases/tag/v0.9.0
  Assets: `velith-v0.9.0.tar.gz` (sha256 a90db889bdb03970119855a77b8a56ebb6ea5e765bafa5c7c3bd0737c5b48911),
  `velith-v0.9.0.zip` (sha256 425bc693c2ff4fdd68de84445e07babc744dbf19eca69d38ed754298072c10c5)
  and `SHA256SUMS.txt`. PR #19 merged as `8452835`; a live-check fix
  (train_report takes steps and learning rate, fixed seeds 11 and 12) merged
  as PR #20 `831ac5b`, and the v0.9.0 tag was moved to `831ac5b`. Pages
  build status `built` for `831ac5b`. Live browser check on
  https://opencodepers.github.io/velith/: all ten older demos returned their
  expected results (calculator 16.5, interest 1628.89/628.89, rock paper
  scissors result text, guess too high, text Velith/6/Shout, collatz 27 in
  111 steps, squares count 5 sum 55, circle area 28.2743338823081, alloc
  50000 total 738890, ledger 1..5 total 15 odd). The eleventh training panel
  loaded the rebuilt train.wasm (28.7 KB), trained in about 49.8 to 59.0 ms,
  showed loss 0.0173 at iteration 60 falling to 6.758e-31 at iteration 200
  and predictions changing from 0.050/0.773/0.888/0.050 to 0/1/1/0; Stop
  froze playback at iteration 95 and Start restarted and finished at 200.
  The playground loaded the rebuilt compiler bundle and ran its default
  example (`Hello from Velith!` / 3 lines); `import tensor` gives E0406 as
  documented for the browser shim; no console errors on either page.
- Release v0.10.0 is published with notes, commands, checks and limits:
  https://github.com/opencodepers/velith/releases/tag/v0.10.0
  Assets: `velith-v0.10.0.tar.gz` (sha256 e186596394ab0133d23a0ca2f57f846c50ed5b65c8d49ffebfa1bce71f73550c),
  `velith-v0.10.0.zip` (sha256 ec4e5e45c7101ca3a9856073a84126b63cd54782483b0e949c56b4c077a624cb)
  and `SHA256SUMS.txt`. PR #22 merged as `355b273`; tag `v0.10.0` is on
  `355b273`. Pages build status `built` for `355b273`.
  Live browser check on https://opencodepers.github.io/velith/playground.html:
  the bundle decoded to 155,942 bytes (transfer 39,135 bytes, encoded 38,835
  bytes gzip), resource 181 ms; page DOMContentLoaded 368 ms and load 375 ms
  in a fresh browser context. All five presets compiled and ran with expected
  output: XOR training printed loss 0.765 to 6.758e-31 (compile 39 ms, run
  32 ms, Wasm 29,026 B); DOM panel updated #playground-live text and
  data-ran=yes; struct/match/list printed team total 42; two-file module
  printed 9, 36, 25; tensor shapes + matmul printed the shapes and 4, 5, 10,
  11. Ctrl+Enter ran the two-file project; Entry select to math.vel ran that
  file (`Math helpers: add=3 square=9`); adding util.vel and renaming it to
  helper.vel updated the tabs; a type error showed a clickable
  `main.vel:3:16 · E0301` item, clicking it focused #pg-source, selected
  offset 39 (the quote at line 3 column 16) and set status `At main.vel line
  3, column 16.`; fixing the line and pressing Ctrl+Enter printed `42`;
  reload restored the saved project (`helper.vel` plus edited `main.vel`);
  Reset restored the two preset files; Delete removed an added file. The
  home page still had 11 panels and calculator returned 16.5. No console
  errors or failed requests on the playground or home page.
- Release v0.11.0 is published with notes, commands, checks and limits:
  https://github.com/opencodepers/velith/releases/tag/v0.11.0
  Assets: `velith-v0.11.0.tar.gz` (sha256 3a93b54c20f2d25d98b8e0abe8ea556c7846e055c88d94b266d366373bfc1341),
  `velith-v0.11.0.zip` (sha256 efb20b0a5e53732e86eacf50daeb3371e111c9369a94aebac278e915bf14c0b9)
  and `SHA256SUMS.txt`. PR #24 merged as `43dc9da`; tag `v0.11.0` is on
  `43dc9da`. Pages build status `built` for `43dc9da`.
  Live browser check on https://opencodepers.github.io/velith/app.html:
  the tasks app rendered its three seed rows (done, open, open), added
  "Live check v0.11" through the method-built row and function-value `fold`,
  toggled row 2 from open to done and updated the count line, cleared the
  list, and had no console errors. On the live home page all ten older panels
  returned their expected results (calculator 16.5, interest 1628.89/628.89,
  rock paper scissors result text, guess too high, text Velith/6/Shout,
  collatz 27 in 111 steps, stats 1..5 sum 55, shapes circle area
  28.2743338823081, alloc 50000 total 738890, ledger 1..5 total 15 odd); the
  train panel reached iteration 200 / 200 with loss 6.758e-31 and predictions
  0.000/1.000/1.000/0.000; no console errors. On the live playground the
  five presets were listed, the XOR training preset ran with loss 0.765 to
  6.758e-31 (7 lines, Wasm 29,101 B, compile 39 ms, run 32 ms), and a new
  v0.11 project using a struct method, enum field, closure capture, `map`
  and `fold` compiled in the browser (ok, Wasm 2,383 B); no console errors.
- Release v0.16.0 is published with notes, commands, checks and limits:
  https://github.com/opencodepers/velith/releases/tag/v0.16.0
  Assets: `velith-v0.16.0.tar.gz` (sha256 40832945a7db71c7785a342e7ac519694e308b08bbaa9a2b9609e69087973d21),
  `velith-v0.16.0.zip` (sha256 d463542de1d87b61063891f63bba10f3e699fcdadc88147ef4f4e08c10ae1c2d)
  and `SHA256SUMS.txt`. PR #34 merged as `fe59c69`; tag `v0.16.0` is on
  `fe59c69`. Pages build status `built` for `fe59c69`.
  Live checks from outside: `index.html` 200 (34,650 bytes), `wordfreq.html`
  200 (7,343 bytes), `playground.html` 200 (6,362 bytes), `app.html` 200
  (6,090 bytes), `budget.html` 200 (9,888 bytes), `weather.html` 200 (8,194
  bytes), `errors.html` 200 (10,510 bytes), `todo.html` 200 (9,260 bytes),
  `design-system.html` 200 (50,835 bytes), `spec/17-collections.md` 200
  (8,115 bytes), `spec/16-error-handling.md` 200 (9,266 bytes),
  `demos/wordfreq.wasm` 200 (`application/wasm`, 7,759 bytes, byte-identical
  to local), `demos/wordfreq.vel` 200 (3,358 bytes), `demos/budget.wasm` 200
  (`application/wasm`, 39,953 bytes), `demos/weather.wasm` 200
  (`application/wasm`, 34,146 bytes), `demos/tasks.wasm` 200
  (`application/wasm`, 7,096 bytes), `velith.js` 200 (46,243 bytes),
  `playground-compiler.js` 200 (258,401 bytes, byte-identical to local) and
  `playground.js` 200 (16,556 bytes). The live bundle contains the
  `collections` **Map and Set** preset (ten presets), the live index links
  `wordfreq.html`, and running the downloaded live `wordfreq.wasm` through
  the loader on `One fish, two fish. Red fish, blue fish!` printed
  `Words: 8`, `Unique: 5`, `Repeated: 1` and `1. fish - 4` with the other
  words in alphabetical order. Release assets all return 200 with the sizes
  above. Local checks before release: 229 tests pass (224 existing + 5 new
  v0.16 tests), 745 demo assertions, typecheck, fmt check (46 files) and
  repository lint pass; demo build and playground build were rerun.
- Release v0.15.0 is published with notes, migration note, commands, checks
  and limits: https://github.com/opencodepers/velith/releases/tag/v0.15.0
  Assets: `velith-v0.15.0.tar.gz` (sha256 b34261b9db72ca8d6548c7c60b9913e9b55590893674258acffa4a08bed301e3),
  `velith-v0.15.0.zip` (sha256 3da5c20b19685d47173d53c6e82567cd73a9265d2a52c6448a7aeb5aacb4d9b8)
  and `SHA256SUMS.txt`. PR #32 merged as `ccda8c6`; tag `v0.15.0` is on
  `ccda8c6`. Pages build status `built` for `ccda8c6`.
  Live checks from outside: `errors.html` 200 (10,510 bytes), `index.html`
  200 (34,528 bytes), `playground.html` 200 (6,286 bytes), `weather.html`
  200 (8,194 bytes), `budget.html` 200 (9,756 bytes), `todo.html` 200
  (9,043 bytes), `spec/16-error-handling.md` 200 (9,266 bytes),
  `demos/weather.wasm` 200 (`application/wasm`, 32,451 bytes),
  `demos/budget.wasm` 200 (`application/wasm`, 37,769 bytes), `velith.js`
  200 (46,243 bytes) and `playground-compiler.js` 200 (235,620 bytes). On the
  live errors page in the browser, the title was `Error handling · Velith`,
  five cards rendered, and the real outputs `panic: need a number: bad input
  at errors.vel:3` and `json error: trailing comma in array at byte 3` were
  present with a link home. On the live playground, nine presets were
  listed; the `Result and ? end to end` preset compiled in 16 ms, ran in
  2 ms (Wasm 3,819 B), printed `valid ok: Ada is 36`, `bad text error:
  invalid integer`, `negative error: age must be zero or more`, `fallback:
  0` and `answer: 42`, with an empty error panel and `parse_age(age)?` in the
  source. On the live weather page, Berlin loaded with `5 °C`, `Updated
  Berlin at 2026-12-22T00:30.` and an empty error line from a real Open-Meteo
  200 response. On the live budget page, the empty state showed `No saved
  expenses yet. Add one above.` and `$0.00`. The browser console had no
  errors or failed requests on the visited pages. Local checks before
  release: 224 tests pass (214 existing + 10 new v0.15 tests, including the
  live Open-Meteo test), 714 demo assertions, typecheck, fmt check (44 files)
  and repository lint pass; demo build and playground build were rerun.
- Release v0.14.0 is published with notes, commands, checks and limits:
  https://github.com/opencodepers/velith/releases/tag/v0.14.0
  Assets: `velith-v0.14.0.tar.gz` (sha256 a9633be2486c530cebd88888467515ca26935d4813bf2029fb2b447fb77bb51e),
  `velith-v0.14.0.zip` (sha256 1e22ba5d859b79d3390d7571fa5033b8b3444d2d950418f7604324274e63c87c)
  and `SHA256SUMS.txt`. PR #30 merged as `4d8688b`; tag `v0.14.0` is on
  `4d8688b`. Pages build status `built` for `4d8688b`.
  Live checks from outside: `weather.html` 200 (8,104 bytes), `budget.html`
  200 (9,563 bytes), `playground.html` 200 (6,212 bytes), `index.html`,
  `app.html` and `todo.html` 200, `demos/weather.wasm` 200
  (`application/wasm`, 30,351 bytes), `velith.js` 200 (45,593 bytes) and
  `playground-compiler.js` 200 (223,979 bytes). On the live weather page in
  the browser, Berlin loaded with `5.2 °C`, `94 %`, `5.9 km/h` and
  `Updated Berlin at 2026-12-21T23:45.`; Tokyo loaded with `-0.1 °C`,
  `100 %`, `2.6 km/h` and `Updated Tokyo at 2026-12-22T07:45.`. With requests
  to Open-Meteo blocked, Retry showed `Could not load Berlin: fetch failed:
  Failed to fetch. Press Retry to try again.`, status `Request failed. Press
  Retry to try again.` and temperature `—`; after unblocking, Retry recovered
  the real Berlin values. The console had no errors and the network log
  showed the two Open-Meteo 200 responses. On the live budget page, after
  clearing the storage key a reload showed 0 rows, `$0.00`,
  `No expenses yet` and `No saved expenses yet. Add one above.`; adding
  Coffee 4.50 Food saved
  `[{"label":"Coffee","amount":4.5,"category":"Food"}]` under
  `velith-budget-expenses-v1`; a reload showed one Coffee row, `$4.50` and
  `Loaded 1 saved expenses.`; Reset returned to 0 rows, `$0.00`,
  `Reset: all expenses removed.` and removed the key. On the live playground
  eight presets were listed; the `Storage + fetch` preset ran against the
  real Open-Meteo endpoint and printed 6 lines (storage save/load/remove,
  `timer fired`, `Berlin 5.2 °C`), with status
  `Compile 33 ms · Run 2 ms · 6 lines · Wasm 26218 B` and an empty error
  panel. Local checks before release: 214 tests pass (203 existing + 11 new
  v0.14, including the live Open-Meteo test), 689 demo assertions,
  typecheck, fmt check (43 files) and repository lint pass; the v0.13 apps
  and presets still pass.
- Release v0.13.0 is published with notes, commands, checks and limits:
  https://github.com/opencodepers/velith/releases/tag/v0.13.0
  Assets: `velith-v0.13.0.tar.gz` (sha256 3cda53c0fb5c46bc0644b8fd6f2504c647e25257b6cf9ccadcf0fb1a604f71ca),
  `velith-v0.13.0.zip` (sha256 98bdd44afd42b702f66374fadbb4f349dfb73d5f9fd996b9f6056e29566edb5c)
  and `SHA256SUMS.txt`. PR #28 merged as `d955f44`; tag `v0.13.0` is on
  `d955f44`. Pages build status `built` for `d955f44`.
  Live checks from outside: `todo.html` 200 (8,650 bytes) with title `Todo
  CLI walkthrough · Velith`, the `examples/todo/` intro, manifest,
  commands and full recorded transcript including `Cleared 3 items.` and
  `[]`; the top bar links Demos, Tasks app, Budget app and Playground and
  the console was empty (fonts loaded 200). `index.html`, `app.html`,
  `budget.html`, `playground.html`, `demos/budget.wasm` (10,020 bytes),
  `velith.js` (36,751 bytes), `style.css` (23,517 bytes) and
  `playground-compiler.js` (218,283 bytes) all returned 200. On the live
  playground seven presets were listed; the new JSON parse + edit preset
  compiled (compile 35 ms, run 3 ms, 2 lines, Wasm 25,023 B) and printed
  `["math","code","json"]` and
  `{"name":"Grace","tags":["math","code"],"active":true,"count":2}` with an
  empty error panel and no console or network errors. Local checks before
  release: 203 tests pass (197 existing + 6 new v0.13), 594 demo assertions,
  typecheck, fmt check (41 files) and repository lint pass; the v0.12 web
  apps and presets still pass.
- Release v0.12.0 is published with notes, commands, checks and limits:
  https://github.com/opencodepers/velith/releases/tag/v0.12.0
  Assets: `velith-v0.12.0.tar.gz` (sha256 6d66417a511b9e062694149e8bf01771610141648e5efd4006f1a29c99da2c79),
  `velith-v0.12.0.zip` (sha256 8399838961a5d00fad5f551d0962549afdf88b3a54e84acefe0f0d397ac08d80)
  and `SHA256SUMS.txt`. PR #26 merged as `5117e67`; tag `v0.12.0` is on
  `5117e67`. Pages build status `built` for `5117e67`.
  Live browser check on https://opencodepers.github.io/velith/budget.html:
  four seed rows rendered with total `$123.79`, count `4 expenses saved in
  memory`, Food `$66.80`, Home `$24.99`, Travel `$32.00`, Other `$0.00` and
  All marked current. An invalid amount `12,50` left four rows and showed
  `Enter an amount like 12.50.` with `aria-invalid=true`. Adding Snack,
  $10.00, Other made five rows, total `$133.79`, Other `$10.00`, count
  `5 expenses saved in memory`, cleared the amount and showed `Added Snack:
  $10.00.`. The Food rail filter showed two rows (Coffee, Groceries),
  `2 of 5 expenses shown`, Food current and All not current. The Other
  filter showed Snack; deleting it left zero rows, `No expenses in Other
  yet.`, total `$123.79` and Other `$0.00`. All showed four rows; deleting
  Coffee left three rows starting with Groceries, total `$119.29`, count
  `3 expenses saved in memory` and `Deleted Coffee: $4.50.`. Computed style
  showed the list with `overflow-y: auto` and custom `scrollbar-color`, the
  rail with a 1px border and design tokens present. On the live home page
  there were 11 panels and two budget links; the tasks app rendered three
  seed rows and added `Check v0.12` (four rows). On the live playground six
  presets were listed; the Stateful handler preset compiled (compile 14 ms,
  run 1 ms, Wasm 3,129 B), rendered `Clicks: 0 · 1 items: Write Velith`, and
  two clicks on the live target gave `Clicks: 1 · 2 items: Item 2, Write
  Velith` and `Clicks: 2 · 3 items: Item 3, Item 2, Write Velith`. No
  console errors or failed requests on the budget, home, tasks or playground
  pages.
- v0.12.0: stateful `web::on` handlers, standard library depth and the
  budget app (D-0035; spec `docs/spec/13-apps-and-stdlib.md`). `web::on` now
  takes a top-level handler name or a function value `fn() -> Unit` /
  `fn(Node) -> Unit`; capturing closures share `List<T>` state cells changed
  with `push`, `insert`, `remove_at` or `pop`. The loader passes `ev.target`
  (else the bound node), keeps one listener per element and event, and drops
  the old closure with the new Wasm exports `__vel_drop_closure`,
  `__vel_call_closure0` and `__vel_call_closure1`; 100,000 rebinds keep Wasm
  memory flat. String, list and math built-ins work without imports on C and
  Wasm (`split`, `join`, `trim`, `replace`, `contains`, `index_of`,
  `starts_with`, `ends_with`, `upper`, `lower`, `parse_int`, `parse_float`,
  `char_at`, `slice`, `from_int`, `from_float`; `pop`, `insert`,
  `remove_at`, `find`, `sort`, `sort_by`, `reverse`; `abs`, `floor`, `ceil`,
  `round`, `min`, `max`, `pow`, `sqrt`, `random`); `index_of`, `contains`
  and `slice` choose String or List by first argument type; `sort_by` takes a
  comparator function value, is stable and works for any element type;
  `random(seed)` is a pure SplitMix64-style mix equal on both back ends.
  `demos/budget.vel` builds `docs/budget.html`: a second real app with add
  expense (label, amount, category), delete, rail category filters, total and
  per-category totals, invalid-amount and empty states, shared list state in
  Wasm memory, design tokens and custom scrollbars. Playground preset `state`
  from `examples/playground/state.vel` shows a capturing handler with shared
  list cells; six presets; bundle 196,258 bytes (191.7 KB). Linter W0502
  counts captured locals as used; formatter handles the new sources. Compiler
  tests: 8 new v0.12 tests (197 total) cover every built-in on C and Wasm,
  struct `sort_by`/`find`, runtime errors, handlers with shared state and a
  `Node` target, closure replacement and the 100,000-rebind memory test,
  diagnostics, formatter and linter. Checks: `npm test` (197 pass),
  `npm run typecheck`, `npm run fmt:check` (38 files), `npm run lint` (19
  known W0507 warnings), `npm run test:velith` (4 pass),
  `node scripts/build_demos.mjs` (15 demos),
  `node scripts/check_demos.mjs` (548 assertions),
  `node scripts/lint_repo.mjs`.
- v0.11.0: struct methods, enum fields/lists and function values with
  closures (D-0034; spec `docs/spec/12-methods-and-functions.md`). Methods use
  `fn (p: Point) len() -> Float`, called as `p.len()`, with the receiver passed
  by value; they work on variables, fields, list elements, call and `match`
  results, in modules and on imported structs, with clear E0320/E0303/E0301
  errors. Enums are ordinary struct field and list element types on both back
  ends; the C back end declares enums before structs and returns enum values
  by value. Function types `fn(T, ...) -> R` and values from top-level and
  nested named functions pass, return, live in lists/struct fields/enum
  payloads and call like named functions. Nested functions capture outer
  variables by value at closure creation (captured bindings are read-only,
  E0318 on assignment; captures are transitive); recursive capturing closures
  work on both back ends. Wasm closures are reference-counted heap blocks with
  a call table, per-target environment-drop table and captured slots; copying
  retains, dropping releases captures and the block; the memory test keeps
  closure, enum payload and function-field allocation flat over 100000 loop
  iterations. C uses `Vel_Closure` and generated environment structs and
  still does not free heap memory. Built-ins `map`, `filter` and `fold` work
  on `List<T>` on both back ends. Formatter and linter handle methods,
  function types and method calls; W0507 counts function values as calls.
  `demos/tasks.vel` now uses a `Task.row()` method and
  `fold(seed, list, attach_row)`; demos and playground bundle (173,308 bytes,
  169.2 KB) are rebuilt. Compiler tests: 10 new v0.11 tests (189 total) cover
  both back ends, modules, memory reuse, recursive capturing closures,
  formatter/linter and clear errors; the v0.6 capture test was updated.
  Checks: `npm test` (189 pass), `npm run typecheck`, `npm run fmt:check`
  (36 files), `npm run lint` (19 known W0507 warnings in demos/tests-project),
  `npm run test:velith` (4 pass), `node scripts/build_demos.mjs`,
  `node scripts/check_demos.mjs` (468 assertions),
  `node scripts/lint_repo.mjs`.
- v0.10.0: the browser playground is a multi-file IDE (D-0033; spec
  `docs/spec/10-web-and-playground.md`). `compiler/src/modules.ts` accepts
  virtual project and stdlib maps; `compiler/src/browser.ts` exposes
  `compileProject(files, entry)` returning Wasm bytes or a diagnostics list
  with file, line, column and plain message, plus `PRESETS`, and keeps
  `compile(source)`. `import name` resolves project `name.vel` first, then
  bundled `tensor` and `nn`; `import web` stays built in; cycles, missing
  files and missing exports give E0406 with the same positions as the CLI.
  `scripts/build_playground.mjs` reads all `stdlib/*.vel` and the playground
  sources in `examples/playground/` at build time and injects them as virtual
  modules; the five generated presets are XOR training, DOM panel, struct +
  match + list, two-file module and tensor shapes + matmul. The bundle is
  155,942 bytes (152.3 KB), up from about 124 KB.
  `docs/playground.html` and `docs/playground.js` add a file tab strip, add,
  rename, delete, Entry select, autosave in `localStorage`
  (`velith-playground-project-v1`), Reset project, Ctrl/Cmd+Enter, clickable
  errors that open the file and select the line and column, and a status line
  with compile time, run time, line count and Wasm size. Same two-column tool
  page, tokens, theme switch and custom scrollbars. Compiler tests: 2 new
  virtual-project tests (179 total) pass; `check_demos.mjs` runs 468
  assertions, including every preset with expected output and the cycle
  E0406 case. New example sources are under `examples/playground/` to keep
  them out of the top-level native/Wasm parity test. Checks: `npm test`
  (179 pass), `npm run typecheck`, `npm run fmt:check`, `npm run lint`,
  `npm run test:velith`, `node scripts/build_demos.mjs`,
  `node scripts/check_demos.mjs` (468 assertions), `node scripts/lint_repo.mjs`.
- v0.9.0: Phase 5 maths and AI on CPU (D-0031, D-0032; spec
  `docs/spec/11-tensors.md`). `stdlib/tensor.vel` gives a `Tensor` struct
  with a contiguous `List<Float>` buffer and `shape: List<Int>`, constructors
  `zeros`, `ones`, `filled`, `from_list`, `variable`, element-wise
  `+ - * /` and `add`/`sub`/`mul`/`div`, scalar multiply, `matmul`, `relu`,
  `sigmoid`, `tanh`, `sum`, `mean`, `transpose`, `reshape`, `shape`, `item`,
  `to_float`, `shape_text` and `augment`. Static shapes are tracked by the
  checker through constructors, ops and `let`/`var`; static mismatches are
  E0325 naming the op and both shapes. Non-static shapes stop at run time
  with an `assert` naming the op and both shapes, for example `tensor
  matmul: shape mismatch [2, 3] and [4, 2] (inner dimensions 3 and 4
  differ)`. `tensor::grad(loss, params)` runs reverse-mode autodiff over add,
  sub, mul, div, scale, matmul, relu, sigmoid, tanh, sum, mean, reshape,
  transpose and augment; it validates scalar loss, variable parameters and
  graph membership, and Wasm reference counting frees the graph and tensor
  buffers. `stdlib/nn.vel` gives `Linear`, `linear`, `forward`, `mse`,
  `sgd_one`, `sgd` and `predict`. `examples/train_xor.vel` trains XOR and
  prints loss falling from about 0.765 to below 0.001 in 200 steps on both
  back ends. The eleventh rail panel (`demos/train.vel`) runs real Wasm
  training, returns checkpoints and plays loss and four predictions live
  with Start, Stop, Reset and an iteration count; `docs/train.html` exists
  and `check_demos.mjs` passes 409 assertions. 12 new tests (177 total) cover
  every op, static E0325, runtime shape errors, finite-difference gradients
  for every differentiable op (including add, mul, matmul, relu and
  sigmoid), grad errors, XOR training to target loss, bounded Wasm memory in
  a training loop and the CLI example. Wasm codegen now borrows field/index
  bases and inlines list bounds checks (D-0032), so the matmul benchmark
  reaches about 0.77-1.24 GFLOP/s on Wasm (up from about 0.015 before the
  fast path) and 1.4-2.3 GFLOP/s on native measured through process start.
  Benchmark table from `node scripts/bench_matmul.mjs` on this CPU (2*n^3
  multiply-adds per repetition):

  | n | reps | Wasm ms | Wasm GFLOP/s | Native ms | Native GFLOP/s |
  | --- | --- | --- | --- | --- | --- |
  | 16 | 20000 | 211.8 | 0.774 | 110.1 | 1.489 |
  | 32 | 4000 | 275.3 | 0.952 | 181.7 | 1.442 |
  | 64 | 600 | 292.6 | 1.075 | 151.1 | 2.082 |
  | 96 | 180 | 256.6 | 1.241 | 139.5 | 2.284 |

  The hot `raw_matmul` loop keeps row/column bases in locals and allocates
  only the output list per call; no allocation happens inside the `i`, `j`,
  `k` loops. `npm test` (177 tests), `npm run typecheck`, `fmt:check`,
  `lint`, `test:velith`, `build_demos.mjs`, `check_demos.mjs` and
  `lint_repo.mjs` pass. CPU only; GPU back ends remain BLOCKED.
- v0.8.0: developer tools (D-0028, D-0029, D-0030; spec
  `docs/spec/07-toolchain.md`, `02-syntax.md`). `velith fmt` is a
  deterministic, idempotent whole-grammar formatter (4-space indent, LF,
  imports at top, one blank line between top-level items, K&R braces,
  trailing commas in multiline lists, width 100 with container and binary
  wrapping, comments kept word for word); `--check` lists changing files
  and exits 1. `velith lint` reports W0501 unused import, W0502 unused
  local, W0503 unreachable code, W0504 shadowed name, W0505 self-comparison,
  W0506 empty block and W0507 function never called with code, line,
  column, caret and plain message; `--deny` exits 1. `velith test` finds
  top-level `#[test]` functions, runs each on native C and Wasm, prints
  pass/fail with assert message and line on failure, summary and exit 1 on
  failure; `--filter` selects by name. `assert` accepts an optional message
  with line and message on both back ends. Example `tests-project/` has 4
  passing tests. All 26 repo `.vel` files formatted; demos rebuilt and 376
  demo assertions pass; playground bundle rebuilt; 20 new tests (165 total);
  `npm run typecheck`, `fmt:check`, `lint`, `test:velith`, build/check demos
  and `scripts/lint_repo.mjs` pass.
- Release v0.8.0 is published with notes, commands, checks and limits:
  https://github.com/opencodepers/velith/releases/tag/v0.8.0
  Assets: `velith-v0.8.0.tar.gz` (sha256 b1031a93dd811a3c057cc11ddc684ca5666d4845824f7d89dd291219d6f8b41f),
  `velith-v0.8.0.zip` (sha256 5f3fa4baffeeeeeed4a1b1fbd15ac901c127c279177e7262885f406b837784e1)
  and `SHA256SUMS.txt`. PR #17 merged as `3d3697b`; Pages build `built`
  for `3d3697b`. Live browser check on
  https://opencodepers.github.io/velith/: all ten demos ran from the rebuilt
  Wasm/source files and returned the expected results (calculator 16.5,
  interest 1628.89/628.89, rock paper scissors win, guess too high, text
  Velith 6 bytes, collatz 27 in 111 steps, squares count 5 sum 55, circle
  area 28.2743338823081, alloc 50000 total 738890, ledger 1..5 total 15 odd).
  Playground at https://opencodepers.github.io/velith/playground.html loaded
  the rebuilt compiler bundle and ran its default example (`Hello from
  Velith!` / 3 lines), with no console errors in either tab.
- Release v0.7.0 is published with notes listing what moved and what is still
  unsupported: https://github.com/opencodepers/velith/releases/tag/v0.7.0
  Assets: `velith-v0.7.0.tar.gz` (sha256 4d424d8a49c223d6f738ea47b581f7f79afa4ead6884b175b587d61eb75372d1),
  `velith-v0.7.0.zip` (sha256 7030d3298951938850fa7aed588e0a5b098c4f3e529861cbfaaf7c728e171fe6)
  and `SHA256SUMS.txt`.
  Pages build `built` for `837888d`; live browser check on
  https://opencodepers.github.io/velith/ shows the tasks app loaded from
  `tasks.wasm`: typing "Live check ✓" and pressing Add task added a row,
  pressing a row toggle changed it from open to done and updated the count
  line, with no console errors. The playground loaded the bundled compiler,
  compiled and ran all four built-in examples locally (FizzBuzz, Shapes match
  and DOM + list updated #playground-live with data-ran=yes), and showed a
  type error as `playground.vel:2:16` with line 2, column 16, with no console
  errors. The ten-panel demo site still loads with the new Tasks app and
  Playground links in the top bar and rail footer.
- Release v0.6.0 is published with notes listing what moved and what is still
  unsupported: https://github.com/opencodepers/velith/releases/tag/v0.6.0
  Assets: `velith-v0.6.0.tar.gz` (sha256 d316899a20038554b22ce57bc8d0bf54af65e12925a58c9a5cec313d7c2ae05c),
  `velith-v0.6.0.zip` (sha256 cea0bf6e3881d0df07c86d859864b0b7d95b1920999b3df8f82a12a9ffda7427)
  and `SHA256SUMS.txt`.
  Pages build `built` for `fd6d771`; live browser check on
  https://opencodepers.github.io/velith/ shows ten panels. The ledger demo
  (default count 5) returns `Ledger 1..5` rows, `Total: 15` and
  `Ends on 5 (odd)` from `ledger.wasm` (2.8 KB); all nine earlier demos still
  return their expected results and the console has no errors.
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
3. Next TLS step: X.509 certificate parsing (DER/ASN.1, validity dates,
   subject/SAN hostname matching), chain validation and a trust store, then
   wire `std/sig::verify_dispatched` and the CertificateVerify input helper into
   the handshake state machine and socket path. Rest of Phase 2: standard
   library, package manager, debugger, language server, `pub` visibility and
   selective imports.
4. Phase 3 remaining: optional cycle collector for Wasm reference cycles and
   a C implementation of the `web` API; optional desktop targets after that.

## Documentation site v0.68.1 (compiler v0.68.0 unchanged)

- [x] Primer rebuild of the public site (D-0129, D-0130): vendored
  `@primer/primitives` 11.10.1, `@primer/css` 22.3.5,
  `@primer/view-components` 0.54.0 and `@primer/octicons` 19.44.0 under
  `docs/vendor/` with licences, exact-version README and a rebuild script;
  Primer tokens and component classes on all 51 pages, including the new
  orbit, gl and glfield demos from the language releases; fixed NavList rail;
  light/dark switch; 390 px no-overflow; `docs/design-system.html` rebuilt as
  a Primer showcase; `scripts/check_site.mjs` demands Primer and keeps
  4,000+ checks; `scripts/check_demos.mjs` stays green (1449 assertions);
  spec chapter 40 + mirror. Release v0.68.1 is a docs-only patch on top of
  v0.68.0, which the compiler test suite pins; the v0.66.0, v0.67.0 and
  v0.68.0 tags belong to the language and WebGL releases.

## Open questions

None.

## Earlier updates

Last update: 2026-12-25 (v0.82.0).
