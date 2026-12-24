// Borobudur: 3 teras persegi (Rupadhatu) di atas kaki candi (Kamadhatu), 3 teras bundar (Arupadhatu).
import * as THREE from 'three';
import { Region } from './region.js';
import { makeBackdrop } from './city.js';
import { M, bundle, Box, Cyl, Sph, Cone } from '../gfx/builder.js';
import { instanced, instancedTrees } from '../models.js';
import { rng } from '../util.js';

// setengah lebar tiap teras dan tinggi lantainya
const SQ = [[30, 2], [25, 4.5], [21, 7], [17, 9.5]];
const CIR = [[13.8, 11.4], [10.4, 13.2], [7.4, 15]];
const STAIR = 2.6;
export const BORO_TIERS = SQ.concat(CIR);

export function boroHeight(x, z) {
  const ax = Math.abs(x), az = Math.abs(z);
  const d = Math.max(ax, az), r = Math.hypot(x, z);
  const stair = Math.min(ax, az) < 2.1;
  let h = 0;
  for (let i = 0; i < SQ.length; i++) {
    const [e, y] = SQ[i];
    const below = i ? SQ[i - 1][1] : 0;
    if (d <= e) h = y;
    else if (stair && d <= e + STAIR) h = Math.max(h, y + (below - y) * ((d - e) / STAIR));
  }
  for (let i = 0; i < CIR.length; i++) {
    const [e, y] = CIR[i];
    const below = i ? CIR[i - 1][1] : SQ[SQ.length - 1][1];
    if (r <= e) h = y;
    else if (stair && r <= e + STAIR * 0.9) h = Math.max(h, y + (below - y) * ((r - e) / (STAIR * 0.9)));
  }
  return h;
}

export function buildBorobudur(game) {
  const R = new Region('borobudur', game);
  const rand = rng(825);
  R.bounds = { minX: -120, maxX: 120, minZ: -120, maxZ: 120 };
  R.spawn = { x: 74, z: 6, yaw: -Math.PI / 2 };
  R.mapBg = '#35533f';
  R.heightAt = boroHeight;
  const B = R.batch;

  B.plane(M.ground, 0, -0.04, 0, 600, 600, '#6f8f4c', 7);
  B.plane(M.paving, 0, 0.0, 0, 84, 84, '#b9ad92', 3);
  B.plane(M.paving, 62, 0.01, 0, 44, 8, '#cbbd9c', 3);
  R.mapRect(-42, -42, 42, 42, '#b9ad92');
  R.mapRect(40, -4, 84, 4, '#d9d2c2');

  const gap = 2.4;
  SQ.forEach(([e, y], i) => {
    const below = i ? SQ[i - 1][1] : 0;
    const h = y - below;
    // badan teras: dinding relief, lantai andesit
    B.box(M.relief, 0, below + h / 2, 0, e * 2, h, e * 2, '#e8e2d6', { tu: 8, tv: h });
    B.box(M.stone, 0, y - 0.04, 0, e * 2 + 0.3, 0.12, e * 2 + 0.3, '#cfc9bd', { tu: 6, tv: 6 });
    R.mapRect(-e, -e, e, e, ['#8a857b', '#98938a', '#a6a198', '#b4afa5'][i]);
    // langkan (pagar) di tepi, dengan celah tangga
    for (const s of [-1, 1]) {
      for (const half of [-1, 1]) {
        const len = e - gap, mid = half * (gap + len / 2);
        B.box(M.stone, mid, y + 0.35, s * (e - 0.25), len, 0.7, 0.5, '#bdb7ab', { tu: 3, tv: 3 });
        B.box(M.stone, s * (e - 0.25), y + 0.35, mid, 0.5, 0.7, len, '#bdb7ab', { tu: 3, tv: 3 });
      }
    }
    // gapura di puncak tangga
    for (const [dx, dz, ry] of [[1, 0, Math.PI / 2], [-1, 0, Math.PI / 2], [0, 1, 0], [0, -1, 0]]) {
      const gx = dx * e, gz = dz * e;
      const px = Math.cos(ry), pz = -Math.sin(ry);
      for (const s of [-1, 1]) {
        B.box(M.stone, gx + px * s * 2.5, y + 1.4, gz + pz * s * 2.5, 0.7, 2.8, 0.7, '#aaa499', { tu: 3, tv: 3 });
        R.solidCircle(gx + px * s * 2.6, gz + pz * s * 2.6, 0.3, y + 3);
      }
      B.box(M.stone, gx, y + 3.05, gz, 5.8, 0.55, 0.85, '#aaa499', { ry, tu: 3, tv: 3 });
      B.cone(M.stone, gx, y + 3.75, gz, 0.75, 0.9, '#aaa499', { seg: 4, ry: ry + Math.PI / 4 });
    }
  });
  CIR.forEach(([e, y], i) => {
    const below = i ? CIR[i - 1][1] : SQ[3][1];
    B.cyl(M.stone, 0, (y + below) / 2, 0, e, e, y - below, '#c6c0b4', { seg: 64 });
    R.mapCircle(0, 0, e, ['#bdb8ae', '#c8c3b9', '#d3cec4'][i]);
  });
  // anak tangga
  for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    for (let d = 7.6; d < 32.6; d += 0.45) {
      const x = dx * d, z = dz * d;
      const top = boroHeight(x, z);
      const next = boroHeight(dx * (d + 0.45), dz * (d + 0.45));
      if (Math.abs(top - next) < 0.02) continue;
      const h = Math.min(top, 2.6);
      // di teras bundar tangganya sempit, lewat di antara dua stupa
      const w = d < 16.2 ? 1.1 : 4.2;
      B.box(M.stone, x, top - h / 2 - 0.02, z, dx ? 0.46 : w, h, dx ? w : 0.46, '#d6d0c4', { tu: 3, tv: 3 });
    }
  }

  // arca Buddha dalam relung sepanjang langkan
  const niche = bundle([
    [Box(0.95, 0.3, 0.75), '#918c83', 0, 0.15, 0],
    [Box(0.14, 1.25, 0.6), '#918c83', -0.45, 0.9, 0],
    [Box(0.14, 1.25, 0.6), '#918c83', 0.45, 0.9, 0],
    [Box(0.95, 1.25, 0.14), '#7d786f', 0, 0.9, -0.28],
    [Cone(0.62, 0.7, 4), '#918c83', 0, 1.85, 0, Math.PI / 4],
    [Sph(0.24, 8), '#a39e93', 0, 0.45, 0.02],
    [Box(0.55, 0.18, 0.36), '#a39e93', 0, 0.38, 0.05],
    [Sph(0.13, 8), '#a39e93', 0, 0.82, 0.02],
  ]).geometry;
  const niches = [];
  for (const [e, y] of SQ.slice(1)) {
    for (let t = -e + 2.2; t <= e - 2; t += 2.9) {
      if (Math.abs(t) < 3.8) continue;
      niches.push([t, y + 0.65, e - 0.3, 0, 0.75], [t, y + 0.65, -e + 0.3, Math.PI, 0.75], [e - 0.3, y + 0.65, t, Math.PI / 2, 0.75], [-e + 0.3, y + 0.65, t, -Math.PI / 2, 0.75]);
    }
  }
  instanced(R.group, niche, M.flat, niches);

  // stupa berlubang: 32 + 24 + 16 = 72
  const bell = [];
  const profile = [[0.78, 0], [0.78, 0.18], [0.66, 0.24], [0.68, 0.5], [0.6, 0.85], [0.44, 1.12], [0.2, 1.28], [0.0, 1.3]].map(([x, y]) => new THREE.Vector2(x, y));
  bell.push([new THREE.LatheGeometry(profile, 14), '#a7a297']);
  for (let k = 0; k < 8; k++) {
    const a = (k / 8) * 6.283;
    for (const yy of [0.48, 0.82]) bell.push([Box(0.17, 0.17, 0.05), '#35322d', Math.sin(a) * (yy > 0.6 ? 0.6 : 0.67), yy, Math.cos(a) * (yy > 0.6 ? 0.6 : 0.67), a, 0, Math.PI / 4]);
  }
  bell.push([Box(0.36, 0.24, 0.36), '#98938a', 0, 1.4, 0], [Cone(0.14, 0.55, 8), '#98938a', 0, 1.78, 0]);
  const bellGeo = bundle(bell).geometry;
  const stupas = [];
  // setengah jarak dari sumbu: tangga tetap bisa dilewati di antara dua stupa
  [[32, 11.9, 11.4], [24, 8.8, 13.2], [16, 5.4, 15]].forEach(([n, rad, y], ring) => {
    for (let k = 0; k < n; k++) {
      const a = ((k + 0.5) / n) * Math.PI * 2;
      const x = Math.cos(a) * rad, z = Math.sin(a) * rad;
      stupas.push([x, y, z, -a, ring === 2 ? 0.7 : 0.76]);
      R.solidCircle(x, z, 0.3, y + 2);
    }
  });
  instanced(R.group, bellGeo, M.flat, stupas);
  R.stupaCount = stupas.length;

  // stupa induk
  const main = [[3.4, 0], [3.4, 0.6], [2.9, 0.8], [3, 1.8], [2.6, 3.4], [1.8, 4.5], [0.7, 5.1], [0, 5.15]].map(([x, y]) => new THREE.Vector2(x, y));
  const mg = new THREE.LatheGeometry(main, 32);
  mg.translate(0, 15, 0);
  B.add(mg, M.stone, '#c2bcb0');
  B.box(M.stone, 0, 20.6, 0, 1.7, 1, 1.7, '#b1aca1', { tu: 3, tv: 3 });
  B.cone(M.stone, 0, 23, 0, 0.7, 4, '#b1aca1', { seg: 8 });
  R.solidCircle(0, 0, 3.5);

  // Jangan menyentuh stupa: aksi "iseng" memberi teguran.
  R.action({ x: 0, z: 4.6, r: 1.6, y: 15, label: 'Panjat stupa (jangan!)', use: () => game.vandal() });
  R.action({ x: 4.7, z: -2.2, r: 1.4, y: 15, label: 'Amati stupa induk', use: () => game.readFact('stupa') });

  R.board(46, -7, Math.PI / 2, 'borobudur');
  R.board(46, 7, Math.PI / 2, 'dhatu');
  R.board(-36, 8, Math.PI / 2, 'restorasi');
  R.board(8, 40, Math.PI, 'pradaksina');

  // gapura masuk & pagar
  for (const z of [-5.5, 5.5]) {
    B.block(M.bata, 56, 0, z, 2, 4.5, 3, '#a89890', { tu: 3, tv: 3 });
    B.cone(M.flat, 56, 5.3, z, 1.6, 1.6, '#7d3b2a', { seg: 4, ry: Math.PI / 4 });
    R.solidBox(55, z - 1.5, 57, z + 1.5);
  }
  R.sign('CANDI BOROBUDUR', 57.2, 3.4, -5.5, Math.PI / 2, 2.9, 0.9, { bg: '#f5e6c4', fg: '#2a1b10' });

  const trees = { round: [], palm: [], pine: [] };
  for (let i = 0; i < 700; i++) {
    const x = rand.range(-118, 118), z = rand.range(-118, 118);
    if (Math.max(Math.abs(x), Math.abs(z)) < 46) continue;
    if (x > 40 && Math.abs(z) < 16) continue;
    const k = rand.pick(['round', 'round', 'palm']);
    trees[k].push([x, 0, z, 1]);
    R.solidCircle(x, z, 0.3);
  }
  for (const k of Object.keys(trees)) instancedTrees(R.group, k, trees[k], 5);
  R.lamps([[50, -4.6, -Math.PI / 2], [66, 4.6, Math.PI / 2], [-40, -40, 0], [40, 40, Math.PI], [-40, 40, 0], [40, -40, Math.PI]]);
  R.halte(88, -5, 0);
  R.stall(70, 13, Math.PI, 'Es Dawet', 6000, 'dawet');
  R.parking.push({ type: 'andong', x: 64, z: -11, yaw: -Math.PI / 2 });
  R.parking.push({ type: 'motor', x: 80, z: 11, yaw: -Math.PI / 2, color: '#3c8c5c' });
  R.poi('candi', 'Stupa Induk', 0, 0, '#f5e6c4', '▲');
  R.backdrop = makeBackdrop(R.group, { merapi: [520, -520, 250, 150] });

  R.card('kaki', -38, -36, 'borobudur');
  R.card('lorong', -23, 23, 'dhatu', 4.5);
  R.card('puncak', -9, -8, 'stupa', boroHeight(-9, -8));
  R.card('taman', 62, -30, 'restorasi');

  R.finish();
  return R;
}
