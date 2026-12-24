// Model 3D komponen sirkuit. Semua dibuat dari bentuk dasar dan tekstur lukisan.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { DX, DZ, COMPONENTS, inputSides } from '../logic/components.js';
import { canvas, textSprite } from './textures.js';

const lambert = (color, extra = {}) => new THREE.MeshLambertMaterial({ color, ...extra });
const glow = (color, intensity = 1) => new THREE.MeshLambertMaterial({ color, emissive: color, emissiveIntensity: intensity });

function flowTexture() {
  const c = canvas(32);
  const g = c.getContext('2d');
  g.fillStyle = '#ffb514';
  g.fillRect(0, 0, 32, 32);
  g.fillStyle = '#fff6c9';
  g.beginPath();
  g.arc(16, 16, 9, 0, 6.29);
  g.fill();
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

let M;
let G;
function init() {
  if (M) return;
  const flow = flowTexture();
  M = {
    off: lambert(0x9a6a4d),
    on: new THREE.MeshBasicMaterial({ map: flow }),
    conflict: glow(0xe8453a),
    base: lambert(0xd9ded0),
    dark: lambert(0x29423f),
    wood: lambert(0x9c6b43),
    metal: lambert(0x9fb4b6),
    red: lambert(0xd9483b),
    green: lambert(0x4caf6a),
    yellowOn: glow(0xffc94a, 1),
    redOn: glow(0xff5a46, 1),
    greenOn: glow(0x6ee08a, 0.9),
    bulbOff: lambert(0xb8cfd0, { transparent: true, opacity: 0.85 }),
    water: lambert(0x35a6c4),
    hat: lambert(0xd9b46a),
  };
  M.flow = flow;
  const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
  const cyl = (a, b, h, n = 12) => new THREE.CylinderGeometry(a, b, h, n);
  G = {
    hub: box(0.3, 0.1, 0.3),
    arm: box(0.22, 0.09, 0.36),
    armHigh: box(0.22, 0.09, 1),
    slab: box(0.9, 0.2, 0.9),
    face: new THREE.PlaneGeometry(0.86, 0.86),
    led: cyl(0.07, 0.07, 0.08, 10),
    post: cyl(0.06, 0.08, 0.6, 8),
    foot: cyl(0.28, 0.32, 0.12, 14),
    bulb: new THREE.SphereGeometry(0.24, 16, 12),
    cap: cyl(0.1, 0.16, 0.12, 10),
    knob: new THREE.SphereGeometry(0.1, 10, 8),
    stick: cyl(0.045, 0.045, 0.5, 8),
    plate: cyl(0.4, 0.42, 0.1, 20),
    plateRim: new THREE.TorusGeometry(0.42, 0.04, 6, 24),
    battery: cyl(0.26, 0.26, 0.5, 14),
    dome: new THREE.SphereGeometry(0.22, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2),
    ring: new THREE.TorusGeometry(0.17, 0.05, 8, 18),
    pillar: box(0.14, 1.9, 0.3),
    panel: box(0.72, 1.7, 0.16),
    lintel: box(1, 0.16, 0.34),
    tank: cyl(0.3, 0.34, 0.5, 14),
    blade: box(0.55, 0.05, 0.12),
    pipe: cyl(0.09, 0.09, 0.5, 8),
    piston: box(0.5, 0.3, 0.16),
    rod: box(0.12, 0.12, 0.6),
    plank: box(0.3, 0.1, 0.96),
    belt: box(1, 0.14, 0.82),
    slat: box(0.12, 0.03, 0.8),
  };
}

// Gambar sisi atas gerbang: simbol standar ANSI, nama, dan panah keluaran (menghadap timur).
const faceCache = new Map();
function gateFace(t, label) {
  const key = `${t}|${label}`;
  if (faceCache.has(key)) return faceCache.get(key);
  const c = canvas(128);
  const g = c.getContext('2d');
  const colors = { and: '#2f7a6a', or: '#2d6e9e', not: '#a4503f', xor: '#6b5196', nand: '#1f5c50', nor: '#1f5378', delay: '#8a6a1e', clock: '#7d4a78', memory: '#3f5560' };
  g.fillStyle = colors[t];
  g.fillRect(0, 0, 128, 128);
  g.strokeStyle = 'rgba(255,255,255,.5)';
  g.lineWidth = 4;
  g.strokeRect(4, 4, 120, 120);
  g.strokeStyle = '#fff';
  g.fillStyle = 'rgba(255,255,255,.14)';
  g.lineWidth = 7;
  g.lineJoin = 'round';
  g.beginPath();
  const bubble = () => { g.moveTo(104, 50); g.arc(97, 50, 7, 0, 6.29); };
  if (t === 'and' || t === 'nand') {
    g.moveTo(34, 20); g.lineTo(60, 20); g.arc(60, 50, 30, -Math.PI / 2, Math.PI / 2); g.lineTo(34, 80); g.closePath();
    if (t === 'nand') bubble();
  } else if (t === 'or' || t === 'nor' || t === 'xor') {
    g.moveTo(34, 20); g.quadraticCurveTo(74, 20, 92, 50); g.quadraticCurveTo(74, 80, 34, 80); g.quadraticCurveTo(52, 50, 34, 20); g.closePath();
    if (t === 'xor') { g.moveTo(22, 20); g.quadraticCurveTo(40, 50, 22, 80); }
    if (t === 'nor') bubble();
  } else if (t === 'not') {
    g.moveTo(36, 20); g.lineTo(88, 50); g.lineTo(36, 80); g.closePath(); bubble();
  } else if (t === 'delay') {
    g.moveTo(94, 50); g.arc(64, 50, 30, 0, 6.29); g.moveTo(64, 32); g.lineTo(64, 50); g.lineTo(78, 58);
  } else if (t === 'clock') {
    g.moveTo(24, 70); g.lineTo(42, 70); g.lineTo(42, 30); g.lineTo(64, 30); g.lineTo(64, 70); g.lineTo(86, 70); g.lineTo(86, 30); g.lineTo(104, 30);
  } else {
    g.rect(34, 18, 60, 64);
  }
  g.fill();
  g.stroke();
  // panah keluaran
  g.fillStyle = '#ffd35a';
  g.beginPath();
  g.moveTo(124, 50); g.lineTo(104, 32); g.lineTo(104, 68); g.fill();
  g.fillStyle = '#fff';
  g.font = '700 26px "Chakra Petch", sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(label, 64, 106);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  const mat = new THREE.MeshLambertMaterial({ map: tex });
  faceCache.set(key, mat);
  return mat;
}

export const gateLabel = (comp) => {
  if (comp.t === 'delay') return `TUNDA ${comp.k || 2}`;
  if (comp.t === 'clock') return `CLOCK ${comp.k || 4}`;
  if (comp.t === 'memory') return comp.m === 'd' ? 'MEMORI D' : 'MEMORI SR';
  return COMPONENTS[comp.t].name;
};

// Satu geometri per bentuk sambungan supaya tiap petak kabel cukup satu kali gambar.
const wireCache = new Map();
function wireGeometry(arms) {
  const key = arms.join('');
  if (!wireCache.has(key)) {
    const parts = [G.hub.clone().translate(0, 0.05, 0)];
    for (const d of arms) {
      const a = G.arm.clone();
      if (d % 2) a.rotateY(Math.PI / 2);
      parts.push(a.translate(DX[d] * 0.33, 0.045, DZ[d] * 0.33));
    }
    wireCache.set(key, mergeGeometries(parts));
  }
  return wireCache.get(key);
}

const yawFor = (d) => [Math.PI / 2, 0, -Math.PI / 2, Math.PI][d];

function mesh(geo, mat, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  m.castShadow = true;
  return m;
}

/** Sambungan kabel: sisi mana yang punya tetangga yang benar-benar terhubung. */
export function wireArms(cells, comp, x, y, z) {
  const arms = [];
  for (let d = 0; d < 4; d++) {
    const n = cells.get(`${x + DX[d]},${y},${z + DZ[d]}`);
    if (!n) continue;
    const kind = COMPONENTS[n.t].kind;
    const back = (d + 2) % 4;
    if (kind === 'conductor' || kind === 'source' || kind === 'sink') arms.push(d);
    else if ((n.d ?? 1) === back || inputSides(n).includes(back)) arms.push(d);
  }
  return arms;
}

/**
 * Membuat tampilan satu komponen. Mengembalikan {group, update(state, time)}.
 * state: {value, conflict, open, h, v}
 */
export function createDevice(comp, ctx) {
  init();
  const group = new THREE.Group();
  const add = (m) => { group.add(m); return m; };
  let update = () => {};
  const { t } = comp;

  if (t === 'wire') {
    const wire = add(mesh(wireGeometry(ctx.arms), M.off));
    wire.castShadow = false;
    update = (s) => { wire.material = s.conflict ? M.conflict : s.value ? M.on : M.off; };
  } else if (t === 'cross') {
    const h = add(mesh(G.armHigh, M.off, 0, 0.045, 0));
    h.rotation.y = Math.PI / 2;
    const v = [add(mesh(G.armHigh, M.off, 0, 0.21, 0))];
    v[0].scale.z = 0.5;
    for (const s of [-1, 1]) {
      const ramp = add(mesh(G.arm, M.off, 0, 0.13, s * 0.36));
      ramp.rotation.x = s * 0.55;
      v.push(ramp);
    }
    add(mesh(G.hub, M.dark, 0, 0.12, 0)).scale.set(1.1, 0.5, 0.8);
    update = (s) => {
      h.material = s.h.conflict ? M.conflict : s.h.value ? M.on : M.off;
      for (const p of v) p.material = s.v.conflict ? M.conflict : s.v.value ? M.on : M.off;
    };
  } else if (COMPONENTS[t].kind === 'gate') {
    add(mesh(G.slab, M.base, 0, 0.1, 0));
    const face = mesh(G.face, gateFace(t, gateLabel(comp)), 0, 0.205, 0);
    face.rotation.set(-Math.PI / 2, 0, 0);
    face.castShadow = false;
    const spin = new THREE.Group();
    spin.rotation.y = yawFor(comp.d ?? 1);
    spin.add(face);
    const led = mesh(G.led, M.dark, 0.34, 0.24, 0.28);
    spin.add(led);
    group.add(spin);
    update = (s) => { led.material = s.value ? M.yellowOn : M.dark; };
  } else if (t === 'source') {
    add(mesh(G.foot, M.dark, 0, 0.06, 0));
    add(mesh(G.battery, M.green, 0, 0.36, 0));
    add(mesh(G.cap, M.yellowOn, 0, 0.66, 0));
    const plus = textSprite('+1', { bg: '#1f6f5c', scale: 0.3 });
    plus.position.y = 0.95;
    add(plus);
  } else if (t === 'lever') {
    add(mesh(G.slab, M.wood, 0, 0.08, 0)).scale.set(1.04, 0.7, 0.8);
    const pivot = new THREE.Group();
    pivot.position.y = 0.16;
    pivot.add(mesh(G.stick, M.metal, 0, 0.25, 0));
    const knob = mesh(G.knob, M.red, 0, 0.52, 0);
    knob.scale.setScalar(1.3);
    pivot.add(knob);
    group.add(pivot);
    update = (s) => {
      pivot.rotation.z = s.value ? -0.65 : 0.65;
      knob.material = s.value ? M.yellowOn : M.red;
    };
  } else if (t === 'plate') {
    const rim = add(mesh(G.plateRim, M.dark, 0, 0.03, 0));
    rim.rotation.x = Math.PI / 2;
    const top = add(mesh(G.plate, M.wood, 0, 0.09, 0));
    update = (s) => {
      top.position.y = s.value ? 0.035 : 0.09;
      top.material = s.value ? M.yellowOn : M.wood;
    };
  } else if (t === 'light' || t === 'water' || t === 'shape' || t === 'color') {
    add(mesh(G.foot, M.dark, 0, 0.06, 0));
    add(mesh(G.post, M.metal, 0, 0.4, 0));
    let head;
    let onMat = M.yellowOn;
    let offMat = M.bulbOff;
    if (t === 'light') head = add(mesh(G.dome, offMat, 0, 0.7, 0));
    else if (t === 'water') {
      head = add(mesh(G.bulb, offMat, 0, 0.82, 0));
      head.scale.set(0.8, 1.05, 0.8);
      offMat = M.water;
      head.material = offMat;
    } else if (t === 'shape') head = add(mesh(G.ring, offMat, 0, 0.82, 0));
    else {
      head = add(mesh(G.ring, M.red, 0, 0.82, 0));
      offMat = M.red;
      onMat = M.redOn;
    }
    const lamp = add(mesh(G.led, M.dark, 0.2, 0.16, 0.2));
    update = (s) => {
      head.material = s.value ? onMat : offMat;
      lamp.material = s.value ? M.yellowOn : M.dark;
    };
  } else if (t === 'lamp') {
    add(mesh(G.foot, M.dark, 0, 0.06, 0));
    add(mesh(G.post, M.wood, 0, 0.4, 0));
    add(mesh(G.cap, M.dark, 0, 0.74, 0));
    const bulb = add(mesh(G.bulb, M.bulbOff, 0, 0.98, 0));
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTexture(), color: ctx.color ?? 0xffc94a, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    halo.scale.setScalar(1.7);
    halo.position.y = 0.98;
    add(halo);
    update = (s) => {
      bulb.material = s.value ? (ctx.alarm ? M.redOn : M.yellowOn) : M.bulbOff;
      halo.visible = Boolean(s.value);
    };
  } else if (t === 'door') {
    for (const x of [-0.43, 0.43]) add(mesh(G.pillar, M.wood, x, 0.95, 0));
    add(mesh(G.lintel, M.wood, 0, 1.94, 0));
    const panel = add(mesh(G.panel, M.green, 0, 0.86, 0));
    const led = add(mesh(G.led, M.red, 0, 2.06, 0));
    update = (s, time, dt) => {
      const target = s.value ? 1.0 : 0;
      const open = panel.userData.open ?? 0;
      const next = open + Math.max(-dt * 2.5, Math.min(dt * 2.5, target - open));
      panel.userData.open = next;
      panel.scale.y = 1 - next * 0.82;
      panel.position.y = 0.86 + next * 0.7;
      led.material = s.value ? M.greenOn : M.red;
    };
  } else if (t === 'pump') {
    add(mesh(G.foot, M.dark, 0, 0.06, 0)).scale.setScalar(1.3);
    add(mesh(G.tank, M.metal, 0, 0.37, 0));
    const rotor = new THREE.Group();
    rotor.position.y = 0.68;
    rotor.add(mesh(G.blade, M.red, 0, 0, 0));
    const b2 = mesh(G.blade, M.red, 0, 0, 0);
    b2.rotation.y = Math.PI / 2;
    rotor.add(b2);
    group.add(rotor);
    const pipe = add(mesh(G.pipe, M.dark, 0.35, 0.3, 0));
    pipe.rotation.z = Math.PI / 2;
    const led = add(mesh(G.led, M.dark, 0, 0.66, 0.24));
    update = (s, time, dt) => {
      if (s.value) rotor.rotation.y += dt * 12;
      led.material = s.value ? M.greenOn : M.dark;
    };
  } else if (t === 'arm') {
    add(mesh(G.slab, M.dark, 0, 0.1, 0)).scale.set(0.8, 1, 0.8);
    const rod = add(mesh(G.rod, M.metal, 0, 0.38, 0));
    const head = add(mesh(G.piston, M.red, 0, 0.38, 0.3));
    update = (s, time, dt) => {
      const cur = head.userData.e ?? 0;
      const e = cur + Math.max(-dt * 6, Math.min(dt * 6, (s.value ? 1 : 0) - cur));
      head.userData.e = e;
      head.position.z = 0.3 + e * 0.6;
      rod.position.z = e * 0.45;
      rod.scale.z = 1 + e * 0.5;
      head.material = s.value ? M.redOn : M.red;
    };
  } else if (t === 'conveyor') {
    add(mesh(G.slab, M.metal, 0, 0.12, 0)).scale.set(1, 1.2, 1);
    const slats = [0, 1, 2].map((i) => add(mesh(G.slat, M.dark, -0.33 + i * 0.33, 0.25, 0)));
    const led = add(mesh(G.led, M.dark, 0.34, 0.28, -0.34));
    update = (s, time, dt) => {
      if (s.value) for (const sl of slats) {
        sl.position.x += dt * 0.7;
        if (sl.position.x > 0.45) sl.position.x -= 0.99;
      }
      led.material = s.value ? M.greenOn : M.dark;
    };
  } else if (t === 'bridge') {
    add(mesh(G.lintel, M.dark, 0, 0.05, -0.42));
    add(mesh(G.lintel, M.dark, 0, 0.05, 0.42));
    const planks = [-0.33, 0, 0.33].map((x) => add(mesh(G.plank, M.wood, x, 0.1, 0)));
    update = (s, time, dt) => {
      const cur = group.userData.e ?? 0;
      const e = cur + Math.max(-dt * 3, Math.min(dt * 3, (s.value ? 1 : 0) - cur));
      group.userData.e = e;
      for (const p of planks) p.scale.z = 0.05 + e * 0.95;
    };
  }
  return { group, update };
}

let haloTex;
export function haloTexture() {
  if (haloTex) return haloTex;
  const c = canvas(64);
  const g = c.getContext('2d');
  const grad = g.createRadialGradient(32, 32, 2, 32, 32, 32);
  grad.addColorStop(0, 'rgba(255,255,255,.9)');
  grad.addColorStop(0.35, 'rgba(255,255,255,.35)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, 64, 64);
  haloTex = new THREE.CanvasTexture(c);
  return haloTex;
}

export function animateShared(dt) {
  if (M) M.flow.offset.x = (M.flow.offset.x - dt * 1.4) % 1;
}

export const materials = () => { init(); return M; };
