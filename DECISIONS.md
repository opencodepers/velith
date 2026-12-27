# Decisions

Every design decision is recorded here with its reason. Newest on top.

## D-0198: Multi-enum/Bool schema, Int edge cases, product lemmas, E0340 and REPL :type (v0.89.0)

Date: 2026-12-27. Status: accepted. Spec in `docs/spec/51-multi-enum-bool-schema-int-edges-product-e0340-repl-type.md`.

- **General enum induction does not have a sound general form yet; extend the bounded schema.** The kernel remains a fixed Velith program with a fixed proof vocabulary. v0.89 widens the certificate schema to several independent enums per proof file, `Bool` fields/params/returns/literals, per-variant owners and globally unique constructor terms, and makes `enum_induction` choose the target enum from the `forall` type. Fields stay `Int`, `Bool` or the owning enum; mutual recursion, type parameters, `Nat`/`String`/`List` fields, nested patterns and `if`/arbitrary expressions in model functions remain rejected with `P013`. Exact limits are rewritten in chapters 50 and 51.
- **Int edge cases are split between checked laws and stated runtime rules.** The proof kernel adds zero-dividend, self-divisor, unit-divisor and negative-divisor reductions (eleven 2-step theorems); zero divisors stay unreduced and false `idiv(7, 0) == 0`/`irem(7, 0) == 0` fail `P004`. Runtime rules stay `E0331` for zero divisor and `E0330` for overflow (`MIN / -1`, add/sub/mul/negation), `MIN % -1 == 0`, truncation toward zero. The language has no Int floor/ceil division operators, so none are invented; `math::floor`/`math::ceil` are Float only.
- **Next stdlib gap is `product` plus `sum_map_inc`.** `product` is a real runtime function with empty product 1 and a fixed kernel model function; proved only for nil, zero head and single element, plus `sum_map_inc` with full list induction. `product_append`/`product_reverse` need Nat multiplication associativity/commutativity and stay open.
- **`E0340` closes silent same-scope mutable redeclaration.** Same-scope redeclaration of a mutable binding throws `E0340` at the new name with an assign-instead help line; C and Wasm share the checker so message, help and span match. The new rule exposed a duplicate `var out` declaration in `stdlib/sig.vel`, removed without semantic change.
- **REPL `:type` uses the normal front end.** It builds a temporary `let` and reuses `loadProgram` plus `checkProgram`, printing `expr: Type` from the checked `exprTypes` map; empty input is `E0405` and expression errors keep the session. No value printing or signature formatting is added.
- **Site frontage stays at v0.88.0 this turn.** `docs/site-version.js`, static pages, proofs page and `SITE_RELEASE` remain v0.88.0; `website-update-v0.89.0.md` carries the follow-up strings. Compiler, package, editor, install scripts, generated data and playground bundle move to 0.89.0.

## D-0197: Site frontage moves to v0.88.0 with the shipped release (docs site v0.88.0, 2026-12-27)

Date: 2026-12-27. Status: accepted.

- **Frontage follows the shipped release.** The compiler, proof kernel, specs, README, generated data and playground are already v0.88.0 on main. `docs/site-version.js` now sets `VERSION` and `SITE_RELEASE` to 0.88.0, all static `data-velith-version` labels and the current-release prose from `website-update-v0.88.0.md` read v0.88.0, and the home proof counts and kernel line count match `docs/proof-data.js` (53/421, 4,074 lines). Historical v0.85/v0.86/v0.87 prose and proofs sections stay.
- **Guards pin both halves.** `scripts/check_site.mjs` sets `SITE_RELEASE` and the site frontage guards to 0.88.0 while the compiler package and README guards expect 0.88.0 and the historical guards stay. Static release assertions in v043-v080 tests now expect 0.88.0; the proofs count assertion moves to 53/421.
- **New work has readable, real places.** `docs/proofs.html` gets the v0.88 section with the bounded user-enum schema, Int division/remainder/ordering laws and limits, sum lemmas, `E0339` and REPL persistence, plus a refreshed real checker capture. `docs/errors.html` adds a runnable `E0339` card with the exact browser diagnostic and real `:help`/`:save`/`:load`/`:history` transcripts; `docs/language-enums.html` adds v0.88 notes and the spec-50 link. The REPL limits no longer claim there is no history; they state plain local JSON, checker validation, replace-not-merge and no completion/highlighting/in-REPL proof checking.
- **Rebuilt bundle, same design.** `scripts/build_playground.mjs` adds `sums` and `intdiv` presets; `docs/playground-compiler.js` was rebuilt from v0.88.0. The fixed rail layout, Primer components, three themes and 390 px rules are unchanged; the browser playground has no REPL or proof panel, so live browser runs cover `E0339` compile output, the `sums`/`intdiv` presets and the existing examples, while `enum_induction` and REPL persistence are checked by the proof tests and spec 50.

## D-0196: Bounded user enum schema, Int division/remainder/ordering, sum lemmas, E0339 and REPL persistence (v0.88.0)

Date: 2026-12-27. Status: accepted. Spec in `docs/spec/50-user-enum-schema-int-division-sum-lemmas-e0339-and-repl-persistence.md`.

- **User enum induction is schema-driven and bounded, not general.** The kernel still has a fixed Velith program, so a certificate carries one enum schema: variants whose fields are only `Int` or the enum, constructor proof names in lower case, and model functions that are one unguarded `return match` with equations from Int literals, fields, later parameters, `+`/`-`/`*`, recursive same-function calls and constructors. The kernel interprets those equations and checks `enum_induction`; anything else fails `P013`. This keeps soundness tied to structural recursion on direct fields while giving a real user enum (`PList`) a checked induction theorem. General arbitrary-field enums, multiple/nested enums and arbitrary expressions remain open and are stated plainly.
- **Int division is truncation toward zero and only non-zero divisors recombine.** `idiv`/`irem` reduce on literals with Velith's checked `/` and `%` semantics; recombination and remainder bounds apply only when the divisor is a non-zero literal or `ipos(succ(...))`/`ineg(...)`. False floor claims fail `P004`. No division-by-zero model, no floor/ceil or overflow theorem.
- **Sum lemmas stay in the Nat list model.** `sum_append` and `sum_reverse` are checked by list induction; negative Int sums and machine overflow are out of scope.
- **`E0339` is a checker diagnostic for same-scope immutable shadowing.** The span is the new binding name and the help line is identical on C and Wasm; inner-block shadowing is still allowed.
- **REPL persistence is local plain JSON.** History goes to `~/.velith_repl_history` (or `VELITH_REPL_HISTORY`), and `:save`/`:load` use a session JSON file validated by the normal checker before replacing state. No encryption, merging, completion or in-REPL proof checking.
- **Static site frontage stays at v0.87.0 this turn.** `docs/site-version.js`, page labels and `SITE_RELEASE` remain v0.87.0; `website-update-v0.88.0.md` gives the website chat all strings. The compiler, package, editor, install scripts and generated data are 0.88.0.

## D-0195: Site frontage moves to v0.87.0 with the shipped release (docs site v0.87.0, 2026-12-27)

Date: 2026-12-27. Status: accepted.

- **Frontage follows the shipped release.** The compiler, proof kernel, specs, README and generated data are already v0.87.0 on main. `docs/site-version.js` now sets `VERSION` and `SITE_RELEASE` to 0.87.0, all 56 static `data-velith-version` labels on 33 pages read v0.87.0, and the current-release prose from `website-update-v0.86.0.md`/`website-update-v0.87.0.md` reads v0.87.0. Historical v0.85.0 and v0.86.0 proofs sections and older version prose stay.
- **Guards pin both halves.** `scripts/check_site.mjs` sets `SITE_RELEASE`, the site frontage guard, the site release constant and the comment to 0.87.0, while the compiler package and README guards expect 0.87.0 and the historical v0.85 proofs guard stays. Static release assertions in the v031-v080 tests now expect 0.87.0; historical roadmap loops and generated-data assertions stay.
- **Every shown example is compiled.** `docs/runnable.js` supports extra project files with `data-files`, and `check_site` scans every page with `data-run`, compiles each shown project with the shipped browser bundle, and compares the shown output to the real Wasm output or exact compile diagnostic. `docs/errors.html` adds private-member, `E0336`, `E0337`, `E0338` and text/time helper examples; `docs/language-enums.html` shows the real `E0338` diagnostic and v0.86/v0.87 notes; `docs/proofs.html` records the Chain `P004` counterexample and spec 48/49 links. General enum induction stays stated as open, and the REPL limits state no history, completion, highlighting or in-REPL proof checking.
- **Rebuilt bundle, same design.** `docs/playground-compiler.js` was rebuilt from the v0.87.0 sources. The fixed rail layout, Primer components, three themes and 390 px rules are unchanged; the browser playground has no REPL or proof panel, so the live run covers private members and `E0338` only, while `chain_induction` is checked by the proof tests and spec 49.

## D-0194: Chain induction subset, more Int laws, text helpers, E0338 and REPL (v0.87.0)

Date: 2026-12-27. Status: accepted. Spec in `docs/spec/49-chain-induction-int-laws-text-helpers-e0338-and-repl.md`.

- **General enum induction is still open, and the release says so.** The
  kernel `stdlib/proof.vel` has a fixed type/term vocabulary and a fixed
  reduction table; it cannot build constructors, matchers or reduction
  equations for arbitrary user enums at run time. This turn ships the
  strongest sound subset: the fixed `Chain` proof type (`End | Link(Int,
  Chain)`), terms `end()`/`link(n, c)`, model functions `clen`/`cappend` and
  the named `chain_induction` rule (3169 -> 3379 formatted lines, no new
  axiom or trusted hole). `wide_chain_len_append` is kernel-checked in 8
  steps, and the compiled-source Chain bridge rejects shape or equation drift
  with P013. General `enum_induction` needs schema-driven constructors and
  model equations in the kernel.
- **Int laws reuse the fixed reductions.** Five laws are added with no
  kernel reduction change: `wide_int_mul_sub_distrib` (2 steps),
  `wide_int_mul_sub_distrib_left` (2), `wide_int_mul_neg_neg` (2),
  `wide_int_mul_neg_one` (2) and `wide_int_add_sub_right` (2). Counts move to
  23 theorems / 136 steps, 221 explanation claims, six files 77 / 539. False
  Int and Chain claims fail P004.
- **New stdlib helpers are byte-based.** `std::text` adds `starts_with`,
  `ends_with` and `replace_all`; empty prefix/suffix is true, an empty needle
  leaves the input unchanged, matches are non-overlapping left-to-right and
  there is no output-size cap. Limits are in spec chapter 49.
- **E0338 is a dedicated match-guard diagnostic.** A non-Bool guard emits
  `error[E0338]: match guard must be `Bool`, found `Int`` with
  `= help: write a Bool condition after `if`, for example `if n > 0`` from
  the shared checker, so C and Wasm print the same text.
- **REPL is simple and line-based.** `velith repl [--wasm]` stores top-level
  definitions, persists `let`/`var` bindings, auto-wraps expressions in
  `print(...)`, supports `:help`/`:reset`/`:show`/`:quit`, and compiles each
  input through the normal checker and back end. It has no completion,
  history, incremental compiler or in-REPL proof checking.
- **Site frontage stays at v0.85.0 in this repo.** The website chat updates
  the static labels from `website-update-v0.87.0.md`; the compiler, package,
  editor and install scripts are 0.87.0.

## D-0193: Site frontage moves to v0.85.0 with the shipped release (docs site v0.85.0, 2026-12-27)

Date: 2026-12-27. Status: accepted.

- **Frontage follows the shipped release.** The compiler, proof kernel, specs, README and generated data are already v0.85.0 on main. `docs/site-version.js` now sets `VERSION` and `SITE_RELEASE` to 0.85.0, all 56 static `data-velith-version` labels on 33 pages read v0.85.0, and the current-release prose listed in `website-update-v0.85.0.md` reads v0.85.0. Historical v0.82/v0.83/v0.84 sentences and the v0.84 proofs section stay unchanged.
- **Guards pin both halves.** `scripts/check_site.mjs` sets `SITE_RELEASE`, the site frontage guard, the site release constant and the comment to 0.85.0, while the compiler package and README guards already expect 0.85.0 and the historical v0.84 proofs guard stays. The old release assertions in the v031-v081 Node tests now expect 0.85.0; historical roadmap loops and generated-data assertions stay.
- **Stay in scope.** Specs, generated data (`built-data.js`, `proof-data.js`, `studio-gallery-data.js`, `playground-compiler.js`, `velith.js`), `home.css`, the OpenHunts and Launch Llama badges and the phone hero rules are untouched, and no new tag is created.

## D-0193: Int multiplication laws, opt-in field/method visibility and stdlib helpers (v0.86.0)

- **Int multiplication is reduced, not axiomatized.** `stdlib/proof.vel`
  extends the fixed `imul` reduction with sign normalization and distribution
  over `iadd` on both sides, growing 3154 -> 3169 formatted lines with no new
  proof rule, axiom or trusted hole. `stdlib/wideproof.vel` proves six laws
  about real `wide_imul` (commutativity, associativity, distribution, zero,
  one, negation), 17 theorems / 118 steps, 183 explanation claims, six files
  71 theorems / 521 steps. Int division, remainder, ordering, exponent,
  machine overflow and `List<Int>` lemmas stay open, as does general enum
  induction.
- **Field and method visibility are opt-in and keep v0.85 code valid.** A
  struct with at least one `pub` field exports only `pub` fields; one with no
  `pub` field keeps every field public. The same rule applies per receiver
  type for methods. Private access across modules fails in the shared checker
  with `E0336` (field) or `E0337` (method) so C and Wasm agree; `pub(pkg)`
  on a field is `E0202` and `pub` on an enum variant is `E0203`. Enum payload
  fields stay public; there is no `pub(pkg)` or friend access.
- **New stdlib helpers are byte-based and strict.** `std::text` adds
  `split_words`, `indent_lines` and `count_occurrences` (ASCII byte
  semantics); `std::time` adds `iso_datetime`, `days_from_iso` (strict
  four-digit `YYYY-MM-DD` with named errors) and `weekday_name` (English
  only). Limits are written in spec chapter 48.
- **Site frontage stays at v0.85.0 in this repo.** The website chat updates
  the static labels from `website-update-v0.86.0.md`; the compiler, package,
  editor and install scripts are 0.86.0.

## D-0192: `pub` visibility, sorted-list predicate and text helpers (v0.85.0)

Date: 2026-12-27. Status: accepted. Spec in `docs/spec/47-pub-visibility-sorted-lists-and-text-helpers.md`.

- **Mixed modules keep v0.6 source working.** `pub` is accepted on top-level
  `fn`, `struct` and `enum`, kept in the AST and printed by `velith fmt`. A
  module with at least one `pub` top-level item uses explicit exports: items
  without `pub` are private to that module. A module with no `pub` keeps the
  existing all-exported compatibility rule. Fields remain public, methods stay
  exported with their receiver type. `pub(pkg)` is `E0202`; `pub` inside a
  block, on a proof or on a non-declaration is `E0203`; private cross-module
  use is `E0333` (function), `E0334` (struct) or `E0335` (enum), checked in
  the module loader before typecheck so C and Wasm agree.
- **Sorted proof is deliberately small.** The kernel gets one fixed predicate
  `sorted` on `List<Nat>` (nil and singletons true; otherwise the first
  adjacent `leq` pair and the rest), growing 3126 -> 3154 formatted lines with
  no new rule, axiom or trusted hole. `stdlib/mathproof.vel` adds real
  `fn sorted(xs: List<Int>) -> Bool`, the cons step `sorted_cons` and the
  counterexample `sorted_unsorted_pair` (`[2, 1]` is not sorted). It does not
  claim a `sort` or insertion-sort preservation, sorted-output/same-elements,
  duplicates/multiplicity or general `List<Int>` theorem; those limits are in
  `docs/proofs.html`.
- **Text helpers state their byte limits.** `std::text` adds `repeat`,
  `trim_start`, `trim_end` and `split_lines`; all four use ASCII byte
  semantics (space, tab, LF, CR only) and document non-positive counts, empty
  input, trailing LF, bare CR, Unicode whitespace and no size cap. The
  previously unused clone emitters in Wasm codegen now use `kindOfType(t)` so
  unused imported structs/enums no longer crash compilation.
- **Wasm CLI reports the same clean errors as native.** `velith --target wasm`
  prints runtime `error[E0330]`/`E0331`/`E0332` lines without the generic
  `internal error: ` prefix and exits 1; a test compares the first line of
  both CLIs for the same program.

## D-0191: OpenHunts Club badge sits in every real page footer (docs site, 2026-12-27)

Date: 2026-12-27. Status: accepted.

- **Official snippet, small fixed display.** Every real page footer uses the OpenHunts embed snippet: link `https://openhunts.com`, title `OpenHunts Club`, official image `https://cdn.openhunts.com/badges/club.webp`, alt `OpenHunts Club Member`, original 486x105 attributes, `target="_blank"` with `rel="noopener noreferrer"` and no nofollow. CSS fixes the display at 195x42 so the badge is one quiet line and keeps its aspect ratio (no layout shift).
- **One badge only, footer links stay in place.** Standard footers put the badge on its own wrapped line; the home footer puts it under the existing Launch Llama badge in the brand column; the learn, start and sheets footers give it a full-width row while their controls stay on their lines. No other directory badge is added. The 11 redirect stubs have no footer and stay unchanged. `docs/made.html` builds its footer at run time in Wasm, so the badge is added in `demos/made.vel`, `docs/demos/made.wasm` and `docs/demos/made.vel` are rebuilt, and `docs/built-data.js` is refreshed for the new Wasm size and made source line count.
- **Checked on every real page.** `scripts/check_site.mjs` requires exactly one official OpenHunts link inside every real footer (and checks `demos/made.vel` for the runtime made page), checks the href target, new tab, rel without nofollow, title, image URL, alt and 486x105 attributes, checks the 195px CSS and no filter, and fails when any footer lacks the badge.

## D-0190: Site frontage moves to v0.84.0 with the shipped release (docs site v0.84.0, 2026-12-26)

Date: 2026-12-26. Status: accepted.

- **Frontage follows the shipped release.** The compiler, proof kernel, specs, README and generated data are already v0.84.0 on main. The static site now matches with `VERSION` and `SITE_RELEASE` both 0.84.0 in `docs/site-version.js`, all 56 static `data-velith-version` labels on 33 pages, and the current-release prose listed in `website-update-v0.84.0.md`. Historical v0.82/v0.83 sentences stay unchanged.
- **Guards pin both halves.** `scripts/check_site.mjs` sets `SITE_RELEASE` and the site frontage guard to 0.84.0, while the compiler package and README guards already expect 0.84.0. The old release assertions in the v031-v081 Node tests now expect 0.84.0; the v072 release-note loop checks only the current version because the v0.84.0 changelog entry does not repeat `std::clip`.
- **Stay in scope.** Specs, generated data (`built-data.js`, `proof-data.js`, `studio-gallery-data.js`, `playground-compiler.js`, `velith.js`), `home.css`, the Launch Llama badge and the phone hero rules are untouched, and no new tag is created.
## D-0189: Checked Int arithmetic, 4096-frame recursion limit and Int induction (v0.84.0)

Date: 2026-12-26. Status: accepted. Spec in `docs/spec/46-checked-integers-recursion-and-int-induction.md`.

- **One rule for `Int`, no fast-wrap mode.** All `+ - * / %` and unary `-`
  are checked on both back ends. Overflow is `E0330` and divide/remainder by
  zero is `E0331`, with operation, file and line in identical messages. C uses
  compiler overflow builtins; Wasm emits explicit checks and calls
  `env.arith_fail`. `INT64_MIN / -1` and `-INT64_MIN` are overflow; `INT64_MIN
  % -1` is defined as `0`. A separate wrapping release mode is deliberately
  not added: one rule is simpler to test and matches the v0.84 goal that
  Velith stops lying about numbers.
- **The recursion limit sits below the measured Wasm crash.** Measured
  unguarded simple recursion reached 6825 frames max on Node Wasm after the
  checked-arithmetic codegen (6826 fails) and about 523,815 frames on native C
  in this VM (ASLR/stack dependent). The published limit is 4096 active user
  calls including `main`; the next call stops with `E0332` naming the limit.
  This leaves about 2,700 frames of Wasm headroom and replaces both segfaults
  and textless traps with one testable boundary (`rec(4094)` passes,
  `rec(4095)` fails). It is explicitly not a proof of stack safety for huge
  local frames, and browser/macOS stacks were not measured.
- **Int induction needs both directions.** Mathematical induction over all
  signed Int cannot be one upward step from 0; `int_induction` therefore cites
  base `P(0)`, up `P(x) -> P(x+1)` and down `P(x) -> P(x-1)`. Kernel integer
  sums normalize to ordered terms plus one constant so `subst` can carry both
  steps, without adding an axiom or a trusted hole. `wide_int_add_comm` passes
  in 13 steps; sorted lists and general enum induction stay out of scope.

## D-0188: Phone hero line boxes fit and the bottom rail stays on one line (docs site fit-and-finish, 2026-12-26)

Date: 2026-12-26. Status: accepted.

- **Line boxes at least 1.0em.** `.hero h1` and `.hero-tag` were `/.78` and `/.92`; the tall all-caps Space Grotesk glyphs were taller than those line boxes, and at 390 px the two-line `BEYOND THE / SYNTAX.` ran into the paragraph below. Both now use `/1` line-height (`1.0em` at every width), and the `.hero-rise` boxes hold the full glyphs without clipping.
- **Desktop glyphs keep their place.** The larger line boxes would have moved the 1440 px headline up by about 27 px. A `@media (min-width:821px)` rule adds `position:relative;top:.11em` to `.hero h1` and `top:.1em` to `.hero-tag`, restoring the previous glyph positions without changing the layout boxes or the desktop design.
- **One-line phone rail.** At 820 px and below `.hero-foot` gets `gap:10px;flex-wrap:nowrap;white-space:nowrap` and its direct children are nowrap. At 480 px and below the rail font size is `clamp(7px,2.2vw,9px)`, letter-spacing `.12em` and gap `8px`; the middle label hides at 560 px and below. This fits `NATIVE C · WEBASSEMBLY · PROOFS` and `SCROLL TO EXPLORE` on one line at 320, 360, 390, 414 and 768 px, so the rail stays fully inside the fold.
- **Guarded in the visual check.** `tools/webgl-check.mjs` now runs `heroLayoutTest` at 360, 390, 414, 768 and 1440 px in reduced-motion mode and fails the harness when a display line-height is under 1.0em, any hero block overlaps another, a `.hero-rise` clips, any block leaves the viewport/fold, a rail item wraps or leaves the rail, rail items overlap, or the page scrolls sideways. `report.heroLayout.status` is part of the harness `allPass` gate. `scripts/check_site.mjs` statically guards the new `home.css` rules and the harness wiring.
- **Checked locally.** The preview browser at 320, 360, 390, 414, 768, 821, 1024 and 1440 px measured line-height ratio 1.00 for both display blocks, zero overlaps, zero clipped blocks, every rail item on one line, and `scrollWidth === clientWidth`; after screenshots at 390 and 1440 px were viewed and the desktop hero text matches the before screenshot. Playwright was not installed in this VM, so `tools/webgl-check.mjs` itself was syntax-checked and its measurements were reproduced in the preview browser instead of running the harness.

## D-0187: Launch Llama directory badge lives once in the home footer (docs site, 2026-12-26)

Date: 2026-12-26. Status: accepted.

- **One quiet placement.** The badge and its Launch MCP caption sit once, in the home page footer brand column under the description, so no other page or footer changes.
- **Fixed image, site-styled wrapper.** The linked image keeps its original source, alt text and exact 200x52 size with no filter or recolour. Inline snippet styles move into `docs/home.css` using existing spacing and colour tokens, so the caption matches the footer's muted mono style and the inline-style and colour-literal guards stay green.
- **Guarded once.** `scripts/check_site.mjs` walks every `docs/*.html` page and requires exactly one badge link and image, the `noopener noreferrer` new-tab links and the fixed-size CSS. Local browser checks at 320 and 1440 px showed the badge at 200x52, no horizontal overflow and no console errors. No release labels or other site text changed.

## D-0186: Enums guide documents v0.83 match patterns and site labels move to v0.83.0 (docs site v0.83.0)

Date: 2026-12-25. Status: accepted.

- **Two stale claims fixed, not hidden.** `docs/language-enums.html` removes the "guards, nested patterns and `_` wildcards are not supported yet" limits section and replaces it with sections for wildcards, nested patterns, guards, the new pattern errors (E0322 nested witness and guard-only coverage, E0315 duplicate binding, E0301 non-Bool guard), the runtime `panic: no match arm matched` safety net and the honest limit that guard reachability is not decided statically. The three new examples are complete programs with real compiler output and use the shared `docs/runnable.js` pattern. `docs/proofs.html` replaces the stale no-guards/no-nested-patterns statement and records that the proof bridge rejects guarded arms with P013.
- **The browser bundle is rebuilt, not patched.** `docs/playground-compiler.js` is rebuilt from the v0.83.0 compiler with `scripts/build_playground.mjs`; the page proved it by compiling and running a nested-pattern-plus-guard program with output `big pair 11`, `zero-left`, `node 3`, `leaf`, and `check_site` compiles and runs all three new examples with the shipped bundle.
- **One version source, now v0.83.0.** `docs/site-version.js` sets `VERSION` and `SITE_RELEASE` to 0.83.0. Every current release label in `docs/*.html` (54 `data-velith-version` labels, kickers, meta descriptions, protected-now tables, install links), spec 40/45 and the README status header read v0.83.0; historical v0.82 prose stays historical. `scripts/check_site.mjs` sets `SITE_RELEASE` to 0.83.0, guards the new page text and stale phrases, and `scripts/doc_counts.mjs` updates the Node test total to 472.
- **Honest limit on the runtime panic.** The checker rejects non-exhaustive source matches, so `panic: no match arm matched` is a back-end safety net; the page says so plainly and the v0.83 compiler test exercises it by removing arms from valid IR.

## D-0185: Core language guides run their shown examples (docs site, 2026-12-25)

Date: 2026-12-25. Status: accepted.

- **Real programs only.** The six `errors.html` examples and five `language-v019.html` examples are complete programs whose outputs already came from the Wasm build; each gets a Run button that compiles the shown source with the shipped `docs/playground-compiler.js` and runs it with `Velith.instantiate`. Nothing is mocked or pre-recorded in the runner.
- **One shared runner, lazy compile.** `docs/runnable.js` serves every new button. It compiles on first click instead of running eleven programs on page load; the already-run enums page keeps its own auto-running script. Compile errors are announced as a short polite status line with error code, file and line, and the full diagnostic goes into the output region.
- **The check compiles too.** `scripts/check_site.mjs` loads the shipped bundle and Wasm loader and runs each of the 11 examples, failing when a shown output stops matching the compiler or when the button, labelled output, polite status, script wiring or error message shape is missing. `errors.html` compiles as `errors.vel` so the real panic message keeps its `errors.vel:3` location.
- **No invented pages.** `language-functions.html` and `language-structs.html` do not exist in the repository or on the live site (HTTP 404). Functions, structs, methods, lists, closures, maps/sets and the full-program example stay in `learn.html`, whose runner already compiles and runs each of its 13 steps. Missing separate feature pages are not created here; the report says so plainly.

## D-0184: Enums guide owns v0.82 documentation and Site label moves to 0.82.0 (docs site v0.82.0)

The language release v0.82.0 already shipped; the docs site now documents it without changing the language repo's source. `docs/language-enums.html` is the canonical guide for enums and `match`: it shows plain and recursive/mutual enums, the real `velith check` messages for `E0322` and `E0301`, the honest limits (no guards, nested patterns or `_` wildcard arms; `_` only as an ignored payload slot as in `treefold.vel`), and the real `examples/treefold.vel` program and output. The docs `title`/`kicker` and spec/40 current-release header now read v0.82.0 because the task required every current release label to read v0.82.0; `docs/site-version.js` `SITE_RELEASE` is 0.82.0 so the home footer reads `Velith v0.82.0 · Site v0.82.0` and the design-system frontage labels match. Historical prose (v0.78.1/v0.78.2 frontage history) stays historical.
The example runs in the page with `VelithPlayground.compileProject` and `Velith.instantiate` (same Wasm path as the playground and learn page), and the playground also has a `treefold` preset for `?preset=treefold&run=1`; `docs/playground-compiler.js` is rebuilt from the v0.82.0 compiler and the demo bundle ceiling moves from 1.2 MB to 1.6 MB with that reason recorded. `check_site` walks all `docs/*.html` files, so the new page joins that list automatically and adds explicit guards for the page content, links and run wiring; `check_demos` pins the fourteenth preset and 1,471 assertions.

## D-0183: Deterministic hardening and budget tests without lowering floors (v0.82.0)

Date: 2026-12-25. Status: accepted. Spec in `docs/spec/38-proofs.md` section 38.14.

- **Retry only closed sockets.** `scripts/test_hardening.mjs` wraps local form fetches in a five-attempt retry for closed-socket failures and reads the whole body inside the attempt, so a socket closed between requests does not fail the suite. Every check and count stays the same (72 checks).
- **Wait for persistence, do not sleep.** `scripts/test_budget.mjs` polls the log files until all sent messages appear with unique text (up to 5 s) before the existing exact count and unique-text assertions run. The assertion is unchanged and the suite still passes 88 checks.
- **Give the cluster cap burst a fair wait, not a lower bar.** `scripts/test_cluster.mjs` waits up to 30 s for all 40 large capped messages to reach the observer (10 s timed out once under load); it still requires 40/40 messages and a room bus file no larger than 65,536 bytes.
- **Accept the shared table component and themed code token in old tests.** The upstream theme/accessibility merge adds `data-vc="table"` to every `stack-mobile` table and moves code text colour to `--vel-code-fg` in `tokens.css`. The v0.43/v0.49-v0.54 tests now match `<table class="stack-mobile" ...>` and assert the token in `style.css`/`tokens.css`; they still require the same table counts, every body cell labelled, and the `check_site` 4.5:1 contrast guard. `check_site` passes 9,110 checks.
- **Stable JSON endpoint for the live HTTPS check.** The unauthenticated `https://api.github.com/` positive case returned HTTP 403 rate-limit responses from the shared test IP. `scripts/test_https.mjs` now checks `https://jsonplaceholder.typicode.com/todos/1` for HTTP 200, valid JSON, `id` 1 and a non-empty `title`; the live HTTPS, certificate-chain, redirect, chunked and badssl checks are unchanged and no case was removed or skipped.

## D-0182: Tree model bridge for proofs on the compiled enum (v0.82.0)

Date: 2026-12-25. Status: accepted. Spec in `docs/spec/38-proofs.md` sections 38.9 and 38.14.

- **Why a bridge:** the proof kernel is a fixed checker in `stdlib/proof.vel` with a Tree model; the v0.81 marker did not tie the proof to compiled code. v0.82 makes `velith prove` check that the proof file declares `enum Tree { Leaf, Node(Int, Tree, Tree) }` and compiled `tsize`/`tsum`/`tmirror` with the exact kernel equations before the kernel runs. Any drift fails P013 with the expected equation.
- **What is checked and what is not:** the bridge is a finite syntactic check by the checker of enum shape, signatures and function bodies, so the kernel theorem applies to those source functions as compiled by the ordinary compiler. It is not a proof of C/Wasm execution, memory safety or recursion depth. Files with Tree proofs but no `enum Tree` keep the old kernel-model behaviour and docs say so.
- **Explanation stays honest:** `stdlib/wideproof.explain.txt` is regenerated (109 claims, 10 theorems) and names `Function tmirror` and `about tmirror`; `velith explain --check` re-checks every claim.

## D-0181: Recursive enums with boxed C payloads and Wasm pointers (v0.82.0)

Date: 2026-12-25. Status: accepted. Spec in `docs/spec/02-syntax.md`, `03-types.md` and `38-proofs.md` section 38.14.

- **Checker rule:** cycles made only of enums are allowed, directly or mutually; any cycle containing a struct by value stays E0320. This keeps value-size recursion well-defined while enabling real tree and list-like shapes. `match` completeness checks each variant exactly once, rejects wrong enum names and binding counts (E0322), and rejects mixed arm result types (E0301); guards and nested patterns remain unsupported.
- **C representation:** because C enums are inline tagged structs, fields whose type is a recursive enum are boxed `Vel_Type*` pointers with forward typedefs. Constructors allocate boxes, pattern bindings borrow the boxed value while the scrutinee lives, and clone/drop/trace/eq/hash recurse through boxes; struct/list/Option and mutual enum recursion work.
- **Wasm representation:** enum payloads were already i32 heap pointers in 8-byte slots, so recursive fields need no layout change; clone, drop, trace and GC iteration already walk variants at run time. `examples/treefold.vel` runs identically on both back ends and recursive enum values remain copyable.

## D-0180: v0.82 release scope (2026-12-25, v0.82.0)

Date: 2026-12-25. Status: accepted. Spec in `docs/spec/38-proofs.md` section 38.14.

- v0.82 ships recursive enums end to end on C and Wasm with a real tree fold example, completeness-checked matching and error tests, Tree mirror proofs tied to the compiled enum through the P013 bridge, and deterministic fixes for the two flaky tests. No new kernel axiom or trusted hole is added; kernel stays 2970 formatted lines and the six-file proof counts stay 62 theorems / 467 steps. Limits are listed in section 38.14 and PROGRESS.

## D-0177: Studio hint reads live numbers, spec 44 states the range (v0.81.0)

Date: 2026-12-25. Status: accepted. Spec in `docs/spec/44-running-fixed-point-and-tide.md`.

- **No fixed canvas examples in the studio prose.** The live `#st-hint-size` already measures the canvas rectangle (`610x380 px @ 1x` at 1440 px, `288-298x300 px @ 1x` at 390 px depending on scrollbar width). The recorder text now points to that hint and the HUD instead of quoting a number.
- **Spec 44 records the measured responsive range and `check_site` guards it**, so a CSS or layout change that moves the canvas fails the site check instead of leaving stale prose behind.

## D-0176: Example application is a signed-delta wallet with generated explanations (v0.81.0)

Date: 2026-12-25. Status: accepted. Spec in `docs/spec/38-proofs.md` section 38.13.

- **Why a wallet:** it is small, real Velith code with signed `Int` inputs, and its properties are natural statements a reader can check by hand: a zero delta changes nothing, undoing adds the negation, and apply-then-undo restores the balance.
- **Every function has a plain explanation:** `examples/walletproof.explain.txt` (21 claims) is generated by `velith explain` from the function signature, the comment above each function, its exact source SHA-256 and the checked proof steps, and `velith explain --check` rejects drift with P012.
- **Proofs state the kernel model; bridges are testing.** The proofs talk about the kernel's mathematical `Int` operations. `compiler/tests/v081.test.ts` compiles the same wallet functions to C and Wasm and compares them with reference results on 120 samples. This catches drift on those inputs on both back ends; it is not a proof of the compiler or of machine overflow.

## D-0175: Tree is a simple kernel model, not a compiled Velith type (v0.81.0)

Date: 2026-12-25. Status: accepted. Spec in `docs/spec/38-proofs.md` sections 38.13 and 38.9.

- **Recursive shape without new axioms:** the kernel has `Tree` with `leaf()`, `node(n, l, r)`, `tsize`, `tsum`, `tmirror` and the structural rule `tree_induction` (leaf base plus `P(l) -> P(r) -> P(node(n, l, r))` step). This checks real recursive-shape theorems: mirroring keeps node count and label sum.
- **Honest limit:** Velith cannot declare a recursive enum yet, so there is no compiled Velith tree implementation to bridge-test. `stdlib/wideproof.vel` has a clearly marked `wide_tree_model` marker function and the docs say the Tree theorems cover the kernel model only. A sorted-list or fold theorem was not added; lists stay `List<Nat>`.

## D-0174: Bool and Int enter the proof universe by ordinary kernel rules (v0.81.0)

Date: 2026-12-25. Status: accepted. Spec in `docs/spec/38-proofs.md` sections 38.2, 38.3 and 38.13.

- **Bool by case split:** `bool_cases` takes a checked true case and a checked false case and yields `forall b: Bool. P(b)`. It is the same two-case shape as `nat_induction` and `list_induction`; no axiom is added.
- **Int as signed abstract integers:** proof terms accept negative literals (`-3`), and the kernel reduces `iadd`, `isub`, `ineg`, `imul` and `ileq` by constant folding and simple symbolic identities (`isub(iadd(a, b), b) -> a`, `iadd(x, ineg(x)) -> 0`, `isub(x, x) -> 0`). General Int induction and commutative laws are not implemented; the docs say so instead of claiming them.
- **Type system stays small:** a numeric literal fits both `Nat` and `Int` expectations (`Num` internal type), variables keep declared types, and witness checks use the same fits rule. No new trusted base item beyond the fixed reduction definitions listed in spec 38.4.

## D-0170: Deterministic synthesized scene soundtrack (v0.80.0)

The studio needs sound without shipping recorded audio assets or a server. `docs/studio-sound.js` is a pure JavaScript module (`VelithStudioSound.SCENES` = sunset, rain, ember, orbit; `render(scene, { sampleRate })`) that renders 8 s of stereo 48 kHz PCM (384,000 frames) in Node and the browser from seeded noise and pad partials. Peak is normalized to 0.5 (-6 dBFS); measured RMS in Node is sunset 0.1354, rain 0.1398, ember 0.1587, orbit 0.1518, the first and last samples match (seam 0), and render takes 73-127 ms. The fade ends at `FADE_END_SECONDS = 7.80` (rain filter fade 7.10 s) so the loop seam is already at background at the 7.9 s probe. During recording `docs/velith.js` plays the buffer through `AudioContext` into `createMediaStreamDestination` and adds its track to the canvas `captureStream`. Limits: synthesized pad, not recorded audio; real phone audio output is unverified.

## D-0171: Format and sound controls with real container extension (v0.80.0)

`docs/studio.html` adds `#st-format` (webm selected, mp4) and `#st-audio` (on selected, off). The compiler exposes `web::record_config(c, fmt, scene, aud)`, `web::record_name(c)` and `web::record_audio(c)` in `compiler/src/web.ts`. Each scene reads the selects, configures the recorder, resets its started-ms on the first `on_frame` so MediaRecorder starts with frame 0, and reports `Saved studio-<scene>-loop.webm|mp4 · 240 frames at 30 fps · canvas WxH px · size · Opus soundtrack|no audio`. The download extension follows the actual container (`video/webm` or `video/mp4`). Chromium records `video/mp4` as fragmented MP4 (brand `isom`, VP9 + Opus); this is not H.264/AAC, and browsers without `video/mp4` show the clear error path instead. Scene loop fades were moved earlier (sunset 7.80 s; rain, ember and orbit 7.10 s) so the 7.9 s seam frame sits at background; fresh recordings measure seam 0.00-0.05%. GIF export stays silent.

## D-0172: Committed WebM/MP4 clips with Opus audio and pure Node checks (v0.80.0)

All four scenes now commit both WebM and MP4 clips with real stereo 48 kHz Opus audio, plus the GIF. WebM: sunset 1,186,296 B (240 frames, 8.007 s, seam 0.03%, mean -17.4 dB), rain 1,765,685 (240, 7.989, 0.00%, -17.2), ember 882,733 (239, 7.961, 0.00%, -16.0), orbit 932,198 (239, 7.963, 0.00%, -16.4). MP4: sunset 1,196,600 B (239, 7.951, 0.01%, -17.3), rain 1,757,444 (238, 7.932, 0.00%, -17.1), ember 863,976 (239, 7.942, 0.00%, -15.9), orbit 939,457 (239, 7.989, 0.00%, -16.3); all brand `isom`, peak -6.0 to -5.8 dB. GIFs: 935,460 / 1,870,730 / 682,355 / 567,654 bytes (global fallback). `scripts/studio_gallery_data.mjs` parses MP4 boxes in pure Node (including fragmented `moof`/`traf`/`tfhd`/`trun`, 133 Opus samples per clip), filters WebM blocks by video track, reads `A_OPUS`, and measures loudness with ffmpeg `volumedetect`. `scripts/check_studio_pack.mjs` passes 211 checks (4 WebM + 4 MP4 + 4 GIF + gallery). The harness records each scene in both formats with sound on and replaces a committed clip only when the fresh file is at least 10% smaller or the committed file lacks Opus, so the gallery always matches disk. Limits: MP4 is VP9 + Opus, not H.264/AAC; no server-side encoding.

## D-0173: Phone-width guard in the browser harness and design-system label fix (v0.80.0)

The site grid must keep fitting phone width. `tools/webgl-check.mjs` adds `sitePhoneTest`, which opens every `docs/*.html` page (56 pages) at 390x844 and 320x700 in headless Chromium and fails when `document.documentElement.scrollWidth > window.innerWidth + 1`. At 390 px all pages already fit; at 360 and 320 px only `docs/design-system.html` overflowed (page `scrollWidth` 387 at 320 px) because a Primer `span.Label` chip with long text stayed 356 px wide inside a grid Box. Fix: `.ds-main .Label{white-space:normal; overflow-wrap:anywhere; max-width:100%}` in the page style. All 56 pages now fit at 390 and 320 px. `sheets.html` keeps its fixed layout with hidden overflow on `body`; its document width matches the viewport. Limits: this checks horizontal page overflow in headless Chromium, not a physical phone or visual screenshot review of every page.

## D-0073: Argon2id v1.3 with PBKDF2 migration (v0.49.0)

Date: 2026-12-22. Status: accepted. Spec in `docs/spec/25-argon2-2fa.md`.

- **Native Argon2 in the C runtime, not a stub or a loop.** Argon2 is memory-hard
  by design; a pure-Velith implementation would be too slow and an external
  native library would break the self-contained build. `vel_crypto_argon2_native`
  implements Blake2b, H' and Argon2d/Argon2i/Argon2id directly in
  `compiler/src/c_runtime.ts`, is exposed as `crypto::argon2_native`, and
  validates memory/iterations/parallelism/tag limits before hashing.
- **PHC format and default cost.** New records are always Argon2id v1.3 at
  m=65536 KiB (64 MiB), t=3, p=1, 16-byte salt, 32-byte tag:
  `$argon2id$v=19$m=65536,t=3,p=1$<salt>$<hash>` with unpadded base64. This cost
  measured about 140–190 ms/hash and 66,816 KiB peak RSS in this VM, a sensible
  server default: expensive for offline guessing, acceptable for login.
- **Argon2i/argon2d come free and verify, but new hashes stay Argon2id.**
  Accepting their PHC records keeps compatibility with reference test vectors
  and other tools; `needs_rehash=true` rewrites them to Argon2id.
- **PBKDF2 records never break.** `std/auth::verify_password` dispatches on the
  `$argon2` prefix, otherwise uses PBKDF2. Every PBKDF2 record reports
  `needs_rehash=true` after a correct password and the chat server rewrites it
  to Argon2id on that login. The dummy record for unknown usernames is an
  Argon2id string. `hash_password_with` stays for old tests and migration tests.
- **Wasm is native-only.** Argon2 and random salts/secrets fail on Wasm with
  E0401 like PBKDF2 and `crypto::random_bytes`; the compiler still parses the
  imports so the failure is a clear diagnostic, not a silent weak hash.

## D-0074: TOTP two-factor auth, pure-Velith QR and single-use recovery codes (v0.49.0)

Date: 2026-12-22. Status: accepted. Spec in `docs/spec/25-argon2-2fa.md`.

- **RFC 6238 with SHA-1 and SHA-256.** `std/crypto` adds SHA-1 and HMAC-SHA1
  for the common authenticator apps; SHA-256 stays. `std/totp.vel` implements
  base32, HOTP/TOTP, the otpauth URI and recovery helpers in pure Velith (only
  random generation is native). New enrolments use 160-bit secrets, 30 s steps
  and 6 digits; verification allows +/-1 step of skew.
- **Replay protection is per account and persisted.** Each account stores
  `totp_last_step`; `verify_code` refuses any step at or before it, so a code
  already used cannot be replayed even inside the skew window. The accepted
  step is saved atomically with the account before the login completes.
- **QR is generated locally in Velith.** `stdlib/qr.vel` encodes byte mode, ECC
  M, versions 1–9 (180 bytes), picks the best of 8 masks by penalty and draws
  SVG with one path command per black module. No external image service and no
  network call. Tests pin the mask-0 matrix to a Python `qrcode` fixture;
  development decoded the matrix and SVG with jsQR to the exact otpauth URI.
  Byte mode/ECC M/version 9 is enough for otpauth URIs and keeps the module
  small; longer text is rejected with a clear error.
- **Two-step login uses a pending guest session.** After a right password on an
  enabled account the server creates a guest session with `pending_user` and a
  5-minute `pending_expires`, and sets a separate `velith_2fa` cookie (HttpOnly,
  SameSite=Lax, Secure on TLS, Max-Age=300). The full logged-in session is only
  created after the code succeeds; the pending token cannot open `/account` or
  post as the user. This keeps the CSRF token bound to the pending challenge
  and avoids a half-authenticated session.
- **Shared strict attempt limits.** Wrong codes at `/login/2fa` call
  `rate_login_failure` on the same `login-ip:`/`login-user:` keys and check
  `login-attempt-ip` (20/60 s) and `rate_login_locked`; the fifth failure locks
  for 15 minutes, returns 429 with `Retry-After`, destroys the pending session
  and clears the pending cookie. `rate_login_success` moves to after 2FA
  success so a password-only step never clears the username counter.
- **Recovery codes are shown once and stored hashed.** Ten codes of 10 random
  bytes formatted `xxxx-xxxx-xxxx-xxxx` (80 bits) are generated at enrolment.
  Only `sha256("velith-recovery:" + lower(username) + ":" + normalize(code))`
  is stored (`users.json` v4 `recovery_hashes`); lookup is constant-time and
  consumes the matched hash. Salted SHA-256 is chosen over Argon2id for these
  because the input is 80-bit random, not a human password; the login code
  step is already rate-limited and locked.
- **Disable requires both proofs.** `POST /account/2fa/disable` verifies the
  password and a current TOTP code or unused recovery code; either failing
  gives 403 with no state change and `chat: 2fa disable rejected`. Success
  clears secret, pending, step and hashes.
- **Clear logs, no secrets.** Log lines name the user, mode and IP (where
  relevant) but never log TOTP secrets, codes, recovery codes, passwords or
  pending cookie tokens.
- **Limits are documented honestly.** No email verification, no password reset
  yet, recovery codes are the only way back in, and the phone/email story is
  still missing. The TOTP secret is stored in `users.json` (needed to verify
  codes), so a stolen file lets an attacker compute codes; there are no
  passkeys, device trust or admin 2FA reset.

## D-0075: Readable docs tables on phones and a check_site guard (v0.49.0)

Date: 2026-12-22. Status: accepted. Spec in `docs/spec/25-argon2-2fa.md`.

- **Two layouts, one floor.** `.table-wrap table` gains `min-width: 520px`, so
  ordinary tables scroll horizontally inside their existing `.table-wrap`
  instead of squeezing a column to a few characters. Under 620 px a table with
  `class="stack-mobile"` becomes one labelled card per row: thead hidden, each
  td a block, `td::before` shows `data-label`, and the table clears the minimum
  width. The auth "What is protected now, what is still not" table is
  `stack-mobile` with a `data-label` on every body cell, so the long CSP value
  reads as a card; wider screens keep the table in the scroller.
- **The guard lives in `check_site`.** It requires the base table minimum
  (>= 480px), the 620 px stack-mobile rules and `content: attr(data-label)`,
  a data-label on every td of every stack-mobile table plus a thead, and the
  readable minimum for all other tables. A future table cannot reintroduce the
  squeeze without failing the site check. Every docs page with a table was
  re-checked at 390 px for `scrollWidth === clientWidth`.

## D-0072: Security headers, shared file-backed rate limits and admin moderation (v0.48.0)

Date: 2026-12-22. Status: accepted. Spec in `docs/spec/24-moderation.md`.

- **Headers at the server layer.** `Server`/`HttpsServer` own
  `extra_headers: Map<String, String>` with `add_header(name, value)`, applied
  by a wrapper around route dispatch in both servers (specific route first,
  then `*/*`, then 405/404). This guarantees every response, including static
  routes, 301s, 403/404/429/500 and HTTPS, carries the fixed headers; the
  alternative of repeating headers in each handler would miss one.
- **CSP without nonces.** The required CSP has `script-src 'self'`; a nonce
  would have to be threaded through every response and would weaken the
  `default-src 'none'` spirit. Instead all inline `<style>`, `style=`
  attributes and the inline `<script>` moved to two external server routes
  `/app.css` and `/app.js`, served with the same headers. `/app.js` is the
  exact former UI script; `/app.css` is the former style blocks plus card and
  admin styles. Admin/card pages share `/app.css`. A real browser records
  zero CSP violations.
- **HSTS short and conditional.** HSTS is emitted only when
  `request_is_https` is true: direct TLS or a loopback peer with
  `X-Forwarded-Proto: https`. `max-age=300` is intentional while no real
  domain/certificate is settled; the docs say to raise it. Plain HTTP never
  receives HSTS.
- **Redirect opt-in.** `--https-redirect` on a plain server returns 301 to
  `https://<Host><path>?<query>` before limits. It is off by default so local
  use and tests do not break and because TLS must be terminated correctly
  first; with nginx the port 80 redirect remains the deployment path.
- **File-backed rate limits.** `<data>/ratelimit.json` (v1) under
  `ratelimit.json.lock` uses `io::lock_file` (2000 ms) and atomic
  temp+rename. Keys are `req-ip`, `signup-ip`, `login-attempt-ip`, `login-ip`,
  `login-user`, `msg-user`. Limits: 300/60 s, 8/60 s, 20/60 s, 5 per 15 min
  then 15 min lockout, and 10/10 s. Prune drops expired buckets and evicts
  oldest `last_seen` above 512 entries. Lock/parse errors fail closed (503
  or WS error frame) and log. `std/auth`'s in-memory limiter stays as a
  standalone API but the chat server no longer uses it. The store is per data
  directory, not a distributed multi-machine service, and docs say so.
- **WS refusal keeps the socket.** The 11th message in 10 s sends a JSON
  error frame with `status:429`, `code:"rate_limited"`, `retry_after` and a
  human message, logs one line, and returns without closing the socket or
  saving/broadcasting. A rate-store failure sends an error frame and also
  keeps the socket.
- **Admins from flags, not self-promotion.** Repeatable `--admin` and/or
  `--admin-file` (JSON array, `{"admins":[...]}` or newline/comma list) are
  parsed at startup; names sync `role:"admin"` onto loaded accounts and new
  signups for those names. `users.json` becomes v3 with `role`, `banned`,
  `last_seen`, and root `banned_sessions` (cap 1000) storing destroyed session
  hashes. The alternative of a first-user-is-admin rule or web role editor
  was rejected: no appeal/audit/role editing is in scope, and operator
  control stays in a file.
- **Ban does not delete content; delete targets one message.** Ban revokes
  all sessions, records their hashes so old cookies cannot open a WebSocket
  (new handshake gets error `account banned` + close 1008; open socket gets
  the same on next event), refuses login after password verification with
  403, and prevents posting. Unban restores login; old cookies remain dead.
  Admin delete removes a message by integer `id` from `state.history` and
  saves `chat-state.json` (v2; legacy messages get sequential ids on load).
  There is no bulk delete or appeal/audit flow yet; the `/admin` page says so.
- **Admin page uses the design system and escapes.** `/admin` and all admin
  POSTs require an admin session (403 for guests/non-admins); POSTs also
  require CSRF. Accounts, messages, rooms and page messages go through
  `html_escape`; forms use `csrf_field`. Tests use a seeded legacy
  script-tag username and an XSS message to prove escaped rendering and no
  raw tag.
- **Testing.** New `scripts/test_security.mjs` (252 checks) covers all the
  v0.48 requirements; `test_ws` updated to fetch `/app.js`; old suites pass.
  Real Chromium confirms zero CSP violations; `/admin` at 390 px has no
  sideways scroll. Remaining honest limits: email verification, password
  reset, 2FA and Argon2id are still missing.

## D-0071: CSRF tokens, HTML escaping, account lifecycle, shared sessions under flock (v0.47.0)

Date: 2026-12-22. Status: accepted.

- CSRF tokens are per-session and stored in the session (`Session.csrf`),
  generated from `crypto::random_bytes` (32 bytes, base64url), compared with
  `crypto::constant_time_eq`. Guest sessions let the server render signup and
  login forms with a token before login; login destroys the guest session and
  rotates into a fresh session + CSRF token. `require_csrf` uses a read-only
  session lookup so a rejected POST changes no state, returns `403`, and logs
  `chat: csrf rejected on <route>: missing token|repeated token|no session|token mismatch`.
  SameSite=Lax remains as a second layer and docs state it is not the same
  thing. Every state-changing POST is checked, including logout and the
  account routes.
- `http::escape_html` lives in `std/http` (next to `csrf_field`) and replaces
  exactly `& < > " '` (ampersand first). The chat server routes every rendered
  username, room, message, token and detail through it. Usernames are
  restricted to 3–20 chars of `a-z 0-9 _ -` at signup, and signup answers the
  same generic 200 page for free and taken names with the same PBKDF2 cost;
  signup no longer auto-logs-in (it sends no cookie).
- Delete account removes the account's messages from room history (as well as
  the account, sessions and memberships). The UI states this next to the
  delete form. The alternative (keep messages under the name) was rejected
  because it leaves content tied to a deleted identity.
- `std/io` (native builtins) gains `lock_file(path, timeout_ms)` /
  `unlock_file(fd)` implemented with `flock(LOCK_EX|LOCK_NB)` polling every
  10 ms. Locks are advisory, process-scoped, released on process death, and
  fail with clear timeout errors. `lock_file`/`unlock_file` are added to the
  keyword/builtin/type-checker tables and C runtime; Wasm keeps the generic
  E0401 io error.
- Sessions move to `<data>/sessions.json` (only SHA-256 ids, username, csrf,
  timestamps), guarded by `sessions.json.lock`; `users.json` keeps accounts
  and memberships, guarded by `users.json.lock`. Both use temp+rename under
  the lock, timeout 2000 ms. Every session read/write reloads from disk under
  the lock, so two processes agree and a restart keeps logins. On lock
  failure the server fails closed: session read -> guest + log; CSRF-checked
  POST -> 403 + log; session creation -> 503; `/healthz` sessions -1. This is
  preferred over blocking forever or silently overwriting state. Chat history
  remains single-process.
- Legacy v0.46 sessions in `users.json` migrate into `sessions.json` with a
  fresh CSRF token at startup and `users.json` is rewritten without the
  legacy sessions key.
- `scripts/test_ws.mjs` refused-Origin log assertion now waits with
  `await waitFor` before checking, fixing the flake.

## D-0070: Accounts, cookies, forms, `std/auth` and the account-backed chat server (v0.46.0)

Date: 2026-12-22. Status: accepted.

- `std/http` gains cookie and form handling: `parse_cookie_header` (first
  value wins, quotes trimmed, pairs without `=` ignored), a `Cookie` builder
  (`cookie(name, value)` defaults to `Path=/; HttpOnly; SameSite=Lax`, chain
  `with_http_only`, `with_secure`, `with_same_site("Lax"|"Strict")`,
  `with_path`, `with_domain`, `with_max_age`, validated `header()`),
  `with_cookie` storing multiple values newline-separated under
  `set-cookie` so `Response` keeps its shape while the serializer emits one
  line per cookie, and `parse_form`/`request.form(cap)` with a 16 KiB default
  cap, strict percent decode, `+` as space, UTF-8 validation, NUL rejection,
  repeated keys preserved and clear error strings. Status text adds
  301/302/303/401/409/429.
- PBKDF2-HMAC-SHA256 is added as a native C fast path
  (`crypto::pbkdf2_hmac_sha256_native`, iterations 1..10,000,000, length
  0..1024) because the pure Velith implementation takes about 0.26 ms per
  iteration (100k would take 25 s). The pure Velith function stays and is
  tested on Wasm. `std/auth` stores
  `pbkdf2-sha256$<iterations>$<salt hex>$<hash hex>` with 16 random salt
  bytes from `crypto::random_bytes`, 32-byte output and default 210000
  iterations (~130 ms measured). Unknown algorithms, bad field counts, bad
  hex/lengths and out-of-range iterations are errors. Verify is
  constant-time, returns `VerifyResult { ok, needs_rehash }` and
  `needs_rehash` is true only for a correct password below the default count,
  so login can rehash. Wasm calls to password hashing fail E0401 naming
  `crypto::random_bytes` and saying std/auth needs OS randomness and the
  native PBKDF2 path.
- Sessions use 32 random bytes base64url (43 chars as the cookie value) and
  store only `session_id(token) = SHA-256 hex` as the session id. Defaults
  are written on the store and here: 24 h sliding idle and 7-day absolute
  lifetime, 1000-entry cap, cleanup of expired entries on create/lookup.
  Rate limiting is per IP and per username: 5 failures in a 15-minute window
  lock that key for 15 minutes; success clears the username counter and keeps
  the IP counter. It is in memory, per process, and documented as such.
- `net::peer_addr(fd)` (getpeername + inet_ntop) fills `Request.remote_addr`.
  The chat server trusts the first `X-Forwarded-For` value only from a
  loopback peer, and marks the session cookie `Secure` on direct TLS or when
  a loopback proxy sends `X-Forwarded-Proto: https`. nginx overwrites
  `X-Forwarded-For $remote_addr` (append would let a public client choose its
  rate-limit key) and sends `X-Forwarded-Proto $scheme`.
- The chat server becomes an account-backed app: `GET/POST /signup`,
  `/login`, `POST /logout`, accounts/sessions/memberships in atomic
  `<data>/users.json` beside `chat-state.json`, names tied to accounts,
  per-room membership for posting, guests read-only with error `log in to
  post`. The anonymous quick-try with a chosen name and the WS `name` rename
  are dropped because they would let anyone post as any name. Open WebSocket
  connections revalidate the session on every message. A restart keeps
  accounts, sessions and history. The old account UI replaced the plain
  chat; the Wasm page is now a read-only guest reader.
- Limits are explicit in `docs/auth.html` and spec chapter 23: no CSRF token
  beyond SameSite=Lax, no email verification, no password reset or recovery,
  no 2FA, no HTTPS enforcement beyond the TLS flag/trusted proxy headers, no
  multi-process session sharing, in-memory per-process rate limits that reset
  on restart, PBKDF2 is not memory-hard, usernames are enumerable via signup
  409, and there is no account management or moderation.

## D-0069: Non-blocking writes, Origin checking, configurable caps, chat persistence and the deploy story (v0.45.0)

Date: 2026-12-22. Status: accepted. Implemented in `stdlib/http.vel`,
`stdlib/ws.vel`, `stdlib/tls_server.vel`, `stdlib/crypto.vel`,
`compiler/src/io.ts`, `compiler/src/net.ts`, `compiler/src/codegen_c.ts`,
`compiler/src/c_runtime.ts`, `examples/chat-server/main.vel`, `docs/chat.html`,
`docs/ws.html`, `docs/deploy.html`, `examples/chat-server/transcript.txt`,
`deploy/nginx/velith-chat.conf`, `deploy/systemd/velith-chat.service`,
`deploy/Dockerfile`, `scripts/test_ws.mjs`, `scripts/test_persist.mjs`,
`compiler/tests/v045.test.ts` and spec chapter 22.

- **Writes go through an outbound queue.** A broadcast only enqueues wire
  bytes; the poll loop writes them when `net::poll_write` (`POLLOUT`) says the
  socket is writable. TLS peers queue `ts::tls_server_encrypt` ciphertext so
  the TLS record sequence advances even while the queue waits. A partial write
  keeps `WsPeer.out_offset` instead of re-slicing the frame, `ws_flush` runs
  after every decoded message, and a stalled closing peer is dropped after
  300 ms. This replaces v0.44's synchronous write inside the loop, which let
  one non-reading client stall every other connection.
- **The cap stays, but is configurable.** Defaults stay 64 frames / 256 KiB;
  `ws_queue_cap(frames, bytes)` changes them per server. Overflow keeps the
  v0.44 fail-closed behaviour: discard queued data, close `1008` with reason
  `send queue full`, log and drop the slow peer.
- **Origin is checked before the 101.** Default policy is same host name and
  matching localhost; an allowlist adds exact origins, bare hosts or `"*"`.
  Absent Origin is allowed because non-browser clients do not send it. This is
  a browser anti-cross-site policy, not authentication. Refusals are HTTP 403
  before any upgrade, with one log line.
- **Persistence is a versioned JSON file written atomically.** The chat
  example keeps rooms, names and the last 200 messages per room in
  `<data>/chat-state.json`, written to `.tmp` with `io::write_file` then
  renamed with the new `io::rename_file`; a crash never leaves a partial main
  file. `--data`/`VELITH_CHAT_DATA` selects the directory. The generic
  `std/http` server stays stateless. `/healthz` answers JSON status and a live
  connection count on plain and HTTPS.
- **Deploy files are real, transcript rows are honest.** nginx, systemd and
  Docker files are checked into `deploy/`; the capture environment has none of
  those tools and is non-root, so those rows are marked UNVERIFIED with the
  captured `command not found` output. Only the direct Velith HTTPS + curl +
  wss run is claimed as verified.

## D-0068: WebSockets in std/ws, std/http and the Wasm web runtime, plus the chat app (v0.44.0)

Date: 2026-12-22. Status: accepted. Implemented in `stdlib/ws.vel`,
`stdlib/http.vel`, `compiler/src/modules.ts`, `compiler/src/web.ts`,
`compiler/src/checker.ts`, `compiler/src/codegen_wasm.ts`,
`compiler/src/net.ts`, `compiler/src/c_runtime.ts`,
`compiler/src/codegen_c.ts`, `demos/velith.js`,
`examples/chat-server/main.vel`, `demos/chat.vel`, `docs/chat.html`,
`docs/ws.html`, `examples/playground/ws.vel`, `scripts/test_ws.mjs`,
`compiler/tests/v044.test.ts` and spec chapter 21 plus chapters 06/07/13/14/15.

- **One RFC 6455 library, two uses.** `std/ws` owns handshake validation, the
  incremental `Stream` decoder/`feed`, frame writers and the synchronous
  `Client`, so the server upgrade path and `ws::connect` share the same
  rules. Handshake rejections are clear `WsError`/`Err` values and the
  server answers bad upgrades with HTTP 400 + the reason. Frames fail closed
  with the close code first: 1002 protocol error (RSV, masking, control rules,
  fragmentation, bad close payload), 1007 invalid UTF-8, 1009 over the cap
  (default 1 MiB, stream-configurable), 1000 normal.
- **Event-style server handlers.** `server.ws(path, handler)` takes
  `fn(WsConn) -> Unit`; the poll loop invokes it on connect, on each complete
  text/binary message and once on close (`conn.is_closed()`), because a
  blocking per-connection loop would stop the single-threaded server from
  serving other clients. A `WsHub` owns peers, outboxes and streams; `WsConn`
  methods resolve the peer by id, so chat can broadcast to a room. Outboxes
  are capped at 64 frames / 256 KiB (slow client dropped), the server pings
  every 2 s, idle clients close with 1001 after 5 s and the 64-connection cap
  still covers HTTP and WebSocket sockets. Plain flushes use the new
  nonblocking `net::try_write_bytes`; HTTPS flushes use `ts::tls_server_send`.
  Upgrades on HTTPS reuse the same hub code as plain HTTP.
- **Client trust is never bypassed.** `ws::connect` uses `std/tls_client` +
  the shipped CA bundle or `VELITH_CA_BUNDLE`; `connect_with_trust` exists
  only to run the same checks with an explicit local certificate for tests.
  Wasm wss fails with E0401 naming the native-only networking call.
- **Browser closure model.** `web::ws_open` takes four callbacks following
  `web::fetch` rules (live closures, captured state); the loader stores the
  JS socket in a `Map<Int, entry>`, never in Velith memory, and drops every
  closure after use/close and deletes the map entry on close. `on_close`
  takes the code as `Int` to reuse the existing closure glue;
  `on_message` decodes binary as UTF-8 text.
- **Chat as proof, honest on Pages.** The server is one binary with an
  embedded HTML UI plus `/ws`, and `demos/chat.vel` is a Wasm client that
  reads the server URL from the page (default `ws://127.0.0.1:8787/ws`,
  `wss://<host>/ws` on HTTPS). GitHub Pages has no server, so the page shows
  a visible cannot-connect state and the exact two local commands instead of
  failing silently. Room history is memory only (last 200).
- **Limits recorded, not hidden.** No permessage-deflate/extensions, no
  HTTP/2 or HTTP/3, no SSE, no origin checking, single-threaded poll loop with
  the shared 64 cap, no clustering, no auth/persistence, memory-only history
  and one subprotocol only. Self-signed certs are local only.

## D-0067: Keep-alive in std/http, static `velith serve`, path safety and the light-theme code-block fix (v0.43.0)

Date: 2026-12-22. Status: accepted. Implemented in `stdlib/http.vel`,
`stdlib/net.vel`, `compiler/src/net.ts`, `compiler/src/codegen_c.ts`,
`compiler/src/c_runtime.ts`, `compiler/src/serve.ts`,
`compiler/src/cli.ts`, `scripts/test_serve.mjs`, `scripts/check_site.mjs`,
`docs/style.css`, `docs/serve.html`, `examples/serve-site/`,
`docs/assets/serve-local-https.png`, and spec chapter 20 plus chapters
06/07/13/14.

Reason: a folder should become a local website with one command, and a real
local HTTPS site should not open a new TCP/TLS connection for every file.
Before the feature, a real visual bug on the live Pages site made every
`.code-block` a solid black rectangle in light theme.

Visual bug decision: the root cause was CSS cascade specificity:
`.tool-page code` (0,1,1) beat the block rule (0,1,0), so computed code colour
was `rgb(20,20,23)` on `rgb(10,10,13)`. `docs/style.css` now has
`.tool-page .code-block code { color: #E9E6DE }` after the page code rule.
`scripts/check_site.mjs` resolves the static CSS cascade for every page with a
`.code-block`, tests both themes and requires a contrast ratio of at least 4.5
(2129 checks pass). Mobile spacing was tightened with a late
`@media (max-width:520px)` block for cards, hints, notes and code blocks; the
390 px page height dropped from 8291 to 7108 px and page scrollWidth stayed
375 px. Before/after screenshots were taken and looked at.

Keep-alive decision: keep-alive is the default in both `http::server` and
`http::https_server`. Requests are served one after another on one connection
with no pipelining; responses send `connection: keep-alive`, a client
`Connection: close` is honored, and an idle connection closes after 5 s. The
64-connection cap and the plain 503/HTTPS close behavior stay. Responses use
`Content-Length`; a handler that sets `transfer-encoding: chunked` gets
chunked framing, and HEAD gets headers without a body. Malformed requests
return a JSON 400 and log `http: malformed request: ...` or
`https: malformed request: ...`, never a panic. `server_once` and
`https_server_once` keep the old one-request-per-connection path;
`examples/server` uses `server_once` so the v0.34 HTTP transcript and
connection-cap checks stay valid. SIGINT/SIGTERM close open connections and
the listener: the C runtime installs a signal handler on `listen`, `net::poll`
returns early when interrupted, and `std/net::interrupted()` lets both serve
loops shut down cleanly; the Node `velith serve` command tracks sockets and
destroys them on SIGINT/SIGTERM.

Serve decision: `velith serve [dir]` lives in `compiler/src/serve.ts` and runs
on Node's native http/https servers with `keepAliveTimeout = 5000`. It is
native only and rejects `--wasm` / `--target wasm` with `E0401`. Flags:
`--port` 8080, `--host` 127.0.0.1, `--tls`, `--cert`, `--key`, `--index`
index.html, `--no-index`, `--gzip`, `--log` (request logs are on by default,
the flag is accepted explicitly), `--quiet` and `--cors` (off). With `--tls`
and no cert/key it generates `.velith/cert.pem` and `.velith/key.pem` with
`generateSelfSignedCert` from `compiler/src/cert.ts` (same code path as
`velith cert`), reuses both when they already exist, prints the leaf SHA-256
computed from the certificate DER and the exact `curl --cacert .velith/cert.pem
https://localhost:<port>/` line. Paths are refused before touching the
filesystem for non-`/` targets, literal or encoded `..`, encoded slashes
`%2f`/`%5c`, NUL/`%00`, backslashes, invalid percent-encoding, and symlinks
whose real path escapes the root; the response is 400 with a clear message.
Directory listings are not implemented; directory requests use `--index` or
return 404 with the site's `404.html`. Responses carry MIME types for the
listed static types, ETag and Last-Modified, 304 for If-None-Match or
If-Modified-Since, HEAD without a body, single Range 206/416, 405 for other
methods, and OPTIONS 204 only with `--cors`. Gzip is applied only with
`--gzip`, only for compressible types, only when the client accepts gzip,
never for ranges, with `Vary: Accept-Encoding`, and the log records the saved
bytes; log lines contain method, path (query stripped), status, bytes,
duration and `tls=yes|no`, with no headers or query values.

Verification decision: `scripts/test_serve.mjs` (`npm run test:serve`, in
`npm test`) uses real child `velith serve` processes on loopback and real Node
http/https clients: **127 checks, 0 failed**, including keep-alive reuse on one
socket (same client port and reused socket), generated TLS certificate and
matching leaf fingerprint, HTTPS keep-alive, raw/encoded traversal attempts
and an escaping symlink, gzip on/off/ranges/non-compressible types, the 5 s
idle timeout and SIGINT closing an open connection. `examples/serve-site/`
holds the real site and `transcript.txt` (2026-12-22: start log, curl -sv
showing ALPN http/1.1 and keep-alive, curl -I 304, curl -r 0-99 206, traversal
400, gzip 1448->781 46% saved, SIGINT shutdown); the browser screenshot
`docs/assets/serve-local-https.png` was captured from the real HTTPS server
through the preview-port proxy and viewed. Existing `test:http` (97
assertions) and `test:httpsserver` (66 checks) still pass; a real TLS 1.3
curl session reused one connection for two requests and SIGINT shut the
HTTPS server down cleanly. Honest limits: not verified in CI because the
token lacks workflow scope; Windows/macOS builds were not run; self-signed
certificates stay local; the v0.41 badssl alert-40 caveat remains (badssl.com
refuses TLS 1.3 before ServerHello, so those rows prove handshake refusal,
not certificate rejection). `velith serve` is local-only: no ACME, HTTP/2,
compression for ranges, caching proxy, virtual hosts, CGI, process manager,
directory listing or auth, and its single-threaded event loop means one slow
client can hold the loop.

## D-0066: HTTPS server, TLS 1.3 server, signing and local certificates (v0.42.0)

Date: 2026-12-22. Status: accepted. Implemented in `stdlib/sig.vel`,
`stdlib/tls_server.vel`, `stdlib/http.vel`, `compiler/src/cert.ts`,
`compiler/src/cli.ts`, `compiler/src/modules.ts`, `compiler/src/analysis.ts`,
`scripts/test_sig.mjs`, `scripts/test_tls_server.mjs`,
`examples/https-server/`, `docs/https-server.html`, `docs/https.html`,
`docs/tls.html`, `docs/index.html`, and spec chapters 06/07/13/14 plus new
chapter 15.

Reason: v0.41 made Velith fetch HTTPS but not serve it. v0.42 closes the loop
with a local-only self-signed certificate tool, real signing/private-key
handling in `std/sig`, a strict TLS 1.3 server, and HTTPS in `std/http`, while
keeping certificate checks mandatory and stating exactly what is local-only.

Signing decision: implement Ed25519 (RFC 8032) and deterministic ECDSA P-256
(RFC 6979, SHA-256) signing in pure Velith and parse PKCS#8/SEC1 PEM/DER
private keys for Ed25519 and EC P-256. RSA PKCS#1 v1.5 SHA-256 signing was
optional this turn and is not implemented: RSA private keys are refused with
a clear Err, and `std/tls_server` only offers 0x0403 or 0x0807 matching the
loaded key, never RSA schemes 0x0401/0x0804. Before any handshake,
`private_key_matches_public` compares the loaded key's public key against the
certificate SPKI and fails up front.

Certificate decision: `velith cert` / `velith cert self-signed` is a compiler
command using Node crypto and hand-built X.509 DER, not an external openssl
shell-out. Defaults are `cert.pem`/`key.pem`, P-256, CN=localhost, SANs
localhost/127.0.0.1/::1 plus repeatable `--host`, 30 days, random serial,
CA:false, digitalSignature, serverAuth. Existing files need `--force`; the
key is written mode 0600 and the leaf SHA-256 fingerprint is printed. Wildcard
and invalid host names are refused. This is self-signed localhost tooling,
not a CA, not ACME, not wildcard issuance, and other machines do not trust it.

TLS server decision: `std/tls_server.vel` is native-only over blocking
`std/net`, mirroring `std/tls_client` strictness: strict ClientHello parse,
session-id echo, X25519 and P-256 key shares with HelloRetryRequest, suite
0x1301 only, ALPN http/1.1 only when offered, SNI optional, offered and
signable schemes only, client Finished verified, app data both ways,
close_notify, KeyUpdate send/receive, and fail-closed MAC/order/duplicate/
plaintext-after-ServerHello (compatibility CCS allowed)/oversize and
post-handshake renegotiation. The server sends the leaf certificate only (no
OCSP stapling, no chain beyond the loaded PEM, no session resumption/PSK).

HTTPS server decision: keep the plain `http::server` shape with
`HttpsServer`, `https_server(host, port, cert_path, key_path)` + `.route(...)`
+ `.serve()`, plus `https_serve`/`https_serve_on` convenience wrappers. The
poll loop reuses the same HTTP parser/response serializer, 64-connection cap
(over-cap connections close before handshake) and 5 s read timeout. The HTTPS
path is native only and Wasm builds still fail with E0401 naming the
native-only call. Method chaining `.route().serve()` is not supported by the
language; use `let` and method statements.

Verification decision: `scripts/test_tls_server.mjs`
(`npm run test:httpsserver`, 66 checks) uses real Node `tls.connect` clients
against real Velith TLS servers. KeyUpdate and renegotiation records are
crafted from Node's keylog client traffic secret and encrypted with real
TLS 1.3 keys; tampered Finished flips real Finished bytes via a relay and the
check proves no HTTP response arrives. `scripts/test_sig.mjs` runs 321 checks
with RFC 8032 vectors 1/2, RFC 6979 P-256 vectors, roundtrips and key parsing.
`examples/https-server/transcript.txt` is real output captured on 2026-12-22:
curl -v over TLS 1.3 with subject/fingerprint/200/body, a Node client second
request, and a different-CA curl refusal (exit 60). `docs/https-server.html`
links the three commands, per-OS trust instructions and the honest NOT list:
not public hosting, no ACME/Let's Encrypt, no client certs, no HTTP/2, no
session resumption, no OCSP stapling, no wildcard issuance, no RSA signing;
self-signed means other machines will not trust it. Not verified this turn:
CI push (token lacks workflow scope), Windows/macOS builds. The v0.41 badssl
caveat remains: badssl.com refuses TLS 1.3 with alert 40 before ServerHello,
so live badssl rows prove handshake refusal, not certificate rejection.

## D-0065: HTTPS in std/http, shipped CA bundle and TLS client gaps (v0.41.0)

Date: 2026-12-22. Status: accepted. Implemented in `stdlib/http.vel`,
`stdlib/tls_client.vel`, `stdlib/tls.vel`, `stdlib/sig.vel`, `stdlib/x509.vel`,
`stdlib/ca-bundle.pem`, `scripts/update_ca_bundle.mjs`,
`scripts/test_https.mjs`, `scripts/test_tls_client.mjs`,
`examples/https-get/main.vel`, `examples/https-get/transcript.txt`,
`docs/https.html`, `docs/tls.html`, `docs/crypto.html`, `docs/index.html`,
`compiler/src/cli.ts`, and spec chapters 06/07/13/14.

Reason: v0.40 proved a TLS 1.3 client against local servers, but could not
reach a public website and had gaps that public servers hit. v0.41 connects it
to HTTP in `std/http` and closes those gaps while keeping the trust store
replaceable and certificate checks mandatory.

The HTTPS client in `std/http` is native only: it splits the URL into
host/port/path, dials with `std/tls_client`, writes an HTTP/1.1 request and
decodes the response (Content-Length, chunked, close-delimited). Request
headers/body, Host with non-default ports, redirects with method rules and a
limit, caps and timeout are enforced, and every failure returns a clear
`https:` `Err`. `https_get(url, trust_store_pem_or_path)` and
`https_get_default(url)` are the main entry points; `https_request`/`https_post`
and option builders cover POST and tuning; `https_with_pin`/`https_get_pinned`
add SPKI or certificate SHA-256 pinning on top of normal verification.

Trust store decision: ship `stdlib/ca-bundle.pem` (113 certs from
`https://curl.se/ca/cacert.pem`, Mozilla CA data `Thu Dec 3 04:12:02 2026
GMT`, fetched 2026-12-22), generated by `scripts/update_ca_bundle.mjs` with
source/date/count in the header. No roots exist in source. The caller can
replace the file, set `VELITH_CA_BUNDLE`, or pass PEM text/path; an empty
store is refused before any connection. There is no option to disable
certificate checks. HTTP downgrade redirects are refused.

TLS decisions: add P-256 `key_share` so a secp256r1 HelloRetryRequest works,
using `std/sig::p256_ecdh`; process server KeyUpdate and rotate traffic keys
(send a response update when requested); expose `tls_client_key_update`; add
automatic rekeying at 2^20 records by default and before the AES-GCM per-key
limit (RFC 8446 section 5.5). Unoffered groups/schemes/suites/versions fail
closed. `std/tls::update_traffic_secret` and `record_state_rotate` add the
rotation primitive without changing `RecordState` fields. `std/x509` adds
P-384 ECDSA SHA-384/512 certificate verification and SPKI DER because public
chains (example.com, api.github.com) need P-384 intermediates/roots; TLS key
exchange remains X25519/P-256. Trust-store loading skips unsupported PEM
blocks instead of failing the bundle, and chain verification retries with
trailing server-supplied certs trimmed for extra cross-signed roots.

Verification: `scripts/test_tls_client.mjs` now runs 252 checks including
P-256 HRR, unsupported/duplicate HRR group, KeyUpdate, auto rekey and hashes.
`scripts/test_https.mjs` (`npm run test:https`, native only, skip flags/env)
runs live positives (example.com, api.github.com JSON, chunked, redirect
chain), pin/empty-trust/downgrade checks and badssl.com refusals, printing a
table of URL, suite/group, cert subject, chain length, result, bytes and time.
`examples/https-get` has a real committed transcript with two public sites,
three badssl refusals and a pin mismatch. Honest caveat: badssl.com refuses
TLS 1.3 with alert 40 before ServerHello on 2026-12-22, so live refusals stop
at the handshake; certificate-specific refusals with TLS 1.3 servers are
covered by local Node interop tests. `docs/https.html` lists what is still
missing: no HTTP/2, no P-384/P-521 TLS key exchange, no revocation, no IPv6
host names, no proxy support and no cookie jar.

## D-0064: Real TLS 1.3 client in std/tls_client over std/net (v0.40.0)

Date: 2026-12-22. Status: accepted. Implemented in `stdlib/tls_client.vel`,
`stdlib/net.vel` support through `compiler/src/net.ts`, `c_runtime.ts`,
`codegen_c.ts`, `codegen_wasm.ts`, `compiler/src/modules.ts`,
`compiler/src/analysis.ts`, `scripts/test_tls_client.mjs`,
`examples/tls-client/transcript.txt`, `docs/tls.html`, `docs/crypto.html`,
`docs/signatures.html`, `docs/index.html`, and spec chapters 06/07/13/14.

Reason: v0.37-v0.39 produced a handshake layer, signature verification and
X.509 parsing, but the state machine kept Certificate/CertificateVerify
opaque and had no network code. v0.40 connects them into the first real TLS
1.3 client while keeping the safety properties visible and testable.

The client offers only TLS 1.3, `TLS_AES_128_GCM_SHA256`, X25519 key_share,
SNI for DNS names, ALPN `http/1.1` and the signature schemes `std/sig` can
verify (0x0403, 0x0807, 0x0804, 0x0401). It fails closed on unoffered
version/suite/group/scheme, missing/duplicate/out-of-order messages, changed
ServerHello/transcript, bad record MAC, unexpected plaintext, alerts,
truncation, wrong lengths and oversized records. Certificate verification is
mandatory via `std/x509` against a caller PEM/DER trust store with hostname/IP
matching, caller time + skew and leaf-key checks; CertificateVerify uses
`std/sig::verify_dispatched` over `server_certificate_verify_input`; server
Finished is verified before client Finished is sent. X25519 HRR is supported;
other HRR groups and KeyUpdate return clear Errs. `std/net` gains byte-safe
`read_bytes`/`write_all_bytes` because the existing C-string-based `read`/
`write` corrupt NUL bytes in TLS records. Wasm remains unsupported for
networking with E0401 telling the user TLS networking needs the native target.

The interop test (`npm run test:tlsclient`, 152 checks) uses real Node
`tls.createServer` TLS 1.3 servers on 127.0.0.1 with fresh OpenSSL test
chains (RSA-PSS, ECDSA P-256, Ed25519, IPv4 SAN, DER trust store) and checks
required failure cases including a relay that tampers the encrypted
Certificate record. Not covered: public internet servers, `https://` in
`std/http`, CRL/OCSP revocation, P-384/P-521 or SHA-384/512 TLS schemes,
KeyUpdate rotation, PSK/0-RTT and client certificates.

## D-0063: X.509 certificates in std/x509 and scroll-box table guard (v0.39.0)

Date: 2026-12-22. Status: accepted. Implemented in `stdlib/x509.vel`,
`stdlib/crypto.vel`, `stdlib/sig.vel`, `testdata/x509/`,
`scripts/test_x509.mjs`, `scripts/check_site.mjs`, `docs/style.css`,
`docs/signatures.html`, `docs/design-system.html`, `docs/tls.html`,
`docs/crypto.html`, `docs/index.html`, `compiler/src/modules.ts`,
`compiler/src/analysis.ts`, `compiler/tests/v039.test.ts`, and spec chapters
06, 07, 13 and 14.

- **One module, `std::x509`, not separate ASN.1 and X.509 modules:**
  `stdlib/x509.vel` contains the strict DER reader, X.509 parser, hostname/IP
  matching, validity, signature checks, chain verification and PEM/DER
  trust-store loader. It imports `std::crypto` and `std::sig` only, so it
  compiles on native C and Wasm and needs no clock or network. The module is
  registered in `STDLIB_NAMES`, `KNOWN_MODULES` and the stdlib source loop.
- **Strict DER, no panics:** only definite-length TLV is accepted; indefinite
  lengths, non-minimal lengths and tags, leading-zero long lengths, lengths
  below 128 in long form, overruns, trailing bytes and nesting beyond 16 are
  typed `Result::Err` values. Integers, booleans, OIDs, UTCTime (YYMMDDHHMMSSZ,
  1950-2069 rule) and GeneralizedTime (YYYYMMDDHHMMSSZ) are validated
  strictly; no malformed input panics the parser.
- **Certificate scope:** version, serial, inner and outer signature algorithm
  OID/name, raw issuer/subject DER bytes (byte equality for chain matching),
  validity, SPKI (RSA with NULL params, EC P-256 prime256v1 only, Ed25519),
  basicConstraints (CA, pathLen), keyUsage (up to 9 bits, minimal trailing
  zeros), EKU serverAuth, SAN dNSName/iPAddress only (other GeneralName tags
  rejected), SKI and AKI. Unknown critical extensions are rejected; unknown
  non-critical extensions are ignored. Raw TBS bytes are retained.
- **Certificate signatures go through std/sig:** the TBS algorithm selects the
  check and the outer algorithm must equal the inner one. Supported: RSA
  PKCS#1 v1.5 SHA-256/384/512 on 2048+ bit moduli, ECDSA P-256 SHA-256 and
  Ed25519. SHA-384 was added to `std/crypto` (SHA-512 compression with the
  SHA-384 IV, 48-byte output, FIPS 180-4 vectors), and `std/sig` gained
  `rsa_pkcs1_verify_sha384`/`rsa_pkcs1_verify_sha512`. P-384/P-521, ECDSA
  SHA-384/512, RSA-PSS certificate signatures and SHA-1 are unsupported and
  rejected.
- **Hostname policy is stated and strict:** ASCII only; non-ASCII IDNA names
  are rejected and ASCII A-labels (`xn--...`) are matched as raw bytes. Exact
  match or one left-most whole-label wildcard only (`*.example.com`); partial
  labels (`f*.example.com`), `*.*`, multi-label wildcards and wildcard suffixes
  with fewer than two labels (`*.com`) never match; hostname input with a
  wildcard is an error. There is no CN fallback at all: a certificate without
  a dNSName SAN never matches a hostname. iPAddress SAN entries must be 4 or
  16 bytes and are compared exactly; malformed SAN entries reject the
  certificate.
- **Validity and time:** `certificate_valid_at(cert, unix_time, skew_seconds)`
  takes caller-supplied Unix seconds and explicit non-negative skew, returning
  `Err` for not-yet-valid, expired or negative skew. No hidden clock call.
- **Chain and trust:** input chain is leaf first, max 8 certificates, no loops.
  Issuer/subject must match by DER bytes; every issuer must be a CA; the leaf
  must not be a CA; pathLenConstraint counts the CA certificates below an
  issuer; every link signature is checked; a self-issued trust anchor's
  self-signature is also checked. The final certificate must be byte-identical
  to a certificate in the caller's trust store; there are no hardcoded roots
  and no accept-anything path. Issuer candidates from the trust store are
  filtered by AKI/SKI when both are present (mismatch skipped, match tried
  first) and otherwise tried in order; only a candidate whose signature
  verifies is appended. `verify_server_certificate` additionally requires
  leaf keyUsage digitalSignature (when present), EKU serverAuth (when present)
  and a hostname match.
- **Trust store loading:** PEM bundle splitting handles multiple CERTIFICATE
  blocks, CRLF, comments and rejects bad base64, unmatched/nested markers,
  unsupported PEM blocks, no blocks or malformed DER. DER loading accepts one
  or concatenated DER certificates and rejects trailing garbage. Empty stores
  are errors.
- **Committed testdata:** `testdata/x509/generate.sh` builds the OpenSSL test
  PKI (RSA chain, ECDSA P-256 chain, Ed25519 chain, RSA SHA-384/512 chains,
  wildcard, partial-wildcard, CN-only, client-EKU, CA-leaf, pathlen, non-CA
  issuer and RSA-1024 fixtures) and DER copies; three real public roots (ISRG
  Root X1, GTS Root R1, DigiCert Global Root G2) are committed as PEM and DER
  from Node's bundled root store. `scripts/test_x509.mjs` embeds them into the
  generated native and Wasm programs (313 checks) with a fixed test time of
  2027-01-01T00:00:00Z.
- **Phone-width tables:** `.table-wrap` gets the same scroll box as
  `.money-table-wrap` (overflow-x/y auto, custom scrollbar, focus-visible
  ring, min-width 0, max-width 100%), signatures tables become focusable
  labelled regions, and the design-system durations table is wrapped.
  `scripts/check_site.mjs` now requires every static `<table>` to sit inside a
  horizontally scrolling wrapper and reports explicit fixed widths over
  390 px. A real browser check at 390 px confirmed clientWidth 375 ==
  scrollWidth 375 on signatures, tls, crypto and money pages.
- **Still next:** wire std/x509 and std/sig into the TLS handshake state
  machine over std/net (next turn); CRL/OCSP, P-384/P-521, ECDSA SHA-384/512,
  name constraints, Certificate Transparency, KeyUpdate/usage limits, P-256
  key_share wiring, socket interop and `https://` in `std/http` remain open.
  Not safe to connect anywhere yet; CI workflow push remains blocked by token
  scope.

## D-0062: Public-key signatures, SHA-512 and CertificateVerify input (v0.38.0)

Date: 2026-12-22. Status: accepted. Implemented in `stdlib/sig.vel`,
`stdlib/crypto.vel`, `stdlib/tls.vel`, `scripts/sig_vectors.mjs`,
`scripts/test_sig.mjs`, `docs/signatures.html`, `docs/tls.html`,
`docs/crypto.html`, `docs/index.html`, `scripts/check_demos.mjs`,
`scripts/built_data.mjs`, `compiler/src/modules.ts`,
`compiler/src/analysis.ts`, `compiler/tests/v038.test.ts`, and spec chapters
06, 07, 13 and 14.

- **A new pure module, named `std::sig`:** `stdlib/sig.vel` is imported as
  `import std::sig as s` and registered in the compiler stdlib module list,
  analysis source list and loader metadata. It imports `std::crypto` and uses
  no native built-ins, network or time, so every verification runs on native C
  and Wasm. Signing is deliberately not implemented; TLS clients only verify.
  Certificate and CertificateVerify payloads in `std/tls` stay opaque.
- **Big integers are correctness-first:** values are little-endian base-2^16
  limbs (`List<Int>`) with Montgomery multiplication and inversion for odd
  moduli (P-256 p and n, Ed25519 p and L, RSA odd n). Montgomery conversion is
  computed with an explicit R^2 mod n rather than relying on 64-bit literals.
  The code is not constant-time; it is for public verification and P-256 ECDH
  test vectors only, not for private-key operations against an attacker who
  can measure time.
- **SHA-512 represents 64-bit words as two 32-bit halves:** `U64 { hi, lo }`
  avoids Velith Int overflow, and the compression, padding and HMAC follow
  FIPS 180-4 and RFC 2104/4231. Ed25519 uses SHA-512 from `std/crypto`.
- **Ed25519 is strict RFC 8032 section 5.1.7 verification:** malformed
  lengths, non-canonical public keys or R, off-curve points, S >= L and
  small-order public keys or R return a typed `Err("sig: ...")`; a well-formed
  signature over the wrong message returns `Ok(false)`. Rejecting small-order
  keys and R is stricter than some implementations and matches the published
  bad vectors the RFC lists.
- **P-256 validation and ECDSA forms:** public keys are 65-byte uncompressed
  points starting 0x04 with x and y below p and on the curve; infinity and
  off-curve points are rejected, and private scalars must be in 1..n-1.
  ECDSA accepts strict DER (when the bytes start 0x30 and length >= 8) or a
  raw 64-byte r||s; the explicit `_rs` function rejects non-64-byte input.
  DER rejects bad tags, non-minimal or negative INTEGERs, long-form SEQUENCE
  length and trailing bytes; r and s must be in 1..n-1. `List<Int>` is built
  by appending, since Velith has no index assignment.
- **RSA policies and the RFC 8448 conflict:** RSA-PSS with SHA-256 requires
  salt length 32 (the explicit `_salt` function rejects any other length);
  PKCS#1 v1.5 checks the SHA-256 DigestInfo and exact padding. Odd moduli
  below 2048 bits, even moduli, exponents below 3 or even, and signatures
  whose representative is >= n are rejected. The RFC 8448 section 3
  certificate has a 1024-bit RSA key and its CertificateVerify is scheme
  0x0804 (`rsa_pss_rsae_sha256`, not 0x0807). The default verifier and
  `verify_dispatched` reject that certificate by policy; a test-only
  `rsa_pss_verify_sha256_min_bits(..., 1024)` proves the RFC signature against
  the RFC certificate key so the integration is still tested. The certificate
  modulus is extracted by a narrow helper inside the test harness; it is not
  a certificate parser.
- **Shared dispatch:** `PublicKey` is an enum over Ed25519 bytes, P-256 bytes
  and RSA modulus/exponent; constructors validate key encodings. The allow-list
  is 0x0403, 0x0807, 0x0804, 0x0809 and 0x0401; any other code point or a
  key type that does not match the scheme returns a typed error before
  verification. `verify_dispatched(scheme, public_key, signed_bytes,
  signature)` takes the signature as an explicit fourth parameter (the task
  wording listed three inputs) because a verifier obviously needs the
  signature bytes.
- **CertificateVerify input lives in std/tls:** `certificate_verify_input`,
  `server_certificate_verify_input` and `client_certificate_verify_input`
  build 64 spaces, the exact RFC 8446 context string, one 0x00 and the 32-byte
  transcript hash; other hash lengths return an error. The helper does not
  parse certificates or perform verification.
- **Tests and docs are separate and count honestly:** `npm run test:sig` runs
  the generated native and Wasm programs (124 outputs each, 249 checks) and a
  small timing program; RSA is not skipped on Wasm. `docs/signatures.html`
  reports measured single-run timings, not benchmarks. `test_crypto` keeps
  207 checks (SHA-512/HMAC vectors are in `test_sig`) and `test_tls` keeps
  181.
- **Still next:** X.509 certificate parsing, chain validation and a trust store
  come in the next turn, then the handshake state machine can call the
  verifier. No network, no TLS client, no `https://` in `std/http` yet; this
  is not safe to connect anywhere.

## D-0061: TLS 1.3 handshake layer, fail-closed records and nowrap-label guard (v0.37.0)

Date: 2026-12-22. Status: accepted. Implemented in `stdlib/tls.vel`,
`scripts/test_tls.mjs`, `scripts/rfc8448_vectors.mjs`, `docs/tls.html`,
`docs/crypto.html`, `docs/index.html`, `docs/style.css`,
`scripts/check_site.mjs`, `scripts/check_demos.mjs`, `scripts/built_data.mjs`,
`compiler/src/modules.ts`, `compiler/src/analysis.ts`,
`compiler/tests/v037.test.ts`, and spec chapters 06, 07, 13 and 14.

- **The handshake layer is a separate pure module, not a socket client:**
  `stdlib/tls.vel` imports `std::crypto` and adds TLS 1.3 record, key
  schedule, codec and transcript functions. It has no net, io or time calls, so
  it compiles on native C and Wasm and tests need no network. `std::crypto`
  primitives stay unchanged. Only TLS_AES_128_GCM_SHA256 with SHA-256 is
  implemented; the AEAD key and IV lengths are fixed at 16 and 12 bytes.
- **Records fail closed and never wrap silently:** `record_state` keeps a
  per-direction sequence counter in a one-element list so struct copies share
  the cell. The counter increments only after a successful encrypt/decrypt, so
  a failed tag leaves it unchanged and the caller cannot retry on the same
  state. The Velith Int limit (2^63 - 1) is the cap: at or above it the record
  functions return `Err("tls: record sequence number exhausted")`, because
  Velith has no 64-bit unsigned type and wrapping is forbidden. AES-GCM
  decryption verifies the tag in constant time before padding or inner-type
  parsing; a failure returns `Err("tls: record authentication failed")` with no
  plaintext. AES-GCM per-key usage limits (2^24.5 full-size records) and
  KeyUpdate key rotation are deliberately left out and documented as missing.
- **HelloRetryRequest is a transcript and message special case:** HRR is
  detected by the ServerHello random magic value; the transcript helper
  replaces ClientHello1 with `fe 00 00 20 || SHA-256(ClientHello1)` and then
  appends HRR, ClientHello2 and ServerHello2. RFC 8448 section 5 switches the
  key exchange to secp256r1. P-256 ECDH arithmetic is not implemented: the
  key_share codecs handle secp256r1 as structure, and the HRR test supplies
  the RFC's published ECDHE shared secret. This is listed in `docs/tls.html`
  as not covered rather than claimed.
- **Certificate and CertificateVerify stay opaque on purpose:** the message
  codecs check framing and lengths only. There is no ASN.1/DER parser, host
  name matching, chain validation, trust store, or Ed25519/ECDSA/RSA-PSS
  verification. The page and spec state plainly that the library is not safe
  to connect anywhere and `std/http` still has no `https://`.
- **RFC 8448 vectors are hard-coded from the RFC:** `scripts/rfc8448_vectors.mjs`
  holds the published hex from sections 3 and 5; `scripts/test_tls.mjs` builds
  a Velith program that re-derives every secret and record and compares
  181 checks. The only Node crypto use in the test is the published wrapper
  constant for `message_hash` (`fe000020` plus SHA-256 of ClientHello1),
  whose hash is hard-coded after checking against the RFC trace. A wrong
  implementation exits 1.
- **Nowrap labels must wrap on narrow screens:** `.tool-head .label` keeps
  `white-space: nowrap` on desktop but wraps below 620 px
  (`white-space: normal; overflow-wrap: anywhere; max-width: 100%`), and the
  crypto TLS label is shortened to "TLS 1.3: handshake layer and limits".
  `scripts/check_site.mjs` scans every `white-space: nowrap` CSS rule that
  targets `.label` or `.meta`, requires a narrow-width media rule with
  `white-space: normal`, `overflow-wrap: anywhere` and `max-width: 100%`,
  and fails any page with a nowrap label/meta longer than 40 characters that
  has no such override. The check count includes these new rules.

## D-0060: X25519, AES-GCM, HKDF, PBKDF2, PBKDF2 demo record and phone-width wrap (v0.36.0)

Date: 2026-12-22. Status: accepted. Implemented in `stdlib/crypto.vel`,
`scripts/test_crypto.mjs`, `demos/crypto.vel`, `examples/crypto/main.vel`,
`examples/crypto/transcript.txt`, `docs/crypto.html`, `docs/style.css`,
`scripts/check_site.mjs`, `scripts/check_demos.mjs`, `scripts/built_data.mjs`,
`compiler/tests/v035.test.ts`, `compiler/tests/v036.test.ts`, and spec
chapters 06, 07, 13 and 14.

- **X25519 is pure Velith over 16 little-endian 16-bit limbs:**
  `x25519_public(private_key)` and `x25519_shared(private_key, peer_public)`
  accept exactly 32-byte `List<Int>` keys, clamp the scalar
  (`k[0] -= k[0] % 8`, `k[31] = k[31] % 64 + 64`), clear the top bit of u,
  run the RFC 7748 Montgomery ladder with a24 = 121665 and invert z by
  square-and-multiply with exponent p-2. Velith has no bitwise operators, so
  XOR and bit extraction use `xor32`, division and small power-of-two helpers;
  16-bit limbs keep products below the exact-integer range. Peer keys whose
  shared secret is all zeros (the low-order points, including all-zero and
  u = 1) are rejected with `Err("x25519: low-order point rejected (shared
  secret is all zeros)")` so callers cannot accidentally use a small-subgroup
  secret. Wrong key lengths have clear errors.
- **AES-GCM shares one encrypt-only path for AES-128 and AES-256:**
  `aes_gcm_encrypt`/`aes_gcm_decrypt` take a 16- or 32-byte key, a 12-byte
  nonce, arbitrary plaintext/ciphertext and additional authenticated data;
  `aes128_gcm_*` and `aes256_gcm_*` wrappers enforce the key length. Because
  GCM decryption uses CTR mode, only the AES forward cipher (S-box, key
  expansion for 4 or 8 words, ShiftRows, MixColumns) is needed. GHASH is the
  bit-by-bit GF(2^128) multiply with R = 0xE1||0^120; J0 is nonce||0^31||1 and
  inc32 increments the last four bytes. Encrypt returns ciphertext||tag(16);
  decrypt splits the last 16 bytes, recomputes the tag, compares with
  `constant_time_eq` and returns `Err("aes-gcm: authentication failed")` with
  no plaintext on any change. Key, nonce and short-ciphertext errors are
  explicit. No bitwise operators are used: `xtime` and `mul3` use arithmetic
  and `byte_xor`.
- **HKDF and PBKDF2 are small pure wrappers over `hmac_sha256`:**
  `hkdf_extract(salt, ikm)` uses 32 zero bytes for an empty salt;
  `hkdf_expand(prk, info, length)` rejects negative lengths and lengths over
  255*32 = 8160; `hkdf_sha256` combines them. `pbkdf2_hmac_sha256(password,
  salt, iterations, length)` implements RKCS 8018 PBKDF2 with HMAC-SHA256,
  rejects iterations < 1, negative length and length over 1024 bytes, and
  accepts length 0. Lists are shared handles and Velith has no `xs[i] = v`,
  so element updates use a small `list_set` helper (`remove_at` + `insert`),
  matching existing demos.
- **Published vectors are hard-coded, not derived:** `scripts/test_crypto.mjs`
  now has 207 assertions on native and Wasm. It adds RFC 7748 section 5.2
  X25519 vectors and section 6.1 Alice/Bob public keys and shared secret,
  low-order rejection for all-zero and u = 1 peer keys, wrong key lengths;
  NIST SP 800-38D AES-128-GCM test cases 1-4 and AES-256-GCM cases 13-16
  (encrypt and decrypt round-trip, AAD in TC4/TC16, empty plaintext in
  TC1/TC13), tampered tag, tampered ciphertext, wrong AAD, wrong nonce and
  short ciphertext failures; RFC 5869 HKDF-SHA256 cases 1, 2 and 3 plus
  length errors; RFC 7914 PBKDF2-HMAC-SHA256 `passwd`/`salt` c=1 dkLen=64
  plus iteration/length errors; and the new demo values. A wrong
  implementation exits 1, and `npm test` runs it.
- **Password demo moves to PBKDF2 honestly:** the hand-rolled 1000-round
  SHA-256 loop is removed from `demos/crypto.vel` and
  `examples/crypto/main.vel`. The record is now
  `velith-pbkdf2-sha256$2000$salt_hex$hash_hex` (32-byte output, constant-time
  verify), with 2000 iterations chosen so the browser demo stays responsive
  (about 0.34 s per 1000 iterations in Wasm) while being a real PBKDF2
  construction. The page states that 2000 iterations is a demo cost and not
  password-grade like Argon2; the old v0.35 `velith-sha256$1000$...` format is
  documented as legacy and is not accepted by verify. `examples/crypto/transcript.txt`
  records a real native run with an OS salt; fixed demo values are asserted
  by `test:crypto` and `check_demos.mjs`.
- **TLS status is explicit, not implied:** `docs/crypto.html` lists what is
  in place (X25519, AES-128/256-GCM, HKDF-SHA256, SHA-256/HMAC, random_bytes)
  and what a TLS 1.3 client still needs: record layer (framing, content types,
  sequence numbers/nonces, alerts, close_notify), handshake messages and key
  schedule labels, certificate parsing and chain validation, public-key
  signature verification (Ed25519/ECDSA/RSA-PSS), and interop plus failure
  tests over `std/net`. It says plainly that Velith has no TLS client and
  `std/http` cannot do HTTPS; no TLS support is claimed.
- **Phone-width overflow fixed at the source:** `docs/style.css` adds
  `overflow-wrap: anywhere`/`word-break: break-all` and `max-width: 100%` to
  `.tool-page code`, `.crypto-output`, `.app-hint`, `.app-notes`,
  `.money-detail` and `.tool-page pre`, plus `min-width: 0` on grid children,
  so long hex and record strings break inside their card at 390 px without
  changing the desktop look. `docs/crypto.html` outputs use the
  `crypto-output` class. `scripts/check_site.mjs` fails the build if the wrap
  rules or classes are missing, or if a 40+ character unbreakable token
  appears outside code/pre/table on any docs page. Static site checks pass;
  visual 390 px verification in a real browser was not available in this
  environment.

## D-0059: std/crypto, List<Int> bytes, published vectors and honest limits (v0.35.0)

Date: 2026-12-22. Status: accepted. Implemented in `stdlib/crypto.vel`,
`compiler/src/crypto.ts`, `compiler/src/modules.ts`, `compiler/src/checker.ts`,
`compiler/src/ir_builder.ts`, `compiler/src/codegen_c.ts`,
`compiler/src/codegen_wasm.ts`, `compiler/src/c_runtime.ts`,
`compiler/src/analysis.ts`, `scripts/test_crypto.mjs`, `demos/crypto.vel`,
`examples/crypto/`, `docs/crypto.html`, `scripts/built_data.mjs`,
`scripts/check_demos.mjs`, `compiler/tests/v035.test.ts`, and spec chapters
06, 07, 13 and 14.

- **Byte type is `List<Int>` with values 0..255, not a new struct:** Velith
  `String` is UTF-8 text and the language has no raw byte-string type. A
  `List<Int>` already exists on C and Wasm, carries NUL and high bytes
  safely, needs no new compiler type or runtime layout, and lets
  `random_bytes` return raw bytes without a UTF-8 conversion. The cost is
  that callers document and keep values in 0..255; `bytes_from_string`
  converts text. A dedicated `Bytes` type can still be added later without
  changing the algorithms.
- **Pure Velith where possible:** SHA-256, HMAC-SHA256, `constant_time_eq`,
  base64, hex and `bytes_from_string` live in `stdlib/crypto.vel` and run on
  both C and Wasm. Velith has no bitwise operators, so the implementation
  uses explicit arithmetic helpers (`rotr*`, `xor32`, `ch32`, `maj32`,
  division/modulo); this is slower than native bit operations but simple and
  portable. The Wasm demo still hashes 1000 rounds quickly in a browser.
- **`random_bytes` is a native-only compiler builtin:** `compiler/src/crypto.ts`
  defines its metadata, the stdlib `crypto` module injects it, and
  `vel_crypto_random_bytes` in `compiler/src/c_runtime.ts` reads
  `/dev/urandom` with a 1 MiB cap and a clear error for negative sizes. Like
  `std/net`, `import std::crypto` compiles on Wasm and all pure functions run
  there, while a real `random_bytes` call gives E0401. This keeps the import
  usable for hashing/signing in browsers without pretending there is a random
  source.
- **Correctness is proved against published vectors, not itself:**
  `scripts/test_crypto.mjs` hard-codes published FIPS 180-4 SHA-256 vectors
  (empty, `"abc"`, 448-bit and 896-bit), RFC 4231 HMAC-SHA256 cases 1, 2, 3,
  4, 6 and 7, RFC 4648 base64 vectors (padded encode, padded and unpadded
  decode) and hex vectors, plus exact error messages for bad base64/hex input,
  `constant_time_eq`, native `random_bytes` behavior and demo values. It runs
  the vector program natively and as Wasm (111 assertions) and is wired as
  `npm run test:crypto` and as part of `npm test`, so a wrong implementation
  fails the build. SHA-1 is deliberately not added.
- **Demo is honest hashing and signing, not encryption:** `demos/crypto.vel`
  (live on `docs/crypto.html` from real Wasm) shows a password record
  `velith-sha256$1000$salt_hex$hash_hex` using a salt and 1000 SHA-256 rounds
  with `constant_time_eq` verify, and an API request signer using
  HMAC-SHA256 over `method + "\n" + path + "\n" + body` with an
  `X-Velith-Signature: sha256=<hex>` header. The page says plainly that this
  is not encryption and the 1000-round SHA-256 record is not password-grade
  like Argon2. Because `random_bytes` is native only, the browser demo uses a
  fixed editable salt; `examples/crypto/main.vel` records a real native run
  with OS salt in `examples/crypto/transcript.txt`. The test suite asserts
  the exact fixed demo hash and API signature values.
- **Limits and next step are written down:** no TLS, no AES/AEAD, no X25519,
  no certificate parsing, no public-key signatures, no SHA-1, no
  Argon2/scrypt/PBKDF2/HKDF and no secure memory zeroing. `docs/crypto.html`
  lists them and gives a short honest plan for the TLS 1.3 client:
  HKDF from HMAC-SHA256, X25519, AES-GCM/ChaCha20-Poly1305, minimal X.509
  and Ed25519/ECDSA verification, then handshake and record layer over
  `std/net`, with published vectors and a real local TLS server as proof.

## D-0058: std/net::poll, a single-threaded HTTP poll loop and one-line rail chips (v0.34.0)

Date: 2026-12-22. Status: accepted. Implemented in `compiler/src/net.ts`,
`compiler/src/checker.ts`, `compiler/src/codegen_c.ts`,
`compiler/src/c_runtime.ts`, `stdlib/net.vel`, `stdlib/http.vel`,
`scripts/test_http.mjs`, `scripts/check_site.mjs`, `scripts/test_lsp.mjs`,
`docs/server.html`, `docs/style.css`, `docs/design-system.html`,
`examples/server/transcript.txt`, `compiler/tests/v034.test.ts`, and spec
chapters 06, 07, 13 and 14.

- **`net::poll` is a small Result-shaped wrapper over POSIX `poll`:**
  `poll(fds: List<Int>, timeout_ms: Int) -> Result<List<Int>, String>` takes a
  list of descriptors and returns the readable ones in input order, treating
  `POLLIN`, `POLLHUP` and `POLLERR` as ready so EOF is noticed. A timeout
  returns `Ok([])` (not an error), negative timeout waits forever, and a
  negative or invalid descriptor returns `Err("net::poll: invalid socket")`.
  The runtime builds a real `Vel_List` of `Int`; the C code generator wraps it
  in the concrete `Result<List<Int>, String>` enum. The built-in lives in the
  same metadata table as the other `std/net` functions, so Wasm still compiles
  `import std::net` and refuses a real `poll` call with E0401.
- **One thread, many sockets, no async syntax:** `srv.serve()` keeps parallel
  lists for client fds, partial request buffers and last-activity times. It
  polls the listener plus every client every 100 ms, accepts new clients as
  soon as the listener is readable, and reads one chunk per ready client,
  completing or buffering the request without blocking other clients. This
  fixes the v0.33 freeze where one slow client stopped every request while
  keeping the language simple: handlers are still plain
  `fn(Request) -> Response`, with no `async`/`await` or thread APIs.
- **Bounded and honest limits:** at most 64 clients stay open; a new client at
  the cap is accepted, sent a JSON `503` (`{"error":"server busy: too many
  open connections"}`) with `connection: close`, and closed. A client with no
  activity for 5 s is closed by the read timeout, so a slowloris client can
  hold a slot until then but cannot block other clients. Each connection still
  carries one request with `connection: close`; there are still no chunked
  bodies, WebSockets, TLS or async syntax. Response writes for a completed
  request are blocking and bounded by the socket write timeout. These limits
  are stated on `docs/server.html`, in README and in spec chapters 06/07/13/14.
- **Proof with real requests:** `scripts/test_http.mjs` opens a slow client and
  sends `GET /health` in pieces, fires 20 parallel `GET /health` requests while
  it is stalled and asserts all 20 return 200 with the correct JSON quickly
  (limit 1000 ms, about 10 ms in the recorded run), finishes the slow client
  and asserts its 200 JSON answer, then fills all 64 slots with idle clients
  and asserts the 65th request gets the JSON 503. The recorded transcript is
  32 requests, 97 assertions, 0 failed.
- **Rail chips cannot wrap or shrink:** `.rail button, .rail .rail-btn` share
  one base rule with `white-space: nowrap`; the 900 px phone rule adds
  `flex: 0 0 auto`. Anchor chips on `server.html` and `money.html` now use the
  same flex chip layout as buttons, so six longer labels stay on one 24 px
  scrolling line under the fade mask at 390 px. `scripts/check_site.mjs`
  checks the shared selector and that the phone chip rule contains both
  `white-space: nowrap` and `flex: 0 0 auto`, so a regression fails the site
  check.
- **Tests:** `v034.test.ts` adds 2 tests for native `poll` filtering/timeout/
  invalid socket, Wasm E0401 with a compiling import, and the transcript, docs,
  README, spec mirror and CSS wiring; `scripts/test_lsp.mjs` grows to 75
  assertions with `net::poll` completion.

## D-0057: std/net TCP sockets and a pure Velith HTTP server and client (v0.33.0)

Date: 2026-12-22. Status: accepted. Implemented in `compiler/src/net.ts`,
`stdlib/net.vel`, `stdlib/http.vel`, `compiler/src/modules.ts`,
`compiler/src/checker.ts`, `compiler/src/ir_builder.ts`,
`compiler/src/codegen_c.ts`, `compiler/src/codegen_wasm.ts`,
`compiler/src/c_runtime.ts`, `compiler/src/analysis.ts`,
`compiler/src/cli.ts`, `examples/server/`, `scripts/test_http.mjs`,
`scripts/built_data.mjs`, `scripts/test_lsp.mjs`, `docs/server.html`,
`docs/index.html`, `compiler/tests/v033.test.ts`, and spec chapters 06, 07,
13 and 14.

- **`std/net` is native only and has no dependencies:** the low-level calls
  (`connect`, `connect_timeout`, `listen`, `accept`, `read`, `write`,
  `write_all`, `set_timeout`, `close`) are compiler built-ins injected only
  for the stdlib `net` module, like `std/time`'s hidden clock built-ins. That
  lets `import std::net` compile on Wasm (so pure address helpers still work)
  while any real call is rejected with E0401 (`the net::<op> function works
  only in native builds`). C uses POSIX sockets with `getaddrinfo`, non-blocking
  connect plus `poll` for `connect_timeout`, `SO_REUSEADDR`, socket timeouts
  and `MSG_NOSIGNAL`. Each call returns `Result`; failures produce
  `net::<op>: ...` messages and error paths close the descriptors they opened,
  so nothing leaks and nothing fails silently. `SocketAddr`, `socket_addr`,
  `parse_addr` and `text()` are pure Velith in `stdlib/net.vel`;
  `parse_addr` rejects missing hosts, non-numeric and out-of-range ports.
  IPv6 literals are not supported.
- **`std/http` is pure Velith over `std/net` and `std/json`:** keeping HTTP in
  `stdlib/http.vel` makes it readable and changeable without touching the
  compiler. Parsing handles the request line, lowercased headers (duplicates
  joined with `, `) and `content-length` bodies with 64 KiB header and 1 MiB
  body limits. Routing is a list of `Route { method, path, handler }` with
  `fn(Request) -> Response` handlers; nested closures can capture mutable
  state. `dispatch` returns JSON 404 for unknown paths and JSON 405 for wrong
  methods. Responses always include `content-length`, a default content type
  and `connection: close`; the server handles one request per connection and
  closes the stream. The client `get` connects with a timeout, sets socket
  timeouts, sends a GET with caller headers and returns status, headers and
  body; `get_json` parses the body. Deliberate limits, stated in the docs page
  and spec: no TLS, no async, one request per connection, no HTTP/1.1 chunked
  bodies, no WebSockets, and no cookies, auth, multipart, compression or
  HTTP/2. It is not a hardened public web server.
- **A real example and a real test:** `examples/server/main.vel` is a small
  todo JSON API (`GET /health`, `GET /todos`, `POST /todos`) with in-memory
  state. The CLI accepts an explicit project folder (`velith run
  examples/server`) and the server prints a flushed listening line so scripts
  can wait for readiness. `scripts/test_http.mjs` builds the server, picks a
  free port, sends real HTTP requests with Node `fetch`, asserts JSON bodies,
  status codes, `connection: close` and state, then sends `SIGTERM` and
  checks clean shutdown; the recorded run is 10 requests, 28 assertions, 0
  failed in `examples/server/transcript.txt`. A server cannot run on GitHub
  Pages, so `docs/server.html` is a walkthrough with the real transcript and
  source, linked from the rail and the generated gallery data with a
  `liveNote` saying why there is no live demo.
- **Tests:** `v033.test.ts` adds 3 tests for native TCP echo and error paths,
  Wasm E0401 with a compiling import, HTTP client GET with headers, timeout
  and JSON, and docs/gallery/package wiring; `scripts/test_lsp.mjs` grows to
  74 assertions with `net::` and `http::` completions.

## D-0056: std/math, std/time and std/format for everyday apps (v0.32.0)

Date: 2026-12-22. Status: accepted. Implemented in `compiler/src/math.ts`,
`stdlib/time.vel`, `stdlib/format.vel`, `compiler/src/modules.ts`,
`compiler/src/checker.ts`, `compiler/src/ir_builder.ts`,
`compiler/src/codegen_c.ts`, `compiler/src/c_runtime.ts`,
`compiler/src/codegen_wasm.ts`, `compiler/src/driver.ts`, `demos/velith.js`,
`compiler/src/analysis.ts`, `demos/money.vel`, `docs/money.html`,
`docs/style.css`, `scripts/built_data.mjs`, `scripts/build_playground.mjs`,
`scripts/check_demos.mjs`, `scripts/test_lsp.mjs`,
`compiler/tests/v032.test.ts`, and spec chapters 06, 07, 10 and 13.

- **`std/math` is built-in:** `compiler/src/math.ts` is the single metadata
  table for `sqrt`, `pow`, `exp`, `log`, `log10`, `sin`, `cos`, `tan`,
  `floor`, `ceil`, `round`, `trunc`, `min`, `max`, `clamp`, `abs`, `sign`,
  `hypot`, plus constants `PI` and `E`. The module loader registers it for
  `math`, `std::math` and `std/math`; constants are zero-argument exports so
  `math::PI` lowers as a call returning `Float`. Numeric `min`/`max`/`clamp`/
  `abs`/`sign` keep the argument type (`Int` or `Float`); math functions map
  to C `<math.h>` (linked with `-lm`) and to Wasm host imports, with C and
  Wasm returning the same results including `round` half away from zero.
  A local `math.vel` next to the importing file still wins for plain
  `import math`, preserving v0.6 user modules; explicit `std::math` always
  selects the built-in module.
- **`std/time` is mostly Velith:** `stdlib/time.vel` writes `now_ms`,
  `now_secs`, `elapsed_ms`, `elapsed_secs`, `pad_left`, `pad2`,
  `days_from_date`, `date_from_days`, `weekday`, `iso_date` and
  `split_duration` over hidden built-ins `__time__now_ms`,
  `__time__now_secs` and `__time__sleep_ms`. C uses `clock_gettime`
  (`_POSIX_C_SOURCE 200809L`, with a portable fallback) and `nanosleep`;
  Wasm host imports return `BigInt(Date.now())`. `sleep_ms` is injected as a
  module export only for the stdlib `time` module, so importing `std::time`
  works on Wasm and only a real call is rejected with E0401 (`works only in
  native builds`). Date helpers are UTC and pure, with no timezone support.
- **`std/format` is pure Velith and decimal-safe:** it takes the 15-digit
  decimal text from `from_float`, pads/rounds the digits as text and groups
  whole digits with a `std::text::Builder`. That makes `0.1 + 0.2` format as
  `0.30` and `2.675` as `2.68` on both back ends instead of drifting with
  binary float scaling. Functions: `format_fixed`, `group_digits`,
  `format_grouped`, `format_thousands`, `format_percent`, `round_half_up`.
  Negative zero formats as `0.00`; values in exponent notation keep their
  compiler text.
- **Money app:** `demos/money.vel` computes the annuity payment with
  `math::pow` (zero-rate branch divides the principal), totals interest, loops
  savings month by month, formats every amount with `format_thousands`, shows
  a UTC clock line from `std/time`, supports Enter and click, validates with
  `Result` methods and saves the seven inputs as one pipe-joined storage key
  (`velith-money-inputs-v1`). `docs/money.html` uses the site tokens/type,
  rail link, custom scrollbars and phone layout; the gallery entry comes from
  `scripts/built_data.mjs` and the demo checks cover calculations, DOM,
  storage reload, reset and validation.
- **Tests:** `v032.test.ts` checks identical C/Wasm date and math results,
  formatting cases, native `sleep_ms` timing and Wasm E0401, LSP member and
  constant completion; `scripts/test_lsp.mjs` grows to 70 assertions;
  `scripts/check_demos.mjs` covers the money app and the twelfth playground
  preset `numbers` (`examples/playground/numbers.vel`).

## D-0055: Compiler-backed editor intelligence, dependency-free VS Code client and checked version labels (v0.31.0)

Date: 2026-12-22. Status: accepted. Implemented in `compiler/src/analysis.ts`,
`compiler/src/lsp.ts`, `compiler/src/modules.ts`, `compiler/src/checker.ts`,
`editors/vscode/extension.js`, `editors/vscode/package.json`,
`scripts/test_lsp.mjs`, `compiler/tests/v030.test.ts`,
`compiler/tests/v031.test.ts`, `scripts/built_data.mjs`,
`scripts/check_site.mjs`, `docs/built.html`, `docs/editors.html`,
`editors/vscode/README.md`, version files and spec chapters 07 and 10.

- **Compiler facts, not regex guesses:** `ProjectAnalysis` loads the document
  through the normal module loader with in-memory `overrides` for open buffers,
  runs the real checker, and indexes declarations, type references, scopes and
  expression types. Completion, hover and definition read those facts plus
  `WEB_FUNCTIONS`/`IO_FUNCTIONS`, parsed `stdlib/json.vel` and
  `stdlib/tensor.vel`, and the checker's built-in numeric functions for
  `math::`. Stdlib module completion works even when an incomplete buffer does
  not parse; dot method completion falls back to a lexical token scan for the
  receiver type.
- **Honest intelligence set:** completion with LSP kinds, hover with types,
  signatures and one-line `//` doc comments, and definition across the module
  graph. V0.31 deliberately does not add rename, code actions, references,
  signature help, workspace symbols, semantic tokens or incremental sync; the
  editors page and extension README list them as open. The LSP checks with
  `allowNoMain` so imported module files open clean.
- **No extension dependency:** `editors/vscode/extension.js` is plain CommonJS
  using `child_process.spawn(command, ["lsp"])`. It owns JSON-RPC framing,
  shares `textDocument/publishDiagnostics` through a
  `DiagnosticCollection`, forwards completion/hover/definition/formatting
  providers, and starts/stops/restarts on config changes. Missing binaries
  produce one `showErrorMessage` and no retry loop; an unexpected exit logs to
  the output channel and waits for a user restart.
- **Version labels cannot drift:** `docs/built-data.js` generated by
  `scripts/built_data.mjs` now carries `compiler/package.json`'s version;
  `docs/built.html` fills its kicker from that data; all page kickers use
  0.31.0. `scripts/check_site.mjs` fails when any kicker version disagrees
  with the package version, when the built page has a hand-typed kicker
  version, or when generated data lacks the package version.
- **Real tests:** `scripts/test_lsp.mjs` spawns the real CLI server and uses a
  temporary two-file project with a struct method (65 assertions), including
  cut-off string and comment files. `v031.test.ts` adds 4 tests; `npm test`
  has 312 tests.

## D-0054: VS Code extension, minimal language server and visible phone rail (v0.30.0)

Date: 2026-12-22. Status: accepted. Implemented in `editors/vscode/`,
`compiler/src/lsp.ts`, `compiler/src/cli.ts`, `scripts/test_lsp.mjs`,
`compiler/tests/v030.test.ts`, `docs/editors.html`, `docs/style.css`,
`docs/design-system.html`, the site headers, `demos/made.vel`,
`scripts/check_site.mjs`, `README.md`, `CHANGELOG.md`, `TASKS.md`,
`PROGRESS.md` and spec chapters 07 and 10.

- **Plain extension folder:** `editors/vscode` has no build step, no runtime
  entry and no dependencies. VS Code loads declarative contributions only:
  the `velith` language id with `.vel`, the TextMate grammar, language
  configuration and snippets. The grammar colors the current language and
  also an `impl Name` header pattern for future syntax; Velith has no `impl`
  keyword or `if let` form today, so the `if let` snippet inserts a real
  `match` instead of invalid code. The README and `docs/editors.html` state
  this and that the extension does not start a language client yet.
- **Minimal LSP over stdio:** `velith lsp` is a JSON-RPC 2.0 server with
  `Content-Length` framing. It implements only `initialize`, `shutdown`,
  `exit`, `textDocument/didOpen`, `didChange`, `didClose` and
  `textDocument/formatting`. Diagnostics use `compileSource` on the unsaved
  document text, so they keep the compiler's real code, message, line, column
  and help. Formatting uses `formatSource` and returns one full-document
  `TextEdit`, or `null` on a parse error. Other requests get `-32601`.
  Malformed JSON gets `-32700` and the read loop continues. Full-text sync
  only; no completion, hover, definitions, references, rename, code actions,
  semantic tokens or project package loading yet.
- **Real tests, not manual clicks:** `scripts/test_lsp.mjs` spawns
  `node compiler/src/cli.ts lsp`, checks a known `E0301` diagnostic at line 2,
  column 18, `didChange`, formatter output, `didClose`, `-32601`, `-32700`,
  partial files and clean shutdown/exit (29 assertions). `v030.test.ts` adds
  4 unit/protocol tests; `npm test` has 308 tests.
- **Phone rail hint:** at `max-width:900px`, `.rail` keeps `overflow-x:auto`
  and `flex-wrap:nowrap` chips, adds a right-edge `mask-image` fade, a thin
  visible scrollbar (WebKit/Blink height 6px, Firefox `scrollbar-width:thin`)
  and right padding so the last chip clears the fade. `docs/design-system.html`
  carries the same inline rules. `scripts/check_site.mjs` checks the shared
  and inline rules and every page that has a rail.

## D-0053: Built with Velith gallery, generated data and a whole page built by Velith (v0.29.0)

Date: 2026-12-22. Status: accepted. Implemented in `scripts/built_data.mjs`,
`scripts/build_built.mjs`, `scripts/check_site.mjs`, `docs/built.html`,
`docs/built-data.js`, `docs/made.html`, `demos/made.vel`,
`docs/demos/made.wasm`, `docs/style.css`, the site headers,
`compiler/tests/v029.test.ts`, `README.md`, `CHANGELOG.md`, `TASKS.md`,
`PROGRESS.md` and spec chapters 07 and 10.

- **One gallery, rail layout:** `docs/built.html` uses the same `shell`,
  `rail` and `tool-grid` classes and design tokens as the rest of the site,
  with one rail entry per real program and a detail panel showing what it is,
  source file, compiled size, features, live link and a "proves this" line.
  No stacked marketing cards are added.
- **Real numbers at build time:** `scripts/build_built.mjs` writes
  `docs/built-data.js` from `scripts/built_data.mjs`. Source bytes and line
  counts come from the files; compiled sizes come from `docs/demos/*.wasm`,
  fresh native builds of the todo and packages report CLIs, or fresh Wasm
  builds for non-demo sources (Learn examples, playground presets and the
  JSON tool). No compiled size is typed by hand. `scripts/check_site.mjs`
  recomputes the data and fails if `docs/built-data.js` differs, if a source
  or local live target is missing, or if an entry without a live link has no
  reason.
- **Honest gaps:** the native todo and packages report CLIs cannot run in a
  browser because they need std::io files/arguments and package resolution.
  Their entries say so on the page and link to the recorded transcript pages
  instead of hiding them. Live weather and training demos note their network
  or runtime needs.
- **Whole page from Velith:** `docs/made.html` contains only a mount point
  (`#made-root`), site stylesheet/fonts and a loader script that runs
  `docs/demos/made.wasm`. `demos/made.vel` creates the skip link, header,
  brand, nav links, theme button, rail, panels, proof checklist, list rows
  and footer with `web::create`/`web::append`/`web::set_attr`/`web::set_text`.
  The proof list uses a `Proof` struct and method, a shared list cell,
  `web::on` closures and exported top-level handlers for rail panel
  switching. It reuses the site `style.css` tokens and responsive `shell`/
  `rail` rules, including the phone breakpoints. `scripts/build_demos.mjs`
  builds it with the other demos, and the gallery shows it with the line
  "The whole page came out of Velith."

## D-0052: generic function values, shared mutable closures and Option/Result methods (v0.28.0)

Date: 2026-12-22. Status: accepted. Implemented in `compiler/src/parser.ts`,
`compiler/src/ast.ts`, `compiler/src/checker.ts`, `compiler/src/ir.ts`,
`compiler/src/ir_builder.ts`, `compiler/src/codegen_c.ts`,
`compiler/src/codegen_wasm.ts`, `compiler/src/formatter.ts`,
`demos/budget.vel`, `compiler/tests/v028.test.ts`, `compiler/tests/v011.test.ts`,
`compiler/tests/v060.test.ts`, `docs/spec/03-types.md`,
`docs/spec/12-methods-and-functions.md`, `docs/spec/16-error-handling.md`,
`docs/errors.html`, `README.md`, `CHANGELOG.md`, `TASKS.md` and `PROGRESS.md`.

- **Generic function values:** `IdentExpr`/`CallExpr` carry optional
  `typeArgs`; the parser accepts `name::<...>` and speculative `name<T>`.
  The checker resolves a generic function used as a value from explicit type
  arguments or an expected `fn(...) -> ...` type at the assignment or call
  site, records the concrete ref and call arguments in `genericRefs`/
  `callTypeArgs`, and rejects unknown or ambiguous cases with E0326 naming
  the exact type arguments to add plus a fixed assignment example. The IR
  builder instantiates a monomorphized function for the resolved type
  arguments and wraps it as a closure, so the C and Wasm back ends need no
  new runtime representation. Let-polymorphism is still out of scope.
- **Shared mutable closures:** when a captured `var` is assigned inside a
  nested or anonymous function, the checker marks the binding boxed and
  propagates mutable/boxed/binding metadata through closure captures.
  Captured `let` bindings and parameters remain immutable and still give
  E0318; read-only captures keep copy-by-value behaviour. The IR builder
  lowers a boxed binding to a one-element `List<T>` cell, boxed assignment
  to the new `list_set` IR expression, and boxed reads to `index 0`; all
  closures capturing the binding receive the same cell reference. C and Wasm
  codegen implement `list_set` with the existing retain/release/drop helpers
  (C drops the old slot value then assigns; Wasm drops the old heap pointer,
  stores the 64-bit slot and releases the list handle), so reference
  counting, cycle collection and flat-loop guarantees from v0.17/v0.24 hold.
- **Option/Result methods:** `unwrap_or`, `map`, `map_err`, `and_then`,
  `ok_or`, `is_some`, `is_none`, `is_ok` and `is_err` are checked for the
  right receiver and lowered in the IR builder to existing `match`/`call_fn`/
  variant expressions, with no new runtime. Failure variants pass through
  `map`/`map_err`/`and_then` unchanged; `ok_or` turns `None` into `Err(err)`;
  `?` composes with the results.
- **Demo proof:** `demos/budget.vel` keeps its behaviour and now stores
  `for_each_indexed::<Expense>` as `let for_each` and passes a `visit(i, e)`
  closure that mutates captured `total`, `count` and `shown`, proving both
  features in a real app. `docs/demos/budget.wasm` and `budget.vel` are
  rebuilt; `scripts/check_demos.mjs` passes.

## D-0051: Windows installer, no-compiler Wasm run path and spec publishing (v0.27.0)

Date: 2026-12-22. Status: accepted. Implemented in `scripts/install.ps1`,
`compiler/src/cli.ts`, `compiler/src/codegen_wasm.ts`,
`compiler/src/driver.ts`, `demos/velith.js`, `docs/start.html`,
`docs/docs/spec/`, `compiler/tests/v027.test.ts`, `README.md`,
`docs/spec/07-toolchain.md` and
`docs/spec/14-cli-packages-and-native-stdlib.md`.

- **Windows installer:** `scripts/install.ps1` mirrors `scripts/install.sh`
  for Windows: Node.js 24 or newer check, `velith-v<version>.zip` download
  (or `VELITH_ARCHIVE` local file), extraction and install under
  `$HOME\.velith\share\velith-<version>`, a `$HOME\.velith\bin\velith.cmd`
  shim that works from cmd.exe and PowerShell, version check, no-compiler
  warning and the current-user PATH line. PowerShell was not installed in
  this environment, so the script is **UNVERIFIED-WINDOWS** and marked NOT
  TESTED in docs and release notes; no Windows transcript is claimed.
- **No-compiler path:** `velith run --wasm` builds with the existing
  `generateWasm` backend and executes with `instantiateWasm`/`runWasmBytes`,
  printing every line exactly as the native path does for the `cli` and `lib`
  templates and passing arguments after `--`. Plain `velith run` catches
  E0402 (no C compiler) from the native path, prints a clear note and falls
  back to Wasm; `--no-wasm-fallback` disables the fallback. Compile errors
  and runtime errors are not hidden.
- **Wasm `std/io`:** Wasm supports `io::args()` through a new `env.io_args`
  host import returning a `List<String>` (Node CLI passes program arguments,
  the browser loader returns an empty list). All other `std/io` calls still
  fail with E0401 before codegen, with help text that names files, stdin and
  environment as native-only and `io::args` as the Wasm-supported case.
  The playground bundle is rebuilt so browser compilation matches.
- **Spec pages:** GitHub Pages is configured with source branch `main`, path
  `/docs`, legacy build. The cited `/velith/docs/spec/...` URLs were 404
  because the site root is `docs/`; the real live URL is `/velith/spec/...`
  where Jekyll renders `*.md` to `*.html` (and also serves raw `.md`). No
  `.nojekyll` is added; that would stop Jekyll rendering `.html`. To make the
  cited URLs work too, `docs/docs/spec/` mirrors every chapter, so both
  `/velith/spec/<chapter>.html` and `/velith/docs/spec/<chapter>.md|html`
  load readable content. All chapters are checked from outside after deploy.
- **Getting started:** `docs/start.html` keeps the fixed one-screen rail and
  design system, now with six steps: Linux/macOS install, Windows installer
  (UNVERIFIED-WINDOWS / NOT TESTED), no-compiler Wasm run, make a project,
  run it, browser. Copy buttons and honest labels are kept.
- **Limits:** CI remains BLOCKED; macOS, Windows, clang and iOS remain
  UNVERIFIED; PowerShell was unavailable so the Windows installer is
  UNVERIFIED-WINDOWS; GPU remains BLOCKED.

## D-0050: Starter projects and the five-minute beginner path (v0.26.0)

Date: 2026-12-22. Status: accepted. Implemented in `compiler/src/new.ts`,
`compiler/src/cli.ts`, `scripts/install.sh`, `docs/start.html`,
`compiler/tests/v026.test.ts`, `README.md`, `docs/spec/07-toolchain.md` and
`docs/spec/14-cli-packages-and-native-stdlib.md`.

- **`velith new`:** `velith new <name> [--template cli|web|lib]` creates a
  new folder (or an empty one) with `velith.toml`, `README.md` and
  `src/main.vel` (or `src/lib.vel` for `lib`). Names use the manifest rule
  `[A-Za-z0-9_-]+`. An existing file or non-empty folder is refused with
  E0407 before any write, matching `velith init`. The command prints each
  created file and the exact next commands for that template.
- **Templates:** `cli` (default) uses `std::io` args and prints a greeting;
  `lib` exposes `greet(who: String) -> String`, has a small `main` so it runs
  immediately, and includes one `#[test]`; `web` prints a greeting from a
  source with no native-only imports, so the same file runs with `velith run`,
  `velith build` and `velith build --target wasm`. Generated `.vel` files are
  formatter-clean. `velith new --list` prints one line per template.
- **Web page:** `web` also writes `index.html`, copies `demos/velith.js`
  into `velith.js`, and adds `serve.mjs` (a tiny Node static server), so the
  generated project is self-contained with no network assets, no extra Python
  dependency and no build step. `index.html` calls `Velith.load` on
  `dist/<name>.wasm`, shows printed lines in `#output` and in `#app`, and
  reports load errors on the page. It must be served over HTTP because
  browsers block `fetch` from `file://`; next steps print
  `node serve.mjs` and `http://localhost:8080/`.
- **Getting started page:** `docs/start.html` is a fixed one-screen page in
  the site design system with a five-step rail and copy buttons. Every
  command block is a command that was run in a clean temp folder. The
  Windows step is plain manual steps using `node .\compiler\src\cli.ts`
  from the extracted release zip, and says plainly that Windows is not
  tested. Start is linked next to Learn in site headers and from README line
  one.
- **Installer:** `scripts/install.sh` supports Linux and macOS, requires
  Node.js 24 or newer, downloads
  `releases/download/v<version>/velith-v<version>.tar.gz`, extracts it under
  `~/.velith/share/velith-<version>`, writes a `~/.velith/bin/velith` wrapper
  that runs `compiler/src/cli.ts` with Node, checks the installed version and
  prints the PATH line. No `npm install` is needed: Node 24 runs the
  TypeScript sources directly and the CLI uses only Node built-ins. It warns
  when no `clang`/`gcc`/`cc` is found. `VELITH_ARCHIVE` can point to a local
  archive for testing. The script is tested on Linux; macOS remains
  UNVERIFIED.
- **Tests and limits:** `v026.test.ts` adds 5 tests (287 total): list output,
  each template's files and run/build/test path, formatter cleanliness, web
  index references and loader size, and refusal on non-empty folders and
  files. CI remains BLOCKED; macOS, Windows, clang and iOS remain UNVERIFIED;
  GPU remains BLOCKED.

## D-0049: Package manager completion: remove, dev deps, login, pre-releases and publish tests (v0.25.0)

Date: 2026-12-22. Status: accepted. Implemented in
`compiler/src/manifest.ts`, `compiler/src/pkg/semver.ts`,
`compiler/src/pkg/lockfile.ts`, `compiler/src/pkg/resolver.ts`,
`compiler/src/pkg/packages.ts`, `compiler/src/pkg/cache.ts`,
`compiler/src/pkg/auth.ts`, `compiler/src/pkg/publish.ts`,
`compiler/src/pkg/registry.ts`, `compiler/src/cli.ts`,
`compiler/tests/v025.test.ts`, `docs/spec/08-package-manager.md`,
`docs/spec/14-cli-packages-and-native-stdlib.md` and `docs/packages.html`.

- **Remove:** `velith remove [--dev] <name>` changes the manifest line and
  re-resolves. Before editing, it scans lock edges for another package that
  lists the target and refuses with E0408 naming that requester; manifest and
  lockfile stay untouched. On success it writes the new lock, prints the
  lock diff, and deletes `cache/registry/<name>/<version>` or a git checkout
  for each removed package unless a remaining lock package uses that source.
  Path dependencies have no cache copy.
- **Dev dependencies:** `[dev-dependencies]` is a separate manifest section
  with the same entry syntax; a name in both sections is E0407. Only root
  dev deps enter resolution; package candidates read only each package's
  `[dependencies]`, so a dependent never installs a dependency's dev deps.
  The resolver marks packages reachable only from dev roots `dev = true`.
  The registry index keeps only regular dependencies.
- **Lockfile v2:** top-level `version = 2`; package entries may add
  `dev = true`; `lock_hash` covers the dev/runtime marker. Parser still reads
  v1, validates the old hash with v1 rules, returns a migrated v2 package set,
  and writers store v2. Install migrates on success and prints a line;
  build/run/check migrate when they load a v1 lock. Old v1 locks cannot list
  dev packages, so manifests with dev deps need `update`.
- **Login/logout:** token is read from stdin (pipe) to keep it out of shell
  arguments and logs, saved as JSON at `<VELITH_HOME>/config/credentials`
  (`~/.velith/config/credentials`) with file mode 0600 and config folder mode
  0700. Project folders are never touched. `logout` deletes the file.
  `publishProject` calls `requireToken()` early and passes the token only to
  the remote GitHub request; it is never included in messages or output.
  Local registry publish also requires login so tests use one auth path.
  Publish tests use a fake local token and a temporary local registry folder.
- **Pre-releases:** `Semver` gets an optional `prerelease` identifier list.
  Compare follows semver precedence (stable above pre; numeric identifiers
  numerically and below alphanumeric; fewer identifiers lower). Range
  parsing accepts pre-release bounds. `satisfiesRange` rejects pre-release
  candidates unless a comparator in the matching set has a pre-release with
  the same `major.minor.patch` tuple, or `includePrerelease` is true (CLI
  `--pre`). Add with no range picks the highest stable version; update `--pre`
  allows pre-release selection; lock validation uses includePrerelease so a
  lock chosen with `--pre` still builds.
- **Publish tests:** after token check and manifest validation, publish runs
  the CLI's own `velith test` in the manifest folder with inherited stdio.
  Non-zero exit throws E0408 and stops before packing or registry writes.
  A package with no tests prints `No tests found.` and continues.
  `--skip-tests` skips the spawn and prints one warning line to stderr.
- **Tests and limits:** `v025.test.ts` adds 7 tests; 282 tests total. CI
  remains BLOCKED (no workflow scope); macOS, Windows, clang and iOS are
  UNVERIFIED; GPU is BLOCKED. Foreign sources, mirrors, signing, install
  scripts, registry-side review and multiple versions per name are still not
  built.

## D-0048: Wasm runtime performance for string, map and JSON loops (v0.24.0)

Date: 2026-12-22. Status: accepted. Implemented in
`compiler/src/codegen_wasm.ts`, `compiler/src/driver.ts`,
`scripts/profile-wasm.mjs`, `docs/style.css` and `compiler/tests/v024.test.ts`.

- Measure first with real counters: `scripts/profile-wasm.mjs` builds
  `wordfreq`, `stringjoin` and the embedded-input `jsonparse` variant with
  profiling globals (`g4` allocations, `g5` block bytes, `g6` GC runs, `g7`
  concatenation copy bytes, plus Map probe/hash/find diagnostics) and host
  GC timing hooks. Normal modules do not include the hooks/exports.
- Map String hashing bug: `map_hash` read `len` bytes from the payload start,
  so it included the 4-byte length header and stopped before the last bytes;
  same-length keys collided in one linear-probe chain. Hash the UTF-8 bytes
  at payload+4 in place, with no copy. Measured probes fell from 3.84 billion
  to 4.42 million for 3.02 million lookups.
- Allocator: replace whole-list best-fit with 512 size-class free-list bins
  stored in zero-initialized low linear memory (16..2063), before literals
  (`dataOffset` starts at 2064). Classes are total block size / 8 capped at
  511; each bin is scanned from the requested class upward and takes the
  first block with `size >= total`, splitting when the remainder is at least
  32 bytes. Small blocks reuse in O(1) without fragmentation growth; large
  blocks above 4 KiB share the last bin and are size-checked.
- GC budget: safe points stay at loop headers/function entry, but the
  trigger compares bytes allocated since the last collection (global `g2`)
  with a byte budget (`g3`, initially 64 KiB). After collection, sweep totals
  the bytes of marked-live objects and sets the next budget to 2x live bytes,
  at least 64 KiB. Collector algorithm, mark bit and reachable-cycle rules are
  unchanged; cost now scales with live data instead of allocation count.
- Host string views: `driver.ts` `readBytes` returns a view into Wasm linear
  memory instead of copying the whole string; `str_slice`, `str_char_at` and
  `str_index_of` read only the requested view before allocating, and
  `list_sort` compares views before writing output. Reuse one
  `TextDecoder`/`TextEncoder` per instance and one `DataView` for `str_join`.
- `std::text::Builder` already accumulates `List<String>` parts and joins
  once; profiles showed no per-append full-string copy, so no Builder layout
  change was needed. String-copy byte counters stayed flat before/after,
  confirming the time was not in repeated buffer copies.
- Measured results: wordfreq 18,410 -> 251 ms, stringjoin 105,166 -> 305 ms,
  jsonparse 30,401 -> 257 ms (profiled build, one timed `main()`); full
  benchmark Wasm wordfreq 246.76 ms, stringjoin 303.68 ms, jsonparse 262.42 ms
  (0.72x, 3.78x and 3.78x native respectively), all within the 10x target.
  Checksums unchanged; 275 tests pass.

## D-0047: Pure-text JSON, one-lookup Map entries, loop bounds elimination and Wasm benchmarks (v0.23.0)

Date: 2026-12-22. Status: accepted. Implemented in `stdlib/json.vel`,
`stdlib/json_file.vel`, `compiler/src/modules.ts`, `compiler/src/codegen_wasm.ts`,
`compiler/src/codegen_c.ts`, `compiler/src/c_runtime.ts`,
`compiler/src/loop_bounds.ts`, `compiler/src/ir.ts`,
`compiler/src/ir_builder.ts`, `compiler/src/checker.ts`,
`benchmarks/wordfreq.vel`, `benchmarks/matmul.vel`, `benchmarks/jsonparse.vel`,
`scripts/bench.mjs`, `scripts/bench-wasm-run.mjs`, `docs/json.html`,
`docs/benchmarks.html`, `docs/benchmarks-data.js` and
`compiler/tests/v023.test.ts`.

**JSON is pure text.** The earlier spec text for chapter 14 described
`json.parse(path)` as reading a file, but the actual `stdlib/json.vel` had
already taken JSON text since v0.13, and every existing test and example
passes text. v0.23 makes that contract explicit: `parse_text(source)` is the
pure function on C and Wasm, and `parse` stays as a compatibility alias for
text because changing it to a path would break the public API and 267 tests.
File reading moves to `stdlib/json_file.vel`, which imports native-only
`std::io` and exposes `read_text(path)` and `parse_file(path)`. Wasm builds
reject `json_file` with E0401 as they do for any `io` use. `docs/json.html`
compiles a small program with the real browser compiler bundle, instantiates
it, sends the textarea text as a `String` argument, and displays
`json::serialize` output or the normal `Result::Err` message.

**Wasm 1 MB JSON memory error.** The real cause was not a memory limit or
memory growth. In the Wasm back end, GC safe points can run at function
entry while a struct or enum literal is being built. The old order allocated
and tag-stamped the object, then evaluated field expressions; a safe point
between allocation and field stores could trace an uninitialised/stale field
and follow a garbage pointer (for example 4), producing `memory access out of
bounds`. Struct and enum literal field values are now evaluated into locals
before the object is allocated and stamped. The 1 MB generated JSON
parse/serialize test now runs on both C and Wasm (not a smaller test).

**Map entry API.** `get_or_insert(key, default)` and
`update(key, default, fn)` do one table lookup on both back ends. `update`
calls `fn(old)` and writes the result to the existing slot in place, or
inserts `fn(default)` when the key is missing. A capture-free named function
passed as `fn` is called directly without allocating a closure box; this is
needed in `wordfreq`, where a closure allocation per token made `update`
slower before the direct-call path. Demos and examples that counted with
`get_or` + `insert` now use `update`; outputs/checksums are unchanged.

**Loop bounds elimination.** `compiler/src/loop_bounds.ts` marks
`list[i]` unchecked only for a `while` condition that is exactly
`i < len(list)` (or an `&&` chain of such bounds sharing `i`), a mutable Int
`i = 0` declared before the loop in the same block, a body whose only change
to `i` is the final `i = i + 1`, and a protected list used only as a read or
`len` in the body. C uses `vel_list_at_raw` and Wasm skips the check in
`emitIndexAddress`. Any unproven index keeps its check; tests verify
`xs[i + 1]` and `i <= len(xs)` still error/trap on both back ends. C also
borrows list variables in index/len expressions instead of cloning the list
handle on every element access, which removes the list refcount overhead that
had made the nested-list `matmul` rewrite slower.

**Benchmarks.** `scripts/bench.mjs` keeps the same C and Node programs and
flags, records the same native median-of-3 wall time, and now also builds and
runs each Velith benchmark as Wasm once through `scripts/bench-wasm-run.mjs`.
The Wasm time is one timed call of `main()` after compile/instantiate; it
excludes Node startup and instantiation, unlike native wall time, and is
shown next to native with that caveat. `jsonparse` has no filesystem in Wasm,
so its Wasm build embeds the same `bench_input.json` bytes as a string literal
and drops the native-only `json_file` import; the parser and document are the
same, only input loading differs. Velith `wordfreq`/`matmul` sources changed
to use `update`/nested rows with bounds elimination; C and Node sources were
not tuned. Matmul is no longer a like-for-like data layout: Velith uses
`List<List<Float>>` and a pre-transposed B copy, C/Node use flat arrays; the
same i-j-k work and checksum are used. Wasm is much slower on string-heavy
and map-heavy tasks because of the current Wasm runtime/GC overhead and is
reported honestly rather than hidden.

## D-0046: Stable merge sort, text Builder and byte-level JSON (v0.22.0)

Date: 2026-12-22. Status: accepted. Implemented in `compiler/src/c_runtime.ts`,
`compiler/src/codegen_c.ts`, `compiler/src/codegen_wasm.ts`,
`compiler/src/checker.ts`, `compiler/src/ir_builder.ts`,
`compiler/src/driver.ts`, `demos/velith.js`, `stdlib/text.vel`,
`stdlib/json.vel`, `compiler/src/modules.ts`, `stdlib/tensor.vel`,
`demos/wordfreq.vel`, `demos/train.vel`, `demos/sheets_engine.vel`,
`docs/benchmarks.html`, `docs/benchmarks-data.js` and
`compiler/tests/v022.test.ts`.

**Why.** The v0.21.0 benchmarks showed two causes that were implementation
choices, not language properties: `sort` was an O(n²) insertion sort
(826 ms vs C 4.8 ms and Node 41 ms), and `std::json` walked text with
`char_at`, allocating a string per character (1,198 ms vs Node 22.6 ms).
String building in loops also concatenated repeatedly in demos and stdlib.

**Sorting.** `sort` and `sort_by` are stable O(n log n) bottom-up merge sorts
on both back ends. C `sort` runs in `vel_list_sorted` over raw list slots and
`sort_by` is inlined C code; Wasm `sort_by` is inline Wasm bytecode over raw
8-byte slots and `sort` uses an explicit stable merge sort in the JS host
runtime (`driver.ts` / `demos/velith.js`). A temporary raw buffer is allocated
with `alloc`/`VEL_ALLOC` and freed without touching element reference counts.
The merge takes the right item only when `less(right, left)` is true, so equal
keys stay in input order. The existing `v0.12` stability test stays green and
`v022.test.ts` checks 200,000-element mixed, already-sorted and reverse-sorted
lists plus stable `sort_by` on sorted and reverse-sorted keys on C and Wasm.

**Text Builder.** `stdlib/text.vel` defines `Builder { parts: List<String> }`
with `push`, `push_char`, `push_int`, `push_float`, `to_string` and `length`.
The methods append to the shared list handle and `to_string` calls `join` once,
so no step copies the earlier result. `push_char` appends a one-character
string. This was chosen over a mutable `Int` length field because Velith
method receiver parameters are immutable (`let` binding error E0306); the list
handle is shared so mutation through `push` works. `std::text` is registered
in `STDLIB_NAMES`; the playground bundles it automatically from `stdlib/*.vel`.
`tensor::shape_text`, the JSON parser/serializer and the wordfreq, train and
Sheets engine demos now build loop strings with a Builder. `v022.test.ts`
checks Builder output, length and a 20,000-part join on C and Wasm.

**byte_at.** JSON scans bytes with a new low-level builtin `byte_at(s, i)`
returning a byte 0-255 or `-1`. Wasm uses a length-prefixed string and reads
one byte in O(1) through the host import. C strings are NUL-terminated; the
runtime keeps a one-entry `(pointer, strlen)` cache that is cleared when the
string object is freed, so repeated `byte_at` on the same string costs one
scan then O(1) per byte and out-of-range indices still return `-1`.

**JSON.** `parse` computes the byte length once and passes it down; text is
sliced in runs into a Builder, escapes keep the old rules and messages,
numbers accumulate their token in a Builder before `parse_float`, and the
public API and `Result` errors are unchanged. `serialize` writes keys, values,
numbers and escapes into one Builder and returns `to_string()` once. A test
generates a 1,054,000+ byte JSON document in Velith, parses and re-serializes
it on native C and checks the output is byte-identical. A smaller generated
document runs the same round trip on Wasm; the 1 MB case is not in the
automated Wasm test because a 1 MB JSON parse in this VM's Wasm harness hit a
Wasm memory access error during development and Wasm runtime speed is not part
of the native benchmark claim.

**Measured result (same harness, same machine, same programs and flags).**
`sort` dropped from 825.98 ms to 7.11 ms (C qsort 4.72 ms, Node Array.sort
38.99 ms); `jsonparse` dropped from 1,197.54 ms to 73.57 ms (Node 23.65 ms,
C streaming floor 1.28 ms). `matmul`, `wordfreq`, `fib` and
`stringjoin` did not change materially; the benchmark C and Node programs were
not touched this turn. Remaining gaps are honest and still measured: matmul is
still about 3x C because of general `List<Float>` indexing, wordfreq is about
2.8x C because of the general `Map<String, Int>` and per-token key strings,
fib is about 3.0x C from call overhead, and JSON is still about 3.1x Node and
57x the task-specific C streaming parser because it builds a full `Json`
tree with per-string allocations and C's program is not a general JSON
library. The `jsonparse` benchmark still has no Wasm build because its source
uses native-only `std/io::read_file` (E0401), the same as v0.21.0.

## D-0045: Site controls and static layout sweep (v0.21.1)

Date: 2026-12-22. Status: accepted. Implemented in `docs/style.css`,
`docs/design-system.html`, `docs/learn.html`, `docs/learn.js`,
`scripts/build_learn.mjs`, the demo pages with nav controls and
`scripts/check_site.mjs`.

**Why.** A real-browser review of v0.21.0 found the Learn Copy button using
native browser styling and overlapping the filename, the Next button flush
with the footer edge, a wrapping status line that left `B` alone, step copy
that named a Run button that does not exist, and stretched empty cards.

**Base controls.** `style.css` and the inline design-system stylesheet now
set an explicit site appearance, border, background, text colour and font for
`button` and for `input`/`select`/`textarea`, so a control can never fall back
to the browser look even if a page forgets a class. Every `<button>` and
`<input>` in the built pages and every dynamically created button also
carries a class.

**Learn layout.** The code bar is a flex header with the filename ellipsizing
and the Copy button pinned beside it. The footer is a
`auto minmax(0, 1fr) auto` grid with token padding and nowrap buttons, so Back
and Next stay inset at 390, 1024 and 1440. The workspace switches to one
column below 1320px; cards align to start and fit their content, with a
180px minimum output area and internal scrolling. The status is `9.5px`
nowrap at desktop and moves to its own line below 600px. Cards, footers and
main padding use `--s-*` tokens.

**Header and guide overflow.** The browser sweep found the index header wide
at 1024 because it listed 13 demo links and the brand shrank to zero, and
`errors.html`/`language-v019.html` widened the page at 390 and 1024 because
`.code-block` had no styles. The index header now keeps the same six primary
links as other pages, `.wide-only` hides below 980px, `.brand` cannot shrink,
and `.code-block` is a token-styled mono block with `overflow-x:auto`.

**Verification.** `scripts/check_site.mjs` checks all 25 HTML files: 14 full
pages for tokens, header/theme/skip/main landmarks, classed controls and base
rules; Learn for the fixed-viewport, footer grid, card fit, status wrap and
padded-token rules; benchmarks for the padded card and table wrapper; guide
code blocks for mono font and horizontal scrolling; header brand and
breakpoint rules; 11 redirect stubs for canonical and JS targets. The 14 full
pages were then measured in a browser at 390, 1024 and 1440: no page overflow,
no unclassed/unstyled controls, no fixed-page scroll and no clipped text.

## D-0044: Learn tutorial, honest benchmarks, Sheets polish and pointer APIs (v0.21)

Date: 2026-12-22. Status: accepted. Implemented in `examples/learn/*.vel`,
`scripts/build_learn.mjs`, `docs/learn.html`, `docs/learn.js`,
`docs/learn-data.js`, `docs/playground.js`, `benchmarks/*`,
`benchmarks/runner.c`, `scripts/bench.mjs`, `docs/benchmarks.html`,
`docs/benchmarks-data.js`, `demos/sheets_engine.vel`, `demos/sheets.vel`,
`demos/sheets_test.vel`, `docs/sheets.html`, `compiler/src/web.ts`,
`demos/velith.js`, `scripts/check_demos.mjs` and `compiler/tests/v021.test.ts`.

**Why.** A visitor who tried Sheets had no clear next step to writing their
own program, benchmarks were not published as plain numbers, and the flagship
app lacked the spreadsheet gestures people expect. All three are addressed
without hosted services or money.

**Learn.** Each step is a real file in `examples/learn/` shown on its own
screen in the existing rail/section pattern. `scripts/build_learn.mjs` runs
the same `compileProject` bundle the playground uses and executes the Wasm
with a no-DOM loader and an in-memory store; it writes verified outputs into
`docs/learn-data.js` and exits non-zero if any snippet fails to compile or
run. `docs/learn.js` repeats that compile+run in the page, keeps a check on
the output console and offers `playground.html?source=<base64url>&run=1` for
the same snippet. The page itself does not scroll: body height is `100dvh`
with hidden overflow, content scrolls in panels, and Back/Next live in a
fixed footer. One snippet uses `web::on` with a target button supplied by the
step; the storage step uses an in-memory store in the runner so nothing is
left in localStorage.

**Benchmarks.** `scripts/bench.mjs` builds matched programs in three
languages for six tasks and runs each three times through
`benchmarks/runner.c`, which measures wall time with `CLOCK_MONOTONIC` and
peak child RSS with `wait4` (a tiny C runner avoids the ~15 MB Python fork
baseline in RSS). The script verifies all three outputs are identical before
writing `docs/benchmarks-data.js`; it never estimates or rounds to favour
Velith. Build time is one clean build (Velith includes Node compiler startup
and gcc; Node has no build step). Runtime includes process startup (about
1-2 ms native, ~40 ms Node). The C JSON program is a compact streaming
parser for the generated document shape, not a general tree library, and the
page says so. Velith's `sort` is an insertion sort in the runtime and
`std::json` builds a full tree with per-character string allocations; the page
explains both gaps. Wasm is compiled for every task and reported separately
with build time and module size only; no Wasm runtime or memory claim is made
because trial Wasm runs of the Map/JSON programs were much slower than native
and are not a useful headline.

**Sheets polish.** The engine `Sheet` gains a `Map<String,String>` of style
flags (`b`, `i`, `r`, `t`, `f`) per address, persisted as `!addr<TAB>style`
snapshot lines and cleared with the sheet. `style_toggle` and
`style_set_number` edit flags without recording undo; the app records one
undo snapshot per toolbar action. `get_display` stays plain for engine/CSV
tests; `get_display_styled` applies `t` (thousands) and `f` (fixed 2
decimals, rounded half away from zero via `floor(x * 100 + 0.5)` on the
absolute value) while leaving text and errors alone. `rewrite_formula`
shifts relative refs and preserves `$` anchors, leaves string literals
alone, and emits `#REF!` for out-of-bounds results; the lexer accepts
`#...!` as an error literal parsed to `Expr::Bad`. `fill_rect` tiles a source
rectangle down/right over the target bounding box (skipping the source),
rewrites formulas relative to each destination, and pushes undo;
`paste_tsv_from` does the same for internal clipboard pastes and pushes undo.
The app tracks the copied rectangle and only rewrites when the pasted text
equals the current range TSV, so external clipboard text pastes unchanged.
Layout widths/heights live in `velith-sheets-layout-v1` as comma lists.

**Pointer APIs and events.** `web` gains `event_x`/`event_y` (rounded
`clientX`/`clientY`), `capture` (`setPointerCapture` with the current
`pointerId` in a try/catch) and `element_at` (`document.elementFromPoint`,
falling back to body) so drag fill and resize work with touch implicit
capture and captured resize drags. `web::on` now passes `ev.target` as the
handler node (falling back to currentTarget), which lets one grid listener
dispatch header grips, the fill handle and cells; `element_at` is used on
fill move/up to find the cell under the pointer. Column widths clamp to
40-360 px and row heights to 18-140 px. The seeded sample styles make headers
bold, D2:D4 and D6 fixed 2 decimals; engine/CSV tests still use plain
`get_display`.

## D-0043: Velith Sheets flagship app, language/compiler support and app limits (v0.20)

Date: 2026-12-22. Status: accepted. Implemented in `demos/sheets_engine.vel`,
`demos/sheets.vel`, `demos/sheets_test.vel`, `docs/sheets.html`,
`compiler/src/web.ts`, `checker.ts`, `codegen_wasm.ts`, `codegen_c.ts`,
`driver.ts`, `demos/velith.js`, `scripts/build_demos.mjs`,
`scripts/build_playground.mjs`, `scripts/check_demos.mjs` and
`examples/playground/sheets.vel`.

**Why.** The language was capable enough for small demos but the site had no
substantial app a visitor would try first. A spreadsheet exercises strings,
floats, structs, lists, maps, closures, DOM events, storage, clipboard,
downloads and non-trivial algorithms entirely in Velith; where it hit a
missing capability we fixed the language rather than moving work to JS.

**Engine and split.** The pure engine lives in `demos/sheets_engine.vel`
(same-folder module import) and is built by the app, the Velith tests and the
playground preset. The Wasm app is `demos/sheets.vel`; `demos/sheets_test.vel`
holds 12 `#[test]` functions. The demo build skips `_engine.vel` and
`_test.vel` because they have no `main`. Values are stored as raw cell text
plus computed display values and error state in the engine; the store is a
`Map<String, String>` per cell; reverse dependencies are packed as
`"|A1|B2|"` strings in `Map<String, String>` (a `Map<String, List<String>>`
had corrupted on Wasm during development). Editing a cell uses
`recalc_from` over the reverse dependency graph (dependants only, typically
about 15 ms per edit in a 2,000-cell sheet including undo record and
serialization); load, import and undo snapshots use `recalc_all` (about
200 ms for 2,000 filled cells in Node's Wasm VM). Both are kept and tested.

**Language/compiler changes.** `web` gained `event_key`, `event_shift`,
`event_ctrl`, `event_alt`, `prevent_default`, `focus`, `select`, `copy_text`,
`download` and `paste_text(callback)` so a real grid can handle keyboard,
clipboard and file actions without JS handlers. The codegen now emits
`__vel_call_closure1s` for `paste_text` alone, not only for `fetch`. `_`
placeholders are allowed multiple times in enum variant payload patterns and
skipped by checker/codegen. Native links pass `-lm`. Wasm struct clone copies
`Map`/`Set` fields instead of losing them. Each fix has a test in
`compiler/tests/v020.test.ts` or the Sheets test suite.

**App limits.** The grid is fixed at 80 rows x 26 columns; no cell formatting,
charts, multiple sheets, fill handle, relative-reference rewriting on copy,
column resizing or formula auto-complete yet. Copy exports raw cell text
(formulas stay formulas); CSV export/import uses the stored/displayed sheet
text; errors are real string values displayed in cells. The app saves to
`localStorage` under `velith-sheets-v1`; no server or hosted service is used.
Bundle sizes grew: playground compiler 340,997 bytes (limit raised to
360,000), Sheets Wasm about 83.6 KB. CI remains BLOCKED by token scope;
macOS/Windows/clang/iOS remain UNVERIFIED and GPU remains BLOCKED.

## D-0041: Package manager, lockfile, git/registry sources and git-backed test registry (v0.18)

Date: 2026-12-22. Status: accepted. Design and formats in
`docs/spec/08-package-manager.md`; implemented in `compiler/src/pkg/` and
`compiler/src/manifest.ts`/`cli.ts`. Extends D-0036 (v0.13 manifests and local
path dependencies) and fills its planned lockfile, registry and publish parts.

**Why.** Velith built cleanly in one repo but had no way for another person
to depend on a package. The user asked for a real package ecosystem in the
language's own tooling with no hosted service, no account and no money:
lockfile, git and registry dependencies, add/install/update, publish/search/
info, proof with real packages and tests, honest docs and a live site page.

**Lockfile.** `velith.lock` has `version = 1`, `lock_hash`, and one sorted
`[[package]]` result per resolved package with exact `version`, `source`,
`checksum` and direct `dependencies` (`"name version"`). Sources are
`path+<rel>`, `git+<url>?tag=<t>#<commit>` (also `rev`/`branch`) and
`registry+<id>`. Checksums are SHA-256 of the archive for registry packages
and of sorted source files for path/git packages; `lock_hash` is SHA-256 of
the lock version and sorted entries. Resolution is deterministic and picks
one version per package name. Build/run/check validate the lock against the
manifest (missing/extra deps, source/git ref mismatch, range mismatch,
checksum/content changes, bad hash) and fail with E0408 naming
`velith update`; they materialize only locked packages. A path-only project
with no lock still builds as in v0.13; `velith update` writes a lock for it.

**Semver and resolution.** Versions are strict `MAJOR.MINOR.PATCH`; ranges
support exact, `^`, `~`, comparisons, `*`, AND (`/`comma/space) and `||` OR,
with 0.x minor as breaking. The resolver keeps constraints from every
requester, selects the highest registry version satisfying all ranges,
fetches git refs into a bare mirror and locks the full commit, reads
path/git manifests for transitive deps and the registry index metadata for
registry deps, reports source/range conflicts naming each requester, and
detects cycles before writing the lock. Registry archives are verified by
checksum before extraction; dependency cycles through registry packages are
E0408 errors, matching the requirement to detect them.

**Cache.** Everything fetched lives under `~/.velith/cache` (`VELITH_HOME`
overrides for tests/CI): git mirrors/checkouts by URL hash and commit,
registry extraction by name/version with a checksum marker. Nothing is
fetched into the project folder. `velith install` reads only the lockfile
(after validation), never picks a version, verifies checksums and is
idempotent (second run reports cached and changes nothing).

**Git-backed registry, not a service.** The official test registry is
`registry/` in opencodepers/velith: `index.json` (format 1, packages ->
name/description/license/versions -> archive/checksum/dependencies ranges)
and `registry/packages/<name>-<version>.tar.gz`. Archives are deterministic
ustar+gzip built in pure TypeScript from source files only: manifest
`files` when present, else `velith.toml`, `README.md`, `LICENSE` and `.vel`
files, skipping build/hidden/cache folders. Publishing checks lowercase
name, strict semver, allow-listed SPDX license, registry-only dependencies,
entry inclusion and version-not-taken, then writes archive+index for a
local registry checkout (this repo's `registry/`) or commits both to `main`
via the GitHub Git Data API with `GITHUB_TOKEN` for the official remote.
Token is read from the environment only and never written to any file,
lock, log or transcript. This gives publish/search/info with no server, no
account and no fee. Honest limits: no moderation, signatures, revocation,
mirrors, server-side tests, pre-release versions or multiple versions of
one package name in one build. Other remote URLs are read-only for publish.

**Names and imports.** Registry package names allow lowercase letters,
digits, `_`, `-` (start with a letter, max 64). Velith import names cannot
contain `-`, so packages with `-` are imported with `_` in its place
(`velith-text` -> `import velith_text`); the module loader tries the exact
name then `_` -> `-`. The dependency key still matches the package's own
name in `velith.toml`.

**Proof.** `v018.test.ts` (10 tests) covers semver and highest matching
version, archive source-only rules and determinism, publish validation and
version-taken rejection, `add` manifest edit and lock changes, clean-cache
`install` and idempotence, build/run through lock, transitive deps and
conflicts, registry cycle detection, git tag/rev/branch commit locks and
cache location, manifest/lock mismatch and lock-hash errors, path content
hash changes and changed registry archive checksums. Real shipped packages:
`velith-text` 1.0.0 and `velith-stats` 1.1.0 in `packages/`; `report` in
`examples/packages/report` imports both through its committed lock;
`examples/packages/transcript.txt` is captured from a real publish, add,
delete-cache, install, build and run session. `docs/packages.html` reads
`registry/index.json` live (the demo build copies `registry/` to
`docs/registry/` for GitHub Pages) and the index is linked from the site
rail.

**Not built yet.** `velith remove`, `velith login`, `dev-dependencies`,
foreign pip/npm/cargo sources, mirrors, hosted registry features,
pre-release versions, multiple versions per package name in one build,
signing and install scripts. Remote publish race on `main` is resolved by
the losing commit being rejected; no server-side lock. Wasm cycle collection
and the v0.17 platform/CI blocks are unchanged.

## D-0040: C reference counting, cycle collector and leak harness (v0.17)

Date: 2026-12-22. Status: accepted. Design in `docs/spec/18-native-memory.md`;
cross-references in `04-memory.md`, `02-syntax.md`, `docs/spec/README.md` and
`README.md`. Supersedes every earlier "the C back end does not free heap
memory" limit (v0.5, v0.11, v0.12, v0.16); the old limits were honest for
their release, and native memory is now freed.

**Why.** The C back end never freed heap memory, so long-running native
tools leaked on every string, list, map, set, closure, enum payload or struct
holding one. Wasm already had expression ownership, refcounting and drop at
scope exit. The user asked to fix native memory without changing the
language or Wasm rules, prove it with a counting allocator, and update the
docs honestly.

**Managed objects and type ops.** Every C heap object starts with a `Vel_Obj`
header: `refs` (`-1` means immortal), `kind`, class callbacks (drop,
free-storage, trace), registry links and cycle-collector `trial`/`mark`.
Strings are `const char*` into the bytes after the header; string literals
become static immortal objects (`refs = -1`), not registered. Lists, maps,
sets and closures are pointer handles with headers. `Vel_TypeOps` carries
size plus clone/drop/trace callbacks; primitives use `memcpy`, strings and
handles retain/release, and generated struct/enum functions walk fields or
the active variant payload. Lists and maps/sets store their element, key
and value operations in their headers, so one generic runtime copies,
drops and traces any nested Velith type. Closures carry a `Vel_ClosureOps`
for the generated capture environment; drop/trace release and visit every
captured value. Runtime allocations go through `VEL_ALLOC`/`VEL_CALLOC`/
`VEL_REALLOC`/`VEL_FREE` so the leak harness can interpose a counting
allocator without changing generated C.

**Ownership in generated C.** This mirrors the Wasm rules: every expression
result is owned; reading a variable clones/retains; parameters, captures and
match bindings are borrowed; function/closure arguments are owned temps
dropped after the call; constructors and container inserts take ownership
where documented, while container copies/remove paths clone and drop keys
and values; locals and temporaries drop in reverse at block exit; `break`,
`continue`, `return` and `?` run the same cleanup for the scopes they leave.
Structs and enums have value semantics and deep-clone fields (nested handles
retain, so recursive structs are safe), while strings, lists, maps, sets
and closures are shared handles. Generated C stays readable with calls to
`vel_ops_clone`/`vel_ops_drop`/`vel_ops_trace` rather than raw pointer
juggling.

**Cycle rule.** Reference counting alone cannot free cycles, for example a
`Node` whose `List<Node>` children list contains a copy of that node, or a
closure that captures the list holding it. The C runtime registers every
non-immortal managed object in a global list and uses trial deletion: save
`trial = refs`; for every internal trace edge subtract one from the child's
`trial`; mark objects with `trial > 0` (they have an external reference) and
propagate liveness through children; every unmarked object is cyclic garbage.
Before freeing the garbage group, decrement the `refs` of live children for
every garbage-to-live edge, then free each garbage object's storage without
recursively dropping its garbage children. Collection is attempted at every
block exit via `vel_cycle_maybe_collect()` after scope cleanup, when
allocations since the last pass reach a threshold (`1024`, or the live object
count if larger), and at function returns/loop bodies; `main` runs a full
`vel_cycle_collect()` at program exit. The rule is: cyclic garbage is freed at
the next collection point after the external reference drops, reachable
cycles stay valid, and recursive data cannot leak forever in a long loop.
Wasm keeps its existing rule (cycles in Wasm are still not collected, known
limit) because this release targets the native leak and adding Wasm tracing
would touch its heap layout.

**Proof.** `compiler/tests/leak_harness.ts` compiles generated C with
`-DVEL_COUNTING_ALLOC`, renames the entry to `vel_program_main`, links a
counting allocator (live allocation count, live bytes, peak bytes, total
allocations) and a driver that calls the entry repeatedly. It fails on any
growth between iterations or any live allocation at the end. `v017.test.ts`
wires this into normal `npm test` for strings, lists, maps, sets, closures,
structs, enums, recursive list/map/closure cycles, reachable-cycle and
garbage-to-live-edge cases, JSON parse/serialize, the real todo CLI, and a
1,000,000-iteration create/drop stress case. Measured with gcc `-O2 -std=c99`
and the counting allocator: stress peak **432 bytes**, final **0 live bytes /
0 live allocations** over 8,000,000 total allocations; every other program
also ended at 0 live bytes across repeated runs.

**What is not freed.** Static literals are immortal static storage. Cyclic
garbage waits for the next collection point. A runtime error/panic exits
without cleanup (OS reclaims the process). libc may cache freed blocks; the
runtime calls `free` on every allocation. Wasm cycles are still not
collected. No GC threshold is exposed to user code.

## D-0039: Map and Set as built-in hash collections (v0.16)

Date: 2026-12-21. Status: accepted. Design in `docs/spec/17-collections.md`;
cross-references in `02-syntax.md`, `03-types.md`, `docs/spec/README.md` and
`README.md`.

**Built-in types, not a library class.** `Map<K, V>` and `Set<T>` are
built-in checker types, IR `collection` expressions and back-end runtime
hash tables. The language has generic functions but not generic structs or
user enums, and no traits, so a hash map written in Velith could not provide
one API over `String`, `Int` and `Float` keys with value-type storage. The
checker resolves `Map`/`Set`, reserves the names, requires the type argument
count (E0323) and validates key types. `Map::new()` and `Set::new()` parse as
variant nodes and are special-cased in the checker and IR builder. `Map` and
`Set` are heap values with reference semantics like `List<T>`: copying shares
the table.

**API.** `Map`: `insert(K, V) -> Unit`, `get(K) -> Option<V>`,
`get_or(K, V) -> V`, `remove(K) -> Option<V>`, `contains(K) -> Bool`,
`length() -> Int`, `is_empty() -> Bool`, `clear() -> Unit`,
`keys() -> List<K>`, `values() -> List<V>`. `Set`: `add(T) -> Unit`,
`remove(T) -> Bool`, `contains(T) -> Bool`, `length() -> Int`,
`clear() -> Unit`, `to_list() -> List<T>`. `get`/`remove` reuse `Option<T>`
from v0.15, so they work with `match`, `?` and `unwrap`/`expect`.
`insert` returns `Unit` rather than the old value; replacement still drops
the replaced heap value on Wasm.

**Key types and hashing.** Keys are `String` (UTF-8 byte hash and byte
equality), `Int` (64-bit mix) and `Float` (bit pattern). Other key types are
E0328 with the found type and a help line. The key kind is stored in the
table header, so one generic implementation handles all three types and
`Set` reuses the map table with a dummy value slot. `keys`, `values` and
`to_list` are dense arrays, which gives deterministic insertion order:
replace keeps position, remove shifts later entries down, re-add appends.
Rehash changes only the bucket index array, never the dense arrays.

**Iteration.** There is no tuple type or destructuring pattern in the
grammar. Adding `for (key, value) in map` would require new syntax and
match machinery beyond this release, so v0.16 keeps `for key in map.keys()`
(read the value with `get_or` or `get`) and documents it. `for x in map` is
E0301 with that exact hint.

**Memory.** Wasm maps use an 80-byte payload with a 16-byte standard block
header, dense i64 key/value slot arrays, an i32 bucket index array and
scratch slots for returned `Option` payloads. Arrays are allocated with
`__vel_alloc` and freed with `free_raw`. Drop functions specialized per
`Map`/`Set` type release contained heap keys/values, free the arrays and
the table. `clear` drops contents and resets arrays. The allocator reuses
the freed blocks, so create/insert/remove/drop loops stay flat (tested over
100,000 iterations). C uses a generic `Vel_Map` runtime helper; at v0.16 C
still did not free heap memory (superseded by D-0040 in v0.17).

**Tools, code and docs.** Formatter prints `Map<K, V>`, `Set<T>`,
`Map::new()` and `Set::new()` canonically and is idempotent; linter has no
false unused warnings on collection values. Real code is updated:
`examples/todo` resolves ids with `Map<Int, Int>`, `demos/budget.vel` totals
categories with `Map<String, Float>`, a new `demos/wordfreq.vel` and
`docs/wordfreq.html` group and count words with `Map` and `Set`, and the
playground gets a tenth preset, **Map and Set**. Tests and limits are in
chapter 17.

## D-0038: Error handling with Result, Option, `?` and panic (v0.15)

Date: 2026-12-21. Status: accepted. Design in
`docs/spec/16-error-handling.md`; cross-references in `02-syntax.md`,
`03-types.md`, `07-toolchain.md`, `13-apps-and-stdlib.md`,
`14-cli-packages-and-native-stdlib.md`,
`15-browser-storage-fetch-timers.md` and `README.md`.

**Built-in generic enums.** `Result<T, E>` (`Ok`, `Err`) and `Option<T>`
(`Some`, `None`) are built-in enums with payloads. They reuse the existing
enum machinery: the checker gives them `EnumType.args`, and the IR builder
monomorphizes each concrete argument list into a normal `IrEnum` named
`Result__Int__String`, `Option__Int`, and so on. They work as return types,
fields, list elements and `match` values, and the short forms `Ok`, `Err`,
`Some` and bare `None` parse to qualified variants so formatter output is
canonical and diagnostics name the full variant. Generic user enums stay
out of scope for now; only these two built-ins carry type arguments.

**`?` operator.** `expr?` on `Result<T, E>` unwraps to `T` on `Ok` and
returns `Err(e)` early; on `Option<T>` it unwraps to `T` on `Some` and
returns `None` early. It requires the enclosing function to return the same
enum kind: `Result<U, E>` for a Result operand (the success type `U` may
differ, which is needed by stdlib helpers such as `parse_escape`), and
`Option<U>` for an Option operand. A different return type is E0327 with a
help line suggesting the return type or `match`/`.unwrap()`; a Result error
type mismatch is E0301 with a help line naming both error types. Non-Result/
Option operands are E0327. `main` cannot return Result/Option, so the help
for `?` in `main` suggests handling the value or moving the code into a
function with the matching return type.

**unwrap, expect and panic.** Both enums get `unwrap()` and `expect(message)`.
They lower in the IR builder to a normal `match` whose failure arm calls the
new `panic(String)` built-in, so codegen only needs one new operation per
back end. The panic message includes the file and line of the method call
(`at file:line`); Result payloads of type `String` are included. `panic` fits
any expected type. Native code calls `vel_panic`, which prints `panic: <msg>`
to stderr and exits 1. Wasm imports `env.panic(i32) -> ()`, then emits
`unreachable`; the loader reads the message, logs `panic: <msg>` with
`console.error` and throws an `Error`, so pages catch it into their error
state instead of dying as a bare trap. The Node driver throws a
`WebAssembly.RuntimeError("panic: <msg>")`.

**Honest standard library.** Breaking changes, documented in CHANGELOG with a
migration note: `parse_int(s) -> Result<Int, String>`, `parse_float(s) ->
Result<Float, String>`; old behavior only as `parse_int_or(s, default)` and
`parse_float_or(s, default)`. Native error text is `invalid integer: <s>` /
`invalid float: <s>`; Wasm uses literal `invalid integer` / `invalid float`
through new `parse_i64_ok` / `parse_f64_ok` host imports that report whether
the existing parse imports accept the text. `std/io read_file ->
Result<String, String>` (`Err` text `io::read_file: <reason>`) and
`write_file -> Result<Bool, String>` (`Ok(true)`, `Err` text
`io::write_file: <reason>`; `Bool` avoids a Unit enum payload). `append_file`
and the other io calls keep their signatures. `std/json parse ->
Result<Json, String>` with the existing reason and byte position; get/set/
as_* still assert on misuse because changing those to Result is a larger
API change and missing keys already return `Json::Null`. `web::fetch` changes
`on_done` to `fn(String) -> Unit` with the body only; non-2xx responses go to
`on_error("HTTP <status>: <body>")`, keeping network and timeout errors as
before. The loader calls `__vel_call_closure1s` for both callbacks; the old
`__vel_call_closure2is` export stays emitted for compatibility but is unused
by fetch.

**Real code and teaching.** `examples/todo` uses `Result`/`?` for file reads,
writes and JSON, `parse_int_or` for ids, and reports invalid JSON, missing
ids and save failures with exit 1. `demos/budget.vel` uses `parse_float` for
bad amounts, `Result`/`?` for stored JSON and a `Result` wrapper for blocked
storage; `demos/weather.vel` handles JSON and fetch errors; a new playground
preset `errors` shows `?` end to end; `docs/errors.html` teaches five small
examples with real Wasm outputs. Limits: `?` cannot escape a `Unit` function
(use `match` or a helper), `main` returns `Unit` or `Int`, Result/Option
cannot use `==`, and `Unit` is not an enum payload.

## D-0037: Browser storage, fetch, timers and the live weather page (v0.14)

Date: 2026-12-21. Status: accepted. Design in
`docs/spec/15-browser-storage-fetch-timers.md`; cross-references in
`07-toolchain.md`, `10-web-and-playground.md` and `README.md`.

**Browser storage.** The `web` module gains `storage_available`,
`storage_get`, `storage_set`, `storage_remove` and `storage_clear`, backed by
`localStorage` in the loader. Velith has no `Option<T>` yet, so
`storage_get` returns the stored text or `""` for a missing key or blocked
storage. Writers return `""` on success or a plain error string:
`"storage is not available"` or `"storage is full"` (quota errors detected by
name or code). Error text is data, not a trap, so apps can show it. All
strings use the existing Wasm string ABI and refcounting; the loader
allocates returned strings and Wasm drops argument strings. `storage_clear`
removes every key for the origin, so the budget reset uses
`storage_remove` for its own key to keep the site theme.

**Fetch with callbacks.** `web::fetch(url, on_done, on_error [, timeout_ms])`
uses the v0.11/v0.12 function-value support. `on_done: fn(Int, String) ->
Unit` receives the HTTP status and body text for every HTTP response,
including non-200 statuses, so the callback decides what an HTTP error means;
`on_error: fn(String) -> Unit` receives `"fetch failed: <reason>"` or
`"request timed out after N ms"`. The default timeout is 10000 ms; zero or
less also uses the default. Both callback closures move to the loader, stay
alive until exactly one callback runs, and are dropped afterwards. The Wasm
module exports `__vel_call_closure2is` and `__vel_call_closure1s` wrappers
that call the closure target and then drop the body/message string. This
keeps captured values alive during the request and keeps memory flat over
many requests (tested over 2500 fetches). JSON bodies go directly to
`std/json`.

**Timers.** `set_timeout(delay_ms, callback) -> Int`,
`set_interval(delay_ms, callback) -> Int`, `clear_timeout(id)` and
`clear_interval(id)` use the same closure move-and-drop rules: a timeout
closure drops after it fires; an interval closure stays alive across ticks
and drops when cleared (or if its callback throws). Unknown ids are no-ops.
`__vel_drop_closure`, `__vel_call_closure0` and `__vel_call_closure1` are
shared with `web::on`.

**Budget persistence.** `demos/budget.vel` stores its `List<Expense>` as a
JSON array under `velith-budget-expenses-v1` using `std/json`. First visit
shows an empty state and a note; add, delete and reset save the list and show
a storage error if saving fails; reset empties the list and removes the key.
Storage being unavailable gives a clear note and the app still works in
memory.

**Live weather page.** `demos/weather.vel` -> `docs/weather.html` reads the
keyless public Open-Meteo API for Berlin, Tokyo and New York, shows loading,
ready and error states, and has Retry and a request token that ignores stale
answers. The page uses the same design tokens, top bar, rail and footer as
the other apps. No API key or server proxy is needed.

**Playground and tooling.** No new diagnostic code: callback/type errors are
E0301, arity errors E0303, and native `web` stays E0401. The formatter and
linter need no new syntax or warning code. The playground adds an eighth
preset `live` from `examples/playground/live.vel` (storage, fetch, timer) and
now updates `#pg-output` and the status line when async callback lines
arrive; a run counter ignores lines from an older run. The bundle is
223,979 bytes (218.7 KB). `scripts/check_demos.mjs` runs the live preset with
injected fake storage and fetch. Tests in `compiler/tests/v014.test.ts` cover
all new calls, memory flatness, budget and weather with fakes, and a real
Open-Meteo test that skips with a clear `network unavailable:` note when the
network probe fails.

## D-0036: Manifests, path dependencies, native std/io, std/json and the todo CLI (v0.13)

Date: 2026-12-21. Status: accepted. Design in
`docs/spec/14-cli-packages-and-native-stdlib.md`; cross-references in
`06-modules.md`, `07-toolchain.md`, `08-package-manager.md` and `README.md`.

**Manifest and path dependencies.** `velith.toml` uses a small strict TOML
subset: `name`, `version`, `entry`, optional `[package]` section and optional
`[dependencies]` with `name = { path = "../folder" }` (or a bare string
path). A dependency must be a folder with its own manifest whose `name`
matches the key. Dependencies are transitive, cycles and duplicate paths stop
with E0407, and every manifest problem is E0407 with the file and line. No
registry, lockfile or version resolution is added yet; that keeps v0.13
small while fixing the manifest shape users see today. `velith init <name>`
creates `velith.toml` plus `src/main.vel`. `velith build`, `run`, `check` and
`emit-c` with no file read the closest manifest upward from the current
folder; native output defaults to `dist/<name>` and Wasm to `dist/<name>.wasm`.
An explicit source file still works and uses the closest manifest for
dependencies. `velith run ... -- args` passes the arguments to the program.

**Import rules.** Local files stay first, so existing modules are unchanged.
Then an exact dependency package name loads its manifest entry; a plain
module name is searched in dependency entry folders; then standard library
(`tensor`, `nn`, `json`); then built-in `io`. `::` and `/` module paths let
`std::io`, `std/io`, `std::json` and `std/json` work, with default alias
`io` or `json`. Full-path calls such as `std::io::read_file` work through
the existing raw-module alias rewrite.

**`std/io` is a native built-in.** It is metadata (`compiler/src/io.ts`) like
`web`, checked by the type checker, lowered to an `io` IR call and emitted as
`vel_io_*` helpers in C. Wasm rejects it with E0401 because a browser
sandbox has no real file system, args or stderr. `print` and `eprintln` add
no newline; `eprintln` adds one, as its name says. `read_line` returns `""`
at end of input. `list_dir` sorts names and omits `.` and `..`. `args`
returns `argv[1..]`. The C back end still does not free heap memory, so the
existing memory rule is unchanged.

**`std/json` is pure Velith.** `stdlib/json.vel` defines a recursive
`enum Json` (`Null`, `Bool`, `Number(Float)`, `String`, `Array(List<Json>)`,
`Object(List<JsonField>)`) with parse, serialize, key/index get and set,
array push, constructors and typed reads. Keeping it in Velith means it works
on C and Wasm, the playground bundles it automatically, and the JSON code
does not live in two back ends. Numbers are `Float` because Velith has one
numeric type for JSON. Missing object keys return `Json::Null` because there
is no `Option<T>` yet. Invalid JSON stops with `invalid JSON: <reason> at
byte N`, and wrong-kind access has a clear message. `from_codepoint(Int) ->
String` was added on both back ends to decode `\uXXXX` escapes, including
surrogate pairs.

**Todo app proof.** `examples/todo/` is the project `velith init todo` makes,
then filled in: a manifest, `src/main.vel` with `std::io` and `std::json`,
a README and a recorded transcript. It stores items in `todo.json` (or
`VELITH_TODO_FILE` / `--file`), supports add, list, done, remove, clear and
help, filters `all`/`open`/`done`, sorts open items before done items and by
title, and moves ids down after `remove`. Open items first, then done, keeps
the useful work visible without a separate database.

**Tooling.** No new diagnostic range is added: manifest problems are E0407,
Wasm `std/io` is E0401, and `std/io` argument errors reuse E0301/E0303/E0406.
Formatter import output needs no new syntax code; linter W0501 now computes
the default alias from the last `::` or `/` segment and marks full-path
calls used. The playground gets a seventh preset (`json`) from
`examples/playground/json.vel` with no browser-specific code.

## D-0035: Stateful web handlers and the standard library (v0.12)

Date: 2026-12-21. Status: accepted. Design in
`docs/spec/13-apps-and-stdlib.md`; cross-references in `02-syntax.md`,
`10-web-and-playground.md` and `README.md`.

**Capturing closures in `web::on`.** `web::on(node, event, handler)` now
takes either a `String` top-level handler name (unchanged) or a function value
of type `fn() -> Unit` or `fn(Node) -> Unit`. This reuses the v0.11 closure
machinery. A closure passed to `web::on` moves one owned reference into the
loader's listener registry. The Wasm module exports `__vel_drop_closure`,
`__vel_call_closure0` and `__vel_call_closure1`; the loader calls the right
dispatcher and passes the event target (or the bound node). Replacing a
listener for the same node and event drops the old closure, so a loop that
rebinds a handler keeps memory flat. Handlers still must return `Unit`; wrong
arity or result type is E0301/E0303.

**State cell pattern.** Captured bindings stay read-only (E0318), so app state
between clicks uses a shared `List<T>` created in `main` and captured by the
closures. `push`, `insert`, `remove_at` and `pop` mutate the shared list, and
all handlers see the same contents. Scalar captures remain copies. This is
small, explicit and needs no new type or reference syntax. No cycle collector
is added; live listeners hold their closure until replaced or until the page
closes.

**Built-in standard library functions.** The string, list and math depth is
added as built-in functions without imports, like `len`, `push` and `map`,
because the language has no module-level trait/overload system yet. Strings:
`split`, `join`, `trim`, `replace`, `contains`, `index_of`, `starts_with`,
`ends_with`, `upper`, `lower`, `parse_int`, `parse_float`, `char_at`, `slice`,
`from_int`, `from_float`. Lists: `pop`, `insert`, `remove_at`, `index_of`,
`contains`, `find`, `sort`, `sort_by`, `reverse`, `slice`. Math: `abs`, `floor`,
`ceil`, `round`, `min`, `max`, `pow`, `sqrt`, `random`. `index_of`, `contains`
and `slice` choose the String or List form from the first argument type.
String indexes are UTF-8 byte offsets. `find` returns an index or `-1` because
Velith has no `Option<T>` yet; `parse_int`/`parse_float` stop with a clear
runtime error on bad input for the same reason. List `sort` is limited to
Int/Float/String elements; `sort_by` takes a comparator function value and
works for any element type. `random(seed)` is a pure deterministic mix, equal
on C and Wasm.

**Real app proof.** A second app, `demos/budget.vel`, builds a budget tracker
page (`docs/budget.html`) with closures capturing a shared `List<Expense>`, a
filter, totals, per-category totals and delete. The tasks app stays the
simpler demo. No new rail panel is added; both apps are own pages sharing the
design system and top navigation, and the budget page uses the rail
component for its category filter buttons.

## D-0034: Struct methods, enum fields/lists and function values with captures (v0.11)

Date: 2026-12-21. Status: accepted. Design in
`docs/spec/12-methods-and-functions.md`; cross-references in `02-syntax.md`,
`03-types.md`, `04-memory.md` and `06-modules.md`.

**Methods use a receiver parameter.** The syntax is
`fn (p: Point) len() -> Float { ... }`, called as `p.len()`. The receiver is
parameter 0 and is passed by value; methods are ordinary module functions
with a mangled name (`Struct$method`), so imports, lists, fields and `match`
results work without dynamic dispatch. Methods cannot declare type parameters
and are not first-class values. Wrong receiver, unknown method and argument
errors are E0320/E0303/E0301.

**Enums are ordinary field and list element types.** The C back end now emits
enum declarations before struct declarations and returns enum values by
value; Wasm already had the layout. `match p.status` and `match xs[i]` use the
same clone/drop rules as other payload reads. D-0033's reason for excluding
`examples/playground/types.vel` from the parity test is gone.

**Function values and closures.** The type is `fn(T, ...) -> R` and values
come from top-level function names and nested named functions. A nested
function that reads an outer local captures it **by value** at closure
creation; captured bindings are read-only inside the nested function (E0318
for assignment). Captures are transitive. The v0.6 rule that all captures
are E0318 is replaced: reading outer variables is now supported by value.
There is no anonymous function expression syntax in v0.11; nested named
functions and top-level functions are the closure forms. Generic functions
as values, built-ins as values, method values and capturing `web::on`
handlers are rejected with clear errors (E0326/E0304/E0320), not half-supported.
Recursive nested functions may capture outer values; recursive calls use the
same closure environment and work on both back ends.

**Runtime representation.** Wasm closures are reference-counted heap blocks
holding a call-table index, a per-target environment-drop table index and
one slot per captured value. A function value table and `call_indirect`
dispatch calls; non-capturing targets get a tiny wrapper, captured nested
functions take the environment pointer directly. Captured heap values are
retained/cloned on creation and dropped by the per-target drop function when
the closure count reaches zero. The C back end uses `Vel_Closure` (function
pointer plus a generated environment struct) and copies captures by value;
C still does not free heap memory, as before. Cycles through closures are not
collected (same limit as the existing cycle limit).

**`map`, `filter` and `fold` are built-ins.** `map(xs, f): List<U>`,
`filter(xs, pred): List<T>`, `fold(xs, init, f): U` with `f: fn(U, T) -> U`.
They work on `List<T>` without an import, evaluate the list and function
once, return a new list for `map`/`filter`, and let the back ends generate
loops that call the closure. Names are reserved like other built-ins.

The formatter and linter understand method declarations, `method_call`
expressions and `fn(...)` types; a function value used as an argument or value
counts as a call for W0507. The tasks demo proves the features together: a
`Task.row()` method builds each row and `fold(seed, list, attach_row)` appends
the sample rows through a function value. No new rail panel is added because
the tasks page already shows the same app with the new syntax.

## D-0033: Playground multi-file projects, bundled stdlib and generated presets (v0.10)

Date: 2026-12-21. Status: accepted. Spec changes in
`docs/spec/10-web-and-playground.md`, `06-modules.md`, `07-toolchain.md` and
`11-tensors.md`.

**Virtual project files in the same module loader.** The CLI module loader
(`compiler/src/modules.ts`) accepts optional virtual `files` and `stdlib`
maps. With them, `import name` resolves `name.vel` in the project map first,
then the bundled standard library (`tensor`, `nn`), while `import web` stays
the built-in DOM module. Cycles, missing files and missing exports give the
same E0406 errors and positions as the CLI. `browser.ts` exposes
`compileProject(files, entry)` and keeps `compile(source)` for single-file
callers. Virtual paths join without the host working directory, so the same
test passes in Node and the browser. The CLI path with no virtual maps is
unchanged.

**Bundled stdlib and generated presets.** `scripts/build_playground.mjs`
reads every `stdlib/*.vel` and the playground example sources from
`examples/` at build time, then esbuild injects them as virtual modules
(`virtual:velith-stdlib`, `virtual:velith-presets`). No stdlib or preset text
is copied by hand. The five presets are XOR training
(`examples/train_xor.vel`), DOM panel (`examples/playground/dom.vel`), struct
+ match + list (`examples/playground/types.vel`), two-file module
(`examples/playground/modules/main.vel` and `math.vel`) and tensor shapes +
matmul (`examples/playground/tensor_shapes.vel`). The example files under
`examples/playground/` stay out of the top-level `examples/` native/Wasm
parity test because the DOM example is Wasm-only and the types example uses
an enum field that the C back end cannot declare yet. The bundle grew from
about 124 KB to 152.3 KB (155,942 bytes), mostly the bundled stdlib source.

**Playground IDE.** `docs/playground.html` and `docs/playground.js` keep the
same two-column tool page, tokens, theme switch and scrollbars. A file tab
strip adds, renames, deletes and selects project files; an Entry select picks
the root file; the whole project saves in `localStorage`
(`velith-playground-project-v1`) and Reset reloads the current preset.
Ctrl/Cmd+Enter runs. Each compile error is a clickable item with file, line,
column and plain message; clicking opens that file and selects the spot. The
status line shows compile time, run time, line count and Wasm size. Limits:
flat project names only (letters, digits, underscores and `.vel`; no folders
or packages), the stdlib is a build-time snapshot, the compiler reports the
first error per compile, and compilation runs on the main thread.

## D-0032: Fast Wasm field and list access for hot loops (v0.9)

Date: 2026-12-21. Status: accepted. Code in `compiler/src/codegen_wasm.ts`;
spec pointer in `docs/spec/11-tensors.md` (Performance section).

The Wasm back end used to clone and drop the whole struct for every field
read (`a.data`), and clone and drop the list for every index read
(`a.data[i]`), then call the `list_at` helper for the bounds check. In a
matmul inner loop that meant several heap allocations and reference-count
calls per multiply-add (about 0.015 GFLOP/s on the first benchmark).

Now a field read on a variable or a field chain rooted at a variable borrows
the struct pointer, and a list index whose base is such a name borrows the
list pointer. There is no clone, allocation or drop for the base. For the
indexed element, a heap element is still cloned once; a numeric element is
copied. The bounds check and slot address are emitted inline:
`index < 0 || index >= length` traps, then `data + index * 8`. The fallback
path for temporary expressions keeps the old ownership behaviour.

This keeps the language semantics (values are still copied by assignment and
return; reference counting still frees lists and structs) and makes tight
numeric loops over `List<Float>` fields fast. With this change the matmul
benchmark moved from about 0.015 to 0.77-1.24 GFLOP/s on Wasm for sizes 16
to 96; native stays around 1.4-2.3 GFLOP/s measured through process start.
The numbers are recorded in `PROGRESS.md`.

## D-0031: Tensor, reverse-mode autodiff, `nn` and training demo (v0.9)

Date: 2026-12-21. Status: accepted. Spec in `docs/spec/11-tensors.md`; index
entry in `docs/spec/README.md`.

**Tensor as a standard library struct.** `stdlib/tensor.vel` is loaded by
`import tensor`; `stdlib/nn.vel` is loaded by `import nn`. The module loader
looks next to the importer first, then in `stdlib/`, and gives standard
library modules stable internal prefixes (`__std_tensor__`, `__std_nn__`).
`tensor::Tensor` is a struct with `data: List<Float>` and `shape:
List<Int>`, plus autodiff fields. On Wasm, `List<Float>` is a contiguous
array of 8-byte f64 slots in linear memory; on C it is the list's contiguous
double array. Writing the tensor library in Velith means one implementation
runs on both back ends and in Wasm without a new code generator or runtime
ABI. Tensor buffers and shapes use the existing list reference counting on
Wasm; they are freed when the last handle drops. The C back end keeps its
existing limit (no heap freeing). The graph is acyclic and is freed the same
way.

**Operations and shape checks.** `tensor` exports `zeros`, `ones`, `filled`,
`from_list`, `variable`, `add`, `sub`, `mul`, `div`, `scale`, `matmul`,
`relu`, `sigmoid`, `tanh`, `sum`, `mean`, `transpose`, `reshape`, `shape`,
`item`, `to_float`, `shape_text` and `grad`. `+ - * /` on two Tensors are the
element-wise operations; `Tensor * Float` and `Float * Tensor` are scalar
multiply. The checker lowers Tensor operators to the library functions. Every
op checks shapes. When shapes are static (shape list literals tracked through
tensor expressions and immutable `let` bindings), the checker reports a
compile-time error E0325 with the operation and both shapes, including
reshape/from_list element counts and positive dimensions. Otherwise the
library checks at run time with an `assert` message that names the operation
and both shapes, and stops with a runtime error. Reason: E0325 gives fast
feedback for the common literal shapes; runtime checks cover shapes that
depend on parameters, branches or loops. Tracking shapes in the checker,
rather than in a new type system, keeps generics and inference unchanged.

**Automatic differentiation.** Each Tensor carries a graph node: op code,
parent tensors, saved scalar and leaf tag. `tensor::variable(data, shape, id)`
creates a parameter leaf with a positive id; constructors create constant
leaves with tag 0. `tensor::grad(loss, params)` requires a scalar loss and
runs a reverse-mode pullback from adjoint ones over the graph, returning one
gradient tensor per parameter with the same shape. Differentiable ops are
add, sub, mul, div, scale, matmul, relu, sigmoid, tanh, sum, mean, reshape,
transpose and `augment` (a bias-column helper), with the formulas in
`docs/spec/11-tensors.md`. `zeros`,
`ones`, `filled` and `from_list` are constants (not parameters); `shape`,
`item`, `to_float` and `grad` are not in the graph. A non-scalar loss, a
non-variable parameter, a parameter missing from the graph, or an unknown op
stops with a clear error. The graph is acyclic (parents only), so Wasm
reference counting frees it after use; `grad` does not modify parameters.
Reason: explicit graph nodes on Tensor values keep the API `grad(loss,
params)` without a global tape or globals in the language, and reverse mode
matches the cost model of training.

**`nn` module and training.** `nn` exports `Linear { weight: Tensor }`,
`linear(in_dim, out_dim, seed)`, `forward(layer, x)`, `mse(pred, target)`,
`sgd_one(param, grad, lr)`, `sgd(params, grads, lr)` and `predict`. A linear
layer stores one augmented weight of shape `[in_dim + 1, out_dim]` whose
last row is the bias, so forward is `matmul(augment(x), weight)` and needs
no broadcast op. `tensor::augment` appends a column of 1.0 and is
differentiable (backward takes the first `input_dim` columns of the
adjoint); rebuilding the input list with `from_list` would have cut hidden
layers out of the graph, which `augment` avoids. `seed` is both the deterministic initializer seed and the
parameter id; layers use different seeds. SGD returns new leaf tensors with
the same ids and shapes. `examples/train_xor.vel` trains a 2-4-1 XOR network
and prints falling loss. `demos/train.vel` exports `train_report`, which
returns checkpoints of epoch, loss and the four predictions; the eleventh
rail panel plays those real Wasm checkpoints with Start/Stop and an iteration
count. Reason: an augmented weight keeps the layer a single parameter and
one matmul, which keeps the demo fast and the code readable.

**Performance.** `benchmarks/matmul.vel` plus `scripts/bench_matmul.mjs`
measure square matrix multiply on native and Wasm. The `matmul` inner loop
keeps row/column bases in locals and accumulates one scalar per output; no
list or string allocation happens inside the `i`, `j`, `k` loops. The only
allocation is the output buffer (capacity doubling by `push`), so the Wasm
back end does not re-allocate per element. Numbers are recorded in
`PROGRESS.md`.

## D-0030: Tests use `#[test]`; `assert` takes an optional message (v0.8)

Date: 2026-12-21. Status: accepted. Spec changes in `docs/spec/02-syntax.md`
and `docs/spec/07-toolchain.md`.

Test syntax is a `#[test]` attribute on its own line above a top-level
`fn`. The only parameters allowed are none and the function must not return
a value (an explicit `Unit` is accepted); a wrong test signature is E0202.
`#[test]` is the only attribute the parser accepts; any other `#[...]` or an
attribute on a non-function is E0202. Tests live in the root file passed to
`velith test`; imported modules are loaded normally. A test file does not
need `main`: the test runner lowers the file with `allowNoMain`, then runs
each test as the C entry point on native and as a fresh Wasm instance on the
Wasm back end. `velith test` prints `PASS name (native + wasm)` or
`FAIL name` with a `native:` and/or `wasm:` line, a summary line, and exits
1 if any test fails; `--filter <text>` keeps tests whose name contains the
text. Reason: an attribute keeps test functions ordinary functions that the
existing module and type rules already understand, and it leaves room for
future attributes.

`assert` now takes one or two arguments: `assert(cond)` or
`assert(cond, "message")` (E0303 for wrong arity, E0301 for a non-String
message). On failure both back ends report the source line and the message:
native `vel_assert` prints `runtime error: assertion failed at line N: msg`
and exits 1; Wasm calls host import `assert_fail(ptr, line)` (linked only
when `assert` is used), and the Node driver and `demos/velith.js` throw the
same `runtime error: assertion failed at line N: msg` text. Reason: a test
runner without a message and line is not useful, and keeping identical text
on both targets lets one test check both outputs.

## D-0029: Linter codes W0501 to W0507 and `--deny` (v0.8)

Date: 2026-12-21. Status: accepted. Spec change in
`docs/spec/07-toolchain.md`.

`velith lint` parses one file at a time, never changes files, and prints
warnings with a code, line, column, source line with caret and a help line.
The warning codes are: W0501 unused import, W0502 unused local (`let`/`var`),
W0503 unreachable code after `return`, `break` or `continue`, W0504 shadowed
name (a declaration with a name already visible in an enclosing or the same
scope), W0505 comparing a value with itself with `==` or `!=` (always true
or always false), W0506 empty block, W0507 top-level function that is never
called (warning only; `main` and `#[test]` functions are roots, and a
function that only calls itself counts as uncalled). `--deny` makes every
warning an error in the output and exits 1, for CI use; without it warnings
exit 0. Reason: these are the likely bugs and noise that the parser and type
checker do not report, they are cheap to check from the AST, and W05xx
keeps lint codes separate from language error codes. Known limit: per-file
linting cannot see calls from other files or from JavaScript, so exported
functions in those cases still get W0507.

## D-0028: Formatter canonical style (v0.8)

Date: 2026-12-21. Status: accepted. Spec change in
`docs/spec/07-toolchain.md`.

`velith fmt` formats the whole grammar from the AST plus a separate comment
scanner. The rules have no options: 4 spaces per level, LF newlines, no tabs,
one final newline, no trailing spaces; imports at the top, one per line, no
blank lines between them, one blank line after the group; one blank line
between top-level items; K&R braces on the header line, `} else {` and
`} else if ... {` on one line; empty blocks as `{` newline `}`; spaces
around binary operators, `=`, `->` and `=>`; one space after `,` and `:`;
no spaces inside `()`, `[]`, `<>`, or around `::` and `.`. Every multiline
list, argument list, parameter list, struct, enum and match arm uses a
trailing comma. Width target is 100 columns including indent: long function
headers break one parameter per line; long calls, variants, lists and
struct literals break after the opening bracket with one item per line and
trailing commas; long binary chains break after the operator with one extra
indent level because the parser allows continuation only after an operator;
long `match` and `if` expression conditions break the same way; an `if`
expression that fits stays on one line. Comments are never changed: a
standalone comment stays with the next item or statement at that indent, a
trailing comment stays on the previous line, and block comments keep their
exact text; a comment inside an expression may move to the next statement or
block boundary but is never lost. Formatting is idempotent (format twice,
the second run changes nothing); `velith fmt --check` writes nothing, lists
files that would change and exits 1. Reason: one deterministic style ends
style arguments, a single formatter run on all repo `.vel` files proves the
rules cover real programs, and the idempotence rule makes `--check` usable
in CI.

## D-0027: Web DOM module, tasks app and browser playground (v0.7)

Date: 2026-12-21. Status: accepted. Spec changes in
`docs/spec/10-web-and-playground.md`, `01-overview.md`, `06-modules.md`,
`02-syntax.md` and `07-toolchain.md`.

**Built-in `web` module.** `import web` resolves to a built-in module, not a
`.vel` file. It exports `Node` and these functions: `by_id`, `create`,
`append`, `set_text`, `set_attr`, `get_attr`, `get_value`, `set_value`, `on`,
`clear_children` and `log`. `Node` is an opaque built-in type represented as
an `i64` handle in Wasm; the JS host maps handles to real DOM elements in a
handle table, with handle `0` as "no element". Strings cross the boundary as
normal Velith String pointers; getter functions return fresh Wasm strings.
This is small enough to document in one page and real enough for an app, and
keeps generated code to plain Wasm imports in module `env` named `web_*`.
The C back end does not implement the DOM; a program that uses `web` gets
E0401 for native builds. `web` is a Wasm target module, like the DOM itself.

**Event handlers.** `web::on(node, event, handler_name)` stores the handler
name string. The JS glue looks up the exported top-level Wasm function with
that name and calls it. A handler may take no arguments or one `Node`
argument; the glue passes the element that was given to `web::on` (the event
current target). This avoids closures and event objects while still making
it possible to write several list-item handlers by inspecting attributes on
the target node. Imported module functions, nested functions and generic
instances are not Wasm exports, so they cannot be event handlers.

**JS glue.** The existing dependency-free loader `demos/velith.js` (copied to
`docs/velith.js`) gets the DOM imports and a handle table. It accepts an
optional `{ document, onLog }` third argument to `Velith.instantiate` so the
same loader works in the browser and with a small fake DOM in Node tests.
There is no framework and no separate generated runtime file.

**Tasks app.** `demos/tasks.vel` is a complete task list app on its own route
`docs/app.html` in the existing design system. It uses a `Task` struct, a
`Status` enum with `match`, a `List<Task>` of seed tasks, `if` expressions,
interpolation and the DOM API. The DOM holds the task rows; Velith handlers
add rows, toggle status on a row's button and clear the list. This keeps the
app state in the page without adding mutable globals to the language. The
existing ten-panel rail is unchanged; the app is linked from the top bar and
rail footer.

**Browser playground.** `docs/playground.html` is a route in the same design
system, linked from the top bar. It compiles one file in the browser using
the real TypeScript compiler bundle (`docs/playground-compiler.js`), built by
`scripts/build_playground.mjs` with esbuild (a dev-only dependency). The
bundle includes the parser, module loader, checker, IR builder and Wasm code
generator. `import web` works; other imports need files and give E0406. The
compiler runs locally with no server. Errors show the diagnostic code,
message, line and column and hint in plain words. The playground runs the
Wasm bytes with `Velith.instantiate` and the same DOM glue.

Reason: a DOM module linked as Wasm imports makes web apps real without a
new backend; an opaque handle type keeps the type checker honest; the same
loader for app and playground avoids duplicate runtimes; compiling locally
with the existing TypeScript compiler keeps one source of truth for language
rules. Costs: the playground bundle is cached static JS, single-file only,
and the DOM API is intentionally small.

## D-0026: Modules, `if` expressions, nested functions and string interpolation (v0.6)

Date: 2026-12-21. Status: accepted. Spec changes in `docs/spec/02-syntax.md`,
`03-types.md`, `06-modules.md` and `07-toolchain.md`.

**Modules.** A file is one module. `import name` loads `name.vel` next to the
importing file; `import name as alias` uses `alias` instead of `name` in that
file. `alias::fn(...)`, `alias::Type`, `alias::Type { ... }`,
`alias::Enum::Variant` and patterns with `alias::Enum::Variant` refer to
items of that module. All top-level functions, structs and enums of a module
are exported (there is no `pub` keyword yet). An import alias must be unique
in one file; imports come before other items. Import cycles are rejected with
E0406 and the cycle path in the message. A missing module file or an item
that the module does not export is also E0406. Modules are compiled as one
program: imported items get a unique internal prefix, and each file is
checked as a normal set of top-level items. The entry file is the CLI's root
file; imported modules may have their own `fn main`, which is not the entry
point.

**`if` expressions.** `let x = if cond { a } else { b }` is an expression.
Both branches are required and each branch block must contain exactly one
expression statement. The condition is checked as `Bool`; both branches are
unified to the same type, and that type is the result. An `else if` chain in
an expression is syntax sugar for a nested `if` expression in the `else`
branch, and the final branch must still have an `else`. The C back end lowers it to a result temporary and an `if`/`else`; Wasm uses
a result-typed `if` block. An `if` expression with no `else` is E0202.

**Nested functions.** `fn inner(...) { ... }` may be declared inside a
function block. Nested functions are visible in their block by name and may
call themselves, sibling nested functions and top-level functions. They
**do not capture outer local variables**, a design choice recorded here:
nested functions are compiled as ordinary top-level functions with a unique
internal name, and a nested function body that names an enclosing local
variable is error E0318 ("nested function cannot capture ..."). Parameters,
locals, `for` variables and `match` bindings of the enclosing function are
not in scope inside the nested body. Capturing by value or reference (real
closures) and passing functions as values remain unsupported; this avoids
half-implemented closures. Nested functions may use module types and
functions and their own parameters and locals.

**String interpolation.** A string literal may contain `{expr}` holes:
`"total: {x}"`. The lexer decodes escapes; `\{` is a literal `{` and
`\}` is a literal `}` (also accepted are the existing escapes `\n`, `\t`,
`\r`, `\\`, `\"`, `\0`). Inside `{...}` the compiler parses an
expression; it is checked with the normal expression rules, and its type
must be printable by `str` (`Int`, `Float`, `Bool` or `String`); otherwise
E0324. An unclosed `{` or an empty `{}` is E0202/E0203. Interpolation lowers
to String concatenation with `str(...)` around non-String values, so it
works identically in C and Wasm. There is no nested string interpolation
inside a hole beyond normal string literals.

Reason for the scope: one simple namespace form (`alias::item`) and
top-level exports make multi-file programs work without a package format;
non-capturing nested functions and single-expression `if` branches are small
and predictable; interpolation reuses the existing String operations.

## D-0025: Wasm heap layout, reference counting, free-list allocator and `for`

Date: 2026-12-21. Status: accepted. Spec changes in `docs/spec/02-syntax.md`,
`04-memory.md` and `07-toolchain.md`.

Every Wasm heap block has a 16-byte header before the payload pointer:
refcount `i32` at `ptr-16`, total block size at `ptr-12`, kind at `ptr-8` and
free-list next at `ptr-4`. `ptr` is always the payload address. String
literals are immortal (refcount `-1`). `String` payload is 4-byte length,
UTF-8 bytes and NUL; `List<T>` payload is `len i64`, `cap i64`, `data ptr
i32` (24 bytes); `List` data is 8-byte element slots; a struct payload is 8
bytes per field in declaration order; an enum payload is the tag `i32` in an
8-byte slot plus 8 bytes per payload field. `__vel_alloc(size)` is a best-fit
free-list allocator with a bump top: it scans the free list for the smallest
fitting block, splits blocks when the remainder is at least 32 bytes and
grows memory with `memory.grow` only when nothing fits. `free_raw(ptr)` pushes
a payload block on the free list. No coalescing.

Ownership is reference counting with one rule: every expression yields an
owned reference. A `var` binding or reference copy retains; function
parameters are borrowed; callers release argument temps after the call;
locals release at scope end, on `break`/`continue` for scopes inside the
loop, and on `return` for all scopes; field assignment drops the old field
value. Structs and enums clone on copy (value semantics, recursively
retaining heap fields); Strings and Lists retain (shared handles). Generated
per-type drop and clone functions exist for every used struct, enum and
`List<T>`. Reference cycles are not collected (known limit). The C back end
still does not free heap memory (known limit).

`for x in list_expr { ... }` iterates a `List<T>` by value: the list
expression is evaluated once, `x` is immutable in the body, `break` and
`continue` work inside it, and both `while` and `for` count as loops for the
checker. On Wasm the loop keeps hidden list/index locals and releases the
loop binding each round. Reason: the value model already matched the spec's
planned reference counting; a small header and best-fit free list is simple
to generate and test, and the loop allocation test proves memory stops
growing.

## D-0024: The demo site is one screen with a rail and live panels

Date: 2026-12-21. Status: accepted. Replaces the page layout part of D-0022.

`docs/index.html` is one screen, not a long stack of sections. A fixed left
rail of numbered demos on desktop becomes a row of chips under the top bar
on a phone. Picking a demo swaps the panel in place with no page load and
updates the hash (`#calculator`, `#interest`, `#rps`, `#guess`, `#text`,
`#collatz`). Keys `1` to `6` switch demos when focus is not in a field. The
old demo pages remain as small redirect files to `index.html#<name>`, so
old links and share links keep working.

Each panel shows the running demo, the `.vel` source in the dark code block
with Copy, and one line about what it shows. The loader binds `[data-arg]`
form fields to a typed Velith function (`data-fn`, `data-returns`) and puts
the returned String into `[data-result]`. Field errors use plain words and
`aria-invalid`; Reset restores the starting values and reruns. Every number
in a result, wasm size line or call time comes from the running program:
the result from the Wasm call, the size from the fetched bytes, the time
from `performance.now()`. Input defaults are only starting values.

A sixth demo, `demos/collatz.vel`, counts Collatz steps and shows the real
size and call time. It was added because the site needed one small maths
demo that shows a real measured time; its input range is capped so the
loop stays fast.

Reason: the old site was a plain list of links. One screen with one job
shows a visitor a working demo at once, and the source sits beside the
result. The demo logic still lives in `.vel` files, not in hand-written
page scripts (D-0022).

## D-0023: The Velith design system is the source of the site look

Date: 2026-12-21. Status: accepted.

`docs/design-system.html` is the Velith design system 1.0 as a standalone
page: tokens, type faces, mark, components, motion, scrollbar rules and
voice. The README links it as the design reference. `docs/style.css` copies
the token block and uses it as the only source of colour, type, spacing,
radius and motion: Instrument Serif for headlines, Inter for body, IBM Plex
Mono for labels and code, Ember `#FF4B1F` as the single accent (the light
theme uses its token value `#C43A10`), dark by default with a light theme
saved in `localStorage`. The code block stays dark in both themes, as the
design system shows. Controls are at least 44 px tall on touch, focus uses
the double ring, and every scroll area uses the custom scrollbar.

Reason: one reference for tokens and parts keeps the site from drifting
into a different look, and the same values can be reused by later Velith
pages.

## D-0022: The demo site is static and built from Velith sources

Date: 2026-12-21. Status: accepted.

The demo programs are Velith source files in `demos/*.vel`. The page logic
is in those programs, not in hand-written HTML or JavaScript. A build script
(`scripts/build_demos.mjs`) compiles every demo with the Velith Wasm back end
to `docs/demos/<name>.wasm` and copies the loader. The site is served by
GitHub Pages from the `main` branch, folder `/docs`. `docs/demos/*.wasm` is
committed (an exception in `.gitignore`) because Pages serves it as a static
file.

There is one JavaScript file, `demos/velith.js`, copied to `docs/velith.js`.
It has no dependencies and no build step. It fetches the module, supplies
the host imports, calls `main`, shows printed lines in `[data-output]`, and
binds buttons with `data-call`, `data-args` and `data-returns` attributes.
Argument types are `Int`, `Float`, `String`, `Bool`, `Seed` (current time
as an `Int`) and fixed values like `Int=0`. The pages share one dark,
responsive stylesheet, `docs/style.css`.

Reason: a visitor can use the demos with no install, and every piece of
demo logic can be read as Velith source. A check script
(`scripts/check_demos.mjs`) loads the built modules with the same loader
and checks the results; the pages were also run in a real browser.

## D-0021: Wasm String representation, allocator and host imports

Date: 2026-12-21. Status: accepted. Spec changes in `docs/spec/04-memory.md`
and `docs/spec/07-toolchain.md` (plus `01-overview.md`, `02-syntax.md`,
`03-types.md`).

A `String` in Wasm is an `i32` pointer into linear memory. At the pointer:
a 4-byte little-endian byte length, then the UTF-8 bytes, then a zero byte.
String literals are placed in a data segment at the low end of memory. The
rest of memory is a bump allocator. The module exports `memory` and
`__vel_alloc(size: i32) -> i32`; the allocator rounds up to 4 bytes, grows
memory with `memory.grow` when needed and never frees (known limit).

`str(Int)`, `str(Bool)`, `String + String` and `String ==`/`!=` are pure
Wasm helper functions. Float formatting, float parsing and integer parsing
use host imports in module `env`: `str_f64(f64) -> i32`,
`parse_i64(ptr) -> i64` and `parse_f64(ptr) -> f64`. Printing uses
`print_str(ptr)` in addition to the existing numeric print imports. Imports
are emitted only when the program uses them, so a program with no prints
and no host conversions still needs no imports at all.

Reason: a length-prefixed pointer is simple for both the compiler and a
JavaScript host to read and write, and needs no multi-value returns. Using
the host for float formatting keeps `%.15g` identical to the C back end.
`List`, structs, enums and `match` stay unsupported in Wasm and give E0401.

## D-0020: The project repository is `opencodepers/velith`

Date: 2026-12-21. Status: accepted, correction.

The earlier work in this phase was pushed to the wrong GitHub account
(`creagonlabs`, which belongs to another project). The project lives under
the account `opencodepers` from now on: `github.com/opencodepers/velith`.
No more work is pushed to `creagonlabs/velith`; the owner will remove it.
The old v0.1.0 release stays only as history in the old repo; the full
git history, including tag v0.1.0, is pushed to the new repo. All repo
links in the docs point to `opencodepers/velith`. The name check in D-0001
is kept as written; its `creagonlabs/velith` row records the check made at
the time.

## D-0019: Built-in functions

Date: 2026-12-21. Status: accepted. Spec change in `docs/spec/02-syntax.md`.

`len(xs)` on a `String` gives the number of UTF-8 bytes; on a `List<T>` it
gives the element count. `str(x)` prints like `print` (floats use `%.15g`).
`int(f)` truncates toward zero and is a runtime error for NaN or out-of-range
values; `int(s)` accepts an optional sign and surrounding spaces. `float(i)`
converts an `Int`; `float(s)` accepts decimal and exponent forms. A bad
argument type is E0324. `assert(false)` prints `runtime error: assertion
failed` and exits with code 1; in Wasm it traps with `unreachable`.
`push(list, value)` appends and returns `Unit`. Reason: the spec lists these
as planned built-ins, and these rules are simple and testable on both back ends.

## D-0018: Lists have reference semantics; heap memory is not freed

Date: 2026-12-21. Status: accepted, with a known limit.

`List<T>` is a shared handle to heap memory. A copy of a list variable points
to the same list, so `let xs` plus `push` is allowed. An out-of-range index
stops the program with `runtime error: list index N is out of range (length M)`.
The runtime does not free list memory yet; this is a known memory leak,
documented in the spec and release notes. Reason: an allocator and a GC or
reference counting design come in a later phase; the handle model will not
change.

## D-0017: Generics use monomorphization; bare `T` is opaque

Date: 2026-12-21. Status: accepted. Spec change in `docs/spec/03-types.md`.

Generic functions `fn name<T, U>(...)` are compiled by monomorphization.
Type arguments are inferred from call arguments only; a type parameter that
cannot be inferred is E0323. IR instance names are `fn$Type1$Type2`
(C name prefix `vel_fn_g_`). Only scalar instantiations are exported to Wasm.
A bare `T` value supports only storage, passing, returning and `List<T>`
operations. Operators, printing, `str`/`int`/`float`, field access and `match`
on a bare `T` are errors. Reason: monomorphization gives the same native code
quality as hand-written code and keeps Wasm support for numbers and booleans.

## D-0016: Enum representation and `match` rules

Date: 2026-12-21. Status: accepted. Spec change in `docs/spec/03-types.md`.

An enum is a tagged value. The C back end uses a struct with `tag` and a
union `data.v_<Variant>._k`, plus helper functions `vel_make_<Enum>_<Variant>`.
`match` is an expression with single-expression arms and must be exhaustive
(E0322). A `Unit`-typed match emits `((void)0)`. The scrutinee must have a
known enum type; an unresolved variable is E0322 with a hint. A field
access error on an enum is E0321. Reason: a tagged value is easy to check
and maps well to both C and a future Wasm layout.

## D-0015: Structs have value semantics; struct literals need parens in conditions

Date: 2026-12-21. Status: accepted. Spec change in `docs/spec/02-syntax.md`
and `docs/spec/03-types.md`.

A struct value is copied on assignment and on argument passing. The C back
end uses `Vel_<Name>` with fields `f_<field>` and compound literals
`((Vel_Name){ .f_x = ... })`. Field assignment is allowed only on a `var`
binding; assignment to a field of a `let` binding or parameter is E0306.
Recursive-by-value types are rejected with E0320; recursion through
`List<T>` is allowed. A struct literal cannot be the condition of `if` or
`while` or the scrutinee of `match` without parentheses, because `{` starts
the block. Reason: value semantics are predictable and need no allocator;
the parens rule keeps the grammar simple.

## D-0014: New checker error codes E0320 to E0324

Date: 2026-12-21. Status: accepted.

E0320: struct error (for example a recursive type). E0321: enum error.
E0322: `match` error (not exhaustive, scrutinee has no known enum type).
E0323: types, generics or lists error (unknown type argument, missing type
inference, list element type mismatch). E0324: built-in argument type error.
Reason: each family of new errors gets its own stable code, as D-0005 asks.

## D-0013: Wasm rejects String, List, structs, enums and match with E0401

Date: 2026-12-21. Status: accepted.

The Wasm back end still supports only `Int`, `Float`, `Bool` and `Unit`.
It rejects `String`, `List<T>`, structs, enums, `match`, `len`, `str`, `push`
and `int`/`float` on strings with E0401. Generic functions work in Wasm when
instantiated with scalar types. `int(Float)` and `float(Int)` work in Wasm;
`int(Float)` checks for NaN and out-of-range first. `assert` traps with
`unreachable`. Exported names skip generic instances (names with `$`).
Reason: linear memory for strings and lists comes in phase 3; the error is
clear instead of emitting broken Wasm.

## D-0012: v0.2 language extension

Date: 2026-12-21. Status: accepted. Spec changes in `docs/spec/02-syntax.md`,
`03-types.md`, `04-memory.md`, `07-toolchain.md`, `01-overview.md`.

This release adds structs, enums, `match`, `List<T>`, generic functions
(monomorphization) and the built-ins `len`, `str`, `int`, `float`, `assert`
and `push`. The previous parser errors E0314/E0316 are now checker errors.
`[1, 2.5]` and `[[1], [2.5]]` become `Float` lists by the existing
integer-literal rule. `Shape::Empty()` is allowed as a unit enum value.
A match arm type mismatch is E0301. `str(xs[0])` in a generic function that
returns `T` is E0301 because `T` is opaque. `fn bad<T>(x: T)` is valid;
`fn bad<T>()` cannot be instantiated and is E0323. Reason: structs, enums,
lists and generics are the next step of the roadmap, and the spec must
match the compiler.

## D-0011: CI workflow is ready but not pushed yet

Date: 2026-12-21. Status: blocked, not a design choice.

The GitHub token given for this project has `repo` scope but no `workflow`
scope. GitHub rejects a push that adds `.github/workflows/ci.yml` with that
token. The workflow file is complete in the working folder (tests on Linux,
macOS and Windows with gcc and clang; strict type check; repository lint;
gitleaks secret scan; dependency review). It is not in the repository yet.
Until it is pushed with a token that has `workflow` scope (or pasted in the
GitHub web editor), GitHub Actions does not run. All other checks were run
locally on Linux with gcc 13.3 and Node 24.22 and passed.

## D-0010: Error code split between E0301 and E0307

Date: 2026-12-21. Status: accepted.

E0301 is a type mismatch between two types, for example an `Int` variable
added to a `Float`, an argument of the wrong type, or an assignment of the
wrong type. E0307 is an operator used on a type for which it has no meaning,
for example `"a" + "b"`, `1.5 % 2.0`, `"a" < "b"` or `!1`.
Reason: the message can then give the right hint in both cases.

## D-0009: Integer overflow wraps; division by zero is a runtime error

Date: 2026-12-21. Status: accepted. Spec change in `docs/spec/02-syntax.md`.

`Int` is 64-bit two's complement and arithmetic overflow wraps around, with
no panic and no undefined behaviour. The C back end uses `-fwrapv` and
`uint64_t`-safe helpers so the result is the same as in Wasm, where `i64`
arithmetic wraps by definition. Integer division or remainder by zero stops
the program with a message on standard error and exit code 1
(`INT64_MIN / -1` gives `INT64_MIN`; remainder gives 0). `Float` follows
IEEE 754: division by zero gives infinity or NaN, as in C and Wasm.

Reason: the same program must give the same result on every target.

## D-0008: Parameters are immutable

Date: 2026-12-21. Status: accepted.

Function parameters behave like `let` bindings. To change a parameter value,
copy it into a local `var`. Reason: it matches `let` by default and keeps
functions easy to reason about. No spec text conflicts: the spec says
assignment is allowed for `var` only.

## D-0007: No variables or parameters of type `Unit`

Date: 2026-12-21. Status: accepted.

`Unit` means "no value". It cannot be stored in a variable or passed as a
parameter, so `let x = print(1)` is error E0301. An expression that returns
`Unit` (such as `print`) can still be used as a statement, and `return
print(1)` is allowed in a function that returns `Unit`.
Reason: there is nothing to store, and the Wasm back end has no `Unit`
local. This is a small addition to `docs/spec/02-syntax.md`.

## D-0006: Wasm host imports and float formatting

Date: 2026-12-21. Status: accepted.

The Wasm back end imports `print_i64`, `print_f64` and `print_bool` from the
module `env`, and imports only the ones the program uses. `main` and every
other Velith function are exported by their Velith name. The Wasm back end
rejects `String` with error E0401 (planned for phase 3). Floats print as C
`%.15g` on every target; the Wasm host must format floats the same way
(the test runner uses `formatG`, which matches `%.15g` for the tested
values, but exact digits in edge cases are UNVERIFIED against a browser
host). Reason: a host print function keeps the Wasm module free of a
formatter, and matches the C back end.

## D-0005: Diagnostic format and error code ranges

Date: 2026-12-21. Status: accepted.

Format: `error[CODE]: message`, then `--> file:line:col`, the source line,
a caret under the problem, and an optional `= help:` line. Codes:

- E01xx lexer: E0101 bad character, E0102 unterminated string, E0103 bad
  escape, E0104 unterminated block comment, E0105 bad number literal.
- E02xx parser: E0201 expected a token, E0202 unexpected token, E0203 bad
  top-level item or reserved keyword.
- E03xx checker: E0301 type mismatch, E0302 unknown name, E0303 wrong
  argument count, E0304 not a function, E0306 assignment to `let`,
  E0307 operator not defined for type, E0310 `break`/`continue` outside a
  loop, E0311 duplicate function, E0312 missing return on some path,
  E0314 unknown type, E0315 duplicate parameter, E0316 built-in name reused,
  E0317 bad or missing `main`.
- E04xx driver and back ends: E0401 unsupported by the Wasm back end,
  E0402 no C compiler, E0403 C compiler failed, E0404 cannot read file,
  E0405 bad command line.

The source is the authority for the exact list; this entry lists the codes
in use at v0.1.0. Reason: codes stay stable across releases.

## D-0004: The language core is small in v0.1

Date: 2026-12-21. Status: accepted.

Reason: a small core that is tested is worth more than a large core that is
half done. v0.1 core: functions, `let`/`var`, `if`/`else`, `while`, `return`,
`break`, `continue`, `Int` (64-bit), `Float` (64-bit), `Bool`, `String`,
`Unit`, arithmetic and logic, calls, recursion, and `print`. Structs, enums,
lists and generics come next, in that order.

## D-0003: Native code goes through C first, then LLVM

Date: 2026-12-21. Status: accepted, revisit in Phase 7.

The native back end emits C99. `clang` compiles that C with LLVM, and `gcc`
also works. This gives native binaries on Linux, Windows (MinGW or clang-cl)
and macOS without writing an LLVM IR emitter by hand first. A direct LLVM IR
back end is planned for Phase 7 for better speed and debug info.

## D-0002: The compiler is written in TypeScript with no runtime dependencies

Date: 2026-12-21. Status: accepted.

Reason: the cloud build machine has Node.js 24 and gcc, but no Rust or LLVM
toolchain. Node 24 runs TypeScript files directly, so the compiler needs no
build step and no `npm install` to run. The tests use the built-in
`node:test` runner. `typescript` and `@types/node` are dev-only dependencies
(locked in `compiler/package-lock.json`). The compiler avoids TypeScript
`enum` and other syntax that Node cannot erase.

The compiler is a bootstrap tool. A later phase can rewrite the hot parts in
Velith itself (self-hosting). No decision on that yet.

## D-0001: The name Velith and its clashes

Date: 2026-12-21. Status: accepted.

The owner chose the name Velith. A name check on 2026-12-21 found:

| Where | Result |
| --- | --- |
| PyPI `velith`, `velith-lang` | 404, not taken |
| npm `velith`, `velith-lang` | 404, not taken |
| crates.io `velith`, `velith-lang` | 404, not taken |
| GitHub repo `creagonlabs/velith` | free, now created |
| GitHub search "velith language" | 0 repos |
| `github.com/epicsagas/Velith` | taken: an AI book publishing tool (Apache-2.0) |
| `velith.com` | taken: an IT services company in Türkiye |
| `velithon.com`, PyPI `velithon` | taken: a Python web framework and a crypto risk tool, similar name only |
| VELITH STUDIOS LTD (UK company 17051638) | taken: an active UK company |
| "Velith Skin" | taken: a skin care business |

Reason for using it anyway: none of the clashes is a programming language.
The owner picked the name, so the project keeps it. No trademark search was
done (none is free and quick). This is not legal advice.

To lower confusion, the project uses these names for its own things:

- Repo and compiler: `velith`, `velithc`.
- npm packages: scope `@velith/` (for example `@velith/ui`).
- Python package: `velith` on PyPI, only if it is still free at publish time.
- Rust crate: `velith` on crates.io, only if it is still free at publish time.

Suggested alternative if the name must change later: **Vela** is also used
widely, so the suggestion is **Velithra** (free on all three registries on
2026-12-21) or **Lithe**. No change is made now.

## Spec corrections made while building the compiler

- `docs/spec/01-overview.md`: the pi example output was given as "about
  9.86797". The real output is `9.86360740008937`. Corrected to the measured
  value.
- `docs/spec/02-syntax.md`: added the overflow rule (D-0009) and clarified
  that division and remainder by zero is a runtime error on `Int` only.

## D-0042: Tuples, collection equality, user keys, first-class functions and Wasm cycles

Date: 2026-12-22. Status: accepted.

- Tuples have two or more slots. The type is `(T1, T2)`, construction is
  `(a, b)`, slots are `.0`/`.1`, and printing is `(a, b)` without quotes.
  The checker lowers each tuple type to a synthetic struct `__Tuple_...` with
  a generated string helper `__vel_tuple_str_N`; arity/non-tuple patterns are
  E0329 and slot type mismatches are E0301.
- `==`/`!=` on lists, maps, sets and tuples lower to the `eq` builtin; map/set
  comparison is order-independent and deep. `hash` is deterministic and
  consistent with equality. The C back end uses `Vel_TypeOps.eq/hash`; Wasm
  generates per-type helpers.
- A struct can key a `Map` or be in a `Set` when it declares
  `fn (k: K) hash() -> Int` and `fn (k: K) eq(other: K) -> Bool`. Missing
  methods give E0328 naming the method. The convention is trait-like without
  adding a trait keyword.
- Anonymous functions are `fn (x: Int) -> T { ... }`; the trailing expression
  is the result and captures use the existing closure machinery. Methods used
  without `()` are bound values; built-ins become synthetic closures when used
  as values; `CallExpr.calleeExpr` allows arbitrary callee expressions.
- Wasm cycle collection uses trial deletion in the shared header word (trial
  and mark share one 32-bit field; free blocks are kind `-1`, raw buffers kind
  `0`, strings kind `1`, concrete types `2+i`, closures after them). The
  collector runs at function entry and loop headers after 1024 allocations,
  marks reachable objects, prunes garbage references and frees payload buffers
  and blocks to the free list. Linear memory does not shrink; tests prove a
  flat page count.

## D-0076: Native std/smtp with implicit TLS, STARTTLS and a file transport

Date: 2026-12-22. Status: accepted.

- `stdlib/smtp.vel` is a native-only SMTP submission client on the existing
  `std/tls_client` (shipped CA bundle, full certificate chain and hostname
  checks). Implicit TLS wraps the socket before the greeting; STARTTLS upgrades
  the existing socket via the new `tls_client_upgrade(fd, opts)`. Plaintext
  delivery is refused unless `allow_insecure` is explicitly set.
- The client reads the greeting, sends EHLO and parses capabilities, runs
  STARTTLS when configured, authenticates with AUTH PLAIN (and LOGIN when
  offered), then MAIL FROM/RCPT TO/DATA/QUIT. Replies are parsed as multiline
  SMTP codes; dot-stuffing and CRLF are enforced; reads and writes obey
  `timeout_ms`. `SmtpError { kind, code, transient, message }` separates
  connect/timeout, TLS, auth, rejected recipient, protocol and 4xx transient
  versus 5xx permanent failures.
- `smtp::message` builds From/To/Subject/Date/Message-ID/MIME-Version and
  Content-Type text/plain; charset=utf-8 with CRLF and rejects `\r`/`\n` in
  header values (header injection is an error). The file transport appends
  the raw message to `file_path` between separators for tests and development.
- Wasm fails with E0401 naming the native-only SMTP call. The chat server
  selects file or SMTP by config (`--mail-transport`,
  `--mail-file`, `--smtp-*`, `VELITH_*`), with file as the default.
  `io::chmod_file(path, mode)` is added as a native builtin for mode-600 key
  files.

Reason: real verification and reset mail needs a real TLS client, and tests
must run without a mail account.

## D-0077: Email verification, password reset and change email in the chat server

Date: 2026-12-22. Status: accepted.

- `users.json` v5 adds `email`, `email_verified` and `pending_email`; emails
  are validated and stored lowercased and are never shown to other users.
  Signup requires an email; new accounts start unverified but can log in and
  see a verify state plus resend and change-email forms.
- Verification and reset tokens are 32 random bytes base64url, stored only as
  SHA-256 hex digests in the single-process in-memory `ChatState.email_tokens`
  list (`EmailToken { token_hash, kind, username, email, expires_at }`),
  compared in constant time and consumed on success. Issuing a new token of a
  kind revokes the previous one. Verification tokens last 24 hours and bind
  account and target email; reset tokens last 60 minutes.
- `GET /verify-email?token=…` only renders a confirm page with the token and a
  CSRF-protected POST; the POST consumes the token and marks verified, so a
  mail scanner cannot consume it. `POST /account/email` stores a pending new
  address, clears verification (invalidating the old verification) and mails
  only the new address; the new address takes effect only after confirming
  that link. `POST /account/email/resend` issues a fresh link.
- `GET/POST /forgot` always returns the same generic 200 answer for known and
  unknown usernames and uses shared `ratelimit.json` limits (5/15 min per IP
  and per username); resend is 5/15 min per IP and 3/15 min per user; change
  email is 5/15 min per IP. Reset requires the signup password rules and
  Argon2id, revokes all sessions of the account and creates a fresh guest
  session with a new CSRF token. Logs use masked addresses
  (`a***@example.com`) and never contain tokens, passwords or mail bodies.
- Honest limits: no bounce handling, no DKIM/SPF setup beyond a note, no queue
  or retry daemon, and the token store is lost on restart and not shared
  across processes.

Reason: the account story needs a real email loop while keeping enumeration,
CSRF, scanner and session risks under control.

## D-0078: TOTP secrets encrypted at rest with a separate mode-600 key file

Date: 2026-12-22. Status: accepted.

- TOTP secrets are stored as `enc:v1:<base64(nonce(12) || ciphertext ||
  tag(16))>` using AES-256-GCM, a fresh random nonce per value and the account
  name bytes as AAD. Both enabled and pending secrets use this format; QR
  display, confirm, disable and login decrypt in memory only.
- The 32-byte key is generated on first run from the runtime CSPRNG into
  `<data>/totp.key` (override `--totp-key` / `VELITH_TOTP_KEY`), stored as 64
  hex chars plus newline with mode 600 via `io::chmod_file`, and never logged.
  Startup logs only the key path and that TOTP secrets are encrypted at rest.
- On load, `migrate_totp_secrets` encrypts any plaintext `totp_secret` or
  `totp_pending` in legacy `users.json` files, saves atomically and logs the
  count without secrets. Tests cover decryption with the key and AAD,
  wrong-AAD refusal, mode 600, and migration after restart with a regenerated
  key.
- Docs state how to back up the key with `users.json` and how to rotate it
  (decrypt with old key and AAD, re-encrypt with new key, write mode 600), and
  state honestly that losing the key locks out 2FA for enabled accounts
  (recovery codes still work where held; no admin reset yet). The key sits on
  the same server, so stealing both files exposes TOTP secrets.

Reason: a stolen `users.json` alone must not reveal TOTP secrets, while local
backup and rotation must stay understandable without a KMS.

## D-0079: Shared durable email token store in tokens.json

Date: 2026-12-23. Status: accepted.

- Verification and reset tokens move from `ChatState.email_tokens` (process
  memory) to `<data>/tokens.json`, locked with `io::lock_file` and written
  atomically tmp + rename like users, sessions and rate limits. Only SHA-256
  hex digests are stored; expired entries are pruned on load/writes and the
  store is capped at 512 entries (keeping those that expire last).
- `token_issue` and `token_revoke` operate under the lock. `token_find` is the
  non-consuming lookup for GET pages and validation. `token_consume` removes
  the token and saves under one held lock, so two processes or concurrent
  requests cannot both win; the loser gets 400 and no account change.
- Startup `init_tokens` prunes and rewrites the file and logs only the count.
  Pending links survive restart until expiry. Two-process tests prove issue in
  A, consume in B, 400 in A, both seeing it gone, concurrent single win, and
  seeded prune/cap.

Reason: links that vanish on restart or work in only one of two processes are
not safe for a real service; hashes-only in a locked local file keeps the
existing threat model without adding a database.

## D-0080: Durable outgoing mail queue and serve-loop tick hook

Date: 2026-12-23. Status: accepted.

- `<data>/mailq.json` stores outgoing jobs under `mailq.json.lock` with atomic
  tmp + rename; fields `id, to, subject, body, created_at, attempts,
  next_attempt_at, status, last_error`. Signup, resend, forgot/reset and email
  change enqueue and try one flush. Defaults cap the queue at 200 jobs and
  2,000,000 bytes; overflow is dropped and logged without body, recipient or
  token.
- `http::Server` and `http::HttpsServer` gain `on_tick(interval_ms, handler)`
  called from the existing poll loop with per-tick last-run state. The chat
  server registers `mail_tick` (default 1000 ms) to flush due jobs; no thread
  or new dependency is added.
- Transient errors (SMTP 4xx and connection/read timeouts) reschedule with
  base × 5^(attempt-1) using `--mail-retry-base-ms` default 60000 (1 m, 5 m,
  25 m, 125 m), capped at `--mail-max-attempts` default 5 where the job becomes
  `failed`. Permanent 5xx and other non-transient errors are marked `failed`
  immediately and skipped. Logs contain masked recipients, subjects, attempts
  and error text only, never bodies or tokens. Admin-only `/admin/mailq` shows
  counts and per-job masked recipient, escaped subject, attempts,
  next_attempt_at and last_error.

Reason: a brief provider outage must not lose signup or reset mail, and a
broken provider must not fill the disk or flood logs.

## D-0081: Local append-only audit log and admin audit page

Date: 2026-12-23. Status: accepted.

- `<data>/audit.jsonl` gets one JSON line per security event with `ts, event,
  actor, target, detail`; writes lock `audit.jsonl.lock` and append. When the
  file reaches `--audit-max-bytes` (default 1,048,576) it rotates to a single
  `audit.jsonl.1` (older `.1` is replaced); no `.2`.
- Events cover signup, email verified, email change requested, verification
  resent, login success, login failure reason classes (`bad_password`,
  `rate_limited`, `banned`, `bad_2fa_code`), 2FA enrol/disable/failure,
  password reset requested/completed, password change, session revoked, ban,
  unban, account delete, message delete, admin 2FA reset and role change.
  Passwords, raw tokens, TOTP secrets, recovery codes and message bodies are
  never written; emails in details are masked.
- Admin-only `/admin/audit` renders the last 100 events with every field
  escaped and states plainly that the log is local, editable by whoever has
  the file, and not tamper-evident. It is kept out of `users.json`.

Reason: operators need a readable record of security events, while the docs
must not oversell a local file as proof against its owner.

## D-0082: Per-device sessions, admin 2FA reset and role change

Date: 2026-12-23. Status: accepted.

- `auth::Session` and `sessions.json` add `user_agent`, storing only a short
  family label from the request User-Agent. `/account/sessions` lists active
  sessions for the signed-in account with created, last_seen, family and a
  this-session marker; each row posts CSRF plus the stored hashed session id
  to `/account/sessions/revoke`. Revoking removes only that account's session,
  also drops pending 2FA guest challenges for the account, audits
  `session_revoked`, and clears the cookie when the current session is
  revoked. Logout everywhere and password change/reset also include pending
  challenges.
- `POST /admin/2fa-reset` (admin + CSRF) clears TOTP enrolment and recovery
  codes, saves users.json, revokes that user's sessions and pending 2FA
  challenges, audits `admin_2fa_reset`. `POST /admin/role` (admin + CSRF)
  switches regular accounts between user and admin, refuses self-changes and
  accounts listed via `--admin`/`--admin-file`, and audits `role_change`.
  Both actions have buttons on `/admin`.

Reason: users need to kick out a lost device, and a lost authenticator or
totp.key must not lock an account out permanently; all such changes need an
audit record.


## D-0083: Gate unverified accounts out of chat with an expiry

Date: 2026-12-23. Status: accepted.

- An account whose email is unverified can still sign in, open `/account`
  settings and resend verification, but `GET /` renders a plain "Check your
  inbox" page with the masked address and a CSRF-protected Resend button, and
  the WebSocket upgrade gets `403 {"error":"email not verified"}`.
- `POST /verify-email/resend` requires a signed-in session and CSRF plus the
  Origin/Referer rule, uses the shared resend limits (5/15 min IP, 3/15 min
  user), always returns the same generic message and audits
  `email_verification_resent`.
- Accounts still unverified after `--unverified-expire-days` (default 7,
  checked against `created_at`) are refused login with `403 Email not
  verified` and audit `login_failure reason=unverified_expired`. Legacy
  accounts with an empty email are treated as chat-allowed.
- `--allow-unverified-chat` / `VELITH_ALLOW_UNVERIFIED_CHAT` disables the gate
  for development and older suites only; it is off by default.

Reason: an account with an unproven address must not post or read chat, while
the owner still needs a way to fix a mistyped address or resend the link.

## D-0084: Breach-password check with HIBP k-anonymity and offline fallback

Date: 2026-12-23. Status: accepted.

- Signup, `/account/password` and `/reset` call `breach_check_password` before
  Argon2id. Default `--breach-check auto` computes SHA-1, sends only the first
  5 uppercase hex characters in `GET <base>/range/<first5>` over HTTPS
  (shipped CA bundle, optional `--breach-api-trust`, timeout
  `--breach-timeout-ms` default 1500 ms, `add-padding: true`), and compares the
  remaining 35 hex characters locally. The password, suffix and full hash
  never leave the server and the password is never logged.
- `--breach-check offline` uses only a built-in list of about 56 common
  passwords (exact lowercase). On timeout, connection/TLS error, non-200 or a
  malformed response the check fails open to that list and logs
  `source=offline_fallback`. A hit returns 400 with "This password is too
  common or appears in known data breaches." and changes nothing.

Reason: block the worst passwords at signup and change/reset without sending
the password and without breaking signup when the API is unreachable.

## D-0085: Mail worker claims under a lease and sends without the lock

Date: 2026-12-23. Status: accepted.

- `MailJob` adds `lease_until` and `smtp_code`. `mailq_flush` claims at most one
  due job under `mailq.json.lock` (`status = "inflight"`, `lease_until = now +
  --mail-lease-ms`, default 30000 ms), saves and releases the lock for SMTP
  I/O, then reacquires it by job id to record the result. Success removes the
  job; a dropped or no-longer-inflight job discards the result. Expired leases
  from a crashed process are reclaimed and retried.
- Test proof: two chat binaries on one data directory with a 1.5 s slow SMTP
  recipient deliver another message in about 150 ms while the slow send is in
  flight, and a killed worker's job is delivered after the lease expires.

Reason: a slow provider must not stall enqueue or other jobs, and a crash
must not lose or permanently wedge a queued message.

## D-0086: DSN bounce parsing, permanent failure fields and admin retry/drop

Date: 2026-12-23. Status: accepted.

- Permanent 5xx failures store `smtp_code` and a short `last_error`. A DSN
  block appended to `--bounce-file` (default `<data>/bounce.log`) with
  `Final-Recipient:`/`Original-Recipient:`, `Action: failed`, `Status:` or
  `Diagnostic-Code:` marks the first non-failed job with the matching
  lowercased address `failed`, `last_error = "dsn: <status or diagnostic>"` and
  the 5xx `smtp_code`; the inbox file is emptied after processing. No outgoing
  DSN is generated and there is no suppression list.
- `/admin/mailq` shows failed jobs with `POST /admin/mailq/retry` (resets
  attempts to 0 and status pending) and `POST /admin/mailq/drop` (removes the
  job); both require admin + CSRF, audit `mail_retry`/`mail_drop`, redirect
  303 and return 404 for an unknown id.
- `docs/email.html` documents SPF, DKIM and DMARC as DNS/provider setup.

Reason: operators need to see why delivery failed and recover or discard a
poison job without editing the JSON file by hand.

## D-0087: Origin/Referer check on state-changing POSTs

Date: 2026-12-23. Status: accepted.

- Inside `require_csrf`, after the CSRF token check, `post_origin_matches`
  takes `Origin` when present, else a present `Referer`, parses the http/https
  authority and compares it lowercased with the request `Host`. A present
  mismatch returns `403 Cross-origin request blocked.` with no state change.
  Both headers absent are allowed only with a valid CSRF token.

Reason: add a browser-enforced layer on top of CSRF so a cross-origin POST is
refused even if a token were somehow replayed, while non-browser clients keep
working.

## D-0088: Fixed configured admin roles and self-role labels on /admin

Date: 2026-12-23. Status: accepted.

- `admin_accounts_html(state, csrf, viewer)` shows `· role fixed (--admin)`
  for accounts named by `--admin`/`--admin-file`, `· your role (cannot change
  here)` for the viewer's own row, and Make admin/user forms only for regular
  accounts. `POST /admin/role` refuses self-changes and configured `--admin`
  demotions (including by another admin) with 400 and audits accepted changes
  as `role_change`.

Reason: the CLI admin list is the operator's root of trust and must not be
demotable from the web page, and users need to see why a row has no form.

## D-0089: Passkeys stored in locked passkeys.json and challenges in tokens.json

Date: 2026-12-23. Status: accepted.

- Passkeys live in a separate locked, atomically replaced
  `<data>/passkeys.json` (`passkeys.json.lock`), not in `users.json`. Fields:
  `username`, `cred_id`, `public_key` (COSE), `sign_count`, `label`,
  `created_at`, `last_used_at`; no private key is stored. Keeping the public
  credential store separate avoids threading a new field through every
  `Account` copy constructor and keeps password records and passkey records
  apart.
- Registration and login challenges reuse the shared locked
  `<data>/tokens.json` store as kinds `webauthn_register` and
  `webauthn_login`. The raw challenge is the 32-byte random base64url token
  from `auth::generate_token`; only its SHA-256 hash is stored; TTL is
  5 minutes; `token_consume` under lock is single use; register challenges
  bind to the signed-in username and login challenges bind to the typed
  username or empty for usernameless.

Reason: reuse the existing single-use, restart-safe, multi-process token
store instead of inventing a second challenge store, and keep only public
credential data on disk.

## D-0090: ES256-only verification with attestation none and typed errors

Date: 2026-12-23. Status: accepted.

- `stdlib/webauthn.vel` accepts only ES256 (COSE kty 2, alg -7, crv 1, P-256)
  and verifies the signature over `authenticatorData || SHA-256(clientDataJSON)`
  with `std/sig`. Other algorithms are refused with `unsupported_algorithm`.
  Attestation `fmt` must be `none` with an empty `attStmt`.
- Registration requires UP=1, UV=1, AT=1; assertions require UP=1, UV=1,
  AT=0. Origin and RP ID hash are checked (RP ID and origin derived from the
  request Host and scheme). The signature counter must increase, except
  `0 -> 0` is accepted for synced passkeys; repeats and regressions fail with
  `counter_regression`.
- Errors are typed `WebAuthnError { kind, message }` rather than plain
  strings.

Reason: P-256 ES256 is the baseline supported by the existing `std/sig`
implementation, and refusing attestation formats avoids pretending to validate
certificates or trust chains that are not implemented.

## D-0091: Passkey routes, 2FA step, recent session and last-passkey warning

Date: 2026-12-23. Status: accepted.

- Routes: `/account/passkeys` GET list, POST `register-options`,
  `register-finish`, `delete`; `/login/passkey` GET page, POST `options`,
  `finish`. Account routes require CSRF, Origin/Referer when present, a
  verified email address and a session whose stored `last_seen` is within
  15 minutes (checked before the request refreshes it). Login routes check
  Origin when present.
- Passwordless login accepts an optional typed username (options return that
  account's credentials) or an empty username (usernameless: empty list, the
  authenticator discovers a resident credential, the server looks it up).
  The 2FA code step offers a "Use a passkey instead" button running the same
  login options/finish for the pending username and clearing the pending
  cookie on success.
- Deleting the last passkey is allowed but warns clearly that without a
  verified email or other sign-in method the account may be unrecoverable;
  audit `passkey_deleted` includes `last=1`. `/passkey.js` is an external
  progressive-enhancement script with plain fallback messages.

Reason: account credential changes need stronger-than-CSRF checks, and a
passkey must work both passwordless and as a real second factor without
removing password/TOTP recovery paths.

## D-0092: Audit hash chain, rotation link and velith audit-verify

Date: 2026-12-23. Status: accepted.

- Each audit JSONL entry has fields in insertion order `ts, event, actor,
  target, detail, prev, hash`. `prev` is the previous entry's hash or 64 zero
  hex characters for the first entry; `hash` is
  `SHA-256(canonical JSON without hash)` with the fixed field order
  `ts,event,actor,target,detail,prev`. Rotation to `audit.jsonl.1` keeps the
  chain: the next line's `prev` is the old file's last hash.
- `velith audit-verify [--data <dir>]` walks `.1` then `audit.jsonl`, checks
  shape, link and content hash, reports the first broken link or tampered
  entry with file and line, and exits 1 on failure.
- Honest limit: a holder of the file can still truncate the tail, and the
  next rotation drops older history; edits, reordering or deletion of middle
  entries break the chain. No remote anchor or signing key. `/admin/audit`
  states this.

Reason: catch quiet edits of local audit history without claiming a local
file can resist its owner.

## D-0093: Email-change warning to the old address

Date: 2026-12-23. Status: accepted.

- `POST /account/email` enqueues a warning mail to the old address through
  the existing `send_mail` queue: subject "Your Velith email was asked to be
  changed", body naming the requested new address and advising to reset the
  password now if it was not the user. No tokens, links or secrets are in
  that mail; the verification mail with the single-use link still goes to the
  new address and the change takes effect only after confirmation.

Reason: the mailbox owner should learn about a takeover attempt even when
the attacker has the password.

## D-0094: DKIM uses ed25519-sha256 with relaxed/relaxed only

Date: 2026-12-23. Status: accepted.

- Outbound DKIM uses `v=1; a=ed25519-sha256; c=relaxed/relaxed` (RFC 6376,
  RFC 8463) because Ed25519 signing already exists in `std/sig` and no RSA
  signing primitive exists. The fixed signed header list is `from`, `to`,
  `subject`, `date`, `message-id`, with `content-type` appended when present.
- Relaxed body canonicalization handles trailing whitespace, interior
  whitespace runs, trailing empty lines, empty-body SHA-256 and one final CRLF
  for non-empty bodies. The signature covers the SHA-256 digest of the
  canonical signed headers plus the canonical DKIM-Signature with `b=` emptied
  and no trailing CRLF.
- Honest limit: no RSA DKIM; receivers that only accept RSA keys will fail
  verification.

Reason: one well-tested algorithm that fits the existing crypto stack is better
than a weak or half-implemented second one.

## D-0095: DKIM key file, selector and DNS record

Date: 2026-12-23. Status: accepted.

- `velith dkim-key --domain <domain> [--selector velith] [--out dir]
  [--key path] [--force]` computes an Ed25519 key with Node crypto, writes a
  PKCS#8 PEM private key mode 600 (default `<out>/dkim.key`), and prints
  `<selector>._domainkey.<domain>. IN TXT "v=DKIM1; k=ed25519; p=<base64>"`.
- `p=` is the base64 of the bare 32-byte public key (RFC 8463), not SPKI DER.
  Existing keys are never overwritten without `--force`. The private key is
  never printed.
- Chat flags and environment variables: `--dkim-key`/`VELITH_DKIM_KEY`,
  `--dkim-domain`/`VELITH_DKIM_DOMAIN` (default: domain of `--smtp-from`),
  `--dkim-selector`/`VELITH_DKIM_SELECTOR` (default `velith`).

Reason: one command gives a user the exact key file and DNS record without
extra tooling or dependencies.

## D-0096: DKIM configuration fails closed

Date: 2026-12-23. Status: accepted.

- Signing turns on only when the DKIM key path is non-empty. At send time the
  key is read and validated. A missing, unreadable, malformed or non-Ed25519
  PKCS#8 key (for example P-256) refuses the send with a clear error.
- The queued job is marked failed after one attempt (no endless retry), the
  log line names the error and masks the recipient, and the audit log records
  `dkim_sign_failed` with a masked address. No key material is logged.
- Limitation: a broken key stops all outgoing mail until fixed or the key flag
  is removed; that is the intended fail-closed behaviour.

Reason: silently sending unsigned mail after signing was promised would hide a
configuration or key compromise.

## D-0097: Local suppression list for permanent failures

Date: 2026-12-23. Status: accepted.

- `<data>/suppression.json` is locked and atomically replaced like the mail
  queue. Entries store lowercased address, reason, source and created time;
  the id is the first 16 hex characters of SHA-256 of the lowercased address.
- Only permanent SMTP 5xx failures and permanent DSNs (`Status: 5.x.x` or a
  parsed 500-599 diagnostic) suppress. Transient SMTP 4xx and `4.x.x` DSNs
  never suppress. A permanent DSN suppresses the recipient even when no queued
  job matches.
- Future sends are skipped at enqueue and logged/audited with a masked address;
  queued jobs for suppressed addresses are dropped during flush with reason
  `suppressed`. `suppression.json` holds raw addresses; logs, audit and admin
  pages are masked.
- Honest limit: the list is local to one data directory and is not shared
  between servers.

Reason: stop sending to addresses that already hard-bounced without
suppressing temporary failures that should be retried.

## D-0098: Admin suppression view/clear and deliverability documentation

Date: 2026-12-23. Status: accepted.

- `GET /admin/suppression` lists masked entries; `POST
  /admin/suppression/clear` removes one entry by id with admin session, CSRF,
  audit (`suppression_cleared`, masked target) and `303` back; unknown id
  returns 404. Both routes are on plain and HTTPS tables and linked from
  `/admin` and `/admin/mailq`.
- `docs/email.html` gains a Deliverability section with exact DKIM, SPF and
  DMARC DNS record shapes, key-generation and server commands, receiver
  behaviour when records are missing, and an explicit UNVERIFIED note that no
  real-provider or real-domain send was done here.
- Honest limits stated in docs and tests: no RSA DKIM, no BIMI, no ARC, no
  DMARC report parsing, suppression local to one data directory, audit chain
  local with no remote anchor.

Reason: admins need to recover an address after a mistaken bounce, and users
need the exact records to publish without mistaking a local test for provider
acceptance.


## D-0099: RSA signing in std/sig with external key generation

Date: 2026-12-23. Status: accepted.

- `std/sig` adds `rsa_sign_pkcs1_v1_5` (SHA-256, SHA-384, SHA-512 digest info
  prefixes), `rsa_sign_pss` and `rsa_sign_pss_salt` (SHA-256, salt 32), and
  RSA `sign_dispatched` schemes. They use the existing Montgomery `mont_pow`.
- Default PSS salt is deterministic (SHA-256 of a domain separator, `d`, `n`
  and the message) because there is no native CSPRNG inside Wasm. Verification
  accepts any valid 32-byte salt; this is a documented limit, not a claim of
  randomized PSS.
- Private keys parse from PKCS#8 and PKCS#1 `RSAPRIVATEKEY`; `p*q == n` and
  the round trip `2^(d*e) mod n == 2` are checked. Keys under 2048 bits and
  mismatched moduli are refused.
- RSA key generation is deliberately not implemented in Velith. Keys come
  from OpenSSL or another tool; `velith cert --key rsa` uses Node crypto for a
  local certificate key only.

Reason: RSA signing is the last primitive blocking RSA support in DKIM and
certificates; reusing the verified Montgomery code keeps one arithmetic path,
and refusing to add RSA key generation avoids claiming a keygen quality level
the project cannot test.

## D-0100: RSA DKIM key-type selection and verifier support

Date: 2026-12-23. Status: accepted.

- `dkim_key_from_pem` accepts Ed25519 or RSA keys. Signing chooses
  `a=rsa-sha256` for RSA and `a=ed25519-sha256` otherwise (Ed25519 remains the
  default and `velith dkim-key` still emits Ed25519 only). RSA signs the
  canonical signing input with RSASSA-PKCS1-v1_5 SHA-256.
- `dkim_verify_message` accepts `ed25519-sha256` and `rsa-sha256`; for RSA it
  base64-decodes the `p=` value as SubjectPublicKeyInfo DER (modulus at least
  2048 bits) and calls `sig::rsa_pkcs1_verify_sha256`.
- `docs/email.html` Deliverability states RSA DKIM is supported, RSA key
  generation is external and no real provider was tested. Honest limits
  remain: no DNS lookups or SPF/DMARC checking, no BIMI, no ARC, no DMARC
  report parsing.

Reason: publishing an RSA key is what most receivers and DNS setups already
have; selecting the algorithm from the key type avoids a new flag and keeps
existing Ed25519 configs unchanged.

## D-0101: RSA certificates and TLS server RSA-PSS CertificateVerify

Date: 2026-12-23. Status: accepted.

- `velith cert` accepts `--type rsa` and treats `--key rsa` (also `p256` or
  `ed25519`) as a type alias when no `--type` is given. It generates a
  2048-bit RSA key with exponent 65537 and signs the certificate with
  sha256WithRSAEncryption.
- `std/tls_server` accepts an RSA leaf, checks the private key against the
  leaf SPKI (`n` and `e`), and signs CertificateVerify with RSA-PSS SHA-256
  (0x0804). RSA PKCS#1 TLS schemes and client certificates remain
  unsupported.
- A real Velith HTTPS server with an RSA certificate is connected to and
  accepted by a Node TLS 1.3 client; `scripts/test_tls_server.mjs` checks the
  scheme and HTTP 200.

Reason: RSA certificates are common with existing tooling and proxies; PSS
SHA-256 is the RFC 8446-required RSA signature scheme for TLS 1.3 and avoids
PKCS#1 v1.5 in the handshake.

## D-0102: Stale-docs forbidden-phrase guard and honest current limits

Date: 2026-12-23. Status: accepted.

- `scripts/check_site.mjs` scans live `docs/*.html` and spec markdown in
  `docs/spec` and `docs/docs/spec` for a short exact forbidden-phrase list:
  the old SMTP-lock claim, the old no-DKIM-signing and no-suppression-list
  claims, "no passkeys" (allowed only when the same line describes the Wasm
  target), and "audit log is not tamper-evident" (allowed only when the same
  line states the truncation caveat). Failures report the page and phrase.
- Docs and spec pages were swept for claims made false by v0.52.0, v0.53.0,
  v0.54.0 and v0.55.0 and rewritten to state the current limit instead of
  deleting the sentence: queue lock released during SMTP I/O; local
  suppression list exists; DKIM signs with Ed25519 or RSA; passkeys exist;
  audit log is hash-chained against edits but not truncation; email-change
  warning to the old address exists; RSA signing/certs exist with external
  key generation.

Reason: fixed limitations came back as stale claims on the live site; an
exact phrase guard catches the same sentence returning without blocking
normal prose.

## D-0103: Shared append-only chat log and one-time chat-state migration (v0.56.0)

Date: 2026-12-23. Status: accepted. Spec in `docs/spec/32-multiprocess-chat.md`.

Context: chat history was loaded into memory and written to
`<data>/chat-state.json` as one snapshot; two server processes on one data
directory could overwrite each other and disagree about rooms and history.

Decision: `<data>/chat-log.jsonl` is the authority. Every line is one JSON
record with `seq`, `room`, `user`, `text`, `time` and `type` (`message`,
`delete`, `room`, `name`). Every append takes `chat-log.jsonl.lock` with
`io::lock_file` (2000 ms timeout), reads the maximum `seq` under that lock,
assigns `max + 1`, appends one complete line with `io::append_file`, and
unlocks. Start replays the log into each room's last 200 messages ordered by
`seq`; `delete` is a record replayed as a removal; admin and account delete
append delete records instead of rewriting state. If the log does not exist
and `chat-state.json` does, the process takes the log lock, rechecks, imports
the legacy rooms/names/history as log records preserving old message ids as
`seq`, and atomically renames the log into place. After that the log exists
and `chat-state.json` is ignored. Corrupt log lines are skipped and logged.
Message ids are log `seq`, so delete works across processes.

Reason: one lock-and-append path is enough for two processes to produce no
interleaved lines, no duplicate ids and no lost messages without a database or
new dependency. Keeping the log append-only makes deletes replayable and
auditable, while the one-time import preserves old deployments and old ids.

## D-0104: File-backed cross-process chat bus and honest health (v0.56.0)

Date: 2026-12-23. Status: accepted. Spec in
`docs/spec/32-multiprocess-chat.md`.

Context: after the shared log, a message sent on process A must reach
WebSocket clients on process B on the same machine without Redis, threads or
dependencies, and `/healthz` must expose process identity and bus lock health.

Decision: `<data>/chat-bus/` holds one `proc-<pid>.json` per process (`pid`,
`started`, `rooms`) locked with `io::lock_file(path, 0)` for the process
lifetime; a free lock means the owner died, so another process prunes the
file. Per-room `room-<hex(room)>.log` files hold newline JSON records with the
log fields plus `origin`. Publish takes `bus.lock` (250 ms), appends and
unlocks. A 20 ms `on_tick` in the existing serve loop (no new threads) tails
each room file from `{file, offset, first_seq}`; own `origin` is skipped;
remote messages are inserted by `seq` and broadcast to local sockets; remote
deletes remove the id; corrupt lines are skipped and logged. Caps: 64 process
files, 256 room files, and 65536 bytes per room file; when full, the writer
compacts to the newest whole lines that fit 32768 bytes plus the new record
and renames a `.tmp` file under `bus.lock`, so one slow reader cannot grow the
bus without limit. Add native `io::process_id()`; `/healthz` adds `pid`,
`started_at`, `seq_read`, `bus_enabled`, `bus_lock_healthy` and `bus_lock`,
with a 50 ms lock probe that reports `status: degraded` and the timeout text
when another process holds the lock too long.

Reason: local files plus `flock` are the only shared state a single machine
needs; polling keeps the existing single-threaded serve loop and avoids new
threads. Bounded room files make a dead or slow reader harmless.

Limits: order is guaranteed only by the log `seq` (live frames carry no
`seq`); presence is only the bus process files plus each process's local
members; there is no removal of log growth over time beyond external rotation
(no built-in automatic rotation); the bus is a single-machine design, not
shared storage across hosts (no NFS); compaction can lose old bus records for
a very slow reader; a skipped bus publish still leaves the durable log record.

## D-0105: Size rotation of the chat log and newest-first replay across rotations (v0.57.0)

Date: 2026-12-23. Status: accepted. Spec in
`docs/spec/33-log-rotation-gc.md`.

Context: v0.56 made `chat-log.jsonl` the authority and the log grew forever.
Rotation must keep `seq` monotonic and must not fail an append or let two
processes rotate at once.

Decision: add `--log-max-bytes` (env `VELITH_LOG_MAX_BYTES`, default 8388608).
`append_chat_record` keeps `chat-log.jsonl.lock` for the whole read-max-seq,
rotation and append path. If the active file is non-empty and adding the next
line would pass the limit, it renames the active file to the next free
`chat-log.<n>.jsonl` (max existing n + 1) and appends to a fresh active file;
if rename fails it logs and still appends to active. The highest `seq` comes
from the active file, or from the newest rotation when active is empty.
Start reads active plus rotations newest number first; within each file
records are read newest first. `delete` ids and `delete_user` events seen
newer than a target are applied before older message records, and older
messages for a room that already has 200 live messages are ignored. Rotations
alone are replayed if active is missing; legacy migration runs only when no
log or rotation exists. Measured 270 bytes per message (170-character text);
8 MiB holds about 31,000 such messages.

Reason: one lock makes rotation atomic with appends for two processes and
keeps `seq` gap-free without new dependencies. Newest-first replay bounds the
work per room to its last 200 live messages while keeping deletes in force
across file boundaries.

## D-0106: Safe `velith chat-gc` retention and refusal (v0.57.0)

Date: 2026-12-23. Status: accepted. Spec in
`docs/spec/33-log-rotation-gc.md`.

Context: size rotation alone leaves old `chat-log.<n>.jsonl` files on disk.
Deleting a rotation that replay still needs would lose live messages or bring
back deleted ones.

Decision: add `velith chat-gc --data <dir> [--retain-days N] [--max-bytes N]
[--dry-run]` in `compiler/src/chat_gc.ts` and the CLI. For each rotation, gc
replays all files with and without it and marks it needed when any room's
last 200 live messages or the room/name lists differ. Policy selection is
`--retain-days` (older than N days, `0` all), `--max-bytes` (oldest until
total rotation bytes fit N), all rotations when neither is given, or the
union when both are given. gc never deletes or edits the active
`chat-log.jsonl`. It prints `would remove`/`removed` with real `stat` byte
sizes and a summary with removed and refused bytes. A selected rotation that
is needed is refused with a clear line and exit status 1; removable selections
in a real run are still removed. Dry run changes nothing. The test run removed
9,084 bytes of an unneeded rotation and refused 23,338 bytes of needed
rotations.

Reason: comparing replay before and after removal directly answers "still
needed for the last 200 live messages", including cross-boundary deletes,
without a separate reachability format. Refusing needed rotations and
exiting non-zero prevents silent data loss, while real bytes and a dry run
make the disk effect auditable.

Limits: no time-based expiry; disk still grows until gc runs; gc removes whole
rotations only and cannot reclaim tombstones or the active file; single-host
`flock` design only.

## D-0107: Server-enforced chat-log total budget, retention and bounded pruning (v0.58.0)

Date: 2026-12-23. Status: accepted. Spec in
`docs/spec/34-server-log-budget.md`.

Context: v0.57 added rotation and `velith chat-gc`, but disk use was bounded
only if an operator remembered to run gc.

Decision: add `--log-max-total-bytes` (env `VELITH_LOG_MAX_TOTAL_BYTES`,
default 536870912 = 512 MiB, `0` disables) and `--log-retain-days` (env
`VELITH_LOG_RETAIN_DAYS`, default 0 off). After each rotation and on a serve
tick at most every 30 s in both plain and TLS loops, the server checks total
bytes of active plus rotations. While over budget (or retention is on) it
removes the oldest rotation that is not needed and passes retention, at most
8 files per pass, stopping under budget or when nothing more can be removed.
It never deletes the active file, never edits a record, and never deletes a
needed rotation. Removals print path and real bytes and write one audit entry
(`chat_log_gc`, target path, detail with bytes/reason/trigger). Needed refusal
prints once per process per rotation. Pruning takes `chat-log.gc.lock`
non-blocking and skips silently if another process holds it, so only one
process prunes at a time. If the budget still cannot be met, the server warns
and keeps serving. `/healthz` adds `chat_log_bytes`, `chat_log_rotations`,
`chat_log_budget_bytes`, `chat_log_budget_ok` and `chat_log_last_gc` (`time`,
`files`, `bytes`, `stopped`). Tests: `scripts/test_budget.mjs` 88 checks,
including real-server pruning that removed 13,884 bytes in 2 rotations and
two-process single-pruner verification.

Reason: the server itself must keep disk bounded without an operator, but
data loss is worse than being over budget. Bounded per-pass work keeps the
single-threaded loop responsive, the non-blocking gc lock prevents two
processes pruning together, and health fields make an unmet budget visible.

Limits: best effort, not a hard quota; writes are not blocked; needed history
and the active file are never deleted; disk can stay over budget.

## D-0108: One Velith needed-rotation rule shared with velith chat-gc and checked by fixtures (v0.58.0)

Date: 2026-12-23. Status: accepted. Spec in
`docs/spec/34-server-log-budget.md`.

Context: the server (Velith) and `velith chat-gc` (TypeScript) both need to
decide whether a rotated `chat-log.<n>.jsonl` is still needed to rebuild every
room's last 200 live messages. Two drifting implementations could delete live
history or keep garbage.

Decision: `examples/chat-server/chatlog.vel` is the single source of truth for
the needed rule. It replays active plus rotations newest-first, lines last to
first within a file, applying `delete` ids and `delete_user` records seen in
newer files to older messages, capping each room at 200 live messages, and
comparing a deterministic canonical result with and without each rotation.
The chat server calls `chatlog::needed_flags`; TypeScript
`compiler/src/chat_gc.ts` mirrors the same rule and adds `--max-total-bytes N`.
`scripts/test_budget.mjs` compiles the Velith module into a native probe and
checks TypeScript, Velith and expected answers on 8 crafted fixtures (no
deletes, delete before/after/spanning boundary, many rooms, room rename, name
change only, zero live records).

Reason: keeping the rule in Velith lets the server call it directly with no
extra runtime, while the fixture parity test makes the TypeScript mirror safe
to keep for the CLI and can catch any future drift.

Limits: the mirror must be updated with the Velith rule and the fixture test
must keep covering both; gc removes whole rotations only and never edits
records or the active file.

## D-0109: Audit anchor v1 format, chained append-only ledger and off-machine copy (v0.59.0)

Date: 2026-12-23. Status: accepted. Spec in
`docs/spec/35-audit-anchors.md`.

Context: the v0.53 audit hash chain detects edits inside `audit.jsonl` but not
tail truncation or whole-file replacement with an older valid prefix. A
checkpoint must be compact enough to copy off-machine, signed so it cannot be
forged by a data-directory writer, and chained so old anchors cannot be dropped
silently.

Decision: one anchor is one fixed-order compact JSON line with fields
`version, chain_id, seq, count, head, time, prev, hashes, pubkey, sig, hash`.
`chain_id = sha256("velith-audit-chain-v1:" + firstAuditHash)` (zeroes for an
empty log). `hashes` lists every audit record hash from 1 through `count` so a
middle divergence names the exact record index. The Ed25519 signature covers
the raw bytes of the fixed-order unsigned JSON (`version`..`pubkey`); `hash` is
SHA-256 over the fixed-order line including `sig`, and the next anchor stores
it in `prev`. Anchors append to `audit-anchors.jsonl` under a flock lock shared
by the CLI and server, and the ledger is never rewritten. Both the TypeScript
CLI and the Velith server use the same format and lock. The existing audit
record format and rotation are untouched. The actual fix is documented as an
off-machine copy (git, email, paste, another host via `scp`): a local anchor
file can be rewritten by anyone who can write the data directory.

Reason: fixed field order gives canonical signing/hash bytes in both Node and
Velith without a separate canonical-JSON library; storing all hashes makes
divergence reporting exact at the cost of linear size; chaining anchors makes
old-line deletion detectable in the supplied ledger; an append-only ledger
needs no rewrite path and shares `/healthz` and `/admin` state cheaply.

Limits: anchor size grows linearly with the audit log (no Merkle tree or
compaction); a data-directory writer can rewrite the local anchor too, so only
an off-machine copy detects tampering; the audit log keeps one `.1` rotation;
no key rotation/revocation, timer anchor, built-in remote upload or witness.

## D-0110: Distinct audit-verify exit codes for anchor comparison (v0.59.0)

Date: 2026-12-23. Status: accepted. Spec in
`docs/spec/35-audit-anchors.md`.

Context: scripts and operators need to tell apart a local broken chain, a
missing anchor, truncation, divergence, a bad signature and a malformed anchor
without parsing prose. A single non-zero code hides the difference between "my
log is broken" and "I forgot the anchor".

Decision: `velith audit-verify` exits `0` ok, `1` local_invalid (tampered local
chain; checked before anchor comparison), `2` no_anchor (valid local chain but
no anchor supplied; stderr says only internal consistency is checked), `3`
truncated (local chain shorter than anchor count or deleted whole audit file),
`4` diverged (local chain differs at record N, index named), `5` signature
(invalid signature or wrong public key), `6` malformed (bad JSON/fields/hash,
missing anchor file, broken anchor `prev` chain, supplied anchor tail older
than local ledger, bad anchor hash). `--anchor-hash`/`--anchor-seq` uses the
same codes. A local chain longer than the anchor with a matching anchored
prefix is OK (`0`) and reports the newer records.

Reason: stable numeric codes are easy to assert in tests, use in shell
conditionals and surface in `/admin` without scraping text, while keeping
"without an anchor only consistency was checked" impossible to mistake for
full verification because it is a separate non-zero code.

Limits: these codes cover local and anchor comparison only; they do not make a
local anchor tamper-evident. Exit code 6 lumps several structural failures
together and the message gives the detail. Existing `audit-verify` without an
anchor used to exit 0; v0.59 makes it exit 2, and scripts/tests were updated.

## D-0111: Audit anchor format v2 with per-chunk Merkle roots and chunk root (v0.60.0)

Date: 2026-12-23. Status: accepted. Spec in `docs/spec/35-audit-anchors.md`.

Context: v1 anchors store every audit record hash, so an anchor over a large
log is large and grows linearly with every record (100,000 records is roughly
6.7 MB of JSON). A compact checkpoint is needed without changing the audit log
or breaking v1 verification.

Decision: keep v1 byte-for-byte compatible and add `version: 2` anchors with
fixed order `version, chain_id, seq, count, head, time, prev, chunk_size,
chunks, root, pubkey, sig, hash`; `hashes` must be absent. Records are split
into chunks of `chunk_size` (default 64; allowed 16/32/64/128/256). Each chunk
root is the Merkle root of that chunk's record hashes with leaf = record hash,
parent = SHA-256 over raw `left || right` bytes, and an odd last node promoted
unchanged (not duplicated). `root` is the same Merkle root over the chunk
roots. The signature covers the fixed-order unsigned v2 JSON and `hash` covers
the signed line. Both the TypeScript CLI and the Velith server implement the
same format. v2 anchors chain by `prev` exactly like v1 and both versions may
mix in one `audit-anchors.jsonl`. The CLI defaults to v1 for compatibility and
takes `--format v2`/`--chunk-size`; the server defaults to v2 via
`--audit-anchor-format v1|v2` and `--audit-anchor-chunk-size N`, and `/healthz`
adds `audit_last_anchor_format` and `audit_last_anchor_bytes`. Verification of
v2 compares local chunk roots and reports the first record of the first
differing chunk, because the anchor stores chunk roots and not leaves.

Reason: one 64-hex chunk hash per 64 records cuts anchor size by about 64x;
promoting the odd node avoids hashing a node with itself and is simple to
implement identically in Node and Velith; mixing versions lets an operator
upgrade without breaking the anchor ledger; keeping v1 as the CLI default keeps
all existing v0.59 behavior and tests unchanged.

Limits and measured deviation: with `chunk_size=64`, 100,000 records need
`ceil(100000/64)=1563` chunk roots. Each root is 66 JSON characters, so the
`chunks` array alone exceeds 103 KB; a measured anchor line is **105,392 bytes**.
The requested "under ~2 KB at 100,000 records" is mathematically impossible
with one 64-hex root per 64-record chunk; this format does not fake it. Chunk
roots alone cannot locate the exact edited record inside a chunk (boundary
records are exact); v1 still reports exact record numbers. Merkle leaves are
local record hashes, size still grows linearly per chunk as the log grows (no
rotation/compaction), and an attacker who can rewrite the whole data directory
can still rewrite the anchor file: only an off-machine copy catches that.

## D-0112: Portable inclusion proofs with `velith audit-proof` and `--proof` verification (v0.60.0)

Date: 2026-12-23. Status: accepted. Spec in
`docs/spec/35-audit-anchors.md`.

Context: a verifier who holds only an off-machine anchor copy should be able to
check that one audit record is included without receiving the whole audit log
or reading the local log.

Decision: add `velith audit-proof --data <dir> --anchor <file> --record <N>
[--anchor-key <pem.pub>] [--out <file>]`. It prints one compact JSON proof line:
`{version:1, record, leaf, chunk_index, chunk_size, siblings, chunk_root, root,
anchor_seq}`. `siblings` is the bottom-up Merkle path (a promoted odd node
contributes no sibling step), containing only the subtree/leaf hashes needed on
that path and no other record hashes. `siblings` is for a v2 anchor; requesting
a proof from a v1 anchor or out-of-range record fails malformed (6), and a
diverged local chunk fails diverged (4). `velith audit-verify --anchor <file>
[--anchor-key <pem.pub>] --proof <file>` verifies inclusion without reading the
local audit log and without needing `--data` to exist: it validates the anchor
file (signature and anchor chain included), checks proof fields, `anchor_seq`,
`chunk_index`, `chunk_size`, recomputes the chunk root from `leaf` and
`siblings` at the record's position and compares it to the anchored chunk root,
checks `root` equals anchor `root`, and checks the leaf equals `head` for the
last record. Malformed proof = exit 6, valid-shaped proof that does not match
the anchor = exit 4, anchor signature/wrong key = exit 5.

Reason: Merkle sibling paths prove one leaf in O(log chunk_size) hashes, keep
the proof small and avoid disclosing unrelated record hashes; verifying against
the signed anchor makes the proof portable between parties and removes any need
to trust or read the local log.

Limits: a proof proves only that a record with that hash is included; it does
not prove the record content is truthful or that the local log was not
rewritten. It works only with v2 anchors. The anchor signature key and
off-machine copy remain the root of trust, and a data-directory writer can
still rewrite the local anchor unless a copy lives off-machine.

## D-0113: Fixed-size signed audit witness for off-machine copy (v0.61.0)

Date: 2026-12-23. Status: accepted. Spec in `docs/spec/36-audit-witness.md`.

Context: v2 anchors are localizable but still grow (105,392 bytes at 100,000
records), so operators do not keep an off-machine copy; a data-directory writer
can rewrite the local anchor file. A second artifact is needed for cheap
off-machine copy without changing anchors or the audit log.

Decision: add `velith audit-witness --data <dir> [--key <pem>] [--out <file>]
[--print] [--anchor <file>]`. It appends one signed line with fixed field order
`version, kind, chain_id, seq, count, head, time, prev, root, pubkey, sig,
hash`. `root` is the binary Merkle root over the record hashes of the whole
witnessed range using the v2 rule (leaf = record hash, parent = SHA-256 over
raw `left || right`, odd last promoted unchanged). `prev` chains each witness
`hash`; lines append under `<file>.lock` with `flock` to
`<data>/audit-witness.jsonl` or the `--out` target. Key resolution matches
`audit-anchor` (`--key`, `--anchor-key`, `VELITH_AUDIT_ANCHOR_KEY`). `--anchor`
limits the witnessed range to the last anchor. The JSON line is padded with
trailing spaces (valid JSON whitespace, excluded from canonical signing) to a
fixed **768 bytes**; measured at 1,000, 100,000 and 1,000,000 records it is
768/768/768 bytes. `audit-verify --witness` uses the existing exit codes
(3 truncated, 4 diverged with a message plainly saying a witness alone cannot
name the changed record and pointing to a v2 anchor plus `audit-proof`, 5 wrong
key/bad signature, 6 malformed/broken witness chain). `audit-proof --witness`
creates an inclusion proof against the witness root and
`audit-verify --witness --proof --record N` verifies it with no local log.
`audit-proof` and `audit-verify` witness proofs reveal only path siblings.
Server: `--audit-witness-dir`/`VELITH_AUDIT_WITNESS_DIR` and
`--audit-witness-key`/`VELITH_AUDIT_WITNESS_KEY` (anchor-key fallback) write one
witness after each server anchor, with `/healthz` `audit_last_witness_time` and
`audit_last_witness_bytes`; witness chains stay valid with v1, v2 or mixed
anchors.

Reason: one root plus count/head/chain id fits in one git or email line at any
log size; promoting odd nodes matches v2 exactly so the same Merkle
implementation is used in Node and Velith; padding keeps the size identical as
digits grow.

Limits: a witness proves the log as of its creation time; only an off-machine
copy defeats a data-directory rewriter; a witness holder can withhold; a single
root cannot localize the changed record (v2 anchor + `audit-proof` localizes
while local and grows by chunk, v1 stores every hash and grows linearly); no
built-in remote upload, witness service, key rotation or server timer anchor.

## D-0114: Shared documented suite counts and stale-anchor wording guard (v0.61.0)

Date: 2026-12-23. Status: accepted. Implemented in `scripts/doc_counts.mjs` and
`scripts/check_site.mjs`.

Context: rendered docs had stale suite counts (for example `test:anchor` 88
checks, email 83, persist 42, httpsserver 66, sig 249, tlsclient 152, http 97)
and deploy/ops still described anchors as v1 with "all record hashes" and only
the old `/healthz` fields. Hand-edited numbers go stale again on the next
release.

Decision: `scripts/doc_counts.mjs` exports `EXPECTED_SUITE_CHECKS` and
`EXPECTED_NODE_TESTS`. Test scripts read it and fail if their final check count
differs; `scripts/check_site.mjs` parses rendered HTML pages and both spec
mirrors, pairs each `test:suite` with a nearby count and fails when it differs
from the shared table, checks the anchors sweep count, rejects "all record
hashes" unless the line clearly refers to v1/version 1/v0.59 history, and
corrects stale deploy/ops text to v2 anchors, server flags and `/healthz`
fields.

Reason: one source of truth catches drift at `check_site` and at test time
without manual number hunting; the v1-history allowance keeps legitimate
historical explanations of v1 anchors.

Limits: the heuristic pairs a suite token with the first count before the next
suite token on the same line, so unusual prose layouts may need rewording;
suite counts must be updated in `doc_counts.mjs` when a suite changes, which is
the intended single edit.

## D-0115: Editor intelligence engine in `compiler/src/editor_intel.ts` (v0.62.0)

Date: 2026-12-23. Status: accepted. Implemented in
`compiler/src/editor_intel.ts`, wired by `compiler/src/lsp.ts` and the VS Code
extension.

Context: the language server offered diagnostics, completion, hover,
definition and formatting only, which kept Velith usable mostly for toy files.
Rename, references, signature help and document symbols need the compiler's
real AST, module graph and type facts, not regex scans.

Decision: one new module builds a symbol model keyed by normalized
`file:declOffset` from the primary module graph plus sibling `.vel` files and
open-buffer overrides that import the root module (skipping `stdlib/` and
builtins). `prepareRenameAt` classifies renameable declarations (locals,
parameters, functions, nested functions, structs, enums, variants, struct
methods, imports) and returns `null` for built-ins, std members, keywords and
unknown text. `renameAt` emits a `WorkspaceEdit` keyed by file URI and rewrites
declarations, calls, method sites, enum variant paths, struct literals, target
field accesses, type annotations and imports; invalid identifiers and
same-scope collisions return clean errors and unrelated files stay untouched.
`referencesAt` respects `includeDeclaration`. `signatureHelpAt` computes
label, parameter labels and the active parameter with a delimiter scanner that
ignores nested calls, strings and interpolation, supports functions, struct
methods, imports, built-ins with arguments and std members, and returns `null`
outside a call. `documentSymbolsFor` returns a hierarchical outline (struct
fields, enum variants, functions, methods, `#[test]` functions and top-level
declarations); Velith has no top-level `const` syntax, so no top-level
constants are emitted. All requests use open buffers/overrides and fail safe
on broken files.

Reason: compiler facts keep rename and signature help consistent with what
actually compiles, and one engine serves prepareRename, rename, references,
signature help and document symbols without a second parser.

Limits: interactive VS Code UI actions (F2, Shift+F12, Signature Help, Outline)
were not run in this environment; the server is tested end to end with
`scripts/test_lsp.mjs` and the extension wiring is checked statically. No code
actions or quick fixes, workspace symbol search, semantic tokens, call
hierarchy, inlay hints, snippets in completion or incremental sync. Renaming
scans sibling files that import the root module, not an arbitrary open folder.

## D-0116: CLI audit anchor defaults to v2; shared LSP suite count (v0.62.0)

Date: 2026-12-23. Status: accepted. Implemented in
`compiler/src/audit_anchor.ts`, `compiler/src/cli.ts`,
`scripts/doc_counts.mjs`, `scripts/test_anchor.mjs`, `scripts/test_lsp.mjs`,
`scripts/check_site.mjs`.

Context: the server defaulted to v2 anchors while the CLI still forced
`format = 1`, so plain `velith audit-anchor` wrote a linear `hashes` anchor;
and `scripts/test_lsp.mjs` was not registered in the shared count source, so
`check_site.mjs` did not cover the editors page or spec 07 for its assertions.

Decision: `audit_anchor.ts` defaults to format 2 and `cli.ts` initializes
format 2; `--format v1` remains the explicit opt-in; v1 parsing, verification,
exit codes and mixed v1/v2 ledgers are untouched. CLI help,
`docs/anchors.html`, `docs/deploy.html`, `docs/ops.html`, spec 35 + mirror and
tests describe the v2 default. `scripts/doc_counts.mjs` registers
`lsp: 148` and `anchor: 358`; `test_lsp.mjs` asserts its final assertion count
against the shared table and `test_anchor.mjs` adds default-v2 shape and
`--format v1` hashes checks.

Reason: one default across CLI and server avoids surprising ledger format
changes; registering the LSP suite makes the editors page and spec 07 counts
machine-checked like every other suite.

Limits: `test_anchor.mjs` legacy v1 scenarios pass `--format v1` explicitly;
docs must keep `test:lsp` and its assertion count on the same line for the
check_site heuristic.

## D-0117: Workspace symbols, compiler-validated quick fixes and plain inlay hints (v0.63.0)

Date: 2026-12-23. Status: accepted. Implemented in
`compiler/src/editor_more.ts`, `compiler/src/lsp.ts`,
`editors/vscode/extension.js`, `scripts/test_lsp.mjs`.

Context: the language server had completion, hover, definition, formatting,
rename, references, signature help and document symbols, but no workspace-wide
search, no quick fixes and no inline type/parameter hints.

Decision: add `compiler/src/editor_more.ts`. `workspaceSymbolsFor` collects
functions, structs, enums, variants, struct methods and `#[test]` functions from
parsed sources (skipping parse failures), matches case-insensitive substrings
and caps results at 100. `lsp.ts` indexes workspace roots from `initialize`
(`rootUri`/`rootPath`/`workspaceFolders`) and open-file roots (skipping the
filesystem temp directory itself, and using `velith.toml` roots when present)
plus open buffers overlaid on disk text. `codeActionsFor` derives candidates
from real diagnostics (missing import, missing struct field, nearest-identifier
typo, unused local from linter `W0502`, `let` reassignment, missing semicolon
at the parser's next token) and re-runs `compileSource` on every candidate,
returning only a clean compile as a `quickfix` `CodeAction` with a
`WorkspaceEdit`. `inlayHintsFor` returns plain string-labeled hints (kind 1 for
inferred let/var types, kind 2 with `paddingRight` for parameter names at call
sites) without a resolve method.

Reason: quick fixes must never offer edits that break the build, so validation
uses the real compiler instead of pattern guesses; workspace symbols and inlay
hints use compiler facts rather than regexes. Plain hints avoid a second
round-trip and work with clients that do not support resolve.

Limits: Velith has no type-alias syntax, so no type aliases appear in workspace
symbols. Workspace indexing walks known `.vel` roots (depth 8, up to 3000 files)
and open buffers, not `velith.toml` dependency packages. Interactive VS Code
UI actions for the new providers were not run in this environment; the server
end is tested end to end. Still no semantic tokens, call hierarchy, snippets
in completion or incremental sync.

## D-0118: Shared LSP suite count 203 and Node test count 351 (v0.63.0)

Date: 2026-12-23. Status: accepted. Implemented in
`scripts/doc_counts.mjs`, `scripts/test_lsp.mjs`,
`compiler/tests/v063.test.ts`, `docs/editors.html`, spec 07 + mirror.

Decision: register `lsp: 203` in `scripts/doc_counts.mjs` and assert it from
`scripts/test_lsp.mjs`; the unknown-method check moves to
`textDocument/semanticTokens/full` because `textDocument/codeAction` is now
implemented. `docs/editors.html` and spec 07 keep `test:lsp` and
`203 assertions` on the same line for the check_site count rule. Node tests
increase to 351 with `compiler/tests/v063.test.ts`.

Reason: keep every documented suite count machine-checked and keep the editors
page and spec honest as capabilities grow.

## D-0119: Canvas 2D surface and frame loop in the Wasm `web` module (v0.64.0)

Date: 2026-12-23. Status: accepted. Implemented in `compiler/src/web.ts`,
`compiler/src/checker.ts`, `compiler/src/codegen_wasm.ts` and
`demos/velith.js`.

Decision: represent a canvas with the existing `Node` handle
(`web::canvas(id) -> Node`) instead of a new nominal type, so canvas values
flow through the same checker, codegen and local-list/closure rules as DOM
handles. Colours are CSS strings plus `web::rgba`; pixel buffers are
`List<Int>` of packed `0xRRGGBBAA` values, matching `read_pixels`, so one
`List<Int>` crosses the host boundary per blit instead of one call per pixel.
`animation_start` takes `fn(Int) -> Unit` (delta milliseconds), reuses the
existing `__vel_call_closure1` closure glue and `WEB_CALLBACK_OPS` path, and
`usesClosureGlue` includes it so captured environments stay alive.
`frame_elapsed` and `frame_count` are separate getters read inside the
callback rather than extra callback parameters, which keeps the callback
signature to one Int and avoids new closure arities. The loader accepts
injectable `document`, `devicePixelRatio`, `requestAnimationFrame`,
`cancelAnimationFrame`, `now` and `Image` options so Node checks can drive a
real Wasm demo without a browser. The whole `web` module stays Wasm-only and
fails with E0401 on native builds; no native stub is pretended.

Reason: small honest surface, zero new diagnostic codes, reuse of the
existing callback/closure model, and testability of real Velith drawing and
frame state in Node.

Limits: 2D context only; no WebGL/WebGPU/shaders, no offscreen workers, no
audio, no bezier/quadratic curves, no image decoding in Velith, packed Int
pixels, no native implementation.

## D-0120: Flow demo, graphics benchmarks and v0.64 claim counts

Date: 2026-12-23. Status: accepted. Implemented in `demos/flow.vel`,
`docs/flow.html`, `docs/canvas.html`, `docs/spec/37-canvas-and-animation.md`
+ mirror, `scripts/check_demos.mjs`, `scripts/bench.mjs`,
`benchmarks/pixelfill.*`, `benchmarks/particles.*`,
`scripts/built_data.mjs`, `scripts/doc_counts.mjs` and
`compiler/tests/v064.test.ts`.

Decision: the site's proof of the graphics work is `demos/flow.vel`, a
156-particle flow field whose state, field vectors, trails, colour groups and
frame-time smoothing are all computed in Velith Wasm; the page only supplies
the canvas element and the browser 2D context/rAF clock. `pause` freezes a
stored clock cell as well as particle updates so paused frames are
byte-identical in the stub check. `scripts/check_demos.mjs` asserts real
behaviour against a stub canvas and fake clock (not only that the wasm
exists) and compiles a small Velith probe that blits and reads back packed
pixels. Two graphics-shaped benchmarks are added to the same runner: a pixel
fill + 2x nearest blit (`pixelfill`) and a particle update loop
(`particles`); all eight tasks keep the identical-output check across Velith,
gcc -O2 and Node and report Wasm honestly (all eight built and ran here).
The particle benchmark is documented as a language-gap benchmark because
Velith has no list element assignment and rebuilds flat lists per step.
`scripts/doc_counts.mjs` `EXPECTED_NODE_TESTS` moves 351 -> 352 with
`compiler/tests/v064.test.ts`. The benchmark page keeps the v0.24.0
before/after table and reports the wordfreq +1.3% movement as VM noise
because the sources are unchanged.

Reason: the owner requires Velith itself to be the graphics/animation story
and the benchmarks to be current, reproducible and honest about both Wasm and
regressions.
## D-0121: Proof kernel written in Velith (v0.65.0)

Date: 2026-12-23. Status: accepted. Implemented in `stdlib/proof.vel`,
`stdlib/mathproof.vel`, `compiler/src/proof.ts`, `compiler/src/parser.ts`,
`compiler/src/formatter.ts`, `compiler/src/lsp.ts` and
`compiler/tests/v065.test.ts`.

Decision: the trusted checker is one Velith file compiled to Wasm by the
same compiler and run by `velith prove`. Terms and formulas are serialized
to s-expressions so the kernel has generic structural operations rather
than generated typed AST code: equality with substitution, conjunction,
implication, forall/exists, nat induction, list induction and `intro` apply
one named rule per step. Formula matching uses source binder names (no
alpha-renaming); library lemmas use distinct binder names. The kernel's
fixed reduction definitions cover `succ`, `cons`, `add`, `mul`, `len`,
`append`, `reverse`, `sum`, `sum_pos`, `map_inc`, `map_inc2`, `sum_to` and
`leq`. Proof syntax is contextual in `.vel` files so `proof` is not a lexer
keyword and existing imports such as `import std::proof` still work. The
TypeScript loader checks missing `about` functions (P010), duplicate names
(P007) and dependency cycles (P008) before the kernel. The proof universe
is `Nat` and `List<Nat>`; spec functions use non-negative `Int`, stated
honestly. No `sort` theorem is proved in v0.65. The formatted kernel is
2220 lines, larger than the "few hundred lines" target; this size is part
of the trusted base and is reported in docs. No holes, `sorry` or extra
axioms. Limits: no compiler correctness, no overflow or memory-safety
proof, no concurrency reasoning; the C/Wasm bridge is testing, not proof.

Reason: the owner requires machine-checked claims carried by Velith
programs, checked in one command, with a readable trusted base and honest
limits.

## D-0122: `velith explain` generates text with checked claims (v0.65.0)

Date: 2026-12-23. Status: accepted. Implemented in `compiler/src/proof.ts`,
`compiler/src/cli.ts`, `stdlib/mathproof.explain.txt`,
`demos/mathx.explain.txt` and `compiler/tests/v065.test.ts`.

Decision: `velith explain FILE` writes `FILE.explain.txt` next to the
source from the function description comment, the SHA-256 of the exact
function source slice, and every kernel-checked theorem (promise formula,
step count, each step's rule, cited facts and formula). The plain text is
followed by machine-readable `Claim` lines. `velith explain --check FILE`
re-derives the expected claims from the current source and kernel and
rejects any difference with P012, naming the drifted claim (for example
`code sum_to`, `description sum_to`, `proof leq_n_add`, or a step entry).
Generated files are committed next to the source: `stdlib/mathproof.explain.txt`
(227 claims, 16 theorems) and `demos/mathx.explain.txt` (21 claims, 2
theorems). Tests edit a claim and edit the function source and require both
to fail P012 naming the right claim.

Reason: the owner's concern is stale or invented documentation; a claim
text that is re-checked against code and kernel cannot rot silently.

## D-0123: List element assignment with bounds errors (v0.66.0)

Date: 2026-12-23. Status: accepted. Implemented in `compiler/src/parser.ts`,
`compiler/src/checker.ts`, `compiler/src/ir_builder.ts`,
`compiler/src/codegen_wasm.ts`, `compiler/src/driver.ts`, `demos/velith.js`,
`docs/spec/{02-syntax,03-types,04-memory}.md` + mirrors and
`compiler/tests/v066.test.ts`.

Decision: `xs[i] = value` and nested `m[1][0] = value` are statements whose
base is an identifier followed by one or more index brackets. The index is
evaluated exactly once and in source order (list, then index, then value).
The checker requires a `List<T>` base and unifies the value with `T`; other
targets keep their existing errors (`E0323` for non-lists, index type and
mismatch messages). Native C uses the checked `vel_list_at` helper and exits
1 with `runtime error: list index N is out of range (length M)`; Wasm emits
the same runtime error by throwing from a `list_oob` host import that is
included only when the module uses `index`/`list_set`, called by
`emitIndexAddress` and `list_at` before `unreachable`. Assignment mutates
the shared list (aliases see it), as `push` already does. No compound forms
(`+=`, `-=`, etc.) are added because Velith has no compound assignment for
locals, fields or any other target, and no unchecked fast path is added for
assignments in this version. Formatter, linter, diagnostics and hover work
through the existing assignment/index paths.

Reason: the v0.64 graphics benchmark and flow demo rebuilt lists with
`push` every frame because the language lacked element assignment; this was
the biggest known language gap in the graphics niche. A clear cross-backend
out-of-range error is part of the safety story.

## D-0124: Rewritten flow/particles, v0.66 benchmark refresh and orbit demo (v0.66.0)

Date: 2026-12-23. Status: accepted. Implemented in `demos/flow.vel`,
`benchmarks/particles.vel`, `demos/orbit.vel`, `docs/orbit.html`,
`docs/benchmarks.html`, `docs/benchmarks-data.js`, `docs/style.css`,
`scripts/check_demos.mjs`, `scripts/built_data.mjs`,
`scripts/doc_counts.mjs` and `compiler/tests/v066.test.ts`.

Decision: `demos/flow.vel` stores its state in preallocated lists and
assigns elements in place, with the old helper functions removed;
`benchmarks/particles.vel` preallocates `x`, `y`, `vx`, `vy` once and
updates them with element assignment, keeping the exact same checksum as C
and Node. All eight benchmarks are re-run on the same machine at v0.66.0
and `docs/benchmarks.html` is refreshed to that run. The page states
honestly that the particle task improved (27.28 ms vs 60.30 ms native,
90.48 ms vs 343.59 ms Wasm) while every unchanged task and several C/Node
times were 10-30% slower in this run, attributed to shared-VM variation
because the sources are byte-identical. New demo `demos/orbit.vel` is a
390×300 CSS canvas (780×600 backing at DPR 2) painting a 3D wireframe cube
and 96-point cloud with a tuple-returning `project` function and
preallocated projection lists; pointer movement turns it with easing, and
pause/reset/measured readouts mirror the flow demo. `check_demos` gains a
stub-canvas block and expectations, and `doc_counts` moves demos 1235 ->
1282 and Node tests 358 -> 364 with `compiler/tests/v066.test.ts`.

Reason: honest benchmark reporting and a second real graphics demo show
that Velith itself (not only page JavaScript) can draw and animate 3D-ish
interactive content, within the 390 px width constraint.

## D-0125: WebGL 1 API shape (`web::gl_*`) (v0.67.0)

Date: 2026-12-23. Status: accepted. Implemented in `compiler/src/web.ts`,
`compiler/src/checker.ts`, `compiler/src/codegen_wasm.ts`,
`demos/velith.js`, `docs/velith.js`, `scripts/check_demos.mjs`,
`docs/spec/39-webgl.md` and its mirror.

Decision: add a small WebGL 1 module to `web` named `web::gl_*` rather than a
new module, so the existing Wasm-only rule and native E0401 diagnostic apply
unchanged. The API is function-based with integer handles:
`gl_context(canvas) -> Int` (`0` when WebGL is unavailable),
`gl_compile_shader(ctx, kind, source) -> Result<Int, String>`,
`gl_link_program(ctx, vs, fs) -> Result<Int, String>`, `gl_use_program`,
`gl_attrib_location`, `gl_vertex_attrib`, `gl_buffer`, `gl_upload_floats`,
`gl_upload_indices`, `gl_uniform_vec3`, `gl_uniform_mat4`,
`gl_draw_triangles`, `gl_draw_indexed`, `gl_draw_lines`, `gl_depth_test`,
`gl_clear_color`, `gl_clear`, `gl_resize` and `gl_polygon_offset`.
`gl_resize` reads CSS size times device pixel ratio and sets the canvas
backing store and `gl.viewport`. Shader and link failures are values, not
panics: the JS host builds a `Result<Int, String>` enum in linear memory
(tag `0` + `i64` payload for `Ok`, tag `1` + string pointer for `Err`) with
the `getShaderInfoLog`/`getProgramInfoLog` text, and deletes failed objects.
`gl_vertex_attrib` takes the buffer explicitly because WebGL 1 has no vertex
array objects and the cube demo switches between a solid interleaved buffer
and a wireframe position buffer. `gl_polygon_offset` is included so a depth-
tested wire overlay can sit on shaded faces without z-fighting.

Reason: the features requested (context, shader compile/link with error text,
vec/mat uniforms, float/index uploads, triangles and indexed triangles, depth
test, clear colour, DPR resize) map one-to-one to WebGL 1 calls and stay
small enough to check against a stub; integer handles follow the existing
`Node`/canvas style in `web`.

Honest limits: WebGL 1 only, no textures/framebuffers/VAOs/instancing,
Uint16 indices only, no explicit buffer disposal, no context-loss handling,
host-created Result values are for immediate `match` handling. Real GPU
compilation, pixels and fps are browser-only and not asserted by the stub.

## D-0126: Pure-Velith mat4 helpers and WebGL lit cube demo (v0.67.0)

Date: 2026-12-23. Status: accepted. Implemented in `stdlib/mat4.vel`,
`compiler/src/modules.ts`, `demos/gl.vel`, `docs/gl.html`,
`docs/style.css`, `docs/built-data.js`, `scripts/built_data.mjs`,
`scripts/check_demos.mjs`, `scripts/doc_counts.mjs` and
`compiler/tests/v067.test.ts`.

Decision: ship the vector and matrix helpers as `stdlib/mat4.vel` in pure
Velith (no `web` imports), so they compile and run on C and Wasm and are
tested on both. Matrices are `List<Float>` of 16 values in column-major
order; helpers are `mat4_identity`, `mat4_perspective` (radians),
`mat4_look_at`, `mat4_rotate` (Rodrigues about any axis), `mat4_rotate_x/y/z`,
`mat4_mul`, plus `Vec3` and `vec3_*` functions. The demo `demos/gl.vel` uses
two programs (lit solid with `a_pos`/`a_normal` and `u_model`/`u_mvp`/
`u_light`/`u_color`; flat wire with `a_pos`, `u_mvp`, `u_color`), 24
interleaved cube vertices (stride 24), 36 indices, 24 wire line vertices,
Lambert plus a small rim term, depth test and polygon offset, pointer drag,
idle spin, Pause/Reset and ms/fps/vertex readout. Shader sources are Velith
functions with escaped braces (`\{`, `\}`). `check_demos` drives `gl.wasm`
against a stub WebGL context at 390×300 CSS DPR 2 and checks calls, uniforms,
draw counts, drag, pause, reset, stats, HTML/CSS and a compiled probe for
shader/link `Result::Err` text. `compiler/tests/v067.test.ts` checks the
matrix helpers against hard-coded known values on C and Wasm. `doc_counts`
moves demos 1282 -> 1348 and Node tests 364 -> 367.

Reason: users should not have to write matrix maths or JavaScript geometry
code to get a 3D object on screen, and a stub plus C/Wasm matrix tests give
honest automated coverage without claiming GPU or frame-rate measurements
that need a real browser.

## D-0127: Textures, instancing, framebuffer and context-loss API shape (v0.68.0)

Date: 2026-12-23. Status: accepted. Implemented in `compiler/src/web.ts`,
`demos/velith.js`, `docs/velith.js`, `scripts/check_demos.mjs`,
`docs/spec/39-webgl.md` and its mirror.

Decision: extend `web::gl_*` with function-based handles rather than new
types. Textures are RGBA8 only: `gl_texture_rgba` takes packed `0xRRGGBBAA`
`List<Int>` values (the same packing as `web::blit_pixels`), `gl_texture_solid`
takes 0..1 components for a 1x1 colour, `gl_texture_image` allocates an empty
target, and `gl_texture_filter`/`gl_texture_wrap` take small integer mode
codes (filter 0..5, wrap 0..2) mapped to WebGL enums by the host.
`gl_texture_unit` sets a sampler uniform, and `gl_uniform_float`/`gl_uniform_int`
fill the missing scalar uniforms. Render targets use `gl_framebuffer(ctx, tex)`:
the host attaches the colour texture and a matching `DEPTH_COMPONENT16`
renderbuffer from the texture's recorded width/height, checks completeness
and returns 0 on failure after deleting the objects; `gl_bind_framebuffer`,
`gl_viewport` and `gl_delete_framebuffer` complete the cycle. Instancing is
through `ANGLE_instanced_arrays`: `gl_instancing_path(ctx)` returns 1 or 0,
`gl_vertex_attrib_divisor` sets a divisor only when the extension exists, and
`gl_draw_indexed_instanced` uses `drawElementsInstancedANGLE` or loops
`drawElements` once per instance. Context loss is handled by host listeners
on `webglcontextlost`/`webglcontextrestored` (preventDefault, clear object and
uniform tables, re-read the extension) plus `gl_is_context_lost`; the host
does not recreate resources, the Velith page must rebuild on restore.
Disposal is `gl_delete_buffer`, `gl_delete_texture` and
`gl_delete_framebuffer`.

Reason: these are the smallest calls a real scene needs (textured ground,
many objects, a post effect, freeing memory, surviving context loss) and
each maps directly to WebGL 1. A page can tell which instancing path it got,
so the readout can be honest and the fallback can use a uniform path.

Honest limits: RGBA8 textures only, one render target, Uint16 indices,
WebGL 1 only, no delete for shaders/programs, fallback cannot vary divisor
attributes by itself, and real GPU output, fps and context-loss events are
browser-only.

## D-0128: Matrix helper additions, glfield demo and browser-only limits (v0.68.0)

Date: 2026-12-23. Status: accepted. Implemented in `stdlib/mat4.vel`,
`demos/glfield.vel`, `docs/glfield.html`, `docs/style.css`,
`docs/built-data.js`, `scripts/built_data.mjs`, `scripts/check_demos.mjs`,
`scripts/doc_counts.mjs` and `compiler/tests/v068.test.ts`.

Decision: add `mat4_translate`, `mat4_scale`, `mat4_transpose`,
`mat4_inverse` (Gauss-Jordan with row pivoting; singular matrices return the
identity) and `mat4_normal` (inverse transpose with the translation cleared
and bottom row 0,0,0,1) to the pure-Velith `stdlib/mat4.vel`. Test each on C
and Wasm against hard-coded values: translation, scale, transpose, inverses of
translation and scale, a translate*rotate*scale product with its inverse,
normal matrices for scale and rotated non-uniform scale, and singular
fallback.

Build `demos/glfield.vel` as a 390×300 CSS stage (780×600 backing at DPR 2):
5,000 deterministic instance offsets, cube geometry (24 vertices, 36
indices), 18×18 ground quad with a 64×64 RGBA checker/grid texture (mipmaps,
repeat wrap, linear-mipmap-linear), ground shader, cube shader with drift and
spin from `u_time`, a 320×240 framebuffer target with depth renderbuffer, and
a full-screen post pass (vignette and colour grade). The cube shader takes
`a_inst` plus a `u_offset` uniform: the extension path sets divisor 1 and one
instanced draw with 5,000 instances; the fallback path loops 5,000 times with
`u_offset` and `gl_draw_indexed`, so the same scene draws the same count.
Pointer drag orbits, idle frames auto-rotate yaw, Pause/Reset work like the
other demos, and the HUD shows smoothed ms, fps, `5000 inst` and the actual
path (`ANGLE_instanced_arrays` or `fallback draw loop`). On context loss the
page shows status and skips draws; on restore it runs the same setup function
to rebuild programs, buffers, textures, framebuffer and attribute locations.
`check_demos` drives `glfield.wasm` against a stub WebGL context with and
without the extension and checks frames, readout, context loss/restore, the
fallback draw loop, 1x1 solid texture bytes and disposal; the docs and spec
state plainly that GPU output, real fps and context-loss behaviour can only
be checked in a real browser.

## D-0129: The public site is rebuilt on vendored Primer (v0.68.1)

Date: 2026-12-23. Status: accepted. Implemented under `docs/`,
`docs/vendor/`, `scripts/check_site.mjs`, Primer devDependencies in
`compiler/package.json`, spec chapter 40 and docs lines.

Decision: the site uses real GitHub Primer packages pinned exactly and
vendored under `docs/vendor/`: `@primer/primitives` 11.10.1 for light/dark
tokens, `@primer/css` 22.3.5 for base/utilities/layout, the official
`@primer/view-components` 0.54.0 for component CSS removed from
`@primer/css` 22, and `@primer/octicons` 19.44.0 with one local sprite. All
51 pages, including the orbit, gl and glfield demos that arrived from the
language releases, load them as static files, use Primer functional tokens
with `data-color-mode`, and use Primer component classes (Box, Button, Label,
Counter, Timeline, NavList/ActionList, Breadcrumb, Subhead, Heading/Text
utilities, Flash, Blankslate, Table, layout, octicons). The fixed rail is a
NavList, the theme switch persists under `velith-theme`, and no runtime CDN
or page-load build step is used. `docs/velith.js` stays byte-identical to
`demos/velith.js`; `docs/primer-theme.js` mirrors `data-theme` into Primer
`data-color-mode` attributes and gives static pages a working switch.
`check_site.mjs` demands Primer and rejects old active palette tokens/raw
hex, while `check_demos.mjs` stays green (1449 assertions). `made.html` stays
a runtime mount point generated by `demos/made.vel`, which is outside this
task's scope.

Reason: Primer gives one maintained, accessible design system with real
light/dark tokens and components, while local vendoring keeps GitHub Pages
static and offline-safe.

## D-0130: Documentation-site release v0.68.1 while compiler stays v0.68.0

Date: 2026-12-23. Status: accepted. Implemented in release docs, spec 40,
`docs/design-system.html` and `docs/built-data.js`.

Decision: v0.68.1 is a documentation-site patch release on top of v0.68.0.
The compiler package stays at `0.68.0` because the existing compiler test
suite pins `compiler/package.json`, `docs/built-data.js` and page kickers to
`0.68.0`; changing those would require touching compiler tests and files
outside this task's site-only scope. The planned v0.66.0 site tag could not be
used because the language and WebGL releases took v0.66.0, v0.67.0 and
v0.68.0 on `main` while this work was in progress; a patch on the latest
release avoids moving or replacing any existing tag or release asset.
`docs/built-data.js` keeps version `0.68.0` from `compiler/package.json`, and
all release notes say plainly what v0.68.1 is. `scripts/check_site.mjs` keeps
the 4,000+ checks, Primer demands and stale-phrase/count guards, and release
assets are `tar.gz`, `zip` and `SHA256SUMS` verified with `sha256sum -c`.

Reason: ship the Primer site rebuild as its own tag without breaking the
existing compiler tests, the v0.66.0-v0.68.0 language releases, or any
published release assets.

## D-0131: Real-browser WebGL proof harness (v0.69.0)

Problem: every WebGL check before v0.69 ran against a stub context with a
fake clock, so no check proved real pixels, real frame times or real
context-loss events.

Decision: add `tools/webgl-check.mjs` (npm script `check:webgl`, also last
step of `npm test`). It starts headless Chromium through Playwright with
ANGLE/SwiftShader WebGL, serves local `docs/` over a loopback server (or
`--base-url` for published pages), loads `docs/glfield.html` and
`docs/gl.html` at 1440×900 and 390×844, samples real canvas screenshots
(distinct colour buckets, non-background coverage), asserts the HUD count,
path, real ms/fps, texture/post state, image texture, object count, nonzero
pixel readback, no overflow and no console/page errors, fires real
`WEBGL_lose_context` loss/restore and asserts recovery, runs the VAO bench
button and records real before/after frame times, writes
`tools/webgl-out/report.json` and screenshots, and runs a pure-function
self-test with deliberately wrong values that must report FAIL. Missing
Playwright/Chromium/system libraries print a clear SKIP message and write a
SKIP report, never a silent pass. Limits: SwiftShader software rendering on
one machine, not a hardware GPU measurement; system libraries were supplied
outside the repo in the test VM, so other environments may take the SKIP path
until Playwright Chromium dependencies are installed.

## D-0132: WebGL 2 path, Uint32 indices, VAOs, disposal, readback, image files (v0.69.0)

Problem: animation work was blocked by WebGL 1-only context, 16-bit index
buffers, no VAOs, no shader/program deletion or live object count, no extra
render target attachment or pixel readback, and no texture loader from an
image file.

Decision: `gl_context` tries `webgl2` before `webgl`/`experimental-webgl`;
`gl_api_level(ctx)` returns 2 or 1; `gl_instancing_path(ctx)` returns 1 for
native WebGL 2 instancing or ANGLE_instanced_arrays and 0 for the fallback
loop. Add `gl_has_uint_indices` and `gl_upload_indices32` (core WebGL 2 or
`OES_element_index_uint`; returns false and does not upload when missing),
`gl_vertex_array`/`gl_bind_vertex_array`/`gl_delete_vertex_array` (core VAOs
on WebGL 2 or `OES_vertex_array_object`), `gl_delete_shader`,
`gl_delete_program`, `gl_object_count`, `gl_framebuffer_extra` (WebGL 2
COLOR_ATTACHMENT1, attached but not an active draw buffer, false on WebGL 1),
`gl_read_pixel` (one pixel, packed 24-bit RGB), `gl_texture_image_file` and
`gl_texture_file_state` (asynchronous `Image` upload). Extend
`demos/glfield.vel` to use them in the live scene, keep the one-screen rail
at 390 px and no external libraries, and add a VAO bench of 400 separate
draws per frame measured 16 frames off then 16 frames on. Limits: software
rendering only in checks, GLSL ES 1.00 shaders and one active draw buffer
remain, pixel readback stalls the driver and omits alpha, image loading is
asynchronous and leaves the old texture on failure, object count is host
handle count not driver memory.

## D-0133: Timeline module in the standard library (v0.70.0)

Problem: Velith had no animation system, so animations for the language's
graphics niche had to be hand-written in every demo with ad-hoc clocks and
interpolation, or done in JavaScript.

Decision: add `stdlib/timeline.vel` as a typed pure-Velith module that runs on
both the C and Wasm backends. Easing curves are first-class `Easing` enum
values (Linear, EaseIn, EaseOut, EaseInOut, Cubic, Spring ease-out back) passed
to scalar, vec3 and list track constructors. Tracks hold sorted keyframes and a
`LoopMode` (`Once` clamps, `Loop` wraps, `PingPong` reflects). `sample_track`,
`sample_vec3_track` and `sample_list_track` clamp outside the key range and
return keyframe values exactly at key times; lists interpolate component-wise
up to the shorter length and return new lists. `Scene`/`sample_scene` sample
all tracks at one time t. `Clock` is a pure struct advanced by
`clock_advance(clock, delta_seconds)` with pause/resume/toggle/seek/speed/loop
helpers and `clock_time_at` wrapping. `compiler/tests/v070.test.ts` runs one
program on C and Wasm and asserts exact easing values at known points, clamping,
key hits, easing, loop/ping-pong, vec3/list interpolation, clock behaviour and
scene sampling. Limits: closed-form easing only, linear key interpolation
(no splines/bezier handles), keys must be sorted, no fixed-step accumulator or
wall-clock integration, list length mismatch truncates silently.

## D-0134: Timeline demo, real-browser motion proof and screenshots (v0.70.0)

Problem: a timeline module with only stub tests would not show that animations
actually run in a browser, and a paused clock or scrub could be faked by a
clock that keeps moving or a frame that does not depend on timeline time.

Decision: add `demos/anim.vel` -> `docs/anim.html`, 2,400 lit instanced cubes
drawn through the v0.69 WebGL path (WebGL 2 native instancing or ANGLE with
VAOs, fallback draw loop, 320x240 FBO and post effect). The scene has six
scalar tracks using all six easing curves, one vec3 light track and one
six-value list palette track, sampled by `tl::sample_scene` at the clock time;
the shader receives those values and does not advance on its own. The page
keeps the Primer rail and tokens: Play/Pause, Loop on/off, Speed (0.25x, 0.5x,
1x, 2x), Reset, a 0..6.4 s scrub range and sampled-value and real ms/fps
readouts. Extend `tools/webgl-check.mjs` to load `anim.html` at 1440 and 390 px,
check pixels/path/readouts/no overflow/no errors, compare two playing frames
with different times (must differ), compare two frames at a paused clock (must
have zero differing pixels and same time), scrub a paused clock between 1.0 s
and 4.5 s (pixels and sampled values must change, clock stays paused), check
Loop and Speed text, and keep a self-test that must FAIL on deliberately wrong
animation values. The harness compares the scene area above the HUD because HUD
frame-time text changes even when the scene is paused. Save real screenshots
`tools/screenshots/anim-1440.png` and `anim-390.png` in the repo. Limits:
SwiftShader software frame times on one VM (not hardware GPU speed); scene
comparison excludes the HUD; context loss uses `WEBGL_lose_context`; fallback
path is 2,400 indexed draws; Chromium system libraries are external to the repo.

## D-0135: Per-key cubic-bezier handles and cubic Bezier / Catmull-Rom spline tracks (v0.71.0)

Add `HandleKey`/`HandleTrack` and `handle_track`: each key stores outgoing and incoming bezier handles; each segment solves x(s)=u by 40-step bisection and returns the y value, so per-key handles give a deterministic cubic-bezier easing without new easing enum values. Add scalar and vec3 `BezierTrack`/`BezierPathTrack` with 4 control points per segment stored on the track, and scalar and vec3 `CatmullRomTrack`/`CatmullRomPathTrack` using the uniform Catmull-Rom basis with duplicated end points. `scene_ext` composes all track kinds and `sample_scene` returns them alongside the v0.70 fields. Existing six easings and `scalar_track`/`vec3_track`/`list_track` are unchanged. Limits: handles are scalar only; Bezier segments are not forced continuous; Catmull-Rom is uniform and loop mode does not wrap points.

## D-0136: Fixed-step clock, delayed sequences/groups, named events and reverse/speed playback (v0.71.0)

Add `FixedClock` with `fixed_clock_new(step)` (1/60 s by default), `fixed_clock_advance` returning whole steps in `.steps`/`.total_steps` and keeping the remainder in `.accumulator` with a 1e-7 tolerance, plus `fixed_clock_steps`, `fixed_clock_seek` and `fixed_clock_time_at`. Add `part`, `sequence`, `group`, `sample_sequence`, `sample_group`, `sequence_duration`, `group_duration` with per-part delay and duration and clamped local times, and direction-aware `sample_sequence_dir`/`sample_group_dir`. Add `event`, `events_at`, `events_between` (strictly crossed events, input order forward and reverse order backward, 1e-7 tolerance) and `event_strength` (linear decay envelope). Add `scene_player`, speed/reverse/loop setters, `player_time` and `sample_player`, plus `playback_time`. Limits: no crossfades, no max steps per frame, reverse event order follows list order, and event state is outside the module.

## D-0137: Batched scalar track sampling and timeline benchmark (v0.71.0)

Add `batch_times(base, offsets, out)` and `sample_track_batch(track, times, out)` (plus `_new`) to read track metadata once and append N scalar samples in one pass, matching `sample_track` exactly. `benchmarks/timeline.vel` and `scripts/bench_timeline.mjs` measure per-object versus batched sampling over 12,000 phase-shifted instances x 40 repetitions = 480,000 samples with matching checksums. Measured on one VM: native median 60 ms vs 33 ms (1.82x), Wasm 141 ms vs 77 ms (1.83x). The benchmark measures sampling only; GPU upload and drawing are outside it, and numbers vary between runs.

## D-0138: v0.71 anim demo, 10,000-cube count option, fixed-step switch and mobile-safe HUD (v0.71.0)

Rebuild `demos/anim.vel` on the new timeline API: all six easings, vec3 light, list palette, handle track, closed 4-segment cubic Bezier camera path, Catmull-Rom beacon path, two-part sequence with 0.8 s delay, burst/sweep/pulse events with shader flash, batched per-instance wave values, Fixed step button (`an-step`), Count button (`an-count`) between 2,400 and 10,000 cubes, and Play/Pause/Loop/Speed/Reset/scrub kept. Move the animation HUD below the canvas with CSS so it cannot cover the scene at 390 px. The harness checks the new controls, event readout, count switch, real rAF cadence at both counts, and identical pixels for 80x30 ms vs 48x50 ms fixed-step frames at 2.4 s (0 differing pixels of 168,510); self-test still fails on wrong values. SwiftShader measured 2,400 cubes at 40.2 ms/24.9 fps and 10,000 at 115.3 ms/8.7 fps; 10,000 stays selectable. Limits: software rendering only, fallback draw loop slow and untested in the browser, fixed-step test uses synthetic frame timestamps, and anim context loss is not fired.

## D-0139: File-based clip format and `std::clip` parser/writer (v0.72.0)

Add `stdlib/clip.vel` with a line-based text format (`velanim 1`, `name`, `duration`, scalar/vec3/list/handle/bezier/bezier_path/catmull/catmull_path tracks and `event` lines). `clip::parse_clip(text) -> Result<Clip, String>` reads it with line-numbered errors for bad header, easing, loop mode, key order, missing duration, wrong Bezier control count, wrong Catmull point count and bad event lines; `clip::write_clip(clip) -> String` writes it back; `clip::parse_error(text)` returns the message or an empty string; `clip::empty_clip()` is the empty value. The clip stores the existing `tl::Scene`, ordered track names and events, so existing sampling and timeline code apply unchanged. Limits: track names are labels only, comments are line comments starting with `#`, numbers are plain decimal floats, and the parser is strict about key order.

## D-0140: Scene crossfades and stateful event latches in `std::timeline` (v0.72.0)

Add `blend_float`, `blend_vec3`, `blend_samples` and `blend_scene(a, b, t, weight)`; weight clamps to [0, 1], 0 returns scene a, 1 returns scene b, and intermediate weights mix scalar, vector, list, handle and spline tracks up to the shorter list length. Add `EventLatch {name, on, fired_at, fires}` with `latch(name)`, `latch_is_on`, `latch_reset`, `latch_set`, `latch_update_event(l, events, from, to)` and `latch_update_loop(l, events, from, to, looping, duration)`. A latch fires once, records the event time and stays on across later frames; equal or backward time does not fire it; the loop helper scans the seam when time wraps. Limits: one event name per latch, forward-only event detection, and the caller owns the latch state.

## D-0141: Packed per-instance transforms and one upload per frame (v0.72.0)

Both animation demos now pack 10 floats per instance in Velith (center xyz, Y and X rotation cos/sin, size, glow, tint and seed) into a fresh list each frame and send the whole buffer with one `web::gl_upload_floats` call. The vertex shader reads `a_center`, `a_rot` (vec4) and `a_shape`/`a_meta` (vec3) with divisor 1 on the instanced path, and the fallback path loops the same packed list through uniforms. The old per-instance wave attribute and per-object uniform upload path are gone. The motion page adds an upload bench inside the browser: 24 passes of 4 uniform calls per object (10,000 objects) versus 24 passes of one packed upload to a separate buffer, timed with `std::time::now_ms`. On SwiftShader software rendering the fragment/raster work is the wall for the full frame; the bench isolates host CPU command cost and is reported as measured, not as a GPU speedup. Limits: packing 100,000 floats on the CPU every frame costs real CPU time and the browser converts the Velith list to a Float32Array before upload; the packed layout is fixed and shared by both demos.

## D-0142: Motion demo page and harness coverage (v0.72.0)

Add `demos/motion.vel` -> `docs/motion.html`: 10,000 octahedron crystal shards on a spiral base, two fetched clips (`docs/clips/motion_a.velanim` nova, `motion_b.velanim` ember), `tl::blend_scene` weight slider, Bezier camera path, Catmull-Rom glow beacon, stateful `ignite` latch at 2.0 s driving shard glow and a warm shader grade, play/pause/scrub/loop/speed/reset controls, honest frame/CPU readout, upload bench, direct canvas draw with in-shader colour grade (tone map, gamma lift, latch warmth), WebGL 2/ANGLE instancing with fallback uniform loop, Primer rail/tokens and 390 px layout with the HUD below the canvas. Extend `tools/webgl-check.mjs` to run motion.html in the page loop, assert its readouts, pause identity, scrub, same-time latch and blend pixel changes, upload bench, full-page screenshots at 1440 and 390 px for both anim and motion, anim blend checks, clip-loaded status waits, and keep the deliberate-wrong FAIL self-test; page count becomes 8. Limits: browser evidence is SwiftShader software rendering on one VM, hardware GPU speed is unmeasured, and frame cadence varies between runs on the shared VM.

## D-0153: Motion cost cut, not resolution or floor (v0.75.1)

Date: 2026-12-24. Status: accepted. Spec in `docs/spec/44-running-fixed-point-and-tide.md` section 44.9 and `docs/spec/42-clips-and-motion.md` section 42.15.

- **Cut fragment fill and per-frame CPU, keep D-0150.** The canvas still uses full CSS pixels times DPR and the 60% draw floor stays (motion 6,000, tide 1,081). Motion shards now use a 0.60 point-size scale (was 1.05) with a 24 px cap and a 0.60 base-size factor (was 0.72), a 6-float vertex (center xyz, size, glow, tint; stride 24 instead of 10 floats/40 bytes), a preallocated list reused each frame, and 11 static bases precomputed once (x/z, wave sine/cosine and amplitude, base size, tint sine/cosine, glow squared, base angle sine/cosine). Packing now reuses three global cos/sin pairs per frame (6 trig calls total) instead of 5 trig calls per shard (50,000 calls), and the unused X-rotation cos/sin/tween and per-shard shape rotation are gone; the spiral rotates rigidly. The vertex shader folds in colour, beacon, shade, latch warmth and glow; the fragment shader is a single diamond fade with no discard, no texture and no extra pass.
- **Honest CPU readout.** The HUD `CPU` field now shows real pack plus upload time (a missing assignment left it at 0.0 ms in v0.75.0). Measured 1 to 2 ms for 10,000 shards at both widths, down from about 7.8 ms for 10,000 in the v0.75.0 8/10-float probe.
- **Adaptive warmup grace.** The budget still starts at all 10,000 shards and cuts in 20% steps above 18.5 ms down to the 60% floor, but it ignores the first 120 frames of warmup and needs 24 sustained slow frames before a cut. Startup jank no longer leaves the scene pinned below its real budget.
- **Result.** In the final harness run motion.html holds 16.67 ms / 60.0 fps rAF drawing 10,000 / 10,000 at 615x380 at 1440 px and 16.67 ms / 60.0 fps drawing 10,000 / 10,000 at 326x300 at 390 px; neither width needs the floor. Tide is unchanged at 60 fps with full sharpness (1,441 / 1,801 at 1440 px, 1,801 / 1,801 at 390 px).

## D-0154: test_budget polls for the real GC pass (v0.75.1)

Date: 2026-12-24. Status: accepted. Spec in `docs/spec/34-server-log-budget.md`.

- **Cause of the flake.** `/healthz` `chat_log_last_gc` stores only the latest GC pass. A later rotation or 30 s tick can run a "within budget" pass with files 0 / bytes 0 right after the pass that removed rotations 1 and 2, so the old test's fixed `delay(160)` then healthz read raced and failed.
- **Fix without loosening.** `scripts/test_budget.mjs` polls healthz while messages fill and prune (15 ms interval, 15 s bounded timeout) and captures the real response where `chat_log_last_gc` has files 2, bytes `s1 + s2`, a real time and a stop reason. The existing assertion still requires exactly 2 files and `s1 + s2` bytes. Other fresh healthz fields (budget, total bytes, rotations) still come from a current response. Check count stays 88.

## D-0150: Sharpness floor and two-part framerate guard (v0.75.0)

Date: 2026-12-24. Status: accepted. Spec in `docs/spec/44-running-fixed-point-and-tide.md` section 44.7.

- **Rule for later turns: never buy frame time by shrinking the canvas.** The runtime `web_gl_resize` always sizes the backing store to CSS pixels times device pixel ratio. There is no `data-max-pixels` cap and no silent downscale.
- **Two-part guard in `tools/webgl-check.mjs`.** `fpsGuard` requires (1) sharpness: backing width/height at least 0.9x the CSS size and at least 1x the reported device pixel ratio; (2) draw budget: the adaptive count stays at or above 60% of scene capacity (6,000 of 10,000 for motion, 1,081 of 1,801 for tide); and (3) framerate: real rAF average at least 50 fps and at most 20 ms at 1440 and 390 px. A page that meets 60 fps by shrinking pixels or dropping instances fails, and the harness prints the failing reason with backing, CSS, DPR, ratio, drawn and capacity numbers.
- **HUD honesty.** Both pages show backing-store resolution and DPR (`615x380 px @ 1x`, `326x300 px @ 1x`) next to the drawn count and frame time. The page assertions in `assertMotionPage` and `assertTidePage` also enforce the sharpness floor and 60% draw floor.

## D-0151: Point-sprite rendering wins full-res frame time by less fill (v0.75.0)

Date: 2026-12-24. Status: accepted. Spec in `docs/spec/44-running-fixed-point-and-tide.md` section 44.7.

- **Measured cost.** After removing the pixel cap, the old quad path could not hold 50 fps at full resolution (615x380 at 1440 px, 326x300 at 390 px) with enough instances: at the old adaptive floor it was below 50 fps or needed a tiny backing store. Pack and upload cost stayed small (HUD CPU 0 to 4 ms); fill/rasterization of large overlapping quads dominated.
- **Design change: draw less fill, not fewer pixels.** Both demos switch from instanced 4-vertex/6-index billboards to one additive point sprite per object: one `gl.POINTS` draw, one 10-float vertex record, procedural diamond glow in the fragment shader with no texture, no divide in the hot path, no depth test, no sort (additive blending is order-independent), and `gl_PointSize` computed from view depth. `web::gl_draw_points` and `web::gl_blend_additive` were added to the web runtime and host declarations; the runtime is in `demos/velith.js` and `docs/velith.js`.
- **Result.** Tide holds 16.67 ms / 60 fps rAF at 1440 px drawing all 1,801 / 1,801 at 615x380 and at 390 px drawing 1,801 / 1,801 at 326x300. Motion holds 16.67 to 16.81 ms / 59.5 to 60 fps at 1440 px drawing 8,000 to 10,000 / 10,000 at 615x380 and at 390 px drawing 10,000 / 10,000 at 326x300. If a sharp full-res scene cannot hold 50 fps at the 60% floor, the guard fails and the page does not silently downscale.

## D-0152: v0.75 wiring (v0.75.0)

Date: 2026-12-24. Status: accepted.

- Spec chapter 44 section 44.7 and chapter 42 section 42.14 plus mirrors; DECISIONS D-0150 to D-0152; README/PROGRESS/TASKS/CHANGELOG; built data 33 entries at 0.75.0; version 0.75.0; `compiler/tests/v075.test.ts`; harness version 0.75.0; full npm test and full-page screenshots.

## D-0147: Running fixed-point core and wrappers (v0.74.0)

Date: 2026-12-24. Status: accepted. Spec in `docs/spec/44-running-fixed-point-and-tide.md`.

- **Proof gap first.** Add two real integer functions to `stdlib/animproof.vel`, `fixed_scalar_num` and `fixed_weight`, and prove five bounds about them with the existing kernel and no new rules. Wrap them in `std::timeline` as `fixed_scalar_sample` and `fixed_blend_weight`.
- **Used by running demos, not a parallel model.** `motion.vel` uses the wrappers for its visible camera lift; `tide.vel` uses them for the visible camera radius 16..21 and lift. The page and spec state plainly that the Nat integer bounds are proven while Float conversion/division rounding, negative inputs and overflow are only tested.
- **Counts.** 28 theorems / 203 steps in animproof; 49 / 394 combined; 31 / 214 capture; 309 claims in animproof explain.

## D-0148: Motion phone framerate fix, adaptive budget and honest readout (v0.74.0)

Date: 2026-12-24. Status: accepted. Spec in `docs/spec/44-running-fixed-point-and-tide.md`.

- **Measured cost, then fix the real cost.** Packing and upload are about 0.6 ms; draw/rasterization dominates. Replace 24-index octahedra with 4-vertex/6-index billboard diamonds, pass camera basis `u_right`/`u_up` from Velith, simplify the fragment shader, fix portrait FOV, cap the canvas backing store with `data-max-pixels` (40,000 for motion, 38,000 for tide) in `web_gl_resize`, and adapt the drawn count 2,400 -> floor 800 in 20% steps when frame time stays above 19.0 ms.
- **Keep the visual idea and be honest.** The field layout and upload bench stay 10,000 shards/objects; the HUD shows the exact drawn count (`drawn / 10000 inst`). SwiftShader per-instance and fill cost at 10,000 full-size shards is stated as the limit, not hidden.
- **Honest frame readout and regression guard.** Smoothing changes from 0.88/0.12 to 0.72/0.28 so the HUD no longer underreports during warm-up. `fpsGuard` in `tools/webgl-check.mjs` requires a real rAF average of at least 50 fps and at most 20 ms at 1440 and 390 px for motion and tide.

## D-0149: Ember tide demo, generated proof block and release wiring (v0.74.0)

Date: 2026-12-24. Status: accepted. Spec in `docs/spec/44-running-fixed-point-and-tide.md`.

- **One new shareable phone demo.** `demos/tide.vel` compiled entirely in Velith: up to 1,801 billboard lanterns, spring cascade, curved camera orbit, latch ignite once at 2.4 s, dusk/dawn crossfade, adaptive budget and 38,000-pixel cap. `docs/tide.html` carries its generated "What is proven here" block, its own real `velith prove stdlib/animproof.vel demos/tide.vel` terminal capture and an honest frame readout.
- **Wiring.** Spec chapter 44 plus sections 38.12, 42.13 and 43.8 and mirrors; proofs page capture regenerated; DECISIONS D-0147 to D-0149; README/PROGRESS/TASKS/CHANGELOG; built data 33 entries; version 0.74.0; harness pages 10 and `fpsGuard`; `compiler/tests/v074.test.ts` 4 tests; full npm test and screenshots.

## D-0143: Animation proof models in `stdlib/animproof.vel` (v0.73.0)

Add nine Nat-model animation spec functions and 23 kernel-checked theorems (169 steps) in a new `stdlib/animproof.vel` checked next to the unchanged maths library: clock monotonic and whole-step fixed-duration cap, scaled scalar key bounds for non-overshooting weights, spring endpoint landing on the key value, blend weight 0..scale, latch fire-once/stays-on, and sample-count split order/grouping plus five concrete fractional splits. The file carries five local arithmetic helper lemmas so `velith explain` works on it alone. Prove promises over concrete and range-checked integer models, not over compiled Float animation; the bridge in `compiler/tests/v073.test.ts` tests real timeline code on 300 random samples on C and Wasm as testing, not proof. Add a self-contained one-command example `examples/animproof.vel` (3 theorems, 11 steps).

## D-0144: Small Nat helpers in the proof kernel (v0.73.0)

Add `min`, `sub` and `div` to the kernel reduction table and type checker plus zero/same simplifications for `add` and `mul` so the animation promises can be stated and reduced. No new proof rules, no tactics, no automation. `stdlib/proof.vel` grows from 2220 to 2347 formatted lines; the larger trusted base is documented plainly in chapter 38 and on `proofs.html`.

## D-0145: Demo proof blocks generated from checker data (v0.73.0)

Add `scripts/build_proof_data.mjs`: it runs real `velith prove --json` over the four proof files and a real animation prove run, then writes `docs/proof-data.js` with theorem records, step counts, totals, promise-to-theorem status and terminal capture lines. The build fails if a named theorem is missing from checker output. `docs/proof-render.js` renders the `data-proof-block` mount on `docs/motion.html` and `docs/anim.html`: each promise is marked proven only from checker data, its scope is stated plainly, only-tested items are listed with their test sources and the real terminal capture is collapsible. `docs/proofs.html` carries the full terminal capture and promise table.

## D-0146: Proof docs, tests and release wiring (v0.73.0)

Add spec chapter 43 + mirror, a v0.73 section in chapter 38, proofs page animation section and capture, README/PROGRESS/TASKS/CHANGELOG entries, built data at 0.73.0 and 32 entries. `npm run prove` and `npm run explain` cover all four proof files; `compiler/tests/v073.test.ts` adds 5 tests (proofs and counts, generated data, false claim rejected with P004, C/Wasm runtime bridge over models and real timeline code, docs/spec/package wiring). Keep the EXISTING 18 maths theorems green (16 mathproof + 2 mathx, 180 steps); combined proof run checks 44 theorems, 360 steps.

## D-0155: Animation studio is a real Velith workbench with real controls (v0.76.0)

`demos/studio.vel` is the whole page: fixed-step 1/60 s clock over an 8 s loop, per-shard `tl::spring` cascade, cubic Bezier camera path bent by two key sliders, colour knob through `tl::fixed_blend_weight(raw, 1000)` and `tl::fixed_scalar_sample(0, 10, w, 1000)` for palette and camera lift, glow knob for size and light, shard count 1,440 to 2,400, and a one-shot `tl::latch_update_loop` spark at 1.8 s. The pack stays at 6 floats per shard (stride 24) from 11 static bases with six global trig calls per frame, one packed upload and one `gl.POINTS` draw. Full CSS resolution stays; the adaptive budget starts at the requested count, ignores 120 warmup frames, needs 24 sustained slow frames above 18.5 ms before a 20% cut and floors at 1,440 of 2,400 (60%). Every control has a pixel or label check in `tools/webgl-check.mjs`; the page does not claim hardware GPU speed or any proof for Float rounding, camera shape or pixels.

## D-0156: Proof data is generated, studio-scoped and staleness-checked (v0.76.0)

`docs/proof-data.js` gains a `studioCapture` from `node compiler/src/cli.ts prove stdlib/animproof.vel demos/studio.vel` (28 theorems, 203 steps) and applies the studio to the promises its code really runs: clock monotonic, fixed-duration cap, fixed sampler bounds, spring end, blend weight, latch once and sample split. It does not claim `scalar_bounds` because the studio uses no Float scalar key track. The page shows a live proof-state line for the frame and a truthful not-covered line. Per-run millisecond timings are stripped from captures so the generated file is reproducible; `scripts/build_proof_data.mjs` exports `buildProofData` and `proofDataJs`, and `scripts/check_site.mjs` regenerates the bytes and fails when `docs/proof-data.js` is stale instead of trusting hand edits.

## D-0157: v0.76 wiring and sharing (v0.76.0)

The studio is wired into the rail (index, built, motion, tide), the index feature list, built data (34 entries at 0.76.0), README/PROGRESS/TASKS/CHANGELOG, spec chapter 44 section 44.10 and chapter 42 section 42.16 plus mirrors, DECISIONS D-0155 to D-0157, `compiler/tests/v076.test.ts` and docs counts. Sharing uses "Copy Velith source" (real `demos/studio.vel`, clipboard with textarea fallback) and "Open in playground" (`playground.html?source=<base64url>&run=1`), and full-page screenshots `docs/assets/studio-1440.png` and `docs/assets/studio-390.png` are written by the browser harness. No looping video clip is added because no headless video recorder was already available; macOS and a real phone stay BLOCKED.

## D-0158: Three Velith scenes and real WebM recording in the studio (v0.77.0)

`docs/studio.html` offers sunset crystal (`demos/studio.vel`), cold night rain (`demos/studio_rain.vel`) and warm ember ring (`demos/studio_ember.vel`), each compiled separately to Wasm from real Velith source and selected without a page reload. Scene switching calls `program.dispose()` on the old program first (stopping animations, removing DOM listeners, clearing timers and recorders) and is blocked while a recording is active. Recording is a fixed-step Velith loop: 240 frames at clock times 0, 1/30, ... 239/30 s, gated by real elapsed time so the cap is 30 fps, with each captured frame advancing the 1/60 s clock by exactly two steps. The host (`docs/velith.js`, same as `demos/velith.js`) owns only browser mechanics: `captureStream(0)`, `requestFrame()`, `MediaRecorder`, chunk bytes, state and download. A one-rAF flush before `stop()` keeps the final frame so the encoded clip has 240 frames. `loop_fade` fades in over 0..0.45 s and out ending at 7.95 s so first and last frames match. No audio; MediaRecorder timestamps are real time, so a stalled tab can make the file longer than 8 s; no MP4/GIF or server encoding. Unsupported capture or WebM recording reports a clear error and produces no file.

## D-0159: Browser harness proves the recording, scenes and clean seam (v0.77.0)

`tools/webgl-check.mjs` clicks the real Record button in headless Chromium, saves the real download and validates it with ffprobe/ffmpeg: EBML magic `1a45dfa3`, VP9/VP8 video, full canvas backing resolution (615x380 @ 1440 px), 240 decoded frames, ~8 s length, non-blank mid frame, frame-to-frame change, clean first/late seam and at most about 3 MB. Chromium MediaRecorder WebM files omit the Duration element, so duration is computed from packet PTS plus packet duration (7.98 s), not from a metadata field that reads 0. One real clip, `docs/assets/studio-sunset-loop.webm` (1,062,140 bytes), is committed because it is under 3 MB; rain and ember clips are validated but not committed. The harness also covers all three scenes at 1440 and 390 px, pairwise pixel differences, no reload, 390 px fit for the new controls, the unsupported-browser error path, and writes six full-page screenshots `docs/assets/studio-{sunset,rain,ember}-{1440,390}.png`. Software SwiftShader numbers are not hardware GPU speed.

## D-0160: v0.77 wiring, docs counts and crashed-turn fixes (v0.77.0)

Built data stays 34 entries at 0.77.0 and the studio entry lists all three Velith sources and wasm artifacts. README, CHANGELOG, PROGRESS, TASKS, spec 44.11 + 42.17 plus mirrors, DECISIONS D-0158 to D-0160, `compiler/tests/v077.test.ts`, docs counts (dkim 143, node tests 436), version 0.77.0 and `scripts/check_site.mjs` rules cover the scene selector, record controls, wasm/source copies, committed clip and screenshots, honest recorder text and 390 px layout. `dkim_blank_b` no longer rejects a valid `b=` starting with `h`; `scripts/test_dkim.mjs` adds blanking and Node-signed RSA regressions (143 checks). `scripts/test_hardening.mjs` sends `connection: "close"` in both fetch helpers so keep-alive reuse cannot fail with `SocketError: other side closed` (72 checks, run twice). TASKS marks the v0.76.0 release line `[x]`. Hardware GPU speed, macOS and a real phone remain BLOCKED/unclaimed.

## D-0161: Commit all three scene WebM loops and fix the ember seam (v0.78.0)

The share pack commits the rain and ember WebM clips next to sunset: `docs/assets/studio-rain-loop.webm` 1,831,181 bytes, `docs/assets/studio-ember-loop.webm` 791,188 bytes, `docs/assets/studio-sunset-loop.webm` 1,062,140 bytes; all VP9, 615x380, 240 frames, 8.00 s by packet times and under 3 MB. The harness already produced rain and ember clips but preserved only the first committed file; now each missing scene clip is committed once when a validated recording is under 3 MB. The ember scene's large bright ring left visible pixels at 7.9 s with the old 7.95 s fade end (26% first/late diff), so the ember `loop_fade` now finishes at 7.25 s and rebuilds `docs/demos/studio_ember.wasm`; its committed clip seam is 0.00% on the committed run. The rain scene's `loop_fade` also finishes at 7.25 s and its Wasm stays 112,812 bytes; the committed rain clip was recorded before that fade change and measures 4.30% seam, while a fresh harness run with the 7.25 s rain fade measures 0.00%. The committed sunset clip stays 1,062,140 bytes with a 0.12% seam. The docs state those measured values rather than claiming every seam is zero.

## D-0162: Real in-page GIF export with a 256-colour fixed cube and centisecond timing (v0.78.0)

During the 8 s recording the host runtime keeps 100 frames from the recorded WebM frame sequence at 320 px wide and full aspect height (320x198 at 1x). `docs/studio.html` owns the GIF writer: GIF89a header, 256-entry global palette from a 6x6x6 RGB cube with levels [0,24,60,110,170,255] (216 colours used), one image descriptor per frame, Graphic Control Extension with disposal 1 and delay 8 cs, a NETSCAPE2.0 loop extension, and LZW minimum code size 8 with clear/EOI codes and 12-bit maximum codes. Delays are centiseconds, so 8 cs gives exactly 12.5 fps in players and 100 frames give 8.00 s. The GIF is encoded from recorded frames after the WebM finishes; no server, no audio, no adaptive per-frame palette. The harness downloads the real `.gif`, reads its header, parses all blocks, decodes 100 frames with ffprobe/ffmpeg and checks a non-blank mid frame; tests do not claim a GIF without those bytes.

## D-0163: Generated studio gallery data and failing clip checks (v0.78.0)

`docs/studio-gallery-data.js` follows the same generated-data pattern as `docs/built-data.js`: `scripts/studio_gallery_data.mjs` parses the committed files in pure Node (EBML/WebM packet times for frames and duration, GIF block walk for frames/delays/palette/loop, stat sizes for stills, source and Wasm), and `scripts/build_studio_gallery.mjs` writes the data. `docs/studio-gallery.html` renders cards with still, source, Wasm size, clip sizes, frames, durations, download buttons with byte sizes before the click, and what each clip proves; `docs/studio.html` renders share pack cards from the same data. `scripts/check_studio_pack.mjs` fails on missing clips, wrong duration or frame count, bad headers, stale gallery data or any gallery value that disagrees with disk (86 checks); `scripts/check_site.mjs` imports the same check and also verifies links from studio, index and built pages. `compiler/tests/v078.test.ts` asserts the exact committed numbers and runs the pack check. Hardware GPU speed, macOS, a real phone, audio, MP4 and server-side encoding remain unclaimed.

## D-0164: Immersive front page is static, self-hosted and independent of Primer (site v0.78.1)

The v0.78.1 documentation-site release replaces `docs/index.html` with the "Beyond the Syntax" front page (spec 45) while keeping the Primer inner pages from v0.68.1 and all v0.78.0 studio share-pack pages. It stays a static GitHub Pages site with no build step: `home.css` and plain ES modules carry the page, self-hosted Three.js 0.170.0 and Lenis 1.1.18 are vendored with their licences, and Space Grotesk, Inter and JetBrains Mono replace the old font files. The home page loads no Primer CSS so its black-chrome look cannot drift with Primer overrides; inner pages load Primer and the new "VELITH FRONTAGE" CHROME layer in `docs/style.css`. The hero uses a still WebP on phones, coarse pointers and reduced motion, and the real compiler (`playground-compiler.js` through `VelithPlayground.compileProject` and `Velith.instantiate`) powers the playground; the eleven Lab demos stay reachable in the annex and through their old `index.html#<name>` links, and the footer links every existing page including the studio gallery. The compiler stays v0.78.0.

## D-0165: Hot pink accent, staged black scenes and one shared grid (site v0.78.2)

Date: 2026-12-24. Status: accepted. Spec in `docs/spec/45-immersive.md`.

- **One accent: Hot Pink `#FF5C9A`.** The references suggest lavender, olive or
  hot pink. On the black-chrome site, hot pink gives the strongest signal with
  the least ink and ties to the black-stage reference. It runs once per screen:
  the hero period, the section number, each staged "The detail" label and the
  inner-page kicker rule. Everything else stays Void Black, Graphite, Steel,
  Titanium and Ice White.
- **Showcase and Lab are stages, not cards.** Real studio scenes play from the
  committed WebM loops, with mid-frame WebP posters extracted from those same
  files (the first frame is black by design, so frame 4 s is used). Captions
  say what each scene is; craft cases use only real numbers (240 frames,
  615 x 380 px, 1,062,140 / 1,831,181 / 791,188 bytes, real source lines and
  Wasm byte sizes). Clips load only while on screen, and reduced motion keeps
  the poster.
- **One grid contract.** Home and shared inner tool pages use the same
  20-64 px side gutter, 16-32 px column gap, 1480 px maximum and 8 px baseline.
  Home sections carry faint 12-column guides. Primer stays the control layer
  on inner pages; no page loses its route or theme control.
- **Hero cost first, measurement on the same browser.** v0.78.1 measured
  19-21 fps at 1440 px at pixel ratio 0.55 in the streamed preview browser.
  v0.78.2 caps pixel ratio at 1, steps to a 0.42 floor on a 12-frame 23.5 ms
  budget, keeps one directional light, drops antialias and ACES tone mapping
  (there were no post-processing passes), cuts torus/plinth/dust geometry,
  uses an unlit floor and one gradient layer, removes the ghost-button blur
  and pauses off screen. Measured 48-60 fps at pixel ratio 0.5625 in the same
  browser. A hardware-GPU measure at pixel ratio 1 remains unclaimed.
- **Phone poster is composed, not cropped.** `hero-sculpture-390.webp`
  (780 x 1688, 8,056 bytes) is a real render of the same scene from a tall
  camera, selected through `<picture>` at 820 px and below.

## D-0166: Re-record the rain clip and enforce a 2% seam limit (v0.79.0)

The committed rain clip was recorded before the rain scene's `loop_fade` moved from 7.95 s to 7.25 s, so it measured 4.30% seam while fresh recordings measured 0.00%. The clip was deleted and re-recorded by the harness with the current `demos/studio_rain.vel` source: `docs/assets/studio-rain-loop.webm` is 1,663,491 bytes, VP9, 615x380, 239 frames, 7.94 s by packet times, seam 0.00%. The scene recording path can produce 238-240 frames depending on real-time MediaRecorder timing, so the gallery accepts 238-242 frames and about 8 s, and tests assert the exact committed numbers. `scripts/studio_gallery_data.mjs` exports `SEAM_LIMIT = 0.02`; `measureWebmSeam` compares the first frame with the frame at 7.9 s (or the last frame when the clip ends earlier) using ffmpeg. `scripts/check_studio_pack.mjs` fails when a measured seam is above 2%, which the old 4.30% rain clip would fail. `tools/webgl-check.mjs` now fails at 2% instead of 15%. Seam is a sampled loop-closure check, not every frame pair.

## D-0167: Per-frame adaptive GIF palettes with global fallback and smaller-file choice (v0.79.0)

`docs/studio.html` builds a per-frame palette by median cut over 4-bit RGB bins (up to 256 colours) for every captured frame and writes 100 local colour tables (`0x87`, 256 entries) in the GIF89a stream. The fixed 256-entry global palette from the 6x6x6 RGB cube stays in the file header as the fallback. `encodeGifBoth` encodes the same frames twice; the page compares real byte lengths, downloads the smaller file and shows both sizes and the chosen mode. The harness downloads the real GIF, parses its palette mode, and cross-checks `window.__studioLastGif` (`adaptiveMagic === "GIF89a"`, `adaptiveLocalPalettes === 100`, `chosenMode` matches the smaller-size rule, `adaptiveError <= fixedError`). Measured fixed vs adaptive bytes: sunset 949,059 vs 1,649,872; rain 1,902,440 vs 3,042,936; ember 691,538 vs 1,193,096; orbit 572,586 vs 934,055. Adaptive has lower colour error but is larger on all four scenes because it keeps up to 256 per-frame colours plus local tables instead of one coarse 216-colour cube; the smaller global fallback is kept per scene. The rain GIF was updated from 2,093,257 to 1,902,440 bytes because the re-recorded clip plus fixed global fallback yields a smaller file; harness commit logic keeps the smaller file per scene and never replaces a committed GIF with a larger one.

## D-0168: Read-only source panel that fetches the committed scene file (v0.79.0)

`docs/studio.html` has a source panel (`#st-source-panel`, `#st-source-code`) that fetches the selected scene's committed `.vel` path at runtime with `loadSource()` / `fetch(path)`, highlights each line with `Velith.highlightVelith` and renders line numbers in `.st-src-num` inside a read-only `<pre>` with no editable input. Cache tokens prevent stale responses when scenes switch quickly; the panel updates on scene change and provides Copy (copies the fetched text) and Edit in the playground (`playground.html?source=<base64url>&run=1` with the full source, runnable). No `.vel` source is pasted into the page. `scripts/studio_gallery_data.mjs` fails when `docs/studio.html` lacks the panel markup/fetch/highlight wiring, contains `fn loop_fade(`, maps a scene to the wrong source path, or when a served `docs/demos/*.vel` copy differs from its root `demos/*.vel` file. The browser harness compares the rendered `.st-src-text` lines with the real file for sunset, rain, ember and orbit (820/803/808/807 lines) and checks read-only tag, line numbers, highlighting, Copy and playground URL. Blank lines use CSS `:empty::before` so the text content stays byte-for-byte equal to the file.

## D-0178: Custom inner pages join the shared grid and studio hints read the live canvas (2026-12-25 site patch)

The v0.78.2 shared grid covered home and the 37 shared inner tool pages, but five custom inner layouts still used their own padding: `start` (43.2 px, 1280 px shell), `learn` (43.2 px, 1280 px, 1400 px shell), `built` (60 px, 1280 px), `sheets` (18 px, no maximum) and `design-system` (40 px, 1280 px). A `docs/style.css` layer with `body`-scoped selectors overrides the page-local `<style>` blocks: `start`, `learn`, `built`, `design-system` share the 20–64 px side gutter and 1480 px maximum, `start`/`learn`/`sheets` keep their fixed-height internally scrolling app panels (`start`/`learn` use 24 px top and 16 px bottom on desktop, 16/12 px on phones; `sheets` keeps its toolbar row and takes the gutter), and the studio page keeps its 1360 px workbench shell with the same gutter because its 615x380 clip and merged layout depend on it. The long Hot Pink `Label` on `design-system.html` is allowed to wrap inside `.ds-main`, which removes the 16 px horizontal overflow at 390 px. The stale studio hint examples (`615x380` at 1440 and `326x300` at 390) were replaced by `#st-hint-size`, measured from `#studio-canvas` with `getBoundingClientRect` and backing ratio on load, resize and `ResizeObserver`; on the live site it reads 610x380 px @ 1x at 1440 px and 288x300 px at 390 px in the preview browser (298x300 without the 10 px scrollbar). The fresh 2026-12-25 live hero runs (1440 px: 51–60 fps at pixel ratio 0.5625; first run 60, 60, 60, 51, 55, 60, 55, 55, post-patch run 60, 60, 60, 60, 60, 60, 60, 55; 1024 px: 55–60 fps at pixel ratio 0.75–0.5625, one eight-sample run 60 on all eight at 0.5625 and a short post-patch run 55 on three samples at 0.75) replace the earlier 48–60 fps note in spec 45 + mirror. Spec pages under `/spec/` are raw markdown with no stylesheet, so the grid does not apply to them; all checked pages return 200.

## D-0169: Fourth real scene slow orbit and release wiring (v0.79.0)

`demos/studio_orbit.vel` (807 lines, 30,827 bytes) is a fourth independent Velith scene compiled to `docs/demos/studio_orbit.wasm` (112,441 bytes) with its source copy `docs/demos/studio_orbit.vel`. It reuses the fixed-step clock, spring cascade, fixed-point blend weight, latch and recorder helpers but has its own cyan cluster geometry, shader palette and camera orbit `orbit_ang = tc * 0.785398 + blend_f * 1.10` (one full turn over the 8 s loop) around a lit cluster, so depth and parallax show in motion while a still frame hides them. The harness records orbit like the other scenes and commits `docs/assets/studio-orbit-loop.webm` (814,360 bytes, VP9, 615x380, 238 frames, 7.94 s, seam 0.00%), `docs/assets/studio-orbit-loop.gif` (572,586 bytes, GIF89a, 320x198, 100 frames, 8 cs / 12.5 fps, 8.00 s, global fallback) and 1440/390 stills. Built data has 34 entries at 0.79.0 with `studio_orbit.wasm` and the orbit source; the gallery has four scenes; spec 44.13 + 42.19 plus mirrors, README, CHANGELOG, PROGRESS, TASKS, `compiler/tests/v079.test.ts` (5 tests, 446 total) and check_site rules cover orbit wasm/source/clips/option/rail anchor, adaptive GIF, source panel, 4-scene checks and version 0.79.0. Hardware GPU speed, macOS, a real phone, audio, MP4 and server-side encoding remain unclaimed.

## D-0179: Custom low-res glass refraction, caustic shader and in-scene haze close ref-01 and ref-05 (2026-12-25)

Ref-01 (glass and caustics) and ref-05 (coloured haze behind and through the hero) were the two partial references on the live site. Three's built-in `MeshPhysicalMaterial` transmission pass measured 16 fps at pixel ratio 0.4219 in the shared software renderer (it renders a full-resolution MSAA 4 target and the vendored r170 build has no `transmissionResolutionScale`), and additive sprites or a full-screen textured background cost 3–20 ms. The shipped hero keeps `MeshPhysicalMaterial` (ior 1.5, roughness 0.05) with `onBeforeCompile`: the glass samples a 0.22-scale screen-space render target of layer 1 objects refreshed every 10 frames, adds two studio highlights, and drops the unused physical light chunks. The glass body and five shards are instanced, the slabs and light rods are instanced too, and the halo/plinth segment counts were trimmed. Caustics are an additive `ShaderMaterial` on a 2.86-radius circle on the plinth top. Haze is a compact 8 × 4 additive vertex-alpha glow mesh behind the sculpture plus coloured `FogExp2(0x27364d, 0.06)` and dark blue `scene.background`; no CSS gradient supplies it. The adaptive DPR floor moved from 0.42 to 0.5625 (still stepping down from 1 or 0.75 only after two consecutive slow 12-frame windows) so the measured 1440 px ratio holds. Final live verification: 1440 px eight samples all 60 fps at 0.5625; 1024 px three samples all 60 at 0.5625; 390 px poster only with no sideways scroll; `start.html` gutter 20 px at 390 px and 63.36 px at 1440 px. Primer components and CSS were not touched. Hardware-GPU DPR 1 and real-phone speed remain open.

## D-0172: One version source and verifiable accessibility slice (2026-12-25, v0.80.0 site patch)

The home wordmark read `/ v0.79` while the hero meta, footer and inner-page kickers read v0.80.0 because labels were hand-typed across 56 HTML files. `docs/site-version.js` is now the one source: `window.VELITH_SITE_VERSION = { version: "0.80.0", site: "0.78.2" }`, checked against `compiler/package.json`, `docs/built-data.js`, `docs/studio-gallery-data.js` and `SITE_RELEASE` in `check_site`. Every current-release version label carries `data-velith-version` (mode full, slash, short, bare or site) and is rewritten from the source at load; the static text is the same fallback. Historical prose keeps historical release numbers. `check_site` fails if two printed labels on one page disagree, if a kicker version differs from the source, or if a page with labels does not load the source. The 390 px mobile menu became a labelled modal dialog (`role="dialog"`, `aria-modal="true"`): opening makes header, main and footer inert, moves focus to Close on the next frame, traps Tab/Shift+Tab inside the menu and restores focus to Menu on Escape; the CSS visibility transition now switches immediately on open and delays only on close. `#hero-canvas` has explicit `aria-hidden="true"`; the poster is decorative and the decorative `.hero-stage` never wraps page content, so the phone poster path hides no heading or control from assistive technology. `start.html` panel titles 2–6 are `h2` under the single `h1`; `sheets.html` top links are a `nav` landmark. Guards cover one `main#main`, header, footer, nav, skip target, one `h1`, no heading skips, img alt, canvas marks, control names, focus rings, reduced-motion gates, phone poster content, and accent contrast (Hot Pink `#FF5C9A` on Void/Graphite/Dark Steel 6.88/6.07/4.77:1). Limits: no hardware GPU, real phone or screen-reader software in this VM; dynamic Wasm canvas announcements and the other Phase 6 items stay open.

## D-0173: One site token source and seven shared components (2026-12-25, v0.80.0 site patch)

Date: 2026-12-25. Status: accepted. Spec in `docs/spec/45-immersive.md` section 45.12.

- **One token file, aliases elsewhere.** `docs/tokens.css` defines 58 values
  once. `home.css` and `style.css` keep their old custom property names as
  aliases so the existing art direction does not move, and the hard-code guard
  fails any token-covered hex or spacing literal left in page CSS or inline
  styles.
- **Live design-system token table.** Every token row reads its value from the
  computed style of `:root`; a static parser cannot drift from the stylesheet.
  The guard fails both a missing token row and a listed token no page uses.
- **One markup pattern per component.** Shared controls use `data-vc` and
  `data-variant` on the native element. Page and legacy classes remain as
  context hooks so no screen changes; shared visual rules are scoped to
  `body:not(.home-chrome)` because the home keeps its own `home.css` rules.
  The design-system examples exercise the shared layer directly.
- **Honest limit.** Hardware-GPU frame rate at pixel ratio 1, a real phone and
  a real screen reader still wait on 25tonsna. Sheet grid cells stay Wasm grid
  inputs, not shared fields; the remaining Phase 6 components and design
  systems stay open.
- D-0174: Three themes are value swaps on html[data-theme] from one 120-token source; theme.js loads before CSS; pagination is not built because no page needs it.
- D-0176: Share state lives only in the location hash (`#p=` playground project, `#s=` studio scene), compressed with a tiny LZSS + base64url codec; cap is 8,000 payload characters and nothing goes to a server. Existing query and plain `#scene` deep links stay valid. The studio background scheduler uses a Web Worker 16 ms ticker only while `document.hidden`, leaving visible rAF behaviour unchanged and the Velith Wasm sources untouched.
