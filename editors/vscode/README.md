# Velith for VS Code

A plain VS Code extension folder for the Velith programming language. It has
no build step and no dependencies. It also starts the Velith language server
(`velith lsp`) over stdio and shows its diagnostics, completion, hover,
go-to-definition, formatting, rename, references, signature help, document
symbols, workspace symbols, code action quick fixes and inlay hints.

## What it does

- Adds the `velith` language id and links `.vel` files to it.
- TextMate syntax highlighting for keywords, types (`String`, `Int`, `Float`,
  `Bool`, `Unit`, `Option`, `Result`, `List`, `Map`, `Set`, `Node`, `tuple`),
  struct, enum and impl names, function and method names, strings with escapes
  and `{...}` interpolation, numbers, `//` and `/* ... */` comments,
  attributes such as `#[test]`, and the operators `->`, `=>`, `?` and `::`.
- Language configuration: `//` and `/* ... */` comments, brackets,
  auto-closing and surrounding pairs, indentation rules and a comment-on-enter
  rule.
- Snippets: `fn`, `struct`, `enum`, `match`, `for`, `if let` and `test`.
  Velith has no `if let` syntax yet, so the `if let` snippet inserts the
  matching `match` form instead of invalid code.
- Starts `velith lsp` with Node's `child_process.spawn` over stdin/stdout. No
  `vscode-languageclient` package is needed.
- Shows compiler errors as VS Code diagnostics with the real error code, line,
  column, message and help text. The server also formats on
  `textDocument/formatting`.
- Adds completion, hover, go-to-definition, formatting, rename (F2),
  references (Shift+F12), signature help (trigger characters `(` and `,`),
  document symbols, workspace symbols (Ctrl+T), code action quick fixes and
  inlay hints providers that forward requests to the server:
  - completion: keywords, built-in types and functions, local and imported
    names in scope, struct/enum names, enum variants, list/map/set/option/result
    methods after `.`, and `web::`, `io::`, `json::`, `math::`, `tensor::`
    module members (with a kind on each item);
  - hover: variable and field types, function and method signatures, and a
    one-line doc comment above a declaration when one exists;
  - go-to-definition: structs, enums, functions, struct methods, locals and
    imported symbols across files in the module graph.
- Settings: `velith.server.enabled` (default `true`) and
  `velith.server.command` (default `velith`, run as `<command> lsp`).
- Commands: `Velith: Restart Language Server` and
  `Velith: Stop Language Server`. Changing either setting stops and starts the
  server as needed.
- If the `velith` executable is missing, the extension shows one clear error
  message and does not start a retry loop.

## Install

No build step is needed. First install the Velith command so `velith --version`
works in a terminal:

- Linux and macOS: run `scripts/install.sh` from the Velith release archive or
  repository.
- Windows: run `scripts/install.ps1` from PowerShell.
- Or download a release from
  <https://github.com/opencodepers/velith/releases> and put its `velith`
  command on your `PATH`.

Then load the extension folder:

1. Copy this folder into your VS Code extensions directory and reload VS Code:
   - Linux and macOS: `~/.vscode/extensions/velith-vscode`
   - Windows: `%USERPROFILE%\.vscode\extensions\velith-vscode`

   ```sh
   cp -r editors/vscode ~/.vscode/extensions/velith-vscode
   ```

2. Or launch an Extension Development Host from this repository:

   ```sh
   code --extensionDevelopmentPath="$PWD/editors/vscode"
   ```

3. Or package it into a `.vsix` with `vsce package` in `editors/vscode` and
   install that file with `code --install-extension velith-0.42.0.vsix`.
   `vsce` is not required for the plain folder.

Open any `.vel` file. You get colour, snippets, compiler errors in the
Problems panel, completion, hover, go-to-definition, Format Document, rename
(F2), references (Shift+F12), signature help and document symbols. If
`velith` is not on your `PATH`, set `velith.server.command` to the full path of
the `velith` executable (or to its `.cmd` file on Windows) and run
`Velith: Restart Language Server`.

## What it does not do yet

- Still no semantic tokens, no call hierarchy, no snippets inside completion
  and no incremental sync. Quick fixes cover missing imports, missing struct
  fields, misspelled identifiers, unused variables, `let` to `var` and a
  missing `;`; they are offered only when the fixed code compiles.
- Workspace symbols, quick fixes and inlay hints are wired here and tested at
  the LSP server level by `scripts/test_lsp.mjs`; interactive VS Code UI
  actions (Workspace Symbols picker, Quick Fix menu, Inlay Hints toggle) are
  unverified in this repository.
- Diagnostic checking stops at the first compiler error, so one error is
  published at a time. Imports use the normal file loader; project
  `velith.toml` packages are not loaded by the server yet.
- The grammar is for the current Velith syntax. Struct methods are
  `fn (receiver: Type) name(...)`; the grammar also colors an `impl Name`
  header in case that syntax is added later.
- `if let` is not Velith syntax. The `if let` snippet gives the real `match`
  form.

See `docs/editors.html` on the Velith site for the server details and limits.
