// Sort generated lists of Ints with qsort, 3 passes.
#include <stdio.h>
#include <stdlib.h>

static int cmp_ll(const void *pa, const void *pb) {
    long long a = *(const long long *)pa;
    long long b = *(const long long *)pb;
    return (a > b) - (a < b);
}

int main(void) {
    const int count = 20000;
    const int reps = 3;
    long long checksum = 0;
    long long first = 0, last = 0;
    for (int rep = 0; rep < reps; rep++) {
        long long *xs = malloc((size_t)count * sizeof(long long));
        if (!xs) return 1;
        long long x = 123456789LL + rep;
        for (int i = 0; i < count; i++) {
            x = (x * 1664525LL + 1013904223LL) % 2147483648LL;
            xs[i] = x;
        }
        qsort(xs, (size_t)count, sizeof(long long), cmp_ll);
        first = xs[0];
        last = xs[count - 1];
        for (int i = 0; i < count; i++) {
            checksum = (checksum * 31 + xs[i] % 1000003LL) % 1000000007LL;
        }
        free(xs);
    }
    printf("listsort count=%d first=%lld last=%lld checksum=%lld\n", count * reps, first, last, checksum);
    return 0;
}
