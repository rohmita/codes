// Penggabung geometri statis: satu mesh per material per petak 200 m.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import * as tex from './textures.js';

const mats = new Map();
export function mat(key, make) {
  if (!mats.has(key)) mats.set(key, make());
  return mats.get(key);
}

const std = (o) => new THREE.MeshStandardMaterial({ roughness: 0.85, metalness: 0, ...o });

export const M = {
  get flat() { return mat('flat', () => std({ vertexColors: true })); },
  get gloss() { return mat('gloss', () => std({ vertexColors: true, roughness: 0.35, metalness: 0.45 })); },
  get road() { return mat('road', () => std({ map: tex.asphalt(), roughness: 0.92 })); },
  get paving() { return mat('paving', () => std({ map: tex.paving(), vertexColors: true })); },
  get ground() { return mat('ground', () => std({ map: tex.ground(), vertexColors: true, roughness: 1 })); },
  get stone() { return mat('stone', () => std({ map: tex.andesit(), vertexColors: true, roughness: 0.95 })); },
  get relief() { return mat('relief', () => std({ map: tex.relief(), vertexColors: true, roughness: 0.95 })); },
  get roof() { return mat('roof', () => std({ map: tex.genteng(), vertexColors: true, side: THREE.DoubleSide })); },
  get bata() { return mat('bata', () => std({ map: tex.bata(), vertexColors: true })); },
  facade(k) {
    return mat('fac' + k, () => {
      const t = tex.facade(k);
      return std({ map: t.map, emissiveMap: t.emissive, emissive: 0xffffff, emissiveIntensity: 0, vertexColors: true });
    });
  },
  get shop() {
    return mat('shop', () => {
      const t = tex.shopfront();
      return std({ map: t.map, emissiveMap: t.emissive, emissive: 0xffffff, emissiveIntensity: 0, vertexColors: true });
    });
  },
  get lamp() { return mat('lamp', () => new THREE.MeshStandardMaterial({ color: 0x554433, emissive: 0xffc873, emissiveIntensity: 0 })); },
};

// Dipanggil siklus siang-malam.
export function setNight(n) {
  for (const k of [0, 1, 2]) M.facade(k).emissiveIntensity = n * 1.15;
  M.shop.emissiveIntensity = 0.08 + n * 0.62;
  M.lamp.emissiveIntensity = n * 5;
  const glow = mats.get('lampGlow'), pool = mats.get('lampPool');
  if (glow) glow.opacity = n * 0.9;
  if (pool) pool.opacity = n * 0.32;
  for (const [key, m] of mats) if (key.startsWith('sign:')) m.emissiveIntensity = n * 0.55;
}

export function signMat(text, opts) {
  return mat(`sign:${text}:${opts?.bg}:${opts?.sub || ''}`, () => {
    const t = tex.sign(text, opts);
    return std({ map: t, emissiveMap: t, emissive: 0xffffff, emissiveIntensity: 0 });
  });
}

const _c = new THREE.Color();
export function paint(geo, color) {
  _c.set(color);
  const n = geo.attributes.position.count;
  const a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    a[i * 3] = _c.r;
    a[i * 3 + 1] = _c.g;
    a[i * 3 + 2] = _c.b;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(a, 3));
  return geo;
}

// UV kotak diskalakan menurut ukuran muka agar ubin tekstur konsisten.
function tileBox(geo, w, h, d, tu, tv) {
  const uv = geo.attributes.uv;
  const dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  for (let f = 0; f < 6; f++) {
    const [a, b] = dims[f];
    for (let i = 0; i < 4; i++) {
      const k = f * 4 + i;
      uv.setXY(k, (uv.getX(k) * a) / tu, (uv.getY(k) * b) / tv);
    }
  }
}

const _m = new THREE.Matrix4();
const _q = new THREE.Quaternion();
const _e = new THREE.Euler();
const _p = new THREE.Vector3();
const _s = new THREE.Vector3(1, 1, 1);

export function place(geo, x, y, z, ry = 0, rx = 0, rz = 0) {
  _e.set(rx, ry, rz, 'YXZ');
  _q.setFromEuler(_e);
  _m.compose(_p.set(x, y, z), _q, _s);
  geo.applyMatrix4(_m);
  return geo;
}

export class Batch {
  constructor(chunk = 200) {
    this.chunk = chunk;
    this.parts = new Map();
  }

  add(geo, material, color = '#ffffff') {
    const g = geo.index ? geo.toNonIndexed() : geo;
    if (material.vertexColors) paint(g, color);
    else if (g.attributes.color) g.deleteAttribute('color');
    g.computeBoundingBox();
    const b = g.boundingBox;
    const cx = Math.floor((b.min.x + b.max.x) / 2 / this.chunk);
    const cz = Math.floor((b.min.z + b.max.z) / 2 / this.chunk);
    const key = `${material.uuid}|${cx}|${cz}`;
    if (!this.parts.has(key)) this.parts.set(key, { material, list: [] });
    this.parts.get(key).list.push(g);
  }

  box(material, x, y, z, w, h, d, color, { ry = 0, rx = 0, rz = 0, tu = 4, tv = 4 } = {}) {
    const g = new THREE.BoxGeometry(w, h, d);
    if (material.map) tileBox(g, w, h, d, tu, tv);
    this.add(place(g, x, y, z, ry, rx, rz), material, color);
  }

  // Kotak bertumpu pada alas (y = dasar).
  block(material, x, y, z, w, h, d, color, opts) {
    this.box(material, x, y + h / 2, z, w, h, d, color, opts);
  }

  cyl(material, x, y, z, rt, rb, h, color, { seg = 10, ry = 0, rx = 0, rz = 0, open = false } = {}) {
    const g = new THREE.CylinderGeometry(rt, rb, h, seg, 1, open);
    this.add(place(g, x, y, z, ry, rx, rz), material, color);
  }

  cone(material, x, y, z, r, h, color, { seg = 8, ry = 0 } = {}) {
    this.add(place(new THREE.ConeGeometry(r, h, seg), x, y, z, ry), material, color);
  }

  sphere(material, x, y, z, r, color, { sx = 1, sy = 1, sz = 1, seg = 10 } = {}) {
    const g = new THREE.SphereGeometry(r, seg, Math.max(6, seg - 2));
    g.scale(sx, sy, sz);
    this.add(place(g, x, y, z), material, color);
  }

  // Atap limasan: alas w x d, tinggi h, bubungan sepanjang sisi panjang.
  hipRoof(x, y, z, w, d, h, color, { ry = 0, over = 0.7 } = {}) {
    const W = w / 2 + over, D = d / 2 + over;
    const along = W >= D;
    const r = along ? Math.max(0, W - D) : Math.max(0, D - W);
    const a = [-W, 0, -D], b = [W, 0, -D], c = [W, 0, D], e = [-W, 0, D];
    const p = along ? [-r, h, 0] : [0, h, -r];
    const q = along ? [r, h, 0] : [0, h, r];
    const tris = along
      ? [e, c, q, e, q, p, b, a, p, b, p, q, a, e, p, c, b, q]
      : [a, e, q, a, q, p, c, b, p, c, p, q, b, a, p, e, c, q];
    const pos = new Float32Array(tris.flat());
    const uv = new Float32Array((pos.length / 3) * 2);
    for (let i = 0; i < pos.length / 3; i++) {
      uv[i * 2] = (pos[i * 3] + pos[i * 3 + 2]) / 2;
      uv[i * 2 + 1] = (pos[i * 3 + 1] * 1.6 + (pos[i * 3 + 2] - pos[i * 3]) * 0.2) / 2;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    g.computeVertexNormals();
    this.add(place(g, x, y, z, ry), M.roof, color);
  }

  // Bidang datar di tanah (jalan, trotoar).
  plane(material, x, y, z, w, d, color, tu = 4) {
    const g = new THREE.PlaneGeometry(w, d);
    g.rotateX(-Math.PI / 2);
    const uv = g.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) * w) / tu, (uv.getY(i) * d) / tu);
    this.add(place(g, x, y, z), material, color);
  }

  build(group, { cast = true, receive = true } = {}) {
    for (const { material, list } of this.parts.values()) {
      const merged = mergeGeometries(list, false);
      if (!merged) continue;
      list.forEach((g) => g.dispose());
      const mesh = new THREE.Mesh(merged, material);
      mesh.castShadow = cast;
      mesh.receiveShadow = receive;
      mesh.matrixAutoUpdate = false;
      group.add(mesh);
    }
    this.parts.clear();
    return group;
  }
}

// Gabungan vertex-color untuk model bergerak (karakter, kendaraan).
export function bundle(list, material = M.flat) {
  const geos = list.map(([geo, color, x = 0, y = 0, z = 0, ry = 0, rx = 0, rz = 0]) => {
    const g = geo.index ? geo.toNonIndexed() : geo;
    paint(g, color);
    return place(g, x, y, z, ry, rx, rz);
  });
  const mesh = new THREE.Mesh(mergeGeometries(geos, false), material);
  geos.forEach((g) => g.dispose());
  mesh.castShadow = true;
  return mesh;
}

export const Box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
export const Cyl = (rt, rb, h, s = 10) => new THREE.CylinderGeometry(rt, rb, h, s);
export const Sph = (r, s = 10) => new THREE.SphereGeometry(r, s, Math.max(6, s - 2));
export const Cone = (r, h, s = 8) => new THREE.ConeGeometry(r, h, s);
export const Cap = (r, l) => new THREE.CapsuleGeometry(r, l, 3, 8);
export const Tor = (r, t, s = 16) => new THREE.TorusGeometry(r, t, 6, s);
