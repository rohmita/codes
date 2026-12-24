import * as THREE from 'three';
import { Geo, mat, mtx, Q, damp, clamp } from './gfx.js';
let bahan; const M = () => bahan ||= mat({ roughness: .72 });
export const PEMAIN = {
  bayu:   { nama:'Bayu', ket:'Penjelajah yang suka mesin', look:{ kulit:'#b87848', rambut:'#1c1318', gaya:'jabrik', baju:'#ff7a3c', baju2:'#ffd23f', celana:'#27406e', sepatu:'#ffffff', ransel:'#12b5a6', t:.96 } },
  raka:   { nama:'Raka', ket:'Pemikir tenang, jago pola', look:{ kulit:'#8d5a36', rambut:'#17100f', gaya:'keriting', baju:'#12b5a6', baju2:'#ffffff', celana:'#3b2a5c', sepatu:'#ff4f8b', ransel:'#ff9a3c', kacamata:1, t:.96 } },
  kirana: { nama:'Kirana', ket:'Peneliti alam pemberani', look:{ kulit:'#c98f62', rambut:'#2a1820', gaya:'kuncir', baju:'#ff4f8b', baju2:'#ffd23f', celana:'#1f3b57', sepatu:'#ffd23f', ransel:'#5f3dc4', t:.95 } },
  aisyah: { nama:'Aisyah', ket:'Perakit robot yang teliti', look:{ kulit:'#d09a70', rambut:'#7c4dff', gaya:'hijab', baju:'#ffd23f', baju2:'#7c4dff', celana:'#2b4a6e', sepatu:'#ffffff', ransel:'#ff4f8b', t:.95 } },
};
const kap = (r, l) => new THREE.CapsuleGeometry(r, l, 4, 10);
function kepala(L) {
  const g = new Geo(), k = L.kulit, h = L.rambut, D = '#1a1220';
  g.add(new THREE.SphereGeometry(.25, 20, 16), mtx(0, .24, 0, 0, 0, 0, 1, 1.04, .96), k); g.cyl(0, -.06, 0, .085, .085, .12, k, 10);
  for (const s of [-1, 1]) {
    if (!/hijab/.test(L.gaya)) g.sph(s * .245, .23, -.01, .05, k, 1.2, .7, 8, 6);
    g.sph(s * .092, .255, .212, .052, '#ffffff', 1.25, .45, 10, 8); g.sph(s * .088, .25, .23, .034, D, 1.3, .5, 10, 8); g.sph(s * .078, .272, .246, .011, '#ffffff', 1, .5, 6, 5);
    g.add(new THREE.BoxGeometry(.085, .018, .02), mtx(s * .095, .338, .236, 0, 0, -s * .16), h === '#fdfdfd' || /hijab/.test(L.gaya) ? '#2a1a18' : h); g.sph(s * .15, .175, .195, .032, '#e8695f', .6, .4, 8, 6);
    if (L.kacamata) { g.add(new THREE.TorusGeometry(.072, .011, 6, 18), mtx(s * .092, .255, .25), '#20202c'); }
  }
  if (L.kacamata) g.box(0, .262, .25, .05, .012, .012, '#20202c');
  g.sph(0, .2, .245, .026, k, .9, .9, 8, 6); g.add(new THREE.TorusGeometry(.052, .011, 5, 12, Math.PI), mtx(0, .155, .226, 0, 0, Math.PI), '#7a2f36');
  if (L.janggut) { g.sph(0, .1, .13, .16, h, .85, .75); g.add(new THREE.TorusGeometry(.055, .026, 6, 10, Math.PI), mtx(0, .15, .235), h); }
  const topi = () => g.add(new THREE.SphereGeometry(.268, 18, 10, 0, 6.3, 0, 1.55), mtx(0, .27, -.012), h);
  if (L.gaya === 'pendek' || L.gaya === 'sanggul' || L.gaya === 'topi' || L.gaya === 'bob' || L.gaya === 'kuncir' || L.gaya === 'jabrik') { topi(); g.add(new THREE.SphereGeometry(.262, 14, 10, Math.PI, Math.PI, .9, 1.25), mtx(0, .26, -.018, 0, 0, 0, 1.01), h); }
  if (L.gaya === 'jabrik') for (let i = 0; i < 13; i++) { const a = i * 2.4, r = i < 5 ? .1 : .2; g.add(new THREE.ConeGeometry(.075, .2, 6), mtx(Math.cos(a) * r, .5 - r * .35, Math.sin(a) * r * .9, Math.sin(a) * .7 + .15, 0, -Math.cos(a) * .7), h); }
  if (L.gaya === 'keriting') for (let i = 0; i < 38; i++) { const y = 1 - i / 38 * 1.05, a = i * 2.4, r = Math.sqrt(Math.max(0, 1 - y * y)); const z = Math.sin(a) * r; if (z > .55 && y < .55) continue; g.sph(Math.cos(a) * r * .245, .27 + y * .235, z * .235 - .02, .082, h, 1, 1, 7, 5); }
  if (L.gaya === 'kuncir') { for (const s of [-1, 1]) { g.sph(s * .255, .37, -.07, .062, '#ffd23f'); g.sph(s * .33, .3, -.08, .105, h, 1.15, .9); g.sph(s * .36, .15, -.07, .085, h, 1.5, .9); g.sph(s * .355, .02, -.05, .05, h, 1.5, .9); g.sph(s * .11, .415, .15, .105, h, .55, .62); } }
  if (L.gaya === 'sanggul') { g.sph(0, .6, -.07, .13, h, .85); g.sph(0, .52, -.06, .1, '#ffd23f', .4); for (const s of [-1, 1]) { g.sph(s * .12, .43, .14, .115, h, .55, .62); g.sph(s * .235, .2, .02, .055, h, 1.9, 1.1); g.sph(s * .25, .13, .06, .024, '#ffd23f'); } }
  if (L.gaya === 'bob') { for (const s of [-1, 1]) g.sph(s * .22, .16, -.03, .1, h, 1.7, 1.4); g.sph(0, .16, -.17, .17, h, 1.2, .7); g.box(0, .36, .19, .34, .07, .08, h); }
  if (L.gaya === 'hijab') { const c = h; g.add(new THREE.SphereGeometry(.295, 22, 14, 0, 6.3, 0, 1.18), mtx(0, .25, -.03), c); g.add(new THREE.SphereGeometry(.292, 20, 14, Math.PI * .86, Math.PI * 1.28, .5, 2.1), mtx(0, .245, -.02), c); g.add(new THREE.TorusGeometry(.225, .055, 8, 26), mtx(0, .235, .085, 0, 0, 0, 1, 1.12, 1), c); g.add(new THREE.ConeGeometry(.3, .34, 18, 1, true), mtx(0, -.06, .02), c, .25); g.sph(0, -.02, .1, .13, c, .55, .8); }
  if (L.gaya === 'topi') { const c = L.baju; g.add(new THREE.SphereGeometry(.285, 18, 8, 0, 6.3, 0, 1.3), mtx(0, .3, -.01), c); g.add(new THREE.CylinderGeometry(.22, .24, .025, 18), mtx(0, .36, .17, .12), c); g.sph(0, .585, 0, .03, '#ffd23f'); }
  if (L.gaya === 'caping') g.add(new THREE.ConeGeometry(.52, .28, 20), mtx(0, .52, 0), h, .25);
  if (L.aksesori === 'topi_wisuda') { g.box(0, .5, 0, .34, .1, .34, '#1d1238'); g.box(0, .59, 0, .56, .03, .56, '#1d1238', .78); g.box(.2, .45, .1, .03, .16, .03, '#ffd23f'); }
  if (L.aksesori === 'helm') { g.add(new THREE.SphereGeometry(.33, 20, 12, 0, 6.3, 0, 1.5), mtx(0, .28, -.02), '#ffffff'); g.box(0, .5, -.02, .07, .12, .5, '#ff4f8b'); }
  if (L.aksesori === 'mahkota') { g.cyl(0, .47, 0, .2, .23, .09, '#ffd23f', 16); for (let i = 0; i < 6; i++) g.add(new THREE.ConeGeometry(.045, .13, 5), mtx(Math.cos(i * 1.047) * .21, .62, Math.sin(i * 1.047) * .21), '#ffd23f'); }
  return g.build();
}
const siman = {};
export class Orang {
  constructor(L, { rinci = true } = {}) {
    this.L = L; this.akar = new THREE.Group(); this.tubuh = new THREE.Group(); this.akar.add(this.tubuh); this.f = Math.random() * 6; this.aksi = null; this.ta = 0; this.laju = 0; this.kunci = JSON.stringify(L) + rinci;
    const s = siman[this.kunci] ||= this.bentuk(L, rinci), m = M(), T = this.tubuh, me = (g, p, x, y, z) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = rinci || Q.level === 2; p.add(o); return o; };
    this.badan = new THREE.Group(); this.badan.position.y = .72; T.add(this.badan); me(s.badan, this.badan, 0, 0, 0); this.kep = me(s.kepala, this.badan, 0, .56, 0);
    this.lA = me(s.lengan, this.badan, -.222, .43, 0); this.rA = me(s.lengan, this.badan, .222, .43, 0); this.lK = me(s.paha, T, -.105, .74, 0); this.rK = me(s.paha, T, .105, .74, 0);
    if (rinci) { this.lE = me(s.hasta, this.lA, 0, -.23, 0); this.rE = me(s.hasta, this.rA, 0, -.23, 0); this.lL = me(s.betis, this.lK, 0, -.34, 0); this.rL = me(s.betis, this.rK, 0, -.34, 0); }
    this.akar.scale.setScalar((L.t || 1) * 1.05);
  }
  bentuk(L, rinci) {
    const b = new Geo(); b.add(new THREE.CylinderGeometry(.185, .2, .46, 16), mtx(0, .24, 0, 0, 0, 0, 1, 1, .72), L.baju); b.sph(0, .46, 0, .186, L.baju, .45, .74); b.add(new THREE.CylinderGeometry(.2, .19, .12, 16), mtx(0, .0, 0, 0, 0, 0, 1, 1, .74), L.celana);
    if (L.baju2) { b.add(new THREE.CylinderGeometry(.193, .197, .1, 16), mtx(0, .27, 0, 0, 0, 0, 1.01, 1, .74), L.baju2); } if (L.gaya === 'hijab') b.add(new THREE.CylinderGeometry(.2, .27, .26, 16), mtx(0, -.02, 0, 0, 0, 0, 1, 1, .8), L.baju, .15);
    if (L.ransel) { b.add(new THREE.BoxGeometry(.3, .36, .16), mtx(0, .28, -.21), L.ransel); b.add(new THREE.BoxGeometry(.22, .14, .06), mtx(0, .2, -.31), '#ffffff'); for (const s of [-1, 1]) b.add(new THREE.BoxGeometry(.045, .34, .02), mtx(s * .11, .32, .137, -.06), L.ransel); }
    const a = new Geo(); a.add(kap(.062, .17), mtx(0, -.1, 0), L.baju); const e = new Geo(); e.add(kap(.05, .15), mtx(0, -.09, 0), L.gaya === 'hijab' ? L.baju : L.kulit); e.sph(0, -.22, .01, .062, L.kulit); const p = new Geo(); p.add(kap(.085, .22), mtx(0, -.16, 0), L.celana); const c = new Geo(); c.add(kap(.068, .2), mtx(0, -.14, 0), L.celana); c.add(new THREE.SphereGeometry(.09, 12, 8), mtx(0, -.345, .045, 0, 0, 0, .82, .72, 1.5), L.sepatu); c.box(0, -.405, .045, .13, .03, .25, '#f4f1ea');
    if (!rinci) { a.p.length; const m1 = mtx(0, -.23, 0), m2 = mtx(0, -.34, 0); a.add(e.build(), m1, L.gaya === 'hijab' ? L.baju : L.kulit); p.add(c.build(), m2, L.celana); }
    return { badan: b.build(), kepala: kepala(L), lengan: a.build(), hasta: e.build(), paha: p.build(), betis: c.build() };
  }
  gerak(n, lama = 2) { this.aksi = n; this.ta = lama; }
  update(dt, laju, { duduk = false, udara = false } = {}) {
    this.laju = damp(this.laju, laju, 12, dt); const v = this.laju, j = clamp(v / 2.2, 0, 1), l = clamp((v - 3) / 3, 0, 1); this.f += dt * (v > .1 ? 4.6 + v * 1.15 : 1.6); const s = Math.sin(this.f), k = Math.cos(this.f), R = this, A = .55 * j + .5 * l;
    let P = { lK: s * A, rK: -s * A, lL: Math.max(0, -k) * (1.0 * j + .7 * l), rL: Math.max(0, k) * (1.0 * j + .7 * l), lA: -s * A * .9, rA: s * A * .9, lE: -.2 - l * 1.2 - j * .15, rE: -.2 - l * 1.2 - j * .15, lz: -.09, rz: .09, bx: l * .2 + j * .03, y: Math.abs(k) * (.03 * j + .05 * l) + (v < .1 ? s * .006 : 0), by: s * .1 * j, kx: 0, kz: 0 };
    if (duduk) P = { ...P, lK: -1.45, rK: -1.45, lL: 1.3, rL: 1.3, lA: -1.05, rA: -1.05, lE: -.35, rE: -.35, bx: -.08, y: -.42, by: 0 }; else if (udara) P = { ...P, lK: -.8, rK: .25, lL: 1.1, rL: .8, lA: -2.4, rA: -2.2, lz: -.5, rz: .5 };
    if (this.ta > 0 && !duduk) { this.ta -= dt; const t = this.f * 3; switch (this.aksi) {
      case 'melambai': P.rA = -2.7; P.rz = .35 + Math.sin(t * 1.6) * .35; P.rE = -.3; break; case 'melompat': P.y = Math.abs(Math.sin(t)) * .4; P.lA = P.rA = -2.8; break; case 'berpikir': P.rA = -1.25; P.rE = -2.1; P.rz = -.3; P.kz = .14; P.kx = -.08; break; case 'menari': P.by = Math.sin(t) * .5; P.lA = -1.5 + Math.sin(t) * .9; P.rA = -1.5 - Math.sin(t) * .9; P.y = Math.abs(Math.sin(t)) * .1; P.kz = Math.sin(t) * .2; break; case 'menghibur': P.lA = -1.1; P.rA = -1.1; P.lz = .25; P.rz = -.25; P.kz = .12; break; case 'mengangguk': P.kx = Math.sin(t * 1.4) * .16; P.rA = -.8; P.rE = -.9; break; } }
    const d = (o, a, x) => { if (o) o.rotation[a] = damp(o.rotation[a], x, 16, dt); }; d(R.lK, 'x', P.lK); d(R.rK, 'x', P.rK); d(R.lL, 'x', P.lL); d(R.rL, 'x', P.rL); d(R.lA, 'x', P.lA); d(R.rA, 'x', P.rA); d(R.lA, 'z', P.lz); d(R.rA, 'z', P.rz); d(R.lE, 'x', P.lE); d(R.rE, 'x', P.rE); d(R.badan, 'x', P.bx); d(R.badan, 'y', P.by); d(R.kep, 'x', P.kx); d(R.kep, 'z', P.kz); this.tubuh.position.y = damp(this.tubuh.position.y, P.y, 18, dt);
  }
}
// NADI dan Glitch: robot terbang
export class Robo {
  constructor(gelap = false) {
    const g = new Geo(), a = gelap ? '#3a1550' : '#f7f4ff', b = gelap ? '#ff2f6d' : '#ff9a3c'; g.add(new THREE.SphereGeometry(.27, 24, 18), mtx(0, 0, 0, 0, 0, 0, 1.1, .92, 1), a); g.add(new THREE.SphereGeometry(.235, 22, 14), mtx(0, .01, .085, 0, 0, 0, 1.02, .72, .9), '#171127'); for (const s of [-1, 1]) { g.sph(s * .31, 0, 0, .085, b, 1.3, 1.2); g.add(new THREE.CapsuleGeometry(.04, .14, 4, 8), mtx(s * .3, -.2, .02, 0, 0, s * .4), a); } g.cyl(0, .22, 0, .015, .015, .16, '#c9c2d6', 6); g.sph(0, .4, 0, .045, b); g.cyl(0, -.3, 0, .1, .14, .07, b, 14);
    this.akar = new THREE.Group(); const m = new THREE.Mesh(g.build(), M()); m.castShadow = true; this.akar.add(m); this.badan = m; const e = new Geo(), c = gelap ? '#ff3b6d' : '#38f5e2'; for (const s of [-1, 1]) e.add(new THREE.SphereGeometry(.05, 12, 8), mtx(s * .088, .035, .282, 0, 0, gelap ? s * .5 : 0, 1, gelap ? .5 : 1.35, .4), c); e.add(new THREE.TorusGeometry(.045, .011, 5, 12, Math.PI), mtx(0, -.055, .283, 0, 0, gelap ? 0 : Math.PI), c); this.mata = new THREE.Mesh(e.build(), new THREE.MeshBasicMaterial({ vertexColors: true })); m.add(this.mata); this.f = 0; this.ta = 0;
  }
  gerak(n, l = 2) { this.aksi = n; this.ta = l; }
  update(dt) { this.f += dt; const b = this.badan; b.position.y = Math.sin(this.f * 2.2) * .07; b.rotation.z = Math.sin(this.f * 1.3) * .06; b.rotation.y = 0; if (this.ta > 0) { this.ta -= dt; if (/menari|melompat/.test(this.aksi)) { b.rotation.y = this.f * 9; b.position.y += .18; } else if (this.aksi === 'melambai') b.rotation.z = Math.sin(this.f * 12) * .4; else b.rotation.z = .22; } this.mata.scale.y = this.f % 3.7 < .12 ? .1 : 1; }
}
