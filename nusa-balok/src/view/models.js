// Model orisinal dari bentuk dasar: Jali si jalak, perantau bercaping, kapal, peti, robot, mesin.
import * as THREE from 'three';

const bahan = new Map();
export const mat = (warna, opsi) => {
  const k = warna + JSON.stringify(opsi || {});
  if (!bahan.has(k)) bahan.set(k, new THREE.MeshLambertMaterial({ color: warna, ...opsi }));
  return bahan.get(k);
};
const geo = new Map();
const g = (k, f) => { if (!geo.has(k)) geo.set(k, f()); return geo.get(k); };
export const kotak = (w, h, d, warna, x = 0, y = 0, z = 0, opsi) => {
  const m = new THREE.Mesh(g(`k${w},${h},${d}`, () => new THREE.BoxGeometry(w, h, d)), typeof warna === 'object' ? warna : mat(warna, opsi));
  m.position.set(x, y, z);
  return m;
};
const bola = (r, warna, x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1) => {
  const m = new THREE.Mesh(g(`b${r}`, () => new THREE.SphereGeometry(r, 12, 10)), mat(warna));
  m.position.set(x, y, z);
  m.scale.set(sx, sy, sz);
  return m;
};
const kerucut = (r, h, warna, x = 0, y = 0, z = 0, sisi = 8) => {
  const m = new THREE.Mesh(g(`c${r},${h},${sisi}`, () => new THREE.ConeGeometry(r, h, sisi)), mat(warna));
  m.position.set(x, y, z);
  return m;
};

// Jali: jalak putih bermata biru, ujung sayap dan ekor hitam. Menghadap +z.
export function buatJali() {
  const o = new THREE.Group();
  o.add(bola(0.17, '#fbfbf6', 0, 0, 0, 1, 0.95, 1.35));
  o.add(bola(0.11, '#fbfbf6', 0, 0.13, 0.19));
  for (const s of [-1, 1]) {
    o.add(bola(0.045, '#1f8fd0', s * 0.085, 0.14, 0.24, 0.6, 1, 1));
    o.add(bola(0.022, '#12202b', s * 0.108, 0.14, 0.255));
  }
  const paruh = kerucut(0.035, 0.11, '#f2b705', 0, 0.11, 0.33);
  paruh.rotation.x = Math.PI / 2;
  o.add(paruh);
  for (let i = 0; i < 3; i++) {
    const jambul = kerucut(0.018, 0.17 - i * 0.02, '#fbfbf6', 0, 0.25 - i * 0.02, 0.15 - i * 0.05);
    jambul.rotation.x = -0.7 - i * 0.3;
    o.add(jambul);
  }
  const sayap = [];
  for (const s of [-1, 1]) {
    const p = new THREE.Group();
    p.position.set(s * 0.13, 0.04, 0);
    p.add(kotak(0.22, 0.03, 0.2, '#f4f4ee', s * 0.11, 0, -0.01));
    p.add(kotak(0.08, 0.032, 0.16, '#1c1f26', s * 0.25, 0, -0.03));
    o.add(p);
    sayap.push(p);
  }
  o.add(kotak(0.11, 0.025, 0.2, '#fbfbf6', 0, 0, -0.27));
  o.add(kotak(0.12, 0.027, 0.07, '#1c1f26', 0, 0, -0.39));
  o.userData.sayap = sayap;
  return o;
}

// Perantau: anak bercaping anyaman dengan selendang merah. Menghadap +z, kaki di y = 0.
export function buatPerantau() {
  const o = new THREE.Group();
  const kaki = [];
  for (const s of [-1, 1]) {
    const k = new THREE.Group();
    k.position.set(s * 0.13, 0.62, 0);
    k.add(kotak(0.18, 0.4, 0.2, '#32506b', 0, -0.2, 0));
    k.add(kotak(0.16, 0.22, 0.18, '#b98258', 0, -0.5, 0));
    o.add(k);
    kaki.push(k);
  }
  o.add(kotak(0.48, 0.55, 0.28, '#2f8f83', 0, 0.9, 0));
  o.add(kotak(0.5, 0.11, 0.3, '#d4495a', 0, 1.14, 0));
  for (const s of [-1, 1]) o.add(kotak(0.13, 0.5, 0.16, '#b98258', s * 0.32, 0.9, 0));
  o.add(bola(0.21, '#c48d62', 0, 1.38, 0));
  for (const s of [-1, 1]) o.add(bola(0.027, '#1d1a17', s * 0.08, 1.4, 0.19));
  o.add(kerucut(0.46, 0.25, '#d9b35f', 0, 1.62, 0, 16));
  o.add(kerucut(0.47, 0.03, '#9b7434', 0, 1.5, 0, 16));
  o.userData.kaki = kaki;
  return o;
}

export function buatKapal() {
  const o = new THREE.Group();
  o.add(kotak(1.6, 0.7, 4.2, '#8c4a32', 0, 0.2, 0));
  const haluan = kerucut(0.8, 1.4, '#8c4a32', 0, 0.2, 2.75, 4);
  haluan.rotation.x = Math.PI / 2;
  haluan.scale.set(1.2, 1, 0.55);
  o.add(haluan);
  o.add(kotak(1.7, 0.12, 4.3, '#f2b705', 0, 0.6, 0));
  o.add(kotak(0.12, 3, 0.12, '#5d4030', 0, 2, 0.2));
  const layar = new THREE.Mesh(new THREE.ConeGeometry(1.3, 2.3, 3), mat('#f6efdc'));
  layar.position.set(0, 2.35, 0.15);
  layar.scale.set(0.08, 1, 1);
  o.add(layar);
  o.add(kotak(0.9, 0.6, 1, '#2f7fa8', 0, 0.95, -1.2));
  return o;
}

export function buatPeti() {
  const o = new THREE.Group();
  o.add(kotak(0.95, 0.75, 0.95, '#b8834c', 0, 0.375, 0));
  for (const y of [0.08, 0.67]) o.add(kotak(1, 0.1, 1, '#6e4a2b', 0, y, 0));
  o.add(kotak(0.16, 0.77, 0.99, '#6e4a2b', 0, 0.38, 0));
  return o;
}

export function buatRobot() {
  const o = new THREE.Group();
  o.add(kotak(0.62, 0.42, 0.62, '#d98a4b', 0, 0.36, 0));
  o.add(kotak(0.44, 0.24, 0.34, '#2f8f83', 0, 0.69, 0.02));
  for (const s of [-1, 1]) {
    o.add(bola(0.06, '#bff4ff', s * 0.1, 0.7, 0.2));
    o.add(kotak(0.14, 0.2, 0.66, '#39424c', s * 0.36, 0.11, 0));
  }
  const bor = kerucut(0.14, 0.3, '#cfd8dc', 0, 0.36, 0.46, 6);
  bor.rotation.x = Math.PI / 2;
  o.add(bor);
  o.add(kotak(0.03, 0.18, 0.03, '#39424c', 0, 0.9, 0));
  o.add(bola(0.05, '#e0475b', 0, 1.0, 0));
  o.userData.bor = bor;
  return o;
}

export function buatKincir() {
  const o = new THREE.Group();
  const roda = new THREE.Group();
  const lingkar = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.05, 6, 20), mat('#8c5d33'));
  roda.add(lingkar);
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    const sirip = kotak(0.08, 0.55, 0.05, '#a87443', Math.cos(a) * 0.27, Math.sin(a) * 0.27, 0);
    sirip.rotation.z = a - Math.PI / 2;
    roda.add(sirip);
    const bilah = kotak(0.22, 0.05, 0.36, '#d9b35f', Math.cos(a) * 0.6, Math.sin(a) * 0.6, 0);
    bilah.rotation.z = a;
    roda.add(bilah);
  }
  roda.add(bola(0.09, '#c8763c'));
  roda.position.y = 0.62;
  o.add(roda);
  for (const s of [-1, 1]) o.add(kotak(0.12, 0.7, 0.1, '#5d4030', 0, 0.3, s * 0.28));
  o.userData.roda = roda;
  return o;
}

export function buatPanel() {
  const o = new THREE.Group();
  o.add(kotak(0.12, 0.5, 0.12, '#59656f', 0, 0.25, 0));
  const p = new THREE.Group();
  p.add(kotak(0.98, 0.06, 0.82, '#1d3560', 0, 0, 0));
  for (const x of [-0.25, 0, 0.25]) p.add(kotak(0.015, 0.07, 0.8, '#9fb6d8', x, 0, 0));
  p.add(kotak(0.96, 0.07, 0.015, '#9fb6d8', 0, 0, 0));
  p.position.y = 0.55;
  p.rotation.x = 0.35;
  o.add(p);
  return o;
}
