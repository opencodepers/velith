# 02. Syntax

Status: the syntax below is implemented in the compiler (v0.1 core plus
structs, enums, `match`, lists and generic functions, v0.2; String
concatenation, `to_string` and the Wasm String target, v0.3; `for x in list`,
Wasm lists/structs/enums/`match` and memory freeing, v0.5; modules/imports,
`if` expressions, nested functions and string interpolation, v0.6; the
built-in `web` module and its `Node` type, v0.7; the `#[test]` attribute and
the optional `assert` message, v0.8; struct methods, enum fields, function
types and function values with closures, v0.11; `from_codepoint`, v0.13). Items marked planned are not
parsed yet. See [12-methods-and-functions.md](12-methods-and-functions.md) for
the v0.11 rules.

In v0.21 the lexer also accepts spreadsheet error literals of the shape
`#...!` (for example `#REF!`, `#DIV/0!`) in expression position; the parser
lowers them to the error expression `Expr::Bad`, which evaluates to that error
value. String literals are unchanged: `rewrite_formula` never rewrites text
inside quotes.

## Lexical rules

- Source files are UTF-8 text with the extension `.vel`.
- Line comments start with `//` and run to the end of the line.
- Block comments start with `/*` and end with `*/`. They do not nest.
- Identifiers match `[A-Za-z_][A-Za-z0-9_]*`.
- Style: `snake_case` for functions and variables, `PascalCase` for types.
- Keywords: `fn`, `let`, `var`, `if`, `else`, `while`, `for`, `in`, `return`,
  `break`, `continue`, `true`, `false`, `match`, `struct`, `enum`, `import`,
  `as`, `pub`. `pub` is a top-level visibility keyword since v0.85 (`pub fn`,
  `pub struct`, `pub enum`); see chapter 06.
- Integer literals are decimal digits. `_` may separate digits: `1_000_000`.
  Type: `Int`.
- Float literals have a decimal point or an exponent: `1.5`, `2.0e3`,
  `1_000.5`. Type: `Float`.
- Boolean literals: `true`, `false`.
- String literals use double quotes: `"text"`. Escapes: `\n`, `\t`, `\r`,
  `\\`, `\"`, `\0`, `\{`, `\}`. A string is immutable UTF-8 text.
  `{expr}` inside a string is interpolation (v0.6): see String interpolation
  below.
- A newline or `;` ends a statement. Both are accepted.
- An expression can continue on the next line only inside parentheses or
  after a binary operator. A newline after a complete expression ends the
  statement.

## Grammar summary

This EBNF describes the v0.1 core. `NEWLINE` and `;` both end a statement.

```ebnf
program     = { import_decl } { item_decl } ;
import_decl = "import" IDENT [ "as" IDENT ] ;
item_decl   = [ "#" "[" "test" "]" ] [ "pub" ] ( fn_decl | struct_decl | enum_decl ) | proof_decl ;
fn_decl     = "fn" IDENT [ "<" IDENT { "," IDENT } [ "," ] ">" ]
              "(" [ params ] ")" [ "->" type ] block ;
struct_decl = "struct" IDENT "{" { IDENT ":" type } "}" ;
enum_decl   = "enum" IDENT "{" { variant } "}" ;
variant     = IDENT [ "(" [ type { "," type } [ "," ] ] ")" ] ;
params      = param { "," param } [ "," ] ;
param       = IDENT ":" type ;
type        = IDENT { "::" IDENT } [ "<" type { "," type } [ "," ] ">" ] ;

block       = "{" { NEWLINE } { stmt { NEWLINE } } "}" ;

stmt        = let_stmt | var_stmt | assign_stmt | if_stmt | while_stmt
            | for_stmt | fn_decl | return_stmt | break_stmt | continue_stmt
            | expr_stmt ;
let_stmt    = "let" IDENT [ ":" type ] "=" expr ;
var_stmt    = "var" IDENT [ ":" type ] "=" expr ;
assign_stmt = ( IDENT | IDENT "." IDENT ) "=" expr ;
if_stmt     = "if" expr block { "else" "if" expr block } [ "else" block ] ;
while_stmt  = "while" expr block ;
for_stmt    = "for" IDENT "in" expr block ;
return_stmt = "return" [ expr ] ;
break_stmt  = "break" ;
continue_stmt = "continue" ;
expr_stmt   = expr ;

expr        = logic_or ;
logic_or    = logic_and { "||" logic_and } ;
logic_and   = equality { "&&" equality } ;
equality    = comparison { ( "==" | "!=" ) comparison } ;
comparison  = additive { ( "<" | "<=" | ">" | ">=" ) additive } ;
additive    = multiplicative { ( "+" | "-" ) multiplicative } ;
multiplicative = unary { ( "*" | "/" | "%" ) unary } ;
unary       = ( "-" | "!" ) unary | postfix ;
postfix     = primary { "(" [ args ] ")" | "." IDENT | "[" expr "]" } ;
args        = expr { "," expr } [ "," ] ;
primary     = INT | FLOAT | "true" | "false" | STRING | IDENT
            | "(" expr ")"
            | IDENT { "::" IDENT } [ "(" [ args ] ")" ] (* variant or qualified call *)
            | "if" expr block "else" block            (* if expression *)
            | IDENT "{" [ field_inits ] "}"            (* struct literal *)
            | "[" [ args ] "]"                         (* list literal *)
            | match_expr ;
match_expr  = "match" expr "{" { pattern [ "if" expr ] "=>" expr } "}" ;
pattern     = "_" | IDENT { "::" IDENT } [ "(" [ pattern { "," pattern } ] ")" ] ;
field_inits = IDENT ":" expr { "," IDENT ":" expr } [ "," ] ;
```

In a condition of `if` or `while`, and in the scrutinee of `match`, an
`IDENT {` starts the block, not a struct literal. Wrap a struct literal in
parentheses there: `if (Point { x: 1.0, y: 2.0 }.x == 1.0) { ... }`.

Notes:

- Top-level items are `fn`, `struct` and `enum` declarations. The order does
  not matter: a function can call or use a type declared later in the file.
- `#[test]` before a top-level `fn` marks a test (v0.8). It is the only
  attribute. A test function takes no parameters and returns no value; the
  test runner uses the function as an entry point in the root file only.
- Parameter types are required. The return type is optional. If it is
  omitted, the compiler infers it from the `return` statements. A function
  with no `return` value has type `Unit`.
- There is no overloading. Two functions with the same name are an error.
- Nested functions are implemented (v0.6). See "Nested functions" below.
- `if` is both a statement and an expression (v0.6).
- Conditions need no parentheses. Braces are always required.

## Statements

### `let` and `var`

```vel
let x = 10            // immutable, type Int inferred
let y: Float = 1      // immutable, integer literal becomes Float
var count = 0         // mutable
count = count + 1     // assignment is allowed for var only
```

- `let` binds a name that cannot change. Assigning to it is a type error.
- `var` binds a name that can change with `name = expr`. The new value must
  have the same type as the old value.
- A list element can change with `xs[i] = expr` (v0.66). The base is a list
  variable or another list index, for example `grid[i][j] = value`. The
  index must be an `Int`, the value must match the list element type, and the
  list contents are mutable through both `let` and `var` bindings, like
  `push(xs, value)`. The check is at run time on both back ends: a negative
  index or an index at or past `len(xs)` stops the program with
  `runtime error: list index N is out of range (length M)` and exit code 1
  on native, or a Wasm runtime error with the same message. There are no
  compound forms such as `xs[i] += 1`; write `xs[i] = xs[i] + 1`.
- A name can be declared again in the same block. The new binding hides the
  old one from that point on.
- A variable must be declared before it is used.

### `if`

```vel
if n < 0 {
    print("negative")
} else if n == 0 {
    print("zero")
} else {
    print("positive")
}
```

The condition must have type `Bool`.

### `while`, `break`, `continue`

```vel
var i = 0
while i < 10 {
    i = i + 1
    if i == 5 {
        continue
    }
    if i == 8 {
        break
    }
    print(i)
}
```

`break` leaves the nearest `while` or `for` loop. `continue` starts the next
round of the nearest loop. Both are errors outside a loop.

### `for`

```vel
let xs = [1, 2, 3]
for x in xs {
    print(x * x)
}
```

`for x in list_expr { ... }` visits each element of a `List<T>` in order. Map and
Set values are not lists; use `for key in map.keys()` or `for value in set.to_list()`
(chapter 17). Since v0.19 a loop variable can also be a tuple pattern, for example
`for (key, value) in pairs` where `pairs` is a `List<(K, V)>` (see **Tuples and
patterns** below). The list expression is evaluated once before the loop. The
loop variable `x` is immutable and has type `T`; it hides any outer `x` while the
body runs. `break` and `continue` work as in `while`. The list is not changed by
the loop; use `while` with an index to write `xs[i]`.

### `return`

`return` ends the function. `return expr` gives the value. A bare `return`
gives `Unit`. A function with a non-`Unit` return type must return a value on
every path. The compiler checks this.

### Imports

```vel
import math
import text as t

fn main() {
    print(math::add(1, 2))
    print(t::shout("hi"))
}
```

`import name` loads `name.vel` next to the current file. Use its top-level
functions, structs and enums through `name::item`; `import name as alias` uses
`alias::item` instead. Imports come before other top-level items. See
[06-modules.md](06-modules.md) for the full rules.

### Nested functions

```vel
fn outer(n: Int) -> Int {
    fn square(x: Int) -> Int {
        return x * x
    }
    return square(n) + 1
}
```

A function can be declared inside a block. It is visible by name in that
block and can call itself, sibling nested functions and top-level functions.
In v0.11 a nested function that reads an outer local variable or parameter
captures it **by value** when the function value is created; later changes to
the outer variable do not change the captured copy. Assigning to a captured
variable inside the nested function is E0318. See
[12-methods-and-functions.md](12-methods-and-functions.md).

### Function types and function values

A function type is written `fn(Int, String) -> Bool` or `fn() -> Unit`. It
can annotate a binding, parameter, return type, list element, struct field or
enum payload. A function value comes from a top-level function name, a nested
function name, an anonymous `fn (x: Int) -> Int { ... }` expression (v0.19),
a method reference such as `counter.add`, or a built-in such as `hash` or
`len`. All are called with the usual `f(x)` syntax, including arbitrary
callee expressions like `fs[0](7)`, `box.f(4)` and `map.get_or(k, f)(x)`.
Anonymous functions capture outer locals by value. Generic functions as
values and non-function calls give clear errors (E0326/E0304). Recursive
nested functions may capture outer values, and recursion stops at the
published 4096-frame limit with error `E0332` (chapter 46).

### String interpolation

```vel
let name = "Velith"
let n = 3
print("hello {name}, {n + 1} times")
print("literal braces: \{x\}")
```

An unescaped `{expr}` inside a string evaluates the expression and inserts
its text. The expression must have a type that `str` accepts (`Int`, `Float`,
`Bool` or `String`), else E0324. `\{` and `\}` are literal braces.

## Structs

```vel
struct Point {
    x: Float,
    y: Float,
}

fn main() {
    var p = Point { x: 1.0, y: 2.0 }
    p.x = p.x + 0.5
    print(p.x)
}
```

- A struct has one or more named fields. Field names are unique. Struct
  names are unique among types and cannot be a built-in type name.
- A struct literal gives every field exactly once, in any order, as
  `Point { x: 1.0, y: 2.0 }`. Fields separate with commas (or newlines).
- `p.x` reads a field. `p.x = v` changes a field of a `var` binding; it is
  an error for a `let` binding or a parameter.
- A struct value is copied on assignment, argument passing and return. A
  change through one copy does not change another copy.
- A struct can contain another struct, an enum or a `List`. A struct cannot
  contain itself by value (error E0320); use `List<Node>` for a recursive
  struct. A recursive enum is allowed (v0.82): `enum Tree { Leaf, Node(Int,
  Tree, Tree) }`, including mutual recursion between enums. An enum field
  whose type is a recursive enum is a boxed pointer in C and an i32 heap
  pointer in Wasm; enum values still behave as values (clone/drop copy the
  tree).
- Structs cannot be compared with `==` or printed with `print` yet. Compare
  fields instead.
- A struct can have methods: `fn (p: Point) len() -> Float { ... }`, called as
  `p.len()` (v0.11). The receiver is parameter 0 and passes by value; methods
  work in modules and on imported structs, and give clear errors for a wrong
  receiver, unknown method, or wrong argument count or type.

## Enums and `match`

```vel
enum Shape {
    Circle(Float),
    Rect(Float, Float),
    Empty,
}

fn area(s: Shape) -> Float {
    return match s {
        Shape::Circle(r) => 3.141592653589793 * r * r,
        Shape::Rect(w, h) => w * h,
        Shape::Empty => 0.0,
    }
}
```

- An enum has one or more variants. A variant has zero or more positional
  values, written `Name(Type, ...)`.
- `Name::Variant` creates a value; `Name::Variant(a, b)` creates one with
  payload values. `Name::Empty()` with empty parentheses is the same as
  `Name::Empty`.
- `match value { Pattern => result, ... }` is an expression. An arm is
  `Pattern => result` or `Pattern if guard => result`. Top-level arms are a
  variant pattern (`Name::Variant`, `Name::Variant(x, y)`, or the short
  forms `Some`, `None`, `Ok`, `Err`) or the wildcard `_`; `_` matches any
  value and binds nothing.
- Patterns nest inside variant payloads: `Tree::Node(n, Tree::Leaf, _)` and
  `Some(Tree::Node(_, Tree::Leaf, Tree::Leaf))`. In a nested position, `_`
  is a wildcard, a lowercase identifier is a binding, and an uppercase or
  short-constructor name is a variant resolved from the payload type;
  `Name::Variant` also works when qualified. Bindings are immutable, exist
  only in that arm (including its guard), and work the same at any depth.
- A guard is any `Bool` expression after `if` and may use the arm's
  bindings and outer values; a non-`Bool` guard is E0301. Arms are tried in
  source order; a failed guard falls through to later arms.
- Exhaustiveness is checked over the unguarded arms only: a guarded arm
  does not cover a case on its own, so a later unguarded arm must cover it
  (missing case is E0322 with a witness such as
  `Tree::Node(_, Tree::Node(_, _, _), _)`). An arm already covered by earlier
  unguarded arms is E0322 (unreachable). A pattern with the wrong enum name
  (for example `Colour::Red` matched against a `Tree`) is E0322, and a
  nested pattern with the wrong payload type, unknown variant or wrong
  binding count is E0322. A duplicate binding name in one pattern is E0315.
- Guard reachability is a deliberate limit: the checker does not evaluate
  guard conditions, so a guarded arm never makes a later arm unreachable on
  its own (a guarded arm followed by an identical unguarded arm is allowed).
  An arm whose reachability depends on a guard failing is not reported.
- All arms must have the same type (error E0301 when one arm returns a
  `String` and another returns an `Int`). `match` arms are single
  expressions; use a function call for a longer body.
- At runtime, if no arm matches (for example an unchecked IR match with no
  arms), the program stops with `panic: no match arm matched` on both C and
  Wasm. Exhaustively checked source matches always reach an unguarded arm.
- The scrutinee must have a known enum type. If the type comes from a
  function with an inferred return type, annotate the variable or declare
  the return type of the function.
- Enum values cannot be compared with `==` or printed with `print` yet. Use
  `match`.

## Lists

```vel
fn main() {
    let xs = [1, 2, 3]
    print(len(xs))     // 3
    print(xs[0])       // 1
    push(xs, 4)
    print(xs[3])       // 4
}
```

- `List<T>` is a growable list of values of type `T`. `[a, b, c]` is a list
  literal. All elements must have the same type (`[1, 2.5]` becomes
  `List<Float>` by the integer literal rule).
- An empty literal `[]` needs a known type: an annotation, a parameter
  type, or a declared return type.
- `xs[i]` reads element `i` (an `Int`). The index is checked at run time:
  a negative index or an index at or past `len(xs)` stops the program with
  a runtime error.
- v0.23 optimisation: the C and Wasm code generators drop the per-element
  bounds check for `xs[i]` when all of these are true: an enclosing `while`
  condition is exactly `i < len(xs)` (or an `&&` chain of such comparisons
  for the same `i`), `i` is a mutable `Int` declared in the same block with
  value `0`, the loop body changes `i` only in its final statement
  `i = i + 1`, and `xs` is only read in the body (never reassigned, shadowed,
  passed to a function that could change it, or otherwise touched). Any other
  index keeps its check: for example `xs[i + 1]`, `while i <= len(xs)`, an
  index changed inside the body, or a list modified inside the loop still
  trap or error normally when out of range. The proof lives in
  `compiler/src/loop_bounds.ts`; it marks only `list[i]` uses that match the
  pattern. See also [17-collections.md](17-collections.md).
- `push(xs, value)` adds a value at the end. `len(xs)` gives the number of
  elements. `len(s)` on a `String` gives the number of UTF-8 bytes.
- A list is a shared handle: copies of a list see the same elements, and
  `push` or `xs[i] = value` through one copy is seen through all copies.
  `let` stops rebinding the variable, not changing the list contents.
- Element assignment `xs[i] = value` (v0.66) evaluates the list, the index
  and the value once, checks bounds, then stores the value. For a managed
  element type (`String`, heap structs, lists and so on) the old element is
  released or dropped and the new value is moved into the slot. Nested
  targets such as `grid[i][j] = value` read the inner list and assign into
  that shared list.
- Lists are allocated on the heap. Both back ends free them by reference
  counting, and since v0.19 both the C and Wasm back ends also collect
  reference cycles (see [04-memory.md](04-memory.md) and
  [18-native-memory.md](18-native-memory.md)).

## Generic functions

```vel
fn first<T>(items: List<T>) -> T {
    return items[0]
}

fn main() {
    print(first([1, 2, 3]))      // 1
    print(first(["a", "b"]))    // a
}
```

- A function can declare type parameters after its name: `fn name<T, U>(...)`.
- Type arguments are inferred from the argument types at each call. There
  is no explicit type argument syntax yet. A type parameter that does not
  appear in a parameter type cannot be inferred (error E0323).
- Inside a generic function a type parameter is opaque: values of type `T`
  can be stored, passed, put in a `List<T>`, indexed out of a `List<T>` and
  returned. Operators, `print`, `str`, `int`, `float`, field access and
  `match` on a bare `T` are compile errors. Use `len`, `push` and indexing on
  `List<T>` values, or write a separate function per type.
- Each call with new type arguments gets its own compiled copy of the
  function (monomorphization). Both back ends support generic instances on
  lists, structs, enums and scalar types.
- Generic structs and generic enums are planned.

## Expressions

### `if` expression

```vel
let x = if a > 0 { 1 } else { 2 }
```

Both branches are required. Each branch block contains exactly one
expression statement, which is the value of that branch. The condition is
`Bool` and both branch values must have the same type. An `else if` chain
inside an expression is allowed and means a nested `if` expression in the
`else` branch (`if a { 1 } else if b { 2 } else { 3 }`). An `if` expression
without a final `else` is error E0202.

- Integer literals: `42`, `1_000_000`.
- Float literals: `1.5`, `2.0e3`.
- Boolean literals: `true`, `false`.
- String literals: `"hello\n"`.
- Identifiers: a variable or a function name.
- Calls: `f(a, b)`. Arguments are evaluated from left to right.
- Parentheses: `(a + b) * c`.
- Unary `-` works on `Int` and `Float`. Unary `!` works on `Bool`.

### Operator precedence

From highest to lowest:

| Level | Operators | Notes |
| --- | --- | --- |
| 1 | unary `-`, `!` | right to left |
| 2 | `*`, `/`, `%` | left to right; `%` is `Int` only |
| 3 | `+`, `-` | left to right |
| 4 | `<`, `<=`, `>`, `>=` | left to right; `Int` and `Float` |
| 5 | `==`, `!=` | left to right; `Int`, `Float`, `Bool`, `String` |
| 6 | `&&` | left to right; short-circuit; `Bool` only |
| 7 | `\|\|` | left to right; short-circuit; `Bool` only |

Rules:

- `+`, `-`, `*`, `/` take two `Int` values or two `Float` values. Mixing
  `Int` and `Float` is a type error.
- `+` on two `String` values joins them and gives a new `String`
  (v0.3). Other arithmetic operators on `String` are errors (E0307).
- `%` takes two `Int` values.
- `/` on `Int` truncates toward zero: `7 / 2` is `3`, `-7 / 2` is `-3`.
- `%` has the sign of the dividend: `-7 % 2` is `-1`.
- `Int` is 64-bit two's complement, and arithmetic is **always checked**
  (v0.84): `+`, `-`, `*`, `/`, `%` and unary `-` stop with `E0330` when the
  result does not fit (for example `9223372036854775807 + 1`,
  `-9223372036854775807 - 2`, `3037000500 * 3037000500`, `MIN / -1` and
  `-MIN`). There is no wrapping fast mode. `MIN % -1` is `0`.
- Division or remainder by zero on `Int` stops with `E0331` (`integer
  division by zero` / `integer remainder by zero`). `Float` follows IEEE 754:
  division by zero gives infinity or NaN.
- Recursion is limited to 4096 active user calls including `main` (v0.84);
  the next call stops with `E0332` and the message says the limit
  (`maximum call depth is 4096 frames`). See chapter 46.
- A `Float` literal always has a `.` or an exponent: `1.5`, `2.0e3`.
- `&&` and `||` do not evaluate the right side when the result is already
  known.
- Comparisons produce `Bool`.

## Built-in functions

| Call | Types | Result | Status |
| --- | --- | --- | --- |
| `print(value)` | `Int`, `Float`, `Bool`, `String` | `Unit` | Implemented (native and Wasm) |
| `len(x)` | `String`, `List<T>` | `Int` | Implemented (native and Wasm) |
| `str(x)` | `Int`, `Float`, `Bool`, `String` | `String` | Implemented (native and Wasm) |
| `to_string(x)` | `Int`, `Float`, `Bool`, `String` | `String` | Implemented (alias of `str`, v0.3) |
| `int(x)` | `Float`, `String` | `Int` | Implemented (native and Wasm) |
| `float(x)` | `Int`, `String` | `Float` | Implemented (native and Wasm) |
| `push(list, value)` | `List<T>` and `T` | `Unit` | Implemented (native and Wasm) |
| `assert(cond [, "message"])` | `Bool`, optional `String` | `Unit` | Implemented (native and Wasm) |
| `map(xs, f)` | `List<T>` and `fn(T) -> U` | `List<U>` | Implemented (v0.11) |
| `filter(xs, pred)` | `List<T>` and `fn(T) -> Bool` | `List<T>` | Implemented (v0.11) |
| `fold(xs, init, f)` | `List<T>`, `U` and `fn(U, T) -> U` | `U` | Implemented (v0.11) |
| `split`, `join`, `trim`, `replace`, `contains`, `index_of`, `starts_with`, `ends_with`, `upper`, `lower`, `parse_int`, `parse_float`, `char_at`, `byte_at`, `slice`, `from_int`, `from_float` | see [13-apps-and-stdlib.md](13-apps-and-stdlib.md) | string, `Int` or byte results | Implemented (v0.12; `byte_at` v0.22) |
| `pop`, `insert`, `remove_at`, `index_of`, `contains`, `find`, `sort`, `sort_by`, `reverse`, `slice` | see [13-apps-and-stdlib.md](13-apps-and-stdlib.md) | element, `Unit`, `Int`, `Bool` or list results | Implemented (v0.12; stable merge sort v0.22) |
| `abs`, `floor`, `ceil`, `round`, `min`, `max`, `pow`, `sqrt`, `random` | see [13-apps-and-stdlib.md](13-apps-and-stdlib.md) | numeric results (`random(seed)` is pure) | Implemented (v0.12) |
| `from_codepoint(n)` | `Int` | `String` | One UTF-8 character for a Unicode code point, or `""` for an invalid code point (v0.13) |
| `parse_int_or(s, default)` | `String`, `Int` | `Int` | Parsed integer, or `default` when `s` is not an integer (v0.15) |
| `parse_float_or(s, default)` | `String`, `Float` | `Float` | Parsed float, or `default` when `s` is not a float (v0.15) |
| `panic(message)` | `String` | Never | Stops the program with `panic: <message>`; exit code 1 on native, console and page error state in Wasm (v0.15) |
| `input()` | none | `String` | Planned (phase 2) |

`print` writes the value and a newline. `Float` prints with up to 15
significant digits (the C format `%.15g`). `Bool` prints `true` or `false`.

- `len(s)` on a `String` counts UTF-8 bytes. `len(list)` counts elements.
- `str(x)` formats a value the same way as `print`, without the newline.
  `to_string(x)` is another name for `str(x)` (v0.3). On Wasm, `str(Float)`
  uses the host import `str_f64`, which formats the same way as `%.15g`.
- `int(f)` truncates a `Float` toward zero. `int(s)` reads an `Int` from a
  string, with an optional sign and optional spaces around it. A value out
  of range, NaN, or a string that is not an integer stops the program with
  a runtime error.
- `float(i)` converts an `Int` to the nearest `Float`. `float(s)` reads a
  `Float` from a string (decimal or exponent form). Bad input or a result
  out of range stops the program with a runtime error.
- `assert(cond)` does nothing when `cond` is `true`. When it is `false`,
  the program prints `runtime error: assertion failed at line N` to standard
  error and exits with code 1 (in Wasm it traps with `unreachable`). The
  optional second argument is a message string: `assert(x == 5, "x must be 5")`
  adds `: x must be 5` after the line number. Wrong argument count gives
  E0303; a non-String message gives E0301. Both back ends report the same
  line number and message (v0.8).
- `push(list, value)` adds one element at the end of the list.
- A built-in name cannot be used as a function name or a variable name.

## Entry point

- An executable program needs `fn main()` with no parameters.
- `main` may return `Unit` or `Int`. An `Int` return value is the process
  exit code.
- A program without `main` is an error when the target is an executable.
  A library target (planned, phase 2) does not need `main`.
- A test file run with `velith test` does not need `main`: each `#[test]`
  function is compiled as an entry point on both back ends (v0.8).

## Tuples and patterns (v0.19)

A tuple has two or more values: `let pair = (1, "two")`. Its type is written
`(Int, String)`. Read slots with `.0`, `.1`, and so on. Tuples can be used in
`sig` parameters and return types, list elements, map values and struct fields;
`print` formats them as `(1, two)`. Tuples support `==` and `!=` deeply.

Tuple patterns work in `let`, `var` and `for`:

```vel
let (a, b) = (1, "two")
let (n, (m, _)) = (5, (6, "ignored"))
let pairs: List<(Int, String)> = [(1, "a"), (2, "b")]
for (num, label) in pairs {
    print(num + len(label))
}
```

`_` ignores a slot. Nested patterns are allowed. A pattern with the wrong
number of slots or a non-tuple value is E0329 with a clear help line; a slot
with the wrong type is E0301 naming the tuple element.
