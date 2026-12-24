// Dunia 3D: desa di malam hari, karakter, dan gerakan. Semua aset dibuat dari bentuk dasar.
import * as THREE from 'three';

export const SPOTS = {
  start: [0, 8], bram: [2.3, -7.6], ratna: [-7.1, -0.6], tito: [7.4, 2.2], leaf: [-7, 10.3],
  karso: [-11, 9.2], sari: [5.6, -3.6], jaka: [7.2, 8.4],
  cat: [-12, -5], goat: [11.6, -1.6], jejak: [9.6, 3.4], tali: [9.6, 9.4],
};

const mat = (color, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.85, flatShading: true, ...extra });
const M = {
  grass: mat(0x25403a), path: mat(0x6b5a48), stone: mat(0x68707f), stoneDark: mat(0x474e5c),
  wood: mat(0x6e4a32), woodDark: mat(0x4a3022), leaf: mat(0x2f5d45), roof: mat(0x7c3b35),
  cloth: mat(0x8c4a5a), canvas: mat(0xc9b58c), water: mat(0x3b6f8f, { roughness: 0.2 }),
  glow: mat(0xffd98a, { emissive: 0xffb347, emissiveIntensity: 1.6 }),
  herb: mat(0x9dffb0, { emissive: 0x3ddc84, emissiveIntensity: 1.4 }),
};

function mesh(geo, material, parent, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(geo, material);
  m.position.set(x, y, z);
  m.castShadow = true;
  m.receiveShadow = true;
  parent.add(m);
  return m;
}
const box = (w, h, d, material, parent, x, y, z) => mesh(new THREE.BoxGeometry(w, h, d), material, parent, x, y, z);
const cyl = (rt, rb, h, material, parent, x, y, z, n = 10) => mesh(new THREE.CylinderGeometry(rt, rb, h, n), material, parent, x, y, z);
const ball = (r, material, parent, x, y, z) => mesh(new THREE.SphereGeometry(r, 14, 10), material, parent, x, y, z);

export function makeCharacter({ skin = 0xd9a47a, shirt, pants = 0x2b2f3f, hair = 0x1d1714, scale = 1, kind }) {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);
  root.scale.setScalar(scale);
  const sm = mat(skin), sh = mat(shirt), pm = mat(pants), hm = mat(hair);

  const legs = [-0.17, 0.17].map((x) => {
    const pivot = new THREE.Group();
    pivot.position.set(x, 0.72, 0);
    body.add(pivot);
    box(0.22, 0.72, 0.24, pm, pivot, 0, -0.36, 0);
    return pivot;
  });
  const torso = new THREE.Group();
  torso.position.y = 0.72;
  body.add(torso);
  cyl(0.28, 0.34, 0.78, sh, torso, 0, 0.39, 0, 8);
  const arms = [-0.39, 0.39].map((x) => {
    const pivot = new THREE.Group();
    pivot.position.set(x, 0.68, 0);
    torso.add(pivot);
    box(0.16, 0.62, 0.18, sh, pivot, 0, -0.28, 0);
    ball(0.095, sm, pivot, 0, -0.63, 0);
    return pivot;
  });
  const head = new THREE.Group();
  head.position.y = 1.08;
  torso.add(head);
  ball(0.3, sm, head, 0, 0, 0);
  const eye = mat(0x14100e);
  [-0.1, 0.1].forEach((x) => ball(0.038, eye, head, x, 0.04, 0.275));
  const mouth = box(0.12, 0.025, 0.02, eye, head, 0, -0.11, 0.285);
  const brows = [-0.1, 0.1].map((x) => box(0.11, 0.025, 0.02, hm, head, x, 0.13, 0.285));

  if (kind === 'karso') {
    cyl(0.31, 0.33, 0.17, M.woodDark, head, 0, 0.23, 0);
    mesh(new THREE.ConeGeometry(0.2, 0.42, 8), mat(0xe8e4da), head, 0, -0.3, 0.2).rotation.x = Math.PI;
    cyl(0.035, 0.035, 1.3, M.wood, arms[1], 0.06, -0.75, 0.12);
  } else if (kind === 'sari') {
    ball(0.17, hm, head, 0, 0.27, -0.14);
    cyl(0.34, 0.46, 0.55, mat(0x394a7a), torso, 0, -0.1, 0, 10);
    box(0.36, 0.5, 0.04, M.canvas, torso, 0, 0.22, 0.34);
  } else if (kind === 'jaka') {
    mesh(new THREE.SphereGeometry(0.32, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.45), M.roof, head, 0, 0.04, 0);
    const sarong = mesh(new THREE.TorusGeometry(0.33, 0.07, 6, 16), M.canvas, torso, 0, 0.45, 0);
    sarong.rotation.set(Math.PI / 2, 0.5, 0);
  } else if (kind === 'bram') {
    cyl(0.33, 0.33, 0.2, M.stoneDark, head, 0, 0.22, 0);
    cyl(0.03, 0.14, 0.2, M.stone, head, 0, 0.42, 0);
    box(0.22, 0.07, 0.05, hm, head, 0, -0.06, 0.29);
    cyl(0.035, 0.035, 2.2, M.wood, arms[1], 0.06, -0.35, 0.1);
    mesh(new THREE.ConeGeometry(0.09, 0.3, 6), M.stone, arms[1], 0.06, 0.9, 0.1);
  } else if (kind === 'ratna') {
    const scarf = mesh(new THREE.SphereGeometry(0.33, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.55), M.cloth, head, 0, 0.02, -0.03);
    scarf.rotation.x = -0.3;
    ball(0.13, hm, head, 0, 0.02, -0.34);
    cyl(0.34, 0.46, 0.55, M.cloth, torso, 0, -0.1, 0, 10);
  } else {
    mesh(new THREE.SphereGeometry(0.315, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.42), hm, head, 0, 0.03, -0.01);
  }

  return { root, body, torso, head, legs, arms, mouth, brows, gesture: 'idle', gestureT: 0, phase: Math.random() * 6, talking: 0 };
}

export function setGesture(c, name, seconds = 2.2) {
  c.gesture = name;
  c.gestureT = seconds;
}

export function animateCharacter(c, t, dt, moving) {
  const { body, torso, head, legs, arms, mouth, brows } = c;
  const p = t + c.phase;
  body.position.set(0, 0, 0);
  torso.rotation.set(0, 0, 0);
  head.rotation.set(0, Math.sin(p * 0.5) * 0.12, 0);
  torso.position.y = 0.72 + Math.sin(p * 2) * 0.012;
  arms[0].rotation.set(Math.sin(p * 1.6) * 0.04, 0, -0.08);
  arms[1].rotation.set(-Math.sin(p * 1.6) * 0.04, 0, 0.08);
  legs.forEach((l) => l.rotation.set(0, 0, 0));
  brows.forEach((b) => (b.rotation.z = 0));

  if (moving) {
    const s = Math.sin(t * 10);
    legs[0].rotation.x = s * 0.7;
    legs[1].rotation.x = -s * 0.7;
    arms[0].rotation.x = -s * 0.6;
    arms[1].rotation.x = s * 0.6;
    body.position.y = Math.abs(Math.cos(t * 10)) * 0.05;
  }
  c.talking = Math.max(0, c.talking - dt);
  mouth.scale.y = c.talking > 0 ? 1 + Math.abs(Math.sin(t * 16)) * 3 : 1;

  if (c.gestureT <= 0) return;
  c.gestureT -= dt;
  const fast = Math.sin(t * 11);
  switch (c.gesture) {
    case 'nod': head.rotation.x = Math.sin(t * 7) * 0.22; break;
    case 'shake': head.rotation.y = Math.sin(t * 9) * 0.45; break;
    case 'think': arms[1].rotation.set(-2.2, 0, -0.5); head.rotation.z = 0.18; break;
    case 'angry':
      torso.rotation.x = 0.2;
      arms[0].rotation.x = -1.1 + fast * 0.35;
      arms[1].rotation.x = -1.1 - fast * 0.35;
      brows[0].rotation.z = -0.45;
      brows[1].rotation.z = 0.45;
      body.position.x = fast * 0.025;
      break;
    case 'happy':
      body.position.y = Math.abs(Math.sin(t * 7)) * 0.22;
      arms[0].rotation.z = -2.5;
      arms[1].rotation.z = 2.5;
      break;
    case 'scared':
      body.position.set(Math.sin(t * 30) * 0.02, 0, -0.3);
      arms[0].rotation.x = -1.7;
      arms[1].rotation.x = -1.7;
      brows[0].rotation.z = 0.35;
      brows[1].rotation.z = -0.35;
      break;
    case 'wave': arms[1].rotation.z = 2.4 + fast * 0.3; break;
    case 'point': arms[0].rotation.set(-1.5, 0, -0.5); break;
    case 'give': arms[0].rotation.x = -1.3; arms[1].rotation.x = -1.3; break;
  }
}

function tree(scene, x, z, s = 1) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.scale.setScalar(s);
  scene.add(g);
  cyl(0.18, 0.3, 1.6, M.woodDark, g, 0, 0.8, 0, 7);
  [[0, 2.1, 0, 1], [0.6, 1.8, 0.2, 0.65], [-0.55, 1.9, -0.2, 0.7], [0.1, 2.75, 0, 0.6]].forEach(([a, b, c, r]) =>
    mesh(new THREE.IcosahedronGeometry(r, 0), M.leaf, g, a, b, c));
}

function house(scene, x, z, ry) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.rotation.y = ry;
  scene.add(g);
  box(3, 2.2, 2.6, M.canvas, g, 0, 1.1, 0);
  const roof = mesh(new THREE.ConeGeometry(2.4, 1.4, 4), M.roof, g, 0, 2.9, 0);
  roof.rotation.y = Math.PI / 4;
  [-0.8, 0.8].forEach((wx) => box(0.5, 0.55, 0.06, M.glow, g, wx, 1.2, 1.31));
  box(0.6, 1.2, 0.08, M.woodDark, g, 0, 0.6, 1.31);
}

export function buildWorld(scene) {
  scene.background = new THREE.Color(0x0d1530);
  scene.fog = new THREE.Fog(0x0d1530, 24, 55);
  scene.add(new THREE.HemisphereLight(0x8fa6ff, 0x2a2118, 1.15));
  const moonLight = new THREE.DirectionalLight(0xbfd0ff, 1.5);
  moonLight.position.set(-10, 18, 10);
  moonLight.castShadow = true;
  moonLight.shadow.mapSize.set(1024, 1024);
  Object.assign(moonLight.shadow.camera, { left: -18, right: 18, top: 18, bottom: -18 });
  scene.add(moonLight);

  const ground = mesh(new THREE.CircleGeometry(60, 48), M.grass, scene);
  ground.rotation.x = -Math.PI / 2;
  ground.name = 'ground';
  const path = mesh(new THREE.PlaneGeometry(3, 34), M.path, scene, 0, 0.012, -3);
  path.rotation.x = -Math.PI / 2;
  path.name = 'ground';

  const tuft = new THREE.InstancedMesh(new THREE.ConeGeometry(0.08, 0.28, 4), M.leaf, 420);
  const dummy = new THREE.Object3D();
  let seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 420; i++) {
    let x = rnd() * 32 - 16;
    if (Math.abs(x) < 1.9) x += x < 0 ? -2 : 2;
    dummy.position.set(x, 0.12, rnd() * 22 - 8);
    dummy.scale.setScalar(0.6 + rnd());
    dummy.updateMatrix();
    tuft.setMatrixAt(i, dummy.matrix);
  }
  scene.add(tuft);

  // Tembok dan gerbang
  [-1, 1].forEach((side) => {
    box(15, 3.2, 0.9, M.stone, scene, side * 9.6, 1.6, -10);
    for (let i = 0; i < 10; i++) box(0.8, 0.45, 0.95, M.stone, scene, side * (3 + i * 1.5), 3.4, -10);
    cyl(1.05, 1.15, 4.8, M.stoneDark, scene, side * 2.7, 2.4, -10, 10);
    mesh(new THREE.ConeGeometry(1.35, 1.4, 10), M.roof, scene, side * 2.7, 5.5, -10);
  });
  box(3.6, 0.6, 0.9, M.stoneDark, scene, 0, 3.7, -10);
  const doors = [-1, 1].map((side) => {
    const hinge = new THREE.Group();
    hinge.position.set(side * 1.65, 0, -10);
    scene.add(hinge);
    box(1.65, 3.4, 0.22, M.wood, hinge, -side * 0.825, 1.7, 0);
    [0.7, 2.5].forEach((y) => box(1.55, 0.14, 0.27, M.stoneDark, hinge, -side * 0.825, y, 0));
    return { hinge, side };
  });

  house(scene, -5.5, -15, 0.15);
  house(scene, 0.5, -18, 0);
  house(scene, 6, -15, -0.2);

  // Tenda Bu Ratna
  const tent = new THREE.Group();
  tent.position.set(-9.4, 0, -2.4);
  tent.rotation.y = 0.55;
  scene.add(tent);
  [[-1.3, -0.9], [1.3, -0.9], [-1.3, 0.9], [1.3, 0.9]].forEach(([x, z]) => cyl(0.06, 0.06, 2.3, M.wood, tent, x, 1.15, z, 6));
  const canopy = mesh(new THREE.ConeGeometry(2.3, 1, 4), M.cloth, tent, 0, 2.75, 0);
  canopy.rotation.y = Math.PI / 4;
  box(1.8, 0.7, 0.7, M.wood, tent, 0, 0.35, -0.3);
  [-0.5, 0, 0.5].forEach((x, i) => cyl(0.13, 0.16, 0.3, [M.leaf, M.roof, M.water][i], tent, x, 0.85, -0.3, 8));

  // Sumur
  const well = new THREE.Group();
  well.position.set(8.8, 0, 1.2);
  scene.add(well);
  cyl(0.9, 0.95, 0.8, M.stone, well, 0, 0.4, 0, 12);
  cyl(0.7, 0.7, 0.05, M.water, well, 0, 0.81, 0, 12);
  [-0.8, 0.8].forEach((x) => box(0.12, 2, 0.12, M.wood, well, x, 1, 0));
  const wellRoof = mesh(new THREE.ConeGeometry(1.3, 0.6, 4), M.roof, well, 0, 2.3, 0);
  wellRoof.rotation.y = Math.PI / 4;

  // Beringin dan daun sambiloto
  tree(scene, -8.4, 8, 2);
  [[-13, 3], [-12, -6], [12, -5], [13, 6], [13, 2], [-4, 13.8], [3.5, 14], [-14.5, 12.5], [13.5, 12]].forEach(([x, z], i) => tree(scene, x, z, 0.9 + (i % 3) * 0.2));

  const herb = new THREE.Group();
  herb.position.set(SPOTS.leaf[0], 0, SPOTS.leaf[1]);
  scene.add(herb);
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2;
    const l = ball(0.13, M.herb, herb, Math.cos(a) * 0.22, 0.28 + (i % 3) * 0.08, Math.sin(a) * 0.22);
    l.scale.set(1, 0.35, 0.6);
    l.rotation.y = -a;
  }
  const herbLight = new THREE.PointLight(0x55ff99, 5, 4);
  herbLight.position.y = 0.7;
  herb.add(herbLight);
  herb.visible = false;

  // Obor dan lampion
  const flames = [];
  [[-2, -8.6], [2, -8.6], [-6.6, -3.4], [7.2, 3.6]].forEach(([x, z]) => {
    cyl(0.07, 0.09, 1.8, M.woodDark, scene, x, 0.9, z, 6);
    const flame = ball(0.17, M.glow, scene, x, 1.95, z);
    const light = new THREE.PointLight(0xffa64d, 10, 9, 1.6);
    light.position.set(x, 2.1, z);
    scene.add(light);
    flames.push({ flame, light, seed: x * 3 + z });
  });

  const at = (name) => {
    const g = new THREE.Group();
    g.position.set(SPOTS[name][0], 0, SPOTS[name][1]);
    scene.add(g);
    return g;
  };

  // Warung wedang Bu Sari
  const stall = new THREE.Group();
  stall.position.set(5.6, 0, -5);
  scene.add(stall);
  box(2, 0.8, 0.8, M.wood, stall, 0, 0.4, 0);
  [-0.95, 0.95].forEach((x) => cyl(0.05, 0.05, 2.1, M.woodDark, stall, x, 1.05, -0.3, 6));
  box(2.4, 0.12, 1.1, M.roof, stall, 0, 2.15, -0.15);
  cyl(0.2, 0.24, 0.35, M.stoneDark, stall, -0.5, 0.98, 0, 9);
  [0.15, 0.45, 0.75].forEach((x) => cyl(0.08, 0.06, 0.18, M.canvas, stall, x, 0.89, 0.15, 8));
  ball(0.14, M.glow, stall, 0.9, 1.75, 0.2);

  // Pos ronda Jaka
  const post = new THREE.Group();
  post.position.set(8.6, 0, 7.4);
  scene.add(post);
  box(1.8, 0.45, 1.4, M.wood, post, 0, 0.45, 0);
  [[-0.85, -0.65], [0.85, -0.65], [-0.85, 0.65], [0.85, 0.65]].forEach(([x, z]) => cyl(0.07, 0.07, 2.1, M.woodDark, post, x, 1.05, z, 6));
  mesh(new THREE.ConeGeometry(1.6, 0.8, 4), M.leaf, post, 0, 2.5, 0).rotation.y = Math.PI / 4;
  ball(0.14, M.glow, post, -0.85, 1.7, 0.75);

  // Jejak kaki dan tali putus (bukti)
  const jejak = at('jejak');
  const print = mat(0x1a1410);
  for (let i = 0; i < 6; i++) [-0.06, 0.06].forEach((dx) => {
    const hoof = mesh(new THREE.CircleGeometry(0.07, 8), print, jejak, dx + (i % 2) * 0.22 + i * 0.2 - 0.5, 0.03, -i * 0.25 + 0.6);
    hoof.rotation.x = -Math.PI / 2;
    hoof.scale.y = 1.6;
  });
  const tali = at('tali');
  const rope = mat(0xd9b36c, { emissive: 0x6b4a10 });
  mesh(new THREE.TorusGeometry(0.28, 0.045, 6, 18, 4.6), rope, tali, 0, 0.06, 0).rotation.x = -Math.PI / 2;
  cyl(0.045, 0.045, 0.5, rope, tali, 0.45, 0.06, 0.15, 6).rotation.z = Math.PI / 2;

  // Kambing dan kentongan
  const goat = at('goat');
  const fur = mat(0xd8cfc0);
  box(0.9, 0.45, 0.42, fur, goat, 0, 0.62, 0);
  [[-0.3, -0.14], [0.3, -0.14], [-0.3, 0.14], [0.3, 0.14]].forEach(([x, z]) => box(0.11, 0.42, 0.11, fur, goat, x, 0.21, z));
  const goatHead = new THREE.Group();
  goatHead.position.set(-0.55, 0.92, 0);
  goat.add(goatHead);
  box(0.34, 0.3, 0.28, fur, goatHead, 0, 0, 0);
  [-0.09, 0.09].forEach((z) => mesh(new THREE.ConeGeometry(0.05, 0.22, 5), M.woodDark, goatHead, 0.05, 0.24, z));
  [-0.15, 0.15].forEach((z) => ball(0.03, print, goatHead, -0.13, 0.05, z));
  const kentongan = new THREE.Group();
  kentongan.position.set(SPOTS.goat[0] - 0.4, 0, SPOTS.goat[1] + 1.1);
  scene.add(kentongan);
  cyl(0.2, 0.2, 0.9, M.wood, kentongan, 0, 0.22, 0, 10).rotation.z = Math.PI / 2;
  box(0.6, 0.06, 0.1, M.woodDark, kentongan, 0, 0.42, 0);
  kentongan.visible = false;

  // Belang, kucing Bu Sari
  const cat = at('cat');
  const orange = mat(0xd9822b, { emissive: 0x3a1c04 }), stripe = mat(0x6b3a10);
  box(0.46, 0.26, 0.24, orange, cat, 0, 0.26, 0);
  ball(0.16, orange, cat, 0, 0.5, 0.2);
  [-0.09, 0.09].forEach((x) => mesh(new THREE.ConeGeometry(0.05, 0.12, 4), stripe, cat, x, 0.67, 0.2));
  [-0.06, 0.06].forEach((x) => ball(0.025, M.herb, cat, x, 0.53, 0.35));
  [-0.12, 0.05].forEach((z) => box(0.47, 0.27, 0.05, stripe, cat, 0, 0.26, z));
  cyl(0.035, 0.045, 0.45, orange, cat, 0, 0.47, -0.24, 6).rotation.x = -0.6;
  const catLight = new THREE.PointLight(0xffc27a, 3, 3.5);
  catLight.position.set(0, 1, 0.6);
  cat.add(catLight);
  cat.visible = false;

  const points = (count, spread, y0, y1, color, size) => {
    const pos = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) pos.set([(rnd() - 0.5) * spread, y0 + rnd() * (y1 - y0), (rnd() - 0.5) * spread], i * 3);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const p = new THREE.Points(geo, new THREE.PointsMaterial({ color, size, fog: false, transparent: true }));
    scene.add(p);
    return p;
  };
  points(260, 100, 10, 40, 0xdfe6ff, 0.14);
  const fireflies = points(60, 26, 0.4, 2.4, 0xd8ff8a, 0.09);
  const moon = new THREE.Mesh(new THREE.SphereGeometry(1.8, 20, 16), new THREE.MeshBasicMaterial({ color: 0xf4f1dc, fog: false }));
  moon.position.set(-16, 17, -34);
  scene.add(moon);

  const obstacles = [
    [-9.4, -2.4, 1.6], [8.8, 1.2, 1.15], [-8.4, 8, 0.8], [2.7, -10, 1.15], [-2.7, -10, 1.15],
    [-13, 3, 0.5], [-12, -6, 0.5], [12, -5, 0.5], [13, 6, 0.5], [13, 2, 0.5],
    [5.6, -5, 1], [8.6, 7.4, 1], [11.6, -1.6, 0.6],
  ];

  let open = 0;
  return {
    herb, obstacles, cat, jejak, tali, goat, kentongan,
    gate: { opening: false },
    update(t, dt) {
      flames.forEach(({ flame, light, seed: s }) => {
        const f = Math.sin(t * 9 + s) * 0.5 + Math.sin(t * 23 + s) * 0.5;
        light.intensity = 10 + f * 1.8;
        flame.scale.set(1, 1.25 + f * 0.2, 1);
      });
      fireflies.position.set(Math.sin(t * 0.25) * 0.8, Math.sin(t * 0.7) * 0.25, Math.cos(t * 0.2) * 0.8);
      fireflies.material.opacity = 0.65 + Math.sin(t * 3) * 0.3;
      herb.rotation.y = t * 0.5;
      goatHead.rotation.z = Math.sin(t * 2.3) > 0 ? Math.sin(t * 12) * 0.08 : 0.3;
      if (this.gate.opening) open = Math.min(1, open + dt * 0.5);
      else open = 0;
      doors.forEach(({ hinge, side }) => (hinge.rotation.y = side * open * 1.7));
    },
  };
}
