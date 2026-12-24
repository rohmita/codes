// Kota: sumbu Tugu – Malioboro – Kraton – Krapyak, dengan kampung di sekitarnya. Tafsir bebas.
import * as THREE from 'three';
import { Region } from './region.js';
import { M, bundle, Box, Cyl, Sph, mat } from '../gfx/builder.js';
import * as tex from '../gfx/textures.js';
import { instancedTrees, instanced, human, vehicle } from '../models.js';
import { rng } from '../util.js';
import { CREATOR } from '../data.js';

export const XS = [-260, -150, -70, 0, 70, 160, 260];
export const ZS = [-260, -180, -100, -20, 70, 150, 300];
const HW = 6; // setengah lebar aspal

// Graf jalan untuk lalu lintas dan polisi.
export function roadGraph() {
  const nodes = [], index = new Map();
  const exists = (x, z) => !(x === 0 && z > 70);
  for (const z of ZS) {
    for (const x of XS) {
      if (!exists(x, z)) continue;
      index.set(x + ',' + z, nodes.length);
      nodes.push({ x, z, next: [] });
    }
  }
  const link = (a, b) => {
    if (a === undefined || b === undefined) return;
    nodes[a].next.push(b);
    nodes[b].next.push(a);
  };
  for (const z of ZS) {
    const row = XS.filter((x) => exists(x, z));
    for (let i = 0; i < row.length - 1; i++) {
      if (z === 150 && row[i] === -70) continue; // Kraton
      link(index.get(row[i] + ',' + z), index.get(row[i + 1] + ',' + z));
    }
  }
  for (const x of XS) {
    const col = ZS.filter((z) => exists(x, z));
    for (let i = 0; i < col.length - 1; i++) link(index.get(x + ',' + col[i]), index.get(x + ',' + col[i + 1]));
  }
  return nodes;
}

const WALLS = ['#e8d8b8', '#d99b72', '#f1e6cd', '#b9c7b2', '#e3b88a', '#cfc2ae', '#d8a7a0', '#a9bccc', '#f0d9a0'];
const ROOFS = ['#b5552f', '#9c452a', '#7d3b2a', '#c26a3a', '#6f4436'];
const SHOPS = ['BATIK SEKAR JAGAD', 'BAKPIA LUMINTU', 'SEPATU LANGKAH', 'ANGKRINGAN MAS PUR', 'JAMU MBOK DARMI', 'TOKO BUKU AKSARA', 'PERAK ASRI', 'KOPI JOSS', 'BLANGKON PAK HARJO', 'LESEHAN MARGI', 'FOTOKOPI 24 JAM', 'BENGKEL MAS JOKO', 'OLEH-OLEH MATARAM', 'PENGINAPAN PRAWIRA'];

export function buildCity(game) {
  const R = new Region('city', game);
  const r = rng(2024);
  R.bounds = { minX: -285, maxX: 285, minZ: -285, maxZ: 345 };
  R.spawn = { x: 7.8, z: -51.5, yaw: 2.45 };
  R.mapBg = '#35533f';
  R.graph = roadGraph();
  const B = R.batch;
  const trees = { round: [], palm: [], beringin: [], pine: [] };
  const lampPts = [];

  // tanah & jalan
  B.plane(M.ground, 0, -0.08, 30, 900, 900, '#98985f', 8);
  B.plane(M.paving, 0, -0.035, -55, 152, 250, '#c9b596', 4);
  B.plane(M.paving, 0, -0.045, -90, 320, 190, '#b4a284', 4);
  const road = (x0, z0, x1, z1) => {
    B.plane(M.road, (x0 + x1) / 2, 0.02, (z0 + z1) / 2, x1 - x0, z1 - z0, '#fff', 6);
    R.mapRect(x0, z0, x1, z1, '#d9d2c2');
  };
  for (const e of edges(R.graph)) {
    const [a, b] = e;
    const horiz = a.z === b.z;
    const x0 = Math.min(a.x, b.x), x1 = Math.max(a.x, b.x), z0 = Math.min(a.z, b.z), z1 = Math.max(a.z, b.z);
    const len = horiz ? x1 - x0 : z1 - z0;
    if (horiz) road(x0 + HW, z0 - HW, x1 - HW, z0 + HW);
    else road(x0 - HW, z0 + HW, x0 + HW, z1 - HW);
    // marka tengah, trotoar, lampu, pohon
    for (let s = 11; s < len - 9; s += 6) {
      if (horiz) B.box(M.flat, x0 + s, 0.03, z0, 3, 0.02, 0.18, '#e9e2cc');
      else B.box(M.flat, x0, 0.03, z0 + s, 0.18, 0.02, 3, '#e9e2cc');
    }
    for (const side of [-1, 1]) {
      const off = side * (HW + 1.6);
      if (horiz) B.box(M.paving, (x0 + x1) / 2, 0.01, z0 + off, len - HW * 2 - 6, 0.12, 3.2, '#ffffff', { tu: 3, tv: 3 });
      else B.box(M.paving, x0 + off, 0.01, (z0 + z1) / 2, 3.2, 0.12, len - HW * 2 - 6, '#ffffff', { tu: 3, tv: 3 });
    }
    for (let s = 20; s < len - 14; s += 28) {
      const side = (Math.round(s / 28) % 2) * 2 - 1;
      if (horiz) lampPts.push([x0 + s, z0 + side * (HW + 0.6), side > 0 ? Math.PI / 2 : -Math.PI / 2]);
      else lampPts.push([x0 + side * (HW + 0.6), z0 + s, side > 0 ? Math.PI : 0]);
      const tside = -side;
      if (r() < 0.75) {
        const p = horiz ? [x0 + s + 7, 0, z0 + tside * (HW + 2.3), 0.85] : [x0 + tside * (HW + 2.3), 0, z0 + s + 7, 0.85];
        trees.round.push(p);
        R.solidCircle(p[0], p[2], 0.25);
      }
    }
  }
  // persimpangan + zebra
  for (const n of R.graph) {
    road(n.x - HW, n.z - HW, n.x + HW, n.z + HW);
    for (const nb of n.next) {
      const o = R.graph[nb];
      const dx = Math.sign(o.x - n.x), dz = Math.sign(o.z - n.z);
      for (let k = -4.5; k <= 4.5; k += 1.5) {
        if (dx) B.box(M.flat, n.x + dx * (HW + 1.6), 0.035, n.z + k, 2.4, 0.02, 0.7, '#ded8c4');
        else B.box(M.flat, n.x + k, 0.035, n.z + dz * (HW + 1.6), 0.7, 0.02, 2.4, '#ded8c4');
      }
    }
  }

  // wilayah khusus (tanpa bangunan acak)
  const reserved = [
    [-66, -96, -8, -40], [8, -82, 36, -42], [8, -16, 66, 64], [-66, 28, -8, 64], [-66, 76, 66, 296],
    [-146, 158, -76, 250], [-252, -14, -156, 64], [166, 158, 254, 294], [78, -94, 122, -52],
    [-19, -46, -6, -30], [75, -42, 84, -30], [-89, -42, -79, -30], [7, -176, 13, -164], [-16, 307, 16, 336],
  ];
  const isFree = (x0, z0, x1, z1) =>
    !reserved.some((a) => x0 < a[2] && x1 > a[0] && z0 < a[3] && z1 > a[1]) && !taken.some((a) => x0 < a[2] && x1 > a[0] && z0 < a[3] && z1 > a[1]);
  const taken = [];
  let shopIdx = 0;

  const building = (cx, cz, w, d, face, floors, shop) => {
    const wall = r.pick(WALLS);
    const along = face === 0 || face === 2;
    const sx = along ? w : d, sz = along ? d : w;
    const kind = r.int(0, 2);
    const h = 3.6 + (floors - 1) * 3.2;
    if (shop) B.block(M.shop, cx, 0, cz, sx, 3.6, sz, '#ffffff', { tu: 8, tv: 3.6 });
    else B.block(M.facade(2), cx, 0, cz, sx, 3.6, sz, wall, { tu: 12, tv: 12.8 });
    if (floors > 1) B.block(M.facade(kind), cx, 3.6, cz, sx, h - 3.6, sz, wall, { tu: 12, tv: 12.8 });
    if (floors <= 2 || r() < 0.3) B.hipRoof(cx, h, cz, sx, sz, floors === 1 ? 2.4 : 2, r.pick(ROOFS));
    else {
      B.block(M.flat, cx, h, cz, sx + 0.4, 0.5, sz + 0.4, '#8a8078');
      B.block(M.flat, cx + sx * 0.2, h + 0.5, cz - sz * 0.15, 2, 1.4, 2, '#6d6a66');
    }
    R.solidBox(cx - sx / 2, cz - sz / 2, cx + sx / 2, cz + sz / 2);
    R.mapRect(cx - sx / 2, cz - sz / 2, cx + sx / 2, cz + sz / 2, '#8d7a66');
    if (shop) {
      const fx = [0, 1, 0, -1][face], fz = [1, 0, -1, 0][face];
      const ry = face * (Math.PI / 2);
      const depth = d / 2;
      // kanopi garis
      B.box(M.flat, cx + fx * (depth + 0.6), 3.05, cz + fz * (depth + 0.6), along ? w - 0.8 : 1.3, 0.1, along ? 1.3 : w - 0.8, r.pick(['#b9472f', '#2f6b5e', '#d9a441', '#41527a']));
      if (r() < 0.62) {
        const t = SHOPS[shopIdx++ % SHOPS.length];
        const [bg, fg] = r.pick([['#f0c23c', '#2a1b10'], ['#b92f25', '#fff1d6'], ['#1f5a4a', '#f5e6c4'], ['#f5e6c4', '#7a2318']]);
        R.sign(t, cx + fx * (depth + 0.06), 3.7, cz + fz * (depth + 0.06), ry, Math.min(w - 1, 6), 1.1, { bg, fg });
      }
    }
  };

  // deretan bangunan di kedua sisi tiap ruas
  for (const [a, b] of edges(R.graph)) {
    const horiz = a.z === b.z;
    const lo = horiz ? Math.min(a.x, b.x) : Math.min(a.z, b.z);
    const hi = horiz ? Math.max(a.x, b.x) : Math.max(a.z, b.z);
    const fixed = horiz ? a.z : a.x;
    const center = Math.abs(fixed) <= 70 && lo < 70 && lo > -200;
    for (const side of [-1, 1]) {
      let s = lo + HW + 4;
      while (s < hi - HW - 8) {
        const w = r.range(7, 12), d = r.range(7, 10);
        const off = fixed + side * (HW + 3.6 + d / 2);
        const cx = horiz ? s + w / 2 : off, cz = horiz ? off : s + w / 2;
        const rect = horiz ? [cx - w / 2, cz - d / 2, cx + w / 2, cz + d / 2] : [cx - d / 2, cz - w / 2, cx + d / 2, cz + w / 2];
        if (s + w < hi - HW - 2 && isFree(rect[0] - 0.4, rect[1] - 0.4, rect[2] + 0.4, rect[3] + 0.4)) {
          const face = horiz ? (side < 0 ? 0 : 2) : side < 0 ? 1 : 3;
          const floors = center ? r.pick([1, 2, 2, 3, 3, 4]) : r.pick([1, 1, 1, 2, 2]);
          building(cx, cz, w, d, face, floors, center || r() < 0.3);
          taken.push(rect);
        }
        s += w + r.range(0.6, 2.5);
      }
    }
  }
  // rumah kampung dan pohon di tengah blok
  for (let i = 0; i < 1400; i++) {
    const x = r.range(-280, 280), z = r.range(-280, 320);
    if (XS.some((v) => Math.abs(x - v) < 22) || ZS.some((v) => Math.abs(z - v) < 22)) {
      if (XS.some((v) => Math.abs(x - v) < 10) || ZS.some((v) => Math.abs(z - v) < 10)) continue;
    }
    const w = r.range(6, 9), d = r.range(5, 8);
    if (i < 800) {
      if (!isFree(x - w / 2 - 1.5, z - d / 2 - 1.5, x + w / 2 + 1.5, z + d / 2 + 1.5)) continue;
      if (XS.some((v) => Math.abs(x - v) < HW + 14) || ZS.some((v) => Math.abs(z - v) < HW + 14)) continue;
      B.block(M.facade(2), x, 0, z, w, 3, d, r.pick(WALLS), { tu: 12, tv: 12.8 });
      B.hipRoof(x, 3, z, w, d, 2.2, r.pick(ROOFS), { over: 1 });
      R.solidBox(x - w / 2, z - d / 2, x + w / 2, z + d / 2);
      R.mapRect(x - w / 2, z - d / 2, x + w / 2, z + d / 2, '#7d6a58');
      taken.push([x - w / 2, z - d / 2, x + w / 2, z + d / 2]);
    } else {
      if (!isFree(x - 2, z - 2, x + 2, z + 2)) continue;
      if (XS.some((v) => Math.abs(x - v) < HW + 4) || ZS.some((v) => Math.abs(z - v) < HW + 4)) continue;
      (r() < 0.3 ? trees.palm : trees.round).push([x, 0, z, 1]);
      R.solidCircle(x, z, 0.3);
    }
  }

  // ---------- Tugu ----------
  const tugu = (x, z) => {
    const stone = '#efe9da', gold = '#d9a62e';
    B.block(M.flat, x, 0, z, 4.2, 0.5, 4.2, '#8c8378');
    B.block(M.flat, x, 0.5, z, 3.2, 1.3, 3.2, stone);
    B.block(M.gloss, x, 1.8, z, 3.5, 0.22, 3.5, gold);
    B.block(M.flat, x, 2.02, z, 2.2, 2.6, 2.2, stone);
    B.block(M.gloss, x, 4.62, z, 2.7, 0.28, 2.7, gold);
    B.cyl(M.flat, x, 8.4, z, 0.55, 0.95, 7, stone, { seg: 4, ry: Math.PI / 4 });
    B.cyl(M.gloss, x, 12, z, 0.8, 0.8, 0.25, gold, { seg: 4, ry: Math.PI / 4 });
    B.cone(M.gloss, x, 13.3, z, 0.55, 2.4, gold, { seg: 8 });
    B.sphere(M.gloss, x, 14.6, z, 0.18, gold);
    for (const [dx, dz, ry] of [[0, 1.12, 0], [0, -1.12, Math.PI], [1.12, 0, Math.PI / 2], [-1.12, 0, -Math.PI / 2]]) {
      B.box(M.gloss, x + dx, 3.3, z + dz, 0.8, 1.1, 0.06, gold, { ry });
      B.box(M.flat, x + dx * 1.02, 3.3, z + dz * 1.02, 0.55, 0.8, 0.06, '#2f4a3a', { ry });
    }
    R.solidBox(x - 2.1, z - 2.1, x + 2.1, z + 2.1);
    R.mapCircle(x, z, 3.5, '#f0c23c');
  };
  tugu(0, -180);
  R.poi('tugu', 'Tugu', 0, -180, '#f5e6c4', 'T');
  R.board(9.5, -170, -Math.PI / 2, 'tugu');
  R.sign('Jl. SUDIRMAN', -13, 3.2, -172, 0, 3.6, 0.8, { bg: '#1f5a3a', fg: '#fff' });
  R.sign('Jl. MALIOBORO', 9, 3.2, -88, Math.PI, 3.6, 0.8, { bg: '#1f5a3a', fg: '#fff' });
  B.cyl(M.flat, -13, 1.6, -172, 0.07, 0.07, 3.2, '#555');
  B.cyl(M.flat, 9, 1.6, -88, 0.07, 0.07, 3.2, '#555');

  // ---------- Malioboro: bangku dan lampu klasik ----------
  for (let z = -170; z < 60; z += 14) {
    if (ZS.some((v) => Math.abs(z - v) < 12)) continue;
    for (const s of [-1, 1]) {
      B.box(M.flat, s * 8.4, 0.5, z + 4, 0.55, 0.1, 1.7, '#6b4a2c');
      B.box(M.flat, s * 8.65, 0.85, z + 4, 0.08, 0.5, 1.7, '#6b4a2c');
    }
  }

  // ---------- Warung Bu Lastri ----------
  const warung = (x, z) => {
    B.block(M.facade(2), x + 5, 0, z, 8, 3.2, 12, '#e3b88a', { tu: 12, tv: 12.8 });
    B.hipRoof(x + 5, 3.2, z, 8, 12, 2.2, '#9c452a');
    B.box(M.flat, x - 0.2, 2.9, z, 2.8, 0.1, 10, '#2f6b5e', { rz: 0.14 });
    for (const dz of [-4.6, 4.6]) B.cyl(M.flat, x - 1.4, 1.4, z + dz, 0.07, 0.07, 2.8, '#4a3320');
    for (const dz of [-2.6, 2.6]) {
      B.box(M.flat, x - 0.6, 0.78, z + dz, 1.1, 0.1, 2.4, '#8a5a32');
      B.box(M.flat, x - 1.5, 0.45, z + dz, 0.35, 0.1, 2.4, '#8a5a32');
    }
    R.sign('WARUNG GUDEG BU LASTRI', x + 0.95, 3.4, z, -Math.PI / 2, 8.5, 1.2, { bg: '#f5e6c4', fg: '#7a2318' });
    R.solidBox(x + 1, z - 6, x + 9, z + 6);
    R.mapRect(x + 1, z - 6, x + 9, z + 6, '#d9432b');
  };
  warung(17, -60);
  R.poi('warung', 'Warung Bu Lastri', 17, -60, '#ff6b4a', 'W');
  R.action({ x: 13.5, z: -52.5, r: 2.2, label: 'Jajan Gudeg (Rp8.000)', use: () => game.eat('Gudeg', 8000, 'gudeg') });

  // ---------- Stasiun Kota ----------
  B.block(M.facade(1), -44, 0, -68, 24, 6, 40, '#f1e6cd', { tu: 12, tv: 12.8 });
  B.hipRoof(-44, 6, -68, 24, 40, 4, '#7d3b2a');
  B.block(M.flat, -31, 0, -68, 2, 7.5, 9, '#f5eeda');
  R.sign('STASIUN KOTA', -29.9, 5.6, -68, Math.PI / 2, 8, 1.6, { bg: '#f5e6c4', fg: '#2a1b10' });
  R.solidBox(-56, -88, -30, -48);
  R.mapRect(-56, -88, -32, -48, '#c9b27b');
  R.halte(-11, -38, Math.PI / 2);
  R.poi('stasiun', 'Stasiun Kota', -44, -68, '#c9b27b', 'S');

  // ---------- Pasar Gedhe ----------
  for (const dz of [-4, 6, 16]) {
    B.block(M.flat, 40, 3.4, dz, 40, 0.2, 8, '#8a8078');
    B.hipRoof(40, 3.6, dz, 40, 8, 1.8, '#c26a3a', { over: 0.5 });
    for (let x = 22; x <= 58; x += 9) {
      B.cyl(M.flat, x, 1.7, dz - 3.4, 0.15, 0.15, 3.4, '#4a3320');
      R.solidCircle(x, dz - 3.4, 0.2);
      B.block(M.flat, x + 3, 0, dz, 3, 0.9, 2, '#8a5a32');
      for (let k = 0; k < 8; k++) B.sphere(M.flat, x + 2 + (k % 4) * 0.6, 1.05, dz - 0.5 + Math.floor(k / 4) * 0.8, 0.22, r.pick(['#d9432b', '#e8a11f', '#5d8a2f', '#c94f7c', '#e8d23c']), { seg: 6 });
      R.solidBox(x + 1.5, dz - 1, x + 4.5, dz + 1, 1.2);
    }
  }
  R.sign('PASAR GEDHE', 19.8, 4.2, 6, -Math.PI / 2, 10, 1.6, { bg: '#1f5a4a', fg: '#f5e6c4' });
  R.mapRect(20, -8, 60, 20, '#c26a3a');
  R.stall(14, 12, -Math.PI / 2, 'Es Dawet', 6000, 'dawet');

  // ---------- Benteng Vredeburg ----------
  const fort = (x0, z0, x1, z1) => {
    const wall = (ax, az, bx, bz) => {
      B.block(M.flat, (ax + bx) / 2, 0, (az + bz) / 2, Math.abs(bx - ax) || 1.4, 3.6, Math.abs(bz - az) || 1.4, '#e9e2d0');
      B.block(M.flat, (ax + bx) / 2, 3.6, (az + bz) / 2, (Math.abs(bx - ax) || 1.4) + 0.3, 0.35, (Math.abs(bz - az) || 1.4) + 0.3, '#9a9388');
      R.solidBox(Math.min(ax, bx) - 0.7, Math.min(az, bz) - 0.7, Math.max(ax, bx) + 0.7, Math.max(az, bz) + 0.7);
    };
    const mz = (z0 + z1) / 2;
    wall(x0, z0, x1, z0); wall(x0, z1, x1, z1); wall(x1, z0, x1, z1);
    wall(x0, z0, x0, mz - 3); wall(x0, mz + 3, x0, z1);
    for (const [cx, cz] of [[x0, z0], [x1, z0], [x0, z1], [x1, z1]]) B.block(M.flat, cx, 0, cz, 4, 4.4, 4, '#d8d0bc');
    B.block(M.facade(0), x1 - 9, 0, mz, 10, 6.5, z1 - z0 - 8, '#f1e6cd', { tu: 12, tv: 12.8 });
    B.hipRoof(x1 - 9, 6.5, mz, 10, z1 - z0 - 8, 2.6, '#6f4436');
    R.solidBox(x1 - 14, z0 + 4, x1 - 4, z1 - 4);
    R.mapRect(x0, z0, x1, z1, '#e9e2d0');
    R.sign('BENTENG VREDEBURG', x0 - 0.8, 3, mz + 9, -Math.PI / 2, 9, 1.1, { bg: '#f5e6c4', fg: '#2a1b10' });
  };
  fort(18, 30, 60, 60);
  R.poi('vredeburg', 'Benteng Vredeburg', 39, 45, '#e9e2d0', 'V');
  R.board(12, 37, -Math.PI / 2, 'vredeburg');
  // gedung tua di seberang
  B.block(M.facade(0), -38, 0, 46, 40, 8, 24, '#f5eeda', { tu: 12, tv: 12.8 });
  B.hipRoof(-38, 8, 46, 40, 24, 3.5, '#6f4436');
  R.solidBox(-58, 34, -18, 58);
  R.mapRect(-58, 34, -18, 58, '#c9b27b');
  R.board(-10.5, 58, Math.PI / 2, 'malioboro');
  R.stall(-13, 61.5, 0, 'Wedang Ronde', 7000, 'ronde');

  // ---------- Alun-alun Utara ----------
  B.plane(M.ground, 0, 0.005, 109, 118, 62, '#c8b488', 5);
  R.mapRect(-59, 78, 59, 140, '#c8b488');
  trees.beringin.push([-22, 0, 112, 0.8], [22, 0, 112, 0.8]);
  R.solidCircle(-22, 112, 1.6); R.solidCircle(22, 112, 1.6);
  R.board(8, 80, Math.PI, 'sumbu');

  // ---------- Kraton ----------
  const kwall = (x0, z0, x1, z1) => {
    B.block(M.flat, (x0 + x1) / 2, 0, (z0 + z1) / 2, x1 - x0, 3, z1 - z0, '#f4f1e6');
    B.block(M.flat, (x0 + x1) / 2, 3, (z0 + z1) / 2, x1 - x0 + 0.3, 0.3, z1 - z0 + 0.3, '#2f5a4a');
    R.solidBox(x0, z0, x1, z1);
    R.mapRect(x0, z0, x1, z1, '#f4f1e6');
  };
  kwall(-56, 147, -5, 148.4); kwall(5, 147, 56, 148.4);
  kwall(-56, 217, -5, 218.4); kwall(5, 217, 56, 218.4);
  kwall(-57.4, 147, -56, 218.4); kwall(56, 147, 57.4, 218.4);
  const gate = (z) => {
    for (const x of [-5.8, 5.8]) {
      B.block(M.flat, x, 0, z, 2.2, 5, 2.6, '#f4f1e6');
      B.block(M.gloss, x, 5, z, 2.6, 0.4, 3, '#d9a62e');
      B.cone(M.flat, x, 6, z, 1, 1.4, '#2f5a4a', { seg: 4, ry: Math.PI / 4 });
    }
    B.block(M.flat, 0, 4.2, z, 9.6, 0.9, 1.6, '#2f5a4a');
    R.solidBox(-6.9, z - 1.3, -4.7, z + 1.3); R.solidBox(4.7, z - 1.3, 6.9, z + 1.3);
  };
  gate(147.7); gate(217.7);
  R.sign('KRATON YOGYAKARTA', 0, 4.65, 146.85, Math.PI, 8, 0.85, { bg: '#2f5a4a', fg: '#f5e6c4' });
  B.plane(M.paving, 0, 0.04, 182, 108, 66, '#e0cfa8', 3);
  const pendopo = (x, z, w, d) => {
    B.block(M.flat, x, 0, z, w + 2, 0.4, d + 2, '#d8cfb8');
    for (let i = 0; i <= 3; i++) for (let j = 0; j <= 2; j++) {
      const px = x - w / 2 + (w / 3) * i, pz = z - d / 2 + (d / 2) * j;
      if (j === 1 && (i === 1 || i === 2)) continue;
      B.cyl(M.gloss, px, 2.2, pz, 0.22, 0.26, 3.6, '#2f5a4a');
      B.cyl(M.gloss, px, 0.55, pz, 0.34, 0.4, 0.3, '#d9a62e');
      R.solidCircle(px, pz, 0.3);
    }
    B.block(M.gloss, x, 4, z, w + 0.6, 0.3, d + 0.6, '#d9a62e');
    B.hipRoof(x, 4.3, z, w, d, 1.8, '#7d3b2a', { over: 1.6 });
    B.hipRoof(x, 5.6, z, w * 0.5, d * 0.45, 2.6, '#6f3326', { over: 0.4 });
    R.mapRect(x - w / 2, z - d / 2, x + w / 2, z + d / 2, '#9c452a');
  };
  pendopo(0, 196, 22, 12);
  pendopo(-34, 176, 14, 10);
  pendopo(34, 176, 14, 10);
  // saron di bangsal gamelan
  for (let i = -1; i <= 1; i++) {
    B.box(M.flat, -34 + i * 2.4, 0.75, 176, 1.8, 0.4, 0.7, '#7a2318');
    for (let k = 0; k < 7; k++) B.box(M.gloss, -34.7 + i * 2.4 + k * 0.23, 1.0, 176, 0.17, 0.06, 0.55, '#c9a23c');
  }
  B.cyl(M.gloss, -34, 1.6, 178.5, 1, 1, 0.3, '#b98a2c', { rx: Math.PI / 2, seg: 20 });
  R.action({ x: -34, z: 173.4, r: 3, label: 'Main gamelan', use: () => game.playGamelan() });
  R.poi('gamelan', 'Bangsal Gamelan', -34, 176, '#d9a62e', '♪');
  R.poi('kraton', 'Kraton', 0, 182, '#2fbf8f', 'K');
  R.board(12, 143, Math.PI, 'kraton');
  R.board(-44, 190, Math.PI / 2, 'wayang');
  trees.round.push([-46, 0, 205, 1.2], [46, 0, 205, 1.2], [-20, 0, 162, 1], [20, 0, 162, 1], [48, 0, 160, 1]);
  for (const [x, z] of [[-46, 205], [46, 205], [-20, 162], [20, 162], [48, 160]]) R.solidCircle(x, z, 0.35);
  lampPts.push([-10, 156, 0], [10, 156, Math.PI], [-10, 184, 0], [10, 184, Math.PI]);

  // ---------- Alun-alun Kidul & beringin kembar ----------
  B.plane(M.ground, 0, 0.005, 261, 118, 64, '#8f9d5c', 5);
  R.mapRect(-59, 229, 59, 292, '#8f9d5c');
  for (const x of [-7.5, 7.5]) {
    trees.beringin.push([x, 0, 264, 0.85]);
    R.solidCircle(x, 264, 2.4);
    B.block(M.flat, x, 0, 264, 6, 0.5, 6, '#e9e2d0');
  }
  R.action({ x: 0, z: 236, r: 3, label: 'Coba Masangin', use: () => game.startMasangin() });
  R.poi('beringin', 'Beringin Kembar', 0, 264, '#8fd06a', 'M');
  R.board(12, 236, Math.PI, 'beringin');
  R.stall(34, 236, Math.PI / 2 * 3, 'Wedang Ronde', 7000, 'ronde');
  lampPts.push([-30, 232, 0], [30, 232, Math.PI], [-30, 290, 0], [30, 290, Math.PI]);

  // ---------- Panggung Krapyak ----------
  B.block(M.bata, 0, 0, 322, 14, 7, 12, '#ffffff', { tu: 3, tv: 3 });
  B.block(M.flat, 0, 7, 322, 15, 0.6, 13, '#e9e2d0');
  for (const x of [-4, 0, 4]) B.box(M.flat, x, 3, 315.95, 2, 3.2, 0.1, '#2a211b');
  for (const x of [-6.8, -2.3, 2.3, 6.8]) B.block(M.flat, x, 7.6, 316.4, 0.8, 0.8, 0.8, '#e9e2d0');
  R.solidBox(-7, 316, 7, 328);
  R.mapRect(-7, 316, 7, 328, '#b5552f');
  R.sign('PANGGUNG KRAPYAK', 0, 5.6, 315.9, Math.PI, 7, 1, { bg: '#f5e6c4', fg: '#2a1b10' });
  R.poi('krapyak', 'Panggung Krapyak', 0, 322, '#e08a5a', 'P');
  R.board(10, 312, Math.PI, 'sumbu');

  // ---------- Taman Sari ----------
  B.plane(M.paving, -111, 0.04, 204, 66, 88, '#d9c9a4', 3);
  const water = mat('water', () => new THREE.MeshStandardMaterial({ color: '#2e8f9a', roughness: 0.08, metalness: 0.55, transparent: true, opacity: 0.92 }));
  for (const [x, z, w, d] of [[-111, 185, 30, 18], [-111, 220, 30, 30]]) {
    const pool = new THREE.Mesh(new THREE.PlaneGeometry(w, d), water);
    pool.rotation.x = -Math.PI / 2;
    pool.position.set(x, 0.16, z);
    R.group.add(pool);
    for (const [bx, bz, bw, bd] of [[x, z - d / 2 - 0.5, w + 2, 1], [x, z + d / 2 + 0.5, w + 2, 1], [x - w / 2 - 0.5, z, 1, d], [x + w / 2 + 0.5, z, 1, d]]) {
      B.block(M.flat, bx, 0, bz, bw, 0.6, bd, '#efe6cc');
    }
    R.solidBox(x - w / 2 - 1, z - d / 2 - 1, x + w / 2 + 1, z + d / 2 + 1, 0.7);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) B.cyl(M.flat, x + sx * (w / 2 + 0.5), 1.1, z + sz * (d / 2 + 0.5), 0.5, 0.7, 1.4, '#e3d2a8', { seg: 12 });
    R.mapRect(x - w / 2, z - d / 2, x + w / 2, z + d / 2, '#3f9fb0');
  }
  for (const [x, z, w, d, h] of [[-137, 204, 6, 70, 5], [-85, 186, 5, 24, 5], [-85, 222, 5, 30, 5], [-111, 246, 40, 5, 6]]) {
    B.block(M.flat, x, 0, z, w, h, d, '#e9dcb8');
    B.hipRoof(x, h, z, w, d, 1.8, '#9c6a4a', { over: 0.3 });
    R.solidBox(x - w / 2, z - d / 2, x + w / 2, z + d / 2);
    R.mapRect(x - w / 2, z - d / 2, x + w / 2, z + d / 2, '#e9dcb8');
  }
  R.sign('TAMAN SARI', -111, 3.6, 162, Math.PI, 7, 1.3, { bg: '#e9dcb8', fg: '#2a1b10' });
  B.cyl(M.flat, -114.6, 1.8, 162, 0.12, 0.12, 3.6, '#6b4a2c'); B.cyl(M.flat, -107.4, 1.8, 162, 0.12, 0.12, 3.6, '#6b4a2c');
  R.poi('tamansari', 'Taman Sari', -111, 204, '#5fd0e0', 'A');
  R.board(-98, 164, Math.PI, 'tamansari');

  // ---------- Kampung Batik ----------
  for (const [x, z] of [[-240, 8], [-214, 2], [-186, 6], [-236, 44], [-176, 44]]) {
    B.block(M.facade(2), x, 0, z, 14, 3, 10, r.pick(WALLS), { tu: 12, tv: 12.8 });
    B.hipRoof(x, 3, z, 14, 10, 1.6, '#9c452a', { over: 1.4 });
    B.hipRoof(x, 4.2, z, 6, 4, 2, '#7d3b2a', { over: 0.3 });
    R.solidBox(x - 7, z - 5, x + 7, z + 5);
    R.mapRect(x - 7, z - 5, x + 7, z + 5, '#a5632f');
  }
  const cloth = ['#5a3418', '#27405c', '#7a2318', '#2f5a4a'];
  for (let i = 0; i < 9; i++) {
    const x = -224 + i * 4.2;
    B.box(M.flat, x, 2.1, 34, 2.6, 2.3, 0.08, cloth[i % 4]);
    for (let k = 0; k < 4; k++) B.box(M.flat, x, 1.2 + k * 0.55, 34, 2.5, 0.09, 0.1, '#e7c98f');
    B.cyl(M.flat, x - 1.6, 1.7, 34, 0.06, 0.06, 3.4, '#4a3320');
  }
  B.box(M.flat, -207, 3.35, 34, 38, 0.1, 0.1, '#4a3320');
  R.solidBox(-226, 33.6, -188, 34.4, 3);
  R.sign('KAMPUNG BATIK', -206, 4.2, 34, Math.PI, 9, 1.3, { bg: '#5a3418', fg: '#f5e6c4' });
  R.action({ x: -206, z: 29, r: 4, label: 'Belajar membatik', use: () => game.playBatik() });
  R.poi('batik', 'Kampung Batik', -206, 30, '#c98a4a', '✎');
  R.board(-192, 24, Math.PI, 'batik');

  // ---------- Kotagede ----------
  B.plane(M.paving, 210, 0.04, 226, 88, 136, '#cbb591', 3);
  const lane = (x, z, w, d) => {
    B.block(M.bata, x, 0, z, w, 3.2, d, '#ffffff', { tu: 3, tv: 3 });
    B.block(M.flat, x, 3.2, z, w + 0.3, 0.25, d + 0.3, '#d8cfb8');
    R.solidBox(x - w / 2, z - d / 2, x + w / 2, z + d / 2);
    R.mapRect(x - w / 2, z - d / 2, x + w / 2, z + d / 2, '#b5552f');
  };
  lane(180, 196, 1, 40); lane(194, 208, 28, 1); lane(236, 196, 30, 1); lane(228, 214, 1, 26);
  lane(188, 236, 16, 1); lane(196, 262, 1, 30); lane(242, 230, 1, 36); lane(224, 242, 24, 1);
  for (const [x, z] of [[184, 170], [206, 170], [234, 172], [246, 268], [180, 278]]) {
    B.block(M.facade(2), x, 0, z, 12, 3.2, 9, r.pick(WALLS), { tu: 12, tv: 12.8 });
    B.hipRoof(x, 3.2, z, 12, 9, 2.4, '#7d3b2a', { over: 1 });
    R.solidBox(x - 6, z - 4.5, x + 6, z + 4.5);
    R.mapRect(x - 6, z - 4.5, x + 6, z + 4.5, '#a5632f');
  }
  R.sign('KOTAGEDE', 169.5, 3.4, 200, -Math.PI / 2, 6, 1.2, { bg: '#f5e6c4', fg: '#2a1b10' });
  R.sign('KERAJINAN PERAK', 206, 2.6, 174.6, 0, 7, 1, { bg: '#c9ccd0', fg: '#1c2430' });
  R.board(174, 186, -Math.PI / 2, 'kotagede');
  R.board(174, 222, -Math.PI / 2, 'cagar');
  // gudang Baskara
  B.block(M.facade(2), 214, 0, 282, 26, 6, 12, '#8a8078', { tu: 12, tv: 12.8 });
  B.hipRoof(214, 6, 282, 26, 12, 2.2, '#4a4a4a');
  B.box(M.flat, 214, 2, 275.95, 5, 4, 0.1, '#2a2420');
  R.solidBox(201, 276, 227, 288);
  R.mapRect(201, 276, 227, 288, '#555555');
  R.poi('kotagede', 'Kotagede', 210, 225, '#d9a0ff', 'G');
  lampPts.push([176, 214, 0], [248, 256, Math.PI], [208, 266, 0]);

  // ---------- Kantor Polisi ----------
  B.block(M.facade(0), 100, 0, -76, 30, 7, 16, '#e8e2d4', { tu: 12, tv: 12.8 });
  B.hipRoof(100, 7, -76, 30, 16, 2.6, '#27405c');
  R.solidBox(85, -84, 115, -68);
  R.mapRect(85, -84, 115, -68, '#3b5bab');
  R.sign('KANTOR POLISI', 100, 5.6, -67.9, 0, 10, 1.3, { bg: '#1d3b6e', fg: '#fff' });
  R.policeStation = { x: 100, z: -60, yaw: 0 };
  R.poi('polisi', 'Kantor Polisi', 100, -76, '#5b8bff', '★');

  // ---------- jajanan lain ----------
  R.stall(79, -36, 0, 'Bakpia', 10000, 'bakpia');
  R.stall(-84, -36, 0, 'Angkringan', 5000, 'ronde');

  // papan kecil pembuat
  B.cyl(M.flat, -84, 2.2, -164, 0.12, 0.12, 4.4, '#444');
  R.sign(CREATOR, -84, 4.6, -163.8, 0, 3, 0.9, { bg: '#23342c', fg: '#d8ccaa', sub: 'studio karya' });

  // ---------- kendaraan parkir ----------
  R.parking.push(
    { type: 'motor', x: 8.6, z: -46, yaw: Math.PI, tag: 'skutik' },
    { type: 'becak', x: -8, z: 8, yaw: Math.PI, tag: 'becak' },
    { type: 'andong', x: -7.6, z: -130, yaw: Math.PI },
    { type: 'andong', x: -40, z: 76, yaw: Math.PI / 2 },
    { type: 'becak', x: 8.2, z: -124, yaw: 0, color: '#8c2f25' },
    { type: 'gowes', x: -18, z: 232, yaw: Math.PI / 2 },
    { type: 'gowes', x: 18, z: 232, yaw: -Math.PI / 2 },
    { type: 'mobil', x: 63.5, z: -130, yaw: 0, color: '#c94f3f' },
    { type: 'motor', x: -143.5, z: 40, yaw: 0, color: '#2f6b8f' },
    { type: 'motor', x: 76.5, z: 120, yaw: 0, color: '#3c8c5c' },
  );
  // andong dan becak hias di Malioboro
  for (const [x, z, t] of [[7.8, -150, 'becak'], [-7.8, -62, 'andong']]) {
    const v = vehicle(t);
    v.position.set(x, 0, z);
    R.group.add(v);
    const d = human({ head: 'blangkon', shirt: '#3b3b3b' });
    d.userData.animate(0, 0, 'sit');
    d.position.set(x, t === 'andong' ? 0.55 : 0.55, z + (t === 'andong' ? 0.55 : -0.8));
    R.group.add(d);
    R.solidCircle(x, z, 1.3);
  }

  // ---------- lampu, pohon ----------
  R.lamps(lampPts);
  for (const k of Object.keys(trees)) instancedTrees(R.group, k, trees[k], k.length);

  // ---------- Merapi & Menoreh di kejauhan ----------
  R.backdrop = makeBackdrop(R.group, { merapi: [-40, -760, 330, 200] });

  // ---------- Kartu Budaya ----------
  R.card('tugu', -11, -189, 'tugu');
  R.card('pasar', 55, 1, 'gudeg');
  R.card('vredeburg', 50, 27, 'vredeburg');
  R.card('kraton', 44, 212, 'kraton');
  R.card('tamansari', -130, 170, 'tamansari');
  R.card('batik', -244, 56, 'batik');
  R.card('kotagede', 236, 246, 'kotagede');
  R.card('krapyak', -12, 331, 'sumbu');

  R.finish();
  return R;
}

function edges(nodes) {
  const out = [];
  nodes.forEach((n, i) => {
    for (const j of n.next) if (j > i) out.push([n, nodes[j]]);
  });
  return out;
}

// Gunung dan perbukitan latar; warnanya diikutkan ke langit lewat `backdrop`.
export function makeBackdrop(group, { merapi, hills = true }) {
  const out = [];
  // warna verteks: lereng timur lebih terang, puncak gundul, kaki memudar
  const shade = (geo, h, { rock = false } = {}) => {
    const p = geo.attributes.position, col = new Float32Array(p.count * 3);
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      const a = Math.atan2(z, x), t = Math.max(0, Math.min(1, y / h + (geo.userData.centered ? 0.5 : 0)));
      const sun = 1 + Math.cos(a - 0.5) * 0.28 + Math.sin(a * 13 + t * 3) * 0.09 * (1 - t * 0.5) + Math.sin(a * 31) * 0.05;
      const top = rock ? Math.max(0, (t - 0.62) / 0.38) : 0;
      col[i * 3] = sun * (1.25 - t * 0.35 + top * 0.28);
      col[i * 3 + 1] = sun * (1.3 - t * 0.45 + top * 0.1);
      col[i * 3 + 2] = sun * (1.3 - t * 0.35 + top * 0.04);
    }
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  };
  const add = (geo, key, color, x, y, z, far) => {
    const m = mat('bd:' + key, () => new THREE.MeshBasicMaterial({ color, vertexColors: true, fog: false }));
    const mesh = new THREE.Mesh(geo, m);
    mesh.position.set(x, y, z);
    mesh.renderOrder = -1;
    group.add(mesh);
    out.push({ m, base: new THREE.Color(color), far });
    return mesh;
  };
  if (merapi) {
    const [x, z, rad, h] = merapi;
    // profil lereng cekung khas gunung api strato
    const prof = [[1.25, 0], [0.86, 0.12], [0.58, 0.3], [0.38, 0.5], [0.24, 0.68], [0.15, 0.82], [0.1, 0.94], [0.075, 1], [0.035, 0.97]];
    const geo = new THREE.LatheGeometry(prof.map(([r, y]) => new THREE.Vector2(r * rad, y * h)), 56);
    const p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const a = Math.atan2(p.getZ(i), p.getX(i)), t = p.getY(i) / h;
      const k = 1 + Math.sin(a * 7 + t * 5) * 0.07 * (1 - t) + Math.sin(a * 19 + 1) * 0.035;
      p.setXYZ(i, p.getX(i) * k, p.getY(i) + (t > 0.9 ? Math.sin(a * 5) * h * 0.018 : 0), p.getZ(i) * k);
    }
    shade(geo, h, { rock: true });
    add(geo, 'merapi', '#34434c', x, -6, z, 0.34);
    out.summit = new THREE.Vector3(x, h - 6, z);
    const smoke = mat('bd:smoke', () => new THREE.SpriteMaterial({ map: tex.puff(), color: '#c9c2bd', transparent: true, opacity: 0.7, depthWrite: false, fog: false }));
    for (let i = 0; i < 9; i++) {
      const s = new THREE.Sprite(smoke);
      s.position.set(x + i * i * 1.3, h + i * 9, z);
      s.scale.setScalar(rad * 0.11 + i * 7);
      group.add(s);
    }
  }
  if (hills) {
    for (let i = 0; i < 30; i++) {
      const a = (i / 30) * Math.PI * 2;
      if (Math.abs(Math.sin(a) + 1) < 0.15) continue;
      const r = 700 + ((i * 97) % 110);
      const h = 30 + ((i * 53) % 50);
      const geo = new THREE.SphereGeometry(1, 24, 8, 0, Math.PI * 2, 0, Math.PI / 2);
      geo.scale(130 + ((i * 31) % 60), h, 90);
      const p = geo.attributes.position;
      for (let k = 0; k < p.count; k++) p.setY(k, p.getY(k) * (1 + Math.sin(p.getX(k) * 0.07 + i) * 0.22));
      shade(geo, h * 1.2);
      add(geo, 'hill' + (i % 2), i % 2 ? '#2f473c' : '#3a5247', Math.cos(a) * r, -8, Math.sin(a) * r, i % 2 ? 0.45 : 0.6);
    }
  }
  return out;
}
