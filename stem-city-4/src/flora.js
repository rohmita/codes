// Tumbuhan: pohon, semak, batu (instancing per petak), dan rumput GPU di sekitar pemain.
import * as THREE from 'three';
import { Kit, G, mat, U } from './mats.js';
import { P, H, SIZE, hAt, slopeAt, riverD, pathD, inPlace, barren, RAWA, bridges, heightTex, maskTex, CURUG } from './terrain.js';
import { rng, fbm, smooth, dist2, clamp, TAU, lerp } from './util.js';

export const colliders = new Map(); // sel 12 m -> daftar {x,z,r,y0,y1}
const CK = 12, key = (x, z) => Math.floor(x / CK) * 4096 + Math.floor(z / CK);
export function addCol(x, z, r, y0 = -99, y1 = 999) {
  const c = { x, z, r, y0, y1 };
  for (let i = Math.floor((x - r) / CK); i <= Math.floor((x + r) / CK); i++) for (let j = Math.floor((z - r) / CK); j <= Math.floor((z + r) / CK); j++) { const k = i * 4096 + j; if (!colliders.has(k)) colliders.set(k, []); colliders.get(k).push(c); }
  return c;
}
export const delCol = c => { for (const l of colliders.values()) { const i = l.indexOf(c); if (i >= 0) l.splice(i, 1); } };
export const colsAt = (x, z) => colliders.get(key(x, z)) || [];

const wob = (g, k, seed = 1) => { const p = g.attributes.position, r = {}; for (let i = 0; i < p.count; i++) { const id = [p.getX(i), p.getY(i), p.getZ(i)].map(v => v.toFixed(2)).join(); const s = (r[id] ??= 1 + (Math.sin(id.length * 9.1 + p.getX(i) * 12.9 + p.getY(i) * 78.2 + p.getZ(i) * 37.7 + seed) * 0.5) * k); p.setXYZ(i, p.getX(i) * s, p.getY(i) * s, p.getZ(i) * s); } g.computeVertexNormals(); return g; };
const puff = (k, x, y, z, r, a, b, sy = 0.72, d = 1) => k.add(wob(G.ball(1, d), 0.28, x * 3 + z), a, [x, y, z], [0, x + z, 0], [r, r * sy, r], b);

export const bentuk = {
  meranti() { // raksasa kanopi dengan akar papan
    const k = new Kit(), bark = '#8a6a4c', b2 = '#b39572';
    k.add(G.cyl(0.55, 0.95, 21, 9), bark, [0, 10.5, 0], [0, 0, 0], 1, b2);
    for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; const s = new THREE.Shape(); s.moveTo(0, 0); s.lineTo(2.5, 0); s.quadraticCurveTo(0.7, 0.7, 0.35, 4.6); s.lineTo(0, 4.6); const g = new THREE.ExtrudeGeometry(s, { depth: 0.22, bevelEnabled: false }); g.translate(0.55, -0.3, -0.11); k.add(g, bark, [0, 0, 0], [0, a, 0], 1, b2); }
    for (let i = 0; i < 5; i++) { const a = i * 2.4, r = 3.4 + (i % 2); k.rod([0, 15.5 + i * 0.9, 0], [Math.cos(a) * r, 19.5 + i * 0.8, Math.sin(a) * r], 0.3, 0.16, bark, 5); puff(k, Math.cos(a) * r, 20.6 + i * 0.8, Math.sin(a) * r, 3.3 - i * 0.12, '#1f6b34', '#6fc04a', 0.6); }
    puff(k, 0, 25.2, 0, 4.1, '#2a7f3b', '#93d455', 0.55);
    return k.geo();
  },
  rindang() {
    const k = new Kit(); k.add(G.cyl(0.3, 0.55, 7, 7), '#7a5638', [0, 3.5, 0], [0, 0, 0.05], 1, '#a57a50');
    k.rod([0, 4.4, 0], [2.2, 7.2, 0.6], 0.2, 0.12, '#8a6442', 5); k.rod([0, 5, 0], [-1.9, 7.6, -0.9], 0.2, 0.12, '#8a6442', 5);
    puff(k, 2.3, 7.8, 0.6, 2.3, '#237a3c', '#7ccb4c'); puff(k, -2, 8.3, -1, 2.5, '#1d6f3b', '#6fc24b'); puff(k, 0.2, 9.8, 0.5, 2.9, '#2b8a41', '#a4db58'); puff(k, -0.4, 7.4, 2.1, 1.7, '#1d6f3b', '#66b94a');
    return k.geo();
  },
  berbunga() {
    const k = new Kit(); k.add(G.cyl(0.24, 0.42, 6, 7), '#6d5140', [0, 3, 0], [0, 0, -0.06], 1, '#a08065');
    puff(k, 1.5, 6.6, 0.3, 1.9, '#e8622c', '#ffb545'); puff(k, -1.4, 7, -0.6, 2.1, '#d94a2b', '#ff9b3d'); puff(k, 0.1, 8.1, 0.5, 2.1, '#f07a2f', '#ffd05a'); puff(k, 0, 6.1, -1.2, 1.5, '#2b8a41', '#7ccb4c');
    return k.geo();
  },
  palem() {
    const k = new Kit(); let x = 0; for (let i = 0; i < 6; i++) { const n = x + 0.05 + i * 0.05; k.rod([x, i * 1.5, 0], [n, i * 1.5 + 1.55, 0], 0.26 - i * 0.02, 0.24 - i * 0.02, i % 2 ? '#a98a62' : '#8f7150', 7); x = n; }
    for (let i = 0; i < 11; i++) k.add(G.leaf(3.6, 0.85, 0.5 + (i % 3) * 0.12, 5), i % 2 ? '#3c9c45' : '#2e8a3e', [x, 9.1, 0], [0, i / 11 * TAU, 0.35 - (i % 3) * 0.2], 1, '#8fd552');
    for (let i = 0; i < 3; i++) k.add(G.ball(0.24, 1), '#d98a2b', [x + Math.cos(i * 2) * 0.32, 8.75, Math.sin(i * 2) * 0.32]);
    return k.geo();
  },
  pisang() {
    const k = new Kit(); k.add(G.cyl(0.16, 0.24, 2.4, 7), '#8fae4a', [0, 1.2, 0], [0, 0, 0], 1, '#b9d162');
    for (let i = 0; i < 8; i++) k.add(G.leaf(2.6, 0.95, 0.42, 5), i % 2 ? '#4fb648' : '#3aa243', [0, 2.3, 0], [0, i * 2.4, 0.95 - i * 0.09], 1, '#b7e35c');
    k.rod([0, 2.3, 0], [0.7, 1.7, 0.2], 0.05, 0.05, '#7d9a3e', 4); k.add(G.cone(0.16, 0.5, 6), '#8e2f5c', [0.75, 1.3, 0.2], [Math.PI, 0, 0]); k.add(G.ball(0.26, 1), '#ffd23f', [0.7, 1.75, 0.2], [0, 0, 0], [1, 0.8, 1]);
    return k.geo();
  },
  bambu() {
    const k = new Kit(), R = rng(5);
    for (let i = 0; i < 9; i++) { const a = R() * TAU, r = R() * 1.1, x = Math.cos(a) * r, z = Math.sin(a) * r, hh = 7 + R() * 4, tx = x * 1.9, tz = z * 1.9; k.rod([x, 0, z], [tx, hh, tz], 0.11, 0.07, i % 2 ? '#a9bf4a' : '#8fb043', 5, '#cfe06a'); for (let j = 0; j < 4; j++) { const t = 0.5 + j * 0.15; k.add(G.leaf(1.5, 0.3, 0.5, 3), '#6fbf48', [lerp(x, tx, t), hh * t, lerp(z, tz, t)], [0, R() * TAU, 0.3], 1, '#c5e86a'); } }
    return k.geo();
  },
  pakuPohon() {
    const k = new Kit(); k.add(G.cyl(0.18, 0.26, 3.4, 7), '#5b4231', [0, 1.7, 0], [0, 0, 0], 1, '#7a5a40');
    for (let i = 0; i < 12; i++) k.add(G.leaf(2.5, 0.6, 0.45, 5), i % 2 ? '#4a9f56' : '#36894e', [0, 3.4, 0], [0, i / 12 * TAU, 0.55 - (i % 3) * 0.18], 1, '#9ad86d');
    return k.geo();
  },
  cemara() {
    const k = new Kit(); k.add(G.cyl(0.14, 0.3, 9, 6), '#6b5645', [0, 4.5, 0]);
    for (let i = 0; i < 6; i++) k.add(wob(G.cone(1.7 - i * 0.24, 1.7, 7), 0.15, i), '#2b6d57', [0, 3 + i * 1.15, 0], [0, i, 0], 1, '#6fae78');
    return k.geo();
  },
  bakau() {
    const k = new Kit(); for (let i = 0; i < 7; i++) { const a = i / 7 * TAU; k.rod([Math.cos(a) * 1.5, -1.2, Math.sin(a) * 1.5], [Math.cos(a) * 0.15, 2, Math.sin(a) * 0.15], 0.09, 0.13, '#7d5a45', 5); }
    k.add(G.cyl(0.18, 0.28, 3, 6), '#8a6650', [0, 3, 0]); puff(k, 0.9, 5, 0.3, 1.7, '#2f7d46', '#86c85a'); puff(k, -0.9, 5.3, -0.4, 1.8, '#2a7442', '#79bf55'); puff(k, 0, 6, 0.3, 1.7, '#378c4a', '#a4d962'); return k.geo();
  },
  semak() { const k = new Kit(); puff(k, 0, 0.55, 0, 1, '#22703a', '#74c44c', 0.8); puff(k, 0.8, 0.4, 0.3, 0.7, '#2a7f3b', '#8fd253', 0.8); puff(k, -0.6, 0.45, -0.5, 0.75, '#22703a', '#66b94a', 0.8); return k.geo(); },
  talas() { const k = new Kit(); for (let i = 0; i < 7; i++) { const a = i * 2.4, r = 0.3 + i * 0.07; k.rod([0, 0, 0], [Math.cos(a) * r, 0.8 + (i % 3) * 0.25, Math.sin(a) * r], 0.04, 0.03, '#79a94a', 4); k.add(G.leaf(1.15, 0.95, 0.3, 4), i % 3 ? '#2f9a4a' : '#47b04a', [Math.cos(a) * r * 0.6, 0.85 + (i % 3) * 0.25, Math.sin(a) * r * 0.6], [0, -a, 0.12], 1, '#a6df5c'); } return k.geo(); },
  batu() { const k = new Kit(); k.add(wob(G.ball(1, 1), 0.5, 3), '#6f7770', [0, 0.25, 0], [0, 0.4, 0], [1.25, 0.85, 1], '#a3ab98'); return k.geo(); },
  batuLumut() { const k = new Kit(); k.add(wob(G.ball(1, 1), 0.45, 8), '#5d6a62', [0, 0.3, 0], [0.2, 0, 0.1], [1, 1.1, 1.15], '#7fb354'); return k.geo(); },
};

const RAD = { meranti: 1.25, rindang: 0.6, berbunga: 0.5, palem: 0.36, pisang: 0.3, bambu: 1.2, pakuPohon: 0.3, cemara: 0.35, bakau: 0.4, batu: 1.1, batuLumut: 1.05 };
export const matDaun = mat({ flat: true, angin: 1, hidup: true, pudar: true, salju: true, dua: true });
const matKaku = mat({ flat: true, hidup: true, salju: true });
export const geoms = {};
export const pohonAda = []; // untuk pindai & ukur
const NAMA = { meranti: ['Meranti', 26], rindang: ['Pohon ketapang hutan', 11], berbunga: ['Pohon dadap berbunga', 9], palem: ['Palem', 10], pisang: ['Pisang hutan', 4], bambu: ['Rumpun bambu', 10], pakuPohon: ['Paku pohon', 4.5], cemara: ['Cemara gunung', 10], bakau: ['Pohon bakau', 7] };
export { NAMA };

export function buildFlora(scene) {
  for (const k in bentuk) geoms[k] = bentuk[k]();
  const R = rng(20264), cells = {}, CELL = 160;
  const put = (t, x, z, s, y = hAt(x, z), sy = s) => {
    const c = `${t}|${Math.floor((x + H) / CELL)}|${Math.floor((z + H) / CELL)}`; (cells[c] ||= []).push([x, y - 0.15, z, s, R() * TAU, sy]);
    if (RAD[t]) addCol(x, z, RAD[t] * s, y - 3, y + (t.startsWith('batu') ? 1.2 * s : 30));
    if (NAMA[t]) pohonAda.push({ t, x, z, h: NAMA[t][1] * sy });
  };
  const D = 8.2;
  for (let gz = -H + 5; gz < 352; gz += D) for (let gx = -H + 5; gx < H - 5; gx += D) {
    const x = gx + (R() - 0.5) * D * 0.9, z = gz + (R() - 0.5) * D * 0.9, y = hAt(x, z), s = slopeAt(x, z), n = fbm(x * 0.012 + 3, z * 0.012), r = R();
    if (y < 1.6 || s > 1.05 || inPlace(x, z) > 0.05 || pathD(x, z) < 4.2 || barren(x, z) > 0.1) continue;
    const dr = riverD(x, z), rw = dist2(x, z, RAWA.x, RAWA.z);
    if (dr < 3) continue;
    if (bridges.some(b => dist2(x, z, b.x, b.z) < b.L + 6) || dist2(x, z, CURUG.x, -140) < 26) continue;
    if (rw < RAWA.r + 4) { if (r < 0.3 && rw > 16) put('bakau', x, z, 0.8 + R() * 0.5); continue; }
    if (z > 300) { if (r < 0.32) put('palem', x, z, 0.85 + R() * 0.4); continue; }
    const dens = 0.42 + n * 0.55; if (r > dens) { if (R() < 0.14) put(R() < 0.5 ? 'batuLumut' : 'batu', x, z, 0.5 + R() * R() * 1.6); else if (R() < 0.35) put(R() < 0.5 ? 'semak' : 'talas', x, z, 0.8 + R() * 0.7); continue; }
    const q = R(), sc = 0.8 + R() * 0.45;
    if (y > 128) { if (q < 0.25) put('batu', x, z, 0.5 + R()); continue; }
    if (y > 62) { put(q < 0.62 ? 'cemara' : q < 0.85 ? 'pakuPohon' : 'batuLumut', x, z, sc); continue; }
    if (dr < 13 && q < 0.6) { put(q < 0.25 ? 'bambu' : q < 0.42 ? 'pisang' : 'pakuPohon', x, z, sc); continue; }
    put(q < 0.2 && n > -0.1 ? 'meranti' : q < 0.55 ? 'rindang' : q < 0.62 ? 'berbunga' : q < 0.72 ? 'palem' : q < 0.82 ? 'pisang' : q < 0.88 ? 'bambu' : 'pakuPohon', x, z, sc);
  }
  // dinding rimba di tepi peta
  for (let i = 0; i < 150; i++) { const a = R() * 3, x = a < 1 ? -372 - R() * 20 : a < 2 ? 372 + R() * 20 : (R() - 0.5) * 760, z = a < 2 ? (R() - 0.55) * 640 : -372 - R() * 20; put(R() < 0.5 ? 'meranti' : 'rindang', x, z, 1.1 + R() * 0.5); }
  // batu di sekitar air terjun dan sungai atas
  for (let i = 0; i < 46; i++) { const s = i % 2 ? 1 : -1, x = 8 + s * (9 + R() * 30), z = -152 + (R() - 0.5) * 10; put('batuLumut', x, z, 1.6 + R() * 2.6, lerp(10, 44, R()), 1.6 + R() * 2.4); }
  for (let i = 0; i < 26; i++) { const a = R() * TAU; put(i % 2 ? 'batu' : 'batuLumut', 8 + Math.cos(a) * (14 + R() * 5), -140 + Math.sin(a) * (11 + R() * 5), 0.7 + R() * 1.3); }
  const M = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), g = new THREE.Group(), tint = new THREE.Color();
  for (const c in cells) {
    const t = c.split('|')[0], l = cells[c], im = new THREE.InstancedMesh(geoms[t], t.startsWith('batu') ? matKaku : matDaun, l.length);
    l.forEach((o, i) => { im.setMatrixAt(i, M.compose(new THREE.Vector3(o[0], o[1], o[2]), q.setFromAxisAngle(up, o[4]), new THREE.Vector3(o[3], o[5], o[3]))); im.setColorAt(i, tint.setHSL(0.17 + R() * 0.1, 0.25, 0.86 + R() * 0.12)); });
    im.castShadow = t !== 'talas'; im.receiveShadow = true; im.computeBoundingSphere(); im.userData.jenis = t; g.add(im);
  }
  scene.add(g); return g;
}

/** Rumput, pakis, dan bunga kecil yang mengikuti pemain. */
export function buildRumput(scene) {
  U.uHt.value = heightTex(); U.uMk.value = maskTex();
  const R = rng(77), up = new THREE.Vector3(0, 1, 0), layers = [];
  const layer = (geo, n, ring, kanal, s0, s1) => {
    const im = new THREE.InstancedMesh(geo, mat({ flat: false, cincin: ring, kanal, hidup: true, dua: true, salju: false }), n), M = new THREE.Matrix4(), q = new THREE.Quaternion(), c = new THREE.Color();
    for (let i = 0; i < n; i++) { const s = s0 + R() * (s1 - s0); im.setMatrixAt(i, M.compose(new THREE.Vector3(R() * ring, 0, R() * ring), q.setFromAxisAngle(up, R() * TAU), new THREE.Vector3(s, s * (0.8 + R() * 0.5), s))); im.setColorAt(i, c.setHSL(0.2 + R() * 0.09, 0.4, 0.8 + R() * 0.2)); }
    im.frustumCulled = false; im.receiveShadow = true; im.userData.n = n; scene.add(im); layers.push(im);
  };
  const up1 = g => { const n = g.attributes.normal; for (let i = 0; i < n.count; i++) n.setXYZ(i, 0, 1, 0); return g; };
  let k = new Kit(); for (let i = 0; i < 7; i++) { const a = i * 0.9 + (i % 2) * 3, g = new THREE.BufferGeometry(); const w = 0.07, hh = 0.5 + (i % 3) * 0.16, l = 0.2 + i * 0.03; g.setAttribute('position', new THREE.Float32BufferAttribute([-w, 0, 0, w, 0, 0, w * 0.6 + l * 0.35, hh * 0.6, 0, -w, 0, 0, w * 0.6 + l * 0.35, hh * 0.6, 0, l, hh, 0], 3)); g.computeVertexNormals(); k.add(g, '#3c8a34', [Math.cos(a) * 0.13, 0, Math.sin(a) * 0.13], [0, a, 0], 1, '#b4e05a'); }
  layer(up1(k.geo()), 11000, 62, 'r', 0.8, 1.6);
  k = new Kit(); for (let i = 0; i < 7; i++) k.add(G.leaf(0.95, 0.26, 0.55, 4), i % 2 ? '#2f8f45' : '#3fa04a', [0, 0.05, 0], [0, i / 7 * TAU, 0.75], 1, '#93d65a');
  layer(up1(k.geo()), 1500, 96, 'g', 0.8, 1.9);
  const bunga = [['#ff5c8a', '#ffd23f'], ['#ff9a3d', '#fff2b0'], ['#b57bff', '#ffe27a'], ['#ffffff', '#ffc93c']];
  bunga.forEach(([a, b], i) => { k = new Kit(); k.rod([0, 0, 0], [0.04, 0.5, 0], 0.018, 0.014, '#4f9a3c', 4); for (let j = 0; j < 5; j++) k.add(G.leaf(0.2, 0.14, 0.1, 2), a, [0.04, 0.5, 0], [0, j / 5 * TAU, 0.3]); k.add(G.ball(0.05, 0), b, [0.04, 0.53, 0]); layer(up1(k.geo()), 380, 90, 'b', 0.9, 1.7); });
  return { set(f) { for (const l of layers) l.count = Math.floor(l.userData.n * f); }, tampil(v) { for (const l of layers) l.visible = v; } };
}
