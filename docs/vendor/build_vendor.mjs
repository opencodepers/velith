#!/usr/bin/env node
// Rebuild docs/vendor/ from the pinned Primer packages in compiler/node_modules.
// Run from the repository root after `cd compiler && npm install`:
//   node docs/vendor/build_vendor.mjs
//
// The generated files are committed so GitHub Pages needs no build step at
// page load and no runtime CDN.

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, "../..");
const modules = path.join(root, "compiler", "node_modules", "@primer");

function read(rel) {
  return fs.readFileSync(path.join(modules, rel), "utf8");
}
function write(name, text) {
  fs.writeFileSync(path.join(here, name), text);
}

const versions = {};
for (const pkg of ["primitives", "css", "view-components", "octicons"]) {
  versions[pkg] = JSON.parse(read(`${pkg}/package.json`)).version;
}

// 1. Design tokens: every base and functional token file, then the light and
// dark themes. The theme selectors match Primer's data-color-mode attributes.
function cssFiles(dir, out = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const abs = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === "themes") continue;
      cssFiles(abs, out);
    } else if (entry.name.endsWith(".css")) {
      out.push(abs);
    }
  }
  return out;
}
const tokenDir = path.join(modules, "primitives", "dist", "css");
const tokenFiles = [
  ...cssFiles(path.join(tokenDir, "base")).sort(),
  ...cssFiles(path.join(tokenDir, "functional")).sort(),
];
const lightTheme = fs.readFileSync(path.join(tokenDir, "functional", "themes", "light.css"), "utf8");
const darkTheme = fs.readFileSync(path.join(tokenDir, "functional", "themes", "dark.css"), "utf8");
let tokens = "/* @primer/primitives tokens (light and dark) */\n";
for (const file of tokenFiles) tokens += fs.readFileSync(file, "utf8").trim() + "\n";
tokens += "\n" + lightTheme.trim() + "\n\n" + darkTheme.trim() + "\n";
write("primer-primitives.css", tokens);
write("primer-primitives-light.css", lightTheme);
write("primer-primitives-dark.css", darkTheme);
write("LICENSE.primer-primitives", read("primitives/LICENSE"));

// 2. @primer/css: base, utilities and layout primitives.
write("primer.css", read("css/dist/primer.css"));
write("LICENSE.primer-css", read("css/LICENSE"));

// 3. @primer/view-components: the component CSS that @primer/css 22 moved out
// of its main bundle (Box, Button, Label, Counter, ActionList, TimelineItem,
// Subhead, flash, blankslate, breadcrumbs, Layout).
write("primer-view-components.css", read("view-components/app/assets/styles/primer_view_components.css"));
write("LICENSE.primer-view-components", read("view-components/LICENSE.txt"));

// 4. Octicons: copy the icons the site uses and build one local SVG sprite.
const iconNames = [
  "mark-github", "sun", "moon", "book", "code", "check", "alert", "x", "info",
  "list-unordered", "file", "search", "copy", "play", "stop", "gear", "shield-check",
  "light-bulb", "arrow-right", "download", "upload", "repo", "terminal", "pencil",
  "trash", "plus", "chevron-right", "home", "workflow", "table", "paintbrush",
  "pulse", "lock", "globe", "git-branch", "law", "stack", "beaker", "zap", "clock",
];
const svgDir = path.join(modules, "octicons", "build", "svg");
const iconDir = path.join(here, "octicons");
fs.mkdirSync(iconDir, { recursive: true });
const symbols = [];
for (const name of iconNames) {
  const file = path.join(svgDir, `${name}-16.svg`);
  if (!fs.existsSync(file)) throw new Error(`missing octicon ${name}-16.svg`);
  const svg = fs.readFileSync(file, "utf8");
  fs.writeFileSync(path.join(iconDir, `${name}-16.svg`), svg);
  const viewBox = /viewBox="([^"]+)"/.exec(svg)?.[1] || "0 0 16 16";
  const inner = svg.replace(/^[\s\S]*?<svg[^>]*>/, "").replace(/<\/svg>\s*$/, "").trim();
  symbols.push(`  <symbol id="${name}" viewBox="${viewBox}">${inner}</symbol>`);
}
write(
  "octicons/octicons-sprite.svg",
  `<svg xmlns="http://www.w3.org/2000/svg">\n${symbols.join("\n")}\n</svg>\n`,
);
write("octicons/LICENSE", read("octicons/LICENSE"));

console.log(
  `vendored Primer: primitives ${versions.primitives}, css ${versions.css}, view-components ${versions["view-components"]}, octicons ${versions.octicons} (${iconNames.length} icons)`,
);
