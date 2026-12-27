# 16. Error handling: Result, Option, `?` and panic (v0.15, methods v0.28)

Status: **implemented in v0.15** (D-0038), **ergonomic methods added in
v0.28** (D-0052). Works on both the C and Wasm back ends. This chapter is the
reference for the error types, the `?` operator, `unwrap`/`expect`/`panic`,
the Option/Result ergonomics methods, and the fallible standard library calls.

## Result and Option

`Result<T, E>` and `Option<T>` are built-in generic enums. They can be used
anywhere an enum is usable: return types, parameters, struct fields, list
elements, local annotations and `match` scrutinees.

| Type | Variants | Short form | Qualified form |
| --- | --- | --- | --- |
| `Result<T, E>` | `Ok(value: T)`, `Err(error: E)` | `Ok(3)`, `Err("bad")` | `Result::Ok(3)`, `Result::Err("bad")` |
| `Option<T>` | `Some(value: T)`, `None` | `Some(3)`, `None` | `Option::Some(3)`, `Option::None` |

- Construction infers the payload type from context, and a declared type
  (`let r: Result<Int, String> = ...`) fixes both type arguments.
- Patterns in `match` accept the short and qualified forms, wildcards and
  nested patterns. `match` must still cover both variants with unguarded
  arms (E0322 otherwise); guarded arms do not count toward coverage. A
  runtime match with no matching arm stops with `panic: no match arm
  matched` on C and Wasm.
- Both types are monomorphized per concrete argument list: `Result<Int,
  String>` becomes `Result__Int__String`, `Option<Int>` becomes `Option__Int`.
  Struct fields, list elements and function signatures all use the same
  specialized type. Generic user enums are not added in v0.15.
- `Result` and `Option` values have reference-counted payloads like other
  enums on Wasm; payloads are dropped when the value is dropped.

## The `?` operator

`expr?` is postfix and has the highest precedence. Its operand must be a
`Result<T, E>` or an `Option<T>` (otherwise E0327 with a suggestion).

- On `Result<T, E>`: in a function whose declared return type is
  `Result<U, E>`, `?` evaluates to `T` on `Ok` and returns `Err(e)` early on
  `Err`. The success payload type may differ (`T` need not equal `U`); the
  error type must match, otherwise E0301 with a help line naming both error
  types.
- On `Option<T>`: in a function whose declared return type is
  `Option<U>`, `?` evaluates to `T` on `Some` and returns `None` early on
  `None`.
- If the enclosing function returns another type (including `Unit`, an
  undeclared/inferred return type, or the opposite enum), the error is E0327:
  `` `?` on `Result<Int, String>` cannot return from function `f`, which
  returns `Unit` ``. The help line suggests changing the return type to
  `Result<..., E>` / `Option<...>` or handling the value with `match` or
  `.unwrap()`. Inside `main`, which cannot return `Result`/`Option`, the help
  suggests handling the value or moving the code into a function that returns
  the matching type.
- Codegen returns the error/None value early through the enclosing function's
  return type, so a `Result<Int, String>` error can leave a function that
  returns `Result<String, String>`.

## Option and Result ergonomics (v0.28)

Both `Result` and `Option` provide the methods people reach for. They work on
the C and Wasm back ends and lower to ordinary `match`/call code with no new
runtime.

| Method | On | Signature | Result |
| --- | --- | --- | --- |
| `is_some()` | `Option<T>` | `() -> Bool` | `true` for `Some`, `false` for `None` |
| `is_none()` | `Option<T>` | `() -> Bool` | `true` for `None`, `false` for `Some` |
| `is_ok()` | `Result<T, E>` | `() -> Bool` | `true` for `Ok`, `false` for `Err` |
| `is_err()` | `Result<T, E>` | `() -> Bool` | `true` for `Err`, `false` for `Ok` |
| `unwrap_or(default)` | `Option<T>`, `Result<T, E>` | `(T) -> T` | the payload, or `default` on `None`/`Err` |
| `map(f)` | `Option<T>`, `Result<T, E>` | `(fn(T) -> U)` | `Some(f(v))` / `Ok(f(v))`; `None` / `Err(e)` passes through |
| `map_err(f)` | `Result<T, E>` | `(fn(E) -> F)` | `Err(f(e))`; `Ok(v)` stays `Ok(v)` |
| `and_then(f)` | `Option<T>`, `Result<T, E>` | `(fn(T) -> Option<U>)` / `(fn(T) -> Result<U, E>)` | `None` / `Err(e)` passes through; otherwise the result of `f(v)` |
| `ok_or(err)` | `Option<T>` | `(E) -> Result<T, E>` | `Ok(v)` for `Some(v)`, `Err(err)` for `None` |

- The default argument of `unwrap_or` has the payload type `T`; `map`,
  `map_err` and `and_then` take function values (closures capture as usual,
  including shared mutable captures in v0.28).
- Failure variants pass through unchanged: `map`/`and_then` on `None` stay
  `None`, and on `Err(e)` stay `Err(e)` without calling `f`.
- `?` composes with these methods where the enclosing function returns the
  matching type. For example:
  `let value = lookup(xs, i).ok_or("missing")?` turns a `None` into an early
  `Err("missing")`, and `parse_int(text).map_err(fn (e: String) -> String {
  "bad number: " + e })?` converts the error before propagating it.
- Using an Option-only method on a `Result`, a Result-only method on an
  `Option`, or the wrong argument/closure type gives a clear diagnostic that
  names the available methods (E0320/E0301).
- `unwrap_or` on `None`/`Err` returns the default value and does not panic;
  it does not evaluate any closure.

## unwrap, expect and panic

Both `Result` and `Option` have the panicking methods too:

| Call | Returns | Failure |
| --- | --- | --- |
| `value.unwrap()` | `T` for `Ok`/`Some` | Stops with a panic message. |
| `value.expect(message)` | `T` for `Ok`/`Some` | Stops with `message` plus details. |

Failure messages include the file and line of the method call:

- Option `unwrap`: `called unwrap on Option::None at file.vel:LINE`
- Option `expect("msg")`: `msg at file.vel:LINE`
- Result `unwrap`: `called unwrap on Result::Err: <payload> at file.vel:LINE`
  when the error type is `String`, otherwise `called unwrap on Result::Err at
  file.vel:LINE`
- Result `expect("msg")`: `msg: <payload> at file.vel:LINE` when the error
  type is `String`, otherwise `msg at file.vel:LINE`

`panic(message: String)` is a built-in with type `String -> Never` in effect:
it fits any expected type and stops the program immediately. The argument
must be a `String` (E0301 otherwise) and exactly one argument is required
(E0303 otherwise).

- **Native (C):** the runtime helper `vel_panic` prints `panic: <message>` to
  standard error and exits with code 1.
- **Wasm:** codegen imports `env.panic(i32) -> ()` and emits `unreachable`
  after the call. The loader (`demos/velith.js` / `docs/velith.js`) reads the
  message, logs `panic: <message>` with `console.error`, and throws
  `new Error("panic: <message>")`. A page that catches it shows its error
  state (the playground and site panels catch run errors and display the
  message with an error style); the driver's own Wasm runner throws a
  `WebAssembly.RuntimeError` with the same message. It is not a silent trap.
- `unwrap` and `expect` are lowered in the IR builder to an ordinary `match`
  with a `panic` arm, so both back ends share one implementation.

## Runtime arithmetic and recursion errors (v0.84)

Checked `Int` arithmetic and the recursion guard stop the program with a
named error that carries a code, a message, a file and a line, in the same
shape on native C and Wasm:

| Code | Message shape | Trigger |
| --- | --- | --- |
| `E0330` | `error[E0330]: integer overflow: Int <addition|subtraction|multiplication|negation|division> result does not fit in the signed 64-bit range at FILE:LINE` | `+`, `-`, `*`, `/`, unary `-` out of signed 64-bit range, including `MIN / -1` and unary `-MIN` |
| `E0331` | `error[E0331]: integer division by zero at FILE:LINE` or `error[E0331]: integer remainder by zero at FILE:LINE` | `Int` `/` or `%` with zero divisor |
| `E0332` | `error[E0332]: recursion limit exceeded: maximum call depth is 4096 frames at FILE:LINE` | a 4097th active user call (including `main`); `FILE:LINE` is the callee declaration line |

On C the helper prints to standard error and exits 1. Since v0.85 the Wasm CLI
prints the same first line with no `internal error: ` prefix and also exits 1;
`compiler/tests/v085.test.ts` compares the first line of both CLIs. On Wasm the generated
code calls imported `env.arith_fail(kind, line, file)` or
`env.recursion_fail(line, file)` and traps; the Node driver and browser
loader turn that into a thrown error with the same message text. There is no
wrapping arithmetic and no fast-wrap mode (chapter 46). `Float` division by
zero remains IEEE 754 infinity/NaN.

## Module visibility errors (v0.85)

A module that declares at least one `pub` item uses explicit exports. Using a
private item from another module fails before either back end runs, so C and
Wasm report the same diagnostic:

| Code | Message shape | Trigger |
| --- | --- | --- |
| `E0333` | `error[E0333]: function \`m::f\` is private in module \`m\`` | private function called or used as a value from another module |
| `E0334` | `error[E0334]: struct \`m::S\` is private in module \`m\`` | private struct used in a literal or type annotation from another module |
| `E0335` | `error[E0335]: enum \`m::E\` is private in module \`m\`` | private enum used in a value, pattern or type annotation from another module |
| `E0336` (v0.86) | `error[E0336]: field \`m::S.x\` is private in module \`m\`` | private struct field read, written or given in a literal from another module |
| `E0337` (v0.86) | `error[E0337]: method \`m::S.f\` is private in module \`m\`` | private method called or used as a value from another module |
| `E0338` (v0.87) | `error[E0338]: match guard must be \`Bool\`, found \`Int\`` with `= help: write a Bool condition after \`if\`, for example \`if n > 0\`` | match arm guard expression is not `Bool`; C and Wasm report the same message and help line |
| `E0339` (v0.88) | `error[E0339]: let binding \`x\` shadows an immutable binding \`x\` in the same scope` with `= help: use a new name, for example \`x2\`, or declare \`var x\` and assign to it` | same-scope `let`/`var` redeclaration of an immutable binding; C and Wasm report the same message and help line |
| `E0340` (v0.89) | `error[E0340]: binding \`x\` is already declared as a mutable binding in the same scope` with `= help: assign to \`x\` instead of declaring it again` | same-scope `let`/`var` redeclaration of a mutable binding; C and Wasm report the same message, help line and name span |

`pub(pkg) fn` and `pub(pkg)` on a field are `E0202` (`pub(pkg)` visibility is not supported yet);
`pub` inside a block, on a proof or on an enum variant is `E0203`. The rules are in chapter 06.

## Fallible standard library calls

The old "stop the program" versions are replaced by `Result` returns. The
old behavior remains only under clearly named forms.

| Call | v0.15 signature | Notes |
| --- | --- | --- |
| `parse_int(s)` | `Result<Int, String>` | `Ok` holds the parsed integer. Native error text is `invalid integer: <s>`; Wasm error text is `invalid integer`. |
| `parse_float(s)` | `Result<Float, String>` | Native error text is `invalid float: <s>`; Wasm error text is `invalid float`. |
| `parse_int_or(s, default)` | `Int` | Returns `default` when `s` is not an integer. |
| `parse_float_or(s, default)` | `Float` | Returns `default` when `s` is not a float. |
| `io::read_file(path)` | `Result<String, String>` | Native only. `Err` text is `io::read_file: <reason>` (missing/unreadable file no longer stops the program). |
| `io::write_file(path, text)` | `Result<Bool, String>` | Native only. `Ok(true)` on success; `Err` text is `io::write_file: <reason>`. `Bool` is used because `Unit` cannot be an enum payload. |
| `json::parse_text(text)` | `Result<Json, String>` | Both back ends (v0.23). `Err` holds `<reason> at byte N`; callers no longer stop on invalid JSON. Works on Wasm and in the browser demo. |
| `json::parse(text)` | `Result<Json, String>` | Compatibility alias for `parse_text`; always took JSON text. |
| `json_file::parse_file(path)` | `Result<Json, String>` | Native only (v0.23). Reads the file with `io::read_file` and parses with `json::parse_text`; read and parse errors propagate. Wasm gives E0401. |
| `web::fetch(url, on_done, on_error [, timeout_ms])` | `Unit` | `on_done(body: String) -> Unit` for 2xx bodies; `on_error(message: String) -> Unit` for network errors, timeouts and non-2xx HTTP responses. |

Wasm host support: `parse_i64_ok` and `parse_f64_ok` imports report whether
the existing `parse_i64`/`parse_f64` imports accept the text. The loader
implements both and `panic`. `append_file`, `file_exists`, `remove_file`,
`make_dir`, `list_dir`, `args`, `env`, `read_line`, `print` and `eprintln`
keep their existing signatures.

## fetch error path (v0.15 change from v0.14)

`web::fetch` changes the `on_done` callback from `fn(Int, String) -> Unit`
to `fn(String) -> Unit` and moves non-2xx HTTP responses to `on_error`:

- 2xx response: `on_done(body)` receives the response text.
- Non-2xx response: `on_error("HTTP <status>: <body>")` (or `"HTTP <status>"`
  when the body is empty).
- Network failure: `on_error("fetch failed: <reason>")`.
- Timeout: `on_error("request timed out after <N> ms")`.

The loader calls `__vel_call_closure1s` for both callbacks; the generated
`__vel_call_closure2is` export is still emitted for compatibility but the
loader no longer uses it for fetch. `std/io` error paths and todo/budget/
weather code are updated in the same release.

## Real code updated in v0.15

- `examples/todo/src/main.vel`: `load_items` and `save_items` return
  `Result`; `?` propagates read, write and JSON parse failures. The CLI
  prints `todo: cannot load ...` / `todo: cannot save ...` and exits 1 for
  invalid JSON, unreadable files and failed writes. `parse_id` uses
  `parse_int_or`.
- `demos/budget.vel`: `parse_float` handles bad amounts; `load_expenses`
  returns `Result<Bool, String>` and uses `json::parse(text)?`; invalid stored
  JSON shows `Saved data could not be read: ...`; `save_expenses` wraps
  `web::storage_set` errors so blocked or full storage shows `Not saved: ...`
  while the app keeps working in memory.
- `demos/weather.vel`: `on_done(body)` parses JSON as a `Result` and reports
  parse errors; `on_error` shows network, timeout and HTTP errors.
- `examples/playground/errors.vel` and the `errors` preset show `Result`,
  `?`, `parse_int_or`, `match` and `expect` end to end in the playground.
- `docs/errors.html` teaches the feature in five small examples with real
  outputs from the Wasm build.

## Tests and limits

- `compiler/tests/v028.test.ts` covers all v0.28 Option/Result methods on C
  and Wasm, `?` with `ok_or`/`map_err`/`map`/`and_then`, and clear diagnostics
  naming the available methods.
- `compiler/tests/v015.test.ts` covers construction in fields/lists/match,
  `?` propagation for Result and Option, diagnostics (E0327/E0301/E0320/
  E0303), unwrap/expect/panic failures on native and Wasm (including console
  and page error state), parse Result and `_or` forms, io failure paths, todo
  invalid JSON/missing id/save failure, formatter/linter and updated demos.
- Formatter prints `expr?` without extra parentheses (parenthesizes under
  tighter contexts as needed) and canonicalizes short constructors/patterns
  to qualified forms. The linter handles `try` expressions and the new
  built-ins without false unused warnings.
- Limits: `?` cannot be used inside a function whose return type is `Unit`
  (including callbacks such as `web::on` handlers and fetch callbacks); use
  `match` or a helper function that returns `Result`/`Option`. `main` must
  return `Unit` or `Int`. `Result`/`Option` values cannot be compared with
  `==` yet. Payload types must be storable enum fields (all value types and
  heap values supported by enums; `Unit` is not a payload type).
