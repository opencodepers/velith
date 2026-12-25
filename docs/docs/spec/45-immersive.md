# 45. Immersive front page — Beyond the Syntax (v0.78.2, documentation-site release)

Status: implemented in the **documentation-site release v0.78.2** as
`docs/spec/45-immersive.md`, then merged into the v0.79.0 release (compiler
package `0.79.0`, docs site release constant `0.79.0`). The Primer baseline
from v0.68.1 (spec 40) stays in place on every inner page. v0.78.1 shipped
the first version of this page; v0.78.2 adds one accent colour, staged black
showcases, one shared grid, a cheaper hero and a phone composition of its own.
v0.79.0 adds the fourth real studio scene (Slow orbit) to the showcase and
re-measures the live hero on 2026-12-25. The same day's hero pass closes the
two partial references: a glass body and shards with physical refraction and
ground caustics (ref-01), and coloured haze inside the 3D scene (ref-05);
section 45.10 records the reference audit. v0.80.0 adds one version source
(`docs/site-version.js`) for every printed version label and the Phase 6
accessibility slice recorded in section 45.11.

## 45.1 Brief and scope

The front page is one continuous scroll in a black-chrome design language:
lit metal, deep black, sharp plates, no rounded-card grids, no purple glow,
no stock images and no third-party CDNs. Only site files change: `docs/`,
its assets and scripts, `scripts/check_site.mjs`, specs, and release notes.
The language, compiler and demos are not touched.

## 45.2 Palette and type

| Token | Value | Use |
| --- | --- | --- |
| Void Black | `#08090B` | page and hero base |
| Graphite | `#17191E` | raised plates, code windows |
| Dark Steel | `#292D34` | rules, controls, scrollbar thumb |
| Titanium | `#B9BEC8` | secondary copy, labels, hairlines |
| Ice White | `#F1F3F7` | display type, primary actions |
| Hot Pink accent | `#FF5C9A` | one accent per screen: the hero period, each section number, each "The detail" label and the inner-page kicker rule |

The rest of the page stays chrome. The accent never fills a panel, a button
or a heading; it marks one small thing at a time.

Display type is Space Grotesk, body type is Inter and code is JetBrains Mono.
All three are self-hosted with variable WOFF2 files under
`docs/assets/fonts/` together with their OFL licence texts. No page loads
Google Fonts or any other font CDN.

## 45.3 Home structure

`docs/index.html` has no Primer stylesheet. It loads `home.css`, the
self-hosted `vendor/lenis.min.js`, `home-data.js`, `velith.js`,
`home-core.js`, `home-pg.js` and the module `home-hero.js`.

The page has nine sections in brief order:

| # | id | Content |
| --- | --- | --- |
| 01 | `top` | full-screen hero: 3D chrome sculpture with a glass body and shards, caustic light on the plinth, coloured haze in the scene, VELITH wordmark with a hot-pink period, "Beyond the Syntax", actions, scroll hint |
| 02 | `philosophy` | "Built for what comes next." — performance, expressiveness, versatility |
| 03 | `language` | "A new way to think about code." — code window with tabs, highlighting, copy and run |
| 04 | `architecture` | "Engineered from the inside out." — compiler, types, C, Wasm, runtime, proofs |
| 05 | `ecosystem` | "More than a language." — real pages, tools and packages |
| 06 | `playground` | "Experience the language." — real compiler in the browser, followed by the staged Lab annex |
| 07 | `showcase` | "Built with Velith." — Velith Sheets, five black stages (four real studio loops and Ember tide) with captions and craft details, and the chat app |
| 08 | `start` | "Your next project starts here." — install, create, run, docs |
| 09 | `next` | "The next chapter is yours to write." — final actions and footer |

The footer statement is "Velith — The language of what's next."

## 45.4 Hero sculpture

Desktop renders a Three.js 0.170.0 scene from the vendored
`docs/vendor/three.module.min.js` (MIT licence in `LICENSE.three`). It is a
chrome halo, a graphite monolith, a plinth and slabs over a dark floor.

The scene responds to pointer and scroll. The chrome halo and inlay reflect a
six-face canvas cube map through Phong materials; the plinth and slabs are
Phong and the floor and light bars are unlit. A faceted glass body and five
instanced glass shards use `MeshPhysicalMaterial` (ior 1.5, roughness 0.05)
with `onBeforeCompile`: they replace Three's built-in transmission pass with a
small screen-space refraction target (0.22 scale, refreshed every 10 frames
from layer 1) and two studio highlights, and they drop the unused physical
light chunks. An additive `ShaderMaterial` on a 2.86-radius, 40-segment circle
above the plinth draws a caustic light pattern from two beating sine webs.
Coloured haze lives inside the scene: a compact additive vertex-alpha glow
mesh (8 × 4, layer 1) behind the sculpture, a coloured `FogExp2(0x27364d,
0.06)` and dark blue `scene.background` `0x0a0d14`; no CSS gradient supplies
the haze. The built-in Three transmission pass measured 16 fps at pixel ratio
0.4219 and was not used. The scene is deliberately cheap: one directional
light (no hemisphere or rim light), no antialiasing, no tone mapping (the
page has no post-processing passes), a 14 × 52 torus for the halo, a 6 × 34
torus for the second ring, an 18-segment plinth (13 for the second tier), four
instanced slabs (no ceiling slab), four instanced light rods and 120 dust
points.

The pixel ratio starts at up to 1 and drops by 25% steps to a 0.5625 floor
only after two consecutive 12-frame windows average over 23.5 ms, so the
measured 0.5625 ratio holds at 1440 px. The loop stops when the hero is
off-screen or the tab is hidden, resumes on return, and a lost WebGL context
falls back to the still image.

Phones and narrow screens (<= 820 px), coarse pointers, reduced-motion users
and failed WebGL get a still render of the same sculpture. Desktop uses
`docs/assets/hero-sculpture.webp`. At 820 px and below a `<picture>` source
delivers `docs/assets/hero-sculpture-390.webp`, a real 780 × 1688 render of
the same scene from a tall camera: the halo sits in the upper half and the
wordmark overlays the dark lower half. It is a composed phone frame, not a
crop of the desktop image, and it is the only hero image loaded on a phone.

The full-screen shade over the hero is one gradient layer and the ghost hero
button has no backdrop blur; both choices cut compositing cost over the live
canvas.

## 45.5 Motion and accessibility

`home-core.js` drives smooth scroll with Lenis 1.1.18 (`vendor/lenis.min.js`,
MIT licence in `LICENSE.lenis`) only when Lenis exists and the user does not
prefer reduced motion. The same guard disables reveals, the custom cursor
and magnetic pointer effects, and `home.css` turns off transitions and
animations under `@media (prefers-reduced-motion:reduce)`.

The staged studio clips use `<video muted loop playsinline preload="none">`
with a poster frame and `data-src`. `home-core.js` sets the source, plays a
clip only while it is near the viewport and pauses it when it leaves; with
reduced motion it never starts, so the poster stays.

Keyboard users get a skip link to `#main`, a visible `:focus-visible` ring on
every control, real buttons with `type`, alt text on every content image and
a decorative empty alt on the poster. Scrollbars are custom on the page and
inside code windows. The mobile menu sets `aria-expanded` and
`aria-hidden`, traps nothing and closes when a link is chosen.

## 45.6 Real code, real playground, preserved Lab

`home-data.js` holds sources copied from real repository files:
`examples/hello.vel`, `examples/catalog.vel`, `examples/playground/errors.vel`,
`examples/playground/collections.vel` and `examples/playground/json.vel`.
The code window highlights those sources and can send one to the playground.

`home-pg.js` lazy-loads the real compiler bundle `playground-compiler.js`
(the same TypeScript compiler built for the existing playground) and calls
`VelithPlayground.compileProject`, then runs the produced Wasm through
`Velith.instantiate` and `program.run("main")`. Errors, timing, line count,
Wasm size and output all come from that run. Nothing on the page fakes
execution.

The eleven earlier Lab Wasm demos stay on the page inside
`<details class="lab-annex" id="lab">` at the end of section 06. Every panel
keeps its real `demos/<name>.wasm` and `demos/<name>.vel` pair, the old
`<name>.html` redirect stubs still land on `index.html#<name>`, and
`home-core.js` opens the annex and selects that panel before calling
`Velith.boot()`.

Lab panels now sit on a black stage at scale. Each panel opens with a
`lab-plate` caption: the stage number and demo name, plus the real
`demos/<name>.vel` line count and Wasm byte size. A "The detail" paragraph
states the craft in that demo. The stage fills the panel width, the output is
set large, and the code plate sits below it. The demo controls, the 11
buttons, the 11 forms and their Wasm files do not change.

## 45.7 Inner pages

Every existing inner page keeps its Primer stylesheets, header, theme control
and route. `docs/style.css` gains a "VELITH FRONTAGE" layer after the legacy
base rules: the new fonts, palette tokens mapped onto Primer functional
tokens, flat plates, sharp buttons, dark code blocks, numbered rails and
editorial art-page blocks. The home page deliberately shares none of Primer's
CSS, so its look does not depend on Primer overrides.

v0.78.2 makes the grid shared. Home, the 37 shared inner tool pages and the
five custom inner layouts (`start`, `learn`, `built`, `sheets`, `design-
system`) use the same side gutter (`--gutter` / `--vel-gutter`, 20 px to
64 px), column gap (`--col-gap` / `--vel-col-gap`, 16 px to 32 px), 1480 px
maximum, 8 px baseline and 64 px top bar height; editorial tool pages use
48 px top and 80 px bottom spacing. The fixed-height `start`, `learn` and
`sheets` apps keep their internally scrolling panels and take the same side
gutter; the studio page keeps its 1360 px two-column workbench shell and the
same side gutter. Home sections also show faint 12-column guides. The
hot-pink accent appears on inner pages as the short rule before the kicker.
Primer remains the control layer on inner pages. The spec pages under
`/spec/` are plain markdown files with no stylesheet, served as text.

## 45.8 Showcase stages

Section 07 stages real work on black at scale. The four studio scenes use
the committed WebM loops `assets/studio-sunset-loop.webm`,
`assets/studio-rain-loop.webm`, `assets/studio-ember-loop.webm` and
`assets/studio-orbit-loop.webm` (VP9, 615 × 380 px; Sunset crystal and Warm
ember ring are 240 fixed-step frames at 8 s, Cold night rain is 239 frames at
7.94 s and Slow orbit is 238 frames at 7.94 s). Their posters
`assets/stage-sunset-poster.webp`, `stage-rain-poster.webp`,
`stage-ember-poster.webp` and `stage-orbit-poster.webp` are frames extracted
from those same WebM files (the first frame is black by design). The Ember
tide stage is the fifth black stage and uses the real
`assets/showcase-tide.webp` render.

Each stage has a caption that says what the scene is, a "The detail" case
built from real numbers (frame count, byte size, proved fixed-point sampler)
and a tiny scale line. The real numbers shown are 240 frames at 30 fps,
615 × 380 px, 1,062,140 bytes for Sunset crystal, 1,663,491 bytes for Cold
night rain, 791,188 bytes for Warm ember ring, and 238 frames, 7.94 s,
814,360 bytes for Slow orbit. No number is invented.

## 45.9 Verification and guards

`scripts/check_site.mjs` treats `index.html` as its own page type: nine
sections in order, the required copy, hero actions, real compiler wiring,
still-poster fallback (desktop and 390 px phone source), reduced-motion
guards, palette allowlist with Hot Pink `#FF5C9A`, self-hosted fonts,
accessible controls and images, five showcase stages, eleven Lab panels with
present Wasm and source files, real Lab plates and craft cases, and
`home-data.js` sources byte-matched against the repository files. It also
requires the palette values, grid tokens and self-hosted fonts in `home.css`,
the glass refraction material, caustic shader and in-scene haze wiring in
`home-hero.js`, the 0.5625 DPR floor, the frontage assets and licences, this
spec with its mirror, and pins the site release constant to `0.79.0`.

Browser checks at 1440, 1024 and 390 px confirm the hero renders live on
desktop, the phone poster shows on a phone, no page scrolls sideways, the real
playground compiles and runs the repository examples, code tabs/copy, the
architecture layers, the mobile menu, the staged clips and the Lab demos work
with no console errors. The hero canvas reveals on desktop with `is-on` and
opacity 1 while the poster is removed. With the hero scrolled off screen the
loop reports paused and resumes at the top.

Measured in the same streamed preview browser on the live site on 2026-12-25
(compiler and site release v0.79.0, which carries the v0.78.2 hero): v0.78.1
ran 19–21 fps at pixel ratio 0.55. Before this hero pass, repeated eight-sample
1.7 s runs at 1440 px read 51–60 fps at pixel ratio 0.5625: the first run read
60, 60, 60, 51, 55, 60, 55 and 55 fps, and the post-patch run read 60, 60, 60,
60, 60, 60, 60 and 55 fps (seven of eight at 60). After the glass, caustics and
haze landed, the final live eight-sample 1.7 s run at 1440 px read 60 fps on
all eight samples at pixel ratio 0.5625 (60, 60, 60, 60, 60, 60, 60, 60) with
no console errors, and a 1024 px run read 60 fps on all three samples at 0.5625. Earlier runs while the custom refraction target, additive haze and
caustic pass were tuned read 45–60 fps at 0.5625 in the shared software
renderer; the floor is now 0.5625, so the loop does not drop to the 0.4219
step anymore. At 390 px the canvas stays dark (opacity 0) and the phone poster
`assets/hero-sculpture-390.webp` shows with no sideways scroll.
A hardware-GPU measure at pixel ratio 1 was
not available in this environment.

## 45.10 Reference audit (2026-12-25, after glass, caustics and haze)

| Ref | Reference element | Before | After | Evidence |
| --- | --- | --- | --- | --- |
| ref-01 | Product-lit 3D: glass and caustic light on the ground plate | Partly: chrome metal only | Full match | Faceted glass body and five instanced glass shards use `MeshPhysicalMaterial` (ior 1.5) with a screen-space refraction target of the scene behind them and two studio highlights; an additive caustic `ShaderMaterial` draws moving light webs on the plinth top; final live run read 60 fps on all eight samples at pixel ratio 0.5625. |
| ref-02 | Brutalist display type: heavy caps, thin rules, tiny tracked labels, one hot-pink accent | Full match | Full match | VELITH wordmark and oversized section headings in Space Grotesk, hairline rules and tiny tracked labels, Hot Pink `#FF5C9A` once per screen. |
| ref-03 | Swiss grid: 12 columns, shared gutters, strong left alignment | Full match | Full match | Shared grid tokens (`--gutter`, `--col-gap`, 1480 px maximum, 8 px base) on home and inner pages; 63.36 px gutter at 1440 px and 20 px at 390 px; spec pages stay raw markdown. |
| ref-04 | Black stage, pink detail labels, tiny scale lines | Full match | Full match | Five staged black showcase clips and Lab plates, Hot Pink detail labels, tiny scale lines (frame count, size, bytes). |
| ref-05 | Full-bleed 3D landscape with the title inside the atmosphere | Partly: flat black stage, no coloured haze | Full match | Coloured haze lives inside the WebGL scene: a compact additive cyan-pink vertex-alpha glow mesh behind the sculpture, coloured `FogExp2(0x27364d, 0.06)` and dark blue background; the title and actions sit over the live scene; no CSS haze overlay. |

## 45.11 Accessibility and keyboard verification (2026-12-25, v0.80.0 site slice)

This is a verifiable slice of the Phase 6 accessibility item, not a claim that
the whole product is audited. Checked on the live site (1440, 1024 and 390 px)
with Playwright keyboard and DOM checks and guarded statically by
`scripts/check_site.mjs`.

| Area | What was checked | How and result |
| --- | --- | --- |
| Version labels, one source | Home wordmark, hero meta line, mobile menu, footer and install line; inner-page kickers and meta badges; built and studio-gallery version labels; site frontage release labels | `docs/site-version.js` holds VERSION 0.83.0 and SITE_RELEASE 0.83.0 (the Site label moved from v0.78.2 to v0.83.0 in the v0.83.0 docs update so every current release label reads v0.83.0). 54 printed labels carry `data-velith-version`; the page script writes each label from that source at load and the static text is the same fallback. `check_site` checks every marked label and every kicker against the source, checks the source against `compiler/package.json`, `docs/built-data.js`, `studio-gallery-data.js` and `SITE_RELEASE`, and fails if two printed labels on one page disagree. Live home reads `Velith / v0.83.0`, `v0.83.0 · Native C + WebAssembly` and `Velith v0.83.0 · Site v0.83.0` at 1440, 1024 and 390 px. Historical prose (for example "What works in v0.75.0") keeps its historical version. |
| Keyboard focus order and rings | Home nav, hero actions, playground and every Lab control; mobile menu | Playwright Tab runs at 1440 and 390 px: skip link → logo → nav links (or Menu on 390) → Run Velith → Explore Velith → View on GitHub → scroll hint → sections. Every focus stop shows a solid 2 px Ice White outline on dark (`#F1F3F7` on `#08090B`, 17.93:1). Playground: Example select, Run, source editor and output log are focusable and named. Lab: summary, 11 demo buttons, source/share links, both inputs, select, Calculate, Reset, source link and copy are reachable and each shows the ring (21 controls). The 390 px menu is a labelled modal dialog (`role="dialog"`, `aria-modal="true"`); opening moves focus to Close, the header, main and footer are `inert`, Tab and Shift+Tab stay inside the menu, and Escape closes it and returns focus to Menu. |
| Landmarks and heading order | Home and inner pages | Static guard checks every page that has a `<main>` (44 pages; Wasm redirect stubs load the home Lab): one `main#main`, a banner header, a contentinfo footer, a nav landmark and a skip link whose target exists. It also requires one `h1` and no heading-level jump. Fixed in this pass: `start.html` had six `h1`s (five later panel titles, 2–6, are now `h2` under one `h1`); `sheets.html` top links are now a `nav` landmark. Live DOM audit at 1440 px covered home, ws, start, learn, sheets, playground, studio, built, made, design-system, motion and gl: one `main#main`, one visible `h1`, no heading skips, header, footer, nav where the layout has one, and skip links present. |
| Images and canvas | Every image and every visible canvas | Static guard requires `alt` on every `<img>` and `aria-hidden`, `role` or `aria-label` on every `<canvas>`. Live audit found no image without alt text and no unmarked canvas. This pass added `aria-hidden="true"` directly to `#hero-canvas`; the poster has `alt=""` and its decorative `.hero-stage` wrapper carries `aria-hidden="true"`. Other canvases (studio, motion, tide, gl, glfield, anim, orbit, flow) carry their own labels or decorative marks. |
| Phone poster and screen readers | The 390 px poster path must not hide page content | Live check at 390 px: canvas opacity 0, poster `assets/hero-sculpture-390.webp` opacity 1, no sideways scroll; the `h1`, hero buttons, nav and main are outside every `aria-hidden` ancestor. `check_site` guards that the decorative hero stage does not wrap the heading, hero actions or main, and that the mobile menu is a dialog. A real screen-reader program (NVDA, VoiceOver) was not available in this environment. |
| Accent contrast | Hot Pink `#FF5C9A` and the main palette against their backgrounds | WCAG relative-luminance calculation in `check_site`: Hot Pink on Void Black 6.88:1, on Graphite 6.07:1, on Dark Steel 4.77:1, on Ink 6.71:1 (all at least 4.5:1 for normal text). Ice White on Void 17.93:1; Titanium on Void 10.68:1; Void on Ice 17.93:1; inner focus ring 17.93:1 in dark theme and 17.15:1 in light theme. Solid Lab buttons pair Void ink with Ice White, not pink on a light fill. Pink stays a home-page text and detail accent on dark backgrounds; it is not used as text on light backgrounds. |
| Reduced motion | Hero and scroll motion | With `prefers-reduced-motion: reduce` emulated on live home: canvas opacity 0, poster opacity 1, `window.__heroPerf` absent (no WebGL loop), no Lenis instance, animation duration 0 s, transition 1e-06 s, `html` scroll-behavior auto, and a nav click jumps immediately. On `ws.html`: `Frontage.reduce` true, no Lenis, 1e-06 s durations and scroll auto. `check_site` guards the home and style.css reduce blocks, the Lenis guard and the ternary on smooth scroll in `home-core.js`, and the reduce gates in `frontage.js`. |
| Limits | What this slice does not cover | No hardware-GPU DPR 1 measure, real-phone run or screen-reader software run in this VM; dynamic canvas content inside Wasm demos is checked for labels only, not for live region announcements; product-wide accessibility beyond the site and the other Phase 6 items (shared primitives and design tokens, 50 components and 3 design systems) stay open in `TASKS.md`. |

## 45.12 Shared primitives, tokens and components (2026-12-25, v0.80.0 site slice)

This closes the token source and the seven-component shared slice of the
Phase 6 item. It is a site slice, not a claim that the whole product has 50
components, three design systems or product-wide accessibility.

| Area | What was checked | How and result |
| --- | --- | --- |
| One token source | Colour, type scale, spacing, radius, focus ring and UI motion durations | `docs/tokens.css` is the only file that defines the 58 site tokens: 17 colour, 10 type, 15 space, 4 radius, 5 focus ring and 7 motion tokens. `home.css` and `style.css` keep only aliases (`--void: var(--v-color-void)`, `--vel-*: var(--v-*)`); `home.css` and `style.css` no longer define their own palette, spacing, radius, focus or UI motion literals. Every one of the 56 HTML pages loads `tokens.css` then `components.css` before its page stylesheet. `check_site` guards the token values, the load order, and a no-duplicate-token rule. |
| No hard-coded covered values | Colour hexes and spacing that a token already covers | `check_site` scans `home.css`, `style.css`, `components.css` and every inline `<style>` block and `style=` attribute on the site. It fails on any colour hex equal to a `--v-color-*` token and on any px value in `padding`, `margin` or `gap` equal to a `--v-space-*` token. Result: 0 violations after the refactor (680+ spacing literals and 80+ palette hexes moved to token references). |
| Design-system token table | Each token with its live value and where it is used | `design-system.html` has 58 `data-token-row` rows, each with a token name, an `<output data-token-value>` filled at load from `getComputedStyle(document.documentElement).getPropertyValue(...)`, and a plain-text usage column. Local check: 58 of 58 live values rendered. The palette chips read `var(--v-*)`. `check_site` requires every `tokens.css` token to be listed once and every listed token to be used by a page (directly, or through a token composition such as `--v-focus-ring`); unused listed tokens fail. Result: 0 unused. |
| Shared components | Seven components, one markup pattern each | `docs/components.css` defines button (primary, secondary, quiet), field, select, toggle, badge and card. The one pattern is `data-vc="<component>"` plus `data-variant="primary|secondary|quiet|neutral|accent"` where a variant applies. Static instances on the site pages outside the design-system showcase: button 504 (47 primary, 148 secondary, 309 quiet), field 38, select 9, toggle 18, badge 238, card 217. The showcase adds 4 buttons, 1 field, 1 select, 3 toggles, 2 badges and 1 card. JS-created buttons in `built.html`, `playground.js` and `learn.js` now attach the same attributes. Static guard: 0 untagged button, select, text input, textarea, action link, Label badge or site card. |
| States | Focus, disabled, hover, pressed, invalid and reduced motion | `components.css` has `:focus-visible` using `--v-focus-ring`, `:hover` for every hoverable control, `:disabled` and `[aria-disabled="true"]`, `[aria-pressed="true"]` for toggles, `[aria-invalid="true"]` for fields, and a `prefers-reduced-motion: reduce` block that sets transition and animation duration to `--v-duration-instant`. The canonical examples were checked live in the browser: primary Ice on Void, secondary transparent with a strong border, quiet transparent, field and select dark with token border, pressed toggle Ice on Void, badge neutral, card surface with token border and radius. |
| Look preserved | The site must look the same, only built from shared parts | Shared visual rules are scoped to `body:not(.home-chrome)` so the home keeps its original `home.css` look; inner pages keep their `style.css` look. A live-versus-local computed-style diff at 1440 px covered home buttons, nav call to action, menu, tabs, playground, selects, fields, labels and cards: 0 property differences. Inner pages `start`, `sheets`, `built`, `design-system`, `crypto` and `wordfreq` also had 0 differences on their checked controls. The design-system Primer showcase and all previous accessibility checks stay green. |
| Version and accessibility keep green | Prior Phase 6 slices | `docs/site-version.js` still feeds every printed version label (55 labels) and section 45.11 checks continue to pass: landmarks, heading order, image alt text, canvas marks, mobile dialog focus trap, contrast and reduced motion. `check_site` 8,449 checks green; `check_demos` 1,469 assertions green. |
| Limits and what waits on 25tonsna | Honest scope of this table | Hardware-GPU frame rate at pixel ratio 1, a real phone and a real screen reader still wait on 25tonsna. A clean table here is not a hardware claim. Also open: the remaining Phase 6 items (50 components and 3 design systems, product-wide accessibility beyond this site), dynamic canvas content inside Wasm demos is checked for labels only, and the 2,080 spreadsheet grid cell inputs in `sheets.html` are Wasm grid cells, not shared field controls. |

## 45.13 Three token themes and real shared components

This section records the three token themes and the shared components added in
this slice. It is guarded by `scripts/check_site.mjs` and checked live at 1440,
1024 and 390 px in all three themes.

### Three themes from one token set

`docs/tokens.css` is still the only token source. It now has **119 tokens**
(**78 colour tokens** and 41 non-colour tokens) and three blocks with the same
119 token names: `:root, html[data-theme="dark"]`, `html[data-theme="light"]`
and `html[data-theme="high-contrast"]`. A theme is only a swap of values on
`<html data-theme="...">`; no page changes its rules. Dark keeps all original
values, including the home palette.

| Theme | `data-theme` | Canvas `--v-color-void` | Body text `--v-color-body` | Primary text `--v-color-ice` | Focus ring | Focus width | Body text contrast | Focus ring contrast | Pink accent contrast |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Dark (original) | `dark` | `#08090B` | `rgba(241,243,247,.72)` | `#F1F3F7` | `var(--v-color-ice)` | 2px | 9.33:1 measured (17.93:1 primary text) | 17.93:1 | 6.88:1 |
| Light | `light` | `#ECEEF2` | `rgba(8,9,11,.74)` | `#08090B` | `#08090B` | 2px | 8.32:1 measured (17.15:1 primary text) | 17.15:1 | 5.76:1 |
| High contrast | `high-contrast` | `#000000` | `#FFFFFF` | `#FFFFFF` | `#FFFF00` | 3px | **21.00:1 measured** (passes 7:1) | **19.56:1 measured** (passes 3:1) | 9.55:1 |

Contrast is WCAG relative-luminance contrast of the token values in
`docs/tokens.css`; body text with alpha is composited over `--v-color-void`.
The high-contrast theme passes **7:1 for body text** and **3:1 for focus rings**
with measured values 21.00:1 and 19.56:1.

Theme selection lives in `docs/theme.js`, loaded synchronously in `<head>`
before CSS so a page never flashes the wrong theme. It saves the choice in
`localStorage["velith-theme"]` (values `dark`, `light`, `high-contrast`), and
on a first visit honours `prefers-contrast: more` (high contrast) then
`prefers-color-scheme: light` (light), otherwise dark. It keeps
`data-color-mode` in sync for Primer. The small switcher is a shared select in
the home header/mobile menu and every documentation header; the design-system
page has the full three-button switcher.

### Shared components with real page use

Every listed component is styled in `docs/components.css` from tokens and uses
the shared `data-vc` markup pattern. Count and page use (design-system showcase
examples are not counted as page use):

| Component | Real page use | Notes |
| --- | --- | --- |
| button | site-wide (existing) | unchanged pattern |
| field | forms site-wide (existing) | unchanged pattern |
| select | theme switcher and forms (existing pattern) | shared select now used by theme switcher |
| toggle | existing pages and design-system theme buttons | unchanged pattern |
| badge | site-wide (existing) | unchanged pattern |
| card | site-wide (existing) | unchanged pattern |
| table | 12 pages: `anchors`, `auth`, `benchmarks`, `crypto`, `design-system`, `email`, `https`, `money`, `ops`, `serve`, `signatures`, `tls` | existing hand-built tables tagged `data-vc="table"` and styled by shared tokens |
| tabs | `index.html` (home source code tabs) | `role="tablist"` wrapper `data-vc="tabs"`, four `role="tab"` buttons |
| dialog | `index.html` (mobile menu), `sheets.html` (CSV panel) | `role="dialog"` panels tagged `data-vc="dialog"` |
| tooltip | `sheets.html` (four toolbar controls: bold, italic, align, number format) | native `title` replaced by shared `data-vc="tooltip"` + `data-tip` |
| progress | `studio.html` (recording progress), `start.html` (learning-path bar) | native `<progress>` and `role="progressbar"` both tagged `data-vc="progress"` |
| breadcrumb | 40 documentation pages | existing breadcrumb nav tagged `data-vc="breadcrumb"` |

Components named in the request but **not built**: **pagination is not built**
because no current page has paginated content that uses it; the shared
component rule says a component with no real use on the site is not added.
No other new component had a real hand-built use left.

### Guards and checks

`scripts/check_site.mjs` keeps all earlier checks and adds: the three theme
blocks must exist and every token used by one theme must exist in all three;
all tokens listed in the design-system table must exist and be used; no CSS
file or inline page style may contain a theme-dependent colour literal
(`#hex`, `rgb/rgba`, `hsl/hsla`) outside `docs/tokens.css`; high-contrast body
contrast must be at least 7:1 and focus contrast at least 3:1 (measured from
the tokens); every listed shared component (`button, field, select, toggle,
badge, card` and the new `table, tabs, dialog, tooltip, progress, breadcrumb`)
must be used by at least one real page; every page must load `docs/theme.js`
before CSS and have a theme switcher; and pagination must stay unbuilt.
`docs/check_site` check count: 8,807 checks, all passing.

### Live verification and remaining limit

Live checks at 1440, 1024 and 390 px in dark, light and high-contrast on the
home page, a documentation page, the playground and the design-system page
showed no console errors and no sideways scroll. Theme button, saved choice,
first-visit system preference and no-flash loader were exercised in the same
browser run.

Hardware-GPU frame rate at pixel ratio 1, a real phone and a real screen reader
still wait on 25tonsna.

## 45.14 Keyboard and screen-reader slice

Every interactive area is operable without a mouse and announces its state
through polite live regions. No look changes for a mouse user.

### Playground (`playground.html`, `playground.js`)

- Tab order is ready projects, file tabs, entry select, file name, Add, Rename,
  Delete, source editor, Run, Reset, output, DOM target. Project/file buttons
  are native buttons with `aria-pressed`.
- The editor keeps two-space Tab indentation. `Escape` then `Tab` releases the
  editor, and `Shift+Tab` leaves it. Status text says how to leave. At 200% zoom
  (720 px and 512 px CSS width) the grid reflows to one column and the editor
  stays inside the viewport with no sideways scroll.
- `Ctrl+Enter` / `Cmd+Enter` or Run compiles and runs. `#pg-announce` is
  `role="status" aria-live="polite" aria-atomic="true"`. Success announces
  “Run finished, exit 0, output N lines in M ms.” Compile errors announce
  “Compile failed at main.vel line L, column C: message”; runtime errors include
  line and column when reported. `#pg-error` stays `role="alert"`, output is a
  focusable `role="log"`, and the DOM target is a focusable named region.

### Studio (`studio.html`, outer accessibility layer)

- Play/Pause, Speed, Reset, sliders (scrub, colour, glow, shards, camera keys),
  scene, format, audio and Record are native controls in keyboard order.
- The canvas has `role="img"`, a text alternative naming the scene and saying
  what changes over time, and `aria-describedby="st-canvas-desc"`; the label and
  description update when the scene changes.
- `#st-a11y-live` is a polite atomic status region. It announces playback
  paused/playing, speed changes, scene changes and recording start, progress
  every 30 frames, encoding, saved and failure. Recording progress has
  `aria-valuetext` (“N of 240 frames”); `#st-rec-status` is a described-by text
  field with `aria-live="off"` so the 30 fps Wasm updates do not flood a screen
  reader. The Wasm scene source is unchanged.

### Lab demos and built-with pages

- Lab rail buttons are native buttons with `aria-current`; number keys still
  switch demos outside fields. `#lab-live` announces “Demo started: name.”,
  “Demo stopped: old. Demo started: new.”, “Demo finished: name.” and training
  start/stop. Forms use native controls and move focus to invalid fields.
- Built-with rail buttons are native buttons. `#built-live` announces
  “Built example shown: name.” when the detail changes, in addition to the
  polite detail region. Focus rings are visible in all three themes.

### Keyboard map and guards

`design-system.html#keyboard-map` lists keys and results per area, and every
documentation footer (plus the start, learn, home and design-system footers)
links to it. `scripts/check_site.mjs` adds automatic guards: every form control
and focusable non-control has an accessible name; required live regions and
their roles exist on `index`, `playground`, `studio` and `built`; no inline
mouse-only handler exists; no native link/button is removed from the tab order
except roving tabs; required keyboard-run, escape, announcement, canvas-alt,
progress-text and keyboard-map strings exist; and playground zoom reflow rules
exist. Check counts: `check_site` 9,154 checks; `check_demos` 1,469 assertions.

### Verified locally and remaining limit

Local browser keyboard tests confirmed playground run (“Run finished, exit 0,
output 7 lines in 14 ms.”), compile error announcement with file, line and
column (“Compile failed at main.vel line 2, column 11”), Escape then Tab leaving
the editor, reflow at 720 and 512 px, studio pause/speed/scene announcements,
record progress text and `aria-valuetext`, Lab start/stop/finish/training
announcements, and built-with entry announcements. Live checks at 1440, 1024
and 390 px in dark, light and high-contrast on home, playground, studio and a
docs page showed no console errors and no sideways scroll.

A real screen reader (NVDA, VoiceOver or TalkBack) and a real phone still wait
on 25tonsna, as does hardware-GPU frame rate at pixel ratio 1.

## 45.15 Share links, recording end-to-end and keyboard-map box

### Share links (`docs/share-link.js`)

A playground project and a studio scene can be shared by URL. The state lives
only in the location hash; the page sends nothing to a server and makes no
request to load it.

- **Format.** A playground link is `playground.html#p=<payload>`. A studio link
  is `studio.html#s=<payload>`. The payload is JSON (version 1, short keys),
  compressed with a small LZSS byte codec (4,095-byte window, match length
  3-18) and encoded as base64url. Project data holds every file name and
  source, the entry file and the active file. Scene data holds the scene id
  (`sunset`, `rain`, `ember`, `orbit`), colour, glow, shard count, both camera
  keys and the scrub time.
- **Size cap.** The payload after `#p=` or `#s=` is limited to **8,000
  characters**; a full link is the page URL plus `#p=`/`#s=` plus that payload.
  The Share button does not copy an over-cap link and shows: “This project is
  too large for a share link. The link needs N characters; the limit is 8000.
  Remove some code and try again.” An over-cap link opened from the address
  bar shows “This share link is too large to open. The limit is 8000
  characters, so the saved project was loaded.” and the page keeps working.
- **Playground.** A **Share link** button sits next to Run. With clipboard
  access it copies the link and the polite `#pg-announce` region says “Link
  copied”. If the clipboard is blocked, the link appears in the read-only
  text field `#pg-share-field` (labelled “Share link” and focused) and the
  page announces that the link is in a text field. Opening a shared link
  loads every file, the entry and the active file, then Run compiles and runs
  it. An invalid payload shows “This share link is not valid, so the saved
  project was loaded.” and the saved or first preset still loads and runs.
  The older deep links `?source=`, `?preset=` and `?run=1` still work.
- **Studio.** A **Share scene** button sits in the studio format/sound row.
  It copies the scene link and `#st-a11y-live` announces “Link copied”; when
  the clipboard is blocked the link appears in `#st-share-field`. Opening a
  scene link loads that scene, applies colour, glow, shards, camera keys and
  scrub time, updates the canvas text alternative, and announces “Shared
  scene loaded: <scene>.” Invalid or over-cap scene links fall back to Sunset
  crystal with a clear message. The plain `#rain`, `#ember` and `#orbit` deep
  links still work.
- **Tests.** `scripts/check_share_links.mjs` (run by `scripts/check_site.mjs`)
  adds 27 checks: a one-file link round-trips; a three-file link round-trips
  files, entry and active file and is shorter than the source text; seven
  invalid payload shapes fail with a message and no throw; an unknown hash is
  ignored; an over-cap project is rejected with the 8,000-character message;
  an over-cap hash fails gracefully; a studio scene link round-trips all
  controls; invalid and over-cap scene payloads and plain `#scene` hashes are
  handled; and the share buttons, script tags, clipboard fallback fields,
  polite “Link copied” text, background scheduler and full-height keyboard-map
  rule are present.

### Studio recording end-to-end

A real 8 s recording was run in the browser to “Recording saved” with the
download arriving. Results at 1440x900 px on the Sunset crystal scene, WebM
format, sound on, canvas backing store 610x380 px:

| Run | Download arrived | Saved text | File bytes | Video | Audio | Last video PTS |
| --- | --- | --- | --- | --- | --- | --- |
| Tab visible | 9.0 s after click | 9.2 s after click | 1,265,694 B (UI 1.2 MB) | 240 VP9 frames 610x380 | Opus stereo 48 kHz | 7.974 s |
| Tab hidden for 4 s mid-recording | 9.0 s after click | 9.2 s after click | 1,256,779 B (UI 1.2 MB) | 240 VP9 frames 610x380 | Opus stereo 48 kHz | 7.977 s |

The download is named `studio-sunset-loop.webm`. The polite live region
announced “Recording saved. Saved studio-sunset-loop.webm · 240 frames at 30
fps · canvas 610x380 px · 1.2 MB · Opus soundtrack”, and the scene returned to
“paused 1x · loop on”.

**What broke when backgrounded.** The studio loop ran only on
`requestAnimationFrame`. In a hidden tab the browser throttled that to about
1 Hz: with the tab hidden for 4 s the progress only moved from 27 to 30 frames,
and when the tab returned the recorder stretched the clip to a last video PTS
of 8.897 s for the same 240 frames. The fix is in `docs/studio.html`: a small
frame scheduler uses `requestAnimationFrame` while the tab is visible and a
Web Worker `setInterval(16 ms)` ticker while `document.hidden`, re-arming the
pending tick on `visibilitychange`. With the fix the same 4 s hidden test moved
from 27 to 160 frames while hidden, ended with 240 frames and a last video PTS
of 7.977 s, and downloaded normally. The Velith scene sources and Wasm files
are unchanged.

### Keyboard-map box on `design-system.html`

The keyboard-map table now uses `<div class="table-wrap table-wrap-full">`
with `.table-wrap.table-wrap-full{max-height:none}`. At 1440 px the box client
height and scroll height are both 1,077 px and the last row bottom is 1,277 px
inside a box bottom of 1,278 px; at 390 px the box is not vertically clipped
(client height 2,141 px equals scroll height 2,141 px) and only scrolls
sideways inside itself, with no page sideways scroll (page scroll width 380 px
at a 390 px viewport). No row is cut mid-line.

### Checks and live verification

`scripts/check_site.mjs` passes 9,146 checks across 45 pages and 11 redirect
stubs (including the 27 new share-link checks and 45.15 spec guards); `scripts/check_demos.mjs`
passes 1,469 assertions; `docs/velith.js` is byte-identical to
`demos/velith.js`; this chapter and its mirror are byte-identical. Local browser
tests covered one-file and multi-file shared playground links through to a
working Run (“Run finished, exit 0, output 1 line in 1 ms.” and “Run finished,
exit 0, output 3 lines in 1 ms.”), invalid and over-cap links, the clipboard
fallback field, and a shared studio link restoring Cold night rain with colour
80%, glow 20%, 1,600 shards, camera keys 10/90 and scrub 4.2 s. Live checks at
1440, 1024 and 390 px in dark, light and high-contrast on home, playground,
studio and design-system showed no console errors and no sideways scroll, and
one live shared playground link ran from its URL to a working Run.

Still waiting on 25tonsna: a real phone, a real screen reader (NVDA, VoiceOver
or TalkBack) to hear the copy and recording announcements, and hardware-GPU
frame rate at pixel ratio 1. Clipboard permission behaviour and download
arrival were tested in Chromium; other browsers may differ.
