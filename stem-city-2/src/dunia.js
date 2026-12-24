// Dunia: tanah, kota melingkar, laut, langit, cuaca, Pulau Langit.
import { T, Rakit, MAT, atapPelana, mergeGeometries, warnai, acak, jepit, campur, halus, redam, kanvas } from './geo.js';

export const SEKTOR = [
  { id: 'pelabuhan', nama: 'Pelabuhan Nusa', warna: '#2F9BFF' },
  { id: 'mangrove', nama: 'Taman Mangrove', warna: '#2FAF66' },
  { id: 'cermin', nama: 'Taman Cermin', warna: '#FFC531' },
  { id: 'maker', nama: 'Kampung Maker', warna: '#FF8A3D' },
  { id: 'maglev', nama: 'Stasiun Maglev', warna: '#F25CA2' },
  { id: 'lontar', nama: 'Pos Lontar', warna: '#F0484E' },
  { id: 'cakra', nama: 'Pos Gunung Cakra', warna: '#8B62E8' },
  { id: 'arena', nama: 'Arena Cincin', warna: '#17B8C4' },
];
const A8 = Math.PI / 4;
export const polar = (th, r) => ({ x: Math.cos(th) * r, z: Math.sin(th) * r });
SEKTOR.forEach((s, i) => { s.th = i * A8; Object.assign(s, polar(i * A8, 222)); });
export const TEMPAT = Object.fromEntries(SEKTOR.map(s => [s.id, s]));
TEMPAT.pusat = { id: 'pusat', nama: 'Plaza Pusat', x: 0, z: 22, warna: '#5B57D9' };
TEMPAT.gunung = { id: 'gunung', nama: 'Kawah Gunung Cakra', x: 0, z: -268, warna: '#8B62E8' };
export const AIR = -1.2, GUNUNG = { x: 0, z: -395, r: 125, t: 88 };

const beda = (a, b) => { let d = (a - b) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return d; };
const pantai = th => 292 + 10 * Math.sin(3 * th + 1) + 6 * Math.sin(7 * th) + 235 * Math.exp(-((beda(th, -Math.PI / 2) / .46) ** 2));
export function tinggiTanah(x, z) {
  const r = Math.hypot(x, z);
  if (r < 92) return 0;
  if (r < 106) return -3.6;
  if (r < 196) return 0;
  const th = Math.atan2(z, x), rc = pantai(th);
  let h = (1.6 + 1.6 * Math.sin(x * .045 + 1) * Math.cos(z * .038) + 1.1 * Math.sin((x + z) * .021)) * halus(200, 248, r);
  let dp = 1e9; for (const s of SEKTOR) dp = Math.min(dp, Math.hypot(x - s.x, z - s.z));
  h *= halus(27, 44, dp);
  const dg = Math.hypot(x - GUNUNG.x, z - GUNUNG.z);
  if (dg < GUNUNG.r) { const u = 1 - dg / GUNUNG.r; h += GUNUNG.t * u ** 1.7; if (dg < 24) h -= (1 - (dg / 24) ** 2) * 20; }
  const lg = Math.hypot(x - LAGUNA.x, z - LAGUNA.z); if (lg < 24) h = campur(-2.6, h, halus(14, 24, lg));
  if (r > rc - 16) h = campur(h, -20, halus(rc - 16, rc + 46, r));
  return h;
}
export const LAGUNA = { ...polar(A8, 258), r: 17 };

/* ---------- tabrakan ---------- */
const SEL = 24, kisi = new Map();
export const kolider = [];
export function tambahKolider(k) {
  kolider.push(k); const R = k.r ?? Math.hypot(k.hx, k.hz);
  k.sel = [];
  for (let i = Math.floor((k.x - R) / SEL); i <= Math.floor((k.x + R) / SEL); i++) for (let j = Math.floor((k.z - R) / SEL); j <= Math.floor((k.z + R) / SEL); j++) { const s = i + ',' + j; if (!kisi.has(s)) kisi.set(s, []); kisi.get(s).push(k); k.sel.push(s); }
  return k;
}
export function buangKolider(k) { for (const s of k.sel || []) { const l = kisi.get(s), i = l?.indexOf(k); if (i >= 0) l.splice(i, 1); } const i = kolider.indexOf(k); if (i >= 0) kolider.splice(i, 1); }
const dekatSel = (x, z) => kisi.get(Math.floor(x / SEL) + ',' + Math.floor(z / SEL)) || [];
const lokal = (k, x, z) => { const dx = x - k.x, dz = z - k.z, c = Math.cos(k.ry || 0), s = Math.sin(k.ry || 0); return [dx * c - dz * s, dx * s + dz * c]; };
const jembatan = (x, z) => { const r = Math.hypot(x, z); if (r < 89 || r > 109) return -99; const th = Math.atan2(z, x), k = Math.round(th / A8) * A8; return Math.abs(Math.sin(th - k) * r) < 6.4 ? .08 + .9 * Math.cos((r - 99) / 10 * Math.PI / 2) : -99; };
// Permukaan tertinggi yang bisa diinjak dari ketinggian y.
export function pijakan(x, z, y, langkah = .7) {
  let h = tinggiTanah(x, z); const j = jembatan(x, z); if (j > h && y > j - 1.6) h = j;
  const rp = Math.hypot(x, z); if (rp < 41 && y > W.pulau.y - 4) h = Math.max(h, W.pulau.y);
  for (const k of dekatSel(x, z)) {
    if (k.miring) { const [a, b] = lokal(k, x, z); if (Math.abs(a) < k.hx + .1 && Math.abs(b) < k.hz + .1) { const hh = k.h0 + (k.h1 - k.h0) * jepit((b + k.hz) / (2 * k.hz), 0, 1); if (hh <= y + langkah + .5 && hh > h) h = hh; } continue; }
    if (k.h1 > y + langkah || k.h1 < h) continue;
    if (k.r !== undefined) { if (Math.hypot(x - k.x, z - k.z) < k.r + .15) h = k.h1; }
    else { const [a, b] = lokal(k, x, z); if (Math.abs(a) < k.hx + .15 && Math.abs(b) < k.hz + .15) h = k.h1; }
  }
  return h;
}
export function dorong(p, rad, tubuh = 1.6, langkah = .7) {
  let kena = false;
  for (const k of dekatSel(p.x, p.z)) {
    if (k.miring || p.y + langkah >= k.h1 || p.y + tubuh <= k.h0) continue;
    if (k.r !== undefined) {
      const dx = p.x - k.x, dz = p.z - k.z, d = Math.hypot(dx, dz) || .01, m = k.r + rad;
      if (d < m) { p.x = k.x + dx / d * m; p.z = k.z + dz / d * m; kena = true; }
    } else {
      const [a, b] = lokal(k, p.x, p.z), ox = k.hx + rad - Math.abs(a), oz = k.hz + rad - Math.abs(b);
      if (ox > 0 && oz > 0) { let na = a, nb = b; if (ox < oz) na = Math.sign(a || 1) * (k.hx + rad); else nb = Math.sign(b || 1) * (k.hz + rad);
        const c = Math.cos(k.ry || 0), s = Math.sin(k.ry || 0); p.x = k.x + na * c + nb * s; p.z = k.z - na * s + nb * c; kena = true; }
    }
  }
  return kena;
}
export function terhalang(x, y, z) { if (y < tinggiTanah(x, z) + .25) return true; for (const k of dekatSel(x, z)) { if (y > k.h1 || y < k.h0 || k.miring || k.tembus) continue; if (k.r !== undefined) { if (Math.hypot(x - k.x, z - k.z) < k.r) return true; } else { const [a, b] = lokal(k, x, z); if (Math.abs(a) < k.hx && Math.abs(b) < k.hz) return true; } } return false; }

/* ---------- keadaan ---------- */
export const W = {
  scene: new T.Scene(), jam: 7.5, jamTuju: null, laju: 1, cuaca: 'cerah', angin: 0, hujanI: 0, saljuI: 0, kabutI: 0, putih: 0, awanI: 0,
  gelap: 0, gedung: [], pohon: [], pulau: { y: 70, dasar: 70 }, tali: [], tint: null, waktu: 0,
};
const sc = W.scene, rnd = acak(77);
const uSky = { atas: { value: new T.Color() }, kaki: { value: new T.Color() }, matahari: { value: new T.Vector3() }, sinar: { value: new T.Color() }, bintang: { value: 0 }, aurora: { value: 0 }, t: { value: 0 } };
let dir, hemi, laut, langit, awan, hujan, salju, pelangi, matLampu, matJendela, matPohon, tanahMat, bulan, matAwan;

/* ---------- tekstur ---------- */
function texJendela(nyala) {
  const r = acak(5);
  const c = kanvas(512, 512, (g, w) => {
    g.fillStyle = nyala ? '#000' : '#fff'; g.fillRect(0, 0, w, w); const s = w / 8;
    for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) {
      if (i === 0 && j === 7) { r(); r(); continue; } // sel polos untuk atap
      const a = r(), b = r();
      if (nyala) { if (a < .55) { g.fillStyle = b < .7 ? '#ffd98a' : b < .88 ? '#9fe8ff' : '#ffb3d1'; g.beginPath(); g.roundRect(i * s + 13, j * s + 10, s - 26, s - 22, 12); g.fill(); } }
      else { const q = g.createLinearGradient(0, j * s, 0, (j + 1) * s); q.addColorStop(0, '#4b63a8'); q.addColorStop(1, a < .5 ? '#7fb2e8' : '#6a8fd6'); g.fillStyle = '#d9dcf2'; g.beginPath(); g.roundRect(i * s + 9, j * s + 6, s - 18, s - 14, 14); g.fill(); g.fillStyle = q; g.beginPath(); g.roundRect(i * s + 13, j * s + 10, s - 26, s - 22, 12); g.fill(); g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(i * s + 18, j * s + 14, 7, s - 34); }
    }
  });
  const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t;
}
// Motif mega mendung untuk plaza
function texPlaza(warna, pusat) {
  const U = matchMedia('(pointer:coarse)').matches ? 1024 : 1600, c = kanvas(U, U, g => {
    const w = 1024, m = 512; g.scale(U / 1024, U / 1024); g.fillStyle = '#f4f0fb'; g.fillRect(0, 0, w, w); g.translate(m, m);
    const mega = (r, s, wr) => { g.strokeStyle = wr; for (let k = 0; k < 4; k++) { g.lineWidth = 13 - k * 2.5; g.globalAlpha = 1 - k * .2; const q = s - k * 17; if (q < 8) break; g.beginPath(); g.arc(-q * .75, r, q * .62, Math.PI, 0); g.arc(q * .45, r - q * .1, q * .72, Math.PI, 0); g.stroke(); } g.globalAlpha = 1; };
    const n = pusat ? 12 : 8;
    g.strokeStyle = warna; g.lineWidth = 16; g.beginPath(); g.arc(0, 0, m - 22, 0, 7); g.stroke(); g.lineWidth = 5; g.beginPath(); g.arc(0, 0, m - 48, 0, 7); g.stroke();
    for (let i = 0; i < n; i++) { g.save(); g.rotate(i / n * Math.PI * 2); mega(-m * .62, pusat ? 92 : 116, warna); g.restore(); }
    for (let i = 0; i < 8; i++) { g.save(); g.rotate((i + .5) / 8 * Math.PI * 2); mega(-m * .3, 62, pusat ? SEKTOR[(i + 6) % 8].warna : '#5B57D9'); g.restore(); }
    g.fillStyle = warna; g.beginPath(); g.arc(0, 0, m * .1, 0, 7); g.fill();
  });
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t;
}

/* ---------- tanah ---------- */
function bangunTanah() {
  const pos = [], col = [], c = new T.Color(), c2 = new T.Color(), N = 256;
  const pita = (r0, r1, n, wr) => {
    for (let i = 0; i < n; i++) { const a = campur(r0, r1, i / n), b = campur(r0, r1, (i + 1) / n);
      for (let j = 0; j < N; j++) { const t0 = j / N * Math.PI * 2, t1 = (j + 1) / N * Math.PI * 2;
        const V = [[a, t0], [a, t1], [b, t0], [a, t1], [b, t1], [b, t0]];
        for (const [r, t] of V) { const x = Math.cos(t) * r, z = Math.sin(t) * r; const h = tinggiTanah(x, z); pos.push(x, h, z); typeof wr === 'function' ? wr(x, z, r, t, h) : c.set(wr); col.push(c.r, c.g, c.b); } } }
  };
  const TROTOAR = '#e3dff0', JALAN = '#5d6190', RUMPUT = '#86d49a';
  pita(0, 34, 1, '#e9e5f4'); pita(34, 40, 1, TROTOAR); pita(40, 52, 1, JALAN); pita(52, 57, 1, TROTOAR); pita(57, 85, 1, RUMPUT); pita(85, 91.99, 1, '#f3d9c9');
  pita(91.99, 92.01, 1, '#b9b3d6'); pita(92.01, 105.99, 1, '#4a8fb5'); pita(105.99, 106.01, 1, '#b9b3d6'); pita(106.01, 112, 1, '#f3d9c9'); pita(112, 124, 1, JALAN); pita(124, 128, 1, TROTOAR);
  pita(128, 170, 2, RUMPUT); pita(170, 174, 1, TROTOAR); pita(174, 186, 1, JALAN); pita(186, 192, 1, TROTOAR);
  const R1 = new T.Color('#86d49a'), R2 = new T.Color('#5fbf86'), PS = new T.Color('#ffe3b8'), DS = new T.Color('#3f86a3'), BT = new T.Color('#6d5a7d'), BT2 = new T.Color('#4c3f5e'), LV = new T.Color('#ff7a45');
  const luar = (x, z, r, t, h) => {
    const rc = pantai(t); c.copy(R1).lerp(R2, .5 + .5 * Math.sin(x * .07) * Math.sin(z * .06 + 2));
    const dg = Math.hypot(x - GUNUNG.x, z - GUNUNG.z); if (dg < GUNUNG.r) c.lerp(c2.copy(BT).lerp(BT2, halus(60, 20, dg)), halus(100, 66, dg)); if (dg < 17) c.copy(LV);
    c.lerp(PS, halus(rc - 24, rc - 14, r)); if (h < -1.6) c.lerp(DS, halus(-1.6, -9, h));
    const lg = Math.hypot(x - LAGUNA.x, z - LAGUNA.z); if (lg < 24) c.lerp(PS, halus(24, 17, lg) * .8);
  };
  pita(192, 340, 26, luar); pita(340, 560, 34, luar);
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new T.Float32BufferAttribute(col, 3)); 
  // normal halus dari fungsi tinggi
  const nor = new Float32Array(pos.length); for (let i = 0; i < pos.length; i += 3) { const x = pos[i], z = pos[i + 2], r = Math.hypot(x, z); if (r < 194) { nor[i + 1] = 1; continue; } const e = 1.2, dx = tinggiTanah(x + e, z) - tinggiTanah(x - e, z), dz = tinggiTanah(x, z + e) - tinggiTanah(x, z - e), l = Math.hypot(dx, 2 * e, dz); nor[i] = -dx / l; nor[i + 1] = 2 * e / l; nor[i + 2] = -dz / l; }
  g.setAttribute('normal', new T.BufferAttribute(nor, 3));
  tanahMat = new T.MeshLambertMaterial({ vertexColors: true });
  tanahMat.onBeforeCompile = s => { s.uniforms.uPutih = W.uPutih; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying float vUp;').replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\nvUp=normal.y;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uPutih;varying float vUp;').replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb=mix(diffuseColor.rgb,vec3(.95,.97,1.),uPutih*smoothstep(.6,.95,vUp)*.85);'); };
  const m = new T.Mesh(g, tanahMat); m.receiveShadow = true; sc.add(m);

  // jalan radial, jembatan, marka
  const jl = new Rakit(), jb = new Rakit();
  for (let k = 0; k < 8; k++) { const th = k * A8, ry = -th;
    for (const [a, b] of [[52, 90], [108, 112.4], [124, 174], [186, 197]]) { const p = polar(th, (a + b) / 2); jl.kotak(b - a, .06, 10, JALAN, p.x, .03, p.z, ry); jl.kotak(b - a, .1, .5, '#cfcbe6', p.x + Math.sin(th) * 5.2, .04, p.z - Math.cos(th) * 5.2, ry); jl.kotak(b - a, .1, .5, '#cfcbe6', p.x - Math.sin(th) * 5.2, .04, p.z + Math.cos(th) * 5.2, ry); }
    for (let r = 56; r < 196; r += 6) { if (r > 88 && r < 126) continue; if (r > 172 && r < 187) continue; const p = polar(th, r); jl.kotak(2.4, .04, .22, '#fff', p.x, .085, p.z, ry); }
    const n = 10; for (let i = 0; i < n; i++) { const r0 = 89 + i * 2, r1 = r0 + 2, h0 = .08 + .9 * Math.cos((r0 - 99) / 10 * Math.PI / 2), h1 = .08 + .9 * Math.cos((r1 - 99) / 10 * Math.PI / 2), p = polar(th, r0 + 1); jb.kotak(2.06, .5, 12.4, JALAN, p.x, (h0 + h1) / 2 - .25, p.z, ry, 0, Math.atan2(h1 - h0, 2)); for (const s of [-1, 1]) jb.kotak(2.06, .16, .2, SEKTOR[k].warna, p.x - Math.sin(th) * 6.1 * s, (h0 + h1) / 2 + .95, p.z + Math.cos(th) * 6.1 * s, ry, 0, Math.atan2(h1 - h0, 2)); }
    for (const s of [-1, 1]) for (const r of [90, 99, 108]) { const p = polar(th, r); jb.kotak(.25, 1.1, .25, '#fff', p.x - Math.sin(th) * 6.1 * s, r === 99 ? 1.4 : .6, p.z + Math.cos(th) * 6.1 * s, ry); }
  }
  for (const [R, n] of [[46, 40], [118, 104], [180, 160]]) for (let i = 0; i < n; i++) { const th = i / n * Math.PI * 2; if (Math.abs(Math.sin(th * 4)) * R / 4 < 5.5) continue; const p = polar(th, R); jl.kotak(.22, .04, 2.4, '#fff', p.x, .03, p.z, -th); }
  const a = jl.jadi(false); sc.add(a); const b = jb.jadi(); sc.add(b);
  // plaza
  const plaza = (x, z, r, tex) => { const g = new T.CircleGeometry(r, 64); g.rotateX(-Math.PI / 2); const m = new T.Mesh(g, new T.MeshLambertMaterial({ map: tex })); m.position.set(x, .06, z); m.receiveShadow = true; sc.add(m); };
  plaza(0, 0, 33.5, texPlaza('#5B57D9', true)); SEKTOR.forEach(s => plaza(s.x, s.z, 26, texPlaza(s.warna)));
}

/* ---------- gedung ---------- */
function uvJendela(g) { // satu sel tekstur = satu jendela 2,6 x 3,2 m
  const p = g.attributes.position, n = g.attributes.normal, uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) { const nx = n.getX(i), ny = n.getY(i), nz = n.getZ(i); if (Math.abs(ny) > .6) { uv[i * 2] = .06; uv[i * 2 + 1] = .06; } else { const u = Math.abs(nx) > Math.abs(nz) ? p.getZ(i) * Math.sign(nx) : -p.getX(i) * Math.sign(nz); uv[i * 2] = u / 2.6 / 8 + .5; uv[i * 2 + 1] = p.getY(i) / 3.2 / 8 + .125; } }
  g.setAttribute('uv', new T.BufferAttribute(uv, 2)); return g;
}
function uvBulat(g, r) { const p = g.attributes.position, n = g.attributes.normal, uv = new Float32Array(p.count * 2), keliling = Math.max(3, Math.round(Math.PI * 2 * r / 2.6)); for (let i = 0; i < p.count; i += 3) { const a = [0, 1, 2].map(k => Math.atan2(p.getZ(i + k), p.getX(i + k))); const mx = Math.max(...a); for (let k = 0; k < 3; k++) { let t = a[k]; if (mx - t > Math.PI) t += Math.PI * 2; const datar = Math.abs(n.getY(i + k)) > .8; uv[(i + k) * 2] = datar ? .06 : t / (Math.PI * 2) * keliling / 8; uv[(i + k) * 2 + 1] = datar ? .06 : p.getY(i + k) / 3.2 / 8 + .125; } } g.setAttribute('uv', new T.BufferAttribute(uv, 2)); return g; }
const badan = g => { g = g.index ? g.toNonIndexed() : g; return g; };
const kot = (w, h, d, x = 0, y = 0, z = 0, ry = 0) => { const g = new T.BoxGeometry(w, h, d); g.rotateY(ry); g.translate(x, y, z); return badan(g); };
function arketipe() {
  const L = []; const taman = (r, w, d, y, n, rr = acak(9)) => { r.kotak(w, .4, d, '#6cc98a', 0, y, 0); for (let i = 0; i < n; i++) r.bola(.7 + rr() * .5, i % 2 ? '#4fb878' : '#8fe0a2', (rr() - .5) * (w - 2), y + .8, (rr() - .5) * (d - 2), 1, 1, 1, false, 8); };
  // 0 Rumah pelana
  { const b = [uvJendela(kot(13, 12.8, 12, 0, 6.4))]; const a = new Rakit().geo(atapPelana(17, 20, 6), '#fff', 0, 12.8, 0); const t = new Rakit().kotak(14, .5, 13, '#fff', 0, 12.9, 0).kotak(3, 3, .4, '#3d3a78', 0, 1.5, 6.1); for (const s of [-1, 1]) for (const z of [-1, 1]) t.tabung(.35, .35, 13, '#fff', s * 6.9, 6.4, z * 6.6); L.push({ b, a, t, hx: 7, hz: 7, t0: 13, atap: 18, nama: 'Rumah Pelana', lantai: 4 }); }
  // 1 Menara pilin
  { const b = [], t = new Rakit(), a = new Rakit(); for (let i = 0; i < 9; i++) { b.push(uvJendela(kot(11, 3.2, 11, 0, 0, 0)).rotateY(i * .16).translate(0, 1.8 + i * 3.7, 0)); a.kotak(12.4, .5, 12.4, '#fff', 0, 3.6 + i * 3.7, 0, i * .16 + .08); } taman(t, 7, 7, 33.7, 5); L.push({ b, a, t, hx: 6.4, hz: 6.4, t0: 33.5, atap: 33.5, nama: 'Menara Pilin', lantai: 9 }); }
  // 2 Menara kapsul
  { const pts = [[5.6, 0], [6, 1], [6, 24], [5.4, 27], [3.8, 29.4], [0, 30.6]].map(p => new T.Vector2(...p)); const b = [uvBulat(badan(new T.LatheGeometry(pts, 24)), 6)]; const a = new Rakit(); for (const y of [6.4, 12.8, 19.2]) a.cincin(6.2, .45, '#fff', 0, y, 0, 0, Math.PI / 2); a.cincin(8.4, .3, '#fff', 0, 25, 0, 0, Math.PI / 2 + .25); const t = new Rakit().tabung(.12, .2, 5, '#fff', 0, 33, 0).bola(.6, '#ffe08a', 0, 35.6, 0, 1, 1, 1, true, 10); L.push({ b, a, t, hx: 6, hz: 6, r: 6.2, t0: 29, atap: 30, nama: 'Menara Kapsul', lantai: 9 }); }
  // 3 Terasering
  { const b = [], t = new Rakit(), a = new Rakit(); [[17, 15], [13, 11.5], [9, 8]].forEach(([w, d], i) => { b.push(uvJendela(kot(w, 6.4, d, 0, 3.2 + i * 6.4, 0))); taman(t, w - .2, d - .2, 6.5 + i * 6.4, 9 - i * 2, acak(20 + i)); a.kotak(w + .6, .5, .5, '#fff', 0, 6.8 + i * 6.4, d / 2).kotak(w + .6, .5, .5, '#fff', 0, 6.8 + i * 6.4, -d / 2).kotak(.5, .5, d + .6, '#fff', w / 2, 6.8 + i * 6.4, 0).kotak(.5, .5, d + .6, '#fff', -w / 2, 6.8 + i * 6.4, 0); }); L.push({ b, a, t, hx: 8.6, hz: 7.6, t0: 19, atap: 19.6, nama: 'Gedung Terasering', lantai: 6 }); }
  // 4 Gapura langit
  { const b = [uvJendela(kot(5.5, 22.4, 9, -6.2, 11.2)), uvJendela(kot(5.5, 22.4, 9, 6.2, 11.2)), uvJendela(kot(18, 6.4, 9, 0, 25.6))]; const a = new Rakit().geo(atapPelana(12, 22, 4.5), '#fff', 0, 28.8, 0, Math.PI / 2); const t = new Rakit().kotak(18.6, .5, 9.6, '#fff', 0, 22.4, 0).kotak(18.6, .5, 9.6, '#fff', 0, 28.8, 0); L.push({ b, a, t, hx: 9.2, hz: 4.8, t0: 29, atap: 33, nama: 'Gapura Langit', lantai: 9 }); }
  // 5 Menara gelombang
  { const pts = []; for (let i = 0; i <= 26; i++) pts.push(new T.Vector2(5.4 + Math.sin(i * .62) * 1.1, i * 1.15)); pts.push(new T.Vector2(0, 30.6)); const b = [uvBulat(badan(new T.LatheGeometry(pts, 24)), 5.6)]; const a = new Rakit().kerucut(6.6, 4.4, '#fff', 0, 32.2, 0, 0, 0, 0, false, 20); const t = new Rakit(); for (let i = 0; i < 3; i++) t.tabung(6.9, 6.9, .35, '#8fe0a2', 0, 2.9 + i * 11.6, 0, 0, 0, 0, false, 24); L.push({ b, a, t, hx: 6, hz: 6, r: 6.4, t0: 30, atap: 34, nama: 'Menara Gelombang', lantai: 9 }); }
  // 6 Rumah surya kecil
  { const b = [uvJendela(kot(9, 6.4, 8, 0, 3.2))]; const a = new Rakit().kotak(10.4, .4, 10, '#fff', 0, 7.8, 0, 0, .28); const t = new Rakit(); for (let i = 0; i < 6; i++) t.kotak(2.8, .12, 3.6, '#30408f', (i % 3 - 1) * 3.1, 8.12 + (i < 3 ? 1.08 : -.06), i < 3 ? -2.1 : 2, 0, .28); t.kotak(9, 1.4, .3, '#fff', 0, 7.1, -3.8).kotak(2, 2.6, .4, '#3d3a78', 0, 1.3, 4); L.push({ b, a, t, hx: 4.7, hz: 4.3, t0: 7.6, atap: 9, nama: 'Rumah Surya', lantai: 2 }); }
  // 7 Menara layar
  { const s = new T.Shape(); s.moveTo(-5.5, 0); s.lineTo(5.5, 0); s.quadraticCurveTo(6.5, 20, -4.5, 36); s.quadraticCurveTo(-6.5, 18, -5.5, 0); const g = badan(new T.ExtrudeGeometry(s, { depth: 7, bevelEnabled: false, curveSegments: 14 })); g.translate(0, 0, -3.5); const b = [uvJendela(g)]; const a = new Rakit(); for (const z of [-3.9, 3.9]) { const c = new T.QuadraticBezierCurve3(new T.Vector3(5.5, 0, z), new T.Vector3(6.6, 20, z), new T.Vector3(-4.8, 37, z)); a.geo(new T.TubeGeometry(c, 16, .42, 6), '#fff'); } const t = new Rakit().kotak(12, .6, 8.6, '#fff', 0, .3, 0); L.push({ b, a, t, hx: 5.8, hz: 4, t0: 20, atap: 36, nama: 'Menara Layar', lantai: 11 }); }
  return L;
}
export function warnaiGedung(g, hex) { const c = new T.Color(hex); g.mesh.forEach(([m, i], n) => { m.setColorAt(i, n ? c : c.clone().lerp(new T.Color('#fff'), .45)); m.instanceColor.needsUpdate = true; }); g.warna = hex; }
export const spot = []; // tanah kosong untuk kasus dan warga
function bangunGedung() {
  const L = arketipe(), daftar = L.map(() => []);
  const taruh = (tp, th, r, sy) => daftar[tp].push({ th, r, sy });
  const baris = (R, jml, jenis, kosong) => { for (let k = 0; k < 8; k++) for (let i = 0; i < jml; i++) { const th = k * A8 + A8 * ((i + .5) / jml) + 0, lebar = 9; let t = th; const m = (lebar + 8) / R, a0 = k * A8 + m, a1 = (k + 1) * A8 - m; t = jml === 1 ? (a0 + a1) / 2 : campur(a0, a1, i / (jml - 1)); if (kosong(k, i)) { spot.push({ ...polar(t, R), th: t, r: R, k }); continue; } taruh(jenis[Math.floor(rnd() * jenis.length)], t, R, .85 + rnd() * .35); } };
  baris(71, 2, [1, 2, 5, 7, 4, 1], (k, i) => (k * 2 + i) % 8 === 3);
  baris(138, 4, [0, 3, 6, 4, 2, 0], (k, i) => (k + i * 3) % 5 === 1);
  baris(160, 4, [0, 5, 3, 7, 6, 1], (k, i) => (k * 3 + i) % 6 === 2);
  matJendela = new T.MeshLambertMaterial({ map: texJendela(false), emissiveMap: texJendela(true), emissive: 0xffffff, emissiveIntensity: 0 });
  const putih = ['#ffffff', '#fdf3ff', '#eef6ff', '#fff6ea'];
  L.forEach((A, ti) => { const D = daftar[ti]; if (!D.length) return;
    const gb = mergeGeometries(A.b.map(g => { for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k); return g; }));
    const ga = A.a.bersih().p, t = A.t.bersih();
    const mb = new T.InstancedMesh(gb, matJendela, D.length), ma = new T.InstancedMesh(ga, MAT.warna, D.length), mt = new T.InstancedMesh(t.p, MAT.warna, D.length), mn = t.n && new T.InstancedMesh(t.n, MAT.nyala, D.length);
    const M = new T.Matrix4(), Q = new T.Quaternion(), up = new T.Vector3(0, 1, 0);
    D.forEach((d, i) => { const p = polar(d.th, d.r), ry = Math.PI / 2 - d.th + (d.r === 138 ? Math.PI : 0); M.compose(new T.Vector3(p.x, 0, p.z), Q.setFromAxisAngle(up, ry), new T.Vector3(1, d.sy, 1)); [mb, ma, mt, mn].forEach(m => m && m.setMatrixAt(i, M));
      const sek = SEKTOR[Math.floor(((d.th + A8 / 2) / A8) % 8)], w = rnd() < .72 ? sek.warna : SEKTOR[Math.floor(rnd() * 8)].warna;
      mb.setColorAt(i, new T.Color(putih[Math.floor(rnd() * 4)])); ma.setColorAt(i, new T.Color(w));
      const g = { id: W.gedung.length, ...p, ry, tinggi: A.atap * d.sy, lantai: A.lantai, nama: A.nama, mesh: [[mb, i], [ma, i]], warna: w, k: null };
      if (ti === 4) { for (const s of [-6.2, 6.2]) tambahKolider({ x: p.x + Math.cos(ry) * s, z: p.z - Math.sin(ry) * s, hx: 2.9, hz: 4.6, ry, h0: 0, h1: 22.4 * d.sy }); g.k = tambahKolider({ ...p, hx: 9.2, hz: 4.7, ry, h0: 22.2 * d.sy, h1: 29 * d.sy }); }
      else g.k = tambahKolider(A.r ? { ...p, r: A.r, h0: 0, h1: A.t0 * d.sy } : { ...p, hx: A.hx, hz: A.hz, ry, h0: 0, h1: A.t0 * d.sy });
      W.gedung.push(g); });
    [mb, ma, mt, mn].forEach(m => { if (!m) return; m.castShadow = m !== mn; m.receiveShadow = true; m.computeBoundingSphere(); sc.add(m); });
  });
}

/* ---------- pohon dan lampu ---------- */
function bangunHijau() {
  const jenis = [
    new Rakit().tabung(.22, .34, 3, '#8a5f6e', 0, 1.5, 0, 0, 0, 0, false, 7).bola(1.9, '#fff', 0, 4.1, 0, 1, .85, 1, false, 9).bola(1.3, '#e6fbe6', 1.1, 3.4, .5, 1, .8, 1, false, 8).bola(1.2, '#e6fbe6', -1, 3.5, -.6, 1, .8, 1, false, 8),
    (() => { const r = new Rakit(); for (let i = 0; i < 6; i++) r.tabung(.2 - i * .012, .24 - i * .012, 1.1, i % 2 ? '#b58a72' : '#a37a66', Math.sin(i * .3) * i * .09, .55 + i * 1.05, 0, 0, 0, 0, false, 7); for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283; const g = new T.BoxGeometry(.5, .07, 3, 1, 1, 5), p = g.attributes.position; for (let j = 0; j < p.count; j++) { const z = p.getZ(j) + 1.5; p.setXYZ(j, p.getX(j) * (1.15 - z / 3), p.getY(j) + .5 * z - .24 * z * z, z); } g.computeVertexNormals(); r.geo(g, '#d8ffdc', .5, 6.4, 0, a); } return r; })(),
    new Rakit().tabung(.2, .3, 2, '#7a5668', 0, 1, 0, 0, 0, 0, false, 7).kerucut(1.8, 2.6, '#fff', 0, 2.9, 0, 0, 0, 0, false, 8).kerucut(1.4, 2.3, '#e8ffe9', 0, 4.4, 0, 0, 0, 0, false, 8).kerucut(.9, 1.9, '#fff', 0, 5.8, 0, 0, 0, 0, false, 8),
  ].map(r => r.bersih().p);
  const D = [[], [], []], bentur = (x, z, r) => W.gedung.some(g => Math.hypot(g.x - x, g.z - z) < 12 + r);
  const tambah = (t, x, z, s = 1) => D[t].push({ x, z, s });
  for (const [R, n] of [[37, 24], [88.5, 40], [109, 48], [126, 56], [172, 72], [189.5, 0]]) for (let i = 0; i < n; i++) { const th = (i + .5) / n * Math.PI * 2, o = Math.abs(Math.sin(beda(th, Math.round(th / A8) * A8)) * R); if (o < 9) continue; const p = polar(th, R); if (!bentur(p.x, p.z, -4)) tambah(R === 88.5 || R === 109 ? 1 : 0, p.x, p.z, .8 + rnd() * .35); }
  for (let i = 0; i < 430; i++) { const th = rnd() * 6.283, r = 200 + rnd() * 250, p = polar(th, r), h = tinggiTanah(p.x, p.z); if (h < .15 || h > 34) continue; if (SEKTOR.some(s => Math.hypot(s.x - p.x, s.z - p.z) < 33) || Math.hypot(p.x - LAGUNA.x, p.z - LAGUNA.z) < 26) continue; const tepi = pantai(th) - r; tambah(tepi < 26 ? 1 : h > 9 ? 2 : (rnd() < .6 ? 0 : 2), p.x, p.z, .8 + rnd() * .8); }
  for (const s of spot) for (let i = 0; i < 3; i++) { const a = rnd() * 6.28; tambah(0, s.x + Math.cos(a) * 8, s.z + Math.sin(a) * 8, .7 + rnd() * .4); }
  const M = new T.Matrix4(), hijau = ['#3fae74', '#5cc587', '#8ed977', '#2f9c7a', '#f7a8c4', '#ffd166'];
  matPohon = MAT.warna.clone();
  D.forEach((l, t) => { const m = new T.InstancedMesh(jenis[t], matPohon, l.length + 40); m.count = l.length; l.forEach((d, i) => { M.makeRotationY(rnd() * 6.28).scale(new T.Vector3(d.s, d.s, d.s)); M.setPosition(d.x, tinggiTanah(d.x, d.z) - .05, d.z); m.setMatrixAt(i, M); m.setColorAt(i, new T.Color(hijau[t === 1 ? Math.floor(rnd() * 3) : rnd() < .13 ? 4 + (rnd() < .4 ? 1 : 0) : Math.floor(rnd() * 4)])); const h = tinggiTanah(d.x, d.z); tambahKolider({ x: d.x, z: d.z, r: .4 * d.s, h0: h, h1: h + 2.8 * d.s, tembus: true }); W.pohon.push({ x: d.x, z: d.z, tinggi: (t === 1 ? 7 : t === 2 ? 6.7 : 5.7) * d.s, m, i }); }); m.castShadow = true; m.receiveShadow = true; m.frustumCulled = false; sc.add(m); });
  // lampu jalan
  const lp = []; for (const [R, n] of [[53.5, 24], [111, 40], [125.4, 40], [173, 56]]) for (let i = 0; i < n; i++) { const th = (i + .25) / n * Math.PI * 2; if (Math.abs(Math.sin(beda(th, Math.round(th / A8) * A8)) * R) < 7) continue; lp.push({ ...polar(th, R), th }); }
  const r = new Rakit().tabung(.09, .13, 4.6, '#f4f1ff', 0, 2.3, 0, 0, 0, 0, false, 7).cincin(.62, .08, '#f4f1ff', 0, 5.1, 0, 0, 0, 0, false, Math.PI * 2, 18).bersih().p; const tiang = new T.InstancedMesh(r, MAT.warna, lp.length); matLampu = new T.MeshBasicMaterial({ color: 0xffffff }); const bl = new T.InstancedMesh(new T.SphereGeometry(.36, 10, 8), matLampu, lp.length);
  lp.forEach((p, i) => { M.makeRotationY(-p.th); M.setPosition(p.x, 0, p.z); tiang.setMatrixAt(i, M); M.identity().setPosition(p.x, 5.1, p.z); bl.setMatrixAt(i, M); }); tiang.castShadow = true; sc.add(tiang, bl);
  const gl = new T.BufferGeometry(); gl.setAttribute('position', new T.Float32BufferAttribute(lp.flatMap(p => [p.x, 5.1, p.z]), 3)); W.haloLampu = new T.Points(gl, new T.PointsMaterial({ map: texCahaya(), size: 9, transparent: true, opacity: 0, depthWrite: false, blending: T.AdditiveBlending, color: 0xffd9a0 })); sc.add(W.haloLampu);
}
let _tc; export function texCahaya() { return _tc ||= new T.CanvasTexture(kanvas(64, 64, g => { const q = g.createRadialGradient(32, 32, 0, 32, 32, 32); q.addColorStop(0, '#fff'); q.addColorStop(.25, 'rgba(255,255,255,.55)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, 64, 64); })); }
export function tanamPohon(x, z, y, hex = '#5cc587') { const m = W.pohon[0].m; if (m.count >= m.instanceMatrix.count) return false; const i = m.count++; const M = new T.Matrix4().setPosition(x, y, z); m.setMatrixAt(i, M); m.setColorAt(i, new T.Color(hex)); m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true; W.pohon.push({ x, z, tinggi: 5.7, m, i }); return true; }

/* ---------- bangunan khas tiap distrik ---------- */
function bangunKhas() {
  const grup = i => { const s = SEKTOR[i], g = new T.Group(); g.position.set(s.x, 0, s.z); g.rotation.y = -s.th; sc.add(g); return g; }; // +x keluar kota, +z menyamping
  const kol = (i, lx, lz, o) => { const s = SEKTOR[i], c = Math.cos(s.th), n = Math.sin(s.th); return tambahKolider({ x: s.x + lx * c - lz * n, z: s.z + lx * n + lz * c, ry: -s.th, h0: 0, ...o }); };
  // tiang jangkar (7 distrik misi)
  W.jangkar = [];
  for (let i = 0; i < 7; i++) { const s = SEKTOR[i], g = grup(i), r = new Rakit(); const X = 27, Z = 17;
    for (const a of [0, 1, 2]) { const t = a / 3 * 6.283; const c = new T.QuadraticBezierCurve3(new T.Vector3(Math.cos(t) * 3.2, 0, Math.sin(t) * 3.2), new T.Vector3(Math.cos(t) * .5, 8, Math.sin(t) * .5), new T.Vector3(Math.cos(t) * 1.7, 15, Math.sin(t) * 1.7)); r.geo(new T.TubeGeometry(c, 14, .34, 7), '#f7f4ff', X, 0, Z); }
    r.tabung(3.8, 4.2, .6, s.warna, X, .3, Z, 0, 0, 0, false, 24).cincin(1.7, .22, s.warna, X, 14.8, Z, 0, Math.PI / 2); g.add(r.jadi());
    const kr = new T.Mesh(new T.OctahedronGeometry(1.15), new T.MeshBasicMaterial({ color: '#7d7a99' })); kr.position.set(X, 15.2, Z); kr.scale.y = 1.5; g.add(kr); kol(i, X, Z, { r: 3.4, h1: 3 });
    g.updateMatrixWorld(); const p = kr.getWorldPosition(new T.Vector3());
    const tali = new T.Mesh(new T.CylinderGeometry(.5, .5, 1, 10, 1, true), new T.MeshBasicMaterial({ color: s.warna, transparent: true, opacity: .55, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide, fog: false })); tali.visible = false; sc.add(tali); W.jangkar.push({ kr, p, tali, nyala: 0, warna: s.warna, i });
  }
  // 0 Pelabuhan: mercusuar, dermaga, gudang
  { const g = grup(0), r = new Rakit(); r.tabung(2.2, 3.4, 16, '#fff', 14, 8, -20, 0, 0, 0, false, 18).tabung(2.7, 2.9, 3, '#2F9BFF', 14, 5, -20, 0, 0, 0, false, 18).tabung(2.4, 2.6, 2.6, '#2F9BFF', 14, 11.5, -20, 0, 0, 0, false, 18).tabung(3, 3, .5, '#fff', 14, 16.2, -20).tabung(1.6, 1.6, 2.4, '#ffe08a', 14, 17.6, -20, 0, 0, 0, true).kerucut(2.6, 2.4, '#ff6a5e', 14, 20, -20); kol(0, 14, -20, { r: 3.2, h1: 16 });
    r.kotak(82, .5, 7, '#e8c79a', 67, .1, 0); for (let i = 0; i < 9; i++) for (const z of [-3, 3]) r.tabung(.3, .3, 14, '#a9825e', 32 + i * 9, -6.6, z, 0, 0, 0, false, 8); kol(0, 67, 0, { hx: 41, hz: 3.5, h0: -.3, h1: .35 });
    r.kotak(12, 6, 9, '#f4f8ff', -6, 3, 20).geo(atapPelana(12, 16, 3.4), '#2F9BFF', -6, 6, 20, Math.PI / 2); kol(0, -6, 20, { hx: 6, hz: 4.5, h1: 7 });
    r.tabung(.25, .3, 9, '#fff', 104, 4.5, -2.8).kotak(4, .3, .3, '#fff', 105, 8.8, -2.8); g.add(r.jadi()); }
  // 1 Mangrove: jalan papan, rumah panggung
  { const g = grup(1), r = new Rakit(), q = acak(3); for (let i = 0; i < 26; i++) { const a = q() * 6.283, R = 15 + q() * 7, x = 36 + Math.cos(a) * R, z = Math.sin(a) * R; if (x < 25 && Math.abs(z) < 5) continue; for (let k = 0; k < 5; k++) { const b = k / 5 * 6.283; r.tabung(.07, .1, 2.6, '#8f6a5f', x + Math.cos(b) * .6, .1, z + Math.sin(b) * .6, 0, Math.sin(b) * .5, -Math.cos(b) * .5, false, 5); } r.tabung(.16, .2, 1.8, '#8f6a5f', x, 2, z, 0, 0, 0, false, 6).bola(1.5 + q() * .5, q() < .5 ? '#2fa36b' : '#53bd7c', x, 3.6, z, 1.1, .75, 1.1, false, 8); }
    r.kotak(16, .3, 3, '#d9b48c', 28, .35, 0).cincin(6, .15, '#d9b48c', 36, .45, 0, 0, Math.PI / 2); kol(1, 28, 0, { hx: 8, hz: 1.5, h1: .5 });
    r.kotak(9, 5, 8, '#fff7ec', -8, 4.4, -19).geo(atapPelana(12, 14, 4.4), '#2FAF66', -8, 6.9, -19); for (const a of [-3.5, 3.5]) for (const b of [-3, 3]) r.tabung(.3, .3, 2, '#a9825e', -8 + a, 1, -19 + b); kol(1, -8, -19, { hx: 4.6, hz: 4.1, h1: 7 }); g.add(r.jadi()); }
  // 2 Cermin: piramida kaca
  { const g = grup(2), r = new Rakit(); r.kotak(15, .5, 15, '#fff', -4, .25, 21); g.add(r.jadi()); const pk = new T.Mesh(new T.ConeGeometry(9.5, 12, 4), MAT.kaca); pk.position.set(-4, 6.4, 21); pk.rotation.y = Math.PI / 4; g.add(pk); const ed = new T.LineSegments(new T.EdgesGeometry(pk.geometry), new T.LineBasicMaterial({ color: '#FFC531' })); ed.position.copy(pk.position); ed.rotation.copy(pk.rotation); g.add(ed); kol(2, -4, 21, { hx: 6.4, hz: 6.4, h1: 6 });
    const p = new Rakit(); ['#F0484E', '#FF8A3D', '#FFC531', '#2FAF66', '#2F9BFF', '#8B62E8'].forEach((w, i) => p.cincin(5.5 + i * .7, .34, w, -10, 0, -20, Math.PI / 2, 0, 0, true, Math.PI, 40)); g.add(p.jadi()); }
  // 3 Kampung Maker: hanggar bengkel, rumah tokoh
  { const g = grup(3), r = new Rakit(); r.kotak(16, 8, 14, '#fff4e8', -4, 4, -23).geo(atapPelana(19, 20, 6), '#FF8A3D', -4, 8, -23).kotak(.3, 6, 8, '#4b4790', 4.1, 3, -23); for (let i = 0; i < 3; i++) { r.cincin(1.5 - i * .25, .34, ['#17B8C4', '#F25CA2', '#FFC531'][i], 4.4, 5.6 + (i % 2), -28 + i * 4.8, Math.PI / 2); } kol(3, -4, -23, { hx: 8, hz: 7, h1: 9 });
    r.kotak(9, 5.4, 9, '#eef3ff', -6, 2.7, 22).geo(atapPelana(12.5, 14, 4.6), '#5B57D9', -6, 5.4, 22).kotak(.2, 2.6, 1.6, '#F0484E', -1.4, 1.3, 22); kol(3, -6, 22, { hx: 4.6, hz: 4.6, h1: 7 }); g.add(r.jadi()); }
  // 4 Stasiun Maglev: rel cincin mengelilingi kota
  { const r = new Rakit(); r.geo(new T.TorusGeometry(189.4, .55, 8, 200), '#fff', 0, 8, 0, 0, Math.PI / 2).geo(new T.TorusGeometry(188.4, .16, 6, 200), '#F25CA2', 0, 8.55, 0, 0, Math.PI / 2).geo(new T.TorusGeometry(190.4, .16, 6, 200), '#F25CA2', 0, 8.55, 0, 0, Math.PI / 2); for (let i = 0; i < 48; i++) { const th = (i + .5) / 48 * 6.283, p = polar(th, 189.4); r.tabung(.4, .7, 8, '#e9e5f7', p.x, 4, p.z, 0, 0, 0, false, 8); tambahKolider({ ...p, r: .7, h0: 0, h1: 7.4, tembus: true }); } const m = r.jadi(); sc.add(m);
    const g = grup(4), q = new Rakit(); for (let i = 0; i < 5; i++) q.cincin(9, .35, i % 2 ? '#fff' : '#F25CA2', -8 + i * 4, 0, 19, Math.PI / 2, 0, 0, false, Math.PI, 26); q.kotak(20, .3, 12, '#fff', 0, .15, 19); g.add(q.jadi()); }
  // 5 Pos Lontar: menara pantau
  { const g = grup(5), r = new Rakit(); for (const a of [-2.2, 2.2]) for (const b of [-2.2, 2.2]) r.tabung(.22, .3, 11, '#fff', -8 + a, 5.5, -20 + b, 0, 0, 0, false, 7); r.kotak(6.6, .4, 6.6, '#F0484E', -8, 11, -20).kotak(5, 3, 5, '#fff', -8, 12.6, -20).geo(atapPelana(7.5, 9, 2.6), '#F0484E', -8, 14.1, -20); kol(5, -8, -20, { hx: 2.6, hz: 2.6, h1: 14 }); for (let i = 0; i < 6; i++) r.kotak(1.8, 1.8, 1.8, i % 2 ? '#e3b98c' : '#f0cda4', -10 + (i % 3) * 2.2, .9 + Math.floor(i / 3) * 1.8, 20); kol(5, -8, 20, { hx: 3.4, hz: 1, h1: 3.6 }); g.add(r.jadi()); }
  // 6 Pos Gunung: kubah
  { const g = grup(6), r = new Rakit(); const d = new T.SphereGeometry(8, 22, 12, 0, 6.283, 0, Math.PI / 2); r.geo(d, '#f6f2ff', -4, 0, 21).cincin(8, .4, '#8B62E8', -4, .3, 21, 0, Math.PI / 2).tabung(.2, .3, 10, '#fff', -4, 11, 21).bola(.8, '#ff6a5e', -4, 16, 21, 1, 1, 1, true); kol(6, -4, 21, { r: 8, h1: 6 }); g.add(r.jadi()); }
  // 7 Arena: gapura mulai
  { const g = grup(7), r = new Rakit(); r.cincin(8, .6, '#17B8C4', -10, 0, 0, Math.PI / 2, 0, 0, false, Math.PI).kotak(.6, 2, 9, '#fff', -10, 8.6, 0); for (let i = 0; i < 4; i++) r.kotak(3 + i * .1, .5 + i, 18, i % 2 ? '#17B8C4' : '#fff', 6 + i * 3, (.5 + i) / 2, -17); kol(7, 11, -17, { hx: 6.2, hz: 9, h1: 3 }); g.add(r.jadi()); }
  // Lift Langit di pusat kota
  { const r = new Rakit().tabung(6, 6.6, .5, '#fff', 0, .3, 0, 0, 0, 0, false, 32).cincin(6.2, .22, '#5B57D9', 0, .6, 0, 0, Math.PI / 2, 0, true); for (let i = 0; i < 3; i++) { const a = i / 3 * 6.283; r.geo(new T.TubeGeometry(new T.QuadraticBezierCurve3(new T.Vector3(Math.cos(a) * 9, 0, Math.sin(a) * 9), new T.Vector3(Math.cos(a) * 10, 9, Math.sin(a) * 10), new T.Vector3(Math.cos(a) * 4, 16, Math.sin(a) * 4)), 16, .5, 8), '#fff'); tambahKolider({ x: Math.cos(a) * 9.2, z: Math.sin(a) * 9.2, r: .9, h0: 0, h1: 8 }); } sc.add(r.jadi()); tambahKolider({ x: 0, z: 0, r: 6.2, h0: 0, h1: .56 });
    W.lift = []; for (let i = 0; i < 3; i++) { const m = new Rakit().cincin(4 - i * .3, .25, ['#17B8C4', '#F25CA2', '#FFC531'][i], 0, 0, 0, 0, Math.PI / 2, 0, true).jadi(); m.position.y = 15 + i * 2; sc.add(m); W.lift.push(m); }
    W.sinarLift = new T.Mesh(new T.CylinderGeometry(3.4, 4.6, 1, 24, 1, true), new T.MeshBasicMaterial({ color: '#b9b6ff', transparent: true, opacity: 0, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide, fog: false })); sc.add(W.sinarLift); }
  // stasiun gempa (3)
  W.stasiun = [polar(-1.9, 150), polar(-.55, 208), polar(2.05, 100 - 12)].map((p, i) => { const g = new T.Group(); const y = tinggiTanah(p.x, p.z); g.position.set(p.x, y, p.z); g.add(new Rakit().tabung(1.3, 1.6, 1.1, '#fff', 0, .55, 0).tabung(1, 1, .5, '#8B62E8', 0, 1.3, 0).tabung(.08, .08, 3, '#fff', .7, 3, 0).kotak(1.2, .7, .1, ['#F0484E', '#2F9BFF', '#2FAF66'][i], 1.3, 4.1, 0).jadi()); sc.add(g); tambahKolider({ ...p, r: 1.4, h0: y, h1: y + 1.5 }); return { ...p, y, g, nama: 'ABC'[i] }; });
  // mulut kawah berasap
  W.asap = []; for (let i = 0; i < 7; i++) { const m = new T.Sprite(new T.SpriteMaterial({ map: texCahaya(), color: '#c9b8dc', transparent: true, opacity: .3, depthWrite: false })); m.position.set(GUNUNG.x, 70, GUNUNG.z); sc.add(m); W.asap.push(m); }
}

/* ---------- Pulau Langit ---------- */
function bangunPulau() {
  const g = W.pulauG = new T.Group(), r = new Rakit(), q = acak(12);
  const btu = new T.ConeGeometry(42, 44, 28, 9); btu.rotateX(Math.PI); const p = btu.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i); if (y > 21.5) continue; const a = Math.atan2(p.getZ(i), p.getX(i)), n = 1 + .16 * Math.sin(a * 5 + y * .3) + .12 * Math.sin(a * 9 - y * .7); p.setX(i, p.getX(i) * n * 1.05); p.setZ(i, p.getZ(i) * n * 1.05); } const bn = btu.toNonIndexed(); bn.computeVertexNormals();
  r.geo(bn, '#a58fc4', 0, -22.4, 0).tabung(42, 42.5, 1.2, '#7fd8a0', 0, -.62, 0, 0, 0, 0, false, 40).tabung(43, 42, 1, '#d7b98f', 0, -1.6, 0, 0, 0, 0, false, 40);
  for (let i = 0; i < 9; i++) r.geo(new T.OctahedronGeometry(1.6 + q() * 2), ['#17e0e8', '#c7a4ff', '#ffb3d9'][i % 3], (q() - .5) * 44, -12 - q() * 12, (q() - .5) * 44, q() * 6, 0, 0, true);
  for (let i = 0; i < 16; i++) { const a = q() * 6.283, R = 27 + q() * 12; r.tabung(.2, .3, 2.6, '#8a5f6e', Math.cos(a) * R, 1.3, Math.sin(a) * R, 0, 0, 0, false, 6).bola(1.7, ['#5cc587', '#f7a8c4', '#c7a4ff'][i % 3], Math.cos(a) * R, 3.6, Math.sin(a) * R, 1, .85, 1, false, 9); }
  r.tabung(7, 7.4, 3.4, '#fff', 0, 1.7, -24, 0, 0, 0, false, 26).cincin(7.2, .3, '#5B57D9', 0, 3.4, -24, 0, Math.PI / 2).kotak(3, 2.6, .4, '#4b4790', 0, 1.3, -16.8);
  r.tabung(4.2, 4.2, .12, '#b9b6ff', 0, .06, 18, 0, 0, 0, true, 30); g.add(r.jadi());
  const kb = new T.Mesh(new T.SphereGeometry(7, 24, 12, 0, 6.283, 0, Math.PI / 2), MAT.kaca); kb.position.set(0, 3.4, -24); g.add(kb);
  // tumpukan barang yang dikumpulkan Gema
  W.tumpuk = [[-16, -4], [15, -6], [13, 14]].map(([x, z], k) => { const o = new Rakit(), qq = acak(40 + k); for (let i = 0; i < 26; i++) { const R = 4.4 * Math.sqrt(qq()) * (1 - i / 40), a = qq() * 6.283, y = .6 + i * .16, X = Math.cos(a) * R, Z = Math.sin(a) * R, w = SEKTOR[Math.floor(qq() * 8)].warna; [() => o.kotak(1.3, 1.3, 1.3, w, X, y, Z, qq() * 3, qq()), () => o.bola(.8, w, X, y, Z, 1, 1, 1, false, 9), () => o.cincin(.7, .2, w, X, y, Z, qq() * 3, qq() * 3), () => o.tabung(.4, .5, 1.6, w, X, y, Z, 0, qq(), qq())][k === 0 ? 0 : k === 1 ? 2 + i % 2 : i % 4](); } const m = o.jadi(); m.position.set(x, 0, z); g.add(m); return { m, x, z }; });
  for (let i = 0; i < 6; i++) { const m = new Rakit(), s = 3 + q() * 4; const c = new T.ConeGeometry(s, s * 1.4, 9); c.rotateX(Math.PI); m.geo(c, '#a58fc4', 0, -s * .7, 0).tabung(s, s, .5, '#7fd8a0', 0, 0, 0, 0, 0, 0, false, 12).bola(s * .3, '#5cc587', 0, s * .3, 0, 1, 1, 1, false, 8); const o = m.jadi(false), a = i / 6 * 6.283; o.position.set(Math.cos(a) * (58 + q() * 14), -8 + q() * 24, Math.sin(a) * (58 + q() * 14)); g.add(o); }
  sc.add(g);
}

/* ---------- langit, laut, cuaca ---------- */
function bangunLangit() {
  langit = new T.Mesh(new T.SphereGeometry(1400, 32, 20), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, fog: false, uniforms: uSky,
    vertexShader: 'varying vec3 d;void main(){d=position;vec4 p=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_Position=p.xyww;}',
    fragmentShader: `uniform vec3 atas,kaki,matahari,sinar;uniform float bintang,aurora,t;varying vec3 d;
      float h(vec3 p){return fract(sin(dot(p,vec3(12.98,78.2,37.7)))*43758.5);}
      void main(){vec3 n=normalize(d);float e=max(n.y,0.);vec3 c=mix(kaki,atas,pow(e,.55));float s=max(dot(n,normalize(matahari)),0.);
      c+=sinar*(pow(s,900.)*3.+pow(s,14.)*.35+pow(s,3.)*.12);
      if(bintang>.01){vec3 g=floor(n*140.);float r=h(g);vec3 f=fract(n*140.)-.5;c+=bintang*step(.985,r)*smoothstep(.32,.0,length(f))*(.6+.4*sin(t*2.+r*400.))*smoothstep(0.,.15,n.y);}
      if(aurora>.01){float a=atan(n.z,n.x);float w=sin(a*3.+t*.25)*.5+sin(a*7.-t*.18)*.25;float b=smoothstep(.26,.0,abs(n.y-.38-w*.12))*(.6+.4*sin(a*42.+t*1.2));c+=aurora*b*mix(vec3(.1,.95,.55),vec3(.75,.3,1.),smoothstep(.3,.62,n.y));}
      gl_FragColor=vec4(c,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }` }));
  langit.frustumCulled = false; langit.renderOrder = -10; sc.add(langit);
  bulan = new T.Sprite(new T.SpriteMaterial({ map: new T.CanvasTexture(kanvas(128, 128, g => { g.fillStyle = '#fff8e6'; g.beginPath(); g.arc(64, 64, 46, 0, 7); g.fill(); g.fillStyle = 'rgba(190,180,210,.5)'; [[50, 50, 9], [76, 70, 12], [58, 84, 6], [82, 46, 6]].forEach(([x, y, r]) => { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }); })), fog: false, depthWrite: false, transparent: true })); bulan.scale.setScalar(110); sc.add(bulan);
  hemi = new T.HemisphereLight(0xffffff, 0x9fc7a8, 1); sc.add(hemi);
  dir = new T.DirectionalLight(0xffffff, 2); dir.castShadow = true; dir.shadow.mapSize.set(2048, 2048); const d = dir.shadow.camera; d.left = d.bottom = -75; d.right = d.top = 75; d.near = 10; d.far = 420; dir.shadow.bias = -.0006; dir.shadow.normalBias = .06; sc.add(dir, dir.target); W.dir = dir;
  sc.fog = new T.Fog(0xffffff, 160, 950);
  // laut
  laut = new T.Mesh(new T.CircleGeometry(1500, 64).rotateX(-Math.PI / 2), new T.ShaderMaterial({ transparent: true, side: T.DoubleSide, uniforms: { t: uSky.t, a: { value: new T.Color() }, b: uSky.kaki, m: uSky.matahari, s: uSky.sinar, fc: { value: new T.Color() }, fn: { value: 100 }, ff: { value: 900 } },
    vertexShader: 'varying vec3 w;void main(){vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}',
    fragmentShader: `uniform float t,fn,ff;uniform vec3 a,b,m,s,fc;varying vec3 w;
      void main(){vec3 v=cameraPosition-w;float ds=length(v);v/=ds;vec2 p=w.xz;float k=1./(1.+ds*.006);
      vec2 g=vec2(cos(p.x*.32+t*.9)*.5+cos((p.x+p.y)*.71+t*1.3)*.4+cos(p.x*1.7-p.y*1.1+t*2.)*.3,cos(p.y*.37-t*.8)*.5+cos((p.x-p.y)*.63+t*1.1)*.4+cos(p.y*1.9+p.x*.9-t*1.7)*.3)*.16*k;
      vec3 n=normalize(vec3(-g.x,1.,-g.y));float f=pow(1.-max(abs(dot(n,v)),0.),3.);
      vec3 c=mix(a,b,f*.75);float sp=pow(max(dot(reflect(-v,n),normalize(m)),0.),140.);c+=s*sp*1.2;
      c+=.07*smoothstep(.75,1.,sin(p.x*.5+sin(p.y*.33+t)*1.7+t*.6)*sin(p.y*.42-t*.4));
      float q=smoothstep(fn,ff,ds);c=mix(c,fc,q);gl_FragColor=vec4(c,mix(.82,1.,max(f,q)));
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }` })); laut.position.y = AIR; laut.renderOrder = 2; sc.add(laut); W.laut = laut;
  // awan
  const pf = [[0, 0, 0, 7], [7, -1, 2, 5.4], [-7, -1, -1, 5.6], [3, 2.6, -2, 5], [-3, 1.8, 3, 4.6], [12, -2, 0, 3.6], [-12, -2, 1, 3.8]].map(([x, y, z, r]) => { const g = new T.IcosahedronGeometry(r, 2); g.scale(1, .68, 1); g.translate(x, y, z); g.deleteAttribute('uv'); return g; });
  matAwan = new T.MeshLambertMaterial({ color: 0xffffff, transparent: true, opacity: .94, emissive: 0xffffff, emissiveIntensity: .25 });
  awan = new T.InstancedMesh(mergeGeometries(pf), matAwan, 44); awan.frustumCulled = false; W.awanD = Array.from({ length: 44 }, () => { const a = rnd() * 6.283, r = 120 + rnd() * 620; return { x: Math.cos(a) * r, z: Math.sin(a) * r, y: 150 + rnd() * 90, s: .9 + rnd() * 1.7, a: rnd() * 6 }; }); sc.add(awan);
  // hujan dan salju dihitung di kartu grafis
  const KOTAK = 'vec3 B=vec3(70.,36.,70.);', geser = v => `vec3 p=mod(position+${v}*t-cameraPosition,B)-B*.5+cameraPosition;`;
  const N = 1500, a = new Float32Array(N * 6), o = new Float32Array(N * 2); for (let i = 0; i < N; i++) { const x = rnd() * 70, y = rnd() * 36, z = rnd() * 70; a.set([x, y, z, x, y, z], i * 6); o[i * 2 + 1] = 1; }
  const gh = new T.BufferGeometry(); gh.setAttribute('position', new T.BufferAttribute(a, 3)); gh.setAttribute('o', new T.BufferAttribute(o, 1));
  hujan = new T.LineSegments(gh, new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { t: uSky.t, i: { value: 0 }, w: { value: 0 } }, vertexShader: `uniform float t,w;attribute float o;varying float q;void main(){${KOTAK}${geser('vec3(w*8.,-34.,w*3.)')}p+=vec3(-w*.22,1.,-w*.08)*o*.9;q=o;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`, fragmentShader: 'uniform float i;varying float q;void main(){gl_FragColor=vec4(.78,.88,1.,i*.55*(1.-q*.7));}' })); hujan.frustumCulled = false; sc.add(hujan);
  const gs = new T.BufferGeometry(); gs.setAttribute('position', new T.BufferAttribute(new Float32Array(Array.from({ length: 1500 }, () => [rnd() * 70, rnd() * 36, rnd() * 70]).flat()), 3));
  salju = new T.Points(gs, new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { t: uSky.t, i: { value: 0 }, w: { value: 0 } }, vertexShader: `uniform float t,w;void main(){${KOTAK}${geser('vec3(w*6.+.4,-2.6,.6)')}p.x+=sin(t+position.y)*.6;vec4 v=viewMatrix*vec4(p,1.);gl_PointSize=min(14.,90./-v.z);gl_Position=projectionMatrix*v;}`, fragmentShader: 'uniform float i;void main(){float r=length(gl_PointCoord-.5);gl_FragColor=vec4(1.,1.,1.,i*smoothstep(.5,.2,r));}' })); salju.frustumCulled = false; sc.add(salju);
  // pelangi
  pelangi = new T.Mesh(new T.RingGeometry(300, 350, 90, 1, 0, Math.PI), new T.ShaderMaterial({ transparent: true, side: T.DoubleSide, depthWrite: false, uniforms: { i: { value: 0 } }, vertexShader: 'varying float r;void main(){r=length(position.xy);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'uniform float i;varying float r;vec3 h(float x){return clamp(abs(mod(x*6.+vec3(0.,4.,2.),6.)-3.)-1.,0.,1.);}void main(){float u=(r-300.)/50.;gl_FragColor=vec4(h((1.-u)*.78),i*.5*smoothstep(0.,.15,u)*smoothstep(1.,.85,u));}' })); pelangi.visible = false; sc.add(pelangi);
}

/* ---------- palet jam ---------- */
const PAL = [ // jam, atas, kaki, sinar, kuat, hemi langit, hemi tanah, kuat hemi, laut
  [0, '#0a0f3a', '#2b2a72', '#a9b8ff', 1.05, '#9aa3f2', '#565a92', 1.75, '#12245e'], [4.8, '#101648', '#4b3f8a', '#a9b8ff', 1, '#a0a4f2', '#5c5a94', 1.75, '#1a2f6c'],
  [6, '#4461b8', '#ffb59b', '#ffb27a', 1.7, '#ffd8d0', '#8f84a8', 1.25, '#3b7cb8'], [8, '#3594f0', '#e2f1ff', '#fff3dc', 2.9, '#eaf3ff', '#a9cbb0', 1.6, '#1f8fc4'],
  [12, '#2b86ea', '#cdeaff', '#fffaf0', 2.9, '#eaf4ff', '#a8cdb0', 1.5, '#148fc8'], [15.5, '#3b8fe8', '#ffeacb', '#fff0cf', 2.7, '#fff1e0', '#a8c4a8', 1.4, '#1a8cc0'],
  [17.6, '#5a4fb6', '#ff9d72', '#ff9a58', 2, '#ffc9b4', '#8a7496', 1.2, '#5a5fae'], [18.8, '#2a2a78', '#a0659c', '#d3a2ff', 1.1, '#b8a0ea', '#645a90', 1.55, '#2b2f7a'], [20, '#0b103e', '#2f2c78', '#a9b8ff', 1.05, '#9aa3f2', '#565a92', 1.75, '#12245e'], [24, '#0a0f3a', '#2b2a72', '#a9b8ff', 1.05, '#9aa3f2', '#565a92', 1.75, '#12245e'],
].map(p => p.map(v => typeof v === 'string' ? new T.Color(v) : v));
const abu = new T.Color('#9aa6bf'), cc = new T.Color(), MM = new T.Matrix4();
const P = { atas: new T.Color(), kaki: new T.Color(), sinar: new T.Color(), hs: new T.Color(), hg: new T.Color(), laut: new T.Color() };
export function arahMatahari(j = W.jam) { const a = (j - 6) / 12 * Math.PI; return new T.Vector3(Math.cos(a), Math.sin(a), .42).normalize(); }
export function sinarkan(warna, kali = 1) { W.kilat = kali; W.kilatW = warna; }

export function bangun() { W.uPutih = { value: 0 }; bangunLangit(); bangunTanah(); bangunGedung(); bangunHijau(); bangunKhas(); bangunPulau(); }

export function perbaruiDunia(dt, cam, fokus) {
  W.waktu += dt; uSky.t.value = W.waktu;
  if (W.jamTuju != null) { let d = W.jamTuju - W.jam; if (d < 0) d += 24; const s = Math.min(d, Math.max(2, d * 1.8) * dt); W.jam = (W.jam + s) % 24; if (d - s < .02) { W.jam = W.jamTuju; W.jamTuju = null; } } else W.jam = (W.jam + dt / 75 * W.laju) % 24;
  const j = W.jam; let i = 0; while (PAL[i + 1][0] <= j && i < PAL.length - 2) i++; const A = PAL[i], B = PAL[i + 1], u = (j - A[0]) / (B[0] - A[0]);
  P.atas.copy(A[1]).lerp(B[1], u); P.kaki.copy(A[2]).lerp(B[2], u); P.sinar.copy(A[3]).lerp(B[3], u); P.hs.copy(A[5]).lerp(B[5], u); P.hg.copy(A[6]).lerp(B[6], u); P.laut.copy(A[8]).lerp(B[8], u); let kuat = campur(A[4], B[4], u), hk = campur(A[7], B[7], u);
  W.gelap = 1 - halus(5.2, 6.6, j) + halus(17.6, 19, j);
  const c = W.cuaca; W.hujanI = redam(W.hujanI, c === 'hujan' || c === 'badai' ? 1 : 0, 1.4, dt); W.saljuI = redam(W.saljuI, c === 'salju' ? 1 : 0, 1.2, dt); W.kabutI = redam(W.kabutI, c === 'kabut' ? 1 : 0, 1, dt); W.awanI = redam(W.awanI, c === 'cerah' ? 0 : c === 'mendung' ? .8 : 1, 1.2, dt); W.putih = redam(W.putih, c === 'salju' ? 1 : 0, .35, dt); W.uPutih.value = W.putih;
  W.anginN = redam(W.anginN || 0, W.angin, 1.5, dt);
  const mendung = Math.max(W.hujanI, W.awanI * .7, W.saljuI * .6, W.kabutI * .7), terang = campur(.35, 1, 1 - W.gelap);
  cc.copy(abu).multiplyScalar(terang); P.atas.lerp(cc, mendung * .72); P.kaki.lerp(cc.multiplyScalar(1.15), mendung * .7); kuat *= 1 - mendung * .62;
  if (W.tint) { P.atas.lerp(cc.set(W.tint), .75); P.kaki.lerp(cc.set(W.tint).lerp(new T.Color('#fff'), .6), .6); }
  if (W.kilat > 0) { W.kilat -= dt * 4; const k = Math.max(0, W.kilat); P.atas.lerp(cc.set(W.kilatW || '#fff'), k * .6); hk += k * 1.6; }
  uSky.atas.value.copy(P.atas); uSky.kaki.value.copy(P.kaki); uSky.bintang.value = W.gelap * (1 - mendung); uSky.aurora.value = redam(uSky.aurora.value, W.aurora ? 1 : 0, 1, dt);
  const s = arahMatahari(), siang = s.y > -.06; uSky.matahari.value.copy(s); uSky.sinar.value.copy(P.sinar).multiplyScalar(siang ? (1 - mendung) : 0); const L = siang ? s : s.clone().multiplyScalar(-1); if (L.y < .16) { L.y = .16; L.normalize(); }
  bulan.visible = W.gelap > .05; bulan.material.opacity = W.gelap * (1 - mendung * .8); bulan.position.copy(cam.position).addScaledVector(s.clone().multiplyScalar(-1).setY(Math.max(.25, -s.y)).normalize(), 1100);
  dir.color.copy(P.sinar); dir.intensity = kuat; hemi.color.copy(P.hs); hemi.groundColor.copy(P.hg); hemi.intensity = hk;
  const g = 150 / 2048; dir.target.position.set(Math.round(fokus.x / g) * g, fokus.y, Math.round(fokus.z / g) * g); dir.position.copy(dir.target.position).addScaledVector(L, 200);
  const dalam = cam.position.y < AIR - .1 && cam.position.length() > 90; W.dalam = dalam;
  const fg = sc.fog; if (dalam) { fg.color.set('#1d7fae').multiplyScalar(campur(.35, 1, 1 - W.gelap)); fg.near = 2; fg.far = 75; } else { fg.color.copy(P.kaki); fg.near = campur(campur(190, 60, Math.max(W.hujanI, W.saljuI)), 4, W.kabutI); fg.far = campur(campur(1050, 480, Math.max(W.hujanI, W.saljuI)), 130, W.kabutI); }
  langit.position.copy(cam.position); langit.visible = !dalam; sc.background = dalam ? fg.color : null;
  const lu = laut.material.uniforms; lu.a.value.copy(P.laut).lerp(cc.set('#5b6d8c').multiplyScalar(terang), mendung * .5); lu.fc.value.copy(fg.color); lu.fn.value = fg.near; lu.ff.value = fg.far;
  matJendela.emissiveIntensity = halus(.25, .8, W.gelap + W.hujanI * .3) * 1.15; matLampu.color.set(W.gelap > .4 ? '#ffe9b8' : '#e8e4fa'); W.haloLampu.material.opacity = W.gelap * .75;
  hujan.visible = W.hujanI > .02 && !dalam; hujan.material.uniforms.i.value = W.hujanI; hujan.material.uniforms.w.value = W.anginN; salju.visible = W.saljuI > .02; salju.material.uniforms.i.value = W.saljuI; salju.material.uniforms.w.value = W.anginN;
  matAwan.color.setScalar(1).lerp(cc.set('#8b93ad'), mendung * .8).multiplyScalar(campur(.32, 1, 1 - W.gelap)); matAwan.emissive.copy(P.kaki).multiplyScalar(.7);
  const kali = 1 + W.awanI * .9; W.awanD.forEach((a, n) => { a.x += dt * (1.6 + W.anginN * 14); if (a.x > 760) a.x = -760; const sc2 = n < 24 ? a.s * kali : a.s * jepit(W.awanI * 1.6, .001, 1.6); MM.makeRotationY(a.a).scale(cc2.set(sc2, sc2, sc2)); MM.setPosition(a.x, a.y, a.z); awan.setMatrixAt(n, MM); }); awan.instanceMatrix.needsUpdate = true;
  const pi = pelangi.material.uniforms.i; pi.value = redam(pi.value, W.pelangi ? 1 : 0, 1.2, dt); pelangi.visible = pi.value > .01; if (pelangi.visible) { const h = s.clone().setY(0).normalize(); pelangi.position.set(fokus.x - h.x * 520, -70, fokus.z - h.z * 520); pelangi.lookAt(fokus.x, -70, fokus.z); }
  // pulau dan tali jangkar
  const py = W.pulau; py.y = redam(py.y, py.dasar + Math.sin(W.waktu * .5) * .6, .7, dt); W.pulauG.position.y = py.y + (W.goyang ? Math.sin(W.waktu * 30) * W.goyang : 0);
  for (const J of W.jangkar) { J.kr.rotation.y += dt * (J.nyala ? 1.6 : .2); J.kr.material.color.lerp(cc.set(J.nyala ? J.warna : '#7d7a99'), dt * 2); J.tali.visible = J.nyala > 0; if (J.nyala) { J.nyala = Math.min(1, J.nyala + dt * .4); const a = J.p, th = Math.atan2(a.z, a.x), b = cc2.set(Math.cos(th) * 30, py.y - 12, Math.sin(th) * 30), d = b.clone().sub(a), l = d.length() * J.nyala; J.tali.scale.set(1 + .25 * Math.sin(W.waktu * 4 + J.i), l, 1 + .25 * Math.sin(W.waktu * 4 + J.i)); J.tali.position.copy(a).addScaledVector(d.normalize(), l / 2); J.tali.quaternion.setFromUnitVectors(UP, d); } }
  W.lift.forEach((m, n) => { m.position.y = 14 + n * 2.4 + Math.sin(W.waktu * 1.3 + n) * .6; m.rotation.y += dt * (.4 + n * .3); });
  W.sinarLift.material.opacity = redam(W.sinarLift.material.opacity, W.liftNyala ? .35 : 0, 2, dt); W.sinarLift.scale.y = py.y; W.sinarLift.position.y = py.y / 2;
  W.asap.forEach((m, n) => { const u = (W.waktu * .05 + n / 7) % 1; m.position.set(GUNUNG.x + u * 30 * (1 + W.anginN * 2), 68 + u * 70, GUNUNG.z + Math.sin(n) * 5); m.scale.setScalar(20 + u * 52); m.material.opacity = .42 * Math.sin(u * Math.PI); });
}
const cc2 = new T.Vector3(), UP = new T.Vector3(0, 1, 0);
export function aturBayangan(on) { dir.castShadow = on; }
