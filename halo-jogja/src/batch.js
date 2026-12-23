// Penggabung geometri per material: ribuan bagian bangunan -> segelintir draw call.
import * as THREE from 'three';
import { M } from './mat.js';
const C = new THREE.Color(), cc = new Map();
const col = c => { let v = cc.get(c); if (!v) { C.set(c); v = [C.r, C.g, C.b]; cc.set(c, v); } return v; };
const _v = new THREE.Vector3(), _n = new THREE.Matrix3();

export class Batch {
  constructor() { this.b = {}; this.at(0, 0, 0); }
  /** Titik asal + putaran sumbu Y untuk semua bagian berikutnya. */
  at(x, z, ry = 0, y = 0) { this.ox = x; this.oy = y; this.oz = z; this.c = Math.cos(ry); this.s = Math.sin(ry); this.ry = ry; return this; }
  w(x, z) { return [x * this.c + z * this.s + this.ox, -x * this.s + z * this.c + this.oz]; }
  buf(m) { return this.b[m] || (this.b[m] = { p: [], n: [], u: [], c: [], i: [] }); }
  /** Empat titik berlawanan arah jarum jam dilihat dari luar. uv opsional [u0,v0,u1,v1]. */
  quad(m, a, b, c, d, color = 0xffffff, uv) {
    const B = this.buf(m), k = B.p.length / 3, e1 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], e2 = [d[0] - a[0], d[1] - a[1], d[2] - a[2]];
    let nx = e1[1] * e2[2] - e1[2] * e2[1], ny = e1[2] * e2[0] - e1[0] * e2[2], nz = e1[0] * e2[1] - e1[1] * e2[0]; const q = 1 / (Math.hypot(nx, ny, nz) || 1); nx *= q; ny *= q; nz *= q;
    const f = col(color), L1 = Math.hypot(...e1), L2 = Math.hypot(...e2), t = uv || [0, 0, L1, L2], P = [a, b, c, d];
    const W = L1 ? ((c[0] - d[0]) * e1[0] + (c[1] - d[1]) * e1[1] + (c[2] - d[2]) * e1[2]) / L1 : 0, off = uv ? 0 : (L1 ? (e2[0] * e1[0] + e2[1] * e1[1] + e2[2] * e1[2]) / L1 : 0);
    const us = uv ? [[t[0], t[1]], [t[2], t[1]], [t[2], t[3]], [t[0], t[3]]] : [[0, 0], [L1, 0], [off + W, L2], [off, L2]];
    for (let i = 0; i < 4; i++) {
      const v = P[i]; B.p.push(v[0] * this.c + v[2] * this.s + this.ox, v[1] + this.oy, -v[0] * this.s + v[2] * this.c + this.oz);
      B.n.push(nx * this.c + nz * this.s, ny, -nx * this.s + nz * this.c); B.u.push(us[i][0], us[i][1]); B.c.push(f[0], f[1], f[2]);
    }
    B.i.push(k, k + 1, k + 2, k, k + 2, k + 3);
  }
  /** Etalase dengan ruang semu; ukuran & jenis dititipkan di warna verteks. */
  shop(a, b, c, d, id) { const B = this.buf('shop'), w = Math.hypot(b[0] - a[0], b[2] - a[2]), h = d[1] - a[1]; this.quad('shop', a, b, c, d, 0xffffff, [0, 0, w, h]); for (let i = 0; i < 4; i++) B.c.splice(B.c.length - 12 + i * 3, 3, w / 20, h / 10, id / 8); }
  /** Kotak: pusat alas (x,y,z), ukuran w,h,d. faces: 'udlrfb' yang DIBUANG. */
  box(m, x, y, z, w, h, d, color = 0xffffff, skip = '') { this.taper(m, x, y, z, w, d, w, d, h, color, skip); }
  /** Limas terpancung: atap, umpak, candi. */
  taper(m, x, y, z, w0, d0, w1, d1, h, color = 0xffffff, skip = '') {
    const a = w0 / 2, b = d0 / 2, e = w1 / 2, f = d1 / 2, t = y + h, u = [x - a, y, z + b], v = [x + a, y, z + b], p = [x + a, y, z - b], q = [x - a, y, z - b], U = [x - e, t, z + f], V = [x + e, t, z + f], P = [x + e, t, z - f], Q = [x - e, t, z - f];
    if (!skip.includes('f')) this.quad(m, u, v, V, U, color); if (!skip.includes('r')) this.quad(m, v, p, P, V, color);
    if (!skip.includes('b')) this.quad(m, p, q, Q, P, color); if (!skip.includes('l')) this.quad(m, q, u, U, Q, color);
    if (!skip.includes('u') && w1 * d1 > 1e-4) this.quad(m, U, V, P, Q, color); if (!skip.includes('d')) this.quad(m, q, p, v, u, color);
  }
  /** Atap pelana dengan segitiga tembok. */
  gable(m, wall, x, y, z, w, d, h, over, color, wc) {
    const a = w / 2 + over, b = d / 2 + over, k = h * over / (d / 2), y0 = y - k;
    this.quad(m, [x - a, y0, z + b], [x + a, y0, z + b], [x + a, y + h, z], [x - a, y + h, z], color); this.quad(m, [x + a, y0, z - b], [x - a, y0, z - b], [x - a, y + h, z], [x + a, y + h, z], color);
    this.quad(m, [x - a, y0 - .1, z - b], [x - a, y0 - .1, z + b], [x - a, y + h - .1, z], [x - a, y + h - .1, z], 0x8a6a50); // sisi bawah samping
    for (const s of [-1, 1]) { const X = x + s * w / 2, p = [X, y, z + s * d / 2], q = [X, y, z - s * d / 2]; this.quad(wall, p, q, [X, y + h * .98, z], [X, y + h * .98, z], wc); }
    this.box(m, x, y + h - .06, z, w + over * 2, .16, .3, color);
  }
  cyl(m, x, y, z, r0, r1, h, n = 10, color = 0xffffff, cap = true) {
    const B = this.buf(m), k = B.p.length / 3, f = col(color), sl = (r0 - r1) / h, q = 1 / Math.hypot(1, sl), circ = Math.PI * 2 * Math.max(r0, r1);
    const put = (X, Y, Z, nx, ny, nz, u, v) => { B.p.push(X * this.c + Z * this.s + this.ox, Y + this.oy, -X * this.s + Z * this.c + this.oz); B.n.push(nx * this.c + nz * this.s, ny, -nx * this.s + nz * this.c); B.u.push(u, v); B.c.push(f[0], f[1], f[2]); };
    for (let i = 0; i <= n; i++) { const a = i / n * Math.PI * 2, s = Math.sin(a), c = Math.cos(a); put(x + s * r0, y, z + c * r0, s * q, sl * q, c * q, i / n * circ, 0); put(x + s * r1, y + h, z + c * r1, s * q, sl * q, c * q, i / n * circ, h); }
    for (let i = 0; i < n; i++) { const j = k + i * 2; B.i.push(j, j + 2, j + 3, j, j + 3, j + 1); }
    if (cap && r1 > .01) { const o = B.p.length / 3; put(x, y + h, z, 0, 1, 0, 0, 0); for (let i = 0; i <= n; i++) { const a = i / n * Math.PI * 2, s = Math.sin(a), c = Math.cos(a); put(x + s * r1, y + h, z + c * r1, 0, 1, 0, s * r1, c * r1); } for (let i = 0; i < n; i++) B.i.push(o, o + 1 + i, o + 2 + i); }
  }
  /** Tumpukan silinder dari profil [[r,y],...]. */
  lathe(m, x, y, z, prof, n, color) { for (let i = 0; i < prof.length - 1; i++) { const [r, h] = prof[i], [r2, h2] = prof[i + 1]; if (h2 - h > .001) this.cyl(m, x, y + h, z, r, r2, h2 - h, n, color, i === prof.length - 2 || prof[i + 2][0] < r2); } }
  /** Geometri three.js apa pun, dengan matriks. */
  geo(m, g, mx, color = 0xffffff) {
    const B = this.buf(m), k = B.p.length / 3, P = g.attributes.position, N = g.attributes.normal, T = g.attributes.uv, f = col(color); _n.getNormalMatrix(mx);
    for (let i = 0; i < P.count; i++) {
      _v.fromBufferAttribute(P, i).applyMatrix4(mx); B.p.push(_v.x * this.c + _v.z * this.s + this.ox, _v.y + this.oy, -_v.x * this.s + _v.z * this.c + this.oz);
      _v.fromBufferAttribute(N, i).applyMatrix3(_n).normalize(); B.n.push(_v.x * this.c + _v.z * this.s, _v.y, -_v.x * this.s + _v.z * this.c); B.u.push(T ? T.getX(i) : 0, T ? T.getY(i) : 0); B.c.push(f[0], f[1], f[2]);
    }
    if (g.index) for (let i = 0; i < g.index.count; i++) B.i.push(k + g.index.getX(i)); else for (let i = 0; i < P.count; i++) B.i.push(k + i);
  }
  geometry(k) {
    const b = this.b[k], g = new THREE.BufferGeometry(); if (!b) return null;
    g.setAttribute('position', new THREE.Float32BufferAttribute(b.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(b.n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(b.u, 2));
    g.setAttribute('color', new THREE.Float32BufferAttribute(b.c, 3)); g.setIndex(b.p.length / 3 > 65535 ? new THREE.Uint32BufferAttribute(b.i, 1) : new THREE.Uint16BufferAttribute(b.i, 1)); g.computeBoundingSphere(); return g;
  }
  build(o = {}) {
    const g = new THREE.Group();
    for (const k in this.b) { const m = new THREE.Mesh(this.geometry(k), o[k] || M[k]); m.name = k; const flat = /^(line|lamp|water|pool)$/.test(k); m.castShadow = !o.noCast && !flat; m.receiveShadow = !/^lamp/.test(k); if (!o.dynamic) m.matrixAutoUpdate = false; g.add(m); }
    this.b = {}; return g;
  }
}
