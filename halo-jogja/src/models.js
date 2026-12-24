// Karakter, kendaraan, dan properti. Semua dibuat dari bentuk dasar; depan = +z.
import * as THREE from 'three';
import { bundle, Box, Cyl, Sph, Cone, Cap, Tor, M, mat } from './gfx/builder.js';
import * as tex from './gfx/textures.js';
import { rng } from './util.js';

// ---------------- Manusia ----------------
export function human({
  shirt = '#b9472f', pants = '#2d3440', skin = '#b9825a', hair = '#171210',
  head = 'hair', scarf = '#7a3b52', batikKind, scale = 1,
} = {}) {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);

  const torsoParts = [];
  if (!batikKind) torsoParts.push([Cap(0.24, 0.34), shirt, 0, 1.2, 0]);
  torsoParts.push(
    [Box(0.38, 0.14, 0.26), pants, 0, 0.9, 0],
    [Cyl(0.07, 0.07, 0.1), skin, 0, 1.56, 0],
    [Sph(0.17, 12), skin, 0, 1.73, 0],
    [Sph(0.022, 6), '#1a1210', -0.06, 1.75, 0.155],
    [Sph(0.022, 6), '#1a1210', 0.06, 1.75, 0.155],
  );
  if (head === 'kerudung') {
    torsoParts.push(
      [new THREE.SphereGeometry(0.205, 14, 10, Math.PI * 0.78, Math.PI * 1.44), scarf, 0, 1.75, -0.005],
      [new THREE.SphereGeometry(0.2, 14, 8, 0, Math.PI * 2, 0, Math.PI * 0.32), scarf, 0, 1.76, 0.01],
      [Cone(0.29, 0.38, 12), scarf, 0, 1.45, -0.02],
    );
  } else if (head === 'blangkon') {
    torsoParts.push(
      [Cyl(0.16, 0.185, 0.12, 14), '#3b2414', 0, 1.86, 0],
      [Sph(0.158, 12), '#4a2e18', 0, 1.88, 0],
      [Sph(0.07, 8), '#3b2414', 0, 1.78, -0.17],
    );
  } else if (head === 'peci') {
    torsoParts.push([Cyl(0.14, 0.16, 0.13, 14), '#141414', 0, 1.87, 0]);
  } else if (head === 'caping') {
    torsoParts.push([Cone(0.38, 0.19, 14), '#c9a25a', 0, 1.93, 0]);
  } else if (head === 'helm') {
    torsoParts.push([new THREE.SphereGeometry(0.21, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.55), scarf, 0, 1.76, -0.01]);
  } else {
    torsoParts.push([new THREE.SphereGeometry(0.185, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.5), hair, 0, 1.76, -0.02, 0, -0.25]);
    if (head === 'bun') torsoParts.push([Sph(0.09, 8), hair, 0, 1.73, -0.18]);
    if (head === 'long') torsoParts.push([Box(0.28, 0.38, 0.1), hair, 0, 1.6, -0.14]);
  }
  body.add(bundle(torsoParts));
  if (batikKind) {
    const m = mat(`batik:${batikKind}:${shirt}`, () => {
      const t = tex.batik(batikKind, shirt).clone();
      t.repeat.set(3, 2);
      return new THREE.MeshStandardMaterial({ map: t, roughness: 0.8 });
    });
    const chest = new THREE.Mesh(Cap(0.24, 0.34), m);
    chest.position.y = 1.2;
    chest.castShadow = true;
    body.add(chest);
  }

  const limb = (x, y, parts) => {
    const pivot = new THREE.Group();
    pivot.position.set(x, y, 0);
    pivot.add(bundle(parts));
    body.add(pivot);
    return pivot;
  };
  const sleeve = batikKind ? shirt : shirt;
  const arm = (side) => limb(side * 0.31, 1.42, [
    [Cap(0.075, 0.18), sleeve, 0, -0.14, 0],
    [Cap(0.06, 0.24), skin, 0, -0.45, 0],
    [Sph(0.065, 8), skin, 0, -0.63, 0],
  ]);
  const leg = (side) => limb(side * 0.12, 0.88, [
    [Cap(0.095, 0.55), pants, 0, -0.4, 0],
    [Box(0.15, 0.1, 0.27), '#201a17', 0, -0.83, 0.05],
  ]);
  const armL = arm(1), armR = arm(-1), legL = leg(1), legR = leg(-1);
  root.scale.setScalar(scale);

  let phase = 0;
  let punch = 0;
  root.userData.punch = () => { punch = 0.32; };
  // speed m/s; pose: 'walk' | 'sit' | 'ride' | 'fall' | 'carry'
  root.userData.animate = (dt, speed, pose = 'walk') => {
    phase += dt * (2 + speed * 1.75);
    const sw = Math.min(1, speed / 4) * (speed > 6 ? 1.05 : 0.75);
    const s = Math.sin(phase);
    body.rotation.set(0, 0, 0);
    body.position.y = 0;
    armL.rotation.z = 0.08;
    armR.rotation.z = -0.08;
    if (pose === 'sit' || pose === 'ride') {
      legL.rotation.x = legR.rotation.x = -1.45;
      armL.rotation.x = armR.rotation.x = pose === 'ride' ? -1.15 : -0.35;
      return;
    }
    if (pose === 'fall') {
      body.rotation.x = -1.45;
      body.position.y = 0.3;
      legL.rotation.x = 0.3;
      legR.rotation.x = -0.2;
      armL.rotation.x = armR.rotation.x = -2.6;
      return;
    }
    legL.rotation.x = s * sw;
    legR.rotation.x = -s * sw;
    armL.rotation.x = -s * sw * 0.85;
    armR.rotation.x = s * sw * 0.85;
    body.position.y = Math.abs(Math.cos(phase)) * 0.06 * Math.min(1, speed / 3);
    body.rotation.x = speed > 6 ? 0.16 : 0;
    if (pose === 'carry') armL.rotation.x = armR.rotation.x = -1.25;
    if (punch > 0) {
      punch -= dt;
      armR.rotation.x = -1.7 * Math.sin((punch / 0.32) * Math.PI);
    }
  };
  return root;
}

export const SHIRTS = ['#b9472f', '#2f6b5e', '#d9a441', '#41527a', '#8a4f7d', '#e8e2d4', '#3c3c3c', '#c96f3b', '#5d7d3a'];
export function randomHuman(r) {
  const head = r.pick(['hair', 'hair', 'long', 'bun', 'kerudung', 'kerudung', 'blangkon', 'peci', 'caping']);
  return human({
    shirt: r.pick(SHIRTS),
    pants: r.pick(['#2d3440', '#4b3a2a', '#27405c', '#3a3a3a', '#6b5a45']),
    skin: r.pick(['#b9825a', '#a56c47', '#c8976c', '#93603f']),
    head,
    scarf: r.pick(['#7a3b52', '#2f6b5e', '#c9b27b', '#394b7d', '#d8d2c6']),
    batikKind: r() < 0.3 ? r.pick(['kawung', 'parang', 'truntum']) : undefined,
    scale: r.range(0.93, 1.04),
  });
}

// ---------------- Kendaraan ----------------
const TYRE = '#17171a';
const wheelPair = (radius, width, track, z) => {
  const parts = [];
  for (const x of track ? [-track / 2, track / 2] : [0]) {
    parts.push(
      [Cyl(radius, radius, width, 14), TYRE, x, 0, 0, 0, 0, Math.PI / 2],
      [Cyl(radius * 0.5, radius * 0.5, width + 0.02, 8), '#b9bcc0', x, 0, 0, 0, 0, Math.PI / 2],
      [Box(width + 0.03, radius * 0.9, 0.05), '#6e7276', x, 0, 0],
    );
  }
  const g = new THREE.Group();
  g.add(bundle(parts));
  g.position.set(0, radius, z);
  g.userData.radius = radius;
  return g;
};

const lamps = (list, color, key) => {
  const g = new THREE.Group();
  const m = mat('veh:' + key, () => new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 1.6 }));
  for (const [x, y, z, s = 0.14] of list) {
    const mesh = new THREE.Mesh(Box(s, s * 0.7, 0.06), m);
    mesh.position.set(x, y, z);
    g.add(mesh);
  }
  return g;
};

// spec: dipakai fisika (maks m/s, akselerasi, kemampuan belok, setengah panjang/lebar, kursi)
export const VEHICLES = {
  motor: { name: 'Skutik', max: 22, acc: 11, turn: 2.5, len: 0.9, wid: 0.45, seat: [0, 0.3, -0.18], pose: 'ride' },
  becak: { name: 'Becak', max: 7, acc: 3, turn: 1.7, len: 1.25, wid: 0.75, seat: [0, 0.55, -0.8], pose: 'ride' },
  andong: { name: 'Andong', max: 8, acc: 3, turn: 1.3, len: 2.1, wid: 0.9, seat: [0, 0.75, 0.55], pose: 'sit' },
  mobil: { name: 'Mobil', max: 27, acc: 9, turn: 1.9, len: 2.0, wid: 0.95, seat: null },
  bus: { name: 'Bus', max: 17, acc: 5, turn: 1.2, len: 4.3, wid: 1.3, seat: null },
  truk: { name: 'Truk', max: 19, acc: 6, turn: 1.4, len: 2.9, wid: 1.15, seat: null },
  jeep: { name: 'Jeep', max: 21, acc: 8.5, turn: 2.0, len: 1.8, wid: 0.95, seat: [0.38, 0.55, -0.1], pose: 'sit' },
  atv: { name: 'ATV', max: 19, acc: 10, turn: 2.4, len: 0.95, wid: 0.65, seat: [0, 0.42, -0.2], pose: 'ride' },
  gowes: { name: 'Mobil Gowes', max: 8, acc: 3.5, turn: 1.8, len: 1.4, wid: 0.8, seat: [0.35, 0.3, -0.2], pose: 'sit' },
  polisiMotor: { name: 'Motor Polisi', max: 21, acc: 10, turn: 2.6, len: 0.95, wid: 0.45, seat: [0, 0.3, -0.18], pose: 'ride' },
  polisi: { name: 'Mobil Polisi', max: 24, acc: 9, turn: 2.1, len: 2.0, wid: 0.95, seat: null },
};

export function vehicle(type, color) {
  const g = new THREE.Group();
  const wheels = [];
  const fronts = [];
  const add = (...m) => g.add(...m);
  const W = (radius, width, track, z, front) => {
    const w = wheelPair(radius, width, track, z);
    wheels.push(w);
    if (front) fronts.push(w);
    add(w);
  };
  const body = (parts, m) => add(bundle(parts, m));

  if (type === 'motor' || type === 'polisiMotor') {
    const c = color || (type === 'motor' ? '#d9432b' : '#1d3b6e');
    body([
      [Box(0.36, 0.32, 0.85), c, 0, 0.62, -0.28],
      [Box(0.28, 0.1, 0.62), '#1b1b1d', 0, 0.83, -0.3],
      [Box(0.34, 0.14, 0.5), '#2a2a2d', 0, 0.38, 0.12],
      [Box(0.38, 0.72, 0.16), c, 0, 0.72, 0.46, 0, -0.3],
      [Box(0.32, 0.22, 0.3), c, 0, 1.05, 0.42],
      [Box(0.7, 0.05, 0.05), '#222', 0, 1.14, 0.38],
      [Box(0.08, 0.7, 0.08), '#999', 0, 0.55, 0.62, 0, -0.3],
      [Box(0.28, 0.06, 0.4), c, 0, 0.66, 0.68],
    ], M.gloss);
    W(0.3, 0.15, 0, 0.72, true);
    W(0.3, 0.17, 0, -0.62);
    add(lamps([[0, 1.05, 0.59, 0.18]], '#fff3c4', 'head'), lamps([[0, 0.7, -0.72, 0.16]], '#ff3b2f', 'tail'));
  } else if (type === 'becak') {
    const c = color || '#2f6b8f';
    body([
      [Box(1.25, 0.12, 0.9), c, 0, 0.55, 0.5],
      [Box(1.25, 0.62, 0.12), c, 0, 0.85, 0.08],
      [Box(0.12, 0.42, 0.85), c, -0.62, 0.78, 0.5],
      [Box(0.12, 0.42, 0.85), c, 0.62, 0.78, 0.5],
      [Box(1.0, 0.12, 0.4), '#8c2f25', 0, 0.68, 0.33],
      [Box(1.3, 0.3, 0.14), '#e0b23c', 0, 0.48, 0.98],
      [Box(1.36, 0.07, 0.95), '#d9a441', 0, 1.9, 0.3, 0, 0.08],
      [Cyl(0.025, 0.025, 1.0), '#555', -0.62, 1.4, 0.06],
      [Cyl(0.025, 0.025, 1.0), '#555', 0.62, 1.4, 0.06],
      [Cyl(0.035, 0.035, 1.35), '#333', 0, 0.62, -0.45, 0, 1.35],
      [Box(0.26, 0.08, 0.32), '#222', 0, 1.05, -0.82],
      [Cyl(0.03, 0.03, 0.55), '#333', 0, 0.8, -0.82],
      [Box(1.1, 0.05, 0.05), '#333', 0, 1.25, -0.25],
      [Cyl(0.025, 0.025, 0.7), '#333', 0, 0.95, -0.2],
    ]);
    W(0.36, 0.08, 1.4, 0.55, true);
    W(0.36, 0.08, 0, -1.02);
  } else if (type === 'andong') {
    const c = color || '#6b2a1e';
    body([
      [Box(1.6, 0.18, 2.0), c, 0, 0.9, -0.7],
      [Box(1.6, 0.55, 0.14), c, 0, 1.25, -1.68],
      [Box(1.6, 0.5, 0.12), c, 0, 1.2, 0.28],
      [Box(1.75, 0.09, 2.15), '#26383b', 0, 2.55, -0.7],
      ...[[-0.76, -1.65], [0.76, -1.65], [-0.76, 0.25], [0.76, 0.25]].map(([x, z]) => [Cyl(0.035, 0.035, 1.6), '#d9a441', x, 1.75, z]),
      [Box(1.4, 0.12, 0.45), '#8c2f25', 0, 1.18, -1.2],
      // kuda
      [Cap(0.33, 0.85), '#5a3a26', 0, 1.15, 1.65, 0, Math.PI / 2],
      [Cap(0.15, 0.5), '#5a3a26', 0, 1.6, 2.3, 0, 0.6],
      [Box(0.24, 0.26, 0.55), '#4c3020', 0, 1.95, 2.55, 0, 0.35],
      [Box(0.08, 0.34, 0.5), '#1c120c', 0, 1.75, 2.15, 0, 0.6],
      [Cone(0.05, 0.16), '#4c3020', -0.08, 2.15, 2.42],
      [Cone(0.05, 0.16), '#4c3020', 0.08, 2.15, 2.42],
      [Cyl(0.06, 0.05, 0.9), '#4c3020', -0.2, 0.45, 2.0],
      [Cyl(0.06, 0.05, 0.9), '#4c3020', 0.2, 0.45, 2.0],
      [Cyl(0.06, 0.05, 0.9), '#4c3020', -0.2, 0.45, 1.3],
      [Cyl(0.06, 0.05, 0.9), '#4c3020', 0.2, 0.45, 1.3],
      [Box(0.04, 0.04, 1.3), '#222', -0.42, 1.0, 1.0],
      [Box(0.04, 0.04, 1.3), '#222', 0.42, 1.0, 1.0],
    ]);
    W(0.55, 0.1, 1.85, -0.9);
    W(0.4, 0.1, 1.7, 0.2, true);
  } else if (type === 'mobil' || type === 'polisi') {
    const police = type === 'polisi';
    const c = police ? '#e8e8ea' : color || '#8a9aa8';
    body([
      [Box(1.85, 0.55, 3.9), c, 0, 0.72, 0],
      [Box(1.7, 0.55, 2.1), c, 0, 1.25, -0.25],
      [Box(1.72, 0.4, 1.7), '#22303a', 0, 1.3, -0.25],
      [Box(1.55, 0.42, 2.14), '#22303a', 0, 1.29, -0.25],
      [Box(1.88, 0.22, 0.25), '#2a2a2d', 0, 0.55, 1.95],
      [Box(1.88, 0.22, 0.25), '#2a2a2d', 0, 0.55, -1.95],
      ...(police ? [[Box(1.88, 0.2, 3.0), '#1d3b6e', 0, 0.75, 0]] : []),
    ], M.gloss);
    W(0.36, 0.26, 1.72, 1.25, true);
    W(0.36, 0.26, 1.72, -1.25);
    add(lamps([[-0.65, 0.78, 1.96, 0.3], [0.65, 0.78, 1.96, 0.3]], '#fff3c4', 'head'));
    add(lamps([[-0.65, 0.8, -1.96, 0.3], [0.65, 0.8, -1.96, 0.3]], '#ff3b2f', 'tail'));
  } else if (type === 'bus') {
    const c = color || '#1f7a5c';
    body([
      [Box(2.6, 2.3, 8.4), c, 0, 1.75, 0],
      [Box(2.64, 0.85, 7.4), '#1f2d36', 0, 2.15, -0.2],
      [Box(2.3, 1.0, 0.1), '#1f2d36', 0, 2.1, 4.21],
      [Box(2.66, 0.25, 8.45), '#f0c23c', 0, 1.35, 0],
      [Box(2.4, 0.18, 7.8), '#f2ead8', 0, 2.98, 0],
      ...[-2.4, -0.8, 0.8, 2.4].map((z) => [Box(2.67, 0.85, 0.12), c, 0, 2.15, z]),
    ], M.gloss);
    W(0.52, 0.35, 2.4, 2.8, true);
    W(0.52, 0.35, 2.4, -2.8);
    add(lamps([[-0.9, 1.0, 4.22, 0.35], [0.9, 1.0, 4.22, 0.35]], '#fff3c4', 'head'));
    add(lamps([[-0.9, 1.0, -4.22, 0.35], [0.9, 1.0, -4.22, 0.35]], '#ff3b2f', 'tail'));
  } else if (type === 'truk') {
    const c = color || '#c9842f';
    body([
      [Box(2.2, 1.7, 1.7), c, 0, 1.6, 1.9],
      [Box(2.22, 0.65, 1.3), '#22303a', 0, 2.0, 2.15],
      [Box(2.3, 0.3, 3.8), '#333', 0, 0.85, -0.8],
      [Box(2.3, 1.55, 3.6), '#4d5a44', 0, 1.8, -0.9],
      [Box(2.34, 0.1, 3.65), '#2f3a2a', 0, 2.6, -0.9],
    ], M.gloss);
    W(0.5, 0.35, 2.1, 1.9, true);
    W(0.5, 0.4, 2.1, -1.8);
    add(lamps([[-0.8, 1.05, 2.77, 0.3], [0.8, 1.05, 2.77, 0.3]], '#fff3c4', 'head'));
    add(lamps([[-0.9, 1.0, -2.72, 0.3], [0.9, 1.0, -2.72, 0.3]], '#ff3b2f', 'tail'));
  } else if (type === 'jeep') {
    const c = color || '#4f6b3a';
    body([
      [Box(1.75, 0.55, 3.3), c, 0, 0.95, 0],
      [Box(1.6, 0.35, 1.1), c, 0, 1.38, 1.0],
      [Box(1.7, 0.6, 0.08), '#22303a', 0, 1.82, 0.42, 0, -0.18],
      [Box(1.75, 0.45, 0.12), c, 0, 1.45, -1.58],
      [Box(0.1, 0.4, 1.5), c, -0.83, 1.43, -0.75],
      [Box(0.1, 0.4, 1.5), c, 0.83, 1.43, -0.75],
      [Cyl(0.05, 0.05, 1.0), '#222', -0.8, 1.75, -0.45],
      [Cyl(0.05, 0.05, 1.0), '#222', 0.8, 1.75, -0.45],
      [Cyl(0.05, 0.05, 1.7), '#222', 0, 2.25, -0.45, 0, 0, Math.PI / 2],
      [Cyl(0.38, 0.38, 0.22, 14), TYRE, 0, 1.2, -1.78, 0, Math.PI / 2],
    ]);
    W(0.46, 0.34, 1.82, 1.12, true);
    W(0.46, 0.34, 1.82, -1.12);
    add(lamps([[-0.55, 1.05, 1.67, 0.24], [0.55, 1.05, 1.67, 0.24]], '#fff3c4', 'head'));
    add(lamps([[-0.7, 1.05, -1.67, 0.2], [0.7, 1.05, -1.67, 0.2]], '#ff3b2f', 'tail'));
  } else if (type === 'atv') {
    const c = color || '#e2792a';
    body([
      [Box(0.7, 0.3, 1.3), c, 0, 0.68, 0],
      [Box(0.35, 0.12, 0.6), '#1b1b1d', 0, 0.88, -0.25],
      [Box(1.25, 0.1, 0.5), c, 0, 0.82, 0.62],
      [Box(1.25, 0.1, 0.5), c, 0, 0.82, -0.62],
      [Box(0.8, 0.05, 0.05), '#222', 0, 1.15, 0.35],
      [Box(0.08, 0.45, 0.08), '#444', 0, 0.95, 0.4, 0, -0.35],
    ], M.gloss);
    W(0.34, 0.3, 1.1, 0.62, true);
    W(0.36, 0.34, 1.1, -0.62);
    add(lamps([[0, 0.85, 0.9, 0.2]], '#fff3c4', 'head'));
  } else if (type === 'gowes') {
    body([
      [Box(1.4, 0.15, 2.4), '#444', 0, 0.5, 0],
      [Box(1.4, 0.4, 0.3), '#7a3b8a', 0, 0.75, 1.1],
      [Box(1.4, 0.08, 1.8), '#2b2b33', 0, 2.1, -0.1],
      ...[[-0.66, -0.95], [0.66, -0.95], [-0.66, 0.75], [0.66, 0.75]].map(([x, z]) => [Cyl(0.03, 0.03, 1.55), '#888', x, 1.33, z]),
      [Box(1.2, 0.15, 0.4), '#1b1b1d', 0, 0.7, -0.35],
    ]);
    W(0.38, 0.14, 1.45, 0.85, true);
    W(0.38, 0.14, 1.45, -0.85);
    const neon = (color, parts) => {
      const m = mat('neon:' + color, () => new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 2.2 }));
      for (const [geo, x, y, z] of parts) {
        const mesh = new THREE.Mesh(geo, m);
        mesh.position.set(x, y, z);
        add(mesh);
      }
    };
    neon('#ff3fa4', [[Box(1.46, 0.05, 0.05), 0, 2.16, 0.8], [Box(1.46, 0.05, 0.05), 0, 2.16, -1.0], [Tor(0.45, 0.035), 0, 2.6, 0.3]]);
    neon('#35e0ff', [[Box(0.05, 0.05, 1.8), -0.72, 2.16, -0.1], [Box(0.05, 0.05, 1.8), 0.72, 2.16, -0.1], [Tor(0.3, 0.03), 0, 2.55, -0.5]]);
  }

  if (type === 'polisi' || type === 'polisiMotor') {
    const y = type === 'polisi' ? 1.62 : 1.3;
    const red = new THREE.Mesh(Box(0.3, 0.14, 0.18), mat('siren:r', () => new THREE.MeshStandardMaterial({ color: '#f33', emissive: '#f22', emissiveIntensity: 3 })));
    const blue = new THREE.Mesh(Box(0.3, 0.14, 0.18), mat('siren:b', () => new THREE.MeshStandardMaterial({ color: '#36f', emissive: '#24f', emissiveIntensity: 3 })));
    const z = type === 'polisi' ? -0.25 : -0.75;
    red.position.set(-0.18, y, z);
    blue.position.set(0.18, y, z);
    add(red, blue);
    g.userData.siren = [red, blue];
  }

  g.userData.roll = (dist, steer = 0) => {
    for (const w of wheels) w.children[0].rotation.x += dist / w.userData.radius;
    for (const w of fronts) w.rotation.y = steer * 0.4;
  };
  g.userData.type = type;
  return g;
}

// ---------------- Vegetasi (instanced) ----------------
// kinds: 'round' (tanjung/asem), 'palm' (kelapa), 'beringin', 'pine' (cemara)
export function treeGeometries(kind) {
  const r = rng(kind.length * 31);
  const trunk = [], crown = [];
  if (kind === 'palm') {
    trunk.push([Cyl(0.13, 0.24, 6.5, 7), '#7a6448', 0, 3.25, 0]);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      crown.push([Box(0.55, 0.05, 2.8), i % 2 ? '#4f7f34' : '#5f9440', Math.sin(a) * 1.25, 6.35, Math.cos(a) * 1.25, a, 0.38]);
    }
    crown.push([Sph(0.3, 8), '#8a6a2c', 0, 6.3, 0]);
  } else if (kind === 'beringin') {
    trunk.push([Cyl(0.9, 1.4, 4, 10), '#6b5744', 0, 2, 0]);
    for (let i = 0; i < 12; i++) {
      const a = r() * 6.28, d = r.range(0.8, 2.2);
      trunk.push([Cyl(0.05, 0.08, 4.2, 5), '#7b6650', Math.sin(a) * d, 2.1, Math.cos(a) * d]);
    }
    crown.push([Sph(3.8, 14), '#2f5a2c', 0, 6.3, 0]);
    for (let i = 0; i < 11; i++) {
      const a = (i / 11) * 6.28;
      crown.push([Sph(r.range(1.6, 2.3), 9), i % 2 ? '#386a30' : '#2d5228', Math.sin(a) * 3.1, r.range(4.9, 6.6), Math.cos(a) * 3.1]);
    }
  } else if (kind === 'pine') {
    trunk.push([Cyl(0.15, 0.25, 2, 6), '#5c4632', 0, 1, 0]);
    for (let i = 0; i < 4; i++) crown.push([Cone(1.9 - i * 0.35, 2.1, 9), i % 2 ? '#2c5a3a' : '#335f3d', 0, 2.3 + i * 1.15, 0]);
  } else {
    trunk.push([Cyl(0.14, 0.24, 3.2, 7), '#6e5640', 0, 1.6, 0]);
    crown.push([Sph(1.55, 10), '#4d7f36', 0, 4.1, 0]);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * 6.28;
      crown.push([Sph(r.range(0.8, 1.15), 8), i % 2 ? '#5b9040' : '#416d2f', Math.sin(a) * 1.25, r.range(3.5, 4.8), Math.cos(a) * 1.25]);
    }
  }
  const t = bundle(trunk).geometry, c = bundle(crown).geometry;
  return [t, c];
}

const leafMat = () => mat('leaf', () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, flatShading: true }));

export function instancedTrees(group, kind, spots, seed = 3) {
  if (!spots.length) return;
  const r = rng(seed);
  const [t, c] = treeGeometries(kind);
  const meshes = [new THREE.InstancedMesh(t, M.flat, spots.length), new THREE.InstancedMesh(c, leafMat(), spots.length)];
  const d = new THREE.Object3D();
  spots.forEach(([x, y, z, s = 1], i) => {
    d.position.set(x, y, z);
    d.rotation.y = r() * 6.28;
    d.scale.setScalar(s * r.range(0.85, 1.15));
    d.updateMatrix();
    for (const m of meshes) m.setMatrixAt(i, d.matrix);
  });
  for (const m of meshes) {
    m.castShadow = m.receiveShadow = true;
    group.add(m);
  }
}

export function instanced(group, geometry, material, transforms, { cast = true } = {}) {
  if (!transforms.length) return null;
  const mesh = new THREE.InstancedMesh(geometry, material, transforms.length);
  const d = new THREE.Object3D();
  transforms.forEach(([x, y, z, ry = 0, s = 1], i) => {
    d.position.set(x, y, z);
    d.rotation.set(0, ry, 0);
    d.scale.setScalar(s);
    d.updateMatrix();
    mesh.setMatrixAt(i, d.matrix);
  });
  mesh.castShadow = cast;
  mesh.receiveShadow = true;
  group.add(mesh);
  return mesh;
}

// ---------------- Benda misi ----------------
export function arcaModel(kind) {
  const c = '#8f8b83', d = '#77736c';
  const parts = [
    [Box(0.7, 0.2, 0.55), d, 0, 0.1, 0],
    [Cap(0.2, 0.28), c, 0, 0.62, 0],
    [Box(0.56, 0.18, 0.34), c, 0, 0.3, 0.03],
    [Sph(0.17, 10), c, 0, 1.08, 0],
    [Box(0.56, 0.62, 0.06), d, 0, 0.85, -0.2],
  ];
  if (kind === 'ganesha') {
    parts.push([Box(0.09, 0.34, 0.1), c, 0, 0.9, 0.17, 0, -0.25], [Sph(0.13, 8), c, -0.21, 1.1, 0], [Sph(0.13, 8), c, 0.21, 1.1, 0]);
  } else if (kind === 'agastya') {
    parts.push([Cone(0.1, 0.26), c, 0, 0.9, 0.14, 0, Math.PI], [Cyl(0.025, 0.025, 0.9), d, 0.3, 0.65, 0.08], [Sph(0.09, 8), c, 0, 1.3, 0]);
  } else {
    parts.push([Cone(0.13, 0.28), c, 0, 1.33, 0]);
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) parts.push([Cyl(0.03, 0.03, 0.4), c, s * 0.3, 0.55 + i * 0.14, 0, 0, 0, s * (0.6 + i * 0.3)]);
  }
  return bundle(parts);
}

export const crate = () => bundle([
  [Box(0.9, 0.7, 0.9), '#9a6b3a', 0, 0.35, 0],
  [Box(0.95, 0.1, 0.95), '#6f4a25', 0, 0.68, 0],
  [Box(0.95, 0.1, 0.95), '#6f4a25', 0, 0.08, 0],
  [Box(0.1, 0.72, 0.96), '#6f4a25', 0, 0.36, 0],
]);
