// Tokoh, Zetta, kendaraan, dan bangunan. Semua dirakit dari bentuk sederhana.
import * as THREE from 'three';
import { Kit, G, mat } from './mats.js';
import { P, hAt, bridges, RAWA, CURUG } from './terrain.js';
import { TAU, lerp, rng } from './util.js';
import { addCol } from './flora.js';

export const mHidup = mat({ hangat: 0.95 }); // manusia, satwa berdarah panas
export const mBenda = mat({ hangat: 0.2 });
export const mBendaDatar = mat({ hangat: 0.16, flat: true, hidup: true });
export const mTanah = mat({ hangat: 0.1, hidup: true, salju: true });
export const glow = (c, i = 1) => { const m = mat({ basic: true, vc: false, color: c, hangat: 0.6 }); m.color.multiplyScalar(i); return m; };
const T = THREE;
const grup = (...k) => { const g = new T.Group(); k.forEach(e => g.add(e)); return g; };

export function orang(o) {
  const c = { kulit: '#b9784a', baju: '#d92b2f', tali: '#ffc21f', celana: '#1d1b4b', sepatu: '#6b4326', rambut: '#1a1233', ...o };
  const g = new T.Group(), badan = new T.Group(); g.add(badan); const m = o.mat || mHidup;
  let k = new Kit();
  k.add(G.cap(0.235, 0.3, 6, 14), c.baju, [0, 0.98, 0], [0, 0, 0], [1.08, 1, 0.8]);
  k.add(G.cyl(0.245, 0.235, 0.12, 14), c.celana, [0, 0.73, 0], [0, 0, 0], [1.02, 1, 0.8]);
  for (const s of [-1, 1]) k.add(G.box(0.07, 0.5, 0.04), c.tali, [s * 0.13, 0.98, 0.175], [-0.05, 0, 0]);
  if (o.ransel !== false) { k.add(G.box(0.36, 0.42, 0.2), c.ransel || '#2f7f6d', [0, 1.02, -0.25]); k.add(G.box(0.28, 0.14, 0.06), c.tali, [0, 0.92, -0.37]); k.add(G.cyl(0.07, 0.07, 0.42, 8), '#e9d9a6', [0, 1.28, -0.25], [0, 0, Math.PI / 2]); }
  if (o.jas) { k.add(G.cyl(0.25, 0.33, 0.5, 14), c.jas, [0, 0.8, 0], [0, 0, 0], [1.05, 1, 0.82]); }
  if (o.rok) k.add(G.cyl(0.22, 0.32, 0.62, 14), c.rok, [0, 0.52, 0], [0, 0, 0], [1, 1, 0.85]);
  badan.add(k.mesh(m));
  const kepala = new T.Group(); kepala.position.y = 1.36; k = new Kit();
  k.add(G.sph(0.29, 20, 16), c.kulit, [0, 0.2, 0], [0, 0, 0], [1, 0.98, 0.95]); k.add(G.cyl(0.09, 0.1, 0.14, 8), c.kulit, [0, -0.06, 0]);
  for (const s of [-1, 1]) {
    k.add(G.sph(0.052, 10, 8), '#14102e', [s * 0.1, 0.23, 0.258], [0, 0, 0], [0.85, 1.25, 0.5]); k.add(G.sph(0.018, 6, 5), '#ffffff', [s * 0.1 + 0.015, 0.258, 0.285]);
    k.add(G.sph(0.045, 8, 6), '#e8796a', [s * 0.17, 0.13, 0.222], [0, 0, 0], [1, 0.6, 0.4]);
    if (!c.kerudung) k.add(G.sph(0.06, 8, 6), c.kulit, [s * 0.285, 0.18, 0]);
  }
  k.add(G.tor(0.062, 0.013, 5, 12, Math.PI), '#7a2430', [0, 0.135, 0.272], [0, 0, Math.PI]); k.add(G.sph(0.03, 8, 6), c.kulit, [0, 0.185, 0.29]);
  if (c.kerudung) {
    k.add(new T.SphereGeometry(0.335, 20, 16, Math.PI / 2 + 0.92, TAU - 1.84), c.kerudung, [0, 0.2, -0.01]); k.add(new T.SphereGeometry(0.335, 20, 8, 0, TAU, 0, 0.78), c.kerudung, [0, 0.2, -0.01]); k.add(G.tor(0.262, 0.06, 7, 22), c.kerudung, [0, 0.195, 0.13], [0, 0, 0], [1, 1.05, 1]);
    k.add(G.cone(0.38, 0.42, 16), c.kerudung, [0, -0.1, 0], [0, 0, 0], [1, 1, 0.92]); if (c.pita) k.add(G.tor(0.335, 0.022, 5, 24), c.pita, [0, 0.33, -0.01], [Math.PI / 2 - 0.25, 0, 0]);
  } else if (c.jabrik) { k.add(new T.SphereGeometry(0.305, 16, 10, 0, TAU, 0, 1.5), c.rambut, [0, 0.215, -0.02], [-0.25, 0, 0]); for (let i = 0; i < 14; i++) { const a = i * 2.4, r = 0.06 + (i / 14) * 0.2; k.add(G.cone(0.075, 0.2, 5), c.rambut, [Math.cos(a) * r, 0.5 - r * 0.42, Math.sin(a) * r - 0.03], [Math.sin(a) * r * 3.4, 0, -Math.cos(a) * r * 3.4]); } }
  else if (!c.topi || c.rambutPanjang) k.add(new T.SphereGeometry(0.305, 16, 10, 0, TAU, 0, 1.55), c.rambut, [0, 0.215, -0.025], [-0.28, 0, 0]);
  if (c.sanggul) k.add(G.sph(0.13, 10, 8), c.rambut, [0, 0.36, -0.25]);
  if (c.kumis) k.add(G.cap(0.022, 0.11, 3, 6), c.kumis, [0, 0.155, 0.285], [0, 0, Math.PI / 2]);
  if (c.kacamata) for (const s of [-1, 1]) k.add(G.tor(0.07, 0.013, 5, 14), '#2b2b3a', [s * 0.1, 0.23, 0.285]);
  if (c.goggle) { k.add(G.tor(0.3, 0.032, 6, 22), c.goggle, [0, 0.34, 0], [Math.PI / 2 - 0.18, 0, 0]); for (const s of [-1, 1]) { k.add(G.cyl(0.085, 0.085, 0.07, 14), '#1a1a4d', [s * 0.1, 0.4, 0.255], [Math.PI / 2 - 0.2, 0, 0]); k.add(G.cyl(0.066, 0.066, 0.03, 14), '#38d3dd', [s * 0.1, 0.407, 0.29], [Math.PI / 2 - 0.2, 0, 0]); } }
  if (c.topi) { k.add(G.cyl(0.47, 0.5, 0.035, 20), c.topi, [0, 0.36, 0], [-0.08, 0, 0]); k.add(new T.SphereGeometry(0.29, 16, 8, 0, TAU, 0, 1.45), c.topi, [0, 0.34, 0], [-0.08, 0, 0]); k.add(G.cyl(0.3, 0.3, 0.05, 18), c.pita || '#ffffff', [0, 0.39, 0], [-0.08, 0, 0]); }
  if (c.caping) k.add(G.cone(0.52, 0.3, 18), c.caping, [0, 0.54, 0]);
  if (c.jenggot) k.add(G.cone(0.13, 0.22, 8), c.jenggot, [0, -0.02, 0.2], [Math.PI, 0, 0]);
  kepala.add(k.mesh(m)); badan.add(kepala);
  const lengan = s => { const a = new T.Group(); a.position.set(s * 0.3, 1.2, 0); const q = new Kit(); q.add(G.sph(0.105, 10, 8), c.baju, [0, -0.01, 0]); q.add(G.cap(0.075, 0.2, 4, 8), c.baju, [s * 0.015, -0.14, 0]); q.add(G.cap(0.06, 0.18, 4, 8), c.kulit, [s * 0.02, -0.34, 0.01]); q.add(G.sph(0.082, 8, 7), c.sarung || c.kulit, [s * 0.02, -0.49, 0.02]); a.add(q.mesh(m)); badan.add(a); return a; };
  const kaki = s => { const a = new T.Group(); a.position.set(s * 0.12, 0.7, 0); const q = new Kit(); q.add(G.cap(0.095, 0.38, 4, 9), c.celana, [0, -0.24, 0]); q.add(G.cyl(0.105, 0.115, 0.2, 10), c.sepatu, [0, -0.53, 0]); q.add(G.sph(0.12, 10, 8), c.sepatu, [0, -0.61, 0.06], [0, 0, 0], [0.95, 0.72, 1.35]); a.add(q.mesh(m)); badan.add(a); return a; };
  const r = { g, badan, kepala, aL: lengan(-1), aR: lengan(1), kL: kaki(-1), kR: kaki(1), f: Math.random() * 6 };
  return r;
}
/** animasi umum: v = kecepatan 0..1.6 */
export function gerakOrang(o, dt, v, mode = 'jalan', t = performance.now() / 1000) {
  o.f += dt * (3.2 + v * 8.5) * (v > 0.03 ? 1 : 0); const s = Math.sin(o.f), a = Math.min(1, v) * 0.85, L = 1 - Math.exp(-dt * 12);
  let x = { kL: s * a, kR: -s * a, aL: -s * a * 0.9, aR: s * a * 0.9, zL: -0.08, zR: 0.08, by: Math.abs(Math.cos(o.f)) * 0.05 * a, bx: v * 0.09 };
  if (v <= 0.03) { x.by = Math.sin(t * 2 + o.f) * 0.008; x.aL = Math.sin(t * 1.4 + o.f) * 0.04; x.aR = -x.aL; }
  if (mode === 'renang') x = { kL: Math.sin(t * 7) * 0.5, kR: -Math.sin(t * 7) * 0.5, aL: -2.4 + Math.sin(t * 4) * 1.1, aR: -2.4 + Math.sin(t * 4 + Math.PI) * 1.1, zL: -0.2, zR: 0.2, by: -0.35, bx: 1.05 };
  if (mode === 'udara') x = { ...x, kL: 0.35, kR: -0.25, aL: -0.4, aR: -0.4, zL: -1, zR: 1, by: 0 };
  if (mode === 'layang') x = { kL: 0.15, kR: 0.05, aL: -2.9, aR: -2.9, zL: -0.35, zR: 0.35, by: 0, bx: 0.9 };
  if (mode === 'duduk') x = { kL: -1.45, kR: -1.45, aL: -0.9, aR: -0.9, zL: 0.05, zR: -0.05, by: 0, bx: 0 };
  if (mode === 'menari') x = { kL: Math.sin(t * 8) * 0.35, kR: -Math.sin(t * 8) * 0.35, aL: -2.4 + Math.sin(t * 8) * 0.5, aR: -2.4 - Math.sin(t * 8) * 0.5, zL: -0.4, zR: 0.4, by: Math.abs(Math.sin(t * 8)) * 0.12, bx: 0 };
  if (mode === 'lambai') { x.aR = -2.7; x.zR = 0.35 + Math.sin(t * 9) * 0.3; }
  if (mode === 'jala') { x.aL = -1.2; x.aR = -1.3 + Math.sin(t * 6) * 0.3; x.bx = 0.45; }
  o.kL.rotation.x += (x.kL - o.kL.rotation.x) * L; o.kR.rotation.x += (x.kR - o.kR.rotation.x) * L; o.aL.rotation.x += (x.aL - o.aL.rotation.x) * L; o.aR.rotation.x += (x.aR - o.aR.rotation.x) * L; o.aL.rotation.z += (x.zL - o.aL.rotation.z) * L; o.aR.rotation.z += (x.zR - o.aR.rotation.z) * L; o.badan.position.y += (x.by - o.badan.position.y) * L; o.badan.rotation.x += (x.bx - o.badan.rotation.x) * L;
}
export const TOKOH = {
  raka: { nama: 'Raka', kulit: '#b9784a', baju: '#e2392f', tali: '#ffc21f', celana: '#23306b', jabrik: true, rambut: '#17112e', goggle: '#ffc21f', ransel: '#2f7f6d', sepatu: '#7a4a28', sarung: '#ffc21f' },
  dina: { nama: 'Dina', kulit: '#c98a5a', baju: '#4b3fc4', tali: '#f0447c', celana: '#241f5e', kerudung: '#ffc42e', pita: '#f0447c', ransel: '#1f9b8e', sepatu: '#7a4a28', sarung: '#f0447c' },
};

/* ---------- Zetta ---------- */
export function zetta() {
  const g = new T.Group(), body = new T.Group(); g.add(body);
  const mw = mat({ hangat: 0.45 }), warna = mat({ vc: false, color: '#ff8a2b', hangat: 0.5 }), nyala = glow('#4fe6f0', 1.3);
  let k = new Kit(); k.add(G.sph(0.42, 24, 18), '#ffffff', [0, 0.62, 0], [0, 0, 0], [1.08, 0.88, 0.95]); k.add(G.sph(0.27, 20, 14), '#f3f7f6', [0, 0.02, 0], [0, 0, 0], [1, 1.12, 1]); k.add(G.cyl(0.11, 0.13, 0.12, 12), '#29466b', [0, 0.27, 0]);
  body.add(k.mesh(mw));
  const cv = document.createElement('canvas'); cv.width = 256; cv.height = 160; const tex = new T.CanvasTexture(cv); tex.colorSpace = T.SRGBColorSpace;
  const face = new T.Mesh(new T.SphereGeometry(0.43, 24, 14, Math.PI / 2 - 0.86, 1.72, Math.PI / 2 - 0.56, 1.02), new T.MeshBasicMaterial({ map: tex, toneMapped: false })); face.scale.set(1.08, 0.88, 0.97); face.position.y = 0.62; face.rotation.y = 0; body.add(face);
  k = new Kit(); for (const s of [-1, 1]) { k.add(G.cyl(0.13, 0.13, 0.1, 16), '#fff', [s * 0.47, 0.62, 0], [0, 0, Math.PI / 2]); } k.add(G.cyl(0.022, 0.022, 0.22, 8), '#fff', [0, 1.07, 0]); k.add(G.tor(0.45, 0.032, 8, 36), '#fff', [0, 0.06, 0], [Math.PI / 2 + 0.12, 0, 0]);
  const tr = k.mesh(warna); body.add(tr);
  const ring = new T.Group(); ring.position.y = 0.06; ring.rotation.x = 0.12; for (let i = 0; i < 3; i++) { const b = new T.Mesh(G.sph(0.08, 12, 10), i ? mat({ vc: false, color: '#ffffff' }) : nyala); b.position.set(Math.cos(i * TAU / 3) * 0.45, 0, Math.sin(i * TAU / 3) * 0.45); ring.add(b); } body.add(ring);
  const ant = new T.Mesh(G.sph(0.075, 12, 10), nyala); ant.position.y = 1.22; body.add(ant);
  // daun di antena: ciri Zetta versi rimba
  k = new Kit(); k.add(G.leaf(0.3, 0.16, 0.4, 4), '#58c04a', [0, 1.1, 0], [0, 0.6, 0.6], 1, '#c9f26b'); k.add(G.leaf(0.24, 0.13, 0.4, 4), '#58c04a', [0, 1.06, 0], [0, 3.6, 0.6], 1, '#c9f26b'); body.add(k.mesh(mat({ dua: true })));
  const jet = new T.Mesh(G.cone(0.13, 0.5, 14).rotateX(Math.PI), new T.MeshBasicMaterial({ color: '#7ff4ff', transparent: true, opacity: 0.5, depthWrite: false, blending: T.AdditiveBlending })); jet.position.y = -0.5; body.add(jet);
  let last = '';
  const Z = { g, body, warna, jet, ring, ekspresi: 'senang', tidur: false,
    wajah(kedip, bicara) {
      const id = Z.ekspresi + kedip + bicara; if (id === last) return; last = id; const x = cv.getContext('2d'); x.fillStyle = '#0b1140'; x.fillRect(0, 0, 256, 160); const e = Z.ekspresi; x.strokeStyle = x.fillStyle = e === 'tidur' ? '#48609e' : '#5ff0f5'; x.lineWidth = 9; x.lineCap = 'round';
      for (const s of [-1, 1]) { const X = 128 + s * 52, Y = 68; x.beginPath(); if (e === 'tidur') { x.arc(X, Y - 6, 15, 0.3, Math.PI - 0.3); x.stroke(); } else if (kedip) { x.moveTo(X - 14, Y); x.lineTo(X + 14, Y); x.stroke(); } else if (e === 'gembira') { x.arc(X, Y + 10, 18, Math.PI + 0.3, -0.3); x.stroke(); } else if (e === 'pikir') { x.ellipse(X, Y - 8, 11, s > 0 ? 17 : 11, 0, 0, 7); x.fill(); } else if (e === 'kaget') { x.arc(X, Y, 20, 0, 7); x.fill(); } else { x.ellipse(X, Y, 13, 19, 0, 0, 7); x.fill(); } }
      x.beginPath(); if (bicara) { x.ellipse(128, 118, 15, 6 + bicara * 7, 0, 0, 7); x.fill(); } else if (e === 'pikir') { x.moveTo(114, 118); x.lineTo(142, 114); x.stroke(); } else if (e === 'kaget') { x.arc(128, 118, 9, 0, 7); x.fill(); } else if (e === 'tidur') { x.moveTo(118, 118); x.lineTo(138, 118); x.stroke(); } else { x.arc(128, 104, 20, 0.35, Math.PI - 0.35); x.stroke(); } tex.needsUpdate = true;
    },
    update(dt, t, bicara) { Z.wajah(!Z.tidur && (t % 3.7) < 0.13, bicara ? (Math.floor(t * 9) % 3) : 0); ring.rotation.y += dt * (Z.tidur ? 0.1 : 1.8); body.position.y = Z.tidur ? 0 : Math.sin(t * 2.1) * 0.08; jet.visible = !Z.tidur; jet.scale.y = 0.8 + Math.sin(t * 23) * 0.15; ant.visible = !Z.tidur || t % 2 < 0.2; },
  };
  g.traverse(o => { if (o.isMesh && o !== jet && o !== face) o.castShadow = true; }); return Z;
}

/* ---------- Kendaraan ---------- */
export function kendaraan(id) {
  const g = new T.Group(), b = new T.Group(); g.add(b); const cat = mat({ vc: false, color: '#fff', hangat: 0.55 }), m = mat({ hangat: 0.35 }); const r = { id, g, b, cat, roda: [], sayap: [], kaki: [] }; let k;
  if (id === 'kumbang') {
    cat.color.set('#1fae7a'); k = new Kit(); k.add(G.sph(1, 20, 14), '#fff', [0, 1.02, -0.25], [0, 0, 0], [1.12, 0.62, 1.7]); b.add(k.mesh(cat));
    k = new Kit(); k.add(G.sph(0.62, 16, 12), '#1b2350', [0, 1, 1.35], [0, 0, 0], [1.2, 0.72, 0.8]); k.add(G.box(1.35, 0.5, 1.5), '#1b2350', [0, 1.3, 0.35]); k.add(G.box(0.05, 0.05, 2.6), '#0d3b33', [0, 1.62, -0.5]);
    for (const [x, z] of [[0.6, -0.3], [-0.6, -0.3], [0.45, -1.15], [-0.45, -1.15]]) k.add(G.sph(0.26, 12, 8), '#ffd23f', [x, 1.42 - Math.abs(z + 0.3) * 0.13, z], [0, 0, -x * 0.7], [1, 0.4, 1]);
    for (const s of [-1, 1]) { k.rod([s * 0.3, 1.35, 1.65], [s * 0.75, 1.95, 2.2], 0.035, 0.03, '#1b2350', 5); k.add(G.sph(0.09, 8, 6), '#ffd23f', [s * 0.75, 1.95, 2.2]); k.add(G.sph(0.2, 12, 10), '#fff7c9', [s * 0.42, 1.08, 1.78]); k.add(G.box(0.55, 0.14, 0.5), '#ff8a3c', [s * 0.36, 1.58, 0.05]); k.add(G.box(0.55, 0.5, 0.12), '#ff8a3c', [s * 0.36, 1.82, -0.2]); }
    k.add(G.tor(0.72, 0.05, 6, 16, Math.PI), '#ffd23f', [0, 1.55, -0.45], [0, 0, 0], [1, 1.25, 1]); b.add(k.mesh(m));
    for (const [x, z] of [[-1.02, 1.05], [1.02, 1.05], [-1.05, -1.15], [1.05, -1.15]]) { const w = new Kit(); w.add(G.cyl(0.52, 0.52, 0.38, 16), '#23262f', [0, 0, 0], [0, 0, Math.PI / 2]); w.add(G.cyl(0.27, 0.27, 0.42, 10), '#ffd23f', [0, 0, 0], [0, 0, Math.PI / 2]); for (let i = 0; i < 9; i++) w.add(G.box(0.4, 0.1, 0.14), '#3a3f4d', [0, Math.cos(i / 9 * TAU) * 0.53, Math.sin(i / 9 * TAU) * 0.53], [i / 9 * TAU, 0, 0]); const e = w.mesh(m); e.position.set(x, 0.52, z); g.add(e); r.roda.push(e); }
    r.duduk = [-0.36, 0.98, 0.12]; Object.assign(r, { nama: 'Jip Kumbang', jenis: 'darat', maks: 24, acc: 13, rad: 1.5 });
  } else if (id === 'berang') {
    cat.color.set('#e8792b'); k = new Kit(); const hull = G.sph(1, 18, 12); const p = hull.attributes.position; for (let i = 0; i < p.count; i++) if (p.getY(i) > 0.12) p.setY(i, 0.12); hull.computeVertexNormals(); k.add(hull, '#fff', [0, 0.38, 0], [0, 0, 0], [1.05, 0.8, 2.3]); b.add(k.mesh(cat));
    k = new Kit(); k.add(G.cyl(0.78, 0.78, 0.06, 18), '#ffd9a0', [0, 0.42, -0.1], [0, 0, 0], [1, 1, 2.1]); k.add(G.sph(0.52, 16, 12), '#a5562a', [0, 0.95, 1.9], [0, 0, 0], [1, 0.9, 0.95]); k.add(G.sph(0.3, 12, 10), '#ffd9a0', [0, 0.85, 2.28], [0, 0, 0], [1.1, 0.75, 0.7]); k.add(G.sph(0.09, 8, 6), '#2a1a20', [0, 0.98, 2.47]);
    for (const s of [-1, 1]) { k.add(G.sph(0.075, 8, 6), '#1a1020', [s * 0.22, 1.12, 2.28]); k.add(G.sph(0.13, 8, 6), '#a5562a', [s * 0.42, 1.33, 1.75]); k.add(G.box(0.5, 0.1, 0.42), '#1f9b8e', [0, 0.68, s * 0.1 - 0.25]); } k.add(G.box(0.7, 0.45, 0.1), '#1f9b8e', [0, 0.9, -0.62]); k.add(G.sph(0.28, 10, 8), '#8a4522', [0, 0.5, -2.35], [0.5, 0, 0], [1.4, 0.4, 2.2]); b.add(k.mesh(m));
    r.duduk = [0, 0.2, -0.3]; Object.assign(r, { nama: 'Perahu Berang', jenis: 'air', maks: 21, acc: 11, rad: 1.4 });
  } else if (id === 'capung') {
    cat.color.set('#2b7fe0'); k = new Kit(); k.add(G.sph(0.85, 18, 12), '#fff', [0, 1.1, 0], [0, 0, 0], [0.95, 0.75, 1.35]); for (let i = 0; i < 6; i++) k.add(G.sph(0.3 - i * 0.028, 10, 8), i % 2 ? '#d7ecff' : '#fff', [0, 1.2, -1.25 - i * 0.44], [0, 0, 0], [1, 1, 1.15]); b.add(k.mesh(cat));
    k = new Kit(); for (const s of [-1, 1]) { k.add(G.sph(0.42, 14, 10), '#c9f26b', [s * 0.42, 1.35, 1.2]); k.add(G.sph(0.14, 8, 6), '#163a2e', [s * 0.5, 1.42, 1.55]); k.rod([s * 0.4, 0.7, 0.5], [s * 0.85, 0.1, 0.9], 0.04, 0.03, '#23306b', 5); k.rod([s * 0.4, 0.7, -0.4], [s * 0.85, 0.1, -0.8], 0.04, 0.03, '#23306b', 5); k.rod([s * 0.85, 0.08, 1.2], [s * 0.85, 0.08, -1.1], 0.05, 0.05, '#ff8a3c', 6); } k.add(G.box(0.6, 0.14, 0.5), '#ff8a3c', [0, 1.62, -0.1]); k.add(G.box(0.6, 0.5, 0.12), '#ff8a3c', [0, 1.86, -0.38]); b.add(k.mesh(m));
    const wm = new T.MeshLambertMaterial({ color: '#d5fbff', transparent: true, opacity: 0.55, side: T.DoubleSide, depthWrite: false }); for (const s of [-1, 1]) for (const z of [0.35, -0.55]) { const w = new T.Mesh(G.leaf(3.4, 0.95, 0.05, 6), wm); w.position.set(s * 0.45, 1.72, z); w.rotation.y = s > 0 ? z * 0.5 : Math.PI - z * 0.5; b.add(w); r.sayap.push([w, s, z]); }
    r.duduk = [0, 1.0, 0]; Object.assign(r, { nama: 'Capung Terbang', jenis: 'udara', maks: 27, acc: 14, rad: 1.2 });
  } else if (id === 'daun') {
    cat.color.set('#57c443'); k = new Kit(); const lf = G.leaf(2.7, 1.25, 0.06, 8); lf.translate(-1.35, 0, 0); k.add(lf, '#fff', [0, 0.42, 0], [0, -Math.PI / 2, 0], 1, '#eaffc0'); const lm = mat({ vc: true, dua: true }); const lmesh = k.mesh(cat); cat.side = T.DoubleSide; b.add(lmesh); lm.dispose();
    k = new Kit(); k.rod([0, 0.43, -1.5], [0, 0.45, 1.25], 0.05, 0.02, '#2b7a34', 6); for (const s of [-1, 1]) for (const z of [-0.6, 0.5]) k.add(G.cyl(0.15, 0.2, 0.1, 12), '#23306b', [s * 0.28, 0.33, z]); b.add(k.mesh(m)); const j = new T.Mesh(G.cyl(0.35, 0.6, 0.25, 14, true), new T.MeshBasicMaterial({ color: '#8ffcff', transparent: true, opacity: 0.35, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending })); j.position.y = 0.18; b.add(j);
    r.duduk = null; r.berdiri = 0.42; Object.assign(r, { nama: 'Papan Daun', jenis: 'layang', maks: 18, acc: 16, rad: 0.8 });
  } else if (id === 'gajah') {
    cat.color.set('#8fa6c9'); k = new Kit(); k.add(G.sph(1.25, 18, 14), '#fff', [0, 2.35, -0.1], [0, 0, 0], [0.95, 0.85, 1.25]); k.add(G.sph(0.78, 16, 12), '#fff', [0, 2.75, 1.65], [0, 0, 0], [1, 1, 0.95]); for (const s of [-1, 1]) k.add(G.sph(0.72, 12, 10), '#e4ecff', [s * 0.95, 2.85, 1.35], [0, s * 0.5, 0], [0.85, 1, 0.14]); for (let i = 0; i < 7; i++) k.add(G.sph(0.27 - i * 0.022, 10, 8), i % 2 ? '#dbe6fb' : '#fff', [0, 2.5 - i * 0.27, 2.35 + Math.sin(i * 0.5) * 0.3]); b.add(k.mesh(cat));
    k = new Kit(); for (const s of [-1, 1]) { k.add(G.sph(0.11, 10, 8), '#3df0f5', [s * 0.42, 2.98, 2.25]); k.add(G.cone(0.1, 0.8, 8), '#fff6dd', [s * 0.4, 2.3, 2.5], [1.9, 0, 0]); } k.add(G.box(1.3, 0.16, 1.25), '#e2392f', [0, 3.36, -0.2]); k.add(G.box(1.4, 0.1, 1.35), '#ffc21f', [0, 3.27, -0.2]); k.add(G.box(0.7, 0.5, 0.14), '#ffc21f', [0, 3.66, -0.6]); b.add(k.mesh(m));
    for (const [x, z] of [[-0.62, 0.75], [0.62, 0.75], [-0.62, -0.95], [0.62, -0.95]]) { const q = new Kit(); q.add(G.cap(0.33, 0.95, 5, 10), '#a9bddd', [0, -0.75, 0]); q.add(G.cyl(0.38, 0.42, 0.28, 12), '#ffc21f', [0, -1.45, 0]); const e = new T.Group(); e.add(q.mesh(m)); e.position.set(x, 1.6, z); g.add(e); r.kaki.push(e); }
    r.duduk = [0, 2.78, -0.2]; Object.assign(r, { nama: 'Gajah Robot', jenis: 'darat', maks: 13, acc: 9, rad: 1.7, lompat: 1 });
  }
  return r;
}
export const sayapLayang = () => { const k = new Kit(); for (const s of [-1, 1]) { k.add(G.leaf(2.5, 1.25, 0.18, 6), '#ff8a3c', [0, 0, 0], [0, s > 0 ? 0.12 : Math.PI - 0.12, 0.12], 1, '#ffd23f'); k.rod([0, 0, 0.1], [s * 2.3, 0.02, 0.25], 0.03, 0.02, '#23306b', 5); } k.rod([0, 0, -0.9], [0, 0, 0.8], 0.035, 0.03, '#23306b', 5); const m = k.mesh(mat({ dua: true })); return m; };

/* ---------- Bangunan ---------- */
export const lantai = []; // permukaan yang bisa dipijak: {x,z,yaw,hw,hl,f(u,v)}
export const kotak = []; // dinding: {x,z,yaw,hw,hl,y0,y1}
export function addLantai(x, z, yaw, hw, hl, y, o = {}) { const e = { x, z, c: Math.cos(yaw), s: Math.sin(yaw), hw, hl, y, R: Math.hypot(hw, hl), ...o }; lantai.push(e); return e; }
export function addKotak(x, z, yaw, hw, hl, y0, y1, o = {}) { const e = { x, z, c: Math.cos(yaw), s: Math.sin(yaw), hw, hl, y0, y1, R: Math.hypot(hw, hl), ...o }; kotak.push(e); return e; }
export const lokal = (e, x, z) => { const dx = x - e.x, dz = z - e.z; return [dx * e.c - dz * e.s, dx * e.s + dz * e.c]; };

export const MENARA = { dermaga: '#2fb6ff', induk: '#7be04a', bunga: '#ff5fa2', gua: '#a98bff', kampung: '#ffb02e', lereng: '#ff7a3d', gunung: '#4fe6e0' };
const atap = (k, w, d, hh, y, c) => { const s = new T.Shape(); s.moveTo(-d, 0); s.lineTo(d, 0); s.lineTo(0, hh); const g = new T.ExtrudeGeometry(s, { depth: w, bevelEnabled: false }); g.translate(0, 0, -w / 2); g.rotateY(Math.PI / 2); return k.add(g, c, [0, y, 0]); };
const label3d = (txt, w = 5, bg = '#123c33', fg = '#fff') => { const c = document.createElement('canvas'); c.width = 512; c.height = 112; const x = c.getContext('2d'); x.fillStyle = bg; x.beginPath(); x.roundRect(4, 4, 504, 104, [44, 14, 44, 14]); x.fill(); x.fillStyle = fg; x.textAlign = 'center'; x.textBaseline = 'middle'; let s = 62; do { x.font = `800 ${s}px Grandstander, sans-serif`; s -= 3; } while (x.measureText(txt).width > 460); x.fillText(txt, 256, 62); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; const m = new T.Mesh(new T.PlaneGeometry(w, w * 112 / 512), new T.MeshBasicMaterial({ map: t, transparent: true, side: T.DoubleSide })); return m; };
export { label3d };

export function buildBangunan(scene) {
  const hasil = { menara: {}, kunci: {} }, bark = '#8a6442', bark2 = '#c69a68'; let k;
  const taruh = (kit, x, z, yaw = 0, y = hAt(x, z), m = mTanah) => { const e = kit.mesh(m); e.position.set(x, y, z); e.rotation.y = yaw; scene.add(e); return e; };
  // Jembatan gantung
  for (const b of bridges) {
    const yaw = Math.atan2(b.nx, b.nz), ya = hAt(...b.a) + 0.15, yb = hAt(...b.b) + 0.15, L = b.L + 3, W = 1.7; const f = v => lerp(yb, ya, (v / L + 1) / 2) - Math.cos(v / L * Math.PI / 2) * 0.9 + 0.9 * 0; const top = v => Math.max(f(v), b.l + 1.5);
    k = new Kit(); const n = Math.floor(L * 2 / 0.62); for (let i = 0; i <= n; i++) { const v = -L + i * 0.62; k.add(G.box(W * 2, 0.12, 0.5), i % 3 ? '#c08a52' : '#a87442', [0, top(v) - 0.06, v], [Math.sin(i) * 0.03, 0, Math.sin(i * 7) * 0.012]); if (i % 4 === 0) for (const s of [-1, 1]) k.rod([s * W, top(v), v], [s * W, top(v) + 1.1, v], 0.035, 0.035, '#e6c98f', 4); }
    for (const s of [-1, 1]) { for (let i = 0; i < 14; i++) { const v0 = -L + i / 14 * 2 * L, v1 = -L + (i + 1) / 14 * 2 * L; k.rod([s * W, top(v0) + 1.1, v0], [s * W, top(v1) + 1.1, v1], 0.06, 0.06, '#f0d9a0', 5); } for (const e of [-1, 1]) { k.rod([s * W, top(e * L) - 1.5, e * L], [s * W, top(e * L) + 2.2, e * L], 0.2, 0.15, bark, 7, bark2); k.add(G.ball(0.26, 1), '#ff8a3c', [s * W, top(e * L) + 2.35, e * L]); } }
    const m = k.mesh(mTanah); m.position.set(b.x, 0, b.z); m.rotation.y = yaw; scene.add(m); addLantai(b.x, b.z, yaw, W, L + 0.4, 0, { f: (u, v) => top(v) });
  }
  // Menara Jamur (simpul jaringan) di tujuh tempat
  const letak = { dermaga: [10, 9], induk: [21, 17], bunga: [-4, 20], gua: [12, 4], kampung: [-17, 17], lereng: [-10, -9], gunung: [-10, 8] };
  for (const id in MENARA) {
    const p = P[id], x = p.x + letak[id][0], z = p.z + letak[id][1], y = hAt(x, z), g = new T.Group(); g.position.set(x, y, z); k = new Kit();
    k.add(G.lathe([[1.5, -0.4], [1.05, 0.5], [0.62, 2.6], [0.5, 6], [0.62, 9.6], [0.9, 10.6]], 14), '#e9e2cf', [0, 0, 0], [0, 0, 0], 1, '#fffaf0'); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; k.rod([Math.cos(a) * 0.8, 0.5, Math.sin(a) * 0.8], [Math.cos(a) * 3, -0.3, Math.sin(a) * 3], 0.24, 0.08, '#d9cfb6', 6); } g.add(k.mesh(mTanah));
    const cap = mat({ vc: false, color: '#9b98a8', hangat: 0.4 }); k = new Kit(); k.add(G.lathe([[0.05, 13.4], [1.6, 13.1], [3, 12.1], [3.7, 10.7], [3.5, 10.3], [2, 10.7], [0.6, 10.6]], 18), '#fff'); const cm = k.mesh(cap); g.add(cm);
    const gl = glow('#77758a', 1), rg = []; for (let i = 0; i < 3; i++) { const t = new T.Mesh(G.tor(1.25 + i * 0.35, 0.09, 8, 32), gl); t.rotation.x = Math.PI / 2; t.position.y = 3.4 + i * 2.1; g.add(t); rg.push(t); } k = new Kit(); for (let i = 0; i < 11; i++) { const a = i * 2.4, q = 0.7 + (i / 11) * 2.3; k.add(G.sph(0.22 + (i % 3) * 0.09, 10, 8), '#fff', [Math.cos(a) * q, 13.3 - q * q * 0.23, Math.sin(a) * q]); } const d = k.mesh(gl, false); g.add(d);
    const sinar = new T.Mesh(G.cyl(1.1, 2.6, 130, 20, true), new T.MeshBasicMaterial({ color: MENARA[id], transparent: true, opacity: 0, side: T.DoubleSide, depthWrite: false, blending: T.AdditiveBlending, fog: false })); sinar.position.y = 78; sinar.visible = false; g.add(sinar);
    scene.add(g); addCol(x, z, 1.4); hasil.menara[id] = { g, cap, gl, rg, sinar, x, z, y, warna: MENARA[id], nyala: 0 };
  }
  // Gerbang
  { const p = P.gerbang; k = new Kit(); const gx = p.x - 3, gz = p.z - 25;
    for (const s of [-1, 1]) { k.rod([s * 5.5, -1, 0], [s * 4.6, 8.4, 0], 0.75, 0.5, bark, 9, bark2); k.rod([s * 7, -1, 0.6], [s * 5, 5, 0.1], 0.4, 0.2, bark, 7, bark2); for (let i = 0; i < 6; i++) k.add(G.leaf(1.7, 0.9, 0.5, 4), i % 2 ? '#3f9f45' : '#66bb4a', [s * 4.7, 8 + (i % 2) * 0.4, 0], [0, i * 1.05, 0.5], 1, '#c9f26b'); }
    for (let i = 0; i < 12; i++) { const t0 = i / 12, t1 = (i + 1) / 12, f = t => [lerp(-4.8, 4.8, t), 8 + Math.sin(t * Math.PI) * 2.3, Math.sin(t * 9) * 0.15]; k.rod(f(t0), f(t1), 0.42, 0.42, '#7a5638', 7); if (i % 2) k.add(G.leaf(1.5, 0.7, 0.8, 4), '#4faf48', f(t0), [0, i * 1.7, -0.5], 1, '#b7e35c'); }
    taruh(k, gx, gz, 0); addCol(gx - 5.5, gz, 0.9); addCol(gx + 5.5, gz, 0.9); const l = label3d('Rimba Nadi', 7); l.position.set(gx, hAt(gx, gz) + 7.4, gz + 0.5); scene.add(l); const l2 = l.clone(); l2.rotation.y = Math.PI; l2.position.z -= 1; scene.add(l2);
    // laboratorium kubah daun
    const dx = p.x + 17, dz = p.z + 3; k = new Kit(); k.add(new T.SphereGeometry(5.2, 22, 10, 0, TAU, 0, Math.PI / 2), '#f4f7ec', [0, 0.3, 0], [0, 0, 0], [1, 0.85, 1]); for (let i = 0; i < 9; i++) k.add(G.leaf(6.2, 2, 0.42, 7), i % 2 ? '#3a9e58' : '#4cb35a', [0, 5, 0], [0, i / 9 * TAU, 0.1], 1, '#bfe86a'); k.add(G.cyl(5.5, 5.7, 0.5, 24), '#d6b07a', [0, 0.1, 0]); k.add(G.box(0.4, 2.8, 2.2), '#ff8a3c', [-5, 1.6, 0]); k.add(G.box(0.3, 2.3, 1.6), '#1c5a63', [-5.12, 1.45, 0]); k.add(G.cyl(0.1, 0.1, 3, 6), '#fff', [0, 6, 0]); k.add(G.sph(0.35, 10, 8), '#4fe6e0', [0, 7.6, 0]); taruh(k, dx, dz, 0.2); addCol(dx, dz, 5.6);
    for (const [ox, oz, c] of [[-17, 6, '#ff8a3c'], [-14, 13, '#2bb3a3']]) { k = new Kit(); k.add(G.cone(2.7, 2.7, 4), c, [0, 1.35, 0], [0, Math.PI / 4, 0], 1, '#fff0c2'); k.add(G.cone(0.8, 1.7, 3), '#5a3a2a', [0, 0.8, 1.35], [0.45, 0, 0]); taruh(k, p.x + ox, p.z + oz, 0.7 + ox); addCol(p.x + ox, p.z + oz, 2); }
    k = new Kit(); for (let i = 0; i < 7; i++) { const a = i / 7 * TAU; k.add(G.ball(0.3, 0), '#8f958f', [Math.cos(a) * 1, 0.1, Math.sin(a) * 1]); } for (let i = 0; i < 4; i++) k.rod([Math.cos(i * 1.6) * 0.7, 0.05, Math.sin(i * 1.6) * 0.7], [0, 0.75, 0], 0.1, 0.09, '#6b4326', 5); for (let i = 0; i < 4; i++) k.add(G.cyl(0.32, 0.32, 1.9, 8), '#a87442', [Math.cos(i * 1.57 + 0.4) * 3, 0.25, Math.sin(i * 1.57 + 0.4) * 3], [Math.PI / 2, 0, i * 1.57 + 0.4]); taruh(k, p.x - 9, p.z - 2); hasil.api = new T.Vector3(p.x - 9, hAt(p.x - 9, p.z - 2) + 0.5, p.z - 2); }
  // Dermaga
  { const p = P.dermaga; k = new Kit(); const y = 7.2, X0 = 46, X1 = 70; for (let i = 0; i < 38; i++) k.add(G.box(0.55, 0.14, 3.4), i % 3 ? '#c99a5f' : '#b3834b', [X0 + i * 0.64, 0, 0]); hasil.derY = Math.max(hAt(70, 92) + 0.05, 5.8); for (let i = 0; i < 5; i++) for (const s of [-1, 1]) k.rod([X0 + 1 + i * 5.4, -6, s * 1.6], [X0 + 1 + i * 5.4, 1, s * 1.6], 0.17, 0.15, bark, 6, bark2); const m = k.mesh(mTanah); m.position.set(0, hasil.derY, 92); scene.add(m); addLantai((X0 + X1) / 2, 92, 0, 12.4, 1.75, hasil.derY + 0.07);
    k = new Kit(); k.add(G.box(7, 3.2, 5), '#2e8f86', [0, 2.1, 0]); k.add(G.box(7.4, 0.5, 5.4), '#d6b07a', [0, 0.25, 0]); for (const s of [-1, 1]) { k.add(G.box(8.2, 0.2, 3.7), '#ff8a3c', [0, 4.7, s * 1.5], [s * 0.62, 0, 0]); k.add(G.box(1.3, 1.1, 0.12), '#fff0b8', [s * 2.2, 2.4, 2.53]); } k.add(G.box(1.4, 2.4, 0.14), '#174f4a', [0, 1.6, 2.53]); atap(k, 6.8, 2.5, 1.8, 3.65, '#247a72'); k.add(G.tor(0.5, 0.13, 8, 18), '#fff', [3.1, 3, 2.6]); taruh(k, 92, 84, -0.5); addKotak(92, 84, -0.5, 3.8, 2.8, -9, 99); void y; }
  // Pohon Induk
  { const p = P.induk, y = hAt(p.x, p.z), R = rng(31); k = new Kit(); const pr = [[8.6, -1.5], [6.4, 1], [5, 4], [4.3, 9], [3.9, 18], [3.7, 28], [4.2, 36], [3, 41]]; k.add(G.lathe(pr, 18), '#8d6844', [0, 0, 0], [0, 0, 0], 1, '#c9a577'); for (let i = 0; i < 9; i++) { const a = i / 9 * TAU + 0.2; k.rod([Math.cos(a) * 4, 5, Math.sin(a) * 4], [Math.cos(a) * 13, -1.2, Math.sin(a) * 13], 1.5, 0.35, '#86623f', 7, '#a67f55'); }
    const daun = new Kit(); for (let i = 0; i < 12; i++) { const a = i * 2.4, r = 9 + (i % 3) * 4.5, h = 38 + (i % 4) * 3.2; k.rod([Math.cos(a) * 2, 32 + (i % 4), Math.sin(a) * 2], [Math.cos(a) * r, h, Math.sin(a) * r], 1.1, 0.4, '#94704a', 6); const q = G.ball(1, 2), pp = q.attributes.position; for (let j = 0; j < pp.count; j++) { const s = 1 + Math.sin(pp.getX(j) * 5 + i) * 0.1 + Math.sin(pp.getZ(j) * 6 + i * 2) * 0.1; pp.setXYZ(j, pp.getX(j) * s, pp.getY(j) * s, pp.getZ(j) * s); } daun.add(q, i % 2 ? '#1f7a3f' : '#278a45', [Math.cos(a) * r, h + 3, Math.sin(a) * r], [0, i, 0], [8.5, 4.6, 8.5], i % 3 ? '#a6e05a' : '#7fd052'); for (let j = 0; j < 3; j++) { const b = R() * TAU, rr = R() * 6; daun.rod([Math.cos(a) * r + Math.cos(b) * rr, h + 1, Math.sin(a) * r + Math.sin(b) * rr], [Math.cos(a) * r + Math.cos(b) * rr, h - 5 - R() * 9, Math.sin(a) * r + Math.sin(b) * rr], 0.07, 0.03, '#4f9a45', 3); } }
    daun.add(G.ball(1, 2), '#2a8f47', [0, 48, 0], [0, 0, 0], [12, 6, 12], '#c5ee68'); taruh(k, p.x, p.z, 0, y); taruh(daun, p.x, p.z, 0, y, mat({ flat: true, hidup: true, pudar: true, dua: true }));
    for (let a = 0; a < 6; a++) addCol(p.x + Math.cos(a) * 2, p.z + Math.sin(a) * 2, 3.4); // tangga spiral
    k = new Kit(); const n = 46, top = 15; for (let i = 0; i < n; i++) { const a = i / n * TAU * 1.35 + 0.9, r = 7.1, h = (i + 1) / n * top, x = Math.cos(a) * r, z = Math.sin(a) * r; k.add(G.box(3, 0.18, 1.35), i % 2 ? '#d3a263' : '#bd8a4e', [x, h - 0.09, z], [0, -a, 0]); if (i % 3 === 0) k.rod([Math.cos(a) * 8.5, h - 0.1, Math.sin(a) * 8.5], [Math.cos(a) * 8.5, h + 1, Math.sin(a) * 8.5], 0.06, 0.05, '#fff0c2', 5); addLantai(p.x + x, p.z + z, -a, 1.55, 0.85, y + h); }
    const a0 = TAU * 1.35 + 0.9; for (let i = 0; i < 12; i++) { const a = a0 + (i + 0.6) / 12 * TAU * 0.92, r = 7.6, x = Math.cos(a) * r, z = Math.sin(a) * r; k.add(G.box(4.6, 0.25, 4.4), i % 2 ? '#c99a5f' : '#b98849', [x, top - 0.12, z], [0, -a, 0]); addLantai(p.x + x, p.z + z, -a, 2.35, 2.25, y + top); k.rod([Math.cos(a) * 9.7, top, Math.sin(a) * 9.7], [Math.cos(a) * 9.7, top + 1.1, Math.sin(a) * 9.7], 0.07, 0.07, '#fff0c2', 5); } taruh(k, p.x, p.z, 0, y);
    hasil.dek = new T.Vector3(p.x + Math.cos(a0 + 3) * 7.6, y + top, p.z + Math.sin(a0 + 3) * 7.6);
    k = new Kit(); k.add(G.tor(1.5, 0.32, 8, 20), '#a67f55', [0, 0, 0]); const e = k.mesh(mTanah); e.position.set(p.x + 4.3, y + 5.6, p.z + 4.3); e.rotation.y = Math.PI / 4; e.rotation.x = -0.1; scene.add(e); const hati = new T.Mesh(G.sph(1.3, 20, 14), glow('#6b7d72', 1)); hati.scale.z = 0.4; hati.position.copy(e.position); hati.rotation.y = Math.PI / 4; scene.add(hati); hasil.hati = hati; }
  // Taman bunga raksasa
  { const p = P.bunga; hasil.bunga = []; const jenis = { surya: ['#ffc21f', '#ff7a1f', '#8a4a1a'], lonceng: ['#f0447c', '#ff8fb5', '#ffe27a'], bulan: ['#f2f0ff', '#cfc6ff', '#fff6a8'] }, spots = [['surya', -17, -9, 4], ['surya', 16, -12, 5], ['surya', 3, 14, 3.6], ['lonceng', -20, 9, 4.6], ['lonceng', 17, 8, 3.8], ['lonceng', -3, -20, 5.2], ['bulan', -9, 2, 3.4], ['bulan', 9, -3, 4.4], ['bulan', 21, -1, 5.4]];
    spots.forEach(([j, ox, oz, hh], i) => { const x = p.x + ox, z = p.z + oz, y = hAt(x, z), [c1, c2, c3] = jenis[j], g = new T.Group(); g.position.set(x, y, z); k = new Kit(); k.rod([0, -0.3, 0], [0.2, hh * 0.5, 0], 0.24, 0.18, '#3f9445', 8); k.rod([0.2, hh * 0.5, 0], [0, hh, 0], 0.18, 0.15, '#4fa84a', 8); for (let a = 0; a < 4; a++) k.add(G.leaf(2.6, 1.2, 0.35, 5), '#2f8f45', [0, 0.3 + a * 0.35, 0], [0, a * 1.7 + i, 0.6], 1, '#9ad95a'); g.add(k.mesh(mTanah));
      const kep = new T.Group(); kep.position.y = hh; kep.rotation.set(0.25, i * 2, 0); const pet = []; const mk = mat({ hangat: 0.3, dua: true }); for (let ring = 0; ring < 2; ring++) for (let a = 0; a < (j === 'surya' ? 10 : 6); a++) { const n = j === 'surya' ? 10 : 6, q = new Kit(); q.add(G.leaf(j === 'lonceng' ? 1.9 : 1.75 - ring * 0.35, j === 'surya' ? 0.75 : 1.25, j === 'lonceng' ? -0.35 : 0.12, 5), c1, [0, 0, 0], [0, 0, 0], 1, c2); const piv = new T.Group(); piv.rotation.y = (a + ring * 0.5) / n * TAU; const me = q.mesh(mk); me.rotation.z = j === 'lonceng' ? 0.75 : 0.25 + ring * 0.35; piv.add(me); kep.add(piv); pet.push([me, me.rotation.z]); }
      const q = new Kit(); q.add(G.sph(0.45, 14, 10), c3, [0, 0.12, 0], [0, 0, 0], [1, 0.6, 1]); for (let a = 0; a < 7; a++) { const an = a / 7 * TAU; q.rod([Math.cos(an) * 0.2, 0.2, Math.sin(an) * 0.2], [Math.cos(an) * 0.42, 0.85, Math.sin(an) * 0.42], 0.03, 0.025, '#fff6cf', 4); q.add(G.sph(0.09, 8, 6), '#ffb31a', [Math.cos(an) * 0.42, 0.88, Math.sin(an) * 0.42]); } kep.add(q.mesh(mk)); g.add(kep); scene.add(g); addCol(x, z, 0.4); hasil.bunga.push({ j, x, z, y: y + hh + 0.6, g, kep, pet, buka: 1, terisi: false }); }); }
  // Gua
  { const p = P.gua, x = -160, z = -229; k = new Kit(); const R = rng(8); for (let i = 0; i < 16; i++) { const a = i / 15 * Math.PI, r = 5.4; k.add(G.ball(1.7 + R() * 1.2, 1), i % 2 ? '#6d7568' : '#7f8a72', [Math.cos(a) * r, Math.sin(a) * r * 0.95, (R() - 0.5) * 1.4], [R() * 3, R() * 3, 0], 1, '#93ad66'); } for (let i = 0; i < 8; i++) k.rod([-3.6 + i, 5.6 - Math.abs(i - 3.5) * 0.4, 0.8], [-3.6 + i + 0.2, 3.4 - (i % 3) * 0.7, 0.9], 0.09, 0.03, '#4f9a45', 4); const e = taruh(k, x, z, 0.35, hAt(x, z + 3)); const lub = new T.Mesh(new T.CircleGeometry(5, 26), new T.MeshBasicMaterial({ color: '#05060d' })); lub.position.set(x, e.position.y + 0.4, z - 0.2); lub.rotation.y = 0.35; scene.add(lub); addCol(x - 5, z, 2.4); addCol(x + 5, z, 2.4); addKotak(x, z - 3.6, 0.35, 5, 2.6, -99, 999); hasil.gua = { x: x + 1.3, z: z + 3, yaw: 0.35 }; void p; }
  // Kampung: rumah panggung
  { const p = P.kampung, rumah = [[-20, -10, 0.9, '#e2392f'], [-6, -23, 0.3, '#2bb3a3'], [14, -20, -0.5, '#ffb02e'], [24, -3, -1.3, '#e2592f'], [18, 18, -2.4, '#3a6fd0']]; hasil.rumah = []; rumah.forEach(([ox, oz, yaw, c], i) => { k = new Kit(); for (const sx of [-1, 1]) for (const sz of [-1, 0, 1]) k.rod([sx * 2.6, -1, sz * 2], [sx * 2.6, 2, sz * 2], 0.2, 0.18, bark, 6); k.add(G.box(7, 0.3, 6), '#c99a5f', [0, 1.9, 0]); k.add(G.box(5.6, 2.8, 4.2), '#f3dfb2', [0, 3.4, -0.4]); for (let a = 0; a < 7; a++) k.add(G.box(0.12, 2.8, 0.1), '#b98849', [-2.7 + a * 0.9, 3.4, 1.72]); k.add(G.box(1.2, 2.1, 0.14), '#7a4a28', [0, 3.1, 1.76]); for (const s of [-1, 1]) { k.add(G.box(1, 0.9, 0.14), '#2a6b72', [s * 1.7, 3.6, 1.76]); k.add(G.box(7.8, 0.22, 4.7), c, [0, 6.1, s * 1.75 - 0.2], [s * 0.72, 0, 0], 1, '#fff0c2'); k.rod([s * 3.7, 7.5, -0.2], [s * 4.4, 8.7, -0.2], 0.13, 0.05, '#7a4a28', 5); } { const q = new Kit(); atap(q, 5.4, 2.25, 2.1, 4.75, '#e8cf97'); const gg = q.geo(); gg.translate(0, 0, -0.2); k.g.push(gg); } for (let a = 0; a < 5; a++) k.add(G.box(1.6, 0.14, 0.45), '#b98849', [0, 0.35 + a * 0.37, 4.9 - a * 0.42]); taruh(k, p.x + ox, p.z + oz, yaw); addKotak(p.x + ox, p.z + oz, yaw, 3.6, 3.1, -9, 99); hasil.rumah.push({ x: p.x + ox, z: p.z + oz, yaw }); });
    // kotak lebah madu
    hasil.lebah = []; [[-2, 24], [3, 26], [8, 25]].forEach(([ox, oz], i) => { k = new Kit(); k.rod([0, -0.4, 0], [0, 1, 0], 0.12, 0.12, bark, 6); k.add(G.box(1, 0.9, 0.8), i === 1 ? '#fff0b8' : '#ffd23f', [0, 1.45, 0], [0, 0, i === 1 ? 0.5 : 0]); k.add(G.box(1.25, 0.14, 1.05), '#a0522d', i === 1 ? [0.7, 0.3, 0.6] : [0, 1.98, 0], [0, 0, i === 1 ? 0.3 : 0]); k.add(G.cyl(0.08, 0.08, 0.1, 8), '#5a3a1a', [0, 1.35, 0.42], [Math.PI / 2, 0, 0]); taruh(k, p.x + ox, p.z + oz, 0.2 * i); addCol(p.x + ox, p.z + oz, 0.6); hasil.lebah.push([p.x + ox, p.z + oz]); });
    k = new Kit(); k.add(G.cyl(1.5, 1.6, 0.9, 14, true), '#8f958f', [0, 0.4, 0]); k.add(G.cyl(1.35, 1.35, 0.1, 14), '#2f9fc0', [0, 0.45, 0]); for (const s of [-1, 1]) k.rod([s * 1.4, 0, 0], [s * 1.4, 2.6, 0], 0.1, 0.1, bark, 5); k.add(G.cone(2.1, 1.1, 6), '#d98a3a', [0, 3.1, 0]); taruh(k, p.x + 3, p.z + 1); addCol(p.x + 3, p.z + 1, 1.7); }
  // Pos lereng
  { const p = P.lereng; k = new Kit(); k.add(G.box(5, 0.3, 4), '#c99a5f', [0, 0.15, 0]); for (const sx of [-1, 1]) for (const sz of [-1, 1]) k.rod([sx * 2.2, 0, sz * 1.7], [sx * 2.2, 3, sz * 1.7], 0.12, 0.1, bark, 6); k.add(G.cone(4, 1.6, 4), '#5fae4a', [0, 3.7, 0], [0, Math.PI / 4, 0], 1, '#c9f26b'); k.add(G.box(2.4, 0.9, 0.8), '#f3dfb2', [0, 0.75, -1]); for (let i = 0; i < 3; i++) k.add(G.leaf(0.6, 0.3, 0.3, 3), '#4fb648', [-0.7 + i * 0.7, 1.2, -1], [0, i, 0.9]); taruh(k, p.x - 6, p.z + 8, 0.5); addKotak(p.x - 6, p.z + 8, 0.5, 2.4, 1.9, -9, 99); }
  // Pos gunung
  { const p = P.gunung; k = new Kit(); k.add(G.cyl(3.6, 3.9, 2.6, 8), '#e9e2cf', [0, 1.3, 0]); k.add(new T.SphereGeometry(3.7, 16, 8, 0, TAU, 0, Math.PI / 2), '#3f7fb8', [0, 2.6, 0], [0, 0, 0], [1, 0.7, 1], '#9fe0ea'); k.add(G.box(1.3, 2, 0.3), '#ff8a3c', [0, 1, 3.6]); k.rod([2, 4, 0], [2, 7.5, 0], 0.08, 0.06, '#fff', 5); for (let i = 0; i < 3; i++) k.add(G.sph(0.2, 8, 6), '#ff8a3c', [2 + Math.cos(i * 2.1) * 0.6, 7.4, Math.sin(i * 2.1) * 0.6]); taruh(k, p.x + 9, p.z + 2, -0.6); addCol(p.x + 9, p.z + 2, 4); k = new Kit(); k.rod([0, -1, 0], [0, 6, 0], 0.16, 0.12, '#fff', 7); k.add(G.leaf(2.4, 1.4, 0.1, 4), '#ff8a3c', [0, 5.4, 0], [0, 0.4, 0], 1, '#ffd23f'); taruh(k, P.puncak.x + 3, P.puncak.z + 2); const l = label3d('Puncak 1.580 mdpl', 4.4); l.position.set(P.puncak.x + 3, hAt(P.puncak.x + 3, P.puncak.z + 2) + 3, P.puncak.z + 2.3); scene.add(l); }
  // Dek rawa
  { const p = P.rawa; k = new Kit(); const yy = 3.6; for (let i = 0; i < 40; i++) k.add(G.box(2.4, 0.14, 0.72), i % 3 ? '#b3834b' : '#c99a5f', [0, 0, i * 0.8]); for (let i = 0; i < 7; i++) for (const s of [-1, 1]) k.rod([s * 1.1, -4, i * 5], [s * 1.1, 0.9, i * 5], 0.13, 0.11, bark, 5); const dir = Math.atan2(RAWA.x - p.x, RAWA.z - p.z), sx = p.x + Math.sin(dir) * 9, sz = p.z + Math.cos(dir) * 9; const y0 = Math.max(yy, hAt(sx, sz) + 0.1), m = k.mesh(mTanah); m.position.set(sx, y0, sz); m.rotation.y = dir; scene.add(m); addLantai(sx + Math.sin(dir) * 15.8, sz + Math.cos(dir) * 15.8, dir, 1.25, 16.3, y0 + 0.07); hasil.dekRawa = [sx + Math.sin(dir) * 28, y0, sz + Math.cos(dir) * 28]; }
  // Kaki langit: STEM City di seberang teluk, dengan Pulau Langit
  { k = new Kit(); const R = rng(12), W = ['#e9edf5', '#dfe7f2', '#f3e9e0'], A = ['#1d9c93', '#4b3fc4', '#f08a2b', '#e2392f']; for (let i = 0; i < 46; i++) { const x = (R() - 0.5) * 520, z = (R() - 0.5) * 90, h = 24 + R() * 70 * (1 - Math.abs(x) / 330), w = 9 + R() * 8, a = A[i % 4]; for (let j = 0; j < 5; j++) k.add(G.box(w, h / 5 - 1, w), W[i % 3], [x, (j + 0.5) * h / 5, z], [0, j * 0.12 + i, 0]); for (let j = 1; j < 5; j++) k.add(G.box(w * 1.12, 1, w * 1.12), a, [x, j * h / 5, z], [0, j * 0.12 + i, 0]); k.add(G.cone(w * 0.8, 9, 6), a, [x, h + 4, z]); } k.add(G.cyl(330, 345, 6, 40), '#9dc97a', [0, -2, 0], [0, 0, 0], [1, 1, 0.3]); k.add(G.cone(46, 62, 9), '#5d5474', [30, 150, 0], [Math.PI, 0.4, 0]); k.add(G.cyl(47, 46, 5, 14), '#6fb75c', [30, 183, 0]); const m = k.mesh(mat({ flat: true }), false); m.position.set(20, 0, 900); scene.add(m); hasil.kota = m; }
  void CURUG; return hasil;
}
