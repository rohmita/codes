// Penumpuk geometri: semua bangunan digabung per petak 160 m dan per bahan.
import * as THREE from 'three';
import { T } from './textures.js';

const C = new THREE.Color(), V = new THREE.Vector3(), NV = new THREE.Vector3();
const CH = 160;
// ukuran ubin tekstur dalam meter
const TS = { brick: 1.15, paras: 1.5, carve: 1.2, thatch: 1.6, ijuk: 1.4, tile: 2, wood: 1.4, plaster: 3, metal: 1.6, bamboo: 0.9, paving: 2.4, flat: 1, glass: 3, rock: 5, dirt: 4, grass: 4, asphalt: 5, cloth: 1, bark: 1 };

export class Builder {
  constructor() { this.b = new Map(); this.m = new THREE.Matrix4(); this.nm = new THREE.Matrix3(); this.st = []; this.ck = '0,0'; this.far = true; this.cols = []; this.yaw = 0; this.cc = {}; }
  col(hex) { if (Array.isArray(hex)) return hex; return (this.cc[hex] ??= (C.set(hex), [C.r, C.g, C.b])); }
  /** pindah ke lokasi dunia; semua bentuk berikutnya relatif terhadapnya */
  at(x, y, z, yaw = 0, s = 1) { this.m.compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), yaw), new THREE.Vector3(s, s, s)); this.nm.getNormalMatrix(this.m); this.yaw = yaw; this.sc = s; this.ck = Math.floor(x / CH) + ',' + Math.floor(z / CH); this.st.length = 0; return this; }
  push(x, y, z, yaw = 0, s = 1, rx = 0, rz = 0) { this.st.push([this.m.clone(), this.yaw, this.sc]); this.m.multiply(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, yaw, rz, 'YXZ')), new THREE.Vector3(s, s, s))); this.nm.getNormalMatrix(this.m); this.yaw += yaw; this.sc *= s; return this; }
  pop() { [this.m, this.yaw, this.sc] = this.st.pop(); this.nm.getNormalMatrix(this.m); return this; }
  world(x, y, z) { return new THREE.Vector3(x, y, z).applyMatrix4(this.m); }
  buf(mat) { const k = this.ck + '|' + mat + '|' + (this.far ? 1 : 0); let b = this.b.get(k); if (!b) this.b.set(k, (b = { p: [], n: [], u: [], c: [], i: [] })); return b; }
  v(b, x, y, z, nx, ny, nz, u, w, c) { V.set(x, y, z).applyMatrix4(this.m); NV.set(nx, ny, nz).applyMatrix3(this.nm).normalize(); b.p.push(V.x, V.y, V.z); b.n.push(NV.x, NV.y, NV.z); b.u.push(u, w); b.c.push(c[0], c[1], c[2]); return b.p.length / 3 - 1; }
  collide(x, z, w, d, y0, y1, yaw = 0, tag) { const p = this.world(x, 0, z), a = this.yaw + yaw, s = this.sc; this.cols.push({ x: p.x, z: p.z, hx: w * s / 2, hz: d * s / 2, c: Math.cos(a), s: Math.sin(a), y0: p.y + y0 * s, y1: p.y + y1 * s, tag }); }

  quad(mat, a, b, c, d, col = '#fff', uv) {
    const k = this.col(col), B = this.buf(mat), ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = d[0] - a[0], vy = d[1] - a[1], vz = d[2] - a[2];
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    if (Math.abs(nx) + Math.abs(ny) + Math.abs(nz) < 1e-9) { const wx = c[0] - b[0], wy = c[1] - b[1], wz = c[2] - b[2]; nx = uy * wz - uz * wy; ny = uz * wx - ux * wz; nz = ux * wy - uy * wx; }
    const s = 1 / (TS[mat] || 1), L = uv ? 1 : Math.hypot(ux, uy, uz) * s, W = uv ? 1 : Math.hypot(vx, vy, vz) * s, L2 = uv ? 1 : Math.hypot(c[0] - d[0], c[1] - d[1], c[2] - d[2]) * s, o = (L - L2) / 2;
    const [u0, v0, u1, v1] = uv || [0, 0, 1, 1];
    const i = this.v(B, a[0], a[1], a[2], nx, ny, nz, uv ? u0 : 0, uv ? v0 : 0, k);
    this.v(B, b[0], b[1], b[2], nx, ny, nz, uv ? u1 : L, uv ? v0 : 0, k); this.v(B, c[0], c[1], c[2], nx, ny, nz, uv ? u1 : o + L2, uv ? v1 : W, k); this.v(B, d[0], d[1], d[2], nx, ny, nz, uv ? u0 : o, uv ? v1 : W, k);
    B.i.push(i, i + 1, i + 2, i, i + 2, i + 3);
  }
  /** limas terpancung; y = dasar */
  frust(mat, x, y, z, w0, d0, w1, d1, h, col = '#fff', { bottom = false, top = true } = {}) {
    const a = w0 / 2, b = d0 / 2, c = w1 / 2, d = d1 / 2, Y = y + h;
    this.quad(mat, [x - a, y, z + b], [x + a, y, z + b], [x + c, Y, z + d], [x - c, Y, z + d], col);
    this.quad(mat, [x + a, y, z - b], [x - a, y, z - b], [x - c, Y, z - d], [x + c, Y, z - d], col);
    this.quad(mat, [x + a, y, z + b], [x + a, y, z - b], [x + c, Y, z - d], [x + c, Y, z + d], col);
    this.quad(mat, [x - a, y, z - b], [x - a, y, z + b], [x - c, Y, z + d], [x - c, Y, z - d], col);
    if (top) this.quad(mat, [x - c, Y, z + d], [x + c, Y, z + d], [x + c, Y, z - d], [x - c, Y, z - d], col);
    if (bottom) this.quad(mat, [x - a, y, z - b], [x + a, y, z - b], [x + a, y, z + b], [x - a, y, z + b], col);
  }
  box(mat, x, y, z, w, h, d, col, o) { this.frust(mat, x, y, z, w, d, w, d, h, col, o); }
  /** atap limasan melengkung dengan tepi tebal; ridge = panjang bubungan */
  roof(mat, x, y, z, w, d, h, { ridge = 0, rd = 0, thick = 0.22, col = '#fff', curve = 0.12, under = true } = {}) {
    const n = 3, at = (t) => { const k = t - curve * Math.sin(t * Math.PI); return [w / 2 + (ridge / 2 - w / 2) * t, d / 2 + (rd / 2 - d / 2) * t, y + thick + h * k]; };
    this.frust(mat, x, y, z, w - thick * 0.7, d - thick * 0.7, w, d, thick, col, { top: false });
    if (under) this.quad('wood', [x - w / 2 + 0.1, y + 0.02, z - d / 2 + 0.1], [x + w / 2 - 0.1, y + 0.02, z - d / 2 + 0.1], [x + w / 2 - 0.1, y + 0.02, z + d / 2 - 0.1], [x - w / 2 + 0.1, y + 0.02, z + d / 2 - 0.1], '#8a7a68');
    for (let i = 0; i < n; i++) { const [a, b, Y] = at(i / n), [c, e, Z] = at((i + 1) / n); this.quad(mat, [x - a, Y, z + b], [x + a, Y, z + b], [x + c, Z, z + e], [x - c, Z, z + e], col); this.quad(mat, [x + a, Y, z - b], [x - a, Y, z - b], [x - c, Z, z - e], [x + c, Z, z - e], col); this.quad(mat, [x + a, Y, z + b], [x + a, Y, z - b], [x + c, Z, z - e], [x + c, Z, z + e], col); this.quad(mat, [x - a, Y, z - b], [x - a, Y, z + b], [x - c, Z, z + e], [x - c, Z, z - e], col); }
    if (rd > 0.01) this.quad(mat, [x - ridge / 2, y + thick + h, z + rd / 2], [x + ridge / 2, y + thick + h, z + rd / 2], [x + ridge / 2, y + thick + h, z - rd / 2], [x - ridge / 2, y + thick + h, z - rd / 2], col);
  }
  cyl(mat, x, y, z, r0, r1, h, seg = 8, col = '#fff', cap = true) {
    const B = this.buf(mat), k = this.col(col), s = 1 / (TS[mat] || 1), sl = (r0 - r1) / h; let p = -1;
    for (let i = 0; i <= seg; i++) { const a = (i / seg) * 6.28319, c = Math.cos(a), q = Math.sin(a), u = a * Math.max(r0, r1) * s; const v = this.v(B, x + c * r0, y, z + q * r0, c, sl, q, u, 0, k); this.v(B, x + c * r1, y + h, z + q * r1, c, sl, q, u, h * s, k); if (p >= 0) B.i.push(p, p + 1, v, p + 1, v + 1, v); p = v; }
    if (cap && r1 > 0.005) { const c0 = this.v(B, x, y + h, z, 0, 1, 0, 0, 0, k); for (let i = 0; i <= seg; i++) { const a = (i / seg) * 6.28319; const v = this.v(B, x + Math.cos(a) * r1, y + h, z + Math.sin(a) * r1, 0, 1, 0, Math.cos(a) * r1 * s, Math.sin(a) * r1 * s, k); if (i) B.i.push(c0, v, v - 1); } }
  }
  tube(mat, pts, r0, r1, seg = 5, col = '#fff') {
    const B = this.buf(mat), k = this.col(col), s = 1 / (TS[mat] || 1), n = pts.length, t = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3(); let len = 0, base = B.p.length / 3;
    for (let i = 0; i < n; i++) {
      const p = pts[i], q = pts[Math.min(i + 1, n - 1)], o = pts[Math.max(i - 1, 0)]; t.set(q[0] - o[0], q[1] - o[1], q[2] - o[2]).normalize(); a.set(Math.abs(t.y) > 0.9 ? 1 : 0, Math.abs(t.y) > 0.9 ? 0 : 1, 0).cross(t).normalize(); b.crossVectors(t, a);
      if (i) len += Math.hypot(p[0] - o[0], p[1] - o[1], p[2] - o[2]) * (i === n - 1 ? 1 : 0.5); const r = r0 + (r1 - r0) * i / (n - 1);
      for (let j = 0; j <= seg; j++) { const w = (j / seg) * 6.28319, c = Math.cos(w), d = Math.sin(w), nx = a.x * c + b.x * d, ny = a.y * c + b.y * d, nz = a.z * c + b.z * d; this.v(B, p[0] + nx * r, p[1] + ny * r, p[2] + nz * r, nx, ny, nz, j / seg, len * s, k); }
    }
    for (let i = 0; i < n - 1; i++) for (let j = 0; j < seg; j++) { const o = base + i * (seg + 1) + j; B.i.push(o, o + 1, o + seg + 1, o + 1, o + seg + 2, o + seg + 1); }
  }
  mesh(geo, mat, col = '#fff', uvs = 1) {
    const B = this.buf(mat), k = this.col(col), P = geo.attributes.position, N = geo.attributes.normal, U = geo.attributes.uv, o = B.p.length / 3;
    for (let i = 0; i < P.count; i++) this.v(B, P.getX(i), P.getY(i), P.getZ(i), N.getX(i), N.getY(i), N.getZ(i), U ? U.getX(i) * uvs : P.getX(i) + P.getZ(i), U ? U.getY(i) * uvs : P.getY(i), k);
    if (geo.index) for (const i of geo.index.array) B.i.push(o + i); else for (let i = 0; i < P.count; i++) B.i.push(o + i);
  }
  /** hiasan ujung melengkung ke atas (gelung) */
  horn(x, y, z, s, yaw, mat = 'paras', col = '#fff') { this.push(x, y, z, yaw, s); this.tube(mat, [[-0.1, 0, 0], [0.18, 0.05, 0], [0.38, 0.24, 0], [0.42, 0.55, 0]], 0.15, 0.015, 4, col); this.pop(); }
  corners(x, y, z, w, d, s, mat, col) { for (const [a, b, r] of [[1, 1, -0.785], [1, -1, 0.785], [-1, -1, 2.356], [-1, 1, -2.356]]) this.horn(x + a * w / 2, y, z + b * d / 2, s, r, mat, col); }

  flush(scene, mats) {
    const chunks = new Map(); let tris = 0;
    for (const [k, b] of this.b) {
      const [ck, mat, far] = k.split('|'), g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(b.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(b.n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(b.u, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(b.c, 3)); g.setIndex(b.i); g.computeBoundingSphere();
      if (!mats[mat]) throw new Error('bahan tidak ada: ' + mat);
      const m = new THREE.Mesh(g, mats[mat]); m.castShadow = mat !== 'glass' && mat !== 'sign'; m.receiveShadow = true; m.matrixAutoUpdate = false; tris += b.i.length / 3;
      let c = chunks.get(ck); if (!c) { const [i, j] = ck.split(',').map(Number); c = { x: (i + 0.5) * CH, z: (j + 0.5) * CH, far: new THREE.Group(), det: new THREE.Group() }; scene.add(c.far, c.det); chunks.set(ck, c); }
      (far === '1' ? c.far : c.det).add(m);
    }
    this.b.clear(); this.tris = tris; return [...chunks.values()];
  }
}

export const uNight = { value: 0 }, uWet = { value: 0 }, uTime = { value: 0 }, uWind = { value: 1 };
export function makeMats() {
  const M = {}, std = (n, o = {}) => { const t = T[n]; return (M[n] = new THREE.MeshStandardMaterial({ map: t?.map, normalMap: t?.normalMap, roughnessMap: t?.roughnessMap, vertexColors: true, ...o })); };
  for (const n of ['brick', 'paras', 'carve', 'thatch', 'ijuk', 'tile', 'wood', 'plaster', 'bamboo', 'rock', 'dirt', 'bark']) std(n);
  std('metal', { metalness: 0.35 }); std('grass'); std('paving'); std('asphalt');
  for (const n of ['paving', 'asphalt', 'plaster', 'tile']) wet(M[n]);
  M.flat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.62 });
  M.gold = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.34, metalness: 0.85, map: T.carve.map, normalMap: T.carve.normalMap });
  M.canang = new THREE.MeshStandardMaterial({ map: T.canang, roughness: 0.8, vertexColors: true });
  M.cloth = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, side: THREE.DoubleSide });
  M.poleng = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, side: THREE.DoubleSide, map: polengTex() });
  M.janur = new THREE.MeshStandardMaterial({ map: T.janur, alphaTest: 0.4, side: THREE.DoubleSide, roughness: 0.8, vertexColors: true });
  M.sign = new THREE.MeshStandardMaterial({ map: T.signs, roughness: 0.5, vertexColors: true, emissiveMap: T.signs, emissive: 0xffffff, emissiveIntensity: 0 });
  M.lamp = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5 }); emis(M.lamp, 'vColor * (0.15 + uNight * 5.0)');
  M.glass = new THREE.MeshStandardMaterial({ color: 0x223038, vertexColors: false, roughness: 0.08, metalness: 0.55, envMapIntensity: 1.35 });
  M.glass.vertexColors = true; M.glass.color.set(0xffffff);
  M.glass.onBeforeCompile = (s) => { s.uniforms.uNight = uNight; s.fragmentShader = 'uniform float uNight;\n' + s.fragmentShader.replace('#include <color_fragment>', 'vec3 lit = vColor; diffuseColor.rgb = vec3(0.045,0.062,0.07);').replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += lit * uNight * 1.25 * (0.75 + 0.25 * sin(vWorldUv.x * 9.0)) ;').replace('void main() {', 'varying vec2 vWorldUv;\nvoid main() {'); s.vertexShader = 'varying vec2 vWorldUv;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvWorldUv = uv;'); };
  M.pool = new THREE.MeshStandardMaterial({ color: 0x1fb5c4, roughness: 0.05, metalness: 0.1, transparent: true, opacity: 0.86 }); emis(M.pool, 'vec3(0.02,0.16,0.19) * (0.4 + uNight * 2.0)');
  return M;
}
function emis(m, ex) { m.onBeforeCompile = (s) => { s.uniforms.uNight = uNight; s.fragmentShader = 'uniform float uNight;\n' + s.fragmentShader.replace('#include <emissivemap_fragment>', `totalEmissiveRadiance += ${ex};`); }; m.customProgramCacheKey = () => ex; }
export function wet(m) { m.onBeforeCompile = (s) => { s.uniforms.uWet = uWet; s.fragmentShader = 'uniform float uWet;\n' + s.fragmentShader.replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, 0.07 + roughnessFactor * 0.22, uWet); diffuseColor.rgb *= 1.0 - uWet * 0.42;'); }; m.customProgramCacheKey = () => 'wet'; }
function polengTex() { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'); g.fillStyle = '#f3f1ea'; g.fillRect(0, 0, 64, 64); g.fillStyle = '#121212'; g.fillRect(0, 0, 32, 32); g.fillRect(32, 32, 32, 32); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; return t; }
