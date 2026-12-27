# 46. Checked integers, the recursion limit and Int induction (v0.84.0)

Status: **implemented in v0.84.0**. This chapter is the reference for the
v0.84 rules that stop Velith lying about numbers: checked `Int` arithmetic,
the published recursion limit and the `int_induction` proof rule. It applies
to both the native C back end and the Wasm back end.

## 46.1 One rule for Int: always checked

Velith `Int` is a signed 64-bit two's-complement integer, range
`-9223372036854775808` to `9223372036854775807`. Every `Int` operation is
checked at run time on both back ends:

| Operation | Out-of-range or invalid case | Error |
| --- | --- | --- |
| `a + b`, `a - b`, `a * b` | result does not fit in signed 64-bit `Int` | `E0330` |
| `-a` (unary negation) | `a` is `-9223372036854775808` | `E0330` |
| `a / b` | `b` is `0` | `E0331` |
| `a % b` | `b` is `0` | `E0331` |
| `a / b` | `a` is `-9223372036854775808` and `b` is `-1` | `E0330` |
| `a % b` | `a` is `-9223372036854775808` and `b` is `-1` | returns `0` (no overflow) |

There is **no fast-wrap mode and no wrapping arithmetic**. A release mode
does not exist; all builds use the checked rule, and the trap behaviour is
the same on C and Wasm. A result that does not fit stops the program instead
of silently wrapping. `Float` arithmetic is unchanged (IEEE 754, including
infinity and NaN).

Valid boundaries and results: `9223372036854775807 - 1` is
`9223372036854775806`; `-9223372036854775807 - 1` is
`-9223372036854775808`; `-9223372036854775808 % -1` is `0`. `Int` `/` still
truncates toward zero (`7 / 2` is `3`, `-7 / 2` is `-3`) and `%` still has
the sign of the dividend (`-7 % 2` is `-1`).

## 46.2 Named runtime errors with file and line

The messages are identical on the C and Wasm back ends, in the same shape as
the other Velith diagnostics:

- `error[E0330]: integer overflow: Int addition result does not fit in the signed 64-bit range at FILE:LINE`
- `error[E0330]: integer overflow: Int subtraction result does not fit in the signed 64-bit range at FILE:LINE`
- `error[E0330]: integer overflow: Int multiplication result does not fit in the signed 64-bit range at FILE:LINE`
- `error[E0330]: integer overflow: Int negation result does not fit in the signed 64-bit range at FILE:LINE`
- `error[E0330]: integer overflow: Int division result does not fit in the signed 64-bit range at FILE:LINE`
- `error[E0331]: integer division by zero at FILE:LINE`
- `error[E0331]: integer remainder by zero at FILE:LINE`

`FILE:LINE` is the source position of the arithmetic expression or unary
negation. The C runtime prints the message to standard error and exits with
code 1. Wasm calls the imported host function `env.arith_fail(kind, line,
file)` and traps; the Node driver and the browser loader (`docs/velith.js`,
`demos/velith.js`) throw an error carrying the same text. A named error is
not a silent trap or a segfault.

C uses `__builtin_add_overflow`, `__builtin_sub_overflow` and
`__builtin_mul_overflow`; Wasm emits explicit signed-overflow checks around
the 64-bit operations. Division by zero and `MIN / -1` are checked before
`i64.div_s`/`i64.rem_s`, so neither back end relies on undefined behaviour
or a hardware trap.

## 46.3 Recursion depth: measured and published

For a simple recursive function, the measured unguarded crash points before
the guard was added were:

- **Wasm (Node WebAssembly engine, after the checked-arithmetic codegen):**
  a recursive `rec(n)` call peaks at **6825 active frames** and the next
  frame (**6826**) fails with the engine stack error. Older unguarded
  simple-recursion code reached about 9,445 frames; checked-arithmetic
  temporaries reduce the headroom.
- **Native C (default Linux stack in this VM):** about **523,815 frames**
  before a stack crash; the exact number varies with ASLR and stack layout.

The language limit is deliberately lower than the measured Wasm crash:
**4096 active user calls, including `main`**. The next call stops with the
named error

`error[E0332]: recursion limit exceeded: maximum call depth is 4096 frames at FILE:LINE`

`FILE:LINE` is the function declaration line for the call that would exceed
the limit (both back ends report the callee's declaration). Measured at the
boundary: `main` plus `rec(4094)` makes exactly **4096** active calls and
prints `4094`; `rec(4095)` makes **4097** calls and stops with `E0332` on
both C and Wasm. The guard counts every user function entry and decrements
on every return; it does not count host/built-in calls. On C each function
body is split from a small wrapper that enters and leaves the depth counter;
on Wasm a global call-depth counter is incremented at entry and decremented
on returns/fallthrough. The message is a named error on both back ends, not
a segfault or a textless Wasm trap.

Limits of the limit: it is not a proof of stack safety for functions with
huge local frames, and browser engines/OS stacks vary. 4096 leaves about
2,700 frames of headroom under the measured Node Wasm crash (6825) and is
far below the native crash. No browser or macOS recursion benchmark was
measured for this release.

## 46.4 Int induction in the proof checker

The kernel gains one rule, `int_induction`, with **three** cited facts:

- `base`: proves `P(0)`;
- `up`: `forall x: Int. P(x) -> P(x + 1)` (written `iadd(x, 1)` or an
  equivalent term);
- `down`: `forall x: Int. P(x) -> P(x - 1)` (written `isub(x, 1)` or
  `iadd(x, -1)`).

The goal is `forall x: Int. P(x)`. Because every integer is reached from `0`
by finitely many successors or predecessors, both directions are required.
The kernel normalizes integer sums to ordered non-literal terms plus one
literal constant (with `x + -x` cancelling) so the two induction steps can
rewrite with `subst`. No new axiom and no trusted hole is added; kernel
source grows from 2970 to 3126 formatted lines.

`stdlib/wideproof.vel` now proves **`wide_int_add_comm`**:
`forall a: Int. forall b: Int. iadd(a, b) == iadd(b, a)` by
`int_induction using base, up, down` (13 steps). It passes. `wideproof.vel`
checks 11 theorems / 80 steps (up from 10 / 67), and its explanation has 125
claims; with `examples/walletproof.vel` the pair checks 14 theorems / 86
steps; all six proof files check **63 theorems / 480 steps**. Natural-number
addition commutativity (`wide_add_comm` and `add_comm`) already passes. A
full sorted-list or sorting algorithm theorem is **not** proved in v0.84 (v0.85
adds only the `sorted` predicate, `sorted_cons` and the `[2, 1]`
counterexample; chapter 47; no `List<Int>`/`List<Bool>`/`List<Tree>` lemmas
exist); general enum induction and general Int multiplication commutativity
are also not proved. The kernel's `Int` is signed mathematical
integer arithmetic; proofs about `iadd` etc. do not prove the machine
overflow/recursion semantics of chapter 46.1-46.3.

## 46.5 Tests and limits

`compiler/tests/v084.test.ts` adds 4 Node tests (476 total): add/sub/mul
boundaries, negation, division/remainder by zero, `MIN / -1` and `MIN % -1`
on C and Wasm with `E0330`/`E0331`; the 4096-frame boundary and `E0332` on
both back ends; `wide_int_add_comm` plus negative `int_induction` cases
(P005 wrong fact count, P004 wrong quantified type); and explanation/check
drift. Existing wrap tests in `compiler/tests/native.test.ts` and
`wasm.test.ts` were replaced with the named-error expectations. Limits:
checked arithmetic has no fast/wrapping release mode; Wasm recursion
measurements are from Node's engine in this VM, not a browser; native stack
crash depth varies with environment and frame size; no Mac, hardware GPU or
physical phone verification was done; the proof checker still does not prove
compiler correctness, overflow/recursion behaviour or a sorting theorem.
