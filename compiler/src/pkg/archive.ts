// Deterministic package archive packing and extraction (v0.18).
// Pure TypeScript tar (ustar) + gzip via node:zlib.

import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { dirname, join, relative, resolve, sep } from "node:path";
import { gunzipSync, gzipSync } from "node:zlib";
import { err } from "../diagnostics.ts";
import type { Manifest } from "../manifest.ts";

const SKIP_DIRS = new Set(["dist", "build", "out", "target", ".git", ".velith", "node_modules"]);
const DEFAULT_EXTRA = new Set(["velith.toml", "README.md", "LICENSE"]);

function isBuildOrHidden(segment: string): boolean {
  return SKIP_DIRS.has(segment) || (segment.startsWith(".") && segment !== ".");
}

function walkDir(root: string, dir: string, out: string[], includeAll: boolean): void {
  if (!existsSync(dir)) return;
  const entries = readdirSync(dir).sort();
  for (const name of entries) {
    if (isBuildOrHidden(name)) continue;
    const abs = join(dir, name);
    const st = statSync(abs);
    if (st.isDirectory()) {
      walkDir(root, abs, out, includeAll);
    } else if (st.isFile()) {
      const rel = relative(root, abs).split(sep).join("/");
      if (includeAll || name.endsWith(".vel") || DEFAULT_EXTRA.has(rel)) out.push(rel);
    }
  }
}

/** Files packed for a package: source only, never build output. */
export function packageFiles(dir: string, manifest: Manifest): string[] {
  const root = resolve(dir);
  const files = new Set<string>();
  const addFile = (rel: string): void => {
    const abs = resolve(root, rel);
    if (abs !== root && !abs.startsWith(root + sep)) {
      throw err("E0408", `package file \`${rel}\` escapes the package folder`, { file: manifest.file, line: 1, col: 1, offset: 0 }, 1, "use a relative path inside the package");
    }
    if (!existsSync(abs)) {
      throw err("E0408", `package file \`${rel}\` listed in velith.toml does not exist`, { file: manifest.file, line: 1, col: 1, offset: 0 }, 1, "fix the `files` list or create the file");
    }
    const st = statSync(abs);
    if (st.isFile()) {
      const relPosix = relative(root, abs).split(sep).join("/");
      files.add(relPosix);
    } else     if (st.isDirectory()) {
      const collected: string[] = [];
      walkDir(root, abs, collected, false);
      for (const rel of collected) files.add(rel);
    } else {
      throw err("E0408", `package file \`${rel}\` is not a regular file or folder`, { file: manifest.file, line: 1, col: 1, offset: 0 }, 1, "use files and folders");
    }
  };
  if (manifest.files && manifest.files.length > 0) {
    for (const rel of manifest.files) addFile(rel);
  } else {
    const collected: string[] = [];
    walkDir(root, root, collected, false);
    for (const rel of collected) files.add(rel);
  }
  // The manifest is always part of the package.
  files.add("velith.toml");
  return [...files].sort();
}

function writeOctal(buf: Buffer, offset: number, length: number, value: number): void {
  const text = Math.max(0, Math.floor(value)).toString(8).padStart(length - 1, "0");
  buf.write(text.slice(-(length - 1)), offset, length - 1, "ascii");
  buf[offset + length - 1] = 0;
}

function splitUstarPath(rel: string): { name: string; prefix: string } {
  if (rel.length <= 100) return { name: rel, prefix: "" };
  const slash = rel.lastIndexOf("/");
  if (slash <= 0) {
    throw err("E0408", `package file path \`${rel}\` is too long for tar`, { file: "<pack>", line: 1, col: 1, offset: 0 }, 1, "shorten the file path");
  }
  const prefix = rel.slice(0, slash);
  const name = rel.slice(slash + 1);
  if (name.length > 100 || prefix.length > 155) {
    throw err("E0408", `package file path \`${rel}\` is too long for tar`, { file: "<pack>", line: 1, col: 1, offset: 0 }, 1, "shorten the file path");
  }
  return { name, prefix };
}

function tarHeader(rel: string, size: number): Buffer {
  const { name, prefix } = splitUstarPath(rel);
  const h = Buffer.alloc(512, 0);
  h.write(name, 0, 100, "utf8");
  writeOctal(h, 100, 8, 0o644);
  writeOctal(h, 108, 8, 0);
  writeOctal(h, 116, 8, 0);
  writeOctal(h, 124, 12, size);
  writeOctal(h, 136, 12, 0);
  h.fill(0x20, 148, 156);
  h.write("0", 156, 1, "ascii");
  h.write("ustar", 257, 5, "ascii");
  h[262] = 0;
  h.write("00", 263, 2, "ascii");
  h.write(prefix, 345, 155, "utf8");
  let sum = 0;
  for (let i = 0; i < 512; i++) sum += h[i]!;
  const chk = sum.toString(8).padStart(6, "0");
  h.write(chk, 148, 6, "ascii");
  h[154] = 0;
  h[155] = 0x20;
  return h;
}

/** Build a deterministic .tar.gz from the package's source files. */
export function createPackageArchive(dir: string, manifest: Manifest): { buffer: Buffer; files: string[] } {
  const files = packageFiles(dir, manifest);
  const parts: Buffer[] = [];
  for (const rel of files) {
    const data = readFileSync(join(dir, rel));
    parts.push(tarHeader(rel, data.length));
    parts.push(data);
    const pad = (512 - (data.length % 512)) % 512;
    if (pad > 0) parts.push(Buffer.alloc(pad, 0));
  }
  parts.push(Buffer.alloc(1024, 0));
  return { buffer: gzipSync(Buffer.concat(parts), { level: 9 }), files };
}

export function sha256Hex(data: Buffer | string): string {
  return createHash("sha256").update(data).digest("hex");
}

export function sha256Tag(data: Buffer | string): string {
  return `sha256:${sha256Hex(data)}`;
}

/** Extract a .tar.gz package archive into destDir; returns the extracted relative paths. */
export function extractPackageArchive(buffer: Buffer, destDir: string): string[] {
  let tar: Buffer;
  try {
    tar = gunzipSync(buffer);
  } catch {
    throw err("E0408", "package archive is not a valid gzip file", { file: "<archive>", line: 1, col: 1, offset: 0 }, 1, "the registry archive may be damaged");
  }
  const dest = resolve(destDir);
  mkdirSync(dest, { recursive: true });
  const out: string[] = [];
  let offset = 0;
  while (offset + 512 <= tar.length) {
    const h = tar.subarray(offset, offset + 512);
    if (h.every((b) => b === 0)) break;
    const rawName = h.subarray(0, 100).toString("utf8").replace(/\0.*$/, "");
    const rawPrefix = h.subarray(345, 500).toString("utf8").replace(/\0.*$/, "");
    const rel = (rawPrefix ? `${rawPrefix}/` : "") + rawName;
    const sizeText = h.subarray(124, 136).toString("ascii").replace(/\0.*$/, "").trim();
    const size = parseInt(sizeText || "0", 8);
    if (!Number.isFinite(size) || size < 0) {
      throw err("E0408", "package archive has an invalid file size", { file: "<archive>", line: 1, col: 1, offset: 0 }, 1, "the registry archive may be damaged");
    }
    const type = String.fromCharCode(h[156] ?? 48);
    const normalized = rel.replace(/\\/g, "/");
    if (normalized === "" || normalized.startsWith("/") || normalized.split("/").includes("..") || normalized.includes("\0")) {
      throw err("E0408", `package archive has an unsafe path \`${normalized}\``, { file: "<archive>", line: 1, col: 1, offset: 0 }, 1, "the registry archive may be damaged");
    }
    offset += 512;
    if (offset + size > tar.length) {
      throw err("E0408", "package archive is truncated", { file: "<archive>", line: 1, col: 1, offset: 0 }, 1, "the registry archive may be damaged");
    }
    const data = tar.subarray(offset, offset + size);
    offset += Math.ceil(size / 512) * 512;
    if (type === "5") {
      mkdirSync(join(dest, normalized), { recursive: true });
      continue;
    }
    if (type !== "0" && type !== "\0") continue;
    const target = resolve(dest, normalized);
    if (target !== dest && !target.startsWith(dest + sep)) {
      throw err("E0408", `package archive path \`${normalized}\` escapes the target folder`, { file: "<archive>", line: 1, col: 1, offset: 0 }, 1, "the registry archive may be damaged");
    }
    mkdirSync(dirname(target), { recursive: true });
    writeFileSync(target, data);
    out.push(normalized);
  }
  return out.sort();
}

/** Content hash of the package's source files (paths and bytes). */
export function contentHashDir(dir: string, manifest: Manifest): string {
  const files = packageFiles(dir, manifest);
  const h = createHash("sha256");
  for (const rel of files) {
    const data = readFileSync(join(dir, rel));
    h.update(`${rel}\0${data.length}\0`);
    h.update(data);
  }
  return `sha256:${h.digest("hex")}`;
}
