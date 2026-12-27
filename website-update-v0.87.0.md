# Website chat task: update the static site frontage from v0.85.0 to v0.87.0

Copy this whole file into the website chat. In the merged repo, the compiler, proof kernel, specs, README, generated data and playground are at **v0.87.0**, while the static site frontage in this repo is at **v0.85.0**. Update the static frontage to v0.87.0 (if your checkout already shows v0.86.0 from the previous website task, change v0.86.0 to v0.87.0 instead; the target strings below are v0.87.0).

## 1. `docs/site-version.js`

Current file has **0.85.0** in six places:

- `(none) or "full" -> v0.85.0`
- `"slash" -> / v0.85.0`
- `"bare" -> 0.85.0`
- `"site" -> v0.85.0 (the current site release)`
- `var VERSION = "0.85.0";`
- `var SITE_RELEASE = "0.85.0";`

Change all of them to **0.87.0** / `v0.87.0` / `/ v0.87.0`.

## 2. Static `data-velith-version` labels: 56 labels on 33 pages

Change every static fallback label from `v0.85.0` to `v0.87.0`; for `data-velith-version="slash"` change `/ v0.85.0` to `/ v0.87.0`; for `data-velith-version="site"` change `v0.85.0` to `v0.87.0`.

| Page | Labels | Modes |
|---|---:|---|
| `docs/anchors.html` | 3 | full=3 |
| `docs/anim.html` | 2 | full=2 |
| `docs/auth.html` | 3 | full=3 |
| `docs/canvas.html` | 1 | full=1 |
| `docs/chat.html` | 1 | full=1 |
| `docs/crypto.html` | 1 | full=1 |
| `docs/deploy.html` | 2 | full=2 |
| `docs/design-system.html` | 2 | site=2 |
| `docs/editors.html` | 1 | full=1 |
| `docs/email.html` | 2 | full=2 |
| `docs/errors.html` | 1 | full=1 |
| `docs/gl.html` | 1 | full=1 |
| `docs/glfield.html` | 1 | full=1 |
| `docs/https-server.html` | 2 | full=2 |
| `docs/https.html` | 1 | full=1 |
| `docs/index.html` | 8 | full=4, slash=3, site=1 |
| `docs/json.html` | 1 | full=1 |
| `docs/language-enums.html` | 1 | full=1 |
| `docs/language-v019.html` | 1 | full=1 |
| `docs/motion.html` | 2 | full=2 |
| `docs/ops.html` | 3 | full=3 |
| `docs/orbit.html` | 1 | full=1 |
| `docs/packages.html` | 1 | full=1 |
| `docs/proofs.html` | 1 | full=1 |
| `docs/serve.html` | 2 | full=2 |
| `docs/server.html` | 1 | full=1 |
| `docs/signatures.html` | 1 | full=1 |
| `docs/studio-gallery.html` | 2 | full=2 |
| `docs/studio.html` | 2 | full=2 |
| `docs/tide.html` | 2 | full=2 |
| `docs/tls.html` | 1 | full=1 |
| `docs/wordfreq.html` | 1 | full=1 |
| `docs/ws.html` | 1 | full=1 |

On `docs/index.html`, the exact old label strings are:
- `<span data-velith-version="slash">/ v0.85.0</span>` -> `/ v0.87.0`
- `<i data-velith-version="slash">/ v0.85.0</i>` -> `/ v0.87.0`
- `<span data-velith-version>v0.85.0</span>` -> `v0.87.0`
- `<span data-velith-version="site">v0.85.0</span>` -> `v0.87.0`

On `docs/design-system.html` both labels use `data-velith-version="site"`; change `v0.85.0` to `v0.87.0`; keep `Primer baseline v0.68.1`.

## 3. Current-release prose strings to update

Replace `v0.85.0` / `0.85.0` with `v0.87.0` / `0.87.0` in these current strings:

- `docs/anchors.html`
  - line 8 meta description: `in Velith v0.85.0` -> `in Velith v0.87.0`
  - line 368 table header: `<th>Protected now (v0.85.0)</th>` -> `<th>Protected now (v0.87.0)</th>`
  - all 7 `data-label="Protected now (v0.85.0)"` -> `data-label="Protected now (v0.87.0)"`
- `docs/auth.html`
  - line 340 table header: `<th>Protected now (v0.85.0)</th>` -> `<th>Protected now (v0.87.0)</th>`
  - all 8 `data-label="Protected now (v0.85.0)"` -> `data-label="Protected now (v0.87.0)"`
- `docs/email.html`
  - line 375 table header: `<th>Protected now (v0.85.0)</th>` -> `<th>Protected now (v0.87.0)</th>`
  - all 5 `data-label="Protected now (v0.85.0)"` -> `data-label="Protected now (v0.87.0)"`
- `docs/ops.html`
  - table header: `<th>Protected now (v0.85.0)</th>` -> `<th>Protected now (v0.87.0)</th>`
  - all 5 `data-label="Protected now (v0.85.0)"` -> `data-label="Protected now (v0.87.0)"`
- `docs/canvas.html` line 8 meta description: `in v0.85.0` -> `in v0.87.0`
- `docs/deploy.html` line 8 meta description: `in v0.85.0` -> `in v0.87.0`
- `docs/editors.html` line 8 meta description: `in v0.85.0` -> `in v0.87.0`
- `docs/https-server.html` line 8 meta description: `in v0.85.0` -> `in v0.87.0`
- `docs/serve.html` line 8 meta description: `in v0.85.0` -> `in v0.87.0`
- `docs/language-enums.html`
  - line 163: ``<code>velith check</code> in v0.85.0`` -> `in v0.87.0`
  - line 313: ``messages come from <code>velith check</code> in v0.85.0`` -> `in v0.87.0`
  - line 360: `from the v0.85.0 compiler runs` -> `from the v0.87.0 compiler runs`
- `docs/motion.html` line 120 badge: `built in v0.85.0` -> `built in v0.87.0`
- `docs/studio.html`
  - line 52 link text: `Ember tide (v0.85.0)` -> `Ember tide (v0.87.0)`
  - line 193 badge: `built in v0.85.0` -> `built in v0.87.0`
- `docs/tide.html`
  - line 50 link text: `Spiral motion (v0.85.0)` -> `Spiral motion (v0.87.0)`
  - line 108 badge: `built in v0.85.0` -> `built in v0.87.0`
- `docs/benchmarks.html`
  - line 153 heading: `(v0.85.0)` -> `(v0.87.0)`
  - line 163 heading: `(v0.85.0)` -> `(v0.87.0)`
- `docs/start.html`
  - line 204: `v0.85.0` -> `v0.87.0` (including `velith 0.85.0`)
  - line 220: `velith-v0.85.0.zip` -> `velith-v0.87.0.zip`; `$HOME\.velith\share\velith-0.85.0` -> `$HOME\.velith\share\velith-0.87.0`
  - line 222: both `velith-v0.85.0.zip` -> `velith-v0.87.0.zip`, `releases/tag/v0.85.0` -> `releases/tag/v0.87.0`, and link text `v0.85.0 release` -> `v0.87.0 release`
  - line 225: `velith-v0.85.0 folder` -> `velith-v0.87.0 folder`
- `docs/proofs.html`: line 8 meta description `Velith proofs in v0.85.0` -> `Velith proofs in v0.87.0`. The v0.85 sorted-list, v0.86 Int multiplication and v0.87 Chain/Int/repl sections are already in the merged repo from this release; keep all historical v0.82/v0.83/v0.84/v0.85/v0.86 feature prose. The kicker version at line 76 is the counted full label above.

## 4. New v0.87 content the static site must mention (optional page prose)

The merged repo already updates `docs/proofs.html` (v0.87 section and limits), `docs/spec/**` and `docs/docs/spec/**`. If the site adds current-release notes elsewhere, use only these measured facts:

- Proof: the kernel adds the fixed `Chain` proof type (`End | Link(Int, Chain)`), terms `end()`/`link(n, c)`, model functions `clen`/`cappend` and the named `chain_induction` rule; kernel **3379 formatted lines**, no new axiom or trusted hole. `stdlib/wideproof.vel` declares a real compiled `enum Chain` with `clen`/`cappend`; the Chain model bridge rejects shape/equation drift with `P013`. `wide_chain_len_append` proves `clen(cappend(a, b)) == add(clen(a), clen(b))` by `chain_induction` in 8 steps. **General enum induction is still open**: the kernel has a fixed type/term vocabulary and fixed reduction table, so arbitrary user enums need schema-driven constructors and model-function equations; `Chain` is the strongest sound subset this turn. Five more Int laws land with no reduction change: `wide_int_mul_sub_distrib` (2 steps), `wide_int_mul_sub_distrib_left` (2), `wide_int_mul_neg_neg` (2), `wide_int_mul_neg_one` (2), `wide_int_add_sub_right` (2). Counts: `wideproof.vel` **23 theorems / 136 steps** (**221 explanation claims**); six files **77 theorems / 539 steps**; `mathproof.vel` stays 18 / 170. False Int and Chain claims fail `P004`. Limits: no Int division/remainder/ordering/exponent laws, no overflow proof, no `List<Int>` lemmas.
- `std::text` adds byte-based `starts_with`, `ends_with`, `replace_all`; empty prefix/suffix is true, an empty needle leaves the input unchanged, matches are non-overlapping left-to-right, and there is no output-size cap. Limits in spec chapter 49.
- `E0338` gives a non-Bool match guard its own diagnostic and help line, identical on C and Wasm: `error[E0338]: match guard must be `Bool`, found `Int`` and `= help: write a Bool condition after `if`, for example `if n > 0``.
- `velith repl [--wasm]` adds a line-based REPL: stored top-level definitions, persistent `let`/`var`, expression auto-print, `:help`, `:reset`, `:show`, `:quit`, native by default. Limits in spec chapter 49. `compiler/tests/v087.test.ts` adds 5 Node tests (491 total).

Do not invent different numbers or theorem names.

## 5. `scripts/check_site.mjs` version guards

- `const SITE_RELEASE = "0.85.0";` -> `const SITE_RELEASE = "0.87.0";`
- `siteFrontage === "0.85.0"` -> `siteFrontage === "0.87.0"`, and message `current site release label must read 0.85.0` -> `... 0.87.0`
- comment: `// Site frontage is v0.85.0; compiler and docs release is v0.87.0.` -> `// Site frontage is v0.87.0; compiler and docs release is v0.87.0.`
- `SITE_RELEASE === "0.85.0"` -> `SITE_RELEASE === "0.87.0"`, and message `site release constant is not 0.85.0` -> `... 0.87.0`

Do not change the `compiler/package.json` guard (already expects `0.87.0`) or the README status guard (already expects `v0.87.0` and `27 December 2026`).

## 6. Old test assertions after changing the static pages

Some release tests assert static pages or site labels contain `0.85.0`; after updating the static pages to `0.87.0`, change only those static page/label/SITE_RELEASE assertions to `0.87.0`. Files with current `0.85.0` static expectations include `v043` to `v064`, `v072`, `v074`, `v076` to `v080` under `compiler/tests/`. Do not change assertions that intentionally expect compiler/package/README/generated-data version `0.87.0` (for example `compiler/package.json`, `docs/built-data.js`, `docs/proof-data.js`, `docs/studio-gallery-data.js`, `docs/playground-compiler.js`). Keep historical CHANGELOG/README/PROGRESS/TASKS `v0.82.0`/`v0.83.0`/`v0.84.0`/`v0.85.0` assertions unchanged. `docs/proofs.html` keeps its historical `v0.85.0` section, so v081's proof-page check for `v0.85.0` can stay.

## 7. Do not change

- `docs/spec/**`, `docs/docs/spec/**` and the v0.87 proof text in `docs/proofs.html`: already updated for v0.87.0; historical v0.82/v0.83/v0.84/v0.85/v0.86 mentions stay.
- Generated/runtime files already at v0.87.0: `docs/built-data.js`, `docs/studio-gallery-data.js`, `docs/proof-data.js`, `docs/playground-compiler.js`, `docs/velith.js`, `demos/velith.js`.
- The OpenHunts Club footer badge and its 195x42 CSS from main (#139), the Launch Llama badge, `docs/home.css` and the phone hero rules stay as they are.
- `docs/index.html` line 320 and `docs/proofs.html` line 248 already read `51 theorems, 397 steps` in the merged repo; do not change them back.

## 8. Verify

Run `node scripts/check_site.mjs` from the repo root; it should pass with site-release checks looking for 0.87.0. Confirm `grep -rn "0\.85\.0" docs --include="*.html"` finds no remaining current static labels/prose (only historical release notes and the v0.85 proofs section if any).
