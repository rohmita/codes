// Kota: tata letak blok, gedung, langit, laut, lampu lalu lintas, dan tabrakan statis.
// Sumbu: +X = timur, -Z = utara. Jalan berbentuk kisi 7x7 dengan jarak 60 m.
import * as THREE from 'three';
import { GB, rng, clamp, lerp, canvasTex, pick, TAU } from './util.js';

export const N = 7, STEP = 60, HALF = 180, RW = 6;               // RW = setengah lebar jalan
export const nodeX = i => -HALF + i * STEP;
export const blk = (r, c) => [-150 + 60 * c, -150 + 60 * r];
export const ISLE = { x: 345, z: 0, r: 50 };
const TYPES = [
  ['farm', 'farm2', 'zoo', 'obs', 'power', 'solar'],
  ['res', 'res', 'lab', 'office', 'office', 'water'],
  ['police', 'school', 'park', 'hq', 'tower', 'garage'],
  ['res', 'market', 'pond', 'tower', 'tower', 'paint'],
  ['paint', 'res', 'pizza', 'taxi', 'office', 'harbor'],
  ['hotel', 'hotel', 'mural', 'hotel', 'hotel', 'harbor2'],
];
export const typeAt = (r, c) => TYPES[r]?.[c];
export const DISTRICTS = [
  { n: 'Lumbung Hijau', t: x => x === 'farm' || x === 'farm2' }, { n: 'Taman Satwa', t: x => x === 'zoo' },
  { n: 'Bukit Bintang', t: x => x === 'obs' }, { n: 'Kawasan Energi', t: x => x === 'power' || x === 'solar' },
  { n: 'Kampung Pelangi', t: x => x === 'res' }, { n: 'Pusat Sains', t: x => x === 'lab' || x === 'water' },
  { n: 'Alun-Alun Nalar', t: x => x === 'hq' }, { n: 'Pusat Kota', t: x => x === 'tower' || x === 'office' },
  { n: 'Zona Sekolah', t: x => x === 'school' }, { n: 'Taman Kota', t: x => x === 'park' || x === 'pond' },
  { n: 'Pasar Hitung', t: x => x === 'market' }, { n: 'Pelabuhan Bahari', t: x => x === 'harbor' || x === 'harbor2' },
  { n: 'Pantai Neon', t: x => x === 'hotel' || x === 'mural' }, { n: 'Pos Patroli', t: x => x === 'police' },
  { n: 'Distrik Otomotif', t: x => x === 'garage' || x === 'paint' }, { n: 'Kota Tengah', t: x => x === 'pizza' || x === 'taxi' },
];
export function districtAt(x, z) {
  if (x > 290) return 'Pulau Kabut'; if (x > 204) return 'Jembatan Baja'; if (z > 186) return 'Pantai Palem';
  const c = clamp(Math.floor((x + 180) / 60), 0, 5), r = clamp(Math.floor((z + 180) / 60), 0, 5), t = TYPES[r][c];
  return DISTRICTS.find(d => d.t(t))?.n || 'Kota Nalar';
}
export const RAMPS = [
  { x: 70, z: 214, d: [1, 0] }, { x: -30, z: 226, d: [-1, 0] }, { x: -60, z: -196, d: [1, 0] }, { x: -196, z: 70, d: [0, -1] },
].map(r => ({ len: 9, w: 5, h: 2.6, ...r }));

/* ---------- Tabrakan ---------- */
const CS = 16, grid = new Map(); let boxes = [];
const ck = (a, b) => a * 1000 + b;
function reg(o, x0, z0, x1, z1) { for (let a = Math.floor(x0 / CS); a <= Math.floor(x1 / CS); a++) for (let b = Math.floor(z0 / CS); b <= Math.floor(z1 / CS); b++) { const k = ck(a, b); if (!grid.has(k)) grid.set(k, []); grid.get(k).push(o); } }
export function addBox(cx, cz, w, d, h = 20) { const o = { x0: cx - w / 2, z0: cz - d / 2, x1: cx + w / 2, z1: cz + d / 2, h }; boxes.push(o); reg(o, o.x0 - 2.5, o.z0 - 2.5, o.x1 + 2.5, o.z1 + 2.5); return o; }
export function addCirc(x, z, r, h = 5) { const o = { x, z, r, h, c: 1 }; reg(o, x - r - 2.5, z - r - 2.5, x + r + 2.5, z + r + 2.5); return o; }
const near = (x, z) => grid.get(ck(Math.floor(x / CS), Math.floor(z / CS))) || [];
/** Dorong lingkaran keluar dari benda statis. Mengembalikan normal bila menabrak. */
export function resolve(p, r, y = 0) {
  let hit = null;
  for (let k = 0; k < 2; k++) for (const o of near(p.x, p.z)) {
    if (o.off || y > o.h) continue;
    if (o.c) { const dx = p.x - o.x, dz = p.z - o.z, d = Math.hypot(dx, dz) || .001, m = r + o.r - d; if (m > 0) { hit = { x: dx / d, z: dz / d }; p.x += hit.x * m; p.z += hit.z * m; } continue; }
    const qx = clamp(p.x, o.x0, o.x1), qz = clamp(p.z, o.z0, o.z1); let dx = p.x - qx, dz = p.z - qz, d = Math.hypot(dx, dz);
    if (d >= r) continue;
    if (d > 1e-4) { hit = { x: dx / d, z: dz / d }; p.x += hit.x * (r - d); p.z += hit.z * (r - d); }
    else { const L = p.x - o.x0, R = o.x1 - p.x, T = p.z - o.z0, B = o.z1 - p.z, m = Math.min(L, R, T, B); if (m === L) { p.x = o.x0 - r; hit = { x: -1, z: 0 }; } else if (m === R) { p.x = o.x1 + r; hit = { x: 1, z: 0 }; } else if (m === T) { p.z = o.z0 - r; hit = { x: 0, z: -1 }; } else { p.z = o.z1 + r; hit = { x: 0, z: 1 }; } }
  }
  return hit;
}
export function blockedAt(x, z, y) { for (const o of near(x, z)) if (!o.off && !o.c && y < o.h && x > o.x0 - .3 && x < o.x1 + .3 && z > o.z0 - .3 && z < o.z1 + .3) return true; return false; }
export const state = { bridge: false };
export function walkable(x, z) {
  if (x > -205 && x < 204.5 && z > -205 && z < 249) return true;
  if (state.bridge && x >= 204 && x < 300 && Math.abs(z) < 5.2) return true;
  return Math.hypot(x - ISLE.x, z - ISLE.z) < ISLE.r - 1;
}
const roadD = v => { const u = ((v + HALF) % STEP + STEP) % STEP; return Math.min(u, STEP - u); };
export const onRoad = (x, z) => (Math.abs(x) <= HALF + RW && Math.abs(z) <= HALF + RW && (roadD(x) < RW || roadD(z) < RW)) || (x > 180 && x < 300 && Math.abs(z) < RW);
export function groundY(x, z) {
  let y = onRoad(x, z) ? 0 : .15;
  for (const r of RAMPS) { const dx = x - r.x, dz = z - r.z, a = dx * r.d[0] + dz * r.d[1], b = dx * -r.d[1] + dz * r.d[0]; if (a > -r.len / 2 && a < r.len / 2 && Math.abs(b) < r.w / 2) y = Math.max(y, (a / r.len + .5) * r.h); }
  return y;
}

/* ---------- Lampu lalu lintas (utara-selatan bergantian dengan timur-barat) ---------- */
export const CYCLE = 11;
export function lightAt(i, j, axis, t) { // axis 'x' (timur-barat) atau 'z'
  const T = (t + ((i + j) % 2) * CYCLE) % (CYCLE * 2), mine = axis === 'x' ? T : (T + CYCLE) % (CYCLE * 2);
  return mine < CYCLE - 3 ? 'g' : mine < CYCLE - 1 ? 'y' : 'r';
}

/* ---------- Fasad ---------- */
class QB {
  constructor() { this.p = []; this.n = []; this.u = []; this.c = []; }
  quad(a, b, c, d, n, u0, v0, u1, v1, col) { const P = [a, b, c, a, c, d], U = [[u0, v0], [u1, v0], [u1, v1], [u0, v0], [u1, v1], [u0, v1]]; for (let i = 0; i < 6; i++) { this.p.push(...P[i]); this.n.push(...n); this.u.push(...U[i]); this.c.push(col.r, col.g, col.b); } }
  build() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); return g; }
}
function facade(style) {
  const S = 1024, M = S / 8, r = rng(style.length * 77 + 5);
  const lit = []; for (let i = 0; i < 64; i++) lit.push(r() < (style === 'glass' ? .42 : .5) ? pick(['#ffd98a', '#ffe9b8', '#ffc46b', '#bfe6ff'], r) : null);
  const cell = (fn) => (x) => { for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) { x.save(); x.translate(i * M, j * M); fn(x, j * 8 + i); x.restore(); } };
  const win = { deco: [[26, 34, 76, 62]], glass: [[5, 8, 118, 104]], resi: [[18, 34, 38, 56], [72, 34, 38, 56]] }[style];
  const map = canvasTex(S, S, x => {
    x.fillStyle = '#fff'; x.fillRect(0, 0, S, S);
    cell((x, k) => {
      if (style === 'glass') { x.fillStyle = '#dfe6ec'; x.fillRect(0, 0, M, M); }
      for (const [a, b, w, h] of win) { x.fillStyle = 'rgba(40,30,60,.28)'; x.fillRect(a - 5, b - 5, w + 10, h + 10); const g = x.createLinearGradient(0, b, 0, b + h); g.addColorStop(0, style === 'glass' ? '#5d8aa8' : '#38566f'); g.addColorStop(.55, '#22374d'); g.addColorStop(1, '#1a2a3e'); x.fillStyle = g; x.fillRect(a, b, w, h); x.fillStyle = 'rgba(255,255,255,.14)'; x.beginPath(); x.moveTo(a, b + h * .7); x.lineTo(a + w * .7, b); x.lineTo(a + w * .95, b); x.lineTo(a, b + h * .95); x.fill(); x.fillStyle = 'rgba(255,255,255,.75)'; if (style !== 'glass') x.fillRect(a + w / 2 - 2, b, 4, h); }
      if (style === 'deco') { x.fillStyle = 'rgba(255,255,255,1)'; x.fillRect(12, 20, 104, 9); x.fillStyle = 'rgba(60,40,80,.3)'; x.fillRect(12, 29, 104, 4); x.fillStyle = 'rgba(60,40,80,.12)'; x.fillRect(0, 118, M, 4); }
      if (style === 'resi') { x.fillStyle = 'rgba(60,40,80,.22)'; x.fillRect(10, 100, 108, 5); for (let q = 14; q < 116; q += 9) x.fillRect(q, 100, 3, 20); x.fillRect(10, 119, 108, 4); }
      if (style === 'glass') { x.fillStyle = 'rgba(20,30,50,.35)'; x.fillRect(0, 114, M, 4); x.fillRect(62, 8, 3, 104); }
    })(x);
  }, { repeat: true });
  const em = canvasTex(S, S, x => { x.fillStyle = '#000'; x.fillRect(0, 0, S, S); cell((x, k) => { if (!lit[k]) return; for (const [a, b, w, h] of win) { x.fillStyle = lit[k]; x.globalAlpha = .55 + .45 * ((k * 37 % 10) / 10); x.fillRect(a + 1, b + 1, w - 2, h - 2); } })(x); }, { repeat: true });
  return new THREE.MeshStandardMaterial({ map, emissiveMap: em, emissive: '#ffffff', emissiveIntensity: 0, vertexColors: true, roughness: style === 'glass' ? .22 : .85, metalness: style === 'glass' ? .35 : 0, envMapIntensity: style === 'glass' ? .9 : .25 });
}
const SIGNS = ['MARKAS NALAR', 'PIZA PECAHAN', 'HOTEL PI', 'KAFE ATOM', 'BIOSKOP BINTANG', 'TOKO SIMETRI', 'HOTEL ORBIT', 'PASAR HITUNG', 'POS PATROLI', 'LAB ROBOT', 'SEMPROT WARNA', 'ARENA KILAT', 'HOTEL PRISMA', 'MENARA GRAFIK', 'SEKOLAH CERIA', 'TAKSI CERDAS'];
const SIGNC = ['#ffb02e', '#ff5a5f', '#ff7ab8', '#2ee6d6', '#ffd23e', '#ff8a5c', '#6fb6ff', '#ffb02e', '#6fb6ff', '#2ee6d6', '#ff7ab8', '#ff5a5f', '#2ee6d6', '#ffd23e', '#8fe388', '#ffd23e'];
const BILL = [['7 × 8 = 56', 'Ingat: lima, enam, tujuh, delapan!', '#ff5a5f'], ['¾ = 0,75 = 75%', 'Tiga wajah, satu nilai', '#12a79d'], ['8 MENIT', 'Lama cahaya Matahari sampai ke Bumi', '#2b2350'], ['180°', 'Jumlah semua sudut segitiga', '#ffb02e'], ['1 JAM = 3.600 DETIK', '60 × 60, coba hitung sendiri', '#2f7de1'], ['SEGITIGA ITU KUAT', 'Cari segitiga di setiap jembatan', '#ff7a1a'], ['SABUK PENGAMAN', 'Mobil berhenti, tubuhmu masih melaju', '#7a4fd0'], ['1 km = 1.000 m', 'Berapa langkahmu hari ini?', '#0f8a80']];

export function buildWorld(scene, Q) {
  boxes = []; grid.clear();
  const R = rng(2024), W = {}; const S = new GB(), F = { deco: new QB(), glass: new QB(), resi: new QB() }, neon = new GB(), sign = new QB(), bill = new QB(), marks = new GB();
  const palms = [], trees = [], lamps = [], bushes = [];
  const col = new THREE.Color(), white = new THREE.Color('#fff');
  // Dinding dengan jendela; ukuran dibulatkan ke modul agar jendela tak terpotong
  const wall = (style, x, z, w, d, y0, h, c, roof = null) => {
    const f = F[style], mw = 3.3, mh = 3.5; col.set(c); const x0 = x - w / 2, x1 = x + w / 2, z0 = z - d / 2, z1 = z + d / 2, y1 = y0 + h, nw = Math.max(1, Math.round(w / mw)) / 8, nd = Math.max(1, Math.round(d / mw)) / 8, nh = Math.max(1, Math.round(h / mh)) / 8, o = Math.floor(R() * 8) / 8, v = Math.floor(R() * 8) / 8;
    f.quad([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], [0, 0, 1], o, v, o + nw, v + nh, col); f.quad([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], [0, 0, -1], o, v, o + nw, v + nh, col);
    f.quad([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [1, 0, 0], o, v, o + nd, v + nh, col); f.quad([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], [-1, 0, 0], o, v, o + nd, v + nh, col);
    S.box(w + .5, .5, d + .5, roof || c, x, y1 + .2, z);
  };
  const FACE = { s: [0, 1], n: [0, -1], e: [1, 0], w: [-1, 0] };
  const signAt = (i, x, y, z, w, face = 's') => { const h = w / 4, [fx, fz] = FACE[face], tx = fz, tz = -fx, u = (i % 2) / 2, v = 1 - (Math.floor(i / 2) + 1) / 8, a = (s, t) => [x + tx * s * w / 2, y + t * h / 2, z + tz * s * w / 2]; sign.quad(a(-1, -1), a(1, -1), a(1, 1), a(-1, 1), [fx, 0, fz], u, v, u + .5, v + .125, white); };
  const billAt = (i, x, z, face, y = 7) => { const w = 11, h = 5.5, [fx, fz] = FACE[face], tx = fz, tz = -fx, u = (i % 2) / 2, v = 1 - (Math.floor(i / 2) + 1) / 4, a = (s, t) => [x + tx * s * w / 2 + fx * .28, y + t * h / 2, z + tz * s * w / 2 + fz * .28]; bill.quad(a(-1, -1), a(1, -1), a(1, 1), a(-1, 1), [fx, 0, fz], u, v, u + .5, v + .25, white); S.box(fx ? .5 : w + .5, h + .5, fx ? w + .5 : .5, '#241a40', x, y, z); for (const s of [-3.5, 3.5]) S.box(.4, y, .4, '#4b4460', x + tx * s, y / 2, z + tz * s), addCirc(x + tx * s, z + tz * s, .3); };
  const shopFront = (x, z, w, c, face = 's') => { const [fx, fz] = FACE[face]; const n = Math.max(1, Math.round(w / 4)); for (let i = 0; i < n; i++) { const o = (i - (n - 1) / 2) * (w / n), px = x + fz * o, pz = z - fx * o; S.box(fx ? .12 : w / n - .7, 2.5, fx ? w / n - .7 : .12, '#22374d', px, 1.6, pz); for (let k = 0; k < 4; k++) S.box(fx ? 1.5 : w / n / 4, .12, fx ? w / n / 4 : 1.5, k % 2 ? '#fff6e6' : c, px + fx * .7 + fz * (k - 1.5) * w / n / 4, 3.3, pz + fz * .7 - fx * (k - 1.5) * w / n / 4, fz * .3, 0, -fx * .3); } };
  const PASTEL = ['#ffb3a7', '#ffd6a5', '#fff0d9', '#a8e6dc', '#bfe3ff', '#f7b9d4', '#ffe08a', '#d5c8ff'];
  const hotel = (cx, cz, w, d, h, c, si, nc) => {
    wall('deco', cx, cz, w, d, 0, h, c, '#fff6e6'); addBox(cx, cz, w, d, h);
    wall('deco', cx, cz + d * .06, w * .42, d * .9, h, 5, c, '#fff6e6'); S.box(1.4, h + 9, 2.4, '#fff6e6', cx, (h + 9) / 2, cz + d / 2);
    for (const s of [-1, 1]) neon.box(.22, h + 8, .22, nc, cx + s * .8, (h + 8) / 2 + .5, cz + d / 2 + 1.25); neon.box(w + .8, .2, .2, nc, cx, h + .3, cz + d / 2 + .4); neon.box(w + .8, .2, .2, nc, cx, 4.2, cz + d / 2 + .4);
    S.box(w + .6, .4, 1.8, '#fff6e6', cx, 3.9, cz + d / 2 + .6); shopFront(cx, cz + d / 2 + .1, w * .9, nc); if (si != null) signAt(si, cx, h + 2.6, cz + d / 2 + 1.6, Math.min(13, w * .9));
  };
  const tower = (cx, cz, w, d, h, style, c) => {
    const n = h > 40 ? 3 : h > 24 ? 2 : 1; let y = 0, ww = w, dd = d; addBox(cx, cz, w, d, h); S.box(w + .7, 4, d + .7, '#5a5470', cx, 2, cz); shopFront(cx, cz + d / 2 + .4, w, pick(['#ff5a5f', '#12a79d', '#ffb02e'], R)); y = 4;
    for (let i = 0; i < n; i++) { const hh = (h - 4) * (n === 1 ? 1 : n === 2 ? [.68, .32][i] : [.5, .3, .2][i]); wall(style, cx, cz, ww, dd, y, hh, c, '#d9d2e6'); y += hh; ww *= .74; dd *= .74; }
    S.box(ww * .5, 2, dd * .5, '#a49cb8', cx, y + 1, cz); if (h > 40) { S.cyl(.12, .3, 12, 6, '#d9d2e6', cx, y + 8, cz); neon.sph(.45, '#ff3b4e', cx, y + 14, cz); }
    else { S.box(2, 1.4, 2, '#b9b3c6', cx + ww * .3, y + .9, cz - dd * .2); S.cyl(1, 1, 1.8, 10, '#8a7f9c', cx - ww * .3, y + 1.2, cz + dd * .2); }
  };
  const house = (x, z, c, rot) => { const w = 9, d = 8, rc = pick(['#d9573f', '#8a4b38', '#3d6a8a', '#b5493f'], R); wall('resi', x, z, w, d, 0, 4.2, c); const s = new THREE.Shape([[-5.4, 0], [5.4, 0], [0, 3]].map(p => new THREE.Vector2(...p))); const g = new THREE.ExtrudeGeometry(s, { depth: d + 1, bevelEnabled: false }); g.translate(0, 0, -(d + 1) / 2); S.add(g, rc, x, 4.3, z, 0, rot ? Math.PI / 2 : 0, 0, rot ? d / w : 1, 1, rot ? w / d : 1); S.box(1.4, 2.5, .15, '#5b3a22', x, 1.3, z + d / 2 + .05).box(2.4, .15, 1.6, '#fff6e6', x, 2.9, z + d / 2 + .8); addBox(x, z, w, d, 6); };
  const fence = (cx, cz, hw, hd, c, gapS = true) => { for (const [x0, z0, x1, z1] of [[-hw, -hd, hw, -hd], [-hw, -hd, -hw, hd], [hw, -hd, hw, hd]]) { const L = Math.hypot(x1 - x0, z1 - z0), n = Math.round(L / 3); for (let i = 0; i <= n; i++) S.box(.18, 1.1, .18, c, cx + lerp(x0, x1, i / n), .6, cz + lerp(z0, z1, i / n)); S.box(x0 === x1 ? .1 : L, .12, x0 === x1 ? L : .1, c, cx + (x0 + x1) / 2, .85, cz + (z0 + z1) / 2); addBox(cx + (x0 + x1) / 2, cz + (z0 + z1) / 2, x0 === x1 ? .3 : L, x0 === x1 ? L : .3, 1.2); } };

  // --- Dasar pulau, jalan, pantai ---
  S.box(372, 1, 372, '#3b3a47', 0, -.5, 0);
  for (const [x, z, w, d, c] of [[0, -196, 412, 20, '#7cb65a'], [-196, 0, 20, 372, '#7cb65a'], [0, 191, 412, 10, '#d9b48a'], [0, 223, 412, 54, '#f4dcab']]) S.box(w, 1.15, d, c, x, -.425, z);
  S.box(20, 1.15, 180, '#c9c2cf', 196, -.425, -96).box(20, 1.15, 180, '#c9c2cf', 196, -.425, 96).box(20, 1, 12, '#3b3a47', 196, -.5, 0);
  for (let x = -204; x < 206; x += 4) S.box(.08, .02, 10, '#b98f66', x, .16, 191);
  S.box(414, 4, 4, '#8d8496', 0, -2.1, -207).box(4, 4, 414, '#8d8496', -207, -2.1, 0).box(4, 4, 414, '#8d8496', 207, -2.1, 0);
  { const g = new THREE.BoxGeometry(420, .3, 30); S.add(g, '#efcf98', 0, -.75, 262, .09); }
  // Marka jalan
  for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
    const x = nodeX(i), z = nodeX(j);
    for (const [ax, a, b] of [['x', i, j], ['z', j, i]]) if (a < N - 1) for (let k = 0; k < 6; k++) { const o = 13 + k * 6.8; ax === 'x' ? marks.box(3.2, .02, .16, '#fff3c4', x + o, .012, z) : marks.box(.16, .02, 3.2, '#fff3c4', x, .012, z + o); }
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { if (Math.abs(x + dx * STEP) > HALF || Math.abs(z + dz * STEP) > HALF) continue; for (let k = -4; k <= 4; k++) dx ? marks.box(1.9, .02, .62, '#f3efe6', x + dx * 7.4, .012, z + k * 1.25) : marks.box(.62, .02, 1.9, '#f3efe6', x + k * 1.25, .012, z + dz * 7.4); }
  }
  // Blok
  const ground = { farm: '#a5b84a', farm2: '#8a6a3f', zoo: '#7cb65a', obs: '#6fae58', power: '#a9a4b5', solar: '#7cb65a', res: '#86bf62', lab: '#b9c9c6', water: '#a8c4cf', school: '#c98f62', park: '#6db356', pond: '#6db356', hq: '#d8cfe0', police: '#b9c2d0', garage: '#b0a7ba', market: '#dcb98c', pizza: '#d9c4b4', taxi: '#c9bfae', paint: '#c4b2c9', harbor: '#a7a1ad', harbor2: '#a7a1ad', hotel: '#eadcc8', mural: '#d8c7d6' };
  for (let r = 0; r < 6; r++) for (let c = 0; c < 6; c++) {
    const [cx, cz] = blk(r, c), t = TYPES[r][c]; S.box(48, .4, 48, '#d5cddb', cx, -.05, cz).box(39, .06, 39, ground[t] || '#c9c2d4', cx, .15, cz);
    for (const s of [-12, 12]) { lamps.push([cx + s, cz + 23.2, 0], [cx + s, cz - 23.2, 2], [cx + 23.2, cz + s, 1], [cx - 23.2, cz + s, 3]); }
    const P = () => pick(PASTEL, R);
    if (t === 'res') { for (const [a, b] of [[-12, -12], [12, -12], [-12, 8], [12, 8]]) { house(cx + a, cz + b, P(), R() < .5); bushes.push([cx + a - 5.6, cz + b + 5], [cx + a + 5.6, cz + b + 5]); } trees.push([cx, cz - 12], [cx, cz + 14], [cx - 1, cz + 2]); }
    if (t === 'tower') { const h = [66, 44, 52, 36][R() * 4 | 0]; tower(cx - 9, cz - 6, 16, 18, h, 'glass', pick(['#cfe6f5', '#e8d9f5', '#d8f0ea'], R)); tower(cx + 10, cz - 8, 15, 15, h * .55 | 0, pick(['deco', 'glass'], R), P()); tower(cx + 10, cz + 9, 14, 12, 16, 'deco', P()); signAt([13, 4, 3][(r + c) % 3], cx + 10, 13, cz + 15.6, 11); palms.push([cx - 14, cz + 14], [cx - 5, cz + 15]); }
    if (t === 'office') { tower(cx - 10, cz - 8, 17, 16, 24 + R() * 10 | 0, pick(['deco', 'glass'], R), P()); tower(cx + 10, cz - 6, 16, 20, 18 + R() * 14 | 0, 'deco', P()); trees.push([cx - 12, cz + 11], [cx - 4, cz + 13]); if ((r + c) % 2) signAt(5, cx + 10, 8, cz + 4.8, 10); }
    if (t === 'hotel') { const v = [[2, '#ff5fa2'], [6, '#36e6da'], 0, [12, '#ffb02e'], [4, '#ff5a5f']][c] || [2, '#ff5fa2']; hotel(cx - 9.5, cz - 1, 17, 22, 17 + c * 1.6, P(), v[0], v[1]); hotel(cx + 10, cz - 1, 16, 20, 13 + (c % 3) * 3, P(), null, pick(['#36e6da', '#ff5fa2', '#ffd23e'], R)); palms.push([cx - 17, cz + 17], [cx, cz + 17], [cx + 17, cz + 17]); }
    if (t === 'hq') { wall('glass', cx, cz - 7, 32, 17, 0, 14, '#ffe3c2', '#fff6e6'); addBox(cx, cz - 7, 32, 17, 14); wall('glass', cx, cz - 7, 13, 13, 14, 12, '#ffd1b8', '#fff6e6'); signAt(0, cx, 11.5, cz + 1.9, 18); S.box(34, .6, 5, '#ff5a5f', cx, 4.4, cz + 3); for (const s of [-14, -5, 5, 14]) S.cyl(.3, .3, 4.2, 8, '#fff6e6', cx + s, 2.2, cz + 5), addCirc(cx + s, cz + 5, .35); neon.box(33, .2, .2, '#ffb02e', cx, 14.7, cz + 1.9); S.sph(2.6, '#ffd23e', cx, 30, cz - 7, 1, 1.12, 1, 18).cyl(1.3, 1.5, 1.6, 12, '#b9b3c6', cx, 27, cz - 7); neon.add(new THREE.TorusGeometry(3.6, .14, 6, 30), '#ffd23e', cx, 30, cz - 7); palms.push([cx - 17, cz + 13], [cx + 17, cz + 13], [cx - 10, cz + 15], [cx + 10, cz + 15]); }
    if (t === 'school') { wall('resi', cx, cz - 10, 34, 11, 0, 7.4, '#ffe08a', '#d9573f'); addBox(cx, cz - 10, 34, 11, 8); signAt(14, cx, 9.4, cz - 4.2, 14); S.box(35.5, .5, 13, '#c94f3a', cx, 7.9, cz - 10); S.cyl(.08, .1, 9, 6, '#eee', cx - 12, 4.5, cz + 6).box(2, .7, .05, '#e1262d', cx - 11, 8.5, cz + 6).box(2, .7, .05, '#ffffff', cx - 11, 7.8, cz + 6); addCirc(cx - 12, cz + 6, .3); S.add(new THREE.RingGeometry(3, 3.2, 24), '#fff', cx + 6, .19, cz + 7, -Math.PI / 2).box(16, .02, .2, '#fff', cx + 6, .18, cz + 7); trees.push([cx - 17, cz + 15], [cx + 18, cz + 15]); }
    if (t === 'park' || t === 'pond') { for (let i = 0; i < 13; i++) { const a = i / 13 * TAU; trees.push([cx + Math.cos(a) * 16.8, cz + Math.sin(a) * 16.8]); } S.add(new THREE.RingGeometry(9.6, 12.4, 40), '#e8d3a8', cx, .2, cz, -Math.PI / 2); for (const a of [.8, 2.4, 4, 5.5]) { const x = cx + Math.cos(a) * 13.2, z = cz + Math.sin(a) * 13.2; S.box(2, .12, .6, '#a5662f', x, .65, z, 0, -a + Math.PI / 2).box(.1, .6, .5, '#444', x, .35, z); }
      if (t === 'park') { S.cyl(3.4, 3.6, .8, 20, '#d5cddb', cx, .4, cz).cyl(3, 3, .1, 20, '#7fd6ea', cx, .82, cz).cyl(.5, .7, 2.4, 12, '#d5cddb', cx, 1.4, cz).cyl(1.5, .4, .4, 16, '#d5cddb', cx, 2.6, cz); addCirc(cx, cz, 3.7, 3); } else { W.pondPos = [cx, cz]; addCirc(cx, cz, 9.3, .6); } }
    if (t === 'pizza') { tower(cx + 11, cz - 9, 15, 15, 20, 'resi', P()); wall('deco', cx - 8, cz - 4, 18, 16, 0, 7, '#ffd6a5', '#d13b3b'); addBox(cx - 8, cz - 4, 18, 16, 8); shopFront(cx - 8, cz + 4.1, 17, '#d13b3b'); signAt(1, cx - 8, 6, cz + 4.4, 13); S.cyl(3.4, 3.4, .5, 24, '#e8a94c', cx - 8, 11, cz + 1, Math.PI / 2).cyl(3, 3, .55, 24, '#ffd76a', cx - 8, 11, cz + 1.05, Math.PI / 2); for (let i = 0; i < 6; i++) S.cyl(.45, .45, .62, 10, '#d13b3b', cx - 8 + Math.cos(i * 1.05) * 1.9, 11 + Math.sin(i * 1.05) * 1.9, cz + 1.05, Math.PI / 2); trees.push([cx + 12, cz + 10]); }
    if (t === 'taxi') { tower(cx + 9, cz - 8, 17, 16, 28, 'glass', '#ffe9c2'); wall('deco', cx - 10, cz - 8, 15, 14, 0, 7, '#ffe08a', '#222'); addBox(cx - 10, cz - 8, 15, 14, 8); signAt(15, cx - 10, 6, cz - .7, 12); for (let i = 0; i < 4; i++) S.box(.2, .03, 6, '#fff', cx - 16 + i * 4, .2, cz + 9); }
    if (t === 'police') { wall('glass', cx, cz - 7, 28, 15, 0, 9, '#bcd4f2', '#1c2f52'); addBox(cx, cz - 7, 28, 15, 9); signAt(8, cx, 7.4, cz + .8, 14); neon.box(1, .5, .5, '#ff2b3c', cx - 1, 9.9, cz - .5).box(1, .5, .5, '#2b7bff', cx + 1, 9.9, cz - .5); trees.push([cx - 16, cz + 12], [cx + 16, cz + 12]); }
    if (t === 'garage') { S.box(26, 6, 14, '#ff8a5c', cx, 3, cz - 9).box(27, .6, 15, '#fff6e6', cx, 6.2, cz - 9); addBox(cx, cz - 9, 26, 14, 7); for (const s of [-8, 0, 8]) S.box(6.4, 4.4, .1, '#3a3350', cx + s, 2.3, cz - 1.95); signAt(11, cx, 8.4, cz - 2, 15); for (let i = 0; i < 12; i++) for (let k = 0; k < 2; k++) S.box(1, .03, 1, (i + k) % 2 ? '#fff' : '#1b1036', cx - 5.5 + i, .2, cz + 12 + k); palms.push([cx - 17, cz + 13], [cx + 17, cz + 13]); }
    if (t === 'paint') { S.box(18, 6.5, 14, '#fff6e6', cx, 3.2, cz - 7).box(19, .6, 15, '#7a4fd0', cx, 6.7, cz - 7); addBox(cx, cz - 7, 18, 14, 7); S.box(7, 4.6, .1, '#2b2350', cx, 2.4, cz + .05); signAt(10, cx, 8.6, cz + .3, 14); ['#ff5a5f', '#ffb02e', '#2f7de1', '#3fae5a'].forEach((k, i) => S.cyl(.8, .8, 1.6, 12, k, cx - 14 + (i % 2) * 2, .9, cz - 2 + (i >> 1) * 2).cyl(.7, .7, .05, 12, '#fff', cx - 14 + (i % 2) * 2, 1.72, cz - 2 + (i >> 1) * 2)); addBox(cx - 13, cz - 1, 4, 4, 2); trees.push([cx + 15, cz + 8], [cx + 15, cz - 8]); }
    if (t === 'market') { for (let i = 0; i < 3; i++) for (let k = 0; k < 3; k++) { const x = cx - 13 + i * 13, z = cz - 13 + k * 11, cc = pick(['#ff5a5f', '#12a79d', '#ffb02e', '#2f7de1', '#7a4fd0'], R); S.box(7, .9, 2.6, '#a5662f', x, .6, z); for (const [a, b] of [[-3.3, -1.6], [3.3, -1.6], [-3.3, 1.6], [3.3, 1.6]]) S.box(.14, 3, .14, '#7a5230', x + a, 1.6, z + b); for (let q = 0; q < 6; q++) S.box(7.4 / 6, .1, 4, q % 2 ? '#fff6e6' : cc, x - 3.08 + q * 7.4 / 6, 3.2, z, .12); for (let q = 0; q < 9; q++) S.sph(.24, pick(['#ff7a1a', '#e1262d', '#ffd23e', '#5fb84a', '#8a4fd0'], R), x - 2.8 + q * .7, 1.2, z + (q % 2 ? .5 : -.4), 1, 1, 1, 6); addBox(x, z, 7, 2.6, 1.6); } signAt(7, cx, 6.2, cz + 15.2, 14); for (const s of [-7.5, 7.5]) S.box(.4, 7.6, .4, '#7a5230', cx + s, 3.8, cz + 15), addCirc(cx + s, cz + 15, .3); }
    if (t === 'lab') { wall('glass', cx - 4, cz - 7, 24, 16, 0, 11, '#c9f5ee', '#12a79d'); addBox(cx - 4, cz - 7, 24, 16, 11); signAt(9, cx - 4, 8.6, cz + 1.3, 14); S.sph(4.6, '#e8fffb', cx + 14, 2.5, cz - 6, 1, 1, 1, 18); addCirc(cx + 14, cz - 6, 4.6); S.box(2.4, 2, 1.8, '#f3efe6', cx + 13, 1.2, cz + 9).box(1.9, 1.4, 1.5, '#12a79d', cx + 13, 2.9, cz + 9).box(1.4, .6, .1, '#0d1b2a', cx + 13, 3, cz + 9.8); neon.sph(.16, '#6ff7e8', cx + 12.7, 3, cz + 9.85).sph(.16, '#6ff7e8', cx + 13.3, 3, cz + 9.85); addBox(cx + 13, cz + 9, 2.4, 1.8, 3.5); trees.push([cx - 14, cz + 11], [cx - 4, cz + 13]); }
    if (t === 'power') { S.box(20, 9, 13, '#c9c2d4', cx - 7, 4.5, cz - 9).box(21, .5, 14, '#ffb02e', cx - 7, 9.2, cz - 9); addBox(cx - 7, cz - 9, 20, 13, 9); for (const s of [-12, -4]) { S.cyl(1.8, 2.6, 16, 14, '#e4dfe9', cx + s, 8, cz - 11).cyl(1.85, 1.85, 1.4, 14, '#ff5a5f', cx + s, 14.5, cz - 11); } for (let i = 0; i < 3; i++) { const x = cx + 11, z = cz - 12 + i * 8; S.box(3.4, 2.6, 3, '#6f7f8f', x, 1.5, z); for (const s of [-1, 0, 1]) S.cyl(.14, .2, 1.3, 6, '#a5562f', x + s, 3.4, z); addBox(x, z, 3.4, 3, 3); } for (const s of [-15, 16]) { S.cyl(.15, .3, 13, 6, '#6f6880', cx + s, 6.5, cz + 14).box(6, .2, .2, '#6f6880', cx + s, 11.5, cz + 14).box(4.4, .2, .2, '#6f6880', cx + s, 9.8, cz + 14); addCirc(cx + s, cz + 14, .4); } S.box(31, .04, .04, '#222', cx + .5, 11.6, cz + 14).box(31, .04, .04, '#222', cx + .5, 9.9, cz + 14); neon.box(16, .3, .1, '#ffd23e', cx - 7, 7, cz - 2.4); }
    if (t === 'solar') { for (let i = 0; i < 3; i++) for (let k = 0; k < 2; k++) { const x = cx - 12 + i * 9, z = cz + 1 + k * 8; S.box(7, .16, 4, '#1d3f77', x, 1.7, z, .5).box(7.2, .1, 4.2, '#dfe6ec', x, 1.6, z, .5).cyl(.14, .14, 1.5, 6, '#888', x, .8, z); addBox(x, z, 7, 3, 2.4); } W.mills = [[cx - 13, cz - 12], [cx, cz - 14], [cx + 13, cz - 12], [-60, -200], [60, -200]]; for (const [x, z] of W.mills) { S.cyl(.35, .7, 17, 10, '#fbf7ef', x, 8.5, z).box(1, 1, 2.2, '#fbf7ef', x, 17, z + .2); addCirc(x, z, .8, 18); } }
    if (t === 'water') { for (const [a, b, h] of [[-11, -9, 8], [2, -10, 8], [14, -8, 11]]) { S.cyl(5, 5, h, 24, '#e9f6fb', cx + a, h / 2, cz + b).cyl(5.1, 5.1, .8, 24, '#1c86c7', cx + a, h - 1, cz + b).cyl(3, 5, 1.2, 24, '#cfe4ee', cx + a, h + .6, cz + b); addCirc(cx + a, cz + b, 5, h); } S.box(28, .7, .7, '#1c86c7', cx, 1.2, cz - 2).box(16, .5, 7, '#cdd9de', cx - 6, .3, cz + 7).box(15, .1, 6, '#6cc4de', cx - 6, .56, cz + 7); addBox(cx - 6, cz + 7, 16, 7, .9); }
    if (t === 'obs') { S.cyl(9, 11, 4, 28, '#7a9f5b', cx, 1.6, cz - 6).cyl(6.5, 6.8, 6, 24, '#f6f1fb', cx, 6.4, cz - 6).add(new THREE.SphereGeometry(6.6, 24, 12, 0, 6.3, 0, 1.57), '#c7bfe0', cx, 9.4, cz - 6).cyl(.8, .8, 9, 12, '#2b2350', cx + 1.5, 14, cz - 4, .7, 0, -.35); addCirc(cx, cz - 6, 10.6, 15); neon.add(new THREE.TorusGeometry(6.9, .1, 5, 40), '#9f8cff', cx, 9.4, cz - 6, Math.PI / 2); trees.push([cx - 16, cz + 10], [cx + 16, cz + 10], [cx - 17, cz - 14], [cx + 17, cz - 14]); }
    if (t === 'zoo') { fence(cx, cz - 2, 17, 13, '#a5662f'); S.cyl(4, 4, .1, 20, '#7fd6ea', cx - 8, .22, cz - 6); trees.push([cx + 12, cz - 11], [cx + 4, cz - 12], [cx - 14, cz + 6]); S.box(12, 1.6, .3, '#5f7f2f', cx, 5, cz + 16).box(.5, 5.4, .5, '#7a5230', cx - 6, 2.7, cz + 16).box(.5, 5.4, .5, '#7a5230', cx + 6, 2.7, cz + 16); addCirc(cx - 6, cz + 16, .35); addCirc(cx + 6, cz + 16, .35); }
    if (t === 'farm') { for (let i = 0; i < 9; i++) for (let k = 0; k < 14; k++) S.box(.7, .55, .7, k % 2 ? '#d9c64a' : '#c4b43e', cx - 16 + i * 4, .4, cz - 16 + k * 2.1); S.box(.2, 2.2, .2, '#7a5230', cx, 1.1, cz + 14).box(1.8, .2, .2, '#7a5230', cx, 1.6, cz + 14).sph(.32, '#f0d9a0', cx, 2.4, cz + 14).add(new THREE.ConeGeometry(.6, .4, 10), '#e2c274', cx, 2.75, cz + 14); }
    if (t === 'farm2') { S.box(13, 6, 10, '#c0392b', cx + 9, 3, cz - 9); const s = new THREE.Shape([[-7.2, 0], [7.2, 0], [4.6, 3], [0, 4.6], [-4.6, 3]].map(p => new THREE.Vector2(...p))); const g = new THREE.ExtrudeGeometry(s, { depth: 11, bevelEnabled: false }); g.translate(0, 0, -5.5); S.add(g, '#fff6e6', cx + 9, 6, cz - 9).box(4, 4.4, .1, '#fff6e6', cx + 9, 2.3, cz - 3.95).box(3.5, 4, .12, '#8e2b20', cx + 9, 2.2, cz - 3.92); addBox(cx + 9, cz - 9, 13, 10, 10); S.cyl(2.6, 2.6, 11, 18, '#d8d2df', cx - 1.8, 5.5, cz - 10).sph(2.6, '#b9b3c6', cx - 1.8, 11, cz - 10, 1, .6, 1, 16); addCirc(cx - 1.8, cz - 10, 2.7, 12); for (let i = 0; i < 4; i++) for (let k = 0; k < 8; k++) S.sph(.42, k % 2 ? '#5fb84a' : '#7fce5f', cx - 17 + i * 3, .4, cz - 14 + k * 3, 1, .8, 1, 7); }
    if (t === 'mural') { S.box(30, 7, .8, '#fff6e6', cx, 3.5, cz - 4); addBox(cx, cz - 4, 30, .8, 7); const cs = ['#ff5a5f', '#ffb02e', '#12a79d', '#7a4fd0', '#2f7de1']; for (let i = 0; i < 10; i++) for (let k = 0; k < 2; k++) { const m = Math.abs(i - 4.5) | 0; S.add(k ? new THREE.CircleGeometry(1.2, 20) : new THREE.CircleGeometry(1.35, 3), cs[(m + k) % 5], cx - 13 + i * 2.9, 2 + k * 3, cz - 3.55); } S.box(30, .1, 14, '#e8d3a8', cx, .2, cz + 6); tower(cx, cz - 13, 26, 10, 14, 'resi', P()); palms.push([cx - 17, cz + 12], [cx + 17, cz + 12]); }
    if (t === 'harbor' || t === 'harbor2') { const cs = ['#ff5a5f', '#2f7de1', '#ffb02e', '#12a79d', '#f3efe6']; for (let i = 0; i < 3; i++) for (let k = 0; k < 2; k++) { const n = 1 + (R() * 3 | 0), x = cx - 11 + i * 9, z = cz - 12 + k * 15; for (let q = 0; q < n; q++) { const cc = pick(cs, R); S.box(3.2, 3, 9, cc, x, 1.65 + q * 3, z); for (let e = -4; e <= 4; e += 1) S.box(3.3, 2.7, .1, '#6b6478', x, 1.65 + q * 3, z + e); } addBox(x, z, 3.2, 9, n * 3); }
      if (t === 'harbor') { for (const [a, b] of [[12, -8], [12, 8], [20, -8], [20, 8]]) S.box(.8, 22, .8, '#ffb02e', cx + a, 11, cz + b), addBox(cx + a, cz + b, .8, .8, 22); S.box(10, 1, 18, '#ffb02e', cx + 16, 22, cz).box(56, 1.4, 1.6, '#ff8a2e', cx + 32, 24, cz).box(.1, 12, .1, '#222', cx + 48, 18, cz).box(3.2, 3, 7, '#12a79d', cx + 48, 11, cz); } }
  }
  // Pinggiran: pohon, papan iklan, kapal, mercusuar, bianglala, payung
  for (let v = -195; v <= 195; v += 15) { if (Math.abs(v) > 14) { trees.push([v, -202]); if (v < 180) trees.push([-202, v]); } palms.push([v + 4, 188]); if (Math.abs(v) > 20) palms.push([203, v]); }
  for (let i = 0; i < 26; i++) palms.push([-190 + i * 15.3 + R() * 6, 202 + R() * 34]);
  billAt(0, 60, -193, 's'); billAt(1, -120, -193, 's'); billAt(2, 120, -193, 's'); billAt(3, -193, -60, 'e'); billAt(4, -193, 120, 'e'); billAt(5, 195, -40, 'w'); billAt(6, 195, 60, 'w'); billAt(7, 0, -193, 's');
  for (let i = 0; i < 16; i++) { const x = -178 + i * 23 + R() * 8, z = 206 + R() * 22, c = pick(['#ff5a5f', '#12a79d', '#ffb02e', '#ff7ab8'], R); if (Math.abs(x - 70) < 12 || Math.abs(x + 30) < 12 || Math.abs(x + 120) < 16) continue; S.cyl(.06, .06, 2.6, 6, '#fff', x, 1.3, z).add(new THREE.ConeGeometry(1.9, .8, 8), c, x, 2.7, z).box(1, .16, 2.2, '#fff6e6', x + 1.8, .4, z); }
  { const x = 188, z = 234; for (let i = 0; i < 6; i++) S.cyl(3.2 - i * .3, 3.5 - i * .3, 3.6, 18, i % 2 ? '#ff5a5f' : '#fff6e6', x, 1.8 + i * 3.6, z); S.cyl(2.3, 2.3, .4, 18, '#2b2350', x, 21.8, z).add(new THREE.ConeGeometry(2, 2, 16), '#ff5a5f', x, 26, z); neon.cyl(1.2, 1.2, 2.6, 14, '#fff3b0', x, 23.4, z); addCirc(x, z, 3.6, 25); }
  { const x = 236, z = 92; const h = new THREE.Shape([[-28, 0], [24, 0], [32, 7], [-29, 7]].map(p => new THREE.Vector2(...p))); const g = new THREE.ExtrudeGeometry(h, { depth: 11, bevelEnabled: false }); g.translate(0, 0, -5.5); g.rotateY(Math.PI / 2); S.add(g, '#1c4f7a', x, -2.2, z).box(9, 8, 9, '#fff6e6', x, 8, z + 20).box(7, 2, .2, '#22374d', x, 10.5, z + 15.4); const cs = ['#ff5a5f', '#ffb02e', '#12a79d', '#f3efe6']; for (let i = 0; i < 12; i++) S.box(3.4, 3, 6, cs[i % 4], x - 3.5 + (i % 3) * 3.5, 6.3 + (i > 7 ? 3 : 0), z - 18 + (i >> 1) % 4 * 7); }
  // Pulau menara & jembatan
  S.cyl(ISLE.r, ISLE.r + 5, 5, 48, '#7a9f5b', ISLE.x, -2.35, ISLE.z).cyl(ISLE.r + 3, ISLE.r + 7, 4, 48, '#cdb98f', ISLE.x, -2.7, ISLE.z).cyl(20, 20, .1, 40, '#8f86a3', ISLE.x, .17, ISLE.z).box(30, .1, 12, '#3b3a47', ISLE.x - 36, .14, 0);
  for (let i = 0; i < 16; i++) { const a = i / 16 * TAU + .2; if (Math.abs(Math.sin(a)) < .25 && Math.cos(a) < 0) continue; trees.push([ISLE.x + Math.cos(a) * 42, ISLE.z + Math.sin(a) * 42]); }
  { const x = ISLE.x + 6, z = 0; wall('glass', x, z, 15, 15, 0, 28, '#8f7fc9', '#3a2c63'); wall('glass', x, z, 11, 11, 28, 24, '#8f7fc9', '#3a2c63'); wall('glass', x, z, 7, 7, 52, 14, '#8f7fc9', '#3a2c63'); addBox(x, z, 15, 15, 66); S.add(new THREE.ConeGeometry(4, 10, 8), '#3a2c63', x, 71, z); neon.box(.3, 66, .3, '#b98cff', x - 7.6, 33, 7.6).box(.3, 66, .3, '#b98cff', x - 7.6, 33, -7.6); neon.sph(1, '#b98cff', x, 77, z); }
  for (const s of [-1, 1]) for (const x of [225, 275]) S.box(1.6, 26, 1.6, '#ff5a5f', x, 9, s * 7), S.box(1.6, 1.4, 12, '#ff5a5f', x, 18, 0);
  const bridgeOK = new GB(), broken = new GB();
  bridgeOK.box(100, .8, 12, '#3b3a47', 250, -.4, 0); for (let i = 0; i < 12; i++) bridgeOK.box(3, .02, .16, '#fff3c4', 206 + i * 8, .015, 0);
  for (const s of [-1, 1]) { bridgeOK.box(98, .3, .3, '#ffb02e', 250, 1.2, s * 6).box(98, .3, .3, '#ffb02e', 250, 4.6, s * 6); for (let i = 0; i < 14; i++) bridgeOK.box(.22, 3.6, .22, '#ffb02e', 202 + i * 7, 2.9, s * 6), i < 13 && bridgeOK.box(.2, 7.8, .2, '#ffb02e', 205.5 + i * 7, 2.9, s * 6, 0, 0, (i % 2 ? 1 : -1) * 1.1); }
  broken.box(18, .8, 12, '#3b3a47', 213, -.4, 0).box(16, .8, 12, '#3b3a47', 292, -.4, 0).box(10, .7, 11, '#4b4a57', 226, -1.6, .5, .1, .1, -.3); for (let i = 0; i < 5; i++) broken.box(2, .8, .3, i % 2 ? '#fff' : '#ff5a5f', 202.5, .9, -4 + i * 2, 0, Math.PI / 2).box(.15, .9, .15, '#444', 202.5, .45, -4 + i * 2);
  // Ramp loncatan
  for (const r of RAMPS) { const s = new THREE.Shape([[-r.len / 2, 0], [r.len / 2, 0], [r.len / 2, r.h]].map(p => new THREE.Vector2(...p))), g = new THREE.ExtrudeGeometry(s, { depth: r.w, bevelEnabled: false }); g.translate(0, 0, -r.w / 2); const ry = Math.atan2(-r.d[1], r.d[0]); S.add(g, '#ff7a1a', r.x, .1, r.z, 0, ry); for (let i = 0; i < 3; i++) { const f = -.3 + i * .3; S.box(.8, .06, r.w * .7, '#fff6e6', r.x + r.d[0] * f * r.len, .16 + (f + .5) * r.h, r.z + r.d[1] * f * r.len, 0, ry, Math.atan2(r.h, r.len)); } }

  // --- Mesh statis ---
  const smat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .88, envMapIntensity: .3 });
  const mk = (g, m, cast = true, recv = true) => { const x = new THREE.Mesh(g, m); x.castShadow = cast; x.receiveShadow = recv; x.matrixAutoUpdate = false; scene.add(x); return x; };
  mk(S.build(), smat); const mm = smat.clone(); mm.polygonOffset = true; mm.polygonOffsetFactor = -2; mm.polygonOffsetUnits = -2; mk(marks.build(), mm, false);
  W.fmats = {}; for (const k in F) { W.fmats[k] = facade(k); mk(F[k].build(), W.fmats[k]); }
  const nmat = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }); mk(neon.build(), nmat, false, false);
  const satlas = canvasTex(1024, 1024, x => SIGNS.forEach((s, i) => { const X = (i % 2) * 512, Y = (i >> 1) * 128; x.fillStyle = '#1b1036'; x.beginPath(); x.roundRect(X + 6, Y + 8, 500, 112, 26); x.fill(); x.lineWidth = 6; x.strokeStyle = SIGNC[i]; x.stroke(); let fs = 62; do { x.font = `400 ${fs}px Bungee, sans-serif`; fs -= 2; } while (x.measureText(s).width > 450); x.textAlign = 'center'; x.textBaseline = 'middle'; x.shadowColor = SIGNC[i]; x.shadowBlur = 16; x.fillStyle = '#fff'; x.fillText(s, X + 256, Y + 68); x.shadowBlur = 0; }));
  mk(sign.build(), new THREE.MeshBasicMaterial({ map: satlas, transparent: true, toneMapped: false }), false, false);
  const batlas = canvasTex(1024, 1024, x => BILL.forEach(([a, b, c], i) => { const X = (i % 2) * 512, Y = (i >> 1) * 256; x.fillStyle = c; x.fillRect(X, Y, 512, 256); x.fillStyle = 'rgba(255,255,255,.14)'; x.beginPath(); x.arc(X + 440, Y + 40, 120, 0, 7); x.fill(); x.fillStyle = '#fff'; x.textBaseline = 'middle'; x.textAlign = 'left'; let fs = 70; do { x.font = `400 ${fs}px Bungee, sans-serif`; fs -= 2; } while (x.measureText(a).width > 460); x.fillText(a, X + 26, Y + 104); fs = 32; do { x.font = `600 ${fs}px Lexend, sans-serif`; fs--; } while (x.measureText(b).width > 460); x.fillText(b, X + 26, Y + 176); }));
  mk(bill.build(), new THREE.MeshBasicMaterial({ map: batlas, color: '#f2f2f2' }), false, false);
  const bm = mk(bridgeOK.build(), smat), bb = mk(broken.build(), smat); const barrier = addBox(203, 0, 1, 12, 3);

  // --- Instancing: palem, pohon, semak, lampu ---
  const inst = (geo, mat, list, fn, cast = true) => { const m = new THREE.InstancedMesh(geo, mat, list.length), o = new THREE.Object3D(); list.forEach((p, i) => { o.position.set(p[0], .1, p[1]); o.rotation.set(0, 0, 0); o.scale.setScalar(1); fn(o, p, i); o.updateMatrix(); m.setMatrixAt(i, o.matrix); }); m.castShadow = cast; m.receiveShadow = false; m.frustumCulled = false; scene.add(m); return m; };
  const palm = new GB(); for (let i = 0; i < 5; i++) palm.cyl(.2 - i * .02, .24 - i * .02, 1.75, 7, i % 2 ? '#9b7650' : '#86643f', i * i * .05, .85 + i * 1.62, 0, 0, 0, -i * .06);
  for (let i = 0; i < 9; i++) { const a = i / 9 * TAU, g = new THREE.PlaneGeometry(3.6, .95, 5, 2), p = g.attributes.position; for (let k = 0; k < p.count; k++) { const u = (p.getX(k) + 1.8) / 3.6, v = p.getY(k) / .475; p.setXYZ(k, u * 3.5, .55 * Math.sin(u * 2.2) - u * u * 1.9 - Math.abs(v) * .22, v * .5 * Math.sin(Math.PI * Math.min(1, u * .9 + .12))); } g.computeVertexNormals(); g.rotateY(a); palm.add(g, i % 2 ? '#2f9e5b' : '#46b866', .8, 8.1, 0); } for (const a of [0, 2, 4]) palm.sph(.2, '#7a5230', .8 + Math.cos(a) * .25, 7.8, Math.sin(a) * .25, 1, 1, 1, 6);
  const pmat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .8, side: THREE.DoubleSide, envMapIntensity: .3 }); inst(palm.build(), pmat, palms, (o, p, i) => { o.rotation.y = i * 2.4; o.scale.setScalar(.8 + (i * 37 % 10) / 25); addCirc(p[0], p[1], .3); });
  const tree = new GB().cyl(.18, .28, 2.2, 7, '#7a5230', 0, 1.1, 0).add(new THREE.IcosahedronGeometry(1.6, 1), '#4fae57', 0, 3.3, 0).add(new THREE.IcosahedronGeometry(1.15, 1), '#6cc465', .9, 3.9, .4).add(new THREE.IcosahedronGeometry(1.05, 1), '#3f9a52', -.8, 3.7, -.4); inst(tree.build(), pmat, trees, (o, p, i) => { o.rotation.y = i * 1.7; o.scale.setScalar(.85 + (i * 53 % 10) / 22); addCirc(p[0], p[1], .35); });
  inst(new GB().sph(.7, '#5fb84a', 0, .4, 0, 1, .8, 1, 8).sph(.12, '#ff7ab8', .3, .9, .2, 1, 1, 1, 5).sph(.12, '#ffd23e', -.25, .85, .3, 1, 1, 1, 5).build(), pmat, bushes, () => {}, false);
  const lp = new GB().cyl(.07, .1, 5.4, 6, '#3a3350', 0, 2.7, 0).box(.1, .1, 1.7, '#3a3350', 0, 5.4, .75).box(.34, .12, .7, '#3a3350', 0, 5.42, 1.5); inst(lp.build(), smat, lamps, (o, p) => { o.rotation.y = p[2] * Math.PI / 2; addCirc(p[0], p[1], .15); }, false);
  W.lampMat = new THREE.MeshBasicMaterial({ color: '#fff1c9', toneMapped: false }); inst(new THREE.BoxGeometry(.28, .06, .6).translate(0, 5.33, 1.5), W.lampMat, lamps, (o, p) => { o.rotation.y = p[2] * Math.PI / 2; }, false);
  const glow = canvasTex(128, 128, (x) => { const g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(255,214,140,.75)'); g.addColorStop(.5, 'rgba(255,190,110,.24)'); g.addColorStop(1, 'rgba(255,180,90,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); });
  W.poolMat = new THREE.MeshBasicMaterial({ map: glow, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }); W.pools = inst(new THREE.PlaneGeometry(11, 11).rotateX(-Math.PI / 2).translate(0, .12, 2.2), W.poolMat, lamps, (o, p) => { o.rotation.y = p[2] * Math.PI / 2; }, false);
  // Lampu lalu lintas
  const tl = []; for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { if (Math.abs(nodeX(i) - dx * STEP) > HALF || Math.abs(nodeX(j) - dz * STEP) > HALF) continue; const x = nodeX(i) - dx * 9.2 + dz * 7, z = nodeX(j) - dz * 9.2 - dx * 7; tl.push([x, z, Math.atan2(-dx, -dz), i, j, dx ? 'x' : 'z']); addCirc(x, z, .2); }
  inst(new GB().cyl(.08, .1, 4.2, 6, '#2b2740', 0, 2.1, 0).box(.5, 1.5, .34, '#1b1a26', 0, 4.4, 0).box(.6, 1.6, .06, '#ffd23e', 0, 4.4, -.16).build(), smat, tl, (o, p) => { o.rotation.y = p[2]; }, false);
  const bulbs = ['r', 'y', 'g'].map((k, n) => inst(new THREE.SphereGeometry(.17, 8, 6).translate(0, 4.85 - n * .46, .2), new THREE.MeshBasicMaterial({ toneMapped: false }), tl, (o, p) => { o.rotation.y = p[2]; }, false)); const on = { r: new THREE.Color('#ff2d3a'), y: new THREE.Color('#ffc21e'), g: new THREE.Color('#2dff7a') }, off = { r: new THREE.Color('#3a1015'), y: new THREE.Color('#3a2d0c'), g: new THREE.Color('#0d3018') }; let lastPh = -1;
  // Kolam, kincir, bianglala
  W.pondMat = new THREE.MeshStandardMaterial({ color: '#7a6038', roughness: .15, metalness: .2 }); const pond = mk(new THREE.CircleGeometry(9, 40).rotateX(-Math.PI / 2).translate(W.pondPos[0], .24, W.pondPos[1]), W.pondMat, false); mk(new THREE.TorusGeometry(9.1, .3, 6, 48).rotateX(Math.PI / 2).translate(W.pondPos[0], .25, W.pondPos[1]), new THREE.MeshStandardMaterial({ color: '#cfc7d6' }), false);
  const blade = new GB(); for (let i = 0; i < 3; i++) { const a = i * TAU / 3; blade.box(.55, 7, .12, '#ffffff', Math.sin(a) * 3.6, Math.cos(a) * 3.6, 0, 0, 0, -a); } blade.sph(.5, '#ff5a5f', 0, 0, .1); const bg = blade.build(); W.rotors = W.mills.map(([x, z]) => { const m = new THREE.Mesh(bg, smat); m.position.set(x, 17, z + 1.5); m.castShadow = true; scene.add(m); return m; });
  { const w = new GB(), n = new GB(); for (const s of [-1.2, 1.2]) { n.add(new THREE.TorusGeometry(13, .16, 6, 48), s > 0 ? '#ff5fa2' : '#36e6da', 0, 0, s); } for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; w.box(.16, 26, .16, '#fff6e6', 0, 0, i % 2 ? 1.2 : -1.2, 0, 0, a); } W.wheel = new THREE.Group(); W.wheel.add(new THREE.Mesh(w.build(), smat), new THREE.Mesh(n.build(), nmat)); W.wheel.position.set(-120, 16, 222); scene.add(W.wheel); W.cabs = []; const cg = new GB().box(2, 1.6, 1.8, '#fff', 0, -.9, 0).box(2.2, .2, 2, '#fff', 0, .9, 0).box(.1, 1.8, .1, '#fff', .9, 0, .8).box(.1, 1.8, .1, '#fff', -.9, 0, .8).box(.1, 1.8, .1, '#fff', .9, 0, -.8).box(.1, 1.8, .1, '#fff', -.9, 0, -.8).build(), cc = ['#ff5a5f', '#ffb02e', '#12a79d', '#7a4fd0']; for (let i = 0; i < 12; i++) { const m = new THREE.Mesh(cg, new THREE.MeshStandardMaterial({ color: cc[i % 4], roughness: .5 })); scene.add(m); W.cabs.push(m); } const st = new GB(); for (const s of [-1, 1]) for (const k of [-1, 1]) st.box(.5, 17.5, .5, '#fff6e6', k * 4, 8, s * 2.4, 0, 0, k * .48); st.box(12, .5, 8, '#7a4fd0', 0, .3, 0); const sm = mk(st.build(), smat); sm.position.set(-120, 0, 222); sm.updateMatrix(); addBox(-120, 222, 11, 7, 4); }

  // --- Langit, laut, cahaya ---
  const sky = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { top: { value: new THREE.Color() }, mid: { value: new THREE.Color() }, hor: { value: new THREE.Color() }, sun: { value: new THREE.Vector3(0, 1, 0) }, sunC: { value: new THREE.Color() }, star: { value: 0 }, t: { value: 0 } },
    vertexShader: 'varying vec3 d; void main(){ d=normalize(position); vec4 p=projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position,1.); gl_Position=p.xyww; }',
    fragmentShader: `varying vec3 d; uniform vec3 top,mid,hor,sun,sunC; uniform float star,t;
      float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);} float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);} float fb(vec2 p){return n(p)*.5+n(p*2.1)*.25+n(p*4.3)*.125+n(p*8.7)*.0625;}
      void main(){ vec3 v=normalize(d); float y=max(v.y,0.); vec3 c=mix(hor,mid,smoothstep(0.,.22,y)); c=mix(c,top,smoothstep(.16,.75,y)); float s=max(dot(v,sun),0.); c+=sunC*(pow(s,900.)*3.+pow(s,18.)*.28+pow(s,4.)*.12);
      vec2 q=v.xz/(v.y+.18); float cl=smoothstep(.42,.75,fb(q*1.1+t*.006))*smoothstep(.02,.2,v.y); c=mix(c,mix(hor,vec3(1.),.35)+sunC*.12*s,cl*.62*(1.-star*.7));
      vec2 g=floor(v.xz/(v.y+.4)*170.); float st=step(.9965,h(g))*star*smoothstep(.05,.3,v.y)*(1.-cl); c+=st*(.6+.4*sin(t*2.+h(g+3.)*20.)); gl_FragColor=vec4(c,1.);
      #include <colorspace_fragment>
      }` });
  const dome = new THREE.Mesh(new THREE.SphereGeometry(500, 32, 16), sky); dome.frustumCulled = false; dome.renderOrder = -10; scene.add(dome); W.dome = dome;
  const sea = new THREE.ShaderMaterial({ uniforms: { deep: { value: new THREE.Color() }, sky: { value: new THREE.Color() }, sun: sky.uniforms.sun, sunC: sky.uniforms.sunC, t: sky.uniforms.t, fogC: { value: new THREE.Color() }, fogF: { value: 600 } },
    vertexShader: 'varying vec3 w; void main(){ vec4 p=modelMatrix*vec4(position,1.); w=p.xyz; gl_Position=projectionMatrix*viewMatrix*p; }',
    fragmentShader: `varying vec3 w; uniform vec3 deep,sky,sun,sunC,fogC; uniform float t,fogF; void main(){ vec3 V=normalize(cameraPosition-w); float D=length(cameraPosition-w); vec2 p=w.xz*.16; vec3 n=normalize(vec3(exp(-D*.011),1.,exp(-D*.011))*vec3(sin(p.x*1.7+t*1.1)*.05+sin(p.x*3.1-p.y*2.3+t*1.6)*.05+sin(p.y*5.7+p.x*4.+t*2.1)*.03,1.,cos(p.y*1.5+t*.9)*.05+sin(p.y*3.7+p.x*1.9+t*1.4)*.05+cos(p.x*6.1-p.y*3.+t*2.4)*.03));
      float f=pow(1.-max(dot(n,V),0.),4.); float sh=smoothstep(26.,0.,abs(w.z-262.))*step(abs(w.x),215.)*.5; vec3 c=mix(mix(deep,deep*1.5+vec3(.02,.16,.15),sh),sky,f*.75+.08); c+=sunC*pow(max(dot(reflect(-V,n),sun),0.),140.)*1.6; c+=vec3(.5)*smoothstep(.93,1.,sin((w.z-262.)*.8-t*1.4+sin(w.x*.12)*1.5))*smoothstep(12.,0.,abs(w.z-264.))*step(abs(w.x),208.)*.5; c=mix(c,fogC,smoothstep(fogF*.3,fogF*1.5,D)); gl_FragColor=vec4(c,1.);
      #include <colorspace_fragment>
      }` });
  const seaM = new THREE.Mesh(new THREE.PlaneGeometry(3000, 3000).rotateX(-Math.PI / 2), sea); seaM.position.y = -1.1; scene.add(seaM);
  scene.fog = new THREE.Fog('#fff', 90, 520);
  const hemi = new THREE.HemisphereLight('#fff', '#8a7a90', 1), sun = new THREE.DirectionalLight('#fff', 2); sun.shadow.camera.near = 1; sun.shadow.camera.far = 260; const sc = sun.shadow.camera; sc.left = sc.bottom = -62; sc.right = sc.top = 62; sun.shadow.bias = -.0006; sun.shadow.normalBias = .05; scene.add(hemi, sun, sun.target); W.sun = sun;
  // Kunci warna per jam: atas, tengah, cakrawala, warna matahari, kuat matahari, ambien, malam
  const K = [[0, '#0b0a2a', '#1c1650', '#3b2a72', '#8fa4ff', .5, .62, 1], [4.6, '#141040', '#3a2670', '#8a4a86', '#8fa4ff', .5, .65, 1], [6, '#3b5fb0', '#f39a8a', '#ffc98f', '#ffb27a', 1.7, .95, .35], [8, '#3f8fe0', '#8ecbf5', '#dff0f5', '#fff0d0', 2.7, 1.35, 0], [12, '#2f86e0', '#79c0f5', '#d6edf5', '#fffaf0', 3.1, 1.5, 0], [15.5, '#3f8ad8', '#93c6ee', '#ffe6c4', '#fff0cf', 2.8, 1.35, 0], [17.2, '#4a5fb8', '#ff9d8a', '#ffcb86', '#ffb066', 2.5, 1.15, .1], [18.3, '#3a2f8a', '#e8608a', '#ff9a62', '#ff7a4a', 1.5, .95, .6], [19.4, '#17124a', '#4a2c80', '#a8508a', '#a59cff', .6, .72, 1], [24, '#0b0a2a', '#1c1650', '#3b2a72', '#8fa4ff', .5, .62, 1]].map(k => [k[0], ...k.slice(1, 5).map(c => new THREE.Color(c)), ...k.slice(5)]);
  const A = new THREE.Color(), haze = new THREE.Color('#a88ad8'); W.night = 0; W.power = false; W.clear = 0; W.windy = 0;
  W.setTime = (h, cx, cz) => {
    h = (h % 24 + 24) % 24; let i = 0; while (i < K.length - 2 && K[i + 1][0] <= h) i++; const a = K[i], b = K[i + 1], f = (h - a[0]) / (b[0] - a[0]), C = (o, n) => o.copy(a[n]).lerp(b[n], f), U = sky.uniforms, L = n => lerp(a[n], b[n], f);
    C(U.top.value, 1); C(U.mid.value, 2); C(U.hor.value, 3); C(U.sunC.value, 4); const night = L(7), hz = (1 - W.clear) * .28; U.hor.value.lerp(haze, hz); U.mid.value.lerp(haze, hz * .5); U.star.value = clamp(night * 1.3 - .3, 0, 1); W.night = night;
    const day = h > 5.4 && h < 18.8, ang = day ? (h - 5.4) / 13.4 * Math.PI : ((h + (h < 6 ? 24 : 0)) - 18.8) / 10.6 * Math.PI; U.sun.value.set(Math.cos(ang) * .9, Math.max(.09, Math.sin(ang)), .42).normalize(); // terbit di timur
    scene.fog.color.copy(U.hor.value).lerp(U.mid.value, .25); scene.fog.near = lerp(60, 110, W.clear); scene.fog.far = lerp(420, 640, W.clear) * (Q.far || 1); sea.uniforms.fogC.value.copy(U.hor.value); sea.uniforms.sky.value.copy(U.mid.value).lerp(U.hor.value, .5); sea.uniforms.deep.value.set('#0a7f92').lerp(A.set('#0c1748'), night * .85); sea.uniforms.fogF.value = scene.fog.far;
    sun.color.copy(U.sunC.value); sun.intensity = L(5); hemi.intensity = L(6) * 1.15; hemi.color.copy(U.mid.value).lerp(white, .55); hemi.groundColor.copy(U.hor.value).multiplyScalar(.55); scene.environmentIntensity = lerp(1, .35, night);
    sun.target.position.set(cx, 0, cz); sun.position.set(cx, 0, cz).addScaledVector(U.sun.value, 130); if (sun.position.y < 34) sun.position.y = 34;
    const p = W.power ? 1 : .06; for (const k in W.fmats) W.fmats[k].emissiveIntensity = night * p * 1.15; W.poolMat.opacity = night * (W.power ? .8 : .08); W.pools.visible = night > .05; W.lampMat.color.set(night > .3 && W.power ? '#fff1c9' : '#c9c2b0'); nmat.color.setScalar(W.power ? lerp(.85, 1.25, night) : lerp(.7, .25, night));
  };
  W.update = (dt, t, cam) => {
    sky.uniforms.t.value = t; dome.position.copy(cam.position); seaM.position.x = Math.round(cam.position.x / 50) * 50; seaM.position.z = Math.round(cam.position.z / 50) * 50;
    for (const r of W.rotors) r.rotation.z -= dt * W.windy; W.wheel.rotation.z += dt * .12; W.cabs.forEach((c, i) => { const a = W.wheel.rotation.z + i / 12 * TAU; c.position.set(-120 + Math.cos(a) * 13, 16 + Math.sin(a) * 13 - 1, 222); });
    const ph = Math.floor(t * 2); if (ph !== lastPh) { lastPh = ph; tl.forEach((p, i) => { const s = lightAt(p[3], p[4], p[5], t);['r', 'y', 'g'].forEach((k, n) => bulbs[n].setColorAt(i, s === k ? on[k] : off[k])); }); bulbs.forEach(b => { b.instanceColor.needsUpdate = true; }); }
  };
  W.setFlags = f => { W.power = !!f.power; W.windy = f.wind ? 1.6 : .15; W.pondMat.color.set(f.water ? '#3fb8d8' : '#7a6038'); state.bridge = !!f.bridge; bm.visible = !!f.bridge; bb.visible = !f.bridge; barrier.off = !!f.bridge; W.clear = f.clear || 0; };
  W.setFlags({});
  return W;
}

/* ---------- Peta 2D ---------- */
export const MAP = { x0: -215, z0: -215, w: 620, h: 485, s: 2 };
export function drawMap(bridge) {
  const c = document.createElement('canvas'), { s } = MAP; c.width = MAP.w * s; c.height = MAP.h * s; const x = c.getContext('2d'); x.scale(s, s); x.translate(-MAP.x0, -MAP.z0);
  x.fillStyle = '#1d6f86'; x.fillRect(MAP.x0, MAP.z0, MAP.w, MAP.h); x.fillStyle = '#f0d9a6'; x.fillRect(-206, 180, 412, 74); x.fillStyle = '#6a9d58'; x.fillRect(-206, -206, 412, 392); x.beginPath(); x.arc(ISLE.x, ISLE.z, ISLE.r, 0, 7); x.fill();
  x.fillStyle = '#f7f2ff'; x.fillRect(-186, -186, 372, 372); if (bridge) x.fillRect(186, -6, 116, 12); else { x.fillRect(186, -6, 36, 12); x.fillRect(284, -6, 16, 12); }
  const C = { farm: '#b9c668', farm2: '#a88a5c', park: '#63a955', pond: '#63a955', zoo: '#7ab765', obs: '#6faf62', res: '#9b8fc0', hotel: '#d78bb0', mural: '#d78bb0', school: '#e0b25a', hq: '#ff8a5c', market: '#dba56a', harbor: '#7f93a8', harbor2: '#7f93a8', solar: '#7ab765', water: '#6fb3cc' };
  for (let r = 0; r < 6; r++) for (let k = 0; k < 6; k++) { const [a, b] = blk(r, k), t = TYPES[r][k]; x.fillStyle = C[t] || '#847aa8'; x.beginPath(); x.roundRect(a - 23, b - 23, 46, 46, 5); x.fill(); if (t === 'pond') { x.fillStyle = '#4fbfe0'; x.beginPath(); x.arc(a, b, 9, 0, 7); x.fill(); } }
  x.fillStyle = 'rgba(40,25,80,.32)'; for (const b of boxes) if (b.h > 4 && b.x1 - b.x0 > 3) x.fillRect(b.x0, b.z0, b.x1 - b.x0, b.z1 - b.z0);
  return c;
}
