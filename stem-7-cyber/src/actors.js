// Tokoh, Zetta, dan kendaraan.
import * as T from 'three';
import { G, S, v3, clamp, lerp, damp, dampAng, rnd, pick, WARNA } from './core.js';
import { geo, mesh, textTex, glowSprite, MAT } from './kit.js';
import { relAt } from './world.js';

/* ---------- wajah layar ---------- */
export class Face {
  constructor(col = '#7dfbe0', bg = '#1c2a5e', W = 160, H = 120) { this.c = col; this.bg = bg; this.tex = textTex(null, W, H); this.key = ''; this.W = W; this.H = H; this.set('ok'); }
  set(e, blink = false, talk = 0) {
    const k = e + blink + talk; if (k === this.key) return; this.key = k;
    this.tex.redraw((x, W, H) => {
      x.fillStyle = this.bg; x.fillRect(0, 0, W, H); x.fillStyle = x.strokeStyle = this.c; x.lineWidth = 9; x.lineCap = 'round'; const L = W * .29, R = W * .71, y = H * .42;
      const eye = (cx, f) => { x.beginPath(); f(cx); };
      const oval = cx => { x.ellipse(cx, y, 12, blink ? 2.5 : 18, 0, 0, 7); x.fill(); }, arc = up => cx => { x.arc(cx, y + (up ? 8 : -8), 15, up ? Math.PI : 0, up ? 0 : Math.PI); x.stroke(); };
      if (e === 'happy') { eye(L, arc(1)); eye(R, arc(1)); } else if (e === 'sad') { eye(L, oval); eye(R, oval); x.beginPath(); x.moveTo(L - 18, y - 24); x.lineTo(L + 14, y - 34); x.moveTo(R + 18, y - 24); x.lineTo(R - 14, y - 34); x.lineWidth = 6; x.stroke(); }
      else if (e === 'think') { eye(L, cx => { x.ellipse(cx + 5, y - 6, 12, 16, 0, 0, 7); x.fill(); }); eye(R, cx => { x.moveTo(cx - 14, y); x.lineTo(cx + 14, y); x.stroke(); }); }
      else if (e === 'wow') { for (const c of [L, R]) { x.beginPath(); x.arc(c, y, 19, 0, 7); x.fill(); x.fillStyle = this.bg; x.beginPath(); x.arc(c + 5, y - 5, 7, 0, 7); x.fill(); x.fillStyle = this.c; } }
      else if (e === 'dizzy') for (const c of [L, R]) { x.beginPath(); x.moveTo(c - 12, y - 12); x.lineTo(c + 12, y + 12); x.moveTo(c + 12, y - 12); x.lineTo(c - 12, y + 12); x.stroke(); }
      else if (e === 'love') for (const c of [L, R]) { x.beginPath(); x.moveTo(c, y + 18); x.bezierCurveTo(c - 32, y - 8, c - 12, y - 30, c, y - 10); x.bezierCurveTo(c + 12, y - 30, c + 32, y - 8, c, y + 18); x.fill(); }
      else { eye(L, oval); eye(R, oval); }
      x.lineWidth = 7; x.beginPath(); const m = H * .76; if (talk) { x.ellipse(W / 2, m, 12, 5 + talk * 7, 0, 0, 7); x.fill(); } else if (e === 'sad' || e === 'dizzy') { x.arc(W / 2, m + 14, 14, Math.PI * 1.15, Math.PI * 1.85); x.stroke(); } else if (e === 'wow') { x.ellipse(W / 2, m, 9, 12, 0, 0, 7); x.fill(); } else if (e === 'think') { x.moveTo(W / 2 - 10, m); x.lineTo(W / 2 + 12, m - 4); x.stroke(); } else { x.arc(W / 2, m - 10, 16, .25, Math.PI - .25); x.stroke(); }
    });
  }
}
function wajah(f, w, h, p, y, z) { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshStandardMaterial({ map: f.tex, emissive: '#fff', emissiveMap: f.tex, emissiveIntensity: .55, roughness: .25 })); m.position.set(0, y, z); p.add(m); return m; }

/* ---------- manusia ---------- */
export const KULIT = ['#e8b088', '#c98a5e', '#a86a42'];
export function makePerson(o) {
  const g = new T.Group(), u = g.userData = { kind: 'orang', ph: 0, emote: '', et: 0 }, body = new T.Group(); g.add(body); u.body = body; const sk = o.skin;
  u.topM = new T.MeshStandardMaterial({ color: o.top, roughness: .75 }); const pm = new T.MeshStandardMaterial({ color: o.bottom, roughness: .8 }), sm = new T.MeshStandardMaterial({ color: sk, roughness: .6 }), wm = new T.MeshStandardMaterial({ color: '#ffffff', roughness: .5 }), hm = new T.MeshStandardMaterial({ color: o.hair, roughness: .7 });
  mesh(geo.cap(.24, .24), 0, 0, .8, 0, { mat: u.topM, s: [1.08, 1, .86], p: body }); mesh(geo.box(.3, .2, .06, .04), 0, 0, .76, .2, { mat: wm, p: body }); mesh(geo.cyl(.25, .27, .14), 0, 0, .55, 0, { mat: pm, s: [1, 1, .85], p: body }); mesh(geo.tor(.19, .06), 0, 0, 1.03, -.02, { mat: wm, rx: Math.PI / 2, p: body });
  [['#ef4056', -.08], ['#25b36b', 0], ['#2f7cf6', .08]].forEach(([c, x]) => mesh(geo.box(.055, .055, .03, 0), c, x, .76, .235, { p: body, noShadow: true }));
  const head = new T.Group(); head.position.y = 1.32; body.add(head); u.head = head; mesh(geo.sph(.33, 24), 0, 0, 0, 0, { mat: sm, s: [1, .96, .95], p: head }); for (const s of [-1, 1]) mesh(geo.sph(.075, 10), 0, s * .32, -.02, 0, { mat: sm, p: head });
  u.eyes = [-1, 1].map(s => { const e = mesh(geo.sph(.05, 12), '#20264d', s * .125, .02, .292, { rough: .15, s: [.9, 1.35, .5], p: head, noShadow: true }); mesh(geo.sph(.016, 6), '#fff', s * .125 + .015, .055, .318, { p: head, noShadow: true, em: '#fff' }); return e; });
  mesh(geo.tor(.085, .017, 2.3, 14), '#8c3b3b', 0, -.08, .3, { rz: Math.PI + .42, rx: .1, p: head, noShadow: true }); for (const s of [-1, 1]) mesh(geo.sph(.05, 10), '#ff9a8a', s * .205, -.075, .245, { s: [1, .7, .4], p: head, noShadow: true, op: .7 });
  mesh(geo.dome(.355, 22), 0, 0, .02, -.02, { mat: hm, rx: -.28, p: head });
  if (o.style === 'raka') { for (let i = 0; i < 6; i++) mesh(geo.cyl(.0, .1, .22, 8), 0, -.16 + i * .065, .33 - Math.abs(i - 2.5) * .015, .1 - (i % 2) * .1, { mat: hm, rx: .35 - (i % 2) * .5, rz: (2.5 - i) * .16, p: head }); }
  else if (o.style === 'dina') { mesh(geo.sph(.15, 14), 0, 0, .34, -.16, { mat: hm, p: head }); mesh(geo.tor(.1, .035), '#ffd02e', 0, .27, -.13, { rx: 1.1, p: head }); for (const s of [-1, 1]) mesh(geo.cap(.06, .18), 0, s * .3, -.08, .03, { mat: hm, p: head }); mesh(geo.box(.2, .09, .1, .04), '#fb6fa9', .22, .22, .18, { rz: -.5, p: head }); }
  else if (o.style === 'kak') { for (const s of [-1, 1]) mesh(geo.tor(.085, .016), '#26356e', s * .13, .02, .31, { p: head }); mesh(geo.box(.08, .015, .015, 0), '#26356e', 0, .03, .33, { p: head }); }
  const limb = (x, y, m, len, r, end) => { const p = new T.Group(); p.position.set(x, y, 0); mesh(geo.cap(r, len), 0, 0, -len / 2 - .02, 0, { mat: m, p }); end(p); body.add(p); return p; };
  u.arms = [-1, 1].map(s => { const p = limb(s * .27, .96, u.topM, .24, .08, p => mesh(geo.sph(.085, 12), 0, 0, -.36, 0, { mat: sm, p })); p.rotation.z = s * .22; return p; });
  u.legs = [-1, 1].map(s => limb(s * .125, .52, pm, .2, .1, p => { mesh(geo.box(.2, .15, .31, .06), 0, 0, -.44, .045, { mat: wm, p }); mesh(geo.box(.21, .05, .32, .02), o.top, 0, -.5, .045, { p }); }));
  return g;
}
export function animPerson(g, dt, v = 0, air = false, ride = '') {
  const u = g.userData, k = Math.min(1, v / 3), b = u.body; u.ph += dt * (4 + v * 1.55); u.et = Math.max(0, u.et - dt); if (!u.et) u.emote = '';
  let L = Math.sin(u.ph) * .85 * k, R = -L, aL = -L * .9, aR = L * .9, zL = -.22, zR = .22, by = Math.abs(Math.sin(u.ph)) * .06 * k, rx = k * .07, hy = 0;
  if (air) { L = .5; R = -.35; aL = aR = -2.3; zL = -.5; zR = .5; }
  if (ride === 'motor') { L = R = -1.15; aL = aR = -1.15; by = -.12; rx = .3; } else if (ride === 'papan') { L = .25; R = -.25; zL = -1.25; zR = 1.25; aL = aR = 0; by = Math.sin(G.t * 3) * .03; } else if (ride) { L = R = -1.45; aL = aR = -.5; }
  if (u.emote === 'wave') { aR = -2.7 + Math.sin(G.t * 11) * .35; zR = .35; } if (u.emote === 'dance') { const q = G.t * 8; by = Math.abs(Math.sin(q)) * .16; aL = -1.7 + Math.sin(q) * 1.1; aR = -1.7 - Math.sin(q) * 1.1; hy = Math.sin(q / 2) * .7; L = Math.sin(q) * .4; R = -L; } if (u.emote === 'cheer') { aL = aR = -2.9 + Math.sin(G.t * 14) * .2; by = Math.abs(Math.sin(G.t * 9)) * .2; }
  const f = (o, a, x) => o.rotation[a] = damp(o.rotation[a], x, 16, dt); f(u.legs[0], 'x', L); f(u.legs[1], 'x', R); f(u.arms[0], 'x', aL); f(u.arms[1], 'x', aR); f(u.arms[0], 'z', zL); f(u.arms[1], 'z', zR); b.position.y = damp(b.position.y, by, 18, dt); f(b, 'x', rx); f(b, 'y', hy);
  if (!k && !air && !ride) { b.scale.y = 1 + Math.sin(G.t * 2.4) * .012; } u.eyes.forEach(e => e.scale.y = (G.t * .37 + g.id * .13) % 1 < .035 ? .15 : 1.35);
}
export const emote = (g, e, t = 1.8) => { g.userData.emote = e; g.userData.et = t; };
export const TOKOH = { raka: { skin: KULIT[1], hair: '#2b2230', top: '#ff9124', bottom: '#2f4a9e', style: 'raka' }, dina: { skin: KULIT[1], hair: '#33212b', top: '#8a56ec', bottom: '#2a7f86', style: 'dina' }, banyu: { skin: KULIT[2], hair: '#30283a', top: '#25b36b', bottom: '#4a4f6e', style: 'kak' } };

/* ---------- warga program ---------- */
export function makeBot(kind, c1, c2 = '#ffffff') {
  const g = new T.Group(), b = new T.Group(), u = g.userData = { kind: 'bot', body: b, ph: rnd(6), emote: '', et: 0, talk: 0 }; g.add(b); const f = u.face = new Face(kind === 'adik' ? '#ffffff' : '#8df7e2', kind === 'adik' ? '#d6336c' : '#1c2a5e');
  const m = new T.MeshStandardMaterial({ color: c1, roughness: .35 }), w = new T.MeshStandardMaterial({ color: c2, roughness: .4 }), k = '#3e4c86', M = (q, mt, x, y, z, o = {}) => mesh(q, 0, x, y, z, { mat: mt, p: b, ...o }), D = (q, c, x, y, z, o = {}) => mesh(q, c, x, y, z, { p: b, ...o });
  let hy = 1.3, fw = .56, fz = .37, armY = .82, armX = .37;
  const kaki = (y = .3) => { u.legs = [-1, 1].map(s => { const p = new T.Group(); p.position.set(s * .15, y, 0); mesh(geo.cyl(.05, .05, y, 8), '#b9c4dc', 0, -y / 2, 0, { p }); mesh(geo.box(.2, .12, .28, .05), k, 0, -y + .06, .04, { p }); b.add(p); return p; }); };
  if (kind === 'nol') { mesh(geo.tor(.44, .17, 7, 30), c1, 0, .98, 0, { mat: m, s: [.86, 1.12, 1], p: b }); hy = 1.5; fw = .42; fz = .2; mesh(geo.box(.5, .34, .2, .08), c1, 0, 1.5, .06, { mat: m, p: b }); kaki(.42); armX = .5; armY = .95; }
  else if (kind === 'satu') { M(geo.box(.42, 1.5, .34, .12), m, 0, 1.1, 0); M(geo.box(.3, .2, .3, .06), m, -.26, 1.64, 0, { rz: .6 }); hy = 1.45; fw = .4; fz = .18; kaki(.36); armX = .28; armY = 1; }
  else if (kind === 'ohm') { M(geo.cap(.34, .7), m, 0, .95, 0); [['#8a4b2a', .5], ['#26356e', .64], ['#ef4056', .78], ['#f7b733', .92]].forEach(([c, y]) => D(geo.cyl(.352, .352, .08, 22), c, 0, y, 0)); hy = 1.27; fw = .46; fz = .31; kaki(.36); D(geo.cyl(.05, .05, .4, 8), '#b9c4dc', 0, 1.8, 0); D(geo.box(.42, .1, .12, .04), '#ffffff', 0, 1.06, .33); }
  else if (kind === 'gembok') { M(geo.box(.86, .8, .5, .14), m, 0, 1.12, 0); D(geo.tor(.27, .075, Math.PI, 20), '#b9c4dc', 0, 1.5, 0); hy = 1.17; fw = .6; fz = .27; M(geo.cyl(.18, .3, .42), w, 0, .56, 0); kaki(.36); armX = .48; }
  else if (kind === 'pensil') { M(geo.cyl(.32, .32, 1.05, 6), m, 0, .98, 0); D(geo.cyl(.05, .32, .42, 6), '#f3d9a8', 0, 1.72, 0); D(geo.cyl(.0, .07, .12, 6), k, 0, 1.94, 0); D(geo.cyl(.33, .33, .14, 6), '#fb6fa9', 0, .44, 0); hy = 1.2; fw = .46; fz = .31; kaki(.34); }
  else if (kind === 'bebek') { M(geo.sph(.42), m, 0, .5, 0, { s: [1, .8, 1.2] }); M(geo.sph(.27), m, 0, 1, .22); D(geo.box(.26, .09, .24, .04), '#ff9124', 0, .96, .5); for (const s of [-1, 1]) D(geo.sph(.04, 8), '#20264d', s * .12, 1.07, .44, { rough: .1 }); u.duck = 1; hy = 0; }
  else { const small = kind === 'adik'; M(geo.box(small ? .5 : .56, small ? .4 : .56, .42, .14), m, 0, small ? .52 : .72, 0); M(geo.box(small ? .82 : .74, small ? .72 : .58, .6, kind === 'kubus' ? .04 : .2), w, 0, hy = small ? 1.12 : 1.32, 0); fw = small ? .66 : .56; fz = .31; kaki(small ? .28 : .4); armY = small ? .66 : .9; D(geo.cyl(.025, .025, .22, 6), '#b9c4dc', 0, hy + .4, 0); u.tip = D(geo.sph(.07, 10), c1, 0, hy + .53, 0, { em: c1, ei: .6 });
    if (kind === 'loopi') { u.spin = D(geo.tor(.5, .06), '#ffd02e', 0, hy, -.05); for (let i = 0; i < 8; i++) mesh(geo.box(.12, .12, .1, .02), '#ffd02e', Math.cos(i * .785) * .56, Math.sin(i * .785) * .56, 0, { p: u.spin }); D(geo.box(.5, .3, .08, .03), '#ffffff', 0, .66, .22); }
    if (kind === 'polisi') { D(geo.cyl(.36, .4, .16, 20), '#26356e', 0, hy + .36, 0); D(geo.box(.5, .04, .3, .02), '#26356e', 0, hy + .3, .32); D(geo.box(.14, .12, .04, .02), '#ffd02e', 0, hy + .38, .39); for (const s of [-1, 1]) D(geo.box(.07, .5, .03, 0), '#ffd02e', s * .14, .72, .22); }
    if (kind === 'kubus') { D(geo.cyl(.3, .3, .1, 18), '#ef4056', .06, hy + .34, 0, { rz: -.16 }); [['#ef4056', -.18], ['#25b36b', 0], ['#2f7cf6', .18]].forEach(([c, x]) => D(geo.box(.15, .15, .05, 0), c, x, .7, .22)); }
    if (kind === 'kurir') { D(geo.box(.66, .7, .4, .06), '#e0a565', 0, .86, -.38); D(geo.box(.68, .1, .42, 0), '#ef4056', 0, .9, -.38); D(geo.box(.76, .16, .1, .05), '#ff9124', 0, hy + .24, .28); } }
  if (hy) wajah(f, fw, fw * .75, b, hy, fz);
  if (!u.duck) u.arms = [-1, 1].map(s => { const p = new T.Group(); p.position.set(s * armX, armY, 0); mesh(geo.cap(.055, .26), '#b9c4dc', 0, -.17, 0, { p }); mesh(geo.sph(.09, 10), c2 === '#ffffff' ? c1 : c2, 0, -.36, 0, { p }); p.rotation.z = s * .3; b.add(p); return p; });
  return g;
}
export function animBot(g, dt, v = 0, expr = 'ok') {
  const u = g.userData, b = u.body; u.ph += dt * (2.4 + v * 2.2); u.et = Math.max(0, u.et - dt); u.talk = Math.max(0, u.talk - dt); if (!u.et) u.emote = '';
  b.position.y = damp(b.position.y, v > .2 ? Math.abs(Math.sin(u.ph)) * .1 : Math.sin(u.ph) * .025 + .02, 12, dt); b.rotation.z = v > .2 ? Math.sin(u.ph) * .06 : 0; if (u.spin) u.spin.rotation.z += dt * 1.6;
  if (u.legs) { const q = v > .2 ? Math.sin(u.ph) * .7 : 0; u.legs[0].rotation.x = q; u.legs[1].rotation.x = -q; }
  if (u.arms) { const w = u.emote === 'wave', c = u.emote === 'cheer' || u.emote === 'dance'; u.arms[1].rotation.x = damp(u.arms[1].rotation.x, w ? -2.7 + Math.sin(G.t * 11) * .4 : c ? -2.8 + Math.sin(G.t * 12) * .4 : Math.sin(u.ph) * .15, 12, dt); u.arms[0].rotation.x = damp(u.arms[0].rotation.x, c ? -2.8 - Math.sin(G.t * 12) * .4 : -Math.sin(u.ph) * .15, 12, dt); if (c) b.position.y += Math.abs(Math.sin(G.t * 9)) * .18; }
  if (!u.duck) u.face.set(u.expr && u.et ? u.expr : u.emote ? 'happy' : expr, (G.t * .31 + g.id * .17) % 1 < .04, u.talk > 0 ? 1 + (Math.floor(G.t * 9) % 2) : 0);
}

/* ---------- Zetta ---------- */
export function makeZetta(besar = false) {
  const g = new T.Group(), b = new T.Group(), u = g.userData = { body: b, kind: 'zetta', expr: 'ok', et: 0, talk: 0, besar, sc: besar ? 1.7 : .62 }; g.add(b); u.face = new Face('#7dfbe0', '#1c2a5e');
  u.bodyM = new T.MeshStandardMaterial({ color: '#ffffff', roughness: .3 }); u.accM = new T.MeshStandardMaterial({ color: '#ff9124', roughness: .35 }); const acc = u.accM, M = (q, m, x, y, z, o = {}) => mesh(q, 0, x, y, z, { mat: m, p: b, ...o });
  M(besar ? geo.sph(.4, 26) : geo.box(.72, .6, .56, .2), u.bodyM, 0, .5, 0, { s: besar ? [1.05, .92, .95] : [1, 1, 1] }); mesh(geo.box(.6, .44, .1, .1), '#1c2a5e', 0, .5, besar ? .33 : .25, { p: b, rough: .2 }); wajah(u.face, .5, .36, b, .5, besar ? .385 : .305);
  const P = u.part = {}; P.telinga = new T.Group(); for (const s of [-1, 1]) mesh(geo.cyl(.13, .13, .12, 18), 0, s * .41, .5, 0, { mat: acc, rz: Math.PI / 2, p: P.telinga }); P.antena = new T.Group(); mesh(geo.cyl(.022, .022, .24, 6), '#b9c4dc', 0, .92, 0, { p: P.antena }); u.tip = mesh(geo.sph(.07, 12), '#ffd02e', 0, 1.07, 0, { p: P.antena, em: '#ffd02e', ei: .7 });
  if (besar) { M(geo.sph(.27, 20), u.bodyM, 0, -.06, 0, { s: [1, 1.05, .9] }); mesh(geo.cyl(.02, .16, .2, 14), '#ffd98a', 0, -.42, 0, { rx: Math.PI, p: b }); mesh(geo.box(.14, .14, .05, .03), '#ffd02e', 0, -.02, .24, { p: b }); }
  else { M(geo.box(.42, .36, .3, .08), acc, 0, .05, 0); mesh(geo.box(.26, .22, .16, .01), '#c3cce0', 0, -.22, 0, { mat: new T.MeshStandardMaterial({ color: '#cfd6e6', metalness: .8, roughness: .3 }), p: b }); for (const s of [-1, 1]) mesh(geo.box(.05, .06, .17, 0), '#8390b5', s * .06, -.24, 0, { p: b }); mesh(geo.box(.2, .1, .03, .01), '#ffffff', 0, .06, .155, { p: b }); }
  P.tangan = new T.Group(); u.arms = [-1, 1].map(s => { const p = new T.Group(); p.position.set(s * (besar ? .3 : .27), besar ? .06 : .12, 0); mesh(geo.cap(.045, .16), '#b9c4dc', s * .05, -.1, 0, { rz: s * .4, p }); mesh(geo.sph(.085, 12), 0, s * .1, -.24, 0, { mat: u.bodyM, p }); P.tangan.add(p); return p; });
  P.cincin = new T.Group(); const ring = mesh(geo.tor(.62, .03), '#ffd02e', 0, .5, 0, { p: P.cincin, em: '#ffb01f', ei: .4 }); ring.rotation.x = 1.2; u.ring = ring; P.jubah = new T.Group(); mesh(geo.box(.52, .62, .05, .02), '#8a56ec', 0, -.02, -.24, { rx: .25, p: P.jubah }); for (const k in P) b.add(P[k]);
  u.glow = glowSprite('#ffe9b0', 1.6, .35); u.glow.position.set(0, besar ? -.5 : -.38, 0); u.glow.scale.set(.8, .5, 1); g.add(u.glow); u.lamp = new T.SpotLight('#fff3d0', 0, 34, .55, .5, 1.1); u.lamp.position.set(0, .6, .3); u.lamp.target.position.set(0, -.6, 6); g.add(u.lamp, u.lamp.target); return g;
}
export function zettaParts(g) { const n = S.mem.length, P = g.userData.part, b = g.userData.besar; P.telinga.visible = b || n >= 1; P.antena.visible = b || n >= 3; P.tangan.visible = b || n >= 5; P.cincin.visible = n >= 14; P.jubah.visible = n >= 20; g.userData.sc = b ? 1.7 : lerp(.62, 1.12, Math.min(1, n / 20)); g.userData.bodyM.color.set(WARNA[S.colors.zetta] || '#ffffff'); }
export function animZetta(g, dt) {
  const u = g.userData, b = u.body; u.et = Math.max(0, u.et - dt); u.talk = Math.max(0, u.talk - dt); const s = damp(g.scale.x, u.sc * (G.modeZ || 1), 5, dt); g.scale.setScalar(s); b.position.y = Math.sin(G.t * 2.2) * .07; b.rotation.z = Math.sin(G.t * 1.3) * .05; u.ring.rotation.z += dt; u.glow.material.opacity = .28 + Math.sin(G.t * 9) * .08;
  const d = u.dance > 0; if (d) { u.dance -= dt; b.rotation.y += dt * 6; b.position.y += Math.abs(Math.sin(G.t * 8)) * .25; } else b.rotation.y = dampAng(b.rotation.y, 0, 6, dt); u.arms.forEach((a, i) => a.rotation.x = d || (u.et && u.expr === 'happy' && i) ? -2.4 + Math.sin(G.t * 10 + i) * .5 : Math.sin(G.t * 2 + i) * .2);
  u.face.set(u.et ? u.expr : 'ok', (G.t * .29) % 1 < .04, u.talk > 0 ? 1 + (Math.floor(G.t * 9) % 2) : 0);
}
export const mood = (e, t = 3) => { for (const z of [G.zetta, G.besar]) if (z) { z.userData.expr = e; z.userData.et = t; } };

/* ---------- kendaraan ---------- */
export const KENDARAAN = { motor: { n: 'Motor cahaya', d: 'Cepat di jalan. Meninggalkan ekor cahaya.', v: 30, a: 17, st: 1.9 }, papan: { n: 'Papan luncur sinyal', d: 'Meluncur di atas laut data. Bisa melompat.', v: 23, a: 13, st: 2.3 }, kereta: { n: 'Kereta paket data', d: 'Mengelilingi semua lokasi lewat rel.', v: 34, a: 9, st: 0 } };
export function makeVehicle(k) {
  const g = new T.Group(), u = g.userData = { k }; const pm = u.paint = new T.MeshStandardMaterial({ color: { motor: '#ff9124', papan: '#14b8b0', kereta: '#2f7cf6' }[k], roughness: .25 }), W = '#ffffff', D = '#3e4c86', P = (q, x, y, z, o = {}) => mesh(q, 0, x, y, z, { mat: pm, p: g, ...o }), Q = (q, c, x, y, z, o = {}) => mesh(q, c, x, y, z, { p: g, ...o });
  if (k === 'motor') {
    u.wheels = [.95, -.95].map(z => { const w = new T.Group(); w.position.set(0, .52, z); mesh(geo.tor(.42, .11), '#2c3350', 0, 0, 0, { ry: Math.PI / 2, p: w }); mesh(geo.tor(.27, .055), '#bff4ff', 0, 0, 0, { ry: Math.PI / 2, p: w, em: '#6fe3ff', ei: .8 }); mesh(geo.box(.05, .5, .06, 0), W, 0, 0, 0, { p: w }); mesh(geo.box(.05, .06, .5, 0), W, 0, 0, 0, { p: w }); g.add(w); return w; });
    P(geo.box(.42, .42, 1.7, .18), 0, .78, 0); P(geo.box(.38, .4, .6, .16), 0, 1.05, .62, { rx: -.35 }); Q(geo.box(.36, .14, .8, .06), D, 0, 1.04, -.35); Q(geo.cyl(.04, .04, .8, 8), D, 0, 1.36, .5, { rz: Math.PI / 2 }); Q(geo.box(.3, .2, .08, .04), '#fff6c9', 0, 1.02, .95, { em: '#ffe48a', ei: 1 }); P(geo.box(.3, .16, .5, .07), 0, 1.06, -.95, { rx: .4 }); Q(geo.box(.24, .08, .06, .02), '#ef4056', 0, 1.02, -1.2, { em: '#ef4056', ei: 1 }); u.seat = [0, .66, -.3]; u.r = 1;
  } else if (k === 'papan') {
    P(geo.slab(.9, 2.7, .14, .44), 0, .2, 0); Q(geo.slab(.7, 2.4, .02, .34), W, 0, .345, 0); for (let i = 0; i < 3; i++) Q(geo.tor(.14 + i * .13, .035, 1.8, 14), ['#ef4056', '#ff9124', '#ffd02e'][i], 0, .372, .5, { rx: -Math.PI / 2, rz: -.9 + .27, noShadow: true }); Q(geo.sph(.06, 8), '#ef4056', 0, .37, .52); for (const s of [-1, 1]) Q(geo.box(.04, .3, .4, .02), '#ffd02e', s * .25, .08, -1); u.gl = glowSprite('#8ff5ff', 3, .6); u.gl.position.y = .05; g.add(u.gl); u.seat = [0, .36, 0]; u.r = 1.2;
  } else {
    u.cars = [0, 1, 2, 3].map(i => { const c = new T.Group(), q = (a, col, x, y, z, o = {}) => mesh(a, col, x, y, z, { p: c, ...o }); q(geo.box(5.4, .5, 2.3, .15), D, 0, .7, 0); for (const x of [-1.7, 1.7]) for (const z of [-1, 1]) q(geo.cyl(.42, .42, .2, 18), '#ffd02e', x, .52, z * 1.1, { rx: Math.PI / 2 });
      if (!i) { mesh(geo.box(5.2, 1.5, 2.2, .5), 0, 0, 1.6, 0, { mat: pm, p: c }); mesh(geo.box(2.2, 1.6, 2.1, .3), 0, -1.4, 2.6, 0, { mat: pm, p: c }); q(geo.box(1.7, .8, 2.16, .1), '#d8f6ff', -1.4, 2.8, 0, { rough: .1 }); q(geo.box(.3, .5, 1.5, .1), '#fff6c9', 2.55, 1.5, 0, { em: '#ffe48a', ei: .9 }); q(geo.box(5.3, .22, 2.24, 0), W, 0, 1.35, 0); q(geo.cyl(.25, .35, .7, 14), '#ffd02e', 1.5, 2.6, 0); }
      else { const col = ['', '#ff9124', '#25b36b', '#fb6fa9'][i]; q(geo.box(4.8, 1, 2.2, .12), col, 0, 1.4, 0); for (let j = 0; j < 4; j++) q(geo.box(.95, .95, .95, .08), ['#f0b87a', '#ffffff', '#ffd08f', '#8fc7ff'][(i + j) % 4], -1.6 + j * 1.05, 2.25, (j % 2 ? .3 : -.3)); q(geo.box(4.84, .2, 2.24, 0), W, 0, 1.2, 0); } g.add(c); return c; });
    u.seat = [0, 0, 0]; u.r = 4; u.s = 0; u.v = 0; g.userData.flat = true;
  }
  u.trail = k !== 'kereta' ? makeTrail(k === 'motor' ? '#ffb01f' : '#4fe0e8') : null; return g;
}
export function kereta(g, s) { const p = v3(); g.userData.s = s; g.userData.cars.forEach((c, i) => { const d = relAt(s - i * 6, p); c.position.copy(p); c.rotation.y = d; }); }
const TN = 34;
function makeTrail(col) { const g = new T.BufferGeometry(), idx = []; g.setAttribute('position', new T.BufferAttribute(new Float32Array(TN * 6), 3)); g.setAttribute('color', new T.BufferAttribute(new Float32Array(TN * 8), 4)); for (let i = 0; i < TN - 1; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } g.setIndex(idx); const c = new T.Color(col), q = g.attributes.color; for (let i = 0; i < TN; i++) for (const k of [0, 1]) q.setXYZW(i * 2 + k, c.r, c.g, c.b, (1 - i / TN) ** 1.5 * .8); const m = new T.Mesh(g, new T.MeshBasicMaterial({ vertexColors: true, transparent: true, side: T.DoubleSide, depthWrite: false })); m.frustumCulled = false; m.userData = { pts: [], ac: 0 }; m.visible = false; return m; }
export function trailTick(m, p, on, dt) {
  const u = m.userData, a = m.geometry.attributes.position; u.ac += dt; if (u.ac > .03) { u.ac = 0; if (on) u.pts.unshift(p.clone()); else u.pts.pop(); if (u.pts.length > TN) u.pts.pop(); } m.visible = u.pts.length > 2; if (!m.visible) return;
  for (let i = 0; i < TN; i++) { const q = i === 0 && on ? p : u.pts[Math.min(i, u.pts.length - 1)]; a.setXYZ(i * 2, q.x, q.y + .1, q.z); a.setXYZ(i * 2 + 1, q.x, q.y + .75, q.z); } a.needsUpdate = true;
}
