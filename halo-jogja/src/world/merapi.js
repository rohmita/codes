// Lereng Merapi: desa, jalur evakuasi, barak pengungsian, Kali Gendol, dan bunker.
import * as THREE from 'three';
import { Region } from './region.js';
import { makeBackdrop } from './city.js';
import { M, bundle, Box, Cyl, Cone, Sph, mat } from '../gfx/builder.js';
import { instancedTrees } from '../models.js';
import * as tex from '../gfx/textures.js';
import { rng, noise2, clamp, smooth } from '../util.js';

export const riverX = (z) => 48 + Math.sin(z / 34) * 9;

export function merapiHeight(x, z) {
  const slope = Math.max(0, 70 - z) * 0.095;
  const bump = (noise2(x * 0.03, z * 0.03) - 0.5) * 3 * clamp((70 - z) / 60, 0, 1);
  const d = Math.abs(x - riverX(z));
  const cut = z < 100 ? -4.2 * (1 - smooth(4, 12, d)) : 0;
  return slope + bump + cut;
}

export const VILLAGERS = [
  { name: 'Mbah Rejo', x: -48, z: -42, head: 'blangkon' },
  { name: 'Bu Sumi', x: 12, z: -74, head: 'kerudung' },
  { name: 'Pak Darto', x: -92, z: -20, head: 'caping' },
  { name: 'Dik Ayu', x: -18, z: -12, head: 'long' },
  { name: 'Mas Seno', x: 26, z: -34, head: 'hair' },
];

export function buildMerapi(game) {
  const R = new Region('merapi', game);
  const rand = rng(2010);
  R.bounds = { minX: -130, maxX: 130, minZ: -140, maxZ: 140 };
  R.spawn = { x: 6, z: 116, yaw: Math.PI };
  R.mapBg = '#3c5a3c';
  R.heightAt = merapiHeight;
  R.barak = { x: -34, z: 108 };
  const B = R.batch;

  // medan
  const geo = new THREE.PlaneGeometry(520, 520, 208, 208);
  geo.rotateX(-Math.PI / 2);
  const p = geo.attributes.position;
  const col = new Float32Array(p.count * 3);
  const c = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i);
    p.setY(i, merapiHeight(x, z) - 0.02);
    const d = Math.abs(x - riverX(z));
    if (d < 10 && z < 100) c.set('#8b857c').offsetHSL(0, 0, (noise2(x, z) - 0.5) * 0.1);
    else {
      c.set('#587c3c').lerp(new THREE.Color('#8a8a6a'), smooth(-60, -130, z));
      c.offsetHSL(0, 0, (noise2(x * 0.15, z * 0.15) - 0.5) * 0.1);
    }
    col.set([c.r, c.g, c.b], i * 3);
    geo.attributes.uv.setXY(i, x / 7, z / 7);
  }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  geo.computeVertexNormals();
  const ground = new THREE.Mesh(geo, M.ground);
  ground.receiveShadow = true;
  R.group.add(ground);

  // jalan mengikuti medan
  const dirt = mat('dirt', () => new THREE.MeshStandardMaterial({ map: tex.asphalt(), color: '#ffe6b8', roughness: 1, polygonOffset: true, polygonOffsetFactor: -3 }));
  const road = (pts, w = 6) => {
    const pos = [], uv = [], idx = [];
    let n = 0, len = 0;
    for (let s = 0; s < pts.length - 1; s++) {
      const [ax, az] = pts[s], [bx, bz] = pts[s + 1];
      const L = Math.hypot(bx - ax, bz - az), steps = Math.ceil(L / 3);
      const nx = -(bz - az) / L, nz = (bx - ax) / L;
      for (let i = s ? 1 : 0; i <= steps; i++) {
        const t = i / steps, x = ax + (bx - ax) * t, z = az + (bz - az) * t;
        for (const k of [-0.5, -0.17, 0.17, 0.5]) {
          const px = x + nx * w * k, pz = z + nz * w * k;
          pos.push(px, merapiHeight(px, pz) + 0.14, pz);
          uv.push((k + 0.5) * w / 6, (len + L * t) / 6);
        }
        if (n) for (let q = 0; q < 3; q++) {
          const a = (n - 1) * 4 + q, b = n * 4 + q;
          idx.push(a, b, a + 1, a + 1, b, b + 1);
        }
        n++;
        R.mapCircle(x, z, w / 2, '#d9cfb8');
      }
      len += L;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx);
    g.computeVertexNormals();
    // pastikan menghadap atas
    if (g.attributes.normal.getY(0) < 0) {
      for (let i = 0; i < idx.length; i += 3) [idx[i + 1], idx[i + 2]] = [idx[i + 2], idx[i + 1]];
      g.setIndex(idx);
      g.computeVertexNormals();
    }
    const m = new THREE.Mesh(g, dirt);
    m.receiveShadow = true;
    R.group.add(m);
  };
  for (let z = -130; z < 100; z += 6) R.mapCircle(riverX(z), z, 7, '#9a9388');
  road([[0, 135], [0, 60], [-4, 10], [-8, -30], [2, -70], [0, -105]]);
  road([[-8, -30], [-45, -38], [-90, -18]]);
  road([[-4, 10], [-22, -8]], 4);
  road([[-8, -30], [26, -36]], 4);
  road([[0, 60], [-34, 96], [-34, 108]]);
  road([[-45, -38], [-68, -84]], 4);

  // rumah desa
  const house = (x, z, ry = 0) => {
    const y = merapiHeight(x, z);
    B.block(M.facade(2), x, y - 0.6, z, 8, 3.6, 6, rand.pick(['#e8d8b8', '#d99b72', '#b9c7b2', '#f1e6cd']), { tu: 12, tv: 12.8 });
    B.hipRoof(x, y + 3, z, 8, 6, 2.2, rand.pick(['#9c452a', '#7d3b2a', '#6f4436']), { over: 1 });
    R.solidBox(x - 4, z - 3, x + 4, z + 3, y + 6);
    R.mapRect(x - 4, z - 3, x + 4, z + 3, '#a5632f');
  };
  for (const [x, z] of [[-58, -46], [-40, -50], [20, -82], [-12, -84], [-104, -24], [-90, -6], [-28, -18], [-26, 4], [36, -42], [14, -22], [-60, -22], [14, 20], [-20, 34], [16, 58]]) house(x, z);

  // barak pengungsian
  const by = merapiHeight(-34, 112);
  B.block(M.flat, -34, by - 0.4, 114, 26, 0.6, 18, '#b9b2a2');
  for (const dx of [-12, 12]) for (const dz of [-8, 8]) {
    B.cyl(M.flat, -34 + dx, by + 2, 114 + dz, 0.18, 0.18, 4, '#3d5c8a');
  }
  B.hipRoof(-34, by + 4, 114, 26, 18, 3, '#2f5f9e', { over: 0.8 });
  for (let i = 0; i < 6; i++) B.block(M.flat, -44 + i * 4, by + 0.2, 117, 2.4, 0.35, 5, ['#c94f3f', '#3c8c5c', '#d9a441'][i % 3]);
  R.sign('BARAK PENGUNGSIAN', -34, by + 3.5, 104.9, Math.PI, 11, 1.3, { bg: '#1f6a3f', fg: '#fff' });
  R.mapRect(-47, 105, -21, 123, '#4f8fd0');
  R.poi('barak', 'Barak Pengungsian', -34, 112, '#4fc3ff', 'H');

  // rambu jalur evakuasi
  for (const [x, z, ry] of [[4.5, 30, 0], [4.5, -24, 0], [-48, -33, Math.PI / 2], [6, -88, 0], [4.5, 76, 0]]) {
    const y = merapiHeight(x, z);
    B.cyl(M.flat, x, y + 0.9, z, 0.07, 0.07, 1.8, '#888');
    R.sign('JALUR EVAKUASI ▶', x, y + 2.1, z, ry, 2.8, 0.7, { bg: '#1f8a4c', fg: '#fff' });
  }

  // bunker Kaliadem
  const ky = merapiHeight(-70, -90);
  B.sphere(M.stone, -70, ky - 0.6, -92, 5, '#8a857b', { sy: 0.55, seg: 16 });
  B.block(M.stone, -70, ky - 0.3, -86.5, 3.4, 2.6, 2, '#77736c', { tu: 3, tv: 3 });
  B.box(M.flat, -70, ky + 0.8, -85.45, 1.5, 1.8, 0.1, '#141210');
  R.solidCircle(-70, -92, 4.8, ky + 4);
  R.sign('BUNKER KALIADEM', -70, ky + 3.2, -85.4, 0, 4, 0.7, { bg: '#4a3320', fg: '#f5e6c4' });
  R.poi('bunker', 'Bunker Kaliadem', -70, -90, '#bbbbbb', 'B');

  // batu-batu lahar
  for (let i = 0; i < 120; i++) {
    const z = rand.range(-130, 90), x = riverX(z) + rand.range(-9, 9), s = rand.range(0.4, 1.8);
    B.sphere(M.stone, x, merapiHeight(x, z), z, s, '#8d8880', { sy: 0.65, seg: 6 });
    if (s > 0.9) R.solidCircle(x, z, s * 0.8, merapiHeight(x, z) + s);
  }

  const trees = { pine: [], palm: [], round: [] };
  const nearRoad = (x, z) => (Math.abs(x + 3) < 12 && z > -112) || (z > -60 && z < 0 && x > -96 && x < 30) || (x > -52 && x < -16 && z > 55) || (x > -76 && x < -40 && z < -30 && z > -96);
  for (let i = 0; i < 900; i++) {
    const x = rand.range(-128, 128), z = rand.range(-138, 138);
    if (nearRoad(x, z) || Math.abs(x - riverX(z)) < 13) continue;
    const k = z < -50 ? 'pine' : rand.pick(['round', 'palm', 'pine', 'round']);
    trees[k].push([x, merapiHeight(x, z) - 0.2, z, 1]);
    R.solidCircle(x, z, 0.3, merapiHeight(x, z) + 8);
  }
  for (const k of Object.keys(trees)) instancedTrees(R.group, k, trees[k], 21);

  R.board(9, 100, -Math.PI / 2, 'merapi');
  R.board(9, 88, -Math.PI / 2, 'status');
  R.board(-18, 104, 0, 'mitigasi');
  R.halte(9, 122, -Math.PI / 2);
  R.stall(14, 108, -Math.PI / 2, 'Wedang Ronde', 7000, 'ronde');
  R.lamps([[5, 112, Math.PI], [-5, 70, 0], [-28, 100, Math.PI], [3, 30, Math.PI], [-12, -30, 0], [-50, -40, 0]]);
  R.parking.push(
    { type: 'jeep', x: -5, z: 108, yaw: Math.PI, tag: 'jeep' },
    { type: 'jeep', x: -5, z: 98, yaw: Math.PI, color: '#b9472f' },
    { type: 'motor', x: 4, z: 92, yaw: Math.PI, color: '#2f6b8f' },
  );

  R.backdrop = makeBackdrop(R.group, { merapi: [0, -470, 260, 210] });

  R.card('bunker', -62, -86, 'merapi');
  R.card('hulu', 2, -112, 'status');
  R.card('barak', -52, 122, 'mitigasi');
  R.card('kali', riverX(20), 20, 'merapi');

  R.finish();
  return R;
}
