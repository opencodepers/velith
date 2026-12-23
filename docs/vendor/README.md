# Vendored Primer packages

The Velith public site under `docs/` loads Primer from this folder. GitHub
Pages serves these files as static assets: there is no build step at page load
and no runtime CDN.

| Package | Exact version | Licence | Files |
| --- | --- | --- | --- |
| `@primer/primitives` | 11.10.1 | MIT, `LICENSE.primer-primitives` | `primer-primitives.css` (base + functional + light + dark), `primer-primitives-light.css`, `primer-primitives-dark.css` |
| `@primer/css` | 22.3.5 | MIT, `LICENSE.primer-css` | `primer.css` (base, utilities, layout primitives) |
| `@primer/view-components` | 0.54.0 | MIT, `LICENSE.primer-view-components` | `primer-view-components.css` (Box, Button, Label, Counter, ActionList, TimelineItem, Subhead, flash, blankslate, breadcrumb, Layout and other component rules) |
| `@primer/octicons` | 19.44.0 | MIT, `octicons/LICENSE` | 40 selected `octicons/*-16.svg` files and one local sprite, `octicons/octicons-sprite.svg` |

## Why four packages

`@primer/css` 22.3.5 is the current official CSS bundle, but its 22.0.0 release
moved component rules out of the main bundle. The site therefore also vendors
the official `@primer/view-components` CSS package for the Primer component
classes: `.Box`, `.Button`, `.Label`, `.Counter`, `.ActionListWrap` /
`.ActionListContent` / `.ActionListItem`, `.TimelineItem`, `.Subhead`,
`.flash`, `.blankslate`, `.breadcrumb-item` and `.Layout*`.

`@primer/primitives` supplies every colour, type, space, radius, motion and
shadow token. The theme selectors match Primer's attributes:
`[data-color-mode="light"][data-light-theme="light"]` and
`[data-color-mode="dark"][data-dark-theme="dark"]`.

## Exact pins and rebuild

The four packages are pinned exactly in `compiler/package.json`
`devDependencies`:

```json
"@primer/css": "22.3.5",
"@primer/octicons": "19.44.0",
"@primer/primitives": "11.10.1",
"@primer/view-components": "0.54.0"
```

After `cd compiler && npm install`, rebuild this folder from the repository
root:

```sh
node docs/vendor/build_vendor.mjs
```

`build_vendor.mjs` reads `compiler/node_modules/@primer/*` and regenerates all
CSS files, licences, icon SVGs and the sprite.

## Component name to CSS class

Primer's React package uses names such as `CounterLabel`, `Timeline`, `NavList`,
`Breadcrumb`, `Heading`, `Text` and `Table`; Primer's static CSS uses classes
and element wrappers. The site maps them as follows:

| Primer component | Static Primer CSS used here |
| --- | --- |
| Box | `.Box`, `.Box-header`, `.Box-body`, `.Box-row`, `.Box-footer` |
| Button | `.Button`, `.Button--primary`, `.Button--secondary`, `.Button--danger`, `.Button--invisible`, `.Button--small` |
| Label | `.Label`, `.Label--secondary`, `.Label--accent`, `.Label--success`, `.Label--attention`, `.Label--danger` |
| CounterLabel | `.Counter`, `.Counter--primary`, `.Counter--secondary` |
| Timeline | `.TimelineItem`, `.TimelineItem-badge`, `.TimelineItem-body` |
| NavList | `.NavList` wrapper around Primer ActionList markup (`.ActionListWrap`, `.ActionListContent`, `.ActionListItem`, `.ActionListItem-label`) |
| ActionList | `.ActionListWrap`, `.ActionListContent`, `.ActionListItem`, `.ActionListItem-label`, `.ActionListItem-description` |
| Breadcrumb | `.breadcrumb`, `.breadcrumb-item`, `.breadcrumb-item-selected` |
| Subhead | `.Subhead`, `.Subhead-heading`, `.Subhead-description`, `.Subhead-actions` |
| Heading / Text | heading utilities (`.h2`, …) and text utilities (`.text-small`, `.color-fg-muted`, `.text-bold`) with Primer tokens |
| Flash | `.flash`, `.flash-success`, `.flash-warn`, `.flash-error` |
| Blankslate | `.blankslate`, `.blankslate-icon`, `.blankslate-heading`, `.blankslate-description`, `.blankslate-action` |
| Table | `.markdown-body table` inside a scrolling `.table-wrap`; `.TableObject` for table-like layout |
| Layout and utilities | `.Layout`, `.Layout-main`, `.Layout-sidebar`, `.container-xl`, `.d-flex`, `.flex-items-center`, `.flex-justify-between` |
| Octicons | `.octicon` SVG elements referencing `octicons/octicons-sprite.svg#<name>` |

See `docs/spec/39-primer.md` for the full rebuild rules and `docs/style.css`
for the thin layout layer that uses only Primer tokens.
