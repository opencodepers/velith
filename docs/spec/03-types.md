# 03. Types

Status: the type system below is implemented (v0.1 core plus structs, enums,
lists, generic functions and the v0.2 built-ins; String concatenation and
`to_string` in v0.3; modules, `if` expressions, nested functions and string
interpolation in v0.6; generic functions as first-class values and shared
mutable closure captures in v0.28). Items marked planned are not built yet.

## Principles

- **Static.** Every expression has a type that is known before the program
  runs. A type error stops the build.
- **Strong.** There are no implicit conversions that lose data. `Int` and
  `Float` do not mix by accident.
- **Inferred.** Most types are found by the compiler. Annotations are
  optional in most places.

## Primitive types

| Type | Meaning | Notes |
| --- | --- | --- |
| `Int` | signed 64-bit integer | range -2^63 to 2^63-1; arithmetic is always checked (E0330 overflow, E0331 division/remainder by zero), no wrapping mode |
| `Float` | IEEE 754 64-bit floating point | follows IEEE 754 rules for rounding, infinity and NaN |
| `Bool` | `true` or `false` | |
| `String` | immutable UTF-8 text | no null value; an empty string is `""` |
| `Unit` | the type with one value | written `Unit`; the result of `print` and of functions with no return value |
| `Node` | opaque web DOM element handle | v0.7; only values from the built-in `web` module; represented as an `i64` handle in Wasm |

Integer overflow is a named runtime error, not wrapping (v0.84). `+`, `-`,
`*`, `/`, `%` and unary `-` check the signed 64-bit result on both C and
Wasm; overflow stops with `error[E0330]` and a file/line, and division or
remainder by zero stops with `error[E0331]`. There is no fast-wrap release
mode. `MIN % -1` returns `0`; `MIN / -1` and unary `-MIN` are `E0330`.
`Float` keeps IEEE 754 semantics. See chapter 46.

## Function types

A function type is written `fn(Int, String) -> Bool`. A function with no
result has type `fn(Int) -> Unit`.

Function types are value types in v0.11: a function value can be stored in a
`let`/`var`, passed, returned and kept in lists, struct fields and enum
payloads. Values come from top-level and nested named functions, anonymous
functions, and (since v0.28) generic functions instantiated with explicit
type arguments (`map::<Int>`) or inferred from the expected function type at
the assignment or call site. Nested functions capture read-only outer values
by value; a mutable outer `var` assigned inside a nested function is shared
through a heap cell. See [12-methods-and-functions.md](12-methods-and-functions.md).

## Inference

Velith uses unification-based local type inference:

1. Each `let` or `var` without an annotation gets a fresh type variable.
2. Each expression adds constraints. For example, `a + b` requires `a` and
   `b` to have the same numeric type, and the result has that type.
3. The checker unifies the constraints. A conflict is a type error.
4. A type variable that is still open at the end of its scope becomes `Int`
   if it came from an integer literal, and is an error otherwise.

Examples:

```vel
let a = 1 + 2            // Int
let b = 1.5 * 2.0        // Float
let c = a < 3            // Bool
let d = "hi" == "hi"     // Bool
let e: Float = 1         // Float (integer literal becomes Float)
```

The return type of a function without `-> Type` is inferred from its
`return` statements. All `return` statements in one function must agree.

Type inference is local to a function. A generic function call infers its
type arguments from the arguments and the expected return type; a generic
function used as a value infers them from the expected function type when one
is known. Let-polymorphism is planned (phase 2).

## Literal coercions

There is one implicit conversion: an **integer literal** used where a
`Float` is expected becomes a `Float`.

```vel
let x: Float = 1          // ok
fn scale(v: Float) -> Float { return v * 2.0 }
let y = scale(3)          // ok, 3 becomes 3.0
```

This does not apply to variables or expressions:

```vel
let n = 1
let x: Float = n          // error: expected Float, found Int
let z = 1 + 2.0           // error: Int + Float
```

Use a Float literal (`let f: Float = 1`), an explicit conversion
(`float(n)`, planned phase 2), or a function that returns `Float`.

## Annotations

Annotations are written after `:` on parameters, `let`, and `var`, and after
`->` on a function.

```vel
fn area(width: Float, height: Float) -> Float {
    return width * height
}

let total: Int = 0
```

An annotation is checked against the inferred type. If they differ, the
compiler reports an error at the annotation.

## Definite return

A function with a return type other than `Unit` must return a value on every
path. The checker looks at `if`/`else` and `while`:

- An `if` without `else` does not count as returning.
- A `while` loop does not count as returning, because it may run zero times.
- A block returns if it ends in a `return`, or if every branch of a final
  `if`/`else` returns.

```vel
fn sign(n: Int) -> Int {
    if n < 0 {
        return -1
    } else {
        return 1
    }
}                          // ok

fn bad(n: Int) -> Int {
    if n < 0 {
        return -1
    }
}                          // error: missing return on some paths
```

## Compound types (implemented, v0.2)

| Type | Meaning | Notes |
| --- | --- | --- |
| `struct Point { x: Float, y: Float }` | named fields | value type: copied on assignment and calls |
| `enum Shape { Circle(Float), Rect(Float, Float), Empty }` | tagged values | matched exhaustively with `match` |
| `List<T>` | growable list of `T` | shared handle; index checked at run time |
| `Map<K, V>` | insertion-ordered hash map (v0.16) | shared handle; keys `String`, `Int`, `Float` or a struct with `hash`/`eq` (chapter 17) |
| `Set<T>` | insertion-ordered hash set (v0.16) | shared handle; elements `String`, `Int`, `Float` or a struct with `hash`/`eq` (chapter 17) |
| `(T1, T2, ...)` | tuple with two or more slots (v0.19) | value type; fields `.0`, `.1`; destructured with `let`/`var`/`for` patterns |
| `T` in `fn f<T>(...)` | type parameter of a generic function | inferred from arguments; monomorphized |

Rules:

- An annotation (`let`, parameter, return type) is checked against the
  inferred type; a mismatch is error E0301.
- Struct values have value semantics; lists have reference semantics
  (copies share the same elements).
- `==` and `!=` work on `Int`, `Float`, `Bool`, `String`, `List<T>`, `Map<K, V>`,
  `Set<T>` and tuples (v0.19). Strings compare bytes; lists compare in order;
  maps and sets compare order-independently and deeply; tuples compare slot by
  slot. `hash` is defined for the same types plus user struct keys. Structs and
  enums themselves are not compared with `==`.
- `+` on two `String` values gives a new `String` (v0.3). The result is a
  fresh heap string; the inputs do not change.
- `print` accepts `Int`, `Float`, `Bool` and `String` only.
- Struct and enum names share one namespace with each other. They cannot
  reuse a built-in type name or `List`.
- A struct cannot contain itself by value (error E0320). Recursive types
  through `List` are allowed, for example `struct Node { children:
  List<Node> }`. A recursive enum is allowed directly or through other
  enums (v0.82), for example `enum Tree { Leaf, Node(Int, Tree, Tree) }`;
  a cycle that contains a struct by value is still E0320. Recursive enum
  payloads are boxed in C and heap pointers in Wasm; an enum is an ordinary
  field and list element type (v0.11).
- Inside a generic function a type parameter `T` is opaque. Only storing,
  passing, returning, `T` inside `List<T>`, `len`, `push` and indexing a
  `List<T>` are allowed on values that involve `T`. Operators, `print`,
  `str`, `int`, `float`, field access and `match` on a bare `T` are compile
  errors (E0307, E0301, E0324, E0320, E0322); static tensor shape mismatches use E0325 and are described in `11-tensors.md`.
- Generic functions are monomorphized: each set of concrete type arguments
  gives one compiled copy. Type arguments come only from inference on the
  arguments; a type parameter that does not appear in a parameter type
  cannot be inferred (error E0323).
- An empty list literal `[]` needs a known element type from the expected
  type. All elements of a list must have the same type; the integer literal
  rule still applies (`[1, 2.5]` is `List<Float>`).
- `xs[i] = value` (v0.66) requires `xs` to be a `List<T>`, `i` to be an `Int`
  and `value` to be `T`; a mismatch is E0301 and indexing a non-list is
  E0323. The base list may be a `let` binding because element assignment
  changes the shared list, not the binding.
- A `match` scrutinee must have a known enum type at that point. A type
  variable not resolved yet (from a function with an inferred return type)
  is error E0322; annotate the binding or declare the return type.
- A `match` must list every variant exactly once. All arms must have the
  same type; the `match` result has that type.
- Built-in checks: `len` needs `String` or `List`; `str` and `to_string`
  need `Int`, `Float`, `Bool` or `String`; `int` needs `Float` or `String`;
  `float` needs `Int` or `String`; `push` needs a `List` and a value of its
  element type; `assert` needs `Bool`; `map`, `filter` and `fold` need a
  `List` first and a function of the right type (E0324, E0301).

## v0.11 type rules: methods and function values

- **Methods.** `fn (p: Point) len() -> Float` declares a method on `Point`.
  `p.len()` requires `p` to have the struct type and passes it as the first
  argument. Non-struct receiver or unknown method is E0320, wrong argument
  count E0303, wrong argument type E0301. Methods have no type parameters
  (E0323) and are not values.
- **Function values.** A value of type `fn(T, ...) -> R` can be called with
  arguments matching `T, ...` and gives `R`. Wrong argument count is E0303,
  wrong argument type E0301, calling a non-function value E0304. Printing a
  function value is E0301; `str` of one is E0324; comparing them is E0307.
- **Captures.** A nested function captures every outer local it reads;
  captures are transitive. Immutable reads are captured by value at closure
  creation. When a nested function assigns to an outer `var`, that binding is
  boxed into a shared heap cell and every closure capturing it shares the
  cell, so writes are visible to the outer function and to other closures.
  Assigning to a captured `let` or parameter is still E0318. Recursive nested
  functions may capture values and cells. Generic
  functions as values are E0326; built-ins and methods as values are
  E0304/E0320.

## v0.6 type rules: `if` expressions, interpolation, nested functions and modules

- **`if` expression.** The condition must be `Bool`. Both branches are checked
  and unified to the same type; the result has that type. With an expected
  type from the context (a `let` annotation or a return type), both branches
  are checked against it. A mismatch between the branches is E0301; a
  non-Bool condition is E0301; a missing `else` is E0202.
- **String interpolation.** Each `{expr}` hole is checked as a normal
  expression. Its type must be `Int`, `Float`, `Bool` or `String` (or an
  integer literal that becomes one of them); any other type, including a
  struct, enum, list or bare `Unit`, is E0324. A type parameter `T` cannot be
  interpolated (E0324). The result is always `String`.
- **Nested functions and closures (v0.11, shared mutable captures v0.28).** A
  nested `fn` has its own parameter and local scopes; reading an outer local
  or parameter captures it. Read-only captures are by value; assigning to a
  captured `var` shares it through a heap cell on both C and Wasm, while
  assigning to a captured `let` or parameter gives E0318.
  Its own signature is registered like a top-level function: parameters,
  result type, generic inference and definite return work the same way. A
  nested function may call itself, a sibling in the same block and any
  visible top-level function.
- **Modules.** Imported items are checked under internal unique names, so
  their functions, structs and enums follow the same rules as local ones.
  Types from a module are written `alias::Type`; they are nominal, not
  structural. Missing files, missing exports and import cycles are E0406.

## Planned type features

| Feature | Description | Phase |
| --- | --- | --- |
| Generic structs and enums | `struct Box<T> { value: T }` | 2 |
| Explicit type arguments | `first::<Int>(xs)`, `map::<Int>`; implemented in v0.28, including expected-type inference for generic function values | done |
| `Option<T>` | `Some(value)` or `None`; implemented as a built-in enum in v0.15 (chapter 16) | 2 |
| `Result<T, E>` | `Ok(value)` or `Err(error)`; implemented as a built-in enum with `?` in v0.15 (chapter 16) | 2 |
| Traits (interfaces) | `trait Show { fn show(self) -> String }`; checked at compile time, no runtime lookup unless asked | 2 |
| Anonymous function expressions | `fn (x: Int) -> Int { ... }` with captures; implemented in v0.19 | done |
| Type aliases | `type Meters = Float` | 2 |
| Tensors | `Tensor<Shape, DType>` with shape checks at compile time where possible, at run time otherwise | 5 |
| Effect and async types | `async fn f() -> Int` has type `fn() -> Task<Int>` | 2 |

## Type error reporting

A type error has a code (`E03xx`), a message, a location, and a hint when one
helps. Example:

```
error[E0301]: type mismatch
 --> examples/bad.vel:3:19
  |
3 |     let x: Float = n
  |                     ^ expected Float, found Int
  = help: use a Float literal, or convert with float(n)
```

The checker reports as many independent errors as it can in one run, so the
user can fix several at once. v0.6 adds E0318 (nested function capture) and
E0406 (module import error). v0.28 keeps E0326 for a generic function value
whose type arguments cannot be resolved and names the exact arguments to add,
with a fixed assignment example. It does not report errors that are caused by
an earlier error in the same expression.

## v0.21 pointer support

The `web` module adds `event_x() -> Int`, `event_y() -> Int` (rounded
`clientX`/`clientY` of the current event), `capture(node: Node) -> Unit`
(`setPointerCapture` with the current `pointerId`, ignored when unavailable)
and `element_at(x: Int, y: Int) -> Node` (`document.elementFromPoint` with a
body fallback). They are Wasm-only like the rest of `web`; see chapter 10.
`web::on` passes the event target (`ev.target`) as the handler node, falling
back to `currentTarget`.

## v0.20 app support

Multiple `_` placeholders in enum payload patterns are type-checked but bind
nothing. Copying a struct on Wasm clones `Map` and `Set` fields as references
to the same collection, matching C and `List<T>` fields. The `web` module adds
`event_key() -> String`, `event_shift/event_ctrl/event_alt() -> Bool`,
`prevent_default/focus(Node)/select(Node) -> Unit`, `copy_text(String) ->
Bool`, `download(String, String) -> Bool` and `paste_text(fn(String) -> Unit)
-> Unit`; see chapter 10.

## v0.19 collection equality and key types

`==` and `!=` on `List<T>`, `Map<K, V>`, `Set<T>` and tuples lower to deep
structural comparison on both back ends. Lists compare left to right. Maps
compare by key and value regardless of insertion order; sets compare ignoring
insertion order. `hash(value)` is deterministic and consistent with equality
for strings, numbers, booleans, lists, maps, sets, tuples and user struct keys,
so maps and sets can be compared and hashed; key types stay `String`, `Int`, `Float` or a user struct with `hash`/`eq`.

A struct can be a `Map` key or `Set` element when it declares both methods
`fn (k: K) hash() -> Int` and `fn (k: K) eq(other: K) -> Bool`. The checker
reports E0328 naming the missing method when either is absent.
