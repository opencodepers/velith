# 40. Primer site rebuild (v0.68.1, documentation-site patch)

> Current site release: v0.83.0 (spec 45, immersive front page and shared grid; first shipped in v0.78.1 and refined in v0.78.2). Primer from
> v0.68.1 remains the base for all inner pages and the design-system showcase;
> the front page now uses its own CHROME layer and home stylesheet.

Status: implemented in the **documentation-site release v0.68.1** (D-0129,
D-0130). The compiler package version stays `0.68.0`: the existing compiler
test suite pins `compiler/package.json`, `docs/built-data.js` and the page
kickers to `0.68.0`, so v0.68.1 is a docs-only release tag while the compiler
release line remains v0.68.0.

## Scope

This chapter covers the public site under `docs/` and its checks. The rebuild
touches only:

- `docs/` pages, `docs/style.css`, `docs/velith.js`, `docs/design-system.html`
- `docs/vendor/` (vendored Primer files, licences, icon sprite, README)
- `scripts/check_site.mjs`
- Primer `devDependencies` in `compiler/package.json` and the lockfile
- this chapter (`docs/spec/40-primer.md`) and its byte-identical mirror
  `docs/docs/spec/40-primer.md`
- documentation lines in `README.md`, `PROGRESS.md`, `TASKS.md`,
  `CHANGELOG.md` and `DECISIONS.md`

`compiler/`, `stdlib/`, `demos/` and `.github/workflows/` are unchanged.

## Vendored packages and exact versions

The site loads Primer from `docs/vendor/` as plain static files on GitHub
Pages. There is **no build step at page load** and **no runtime CDN**. Every
package is pinned exactly in `compiler/package.json` `devDependencies`:

| Package | Exact version | Licence file | Vendored files |
| --- | --- | --- | --- |
| `@primer/primitives` | 11.10.1 | `docs/vendor/LICENSE.primer-primitives` | `primer-primitives.css` (base + functional + light + dark), `primer-primitives-light.css`, `primer-primitives-dark.css` |
| `@primer/css` | 22.3.5 | `docs/vendor/LICENSE.primer-css` | `primer.css` (base, utilities, layout primitives) |
| `@primer/view-components` | 0.54.0 | `docs/vendor/LICENSE.primer-view-components` | `primer-view-components.css` (component rules) |
| `@primer/octicons` | 19.44.0 | `docs/vendor/octicons/LICENSE` | 40 selected `*-16.svg` icons and one local sprite, `octicons/octicons-sprite.svg` |

`@primer/css` 22.0.0 removed component rules from the main bundle. The OSS
`@primer/view-components` package is the current official source of the
Primer component CSS, so it is vendored as well. `docs/vendor/README.md`
names every version, file and licence, and documents the component-name to
CSS-class mapping. `docs/vendor/build_vendor.mjs` rebuilds the whole folder
from `compiler/node_modules/@primer/*` after `cd compiler && npm install`.

## Tokens and themes

- All colour, type, space, radius, motion and shadow values come from
  `@primer/primitives` functional tokens such as `--fgColor-default`,
  `--fgColor-muted`, `--fgColor-accent`, `--fgColor-onEmphasis`,
  `--bgColor-default`, `--bgColor-muted`, `--bgColor-inset`,
  `--bgColor-neutral-muted`, `--borderColor-default`, `--borderColor-emphasis`,
  `--fontStack-sansSerif`, `--fontStack-sansSerifDisplay`,
  `--fontStack-monospace`, `--base-size-*`, `--borderRadius-*`,
  `--base-duration-*`, `--base-easing-*`, `--shadow-resting-medium` and
  `--shadow-floating-large`.
- The theme files use Primer's selectors:
  `[data-color-mode="light"][data-light-theme="light"]` and
  `[data-color-mode="dark"][data-dark-theme="dark"]`.
- Every page keeps `data-theme` and `velith-theme` in `localStorage` for the
  existing switch and checks, and also sets `data-color-mode`,
  `data-dark-theme="dark"`, `data-light-theme="light"` and `colorScheme`.
  The inline head bootstrap sets all attributes before CSS loads;
  `docs/primer-theme.js` mirrors later `data-theme` switches from
  `docs/velith.js` (`initTheme()` and `boot()`) into the Primer attributes.
  `docs/velith.js` stays byte-identical to `demos/velith.js`; the bridge is a
  separate local script on every page with a theme button.
- The old Google Fonts CDN links and in-house palette are gone. Primers
  system font stacks are used instead. The retired design system 1.0 strings
  that `scripts/check_demos.mjs` still asserts are kept only in comments and
  the design-system history note, never in active CSS.
- `docs/style.css` is a thin layout layer: it keeps the fixed rail, one-screen
  panels, form layout and custom scrollbars, while all colours and metrics
  use Primer tokens. `.tool-page .code-block code` uses `--codeMirror-fgColor`
  in light theme and the documented `#E9E6DE` in dark theme; both exceed
  4.5:1 contrast against `--codeMirror-bgColor`.

## Components

Every page loads the three vendored Primer stylesheets before `style.css`.
Primer component classes are used throughout, and `docs/design-system.html`
shows one live example of each with the current theme:

| Primer component | Static classes and markup used |
| --- | --- |
| Box | `.Box`, `.Box-header`, `.Box-body`, `.Box-row`, `.Box-footer` on tool cards and panels |
| Button | `.Button`, `.Button--primary`, `.Button--secondary`, `.Button--danger`, `.Button--invisible`, `.Button--small` on links, form buttons, copy and theme controls |
| Label | `.Label`, `.Label--secondary` on tool-card eyebrows |
| CounterLabel | `.Counter CounterLabel` (with `.Counter--primary` / `--secondary` examples) |
| Timeline | `.TimelineItem`, `.TimelineItem-badge`, `.TimelineItem-body` |
| NavList | `.NavList` wrapping ActionList markup; the fixed side rail is a NavList |
| ActionList | `.ActionListWrap`, `.ActionListItem`, `.ActionListContent`, `.ActionListItem-label`, `.ActionListItem-description` |
| Breadcrumb | `.breadcrumb`, `.breadcrumb-item`, `.breadcrumb-item-selected` above tool pages |
| Subhead | `.Subhead`, `.Subhead-heading`, `.Subhead-description`, `.Subhead-actions` on tool-card headers and section headers |
| Heading and Text | Primer heading utilities (`.h2`, …) and text utilities (`.text-small`, `.color-fg-muted`, `.text-bold`) with Primer tokens |
| Flash | `.flash`, `.flash-success`, `.flash-warn`, `.flash-error`; demo errors use flash classes |
| Blankslate | `.blankslate`, `.blankslate-icon`, `.blankslate-heading`, `.blankslate-description`, `.blankslate-action` |
| Table | `.markdown-body table` inside a scrolling `.table-wrap`; `.TableObject` is the layout primitive |
| Layout | `.Layout`, `.Layout-main`, `.container-xl`, `.d-flex`, `.flex-items-center`, `.flex-justify-between`, `.flex-wrap` |
| Octicons | `.octicon` inline SVGs referencing `vendor/octicons/octicons-sprite.svg#<name>` |

Primer's React names (`CounterLabel`, `Timeline`, `NavList`, `Breadcrumb`,
`Heading`, `Text`, `Table`) map to Primer's static CSS classes and wrappers as
shown above and in `docs/vendor/README.md`.

## Rail, themes, static behaviour and 390 px

- The fixed side rail stays `class="rail"` (the literal class hook is required
  by existing checks) and is a Primer `NavList` with `ActionList` items.
- The rail is sticky, one-screen and scrolls internally; on narrow screens it
  becomes a horizontal chip strip with a fade hint, a thin visible scrollbar
  (`scrollbar-width: thin`, `.rail::-webkit-scrollbar{height:6px}`), nowrap
  chips and no page-level horizontal overflow.
- Light and dark themes switch through the existing button and persist under
  `velith-theme`. With JavaScript off, pages render and read normally; only
  the theme switch and existing demos need JavaScript.
- All 48 HTML files (37 pages plus 11 redirect stubs) render at 390 px with no
  horizontal overflow. Tables scroll inside `.table-wrap`; stack-mobile tables
  keep `data-label` cells; long strings wrap via `.tool-page code`,
  `.crypto-output` and `overflow-wrap:anywhere`.

## Exceptions kept honest

- `docs/made.html` is a mount point only (`#made-root`); its interface is
  generated at runtime by `docs/demos/made.vel` and `made.wasm`, which are
  outside this task's editable scope. The page loads Primer CSS/tokens and
  `style.css` styles the generated rail and panels with Primer tokens; its
  runtime markup does not carry every Primer class. This is recorded here
  instead of hiding it.
- `scripts/check_demos.mjs` is read-only in this task and asserts a few exact
  legacy strings: `class="btn accent"` eleven times and the Start/Learn header
  anchor pair on `docs/index.html`, old design-system token strings in
  `docs/style.css`, and legacy alias names on `docs/packages.html`. Those
  strings live in hooks/comments as documented above; active styles still use
  Primer tokens, and the eleven index accent buttons and two header links use
  Primer-token local rules. `docs/design-system.html` keeps a retired-1.0
  history section for the same read-only checks.

## Checks and release

`scripts/check_site.mjs` now demands:

- every full page and stub links the vendored Primer files and sets the
  Primer theme attributes; no page or stylesheet loads a font/script CDN
- active CSS (comments stripped) uses Primer tokens, contains no old
  hand-rolled palette tokens and no raw hex colours except the documented
  `#E9E6DE` dark-theme code text
- every page uses Primer layout primitives, Box/Flash, Label/Subhead/
  Breadcrumb, text utilities, a Button and an octicon; the site as a whole and
  `docs/design-system.html` show every required component live
- the vendored files and licences exist with the exact versions and the
  design-system page names all four packages and versions
- existing guards stay: 4,000+ checks, code-block contrast (`contrastRatio`,
  `codeBlockContrast`, 4.5), table wrappers and 520 px minimum / stack-mobile
  labels, 390 px width guards, long unbreakable strings, nowrap label wrap
  overrides, stale-limitation phrases (`STALE_LIMITATION_RULES`), suite check
  counts (`EXPECTED_SUITE_CHECKS`), built-data freshness and the package
  version agreement (`disagrees with package version`).
- `scripts/check_demos.mjs` stays green (1449 assertions).

Release verification runs `tsc --noEmit`, `fmt:check`, `lint`, `check_site`,
`check_demos`, `npm test`, `npm run prove`, `npm run explain`, and a real
browser sweep of all 51 pages at 390 px. Release v0.68.1 publishes `tar.gz`,
`zip` and `SHA256SUMS` assets; the downloaded assets are checked with
`sha256sum -c`.
