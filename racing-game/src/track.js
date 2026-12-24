// Lintasan tertutup prosedural. Semua mobil hidup di koordinat lintasan:
//   s = jarak sepanjang jalan (m), d = geser ke samping (+ kanan), h = tinggi di atas aspal.
import * as THREE from 'three';
import { rng, clamp, lerp, mod, angleDiff } from './util.js';

export const HALF_W = 9.5;
const STEP = 3;
const UP = new THREE.Vector3(0, 1, 0);

export class Track {
  constructor(def) {
    const R = rng(def.seed);
    const N = 16;
    const pts = [];
    const radius = def.radius ?? 340;
    const ph = R() * 6.28;
    for (let i = 0; i < N; i++) {
      const a = (i / N) * Math.PI * 2;
      const r = radius * (1 + (R() - 0.5) * (def.wild ?? 0.55));
      const y = (Math.sin(a * 2 + ph) * 0.6 + (R() - 0.5) * 0.8) * (def.hill ?? 12);
      pts.push(new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r));
    }
    const curve = new THREE.CatmullRomCurve3(pts, true, 'centripetal');
    this.length = curve.getLength();
    const n = Math.round(this.length / STEP);
    this.n = n;
    this.step = this.length / n;

    const pos = curve.getSpacedPoints(n).slice(0, n);
    // haluskan agar tidak ada tikungan patah
    for (let pass = 0; pass < 12; pass++) {
      const prev = pos.map((p) => p.clone());
      for (let i = 0; i < n; i++) {
        pos[i].copy(prev[i]).multiplyScalar(2).add(prev[mod(i - 1, n)]).add(prev[mod(i + 1, n)]).multiplyScalar(0.25);
      }
    }
    this.pos = pos;
    this.tan = [];
    this.right = [];
    this.theta = [];
    for (let i = 0; i < n; i++) {
      const t = pos[mod(i + 1, n)].clone().sub(pos[mod(i - 1, n)]).normalize();
      this.tan.push(t);
      this.right.push(new THREE.Vector3().crossVectors(t, UP).normalize());
      this.theta.push(Math.atan2(t.x, t.z));
    }
    // kelengkungan bertanda: + = belok kanan
    let k = [];
    for (let i = 0; i < n; i++) {
      k.push(-angleDiff(this.theta[mod(i + 1, n)], this.theta[mod(i - 1, n)]) / (2 * this.step));
    }
    for (let pass = 0; pass < 8; pass++) {
      k = k.map((v, i) => (k[mod(i - 1, n)] + v * 2 + k[mod(i + 1, n)]) / 4);
    }
    this.k = k;
    this.bank = k.map((v) => clamp(v * 14, -0.16, 0.16));

    // ramp lompat & panel boost, hanya di bagian yang relatif lurus
    const straight = [];
    for (let i = 40; i < n - 30; i++) {
      let worst = 0;
      for (let j = -6; j <= 18; j++) worst = Math.max(worst, Math.abs(k[mod(i + j, n)]));
      straight.push({ i, worst });
    }
    straight.sort((a, b) => a.worst - b.worst);
    const chosen = [];
    for (const c of straight) {
      if (chosen.length >= 9) break;
      if (chosen.every((o) => Math.abs(o - c.i) > 55)) chosen.push(c.i);
    }
    this.ramps = [];
    this.pads = [];
    chosen.forEach((i, idx) => {
      const s = i * this.step;
      const lane = [-4.6, 0, 4.6][Math.floor(R() * 3)];
      if (idx % 3 === 0) this.ramps.push({ s, d: lane, w: 6, len: 11, height: 1.7 });
      else this.pads.push({ s, d: lane, w: 4, len: 9 });
    });
  }

  // interpolasi kerangka lintasan di jarak s
  frame(s, out = {}) {
    const f = mod(s, this.length) / this.step;
    const i = Math.floor(f) % this.n;
    const j = (i + 1) % this.n;
    const t = f - Math.floor(f);
    out.pos = (out.pos || new THREE.Vector3()).lerpVectors(this.pos[i], this.pos[j], t);
    out.tan = (out.tan || new THREE.Vector3()).lerpVectors(this.tan[i], this.tan[j], t).normalize();
    out.right = (out.right || new THREE.Vector3()).lerpVectors(this.right[i], this.right[j], t).normalize();
    out.theta = this.theta[i] + angleDiff(this.theta[j], this.theta[i]) * t;
    out.k = lerp(this.k[i], this.k[j], t);
    out.bank = lerp(this.bank[i], this.bank[j], t);
    out.pitch = Math.asin(clamp(out.tan.y, -1, 1));
    return out;
  }

  point(s, d, h = 0, out = new THREE.Vector3()) {
    const f = this.frame(s, this._f || (this._f = {}));
    out.copy(f.pos).addScaledVector(f.right, d);
    out.y += -d * Math.sin(f.bank) + h;
    return out;
  }

  // jarak relatif b - a di lintasan melingkar, dalam rentang [-L/2, L/2)
  rel(a, b) {
    const L = this.length;
    return mod(b - a + L / 2, L) - L / 2;
  }
}
