// Parangtritis: gumuk pasir di barat, pantai selatan, tebing di timur.
import * as THREE from 'three';
import { Region } from './region.js';
import { M, bundle, Box, Cyl, Cone, Sph, mat } from '../gfx/builder.js';
import { instancedTrees } from '../models.js';
import { rng, noise2, clamp, smooth } from '../util.js';

export const SEA_Z = 58;
export const RIP = { x0: -24, x1: 6 };

export function parisHeight(x, z) {
  if (z > 40) return -smooth(48, 90, z) * 2.4;
  const dune = clamp((10 - x) / 30, 0, 1) * clamp((34 - z) / 24, 0, 1) * clamp((z + 112) / 20, 0, 1);
  const wave = clamp(Math.sin(x * 0.095 + z * 0.02 + noise2(x * 0.02, z * 0.02) * 3) * 0.75 + noise2(x * 0.045, z * 0.045) * 0.9 - 0.25, 0, 1.15);
  const cliff = smooth(112, 138, x) * 22;
  return dune * wave * 6.8 + cliff;
}

export function buildParangtritis(game) {
  const R = new Region('paris', game);
  const rand = rng(1984);
  R.bounds = { minX: -150, maxX: 135, minZ: -120, maxZ: 96 };
  R.spawn = { x: 52, z: -54, yaw: 0 };
  R.mapBg = '#d9c08a';
  R.heightAt = parisHeight;
  const B = R.batch;

  const geo = new THREE.PlaneGeometry(600, 420, 300, 210);
  geo.rotateX(-Math.PI / 2);
  geo.translate(0, 0, -100);
  const p = geo.attributes.position;
  const col = new Float32Array(p.count * 3);
  const c = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i);
    p.setY(i, parisHeight(x, z) - 0.02);
    c.set('#cdb183');
    if (z > 46) c.lerp(new THREE.Color('#8d7658'), smooth(46, 56, z));
    if (z < -96 || x > 70) c.lerp(new THREE.Color('#6c8a48'), Math.max(smooth(-96, -120, z), smooth(70, 100, x)));
    c.offsetHSL(0, 0, (noise2(x * 0.2, z * 0.2) - 0.5) * 0.07 + Math.min(0.1, parisHeight(x, z) * 0.018) - (z < 30 && x < 10 ? 0.045 : 0));
    col.set([c.r, c.g, c.b], i * 3);
    geo.attributes.uv.setXY(i, x / 9, z / 9);
  }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  geo.computeVertexNormals();
  const ground = new THREE.Mesh(geo, M.ground);
  ground.receiveShadow = true;
  R.group.add(ground);

  // laut bergelombang
  const sea = new THREE.PlaneGeometry(1600, 900, 220, 150);
  sea.rotateX(-Math.PI / 2);
  sea.translate(0, 0, 450 + 50);
  const seaMat = new THREE.MeshStandardMaterial({ color: '#0f5570', roughness: 0.22, metalness: 0.18, transparent: true, opacity: 0.93 });
  const uniforms = { uT: { value: 0 } };
  seaMat.onBeforeCompile = (sh) => {
    sh.uniforms.uT = uniforms.uT;
    sh.vertexShader = 'uniform float uT;\nvarying vec3 vW;\n' + sh.vertexShader.replace(
      '#include <begin_vertex>',
      `#include <begin_vertex>
      float amp = smoothstep(52.0, 90.0, position.z);
      transformed.y += sin(position.z*0.22 - uT*1.8 + sin(position.x*0.03)*2.0)*0.55*amp + sin(position.x*0.11+uT)*0.2*amp;
      vW = transformed;`,
    );
    sh.fragmentShader = 'uniform float uT;\nvarying vec3 vW;\n' + sh.fragmentShader.replace(
      '#include <dithering_fragment>',
      `#include <dithering_fragment>
      float crest = sin(vW.z*0.22 - uT*1.8 + sin(vW.x*0.03)*2.0 + 0.5);
      float foam = smoothstep(0.86,1.0,crest) * (1.0 - smoothstep(75.0,150.0,vW.z));
      foam += (1.0 - smoothstep(51.0, 58.0, vW.z + sin(vW.x*0.2+uT*1.3)*1.6));
      float rip = smoothstep(-28.0,-20.0,vW.x) * (1.0 - smoothstep(2.0,10.0,vW.x));
      foam *= 1.0 - rip*0.85;
      gl_FragColor.rgb = mix(gl_FragColor.rgb, gl_FragColor.rgb*0.72, rip*(1.0-smoothstep(90.0,130.0,vW.z)));
      gl_FragColor.rgb = mix(gl_FragColor.rgb, vec3(0.85,0.9,0.9), clamp(foam,0.0,1.0)*0.75);`,
    );
  };
  const seaMesh = new THREE.Mesh(sea, seaMat);
  seaMesh.position.y = -0.45;
  R.group.add(seaMesh);
  R.animators.push((dt) => { uniforms.uT.value += dt; });
  R.mapRect(-150, SEA_Z - 3, 135, 96, '#2f8fb0');
  R.mapRect(RIP.x0, SEA_Z, RIP.x1, 96, '#b9472f');
  R.mapRect(112, -120, 135, 50, '#6c8a48');
  for (let x = -144; x < 8; x += 8) for (let z = -100; z < 26; z += 8) {
    if (parisHeight(x, z) > 1.6) R.mapCircle(x, z, 5, '#c9a76a');
  }

  // bendera: merah = arus balik, hijau = aman dengan pengawasan
  const flag = (x, z, color) => {
    const y = parisHeight(x, z);
    B.cyl(M.flat, x, y + 1.7, z, 0.07, 0.07, 3.4, '#eee');
    B.box(M.flat, x + 0.7, y + 3, z, 1.3, 0.8, 0.05, color);
  };
  for (let x = RIP.x0; x <= RIP.x1; x += 10) flag(x, 50, '#d9261c');
  for (const x of [-60, -48, 34, 46]) flag(x, 50, '#2fa84f');
  R.sign('⚠ ARUS BALIK — DILARANG BERENANG', -9, 1.8, 46, Math.PI, 11, 1.2, { bg: '#d9261c', fg: '#fff' });
  B.cyl(M.flat, -13, 0.8, 46.1, 0.1, 0.1, 1.6, '#6b4a2c'); B.cyl(M.flat, -5, 0.8, 46.1, 0.1, 0.1, 1.6, '#6b4a2c');

  // warung, gazebo, menara pengawas
  const hut = (x, z, roof, w = 8) => {
    B.hipRoof(x, 2.8, z, w, 5, 1.6, roof, { over: 0.8 });
    for (const dx of [-w / 2 + 0.3, w / 2 - 0.3]) for (const dz of [-2.2, 2.2]) {
      B.cyl(M.flat, x + dx, 1.4, z + dz, 0.1, 0.1, 2.8, '#6b4a2c');
      R.solidCircle(x + dx, z + dz, 0.15);
    }
    B.block(M.flat, x, 0, z - 1.6, w - 1.5, 0.9, 1, '#8a5a32');
    R.solidBox(x - w / 2 + 0.8, z - 2.1, x + w / 2 - 0.8, z - 1.1, 1);
    R.mapRect(x - w / 2, z - 2.5, x + w / 2, z + 2.5, '#a5632f');
  };
  hut(34, -28, '#9c452a');
  hut(48, -28, '#2f6b5e');
  hut(64, -40, '#d9a441', 10);
  hut(34, 26, '#7d3b2a');
  R.sign('SEWA ATV', 41, 3.6, -68.4, 0, 4.4, 1, { bg: '#e2792a', fg: '#2a1b10' });
  B.cyl(M.flat, 38.4, 1.6, -68.5, 0.1, 0.1, 3.2, '#444'); B.cyl(M.flat, 43.6, 1.6, -68.5, 0.1, 0.1, 3.2, '#444');
  for (const [dx, dz] of [[-1.4, -1.4], [1.4, -1.4], [-1.4, 1.4], [1.4, 1.4]]) B.cyl(M.flat, 18 + dx, 2.5, 40 + dz, 0.12, 0.12, 5, '#d8d2c4');
  B.block(M.flat, 18, 5, 40, 3.4, 0.2, 3.4, '#c94f3f');
  B.hipRoof(18, 7, 40, 3, 3, 1, '#c94f3f', { over: 0.6 });
  R.solidCircle(18, 40, 2, 6);
  R.sign('PENGAWAS PANTAI', 18, 5.6, 41.8, 0, 3.4, 0.6, { bg: '#f5e6c4', fg: '#b92f25' });

  const trees = { palm: [], pine: [], round: [] };
  for (let i = 0; i < 260; i++) {
    const x = rand.range(-148, 134), z = rand.range(-118, 36);
    const forest = z < -100 || x > 92;
    if (!forest && !(x > 20 && rand() < 0.18)) continue;
    if (x > 30 && x < 72 && z > -74 && z < 34) continue;
    const k = x > 92 ? 'round' : rand.pick(['palm', 'pine']);
    trees[k].push([x, parisHeight(x, z) - 0.2, z, 1]);
    R.solidCircle(x, z, 0.3, parisHeight(x, z) + 8);
  }
  for (const k of Object.keys(trees)) instancedTrees(R.group, k, trees[k], 33);

  R.board(30, -52, 0, 'gumuk');
  R.board(10, 36, Math.PI, 'rip');
  R.halte(64, -88, 0);
  R.stall(56, -16, -Math.PI / 2, 'Es Dawet', 6000, 'dawet');
  R.lamps([[40, -62, 0], [70, -62, Math.PI], [42, -14, 0], [42, 20, 0], [70, 10, Math.PI]]);
  R.parking.push(
    { type: 'atv', x: 36, z: -62, yaw: -Math.PI / 2, tag: 'atv' },
    { type: 'atv', x: 36, z: -56, yaw: -Math.PI / 2, color: '#3c8c5c' },
    { type: 'atv', x: 36, z: -50, yaw: -Math.PI / 2, color: '#41527a' },
  );
  R.poi('menara', 'Pengawas Pantai', 18, 40, '#ff6b4a', '✚');

  R.card('gumuk', -96, -42, 'gumuk');
  R.card('barkhan', -60, -88, 'gumuk');
  R.card('pantai', -78, 40, 'rip');
  R.card('tebing', 108, 20, 'gumuk');

  R.finish();
  return R;
}
