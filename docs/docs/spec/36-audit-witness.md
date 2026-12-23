# 36. Fixed-size signed audit witness and off-machine copy (v0.61.0)

Status: **Implemented** in v0.61.0 (D-0113, D-0114). Builds on signed audit
anchors (chapter 35) and the v0.53 audit hash chain without changing the audit
record format or rotation rules.

## Problem

A v2 anchor is compacted by chunks and localizable, but its size still grows with
the log (105,392 bytes for 100,000 records at `chunk_size=64`). It is too large
to commit to a git repository or mail every hour, so operators do not keep an
off-machine copy. The local anchor file also lives where a writer to the data
directory can rewrite it. What is needed is a second, small artifact that has
the same job as v2 for the whole log but fits anywhere and can be copied off the
machine cheaply.

The witness solves the **off-machine copy** problem, not localization. A witness
is one Merkle root over the witnessed range: comparing the local log with it
detects edits and truncation, but a mismatch cannot name the changed record. A
v2 anchor plus `audit-proof` localizes a record while staying local and grows by
chunk; the witness gets the root off-machine at a fixed 768 bytes. v1 anchors
store every record hash and grow linearly.

## Witness format

`velith audit-witness --data <dir> [--key <pem>] [--out <file>] [--print]
[--anchor <file>]` appends one JSON line per run. Fields are written and parsed
in the fixed order `version, kind, chain_id, seq, count, head, time, prev, root, pubkey, sig, hash`
(compact JSON; the on-disk line is then padded with trailing spaces to 768
bytes, which is valid JSON whitespace and not part of the signed canonical
form):

| Field | Type | Meaning |
| --- | --- | --- |
| `version` | number | `1`. |
| `kind` | string | `"witness"`. |
| `chain_id` | hex string (64) | Same chain id as anchors. |
| `seq` | number | Witness sequence, starting at 1, increasing by 1. |
| `count` | number | Number of audit records witnessed (or the anchored range with `--anchor`). |
| `head` | hex string (64) | Hash of record `count`; 64 zeroes when `count` is 0. |
| `time` | number | Unix time in milliseconds. |
| `prev` | hex string (64) | `hash` of the previous witness line; 64 zeroes for `seq` 1. Chains the witness ledger. |
| `root` | hex string (64) | Binary Merkle root over the record hashes of the whole witnessed range: leaf = 32-byte record hash, parent = SHA-256 over raw `left \|\| right` bytes, odd last node promoted unchanged. Same rule as v2. |
| `pubkey` | hex string (64) | Ed25519 public key. |
| `sig` | hex string (128) | Ed25519 signature over the raw bytes of the fixed-order unsigned JSON (`version`..`pubkey`). |
| `hash` | hex string (64) | SHA-256 of the fixed-order JSON including `sig`. The next witness stores this in `prev`. |

Key resolution matches `audit-anchor`: `--key <pem>`, `--anchor-key <pem>` or
`VELITH_AUDIT_ANCHOR_KEY`. The private key path and bytes are never printed,
echoed in errors or written to the audit log.

## Fixed size

The JSON line is padded with trailing spaces to **768 bytes** on disk and with
`--print`. Measured with real logs and the real CLI:

| Records | Witness line | v2 anchor (comparison) |
| --- | --- | --- |
| 1,000 | **768 bytes** | ~1.4 KB (16 chunks of 64) |
| 100,000 | **768 bytes** | 105,392 bytes (1,563 chunks) |
| 1,000,000 | **768 bytes** | ~1.05 MB (15,625 chunks) |

All three witness lines are identical in size (768 bytes, under 1 KB) because
the line stores one root, count, head and chain id instead of per-record or
per-chunk data. Padding keeps the size fixed even as `count` and `time` gain
digits.

## Usage

```sh
# Create a witness (default: append to <data>/audit-witness.jsonl; --out is the ledger target)
velith audit-witness --data .velith-chat --key /secure/audit-anchor.pem --print
velith audit-witness --data .velith-chat --key /secure/audit-anchor.pem --out /path/witness.jsonl
velith audit-witness --data .velith-chat --key /secure/audit-anchor.pem --anchor /tmp/v2-anchor.jsonl --print

# Verify the local log against the witness
velith audit-verify --data .velith-chat --witness /path/witness.jsonl --anchor-key /secure/audit-anchor.pub.pem

# Build a proof for one record against the witness root, then verify it with no local log
velith audit-proof --data .velith-chat --witness /path/witness.jsonl --record 3 --out /tmp/record-3.proof.json
velith audit-verify --witness /path/witness.jsonl --proof /tmp/record-3.proof.json --record 3 --anchor-key /secure/audit-anchor.pub.pem
```

- `--anchor <file>` limits the witnessed range to the last anchor's
  `count`/`head` and checks that the local chain id and prefix match that anchor.
  Appending refuses if the previous witness line is malformed or its
  `chain_id`, count range or `root` no longer matches the local log.
- `--out <file>` is the witness ledger target itself, not a copy. The default is
  `<data>/audit-witness.jsonl`. Appends happen under `<target>.lock` with
  `flock`.
- `--print` prints only the padded JSON line; otherwise a short summary
  (`wrote witness seq=..., count=..., root=..., bytes=768 appended to ...`) is
  printed.

## Verification and exit codes

`velith audit-verify --witness <file> [--anchor-key <pem.pub>]` checks the
witness chain and local audit chain with the existing anchor exit codes:

| Code | Name | When |
| --- | --- | --- |
| 0 | `ok` | Local chain equals the witness through its count (newer local records after the witness are allowed and noted), or a proof verifies against the witness root. |
| 1 | `local_invalid` | Local audit chain is broken or tampered. |
| 2 | `no_anchor` | Unchanged: no anchor or witness was supplied to `audit-verify --data`. |
| 3 | `truncated` | Local count is below the witness count, a shorter valid prefix replaced the log, or the audit file is missing. |
| 4 | `diverged` | Local chain id, root or head differs from the witness; proof leaf/siblings/record/count/witness seq do not verify. A witness root mismatch message says plainly that a witness alone cannot name the changed record and points to a v2 anchor plus `audit-proof` to localize it. |
| 5 | `signature` | Witness signature invalid or `--anchor-key` does not match the witness `pubkey`; same for proof verification. |
| 6 | `malformed` | Witness file missing/unreadable/empty, bad JSON or fields, wrong field order, bad line hash, broken `prev`/`seq`/`chain_id` chain, or malformed proof. |

## Witness inclusion proofs

`velith audit-proof --data <dir> --witness <file> --record N
[--anchor-key <pem.pub>] [--out <file>]` prints one JSON proof:

```json
{"version":1,"kind":"witness","record":N,"leaf":"<64 hex>","count":C,"siblings":["..."],"root":"<64 hex>","witness_seq":S}
```

`velith audit-verify --witness <file> --proof <file> --record N
[--anchor-key <pem.pub>]` verifies the proof **with no local log at all**. It
validates the witness chain/signature, proof fields, requested record number,
witness sequence, count and root recomputation using the same binary Merkle
rule (odd last promoted unchanged). Tampered leaf or sibling hashes, a wrong
record number, wrong `witness_seq`/count and wrong key are refused; malformed
proofs exit 6. Siblings contain only hashes on the needed path, never other
record hashes or the full hash list.

## Server integration

| Flag | Env | Default | Meaning |
| --- | --- | --- | --- |
| `--audit-witness-dir <dir>` | `VELITH_AUDIT_WITNESS_DIR` | empty (off) | Directory for `<dir>/audit-witness.jsonl`; when set, one witness line is appended after each anchor the server writes. |
| `--audit-witness-key <pem>` | `VELITH_AUDIT_WITNESS_KEY` | empty | Ed25519 private key for witnesses; falls back to the anchor key (`--audit-anchor-key` / `--anchor-key` / env). |

- The server writes witnesses only when it writes an anchor (audit write count
  reaching `--audit-anchor-every`); there is no startup witness without an
  anchor write. The witness is written after the anchor and uses the same
  hashes/range as that anchor.
- `/healthz` adds `audit_last_witness_time` (Unix ms of the last valid witness,
  0 when none) and `audit_last_witness_bytes` (byte length of the last valid
  witness line, 0 when none; 768 when present). Existing anchor fields
  (`audit_anchors`, `audit_last_anchor_seq`, `audit_last_anchor_time`,
  `audit_last_anchor_format`, `audit_last_anchor_bytes`) remain.
- The witness chain stays valid when anchors are v1, v2 or mixed: witness
  `prev`/`seq` chain independently of anchor format, and the witness `root`
  uses the same binary Merkle rule as v2.
- A missing or unreadable witness key logs once and turns witnessing off
  without stopping anchoring or serving. Appending refuses if the previous
  witness does not match the local log.

## Deploy guidance and limits

A concrete cron line and short script that copies the newest witness line
off-machine (append to a git witness repository or mail it) is in
`docs/deploy.html`; for example:

```sh
*/10 * * * * /etc/velith/copy-witness.sh >> /var/log/velith-copy-witness.log 2>&1
```

where `copy-witness.sh` tails the newest line from
`<witness-dir>/audit-witness.jsonl`, appends it to a git repository outside the
server's write scope, commits and pushes (or mails the line). A systemd timer
(`OnCalendar=*:0/10`, `Persistent=true`, `Type=oneshot`) is equivalent.

Honest limits:

- A witness proves the log **as of the time it was made**. It says nothing
  about records written after it unless a newer witness exists.
- Only an **off-machine copy** defeats someone who can rewrite the data
  directory (and therefore the local witness file). A witness holder can withhold it; absence of a newer line is not proof of no change.
- A witness **cannot localize** the changed record: it is one root. For that,
  use a local v2 anchor and `velith audit-proof`; v1 can name the exact record
  but grows linearly. The v2 anchor solves both localization and (while local)
  verification but grows by chunk.
- Merkle leaves are local record hashes; a proof does not make record content
  independently truthful.
- No built-in remote upload, witness service, timer anchor in the server, key
  rotation or multi-host sharing; the audit log still keeps one `.1` rotation.
- The witness key defaults to the anchor key; anyone who can read the key can
  forge witnesses. Keep it off the server or sign on a separate machine for
  stronger separation.

## Tests

`scripts/test_anchor.mjs` extends the v0.59/v0.60 checks (all 178 retained) with
witness cases: fixed field order and shape, root equal to the log, `prev`
chaining and broken chain, malformed lines, wrong key and bad signature, first/
middle/last record edit divergence, prefix truncation and shorter prefix,
deleted audit file, inclusion proofs for first/middle/last and one leaf, odd
leaf counts, tampered proof/wrong record/wrong key, proof verify with no local
log, mixed v1/v2 anchors with witnesses, the 1,000/100,000/1,000,000 fixed-size
measurement (768/768/768 bytes), and the server writing one witness per anchor
with `/healthz` witness fields moving for v1 and v2 servers. The shared
documented count source is `scripts/doc_counts.mjs`; `scripts/check_site.mjs`
fails when a rendered page names a stale `test:suite` count or says "all record
hashes" outside clear v1-history wording.
