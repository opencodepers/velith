// Browser shim for node:fs used only by the playground bundle.
// The playground compiles one file; other imports have no files to read.

export function existsSync(_path: string): boolean {
  return false;
}

export function readFileSync(_path: string): string {
  throw new Error("file imports are not available in the browser playground");
}
