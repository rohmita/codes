import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { N, ROAD, EDGE, RIVER, RIVER_ROW, BRIDGE_COLS, PLACES, roadAt, blockCenter, addCollider } from './layout.js';
import { box, cyl, lambert, glow, canvasTexture, textSprite, makePerson } from './models.js';

const rnd = (() => { let s = 20260101; return () => ((s = (s * 48271) % 2147483647) / 2147483647); })();
const range = (a, b) => a + rnd() * (b - a);

function facade(base, win, lit, gap) {
  const draw = (night) => (g, w, h) => {
    g.fillStyle = night ? '#000' : base;
    g.fillRect(0, 0, w, h);
    const cell = w / 4;
    for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) {
      const on = ((x * 7 + y * 13 + base.charCodeAt(2)) % 5) < 2;
      g.fillStyle = night ? (on ? lit : '#000') : win;
      g.fillRect(x * cell + gap, y * cell + gap * 1.2, cell - gap * 2, cell - gap * 2.2);
      if (!night) { g.fillStyle = 'rgba(255,255,255,.18)'; g.fillRect(x * cell + gap, y * cell + gap * 1.2, cell - gap * 2, 5); }
    }
  };
  const map = canvasTexture(128, 128, draw(false)), emissiveMap = canvasTexture(128, 128, draw(true));
  for (const t of [map, emissiveMap]) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return { map, emissiveMap };
}

/** Sisi gedung dengan UV mengikuti ukuran (1 ubin = 12 m). */
function sides(w, h, d) {
  const faces = [[w, d / 2, 0], [d, w / 2, Math.PI / 2], [w, d / 2, Math.PI], [d, w / 2, -Math.PI / 2]];
  return mergeGeometries(faces.map(([fw, off, rot]) => {
    const p = new THREE.PlaneGeometry(fw, h);
    const uv = p.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * Math.round(fw / 3) / 4, uv.getY(i) * Math.round(h / 3) / 4);
    p.translate(0, h / 2, off).rotateY(rot);
    return p;
  }));
}

export function buildCity(scene) {
  const city = { districtMats: [[], [], [], []], lampMat: null, lights: [], update: null };
  const root = new THREE.Group();
  scene.add(root);

  // ---------- tanah ----------
  const plane = (w, d, color, x, z, y = 0) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), lambert(color));
    m.position.set(x, y, z); m.receiveShadow = true; root.add(m); return m;
  };
  const W = EDGE * 2;
  plane(W, EDGE + RIVER.z0, 0x3a3f55, 0, (-EDGE + RIVER.z0) / 2);
  plane(W, EDGE - RIVER.z1, 0x3a3f55, 0, (RIVER.z1 + EDGE) / 2);
  const OUT = 900;
  plane(OUT, OUT, 0x4f8a5b, 0, -EDGE - OUT / 2, -0.05);
  plane(OUT, OUT, 0x4f8a5b, 0, EDGE + OUT / 2, -0.05);
  for (const s of [-1, 1]) {
    plane(OUT, EDGE + RIVER.z0, 0x4f8a5b, s * (EDGE + OUT / 2), (-EDGE + RIVER.z0) / 2, -0.05);
    plane(OUT, EDGE - RIVER.z1, 0x4f8a5b, s * (EDGE + OUT / 2), (RIVER.z1 + EDGE) / 2, -0.05);
  }

  // ---------- sungai & jembatan ----------
  const waterTex = canvasTexture(128, 128, (g) => {
    g.fillStyle = '#2b83a8'; g.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(190,240,255,${range(0.05, 0.25)})`; g.fillRect(rnd() * 128, rnd() * 128, range(10, 30), 2); }
  });
  waterTex.wrapS = waterTex.wrapT = THREE.RepeatWrapping;
  waterTex.repeat.set(70, 4);
  const water = new THREE.Mesh(new THREE.PlaneGeometry(1900, RIVER.z1 - RIVER.z0).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: waterTex, roughness: 0.25, metalness: 0.2 }));
  water.position.set(0, -2.2, 45);
  root.add(water);
  for (const z of [RIVER.z0, RIVER.z1]) box(1900, 2.4, 0.6, 0x8a8fa8, 0, -1.2, z, root);
  for (const i of BRIDGE_COLS) {
    const x = roadAt(i), len = RIVER.z1 - RIVER.z0;
    box(ROAD, 0.6, len, 0x454a63, x, -0.31, 45, root).receiveShadow = true;
    for (const s of [-1, 1]) {
      box(0.5, 1.1, len, 0xffb547, x + s * 7.8, 0.55, 45, root);
      for (let k = 1; k < 4; k++) box(1.2, 3, 1.2, 0x8a8fa8, x + s * 6, -1.8, RIVER.z0 + (len * k) / 4, root);
    }
  }
  for (let i = 0; i < N; i++) if (!BRIDGE_COLS.includes(i)) {
    for (const z of [RIVER.z0 + 0.5, RIVER.z1 - 0.5]) {
      for (let k = -3; k <= 3; k++) box(1.2, 0.8, 0.5, k % 2 ? 0xff5d73 : 0xffffff, roadAt(i) + k * 2, 0.4, z, root);
    }
  }

  // ---------- marka jalan ----------
  const dashes = [], zebra = [];
  const bridge = (i) => BRIDGE_COLS.includes(i);
  for (let a = 0; a < N; a++) for (let b = 0; b < N - 1; b++) {
    for (let t = 14; t < 77; t += 7) {
      dashes.push([roadAt(b) + t, roadAt(a), Math.PI / 2]);
      if (!(b === RIVER_ROW && !bridge(a))) dashes.push([roadAt(a), roadAt(b) + t, 0]);
    }
  }
  for (let i = 1; i < N - 1; i++) for (let j = 1; j < N - 1; j++) {
    for (let k = -5; k <= 5; k += 2) {
      zebra.push([roadAt(i) + k, roadAt(j) - 10.5, 0], [roadAt(i) - 10.5, roadAt(j) + k, Math.PI / 2]);
    }
  }
  const instanced = (geo, mat, list, place) => {
    const mesh = new THREE.InstancedMesh(geo, mat, list.length);
    const o = new THREE.Object3D();
    list.forEach((item, k) => { o.position.set(0, 0, 0); o.rotation.set(0, 0, 0); o.scale.set(1, 1, 1); place(o, item, k); o.updateMatrix(); mesh.setMatrixAt(k, o.matrix); });
    mesh.computeBoundingSphere();
    root.add(mesh);
    return mesh;
  };
  const flat = (o, [x, z, r]) => { o.position.set(x, 0.02, z); o.rotation.y = r; };
  instanced(new THREE.BoxGeometry(0.25, 0.02, 3), lambert(0xf2d675), dashes, flat);
  instanced(new THREE.BoxGeometry(1, 0.02, 3), lambert(0xd8dcea), zebra, flat);

  // ---------- blok ----------
  const types = [
    facade('#c9b79c', '#3d5478', '#ffd98a', 7),
    facade('#7f8fb8', '#9fd6ee', '#cfefff', 3),
    facade('#c56f5c', '#41405e', '#ffc46b', 8),
    facade('#e9e6da', '#4d7f86', '#fff0b8', 6),
  ];
  const buckets = new Map(), roofs = [], acs = [], lamps = [], trees = [], palms = [];
  const district = (x, z) => (x > 0 ? 1 : 0) + (z > 45 ? 2 : 0);
  function building(x, z, w, h, d, type = Math.floor(rnd() * 4)) {
    const key = `${district(x, z)}:${type}`;
    if (!buckets.has(key)) buckets.set(key, []);
    buckets.get(key).push(sides(w, h, d).translate(x, 0.3, z));
    roofs.push(new THREE.BoxGeometry(w + 0.6, 0.6, d + 0.6).translate(x, h + 0.55, z));
    if (rnd() < 0.7) acs.push([x + range(-w / 4, w / 4), h + 1.4, z + range(-d / 4, d / 4), range(2, 4)]);
    addCollider(x, z, w, d, h);
  }
  const sign = (text, x, y, z, opts) => { const s = textSprite(text, { scale: 1.8, ...opts }); s.position.set(x, y, z); root.add(s); return s; };

  const special = new Map(Object.entries(PLACES).filter(([, p]) => p.block).map(([k, p]) => [p.block.join(), k]));
  for (let i = 0; i < N - 1; i++) for (let j = 0; j < N - 1; j++) {
    if (j === RIVER_ROW) continue;
    const { x, z } = blockCenter(i, j);
    const kind = special.get(`${i},${j}`);
    box(74, 0.6, 74, 0xb9bccb, x, 0, z, root).receiveShadow = true;
    const ground = { park: 0x5da865, power: 0x6c7187, data: 0x2b3160, glitch: 0x2a1f45, rescue: 0xcbb99a }[kind] ?? (kind ? 0xd9d3c4 : 0x8b90a8);
    plane(66, 66, ground, x, z, 0.32);
    for (const t of [-22, 8]) {
      lamps.push([x - 35.5, z + t], [x + 35.5, z - t], [x + t, z - 35.5], [x - t, z + 35.5]);
    }
    if (!kind) {
      if (rnd() < 0.1) {   // taman kecil
        plane(60, 60, 0x66ad6c, x, z, 0.34);
        for (let k = 0; k < 16; k++) trees.push([x + range(-28, 28), z + range(-28, 28), range(0.8, 1.5)]);
        continue;
      }
      const tall = 1 - Math.min(1, Math.hypot(x, z) / 320);
      for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
        const w = range(20, 27), d = range(20, 27);
        building(x + sx * 16.5, z + sz * 16.5, w, Math.round(range(2, 4 + tall * 9)) * 3, d);
      }
      if (rnd() < 0.5) palms.push([x + 1, z + 31, 1], [x - 2, z - 31, 1]);
      continue;
    }
    buildSpecial(kind, x, z);
  }

  function buildSpecial(kind, x, z) {
    const p = PLACES[kind];
    const nameY = { park: 7, rescue: 24, glitch: 62, power: 22, water: 34 }[kind] ?? 17;
    if (kind !== 'park') sign(p.name, x, nameY, z - 8);
    switch (kind) {
      case 'hq': {
        building(x, z - 14, 46, 12, 24, 1);
        const dome = new THREE.Mesh(new THREE.SphereGeometry(9, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), glow(0x35d0ba, 0.55));
        dome.position.set(x, 12.6, z - 14); root.add(dome);
        for (const s of [-18, 18]) palms.push([x + s, z + 6, 1.2], [x + s, z + 24, 1.2]);
        break;
      }
      case 'rs': {
        building(x, z - 12, 50, 15, 28, 3);
        box(7, 2, 0.5, glow(0xff3b4e, 1.2), x, 11, z + 2.4, root);
        box(2, 7, 0.5, glow(0xff3b4e, 1.2), x, 11, z + 2.4, root);
        for (const s of [-1, 1]) palms.push([x + s * 26, z + 20, 1]);
        break;
      }
      case 'market': {
        const colors = [0xff5d73, 0xffb547, 0x35d0ba, 0x7c6cff];
        for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) {
          const sx = x - 20 + a * 20, sz = z - 22 + b * 15;
          box(9, 1.2, 4, 0x9b6a45, sx, 0.9, sz, root);
          box(11, 0.4, 6.5, colors[(a + b) % 4], sx, 4.2, sz, root).rotation.x = 0.14;
          for (const q of [-4.8, 4.8]) box(0.25, 4, 0.25, 0xe8e2d4, sx + q, 2.3, sz + 2, root);
          for (let f = 0; f < 6; f++) box(0.8, 0.7, 0.8, colors[(f + a) % 4], sx - 3 + f * 1.2, 1.85, sz, root);
          addCollider(sx, sz, 9, 4, 4);
        }
        break;
      }
      case 'power': {
        building(x - 12, z - 14, 28, 9, 22, 2);
        for (const s of [8, 22]) {
          cyl(3, 4, 20, 0xd9d9e2, x + s, 10, z - 18, root, 16);
          cyl(3.1, 3.1, 2, 0xff5d73, x + s, 18, z - 18, root, 16);
          addCollider(x + s, z - 18, 8, 8, 20);
        }
        for (let k = 0; k < 4; k++) {
          const tx = x + 2 + k * 8;
          box(5, 4, 5, 0x5b6178, tx, 2.3, z + 2, root);
          for (const q of [-1.4, 1.4]) cyl(0.4, 0.4, 2.2, glow(0xffd23f, 0.7), tx + q, 5.4, z + 2, root, 8);
          addCollider(tx, z + 2, 5, 5, 6);
        }
        break;
      }
      case 'water': {
        for (const [a, b] of [[-6, -6], [6, -6], [-6, 6], [6, 6]]) { box(1.2, 20, 1.2, 0x8a8fa8, x + a, 10, z - 10 + b, root); addCollider(x + a, z - 10 + b, 1.4, 1.4, 20); }
        cyl(11, 9, 11, 0x35d0ba, x, 25, z - 10, root, 24);
        cyl(2, 11.2, 3, 0x2aa894, x, 32, z - 10, root, 24);
        for (const s of [-24, 24]) { cyl(6, 6, 7, 0x6aa8d8, x + s, 3.8, z - 14, root, 24); addCollider(x + s, z - 14, 12, 12, 7); }
        break;
      }
      case 'rescue': {
        // Gedung tinggi di sisi timur; halaman barat untuk tangga (dibuat saat misi).
        for (let k = -1; k <= 1; k += 2) building(x + 26, z + k * 18, 22, 18, 22, 0);
        break;
      }
      case 'data': {
        box(46, 14, 26, 0x171c3f, x, 7.3, z + 8, root);
        for (let k = 0; k < 5; k++) box(46.3, 0.35, 26.3, glow(0x3ec9ff, 1.3), x, 2.5 + k * 2.6, z + 8, root);
        addCollider(x, z + 8, 46, 26, 14);
        break;
      }
      case 'glitch': {
        box(22, 46, 22, 0x1b1230, x, 23.3, z + 10, root);
        for (let k = 0; k < 9; k++) box(22.4, 0.4, 22.4, glow(k % 2 ? 0xb45cff : 0xff4fd8, 1.6), x, 4 + k * 5, z + 10, root);
        cyl(0, 6, 14, glow(0xb45cff, 0.8), x, 53, z + 10, root, 4);
        addCollider(x, z + 10, 22, 22, 46);
        break;
      }
      case 'garage': {
        box(36, 0.8, 22, 0xff8a3d, x, 8, z - 6, root);
        box(36, 8, 1, 0x47506e, x, 4, z - 17, root);
        for (const s of [-17.5, 17.5]) box(1, 8, 22, 0x47506e, x + s, 4, z - 6, root);
        addCollider(x, z - 17, 36, 1, 8); addCollider(x - 17.5, z - 6, 1, 22, 8); addCollider(x + 17.5, z - 6, 1, 22, 8);
        for (let k = 0; k < 3; k++) { box(2.4, 1.6, 1.2, 0xd8434e, x - 10 + k * 10, 1.1, z - 14, root); }
        break;
      }
      case 'school': {
        building(x, z + 2, 54, 9, 18, 0);
        box(0.3, 12, 0.3, 0xdddddd, x - 20, 6, z - 24, root);
        box(4, 1.3, 0.1, 0xd9232e, x - 18, 11.2, z - 24, root);
        box(4, 1.3, 0.1, 0xffffff, x - 18, 9.9, z - 24, root);
        break;
      }
      case 'police': {
        building(x, z + 6, 40, 12, 22, 1);
        box(14, 1.4, 0.4, glow(0x2a6cff, 1.2), x, 10, z - 5.2, root);
        break;
      }
      case 'park': {
        for (let k = 0; k < 46; k++) {
          const a = range(0, Math.PI * 2), tx = x + Math.cos(a) * range(23, 32), tz = z + Math.sin(a) * range(23, 32);
          if ((Math.abs(tx - x) < 8 && tz > z) || Math.hypot(tx - PLACES.hanoi.x, tz - PLACES.hanoi.z) < 7) continue;
          (rnd() < 0.25 ? palms : trees).push([tx, tz, range(0.8, 1.3)]);
        }
        const h = PLACES.hanoi;
        box(9, 0.6, 4, 0x8c6b4f, h.x, 0.6, h.z, root);
        for (let t = 0; t < 3; t++) cyl(0.18, 0.18, 4, 0xe8e2d4, h.x - 3 + t * 3, 2.9, h.z, root, 8);
        [1.35, 1.05, 0.75].forEach((r, k) => cyl(r, r, 0.45, [0xff5d73, 0xffb547, 0x35d0ba][k], h.x - 3, 1.15 + k * 0.48, h.z, root, 20));
        sign('Menara Hanoi', h.x, 6.4, h.z, { scale: 0.9 });
        break;
      }
    }
  }

  // Papan sandi grafiti dan papan batas kecepatan
  city.graffiti = [[-90 - 9.5, -135, Math.PI / 2], [180 + 9.5, 135, -Math.PI / 2], [-135, 180 + 9.5, Math.PI], [135, -180 - 9.5, 0]];
  for (const [x, z, ry] of city.graffiti) {
    const tex = canvasTexture(256, 128, (g) => {
      g.fillStyle = '#221a3d'; g.fillRect(0, 0, 256, 128);
      g.font = '700 46px monospace'; g.textAlign = 'center';
      g.fillStyle = '#ff4fd8'; g.fillText('?QDODU?', 128, 62);
      g.fillStyle = '#35d0ba'; g.font = '700 24px monospace'; g.fillText('SANDI RAHASIA', 128, 104);
    });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(7, 3.5), new THREE.MeshBasicMaterial({ map: tex, side: THREE.DoubleSide }));
    m.position.set(x, 2.6, z); m.rotation.y = ry; root.add(m);
  }

  // NPC pemberi misi
  const npc = (x, z, opts, ry = 0) => { const p = makePerson(opts); p.position.set(x, 0.3, z); p.rotation.y = ry; p.scale.setScalar(1.15); root.add(p); return p; };
  npc(PLACES.hq.x + 4, PLACES.hq.z, { shirt: 0x7c6cff, hair: 0x35d0ba, style: 'hijab' });
  npc(PLACES.rs.x + 4, PLACES.rs.z, { shirt: 0xffffff, hair: 0x241a14, style: 'long' });
  npc(PLACES.rescue.x - 3, PLACES.rescue.z + 8, { shirt: 0xff6a2b, pants: 0x3a2a1a }, -1);
  npc(PLACES.park.x + 4, PLACES.park.z, { shirt: 0x35d0ba });
  npc(PLACES.power.x + 4, PLACES.power.z, { shirt: 0xffd23f });
  npc(PLACES.water.x + 4, PLACES.water.z, { shirt: 0x3d8bff, style: 'hijab', hair: 0x2b3a67 });
  npc(PLACES.data.x + 4, PLACES.data.z, { shirt: 0xff5d73, style: 'long' }, Math.PI);
  npc(PLACES.market.x + 4, PLACES.market.z, { shirt: 0x58b368, style: 'hijab', hair: 0xb8456b });
  npc(PLACES.garage.x + 4, PLACES.garage.z, { shirt: 0x20264a, pants: 0x20264a });

  // ---------- gabungkan gedung ----------
  for (const [key, geos] of buckets) {
    const [d, t] = key.split(':').map(Number);
    const mat = new THREE.MeshLambertMaterial({ map: types[t].map, emissive: 0xffffff, emissiveMap: types[t].emissiveMap, emissiveIntensity: 0 });
    city.districtMats[d].push(mat);
    const mesh = new THREE.Mesh(mergeGeometries(geos), mat);
    mesh.castShadow = mesh.receiveShadow = true;
    root.add(mesh);
  }
  const roofMesh = new THREE.Mesh(mergeGeometries(roofs), lambert(0x51566f));
  roofMesh.castShadow = true;
  root.add(roofMesh);
  instanced(new THREE.BoxGeometry(1, 1, 1), lambert(0x9aa0b8), acs, (o, [x, y, z, s]) => { o.position.set(x, y, z); o.scale.set(s, 1.2, s * 0.8); });

  // ---------- lampu jalan & pohon ----------
  city.lampMat = glow(0xffd9a0, 0.1);
  instanced(new THREE.CylinderGeometry(0.12, 0.18, 6, 6), lambert(0x3c4260), lamps, (o, [x, z]) => o.position.set(x, 3.3, z));
  instanced(new THREE.SphereGeometry(0.45, 8, 6), city.lampMat, lamps, (o, [x, z]) => o.position.set(x, 6.4, z));
  // pepohonan di luar kota
  for (let k = 0; k < 260; k++) {
    const side = k % 4, t = range(-340, 340), off = EDGE + range(10, 70);
    const x = side < 2 ? (side ? off : -off) : t, z = side < 2 ? t : side === 2 ? -off : off;
    if (z > RIVER.z0 - 3 && z < RIVER.z1 + 3) continue;
    trees.push([x, z, range(1.2, 2.6)]);
  }
  instanced(new THREE.CylinderGeometry(0.25, 0.4, 2.4, 6), lambert(0x7a5537), trees, (o, [x, z, s]) => { o.position.set(x, 1.3 * s, z); o.scale.setScalar(s); });
  const leaves = instanced(new THREE.IcosahedronGeometry(2, 0), lambert(0x3f9b62), trees, (o, [x, z, s]) => { o.position.set(x, 3.6 * s, z); o.scale.setScalar(s); o.rotation.y = x; });
  leaves.castShadow = true;
  instanced(new THREE.CylinderGeometry(0.2, 0.32, 7, 6), lambert(0x9c7a52), palms, (o, [x, z, s]) => { o.position.set(x, 3.6 * s, z); o.scale.setScalar(s); });
  const fronds = palms.flatMap(([x, z, s]) => Array.from({ length: 6 }, (_, k) => [x, z, s, (k / 6) * Math.PI * 2]));
  instanced(new THREE.ConeGeometry(0.55, 3.6, 4).rotateX(Math.PI / 2).translate(0, 0, 1.8), lambert(0x2f8f5b), fronds, (o, [x, z, s, a]) => {
    o.position.set(x, 7.1 * s, z); o.rotation.order = 'YXZ'; o.rotation.set(0.42, a, 0); o.scale.set(s, s * 0.25, s);
  });

  // Gunung di kejauhan
  for (let k = 0; k < 26; k++) {
    const a = (k / 26) * Math.PI * 2, r = range(560, 700), h = range(60, 160);
    const m = new THREE.Mesh(new THREE.ConeGeometry(range(90, 170), h, 5), lambert(k % 2 ? 0x4b5f8f : 0x3f5282));
    m.position.set(Math.cos(a) * r, h / 2 - 4, Math.sin(a) * r);
    root.add(m);
  }

  city.setNight = (n, dark) => {
    city.districtMats.forEach((mats, d) => mats.forEach((m) => (m.emissiveIntensity = dark[d] ? 0 : n * 1.15)));
    city.lampMat.emissiveIntensity = dark.some(Boolean) ? 0.1 : 0.1 + n * 2.4;
  };
  city.update = (t) => { waterTex.offset.x = t * 0.004; waterTex.offset.y = Math.sin(t * 0.4) * 0.02; };
  return city;
}
