# 47. `pub` visibility, sorted lists and text helpers (v0.85.0)

Status: **implemented in v0.85.0**. This chapter records the v0.85 additions:
module visibility with `pub`, the first sorted-list proofs, and four
`std::text` helpers. It applies to both the native C and Wasm back ends.

## 47.1 `pub` visibility end to end

`pub` is accepted on top-level `fn`, `struct` and `enum` declarations. It is
kept on the AST, printed by `velith fmt`, and used by the module loader.

The rule has two cases, so existing v0.6 code keeps working:

| Module top level | Exported symbols |
| --- | --- |
| has at least one `pub` item | only items marked `pub` |
| has no `pub` item | every item is exported (the v0.6 compatibility rule) |

An item without `pub` in an explicit-export module is private to that module.
Fields stay public, struct/enum methods stay exported with their receiver
type, and `pub` is not required on methods. Built-in modules keep their
existing exports. Module code that stays inside its own module is not
affected; cross-module `use`/qualified access is checked in the module loader
before typecheck, so C and Wasm report the same error.

Wrong-visibility cases are named syntax or loader errors:

| Case | Code | Message |
| --- | --- | --- |
| `pub(pkg)` | `E0202` | `error[E0202]: `pub(pkg)` visibility is not supported yet` |
| `pub` inside a block or on a proof/non-declaration | `E0203` | `error[E0203]: `pub` is only allowed on top-level declarations` |
| private function imported or accessed from another module | `E0333` | `error[E0333]: function `m::f` is private in module `m`` |
| private struct imported or accessed from another module | `E0334` | `error[E0334]: struct `m::S` is private in module `m`` |
| private enum imported or accessed from another module | `E0335` | `error[E0335]: enum `m::E` is private in module `m`` |

Limits: there is no `pub(pkg)` or `pub(crate)`, and no enum-variant field
visibility. v0.86 adds opt-in `pub` fields and methods with `E0336`/`E0337`
(see chapter 48). A module is explicit-export as soon as one top-level item
has `pub`; there is no separate module-level declaration.

## 47.2 Sorted-list proof

The kernel `stdlib/proof.vel` gains one fixed predicate, `sorted`, on
`List<Nat>` (ascending, non-decreasing):

- `sorted(nil)` is `true`;
- `sorted(cons(x, nil))` is `true`;
- `sorted(cons(x, cons(y, ys)))` is `andb(leq(x, y), sorted(cons(y, ys)))`.

No proof rule, axiom or trusted hole is added; the kernel grows from 3126 to
3154 formatted lines.

`stdlib/mathproof.vel` adds a real spec function
`fn sorted(xs: List<Int>) -> Bool` and two kernel-checked theorems:

- `sorted_cons`: `forall x: Nat. forall y: Nat. forall ys: List<Nat>.
  andb(leq(x, y), sorted(cons(y, ys))) == true ->
  sorted(cons(x, cons(y, ys))) == true`. It is the cons step: prepending an
  element no larger than the head keeps a sorted list sorted.
- `sorted_unsorted_pair`: `sorted(cons(2, cons(1, nil))) == false`, the
  checked counterexample that rejects `[2, 1]`.

Measured counts: `stdlib/mathproof.vel` checks 18 theorems / 170 steps
(238 explanation claims); with `demos/mathx.vel` 20 theorems / 183 steps;
the six-file run 65 theorems / 483 steps; `stdlib/wideproof.vel` stays
11 theorems / 80 steps.

Honest limits of the proof universe: only this predicate, the cons step and
one counterexample are checked. There is no insertion-sort or `sort`
preservation theorem, no sorted-output/same-elements theorem, no duplicate or
multiplicity result, and no lemma over `List<Int>`, `List<Bool>` or
`List<Tree>`. The kernel `sorted` works on mathematical `Nat` lists;
compiled `Int` overflow, bounds, stack depth and compiler correctness remain
unproved. General enum induction remains open. General Int multiplication
laws are proved in v0.86 (see chapter 48).

## 47.3 `std::text` additions

`stdlib/text.vel` adds four functions:

| Function | What it does | What it does not handle |
| --- | --- | --- |
| `repeat(s: String, count: Int) -> String` | returns `s` repeated `count` times | `count <= 0` returns `""`; no separator, no maximum size cap, and very large results can exhaust memory |
| `trim_start(s: String) -> String` | removes leading ASCII space, tab, LF and CR bytes | does not strip other Unicode whitespace, does not touch trailing bytes |
| `trim_end(s: String) -> String` | removes trailing ASCII space, tab, LF and CR bytes | does not strip other Unicode whitespace, does not touch leading bytes |
| `split_lines(s: String) -> List<String>` | splits on LF (byte 10); one CR just before LF is removed | `""` returns `[]`; a trailing LF does not add a final empty line; a bare CR is not a line break; other Unicode line separators are not recognized |

All four work on bytes, inherit the string representation limits of the
language, and are tested on C and Wasm in `compiler/tests/v085.test.ts`.
