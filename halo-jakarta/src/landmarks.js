// Jakarta's places, simplified and modelled from scratch. Statues and brands are invented.
import * as THREE from 'three';
import { G, matrix } from './geo.js';
import { blockRect, HALTES, Z_ROADS, X_ROADS, ROUNDABOUT, roadWidthZ } from './mapdata.js';
import { slab, pavement, house, WALK } from './city.js';
import * as P from './props.js';
import { canvas, toTexture } from './textures.js';

const HALF = Math.PI / 2;

function waterMaterial(color) {
  const c = canvas(256), g = c.getContext('2d');
  const img = g.createImageData(256, 256);
  const h = (x, y) =>
    Math.sin((x / 256) * Math.PI * 2 * 5 + Math.sin((y / 256) * Math.PI * 2 * 3)) +
    Math.sin((y / 256) * Math.PI * 2 * 7 + Math.sin((x / 256) * Math.PI * 2 * 4)) * 0.7 +
    Math.sin(((x + y) / 256) * Math.PI * 2 * 11) * 0.35;
  for (let y = 0; y < 256; y++) {
    for (let x = 0; x < 256; x++) {
      const dx = (h(x + 1, y) - h(x - 1, y)) * 2.2, dy = (h(x, y + 1) - h(x, y - 1)) * 2.2;
      const l = Math.hypot(dx, dy, 1);
      img.data.set([128 - (dx / l) * 127, 128 + (dy / l) * 127, 128 + (1 / l) * 127, 255], (y * 256 + x) * 4);
    }
  }
  g.putImageData(img, 0, 0);
  const n = toTexture(c, { srgb: false });
  return new THREE.MeshStandardMaterial({ color, roughness: 0.07, metalness: 0.35, normalMap: n, normalScale: new THREE.Vector2(0.55, 0.55) });
}

function water(ctx, mat, x0, z0, x1, z1, y, tile = 16) {
  const g = new THREE.PlaneGeometry(x1 - x0, z1 - z0);
  const uv = g.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) * (x1 - x0)) / tile, (uv.getY(i) * (z1 - z0)) / tile);
  g.rotateX(-HALF);
  const m = new THREE.Mesh(g, mat);
  m.position.set((x0 + x1) / 2, y, (z0 + z1) / 2);
  m.receiveShadow = true;
  ctx.scene.add(m);
  return m;
}

function monas(ctx) {
  const { B, M, R, col } = ctx;
  const a = blockRect(2, 2), b = blockRect(3, 3);
  const r = { x0: a.x0, z0: a.z0, x1: b.x1, z1: b.z1 };
  pavement(ctx, r);
  const cx = 0, cz = -80;
  slab(ctx, M.grass, r.x0 + 5, r.z0 + 5, r.x1 - 5, r.z1 - 5, WALK + 0.012, 6);
  slab(ctx, M.paving, cx - 8, r.z0, cx + 8, r.z1, WALK + 0.022, 4, 0xe7ddcf);
  slab(ctx, M.paving, r.x0, cz - 8, r.x1, cz + 8, WALK + 0.026, 4, 0xe7ddcf);
  slab(ctx, M.paving, cx - 50, cz - 50, cx + 50, cz + 50, WALK + 0.034, 4, 0xf2ead9);
  for (const s of [-1, 1]) {
    for (const t of [-1, 1]) {
      for (let k = 0; k < 14; k++) B.add(G.box(), M.paving, matrix(cx + s * (48 + k * 6), WALK + 0.03, cz + t * (48 + k * 3.6), Math.atan2(s * 6, t * 3.6), 5, 0.02, 7.4), { color: 0xe7ddcf, shadow: false });
    }
  }
  const stone = 0xf1ece0;
  // Stepped plaza, bowl ("cawan"), shaft, deck and the golden flame.
  B.block(M.plaster, cx, WALK, cz, 46, 1.4, 46, { color: 0xd9d2c2 });
  B.block(M.plaster, cx, WALK + 1.4, cz, 40, 1.4, 40, { color: stone });
  for (let k = 0; k < 7; k++) B.block(M.plaster, cx, WALK, cz + 23 + (6 - k) * 0.55 + 0.3, 12, 0.4 * (k + 1), 0.55, { color: 0xbfb7a6 });
  const sq = (rt, rb, h, y, color = stone, mat = M.flood) => {
    const g = new THREE.CylinderGeometry(rt * Math.SQRT1_2, rb * Math.SQRT1_2, h, 4, 1).toNonIndexed();
    g.rotateY(Math.PI / 4);
    g.computeVertexNormals();
    B.add(g, mat, matrix(cx, y + h / 2, cz), { color });
    g.dispose();
  };
  sq(17, 19, 9, 2.9);
  sq(44, 19, 5, 11.9);
  sq(45, 45, 2.2, 16.9, 0xe5dfd0);
  for (let i = -20; i <= 20; i += 4) {
    for (const s of [-1, 1]) {
      B.add(G.box(), M.plaster, matrix(cx + i, 19.7, cz + s * 22, 0, 0.5, 1.2, 0.5), { color: stone });
      B.add(G.box(), M.plaster, matrix(cx + s * 22, 19.7, cz + i, 0, 0.5, 1.2, 0.5), { color: stone });
    }
  }
  sq(8.4, 13, 9, 19.1);
  sq(6, 8.4, 87, 28.1);
  sq(12, 7, 3, 115.1);
  sq(12.6, 12.6, 0.8, 118.1, 0xd6cfbd);
  B.add(G.cyl(3.4, 2.6, 2.2, 16), M.gold, matrix(cx, 120, cz), { color: 0xffc233 });
  const flame = [[0, 0, 0, 2.9], [0.9, 2.4, 0.4, 2.2], [-0.8, 3.2, -0.5, 2], [0.2, 5, 0.2, 1.9], [-0.4, 7, 0.3, 1.3], [0.3, 8.6, -0.1, 0.9]];
  for (const [fx, fy, fz, fr] of flame) B.add(G.sphere(1, 12, 9), M.gold, matrix(cx + fx, 122 + fy, cz + fz, fy, fr, fr * 1.35, fr), { color: 0xffbc2b });
  B.add(G.cone(0.8, 3.4, 8), M.gold, matrix(cx, 132, cz), { color: 0xffcf4a });
  col.rect(cx, cz, 46, 46, 30);

  for (let i = 0; i < 420; i++) {
    const x = R.range(r.x0 + 7, r.x1 - 7), z = R.range(r.z0 + 7, r.z1 - 7);
    const dx = Math.abs(x - cx), dz = Math.abs(z - cz);
    if ((dx < 58 && dz < 58) || dx < 13 || dz < 13 || Math.abs(dz - dx * 0.6) < 10) continue;
    R() < 0.82 ? P.tree(ctx, x, z, R.range(0.9, 1.35), WALK) : P.palm(ctx, x, z, R.range(7, 10), WALK);
  }
  for (const s of [-1, 1]) {
    for (let z = r.z0 + 12; z < r.z1 - 6; z += 17) if (Math.abs(z - cz) > 52) P.lamp(ctx, cx + s * 9.5, z, -s * HALF, WALK, 5.5);
    for (let k = 0; k < 4; k++) P.palm(ctx, cx + s * 38, cz - 30 + k * 20, 9, WALK);
  }
  P.ondel(ctx, cx - 7, cz + 40, true, WALK);
  P.ondel(ctx, cx + 7, cz + 40, false, WALK);
  P.cart(ctx, cx + 30, cz + 44, 0, 'kerak', WALK);
  P.cart(ctx, cx - 30, cz + 44, 0, 'doger', WALK);
  ctx.interact.push({ x: cx, z: cz + 29, r: 5, type: 'monas', label: 'Naik ke Puncak Monas (Rp 8.000)' });
}

function roundabout(ctx) {
  const { B, M, col, scene } = ctx;
  const { x, z } = ROUNDABOUT;
  const disc = new THREE.CircleGeometry(37, 64);
  const uv = disc.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 7.4, uv.getY(i) * 7.4);
  B.add(disc, M.asphalt, matrix(x, 0.155, z, 0, 1, 1, 1, -HALF), { shadow: false });
  disc.dispose();
  for (const [r0, r1, color] of [[36.2, 36.5, 0xe9e6da], [26.3, 26.5, 0xbab7ad]]) {
    const ring = new THREE.RingGeometry(r0, r1, 72);
    B.add(ring, M.mark, matrix(x, 0.165, z, 0, 1, 1, 1, -HALF), { color, shadow: false });
    ring.dispose();
  }
  B.add(G.cyl(17, 17.5, 0.9, 48), M.plaster, matrix(x, 0.45, z), { color: 0xd8d0bc });
  ctx.waters.push(water(ctx, ctx.waterMat, x - 11, z - 11, x + 11, z + 11, 0.92, 6));
  B.add(G.torus(16, 0.55, 8, 64), M.plaster, matrix(x, 0.95, z, 0, 1, 1, 1, HALF), { color: 0xf1ece0 });
  for (let i = 0; i < 40; i++) {
    const a = (i / 40) * Math.PI * 2;
    P.bush(ctx, x + Math.cos(a) * 14, z + Math.sin(a) * 14, 0.9, 1.2);
  }
  // Original monument: a slender column carrying a golden jasmine blossom.
  B.add(G.cyl(1.1, 2.4, 20, 8), M.flood, matrix(x, 10.9, z), { color: 0xf5f0e4 });
  B.add(G.torus(2.6, 0.18, 8, 40), M.glow, matrix(x, 1.5, z, 0, 1, 1, 1, HALF), { color: 0xffd27a, shadow: false });
  B.add(G.torus(16.6, 0.14, 6, 90), M.glow, matrix(x, 0.95, z, 0, 1, 1, 1, HALF), { color: 0x66c8ff, shadow: false });
  for (let k = 0; k < 4; k++) B.add(G.torus(2.1 - k * 0.3, 0.14, 8, 32), M.gold, matrix(x, 4 + k * 4.5, z, 0, 1, 1, 1, HALF), { color: 0xffc83d });
  for (const [count, tilt, len, y] of [[8, 1.15, 4.6, 21.4], [6, 0.6, 4, 22.2], [3, 0.18, 3.2, 22.6]]) {
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2 + tilt;
      const off = Math.sin(tilt) * len * 0.5;
      B.add(G.sphere(1, 12, 10), M.gold, matrix(x + Math.sin(a) * off, y + Math.cos(tilt) * len * 0.45, z + Math.cos(a) * off, a, 1.1, len / 2, 0.3, tilt), { color: 0xffe39a });
    }
  }
  B.add(G.sphere(0.9, 14, 10), M.glow, matrix(x, 23.6, z), { color: 0xfff0b0, shadow: false });
  for (const [w, d] of [[34, 14], [14, 34], [27, 27]]) col.rect(x, z, w, d, 3);

  // Fountain jets.
  const N = 900;
  const pos = new Float32Array(N * 3), seed = [];
  for (let i = 0; i < N; i++) {
    const jet = i % 18;
    const a = (jet / 18) * Math.PI * 2;
    seed.push([a, Math.floor(i / 18) / (N / 18) + Math.random() * 0.03]);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const jets = new THREE.Points(g, new THREE.PointsMaterial({ color: 0xdff4ff, size: 0.45, transparent: true, opacity: 0.75, depthWrite: false, map: ctx.dot }));
  jets.position.set(x, 0, z);
  jets.frustumCulled = false;
  scene.add(jets);
  ctx.updaters.push((t) => {
    for (let i = 0; i < N; i++) {
      const [a, p] = seed[i];
      const u = (p + t * 0.55) % 1;
      const rad = 9.5 - u * 6;
      pos[i * 3] = Math.cos(a) * rad;
      pos[i * 3 + 1] = 0.9 + 4 * u * (1 - u) * 6.5;
      pos[i * 3 + 2] = Math.sin(a) * rad;
    }
    g.attributes.position.needsUpdate = true;
  });
}

function mosque(ctx) {
  const { B, M, R, col } = ctx;
  const r = blockRect(4, 2);
  const cx = (r.x0 + r.x1) / 2 + 12, cz = (r.z0 + r.z1) / 2;
  slab(ctx, M.paving, r.x0 + 3, r.z0 + 3, r.x1 - 3, r.z1 - 3, WALK + 0.012, 4, 0xf0ebe0);
  const white = 0xf4f2ec;
  B.block(M.plaster, cx, WALK, cz, 66, 3, 66, { color: 0xcfc9bb });
  B.block(M.plaster, cx, WALK + 3, cz, 56, 16, 56, { color: 0x8d9aa0 });
  for (let i = -30; i <= 30; i += 4) {
    for (const s of [-1, 1]) {
      B.block(M.plaster, cx + i, WALK + 3, cz + s * 30, 1, 17, 2.4, { color: white });
      B.block(M.plaster, cx + s * 30, WALK + 3, cz + i, 2.4, 17, 1, { color: white });
    }
  }
  for (let y = 8; y < 19; y += 5) B.block(M.plaster, cx, y, cz, 60, 0.5, 60, { color: white });
  B.block(M.plaster, cx, WALK + 19.8, cz, 64, 2.4, 64, { color: white });
  B.add(G.cyl(18.5, 18.5, 5, 40), M.plaster, matrix(cx, 24.8, cz), { color: white });
  B.add(G.dome(18, 40, 16), M.metal, matrix(cx, 27.2, cz, 0, 1, 0.92, 1), { color: 0xf1f5f9 });
  const finial = (x, y, z, s) => {
    B.add(G.cyl(0.2, 0.3, 3, 8), M.metal, matrix(x, y + 1.5 * s, z, 0, s, s, s), { color: 0xd1d5db });
    B.add(G.torus(1.2, 0.18, 6, 20), M.metal, matrix(x, y + 4 * s, z, 0, s, s, s), { color: 0xe5e7eb });
  };
  finial(cx, 43.5, cz, 1.4);
  for (const [sx, sz] of [[-1, -1], [-1, 1], [1, -1], [1, 1]]) B.add(G.dome(4, 20, 8), M.metal, matrix(cx + sx * 24, 22.4, cz + sz * 24), { color: 0xe5e7eb });
  col.rect(cx, cz, 66, 66, 40);
  // The single tall minaret.
  const mx = r.x0 + 17, mz = r.z0 + 20;
  B.add(G.cyl(2.3, 3.2, 62, 12), M.plaster, matrix(mx, 31, mz), { color: white });
  for (let y = 6; y < 58; y += 6) B.add(G.torus(2.9 - y * 0.011, 0.16, 6, 24), M.metal, matrix(mx, y, mz, 0, 1, 1, 1, HALF), { color: 0xb8c0c6 });
  B.add(G.cyl(4.4, 2.6, 4, 20), M.plaster, matrix(mx, 63.5, mz), { color: white });
  B.add(G.cyl(1.6, 1.6, 7, 12), M.plaster, matrix(mx, 69, mz), { color: white });
  B.add(G.cone(2.2, 15, 12), M.metal, matrix(mx, 80, mz), { color: 0xe5e7eb });
  finial(mx, 87, mz, 0.7);
  col.rect(mx, mz, 7, 7, 80);
  for (let i = 0; i < 26; i++) {
    const x = R.range(r.x0 + 6, r.x0 + 40), z = R.range(r.z0 + 6, r.z1 - 6);
    if (Math.hypot(x - mx, z - mz) > 8 && Math.hypot(x - 172, z + 130) > 9) P.palm(ctx, x, z, R.range(7, 10), WALK);
  }
}

function cathedral(ctx) {
  const { B, M, R, col } = ctx;
  const r = blockRect(4, 3);
  const cx = (r.x0 + r.x1) / 2, cz = (r.z0 + r.z1) / 2;
  slab(ctx, M.grass, r.x0 + 3, r.z0 + 3, r.x1 - 3, r.z1 - 3, WALK + 0.012, 6);
  slab(ctx, M.paving, r.x0 + 3, cz - 26, cx + 44, cz + 26, WALK + 0.022, 4, 0xe9e0d0);
  const stone = 0xd9b99a, ivory = 0xf2eee2;
  B.block(M.plaster, cx + 6, WALK, cz, 62, 17, 22, { color: stone, tile: [6, 6] });
  B.block(M.plaster, cx + 12, WALK, cz, 16, 17, 40, { color: stone });
  for (const [x, z, ry, len] of [[cx + 6, cz, 0, 63], [cx + 12, cz, HALF, 41]]) {
    const g = P.gableGeometry(len, 10, ry ? 17 : 23);
    B.add(g, M.tile, matrix(x, WALK + 17, z, ry), { color: 0x8a4b3a });
    g.dispose();
  }
  const arch = (x, y, z, w, h, ry) => {
    B.add(G.box(), M.glossy, matrix(x, y + h / 2, z, ry, w, h, 0.25), { color: 0x2a3550 });
    B.add(G.cyl(w / 2, w / 2, 0.25, 3), M.glossy, matrix(x, y + h + w * 0.25, z, ry, 1, 1, 1, -HALF), { color: 0x2a3550 });
    for (const s of [-1, 1]) B.add(G.box(), M.plaster, matrix(x + s * Math.cos(ry) * (w / 2 + 0.2), y + h / 2, z - s * Math.sin(ry) * (w / 2 + 0.2), ry, 0.4, h, 0.6), { color: ivory });
  };
  for (let x = cx - 18; x <= cx + 34; x += 7.5) {
    for (const s of [-1, 1]) {
      if (Math.abs(x - cx - 12) > 8) arch(x, 4, cz + s * 11.1, 2.4, 7, 0);
      B.block(M.plaster, x + 3.7, WALK, cz + s * 11.8, 1.1, 15, 1.8, { color: ivory });
    }
  }
  const spire = (x, z, base, baseH, spireH) => {
    B.block(M.plaster, x, WALK, z, base, baseH, base, { color: stone, tile: [5, 5] });
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      B.block(M.plaster, x + (sx * base) / 2, WALK, z + (sz * base) / 2, 1.2, baseH + 2, 1.2, { color: ivory });
      B.add(G.cone(0.8, 4, 4), M.plaster, matrix(x + (sx * base) / 2, baseH + 4, z + (sz * base) / 2), { color: ivory });
    }
    // Open ironwork spire: eight ribs and rings.
    const rad = base * 0.46;
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const lean = Math.atan(rad / spireH);
      B.add(G.cyl(0.09, 0.16, 1, 5), M.metal, matrix(x + (Math.cos(a) * rad) / 2, baseH + spireH / 2, z + (Math.sin(a) * rad) / 2, 0, 1, Math.hypot(rad, spireH), 1, -Math.sin(a) * lean, Math.cos(a) * lean), { color: ivory });
    }
    for (let k = 0; k < 7; k++) {
      const t = k / 7;
      B.add(G.torus(1, 0.035, 5, 8), M.metal, matrix(x, baseH + t * spireH, z, 0, rad * (1 - t) + 0.05, rad * (1 - t) + 0.05, 1.6, HALF), { color: ivory });
    }
    B.add(G.cone(rad * 0.55, spireH * 0.9, 8), M.plaster, matrix(x, baseH + spireH * 0.46, z), { color: 0x8f969c });
    B.block(M.metal, x, baseH + spireH, z, 0.25, 3, 0.25, { color: 0xd4af37 });
    B.block(M.metal, x, baseH + spireH + 2, z, 0.25, 0.25, 1.4, { color: 0xd4af37 });
    col.rect(x, z, base + 1, base + 1, baseH + spireH);
  };
  spire(cx - 28, cz - 9, 8.5, 26, 34);
  spire(cx - 28, cz + 9, 8.5, 26, 34);
  spire(cx + 36, cz, 6.5, 24, 22);
  B.block(M.plaster, cx - 27, WALK, cz, 5, 22, 10, { color: stone });
  B.add(G.torus(3, 0.4, 8, 32), M.plaster, matrix(cx - 30, 15, cz, HALF), { color: ivory });
  B.add(G.cyl(2.8, 2.8, 0.2, 32), M.glow, matrix(cx - 29.8, 15, cz, HALF, 1, 1, 1, HALF), { color: 0x6fa8dc, shadow: false });
  arch(cx - 29.7, 0.4, cz, 3.6, 5.5, HALF);
  col.rect(cx + 5, cz, 66, 23, 27);
  col.rect(cx + 12, cz, 16, 41, 27);
  for (let i = 0; i < 40; i++) {
    const x = R.range(r.x0 + 6, r.x1 - 6), z = R.range(r.z0 + 6, r.z1 - 6);
    if (Math.abs(z - cz) > 27) P.tree(ctx, x, z, R.range(0.9, 1.3), WALK);
  }
}

function fatahillah(ctx) {
  const { B, M, R, col } = ctx;
  const a = blockRect(2, 0), b = blockRect(3, 0);
  const r = { x0: a.x0, z0: a.z0, x1: b.x1, z1: b.z1 };
  pavement(ctx, r);
  slab(ctx, M.paving, r.x0 + 4, r.z0 + 4, r.x1 - 4, r.z1 - 4, WALK + 0.012, 2.2, 0xd8c7ae);
  const white = 0xfaf6ea, mz = r.z1 - 20;
  const block = (x, w, h, d, z = mz) => {
    B.block(M.old, x, WALK, z, w, h, d, { color: white, tile: [12, 6.6], whole: true });
    B.block(M.plaster, x, WALK + h, z, w + 1.2, 0.6, d + 1.2, { color: 0xe8e0cc });
    const roof = P.hipGeometry(w + 1.2, 5.2, d + 1.2, 0.72);
    B.add(roof, M.tile, matrix(x, WALK + h + 0.6, z), { color: 0xa4533a });
    roof.dispose();
    col.rect(x, z, w, d, h);
  };
  block(0, 34, 13.2, 20);
  block(-38, 42, 11, 15);
  block(38, 42, 11, 15);
  const g = P.gableGeometry(5, 4, 14);
  B.add(g, M.plaster, matrix(0, WALK + 13.8, mz - 9, HALF), { color: white });
  g.dispose();
  for (const x of [-5.4, -1.9, 1.9, 5.4]) B.add(G.cyl(0.45, 0.55, 7, 14), M.plaster, matrix(x, 3.6, mz - 11), { color: white });
  B.block(M.plaster, 0, 7.1, mz - 11, 13, 1.1, 2.2, { color: white });
  B.block(M.plaster, 0, WALK, mz - 10.2, 3.4, 5, 0.4, { color: 0x3b2a1d });
  // Cupola with a weather vane.
  B.add(G.cyl(3.4, 3.4, 4.6, 8), M.plaster, matrix(0, 21.3, mz), { color: white });
  for (let i = 0; i < 8; i++) {
    const an = (i / 8) * Math.PI * 2 + Math.PI / 8;
    B.add(G.box(), M.glossy, matrix(Math.sin(an) * 3.18, 21.3, mz + Math.cos(an) * 3.18, an, 1.3, 2.8, 0.1), { color: 0x24323a });
  }
  B.add(G.dome(3.8, 8, 8), M.zinc, matrix(0, 23.6, mz), { color: 0x6c7f74 });
  B.add(G.cyl(0.12, 0.12, 4.5, 6), M.metal, matrix(0, 29, mz), { color: 0x333333 });
  B.add(G.box(), M.gold, matrix(0.8, 30.5, mz, 0, 1.6, 0.7, 0.06), { color: 0xffc83d });
  // Bright rental bicycles with sun hats.
  const hats = [0xec4899, 0x22c55e, 0x3b82f6, 0xf59e0b, 0xa855f7, 0xef4444];
  for (let i = 0; i < 12; i++) {
    const x = -52 + i * 4.3 + (i > 5 ? 56 : 0), z = r.z0 + 40;
    const color = hats[i % 6];
    for (const o of [-0.55, 0.55]) B.add(G.torus(0.36, 0.035, 6, 20), M.metal, matrix(x, 0.55, z + o, HALF), { color: 0x222222 });
    B.add(G.box(), M.glossy, matrix(x, 0.85, z, 0, 0.07, 0.07, 1.1), { color });
    B.add(G.box(), M.glossy, matrix(x, 0.72, z - 0.15, 0, 0.07, 0.07, 0.9, 0.5), { color });
    B.add(G.box(), M.plain, matrix(x, 1.02, z - 0.35, 0, 0.18, 0.09, 0.32), { color: 0x3b2a1d });
    B.add(G.box(), M.metal, matrix(x, 1.13, z + 0.42, 0, 0.55, 0.05, 0.05), { color: 0x555555 });
    B.add(G.sphere(0.2, 10, 8), M.plain, matrix(x, 1.12, z - 0.35, 0, 1.3, 0.55, 1.3), { color });
  }
  // Old cannon.
  B.add(G.cyl(0.32, 0.45, 3.6, 14), M.metal, matrix(-30, 0.95, r.z0 + 62, HALF, 1, 1, 1, HALF), { color: 0x3d4b3f });
  for (const s of [-1, 1]) B.block(M.plaster, -30 + s * 0.9, WALK, r.z0 + 62, 0.6, 0.55, 1.1, { color: 0x8d8578 });
  col.rect(-30, r.z0 + 62, 4, 1.4, 1.2);
  for (const x of [r.x0 + 11, r.x1 - 11]) for (let z = r.z0 + 16; z < r.z1 - 14; z += 14) P.tree(ctx, x, z, 1.1, WALK);
  for (const x of [-70, -20, 20, 70]) P.lamp(ctx, x, r.z0 + 30, 0, WALK, 5);
  P.tent(ctx, 66, r.z0 + 70, -HALF, WALK, 'KOPI PELATARAN KOTA');
  P.cart(ctx, -68, r.z0 + 70, HALF, 'doger', WALK);
  P.cart(ctx, -68, r.z0 + 52, HALF, 'kerak', WALK);
  P.ondel(ctx, 52, r.z0 + 90, true, WALK, Math.PI);
  P.ondel(ctx, 56, r.z0 + 90, false, WALK, Math.PI);
  for (let i = 0; i < 6; i++) B.add(G.sphere(0.45, 8, 6), M.plaster, matrix(R.range(-50, 50), 0.4, r.z0 + 12, 0), { color: 0x9a948a });
  // Parasols, portrait painters and stalls across the square.
  const shades = [0xef4444, 0x3b82f6, 0xfacc15, 0x22c55e, 0xf97316, 0xa855f7];
  for (let i = 0; i < 16; i++) {
    const x = -84 + (i % 8) * 24 + R.range(-4, 4), z = r.z0 + (i < 8 ? 56 : 82) + R.range(-4, 4);
    if (Math.abs(x + 30) < 6 || Math.abs(x - 10) < 7) continue;
    B.add(G.cyl(0.04, 0.04, 2.4, 6), M.metal, matrix(x, 1.3, z), { color: 0x777777 });
    B.add(G.cone(1.5, 0.6, 10), M.plain, matrix(x, 2.7, z), { color: shades[i % 6] });
    B.block(M.plain, x + 0.7, WALK, z, 0.9, 0.7, 0.6, { color: 0x8b6b4a });
    B.add(G.box(), M.plain, matrix(x - 0.9, 0.75, z, 0.4, 0.7, 0.9, 0.06, -0.15), { color: 0xf8fafc });
    col.rect(x + 0.7, z, 0.9, 0.6, 1);
  }
  for (const x of [-62, -30, 30, 62]) {
    B.block(M.plaster, x, WALK, r.z0 + 26, 9, 0.55, 2.2, { color: 0xb8ad98 });
    for (const dx of [-3, 0, 3]) P.bush(ctx, x + dx, r.z0 + 26, WALK + 0.5, 1.1);
    col.rect(x, r.z0 + 26, 9, 2.2, 1);
    P.lamp(ctx, x + 6, r.z0 + 70, -HALF, WALK, 4.5);
  }
}

function glodokGate(ctx) {
  const { B, M, col } = ctx;
  const x = -160, z = -318;
  for (const s of [-1, 1]) {
    B.add(G.cyl(0.55, 0.65, 8, 16), M.glossy, matrix(x + s * 8.6, 4, z), { color: 0xb91c1c });
    B.block(M.plaster, x + s * 8.6, 0, z, 1.8, 1, 1.8, { color: 0x9ca3af });
    B.add(G.torus(0.62, 0.1, 6, 20), M.gold, matrix(x + s * 8.6, 6.8, z, 0, 1, 1, 1, HALF), { color: 0xffc83d });
    col.rect(x + s * 8.6, z, 1.8, 1.8, 8);
  }
  B.block(M.glossy, x, 7.4, z, 19, 1.9, 0.7, { color: 0xb91c1c });
  B.block(M.glossy, x, 6.6, z, 18, 0.35, 0.5, { color: 0x14532d });
  for (const s of [-1, 1]) P.sign(ctx, 'SELAMAT DATANG DI GLODOK', x, 8.35, z + s * 0.37, s > 0 ? 0 : Math.PI, 13, 1.6, true);
  const roof = P.hipGeometry(21, 1.9, 3.4, 0.78);
  B.add(roof, M.tile, matrix(x, 9.3, z), { color: 0x1f7a5a });
  roof.dispose();
  const top = P.hipGeometry(10, 1.5, 2.4, 0.7);
  B.add(top, M.tile, matrix(x, 11.2, z), { color: 0x1f7a5a });
  top.dispose();
  for (const s of [-1, 1]) B.add(G.cone(0.3, 1.6, 6), M.gold, matrix(x + s * 9.6, 10.1, z, 0, 1, 1, 1, 0, -s * 0.9), { color: 0xffc83d });
  for (let lx = -6; lx <= 6; lx += 3) B.add(G.sphere(0.4, 10, 8), M.glow, matrix(x + lx, 5.9, z, 0, 1, 1.2, 1), { color: 0xff2a2a, shadow: false });
}

function stadium(ctx) {
  const { B, M, R, col } = ctx;
  const a = blockRect(1, 7), b = blockRect(2, 7);
  const r = { x0: a.x0, z0: a.z0, x1: b.x1, z1: b.z1 };
  pavement(ctx, r);
  const cx = (r.x0 + r.x1) / 2, cz = (r.z0 + r.z1) / 2 + 3, sx = 1.45, rad = 58;
  const lathe = (pts, mat, color) => {
    const g = new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), 72);
    B.add(g, mat, matrix(cx, WALK, cz, 0, sx, 1, 1), { color });
    g.dispose();
  };
  lathe([[rad, 0], [rad + 3, 17]], M.plaster, 0xd7d3ca);
  lathe([[rad - 3, 17], [rad - 22, 2], [rad - 23, 0]], M.plaster, 0xc0392b);
  lathe([[rad - 24, 17.5], [rad + 7, 21], [rad + 7, 20], [rad - 24, 16.7]], M.zinc, 0xe8edf0);
  const pitch = new THREE.CircleGeometry(rad - 23, 48);
  B.add(pitch, M.grass, matrix(cx, WALK + 0.05, cz, 0, sx, 1, 1, -HALF), { color: 0xffffff, shadow: false });
  pitch.dispose();
  for (let i = 0; i < 48; i++) {
    const an = (i / 48) * Math.PI * 2;
    const x = cx + Math.cos(an) * (rad + 3.5) * sx, z = cz + Math.sin(an) * (rad + 3.5);
    B.block(M.plaster, x, WALK, z, 1.4, 20, 1.4, { color: 0xf1ede4 });
  }
  for (let i = 0; i < 40; i++) {
    const an = (i / 40) * Math.PI * 2;
    col.rect(cx + Math.cos(an) * (rad + 1) * sx, cz + Math.sin(an) * (rad + 1), 13, 9, 20);
  }
  for (const [px, pz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
    const x = cx + px * 98, z = cz + pz * 57;
    B.add(G.cyl(0.5, 0.9, 34, 8), M.metal, matrix(x, 17, z), { color: 0x9ca3af });
    B.add(G.box(), M.glow, matrix(x, 35, z, Math.atan2(cx - x, cz - z), 7, 3.4, 0.6), { color: 0xeaf4ff, shadow: false });
    col.rect(x, z, 2, 2, 34);
  }
  P.sign(ctx, 'GELORA SENAYAN', cx, 14, cz - rad - 3.3, Math.PI, 26, 3.4, true);
  for (let x = r.x0 + 10; x < r.x1 - 8; x += 16) if (Math.abs(x - -160) > 12) P.palm(ctx, x, r.z0 + 5, R.range(7, 9), WALK);
}

function pinisi(ctx, x, z, ry, s) {
  const { B, M, R } = ctx;
  const c = Math.cos(ry), sn = Math.sin(ry);
  const at = (lx, ly, lz) => [x + (lx * c + lz * sn) * s, ly * s, z + (-lx * sn + lz * c) * s];
  const shape = new THREE.Shape();
  shape.moveTo(-13, 3.4);
  shape.quadraticCurveTo(-10, -0.2, -5, 0);
  shape.lineTo(6, 0);
  shape.quadraticCurveTo(12, 0.6, 16, 4.6);
  shape.lineTo(10, 3);
  shape.quadraticCurveTo(0, 2.1, -13, 3.4);
  const hull = new THREE.ExtrudeGeometry(shape, { depth: 6, bevelEnabled: true, bevelSize: 0.6, bevelThickness: 0.6, bevelSegments: 2 });
  hull.translate(0, 0, -3);
  hull.rotateY(-HALF);
  B.add(hull, M.plain, matrix(x, -0.5 * s, z, ry, s, s, s), { color: R.pick([0xf1f5f9, 0x1e3a8a, 0x7c2d12, 0x0f766e]) });
  hull.dispose();
  B.add(G.box(), M.plain, matrix(...at(0, 2.5, -2), ry, 6.8 * s, 0.35 * s, 18 * s), { color: R.pick([0xb91c1c, 0x047857, 0x1d4ed8]) });
  B.add(G.box(), M.plain, matrix(...at(0, 4, -8), ry, 4.6 * s, 2.4 * s, 5 * s), { color: 0xe9e2d0 });
  for (const [mz, h] of [[4, 17], [-3, 14]]) {
    B.add(G.cyl(0.18, 0.28, 1, 8), M.plain, matrix(...at(0, h / 2 + 2, mz), ry, s, h * s, s), { color: 0x6b4a2b });
    const sail = new THREE.BufferGeometry();
    sail.setAttribute('position', new THREE.Float32BufferAttribute([0, h, 0, 0, 4, 0, 0.4, 5, -6, 0, h, 0, 0.4, 5, -6, 0, 4, 0], 3));
    sail.setAttribute('uv', new THREE.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 1, 0, 0, 0], 2));
    sail.computeVertexNormals();
    B.add(sail, M.plain, matrix(...at(0, 1.5, mz), ry, s, s, s), { color: 0xf3ead6 });
    sail.dispose();
  }
  B.add(G.cyl(0.1, 0.16, 11, 6), M.plain, matrix(...at(0, 5.5, 17), ry, s, s, s, 1.2), { color: 0x6b4a2b });
}

function edgesOfTown(ctx) {
  const { B, M, R, col, scene } = ctx;
  const sea = waterMaterial(0x2c5f6a);
  ctx.waters.push(water(ctx, sea, -1200, -1500, 1200, -601, 0.02, 24));
  ctx.waters.push(water(ctx, ctx.waterMat, 497, -601, 540, 1000, 0.03, 12));
  // Harbour quay and schooners.
  slab(ctx, M.paving, -493, -601, 493, -567, 0.05, 4, 0xbfb6a6);
  for (let x = -460; x < 470; x += 14) B.add(G.cyl(0.35, 0.45, 0.7, 10), M.metal, matrix(x, 0.4, -598.5), { color: 0x3f3f46 });
  B.block(M.plaster, 0, 0, -601, 990, 0.45, 1.2, { color: 0x8d877c });
  for (let i = 0; i < 11; i++) {
    const x = -420 + i * 78 + R.range(-12, 12);
    pinisi(ctx, x, -624 - R.range(0, 8), R.range(-0.25, 0.25) + (R() < 0.5 ? 0 : Math.PI), R.range(0.85, 1.15));
  }
  for (let x = -440; x < 450; x += 34) if (Math.abs(x + 80) > 25) B.block(M.plain, x, 0.05, -582, R.range(3, 6), R.range(1, 2.6), 2.4, { color: R.pick([0xb45309, 0x1d4ed8, 0x9f1239, 0x4d7c0f]) });
  // Riverbank.
  B.block(M.plaster, 496.5, 0, 66, 1, 0.9, 1334, { color: 0x9a948a });
  B.block(M.plaster, 541, 0, 66, 1, 1.4, 1334, { color: 0x8a847a });
  for (let z = -550; z < 720; z += 19) if (R() < 0.7) P.banana(ctx, 493, z + R.range(-5, 5));
  // Walls at the limits of the playable area.
  col.add(-500, -604, 500, -600, 8);
  col.add(494, -610, 500, 740, 8);
  col.add(-500, -610, -494, 740, 8);
  col.add(-500, 734, 500, 740, 8);
  // Houses just beyond the west and south edges.
  for (let z = -540; z < 720; z += 11) house(ctx, -501, z, HALF, R.range(7, 10), 9);
  for (let x = -480; x < 480; x += 11) house(ctx, x, 741, Math.PI, R.range(7, 10), 9);
  // Distant skyline.
  const skyline = (x0, x1, z0, z1, n, hmin, hmax) => {
    for (let i = 0; i < n; i++) {
      const h = R.range(hmin, hmax) * (R() < 0.12 ? 1.9 : 1);
      const w = R.range(18, 40);
      B.block(R.pick([M.glassBlue, M.office, M.glassGreen, M.office, M.glassBronze]), R.range(x0, x1), 0, R.range(z0, z1), w, h, R.range(18, 34), { tile: [16, 16], color: 0xd8dde2, whole: true, shadow: false });
    }
  };
  skyline(-900, -540, -500, 1000, 90, 14, 70);
  skyline(570, 900, -500, 1000, 90, 14, 80);
  skyline(-500, 500, 780, 1060, 80, 20, 95);
  for (let i = 0; i < 260; i++) {
    const side = i % 3;
    const x = side === 0 ? R.range(-640, -515) : side === 1 ? R.range(545, 640) : R.range(-500, 500);
    const z = side === 2 ? R.range(750, 830) : R.range(-590, 800);
    P.tree(ctx, x, z, R.range(1, 1.8));
  }
}

function mrt(ctx) {
  const { B, M, col, scene } = ctx;
  const z = 400, deck = 11.5;
  for (let x = -480; x <= 480; x += 30) {
    if (X_ROADS.some((rx) => Math.abs(x - rx) < 14)) continue;
    B.add(G.cyl(0.75, 0.9, deck, 12), M.plaster, matrix(x, deck / 2, z), { color: 0xc9c6bf });
    B.block(M.plaster, x, deck - 1.2, z, 1.8, 1.2, 8, { color: 0xc9c6bf });
    col.rect(x, z, 1.7, 1.7, deck);
  }
  for (let x = -495; x < 495; x += 45) {
    B.block(M.plaster, x + 22.5, deck, z, 45, 1.1, 9, { color: 0xbdbab2 });
    for (const s of [-1, 1]) {
      B.block(M.plaster, x + 22.5, deck + 1.1, z + s * 4.3, 45, 0.9, 0.35, { color: 0xd6d3cb });
      B.block(M.metal, x + 22.5, deck + 1.1, z + s * 1.1, 45, 0.14, 0.14, { color: 0x666666 });
    }
  }
  for (const sx of [-240, 240]) {
    B.block(M.glassBlue, sx, deck + 1.1, z - 5.6, 36, 4, 1, { tile: [12, 14], color: 0xffffff });
    B.block(M.metal, sx, deck + 5.6, z, 40, 0.4, 14, { color: 0xc7d2da });
    for (let k = -18; k <= 18; k += 9) B.block(M.metal, sx + k, deck + 1.1, z + 5.4, 0.3, 4.5, 0.3, { color: 0x9aa4ad });
    P.sign(ctx, 'STASIUN MRT', sx, deck + 4.6, z + 6.2, 0, 14, 1.8, true);
  }
  const train = new THREE.Group();
  const mat = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.35, metalness: 0.5, ...o });
  const body = mat(0xe5e9ee), stripe = mat(0x1d4ed8), glass = mat(0x0f172a, { roughness: 0.1, emissive: 0x9fc4ff, emissiveIntensity: 0.2 });
  for (let i = 0; i < 4; i++) {
    const car = new THREE.Group();
    const add = (g, m, y, w = 1) => {
      const mesh = new THREE.Mesh(g, m);
      mesh.position.y = y;
      mesh.castShadow = true;
      car.add(mesh);
    };
    add(G.rbox(17, 3.2, 3, 0.55), body, 1.9);
    add(G.rbox(16, 1.15, 3.06, 0.1), glass, 2.35);
    add(G.rbox(17.06, 0.35, 3.08, 0.08), stripe, 1.2);
    car.position.x = i * 17.8;
    train.add(car);
  }
  train.position.set(-600, deck + 1.2, z);
  scene.add(train);
  ctx.train = train;
  ctx.updaters.push((t) => {
    const u = (t * 17) % 2600;
    train.position.x = u < 1300 ? -680 + u : -680 + (2600 - u);
  });
}

function bridges(ctx) {
  const { B, M, col } = ctx;
  for (const z of [312, 452]) {
    B.block(M.plaster, 0, 6.2, z, 39, 0.5, 3.4, { color: 0x9aa3ab });
    for (let x = -18; x <= 18; x += 1.5) {
      for (const s of [-1, 1]) B.block(M.metal, x, 6.7, z + s * 1.6, 0.08, 1.2, 0.08, { color: 0xdddddd });
    }
    const hues = [0xff3b6b, 0xff9f1c, 0xffe14a, 0x2ee6a6, 0x3ab4ff, 0x9b6bff];
    for (let i = 0; i < 36; i++) {
      const x = -17.5 + i;
      for (const s of [-1, 1]) B.add(G.box(), M.glow, matrix(x, 9.1 + Math.sin(i * 0.5) * 0.4, z + s * 1.7, 0, 1, 0.16, 0.12, 0, Math.cos(i * 0.5) * 0.2), { color: hues[Math.floor(i / 6)], shadow: false });
      if (i % 4 === 0) for (const s of [-1, 1]) B.block(M.metal, x, 6.7, z + s * 1.7, 0.1, 2.4, 0.1, { color: 0xbbbbbb });
    }
    for (const x of [-19, 19]) {
      B.add(G.cyl(0.35, 0.4, 6.4, 10), M.metal, matrix(x, 3.2, z), { color: 0x6b7780 });
      col.rect(x, z, 0.8, 0.8, 6);
    }
  }
}

function haltes(ctx) {
  const { B, M, col } = ctx;
  for (const h of HALTES) {
    const horizontal = !!h.horizontal;
    const x = h.x, z = horizontal ? h.z + (roadWidthZ(h.z) / 2 + 3) * (h.z === Z_ROADS[1] ? 1 : -1) : h.z;
    const len = horizontal ? 14 : 24;
    const add = (lx, y, lz, w, hh, d, mat, color) => {
      // Local x runs across the platform, local z along it.
      B.block(mat, horizontal ? x + lz : x + lx, y, horizontal ? z + lx : z + lz, horizontal ? d : w, hh, horizontal ? w : d, { color });
    };
    add(0, 0.1, 0, 4, 0.45, len, M.plaster, 0xb8b3a8);
    for (let k = -len / 2 + 1; k <= len / 2 - 1; k += (len - 2) / 4) for (const s of [-1, 1]) add(s * 1.7, 0.55, k, 0.16, 2.9, 0.16, M.metal, 0x475569);
    add(0, 3.45, 0, 4.6, 0.22, len + 1, M.metal, 0x0f766e);
    add(0, 3.67, 0, 3.4, 0.2, len - 1, M.metal, 0xf1f5f9);
    add(0, 0.55, 0, 0.12, 1.1, len - 8, M.glassGreen, 0xffffff);
    for (const s of [-1, 1]) {
      const sx = horizontal ? x : x + s * 2.32, sz = horizontal ? z + s * 2.32 : z;
      const ry = horizontal ? (s > 0 ? 0 : Math.PI) : s * HALF;
      P.sign(ctx, 'HALTE TRANSKOTA', sx, 3.56, sz, ry, 7, 0.5, true);
    }
    col.rect(x, z, horizontal ? len - 8 : 0.3, horizontal ? 0.3 : len - 8, 1.6);
    h.px = x;
    h.pz = z;
    ctx.interact.push({ x, z, r: 5, type: 'halte', halte: h, label: `${h.name} — naik TransKota` });
  }
}

function home(ctx) {
  const { B, M, col } = ctx;
  const z = 540;
  const stall = (x, w, color, name) => {
    B.block(M.house, x, WALK, z - 2, w, 3.4, 7, { color, tile: [6.4, 3.4], whole: true });
    const roof = P.gableGeometry(w + 0.6, 1.9, 8.2);
    B.add(roof, M.tile, matrix(x, WALK + 3.4, z - 2), { color: 0xb0503a });
    roof.dispose();
    // Betawi "gigi balang" trim under the eaves.
    for (let t = -w / 2 + 0.25; t < w / 2; t += 0.5) B.add(G.cone(0.2, 0.42, 4), M.plain, matrix(x + t, WALK + 3.18, z + 2.15, 0, 1, 1, 0.35, Math.PI), { color: 0x1f7a5a });
    B.add(G.box(), M.plain, matrix(x, WALK + 3.05, z + 2.6, 0, w, 0.12, 2.4, 0.16), { color: 0x7c3f22 });
    for (const s of [-1, 1]) B.block(M.plain, x + (s * (w - 0.4)) / 2, WALK, z + 3.6, 0.22, 2.9, 0.22, { color: 0x1f7a5a });
    P.sign(ctx, name, x, WALK + 4.15, z + 1.62, 0, w - 0.6, 0.85, true);
    col.rect(x, z - 2, w, 7, 5);
  };
  stall(-252, 11, 0x9ee6c8, 'WARUNG BABE JALI · KERAK TELOR');
  stall(-229, 13, 0xffe08a, 'SANGGAR ONDEL-ONDEL SI PITUNG');
  slab(ctx, M.paving, -268, 544, -212, 553, WALK + 0.014, 3);
  P.cart(ctx, -261, 547, 0, 'kerak', WALK);
  P.ondel(ctx, -221, 546, false, WALK);
  for (const x of [-265, -240, -215]) P.palm(ctx, x, 528, 8, WALK);
  P.banana(ctx, -270, 540, WALK);
  P.tree(ctx, -240.5, 533, 1.1, WALK);
  B.block(M.plain, -244, WALK, 546, 2.6, 0.45, 0.7, { color: 0x7a5a3a });
  ctx.interact.push({ x: -261, z: 549, r: 2.6, type: 'food', food: 'Kerak telor', price: 15000, label: 'Beli kerak telor (Rp 15.000)' });

  // Flood command post.
  P.tent(ctx, 307.5, 180, HALF, WALK, 'POSKO BANJIR RW 05');
  for (let i = 0; i < 6; i++) B.block(M.plain, 305.5 + (i % 2), WALK + Math.floor(i / 2) * 0.55, 186, 0.9, 0.5, 0.9, { color: 0xc8a26a });
  // Billboards along the boulevard.
  const board = (x, z, ry, text) => {
    for (const s of [-1, 1]) B.block(M.metal, x + Math.cos(ry) * s * 4, 0, z - Math.sin(ry) * s * 4, 0.35, 9, 0.35, { color: 0x555f68 });
    P.sign(ctx, text, x, 10.4, z, ry, 14, 3, true);
    P.sign(ctx, text, x, 10.4, z - 0.06, ry + Math.PI, 14, 3, true);
  };
  board(26, 130, -HALF, 'HALO, JAKARTA!');
  board(-26, 355, HALF, 'SATU KOTA SEJUTA CERITA');
  board(26, 600, -HALF, 'KOPI DARI HATI');

  // Mall and hotel fronting the roundabout.
  const mall = blockRect(2, 5), hotel = blockRect(3, 5);
  const mx = (mall.x0 + mall.x1) / 2, mz = (mall.z0 + mall.z1) / 2;
  B.block(M.office, mx + 8, WALK, mz + 5, 104, 24, 108, { tile: [14, 12], color: 0xd8cbb4, whole: true });
  B.block(M.glassBronze, mall.x1 - 14, WALK, mz + 5, 8, 20, 70, { tile: [12, 10], whole: true });
  P.sign(ctx, 'PLAZA NUSANTARA', mall.x1 - 9.9, 22, mz + 5, HALF, 44, 5.5, true);
  col.rect(mx + 8, mz + 5, 104, 108, 24);
  const hx = hotel.x0 + 44, hz = (hotel.z0 + hotel.z1) / 2 + 8;
  for (let i = 0; i < 9; i++) {
    const t = i / 8 - 0.5;
    B.block(M.glassBlue, hx + Math.abs(t) * t * t * 40 + t * t * 34, WALK, hz + t * 96, 18, 54, 13, { tile: [13, 13.5], color: 0xfff4dd, ry: -t * 0.9 });
  }
  col.rect(hx + 6, hz, 30, 108, 54);
  P.sign(ctx, 'HOTEL MERDEKA RAYA', hx - 9.6, 57, hz, -HALF, 40, 5, true);
  B.block(M.metal, hx - 9.3, 54, hz, 0.3, 5.8, 42, { color: 0x1f2937 });
  for (let k = -4; k <= 4; k++) P.palm(ctx, hotel.x0 + 10, hz + k * 12, 8, WALK);
}

export function landmarks(ctx) {
  ctx.waterMat = waterMaterial(0x2a7480);
  monas(ctx);
  roundabout(ctx);
  mosque(ctx);
  cathedral(ctx);
  fatahillah(ctx);
  glodokGate(ctx);
  stadium(ctx);
  edgesOfTown(ctx);
  mrt(ctx);
  bridges(ctx);
  haltes(ctx);
  home(ctx);
  ctx.updaters.push((t) => {
    for (const w of ctx.waters) w.material.normalMap?.offset.set(t * 0.012, t * 0.008);
  });
}

