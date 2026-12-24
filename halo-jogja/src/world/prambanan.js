// Prambanan: tiga candi Trimurti menghadap timur, tiga candi wahana di depannya.
import * as THREE from 'three';
import { Region } from './region.js';
import { makeBackdrop } from './city.js';
import { M, bundle, Box, Cyl, Sph, Cone } from '../gfx/builder.js';
import { instanced, instancedTrees, arcaModel } from '../models.js';
import { rng } from '../util.js';

export const NICHES = {
  timur: { x: 7.6, z: 0, label: 'Ruang Timur' },
  selatan: { x: 0, z: 7.6, label: 'Ruang Selatan' },
  barat: { x: -7.6, z: 0, label: 'Ruang Barat' },
  utara: { x: 0, z: -7.6, label: 'Ruang Utara' },
};
const PY = 3; // tinggi selasar Candi Siwa
const EDGE = 10;

export function buildPrambanan(game) {
  const R = new Region('prambanan', game);
  const rand = rng(856);
  R.bounds = { minX: -120, maxX: 120, minZ: -110, maxZ: 110 };
  R.spawn = { x: 70, z: 6, yaw: -Math.PI / 2 };
  R.mapBg = '#35533f';
  R.heightAt = (x, z) => {
    const ax = Math.abs(x), az = Math.abs(z), d = Math.max(ax, az);
    if (d <= EDGE) return PY;
    if (Math.min(ax, az) < 2.2 && d <= EDGE + 3.4) return PY * (1 - (d - EDGE) / 3.4);
    return 0;
  };
  const B = R.batch;
  B.plane(M.ground, 0, -0.04, 0, 600, 600, '#748f4b', 7);
  B.plane(M.paving, 6, 0.0, 0, 92, 96, '#bfb195', 3);
  B.plane(M.paving, 72, 0.01, 0, 40, 7, '#cbbd9c', 3);
  R.mapRect(-40, -48, 52, 48, '#bfb195');
  R.mapRect(52, -3.5, 90, 3.5, '#d9d2c2');

  // Menara candi bertingkat dengan mahkota ratna.
  const ratna = bundle([
    [Cyl(0.42, 0.5, 0.3, 8), '#8f8a80', 0, 0.15, 0],
    [Sph(0.42, 8), '#a29d92', 0, 0.62, 0],
    [Cone(0.17, 0.75, 8), '#8f8a80', 0, 1.28, 0],
  ]).geometry;
  const ratnas = [];
  const tower = (cx, cz, base, half, height, tiers) => {
    B.block(M.relief, cx, base, cz, half * 2, height * 0.26, half * 2, '#d9d4c9', { tu: 8, tv: height * 0.26 });
    // bilik menonjol di empat sisi
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const x = cx + dx * half, z = cz + dz * half, w = half * 0.85;
      B.block(M.stone, x, base, z, dx ? 0.9 : w, height * 0.19, dx ? w : 0.9, '#bcb6aa', { tu: 3, tv: 3 });
      B.box(M.flat, x + dx * 0.46, base + height * 0.075, z + dz * 0.46, dx ? 0.05 : w * 0.45, height * 0.13, dx ? w * 0.45 : 0.05, '#1d1a16');
      B.cone(M.stone, x, base + height * 0.19 + 0.7, z, w * 0.62, 1.5, '#aaa499', { seg: 4, ry: Math.PI / 4 });
    }
    let y = base + height * 0.26, h = half;
    const th = (height * 0.62) / tiers;
    for (let i = 0; i < tiers; i++) {
      B.block(M.stone, cx, y, cz, h * 2.18, th * 0.22, h * 2.18, '#d2ccc0', { tu: 4, tv: 4 });
      B.block(M.stone, cx, y + th * 0.22, cz, h * 1.65, th * 0.78, h * 1.65, '#b4aea2', { tu: 4, tv: 4 });
      for (let k = -1; k <= 1; k++) {
        const s = h * 0.98, q = k * h * 0.66;
        const sc = Math.max(0.45, h / 5);
        ratnas.push([cx + q, y + th * 0.22, cz + s, 0, sc], [cx + q, y + th * 0.22, cz - s, 0, sc]);
        if (k === 0) ratnas.push([cx + s, y + th * 0.22, cz, 0, sc], [cx - s, y + th * 0.22, cz, 0, sc]);
      }
      y += th;
      h *= 0.78;
    }
    B.cyl(M.stone, cx, y + height * 0.03, cz, h * 0.8, h, height * 0.06, '#a9a398', { seg: 10 });
    ratnas.push([cx, y + height * 0.06, cz, 0, Math.max(1, half * 0.42)]);
    R.mapRect(cx - half, cz - half, cx + half, cz + half, '#6f6a60');
  };
  const shrine = (cx, cz, half, height, tiers) => {
    B.block(M.stone, cx, 0, cz, half * 2 + 3, 1.4, half * 2 + 3, '#c6c0b4', { tu: 4, tv: 4 });
    tower(cx, cz, 1.4, half, height, tiers);
    R.solidBox(cx - half - 1.5, cz - half - 1.5, cx + half + 1.5, cz + half + 1.5);
  };

  // Candi Siwa: selasar yang bisa dinaiki
  B.block(M.relief, 0, 0, 0, EDGE * 2, PY - 0.05, EDGE * 2, '#d9d4c9', { tu: 8, tv: PY });
  B.box(M.stone, 0, PY - 0.04, 0, EDGE * 2 + 0.3, 0.1, EDGE * 2 + 0.3, '#cfc9bd', { tu: 5, tv: 5 });
  for (const s of [-1, 1]) {
    for (const h of [-1, 1]) {
      const len = EDGE - 2.4, mid = h * (2.4 + len / 2);
      B.box(M.stone, mid, PY + 0.45, s * (EDGE - 0.25), len, 0.9, 0.5, '#bdb7ab', { tu: 3, tv: 3 });
      B.box(M.stone, s * (EDGE - 0.25), PY + 0.45, mid, 0.5, 0.9, len, '#bdb7ab', { tu: 3, tv: 3 });
    }
  }
  for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    for (let k = 0; k < 8; k++) {
      const d = EDGE + 0.2 + k * 0.43, top = PY * (1 - (d - EDGE) / 3.4);
      B.box(M.stone, dx * d, Math.max(0.1, top) / 2, dz * d, dx ? 0.45 : 4.4, Math.max(0.1, top), dx ? 4.4 : 0.45, '#d6d0c4', { tu: 3, tv: 3 });
    }
    for (const s of [-1, 1]) {
      const x = dx * (EDGE + 1.6) + (dz ? s * 2.5 : 0), z = dz * (EDGE + 1.6) + (dx ? s * 2.5 : 0);
      B.box(M.stone, x, 1.2, z, dx ? 3.4 : 0.5, 2.4, dx ? 0.5 : 3.4, '#aaa499', { tu: 3, tv: 3 });
      R.solidBox(x - (dx ? 1.7 : 0.25), z - (dx ? 0.25 : 1.7), x + (dx ? 1.7 : 0.25), z + (dx ? 0.25 : 1.7), 3.6);
    }
  }
  tower(0, 0, PY, 5.4, 34, 6);
  R.solidBox(-5.9, -5.9, 5.9, 5.9);
  // Siwa sudah ada di ruang timur; tiga ruang lain kosong sampai arcanya pulang.
  const siwa = arcaModel('siwa');
  siwa.position.set(6.3, PY, 0);
  siwa.rotation.y = Math.PI / 2;
  siwa.scale.setScalar(1.3);
  R.group.add(siwa);
  R.niches = {};
  for (const [k, n] of Object.entries(NICHES)) {
    if (k === 'timur') continue;
    B.block(M.stone, n.x * 0.83, PY, n.z * 0.83, 1.2, 0.3, 1.2, '#a8a296', { tu: 2, tv: 2 });
    R.niches[k] = { x: n.x * 0.83, y: PY + 0.3, z: n.z * 0.83, yaw: Math.atan2(n.x, n.z) };
  }

  shrine(0, 32, 4.6, 22, 5); // Brahma (selatan)
  shrine(0, -32, 4.6, 22, 5); // Wisnu (utara)
  shrine(30, 0, 2.8, 15, 4); // Nandi
  shrine(30, 32, 2.4, 13, 4); // Angsa
  shrine(30, -32, 2.4, 13, 4); // Garuda
  instanced(R.group, ratna, M.flat, ratnas);

  R.sign('CANDI BRAHMA', 6.3, 1.0, 32, Math.PI / 2, 3, 0.55, { bg: '#4a3320', fg: '#f5e6c4' });
  R.sign('CANDI WISNU', 6.3, 1.0, -32, Math.PI / 2, 3, 0.55, { bg: '#4a3320', fg: '#f5e6c4' });
  R.sign('CANDI SIWA', 13.45, 0.8, 4, Math.PI / 2, 2.6, 0.55, { bg: '#4a3320', fg: '#f5e6c4' });
  R.sign('WAHANA NANDI', 30, 1.0, 4.4, 0, 2.8, 0.55, { bg: '#4a3320', fg: '#f5e6c4' });
  R.sign('WAHANA ANGSA', 34, 1.0, 32, Math.PI / 2, 2.8, 0.55, { bg: '#4a3320', fg: '#f5e6c4' });
  R.sign('WAHANA GARUDA', 34, 1.0, -32, Math.PI / 2, 2.8, 0.55, { bg: '#4a3320', fg: '#f5e6c4' });
  R.sign('U ▲ UTARA', 15, 1.4, -12, Math.PI / 2, 2.6, 0.8, { bg: '#f5e6c4', fg: '#7a2318' });
  B.cyl(M.flat, 14.9, 0.55, -12, 0.08, 0.08, 1.1, '#4a3320');

  // pagar halaman pusat
  const wall = (x0, z0, x1, z1) => {
    B.block(M.stone, (x0 + x1) / 2, 0, (z0 + z1) / 2, x1 - x0, 1.6, z1 - z0, '#bcb6aa', { tu: 3, tv: 3 });
    R.solidBox(x0, z0, x1, z1);
    R.mapRect(x0, z0, x1, z1, '#8a857b');
  };
  wall(-42, -50, -3, -49); wall(3, -50, 52, -49); wall(-42, 49, -3, 50); wall(3, 49, 52, 50);
  wall(-42, -50, -41, -3); wall(-42, 3, -41, 50); wall(52, -50, 53, -4); wall(52, 4, 53, 50);
  for (const [x, z] of [[52.5, -4.6], [52.5, 4.6]]) {
    B.block(M.stone, x, 0, z, 1.8, 3.8, 1.8, '#aaa499', { tu: 3, tv: 3 });
    B.cone(M.stone, x, 4.4, z, 1.2, 1.2, '#aaa499', { seg: 4, ry: Math.PI / 4 });
  }
  // reruntuhan perwara
  for (let i = 0; i < 170; i++) {
    const x = rand.range(-80, 70), z = rand.range(-86, 86);
    if ((x > -46 && x < 57 && Math.abs(z) < 54) || (x > 40 && Math.abs(z) < 12)) continue;
    const s = rand.range(0.8, 2.6);
    B.block(M.stone, x, 0, z, s, s * rand.range(0.3, 0.9), s * rand.range(0.7, 1.3), '#b6b0a4', { ry: rand.range(0, 1.5), tu: 3, tv: 3 });
    if (rand() < 0.4) B.cone(M.stone, x, s * 0.9, z, s * 0.35, s * 0.6, '#a39e93', { seg: 6 });
    R.solidCircle(x, z, s * 0.6, s);
  }

  const trees = { round: [], palm: [] };
  for (let i = 0; i < 520; i++) {
    const x = rand.range(-118, 118), z = rand.range(-108, 108);
    if ((x > -75 && x < 72 && Math.abs(z) < 82) || (x > 40 && Math.abs(z) < 16)) continue;
    trees[rand.pick(['round', 'round', 'palm'])].push([x, 0, z, 1]);
    R.solidCircle(x, z, 0.3);
  }
  for (const k of Object.keys(trees)) instancedTrees(R.group, k, trees[k], 9);

  // lampu sorot hangat di kaki candi
  R.lamps([[18, -18, 0], [18, 18, 0], [-18, -18, Math.PI], [-18, 18, Math.PI], [58, -5, -Math.PI / 2], [44, 20, Math.PI], [44, -20, Math.PI]]);
  R.board(46, -8, Math.PI / 2, 'prambanan');
  R.board(46, 9, Math.PI / 2, 'trimurti');
  R.board(16, 12, Math.PI / 2, 'arca');
  R.board(-30, 42, Math.PI, 'jonggrang');
  R.halte(86, -5, 0);
  R.stall(68, 13, Math.PI, 'Es Dawet', 6000, 'dawet');
  R.parking.push({ type: 'motor', x: 78, z: 9, yaw: -Math.PI / 2 }, { type: 'gowes', x: 60, z: -11, yaw: -Math.PI / 2 });
  R.poi('siwa', 'Candi Siwa', 0, 0, '#f5e6c4', '▲');
  R.backdrop = makeBackdrop(R.group, { merapi: [-260, -660, 280, 170] });

  R.card('brahma', -12, 38, 'trimurti');
  R.card('wisnu', -12, -38, 'trimurti');
  R.card('nandi', 38, 9, 'arca');
  R.card('reruntuhan', -60, -66, 'jonggrang');

  R.finish();
  return R;
}
