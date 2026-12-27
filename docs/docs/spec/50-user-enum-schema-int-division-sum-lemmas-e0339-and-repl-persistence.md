# 50. User enum schema induction, Int division/remainder/ordering, sum lemmas, E0339 and REPL persistence (v0.88.0)

Status: **implemented in v0.88.0**. This chapter records the v0.88 additions:
schema-driven user enum induction, checked Int division/remainder/ordering
laws, two `std::mathproof` list-sum lemmas, the `E0339` same-scope shadow
diagnostic and persistent REPL history plus `:save`/`:load`. It applies to
both the C and Wasm back ends.

## 50.1 Bounded user enum schema induction

General, unconstrained enum induction is still **not** implemented. The
kernel `stdlib/proof.vel` remains a fixed Velith program, so v0.88 adds a
bounded schema slice that works for a user-declared enum in a proof file:

- **One enum per proof file.** The proof file declares a normal Velith `enum`
  (any name except the built-in proof types and `Tree`/`Chain`, which keep
  their v0.82/v0.87 fixed bridges).
- **Exact field limits.** Every variant field must be `Int` or the enum itself.
  There are no type parameters, no `Bool`, `Nat`, `String` or list fields, no
  nested enum fields, and no mutually recursive enums.
- **Constructor proof names.** A variant `PNil` is written `pnil()` in proof
  terms and `PCons` is `pcons(...)` (the variant name in lower case). The
  bridge rejects duplicate or reserved constructor proof names.
- **Model-function limits.** A function used in the proof whose first
  parameter has the enum type is a model function. It must be non-generic and
  its body must be exactly `return match <first param> { ... }` with one
  unguarded arm per variant and plain bindings or `_` for fields. Arm
  expressions may use: `Int` literals, field bindings, later parameters
  passed unchanged, `+`, `-`, `*` on `Int`, same-function calls whose first
  argument is a recursive field binding, and enum constructors. `if`, other
  calls, nested patterns and other operators fail `P013`.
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

Limits: still no general arbitrary-field enum schema, no multi-enum or
mutually recursive schema, no schema for `List`/`Bool` payloads, no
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

The recombination and bound laws hold only for a non-zero divisor; the kernel
only applies them when the divisor is a non-zero literal or syntactically
`ipos(succ(...))`/`ineg(...)`. Division by zero is not a defined proof term
and stays unreduced. The literal rounding example uses truncation toward zero,
so the false floor claim `idiv(-7, 2) == -4` and the false remainder
`irem(-7, 2) == 1` are rejected with `P004`. Ordering is preserved by adding
the same value for all Int values; the implication form is checked with the
kernel's `ileq` Bool equalities.

Limits: no general divisor-variable cancellation outside the syntactic
non-zero forms, no division-order or floor/ceil identities, no exponent or
`Int` overflow/wraparound laws, and no proof that checked machine arithmetic
matches the mathematical model.

## 50.3 `std::mathproof` list-sum lemmas

`stdlib/mathproof.vel` adds two checked lemmas about the existing `sum`,
`append` and `reverse` model functions:

| Theorem | Statement | Steps |
| --- | --- | ---: |
| `sum_append` | `forall xs ys: List<Nat>. sum(append(xs, ys)) == add(sum(xs), sum(ys))` | 13 |
| `sum_reverse` | `forall xs: List<Nat>. sum(reverse(xs)) == sum(xs)` | 11 |

Empty lists are covered by the base cases (`sum(nil) == 0`, `append(nil, ys)
== ys`). The lemmas hold in the Nat/List<Nat> model only: negative `Int` sums,
machine overflow, `List<Int>` ordering, sorting algorithms and size caps are
not covered. `std::mathproof` tests now prove **20 theorems / 194 steps**
(268 explanation claims); the runtime shape is also checked on C and Wasm for
sample sums in `compiler/tests/v088.test.ts`.

## 50.4 `E0339` same-scope shadow diagnostic

A `let` or `var` declaration in the same scope that shadows an existing
immutable binding now has its own code, exact name span and help line. The
checker runs before both back ends, so C and Wasm print the same text:

| Code | Message | Help |
| --- | --- | --- |
| `E0339` (v0.88) | `error[E0339]: let binding \`x\` shadows an immutable binding \`x\` in the same scope` | `= help: use a new name, for example \`x2\`, or declare \`var x\` and assign to it` |

A mutable binding can be reassigned; the diagnostic is for a same-scope
redeclaration of an immutable binding. Shadowing in an inner block is still
allowed, and a `var` in the same scope keeps the previous permissive
behaviour. `compiler/tests/v088.test.ts` checks the span, first line and help
line are identical on C and Wasm.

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

Limits: history and sessions are plain local JSON, not encrypted; a session
stores source text, not compiled state; `:load` replaces the session instead
of merging; no completion, syntax highlighting or in-REPL proof checking;
`import` paths resolve from the current folder.

## 50.6 Generated explanations, tests and gates

`velith explain` regenerates and re-checks every new theorem: `wideproof.vel`
checks **34 theorems / 159 steps** with **281 explanation claims**;
`mathproof.vel` checks **20 theorems / 194 steps** with **268 explanation
claims**; together 54 theorems / 353 steps, and all six proof files **90
theorems / 586 steps**. The kernel grows from 3379 to **4074 formatted lines**
with no new axiom or trusted hole. `compiler/tests/v088.test.ts` adds 5 Node
tests (496 total), and generated data, docs and the playground bundle are
rebuilt from source.
