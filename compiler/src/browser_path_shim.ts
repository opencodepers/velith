// Small POSIX-style path shim for node:path in the playground bundle.

export function resolve(...parts: string[]): string {
  let out = "";
  for (const part of parts) {
    if (!part) continue;
    if (part.startsWith("/")) out = part;
    else out = out === "" ? part : `${out.replace(/\/+$/, "")}/${part}`;
  }
  const segs: string[] = [];
  for (const seg of out.split("/")) {
    if (seg === "." || seg === "") continue;
    if (seg === "..") segs.pop();
    else segs.push(seg);
  }
  return (out.startsWith("/") ? "/" : "") + segs.join("/");
}

export function dirname(p: string): string {
  const i = p.lastIndexOf("/");
  if (i < 0) return ".";
  if (i === 0) return "/";
  return p.slice(0, i);
}

export function basename(p: string): string {
  const i = p.lastIndexOf("/");
  return i < 0 ? p : p.slice(i + 1);
}
