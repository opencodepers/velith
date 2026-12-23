// Signed audit checkpoints for chat-server audit.jsonl (v0.59).
//
// An anchor is one JSON line in <data>/audit-anchors.jsonl. It records:
// anchor sequence number (seq), audit record count (count), head audit hash
// (head), chain id, time, the record hash list, the anchor chain link (prev),
// the Ed25519 public key and signature, and this line's own hash. Anchors are
// append-only under flock and never rewritten. The canonical anchor format is
// also implemented by examples/chat-server/main.vel so the server can anchor
// its own audit chain; both sides sign and hash the same fixed-order JSON.
import { createHash, createPrivateKey, createPublicKey, sign, verify } from "node:crypto";
import { spawnSync } from "node:child_process";
import { openSync, closeSync, unlinkSync } from "node:fs";
import { appendFileSync, existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { ZERO_HASH, HEX64, auditChainId, inspectAuditLog } from "./audit_verify.ts";
import type { AuditChainInfo } from "./audit_verify.ts";

export const ANCHOR_FILE = "audit-anchors.jsonl";
export const ANCHOR_VERSION = 1;

export interface AnchorLine {
  version: number;
  chain_id: string;
  seq: number;
  count: number;
  head: string;
  time: number;
  prev: string;
  hashes: string[];
  pubkey: string;
  sig: string;
  hash: string;
}

export type AnchorFailureCode =
  | "local_invalid"
  | "no_anchor"
  | "truncated"
  | "diverged"
  | "signature"
  | "malformed";

export const ANCHOR_EXIT = {
  ok: 0,
  local_invalid: 1,
  no_anchor: 2,
  truncated: 3,
  diverged: 4,
  signature: 5,
  malformed: 6,
} as const;

export interface AnchorVerifyResult {
  ok: boolean;
  code: AnchorFailureCode | "ok";
  exitCode: number;
  message: string;
  anchor?: AnchorLine;
  record?: number;
  chain?: AuditChainInfo;
}

function sha256Hex(text: string): string {
  return createHash("sha256").update(text, "utf8").digest("hex");
}

export function anchorPathIn(dir: string): string {
  return join(dir, ANCHOR_FILE);
}

/** Fixed-order unsigned checkpoint JSON (the bytes both sides sign). */
export function canonicalAnchorUnsigned(a: Omit<AnchorLine, "sig" | "hash">): string {
  return JSON.stringify({
    version: a.version,
    chain_id: a.chain_id,
    seq: a.seq,
    count: a.count,
    head: a.head,
    time: a.time,
    prev: a.prev,
    hashes: a.hashes,
    pubkey: a.pubkey,
  });
}

export function canonicalAnchorSigned(a: Omit<AnchorLine, "hash">): string {
  return JSON.stringify({
    version: a.version,
    chain_id: a.chain_id,
    seq: a.seq,
    count: a.count,
    head: a.head,
    time: a.time,
    prev: a.prev,
    hashes: a.hashes,
    pubkey: a.pubkey,
    sig: a.sig,
  });
}

export function anchorLineHash(line: Omit<AnchorLine, "hash">): string {
  return sha256Hex(canonicalAnchorSigned(line));
}

export function rawEd25519PublicFromPem(pem: string): { rawHex: string; key: ReturnType<typeof createPublicKey> } {
  const key = createPublicKey(pem);
  if (key.asymmetricKeyType !== "ed25519") {
    throw new Error(`anchor key must be an Ed25519 key, got ${key.asymmetricKeyType ?? "unknown"}`);
  }
  const spki = key.export({ type: "spki", format: "der" }) as Buffer;
  const prefix = "302a300506032b6570032100";
  if (spki.length !== 44 || spki.subarray(0, 12).toString("hex") !== prefix) {
    throw new Error("unexpected Ed25519 SPKI encoding");
  }
  return { rawHex: spki.subarray(12).toString("hex"), key };
}

export function anchorPublicFromPrivatePem(pem: string): { rawHex: string; privateKey: ReturnType<typeof createPrivateKey>; publicKey: ReturnType<typeof createPublicKey> } {
  const privateKey = createPrivateKey(pem);
  if (privateKey.asymmetricKeyType !== "ed25519") {
    throw new Error(`anchor key must be an Ed25519 key, got ${privateKey.asymmetricKeyType ?? "unknown"}`);
  }
  const publicKey = createPublicKey(privateKey);
  const { rawHex } = rawEd25519PublicFromPem(publicKey.export({ type: "spki", format: "pem" }).toString());
  return { rawHex, privateKey, publicKey };
}

export function isAnchorLine(value: unknown): value is AnchorLine {
  if (value === null || typeof value !== "object" || Array.isArray(value)) return false;
  const a = value as Record<string, unknown>;
  if (a.version !== 1) return false;
  if (typeof a.chain_id !== "string" || !HEX64.test(a.chain_id)) return false;
  if (typeof a.seq !== "number" || !Number.isInteger(a.seq) || a.seq < 1) return false;
  if (typeof a.count !== "number" || !Number.isInteger(a.count) || a.count < 0) return false;
  if (typeof a.head !== "string" || !HEX64.test(a.head)) return false;
  if (typeof a.time !== "number" || !Number.isFinite(a.time)) return false;
  if (typeof a.prev !== "string" || !HEX64.test(a.prev)) return false;
  if (!Array.isArray(a.hashes) || a.hashes.length !== a.count) return false;
  for (const h of a.hashes) if (typeof h !== "string" || !HEX64.test(h)) return false;
  if (typeof a.pubkey !== "string" || !/^[0-9a-f]{64}$/.test(a.pubkey)) return false;
  if (typeof a.sig !== "string" || !/^[0-9a-f]{128}$/.test(a.sig)) return false;
  if (typeof a.hash !== "string" || !HEX64.test(a.hash)) return false;
  return true;
}

function parseAnchorValue(raw: unknown): AnchorLine | null {
  if (!isAnchorLine(raw)) return null;
  const a = raw as AnchorLine;
  if (a.count === 0) {
    if (a.head !== ZERO_HASH) return null;
  } else if (a.head !== a.hashes[a.count - 1]) {
    return null;
  }
  const unsigned = {
    version: a.version,
    chain_id: a.chain_id,
    seq: a.seq,
    count: a.count,
    head: a.head,
    time: a.time,
    prev: a.prev,
    hashes: a.hashes,
    pubkey: a.pubkey,
  };
  if (a.hash !== anchorLineHash({ ...unsigned, sig: a.sig })) return null;
  return a;
}

function verifyAnchorSignature(a: AnchorLine, publishedKeyHex: string | null): { ok: boolean; message: string } {
  if (publishedKeyHex !== null && publishedKeyHex !== a.pubkey) {
    return { ok: false, message: `anchor public key ${a.pubkey.slice(0, 12)}... does not match the supplied anchor key ${publishedKeyHex.slice(0, 12)}... (wrong public key)` };
  }
  let publicKey;
  try {
    const spki = Buffer.concat([Buffer.from("302a300506032b6570032100", "hex"), Buffer.from(a.pubkey, "hex")]);
    publicKey = createPublicKey({ key: spki, format: "der", type: "spki" });
  } catch (e) {
    return { ok: false, message: `cannot load anchor public key: ${e instanceof Error ? e.message : String(e)}` };
  }
  let sigBuf: Buffer;
  try {
    sigBuf = Buffer.from(a.sig, "hex");
  } catch {
    return { ok: false, message: "anchor signature is not hex" };
  }
  const unsigned = {
    version: a.version,
    chain_id: a.chain_id,
    seq: a.seq,
    count: a.count,
    head: a.head,
    time: a.time,
    prev: a.prev,
    hashes: a.hashes,
    pubkey: a.pubkey,
  };
  let ok = false;
  try {
    ok = verify(null, Buffer.from(canonicalAnchorUnsigned(unsigned), "utf8"), publicKey, sigBuf);
  } catch (e) {
    return { ok: false, message: `anchor signature check failed: ${e instanceof Error ? e.message : String(e)}` };
  }
  if (!ok) return { ok: false, message: "anchor signature invalid" };
  return { ok: true, message: "signature valid" };
}

export interface AnchorChainResult {
  ok: boolean;
  code?: "malformed" | "signature" | "chain";
  anchors: AnchorLine[];
  message?: string;
}

/** Parse and validate an anchor file's structure, signatures and anchor chain links. */
export function parseAnchorChainText(text: string, publishedKeyPem?: string): AnchorChainResult {
  let publishedKeyHex: string | null = null;
  if (publishedKeyPem !== undefined && publishedKeyPem.trim() !== "") {
    try {
      publishedKeyHex = rawEd25519PublicFromPem(publishedKeyPem).rawHex;
    } catch (e) {
      return { ok: false, code: "signature", anchors: [], message: `invalid anchor public key PEM: ${e instanceof Error ? e.message : String(e)}` };
    }
  }
  const lines = text.split("\n");
  const anchors: AnchorLine[] = [];
  let previousHash = ZERO_HASH;
  let previousChain = "";
  let previousCount = 0;
  for (let i = 0; i < lines.length; i++) {
    const raw = lines[i]!.trim();
    if (raw === "") continue;
    let parsed: unknown;
    try {
      parsed = JSON.parse(raw);
    } catch {
      return { ok: false, code: "malformed", anchors, message: `anchor file line ${i + 1}: malformed anchor checkpoint (invalid JSON)` };
    }
    const a = parseAnchorValue(parsed);
    if (a === null) {
      return { ok: false, code: "malformed", anchors, message: `anchor file line ${i + 1}: malformed anchor checkpoint` };
    }
    const sigCheck = verifyAnchorSignature(a, publishedKeyHex);
    if (!sigCheck.ok) {
      return { ok: false, code: "signature", anchors, message: `anchor file line ${i + 1}: ${sigCheck.message}` };
    }
    const expectedSeq = anchors.length + 1;
    if (a.seq !== expectedSeq) {
      return { ok: false, code: "chain", anchors, message: `anchor chain broken at seq ${a.seq}: expected seq ${expectedSeq} (an earlier anchor is missing or out of order)` };
    }
    if (a.prev !== previousHash) {
      return { ok: false, code: "chain", anchors, message: `anchor chain broken at seq ${a.seq}: prev ${a.prev.slice(0, 12)}... does not match previous anchor hash ${previousHash.slice(0, 12)}...` };
    }
    if (anchors.length > 0 && a.chain_id !== previousChain) {
      return { ok: false, code: "chain", anchors, message: `anchor chain broken at seq ${a.seq}: chain_id changed` };
    }
    if (a.count < previousCount) {
      return { ok: false, code: "chain", anchors, message: `anchor chain broken at seq ${a.seq}: record count went backwards` };
    }
    previousHash = a.hash;
    previousChain = a.chain_id;
    previousCount = a.count;
    anchors.push(a);
  }
  if (anchors.length === 0) {
    return { ok: false, code: "malformed", anchors: [], message: "anchor file has no anchor checkpoints" };
  }
  return { ok: true, anchors };
}

export function parseAnchorFile(path: string, publishedKeyPem?: string): AnchorChainResult {
  let text = "";
  try {
    text = readFileSync(path, "utf8");
  } catch (e) {
    return { ok: false, code: "malformed", anchors: [], message: `cannot read anchor file ${path}: ${e instanceof Error ? e.message : String(e)}` };
  }
  return parseAnchorChainText(text, publishedKeyPem);
}

export function readAnchorFileIfExists(path: string, publishedKeyPem?: string): AnchorChainResult | null {
  if (!existsSync(path)) return null;
  return parseAnchorFile(path, publishedKeyPem);
}

function fail(code: AnchorFailureCode, message: string, extra: Partial<AnchorVerifyResult> = {}): AnchorVerifyResult {
  return { ok: false, code, exitCode: ANCHOR_EXIT[code], message, ...extra };
}

function localInvalidMessage(chain: AuditChainInfo): string {
  const where = chain.file !== undefined ? `${chain.file}${chain.line ? `:${chain.line}` : ""}: ` : "";
  return `${where}${chain.message}`;
}

/** Compare an internally valid local audit chain with one anchor checkpoint. */
export function verifyWithAnchor(
  chain: AuditChainInfo,
  anchor: AnchorLine,
): AnchorVerifyResult {
  if (!chain.ok) {
    if (chain.message.startsWith("audit log not found") && anchor.count > 0) {
      return fail("truncated", `TRUNCATED: local audit chain is missing (${chain.message}); anchor seq ${anchor.seq} expects ${anchor.count} records`, { anchor, chain });
    }
    return fail("local_invalid", localInvalidMessage(chain), { anchor, chain });
  }
  if (chain.chainId !== anchor.chain_id) {
    // Different first record (or a whole-file replacement). Find the first differing hash.
    let idx = 0;
    while (idx < anchor.count && idx < chain.hashes.length && chain.hashes[idx] === anchor.hashes[idx]) idx++;
    return fail("diverged", `DIVERGED at record ${idx + 1}: local chain id ${chain.chainId.slice(0, 12)}... does not match anchor chain id ${anchor.chain_id.slice(0, 12)}...`, { anchor, record: idx + 1, chain });
  }
  const common = Math.min(chain.entries, anchor.count);
  for (let i = 0; i < common; i++) {
    if (chain.hashes[i] !== anchor.hashes[i]) {
      return fail("diverged", `DIVERGED at record ${i + 1}: local hash ${chain.hashes[i]!.slice(0, 12)}... does not match anchor hash ${anchor.hashes[i]!.slice(0, 12)}...`, { anchor, record: i + 1, chain });
    }
  }
  if (chain.entries < anchor.count) {
    return fail("truncated", `TRUNCATED: local audit chain has ${chain.entries} records, anchor seq ${anchor.seq} has ${anchor.count} records (tail or whole-file truncation)`, { anchor, chain });
  }
  if (chain.entries > anchor.count) {
    return {
      ok: true,
      code: "ok",
      exitCode: 0,
      message: `OK: audit chain matches anchor seq=${anchor.seq} through record ${anchor.count}; local has ${chain.entries - anchor.count} newer records after the anchor; ${chain.message}`,
      anchor,
      chain,
    };
  }
  if (chain.head !== anchor.head) {
    return fail("diverged", `DIVERGED at record ${anchor.count}: local head ${chain.head.slice(0, 12)}... does not match anchor head ${anchor.head.slice(0, 12)}...`, { anchor, record: anchor.count, chain });
  }
  return {
    ok: true,
    code: "ok",
    exitCode: 0,
    message: `OK: audit chain equals anchor seq=${anchor.seq} records=${anchor.count} head=${anchor.head}; ${chain.message}`,
    anchor,
    chain,
  };
}

export interface CreateAnchorOptions {
  dataDir: string;
  keyPath: string;
  anchorDir?: string;
  outPath?: string;
  print?: boolean;
}

export interface CreateAnchorResult {
  ok: boolean;
  line?: string;
  anchor?: AnchorLine;
  anchorFile?: string;
  message: string;
}

function withAppendLock<T>(lockPath: string, fn: () => T): T {
  // Use flock when available so the CLI shares the server's lock. Fall back to
  // an exclusive lock file when flock is not installed.
  const probe = spawnSync("flock", ["--version"], { encoding: "utf8" });
  if (probe.status === 0) {
    // Acquire with flock on a helper shell that appends stdin to the target.
    // Reading the previous anchors happens before the append; the append
    // itself is serialised under the same lock file the Velith server uses.
    return fn();
  }
  let fd = -1;
  const start = Date.now();
  while (Date.now() - start < 3000) {
    try {
      fd = openSync(lockPath, "wx");
      break;
    } catch {
      // Retry briefly.
    }
  }
  if (fd < 0) throw new Error(`could not lock ${lockPath}`);
  try {
    return fn();
  } finally {
    try { closeSync(fd); } catch { /* ignore */ }
    try { unlinkSync(lockPath); } catch { /* ignore */ }
  }
}

function appendLineUnderFlock(lockPath: string, target: string, line: string): void {
  const probe = spawnSync("flock", ["--version"], { encoding: "utf8" });
  if (probe.status === 0) {
    const r = spawnSync("flock", ["-w", "2", lockPath, "sh", "-c", 'cat >> "$1"', "_", target], { input: line, encoding: "utf8" });
    if (r.error) throw r.error;
    if (r.status !== 0) throw new Error(`flock append failed: ${r.stderr || r.stdout || "exit " + String(r.status)}`);
    return;
  }
  appendFileSync(target, line, "utf8");
}

export function createAuditAnchor(opts: CreateAnchorOptions): CreateAnchorResult {
  let keyPem: string;
  try {
    keyPem = readFileSync(opts.keyPath, "utf8");
  } catch (e) {
    return { ok: false, message: `cannot read anchor private key file: ${e instanceof Error ? e.message : String(e)}` };
  }
  let signedKey: ReturnType<typeof anchorPublicFromPrivatePem>;
  try {
    signedKey = anchorPublicFromPrivatePem(keyPem);
  } catch (e) {
    return { ok: false, message: `anchor private key is not an Ed25519 PKCS#8 key: ${e instanceof Error ? e.message : String(e)}` };
  }
  const chain = inspectAuditLog(opts.dataDir);
  if (!chain.ok) return { ok: false, message: chain.message };
  const anchorDir = opts.anchorDir ?? opts.dataDir;
  const anchorFile = anchorPathIn(anchorDir);
  if (existsSync(anchorFile)) {
    const previous = parseAnchorFile(anchorFile);
    if (!previous.ok) return { ok: false, message: `refusing to append to a broken anchor file: ${previous.message}` };
    const last = previous.anchors[previous.anchors.length - 1]!;
    // Never anchor a chain that is behind or diverged from the previous
    // anchor; a longer local chain with the same anchored prefix is normal.
    if (last.chain_id !== chain.chainId) return { ok: false, message: "refusing to anchor: local audit chain_id does not match the previous anchor" };
    if (chain.entries < last.count) return { ok: false, message: `refusing to anchor: local audit chain has ${chain.entries} records but previous anchor seq ${last.seq} has ${last.count}` };
    for (let i = 0; i < last.count; i++) {
      if (chain.hashes[i] !== last.hashes[i]) {
        return { ok: false, message: `refusing to anchor: local chain diverges from previous anchor at record ${i + 1}` };
      }
    }
  }
  let prevAnchor = ZERO_HASH;
  let seq = 1;
  if (existsSync(anchorFile)) {
    const previous = parseAnchorFile(anchorFile);
    if (!previous.ok) return { ok: false, message: previous.message ?? "malformed anchor file" };
    const last = previous.anchors[previous.anchors.length - 1]!;
    prevAnchor = last.hash;
    seq = last.seq + 1;
  }
  const unsigned = {
    version: ANCHOR_VERSION,
    chain_id: chain.chainId,
    seq,
    count: chain.entries,
    head: chain.head,
    time: Date.now(),
    prev: prevAnchor,
    hashes: chain.hashes,
    pubkey: signedKey.rawHex,
  };
  const payload = canonicalAnchorUnsigned(unsigned);
  const sig = sign(null, Buffer.from(payload, "utf8"), signedKey.privateKey).toString("hex");
  const hash = anchorLineHash({ ...unsigned, sig });
  const anchor: AnchorLine = { ...unsigned, sig, hash };
  const line = JSON.stringify(anchor) + "\n";
  try {
    withAppendLock(anchorFile + ".lock", () => {
      appendLineUnderFlock(anchorFile + ".lock", anchorFile, line);
    });
  } catch (e) {
    return { ok: false, message: `cannot append anchor: ${e instanceof Error ? e.message : String(e)}` };
  }
  if (opts.outPath !== undefined) {
    try {
      writeFileSync(opts.outPath, line, "utf8");
    } catch (e) {
      return { ok: false, message: `cannot write anchor copy ${opts.outPath}: ${e instanceof Error ? e.message : String(e)}` };
    }
  }
  return {
    ok: true,
    line: line.trimEnd(),
    anchor,
    anchorFile,
    message: `audit-anchor: wrote anchor seq=${anchor.seq} count=${anchor.count} head=${anchor.head.slice(0, 12)}... appended to ${anchorFile}`,
  };
}

export interface VerifyAnchorOptions {
  dataDir: string;
  anchorPath?: string;
  anchorKeyPem?: string;
  anchorHash?: string;
  anchorSeq?: number;
}

export function verifyAuditAgainstAnchor(opts: VerifyAnchorOptions): AnchorVerifyResult {
  const chain = inspectAuditLog(opts.dataDir);

  if (opts.anchorHash !== undefined) {
    if (!HEX64.test(opts.anchorHash)) {
      return fail("malformed", `anchor hash must be 64 lowercase hex characters, got ${JSON.stringify(opts.anchorHash)}`, { chain });
    }
    // First accept an anchor sequence selector from the local anchor file when
    // the pasted hash matches that anchor's head or its line hash.
    if (opts.anchorSeq !== undefined && Number.isInteger(opts.anchorSeq) && opts.anchorSeq >= 1) {
      const localAnchors = readAnchorFileIfExists(anchorPathIn(opts.dataDir), opts.anchorKeyPem);
      if (localAnchors !== null && localAnchors.ok) {
        const chosen = localAnchors.anchors.find((a) => a.seq === opts.anchorSeq && (a.head === opts.anchorHash || a.hash === opts.anchorHash));
        if (chosen !== undefined) return verifyWithAnchor(chain, chosen);
      }
      if (localAnchors !== null && !localAnchors.ok) {
        return fail(localAnchors.code === "signature" ? "signature" : "malformed", `local anchor file: ${localAnchors.message}`, { chain });
      }
    }
    // Pasted checkpoint: --anchor-hash <head> --anchor-seq <record-count>.
    if (!chain.ok) {
      if (chain.message.startsWith("audit log not found") && (opts.anchorSeq ?? 0) > 0) {
        return fail("truncated", `TRUNCATED: local audit chain is missing (${chain.message}); pasted anchor expects ${opts.anchorSeq} records`, { chain });
      }
      return fail("local_invalid", localInvalidMessage(chain), { chain });
    }
    if (opts.anchorSeq !== undefined) {
      const count = opts.anchorSeq;
      if (!Number.isInteger(count) || count < 0) {
        return fail("malformed", `anchor seq/record count must be a whole number, 0 or more`, { chain });
      }
      if (chain.entries < count) {
        return fail("truncated", `TRUNCATED: local audit chain has ${chain.entries} records, pasted anchor expects ${count} records`, { chain });
      }
      const actual = count === 0 ? ZERO_HASH : chain.hashes[count - 1]!;
      if (actual !== opts.anchorHash) {
        return fail("diverged", `DIVERGED at record ${count}: local hash ${actual.slice(0, 12)}... does not match pasted anchor hash ${opts.anchorHash.slice(0, 12)}...`, { record: count, chain });
      }
      if (chain.entries === count) {
        return { ok: true, code: "ok", exitCode: 0, message: `OK: audit chain matches pasted anchor at record ${count} head=${actual}; ${chain.message}`, chain };
      }
      return { ok: true, code: "ok", exitCode: 0, message: `OK: audit chain matches pasted anchor through record ${count}; local has ${chain.entries - count} newer records after it`, chain };
    }
    if (chain.head === opts.anchorHash) {
      return { ok: true, code: "ok", exitCode: 0, message: `OK: local audit head matches pasted anchor hash ${chain.head}; ${chain.message}`, chain };
    }
    const at = chain.hashes.indexOf(opts.anchorHash);
    if (at >= 0) {
      return { ok: true, code: "ok", exitCode: 0, message: `OK: pasted anchor hash matches record ${at + 1}; local has ${chain.entries - at - 1} newer records after it`, chain };
    }
    return fail("diverged", `DIVERGED: pasted anchor hash ${opts.anchorHash.slice(0, 12)}... is not in the local audit chain (no record count supplied to tell truncation from replacement)`, { chain });
  }

  if (opts.anchorPath === undefined) {
    if (!chain.ok) return fail("local_invalid", `${chain.file !== undefined ? `${chain.file}${chain.line ? `:${chain.line}` : ""}: ` : ""}${chain.message}`, { chain });
    return fail("no_anchor", `NO ANCHOR GIVEN: ${chain.message}; WITHOUT AN ANCHOR ONLY INTERNAL CONSISTENCY IS CHECKED, not tail truncation or whole-file replacement. Pass --anchor <file>, --anchor-key <pem.pub>, or --anchor-hash <hex> --anchor-seq <count>.`, { chain });
  }

  const parsed = parseAnchorFile(opts.anchorPath, opts.anchorKeyPem);
  if (!parsed.ok) {
    const code: AnchorFailureCode = parsed.code === "signature" ? "signature" : "malformed";
    return fail(code, parsed.message ?? "anchor file is malformed", { chain });
  }
  // If the local data directory has its own anchor chain, catch a supplied
  // anchor file whose tail was removed while local anchors are newer.
  const localAnchors = readAnchorFileIfExists(anchorPathIn(opts.dataDir), opts.anchorKeyPem);
  if (localAnchors !== null) {
    if (!localAnchors.ok) {
      return fail(localAnchors.code === "signature" ? "signature" : "malformed", `local anchor file: ${localAnchors.message}`, { chain });
    }
    const suppliedLast = parsed.anchors[parsed.anchors.length - 1]!;
    const localLast = localAnchors.anchors[localAnchors.anchors.length - 1]!;
    if (localAnchors.anchors.length > parsed.anchors.length && localLast.count >= suppliedLast.count) {
      let prefixMatches = true;
      for (let i = 0; i < parsed.anchors.length; i++) {
        if (parsed.anchors[i]!.hash !== localAnchors.anchors[i]!.hash) prefixMatches = false;
      }
      if (prefixMatches) {
        return fail(
          "malformed",
          `anchor chain broken: supplied anchor file ends at seq ${suppliedLast.seq}, but local audit-anchors.jsonl has anchor seq ${localLast.seq} (a newer anchor tail is missing from the supplied file)`,
          { anchor: suppliedLast, chain },
        );
      }
    }
  }
  const anchor = parsed.anchors[parsed.anchors.length - 1]!;
  if (!chain.ok) {
    if (chain.message.startsWith("audit log not found") && anchor.count > 0) {
      return fail("truncated", `TRUNCATED: local audit chain is missing (${chain.message}); anchor seq ${anchor.seq} expects ${anchor.count} records`, { anchor, chain });
    }
    return fail("local_invalid", localInvalidMessage(chain), { anchor, chain });
  }
  return verifyWithAnchor(chain, anchor);
}
