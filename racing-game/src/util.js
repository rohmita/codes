// Utilitas kecil: angka acak berbiji (agar lintasan & lalu lintas sama untuk semua pemain) dan matematika.
export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
export const lerp = (a, b, t) => a + (b - a) * t;
export const damp = (a, b, rate, dt) => lerp(a, b, 1 - Math.exp(-rate * dt));
export const mod = (a, n) => ((a % n) + n) % n;
// Selisih sudut terpendek a-b
export const angleDiff = (a, b) => mod(a - b + Math.PI, Math.PI * 2) - Math.PI;

export function fmtTime(t) {
  if (!isFinite(t)) return '--:--.--';
  const cs = Math.round(t * 100);
  const m = Math.floor(cs / 6000);
  const s = Math.floor(cs / 100) % 60;
  return `${m}:${String(s).padStart(2, '0')}.${String(cs % 100).padStart(2, '0')}`;
}

export const store = {
  get(k, fallback) {
    try {
      const v = localStorage.getItem('nusakilat.' + k);
      return v == null ? fallback : JSON.parse(v);
    } catch { return fallback; }
  },
  set(k, v) {
    try { localStorage.setItem('nusakilat.' + k, JSON.stringify(v)); } catch { /* penyimpanan tidak tersedia */ }
  },
};
