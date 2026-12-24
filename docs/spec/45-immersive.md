# 45. Immersive front page — Beyond the Syntax (v0.78.1, documentation-site release)

Status: implemented in the **documentation-site release v0.78.1** as
`docs/spec/45-immersive.md`. The compiler package stays `0.78.0`; the site
release only replaces the public front page and restyles the inner pages.
The Primer baseline from v0.68.1 (spec 40) stays in place on every inner page.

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
| 01 | `top` | full-screen hero: 3D metal sculpture, VELITH wordmark, "Beyond the Syntax", actions, scroll hint |
| 02 | `philosophy` | "Built for what comes next." — performance, expressiveness, versatility |
| 03 | `language` | "A new way to think about code." — code window with tabs, highlighting, copy and run |
| 04 | `architecture` | "Engineered from the inside out." — compiler, types, C, Wasm, runtime, proofs |
| 05 | `ecosystem` | "More than a language." — real pages, tools and packages |
| 06 | `playground` | "Experience the language." — real compiler in the browser |
| 07 | `showcase` | "Built with Velith." — real apps, real screenshots, source links |
| 08 | `start` | "Your next project starts here." — install, create, run, docs |
| 09 | `next` | "The next chapter is yours to write." — final actions and footer |

The footer statement is "Velith — The language of what's next."

## 45.4 Hero sculpture

Desktop renders a Three.js 0.170.0 scene from the vendored
`docs/vendor/three.module.min.js` (MIT licence in `LICENSE.three`). It is a
lit chrome halo, a graphite monolith, a plinth and slabs over a dark floor.
The scene responds to pointer and scroll. The chrome halo and inlay reflect a
six-face canvas cube map through Phong materials; the floor, plinth and slabs
are Phong and the light bars are unlit, so no PBR pass is used. The pixel
ratio starts at up to 1.5, drops in 20% steps to a 0.55 floor when the average
frame exceeds 26 ms, and never goes lower. The loop stops
when the hero is off-screen or the tab is hidden, and a lost WebGL context
falls back to the still image.

Phones and narrow screens (<= 820 px), coarse pointers, reduced-motion users
and failed WebGL get `docs/assets/hero-sculpture.webp`, a still render of
the same sculpture. The still is the only hero image loaded on a phone.

## 45.5 Motion and accessibility

`home-core.js` drives smooth scroll with Lenis 1.1.18 (`vendor/lenis.min.js`,
MIT licence in `LICENSE.lenis`) only when Lenis exists and the user does not
prefer reduced motion. The same guard disables reveals, the custom cursor
and magnetic pointer effects, and `home.css` turns off transitions and
animations under `@media (prefers-reduced-motion:reduce)`.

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

## 45.7 Inner pages

Every existing inner page keeps its Primer stylesheets, header, theme control
and route. `docs/style.css` gains a "VELITH FRONTAGE" layer after the legacy
base rules: the new fonts, palette tokens mapped onto Primer functional
tokens, flat plates, sharp buttons, dark code blocks, numbered rails and
editorial art-page blocks. The home page deliberately shares none of Primer's
CSS, so its look does not depend on Primer overrides.

## 45.8 Verification and guards

`scripts/check_site.mjs` treats `index.html` as its own page type: nine
sections in order, the required copy, hero actions, real compiler wiring,
still-poster fallback, reduced-motion guards, palette allowlist, self-hosted
fonts, accessible controls and images, eleven Lab panels with present Wasm
and source files, and `home-data.js` sources byte-matched against the
repository files. It also requires the palette values and self-hosted fonts
in `home.css`, the frontage assets and licences, and this spec with its
mirror, and pins the site release constant to `0.78.1`.

Browser checks at 1440, 1024 and 390 px confirm the hero renders live on
desktop, the poster shows on a phone, no page scrolls sideways, the real
playground compiles and runs the repository examples, code tabs/copy, the
architecture layers, the mobile menu and the Lab demos work with no console
errors. The hero canvas reveals on desktop with `is-on` and opacity 1 while the
poster is removed. In the streamed preview browser the hero settles at a 0.55
pixel ratio and about 21 fps at 1440 px; a hardware-GPU measure at full pixel
ratio was not available in this environment.
