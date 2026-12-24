// Model prosedural: tokoh, kendaraan, hewan.
import * as THREE from 'three';
import { GB } from './util.js';

const vmat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .75, metalness: 0 });
export const paintMat = c => new THREE.MeshStandardMaterial({ color: c, roughness: .28, metalness: .35, envMapIntensity: 1.1 });
export const glassMat = new THREE.MeshStandardMaterial({ color: '#16202e', roughness: .06, metalness: .7, envMapIntensity: 1.6 });
export const trimMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .55, metalness: .2 });
export const setEnv = env => { for (const m of [glassMat, trimMat]) { m.envMap = env; m.needsUpdate = true; } paintMat.env = env; };

/* ---------- Tokoh ---------- */
export const HEROES = {
  bima: { name: 'Bima', g: 'L', perk: 'Celengan: koin misi +15%', skin: '#c98a5c', hair: '#1d1512', hairStyle: 'spiky', shirt: '#ff5a5f', shirt2: '#ffffff', pants: '#26345e', shoes: '#ffffff', extra: 'backpack', extraC: '#ffb02e' },
  raka: { name: 'Raka', g: 'L', perk: 'Montir: baterai mobil lebih awet', skin: '#e0ab7f', hair: '#3a2318', hairStyle: 'short', shirt: '#12a79d', shirt2: '#0b5f5b', pants: '#4a4238', shoes: '#ffb02e', extra: 'cap', extraC: '#0f3d5c', glasses: true },
  nara: { name: 'Nara', g: 'P', perk: 'Gesit: berlari lebih cepat', skin: '#b9774b', hair: '#241411', hairStyle: 'ponytail', shirt: '#ffb02e', shirt2: '#ff5a5f', pants: '#1f2a44', shoes: '#ff5a5f', extra: 'headband', extraC: '#ff5a5f' },
  sekar: { name: 'Sekar', g: 'P', perk: 'Peneliti: satu petunjuk gratis per teka-teki', skin: '#e6b48a', hair: '#7a4fd0', hairStyle: 'hijab', shirt: '#7a4fd0', shirt2: '#c9b6ff', pants: '#2b2350', shoes: '#ffffff', extra: 'satchel', extraC: '#12a79d' },
};
export const NPCS = {
  sari: { name: 'Kak Sari', role: 'Ketua Tim Nalar', skin: '#d79b6c', hair: '#2a1712', hairStyle: 'bob', shirt: '#1b1036', shirt2: '#ff5a5f', pants: '#1b1036', shoes: '#ff5a5f' },
  volta: { name: 'Pak Volta', role: 'Teknisi listrik', skin: '#c98a5c', hair: '#8d8d8d', hairStyle: 'short', shirt: '#ffb02e', shirt2: '#d9661f', pants: '#26345e', shoes: '#33281f', extra: 'helmet', extraC: '#ffd23e', mustache: true },
  mila: { name: 'Mila Kilat', role: 'Juara balap', skin: '#b9774b', hair: '#ff5a5f', hairStyle: 'ponytail', shirt: '#ffffff', shirt2: '#ff5a5f', pants: '#111827', shoes: '#ff5a5f' },
  pino: { name: 'Chef Pino', role: 'Koki piza', skin: '#e6b48a', hair: '#2a1712', hairStyle: 'short', shirt: '#ffffff', shirt2: '#d13b3b', pants: '#333', shoes: '#111', extra: 'chef', extraC: '#ffffff', mustache: true },
  bahar: { name: 'Kapten Bahar', role: 'Nakhoda kapal', skin: '#a8683f', hair: '#e8e8e8', hairStyle: 'short', shirt: '#17325c', shirt2: '#ffffff', pants: '#ffffff', shoes: '#17325c', extra: 'cap', extraC: '#ffffff' },
  tirta: { name: 'Bu Tirta', role: 'Ahli air bersih', skin: '#d79b6c', hair: '#1c86c7', hairStyle: 'hijab', shirt: '#ffffff', shirt2: '#1c86c7', pants: '#1c4f7a', shoes: '#ffffff' },
  lila: { name: 'Prof. Lila', role: 'Pembuat robot', skin: '#e0ab7f', hair: '#4a2a1a', hairStyle: 'bob', shirt: '#f6f6f6', shirt2: '#12a79d', pants: '#334', shoes: '#111', glasses: true },
  darma: { name: 'Pak Darma', role: 'Petani', skin: '#a8683f', hair: '#222', hairStyle: 'short', shirt: '#3f8f4f', shirt2: '#e8d59a', pants: '#5b4630', shoes: '#3a2c1d', extra: 'caping', extraC: '#e2c274' },
  surya: { name: 'Dr. Surya', role: 'Ahli energi', skin: '#b9774b', hair: '#111', hairStyle: 'spiky', shirt: '#ff8a3d', shirt2: '#ffffff', pants: '#23395d', shoes: '#fff', glasses: true },
  jati: { name: 'Inspektur Jati', role: 'Kepala patroli', skin: '#c98a5c', hair: '#1b1b1b', hairStyle: 'short', shirt: '#2b5c9e', shirt2: '#ffd23e', pants: '#1c2f52', shoes: '#111', extra: 'cap', extraC: '#1c2f52' },
  rani: { name: 'Insinyur Rani', role: 'Perancang jembatan', skin: '#d79b6c', hair: '#2a1712', hairStyle: 'ponytail', shirt: '#ff7a1a', shirt2: '#ffffff', pants: '#2e3a55', shoes: '#5b4630', extra: 'helmet', extraC: '#ffffff' },
  kabut: { name: 'Profesor Kabut', role: 'Dalang kekacauan', skin: '#cdb6a8', hair: '#b9a7ff', hairStyle: 'spiky', shirt: '#4b3a78', shirt2: '#b9a7ff', pants: '#241a40', shoes: '#111', glasses: true, mustache: true },
  tono: { name: 'Bang Tono', role: 'Pengelola taksi', skin: '#a8683f', hair: '#111', hairStyle: 'short', shirt: '#ffd23e', shirt2: '#222222', pants: '#333', shoes: '#111', extra: 'cap', extraC: '#222222' },
  dewi: { name: 'Dewi', role: 'Bos kurir', skin: '#e0ab7f', hair: '#d9661f', hairStyle: 'bob', shirt: '#d9661f', shirt2: '#fff', pants: '#26345e', shoes: '#fff', extra: 'backpack', extraC: '#8a4b20' },
  mbok: { name: 'Mbok Jum', role: 'Pedagang pasar', skin: '#b9774b', hair: '#c0c0c0', hairStyle: 'bun', shirt: '#b0357a', shirt2: '#ffd9a0', pants: '#5a3a22', shoes: '#333' },
  galih: { name: 'Galih', role: 'Penjaga satwa', skin: '#c98a5c', hair: '#33221a', hairStyle: 'short', shirt: '#6b8f3a', shirt2: '#e8d59a', pants: '#7a6a45', shoes: '#4a3820', extra: 'cap', extraC: '#7a6a45' },
  astri: { name: 'Astri', role: 'Astronom', skin: '#e6b48a', hair: '#20305f', hairStyle: 'hijab', shirt: '#30458f', shirt2: '#ffd23e', pants: '#1c2850', shoes: '#fff', glasses: true },
  kanvas: { name: 'Mas Kanvas', role: 'Seniman mural', skin: '#d79b6c', hair: '#12a79d', hairStyle: 'spiky', shirt: '#ffffff', shirt2: '#ff5a5f', pants: '#444', shoes: '#ffb02e' },
  hijau: { name: 'Bu Hijau', role: 'Pahlawan kebersihan', skin: '#c98a5c', hair: '#2f8f55', hairStyle: 'hijab', shirt: '#8fd19e', shirt2: '#ffffff', pants: '#2f5f45', shoes: '#fff' },
};

export function makeHuman(o) {
  const g = new THREE.Group(), M = (gb) => { const m = new THREE.Mesh(gb.build(), vmat); m.castShadow = true; return m; };
  const piv = (parent, x, y, z) => { const p = new THREE.Group(); p.position.set(x, y, z); parent.add(p); return p; };
  const body = piv(g, 0, .86, 0);
  // Badan
  const t = new GB();
  t.cap(.205, .3, o.shirt, 0, .33, 0).cap(.19, .06, o.pants, 0, .03, 0);
  t.cyl(.215, .218, .07, 18, o.shirt2, 0, .3, 0).cyl(.09, .1, .1, 10, o.skin, 0, .64, 0);
  if (o.extra === 'backpack') t.add(new THREE.BoxGeometry(.32, .4, .18), o.extraC, 0, .35, -.25).box(.24, .16, .06, '#5b3a12', 0, .26, -.36);
  if (o.extra === 'satchel') t.box(.1, .22, .26, o.extraC, .24, .05, 0).box(.05, .62, .05, o.extraC, 0, .36, .2, 0, 0, .7);
  body.add(M(t));
  // Kepala
  const head = piv(body, 0, .68, 0), h = new GB(), H = o.hair;
  h.sph(.225, o.skin, 0, .2, 0, 1, 1.08, .98, 16);
  if (o.hairStyle !== 'hijab') h.sph(.045, o.skin, -.22, .19, 0).sph(.045, o.skin, .22, .19, 0);
  for (const s of [-1, 1]) { h.sph(.043, '#ffffff', s * .083, .215, .19, 1, 1.25, .5).sph(.027, '#1a1210', s * .083, .215, .212, 1, 1.35, .5).box(.07, .014, .02, H === '#7a4fd0' || o.hairStyle === 'hijab' ? '#2a1712' : H, s * .085, .292, .2, 0, 0, s * -.12); }
  h.add(new THREE.TorusGeometry(.055, .011, 5, 10, Math.PI), '#8a3b32', 0, .125, .207, -.15, 0, Math.PI).sph(.024, o.skin, 0, .165, .222);
  if (o.mustache) h.cap(.02, .09, H, 0, .137, .222, 0, 0, Math.PI / 2);
  if (o.glasses) for (const s of [-1, 1]) h.add(new THREE.TorusGeometry(.062, .011, 5, 14), '#1b1036', s * .083, .213, .218);
  if (o.hairStyle === 'hijab') { h.add(new THREE.SphereGeometry(.262, 20, 14, Math.PI / 2 + .82, Math.PI * 2 - 1.64), H, 0, .215, -.02, 0, 0, 0, 1, 1.1, 1).add(new THREE.SphereGeometry(.262, 20, 6, 0, 6.3, 0, .72), H, 0, .215, -.02, 0, 0, 0, 1, 1.1, 1).add(new THREE.TorusGeometry(.185, .042, 8, 24), H, 0, .195, .1, -.05, 0, 0, 1, 1.14, 1).add(new THREE.ConeGeometry(.31, .36, 16, 1, true), H, 0, -.06, .01).sph(.2, H, 0, -.05, .06, 1, .5, .85); }
  else {
    h.add(new THREE.SphereGeometry(.242, 16, 10, 0, 6.3, 0, 1.45), H, 0, .22, -.02, -.32, 0, 0, 1, 1.08, 1);
    if (o.hairStyle === 'spiky') for (let i = 0; i < 9; i++) { const a = i * .7; h.add(new THREE.ConeGeometry(.075, .19, 6), H, Math.cos(a) * .12, .45 + (i % 2) * .02, Math.sin(a) * .12 - .02, Math.sin(a) * .7, 0, -Math.cos(a) * .7); }
    if (o.hairStyle === 'short') h.sph(.12, H, .05, .42, .1, 1.3, .55, .9).sph(.1, H, -.08, .42, .1, 1.2, .5, .9);
    if (o.hairStyle === 'ponytail') h.sph(.09, H, 0, .4, -.24).cap(.085, .34, H, 0, .16, -.34, .2).sph(.11, H, .08, .37, .15, 1.3, .55, .55).sph(.09, H, -.1, .37, .15, 1.1, .5, .55).cap(.045, .2, H, -.215, .17, .06, 0, 0, -.06).cap(.045, .2, H, .215, .17, .06, 0, 0, .06);
    if (o.hairStyle === 'bob') h.sph(.12, H, -.19, .14, -.03, .6, 1.4, 1.2).sph(.12, H, .19, .14, -.03, .6, 1.4, 1.2).sph(.2, H, 0, .14, -.12, 1, 1, .7).sph(.1, H, 0, .4, .13, 1.7, .5, .7);
    if (o.hairStyle === 'bun') h.sph(.11, H, 0, .5, -.08);
  }
  const X = o.extraC;
  if (o.extra === 'cap') h.add(new THREE.SphereGeometry(.262, 16, 8, 0, 6.3, 0, 1.5), X, 0, .26, -.01, -.1).cyl(.17, .17, .025, 14, X, 0, .3, .23, .12);
  if (o.extra === 'helmet') h.add(new THREE.SphereGeometry(.285, 16, 8, 0, 6.3, 0, 1.5), X, 0, .27, 0).cyl(.32, .32, .025, 18, X, 0, .29, .03).box(.06, .06, .5, '#ffffff', 0, .54, 0);
  if (o.extra === 'chef') h.cyl(.22, .2, .2, 14, X, 0, .47, 0).sph(.25, X, 0, .62, 0, 1, .55, 1);
  if (o.extra === 'caping') h.add(new THREE.ConeGeometry(.5, .28, 18), X, 0, .5, 0);
  if (o.extra === 'headband') h.add(new THREE.TorusGeometry(.236, .03, 6, 18), X, 0, .31, 0, 1.35);
  head.add(M(h));
  // Lengan & kaki dua ruas
  const limb = (x, y, r, l1, l2, c1, c2, endC, foot) => {
    const a = piv(body, x, y, 0), u = new GB().cap(r, l1, c1, 0, -l1 / 2, 0); a.add(M(u));
    const b = piv(a, 0, -l1 - .03, 0), w = new GB().cap(r * .88, l2, c2, 0, -l2 / 2, 0);
    if (foot) w.sph(.105, endC, 0, -l2 - .05, .05, .85, .62, 1.45).box(.15, .035, .27, '#e9e4da', 0, -l2 - .105, .05); else w.sph(.078, endC, 0, -l2 - .05, 0);
    b.add(M(w)); return [a, b];
  };
  const [aL, aL2] = limb(-.27, .52, .072, .21, .19, o.shirt, o.skin, o.skin), [aR, aR2] = limb(.27, .52, .072, .21, .19, o.shirt, o.skin, o.skin);
  if (o.hairStyle === 'hijab') { for (const [a] of [[aL2], [aR2]]) a.add(M(new GB().cap(.074, .14, o.shirt, 0, -.07, 0))); }
  const [lL, lL2] = limb(-.115, -.02, .1, .28, .27, o.pants, o.pants, o.shoes, 1), [lR, lR2] = limb(.115, -.02, .1, .28, .27, o.pants, o.pants, o.shoes, 1);
  for (const [a, s] of [[aL, -1], [aR, 1]]) a.rotation.z = s * .12;
  g.userData = { body, head, aL, aR, aL2, aR2, lL, lR, lL2, lR2, ph: Math.random() * 6 };
  return g;
}
/** mode: idle | walk | run | air | drive | cheer | talk */
export function poseHuman(g, mode, dt, speed = 1) {
  const u = g.userData, k = 1 - Math.exp(-14 * dt); u.ph += dt * (mode === 'run' ? 11 : mode === 'walk' ? 7.5 * speed : 2.2);
  const s = Math.sin(u.ph), c = Math.cos(u.ph); let T;
  if (mode === 'walk' || mode === 'run') { const A = mode === 'run' ? .95 : .55; T = { lL: s * A, lR: -s * A, lL2: Math.max(0, c) * A * 1.3 + .08, lR2: Math.max(0, -c) * A * 1.3 + .08, aL: -s * A * .9, aR: s * A * .9, aE: mode === 'run' ? -1.35 : -.35, z: .13, by: Math.abs(c) * .05, tilt: mode === 'run' ? .16 : .04 }; }
  else if (mode === 'air') T = { lL: -.7, lR: .25, lL2: .9, lR2: .6, aL: -2.1, aR: -2.1, aE: -.3, z: .4, by: 0, tilt: .05 };
  else if (mode === 'drive') T = { lL: -1.45, lR: -1.45, lL2: 1.1, lR2: 1.1, aL: -1.15, aR: -1.15, aE: -.4, z: -.05, by: 0, tilt: -.1 };
  else if (mode === 'cheer') T = { lL: 0, lR: 0, lL2: 0, lR2: 0, aL: -2.8 + s * .3, aR: -2.8 - s * .3, aE: -.3, z: .3, by: Math.abs(Math.sin(u.ph * 2)) * .16, tilt: 0 };
  else if (mode === 'talk') T = { lL: 0, lR: 0, lL2: 0, lR2: 0, aL: -.1, aR: -.75 + Math.sin(u.ph * 2.2) * .3, aE: -.8, z: .1, by: s * .008, tilt: 0 };
  else T = { lL: 0, lR: 0, lL2: 0, lR2: 0, aL: s * .04, aR: -s * .04, aE: -.12, z: .12, by: s * .008, tilt: 0 };
  const L = (o, v) => { o.rotation.x += (v - o.rotation.x) * k; };
  L(u.lL, T.lL); L(u.lR, T.lR); L(u.lL2, T.lL2); L(u.lR2, T.lR2); L(u.aL, T.aL); L(u.aR, T.aR); L(u.aL2, T.aE); L(u.aR2, T.aE);
  u.aL.rotation.z += (-T.z - u.aL.rotation.z) * k; u.aR.rotation.z += (T.z - u.aR.rotation.z) * k;
  u.body.position.y = .86 + T.by; u.body.rotation.x += (T.tilt - u.body.rotation.x) * k; u.head.rotation.x = -u.body.rotation.x * .7;
}

/* ---------- Kendaraan (depan = +Z) ---------- */
export const VEH = {
  gesit: { name: 'Gesit', desc: 'Mobil listrik kota yang lincah', price: 0, max: 23, acc: 11, turn: 2.3, grip: 7, seat: [.36, .1, -.1] },
  skuter: { name: 'Wuzz', desc: 'Skuter listrik, gampang menyelip', price: 300, max: 17, acc: 10, turn: 3, grip: 9, seat: [0, .28, -.12], open: true },
  badak: { name: 'Badak', desc: 'Jip tangguh untuk segala medan', price: 700, max: 25, acc: 10, turn: 2, grip: 6.5, seat: [.4, .35, 0] },
  kilat: { name: 'Kilat', desc: 'Mobil sport paling cepat', price: 1500, max: 34, acc: 16, turn: 2.4, grip: 6, seat: [.36, -.02, -.25] },
  boks: { name: 'Boks', desc: 'Mobil boks pengantar paket', price: 0, max: 20, acc: 8, turn: 1.9, grip: 7, seat: [.42, .5, .9] },
  taksi: { name: 'Taksi', desc: 'Taksi kota', price: 0, max: 24, acc: 11, turn: 2.2, grip: 7, seat: [.36, .1, -.1] },
  polisi: { name: 'Patroli', desc: 'Mobil patroli', price: 0, max: 24, acc: 12, turn: 2.4, grip: 7, seat: [.36, .1, -.1] },
};
export const CAR_COLORS = [['Koral', '#ff5a5f'], ['Toska', '#12a79d'], ['Mangga', '#ffb02e'], ['Biru', '#2f7de1'], ['Hijau', '#3fae5a'], ['Ungu', '#7a4fd0'], ['Oranye', '#ff7a1a'], ['Putih', '#f3efe6'], ['Hitam', '#22232e']];
const SHAPES = {
  car: { body: [[-2.05, .42], [-2.1, .78], [-1.98, .98], [-1.2, 1.02], [.75, 1], [1.75, .86], [2.08, .7], [2.1, .42]], cab: [[-1.55, 1], [-1.05, 1.5], [.1, 1.52], [.85, .98]], roof: [-1, .1, 1.53], w: 1.76, whl: .34, wz: 1.3 },
  sport: { body: [[-2.1, .36], [-2.18, .72], [-2, .9], [-1.1, .9], [.6, .8], [1.8, .62], [2.2, .48], [2.2, .32]], cab: [[-1.5, .88], [-.85, 1.2], [-.15, 1.2], [.75, .78]], roof: [-.85, -.2, 1.215], w: 1.86, whl: .36, wz: 1.35 },
  jeep: { body: [[-1.95, .55], [-2, 1.12], [-1.9, 1.24], [.85, 1.22], [1.85, 1.16], [1.98, 1.05], [1.98, .55]], cab: [[-1.85, 1.2], [-1.75, 1.88], [.35, 1.9], [.8, 1.2]], roof: [-1.75, .36, 1.92], w: 1.84, whl: .45, wz: 1.22 },
  van: { body: [[-2.4, .5], [-2.4, 1.15], [.9, 1.15], [2.05, 1.05], [2.3, .85], [2.3, .5]], cab: [[.75, 1.12], [.8, 2], [1.45, 2], [2, 1.05]], roof: [.8, 1.45, 2.02], w: 1.9, whl: .38, wz: 1.5, cargo: true },
};
const prof = (pts, w, bevel) => { const s = new THREE.Shape(); pts.forEach(([x, y], i) => i ? s.lineTo(x, y) : s.moveTo(x, y)); s.closePath(); const g = new THREE.ExtrudeGeometry(s, { depth: w - bevel * 2, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 2, steps: 1 }); g.translate(0, 0, -(w - bevel * 2) / 2); g.rotateY(-Math.PI / 2); return g; };
const kindShape = { gesit: 'car', taksi: 'car', polisi: 'car', kilat: 'sport', badak: 'jeep', boks: 'van' };
const cache = {};
/** Geometri per jenis: paint (warna bodi), glass, trim (roda, lampu, aksesoris). */
export function carGeos(kind) {
  if (cache[kind]) return cache[kind];
  const paint = new GB(), glass = new GB(), trim = new GB(), light = new GB();
  if (kind === 'skuter') {
    paint.box(.26, .1, 1.05, '#fff', 0, .3, 0).cap(.05, .85, '#fff', 0, .75, .56, -.2).box(.3, .3, .1, '#fff', 0, .62, .62, -.2);
    trim.cap(.03, .52, '#222', 0, 1.2, .47, 0, 0, Math.PI / 2).cyl(.17, .17, .1, 14, '#222', 0, .17, .66, 0, 0, Math.PI / 2).cyl(.17, .17, .1, 14, '#222', 0, .17, -.56, 0, 0, Math.PI / 2).cyl(.08, .08, .11, 10, '#ddd', 0, .17, .66, 0, 0, Math.PI / 2);
    light.sph(.06, '#fff6d0', 0, 1.02, .6);
  } else {
    const s = SHAPES[kindShape[kind] || 'car'];
    paint.add(prof(s.body, s.w, .09), '#fff'); glass.add(prof(s.cab, s.w - .16, .06), '#fff');
    const [r0, r1, ry] = s.roof; paint.box(s.w - .3, .05, r1 - r0 + .1, '#fff', 0, ry, (r0 + r1) / 2);
    const mid = (s.cab[1][0] + s.cab[2][0]) / 2, py = (s.cab[0][1] + s.cab[1][1]) / 2; for (const sd of [-1, 1]) paint.box(.05, s.cab[1][1] - s.cab[0][1], .09, '#fff', sd * (s.w / 2 - .075), py, mid);
    for (const sd of [-1, 1]) for (const z of [-s.wz, s.wz]) {
      trim.cyl(s.whl, s.whl, .24, 18, '#17171d', sd * (s.w / 2 - .08), s.whl, z, 0, 0, Math.PI / 2).cyl(s.whl * .58, s.whl * .58, .26, 10, '#c9ced6', sd * (s.w / 2 - .08), s.whl, z, 0, 0, Math.PI / 2);
    }
    const zf = Math.max(...s.body.map(p => p[0])), zb = Math.min(...s.body.map(p => p[0])), ly = kindShape[kind] === 'sport' ? .6 : s.whl + .42;
    trim.box(s.w - .5, .14, .1, '#1b1c24', 0, ly - .2, zf + .05).box(.42, .13, .04, '#f5f5f5', 0, ly - .2, zf + .1).box(.42, .13, .04, '#f5f5f5', 0, ly - .22, zb - .1).box(s.w - .1, .12, zf - zb - .4, '#1b1c24', 0, s.whl + .02, 0);
    for (const sd of [-1, 1]) { light.sph(.13, '#fff4cf', sd * (s.w / 2 - .32), ly, zf - .02, 1.4, .8, .8); light.box(.36, .1, .06, '#ff2b2b', sd * (s.w / 2 - .32), ly + .04, zb - .09); paint.box(.16, .12, .1, '#fff', sd * (s.w / 2 + .1), s.cab[0][1] + .08, s.cab[3][0] - .25); }
    if (kind === 'kilat') paint.box(1.6, .05, .32, '#fff', 0, 1.14, -2).box(.06, .22, .2, '#fff', -.6, 1, -1.98).box(.06, .22, .2, '#fff', .6, 1, -1.98);
    if (kind === 'badak') trim.cyl(.42, .42, .2, 16, '#17171d', 0, 1.1, -2.12, Math.PI / 2).box(1.5, .06, 1.6, '#30313b', 0, 2, -.7).box(1.7, .16, .16, '#30313b', 0, .72, 2.06);
    if (kind === 'boks') paint.box(1.98, 1.75, 3.2, '#fff', 0, 1.55, -.82), trim.box(2.0, .28, 3.22, '#ffb02e', 0, 1.3, -.82);
    if (kind === 'taksi') light.box(.7, .2, .26, '#fff0a0', 0, 1.65, -.45), trim.box(1.78, .12, 2.4, '#1b1b1b', 0, .8, -.2);
    if (kind === 'polisi') trim.box(1.8, .3, 1.9, '#1c2f52', 0, .75, -.2).box(1.2, .06, .3, '#222', 0, 1.58, -.45);
  }
  return cache[kind] = { paint: paint.build(), glass: glass.build(), trim: trim.build(), light: light.build() };
}
export function makeCar(kind, color) {
  const g = new THREE.Group(), geo = carGeos(kind), pm = paintMat(color); pm.envMap = paintMat.env || null;
  const mk = (a, m) => { if (!a.attributes.position) return; const x = new THREE.Mesh(a, m); x.castShadow = true; g.add(x); return x; };
  mk(geo.paint, pm); mk(geo.glass, glassMat); mk(geo.trim, trimMat); const li = mk(geo.light, new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false })); if (li) li.castShadow = false;
  g.userData.paint = pm;
  if (kind === 'polisi') { const mk2 = (c, x) => { const m = new THREE.Mesh(new THREE.BoxGeometry(.5, .16, .24), new THREE.MeshBasicMaterial({ color: c, toneMapped: false })); m.position.set(x, 1.68, -.45); g.add(m); return m; }; g.userData.siren = [mk2('#ff2b3c', -.3), mk2('#2b7bff', .3)]; }
  return g;
}

/* ---------- Hewan & robot ---------- */
export function makeAnimal(k) {
  const b = new GB(), P = Math.PI;
  if (k === 'kura') b.sph(.5, '#4f8a3c', 0, .36, 0, 1, .62, 1.15, 14).sph(.52, '#c9b36a', 0, .24, 0, 1, .3, 1.15, 14).sph(.17, '#8fbf5a', 0, .36, .68).sph(.03, '#111', .08, .42, .81).sph(.03, '#111', -.08, .42, .81).sph(.13, '#8fbf5a', .4, .12, .38).sph(.13, '#8fbf5a', -.4, .12, .38).sph(.13, '#8fbf5a', .4, .12, -.38).sph(.13, '#8fbf5a', -.4, .12, -.38);
  if (k === 'kucing') b.cap(.2, .42, '#f0973c', 0, .42, 0, P / 2).sph(.22, '#f0973c', 0, .66, .42).add(new THREE.ConeGeometry(.08, .16, 5), '#f0973c', .12, .88, .42).add(new THREE.ConeGeometry(.08, .16, 5), '#f0973c', -.12, .88, .42).sph(.035, '#111', .08, .7, .62).sph(.035, '#111', -.08, .7, .62).sph(.09, '#fff', 0, .6, .59).cap(.045, .4, '#f0973c', 0, .7, -.42, -.5).cap(.06, .2, '#fff', .11, .16, .22).cap(.06, .2, '#fff', -.11, .16, .22).cap(.06, .2, '#f0973c', .11, .16, -.22).cap(.06, .2, '#f0973c', -.11, .16, -.22);
  if (k === 'bebek') b.sph(.32, '#ffffff', 0, .38, 0, .85, .75, 1.2, 12).sph(.18, '#ffffff', 0, .82, .28).cap(.09, .2, '#fff', 0, .62, .26, .2).box(.17, .05, .2, '#ff9d2e', 0, .8, .5).sph(.03, '#111', .1, .88, .4).sph(.03, '#111', -.1, .88, .4).box(.05, .2, .05, '#ff9d2e', .1, .1, 0).box(.05, .2, .05, '#ff9d2e', -.1, .1, 0);
  if (k === 'katak') b.sph(.34, '#56b947', 0, .3, 0, 1, .7, 1.1, 12).sph(.11, '#7ed56a', .16, .54, .2).sph(.11, '#7ed56a', -.16, .54, .2).sph(.055, '#111', .16, .57, .28).sph(.055, '#111', -.16, .57, .28).sph(.16, '#56b947', .34, .16, -.14, .8, .8, 1.5).sph(.16, '#56b947', -.34, .16, -.14, .8, .8, 1.5);
  if (k === 'robot') b.box(.7, .6, .55, '#f3efe6', 0, .72, 0).box(.56, .4, .45, '#12a79d', 0, 1.26, 0).box(.42, .2, .03, '#0d1b2a', 0, 1.28, .235).sph(.045, '#6ff7e8', .1, 1.28, .25).sph(.045, '#6ff7e8', -.1, 1.28, .25).cyl(.02, .02, .24, 6, '#888', 0, 1.56, 0).sph(.06, '#ff5a5f', 0, 1.7, 0).cyl(.2, .2, .14, 14, '#222', .36, .2, 0, 0, 0, P / 2).cyl(.2, .2, .14, 14, '#222', -.36, .2, 0, 0, 0, P / 2).box(.14, .4, .14, '#ffb02e', .44, .75, .05).box(.14, .4, .14, '#ffb02e', -.44, .75, .05);
  const m = new THREE.Mesh(b.build(), vmat); m.castShadow = true; const g = new THREE.Group(); g.add(m); return g;
}
