# Roadmap

Velith is built in phases. Each phase has an exit test. The project publishes
a release when the exit test passes and CI is green. There are no dates.
Order and status can change; read [PROGRESS.md](PROGRESS.md) for the latest
state.

| Phase | Topic | Exit test | Status |
| --- | --- | --- | --- |
| 0 | Spec, architecture, repo, CI | A written spec with example programs | Done (CI on remote runners unverified until the first run) |
| 1 | Lexer, parser, type checker, first compiler | Test programs run | v0.3.0: structs, enums, lists, generics, built-ins, Wasm String and a live demo site; modules and `if` expression next |
| 2 | Standard library, package manager, tooling | A real CLI app in Velith | Not started |
| 3 | Web and desktop targets | One demo app runs on web, Linux and Windows | Web demo site live on GitHub Pages (Wasm String); lists/structs/enums, DOM API and desktop next |
| 4 | Mobile targets | The same app runs on Android and iOS | Not started |
| 5 | Maths and AI | A small model trains correctly on CPU and GPU | Not started |
| 6 | UI | 50 excellent components and 3 design systems; then 1000+ and 100+ | Not started |
| 7 | Optimise, document, polish | Benchmarks, docs site, playground; then improve the weakest area | Not started |

## Notes on hardware limits

Some work needs hardware the project does not have yet:

- **iOS builds** need a Mac. Until a Mac is available, iOS work is marked
  UNVERIFIED or BLOCKED.
- **GPU work** (CUDA, Metal, ROCm) needs a real GPU. Until then, GPU results
  are marked UNVERIFIED or BLOCKED. CPU work is tested normally.

Blocked work is recorded in [TASKS.md](TASKS.md). It does not stop the other
phases.

## Releases

- Version numbers follow semantic versioning, starting at v0.1.0.
- Each milestone gets a tagged GitHub release with notes, builds for the
  supported platforms, source archives and checksums.
- A release is made only when CI passes.
- Unfinished features are marked experimental in the release notes.

Recent release: **v0.86.0 (27 December 2026)** adds six checked Int
multiplication laws, `pub` on struct fields and methods with named
`E0336`/`E0337` private errors, `std::text`
`split_words`/`indent_lines`/`count_occurrences` and `std::time`
`iso_datetime`/`days_from_iso`/`weekday_name`. Earlier v0.85.0 added top-level
`pub` visibility (`E0333`/`E0334`/`E0335`) and the `sorted`-list proofs. Spec
chapter 48. Next: a debugger, general enum induction and more standard
library.

See [CHANGELOG.md](CHANGELOG.md) for released changes.
