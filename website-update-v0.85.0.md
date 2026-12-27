# Website chat task: update the static site frontage from v0.83.0 to v0.85.0

Copy this whole file into the website chat. In the merged repo, the compiler, proof kernel, specs, README, generated data and playground are at **v0.85.0**, while the static site frontage is still at **v0.83.0**. Update the static frontage directly from v0.83.0 to v0.85.0.

## 1. `docs/site-version.js`

Current file has **0.83.0** in six places:

- `(none) or "full" -> v0.83.0`
- `"slash" -> / v0.83.0`
- `"bare" -> 0.83.0`
- `"site" -> v0.83.0 (the current site release)`
- `var VERSION = "0.83.0";`
- `var SITE_RELEASE = "0.83.0";`

Change all of them to **0.85.0** / `v0.85.0` / `/ v0.85.0`.

## 2. Static `data-velith-version` labels: 56 labels on 33 pages

Change every static fallback label from `v0.83.0` to `v0.85.0`; for `data-velith-version="slash"` change `/ v0.83.0` to `/ v0.85.0`; for `data-velith-version="site"` change `v0.83.0` to `v0.85.0`.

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
- `<span data-velith-version="slash">/ v0.83.0</span>` -> `/ v0.85.0`
- `<i data-velith-version="slash">/ v0.83.0</i>` -> `/ v0.85.0`
- `<span data-velith-version>v0.83.0</span>` -> `v0.85.0`
- `<span data-velith-version="site">v0.83.0</span>` -> `v0.85.0`

On `docs/design-system.html` both labels use `data-velith-version="site"`; change `v0.83.0` to `v0.85.0`; keep `Primer baseline v0.68.1`.

## 3. Current-release prose strings to update

Replace `v0.83.0` / `0.83.0` with `v0.85.0` / `0.85.0`, and the two current `v0.84.0` strings below with `v0.85.0`, in these current strings:

- `docs/anchors.html`
  - line 8 meta description: `in Velith v0.83.0` -> `in Velith v0.85.0`
  - line 368 table header: `<th>Protected now (v0.83.0)</th>` -> `<th>Protected now (v0.85.0)</th>`
  - all 7 `data-label="Protected now (v0.83.0)"` -> `data-label="Protected now (v0.85.0)"`
- `docs/auth.html`
  - line 340 table header: `<th>Protected now (v0.83.0)</th>` -> `<th>Protected now (v0.85.0)</th>`
  - all 8 `data-label="Protected now (v0.83.0)"` -> `data-label="Protected now (v0.85.0)"`
- `docs/email.html`
  - line 375 table header: `<th>Protected now (v0.83.0)</th>` -> `<th>Protected now (v0.85.0)</th>`
  - all 5 `data-label="Protected now (v0.83.0)"` -> `data-label="Protected now (v0.85.0)"`
- `docs/ops.html`
  - line 249 table header: `<th>Protected now (v0.83.0)</th>` -> `<th>Protected now (v0.85.0)</th>`
  - all 5 `data-label="Protected now (v0.83.0)"` -> `data-label="Protected now (v0.85.0)"`
- `docs/canvas.html` line 8 meta description: `in v0.83.0` -> `in v0.85.0`
- `docs/deploy.html` line 8 meta description: `in v0.83.0` -> `in v0.85.0`
- `docs/editors.html` line 8 meta description: `in v0.83.0` -> `in v0.85.0`
- `docs/https-server.html` line 8 meta description: `in v0.83.0` -> `in v0.85.0`
- `docs/serve.html` line 8 meta description: `in v0.83.0` -> `in v0.85.0`
- `docs/language-enums.html`
  - line 163: ``<code>velith check</code> in v0.83.0`` -> `in v0.85.0`
  - line 313: ``messages come from <code>velith check</code> in v0.83.0`` -> `in v0.85.0`
  - line 360: `from the v0.84.0 compiler runs` -> `from the v0.85.0 compiler runs`
- `docs/motion.html` line 120 badge: `built in v0.83.0` -> `built in v0.85.0`
- `docs/studio.html`
  - line 52 link text: `Ember tide (v0.83.0)` -> `Ember tide (v0.85.0)`
  - line 193 badge: `built in v0.83.0` -> `built in v0.85.0`
- `docs/tide.html`
  - line 50 link text: `Spiral motion (v0.83.0)` -> `Spiral motion (v0.85.0)`
  - line 108 badge: `built in v0.83.0` -> `built in v0.85.0`
- `docs/benchmarks.html`
  - line 153 heading: `(v0.83.0)` -> `(v0.85.0)`
  - line 163 heading: `(v0.83.0)` -> `(v0.85.0)`
- `docs/start.html`
  - line 200: `v0.83.0` -> `v0.85.0`; also stale `velith 0.79.0` -> `velith 0.85.0`
  - line 216: `velith-v0.83.0.zip` -> `velith-v0.85.0.zip`; also stale `$HOME\.velith\share\velith-0.79.0` -> `$HOME\.velith\share\velith-0.85.0`
  - line 218: both `velith-v0.83.0.zip` -> `velith-v0.85.0.zip`, `releases/tag/v0.83.0` -> `releases/tag/v0.85.0`, and link text `v0.83.0 release` -> `v0.85.0 release`
  - line 221: `velith-v0.83.0 folder` -> `velith-v0.85.0 folder`
- `docs/proofs.html`: line 8 meta description `Velith proofs in v0.84.0` -> `Velith proofs in v0.85.0`. The v0.84 section and the new v0.85 sorted-list section (with `sorted_cons`, `sorted_unsorted_pair`, 3154 kernel lines and the proof-universe limits) are already in the merged repo from this release; keep all historical v0.82/v0.83/v0.84 feature prose. The kicker version at line 76 is the counted full label above.

## 4. New v0.85 content the static site must mention (optional page prose)

The merged repo already updates `docs/proofs.html` (v0.85 sorted-list section and limits), `docs/spec/**` and `docs/docs/spec/**`. If the site adds current-release notes elsewhere, use only these measured facts:

- `pub` on top-level `fn`, `struct` and `enum`; a module with at least one `pub` exports only its `pub` items, a module with no `pub` keeps the all-exported v0.6 rule; errors `E0202`, `E0203`, `E0333`, `E0334`, `E0335`.
- Wasm CLI prints `error[E0330]`, `E0331` and `E0332` without `internal error: `, identical to native.
- Sorted-list proof: kernel `sorted` predicate, 3154 formatted kernel lines; `sorted_cons` and `sorted_unsorted_pair`; 18 theorems / 170 steps in `stdlib/mathproof.vel`, 20 / 183 with `demos/mathx.vel`, 65 / 483 across six files; limits: no sorting algorithm/sorted-output theorem, no `List<Int>`/`List<Bool>`/`List<Tree>` lemmas.
- `std::text` adds `repeat`, `trim_start`, `trim_end`, `split_lines` (ASCII byte semantics; `count <= 0` gives `""`, `split_lines("")` gives `[]`, bare CR is not a line break, no size cap).

Do not invent different numbers or theorem names.

## 5. `scripts/check_site.mjs` version guards

- line 223: `const SITE_RELEASE = "0.83.0";` -> `const SITE_RELEASE = "0.85.0";`
- line 1083: `siteFrontage === "0.83.0"` -> `siteFrontage === "0.85.0"`, and message `current site release label must read 0.83.0` -> `... 0.85.0`
- line 1775 comment: `// Site frontage is v0.83.0; compiler and docs release is v0.85.0.` -> `// Site frontage is v0.85.0; compiler and docs release is v0.85.0.`
- line 1776: `SITE_RELEASE === "0.83.0"` -> `SITE_RELEASE === "0.85.0"`, and message `site release constant is not 0.83.0` -> `... 0.85.0`

Do not change the `compiler/package.json` guard (already expects `0.85.0`) or the README status guard (already expects `v0.85.0` and `27 December 2026`).

## 6. Old test assertions after changing the static pages

Old release tests assert static pages contain `0.83.0`. They are in: `compiler/tests/v043.test.ts`, `v044`, `v045`, `v046`, `v047`, `v048`, `v049`, `v050`, `v051`, `v052`, `v053`, `v054`, `v055`, `v056`, `v057`, `v058`, `v059`, `v060`, `v061`, `v062`, `v063`, `v064`, `v072`, `v074`, `v076`, `v077`, `v078`, `v079`, `v080`, `v081`. After updating the static pages to `0.85.0`, update those page/label assertions from `0.83.0` to `0.85.0`. Keep historical CHANGELOG/README/PROGRESS/TASKS `v0.82.0`/`v0.83.0`/`v0.84.0` assertions unchanged.

## 7. Do not change

- `docs/spec/**` and `docs/docs/spec/**`: already updated for v0.85.0; historical v0.82/v0.83/v0.84 mentions stay.
- Generated/runtime files already at v0.85.0: `docs/built-data.js`, `docs/studio-gallery-data.js`, `docs/proof-data.js`, `docs/playground-compiler.js`, `docs/velith.js`, `demos/velith.js`.
- `docs/proofs.html` v0.85 section, v0.84 section, kernel 3154 count and honest limits: only update the current meta description and version labels listed above.
- `docs/home.css`, `docs/index.html` Launch Llama badge and phone hero rules from main stay as they are. `docs/index.html` line 320 already reads `51 theorems, 397 steps` in the merged repo; do not change it back.

## 8. Verify

Run `node scripts/check_site.mjs` from the repo root; it should pass with site-release checks looking for 0.85.0. Confirm `grep -rn "0\.83\.0" docs --include="*.html"` finds no remaining current static labels/prose (only historical release notes if any).
