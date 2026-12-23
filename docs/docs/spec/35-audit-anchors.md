# 35. Signed audit anchors, Merkle-chunk format v2 and inclusion proofs (v0.60.0)

Status: **Implemented** in v0.59.0 (v1 anchors, D-0109/D-0110) and v0.60.0
(v2 Merkle-chunk anchors, two-party proofs, D-0111/D-0112).

## Problem

v0.53 added a SHA-256 hash chain to `audit.jsonl` (`prev` on every line, `hash`
over the canonical entry without `hash`, rotation carrying the last hash into
the next file). That chain detects an edited or removed entry inside the log.
It does not detect a holder who cuts off trailing entries or replaces the whole
file with an older, internally valid prefix: the shortened chain still verifies.
The audit log had no remote or signed checkpoint, so a writer to the data
directory could silently truncate history.

v0.59 added signed checkpoints (anchor format v1). v1 stores every audit record
hash, so an anchor grows linearly with the log. v0.60 adds **anchor format v2**:
per-chunk Merkle roots over record hashes and one root over the chunk roots,
with no `hashes` array. It also adds a portable one-record inclusion proof.
The existing audit record format and rotation rules are **unchanged**, and v1
anchors keep verifying exactly as before.

## Anchor format (version 1, kept for compatibility)

One anchor is one JSON object on one line of `audit-anchors.jsonl`. v1 fields
are written and parsed in this fixed order (compact JSON, no spaces):

| Field | Type | Meaning |
| --- | --- | --- |
| `version` | number | `1`. |
| `chain_id` | hex string (64) | `sha256("velith-audit-chain-v1:" + firstAuditHash)`, or 64 zeroes for an empty log. |
| `seq` | number | Anchor sequence number, starting at 1, increasing by 1. |
| `count` | number | Number of audit records covered by this anchor. |
| `head` | hex string (64) | Hash of audit record `count`; 64 zeroes when `count` is 0. |
| `time` | number | Unix time in milliseconds. |
| `prev` | hex string (64) | `hash` of the previous anchor; 64 zeroes for `seq` 1. Chains the anchor ledger. |
| `hashes` | array of hex strings | Full ordered list of audit record hashes from record 1 through `count`. |
| `pubkey` | hex string (64) | Ed25519 public key of the signing key. |
| `sig` | hex string (128) | Ed25519 signature over the raw bytes of the fixed-order unsigned JSON (`version`..`pubkey`). |
| `hash` | hex string (64) | `sha256` hex of the fixed-order JSON including `sig`. The next anchor stores this in `prev`. |

Rules for v1 are unchanged: the unsigned payload is
`{"version":1,"chain_id":...,"seq":...,"count":...,"head":...,"time":...,"prev":...,"hashes":[...],"pubkey":"..."}`;
`head` must equal the last `hashes` item (or zeroes for `count` 0); wrong
fields, bad hex, line hash mismatch, wrong `hashes` length or a broken anchor
`prev`/`seq` chain are **malformed** (exit 6); a matching line hash with a bad
Ed25519 signature or wrong `--anchor-key` is **signature** (exit 5).

## Anchor format (version 2: Merkle chunks)

v2 keeps the same checkpoint envelope but replaces `hashes` with a bounded-size
Merkle summary. Fields are written and parsed in this fixed order:

`version, chain_id, seq, count, head, time, prev, chunk_size, chunks, root, pubkey, sig, hash`

| Field | Type | Meaning |
| --- | --- | --- |
| `version` | number | `2`. |
| `chain_id`, `seq`, `count`, `head`, `time`, `prev` | same as v1 | Same meaning and same `chain_id` rule. `head` is still the last record hash. |
| `chunk_size` | number | Records per chunk. Default 64; allowed values are 16, 32, 64, 128 and 256. |
| `chunks` | array of hex strings (64 each) | One Merkle root per chunk of record hashes in order: chunk `c` covers records `c*chunk_size + 1` through `min(count, (c+1)*chunk_size)`. The expected length is `ceil(count / chunk_size)`; 0 for an empty log. |
| `root` | hex string (64) | Merkle root over `chunks` in order. |
| `pubkey`, `sig`, `hash` | same as v1 | Ed25519 signature over the fixed-order unsigned v2 JSON (`version`..`root`..`pubkey`) and SHA-256 line hash over the signed JSON. |

`hashes` **must be absent** in a v2 anchor. A v2 line with a `hashes` key,
missing `root`, a chunk count that does not match `count` and `chunk_size`, a
`chunk_size` not in the allowed set, an invalid chunk hash, or `root` not equal
to the Merkle root of `chunks` is **malformed** (exit 6).

### Merkle rule (TypeScript CLI and Velith server agree)

- Leaf = the 32-byte record hash (its 64-hex string decoded to raw bytes).
- Parent = SHA-256 over the raw bytes of `left || right` (32 bytes each,
  64 input bytes), written as 64 lowercase hex.
- Pair adjacent nodes left to right at each level. If a level has an odd
  number of nodes, the **last node is promoted unchanged** to the next level
  (it is not duplicated and not hashed with itself). The process repeats until
  one node remains. An empty list has root = 64 zeroes.
- The chunk root is this Merkle root over that chunk's record hashes. `root`
  is the same Merkle root over the `chunks` roots.

The canonical v2 unsigned payload is
`{"version":2,"chain_id":...,"seq":...,"count":...,"head":...,"time":...,"prev":...,"chunk_size":...,"chunks":[...],"root":"...","pubkey":"..."}`.
Both the TypeScript CLI and `examples/chat-server/main.vel` sign and verify
those exact bytes with Ed25519 directly; server-written anchors verify with the
CLI and CLI-written anchors verify in the server.

### Mixed v1/v2 ledger and upgrade

Anchors chain only by `prev` = the previous anchor's `hash` and `seq` = previous
`seq` + 1, independent of version. A v1 anchor and a v2 anchor can therefore
mix in one `audit-anchors.jsonl`, in any order: an operator upgrading a running
server does not break an existing ledger. Consumers accept both versions. The
format of a new anchor is chosen by the writer (`audit-anchor --format v1|v2`
and `chat-server --audit-anchor-format v1|v2`); `chat-server` defaults to v2,
while the CLI `audit-anchor` defaults to v2 as well since v0.62.0, with `--format v1`
kept as the opt-in for the old linear format; requires `--format v2` to write v2.

## CLI

### Create a checkpoint

```
velith audit-anchor --data <dir> [--key <pem>] [--out <file>] [--print]
                    [--format v1|v2] [--chunk-size 16|32|64|128|256]
```

- Key selection: `--key <pem>` or `--anchor-key <pem>` or `VELITH_AUDIT_ANCHOR_KEY` (PKCS#8 Ed25519 private key PEM). Missing/unreadable/invalid key fails without printing key bytes.
- Defaults: format v1 (existing behaviour), `--chunk-size 64` for v2. Invalid format or a chunk size outside 16/32/64/128/256 is rejected before writing.
- `--format v2` reads the local chain, computes `chunk_size`, per-chunk Merkle roots and `root`, and writes a v2 line with no `hashes`. `--format v1` writes the old full-hash line.
- Append is under `<data>/audit-anchors.jsonl.lock` (`flock`, shared with the server); the ledger is append-only and never rewritten. `--print` prints only the JSON line; `--out <file>` also writes that exact line to a file.

### Verify against an anchor

```
velith audit-verify --data <dir> [--anchor <file>] [--anchor-key <pem.pub>]
                    [--anchor-hash <hex> --anchor-seq <N>] [--proof <file>]
```

`--anchor <file>` accepts v1, v2 or a mixed ledger. Verification order:

1. Recompute the local chain from `audit.jsonl.1` then `audit.jsonl`. An edited entry, broken link or malformed line is `local_invalid` (exit 1) even with an anchor. A missing whole audit file when an anchor expects records is `truncated` (exit 3).
2. Without `--anchor` or `--anchor-hash`, print `verified N audit entries; hash chain intact`, say on stderr that no anchor was given and only internal consistency was checked, and exit 2.
3. Parse and validate the anchor file (both versions, fixed field order, line hashes, signatures, `prev`/`seq`/`chain_id`/non-decreasing `count` chain). A supplied file missing a newer local anchor tail is exit 6.
4. Compare the local chain with the last anchor:
   - local shorter than `count` (tail removed, shorter valid prefix, deleted file): `truncated`, exit 3;
   - local at least `count` but `chain_id` differs: `diverged`, exit 4, record 1;
   - **v1:** compare every record hash; first difference names the exact record index, exit 4;
   - **v2:** recompute each chunk's local Merkle root and compare with `chunks[c]`. The first chunk whose root differs reports `DIVERGED at record <start>` where `<start> = c*chunk_size + 1` and the covered record range, exit 4. If no anchored chunk works (the local chain was replaced with a different valid chain), the chain id check above catches it first;
   - local equal to the anchor, or longer with the anchored prefix identical: OK, exit 0 (message notes newer local records when longer).

Why v2 reports the chunk start rather than an exact record inside a chunk: a
v2 anchor stores only the chunk roots, not the original leaves or internal
nodes. A differing chunk root proves some record in that chunk changed, but the
root alone does not reveal which leaf. Finding the exact leaf would require the
missing record hashes. A per-record proof against the anchor also cannot locate
the edit inside a chunk: every local Merkle path in the rewritten chunk fails
against the anchored root. v2 therefore names the first record of the first
failing chunk; the boundary record (the first record of a chunk) is exact.

### Inclusion proof

```
velith audit-proof --data <dir> --anchor <file> --record <N>
                   [--anchor-key <pem.pub>] [--out <file>]
velith audit-verify --anchor <file> [--anchor-key <pem.pub>] --proof <file>
```

`audit-proof` reads the local log and the last v2 anchor in `--anchor`. It
checks the anchor chain/signature, requires `1 <= N <= count`, rebuilds the
Merkle path for record `N` inside its chunk and verifies that the local chunk
root equals the anchored chunk root. It prints one compact JSON proof line to
stdout (and also writes it to `--out` when given):

```json
{"version":1,"record":N,"leaf":"<record hash>","chunk_index":C,"chunk_size":S,"siblings":["<hex>",...],"chunk_root":"<hex>","root":"<hex>","anchor_seq":A}
```

- `siblings` are the bottom-up sibling hashes on the Merkle path (a promoted odd node contributes no sibling step); they are subtree/leaf hashes on the needed path only, not other record hashes.
- The proof does not include the full record or any hashes outside the path.

`audit-verify --proof <file>` verifies inclusion **without reading the local
audit log**: it does not call `inspectAuditLog` and does not need `--data` to
exist. It parses and validates the anchor file (signature and anchor chain
included), checks the proof fields, `anchor_seq`, `chunk_index` and `chunk_size`
against the anchor, recomputes the chunk root from `leaf` + `siblings` at the
record's position and checks it equals the anchored chunk root, checks `root`
equals the anchor `root`, and checks the leaf equals anchor `head` for the last
record. Any tampered proof, wrong chunk/root, wrong anchor sequence or malformed
proof fails non-zero: malformed proof = exit 6, valid-shaped proof that does not
match the anchor = exit 4, anchor signature/wrong key = exit 5.

### Exit codes (unchanged from v0.59)

| Code | Name | Meaning |
| --- | --- | --- |
| 0 | `ok` | Local chain valid and equal to the anchor, matching pasted hash, anchored prefix matches with newer local records, or proof verifies. |
| 1 | `local_invalid` | Local audit chain internally broken. Checked before anchor comparison. |
| 2 | `no_anchor` | Local chain valid, no anchor supplied; only internal consistency was checked. |
| 3 | `truncated` | Local chain shorter than the anchor's count, or whole audit file deleted when an anchor expects records. |
| 4 | `diverged` | Local chain differs from the anchor (record/index or chunk reported), or proof does not verify against the anchor. |
| 5 | `signature` | Anchor signature invalid, or `--anchor-key` does not match/verify. |
| 6 | `malformed` | Anchor/proof missing or unreadable, bad JSON/fields, bad line hash, broken anchor `prev` chain, supplied anchor tail older than local anchor ledger, or malformed anchor hash/proof. |

## Server integration (`examples/chat-server/main.vel`)

Flags and environment:

| Flag | Env | Default | Meaning |
| --- | --- | --- | --- |
| `--audit-anchor-every <n>` | `VELITH_AUDIT_ANCHOR_EVERY` | `0` (off) | Write a signed anchor every N audit log writes. |
| `--audit-anchor-dir <dir>` | `VELITH_AUDIT_ANCHOR_DIR` | `--data` directory | Where `audit-anchors.jsonl` is appended; can be a separate directory. |
| `--audit-anchor-key <pem>` (alias `--anchor-key`) | `VELITH_AUDIT_ANCHOR_KEY` | empty | Ed25519 private key PEM used to sign server anchors. |
| `--audit-anchor-format <v1\|v2>` | `VELITH_AUDIT_ANCHOR_FORMAT` | `v2` | Format for newly written server anchors. |
| `--audit-anchor-chunk-size <n>` | `VELITH_AUDIT_ANCHOR_CHUNK_SIZE` | `64` | Chunk size for new v2 anchors; allowed 16/32/64/128/256. |

Behaviour:

- On each successful audit append that reaches a multiple of `n`, the server reads the current chain, checks it still matches the previous anchor (v1 hashes or v2 chunk roots), builds the next anchor in the configured format, signs the fixed-order payload, and appends the line under the shared lock. The server never writes `hashes` in a v2 anchor.
- `/healthz` keeps its existing fields and adds `audit_last_anchor_format` (`"v1"`, `"v2"` or `"none"`) and `audit_last_anchor_bytes` (byte length of the last valid anchor line, 0 when none). It already had `audit_anchors`, `audit_last_anchor_seq`, `audit_last_anchor_time`.
- `/admin` shows the last anchor (sequence, format, bytes, count, head prefix, time) and its verification result with the same semantics as the CLI, plus the note that the local anchor file can be rewritten by a writer to the data directory and an off-machine copy is needed to detect tampering.
- An unreadable/invalid key logs once and the server keeps serving without anchoring. Anchoring is on audit write count only; no timer anchor.

## Storage, off-machine copy and measured sizes

- `<data>/audit-anchors.jsonl` (or `--audit-anchor-dir`) is append-only, one JSON anchor per line, chained by `prev`, never rewritten or compacted by Velith. Appends use `audit-anchors.jsonl.lock`.
- **The actual fix is an off-machine copy.** An attacker who can write the data directory can also write `audit-anchors.jsonl` there. Copy each new anchor line where the server process cannot write (git push, email, ticket, another host with `scp`), and verify against that copy. Keeping the signing key off the server is stronger still.
- **Measured size:** with v2, `chunk_size=64`, the script generated a real 100,000-record audit log and wrote a v2 anchor. It has **1,563 chunk roots** and the printed line is **105,392 bytes** (about 103 KiB) including envelope, chunks, root and signature. v1 on the same log stores 100,000 hashes (roughly 6.7 MB of JSON), so v2 cuts anchor size by about 64x and growth is per-chunk rather than per-record (`~67 bytes` per 64 records plus ~1.2 KB fixed envelope).
- **The "under 2 KB at 100,000 records" target is impossible with the required v2 fields.** One 64-hex chunk root per 64 records needs `ceil(100000/64) = 1563` chunk roots; each JSON root alone is 66 characters (64 hex + quotes/comma), so the `chunks` array alone is more than 103 KB before any other field. A v2 anchor can only be below 2 KB if chunk sizes are much larger or chunk roots are not stored, which contradicts the format. The implementation stores the literal format and this page/spec reports the measured size instead of claiming 2 KB.
- The audit log still keeps only one `.1` rotation; an anchor cannot restore records dropped at rotation.

## Tests and measured results

`scripts/test_anchor.mjs` (`npm --prefix compiler run test:anchor`, wired into
`npm test`) uses real files, real keys and real server/CLI processes, no mocks.
It keeps all 88 v0.59 checks and adds v0.60 coverage. Summary line:

`anchor tests passed: 358 checks (exit codes ok=0, local_invalid=1, no_anchor=2, truncated=3, diverged=4, signature=5, malformed=6)`

Covered in v0.60 additions:

- v2 anchor shape: `version 2`, `chunk_size 64`, 3 chunk roots for 140 records, `root`, count/head/seq, `hashes` absent;
- v2 equals verify exit 0; tail truncation exit 3; shorter whole-file valid replacement exit 3;
- v2 edits inside the first chunk, at the chunk boundary (record 65 reported exactly), and inside the last chunk: exit 4 with the failing chunk range and chunk-start record (limitation above);
- malformed v2 missing `root`, wrong chunk count, wrong chunk size (`63`), `hashes` present, and `root` not matching chunks: exit 6;
- v2 wrong public key: exit 5;
- `audit-proof` fields (record, leaf, chunk index/size, siblings, chunk root, anchor root), verify with `--proof` and a missing local data directory exit 0 ("local audit log was not read"), tampered leaf and tampered root fail exit 4, last-record partial-chunk proof verifies with no `--data` at all, proof from a diverged log is refused exit 4;
- mixed v1 -> v2 -> v1 -> v2 ledger in one `audit-anchors.jsonl` chains by `prev` and verifies;
- 100,000 synthetic records v2 anchor measured (1,563 chunks, 105,392 bytes);
- server default v2 anchor without `hashes`, `/healthz` `audit_last_anchor_format` and exact `audit_last_anchor_bytes`, `--audit-anchor-chunk-size 16` producing a v2 anchor with chunk size 16, and `--audit-anchor-format v1` producing a verifiable v1 anchor; missing-key server reports format `none`, bytes 0.

`check_site.mjs` keeps the guard that `anchors.html` cannot claim the chain is
tamper-evident against tail truncation without an anchor or off-machine copy.

## Honest limits

- **An attacker who can write the data directory can also write the anchor file there, so only an off-machine copy detects tampering.** The local anchor file on its own is not tamper-evident against tail truncation.
- Dropping a suffix of anchors from both the local ledger and the supplied anchor file leaves a valid shorter ledger; the off-machine copy proves a newer anchor existed.
- **Merkle tree leaves are local record hashes.** Chunk/root verification proves the local record hashes match the anchored summary; it does not make the local audit records themselves independently attested. An attacker with data-dir write can recompute a consistent local chain and, if they can also replace the anchor file, replace anchors too.
- A v2 anchor does not allow locating the exact edited record inside a chunk; verification reports the first record of the first failing chunk (boundary records are exact). v1 anchors still name the exact record because they store every hash.
- **Size is bounded per chunk, not constant or 2 KB at 100,000 records.** With `chunk_size=64` the measured 100,000-record anchor is 105,392 bytes; larger allowed chunk sizes reduce the number of chunk roots at the cost of coarser divergence reporting. No anchor rotation/compaction is implemented.
- The audit log keeps only one `.1` rotation; older history dropped at rotation cannot be recovered by an anchor.
- The signing key is a local PEM file. No key rotation command, revocation list or hardware key support. A stolen private key can forge anchors.
- No built-in remote shipping, external witness service, multi-host anchor sharing or timer-based anchoring. Operators add cron/git/`scp` etc. themselves. Anchoring is off by default (`--audit-anchor-every 0`).
- v0.61.0 adds a separate fixed-size signed **audit witness** for off-machine copy; see chapter 36. A witness cannot localize the changed record; keep a local v2 anchor plus `audit-proof` for that. The v2 anchor grows by chunk, v1 stores every record hash, and the witness is fixed at 768 bytes.
