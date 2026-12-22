// Dense float matrix multiply: C[i][j] = sum_k A[i][k] * B[k][j], 3 passes.
#include <stdio.h>
#include <stdlib.h>

int main(void) {
    const int n = 320;
    const int reps = 3;
    size_t cells = (size_t)n * (size_t)n;
    double *a = malloc(cells * sizeof(double));
    double *b = malloc(cells * sizeof(double));
    if (!a || !b) return 1;
    for (int init = 0; init < (int)cells; init++) {
        a[init] = (double)(init % 17) * 0.25 + 1.0;
        b[init] = (double)(init % 13) * 0.5 - 0.25;
    }
    long long acc = 0;
    for (int rep = 0; rep < reps; rep++) {
        for (int i = 0; i < n; i++) {
            for (int j = 0; j < n; j++) {
                double sum = 0.0;
                for (int k = 0; k < n; k++) {
                    sum += a[(size_t)i * n + k] * b[(size_t)k * n + j];
                }
                acc = (acc + (long long)(sum * 10.0)) % 1000000007LL;
            }
        }
    }
    printf("matmul n=%d reps=%d checksum=%lld\n", n, reps, acc);
    free(a);
    free(b);
    return 0;
}
