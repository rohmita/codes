// Model kendaraan low-poly buatan sendiri. Semua menghadap +z, roda menyentuh y = 0.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

export const CARS = [
  { id: 'kancil', name: 'Si Kancil', blurb: 'Lincah dan jinak di tikungan', top: 66, acc: 30, turn: 1.95, nitro: 1.0, stars: 0, color: 0xffc914 },
  { id: 'angkot', name: 'Angkot Ngebut', blurb: 'Nitronya awet, bodinya galak', top: 68, acc: 27, turn: 1.7, nitro: 1.45, stars: 0, color: 0x13b5a3 },
  { id: 'bajaj', name: 'Bajaj Roket', blurb: 'Akselerasi gila, drift liar', top: 67, acc: 40, turn: 2.25, nitro: 1.1, stars: 3, color: 0xff6a1a },
  { id: 'garuda', name: 'Garuda GT', blurb: 'Paling kencang se-Nusantara', top: 76, acc: 33, turn: 1.85, nitro: 1.15, stars: 6, color: 0xe63b2e },
];

const paint = (color, opts = {}) => new THREE.MeshStandardMaterial({ color, metalness: 0.55, roughness: 0.28, ...opts });
const M = {
  glass: paint(0x0b1a2e, { metalness: 0.9, roughness: 0.08 }),
  tire: new THREE.MeshStandardMaterial({ color: 0x14141a, roughness: 0.9 }),
  rim: paint(0xd8dbe6, { metalness: 0.95, roughness: 0.2 }),
  dark: new THREE.MeshStandardMaterial({ color: 0x1c1d26, roughness: 0.7, metalness: 0.2 }),
  white: paint(0xf7f5ee),
  gold: paint(0xffb703, { metalness: 0.9 }),
  head: new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfff2c4, emissiveIntensity: 2.4 }),
  tail: new THREE.MeshStandardMaterial({ color: 0x550000, emissive: 0xff1a2b, emissiveIntensity: 2.6 }),
};

// Badan mobil dari profil samping (z, y) yang diekstrusi selebar w
function profile(points, w, mat, bevel = 0.12) {
  const shape = new THREE.Shape();
  points.forEach(([z, y], i) => (i ? shape.lineTo(z, y) : shape.moveTo(z, y)));
  const g = new THREE.ExtrudeGeometry(shape, {
    depth: w - bevel * 2, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 2, curveSegments: 4,
  });
  g.translate(0, 0, -(w - bevel * 2) / 2);
  g.rotateY(-Math.PI / 2);
  return new THREE.Mesh(g, mat);
}

const boxGeo = new THREE.BoxGeometry(1, 1, 1);
function box(w, h, l, mat, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(boxGeo, mat);
  m.scale.set(w, h, l);
  m.position.set(x, y, z);
  return m;
}

const tireGeo = new THREE.CylinderGeometry(1, 1, 1, 18).rotateZ(Math.PI / 2);
const rimGeo = mergeGeometries([
  new THREE.CylinderGeometry(0.62, 0.62, 1.04, 14).rotateZ(Math.PI / 2),
  new THREE.BoxGeometry(1.08, 1.2, 0.16),
  new THREE.BoxGeometry(1.08, 0.16, 1.2),
].map((g) => g.toNonIndexed()));
function wheel(r, width, x, z) {
  const w = new THREE.Group();
  const spin = new THREE.Group();
  const t = new THREE.Mesh(tireGeo, M.tire);
  t.scale.set(width, r, r);
  const rim = new THREE.Mesh(rimGeo, M.rim);
  rim.scale.set(width, r, r);
  spin.add(t, rim);
  w.add(spin);
  w.position.set(x, r, z);
  w.userData = { spin, r, front: z > 0 };
  return w;
}

export function textTexture(lines, { w = 512, h = 256, bg = '#ffc914', fg = '#1a1c2c', edge = '#e63b2e', size = 74 } = {}) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d');
  g.fillStyle = bg;
  g.fillRect(0, 0, w, h);
  g.strokeStyle = edge;
  g.lineWidth = 18;
  g.strokeRect(9, 9, w - 18, h - 18);
  g.fillStyle = fg;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  const lh = Math.min(size * 1.15, (h - 50) / lines.length);
  lines.forEach((line, i) => {
    let fs = Math.min(size, lh * 0.92);
    g.font = `${fs}px Bungee, Impact, sans-serif`;
    const tw = g.measureText(line).width;
    if (tw > w - 60) g.font = `${(fs * (w - 60)) / tw}px Bungee, Impact, sans-serif`;
    g.fillText(line, w / 2, h / 2 + (i - (lines.length - 1) / 2) * lh);
  });
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function lights(g, halfW, frontZ, backZ, y) {
  for (const x of [-halfW, halfW]) {
    g.add(box(0.38, 0.16, 0.08, M.head, x, y, frontZ));
    g.add(box(0.42, 0.16, 0.08, M.tail, x, y + 0.05, backZ));
  }
}

const builders = {
  kancil(color) {
    const g = new THREE.Group();
    const body = paint(color);
    g.add(profile([[-1.75, 0.35], [1.75, 0.35], [1.85, 0.75], [1.35, 0.95], [-1.7, 1.05], [-1.85, 0.7]], 1.8, body));
    g.add(profile([[-1.55, 1.0], [0.85, 0.96], [0.25, 1.55], [-1.2, 1.6]], 1.55, M.glass, 0.08));
    g.add(box(1.5, 0.08, 1.35, body, 0, 1.66, -0.5));
    g.add(box(0.28, 0.02, 3.5, M.white, 0, 1.08, 0));
    g.add(box(0.28, 0.03, 1.3, M.white, 0, 1.72, -0.5));
    g.add(box(1.6, 0.08, 0.35, M.dark, 0, 1.55, -1.55));
    lights(g, 0.62, 1.88, -1.9, 0.72);
    const wheels = [wheel(0.42, 0.34, -0.99, 1.15), wheel(0.42, 0.34, 0.99, 1.15), wheel(0.42, 0.38, -0.99, -1.15), wheel(0.42, 0.38, 0.99, -1.15)];
    return { g, wheels, len: 3.8, wid: 2.1, exhaust: [[-0.55, 0.45, -1.9], [0.55, 0.45, -1.9]] };
  },
  angkot(color) {
    const g = new THREE.Group();
    const body = paint(color);
    g.add(profile([[-2.1, 0.45], [2.0, 0.45], [2.15, 1.1], [1.6, 1.4], [1.0, 2.2], [-2.05, 2.25], [-2.15, 0.9]], 1.9, body));
    g.add(profile([[1.02, 1.4], [1.62, 1.38], [1.05, 2.12]], 1.94, M.glass, 0.02));
    for (const z of [-1.45, -0.6, 0.3]) g.add(box(1.96, 0.55, 0.68, M.glass, 0, 1.72, z));
    g.add(box(1.98, 0.14, 4.0, M.white, 0, 1.22, -0.05));
    g.add(box(1.99, 0.09, 4.0, M.gold, 0, 1.06, -0.05));
    g.add(box(1.5, 0.08, 2.4, M.dark, 0, 2.42, -0.6));
    g.add(box(0.5, 0.36, 0.8, paint(0xe63b2e), -0.3, 2.64, -1.0));
    g.add(box(0.6, 0.28, 0.5, paint(0xffc914), 0.35, 2.6, -0.3));
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.45), new THREE.MeshBasicMaterial({ map: textTexture(['KEJAR SETORAN'], { h: 154, size: 64 }) }));
    sign.position.set(0, 1.75, -2.25);
    sign.rotation.y = Math.PI;
    g.add(sign);
    lights(g, 0.68, 2.22, -2.24, 0.85);
    const wheels = [wheel(0.44, 0.34, -0.96, 1.35), wheel(0.44, 0.34, 0.96, 1.35), wheel(0.44, 0.34, -0.96, -1.35), wheel(0.44, 0.34, 0.96, -1.35)];
    return { g, wheels, len: 4.4, wid: 2.2, exhaust: [[0.6, 0.45, -2.25]] };
  },
  bajaj(color) {
    const g = new THREE.Group();
    const body = paint(color);
    g.add(profile([[-1.4, 0.4], [0.9, 0.4], [1.55, 0.55], [1.35, 1.15], [0.85, 1.25], [0.8, 0.8], [-0.35, 0.75], [-0.45, 1.15], [-1.45, 1.2]], 1.55, body));
    g.add(profile([[-1.45, 1.85], [0.75, 1.9], [0.95, 2.08], [-0.2, 2.3], [-1.35, 2.15]], 1.6, M.dark, 0.08));
    g.add(profile([[0.9, 1.22], [1.18, 1.2], [0.86, 1.9], [0.72, 1.9]], 1.35, M.glass, 0.02));
    for (const x of [-0.72, 0.72]) g.add(box(0.08, 0.8, 0.1, body, x, 1.55, -1.3), box(0.08, 0.7, 0.1, body, x, 1.55, -0.35));
    g.add(box(1.4, 0.65, 0.12, body, 0, 1.5, -1.42));
    g.add(box(1.58, 0.1, 2.2, M.gold, 0, 0.82, -0.3));
    lights(g, 0.5, 1.6, -1.57, 0.75);
    const wheels = [wheel(0.4, 0.26, 0, 1.2), wheel(0.42, 0.36, -0.82, -0.9), wheel(0.42, 0.36, 0.82, -0.9)];
    return { g, wheels, len: 3.2, wid: 1.9, exhaust: [[0.4, 0.5, -1.6]] };
  },
  garuda(color) {
    const g = new THREE.Group();
    const body = paint(color, { metalness: 0.7, roughness: 0.2 });
    g.add(profile([[-2.15, 0.3], [2.25, 0.3], [2.35, 0.48], [1.0, 0.82], [-1.2, 1.02], [-2.2, 0.98]], 2.05, body, 0.14));
    g.add(profile([[-1.15, 0.95], [0.85, 0.82], [0.05, 1.33], [-0.55, 1.34]], 1.45, M.glass, 0.1));
    for (const x of [-1.02, 1.02]) g.add(box(0.18, 0.22, 2.0, M.dark, x, 0.42, 0));
    g.add(box(2.2, 0.07, 0.55, M.gold, 0, 1.42, -2.0));
    for (const x of [-0.7, 0.7]) g.add(box(0.09, 0.45, 0.2, M.dark, x, 1.18, -1.95));
    for (const x of [-0.2, 0.2]) g.add(box(0.14, 0.02, 1.4, M.gold, x, 1.0, 1.15));
    lights(g, 0.72, 2.4, -2.34, 0.6);
    g.add(box(1.0, 0.08, 0.06, M.tail, 0, 0.78, -2.35));
    const wheels = [wheel(0.42, 0.4, -1.02, 1.42), wheel(0.42, 0.4, 1.02, 1.42), wheel(0.46, 0.46, -1.02, -1.4), wheel(0.46, 0.46, 1.02, -1.4)];
    return { g, wheels, len: 4.6, wid: 2.4, exhaust: [[-0.45, 0.45, -2.35], [0.45, 0.45, -2.35]] };
  },
};

let plate;
export function makeCar(id, color) {
  const spec = CARS.find((c) => c.id === id);
  const b = builders[id](color ?? spec.color);
  const root = new THREE.Group();
  const body = new THREE.Group();
  body.add(b.g);
  root.add(body);
  b.wheels.forEach((w) => root.add(w));
  // bumper dan pelat nomor
  const rear = -b.len / 2 - (id === 'bajaj' ? 0.02 : 0.08);
  body.add(box(b.wid * 0.66, 0.2, 0.16, M.dark, 0, 0.45, rear + 0.04));
  plate ||= new THREE.MeshBasicMaterial({ map: textTexture(['N 5 KLT'], { w: 256, h: 96, bg: '#f7f5ee', fg: '#141527', edge: '#141527', size: 52 }) });
  const pm = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.23), plate);
  pm.position.set(0, 0.72, rear - 0.07);
  pm.rotation.y = Math.PI;
  body.add(pm);
  root.userData.color = new THREE.Color(color ?? spec.color).getHexString();
  return { root, body, wheels: b.wheels, len: b.len, wid: b.wid, exhaust: b.exhaust };
}

export function underglow(color) {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d');
  const grd = g.createRadialGradient(64, 64, 4, 64, 64, 64);
  grd.addColorStop(0, 'rgba(255,255,255,.9)');
  grd.addColorStop(0.45, 'rgba(255,255,255,.35)');
  grd.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grd;
  g.fillRect(0, 0, 128, 128);
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(4.2, 6.4),
    new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), color, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 }),
  );
  m.rotation.x = -Math.PI / 2;
  m.position.y = 0.06;
  return m;
}

/* ---------- Lalu lintas ---------- */
export const SLOGANS = [
  ['DOA IBU', 'MENYERTAIMU'], ['PULANG MALU', 'GAK PULANG RINDU'], ['BIAR LAMBAT', 'ASAL SELAMAT'],
  ['UTAMAKAN', 'SETORAN'], ['DEMI ANAK', 'ISTRI'], ['SABAR BOS', 'LAGI NYICIL'],
  ['REZEKI SUDAH', 'ADA YANG NGATUR'], ['KEJARLAH DAKU', 'KAU KUSALIP'], ['SENGGOL DIKIT', 'LAPOR EMAK'],
  ['JARAK KITA', 'JAGA YA'], ['ANTAR MUATAN', 'BUKAN PERASAAN'], ['KERJA KERAS', 'BIAR GAK DITANYA'],
];

const slogCache = new Map();
function sloganMat(i) {
  if (!slogCache.has(i)) {
    const pal = [['#ffc914', '#1a1c2c', '#e63b2e'], ['#f7f5ee', '#e63b2e', '#13b5a3'], ['#13b5a3', '#fff', '#ffc914'], ['#e63b2e', '#fff6c2', '#ffc914']][i % 4];
    slogCache.set(i, new THREE.MeshStandardMaterial({
      map: textTexture(SLOGANS[i], { bg: pal[0], fg: pal[1], edge: pal[2], h: 320 }),
      emissive: 0xffffff, emissiveIntensity: 0.3,
    }));
    const m = slogCache.get(i);
    m.emissiveMap = m.map;
  }
  return slogCache.get(i);
}
let telolet;
export function makeTraffic(kind, rand) {
  const root = new THREE.Group();
  const col = [0x2f6fed, 0x13b5a3, 0xe63b2e, 0xffc914, 0x7b4bd6, 0x2fa84f][Math.floor(rand() * 6)];
  const body = paint(col, { roughness: 0.45 });
  const wheels = [];
  let len = 4, wid = 2.2, slogan = null;
  const addW = (r, x, z) => { const w = wheel(r, 0.4, x, z); wheels.push(w); root.add(w); };
  if (kind === 'truk') {
    len = 7; wid = 2.7;
    slogan = Math.floor(rand() * SLOGANS.length);
    root.add(profile([[1.7, 0.7], [3.4, 0.7], [3.5, 1.6], [3.1, 2.7], [1.7, 2.7]], 2.4, body));
    root.add(profile([[3.12, 1.75], [3.52, 1.7], [3.14, 2.55]], 2.3, M.glass, 0.02));
    root.add(box(2.6, 2.2, 4.7, paint(0x2b2d42, { roughness: 0.6, metalness: 0.1 }), 0, 2.05, -0.9));
    root.add(box(2.64, 0.18, 4.74, M.gold, 0, 3.0, -0.9));
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(2.45, 1.55), sloganMat(slogan));
    sign.position.set(0, 2.0, -3.27);
    sign.rotation.y = Math.PI;
    root.add(sign);
    for (const z of [2.5, -1.4, -2.5]) { addW(0.55, -1.15, z); addW(0.55, 1.15, z); }
    for (const x of [-1.0, 1.0]) root.add(box(0.35, 0.22, 0.1, M.tail, x, 0.95, -3.3), box(0.4, 0.22, 0.1, M.head, x, 1.05, 3.55));
  } else if (kind === 'bus') {
    len = 9; wid = 2.8;
    root.add(profile([[-4.4, 0.7], [4.3, 0.7], [4.55, 1.5], [4.2, 3.4], [-4.45, 3.45]], 2.6, body));
    root.add(box(2.66, 0.9, 7.6, M.glass, 0, 2.55, -0.15));
    root.add(profile([[4.3, 1.8], [4.56, 1.75], [4.28, 3.15]], 2.45, M.glass, 0.02));
    root.add(box(2.68, 0.3, 8.8, M.white, 0, 1.65, 0), box(2.7, 0.16, 8.8, M.gold, 0, 1.38, 0));
    telolet ||= new THREE.MeshBasicMaterial({ map: textTexture(['OM TELOLET OM'], { h: 150, size: 60 }) });
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(2.3, 0.68), telolet);
    sign.position.set(0, 2.55, -4.62);
    sign.rotation.y = Math.PI;
    root.add(sign);
    for (const z of [3, -2.3, -3.4]) { addW(0.58, -1.2, z); addW(0.58, 1.2, z); }
    for (const x of [-1.05, 1.05]) root.add(box(0.35, 0.5, 0.1, M.tail, x, 1.1, -4.6), box(0.45, 0.25, 0.1, M.head, x, 1.1, 4.66));
  } else if (kind === 'motor') {
    len = 2.0; wid = 0.9;
    root.add(box(0.35, 0.4, 1.3, body, 0, 0.75, 0), box(0.6, 0.7, 0.35, M.dark, 0, 1.3, -0.15), box(0.42, 0.42, 0.42, paint(0x2fa84f), 0, 1.85, -0.05), box(0.5, 0.45, 0.45, paint(0x2fa84f), 0, 1.15, -0.75), box(0.2, 0.16, 0.08, M.tail, 0, 0.8, -1.0));
    addW(0.35, 0, 0.75); addW(0.35, 0, -0.7);
  } else {
    const c = makeCar(rand() < 0.6 ? 'angkot' : 'kancil', col);
    return { root: c.root, wheels: c.wheels, len: c.len, wid: c.wid, slogan: null, kind };
  }
  return { root, wheels, len, wid, slogan, kind };
}

// Satukan mesh statis per material agar draw call lalu lintas tetap sedikit
export function bakeStatic(group) {
  group.updateMatrixWorld(true);
  const inv = group.matrixWorld.clone().invert();
  const byMat = new Map();
  const remove = [];
  group.traverse((o) => {
    if (!o.isMesh) return;
    for (let p = o; p && p !== group; p = p.parent) if (p.userData.spin) return;
    let geo = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
    for (const name of Object.keys(geo.attributes)) if (!['position', 'normal', 'uv'].includes(name)) geo.deleteAttribute(name);
    geo.applyMatrix4(inv.clone().multiply(o.matrixWorld));
    if (!byMat.has(o.material)) byMat.set(o.material, []);
    byMat.get(o.material).push(geo);
    remove.push(o);
  });
  remove.forEach((o) => o.removeFromParent());
  for (const [mat, geos] of byMat) group.add(new THREE.Mesh(mergeGeometries(geos), mat));
  return group;
}
