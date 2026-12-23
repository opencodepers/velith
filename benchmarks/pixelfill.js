// Graphics-shaped benchmark: fill a 320x180 RGBA source frame, then blit it
// with 2x nearest-neighbour scaling into a 640x360 destination buffer.
const sw = 320, sh = 180, dw = 640, dh = 360, reps = 12;
const src = new Uint32Array(sw * sh);
const dst = new Uint32Array(dw * dh);
let checksum = 0;
for (let rep = 0; rep < reps; rep++) {
  for (let y = 0; y < sh; y++) {
    for (let x = 0; x < sw; x++) {
      const r = (x * 7 + y * 3 + rep * 11) % 256;
      const g = (x * 2 + y * 5 + rep * 17) % 256;
      const b = (x + y * 7 + rep * 29) % 256;
      src[y * sw + x] = (r * 16777216 + g * 65536 + b * 256 + 255) >>> 0;
    }
  }
  for (let dy = 0; dy < dh; dy++) {
    const sy = Math.floor(dy / 2);
    for (let dx = 0; dx < dw; dx++) {
      const sx = Math.floor(dx / 2);
      dst[dy * dw + dx] = src[sy * sw + sx];
    }
  }
  let total = 0;
  for (let i = 0; i < dw * dh; i++) {
    total = (total + (dst[i] % 1000003)) % 1000000007;
  }
  checksum = (checksum + total + (sw * sh) % 1000) % 1000000007;
}
console.log(`pixelfill src=320x180 dst=640x360 reps=12 checksum=${checksum}`);
