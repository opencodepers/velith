# 50. User enum schema induction, Int division/remainder/ordering, sum lemmas, E0339 and REPL persistence (v0.88.0)

Status: **implemented in v0.88.0, extended in v0.89.0**. This chapter records
the v0.88 additions: schema-driven user enum induction, checked Int
division/remainder/ordering laws, two `std::mathproof` list-sum lemmas, the
`E0339` same-scope shadow diagnostic and persistent REPL history plus
`:save`/`:load`. It applies to both the C and Wasm back ends. The v0.89
section 50.7 and chapter 51 record the extensions (several enums and Bool in
the schema, Int edge laws, `product`/`sum_map_inc`, `E0340` and REPL
`:type`); the limits below match the checker as of v0.89.0.

## 50.1 Bounded user enum schema induction

General, unconstrained enum induction is still **not** implemented. The
kernel `stdlib/proof.vel` remains a fixed Velith program, so v0.88 added a
bounded schema slice that works for user-declared enums in a proof file; v0.89
extends it to several independent enums and `Bool`:

- **Several independent enums per proof file.** The proof file may declare
  more than one normal Velith `enum` (any names except the built-in proof
  types and `Tree`/`Chain`, which keep their v0.82/v0.87 fixed bridges). They
  must be independent: no enum may contain another schema enum or itself
  through a mutual cycle. `enum_induction` picks the target enum from the
  goal's `forall` type, and that enum must be in the schema.
- **Exact field limits.** Every variant field must be `Int`, `Bool`, or the
  owning enum itself. There are no type parameters, no `Nat`, `String` or
  list fields, no cross-enum or nested enum fields, and no mutually recursive
  enums.
- **Constructor proof names.** A variant `PNil` is written `pnil()` in proof
  terms and `PCons` is `pcons(...)` (the variant name in lower case). Each
  constructor returns the owning enum type. Variant term names must be unique
  across all schema enums in the proof (lower-case names that collide after
  case folding fail the bridge), and reserved proof names are rejected.
- **Model-function limits.** A function whose first parameter has a schema
  enum type is a model function. It must be non-generic and its body must be
  exactly `return match <first param> { ... }` with one unguarded arm per
  variant of that enum and plain bindings or `_` for fields. Later parameters
  and the return type may be `Int`, `Bool` or the owning enum. Arm expressions
  may use: `Int` and `Bool` literals, field bindings, later parameters passed
  unchanged, `+`, `-`, `*` on `Int`, same-function calls whose first argument
  is a recursive field binding, and constructors of the owning enum. `if`,
  other calls, nested patterns and other operators fail `P013`. A constructor
  owned by another enum fails the owner check.
- **Schema translation.** `velith prove` translates those equations into a
  schema sent in the certificate; the kernel interprets them for `reduce` and
  checks the generic `enum_induction` rule. Drift outside this shape is
  rejected with `P013` (`Enum schema bridge: ...`). This is a syntactic
  translation of the compiled source, not a proof of the compiler or runtime.
- **Induction rule.** `enum_induction using f1, f2, ...` needs one fact per
  variant in declaration order. For each variant with fields
  `f0: T0, ...`, its fact binds every field in order, then assumes the
  hypothesis for each recursive field in order, then proves the goal with the
  enum variable replaced by the constructor term. The rule checks the exact
  goal, field types, freshness, hypotheses and conclusion, with `P004`,
  `P005` and `P006` errors like the other induction rules.

`stdlib/wideproof.vel` declares a real user enum:

```velith
enum PList {
    PNil,
    PCons(Int, PList),
}

fn plen(xs: PList) -> Int {
    return match xs {
        PList::PNil => 0,
        PList::PCons(_, rest) => 1 + plen(rest),
    }
}

fn pappend(a: PList, b: PList) -> PList {
    return match a {
        PList::PNil => b,
        PList::PCons(v, rest) => PList::PCons(v, pappend(rest, b)),
    }
}
```

`wide_plist_len_append` proves
`forall a: PList. forall b: PList. plen(pappend(a, b)) == iadd(plen(a), plen(b))`
by `enum_induction` in 8 steps; `wide_plist_len_two` checks a concrete
reduction. A false claim (`plen(pcons(1, pnil())) == 2`) fails `P004`; a
model function outside the schema shape fails `P013`.

v0.89 adds a second schema enum `BList { BNil, BCons(Bool, BList) }` with
`blen`, `bappend`, `bfirst(xs: BList, d: Bool) -> Bool`, proves
`wide_blist_len_append` (8 steps), `wide_blist_first` (2 steps) and
`wide_two_enums` (PList and BList checked in the same proof file, 6 steps).
A drifted Bool arm (`if true { flag } else { d }`) is rejected with `P013`.

Limits: no general arbitrary-field enum schema (still open), no mutually
recursive enums, no schema for `Nat`, `String` or `List` payloads, no nested
patterns, no `if` or arbitrary source expressions in model functions, no
user-defined induction rules, and no machine overflow model. `tree_induction`,
`chain_induction` and the old fixed model functions keep their v0.82/v0.87
behaviour.

## 50.2 Int division, remainder and ordering laws

The kernel adds fixed Int terms `idiv(a, d)`, `irem(a, d)` and `ipos(n: Nat)`
(the positive Int `n`), with no new trusted hole. `idiv` and `irem` reduce on
literals with truncation toward zero, matching the checked runtime `/` and
`%` (`-7 / 2 == -3`, `-7 % 2 == -1`). The normalizer also knows that
`ipos(succ(n))` and `ineg(ipos(succ(n)))` are syntactically non-zero:

| Theorem | Statement | Restriction | Steps |
| --- | --- | --- | ---: |
| `wide_int_div_rem_pos` | `iadd(imul(idiv(a, d), d), irem(a, d)) == a` | positive `d = ipos(succ(n))` | 2 |
| `wide_int_div_rem_neg` | same recombine with `d = ineg(ipos(succ(n)))` | negative divisor | 2 |
| `wide_int_div_toward_zero` | `idiv(-7, 2) == -3` | literal example | 1 |
| `wide_int_rem_sign_dividend` | `irem(-7, 2) == -1` | literal example | 1 |
| `wide_int_div_neg_divisor` | `idiv(7, -2) == -3` | literal example | 1 |
| `wide_int_rem_neg_divisor` | `irem(7, -2) == 1` | literal example | 1 |
| `wide_int_rem_bounds_pos` | `-d <= irem(a, d) <= d` | positive `d = ipos(succ(n))` | 2 |
| `wide_int_leq_add_right` | `ileq(a, b) == true -> ileq(iadd(a, c), iadd(b, c)) == true` | all Int | 2 |
| `wide_int_leq_add_cancel` | `ileq(iadd(a, c), iadd(b, c)) == ileq(a, b)` | all Int | 2 |
| `wide_int_div_zero_dividend` (v0.89) | `forall n: Nat. idiv(0, ipos(succ(n))) == 0` | positive divisor | 2 |
| `wide_int_rem_zero_dividend` (v0.89) | `forall n: Nat. irem(0, ipos(succ(n))) == 0` | positive divisor | 2 |
| `wide_int_div_self_pos` (v0.89) | `forall n: Nat. idiv(ipos(succ(n)), ipos(succ(n))) == 1` | positive dividend/divisor | 2 |
| `wide_int_rem_self_pos` (v0.89) | `forall n: Nat. irem(ipos(succ(n)), ipos(succ(n))) == 0` | positive dividend/divisor | 2 |
| `wide_int_div_neg_divisor_law` (v0.89) | `idiv(a, ineg(ipos(succ(n)))) == ineg(idiv(a, ipos(succ(n))))` | all Int `a`, positive `d` | 2 |
| `wide_int_rem_neg_divisor_law` (v0.89) | `irem(a, ineg(ipos(succ(n)))) == irem(a, ipos(succ(n)))` | all Int `a`, positive `d` | 2 |
| `wide_int_div_by_one` (v0.89) | `forall a: Int. idiv(a, 1) == a` | all Int | 2 |
| `wide_int_rem_by_one` (v0.89) | `forall a: Int. irem(a, 1) == 0` | all Int | 2 |
| `wide_int_div_by_neg_one` (v0.89) | `forall a: Int. idiv(a, -1) == ineg(a)` | all Int | 2 |
| `wide_int_rem_by_neg_one` (v0.89) | `forall a: Int. irem(a, -1) == 0` | all Int | 2 |
| `wide_int_rem_bounds_neg` (v0.89) | `andb(ileq(irem(a, ineg(ipos(succ(n)))), ipos(succ(n))), ileq(ineg(ipos(succ(n))), irem(a, ineg(ipos(succ(n)))))) == true` (`-d <= rem <= d`) | all Int `a`, negative divisor | 2 |

The recombination and bound laws hold only for a non-zero divisor; the kernel
only applies them when the divisor is a non-zero literal or syntactically
`ipos(succ(...))`/`ineg(...)`. v0.89 adds direct reductions for a negative
syntactic divisor (`idiv(a, -d) -> -idiv(a, d)`, `irem(a, -d) -> irem(a, d)`),
zero dividend, self divisor, and unit divisors `1`/`-1`. Division by zero is
not a defined proof term and stays unreduced: the false claims
`idiv(7, 0) == 0` and `irem(7, 0) == 0` are rejected with `P004` naming
`idiv(7, 0)` and `irem(7, 0)`. The literal rounding example uses truncation
toward zero, so the false floor claim `idiv(-7, 2) == -4` and the false
remainder `irem(-7, 2) == 1` are rejected with `P004`. Ordering is preserved
by adding the same value for all Int values; the implication form is checked
with the kernel's `ileq` Bool equalities.

**Runtime rules for the edge cases (stated, checked by C/Wasm tests).**
`/` and `%` truncate toward zero on both back ends. A zero divisor stops the
program with `E0331` (`integer division by zero` or `integer remainder by
zero`). Overflow stops with `E0330` (`integer overflow: Int division result
does not fit in the signed 64-bit range`) for `MIN / -1`; `MIN % -1` is `0`
with no trap; `+`, `-`, `*`, unary `-` overflow also give `E0330`. The
language has **no Int floor/ceil division or remainder operators**.
`math::floor` and `math::ceil` are Float functions only; converting them back
with `int(...)` rounds the Float result toward zero. Machine overflow and
division by zero are not modelled in the proof kernel.

Limits: no general divisor-variable cancellation outside the syntactic
non-zero forms (`idiv(a, a)` is proved only for positive symbolic `a`), no
Int floor/ceil division variants because the language has none, no exponent
or `Int` overflow/wraparound laws, and no proof that checked machine
arithmetic matches the mathematical model.

## 50.3 `std::mathproof` list-sum lemmas

`stdlib/mathproof.vel` adds two checked lemmas about the existing `sum`,
`append` and `reverse` model functions:

| Theorem | Statement | Steps |
| --- | --- | ---: |
| `sum_append` | `forall xs ys: List<Nat>. sum(append(xs, ys)) == add(sum(xs), sum(ys))` | 13 |
| `sum_reverse` | `forall xs: List<Nat>. sum(reverse(xs)) == sum(xs)` | 11 |
| `sum_map_inc` (v0.89) | `forall xs: List<Nat>. sum(map_inc(xs)) == add(sum(xs), len(xs))` | 21 |
| `product_nil` (v0.89) | `product(nil) == 1` | 1 |
| `product_zero_elem` (v0.89) | `forall xs: List<Nat>. product(cons(0, xs)) == 0` | 2 |
| `product_single` (v0.89) | `forall x: Nat. product(cons(x, nil)) == x` | 2 |

v0.89 adds a real runtime `fn product(xs: List<Int>) -> Int` (empty product
1) plus a fixed kernel `product` model function. Its proved laws cover the
empty list, a zero element and a one-element list; general `product_append`,
`product_reverse` and multiplicative commutativity/associativity for Nat
remain open. Empty lists are covered by the base cases (`sum(nil) == 0`,
`append(nil, ys) == ys`). The lemmas hold in the Nat/List<Nat> model only:
negative `Int` sums, machine overflow, `List<Int>` ordering, sorting algorithms
and size caps are not covered. `std::mathproof` tests now prove **24 theorems
/ 220 steps** (308 explanation claims); the runtime shape is also checked on C
and Wasm for sample sums in `compiler/tests/v088.test.ts` and for `product`
and `sum_map_inc` in `compiler/tests/v089.test.ts`.

## 50.4 `E0339` same-scope shadow diagnostic

A `let` or `var` declaration in the same scope that shadows an existing
immutable binding now has its own code, exact name span and help line. The
checker runs before both back ends, so C and Wasm print the same text:

| Code | Message | Help |
| --- | --- | --- |
| `E0339` (v0.88) | `error[E0339]: let binding \`x\` shadows an immutable binding \`x\` in the same scope` | `= help: use a new name, for example \`x2\`, or declare \`var x\` and assign to it` |
| `E0340` (v0.89) | `error[E0340]: binding \`x\` is already declared as a mutable binding in the same scope` | `= help: assign to \`x\` instead of declaring it again` |

A mutable binding can be reassigned, so redeclaring a same-scope mutable
binding with `let` or `var` is now `E0340`, not a silent second variable.
Shadowing in an inner block is still allowed. `compiler/tests/v088.test.ts`
and `compiler/tests/v089.test.ts` check the span, first line and help line are
identical on C and Wasm.

## 50.5 REPL history and `:save`/`:load`

`velith repl [--wasm]` now survives restarts:

- **Persistent history.** Input lines are appended to
  `~/.velith_repl_history` (override with `VELITH_REPL_HISTORY`). The file is
  JSON text of up to the last 1,000 entries. In a terminal the previous lines
  load into readline history; `:history` prints numbered entries. A read-only
  home folder does not break the session.
- **`:save [path]`** writes the stored definitions and bindings as JSON
  (default `.velith-repl-session.json` in the current folder).
- **`:load [path]`** reads that JSON, validates it with the normal checker
  (`emitC` over the assembled definitions and bindings) and replaces the
  session state on success. A missing, malformed or now-invalid file prints an
  error and keeps the current state.
- **`:type <expr>` (v0.89)** compiles the expression with stored definitions
  and bindings and prints `<expr>: <type>` without running it (for example
  `:type double(3)` -> `double(3): Int`). An expression error prints the
  normal checker diagnostic and keeps the session; an empty argument prints
  `error[E0405]: :type needs an expression`.

Limits: history and sessions are plain local JSON, not encrypted; a session
stores source text, not compiled state; `:load` replaces the session instead
of merging; `:type` prints the inferred type text only (no value, signature
formatting, hover or documentation); no completion, syntax highlighting or
in-REPL proof checking; `import` paths resolve from the current folder.

## 50.6 Generated explanations, tests and gates

`velith explain` regenerates and re-checks every new theorem: `wideproof.vel`
checks **48 theorems / 197 steps** with **365 explanation claims**;
`mathproof.vel` checks **24 theorems / 220 steps** with **308 explanation
claims**; together 72 theorems / 417 steps, and all six proof files **108
theorems / 650 steps**. The kernel grows from 3379 to **4074 formatted lines**
in v0.88 and stays **4148 formatted lines** in v0.89 with no new axiom or
trusted hole. `compiler/tests/v088.test.ts` and `v089.test.ts` add 11 Node
tests (502 total), and generated data, docs and the playground bundle are
rebuilt from source.

## 50.7 v0.89 extension summary

The bounded schema now accepts several independent enums and `Bool` fields,
parameters and returns; `stdlib/wideproof.vel` adds `BList` and eleven Int
edge-case theorems, and false `idiv(7, 0) == 0` / `irem(7, 0) == 0` claims
fail `P004`. `stdlib/mathproof.vel` adds runtime `product` plus `sum_map_inc`
and three `product` laws. `E0340` rejects a same-scope mutable redeclaration
on both back ends, and `velith repl [--wasm] :type` prints expression types.
General unconstrained enum induction, machine overflow proofs and a debugger
remain open. See spec chapter 51.
