// Pemodelan organik: gabungan bentuk halus (signed distance field) dijadikan mesh
// lewat "surface nets". Dipakai untuk tubuh, kendaraan, arca, perahu.
import * as THREE from 'three';
import { clamp } from './util.js';

const hyp = Math.hypot;
export const smin = (a, b, k) => { if (k <= 0) return Math.min(a, b); const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; };
export const smax = (a, b, k) => -smin(-a, -b, k);

export const ell = (cx, cy, cz, rx, ry, rz) => (x, y, z) => {
  x -= cx; y -= cy; z -= cz;
  const k0 = hyp(x / rx, y / ry, z / rz), k1 = hyp(x / (rx * rx), y / (ry * ry), z / (rz * rz));
  return k1 < 1e-6 ? -Math.min(rx, ry, rz) : (k0 * (k0 - 1)) / k1;
};
export const cap = (ax, ay, az, bx, by, bz, ra, rb = ra) => {
  const dx = bx - ax, dy = by - ay, dz = bz - az, l2 = dx * dx + dy * dy + dz * dz || 1e-9;
  return (x, y, z) => {
    const t = clamp(((x - ax) * dx + (y - ay) * dy + (z - az) * dz) / l2, 0, 1);
    return hyp(x - ax - dx * t, y - ay - dy * t, z - az - dz * t) - (ra + (rb - ra) * t);
  };
};
export const rbox = (cx, cy, cz, sx, sy, sz, r = 0.02, rotX = 0, rotY = 0, rotZ = 0) => {
  const m = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rotX, rotY, rotZ)).transpose().elements;
  const hx = sx / 2 - r, hy = sy / 2 - r, hz = sz / 2 - r, rot = rotX || rotY || rotZ;
  return (x, y, z) => {
    x -= cx; y -= cy; z -= cz;
    if (rot) { const a = m[0] * x + m[4] * y + m[8] * z, b = m[1] * x + m[5] * y + m[9] * z; z = m[2] * x + m[6] * y + m[10] * z; x = a; y = b; }
    const qx = Math.abs(x) - hx, qy = Math.abs(y) - hy, qz = Math.abs(z) - hz;
    return hyp(Math.max(qx, 0), Math.max(qy, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qy, qz), 0) - r;
  };
};
export const torus = (cx, cy, cz, R, r, ax = 'y', sq = 1) => (x, y, z) => {
  x -= cx; y -= cy; z -= cz;
  if (ax === 'x') { const t = x; x = y; y = t; } else if (ax === 'z') { const t = z; z = y; y = t; }
  return hyp(hyp(x, z) - R, y / sq) - r;
};
export const cyl = (cx, cy, cz, r, h, ax = 'y') => (x, y, z) => {
  x -= cx; y -= cy; z -= cz;
  if (ax === 'x') { const t = x; x = y; y = t; } else if (ax === 'z') { const t = z; z = y; y = t; }
  const a = hyp(x, z) - r, b = Math.abs(y) - h / 2;
  return Math.min(Math.max(a, b), 0) + hyp(Math.max(a, 0), Math.max(b, 0));
};
export const poly2 = (pts) => {
  const n = pts.length;
  return (px, py) => {
    let d = 1e9, s = 1;
    for (let i = 0, j = n - 1; i < n; j = i++) {
      const ax = pts[i][0], ay = pts[i][1], ex = pts[j][0] - ax, ey = pts[j][1] - ay, wx = px - ax, wy = py - ay;
      const t = clamp((wx * ex + wy * ey) / (ex * ex + ey * ey), 0, 1), bx = wx - ex * t, by = wy - ey * t;
      d = Math.min(d, bx * bx + by * by);
      const c1 = py >= ay, c2 = py < pts[j][1], c3 = ex * wy > ey * wx;
      if ((c1 && c2 && c3) || (!c1 && !c2 && !c3)) s = -s;
    }
    return s * Math.sqrt(d);
  };
};
export const uni = (k, ...f) => (x, y, z) => { let d = f[0](x, y, z); for (let i = 1; i < f.length; i++) d = smin(d, f[i](x, y, z), k); return d; };
export const sub = (k, a, ...f) => (x, y, z) => { let d = a(x, y, z); for (const g of f) d = smax(d, -g(x, y, z), k); return d; };
export const isect = (k, a, ...f) => (x, y, z) => { let d = a(x, y, z); for (const g of f) d = smax(d, g(x, y, z), k); return d; };
export const mir = (f) => (x, y, z) => f(Math.abs(x), y, z);
export const off = (f, o) => (x, y, z) => f(x, y, z) - o;

/** groups: [{f, id, uv?}] -> geometri dengan atribut region (id grup terdekat). */
export function meshSDF(groups, min, max, cell, { flat = false } = {}) {
  const nx = Math.ceil((max[0] - min[0]) / cell) + 1, ny = Math.ceil((max[1] - min[1]) / cell) + 1, nz = Math.ceil((max[2] - min[2]) / cell) + 1;
  const F = (x, y, z) => { let d = 1e9; for (let i = 0; i < groups.length; i++) { const v = groups[i].f(x, y, z); if (v < d) d = v; } return d; };
  const g = new Float32Array(nx * ny * nz), sxy = nx * ny;
  // lewati ruang kosong: satu sampel jauh menjamin tetangganya kosong juga
  for (let k = 0, q = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx;) {
    const v = F(min[0] + i * cell, min[1] + j * cell, min[2] + k * cell);
    g[q++] = v; i++;
    let s = Math.floor((Math.abs(v) * 0.6) / cell) - 1;
    const sg = v < 0 ? -cell : cell;
    while (s-- > 0 && i < nx) { g[q++] = sg; i++; }
  }
  const vid = new Int32Array(nx * ny * nz).fill(-1), P = [];
  const co = [0, 1, nx, nx + 1, sxy, sxy + 1, sxy + nx, sxy + nx + 1];
  const E = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    const b = i + j * nx + k * sxy; let mask = 0;
    for (let c = 0; c < 8; c++) if (g[b + co[c]] < 0) mask |= 1 << c;
    if (mask === 0 || mask === 255) continue;
    let sx = 0, sy = 0, sz = 0, n = 0;
    for (const [a, c] of E) {
      const va = g[b + co[a]], vc = g[b + co[c]];
      if (va < 0 === vc < 0) continue;
      const t = va / (va - vc);
      sx += (a & 1) + ((c & 1) - (a & 1)) * t; sy += ((a >> 1) & 1) + (((c >> 1) & 1) - ((a >> 1) & 1)) * t; sz += (a >> 2) + ((c >> 2) - (a >> 2)) * t; n++;
    }
    vid[b] = P.length / 3;
    P.push(min[0] + (i + sx / n) * cell, min[1] + (j + sy / n) * cell, min[2] + (k + sz / n) * cell);
  }
  const nv = P.length / 3, N = new Float32Array(P.length), e = cell * 0.35;
  for (let v = 0; v < nv; v++) {
    for (let it = 0; it < 2; it++) {
      const x = P[v * 3], y = P[v * 3 + 1], z = P[v * 3 + 2];
      let a = F(x + e, y, z) - F(x - e, y, z), b = F(x, y + e, z) - F(x, y - e, z), c = F(x, y, z + e) - F(x, y, z - e);
      const l = hyp(a, b, c) || 1; a /= l; b /= l; c /= l;
      N[v * 3] = a; N[v * 3 + 1] = b; N[v * 3 + 2] = c;
      if (it === 0) { const d = clamp(F(x, y, z), -cell * 0.6, cell * 0.6); P[v * 3] -= a * d; P[v * 3 + 1] -= b * d; P[v * 3 + 2] -= c * d; }
    }
  }
  const I = [];
  const quad = (a, b, c, d, fl) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; if (fl) I.push(a, b, c, a, c, d); else I.push(a, c, b, a, d, c); };
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const b = i + j * nx + k * sxy, s = g[b] < 0;
    if (s !== g[b + 1] < 0) quad(vid[b - nx - sxy], vid[b - sxy], vid[b], vid[b - nx], s);
    if (s !== g[b + nx] < 0) quad(vid[b - 1 - sxy], vid[b - 1], vid[b], vid[b - sxy], s);
    if (s !== g[b + sxy] < 0) quad(vid[b - 1 - nx], vid[b - nx], vid[b], vid[b - 1], s);
  }
  // wilayah per muka, titik digandakan di perbatasan supaya bahan tidak luntur
  const multi = groups.length > 1, map = new Map(), oP = [], oN = [], oR = [], oI = [];
  for (let t = 0; t < I.length; t += 3) {
    let r = 0;
    if (multi) {
      const x = (P[I[t] * 3] + P[I[t + 1] * 3] + P[I[t + 2] * 3]) / 3, y = (P[I[t] * 3 + 1] + P[I[t + 1] * 3 + 1] + P[I[t + 2] * 3 + 1]) / 3, z = (P[I[t] * 3 + 2] + P[I[t + 1] * 3 + 2] + P[I[t + 2] * 3 + 2]) / 3;
      let d = 1e9; for (let i = 0; i < groups.length; i++) { const v = groups[i].f(x, y, z); if (v < d) { d = v; r = i; } }
    }
    for (let q = 0; q < 3; q++) {
      const key = I[t + q] * 32 + r; let id = map.get(key);
      if (id === undefined) { id = oR.length; map.set(key, id); const v = I[t + q] * 3; oP.push(P[v], P[v + 1], P[v + 2]); oN.push(N[v], N[v + 1], N[v + 2]); oR.push(groups[r].id ?? r); }
      oI.push(id);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(oP, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(oN, 3));
  geo.setAttribute('region', new THREE.Float32BufferAttribute(oR, 1));
  geo.setIndex(oI);
  if (flat) geo.computeVertexNormals();
  return geo;
}
