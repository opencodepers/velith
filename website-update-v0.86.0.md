# Website chat task: update the static site frontage from v0.85.0 to v0.86.0

Copy this whole file into the website chat. In the merged repo, the compiler, proof kernel, specs, README, generated data and playground are at **v0.86.0**, while the static site frontage is at **v0.85.0**. Update the static frontage from v0.85.0 to v0.86.0.

## 1. `docs/site-version.js`

Current file has **0.85.0** in six places:

- `(none) or "full" -> v0.85.0`
- `"slash" -> / v0.85.0`
- `"bare" -> 0.85.0`
- `"site" -> v0.85.0 (the current site release)`
- `var VERSION = "0.85.0";`
- `var SITE_RELEASE = "0.85.0";`

Change all of them to **0.86.0** / `v0.86.0` / `/ v0.86.0`.

## 2. Static `data-velith-version` labels: 56 labels on 33 pages

Change every static fallback label from `v0.85.0` to `v0.86.0`; for `data-velith-version="slash"` change `/ v0.85.0` to `/ v0.86.0`; for `data-velith-version="site"` change `v0.85.0` to `v0.86.0`.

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
- `<span data-velith-version="slash">/ v0.85.0</span>` -> `/ v0.86.0`
- `<i data-velith-version="slash">/ v0.85.0</i>` -> `/ v0.86.0`
- `<span data-velith-version>v0.85.0</span>` -> `v0.86.0`
- `<span data-velith-version="site">v0.85.0</span>` -> `v0.86.0`

On `docs/design-system.html` both labels use `data-velith-version="site"`; change `v0.85.0` to `v0.86.0`; keep `Primer baseline v0.68.1`.

## 3. Current-release prose strings to update

Replace `v0.85.0` / `0.85.0` with `v0.86.0` / `0.86.0` in these current strings:

- `docs/anchors.html`
  - line 8 meta description: `in Velith v0.85.0` -> `in Velith v0.86.0`
  - line 368 table header: `<th>Protected now (v0.85.0)</th>` -> `<th>Protected now (v0.86.0)</th>`
  - all 7 `data-label="Protected now (v0.85.0)"` -> `data-label="Protected now (v0.86.0)"`
- `docs/auth.html`
  - line 340 table header: `<th>Protected now (v0.85.0)</th>` -> `<th>Protected now (v0.86.0)</th>`
  - all 8 `data-label="Protected now (v0.85.0)"` -> `data-label="Protected now (v0.86.0)"`
- `docs/email.html`
  - line 375 table header: `<th>Protected now (v0.85.0)</th>` -> `<th>Protected now (v0.86.0)</th>`
  - all 5 `data-label="Protected now (v0.85.0)"` -> `data-label="Protected now (v0.86.0)"`
- `docs/ops.html`
  - table header: `<th>Protected now (v0.85.0)</th>` -> `<th>Protected now (v0.86.0)</th>`
  - all 5 `data-label="Protected now (v0.85.0)"` -> `data-label="Protected now (v0.86.0)"`
- `docs/canvas.html` line 8 meta description: `in v0.85.0` -> `in v0.86.0`
- `docs/deploy.html` line 8 meta description: `in v0.85.0` -> `in v0.86.0`
- `docs/editors.html` line 8 meta description: `in v0.85.0` -> `in v0.86.0`
- `docs/https-server.html` line 8 meta description: `in v0.85.0` -> `in v0.86.0`
- `docs/serve.html` line 8 meta description: `in v0.85.0` -> `in v0.86.0`
- `docs/language-enums.html`
  - line 163: ``<code>velith check</code> in v0.85.0`` -> `in v0.86.0`
  - line 313: ``messages come from <code>velith check</code> in v0.85.0`` -> `in v0.86.0`
  - line 360: `from the v0.85.0 compiler runs` -> `from the v0.86.0 compiler runs`
- `docs/motion.html` line 120 badge: `built in v0.85.0` -> `built in v0.86.0`
- `docs/studio.html`
  - line 52 link text: `Ember tide (v0.85.0)` -> `Ember tide (v0.86.0)`
  - line 193 badge: `built in v0.85.0` -> `built in v0.86.0`
- `docs/tide.html`
  - line 50 link text: `Spiral motion (v0.85.0)` -> `Spiral motion (v0.86.0)`
  - line 108 badge: `built in v0.85.0` -> `built in v0.86.0`
- `docs/benchmarks.html`
  - line 153 heading: `(v0.85.0)` -> `(v0.86.0)`
  - line 163 heading: `(v0.85.0)` -> `(v0.86.0)`
- `docs/start.html`
  - line 204: `v0.85.0` -> `v0.86.0` (including `velith 0.85.0`)
  - line 220: `velith-v0.85.0.zip` -> `velith-v0.86.0.zip`; `$HOME\.velith\share\velith-0.85.0` -> `$HOME\.velith\share\velith-0.86.0`
  - line 222: both `velith-v0.85.0.zip` -> `velith-v0.86.0.zip`, `releases/tag/v0.85.0` -> `releases/tag/v0.86.0`, and link text `v0.85.0 release` -> `v0.86.0 release`
  - line 225: `velith-v0.85.0 folder` -> `velith-v0.86.0 folder`
- `docs/proofs.html`: line 8 meta description `Velith proofs in v0.85.0` -> `Velith proofs in v0.86.0`. The v0.85 sorted-list section and the new v0.86 section (Int multiplication laws, field/method visibility, stdlib helpers, counts and limits) are already in the merged repo from this release; keep all historical v0.82/v0.83/v0.84/v0.85 feature prose. The kicker version at line 76 is the counted full label above.

## 4. New v0.86 content the static site must mention (optional page prose)

The merged repo already updates `docs/proofs.html` (v0.86 section and limits), `docs/spec/**` and `docs/docs/spec/**`. If the site adds current-release notes elsewhere, use only these measured facts:

- Proof: the fixed `imul` reduction in `stdlib/proof.vel` now normalizes signs and distributes over `iadd` on both sides; kernel **3169 formatted lines**, no new rule, axiom or trusted hole. Six new theorems about real `wide_imul`: `wide_int_mul_comm` (13 steps), `wide_int_mul_assoc` (17), `wide_int_mul_distrib` (2), `wide_int_mul_zero` (2), `wide_int_mul_one` (2), `wide_int_mul_neg` (2). `stdlib/wideproof.vel` checks **17 theorems / 118 steps** (183 explanation claims); six files check **71 theorems / 521 steps**; a false `imul(2, 3) == 7` claim fails `P004`. Limits: no Int division/remainder/ordering/exponent laws, no overflow proof, no `List<Int>` lemmas, general enum induction still open.
- Visibility: `pub` on struct fields and struct methods; a struct with at least one `pub` field exports only `pub` fields, a type with at least one `pub` method exports only `pub` methods; with no `pub` member the v0.85 all-visible rule stays. Named errors: `error[E0336]: field \`lib::Account.secret\` is private in module \`lib\`` and `error[E0337]: method \`lib::Vault.hidden\` is private in module \`lib\``, identical on C and Wasm; `pub(pkg)` on a field is `E0202`, `pub` on an enum variant is `E0203`; enum payload fields stay public.
- `std::text` adds `split_words`, `indent_lines`, `count_occurrences` (ASCII byte semantics, limits in spec 48); `std::time` adds `iso_datetime`, `days_from_iso` (strict `YYYY-MM-DD` with named errors) and `weekday_name` (English only).

Do not invent different numbers or theorem names.

## 5. `scripts/check_site.mjs` version guards

- `const SITE_RELEASE = "0.85.0";` -> `const SITE_RELEASE = "0.86.0";`
- `siteFrontage === "0.85.0"` -> `siteFrontage === "0.86.0"`, and message `current site release label must read 0.85.0` -> `... 0.86.0`
- comment: `// Site frontage is v0.85.0; compiler and docs release is v0.86.0.` -> `// Site frontage is v0.86.0; compiler and docs release is v0.86.0.`
- `SITE_RELEASE === "0.85.0"` -> `SITE_RELEASE === "0.86.0"`, and message `site release constant is not 0.85.0` -> `... 0.86.0`

Do not change the `compiler/package.json` guard (already expects `0.86.0`) or the README status guard (already expects `v0.86.0` and `27 December 2026`).

## 6. Old test assertions after changing the static pages

Some release tests assert static pages or site labels contain `0.85.0`; after updating the static pages to `0.86.0`, change only those static page/label/SITE_RELEASE assertions to `0.86.0`. Files with current `0.85.0` static expectations include `v043` to `v064`, `v072`, `v074`, `v076` to `v080` under `compiler/tests/`. Do not change assertions that intentionally expect compiler/package/README/generated-data version `0.86.0` (for example `compiler/package.json`, `docs/built-data.js`, `docs/proof-data.js`, `docs/studio-gallery-data.js`, `docs/playground-compiler.js`). Keep historical CHANGELOG/README/PROGRESS/TASKS `v0.82.0`/`v0.83.0`/`v0.84.0`/`v0.85.0` assertions unchanged. `docs/proofs.html` keeps its historical `v0.85.0` section, so v081's proof-page check for `v0.85.0` can stay.

## 7. Do not change

- `docs/spec/**`, `docs/docs/spec/**` and the v0.86 proof text in `docs/proofs.html`: already updated for v0.86.0; historical v0.82/v0.83/v0.84/v0.85 mentions stay.
- Generated/runtime files already at v0.86.0: `docs/built-data.js`, `docs/studio-gallery-data.js`, `docs/proof-data.js`, `docs/playground-compiler.js`, `docs/velith.js`, `demos/velith.js`.
- The OpenHunts Club footer badge and its 195x42 CSS from main (#139), the Launch Llama badge, `docs/home.css` and the phone hero rules stay as they are.
- `docs/index.html` line 320 and `docs/proofs.html` line 248 already read `51 theorems, 397 steps` in the merged repo; do not change them back.

## 8. Verify

Run `node scripts/check_site.mjs` from the repo root; it should pass with site-release checks looking for 0.86.0. Confirm `grep -rn "0\.85\.0" docs --include="*.html"` finds no remaining current static labels/prose (only historical release notes and the v0.85 proofs section if any).
