// Semua model dibuat dari bentuk dasar; tanpa aset luar.
import * as THREE from 'three';

const matCache = new Map();
export function lambert(color, extra) {
  if (extra) return new THREE.MeshLambertMaterial({ color, ...extra });
  if (!matCache.has(color)) matCache.set(color, new THREE.MeshLambertMaterial({ color }));
  return matCache.get(color);
}
export const glow = (color, intensity = 1.6) =>
  new THREE.MeshStandardMaterial({ color: 0x111111, emissive: color, emissiveIntensity: intensity });

const boxGeo = new THREE.BoxGeometry(1, 1, 1);
export function box(w, h, d, mat, x = 0, y = 0, z = 0, parent) {
  const m = new THREE.Mesh(boxGeo, typeof mat === 'number' ? lambert(mat) : mat);
  m.scale.set(w, h, d);
  m.position.set(x, y, z);
  parent?.add(m);
  return m;
}
export function cyl(rt, rb, h, mat, x, y, z, parent, seg = 12) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), typeof mat === 'number' ? lambert(mat) : mat);
  m.position.set(x, y, z);
  parent?.add(m);
  return m;
}

export function canvasTexture(w, h, draw) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}
export function textSprite(text, { color = '#fff', bg = 'rgba(16,20,48,.85)', scale = 1 } = {}) {
  const font = '700 52px "Chakra Petch", sans-serif';
  const probe = document.createElement('canvas').getContext('2d');
  probe.font = font;
  const w = Math.ceil(probe.measureText(text).width) + 48;
  const tex = canvasTexture(w, 84, (g) => {
    g.fillStyle = bg;
    g.beginPath(); g.roundRect(0, 0, w, 84, 18); g.fill();
    g.fillStyle = color; g.font = font; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(text, w / 2, 45);
  });
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthWrite: false }));
  s.scale.set((w / 84) * 2.2 * scale, 2.2 * scale, 1);
  return s;
}

export function makeCar(color, kind = 'sedan') {
  const g = new THREE.Group();
  const body = new THREE.Group();
  g.add(body);
  const paint = new THREE.MeshStandardMaterial({ color, roughness: 0.35, metalness: 0.25 });
  const glass = new THREE.MeshStandardMaterial({ color: 0x1a2740, roughness: 0.15, metalness: 0.5 });
  if (kind === 'angkot') {
    box(2.1, 0.9, 4.2, paint, 0, 0.95, 0, body);
    box(2.0, 0.8, 3.3, glass, 0, 1.75, -0.25, body);
    box(2.1, 0.18, 3.5, paint, 0, 2.22, -0.25, body);
    box(1.2, 0.3, 0.6, glow(0xffc400, 0.6), 0, 2.45, 0.6, body);
  } else {
    box(2.1, 0.62, 4.4, paint, 0, 0.78, 0, body);
    box(2.0, 0.3, 1.3, paint, 0, 1.12, 1.45, body);
    box(1.82, 0.68, 2.1, glass, 0, 1.42, -0.35, body);
    box(1.86, 0.12, 1.55, paint, 0, 1.8, -0.45, body);
    if (kind === 'sport' || kind === 'glitch') {
      box(2.1, 0.1, 0.45, paint, 0, 1.5, -2.05, body);
      for (const s of [-0.8, 0.8]) box(0.12, 0.35, 0.2, paint, s, 1.28, -2.05, body);
      box(0.35, 0.02, 4.42, lambert(0xffffff), 0, 1.1, 0, body);
    }
  }
  const head = glow(0xfff2c4, 1.4), tail = glow(0xff2a2a, 1.2);
  for (const s of [-0.7, 0.7]) {
    box(0.45, 0.2, 0.08, head, s, 0.85, 2.22, body);
    box(0.45, 0.2, 0.08, tail, s, 0.9, -2.22, body);
  }
  const wheelGeo = new THREE.CylinderGeometry(0.46, 0.46, 0.36, 14).rotateZ(Math.PI / 2);
  const wheels = [];
  for (const [x, z] of [[-1.05, 1.45], [1.05, 1.45], [-1.05, -1.45], [1.05, -1.45]]) {
    const pivot = new THREE.Group();
    pivot.position.set(x, 0.46, z);
    const w = new THREE.Mesh(wheelGeo, lambert(0x17171c));
    box(0.4, 0.5, 0.14, lambert(0xbfc6d4), 0, 0, 0, w);
    pivot.add(w);
    g.add(pivot);
    wheels.push({ pivot, mesh: w, front: z > 0 });
  }
  let lights = null;
  if (kind === 'police') {
    box(2.12, 0.34, 1.6, lambert(0x1c3f94), 0, 0.82, -0.2, body);
    lights = [glow(0xff2233, 3), glow(0x2266ff, 3)];
    box(0.6, 0.2, 0.3, lights[0], -0.36, 1.98, -0.4, body);
    box(0.6, 0.2, 0.3, lights[1], 0.36, 1.98, -0.4, body);
  }
  g.userData = { wheels, body, paint, lights };
  g.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  return g;
}

export function makePerson({ shirt = 0xffb547, pants = 0x27305c, skin = 0xc68642, hair = 0x1c1410, style = 'short' } = {}) {
  const g = new THREE.Group();
  const limb = (w, h, color, x, y, foot) => {
    const p = new THREE.Group();
    p.position.set(x, y, 0);
    box(w, h, w, color, 0, -h / 2, 0, p);
    if (foot) box(w + 0.02, 0.12, w + 0.14, foot, 0, -h, 0.05, p);
    else box(w * 0.85, 0.14, w * 0.85, skin, 0, -h - 0.05, 0, p);
    g.add(p);
    return p;
  };
  const legs = [limb(0.24, 0.8, pants, -0.15, 0.86, 0xf2f2f2), limb(0.24, 0.8, pants, 0.15, 0.86, 0xf2f2f2)];
  box(0.62, 0.72, 0.34, shirt, 0, 1.22, 0, g);
  const arms = [limb(0.17, 0.62, shirt, -0.41, 1.53), limb(0.17, 0.62, shirt, 0.41, 1.53)];
  box(0.4, 0.4, 0.38, skin, 0, 1.8, 0, g);
  for (const s of [-0.09, 0.09]) box(0.06, 0.06, 0.02, 0x14141c, s, 1.83, 0.2, g);
  if (style === 'hijab') {
    box(0.5, 0.2, 0.48, hair, 0, 2.05, -0.01, g);
    box(0.5, 0.55, 0.16, hair, 0, 1.75, -0.2, g);
    for (const s of [-0.23, 0.23]) box(0.08, 0.45, 0.4, hair, s, 1.78, -0.03, g);
    box(0.52, 0.2, 0.36, hair, 0, 1.53, 0, g);
  } else {
    box(0.44, 0.14, 0.42, hair, 0, 2.04, -0.01, g);
    box(0.44, style === 'long' ? 0.6 : 0.3, 0.1, hair, 0, style === 'long' ? 1.72 : 1.88, -0.21, g);
  }
  g.userData = { legs, arms, phase: 0 };
  g.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  return g;
}
export function walkAnim(person, speed, dt) {
  const u = person.userData;
  u.phase += dt * speed * 1.7;
  const a = speed > 0.2 ? Math.sin(u.phase) * Math.min(0.85, 0.3 + speed * 0.05) : 0;
  u.legs[0].rotation.x = a; u.legs[1].rotation.x = -a;
  u.arms[0].rotation.x = -a * 0.8; u.arms[1].rotation.x = a * 0.8;
}

export function makeDrone() {
  const g = new THREE.Group();
  box(0.9, 0.35, 0.9, 0x35d0ba, 0, 0, 0, g);
  box(0.3, 0.2, 0.2, glow(0xffb547, 2), 0, 0, 0.55, g);
  const rotors = [];
  for (const [x, z] of [[-0.8, -0.8], [0.8, -0.8], [-0.8, 0.8], [0.8, 0.8]]) {
    box(0.12, 0.1, 0.12, 0x20264a, x, 0.15, z, g);
    rotors.push(box(1.0, 0.04, 0.14, 0xe8ecff, x, 0.25, z, g));
    const arm = box(0.1, 0.08, 1.1, 0x20264a, x / 2, 0.05, z / 2, g);
    arm.rotation.y = Math.atan2(x, z);
  }
  g.userData.rotors = rotors;
  return g;
}

/** Penanda misi: pilar cahaya + label melayang. */
export function makeMarker(color, label) {
  const g = new THREE.Group();
  const mat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.2, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending });
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(3, 3, 14, 24, 1, true), mat);
  beam.position.y = 7;
  const ring = new THREE.Mesh(new THREE.TorusGeometry(3, 0.18, 8, 40).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color }));
  ring.position.y = 0.4;
  g.add(beam, ring);
  if (label) {
    const s = textSprite(label, { scale: 0.95 });
    s.position.y = 5.4;
    g.add(s);
    g.userData.tag = s;
  }
  Object.assign(g.userData, { ring, beam });
  return g;
}
