// Reusable street furniture and plants, all written into the batcher.
import * as THREE from 'three';
import { G, matrix } from './geo.js';
import { signUV } from './textures.js';

// Triangular prism roof: ridge runs along x.
export function gableGeometry(w, h, d, tile = 2.5) {
  const x = w / 2, z = d / 2;
  const slope = Math.hypot(z, h);
  const pos = [], uv = [];
  const tri = (a, b, c, ua, ub, uc) => {
    pos.push(...a, ...b, ...c);
    uv.push(...ua, ...ub, ...uc);
  };
  const quad = (a, b, c, d2, u, v) => {
    tri(a, b, c, [0, 0], [u, 0], [u, v]);
    tri(a, c, d2, [0, 0], [u, v], [0, v]);
  };
  const u = w / tile, v = slope / tile;
  quad([-x, 0, z], [x, 0, z], [x, h, 0], [-x, h, 0], u, v);
  quad([x, 0, -z], [-x, 0, -z], [-x, h, 0], [x, h, 0], u, v);
  tri([x, 0, z], [x, 0, -z], [x, h, 0], [0, 0], [d / tile, 0], [d / tile / 2, h / tile]);
  tri([-x, 0, -z], [-x, 0, z], [-x, h, 0], [0, 0], [d / tile, 0], [d / tile / 2, h / tile]);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.computeVertexNormals();
  return g;
}

// Hip roof (truncated pyramid).
export function hipGeometry(w, h, d, ridge = 0.5, tile = 2.5) {
  const x = w / 2, z = d / 2, rx = x * ridge, rz = 0.05;
  const pos = [], uv = [];
  const quad = (a, b, c, e, len) => {
    const u = len / tile, v = Math.hypot(h, z) / tile;
    pos.push(...a, ...b, ...c, ...a, ...c, ...e);
    uv.push(0, 0, u, 0, u * 0.8, v, 0, 0, u * 0.8, v, u * 0.2, v);
  };
  quad([-x, 0, z], [x, 0, z], [rx, h, rz], [-rx, h, rz], w);
  quad([x, 0, -z], [-x, 0, -z], [-rx, h, -rz], [rx, h, -rz], w);
  quad([x, 0, z], [x, 0, -z], [rx, h, -rz], [rx, h, rz], d);
  quad([-x, 0, -z], [-x, 0, z], [-rx, h, rz], [-rx, h, -rz], d);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.computeVertexNormals();
  return g;
}

export function sign(ctx, name, x, y, z, ry, w, h = w / 8, glow = false) {
  ctx.B.add(G.plane(), ctx.M.sign, matrix(x, y, z, ry, w, h, 1), { uv: signUV(name), shadow: false });
}

export function tree(ctx, x, z, scale = 1, y = 0) {
  const { B, M, R } = ctx;
  const h = R.range(3, 4.2) * scale;
  B.add(G.cyl(0.14, 0.26, 1, 7), M.plain, matrix(x, y + h / 2, z, 0, scale, h, scale), { color: 0x5d4636 });
  const tint = R.pick([0xffffff, 0xd8f0c0, 0xc4e0b0, 0xfff6c8]);
  for (let i = 0; i < 11; i++) {
    const a = i * 2.4, rad = i === 0 ? 0 : R.range(0.6, 2.2) * scale;
    const cy = y + h + R.range(0, 1.8) * scale;
    const s = R.range(2.1, 3.2) * scale;
    B.add(G.plane(), M.leaf, matrix(x + Math.cos(a) * rad, cy, z + Math.sin(a) * rad, R() * 6.3, s, s, 1, R.range(-1.4, 0.4)), { color: tint });
  }
  ctx.col.rect(x, z, 0.5 * scale, 0.5 * scale, 4);
}

const frondGeo = (() => {
  const g = new THREE.PlaneGeometry(1, 1, 6, 1);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const t = p.getX(i) + 0.5;
    const y = p.getY(i);
    p.setXYZ(i, t, Math.sin(t * 2.6) * 0.22 - t * t * 0.28 - Math.abs(y) * 0.2, -y);
  }
  g.computeVertexNormals();
  return g;
})();

export function palm(ctx, x, z, h = 9, y = 0) {
  const { B, M, R } = ctx;
  B.add(G.cyl(0.13, 0.24, 1, 7), M.plain, matrix(x, y + h / 2, z, 0, 1, h, 1), { color: 0x9a8a72 });
  B.add(G.cyl(0.18, 0.15, 1.4, 7), M.plain, matrix(x, y + h + 0.4, z), { color: 0x6f9a3a });
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2 + R() * 0.4;
    B.add(frondGeo, M.frond, matrix(x, y + h + 1.1, z, a, R.range(3.2, 4.2), R.range(2.4, 3), 2.2, 0, R.range(-0.15, 0.4)), {});
  }
  ctx.col.rect(x, z, 0.4, 0.4, 4);
}

export function banana(ctx, x, z, y = 0) {
  const { B, M, R } = ctx;
  B.add(G.cyl(0.09, 0.14, 2, 6), M.plain, matrix(x, y + 1, z), { color: 0x6f8f3a });
  for (let i = 0; i < 6; i++) {
    B.add(frondGeo, M.frond, matrix(x, y + 1.9, z, i * 1.1 + R(), R.range(1.5, 2.2), 1.6, 1.9, 0, R.range(0.2, 0.9)), { color: 0xd8ffb0 });
  }
}

export function bush(ctx, x, z, y = 0, s = 1) {
  const { B, M, R } = ctx;
  for (let i = 0; i < 3; i++) B.add(G.plane(), M.leaf, matrix(x, y + 0.45 * s, z, i * 1.05 + R(), 1.3 * s, 1.1 * s, 1), { color: 0xd0e8b8 });
}

export function lamp(ctx, x, z, ry, y = 0, tall = 8) {
  const { B, M } = ctx;
  const dx = Math.sin(ry), dz = Math.cos(ry);
  B.add(G.cyl(0.09, 0.15, 1, 8), M.metal, matrix(x, y + tall / 2, z, 0, 1, tall, 1), { color: 0x59636b });
  B.add(G.box(), M.metal, matrix(x + dx * 0.9, y + tall, z + dz * 0.9, ry, 0.12, 0.12, 1.8), { color: 0x59636b });
  const hx = x + dx * 1.8, hz = z + dz * 1.8;
  B.add(G.box(), M.glow, matrix(hx, y + tall - 0.08, hz, ry, 0.35, 0.16, 0.7), { color: 0xffd8a0, shadow: false });
  B.add(G.plane(), M.pool, matrix(hx + dx, 0.19, hz + dz, 0, 13, 13, 1, -Math.PI / 2), { shadow: false });
  ctx.lamps.push({ x: hx, y: y + tall - 0.4, z: hz });
  ctx.col.rect(x, z, 0.3, 0.3, 5);
}

// Sagging power line between two points.
export function wire(ctx, ax, ay, az, bx, by, bz, sag = 0.5) {
  const n = 8;
  let px = ax, py = ay, pz = az;
  for (let i = 1; i <= n; i++) {
    const t = i / n;
    const x = ax + (bx - ax) * t, z = az + (bz - az) * t;
    const y = ay + (by - ay) * t - Math.sin(Math.PI * t) * sag;
    ctx.wires.push(px, py, pz, x, y, z);
    px = x;
    py = y;
    pz = z;
  }
}

export function powerPole(ctx, x, z, y = 0) {
  const { B, M } = ctx;
  B.add(G.cyl(0.11, 0.15, 1, 8), M.plain, matrix(x, y + 3.8, z, 0, 1, 7.6, 1), { color: 0x8d8a84 });
  B.add(G.box(), M.plain, matrix(x, y + 7.2, z, 0, 1.4, 0.09, 0.09), { color: 0x55524d });
  B.add(G.cyl(0.25, 0.25, 0.6, 8), M.plain, matrix(x + 0.25, y + 6.2, z), { color: 0x6b7075 });
  ctx.col.rect(x, z, 0.3, 0.3, 5);
}

// Street-food cart. kind: bakso | doger | kerak | nasgor
export function cart(ctx, x, z, ry, kind, y = 0) {
  const { B, M } = ctx;
  const c = Math.cos(ry), s = Math.sin(ry);
  const at = (lx, ly, lz) => [x + lx * c + lz * s, y + ly, z - lx * s + lz * c];
  const add = (geo, mat, lx, ly, lz, sx, sy, sz, color, rz = 0) =>
    B.add(geo, mat, matrix(...at(lx, ly, lz), ry, sx, sy, sz, 0, rz), { color });
  const body = { bakso: 0x2563eb, doger: 0xec4899, kerak: 0x92400e, nasgor: 0x16a34a }[kind];
  add(G.box(), M.plain, 0, 0.75, 0, 1.9, 0.6, 0.95, body);
  add(G.box(), M.plain, 0, 1.08, 0, 2.0, 0.07, 1.05, 0xd9c39a);
  add(G.box(), M.glossy, -0.35, 1.4, 0, 0.9, 0.55, 0.8, 0xbfe4ee);
  for (const px of [-0.92, 0.92]) for (const pz of [-0.45, 0.45]) add(G.cyl(0.03, 0.03, 1, 6), M.metal, px, 1.65, pz, 1, 1.15, 1, 0xcfd4d8);
  add(G.box(), M.plain, 0, 2.26, 0, 2.2, 0.1, 1.25, kind === 'kerak' ? 0x7c2d12 : 0xf1f5f9);
  for (const px of [-0.7, 0.7]) add(G.torus(0.34, 0.05, 6, 16), M.metal, px, 0.36, 0.52, 1, 1, 1, 0x222222);
  add(G.cyl(0.26, 0.22, 0.34, 12), M.metal, 0.55, 1.3, 0, 1, 1, 1, kind === 'kerak' ? 0x333333 : 0xc9ced2);
  add(G.box(), M.plain, 1.25, 0.95, 0, 0.55, 0.07, 0.07, 0x6b4a2b);
  const label = { bakso: 'BAKSO & MIE AYAM', doger: 'ES DOGER SEGAR', kerak: 'WARUNG BABE JALI · KERAK TELOR', nasgor: 'NASI UDUK MPOK ENI' }[kind];
  sign(ctx, label, ...at(0, 0.75, 0.49), ry, 1.8, 0.3);
  sign(ctx, label, ...at(0, 2.26, 0.64), ry, 2.1, 0.22);
  const w = Math.abs(c) * 2.1 + Math.abs(s) * 1.2, d = Math.abs(s) * 2.1 + Math.abs(c) * 1.2;
  ctx.col.rect(x, z, w, d, 1.2);
}

// Tent stall with a painted banner and plastic stools.
export function tent(ctx, x, z, ry, y = 0, banner = 'PECEL LELE · AYAM GORENG') {
  const { B, M, R } = ctx;
  const c = Math.cos(ry), s = Math.sin(ry);
  const at = (lx, ly, lz) => [x + lx * c + lz * s, y + ly, z - lx * s + lz * c];
  const color = R.pick([0x1d4ed8, 0xea580c, 0x16a34a, 0xb91c1c]);
  for (const px of [-2, 2]) for (const pz of [-1.3, 1.3]) B.add(G.cyl(0.04, 0.04, 2.5, 6), M.metal, matrix(...at(px, 1.25, pz), ry), { color: 0xaaaaaa });
  const roof = gableGeometry(4.6, 0.65, 3.3);
  B.add(roof, M.plain, matrix(...at(0, 2.45, 0), ry), { color });
  roof.dispose();
  sign(ctx, banner, ...at(0, 1.95, 1.34), ry, 4.1, 0.85);
  B.add(G.box(), M.plain, matrix(...at(0, 0.7, 0), ry, 3.2, 0.08, 0.8), { color: 0xb98b5a });
  for (const px of [-1.4, 1.4]) B.add(G.box(), M.plain, matrix(...at(px, 0.35, 0), ry, 0.1, 0.7, 0.6), { color: 0x7a5a3a });
  for (const px of [-1.1, 0, 1.1]) B.add(G.cyl(0.18, 0.23, 0.45, 8), M.glossy, matrix(...at(px, 0.22, 0.95)), { color: R.pick([0xdc2626, 0x2563eb, 0x16a34a]) });
  for (const px of [-0.8, 0.5]) B.add(G.cyl(0.14, 0.1, 0.22, 8), M.glossy, matrix(...at(px, 0.85, 0)), { color: 0xf8fafc });
  ctx.col.rect(x, z, Math.abs(c) * 3.4 + Math.abs(s) * 1, Math.abs(s) * 3.4 + Math.abs(c) * 1, 1);
}

// Giant Betawi puppet, a new design built from simple shapes. male: red face.
export function ondelParts(add, male) {
  const face = male ? 0xb3201d : 0xf4ede2;
  const dress = male ? 0x1f6f43 : 0xd6336c;
  add(G.cyl(0.55, 1.0, 2.2, 14), 'plain', 0, 1.1, 0, dress);
  for (let i = 0; i < 4; i++) add(G.torus(0.62 + i * 0.11, 0.035, 6, 24), 'gold', 0, 1.75 - i * 0.48, 0, 0xffc83d, Math.PI / 2);
  add(G.sphere(0.56, 12, 8), 'plain', 0, 2.2, 0, male ? 0x111827 : 0xfacc15);
  add(G.box(), 'plain', 0.22, 2.0, 0.42, 0xfacc15, 0, 0.22, 1.3, 0.1, 0.45);
  add(G.box(), 'plain', -0.22, 2.0, 0.42, 0xdc2626, 0, 0.22, 1.3, 0.1, -0.45);
  for (const s of [-1, 1]) add(G.cyl(0.12, 0.16, 1.1, 8), 'plain', s * 0.72, 1.85, 0, dress, 0, 1, 1, 1, s * 0.35);
  add(G.sphere(0.46, 18, 14), 'glossy', 0, 2.95, 0, face);
  for (const s of [-1, 1]) {
    add(G.sphere(0.085, 8, 6), 'plain', s * 0.17, 3.04, 0.4, 0xffffff);
    add(G.sphere(0.045, 8, 6), 'plain', s * 0.17, 3.04, 0.47, 0x111111);
    add(G.box(), 'plain', s * 0.18, 3.17, 0.41, 0x111111, 0, 0.22, 0.045, 0.05, -s * 0.25);
    add(G.sphere(0.07, 8, 6), 'gold', s * 0.47, 2.85, 0, 0xffc83d);
  }
  add(G.box(), 'plain', 0, 2.77, 0.43, male ? 0x111111 : 0xb3201d, 0, male ? 0.34 : 0.18, 0.06, 0.05);
  add(G.cyl(0.36, 0.44, 0.3, 14), 'gold', 0, 3.42, 0, 0xffc83d);
  // "Kembang kelapa": a fan of bright streamers.
  const colors = [0xef4444, 0xfacc15, 0x22c55e, 0x3b82f6, 0xf97316, 0xec4899];
  for (let i = 0; i < 26; i++) {
    const a = (i / 26) * Math.PI * 2;
    const tilt = 0.45 + (i % 3) * 0.28;
    const dx = Math.sin(a), dz = Math.cos(a);
    const len = 0.95;
    const cx = dx * Math.sin(tilt) * len * 0.55, cz = dz * Math.sin(tilt) * len * 0.55;
    const cy = 3.55 + Math.cos(tilt) * len * 0.5;
    add(G.cyl(0.015, 0.015, len, 5), 'plain', cx, cy, cz, colors[i % 6], Math.cos(a) * tilt, 1, 1, 1, -Math.sin(a) * tilt);
    add(G.sphere(0.085, 6, 5), 'glossy', cx * 1.9, 3.55 + Math.cos(tilt) * len, cz * 1.9, colors[(i + 2) % 6]);
  }
}

export function ondel(ctx, x, z, male, y = 0, ry = 0) {
  const { B, M } = ctx;
  const c = Math.cos(ry), s = Math.sin(ry);
  ondelParts((geo, mat, lx, ly, lz, color, rx = 0, sx = 1, sy = 1, sz = 1, rz = 0) => {
    B.add(geo, M[mat], matrix(x + lx * c + lz * s, y + ly, z - lx * s + lz * c, ry, sx, sy, sz, rx, rz), { color });
  }, male);
  ctx.col.rect(x, z, 1.5, 1.5, 3);
}

// A free-standing ondel-ondel that can be moved (used by missions).
export function ondelObject(M, male) {
  const group = new THREE.Group();
  ondelParts((geo, mat, lx, ly, lz, color, rx = 0, sx = 1, sy = 1, sz = 1, rz = 0) => {
    const g = geo.clone();
    const n = g.attributes.position.count;
    const col = new THREE.Color(color);
    const arr = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) arr.set([col.r, col.g, col.b], i * 3);
    g.setAttribute('color', new THREE.BufferAttribute(arr, 3));
    g.applyMatrix4(matrix(lx, ly, lz, 0, sx, sy, sz, rx, rz));
    const mesh = new THREE.Mesh(g, M[mat]);
    mesh.castShadow = true;
    group.add(mesh);
  }, male);
  return group;
}
