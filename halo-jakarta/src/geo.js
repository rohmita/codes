// Static geometry is collected per material and map chunk, then merged into few meshes.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

const CHUNK = 200;
const cache = new Map();
const cached = (key, make) => {
  let g = cache.get(key);
  if (!g) cache.set(key, (g = make()));
  return g;
};

export const G = {
  box: () => cached('box', () => new THREE.BoxGeometry(1, 1, 1)),
  rbox: (w, h, d, r) => cached(`rb${w},${h},${d},${r}`, () => new RoundedBoxGeometry(w, h, d, 2, r)),
  cyl: (rt, rb, h, seg = 10, open = false) => cached(`c${rt},${rb},${h},${seg},${open}`, () => new THREE.CylinderGeometry(rt, rb, h, seg, 1, open)),
  sphere: (r, w = 12, h = 8) => cached(`s${r},${w},${h}`, () => new THREE.SphereGeometry(r, w, h)),
  dome: (r, w = 24, h = 10) => cached(`d${r},${w},${h}`, () => new THREE.SphereGeometry(r, w, h, 0, Math.PI * 2, 0, Math.PI / 2)),
  cone: (r, h, seg = 8) => cached(`k${r},${h},${seg}`, () => new THREE.ConeGeometry(r, h, seg)),
  plane: () => cached('plane', () => new THREE.PlaneGeometry(1, 1)),
  torus: (r, t, a = 8, b = 24) => cached(`t${r},${t},${a},${b}`, () => new THREE.TorusGeometry(r, t, a, b)),
};

const tmpM = new THREE.Matrix4();
const tmpQ = new THREE.Quaternion();
const tmpE = new THREE.Euler();
const tmpS = new THREE.Vector3();
const tmpP = new THREE.Vector3();
const tmpC = new THREE.Color();

export function matrix(x, y, z, ry = 0, sx = 1, sy = 1, sz = 1, rx = 0, rz = 0) {
  tmpE.set(rx, ry, rz, 'YXZ');
  tmpQ.setFromEuler(tmpE);
  return tmpM.compose(tmpP.set(x, y, z), tmpQ, tmpS.set(sx, sy, sz));
}

export class Batcher {
  constructor() {
    this.buckets = new Map();
  }

  // opts: color, uv [u0,v0,u1,v1] remap, shadow (casts), receive
  add(geometry, material, m, opts = {}) {
    let g = geometry.clone();
    if (!g.index) {
      const n = g.attributes.position.count;
      const idx = new (n > 65535 ? Uint32Array : Uint16Array)(n);
      for (let i = 0; i < n; i++) idx[i] = i;
      g.setIndex(new THREE.BufferAttribute(idx, 1));
    }
    g.clearGroups();
    for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k);
    if (opts.uv) {
      const [u0, v0, u1, v1] = opts.uv;
      const uv = g.attributes.uv;
      for (let i = 0; i < uv.count; i++) uv.setXY(i, u0 + uv.getX(i) * (u1 - u0), v0 + uv.getY(i) * (v1 - v0));
    }
    g.applyMatrix4(m);
    const n = g.attributes.position.count;
    const col = new Float32Array(n * 3);
    tmpC.set(opts.color ?? 0xffffff);
    for (let i = 0; i < n; i++) col.set([tmpC.r, tmpC.g, tmpC.b], i * 3);
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    const e = m.elements;
    const shadow = opts.shadow !== false;
    const key = `${material.uuid}|${Math.floor(e[12] / CHUNK)}|${Math.floor(e[14] / CHUNK)}|${shadow ? 1 : 0}`;
    let b = this.buckets.get(key);
    if (!b) this.buckets.set(key, (b = { material, shadow, list: [] }));
    b.list.push(g);
  }

  // Box standing on y, with UVs in metres so textures keep a constant scale.
  block(material, x, y, z, w, h, d, opts = {}) {
    const g = new THREE.BoxGeometry(w, h, d);
    const uv = g.attributes.uv;
    const [tw, th] = opts.tile ?? [4, 4];
    const dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
    for (let f = 0; f < 6; f++) {
      const [a, b] = dims[f];
      // Whole repeats on walls so no window is cut in half.
      const ru = opts.whole ? Math.max(1, Math.round(a / tw)) : a / tw;
      const rv = opts.whole ? Math.max(1, Math.round(b / th)) : b / th;
      for (let i = f * 4; i < f * 4 + 4; i++) uv.setXY(i, uv.getX(i) * ru, uv.getY(i) * rv);
    }
    this.add(g, material, matrix(x, y + h / 2, z, opts.ry ?? 0), { color: opts.color, shadow: opts.shadow });
    g.dispose();
  }

  build(scene) {
    const meshes = [];
    for (const { material, shadow, list } of this.buckets.values()) {
      const merged = mergeGeometries(list, false);
      list.forEach((g) => g.dispose());
      merged.computeBoundingSphere();
      const mesh = new THREE.Mesh(merged, material);
      mesh.castShadow = shadow && !material.transparent;
      mesh.receiveShadow = true;
      mesh.matrixAutoUpdate = false;
      scene.add(mesh);
      meshes.push(mesh);
    }
    this.buckets.clear();
    return meshes;
  }
}

// Spatial hash of axis-aligned boxes used for all static collision.
export class Colliders {
  constructor(cell = 16) {
    this.cell = cell;
    this.map = new Map();
  }
  add(x0, z0, x1, z1, h = 10) {
    const b = { x0, z0, x1, z1, h };
    const c = this.cell;
    for (let i = Math.floor(x0 / c); i <= Math.floor(x1 / c); i++) {
      for (let j = Math.floor(z0 / c); j <= Math.floor(z1 / c); j++) {
        const k = i * 4096 + j;
        let l = this.map.get(k);
        if (!l) this.map.set(k, (l = []));
        l.push(b);
      }
    }
    return b;
  }
  rect(x, z, w, d, h) {
    return this.add(x - w / 2, z - d / 2, x + w / 2, z + d / 2, h);
  }
  at(x, z) {
    return this.map.get(Math.floor(x / this.cell) * 4096 + Math.floor(z / this.cell));
  }
  // Pushes a circle out of every box it overlaps. Returns the contact normal or null.
  resolve(pos, r, minH = 0.3) {
    let nx = 0, nz = 0, hit = false;
    const c = this.cell;
    for (let i = Math.floor((pos.x - r) / c); i <= Math.floor((pos.x + r) / c); i++) {
      for (let j = Math.floor((pos.z - r) / c); j <= Math.floor((pos.z + r) / c); j++) {
        const list = this.map.get(i * 4096 + j);
        if (!list) continue;
        for (const b of list) {
          if (b.h < minH || pos.y > b.h) continue;
          const px = Math.max(b.x0, Math.min(pos.x, b.x1));
          const pz = Math.max(b.z0, Math.min(pos.z, b.z1));
          let dx = pos.x - px, dz = pos.z - pz;
          const d2 = dx * dx + dz * dz;
          if (d2 >= r * r) continue;
          hit = true;
          if (d2 > 1e-8) {
            const d = Math.sqrt(d2);
            dx /= d;
            dz /= d;
            pos.x = px + dx * r;
            pos.z = pz + dz * r;
          } else {
            const sides = [[pos.x - b.x0, -1, 0], [b.x1 - pos.x, 1, 0], [pos.z - b.z0, 0, -1], [b.z1 - pos.z, 0, 1]];
            sides.sort((a, q) => a[0] - q[0]);
            [, dx, dz] = sides[0];
            pos.x += dx * (sides[0][0] + r);
            pos.z += dz * (sides[0][0] + r);
          }
          nx += dx;
          nz += dz;
        }
      }
    }
    if (!hit) return null;
    const l = Math.hypot(nx, nz) || 1;
    return { x: nx / l, z: nz / l };
  }
  solid(x, z, y = 0) {
    const l = this.at(x, z);
    if (!l) return false;
    for (const b of l) if (x > b.x0 && x < b.x1 && z > b.z0 && z < b.z1 && y < b.h) return true;
    return false;
  }
}
