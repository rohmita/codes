// Model kendaraan generik (tanpa merek): bodi SDF + lukisan panel yang diproyeksikan.
import * as THREE from 'three';
import { ell, cap, rbox, torus, cyl, poly2, uni, sub, isect, mir, meshSDF, smax } from './sdf.js';
import { palMat, finish, mergePal } from './characters.js';
import { T, canvasTex, FAB } from './textures.js';
import { rng, lerp, clamp } from './util.js';

const PX = 220;
export const CARS = {
  // side: garis samping [z,y] dari depan (+) ke belakang (-); win: poligon kaca samping
  mpv: { L: 4.4, W: 1.72, H: 1.7, wb: 1.36, wr: 0.32, side: [[2.16, 0.32], [2.2, 0.62], [2.12, 0.86], [1.3, 1.06], [0.62, 1.58], [0.2, 1.68], [-1.55, 1.68], [-2.02, 1.55], [-2.17, 1.0], [-2.2, 0.4], [-2.0, 0.3], [2.0, 0.26]], win: [[[1.18, 1.07], [0.62, 1.5], [0.26, 1.56], [0.22, 1.04]], [[0.14, 1.04], [0.18, 1.57], [-0.82, 1.57], [-0.82, 1.02]], [[-0.92, 1.02], [-0.92, 1.57], [-1.62, 1.55], [-1.9, 1.1], [-1.86, 1.05]]], cut: [0.18, -0.87], hood: 1.18, roof: [0.5, -1.7], back: 1.02 },
  taksi: { L: 4.45, W: 1.74, H: 1.47, wb: 1.38, wr: 0.32, side: [[2.17, 0.3], [2.22, 0.58], [2.1, 0.8], [1.1, 0.98], [0.42, 1.4], [0.05, 1.46], [-0.75, 1.45], [-1.45, 1.06], [-2.12, 0.98], [-2.2, 0.62], [-2.12, 0.3]], win: [[[0.95, 1.0], [0.4, 1.33], [0.12, 1.37], [0.08, 0.96]], [[0.0, 0.96], [0.04, 1.37], [-0.66, 1.36], [-1.22, 1.04], [-1.1, 0.98]]], cut: [0.04, -0.98], hood: 1.0, roof: [0.3, -0.78], back: 1.02 },
  angkot: { L: 4.0, W: 1.62, H: 1.85, wb: 1.18, wr: 0.29, side: [[1.96, 0.34], [2.0, 0.74], [1.9, 1.0], [1.42, 1.72], [1.1, 1.83], [-1.8, 1.83], [-1.96, 1.6], [-2.0, 0.5], [-1.9, 0.32]], win: [[[1.72, 1.06], [1.36, 1.62], [0.95, 1.65], [0.95, 1.04]], [[0.82, 1.04], [0.82, 1.65], [-0.3, 1.65], [-0.3, 1.04]], [[-0.4, 1.04], [-0.4, 1.65], [-1.7, 1.63], [-1.78, 1.04]]], cut: [0.88, -0.34], hood: 1.82, roof: [1.25, -1.8], back: 1.05, stripe: '#f2c230' },
  pikap: { L: 4.2, W: 1.68, H: 1.75, wb: 1.3, wr: 0.31, side: [[2.06, 0.34], [2.1, 0.7], [2.0, 0.94], [1.55, 1.12], [1.02, 1.7], [0.7, 1.76], [0.1, 1.74], [-0.02, 1.5], [-0.05, 0.98], [-2.08, 0.98], [-2.1, 0.5], [-1.95, 0.38]], win: [[[1.46, 1.12], [1.0, 1.6], [0.7, 1.64], [0.12, 1.62], [0.12, 1.06]]], cut: [1.05, 0.05], hood: 1.5, roof: [0.92, 0.12], back: 1.05, bed: true },
  patroli: { L: 4.7, W: 1.86, H: 1.82, wb: 1.42, wr: 0.37, side: [[2.28, 0.42], [2.34, 0.78], [2.26, 1.06], [1.24, 1.2], [0.74, 1.72], [0.3, 1.82], [-2.0, 1.82], [-2.22, 1.6], [-2.32, 0.9], [-2.28, 0.44]], win: [[[1.1, 1.2], [0.72, 1.62], [0.34, 1.7], [0.3, 1.16]], [[0.2, 1.16], [0.24, 1.7], [-0.78, 1.7], [-0.78, 1.16]], [[-0.9, 1.16], [-0.9, 1.7], [-1.95, 1.69], [-2.1, 1.22]]], cut: [0.24, -0.84], hood: 1.18, roof: [0.6, -2.0], back: 1.14, police: true },
};
function paintCar(k) {
  const c = CARS[k], W = 1024, HH = 1216, sx = (z) => (z + c.L / 2 + 0.1) * PX, sy = (y) => 400 - y * PX, tx = (x) => 600 + x * PX, r = rng(4), plate = 'DK ' + r.int(1000, 9999) + ' ' + r.pick(['AB', 'FK', 'QZ', 'BL']);
  const paint = (g, m) => { // m: 0 warna, 1 topeng (R cat, G kasar, B logam)
    const P = m ? 'rgb(255,72,40)' : '#ffffff', GL = m ? 'rgb(0,10,70)' : '#0b1114', BK = m ? 'rgb(0,170,0)' : '#141516', LN = m ? 'rgb(0,200,0)' : '#0a0a0a', CH = m ? 'rgb(0,60,220)' : '#c9ccd0';
    g.fillStyle = P; g.fillRect(0, 0, W, HH);
    const poly = (pts, f, s, lw = 3) => { g.beginPath(); pts.forEach(([a, b], i) => (i ? g.lineTo(a, b) : g.moveTo(a, b))); g.closePath(); if (f) { g.fillStyle = f; g.fill(); } if (s) { g.strokeStyle = s; g.lineWidth = lw; g.lineJoin = 'round'; g.stroke(); } };
    const line = (a, b, w = 2.5, s = LN) => { g.strokeStyle = s; g.lineWidth = w; g.beginPath(); g.moveTo(...a); g.lineTo(...b); g.stroke(); };
    // sisi
    if (!m && c.stripe) { g.fillStyle = c.stripe; g.fillRect(0, sy(0.98), W, 30); } if (!m && c.police) { g.fillStyle = '#20242a'; g.fillRect(0, sy(1.02), W, 60); g.fillStyle = '#fff'; g.font = '700 40px "Outfit Variable",sans-serif'; g.textAlign = 'center'; } if (m && c.stripe) { g.fillStyle = 'rgb(0,80,30)'; g.fillRect(0, sy(0.98), W, 30); } if (m && c.police) { g.fillStyle = 'rgb(0,80,30)'; g.fillRect(0, sy(1.02), W, 60); }
    g.fillStyle = BK; g.fillRect(0, sy(0.42), W, 90); for (const q of c.win) poly(q.map(([z, y]) => [sx(z), sy(y)]), GL, BK, 9);
    for (const z of c.cut) line([sx(z), sy(0.42)], [sx(z), sy(1.6)], 2.4); const by = 0.86; line([sx(c.L / 2), sy(by - 0.08)], [sx(-c.L / 2), sy(by + 0.03)], 2, m ? 'rgb(255,110,40)' : 'rgba(0,0,0,.25)');
    for (const z of c.cut.slice(0, 2)) { g.fillStyle = m ? 'rgb(120,60,120)' : '#e8e8e8'; g.beginPath(); g.roundRect(sx(z) + 14, sy(by + 0.03), 38, 11, 5); g.fill(); g.strokeStyle = LN; g.lineWidth = 1.5; g.stroke(); }
    for (const z of [c.wb, -c.wb]) { g.fillStyle = BK; g.beginPath(); g.arc(sx(z), sy(c.wr), (c.wr + 0.085) * PX, 0, 7); g.fill(); } if (!m && c.police) { g.fillStyle = '#fff'; g.fillText('PECALANG · JAGABAYA', sx(-0.1), sy(0.83)); } if (!m && k === 'taksi') { g.fillStyle = '#ffffff'; g.font = '700 44px "Outfit Variable",sans-serif'; g.textAlign = 'center'; g.fillText('TAKSI JEPUN', sx(0), sy(0.62)); } if (!m && k === 'angkot') { g.fillStyle = '#fff'; g.font = '700 34px "Outfit Variable",sans-serif'; g.textAlign = 'center'; g.fillText('BANDUNG – BALI', sx(-1.05), sy(0.66)); }
    g.fillStyle = m ? 'rgb(0,30,30)' : '#f4f1e6'; poly([[sx(c.L / 2) + 6, sy(0.76)], [sx(c.L / 2 - 0.34), sy(0.79)], [sx(c.L / 2 - 0.28), sy(0.64)], [sx(c.L / 2) + 6, sy(0.6)]], m ? 'rgb(0,30,30)' : '#eef1f2', BK, 3); poly([[sx(-c.L / 2) - 6, sy(c.back - 0.02)], [sx(-c.L / 2 + 0.2), sy(c.back - 0.04)], [sx(-c.L / 2 + 0.16), sy(c.back - 0.3)], [sx(-c.L / 2) - 6, sy(c.back - 0.32)]], m ? 'rgb(0,30,30)' : '#a81218', BK, 3);
    // atas (x ke bawah kanvas)
    const w = c.W / 2, wA = c.win[0]; if (!c.bed) line([sx(c.hood), tx(-w)], [sx(c.hood), tx(w)], 3); poly([[sx(c.hood - 0.04), tx(-w * 0.84)], [sx(c.hood - 0.04), tx(w * 0.84)], [sx(c.roof[0] + 0.02), tx(w * 0.72)], [sx(c.roof[0] + 0.02), tx(-w * 0.72)]], GL, BK, 8); poly([[sx(c.roof[1]), tx(-w * 0.7)], [sx(c.roof[1]), tx(w * 0.7)], [sx(c.bed ? 0.02 : k === 'taksi' ? -1.42 : -c.L / 2 + 0.12), tx(w * 0.78)], [sx(c.bed ? 0.02 : k === 'taksi' ? -1.42 : -c.L / 2 + 0.12), tx(-w * 0.78)]], GL, BK, 8);
    if (c.bed) { g.fillStyle = BK; g.fillRect(sx(-2.02), tx(-w + 0.08), sx(-0.08) - sx(-2.02), (c.W - 0.16) * PX); } if (!c.bed && k !== 'angkot') for (const s of [-1, 1]) line([sx(c.L / 2 - 0.1), tx(s * w * 0.66)], [sx(c.hood), tx(s * w * 0.8)], 2, m ? 'rgb(255,110,40)' : 'rgba(0,0,0,.22)');
    // depan (kiri) dan belakang (kanan)
    for (const [o, fr] of [[230, true], [740, false]]) {
      const X = (x) => o + x * PX, Y = (y) => 1210 - y * PX; g.fillStyle = BK; g.fillRect(o - 215, Y(0.42), 430, 100); const top = c.H - 0.13, bot = fr ? wA[0][1] + 0.03 : c.back + 0.08; if (!(c.bed && !fr)) poly([[X(-w * 0.82), Y(bot)], [X(w * 0.82), Y(bot)], [X(w * 0.68), Y(top)], [X(-w * 0.68), Y(top)]], GL, BK, 8);
      if (fr) { g.fillStyle = BK; g.beginPath(); g.roundRect(X(-0.46), Y(0.74), 0.92 * PX, 0.17 * PX, 12); g.fill(); for (let i = 0; i < 4; i++) line([X(-0.43), Y(0.71 - i * 0.036)], [X(0.43), Y(0.71 - i * 0.036)], 2.5, CH); g.fillStyle = BK; g.beginPath(); g.roundRect(X(-0.6), Y(0.5), 1.2 * PX, 0.12 * PX, 10); g.fill(); for (const s of [-1, 1]) { poly([[X(s * 0.5), Y(0.76)], [X(s * w * 0.97), Y(0.8)], [X(s * w * 0.97), Y(0.61)], [X(s * 0.52), Y(0.62)]], m ? 'rgb(0,25,40)' : '#dfe6ea', BK, 4); g.fillStyle = m ? 'rgb(0,20,20)' : '#ffffff'; g.beginPath(); g.arc(X(s * 0.64), Y(0.695), 14, 0, 7); g.fill(); } } else for (const s of [-1, 1]) { g.fillStyle = m ? 'rgb(0,30,30)' : '#b3141a'; g.beginPath(); g.roundRect(X(s * w * 0.84) - 22, Y(c.back), 44, 0.32 * PX, 6); g.fill(); g.fillStyle = m ? 'rgb(0,30,30)' : '#e88a22'; g.fillRect(X(s * w * 0.84) - 20, Y(c.back - 0.2), 40, 14); }
      g.fillStyle = m ? 'rgb(0,130,20)' : '#f6f6f2'; g.fillRect(X(-0.23), Y(fr ? 0.5 : 0.74), 0.46 * PX, 0.14 * PX); if (!m) { g.fillStyle = '#111'; g.font = '700 17px "Outfit Variable",sans-serif'; g.textAlign = 'center'; g.fillText(plate, X(0), Y(fr ? 0.5 : 0.74) + 21); }
    }
  };
  return [canvasTex(W, HH, (g) => paint(g, 0)), canvasTex(W, HH, (g) => paint(g, 1), { srgb: false })];
}
function carGeo(k) {
  const c = CARS[k], sd = poly2(c.side), hw = c.W / 2, belt = c.win[0][0][1] - 0.05, F = (x, y, z) => { const a = Math.abs(x), nose = Math.pow(Math.abs(z) / (c.L / 2), 5) * 0.13, tum = Math.max(0, y - belt) * 0.3 + Math.max(0, 0.55 - y) * 0.16; return smax(sd(z, y) - 0.015, a - hw + nose + tum, 0.16); };
  const f = (x, y, z) => { let d = F(x, y, z); for (const w of [c.wb, -c.wb]) d = smax(d, -Math.max(Math.hypot(z - w, y - c.wr) - c.wr - 0.065, 0.52 - Math.abs(x)), 0.025); if (c.bed) d = smax(d, -rbox(0, 1.05, -1.05, c.W - 0.17, 0.78, 1.9, 0.04)(x, y, z), 0.02); return d; };
  const mr = mir(uni(0.02, ell(hw + 0.09, belt + 0.12, c.win[0][0][0] - 0.2, 0.085, 0.075, 0.05), cap(hw - 0.05, belt + 0.05, c.win[0][0][0] - 0.18, hw + 0.05, belt + 0.09, c.win[0][0][0] - 0.2, 0.02, 0.02)));
  const g0 = meshSDF([{ id: 0, f }, { id: 1, f: mr }], [-hw - 0.24, 0.12, -c.L / 2 - 0.12], [hw + 0.24, c.H + 0.12, c.L / 2 + 0.12], 0.047), g = g0.toNonIndexed(), P = g.attributes.position, N = g.attributes.normal, R = g.attributes.region, uv = new Float32Array(P.count * 2);
  for (let i = 0; i < P.count; i += 3) {
    const nx = Math.abs(N.getX(i) + N.getX(i + 1) + N.getX(i + 2)), ny = N.getY(i) + N.getY(i + 1) + N.getY(i + 2), nz = N.getZ(i) + N.getZ(i + 1) + N.getZ(i + 2);
    for (let q = i; q < i + 3; q++) { const x = P.getX(q), y = P.getY(q), z = P.getZ(q); let u, v; if (R.getX(i)) { u = 512; v = 330 - 260; u = 0.5 * 1024; v = 20; } else if (nx > Math.abs(ny) * 0.92 && nx > Math.abs(nz) * 0.8) { u = (z + c.L / 2 + 0.1) * PX; v = 400 - y * PX; } else if (Math.abs(nz) > Math.abs(ny) * 1.35) { u = (nz > 0 ? 230 : 740) + x * PX; v = 1210 - y * PX; } else { u = (z + c.L / 2 + 0.1) * PX; v = 600 + x * PX; } uv[q * 2] = u / 1024; uv[q * 2 + 1] = 1 - v / 1216; }
  }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); return g;
}
export function wheelGeo(r, w, seg = 20, bike = false) {
  const P = [], push = (geo, col, ro) => { const g = geo.index ? geo.toNonIndexed() : geo, n = g.attributes.position.count, c = new Float32Array(n * 3), k = new THREE.Color(col); for (let i = 0; i < n; i++) c.set([k.r, k.g, k.b], i * 3); g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.deleteAttribute('uv'); P.push(g); };
  const h = w / 2, tire = new THREE.LatheGeometry([[r * 0.66, -h], [r * 0.9, -h * 1.02], [r * 0.985, -h * 0.72], [r, 0], [r * 0.985, h * 0.72], [r * 0.9, h * 1.02], [r * 0.66, h]].map(([a, b]) => new THREE.Vector2(a, b)), seg); push(tire, '#17181a'); const rim = new THREE.CylinderGeometry(r * 0.67, r * 0.67, w * 0.8, seg, 1, true); push(rim, '#7d8387'); if (!bike) { const d = new THREE.CircleGeometry(r * 0.6, seg); d.rotateX(-Math.PI / 2); d.translate(0, h * 0.35, 0); push(d, '#2a2c2f'); const d2 = d.clone(); d2.deleteAttribute('color'); d2.rotateX(Math.PI); push(d2, '#2a2c2f'); }
  for (let i = 0; i < 5; i++) { const b = new THREE.BoxGeometry(r * (bike ? 0.1 : 0.17), w * (bike ? 0.5 : 0.92), r * 0.66); b.translate(0, 0, r * 0.33); b.rotateY(i * 1.2566); push(b, '#c3c8cc'); } const hub = new THREE.CylinderGeometry(r * 0.15, r * 0.15, w * 1.02, 10); push(hub, '#aeb4b8');
  const n = P.reduce((a, g) => a + g.attributes.position.count, 0), out = new THREE.BufferGeometry(); for (const k of ['position', 'normal', 'color']) { const a = new Float32Array(n * 3); let o = 0; for (const g of P) { a.set(g.attributes[k].array, o); o += g.attributes[k].array.length; } out.setAttribute(k, new THREE.BufferAttribute(a, 3)); } out.rotateZ(Math.PI / 2); return out;
}
const PAINTS = { mpv: ['#e9ebea', '#1d2126', '#8d9499', '#7a1f22', '#24426a', '#b9b3a4'], taksi: ['#2f8fc4'], angkot: ['#2f9a4c'], pikap: ['#20303f', '#e8e6df', '#8a2a22'], patroli: ['#f0f0ec'] };

function safariGeo() { // mobil safari terbuka
  const g = [], body = uni(0.03, rbox(0, 0.66, 0, 1.56, 0.42, 3.7, 0.07), rbox(0, 0.78, 1.42, 1.3, 0.3, 0.9, 0.1, 0.12), rbox(0, 0.82, -1.5, 1.4, 0.3, 0.7, 0.08)), rib = (x, y, z) => body(x, y, z) + (Math.abs(z) < 0.95 && y < 0.8 && y > 0.5 ? Math.sin(y * 62) * 0.008 : 0);
  const fend = mir(uni(0.05, isect(0.02, sub(0.02, cyl(0.7, 0.36, 1.2, 0.47, 0.32, 'x'), cyl(0.7, 0.33, 1.2, 0.38, 0.6, 'x')), (x, y, z) => 0.3 - y), isect(0.02, sub(0.02, cyl(0.7, 0.36, -1.2, 0.47, 0.32, 'x'), cyl(0.7, 0.33, -1.2, 0.38, 0.6, 'x')), (x, y, z) => 0.3 - y)));
  g.push({ id: 0, f: sub(0.03, uni(0.04, rib, fend), rbox(0, 0.98, -0.16, 1.4, 0.72, 2, 0.06), mir(cyl(0.72, 0.33, 1.2, 0.38, 0.5, 'x')), mir(cyl(0.72, 0.33, -1.2, 0.38, 0.5, 'x'))) });
  for (const [x, z] of [[0.36, -0.02], [-0.36, -0.02], [0, -0.86]]) { const w = x ? 0.52 : 1.24; g.push({ id: 1, f: uni(0.03, rbox(x, 0.74, z, w, 0.14, 0.5, 0.05), rbox(x, 1.0, z - 0.27, w, 0.5, 0.12, 0.05, -0.14)) }); }
  g.push({ id: 2, f: mir(cap(0.71, 0.86, 0.96, 0.66, 1.42, 0.72, 0.024)) }, { id: 2, f: cap(-0.66, 1.42, 0.72, 0.66, 1.42, 0.72, 0.024) }, { id: 2, f: uni(0.01, cap(-0.76, 0.5, 1.94, 0.76, 0.5, 1.94, 0.045), cap(-0.76, 0.5, -1.92, 0.76, 0.5, -1.92, 0.045)) }, { id: 2, f: mir(cap(0.68, 0.86, -1.1, 0.66, 1.5, -0.62, 0.022)) }, { id: 2, f: cap(-0.66, 1.5, -0.62, 0.66, 1.5, -0.62, 0.022) });
  g.push({ id: 3, f: mir(ell(0.5, 0.8, 1.86, 0.1, 0.1, 0.05)) }, { id: 4, f: mir(ell(0.62, 0.78, -1.87, 0.055, 0.08, 0.03)) }, { id: 5, f: cyl(0, 0.86, 1.72, 0.3, 0.12, 'z') }, { id: 6, f: uni(0.01, torus(-0.36, 1.08, 0.5, 0.17, 0.018, 'z'), cap(-0.36, 1.08, 0.5, -0.36, 0.94, 0.8, 0.02)) }, { id: 5, f: rbox(0, 0.5, -0.1, 1.38, 0.06, 2, 0.02) });
  return finish(meshSDF(g, [-1, 0.2, -2.05], [1, 1.62, 2.05], 0.034), null, 3);
}
function maticGeo() { // skuter matik
  const g = []; g.push({ id: 0, f: uni(0.05, cap(0, 0.62, -0.72, 0, 0.6, -0.14, 0.125, 0.115), cap(0, 0.68, -0.9, 0, 0.7, -0.6, 0.075, 0.12), rbox(0, 0.4, -0.3, 0.2, 0.3, 0.32, 0.07)) });
  g.push({ id: 0, f: uni(0.04, rbox(0, 0.64, 0.42, 0.36, 0.52, 0.09, 0.04, -0.34), cap(0, 0.88, 0.36, 0, 0.62, 0.6, 0.11, 0.09), ell(0, 0.97, 0.36, 0.15, 0.085, 0.12)) }, { id: 0, f: isect(0.01, sub(0.01, cyl(0, 0.245, 0.68, 0.305, 0.15, 'x'), cyl(0, 0.245, 0.68, 0.275, 0.3, 'x')), (x, y, z) => 0.3 - y + Math.abs(z - 0.68) * 0.3) });
  g.push({ id: 1, f: uni(0.05, rbox(0, 0.765, -0.2, 0.24, 0.09, 0.36, 0.045), rbox(0, 0.8, -0.58, 0.26, 0.1, 0.44, 0.045)) }, { id: 2, f: uni(0.03, rbox(0, 0.3, 0.14, 0.3, 0.09, 0.52, 0.03), rbox(0, 0.33, -0.5, 0.17, 0.2, 0.42, 0.05), cap(0.13, 0.27, -0.45, 0.13, 0.27, -0.72, 0.05, 0.055), cap(-0.13, 0.32, -0.3, -0.14, 0.4, -0.95, 0.045, 0.055)) });
  g.push({ id: 2, f: uni(0.01, cap(0, 1.0, 0.33, -0.33, 1.06, 0.2, 0.017), cap(0, 1.0, 0.33, 0.33, 1.06, 0.2, 0.017), mir(cap(0.24, 1.05, 0.24, 0.3, 1.22, 0.24, 0.007)), mir(ell(0.31, 1.24, 0.235, 0.06, 0.036, 0.014))) }, { id: 5, f: mir(cap(0.24, 1.05, 0.23, 0.35, 1.06, 0.185, 0.022)) });
  g.push({ id: 3, f: ell(0, 0.8, 0.565, 0.085, 0.06, 0.05) }, { id: 4, f: ell(0, 0.68, -0.965, 0.07, 0.04, 0.03) }, { id: 6, f: uni(0.01, mir(cap(0.085, 0.24, 0.68, 0.07, 0.66, 0.5, 0.02)), cap(-0.16, 0.8, -0.86, 0.16, 0.8, -0.86, 0.014), mir(cap(0.14, 0.8, -0.86, 0.13, 0.78, -0.55, 0.012))) }, { id: 7, f: rbox(0, 0.52, -0.99, 0.2, 0.13, 0.015, 0.005) });
  return finish(meshSDF(g, [-0.46, 0.12, -1.1], [0.46, 1.32, 0.98], 0.021), null, 3);
}
function jukungGeo() { // perahu cadik
  const g = [], hull = (x, y, z) => { const t = clamp(z / 2.9, -1, 1), a = Math.abs(t), kee = -0.12 + Math.pow(a, 3.2) * 0.62, top = 0.46 + Math.pow(a, 2.6) * 0.62, w = 0.42 * Math.pow(Math.max(0, 1 - Math.pow(a, 2.6)), 0.7) + 0.035; const k = clamp((y - kee) / (top - kee), 0, 1), hw = w * Math.pow(k, 0.42); return Math.max(Math.abs(x) - hw, y - top, kee - y, Math.abs(z) - 2.95) * 0.8; };
  const inner = (x, y, z) => { const a = Math.abs(z) / 2.35, w = 0.33 * Math.sqrt(Math.max(0, 1 - a * a)); return Math.max(Math.abs(x) - w, 0.14 - y, Math.abs(z) - 2.3) * 0.8; };
  g.push({ id: 0, f: isect(0.01, sub(0.01, hull, inner), (x, y, z) => 0.24 - y) }, { id: 1, f: isect(0.01, sub(0.01, hull, inner), (x, y, z) => y - 0.24) }); g.push({ id: 2, f: uni(0.02, cap(0, 0.92, 2.7, 0, 1.2, 3.12, 0.06, 0.025), cap(0, 0.92, 2.7, 0, 0.72, 3.2, 0.05, 0.02), cap(0, 0.95, -2.7, 0, 1.25, -3.05, 0.05, 0.02)) }, { id: 5, f: mir(ell(0.13, 0.74, 2.45, 0.05, 0.06, 0.06)) });
  for (const z of [1.15, -1.25]) g.push({ id: 3, f: mir((x, y, Z) => Math.min(cap(0, 0.6, z, 1.25, 0.66, z, 0.035)(x, y, Z), cap(1.25, 0.66, z, 1.68, 0.02, z, 0.035)(x, y, Z))) }); g.push({ id: 3, f: mir(cap(1.7, 0.0, -2.5, 1.7, 0.02, 2.5, 0.055)) }); for (const z of [0.5, -0.55, -1.8]) g.push({ id: 4, f: rbox(0, 0.42, z, 0.74, 0.05, 0.26, 0.015) }); g.push({ id: 6, f: uni(0.02, rbox(0.0, 0.92, -2.42, 0.2, 0.28, 0.3, 0.05), cap(0, 0.8, -2.46, 0, -0.2, -2.7, 0.03)) });
  return finish(meshSDF(g, [-1.85, -0.3, -3.2], [1.85, 1.4, 3.35], 0.05), null, 2);
}
function jetGeo() { const g = [], h = (x, y, z) => { const t = clamp((z + 1.4) / 2.9, 0, 1), w = 0.5 * (1 - Math.pow(t, 3.5) * 0.93), top = 0.42 + t * 0.12, kee = -0.1 + Math.pow(t, 3) * 0.42; return smax(smax(Math.abs(x) - w, y - top, 0.08), smax(kee + Math.abs(x) * 0.35 - y, Math.abs(z - 0.02) - 1.48, 0.05), 0.05) * 0.85; }; g.push({ id: 0, f: uni(0.06, h, rbox(0, 0.55, 0.55, 0.42, 0.32, 0.8, 0.14, 0.25)) }, { id: 1, f: uni(0.05, rbox(0, 0.68, -0.45, 0.32, 0.16, 1.1, 0.06), rbox(0, 0.77, -0.85, 0.3, 0.14, 0.4, 0.05)) }, { id: 5, f: uni(0.02, cap(-0.34, 0.98, 0.32, 0.34, 0.98, 0.32, 0.022), cap(0, 0.74, 0.5, 0, 0.98, 0.32, 0.04)) }, { id: 2, f: rbox(0, 0.4, -0.4, 1.02, 0.05, 1.9, 0.02) }); return finish(meshSDF(g, [-0.65, -0.2, -1.6], [0.65, 1.12, 1.7], 0.034), null, 3); }

const cache = {};
const memo = (k, f) => (cache[k] ??= f());
export const PALS = {
  matic: () => ({ 0: ['#b3222a', 0, 0.22], 1: ['#1b1a1a', FAB.leather, 0.7], 2: ['#1f2123', 0, 0.55], 3: ['#f5f2e4', 0, 0.1], 4: ['#c3151c', 0, 0.15], 5: ['#141414', 0, 0.8], 6: ['#a9aeb2', 0, 0.3], 7: ['#f5f5f0', 0, 0.5] }),
  safari: () => ({ 0: ['#e0a02a', 0, 0.3], 1: ['#5a3a26', FAB.leather, 0.6], 2: ['#c9ced2', 0, 0.22], 3: ['#f8f4e6', 0, 0.1], 4: ['#b3141a', 0, 0.15], 5: ['#1a1b1c', 0, 0.8], 6: ['#1a1b1c', 0, 0.5] }),
  jukung: () => ({ 0: ['#1c7fb8', 0, 0.4], 1: ['#f5f1e4', 0, 0.45], 2: ['#e23b32', 0, 0.4], 3: ['#e5c27a', FAB.hair, 0.6], 4: ['#b98a57', FAB.hair, 0.7], 5: ['#f4c22b', 0, 0.4], 6: ['#26292c', 0, 0.4] }),
  jet: () => ({ 0: ['#f4f4f0', 0, 0.15], 1: ['#22262b', FAB.leather, 0.6], 2: ['#ff6a2b', 0, 0.3], 5: ['#16181a', 0, 0.7] }),
};
const PALG = { matic: maticGeo, safari: safariGeo, jukung: jukungGeo, jet: jetGeo };
export const palGeo = (k) => memo('g' + k, PALG[k]);
/** rakit kendaraan: {root, body, wheels[], steerIdx} */
export function buildVehicle(kind, color, seed = 1) {
  const root = new THREE.Group(), body = new THREE.Group(), wheels = []; root.add(body); const r = rng(seed);
  const wheel = (x, y, z, rad, w, bike) => { const g = memo('w' + rad + bike, () => wheelGeo(rad, w, bike ? 22 : 20, bike)), m = new THREE.Mesh(g, memo('wm', () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, metalness: 0.25 }))); m.castShadow = true; const p = new THREE.Group(); p.position.set(x, y, z); p.add(m); root.add(p); wheels.push({ p, m, r: rad }); };
  if (CARS[kind]) {
    const c = CARS[kind], g = memo('g' + kind, () => carGeo(kind)), [map, msk] = memo('p' + kind, () => paintCar(kind)); const mat = new THREE.MeshPhysicalMaterial({ map, roughnessMap: msk, metalnessMap: msk, roughness: 1, metalness: 1, clearcoat: 0.9, clearcoatRoughness: 0.06, color: color || r.pick(PAINTS[kind]), envMapIntensity: 1.15 });
    mat.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', 'vec3 tint = diffuseColor.rgb; vec4 mt = texture2D(map, vMapUv); float pm = texture2D(roughnessMap, vRoughnessMapUv).r; diffuseColor.rgb = mt.rgb * mix(vec3(1.0), tint, pm);'); }; mat.customProgramCacheKey = () => 'mobil';
    const m = new THREE.Mesh(g, mat); m.castShadow = m.receiveShadow = true; body.add(m); for (const z of [c.wb, -c.wb]) for (const s of [1, -1]) wheel(s * (c.W / 2 - 0.15), c.wr, z, c.wr, 0.21, false);
    if (kind === 'taksi') { const l = new THREE.Mesh(memo('tl', () => new THREE.BoxGeometry(0.5, 0.14, 0.18)), memo('tlm', () => new THREE.MeshStandardMaterial({ color: 0xfff3c0, emissive: 0xffd070, emissiveIntensity: 0.7 }))); l.position.set(0, 1.55, -0.3); body.add(l); }
    if (kind === 'patroli') { const l = new THREE.Mesh(memo('pl', () => new THREE.BoxGeometry(1.1, 0.12, 0.22)), new THREE.MeshStandardMaterial({ color: 0x2244ff, emissive: 0x2244ff, emissiveIntensity: 0 })); l.position.set(0, 1.92, -0.1); body.add(l); root.userData.siren = l; }
    root.userData.lights = [[0.62, 0.7, c.L / 2 + 0.02], [-0.62, 0.7, c.L / 2 + 0.02]]; root.userData.tails = [[0.7, c.back - 0.14, -c.L / 2 - 0.03], [-0.7, c.back - 0.14, -c.L / 2 - 0.03]];
  } else {
    const mat = palMat(PALS[kind](), { rough: 0.4, env: 1.1 }); if (color) mat.setPal({ 0: [color, 0, 0.25] }); const m = new THREE.Mesh(palGeo(kind), mat); m.castShadow = m.receiveShadow = true; body.add(m);
    if (kind === 'matic') { wheel(0, 0.245, 0.68, 0.245, 0.1, true); wheel(0, 0.245, -0.68, 0.245, 0.12, true); root.userData.lights = [[0, 0.8, 0.62]]; root.userData.tails = [[0, 0.68, -1.0]]; }
    if (kind === 'safari') { for (const z of [1.2, -1.2]) for (const s of [1, -1]) wheel(s * 0.7, 0.33, z, 0.33, 0.19, false); const w = new THREE.Mesh(memo('ws', () => { const g = new THREE.PlaneGeometry(1.32, 0.56); g.rotateX(-0.4); return g; }), memo('wsm', () => new THREE.MeshStandardMaterial({ color: 0xbfd4d8, roughness: 0.03, metalness: 0.4, transparent: true, opacity: 0.2, side: 2 }))); w.position.set(0, 1.14, 0.84); body.add(w); const b = new THREE.Mesh(memo('sb', () => { const g = finish(meshSDF([{ id: 0, f: ell(0, 0, 0, 0.27, 0.032, 1.05) }, { id: 1, f: rbox(0, 0.012, 0, 0.05, 0.05, 1.9, 0.02) }], [-0.35, -0.08, -1.15], [0.35, 0.08, 1.15], 0.03)); return g; }), memo('sbm', () => palMat({ 0: ['#f5efe0', 0, 0.2], 1: ['#e2573b', 0, 0.3] }))); b.position.set(0.3, 1.58, -0.1); b.castShadow = true; body.add(b); for (const z of [-0.62, 0.72]) { const k = new THREE.Mesh(memo('rk', () => new THREE.CylinderGeometry(0.018, 0.018, 1.34, 6).rotateZ(Math.PI / 2)), memo('rkm', () => new THREE.MeshStandardMaterial({ color: 0xc9ced2, metalness: 0.8, roughness: 0.3 }))); k.position.set(0, 1.53, z); body.add(k); } root.userData.lights = [[0.5, 0.8, 1.93], [-0.5, 0.8, 1.93]]; root.userData.tails = [[0.62, 0.78, -1.92], [-0.62, 0.78, -1.92]]; }
  }
  root.userData.body = body; root.userData.wheels = wheels; return root;
}
