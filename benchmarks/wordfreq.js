// Map-heavy word frequency over a generated token stream, 3 passes.
const tokens = 1000000;
const vocab = 4096;
const reps = 3;
let checksum = 0;
let unique = 0;
for (let rep = 0; rep < reps; rep++) {
  const counts = new Map();
  let x = 1 + rep;
  for (let i = 0; i < tokens; i++) {
    x = (x * 1664525 + 1013904223) % 2147483648;
    const word = "w" + (x % vocab);
    counts.set(word, (counts.get(word) || 0) + 1);
  }
  unique = counts.size;
  for (const [key, count] of counts) {
    checksum = (checksum + key.length * count) % 1000000007;
  }
}
console.log(`wordfreq tokens=${tokens * reps} unique=${unique} checksum=${checksum}`);
