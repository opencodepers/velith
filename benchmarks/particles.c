// Graphics-shaped benchmark: update 12,000 particles for 60 steps, 3 passes.
#include <stdio.h>
#include <stdlib.h>

int main(void) {
    const int n = 12000, steps = 60, reps = 3;
    double *x = malloc((size_t)n * sizeof(double));
    double *y = malloc((size_t)n * sizeof(double));
    double *vx = malloc((size_t)n * sizeof(double));
    double *vy = malloc((size_t)n * sizeof(double));
    if (!x || !y || !vx || !vy) return 1;
    for (int i = 0; i < n; i++) {
        x[i] = (double)((i * 37) % 640) + 0.5;
        y[i] = (double)((i * 53) % 360) + 0.5;
        vx[i] = (double)((i % 7) - 3) * 0.05;
        vy[i] = (double)((i % 5) - 2) * 0.05;
    }
    long long checksum = 0;
    for (int rep = 0; rep < reps; rep++) {
        for (int step = 0; step < steps; step++) {
            long long total = 0;
            for (int i = 0; i < n; i++) {
                double px = x[i];
                double py = y[i];
                double ux = vx[i] * 0.985 + (py - 180.0) * 0.0006 + (double)((i % 13) - 6) * 0.002;
                double uy = vy[i] * 0.985 - (px - 320.0) * 0.0006 + (double)((i % 11) - 5) * 0.002;
                px = px + ux;
                py = py + uy;
                if (px < 0.0) px = px + 640.0;
                if (px >= 640.0) px = px - 640.0;
                if (py < 0.0) py = py + 360.0;
                if (py >= 360.0) py = py - 360.0;
                x[i] = px;
                y[i] = py;
                vx[i] = ux;
                vy[i] = uy;
                total = total + (long long)(px * 10.0) + (long long)(py * 10.0);
            }
            checksum = (checksum + total % 1000000007LL) % 1000000007LL;
        }
    }
    printf("particles n=12000 steps=60 reps=3 checksum=%lld\n", checksum);
    free(x);
    free(y);
    free(vx);
    free(vy);
    return 0;
}
