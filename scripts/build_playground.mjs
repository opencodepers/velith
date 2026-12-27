#!/usr/bin/env node
// Bundle the TypeScript compiler for the browser playground.
// Run from the repository root: node scripts/build_playground.mjs
// Output: docs/playground-compiler.js (IIFE, global VelithPlayground).
//
// The bundle embeds the current stdlib/*.vel sources and ready projects built
// from the repository examples at build time, so the playground never drifts
// from the CLI and no source is copied by hand.

import { createRequire } from "node:module";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const require = createRequire(join(root, "compiler", "package.json"));
const esbuild = require("esbuild");

const stdlibDir = join(root, "stdlib");
const stdlib = {};
for (const file of readdirSync(stdlibDir).filter((f) => f.endsWith(".vel")).sort()) {
  stdlib[file.slice(0, -4)] = readFileSync(join(stdlibDir, file), "utf8");
}
if (!stdlib.tensor || !stdlib.nn) {
  console.error("build_playground: stdlib/tensor.vel and stdlib/nn.vel are required");
  process.exit(1);
}

function repoFile(rel) {
  return readFileSync(join(root, rel), "utf8");
}

const presets = [
  {
    id: "xor",
    name: "XOR training",
    description: "A 2-4-1 network learns XOR with tensor autodiff and nn. Loss falls as it trains.",
    entry: "main.vel",
    files: [{ name: "main.vel", source: repoFile("examples/train_xor.vel") }],
  },
  {
    id: "dom",
    name: "DOM panel",
    description: "Uses import web to set text and an attribute on the DOM target below the output.",
    entry: "main.vel",
    files: [{ name: "main.vel", source: repoFile("examples/playground/dom.vel") }],
  },
  {
    id: "state",
    name: "Stateful handler",
    description: "Capturing handler with a shared list cell: click the DOM target to add items and see state change.",
    entry: "main.vel",
    files: [{ name: "main.vel", source: repoFile("examples/playground/state.vel") }],
  },
  {
    id: "treefold",
    name: "Recursive enum Tree",
    description: "A recursive enum Tree: count nodes, fold labels, mirror the tree and print the real results.",
    entry: "main.vel",
    files: [{ name: "main.vel", source: repoFile("examples/treefold.vel") }],
  },
  {
    id: "struct",
    name: "Struct, match, list",
    description: "A struct, an enum with match and a list of team members.",
    entry: "main.vel",
    files: [{ name: "main.vel", source: repoFile("examples/playground/types.vel") }],
  },
  {
    id: "modules",
    name: "Two-file module",
    description: "main.vel imports math.vel from the same project, like the CLI.",
    entry: "main.vel",
    files: [
      { name: "main.vel", source: repoFile("examples/playground/modules/main.vel") },
      { name: "math.vel", source: repoFile("examples/playground/modules/math.vel") },
    ],
  },
  {
    id: "tensor",
    name: "Tensor shapes + matmul",
    description: "Tensor shapes, transpose, reshape and a 2x3 by 3x2 matmul from the bundled stdlib.",
    entry: "main.vel",
    files: [{ name: "main.vel", source: repoFile("examples/playground/tensor_shapes.vel") }],
  },
  {
    id: "json",
    name: "JSON parse + edit",
    description: "Parses JSON with std/json, edits keys and arrays, and prints the serialized result.",
    entry: "main.vel",
    files: [{ name: "main.vel", source: repoFile("examples/playground/json.vel") }],
  },
  {
    id: "live",
    name: "Storage + fetch",
    description: "Saves and loads text in browser storage, fetches live weather JSON from Open-Meteo and runs a timer.",
    entry: "main.vel",
    files: [{ name: "main.vel", source: repoFile("examples/playground/live.vel") }],
  },
  {
    id: "ws",
    name: "WebSocket browser client",
    description: "Opens a real browser WebSocket with web::ws_open and says honestly that it needs the local chat server.",
    entry: "main.vel",
    files: [{ name: "main.vel", source: repoFile("examples/playground/ws.vel") }],
  },
  {
    id: "errors",
    name: "Result and ? end to end",
    description: "Uses Result, the ? operator, parse_int_or, match and expect to report good and bad input.",
    entry: "main.vel",
    files: [{ name: "main.vel", source: repoFile("examples/playground/errors.vel") }],
  },
  {
    id: "collections",
    name: "Map and Set",
    description: "Word counts with Map and Set, struct keys with hash and eq, tuples and destructuring, and an anonymous function.",
    entry: "main.vel",
    files: [{ name: "main.vel", source: repoFile("examples/playground/collections.vel") }],
  },
  {
    id: "sheets",
    name: "Sheets formula engine",
    description: "A Velith Sheets subset: two-file project with the real parser, evaluator, ranges, errors and CSV export.",
    entry: "main.vel",
    files: [
      { name: "main.vel", source: repoFile("examples/playground/sheets.vel") },
      { name: "sheets_engine.vel", source: repoFile("demos/sheets_engine.vel") },
    ],
  },
  {
    id: "sums",
    name: "List sum lemmas",
    description: "Uses the std::mathproof sum, append and reverse functions that the v0.88 sum_append and sum_reverse lemmas are about: 10 and 6.",
    entry: "main.vel",
    files: [{ name: "main.vel", source: `import mathproof\n\nfn main() {\n    let xs = [1, 2]\n    let ys = [3, 4]\n    print(mathproof::sum(mathproof::append(xs, ys)))\n    print(mathproof::sum(mathproof::reverse([1, 2, 3])))\n}\n` }],
  },
  {
    id: "intdiv",
    name: "Int division and remainder",
    description: "Checked / and % truncate toward zero, matching the v0.88 Int division and remainder laws: -7 / 2 is -3 and -7 % 2 is -1.",
    entry: "main.vel",
    files: [{ name: "main.vel", source: `fn main() {\n    print(-7 / 2)\n    print(-7 % 2)\n    print(7 / -2)\n    print(7 % -2)\n}\n` }],
  },
  {
    id: "numbers",
    name: "Money, math, dates",
    description: "Uses std/math, std/format and std/time: a loan payment, decimal-safe money text, sqrt and date helpers.",
    entry: "main.vel",
    files: [{ name: "main.vel", source: repoFile("examples/playground/numbers.vel") }],
  },
];

const virtualModules = {
  "virtual:velith-stdlib": `export const STDLIB_SOURCES = ${JSON.stringify(stdlib)};\n`,
  "virtual:velith-presets": `export const PRESETS = ${JSON.stringify(presets)};\n`,
};

const outfile = join(root, "docs", "playground-compiler.js");
await esbuild.build({
  entryPoints: [join(root, "compiler", "src", "browser.ts")],
  outfile,
  bundle: true,
  format: "iife",
  globalName: "VelithPlayground",
  platform: "browser",
  target: ["es2020"],
  define: { "import.meta.url": '"file:///velith/compiler/src/modules.ts"' },
  minify: true,
  legalComments: "none",
  logLevel: "warning",
  plugins: [
    {
      name: "velith-virtual-data",
      setup(build) {
        build.onResolve({ filter: /^virtual:velith-/ }, (args) => ({ path: args.path, namespace: "velith-data" }));
        build.onLoad({ filter: /.*/, namespace: "velith-data" }, (args) => {
          const contents = virtualModules[args.path];
          if (contents === undefined) throw new Error(`unknown virtual module: ${args.path}`);
          return { contents, loader: "js" };
        });
      },
    },
    {
      name: "velith-node-shims",
      setup(build) {
        build.onResolve({ filter: /^node:fs$/ }, () => ({ path: join(root, "compiler", "src", "browser_fs_shim.ts") }));
        build.onResolve({ filter: /^node:path$/ }, () => ({ path: join(root, "compiler", "src", "browser_path_shim.ts") }));
        build.onResolve({ filter: /^node:url$/ }, () => ({ path: join(root, "compiler", "src", "browser_url_shim.ts") }));
      },
    },
  ],
});
const size = statSync(outfile).size;
console.log(`built docs/playground-compiler.js (${size} bytes, ${(size / 1024).toFixed(1)} KB)`);
console.log(`bundled stdlib: ${Object.keys(stdlib).join(", ")}`);
console.log(`generated presets: ${presets.map((p) => p.id).join(", ")}`);
