// Naive recursive Fibonacci, 3 calls: measures function-call overhead.
#include <stdio.h>

static long long fib(int n) {
    if (n < 2) return n;
    return fib(n - 1) + fib(n - 2);
}

int main(void) {
    const int n = 38;
    const int reps = 3;
    long long total = 0;
    for (int rep = 0; rep < reps; rep++) total += fib(n);
    printf("fib n=%d reps=%d total=%lld\n", n, reps, total);
    return 0;
}
