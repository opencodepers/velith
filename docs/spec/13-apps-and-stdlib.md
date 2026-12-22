# 13. Stateful web handlers and the standard library

Status: v0.12 implements this design (D-0035). It extends the built-in `web`
module in [10-web-and-playground.md](10-web-and-playground.md), function values
in [12-methods-and-functions.md](12-methods-and-functions.md) and the built-ins
in [02-syntax.md](02-syntax.md).

## Event handlers that keep state

`web::on(node, "event", handler)` accepts two kinds of handler:

- a `String` with the name of a top-level function (v0.7; unchanged), or
- a function value of type `fn() -> Unit` or `fn(Node) -> Unit` (v0.12).

A function value may be a capturing closure created in `main` or in another
function. The closure is made in the usual way: outer locals and parameters
are copied into the closure when the function value is created. The closure
stays alive in the DOM listener until the same element and event get a new
handler, or until the page ends. A handler must return `Unit`; a function
value with other parameters or a result type is E0301. Wrong argument count
is E0303. A built-in or method used as a handler is rejected as a function
value (E0304/E0320), as before.

The target argument is the DOM event target (`ev.target` when present,
otherwise the bound element), so one listener on a list can handle clicks on
buttons inside its rows.

### State between clicks

Captured bindings are read-only (v0.11). To keep changing state between
clicks, create a shared `List<T>` in `main`, capture it in the handler
closures, and change the list contents with `push`, `insert`, `remove_at`,
`pop` or list element assignment when available. A list has reference
semantics, so every closure sees the same elements. This is the explicit
state cell pattern:

```vel
fn main() {
    let items: List<Expense> = []
    fn on_click(target: Node) {
        push(items, Expense { amount: 2.5, category: "Food" })
        render(items)
    }
    web::on(web::by_id("add"), "click", on_click)
    render(items)
}
```

Scalar captures are copies. Changing a scalar outer variable later does not
change the closure's copy, and a closure cannot assign to the captured scalar
(E0318). Use a list cell for state that must change. A closure may also call
other nested functions and methods, including helper render functions that
read the same list cell.

#The budget app (`demos/budget.vel`, page `docs/budget.html`) uses this
pattern: `main` makes a shared `List<Expense>` and a shared `List<String>`
filter cell; nested handlers capture both, add and delete rows, change the
filter from the rail buttons and call a top-level render function. The page
shares the design tokens, top navigation and rail treatment with the other
pages, and its expense list scrolls with the custom scrollbar rules.

## Memory and lifetime (Wasm)

A closure passed to `web::on` moves one owned reference into the JS listener
registry. The Wasm module exports `__vel_drop_closure(ptr)` and two dispatchers,
`__vel_call_closure0(ptr)` and `__vel_call_closure1(ptr, target)`. The loader
keeps one listener for each element and event. When `web::on` replaces that
listener, the loader removes the old listener and calls `__vel_drop_closure`
for an old closure handler. This keeps a loop that rebinds a handler at flat
memory. Closures held by live listeners are freed with the page; they are not
a leak during normal app use. Cycle collection is still not built.

The C back end still rejects every `web` program with E0401.

## Standard library built-ins

These functions are built-in and need no import, like `len`, `push`, `map`
and `filter`. Names are reserved (E0316).

### Text building (`std::text`)

Building a long string with repeated `+` copies the whole result on every step.
`import std::text` (v0.22) provides `text::Builder { parts: List<String> }` with
`push(text)`, `push_char(ch)`, `push_int(n)`, `push_float(n)`, `to_string()`
and `length()`. `push*` appends a part to the shared list without copying the
earlier parts, and `to_string()` joins the parts once with `join(parts, "")`.
It works on C and Wasm. The JSON parser/serializer, `tensor::shape_text` and the
wordfreq, train and Sheets engine demos use it for loop-built strings.

## String functions

String indexes are UTF-8 byte offsets. `char_at` returns the UTF-8 character
that starts at a byte offset, or `""` when the offset is out of range or is
not a character start. `slice(s, start, end)` returns the bytes from `start`
to `end`, clamps both ends to `[0, len(s)]`, and returns `""` when `start >= end`.

| Call | Result | Notes |
| --- | --- | --- |
| `split(s, sep)` | `List<String>` | Splits on every `sep`; an empty `sep` gives one single-character string per character; `""` gives `[]`. |
| `join(list, sep)` | `String` | Joins `List<String>`; an empty list gives `""`. |
| `trim(s)` | `String` | Removes ASCII spaces, tabs, `\n` and `\r` at both ends. |
| `replace(s, from, to)` | `String` | Replaces every non-overlapping `from`; empty `from` returns `s`. |
| `contains(s, sub)` | `Bool` | True when `sub` occurs in `s`; empty `sub` is true. |
| `index_of(s, sub)` | `Int` | Byte index of the first `sub`, or `-1`; empty `sub` gives `0`. |
| `starts_with(s, prefix)` | `Bool` | Prefix test. |
| `ends_with(s, suffix)` | `Bool` | Suffix test. |
| `upper(s)`, `lower(s)` | `String` | ASCII letters change case; other bytes stay as they are. |
| `parse_int(s)`, `parse_float(s)` | `Result<Int, String>`, `Result<Float, String>` | v0.15: bad input returns `Err` instead of stopping (see chapter 16). The old fallback forms are `parse_int_or(s, default)` and `parse_float_or(s, default)`. |
| `char_at(s, i)` | `String` | One UTF-8 character at byte offset `i`, or `""`. |
| `byte_at(s, i)` | `Int` | v0.22: UTF-8 byte 0-255 at byte offset `i`, or `-1` out of range (negative or past the end). O(1) on Wasm. |
| `slice(s, start, end)` | `String` | Byte slice `[start, end)`. |
| `from_int(x)`, `from_float(x)` | `String` | Format like `str(x)`. |

### List functions

`push(list, value)` and `pop(list)` change the shared list. `insert` and
`remove_at` also change the shared list and return `Unit` / the removed
element. `map`, `filter`, `sort`, `sort_by`, `reverse` and `slice` return a
new list and do not change the input. The elements of a new list are copies
with the usual value semantics.

| Call | Result | Notes |
| --- | --- | --- |
| `pop(xs)` | `T` | Removes and returns the last element; empty list is a runtime error. |
| `insert(xs, i, value)` | `Unit` | Inserts before index `i` (`0..len(xs)`); bad index is a runtime error. |
| `remove_at(xs, i)` | `T` | Removes and returns element `i`; bad index is a runtime error. |
| `index_of(xs, value)` | `Int` | First index equal to `value`, or `-1`; supports `Int`, `Float`, `Bool` and `String` elements. |
| `contains(xs, value)` | `Bool` | True when `value` is in the list (same element types as `index_of`). |
| `find(xs, pred)` | `Int` | Index of the first element where `pred(x)` is true, or `-1`; `pred: fn(T) -> Bool`. |
| `sort(xs)` | `List<T>` | New ascending list; supports `Int`, `Float` and `String` elements; other element types are E0324. Since v0.22 this is a stable O(n log n) bottom-up merge sort on C and Wasm (O(n²) insertion sort before). |
| `sort_by(xs, less)` | `List<T>` | New stable sorted list; `less: fn(T, T) -> Bool` is true when the first value comes first. Since v0.22 also a stable bottom-up merge sort on C and Wasm, preserving the input order of equal keys at any list size. |
| `reverse(xs)` | `List<T>` | New list in reverse order. |
| `slice(xs, start, end)` | `List<T>` | New list with elements `[start, end)`, clamped like string `slice`. |

`index_of`, `contains` and `slice` are overloaded: the first argument type
chooses the String or List form.

### Math functions

| Call | Types | Result |
| --- | --- | --- |
| `abs(x)` | `Int -> Int` or `Float -> Float` | Absolute value. |
| `floor(x)`, `ceil(x)`, `round(x)` | `Float -> Float` | Round down, up, or to nearest with halves away from zero. |
| `min(a, b)`, `max(a, b)` | both `Int` or both `Float` | Smaller or larger value. |
| `pow(a, b)` | `Float, Float -> Float` | `a` to the power `b`. |
| `sqrt(x)` | `Float -> Float` | Square root (IEEE: negative gives NaN). |
| `random(seed)` | `Int -> Float` | Deterministic pseudo-random value in `[0, 1)`; same result on both back ends for the same seed. |

`random(seed)` is a pure function of the seed (SplitMix64-style mix). Call it
with different seeds to get a sequence.

## Errors and limits

- E0301/E0303 for wrong handler or built-in argument types or counts.
- E0324 for a list function that does not support the element type
  (`index_of`, `contains`, `sort`) or a non-list/non-string first argument.
- E0316 reserves all new built-in names.
- `insert`/`remove_at`/`pop` on an empty/out-of-range list stop with a clear
  runtime error on both back ends.
- Since v0.17 the C back end frees heap memory and collects cycles (chapter
  18, D-0040); Wasm reference cycles are still not collected.

## Velith Sheets engine v0.21 additions

The Sheets engine (`demos/sheets_engine.vel`) adds per-cell style flags in a
`Map<String, String>` on `Sheet` (`b` bold, `i` italic, `r` right align, `t`
thousands separators, `f` fixed 2 decimals), serialized as `!addr<TAB>style`
lines and cleared with the sheet. `get_display` remains plain for engine and
CSV tests; `get_display_styled` formats numeric values with `t`/`f` and
leaves text and errors alone. `rewrite_formula(raw, dRow, dCol)` shifts
relative cell references, keeps `$` anchors and string literals, and returns
`#REF!` for out-of-bounds results. `fill_rect` tiles a selection down/right
with rewritten references and pushes undo; `paste_tsv_from` rewrites relative
references for internal clipboard pastes and pushes undo. The app
(`demos/sheets.vel`) exposes bold/italic/right-align and number format
buttons, a fill handle on the active cell, header drag grips for column widths
and row heights, and layout persistence under `velith-sheets-layout-v1`.
