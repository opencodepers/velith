// Counting-allocator leak harness for the C back end (v0.17).
// Compiles generated C with VEL_COUNTING_ALLOC, links a counting allocator
// and a driver that calls the program entry repeatedly, and reports live and
// peak allocations.

import { spawnSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { findCCompiler, compileSource } from "../src/driver.ts";
import { generateC } from "../src/codegen_c.ts";
import type { ModuleLoadOptions } from "../src/modules.ts";

export interface LeakSummary {
  reps: number;
  peak_bytes: number;
  final_live_bytes: number;
  final_live_allocs: number;
  total_allocs: number;
}

export interface LeakResult {
  status: number | null;
  stdout: string;
  stderr: string;
  summary: LeakSummary;
}

function cString(s: string): string {
  let out = '"';
  for (const ch of s) {
    const code = ch.codePointAt(0)!;
    if (ch === "\\") out += "\\\\";
    else if (ch === '"') out += '\\"';
    else if (ch === "\n") out += "\\n";
    else if (ch === "\t") out += "\\t";
    else if (ch === "\r") out += "\\r";
    else if (code < 0x20 || code === 0x7f) out += "\\" + code.toString(8).padStart(3, "0");
    else out += ch;
  }
  return out + '"';
}

function harnessC(argv: string[]): string {
  const init = [...argv.map(cString), "NULL"].join(", ");
  return `#include <stdio.h>
#include <stdlib.h>
#include <stdint.h>
#include <string.h>

typedef struct { size_t size; } VelAllocHdr;
static long long live_allocs = 0;
static long long live_bytes = 0;
static long long peak_bytes = 0;
static long long total_allocs = 0;

void* vel_count_malloc(size_t n) {
    VelAllocHdr* h = (VelAllocHdr*)malloc(sizeof(VelAllocHdr) + n);
    if (!h) return NULL;
    h->size = n;
    live_allocs += 1;
    live_bytes += (long long)n;
    total_allocs += 1;
    if (live_bytes > peak_bytes) peak_bytes = live_bytes;
    return (void*)(h + 1);
}

void* vel_count_calloc(size_t n, size_t s) {
    size_t total = n * s;
    void* p = vel_count_malloc(total);
    if (p) memset(p, 0, total);
    return p;
}

void* vel_count_realloc(void* p, size_t n) {
    if (!p) return vel_count_malloc(n);
    VelAllocHdr* h = ((VelAllocHdr*)p) - 1;
    long long old = (long long)h->size;
    VelAllocHdr* nh = (VelAllocHdr*)realloc(h, sizeof(VelAllocHdr) + n);
    if (!nh) return NULL;
    nh->size = n;
    live_bytes += (long long)n - old;
    if (live_bytes > peak_bytes) peak_bytes = live_bytes;
    return (void*)(nh + 1);
}

void vel_count_free(void* p) {
    if (!p) return;
    VelAllocHdr* h = ((VelAllocHdr*)p) - 1;
    live_allocs -= 1;
    live_bytes -= (long long)h->size;
    free(h);
}

extern int vel_program_main(int argc, char** argv);
static char* g_argv[] = { ${init} };

int main(int argc, char** argv) {
    int reps = 1;
    if (argc > 1) reps = atoi(argv[1]);
    long long first_live = -1;
    long long first_bytes = -1;
    for (int r = 0; r < reps; r++) {
        int ac = (int)(sizeof(g_argv) / sizeof(g_argv[0])) - 1;
        int rc = vel_program_main(ac, g_argv);
        if (rc != 0) {
            fprintf(stderr, "PROGRAM_EXIT %d\\n", rc);
            return 10;
        }
        if (r == 0) {
            first_live = live_allocs;
            first_bytes = live_bytes;
        }
        if (live_allocs > first_live || live_bytes > first_bytes) {
            fprintf(stderr, "GROWTH iteration=%d live_allocs=%lld first_live=%lld live_bytes=%lld first_bytes=%lld\\n",
                r, live_allocs, first_live, live_bytes, first_bytes);
            return 2;
        }
    }
    fprintf(stderr, "SUMMARY {\\"reps\\":%d,\\"peak_bytes\\":%lld,\\"final_live_bytes\\":%lld,\\"final_live_allocs\\":%lld,\\"total_allocs\\":%lld}\\n",
        reps, peak_bytes, live_bytes, live_allocs, total_allocs);
    if (live_allocs != 0 || live_bytes != 0) {
        fprintf(stderr, "LEAK final_live_allocs=%lld final_live_bytes=%lld\\n", live_allocs, live_bytes);
        return 3;
    }
    return 0;
}
`;
}

export interface LeakOptions {
  name?: string;
  modules?: ModuleLoadOptions;
  /** Program arguments for the Velith entry (argv, with or without argv[0]). */
  argv?: string[];
  reps?: number;
}

export function runLeakHarness(source: string, opts: LeakOptions = {}): LeakResult {
  const name = opts.name ?? "leak.vel";
  const ir = compileSource(name, source, { modules: opts.modules });
  const cSource = generateC(ir);
  const cc = findCCompiler();
  const dir = mkdtempSync(join(tmpdir(), "velith-leak-"));
  const exe = join(dir, process.platform === "win32" ? "leak.exe" : "leak");
  try {
    const cFile = join(dir, "out.c");
    const hFile = join(dir, "harness.c");
    writeFileSync(cFile, `#define VEL_COUNTING_ALLOC 1\n#define main vel_program_main\n${cSource}`, "utf8");
    const argv = ["velith-program", ...(opts.argv ?? [])];
    writeFileSync(hFile, harnessC(argv), "utf8");
    const build = spawnSync(cc.command, [...cc.args, "-O2", "-std=c99", "-fwrapv", cFile, hFile, "-o", exe], { encoding: "utf8" });
    if (build.error) throw build.error;
    if (build.status !== 0) {
      throw new Error(`C compiler rejected leak harness:\n${build.stderr}`);
    }
    const r = spawnSync(exe, [String(opts.reps ?? 25)], { encoding: "utf8", maxBuffer: 128 * 1024 * 1024 });
    if (r.error) throw r.error;
    const lines = (r.stderr ?? "").split("\n");
    const summaryLine = lines.find((l) => l.startsWith("SUMMARY "));
    if (!summaryLine) {
      throw new Error(`leak harness produced no summary (status ${r.status}):\nstdout: ${r.stdout}\nstderr: ${r.stderr}`);
    }
    const summary = JSON.parse(summaryLine.slice("SUMMARY ".length)) as LeakSummary;
    return { status: r.status, stdout: r.stdout ?? "", stderr: r.stderr ?? "", summary };
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}
