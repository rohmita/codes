// Medan: satu peta ketinggian, sungai, jalan setapak, dan tempat-tempat.
import * as THREE from 'three';
import { fbm, noise, smooth, lerp, clamp, dist2 } from './util.js';

export const SIZE = 800, H = SIZE / 2, N = 241, C = SIZE / (N - 1);
export const heights = new Float32Array(N * N);
const dRiv = new Float32Array(N * N).fill(1e3), lRiv = new Float32Array(N * N), wRiv = new Float32Array(N * N);
const dPath = new Float32Array(N * N).fill(1e3);
export const mask = new Uint8Array(N * N * 4); // r rumput, g pakis, b bunga

export const P = {
  gerbang: { n: 'Gerbang Rimba', x: 110, z: 292, r: 27, h: 6.5 },
  dermaga: { n: 'Dermaga Berang', x: 80, z: 92, r: 17, misi: 1 },
  induk: { n: 'Pohon Induk', x: -138, z: 20, r: 32, misi: 2 },
  bunga: { n: 'Taman Bunga Raksasa', x: -232, z: -92, r: 34, misi: 3 },
  gua: { n: 'Gua Gema', x: -150, z: -212, r: 18, misi: 4 },
  kampung: { n: 'Kampung Rimba', x: 200, z: 142, r: 36, misi: 5 },
  lereng: { n: 'Lereng Luruh', x: 212, z: -48, r: 17, misi: 6 },
  gunung: { n: 'Pos Gunung Lumut', x: 124, z: -163, r: 18, misi: 7 },
  rawa: { n: 'Rawa Kabut', x: -78, z: 214, r: 13 },
  curug: { n: 'Curug Nadi', x: 34, z: -122, r: 9 },
  puncak: { n: 'Puncak Gunung Lumut', x: 70, z: -285, r: 11 },
};
export const RAWA = { x: -140, z: 262, r: 56, l: 2.2 };
export const CURUG = { x: 8, zTop: -156, zBot: -145, top: 44, bot: 12 };

const curve = (pts, y) => new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(p[0], y ? p[2] : 0, p[1])), false, 'centripetal');
const riverPts = [[8, -146], [-6, -122], [-26, -98], [-48, -55], [-20, -5], [34, 35], [48, 90], [10, 140], [-34, 185], [-28, 245], [14, 300], [24, 350], [24, 430]];
export const river = (() => {
  const c = curve(riverPts), n = 330, a = [], p = c.getSpacedPoints(n);
  for (let i = 0; i <= n; i++) {
    const t = i / n, q = p[Math.min(n, i + 1)], o = p[Math.max(0, i - 1)], L = dist2(q.x, q.z, o.x, o.z) || 1;
    a.push({ x: p[i].x, z: p[i].z, l: Math.max(0, 12 - 12 * Math.pow(clamp(t / 0.86), 0.85)), w: 8 + 5 * smooth(0.06, 0, t) + 6 * smooth(0.75, 1, t) + Math.sin(t * 31) * 0.8, tx: (q.x - o.x) / L, tz: (q.z - o.z) / L, t });
  }
  return a;
})();
export const brook = (() => {
  const c = curve([[40, -222], [30, -205], [16, -188], [9, -172], [8, -156]]), n = 40, p = c.getSpacedPoints(n), a = [];
  for (let i = 0; i <= n; i++) { const q = p[Math.min(n, i + 1)], o = p[Math.max(0, i - 1)], L = dist2(q.x, q.z, o.x, o.z) || 1; a.push({ x: p[i].x, z: p[i].z, l: lerp(53, 44, i / n), w: 4.2, tx: (q.x - o.x) / L, tz: (q.z - o.z) / L, t: 0 }); }
  return a;
})();
const nearRiver = (x, z) => { let b = null, d = 1e9; for (const r of river) { const e = dist2(x, z, r.x, r.z); if (e < d) { d = e; b = r; } } return b; };
export const riverAt = (x, z) => nearRiver(x, z);
export const bridges = [[-14, 163], [4, 14], [-42, -78]].map(([x, z]) => {
  const r = nearRiver(x, z), L = r.w + 13;
  return { x: r.x, z: r.z, l: r.l, nx: -r.tz, nz: r.tx, L, a: [r.x - r.tz * (L + 3), r.z + r.tx * (L + 3)], b: [r.x + r.tz * (L + 3), r.z - r.tx * (L + 3)] };
});
const [B1, B2, B3] = bridges;
const east = b => (b.a[0] > b.b[0] ? b.a : b.b), west = b => (b.a[0] > b.b[0] ? b.b : b.a);
export const trailPts = [[124, -163], [146, -196], [158, -240], [142, -292], [104, -326], [58, -322], [36, -294], [54, -274], [70, -285]];
export const pathCurves = [
  [[110, 292], [104, 236], [98, 178], [80, 92], [62, 40], east(B2)],
  [east(B2), west(B2), [-66, 14], [-138, 20]],
  [[98, 178], [150, 168], [200, 142], [226, 60], [212, -48], [182, -112], [124, -163]],
  [[-138, 20], [-182, -36], [-232, -92], [-206, -158], [-150, -212]],
  [[-150, -212], [-102, -150], west(B3), east(B3), [16, -92], [34, -122], [78, -140], [124, -163]],
  [[104, 236], [48, 204], east(B1), west(B1), [-78, 214], [-112, 130], [-138, 20]],
  trailPts,
].map(p => curve(p));

const inPlace = (x, z) => { let m = 0; for (const k in P) { const p = P[k]; m = Math.max(m, smooth(p.r + 6, p.r - 3, dist2(x, z, p.x, p.z))); } return m; };
export const barren = (x, z) => smooth(66, 48, Math.hypot((x - 262) * 0.95, z + 48)) * smooth(208, 224, x);

function natural(x, z) {
  let y = 10 + fbm(x * 0.0075, z * 0.0075) * 13 + fbm(x * 0.035 + 9, z * 0.035) * 2.4;
  const d = dist2(x, z, 70, -285), ridge = 1 - Math.abs(noise(x * 0.018 + 4, z * 0.018));
  y += 152 * Math.pow(Math.max(0, 1 - d / 195), 1.55) * (0.86 + 0.2 * ridge * smooth(10, 70, d));
  // tebing air terjun
  const pm = smooth(-150, -157, z) * smooth(74, 44, Math.abs(x - 8)) * smooth(-235, -200, z);
  y = Math.max(y, lerp(y, 45.5 + fbm(x * 0.05, z * 0.05) * 3, pm));
  // bukit gua
  const g = dist2(x, z, -168, -262); y += 44 * smooth(60, 26, g) * (0.8 + 0.3 * noise(x * 0.04, z * 0.04));
  // lereng gundul: bidang miring ke barat
  const b = barren(x, z); y = lerp(y, 11 + (x - 214) * 0.44, b);
  // dinding lembah
  const e = Math.max(Math.abs(x), -z) - 340; if (e > 0) y += smooth(0, 60, e) * (30 + 14 * noise(x * 0.02, z * 0.02));
  return lerp(y, -9, smooth(318, 382, z + noise(x * 0.02, 3) * 14));
}

export function buildHeights() {
  const stamp = (list, rad, fn) => {
    for (const s of list) {
      const i0 = Math.max(0, Math.floor((s.x - rad + H) / C)), i1 = Math.min(N - 1, Math.ceil((s.x + rad + H) / C)), j0 = Math.max(0, Math.floor((s.z - rad + H) / C)), j1 = Math.min(N - 1, Math.ceil((s.z + rad + H) / C));
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) fn(j * N + i, dist2(i * C - H, j * C - H, s.x, s.z), s);
    }
  };
  const riv = (k, d, s) => { if (d - s.w < dRiv[k]) { dRiv[k] = d - s.w; lRiv[k] = s.l; wRiv[k] = s.w; } };
  stamp(river, 46, riv); stamp(brook, 16, riv);
  for (const c of pathCurves) stamp(c.getSpacedPoints(Math.ceil(c.getLength() / 2.5)).map(p => ({ x: p.x, z: p.z })), 14, (k, d) => { if (d < dPath[k]) dPath[k] = d; });
  for (const k in P) { const p = P[k]; if (p.h == null) p.h = k === 'puncak' ? 158 : Math.max(natural(p.x, p.z), 5); }
  // jalur gunung: tanjakan merata dari pos sampai puncak
  const dT = new Float32Array(N * N).fill(1e3), hT = new Float32Array(N * N), tr = curve(trailPts), nT = 260;
  stamp(tr.getSpacedPoints(nT).map((p, i) => ({ x: p.x, z: p.z, h: lerp(P.gunung.h, P.puncak.h, i / nT) })), 13, (k, d, s) => { if (d < dT[k]) { dT[k] = d; hT[k] = s.h; } });
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const k = j * N + i, x = i * C - H, z = j * C - H;
    let y = natural(x, z);
    for (const q in P) { const p = P[q], d = dist2(x, z, p.x, p.z); if (d < p.r + 24) y = lerp(y, p.h, smooth(p.r + 24, p.r, d)); }
    if (dT[k] < 12) y = lerp(hT[k], y, smooth(3.4, 12, dT[k]));
    const rw = dist2(x, z, RAWA.x, RAWA.z);
    if (rw < RAWA.r + 26) { const inn = RAWA.l - 0.9 + fbm(x * 0.06, z * 0.06, 3) * 3.1; y = lerp(Math.max(y, RAWA.l + 1.2), Math.min(inn, RAWA.l + 0.9), smooth(RAWA.r + 12, RAWA.r - 10, rw)); }
    const d = dRiv[k];
    if (d < 38) {
      const l = lRiv[k];
      const nat = y; if (d > 0) y = lerp(l + 0.5, Math.max(y, l + 1.3), smooth(0, y - l > 12 ? 24 : 15, d));
      else y = l + 0.5 - 3.4 * smooth(0, -wRiv[k] * 0.72, d);
      y = lerp(y, Math.min(nat, y), smooth(312, 336, z));
    }
    heights[k] = y;
  }
}

/** Titik di jalur gunung pada ketinggian y. */
export const titikJalur = y => { const t = clamp((y - P.gunung.h) / (P.puncak.h - P.gunung.h)), p = curve(trailPts).getPointAt(t); return { x: p.x, z: p.z }; };

/** Tinggi tanah, persis sama dengan segitiga di layar. */
export function hAt(x, z) {
  const u = clamp((x + H) / C, 0, N - 1.001), v = clamp((z + H) / C, 0, N - 1.001), i = u | 0, j = v | 0, a = u - i, b = v - j, k = j * N + i;
  const h00 = heights[k], h10 = heights[k + 1], h01 = heights[k + N], h11 = heights[k + N + 1];
  return a + b < 1 ? h00 + (h10 - h00) * a + (h01 - h00) * b : h11 + (h01 - h11) * (1 - a) + (h10 - h11) * (1 - b);
}
export const slopeAt = (x, z) => Math.hypot(hAt(x + 2, z) - hAt(x - 2, z), hAt(x, z + 2) - hAt(x, z - 2)) / 4;
const cellK = (x, z) => clamp(Math.round((z + H) / C), 0, N - 1) * N + clamp(Math.round((x + H) / C), 0, N - 1);
export const riverD = (x, z) => dRiv[cellK(x, z)];
export const pathD = (x, z) => dPath[cellK(x, z)];
/** Permukaan air di titik ini, atau -99 bila tidak ada air. */
export function waterAt(x, z) {
  if (z > 318) return 0;
  if (dist2(x, z, RAWA.x, RAWA.z) < RAWA.r + 6) return RAWA.l;
  const k = cellK(x, z); return dRiv[k] < 1.5 ? lRiv[k] : -99;
}
export { inPlace };

const c1 = new THREE.Color(), c2 = new THREE.Color();
const mix = (a, b, t) => c1.set(a).lerp(c2.set(b), clamp(t));
export function buildTerrain(mat) {
  const col = new Float32Array(N * N * 3), t = new THREE.Color(), A = new THREE.Color();
  const put = (hex, k) => { if (k > 0) t.lerp(A.set(hex), clamp(k)); };
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const k = j * N + i, x = i * C - H, z = j * C - H, y = heights[k], s = slopeAt(x, z), n = fbm(x * 0.022, z * 0.022), m = noise(x * 0.12, z * 0.12);
    t.copy(mix('#4f9a35', '#2f7d3a', 0.5 + n * 1.2));
    put('#8cc63f', smooth(0.12, 0.5, n) * 0.65);
    put('#6f9a4a', smooth(60, 105, y)); put('#7d8f6a', smooth(105, 150, y) * 0.8);
    put('#7b7a72', smooth(0.75, 1.15, s)); put('#5f6a66', smooth(1.1, 1.8, s));
    const b = barren(x, z); put(m > 0 ? '#c9733c' : '#b9602f', b);
    const pl = inPlace(x, z), pd = dPath[k];
    put('#7fbf45', pl * 0.75);
    const d = dRiv[k]; put('#d8c08a', smooth(5.5 + m * 2, 1.5, d) * (y < 30 ? 1 : 0.3)); put('#7f8f63', smooth(-1, -5, d));
    if (z > 280) { put('#f0dca4', smooth(3.4, 1.4, y) * smooth(290, 318, z)); put('#5fae9b', smooth(-0.6, -4, y)); }
    const rw = dist2(x, z, RAWA.x, RAWA.z); if (rw < RAWA.r + 10) put('#55693a', smooth(RAWA.l + 0.9, RAWA.l - 0.4, y));
    t.offsetHSL(0, 0, m * 0.018); col.set([t.r, t.g, t.b], k * 3);
    const green = (1 - b) * (1 - smooth(0.7, 1, s)) * smooth(1.2, 4, d) * smooth(2.2, 4.6, pd) * (z > 285 ? smooth(1.6, 3.4, y) : 1) * (y < RAWA.l + 0.2 && rw < RAWA.r ? 0 : 1);
    mask[k * 4] = 255 * green * (1 - pl * 0.5) * (1 - smooth(125, 150, y));
    mask[k * 4 + 1] = 255 * green * (1 - pl) * smooth(-0.3, 0.2, n) * (1 - smooth(90, 120, y));
    mask[k * 4 + 2] = 255 * green * smooth(0.05, 0.3, fbm(x * 0.03 + 50, z * 0.03)); mask[k * 4 + 3] = 255;
  }
  const g = new THREE.Group(), K = 4, M = (N - 1) / K;
  for (let cj = 0; cj < K; cj++) for (let ci = 0; ci < K; ci++) {
    const pos = [], cc = [], idx = [];
    for (let j = 0; j <= M; j++) for (let i = 0; i <= M; i++) { const a = cj * M + j, b = ci * M + i, k = a * N + b; pos.push(b * C - H, heights[k], a * C - H); cc.push(col[k * 3], col[k * 3 + 1], col[k * 3 + 2]); }
    for (let j = 0; j < M; j++) for (let i = 0; i < M; i++) { const a = j * (M + 1) + i, b = a + 1, c = a + M + 1, d = c + 1; idx.push(a, c, b, b, c, d); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(cc, 3)); geo.setIndex(idx); geo.computeVertexNormals();
    const me = new THREE.Mesh(geo, mat); me.receiveShadow = true; g.add(me);
  }
  return g;
}
export const heightTex = () => { const t = new THREE.DataTexture(heights, N, N, THREE.RedFormat, THREE.FloatType); t.needsUpdate = true; return t; };
export const maskTex = () => { const t = new THREE.DataTexture(mask, N, N, THREE.RGBAFormat); t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t; };

/** Jalan setapak digambar di kanvas supaya tepinya halus. */
export function jalanTex() {
  const n = 2048, c = document.createElement('canvas'); c.width = c.height = n; const x = c.getContext('2d'), f = v => (v + H) / SIZE * n; x.fillStyle = '#000'; x.fillRect(0, 0, n, n); x.lineCap = x.lineJoin = 'round';
  for (const [w, a] of [[13, 0.16], [10.5, 0.2], [8, 0.3], [6, 0.5], [4, 0.7]]) { x.strokeStyle = `rgba(255,255,255,${a})`; x.lineWidth = w; for (const q of pathCurves) { x.beginPath(); q.getSpacedPoints(160).forEach((p, i) => (i ? x.lineTo(f(p.x), f(p.z)) : x.moveTo(f(p.x), f(p.z)))); x.stroke(); } }
  for (const k in P) { const p = P[k], g = x.createRadialGradient(f(p.x), f(p.z), 0, f(p.x), f(p.z), p.r * 0.42 / SIZE * n); g.addColorStop(0, 'rgba(255,255,255,.75)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(f(p.x - p.r), f(p.z - p.r), p.r * 2 / SIZE * n, p.r * 2 / SIZE * n); }
  const t = new THREE.CanvasTexture(c); t.flipY = false; t.anisotropy = 4; return t;
}
