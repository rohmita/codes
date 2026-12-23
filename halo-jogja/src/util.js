export const PI = Math.PI, TAU = PI * 2;
export const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
export const damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt));
export const wrap = a => { a = (a + PI) % TAU; return a < 0 ? a + PI : a - PI; };
export const dampA = (a, b, k, dt) => a + wrap(b - a) * (1 - Math.exp(-k * dt));
export const hyp = (x, z) => Math.sqrt(x * x + z * z);
export function rng(s) {
  const f = () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  f.r = (a, b) => a + (b - a) * f();
  f.i = (a, b) => Math.floor(f.r(a, b + 1));
  f.pick = a => a[Math.floor(f() * a.length)];
  return f;
}
const P = new Uint8Array(512), pr = rng(77);
for (let i = 0; i < 256; i++) P[i] = P[i + 256] = pr() * 256;
const hash = (x, y, s) => P[(P[(P[x & 255] + y) & 255] + s) & 255] / 255;
/** Value noise yang berulang mulus tiap p sel. */
export function tnoise(x, y, p, s = 0) {
  const xi = Math.floor(x), yi = Math.floor(y); let fx = x - xi, fy = y - yi;
  fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy);
  const m = v => ((v % p) + p) % p, x0 = m(xi), x1 = m(xi + 1), y0 = m(yi), y1 = m(yi + 1);
  return lerp(lerp(hash(x0, y0, s), hash(x1, y0, s), fx), lerp(hash(x0, y1, s), hash(x1, y1, s), fx), fy);
}
/** fbm berulang; u,v dalam 0..1. */
export function fbm(u, v, p, o = 4, s = 0) {
  let a = .5, r = 0, n = 0;
  for (let i = 0; i < o; i++) { r += a * tnoise(u * p, v * p, p, s + i * 17); n += a; a *= .5; p *= 2; }
  return r / n;
}
