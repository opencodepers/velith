# 51. Multi-enum/Bool schema, Int division edge cases, product and sum_map_inc, E0340 and REPL :type (v0.89.0)

Status: **implemented in v0.89.0**. This chapter records the v0.89 additions:
the extended bounded enum schema, the remaining Int division/remainder edge
cases, the next `std::mathproof` gap (`product` and `sum_map_inc`), the
`E0340` same-scope mutable redeclaration diagnostic and the REPL `:type`
command. They apply to both the C and Wasm back ends unless stated.

## 51.1 Extended bounded user enum schema (general enum induction still open)

General, unconstrained enum induction is still **not** implemented. v0.89
extends the bounded schema from chapter 50 to every shape the checker can
prove sound without a new kernel rule or trusted hole:

- **Several independent user enums per proof file.** A proof file may declare
  multiple normal Velith enums (except names used by built-in proof types and
  `Tree`/`Chain`, which keep their fixed v0.82/v0.87 bridges). Enums cannot
  refer to each other or be mutually recursive. `enum_induction` picks the
  target enum from the goal's `forall` type, and that enum must be in the
  schema.
- **Exact field limits.** Every variant field must be `Int`, `Bool` or the
  owning enum itself. No type parameters, no `Nat`, `String` or `List` fields,
  no nested/cross-enum fields and no mutual recursion.
- **Constructor proof names.** A variant `PNil` is `pnil()` and `PCons` is
  `pcons(...)` (variant name lower-cased). Constructor terms are globally
  unique across all schema enums in the proof; colliding lower-case names,
  reserved proof names or a constructor used with the wrong owning enum fail
  the bridge (`P013`).
- **Model functions.** A function whose first parameter has a schema enum type
  is a model function. It must be non-generic and its body must be exactly
  `return match <first param> { ... }` with one unguarded arm per variant of
  that enum and plain bindings or `_` for fields. Later parameters and the
  return type may be `Int`, `Bool` or the owning enum. Arm expressions may
  use `Int` and `Bool` literals, field bindings, later parameters passed
  unchanged, `+`, `-`, `*` on `Int`, same-function calls whose first argument
  is a recursive field binding, and constructors of the owning enum.
  Everything else (`if`, other calls, nested patterns, other operators) fails
  `P013` (`Enum schema bridge: ...`).
- **Kernel bridge.** The compiler translates the compiled enum declarations
  and equations into a schema in the proof certificate (`names`, flat
  `variants` with `owner`, and `fns` with `owner`); the kernel interprets
  them for `reduce` and checks the generic `enum_induction` rule (one fact
  per variant in declaration order, fields bound first, hypotheses for
  recursive fields next). Drift between source and schema fails `P013`. This
  is a syntactic translation of the compiled source, not a proof of the
  compiler or runtime.

`stdlib/wideproof.vel` declares `enum PList { PNil, PCons(Int, PList) }` and
`enum BList { BNil, BCons(Bool, BList) }` in the same file, with `blen`,
`bappend` and `bfirst(xs: BList, d: Bool) -> Bool`. Checked results:

| Theorem | Statement | Steps |
| --- | --- | ---: |
| `wide_blist_len_append` | `forall a b: BList. blen(bappend(a, b)) == iadd(blen(a), blen(b))` | 8 |
| `wide_blist_first` | `forall d: Bool. bfirst(bcons(true, bnil()), d) == true` | 2 |
| `wide_two_enums` | PList and BList checked together in one proof (`plen(a) == plen(a)`) | 6 |

A false PList/BList claim fails `P004`; changing a BList model arm to
`if true { flag } else { d }` fails `P013`.

Limits (exact, matching the checker): general unconstrained enum induction,
mutually recursive enums, enum type parameters, `Nat`/`String`/`List` fields,
nested patterns, `if` and arbitrary source expressions in model functions,
user-defined induction rules and a machine overflow model remain open.
`tree_induction`, `chain_induction` and the old fixed model functions keep
their v0.82/v0.87 behaviour.

## 51.2 Int division and remainder edge cases

The kernel starts from the v0.88 `idiv`/`irem`/`ipos` reductions with
truncation toward zero. v0.89 adds direct reductions for a negative syntactic
divisor, a zero dividend, a self divisor and unit divisors. Checked theorems
in `stdlib/wideproof.vel` (all about `wide_imul`, each 2 steps unless noted):

| Theorem | Statement |
| --- | --- |
| `wide_int_div_zero_dividend` | `forall n: Nat. idiv(0, ipos(succ(n))) == 0` |
| `wide_int_rem_zero_dividend` | `forall n: Nat. irem(0, ipos(succ(n))) == 0` |
| `wide_int_div_self_pos` | `forall n: Nat. idiv(ipos(succ(n)), ipos(succ(n))) == 1` |
| `wide_int_rem_self_pos` | `forall n: Nat. irem(ipos(succ(n)), ipos(succ(n))) == 0` |
| `wide_int_div_neg_divisor_law` | `idiv(a, ineg(ipos(succ(n)))) == ineg(idiv(a, ipos(succ(n))))` |
| `wide_int_rem_neg_divisor_law` | `irem(a, ineg(ipos(succ(n)))) == irem(a, ipos(succ(n)))` |
| `wide_int_div_by_one` | `forall a: Int. idiv(a, 1) == a` |
| `wide_int_rem_by_one` | `forall a: Int. irem(a, 1) == 0` |
| `wide_int_div_by_neg_one` | `forall a: Int. idiv(a, -1) == ineg(a)` |
| `wide_int_rem_by_neg_one` | `forall a: Int. irem(a, -1) == 0` |
| `wide_int_rem_bounds_neg` | `-d <= irem(a, -d) <= d` for `d = ipos(succ(n))`, written with `andb`/`ileq` |

**Division by zero.** Not a defined proof term; `idiv(7, 0)` and `irem(7, 0)`
stay unreduced. The false claims `idiv(7, 0) == 0` and `irem(7, 0) == 0` are
rejected with `P004` naming ``idiv(7, 0)`` and ``irem(7, 0)``. At runtime a
zero divisor stops the program with `error[E0331]: integer division by zero at
FILE:LINE` or `error[E0331]: integer remainder by zero at FILE:LINE` on C and
Wasm.

**Overflow.** `MIN / -1` stops with `error[E0330]: integer overflow: Int
division result does not fit in the signed 64-bit range at FILE:LINE`;
`MIN % -1` is `0`; `+`, `-`, `*` and unary `-` overflow also give `E0330`.
There is no wrapping mode.

**Floor/ceiling.** The language has **no Int floor/ceil division or remainder
operators**. `math::floor` and `math::ceil` are Float functions only; `int(...)`
on their result truncates the Float toward zero (`int(math::floor(-3.5)) ==
-4`, `int(math::ceil(-3.5)) == -3`).

Limits: no general divisor-variable cancellation outside the syntactic
non-zero forms; self-divisor is proved only for positive symbolic operands;
no exponent laws; no proof that checked machine arithmetic or overflow
matches the mathematical Int model.

## 51.3 `std::mathproof` `product` and `sum_map_inc`

`stdlib/mathproof.vel` adds a real runtime `fn product(xs: List<Int>) -> Int`
(empty product `1`) plus the fixed kernel model function `product` (nil
reduces to `nat(1)`, cons multiplies the head with the tail product). The
kernel also adds direct `mul` rules for `0`, `1` and a unit left operand.
Checked additions:

| Theorem | Statement | Steps |
| --- | --- | ---: |
| `sum_map_inc` | `forall xs: List<Nat>. sum(map_inc(xs)) == add(sum(xs), len(xs))` | 21 |
| `product_nil` | `product(nil) == 1` | 1 |
| `product_zero_elem` | `forall xs: List<Nat>. product(cons(0, xs)) == 0` | 2 |
| `product_single` | `forall x: Nat. product(cons(x, nil)) == x` | 2 |

Runtime C and Wasm tests check `product([]) == 1`, `product([2, 3, 4]) == 24`,
`product([0, 9]) == 0` and the `sum(map_inc(xs))` identity on `[1, 2, 3]`.
Limits: `product` is tested on `List<Int>` at runtime but proved only in the
Nat/`List<Nat>` model. General `product` over non-empty tail with a symbolic
head, `product_append`, `product_reverse`, multiplication
associativity/commutativity for Nat, negative lists, machine overflow and
size caps are not proved. `std::mathproof` now checks **24 theorems / 220
steps** (308 explanation claims).

## 51.4 `E0340` same-scope mutable redeclaration

Redeclaring a mutable (`var`) binding in the same scope with `let` or `var`
is now rejected before either back end runs. C and Wasm print the same first
line, span and help line:

| Code | Message | Help |
| --- | --- | --- |
| `E0340` (v0.89) | `error[E0340]: binding \`x\` is already declared as a mutable binding in the same scope` | `= help: assign to \`x\` instead of declaring it again` |

The span covers the redeclared name (`main.vel:3:9` in the test program
`var x = 1` then `var x = 2`). Inner-block shadowing is still allowed.
`stdlib/sig.vel` had a duplicate `var out: List<Int> = []` line that the new
rule exposed; the duplicate declaration was removed with no behaviour change.
`compiler/tests/v089.test.ts` compiles the same program for C and Wasm and
compares the first line, help line and file:line:col.

## 51.5 REPL `:type <expr>`

`velith repl [--wasm]` adds `:type <expr>`. It compiles the expression with
the stored definitions and bindings through the normal `loadProgram` plus
`checkProgram` path and prints `<expr>: <type>` without running it:

```
:type double(3)   -> double(3): Int
:type "a" + "b"   -> "a" + "b": String
:type xs          -> xs: List<Int>
```

An expression error prints the normal checker diagnostic and keeps the
session. An empty argument prints `error[E0405]: :type needs an expression`
with help `use :type 1 + 2 or :type base`. `:help` lists the command and the
unknown-command help now includes `:type`.

Limits: `:type` prints inferred type text only; it does not print values,
format function signatures, merge session state or check proofs. History and
sessions remain plain local JSON; no completion, syntax highlighting or
in-REPL proof checking.

## 51.6 Numbers, tests and gates

- Kernel `stdlib/proof.vel`: **4148 formatted lines** (up from 4074 in v0.88),
  no new axiom or trusted hole.
- `stdlib/wideproof.vel`: **48 theorems / 197 steps**, **365 explanation
  claims** (up from 34 / 159 / 281).
- `stdlib/mathproof.vel`: **24 theorems / 220 steps**, **308 explanation
  claims** (up from 20 / 194 / 268).
- Pair (`mathproof.vel` + `wideproof.vel`): **72 theorems / 417 steps**; all
  six proof files: **108 theorems / 650 steps** (up from 90 / 586).
- `compiler/tests/v089.test.ts` adds 6 Node tests (502 total); full Node suite
  runs 502 tests, 0 failures.
- Generated proof data, built data, studio gallery data and the playground
  bundle are rebuilt from source; static site frontage stays at v0.88.0 and
  the follow-up strings are in `website-update-v0.89.0.md`.

## 51.7 Browser/WebGL check

`tools/webgl-check.mjs` stays **SKIPPED** in this environment. The sandbox
has no Chromium system libraries (`libglib-2.0.so.0`, `libnss3`, `libX11`,
`libgbm` are missing) and `sudo` is blocked (`no new privileges`), so Chromium
cannot launch; no pixels, frame rate or live browser result is claimed for
v0.89. A machine with a working Chromium (those libraries plus a root or
package-managed install for `npx playwright install-deps chromium`) can run
`node tools/webgl-check.mjs` from the repository root to check the real
harness; the FAIL self-test must run before the PASS result is accepted.
