// Semver versions and requirements for Velith packages (v0.18, pre-releases v0.25).
// Versions are MAJOR.MINOR.PATCH with an optional -PRERELEASE suffix.
// Ranges support exact, ^, ~, comparisons, wildcards, comma or space AND
// lists and `||` OR lists. Pre-release versions are selected only when a
// range asks for one on the same MAJOR.MINOR.PATCH tuple, or when the caller
// passes includePrerelease (the CLI --pre flag).

export interface Semver {
  major: number;
  minor: number;
  patch: number;
  /** Dot-separated pre-release identifiers, absent for stable versions. */
  prerelease?: string[];
}

export interface Comparator {
  op: ">=" | ">" | "<=" | "<" | "=";
  version: Semver;
}

export interface Range {
  /** OR of comparator sets; each set is AND of comparators. */
  sets: Comparator[][];
  text: string;
}

export interface RangeOptions {
  includePrerelease?: boolean;
}

const CORE_RE = /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/;
const PARTIAL_RE = /^(0|[1-9]\d*)(?:\.(0|[1-9]\d*)(?:\.(0|[1-9]\d*))?)?$/;
const IDENT_RE = /^[0-9A-Za-z-]+$/;

export function parseVersion(text: string): Semver | null {
  const raw = text.trim();
  if (raw === "") return null;
  const dash = raw.indexOf("-");
  const core = dash < 0 ? raw : raw.slice(0, dash);
  const m = CORE_RE.exec(core);
  if (!m) return null;
  const major = Number(m[1]);
  const minor = Number(m[2]);
  const patch = Number(m[3]);
  if (!Number.isSafeInteger(major) || !Number.isSafeInteger(minor) || !Number.isSafeInteger(patch)) return null;
  if (dash >= 0) {
    const preText = raw.slice(dash + 1);
    if (preText === "") return null;
    const parts = preText.split(".");
    for (const part of parts) {
      if (!IDENT_RE.test(part)) return null;
      // Numeric identifiers must not have leading zeros (semver 2.0).
      if (/^\d+$/.test(part) && part.length > 1 && part[0] === "0") return null;
    }
    return { major, minor, patch, prerelease: parts };
  }
  return { major, minor, patch };
}

export function formatVersion(v: Semver): string {
  const base = `${v.major}.${v.minor}.${v.patch}`;
  return v.prerelease && v.prerelease.length > 0 ? `${base}-${v.prerelease.join(".")}` : base;
}

function compareIdentifier(a: string, b: string): number {
  const aNum = /^\d+$/.test(a);
  const bNum = /^\d+$/.test(b);
  if (aNum && bNum) {
    const an = BigInt(a);
    const bn = BigInt(b);
    if (an !== bn) return an < bn ? -1 : 1;
    return 0;
  }
  if (aNum) return -1;
  if (bNum) return 1;
  if (a === b) return 0;
  return a < b ? -1 : 1;
}

function comparePrerelease(a: string[] | undefined, b: string[] | undefined): number {
  const ap = a && a.length > 0 ? a : null;
  const bp = b && b.length > 0 ? b : null;
  if (ap === null && bp === null) return 0;
  if (ap === null) return 1; // stable has higher precedence than a pre-release
  if (bp === null) return -1;
  const len = Math.max(ap.length, bp.length);
  for (let i = 0; i < len; i++) {
    if (i >= ap.length) return -1; // fewer identifiers has lower precedence
    if (i >= bp.length) return 1;
    const c = compareIdentifier(ap[i]!, bp[i]!);
    if (c !== 0) return c;
  }
  return 0;
}

export function compareSemver(a: Semver, b: Semver): number {
  if (a.major !== b.major) return a.major < b.major ? -1 : 1;
  if (a.minor !== b.minor) return a.minor < b.minor ? -1 : 1;
  if (a.patch !== b.patch) return a.patch < b.patch ? -1 : 1;
  return comparePrerelease(a.prerelease, b.prerelease);
}

function sameCore(a: Semver, b: Semver): boolean {
  return a.major === b.major && a.minor === b.minor && a.patch === b.patch;
}

function parsePartial(text: string): { major: number; minor: number | null; patch: number | null } | null {
  const m = PARTIAL_RE.exec(text);
  if (!m) return null;
  const major = Number(m[1]);
  const minor = m[2] === undefined ? null : Number(m[2]);
  const patch = m[3] === undefined ? null : Number(m[3]);
  if (!Number.isSafeInteger(major)) return null;
  if (minor !== null && !Number.isSafeInteger(minor)) return null;
  if (patch !== null && !Number.isSafeInteger(patch)) return null;
  return { major, minor, patch };
}

function lowerOf(p: { major: number; minor: number | null; patch: number | null }): Semver {
  return { major: p.major, minor: p.minor ?? 0, patch: p.patch ?? 0 };
}

function parseComparatorToken(token: string): Comparator[] | null {
  const t = token.trim();
  if (t === "" || t === "*" || t === "x" || t === "X") return [{ op: ">=", version: { major: 0, minor: 0, patch: 0 } }];
  const m = /^(>=|<=|>|<|=|\^|~)?\s*(.+)$/.exec(t);
  if (!m) return null;
  const op = m[1] ?? "";
  const rest = m[2]!.trim();
  if (rest === "*" || rest === "x" || rest === "X") {
    if (op === "" || op === "=" || op === "^" || op === "~") return [{ op: ">=", version: { major: 0, minor: 0, patch: 0 } }];
    return null;
  }
  const full = parseVersion(rest);
  if (full) {
    if (op === "^") {
      const low = full;
      let high: Semver;
      if (low.major > 0) high = { major: low.major + 1, minor: 0, patch: 0 };
      else if (low.minor > 0) high = { major: 0, minor: low.minor + 1, patch: 0 };
      else high = { major: 0, minor: 0, patch: low.patch + 1 };
      return [{ op: ">=", version: low }, { op: "<", version: high }];
    }
    if (op === "~") {
      const low = full;
      return [{ op: ">=", version: low }, { op: "<", version: { major: low.major, minor: low.minor + 1, patch: 0 } }];
    }
    if (op === ">=" || op === ">" || op === "<=" || op === "<") return [{ op, version: full }];
    return [{ op: "=", version: full }];
  }
  const p = parsePartial(rest);
  if (!p) return null;
  if (op === "^") {
    const low = lowerOf(p);
    let high: Semver;
    if (low.major > 0) high = { major: low.major + 1, minor: 0, patch: 0 };
    else if (p.minor !== null && low.minor > 0) high = { major: 0, minor: low.minor + 1, patch: 0 };
    else if (p.minor !== null && p.patch !== null) high = { major: 0, minor: 0, patch: low.patch + 1 };
    else high = { major: 0, minor: 1, patch: 0 };
    return [{ op: ">=", version: low }, { op: "<", version: high }];
  }
  if (op === "~") {
    const low = lowerOf(p);
    const high: Semver = p.minor === null
      ? { major: low.major + 1, minor: 0, patch: 0 }
      : { major: low.major, minor: low.minor + 1, patch: 0 };
    return [{ op: ">=", version: low }, { op: "<", version: high }];
  }
  if (op === ">=" || op === ">" || op === "<=" || op === "<") {
    return [{ op, version: lowerOf(p) }];
  }
  // Exact/bare: `1` and `1.2` are wildcard forms; `1.2.3` is exact.
  if (op === "" || op === "=") {
    if (p.minor === null) {
      return [{ op: ">=", version: { major: p.major, minor: 0, patch: 0 } }, { op: "<", version: { major: p.major + 1, minor: 0, patch: 0 } }];
    }
    if (p.patch === null) {
      return [{ op: ">=", version: { major: p.major, minor: p.minor, patch: 0 } }, { op: "<", version: { major: p.major, minor: p.minor + 1, patch: 0 } }];
    }
    return [{ op: "=", version: lowerOf(p) }];
  }
  return null;
}

export function parseRange(text: string): Range | null {
  const raw = text.trim();
  if (raw === "") return null;
  const orParts = raw.split("||");
  const sets: Comparator[][] = [];
  for (const part of orParts) {
    const trimmed = part.trim();
    if (trimmed === "") return null;
    // Split on commas or whitespace, but keep `>= 1.2.3` and `^ 1.2.3` together.
    const normalized = trimmed.replace(/(>=|<=|>|<|=|\^|~)\s+/g, "$1");
    const tokens = normalized.split(/[,\s]+/).filter(Boolean);
    if (tokens.length === 0) return null;
    const set: Comparator[] = [];
    for (const tok of tokens) {
      const comps = parseComparatorToken(tok);
      if (comps === null) return null;
      set.push(...comps);
    }
    sets.push(set);
  }
  return { sets, text: raw };
}

export function isSemverRange(text: string): boolean {
  return parseRange(text) !== null;
}

function satisfiesComparator(v: Semver, c: Comparator): boolean {
  const cmp = compareSemver(v, c.version);
  switch (c.op) {
    case ">=": return cmp >= 0;
    case ">": return cmp > 0;
    case "<=": return cmp <= 0;
    case "<": return cmp < 0;
    case "=": return cmp === 0;
  }
}

export function satisfiesRange(version: string | Semver, range: string | Range, opts: RangeOptions = {}): boolean {
  const v = typeof version === "string" ? parseVersion(version) : version;
  if (!v) return false;
  const r = typeof range === "string" ? parseRange(range) : range;
  if (!r) return false;
  return r.sets.some((set) => {
    if (!set.every((c) => satisfiesComparator(v, c))) return false;
    if (v.prerelease && v.prerelease.length > 0 && !opts.includePrerelease) {
      // A pre-release is allowed only when the range explicitly mentions a
      // pre-release on the same MAJOR.MINOR.PATCH tuple.
      return set.some((c) => c.version.prerelease && c.version.prerelease.length > 0 && sameCore(c.version, v));
    }
    return true;
  });
}

/** Sort version strings from highest to lowest (invalid versions last). */
export function sortVersionsDescending(versions: string[]): string[] {
  return [...versions].sort((a, b) => {
    const va = parseVersion(a);
    const vb = parseVersion(b);
    if (va && vb) return compareSemver(vb, va);
    if (va) return -1;
    if (vb) return 1;
    return b.localeCompare(a);
  });
}
