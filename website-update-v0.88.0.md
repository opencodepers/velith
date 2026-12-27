# Website chat task: update the static site frontage from v0.87.0 to v0.88.0

Copy this whole file into the website chat. In the merged repo, the compiler, proof kernel, specs, README, generated data and playground are at **v0.88.0**, while the static site frontage in this repo is at **v0.87.0**. Update the static frontage to v0.88.0 (if your checkout already shows a different current version from an earlier website task, change that current version to v0.88.0; the target strings below are v0.88.0). The compiler/package and README guards in `scripts/check_site.mjs` already expect 0.88.0; only the site-release guards and static pages move.

## 1. `docs/site-version.js`

Current file has **0.87.0** in six places:

- `(none) or "full" -> v0.87.0`
- `"slash" -> / v0.87.0`
- `"bare" -> 0.87.0`
- `"site" -> v0.87.0 (the current site release)`
- `var VERSION = "0.87.0";`
- `var SITE_RELEASE = "0.87.0";`

Change all of them to **0.88.0** / `v0.88.0` / `/ v0.88.0`.

## 2. Static `data-velith-version` labels: 56 labels on 33 pages

Change every static fallback label from `v0.87.0` to `v0.88.0`; for `data-velith-version="slash"` change `/ v0.87.0` to `/ v0.88.0`; for `data-velith-version="site"` change `v0.87.0` to `v0.88.0`.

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
- `<span data-velith-version="slash">/ v0.87.0</span>` -> `/ v0.88.0`
- `<i data-velith-version="slash">/ v0.87.0</i>` -> `/ v0.88.0`
- `<span data-velith-version>v0.87.0</span>` -> `v0.88.0`
- `<span data-velith-version="site">v0.87.0</span>` -> `v0.88.0`
Also line 1129 has the stale example `→ velith 0.87.0`; change it to `→ velith 0.88.0`.

On `docs/design-system.html` both labels use `data-velith-version="site"`; change `v0.87.0` to `v0.88.0`; keep `Primer baseline v0.68.1`.

## 3. Current-release prose strings to update

Replace `v0.87.0` / `0.87.0` with `v0.88.0` / `0.88.0` in these current strings (keep historical v0.82/v0.83/v0.84/v0.85/v0.86/v0.87 feature prose):

- `docs/anchors.html`
  - line 8 meta description: `in Velith v0.87.0` -> `in Velith v0.88.0`
  - line 368 table header: `<th>Protected now (v0.87.0)</th>` -> `<th>Protected now (v0.88.0)</th>`
  - all 7 `data-label="Protected now (v0.87.0)"` -> `data-label="Protected now (v0.88.0)"`
- `docs/auth.html`
  - line 340 table header: `<th>Protected now (v0.87.0)</th>` -> `<th>Protected now (v0.88.0)</th>`
  - all 8 `data-label="Protected now (v0.87.0)"` -> `data-label="Protected now (v0.88.0)"`
- `docs/email.html`
  - table header: `<th>Protected now (v0.87.0)</th>` -> `<th>Protected now (v0.88.0)</th>`
  - all 5 `data-label="Protected now (v0.87.0)"` -> `data-label="Protected now (v0.88.0)"`
- `docs/ops.html`
  - table header: `<th>Protected now (v0.87.0)</th>` -> `<th>Protected now (v0.88.0)</th>`
  - all 5 `data-label="Protected now (v0.87.0)"` -> `data-label="Protected now (v0.88.0)"`
- `docs/benchmarks.html` lines 153 and 163 headings: `(v0.87.0)` -> `(v0.88.0)`
- `docs/canvas.html` line 8 meta description: `in v0.87.0` -> `in v0.88.0`
- `docs/deploy.html` line 8 meta description: `in v0.87.0` -> `in v0.88.0`
- `docs/editors.html` line 8 meta description: `in v0.87.0` -> `in v0.88.0`
- `docs/https-server.html` line 8 meta description: `in v0.87.0` -> `in v0.88.0`
- `docs/serve.html` line 8 meta description: `in v0.87.0` -> `in v0.88.0`
- `docs/language-enums.html`
  - line 163: ``<code>velith check</code> in v0.87.0`` -> `in v0.88.0`
  - line 313: ``messages come from <code>velith check</code> in v0.87.0`` -> `in v0.88.0`
  - line 368: `from the v0.87.0 compiler runs` -> `from the v0.88.0 compiler runs`
  - line 364: keep the spec 48/49 links and add a link to spec chapter 50: `https://github.com/opencodepers/velith/blob/main/docs/spec/50-user-enum-schema-int-division-sum-lemmas-e0339-and-repl-persistence.md` (label `spec chapter 50 (v0.88)`).
- `docs/motion.html` line 120 badge: `built in v0.87.0` -> `built in v0.88.0`
- `docs/studio.html`
  - line 52 link text: `Ember tide (v0.87.0)` -> `Ember tide (v0.88.0)`
  - line 193 badge: `built in v0.87.0` -> `built in v0.88.0`
- `docs/tide.html`
  - line 50 link text: `Spiral motion (v0.87.0)` -> `Spiral motion (v0.88.0)`
  - line 108 badge: `built in v0.87.0` -> `built in v0.88.0`
- `docs/start.html`
  - line 204: `v0.87.0` -> `v0.88.0` (including `velith 0.87.0` -> `velith 0.88.0`)
  - line 220: `velith-v0.87.0.zip` -> `velith-v0.88.0.zip`; `$HOME\\.velith\\share\\velith-0.87.0` -> `$HOME\\.velith\\share\\velith-0.88.0`
  - line 222: both `velith-v0.87.0.zip` -> `velith-v0.88.0.zip`, `releases/tag/v0.87.0` -> `releases/tag/v0.88.0`, and link text `v0.87.0 release` -> `v0.88.0 release`
  - line 225: `velith-v0.87.0 folder` -> `velith-v0.88.0 folder`
- `docs/proofs.html` line 8 meta description: `Velith proofs in v0.87.0` -> `Velith proofs in v0.88.0`
- `docs/errors.html` line 50 hint: `Cards 07 to 11 cover the v0.86 private fields and methods and stdlib helpers and the v0.87 E0338 guard and REPL.` -> `Cards 07 to 12 cover the v0.86 private fields and methods and stdlib helpers, the v0.87 E0338 guard and REPL, and the v0.88 E0339 same-scope shadow diagnostic and REPL persistence.`

## 4. `docs/proofs.html` current counts and new v0.88 section

These are the current strings in `docs/proofs.html` that change with the v0.88 proof and kernel counts:

- Line 78 lead: change the v0.87 clause to read `... v0.86 proves the Int multiplication laws, v0.87 adds the fixed <code>Chain</code> subset of enum induction with <code>chain_induction</code>, and v0.88 adds a bounded user-enum schema with <code>enum_induction</code>, Int division/remainder/ordering laws, two list-sum lemmas and <code>E0339</code> (unconstrained general enum induction is still open).`
- Line 248: `51 theorems, 397 steps (18/170 in <code>stdlib/mathproof.vel</code>, 28/203 in <code>stdlib/animproof.vel</code>, 2/13 in <code>demos/mathx.vel</code>, 3/11 in <code>examples/animproof.vel</code>)` -> `53 theorems, 421 steps (20/194 in <code>stdlib/mathproof.vel</code>, 28/203 in <code>stdlib/animproof.vel</code>, 2/13 in <code>demos/mathx.vel</code>, 3/11 in <code>examples/animproof.vel</code>)`. The animation pair stays `31 theorems, 214 steps`.
- Kernel section (`id="kernel"`): header meta `stdlib/proof.vel · 3154 lines (formatted)` -> `stdlib/proof.vel · 4074 lines (formatted)`; the "Largest kernel limit" bullet changes the current count from `3379` to `4074 lines` and adds `v0.88 adds the bounded user enum schema and Int division/remainder/order reductions, with no new axioms`.
- Tree enum honest limits bullet: replace the stale `Tree is still the only enum proof type, with no general enum induction` with `Tree and Chain are fixed kernel proof types, and v0.88 adds a bounded user enum schema (one enum per proof file, Int/self fields, single-match structural model functions); unconstrained general enum induction is still open`.
- Add a new section after the `id="v086"` section and before the `id="kernel"` section:

```html
      <section class="tool-card Box" id="v088" aria-labelledby="v088-title" data-vc="card">
        <div class="tool-head Subhead d-flex flex-items-center flex-justify-between">
          <span class="label Label Label--secondary" id="v088-title" data-vc="badge" data-variant="neutral">User enum schema induction, Int division/remainder/ordering and sum lemmas (v0.88.0)</span>
          <span class="meta Text text-small color-fg-muted">34 wideproof theorems, 159 steps · 281 claims · limits measured</span>
        </div>
        <ul class="app-notes">
          <li><b>Bounded user enum schema:</b> a proof file may declare one user enum whose fields are only <code>Int</code> or the enum itself, with model functions written as one unguarded <code>return match</code> over the first argument using Int literals, fields, later parameters, <code>+</code>/<code>-</code>/<code>*</code>, recursive same-function calls and constructors. <code>velith prove</code> translates those equations into the certificate; the kernel interprets them and checks the generic <code>enum_induction</code> rule. Drift outside the shape fails <code>P013</code> (<code>Enum schema bridge</code>). <code>stdlib/wideproof.vel</code> declares <code>enum PList { PNil, PCons(Int, PList) }</code>, <code>plen</code> and <code>pappend</code>, proves <code>wide_plist_len_append</code> (<code>plen(pappend(a, b)) == iadd(plen(a), plen(b))</code>) by <code>enum_induction</code> in 8 steps and <code>wide_plist_len_two</code>; a false claim such as <code>plen(pcons(1, pnil())) == 2</code> fails <code>P004</code>. Kernel <b>4074 formatted lines</b>, no new axiom or trusted hole.</li>
          <li><b>Int division, remainder and ordering laws:</b> the kernel adds fixed <code>idiv</code>/<code>irem</code>/<code>ipos</code> terms with truncation toward zero matching the checked runtime (<code>-7 / 2 == -3</code>, <code>-7 % 2 == -1</code>). Proved: <code>wide_int_div_rem_pos</code> and <code>wide_int_div_rem_neg</code> (recombination for syntactically non-zero <code>ipos(succ(n))</code> and its negative), <code>wide_int_div_toward_zero</code>, <code>wide_int_rem_sign_dividend</code>, <code>wide_int_div_neg_divisor</code>, <code>wide_int_rem_neg_divisor</code>, <code>wide_int_rem_bounds_pos</code> (<code>-d &lt;= rem(a, d) &lt;= d</code> for positive syntactic non-zero <code>d</code>), <code>wide_int_leq_add_right</code> and <code>wide_int_leq_add_cancel</code>. False floor <code>idiv(-7, 2) == -4</code> and false remainder <code>irem(-7, 2) == 1</code> fail <code>P004</code>. Division by zero is not a defined proof term; no overflow, floor/ceil or general divisor-variable laws.</li>
          <li><b>Stdlib list-sum lemmas:</b> <code>stdlib/mathproof.vel</code> adds <code>sum_append</code> (<code>sum(append(xs, ys)) == add(sum(xs), sum(ys))</code>, 13 steps) and <code>sum_reverse</code> (<code>sum(reverse(xs)) == sum(xs)</code>, 11 steps), covering empty lists through the base cases. Limits: Nat/<code>List&lt;Nat&gt;</code> model only; no negative Int sums, machine overflow, <code>List&lt;Int&gt;</code> ordering, sorting algorithms or size caps.</li>
          <li><b>Counts:</b> <code>stdlib/wideproof.vel</code> checks <b>34 theorems / 159 steps</b> with <b>281 explanation claims</b>; <code>stdlib/mathproof.vel</code> checks <b>20 theorems / 194 steps</b> with <b>268 explanation claims</b>; all six proof files check <b>90 theorems / 586 steps</b>.</li>
          <li><b>E0339 and REPL:</b> a same-scope <code>let</code>/<code>var</code> redeclaration of an immutable binding is <code>error[E0339]: let binding \`x\` shadows an immutable binding \`x\` in the same scope</code> with <code>= help: use a new name, for example \`x2\`, or declare \`var x\` and assign to it</code>, identical on C and Wasm. <code>velith repl</code> adds persistent history (<code>~/.velith_repl_history</code> or <code>VELITH_REPL_HISTORY</code>), <code>:history</code>, and JSON <code>:save [path]</code> / <code>:load [path]</code> (default <code>.velith-repl-session.json</code>) validated by the normal checker. Limits: local plain JSON, no encryption, no merge, no completion or in-REPL proof checking. <code>compiler/tests/v088.test.ts</code> adds 5 Node tests (496 total).</li>
        </ul>
        <p class="app-hint">Full rules and limits are in <a href="https://github.com/opencodepers/velith/blob/main/docs/spec/50-user-enum-schema-int-division-sum-lemmas-e0339-and-repl-persistence.md">spec chapter 50</a>. General enum induction is still open: the v0.88 schema is bounded to one enum per proof with Int/self fields and single-match structural model functions.</p>
      </section>
```

Also update the "What this does not prove" section: keep the v0.87 history bullet, and add a v0.88 bullet stating the same bounded-schema limits and that Int division/remainder/ordering theorems hold only for the stated non-zero syntactic divisors, with no machine overflow proof.

## 5. `docs/errors.html` and `docs/language-enums.html` new v0.88 content

- In `docs/errors.html`, after the `E0338` card (`id="ex9"` area, before card 10), add a v0.88 card for `E0339` with a real runnable example compiled by `docs/playground-compiler.js` and the exact Wasm output:

```velith
fn main() {
    let x = 1
    let x = 2
    print(x)
}
```

shows:

```
error[E0339]: let binding `x` shadows an immutable binding `x` in the same scope
 --> main.vel:3:9
  |
3 |     let x = 2
  |         ^
  = help: use a new name, for example `x2`, or declare `var x` and assign to it
```

Use the same card markup as the `E0338` card (`data-run`, source/output/status/entry, a `v0.88 · E0339` meta, and a link to spec chapter 16 and 50). `check_site.mjs` scans every `data-run` example and compares the shown output to the real Wasm output, so the shown diagnostic text must match exactly.

- In `docs/errors.html`, the v0.87 REPL card (`v0.87 · line-based REPL`) can stay as history; add one short note to it or a new line that v0.88 adds persistent history, `:history`, `:save` and `:load` (limits: plain local JSON, validated by the checker, replaces the session on load).
- In `docs/language-enums.html`, add a short note near the proofs link: v0.88 adds a bounded user-enum schema in `velith prove` (`PList` in `stdlib/wideproof.vel`, `wide_plist_len_append` by `enum_induction`); general enum induction is still open and limits are in spec chapter 50 schedule. No runtime language change is needed for the schema.

## 6. `scripts/check_site.mjs` version guards

- `const SITE_RELEASE = "0.87.0";` -> `const SITE_RELEASE = "0.88.0";`
- `siteFrontage === "0.87.0"` -> `siteFrontage === "0.88.0"`, and message `current site release label must read 0.87.0` -> `... 0.88.0`
- comment: `// Site frontage is v0.87.0; compiler and docs release is v0.87.0.` -> `// Site frontage is v0.88.0; compiler and docs release is v0.88.0.`
- `SITE_RELEASE === "0.87.0"` -> `SITE_RELEASE === "0.88.0"`, and message `site release constant is not 0.87.0` -> `... 0.88.0`

Do not change the `compiler/package.json` guard (already expects `0.88.0`) or the README status guard (already expects `v0.88.0` and `27 December 2026`).

## 7. Old test assertions after changing the static pages

Some release tests assert static pages or site labels contain `0.87.0`; after updating the static pages to `0.88.0`, change only those static page/label/SITE_RELEASE assertions to `0.88.0`. Files with current `0.87.0` static expectations include `v043` to `v064`, `v072`, `v074`, `v076` to `v080` under `compiler/tests/` (for example `docs/start.html`, `docs/chat.html`, `docs/auth.html`, `docs/deploy.html`, `docs/ops.html`, `docs/anchors.html`, `docs/canvas.html`, `docs/studio.html`). Do not change assertions that intentionally expect compiler/package/README/generated-data version `0.88.0` (`compiler/package.json`, `compiler/src/driver.ts`, `editors/vscode/package.json`, `scripts/install.sh`, `scripts/install.ps1`, `docs/built-data.js`, `docs/proof-data.js`, `docs/studio-gallery-data.js`, `docs/playground-compiler.js`, `tools/webgl-check.mjs`). Keep historical CHANGELOG/README/PROGRESS/TASKS assertions unchanged.

`docs/proofs.html` current-count assertions also move: `51 theorems, 397 steps` -> `53 theorems, 421 steps`; `18/170` -> `20/194`; the static `proofs.html` checks in `v073.test.ts` and any other `compiler/tests/` files that look for `51 theorems, 397 steps` or `31 theorems, 214 steps` (the animation pair stays `31 theorems, 214 steps`). Do not change generated `docs/proof-data.js` (already 53/421).

## 8. Do not change

- `docs/spec/**` and `docs/docs/spec/**`: already updated for v0.88.0 (chapters 50, 38, 13, 16, README); historical v0.82/v0.83/v0.84/v0.85/v0.86/v0.87 mentions stay.
- Generated/runtime files already at v0.88.0: `docs/built-data.js`, `docs/studio-gallery-data.js`, `docs/proof-data.js`, `docs/playground-compiler.js`. `docs/proofs.html` proof data generated from `docs/proof-data.js` must reflect 53/421 after your edit.
- The OpenHunts Club footer badge and its 195x42 CSS from main (#139), the Launch Llama badge, `docs/home.css` and the phone hero rules stay as they are.
- The website repo itself is not changed from this chat; this task is for the static frontage pages in the Velith repo.

## 9. Verify

Run `node scripts/check_site.mjs` from the repo root; it should pass with site-release checks looking for 0.88.0 and with every `data-run` example matching the real Wasm output. Confirm `grep -rn "0\\.87\\.0" docs --include="*.html"` finds no remaining current static labels/prose or current-version table headers (only historical release notes and historical feature sections). Run the compiler Node tests once after the test assertion updates if you touched them.
