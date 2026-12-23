# 10. Web DOM API, tasks app and browser playground

Status: implemented in v0.7.0 (Wasm back end only); stateful `web::on`
closure handlers and the budget app were added in v0.12 (spec 13). v0.29
adds `docs/made.html`, a whole page whose interface is created by Velith
through the `web` module, and `docs/built.html`, the generated gallery of
real Velith apps. v0.14
adds browser storage, `web::fetch` with callbacks and timeout, and timers
with cancel to the same module; see
[15-browser-storage-fetch-timers.md](15-browser-storage-fetch-timers.md). The C back
end does not support the web DOM API yet; a program that uses `web` gives
E0401 when built for native.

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
| `on` | `on(node: Node, event: String, handler: String) -> Unit` or function value `fn() -> Unit` / `fn(Node) -> Unit` (v0.12) | Add a DOM event listener. A String names an exported top-level Velith function; a function value may be a capturing closure (see [13-apps-and-stdlib.md](13-apps-and-stdlib.md)). |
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
  passes the event target (`ev.target` when present, else the bound element)
  as the `Node` argument (v0.12), and calls no-argument handlers with no
  arguments. A String handler name must name an exported top-level function
  of the root file. A function value handler may be a nested capturing
  closure created with `web::on`; the module exports `__vel_drop_closure`,
  `__vel_call_closure0` and `__vel_call_closure1`, and the loader drops the
  old closure when a node and event get a new handler.
- `web::log` is separate from `print`. `print` writes to the console line
  callback used by demos; `web::log` writes to the host log callback.
- Wasm imports used by `web` live in module `env` with names
  `web_by_id`, `web_create`, `web_append`, `web_set_text`, `web_set_attr`,
  `web_get_attr`, `web_get_value`, `web_set_value`, `web_on`,
  `web_clear_children` and `web_log`. They are emitted only when the program
  uses them.
- The `web` module is a WebAssembly target feature. The C/native back end
  rejects a program that uses `web` with E0401 and a hint to build for Wasm.

## App event, clipboard and download APIs (v0.20)

The `web` module adds a small set of host APIs so grid and editor apps work
without JavaScript handlers of their own:

| Function | Signature | Job |
| --- | --- | --- |
| `event_key` | `event_key() -> String` | Key name of the event currently being handled (`"ArrowDown"`, `"Enter"`, `"Tab"`, `"c"`, ...). |
| `event_shift` / `event_ctrl` / `event_alt` | `...() -> Bool` | Modifier keys; `event_ctrl` is true for Ctrl or Cmd. |
| `prevent_default` | `prevent_default() -> Unit` | Call `preventDefault` on the current event. |
| `focus` / `select` | `focus(node: Node) -> Unit`, `select(node: Node) -> Unit` | Focus or select an input node. |
| `copy_text` | `copy_text(text: String) -> Bool` | Write text to the clipboard (async host call); returns false when blocked or unavailable. |
| `download` | `download(name: String, text: String) -> Bool` | Trigger a browser download of a text file. |
| `paste_text` | `paste_text(callback: fn(String) -> Unit) -> Unit` | Read the clipboard asynchronously, call `callback` with the text (empty on failure/denial), then drop the closure. |

Imports are `env.web_event_key`, `web_event_shift`, `web_event_ctrl`,
`web_event_alt`, `web_prevent_default`, `web_focus`, `web_select`,
`web_copy_text`, `web_download` and `web_paste_text`, emitted only when used.
The loader keeps the latest event object per listener. A module that uses
`paste_text` exports `__vel_call_closure1s` even without `fetch`; `fetch`
still adds `__vel_call_closure2is`. `docs/sheets.html` and
`demos/sheets.vel` use these APIs for the Velith Sheets grid. The playground
preset **Sheets formula engine** bundles `demos/sheets_engine.vel` beside
`examples/playground/sheets.vel` as a two-file project; v0.32 adds the
`numbers` preset and the preset count is now twelve.

## Pointer APIs and the event target (v0.21)

Drag handles and column/row resizing in Sheets need pointer coordinates and
pointer capture:

| Function | Signature | Job |
| --- | --- | --- |
| `event_x` | `event_x() -> Int` | Rounded `clientX` of the current event (0 when absent). |
| `event_y` | `event_y() -> Int` | Rounded `clientY` of the current event (0 when absent). |
| `capture` | `capture(node: Node) -> Unit` | Call `setPointerCapture(pointerId)` on the node; failures are ignored. |
| `element_at` | `element_at(x: Int, y: Int) -> Node` | `document.elementFromPoint(x, y)`, falling back to `document.body` or handle 0. |

Imports are `env.web_event_x`, `web_event_y`, `web_capture` and
`web_element_at`, emitted only when used. `web::on` passes `ev.target` as the
handler node when present (falling back to `currentTarget`), so a listener on
a grid can dispatch clicks on header grips, the fill handle and cells.
`docs/learn.html` and `docs/benchmarks.html` are static pages in the same
design system; the Learn page embeds `playground-compiler.js` and the Wasm
loader like the playground, and the playground accepts
`?source=<base64url>&run=1` for the Open in playground links.

## DOM app on the site (v0.7)

`demos/tasks.vel` is a small task list app compiled to `docs/demos/tasks.wasm`.
`docs/app.html` is its page in the same design system. `demos/budget.vel`
(v0.12) is the second app, a budget tracker compiled to
`docs/demos/budget.wasm` with page `docs/budget.html`: capturing handlers
share `List<Expense>` and filter cells, and the rail filters by category.
`demos/money.vel` (v0.32) is the money app: a loan and savings calculator
compiled to `docs/demos/money.wasm` with page `docs/money.html`. It computes
the monthly payment and total interest with `std/math`, formats money with
decimal-safe `std/format`, builds a savings table month by month, shows a
UTC clock line from `std/time`, supports Enter and click, and saves its seven
inputs in browser storage. The page loads the
Wasm module with `docs/velith.js` and calls `main`. The Velith program binds
the buttons with `web::on`, reads the `#task-input` value, appends task rows
with `web::create`/`web::append`, toggles status with `web::set_attr` and
`web::set_text`, and clears the list with `web::clear_children`. The app uses
structs (`Task`), an enum and `match` (`Status`), a list seed, `if`
expressions and interpolation.

## Browser playground (v0.10)

`docs/playground.html` is a small multi-file IDE in the same design system,
linked from the top bar. It keeps the two-column tool page, tokens, theme
switch, focus rings, 44 px touch targets and custom scrollbars; there is no
separate landing page.

- **Local compile.** The compiler is written in TypeScript. A build script
  (`scripts/build_playground.mjs`, esbuild) bundles the parser, module
  loader, type checker, IR builder and Wasm code generator into one cached
  file, `docs/playground-compiler.js`, exposed as `VelithPlayground`. It
  exports `compileProject(files, entry)` and `PRESETS`, and keeps
  `compile(source)` for single-file callers. No source leaves the browser.
- **Project files.** The page has a file tab strip and controls to add,
  rename, delete and select `.vel` files, plus an Entry select for the root
  file. File names are flat `identifier.vel` names (letters, digits and
  underscores, starting with a letter); folders and packages are not in the
  playground. The project autosaves in `localStorage` under
  `velith-playground-project-v1`; Reset project reloads the current preset.
- **Imports.** `import name` uses the same module rules as the CLI. It reads
  `name.vel` from the project first, then the bundled standard library;
  `import web` stays the built-in DOM module. Cycles, missing files and
  missing exports give E0406 with the same plain messages and file, line and
  column positions as the CLI.
- **Bundled standard library.** At bundle build time the script reads every
  `stdlib/*.vel` file and injects the sources as the virtual module
  `virtual:velith-stdlib`. `import tensor`, `import nn`, `import json`,
  `import text`, `import format` and `import time` therefore work in the page
  with no copy by hand; `math` is the built-in module and `web` stays the
  built-in DOM module. The bundled stdlib is a build-time snapshot: rebuild
  the bundle after changing `stdlib/`.
- **Ready projects.** At bundle build time the script reads the playground
  sources from `examples/` and injects `PRESETS` (`virtual:velith-presets`).
  Twelve presets are generated and cannot drift from the repository files:
  XOR training (`examples/train_xor.vel`), DOM panel
  (`examples/playground/dom.vel`), stateful handler
  (`examples/playground/state.vel`), struct + match + list
  (`examples/playground/types.vel`), two-file module
  (`examples/playground/modules/main.vel` and `math.vel`), tensor shapes
  + matmul (`examples/playground/tensor_shapes.vel`), JSON parse + edit
  (`examples/playground/json.vel`), storage + fetch + timer
  (`examples/playground/live.vel`), Result and `?` end to end
  (`examples/playground/errors.vel`), Map and Set
  (`examples/playground/collections.vel`), Sheets formula engine
  (`examples/playground/sheets.vel` with `demos/sheets_engine.vel`), and
  money, math and dates (`examples/playground/numbers.vel`).
- **Errors.** `compileProject` returns a diagnostics list. Each diagnostic
  has a code, file name, line, column, plain message, optional help and
  formatted text. The page lists each error as a button; clicking one opens
  that file in the editor and selects the line and column. A runtime trap
  shows a plain runtime error message. The compiler stops at the first
  failing stage, so one compile currently returns one diagnostic.
- **Run and status.** Run (or Ctrl/Cmd+Enter) compiles the project, then
  instantiates the Wasm with `Velith.instantiate` and the same DOM glue as
  the site. `print` lines go to the output area; `import web` changes act on
  the DOM target (`#playground-live`). The status line shows compile time, run
  time, printed line count and Wasm bytes.

## Design limits (v0.10)

- Playground projects are flat: file names are simple `identifier.vel` names;
  folders, packages, a manifest and selective imports are not supported in
  the page yet. Import resolution follows the CLI rules for the files in the
  project and the bundled stdlib.
- The bundled stdlib and presets are snapshots from bundle build time; the
  browser does not read `stdlib/` or `examples/` at run time. Rebuild with
  `node scripts/build_playground.mjs` after changing either.
- `compileProject` reports the first compile error of a run. The error UI is
  a list and handles more than one diagnostic, but the parser, loader and
  checker stop at the first failure today.
- Playground compilation runs on the page main thread; very large programs
  can pause the page while they compile.
- The DOM API is intentionally small: elements, text, attributes, values,
  events, clearing and logging. It has no CSS style setter, no query
  selector, no form submit helper and no fetch API yet.
- There is no async event handler and no event object beyond the target
  node. Stateful handlers use a function value with shared list cells since
  v0.12 or captured mutable `var` cells since v0.28. Fetch, timers and
  storage are separate host APIs (spec 15), not part of the DOM set.

## Whole page from Velith (v0.29)

`docs/made.html` is a nearly empty HTML file: a mount point
(`#made-root`), the site stylesheet and a loader script that fetches
`docs/demos/made.wasm`. The Wasm module built from `demos/made.vel` creates
the skip link, header, brand, nav links, theme button, rail, content cards,
proof list and footer with `web::create`, `web::append`, `web::set_attr`,
`web::set_text` and `web::set_value`. It attaches `web::on` closures to the
list rows and buttons and uses exported top-level handlers for rail panel
switching. All layout uses the same `style.css` tokens and `shell`/`rail`
classes as the rest of the site, so the phone rules apply unchanged.
`scripts/build_demos.mjs` builds `made.vel` with the other demos.

`docs/built.html` is the **Built with Velith** gallery, linked from the
header of every full site page. `scripts/build_built.mjs` regenerates
`docs/built-data.js` from the real repository files: source paths, line
counts and bytes are read from the source; compiled sizes come from the
built `docs/demos/*.wasm` files, native builds of the todo and packages
report CLIs, or a Wasm build of non-demo sources such as the Learn examples
and playground presets. Each entry states what it is, its source files,
compiled size, features, live link and what it proves. Entries that cannot
run live in a browser (the native todo and packages report CLIs) say why and
link to their recorded walkthrough instead. `scripts/check_site.mjs`
recomputes the data and fails when `docs/built-data.js` is stale, when a
live target is missing, or when an entry without a live link has no reason.

## Phone rails and the editors page (v0.30, editors page updated v0.31, v0.62, v0.63)

Version labels: `docs/built-data.js` (generated) carries the package version
from `compiler/package.json`; `docs/built.html` fills its kicker from
`VELITH_BUILT.version`; every page kicker with a version uses the current
package version. `scripts/check_site.mjs` fails when any page version label
disagrees with the package version or when the built page has a hand-typed
kicker version. `docs/editors.html` lists the working editor features
(completion, hover, definition, diagnostics, formatting, rename, references,
signature help, document symbols, workspace symbols, code action quick fixes,
inlay hints and the VS Code server client) and the honest open limits (still no semantic tokens, no call hierarchy, no snippets in completion and no incremental sync; interactive VS Code UI actions unverified; workspace symbols index `.vel` files in known roots plus open buffers and emit no type aliases because Velith has no type-alias syntax).

At `max-width: 900px`, the top rail in `docs/style.css` is a horizontal
scroll strip for the section chips. Rail chips stay in one row
(`flex-wrap: nowrap`), the rail scrolls sideways (`overflow-x: auto`) with a
right-edge fade (`mask-image: linear-gradient(...)`), a thin visible
scrollbar (6 px in WebKit/Blink, `scrollbar-width: thin` in Firefox) and
right padding so the last chip can clear the fade. `docs/design-system.html`
keeps an inline copy of the same rules. Pages with a rail are budget, built,
design-system, index, weather and the made page (`demos/made.vel`);
`scripts/check_site.mjs` checks the shared rule, the inline copy and that
every rail page uses one of them, so removed scroll hints fail the site
check. `docs/editors.html` is a static docs page in the same design system
(no rail, one column below 900 px) with an **Editors** link in every site
header including the made page.
