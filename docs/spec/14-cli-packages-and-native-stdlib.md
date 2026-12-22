# 14. CLI projects, path dependencies and native standard library

Status: **implemented in v0.13** (D-0036), updated through v0.27 (D-0050, D-0051).
This chapter covers `velith.toml` projects, `velith new` starter templates,
`velith init`, project-mode
`build`/`run`/`check`, local path dependencies, `std/io`, `std/json`,
`std/json_file` (v0.23), the `from_codepoint` built-in and the
`examples/todo/` CLI app. The registry, lockfile, package commands and dev
dependencies are implemented in
[08-package-manager.md](08-package-manager.md).

## Manifest: `velith.toml`

A project has a `velith.toml` file in its root folder. The supported TOML
subset is small and strict:

```toml
name = "todo"
version = "0.1.0"
entry = "src/main.vel"

[dependencies]
greet = { path = "../lib" }

[dev-dependencies]
test_helper = { path = "../helper" }
```

Rules (implemented in `compiler/src/manifest.ts`):

- Root keys are `name`, `version` and `entry`. They may also sit under a
  `[package]` section. All three are required and must be non-empty quoted
  strings.
- `name` uses letters, digits, `_` and `-`.
- `entry` is relative to the manifest folder and must be an existing file.
- `[dependencies]` is optional. Each entry is either
  `name = { path = "../folder" }` or the short form `name = "../folder"`.
  The path is relative to the manifest folder. Registry and git entries are
  described in [08-package-manager.md](08-package-manager.md).
- `[dev-dependencies]` is optional and uses the same entry forms. Its
  packages are used by this project only; they are never loaded or installed
  as dependencies of a package that depends on this project.
- A path dependency folder must exist and have its own `velith.toml`. Its
  `name` must match the dependency key.
- Dependencies are transitive: the dependency manifest's own `[dependencies]`
  are loaded too. A dependency's `[dev-dependencies]` are not transitive.
- Dependencies with the same package name must resolve to the same entry
  file. Dependency cycles stop with an error that names the cycle.
- Blank lines and `#` comments are allowed. Unknown sections, unknown keys,
  missing keys, bad strings and malformed dependency values are E0407. The
  diagnostic points at the manifest file and line. The same name in both
  dependency sections is also E0407.
- A lockfile, version ranges, registry download, git sources, dev
  dependencies, pre-release versions and the package commands (`add`,
  `remove`, `install`, `update`, `login`, `logout`, `publish`, `search`,
  `info`) are implemented; see chapter 08.

## Starter projects: `velith new`

`velith new <name> [--template cli|web|lib]` creates a new folder (or fills
an empty one) with a manifest, entry file and README, then prints the exact
next commands. The default template is `cli`. Names use letters, digits, `_`
and `-`. An existing file or non-empty folder is refused with E0407 before
anything is written. Generated `.vel` files are already formatter-clean.

| Template | Entry | Files | Next commands |
| --- | --- | --- | --- |
| `cli` (default) | `src/main.vel` | `velith.toml`, `src/main.vel`, `README.md` | `velith run`, `velith build` |
| `lib` | `src/lib.vel` | `velith.toml`, `src/lib.vel`, `README.md` | `velith run`, `velith test`, `velith build` |
| `web` | `src/main.vel` | `velith.toml`, `src/main.vel`, `README.md`, `index.html`, `velith.js`, `serve.mjs` | `velith run`, `velith build --target wasm`, `node serve.mjs` |

- `cli` reads optional program arguments with `std::io` and prints a
  greeting. `velith run -- Velith` passes `Velith` to the program.
- `lib` exposes `greet(who: String) -> String`, has a small `main` so
  `velith run` and `velith build` work at once, and includes one `#[test]`
  for `velith test`.
- `web` prints a greeting with no native-only imports, so the same entry
  runs natively and compiles with `--target wasm`. `index.html` loads
  `dist/<name>.wasm` through the copied `velith.js` loader (from
  `demos/velith.js`), adds `serve.mjs` for a local static server, and shows the
  output in the page. Serve the folder over HTTP with `node serve.mjs`;
  browsers block `fetch` from `file://`.

`velith new --list` prints one line for each template.

`velith init <name>` remains the older minimal project: it creates
`<name>/velith.toml` and `<name>/src/main.vel` with a hello-world `main` that
prints `Hello from <name>!`, and refuses a non-empty folder (E0407).

Installation for Linux and macOS is `scripts/install.sh`: it downloads the
release archive, checks Node.js 24 or newer, unpacks the compiler into
`~/.velith/share/velith-<version>`, writes a `~/.velith/bin/velith` wrapper
and prints the `PATH` line. The Windows installer is `scripts/install.ps1`:
it downloads `velith-v<version>.zip`, checks Node.js 24 or newer, installs
under `$HOME\.velith\share\velith-<version>`, writes a
`$HOME\.velith\bin\velith.cmd` shim that works from cmd.exe and PowerShell,
and prints the current-user PATH line. It is **UNVERIFIED-WINDOWS** (NOT
TESTED on Windows yet); the manual steps and installer are on
`docs/start.html`. `scripts/install.sh` also warns when no C compiler is
found.

## Project mode and the CLI

`velith check`, `velith build`, `velith run` and `velith emit-c`, with no
source file argument, look for the closest `velith.toml` in the current
folder or a parent folder.

| Command | Behaviour |
| --- | --- |
| `velith check` | Load the manifest project and type-check its entry file. |
| `velith build` | Native binary to `dist/<name>` (or `-o <path>`). `dist/` is created when needed. |
| `velith build --target wasm` | Wasm module to `dist/<name>.wasm`. |
| `velith run [--wasm]` | Build for the host and run the entry file. Arguments after `--` reach the program's `io::args()`. Without a C compiler, plain `velith run` prints a note and falls back to Wasm; `--no-wasm-fallback` turns that off. `--wasm` always uses the Wasm back end and needs only Node.js. |
| `velith emit-c` | Print generated C for the entry file. |
| `velith run <file> -- args...` | Explicit file still works. The closest manifest is used for dependencies when one exists. |

Package commands (`velith add [--dev] [--pre]`, `velith remove [--dev]`,
`velith install`, `velith update [--pre]`, `velith login`, `velith logout`,
`velith publish [--skip-tests]`, `velith search`, `velith info`) are specified
in [08-package-manager.md](08-package-manager.md).

A missing manifest gives E0407 with the help text to run `velith new <name>`
or pass a source file. A broken manifest also gives E0407 with the manifest
location and source line. Native project builds also pass the program
arguments to `main` as `argc`/`argv`; `io::args()` returns `argv[1..]` so the
program name is not included.

## Import resolution with packages

`import` accepts identifiers, `::` paths and `/` paths. With a manifest
project, a module name resolves in this order:

1. A local `.vel` file next to the importing file.
2. An exact dependency package name: the dependency's manifest entry file.
3. A plain module name found in each dependency's entry folder (and its
   dependencies) in load order.
4. A standard library module (`tensor`, `nn`, `json`, `json_file`, `text`).
5. The built-in `io` module.

`import greet` loads the entry file of a dependency named `greet`.
`import helper` loads `helper.vel` from a dependency's entry folder if no
local file exists. Anything else is E0406 (missing module) or the dependency
manifest error E0407. The existing alias rules apply: `import greet as g`.

Standard module spellings:

- `import std::io`, `import std/io`, `import io` all give the built-in `io`
  module with default alias `io`. Calls work as `io::read_file(...)` or
  `std::io::read_file(...)`.
- `import std::json`, `import std/json`, `import json` all load
  `stdlib/json.vel` with default alias `json`. Calls work as
  `json::parse_text(...)` or `std::json::parse_text(...)`.
- `import std::json as j` gives alias `j`.
- `import std::json_file`, `import std/json_file` and `import json_file`
  load the native-only `stdlib/json_file.vel` helper with default alias
  `json_file` (v0.23). Wasm builds reject importing or calling it with E0401
  because it uses `std::io`.
- `import std::text`, `import std/text` and `import text` load
  `stdlib/text.vel` with default alias `text` (v0.22). Calls work as
  `text::Builder` or `std::text::Builder`.

The linter treats all of these spellings as the import for W0501 unused
import checks, and marks the import used by either the short or full path.

## `std/io` (native only)

`import std::io` (or `std/io`, `io`) resolves to a built-in module
(`compiler/src/io.ts`). It has no `.vel` file. It works with the C back end
and the native `velith` CLI. A Wasm build rejects any `std/io` call with
E0401: ``the `io` module works only in native builds``.

| Function | Signature | Behaviour |
| --- | --- | --- |
| `read_file` | `(String) -> Result<String, String>` | Reads the whole file as UTF-8. Missing or unreadable file returns `Err("io::read_file: ...")` (v0.15). |
| `write_file` | `(String, String) -> Result<Bool, String>` | Writes or replaces the file. Returns `Ok(true)` or `Err("io::write_file: ...")` (v0.15). |
| `append_file` | `(String, String) -> Unit` | Appends to the file, creating it if needed. |
| `file_exists` | `(String) -> Bool` | True for an existing file or folder. |
| `remove_file` | `(String) -> Unit` | Removes a file. Failure stops with a clear runtime error. |
| `make_dir` | `(String) -> Unit` | Creates a folder and missing parents. |
| `list_dir` | `(String) -> List<String>` | Folder entry names in sorted order (`.` and `..` are left out). |
| `args` | `() -> List<String>` | Program arguments (`argv[1..]`). On Wasm this is a host import: the CLI passes arguments after `--`, and the browser loader returns an empty list (v0.27). |
| `env` | `(String) -> String` | Environment value, or `""` when unset. |
| `read_line` | `() -> String` | One line from standard input without the line ending; `""` at end of input. |
| `print` | `(String) -> Unit` | Writes the string to standard output with no added newline. |
| `eprintln` | `(String) -> Unit` | Writes the string and one newline to standard error. |

Ownership follows the existing memory rules: since v0.17 the C back end
reference-counts and frees list/string results (chapter 18, D-0040); wrong
argument count is E0303, wrong argument type is E0301, and an unknown export
is E0406.

Runtime helpers are emitted only when the program uses `std/io`; generated C
includes `<dirent.h>`, `<sys/stat.h>` and `<sys/types.h>` on POSIX and uses
the matching MSVC names where needed. Native builds use `main(int argc, char
**argv)` and pass arguments to `io::args()`.

## `std/json`

`stdlib/json.vel` is pure Velith source with no file I/O, so it works on both
the C and Wasm back ends and is bundled into the playground and the browser
JSON demo (`docs/json.html`). It defines:

```vel
enum Json {
    Null,
    Bool(Bool),
    Number(Float),
    String(String),
    Array(List<Json>),
    Object(List<JsonField>),
}

struct JsonField {
    key: String,
    value: Json,
}
```

Number values are `Float` because Velith has one numeric type for JSON.
`serialize` writes compact JSON with `from_float` numbers, escapes quotes,
backslashes and control characters, and keeps object fields in list order.
`parse` handles objects, arrays, strings (including `\"`, `\\`, `\/`, `\b`,
`\f`, `\n`, `\r`, `\t` and `\uXXXX` with surrogate pairs), numbers, `true`,
`false` and `null`. It rejects trailing commas, leading zeros, bad escapes,
lone surrogates, missing colons and extra text after the value.

Since v0.22 parse and serialize work over the UTF-8 bytes with `byte_at`
instead of allocating a string per character. `parse` computes the byte length
once, scans runs of unescaped string text into `std::text::Builder`, and
accumulates each number token in a `Builder` before `parse_float`. `serialize`
writes every value, key and escape directly into one `Builder` and calls
`to_string()` once. The public functions, `Json` enum, error messages and
`Result` behaviour are unchanged.

v0.23 makes `std/json` pure text. Earlier versions of this chapter said
`json.parse(path)` read a file, but the actual `stdlib/json.vel` had already
taken JSON text (and the v0.13-v0.22 tests and examples pass text). v0.23
makes that explicit and adds `parse_text`:

| Function | Signature | Behaviour |
| --- | --- | --- |
| `parse_text` | `(String) -> Result<Json, String>` | v0.23: parses JSON text; bad input returns `Err("<reason> at byte N")`. Works on C and Wasm. |
| `parse` | `(String) -> Result<Json, String>` | Kept for compatibility; same as `parse_text` (it always took JSON text, not a path). |

### `std/json_file` (native only, v0.23)

File reading lives in a separate native-only helper, `stdlib/json_file.vel`,
which imports `std::io`. It is not bundled into Wasm programs; importing or
calling it in a Wasm build gives E0401 (`the `io` module works only in native
builds`). Browser and Wasm programs call `json::parse_text(source)` on text
they already have (for example from `web::fetch` or a form).

| Function | Signature | Behaviour |
| --- | --- | --- |
| `read_text` | `(String) -> Result<String, String>` | Reads a UTF-8 file through `io::read_file`. |
| `parse_file` | `(String) -> Result<Json, String>` | Reads the file and parses it with `json::parse_text`; failures propagate with `?`. |

```vel
import std::json as json
import std::json_file as json_file

let doc = json_file::parse_file("data.json")?
let text = json::serialize(doc)
```

`std::text` (v0.22, `stdlib/text.vel`) is a small builder used by `json`,
`tensor` and the demos:

```vel
import std::text

let b = text::Builder { parts: [] }
b.push("item-")
b.push_int(42)
b.push_char("!")
let s = b.to_string()   // "item-42!"
let n = b.length()      // 8 bytes in the parts
```

| Method | Signature | Behaviour |
| --- | --- | --- |
| `push` | `(String) -> Unit` | Appends a whole string part without copying the earlier parts. |
| `push_char` | `(String) -> Unit` | Appends one character string (`""` is ignored). |
| `push_int` | `(Int) -> Unit` | Appends `from_int(n)`. |
| `push_float` | `(Float) -> Unit` | Appends `from_float(n)`. |
| `to_string` | `() -> String` | Joins all parts once with `join(parts, "")`. |
| `length` | `() -> Int` | Sum of the byte lengths of the parts. |

`byte_at(s, i)` is a low-level built-in added in v0.22: it returns the UTF-8
byte (0-255) at byte index `i`, or `-1` when `i` is negative or out of range.
It works on C and Wasm and costs O(1) per byte on Wasm; callers that scan a
string should read `len(s)` once and check indices against it.

| Function | Signature | Behaviour |
| --- | --- | --- |
| `parse_text` | `(String) -> Result<Json, String>` | v0.23: parses JSON text; bad input returns `Err("<reason> at byte N")`. Works on C and Wasm. |
| `parse` | `(String) -> Result<Json, String>` | Compatibility name for `parse_text`; always takes JSON text, not a file path. |
| `serialize` | `(Json) -> String` | Compact JSON text. |
| `get` | `(Json, String) -> Json` | Object member, or `Json::Null` when the key is missing. Error if the value is not an object. |
| `set` | `(Json, String, Json) -> Json` | New object with the key replaced or added at the end. Error if not an object. |
| `get_index` | `(Json, Int) -> Json` | Array element at a 0-based index. Error if not an array or out of range. |
| `set_index` | `(Json, Int, Json) -> Json` | New array with the index replaced. Error if not an array or out of range. |
| `array_push` | `(Json, Json) -> Json` | New array with one item added at the end. Error if not an array. |
| `length` | `(Json) -> Int` | Array length, or object field count; error for other kinds. |
| `null_value`, `object`, `array` | `() -> Json` | Empty values. |
| `boolean`, `number`, `integer`, `string` | value -> `Json` | Constructors; `integer(Int)` converts to `Float`. |
| `as_string`, `as_bool`, `as_number`, `as_int` | `(Json) -> ...` | Typed reads with a clear runtime error on the wrong kind. |

`from_codepoint(Int) -> String` was added as a built-in for `\u` escapes. It
returns the UTF-8 character for a Unicode code point, or `""` when the code
point is negative, above `0x10FFFF`, or a surrogate. It works on C and Wasm.

## Tooling

- Formatter (`velith fmt`): prints import paths with `::` or `/` as written,
  handles calls like `std::io::read_file(...)`, `json::parse_text(...)`,
  `json_file::parse_file(...)`, `from_codepoint(n)` and postfix `?`, and is
  idempotent on the new files.
- Linter (`velith lint`): W0501 knows the default alias of `std::io`,
  `std/io`, `std::json`, `std/json`, `std::json_file` and `std/json_file`
  and full-path calls. No new warning code is added.
- Diagnostics: E0407 covers manifest errors (missing file, missing key, bad
  value, missing entry, missing dependency folder, missing dependency
  manifest, name mismatch, cycle, duplicate path); E0401 covers `std/io` on
  Wasm; E0301/E0303/E0406 cover `std/io` argument and export errors.
- `velith test`: imports work as usual; a `#[test]` file can import
  `std::json` and runs on both back ends.

## `examples/todo/`

`examples/todo/` is a `velith init` project with a manifest for `todo`,
`src/main.vel`, a README and `transcript.txt`. It imports `std::io` and
`std::json`. Commands:

- `todo add <text...>` adds an item with `done: false`.
- `todo list [all|open|done]` lists items. Open items come first, sorted by
  title (letters before digits, case-insensitive, then other characters),
  then done items. Each line is `#<id> [ ] <title>` or `#<id> [x] <title>`.
- `todo done <id>` marks an item done; a second call prints `Already done:`.
- `todo remove <id>` deletes the item; later ids move down.
- `todo clear` writes `[]`.
- `todo help` prints usage and examples; running `todo` with no command also
  prints help.

Storage is a JSON array of `{"title": "...", "done": false}`. The default file
is `todo.json` in the current folder, or `VELITH_TODO_FILE`, or `--file/-f
<path>` before the command. Errors go to stderr with exit code 1 (unknown
command, unknown filter, bad or missing id, missing text, invalid storage
JSON, and unreadable or unwritable files). v0.15 uses `Result` and `?` for
file reads, writes and JSON parsing, and `parse_int_or` for ids.
The page `docs/todo.html` shows the same walkthrough as `transcript.txt`.

## Limits

- Registry packages, version resolution, lockfile, publish, `velith add`,
  `velith remove`, dev dependencies, login/logout and pre-releases are
  implemented in [08-package-manager.md](08-package-manager.md). Foreign
  sources, mirrors, signing and multiple versions of one package name remain
  planned.
- `std/io` is native CLI only except `io::args()`: the Wasm back end supports `args` through the `io_args` host import (v0.27); files, stdin and environment calls get E0401 with a clear message.
- Path dependencies use local folders only.
- `std/json` numbers are `Float`; the module has no file I/O (use native `std/json_file` for files; Wasm programs use `parse_text` on text). `serialize` has no pretty-print mode.
- Missing object keys still return `Json::Null` (not `Option<Json>`), while
  parse failures now return `Err(String)` through `Result` (v0.15).
- macOS, Windows, clang and iOS builds remain UNVERIFIED. The Windows installer `scripts/install.ps1` is UNVERIFIED-WINDOWS.
