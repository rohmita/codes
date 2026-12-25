// Keadaan bersama, penyimpanan, dan alat bantu kecil.
import * as THREE from 'three';
export const G = { t: 0, dt: 0, playing: false, paused: false };
export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
export const damp = (k, dt) => 1 - Math.exp(-k * dt);
export const pick = a => a[Math.floor(Math.random() * a.length)];
export const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
export const nf = (n, d = 0) => Number(n).toLocaleString('id-ID', { maximumFractionDigits: d, minimumFractionDigits: 0 });
export const rng = seed => () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
export const wait = ms => new Promise(r => setTimeout(r, ms));

// ---------- simpanan ----------
const KEY = 'stem-city-5-outer-space';
const fresh = () => ({ v: 1, started: false, hero: 'raka', ai: false, xp: 0, power: 80, cur: 0, step: 0, miss: 0, stars: {}, cards: [], cat: [], caps: [], cons: [], built: [], colors: {}, world: 'garuda', decoded: false, ending: '', refl: [], quizLv: 1, streak: 0, seenQuiz: [], met: [], set: { sound: 1, music: 1, voice: 1, quiz: 1, quality: 'auto', invert: 0, stab: 0 } });
export let S = fresh();
let store = null;
try { store = window.localStorage; store.setItem(KEY + '-t', '1'); store.removeItem(KEY + '-t'); } catch { store = null; }
export const canSave = () => !!store;
export function load() {
  try {
    const d = JSON.parse(store?.getItem(KEY) || 'null');
    if (d && d.v === 1) {
      const f = fresh();
      for (const k in f) if (d[k] !== undefined && typeof d[k] === typeof f[k] && Array.isArray(d[k]) === Array.isArray(f[k])) f[k] = k === 'set' ? { ...f.set, ...d.set } : d[k];
      S = f;
    }
  } catch { S = fresh(); }
  G.S = S; return S;
}
let tmr = 0;
export function save(now) { clearTimeout(tmr); const w = () => { try { store?.setItem(KEY, JSON.stringify(S)); } catch { /* penuh atau diblokir: main terus */ } }; if (now) w(); else tmr = setTimeout(w, 400); }
export function reset(keepSet = true) { const s = S.set, h = S.hero, a = S.ai; S = fresh(); if (keepSet) { S.set = s; S.hero = h; S.ai = a; } G.S = S; save(true); }
export const add = (arr, id) => { if (arr.includes(id)) return false; arr.push(id); save(); return true; };

// ---------- bahan 3D ----------
const mats = new Map();
export function M(color, o = {}) {
  const k = color + JSON.stringify(o);
  if (!mats.has(k)) mats.set(k, new THREE.MeshStandardMaterial({ color, roughness: .62, metalness: .04, ...o }));
  return mats.get(k);
}
export const glow = (color, i = 1.6) => M(color, { emissive: color, emissiveIntensity: i });
export const GEO = {
  box: new THREE.BoxGeometry(1, 1, 1), sph: new THREE.SphereGeometry(1, 24, 16), sphLo: new THREE.SphereGeometry(1, 10, 7),
  cyl: new THREE.CylinderGeometry(1, 1, 1, 24), cone: new THREE.ConeGeometry(1, 1, 24), dome: new THREE.SphereGeometry(1, 28, 12, 0, Math.PI * 2, 0, Math.PI / 2),
  rock: new THREE.IcosahedronGeometry(1, 1), torus: new THREE.TorusGeometry(1, .08, 10, 40), torusFat: new THREE.TorusGeometry(1, .2, 12, 32),
  caps: new THREE.CapsuleGeometry(1, 1, 6, 16), oct: new THREE.OctahedronGeometry(1, 0), hex: new THREE.CylinderGeometry(1, 1, 1, 6), plane: new THREE.PlaneGeometry(1, 1),
};
export function part(parent, geo, mat, p = [0, 0, 0], s = 1, r) {
  const m = new THREE.Mesh(typeof geo === 'string' ? GEO[geo] : geo, typeof mat === 'string' ? M(mat) : mat);
  m.position.set(...p); Array.isArray(s) ? m.scale.set(...s) : m.scale.setScalar(s); if (r) m.rotation.set(...r);
  m.castShadow = !m.material.transparent; m.receiveShadow = !m.material.transparent; parent?.add(m); return m;
}
export function canvasTex(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; }
let gt; export const glowTex = () => gt ||= canvasTex(128, 128, (x) => { const g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.25, 'rgba(255,255,255,.45)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); });
export function sprite(color, size, op = 1) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color, transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false })); s.scale.setScalar(size); return s; }
// orientasi: sumbu y = up, sumbu z = depan
const _x = V(), _z = V(), _m = new THREE.Matrix4();
export function orient(q, up, fwd) { _x.crossVectors(up, fwd); if (_x.lengthSq() < 1e-6) { _x.set(1, 0, 0).cross(up); if (_x.lengthSq() < 1e-6) _x.set(0, 0, 1); } _x.normalize(); _z.crossVectors(_x, up).normalize(); _m.makeBasis(_x, up, _z); return q.setFromRotationMatrix(_m); }
export function dispose(o) { o.removeFromParent(); }
