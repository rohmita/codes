import * as T from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
export { T, mergeGeometries };
const c = new T.Color();
export const warnai = (g, hex) => {
  g = g.index ? g.toNonIndexed() : g; const n = g.attributes.position.count, a = new Float32Array(n * 3); c.set(hex);
  for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; }
  g.setAttribute('color', new T.BufferAttribute(a, 3)); return g;
};
export const MAT = {
  warna: new T.MeshLambertMaterial({ vertexColors: true }),
  nyala: new T.MeshBasicMaterial({ vertexColors: true }),
  kaca: new T.MeshLambertMaterial({ color: 0xbfeaff, transparent: true, opacity: .38, side: T.DoubleSide, depthWrite: false }),
};
// Rakit: menyatukan banyak bentuk berwarna menjadi satu mesh supaya ringan.
export class Rakit {
  constructor() { this.p = []; this.n = []; }
  geo(g, w, x = 0, y = 0, z = 0, ry = 0, rx = 0, rz = 0, nyala = false) {
    g = warnai(g, w); g.deleteAttribute('uv');
    g.applyMatrix4(new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz, 'YXZ')), new T.Vector3(1, 1, 1)));
    (nyala ? this.n : this.p).push(g); return this;
  }
  kotak(w, h, d, wr, x, y, z, ry, rx, rz, n) { return this.geo(new T.BoxGeometry(w, h, d), wr, x, y, z, ry, rx, rz, n); }
  tabung(r1, r2, h, wr, x, y, z, ry, rx, rz, n, s = 14) { return this.geo(new T.CylinderGeometry(r1, r2, h, s), wr, x, y, z, ry, rx, rz, n); }
  bola(r, wr, x, y, z, sx = 1, sy = 1, sz = 1, n = false, s = 14) { const g = new T.SphereGeometry(r, s, Math.max(6, s - 4)); g.scale(sx, sy, sz); return this.geo(g, wr, x, y, z, 0, 0, 0, n); }
  cincin(r, t, wr, x, y, z, ry, rx, rz, n, arc = Math.PI * 2, s = 36) { return this.geo(new T.TorusGeometry(r, t, 8, s, arc), wr, x, y, z, ry, rx, rz, n); }
  kerucut(r, h, wr, x, y, z, ry, rx, rz, n, s = 14) { return this.geo(new T.ConeGeometry(r, h, s), wr, x, y, z, ry, rx, rz, n); }
  bersih() { const m = l => l.length ? mergeGeometries(l) : null; return { p: m(this.p), n: m(this.n) }; }
  jadi(bayang = true) {
    const o = new T.Group(), { p, n } = this.bersih();
    if (p) { const m = new T.Mesh(p, MAT.warna); m.castShadow = bayang; m.receiveShadow = true; o.add(m); }
    if (n) o.add(new T.Mesh(n, MAT.nyala));
    return o;
  }
}
// Atap pelana melengkung, meminjam garis tongkonan dan rumah gadang.
export function atapPelana(w, d, t, tarik = .35, n = 12) {
  const pos = [], P = (x, y, z) => [x, y, z];
  const f = i => { const u = i / n * 2 - 1; return { z: u * d / 2, naik: u * u * t * tarik * 2 }; };
  for (let i = 0; i < n; i++) {
    const a = f(i), b = f(i + 1);
    for (const s of [-1, 1]) {
      const A = P(0, t + a.naik, a.z), B = P(0, t + b.naik, b.z), C = P(s * w / 2, a.naik * .4, a.z), D = P(s * w / 2, b.naik * .4, b.z);
      const q = s > 0 ? [A, B, C, B, D, C] : [A, C, B, B, C, D]; q.forEach(v => pos.push(...v));
      q.slice().reverse().forEach(v => pos.push(v[0], v[1] - .35, v[2]));
    }
  }
  for (const i of [0, n]) { const a = f(i), A = P(0, t + a.naik, a.z), C = P(-w / 2, a.naik * .4, a.z), D = P(w / 2, a.naik * .4, a.z); [A, C, D, A, D, C].forEach(v => pos.push(...v)); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); return g;
}
export function acak(b) { return () => { b |= 0; b = b + 0x6D2B79F5 | 0; let t = Math.imul(b ^ b >>> 15, 1 | b); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
export const jepit = (v, a, b) => Math.min(b, Math.max(a, v));
export const campur = (a, b, t) => a + (b - a) * t;
export const halus = (a, b, v) => { const t = jepit((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
export const redam = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
export function kanvas(w, h, f) { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); return c; }
