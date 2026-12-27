# 49. Chain induction, Int laws, text helpers, E0338 and the REPL (v0.87.0)

Status: **implemented in v0.87.0**. This chapter records the v0.87 additions:
the sound `Chain` subset of enum induction, five more Int laws, three
`std::text` helpers, the named `E0338` match-guard diagnostic and the
line-based `velith repl`. It applies to both the C and Wasm back ends.

## 49.1 Chain induction: the strongest sound subset

General enum induction is **still open**. The kernel `stdlib/proof.vel` has a
fixed type and term vocabulary and a fixed reduction table written in Velith;
it cannot build constructors, matchers or reduction equations for an arbitrary
user enum at run time. Landing general enum induction needs schema-driven
constructors and model-function equations in the kernel, not just one more
rule. This turn ships the strongest sound subset instead:

- the kernel type `Chain` with canonical terms `end()` and `link(n, c)`;
- the fixed model functions `clen(c: Chain) -> Nat` (`end()` is 0,
  `link(n, c)` is `succ(clen(c))`) and `cappend(a: Chain, b: Chain) -> Chain`
  (`end()` returns `b`, `link(n, rest)` returns `link(n, cappend(rest, b))`);
- the named kernel rule `chain_induction`, which combines `P(end())` and
  `forall n: Nat. forall c: Chain. P(c) -> P(link(n, c))` into
  `forall c: Chain. P(c)` with the same P004/P005/P006 errors as the other
  induction rules.

The kernel grows from 3169 to **3379 formatted lines** with no new axiom,
trusted hole or external solver. `stdlib/wideproof.vel` declares a real
compiled enum and functions:

```velith
enum Chain {
    End,
    Link(Int, Chain),
}

fn clen(c: Chain) -> Int {
    return match c {
        Chain::End => 0,
        Chain::Link(_, rest) => 1 + clen(rest),
    }
}

fn cappend(a: Chain, b: Chain) -> Chain {
    return match a {
        Chain::End => b,
        Chain::Link(v, rest) => Chain::Link(v, cappend(rest, b)),
    }
}
```

The checked theorem `wide_chain_len_append` proves
`forall a: Chain. forall b: Chain. clen(cappend(a, b)) == add(clen(a), clen(b))`
by `chain_induction` (8 steps). `velith prove` also runs a Chain model bridge
like the v0.82 Tree bridge: it checks that the compiled enum has the kernel
shape `End | Link(Int, Chain)`, that `clen` and `cappend` have the exact
kernel equations, and rejects drift with P013. This bridge is a finite
syntactic check, not a proof of the compiler or runtime. A false Chain claim
(`clen(cappend(end(), end())) == 1`) is rejected with P004.

Limits: `Chain` is one fixed second enum shape, not general enum induction.
There is no user-declared proof enum, no generic `enum_induction` rule, no
nested or mutually recursive enum induction, and no induction theorem for
`List<Chain>` or other payload shapes. `Chain` payload labels are `Int` in
source and `Nat`-indexed links in the kernel model; the bridge checks the
structure but does not prove the kernel model matches arbitrary source
values.

## 49.2 More Int laws

The kernel already had the fixed `imul` and `isub`/`iadd` reductions. v0.87
adds five checked theorems in `stdlib/wideproof.vel` with no kernel reduction
change:

| Theorem | Statement | Steps |
| --- | --- | ---: |
| `wide_int_mul_sub_distrib` | `forall a b c: Int. imul(a, isub(b, c)) == isub(imul(a, b), imul(a, c))` | 2 |
| `wide_int_mul_sub_distrib_left` | `forall a b c: Int. imul(isub(a, b), c) == isub(imul(a, c), imul(b, c))` | 2 |
| `wide_int_mul_neg_neg` | `forall a b: Int. imul(ineg(a), ineg(b)) == imul(a, b)` | 2 |
| `wide_int_mul_neg_one` | `forall a: Int. imul(ineg(1), a) == ineg(a)` | 2 |
| `wide_int_add_sub_right` | `forall a b: Int. isub(iadd(a, b), a) == b` | 2 |

Measured counts: `stdlib/wideproof.vel` checks **23 theorems / 136 steps**
with **221 explanation claims**; the six-file run checks **77 theorems /
539 steps**. `stdlib/mathproof.vel` stays 18 theorems / 170 steps. A false
Int claim such as `forall a: Int. imul(a, 2) == a` is rejected with P004.

Limits: still no Int division, remainder, ordering or exponent laws, and no
machine overflow or 64-bit wraparound proof. The kernel `Int` is mathematical.

## 49.3 `std::text` additions

`stdlib/text.vel` adds three pure helpers:

| Function | What it does | What it does not handle |
| --- | --- | --- |
| `starts_with(s: String, prefix: String) -> Bool` | byte compare for a prefix; empty prefix is true | UTF-8 byte comparison only; no Unicode code-point or normalization semantics |
| `ends_with(s: String, suffix: String) -> Bool` | byte compare for a suffix; empty suffix is true | UTF-8 byte comparison only; no Unicode code-point or normalization semantics |
| `replace_all(s: String, needle: String, replacement: String) -> String` | replaces non-overlapping left-to-right byte matches | an empty needle returns `s` unchanged; the result size is not capped; no case folding or regex |

All three are tested on C and Wasm in `compiler/tests/v087.test.ts`.

## 49.4 `E0338` match-guard diagnostic

A match guard whose expression is not `Bool` now has its own code and help
line. The checker runs before either back end, so C and Wasm print the same
text:

| Code | Message | Help |
| --- | --- | --- |
| `E0338` (v0.87) | `error[E0338]: match guard must be \`Bool\`, found \`Int\`` | `= help: write a Bool condition after \`if\`, for example \`if n > 0\`` |

The message names the found type. `compiler/tests/v083.test.ts` was updated
from the old generic E0301 expectation, and `compiler/tests/v087.test.ts`
checks the first line and help line are identical on C and Wasm.

## 49.5 `velith repl`

`velith repl [--wasm]` starts a line-based read-eval-print loop. It compiles
each input through the normal checker and back end; there is no separate
evaluation engine.

- `:help`, `:quit`/`:exit`, `:reset`, `:show`.
- Top-level `fn`, `struct`, `enum`, `import`, `pub` and `proof` declarations
  are stored after they type-check. One-line definitions work immediately;
  multiline `{ ... }` definitions are collected until braces balance.
- `let` and `var` lines are stored and reused by later expressions.
- Other lines are evaluated as expressions and printed (auto-wrapped in
  `print(...)`); `print(...)`, `if`, `while`, `for`, `return`, `break`,
  `continue` and assignments run as statements.
- Native is the default; `--wasm` uses the Wasm back end. Errors are printed
  and the REPL continues with the previous state intact.

Limits: this is a simple line-oriented REPL, not a full incremental compiler.
There is no command history, completion, syntax highlighting or readline
editing beyond the host terminal. Local file imports resolve from the current
folder. Proof checking is not run inside the REPL (`velith prove` handles
proofs). `:quit` still reads to the end of piped input in tests.

## 49.6 Tests and gates

`compiler/tests/v087.test.ts` adds 5 Node tests (total 491): Chain and Int
proof counts plus false claims and bridge drift, `std::text` on C and Wasm,
E0338 identical diagnostics, REPL on C and Wasm, and formatter checks.
Generated data, the playground bundle and `docs/proofs.html` are rebuilt from
source.
