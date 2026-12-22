#!/usr/bin/env node
// Generate stdlib/ca-bundle.pem from curl's official CA bundle, which is
// extracted from Mozilla's CA database. Run from the repository root:
//   node scripts/update_ca_bundle.mjs
// The generated file is a plain PEM bundle. Velith never embeds root keys in
// source: callers pass this file (or another PEM/path) to std/http.

import { writeFileSync } from "node:fs";
import path from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SOURCE = "https://curl.se/ca/cacert.pem";

const response = await fetch(SOURCE, { headers: { "user-agent": "velith-ca-bundle-updater/1.0" } });
if (!response.ok) {
  console.error(`failed to fetch ${SOURCE}: HTTP ${response.status}`);
  process.exit(1);
}
const body = (await response.text()).replace(/\r\n/g, "\n");
const certCount = (body.match(/^-----BEGIN CERTIFICATE-----$/gm) ?? []).length;
if (certCount < 100) {
  console.error(`refusing to write bundle: only ${certCount} certificates found`);
  process.exit(1);
}
const mozillaDate = /^## Certificate data from Mozilla as of: (.+)$/m.exec(body)?.[1] ?? "unknown";
const fetched = new Date().toISOString().slice(0, 10);
const header = [
  "# Velith CA bundle",
  "# Source: " + SOURCE + " (curl's CA bundle, extracted from Mozilla's CA database)",
  "# Mozilla certificate data date: " + mozillaDate,
  `# Fetched (UTC): ${fetched}`,
  "# Regenerate with: node scripts/update_ca_bundle.mjs",
  `# Certificates: ${certCount}`,
  "# This is a data file, not source code. Replace it or pass your own PEM/path to std/http.",
  "",
].join("\n");
const out = header + body;
const outPath = path.join(root, "stdlib", "ca-bundle.pem");
writeFileSync(outPath, out, "utf8");
console.log(`wrote stdlib/ca-bundle.pem (${certCount} certificates, Mozilla data ${mozillaDate}, fetched ${fetched})`);
