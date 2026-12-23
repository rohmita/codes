// Manusia prosedural: satu SkinnedMesh per orang, dianimasikan lewat rumus (bukan rekaman gerak).
import * as THREE from 'three';
import { rng, clamp, lerp, PI, TAU } from './util.js';
import { M } from './mat.js';

const BN = ['hips', 'spine', 'chest', 'neck', 'head', 'aL', 'fL', 'hL', 'aR', 'fR', 'hR', 'tL', 'sL', 'kL', 'tR', 'sR', 'kR'];
const BP = { hips: [0, .95, 0], spine: [0, 1.08, 0], chest: [0, 1.25, 0], neck: [0, 1.46, -.01], head: [0, 1.54, 0], aL: [.19, 1.405, -.01], fL: [.232, 1.135, -.01], hL: [.262, .885, .01], aR: [-.19, 1.405, -.01], fR: [-.232, 1.135, -.01], hR: [-.262, .885, .01], tL: [.09, .92, 0], sL: [.098, .5, .005], kL: [.1, .085, -.01], tR: [-.09, .92, 0], sR: [-.098, .5, .005], kR: [-.1, .085, -.01] };
const PAR = { spine: 'hips', chest: 'spine', neck: 'chest', head: 'neck', aL: 'chest', fL: 'aL', hL: 'fL', aR: 'chest', fR: 'aR', hR: 'fR', tL: 'hips', sL: 'tL', kL: 'sL', tR: 'hips', sR: 'tR', kR: 'sR' };
const ID = Object.fromEntries(BN.map((b, i) => [b, i]));
const C = new THREE.Color();

/** Bentuk: {fem, face, skin, top:[sel,warna], sleeve:0..1, bottom:[sel,warna], skirt, shoes, hair:'short|long|hijab|blangkon|helm|cap|police', hairC} */
function body(o) {
  const P = [], U = [], K = [], SI = [], SW = [], X = [], f = o.fem ? 1 : 0;
  const rgb = c => { C.set(c); return [C.r, C.g, C.b]; }, skin = rgb(o.skin), uvc = (cell, u, v) => [(cell % 4 + .02 + .96 * u) / 4, 1 - (Math.floor(cell / 4) + .02 + .96 * (1 - v)) / 4];
  const vert = (x, y, z, c, uv, w) => { P.push(x, y, z); K.push(...c); U.push(...uv); const a = Object.entries(w).sort((p, q) => q[1] - p[1]).slice(0, 4), s = a.reduce((t, e) => t + e[1], 0); for (let i = 0; i < 4; i++) { SI.push(a[i] ? ID[a[i][0]] : 0); SW.push(a[i] ? a[i][1] / s : 0); } return P.length / 3 - 1; };
  /** ring: [x,y,z,rx,rz,{bobot}] */
  const tube = (R, n, cell, color, cap = 3, sq = 0) => { const c = Array.isArray(color) ? color : rgb(color), base = P.length / 3, m = R.length; R.forEach(([x, y, z, rx, rz, w], i) => { const p = R[Math.max(0, i - 1)], q = R[Math.min(m - 1, i + 1)], dx = q[0] - p[0], dy = q[1] - p[1] || -1e-3, dz = q[2] - p[2]; for (let k = 0; k <= n; k++) { const a = k / n * TAU, s = Math.sin(a), t = Math.cos(a), e = sq ? 1 / Math.pow(Math.pow(Math.abs(s), 2 + sq) + Math.pow(Math.abs(t), 2 + sq), 1 / (2 + sq)) : 1, ox = s * rx * e, oz = t * rz * e, oy = -(ox * dx + oz * dz) / dy * .9; vert(x + ox, y + clamp(oy, -.05, .05), z + oz, c, uvc(cell, k / n, i / (m - 1)), w); } });
    const dn = R[0][1] > R[m - 1][1]; for (let i = 0; i < m - 1; i++) for (let k = 0; k < n; k++) { const a = base + i * (n + 1) + k, b = a + 1, d = a + n + 1, e = d + 1; dn ? X.push(a, d, b, b, d, e) : X.push(a, b, d, b, e, d); }
    for (const [bit, i] of [[1, 0], [2, m - 1]]) if (cap & bit) { const r = R[i], o2 = vert(r[0], r[1], r[2], c, uvc(cell, .5, .5), r[5]), up = (i === 0) === dn; for (let k = 0; k < n; k++) { const a = base + i * (n + 1) + k; up ? X.push(o2, a, a + 1) : X.push(o2, a + 1, a); } } };
  const ell = (x, y, z, rx, ry, rz, cell, color, w, n = 10, m = 7) => { const c = Array.isArray(color) ? color : rgb(color), b = P.length / 3; for (let i = 0; i <= m; i++) for (let k = 0; k <= n; k++) { const t = i / m * PI, a = k / n * TAU; vert(x + Math.sin(t) * Math.sin(a) * rx, y + Math.cos(t) * ry, z + Math.sin(t) * Math.cos(a) * rz, c, uvc(cell, k / n, 1 - i / m), w); } for (let i = 0; i < m; i++) for (let k = 0; k < n; k++) { const a = b + i * (n + 1) + k, d = a + n + 1; X.push(a, d, a + 1, a + 1, d, d + 1); } };

  // badan
  const [tc, tcol] = o.top, [bc, bcol] = o.bottom, hem = o.longTop ? .74 : .86, hp = f ? .172 : .162, wa = f ? .13 : .15, ch = f ? .158 : .178;
  tube([[0, hem, 0, hp + .018, .128, { hips: 1 }], [0, .93, 0, hp + .012, .13, { hips: 1 }], [0, 1.03, 0, wa + .02, .116, { hips: .5, spine: .5 }], [0, 1.12, .003, wa + .012, .11, { spine: 1 }], [0, 1.2, .006, ch - .006, f ? .125 : .118, { spine: .4, chest: .6 }], [0, 1.29, f ? .014 : .006, ch + .004, f ? .136 : .124, { chest: 1 }], [0, 1.36, 0, ch - .002, .11, { chest: 1 }], [0, 1.41, -.008, ch - .035, .09, { chest: 1 }], [0, 1.445, -.012, .098, .076, { chest: .8, neck: .2 }], [0, 1.468, -.01, .062, .064, { chest: .4, neck: .6 }]], 18, tc, tcol, 1, .35);
  tube([[0, 1.43, -.012, .056, .058, { chest: .5, neck: .5 }], [0, 1.49, -.006, .05, .054, { neck: 1 }], [0, 1.56, .004, .05, .056, { neck: .4, head: .6 }]], 12, 7, skin, 0);
  if (o.collar) tube([[0, 1.44, -.012, .075, .075, { chest: 1 }], [0, 1.49, -.012, .066, .07, { chest: .5, neck: .5 }]], 12, tc, o.collar, 0);
  // lengan
  for (const s of [1, -1]) { const L = s > 0 ? 'L' : 'R', a = 'a' + L, e = 'f' + L, h = 'h' + L, at = t => t < .52 ? [lerp(.19, .232, t / .52), lerp(1.405, 1.135, t / .52)] : [lerp(.232, .262, (t - .52) / .48), lerp(1.135, .885, (t - .52) / .48)], ring = (t, r, w) => { const [x, y] = at(t); return [s * x, y, -.01, r, r * 1.04, w]; }, sl = o.sleeve ?? .3, q = f ? .86 : 1;
    const full = [[.02, .055, { [a]: .75, chest: .25 }], [.12, .054, { [a]: 1 }], [.3, .047, { [a]: 1 }], [.45, .041, { [a]: .8, [e]: .2 }], [.52, .04, { [a]: .5, [e]: .5 }], [.6, .041, { [a]: .15, [e]: .85 }], [.75, .036, { [e]: 1 }], [.9, .029, { [e]: 1 }], [1, .027, { [e]: .6, [h]: .4 }]];
    tube(full.map(([t, r, w]) => ring(t, r * q, w)), 10, 7, skin, 0); const cl = full.filter(k => k[0] <= sl + .001); if (cl.length > 1) tube([[s * .135, 1.418, -.008, .02, .05, { chest: 1 }], [s * .165, 1.43, -.01, .03, .056, { chest: .7, [a]: .3 }], ...cl.map(([t, r, w]) => ring(t, r * q + .011, w))], 10, tc, tcol, 0);
    // telapak & jari
    const hx = s * .268; tube([[hx, .885, .012, .02, .028, { [h]: 1 }], [hx + s * .002, .85, .016, .018, .042, { [h]: 1 }], [hx, .81, .018, .015, .043, { [h]: 1 }], [hx - s * .003, .795, .018, .012, .04, { [h]: 1 }]], 9, 7, skin, 3); for (let i = 0; i < 4; i++) { const z = -.013 + i * .0205, l = [.058, .07, .074, .062][i]; tube([[hx, .802, z, .0095, .0095, { [h]: 1 }], [hx - s * .006, .802 - l * .5, z, .009, .009, { [h]: 1 }], [hx - s * .016, .802 - l, z, .0065, .0065, { [h]: 1 }]], 6, 7, skin, 2); } tube([[hx - s * .004, .862, .045, .012, .012, { [h]: 1 }], [hx - s * .01, .83, .068, .0105, .0105, { [h]: 1 }], [hx - s * .014, .803, .074, .007, .007, { [h]: 1 }]], 6, 7, skin, 2); }
  // kaki
  if (o.skirt) tube([[0, .97, 0, hp + .008, .124, { hips: 1 }], [0, .82, 0, hp + .014, .132, { hips: .6, tL: .2, tR: .2 }], [0, .6, .004, hp + .008, .13, { tL: .45, tR: .45, hips: .1 }], [0, .42, 0, hp, .128, { sL: .35, sR: .35, tL: .15, tR: .15 }], [0, .12, 0, hp - .01, .125, { sL: .5, sR: .5 }]], 18, bc, bcol, 0, .3);
  for (const s of [1, -1]) { const L = s > 0 ? 'L' : 'R', t = 't' + L, h = 's' + L, k = 'k' + L, g = o.skirt ? -.012 : 0, sh = o.shorts;
    const leg = [[.9, .088, { [t]: .6, hips: .4 }, .078], [.82, .084, { [t]: 1 }, .086], [.68, .073, { [t]: 1 }, .092], [.56, .06, { [t]: .75, [h]: .25 }, .097], [.5, .056, { [t]: .5, [h]: .5 }, .098], [.44, .054, { [t]: .2, [h]: .8 }, .098], [.33, .054, { [h]: 1 }, .1], [.2, .042, { [h]: 1 }, .1], [.095, .037, { [h]: .7, [k]: .3 }, .1]];
    if (!o.skirt) tube(leg.filter(q => !sh || q[0] > .45).map(([y, r, w, x]) => [s * x, y, y < .4 && y > .25 ? -.008 : 0, r + .008, r + .012, w]), 11, bc, bcol, 0); if (sh || o.skirt) tube(leg.slice(4).map(([y, r, w, x]) => [s * x, y, y < .4 && y > .25 ? -.008 : 0, r * .86 + g * .3, r * .9, w]), 10, 7, skin, 0);
    const sc = o.shoes || '#26221f', W = { [k]: 1 }, sx = s * .102; tube([[sx, .055, -.075, .03, .03, W], [sx, .05, -.05, .041, .044, W], [sx, .058, 0, .043, .052, W], [sx, .044, .06, .047, .038, W], [sx, .035, .12, .044, .028, W], [sx, .03, .165, .026, .02, W]].map(r => [r[0], r[1], r[2], r[3], r[4], r[5]]), 10, 7, sc, 3); // sepatu memanjang Z
    { // sol
      const b = P.length / 3, c = rgb('#d8d2c6'), out = [[-.034, -.09], [.034, -.09], [.044, 0], [.05, .08], [.03, .172], [-.03, .172], [-.05, .08], [-.044, 0]]; for (const y of [.026, .004]) for (const [x, z] of out) vert(sx + x, y, z, c, uvc(7, .5, .5), W); for (let i = 0; i < 8; i++) { const j = (i + 1) % 8; X.push(b + i, b + 8 + i, b + j, b + j, b + 8 + i, b + 8 + j); } for (let i = 1; i < 7; i++) X.push(b, b + i + 1, b + i); } }
  // kepala: bola yang dipahat
  const hd = (gx, gy, gz, cell, col, keep, off = 0) => { const n = 28, m = 22, b = P.length / 3, w = { head: 1 }, ok = []; for (let i = 0; i <= m; i++) for (let k = 0; k <= n; k++) { const t = i / m * PI, a = (k / n - .5) * TAU, y = Math.cos(t), sx = Math.sin(t) * Math.sin(a), sz = Math.sin(t) * Math.cos(a); let x = sx * .076, Y = y * .118, z = sz * .096; const lo = clamp(-y, 0, 1), fr = clamp(sz, 0, 1); x *= 1 - lo * lo * .42; z *= 1 - lo * .16 * (1 - fr); if (sz < 0) z *= 1.04; const G = (cx, cy, rx, ry) => Math.exp(-(((sx - cx) / rx) ** 2) - (((y - cy) / ry) ** 2)) * (sz > 0 ? 1 : 0);
        z += G(0, -.12, .13, .16) * .02 + G(0, .02, .08, .16) * .008 + G(0, -.44, .26, .09) * .007 + G(0, -.78, .28, .14) * .012 - (G(.4, .08, .17, .1) + G(-.4, .08, .17, .1)) * .0075 + (G(.42, .22, .3, .08) + G(-.42, .22, .3, .08)) * .004 + (G(.55, -.2, .22, .2) + G(-.55, -.2, .22, .2)) * .004;
        ok.push(keep ? keep(sx, y, sz) : true); const q = keep ? off : 0; vert(x * (1 + q * gx), 1.645 + Y * (1 + q * gy) + (keep ? q * .006 : 0), .014 + z * (1 + q * gz), col, uvc(cell, k / n, 1 - i / m), w); } for (let i = 0; i < m; i++) for (let k = 0; k < n; k++) { const a = b + i * (n + 1) + k, d = a + n + 1; if (ok[a - b] && ok[a + 1 - b] && ok[d - b] && ok[d + 1 - b]) X.push(a, d, a + 1, a + 1, d, d + 1); } };
  hd(0, 0, 0, o.face, [1, 1, 1]); for (const s of [1, -1]) ell(s * .076, 1.638, .008, .01, .028, .017, 7, skin, { head: 1 }, 8, 6);
  const hc = rgb(o.hairC || '#15100d'), back = (sx, y, sz) => y > .52 - sz * .02 || (sz < .22 && y > -.32) || (sz < -.1 && y > -.55);
  if (o.hair === 'short' || o.hair === 'long' || o.hair === 'cap') { hd(1, 1, 1, 7, hc, back, .1); if (o.hair === 'long') tube([[0, 1.68, -.085, .06, .04, { head: 1 }], [0, 1.58, -.1, .066, .04, { head: 1 }], [0, 1.46, -.11, .06, .034, { head: .6, chest: .4 }], [0, 1.34, -.12, .034, .02, { chest: .8, head: .2 }]], 10, 7, hc, 3); }
  if (o.hair === 'cap' || o.hair === 'police') { if (o.hair === 'police') hd(1, 1, 1, 7, hc, back, .07); const c = rgb(o.hatC || '#1d2b45'); hd(1, 1, 1, 7, c, (sx, y) => y > .3, .16); tube([[0, 1.688, .1, .068, .006, { head: 1 }], [0, 1.68, .165, .05, .005, { head: 1 }]].map(r => r), 10, 7, c, 3); }
  if (o.hair === 'hijab') { const c = rgb(o.hatC); hd(1, 1, 1, 6, c, (sx, y, sz) => y > .6 || sz < .52 - Math.max(0, -y) * .12, .15); tube([[0, 1.575, .0, .074, .088, { head: .8, neck: .2 }], [0, 1.52, 0, .086, .092, { neck: .7, chest: .3 }], [0, 1.45, 0, .14, .115, { chest: 1 }], [0, 1.36, .006, .198, .145, { chest: 1 }], [0, 1.27, .01, .196, .152, { chest: 1 }]], 16, 6, c, 0); }
  if (o.hair === 'blangkon') { hd(1, 1, 1, 8, [1, 1, 1], (sx, y, sz) => y > .34 - sz * .1, .13); ell(0, 1.665, -.115, .034, .034, .026, 8, [1, 1, 1], { head: 1 }, 10, 7); }
  if (o.hair === 'helm') { const c = rgb(o.hatC || '#c33a22'); hd(1, 1, 1, 7, c, (sx, y, sz) => y > .42 || sz < .3, .34); ell(0, 1.66, .062, .082, .05, .068, 7, rgb('#101418'), { head: 1 }, 14, 8); }
  if (o.bag) { ell(0, 1.24, -.17, .13, .19, .075, 6, rgb(o.bag), { chest: 1 }, 12, 9); for (const s of [1, -1]) tube([[s * .11, 1.43, -.06, .018, .01, { chest: 1 }], [s * .115, 1.4, .09, .018, .01, { chest: 1 }], [s * .12, 1.2, .1, .018, .01, { chest: .6, spine: .4 }]], 6, 6, rgb(o.bag), 0); }

  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(K, 3)); g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(SI, 4)); g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(SW, 4)); g.setIndex(X); g.computeVertexNormals(); smoothSeam(g); return g;
}
/** Satukan normal pada titik berimpit agar jahitan UV tak terlihat. */
function smoothSeam(g) { const P = g.attributes.position, N = g.attributes.normal, m = new Map(); for (let i = 0; i < P.count; i++) { const k = `${P.getX(i).toFixed(4)},${P.getY(i).toFixed(4)},${P.getZ(i).toFixed(4)}`, a = m.get(k); a ? a.push(i) : m.set(k, [i]); } for (const a of m.values()) if (a.length > 1) { let x = 0, y = 0, z = 0; for (const i of a) { x += N.getX(i); y += N.getY(i); z += N.getZ(i); } const q = 1 / (Math.hypot(x, y, z) || 1); for (const i of a) N.setXYZ(i, x * q, y * q, z * q); } }

const SK = ['#b07a56', '#966444', '#c4926e'], s = (i, o) => ({ skin: SK[i % 3], face: i % 3 + (o.fem ? 3 : 0), ...o });
export const LOOK = {
  raka: s(0, { top: [10, '#ffffff'], collar: '#e8e4d4', sleeve: .4, bottom: [13, '#ffffff'], shoes: '#e9e4da', hair: 'short', bag: '#4a3a2c' }),
  lastri: s(5, { fem: 1, top: [11, '#ffffff'], longTop: 1, sleeve: .9, bottom: [8, '#ffffff'], skirt: 1, hair: 'hijab', hatC: '#c98a3c', shoes: '#5a3a28' }),
  gito: s(1, { top: [12, '#ffffff'], collar: '#33241a', sleeve: .92, bottom: [6, '#1f1b1a'], hair: 'blangkon', shoes: '#6b4a32' }),
  wiro: s(2, { top: [9, '#ffffff'], sleeve: .92, bottom: [6, '#17171b'], hair: 'cap', hatC: '#17171b', shoes: '#0e0e10' }),
  polisi: s(1, { top: [6, '#8a7a58'], collar: '#7a6b4c', sleeve: .4, bottom: [6, '#4c3f2c'], hair: 'police', hatC: '#3a3020', shoes: '#0e0e10' }),
  p0: s(0, { top: [8, '#ffffff'], collar: '#2b1a12', sleeve: .4, bottom: [6, '#22242a'], hair: 'short' }), p1: s(4, { fem: 1, top: [6, '#d9a7a0'], longTop: 1, sleeve: .92, bottom: [6, '#4a4f63'], skirt: 1, hair: 'hijab', hatC: '#e8d8cc' }),
  p2: s(2, { top: [6, '#d8d4c8'], sleeve: .3, bottom: [13, '#c8d4e4'], hair: 'short', bag: '#7a2f2a', shoes: '#f0ece4' }), p3: s(5, { fem: 1, top: [6, '#e2c24a'], sleeve: .22, bottom: [13, '#ffffff'], hair: 'long', shoes: '#f2eee6' }),
  p4: s(1, { top: [14, '#ffffff'], sleeve: .4, bottom: [6, '#6b5d48'], shorts: 1, hair: 'cap', hatC: '#8a2f2a', shoes: '#8a6a4a' }), p5: s(3, { fem: 1, top: [10, '#ffffff'], longTop: 1, sleeve: .9, bottom: [6, '#1d2438'], hair: 'hijab', hatC: '#2f4f6f' }),
  p6: s(0, { top: [6, '#2f5a4a'], sleeve: .9, bottom: [6, '#1e1e22'], hair: 'helm', hatC: '#2f7a5a' }), p7: s(2, { top: [6, '#a83a2a'], sleeve: .9, bottom: [13, '#aab8cc'], hair: 'helm', hatC: '#1b1c22' }),
  p8: s(1, { top: [12, '#ffffff'], sleeve: .92, bottom: [8, '#ffffff'], skirt: 1, hair: 'blangkon' }), p9: s(4, { fem: 1, top: [11, '#ffffff'], sleeve: .5, bottom: [6, '#efe6d4'], hair: 'long', hairC: '#2a1810' }),
};
const cache = {}, boneInv = {};
export class Human {
  constructor(look, scale = 1) {
    const g = cache[look] || (cache[look] = body(LOOK[look])); this.look = look; this.b = {}; const bones = BN.map(n => { const b = new THREE.Bone(), p = BP[n], q = PAR[n] ? BP[PAR[n]] : [0, 0, 0]; b.position.set(p[0] - q[0], p[1] - q[1], p[2] - q[2]); this.b[n] = b; return b; }); for (const n of BN) if (PAR[n]) this.b[PAR[n]].add(this.b[n]);
    const m = this.mesh = new THREE.SkinnedMesh(g, M.people); m.add(this.b.hips); this.g = new THREE.Group(); this.g.add(m); m.updateMatrixWorld(true); m.bind(new THREE.Skeleton(bones)); m.castShadow = m.receiveShadow = true; m.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, .9, 0), 1.7); m.scale.setScalar(scale);
    this.ph = Math.random() * TAU; this.speed = 0; this.anim = 'walk'; this.fall = 0; this.punch = 0; this.side = 1; this.t = Math.random() * 9; this.lean = 0; this.fem = LOOK[look].fem || LOOK[look].skirt;
  }
  set(x, y, z, h) { this.g.position.set(x, y, z); this.g.rotation.y = h; }
  update(dt) {
    const b = this.b, k = 1 - Math.exp(-13 * dt), T = {}, r = (n, x = 0, y = 0, z = 0) => { T[n] = [x, y, z]; }; this.t += dt; const t = this.t, br = Math.sin(t * 1.7) * .012; let hy = 0;
    for (const n of BN) T[n] = [0, 0, 0]; r('chest', br); r('aL', .04, 0, .06); r('aR', .04, 0, -.06); r('fL', -.18); r('fR', -.18);
    if (this.fall > 0) { const f = Math.min(1, this.fall); r('spine', .25); r('aL', -1.0, 0, 1.1); r('aR', -.4, 0, -1.3); r('fL', -.7); r('tL', -.5); r('sL', .9); r('tR', .1); r('sR', .4); r('head', .2, .5); this.mesh.rotation.x = -PI / 2 * f; this.mesh.position.y = .13 * f; }
    else {
      this.mesh.rotation.x = 0; this.mesh.position.y = 0;
      if (this.anim === 'walk') { const v = this.speed; if (v > .15) { const run = clamp((v - 2.2) / 3, 0, 1), stride = lerp(1.35, 2.5, run); this.ph += dt * v / stride * TAU; const s = Math.sin(this.ph), c = Math.cos(this.ph), A = lerp(.44, .92, run) * clamp(v / 1.2, .3, 1) * (this.fem && this.look !== 'p3' && this.look !== 'p9' ? .8 : 1), kn = q => lerp(.12, .3, run) + Math.max(0, q) * lerp(.85, 1.6, run);
          r('tL', -s * A - run * .15); r('tR', s * A - run * .15); r('sL', kn(c)); r('sR', kn(-c)); r('kL', -.12 + Math.max(0, -c) * .25); r('kR', -.12 + Math.max(0, c) * .25); r('hips', 0, -s * .09, c * .03); r('spine', .03 + run * .13, s * .09); r('chest', .02 + run * .05, s * .1); r('neck', -run * .12); r('aL', s * A * .85, 0, .08); r('aR', -s * A * .85, 0, -.08); r('fL', lerp(-.25, -1.5, run) - Math.max(0, -s) * .3); r('fR', lerp(-.25, -1.5, run) - Math.max(0, s) * .3); hy = Math.abs(c) * lerp(.018, .05, run) - run * .04; } else { r('hips', 0, Math.sin(t * .5) * .05, Math.sin(t * .6) * .02); r('head', Math.sin(t * .37) * .05, Math.sin(t * .43) * .3); } }
      else if (this.anim === 'jump') { r('tL', -.8); r('sL', 1.1); r('tR', .1); r('sR', .6); r('aL', -.5, 0, .6); r('aR', -.5, 0, -.6); }
      else if (this.anim === 'ride') { r('tL', -1.25, 0, .16); r('tR', -1.25, 0, -.16); r('sL', 1.35); r('sR', 1.35); r('aL', -1.0, .1, .12); r('aR', -1.0, -.1, -.12); r('fL', -.42); r('fR', -.42); r('spine', .08, 0, this.lean); r('head', -.04, 0, -this.lean); }
      else if (this.anim === 'pillion') { r('tL', -1.2, 0, .24); r('tR', -1.2, 0, -.24); r('sL', 1.3); r('sR', 1.3); r('aL', -.7); r('aR', -.7); r('fL', -.9); r('fR', -.9); }
      else if (this.anim === 'pedal') { this.ph += dt * this.speed * 1.4; const s = Math.sin(this.ph) * .35; r('tL', -1.0 + s, 0, .05); r('tR', -1.0 - s, 0, -.05); r('sL', 1.05 - s * 1.2); r('sR', 1.05 + s * 1.2); r('aL', -.85, 0, .1); r('aR', -.85, 0, -.1); r('fL', -.35); r('fR', -.35); r('spine', .16); }
      else if (this.anim === 'sit') { r('tL', -1.5, 0, .06); r('tR', -1.5, 0, -.06); r('sL', 1.5); r('sR', 1.5); r('aL', -.55); r('aR', -.5); r('fL', -.75); r('fR', -.8); r('head', Math.sin(t * .5) * .06, Math.sin(t * .31) * .4); }
      else if (this.anim === 'serve') { r('aL', -.7 + Math.sin(t * 3) * .12, 0, .1); r('aR', -.75 + Math.cos(t * 2.6) * .16, 0, -.1); r('fL', -.9); r('fR', -.9); r('head', .22, Math.sin(t * .5) * .2); }
      else if (this.anim === 'dance') { const s = Math.sin(t * 1.6), c = Math.cos(t * 1.6); r('tL', -.35, 0, .22); r('sL', .7); r('tR', -.3, 0, -.22); r('sR', .65); hy = -.09; r('aL', -.5 + s * .3, 0, 1.3); r('aR', -.5 - s * .3, 0, -1.3); r('fL', -.6 - c * .5); r('fR', -.6 + c * .5); r('hL', -1.1 * s); r('hR', 1.1 * s); r('head', 0, s * .5, c * .1); r('spine', 0, s * .12); }
      if (this.aim) { r('aL', -1.5, .12, .02); r('fL', 0); r('aR', -1.3, -.35, -.25); r('fR', -1.5); r('chest', 0, .12); }
      if (this.talk) { r('aR', -.5 + Math.sin(t * 4) * .14, 0, -.12); r('fR', -1.0 + Math.sin(t * 5.3) * .2); r('head', Math.sin(t * 4.4) * .05, Math.sin(t * 1.4) * .1); }
      if (this.punch > 0) { this.punch -= dt * 3.4; const p = Math.sin(clamp(this.punch, 0, 1) * PI), L = this.side > 0 ? 'R' : 'L', q = this.side; r('a' + L, -1.5 * p, q * .25 * p, 0); r('f' + L, -1.7 * (1 - p)); r('chest', .06, q * .5 * p); r('spine', .08, q * .2 * p); const O = L === 'R' ? 'L' : 'R'; r('a' + O, -.75); r('f' + O, -1.9); }
      if (this.hurt > 0) { this.hurt -= dt * 3; r('spine', -.25 * this.hurt); r('head', -.4 * this.hurt); }
    }
    const kk = this.punch > 0 ? 1 - Math.exp(-30 * dt) : k; for (const n of BN) { const e = b[n].rotation, v = T[n]; e.x += (v[0] - e.x) * kk; e.y += (v[1] - e.y) * kk; e.z += (v[2] - e.z) * kk; } b.hips.position.y = lerp(b.hips.position.y, .95 + hy, k);
  }
}
