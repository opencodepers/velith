// Browser shim for node:url used only by the playground bundle.
// The playground has no filesystem; this is only used to build a path string
// that the fs shim then reports as missing.

export function fileURLToPath(url: string | URL): string {
  return String(url).replace(/^file:\/\//, "");
}
