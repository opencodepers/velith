// Graphics-shaped benchmark: update 12,000 particles for 60 steps, 3 passes.
const n = 12000, steps = 60, reps = 3;
const x = new Float64Array(n);
const y = new Float64Array(n);
const vx = new Float64Array(n);
const vy = new Float64Array(n);
for (let i = 0; i < n; i++) {
  x[i] = ((i * 37) % 640) + 0.5;
  y[i] = ((i * 53) % 360) + 0.5;
  vx[i] = ((i % 7) - 3) * 0.05;
  vy[i] = ((i % 5) - 2) * 0.05;
}
let checksum = 0;
for (let rep = 0; rep < reps; rep++) {
  for (let step = 0; step < steps; step++) {
    let total = 0;
    for (let i = 0; i < n; i++) {
      let px = x[i];
      let py = y[i];
      const ux = vx[i] * 0.985 + (py - 180.0) * 0.0006 + ((i % 13) - 6) * 0.002;
      const uy = vy[i] * 0.985 - (px - 320.0) * 0.0006 + ((i % 11) - 5) * 0.002;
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
      total = total + Math.trunc(px * 10.0) + Math.trunc(py * 10.0);
    }
    checksum = (checksum + (total % 1000000007)) % 1000000007;
  }
}
console.log(`particles n=12000 steps=60 reps=3 checksum=${checksum}`);
