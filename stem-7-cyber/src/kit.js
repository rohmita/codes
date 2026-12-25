// Perkakas bangun dunia: geometri digabung per bahan supaya ringan di ponsel.
import * as T from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { G } from './core.js';

export const MAT = {
  m: new T.MeshStandardMaterial({ vertexColors: true, roughness: .82 }),
  g: new T.MeshStandardMaterial({ vertexColors: true, roughness: .22 }),
  k: new T.MeshStandardMaterial({ vertexColors: true, roughness: .3, metalness: .75 }),
  l: new T.MeshBasicMaterial({ vertexColors: true }),
  t: new T.MeshStandardMaterial({ vertexColors: true, roughness: .12, transparent: true, opacity: .5, depthWrite: false }),
};
const cache = new Map(), ni = g => g.index ? g.toNonIndexed() : g;
const memo = (k, f) => cache.get(k) || (cache.set(k, f()), cache.get(k));
export const geo = {
  box: (w, h, d, r = .12) => { r = Math.min(r, w / 2.1, h / 2.1, d / 2.1); return memo(`b${w},${h},${d},${r}`, () => ni(r < .03 ? new T.BoxGeometry(w, h, d) : new RoundedBoxGeometry(w, h, d, r > .5 ? 3 : 1, r))); },
  cyl: (r1, r2, h, n = 20) => memo(`c${r1},${r2},${h},${n}`, () => ni(new T.CylinderGeometry(r1, r2, h, n))),
  sph: (r, n = 18) => memo(`s${r},${n}`, () => ni(new T.SphereGeometry(r, n, Math.ceil(n * .7)))),
  dome: (r, n = 18) => memo(`d${r},${n}`, () => ni(new T.SphereGeometry(r, n, 8, 0, 7, 0, Math.PI / 2))),
  tor: (r, t, a = Math.PI * 2, n = 28) => memo(`t${r},${t},${a},${n}`, () => ni(new T.TorusGeometry(r, t, 8, n, a))),
  cap: (r, h) => memo(`p${r},${h}`, () => ni(new T.CapsuleGeometry(r, h, 5, 14))),
  slab: (w, d, h, r) => memo(`l${w},${d},${h},${r}`, () => {
    const s = new T.Shape(), x = w / 2, y = d / 2;
    s.moveTo(-x + r, -y); s.lineTo(x - r, -y); s.absarc(x - r, -y + r, r, -Math.PI / 2, 0); s.lineTo(x, y - r); s.absarc(x - r, y - r, r, 0, Math.PI / 2);
    s.lineTo(-x + r, y); s.absarc(-x + r, y - r, r, Math.PI / 2, Math.PI); s.lineTo(-x, -y + r); s.absarc(-x + r, -y + r, r, Math.PI, Math.PI * 1.5);
    const g = new T.ExtrudeGeometry(s, { depth: h, bevelEnabled: false, curveSegments: 8 }); g.rotateX(-Math.PI / 2); return g.index ? g.toNonIndexed() : g;
  }),
};
const M4 = new T.Matrix4(), Q = new T.Quaternion(), EU = new T.Euler(), P = new T.Vector3(), SC = new T.Vector3(), C = new T.Color(), N3 = new T.Matrix3(), V = new T.Vector3();

export class Batch {
  constructor() { this.parts = {}; this.signs = []; }
  // o: {rx,ry,rz,s:[x,y,z],mat}
  put(g, col, x, y, z, o = {}) {
    EU.set(o.rx || 0, o.ry || 0, o.rz || 0, 'YXZ'); SC.set(...(o.s || [1, 1, 1]));
    M4.compose(P.set(x, y, z), Q.setFromEuler(EU), SC);
    (this.parts[o.mat || 'm'] ||= []).push([g, M4.clone(), new T.Color(col)]);
    return this;
  }
  box(x, y, z, w, h, d, col, o = {}) { // y = dasar
    this.put(geo.box(w, h, d, o.r ?? .12), col, x, y + h / 2, z, o);
    if (o.solid) solid(x, z, w / 2, d / 2, y, y + h);
    return this;
  }
  cyl(x, y, z, r, h, col, o = {}) {
    this.put(geo.cyl(o.top ?? r, r, h, o.n || 20), col, x, y + h / 2, z, o);
    if (o.solid) round(x, z, r, y, y + h);
    return this;
  }
  sph(x, y, z, r, col, o = {}) { return this.put(geo.sph(r, o.n || 18), col, x, y, z, o); }
  glyph(ch, x, y, z, s, col, o = {}) { this.signs.push([ch, x, y, z, s, col, o]); return this; }
  build(parent, { cast = true } = {}) {
    const g = new T.Group();
    for (const k in this.parts) {
      const list = this.parts[k]; let n = 0; for (const [q] of list) n += q.attributes.position.count;
      const p = new Float32Array(n * 3), nn = new Float32Array(n * 3), c = new Float32Array(n * 3); let i = 0;
      for (const [q, m, col] of list) {
        const a = q.attributes.position.array, b = q.attributes.normal.array; N3.getNormalMatrix(m);
        for (let j = 0; j < a.length; j += 3, i += 3) {
          V.set(a[j], a[j + 1], a[j + 2]).applyMatrix4(m); p[i] = V.x; p[i + 1] = V.y; p[i + 2] = V.z;
          V.set(b[j], b[j + 1], b[j + 2]).applyMatrix3(N3).normalize(); nn[i] = V.x; nn[i + 1] = V.y; nn[i + 2] = V.z;
          c[i] = col.r; c[i + 1] = col.g; c[i + 2] = col.b;
        }
      }
      const bg = new T.BufferGeometry();
      bg.setAttribute('position', new T.BufferAttribute(p, 3)); bg.setAttribute('normal', new T.BufferAttribute(nn, 3)); bg.setAttribute('color', new T.BufferAttribute(c, 3));
      const me = new T.Mesh(bg, MAT[k]); me.castShadow = cast && k !== 'l' && k !== 't'; me.receiveShadow = k !== 'l' && k !== 't'; if (k === 't') me.renderOrder = 2;
      g.add(me);
    }
    if (this.signs.length) g.add(glyphMesh(this.signs));
    parent?.add(g); return g;
  }
}

/* ---------- huruf pada tuts ---------- */
const CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789+-=?!<>{}&@#%*/:;.()[]^~$';
let atlas;
export function makeAtlas() {
  const c = document.createElement('canvas'); c.width = c.height = 1024; const x = c.getContext('2d');
  x.fillStyle = '#fff'; x.font = '700 84px Unbounded, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
  [...CHARS].forEach((h, i) => x.fillText(h, (i % 8) * 128 + 64, (i >> 3) * 128 + 70));
  const t = new T.CanvasTexture(c); t.anisotropy = 4;
  atlas = new T.MeshStandardMaterial({ map: t, transparent: true, alphaTest: .4, vertexColors: true, roughness: .7, side: T.DoubleSide });
}
function glyphMesh(list) {
  const p = [], n = [], u = [], c = [];
  for (const [ch, x, y, z, s, col, o] of list) {
    const i = CHARS.indexOf(ch); if (i < 0) continue;
    EU.set(o.rx || 0, o.ry || 0, 0, 'YXZ'); M4.compose(P.set(x, y, z), Q.setFromEuler(EU), SC.set(s, s, s)); C.set(col); N3.getNormalMatrix(M4);
    const a = (i % 8) / 8, b = 1 - (i >> 3) / 8;
    for (const [px, py] of [[-.5, -.5], [.5, -.5], [.5, .5], [-.5, -.5], [.5, .5], [-.5, .5]]) {
      V.set(px, py, 0).applyMatrix4(M4); p.push(V.x, V.y, V.z); V.set(0, 0, 1).applyMatrix3(N3).normalize(); n.push(V.x, V.y, V.z);
      u.push(a + (px + .5) / 8, b - (.5 - py) / 8); c.push(C.r, C.g, C.b);
    }
  }
  const g = new T.BufferGeometry(), f = (k, a, s) => g.setAttribute(k, new T.Float32BufferAttribute(a, s));
  f('position', p, 3); f('normal', n, 3); f('uv', u, 2); f('color', c, 3);
  return new T.Mesh(g, atlas);
}
export function textTex(draw, w = 512, h = 256) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d');
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4;
  t.redraw = f => { x.clearRect(0, 0, w, h); f(x, w, h); t.needsUpdate = true; }; if (draw) t.redraw(draw); return t;
}
export function sign(text, w, h, bg = '#fff', fg = '#1b2a5c', emis = .25) {
  const lines = text.split('\n');
  const t = textTex((x, W, H) => {
    x.fillStyle = bg; x.beginPath(); x.roundRect(0, 0, W, H, 26); x.fill(); x.fillStyle = fg; x.textAlign = 'center'; x.textBaseline = 'middle';
    let s = 150; do { s -= 4; x.font = `700 ${s}px Unbounded, sans-serif`; } while (s > 18 && (Math.max(...lines.map(l => x.measureText(l).width)) > W * .88 || s * lines.length * 1.2 > H * .86));
    lines.forEach((l, i) => x.fillText(l, W / 2, H / 2 + (i - (lines.length - 1) / 2) * s * 1.2 + s * .05));
  }, 512, Math.max(64, Math.round(512 * h / w)));
  const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshStandardMaterial({ map: t, transparent: true, roughness: .6, emissive: '#fff', emissiveMap: t, emissiveIntensity: emis }));
  return m;
}
export function glowSprite(col, s, op = .8) {
  if (!glowSprite.t) {
    const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, '#ffff'); g.addColorStop(.35, '#fff8'); g.addColorStop(1, '#fff0'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); glowSprite.t = new T.CanvasTexture(c);
  }
  const m = new T.Sprite(new T.SpriteMaterial({ map: glowSprite.t, color: col, transparent: true, opacity: op, depthWrite: false })); m.scale.setScalar(s); return m;
}
export const mesh = (g, col, x = 0, y = 0, z = 0, o = {}) => {
  const m = new T.Mesh(g, o.mat || new T.MeshStandardMaterial({ color: col, roughness: o.rough ?? .5, transparent: !!o.op, opacity: o.op || 1, emissive: o.em || 0, emissiveIntensity: o.ei ?? 1 }));
  m.position.set(x, y, z); if (o.s) m.scale.set(...o.s); if (o.rx) m.rotation.x = o.rx; if (o.ry) m.rotation.y = o.ry; if (o.rz) m.rotation.z = o.rz;
  m.castShadow = !o.op && !o.noShadow; m.receiveShadow = !o.op; o.p?.add(m); return m;
};

/* ---------- benda padat ---------- */
const CELL = 12, grid = new Map(), key = (i, j) => i * 4096 + j;
export const solid = (x, z, hx, hz, y0, y1) => { const s = { x, z, hx, hz, y0, y1 }; G.solids.push(s); return s; };
export const round = (x, z, r, y0, y1) => { const s = { x, z, r, hx: r, hz: r, y0, y1 }; G.solids.push(s); return s; };
export const dynSolid = (x, z, hx, hz, y0, y1) => { const s = { x, z, hx, hz, y0, y1, on: true }; G.dyn.push(s); return s; };
export function indexSolids() {
  grid.clear();
  for (const s of G.solids) for (let i = Math.floor((s.x - s.hx) / CELL); i <= Math.floor((s.x + s.hx) / CELL); i++) for (let j = Math.floor((s.z - s.hz) / CELL); j <= Math.floor((s.z + s.hz) / CELL); j++) {
    const k = key(i, j); grid.has(k) ? grid.get(k).push(s) : grid.set(k, [s]);
  }
}
const near = (x, z) => grid.get(key(Math.floor(x / CELL), Math.floor(z / CELL))) || [];
const inside = (s, x, z, m = 0) => s.r ? (x - s.x) ** 2 + (z - s.z) ** 2 < (s.r + m) ** 2 : Math.abs(x - s.x) < s.hx + m && Math.abs(z - s.z) < s.hz + m;
export function ground(x, z, y, step = .5) {
  let h = null, who = null;
  const f = s => { if (s.on !== false && s.y1 <= y + step && (h === null || s.y1 > h) && inside(s, x, z)) { h = s.y1; who = s; } };
  near(x, z).forEach(f); G.dyn.forEach(f);
  return h === null ? null : { h, s: who };
}
export function pushOut(p, r, tall, step = .5) {
  let hit = false; const seen = new Set();
  const f = s => {
    if (s.on === false || seen.has(s)) return; seen.add(s);
    if (s.y1 <= p.y + step || s.y0 >= p.y + tall || !inside(s, p.x, p.z, r)) return;
    if (s.r) { const dx = p.x - s.x, dz = p.z - s.z, d = Math.hypot(dx, dz) || .01; p.x = s.x + dx / d * (s.r + r); p.z = s.z + dz / d * (s.r + r); }
    else { const dx = p.x - s.x, dz = p.z - s.z, ox = s.hx + r - Math.abs(dx), oz = s.hz + r - Math.abs(dz); if (ox < oz) p.x += ox * (dx < 0 ? -1 : 1); else p.z += oz * (dz < 0 ? -1 : 1); }
    hit = true;
  };
  for (const [a, b] of [[0, 0], [r, r], [-r, r], [r, -r], [-r, -r]]) near(p.x + a, p.z + b).forEach(f);
  G.dyn.forEach(f); return hit;
}
export function blocked(x, y, z) {
  for (const s of near(x, z)) if (y > s.y0 && y < s.y1 && inside(s, x, z, .15)) return true;
  for (const s of G.dyn) if (s.on !== false && y > s.y0 && y < s.y1 && inside(s, x, z, .15)) return true;
  return false;
}

/* ---------- percikan ---------- */
let pts, pi = 0; const PN = 900, pv = [];
export function makeSparks(scene) {
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(PN * 3).fill(-999), 3)); g.setAttribute('color', new T.BufferAttribute(new Float32Array(PN * 3), 3));
  pts = new T.Points(g, new T.PointsMaterial({ size: .28, vertexColors: true, transparent: true, depthWrite: false, map: (glowSprite('#fff', 1), glowSprite.t), sizeAttenuation: true }));
  pts.frustumCulled = false; scene.add(pts); for (let i = 0; i < PN; i++) pv.push(null);
}
export function spark(p, col, n = 24, sp = 4, life = .9, grav = 6) {
  const a = pts.geometry.attributes, c = new T.Color();
  for (let i = 0; i < n; i++) {
    const k = pi = (pi + 1) % PN, th = Math.random() * 6.28, u = Math.random() * 2 - 1, s = Math.sqrt(1 - u * u), q = sp * (.4 + Math.random() * .6);
    c.set(Array.isArray(col) ? col[i % col.length] : col); a.position.setXYZ(k, p.x, p.y, p.z); a.color.setXYZ(k, c.r, c.g, c.b);
    pv[k] = { x: Math.cos(th) * s * q, y: Math.abs(u) * q * 1.2 + 1, z: Math.sin(th) * s * q, t: life * (.6 + Math.random() * .4), g: grav };
  }
  a.color.needsUpdate = true;
}
export function sparkTick(dt) {
  const a = pts.geometry.attributes.position;
  for (let i = 0; i < PN; i++) { const v = pv[i]; if (!v) continue; v.t -= dt; if (v.t <= 0) { pv[i] = null; a.setXYZ(i, 0, -999, 0); continue; } v.y -= v.g * dt; a.setXYZ(i, a.getX(i) + v.x * dt, a.getY(i) + v.y * dt, a.getZ(i) + v.z * dt); }
  a.needsUpdate = true;
}
