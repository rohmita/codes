// Alat bantu geometri: menggabungkan banyak bentuk menjadi satu mesh berwarna-vertex supaya ringan.
import * as THREE from 'three';
export const G = {};                      // konteks bersama seluruh gim
export const C = new THREE.Color();
export const R = (a, b) => a + Math.random() * (b - a);
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const redam = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt));
export const sudutDekat = (a, b) => { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return d; };
export function acak(seed) { let s = seed; return () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = new THREE.Vector3(), _s = new THREE.Vector3();
export class Batch {
  constructor() { this.g = []; this.n = 0; this.ox = 0; this.oy = 0; this.oz = 0; }
  at(x, z, y = 0) { this.ox = x; this.oz = z; this.oy = y; return this; }
  add(geo, color, x = 0, y = 0, z = 0, o = {}) {
    const g = geo.index ? geo.toNonIndexed() : geo.clone();
    _e.set(o.rx || 0, o.ry || 0, o.rz || 0, 'YXZ'); _q.setFromEuler(_e);
    const s = o.s || 1; _s.set(o.sx || s, o.sy || s, o.sz || s);
    g.applyMatrix4(_m.compose(_p.set(x + this.ox, y + this.oy, z + this.oz), _q, _s));
    const n = g.attributes.position.count, a = new Float32Array(n * 3);
    C.set(color); for (let i = 0; i < n; i++) { a[i * 3] = C.r; a[i * 3 + 1] = C.g; a[i * 3 + 2] = C.b; }
    g.setAttribute('color', new THREE.BufferAttribute(a, 3));
    this.g.push(g); const r = [this.n, n]; this.n += n; return r;
  }
  box(w, h, d, color, x, y, z, o) { return this.add(new THREE.BoxGeometry(w, h, d), color, x, y + h / 2, z, o); }
  cyl(r1, r2, h, color, x, y, z, o = {}) { return this.add(new THREE.CylinderGeometry(r1, r2, h, o.seg || 16, 1, !!o.open), color, x, y + h / 2, z, o); }
  bola(r, color, x, y, z, o = {}) { return this.add(new THREE.SphereGeometry(r, o.seg || 14, Math.max(6, (o.seg || 14) * .7 | 0)), color, x, y, z, o); }
  geo() {
    const out = new THREE.BufferGeometry();
    for (const [k, w] of [['position', 3], ['normal', 3], ['uv', 2], ['color', 3]]) {
      const a = new Float32Array(this.n * w); let i = 0;
      for (const g of this.g) { if (g.attributes[k]) a.set(g.attributes[k].array, i); i += g.attributes.position.count * w; }
      out.setAttribute(k, new THREE.BufferAttribute(a, w));
    }
    this.g.forEach(g => g.dispose()); this.g = [];
    return out;
  }
  mesh(mat, { cast = true, recv = true } = {}) { const m = new THREE.Mesh(this.geo(), mat); m.castShadow = cast; m.receiveShadow = recv; return m; }
}
export function kanvas(w, h, draw, { rep = false, srgb = true } = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; if (rep) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t;
}
export const TEXFONT = '"Baloo 2","Lexend",system-ui,sans-serif';
export function papan(teks, { bg = '#0e3b43', fg = '#fff8ea', w = 512, h = 128, px = 64 } = {}) {
  return kanvas(w, h, (c) => {
    c.fillStyle = bg; c.beginPath(); c.roundRect(4, 4, w - 8, h - 8, 28); c.fill();
    c.fillStyle = fg; c.textAlign = 'center'; c.textBaseline = 'middle';
    let p = px; do { c.font = `800 ${p}px ${TEXFONT}`; p -= 2; } while (c.measureText(teks).width > w - 50 && p > 16);
    c.fillText(teks, w / 2, h / 2 + 5);
  });
}
export function label(teks, o = {}) {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: papan(teks, o), transparent: true, depthWrite: false, fog: true }));
  const k = o.skala || 9; s.scale.set(k, k * (o.h || 128) / (o.w || 512), 1); return s;
}
