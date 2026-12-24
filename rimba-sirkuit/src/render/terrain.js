// Mesh dunia per potongan 16x16x16: hanya sisi yang terlihat, dengan bayangan sudut (AO).
import * as THREE from 'three';
import { SX, SY, SZ, B, idx, inside, isOpaque, isPlant } from '../logic/worldgen.js';
import { BLOCK_TILES } from './textures.js';

const CH = 16;
const FACES = [
  { n: [0, 1, 0], v: [[0, 1, 1], [1, 1, 1], [1, 1, 0], [0, 1, 0]], light: 1, tile: 0 },
  { n: [0, -1, 0], v: [[0, 0, 0], [1, 0, 0], [1, 0, 1], [0, 0, 1]], light: 0.6, tile: 2 },
  { n: [1, 0, 0], v: [[1, 0, 1], [1, 0, 0], [1, 1, 0], [1, 1, 1]], light: 0.84, tile: 1 },
  { n: [-1, 0, 0], v: [[0, 0, 0], [0, 0, 1], [0, 1, 1], [0, 1, 0]], light: 0.8, tile: 1 },
  { n: [0, 0, 1], v: [[0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1]], light: 0.92, tile: 1 },
  { n: [0, 0, -1], v: [[1, 0, 0], [0, 0, 0], [0, 1, 0], [1, 1, 0]], light: 0.74, tile: 1 },
];
const UVS = [[0, 0], [1, 0], [1, 1], [0, 1]];

export class Terrain {
  constructor(data, atlas) {
    this.data = data;
    this.atlas = atlas;
    this.group = new THREE.Group();
    const map = atlas.texture;
    this.materials = {
      solid: new THREE.MeshLambertMaterial({ map, vertexColors: true }),
      cutout: new THREE.MeshLambertMaterial({ map, vertexColors: true, alphaTest: 0.5, side: THREE.DoubleSide }),
      glass: new THREE.MeshLambertMaterial({ map, vertexColors: true, transparent: true, depthWrite: false }),
      water: new THREE.MeshLambertMaterial({ color: 0x35a6c4, transparent: true, opacity: 0.72, depthWrite: false }),
    };
    this.chunks = new Map();
    this.lite = false;
    for (let cz = 0; cz < SZ / CH; cz++) for (let cx = 0; cx < SX / CH; cx++) this.build(cx, cz);
  }

  get(x, y, z) {
    return inside(x, y, z) ? this.data[idx(x, y, z)] : 0;
  }

  set(x, y, z, id) {
    if (!inside(x, y, z)) return;
    this.data[idx(x, y, z)] = id;
    const cx = Math.floor(x / CH);
    const cz = Math.floor(z / CH);
    this.build(cx, cz);
    if (x % CH === 0 && cx > 0) this.build(cx - 1, cz);
    if (x % CH === CH - 1 && cx < SX / CH - 1) this.build(cx + 1, cz);
    if (z % CH === 0 && cz > 0) this.build(cx, cz - 1);
    if (z % CH === CH - 1 && cz < SZ / CH - 1) this.build(cx, cz + 1);
  }

  rebuildAll() {
    for (let cz = 0; cz < SZ / CH; cz++) for (let cx = 0; cx < SX / CH; cx++) this.build(cx, cz);
  }

  build(cx, cz) {
    const key = `${cx},${cz}`;
    const old = this.chunks.get(key);
    if (old) {
      this.group.remove(old);
      old.traverse((o) => o.geometry?.dispose());
    }
    const bufs = {};
    const buf = (k) => (bufs[k] ||= { pos: [], nor: [], uv: [], col: [], index: [] });
    const opaque = (x, y, z) => (inside(x, y, z) ? isOpaque(this.data[idx(x, y, z)]) : y < 0);

    for (let y = 0; y < SY; y++) for (let z = cz * CH; z < cz * CH + CH; z++) for (let x = cx * CH; x < cx * CH + CH; x++) {
      const id = this.data[idx(x, y, z)];
      if (!id) continue;
      if (isPlant(id)) {
        if (!this.lite) this.plant(buf('cutout'), x, y, z, BLOCK_TILES[id][0]);
        continue;
      }
      for (const f of FACES) {
        const nx = x + f.n[0];
        const ny = y + f.n[1];
        const nz = z + f.n[2];
        const nid = this.get(nx, ny, nz);
        if (id === B.water) {
          if (f.n[1] !== 1 || nid === B.water) continue;
          this.quad(buf('water'), x, y, z, f, null, [1, 1, 1, 1], 0.86);
          continue;
        }
        if (ny < 0 || (inside(nx, ny, nz) && isOpaque(nid))) continue;
        if (nid === id && (id === B.glass || id === B.bamboo || (this.lite && (id === B.leaf || id === B.leaf2)))) continue;
        const cut = id === B.leaf || id === B.leaf2 || id === B.bamboo;
        const b = buf(id === B.glass ? 'glass' : cut ? 'cutout' : 'solid');
        const tile = this.atlas.uv[BLOCK_TILES[id][f.tile]];
        this.quad(b, x, y, z, f, tile, this.occlusion(x, y, z, f, opaque), 1);
      }
    }

    const group = new THREE.Group();
    for (const [name, b] of Object.entries(bufs)) {
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(b.pos, 3));
      geo.setAttribute('normal', new THREE.Float32BufferAttribute(b.nor, 3));
      if (b.uv.length) geo.setAttribute('uv', new THREE.Float32BufferAttribute(b.uv, 2));
      geo.setAttribute('color', new THREE.Float32BufferAttribute(b.col, 3));
      geo.setIndex(b.index);
      geo.computeBoundingSphere();
      const mesh = new THREE.Mesh(geo, this.materials[name]);
      mesh.receiveShadow = name !== 'water';
      mesh.castShadow = name === 'solid' || name === 'cutout';
      group.add(mesh);
    }
    this.group.add(group);
    this.chunks.set(key, group);
  }

  occlusion(x, y, z, f, opaque) {
    const axis = f.n.findIndex((v) => v !== 0);
    const [a, b] = [0, 1, 2].filter((i) => i !== axis);
    return f.v.map((v) => {
      const p = [x + f.n[0], y + f.n[1], z + f.n[2]];
      const s1 = [...p];
      const s2 = [...p];
      const c = [...p];
      const da = v[a] ? 1 : -1;
      const db = v[b] ? 1 : -1;
      s1[a] += da;
      s2[b] += db;
      c[a] += da;
      c[b] += db;
      const o1 = opaque(...s1) ? 1 : 0;
      const o2 = opaque(...s2) ? 1 : 0;
      const oc = opaque(...c) ? 1 : 0;
      const level = o1 && o2 ? 0 : 3 - (o1 + o2 + oc);
      return 0.55 + level * 0.15;
    });
  }

  quad(b, x, y, z, f, tile, ao, height) {
    const start = b.pos.length / 3;
    f.v.forEach((v, i) => {
      b.pos.push(x + v[0], y + v[1] * height, z + v[2]);
      b.nor.push(...f.n);
      const l = f.light * ao[i];
      b.col.push(l, l, l);
      if (tile) b.uv.push(UVS[i][0] ? tile[2] : tile[0], UVS[i][1] ? tile[3] : tile[1]);
    });
    // balik diagonal agar gradasi AO mulus
    if (ao[0] + ao[2] >= ao[1] + ao[3]) b.index.push(start, start + 1, start + 2, start, start + 2, start + 3);
    else b.index.push(start + 1, start + 2, start + 3, start + 1, start + 3, start);
  }

  plant(b, x, y, z, name) {
    const t = this.atlas.uv[name];
    for (const [x0, z0, x1, z1] of [[0.12, 0.12, 0.88, 0.88], [0.12, 0.88, 0.88, 0.12]]) {
      const start = b.pos.length / 3;
      const pts = [[x + x0, y, z + z0], [x + x1, y, z + z1], [x + x1, y + 0.8, z + z1], [x + x0, y + 0.8, z + z0]];
      pts.forEach((p, i) => {
        b.pos.push(...p);
        b.nor.push(0, 1, 0);
        b.col.push(0.95, 0.95, 0.95);
        b.uv.push(UVS[i][0] ? t[2] : t[0], UVS[i][1] ? t[3] : t[1]);
      });
      b.index.push(start, start + 1, start + 2, start, start + 2, start + 3);
    }
  }
}
