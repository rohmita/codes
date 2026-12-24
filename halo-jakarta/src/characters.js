// Original procedural people: rigid-skinned, one draw call each, one shared texture atlas.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { canvas, toTexture } from './textures.js';
import { rng, damp } from './util.js';

const R = rng(99);
const CELL = 256;
const CELLS = { white: 0, batikBlue: 1, batikBrown: 2, batikRed: 3, sarong: 4, ojek: 5, lace: 6, batikGreen: 7, faceM: 8, faceF: 9, faceBabe: 10, faceF2: 11, faceM2: 12 };

function paintAtlas() {
  const c = canvas(1024), g = c.getContext('2d');
  const cell = (name, fn) => {
    const i = CELLS[name];
    g.save();
    g.translate((i % 4) * CELL, Math.floor(i / 4) * CELL);
    g.beginPath();
    g.rect(0, 0, CELL, CELL);
    g.clip();
    fn();
    g.restore();
  };
  const fill = (color) => {
    g.fillStyle = color;
    g.fillRect(0, 0, CELL, CELL);
  };
  cell('white', () => fill('#fff'));
  // Kawung: four-petal circles.
  const kawung = (bg, a, b) => {
    fill(bg);
    for (let y = 0; y <= 8; y++) {
      for (let x = 0; x <= 8; x++) {
        for (let k = 0; k < 4; k++) {
          g.save();
          g.translate(x * 32, y * 32);
          g.rotate((k * Math.PI) / 2 + Math.PI / 4);
          g.fillStyle = a;
          g.beginPath();
          g.ellipse(12, 0, 10, 6, 0, 0, 7);
          g.fill();
          g.restore();
        }
        g.fillStyle = b;
        g.fillRect(x * 32 - 2, y * 32 - 2, 4, 4);
      }
    }
  };
  cell('batikBlue', () => kawung('#14284d', '#c9a45c', '#f4e9c8'));
  cell('batikGreen', () => kawung('#0f3d33', '#d9b96a', '#fff3d0'));
  // Diagonal parang-style waves.
  cell('batikBrown', () => {
    fill('#4a2a17');
    g.translate(128, 128);
    g.rotate(-Math.PI / 4);
    for (let y = -200; y < 200; y += 34) {
      g.strokeStyle = '#d9a85f';
      g.lineWidth = 9;
      g.beginPath();
      for (let x = -200; x <= 200; x += 6) g.lineTo(x, y + Math.sin(x * 0.16) * 8);
      g.stroke();
      g.fillStyle = '#f3dfb0';
      for (let x = -200; x < 200; x += 39) {
        g.beginPath();
        g.arc(x, y + 17, 4, 0, 7);
        g.fill();
      }
    }
  });
  // Cloud-shaped motif.
  cell('batikRed', () => {
    fill('#8c1c24');
    for (let y = 0; y < 6; y++) {
      for (let x = 0; x < 5; x++) {
        const px = x * 62 + (y % 2) * 30, py = y * 48 + 10;
        ['#e2b25f', '#f6dfae', '#b8434a'].forEach((col, k) => {
          g.strokeStyle = col;
          g.lineWidth = 4;
          g.beginPath();
          g.arc(px - 12, py + 4, 14 - k * 4, Math.PI * 0.8, Math.PI * 1.9);
          g.arc(px + 4, py - 2, 18 - k * 5, Math.PI, Math.PI * 2);
          g.arc(px + 20, py + 6, 12 - k * 3.5, Math.PI * 1.3, Math.PI * 0.4);
          g.stroke();
        });
      }
    }
  });
  cell('sarong', () => {
    fill('#7a1f2b');
    for (let i = 0; i < 8; i++) {
      g.fillStyle = 'rgba(20,110,90,.6)';
      g.fillRect(i * 32, 0, 12, 256);
      g.fillRect(0, i * 32, 256, 12);
      g.fillStyle = 'rgba(250,230,180,.75)';
      g.fillRect(i * 32 + 20, 0, 3, 256);
      g.fillRect(0, i * 32 + 20, 256, 3);
    }
  });
  cell('ojek', () => {
    fill('#12a150');
    g.fillStyle = '#0b1f17';
    g.fillRect(0, 0, 256, 34);
    g.fillStyle = '#eaffd0';
    g.fillRect(0, 150, 256, 10);
    g.fillStyle = '#ffffff';
    g.font = '800 17px "Plus Jakarta Sans", sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    // Front and back of the torso each show the name.
    for (const x of [0, 128, 256]) g.fillText('OjekKita', x, 100);
  });
  cell('lace', () => {
    fill('#fff');
    g.strokeStyle = 'rgba(0,0,0,.14)';
    g.lineWidth = 2;
    for (let y = 0; y < 9; y++) {
      for (let x = 0; x < 9; x++) {
        g.beginPath();
        g.arc(x * 32 + (y % 2) * 16, y * 32, 8, 0, 7);
        g.stroke();
      }
    }
  });
  const face = (name, { female, mustache, smile = 1 }) =>
    cell(name, () => {
      g.lineCap = 'round';
      for (const x of [86, 170]) {
        g.fillStyle = '#fbf7f2';
        g.beginPath();
        g.ellipse(x, 108, 18, female ? 12 : 10, 0, 0, 7);
        g.fill();
        g.fillStyle = '#2a170d';
        g.beginPath();
        g.arc(x, 109, female ? 10 : 9, 0, 7);
        g.fill();
        g.fillStyle = '#fff';
        g.fillRect(x + 2, 104, 4, 4);
        g.strokeStyle = '#1b100a';
        g.lineWidth = female ? 5 : 8;
        g.beginPath();
        g.moveTo(x - 22, female ? 86 : 87);
        g.quadraticCurveTo(x, female ? 72 : 79, x + 22, female ? 86 : 87);
        g.stroke();
        if (female) {
          g.lineWidth = 4;
          g.beginPath();
          g.moveTo(x - 19, 103);
          g.quadraticCurveTo(x, 93, x + 19, 101);
          g.stroke();
        }
      }
      g.strokeStyle = '#8a5236';
      g.lineWidth = 5;
      g.beginPath();
      g.moveTo(122, 146);
      g.quadraticCurveTo(128, 153, 136, 146);
      g.stroke();
      if (mustache) {
        g.strokeStyle = '#4b4742';
        g.lineWidth = 11;
        g.beginPath();
        g.moveTo(98, 176);
        g.quadraticCurveTo(128, 160, 158, 176);
        g.stroke();
      }
      g.strokeStyle = female ? '#a8323f' : '#7d3b33';
      g.lineWidth = female ? 10 : 7;
      g.beginPath();
      g.moveTo(104, 186);
      g.quadraticCurveTo(128, 186 + 16 * smile, 152, 186);
      g.stroke();
    });
  face('faceM', {});
  face('faceM2', { smile: 0.3 });
  face('faceF', { female: true });
  face('faceF2', { female: true, smile: 0.5 });
  face('faceBabe', { mustache: true });
  return c;
}

let material = null;
export function characterMaterial() {
  if (!material) {
    material = new THREE.MeshStandardMaterial({ map: toTexture(paintAtlas(), { repeat: false }), vertexColors: true, roughness: 0.8, alphaTest: 0.5 });
  }
  return material;
}

const BONES = [
  ['hips', null, 0, 0.93, 0],
  ['spine', 'hips', 0, 1.02, 0],
  ['chest', 'spine', 0, 1.22, 0],
  ['neck', 'chest', 0, 1.46, 0],
  ['head', 'neck', 0, 1.53, 0],
  ['lShoulder', 'chest', 0.21, 1.39, 0],
  ['lElbow', 'lShoulder', 0.235, 1.11, 0],
  ['rShoulder', 'chest', -0.21, 1.39, 0],
  ['rElbow', 'rShoulder', -0.235, 1.11, 0],
  ['lHip', 'hips', 0.1, 0.91, 0],
  ['lKnee', 'lHip', 0.1, 0.49, 0],
  ['rHip', 'hips', -0.1, 0.91, 0],
  ['rKnee', 'rHip', -0.1, 0.49, 0],
];
const BI = Object.fromEntries(BONES.map((b, i) => [b[0], i]));

function buildGeometry(o) {
  const parts = [];
  const color = new THREE.Color();
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
  const add = (g, bone, x, y, z, col, tex = 'white', sx = 1, sy = 1, sz = 1, rx = 0, rz = 0) => {
    m.compose(new THREE.Vector3(x, y, z), q.setFromEuler(e.set(rx, 0, rz)), new THREE.Vector3(sx, sy, sz));
    g.applyMatrix4(m);
    const n = g.attributes.position.count;
    const uv = g.attributes.uv;
    const i = CELLS[tex];
    const u0 = (i % 4) / 4, v0 = 1 - (Math.floor(i / 4) + 1) / 4;
    for (let k = 0; k < n; k++) {
      if (tex === 'white') uv.setXY(k, u0 + 0.125, v0 + 0.125);
      else uv.setXY(k, u0 + 0.002 + uv.getX(k) * 0.246, v0 + 0.002 + uv.getY(k) * 0.246);
    }
    color.set(col);
    const c = new Float32Array(n * 3), si = new Uint16Array(n * 4), sw = new Float32Array(n * 4);
    for (let k = 0; k < n; k++) {
      c.set([color.r, color.g, color.b], k * 3);
      si[k * 4] = BI[bone];
      sw[k * 4] = 1;
    }
    g.setAttribute('color', new THREE.BufferAttribute(c, 3));
    g.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4));
    g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4));
    g.clearGroups();
    parts.push(g);
  };
  const cyl = (rt, rb, h, seg = 10, open = false) => new THREE.CylinderGeometry(rt, rb, h, seg, 1, open);
  const ball = (r, w = 10, h = 8) => new THREE.SphereGeometry(r, w, h);
  const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
  const lathe = (pts, seg = 16) => new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), seg);

  const skin = o.skin, shirt = o.shirt, pants = o.pants;
  const female = !!o.female;
  const sh = female ? 0.92 : 1.04;
  // Torso and pelvis.
  add(lathe([[0.001, 0], [0.155, 0.01], [female ? 0.125 : 0.145, 0.14], [0.175 * sh, 0.3], [0.18 * sh, 0.39], [0.11, 0.46], [0.001, 0.47]]), 'chest', 0, 1.01, 0, shirt[0], shirt[1], 1, 1, 0.68);
  add(lathe([[0.001, 0], [0.12, 0.01], [female ? 0.175 : 0.16, 0.08], [female ? 0.135 : 0.15, 0.18], [0.001, 0.19]]), 'hips', 0, 0.85, 0, o.skirt ? o.skirt[0] : pants[0], o.skirt ? o.skirt[1] : pants[1], 1, 1, 0.72);
  if (o.belt) add(cyl(0.158, 0.158, 0.075, 16, true), 'hips', 0, 1.02, 0, o.belt, 'white', 1, 1, 0.74);
  if (o.tunic) add(cyl(0.165, 0.2, 0.3, 16, true), 'hips', 0, 0.92, 0, shirt[0], shirt[1], 1, 1, 0.74);
  // Arms. Printed shirts keep plain sleeves in the jacket colour.
  const arm = shirt[1] === 'ojek' ? [0x12a150, 'white'] : shirt;
  for (const [s, up, low] of [[1, 'lShoulder', 'lElbow'], [-1, 'rShoulder', 'rElbow']]) {
    add(ball(0.072), up, s * 0.182, 1.385, 0, arm[0], arm[1]);
    add(cyl(0.062, 0.047, 0.29), up, s * 0.206, 1.25, 0, arm[0], arm[1]);
    const sleeve = o.longSleeve ? arm : [skin, 'white'];
    add(ball(0.047), low, s * 0.217, 1.105, 0, sleeve[0], sleeve[1]);
    add(cyl(0.046, 0.032, 0.27), low, s * 0.22, 0.975, 0, sleeve[0], sleeve[1]);
    add(ball(0.043, 8, 6), low, s * 0.222, 0.81, 0.005, skin, 'white', 0.8, 1.25, 0.65);
  }
  // Legs.
  const shorts = !!o.shorts;
  for (const [s, up, low] of [[1, 'lHip', 'lKnee'], [-1, 'rHip', 'rKnee']]) {
    add(cyl(0.088, 0.062, 0.43), up, s * 0.092, 0.7, 0, pants[0], pants[1]);
    const shin = shorts ? [skin, 'white'] : pants;
    add(ball(0.061), low, s * 0.098, 0.49, 0, shin[0], shin[1]);
    add(cyl(0.06, shorts ? 0.038 : 0.052, 0.42), low, s * 0.1, 0.285, 0, shin[0], shin[1]);
    add(box(0.105, 0.075, 0.24), low, s * 0.1, 0.038, 0.045, o.shoes ?? 0x23201d);
  }
  if (o.skirt) add(cyl(0.162, 0.19, 0.72, 18, true), 'hips', 0, 0.55, 0, o.skirt[0], o.skirt[1], 1, 1, 0.76);
  // Head.
  add(cyl(0.048, 0.055, 0.11), 'neck', 0, 1.49, 0, skin);
  add(ball(0.118, 18, 14), 'head', 0, 1.64, 0, skin, 'white', 0.94, 1.1, 0.98);
  add(new THREE.SphereGeometry(0.1195, 14, 12, Math.PI / 2 - 0.85, 1.7, 0.75, 1.55), 'head', 0, 1.64, 0.001, 0xffffff, o.face, 0.945, 1.1, 0.985);
  add(ball(0.019, 6, 5), 'head', 0, 1.625, 0.117, skin, 'white', 0.9, 1.2, 1);
  for (const s of [-1, 1]) add(ball(0.025, 6, 5), 'head', s * 0.112, 1.63, 0, skin, 'white', 0.5, 1, 0.8);
  const hairCap = (col, r = 0.124, theta = 1.45, tilt = -0.42) => add(new THREE.SphereGeometry(r, 18, 10, 0, Math.PI * 2, 0, theta), 'head', 0, 1.65, -0.006, col, 'white', 0.97, 1.08, 1.02, tilt);
  if (o.hat === 'hijab') {
    add(new THREE.SphereGeometry(0.137, 20, 14, Math.PI / 2 + 0.95, Math.PI * 2 - 1.9, 0, 2.5), 'head', 0, 1.64, -0.004, o.hatColor);
    add(new THREE.SphereGeometry(0.137, 20, 6, 0, Math.PI * 2, 0, 0.78), 'head', 0, 1.645, -0.004, o.hatColor, 'white', 1, 1.04, 1.02);
    add(lathe([[0.2, 0], [0.165, 0.1], [0.1, 0.17], [0.07, 0.2]], 18), 'chest', 0, 1.33, 0, o.hatColor, 'white', 1, 1, 0.8);
  } else {
    if (o.hair !== null) {
      hairCap(o.hair ?? 0x17100c);
      if (female) add(ball(0.11, 14, 10), 'head', 0, 1.585, -0.05, o.hair ?? 0x17100c, 'white', 1.05, 1.35, 0.75);
    }
    if (o.hat === 'peci') add(cyl(0.098, 0.116, 0.092, 18), 'head', 0, 1.752, -0.012, o.hatColor ?? 0x0c0c10, 'white', 0.9, 1, 1.12, -0.1);
    if (o.hat === 'helmet') {
      add(new THREE.SphereGeometry(0.152, 18, 12, 0, Math.PI * 2, 0, 1.75), 'head', 0, 1.66, -0.012, o.hatColor, 'white', 1, 1, 1.08, -0.3);
      add(cyl(0.158, 0.158, 0.035, 20, true), 'head', 0, 1.69, -0.012, 0x111111, 'white', 0.99, 1, 1.07, -0.18);
      add(new THREE.SphereGeometry(0.155, 14, 3, Math.PI / 2 - 0.85, 1.7, 1.12, 0.22), 'head', 0, 1.665, 0.012, 0x1d2a36, 'white', 1, 1, 1.07, -0.34);
    }
    if (o.hat === 'cap') {
      add(new THREE.SphereGeometry(0.128, 16, 8, 0, Math.PI * 2, 0, 1.35), 'head', 0, 1.67, -0.008, o.hatColor, 'white', 1, 1, 1.05, -0.18);
      add(box(0.15, 0.016, 0.11), 'head', 0, 1.722, 0.14, o.hatColor, 'white', 1, 1, 1, 0.12);
    }
    if (o.hat === 'caping') add(new THREE.ConeGeometry(0.33, 0.17, 22, 1, true), 'head', 0, 1.8, -0.01, 0xd9b56a), add(new THREE.ConeGeometry(0.328, 0.168, 22), 'head', 0, 1.797, -0.01, 0xc49c52);
  }
  if (o.sarong) {
    // Folded cloth over the shoulder.
    add(box(0.12, 0.47, 0.022), 'chest', 0.09, 1.2, 0.132, 0xffffff, 'sarong', 1, 1, 1, -0.04, 0.1);
    add(box(0.12, 0.43, 0.022), 'chest', 0.09, 1.22, -0.128, 0xffffff, 'sarong', 1, 1, 1, 0.04, 0.1);
    add(box(0.125, 0.035, 0.27), 'chest', 0.115, 1.435, 0, 0xffffff, 'sarong');
  }
  if (o.selendang) {
    // A thin sash from one shoulder across to the hip.
    add(box(0.048, 0.5, 0.012), 'chest', 0.004, 1.22, 0.125, o.selendang, 'lace', 1, 1, 1, -0.03, -0.5);
    add(box(0.048, 0.22, 0.012), 'hips', -0.13, 0.91, 0.12, o.selendang, 'lace', 1, 1, 1, 0, -0.08);
  }
  if (o.collar) add(cyl(0.062, 0.072, 0.045, 14, true), 'chest', 0, 1.465, 0, o.collar);
  if (o.buttons) for (let k = 0; k < 4; k++) add(ball(0.009, 6, 4), 'chest', 0, 1.39 - k * 0.075, 0.124 - k * 0.002, o.buttons);
  if (o.tie) add(box(0.045, 0.27, 0.014), 'chest', 0, 1.27, 0.132, o.tie);
  if (o.backpack) add(box(0.24, 0.3, 0.13), 'chest', 0, 1.24, -0.18, o.backpack);

  const merged = mergeGeometries(parts.map((g) => (g.index ? g : (g.setIndex([...Array(g.attributes.position.count).keys()]), g))), false);
  parts.forEach((g) => g.dispose());
  merged.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.9, 0), 1.4);
  return merged;
}

const geoCache = new Map();

export function createCharacter(outfit) {
  const key = JSON.stringify(outfit);
  let geo = geoCache.get(key);
  if (!geo) geoCache.set(key, (geo = buildGeometry(outfit)));
  const bones = [], map = {};
  for (const [name, parent, x, y, z] of BONES) {
    const b = new THREE.Bone();
    const p = parent && BONES[BI[parent]];
    b.position.set(x - (p ? p[2] : 0), y - (p ? p[3] : 0), z - (p ? p[4] : 0));
    if (parent) map[parent].add(b);
    map[name] = b;
    bones.push(b);
  }
  const mesh = new THREE.SkinnedMesh(geo, characterMaterial());
  mesh.add(map.hips);
  mesh.updateMatrixWorld(true);
  mesh.bind(new THREE.Skeleton(bones));
  mesh.castShadow = true;
  mesh.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.9, 0), 1.6);
  const root = new THREE.Group();
  root.add(mesh);
  if (outfit.scale) root.scale.setScalar(outfit.scale);
  return { root, mesh, bones: map, phase: R() * 6, outfit };
}

const BASE_HIPS = 0.93;

// pose: idle | walk | run | ride | drive | wave | sit | jump | down | swim | cheer
export function animate(ch, pose, dt, speed = 0, t = 0) {
  const b = ch.bones;
  const k = 14;
  const set = (bone, x, y = 0, z = 0) => {
    bone.rotation.x = damp(bone.rotation.x, x, k, dt);
    bone.rotation.y = damp(bone.rotation.y, y, k, dt);
    bone.rotation.z = damp(bone.rotation.z, z, k, dt);
  };
  let hipY = BASE_HIPS;
  if (pose === 'walk' || pose === 'run') {
    const run = pose === 'run';
    ch.phase += dt * (run ? 2.3 + speed * 1.15 : 1.5 + speed * 3.1);
    const s = Math.sin(ch.phase), c = Math.cos(ch.phase);
    const amp = run ? 0.95 : 0.52;
    set(b.lHip, -s * amp - (run ? 0.15 : 0));
    set(b.rHip, s * amp - (run ? 0.15 : 0));
    set(b.lKnee, Math.max(0, c) * (run ? 1.7 : 0.9) + 0.08);
    set(b.rKnee, Math.max(0, -c) * (run ? 1.7 : 0.9) + 0.08);
    set(b.lShoulder, s * amp * (run ? 0.9 : 0.7), 0, 0.08);
    set(b.rShoulder, -s * amp * (run ? 0.9 : 0.7), 0, -0.08);
    set(b.lElbow, run ? -1.5 : -0.3 - Math.max(0, -s) * 0.35);
    set(b.rElbow, run ? -1.5 : -0.3 - Math.max(0, s) * 0.35);
    set(b.spine, run ? 0.22 : 0.04, s * 0.08);
    set(b.chest, 0, -s * 0.16);
    set(b.head, run ? -0.12 : 0, s * 0.05);
    hipY += Math.abs(c) * (run ? 0.075 : 0.035) - 0.03;
  } else if (pose === 'ride' || pose === 'drive' || pose === 'sit') {
    const ride = pose === 'ride';
    set(b.lHip, -1.45, 0, ride ? 0.14 : 0.06);
    set(b.rHip, -1.45, 0, ride ? -0.14 : -0.06);
    set(b.lKnee, ride ? 1.38 : 1.5);
    set(b.rKnee, ride ? 1.38 : 1.5);
    set(b.lShoulder, pose === 'sit' ? -0.2 : ride ? -0.95 : -1.0, 0, 0.1);
    set(b.rShoulder, pose === 'sit' ? -0.2 : ride ? -0.95 : -1.0, 0, -0.1);
    set(b.lElbow, pose === 'sit' ? -1.1 : -0.4);
    set(b.rElbow, pose === 'sit' ? -1.1 : -0.4);
    set(b.spine, ride ? 0.18 : -0.05);
    set(b.chest, ride ? 0.08 : 0);
    set(b.head, ride ? -0.2 : 0);
  } else if (pose === 'jump') {
    set(b.lHip, -0.9);
    set(b.rHip, -0.3);
    set(b.lKnee, 1.4);
    set(b.rKnee, 0.9);
    set(b.lShoulder, -0.9, 0, 0.5);
    set(b.rShoulder, -0.9, 0, -0.5);
    set(b.lElbow, -0.6);
    set(b.rElbow, -0.6);
    set(b.spine, 0.1);
  } else {
    // Standing poses.
    const breathe = Math.sin(t * 1.8 + ch.phase) * 0.02;
    set(b.lHip, 0, 0, 0.03);
    set(b.rHip, 0, 0, -0.03);
    set(b.lKnee, 0.02);
    set(b.rKnee, 0.02);
    set(b.spine, breathe);
    set(b.chest, 0);
    set(b.head, breathe, Math.sin(t * 0.5 + ch.phase * 3) * 0.25);
    if (pose === 'wave') {
      set(b.lShoulder, 0, 0, 0.1);
      set(b.rShoulder, -0.2, 0, -2.5);
      set(b.lElbow, -0.15);
      set(b.rElbow, 0, 0, -0.5 + Math.sin(t * 9) * 0.45);
    } else if (pose === 'cheer') {
      set(b.lShoulder, -0.2, 0, 2.6 + Math.sin(t * 8) * 0.2);
      set(b.rShoulder, -0.2, 0, -2.6 - Math.sin(t * 8) * 0.2);
      set(b.lElbow, 0, 0, 0.3);
      set(b.rElbow, 0, 0, -0.3);
    } else {
      set(b.lShoulder, breathe, 0, 0.075);
      set(b.rShoulder, breathe, 0, -0.075);
      set(b.lElbow, -0.18);
      set(b.rElbow, -0.18);
    }
  }
  b.hips.position.y = damp(b.hips.position.y, hipY, 20, dt);
}

const SKINS = [0xb9825a, 0xa87048, 0xc99470, 0x956039, 0xd3a47e];
const C = (color, tex = 'white') => [color, tex];

export const OUTFITS = {
  raka: { skin: 0xb57b52, shirt: C(0xffffff, 'ojek'), pants: C(0x2b3648), longSleeve: true, face: 'faceM', collar: 0x0b1f17, shoes: 0xd9d9d9 },
  sari: { skin: 0xc08a62, female: true, shirt: C(0xe4572e, 'lace'), pants: C(0x27374d), longSleeve: true, face: 'faceF', selendang: 0xf2c14e, belt: 0x5b2a17, hair: 0x1b100c, shoes: 0xf1ece2 },
  babe: { skin: 0xa4704a, shirt: C(0xf6f4ec), pants: C(0xffffff, 'batikBrown'), longSleeve: true, face: 'faceBabe', hat: 'peci', sarong: true, buttons: 0x999999, collar: 0xf6f4ec, hair: 0x55504a, shoes: 0x4a2f1f },
  nyai: { skin: 0xb9825a, female: true, shirt: C(0x2fa58b, 'lace'), pants: C(0x333333), skirt: C(0xffffff, 'batikRed'), longSleeve: true, face: 'faceF2', hat: 'hijab', hatColor: 0xf3e0c0, selendang: 0xf3e0c0 },
  jawara: { skin: 0x956039, shirt: C(0x141418), pants: C(0x141418), longSleeve: true, face: 'faceBabe', hat: 'peci', sarong: true, belt: 0x1f8a4c },
  copet: { skin: 0xa87048, shirt: C(0x4b5563), pants: C(0x1f2937), face: 'faceM2', hat: 'cap', hatColor: 0x111111, backpack: 0x7c2d12 },
  bos: { skin: 0xd3a47e, shirt: C(0x2d3142), pants: C(0x2d3142), longSleeve: true, face: 'faceM2', tie: 0x9d0208, shoes: 0x0b0b0b, hair: 0x2a2522 },
  petugas: { skin: 0xa87048, shirt: C(0x8a7a55), pants: C(0x5a4a32), face: 'faceM2', hat: 'cap', hatColor: 0x3f3a28, belt: 0x1b1b1b, buttons: 0xd4af37, collar: 0x8a7a55 },
  petugasMotor: { skin: 0xa87048, shirt: C(0xc6f135), pants: C(0x3f3a28), longSleeve: true, face: 'faceM2', hat: 'helmet', hatColor: 0xf1f5f9, belt: 0x1b1b1b },
};

export function randomOutfit(r = R) {
  const skin = r.pick(SKINS);
  const female = r() < 0.45;
  const batik = () => r.pick(['batikBlue', 'batikBrown', 'batikRed', 'batikGreen']);
  const roll = r();
  if (female) {
    const color = r.pick([0xf28482, 0x84a59d, 0xf6bd60, 0x5e60ce, 0xffffff, 0x2a9d8f, 0xc9184a]);
    const base = { skin, female: true, face: r.pick(['faceF', 'faceF2']), longSleeve: true };
    if (roll < 0.42) return { ...base, shirt: C(color), pants: C(r.pick([0x22223b, 0x3a5a78])), hat: 'hijab', hatColor: r.pick([0xf4f1de, 0x6d597a, 0x264653, 0xb56576, 0x111827]), tunic: true };
    if (roll < 0.58) return { ...base, shirt: C(color, 'lace'), pants: C(0x333333), skirt: C(0xffffff, batik()), selendang: color };
    if (roll < 0.75) return { ...base, shirt: C(0xffffff, batik()), pants: C(0x222222), hair: 0x140d0a };
    if (roll < 0.86) return { ...base, shirt: C(0xffffff), pants: C(0x6b7280), skirt: C(0x8b95a5), hat: r() < 0.5 ? 'hijab' : undefined, hatColor: 0xf8fafc, backpack: 0xbe123c };
    return { ...base, longSleeve: false, shirt: C(color), pants: C(0x3b4a6b), hair: 0x2b1810 };
  }
  const base = { skin, face: r.pick(['faceM', 'faceM2', 'faceM', 'faceBabe']) };
  if (roll < 0.2) return { ...base, shirt: C(0xffffff, batik()), pants: C(0x23252b), collar: 0x222222, buttons: 0xdddddd };
  if (roll < 0.34) return { ...base, shirt: C(r.pick([0xf8f6ef, 0xd8e2dc, 0xbde0fe])), pants: C(0x2f2f35), longSleeve: true, hat: 'peci', sarong: r() < 0.6, buttons: 0x999999 };
  if (roll < 0.46) return { ...base, shirt: C(0xffffff, 'ojek'), pants: C(0x23252b), longSleeve: true, hat: 'helmet', hatColor: 0x12a150 };
  if (roll < 0.56) return { ...base, shirt: C(0xffffff), pants: C(r() < 0.5 ? 0x7d8697 : 0x1e3a8a), buttons: 0x777777, backpack: 0x111827 };
  if (roll < 0.66) return { ...base, shirt: C(0xe5e7eb), pants: C(0x4b5563), shorts: true, hat: 'caping', shoes: 0x7a5a3a };
  if (roll < 0.72) return { ...base, shirt: C(0xffffff), pants: C(0xc1121f), shorts: true, scale: 0.72, hat: 'cap', hatColor: 0xc1121f, backpack: 0x1d4ed8 };
  return { ...base, shirt: C(r.pick([0xe63946, 0x457b9d, 0xf4a261, 0x2b2d42, 0x52b788, 0xffffff])), pants: C(r.pick([0x1f2937, 0x374f6b, 0x7f6a55])), shorts: r() < 0.25, hat: r() < 0.3 ? 'cap' : undefined, hatColor: r.pick([0x111111, 0xb91c1c, 0x1d4ed8]) };
}
