// Sort generated lists of Ints with Array.prototype.sort, 3 passes.
const count = 20000;
const reps = 3;
let checksum = 0;
let first = 0;
let last = 0;
for (let rep = 0; rep < reps; rep++) {
  const xs = [];
  let x = 123456789 + rep;
  for (let i = 0; i < count; i++) {
    x = (x * 1664525 + 1013904223) % 2147483648;
    xs.push(x);
  }
  xs.sort((a, b) => a - b);
  first = xs[0];
  last = xs[count - 1];
  for (let i = 0; i < count; i++) {
    checksum = (checksum * 31 + (xs[i] % 1000003)) % 1000000007;
  }
}
console.log(`listsort count=${count * reps} first=${first} last=${last} checksum=${checksum}`);
