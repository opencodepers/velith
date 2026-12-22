// `velith publish` validation and packing (v0.18).

import { relative, sep } from "node:path";
import { packageError, readManifest, findManifest, type Manifest } from "../manifest.ts";
import { createPackageArchive, packageFiles, sha256Tag } from "./archive.ts";
import { configuredRegistry, publishPackage, type RegistryConfig } from "./registry.ts";
import { parseVersion } from "./semver.ts";

export const ALLOWED_LICENSES = [
  "MIT",
  "Apache-2.0",
  "BSD-2-Clause",
  "BSD-3-Clause",
  "ISC",
  "Zlib",
  "MPL-2.0",
  "Unlicense",
  "CC0-1.0",
];

export interface PublishOutput {
  manifest: Manifest;
  registry: RegistryConfig;
  files: string[];
  archiveBytes: number;
  checksum: string;
  archiveName: string;
  archivePath: string;
}

export function validatePublishManifest(manifest: Manifest): void {
  if (!/^[a-z][a-z0-9_-]{0,63}$/.test(manifest.name)) {
    throw packageError(
      `package name \`${manifest.name}\` is not valid for the registry`,
      "use lowercase letters, digits, `_` and `-`, start with a letter, at most 64 characters",
    );
  }
  if (!parseVersion(manifest.version)) {
    throw packageError(
      `package version \`${manifest.version}\` is not valid semver`,
      "use MAJOR.MINOR.PATCH, for example 1.0.0",
    );
  }
  if (manifest.license === "") {
    throw packageError(`package \`${manifest.name}\` needs a license in velith.toml`, `add license = "MIT" to [package]`);
  }
  if (!ALLOWED_LICENSES.includes(manifest.license)) {
    throw packageError(
      `license \`${manifest.license}\` is not allowed in the Velith registry`,
      `use one of ${ALLOWED_LICENSES.join(", ")}`,
    );
  }
  for (const dep of manifest.dependencies) {
    if (dep.source.kind !== "registry") {
      throw packageError(
        `package \`${manifest.name}\` has a ${dep.source.kind} dependency \`${dep.name}\`; published packages may depend only on registry packages`,
        "use a registry version range in [dependencies]",
      );
    }
  }
  if (manifest.files !== null) {
    const entryRel = relative(manifest.dir, manifest.entry).split(sep).join("/");
    if (entryRel.startsWith("..")) {
      throw packageError(`entry file \`${manifest.entryText}\` is outside the package folder`, "keep the entry inside the package folder");
    }
    if (!entryRel.startsWith("src/") && !manifest.files.some((f) => f === entryRel || entryRel.startsWith(f.replace(/\/+$/, "") + "/"))) {
      throw packageError(`entry file \`${manifest.entryText}\` is not included in the manifest files list`, "add the entry file or its folder to files");
    }
  }
}

export async function publishProject(startDir: string = process.cwd()): Promise<PublishOutput> {
  const file = findManifest(startDir);
  if (file === null) {
    throw packageError("no velith.toml found to publish", "run `velith publish` inside a package folder with velith.toml");
  }
  const manifest = readManifest(file);
  validatePublishManifest(manifest);
  const files = packageFiles(manifest.dir, manifest);
  const entryRel = relative(manifest.dir, manifest.entry).split(sep).join("/");
  if (!files.includes(entryRel)) {
    throw packageError(`entry file \`${manifest.entryText}\` is not packed into the package`, "include the entry file in the package files");
  }
  const archiveName = `packages/${manifest.name}-${manifest.version}.tar.gz`;
  const { buffer } = createPackageArchive(manifest.dir, manifest);
  const config = configuredRegistry(manifest.dir);
  const result = await publishPackage(config, { manifest, archive: buffer, archiveName });
  return {
    manifest,
    registry: config,
    files,
    archiveBytes: buffer.length,
    checksum: sha256Tag(buffer),
    archiveName,
    archivePath: result.archivePath,
  };
}
