import * as THREE from 'three';
export const Q = { level: 1 };               // 0 hemat, 1 seimbang, 2 indah
export function rng(seed) { let a = seed >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
export const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
export const lerp = (a, b, t) => a + (b - a) * t;
export const damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt));
export const sudutBeda = (a, b) => { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return d; };

const _c = new THREE.Color(), _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = new THREE.Vector3(), _s = new THREE.Vector3();
export function mtx(x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) {
  return new THREE.Matrix4().compose(_p.set(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz)), _s.set(sx, sy, sz));
}
// Penggabung geometri: banyak bentuk jadi satu draw call dengan warna per titik.
export class Geo {
  constructor() { this.p = []; this.n = []; this.c = []; this.u = []; }
  add(g, m, color, grad = 0) {
    if (g.index) g = g.toNonIndexed(); else g = g.clone();
    if (m) g.applyMatrix4(m);
    const P = g.attributes.position.array, N = g.attributes.normal.array, U = g.attributes.uv?.array; _c.set(color);
    let lo = 1e9, hi = -1e9; if (grad) for (let i = 1; i < P.length; i += 3) { if (P[i] < lo) lo = P[i]; if (P[i] > hi) hi = P[i]; }
    for (let i = 0, k = 0; i < P.length; i += 3, k += 2) {
      this.p.push(P[i], P[i + 1], P[i + 2]); this.n.push(N[i], N[i + 1], N[i + 2]); this.u.push(U ? U[k] : 0, U ? U[k + 1] : 0);
      const f = grad ? 1 - grad * (1 - (P[i + 1] - lo) / (hi - lo || 1)) : 1; this.c.push(_c.r * f, _c.g * f, _c.b * f);
    }
    return this;
  }
  box(x, y, z, w, h, d, color, ry = 0, grad = 0) { return this.add(new THREE.BoxGeometry(w, h, d), mtx(x, y + h / 2, z, 0, ry), color, grad); }
  cyl(x, y, z, r1, r2, h, color, seg = 12, m) { return this.add(new THREE.CylinderGeometry(r2, r1, h, seg), m || mtx(x, y + h / 2, z), color); }
  sph(x, y, z, r, color, sy = 1, sz = 1, w = 14, h = 10) { return this.add(new THREE.SphereGeometry(r, w, h), mtx(x, y, z, 0, 0, 0, 1, sy, sz), color); }
  quad(x, y, z, w, d, color, ry = 0) { return this.add(new THREE.PlaneGeometry(w, d), new THREE.Matrix4().makeRotationY(ry).setPosition(x, y, z).multiply(_m.makeRotationX(-Math.PI / 2)), color); }
  // Dinding bertekstur jendela; satu sel UV = satu jendela
  wall(x, y, z, w, h, d, color, cw = 3.4, ch = 3.4) {
    _c.set(color); const hw = w / 2, hd = d / 2, F = [[-hw, hd, hw, hd, 0, 1, w], [hw, hd, hw, -hd, 1, 0, d], [hw, -hd, -hw, -hd, 0, -1, w], [-hw, -hd, -hw, hd, -1, 0, d]];
    F.forEach(([ax, az, bx, bz, nx, nz, len], k) => {
      const u = Math.max(1, Math.round(len / cw)) / 4, v = Math.max(1, Math.round(h / ch)) / 4, o = ((x * 7 + z * 13 + k * 3 | 0) % 4) / 4;
      for (const [px, py, pz, uu, vv] of [[ax, 0, az, 0, 0], [bx, 0, bz, u, 0], [bx, h, bz, u, v], [ax, 0, az, 0, 0], [bx, h, bz, u, v], [ax, h, az, 0, v]]) {
        this.p.push(x + px, y + py, z + pz); this.n.push(nx, 0, nz); this.u.push(uu + o, vv + o); const f = py ? 1 : .72; this.c.push(_c.r * f, _c.g * f, _c.b * f);
      }
    }); return this;
  }
  build() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2)); return g;
  }
}
export function mat(o = {}) {
  if (Q.level === 0) { const { roughness, metalness, envMapIntensity, ...r } = o; return new THREE.MeshLambertMaterial({ vertexColors: true, ...r }); }
  return new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .8, metalness: 0, ...o });
}
export function kanvas(w, h, f) { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); return c; }
export function tekstur(c, rep = false, srgb = true) { const t = new THREE.CanvasTexture(c); if (rep) t.wrapS = t.wrapT = THREE.RepeatWrapping; if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = Q.level ? 8 : 2; return t; }

// Tiga gaya fasad: kaca, apartemen, rumah. Mengembalikan material dengan peta warna dan peta nyala.
export function fasad(gaya) {
  const R = rng(gaya * 77 + 5), S = 512, C = S / 4;
  const lit = []; for (let i = 0; i < 16; i++) lit.push(R() < [.5, .55, .6][gaya] ? .35 + R() * .65 : 0);
  const col = kanvas(S, S, g => {
    g.fillStyle = ['#dfe9f2', '#ffffff', '#ffffff'][gaya]; g.fillRect(0, 0, S, S);
    for (let i = 0; i < 16; i++) {
      const x = (i % 4) * C, y = (i >> 2) * C;
      if (gaya === 0) { const q = g.createLinearGradient(x, y, x + C, y + C); const b = R() * 24; q.addColorStop(0, `rgb(${96 + b},${140 + b},${168 + b})`); q.addColorStop(1, `rgb(${52 + b},${84 + b},${116 + b})`); g.fillStyle = q; g.fillRect(x + 4, y + 14, C - 8, C - 18); g.fillStyle = 'rgba(255,255,255,.5)'; g.fillRect(x + C / 2 - 2, y + 14, 3, C - 18); }
      if (gaya === 1) { g.fillStyle = '#cfc8c0'; g.fillRect(x, y + C - 10, C, 10); g.fillStyle = '#3e5364'; g.fillRect(x + 22, y + 26, C - 44, C - 44); g.fillStyle = '#7f9bb0'; g.fillRect(x + 26, y + 30, (C - 56) / 2, C - 52); g.fillStyle = '#5f7a8e'; g.fillRect(x + C / 2 + 2, y + 30, (C - 56) / 2, C - 52); if (i % 3 === 0) { g.fillStyle = 'rgba(60,50,70,.55)'; for (let k = 0; k < 9; k++) g.fillRect(x + 12 + k * 12, y + C - 42, 3, 32); g.fillRect(x + 10, y + C - 44, C - 20, 5); } }
      if (gaya === 2) { g.fillStyle = 'rgba(0,0,0,.06)'; for (let k = 0; k < 6; k++) g.fillRect(x, y + k * C / 6, C, 2); g.fillStyle = '#fff'; g.fillRect(x + 26, y + 26, C - 52, C - 56); g.fillStyle = '#6d8da3'; g.fillRect(x + 32, y + 32, C - 64, C - 68); g.fillStyle = '#fff'; g.fillRect(x + C / 2 - 2, y + 32, 4, C - 68); }
    }
  });
  const em = kanvas(S, S, g => {
    g.fillStyle = '#000'; g.fillRect(0, 0, S, S);
    for (let i = 0; i < 16; i++) if (lit[i]) { const x = (i % 4) * C, y = (i >> 2) * C, w = R(); g.globalAlpha = lit[i]; g.fillStyle = w < .72 ? '#ffc983' : w < .88 ? '#9fd8ff' : '#ff9fc4'; if (gaya === 0) g.fillRect(x + 5, y + 15, C - 10, C - 20); else if (gaya === 1) g.fillRect(x + 25, y + 29, C - 50, C - 50); else g.fillRect(x + 32, y + 32, C - 64, C - 68); }
  });
  return mat({ map: tekstur(col, true), emissiveMap: tekstur(em, true), emissive: 0xffffff, emissiveIntensity: 0, roughness: [.18, .75, .85][gaya], metalness: [.55, 0, 0][gaya] });
}
export function papan(teks, w, h, { bg = '#1d1238', fg = '#fff', font = 'Bungee', sub = '' } = {}) {
  const pw = 1024, ph = Math.round(pw * h / w);
  const lukis = g => {
    g.fillStyle = bg; g.fillRect(0, 0, pw, ph); g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle';
    const L = teks.split('\n'); let s = ph / (L.length + (sub ? 1.2 : .5)) * .82; g.font = `${s}px ${font}`; const mx = Math.max(...L.map(l => g.measureText(l).width)); if (mx > pw * .9) { s *= pw * .9 / mx; g.font = `${s}px ${font}`; }
    const top = ph / 2 - (L.length - 1) * s * .55 - (sub ? s * .35 : 0); L.forEach((l, i) => g.fillText(l, pw / 2, top + i * s * 1.1));
    if (sub) { let ss = Math.min(s * .6, ph * .16); g.font = `600 ${ss}px Atkinson`; const sw = g.measureText(sub).width; if (sw > pw * .92) g.font = `600 ${ss * pw * .92 / sw}px Atkinson`; g.fillText(sub, pw / 2, top + L.length * s * 1.05); }
  };
  const c = kanvas(pw, ph, lukis), t = tekstur(c), m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: t, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: .15, roughness: .6 })); m.userData.ulang = () => { lukis(c.getContext('2d')); t.needsUpdate = true; }; return m;
}
