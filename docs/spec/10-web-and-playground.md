# 10. Web DOM API, tasks app and browser playground

Status: implemented in v0.7.0 (Wasm back end only). The C back end does not
support the web DOM API yet; a program that uses `web` gives E0401 when built
for native.

## The `web` module (implemented, v0.7)

`web` is a built-in module for WebAssembly programs. `import web` or
`import web as alias` makes the DOM functions available as `web::name(...)`
or `alias::name(...)`. It needs no `.vel` file. The WebAssembly back end links
each used function to a host import in module `env`. The host is the small
JavaScript glue in `demos/velith.js` (copied to `docs/velith.js`); it uses the
real DOM and has no framework.

| Function | Signature | Job |
| --- | --- | --- |
| `by_id` | `by_id(text: String) -> Node` | Find an element by its `id`. Returns handle `0` when no element has that id. |
| `create` | `create(tag: String) -> Node` | Create a new element with the given tag name. |
| `append` | `append(parent: Node, child: Node) -> Unit` | Append `child` to `parent`. |
| `set_text` | `set_text(node: Node, text: String) -> Unit` | Set the element text. |
| `set_attr` | `set_attr(node: Node, name: String, value: String) -> Unit` | Set one HTML attribute. |
| `get_attr` | `get_attr(node: Node, name: String) -> String` | Read one HTML attribute. A missing attribute gives `""`. |
| `get_value` | `get_value(node: Node) -> String` | Read the value of an input, text area or select. |
| `set_value` | `set_value(node: Node, text: String) -> Unit` | Set the value of an input, text area or select. |
| `on` | `on(node: Node, event: String, handler_name: String) -> Unit` | Add a DOM event listener. The listener calls the exported top-level Velith function named `handler_name`. |
| `clear_children` | `clear_children(node: Node) -> Unit` | Remove all child nodes. |
| `log` | `log(text: String) -> Unit` | Write one line to the host log (`console.log` in the browser, or the `onLog` callback). |

Rules:

- `Node` is an opaque built-in type available in a file that imports `web`
  (a file without that import may still declare its own struct named `Node`).
  A `Node` value is a handle, not an element address. In Wasm it is an `i64`; in the host it maps to a DOM
  element through a handle table. Handle `0` means "no element"; calls on `0`
  do nothing and return `""` or `0`.
- `Node` values can be stored in `let`/`var`, passed to functions, put in
  structs or lists, and compared? No: v0.7 has no operators for `Node`.
  Use only the `web` functions.
- Strings cross the boundary as normal Velith `String` pointers. The host
  reads them at call time. Returned strings (`get_attr`, `get_value`) are
  fresh Wasm strings allocated with `__vel_alloc`.
- Event handler functions take no arguments or one `Node` argument. The host
  passes the event's current target (the element that has the listener) as
  the `Node` argument, and calls no-argument handlers with no arguments. A
  handler name must name an exported top-level function of the root file.
  Nested functions, generic instances and imported module functions are not
  exported and cannot be handlers.
- `web::log` is separate from `print`. `print` writes to the console line
  callback used by demos; `web::log` writes to the host log callback.
- Wasm imports used by `web` live in module `env` with names
  `web_by_id`, `web_create`, `web_append`, `web_set_text`, `web_set_attr`,
  `web_get_attr`, `web_get_value`, `web_set_value`, `web_on`,
  `web_clear_children` and `web_log`. They are emitted only when the program
  uses them.
- The `web` module is a WebAssembly target feature. The C/native back end
  rejects a program that uses `web` with E0401 and a hint to build for Wasm.

## DOM app on the site (v0.7)

`demos/tasks.vel` is a small task list app compiled to `docs/demos/tasks.wasm`.
`docs/app.html` is its page in the same design system. The page loads the
Wasm module with `docs/velith.js` and calls `main`. The Velith program binds
the buttons with `web::on`, reads the `#task-input` value, appends task rows
with `web::create`/`web::append`, toggles status with `web::set_attr` and
`web::set_text`, and clears the list with `web::clear_children`. The app uses
structs (`Task`), an enum and `match` (`Status`), a list seed, `if`
expressions and interpolation.

## Browser playground (v0.7)

`docs/playground.html` is a page in the same design system, linked from the
top bar. It has a source editor, a Run button, four ready examples, a plain
result area and an error area.

- **Local compile.** The compiler is written in TypeScript. A build script
  (`scripts/build_playground.mjs`, esbuild) bundles the parser, module
  loader, type checker, IR builder and Wasm code generator into one small
  cached file, `docs/playground-compiler.js`, exposed as
  `VelithPlayground.compile(source)`. No source leaves the browser.
- **Single-file scope.** The playground compiles one file. `import web` (and
  `import web as alias`) works because it is a built-in module. Other imports
  need files next to the source, so they give E0406 in the playground.
- **Errors.** A compile error shows its code, message, line and column and
  hint in plain words. A runtime trap shows a plain runtime error message.
- **Run.** The playground instantiates the compiled Wasm bytes with
  `Velith.instantiate` and the same DOM glue as the site. `print` lines go to
  the result area. DOM changes from `import web` examples act on the page.

## Design limits (v0.7)

- The DOM API is intentionally small: elements, text, attributes, values,
  events, clearing and logging. It has no CSS style setter, no query
  selector, no form submit helper and no fetch API yet.
- There is no async event handler and no event object beyond the current
  target node. Handlers cannot capture variables (nested functions still do
  not capture, D-0026).
- Playground compilation runs on the page main thread; very large programs
  can pause the page while they compile.
