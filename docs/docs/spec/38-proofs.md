# 38. Proofs in Velith (v0.82.0)

Status: **Implemented** in v0.65.0 (D-0121, D-0122); widened in v0.81.0; recursive enums and compiled-enum Tree proofs in v0.82.0.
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
| `chain_induction` | combines the cited `P(end())` base and `forall n: Nat. forall c: Chain. P(c) -> P(link(n, c))` step into `forall c: Chain. P(c)` (v0.87) |
| `int_induction` | combines a `P(0)` base, an up step `forall x: Int. P(x) -> P(iadd(x, 1))` and a down step `forall x: Int. P(x) -> P(isub(x, 1))` into `forall x: Int. P(x)` (v0.84) |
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
   `orb`), Int operations (`iadd`, `isub`, `ineg`, `imul`, `ileq`), Tree
   model (`leaf()`, `node`, `tsize`, `tsum`, `tmirror`), the v0.87 Chain
   model (`end()`, `link`, `clen`, `cappend`) and the v0.85
   `sorted` predicate (true for nil and one element; otherwise the first
   adjacent `leq` pair and the rest of the list).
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
"few hundred lines" goal (3379 lines in v0.87; 3169 in v0.86; 3154 in v0.85; 3126 in v0.84; 2970 lines in
v0.81; 2347 after v0.73; 2220 before v0.73), so its size is reported honestly
as part of the trusted base. No axioms and no trusted holes were added for
Bool, Int, Tree, Chain, sorted lists or Int multiplication.

## 38.5 The maths library

`stdlib/mathproof.vel` defines real Velith spec functions (`append`,
`reverse`, `sum`, `sum_pos`, `map_inc`, `map_inc2`, `add`, `mul`, `leq`,
`sorted` from v0.85) and 18 kernel-checked theorems:

- `append_nil`, `append_cons`, `append_assoc`, `len_append`
- `reverse_append`, `reverse_reverse`, `len_reverse`
- `add_zero_right`, `add_succ_right`, `add_comm`, `add_assoc`
- `map_len`, `map_fusion`
- `exists_add_one`
- `sum_pos_ge_len`: `forall xs: List<Nat>. exists k: Nat. sum_pos(xs) == add(len(xs), k)`.
  The naive `sum >= len` is false for `[0]`; `sum_pos` adds 1 per element.
- `mul_distrib`: `a * (b + c) == a*b + a*c`
- `sorted_cons` (v0.85): `forall x: Nat. forall y: Nat. forall ys: List<Nat>. andb(leq(x, y), sorted(cons(y, ys))) == true -> sorted(cons(x, cons(y, ys))) == true`;
  the cons step that says prepending `x` to a sorted list whose head is at
  least `x` keeps the list sorted.
- `sorted_unsorted_pair` (v0.85): `sorted(cons(2, cons(1, nil))) == false`,
  the checked counterexample that the predicate rejects `[2, 1]`.

`demos/mathx.vel` adds `leq_n_add` and `sum_to_ge_n` for the demo loop
`sum_to` (2 theorems, 13 steps). Together `velith prove` checks **20
theorems, 183 steps** for those two files (49 theorems, 376 steps with the v0.73 animation library and example; chapter 43). No lemma without a checked proof can be used: an
unproved or later theorem is rejected with P008.

Sorted lists (v0.85): only the `sorted` predicate, the `sorted_cons` cons
step and the `[2, 1]` counterexample are checked. A `sort` or insertion-sort
preservation theorem, a sorted-output/same-elements theorem and anything over
`List<Int>`, `List<Bool>` or `List<Tree>` are not proved. General Int
multiplication laws are proved since v0.86 (sections 38.16 and 38.17); general
enum induction remains open (only the fixed Chain subset is checked since v0.87) (Int addition commutativity is proved since v0.84).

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
20 theorems, 183 steps, about 130–190 ms checker time after 75–180 ms kernel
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
`stdlib/mathproof.explain.txt` (238 claims, 18 theorems) and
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
  in the kernel is signed mathematical integer arithmetic. Velith `Int`
  runtime arithmetic is checked since v0.84 (E0330/E0331) and recursion stops
  at 4096 frames (E0332), but no theorem covers machine overflow, stack
  depth, allocation, bounds or aliasing.
- No concurrency reasoning: no threads, races, atomics or async.
- No sorting algorithm theorem (see 38.5): only the `sorted` predicate,
  `sorted_cons` and the `[2, 1]` counterexample are checked; no `sort` or
  insertion-sort preservation, sorted-output or same-elements theorem exists.
- v0.81 added `Bool`, `Int` and `Tree` laws. v0.82 adds real recursive
  enums, so the `wide_tree_size_mirror` and `wide_tree_sum_mirror` proofs in
  `stdlib/wideproof.vel` are now checked against the compiled enum `Tree`
  through the Tree model bridge (section 38.14): their `about` function is
  the real `tmirror(t: Tree) -> Tree`. The bridge is a finite syntactic
  check by `velith prove` that the source enum has the kernel shape and that
  `tsize`, `tsum` and `tmirror` have the exact kernel recursion equations; it
  rejects drift with P013. It is not a proof of the compiler or runtime, and
  a Tree proof in a file that does not declare `enum Tree` still reasons
  about the kernel model only. The Bool, Int and Tree functions are also
  compared with reference results on samples on C and Wasm in
  `compiler/tests/v081.test.ts` and `v082.test.ts` (testing, not proof).
  Constant folding inside the kernel uses Wasm `Int` arithmetic, so proofs
  do not cover literals beyond 64-bit range or any machine overflow.
- The runtime bridge is testing, not proof.
- Proof blocks are checked but do not alter code generation; the C/Wasm
  back ends ignore them.

## 38.10 Tests and gates

`compiler/tests/v065.test.ts` covers: 20 theorems / 183 steps check; human,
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

New library `stdlib/wideproof.vel` (v0.81 had 10 theorems, 67 steps; v0.84
raises it to 11 theorems, 80 steps) with functions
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
`stdlib/wideproof.explain.txt` (109 claims / 10 theorems in v0.81; 125
claims / 11 theorems in v0.84).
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

## 38.14 v0.82 additions: recursive enums and Tree proofs on the compiled enum

v0.82 adds recursive enums to the language and moves the two Tree mirror
proofs from the v0.81 kernel-model marker onto a compiled Velith enum.

- **Syntax and type checking.** Enums can recurse directly (`enum Tree {
  Leaf, Node(Int, Tree, Tree) }`) or mutually. The parser already accepted
  the shape; the type checker now allows cycles whose members are all enums
  and still rejects any cycle containing a struct by value with E0320.
  `enum A { End, B(B) }` and `enum B { End, A(A) }` compile and run.
- **Completeness and errors.** `match` now supports `_` wildcards, nested
  payload patterns and `if` guards. Exhaustiveness covers all unguarded arms
  with Maranget-style usefulness: a missing case gives E0322 with a nested
  witness such as `Tree::Node(_, Tree::Node(_, _, _), _)`, and an arm
  covered by earlier unguarded arms gives E0322 (unreachable). Guarded arms
  do not count toward coverage; a guard that is not `Bool` is E0301. A
  pattern that names the wrong enum, a payload type, variant or binding
  count is E0322, and a duplicate binding is E0315. The checker deliberately
  does not decide guard conditions: an arm reachable only when a guard fails
  is not reported unreachable, and an identical unguarded arm after a guarded
  one is accepted. The Tree proof bridge itself still requires simple,
  unguarded `Tree::Leaf`/`Tree::Node` arms (P013 otherwise). The checker
  does not prove termination or totality beyond expression typing; a
  recursive function must still return on every path (E0312).
- **Code generation (C and Wasm).** Wasm already stores every enum payload
  in 8-byte heap slots, so recursive fields are i32 pointers and need no
  layout change; clone, drop, trace, equality and hashing iterate variants
  and recurse at run time. C stores enums by value, so recursive enum fields
  are boxed `Vel_Type*` heap pointers with forward typedefs; constructors
  allocate boxes, patterns borrow the pointed value while the scrutinee is
  alive, and clone/drop/trace/eq/hash recurse through the boxes. Recursive
  enums inside structs, lists, `Option<Tree>` and mutual cycles work on both
  back ends. The new example `examples/treefold.vel` builds a four-node tree
  with labels 1, 2, 4, 3, folds it to size 4 and label sum 10, mirrors it and
  prints `tree size 4 fold 10 mirrored fold 10` on both C and Wasm.
- **Tree model bridge (P013).** `stdlib/wideproof.vel` now defines the real
  `enum Tree { Leaf, Node(Int, Tree, Tree) }` and real functions `tsize`,
  `tsum` and `tmirror`; `wide_tree_size_mirror` and `wide_tree_sum_mirror`
  are `about tmirror`. When a proof file uses `Tree` terms and declares an
  `enum Tree`, `velith prove` checks before the kernel run that the enum has
  exactly `Leaf` and `Node(Int, Tree, Tree)`, that each used model function
  exists with one `Tree` parameter and the expected return type, and that
  its body is `return match` with `Tree::Leaf => 0` (or `Tree::Leaf =>
  Tree::Leaf` for `tmirror`) and the exact kernel equation: `tsize` = `1 +
  (tsize(l) + tsize(r))`, `tsum` = `v + (tsum(l) + tsum(r))`, `tmirror` =
  `Node(v, tmirror(r), tmirror(l))`. A mismatch (wrong child order, wrong
  shape, missing compiled function) fails with P013. The kernel still proves
  the universal statement by `tree_induction`; the bridge ties that model to
  the source functions the compiler actually compiled. Files with Tree
  proofs but no `enum Tree` keep the v0.81 kernel-model behaviour, so older
  examples still check, and the docs say so.
- **Explanation and tests.** `stdlib/wideproof.explain.txt` was regenerated
  and re-checked: 109 claims, 10 theorems; it now explains `Function tmirror`
  and says `about tmirror` for both Tree theorems, and no longer mentions
  `wide_tree_model`. `compiler/tests/v082.test.ts` adds 7 Node tests (465
  Node tests total): C and Wasm example output, recursive enums in structs,
  lists and Option, missing arm / wrong arm type / wrong enum / binding count
  errors, mutual enum recursion and rejected struct recursion, the bridge and
  four negative bridge cases P013, explanation drift check, and a C/Wasm
  runtime bridge over depths 0..8 of fold/mirror (testing, not proof). The
  six-file proof run still checks 62 theorems / 467 steps.
- **Honest limits.** Only `Tree` has a kernel proof type and induction rule;
  there is no generic enum induction or arbitrary-enum theorem language, no
  `List<Tree>` lemmas and no general sorted-list or sorting algorithm theorem
  (v0.85 adds only the `sorted` predicate, `sorted_cons` and the `[2, 1]`
  counterexample). v0.84 adds `int_induction` and proves `wide_int_add_comm`
  (`iadd(a, b) == iadd(b, a)`); v0.86 proves the Int multiplication laws and
  general enum induction remains open. The
  model bridge checks source shape and equations, not C
  or Wasm execution, memory safety, deep recursion stack use or allocation
  cost; recursive enum values are finite immutable trees, and a mutable
  `List` inside an enum could still be aliased and mutated. Enum values still
  cannot be compared with `==` or printed directly. Runtime bridges are
  testing, not proof.
- **Flaky test fixes (deterministic, floors unchanged).**
  `scripts/test_hardening.mjs` now retries closed local socket failures
  (`other side closed`, `UND_ERR_SOCKET`, `ECONNRESET`, etc.) up to five
  times with a short backoff and reads the response body inside the retry;
  it still runs 72 checks. `scripts/test_budget.mjs` now polls the log files
  until every sent message is persisted with unique text (up to 5 s) instead
  of sleeping a fixed 160 ms and hoping; the exact count and unique-text
  assertions and the 88 checks are unchanged. The live HTTPS check
  `scripts/test_https.mjs` no longer depends on the rate-limited
  unauthenticated `api.github.com` endpoint (it was returning HTTP 403 on the
  shared IP): it now checks `https://jsonplaceholder.typicode.com/todos/1` for
  status 200, parsed JSON, `id` 1 and a non-empty title, keeping the same live
  HTTPS, certificate-chain, chunked, redirect and badssl checks with no case
  removed or skipped.


## 38.15 v0.84 additions: Int induction and Int arithmetic limits

v0.84 adds the `int_induction` rule (base `P(0)`, up step `P(x) -> P(x + 1)`
and down step `P(x) -> P(x - 1)`, 3 cited facts) and proves a real signed
theorem in `stdlib/wideproof.vel`: `wide_int_add_comm` =
`forall a: Int. forall b: Int. iadd(a, b) == iadd(b, a)` by
`int_induction using base, up, down` (13 steps). The kernel normalizes
integer sums to ordered non-literal terms plus one constant, and grows from
2970 to 3126 formatted lines with no new axiom or trusted hole.
`stdlib/wideproof.vel` now checks 11 theorems / 80 steps, its explanation has
125 claims and 11 theorems; with `examples/walletproof.vel` the pair checks
14 theorems / 86 steps, and all six proof files check 63 theorems / 480
steps. Natural-number addition commutativity (`wide_add_comm`, `add_comm`)
continues to pass. Not proved: a full sorted-list or sorting algorithm
lemma (v0.85 adds only `sorted_cons` and the `[2, 1]` counterexample; still
no `List<Int>`, `List<Bool>` or `List<Tree>` lemmas), general enum induction
and general Int multiplication laws. The kernel `Int` is signed mathematical arithmetic; the
v0.84 checked machine arithmetic (`E0330` overflow, `E0331` divide/remainder
by zero) and recursion limit (`E0332`, 4096 frames) are runtime rules covered
by `compiler/tests/v084.test.ts`, not by theorems. See spec chapter 46.

## 38.16 v0.86 additions: Int multiplication laws

v0.86 extends the fixed `imul` reduction in `stdlib/proof.vel` with sign
normalization (`imul(ineg(x), y)` and `imul(x, ineg(y))` become
`ineg(imul(...))`) and distribution over `iadd` on both sides. The kernel
grows from 3154 to **3169 formatted lines** with no new rule, axiom or trusted
hole. `stdlib/wideproof.vel` adds `fn wide_imul(a: Int, b: Int) -> Int` and
six theorems: `wide_int_mul_comm` (13 steps), `wide_int_mul_assoc` (17),
`wide_int_mul_distrib` (2), `wide_int_mul_zero` (2), `wide_int_mul_one` (2)
and `wide_int_mul_neg` (2). The file now checks **17 theorems / 118 steps**
with **183 explanation claims**; all six proof files check **71 theorems /
521 steps**. A false claim (`imul(2, 3) == 7`) is rejected with P004.

Not proved: Int division, remainder, ordering or exponent laws; machine
overflow and 64-bit wraparound; `List<Int>` lemmas; general enum induction
and arbitrary user-enum functions beyond the Tree bridge. The kernel `Int` is
signed mathematical arithmetic. See spec chapter 48.


## 38.17 v0.87 additions: Chain induction and more Int laws

v0.87 adds the fixed second enum proof type `Chain` (`End | Link(Int, Chain)`) to
`stdlib/proof.vel`, with kernel terms `end()` and `link(n, c)`, model
functions `clen` and `cappend`, and the named rule `chain_induction`. The
kernel grows from 3169 to **3379 formatted lines** with no new axiom or
trusted hole. `stdlib/wideproof.vel` declares a real compiled `enum Chain`
and functions `clen` and `cappend`; the Chain model bridge in
`compiler/src/proof.ts` checks the enum shape and exact model equations and
rejects drift with P013. The theorem `wide_chain_len_append` proves
`clen(cappend(a, b)) == add(clen(a), clen(b))` by `chain_induction` (8 steps).

Five more Int theorems are checked with the existing `imul`/`isub`/`iadd`
reduction: `wide_int_mul_sub_distrib` (2 steps),
`wide_int_mul_sub_distrib_left` (2), `wide_int_mul_neg_neg` (2),
`wide_int_mul_neg_one` (2) and `wide_int_add_sub_right` (2). The file now
checks **23 theorems / 136 steps** with **221 explanation claims**; all six
proof files check **77 theorems / 539 steps**. False Int and Chain claims are
rejected with P004.

Honest open status: **general enum induction is not finished.** The kernel has
a fixed type/term vocabulary and a fixed reduction table written in Velith; it
cannot construct arbitrary enum datatypes, matchers or model-function
equations at run time. General enum induction needs schema-driven
constructors and model equations in the kernel. `Chain` is the strongest sound
subset landed this turn: one fixed enum shape with a checked `chain_induction`
rule and a compiled-source bridge, not a general rule for user enums. Still
not proved: Int division, remainder, ordering or exponent laws; machine
overflow; `List<Int>` lemmas; arbitrary user-enum functions. See spec chapter
49.


## 38.18 v0.88 additions: user enum schema induction, Int division/remainder/ordering

v0.88 adds a bounded **user enum schema** to the kernel path. A proof file may
declare one user enum whose fields are only `Int` or the enum itself, with
model functions written as one unguarded `return match` over the first
argument using only Int literals, fields, later parameters, `+`/`-`/`*`,
recursive same-function calls on recursive fields and constructors. The
compiler translates those equations into a schema in the proof certificate;
the kernel interprets them for `reduce` and checks the generic
`enum_induction` rule (one fact per variant in declaration order, field
binders first, hypotheses for recursive fields next). Anything outside the
bounded shape fails `P013` (`Enum schema bridge`). `stdlib/wideproof.vel`
declares `enum PList { PNil, PCons(Int, PList) }`, `plen` and `pappend`, and
proves `wide_plist_len_append` by `enum_induction` (8 steps); a false PList
claim fails `P004`. This is still **not** general enum induction: no type
parameters, Bool/List fields, multiple or nested enums, nested patterns or
arbitrary source expressions.

The kernel also adds fixed `idiv`, `irem` and `ipos` reductions with
truncation toward zero. Checked theorems cover division/remainder
recombination for positive and negative syntactic non-zero divisors
(`wide_int_div_rem_pos`, `wide_int_div_rem_neg`), literal rounding
(`wide_int_div_toward_zero`, `wide_int_rem_sign_dividend`,
`wide_int_div_neg_divisor`, `wide_int_rem_neg_divisor`), the remainder
magnitude bound `-d <= rem(a, d) <= d` (`wide_int_rem_bounds_pos`) and
ordering preservation/cancellation (`wide_int_leq_add_right`,
`wide_int_leq_add_cancel`). A false floor claim `idiv(-7, 2) == -4` and false
`irem(-7, 2) == 1` are rejected with `P004`. Limits: no division-by-zero
model, no general divisor-variable laws, no floor/ceil identities, no exponent
or machine overflow/wraparound proof.

`stdlib/mathproof.vel` adds `sum_append` and `sum_reverse` (Nat/List<Nat>
model only; no negative Int sums, machine overflow or sorting theorem), taking
it to **20 theorems / 194 steps** (268 explanation claims). With
`stdlib/wideproof.vel` at **34 theorems / 159 steps** (281 explanation claims),
the pair checks 54 theorems / 353 steps and all six proof files check **90
theorems / 586 steps**. The kernel grows from 3379 to **4074 formatted lines**
with no new axiom or trusted hole. See spec chapter 50.


## 38.19 v0.89 additions: multi-enum/Bool schema, Int edge laws and product lemmas

v0.89 extends the bounded user-enum schema to **several independent enums per
proof file** and `Bool` fields, `Bool` extra parameters, `Bool` model-function
returns and `Bool` literals. Each schema variant carries an `owner` enum and
constructor terms are globally unique across the schema; `enum_induction`
picks the target enum from the goal's `forall` type. `stdlib/wideproof.vel`
adds `enum BList { BNil, BCons(Bool, BList) }`, `blen`, `bappend` and
`bfirst(xs: BList, d: Bool) -> Bool`, proves `wide_blist_len_append` (8 steps),
`wide_blist_first` (2) and `wide_two_enums` (6, PList and BList together).
A drifted Bool arm (`if true { flag } else { d }`) fails `P013`. This is still
bounded: general unconstrained enum induction, mutual recursion, type
parameters, `Nat`/`String`/`List` fields, nested patterns and `if` in model
functions remain open (exact limits in chapter 51).

The kernel adds direct `idiv`/`irem` reductions for negative syntactic
divisors, zero dividend, self divisor and unit divisors `1`/`-1`, plus eleven
Int edge theorems in `stdlib/wideproof.vel`: `wide_int_div_zero_dividend`,
`wide_int_rem_zero_dividend`, `wide_int_div_self_pos`, `wide_int_rem_self_pos`,
`wide_int_div_neg_divisor_law`, `wide_int_rem_neg_divisor_law`,
`wide_int_div_by_one`, `wide_int_rem_by_one`, `wide_int_div_by_neg_one`,
`wide_int_rem_by_neg_one` and `wide_int_rem_bounds_neg` (each 2 steps). False
claims `idiv(7, 0) == 0` and `irem(7, 0) == 0` fail `P004`; at runtime zero
divisors give `E0331` and overflow (`MIN / -1`, add/sub/mul/negation) gives
`E0330`, checked on C and Wasm. The language has no Int floor/ceil division
operators (`math::floor`/`math::ceil` are Float only).

`stdlib/mathproof.vel` adds runtime `product` and kernel `product` with
`product_nil` (1 step), `product_zero_elem` (2), `product_single` (2) and
`sum_map_inc` (21). `wideproof.vel` now checks **48 theorems / 197 steps**
(365 explanation claims), `mathproof.vel` **24 theorems / 220 steps** (308
claims), the pair 72 / 417 and all six files **108 theorems / 650 steps**. The
kernel grows to **4148 formatted lines** with no new axiom or trusted hole.
Limits: `product` is proved only in the Nat/List<Nat> model (`product_append`,
`product_reverse`, Nat multiplication associativity/commutativity, negative
lists and machine overflow are unproved), and machine arithmetic still has no
proof that it matches the kernel Int model. See spec chapter 51.
