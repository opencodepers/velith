// Tiny measurement runner for scripts/bench.mjs.
// Runs one command, passes through its stdout, and prints wall time and peak
// child RSS (KiB) to stderr. A C runner keeps the fork baseline small (~1.5 MB).
#define _GNU_SOURCE
#include <stdio.h>
#include <stdlib.h>
#include <sys/resource.h>
#include <sys/types.h>
#include <sys/wait.h>
#include <time.h>
#include <unistd.h>

int main(int argc, char **argv) {
    if (argc < 2) return 2;
    struct timespec t0, t1;
    clock_gettime(CLOCK_MONOTONIC, &t0);
    pid_t pid = fork();
    if (pid < 0) return 3;
    if (pid == 0) {
        execvp(argv[1], &argv[1]);
        perror("execvp");
        _exit(127);
    }
    int status = 0;
    struct rusage ru;
    if (wait4(pid, &status, 0, &ru) < 0) return 4;
    clock_gettime(CLOCK_MONOTONIC, &t1);
    double ms = (double)(t1.tv_sec - t0.tv_sec) * 1000.0 + (double)(t1.tv_nsec - t0.tv_nsec) / 1000000.0;
    int rc = WIFEXITED(status) ? WEXITSTATUS(status) : -1;
    fprintf(stderr, "\nBENCH_STATS wall_ms=%.3f rss_kb=%ld rc=%d\n", ms, ru.ru_maxrss, rc);
    return rc == 0 ? 0 : 1;
}
