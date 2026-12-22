// Parse the generated JSON document and checksum selected fields, 3 passes.
const fs = require("fs");
const text = fs.readFileSync("benchmarks/bench_input.json", "utf8");
const reps = 3;
let checksum = 0;
let records = 0;
for (let rep = 0; rep < reps; rep++) {
  const items = JSON.parse(text);
  records = items.length;
  for (let i = 0; i < items.length; i++) {
    const item = items[i];
    checksum = (checksum + item.id + Math.trunc(item.score) + item.name.length + (item.active ? 1 : 0) + item.tags.length) % 1000000007;
  }
}
console.log(`jsonparse records=${records * reps} checksum=${checksum}`);
