# 08. Package manager

Status: **implemented in v0.18, completed in v0.25** (D-0041, D-0049),
building on the v0.13 project manifest and local path dependencies.
Implemented commands: `velith init`, `velith add [--dev] [--pre]
<name>[@range]`, `velith remove [--dev] <name>`, `velith install`,
`velith update [--pre]`, `velith login`, `velith logout`,
`velith publish [--skip-tests]`, `velith search <term>`,
`velith info <name>`, and project-mode `velith build`/`run`/`check` that
honor `velith.lock`. The registry is a **git-backed JSON index plus
archives, not a hosted service**. There is no registry server, no account
system on the registry, no fee, and no hosted storage.

## Commands

The package manager is part of the `velith` command. It is not a separate
program.

| Command | Job | Status |
| --- | --- | --- |
| `velith init <name>` | Create `velith.toml` and `src/main.vel` | implemented v0.13 |
| `velith add [--dev] [--pre] <name>[@<range>]` | Add or update a registry dependency in `[dependencies]` or `[dev-dependencies]`, resolve, update `velith.lock` and report changes | v0.18; `--dev`/`--pre` v0.25 |
| `velith remove [--dev] <name>` | Delete the dependency from the manifest, update `velith.lock`, delete cached files nothing else needs; refuse when another package still needs it and name that package | implemented v0.25 |
| `velith install` | Restore every package exactly as written in `velith.lock` into the cache; idempotent; migrate a version 1 lockfile to version 2 | v0.18; migration v0.25 |
| `velith update [--pre]` | Re-resolve from `velith.toml` and rewrite `velith.lock` | v0.18; `--pre` v0.25 |
| `velith login` | Read a token from standard input and save it in the user config directory with mode 600 | implemented v0.25 |
| `velith logout` | Remove the saved credentials file | implemented v0.25 |
| `velith publish [--skip-tests]` | Require a token, validate, run `velith test` in the package folder, pack source files and record the release in the registry index | v0.18; auth/tests v0.25 |
| `velith search <term>` | Search package names and descriptions in the registry index | implemented v0.18 |
| `velith info <name>` | Show versions, checksums, dependencies and an `add` command | implemented v0.18 |

`velith login` reads one token from standard input. For example:
`printf '%s\n' "$TOKEN" | velith login`. It saves
`<VELITH_HOME>/config/credentials` (default `~/.velith/config/credentials`)
with mode `0600` in a config folder with mode `0700`. The file is never in
the project. `velith logout` removes it. `velith publish` refuses with
`E0408` and the message `publishing needs a registry token`; the help line
tells you to run `velith login`, when no usable token exists. The token is never printed, logged, or put in a
manifest, lockfile, archive, registry file, or error message.

## Manifest: `velith.toml`

Implemented form:

```toml
[package]
name = "my_app"
version = "0.1.0"
entry = "src/main.vel"
description = "A small example app"   # optional, shown by search/info
license = "MIT"                       # optional for local apps, required to publish
files = ["src", "README.md"]          # optional package file list
authors = ["Ada"]                     # optional, stored but not used for policy

[dependencies]
util = { path = "../util" }           # local path dependency
text = "^1.0.0"                       # registry dependency shorthand string
stats = { version = "^1.1.0" }        # registry dependency table form
lib = { git = "https://example.com/lib.git", tag = "v1.0.0" }
lib2 = { url = "/path/to/lib.git", branch = "main" }
lib3 = { git = "https://example.com/lib.git", rev = "0123456789abcdef0123456789abcdef01234567" }

[dev-dependencies]
test_helper = "^1.0.0"                # same entry forms; project-only
```

Root keys `name`, `version`, `entry` (or the same keys under `[package]`)
are required. `description`, `license`, `files` and `authors` are optional.
`files` is a list of files or folders relative to the package folder; if it
is absent, packing uses the default source rule below. Unknown sections or
keys are E0407.

Dependencies:

- **Path:** `name = { path = "../folder" }` or a quoted string that is not a
  semver range, such as `greet = "../lib"`. The folder needs its own
  `velith.toml`; the dependency key must match the package name. Path
  dependencies are allowed in local projects and in local path packages.
- **Git:** `{ git = "url", tag = "v1.0.0" }`, `{ git = "url", rev = "<commit>" }`
  or `{ git = "url", branch = "main" }`. `url` is accepted as an alias for
  `git`. Exactly one of `tag`, `rev` or `branch` is required. A git package
  must have its `velith.toml` at the repository root. Git packages cannot use
  path dependencies; use registry or git dependencies instead.
- **Registry:** a quoted version range such as `text = "^1.0.0"`, or
  `{ version = "^1.0.0" }` / `{ registry = "^1.0.0" }`. Ranges are validated
  when the manifest is read (E0407 for a bad range). Pre-release versions are
  written as `1.2.0-rc.1`.
- Transitive dependencies come from each dependency's own `velith.toml`
  (path/git) or from the registry index entry (registry packages). Only a
  package's `[dependencies]` are transitive.

### Dev dependencies

`[dev-dependencies]` uses the same entry forms as `[dependencies]`. Its
packages install for the project that declares them (so the project's build,
run and tests can use them), but they are **never resolved or installed for a
package that depends on that project**. A published package's registry index
entry lists only its regular `[dependencies]`; its `[dev-dependencies]` stay
local to its own checkout. The same package name cannot appear in both
sections in one manifest (E0407). Use `velith add --dev <name>` and
`velith remove --dev <name>` to edit this section; without `--dev`, the
commands use `[dependencies]` and give a clear E0408 message if the name is
in the other section.

Package names in `velith.toml` use letters, digits, `_` and `-`. Registry
publishing requires the stricter rule below. Because Velith import names do
not allow `-`, a package with `-` in its name is imported with `_` in its
place: package `velith-text` is imported as `import velith_text`. The module
loader checks the exact package name first, then the `_` to `-` form.

> Not built: `[foreign]` entries for pip, npm and cargo get an E0407
> unknown-section error.

## Lockfile: `velith.lock`

`velith.lock` is written by `velith add`, `velith remove`, `velith update`
and the first migration by `velith install` (a normal v2 install never
rewrites it). Users commit it.

**Version 2 (v0.25)** adds a `dev = true` field on packages needed only by
`[dev-dependencies]` roots. Regular packages omit it (default `false`).
`lock_hash` includes the version, every package entry in sorted order (name,
version, source, checksum, sorted dependencies) and, in version 2, the
dev/runtime marker. A version 1 lockfile is still accepted: its old hash is
checked with the version 1 rules, then it migrates in memory to version 2
(all packages runtime) and is written as version 2 by `velith install`,
`velith add`, `velith remove`, `velith update`, and by project
build/run/check when they load it. An old lockfile cannot contain dev-only
packages, so a manifest with `[dev-dependencies]` still needs
`velith update` to add those packages.

- Every dependency in the build, including path, git, registry, dev-only and
  transitive packages, has one `[[package]]` entry with the exact resolved
  `version`, `source`, content `checksum` and direct `dependencies` list
  (`"name version"` strings).
- `source` is:
  - `path+<relative path from the project root>`
  - `git+<url>?tag=<tag>#<40-hex commit>` (also `?rev=` or `?branch=`)
  - `registry+<registry id>` (official test registry:
    `registry+https://github.com/opencodepers/velith`)
- `checksum` is `sha256:<64 hex>`: the SHA-256 of the `.tar.gz` archive for
  registry packages, or of the package's source files (sorted paths and
  bytes) for path and git packages.
- `lock_hash` catches hand edits and partial merges.
- Entries are written in sorted order with a stable format, so diffs show
  only real changes.
- Package dependencies use one selected version per package name.
- `dev = true` marks a package reachable only from root
  `[dev-dependencies]`. A package reachable from a regular root is not dev,
  even if a dev root also asks for it.

Example:

```toml
# Generated by velith. Commit this file.
version = 2
lock_hash = "sha256:..."

[[package]]
name = "velith-text"
version = "1.0.0"
source = "registry+https://github.com/opencodepers/velith"
checksum = "sha256:..."
dependencies = []

[[package]]
name = "test_helper"
version = "1.0.0"
source = "registry+https://github.com/opencodepers/velith"
checksum = "sha256:..."
dependencies = []
dev = true
```

How the lockfile is enforced:

- `velith build`, `velith run` and `velith check` in project mode validate
  `velith.lock` against `velith.toml` and materialize exactly the locked
  packages (fetching missing cache entries keeps the locked versions and
  checksums).
- Clear E0408 errors stop the build when: the manifest and lockfile disagree
  (missing dependency, wrong dev marker, changed source or git ref, registry
  changed, locked version outside the manifest range); the root `lock_hash`
  does not match; the lock has an extra unused package or a cycle; a locked
  path/git/registry checksum does not match the content; or a project with
  registry/git dependencies has no `velith.lock` (run `velith update`).
- A project with only path dependencies and no `velith.lock` keeps the v0.13
  behavior and still builds. Running `velith update` writes a lock for it;
  after that, edits to a path dependency are rejected until `velith update`.
- `velith install` reads only `velith.lock` (after checking it against the
  manifest). It never picks a new version. Running it again is idempotent:
  the second run reports all packages as cached and changes no files. A
  version 1 lock is rewritten as version 2 and prints
  `migrated velith.lock to version 2`.

### Removing a dependency

`velith remove <name>` removes the line from `[dependencies]`;
`velith remove --dev <name>` removes it from `[dev-dependencies]`. Before
editing, it checks the current lock graph. If another package still lists
that dependency, removal is refused with E0408 and names the requester, for
example `cannot remove leaf: package mid still needs it`. The manifest and
lockfile stay unchanged on refusal.

On success it rewrites `velith.lock` by resolving the remaining manifest,
prints the removed manifest entry, the lockfile diff (`- name version` for
removed packages) and the cache paths deleted. Cached files are deleted only
when nothing in the new lock still needs them: a removed registry package's
`~/.velith/cache/registry/<name>/<version>/` folder and a removed git
checkout are removed when no remaining package uses that source. Path
dependencies are used in place and have no cache folder to delete.

## Versioning and pre-releases

- Versions are strict semver `MAJOR.MINOR.PATCH` with an optional
  `-PRERELEASE` suffix: `1.2.0-rc.1` is valid. Pre-release identifiers are
  dot-separated ASCII letters, digits and hyphens; numeric identifiers must
  not have leading zeros (`1.2.0-01` is rejected). Build metadata after `+`
  is not supported.
- Ordering follows semver: `1.2.0-alpha < 1.2.0-alpha.1 < 1.2.0-beta <
  1.2.0-rc.1 < 1.2.0-rc.2 < 1.2.0`. Numeric identifiers compare as numbers
  and have lower precedence than non-numeric identifiers; a version with a
  pre-release is lower than the stable version with the same
  `MAJOR.MINOR.PATCH`.
- Requirements: `1.2.3` (exact), `1.2` (>=1.2.0, <1.3.0), `1` (>=1.0.0,
  <2.0.0), `^1.2.3` (>=1.2.3, <2.0.0), `~1.2.3` (>=1.2.3, <1.3.0),
  `>=1.2.0, <2.0.0`, and `*`. Comma or space means AND; `||` means OR.
  Ranges may include pre-release bounds such as `^1.2.0-rc.1`.
- A `0.x` version treats the minor number as breaking: `^0.2.3` is
  >=0.2.3, <0.3.0; `^0.0.3` is >=0.0.3, <0.0.4.
- **Pre-release selection wording:** a pre-release version is installed only
  when the requirement asks for one or `--pre` is passed. A requirement asks
  for one when a matching comparator in the range names a pre-release on the
  same `MAJOR.MINOR.PATCH` tuple as the candidate. For example
  `^1.2.0-rc.1` allows `1.2.0-rc.2` and `1.2.0`, but not `1.3.0-rc.1`; a
  plain `^1.2.0` allows no pre-release at all. `velith add <name>` with no
  range picks the highest stable version unless `--pre` is given; if only
  pre-releases exist it stops and tells you to pass `--pre`.
  `velith update --pre` lets the resolver pick a pre-release with ranges that
  do not name one. A pre-release locked after `--pre` is accepted by build
  and run validation; a later `velith update` without `--pre` returns to the
  highest stable match.
- Resolution picks the highest registry version that satisfies all ranges
  and source constraints for that package name. If two packages ask for
  incompatible ranges, the E0408 conflict error names each requester and its
  range. Conflicting sources (for example path and registry for one name)
  and dependency cycles (`dependency cycle: a -> b -> a`) are also clear
  E0408 errors.
- A published version can never be changed or deleted. A mistake gets a new
  version; publishing an existing version is rejected. Pre-release versions
  are immutable in the same way.

## Cache

Fetched packages are stored in the user's home folder, never inside the
project:

- Default root: `~/.velith` (`VELITH_HOME` overrides it for tests and CI).
- `~/.velith/config/credentials`: saved login token, mode `0600`.
- `~/.velith/cache/registry/<name>/<version>/`: extracted registry package
  plus a `.velith-checksum` marker. Archives are downloaded from the
  registry and verified against their SHA-256 checksum before extraction.
- `~/.velith/cache/git/<url-hash>/repo.git` (bare mirror) and
  `.../checkouts/<commit>/` (detached checkout of the locked commit).
- Path dependencies are used in place and their content hash is checked
  against the lockfile.
- `velith remove` deletes the cache folder for each removed package when no
  remaining lock entry needs it.

## Registry: a git-backed JSON index, not a service

The official test registry is the `registry/` folder in this repository
(`opencodepers/velith`). It holds:

- `registry/index.json`: one JSON file with format version `1` and all
  packages.
- `registry/packages/<name>-<version>.tar.gz`: deterministic gzip tar
  archives of the package source files.

The index format is:

```json
{
  "format": 1,
  "packages": {
    "velith-text": {
      "name": "velith-text",
      "description": "Small text helpers for Velith: slugify, words, title_case and truncate",
      "license": "MIT",
      "versions": {
        "1.0.0": {
          "archive": "packages/velith-text-1.0.0.tar.gz",
          "checksum": "sha256:...",
          "dependencies": {}
        }
      }
    }
  }
}
```

`dependencies` maps each direct **regular** registry dependency name to its
semver range; dev dependencies are omitted. A pre-release version appears as
a normal key such as `"1.2.0-rc.1"`. `archive` is relative to the registry
folder. `checksum` is the SHA-256 of the archive bytes.

How clients find the registry:

- Inside a checkout of this repository (a parent folder has
  `registry/index.json` and `compiler/package.json`), the CLI uses the local
  `registry/` folder and records the official source id
  `registry+https://github.com/opencodepers/velith`.
- Outside this repository, the CLI reads the official test registry from
  `https://raw.githubusercontent.com/opencodepers/velith/main/registry/`.
- `VELITH_REGISTRY` overrides the registry: set it to a local folder path
  (for tests or a private index) or an `http(s)` URL to a base folder with
  `index.json`. A local folder that is not this repo's official registry
  gets `registry+<absolute folder>` as its source id, so locks from tests
  point at that folder.

### Publishing

`velith publish`:

1. Reads `velith.toml` and requires a saved token from `velith login`. It
   refuses with a clear E0408 message when no token exists and never prints
   or logs the token. Local and remote registries both require the saved
   token.
2. Checks the registry name rule (lowercase letters, digits, `_` and `-`,
   starts with a letter, at most 64 characters), semver version (including
   pre-releases), a license from the allow list (MIT, Apache-2.0,
   BSD-2-Clause, BSD-3-Clause, ISC, Zlib, MPL-2.0, Unlicense, CC0-1.0), and
   that every regular dependency is a registry dependency. Dev dependencies
   are not indexed.
3. Runs `velith test` in the package folder. If any package test fails, or
   the test runner exits non-zero, publish stops with E0408 (message
   `package tests failed`; publish stopped) and writes nothing to the
   registry. A package with no `#[test]` functions passes
   (the test command prints `No tests found.`). `--skip-tests` is an
   emergency escape: it prints
   `warning: skipping package tests (--skip-tests)` and skips this step.
4. Packs source files only, never build output. With `files`, only those
   files/folders plus `velith.toml` are packed. Without `files`, it packs
   `velith.toml`, `README.md`, `LICENSE` and every `.vel` file, skipping
   `dist`, `build`, `out`, `target`, `.git`, `.velith`, `node_modules` and
   hidden paths. The entry file must be inside the archive.
5. Builds a deterministic `.tar.gz` (fixed uid/gid/mtime, sorted paths;
   ustar writer and reader in `compiler/src/pkg/archive.ts`), computes its
   SHA-256 and rejects a version that is already in the index.
6. Records the release:
   - For a local registry folder (including this repository's `registry/`),
     it writes the archive and updates `index.json`. In this repository the
     files are then committed with the repo. This is how the official test
     registry works with no server.
   - For the official remote GitHub registry, it uses the saved token and
     the GitHub Git Data API to commit the archive and updated `index.json`
     to `main` in one commit. The token is never written to any manifest,
     lockfile, archive, registry file, transcript or log.
   - Other remote URLs are read-only for publishing; use a local registry
     checkout or the official GitHub registry.

Honest limits of this registry: it is a git-backed static index, not a
hosted service. There is no upload API, no registry account system, no
server-side review, no signature or moderation, no mirror sync, and no
per-version revocation. Concurrent remote publishes race on `main`; the
losing commit is rejected. Publishing runs the package's own `velith test`
before packing, but does not compile the entry automatically. The test
registry is for trying the workflow and for the shipped example packages; do
not treat it as a security boundary.

## Search and info

`velith search <term>` reads the registry index and prints one line per
matching package (name, latest version, description), case-insensitive over
name and description. `velith info <name>` prints description, license,
source, every version with checksum and dependencies, and a copyable
`velith add <name>@^<latest>` line. Neither command changes files or the
cache.

## Transcript and shipped packages

- `packages/velith-text` (1.0.0): `slugify`, `words`, `title_case`,
  `truncate`.
- `packages/velith-stats` (1.1.0): `total`, `mean`, `median`, `percentile`.
- `examples/packages/report`: a real CLI that depends on both packages
  through a committed `velith.lock` (a version 1 lock from v0.18; v0.25
  reads and migrates it).
- `examples/packages/transcript.txt`: real captured output from v0.18 of
  publishing both packages, adding them to `report`, searching/info,
  deleting `~/.velith/cache`, installing twice (fetch then cache), building
  and running. It predates `velith login` and the package-test step.

## Not built yet

- Foreign sources from pip, npm and cargo (`[foreign]`).
- Mirrors, package signing, install scripts, hosted registry features,
  registry-side checks, multiple versions of one package name in one build.
- Registry accounts, teams or access control beyond the single saved token
  (the registry itself has no account system).
- macOS, Windows and iOS verification remains open; CI workflow pushes are
  blocked by token scope.

## Security

- Every registry archive is checked against its SHA-256 checksum before use;
  lockfile checksums protect path and git packages too.
- Archive extraction rejects absolute paths, `..` traversal and truncated
  files.
- `velith publish` packs only the manifest's source files (never `dist`,
  `build`, `out`, `target`, `.git` or hidden files) and refuses path/git
  regular dependencies.
- The token is saved only at `<VELITH_HOME>/config/credentials` with mode
  `0600` (default `~/.velith/config/credentials`), never in a project, cache
  package file, manifest, lockfile, archive, output or log. `velith publish`
  refuses without a saved token and `velith logout` removes it.
