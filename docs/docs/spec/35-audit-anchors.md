# 35. Signed audit anchors and anchor verification (v0.59.0)

Status: **Implemented** in v0.59.0 (D-0109, D-0110).

## Problem

v0.53 added a SHA-256 hash chain to `audit.jsonl` (`prev` on every line, `hash`
over the canonical entry without `hash`, rotation carrying the last hash into
the next file). That chain detects an edited or removed entry inside the log.
It does not detect a holder who cuts off trailing entries or replaces the whole
file with an older, internally valid prefix: the shortened chain still verifies.
The audit log had no remote or signed checkpoint, so a writer to the data
directory could silently truncate history.

v0.59 adds a checkpoint layer. The existing audit record format and rotation
rules are **unchanged**. An anchor is a separate, signed statement about the
log at one moment.

## Anchor format (version 1)

One anchor is one JSON object on one line of `audit-anchors.jsonl`. Fields are
written and parsed in this fixed order (compact JSON, no spaces, same bytes on
every platform):

| Field | Type | Meaning |
| --- | --- | --- |
| `version` | number | `1`. |
| `chain_id` | hex string (64) | `sha256("velith-audit-chain-v1:" + firstAuditHash)`, or 64 zeroes for an empty log. |
| `seq` | number | Anchor sequence number, starting at 1, increasing by 1. |
| `count` | number | Number of audit records covered by this anchor. |
| `head` | hex string (64) | Hash of audit record `count`; 64 zeroes when `count` is 0. |
| `time` | number | Unix time in milliseconds. |
| `prev` | hex string (64) | `hash` of the previous anchor; 64 zeroes for `seq` 1. Chains the anchor ledger. |
| `hashes` | array of hex strings | Full ordered list of audit record hashes from record 1 through `count` (empty for `count` 0). Storing every hash lets verification name the exact differing record index. |
| `pubkey` | hex string (64) | Ed25519 public key of the signing key. |
| `sig` | hex string (128) | Ed25519 signature over the raw bytes of the fixed-order unsigned JSON (`version`..`pubkey`). |
| `hash` | hex string (64) | `sha256` hex of the fixed-order JSON including `sig`. The next anchor stores this in `prev`. |

Rules:

- The unsigned payload is exactly `{"version":...,"chain_id":...,"seq":...,"count":...,"head":...,"time":...,"prev":...,"hashes":[...],"pubkey":"..."}` in that field order. Both the Node toolchain and the Velith server sign those raw bytes with Ed25519 directly; the server-written anchors verify with the TypeScript CLI and vice versa.
- A parser rejects wrong field order, missing/extra keys, wrong types, non-hex values, `head` not equal to the last element of `hashes` (or non-zero when `count` is 0), or `hash` not equal to the computed line hash. Those are **malformed** (exit 6).
- A line that parses and has a matching `hash` but whose signature does not verify under `pubkey` (or under the supplied `--anchor-key` public key) is a **signature** failure (exit 5). A wrong public key is therefore exit 5, not malformed.
- `prev` must equal the previous line's `hash`; sequence numbers must increase by 1 from 1. A gap or altered link breaks the anchor ledger (exit 6).
- Private key bytes are never printed, echoed in errors, or written to audit or anchor files.

## CLI

### Create a checkpoint

```
velith audit-anchor --data <dir> [--key <pem>] [--out <file>] [--print]
```

- Key selection: `--key <pem>` or `--anchor-key <pem>` or `VELITH_AUDIT_ANCHOR_KEY`. The value is a PKCS#8 Ed25519 private key PEM. Missing/unreadable/invalid key fails the command and prints no key bytes.
- The command reads the local audit chain (`.1` then current), computes `chain_id`, `seq` (previous anchor `seq` + 1), `prev` (previous anchor `hash`, or zeroes), `count`, `head`, `hashes` and `time`, signs the unsigned payload and appends the line to `<data>/audit-anchors.jsonl`.
- Append is under `<data>/audit-anchors.jsonl.lock`: the CLI uses `flock -w 2` on the same lock path the Velith server uses with `io::lock_file`; if `flock` is unavailable it falls back to an exclusive lock file. The ledger file is opened append-only and never rewritten or compacted.
- `--print` prints only the JSON anchor line. Without it the command prints a short summary and where the anchor was appended. `--out <file>` also writes the exact anchor line to a separate file (an easy copy to hand to an off-machine step); it does not rewrite the ledger.
- No anchor line is written if the local audit chain is internally invalid.

### Verify against an anchor

```
velith audit-verify --data <dir> [--anchor <file>] [--anchor-key <pem.pub>]
                    [--anchor-hash <hex> --anchor-seq <N>]
```

Verification order:

1. Recompute the local audit chain from `audit.jsonl.1` then `audit.jsonl` (or `--data`). An edited entry, broken link, unreadable record or malformed audit line is `local_invalid` (exit 1), even when an anchor is supplied. A missing whole audit file when an anchor expects records is `truncated` (exit 3).
2. If neither `--anchor` nor `--anchor-hash` is given: print `verified N audit entries; hash chain intact`, print on stderr that no anchor was given and that without one only internal consistency is checked, and exit `2` (`no_anchor`). A valid local chain without an anchor is never reported as fully verified.
3. With `--anchor <file>`: parse every line, verify the file's own `prev`/`hash` chain and signatures. If the local `audit-anchors.jsonl` has newer anchors whose prefix matches the supplied file, fail `malformed` (exit 6): the supplied anchor file is missing a newer anchor tail. Otherwise compare the local chain with the last anchor in the file:
   - local chain shorter than `count` (tail removed, shorter valid prefix, whole file deleted): `truncated`, exit 3;
   - local chain at least `count` but `chain_id` or any record hash at index 1..`count` differs: `diverged`, exit 4, naming the first differing record index;
   - local chain equal to the anchor, or longer with the anchored prefix identical: OK, exit 0 (message notes newer local records after the anchor when longer).
4. With `--anchor-hash <hex> --anchor-seq <N>`: if a local anchor with matching `hash` or `head` exists, verify against that anchor as above. Otherwise treat `N` as a pasted record count and compare the local record hash at `N` and the `chain_id` with the supplied hash: match = OK (exit 0); local shorter = `truncated` (exit 3); local hash different = `diverged` (exit 4, record N); malformed hex = exit 6.
5. `--anchor-key <pem.pub>` supplies the Ed25519 public key instead of/in addition to `pubkey`; a key that does not verify gives exit 5.

### Exit codes

| Code | Name | Meaning |
| --- | --- | --- |
| 0 | `ok` | Local chain valid and equal to the anchor, or matching pasted hash, or anchored prefix matches with newer local records. |
| 1 | `local_invalid` | Local audit chain internally broken (tampered entry, broken `prev` link, unreadable records). Checked before anchor comparison. |
| 2 | `no_anchor` | Local chain valid, no anchor supplied; only internal consistency was checked. |
| 3 | `truncated` | Local chain shorter than the anchor's count, or whole audit file deleted when an anchor expects records. |
| 4 | `diverged` | Local chain is long enough but differs from the anchor at record N or in chain id. |
| 5 | `signature` | Anchor signature invalid, or `--anchor-key` public key does not match / verify the signature. |
| 6 | `malformed` | Anchor file missing/unreadable, invalid JSON or fields, bad line hash, broken anchor `prev` chain, supplied anchor tail older than local anchor ledger, or malformed anchor hash. |

## Storage, rotation and off-machine copy

- `<data>/audit-anchors.jsonl` (or `<anchor-dir>/audit-anchors.jsonl` for the server) is append-only, one JSON object per line, each anchor chained to the previous anchor by `prev`. Appends take `audit-anchors.jsonl.lock`; the ledger is never rewritten, truncated or compacted by Velith.
- Anchors are not rotated. Every anchor stores the full record hash list, so anchor line size grows linearly with the audit log size.
- **The actual fix is an off-machine copy.** A local anchor file catches a naive truncation or edit only when the attacker cannot also rewrite that file. An attacker who can write the data directory can write `audit-anchors.jsonl` there too. Copy each new anchor line somewhere the server process cannot write: a git repository (commit and push), an email, a ticket/paste, or another host with `scp`. Later verify against that copy with `--anchor <copy>` or with `--anchor-hash`/`--anchor-seq` from a pasted line. The anchor must live where the server process cannot write.
- Keeping the signing private key off the server is stronger: the server then cannot forge an anchor even locally. When the server signs its own anchors (below), the key is readable by the server process, so the off-machine copy is what limits a compromised host.
- The v0.53 audit rotation limit remains: only `audit.jsonl.1` and `audit.jsonl` are kept. An anchor cannot bring back records that no longer exist after a rotation drops older history.

## Server integration (`examples/chat-server/main.vel`)

Flags and environment:

| Flag | Env | Default | Meaning |
| --- | --- | --- | --- |
| `--audit-anchor-every <n>` | `VELITH_AUDIT_ANCHOR_EVERY` | `0` (off) | Write a signed anchor every N audit log writes. |
| `--audit-anchor-dir <dir>` | `VELITH_AUDIT_ANCHOR_DIR` | `--data` directory | Where `audit-anchors.jsonl` is appended; can be a separate directory. |
| `--audit-anchor-key <pem>` (alias `--anchor-key`) | `VELITH_AUDIT_ANCHOR_KEY` | empty | Ed25519 private key PEM used to sign server anchors. |

Behaviour:

- The audit write path increments a write counter. On each successful audit append that reaches a multiple of `n` (when `n > 0` and a key path is configured), the server reads the current chain, builds the next anchor in the same v1 format as the CLI, signs it with `sig::ed25519_sign` over the unsigned payload bytes, and appends the line under the same lock file the CLI uses. A server-written anchor verifies with `velith audit-verify`, and a CLI-written anchor is parsed and chained by the server.
- `/healthz` always adds `audit_anchors` (count of anchors in the ledger, 0 when off), `audit_last_anchor_seq` (last `seq`, 0 when none) and `audit_last_anchor_time` (Unix ms of the last anchor, 0 when none). The values move as anchors are written.
- `/admin` gains an **Audit anchor** section. It shows the last anchor (sequence, record count, head prefix, time) and its verification result. The result uses the CLI semantics: local chain equals anchor, local chain has newer records after the anchored prefix, or a failure (truncated/diverged/signature/malformed) with plain text. The section's note says the local anchor file can be rewritten by a writer to the data directory and that an off-machine copy is needed to detect tampering.
- **Unreadable key:** the server never writes an anchor with an unreadable or invalid key. The first anchor attempt logs one warning line and the server keeps serving without anchoring; later audit writes do not repeat the log.
- Anchoring happens on audit write counts only. There is no timer anchor when no audit writes occur and no built-in remote upload.

## Tests and measured results

`scripts/test_anchor.mjs` (`npm --prefix compiler run test:anchor`, wired into `npm test`) uses real files and real child/server processes, no mocks, and asserts exact exit codes:

- chain OK vs anchor equal: exit 0;
- anchor ahead of a truncated local file (tail removed): exit 3;
- local file replaced wholesale with a shorter older valid prefix: exit 3;
- one middle record edited: diverges at the right record index, exit 4;
- deleted whole audit file with an anchor: exit 3;
- anchor file with two anchors where the second is removed from the end (supplied file shorter than local ledger): anchor chain broken, exit 6;
- malformed anchor JSON: exit 6;
- wrong public key: exit 5;
- invalid signature over edited signed field: exit 5;
- `--anchor-hash` pasted mode: match exit 0, changed hash exit 4, shorter count exit 3;
- server `--audit-anchor-every 2`: anchors written on writes 2 and 4, `/healthz` `audit_anchors` 0→1→2, `audit_last_anchor_seq` 0→1→2, `audit_last_anchor_time` moves, `/admin` shows the last anchor and OK verification;
- server with a missing key: logs once, keeps serving, no anchor written.

Summary line: `anchor tests passed: 88 checks (exit codes ok=0, local_invalid=1, no_anchor=2, truncated=3, diverged=4, signature=5, malformed=6)`.

`check_site.mjs` adds a guard that `anchors.html` (and other docs) cannot claim the chain is tamper-evident against tail truncation without an anchor or off-machine copy.

## Honest limits

- **An attacker who can write the data directory can also write the anchor file there, so only an off-machine copy detects tampering.** The local anchor file on its own is not tamper-evident against tail truncation.
- Dropping a suffix of anchors from both the local ledger and the supplied anchor file leaves a valid shorter ledger; the off-machine copy is what proves a newer anchor existed.
- Every anchor stores every record hash up to `count`, so anchors grow linearly and there is no Merkle tree or compaction. No anchor rotation/compaction is implemented.
- The audit log still keeps only one `.1` rotation; older history dropped at rotation cannot be recovered by an anchor.
- The signing key is a local PEM file. No key rotation command, revocation list or hardware key support. A stolen private key can forge anchors.
- No built-in remote shipping, witness service, multi-host anchor sharing or timer-based anchoring. Operators add cron/git/`scp` etc. themselves.
- Anchoring is off by default (`--audit-anchor-every 0`).
