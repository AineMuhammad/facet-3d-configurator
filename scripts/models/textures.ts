import { encodePng } from "./lib/png";

/** Deterministic PRNG so regenerated textures are byte-identical. */
function mulberry32(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Tileable value noise: the lattice wraps every `period` cells. */
function tileableNoise(period: number, seed: number) {
  const rand = mulberry32(seed);
  const lattice = Array.from({ length: period * period }, rand);
  const at = (x: number, y: number) => lattice[(((y % period) + period) % period) * period + (((x % period) + period) % period)];
  const smooth = (t: number) => t * t * (3 - 2 * t);
  return (u: number, v: number) => {
    const x = u * period;
    const y = v * period;
    const xi = Math.floor(x);
    const yi = Math.floor(y);
    const fx = smooth(x - xi);
    const fy = smooth(y - yi);
    const top = at(xi, yi) * (1 - fx) + at(xi + 1, yi) * fx;
    const bottom = at(xi, yi + 1) * (1 - fx) + at(xi + 1, yi + 1) * fx;
    return top * (1 - fy) + bottom * fy;
  };
}

function heightToNormalMap(height: (u: number, v: number) => number, strength: number, size = 256) {
  const h = new Float32Array(size * size);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) h[y * size + x] = height(x / size, y / size);
  const sample = (x: number, y: number) => h[((y + size) % size) * size + ((x + size) % size)];
  const rgb = new Uint8Array(size * size * 3);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const dx = (sample(x + 1, y) - sample(x - 1, y)) * strength;
      const dy = (sample(x, y + 1) - sample(x, y - 1)) * strength;
      const len = Math.hypot(dx, dy, 1);
      const i = (y * size + x) * 3;
      rgb[i] = Math.round(((-dx / len) * 0.5 + 0.5) * 255);
      rgb[i + 1] = Math.round(((dy / len) * 0.5 + 0.5) * 255);
      rgb[i + 2] = Math.round(((1 / len) * 0.5 + 0.5) * 255);
    }
  }
  return encodePng(size, size, rgb);
}

/** Looped, nubbly bouclé fabric. */
export function boucleNormal() {
  const fine = tileableNoise(64, 11);
  const loops = tileableNoise(24, 12);
  return heightToNormalMap((u, v) => 0.55 * Math.pow(loops(u, v), 2) + 0.45 * fine(u, v), 3);
}

/** Engineered-knit stitches: columns of interlocking V shapes. */
export function knitNormal() {
  const noise = tileableNoise(32, 21);
  const cols = 48;
  const rows = 64;
  return heightToNormalMap((u, v) => {
    const cx = (u * cols) % 1;
    const cy = (v * rows) % 1;
    const leg = Math.abs(cx - 0.5) * 2; // 0 at column centre, 1 at edge
    const stitch = 1 - Math.min(1, Math.abs(cy - leg * 0.6) * 3);
    return stitch * 0.8 + noise(u, v) * 0.2;
  }, 2.5);
}

/** Pale oak with straight grain running along v. */
export function oakColor(size = 512) {
  const warp = tileableNoise(8, 31);
  const fleck = tileableNoise(128, 32);
  const rgb = new Uint8Array(size * size * 3);
  const light = [214, 178, 134];
  const dark = [184, 142, 98];
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const v = y / size;
      const rings = 0.5 + 0.5 * Math.sin((u + warp(u, v) * 0.04) * Math.PI * 2 * 14);
      const t = Math.min(1, Math.pow(rings, 4) * 0.6 + fleck(u, v) * 0.4);
      const i = (y * size + x) * 3;
      for (let c = 0; c < 3; c++) rgb[i + c] = Math.round(light[c] * (1 - t) + dark[c] * t);
    }
  }
  return encodePng(size, size, rgb);
}
