# 32. Multi-process chat: shared log, file bus and honest limits (v0.56.0)

Status: implemented in v0.56.0. Decisions: D-0103 (shared append-only chat
log and migration), D-0104 (file-backed cross-process bus and health fields).
Tests: `scripts/test_cluster.mjs` (`npm --prefix compiler run test:cluster`),
33 checks with two real chat-server processes.

## What changes

Until v0.55.0 the chat server loaded history into memory, wrote
`<data>/chat-state.json` as one JSON file, and each process had its own rooms,
history and live sockets. Accounts, sessions, CSRF tokens, rate limits and
tokens were already shared files, but chat history was single-process.

v0.56.0 makes the chat server work as more than one process on one machine:

- **Append-only chat log.** `<data>/chat-log.jsonl` is the authority for rooms
  and history. Each line is one JSON record with `seq`, `room`, `user`, `text`,
  `time` and `type`. `type` is `message`, `delete`, `room` or `name`. Every
  append takes `chat-log.jsonl.lock` with `io::lock_file` (2000 ms timeout),
  reads the current maximum `seq` under that lock, assigns `seq = max + 1`,
  appends one complete line with `io::append_file`, and unlocks. Two processes
  therefore never interleave a line and never reuse a sequence number. If the
  lock is held too long, a message post gets a clear error and no broadcast;
  an admin delete answers `503`.
- **Replay on start.** A process reads the log once on start and rebuilds each
  room's last 200 messages in `seq` order. A `delete` record removes the
  message with that id; `delete_user` (accepted on replay for compatibility)
  removes all messages from that user; `room` adds a room; `name` adds a legacy
  name. A corrupt log line is skipped, logged with its line number, and does
  not stop the replay. `seq_read` is the highest valid record `seq` seen.
- **Deletion is a record.** Admin message delete finds the message id, appends
  a `delete` record whose `text` is that id, removes it from local memory and
  publishes the delete on the bus so other processes remove it too. Account
  delete appends one `delete` record for each of that account's messages in
  local history. The log stays append-only: the original message record is
  kept and a replay removes it.
- **One-time migration.** If `chat-log.jsonl` does not exist and
  `chat-state.json` does, the process takes the chat-log lock, checks again,
  imports the legacy rooms, names and history as log records (message records
  keep their old id as `seq`, so `delete message <id>` keeps working), and
  renames the temporary file into place. After that the log exists, so a
  later start ignores `chat-state.json`. The migration happens once.

## Cross-process fan-out bus

`<data>/chat-bus/` is a small file-backed bus. No Redis, no daemon and no new
threads are added.

- **Process files.** Each process locks `chat-bus/proc-<pid>.json` with
  `io::lock_file(path, 0)` and holds the lock descriptor for its whole life.
  The file stores `{"pid":N,"started":ms,"rooms":[...]}` and is rewritten when
  that process's active rooms change. The held `flock` is also the liveness
  signal: OS releases it on crash or `SIGKILL`. Each poll tick lists
  `proc-*.json`; for another file it tries `io::lock_file(path, 0)`. Success
  means the owner is dead, so it removes the file under the lock and logs
  `chat bus: pruned dead process file ...`. Failure means the owner is alive.
  The process-file cap is 64; if 64 live files already exist, bus fan-out is
  disabled with a log line and `/healthz` reports it.
- **Room files.** Each room has `chat-bus/room-<hex(room)>.log`, one JSON
  record per line with the same fields plus `origin` (the publishing pid).
  Names are hex-encoded so any room text is a safe file name. The room-file
  cap is 256; a new room beyond that is not published and logs a cap message.
- **Publish.** After a log append, the process takes `chat-bus/bus.lock` with
  `io::lock_file` (250 ms timeout) and appends the record to the room file.
  If the file is missing and the room-file cap is reached, it skips fan-out.
  The lock is released before returning. A busy bus lock skips that fan-out
  with a log line; the durable log still has the message.
- **Tail.** The existing `std/http` serve loop gets one more `on_tick(20,
  bus_tick)` handler beside the mail tick. There are no new threads. On start
  the process seeds a cursor at the current end of every existing room file,
  because history came from the log. Each tick lists room files, reads each
  one, and keeps a per-file cursor `{file, offset, first_seq}`. A new file
  starts at offset 0. It processes only complete newline-terminated records
  from `offset`, advances `offset`, and records the first record's `seq`.
  `first_seq` detects compaction: if the first `seq` changed, or the file
  became shorter than the cursor, it resets to 0 and replays the retained
  records. Own records (`origin == pid`) are applied locally already and are
  skipped. A corrupt bus line is skipped and logged
  (`chat bus: skipped corrupt line in ...`); the process keeps serving.
- **Apply.** A remote `message` inserts the message by `seq` order if that id
  is not already present, prunes to 200, and broadcasts the normal
  `{"type":"message",...}` frame to local sockets in that room. A remote
  `delete` removes the message id from local history. `room` and `name` update
  local state. Sockets and members stay local to each process.
- **Bound on a slow reader.** A room bus file is capped at 65536 bytes. When
  an append would pass the cap, the writer keeps the newest whole lines that
  fit in 32768 bytes, writes them plus the new line to a `.tmp` file under
  the bus lock, and renames it over the room file. The file can never grow
  without limit, even if one process never reads fast enough. A slow reader
  resets on the changed first `seq` and may skip old records that were
  compacted away; that is the bound. Fast readers keep receiving new records.
- **Latency.** With the 20 ms bus tick and the server's 20 ms WebSocket poll
  wait, local fan-out is normally one or two ticks. The captured two-process
  run measured a maximum of 21 ms from send on process A to receipt on
  process B (requirement: under 100 ms locally). A 20-message concurrent
  burst from both processes reached the other side complete in 40 ms with 20
  unique sequence numbers and no lost or corrupt log lines.

## Health

`GET /healthz` (plain and HTTPS) keeps `status`, `connections`, `rooms`,
`messages`, `persisted`, `accounts` and `sessions`, and adds:

| Field | Meaning |
| --- | --- |
| `pid` | OS process id from new `io::process_id()` |
| `started_at` | process start time in milliseconds since the Unix epoch |
| `seq_read` | highest chat-log / bus record `seq` this process has read |
| `connections` | live local WebSocket connections |
| `bus_enabled` | true when this process holds its bus process file |
| `bus_lock_healthy` | true when a 50 ms probe can take `chat-bus/bus.lock` |
| `bus_lock` | `"ok"`, or the lock error text when held too long |

When another process holds `bus.lock` longer than the 50 ms probe, the answer
has `"status":"degraded"`, `"bus_lock_healthy":false` and a `bus_lock` string
that says the lock timed out and names the path. The endpoint still answers
200 with the other fields, and returns to `"ok"` after the lock is released.
`io::process_id()` is a native-only `std/io` built-in (Wasm rejects it with
the usual E0401 clear-error path).

## Auth across processes

A login on process A creates a session in shared `sessions.json`, and a
WebSocket upgrade on process B with that cookie authenticates as the same
account (tested). Logout, password change, ban, account delete, 2FA state and
rate limits are shared files from earlier releases; chat rooms, history and
live fan-out now join them.

## Two-process tests (33 checks)

`scripts/test_cluster.mjs` builds one server binary and starts two real
processes on two ports against one `--data` directory. It checks:

- both `/healthz` endpoints: distinct `pid`, `started_at`, `seq_read`,
  `connections`, healthy bus lock, two process files with pid/started/rooms;
- login on A and a WebSocket with the same cookie on B;
- message from A arrives on B in under 100 ms (also under one second) and the
  sender sees one local echo; `seq_read` advances and process rooms update;
- `SIGKILL` of A: B keeps serving, A's bus process file is pruned by B, and a
  restarted A replays history with messages from both processes; a message
  after restart still fans out to B;
- two processes appending 10 messages each at once: all 20 arrive on B, the
  log has 20 unique burst sequence numbers and zero corrupt lines, and every
  log record has `seq`, `room`, `user`, `text`, `time`, `type`;
- a corrupt bus line is skipped and logged, and a later message still arrives;
- 40 large messages across four accounts keep the room bus file at or below
  65536 bytes and keep the newest record;
- a helper process holding `bus.lock` makes `/healthz` report degraded with
  the lock text; it recovers to ok after release;
- a corrupt chat-log line is skipped on restart and valid history survives.

The existing suites are updated for the log: `test_persist.mjs` now checks
`chat-log.jsonl` records, the append-only log keeping all 205 bulk messages
and replay capping at the last 200 (43 checks); `test_security.mjs` checks
admin delete as an append-only delete record (271 checks); `test_auth.mjs`
checks delete records for a deleted account (205 checks); `test_ops.mjs`
checks legacy `chat-state.json` migration and admin delete (122 checks).
`test_cluster.mjs` is wired into `npm test` and `test:cluster`.

## Honest limits

- **No ordering guarantee stronger than the log's `seq`.** The log `seq` is
  the single order. History replay and insertion use `seq` order, but live
  frames from two processes can reach a socket in a different order than the
  log `seq` when two writers race; clients must sort by `seq` if they need
  strict order. Live `{"type":"message"}` frames keep the old protocol shape
  and do not carry `seq`.
- **No distributed presence beyond the bus files.** Join/leave notices, the
  `names` list (`state.members`) and connection counts are local to each
  process. The `proc-<pid>.json` `rooms` field lists the rooms that process
  currently has local members in; it is a liveness/room hint, not a presence
  protocol. Two clients in the same room on different processes do not see
  each other's join/leave system lines.
- **Log growth is bounded by rotation, server budget/retention and gc (v0.57
  chapter 33, v0.58 chapter 34).**
  The active `chat-log.jsonl` rotates by size at `--log-max-bytes` (default
  8 MiB) to `chat-log.<n>.jsonl` under the log lock, and replay reads the
  active file plus the newest rotations, newest first, until each room has
  200 live messages. `velith chat-gc` can remove whole rotations that are not
  needed for replay; it never removes the active file, never edits records,
  and refuses rotations still needed to rebuild any room's last 200 live
  messages. Since v0.58 the server also enforces a best-effort total budget
  and optional retention by removing old unneeded rotations under
  `chat-log.gc.lock`, exposes `chat_log_*` fields in `/healthz`, and keeps
  needed rotations and the active file; disk use can still exceed the budget
  when all history must be kept or writes outpace pruning. The per-room 200
  cap is in memory and on replay, not a deletion from the log.
- **The bus is a single-machine design, not shared storage across hosts.**
  It relies on local `flock` locks, local file reads and a local directory.
  Do not put `--data` on NFS or share it between machines. Two or more
  processes on one host behind nginx work; two hosts need a real shared store
  such as a database or Redis streams (not implemented, no dependencies
  added). No Redis is used or needed on one host.
- **No sticky requirement, but no sticky-free magic either.** With nginx
  round-robin (non-sticky) HTTP requests can hit any process because sessions,
  CSRF tokens and rate limits share files; a WebSocket stays on the process
  that accepted it and messages fan out through the bus. Sticky sessions
  (`ip_hash`) are optional and reduce reconnect churn; a process death still
  drops its own sockets, and clients must reconnect and replay history.
- **Bus caps lose old data for slow readers.** Compaction keeps the newest
  records; a process that falls far behind loses compacted records. Bus
  publish failure (lock timeout or room-file cap) skips live fan-out for that
  record even though the log append succeeded; restart/replay still shows it.
- **Not HTTP/2, no multi-host presence, no cross-process system messages.**
  The poll loop remains single-threaded per process, the 64-connection cap
  applies per process, and the existing honest security limits remain: no
  built-in remote audit upload (local signed anchors exist; copy them off-machine), no SMS recovery, no HTTP/2.
