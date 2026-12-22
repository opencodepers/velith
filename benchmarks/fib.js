// Naive recursive Fibonacci, 3 calls: measures function-call overhead.
function fib(n) {
  if (n < 2) return n;
  return fib(n - 1) + fib(n - 2);
}
const n = 38;
const reps = 3;
let total = 0;
for (let rep = 0; rep < reps; rep++) total += fib(n);
console.log(`fib n=${n} reps=${reps} total=${total}`);
