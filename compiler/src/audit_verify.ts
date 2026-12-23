// `velith audit-verify`: check the SHA-256 hash chain in a chat-server audit log.
// Walks audit.jsonl.1 first, then audit.jsonl. Each line must be a JSON object
// with a 64-hex `hash` and `prev`; canonical content is the object without
// `hash`, serialized in the fixed field order ts, event, actor, target, detail,
// prev (the same order the server writes).
import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

export const ZERO_HASH = "0".repeat(64);
export const HEX64 = /^[0-9a-f]{64}$/;
const FIELD_ORDER = ["ts", "event", "actor", "target", "detail", "prev"] as const;

export interface AuditVerifyResult {
  ok: boolean;
  entries: number;
  message: string;
  file?: string;
  line?: number;
}

export interface AuditChainInfo {
  ok: boolean;
  entries: number;
  hashes: string[];
  head: string;
  chainId: string;
  file?: string;
  line?: number;
  message: string;
}

function canonicalEntry(entry: Record<string, unknown>): string | null {
  for (const key of FIELD_ORDER) {
    if (!(key in entry)) return null;
  }
  const ts = entry.ts;
  if (typeof ts !== "number" || !Number.isFinite(ts)) return null;
  for (const key of ["event", "actor", "target", "detail", "prev"]) {
    if (typeof entry[key] !== "string") return null;
  }
  const parts: string[] = [];
  for (const key of FIELD_ORDER) {
    const value = key === "ts" ? String(entry.ts) : JSON.stringify(entry[key]);
    parts.push(`${JSON.stringify(key)}:${value}`);
  }
  return `{${parts.join(",")}}`;
}

export function auditChainId(firstHash: string): string {
  return createHash("sha256").update("velith-audit-chain-v1:" + firstHash, "utf8").digest("hex");
}

/** Recompute the full local audit chain and return its entry hashes and head. */
export function inspectAuditLog(dataDir: string): AuditChainInfo {
  const files = [join(dataDir, "audit.jsonl.1"), join(dataDir, "audit.jsonl")];
  const present = files.filter((f) => existsSync(f));
  if (present.length === 0) {
    return {
      ok: false,
      entries: 0,
      hashes: [],
      head: ZERO_HASH,
      chainId: auditChainId(ZERO_HASH),
      message: `audit log not found in ${dataDir}`,
    };
  }
  let entries = 0;
  let previous = ZERO_HASH;
  const hashes: string[] = [];
  for (const file of present) {
    let text = "";
    try {
      text = readFileSync(file, "utf8");
    } catch (e) {
      return {
        ok: false,
        entries,
        hashes,
        head: previous,
        chainId: auditChainId(hashes[0] ?? ZERO_HASH),
        file,
        line: 0,
        message: `cannot read ${file}: ${e instanceof Error ? e.message : String(e)}`,
      };
    }
    const lines = text.split("\n");
    for (let i = 0; i < lines.length; i++) {
      const raw = lines[i]!.trim();
      if (raw === "") continue;
      const lineNo = i + 1;
      let parsed: unknown;
      try {
        parsed = JSON.parse(raw);
      } catch {
        return {
          ok: false,
          entries,
          hashes,
          head: previous,
          chainId: auditChainId(hashes[0] ?? ZERO_HASH),
          file,
          line: lineNo,
          message: "invalid JSON",
        };
      }
      if (parsed === null || typeof parsed !== "object" || Array.isArray(parsed)) {
        return {
          ok: false,
          entries,
          hashes,
          head: previous,
          chainId: auditChainId(hashes[0] ?? ZERO_HASH),
          file,
          line: lineNo,
          message: "entry is not a JSON object",
        };
      }
      const entry = parsed as Record<string, unknown>;
      const hash = entry.hash;
      if (typeof hash !== "string" || !HEX64.test(hash)) {
        return {
          ok: false,
          entries,
          hashes,
          head: previous,
          chainId: auditChainId(hashes[0] ?? ZERO_HASH),
          file,
          line: lineNo,
          message: "missing or malformed hash",
        };
      }
      const prev = entry.prev;
      if (typeof prev !== "string" || !HEX64.test(prev)) {
        return {
          ok: false,
          entries,
          hashes,
          head: previous,
          chainId: auditChainId(hashes[0] ?? ZERO_HASH),
          file,
          line: lineNo,
          message: "missing or malformed prev",
        };
      }
      if (prev !== previous) {
        return {
          ok: false,
          entries,
          hashes,
          head: previous,
          chainId: auditChainId(hashes[0] ?? ZERO_HASH),
          file,
          line: lineNo,
          message: `broken link: prev ${prev.slice(0, 12)}... does not match previous hash ${previous.slice(0, 12)}...`,
        };
      }
      const canonical = canonicalEntry(entry);
      if (canonical === null) {
        return {
          ok: false,
          entries,
          hashes,
          head: previous,
          chainId: auditChainId(hashes[0] ?? ZERO_HASH),
          file,
          line: lineNo,
          message: "missing or invalid entry fields",
        };
      }
      const actual = createHash("sha256").update(canonical, "utf8").digest("hex");
      if (actual !== hash) {
        return {
          ok: false,
          entries,
          hashes,
          head: previous,
          chainId: auditChainId(hashes[0] ?? ZERO_HASH),
          file,
          line: lineNo,
          message: `tampered entry: hash ${hash.slice(0, 12)}... does not match content hash ${actual.slice(0, 12)}...`,
        };
      }
      previous = hash;
      hashes.push(hash);
      entries++;
    }
  }
  return {
    ok: true,
    entries,
    hashes,
    head: previous,
    chainId: auditChainId(hashes[0] ?? ZERO_HASH),
    message: `verified ${entries} audit ${entries === 1 ? "entry" : "entries"}; hash chain intact`,
  };
}

export function verifyAuditLog(dataDir: string): AuditVerifyResult {
  const chain = inspectAuditLog(dataDir);
  if (!chain.ok) {
    return { ok: false, entries: chain.entries, file: chain.file, line: chain.line, message: chain.message };
  }
  return { ok: true, entries: chain.entries, message: chain.message };
}
