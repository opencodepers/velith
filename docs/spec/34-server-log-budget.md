# 34. Server-enforced chat-log budget, retention and shared needed rule (v0.58.0)

Status: implemented in v0.58.0. Decisions: D-0107 (server-enforced total
budget, retention, bounded prune and health fields), D-0108 (one Velith rule
shared with `velith chat-gc` and checked by fixtures). Tests:
`scripts/test_budget.mjs` (`npm --prefix compiler run test:budget`, in
`npm test`, **88 checks**); `scripts/test_rotation.mjs` remains **35 checks**.

## What changes

v0.57.0 added rotation and `velith chat-gc`, but the server itself did not
enforce a total size or age policy. v0.58.0 makes the server keep its own disk
bounded without an operator remembering to run gc, using the same "is this
rotation needed" rule as gc.

### Single source of truth for the needed rule

`examples/chat-server/chatlog.vel` is the single source of truth for the rule:
a rotated `chat-log.<n>.jsonl` is **needed** when replaying all other files
(active `chat-log.jsonl` plus the remaining rotations) changes the canonical
result: sorted room names, sorted names, and each room's last 200 live messages
in `seq` order. Replay order mirrors the server: active file first, then
rotations from newest number to oldest, and lines inside each file from last to
first. `delete` ids and `delete_user` records seen in newer files apply to
older message records, so deletes stay in force across rotation boundaries.
Message records still contribute their room and user name even when the message
is deleted or outside the 200 window, matching server replay.

The chat server calls `chatlog::needed_flags` before every removal. The
TypeScript command `velith chat-gc` (`compiler/src/chat_gc.ts`) mirrors the
same rule; it is not a second independent policy. `scripts/test_budget.mjs`
compiles `examples/chat-server/chatlog.vel` into a native probe and checks it
against the TypeScript implementation and expected answers on **8 crafted
fixture cases**: no deletes, delete before the boundary, delete after the
boundary, delete spanning the boundary, many rooms, room rename, name change
only, and a rotation with zero live records. Each case checks TypeScript,
Velith and agreement.

### Server budget flags

- `--log-max-total-bytes <n>` (env `VELITH_LOG_MAX_TOTAL_BYTES`, default
  `536870912` = 512 MiB) is the budget for **all** `chat-log*.jsonl` files in
  the data directory: active `chat-log.jsonl` plus every
  `chat-log.<n>.jsonl` rotation. `0` turns the byte budget off (documented
  way to disable it); compile the flag with `--log-max-total-bytes 0`.
  Invalid or negative values fall back to the default. `velith chat-gc`
  accepts the same rule as `--max-total-bytes N`, counting the active file.
- `--log-retain-days <n>` (env `VELITH_LOG_RETAIN_DAYS`, default `0` = off)
  drops rotations whose **newest record `time`** (milliseconds in the log) is
  older than N days, and only when they are not needed. `0` disables
  retention. Invalid or negative values fall back to `0`.
- `--log-max-bytes` (default 8 MiB, v0.57) stays the active-file rotation
  size.

A rotation file's size is its byte length; the server uses the real file
lengths it reads. The active file is included in every total and is never
deleted or edited.

### When the server prunes

- **After each rotation** inside `append_chat_record`, after the log lock is
  released, the server runs one prune pass with trigger `rotation`.
- **On the serve tick**: both the plain and TLS loops register
  `s.on_tick(1000, chat_log_gc_handler)`. The handler runs at most every
  30 s (first tick after start runs immediately, then waits 30 s). This is the
  same tick mechanism as the mail and bus ticks.
- **One pass**: while over budget (or retention is on), the server computes
  total bytes and needed flags, then removes the **oldest** rotation that is
  NOT needed and, when retention is on, whose newest record is old enough.
  It recomputes after each removal and stops when:
  - total bytes are within budget (or budget is disabled and no old unneeded
    rotation remains),
  - no rotation remains,
  - nothing more can be removed (needed or recent rotations only), or
  - **8 rotation files** were removed in that pass (per-run bound so a tick
    does not stall the loop).
  `scripts/test_budget.mjs` exercises multi-removal passes and retention-only
  passes.
- **Removal logging and audit**: every removed rotation prints
  `chat server: chat log gc removed <path> (<bytes> bytes, reason=<budget|retention>)`
  and writes its own audit entry with event `chat_log_gc`, actor `system`,
  target `<path>`, detail
  `removed=true bytes=<n> reason=<budget|retention> trigger=<rotation|tick>`.
  The audit hash chain covers these entries like other events.
  The removed byte count is the file's real byte length.
- **Refusing a needed rotation**: if the oldest candidate is needed, the
  server logs
  `chat server: chat log gc refused needed rotation <path> (<bytes> bytes)`
  **once per process** for that rotation name (tracked in memory), not every
  tick. It never removes it. The current retention age of a needed rotation
  does not override this.
- **If the budget still cannot be met** (for example all rotations are
  needed, or the active file alone is over budget), the server prints
  `chat server: chat log budget exceeded: <total> bytes > <budget> bytes (removed <n> rotation(s), stopped: <reason>)`
  and keeps serving. It never drops a message or deletes a needed rotation to
  satisfy the budget. A real server can therefore be over budget temporarily;
  `/healthz` exposes this.
- **Two processes**: pruning takes `chat-log.gc.lock` with
  `io::lock_file(path, 0)` (non-blocking). If another process holds it, the
  caller skips silently and does not log or audit. Only one process prunes at
  a time; a rotation is removed once with one audit entry. `test_budget`
  starts two real servers with the same over-budget data directory and checks
  only one prunes on the first tick.

### `/healthz` fields

| Field | Meaning |
| --- | --- |
| `chat_log_bytes` | Real total bytes of active `chat-log.jsonl` plus all `chat-log.<n>.jsonl` rotations at request time. |
| `chat_log_rotations` | Number of `chat-log.<n>.jsonl` rotation files present. |
| `chat_log_budget_bytes` | Configured `--log-max-total-bytes` value; `0` means the byte budget is disabled. |
| `chat_log_budget_ok` | `true` when the budget is disabled (`0`) or `chat_log_bytes <= chat_log_budget_bytes`; otherwise `false`. |
| `chat_log_last_gc` | JSON object: `time` (epoch ms when the last prune pass finished, 0 before any pass), `files` (rotation files removed in that pass), `bytes` (bytes removed in that pass), and `stopped` (why the pass ended: `within budget`, `disabled`, `no rotations left`, `no old unneeded rotation`, `no unneeded rotation passes retention; still over budget`, `no rotations left; still over budget`, `per-run limit 8 rotations`, `remove failed: ...`, plus `; still over budget` when the budget remains exceeded). |

Existing health fields (`pid`, `started_at`, `seq_read`, `connections`,
`bus_*`, `sessions`) stay.

### Measured numbers

- Shared rule fixtures: **8 crafted cases**, all 3 checks per case pass
  (TypeScript expected, Velith expected, both agree).
- Real server budget test (`test_budget`): `--log-max-bytes 600` and a small
  `--log-max-total-bytes` fixture budget; messages sent until the server
  pruned. The server removed **13,884 bytes in 2 unneeded rotations**, wrote
  two audit entries with those exact byte counts, kept the needed rotation and
  active file, stayed at or under budget, and kept all message `seq` values
  unique and contiguous. With a low budget that cannot be met, needed
  rotations were refused with one log line each, the exceeded warning was
  printed, and `/healthz` reported `chat_log_budget_ok: false` and a
  `still over budget` stop reason. With `--log-max-total-bytes 0
  --log-retain-days 1`, only the old unneeded rotation was removed and a
  recent unneeded rotation plus a needed old rotation were kept. Two servers
  ticking at once produced exactly two removal log lines and two audit entries,
  from one process only.
- v0.57 measurements still apply: 270 bytes per message with 170-character
  text, so 8 MiB holds about 31,000 such messages before one rotation; each
  rotation is about 8 MiB.

### Tests

`scripts/test_budget.mjs` (**88 checks**, wired as `test:budget` in
`npm test` after `test:rotation`) covers:

1. 8 shared-rule fixtures comparing `examples/chat-server/chatlog.vel` with
   `compiler/src/chat_gc.ts` (plus `velith chat-gc --max-total-bytes`
   selection and refusal).
2. Real server with small `--log-max-bytes` and small
   `--log-max-total-bytes`: concurrent senders, several rotations, total bytes
   at or under budget, only unneeded rotations removed, needed rotation 3
   kept, active file kept, no lost or duplicate `seq`, contiguous new `seq`,
   real byte counts in log and audit entries, all new `/healthz` fields, admin
   delete across a rotation boundary still removes the message after pruning
   and restart, and a pre-existing delete still applies.
3. Needed-refusal server: low budget + old needed rotations; old unneeded
   rotation removed, needed rotations refused once each even after more
   rotations, budget-exceeded warning logged, `budget_ok: false`,
   `chat_log_last_gc.stopped` says still over budget. Retention-only pass with
   budget `0`: old unneeded removed, recent unneeded kept, needed kept.
4. Two real servers with one over-budget data directory ticking at once:
   exactly one prunes, two removal lines total, two audit entries one per
   file, needed rotation and active file kept, both health endpoints report
   real bytes and `budget_ok: true`.

## Deploy safety net

The server budget is the primary bound. `docs/deploy.html` documents a
scheduled systemd timer and cron line for
`velith chat-gc --data <dir> --max-total-bytes N` as a second layer. `--max-total-bytes N` selects the oldest rotations
until active plus remaining rotations fit N bytes, keeps the active file,
never deletes needed rotations, prints real byte counts, and exits non-zero if
a selected rotation is needed. If the server tick prunes slower than messages
arrive, the budget can be exceeded temporarily; `/healthz` shows
`chat_log_budget_ok: false`, the server logs a clear warning, and the
scheduled gc reduces old history later. Writes are not blocked by the budget.

## Honest limits

- **A best-effort budget, not a hard quota.** The server never deletes the
  active file, never edits or compacts records, never deletes a needed
  rotation, and never drops messages to meet the budget. If the active file
  plus needed rotations exceed the budget, or writes outpace pruning (at most
  8 removals per pass and one tick every 30 s), `chat_log_budget_ok` is false
  and disk use stays above the budget until old rotations become unneeded or
  an operator archives them.
- **No time-based deletion of needed history.** Retention only removes old
  rotations that are not needed for the last 200 live messages; a needed old
  rotation is kept and refused.
- **gc removes whole rotations only.** Tombstones in kept rotations and space
  inside the active file are not reclaimed.
- **Single-machine locks.** `chat-log.jsonl.lock`, `chat-log.gc.lock` and the
  bus use local `flock`; do not share `--data` over NFS or across hosts.
- **Earlier limits still hold:** ordering only by log `seq`, no distributed
  presence beyond bus process files, no built-in remote audit upload (signed anchors exist since v0.59; copy them off-machine), no SMS fallback,
  no HTTP/2.
