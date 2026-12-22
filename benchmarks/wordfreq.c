// Map-heavy word frequency over a generated token stream, 3 passes.
// Uses a small open-addressing string hash table.
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

#define CAP 16384

typedef struct {
    char *key;
    long long count;
} Slot;

static unsigned long hash_key(const char *s) {
    unsigned long h = 1469598103934665603UL;
    for (; *s; s++) {
        h ^= (unsigned char)*s;
        h *= 1099511628211UL;
    }
    return h;
}

int main(void) {
    const int tokens = 1000000;
    const int vocab = 4096;
    const int reps = 3;
    long long checksum = 0;
    int unique = 0;
    for (int rep = 0; rep < reps; rep++) {
        Slot *table = calloc(CAP, sizeof(Slot));
        if (!table) return 1;
        long long x = 1 + rep;
        char buf[32];
        for (int i = 0; i < tokens; i++) {
            x = (x * 1664525LL + 1013904223LL) % 2147483648LL;
            snprintf(buf, sizeof(buf), "w%lld", x % vocab);
            unsigned long idx = hash_key(buf) & (CAP - 1);
            while (table[idx].key && strcmp(table[idx].key, buf) != 0) {
                idx = (idx + 1) & (CAP - 1);
            }
            if (!table[idx].key) {
                size_t n = strlen(buf) + 1;
                table[idx].key = malloc(n);
                memcpy(table[idx].key, buf, n);
                table[idx].count = 0;
            }
            table[idx].count++;
        }
        unique = 0;
        for (int s = 0; s < CAP; s++) {
            if (table[s].key) {
                unique++;
                checksum = (checksum + (long long)strlen(table[s].key) * table[s].count) % 1000000007LL;
            }
        }
        for (int s = 0; s < CAP; s++) free(table[s].key);
        free(table);
    }
    printf("wordfreq tokens=%d unique=%d checksum=%lld\n", tokens * reps, unique, checksum);
    return 0;
}
