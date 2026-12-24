// Jakarta's vehicles (generic, unbranded designs) and their arcade physics.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { createCharacter, animate, OUTFITS } from './characters.js';
import { signUV } from './textures.js';
import { clamp, damp } from './util.js';

export function vehicleMaterials(signTexture) {
  const std = (o) => new THREE.MeshStandardMaterial({ vertexColors: true, ...o });
  return {
    paint: new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.34, metalness: 0.35, clearcoat: 1, clearcoatRoughness: 0.08 }),
    plain: std({ roughness: 0.75 }),
    glass: std({ roughness: 0.04, metalness: 0.95 }),
    chrome: std({ roughness: 0.22, metalness: 0.95 }),
    head: std({ roughness: 0.2, emissive: 0xfff1c9, emissiveIntensity: 0.15 }),
    tail: std({ roughness: 0.3, emissive: 0xff1010, emissiveIntensity: 0.35 }),
    brake: std({ roughness: 0.3, emissive: 0xff1010, emissiveIntensity: 2.6 }),
    sign: std({ map: signTexture, roughness: 0.6 }),
  };
}

const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler();

function collector() {
  const buckets = {};
  const add = (g, mat, x = 0, y = 0, z = 0, color = 0xffffff, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) => {
    M4.compose(new THREE.Vector3(x, y, z), Q.setFromEuler(E.set(rx, ry, rz)), new THREE.Vector3(sx, sy, sz));
    g.applyMatrix4(M4);
    if (!g.index) g.setIndex([...Array(g.attributes.position.count).keys()]);
    g.clearGroups();
    const n = g.attributes.position.count, c = new THREE.Color(color), a = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3);
    g.setAttribute('color', new THREE.BufferAttribute(a, 3));
    (buckets[mat] ||= []).push(g);
  };
  const api = {
    add,
    box: (w, h, d, mat, x, y, z, color, rx, ry, rz) => add(new THREE.BoxGeometry(w, h, d), mat, x, y, z, color, rx, ry, rz),
    rbox: (w, h, d, r, mat, x, y, z, color, rx, ry, rz) => add(new RoundedBoxGeometry(w, h, d, 2, r), mat, x, y, z, color, rx, ry, rz),
    cyl: (rt, rb, h, mat, x, y, z, color, rx, ry, rz, seg = 12) => add(new THREE.CylinderGeometry(rt, rb, h, seg), mat, x, y, z, color, rx, ry, rz),
    ball: (r, mat, x, y, z, color, sx, sy, sz) => add(new THREE.SphereGeometry(r, 14, 10), mat, x, y, z, color, 0, 0, 0, sx, sy, sz),
    // Extrude a side profile [z, y] to the given width.
    profile: (pts, width, mat, color, arches = [], bevel = 0.07) => {
      const shape = new THREE.Shape();
      shape.moveTo(pts[0][0], pts[0][1]);
      for (const p of pts.slice(1)) shape.lineTo(p[0], p[1]);
      // Close along the bottom (front to rear) with wheel arches.
      const floor = pts[0][1];
      for (const [z, r] of arches) {
        shape.lineTo(z + r, floor);
        shape.absarc(z, floor, r, 0, Math.PI, false);
      }
      const g = new THREE.ExtrudeGeometry(shape, { depth: width - bevel * 2, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelOffset: -bevel, bevelSegments: 2, curveSegments: 8 });
      g.rotateY(-Math.PI / 2);
      add(g, mat, width / 2 - bevel, 0, 0, color);
    },
    sign: (name, w, h, x, y, z, ry) => {
      const g = new THREE.PlaneGeometry(w, h);
      const [u0, v0, u1, v1] = signUV(name), uv = g.attributes.uv;
      for (let i = 0; i < uv.count; i++) uv.setXY(i, u0 + uv.getX(i) * (u1 - u0), v0 + uv.getY(i) * (v1 - v0));
      add(g, 'sign', x, y, z, 0xffffff, 0, ry, 0);
    },
    build: () => {
      const out = {};
      for (const [k, list] of Object.entries(buckets)) {
        out[k] = mergeGeometries(list, false);
        list.forEach((g) => g.dispose());
      }
      return out;
    },
  };
  return api;
}

const wheelCache = new Map();
function wheelGeometry(r, w) {
  const key = r + ',' + w;
  if (!wheelCache.has(key)) {
    const c = collector();
    c.add(new THREE.TorusGeometry(r - w * 0.42, w * 0.42, 10, 20), 'plain', 0, 0, 0, 0x121214, 0, Math.PI / 2, 0, 1, 1, 1.15);
    c.cyl(r * 0.62, r * 0.62, w * 0.55, 'chrome', 0, 0, 0, 0x8d9299, 0, 0, Math.PI / 2, 18);
    c.cyl(r * 0.18, r * 0.18, w * 0.75, 'chrome', 0, 0, 0, 0xe5e7eb, 0, 0, Math.PI / 2);
    for (let i = 0; i < 5; i++) c.box(w * 0.6, r * 1.02, r * 0.11, 'plain', 0, 0, 0, 0x2a2c30, (i / 5) * Math.PI);
    wheelCache.set(key, c.build());
  }
  return wheelCache.get(key);
}

const DARK = 0x14161a, GLASS = 0x223240;

function lights(c, w, zf, zr, y, yr = y) {
  for (const s of [-1, 1]) {
    c.rbox(0.34, 0.14, 0.08, 0.03, 'head', s * (w / 2 - 0.26), y, zf, 0xffffff);
    c.rbox(0.28, 0.16, 0.08, 0.03, 'tail', s * (w / 2 - 0.2), yr, zr, 0xb01818);
  }
}
const plate = (c, z, y) => c.box(0.42, 0.13, 0.02, 'plain', 0, y, z, 0xf1f1ec);
const mirrors = (c, w, y, z, color) => {
  for (const s of [-1, 1]) c.rbox(0.1, 0.13, 0.2, 0.04, 'paint', s * (w / 2 + 0.09), y, z, color);
};

const MODELS = {
  mpv(c, color) {
    const w = 1.76;
    c.profile([[-2.15, 0.42], [-2.17, 1.02], [-2.05, 1.14], [0.95, 1.08], [1.85, 0.93], [2.16, 0.72], [2.14, 0.42]], w, 'paint', color, [[1.38, 0.43], [-1.38, 0.43]], 0.12);
    c.profile([[-2.08, 1.08], [-1.9, 1.7], [0.2, 1.72], [1.02, 1.08]], 1.62, 'glass', GLASS, [], 0.06);
    c.profile([[-1.94, 1.67], [-1.82, 1.79], [0.15, 1.8], [0.34, 1.66]], 1.66, 'paint', color, [], 0.05);
    for (const z of [-1.92, -0.95, 0.02]) c.box(1.65, 0.62, 0.09, 'paint', 0, 1.38, z, color);
    c.box(1.3, 0.2, 0.05, 'plain', 0, 0.74, 2.17, DARK);
    c.box(1.5, 0.22, 0.06, 'plain', 0, 0.5, 2.16, DARK);
    c.box(1.6, 0.26, 0.06, 'plain', 0, 0.52, -2.18, DARK);
    lights(c, w, 2.13, -2.19, 0.87, 1.0);
    plate(c, 2.21, 0.56);
    plate(c, -2.22, 0.72);
    mirrors(c, w, 1.15, 0.9, color);
  },
  sedan(c, color) {
    const w = 1.78;
    c.profile([[-2.25, 0.38], [-2.27, 0.9], [-2.1, 1.0], [-1.25, 1.02], [1.15, 0.98], [2.05, 0.82], [2.27, 0.62], [2.24, 0.38]], w, 'paint', color, [[1.42, 0.41], [-1.42, 0.41]], 0.13);
    c.profile([[-1.42, 0.98], [-0.7, 1.45], [0.35, 1.45], [1.22, 0.96]], 1.6, 'glass', GLASS, [], 0.06);
    c.profile([[-0.82, 1.4], [-0.6, 1.5], [0.3, 1.5], [0.52, 1.39]], 1.6, 'paint', color, [], 0.05);
    c.box(1.62, 0.45, 0.09, 'paint', 0, 1.22, -0.18, color);
    c.box(1.1, 0.16, 0.05, 'chrome', 0, 0.66, 2.28, 0x9aa0a8);
    c.box(1.6, 0.2, 0.06, 'plain', 0, 0.44, 2.26, DARK);
    c.box(1.6, 0.2, 0.06, 'plain', 0, 0.44, -2.28, DARK);
    lights(c, w, 2.24, -2.29, 0.75, 0.82);
    plate(c, 2.32, 0.5);
    plate(c, -2.32, 0.68);
    mirrors(c, w, 1.04, 0.95, color);
  },
  taxi(c, color) {
    MODELS.sedan(c, color);
    c.rbox(0.62, 0.2, 0.28, 0.06, 'head', 0, 1.62, -0.1, 0xfacc15);
    for (const s of [-1, 1]) c.box(0.02, 0.09, 3.4, 'plain', s * 0.9, 0.72, 0, 0xfacc15);
  },
  suv(c, color) {
    const w = 1.92;
    c.profile([[-2.25, 0.52], [-2.28, 1.16], [-2.12, 1.28], [0.95, 1.24], [2.0, 1.1], [2.28, 0.9], [2.25, 0.52]], w, 'paint', color, [[1.45, 0.5], [-1.45, 0.5]], 0.13);
    c.profile([[-2.16, 1.22], [-2.02, 1.94], [0.3, 1.95], [1.02, 1.22]], 1.76, 'glass', GLASS, [], 0.05);
    c.profile([[-2.06, 1.9], [-1.98, 2.02], [0.24, 2.03], [0.42, 1.9]], 1.8, 'paint', color, [], 0.05);
    for (const z of [-2.02, -0.9, 0.12]) c.box(1.79, 0.72, 0.1, 'paint', 0, 1.56, z, color);
    for (const s of [-1, 1]) c.box(0.07, 0.07, 1.9, 'chrome', s * 0.7, 2.09, -0.85, 0x888d94);
    c.box(1.2, 0.34, 0.05, 'plain', 0, 0.92, 2.29, DARK);
    c.box(1.8, 0.24, 0.08, 'plain', 0, 0.62, 2.27, DARK);
    c.box(1.8, 0.24, 0.08, 'plain', 0, 0.62, -2.29, DARK);
    c.cyl(0.42, 0.42, 0.22, 'plain', 0, 1.1, -2.4, DARK, Math.PI / 2);
    lights(c, w, 2.25, -2.3, 1.05, 1.16);
    plate(c, 2.33, 0.66);
    plate(c, -2.53, 0.72);
    mirrors(c, w, 1.3, 0.9, color);
  },
  angkot(c, color) {
    const w = 1.7;
    c.profile([[-1.95, 0.45], [-1.97, 1.18], [1.72, 1.15], [1.98, 0.86], [1.96, 0.45]], w, 'paint', color, [[1.3, 0.4], [-1.25, 0.4]], 0.09);
    c.profile([[-1.95, 1.15], [-1.92, 1.9], [1.28, 1.9], [1.74, 1.14]], 1.62, 'glass', GLASS, [], 0.05);
    c.profile([[-1.98, 1.86], [-1.9, 2.04], [1.15, 2.04], [1.36, 1.86]], 1.7, 'paint', color, [], 0.07);
    for (const z of [-1.9, -0.75, 0.55]) c.box(1.66, 0.76, 0.1, 'paint', 0, 1.52, z, color);
    // Open side door on the pavement (left) side.
    c.box(0.06, 1.36, 0.9, 'plain', w / 2 - 0.01, 1.18, -0.1, 0x0b0c0e);
    c.box(0.22, 0.07, 0.95, 'chrome', w / 2 + 0.06, 0.48, -0.1, 0x9aa0a8);
    for (const s of [-1, 1]) c.box(0.02, 0.12, 3.6, 'plain', s * (w / 2 + 0.005), 0.92, 0, 0xfacc15);
    c.box(1.1, 0.2, 0.34, 'plain', 0, 2.17, 0.5, 0xf8fafc);
    c.sign('PASAR TANAH LAPANG', 1.08, 0.18, 0, 2.17, 0.68, 0);
    c.box(1.2, 0.22, 0.05, 'plain', 0, 0.66, 1.99, DARK);
    lights(c, w, 1.97, -1.98, 0.9, 0.95);
    plate(c, 2.02, 0.52);
    plate(c, -2.02, 0.62);
    mirrors(c, w, 1.3, 1.55, color);
  },
  bajaj(c, color) {
    c.profile([[-1.28, 0.32], [-1.3, 0.95], [-0.45, 0.98], [-0.35, 0.5], [0.55, 0.48], [0.85, 1.02], [1.12, 0.9], [1.3, 0.5], [1.22, 0.32]], 1.28, 'paint', color, [[-0.82, 0.33]], 0.1);
    c.profile([[-1.28, 1.72], [-1.15, 1.9], [0.62, 1.92], [0.9, 1.74], [0.72, 1.7]], 1.32, 'paint', color, [], 0.08);
    for (const s of [-1, 1]) {
      c.box(0.06, 0.82, 0.07, 'paint', s * 0.6, 1.34, -1.2, color);
      c.box(0.05, 0.8, 0.05, 'paint', s * 0.55, 1.36, 0.8, color, -0.22);
      c.box(0.03, 0.07, 1.9, 'plain', s * 0.65, 0.72, -0.2, 0xfacc15);
    }
    c.box(1.2, 0.7, 0.05, 'paint', 0, 1.35, -1.27, color);
    c.box(0.6, 0.26, 0.02, 'glass', 0, 1.45, -1.3, GLASS);
    c.box(1.08, 0.6, 0.03, 'glass', 0, 1.38, 0.8, 0x6f8898, -0.22);
    c.rbox(1.0, 0.16, 0.45, 0.07, 'plain', 0, 0.82, -0.82, 0x1c1c20);
    c.rbox(0.34, 0.12, 0.34, 0.05, 'plain', 0, 0.72, 0.12, 0x1c1c20);
    c.ball(0.13, 'head', 0, 0.9, 1.2, 0xffffff, 1, 1, 0.6);
    for (const s of [-1, 1]) c.rbox(0.14, 0.14, 0.06, 0.02, 'tail', s * 0.48, 0.7, -1.31, 0xb01818);
    plate(c, -1.32, 0.5);
    c.box(0.62, 0.05, 0.05, 'chrome', 0, 1.02, 0.66, 0x666666);
  },
  bus(c, color) {
    const w = 2.55;
    c.profile([[-5.6, 0.55], [-5.65, 1.4], [5.55, 1.4], [5.68, 0.95], [5.65, 0.55]], w, 'paint', color, [[3.7, 0.62], [-3.4, 0.62]], 0.12);
    c.profile([[-5.6, 1.38], [-5.58, 2.65], [5.4, 2.65], [5.62, 1.38]], 2.48, 'glass', GLASS, [], 0.08);
    c.profile([[-5.66, 2.6], [-5.55, 3.05], [5.2, 3.08], [5.5, 2.6]], w, 'paint', 0xf4f4f1, [], 0.14);
    for (let z = -5.5; z <= 4.4; z += 1.4) c.box(2.53, 1.3, 0.1, 'paint', 0, 2.02, z, color);
    for (const s of [-1, 1]) {
      c.box(0.03, 0.18, 11, 'plain', s * (w / 2 + 0.005), 1.2, 0, 0xf97316);
      c.box(0.03, 0.08, 11, 'plain', s * (w / 2 + 0.005), 0.98, 0, 0x0f766e);
      for (const z of [-1.2, 2.2]) c.box(0.03, 1.95, 1.05, 'glass', s * (w / 2 + 0.012), 1.6, z, 0x1a262f);
    }
    c.sign('HALTE TRANSKOTA', 2.1, 0.3, 0, 2.87, 5.65, 0);
    c.box(1.7, 0.35, 0.06, 'plain', 0, 0.8, 5.7, DARK);
    c.rbox(1.6, 0.35, 3.6, 0.12, 'plain', 0, 3.22, -1, 0xd5d9dd);
    lights(c, w, 5.66, -5.67, 1.02, 1.05);
    plate(c, 5.72, 0.66);
    mirrors(c, w, 2.1, 5.35, color);
  },
  truck(c, color) {
    c.profile([[1.0, 0.6], [1.0, 1.6], [2.95, 1.55], [3.02, 0.6]], 2.1, 'paint', color, [[2.2, 0.52]], 0.1);
    c.profile([[1.05, 1.55], [1.08, 2.35], [2.55, 2.35], [2.96, 1.55]], 2.0, 'glass', GLASS, [], 0.05);
    c.profile([[1.0, 2.3], [1.05, 2.46], [2.5, 2.46], [2.68, 2.3]], 2.08, 'paint', color, [], 0.06);
    c.box(2.05, 0.8, 0.1, 'paint', 0, 1.95, 1.08, color);
    c.box(1.4, 0.18, 4.4, 'plain', 0, 0.75, -0.6, DARK);
    c.box(2.24, 0.16, 3.7, 'plain', 0, 0.95, -1.15, 0x4b5563);
    for (const s of [-1, 1]) c.box(0.09, 0.55, 3.7, 'paint', s * 1.08, 1.28, -1.15, 0x64748b);
    c.box(2.24, 0.55, 0.09, 'paint', 0, 1.28, -3.0, 0x64748b);
    c.sign('PT MEGAH SENTOSA ABADI', 3.3, 0.42, 1.13, 1.3, -1.15, Math.PI / 2);
    c.sign('PT MEGAH SENTOSA ABADI', 3.3, 0.42, -1.13, 1.3, -1.15, -Math.PI / 2);
    lights(c, 2.1, 3.03, -3.05, 0.95, 0.95);
    plate(c, 3.08, 0.7);
    mirrors(c, 2.1, 1.8, 2.75, color);
  },
  motor(c, color) {
    c.rbox(0.3, 0.3, 0.72, 0.13, 'paint', 0, 0.66, -0.32, color, 0.08);
    c.rbox(0.25, 0.09, 0.72, 0.04, 'plain', 0, 0.83, -0.3, 0x141416);
    c.rbox(0.18, 0.14, 0.34, 0.06, 'paint', 0, 0.74, -0.74, color, 0.3);
    c.rbox(0.36, 0.62, 0.13, 0.06, 'paint', 0, 0.62, 0.42, color, -0.32);
    c.rbox(0.3, 0.07, 0.42, 0.03, 'plain', 0, 0.34, 0.2, 0x1d1f23);
    c.rbox(0.24, 0.24, 0.34, 0.06, 'chrome', 0, 0.4, -0.05, 0x4a4e55);
    c.rbox(0.27, 0.22, 0.24, 0.09, 'paint', 0, 1.02, 0.5, color);
    c.rbox(0.19, 0.11, 0.05, 0.03, 'head', 0, 1.02, 0.63, 0xffffff);
    c.box(0.66, 0.04, 0.04, 'chrome', 0, 1.09, 0.44, 0x33363c);
    for (const s of [-1, 1]) {
      c.cyl(0.027, 0.027, 0.13, 'plain', s * 0.36, 1.09, 0.44, 0x111111, 0, 0, Math.PI / 2);
      c.cyl(0.026, 0.026, 0.72, 'chrome', s * 0.09, 0.65, 0.57, 0xbfc4ca, -0.36);
      c.box(0.015, 0.13, 0.02, 'chrome', s * 0.3, 1.17, 0.43, 0x222222, 0, 0, -s * 0.4);
      c.ball(0.045, 'chrome', s * 0.34, 1.25, 0.43, 0x777d85, 1.3, 0.8, 0.5);
    }
    c.cyl(0.055, 0.065, 0.6, 'chrome', -0.19, 0.34, -0.5, 0x8d9299, Math.PI / 2 - 0.08);
    c.rbox(0.13, 0.08, 0.06, 0.02, 'tail', 0, 0.75, -0.93, 0xb01818);
    c.box(0.22, 0.1, 0.02, 'plain', 0, 0.62, -0.95, 0xf1f1ec);
    c.rbox(0.18, 0.05, 0.4, 0.02, 'paint', 0, 0.6, 0.66, color, 0.1);
  },
  police(c) {
    MODELS.sedan(c, 0xf1f5f9);
    for (const s of [-1, 1]) c.box(0.02, 0.22, 3.6, 'plain', s * 0.9, 0.74, 0, 0x1e3a8a);
    c.rbox(0.55, 0.13, 0.3, 0.04, 'tail', -0.3, 1.6, -0.1, 0xff2020);
    c.rbox(0.55, 0.13, 0.3, 0.04, 'head', 0.3, 1.6, -0.1, 0x3060ff);
  },
  boat(c, color) {
    for (const s of [-1, 1]) {
      c.add(new THREE.CapsuleGeometry(0.3, 2.4, 6, 14), 'paint', s * 0.72, 0.34, -0.15, color, Math.PI / 2);
      c.add(new THREE.CapsuleGeometry(0.28, 0.85, 6, 14), 'paint', s * 0.4, 0.38, 1.3, color, Math.PI / 2, -s * 0.72);
    }
    c.box(1.3, 0.1, 2.7, 'plain', 0, 0.14, -0.1, 0x2a2d33);
    c.box(1.35, 0.4, 0.15, 'plain', 0, 0.35, -1.55, 0x444a52);
    c.rbox(0.3, 0.42, 0.34, 0.08, 'plain', 0, 0.62, -1.7, 0x111111);
    for (const z of [-0.55, 0.45]) c.box(1.15, 0.07, 0.25, 'plain', 0, 0.42, z, 0x8b6b4a);
  },
};

// seat: driver position [x, y, z] of the hips; wheels: [x, z, steers]
export const SPECS = {
  motor: { name: 'Motor bebek', len: 1.9, wid: 0.7, mass: 1, max: 30, accel: 13, brake: 20, turn: 2.5, grip: 9, wheelR: 0.3, wheelW: 0.11, wheels: [[0, 0.66, true], [0, -0.63, false]], seat: [0, 0.93, -0.22], pose: 'ride', open: true, cam: [5.4, 1.5], colors: [0xc1121f, 0x1d4ed8, 0x111827, 0xf8fafc, 0x047857, 0xf97316] },
  mpv: { name: 'Mobil keluarga', len: 4.4, wid: 1.76, mass: 4, max: 29, accel: 8, brake: 18, turn: 1.75, grip: 8, wheelR: 0.36, wheelW: 0.22, wheels: [[0.79, 1.38, true], [-0.79, 1.38, true], [0.79, -1.38, false], [-0.79, -1.38, false]], seat: [-0.38, 0.82, 0.28], pose: 'drive', cam: [8, 2.4], colors: [0xc9ced4, 0x111418, 0xf4f4f2, 0x7f1d1d, 0x334155] },
  sedan: { name: 'Sedan', len: 4.55, wid: 1.78, mass: 4, max: 36, accel: 10, brake: 20, turn: 1.85, grip: 8.5, wheelR: 0.34, wheelW: 0.22, wheels: [[0.8, 1.42, true], [-0.8, 1.42, true], [0.8, -1.42, false], [-0.8, -1.42, false]], seat: [-0.38, 0.62, 0.08], pose: 'drive', cam: [8, 2.2], colors: [0x991b1b, 0x0f172a, 0xe2e8f0, 0x1e3a8a, 0x0f766e] },
  taxi: { name: 'Taksi Kota', len: 4.55, wid: 1.78, mass: 4, max: 31, accel: 8.5, brake: 19, turn: 1.8, grip: 8.5, wheelR: 0.34, wheelW: 0.22, wheels: [[0.8, 1.42, true], [-0.8, 1.42, true], [0.8, -1.42, false], [-0.8, -1.42, false]], seat: [-0.38, 0.62, 0.08], pose: 'drive', cam: [8, 2.2], colors: [0x0e7490] },
  suv: { name: 'SUV', len: 4.65, wid: 1.92, mass: 5, max: 33, accel: 9, brake: 19, turn: 1.7, grip: 8, wheelR: 0.42, wheelW: 0.27, wheels: [[0.85, 1.45, true], [-0.85, 1.45, true], [0.85, -1.45, false], [-0.85, -1.45, false]], seat: [-0.42, 0.98, 0.22], pose: 'drive', cam: [8.5, 2.7], colors: [0x1c1917, 0xf5f5f4, 0x3f6212, 0x9a3412] },
  angkot: { name: 'Angkot', len: 4.0, wid: 1.7, mass: 4, max: 24, accel: 6.5, brake: 16, turn: 1.95, grip: 7.5, wheelR: 0.33, wheelW: 0.2, wheels: [[0.76, 1.3, true], [-0.76, 1.3, true], [0.76, -1.25, false], [-0.76, -1.25, false]], seat: [-0.38, 0.95, 0.95], pose: 'drive', cam: [8, 2.6], colors: [0x1d4ed8, 0xdc2626, 0x0891b2, 0x15803d] },
  bajaj: { name: 'Bajaj', len: 2.65, wid: 1.34, mass: 2, max: 19, accel: 7, brake: 15, turn: 2.6, grip: 7, wheelR: 0.24, wheelW: 0.13, wheels: [[0, 0.98, true], [0.6, -0.82, false], [-0.6, -0.82, false]], seat: [0, 0.82, 0.12], pose: 'drive', open: true, cam: [6, 1.9], colors: [0x1e63c8] },
  bus: { name: 'Bus TransKota', len: 11.4, wid: 2.55, mass: 14, max: 21, accel: 4.5, brake: 12, turn: 1.1, grip: 9, wheelR: 0.52, wheelW: 0.3, wheels: [[1.12, 3.7, true], [-1.12, 3.7, true], [1.12, -3.4, false], [-1.12, -3.4, false]], seat: [-0.65, 1.05, 4.6], pose: 'drive', cam: [16, 4.6], colors: [0x0f766e, 0xe2e8f0] },
  truck: { name: 'Truk bak', len: 6.2, wid: 2.24, mass: 9, max: 23, accel: 5, brake: 13, turn: 1.4, grip: 8, wheelR: 0.46, wheelW: 0.3, wheels: [[0.98, 2.2, true], [-0.98, 2.2, true], [0.98, -2.1, false], [-0.98, -2.1, false]], seat: [-0.5, 1.3, 1.8], pose: 'drive', cam: [11, 3.8], colors: [0xeab308, 0x7f1d1d] },
  police: { name: 'Mobil petugas', len: 4.55, wid: 1.78, mass: 4.5, max: 34, accel: 10, brake: 20, turn: 1.9, grip: 8.5, wheelR: 0.34, wheelW: 0.22, wheels: [[0.8, 1.42, true], [-0.8, 1.42, true], [0.8, -1.42, false], [-0.8, -1.42, false]], seat: [-0.38, 0.62, 0.08], pose: 'drive', cam: [8, 2.2], colors: [0xf1f5f9] },
  boat: { name: 'Perahu karet', len: 3.6, wid: 1.9, mass: 3, max: 9, accel: 4, brake: 5, turn: 1.6, grip: 1.6, wheelR: 0, wheelW: 0, wheels: [], seat: [0, 0.62, -0.95], pose: 'sit', open: true, cam: [8, 3], colors: [0xf97316] },
};

const modelCache = new Map();
function modelGeometry(type, color) {
  const key = type + color;
  if (!modelCache.has(key)) {
    const c = collector();
    MODELS[type](c, color);
    modelCache.set(key, c.build());
  }
  return modelCache.get(key);
}

export class Vehicle {
  constructor(game, type, x, z, heading, { color, driver = null } = {}) {
    const spec = SPECS[type];
    this.game = game;
    this.type = type;
    this.spec = spec;
    this.color = color ?? spec.colors[Math.floor(Math.random() * spec.colors.length)];
    this.pos = new THREE.Vector3(x, 0, z);
    this.heading = heading;
    this.vx = 0;
    this.vz = 0;
    this.steer = 0;
    this.roll = 0;
    this.pitch = 0;
    this.spin = 0;
    this.braking = false;
    this.lastVf = 0;

    this.mesh = new THREE.Group();
    this.body = new THREE.Group();
    this.mesh.add(this.body);
    const mats = game.vmats;
    for (const [name, geo] of Object.entries(modelGeometry(type, this.color))) {
      const m = new THREE.Mesh(geo, mats[name]);
      m.castShadow = name !== 'sign';
      m.receiveShadow = true;
      this.body.add(m);
      if (name === 'tail') this.tail = m;
    }
    this.wheels = spec.wheels.map(([wx, wz, steers]) => {
      const holder = new THREE.Group();
      holder.position.set(wx, spec.wheelR, wz);
      const spinner = new THREE.Group();
      for (const [name, geo] of Object.entries(wheelGeometry(spec.wheelR, spec.wheelW))) {
        const m = new THREE.Mesh(geo, mats[name]);
        m.castShadow = name === 'plain';
        spinner.add(m);
      }
      holder.add(spinner);
      (spec.open ? this.body : this.mesh).add(holder);
      return { holder, spinner, steers };
    });
    this.rider = null;
    if (driver) this.seat(driver);
    game.scene.add(this.mesh);
    this.sync(0);
  }

  seat(outfit) {
    this.unseat();
    const ch = createCharacter(outfit);
    const [x, y, z] = this.spec.seat;
    ch.root.position.set(x, y - 0.93 * (outfit.scale ?? 1), z);
    for (let i = 0; i < 40; i++) animate(ch, this.spec.pose, 0.1);
    this.body.add(ch.root);
    this.rider = ch;
    this.riderOutfit = outfit;
  }

  unseat() {
    if (!this.rider) return;
    this.body.remove(this.rider.root);
    this.rider.mesh.skeleton.dispose();
    this.rider = null;
  }

  get forwardSpeed() {
    return this.vx * Math.sin(this.heading) + this.vz * Math.cos(this.heading);
  }
  get speed() {
    return Math.hypot(this.vx, this.vz);
  }
  forward() {
    return { x: Math.sin(this.heading), z: Math.cos(this.heading) };
  }

  // Player/police/race driving. Returns the strongest impact speed this step.
  drive(dt, { throttle = 0, steer = 0, handbrake = false, boost = 1 }, colliders) {
    const s = this.spec;
    const fx = Math.sin(this.heading), fz = Math.cos(this.heading);
    const rx = -fz, rz = fx;
    let vf = this.vx * fx + this.vz * fz;
    let vl = this.vx * rx + this.vz * rz;
    const max = s.max * boost;
    this.braking = false;
    if (throttle > 0.01) {
      if (vf < -0.5) {
        vf += s.brake * dt;
        this.braking = true;
      } else vf += s.accel * boost * throttle * Math.max(0, 1 - (vf / max) ** 2) * dt;
    } else if (throttle < -0.01) {
      if (vf > 0.6) {
        vf -= s.brake * -throttle * dt;
        this.braking = true;
      } else vf = Math.max(-max * 0.28, vf + s.accel * 0.6 * throttle * dt);
    } else vf -= Math.sign(vf) * Math.min(Math.abs(vf), 1.6 * dt);
    if (handbrake) {
      vf -= Math.sign(vf) * Math.min(Math.abs(vf), 7 * dt);
      this.braking = true;
    }
    vf *= Math.exp(-0.06 * dt);
    const water = this.type !== 'boat' && this.game.waterDepth(this.pos.x, this.pos.z);
    if (water > 0.15) vf *= Math.exp(-water * 2.2 * dt);
    if (this.type === 'boat' && !this.game.waterDepth(this.pos.x, this.pos.z)) vf *= Math.exp(-3 * dt);
    const grip = handbrake ? s.grip * 0.18 : s.grip * (this.game.env.wet > 0.5 ? 0.62 : 1);
    vl *= Math.exp(-grip * dt);
    this.steer = damp(this.steer, steer, 9, dt);
    const sp = Math.abs(vf);
    const yaw = this.steer * s.turn * clamp(sp / 7, 0, 1) * (1 - 0.5 * clamp(sp / s.max, 0, 1)) * Math.sign(vf) * (handbrake ? 1.35 : 1);
    this.heading -= yaw * dt;
    this.vx = fx * vf + rx * vl;
    this.vz = fz * vf + rz * vl;
    this.pos.x += this.vx * dt;
    this.pos.z += this.vz * dt;
    return colliders ? this.collideStatic(colliders) : 0;
  }

  circles() {
    const s = this.spec;
    const r = s.wid / 2 + 0.05;
    const half = Math.max(0, s.len / 2 - r);
    const n = s.len > 8 ? 4 : half > 0.2 ? 2 : 1;
    const f = this.forward();
    const out = [];
    for (let i = 0; i < n; i++) {
      const o = n === 1 ? 0 : -half + (i / (n - 1)) * half * 2;
      out.push({ x: this.pos.x + f.x * o, z: this.pos.z + f.z * o, r, o });
    }
    return out;
  }

  collideStatic(colliders) {
    let impact = 0;
    for (const c of this.circles()) {
      const p = { x: c.x, y: 0, z: c.z };
      const n = colliders.resolve(p, c.r, 0.4);
      if (!n) continue;
      const dx = p.x - c.x, dz = p.z - c.z;
      this.pos.x += dx;
      this.pos.z += dz;
      const into = this.vx * n.x + this.vz * n.z;
      if (into < 0) {
        impact = Math.max(impact, -into);
        this.vx -= n.x * into * 1.25;
        this.vz -= n.z * into * 1.25;
        this.vx *= 0.92;
        this.vz *= 0.92;
        // Glance off walls instead of sticking to them.
        const f = this.forward();
        this.heading += clamp((c.o >= 0 ? 1 : -1) * (f.x * n.z - f.z * n.x) * into * 0.02, -0.08, 0.08);
      }
    }
    return impact;
  }

  sync(dt) {
    const s = this.spec;
    const vf = this.forwardSpeed;
    const boatY = this.type === 'boat' ? this.game.waterDepth(this.pos.x, this.pos.z) : 0;
    const y = this.game.groundY(this.pos.x, this.pos.z);
    this.pos.y = damp(this.pos.y, y + (boatY ? boatY - 0.16 : 0), 14, dt || 1);
    this.mesh.position.copy(this.pos);
    this.mesh.rotation.y = this.heading;
    if (dt) {
      const accel = (vf - this.lastVf) / dt;
      this.lastVf = vf;
      const lean = this.type === 'motor' ? this.steer * clamp(Math.abs(vf) / 14, 0, 1) * 0.55 : -this.steer * clamp(vf / 20, -1, 1) * 0.045;
      this.roll = damp(this.roll, lean, 8, dt);
      this.pitch = damp(this.pitch, clamp(-accel * 0.0035, -0.04, 0.05), 6, dt);
      this.spin += (vf * dt) / (s.wheelR || 1);
    }
    this.body.rotation.set(this.type === 'motor' ? 0 : this.pitch, 0, this.roll);
    if (this.type === 'boat') this.body.position.y = Math.sin(performance.now() / 420) * 0.04;
    for (const w of this.wheels) {
      w.spinner.rotation.x = this.spin;
      if (w.steers) w.holder.rotation.y = -this.steer * 0.45;
    }
    if (this.tail) this.tail.material = this.braking ? this.game.vmats.brake : this.game.vmats.tail;
  }

  dispose() {
    this.unseat();
    this.game.scene.remove(this.mesh);
  }
}

// Momentum exchange between two vehicles; returns relative impact speed.
export function collideVehicles(a, b) {
  const dx = a.pos.x - b.pos.x, dz = a.pos.z - b.pos.z;
  const reach = (a.spec.len + b.spec.len) / 2 + 0.6;
  if (dx * dx + dz * dz > reach * reach) return 0;
  let impact = 0;
  for (const ca of a.circles()) {
    for (const cb of b.circles()) {
      let nx = ca.x - cb.x, nz = ca.z - cb.z;
      const d = Math.hypot(nx, nz), min = ca.r + cb.r;
      if (d >= min || d < 1e-4) continue;
      nx /= d;
      nz /= d;
      const push = min - d, total = a.spec.mass + b.spec.mass;
      const wa = b.spec.mass / total, wb = a.spec.mass / total;
      a.pos.x += nx * push * wa;
      a.pos.z += nz * push * wa;
      b.pos.x -= nx * push * wb;
      b.pos.z -= nz * push * wb;
      ca.x += nx * push * wa;
      ca.z += nz * push * wa;
      const rel = (a.vx - b.vx) * nx + (a.vz - b.vz) * nz;
      if (rel < 0) {
        impact = Math.max(impact, -rel);
        const j = -rel * 1.25;
        a.vx += nx * j * wa;
        a.vz += nz * j * wa;
        b.vx -= nx * j * wb;
        b.vz -= nz * j * wb;
      }
    }
  }
  return impact;
}

export { OUTFITS };
