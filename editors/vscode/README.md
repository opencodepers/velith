# Velith for VS Code

A plain VS Code extension folder for the Velith programming language. It has
no build step and no dependencies.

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

## Install

No build step is needed. Pick one option:

1. Copy this folder into your VS Code extensions directory, then reload VS
   Code:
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
   install that file with `code --install-extension velith-0.30.0.vsix`.
   `vsce` is not required for the plain folder.

Open any `.vel` file to see the highlighting and snippets.

## What it does not do yet

- No completion, hover, go-to-definition, references, rename or semantic
  diagnostics.
- It does not start the language server (`velith lsp`) yet. Use that server
  from an editor that can launch an LSP command over stdin/stdout.
- The grammar is for the current Velith syntax. Struct methods are
  `fn (receiver: Type) name(...)`; the grammar also colors an `impl Name`
  header in case that syntax is added later.
- `if let` is not Velith syntax. The `if let` snippet gives the real `match`
  form.

See `docs/editors.html` on the Velith site for the server details and limits.
