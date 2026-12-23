// Penyusunan modul: menempelkan sisi ke sisi tanpa tumpang tindih. Koordinat dalam satuan sisi modul.
import { unitShape, genders, mates } from './shapes.js';

const D = Math.PI / 180;
export function world(t) {
  const us = unitShape(t.s), c = Math.cos(t.r * D), s = Math.sin(t.r * D);
  const f = ([x, y]) => [t.x + x * c - y * s, t.y + x * s + y * c];
  return { pts: us.pts.map(f), edges: us.edges.map(e => ({ p: f(e.p), q: f(e.q), mid: f(e.mid), ang: e.ang + t.r, n: [e.n[0] * c - e.n[1] * s, e.n[0] * s + e.n[1] * c] })), R: us.R };
}
const shrink = (pts, d) => { // geser tiap sudut ke dalam; dua nilai berbeda dipakai supaya sisi berimpit tetap terdeteksi
  const n = pts.length;
  return pts.map((p, i) => {
    const a = pts[(i + n - 1) % n], b = pts[(i + 1) % n];
    const n1 = nrm(a, p), n2 = nrm(p, b), k = 1 + n1[0] * n2[0] + n1[1] * n2[1];
    return [p[0] - (n1[0] + n2[0]) / k * d, p[1] - (n1[1] + n2[1]) / k * d];
  });
};
const nrm = (a, b) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(b[1] - a[1]) / l, -(b[0] - a[0]) / l]; };
const cross = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
export const inside = (p, poly) => {
  let r = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const a = poly[i], b = poly[j];
    if ((a[1] > p[1]) !== (b[1] > p[1]) && p[0] < (b[0] - a[0]) * (p[1] - a[1]) / (b[1] - a[1]) + a[0]) r = !r;
  }
  return r;
};
function overlap(A, B) {
  for (let i = 0; i < A.length; i++) for (let j = 0; j < B.length; j++) {
    const a = A[i], b = A[(i + 1) % A.length], c = B[j], d = B[(j + 1) % B.length];
    if (cross(a, b, c) * cross(a, b, d) < 0 && cross(c, d, a) * cross(c, d, b) < 0) return true;
  }
  return inside(A[0], B) || inside(B[0], A);
}
const mk = p => Math.round(p[0] * 500) + ',' + Math.round(p[1] * 500);
const near = (map, p) => { // toleran terhadap pembulatan
  const x = Math.round(p[0] * 500), y = Math.round(p[1] * 500);
  for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) { const v = map.get((x + i) + ',' + (y + j)); if (v) return v; }
};

export function analyse(tiles, cfg) {
  const W = tiles.map(world), G = tiles.map(t => genders(t.s, cfg)), map = new Map(), pairs = [], open = [];
  W.forEach((w, i) => w.edges.forEach((e, j) => { const o = near(map, e.mid); if (o) { o.mate = [i, j]; pairs.push({ a: o.i, ea: o.j, b: i, eb: j }); map.delete(mk(e.mid)); o.used = true; } else map.set(mk(e.mid), { i, j, e }); }));
  for (const o of map.values()) if (!o.used) open.push({ i: o.i, j: o.j, e: o.e, g: G[o.i][o.j] });
  return { W, G, pairs, open };
}
// Posisi bentuk s bila sisi j-nya ditempelkan ke sisi terbuka e.
export function attach(s, j, e) {
  const us = unitShape(s), eb = us.edges[j], r = (((e.ang + 180 - eb.ang) % 360) + 360) % 360, c = Math.cos(r * D), k = Math.sin(r * D);
  return { s, r, x: e.mid[0] - (eb.mid[0] * c - eb.mid[1] * k), y: e.mid[1] - (eb.mid[0] * k + eb.mid[1] * c), n: 1 };
}
// null bila tidak muat; angka = jumlah sisi yang bersentuhan
export function fits(t, tiles, cfg, an = analyse(tiles, cfg)) {
  const w = world(t), g = genders(t.s, cfg), sp = shrink(w.pts, .02);
  let c = 0;
  for (let j = 0; j < w.edges.length; j++) for (const o of an.open)
    if (Math.abs(o.e.mid[0] - w.edges[j].mid[0]) < .004 && Math.abs(o.e.mid[1] - w.edges[j].mid[1]) < .004) { if (!mates(o.g, g[j])) return null; c++; }
  for (let i = 0; i < tiles.length; i++) {
    const o = an.W[i];
    if (Math.hypot(tiles[i].x - t.x, tiles[i].y - t.y) < o.R + w.R - .02 && overlap(sp, shrink(o.pts, .05))) return null;
  }
  return c;
}
export function autoLayout({ shape, mix, count, pattern, stack }, cfg) {
  const tiles = [{ s: shape, x: 0, y: 0, r: 0, n: stack, c: 0 }];
  while (tiles.length < count) {
    const an = analyse(tiles, cfg), kinds = mix ? (tiles.length % 2 ? [mix, shape] : [shape, mix]) : [shape];
    let best = null;
    for (const s of kinds) {
      const g = genders(s, cfg), seen = new Set(), cand = [];
      for (const o of an.open) for (let j = 0; j < g.length; j++) {
        if (!mates(o.g, g[j])) continue;
        const t = attach(s, j, o.e), key = mk([t.x, t.y]) + ',' + Math.round(t.r);
        if (seen.has(key)) continue; seen.add(key);
        let c = 0; const w = world(t);
        for (const e of w.edges) for (const q of an.open) if (Math.abs(q.e.mid[0] - e.mid[0]) < .004 && Math.abs(q.e.mid[1] - e.mid[1]) < .004) c++;
        const d = pattern === 'row' ? Math.abs(t.y) * 6 + Math.abs(t.x) + (t.x < -.01 ? .3 : 0) : Math.hypot(t.x, t.y);
        cand.push({ t, v: d - c * .35 + (t.r % 180 > .1 && t.r % 180 < 179.9 ? .3 : t.r % 360 ? .02 : 0) });
      }
      cand.sort((a, b) => a.v - b.v);
      for (const c of cand) if (fits(c.t, tiles, cfg, an) != null) { best = c.t; break; }
      if (best) break;
    }
    if (!best) break;
    tiles.push({ ...best, n: stack, c: tiles.length });
  }
  // pusatkan
  let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
  for (const t of tiles) for (const p of world(t).pts) { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); }
  for (const t of tiles) { t.x -= (x0 + x1) / 2; t.y -= (y0 + y1) / 2; }
  return tiles;
}
