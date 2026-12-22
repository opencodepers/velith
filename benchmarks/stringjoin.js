// Build many short strings, join them with commas, 3 passes.
const pieces = 200000;
const reps = 3;
let total = 0;
for (let rep = 0; rep < reps; rep++) {
  const parts = [];
  for (let i = 0; i < pieces; i++) parts.push("item-" + i);
  const text = parts.join(",");
  total += text.length;
}
console.log(`stringjoin pieces=${pieces * reps} length=${total}`);
