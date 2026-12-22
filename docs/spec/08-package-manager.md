# 08. Package manager

Status: **implemented in v0.18** (D-0041), building on the v0.13 project
manifest and local path dependencies. Implemented commands: `velith init`,
`velith add <name>[@range]`, `velith install`, `velith update`,
`velith publish`, `velith search <term>`, `velith info <name>`, and
project-mode `velith build`/`run`/`check` that honor `velith.lock`.
The registry is a **git-backed JSON index plus archives, not a hosted
service**. There is no registry server, no account, no fee, and no hosted
storage. Some older planned features below are explicitly marked as not
built.

## Commands

The package manager is part of the `velith` command. It is not a separate
program.

| Command | Job | Status |
| --- | --- | --- |
| `velith init <name>` | Create `velith.toml` and `src/main.vel` | implemented v0.13 |
| `velith add <name>[@<range>]` | Add or update a registry dependency, resolve, update `velith.lock` and report changes | implemented v0.18 |
| `velith install` | Restore every package exactly as written in `velith.lock` into the cache; idempotent | implemented v0.18 |
| `velith update` | Re-resolve from `velith.toml` and rewrite `velith.lock` | implemented v0.18 |
| `velith publish` | Validate, pack source files and record the release in the registry index | implemented v0.18 |
| `velith search <term>` | Search package names and descriptions in the registry index | implemented v0.18 |
| `velith info <name>` | Show versions, checksums, dependencies and an `add` command | implemented v0.18 |
| `velith remove <name>` | Remove a dependency | planned, not built |
| `velith login` | Save a registry token in user config | planned, not built; publish uses `GITHUB_TOKEN` from the environment for the official remote registry |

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
  when the manifest is read (E0407 for a bad range).
- Transitive dependencies come from each dependency's own `velith.toml`
  (path/git) or from the registry index entry (registry packages).

Package names in `velith.toml` use letters, digits, `_` and `-`. Registry
publishing requires the stricter rule below. Because Velith import names do
not allow `-`, a package with `-` in its name is imported with `_` in its
place: package `velith-text` is imported as `import velith_text`. The module
loader checks the exact package name first, then the `_` to `-` form.

> Phase 2 preview only (not built): `[dev-dependencies]` and `[foreign]`
> entries for pip, npm and cargo are not parsed. A manifest that uses them
> gets an E0407 unknown-section error.

## Lockfile: `velith.lock`

`velith.lock` is written by `velith add`, `velith update` and plain
`velith install` (install never rewrites it). Users commit it.

- Every dependency in the build, including path, git, registry and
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
- `lock_hash` is SHA-256 over the lock `version` and every package entry in
  sorted order (name, version, source, checksum, sorted dependencies). It
  catches hand edits and partial merges.
- Entries are written in sorted order with a stable format, so diffs show
  only real changes.
- Package dependencies use one selected version per package name.

Example:

```toml
# Generated by velith. Commit this file.
version = 1
lock_hash = "sha256:..."

[[package]]
name = "velith-text"
version = "1.0.0"
source = "registry+https://github.com/opencodepers/velith"
checksum = "sha256:..."
dependencies = []
```

How the lockfile is enforced:

- `velith build`, `velith run` and `velith check` in project mode validate
  `velith.lock` against `velith.toml` and materialize exactly the locked
  packages (fetching missing cache entries keeps the locked versions and
  checksums).
- Clear E0408 errors stop the build when: the manifest and lockfile
  disagree (missing dependency, changed source or git ref, registry changed,
  locked version outside the manifest range); the root `lock_hash` does not
  match; the lock has an extra unused package or a cycle; a locked
  path/git/registry checksum does not match the content; or a project with
  registry/git dependencies has no `velith.lock` (run `velith update`).
- A project with only path dependencies and no `velith.lock` keeps the v0.13
  behavior and still builds. Running `velith update` writes a lock for it;
  after that, edits to a path dependency are rejected until `velith update`.
- `velith install` reads only `velith.lock` (after checking it against the
  manifest). It never picks a new version. Running it again is idempotent:
  the second run reports all packages as cached and changes no files.

## Versioning

- Versions are strict semver `MAJOR.MINOR.PATCH` (no pre-release or build
  suffix; a publish with `1.0` or `1.0.0-beta` is rejected).
- Requirements: `1.2.3` (exact), `1.2` (>=1.2.0, <1.3.0), `1` (>=1.0.0,
  <2.0.0), `^1.2.3` (>=1.2.3, <2.0.0), `~1.2.3` (>=1.2.3, <1.3.0),
  `>=1.2.0, <2.0.0`, and `*`. Comma or space means AND; `||` means OR.
- A `0.x` version treats the minor number as breaking: `^0.2.3` is
  >=0.2.3, <0.3.0; `^0.0.3` is >=0.0.3, <0.0.4.
- Resolution picks the highest registry version that satisfies all ranges
  and source constraints for that package name. If two packages ask for
  incompatible ranges, the E0408 conflict error names each requester and its
  range. Conflicting sources (for example path and registry for one name)
  and dependency cycles (`dependency cycle: a -> b -> a`) are also clear
  E0408 errors.
- A published version can never be changed or deleted. A mistake gets a new
  version; publishing an existing version is rejected.

## Cache

Fetched packages are stored in the user's home folder, never inside the
project:

- Default root: `~/.velith` (`VELITH_HOME` overrides it for tests and CI).
- `~/.velith/cache/registry/<name>/<version>/`: extracted registry package
  plus a `.velith-checksum` marker. Archives are downloaded from the
  registry and verified against their SHA-256 checksum before extraction.
- `~/.velith/cache/git/<url-hash>/repo.git` (bare mirror) and
  `.../checkouts/<commit>/` (detached checkout of the locked commit).
- Path dependencies are used in place and their content hash is checked
  against the lockfile.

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

`dependencies` maps each direct registry dependency name to its semver
range. `archive` is relative to the registry folder. `checksum` is the
SHA-256 of the archive bytes.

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

1. Reads `velith.toml`, checks the registry name rule (lowercase letters,
   digits, `_` and `-`, starts with a letter, at most 64 characters), strict
   semver version, a license from the allow list (MIT, Apache-2.0,
   BSD-2-Clause, BSD-3-Clause, ISC, Zlib, MPL-2.0, Unlicense, CC0-1.0), and
   that every dependency is a registry dependency.
2. Packs source files only, never build output. With `files`, only those
   files/folders plus `velith.toml` are packed. Without `files`, it packs
   `velith.toml`, `README.md`, `LICENSE` and every `.vel` file, skipping
   `dist`, `build`, `out`, `target`, `.git`, `.velith`, `node_modules` and
   hidden paths. The entry file must be inside the archive.
3. Builds a deterministic `.tar.gz` (fixed uid/gid/mtime, sorted paths;
   ustar writer and reader in `compiler/src/pkg/archive.ts`), computes its
   SHA-256 and rejects a version that is already in the index.
4. Records the release:
   - For a local registry folder (including this repository's `registry/`),
     it writes the archive and updates `index.json`. In this repository the
     files are then committed with the repo. This is how the official test
     registry works with no token and no server.
   - For the official remote GitHub registry, it uses `GITHUB_TOKEN` and the
     GitHub Git Data API to commit the archive and updated `index.json` to
     `main` in one commit. No token is written to any file, lockfile,
     transcript or log.
   - Other remote URLs are read-only for publishing; use a local registry
     checkout or the official GitHub registry.

Honest limits of this registry: it is a git-backed static index, not a
hosted service. There is no upload API, no account system, no server-side
review, no signature or moderation, no mirror sync, and no per-version
revocation. Concurrent remote publishes race on `main`; the losing commit is
rejected. Publishing validates metadata and packing, but does **not** run
the package tests or compile its entry automatically. The test registry is
for trying the workflow and for the shipped example packages; do not treat
it as a security boundary.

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
  through a committed `velith.lock`.
- `examples/packages/transcript.txt`: real captured output of publishing
  both packages, adding them to `report`, searching/info, deleting
  `~/.velith/cache`, installing twice (fetch then cache), building and
  running.

## Not built yet (planned)

- `velith remove`, `velith login`, `[dev-dependencies]` and lockfile v1
  package removal flows.
- Foreign sources from pip, npm and cargo (`[foreign]`).
- Mirrors, package signing, hosted registry features, registry-side checks,
  pre-release versions, multiple versions of one package name in one build,
  and install scripts.
- A browsable live page over the index (`docs/packages.html`) reads the same
  `registry/index.json`.

## Security

- Every registry archive is checked against its SHA-256 checksum before use;
  lockfile checksums protect path and git packages too.
- Archive extraction rejects absolute paths, `..` traversal and truncated
  files.
- `velith publish` packs only the manifest's source files (never `dist`,
  `build`, `out`, `target`, `.git` or hidden files) and refuses path/git
  dependencies.
- The token is read from the environment for remote publish only and is
  never stored in the project, cache, manifest, lockfile or transcript.
