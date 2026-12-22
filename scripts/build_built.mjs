#!/usr/bin/env node
// Regenerate docs/built-data.js from the real files in this repository.
// Run from the repository root: node scripts/build_built.mjs

import { writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildBuiltData, builtDataJs } from "./built_data.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const data = buildBuiltData(root);
const text = builtDataJs(data);
writeFileSync(join(root, "docs", "built-data.js"), text);
const totalBytes = data.entries.reduce(
  (sum, entry) => sum + entry.compilations.reduce((inner, item) => inner + item.bytes, 0),
  0,
);
console.log(`built docs/built-data.js: ${data.entryCount} entries, ${totalBytes} compiled bytes in total (${text.length} bytes of data)`);
