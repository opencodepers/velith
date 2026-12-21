# 06. Modules and packages

Status: v0.6 implements simple modules: one file is one module, `import name`
and `import name as alias` load a `.vel` file relative to the importing
file, and all top-level items are exported (D-0026). The package manifest,
selective imports, namespaces/packages, `pub` visibility, interface files and
the standard library below are still planned.

## Files and modules

- One `.vel` file is one module.
- The module name is the file name without `.vel`: `math.vel` is module
  `math`.
- A folder of modules is a package. A package has a `velith.toml` manifest
  (see [08-package-manager.md](08-package-manager.md)).
- The entry file of an executable package is `src/main.vel`. The entry file
  of a library package is `src/lib.vel`.

Example layout:

```
my_app/
  velith.toml
  src/
    main.vel        // module my_app::main
    math.vel        // module my_app::math
    text/
      format.vel    // module my_app::text::format
```

## Imports (implemented, v0.6)

```vel
import math
import math as m

fn main() {
    print(math::add(1, 2))
    print(m::double(4))
}
```

Rules:

- `import name` loads `name.vel` from the same folder as the importing file.
  `name` is a simple identifier (no folders or packages yet).
- Use items through the module name or alias: `math::add(1, 2)`,
  `m::Point { x: 1.0, y: 2.0 }`, `m::Color::Red`, and in a pattern
  `m::Color::Red(v)`. Types in annotations also work: `m::Point`,
  `List<m::Point>`.
- `import name as alias` changes the name used in that file. An alias must be
  unique in one file and must not be a built-in type name.
- All top-level functions, structs and enums are exported. There is no `pub`
  keyword yet; `pub` is still reserved.
- Imports must come before `fn`, `struct` and `enum` declarations.
- Import cycles between modules are E0406, with the cycle path in the error.
  A missing module file or an item that the module does not export is also
  E0406.
- The CLI compiles the root file plus every imported file as one program.
  Imported items get an internal prefix; the root file's names stay as
  written. An imported module may have its own `fn main`; it is not the entry
  point. Only the root file needs `main`.
- Selective imports (`import m::{a, b}`), `import path::*`, folders, packages
  and `std::` are still planned.

## Built-in `web` module (implemented, v0.7)

`import web` (or `import web as alias`) imports the built-in DOM module for
WebAssembly builds. It has no `.vel` file and is always available. Its
functions and the `Node` type are described in
[10-web-and-playground.md](10-web-and-playground.md). The browser playground
accepts `import web`, resolves `import name` to project files first and then
to the bundled `tensor` and `nn` standard library (v0.10).

## Visibility (planned, phase 2)

- Items are private to their module by default.
- `pub fn`, `pub struct`, `pub enum`, `pub const` make an item visible to
  other modules.
- `pub(pkg) fn` makes an item visible inside the package only.
- A private field of a struct is visible only inside the module that defines
  the struct.
- The compiler warns about unused imports and unused private items.

## Names (planned, phase 2)

- Modules and functions use `snake_case`.
- Types use `PascalCase`.
- Constants use `UPPER_SNAKE_CASE`.
- A module name must not start with a digit and must not be a keyword.

## The standard library (planned, phase 2)

The standard library is a set of modules under `std::`:

| Module | Contents |
| --- | --- |
| `std::io` | `print`, `println`, `read_line`, file read and write |
| `std::string` | `len`, `split`, `join`, `trim`, `contains`, `replace` |
| `std::collections` | `List`, `Map`, `Set` |
| `std::math` | `abs`, `min`, `max`, `sqrt`, `sin`, `cos`, `pi`, `e` |
| `std::fs` | files and folders |
| `std::net` | TCP and HTTP client |
| `std::time` | clock, sleep, duration |
| `std::random` | random numbers |
| `std::test` | test declarations and assertions |

In v0.1, `print` is a built-in function. It moves to `std::io` when modules
arrive, and stays available without an import for small programs.

## Compilation units

- The compiler compiles a package as one unit: the entry file plus every
  module it imports.
- Each module is type-checked once. Its public interface is stored in a
  `.veli` interface file (planned) so that unchanged modules are not checked
  again.
- Name mangling for the C back end: `vel_<module>_<name>` for functions in
  modules, `vel_<name>` for the single-file v0.1 core. Methods are top-level
  functions in their module and are exported with it (v0.11).

## Status

| Feature | Status |
| --- | --- |
| Single file, no imports | Implemented (v0.1 core) |
| `import name` / `import name as alias` | Implemented (v0.6, D-0026) |
| Struct methods exported with their module, imported structs as receivers | Implemented (v0.11, D-0034) |
| Built-in `web` module (Wasm DOM API) | Implemented (v0.7, D-0027) |
| Cycles and missing modules | Implemented (E0406) |
| `pub` visibility | Planned (phase 2) |
| Selective imports, folders and packages | Planned (phase 2) |
| Standard library modules | Planned (phase 2) |
| Interface files and incremental builds | Planned (phase 2) |
