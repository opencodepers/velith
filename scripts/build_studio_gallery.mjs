#!/usr/bin/env node
// Regenerate docs/studio-gallery-data.js from the real committed studio clips,
// GIFs, stills, sources and wasm files. Run from the repository root:
// node scripts/build_studio_gallery.mjs

import { writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildStudioGalleryData, studioGalleryDataJs } from "./studio_gallery_data.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const data = buildStudioGalleryData(root);
const text = studioGalleryDataJs(data);
writeFileSync(join(root, "docs", "studio-gallery-data.js"), text);
const webmBytes = data.entries.reduce((sum, entry) => sum + entry.webm.bytes, 0);
const gifBytes = data.entries.reduce((sum, entry) => sum + entry.gif.bytes, 0);
console.log(`built docs/studio-gallery-data.js: ${data.entryCount} scenes, ${webmBytes} WebM bytes, ${gifBytes} GIF bytes (${text.length} bytes of data)`);
