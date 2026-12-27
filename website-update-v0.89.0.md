# Website chat task: update the static site frontage from v0.88.0 to v0.89.0

Copy this whole file into the website chat. In the merged repo, the compiler,
proof kernel, specs, README, generated data and playground are at **v0.89.0**,
while the static site frontage in this repo is still at **v0.88.0**. Update the
static frontage to v0.89.0 (if your checkout already shows a different current
version from an earlier website task, change that current version to v0.89.0;
the target strings below are v0.89.0). The compiler/package and README guards
in `scripts/check_site.mjs` already expect 0.89.0; only the site-release guards
and static pages move.

Measured facts for this update:

- Proof totals (`mathproof`, `animproof`, `mathx`, `example`): **57 theorems /
  447 steps**; `stdlib/mathproof.vel` **24 theorems / 220 steps** (**308
  explanation claims**), `stdlib/animproof.vel` stays **28 / 203**, `demos/mathx`
  stays **2 / 13**, `examples/animproof` stays **3 / 11**; animation pair stays
  **31 theorems / 214 steps**.
- `stdlib/wideproof.vel`: **48 theorems / 197 steps** (**365 explanation
  claims**); `mathproof` + `wideproof`: **72 theorems / 417 steps**; all six
  proof files: **108 theorems / 650 steps** (`220 + 203 + 197 + 13 + 11 + 6`).
- Kernel: **4148 formatted lines** (`stdlib/proof.vel`), no new axiom or
  trusted hole.
- Node tests: **502** (`compiler/tests/v089.test.ts` adds 6).

## 1. `docs/site-version.js`

Current file has **0.88.0** in six places:

- `(none) or "full" -> v0.88.0`
- `"slash" -> / v0.88.0`
- `"bare" -> 0.88.0`
- `"site" -> v0.88.0 (the current site release)`
- `var VERSION = "0.88.0";`
- `var SITE_RELEASE = "0.88.0";`

Change all of them to **0.89.0** / `v0.89.0` / `/ v0.89.0`.

## 2. Static `data-velith-version` labels: 56 labels on 33 pages

Change every static fallback label from `v0.88.0` to `v0.89.0`; for
`data-velith-version="slash"` change `/ v0.88.0` to `/ v0.89.0`; for
`data-velith-version="site"` change `v0.88.0` to `v0.89.0`.

Pages and label counts are the same as the previous frontage update:
`docs/anchors.html` 3, `anim.html` 2, `auth.html` 3, `canvas.html` 1,
`chat.html` 1, `crypto.html` 1, `deploy.html` 2, `design-system.html` 2
(site), `editors.html` 1, `email.html` 2, `errors.html` 1, `gl.html` 1,
`glfield.html` 1, `https-server.html` 2, `https.html` 1, `index.html` 8
(full=4, slash=3, site=1), `json.html` 1, `language-enums.html` 1,
`language-v019.html` 1, `motion.html` 2, `ops.html` 3, `orbit.html` 1,
`packages.html` 1, `proofs.html` 1, `serve.html` 2, `server.html` 1,
`signatures.html` 1, `studio-gallery.html` 2, `studio.html` 2, `tide.html` 2,
`tls.html` 1, `wordfreq.html` 1, `ws.html` 1.

On `docs/index.html`, the exact old label strings are:
- `<span data-velith-version="slash">/ v0.88.0</span>` -> `/ v0.89.0`
- `<i data-velith-version="slash">/ v0.88.0</i>` -> `/ v0.89.0`
- `<span data-velith-version>v0.88.0</span>` -> `v0.89.0`
- `<span data-velith-version="site">v0.88.0</span>` -> `v0.89.0`
Also if the home page still has the `→ velith 0.88.0` example, change it to
`→ velith 0.89.0`.

On `docs/design-system.html` both labels use `data-velith-version="site"`;
change `v0.88.0` to `v0.89.0`; keep `Primer baseline v0.68.1`.

## 3. Current-release prose strings to update

Replace `v0.88.0` / `0.88.0` with `v0.89.0` / `0.89.0` in current-release
strings only (keep historical v0.82-v0.88 feature prose and section anchors):

- `docs/anchors.html`: meta description `in Velith v0.88.0` -> `0.89.0`;
  table header `<th>Protected now (v0.88.0)</th>` -> `(v0.89.0)`; all 7
  `data-label="Protected now (v0.88.0)"` -> `(v0.89.0)`.
- `docs/auth.html`: table header and all 8 data-label `Protected now (v0.88.0)`
  -> `(v0.89.0)`.
- `docs/email.html`: table header and all 5 data-label `Protected now (v0.88.0)`
  -> `(v0.89.0)`.
- `docs/ops.html`: all `Protected now (v0.88.0)` headers/data-labels -> `(v0.89.0)`.
- `docs/canvas.html`, `docs/gl.html`, `docs/glfield.html`, `docs/motion.html`,
  `docs/orbit.html`, `docs/studio.html`, `docs/tide.html`, `docs/charness` etc:
  any current-release version labels in labels/kickers/headers -> `v0.89.0`.
- `docs/deploy.html`, `docs/start.html`, `docs/index.html`: release archive and
  tag names in current release prose (`velith-v0.88.0.tar.gz`,
  `velith-v0.88.0.zip`, `v0.88.0`) -> `v0.89.0`.
- `docs/editors.html`, `docs/language-enums.html`, `docs/language-v019.html`,
  `docs/benchmarks.html`: current version in labels/meta -> `v0.89.0`.
- `docs/errors.html`: current version labels and `v0.88 ·` current-section
  badges stay historical; add a new `v0.89 · E0340` card as in section 5.

Search `grep -rn "0\\.88\\.0" docs --include="*.html"` after the label edit
and keep only historical release notes/history and the v0.88 proofs section.

## 4. `docs/proofs.html` current counts and new v0.89 section

Current strings to change:

- Line 8 meta description: `Velith proofs in v0.88.0` -> `v0.89.0`.
- Lead paragraph: keep the v0.88 clause and add a v0.89 clause naming several
  independent user enums and Bool in the bounded schema (`BList`,
  `wide_two_enums`; general enum induction still open with exact limits in
  spec chapter 51), Int division/remainder edge laws and stated runtime rules
  (`E0331` zero divisor, `E0330` overflow, no Int floor/ceil operators, false
  `idiv(7, 0) == 0`/`irem(7, 0) == 0` fail `P004`), `product`/`sum_map_inc`,
  `E0340` and REPL `:type`.
- Totals line: change
  `53 theorems, 421 steps (20/194 in <code>stdlib/mathproof.vel</code>, 28/203 in <code>stdlib/animproof.vel</code>, 2/13 in <code>demos/mathx.vel</code>, 3/11 in <code>examples/animproof.vel</code>)`
  to
  `57 theorems, 447 steps (24/220 in <code>stdlib/mathproof.vel</code>, 28/203 in <code>stdlib/animproof.vel</code>, 2/13 in <code>demos/mathx.vel</code>, 3/11 in <code>examples/animproof.vel</code>)`.
  The animation pair stays `31 theorems, 214 steps`.
- Kernel section (`id="kernel"`): header meta
  `stdlib/proof.vel · 4074 lines (formatted)` -> `4148 lines (formatted)`;
  the largest kernel limit bullet changes `4074` to `4148 lines` and says
  v0.89 adds the extended multi-enum/Bool schema, Int edge reductions and
  `product`/unit `mul` rules with no new axioms.
- Limits bullet for enum proofs: replace the v0.88 one-enum text with
  `Several independent user enums and Bool fields/params/returns are accepted in one proof file; general unconstrained enum induction is still open. Exact limits: no mutual recursion, no type parameters, no Nat/String/List fields, no nested patterns, no if/arbitrary expressions in model functions (spec chapter 51).`
- Add a new section after `id="v088"` and before `id="kernel"`:

```html
      <section class="tool-card Box" id="v089" aria-labelledby="v089-title" data-vc="card">
        <div class="tool-head Subhead d-flex flex-items-center flex-justify-between">
          <span class="label Label Label--secondary" id="v089-title" data-vc="badge" data-variant="neutral">Multi-enum/Bool schema, Int edge cases, product and sum_map_inc, E0340 and REPL :type (v0.89.0)</span>
          <span class="meta Text text-small color-fg-muted">48 wideproof theorems, 197 steps · 365 claims · limits measured</span>
        </div>
        <ul class="app-notes">
          <li><b>Extended bounded schema:</b> a proof file may now declare several independent user enums with <code>Int</code>, <code>Bool</code> or own-enum fields; model functions may take/return Bool and use Bool literals, with per-variant owners and globally unique constructor terms. <code>enum_induction</code> picks the target enum from the goal's <code>forall</code> type. <code>stdlib/wideproof.vel</code> declares <code>enum BList { BNil, BCons(Bool, BList) }</code>, <code>blen</code>, <code>bappend</code>, <code>bfirst(xs: BList, d: Bool) -&gt; Bool</code> and proves <code>wide_blist_len_append</code> (8 steps), <code>wide_blist_first</code> (2) and <code>wide_two_enums</code> (6, PList and BList together). A drifted Bool arm using <code>if</code> fails <code>P013</code>. General unconstrained enum induction is still open: no mutual recursion, type parameters, Nat/String/List fields, nested patterns or if/arbitrary expressions in model functions. Kernel <b>4148 formatted lines</b>, no new axiom or trusted hole.</li>
          <li><b>Int division/remainder edge laws:</b> the kernel adds direct <code>idiv</code>/<code>irem</code> reductions for negative syntactic divisors, zero dividend, self divisor and unit divisors. Eleven new 2-step theorems: <code>wide_int_div_zero_dividend</code>, <code>wide_int_rem_zero_dividend</code>, <code>wide_int_div_self_pos</code>, <code>wide_int_rem_self_pos</code>, <code>wide_int_div_neg_divisor_law</code>, <code>wide_int_rem_neg_divisor_law</code>, <code>wide_int_div_by_one</code>, <code>wide_int_rem_by_one</code>, <code>wide_int_div_by_neg_one</code>, <code>wide_int_rem_by_neg_one</code> and <code>wide_int_rem_bounds_neg</code>. Division by zero stays undefined in proofs: false <code>idiv(7, 0) == 0</code> and <code>irem(7, 0) == 0</code> fail <code>P004</code> naming the unreduced terms. Runtime rules: zero divisor <code>E0331</code>; overflow <code>E0330</code> for <code>MIN / -1</code>, add/sub/mul/negation; <code>MIN % -1 == 0</code>; truncation toward zero. The language has no Int floor/ceil division operators (<code>math::floor</code>/<code>math::ceil</code> are Float only).</li>
          <li><b>Stdlib product and sum_map_inc:</b> <code>stdlib/mathproof.vel</code> adds runtime <code>fn product(xs: List&lt;Int&gt;) -&gt; Int</code> (empty product 1) and a fixed kernel <code>product</code> model function. Proved: <code>product_nil</code> (1 step), <code>product_zero_elem</code> (2), <code>product_single</code> (2) and <code>sum_map_inc</code> (<code>sum(map_inc(xs)) == add(sum(xs), len(xs))</code>, 21). Limits: Nat/<code>List&lt;Nat&gt;</code> model only; <code>product_append</code>, <code>product_reverse</code>, Nat multiplication associativity/commutativity, negative Int lists and machine overflow are not proved.</li>
          <li><b>Counts:</b> <code>stdlib/wideproof.vel</code> checks <b>48 theorems / 197 steps</b> with <b>365 explanation claims</b>; <code>stdlib/mathproof.vel</code> checks <b>24 theorems / 220 steps</b> with <b>308 explanation claims</b>; the pair checks <b>72 theorems / 417 steps</b>; all six proof files check <b>108 theorems / 650 steps</b>.</li>
          <li><b>E0340 and REPL :type:</b> a same-scope <code>let</code>/<code>var</code> redeclaration of a mutable binding is <code>error[E0340]: binding \`x\` is already declared as a mutable binding in the same scope</code> with <code>= help: assign to \`x\` instead of declaring it again</code>, identical message, help and name span on C and Wasm. <code>velith repl [--wasm]</code> adds <code>:type &lt;expr&gt;</code>, which compiles with stored definitions/bindings and prints <code>expr: Type</code> without running it (for example <code>double(3): Int</code>, <code>"a" + "b": String</code>, <code>xs: List&lt;Int&gt;</code>); errors keep the session, empty argument prints <code>error[E0405]: :type needs an expression</code>. <code>compiler/tests/v089.test.ts</code> adds 6 Node tests (502 total).</li>
        </ul>
        <p class="app-hint">Full rules and limits are in <a href="https://github.com/opencodepers/velith/blob/main/docs/spec/51-multi-enum-bool-schema-int-edges-product-e0340-repl-type.md">spec chapter 51</a>, with the rewritten schema limits in <a href="https://github.com/opencodepers/velith/blob/main/docs/spec/50-user-enum-schema-int-division-sum-lemmas-e0339-and-repl-persistence.md">spec chapter 50</a>. General enum induction, machine overflow proofs and the debugger remain open. The WebGL browser harness was SKIPPED in this environment (missing Chromium system libraries, no root), so no new browser pixels/frame rate is claimed.</p>
      </section>
```

Also update the "What this does not prove" section with a v0.89 bullet:
schema still bounded (no mutual recursion/type params/Nat/String/List fields/
nested patterns/if in model functions); `product` laws stay in Nat/List<Nat>;
`product_append`/`product_reverse` remain open; Int edge theorems do not model
division by zero or machine overflow.

## 5. `docs/errors.html` and `docs/language-enums.html` new v0.89 content

- In `docs/errors.html`, add an `E0340` card with a runnable example and the
  exact Wasm output:

```velith
fn main() {
    var x = 1
    var x = 2
    print(x)
}
```

shows:

```
error[E0340]: binding `x` is already declared as a mutable binding in the same scope
 --> main.vel:3:9
  |
3 |     var x = 2
  |         ^
  = help: assign to `x` instead of declaring it again
```

Use the same card markup as the other error cards (`data-run`, source/output/
status/entry, `v0.89 · E0340` meta, spec chapter 16 and 51 links).
`check_site.mjs` scans every `data-run` example and compares shown output to
real Wasm output, so the text must match exactly.

- In `docs/errors.html`, the REPL card can keep its v0.87/v0.88 history and add
  a v0.89 line for `:type`: real transcript from piped `velith repl`:

```
:type double(3)
double(3): Int
:type "a" + "b"
"a" + "b": String
:type
error[E0405]: :type needs an expression
 = help: use :type 1 + 2 or :type base
```

Limits: `:type` prints inferred type text only, does not run the expression,
and errors keep the session.
- In `docs/language-enums.html`, add a v0.89 note near the proofs link: the
  bounded schema now supports several independent enums and Bool fields/params/
  returns (`BList`, `wide_two_enums` in `stdlib/wideproof.vel`), Int division
  edge laws and runtime rules are in spec chapters 16/50/51; general enum
  induction is still open. No runtime language change is needed for the schema.

## 6. `scripts/check_site.mjs` version guards

The current branch has site frontage at v0.88.0 and compiler/docs at 0.89.0:

- `const SITE_RELEASE = "0.88.0";` -> `const SITE_RELEASE = "0.89.0";`
- `siteFrontage === "0.88.0"` -> `"0.89.0"`, message `current site release label must read 0.88.0` -> `0.89.0`
- comment `// Site frontage is v0.88.0; compiler and docs release is v0.89.0.` -> `// Site frontage is v0.89.0; compiler and docs release is v0.89.0.`
- `SITE_RELEASE === "0.88.0"` -> `"0.89.0"`, message `site release constant is not 0.88.0` -> `0.89.0`

Do **not** change the `compiler/package.json` guard (already expects `0.89.0`)
or the README status guard (already expects `v0.89.0` and `27 December 2026`).
The v0.88 proofs page guards stay historical; new v0.89 guards can be added
once the section exists.

## 7. Old test assertions after changing the static pages

Some release tests assert static pages or site labels contain `0.88.0`; after
updating the static pages to `0.89.0`, change only those static page/label/
SITE_RELEASE assertions to `0.89.0`. Files with current `0.88.0` static
expectations include `v043` to `v079` under `compiler/tests/` (for example
`docs/start.html`, `docs/chat.html`, `docs/auth.html`, `docs/deploy.html`,
`docs/ops.html`, `docs/anchors.html`, `docs/canvas.html`, `docs/studio.html`,
`docs/proofs.html`, `v080.test.ts` `SITE_RELEASE = "0.88.0"`). Do not change
assertions that intentionally expect compiler/package/README/generated-data
version `0.89.0` (`compiler/package.json`, `compiler/src/driver.ts`,
`editors/vscode/package.json`, `scripts/install.sh`, `scripts/install.ps1`,
`docs/built-data.js`, `docs/proof-data.js`, `docs/studio-gallery-data.js`,
`docs/playground-compiler.js`, `tools/webgl-check.mjs`). Keep historical
CHANGELOG/README/PROGRESS/TASKS assertions unchanged.

`docs/proofs.html` current-count assertions also move:
`53 theorems, 421 steps` -> `57 theorems, 447 steps`, `20/194` -> `24/220`
(in `v073.test.ts` and any other `compiler/tests/` files that look for the
static proofs page counts; the animation pair stays `31 theorems, 214 steps`).
Do not change generated `docs/proof-data.js` (already 57/447).

## 8. Do not change

- `docs/spec/**` and `docs/docs/spec/**`: already updated for v0.89.0
  (chapters 50/51 and 07/13/16/38, README); historical v0.82-v0.88 mentions
  stay.
- Generated/runtime files already at v0.89.0: `docs/built-data.js`,
  `docs/studio-gallery-data.js`, `docs/proof-data.js`,
  `docs/playground-compiler.js`. `docs/proofs.html` proof data generated from
  `docs/proof-data.js` must reflect 57/447 after your edit.
- The OpenHunts Club footer badge and its 195x42 CSS from main (#139), the
  Launch Llama badge, `docs/home.css` and the phone hero rules stay as they
  are.
- The website repo itself is not changed from this chat; this task is for the
  static frontage pages in the Velith repo.

## 9. Verify

Run `node scripts/check_site.mjs` from the repo root; it should pass with
site-release checks looking for 0.89.0 and with every `data-run` example
matching the real Wasm output. Confirm `grep -rn "0\\.88\\.0" docs --include="*.html"`
finds no remaining current static labels/prose or current-version table headers
(only historical release notes and historical feature sections). Run the
compiler Node tests once after the test assertion updates if you touched them
(502 tests).
