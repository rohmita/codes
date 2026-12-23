// Bentuk dasar. Setiap bentuk dibangun dari "sisi modul" berpanjang 1 satuan, sehingga
// semua bentuk bisa saling mengait: sisi mana pun selalu cocok dengan sisi lain.
// turns = sudut belok (derajat) setelah tiap sisi modul, berlawanan arah jarum jam.
const rep = (n, a) => Array.from({ length: n }, () => a).flat();
const box = (a, b) => [...rep(a - 1, 0), 90, ...rep(b - 1, 0), 90, ...rep(a - 1, 0), 90, ...rep(b - 1, 0), 90];

export const SHAPES = {
  tri: { name: 'Segitiga', turns: () => rep(3, 120) },
  sq: { name: 'Persegi', turns: () => rep(4, 90) },
  rect: { name: 'Persegi panjang', turns: s => box(s.a || 2, s.b || 1), ab: true },
  rhomb: { name: 'Belah ketupat', turns: () => [60, 120, 60, 120] },
  para: { name: 'Jajargenjang', turns: () => [0, 60, 120, 0, 60, 120] },
  trap: { name: 'Trapesium', turns: () => [0, 120, 60, 60, 120] },
  penta: { name: 'Segilima', turns: () => rep(5, 72) },
  hex: { name: 'Segienam', turns: () => rep(6, 60) },
  octa: { name: 'Segidelapan', turns: () => rep(8, 45) },
  ngon: { name: 'Segi-n', turns: s => rep(s.n || 7, 360 / (s.n || 7)), nn: [5, 16] },
  circ: { name: 'Lingkaran', turns: s => rep(s.f || 6, 360 / (s.f || 6)), round: true },
  house: { name: 'Rumah', turns: () => [90, 30, 120, 30, 90] },
  star: { name: 'Bintang', turns: () => rep(6, [-60, 120]) },
  L: { name: 'Huruf L', turns: () => [0, 90, 90, -90, 90, 90, 0, 90] },
  T: { name: 'Huruf T', turns: () => [0, 0, 90, 90, -90, 90, 90, -90, 90, 90] },
  S: { name: 'Huruf S', turns: () => [0, 90, -90, 90, 90, 0, 90, -90, 90, 90] },
  U: { name: 'Huruf U', turns: () => [0, 0, 90, 0, 90, 90, -90, -90, 90, 90, 0, 90] },
  plus: { name: 'Plus', turns: () => rep(4, [90, -90, 90]) },
};

export const shapeKey = s => s.k + (s.k === 'rect' ? `${s.a || 2}x${s.b || 1}` : s.k === 'ngon' ? s.n || 7 : s.k === 'circ' ? s.f || 6 : '');
export const shapeName = s => SHAPES[s.k].name + (s.k === 'rect' ? ` ${s.a || 2}×${s.b || 1}` : s.k === 'ngon' ? ` (${s.n || 7})` : '');

const cache = new Map();
// Titik-titik satuan (berpusat di titik berat) + data tiap sisi modul.
export function unitShape(s) {
  const key = shapeKey(s);
  if (cache.has(key)) return cache.get(key);
  const turns = SHAPES[s.k].turns(s), n = turns.length;
  let x = 0, y = 0, a = 0;
  const pts = [], ang = [];
  for (const t of turns) {
    pts.push([x, y]); ang.push(a);
    x += Math.cos(a * Math.PI / 180); y += Math.sin(a * Math.PI / 180); a += t;
  }
  let A = 0, cx = 0, cy = 0;
  pts.forEach((p, i) => { const q = pts[(i + 1) % n], c = p[0] * q[1] - q[0] * p[1]; A += c; cx += (p[0] + q[0]) * c; cy += (p[1] + q[1]) * c; });
  A /= 2; cx /= 6 * A; cy /= 6 * A;
  for (const p of pts) { p[0] -= cx; p[1] -= cy; }
  const edges = pts.map((p, i) => {
    const q = pts[(i + 1) % n], r = ang[i] * Math.PI / 180;
    return { p, q, mid: [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], ang: ang[i], u: [Math.cos(r), Math.sin(r)], n: [Math.sin(r), -Math.cos(r)], tIn: turns[(i + n - 1) % n], tOut: turns[i] };
  });
  const out = { key, pts, turns, edges, area: A, R: Math.max(...pts.map(p => Math.hypot(...p))), round: !!SHAPES[s.k].round, apo: Math.hypot(...edges[0].mid) };
  cache.set(key, out);
  return out;
}

// Peran kait tiap sisi: U = jantan + betina, M = jantan, F = betina, X = polos
export function genders(s, cfg) {
  const us = unitShape(s), key = us.key;
  if (cfg.gender === 'custom') return us.edges.map((_, i) => cfg.custom?.[key]?.[i] || 'U');
  if (cfg.gender === 'alt') return us.edges.map(e => {
    let a = Math.atan2(e.n[1], e.n[0]) * 180 / Math.PI;
    return a > -89.99 && a <= 90.01 ? 'M' : 'F';
  });
  return us.edges.map(() => 'U');
}
export const mates = (a, b) => (a === 'U' && b === 'U') || (a === 'M' && b === 'F') || (a === 'F' && b === 'M') || (a === 'X' && b === 'X');
