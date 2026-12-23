# 33. Log rotation, replay across rotations and chat-gc (v0.57.0)

Status: implemented in v0.57.0. Decisions: D-0105 (size rotation and
newest-first replay across rotations), D-0106 (`velith chat-gc` safe
retention). Tests: `scripts/test_rotation.mjs`
(`npm --prefix compiler run test:rotation`), 35 checks with two real chat
processes plus a gc fixture; `scripts/test_claims.mjs` 24 checks guards the
server pages, CLI help and docs against stale phrases.

## What changes

v0.56.0 made `chat-log.jsonl` the authority and the log grew forever. v0.57.0
bounds it with size rotation and a safe garbage-collection command, and states
the remaining growth plainly.

### Size rotation

- The chat server takes `--log-max-bytes <n>` (env `VELITH_LOG_MAX_BYTES`,
  default `8388608`, 8 MiB). A non-positive or unreadable value falls back to
  the default.
- `append_chat_record` still runs under `chat-log.jsonl.lock` (2000 ms
  timeout). Under that same lock it reads the active file, takes the highest
  `seq` from the active file (or from the newest rotation when the active file
  is empty or has no valid record), and builds one complete line with
  `seq = max + 1`.
- If the active file is not empty and `len(active) + len(line) >
  --log-max-bytes`, the writer picks the next free rotation number `n` (one
  more than the largest existing `chat-log.<n>.jsonl`), renames
  `chat-log.jsonl` to `chat-log.<n>.jsonl`, and appends the line to a fresh
  active `chat-log.jsonl`. If the rename itself fails, it logs
  `chat log rotation failed` and still appends to the active file, so no
  append fails because of rotation.
- Rotation and appends use one lock, so two processes never rotate at the same
  time, never reuse a `seq`, and never lose or duplicate a record. A single
  record larger than the limit starts in an empty active file and stays whole;
  the next record triggers rotation.
- The server logs `chat server: rotated chat log to <path> (<bytes> bytes)`.
  `seq_read` in `/healthz` stays the highest record sequence read.

### Replay across rotations

- On start the server lists `chat-log.<n>.jsonl` files and orders them by
  numeric `n` descending (newest rotation first). It reads the active
  `chat-log.jsonl` first, then each rotation from newest to oldest, until each
  room has its 200 live messages.
- Lines inside a file are read from last to first (newest record first).
  `delete` records add their target id to a deleted-id set before older
  message records are seen, so a delete in the active file removes a message
  from an older rotation. `delete_user` records carry a `seq` and remove only
  messages from that user with a smaller `seq`. Older message records for a
  room with 200 live messages already kept are ignored.
- `room` and `name` records update room and name lists; a room is also added
  from a kept message record. `seq_read` is the maximum valid `seq` seen.
- A corrupt line is skipped and logged as
  `skipped corrupt chat-log line <path> line <n>: <error>`, and replay
  continues with the remaining records and files.
- If `chat-log.jsonl` is absent but rotations exist, the server replays the
  rotations instead of importing legacy `chat-state.json`. Legacy migration
  runs only when neither the active log nor any rotation exists.
- The start log line names the active path, the number of rotations, records
  seen and corrupt lines skipped.

### `velith chat-gc`

Usage:

```
velith chat-gc --data <dir> [--retain-days N] [--max-bytes N] [--dry-run]
```

- The command reads the active `chat-log.jsonl` and all
  `chat-log.<n>.jsonl` rotations. It never deletes, renames or edits
  `chat-log.jsonl`.
- **Needed check.** It replays the active file plus rotations chronologically
  (oldest rotation, newer rotations, active), honouring `message`, `delete`
  and `delete_user`, keeping each room's last 200 live messages and the
  room/name lists. A rotation is *needed* when removing it and replaying the
  remaining files changes that result. Deletes that cross a rotation boundary
  therefore keep the rotation holding the delete record, and a rotation whose
  messages are older than the last 200 for every room is not needed unless it
  holds a delete or a unique room/name record.
- **Policy selection.** `--retain-days N` selects rotations whose file mtime
  is older than N days (`0` selects all rotations). `--max-bytes N` selects the
  oldest rotations until the total rotation bytes fit N bytes. With neither
  option, all rotations are selected. With both, the union is selected.
- **Output.** Dry run prints `would remove <name> (<bytes> bytes)`; a real run
  prints `removed <name> (<bytes> bytes)`. Byte counts are real
  `stat` sizes. The summary prints the number of files and bytes for removable
  and refused rotations, plus the kept active file size. A real run prints
  `removed` only after `unlink` succeeds.
- **Refusal.** A selected rotation that is still needed is never removed. The
  command prints
  `refused: <name> (<bytes> bytes) is still needed to rebuild the last 200
  live messages for a room` and exits with status `1`. Removable selections
  in the same real run are still removed. A dry run reports the same refusal
  and exits `1` without changing any file. With no options, selecting all
  rotations means gc exits `1` when any rotation is still needed; pass
  `--retain-days` or `--max-bytes` to select only policy-eligible old
  rotations.
- `--dry-run` deletes nothing and leaves file sizes and mtimes unchanged.
- If there are no rotations, gc prints a clear message and exits `0`; it
  reports the active file if present and never removes it.

### Measured growth

- Real two-process rotation run (`test_rotation.mjs`): three senders on two
  processes, 24 messages with 170-character text, `--log-max-bytes 1200`,
  five rotation files created. Measured log cost: **270 bytes per message**
  (JSON fields, user, room, time and type included).
- At 270 bytes per message, the default **8 MiB** active log holds about
  **31,000 such messages** before one rotation. Every rotation leaves about
  8 MiB of history on disk until gc removes it or an operator archives it.
- In the gc fixture, gc dry-run reported and the real run removed **9,084
  bytes** (one unneeded rotation), then refused **23,338 bytes** of still
  needed rotations and exited non-zero. The active file stayed untouched.
- These numbers depend on message length, room/user names and record types;
  they are measurements, not guarantees.

### Tests

`scripts/test_rotation.mjs` (35 checks): two real processes with
`--log-max-bytes 1200` and concurrent appends from three senders; 24 unique
positive `seq` values, 24 unique texts, no corrupt line, at least three
rotation files, active file within the limit, measured bytes per message;
SIGKILL and restart reproduces all 24 messages in `seq` order across
rotations; deleting the oldest message through `/admin/messages/delete` puts
the delete record in a newer file than its target and replay removes it after
restart; gc dry-run and real run print exact file byte counts and the real run
removes only rotation 1; gc keeps the active file and needed rotations; gc
refuses with non-zero exit when selected rotations are needed in both dry-run
and real modes.

`scripts/test_claims.mjs` (24 checks): renders 14 real server pages (public,
account, 2FA setup and enrolled, passkeys, sessions, admin, audit, mailq,
suppression) and fails with the page name and phrase when any banned phrase
appears (the six banned stale phrases are listed and enforced in
`scripts/test_claims.mjs`). It also checks chat server source, CLI `--help`
and all docs HTML/spec files.

## Honest limits

- **v0.57 had no time-based expiry and no automatic byte cap in the server.**
  Rotation caps one active file; old rotations stayed until gc removed them.
  **v0.58 supersedes this with the server-enforced best-effort total budget,
  optional retention and bounded pruning in chapter 34.** The budget is not a
  hard quota: needed rotations and the active file are never deleted, and
  disk use can exceed the budget when history must be kept or writes outpace
  pruning. `velith chat-gc --max-total-bytes N` remains the scheduled safety
  net.
- **gc removes whole rotations only.** It never edits records, never compacts
  a rotation, never deletes the active file, and cannot reclaim deleted
  messages inside retained rotations (delete records are tombstones in the
  append-only log), nor rotations still needed for replay.
- **Refusal means partial work is possible.** A real gc run removes removable
  selections, refuses needed ones and exits non-zero, so callers must check
  the exit status and read the lines.
- **No multi-host sharing.** Rotation, gc and the bus use local `flock` locks
  and one local data directory. Do not use NFS or share `--data` between
  hosts.
- **Earlier limits still hold:** order is guaranteed only by the log `seq`,
  no distributed presence beyond the bus process files, no remote audit
  anchor, no SMS fallback, no HTTP/2.
