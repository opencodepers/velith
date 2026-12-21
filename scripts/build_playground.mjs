#!/usr/bin/env node
// Bundle the TypeScript compiler for the browser playground.
// Run from the repository root: node scripts/build_playground.mjs
// Output: docs/playground-compiler.js (IIFE, global VelithPlayground.compile).

import { createRequire } from "node:module";
import { statSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const require = createRequire(join(root, "compiler", "package.json"));
const esbuild = require("esbuild");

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
console.log(`built docs/playground-compiler.js (${size} bytes, gzip served by Pages)`);
