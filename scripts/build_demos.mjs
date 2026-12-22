#!/usr/bin/env node
// Build every demos/*.vel to docs/demos/<name>.wasm, copy each .vel source to docs/demos/,
// and copy the loader to docs/velith.js.
// Run from the repository root: node scripts/build_demos.mjs

import { copyFileSync, cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildWasm } from "../compiler/src/driver.ts";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const demosDir = join(root, "demos");
const outDir = join(root, "docs", "demos");
mkdirSync(outDir, { recursive: true });

// Library and test files live with the demos but are not standalone pages.
const files = readdirSync(demosDir)
  .filter((f) => f.endsWith(".vel"))
  .filter((f) => !f.endsWith("_engine.vel") && !f.endsWith("_test.vel") && !f.startsWith("_"))
  .sort();
if (files.length === 0) {
  console.error("No .vel files found in demos/");
  process.exit(1);
}

for (const file of files) {
  const name = file.slice(0, -4);
  const source = readFileSync(join(demosDir, file), "utf8");
  let bytes;
  try {
    bytes = buildWasm(`demos/${file}`, source);
  } catch (err) {
    console.error(`Failed to build demos/${file}:`);
    console.error(err && err.message ? err.message : String(err));
    process.exit(1);
  }
  const out = join(outDir, `${name}.wasm`);
  writeFileSync(out, bytes);
  copyFileSync(join(demosDir, file), join(outDir, file));
  console.log(`built docs/demos/${name}.wasm (${bytes.length} bytes) + copied ${name}.vel`);
}

copyFileSync(join(demosDir, "velith.js"), join(root, "docs", "velith.js"));
console.log("copied demos/velith.js to docs/velith.js");

// Publish the git-backed registry folder with the site so docs/packages.html can read it live.
const registryDir = join(root, "registry");
const docsRegistry = join(root, "docs", "registry");
if (existsSync(registryDir)) {
  rmSync(docsRegistry, { recursive: true, force: true });
  cpSync(registryDir, docsRegistry, { recursive: true });
  console.log("copied registry/ to docs/registry/");
}
