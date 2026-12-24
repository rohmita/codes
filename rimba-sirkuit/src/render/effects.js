// Dunia yang menanggapi sirkuit: pos jaga, pintu air, alarm, lampu jalan, kolam, pabrik, antena, dan seterusnya.
import * as THREE from 'three';
import { questById, MISSIONS, FLOOR_Y } from '../logic/missions.js';
import { BASIN, riverCenter } from '../logic/worldgen.js';
import { TICKS_PER_CELL, SENSOR_CELL, ARM_CELL, END_CELL } from '../logic/sorter.js';
import { canvas, textSprite } from './textures.js';
import { haloTexture } from './devices.js';

const lambert = (color, extra) => new THREE.MeshLambertMaterial({ color, ...extra });
const box = (w, h, d, mat, x, y, z) => {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z);
  m.castShadow = true;
  return m;
};

function halo(color, size, x, y, z) {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTexture(), color, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  s.scale.setScalar(size);
  s.position.set(x, y, z);
  return s;
}

export class Effects {
  constructor(scene) {
    this.group = new THREE.Group();
    scene.add(this.group);
    this.updaters = [];
    this.wood = lambert(0x8d5f3c);
    this.dark = lambert(0x29423f);
    this.stone = lambert(0x8d9da0);
    this.build();
  }

  add(o) {
    this.group.add(o);
    return o;
  }

  lantern(x, y, z, color, isOn, size = 2.2) {
    const off = lambert(0x9fb7b8);
    const on = new THREE.MeshBasicMaterial({ color });
    const bulb = this.add(new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 10), off));
    bulb.position.set(x, y, z);
    const h = this.add(halo(color, size, x, y, z));
    this.updaters.push((s) => {
      const v = isOn(s);
      bulb.material = v ? on : off;
      h.visible = Boolean(v);
    });
  }

  post(x, z, h, mat = this.wood, baseY = FLOOR_Y + 1) {
    return this.add(box(0.18, h, 0.18, mat, x, baseY + h / 2, z));
  }

  sign(text, x, y, z) {
    const s = this.add(textSprite(text, { bg: '#f2a900', fg: '#0f2e2a', scale: 0.5 }));
    s.position.set(x, y, z);
    s.material.depthTest = true;
    return s;
  }

  build() {
    const Y = FLOOR_Y + 1;
    // m1: pos jaga menyala
    const m1 = (s) => s.value('m1', 'L');
    this.lantern(9.5, Y + 2.4, 43.5, 0xffc94a, m1, 3.2);
    this.lantern(6.7, Y + 2.2, 46.1, 0xffc94a, m1);
    this.lantern(12.3, Y + 2.2, 46.1, 0xffc94a, m1);
    this.sign('Pos jaga', 9.5, Y + 4.7, 45.5);

    // m2: pintu air sungai
    const gz = 49.5;
    const c = riverCenter(49);
    for (const x of [c - 1.3, c + 2.3]) this.add(box(0.6, 3.4, 0.9, this.stone, x, Y + 0.9, gz));
    this.add(box(4.6, 0.4, 0.5, this.wood, c + 0.5, Y + 2.7, gz));
    const gate = this.add(box(3, 1.3, 0.3, lambert(0x2f7a6a), c + 0.5, Y - 0.1, gz));
    let lift = 0;
    this.updaters.push((s, dt) => {
      const t = s.value('m2', 'G') ? 1.6 : 0;
      lift += Math.max(-dt * 1.2, Math.min(dt * 1.2, t - lift));
      gate.position.y = Y - 0.1 + lift;
    });

    // m3: menara alarm kebun
    this.post(43.5, 58.5, 3, this.dark);
    this.lantern(43.5, Y + 3.2, 58.5, 0xff4a3a, (s) => s.value('m3', 'Y') && Math.sin(s.time * 12) > -0.3, 3);

    // m4: lampu jalan
    const m4 = (s) => s.value('m4', 'L');
    for (const [x, z] of [[47.5, 56.5], [51.5, 56.5], [55.5, 56.5], [46.5, 45.5], [46.5, 39.5]]) {
      this.post(x, z, 2.6, this.dark);
      this.lantern(x, Y + 2.8, z, 0xfff0a0, m4);
    }

    // m5: lampu di puncak tangga
    this.post(62.5, 36.5, 2, this.wood, FLOOR_Y + 4);
    this.lantern(62.5, FLOOR_Y + 6.3, 36.5, 0xffc94a, (s) => s.value('m5', 'L'), 3.4);
    this.sign('Menara', 62, FLOOR_Y + 8, 38.5);

    // m6: kolam penampung dan pipa
    const w = BASIN.x1 - BASIN.x0 + 1;
    const d = BASIN.z1 - BASIN.z0 + 1;
    const water = this.add(box(w, 1, d, lambert(0x35a6c4, { transparent: true, opacity: 0.78, depthWrite: false }), BASIN.x0 + w / 2, 3, BASIN.z0 + d / 2));
    water.castShadow = false;
    this.updaters.push((s) => {
      const h = 0.15 + s.water * 1.75;
      water.scale.y = h;
      water.position.y = FLOOR_Y - 1 + h / 2;
    });
    const pipe = lambert(0x9fb4b6);
    this.add(box(1.6, 0.22, 0.22, pipe, 43.4, Y + 0.1, 37.5));
    this.add(box(0.22, 1.2, 0.22, pipe, 44.2, Y - 0.4, 37.5));
    const spray = this.add(halo(0x9fe6ff, 1.4, 41.5, Y + 1.2, 37.5));
    this.updaters.push((s) => { spray.visible = Boolean(s.value('m6', 'P')); spray.scale.setScalar(1 + Math.sin(s.time * 14) * 0.25); });

    this.factory();
    this.display();

    // rumah pohon
    const tree = (s) => s.value('pohon', 'L');
    this.lantern(19.5, FLOOR_Y + 6.4, 39.5, 0xffc94a, tree);
    this.lantern(26.5, FLOOR_Y + 6.4, 43.5, 0xffc94a, tree);

    // jembatan ingatan
    const bz = 7.5;
    const bc = riverCenter(7);
    const planks = [];
    for (let x = bc - 2; x <= bc + 3; x++) planks.push(this.add(box(0.98, 0.16, 1.4, this.wood, x + 0.5, FLOOR_Y + 0.95, bz)));
    for (const x of [bc - 2.2, bc + 4.2]) this.post(x, bz - 0.9, 1.4, this.dark);
    let ext = 0;
    this.updaters.push((s, dt) => {
      const t = s.value('ingatan', 'J') ? 1 : 0;
      ext += Math.max(-dt * 1.4, Math.min(dt * 1.4, t - ext));
      planks.forEach((p, i) => {
        const e = Math.max(0, Math.min(1, ext * planks.length - i));
        p.visible = e > 0.01;
        p.scale.x = e;
      });
      this.bridgeOut = ext > 0.95;
    });
    this.memoryBridge = { x0: bc - 2, x1: bc + 3, z: 7, y: FLOOR_Y + 1 };

    // suar
    this.add(box(0.5, 4.2, 0.5, lambert(0xd9483b), 3.5, FLOOR_Y + 6, 3.5));
    this.lantern(3.5, FLOOR_Y + 8.4, 3.5, 0xff8a3a, (s) => s.value('suar', 'L'), 5);

    // pondok radio dan arsip
    const radio = (s) => s.done.has('radio');
    this.post(35.5, 3.5, 2.5, this.dark, FLOOR_Y + 5);
    this.lantern(35.5, FLOOR_Y + 7.7, 3.5, 0x6ee08a, (s) => radio(s) && Math.sin(s.time * 4) > 0);
    this.lantern(20, Y + 2.4, 2.4, 0xffc94a, (s) => s.value('nand', 'L'), 3);

    // gedung stasiun: menyala sedikit demi sedikit sesuai misi yang selesai
    MISSIONS.forEach((m, i) => {
      const x = 41.2 + i * 1.66;
      this.lantern(x, Y + 3.2, 6.15, 0xffd35a, (s) => s.done.has(m.id), 1.7);
    });
    this.sign('Stasiun riset Rimba', 47, Y + 5.4, 4);
    this.lantern(57.5, 16.3, 3.5, 0xff5a46, (s) => s.done.has('m8') && Math.sin(s.time * 5) > 0, 5);
  }

  factory() {
    const q = questById('m7');
    const Y = FLOOR_Y + 1;
    const lane = q.board.z + q.board.h - 1;
    const x0 = q.board.x;
    this.add(box(END_CELL, 0.2, 0.82, lambert(0x8fa3a8), x0 + END_CELL / 2, Y + 0.12, lane + 0.5)).castShadow = false;
    const slats = this.add(new THREE.InstancedMesh(new THREE.BoxGeometry(0.12, 0.03, 0.8), this.dark, END_CELL * 3));
    slats.frustumCulled = false;
    const slot = new THREE.Matrix4();
    let offset = 0;
    const layBelt = () => {
      for (let i = 0; i < END_CELL * 3; i++) slats.setMatrixAt(i, slot.makeTranslation(x0 + 0.07 + i / 3 + offset, Y + 0.235, lane + 0.5));
      slats.instanceMatrix.needsUpdate = true;
    };
    layBelt();
    const beam = (fromX, color) => {
      const a = new THREE.Vector3(x0 + fromX + 0.5, Y + 0.82, lane - 0.5);
      const b = new THREE.Vector3(x0 + SENSOR_CELL + 0.5, Y + 0.45, lane + 0.5);
      const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints([a, b]), new THREE.LineBasicMaterial({ color, transparent: true, opacity: 0.7 }));
      this.add(line);
    };
    beam(2, 0x9fe6ff);
    beam(4, 0xff6b5e);
    const crate = (x, z, color, text) => {
      this.add(box(0.95, 0.55, 0.95, lambert(color), x, Y + 0.27, z));
      const s = this.add(textSprite(text, { scale: 0.34 }));
      s.position.set(x, Y + 0.95, z);
    };
    crate(x0 + ARM_CELL + 0.5, lane + 1.5, 0xb98a57, 'Peti matang');
    crate(x0 + END_CELL + 0.5, lane + 0.5, 0x6f8083, 'Sisa');

    const geo = {
      fruit: new THREE.SphereGeometry(0.26, 14, 10),
      leaf: new THREE.SphereGeometry(0.34, 10, 6),
      stem: new THREE.CylinderGeometry(0.025, 0.025, 0.16, 5),
    };
    const mats = { ripe: lambert(0xe23b30), green: lambert(0x7ac043), leaf: lambert(0xd9483b), stem: lambert(0x4a6b2a) };
    const make = (type) => {
      const g = new THREE.Group();
      const body = new THREE.Mesh(type === 'leaf' ? geo.leaf : geo.fruit, mats[type]);
      body.castShadow = true;
      if (type === 'leaf') body.scale.set(1, 0.14, 0.6);
      else {
        const stem = new THREE.Mesh(geo.stem, mats.stem);
        stem.position.y = 0.3;
        g.add(stem);
      }
      g.add(body);
      return g;
    };
    const items = new Map();
    const flying = [];
    this.updaters.push((s, dt) => {
      if (s.value('m7', 'B')) {
        offset = (offset + dt * 0.7) % (1 / 3);
        layBelt();
      }
      const live = new Set();
      for (const it of s.belt.items) {
        live.add(it.id);
        let m = items.get(it.id);
        if (!m) {
          m = make(it.type);
          items.set(it.id, m);
          this.add(m);
        }
        m.position.set(x0 + it.p / TICKS_PER_CELL + 0.2, Y + 0.42 + (it.type === 'leaf' ? -0.1 : 0), lane + 0.5);
      }
      for (const [id, m] of items) {
        if (live.has(id)) continue;
        const toBox = s.lastDest.get(id) === 'peti';
        flying.push({ m, t: 0, from: m.position.clone(), to: new THREE.Vector3(x0 + (toBox ? ARM_CELL : END_CELL) + 0.5, Y + 0.6, lane + (toBox ? 1.5 : 0.5)) });
        items.delete(id);
      }
      for (let i = flying.length - 1; i >= 0; i--) {
        const f = flying[i];
        f.t += dt * 2.5;
        f.m.position.lerpVectors(f.from, f.to, Math.min(1, f.t));
        f.m.position.y += Math.sin(Math.min(1, f.t) * Math.PI) * 0.6;
        if (f.t > 1.4) {
          this.group.remove(f.m);
          flying.splice(i, 1);
        }
      }
    });
  }

  // Papan angka raksasa penjumlah biner.
  display() {
    const q = questById('m8');
    const c = canvas(512, 160);
    const g = c.getContext('2d');
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    const plane = new THREE.Mesh(new THREE.PlaneGeometry(9, 2.8), new THREE.MeshBasicMaterial({ map: tex }));
    plane.position.set(q.board.x + q.board.w / 2, FLOOR_Y + 3.4, q.board.z - 1.5);
    this.add(plane);
    for (const dx of [-4.2, 4.2]) this.post(q.board.x + q.board.w / 2 + dx, q.board.z - 1.6, 2.4, this.dark);
    let last = '';
    this.updaters.push((s) => {
      const bit = (p) => (s.value('m8', p) ? 1 : 0);
      const a = bit('A1') * 2 + bit('A0');
      const b = bit('B1') * 2 + bit('B0');
      const out = `${bit('S2')}${bit('S1')}${bit('S0')}`;
      const key = `${a}${b}${out}`;
      if (key === last) return;
      last = key;
      g.fillStyle = '#0f2e2a';
      g.fillRect(0, 0, 512, 160);
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.font = '700 58px "Chakra Petch", monospace';
      g.fillStyle = '#ffd35a';
      g.fillText(`${a.toString(2).padStart(2, '0')} + ${b.toString(2).padStart(2, '0')} = ${out}`, 256, 52);
      const value = parseInt(out, 2);
      g.fillStyle = value === a + b ? '#8ee6a0' : '#ff8a7e';
      g.font = '600 46px "Chakra Petch", sans-serif';
      g.fillText(`${a} + ${b} = ${value}`, 256, 118);
      tex.needsUpdate = true;
    });
  }

  update(state, dt) {
    for (const u of this.updaters) u(state, dt);
  }
}
