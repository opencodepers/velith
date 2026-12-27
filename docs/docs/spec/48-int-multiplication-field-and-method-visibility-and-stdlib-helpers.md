# 48. Int multiplication laws, field and method visibility and stdlib helpers (v0.86.0)

Status: **implemented in v0.86.0**. This chapter records the v0.86 additions:
the first Int multiplication theorems, `pub` on struct fields and methods, and
more `std::text` and `std::time` helpers. It applies to both the C and Wasm
back ends.

## 48.1 Int multiplication laws

The kernel `stdlib/proof.vel` grows from 3154 to **3169 formatted lines**. The
fixed reduction of `imul` now normalizes signs and distributes over `iadd` on
both sides:

- `imul(ineg(x), y)` and `imul(x, ineg(y))` become `ineg(imul(...))`;
- `imul(iadd(x, y), z)` becomes `iadd(imul(x, z), imul(y, z))`;
- `imul(x, iadd(y, z))` becomes `iadd(imul(x, y), imul(x, z))`.

These are reduction rules for the existing mathematical `Int` model, not new
axioms, rules or trusted holes. `stdlib/wideproof.vel` adds a real
`fn wide_imul(a: Int, b: Int) -> Int` and six kernel-checked theorems:

| Theorem | Statement | Steps |
| --- | --- | ---: |
| `wide_int_mul_comm` | `forall a b: Int. imul(a, b) == imul(b, a)` | 13 |
| `wide_int_mul_assoc` | `forall a b c: Int. imul(imul(a, b), c) == imul(a, imul(b, c))` | 17 |
| `wide_int_mul_distrib` | `forall a b c: Int. imul(a, iadd(b, c)) == iadd(imul(a, b), imul(a, c))` | 2 |
| `wide_int_mul_zero` | `forall a: Int. imul(a, 0) == 0` | 2 |
| `wide_int_mul_one` | `forall a: Int. imul(1, a) == a` | 2 |
| `wide_int_mul_neg` | `forall a b: Int. imul(ineg(a), b) == ineg(imul(a, b))` | 2 |

Measured counts: `stdlib/wideproof.vel` checks **17 theorems / 118 steps**
(183 explanation claims); the six-file run (`stdlib/mathproof.vel`,
`stdlib/animproof.vel`, `stdlib/wideproof.vel`, `demos/mathx.vel`,
`examples/animproof.vel`, `examples/walletproof.vel`) checks **71 theorems /
521 steps**. `stdlib/mathproof.vel` stays 18 theorems / 170 steps. A false
multiplication claim such as `imul(2, 3) == 7` is rejected with P004.

Honest limits: there are no Int division, remainder, ordering or exponent
laws; machine overflow and 64-bit wraparound are not covered by proofs. The
`Int` model is mathematical. General enum induction and user-defined recursive
enum functions beyond the Tree bridge are still open.

## 48.2 Field and method visibility

`pub` is now accepted on struct fields and on struct methods and is printed by
`velith fmt`:

```velith
pub struct Account {
    pub id: Int,
    secret: Int,
}

pub fn (a: Account) open_id() -> Int {
    return a.id
}
```

The rule mirrors v0.85's module rule, so existing v0.85 code keeps working:

| Declaration | Exported members |
| --- | --- |
| struct with at least one `pub` field | only fields marked `pub` |
| struct with no `pub` field | every field (the v0.85 compatibility rule) |
| receiver type with at least one `pub` method | only methods marked `pub` |
| receiver type with no `pub` method | every method (the v0.86 compatibility rule) |

A non-exported member can be used inside its own module, including through a
`pub` wrapper function. Cross-module field reads, writes and struct literals
are checked in the checker; both C and Wasm report the same diagnostic:

| Case | Code | Message |
| --- | --- | --- |
| private field read, write or literal value | `E0336` | `error[E0336]: field \`lib::Account.secret\` is private in module \`lib\`` |
| private method call or method value | `E0337` | `error[E0337]: method \`lib::Vault.hidden\` is private in module \`lib\`` |

Syntax errors stay named: `pub(pkg)` on a field is `E0202`; `pub` on an enum
variant is `E0203`.

Limits: enum payload fields stay public (positional variants cannot mark
individual fields). There is no `pub(pkg)`, `pub(crate)`, `pub(super)` or
per-module friend access. A struct with private fields can only be built
inside its module (or by a constructor function there). Private fields still
cannot be omitted from a literal in the defining module.

## 48.3 `std::text` additions

`stdlib/text.vel` adds three pure helpers:

| Function | What it does | What it does not handle |
| --- | --- | --- |
| `split_words(s: String) -> List<String>` | splits on runs of ASCII space, tab, LF and CR | empty or whitespace-only input gives `[]`; leading/trailing whitespace is skipped; other Unicode spaces are not separators |
| `indent_lines(s: String, prefix: String) -> String` | puts `prefix` at the start of every LF-delimited line | `""` gives `""`; CRLF and trailing LF are kept byte for byte; no prefix is added after a final LF; a bare CR is not a line break |
| `count_occurrences(s: String, needle: String) -> Int` | counts non-overlapping byte matches | an empty needle gives 0; overlapping matches are not counted; UTF-8 byte matching only |

All three are tested on C and Wasm in `compiler/tests/v086.test.ts`.

## 48.4 `std::time` additions

`stdlib/time.vel` adds three helpers:

| Function | What it does | What it does not handle |
| --- | --- | --- |
| `iso_datetime(secs: Int) -> String` | UTC `YYYY-MM-DDTHH:MM:SSZ` for Unix seconds; negative seconds use floor day division | no fractional seconds, no time zone or offset, no locale formatting; years outside the four-digit padded form keep the `-` sign and at least four digits |
| `days_from_iso(text: String) -> Result<Int, String>` | strict `YYYY-MM-DD` Gregorian date to days since 1970-01-01; checks leap years and month lengths | accepts only 10 ASCII bytes with `-` at positions 4 and 7 and a four-digit year; no time part, no time-zone suffix, no signed or five-digit year; errors are `days_from_iso: expected YYYY-MM-DD`, `days_from_iso: expected digits in YYYY-MM-DD`, `days_from_iso: month out of range 1..12` and `days_from_iso: day out of range for month` |
| `weekday_name(days: Int) -> String` | English weekday name (`Sunday` to `Saturday`) for days since epoch | English only; no locale or abbreviations |

All three are tested on C and Wasm in `compiler/tests/v086.test.ts`.
