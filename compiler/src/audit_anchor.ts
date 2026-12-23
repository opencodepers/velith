// Signed audit checkpoints for chat-server audit.jsonl (v0.59 v1, v0.60 v2).
//
// An anchor is one JSON line in <data>/audit-anchors.jsonl. v1 stores every
// audit record hash in `hashes`. v2 is the compact Merkle-chunk format:
// records are split into chunks of `chunk_size` (16/32/64/128/256, default 64);
// each chunk root is the Merkle root of its record hashes (leaf = record hash,
// parent = SHA-256(left bytes || right bytes), an odd last node is promoted
// unchanged); `root` is the Merkle root of the chunk roots; `hashes` is absent.
// Both versions share version, chain_id, seq, count, head, time, prev, pubkey,
// sig and hash. Anchors are append-only under flock and never rewritten. v1 and
// v2 anchors may mix in one ledger because prev chains to the previous line's
// hash regardless of version. The same format is implemented by
// examples/chat-server/main.vel so the server can anchor its own audit chain.
import { createHash, createPrivateKey, createPublicKey, sign, verify } from "node:crypto";
import { spawnSync } from "node:child_process";
import { openSync, closeSync, unlinkSync } from "node:fs";
import { appendFileSync, existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { ZERO_HASH, HEX64, auditChainId, inspectAuditLog } from "./audit_verify.ts";
import type { AuditChainInfo } from "./audit_verify.ts";

export const ANCHOR_FILE = "audit-anchors.jsonl";
export const ANCHOR_VERSION = 2;
export const ANCHOR_V1 = 1;
export const ANCHOR_V2 = 2;
export const DEFAULT_CHUNK_SIZE = 64;
export const CHUNK_SIZES = [16, 32, 64, 128, 256] as const;

export interface AnchorBase {
  chain_id: string;
  seq: number;
  count: number;
  head: string;
  time: number;
  prev: string;
  pubkey: string;
  sig: string;
  hash: string;
}

export interface AnchorLineV1 extends AnchorBase {
  version: 1;
  hashes: string[];
}

export interface AnchorLineV2 extends AnchorBase {
  version: 2;
  chunk_size: number;
  chunks: string[];
  root: string;
}

export type AnchorLine = AnchorLineV1 | AnchorLineV2;
export type AnchorUnsigned = Omit<AnchorLineV1, "sig" | "hash"> | Omit<AnchorLineV2, "sig" | "hash">;
export type AnchorSigned = Omit<AnchorLineV1, "hash"> | Omit<AnchorLineV2, "hash">;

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

function sha256PairHex(leftHex: string, rightHex: string): string {
  return createHash("sha256")
    .update(Buffer.concat([Buffer.from(leftHex, "hex"), Buffer.from(rightHex, "hex")]))
    .digest("hex");
}

export function isValidChunkSize(value: number): boolean {
  return Number.isInteger(value) && (CHUNK_SIZES as readonly number[]).includes(value);
}

/** Merkle root over hashes: leaf values stay as-is; odd last node is promoted. */
export function merkleRoot(leaves: string[]): string {
  if (leaves.length === 0) return ZERO_HASH;
  let level = leaves.slice();
  while (level.length > 1) {
    const next: string[] = [];
    for (let i = 0; i < level.length; i += 2) {
      if (i + 1 < level.length) next.push(sha256PairHex(level[i]!, level[i + 1]!));
      else next.push(level[i]!);
    }
    level = next;
  }
  return level[0]!;
}

export function chunkCountFor(count: number, chunkSize: number): number {
  return count === 0 ? 0 : Math.ceil(count / chunkSize);
}

/** Per-chunk Merkle roots over record hashes up to `upToCount` (whole chunks). */
export function computeChunkRoots(hashes: string[], chunkSize: number, upToCount = hashes.length): string[] {
  const out: string[] = [];
  const limit = Math.min(upToCount, hashes.length);
  for (let start = 0; start < limit; start += chunkSize) {
    out.push(merkleRoot(hashes.slice(start, Math.min(start + chunkSize, limit))));
  }
  return out;
}

export interface MerkleProofPath {
  root: string;
  siblings: string[];
}

export function buildMerkleProof(leaves: string[], index: number): MerkleProofPath {
  if (index < 0 || index >= leaves.length) throw new Error("proof index out of range");
  let level = leaves.slice();
  let idx = index;
  const siblings: string[] = [];
  while (level.length > 1) {
    if (idx % 2 === 0) {
      if (idx + 1 < level.length) siblings.push(level[idx + 1]!);
      // Odd last node is promoted: it has no sibling at this level.
    } else {
      siblings.push(level[idx - 1]!);
    }
    const next: string[] = [];
    for (let i = 0; i < level.length; i += 2) {
      if (i + 1 < level.length) next.push(sha256PairHex(level[i]!, level[i + 1]!));
      else next.push(level[i]!);
    }
    level = next;
    idx = Math.floor(idx / 2);
  }
  return { root: level[0]!, siblings };
}

export function rootFromProof(leaf: string, siblings: string[], index: number, leavesCount: number): string | null {
  if (!HEX64.test(leaf) || index < 0 || index >= leavesCount) return null;
  let hash = leaf;
  let idx = index;
  let size = leavesCount;
  let si = 0;
  while (size > 1) {
    if (idx % 2 === 0) {
      if (idx + 1 < size) {
        if (si >= siblings.length || !HEX64.test(siblings[si]!)) return null;
        hash = sha256PairHex(hash, siblings[si++]!);
      }
      // else odd last node promoted, no sibling consumed
    } else {
      if (si >= siblings.length || !HEX64.test(siblings[si]!)) return null;
      hash = sha256PairHex(siblings[si++]!, hash);
    }
    size = Math.ceil(size / 2);
    idx = Math.floor(idx / 2);
  }
  if (si !== siblings.length) return null;
  return hash;
}

export function anchorPathIn(dir: string): string {
  return join(dir, ANCHOR_FILE);
}

/** Fixed-order unsigned checkpoint JSON (the bytes both sides sign). */
export function canonicalAnchorUnsigned(a: AnchorUnsigned): string {
  if (a.version === 1) {
    return JSON.stringify({
      version: 1,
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
  return JSON.stringify({
    version: 2,
    chain_id: a.chain_id,
    seq: a.seq,
    count: a.count,
    head: a.head,
    time: a.time,
    prev: a.prev,
    chunk_size: a.chunk_size,
    chunks: a.chunks,
    root: a.root,
    pubkey: a.pubkey,
  });
}

export function canonicalAnchorSigned(a: AnchorSigned): string {
  if (a.version === 1) {
    return JSON.stringify({
      version: 1,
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
  return JSON.stringify({
    version: 2,
    chain_id: a.chain_id,
    seq: a.seq,
    count: a.count,
    head: a.head,
    time: a.time,
    prev: a.prev,
    chunk_size: a.chunk_size,
    chunks: a.chunks,
    root: a.root,
    pubkey: a.pubkey,
    sig: a.sig,
  });
}

export function anchorLineHash(line: AnchorSigned): string {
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

function commonAnchorFieldsValid(a: Record<string, unknown>): boolean {
  if (typeof a.chain_id !== "string" || !HEX64.test(a.chain_id)) return false;
  if (typeof a.seq !== "number" || !Number.isInteger(a.seq) || a.seq < 1) return false;
  if (typeof a.count !== "number" || !Number.isInteger(a.count) || a.count < 0) return false;
  if (typeof a.head !== "string" || !HEX64.test(a.head)) return false;
  if (typeof a.time !== "number" || !Number.isFinite(a.time)) return false;
  if (typeof a.prev !== "string" || !HEX64.test(a.prev)) return false;
  if (typeof a.pubkey !== "string" || !/^[0-9a-f]{64}$/.test(a.pubkey)) return false;
  if (typeof a.sig !== "string" || !/^[0-9a-f]{128}$/.test(a.sig)) return false;
  if (typeof a.hash !== "string" || !HEX64.test(a.hash)) return false;
  return true;
}

function validateAnchorValue(value: unknown): { anchor?: AnchorLine; error?: string } {
  if (value === null || typeof value !== "object" || Array.isArray(value)) return { error: "not a JSON object" };
  const a = value as Record<string, unknown>;
  if (a.version === 1) {
    if (!commonAnchorFieldsValid(a)) return { error: "missing or invalid fields" };
    if (!Array.isArray(a.hashes) || a.hashes.length !== a.count) return { error: "wrong hashes length" };
    for (const h of a.hashes) if (typeof h !== "string" || !HEX64.test(h)) return { error: "invalid hashes item" };
    const v1 = a as unknown as AnchorLineV1;
    if (v1.count === 0) {
      if (v1.head !== ZERO_HASH) return { error: "empty anchor head is not zero" };
    } else if (v1.head !== v1.hashes[v1.count - 1]) {
      return { error: "head does not match last hashes item" };
    }
    if (v1.hash !== anchorLineHash({ ...v1, sig: v1.sig })) return { error: "line hash mismatch" };
    return { anchor: v1 };
  }
  if (a.version === 2) {
    if (!commonAnchorFieldsValid(a)) return { error: "missing or invalid fields" };
    if (Object.prototype.hasOwnProperty.call(a, "hashes")) return { error: "v2 anchor must not contain hashes" };
    if (typeof a.chunk_size !== "number" || !isValidChunkSize(a.chunk_size)) {
      return { error: `chunk_size must be one of ${CHUNK_SIZES.join("/")}` };
    }
    if (!Array.isArray(a.chunks)) return { error: "missing chunks array" };
    const expected = chunkCountFor(a.count as number, a.chunk_size);
    if (a.chunks.length !== expected) return { error: `wrong chunk count: expected ${expected}, got ${a.chunks.length}` };
    for (const c of a.chunks) if (typeof c !== "string" || !HEX64.test(c)) return { error: "invalid chunk hash" };
    if (typeof a.root !== "string" || !HEX64.test(a.root)) return { error: "missing or invalid root" };
    if (a.root !== merkleRoot(a.chunks as string[])) return { error: "root does not match chunks" };
    if (a.count === 0 && a.head !== ZERO_HASH) return { error: "empty anchor head is not zero" };
    const v2 = a as unknown as AnchorLineV2;
    if (v2.hash !== anchorLineHash({ ...v2, sig: v2.sig })) return { error: "line hash mismatch" };
    return { anchor: v2 };
  }
  return { error: "unsupported version" };
}

export function isAnchorLine(value: unknown): value is AnchorLine {
  return validateAnchorValue(value).anchor !== undefined;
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
  let ok = false;
  try {
    ok = verify(null, Buffer.from(canonicalAnchorUnsigned(a), "utf8"), publicKey, sigBuf);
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
    const validated = validateAnchorValue(parsed);
    if (validated.anchor === undefined) {
      const why = validated.error && validated.error !== "missing or invalid fields" ? ` (${validated.error})` : "";
      return { ok: false, code: "malformed", anchors, message: `anchor file line ${i + 1}: malformed anchor checkpoint${why}` };
    }
    const a = validated.anchor;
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

function verifyV1WithAnchor(chain: AuditChainInfo, anchor: AnchorLineV1): AnchorVerifyResult {
  if (chain.chainId !== anchor.chain_id) {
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

function verifyV2WithAnchor(chain: AuditChainInfo, anchor: AnchorLineV2): AnchorVerifyResult {
  if (chain.chainId !== anchor.chain_id) {
    return fail("diverged", `DIVERGED at record 1: local chain id ${chain.chainId.slice(0, 12)}... does not match anchor chain id ${anchor.chain_id.slice(0, 12)}...`, { anchor, record: 1, chain });
  }
  const cs = anchor.chunk_size;
  // Compare complete chunks that the local chain can build. The first chunk
  // whose root differs is the failing chunk; its first record is reported.
  for (let c = 0; c < anchor.chunks.length; c++) {
    const start = c * cs;
    const expectedLen = Math.min(cs, anchor.count - start);
    if (chain.entries < start + expectedLen) break;
    const localRoot = merkleRoot(chain.hashes.slice(start, start + expectedLen));
    if (localRoot !== anchor.chunks[c]) {
      const first = start + 1;
      const last = start + expectedLen;
      const exact = first === last ? `record ${first}` : `chunk ${c + 1} (records ${first}-${last}); the first differing chunk starts at record ${first}`;
      return fail("diverged", `DIVERGED at record ${first}: local chunk root ${localRoot.slice(0, 12)}... does not match anchor chunk ${c + 1} root ${anchor.chunks[c]!.slice(0, 12)}... in ${exact}`, { anchor, record: first, chain });
    }
  }
  if (chain.entries < anchor.count) {
    return fail("truncated", `TRUNCATED: local audit chain has ${chain.entries} records, anchor seq ${anchor.seq} has ${anchor.count} records (tail or whole-file truncation)`, { anchor, chain });
  }
  const anchoredHead = anchor.count === 0 ? ZERO_HASH : chain.hashes[anchor.count - 1]!;
  if (anchoredHead !== anchor.head) {
    return fail("diverged", `DIVERGED at record ${anchor.count}: local head ${anchoredHead.slice(0, 12)}... does not match anchor head ${anchor.head.slice(0, 12)}...`, { anchor, record: anchor.count, chain });
  }
  if (chain.entries > anchor.count) {
    return {
      ok: true,
      code: "ok",
      exitCode: 0,
      message: `OK: audit chain matches anchor seq=${anchor.seq} through record ${anchor.count} (v2 chunk_size=${cs}); local has ${chain.entries - anchor.count} newer records after the anchor; ${chain.message}`,
      anchor,
      chain,
    };
  }
  return {
    ok: true,
    code: "ok",
    exitCode: 0,
    message: `OK: audit chain equals anchor seq=${anchor.seq} records=${anchor.count} head=${anchor.head} (v2 chunk_size=${cs}); ${chain.message}`,
    anchor,
    chain,
  };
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
  if (anchor.version === 1) return verifyV1WithAnchor(chain, anchor);
  return verifyV2WithAnchor(chain, anchor);
}

export interface CreateAnchorOptions {
  dataDir: string;
  keyPath: string;
  anchorDir?: string;
  outPath?: string;
  print?: boolean;
  format?: 1 | 2;
  chunkSize?: number;
}

export interface CreateAnchorResult {
  ok: boolean;
  line?: string;
  anchor?: AnchorLine;
  anchorFile?: string;
  message: string;
}

function withAppendLock<T>(lockPath: string, fn: () => T): T {
  const probe = spawnSync("flock", ["--version"], { encoding: "utf8" });
  if (probe.status === 0) {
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

function previousAnchorMatchesLocal(chain: AuditChainInfo, last: AnchorLine): string | null {
  if (last.chain_id !== chain.chainId) return "refusing to anchor: local audit chain_id does not match the previous anchor";
  if (chain.entries < last.count) {
    return `refusing to anchor: local audit chain has ${chain.entries} records but previous anchor seq ${last.seq} has ${last.count}`;
  }
  if (last.version === 1) {
    for (let i = 0; i < last.count; i++) {
      if (chain.hashes[i] !== last.hashes[i]) {
        return `refusing to anchor: local chain diverges from previous anchor at record ${i + 1}`;
      }
    }
    return null;
  }
  const cs = last.chunk_size;
  for (let c = 0; c < last.chunks.length; c++) {
    const start = c * cs;
    const len = Math.min(cs, last.count - start);
    const localRoot = merkleRoot(chain.hashes.slice(start, start + len));
    if (localRoot !== last.chunks[c]) {
      return `refusing to anchor: local chain diverges from previous anchor in chunk ${c + 1} (records ${start + 1}-${start + len})`;
    }
  }
  return null;
}

export function createAuditAnchor(opts: CreateAnchorOptions): CreateAnchorResult {
  const format = opts.format ?? 1;
  const chunkSize = opts.chunkSize ?? DEFAULT_CHUNK_SIZE;
  if (format !== 1 && format !== 2) return { ok: false, message: "anchor format must be 1 or 2" };
  if (format === 2 && !isValidChunkSize(chunkSize)) {
    return { ok: false, message: `chunk size must be one of ${CHUNK_SIZES.join("/")}, got ${String(chunkSize)}` };
  }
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
  let prevAnchor = ZERO_HASH;
  let seq = 1;
  if (existsSync(anchorFile)) {
    const previous = parseAnchorFile(anchorFile);
    if (!previous.ok) return { ok: false, message: `refusing to append to a broken anchor file: ${previous.message}` };
    const last = previous.anchors[previous.anchors.length - 1]!;
    const mismatch = previousAnchorMatchesLocal(chain, last);
    if (mismatch !== null) return { ok: false, message: mismatch };
    prevAnchor = last.hash;
    seq = last.seq + 1;
  }
  const base = {
    chain_id: chain.chainId,
    seq,
    count: chain.entries,
    head: chain.head,
    time: Date.now(),
    prev: prevAnchor,
    pubkey: signedKey.rawHex,
  };
  let unsigned: AnchorUnsigned;
  if (format === 1) {
    unsigned = { version: 1, ...base, hashes: chain.hashes };
  } else {
    const chunks = computeChunkRoots(chain.hashes, chunkSize);
    unsigned = { version: 2, ...base, chunk_size: chunkSize, chunks, root: merkleRoot(chunks) };
  }
  const payload = canonicalAnchorUnsigned(unsigned);
  const sig = sign(null, Buffer.from(payload, "utf8"), signedKey.privateKey).toString("hex");
  const hash = anchorLineHash({ ...unsigned, sig } as AnchorSigned);
  const anchor = { ...unsigned, sig, hash } as AnchorLine;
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

export interface AuditProof {
  version: 1;
  record: number;
  leaf: string;
  chunk_index: number;
  chunk_size: number;
  siblings: string[];
  chunk_root: string;
  root: string;
  anchor_seq: number;
}

export interface ProofResult {
  ok: boolean;
  code?: AnchorFailureCode | "ok";
  exitCode: number;
  message: string;
  proof?: AuditProof;
}

function proofFail(code: AnchorFailureCode, message: string): ProofResult {
  return { ok: false, code, exitCode: ANCHOR_EXIT[code], message };
}

export interface CreateProofOptions {
  dataDir: string;
  anchorPath: string;
  anchorKeyPem?: string;
  record: number;
}

/** Build an inclusion proof for one anchored record from the local audit log. */
export function createAuditProof(opts: CreateProofOptions): ProofResult {
  const parsed = parseAnchorFile(opts.anchorPath, opts.anchorKeyPem);
  if (!parsed.ok) {
    const code: AnchorFailureCode = parsed.code === "signature" ? "signature" : "malformed";
    return proofFail(code, parsed.message ?? "anchor file is malformed");
  }
  const anchor = parsed.anchors[parsed.anchors.length - 1]!;
  if (anchor.version !== 2) {
    return proofFail("malformed", `anchor seq ${anchor.seq} is version 1; audit-proof needs a version 2 anchor with chunk_size`);
  }
  if (!Number.isInteger(opts.record) || opts.record < 1 || opts.record > anchor.count) {
    return proofFail("malformed", `record must be between 1 and ${anchor.count}, got ${String(opts.record)}`);
  }
  const chain = inspectAuditLog(opts.dataDir);
  if (!chain.ok) return proofFail("local_invalid", localInvalidMessage(chain));
  if (chain.chainId !== anchor.chain_id) {
    return proofFail("diverged", "DIVERGED at record 1: local chain id does not match anchor chain id");
  }
  const cs = anchor.chunk_size;
  const chunkIndex = Math.floor((opts.record - 1) / cs);
  const start = chunkIndex * cs;
  const chunkLen = Math.min(cs, anchor.count - start);
  if (chain.entries < start + chunkLen) {
    return proofFail("truncated", `TRUNCATED: local audit chain has ${chain.entries} records, anchor seq ${anchor.seq} needs ${start + chunkLen} records for chunk ${chunkIndex + 1}`);
  }
  const leaves = chain.hashes.slice(start, start + chunkLen);
  const path = buildMerkleProof(leaves, opts.record - 1 - start);
  if (path.root !== anchor.chunks[chunkIndex]) {
    return proofFail("diverged", `DIVERGED at record ${start + 1}: local chunk ${chunkIndex + 1} root ${path.root.slice(0, 12)}... does not match anchor chunk root ${anchor.chunks[chunkIndex]!.slice(0, 12)}... (cannot build an inclusive proof from this local log)`);
  }
  const proof: AuditProof = {
    version: 1,
    record: opts.record,
    leaf: leaves[opts.record - 1 - start]!,
    chunk_index: chunkIndex,
    chunk_size: cs,
    siblings: path.siblings,
    chunk_root: path.root,
    root: anchor.root,
    anchor_seq: anchor.seq,
  };
  return {
    ok: true,
    code: "ok",
    exitCode: 0,
    message: `audit-proof: record ${proof.record} chunk_index=${proof.chunk_index} sibling_hashes=${proof.siblings.length} chunk_root=${proof.chunk_root.slice(0, 12)}... root=${proof.root.slice(0, 12)}... anchor_seq=${proof.anchor_seq}`,
    proof,
  };
}

export interface VerifyProofOptions {
  anchorPath: string;
  anchorKeyPem?: string;
  proofPath: string;
}

/** Verify one-record inclusion against a v2 anchor without reading the local log. */
export function verifyAuditProofFile(opts: VerifyProofOptions): AnchorVerifyResult {
  const parsed = parseAnchorFile(opts.anchorPath, opts.anchorKeyPem);
  if (!parsed.ok) {
    return fail(parsed.code === "signature" ? "signature" : "malformed", parsed.message ?? "anchor file is malformed");
  }
  const anchor = parsed.anchors[parsed.anchors.length - 1]!;
  if (anchor.version !== 2) {
    return fail("malformed", `anchor seq ${anchor.seq} is version 1; proofs need a version 2 anchor`);
  }
  let raw = "";
  try {
    raw = readFileSync(opts.proofPath, "utf8");
  } catch (e) {
    return fail("malformed", `cannot read proof file ${opts.proofPath}: ${e instanceof Error ? e.message : String(e)}`);
  }
  let value: unknown;
  try {
    value = JSON.parse(raw.trim());
  } catch {
    return fail("malformed", "malformed proof: invalid JSON");
  }
  if (value === null || typeof value !== "object" || Array.isArray(value)) {
    return fail("malformed", "malformed proof: not a JSON object");
  }
  const p = value as Record<string, unknown>;
  const siblings = p.siblings;
  if (
    p.version !== 1 ||
    typeof p.record !== "number" || !Number.isInteger(p.record) || p.record < 1 ||
    typeof p.leaf !== "string" || !HEX64.test(p.leaf) ||
    typeof p.chunk_index !== "number" || !Number.isInteger(p.chunk_index) || p.chunk_index < 0 ||
    typeof p.chunk_size !== "number" || !isValidChunkSize(p.chunk_size) ||
    !Array.isArray(siblings) || siblings.some((s) => typeof s !== "string" || !HEX64.test(s)) ||
    typeof p.chunk_root !== "string" || !HEX64.test(p.chunk_root) ||
    typeof p.root !== "string" || !HEX64.test(p.root) ||
    typeof p.anchor_seq !== "number" || !Number.isInteger(p.anchor_seq) || p.anchor_seq < 1
  ) {
    return fail("malformed", "malformed proof: missing or invalid fields");
  }
  const proof = p as unknown as AuditProof;
  if (proof.anchor_seq !== anchor.seq) {
    return fail("diverged", `proof is for anchor seq ${proof.anchor_seq}, but the supplied anchor file ends at seq ${anchor.seq}`);
  }
  if (proof.record > anchor.count) {
    return fail("diverged", `proof record ${proof.record} is beyond anchor count ${anchor.count}`);
  }
  if (proof.chunk_size !== anchor.chunk_size) {
    return fail("diverged", `proof chunk_size ${proof.chunk_size} does not match anchor chunk_size ${anchor.chunk_size}`);
  }
  const expectedChunk = Math.floor((proof.record - 1) / anchor.chunk_size);
  if (proof.chunk_index !== expectedChunk) {
    return fail("diverged", `proof chunk_index ${proof.chunk_index} does not match record ${proof.record} in chunk ${expectedChunk}`);
  }
  const chunkLen = Math.min(anchor.chunk_size, anchor.count - expectedChunk * anchor.chunk_size);
  const recomputed = rootFromProof(proof.leaf, proof.siblings, proof.record - 1 - expectedChunk * anchor.chunk_size, chunkLen);
  if (recomputed === null || recomputed !== proof.chunk_root || proof.chunk_root !== anchor.chunks[expectedChunk]) {
    return fail("diverged", `proof does not verify: leaf and sibling hashes do not give anchor chunk ${expectedChunk + 1} root ${anchor.chunks[expectedChunk]!.slice(0, 12)}...`);
  }
  if (proof.root !== anchor.root) {
    return fail("diverged", `proof root ${proof.root.slice(0, 12)}... does not match anchor root ${anchor.root.slice(0, 12)}...`);
  }
  if (proof.record === anchor.count && proof.leaf !== anchor.head) {
    return fail("diverged", `proof leaf ${proof.leaf.slice(0, 12)}... does not match anchor head ${anchor.head.slice(0, 12)}...`);
  }
  return {
    ok: true,
    code: "ok",
    exitCode: 0,
    message: `OK: proof verifies record ${proof.record} (leaf ${proof.leaf.slice(0, 12)}..., chunk ${proof.chunk_index + 1}/${anchor.chunks.length}, sibling hashes ${proof.siblings.length}) against anchor seq=${anchor.seq} root=${anchor.root.slice(0, 12)}...; local audit log was not read`,
  };
}
