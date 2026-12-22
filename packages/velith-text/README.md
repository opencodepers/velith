# velith-text

Small text helpers for Velith.

- `slugify(text: String) -> String`: lowercase words joined by `-`.
- `words(text: String) -> List<String>`: split on spaces, tabs, newlines and carriage returns.
- `title_case(text: String) -> String`: uppercase the first character of each word.
- `truncate(text: String, max_len: Int) -> String`: cut with `...` when longer than `max_len`.

## Install

```sh
velith add velith-text
```

Then `import velith_text` (package names with `-` use `_` in imports).
