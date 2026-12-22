# 12. Methods, enums in fields and function values

Status: v0.11 implements this design (D-0034). It extends the syntax in
[02-syntax.md](02-syntax.md), the types in [03-types.md](03-types.md), the
memory rules in [04-memory.md](04-memory.md) and the module rules in
[06-modules.md](06-modules.md).

## Struct methods

A method is a top-level function whose first parameter is written between
`fn` and the method name:

```vel
struct Point {
    x: Float,
    y: Float,
}

fn (p: Point) len() -> Float {
    return p.x * p.x + p.y * p.y
}

fn main() {
    let p = Point { x: 3.0, y: 4.0 }
    print(p.len())
}
```

Rules:

- The receiver is one parameter: `fn (name: StructName) method(...) -> T`.
  `StructName` must be a struct declared in the current module or imported
  from another module. Enums, primitives, `List` and type parameters cannot
  be receivers (E0320).
- Methods are called with `value.method(args)`. `value` can be any expression
  of the struct type: a variable, a field, a list element (`xs[i].len()`),
  the result of a `match` or `if` expression, a call result, or a parenthesised
  expression.
- The receiver is passed by value as the first argument. The method sees it
  under the receiver name and can read its fields and call other methods.
  A method cannot assign to the receiver or its fields (parameters are
  immutable, as before).
- Methods are ordinary functions in the module. They can use top-level and
  generic functions, nested functions and module imports. A method name is
  separate from field names and from top-level function names.
- Two methods with the same name on the same struct are E0311. Methods cannot
  declare type parameters (E0323). Since v0.19 methods are first-class values:
  `p.len` without `()` produces a bound function value that calls `len(p)`
  with the receiver copied when the method is used as a value.
- Calling a method on a non-struct value is E0320 with the found type.
  A struct without that method is E0320 and lists the available methods.
  Wrong argument count is E0303; wrong argument type is E0301. Calling a
  method with `Type::method(p)` is not supported; use `p.method()`.
- Methods in imported modules are exported like other top-level functions.
  The receiver type can be an imported struct, and callers in other modules
  can call methods on values of that struct.

## Enum fields and enums in lists

An enum is a normal value type. It can be used:

- as a field type of a struct: `struct Task { status: Status }`;
- as the element type of a list: `List<Status>`, `List<Task>`;
- inside enum payloads and nested lists.

`match task.status { ... }` and `match tasks[i].status { ... }` work on a field
or element. Matching reads a copy of the enum payload, so payload values are
kept alive by the same reference-counting rules as any other value. Both
back ends support enum fields and enum lists; the C back end declares enum
types before struct types and returns enum values by value.

## Function types and function values

The function type is written:

```
fn(Int, String) -> Bool
fn() -> Unit
```

`fn(...) -> T` is a value type: it can annotate a `let`/`var`, a parameter, a
return type, a struct field, an enum payload, a list element and a type
argument of a generic function. Parameter and return types are ordinary types
and can contain other function types or `List<...>`.

A function value comes from:

- the name of a top-level function: `let f: fn(Int) -> Int = double`;
- the name of a nested function, which creates a closure (next section).

Calling a function value uses the same syntax as a named call: `f(3)`. The
checker infers the call from the value's type. Wrong argument count gives
E0303, wrong argument type gives E0301, and calling a value of a non-function
type gives E0304. A function value also passes as an argument, returns from a
function and sits in a list or struct field. `print` rejects a function
value with E0301, `str` of a function value is E0324, and comparing function
values is E0307.

Generic functions are first-class values since v0.28. Give explicit type
arguments with `::<...>` (`let f = map::<Int>` or `sort_map::<Int, String>`),
or let the expected function type at the assignment or call site infer them
(`let f: fn(Int) -> Int = identity`, `apply(identity, 3)`). A generic function
used as a value maps to a monomorphized closure for the concrete type
arguments; unknown type parameters, unsupported type arguments or ambiguous
uses keep E0326. The E0326 message names the exact type arguments to add and
shows a fixed example (use `identity::<Int>`, or let `f: fn(...) -> ... = identity`). Built-in functions and methods cannot be used as values
(E0304/E0320). Recursive use of a nested function through its own name works
both with and without captures; a recursive capturing closure uses the same
captured environment for its recursive calls.

## Captures (closures)

Nested functions are closures when they use a local variable or parameter of
an enclosing function:

```vel
fn make_adder(n: Int) -> fn(Int) -> Int {
    fn add(x: Int) -> Int {
        return x + n
    }
    return add
}

fn main() {
    let add5 = make_adder(5)
    print(add5(3))
}
```

Capture rules (D-0034, shared mutable captures added in v0.28):

- A nested function captures every outer local variable or parameter it reads.
- **Immutable and read-only captures** keep v0.11 behaviour: the value is
  copied into the closure when the function name is used as a value (or when
  a direct call creates the closure), and later changes to an outer variable
  that is never mutated by a closure do not change the captured copy.
- **Shared mutable captures:** when a nested function assigns to an outer
  `var`, that `var` is boxed into a one-slot heap cell. The outer function and
  every closure that captures the binding share the cell (closures that only
  read it also see writes through the same cell). Writes inside a closure are
  therefore visible to the outer function and to other closures over the same
  variable, on both C and Wasm.
- Assigning to a captured `let` or parameter is still E0318. Assigning to a
  captured `var` is allowed; the outer function can still change its own
  variable and sees closure writes.
- Captures are transitive: if a nested function uses another nested function
  that captures a value, the outer nested function captures that value too.
- A nested function with no captures still works as before, including self
  and sibling calls and recursion. A nested function that captures a value can
  also call itself recursively; its recursive calls use the same closure
  environment.
- Function values are immutable references to a closure object. Copying a
  function value adds a reference to the same closure; it does not copy the
  closure. Each closure keeps one owned copy of each captured value.
- A nested function that captures a value can be passed as a function value,
  including to `web::on` since v0.12 (see
  [13-apps-and-stdlib.md](13-apps-and-stdlib.md)); in v0.11 `web::on` still
  took only top-level function names.

## Built-ins that take a function

Three built-ins work on `List<T>` without an import:

| Call | Type | Result |
| --- | --- | --- |
| `map(xs, f)` | `f: fn(T) -> U` | `List<U>` with `f(x)` for each element, in order |
| `filter(xs, pred)` | `pred: fn(T) -> Bool` | `List<T>` with the elements where `pred(x)` is true |
| `fold(xs, init, f)` | `f: fn(U, T) -> U` | the accumulator after `f(acc, x)` for each element |

Rules:

- The list argument is evaluated once, then the function argument once (and
  for `fold`, `init` before `f`: `list`, `init`, `f`). The function is not
  evaluated again per element.
- `map` and `filter` return a new list. The input list is not changed. `fold`
  returns the final accumulator.
- A wrong first argument (not a list) is E0324. A function argument of the
  wrong type is E0301 with the expected function type. Wrong argument count
  is E0303.
- `map`, `filter` and `fold` are built-in names like `len` and `push`: they
  cannot be redefined (E0316) and need no import. Empty lists return an empty
  list (`[]` with the inferred element type for `map`; the list type for
  `filter`) or the initial accumulator (`fold`).

## Memory handling

Wasm back end (reference counting):

- A closure is a heap block with a 16-byte header. Its payload holds a call
  table index, a per-target environment-drop table index and one 8-byte slot
  per captured value.
- Captured `String` and `List` values are retained when copied into the
  closure; captured structs and enums are cloned; primitives are copied.
  Reading a captured value in the closure body clones it like any other local
  read, so the closure keeps its own copy.
- Copying a function value retains the closure. Dropping a function value
  releases the closure; when the count reaches zero, the closure's
  environment-drop function releases each captured heap value, then the block
  is freed. Function-value fields in structs and lists are retained and
  dropped through the same generated drop helpers as other heap types.
- `map`, `filter` and `fold` keep the list and closure in temporaries and
  release them at the end of the expression. Elements pushed into the result
  list move into the list; `filter` drops rejected elements.
- Mutable captures are ordinary reference-counted one-slot list cells (created
  with `list` and updated with `list_set`). They follow the same retain,
  release and drop rules as other `List<T>` values, so a loop that creates and
  drops mutable closures stays flat and closure/cell cycles are collected by
  the cycle collector on both back ends (C since v0.17, Wasm since v0.24).

C back end:

- A closure is a reference-counted `Vel_Closure` (function pointer,
  environment ops and an environment copy). The environment is a generated
  struct per target function; captured values are owned by the environment
  (strings and lists retain their handle, structs and enums clone by value).
- Since v0.17 the C back end frees closures and their captured environments
  when their last reference drops, and its cycle collector frees cycles
  through closures (chapter 18, D-0040).
- `map`, `filter` and `fold` allocate a result list and copy elements with the
  same value semantics as `push`.

## Errors and limits

- E0318: assigning to a captured `let` or parameter inside a nested function
  (a captured `var` is shared by cell and can be assigned).
- E0320: method receiver not a struct, unknown method, method on a non-struct,
  method used as a field without a call, duplicate method.
- E0323: method declares type parameters; function type has wrong arity.
- E0326: generic function used as a value when its type arguments cannot be
  resolved, or a function value used where the runtime representation cannot
  carry it. The v0.28 message names the exact type arguments to add and gives
  a fixed assignment example.
- Anonymous `fn(...) -> T { ... }` expressions, method references, built-in
  function values and arbitrary callee expressions are supported since v0.19.
- Generic function values with explicit `::<...>` arguments or expected-type
  inference and shared mutable closure captures are supported since v0.28 on
  both C and Wasm. Stateful `web::on` closure handlers may still use shared
  list cells (v0.12) as well as mutable captures (v0.28).

## First-class functions (v0.19)

Anonymous functions use the form `fn (x: Int) -> Int { ... }`. The body's last
expression is the result, so `fn (x: Int) -> Int { x * 2 }` needs no `return`.
They capture outer locals by value when read-only, and share a heap cell with
the outer scope when they mutate an outer `var` (v0.28), like nested named
functions. Function values
can be stored in `let`/`var` bindings, struct fields, lists and maps, passed to
functions and returned. Methods used without `()` become bound method values;
built-ins such as `hash`, `len` and `str` become function values when used
where a function type is expected; and any expression that evaluates to a
function can be called directly (`fs[0](7)`, `box.f(4)`, `list.map(fn (x: Int)
-> Int { x + 1 })`). `map`, `filter` and `fold` accept these values on both
back ends. Calling a non-function is E0304 with the value's type in the help
line.
