# 38. Proofs in Velith (v0.81.0)

Status: **Implemented** in v0.65.0 (D-0121, D-0122); widened in v0.81.0.
Tests: `compiler/tests/v065.test.ts`..`v081.test.ts`.
A proof is carried by a normal `.vel` file, checked by a kernel written in
Velith, and re-checked in one command with `velith prove`. Explanations are
generated and checked for drift with `velith explain`.

## 38.1 What a proof looks like

A proof is a top-level `proof` block in the same `.vel` file as the function
it is about:

```vel
// Sum the integers from 1 to n (0 when n <= 0).
fn sum_to(n: Int) -> Int { ... }

// Every natural number n is at most n + b.
proof leq_n_add about sum_to {
    theorem forall hn1: Nat. forall hb: Nat. leq(hn1, add(hn1, hb)) == true
    step base: forall hb: Nat. leq(0, add(0, hb)) == true by intro {
        given hb: Nat
        step body: leq(0, add(0, hb)) == true by reduce
    }
    step step: forall hn1: Nat. (forall hb: Nat. leq(hn1, add(hn1, hb)) == true) -> (forall hb: Nat. leq(succ(hn1), add(succ(hn1), hb)) == true) by intro {
        given hn1: Nat
        assume ih: forall hb: Nat. leq(hn1, add(hn1, hb)) == true
        step inner: forall hb: Nat. leq(succ(hn1), add(succ(hn1), hb)) == true by intro {
            given hb: Nat
            step ihb: leq(hn1, add(hn1, hb)) == true by forall_elim using ih with hb
            step body: leq(succ(hn1), add(succ(hn1), hb)) == true by hyp using ihb
        }
    }
    step main: forall hn1: Nat. forall hb: Nat. leq(hn1, add(hn1, hb)) == true by nat_induction using base, step
}
```

`proof NAME about FN { ... }` names the theorem and the function it concerns.
`theorem FORMULA` is the statement to prove. The remaining items are proof
steps and block items:

- `step NAME: FORMULA by RULE`
- `step NAME: FORMULA by RULE using FACT, ...` (facts are earlier steps,
  assumptions in scope, or earlier checked theorem names in the project)
- `step NAME: FORMULA by RULE using FACT with TERM` (witness for
  `forall_elim`, `exists_intro`, `exists_elim`, `nat_induction`,
  `list_induction`)
- `step NAME: FORMULA by intro { given x: TYPE; assume h: FORMULA; ... }`
  (block rules)
- `given NAME: TYPE` and `assume NAME: FORMULA` appear only inside a block.

`proof`, `about`, `theorem`, `step`, `given`, `assume`, `by`, `using`, `with`
and `intro` are contextual identifiers, not new lexer keywords. Proof blocks
parse into the AST (`ProofDecl`, `ProofBlockItem`, `ProofFormula`,
`ProofTerm`, `ProofType`), are printed by `velith fmt`, skipped by `velith
lint` where appropriate, and are understood by the LSP. Type checking of the
surrounding program is unchanged; proof formulas are checked by the proof
kernel, not by the expression type checker.

## 38.2 Formula and term grammar

The typed universe of the kernel is natural numbers, lists of naturals,
booleans, signed integers and binary trees:

- Types: `Nat`, `List<Nat>`, `Bool`, `Int`, `Tree`.
- Terms: variable names, natural and shifted literals, `succ(t)`,
  `cons(t, ts)`, `nil`, `true`, `false`, `leaf()`, `node(n, l, r)`, and calls
  `fn(arg, ...)` over the kernel's fixed definitions and the spec function
  names. v0.81 adds boolean `not`, `andb`, `orb`; integer `iadd`, `isub`,
  `ineg`, `imul`, `ileq` (negative literals like `-3` are accepted in proof
  terms); and tree `tsize`, `tsum`, `tmirror`.
- Formulas: `t1 == t2`, `A && B`, `A -> B`, `forall x: TYPE. A`,
  `exists x: TYPE. A`. A numeric literal is accepted where `Nat` or `Int` is
  expected; variables keep their declared type.

Formulas are serialized to s-expressions for the kernel. Matching uses the
binder names written in the source; there is no alpha-renaming. The maths
library therefore uses distinct binder names in lemmas and proofs.

The spec functions in `stdlib/mathproof.vel` use Velith `Int` and
`List<Int>` with non-negative values. Those old theorems still live in the
`Nat` and `List<Nat>` universe and the old runtime bridge feeds only
non-negative inputs. v0.81 adds `Bool`, `Int` and `Tree` quantifiers and
terms; the `Int` universe is signed mathematical integers abstracted by the
kernel, while Velith `Int` values are fixed-width machine integers with
wrapping overflow. Machine overflow is **not** covered by proofs.

## 38.3 Kernel and rules

The kernel is `stdlib/proof.vel`, a normal Velith library (~2347 formatted
lines, one file) compiled by the Velith compiler to WebAssembly and run by
`velith prove`. It contains no tactics engine, search, or automation. It
parses one JSON certificate and checks each step with exactly one named rule:

| Rule | What it checks |
| --- | --- |
| `refl` | `t == t` after reduction of both sides |
| `reduce`, `unfold` | equality whose two sides reduce to the same term by the kernel's fixed definitions |
| `sym` | reverses a cited equality |
| `trans` | chains two cited equalities |
| `subst` | replaces one occurrence of one side of a cited equality in a reflexive marker formula and yields the target |
| `hyp` | restates a cited fact with a formula that matches after reduction |
| `and_intro`, `and_left`, `and_right` | conjunction introduction and projection |
| `imp_elim` | applies a cited implication to a cited antecedent |
| `forall_elim` | instantiates a cited `forall` with a witness term; rejects capture |
| `exists_intro` | proves an existential from its body and a witness |
| `exists_elim` | eliminates a cited existential through a cited `forall` implication; witness must not occur in the conclusion |
| `nat_induction` | combines a base case and a step case `forall n. P(n) -> P(succ(n))` into `forall n. P(n)` |
| `list_induction` | combines a `nil` base and a `cons` step case into `forall xs. P(xs)` |
| `bool_cases` | combines the cited `P(true)` and `P(false)` facts into `forall b: Bool. P(b)` |
| `tree_induction` | combines the cited `P(leaf())` base and `forall n l r. P(l) -> P(r) -> P(node(n, l, r))` step into `forall t: Tree. P(t)` |
| `intro` | introduces the block's `given` variables and `assume` facts, then checks the block's target |

Every step's conclusion is checked by construction: if it does not follow
from the cited facts under the rule, the kernel rejects it. There are no
admitted holes, no `sorry`, and no axioms beyond the trusted base below.

### Error codes

| Code | Meaning |
| --- | --- |
| `P001` | certificate or parse problem, unreadable path |
| `P002` | unknown fact used in `using` |
| `P003` | type error in a term or formula |
| `P004` | rule mismatch, failed equality, or unknown rule |
| `P005` | induction base or missing facts / wrong fact count |
| `P006` | induction step or induction hypothesis mismatch |
| `P007` | malformed step, duplicate or missing names |
| `P008` | unproved lemma used as proved, or proof dependency cycle |
| `P010` | proof target function missing in the file |
| `P011` | missing explanation file |
| `P012` | explanation claim drift (names the drifted claim) |

Errors carry file, line, theorem, step, message and the expected fact or
shape. The command exits 1 on the first failing theorem and still reports the
theorems already checked in `--json` output.

## 38.4 Trusted base and axioms

The trusted base is:

1. `stdlib/proof.vel` and its fixed reduction definitions for `succ`, `cons`,
   `add`, `mul`, `len`, `append`, `reverse`, `sum`, `sum_pos`, `map_inc`,
   `map_inc2`, `sum_to`, `leq`, the v0.81 Bool operations (`not`, `andb`,
   `orb`), Int operations (`iadd`, `isub`, `ineg`, `imul`, `ileq`) and Tree
   model (`leaf()`, `node`, `tsize`, `tsum`, `tmirror`).
2. The Velith compiler and Wasm runtime used to compile and execute the
   kernel.
3. The TypeScript loader in `compiler/src/proof.ts` that parses source proof
   blocks, builds the certificate, rejects a missing `about` function (P010),
   duplicate theorem names (P007) and dependency cycles (P008) before the
   kernel runs.

There are no other axioms. The kernel's rules are the proof rules; the
reduction table is the trusted definition of the spec functions. The kernel
is not formally verified: its own correctness is trusted, and the compiler
that compiles it is trusted. The formatted kernel is larger than the
"few hundred lines" goal (2970 lines in v0.81; 2347 after v0.73; 2220 before
v0.73), so its size is reported honestly as part of the trusted base. No
axioms and no trusted holes were added for Bool, Int or Tree.

## 38.5 The maths library

`stdlib/mathproof.vel` defines real Velith spec functions (`append`,
`reverse`, `sum`, `sum_pos`, `map_inc`, `map_inc2`, `add`, `mul`, `leq`) and
16 kernel-checked theorems:

- `append_nil`, `append_cons`, `append_assoc`, `len_append`
- `reverse_append`, `reverse_reverse`, `len_reverse`
- `add_zero_right`, `add_succ_right`, `add_comm`, `add_assoc`
- `map_len`, `map_fusion`
- `exists_add_one`
- `sum_pos_ge_len`: `forall xs: List<Nat>. exists k: Nat. sum_pos(xs) == add(len(xs), k)`.
  The naive `sum >= len` is false for `[0]`; `sum_pos` adds 1 per element.
- `mul_distrib`: `a * (b + c) == a*b + a*c`

`demos/mathx.vel` adds `leq_n_add` and `sum_to_ge_n` for the demo loop
`sum_to` (2 theorems, 13 steps). Together `velith prove` checks **18
theorems, 180 steps** for those two files (44 theorems, 360 steps with the v0.73 animation library and example; chapter 43). No lemma without a checked proof can be used: an
unproved or later theorem is rejected with P008.

Not proved: a `sort` ordered/same-elements theorem (no `sort` spec lemma
exists), anything over `List<Int>`, `List<Bool>` or `List<Tree>`, and general
Int induction or commutativity (v0.81 Int proofs are rewrite/constant-folding
laws).

## 38.6 Commands

```sh
velith prove [--json] [--quiet] FILE_OR_DIR ...
velith explain FILE_OR_DIR ...
velith explain --check FILE_OR_DIR ...
npm run prove
npm run explain
npm run test:proof
```

`velith prove` checks every theorem in the given files or directories in
source order, prints each theorem with step count and time, and prints the
summary `checked N theorem(s), M step(s); checker X ms, kernel compile Y ms`.
It exits 0 only when all theorems check. `--json` emits
`{ "ok": true, "kernel": "stdlib/proof.vel", "kernelLines": ..., "theorems": [...] }`
or `{ "ok": false, "code": ..., ... }`. `--quiet` prints nothing on success.

For the combined maths library and demo, a representative run reports
18 theorems, 180 steps, about 90–130 ms checker time after 75–100 ms kernel
compile (timings vary per run). `stdlib/proof.vel` is compiled to Wasm once
per process and reused for all theorems.

## 38.7 `velith explain` and anti-staleness

`velith explain FILE` generates `FILE.explain.txt` (replacing `.vel` with
`.explain.txt`) from the source: the description comment above each function,
the SHA-256 of each function's exact source slice, and every checked theorem
with its promise formula, step count, each step's rule, cited facts and
formula. The plain text is followed by machine-readable `Claim` lines.

`velith explain --check FILE` re-derives the expected claims from the current
source and kernel and compares them with the committed text. Any edit to the
function code, its description, the proof, or a claim line makes the check
fail with `P012` naming the drifted claim (for example `code sum_to`,
`description sum_to`, `proof leq_n_add`, or `step leq_n_add/base>body`).
Generated files are committed next to the source:
`stdlib/mathproof.explain.txt` (227 claims, 16 theorems) and
`demos/mathx.explain.txt` (21 claims, 2 theorems).

## 38.8 Runtime bridge (testing, not proof)

The proof talks about the kernel's definitions of the spec functions, and
compiled code may drift from those definitions. `compiler/tests/v065.test.ts`
compiles `stdlib/mathproof.vel` functions to **C (native)** and **Wasm** and
runs a deterministic randomized test over 200 generated lists of
non-negative numbers (lengths 0–8, values 0–5). For each input both back ends
compare the compiled functions with independent reference loops for:

- `reverse`: length preserved and `reverse(reverse(xs)) == xs`
- `append`: same result as a reference concatenation and length is the sum
- `map_inc`: same result as a reference map and length preserved
- `map_inc(map_inc(xs)) == map_inc2(xs)` (map fusion)
- `sum` and `sum_pos`: equals reference loops; `sum_pos(xs) >= len(xs)` and
  `sum_pos(xs) == sum(xs) + len(xs)`
- `add`, `mul`, `leq`: commutativity, distribution, and `leq(a, a + b)`

Both back ends must print `bridge ok` and `0` failures. This bridge is
**testing, not proof**: it catches drift on those random inputs on those two
back ends, not for all inputs, and it does not verify the compiler, runtime,
or machine arithmetic.

## 38.9 What this does not prove

- No compiler correctness: the kernel is compiled by the same compiler that
  compiles user programs. Nothing proves that C/Wasm output matches source
  semantics.
- No integer overflow or memory safety proof: `Nat` is mathematical; `Int`
  is a machine integer with wrapping overflow. No theorem covers overflow,
  allocation, bounds or aliasing.
- No concurrency reasoning: no threads, races, atomics or async.
- No sorting theorem (see 38.5).
- v0.81 really checks `Bool`, `Int` and `Tree` laws, but the `Tree` proofs
  reason about the kernel's Tree model only: Velith has no recursive enum, so
  there is no compiled Velith tree function for the runtime bridge. The Bool
  and Int laws are checked on compiled Velith functions by the v0.81 bridge
  over 120 samples on C and Wasm (testing, not proof). Constant folding inside
  the kernel uses Wasm `Int` arithmetic, so proofs do not cover literals
  beyond 64-bit range or any machine overflow.
- The runtime bridge is testing, not proof.
- Proof blocks are checked but do not alter code generation; the C/Wasm
  back ends ignore them.

## 38.10 Tests and gates

`compiler/tests/v065.test.ts` covers: 18 theorems / 180 steps check; human,
JSON and quiet prove output; six negative cases (false statement P004,
missing induction case P005, bad induction hypothesis P006, unavailable fact
P002, unproved lemma P008, dependency cycle P008) with exit 1 and messages;
explain generation and P012 drift for both edited claims and edited source;
the C and Wasm runtime bridge; LSP diagnostics and proof-step hover.
`scripts/doc_counts.mjs` `EXPECTED_NODE_TESTS` moves 352 -> 358.
Gates: `npx tsc --noEmit`, `npm run fmt:check`, `npm run lint`,
`node scripts/check_site.mjs`, `node scripts/check_demos.mjs`, `npm test`,
plus `npm run prove` and `npm run explain`. CI workflow changes remain
blocked on token workflow scope; the same checks are run locally as npm/
script commands and CI does not run them yet.

## 38.11 v0.73 additions: animation proofs

v0.73 keeps every v0.65 rule, the Nat/List<Nat> universe and the original 16
maths theorems (and the 2 demo theorems) unchanged, and adds
`stdlib/animproof.vel` with nine animation model functions and **23 checked
theorems, 169 steps** (18 promise theorems including concrete cases and a
minimum helper, plus 5 local arithmetic lemmas for self-contained
explanations). The combined run with the original maths library and demo
checks **44 theorems, 360 steps**; see chapter 43 for the full mapping,
proven vs only-tested scope, kernel additions (`min`, `sub`, `div`; kernel
now 2347 formatted lines, no new rules), the self-contained
`examples/animproof.vel` example (3 theorems, 11 steps), the generated
`docs/proof-data.js` and the demo proof blocks. `stdlib/animproof.explain.txt`
has 256 claims for 23 theorems; `examples/animproof.explain.txt` has 26
claims for 3 theorems. `compiler/tests/v073.test.ts` adds 5 tests: proofs and
counts, generated proof data, a false animation claim rejected with P004, and
a 300-sample C/Wasm runtime bridge over the animation models and real timeline
functions (testing, not proof).

## 38.12 v0.74 additions: running fixed-point core

v0.74 keeps every v0.65-v0.73 rule and the kernel at 2347 lines, and adds
two running functions to `stdlib/animproof.vel`: `fixed_scalar_num` (scaled
linear numerator `lo * scale + span * weight`) and `fixed_weight` (weight
clamp). `stdlib/timeline.vel` wraps them as `fixed_scalar_sample` and
`fixed_blend_weight`, and the real demos `motion.vel` and `tide.vel` call
those wrappers for visible camera lift and camera radius.

Five new theorems about these functions are checked by the existing kernel:
`fixed_scalar_lower_bound`, `fixed_scalar_upper_bound`,
`fixed_scalar_concrete`, `fixed_weight_within_range` and
`fixed_weight_concrete`. `stdlib/animproof.vel` now checks **28 theorems,
203 steps**; with the original maths library and demo the combined run checks
**49 theorems, 394 steps**; the animation library plus example capture checks
**31 theorems, 214 steps**. `stdlib/animproof.explain.txt` has 309 claims;
`examples/animproof.explain.txt` has 26 claims.

Proven: the integer core stays inside `lo * scale .. lo * scale + span *
scale` for Nat inputs with `weight <= scale` (represented as `scale = weight
+ slack`), and the Nat-model clamp stays in `0..scale`, plus concrete cases.
Only tested, not proved: Float conversion and division rounding in
`fixed_scalar_sample`, negative raw weights and non-positive scale, Int
overflow, compiled Float timeline functions, WebGL pixels, loop seams and
arbitrary fractional delta splits. `compiler/tests/v074.test.ts` adds the
C/Wasm 300-sample bridge and a false fixed-point bound P004 case; see chapter
44 for the full v0.74 scope.

## 38.13 v0.81 additions: Bool, Int, Tree and the wallet example

v0.81 widens the ordinary proof universe instead of adding axioms. The parser
accepts `Bool`, `Int`, `List<Nat>` and `Tree` as proof types and negative
integer literals in proof terms; the kernel type-checks those types, reduces
their fixed operations, and adds two ordinary rules: `bool_cases` and
`tree_induction`. The kernel stays one Velith file and grows from 2347 to
2970 formatted lines with no holes, no `sorry` and no new axioms.

New library `stdlib/wideproof.vel` (10 theorems, 67 steps) with functions
`wide_not`, `wide_and`, `wide_or`, `wide_iadd`, `wide_isub`, `wide_ineg`,
`wide_add_nat` and a clearly marked `wide_tree_model` marker:

- Bool: `wide_not_not` = `forall b: Bool. not(not(b)) == b` by `bool_cases`
  on the two literals; `wide_and_true` = `forall b: Bool. andb(b, true) == b`
  by `reduce`.
- Int: `wide_int_sub_self` = `forall x: Int. isub(x, x) == 0`;
  `wide_int_add_neg` = `forall x: Int. iadd(x, ineg(x)) == 0`;
  `wide_int_cancel` = `forall a: Int. forall b: Int. isub(iadd(a, b), b) == a`;
  `wide_int_literal` = `iadd(-3, 5) == 2` (all by `reduce`).
- Nat helpers: `wide_add_succ_right` and `wide_add_comm` (8 and 13 steps) are
  repeated locally so the file checks alone.
- Tree: `wide_tree_size_mirror` = `forall t: Tree. tsize(tmirror(t)) == tsize(t)`
  and `wide_tree_sum_mirror` = `forall t: Tree. tsum(tmirror(t)) == tsum(t)`,
  both by `tree_induction` (17 steps each).

The plain-text explanation is generated and drift-checked:
`stdlib/wideproof.explain.txt` (109 claims, 10 theorems).
`examples/walletproof.vel` is the end-to-end example application: a small
signed-delta wallet with three real Velith functions, `wallet_apply`,
`wallet_undo` and `wallet_roundtrip`, and three kernel-checked properties
(`wallet_apply_zero`, `wallet_undo_neg`, `wallet_roundtrip_restores`; 3
theorems, 6 steps). `velith explain` writes `examples/walletproof.explain.txt`
(21 claims), which explains each function in plain words with its signature,
description, exact source SHA-256 and every proof step. `velith run
examples/walletproof.vel` prints `wallet start 100 after 125 undo 100
roundtrip 100`. With all six proof files, `velith prove` checks 62 theorems
and 467 steps; the new library and wallet example alone check 13 theorems
and 73 steps. `compiler/tests/v081.test.ts` (5 Node tests) checks these
counts, four negative cases (false Bool case P004, wrong Tree base P005,
false Int equality P004, rejected `List<Int>` E0201), the explanations, and
two 120-sample C/Wasm bridges over the compiled Bool/Int library functions
and the actual wallet functions (testing, not proof).
