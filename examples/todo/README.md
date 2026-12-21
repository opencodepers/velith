# todo (Velith CLI example)

A small todo list that stores items as JSON in a file. It is a normal Velith
project with a `velith.toml` manifest, built with the native C back end.

```sh
velith init todo    # how this project started
velith build        # reads velith.toml and writes dist/todo
./dist/todo help
```

`velith run -- list` also works and passes every argument after `--` to the
program.

## Commands

| Command | What it does |
| --- | --- |
| `todo add <text...>` | Add an item; the words after `add` become its title. |
| `todo list [all\|open\|done]` | List items for the chosen filter (default `all`). |
| `todo done <id>` | Mark item `id` as done. |
| `todo remove <id>` | Delete item `id`; later ids move down. |
| `todo clear` | Remove every item and write `[]`. |
| `todo help` | Show usage, options and examples. |

Options: `--file <path>` (or `-f <path>`) picks the JSON file; default is
`todo.json` in the current folder, or `VELITH_TODO_FILE` from the environment.
`--file` must come before the command.

Lists show open items first, sorted by title (letters then digits, ignoring
case), then done items sorted the same way. Ids are 1-based stored positions:
`remove` shifts later ids down; `done` keeps the id.

## Manifest

```toml
name = "todo"
version = "0.1.0"
entry = "src/main.vel"

[dependencies]
```

A path dependency uses `greet = { path = "../lib" }`; `import greet` loads that
folder's manifest entry, and `import helper` finds `src/helper.vel` next to it.

## How it uses the standard library

- `std/io`: `read_file`, `write_file`, `file_exists`, `args`, `env`, `print`
  and `eprintln`. v0.15: `read_file` and `write_file` return `Result`; `?`
  passes file and JSON failures to the command handlers, which print a clear
  `todo: cannot load ...` / `todo: cannot save ...` message to stderr and
  exit 1. `parse_int_or` reads ids.
- `std/json`: `parse` (returns `Result<Json, String>`), `serialize` for the
  item list, plus `get`, `set`, `get_index`, `set_index`, `array_push` and
  `length` to edit items.

Data file shape:

```json
[{"title":"Buy milk","done":false}]
```

A missing or empty file starts as an empty list. Invalid JSON prints
`todo: cannot load `<path>`: <reason> at byte N` and exits 1, without
changing the file.

## Transcript

[`transcript.txt`](transcript.txt) records a real run in a clean copy of this
project: build, help, add, list, filters, done, already-done, bad id, bad
filter, remove, clear and the JSON file contents. The same walkthrough is on
the docs site at `docs/todo.html`.
