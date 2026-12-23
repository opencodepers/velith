// `velith chat-gc`: reclaim rotated chat logs that are not needed to rebuild
// each room's last 200 live messages. The active file chat-log.jsonl is never
// removed. A rotated file is "needed" when rebuilding from the remaining files
// would change any room's last 200 live messages (or the room/name lists), so
// deletes that span a rotation boundary stay in force.
import { existsSync, readFileSync, readdirSync, statSync, unlinkSync } from "node:fs";
import { join } from "node:path";

export interface ChatGcOptions {
  dataDir: string;
  retainDays?: number;
  maxBytes?: number;
  dryRun: boolean;
}

interface RotationFile {
  n: number;
  name: string;
  path: string;
  bytes: number;
  mtimeMs: number;
}

interface LogRecord {
  seq?: unknown;
  room?: unknown;
  user?: unknown;
  text?: unknown;
  type?: unknown;
}

interface ChatMessage {
  id: number;
  from: string;
  text: string;
}

interface ReplayState {
  rooms: Set<string>;
  names: Set<string>;
  messages: Map<string, ChatMessage[]>;
  deleted: Set<number>;
}

const ROTATION_RE = /^chat-log\.(\d+)\.jsonl$/;

export function chatRotationName(n: number): string {
  return `chat-log.${n}.jsonl`;
}

function parseRecords(text: string): LogRecord[] {
  const out: LogRecord[] = [];
  for (const raw of text.split("\n")) {
    const line = raw.trim();
    if (!line) continue;
    try {
      const value = JSON.parse(line) as unknown;
      if (value !== null && typeof value === "object" && !Array.isArray(value)) {
        out.push(value as LogRecord);
      }
    } catch {
      // Corrupt lines are skipped by the server too.
    }
  }
  return out;
}

function replayFiles(files: string[]): ReplayState {
  const state: ReplayState = { rooms: new Set(), names: new Set(), messages: new Map(), deleted: new Set() };
  // files are oldest rotation to newest rotation, then active (chronological).
  for (const file of files) {
    if (!existsSync(file)) continue;
    let text = "";
    try {
      text = readFileSync(file, "utf8");
    } catch {
      continue;
    }
    for (const rec of parseRecords(text)) {
      const kind = typeof rec.type === "string" ? rec.type : "";
      const seq = typeof rec.seq === "number" ? rec.seq : 0;
      const room = typeof rec.room === "string" ? rec.room : "";
      const user = typeof rec.user === "string" ? rec.user : "";
      const body = typeof rec.text === "string" ? rec.text : "";
      if (kind === "room") {
        if (room) state.rooms.add(room);
      } else if (kind === "name") {
        if (body) state.names.add(body);
      } else if (kind === "message") {
        if (!room || seq <= 0 || state.deleted.has(seq)) continue;
        state.rooms.add(room);
        if (user) state.names.add(user);
        const list = state.messages.get(room) ?? [];
        if (!list.some((m) => m.id === seq)) {
          list.push({ id: seq, from: user, text: body });
          list.sort((a, b) => a.id - b.id);
          if (list.length > 200) list.splice(0, list.length - 200);
        }
        state.messages.set(room, list);
      } else if (kind === "delete") {
        const target = Number.parseInt(body.trim(), 10);
        if (Number.isFinite(target) && target > 0) {
          state.deleted.add(target);
          for (const [r, list] of state.messages) {
            const idx = list.findIndex((m) => m.id === target);
            if (idx >= 0) list.splice(idx, 1);
            state.messages.set(r, list);
          }
        }
      } else if (kind === "delete_user") {
        for (const [r, list] of state.messages) {
          state.messages.set(r, list.filter((m) => m.from !== body));
        }
      }
    }
  }
  return state;
}

function canonical(state: ReplayState): string {
  const rooms = [...state.rooms].sort();
  const names = [...state.names].sort();
  const messages = [...state.messages.entries()]
    .filter(([, list]) => list.length > 0)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([room, list]) => [room, list.map((m) => [m.id, m.from, m.text])]);
  return JSON.stringify({ rooms, names, messages });
}

function readRotations(dataDir: string): RotationFile[] {
  if (!existsSync(dataDir)) return [];
  const out: RotationFile[] = [];
  for (const name of readdirSync(dataDir)) {
    const match = ROTATION_RE.exec(name);
    if (!match) continue;
    const path = join(dataDir, name);
    let st;
    try {
      st = statSync(path);
    } catch {
      continue;
    }
    if (!st.isFile()) continue;
    out.push({ n: Number(match[1]), name, path, bytes: st.size, mtimeMs: st.mtimeMs });
  }
  out.sort((a, b) => a.n - b.n);
  return out;
}

export interface ChatGcResult {
  exitCode: number;
  lines: string[];
  removedFiles: string[];
  removedBytes: number;
  refusedFiles: string[];
  refusedBytes: number;
}

export function runChatGc(opts: ChatGcOptions): ChatGcResult {
  const lines: string[] = [];
  const dataDir = opts.dataDir;
  const activePath = join(dataDir, "chat-log.jsonl");
  const rotations = readRotations(dataDir);
  if (rotations.length === 0) {
    lines.push(`chat-gc: no rotated chat logs in ${dataDir}; nothing to remove`);
    if (existsSync(activePath)) {
      lines.push(`kept active chat-log.jsonl (${statSync(activePath).size} bytes)`);
    }
    return { exitCode: 0, lines, removedFiles: [], removedBytes: 0, refusedFiles: [], refusedBytes: 0 };
  }

  const activeExists = existsSync(activePath);
  const baselineFiles = [...rotations.map((r) => r.path), ...(activeExists ? [activePath] : [])];
  const baseline = canonical(replayFiles(baselineFiles));
  const needed = new Map<number, boolean>();
  for (const rot of rotations) {
    const without = baselineFiles.filter((p) => p !== rot.path);
    needed.set(rot.n, canonical(replayFiles(without)) !== baseline);
  }

  const totalRotationBytes = rotations.reduce((sum, r) => sum + r.bytes, 0);
  const requested = new Set<number>();
  if (opts.retainDays === undefined && opts.maxBytes === undefined) {
    for (const r of rotations) requested.add(r.n);
  } else {
    if (opts.retainDays !== undefined) {
      const now = Date.now();
      for (const r of rotations) {
        const ageMs = now - r.mtimeMs;
        if (opts.retainDays === 0 || ageMs > opts.retainDays * 86400000) requested.add(r.n);
      }
    }
    if (opts.maxBytes !== undefined) {
      let remaining = totalRotationBytes;
      for (const r of rotations) {
        if (remaining <= opts.maxBytes) break;
        requested.add(r.n);
        remaining -= r.bytes;
      }
    }
  }

  let wouldBytes = 0;
  let refusedBytes = 0;
  const removable: RotationFile[] = [];
  const refused: RotationFile[] = [];
  for (const rot of rotations) {
    if (!requested.has(rot.n)) continue;
    if (needed.get(rot.n)) {
      refused.push(rot);
      refusedBytes += rot.bytes;
    } else {
      removable.push(rot);
      wouldBytes += rot.bytes;
    }
  }

  const removedFiles: string[] = [];
  let removedBytes = 0;
  if (opts.dryRun) {
    for (const rot of removable) {
      lines.push(`would remove ${rot.name} (${rot.bytes} bytes)`);
    }
  } else {
    for (const rot of removable) {
      try {
        unlinkSync(rot.path);
        removedFiles.push(rot.name);
        removedBytes += rot.bytes;
        lines.push(`removed ${rot.name} (${rot.bytes} bytes)`);
      } catch (e) {
        const msg = e instanceof Error ? e.message : String(e);
        lines.push(`refused: could not remove ${rot.name}: ${msg}`);
        refused.push(rot);
        refusedBytes += rot.bytes;
      }
    }
  }
  for (const rot of refused) {
    lines.push(
      `refused: ${rot.name} (${rot.bytes} bytes) is still needed to rebuild the last 200 live messages for a room`,
    );
  }
  const keptNeeded = rotations.filter((r) => !requested.has(r.n));
  if (keptNeeded.length > 0) {
    const keptBytes = keptNeeded.reduce((sum, r) => sum + r.bytes, 0);
    lines.push(`kept ${keptNeeded.length} rotation(s) not selected by policy (${keptBytes} bytes)`);
  }
  if (activeExists) {
    lines.push(`kept active chat-log.jsonl (${statSync(activePath).size} bytes; never removed)`);
  }
  if (opts.dryRun) {
    lines.push(
      `chat-gc: dry run; would remove ${removable.length} rotation(s), ${wouldBytes} bytes; refused ${refused.length} needed rotation(s), ${refusedBytes} bytes`,
    );
  } else {
    lines.push(
      `chat-gc: removed ${removedFiles.length} rotation(s), ${removedBytes} bytes; refused ${refused.length} needed rotation(s), ${refusedBytes} bytes`,
    );
  }
  return {
    exitCode: refused.length > 0 ? 1 : 0,
    lines,
    removedFiles,
    removedBytes,
    refusedFiles: refused.map((r) => r.name),
    refusedBytes,
  };
}
