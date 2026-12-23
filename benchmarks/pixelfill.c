// Graphics-shaped benchmark: fill a 320x180 RGBA source frame, then blit it
// with 2x nearest-neighbour scaling into a 640x360 destination buffer.
#include <stdio.h>
#include <stdlib.h>

int main(void) {
    const int sw = 320, sh = 180, dw = 640, dh = 360, reps = 12;
    unsigned int *src = malloc((size_t)sw * sh * sizeof(unsigned int));
    unsigned int *dst = malloc((size_t)dw * dh * sizeof(unsigned int));
    if (!src || !dst) return 1;
    long long checksum = 0;
    for (int rep = 0; rep < reps; rep++) {
        for (int y = 0; y < sh; y++) {
            for (int x = 0; x < sw; x++) {
                unsigned int r = (unsigned int)((x * 7 + y * 3 + rep * 11) % 256);
                unsigned int g = (unsigned int)((x * 2 + y * 5 + rep * 17) % 256);
                unsigned int b = (unsigned int)((x + y * 7 + rep * 29) % 256);
                src[(size_t)y * sw + x] = r * 16777216u + g * 65536u + b * 256u + 255u;
            }
        }
        for (int dy = 0; dy < dh; dy++) {
            int sy = dy / 2;
            for (int dx = 0; dx < dw; dx++) {
                int sx = dx / 2;
                dst[(size_t)dy * dw + dx] = src[(size_t)sy * sw + sx];
            }
        }
        long long total = 0;
        for (int i = 0; i < dw * dh; i++) {
            total = (total + (long long)(dst[i] % 1000003u)) % 1000000007LL;
        }
        checksum = (checksum + total + (sw * sh) % 1000) % 1000000007LL;
    }
    printf("pixelfill src=320x180 dst=640x360 reps=12 checksum=%lld\n", checksum);
    free(src);
    free(dst);
    return 0;
}
