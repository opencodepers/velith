// Fixed-size signed audit witnesses and whole-log Merkle inclusion proofs.
//
// A witness is one JSON line in <data>/audit-witness.jsonl (or the --out file)
// with fixed field order:
//   version, kind, chain_id, seq, count, head, time, prev, root, pubkey, sig, hash
// version is 1, kind is "witness". root is the binary Merkle root over all
// record hashes of the witnessed range (same rule as anchor v2 chunks: leaf =
// record hash, parent = SHA-256 over raw left || right bytes, odd last node
// promoted unchanged). The line is a fixed small size for any record count.
import { createHash, createPublicKey, sign, verify } from "node:crypto";
import { spawnSync } from "node:child_process";
import { openSync, closeSync, unlinkSync, appendFileSync, existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { ZERO_HASH, HEX64, inspectAuditLog } from "./audit_verify.ts";
import type { AuditChainInfo } from "./audit_verify.ts";
import {
  ANCHOR_EXIT,
  anchorPublicFromPrivatePem,
  buildMerkleProof,
  merkleRoot,
  parseAnchorFile,
  rawEd25519PublicFromPem,
  rootFromProof,
} from "./audit_anchor.ts";
import type { AnchorFailureCode, AnchorVerifyResult } from "./audit_anchor.ts";

export const WITNESS_FILE = "audit-witness.jsonl";
export const WITNESS_VERSION = 1;
export const WITNESS_KIND = "witness";
export const WITNESS_LINE_BYTES = 768;
export const WITNESS_KEYS = [
  "version",
  "kind",
  "chain_id",
  "seq",
  "count",
  "head",
  "time",
  "prev",
  "root",
  "pubkey",
  "sig",
  "hash",
] as const;

export interface WitnessLine {
  version: 1;
  kind: "witness";
  chain_id: string;
  seq: number;
  count: number;
  head: string;
  time: number;
  prev: string;
  root: string;
  pubkey: string;
  sig: string;
  hash: string;
}

export type WitnessUnsigned = Omit<WitnessLine, "sig" | "hash">;
export type WitnessSigned = Omit<WitnessLine, "hash">;

export interface WitnessChainResult {
  ok: boolean;
  code?: "malformed" | "signature" | "chain";
  witnesses: WitnessLine[];
  message?: string;
}

export interface WitnessProof {
  version: 1;
  kind: "witness";
  record: number;
  leaf: string;
  count: number;
  siblings: string[];
  root: string;
  witness_seq: number;
}

export function padWitnessJson(json: string): string {
  const bytes = Buffer.byteLength(json, "utf8");
  if (bytes >= WITNESS_LINE_BYTES) return json;
  return json + " ".repeat(WITNESS_LINE_BYTES - bytes);
}

function sha256Hex(text: string): string {
  return createHash("sha256").update(text, "utf8").digest("hex");
}

export function witnessPathIn(dir: string): string {
  return join(dir, WITNESS_FILE);
}

export function canonicalWitnessUnsigned(w: WitnessUnsigned): string {
  return JSON.stringify({
    version: 1,
    kind: "witness",
    chain_id: w.chain_id,
    seq: w.seq,
    count: w.count,
    head: w.head,
    time: w.time,
    prev: w.prev,
    root: w.root,
    pubkey: w.pubkey,
  });
}

export function canonicalWitnessSigned(w: WitnessSigned): string {
  return JSON.stringify({
    version: 1,
    kind: "witness",
    chain_id: w.chain_id,
    seq: w.seq,
    count: w.count,
    head: w.head,
    time: w.time,
    prev: w.prev,
    root: w.root,
    pubkey: w.pubkey,
    sig: w.sig,
  });
}

export function witnessLineHash(w: WitnessSigned): string {
  return sha256Hex(canonicalWitnessSigned(w));
}

function fail(code: AnchorFailureCode, message: string, extra: Partial<AnchorVerifyResult> = {}): AnchorVerifyResult {
  return { ok: false, code, exitCode: ANCHOR_EXIT[code], message, ...extra };
}

function validateWitnessValue(value: unknown): { witness?: WitnessLine; error?: string } {
  if (value === null || typeof value !== "object" || Array.isArray(value)) return { error: "not a JSON object" };
  const a = value as Record<string, unknown>;
  if (Object.keys(a).join(",") !== WITNESS_KEYS.join(",")) {
    return { error: "wrong field order or extra/missing fields" };
  }
  if (a.version !== WITNESS_VERSION) return { error: "unsupported version" };
  if (a.kind !== WITNESS_KIND) return { error: "kind must be \"witness\"" };
  if (typeof a.chain_id !== "string" || !HEX64.test(a.chain_id)) return { error: "invalid chain_id" };
  if (typeof a.seq !== "number" || !Number.isInteger(a.seq) || a.seq < 1) return { error: "invalid seq" };
  if (typeof a.count !== "number" || !Number.isInteger(a.count) || a.count < 0) return { error: "invalid count" };
  if (typeof a.head !== "string" || !HEX64.test(a.head)) return { error: "invalid head" };
  if (typeof a.time !== "number" || !Number.isFinite(a.time)) return { error: "invalid time" };
  if (typeof a.prev !== "string" || !HEX64.test(a.prev)) return { error: "invalid prev" };
  if (typeof a.root !== "string" || !HEX64.test(a.root)) return { error: "invalid root" };
  if (typeof a.pubkey !== "string" || !/^[0-9a-f]{64}$/.test(a.pubkey)) return { error: "invalid pubkey" };
  if (typeof a.sig !== "string" || !/^[0-9a-f]{128}$/.test(a.sig)) return { error: "invalid sig" };
  if (typeof a.hash !== "string" || !HEX64.test(a.hash)) return { error: "invalid hash" };
  const w = a as unknown as WitnessLine;
  if (w.count === 0 && (w.head !== ZERO_HASH || w.root !== ZERO_HASH)) {
    return { error: "empty witness must have zero head and root" };
  }
  if (w.count === 1 && w.root !== w.head) return { error: "witness with one record must have root equal to head" };
  if (w.hash !== witnessLineHash({ ...w, sig: w.sig })) return { error: "line hash does not match content" };
  return { witness: w };
}

function verifyWitnessSignature(w: WitnessLine, publishedKeyHex: string | null): { ok: boolean; message: string } {
  if (publishedKeyHex !== null && publishedKeyHex !== w.pubkey) {
    return { ok: false, message: `witness public key ${w.pubkey.slice(0, 12)}... does not match the supplied key ${publishedKeyHex.slice(0, 12)}... (wrong public key)` };
  }
  let publicKey;
  try {
    const spki = Buffer.concat([Buffer.from("302a300506032b6570032100", "hex"), Buffer.from(w.pubkey, "hex")]);
    publicKey = createPublicKey({ key: spki, format: "der", type: "spki" });
  } catch (e) {
    return { ok: false, message: `cannot load witness public key: ${e instanceof Error ? e.message : String(e)}` };
  }
  let ok = false;
  try {
    ok = verify(null, Buffer.from(canonicalWitnessUnsigned(w), "utf8"), publicKey, Buffer.from(w.sig, "hex"));
  } catch (e) {
    return { ok: false, message: `witness signature check failed: ${e instanceof Error ? e.message : String(e)}` };
  }
  if (!ok) return { ok: false, message: "witness signature invalid" };
  return { ok: true, message: "signature valid" };
}

export function parseWitnessChainText(text: string, publishedKeyPem?: string): WitnessChainResult {
  let publishedKeyHex: string | null = null;
  if (publishedKeyPem !== undefined && publishedKeyPem.trim() !== "") {
    try {
      publishedKeyHex = rawEd25519PublicFromPem(publishedKeyPem).rawHex;
    } catch (e) {
      return { ok: false, code: "signature", witnesses: [], message: `invalid witness public key PEM: ${e instanceof Error ? e.message : String(e)}` };
    }
  }
  const lines = text.split("\n");
  const witnesses: WitnessLine[] = [];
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
      return { ok: false, code: "malformed", witnesses, message: `witness file line ${i + 1}: malformed witness line (invalid JSON)` };
    }
    const validated = validateWitnessValue(parsed);
    if (validated.witness === undefined) {
      return { ok: false, code: "malformed", witnesses, message: `witness file line ${i + 1}: malformed witness line (${validated.error})` };
    }
    const w = validated.witness;
    const sigCheck = verifyWitnessSignature(w, publishedKeyHex);
    if (!sigCheck.ok) {
      return { ok: false, code: "signature", witnesses, message: `witness file line ${i + 1}: ${sigCheck.message}` };
    }
    const expectedSeq = witnesses.length + 1;
    if (w.seq !== expectedSeq) {
      return { ok: false, code: "chain", witnesses, message: `witness chain broken at seq ${w.seq}: expected seq ${expectedSeq} (an earlier witness is missing or out of order)` };
    }
    if (w.prev !== previousHash) {
      return { ok: false, code: "chain", witnesses, message: `witness chain broken at seq ${w.seq}: prev ${w.prev.slice(0, 12)}... does not match previous witness hash ${previousHash.slice(0, 12)}...` };
    }
    if (witnesses.length > 0 && w.chain_id !== previousChain) {
      return { ok: false, code: "chain", witnesses, message: `witness chain broken at seq ${w.seq}: chain_id changed` };
    }
    if (w.count < previousCount) {
      return { ok: false, code: "chain", witnesses, message: `witness chain broken at seq ${w.seq}: record count went backwards` };
    }
    previousHash = w.hash;
    previousChain = w.chain_id;
    previousCount = w.count;
    witnesses.push(w);
  }
  if (witnesses.length === 0) {
    return { ok: false, code: "malformed", witnesses: [], message: "witness file has no witness lines" };
  }
  return { ok: true, witnesses };
}

export function parseWitnessFile(path: string, publishedKeyPem?: string): WitnessChainResult {
  let text = "";
  try {
    text = readFileSync(path, "utf8");
  } catch (e) {
    return { ok: false, code: "malformed", witnesses: [], message: `cannot read witness file ${path}: ${e instanceof Error ? e.message : String(e)}` };
  }
  return parseWitnessChainText(text, publishedKeyPem);
}

function witnessParseFailure(parsed: WitnessChainResult): AnchorVerifyResult {
  return fail(parsed.code === "signature" ? "signature" : "malformed", parsed.message ?? "witness file is malformed");
}

function withAppendLock<T>(lockPath: string, fn: () => T): T {
  const probe = spawnSync("flock", ["--version"], { encoding: "utf8" });
  if (probe.status === 0) return fn();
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

export interface CreateWitnessOptions {
  dataDir: string;
  keyPath: string;
  outPath?: string;
  anchorPath?: string;
}

export interface CreateWitnessResult {
  ok: boolean;
  exitCode: number;
  line?: string;
  witness?: WitnessLine;
  witnessFile?: string;
  message: string;
}

export function createAuditWitness(opts: CreateWitnessOptions): CreateWitnessResult {
  let keyPem: string;
  try {
    keyPem = readFileSync(opts.keyPath, "utf8");
  } catch (e) {
    return { ok: false, exitCode: 1, message: `cannot read witness private key file: ${e instanceof Error ? e.message : String(e)}` };
  }
  let signedKey: ReturnType<typeof anchorPublicFromPrivatePem>;
  try {
    signedKey = anchorPublicFromPrivatePem(keyPem);
  } catch (e) {
    return { ok: false, exitCode: 1, message: `witness private key is not an Ed25519 PKCS#8 key: ${e instanceof Error ? e.message : String(e)}` };
  }
  const chain = inspectAuditLog(opts.dataDir);
  if (!chain.ok) {
    if (chain.message.startsWith("audit log not found")) {
      return { ok: false, exitCode: ANCHOR_EXIT.local_invalid, message: chain.message };
    }
    return { ok: false, exitCode: ANCHOR_EXIT.local_invalid, message: chain.message };
  }
  let rangeCount = chain.entries;
  let rangeHead = chain.head;
  let rangeRoot = merkleRoot(chain.hashes);
  if (opts.anchorPath !== undefined) {
    const parsed = parseAnchorFile(opts.anchorPath);
    if (!parsed.ok) {
      const code = parsed.code === "signature" ? ANCHOR_EXIT.signature : ANCHOR_EXIT.malformed;
      return { ok: false, exitCode: code, message: `anchor file: ${parsed.message}` };
    }
    const anchor = parsed.anchors[parsed.anchors.length - 1]!;
    if (chain.chainId !== anchor.chain_id) {
      return { ok: false, exitCode: ANCHOR_EXIT.diverged, message: `DIVERGED: local chain id does not match anchor seq ${anchor.seq}; cannot make a witness over the anchored range` };
    }
    if (chain.entries < anchor.count) {
      return { ok: false, exitCode: ANCHOR_EXIT.truncated, message: `TRUNCATED: local audit chain has ${chain.entries} records, anchor seq ${anchor.seq} has ${anchor.count}` };
    }
    const headAt = anchor.count === 0 ? ZERO_HASH : chain.hashes[anchor.count - 1]!;
    if (headAt !== anchor.head) {
      return { ok: false, exitCode: ANCHOR_EXIT.diverged, message: `DIVERGED: local head at record ${anchor.count} does not match anchor seq ${anchor.seq}; cannot make a witness over the anchored range` };
    }
    rangeCount = anchor.count;
    rangeHead = anchor.head;
    rangeRoot = merkleRoot(chain.hashes.slice(0, anchor.count));
  }
  const witnessFile = opts.outPath ?? witnessPathIn(opts.dataDir);
  let prevWitness = ZERO_HASH;
  let seq = 1;
  if (existsSync(witnessFile)) {
    const previous = parseWitnessFile(witnessFile);
    if (!previous.ok) {
      const code = previous.code === "signature" ? ANCHOR_EXIT.signature : ANCHOR_EXIT.malformed;
      return { ok: false, exitCode: code, message: `refusing to append to a broken witness file: ${previous.message}` };
    }
    const last = previous.witnesses[previous.witnesses.length - 1]!;
    if (last.chain_id !== chain.chainId) {
      return { ok: false, exitCode: ANCHOR_EXIT.diverged, message: "refusing to append witness: local audit chain_id does not match the previous witness" };
    }
    if (last.count > rangeCount) {
      return { ok: false, exitCode: ANCHOR_EXIT.diverged, message: `refusing to append witness: new count ${rangeCount} is below previous witness seq ${last.seq} count ${last.count}` };
    }
    const priorRoot = last.count === 0 ? ZERO_HASH : merkleRoot(chain.hashes.slice(0, last.count));
    if (priorRoot !== last.root) {
      return { ok: false, exitCode: ANCHOR_EXIT.diverged, message: "refusing to append witness: local chain no longer matches the previous witness root" };
    }
    prevWitness = last.hash;
    seq = last.seq + 1;
  }
  const unsigned: WitnessUnsigned = {
    version: 1,
    kind: "witness",
    chain_id: chain.chainId,
    seq,
    count: rangeCount,
    head: rangeHead,
    time: Date.now(),
    prev: prevWitness,
    root: rangeRoot,
    pubkey: signedKey.rawHex,
  };
  const sig = sign(null, Buffer.from(canonicalWitnessUnsigned(unsigned), "utf8"), signedKey.privateKey).toString("hex");
  const hash = witnessLineHash({ ...unsigned, sig });
  const witness: WitnessLine = { ...unsigned, sig, hash };
  const padded = padWitnessJson(JSON.stringify(witness));
  const line = padded + "\n";
  try {
    withAppendLock(witnessFile + ".lock", () => {
      appendLineUnderFlock(witnessFile + ".lock", witnessFile, line);
    });
  } catch (e) {
    return { ok: false, exitCode: 1, message: `cannot append witness: ${e instanceof Error ? e.message : String(e)}` };
  }
  return {
    ok: true,
    exitCode: 0,
    line: padded,
    witness,
    witnessFile,
    message: `audit-witness: wrote witness seq=${witness.seq} count=${witness.count} root=${witness.root.slice(0, 12)}... bytes=${Buffer.byteLength(padded)} appended to ${witnessFile}`,
  };
}

export function verifyWithWitness(chain: AuditChainInfo, witness: WitnessLine): AnchorVerifyResult {
  if (!chain.ok) {
    if (chain.message.startsWith("audit log not found") && witness.count > 0) {
      return fail("truncated", `TRUNCATED: local audit chain is missing (${chain.message}); witness seq ${witness.seq} expects ${witness.count} records`, { chain });
    }
    const where = chain.file !== undefined ? `${chain.file}${chain.line ? `:${chain.line}` : ""}: ` : "";
    return fail("local_invalid", `${where}${chain.message}`, { chain });
  }
  if (chain.entries < witness.count) {
    return fail("truncated", `TRUNCATED: local audit chain has ${chain.entries} records, witness seq ${witness.seq} has ${witness.count} records (tail or whole-file truncation)`, { chain });
  }
  const localRoot = witness.count === 0 ? ZERO_HASH : merkleRoot(chain.hashes.slice(0, witness.count));
  const localHead = witness.count === 0 ? ZERO_HASH : chain.hashes[witness.count - 1]!;
  if (chain.chainId !== witness.chain_id || localRoot !== witness.root || localHead !== witness.head) {
    return fail(
      "diverged",
      `DIVERGED: local Merkle root ${localRoot.slice(0, 12)}... (head ${localHead.slice(0, 12)}...) does not match witness seq ${witness.seq} root ${witness.root.slice(0, 12)}... (head ${witness.head.slice(0, 12)}...). A witness alone cannot name the changed record; use a v2 anchor and velith audit-proof / audit-verify with that v2 anchor to localize it.`,
      { chain },
    );
  }
  if (chain.entries > witness.count) {
    return {
      ok: true,
      code: "ok",
      exitCode: 0,
      message: `OK: audit chain matches witness seq=${witness.seq} through record ${witness.count} root=${witness.root.slice(0, 12)}...; local has ${chain.entries - witness.count} newer records after the witness; ${chain.message}`,
      chain,
    };
  }
  return {
    ok: true,
    code: "ok",
    exitCode: 0,
    message: `OK: audit chain equals witness seq=${witness.seq} records=${witness.count} root=${witness.root.slice(0, 12)}... head=${witness.head.slice(0, 12)}...; ${chain.message}`,
    chain,
  };
}

export interface VerifyWitnessOptions {
  dataDir: string;
  witnessPath: string;
  anchorKeyPem?: string;
}

export function verifyAuditAgainstWitness(opts: VerifyWitnessOptions): AnchorVerifyResult {
  const parsed = parseWitnessFile(opts.witnessPath, opts.anchorKeyPem);
  if (!parsed.ok) return witnessParseFailure(parsed);
  const witness = parsed.witnesses[parsed.witnesses.length - 1]!;
  const chain = inspectAuditLog(opts.dataDir);
  return verifyWithWitness(chain, witness);
}

export interface CreateWitnessProofOptions {
  dataDir: string;
  witnessPath: string;
  anchorKeyPem?: string;
  record: number;
}

export interface WitnessProofResult {
  ok: boolean;
  code?: AnchorFailureCode | "ok";
  exitCode: number;
  message: string;
  proof?: WitnessProof;
}

export function createWitnessProof(opts: CreateWitnessProofOptions): WitnessProofResult {
  const parsed = parseWitnessFile(opts.witnessPath, opts.anchorKeyPem);
  if (!parsed.ok) {
    const code: AnchorFailureCode = parsed.code === "signature" ? "signature" : "malformed";
    return { ok: false, code, exitCode: ANCHOR_EXIT[code], message: parsed.message ?? "witness file is malformed" };
  }
  const witness = parsed.witnesses[parsed.witnesses.length - 1]!;
  if (!Number.isInteger(opts.record) || opts.record < 1 || opts.record > witness.count) {
    return { ok: false, code: "malformed", exitCode: ANCHOR_EXIT.malformed, message: `record must be between 1 and ${witness.count}, got ${String(opts.record)}` };
  }
  const chain = inspectAuditLog(opts.dataDir);
  if (!chain.ok) {
    if (chain.message.startsWith("audit log not found") && witness.count > 0) {
      return { ok: false, code: "truncated", exitCode: ANCHOR_EXIT.truncated, message: `TRUNCATED: local audit chain is missing; witness seq ${witness.seq} expects ${witness.count} records` };
    }
    const where = chain.file !== undefined ? `${chain.file}${chain.line ? `:${chain.line}` : ""}: ` : "";
    return { ok: false, code: "local_invalid", exitCode: ANCHOR_EXIT.local_invalid, message: `${where}${chain.message}` };
  }
  if (chain.entries < witness.count) {
    return { ok: false, code: "truncated", exitCode: ANCHOR_EXIT.truncated, message: `TRUNCATED: local audit chain has ${chain.entries} records, witness seq ${witness.seq} needs ${witness.count}` };
  }
  const leaves = chain.hashes.slice(0, witness.count);
  const root = merkleRoot(leaves);
  const head = witness.count === 0 ? ZERO_HASH : leaves[witness.count - 1]!;
  if (chain.chainId !== witness.chain_id || root !== witness.root || head !== witness.head) {
    return {
      ok: false,
      code: "diverged",
      exitCode: ANCHOR_EXIT.diverged,
      message: "DIVERGED: local audit chain does not match the witness root; cannot build an inclusive proof from this local log. A witness alone cannot name the changed record; use a v2 anchor and velith audit-proof to localize it.",
    };
  }
  const path = buildMerkleProof(leaves, opts.record - 1);
  const proof: WitnessProof = {
    version: 1,
    kind: "witness",
    record: opts.record,
    leaf: leaves[opts.record - 1]!,
    count: witness.count,
    siblings: path.siblings,
    root: path.root,
    witness_seq: witness.seq,
  };
  return {
    ok: true,
    code: "ok",
    exitCode: 0,
    message: `audit-proof: witness proof for record ${proof.record} (count=${proof.count}, sibling_hashes=${proof.siblings.length}) root=${proof.root.slice(0, 12)}... witness_seq=${proof.witness_seq}`,
    proof,
  };
}

export interface VerifyWitnessProofOptions {
  witnessPath: string;
  proofPath: string;
  record: number;
  anchorKeyPem?: string;
}

export function verifyWitnessProofFile(opts: VerifyWitnessProofOptions): AnchorVerifyResult {
  const parsed = parseWitnessFile(opts.witnessPath, opts.anchorKeyPem);
  if (!parsed.ok) return witnessParseFailure(parsed);
  const witness = parsed.witnesses[parsed.witnesses.length - 1]!;
  if (!Number.isInteger(opts.record) || opts.record < 1) {
    return fail("malformed", "--record <N> is required with --proof and --witness");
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
    p.kind !== "witness" ||
    typeof p.record !== "number" || !Number.isInteger(p.record) || p.record < 1 ||
    typeof p.leaf !== "string" || !HEX64.test(p.leaf) ||
    typeof p.count !== "number" || !Number.isInteger(p.count) || p.count < 0 ||
    !Array.isArray(siblings) || siblings.some((s) => typeof s !== "string" || !HEX64.test(s)) ||
    typeof p.root !== "string" || !HEX64.test(p.root) ||
    typeof p.witness_seq !== "number" || !Number.isInteger(p.witness_seq) || p.witness_seq < 1
  ) {
    return fail("malformed", "malformed proof: missing or invalid fields");
  }
  const proof = p as unknown as WitnessProof;
  if (proof.record !== opts.record) {
    return fail("diverged", `proof is for record ${proof.record}, but --record ${opts.record} was requested`);
  }
  if (proof.witness_seq !== witness.seq) {
    return fail("diverged", `proof is for witness seq ${proof.witness_seq}, but the supplied witness file ends at seq ${witness.seq}`);
  }
  if (proof.count !== witness.count) {
    return fail("diverged", `proof count ${proof.count} does not match witness count ${witness.count}`);
  }
  if (proof.record > witness.count) {
    return fail("diverged", `proof record ${proof.record} is beyond witness count ${witness.count}`);
  }
  const recomputed = rootFromProof(proof.leaf, proof.siblings, proof.record - 1, witness.count);
  if (recomputed === null || recomputed !== proof.root || proof.root !== witness.root) {
    return fail("diverged", `proof does not verify: leaf and sibling hashes do not give witness root ${witness.root.slice(0, 12)}...`);
  }
  if (proof.record === witness.count && proof.leaf !== witness.head) {
    return fail("diverged", `proof leaf ${proof.leaf.slice(0, 12)}... does not match witness head ${witness.head.slice(0, 12)}...`);
  }
  return {
    ok: true,
    code: "ok",
    exitCode: 0,
    message: `OK: proof verifies record ${proof.record} (leaf ${proof.leaf.slice(0, 12)}..., sibling hashes ${proof.siblings.length}) against witness seq=${witness.seq} root=${witness.root.slice(0, 12)}...; local audit log was not read`,
  };
}
