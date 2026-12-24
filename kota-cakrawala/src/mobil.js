import * as THREE from 'three';
import { Geo, mat, mtx, clamp, damp, lerp, Q } from './gfx.js';
export const JENIS = {
  kota:  { nama:'Listrik Mungil', maks:22, gas:8.5, putar:1.9, cek:1.15, L:3.7, W:1.72, atap:1.5, prof:[[-1.85,.35],[-1.88,.85],[-1.6,.98],[1.35,.9],[1.82,.72],[1.86,.35]], kab:[[-1.55,.95],[-1.25,1.5],[.35,1.52],[1.15,.92]] },
  sport: { nama:'Kilat Senja', maks:31, gas:13, putar:1.85, cek:1.3, L:4.4, W:1.9, prof:[[-2.15,.32],[-2.2,.92],[-1.7,1.0],[.8,.8],[2.1,.58],[2.2,.32]], kab:[[-1.7,.96],[-.7,1.3],[.15,1.3],[1.15,.78]], sayap:1 },
  jip:   { nama:'Jip Riset', maks:24, gas:9.5, putar:1.75, cek:1.35, L:4.1, W:1.95, naik:.18, prof:[[-2.02,.5],[-2.05,1.18],[1.0,1.18],[1.95,1.1],[2.05,.5]], kab:[[-1.95,1.15],[-1.9,1.85],[.55,1.85],[.95,1.15]] },
  pikap: { nama:'Pikap Pasar', maks:21, gas:8, putar:1.65, cek:1.35, L:4.6, W:1.9, naik:.06, prof:[[-2.3,.42],[-2.32,1.0],[1.2,1.02],[2.2,.92],[2.3,.42]], kab:[[-.35,1.0],[-.25,1.68],[.85,1.68],[1.45,1.0]], bak:1 },
  polisi:{ nama:'Patroli', maks:27, gas:11, putar:1.9, cek:1.3, L:4.3, W:1.86, prof:[[-2.12,.36],[-2.16,.92],[-1.7,1.0],[1.0,.92],[2.05,.76],[2.12,.36]], kab:[[-1.6,.96],[-1.0,1.48],[.35,1.48],[1.15,.9]], sirene:1 },
};
const simpan = {}; let bCat, bLampu, bRoda; const geoRoda = {};
function bentuk(jenis, warna) {
  const k = jenis + warna; if (simpan[k]) return simpan[k]; const J = JENIS[jenis], g = new Geo(), n = J.naik || 0;
  const ek = (pts, w, c, gr) => { const s = new THREE.Shape(); pts.forEach(([a, b], i) => i ? s.lineTo(a, b + n) : s.moveTo(a, b + n)); const e = new THREE.ExtrudeGeometry(s, { depth: w - .24, bevelEnabled: true, bevelSize: .1, bevelThickness: .12, bevelSegments: 2 }); e.translate(0, 0, -(w - .24) / 2).rotateY(-Math.PI / 2); g.add(e, null, c, gr); };
  ek(J.prof, J.W, warna, .25); ek(J.kab, J.W - .22, '#1b2433'); const [a, b, c, d] = J.kab; g.box(0, b[1] + n + .06, (b[0] + c[0]) / 2, J.W - .3, .08, c[0] - b[0] + .1, jenis === 'polisi' ? '#ffffff' : warna);
  for (const s of [-1, 1]) { g.add(new THREE.BoxGeometry(.07, Math.hypot(d[0] - c[0], c[1] - d[1]), .09), mtx(s * (J.W / 2 - .1), (c[1] + d[1]) / 2 + n, (c[0] + d[0]) / 2, -Math.atan2(d[0] - c[0], c[1] - d[1])), warna); g.box(s * (J.W / 2 + .1), d[1] + n + .02, d[0] - .25, .2, .13, .1, warna); g.box(s * (J.W / 2 + .005), .4 + n, 0, .04, .1, J.L * .5, '#1d1a28'); }
  g.box(0, .32 + n, J.L / 2 + .02, J.W - .3, .16, .12, '#1d1a28'); g.box(0, .32 + n, -J.L / 2 - .02, J.W - .3, .16, .12, '#1d1a28'); g.box(0, .5 + n, J.L / 2 + .07, .5, .13, .03, '#fff'); g.box(0, .55 + n, Math.min(...J.prof.map(p => p[0])) - .11, .5, .13, .03, '#fff');
  if (J.sayap) { g.box(0, 1.14, -2.05, 1.7, .05, .34, '#1d1a28'); for (const s of [-.6, .6]) g.box(s, .95, -2.05, .06, .2, .2, '#1d1a28'); g.box(0, .825, 1.1, .34, .02, 1.9, '#ffffff'); } if (J.bak) { g.box(0, 1.02 + n, -1.35, 1.5, .04, 1.7, '#2a2633'); for (const s of [-1, 1]) g.box(s * .84, 1.02 + n, -1.35, .12, .28, 1.85, warna); g.box(0, 1.02 + n, -2.25, 1.8, .28, .12, warna); g.box(-.3, 1.05 + n, -1.5, .7, .5, .7, '#c98f5a'); }
  if (jenis === 'jip') { g.cyl(0, 0, 0, .34, .34, .22, '#1d1a28', 14, mtx(0, 1.15 + n, -2.25, Math.PI / 2)); g.box(0, 1.96 + n, -.7, 1.4, .07, 1.9, '#1d1a28'); } if (J.sirene) { g.box(0, .55, 0, J.W + .02, .28, 1.3, '#2456c9'); }
  const l = new Geo(), y = J.prof.at(-1)[1] + n + .22, zb = Math.min(...J.prof.map(p => p[0])) - .1, zd = Math.max(...J.prof.map(p => p[0])) + .1; for (const s of [-1, 1]) { l.box(s * (J.W / 2 - .33), y - .06, zd - .02, .36, .13, .1, '#fff6d8'); l.box(s * (J.W / 2 - .3), y + .1, zb - .01, .4, .13, .06, '#ff2740'); } return simpan[k] = { b: g.build(), l: l.build() };
}
function roda() { if (geoRoda.g) return geoRoda.g; const g = new Geo(); g.add(new THREE.CylinderGeometry(.36, .36, .26, 18), mtx(0, 0, 0, 0, 0, Math.PI / 2), '#1c1a22'); g.add(new THREE.CylinderGeometry(.21, .21, .28, 12), mtx(0, 0, 0, 0, 0, Math.PI / 2), '#d9d6e2'); for (let k = 0; k < 5; k++) g.add(new THREE.BoxGeometry(.29, .05, .34), mtx(0, 0, 0, k * .628), '#8d8896'); return geoRoda.g = g.build(); }

export class Mobil {
  constructor(jenis = 'kota', warna = '#ff4f8b', detail = true) {
    this.jenis = jenis; this.J = JENIS[jenis]; this.warna = warna; this.x = this.z = this.y = 0; this.h = 0; this.v = 0; this.vx = this.vz = 0; this.setir = 0; this.akar = new THREE.Group(); this.badan = new THREE.Group(); this.akar.add(this.badan);
    bCat ||= mat({ roughness: .32, metalness: .25, envMapIntensity: 1.3 }); bLampu ||= new THREE.MeshBasicMaterial({ vertexColors: true }); const b = bentuk(jenis, warna); this.mb = new THREE.Mesh(b.b, bCat); this.mb.castShadow = true; this.ml = new THREE.Mesh(b.l, bLampu); this.badan.add(this.mb, this.ml);
    this.roda = []; const ax = this.J.L / 2 - .78; for (const [x, z] of [[1, ax], [-1, ax], [1, -ax], [-1, -ax]]) { const r = new THREE.Mesh(roda(), bCat); r.rotation.order = 'YXZ'; r.position.set(x * (this.J.W / 2 - .1), .36, z); if (detail) r.castShadow = true; this.akar.add(r); this.roda.push(r); }
    if (this.J.sirene) { this.sr = [['#ff2740', -.35], ['#2f7bff', .35]].map(([c, x]) => { const m = new THREE.Mesh(new THREE.BoxGeometry(.55, .16, .3), new THREE.MeshBasicMaterial({ color: c })); m.position.set(x, 1.64, -.35); this.badan.add(m); return m; }); }
  }
  cat(w) { this.warna = w; this.mb.geometry = bentuk(this.jenis, w).b; }
  taruh(x, z, h) { this.x = x; this.z = z; this.h = h; this.v = this.vx = this.vz = 0; this.y = null; return this; }
  // Fisika arkade: kecepatan ditarik menuju arah hadap sesuai cengkeraman ban
  fisika(dt, gas, belok, rem, kota, licin = 0) {
    const J = this.J, fx = Math.sin(this.h), fz = Math.cos(this.h); let maju = this.vx * fx + this.vz * fz, samping = this.vx * fz - this.vz * fx; this.setir = damp(this.setir, belok, 9, dt);
    const a = gas > 0 ? (maju < -.5 ? 20 : J.gas * (1 - clamp(maju / J.maks, 0, 1) ** 2)) * gas : gas < 0 ? (maju > .5 ? 19 : 6 * (maju > -7 ? 1 : 0)) * gas : 0; maju += a * dt * (1 - licin * .25); maju -= maju * (gas ? .12 : .5) * dt; if (rem) maju = damp(maju, 0, 1.7 * (1 - licin * .4), dt); if (!gas && Math.abs(maju) < .3) maju = damp(maju, 0, 5, dt);
    samping = damp(samping, 0, rem ? 1.9 : lerp(8, 4, licin), dt); const s = Math.abs(maju), pt = J.putar * clamp(s / 5, 0, 1) / (1 + s * .042); this.h -= this.setir * pt * Math.sign(maju || 1) * dt * (rem ? 1.35 : 1);
    this.vx = fx * maju + fz * samping; this.vz = fz * maju - fx * samping; const lx = this.x, lz = this.z; this.x += this.vx * dt; this.z += this.vz * dt; let hantam = 0;
    for (const k of [1, -1]) { const c = { x: this.x + Math.sin(this.h) * k * J.L * .27, z: this.z + Math.cos(this.h) * k * J.L * .27 }, ox = c.x, oz = c.z, d = kota.dorong(c, J.W * .54, .4); if (d) { this.x += c.x - ox; this.z += c.z - oz; const vn = this.vx * c.nx + this.vz * c.nz; if (vn < 0) { hantam = Math.max(hantam, -vn); this.vx -= vn * 1.25 * c.nx; this.vz -= vn * 1.25 * c.nz; } } }
    if (!kota.bolehPijak(this.x, this.z)) { this.x = lx; this.z = lz; this.vx *= -.3; this.vz *= -.3; } this.v = this.vx * Math.sin(this.h) + this.vz * Math.cos(this.h); this.geser = Math.abs(samping); this.miring = clamp(a * .004, -.05, .05); return hantam;
  }
  tampil(dt, t, kota) {
    const y = kota.tinggi(this.x, this.z); this.y = this.y == null ? y : damp(this.y, y, 14, dt); this.akar.position.set(this.x, this.y, this.z); this.akar.rotation.y = this.h; const p = kota.tinggi(this.x + Math.sin(this.h) * 1.4, this.z + Math.cos(this.h) * 1.4) - kota.tinggi(this.x - Math.sin(this.h) * 1.4, this.z - Math.cos(this.h) * 1.4); this.akar.rotation.x = 0;
    this.badan.rotation.x = damp(this.badan.rotation.x, -(this.miring || 0) - Math.atan2(p, 2.8), 9, dt); this.badan.rotation.z = damp(this.badan.rotation.z, this.setir * clamp(this.v / 20, -1, 1) * .055, 8, dt); this.roda.forEach((r, i) => { r.rotation.x += this.v * dt / .36; if (i < 2) r.rotation.y = -this.setir * .45; }); if (this.sr) { const o = this.nyala && t * 5 % 1 < .5; this.sr[0].material.color.set(this.nyala ? (o ? '#ff5a6e' : '#3a0a14') : '#8a1d2c'); this.sr[1].material.color.set(this.nyala ? (o ? '#0a1a3a' : '#5aa0ff') : '#1d3a8a'); }
  }
  jarak(x, z) { return Math.hypot(this.x - x, this.z - z); }
}
