// Dense float matrix multiply: C[i][j] = sum_k A[i][k] * B[k][j], 3 passes.
const n = 320;
const reps = 3;
const cells = n * n;
const a = new Float64Array(cells);
const b = new Float64Array(cells);
for (let init = 0; init < cells; init++) {
  a[init] = (init % 17) * 0.25 + 1.0;
  b[init] = (init % 13) * 0.5 - 0.25;
}
let acc = 0;
for (let rep = 0; rep < reps; rep++) {
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      let sum = 0.0;
      for (let k = 0; k < n; k++) {
        sum += a[i * n + k] * b[k * n + j];
      }
      acc = (acc + Math.trunc(sum * 10.0)) % 1000000007;
    }
  }
}
console.log(`matmul n=${n} reps=${reps} checksum=${acc}`);
