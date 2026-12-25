# 45. Immersive front page — Beyond the Syntax (v0.78.2, documentation-site release)

Status: implemented in the **documentation-site release v0.78.2** as
`docs/spec/45-immersive.md`, then merged into the v0.79.0 release (compiler
package `0.79.0`, docs site release constant `0.79.0`). The Primer baseline
from v0.68.1 (spec 40) stays in place on every inner page. v0.78.1 shipped
the first version of this page; v0.78.2 adds one accent colour, staged black
showcases, one shared grid, a cheaper hero and a phone composition of its own.
v0.79.0 adds the fourth real studio scene (Slow orbit) to the showcase and
re-measures the live hero on 2026-12-25.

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
| 01 | `top` | full-screen hero: 3D metal sculpture, VELITH wordmark with a hot-pink period, "Beyond the Syntax", actions, scroll hint |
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
Phong and the floor and light bars are unlit, so no PBR pass is used. The
scene is deliberately cheap: one directional light (no hemisphere or rim
light), no antialiasing, no tone mapping (the page has no post-processing
passes), a 22 × 84 torus for the halo, a 10 × 56 torus for the second ring, a
28-segment plinth, four slabs (no ceiling slab) and 120 dust points.

The pixel ratio starts at up to 1 and drops by 25% steps to a 0.42 floor when
a 12-frame window averages over 23.5 ms. The loop stops when the hero is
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
the frontage assets and licences, this spec with its mirror, and pins the site
release constant to `0.79.0`.

Browser checks at 1440, 1024 and 390 px confirm the hero renders live on
desktop, the phone poster shows on a phone, no page scrolls sideways, the real
playground compiles and runs the repository examples, code tabs/copy, the
architecture layers, the mobile menu, the staged clips and the Lab demos work
with no console errors. The hero canvas reveals on desktop with `is-on` and
opacity 1 while the poster is removed. With the hero scrolled off screen the
loop reports paused and resumes at the top.

Measured in the same streamed preview browser on the live site on 2026-12-25
(compiler and site release v0.79.0, which carries the v0.78.2 hero): v0.78.1
ran 19–21 fps at pixel ratio 0.55. At 1440 px repeated eight-sample 1.7 s runs
read 51–60 fps at pixel ratio 0.5625: the first live run read 60, 60, 60, 51,
55, 60, 55 and 55 fps, and the post-patch run read 60, 60, 60, 60, 60, 60, 60
and 55 fps (seven of eight at 60). At 1024 px runs read 55–60 fps at pixel
ratio 0.75–0.5625: one eight-sample run reached 60 fps on all eight samples at
0.5625 after settling, and a short post-patch run read 55 fps on each of three
samples at 0.75. The loop does not drop to the 0.42 floor. A hardware-GPU
measure at pixel ratio 1 was not available in this environment. The earlier
v0.78.2 note said 48–60 fps; that was a single run, so the spec now carries
the 2026-12-25 repeated runs instead.
