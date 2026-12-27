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

Recent release: **v0.89.0 (27 December 2026)** extends the bounded user enum schema to several independent enums and `Bool` (`BList`, `wide_two_enums`; general enum induction stays open with exact limits in spec chapters 50 and 51), adds the Int division/remainder edge laws and runtime rules (`E0331` zero divisor, `E0330` overflow, false `idiv(7, 0) == 0`/`irem(7, 0) == 0` fail `P004`; no Int floor/ceil operators), adds `product` and `sum_map_inc` to `stdlib/mathproof.vel`, the `E0340` same-scope mutable redeclaration diagnostic and REPL `:type <expr>`. Earlier: **v0.88.0 (27 December 2026)** added a bounded user enum schema (`enum_induction`, `PList`, `wide_plist_len_append`), Int division/remainder/ordering laws, `sum_append`/`sum_reverse`, `E0339` and persistent REPL history with `:save`/`:load`; **v0.87.0** added the fixed `Chain` proof type with `chain_induction`, five Int laws, `std::text` helpers, `E0338` and `velith repl`.

## Open items after v0.89.0

- General unconstrained enum induction: the kernel still has a fixed proof
  vocabulary and interprets a bounded schema in the certificate. Open cases
  are mutual recursion, enum type parameters, `Nat`/`String`/`List` fields,
  nested patterns and `if`/arbitrary expressions in model functions. Next
  step: model-function equations over arbitrary user functions, not just one
  structural match.
- Next stdlib gap after `sum_map_inc`/`product`: `product_append` and
  `product_reverse` in `stdlib/mathproof.vel`, which need Nat multiplication
  associativity/commutativity and a `product` recursion over the tail; general
  `List<Int>` sums and sorting algorithms also stay open.
- Debugger: planned, no gdb/lldb/clang DWARF verification in this VM.
- Machine overflow/wraparound proof and a proof that checked machine
  arithmetic matches the kernel Int model.

See [CHANGELOG.md](CHANGELOG.md) for released changes.
