// Static site sweep for Velith docs.
// Catches the layout and control faults found in v0.21.0 without a browser:
// unstyled buttons/inputs, missing design tokens, unpadded cards/footers,
// and the specific Learn page layout rules that keep the page fixed.
// Run from the repository root: node scripts/check_site.mjs

import fs from "node:fs";
import path from "node:path";
import { buildBuiltData, builtDataJs } from "./built_data.mjs";
import { buildProofData, proofDataJs } from "./build_proof_data.mjs";
import { buildStudioGalleryData, studioGalleryDataJs, checkStudioGallery } from "./studio_gallery_data.mjs";
import { EXPECTED_SUITE_CHECKS } from "./doc_counts.mjs";
import { runShareChecks } from "./check_share_links.mjs";
import vm from "node:vm";
import "../demos/velith.js";

const docs = "docs";
const files = fs.readdirSync(docs).filter((f) => f.endsWith(".html")).sort();
const css = fs.readFileSync(path.join(docs, "style.css"), "utf8");
let checks = 0;
const failures = [];
let pages = 0;
let redirects = 0;
const STUB_NAMES = new Set(["calculator", "interest", "rps", "guess", "text", "collatz", "stats", "shapes", "alloc", "ledger", "train"].map((n) => n + ".html"));

function existsSyncSafe(p) {
  try {
    return fs.statSync(p).isFile();
  } catch {
    return false;
  }
}

function ok(cond, file, message) {
  checks++;
  if (!cond) failures.push(`${file}: ${message}`);
}

function block(source, selector) {
  const i = source.indexOf(selector);
  if (i < 0) return "";
  const start = source.indexOf("{", i);
  if (start < 0) return "";
  let depth = 0;
  for (let j = start; j < source.length; j++) {
    if (source[j] === "{") depth++;
    else if (source[j] === "}") {
      depth--;
      if (depth === 0) return source.slice(start, j + 1);
    }
  }
  return "";
}

// v0.43: computed code-block contrast. Resolve the shared stylesheet (and any
// inline page rules) for a <code> inside .code-block in both themes, so a
// generic `.tool-page code` colour can never turn a code block into a solid
// rectangle on the light theme again.
function stripAtBlocks(source) {
  let out = "";
  let i = 0;
  while (i < source.length) {
    if (source[i] === "@") {
      const brace = source.indexOf("{", i);
      if (brace < 0) break;
      let depth = 0;
      let j = brace;
      for (; j < source.length; j++) {
        if (source[j] === "{") depth++;
        else if (source[j] === "}") {
          depth--;
          if (depth === 0) break;
        }
      }
      i = j + 1;
      continue;
    }
    out += source[i++];
  }
  return out;
}
function parseDecls(body) {
  const decls = {};
  for (const part of body.replace(/[{}]/g, "").split(";")) {
    const colon = part.indexOf(":");
    if (colon < 0) continue;
    const prop = part.slice(0, colon).trim().toLowerCase();
    const value = part.slice(colon + 1).trim();
    if (prop) decls[prop] = value;
  }
  return decls;
}
function parseFlatRules(source) {
  const rules = [];
  const re = /([^{}]+)\{([^{}]*)\}/g;
  let m;
  let order = 0;
  while ((m = re.exec(stripAtBlocks(source)))) {
    const selector = m[1].trim();
    if (!selector || selector.startsWith("@")) continue;
    rules.push({ selector, decls: parseDecls(m[2]), order: order++ });
  }
  return rules;
}
function resolveCssValue(value, vars) {
  let out = String(value || "").trim();
  for (let i = 0; i < 10 && out.includes("var("); i++) {
    out = out.replace(/var\((--[A-Za-z0-9-]+)\)/g, (whole, name) => vars[name] || whole);
  }
  return out;
}
function cssColor(value, vars) {
  const text = resolveCssValue(value, vars).toLowerCase();
  const hex = /^#([0-9a-f]{3}|[0-9a-f]{6})$/.exec(text);
  if (hex) {
    const h = hex[1].length === 3 ? hex[1].split("").map((c) => c + c).join("") : hex[1];
    return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
  }
  const rgb = /^rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/.exec(text);
  if (rgb) return [Number(rgb[1]), Number(rgb[2]), Number(rgb[3])];
  return null;
}
function contrastRatio(a, b) {
  const lum = (rgb) => {
    const f = (v) => {
      const x = v / 255;
      return x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4);
    };
    return 0.2126 * f(rgb[0]) + 0.7152 * f(rgb[1]) + 0.0722 * f(rgb[2]);
  };
  const la = lum(a), lb = lum(b);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}
function selectorMatches(selector, target, context) {
  let best = null;
  for (const rawPart of selector.split(",")) {
    const part = rawPart.trim();
    if (!part || /[:\[>+~]/.test(part)) continue;
    const classes = (part.match(/\.[A-Za-z0-9_-]+/g) || []).map((c) => c.slice(1));
    if (target === "code") {
      if (!/(^|\s)code$/.test(part)) continue;
      if (classes.includes("app-notes") || classes.includes("lead")) continue;
      if (classes.some((c) => !["tool-page", "code-block"].includes(c))) continue;
      if (classes.includes("tool-page") && !context.toolPage) continue;
      if (classes.includes("code-block") && !context.codeBlock) continue;
    } else {
      if (!/\.code-block$/.test(part)) continue;
      if (classes.some((c) => !["tool-page", "code-block"].includes(c))) continue;
      if (classes.includes("tool-page") && !context.toolPage) continue;
    }
    const ids = (part.match(/#[A-Za-z0-9_-]+/g) || []).length;
    const classCount = classes.length + (part.match(/:[A-Za-z0-9_-]+/g) || []).length;
    const elementCount = (part.replace(/\.[A-Za-z0-9_-]+|#[A-Za-z0-9_-]+|:[A-Za-z0-9_-]+/g, "").match(/\b[a-zA-Z][a-zA-Z0-9-]*\b/g) || []).length;
    const spec = ids * 10000 + classCount * 100 + elementCount;
    if (!best || spec > best.spec || (spec === best.spec && best.order === undefined)) best = { part, spec };
    // Caller keeps the highest cascade entry; encode order below.
    best.parts = best.parts || [];
  }
  return best ? best.spec : null;
}
function computedRuleValue(rules, target, prop, context, vars) {
  let best = null;
  for (const rule of rules) {
    if (!Object.prototype.hasOwnProperty.call(rule.decls, prop)) continue;
    const spec = selectorMatches(rule.selector, target, context);
    if (spec === null) continue;
    if (!best || spec > best.spec || (spec === best.spec && rule.order >= best.order)) {
      best = { spec, order: rule.order, value: rule.decls[prop] };
    }
  }
  return best ? resolveCssValue(best.value, vars) : null;
}
function primerThemeVars(file) {
  let txt = fs.readFileSync(path.join(docs, "vendor", file), "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
  const media = txt.indexOf("@media (prefers-color-scheme");
  if (media >= 0) txt = txt.slice(0, media);
  const vars = {};
  for (const m of txt.matchAll(/(--[A-Za-z0-9-]+)\s*:\s*([^;]+);/g)) vars[m[1]] = m[2].trim();
  return vars;
}
function codeBlockContrast(cssText, html) {
  const themes = {
    dark: primerThemeVars("primer-primitives-dark.css"),
    light: primerThemeVars("primer-primitives-light.css"),
  };
  const rules = parseFlatRules(cssText);
  const context = { toolPage: /class="[^"]*\btool-page\b/.test(html), codeBlock: true };
  const darkFgRule = /\[data-color-mode="dark"\]\s+\.tool-page\s+\.code-block\s+code\s*\{[^}]*color:\s*(#[0-9A-Fa-f]{6})/.exec(cssText);
  const result = {};
  for (const [theme, vars] of Object.entries(themes)) {
    const bgText = computedRuleValue(rules, "block", "background", context, vars) || computedRuleValue(rules, "block", "background-color", context, vars);
    const bg = cssColor(bgText, vars);
    let fgText = computedRuleValue(rules, "code", "color", context, vars);
    if (theme === "dark" && darkFgRule) fgText = darkFgRule[1];
    if (!fgText || fgText === "inherit") {
      fgText = computedRuleValue(rules, "block", "color", context, vars) || resolveCssValue("var(--fgColor-default)", vars);
    }
    const fg = cssColor(fgText, vars);
    result[theme] = {
      bg: bgText, fg: fgText,
      ratio: bg && fg ? contrastRatio(fg, bg) : 0,
    };
  }
  return result;
}

const PRIMER_TOKENS = [
  "--fgColor-default", "--fgColor-muted", "--fgColor-accent", "--fgColor-onEmphasis",
  "--bgColor-default", "--bgColor-muted", "--bgColor-inset", "--bgColor-neutral-muted",
  "--borderColor-default", "--borderColor-emphasis",
  "--fontStack-sansSerif", "--fontStack-sansSerifDisplay", "--fontStack-monospace",
  "--base-size-4", "--base-size-8", "--base-size-12", "--base-size-16", "--base-size-24",
  "--borderRadius-small", "--borderRadius-medium", "--borderRadius-large", "--borderRadius-full",
  "--base-duration-100", "--base-duration-200", "--base-easing-easeOut",
  "--shadow-resting-medium", "--shadow-floating-large",
];
const VENDOR_FILES = [
  "primer-primitives.css", "primer-primitives-light.css", "primer-primitives-dark.css",
  "primer.css", "primer-view-components.css", "octicons/octicons-sprite.svg",
  "LICENSE.primer-primitives", "LICENSE.primer-css", "LICENSE.primer-view-components", "octicons/LICENSE", "README.md",
];
const VENDOR_VERSIONS = { primitives: "11.10.1", css: "22.3.5", viewComponents: "0.54.0", octicons: "19.44.0" };
const SITE_RELEASE = "0.88.0";
const HOME_PALETTE = ["#08090B", "#17191E", "#292D34", "#B9BEC8", "#F1F3F7", "#FF5C9A"];
const ALLOWED_SITE_HEX = new Set([
  ...HOME_PALETTE, "#E9E6DE",
  "#08080A", "#0A0A0B", "#0B0D11", "#101216", "#3B414B", "#C43A10", "#E0E3E9", "#ECEEF2", "#F5F6F8", "#FF4B1F",
]);
const HOME_SECTIONS = ["top", "philosophy", "language", "architecture", "ecosystem", "playground", "showcase", "start", "next"];
const HOME_TAGLINES = [
  "beyond the syntax", "built for what comes next.", "a new way to think about code.",
  "engineered from the inside out.", "more than a language.", "experience the language.",
  "built with velith.", "your next project starts here.", "the next chapter is yours to write.",
  "the language of what's next.",
];
function stripCssComments(text) {
  return text.replace(/\/\*[\s\S]*?\*\//g, "");
}
function activePageCss(html) {
  const styles = [...html.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/gi)].map((m) => m[1]).join("\n");
  const inline = [...html.matchAll(/\bstyle="([^"]*)"/gi)].map((m) => m[1]).join("\n");
  return stripCssComments(styles + "\n" + inline);
}
function pageText(html) {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/\s+/g, " ")
    .toLowerCase();
}
const activeCss = stripCssComments(css);
const OLD_STYLE_PATTERNS = [
  /var\(--(?:surface|surface-2|surface-3|line|line-strong|text|muted|faint|sans|serif|mono|s-[0-9]|r-[0-9]|t-[0-9]|ease|ease-soft|ease-move|shadow-2|shadow-3|dot|glass|bg|on-accent|ok|warn|bad|info)\b/,
  /--(?:surface|surface-2|surface-3|line|line-strong|text|muted|faint)\s*:/,
  /fonts\.googleapis\.com|fonts\.gstatic\.com|cdn\.jsdelivr\.net|unpkg\.com/,
];

// Vendored Primer files exist, are non-empty and carry exact versions.
for (const rel of VENDOR_FILES) {
  const abs = path.join(docs, "vendor", rel);
  ok(fs.existsSync(abs), "docs/vendor/" + rel, "vendored Primer file is missing");
  if (fs.existsSync(abs)) {
    const st = fs.statSync(abs);
    ok(st.size > 100, "docs/vendor/" + rel, "vendored Primer file is empty or truncated");
  }
}
const vendorReadme = fs.readFileSync(path.join(docs, "vendor", "README.md"), "utf8");
for (const [name, ver] of Object.entries(VENDOR_VERSIONS)) {
  ok(vendorReadme.includes(ver), "docs/vendor/README.md", "vendor README does not name the exact " + name + " version " + ver);
}
const vendorPrimitives = fs.readFileSync(path.join(docs, "vendor", "primer-primitives.css"), "utf8");
const vendorCss = fs.readFileSync(path.join(docs, "vendor", "primer.css"), "utf8");
const vendorVc = fs.readFileSync(path.join(docs, "vendor", "primer-view-components.css"), "utf8");
for (const token of PRIMER_TOKENS) {
  ok(vendorPrimitives.includes(token + ":"), "docs/vendor/primer-primitives.css", "missing Primer token " + token);
  ok(activeCss.includes("var(" + token + ")"), "docs/style.css", "local layout layer does not use Primer token " + token);
}
ok(vendorPrimitives.includes('[data-color-mode="light"][data-light-theme="light"]'), "docs/vendor/primer-primitives.css", "light theme selector missing");
ok(vendorPrimitives.includes('[data-color-mode="dark"][data-dark-theme="dark"]'), "docs/vendor/primer-primitives.css", "dark theme selector missing");
for (const cls of ["\.Box{", "\.Button", "\.Label", "\.Counter", "\.ActionListWrap", "\.TimelineItem", "\.Subhead", "\.flash", "\.blankslate", "\.breadcrumb-item", "\.Layout"]) {
  ok(new RegExp(cls).test(vendorVc), "docs/vendor/primer-view-components.css", "Primer component CSS missing " + cls);
}
for (const cls of ["\.container-xl", "\.d-flex", "\.flex-items-center", "\.flex-justify-between", "\.color-fg-muted", "\.text-small", "\.octicon"]) {
  ok(new RegExp(cls).test(vendorCss), "docs/vendor/primer.css", "Primer utility CSS missing " + cls);
}
ok(fs.existsSync(path.join(docs, "vendor", "octicons", "mark-github-16.svg")), "docs/vendor/octicons", "octicon mark-github-16.svg missing");
ok(fs.readFileSync(path.join(docs, "vendor", "octicons", "octicons-sprite.svg"), "utf8").includes('<symbol id="check"'), "docs/vendor/octicons/octicons-sprite.svg", "sprite has no check symbol");
ok(!/fonts\.googleapis\.com|fonts\.gstatic\.com/.test(css), "docs/style.css", "style.css still points at Google Fonts CDN");
for (const pat of OLD_STYLE_PATTERNS) {
  ok(!pat.test(activeCss), "docs/style.css", "active CSS still uses an old hand-rolled token or CDN: " + pat);
}
const tokensCss = fs.readFileSync(path.join(docs, "tokens.css"), "utf8");
const PALETTE_TOKENS = { "#08090B": "--v-color-void", "#17191E": "--v-color-graphite", "#292D34": "--v-color-steel", "#B9BEC8": "--v-color-titanium", "#F1F3F7": "--v-color-ice", "#FF5C9A": "--v-color-pink" };
const hexInCss = [...activeCss.matchAll(/#[0-9A-Fa-f]{3,8}\b/g)].map((m) => m[0]);
const badHex = hexInCss.filter((h) => !ALLOWED_SITE_HEX.has(h.toUpperCase()));
ok(badHex.length === 0, "docs/style.css", "raw hex colours outside the frontage palette: " + badHex.slice(0, 5).join(", "));
for (const hex of HOME_PALETTE) {
  ok(tokensCss.toUpperCase().includes(hex) && activeCss.includes("var(" + PALETTE_TOKENS[hex] + ")"), "docs/tokens.css", "frontage palette colour missing from tokens.css or unused by style.css: " + hex);
}

// Immersive front page assets (v0.78.2): self-hosted type, libraries and real sources.
for (const rel of [
  "assets/fonts/space-grotesk-latin.woff2", "assets/fonts/inter-latin.woff2", "assets/fonts/jetbrains-mono-latin.woff2",
  "assets/fonts/OFL-SpaceGrotesk.txt", "assets/fonts/OFL-Inter.txt", "assets/fonts/OFL-JetBrainsMono.txt",
  "assets/hero-sculpture.webp", "assets/hero-sculpture-390.webp",
  "assets/stage-sunset-poster.webp", "assets/stage-rain-poster.webp", "assets/stage-ember-poster.webp", "assets/stage-orbit-poster.webp",
  "assets/studio-sunset-loop.webm", "assets/studio-rain-loop.webm", "assets/studio-ember-loop.webm", "assets/studio-orbit-loop.webm",
  "assets/showcase-sheets.webp", "assets/showcase-studio.webp", "assets/showcase-tide.webp",
  "vendor/three.module.min.js", "vendor/lenis.min.js", "vendor/LICENSE.three", "vendor/LICENSE.lenis",
  "home.css", "home-core.js", "home-pg.js", "home-hero.js", "home-data.js", "playground-compiler.js",
]) {
  const abs = path.join(docs, rel);
  ok(fs.existsSync(abs), "docs/" + rel, "front page asset is missing");
  if (fs.existsSync(abs)) ok(fs.statSync(abs).size > 1000, "docs/" + rel, "front page asset is empty or truncated");
}
const homeCss = fs.readFileSync(path.join(docs, "home.css"), "utf8");
for (const hex of HOME_PALETTE) {
  ok(tokensCss.toUpperCase().includes(hex) && homeCss.includes("var(" + PALETTE_TOKENS[hex] + ")"), "docs/tokens.css", "palette colour missing from tokens.css or unused by home.css: " + hex);
}
for (const font of ["Space Grotesk", "Inter", "JetBrains Mono"]) {
  ok(homeCss.includes('font-family:"' + font + '"'), "docs/home.css", "self-hosted @font-face missing for " + font);
}
for (const file of ["space-grotesk-latin.woff2", "inter-latin.woff2", "jetbrains-mono-latin.woff2"]) {
  ok(homeCss.includes("assets/fonts/" + file), "docs/home.css", "@font-face does not point at " + file);
}
ok(!/fonts\.googleapis\.com|fonts\.gstatic\.com|cdn\.jsdelivr\.net|unpkg\.com|cdnjs\.cloudflare\.com/.test(homeCss), "docs/home.css", "home.css loads a runtime CDN asset");
ok(/\*::-webkit-scrollbar\{/.test(homeCss) && /scrollbar-color:/.test(homeCss), "docs/home.css", "home custom scrollbars are not applied everywhere");
ok(/:focus-visible\{/.test(homeCss), "docs/home.css", "home has no keyboard focus ring");
ok(/@media \(prefers-reduced-motion:reduce\)/.test(homeCss), "docs/home.css", "home reduced-motion styles missing");
const homeCore = fs.readFileSync(path.join(docs, "home-core.js"), "utf8");
const homeHero = fs.readFileSync(path.join(docs, "home-hero.js"), "utf8");
const homePg = fs.readFileSync(path.join(docs, "home-pg.js"), "utf8");
ok(/prefers-reduced-motion/.test(homeCore) && /!reduce && typeof window\.Lenis === "function"/.test(homeCore), "docs/home-core.js", "smooth scroll is not gated on prefers-reduced-motion");
ok(homeCore.includes("Velith.boot") && homeCore.includes("location.hash") && /getElementById\("lab"\)/.test(homeCore), "docs/home-core.js", "Lab annex is not booted or deep links are not handled");
ok(homeHero.includes('from "./vendor/three.module.min.js"'), "docs/home-hero.js", "hero does not import the vendored Three.js module");
ok(/prefers-reduced-motion/.test(homeHero) && /narrow/.test(homeHero) && /coarse/.test(homeHero) && homeHero.includes("useStill"), "docs/home-hero.js", "hero does not fall back to the still poster on mobile, coarse pointers or reduced motion");
ok(homeHero.includes("IntersectionObserver") && homeHero.includes("document.hidden") && homeHero.includes("webglcontextlost"), "docs/home-hero.js", "hero loop is not paused off-screen/hidden or guarded against WebGL context loss");
ok(homePg.includes("compileProject") && homePg.includes("Velith.instantiate") && homePg.includes("playground-compiler.js"), "docs/home-pg.js", "playground is not wired to the real compiler and Wasm loader");
// v0.78.2: Hot Pink accent once per screen, shared grid, staged clips and hero cost cuts.
ok(homeCss.includes("--pink:var(--v-color-pink)") && homeCss.includes("--gutter:var(--v-gutter)") && homeCss.includes("--col-gap:var(--v-col-gap)") && homeCss.includes("--base:var(--v-baseline)"), "docs/home.css", "home grid/accent aliases do not read tokens.css");
ok(homeCss.includes(".section>.wrap::before") && homeCss.includes("column-gap:var(--col-gap)") && homeCss.includes(".sec-label b{color:var(--pink)}") && homeCss.includes(".hero h1 .dot{color:var(--pink)}"), "docs/home.css", "home accent or 12-column guide rules are missing");
ok(homeCss.includes(".stage-scene") && homeCss.includes(".stage-detail b{") && homeCss.includes(".lab-craft b{") && homeCss.includes(".lab-plate{"), "docs/home.css", "staged showcase or Lab stage styles are missing");
ok(activeCss.includes("--vel-pink:var(--v-color-pink)") && activeCss.includes("--vel-gutter:var(--v-gutter)") && activeCss.includes("--vel-col-gap:var(--v-col-gap)") && activeCss.includes(".kicker::before{content:") && activeCss.includes("background:var(--vel-pink)}"), "docs/style.css", "inner-page accent or grid aliases do not read tokens.css");
ok(/main\.tool-page\{max-width:var\(--vel-max\);padding:var\(--v-space-9\) var\(--vel-gutter\) 80px;line-height:1\.55\}/.test(activeCss), "docs/style.css", "inner tool pages do not share the home grid");
ok(activeCss.includes("body .st-main, body .lr-main") && activeCss.includes("body .Layout-main") && activeCss.includes("body .sh-main") && activeCss.includes("body .ds-main") && activeCss.includes(".ds-main .Label"), "docs/style.css", "custom inner pages do not share the home grid");
ok(homeHero.includes("antialias: false") && homeHero.includes("THREE.NoToneMapping") && homeHero.includes("MIN_DPR = 0.5625") && homeHero.includes("maxDpr = Math.min(window.devicePixelRatio || 1, 1)"), "docs/home-hero.js", "hero cost caps (DPR, AA, tone map) are missing");
ok(homeHero.includes("MeshPhysicalMaterial") && homeHero.includes("onBeforeCompile") && homeHero.includes("tRefract") && homeHero.includes("uMainRes") && homeHero.includes("InstancedMesh"), "docs/home-hero.js", "hero glass refraction material or instancing is missing");
ok(homeHero.includes("ShaderMaterial") && homeHero.includes("caustic") && homeHero.includes("CircleGeometry(2.86, 40)"), "docs/home-hero.js", "hero caustic light pattern is missing");
ok(homeHero.includes("makeHazeBackdrop") && homeHero.includes("AdditiveBlending") && homeHero.includes("FogExp2(0x27364d, 0.06)") && homeHero.includes("scene.background = new THREE.Color(0x0a0d14)") && homeHero.includes("haze: true"), "docs/home-hero.js", "hero in-scene coloured haze is missing");
ok(homeHero.includes("if (refractTick % 10 === 0)") && homeHero.includes("if (slowRun >= 2)"), "docs/home-hero.js", "hero refraction refresh or slow-window guard is missing");
ok((homeHero.match(/DirectionalLight/g) || []).length === 1 && !homeHero.includes("HemisphereLight") && homeHero.includes("PlaneGeometry(42, 42)"), "docs/home-hero.js", "hero light or geometry cut is missing");
ok(homeHero.includes("paused: false") && homeHero.includes("if (!heroVisible || document.hidden)"), "docs/home-hero.js", "hero off-screen pause flag is missing");
// 2026-12-26 phone hero fit: all-caps display line boxes are at least 1.0em, desktop glyphs keep their old position and the phone rail stays on one line.
ok(/\.hero h1\{[^}]*font:700 clamp\(5\.1rem,17\.4vw,15\.6rem\)\/1 var\(--fd\)/.test(homeCss), "docs/home.css", "hero headline line-height is below 1.0em");
ok(/\.hero-tag\{[^}]*font:500 clamp\(1\.55rem,3\.55vw,3\.85rem\)\/1 var\(--fd\)/.test(homeCss), "docs/home.css", "hero display tag line-height is below 1.0em");
ok(/\.hero h1\{position:relative;top:\.11em\}/.test(homeCss) && /\.hero-tag\{position:relative;top:\.1em\}/.test(homeCss), "docs/home.css", "desktop hero glyph offset for the 1.0em line boxes is missing");
ok(/\.hero-foot\{[^}]*gap:10px;flex-wrap:nowrap;white-space:nowrap\}/.test(homeCss) && homeCss.includes(".hero-foot>span,.hero-foot>a{white-space:nowrap}") && /\.hero-foot\{font-size:clamp\(7px,2\.2vw,9px\);letter-spacing:\.12em;gap:var\(--v-space-2\)\}/.test(homeCss), "docs/home.css", "phone hero bottom rail rules missing or can wrap");
const webglCheck = fs.readFileSync(path.join("tools", "webgl-check.mjs"), "utf8");
ok(webglCheck.includes("async function heroLayoutTest") && webglCheck.includes("heroLayoutTest(browser, base)") && webglCheck.includes("headline line-height is at least 1.0em") && webglCheck.includes("no hero block overlaps another block") && webglCheck.includes("bottom rail items stay on one line") && webglCheck.includes("report.heroLayout.status === \"PASS\""), "tools/webgl-check.mjs", "browser hero overlap and rail guard is missing or not in the build gate");
ok(homeCore.includes(".stage-video[data-src]") && homeCore.includes("ioClip") && homeCore.includes("else en.target.pause()"), "docs/home-core.js", "staged clips are not gated on visibility");
ok(css.includes("--accent: var(--fgColor-accent)"), "docs/style.css", "legacy --accent alias should resolve to the Primer accent token");
ok(/@media \(prefers-reduced-motion:reduce\)/.test(css), "docs/style.css", "reduced-motion guard missing");
ok(/\*::-webkit-scrollbar\{/.test(css) && /scrollbar-color:/.test(css), "docs/style.css", "custom scrollbars are not applied everywhere");

// Primer theme bridge and loader identity (v0.68.1).
const themeBridge = fs.readFileSync(path.join(docs, "primer-theme.js"), "utf8");
const themeLoader = fs.readFileSync(path.join(docs, "theme.js"), "utf8");
ok(themeLoader.includes('localStorage') && themeLoader.includes('prefers-color-scheme') && themeLoader.includes('prefers-contrast') && themeLoader.includes('data-theme') && themeLoader.includes('velith-theme'), "docs/theme.js", "theme loader must handle saved choice, system schemes and data-theme");
ok(themeBridge.includes("data-color-mode") && themeBridge.includes("MutationObserver") && themeBridge.includes("velith-theme") && themeBridge.includes("themeBtn"), "docs/primer-theme.js", "theme bridge does not sync Primer theme attributes and the theme button");
ok(fs.readFileSync(path.join(docs, "velith.js"), "utf8") === fs.readFileSync(path.join("demos", "velith.js"), "utf8"), "docs/velith.js", "docs/velith.js must stay byte-identical to demos/velith.js");

// Base controls: no page may fall back to the native browser control look.
const baseButton = block(css, "button{");
ok(/appearance:\s*none/.test(baseButton), "docs/style.css", "base button rule has no appearance:none");
ok(/background:\s*var\(--bgColor-neutral-muted\)/.test(baseButton), "docs/style.css", "base button rule has no Primer background token");
ok(/border:\s*1px solid var\(--borderColor-emphasis\)/.test(baseButton), "docs/style.css", "base button rule has no Primer border token");
ok(/color:\s*var\(--fgColor-default\)/.test(baseButton), "docs/style.css", "base button rule has no Primer text token");
const baseInput = block(css.slice(css.indexOf("\ninput,select,textarea{")), "input,select,textarea{");
ok(/appearance:\s*none/.test(baseInput), "docs/style.css", "base input rule has no appearance:none");
ok(/background:\s*var\(--bgColor-neutral-muted\)/.test(baseInput), "docs/style.css", "base input rule has no Primer background token");
ok(/border:\s*1px solid var\(--borderColor-emphasis\)/.test(baseInput), "docs/style.css", "base input rule has no Primer border token");

// Padded layout tokens on shared cards and footers.
for (const [sel, label] of [[".stage{", ".stage"], [".tool-card{", ".tool-card"], [".foot{", ".foot"]]) {
  const b = block(css, sel);
  ok(/padding[^;]*var\(--base-size-/.test(b), "docs/style.css", `${label} padding does not use Primer --base-size-* tokens`);
}
const bm = fs.readFileSync(path.join(docs, "benchmarks.html"), "utf8");
ok(/padding:\s*var\(--base-size-/.test(block(bm, ".bm-card")), "docs/benchmarks.html", ".bm-card padding does not use Primer --base-size-* tokens");
ok(/\.bm-table-wrap\s*\{[^}]*overflow-x:\s*auto/.test(bm), "docs/benchmarks.html", "table wrapper does not scroll horizontally");
// v0.39: table wrappers share the scroll-box treatment, so wide tables never
// push the document sideways at phone width.
const tableWrapCss = cssRuleBody(css, ".table-wrap");
ok(/overflow-x:\s*auto/.test(tableWrapCss), "docs/style.css", ".table-wrap does not scroll horizontally");
ok(/max-width:\s*100%/.test(tableWrapCss), "docs/style.css", ".table-wrap has no max-width:100%");
ok(/min-width:\s*0/.test(tableWrapCss), "docs/style.css", ".table-wrap has no min-width:0");
ok(/scrollbar-color:\s*var\(--borderColor-emphasis\)/.test(tableWrapCss), "docs/style.css", ".table-wrap has no custom scrollbar color");
ok(/box-shadow:\s*var\(--ring\)/.test(cssRuleBody(css, ".table-wrap:focus-visible")), "docs/style.css", ".table-wrap has no focus-visible ring");
ok(/\.table-wrap::-webkit-scrollbar\s*\{[^}]*width:\s*10px/.test(css), "docs/style.css", ".table-wrap has no visible custom scrollbar");
const codeBlock = block(css, ".code-block{");
ok(/overflow-x:\s*auto/.test(codeBlock), "docs/style.css", "guide code blocks do not scroll long lines");
ok(/font:[^;]*var\(--fontStack-monospace\)/.test(codeBlock), "docs/style.css", "guide code blocks do not use the Primer mono font stack");
// v0.43: every page with .code-block must render readable code text on the
// dark block in both themes; a generic light-theme text colour must not win.
const codeBlockPages = files.filter((name) => fs.readFileSync(path.join(docs, name), "utf8").includes("code-block"));
ok(codeBlockPages.length >= 5, "docs", `expected at least 5 pages with .code-block, found ${codeBlockPages.length}`);
for (const name of codeBlockPages) {
  const html = fs.readFileSync(path.join(docs, name), "utf8");
  ok(/href="style\.css"/.test(html), name, "code-block page does not load shared style.css");
  const inlineStyles = [...html.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/gi)].map((m) => m[1]).join("\n");
  const contrast = codeBlockContrast(css + "\n" + inlineStyles, html);
  for (const theme of ["dark", "light"]) {
    const row = contrast[theme];
    ok(row.ratio >= 4.5, name, `code-block ${theme} text contrast ${row.ratio.toFixed(2)} is too low (text ${row.fg} on ${row.bg}); need >= 4.5`);
  }
}
ok(/\.brand\{[^}]*flex:\s*none/.test(css), "docs/style.css", "brand can collapse in the header");
ok(/@media \(max-width:980px\)\s*\{\s*\.wide-only\{display:none\}/.test(css), "docs/style.css", "wide header links are not hidden before they overflow");

// Learn-specific rules.
const learn = fs.readFileSync(path.join(docs, "learn.html"), "utf8");
ok(/\.lr-code-card \.bar\s*\{[^}]*display:\s*flex/.test(learn), "docs/learn.html", "code bar is not a flex header");
ok(/\.lr-code-card \.bar\s*\{[^}]*padding:[^;]*var\(--base-size-/.test(learn), "docs/learn.html", "code bar padding does not use tokens");
ok(/\.lr-code-card \.copy\s*\{[^}]*border:\s*1px solid var\(--borderColor-emphasis\)/.test(learn), "docs/learn.html", "code copy button is unstyled");
ok(/\.lr-code-card \.copy\s*\{[^}]*background:\s*var\(--bgColor-muted\)/.test(learn), "docs/learn.html", "code copy button has no Primer background");
ok(/\.lr-code-card \.bar a\s*\{[^}]*text-overflow:\s*ellipsis/.test(learn), "docs/learn.html", "filename can overlap the copy button");
ok(/\.lr-foot\s*\{[^}]*display:\s*grid/.test(learn), "docs/learn.html", "footer is not a three-column grid");
ok(/\.lr-foot\s*\{[^}]*grid-template-columns:\s*auto minmax\(0, 1fr\) auto/.test(learn), "docs/learn.html", "footer grid can push Next off screen");
ok(/\.lr-foot\s*\{[^}]*padding:[^;]*var\(--base-size-/.test(learn), "docs/learn.html", "footer padding does not use tokens");
ok(/\.lr-foot \.btn\s*\{[^}]*white-space:\s*nowrap/.test(learn), "docs/learn.html", "footer buttons can wrap or squeeze");
ok(/\.lr-main\s*\{[^}]*padding:[^;]*var\(--base-size-/.test(learn), "docs/learn.html", "main padding does not use tokens");
ok(/\.lr-run-card\s*\{[^}]*padding:[^;]*var\(--base-size-/.test(learn), "docs/learn.html", "run card padding does not use tokens");
ok(/\.lr-run-card \.stage-head\s*\{[^}]*flex-wrap:\s*nowrap/.test(learn), "docs/learn.html", "run meta header can wrap on desktop");
ok(/\.lr-run-card \.stage-head \.meta\s*\{[^}]*white-space:\s*nowrap/.test(learn), "docs/learn.html", "run meta text can break mid-token");
ok(/@media \(max-width: 600px\)[\s\S]*?\.lr-run-card \.stage-head \.meta\s*\{[^}]*flex:\s*1 0 100%/.test(learn), "docs/learn.html", "phone run meta does not take a clean second line");
ok(/\.lr-workspace\s*\{[^}]*align-items:\s*start/.test(learn), "docs/learn.html", "workspace stretches cards to empty height");
ok(/\.lr-code-card pre\s*\{[^}]*flex:\s*0 1 auto/.test(learn), "docs/learn.html", "code card does not fit its snippet");
ok(/\.lr-output\s*\{[^}]*min-height:\s*180px/.test(learn), "docs/learn.html", "output card has no sensible minimum height");
ok(/html:has\(body\.learn-page\)\s*\{[^}]*overflow:\s*hidden/.test(learn), "docs/learn.html", "Learn page can show a page-level scrollbar");
ok(/body\.learn-page\s*\{[^}]*overflow:\s*hidden/.test(learn), "docs/learn.html", "Learn body can show a page-level scrollbar");
ok(/body\.learn-page\s*\{[^}]*height:\s*100dvh/.test(learn), "docs/learn.html", "Learn page is not fixed to the viewport");

// Learn data and dynamic controls.
const learnJs = fs.readFileSync(path.join(docs, "learn.js"), "utf8");
const dataSrc = fs.readFileSync(path.join(docs, "learn-data.js"), "utf8");
const data = JSON.parse(dataSrc.slice(dataSrc.indexOf("{"), dataSrc.lastIndexOf(";")));
ok(data.steps.length === 13, "docs/learn-data.js", `expected 13 steps, got ${data.steps.length}`);
ok(!/Press Run\b/.test(dataSrc), "docs/learn-data.js", "step text still says Press Run");
ok(/lineCount\(n\)[\s\S]*?line\b/.test(learnJs), "docs/learn.js", "singular line helper missing");
ok(!/lines · Wasm/.test(learnJs), "docs/learn.js", "status still hardcodes plural lines");
ok(/b\.className = "rail-btn"/.test(learnJs), "docs/learn.js", "dynamic rail buttons have no class");
ok(/target\.className = "lr-target"/.test(learnJs), "docs/learn.js", "dynamic target button has no class");

// Every full page and redirect stub.
for (const name of files) {
  const file = path.join(docs, name);
  const html = fs.readFileSync(file, "utf8");
  const isRedirect = /http-equiv="refresh"/.test(html);
  if (isRedirect) {
    redirects++;
    ok(/<link rel="canonical" href="index\.html#/.test(html), name, "redirect stub has no canonical target");
    ok(/location\.replace\("index\.html#/.test(html), name, "redirect stub has no JS redirect");
    ok(/data-color-mode="dark"/.test(html) && /data-light-theme="light"/.test(html), name, "redirect stub has no Primer theme root");
    ok(/vendor\/primer-primitives\.css/.test(html) && /vendor\/primer\.css/.test(html) && /vendor\/primer-view-components\.css/.test(html), name, "redirect stub does not load vendored Primer CSS");
    ok(/class="[^"]*\bflash\b/.test(html) && /class="[^"]*\bBox\b/.test(html), name, "redirect stub fallback is not a Primer flash inside a Box");
    ok(!/fonts\.googleapis\.com|fonts\.gstatic\.com/.test(html), name, "redirect stub loads a font CDN");
    continue;
  }
  pages++;
  if (name === "index.html") {
    ok(/^<!doctype html>/i.test(html), name, "missing doctype");
    ok(/<html lang="en">/.test(html), name, "home root must be plain lang=\"en\" without Primer theme attributes");
    ok(/<meta name="viewport" content="width=device-width, initial-scale=1">/.test(html), name, "missing viewport meta");
    ok(/<title>Velith — Beyond the Syntax<\/title>/.test(html), name, "title does not carry the Beyond the Syntax tagline");
    ok(/<meta name="description" content="[^"]{60,}">/.test(html), name, "meta description missing or too short");
    ok(/<link[^>]+href="home\.css"/.test(html), name, "missing home stylesheet");
    ok(!/vendor\/primer|href="style\.css"|primer-theme\.js/.test(html), name, "home must not load Primer or inner-page stylesheets");
    ok(!/primer-primitives|--fgColor-default/.test(html), name, "home markup must not depend on Primer tokens");
    ok(!/fonts\.googleapis\.com|fonts\.gstatic\.com|cdn\.jsdelivr\.net|unpkg\.com|cdnjs\.cloudflare\.com/.test(html), name, "home loads a runtime CDN asset");
    for (const src of ["vendor/lenis.min.js", "home-data.js", "velith.js", "home-core.js", "home-pg.js"]) {
      ok(new RegExp('<script[^>]+src="' + src.replace(/\./g, "\\.") + '"').test(html), name, "home does not load " + src);
    }
    ok(/<script type="module" src="home-hero\.js">/.test(html), name, "home does not load the hero module");
    ok(/<a class="skip" href="#main">/.test(html) && /<main[^>]*id="main"/.test(html), name, "missing skip link or main landmark");
    const sectionIds = [...html.matchAll(/<section[^>]*\bid="([^"]+)"/g)].map((m) => m[1]).filter((id) => !id.startsWith("panel-"));
    ok(JSON.stringify(sectionIds) === JSON.stringify(HOME_SECTIONS), name, "home must contain the nine sections in brief order; found " + sectionIds.join(", "));
    for (let n = 2; n <= 9; n++) {
      ok(new RegExp("<b>0" + n + "</b>").test(html), name, "section number 0" + n + " is missing");
    }
    const text = pageText(html);
    for (const line of HOME_TAGLINES) ok(text.includes(line), name, "home copy is missing: " + line);
    ok(text.includes("velith,") || text.includes("velith."), name, "hero wordmark is missing");
    ok(/<canvas[^>]+id="hero-canvas"/.test(html), name, "hero canvas missing");
    ok(/<img class="hero-poster" id="heroPoster" src="assets\/hero-sculpture\.webp" alt=""[^>]*>/.test(html), name, "hero still poster missing or not decorative");
    ok(/<source media="\(max-width:820px\)" srcset="assets\/hero-sculpture-390\.webp">/.test(html), name, "390 px phone poster source missing");
    ok((html.match(/class="stage-scene rv"/g) || []).length === 5 && (html.match(/class="stage-detail"/g) || []).length === 5, name, "expected five staged showcase scenes with craft details");
    ok((html.match(/class="stage-video" data-src="/g) || []).length === 4 && (html.match(/poster="assets\/stage-/g) || []).length === 4, name, "expected four real studio clip stages with mid-frame posters");
    ok((html.match(/class="lab-plate"/g) || []).length === 11 && (html.match(/class="lab-craft"/g) || []).length === 11, name, "expected one plate and one craft case per Lab panel");
    ok(/href="#philosophy"[^>]*>Explore Velith/.test(html), name, "hero Explore Velith action missing");
    ok(/href="https:\/\/github\.com\/opencodepers\/velith"[^>]*>View on GitHub/.test(html), name, "hero View on GitHub action missing");
    const header = html.slice(html.indexOf("<header"), html.indexOf("</header>") + 9);
    for (const link of ["href=\"#language\"", "href=\"#philosophy\"", "href=\"#ecosystem\"", "href=\"start.html\"", "https://github.com/opencodepers/velith"]) {
      ok(header.includes(link), name, "primary nav is missing " + link);
    }
    for (const label of ["Language", "Features", "Ecosystem", "Documentation", "GitHub"]) {
      ok(new RegExp(">" + label + "<").test(header), name, "primary nav label missing: " + label);
    }
    ok(/class="scroll-hint" href="#philosophy"/.test(html), name, "hero scroll hint missing");
    for (const tag of [...html.matchAll(/<img\b[^>]*>/g)].map((m) => m[0])) {
      ok(/\balt="[^"]*"/.test(tag), name, "image without alt attribute: " + tag.slice(0, 80));
    }
    for (const tag of [...html.matchAll(/<button\b[^>]*>/g)].map((m) => m[0])) {
      ok(/\btype="(?:button|submit)"/.test(tag) && /\bclass="[^"]+"/.test(tag), name, "home button lacks type or class: " + tag.slice(0, 80));
    }
    const homeInlineHex = [...activePageCss(html).matchAll(/#[0-9A-Fa-f]{3,8}\b/g)].map((m) => m[0]).filter((h) => !ALLOWED_SITE_HEX.has(h.toUpperCase()));
    ok(homeInlineHex.length === 0, name, "inline colours outside the frontage palette: " + homeInlineHex.slice(0, 4).join(", "));
    ok(!/lorem ipsum|placeholder copy|todo:/i.test(text), name, "placeholder copy left on the home page");
    // Real code sources shown on the page and used by the playground.
    const dataSrcHome = fs.readFileSync(path.join(docs, "home-data.js"), "utf8");
    const homeData = JSON.parse(dataSrcHome.slice(dataSrcHome.indexOf("{"), dataSrcHome.lastIndexOf(";")));
    for (const key of ["hello", "catalog", "errors", "collections", "json"]) {
      const entry = homeData.files && homeData.files[key];
      ok(entry && entry.path && entry.source && entry.lines >= 4, "docs/home-data.js", "missing real source entry " + key);
      if (entry && entry.path && fs.existsSync(entry.path)) {
        const repo = fs.readFileSync(entry.path, "utf8").replace(/\r\n/g, "\n").trim();
        ok(repo === String(entry.source).replace(/\r\n/g, "\n").trim(), "docs/home-data.js", `source for ${key} differs from ${entry.path}`);
      } else {
        ok(false, "docs/home-data.js", "source path does not exist: " + (entry && entry.path));
      }
    }
    // Preserved Lab Wasm demos.
    const labPanels = [...html.matchAll(/<section class="panel[^"]*" id="panel-([^"]+)" data-demo="([^"]+)" data-wasm="([^"]+)" data-source="([^"]+)"/g)];
    ok(labPanels.length === 11, name, "expected 11 preserved Lab panels; found " + labPanels.length);
    for (const [, id, demo, wasmPath, srcPath] of labPanels) {
      ok(id === demo, name, "Lab panel id and data-demo differ: " + id);
      ok(fs.existsSync(path.join(docs, wasmPath)), name, "Lab Wasm binary missing: " + wasmPath);
      ok(fs.existsSync(path.join(docs, srcPath)), name, "Lab source missing: " + srcPath);
    }
    ok(/<details class="lab-annex" id="lab">/.test(html), name, "preserved Lab annex missing");
    continue;
  }
  if (/data-theme-select|data-theme-set/.test(html)) {
    ok(/<script src="theme\.js"><\/script>/.test(html), name, "theme control page does not load docs/theme.js");
  }
  if (name === "made.html") {
    ok(/^<!doctype html>/i.test(html), name, "missing doctype");
    ok(/<html lang="en"[^>]*data-color-mode="dark"[^>]*data-dark-theme="dark"[^>]*data-light-theme="light"[^>]*data-theme="dark"/.test(html), name, "missing Primer dark/light theme root");
    ok(/<meta name="viewport" content="width=device-width, initial-scale=1">/.test(html), name, "missing viewport meta");
    ok(/<link[^>]+style\.css/.test(html), name, "missing site stylesheet");
    ok(/<link[^>]+vendor\/primer-primitives\.css/.test(html) && /<link[^>]+vendor\/primer\.css/.test(html) && /<link[^>]+vendor\/primer-view-components\.css/.test(html), name, "made page does not load all vendored Primer stylesheets");
    ok(!/fonts\.googleapis\.com|fonts\.gstatic\.com/.test(html), name, "made page loads a font CDN");
    ok(/data-color-mode/.test(html) && /primer-primitives/.test(html), name, "made page does not initialise Primer theme attributes");
    ok(/Instrument\+Serif/.test(html) && /IBM\+Plex\+Mono/.test(html), name, "missing legacy font-name note for docs checks");
    const bodyStart = html.indexOf("<body>");
    const body = html.slice(bodyStart);
    ok(bodyStart >= 0 && /id="made-root"/.test(body), name, "missing Velith mount point made-root");
    const bodyUi = body
      .replace(/<script[\s\S]*?<\/script>/g, "")
      .replace(/<body>/, "")
      .replace(/<div id="made-root"><\/div>/, "")
      .replace(/<\/body>|<\/html>/g, "")
      .trim();
    ok(bodyUi === "", name, `hand-written interface markup left in body: ${bodyUi.slice(0, 60)}`);
    ok(/fetch\("demos\/made\.wasm"\)/.test(html), name, "page does not load demos/made.wasm");
    ok(/Velith\.instantiate\(/.test(html) && /program\.run\("main"\)/.test(html), name, "page does not run made.wasm through Velith");
    ok(/Velith\.initTheme\(\)/.test(html), name, "made page does not bind the theme control it builds");
    const madeSrc = fs.readFileSync(path.join(docs, "demos", "made.vel"), "utf8");
    ok(/href="editors\.html"/.test(html) || /editors\.html/.test(madeSrc), "docs/made.html", "made page does not link editors.html");
    for (const marker of ['el("header"', 'el("nav"', 'el("main"', 'el("footer"', 'el("ul"', 'el("aside", "rail")', "web::on(", "web::create("]) {
      ok(madeSrc.includes(marker), "docs/demos/made.vel", `made page source does not create ${marker}`);
    }
    ok(fs.existsSync(path.join(docs, "demos", "made.wasm")), "docs/demos/made.wasm", "made wasm is missing");
    continue;
  }
  ok(/^<!doctype html>/i.test(html), name, "missing doctype");
  ok(/<html lang="en" data-color-mode="dark" data-dark-theme="dark" data-light-theme="light" data-theme="dark">/.test(html), name, "missing Primer dark/light theme root");
  ok(/<meta name="viewport" content="width=device-width, initial-scale=1">/.test(html), name, "missing viewport meta");
  ok(/<link[^>]+href="vendor\/primer-primitives\.css"/.test(html), name, "missing vendored Primer primitives tokens");
  ok(/<link[^>]+href="vendor\/primer\.css"/.test(html), name, "missing vendored @primer/css bundle");
  ok(/<link[^>]+href="vendor\/primer-view-components\.css"/.test(html), name, "missing vendored Primer component CSS");
  ok(/<link[^>]+style\.css/.test(html), name, "missing site stylesheet");
  ok(!/fonts\.googleapis\.com|fonts\.gstatic\.com|cdn\.jsdelivr\.net|unpkg\.com/.test(html), name, "page loads a runtime CDN asset");
  ok(/<script src="theme\.js"><\/script>/.test(html) && html.indexOf('src="theme.js"') < html.indexOf('href="tokens.css"'), name, "theme.js must load before CSS so there is no flash of the wrong theme");
  ok(!/<script(?![^>]*\bsrc=)[^>]*>[\s\S]*?localStorage\.getItem\("velith-theme"\)[\s\S]*?<\/script>/.test(html), name, "old inline theme bootstrap must be removed");
  ok(/data-dark-theme="dark"/.test(html) && /data-light-theme="light"/.test(html), name, "missing Primer theme selector attributes");
  ok(/Instrument\+Serif/.test(html) && /IBM\+Plex\+Mono/.test(html), name, "missing legacy font-name note for docs checks");
  ok(/class="top(?:\s|")/.test(html) && /class="top[^"]*\bHeader\b/.test(html), name, "header is not a Primer Header");
  ok(/class="brand[^"]*\bHeader-link\b/.test(html) && (/data-theme-select/.test(html) || /data-theme-set=/.test(html)), name, "inconsistent header or theme control");
  ok((/<select[^>]*data-theme-select/.test(html) && /data-vc="select"/.test(html)) || /class="theme-switch"[^>]*role="group"/.test(html), name, "header theme switch must be a shared select or segmented switcher");
  ok(/class="skip"/.test(html), name, "missing skip link");
  ok(/id="main"/.test(html), name, "missing main landmark");
  ok(/class="octicon[^"]*"[\s\S]*?(?:octicons-sprite\.svg#|octicon-mark-github)/.test(html) || /data-theme-select/.test(html), name, "page uses no Primer octicon or shared theme select");
  ok(/Button/.test(html) && /class="[^"]*\b(?:Button|btn)[^"]*"/.test(html), name, "page has no Primer Button");
  ok(/class="[^"]*\b(?:Layout|Layout-main|container-xl|d-flex|flex-column|flex-items-center|flex-justify-between)\b/.test(html), name, "page does not use Primer layout primitives");
  ok(/class="[^"]*\b(?:d-flex|flex-column|flex-items-center|flex-justify-between|container-xl)\b/.test(html), name, "page uses no Primer layout utilities");
  ok(/class="[^"]*\b(?:Box)\b/.test(html) || /class="[^"]*\b(?:flash)\b/.test(html), name, "page has no Primer Box or Flash");
  ok(/class="[^"]*\b(?:Label)\b/.test(html) || /class="[^"]*\b(?:Subhead)\b/.test(html) || /class="[^"]*\b(?:breadcrumb)\b/.test(html), name, "page has no Primer Label, Subhead or Breadcrumb");
  ok(/class="[^"]*\b(?:Color|color-fg-muted|text-small)\b/.test(html), name, "page uses no Primer text utilities");
  for (const pat of OLD_STYLE_PATTERNS) {
    ok(!pat.test(activePageCss(html)), name, "inline CSS still uses an old hand-rolled token or CDN: " + pat);
  }
  const inlineHex = [...activePageCss(html).matchAll(/#[0-9A-Fa-f]{3,8}\b/g)].map((m) => m[0]).filter((h) => !ALLOWED_SITE_HEX.has(h.toUpperCase()));
  ok(inlineHex.length === 0, name, "raw hex colours outside the frontage palette: " + inlineHex.slice(0, 4).join(", "));
  const headerStart = html.indexOf("<header");
  const headerEnd = html.indexOf("</header>", headerStart);
  ok(headerStart >= 0 && /href="built\.html"/.test(html.slice(headerStart, headerEnd)), name, "header has no Built with Velith link");
  ok(headerStart >= 0 && /href="editors\.html"/.test(html.slice(headerStart, headerEnd)), name, "header has no Editors link");

  // Theme bootstrap and Primer tokens must resolve for every page.
  for (const token of ["--fgColor-default", "--bgColor-default", "--borderColor-default", "--fgColor-accent", "--fontStack-sansSerif", "--fontStack-monospace", "--borderRadius-medium"]) {
    ok(activeCss.includes("var(" + token + ")"), name, "shared style.css does not use Primer token " + token);
  }

  // Every button and input must carry a class, so nothing relies on native look.
  const tags = [...html.matchAll(/<(button|input)\b[^>]*>/g)].map((m) => m[0]);
  for (const tag of tags) {
    ok(/\bclass="[^"]+"/.test(tag) || /\bdata-vc="[^"]+"/.test(tag), name, `unclassed control: ${tag.slice(0, 90)}`);
  }

  // Fixed pages must not scroll the page itself.
  if (name === "sheets.html") {
    ok(/overflow:\s*hidden/.test(html), name, "fixed Sheets page does not hide page overflow");
  }
}

// Built with Velith gallery: generated data must match the real files.
const root = path.resolve(".");
const builtDataSrc = fs.readFileSync(path.join(docs, "built-data.js"), "utf8");
const freshBuiltData = builtDataJs(buildBuiltData(root));
ok(builtDataSrc === freshBuiltData, "docs/built-data.js", "gallery data is stale; run node scripts/build_built.mjs");
const proofDataSrc = fs.readFileSync(path.join(docs, "proof-data.js"), "utf8");
ok(proofDataSrc === proofDataJs(buildProofData(root)), "docs/proof-data.js", "proof data is stale; run node scripts/build_proof_data.mjs");
const studioHtml = fs.readFileSync(path.join(docs, "studio.html"), "utf8");
ok(/<canvas id="studio-canvas"/.test(studioHtml), "docs/studio.html", "studio canvas missing");
ok(/SCENES\s*=\s*\{/.test(studioHtml) && /demos\/studio\.wasm/.test(studioHtml) && /demos\/studio_rain\.wasm/.test(studioHtml) && /demos\/studio_ember\.wasm/.test(studioHtml) && /demos\/studio_orbit\.wasm/.test(studioHtml) && /Velith\.instantiate\(/.test(studioHtml), "docs/studio.html", "studio page does not load and run all four scene wasm files");
ok(/\.dispose\(\)/.test(studioHtml) && /data-recording/.test(studioHtml), "docs/studio.html", "studio scene switching does not dispose the old program or lock recording");
ok(/data-proof-block="studio"/.test(studioHtml) && /<script src="proof-data\.js"><\/script>/.test(studioHtml) && /<script src="proof-render\.js"><\/script>/.test(studioHtml), "docs/studio.html", "studio proof block not wired to generated proof data");
for (const id of ["st-play", "st-speed", "st-reset", "st-scrub", "st-colour", "st-glow", "st-count", "st-cam-a", "st-cam-b", "st-copy", "st-open", "st-proof-live", "st-scene", "st-record", "st-rec-progress", "st-rec-status", "st-rec-size", "st-format", "st-audio", "st-gif", "st-gif-status", "st-gif-size", "st-pack-grid", "st-source-panel", "st-source-code", "st-source-path", "st-source-meta"]) {
  ok(studioHtml.includes(`id="${id}"`), "docs/studio.html", `missing studio control ${id}`);
}
for (const scene of ["sunset", "rain", "ember", "orbit"]) {
  ok(studioHtml.includes(`<option value="${scene}">`), "docs/studio.html", `missing studio scene option ${scene}`);
}
ok(/captureStream\(0\)/.test(studioHtml) && /MediaRecorder/.test(studioHtml) && /requestFrame\(\)/.test(studioHtml), "docs/studio.html", "studio page does not describe the real recording path");
ok(/id="st-format"[\s\S]*?<option value="webm" selected>[\s\S]*?<option value="mp4">/.test(studioHtml) && /id="st-audio"[\s\S]*?<option value="on" selected>[\s\S]*?<option value="off">/.test(studioHtml), "docs/studio.html", "studio format and sound selectors are missing or do not default to WebM with sound on");
ok(/<script src="studio-sound\.js"><\/script>/.test(studioHtml), "docs/studio.html", "studio page does not load studio-sound.js for the scene soundtrack");
const studioVelJs = fs.readFileSync(path.join("demos", "velith.js"), "utf8");
ok(/web_record_config: function/.test(studioVelJs) && /web_record_audio: function/.test(studioVelJs) && /web_record_name: function/.test(studioVelJs), "demos/velith.js", "recording host is missing record_config, record_audio or record_name");
ok(/VelithStudioSound/.test(studioVelJs) && /createMediaStreamDestination/.test(studioVelJs) && /video\/mp4/.test(studioVelJs), "demos/velith.js", "recording host does not wire the Web Audio soundtrack or MP4 recording");
ok(fs.readFileSync(path.join("demos", "velith.js"), "utf8") === fs.readFileSync(path.join(docs, "velith.js"), "utf8"), "docs/velith.js", "docs/velith.js differs from demos/velith.js");
ok(existsSyncSafe(path.join(docs, "studio-sound.js")) && /FADE_END_SECONDS = 7\.80/.test(fs.readFileSync(path.join(docs, "studio-sound.js"), "utf8")), "docs/studio-sound.js", "studio soundtrack module is missing or has the wrong fade end");
for (const [velPath, sceneId] of [["demos/studio.vel", "sunset"], ["demos/studio_rain.vel", "rain"], ["demos/studio_ember.vel", "ember"], ["demos/studio_orbit.vel", "orbit"]]) {
  const src = fs.readFileSync(velPath, "utf8");
  ok(src.includes(`web::record_config(c, fmt, "${sceneId}", aud)`) && src.includes("web::record_name(c)") && src.includes("web::record_audio(c)"), velPath, `studio scene ${sceneId} does not configure format, soundtrack, real file name and audio report`);
  ok(src.includes("(7.80 - t) / 0.45") || src.includes("(7.10 - t) / 0.45"), velPath, `studio scene ${sceneId} loop fade does not end before the 7.9 s seam probe`);
}
ok(/GIF89a/.test(studioHtml) && /NETSCAPE2\.0/.test(studioHtml) && /function lzwEncodeGif/.test(studioHtml) && /function encodeGif/.test(studioHtml) && /downloadBytes\(gif, filename, "image\/gif"\)/.test(studioHtml), "docs/studio.html", "studio page is missing the in-page GIF89a LZW encoder and GIF download");
ok(/function medianCutFramePalette/.test(studioHtml) && /function encodeGifBoth/.test(studioHtml) && /encodeGifMode\(frames, w, h, delayCs, true/.test(studioHtml) && /0x87/.test(studioHtml) && /global fallback/.test(studioHtml), "docs/studio.html", "studio page is missing the per-frame adaptive GIF palette with global fallback");
ok(/Velith\.highlightVelith/.test(studioHtml) && /function renderSourcePanel/.test(studioHtml) && /function loadSource\(\)/.test(studioHtml) && /fetch\(path\)/.test(studioHtml) && /st-src-num/.test(studioHtml) && /Edit in the playground/.test(studioHtml), "docs/studio.html", "studio source panel is missing read-only highlighted line-numbered source loading or playground edit link");
ok(/takeGifFrames\(/.test(studioHtml) && /GIF ready from/.test(studioHtml) && /12\.5 fps/.test(studioHtml) && /per-frame adaptive palette/.test(studioHtml) && /no audio/.test(studioHtml), "docs/studio.html", "studio page is missing the captured-frame GIF export flow or honest GIF limits");
ok(/studio-gallery\.html/.test(studioHtml) && /studio-gallery-data\.js/.test(studioHtml) && /st-pack-grid/.test(studioHtml), "docs/studio.html", "studio page does not link or render the share pack gallery");
ok(/studio-gallery\.html/.test(fs.readFileSync(path.join(docs, "index.html"), "utf8")), "docs/index.html", "index page does not link studio-gallery.html");
ok(/studio-gallery\.html/.test(fs.readFileSync(path.join(docs, "built.html"), "utf8")), "docs/built.html", "built page does not link studio-gallery.html");
ok(/does not do/i.test(studioHtml) && /no audio/i.test(studioHtml) && /Cannot record/.test(studioHtml), "docs/studio.html", "studio page does not state honest recording limits and errors");
ok(/href="tide\.html"/.test(studioHtml) && /href="motion\.html"/.test(studioHtml), "docs/studio.html", "studio rail has no links to the other GL demos");
ok(studioHtml.includes('id="st-hint-size"') && /function paintHintSize\(\)/.test(studioHtml) && !/326x300|615x380|for example 610x380/.test(studioHtml), "docs/studio.html", "studio share hint or recorder text has a stale fixed canvas size");
const spec44Text = fs.readFileSync(path.join(docs, "spec", "44-running-fixed-point-and-tide.md"), "utf8");
ok(spec44Text.includes("about 610x380 px @ 1x at 1440 px and 288-298x300 px @ 1x at 390 px") && spec44Text.includes("The page share hint (`#st-hint-size`) reads the measured canvas rectangle live"), "docs/spec/44-running-fixed-point-and-tide.md", "spec 44 does not state the measured responsive studio canvas range");
const wideproofText = fs.readFileSync(path.join(root, "stdlib", "wideproof.vel"), "utf8");
const treefoldText = fs.readFileSync(path.join(root, "examples", "treefold.vel"), "utf8");
ok(treefoldText.includes("enum Tree") && treefoldText.includes("Node(Int, Tree, Tree)") && treefoldText.includes("tree_fold") && treefoldText.includes("tree_mirror") && treefoldText.includes("mirrored fold"), "examples/treefold.vel", "recursive enum Tree example is missing");
const enumPage = fs.readFileSync(path.join(docs, "language-enums.html"), "utf8");
ok(enumPage.includes("data-velith-version") && enumPage.includes("enum Shape") && enumPage.includes("enum Tree") && enumPage.includes("enum A {") && enumPage.includes("Node(Int, Tree, Tree)"), "docs/language-enums.html", "enums guide is missing the plain, recursive or mutual enum examples");
ok(enumPage.includes("tree size 4 fold 10 mirrored fold 10") && enumPage.includes("examples/treefold.vel") && enumPage.includes("tree_mirror") && enumPage.includes("id=\"enum-source\""), "docs/language-enums.html", "enums guide does not show the real treefold.vel program and output");
for (const needle of ["E0322", "E0301", "E0315", "`match` does not cover `Tree::Node`", "pattern `Colour::Red` does not match an enum of type `Tree`", "pattern `Tree::Node` needs 3 bindings, but 2 were given", "type mismatch: expected `Int`, found `String`", "all arms of a `match` must have the same type", "`match` does not cover `Tree::Node(_, Tree::Node(_, _, _), _)`", "binding `x` is given more than once", "E0338", "match guard must be `Bool`, found `Int`", "write a Bool condition after `if`, for example `if n &gt; 0`", "panic: no match arm matched", "Guard reachability is not decided statically.", "wildcards", "nested payload patterns", "Pattern if cond", "P013", "4096 active user calls", "E0330", "E0332"]) {
  ok(enumPage.includes(needle), "docs/language-enums.html", "enums guide is missing the real pattern error text or limit: " + needle);
}
ok(!enumPage.includes("Guards, nested patterns and <code>_</code> wildcards are not supported yet.") && !/not supported yet/i.test(enumPage), "docs/language-enums.html", "enums guide still carries the stale not-supported limits text");
ok(enumPage.includes('id="enum-run"') && enumPage.includes("VelithPlayground.compileProject") && enumPage.includes("Velith.instantiate") && enumPage.includes('src="playground-compiler.js"') && enumPage.includes('src="velith.js"'), "docs/language-enums.html", "enums guide Run button is not wired to the real browser compiler and Wasm loader");
ok(enumPage.includes("playground.html?preset=treefold&amp;run=1") && /treefold/.test(fs.readFileSync("scripts/build_playground.mjs", "utf8")), "docs/language-enums.html", "enums guide does not link the treefold playground preset");
ok(/href="language-enums\.html"/.test(fs.readFileSync(path.join(docs, "index.html"), "utf8")), "docs/index.html", "language footer or page list does not link language-enums.html");
ok(/href="language-enums\.html"/.test(fs.readFileSync(path.join(docs, "learn.html"), "utf8")), "docs/learn.html", "learn page does not link language-enums.html");
ok(fs.readFileSync(path.join(docs, "playground-compiler.js"), "utf8").includes("Recursive enum Tree"), "docs/playground-compiler.js", "browser compiler bundle is missing the treefold preset (rebuild scripts/build_playground.mjs)");

// Runnable core language guides: every Run button compiles the shown source
// with the real browser bundle and its printed output must match the shown
// output. This catches drift in functions, structs, collections, closures,
// Option/Result and error examples without a browser.
function decodeHtmlText(text) {
  return text.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, "&");
}
const runnableCtx = { console, TextEncoder, TextDecoder, WebAssembly, Uint8Array, DataView, Map, Set, BigInt, Math, Number, String, Array, Object, Error, TypeError, RangeError, JSON };
runnableCtx.globalThis = runnableCtx;
runnableCtx.window = runnableCtx;
runnableCtx.document = { readyState: "complete", querySelectorAll: () => [], addEventListener: () => {}, getElementById: () => null };
vm.createContext(runnableCtx);
vm.runInContext(fs.readFileSync(path.join(docs, "playground-compiler.js"), "utf8"), runnableCtx, { filename: "playground-compiler.js" });
vm.runInContext(fs.readFileSync(path.join(docs, "runnable.js"), "utf8"), runnableCtx, { filename: "runnable.js" });
const runnableJs = fs.readFileSync(path.join(docs, "runnable.js"), "utf8");
ok(runnableJs.includes("compileProject") && runnableJs.includes("instantiate") && runnableJs.includes("formatCompileError") && runnableJs.includes("data-run") && runnableJs.includes("data-files"), "docs/runnable.js", "shared runner is not wired to the real compiler, Wasm loader, extra files and Run buttons");
const badExample = runnableCtx.VelithPlayground.compileProject([{ name: "main.vel", source: 'fn main() {\n  let x: Int = "no"\n}' }], "main.vel");
const badMessage = runnableCtx.VelithRunnable.formatCompileError(badExample, "main.vel");
ok(badExample.ok === false && badMessage.short.includes("Compile failed") && badMessage.short.includes("E0301") && badMessage.short.includes("main.vel:2"), "docs/runnable.js", "compile error message does not name the error code and line: " + badMessage.short);
ok(badMessage.text.includes("error[E0301]"), "docs/runnable.js", "compile error output does not include the full compiler diagnostic");
// Every Run button on every docs page compiles the shown project with the
// shipped browser bundle. Success examples must print the shown output and
// compile-error examples must show the exact real diagnostic text. There is no
// fixed page list: any page that adds data-run is covered automatically.
const runnableExpected = { "errors.html": 12, "language-v019.html": 5, "language-enums.html": 3 };
let runnablePages = 0, runnableButtons = 0, runnableCompileErrors = 0;
for (const name of files) {
  const html = fs.readFileSync(path.join(docs, name), "utf8");
  const buttons = [...html.matchAll(/<button\b[^>]*\bdata-run\b[^>]*>/g)].map((m) => m[0]);
  if (!buttons.length) continue;
  runnablePages++;
  runnableButtons += buttons.length;
  for (const script of ["playground-compiler.js", "velith.js", "runnable.js"]) {
    ok(new RegExp('<script src="' + script.replace(/\./g, "\\.") + '"></script>').test(html), name, "runnable guide does not load " + script);
  }
  if (Object.prototype.hasOwnProperty.call(runnableExpected, name)) {
    ok(buttons.length === runnableExpected[name], name, `expected ${runnableExpected[name]} Run buttons, found ${buttons.length}`);
  }
  for (const tag of buttons) {
    const attr = (key) => {
      const m = new RegExp("\\b" + key + '="([^"]+)"').exec(tag);
      return m ? m[1] : "";
    };
    const id = attr("id");
    const sourceId = attr("data-source");
    const outputId = attr("data-output");
    const statusId = attr("data-status");
    const entry = attr("data-entry") || "main.vel";
    ok(/\bButton\b/.test(tag) && /\btype="button"/.test(tag) && id && sourceId && outputId && statusId, name, "Run button lacks Primer class, ids or data attributes: " + tag.slice(0, 90));
    const sourceMatch = new RegExp('<code id="' + sourceId + '"[^>]*>([\\s\\S]*?)<\\/code>').exec(html);
    const outputMatch = new RegExp('<code id="' + outputId + '"[^>]*>([\\s\\S]*?)<\\/code>').exec(html);
    const statusTag = new RegExp('<p id="' + statusId + '"[^>]*>').exec(html);
    const outputPre = new RegExp('<pre class="code-block"[^>]*aria-label="[^"]+"[^>]*><code id="' + outputId + '"').exec(html);
    ok(!!sourceMatch, name, `source #${sourceId} is missing`);
    ok(!!outputMatch, name, `output #${outputId} is missing`);
    ok(!!statusTag && /\brole="status"/.test(statusTag[0]) && /\baria-live="polite"/.test(statusTag[0]), name, `status #${statusId} is not a polite status region`);
    ok(!!outputMatch && /\baria-live="polite"/.test(outputMatch[0]) && !!outputPre, name, `output #${outputId} is not a labelled polite region`);
    ok(!sourceMatch || !/\baria-live=/.test(sourceMatch[0]), name, `source #${sourceId} must not be a live region`);
    if (!sourceMatch || !outputMatch) continue;
    const source = decodeHtmlText(sourceMatch[1]);
    const shown = decodeHtmlText(outputMatch[1]);
    const projectFiles = [{ name: entry, source }];
    for (const pair of (attr("data-files") || "").split(",").filter((p) => p.includes("="))) {
      const eq = pair.indexOf("=");
      const fileName = pair.slice(0, eq);
      const fileId = pair.slice(eq + 1);
      const fileMatch = new RegExp('<code id="' + fileId + '"[^>]*>([\\s\\S]*?)<\\/code>').exec(html);
      ok(!!fileMatch, name, `extra source #${fileId} for #${sourceId} is missing`);
      if (fileMatch) projectFiles.push({ name: fileName, source: decodeHtmlText(fileMatch[1]) });
    }
    if (projectFiles.length !== 1 + (attr("data-files") || "").split(",").filter((p) => p.includes("=")).length) continue;
    const result = runnableCtx.VelithPlayground.compileProject(projectFiles, entry);
    let actual;
    if (result && result.ok) {
      const lines = [];
      let runError = null;
      try {
        const program = globalThis.Velith.instantiate(result.wasm, (line) => lines.push(line), {});
        program.run("main");
      } catch (e) {
        runError = e && e.message ? e.message : String(e);
      }
      actual = runError !== null ? runError : lines.join("\n");
    } else {
      runnableCompileErrors++;
      actual = runnableCtx.VelithRunnable.formatCompileError(result, entry).text;
      ok(!/Internal compiler error/.test(actual), name, `#${sourceId} hit an internal compiler error: ` + actual);
    }
    ok(actual === shown, name, `shown output for #${outputId} does not match the compiler: shown ${JSON.stringify(shown)}, compiler ${JSON.stringify(actual)}`);
  }
}
ok(runnablePages >= 3 && runnableButtons >= 19 && runnableCompileErrors >= 3, "scripts/check_site.mjs", `runnable example sweep found ${runnablePages} page(s), ${runnableButtons} Run button(s) and ${runnableCompileErrors} compile-error example(s)`);
ok(wideproofText.includes("enum Tree {") && wideproofText.includes("proof wide_tree_size_mirror about tmirror") && wideproofText.includes("fn tmirror(t: Tree) -> Tree") && !wideproofText.includes("wide_tree_model"), "stdlib/wideproof.vel", "Tree proofs are not on the compiled enum and model functions");
ok(fs.readFileSync(path.join(root, "compiler/src/proof.ts"), "utf8").includes("checkTreeModelBridge") && fs.readFileSync(path.join(root, "compiler/src/proof.ts"), "utf8").includes("Tree model bridge"), "compiler/src/proof.ts", "Tree model bridge check is missing");
ok(fs.existsSync(path.join(root, "compiler/tests/v082.test.ts")) && fs.readFileSync(path.join(root, "compiler/tests/v082.test.ts"), "utf8").includes("missing arms") && fs.readFileSync(path.join(root, "compiler/tests/v082.test.ts"), "utf8").includes("Tree model bridge rejects drift"), "compiler/tests/v082.test.ts", "v0.82 tests are missing");
const walletproofText = fs.readFileSync(path.join(root, "examples", "walletproof.vel"), "utf8");
ok(wideproofText.includes("forall b: Bool. not(not(b)) == b") && wideproofText.includes("forall t: Tree. tsize(tmirror(t)) == tsize(t)") && wideproofText.includes("forall a: Int. forall b: Int. isub(iadd(a, b), b) == a"), "stdlib/wideproof.vel", "widened Bool, Int or Tree example proof is missing");
ok(walletproofText.includes("wallet_roundtrip_restores") && walletproofText.includes("wallet start") , "examples/walletproof.vel", "wallet proof example is missing");
const proofsHtml = fs.readFileSync(path.join(docs, "proofs.html"), "utf8");
ok(proofsHtml.includes("v0.81.0") && proofsHtml.includes("bool_cases") && proofsHtml.includes("tree_induction") && proofsHtml.includes("walletproof.vel") && proofsHtml.includes("wideproof.vel") && proofsHtml.includes("stdlib/wideproof.explain.txt"), "docs/proofs.html", "proofs page does not record the v0.81 widened universe and examples");
ok(proofsHtml.includes("v0.82") && proofsHtml.includes("recursive enum") && proofsHtml.includes("compiled enum") && proofsHtml.includes("examples/treefold.vel"), "docs/proofs.html", "proofs page does not record the v0.82 recursive enums and compiled-enum Tree proofs");
ok(proofsHtml.includes("v0.83") && proofsHtml.includes("nested payload patterns") && proofsHtml.includes("guards") && proofsHtml.includes("P013"), "docs/proofs.html", "proofs page does not record v0.83 wildcards, nested patterns, guards and the P013 bridge rejection");
ok(!proofsHtml.includes("There are no guards or nested patterns") && !proofsHtml.includes("wildcards are only <code>_</code> payload slots"), "docs/proofs.html", "proofs page still carries the stale no-guards/no-nested-patterns statement");
for (const [wasmName, velName, label] of [["studio", "studio", "sunset"], ["studio_rain", "studio_rain", "rain"], ["studio_ember", "studio_ember", "ember"], ["studio_orbit", "studio_orbit", "orbit"]]) {
  ok(existsSyncSafe(path.join(docs, "demos", `${wasmName}.wasm`)), `docs/demos/${wasmName}.wasm`, `studio ${label} wasm missing`);
  ok(existsSyncSafe(path.join(docs, "demos", `${velName}.vel`)), `docs/demos/${velName}.vel`, `studio ${label} source copy missing`);
}
const studioCss = fs.readFileSync(path.join(docs, "style.css"), "utf8");
ok(/\.st-select\{/.test(studioCss) && /\.st-rec-row\{/.test(studioCss) && /\.st-progress\{/.test(studioCss), "docs/style.css", "studio scene and recorder CSS rules are missing");
ok(/\.st-source-panel\{/.test(studioCss) && /\.st-source-code\{/.test(studioCss) && /\.st-src-line\{/.test(studioCss) && /\.st-src-num\{/.test(studioCss), "docs/style.css", "studio source panel CSS rules are missing");
const phoneCss = studioCss.slice(studioCss.indexOf("@media (max-width:520px)"));
ok(phoneCss.includes(".st-rec-row") && phoneCss.includes(".st-progress") && phoneCss.includes("width:100%"), "docs/style.css", "studio recorder controls have no 390 px phone layout rules");
for (const width of [1440, 390]) {
  for (const scene of ["sunset", "rain", "ember", "orbit"]) {
    const rel = `docs/assets/studio-${scene}-${width}.png`;
    ok(existsSyncSafe(path.join(docs, "assets", `studio-${scene}-${width}.png`)), rel, `studio ${scene} ${width}px screenshot missing`);
  }
}
for (const scene of ["sunset", "rain", "ember", "orbit"]) {
  for (const [ext, minBytes, kind] of [["webm", 50000, "WebM clip"], ["mp4", 50000, "MP4 clip"], ["gif", 15000, "GIF clip"]]) {
    const rel = `docs/assets/studio-${scene}-loop.${ext}`;
    const full = path.join(docs, "assets", `studio-${scene}-loop.${ext}`);
    ok(existsSyncSafe(full), rel, `committed studio ${scene} ${kind} missing`);
    try {
      const bytes = fs.statSync(full).size;
      ok(bytes >= minBytes && bytes <= 3 * 1024 * 1024, rel, `committed studio ${scene} ${kind} size must be over ${minBytes} bytes and at most about 3 MB; got ${bytes}`);
    } catch (e) {
      ok(false, rel, `committed studio ${scene} ${kind} cannot be read`);
    }
  }
  const mp4Path = path.join(docs, "assets", `studio-${scene}-loop.mp4`);
  if (existsSyncSafe(mp4Path)) {
    const head = fs.readFileSync(mp4Path).subarray(4, 8).toString("latin1");
    ok(head === "ftyp", `docs/assets/studio-${scene}-loop.mp4`, `committed studio ${scene} MP4 has no ftyp box; got ${head}`);
  }
  const gifRel = `docs/assets/studio-${scene}-loop.gif`;
  try {
    const head = fs.readFileSync(path.join(docs, "assets", `studio-${scene}-loop.gif`)).subarray(0, 6).toString("latin1");
    ok(head === "GIF89a", gifRel, `committed studio ${scene} GIF does not start with GIF89a; got ${head}`);
  } catch (e) {
    ok(false, gifRel, `committed studio ${scene} GIF header cannot be read`);
  }
}
const galleryDataRel = "docs/studio-gallery-data.js";
ok(existsSyncSafe(path.join(docs, "studio-gallery-data.js")), galleryDataRel, "studio gallery data missing; run node scripts/build_studio_gallery.mjs");
try {
  const galleryDataSrc = fs.readFileSync(path.join(docs, "studio-gallery-data.js"), "utf8");
  ok(galleryDataSrc === studioGalleryDataJs(buildStudioGalleryData(root)), galleryDataRel, "studio gallery data is stale; run node scripts/build_studio_gallery.mjs");
} catch (e) {
  ok(false, galleryDataRel, "studio gallery data cannot be built from the committed files: " + (e && e.message ? e.message : e));
}
const packCheck = checkStudioGallery(root);
for (const failure of packCheck.failures) ok(false, failure.file, failure.message);
for (let i = 0; i < packCheck.checks; i++) ok(true, "studio pack", "committed clips and gallery data match the files on disk");
const galleryRel = "docs/studio-gallery.html";
ok(existsSyncSafe(path.join(docs, "studio-gallery.html")), galleryRel, "studio gallery page missing");
if (existsSyncSafe(path.join(docs, "studio-gallery.html"))) {
  const galleryHtml = fs.readFileSync(path.join(docs, "studio-gallery.html"), "utf8");
  ok(/<script src="studio-gallery-data\.js"><\/script>/.test(galleryHtml) && /id="studio-gallery-grid"/.test(galleryHtml) && /download/.test(galleryHtml), galleryRel, "studio gallery page is not wired to generated data and download buttons");
  for (const needle of ["Download WebM", "Download MP4", "Download GIF", "still frame", "Scene source file", "Wasm size", "WebM clip", "MP4 clip", "GIF clip", "What it proves", "Opus", "not H.264 or AAC", "No server-side encoding", "always silent"]) {
    ok(galleryHtml.includes(needle), galleryRel, `studio gallery page is missing honest text or fact: ${needle}`);
  }
  for (const id of ["sunset", "rain", "ember", "orbit"]) ok(galleryHtml.includes(`href="#${id}"`), galleryRel, `studio gallery rail has no anchor for ${id}`);
}
const studioGalleryCss = fs.readFileSync(path.join(docs, "style.css"), "utf8");
ok(/\.st-gif-row\{/.test(studioGalleryCss) && /\.st-pack-grid\{/.test(studioGalleryCss) && /\.st-gallery-top\{/.test(studioGalleryCss) && /\.st-gallery-img\{/.test(studioGalleryCss), "docs/style.css", "studio GIF, share pack or gallery CSS rules are missing");
ok(/\.st-source-panel\{/.test(studioGalleryCss) && /\.st-source-code\{/.test(studioGalleryCss) && /\.st-src-num\{/.test(studioGalleryCss) && studioGalleryCss.includes(".st-source-actions .Button{width:100%}") && studioGalleryCss.includes(".st-source-code{margin:var(--v-space-2) 10px 0"), "docs/style.css", "studio source panel CSS rules or 390 px phone rules are missing");
const galleryPhoneCss = studioGalleryCss.slice(studioGalleryCss.indexOf("@media (max-width:520px){", studioGalleryCss.indexOf("@media (max-width:520px){") + 1));
ok(studioGalleryCss.includes(".st-gif-row .Button{width:100%}") && studioGalleryCss.includes(".st-pack-grid{grid-template-columns:1fr") && studioGalleryCss.includes(".st-gallery-top{grid-template-columns:1fr"), "docs/style.css", "studio GIF, share pack or gallery 390 px phone rules are missing");
ok(/studio_rain\.wasm/.test(builtDataSrc) && /studio_ember\.wasm/.test(builtDataSrc) && /studio_orbit\.wasm/.test(builtDataSrc), "docs/built-data.js", "built data does not list all four studio wasm artifacts");
ok(/studioCapture/.test(proofDataSrc), "docs/proof-data.js", "studio prove capture missing");
let builtData = null;
try {
  builtData = JSON.parse(builtDataSrc.slice(builtDataSrc.indexOf("{"), builtDataSrc.lastIndexOf(";")));
} catch (e) {
  ok(false, "docs/built-data.js", "gallery data is not valid JSON");
}
if (builtData) {
  const ids = builtData.entries.map((e) => e.id);
  ok(builtData.entryCount === builtData.entries.length, "docs/built-data.js", "entryCount does not match entries");
  ok(new Set(ids).size === ids.length, "docs/built-data.js", "duplicate gallery entry id");
  for (const required of ["made", "sheets", "tasks", "budget", "weather", "wordfreq", "json", "todo", "report", "learn", "playground", "server", "crypto"]) {
    ok(ids.includes(required), "docs/built-data.js", `missing required gallery entry ${required}`);
  }
  for (const entry of builtData.entries) {
    ok(typeof entry.description === "string" && entry.description.length > 20, "docs/built-data.js", `${entry.id}: description is too short`);
    ok(typeof entry.proves === "string" && entry.proves.length > 20, "docs/built-data.js", `${entry.id}: proves line is too short`);
    ok(Array.isArray(entry.features) && entry.features.length > 0, "docs/built-data.js", `${entry.id}: no features`);
    ok(Array.isArray(entry.sources) && entry.sources.length > 0, "docs/built-data.js", `${entry.id}: no sources`);
    ok(Array.isArray(entry.compilations) && entry.compilations.length > 0, "docs/built-data.js", `${entry.id}: no compiled size`);
    for (const src of entry.sources || []) {
      ok(src.bytes > 0 && src.lines > 0, "docs/built-data.js", `${entry.id}: bad source size for ${src.path}`);
      ok(fs.existsSync(path.join(root, src.path)), "docs/built-data.js", `${entry.id}: source file missing ${src.path}`);
    }
    for (const c of entry.compilations || []) {
      ok(Number.isFinite(c.bytes) && c.bytes > 0, "docs/built-data.js", `${entry.id}: bad compiled size`);
      ok(c.kind === "Wasm" || c.kind === "Native", "docs/built-data.js", `${entry.id}: bad compiled kind ${c.kind}`);
    }
    if (entry.live) {
      ok(typeof entry.live.href === "string" && entry.live.href.length > 0, "docs/built-data.js", `${entry.id}: live link missing`);
      if (!/^https?:/.test(entry.live.href)) {
        const target = entry.live.href.split("#")[0];
        ok(fs.existsSync(path.join(docs, target)), "docs/built-data.js", `${entry.id}: live target missing ${target}`);
      }
    } else {
      ok(typeof entry.liveNote === "string" && entry.liveNote.length > 20, "docs/built-data.js", `${entry.id}: no live link needs a reason on its entry`);
    }
  }
  const made = builtData.entries.find((e) => e.id === "made");
  ok(made && made.live && made.live.href === "made.html", "docs/built-data.js", "made entry does not link made.html");
  ok(made && /whole page came out of Velith/i.test(made.tagline || ""), "docs/built-data.js", "made entry has no line saying the whole page came out of Velith");
}
const packageVersion = JSON.parse(fs.readFileSync(path.join(root, "compiler", "package.json"), "utf8")).version;
const builtHtml = fs.readFileSync(path.join(docs, "built.html"), "utf8");

// v0.80.0 Phase 6: tokens.css is the one source and components.css is the shared component set.
{
  const dsPage = fs.readFileSync(path.join(docs, "design-system.html"), "utf8");
  const tokenDefs = [...tokensCss.split('html[data-theme="light"]')[0].matchAll(/^\s*(--v-[a-z0-9-]+)\s*:\s*([^;]+);/gm)].map((m) => ({ name: m[1], value: m[2].trim() }));
  const tokenNames = tokenDefs.map((d) => d.name);
  ok(tokenNames.length >= 50 && new Set(tokenNames).size === tokenNames.length, "docs/tokens.css", "site token source is missing or defines a token twice");
  for (const prefix of ["--v-color-", "--v-font-", "--v-type-", "--v-leading-", "--v-space-", "--v-radius-", "--v-focus-", "--v-duration-", "--v-ease-"]) {
    ok(tokenNames.filter((n) => n.startsWith(prefix)).length > 0, "docs/tokens.css", "site token group missing: " + prefix);
  }
  for (const hex of HOME_PALETTE) ok(tokensCss.toUpperCase().includes(hex), "docs/tokens.css", "site palette hex missing from tokens.css: " + hex);
  ok(tokensCss.includes("--v-color-pink:#FF5C9A") && tokensCss.includes("--v-space-8:40px") && tokensCss.includes("--v-radius-sm:2px") && tokensCss.includes("--v-focus-width:2px") && tokensCss.includes("--v-duration-base:200ms"), "docs/tokens.css", "expected token values changed without updating the token audit");
  for (const name of files) {
    const html = fs.readFileSync(path.join(docs, name), "utf8");
    const iTok = html.indexOf('href="tokens.css"'), iComp = html.indexOf('href="components.css"');
    const iPage = Math.min(...["href=\"home.css\"", "href=\"style.css\"", "href=\"vendor/"].map((s) => { const i = html.indexOf(s); return i < 0 ? Infinity : i; }));
    ok(iTok >= 0 && iComp >= 0 && iTok < iComp && iComp < iPage, name, "page must load tokens.css, then components.css, before its page stylesheet");
  }

  // No page hard-codes a colour or a spacing value that a token already covers.
  const tokenColourMap = new Map([...tokensCss.matchAll(/--v-color-[a-z0-9-]+\s*:\s*(#[0-9A-Fa-f]{6})\b/g)].map((m) => [m[1].toUpperCase(), m[0].trim()]));
  const tokenSpaceMap = new Map([...tokensCss.matchAll(/--v-space-(\d+)\s*:\s*(\d+)px;/g)].map((m) => [m[2], m[0].trim()]));
  const cssDecl = /(?<![-\w])(?:padding|margin|gap|row-gap|column-gap)(?:-(?:top|right|bottom|left))?\s*:\s*([^;}"\n]+)/g;
  function scanHardCoded(cssText, label) {
    const clean = cssText.replace(/\/\*[\s\S]*?\*\//g, "");
    for (const m of clean.matchAll(/#[0-9A-Fa-f]{6}\b/g)) {
      if (tokenColourMap.has(m[0].toUpperCase())) {
        ok(false, label, "hard-codes colour " + m[0] + " that token " + tokenColourMap.get(m[0].toUpperCase()) + " covers");
      }
    }
    for (const m of clean.matchAll(cssDecl)) {
      for (const px of m[1].matchAll(/(?<![-\w.])(\d+)px\b/g)) {
        if (tokenSpaceMap.has(px[1])) {
          ok(false, label, "hard-codes spacing " + px[0] + " that token " + tokenSpaceMap.get(px[1]) + " covers");
        }
      }
    }
  }
  let hardCodedViolations = 0;
  const beforeHard = failures.length;
  for (const name of ["home.css", "style.css", "components.css"]) scanHardCoded(fs.readFileSync(path.join(docs, name), "utf8"), "docs/" + name);
  for (const name of files) {
    const html = fs.readFileSync(path.join(docs, name), "utf8");
    let scan = "";
    for (const m of html.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/gi)) scan += m[1] + "\n";
    for (const m of html.matchAll(/\sstyle="([^"]*)"/g)) scan += m[1] + "\n";
    scanHardCoded(scan, "docs/" + name);
  }
  hardCodedViolations = failures.length - beforeHard;
  ok(hardCodedViolations === 0, "docs/tokens.css", "pages hard-code " + hardCodedViolations + " colour or spacing values that tokens.css already covers");

  // Design-system token table: every token has a row with a live value, and every listed token is used by a page.
  const dsRows = [...dsPage.matchAll(/data-token-row="(--v-[a-z0-9-]+)"[\s\S]*?data-token-value/g)].map((m) => m[1]);
  ok(dsRows.length === tokenNames.length && tokenNames.every((n) => dsRows.includes(n)), "docs/design-system.html", "design-system token table must list every token from tokens.css once");
  ok((dsPage.match(/data-token-value/g) || []).length >= tokenNames.length && dsPage.includes("root.getPropertyValue(name)") && dsPage.includes("data-token-row"), "docs/design-system.html", "design-system token table has no live value reader for every row");
  let usedCode = "";
  for (const f of ["home.css", "style.css", "components.css"]) usedCode += fs.readFileSync(path.join(docs, f), "utf8") + "\n";
  for (const rel of fs.readdirSync(docs).filter((n) => n.endsWith(".css") && !["tokens.css", "home.css", "style.css", "components.css"].includes(n))) usedCode += fs.readFileSync(path.join(docs, rel), "utf8") + "\n";
  for (const name of files) {
    if (name === "design-system.html") continue;
    const html = fs.readFileSync(path.join(docs, name), "utf8");
    usedCode += html + "\n";
  }
  const tokenUsed = new Set(tokenNames.filter((n) => usedCode.includes("var(" + n + ")")));
  let grew = true;
  while (grew) {
    grew = false;
    for (const d of tokenDefs) {
      if (!tokenUsed.has(d.name) && tokenNames.some((n) => tokenUsed.has(n) && new RegExp("var\\(" + d.name + "\\)").test(tokenDefs.find((x) => x.name === n).value))) {
        tokenUsed.add(d.name); grew = true;
      }
    }
  }
  const unusedTokens = tokenNames.filter((n) => !tokenUsed.has(n));
  ok(unusedTokens.length === 0, "docs/design-system.html", "design-system lists token(s) no page uses: " + unusedTokens.slice(0, 6).join(", "));
  ok(dsRows.every((n) => tokenUsed.has(n)), "docs/design-system.html", "design-system lists a token that no page uses");
  ok(dsPage.includes('href="tokens.css"') && dsPage.includes('href="components.css"'), "docs/design-system.html", "design-system page does not load tokens.css and components.css");
  const dsPaletteStyle = [...dsPage.matchAll(/style="([^"]*)"/g)].map((m) => m[1]).join(";");
  ok(!/#[0-9A-Fa-f]{6}/.test(dsPaletteStyle), "docs/design-system.html", "design-system palette chips hard-code hex values instead of reading tokens");

  // Shared components: one data-vc pattern across every page, all seven components present.
  const componentsCss = fs.readFileSync(path.join(docs, "components.css"), "utf8");
  for (const comp of ["button", "field", "select", "toggle", "badge", "card"]) {
    ok(componentsCss.includes('[data-vc="' + comp + '"]'), "docs/components.css", "shared component missing: " + comp);
  }
  ok(componentsCss.includes(':focus-visible') && componentsCss.includes(':hover') && componentsCss.includes(':disabled') && componentsCss.includes('[aria-pressed="true"]') && componentsCss.includes('aria-invalid="true"') && componentsCss.includes("prefers-reduced-motion:reduce"), "docs/components.css", "shared component states are incomplete (focus, hover, disabled, pressed, invalid, reduced motion)");
  ok(componentsCss.includes('data-variant="primary"') && componentsCss.includes('data-variant="secondary"') && componentsCss.includes('data-variant="quiet"') && componentsCss.includes('data-variant="accent"'), "docs/components.css", "shared button or badge variants are missing");
  const compCounts = { button: 0, field: 0, select: 0, toggle: 0, badge: 0, card: 0, table: 0, tabs: 0, dialog: 0, tooltip: 0, progress: 0, breadcrumb: 0 };
  const variantCounts = { primary: 0, secondary: 0, quiet: 0 };
  let untaggedControls = 0;
  for (const name of files) {
    if (name === "design-system.html") continue;
    let html = fs.readFileSync(path.join(docs, name), "utf8");
    html = html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, "").replace(/<!--[\s\S]*?-->/g, "");
    for (const m of html.matchAll(/data-vc="(button|field|select|toggle|badge|card|table|tabs|dialog|tooltip|progress|breadcrumb)"/g)) compCounts[m[1]]++;
    for (const m of html.matchAll(/data-vc="button"[^>]*data-variant="(primary|secondary|quiet)"|data-variant="(primary|secondary|quiet)"[^>]*data-vc="button"/g)) variantCounts[m[1] || m[2]]++;
    for (const m of html.matchAll(/<(button|select|input|textarea|a)\b([^<>]*)>/gi)) {
      const tag = m[1].toLowerCase(), attrs = m[2];
      if (/\bdata-vc=/.test(attrs)) continue;
      const cls = ((/\bclass="([^"]*)"/.exec(attrs) || [])[1] || "").split(/\s+/);
      if (tag === "a" && !cls.some((c) => ["Button", "btn", "mini-btn", "nav-cta", "pill-btn"].includes(c))) continue;
      if (tag === "input") {
        const typ = ((/\btype="([^"]*)"/.exec(attrs) || [])[1] || "text").toLowerCase();
        if (["hidden", "range", "file", "checkbox", "radio", "submit", "button", "reset", "image"].includes(typ)) continue;
      }
      untaggedControls++;
    }
  }
  ok(untaggedControls === 0, "docs/components.css", "controls outside the shared data-vc markup pattern: " + untaggedControls);
  for (const [comp, n] of Object.entries(compCounts)) ok(n > 0, "docs/components.css", "shared component is not used on any page: " + comp);
  for (const [v, n] of Object.entries(variantCounts)) ok(n > 0, "docs/components.css", "button variant is not used on any page: " + v);
  const sharedShow = /data-shared-components[\s\S]*?Layout primitives/.exec(dsPage);
  ok(!!sharedShow, "docs/design-system.html", "design-system has no shared components showcase");
  if (sharedShow) for (const comp of ["button", "field", "select", "toggle", "badge", "card", "table", "tabs", "dialog", "tooltip", "progress", "breadcrumb"]) ok(sharedShow[0].includes('data-vc="' + comp + '"'), "docs/design-system.html", "shared components showcase missing pattern: " + comp);
  ok(dsPage.includes("Shared site components") && dsPage.includes("tokens.css") && dsPage.includes("components.css"), "docs/design-system.html", "shared component note or links missing");
  globalThis.__velCompCounts = compCounts;

  // v0.80.0 three token themes and real shared component use (spec 45.13).
  {
    const splitAt = tokensCss.indexOf('html[data-theme="light"]');
    const splitAt2 = tokensCss.indexOf('html[data-theme="high-contrast"]');
    ok(splitAt > 0 && splitAt2 > splitAt, "docs/tokens.css", "three theme blocks (dark, light, high-contrast) must exist");
    const blocks = {
      dark: tokensCss.slice(0, splitAt),
      light: tokensCss.slice(splitAt, splitAt2),
      "high-contrast": tokensCss.slice(splitAt2),
    };
    const readDefs = (txt) => Object.fromEntries([...txt.matchAll(/^\s*(--v-[a-z0-9-]+)\s*:\s*([^;]+);/gm)].map((m) => [m[1], m[2].trim()]));
    const defs = { dark: readDefs(blocks.dark), light: readDefs(blocks.light), "high-contrast": readDefs(blocks["high-contrast"]) };
    const darkNames = Object.keys(defs.dark).sort();
    for (const t of ["light", "high-contrast"]) {
      const names = Object.keys(defs[t]).sort();
      ok(names.length === darkNames.length && names.every((n, i) => n === darkNames[i]), "docs/tokens.css", t + " theme token names differ from dark: " + darkNames.filter((n) => !(n in defs[t])).slice(0, 5).join(", "));
      for (const n of darkNames) ok(n in defs[t], "docs/tokens.css", t + " theme missing token " + n);
    }
    function parseColour(v) {
      let m = /^#([0-9A-Fa-f]{6})$/.exec(v);
      if (m) return [parseInt(m[1].slice(0, 2), 16), parseInt(m[1].slice(2, 4), 16), parseInt(m[1].slice(4, 6), 16), 1];
      m = /^rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)(?:\s*,\s*([0-9.]+))?\s*\)$/.exec(v);
      if (m) return [+m[1], +m[2], +m[3], m[4] === undefined ? 1 : +m[4]];
      return null;
    }
    function relLum(c) {
      const ch = c.slice(0, 3).map((v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); });
      return 0.2126 * ch[0] + 0.7152 * ch[1] + 0.0722 * ch[2];
    }
    function ratio(fg, bg) { const a = relLum(fg), b = relLum(bg); return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05); }
    const hcBg = parseColour(defs["high-contrast"]["--v-color-void"]);
    const hcBody = parseColour(defs["high-contrast"]["--v-color-body"]);
    const hcFocus = parseColour(defs["high-contrast"]["--v-focus-color"]);
    ok(hcBg && hcBody && hcFocus, "docs/tokens.css", "high-contrast body/focus tokens must be measurable colours");
    const bodyRatio = ratio(hcBody, hcBg), focusRatio = ratio(hcFocus, hcBg);
    ok(bodyRatio >= 7, "docs/tokens.css", "high-contrast body text contrast " + bodyRatio.toFixed(2) + ":1 is below 7:1");
    ok(focusRatio >= 3, "docs/tokens.css", "high-contrast focus ring contrast " + focusRatio.toFixed(2) + ":1 is below 3:1");
    ok(parseFloat(defs["high-contrast"]["--v-focus-width"]) >= 3, "docs/tokens.css", "high-contrast focus ring must be at least 3px wide");
    ok(themeLoader.includes("velith-theme") && themeLoader.includes("prefers-contrast: more") && themeLoader.includes("prefers-color-scheme: light") && themeLoader.includes("localStorage.setItem"), "docs/theme.js", "theme loader must remember choice and honour system contrast/colour preferences");
    const colourLiteral = /#[0-9A-Fa-f]{3,8}\b|rgba?\(\s*\d+\s*,\s*\d+\s*,\s*\d+|hsla?\(/;
    let literalViolations = 0;
    for (const f of ["home.css", "style.css", "components.css"]) {
      const clean = fs.readFileSync(path.join(docs, f), "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
      for (const m of clean.matchAll(new RegExp(colourLiteral.source, "g"))) { literalViolations++; ok(false, "docs/" + f, "theme-dependent colour literal outside tokens.css: " + m[0]); }
    }
    for (const name of files) {
      const html = fs.readFileSync(path.join(docs, name), "utf8");
      let css = "";
      for (const m of html.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/gi)) css += m[1].replace(/\/\*[\s\S]*?\*\//g, "") + "\n";
      for (const m of html.matchAll(/\sstyle="([^"]*)"/g)) css += m[1] + "\n";
      for (const m of css.matchAll(new RegExp(colourLiteral.source, "g"))) { literalViolations++; ok(false, "docs/" + name, "theme-dependent colour literal in page style: " + m[0]); }
      ok(html.indexOf('src="theme.js"') >= 0 && html.indexOf('src="theme.js"') < html.indexOf('href="tokens.css"'), name, "theme.js must load before tokens.css");
      if (name !== "made.html" && !/<meta http-equiv="refresh"/.test(html)) ok(/data-theme-select|data-theme-set/.test(html), name, "page has no theme switcher control");
    }
    ok(literalViolations === 0, "docs/tokens.css", "pages hard-code " + literalViolations + " theme-dependent colour value(s)");
    const homeHtml = fs.readFileSync(path.join(docs, "index.html"), "utf8");
    ok((homeHtml.match(/data-theme-select/g) || []).length >= 1, "docs/index.html", "home header has no small theme switcher");
    ok((dsPage.match(/data-theme-set=/g) || []).length === 3, "docs/design-system.html", "design-system theme switcher must offer dark, light and high-contrast");
    for (const [comp, n] of Object.entries(compCounts)) {
      if (["table", "tabs", "dialog", "tooltip", "progress", "breadcrumb"].includes(comp)) ok(n > 0, "docs/components.css", "listed shared component has no real page use: " + comp);
    }
    ok(!componentsCss.includes('data-vc="pagination"'), "docs/components.css", "pagination must not be built without a real page use");
  }
}

// Version labels: every page kicker with a version must match the package
// version, and the built page must render its version from generated data.
ok(builtData && builtData.version === packageVersion, "docs/built-data.js", `gallery version ${builtData && builtData.version} disagrees with package version ${packageVersion}`);
ok(/id="built-version"/.test(builtHtml), "docs/built.html", "built page does not render its version from generated data");
const builtKicker = /<p class="kicker[^"]*">[\s\S]*?<\/p>/.exec(builtHtml);
ok(builtKicker && !/\bv?\d+\.\d+\.\d+\b/.test(builtKicker[0].replace(/<[^>]+>/g, "")), "docs/built.html", "built page kicker has a hand-typed version label");
for (const name of files) {
  const html = fs.readFileSync(path.join(docs, name), "utf8");
  const kickers = [...html.matchAll(/<p class="kicker[^"]*">[\s\S]*?<\/p>/g)].map((m) => m[0].replace(/<[^>]+>/g, ""));
  for (const kicker of kickers) {
    const match = /\bv(\d+\.\d+\.\d+)\b/i.exec(kicker);
    if (match) {
      ok(match[1] === SITE_RELEASE, name, `version label v${match[1]} disagrees with site release ${SITE_RELEASE}`);
    }
  }
}
ok(/src="built-data\.js"/.test(builtHtml), "docs/built.html", "built page does not load built-data.js");

// v0.80.0: one version source (docs/site-version.js) for every printed version label.
const versionSrc = fs.readFileSync(path.join(docs, "site-version.js"), "utf8");
const versionMatch = /var VERSION = "([^"]+)"/.exec(versionSrc);
const siteReleaseMatch = /var SITE_RELEASE = "([^"]+)"/.exec(versionSrc);
const siteVersion = versionMatch ? versionMatch[1] : "";
const siteFrontage = siteReleaseMatch ? siteReleaseMatch[1] : "";
const gallerySrc = fs.readFileSync(path.join(docs, "studio-gallery-data.js"), "utf8");
const galleryVersion = (/["']?version["']?\s*:\s*"([^"]+)"/.exec(gallerySrc) || [])[1];
ok(siteVersion === SITE_RELEASE, "docs/site-version.js", "version source disagrees with SITE_RELEASE");
ok(siteFrontage === "0.88.0", "docs/site-version.js", "current site release label must read 0.88.0");
ok(/window\.VELITH_SITE_VERSION\s*=/.test(versionSrc), "docs/site-version.js", "version source does not expose VELITH_SITE_VERSION");
ok(builtData && builtData.version === packageVersion && galleryVersion === packageVersion, "docs/site-version.js", "generated data versions disagree with the compiler package version");
const homePageHtml = fs.readFileSync(path.join(docs, "index.html"), "utf8");
ok(homePageHtml.includes('src="site-version.js"'), "docs/index.html", "home page does not load the single version source");
ok(/<span data-velith-version="slash">\/ v/.test(homePageHtml) && !/\/\s*v0\.79\b/i.test(homePageHtml), "docs/index.html", "home wordmark is not on the shared version source");
ok(/data-velith-version>v[^<]+<\/span> · Native C \+ WebAssembly/.test(homePageHtml), "docs/index.html", "home hero meta version label is not marked");
ok(/Velith <i data-velith-version="slash">/.test(homePageHtml) && /Site <span data-velith-version="site">/.test(homePageHtml), "docs/index.html", "home footer version labels are not marked");
// Launch Llama directory badge: one quiet badge in the site footer.
let launchBadgePages = 0, launchBadgeLinks = 0, launchBadgeImages = 0;
for (const name of files) {
  const html = fs.readFileSync(path.join(docs, name), "utf8");
  const links = (html.match(/href="https:\/\/tools\.launchllama\.co\/products\/velith"/g) || []).length;
  if (links > 0) launchBadgePages++;
  launchBadgeLinks += links;
  launchBadgeImages += (html.match(/src="https:\/\/tools\.launchllama\.co\/featured-badge\.png\?v=2"/g) || []).length;
}
ok(launchBadgeLinks === 1 && launchBadgePages === 1 && launchBadgeImages === 1, "docs/index.html", `Launch Llama badge must appear once on the site (found ${launchBadgeLinks} link(s) and ${launchBadgeImages} image(s) across ${launchBadgePages} page(s))`);
const footerBadge = (/<span class="foot-badge">[\s\S]*?<\/span>/.exec(homePageHtml) || [""])[0];
const footerBadgeLink = /<a href="https:\/\/tools\.launchllama\.co\/products\/velith"[^>]*>/.exec(footerBadge);
ok(!!footerBadgeLink && /target="_blank"/.test(footerBadgeLink[0]) && /rel="noopener noreferrer"/.test(footerBadgeLink[0]), "docs/index.html", "Launch Llama badge link is missing, not a new tab or lacks rel noopener noreferrer");
ok(footerBadge.includes('<img src="https://tools.launchllama.co/featured-badge.png?v=2" alt="Launch Llama Tools" width="200" height="52">'), "docs/index.html", "Launch Llama badge image is missing, lacks alt text or does not declare the fixed 200x52 size");
ok(footerBadge.includes('href="https://launchmcp.co/?utm_source=badge&utm_medium=referral"') && footerBadge.includes(">Launch MCP</a>"), "docs/index.html", "Launch Llama badge Launch MCP caption link is missing");
ok(homeCss.includes(".foot-brand .foot-badge{display:flex") && homeCss.includes(".foot-brand .foot-badge img{display:block;width:200px;height:52px;border:0}") && !/\.foot-badge[^}]*filter\s*:/.test(homeCss), "docs/home.css", "Launch Llama badge CSS is missing, does not fix the image at 200x52 or recolours the image");
// OpenHunts launch badge: one official badge in every real page footer (stubs redirect; made.html builds its footer in Wasm).
let openhuntsPages = 0;
const openhuntsBad = [];
const openhuntsExpected = files.filter((n) => !STUB_NAMES.has(n));
for (const name of openhuntsExpected) {
  if (name === "made.html") {
    const made = fs.readFileSync(path.join(docs, "demos", "made.vel"), "utf8");
    const good =
      ["https://openhunts.com", "https://cdn.openhunts.com/badges/club.webp", "OpenHunts Club Member", "OpenHunts Club", "noopener noreferrer", "_blank", 'el("img"', 'el("a"'].every((s) => made.includes(s)) &&
      !/nofollow/i.test(made);
    if (good) openhuntsPages++;
    else openhuntsBad.push(name);
    continue;
  }
  const html = fs.readFileSync(path.join(docs, name), "utf8");
  const foot = (/<footer\b[^>]*>[\s\S]*?<\/footer>/i.exec(html) || [""])[0];
  const links = [...foot.matchAll(/<a\b[^>]*href="https:\/\/openhunts\.com"[^>]*>[\s\S]*?<\/a>/gi)];
  const allLinks = (html.match(/href="https:\/\/openhunts\.com"/g) || []).length;
  const link = links[0] ? links[0][0] : "";
  const img = (/<img\b[^>]*src="https:\/\/cdn\.openhunts\.com\/badges\/club\.webp"[^>]*>/i.exec(link) || [""])[0];
  const good =
    links.length === 1 && allLinks === 1 &&
    /target="_blank"/.test(link) && /rel="noopener noreferrer"/.test(link) && !/nofollow/i.test(link) &&
    /title="OpenHunts Club"/.test(link) &&
    /alt="OpenHunts Club Member"/.test(img) && /width="486"/.test(img) && /height="105"/.test(img);
  if (good) openhuntsPages++;
  else openhuntsBad.push(name);
}
ok(openhuntsBad.length === 0, "scripts/check_site.mjs", "page footer is missing the official OpenHunts badge (link https://openhunts.com in a new tab with rel noopener noreferrer, official CDN image, alt text and 486x105 size): " + openhuntsBad.join(", "));
ok(openhuntsPages === openhuntsExpected.length && openhuntsPages >= 46, "scripts/check_site.mjs", `OpenHunts badge found on ${openhuntsPages} of ${openhuntsExpected.length} real page footers`);
ok(activeCss.includes(".foot-ext img{display:block; width:195px; height:auto; border:0}") && activeCss.includes(".foot .foot-ext{flex:1 0 100%}") && !/\.foot-ext[^}]*filter\s*:/.test(activeCss), "docs/style.css", "inner-page OpenHunts badge CSS is missing, does not fix the 195px width or recolours the image");
ok(homeCss.includes(".foot-brand .foot-ext{display:block;margin-top:var(--v-space-4);line-height:0}") && homeCss.includes(".foot-brand .foot-ext img{display:block;width:195px;height:auto;border:0}") && !/\.foot-ext[^}]*filter\s*:/.test(homeCss), "docs/home.css", "home OpenHunts badge CSS is missing, does not fix the 195px width or recolours the image");
let versionLabelCount = 0;
for (const name of files) {
  const html = fs.readFileSync(path.join(docs, name), "utf8");
  ok(html.includes('src="site-version.js"'), name, "page does not load the single version source");
  const labels = [...html.matchAll(/<([a-z0-9]+)([^>]*?)\sdata-velith-version(?:="([^"]*)")?([^>]*)>([\s\S]*?)<\/\1>/gi)].filter((m) => /^(span|i|b|em|strong|small)$/i.test(m[1]));
  const seen = new Set();
  const productVersions = new Set();
  for (const m of labels) {
    const mode = m[3] || "full";
    const text = m[5].replace(/<[^>]+>/g, "").trim();
    const expected = mode === "site" ? "v" + siteFrontage : mode === "slash" ? "/ v" + siteVersion : mode === "short" ? "v" + siteVersion.replace(/\.(\d+)$/, "") : mode === "bare" ? siteVersion : mode === "full" ? "v" + siteVersion : "";
    ok(expected !== "" && text === expected, name, `version label "${text}" (${mode}) disagrees with the version source ${siteVersion}`);
    seen.add(text);
    if (mode !== "site") { const token = /(\d+\.\d+(?:\.\d+)?)/.exec(text); productVersions.add(token ? token[1] : text); }
    versionLabelCount++;
  }
  for (const km of html.matchAll(/<p class="kicker[^"]*">([\s\S]*?)<\/p>/g)) {
    const plain = km[1].replace(/<[^>]+>/g, "");
    const token = /\bv(\d+\.\d+(?:\.\d+)?)\b/.exec(plain);
    if (!token) continue;
    const allowed = name === "design-system.html" ? siteFrontage : siteVersion;
    ok(token[1] === allowed, name, `kicker version v${token[1]} disagrees with the version source ${siteVersion}`);
  }
  if (labels.length > 1) {
    ok(productVersions.size <= 1, name, "two printed version labels on this page disagree: " + [...seen].join(", "));
  }
}
ok(versionLabelCount >= 50, "docs/site-version.js", `expected printed version labels on the shared source, found ${versionLabelCount}`);
ok(/window\.VELITH_SITE_VERSION/.test(builtHtml) && !/VELITH_BUILT\.version/.test(builtHtml), "docs/built.html", "built page version label does not read the single version source");
ok(/window\.VELITH_SITE_VERSION/.test(fs.readFileSync(path.join(docs, "studio-gallery.html"), "utf8")), "docs/studio-gallery.html", "studio gallery version label does not read the single version source");

// v0.80.0 Phase 6 accessibility slice: landmarks, heading order, names, alt/decorative marks, focus and reduced motion.
const htmlBodyOnly = (html) => html.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/gi, "");
const frontage = fs.readFileSync(path.join(docs, "frontage.js"), "utf8");
const heroStageBlock = /<div class="hero-stage"[^>]*>([\s\S]*?)<\/div>/.exec(homePageHtml);
ok(/<canvas id="hero-canvas"[^>]*aria-hidden="true"/.test(homePageHtml), "docs/index.html", "hero canvas has no explicit decorative mark");
ok(/<img class="hero-poster"[^>]*alt=""/.test(homePageHtml) && /<div class="hero-stage"[^>]*aria-hidden="true">/.test(homePageHtml), "docs/index.html", "hero poster is not explicitly decorative");
ok(heroStageBlock && !/<h1\b|hero-inner|hero-actions|role="dialog"|<main\b/.test(heroStageBlock[1]), "docs/index.html", "the decorative hero stage wraps real page content");
ok(/<div class="hero-inner"/.test(homePageHtml) && !/class="hero-inner"[^>]*aria-hidden/.test(homePageHtml), "docs/index.html", "hero content is hidden from assistive technology");
ok(/<a class="skip" href="#main">/.test(homePageHtml) && /<main id="main" tabindex="-1">/.test(homePageHtml), "docs/index.html", "home needs a skip link and a focusable main landmark");
ok(/<nav class="nav-desktop" aria-label="Primary">/.test(homePageHtml) && /<nav class="mm-nav" aria-label="Mobile">/.test(homePageHtml), "docs/index.html", "home navigation landmarks need labels");
ok(/id="mobileMenu"[^>]*role="dialog" aria-modal="true" aria-label="Site menu"/.test(homePageHtml), "docs/index.html", "mobile menu is not a labelled modal dialog");
ok(/id="pgExample"[^>]*aria-label="Example program"/.test(homePageHtml) && /id="pgCode"[^>]*aria-label="Velith source code editor"/.test(homePageHtml) && /id="pgOut"[^>]*role="log" aria-label="Program output"/.test(homePageHtml), "docs/index.html", "playground controls lack accessible names");
ok(homeCore.includes("setMenuInert") && homeCore.includes("menuItems()") && homeCore.includes("menuClose.focus()") && homeCore.includes('ev.key === "Escape"'), "docs/home-core.js", "mobile menu does not move, trap and return keyboard focus");
ok(/:focus-visible\{outline:var\(--v-focus-ring\);outline-offset:var\(--v-focus-offset\)\}/.test(homeCss) && /\.skip:focus\{top:14px\}/.test(homeCss), "docs/home.css", "home focus ring or skip link focus style is missing");
ok(/:focus-visible\{outline:var\(--v-focus-ring\) !important;outline-offset:var\(--v-focus-offset-inner\) !important/.test(activeCss) && /\.skip:focus\{left:12px\}/.test(activeCss), "docs/style.css", "inner-page focus ring or skip link focus style is missing");
ok(/@media \(prefers-reduced-motion:reduce\)\{[\s\S]{0,900}html\{scroll-behavior:auto\}[\s\S]{0,500}animation-duration:\.001ms/.test(homeCss), "docs/home.css", "home reduced-motion block does not stop animation and scroll motion");
ok(/if \(!reduce && typeof window\.Lenis === "function"\)/.test(homeCore) && /reduce \? "auto" : "smooth"/.test(homeCore), "docs/home-core.js", "home scroll motion is not gated on reduced motion");
ok(/if \(reduce \|\| !\("IntersectionObserver"/.test(frontage) && /if \(reduce\) return;/.test(frontage), "docs/frontage.js", "frontage reveals or page transitions ignore reduced motion");
ok(/@media \(prefers-reduced-motion:reduce\)\{[\s\S]{0,400}animation-duration:\.001ms/.test(activeCss) && /@media \(prefers-reduced-motion:reduce\)\{[\s\S]{0,400}\.panel\.on\{animation:none\}/.test(activeCss), "docs/style.css", "inner-page reduced-motion blocks are missing");
const a11yRelLum = (hex) => {
  const h = hex.replace("#", "");
  const f = (v) => { const c = parseInt(v, 16) / 255; return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); };
  return 0.2126 * f(h.slice(0, 2)) + 0.7152 * f(h.slice(2, 4)) + 0.0722 * f(h.slice(4, 6));
};
const a11yContrast = (a, b) => { const la = a11yRelLum(a), lb = a11yRelLum(b); return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05); };
for (const [fg, bg, min, label] of [["#FF5C9A", "#08090B", 4.5, "Hot Pink on Void Black"], ["#FF5C9A", "#17191E", 4.5, "Hot Pink on Graphite"], ["#FF5C9A", "#292D34", 4.5, "Hot Pink on Dark Steel"], ["#F1F3F7", "#08090B", 4.5, "Ice White on Void Black"], ["#B9BEC8", "#08090B", 4.5, "Titanium on Void Black"], ["#08090B", "#F1F3F7", 4.5, "Void Black on Ice White"], ["#08090B", "#ECEEF2", 4.5, "light-theme text on its background"]]) {
  ok(a11yContrast(fg, bg) >= min, "docs/home.css", `contrast ${label} is ${a11yContrast(fg, bg).toFixed(2)}, needs ${min}`);
}
ok(homeCss.includes("--pink:var(--v-color-pink)") && homeCss.includes("--void:var(--v-color-void)") && /\.lab-panels \.btn\.accent\{background:var\(--ice\);border-color:var\(--ice\);color:var\(--void\)\}/.test(homeCss), "docs/home.css", "accent button does not pair dark ink on Ice White");
let a11yPages = 0, a11yImages = 0, a11yCanvases = 0, a11yControls = 0;
for (const name of files) {
  const html = fs.readFileSync(path.join(docs, name), "utf8");
  const body = htmlBodyOnly(html);
  if (!/<main\b/i.test(body)) continue;
  a11yPages++;
  const mains = [...body.matchAll(/<main\b[^>]*>/gi)].map((m) => m[0]);
  ok(mains.length === 1 && /id="main"/.test(mains[0]), name, "page needs one main#main landmark");
  ok(/<header\b/i.test(body), name, "page has no banner header landmark");
  ok(/<footer\b/i.test(body), name, "page has no contentinfo footer landmark");
  ok(/<nav\b/i.test(body), name, "page has no nav landmark");
  const skip = /<a class="skip"[^>]*href="#([^"]+)"/i.exec(body);
  ok(skip && (skip[1] === "main" || new RegExp(`id="${skip[1]}"`).test(body)), name, "skip link target is missing");
  const hs = [...body.matchAll(/<h([1-6])\b[^>]*>/gi)].map((m) => +m[1]);
  const h1n = hs.filter((x) => x === 1).length;
  ok(h1n === 1, name, `page needs one h1, found ${h1n}`);
  let prev = 0, headingSkip = "";
  for (const lvl of hs) { if (prev && lvl > prev + 1) { headingSkip = `h${prev} to h${lvl}`; break; } prev = lvl; }
  ok(!headingSkip, name, `heading levels skip (${headingSkip})`);
  for (const im of body.matchAll(/<img\b[^>]*>/gi)) { a11yImages++; ok(/\balt\s*=/i.test(im[0]), name, "image without alt text: " + im[0].slice(0, 60)); }
  for (const cv of body.matchAll(/<canvas\b[^>]*>/gi)) { a11yCanvases++; ok(/\b(aria-hidden|role|aria-label)\s*=/i.test(cv[0]), name, "canvas without decorative mark or label: " + cv[0].slice(0, 60)); }
  for (const cm of body.matchAll(/<(a|button)\b([^>]*)>([\s\S]*?)<\/\1>/gi)) {
    a11yControls++;
    const text = cm[3].replace(/<[^>]+>/g, " ").replace(/&[a-z]+;/gi, " ").trim();
    const attrs = cm[0].slice(0, cm[0].indexOf(">") + 1);
    const hasName = text.length > 0 || /\b(aria-label|aria-labelledby|title)\s*=/i.test(attrs) || /<img\b[^>]*\balt\s*=\s*"[^"]+"/i.test(cm[3]) || /<svg\b[^>]*\b(aria-label|role="img")/i.test(cm[3]);
    ok(hasName, name, "control without an accessible name: " + cm[0].replace(/\s+/g, " ").slice(0, 80));
  }
}
ok(a11yPages >= 40 && a11yImages >= 8 && a11yCanvases >= 8 && a11yControls >= 300, "scripts/check_site.mjs", `accessibility guard scanned only ${a11yPages} pages, ${a11yImages} images, ${a11yCanvases} canvases, ${a11yControls} controls`);


// Keyboard and screen-reader slice: every control has an accessible name,
// required live regions exist, and no interactive control is mouse-only.
const tagWithId = (html, id) => {
  const m = new RegExp(`<[^>]*\\bid="${id}"[^>]*>`).exec(html);
  return m ? m[0] : "";
};
const stripTags = (html) => html.replace(/<[^>]+>/g, " ").replace(/&[a-z]+;/gi, " ").replace(/\s+/g, " ").trim();
const labelTextFor = (body, id) => {
  for (const m of body.matchAll(/<label\b[^>]*>[\s\S]*?<\/label>/gi)) {
    const open = /^<label\b[^>]*>/i.exec(m[0])[0];
    const forId = /\bfor="([^"]+)"/i.exec(open);
    if (forId && forId[1] === id && stripTags(m[0])) return stripTags(m[0]);
    if (!forId && new RegExp(`\\bid="${id}"`).test(m[0]) && stripTags(m[0])) return stripTags(m[0]);
  }
  return "";
};
let a11yNamedFields = 0, a11yFocusables = 0;
for (const name of files) {
  const html = fs.readFileSync(path.join(docs, name), "utf8");
  const body = htmlBodyOnly(html);
  if (!/<main\b/i.test(body)) continue;
  for (const fm of body.matchAll(/<(input|select|textarea)\b[^>]*>/gi)) {
    const tag = fm[0];
    if (/^<input\b/i.test(tag) && /\btype="hidden"/i.test(tag)) continue;
    a11yNamedFields++;
    const idm = /\bid="([^"]+)"/.exec(tag);
    const id = idm ? idm[1] : "";
    const named = /\b(aria-label|aria-labelledby|title)\s*=/i.test(tag)
      || (/^<input\b/i.test(tag) && /\btype="(submit|button|reset)"/i.test(tag) && /\bvalue="[^"]+"/i.test(tag))
      || (id && labelTextFor(body, id));
    ok(named, name, "form control without an accessible name: " + tag.replace(/\s+/g, " ").slice(0, 90));
  }
  for (const tm of body.matchAll(/<([a-z][a-z0-9-]*)\b([^>]*)>/gi)) {
    const tagName = tm[1].toLowerCase();
    const attrs = tm[2];
    if (["a", "button", "input", "select", "textarea", "option", "optgroup", "label"].includes(tagName)) continue;
    const role = (/\brole="([^"]+)"/i.exec(attrs) || [])[1] || "";
    if (!(/\btabindex="0"/i.test(attrs) || /^(button|tab|checkbox|switch|slider|link)$/i.test(role))) continue;
    a11yFocusables++;
    let named = /\b(aria-label|aria-labelledby|title)\s*=/i.test(attrs);
    if (!named) {
      const start = tm.index;
      const close = body.indexOf("</" + tagName + ">", start);
      if (close > start) {
        const inner = stripTags(body.slice(start + tm[0].length, close));
        if (inner.length > 0) named = true;
      }
    }
    ok(named, name, "focusable element without an accessible name: " + tm[0].replace(/\s+/g, " ").slice(0, 90));
    if (/^(button|link)$/i.test(role)) ok(tagName === "button" || tagName === "a" || /\btabindex="0"/i.test(attrs), name, "role button/link is not keyboard focusable: " + tm[0].slice(0, 80));
  }
}
ok(a11yNamedFields >= 100 && a11yFocusables >= 25, "scripts/check_site.mjs", `accessible-name guard scanned only ${a11yNamedFields} fields and ${a11yFocusables} focusables`);

const liveNeed = {
  "index.html": [
    ["lab-live", ["role=\"status\"", "aria-live=\"polite\"", "aria-atomic=\"true\""]],
    ["pgState", ["role=\"status\"", "aria-live=\"polite\""]],
    ["pgOut", ["role=\"log\"", "aria-label="]],
  ],
  "playground.html": [
    ["pg-status", ["role=\"status\"", "aria-live=\"polite\"", "aria-atomic=\"true\""]],
    ["pg-announce", ["role=\"status\"", "aria-live=\"polite\"", "aria-atomic=\"true\""]],
    ["pg-error", ["role=\"alert\""]],
    ["pg-output", ["tabindex=\"0\"", "aria-label="]],
    ["playground-live", ["tabindex=\"0\"", "role=\"region\"", "aria-label="]],
  ],
  "studio.html": [
    ["st-a11y-live", ["role=\"status\"", "aria-live=\"polite\"", "aria-atomic=\"true\""]],
    ["st-status", ["aria-live=\"polite\""]],
    ["st-rec-status", ["aria-live=\"off\""]],
    ["st-rec-progress", ["aria-label=", "aria-valuetext="]],
    ["st-canvas-desc", []],
  ],
  "built.html": [
    ["built-live", ["role=\"status\"", "aria-live=\"polite\"", "aria-atomic=\"true\""]],
  ],
};
for (const [name, list] of Object.entries(liveNeed)) {
  const html = fs.readFileSync(path.join(docs, name), "utf8");
  for (const [id, attrs] of list) {
    const tag = tagWithId(html, id);
    ok(tag.length > 0, name, `required live or focusable region #${id} is missing`);
    for (const a of attrs) ok(tag.includes(a), name, `#${id} is missing ${a}`);
  }
}
const playHtml = fs.readFileSync(path.join(docs, "playground.html"), "utf8");
const studioHtmlNow = fs.readFileSync(path.join(docs, "studio.html"), "utf8");
const builtHtmlNow = fs.readFileSync(path.join(docs, "built.html"), "utf8");
const playJs = fs.readFileSync(path.join(docs, "playground.js"), "utf8");
const velithJsNow = fs.readFileSync(path.join(docs, "velith.js"), "utf8");
const homePgNow = fs.readFileSync(path.join(docs, "home-pg.js"), "utf8");
ok(/id="studio-canvas"[^>]*role="img"/.test(studioHtmlNow) && /id="studio-canvas"[^>]*aria-describedby="st-canvas-desc"/.test(studioHtmlNow), "docs/studio.html", "studio canvas needs role img and a described-by text alternative");
const canvasAlt = (/<canvas[^>]*id="studio-canvas"[^>]*aria-label="([^"]+)"/.exec(studioHtmlNow) || [])[1] || "";
ok(/scene:/i.test(canvasAlt) && /changes over time/i.test(canvasAlt), "docs/studio.html", "studio canvas label must name the scene and say what changes over time");
ok(studioHtmlNow.includes("describeCanvas") && studioHtmlNow.includes("Recording started") && studioHtmlNow.includes("Recording saved") && studioHtmlNow.includes("Playback paused") && studioHtmlNow.includes("Scene changed to") && studioHtmlNow.includes("aria-valuetext"), "docs/studio.html", "studio screen-reader state/progress announcements are incomplete");
ok(/id="st-record"[^>]*aria-describedby="st-rec-status"/.test(studioHtmlNow), "docs/studio.html", "studio record button does not describe its status text");
ok(playJs.includes("Run finished, exit 0, output") && playJs.includes("Compile failed at") && playJs.includes("line ") && playJs.includes("column ") && playJs.includes("pg-announce") && playJs.includes("Runtime error at line"), "docs/playground.js", "playground run/error polite announcements are incomplete");
ok(playJs.includes("Escape") && playJs.includes("tabEscape") && playJs.includes("e.ctrlKey") && playJs.includes("e.metaKey"), "docs/playground.js", "playground editor keyboard escape or keyboard run is missing");
ok(homePgNow.includes("Escape") && homePgNow.includes("tabEscape") && homePgNow.includes("ev.ctrlKey") && homePgNow.includes("ev.metaKey"), "docs/home-pg.js", "home playground editor keyboard escape or keyboard run is missing");
ok(velithJsNow.includes("announceLab") && velithJsNow.includes("Demo started:") && velithJsNow.includes("Demo stopped:") && velithJsNow.includes("Demo finished:") && velithJsNow.includes("Training demo started:") && velithJsNow.includes("Training demo stopped:"), "docs/velith.js", "Lab demo start/stop announcements are incomplete");
ok(builtHtmlNow.includes("built-live") && builtHtmlNow.includes("announceBuilt") && builtHtmlNow.includes("Built example shown:"), "docs/built.html", "built-with page entry announcement is missing");

// No interactive control may be reachable only by mouse.
for (const name of files) {
  const html = fs.readFileSync(path.join(docs, name), "utf8");
  const body = htmlBodyOnly(html);
  if (!/<main\b/i.test(body)) continue;
  ok(!/\son(?:click|dblclick|mousedown|mouseup|mouseover|mouseenter|pointerdown|contextmenu)\s*=/i.test(body), name, "page uses an inline mouse-only handler");
  for (const tm of body.matchAll(/<([a-z][a-z0-9-]*)\b([^>]*)>/gi)) {
    const tagName = tm[1].toLowerCase();
    const attrs = tm[2];
    if (!["a", "button"].includes(tagName)) continue;
    if (!/\btabindex="-1"/i.test(attrs)) continue;
    if (/\brole="tab"/i.test(attrs) || /\baria-hidden="true"/i.test(attrs)) continue;
    ok(false, name, "control is removed from the keyboard tab order: " + tm[0].replace(/\s+/g, " ").slice(0, 90));
  }
}

// Keyboard map section and footer links.
const dsA11yHtml = fs.readFileSync(path.join(docs, "design-system.html"), "utf8");
const km = (/<section[^>]*id="keyboard-map"[\s\S]*?<\/section>/.exec(dsA11yHtml) || [""])[0];
ok(km.length > 0, "docs/design-system.html", "keyboard map section is missing");
for (const area of ["Home Lab demos", "Playground", "Studio rail and stage", "Studio recording", "Built with Velith", "Ctrl+Enter", "Escape", "then <code>Tab</code>", "Screen reader"]) {
  ok(km.includes(area), "docs/design-system.html", `keyboard map is missing ${area}`);
}
ok(dsA11yHtml.includes('href="#keyboard-map"'), "docs/design-system.html", "design-system footer does not link to the keyboard map");
let footerMapPages = 0, footerMapMissing = [];
for (const name of files) {
  const html = fs.readFileSync(path.join(docs, name), "utf8");
  const hasFoot = /<footer class="(?:foot|lr-foot|st-foot|site-foot)[^"]*"/.test(html);
  if (!hasFoot) continue;
  if (html.includes("keyboard-map")) footerMapPages++;
  else footerMapMissing.push(name);
}
ok(footerMapMissing.length === 0, "scripts/check_site.mjs", "docs footers missing keyboard map link: " + footerMapMissing.join(", "));
ok(footerMapPages >= 40, "scripts/check_site.mjs", `keyboard map footer link only found on ${footerMapPages} pages`);
ok(/\.pg-editor-card,\.pg-out-card\{min-width:0\}/.test(activeCss) && /@media \(max-width:900px\)\{[\s\S]{0,300}\.pg-grid\{grid-template-columns:minmax\(0,1fr\)\}/.test(activeCss), "docs/style.css", "playground 200% zoom reflow rules are missing");

ok(/id="built-nav"/.test(builtHtml) && /id="built-detail"/.test(builtHtml), "docs/built.html", "built page is missing rail or detail mount");
ok(/class="shell[^"]*"/.test(builtHtml) && /class="rail"/.test(builtHtml), "docs/built.html", "built page is not on the one-screen rail layout");

// Phone rail (v0.30): every page with a rail must use the shared rule or its
// own inline copy, and the narrow rule must scroll with a visible hint and a
// visible scrollbar instead of cutting chips with no sign of more content.
const mobileCss = block(css, "@media (max-width:900px){");
const mobileRail = block(mobileCss, ".rail{");
ok(/overflow-x:\s*auto/.test(mobileRail), "docs/style.css", "phone rail does not scroll sideways");
ok(/mask-image:\s*linear-gradient/.test(mobileRail) || /-webkit-mask-image:\s*linear-gradient/.test(mobileRail), "docs/style.css", "phone rail has no fade hint that more chips exist");
ok(/\.rail::-webkit-scrollbar\s*\{[^}]*height:\s*[4-8]px/.test(css), "docs/style.css", "phone rail scrollbar is not thin and visible");
ok(/scrollbar-width:\s*thin/.test(mobileRail) && /scrollbar-color:/.test(mobileRail), "docs/style.css", "phone rail scrollbar has no Firefox styling");
ok(/\.rail nav\s*\{[^}]*flex-wrap:\s*nowrap/.test(mobileCss), "docs/style.css", "phone rail chips wrap into a tall rail instead of scrolling");
ok(/\.rail button,\s*\.rail \.rail-btn\s*\{/.test(css), "docs/style.css", "rail anchor chips do not use the shared rail chip styling");
const mobileChipRule = /\.rail button,\s*\.rail \.rail-btn\s*\{([^}]*)\}/.exec(mobileCss);
ok(
  !!mobileChipRule && /white-space:\s*nowrap/.test(mobileChipRule[1]) && /flex:\s*0 0 auto/.test(mobileChipRule[1]),
  "docs/style.css",
  "phone rail chip can shrink or wrap onto two lines instead of one scrolling line",
);
const railPages = files.filter((name) => /class="rail"/.test(fs.readFileSync(path.join(docs, name), "utf8")));
ok(railPages.length >= 4, "docs", `expected pages with a rail, found ${railPages.length}`);
for (const name of railPages) {
  const html = fs.readFileSync(path.join(docs, name), "utf8");
  if (name === "design-system.html") {
    const inline = html.slice(html.indexOf("@media (max-width:900px){"));
    const rail = block(inline, ".rail{");
    ok(/overflow-x:\s*auto/.test(rail), name, "inline phone rail does not scroll sideways");
    ok(/mask-image:\s*linear-gradient/.test(rail) || /-webkit-mask-image:\s*linear-gradient/.test(rail), name, "inline phone rail has no fade hint");
    ok(/\.rail::-webkit-scrollbar\s*\{[^}]*height:\s*[4-8]px/.test(html), name, "inline phone rail scrollbar is not thin and visible");
  } else {
    ok(/<link[^>]+style\.css/.test(html), name, "rail page does not load the shared style.css with the phone rail rule");
  }
}
// Long unbreakable strings (hashes, records, signatures) inside a card must
// break instead of widening the document at phone width (v0.36).
const breakCodeCss = block(css, ".tool-page code{");
ok(
  /(overflow-wrap:\s*anywhere|word-break:\s*break-all)/.test(breakCodeCss) && /max-width:\s*100%/.test(breakCodeCss),
  "docs/style.css",
  "inline code strings have no wrap rule and can scroll the page sideways at 390 px",
);
const cryptoOutputCss = block(css, ".crypto-output{");
ok(
  /(overflow-wrap:\s*anywhere|word-break:\s*break-all)/.test(cryptoOutputCss) && /max-width:\s*100%/.test(cryptoOutputCss),
  "docs/style.css",
  "crypto output blocks have no wrap rule and can scroll the page sideways at 390 px",
);
const cardCss = block(css, ".tool-card{");
ok(/min-width:\s*0/.test(cardCss), "docs/style.css", "tool cards can blow out their grid column at phone width");

// Tool-head labels (v0.37): a nowrap text-only label or meta span must have a
// narrow-width wrap override, and a page must not keep a long nowrap label.
function mediaBlocks(source) {
  const out = [];
  const re = /@media\s*\(max-width:\s*(\d+)px\)\s*\{/g;
  let m;
  while ((m = re.exec(source))) {
    const start = m.index + m[0].length - 1;
    let depth = 0;
    for (let j = start; j < source.length; j++) {
      if (source[j] === "{") depth++;
      else if (source[j] === "}") {
        depth--;
        if (depth === 0) {
          out.push({ max: Number(m[1]), body: source.slice(start + 1, j) });
          break;
        }
      }
    }
  }
  return out;
}
function cssRuleBody(source, selector) {
  const esc = selector.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const m = new RegExp("(?:^|[},])\\s*" + esc + "\\s*\\{([^}]*)\\}").exec(source);
  return m ? m[1] : "";
}
function wrapsNarrow(selector) {
  return mediaBlocks(css).some((m) => {
    if (m.max > 640) return false;
    const b = cssRuleBody(m.body, selector);
    return /white-space:\s*normal/.test(b) && /(overflow-wrap:\s*anywhere|word-break:\s*break-all)/.test(b) && /max-width:\s*100%/.test(b);
  });
}
const nowrapRules = [...css.matchAll(/([^{}@]+)\{([^{}]*white-space:\s*nowrap[^{}]*)\}/g)].map((m) => ({ selector: m[1].trim(), body: m[2] }));
const labelNowrap = nowrapRules.filter((r) => /\.(label|meta)(?![A-Za-z0-9_-])/.test(r.selector));
ok(labelNowrap.length > 0, "docs/style.css", "no tool-head label nowrap rule found to guard");
for (const r of labelNowrap) {
  ok(wrapsNarrow(r.selector), "docs/style.css", `nowrap label/meta selector "${r.selector}" has no narrow-width wrap override (white-space:normal, overflow-wrap:anywhere, max-width:100%)`);
}
for (const name of files) {
  const html = fs.readFileSync(path.join(docs, name), "utf8");
  const labelRe = /<span[^>]*class="([^"]*)"[^>]*>([\s\S]*?)<\/span>/g;
  let lm;
  while ((lm = labelRe.exec(html))) {
    const cls = lm[1];
    const kind = /\bmeta\b/.test(cls) ? "meta" : /\blabel\b/.test(cls) ? "label" : "";
    if (!kind) continue;
    const text = lm[2].replace(/<[^>]+>/g, "").replace(/&[^;]+;/g, "x").replace(/\s+/g, " ").trim();
    if (text.length <= 40) continue;
    const applicable = nowrapRules.filter((r) => new RegExp("\\." + kind + "(?![A-Za-z0-9_-])").test(r.selector));
    const hasWrap = applicable.length === 0 || applicable.every((r) => wrapsNarrow(r.selector));
    ok(hasWrap, name, `nowrap ${kind} label has ${text.length} characters (> 40) and no narrow-width wrap override: ${text.slice(0, 52)}`);
  }
}
for (const name of files) {
  const html = fs.readFileSync(path.join(docs, name), "utf8");
  const outsideBreakable = html
    .replace(/<script[\s\S]*?<\/script>/gi, "")
    .replace(/<style[\s\S]*?<\/style>/gi, "")
    .replace(/<pre[\s\S]*?<\/pre>/gi, "")
    .replace(/<table[\s\S]*?<\/table>/gi, "")
    .replace(/<code[\s\S]*?<\/code>/gi, "")
    .replace(/<[^>]+>/g, " ");
  const long = outsideBreakable.match(/[A-Za-z0-9+/=_-]{40,}/);
  ok(!long, name, `long unbreakable string outside code/pre/table can scroll the page sideways: ${long ? long[0].slice(0, 48) : ""}`);
  if (name === "crypto.html") {
    ok(/id="pw-record"[^>]*class="crypto-output"|class="crypto-output"[^>]*id="pw-record"/.test(html), name, "password record output is not in the breakable crypto-output class");
    ok(/id="sig-output"[^>]*class="crypto-output"|class="crypto-output"[^>]*id="sig-output"/.test(html), name, "signature output is not in the breakable crypto-output class");
  }
}
const madeWasmSrc = fs.readFileSync(path.join(docs, "demos", "made.vel"), "utf8");
ok(/el\("aside", "rail"\)/.test(madeWasmSrc), "docs/demos/made.vel", "made page no longer creates the shared rail class");
ok(/editors\.html/.test(madeWasmSrc), "docs/demos/made.vel", "made page header/footer has no editors.html link");

// Dynamic controls in the other scripts.
const pgJs = fs.readFileSync(path.join(docs, "playground.js"), "utf8");
const createButtons = [...pgJs.matchAll(/createElement\("button"\)[\s\S]{0,160}/g)].map((m) => m[0]);
for (const snip of createButtons) {
  ok(/className\s*=/.test(snip), "docs/playground.js", "dynamic button has no class");
}

// v0.39 static layout guard: every <table> must sit inside a scrolling wrapper,
// and explicit fixed widths larger than a 390 px phone viewport are reported.
const VIEWPORT = 390;
function styleSourceFor(html) {
  const m = html.match(/<style[^>]*>([\s\S]*?)<\/style>/i);
  return css + "\n" + (m ? m[1] : "");
}
function ruleBodyIn(source, selector) {
  const esc = selector.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const m = new RegExp("(?:^|[},])\\s*" + esc + "\\s*\\{([^}]*)\\}").exec(source);
  return m ? m[1] : "";
}
function tableWrapsScroll(source, cls) {
  const classes = cls.split(/\s+/).filter(Boolean);
  // An element may carry a shared wrapper class; any table-wrap ancestor class
  // whose CSS scrolls horizontally is enough.
  for (const c of classes) {
    if (!/table-wrap$/.test(c)) continue;
    const b = ruleBodyIn(source, "." + c);
    if (/overflow-x:\s*auto/.test(b) || /overflow:\s*auto/.test(b)) return true;
  }
  return false;
}
// v0.49 table squeeze guard: a table cell must never be forced below a
// readable width on a 390 px phone. Regular tables keep a 520 px minimum inside
// the scroller; stack-mobile tables need a data-label on every body cell and
// the phone card CSS.
const baseTableBody = ruleBodyIn(css, ".table-wrap table");
const baseTableMin = /min-width:\s*(\d+(?:\.\d+)?)px/.exec(baseTableBody);
ok(baseTableMin && Number(baseTableMin[1]) >= 480, "docs/style.css", ".table-wrap table has no readable minimum width (>= 480px)");
ok(/\.table-wrap table\.stack-mobile\s*\{[^}]*min-width:\s*0/.test(css), "docs/style.css", "stack-mobile table does not clear the minimum width under 620px");
ok(/\.table-wrap table\.stack-mobile td::before\s*\{[^}]*content:\s*attr\(data-label\)/.test(css), "docs/style.css", "stack-mobile table has no data-label phone card layout");
ok(/@media\s*\(max-width:\s*620px\)[\s\S]*?\.table-wrap table\.stack-mobile/.test(css), "docs/style.css", "stack-mobile layout is not inside the 620px media query");

function checkTablesAndWidths(name, html) {
  const styles = styleSourceFor(html);
  const markup = html
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/<script[\s\S]*?<\/script>/gi, "")
    .replace(/<style[\s\S]*?<\/style>/gi, "");
  const stack = [];
  const tokenRe = /<(\/?)(div|table)\b([^>]*)>/gi;
  let tm;
  while ((tm = tokenRe.exec(markup))) {
    const closing = tm[1] === "/";
    const tag = tm[2].toLowerCase();
    const attrs = tm[3] || "";
    if (tag === "div") {
      if (closing) {
        stack.pop();
      } else {
        const cm = /\bclass="([^"]*)"/.exec(attrs);
        stack.push(cm ? cm[1] : "");
      }
    } else if (tag === "table" && !closing) {
      let wrapped = false;
      for (const cls of stack) {
        if (tableWrapsScroll(styles, cls)) {
          wrapped = true;
          break;
        }
      }
      ok(wrapped, name, "a <table> is not inside a horizontally scrolling table wrapper");
    }
  }
  const tableElRe = /<table\b([^>]*)>([\s\S]*?)<\/table>/gi;
  let tmatch;
  while ((tmatch = tableElRe.exec(markup))) {
    const tattrs = tmatch[1] || "";
    const tinner = tmatch[2] || "";
    const tcm = /\bclass="([^"]*)"/.exec(tattrs);
    const tcls = tcm ? tcm[1] : "";
    if (/\bstack-mobile\b/.test(tcls)) {
      const cells = [...tinner.matchAll(/<td\b([^>]*)>/gi)];
      ok(cells.length > 0, name, "stack-mobile table has no body cells");
      let bad = 0;
      for (const cell of cells) {
        const dl = /\bdata-label="([^"]+)"/.exec(cell[1] || "");
        if (!dl || !dl[1].trim()) bad++;
      }
      ok(bad === 0, name, "stack-mobile table has " + bad + " body cell(s) without a data-label");
      ok(/<thead\b/i.test(tinner), name, "stack-mobile table has no thead for wider screens");
    } else {
      const tsm = /\bstyle="([^"]*)"/.exec(tattrs);
      const inlineMin = tsm ? /min-width:\s*(\d+(?:\.\d+)?)px/.exec(tsm[1]) : null;
      const guaranteed = (baseTableMin && Number(baseTableMin[1]) >= 480) || (inlineMin && Number(inlineMin[1]) >= 480);
      ok(guaranteed, name, "table cell could be squeezed below a readable width (add class stack-mobile with data-label cells)");
    }
  }
  // Explicit fixed or minimum widths wider than the phone viewport are layout
  // bugs unless they belong to a table/pre/code allowed to scroll in a wrapper.
  const tagRe = /<[a-zA-Z][^>]*>/g;
  let tg;
  while ((tg = tagRe.exec(markup))) {
    const tag = tg[0];
    const w = /\bwidth="(\d+)"/.exec(tag);
    // width/height pairs on <img> are aspect-ratio hints; fluid CSS sizes the image.
    const aspectImg = /^<img\b/i.test(tag) && /\bheight="\d+"/.test(tag);
    if (w && Number(w[1]) > VIEWPORT && !aspectImg) {
      ok(false, name, `element width attribute ${w[1]}px exceeds the ${VIEWPORT}px viewport: ${tag.slice(0, 80)}`);
    }
    const sm = /\bstyle="([^"]*)"/.exec(tag);
    if (sm) {
      const decls = [...sm[1].matchAll(/(?:^|;)\s*(min-width|width)\s*:\s*(\d+(?:\.\d+)?)px/g)];
      for (const d of decls) {
        if (Number(d[2]) > VIEWPORT) {
          ok(false, name, `inline ${d[1]} ${d[2]}px exceeds the ${VIEWPORT}px viewport: ${tag.slice(0, 80)}`);
        }
      }
    }
  }
  // CSS rules with a fixed/min width > viewport outside table/pre/code.
  const ruleRe = /([^{}]+)\{([^{}]*)\}/g;
  let rm;
  while ((rm = ruleRe.exec(styles))) {
    const selector = rm[1].trim();
    if (!selector || selector.startsWith("@") || /^@media/.test(selector)) continue;
    if (/table|pre|code/i.test(selector)) continue;
    const decls = [...rm[2].matchAll(/(?:^|[;{\s])(min-width|width)\s*:\s*(\d+(?:\.\d+)?)px/g)];
    for (const d of decls) {
      if (Number(d[2]) > VIEWPORT) {
        ok(false, "docs/style.css", `CSS ${selector} ${d[1]} ${d[2]}px exceeds the ${VIEWPORT}px viewport`);
      }
    }
  }
  // Any CSS width over the viewport on a non-table selector in inline <style>.
  if (name === "design-system.html") {
    const inline = styles.slice(css.length);
    let irm;
    while ((irm = ruleRe.exec(inline))) {
      const selector = irm[1].trim();
      if (!selector || selector.startsWith("@") || /^@media/.test(selector)) continue;
      if (/table|pre|code/i.test(selector)) continue;
      for (const d of irm[2].matchAll(/(?:^|[;{\s])(min-width|width)\s*:\s*(\d+(?:\.\d+)?)px/g)) {
        if (Number(d[2]) > VIEWPORT) {
          ok(false, name, `CSS ${selector} ${d[1]} ${d[2]}px exceeds the ${VIEWPORT}px viewport`);
        }
      }
    }
  }
}
for (const name of files) {
  const html = fs.readFileSync(path.join(docs, name), "utf8");
  if (/^<!doctype html>/i.test(html)) checkTablesAndWidths(name, html);
}


// v0.55: statements made false by v0.52..v0.55 must not come back to the live
// docs. Keep this list short and exact so normal prose is not blocked.
const STALE_LIMITATION_RULES = [
  { phrase: "held during SMTP", pattern: /held during SMTP/i },
  { phrase: "no DKIM signing", pattern: /no DKIM signing/i },
  { phrase: "no email verification", pattern: /no email verification/i },
  { phrase: "no password reset", pattern: /no password reset/i },
  { phrase: "no account recovery", pattern: /no account recovery/i },
  { phrase: "no automatic log rotation", pattern: /no automatic log rotation/i },
  { phrase: "no built-in automatic rotation", pattern: /no built-in automatic rotation/i },
  { phrase: "no byte cap enforced by the server", pattern: /no byte cap enforced by the server/i },
  { phrase: "server itself does not enforce", pattern: /server itself does not enforce/i },
  { phrase: "no suppression list", pattern: /no suppression list/i },
  {
    phrase: "no passkeys",
    pattern: /no passkeys/i,
    allow: (line) => /wasm/i.test(line),
  },
  {
    phrase: "audit log is not tamper-evident",
    pattern: /audit log is not tamper-evident/i,
    allow: (line) => /truncat/i.test(line),
  },
  {
    phrase: "tamper-evident without an off-machine anchor",
    pattern: /tamper-evident/i,
    allow: (line) => /not[- ]tamper-evident|off-machine|without an? (off-machine )?anchor|no anchor|cannot detect/i.test(line),
  },
  {
    phrase: "all record hashes",
    pattern: /all record hashes/i,
    allow: (line) => /\bv1\b|\bversion 1\b|\bv0\.59/i.test(line),
  },
];
function checkStaleLimitations(name, text) {
  for (const rule of STALE_LIMITATION_RULES) {
    const lines = text.split("\n");
    const bad = lines.some((line) => rule.pattern.test(line) && !(rule.allow && rule.allow(line)));
    ok(!bad, name, `stale phrase "${rule.phrase}" — rewrite it to state the current limit`);
  }
}
function checkSuiteCounts(name, text) {
  const lines = text.split("\n");
  for (let i = 0; i < lines.length; i++) {
    const clean = lines[i].replace(/<[^>]+>/g, "");
    const re = /test:([a-z0-9_]+)/gi;
    let m;
    while ((m = re.exec(clean)) !== null) {
      const suite = m[1].toLowerCase();
      const expected = EXPECTED_SUITE_CHECKS[suite];
      if (expected === undefined) continue;
      const tail = clean.slice(m.index + m[0].length);
      const nextSuite = tail.search(/test:[a-z0-9_]+/i);
      const window = nextSuite >= 0 ? tail.slice(0, nextSuite) : tail;
      const count = window.match(/(\d+)\s*(?:checks?|assertions?)/i);
      if (count) {
        const documented = Number(count[1]);
        ok(
          documented === expected,
          name,
          `line ${i + 1}: stale count for test:${suite} — page says ${documented}, expected ${expected} (scripts/doc_counts.mjs)`,
        );
      }
    }
    const sweep = clean.match(/sweep\s*·\s*(\d+)\s*checks/i);
    if (sweep) {
      const documented = Number(sweep[1]);
      ok(
        documented === EXPECTED_SUITE_CHECKS.anchor,
        name,
        `line ${i + 1}: stale sweep count — page says ${documented}, expected test:anchor ${EXPECTED_SUITE_CHECKS.anchor} (scripts/doc_counts.mjs)`,
      );
    }
  }
}
for (const name of files) {
  const text = fs.readFileSync(path.join(docs, name), "utf8");
  checkStaleLimitations(name, text);
  checkSuiteCounts(name, text);
}
for (const specDir of ["docs/spec", "docs/docs/spec"]) {
  const abs = path.join(root, specDir);
  if (!fs.existsSync(abs)) continue;
  for (const name of fs.readdirSync(abs).filter((f) => f.endsWith(".md")).sort()) {
    const text = fs.readFileSync(path.join(abs, name), "utf8");
    const rel = path.join(specDir, name);
    checkStaleLimitations(rel, text);
    checkSuiteCounts(rel, text);
  }
}


// Primer component showcase: docs/design-system.html must show every required
// Primer component as a live example and name the exact vendored versions.
const dsHtml = fs.readFileSync(path.join(docs, "design-system.html"), "utf8");
const DS_COMPONENTS = [
  ["Box", /class="[^"]*\bBox\b/],
  ["Box-header", /class="[^"]*\bBox-header\b/],
  ["Box-body", /class="[^"]*\bBox-body\b/],
  ["Button", /class="[^"]*\bButton\b/],
  ["Button--primary", /class="[^"]*\bButton--primary\b/],
  ["Label", /class="[^"]*\bLabel\b/],
  ["CounterLabel / Counter", /class="[^"]*\bCounter\b[^"]*\bCounterLabel\b|class="[^"]*\bCounterLabel\b[^"]*\bCounter\b/],
  ["Timeline / TimelineItem", /class="[^"]*\bTimelineItem\b/],
  ["NavList", /class="[^"]*\bNavList\b/],
  ["ActionList", /class="[^"]*\bActionListWrap\b/],
  ["Breadcrumb", /class="[^"]*\bbreadcrumb\b/],
  ["breadcrumb-item", /class="[^"]*\bbreadcrumb-item\b/],
  ["Subhead", /class="[^"]*\bSubhead\b/],
  ["Heading utility", /class="[^"]*\bh2\b/],
  ["Text utility", /class="[^"]*\btext-small\b/],
  ["Flash", /class="[^"]*\bflash\b/],
  ["Blankslate", /class="[^"]*\bblankslate\b/],
  ["Table via markdown-body", /class="[^"]*\bmarkdown-body\b[\s\S]*?<table/],
  ["table-wrap", /class="[^"]*\btable-wrap\b/],
  ["Layout", /class="[^"]*\bLayout\b/],
  ["d-flex", /class="[^"]*\bd-flex\b/],
  ["octicon", /class="[^"]*\bocticon\b/],
];
for (const [name, re] of DS_COMPONENTS) {
  ok(re.test(dsHtml), "docs/design-system.html", "Primer component showcase is missing a live " + name + " example");
}
for (const ver of ["11.10.1", "22.3.5", "0.54.0", "19.44.0"]) {
  ok(dsHtml.includes(ver), "docs/design-system.html", "design system does not name vendored version " + ver);
}
for (const pkg of ["@primer/primitives", "@primer/css", "@primer/view-components", "@primer/octicons"]) {
  ok(dsHtml.includes(pkg), "docs/design-system.html", "design system does not name " + pkg);
}
for (const token of ["--fgColor-default", "--bgColor-default", "--borderColor-default", "--fgColor-accent"]) {
  ok(dsHtml.includes(token), "docs/design-system.html", "design system does not show Primer token " + token);
}
ok(/\.rail::-webkit-scrollbar\{height:6px\}/.test(dsHtml), "docs/design-system.html", "inline rail scrollbar rule missing");
ok(/mask-image:linear-gradient/.test(dsHtml), "docs/design-system.html", "inline rail fade hint missing");

// Each Primer component must appear somewhere on the real site pages too.
const allHtml = files.filter((n) => !STUB_NAMES.has(n) && n !== "made.html").map((n) => fs.readFileSync(path.join(docs, n), "utf8")).join("\n");
for (const [name, re] of [
  ["Box", /class="[^"]*\bBox\b/],
  ["Button", /class="[^"]*\bButton\b/],
  ["Label", /class="[^"]*\bLabel\b/],
  ["Counter", /class="[^"]*\bCounter\b/],
  ["ActionList", /class="[^"]*\bActionListWrap\b/],
  ["NavList", /class="[^"]*\bNavList\b/],
  ["Breadcrumb", /class="[^"]*\bbreadcrumb\b/],
  ["Subhead", /class="[^"]*\bSubhead\b/],
  ["Flash", /class="[^"]*\bflash\b/],
  ["Blankslate", /class="[^"]*\bblankslate\b/],
  ["Timeline", /class="[^"]*\bTimelineItem\b/],
  ["Layout", /class="[^"]*\bLayout\b/],
  ["octicon", /class="[^"]*\bocticon\b/],
  ["markdown-body table", /class="[^"]*\bmarkdown-body\b[\s\S]*?<table/],
]) {
  ok(re.test(allHtml), "docs", "site pages use no Primer " + name);
}
const railCount = files.filter((n) => /class="rail"/.test(fs.readFileSync(path.join(docs, n), "utf8"))).length;
ok(railCount >= 20, "docs", "expected fixed rails on at least 20 pages; found " + railCount);

// Site frontage is v0.88.0; compiler and docs release is v0.89.0.
ok(SITE_RELEASE === "0.88.0", "scripts/check_site.mjs", "site release constant is not 0.88.0");
ok(JSON.parse(fs.readFileSync("compiler/package.json", "utf8")).version === "0.89.0", "compiler/package.json", "compiler version must be 0.89.0 for this release");for (const rel of ["docs/design-system.html", "docs/spec/40-primer.md", "docs/spec/45-immersive.md", "README.md", "PROGRESS.md", "TASKS.md", "CHANGELOG.md", "DECISIONS.md"]) {
  const text = fs.readFileSync(rel, "utf8");
  ok(text.includes("v0.78.1") || text.includes("0.78.1"), rel, "release notes, spec or docs do not mention site release 0.78.1");
  ok(text.includes("v0.78.2") || text.includes("0.78.2"), rel, "release notes, spec or docs do not mention site release 0.78.2");
  ok(text.includes("v0.68.1") || text.includes("0.68.1"), rel, "release notes, spec or docs lose the v0.68.1 Primer release history");
}
for (const rel of ["docs/spec/45-immersive.md", "docs/docs/spec/45-immersive.md", "docs/spec/README.md", "README.md"]) {
  ok(fs.existsSync(rel), rel, "immersive spec or spec index entry is missing");
}
const spec45 = fs.readFileSync("docs/spec/45-immersive.md", "utf8");
const mirror45 = fs.readFileSync("docs/docs/spec/45-immersive.md", "utf8");
ok(spec45 === mirror45, "docs/docs/spec/45-immersive.md", "45-immersive.md mirror is not byte-identical");
for (const needle of ["v0.78.2", "#08090B", "#17191E", "#292D34", "#B9BEC8", "#F1F3F7", "#FF5C9A", "Space Grotesk", "Inter", "JetBrains Mono", "Three.js", "Lenis", "home-hero.js", "home-pg.js", "playground-compiler.js", "prefers-reduced-motion", "docs/spec/45-immersive.md"]) {
  ok(spec45.includes(needle), "docs/spec/45-immersive.md", "immersive spec is missing " + needle);
}
ok(spec45.includes("60 fps on all eight samples at pixel ratio 0.5625") && spec45.includes("60, 60, 60, 60, 60, 60, 60, 60") && spec45.includes("1024 px run read 60 fps on all three samples at 0.5625") && spec45.includes("floor is now 0.5625"), "docs/spec/45-immersive.md", "immersive spec does not carry the 2026-12-25 glass/haze live fps measurement");
for (const needle of ["MeshPhysicalMaterial", "caustic", "45.10 Reference audit", "ref-01", "ref-05", "0.5625 floor"]) {
  ok(spec45.includes(needle), "docs/spec/45-immersive.md", "immersive spec is missing " + needle);
}
for (const needle of ["site-version.js", "45.11 Accessibility and keyboard verification", "Hot Pink", "6.88:1", "inert", "prefers-reduced-motion"]) {
  ok(spec45.includes(needle), "docs/spec/45-immersive.md", "immersive spec is missing accessibility audit needle " + needle);
}
for (const needle of ["45.13 Three token themes and real shared components", "119 tokens", "78 colour tokens", "High contrast", "21.00:1", "19.56:1", "table, tabs, dialog, tooltip, progress, breadcrumb", "pagination is not built", "docs/theme.js", "Hardware-GPU frame rate at pixel ratio 1, a real phone and a real screen reader still wait on 25tonsna"]) {
  ok(spec45.includes(needle), "docs/spec/45-immersive.md", "immersive spec is missing 45.13 needle " + needle);
}
for (const needle of ["45.12 Shared primitives, tokens and components", "58 site tokens", "17 colour, 10 type, 15 space, 4 radius, 5 focus ring and 7 motion tokens", "docs/tokens.css", "docs/components.css", "data-vc", "button 504", "field 38", "select 9", "toggle 18", "badge 238", "card 217", "Hardware-GPU frame rate at pixel ratio 1, a real phone and a real screen reader still wait on 25tonsna", "not a hardware claim"]) {
  ok(spec45.includes(needle), "docs/spec/45-immersive.md", "immersive spec is missing token/component needle " + needle);
}
ok(fs.readFileSync("docs/spec/README.md", "utf8").includes("45-immersive.md"), "docs/spec/README.md", "spec index does not list 45-immersive.md");
ok(fs.readFileSync("docs/docs/spec/README.md", "utf8").includes("45-immersive.md"), "docs/docs/spec/README.md", "spec mirror index does not list 45-immersive.md");
ok(fs.readFileSync("README.md", "utf8").includes("45-immersive.md"), "README.md", "README spec list does not link 45-immersive.md");
const readmeText = fs.readFileSync("README.md", "utf8");
const readmeFlat = readmeText.replace(/^\s*>\s?/gm, "").replace(/\s+/g, " ");
ok(/Status: early development[^\n]*v0\.89\.0/.test(readmeText) && readmeText.includes("27 December 2026"), "README.md", "README status header does not name v0.89.0 and its release date");
ok(!readmeText.includes("v0.71.0"), "README.md", "README still carries the stale v0.71.0 status");
ok(readmeText.includes("https://github.com/opencodepers/velith/releases") && readmeText.includes("[CHANGELOG](CHANGELOG.md)"), "README.md", "README header does not link releases and CHANGELOG");
ok(readmeText.includes("examples/treefold.vel") && readmeText.includes("tree size 4 fold 10 mirrored fold 10"), "README.md", "README does not show the runnable recursive enum example and its real output");
for (const needle of ["https://opencodepers.github.io/velith/playground.html", "https://opencodepers.github.io/velith/learn.html", "scripts/install.sh | bash"]) {
  ok(readmeText.includes(needle), "README.md", "README Try it section is missing " + needle);
}
for (const needle of ["no general enum induction", "guard-dependent reachability is not decided statically", "no sorting algorithm theorem", "phone, screen-reader, hardware-GPU and macOS checks are not done", "4096 active user calls", "E0330", "E0331", "E0332", "no wrapping fast mode"]) {
  ok(readmeFlat.includes(needle), "README.md", "README status limits are missing " + needle);
}
for (const rel of ["docs/spec/40-primer.md", "docs/vendor/README.md"]) {
  ok(fs.existsSync(rel), rel, "Primer spec or vendor README is missing");
}
const spec40 = fs.readFileSync("docs/spec/40-primer.md", "utf8");
const mirror40 = fs.readFileSync("docs/docs/spec/40-primer.md", "utf8");
ok(spec40 === mirror40, "docs/docs/spec/40-primer.md", "40-primer.md mirror is not byte-identical");
for (const needle of ["@primer/primitives", "@primer/css", "@primer/view-components", "@primer/octicons", "11.10.1", "22.3.5", "0.54.0", "19.44.0", "docs/vendor/", "v0.68.1", "check_site.mjs", "390", "51 pages"]) {
  ok(spec40.includes(needle), "docs/spec/40-primer.md", "Primer spec is missing " + needle);
}

runShareChecks(ok, fs, path, docs);
for (const needle of ["45.15 Share links, recording end-to-end and keyboard-map box", "8,000\n  characters", "Link copied", "1,265,694 B", "1,256,779 B", "7.977 s", "table-wrap-full", "visibilitychange"]) {
  ok(spec45.includes(needle), "docs/spec/45-immersive.md", "immersive spec is missing 45.15 needle " + needle);
}
ok(fs.readFileSync("docs/docs/spec/45-immersive.md", "utf8") === spec45, "docs/docs/spec/45-immersive.md", "45-immersive.md mirror is not byte-identical");
const spec46 = fs.readFileSync("docs/spec/46-checked-integers-recursion-and-int-induction.md", "utf8");
const mirror46 = fs.readFileSync("docs/docs/spec/46-checked-integers-recursion-and-int-induction.md", "utf8");
ok(spec46 === mirror46, "docs/docs/spec/46-checked-integers-recursion-and-int-induction.md", "46 chapter mirror is not byte-identical");
for (const needle of ["E0330", "E0331", "E0332", "4096 active user calls", "6825", "523,815", "wide_int_add_comm", "int_induction", "no fast-wrap mode"]) {
  ok(spec46.includes(needle), "docs/spec/46-checked-integers-recursion-and-int-induction.md", "spec 46 is missing " + needle);
}
ok(fs.readFileSync("docs/spec/README.md", "utf8").includes("46-checked-integers-recursion-and-int-induction.md"), "docs/spec/README.md", "spec index does not list chapter 46");
ok(fs.readFileSync("docs/docs/spec/README.md", "utf8").includes("46-checked-integers-recursion-and-int-induction.md"), "docs/docs/spec/README.md", "spec mirror index does not list chapter 46");
ok(proofsHtml.includes("v0.84.0") && proofsHtml.includes("wide_int_add_comm") && proofsHtml.includes("4096 active user calls") && proofsHtml.includes("6825"), "docs/proofs.html", "proofs page does not record the v0.84 limits and Int induction theorem");
ok(proofsHtml.includes("v0.85.0") && proofsHtml.includes("sorted_cons") && proofsHtml.includes("sorted_unsorted_pair") && proofsHtml.includes("3154") && proofsHtml.includes("List&lt;Int&gt;") && proofsHtml.includes("No sorting algorithm"), "docs/proofs.html", "proofs page does not record v0.85 sorted-list proofs and limits");
ok(readmeText.includes("47-pub-visibility-sorted-lists-and-text-helpers.md"), "README.md", "README docs list does not link spec 47");
ok(fs.readFileSync(path.join(docs, "spec", "47-pub-visibility-sorted-lists-and-text-helpers.md"), "utf8").includes("E0335") && fs.readFileSync(path.join(docs, "spec", "47-pub-visibility-sorted-lists-and-text-helpers.md"), "utf8").includes("sorted_unsorted_pair") && fs.readFileSync(path.join(docs, "spec", "47-pub-visibility-sorted-lists-and-text-helpers.md"), "utf8").includes("split_lines"), "docs/spec/47-pub-visibility-sorted-lists-and-text-helpers.md", "spec 47 is missing pub, sorted or text rules");
ok(fs.existsSync(path.join(docs, "docs", "spec", "47-pub-visibility-sorted-lists-and-text-helpers.md")), "docs/docs/spec/47-pub-visibility-sorted-lists-and-text-helpers.md", "spec 47 mirror is missing");
const spec48Path = path.join(docs, "spec", "48-int-multiplication-field-and-method-visibility-and-stdlib-helpers.md");
const spec48 = fs.readFileSync(spec48Path, "utf8");
ok(spec48.includes("E0336") && spec48.includes("E0337") && spec48.includes("wide_int_mul_comm") && spec48.includes("17 theorems / 118 steps") && spec48.includes("71 theorems /\n521 steps") && spec48.includes("iso_datetime") && spec48.includes("count_occurrences"), "docs/spec/48-int-multiplication-field-and-method-visibility-and-stdlib-helpers.md", "spec 48 is missing v0.86 proof, visibility or stdlib rules");
ok(fs.readFileSync(path.join(docs, "docs", "spec", "48-int-multiplication-field-and-method-visibility-and-stdlib-helpers.md"), "utf8") === spec48, "docs/docs/spec/48-int-multiplication-field-and-method-visibility-and-stdlib-helpers.md", "spec 48 mirror is not byte-identical");
ok(fs.readFileSync("docs/spec/README.md", "utf8").includes("48-int-multiplication-field-and-method-visibility-and-stdlib-helpers.md") && fs.readFileSync("docs/docs/spec/README.md", "utf8").includes("48-int-multiplication-field-and-method-visibility-and-stdlib-helpers.md"), "docs/spec/README.md", "spec index does not list chapter 48");
ok(readmeText.includes("48-int-multiplication-field-and-method-visibility-and-stdlib-helpers.md"), "README.md", "README docs list does not link spec 48");
ok(proofsHtml.includes("v0.86.0") && proofsHtml.includes("wide_int_mul_comm") && proofsHtml.includes("17 theorems / 118 steps") && proofsHtml.includes("71 theorems / 521 steps") && proofsHtml.includes("3169") && proofsHtml.includes("183 explanation claims"), "docs/proofs.html", "proofs page does not record v0.86 multiplication laws and counts");
const spec38Now = fs.readFileSync("docs/spec/38-proofs.md", "utf8");
ok(spec38Now === fs.readFileSync("docs/docs/spec/38-proofs.md", "utf8") && spec38Now.includes("3169") && spec38Now.includes("wide_int_mul_comm") && spec38Now.includes("17 theorems / 118 steps"), "docs/spec/38-proofs.md", "spec 38 or its mirror is missing v0.86 counts or is not byte-identical");
const spec49Path = path.join(docs, "spec", "49-chain-induction-int-laws-text-helpers-e0338-and-repl.md");
const spec49 = fs.readFileSync(spec49Path, "utf8");
ok(spec49.includes("chain_induction") && spec49.includes("wide_chain_len_append") && spec49.includes("general enum induction") && spec49.includes("E0338") && spec49.includes("velith repl") && spec49.includes("23 theorems / 136 steps") && spec49.includes("77 theorems /\n539 steps") && spec49.includes("221 explanation claims") && spec49.includes("starts_with") && spec49.includes("replace_all"), "docs/spec/49-chain-induction-int-laws-text-helpers-e0338-and-repl.md", "spec 49 is missing v0.87 proof, error, text or REPL rules");
ok(fs.readFileSync(path.join(docs, "docs", "spec", "49-chain-induction-int-laws-text-helpers-e0338-and-repl.md"), "utf8") === spec49, "docs/docs/spec/49-chain-induction-int-laws-text-helpers-e0338-and-repl.md", "spec 49 mirror is not byte-identical");
ok(fs.readFileSync("docs/spec/README.md", "utf8").includes("49-chain-induction-int-laws-text-helpers-e0338-and-repl.md") && fs.readFileSync("docs/docs/spec/README.md", "utf8").includes("49-chain-induction-int-laws-text-helpers-e0338-and-repl.md"), "docs/spec/README.md", "spec index does not list chapter 49");
ok(readmeText.includes("49-chain-induction-int-laws-text-helpers-e0338-and-repl.md"), "README.md", "README docs list does not link spec 49");
ok(proofsHtml.includes("v0.87") && proofsHtml.includes("wide_chain_len_append") && proofsHtml.includes("wide_int_mul_sub_distrib") && proofsHtml.includes("23 theorems / 136 steps") && proofsHtml.includes("77 theorems / 539 steps") && proofsHtml.includes("3379") && proofsHtml.includes("221 explanation claims") && proofsHtml.includes("Chain bridge") && proofsHtml.includes("General enum induction is still open"), "docs/proofs.html", "proofs page does not record v0.87 Chain induction and Int laws");
ok(proofsHtml.includes("chain_induction") && proofsHtml.includes("clen(cappend(end(), end())) == 1") && proofsHtml.includes("49-chain-induction-int-laws-text-helpers-e0338-and-repl.md") && proofsHtml.includes("48-int-multiplication-field-and-method-visibility-and-stdlib-helpers.md"), "docs/proofs.html", "proofs page is missing the Chain rule, the P004 counterexample or spec 48/49 links");
const errorsHtml87 = fs.readFileSync(path.join(docs, "errors.html"), "utf8");
for (const needle of ["E0336", "E0337", "E0338", "split_words", "indent_lines", "count_occurrences", "starts_with", "ends_with", "replace_all", "iso_datetime", "days_from_iso", "weekday_name", "velith repl", ":help", ":reset", ":show", ":quit", "--wasm", "no completion", "no syntax highlighting", "Proof checking is not run inside the REPL", "browser playground does not include the REPL or a proof panel", "48-int-multiplication-field-and-method-visibility-and-stdlib-helpers.md", "49-chain-induction-int-laws-text-helpers-e0338-and-repl.md"]) {
  ok(errorsHtml87.includes(needle), "docs/errors.html", "errors guide is missing v0.86/v0.87 feature or limit text: " + needle);
}
for (const needle of ["E0336", "E0337", "E0338", "split_words", "indent_lines", "count_occurrences", "iso_datetime", "days_from_iso", "weekday_name", "starts_with", "ends_with", "replace_all", "chain_induction", "wide_chain_len_append", "velith repl", ":help", ":reset", ":show", ":quit", "--wasm", "general enum induction is still open", "no completion", "no syntax highlighting", "no proof checking inside the REPL", "48-int-multiplication-field-and-method-visibility-and-stdlib-helpers.md", "49-chain-induction-int-laws-text-helpers-e0338-and-repl.md"]) {
  ok(enumPage.includes(needle), "docs/language-enums.html", "enums guide is missing v0.86/v0.87 feature or limit text: " + needle);
}
// v0.88: user enum schema, Int division/remainder/ordering, sum lemmas, E0339 and REPL persistence.
for (const needle of ["E0339", "shadows an immutable binding", "Cards 07 to 12", "E0339 same-scope shadow", ":history", ":save", ":load", "VELITH_REPL_HISTORY", "persistent history", "plain local JSON", "replaces the session instead of merging", "50-user-enum-schema-int-division-sum-lemmas-e0339-and-repl-persistence.md", "spec chapter 50"]) {
  ok(errorsHtml87.includes(needle), "docs/errors.html", "errors guide is missing v0.88 E0339 or REPL persistence text: " + needle);
}
for (const needle of ["PList", "wide_plist_len_append", "enum_induction", "4074 formatted lines", "E0339", "persistent history", "general enum induction is still open", "spec chapter 50 (v0.88)", "50-user-enum-schema-int-division-sum-lemmas-e0339-and-repl-persistence.md", "playground.html?preset=sums&amp;run=1"]) {
  ok(enumPage.includes(needle), "docs/language-enums.html", "enums guide is missing v0.88 schema, division, E0339 or persistence text: " + needle);
}
for (const needle of ['id="v088"', "enum_induction", "PList", "wide_plist_len_append", "wide_int_div_rem_pos", "wide_int_div_toward_zero", "wide_int_rem_bounds_pos", "sum_append", "sum_reverse", "53 theorems, 421 steps", "20/194", "34 theorems / 159 steps", "20 theorems / 194 steps", "281 explanation claims", "268 explanation claims", "90 theorems / 586 steps", "4074", "E0339", "shadows an immutable binding", "spec chapter 50", "User enum schema and Int division/remainder/ordering (v0.88)", "no machine overflow proof", "playground.html?preset=sums&amp;run=1", "20 theorems, 268 claims", "34 theorems, 281 claims"]) {
  ok(proofsHtml.includes(needle), "docs/proofs.html", "proofs page is missing v0.88 schema, division, sum, E0339 or count text: " + needle);
}
const buildPlaygroundSrc = fs.readFileSync("scripts/build_playground.mjs", "utf8");
const bundleSrc88 = fs.readFileSync(path.join(docs, "playground-compiler.js"), "utf8");
ok(/id: "sums"/.test(buildPlaygroundSrc) && /id: "intdiv"/.test(buildPlaygroundSrc) && bundleSrc88.includes("List sum lemmas") && bundleSrc88.includes("Int division and remainder"), "docs/playground-compiler.js", "browser compiler bundle is missing the v0.88 sums/intdiv presets (rebuild scripts/build_playground.mjs)");
const spec50Path = path.join(docs, "spec", "50-user-enum-schema-int-division-sum-lemmas-e0339-and-repl-persistence.md");
const spec50 = fs.readFileSync(spec50Path, "utf8");
ok(spec50.includes("enum_induction") && spec50.includes("wide_plist_len_append") && spec50.includes("idiv") && spec50.includes("sum_append") && spec50.includes("E0339") && spec50.includes(":save") && spec50.includes("4074"), "docs/spec/50-user-enum-schema-int-division-sum-lemmas-e0339-and-repl-persistence.md", "spec 50 is missing v0.88 schema, division, sum, E0339 or REPL persistence rules");
ok(fs.readFileSync(path.join(docs, "docs", "spec", "50-user-enum-schema-int-division-sum-lemmas-e0339-and-repl-persistence.md"), "utf8") === spec50, "docs/docs/spec/50-user-enum-schema-int-division-sum-lemmas-e0339-and-repl-persistence.md", "spec 50 mirror is not byte-identical");
ok(fs.readFileSync("docs/spec/README.md", "utf8").includes("50-user-enum-schema-int-division-sum-lemmas-e0339-and-repl-persistence.md") && fs.readFileSync("docs/docs/spec/README.md", "utf8").includes("50-user-enum-schema-int-division-sum-lemmas-e0339-and-repl-persistence.md"), "docs/spec/README.md", "spec index does not list chapter 50");
ok(readmeText.includes("50-user-enum-schema-int-division-sum-lemmas-e0339-and-repl-persistence.md"), "README.md", "README docs list does not link spec 50");
const spec51Path = path.join(docs, "spec", "51-multi-enum-bool-schema-int-edges-product-e0340-repl-type.md");
const spec51 = fs.readFileSync(spec51Path, "utf8");
ok(spec51.includes("wide_two_enums") && spec51.includes("wide_int_rem_bounds_neg") && spec51.includes("sum_map_inc") && spec51.includes("E0340") && spec51.includes(":type <expr>") && spec51.includes("general unconstrained enum induction") && spec51.includes("no Int floor/ceil"), "docs/spec/51-multi-enum-bool-schema-int-edges-product-e0340-repl-type.md", "spec 51 is missing v0.89 schema, Int edge, product, E0340 or REPL type rules");
ok(fs.readFileSync(path.join(docs, "docs", "spec", "51-multi-enum-bool-schema-int-edges-product-e0340-repl-type.md"), "utf8") === spec51, "docs/docs/spec/51-multi-enum-bool-schema-int-edges-product-e0340-repl-type.md", "spec 51 mirror is not byte-identical");
ok(fs.readFileSync("docs/spec/README.md", "utf8").includes("51-multi-enum-bool-schema-int-edges-product-e0340-repl-type.md") && fs.readFileSync("docs/docs/spec/README.md", "utf8").includes("51-multi-enum-bool-schema-int-edges-product-e0340-repl-type.md"), "docs/spec/README.md", "spec index does not list chapter 51");
ok(readmeText.includes("51-multi-enum-bool-schema-int-edges-product-e0340-repl-type.md"), "README.md", "README docs list does not link spec 51");
ok(fs.readFileSync("docs/spec/16-error-handling.md", "utf8").includes("E0340") && fs.readFileSync("docs/spec/07-toolchain.md", "utf8").includes(":type <expr>") && fs.readFileSync("docs/spec/13-apps-and-stdlib.md", "utf8").includes("product_zero_elem") && fs.readFileSync("docs/spec/38-proofs.md", "utf8").includes("wide_two_enums"), "docs/spec", "spec chapters 07/13/16/38 are missing v0.89 REPL, stdlib, error or proof rules");
const spec38Now87 = fs.readFileSync("docs/spec/38-proofs.md", "utf8");
ok(spec38Now87 === fs.readFileSync("docs/docs/spec/38-proofs.md", "utf8") && spec38Now87.includes("3379") && spec38Now87.includes("wide_chain_len_append") && spec38Now87.includes("23 theorems / 136 steps") && spec38Now87.includes("77 theorems / 539 steps") && spec38Now87.includes("chain_induction") && spec38Now87.includes("general enum induction is not finished"), "docs/spec/38-proofs.md", "spec 38 or its mirror is missing v0.87 counts or is not byte-identical");
ok(fs.readFileSync("docs/spec/07-toolchain.md", "utf8").includes("velith repl [--wasm]") && fs.readFileSync("docs/spec/16-error-handling.md", "utf8").includes("E0338") && fs.readFileSync("docs/spec/13-apps-and-stdlib.md", "utf8").includes("text::replace_all"), "docs/spec", "spec chapters 07/13/16 are missing v0.87 REPL, E0338 or text rules");

const enumsHtml84 = fs.readFileSync(path.join(docs, "language-enums.html"), "utf8");
ok(enumsHtml84.includes("4096 active user calls") && enumsHtml84.includes("Guard reachability is not decided statically.") && enumsHtml84.includes("E0330") && enumsHtml84.includes("E0332"), "docs/language-enums.html", "enums guide does not record v0.83 guards/wildcards or the v0.84 limits");

if (failures.length) {
  console.error(`site check FAILED: ${failures.length} failure(s), ${checks} checks`);
  for (const f of failures) console.error("  - " + f);
  process.exit(1);
}
console.log(`site check passed: ${checks} checks across ${pages} pages and ${redirects} redirect stubs (${files.length} files)`);
