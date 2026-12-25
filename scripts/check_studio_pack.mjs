#!/usr/bin/env node
// Check the studio share pack: every committed WebM clip and GIF clip exists,
// has the right duration, frame count and header, and matches the generated
// gallery data and the files on disk. Run from the repository root:
// node scripts/check_studio_pack.mjs

import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { checkStudioGallery } from "./studio_gallery_data.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const result = checkStudioGallery(root);
if (result.failures.length) {
  console.error(`studio pack check FAILED: ${result.failures.length} failure(s), ${result.checks} checks`);
  for (const f of result.failures) console.error(`  - ${f.file}: ${f.message}`);
  process.exit(1);
}
console.log(`studio pack check passed: ${result.checks} checks across 4 WebM clips, 4 MP4 clips (with audio), 4 GIF clips and the generated studio gallery`);
