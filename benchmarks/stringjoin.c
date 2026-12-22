// Build many short strings, join them with commas, 3 passes.
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

int main(void) {
    const int pieces = 200000;
    const int reps = 3;
    long long total = 0;
    for (int rep = 0; rep < reps; rep++) {
        char **parts = malloc((size_t)pieces * sizeof(char *));
        if (!parts) return 1;
        for (int i = 0; i < pieces; i++) {
            char tmp[32];
            int n = snprintf(tmp, sizeof(tmp), "item-%d", i);
            parts[i] = malloc((size_t)n + 1);
            memcpy(parts[i], tmp, (size_t)n + 1);
        }
        size_t len = 0;
        for (int i = 0; i < pieces; i++) len += strlen(parts[i]) + (i > 0 ? 1 : 0);
        char *text = malloc(len + 1);
        size_t at = 0;
        for (int i = 0; i < pieces; i++) {
            if (i > 0) text[at++] = ',';
            size_t n = strlen(parts[i]);
            memcpy(text + at, parts[i], n);
            at += n;
        }
        text[at] = '\0';
        total += (long long)strlen(text);
        free(text);
        for (int i = 0; i < pieces; i++) free(parts[i]);
        free(parts);
    }
    printf("stringjoin pieces=%d length=%lld\n", pieces * reps, total);
    return 0;
}
