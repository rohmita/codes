// Semua bentuk 3D dibuat dari geometri dasar: tokoh, Zetta, Kelana, kendaraan, benda buatan.
import * as THREE from 'three';
import { V, M, glow, GEO, part, canvasTex, sprite, glowTex, lerp } from './core.js';
const P = Math.PI;

// ---------- manusia ----------
const eyeW = () => glow('#ffffff', .5);
export function human(o = {}) {
  const { suit = '#ff7a2f', trim = '#17a89b', pants = '#1d2540', skin = '#c98d62', hair = 'spiky', hairC = '#17131c', helmet = true, scale = 1, own = false } = o;
  const g = new THREE.Group(), mk = own ? c => new THREE.MeshStandardMaterial({ color: c, roughness: .6 }) : c => M(c);
  const suitM = mk(suit), trimM = mk(trim), pantM = M(pants), skinM = M(skin), white = M('#f3f0fa');
  const body = new THREE.Group(); body.position.y = .62; g.add(body);
  part(body, new THREE.CapsuleGeometry(.23, .22, 6, 18), suitM, [0, .24, 0], [1.05, 1, .85]);
  part(body, GEO.torusFat, trimM, [0, .02, 0], [.225, .19, .2], [P / 2, 0, 0]);
  part(body, GEO.torusFat, white, [0, .51, 0], [.19, .17, .2], [P / 2, 0, 0]);
  part(body, GEO.box, trimM, [.1, .28, .19], [.05, .3, .03]); part(body, GEO.box, trimM, [-.1, .28, .19], [.05, .3, .03]);
  part(body, GEO.box, white, [0, .2, .205], [.13, .09, .03]); part(body, GEO.sphLo, glow('#5df2c8', 1.5), [.03, .21, .225], .016); part(body, GEO.sphLo, glow('#ffc531', 1.5), [-.03, .21, .225], .016);
  part(body, new THREE.CapsuleGeometry(.14, .2, 4, 12), white, [0, .28, -.24], [1.1, 1, .7]); part(body, GEO.cyl, trimM, [.1, .06, -.25], [.045, .1, .045]); part(body, GEO.cyl, trimM, [-.1, .06, -.25], [.045, .1, .045]);
  const head = new THREE.Group(); head.position.y = .86; body.add(head);
  part(head, GEO.sph, skinM, [0, 0, 0], [.3, .29, .28]);
  for (const s of [-1, 1]) { part(head, GEO.sph, '#17131c', [s * .105, .02, .25], [.042, .058, .03]); part(head, GEO.sphLo, eyeW(), [s * .105 + .012, .042, .276], .014); part(head, GEO.sph, '#ee8f86', [s * .185, -.07, .205], [.038, .026, .02]); part(head, GEO.sph, skinM, [s * .295, -.01, 0], .055); }
  part(head, new THREE.TorusGeometry(.07, .013, 6, 14, P * .8), M('#8f2f3a'), [0, -.06, .272], 1, [0, 0, P * 1.1]);
  const hm = M(hairC, { roughness: .8 });
  if (hair === 'spiky') { part(head, new THREE.SphereGeometry(.315, 20, 12, 0, P * 2, 0, P * .42), hm, [0, .02, -.02], 1, [-.25, 0, 0]); for (let i = 0; i < 9; i++) { const a = i / 9 * P * 2; part(head, GEO.cone, hm, [Math.cos(a) * .17, .26 + (i % 2) * .03, Math.sin(a) * .15 - .02], [.06, .13, .06], [Math.sin(a) * .5, 0, -Math.cos(a) * .5]); } }
  if (hair === 'hijab') { const h = M(hairC, { roughness: .75 }); part(head, new THREE.SphereGeometry(.335, 24, 16, 0, P * 2, 0, P * .5), h, [0, .01, -.04], 1, [-.42, 0, 0]); part(head, GEO.sph, h, [0, -.06, -.08], [.325, .3, .27]); part(body, new THREE.ConeGeometry(.33, .26, 24, 1, true), M(hairC, { roughness: .75, side: 2 }), [0, .53, .0]); }
  if (hair === 'bob') { part(head, new THREE.SphereGeometry(.325, 20, 14, 0, P * 2, 0, P * .5), hm, [0, .02, -.02], 1, [-.3, 0, 0]); part(head, GEO.sph, hm, [0, -.06, -.09], [.33, .28, .24]); }
  if (hair === 'short') part(head, new THREE.SphereGeometry(.315, 20, 12, 0, P * 2, 0, P * .46), hm, [0, .02, -.02], 1, [-.35, 0, 0]);
  if (hair === 'bun') { part(head, new THREE.SphereGeometry(.315, 20, 12, 0, P * 2, 0, P * .48), hm, [0, .02, -.02], 1, [-.4, 0, 0]); part(head, GEO.sph, hm, [0, .3, -.14], .12); }
  if (o.glasses) for (const s of [-1, 1]) part(head, GEO.torus, '#3b2f5c', [s * .105, .02, .275], .07);
  if (o.beard) part(head, GEO.sph, hm, [0, -.16, .12], [.2, .13, .16]);
  if (o.cap) { part(head, new THREE.SphereGeometry(.325, 20, 10, 0, P * 2, 0, P * .42), M(o.cap), [0, .05, -.01], 1, [-.12, 0, 0]); part(head, GEO.cyl, M(o.cap), [0, .14, .25], [.17, .02, .14]); }
  let visor = null;
  if (helmet) {
    visor = new THREE.Group(); head.add(visor);
    const gl = new THREE.Mesh(GEO.sph, M('#bfe6ff', { transparent: true, opacity: .16, roughness: .05, depthWrite: false })); gl.scale.set(.43, .42, .43); gl.position.y = .02; gl.renderOrder = 3; visor.add(gl);
    part(visor, GEO.torusFat, white, [0, -.3, 0], [.3, .28, .28], [P / 2, 0, 0]);
    for (const s of [-1, 1]) part(visor, GEO.cyl, trimM, [s * .42, .02, 0], [.09, .06, .09], [0, 0, P / 2]);
    const hl = new THREE.Mesh(new THREE.SphereGeometry(.435, 10, 8, .5, .5, .7, .5), new THREE.MeshBasicMaterial({ color: '#fff', transparent: true, opacity: .35, depthWrite: false })); hl.position.y = .02; hl.renderOrder = 4; visor.add(hl);
  }
  const limb = (x, y, m, r, len, end, endS, foot) => { const p = new THREE.Group(); p.position.set(x, y, 0); part(p, new THREE.CapsuleGeometry(r, len, 4, 12), m, [0, -len / 2 - .02, 0]); part(p, GEO.torusFat, trimM, [0, -len - .03, 0], [r * .95, r * .95, r], [P / 2, 0, 0]); part(p, GEO.sph, end, [0, -len - .12, foot ? .05 : 0], endS); return p; };
  const aL = limb(.3, .42, suitM, .085, .24, white, .09), aR = limb(-.3, .42, suitM, .085, .24, white, .09); body.add(aL, aR); aL.rotation.z = .22; aR.rotation.z = -.22;
  const lL = limb(.12, .62, pantM, .105, .3, white, [.11, .09, .16], 1), lR = limb(-.12, .62, pantM, .105, .3, white, [.11, .09, .16], 1); g.add(lL, lR);
  g.scale.setScalar(scale * 1.08);
  g.userData = { body, head, aL, aR, lL, lR, suitM, trimM, visor, ph: Math.random() * 6 };
  return g;
}
export function animHuman(h, st, t, dt, speed = 0) {
  const u = h.userData, k = Math.min(1, dt * 11), set = (o, x, z) => { o.rotation.x = lerp(o.rotation.x, x, k); if (z !== undefined) o.rotation.z = lerp(o.rotation.z, z, k); };
  u.ph += dt * (st === 'walk' ? 4 + speed * 1.25 : 1);
  const s = Math.sin(u.ph), c = Math.cos(u.ph); let by = .52, tilt = 0;
  if (st === 'walk') { const a = Math.min(1.05, .45 + speed * .07); set(u.lL, s * a); set(u.lR, -s * a); set(u.aL, -s * a, .2); set(u.aR, s * a, -.2); by += Math.abs(c) * .05; tilt = Math.min(.25, speed * .02); }
  else if (st === 'air') { set(u.lL, -.5); set(u.lR, .25); set(u.aL, -.5, 1.0); set(u.aR, -.5, -1.0); }
  else if (st === 'float') { set(u.lL, .25 + Math.sin(t * 1.3) * .15); set(u.lR, .35 - Math.sin(t * 1.1) * .15); set(u.aL, -.35 + Math.sin(t) * .15, .8); set(u.aR, -.35 - Math.sin(t * .9) * .15, -.8); tilt = .25; }
  else if (st === 'sit') { set(u.lL, -1.35); set(u.lR, -1.35); set(u.aL, -1.0, .1); set(u.aR, -1.0, -.1); }
  else if (st === 'wings') { const f = Math.sin(t * 9) * .55; set(u.lL, .5); set(u.lR, .5); u.aL.rotation.z = 1.5 + f; u.aR.rotation.z = -1.5 - f; tilt = .75; }
  else if (st === 'wave') { set(u.lL, 0); set(u.lR, 0); set(u.aL, 0, .2); u.aR.rotation.z = -2.6 + Math.sin(t * 8) * .3; u.aR.rotation.x = 0; }
  else if (st === 'work') { set(u.lL, -.2); set(u.lR, .1); set(u.aL, -1.3 + Math.sin(t * 9) * .25, .1); set(u.aR, -1.3 - Math.sin(t * 9) * .25, -.1); }
  else if (st === 'dance') { const b = t * 7; u.lL.rotation.x = Math.sin(b) * .4; u.lR.rotation.x = -Math.sin(b) * .4; u.aL.rotation.set(0, 0, 1.6 + Math.sin(b) * 1); u.aR.rotation.set(0, 0, -1.6 + Math.sin(b) * 1); by += Math.abs(Math.sin(b)) * .12; u.body.rotation.y = Math.sin(b / 2) * .5; }
  else { set(u.lL, 0); set(u.lR, 0); set(u.aL, Math.sin(t * 1.6) * .05, .2); set(u.aR, -Math.sin(t * 1.6) * .05, -.2); by += Math.sin(t * 1.8) * .012; }
  if (st !== 'dance') u.body.rotation.y = lerp(u.body.rotation.y, 0, k);
  u.body.position.y = lerp(u.body.position.y, by, k * 1.4); u.body.rotation.x = lerp(u.body.rotation.x, tilt, k);
}

// ---------- wajah layar (Zetta dan Kelana) ----------
function face(color) {
  const c = document.createElement('canvas'); c.width = 128; c.height = 96; const x = c.getContext('2d'), tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; let last = '';
  const draw = (mood, talk, blink) => {
    const key = mood + (talk | 0) + blink; if (key === last) return; last = key;
    x.fillStyle = '#100b22'; x.fillRect(0, 0, 128, 96); x.fillStyle = x.strokeStyle = color; x.lineWidth = 7; x.lineCap = 'round';
    const eye = (cx) => { x.beginPath(); if (mood === 'off') { x.moveTo(cx - 9, 42); x.lineTo(cx + 9, 42); x.stroke(); } else if (blink) { x.moveTo(cx - 10, 42); x.lineTo(cx + 10, 42); x.stroke(); } else if (mood === 'happy') { x.arc(cx, 46, 11, P * 1.1, P * 1.9); x.stroke(); } else if (mood === 'wow') { x.arc(cx, 40, 13, 0, 7); x.stroke(); } else if (mood === 'think') { x.roundRect(cx - 9, 34, 18, 12, 5); x.fill(); } else { x.roundRect(cx - 9, 27, 18, 27, 9); x.fill(); } };
    eye(38); eye(90); x.lineWidth = 5; x.beginPath();
    if (mood === 'off') { /* padam */ } else if (talk > 0) { x.ellipse(64, 70, 9, 3 + talk * 3, 0, 0, 7); x.fill(); } else if (mood === 'think') { x.moveTo(56, 71); x.lineTo(74, 68); x.stroke(); } else if (mood === 'wow') { x.arc(64, 70, 6, 0, 7); x.fill(); } else { x.arc(64, 60, 13, P * .2, P * .8); x.stroke(); }
    tex.needsUpdate = true;
  };
  draw('ok', 0, false); return { tex, draw };
}
export function zetta() {
  const g = new THREE.Group(), bodyM = new THREE.MeshStandardMaterial({ color: '#f4f1fa', roughness: .35, metalness: .1 }), rim = M('#ff7a2f', { roughness: .4 }), f = face('#6cf5d0');
  const head = new THREE.Group(); head.position.y = .42; g.add(head);
  part(head, GEO.sph, bodyM, [0, 0, 0], [.36, .33, .33]);
  part(head, new THREE.CapsuleGeometry(.17, .2, 6, 20), rim, [0, 0, .2], [1.12, 1.12, .78], [0, 0, P / 2]);
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(.42, .3), new THREE.MeshBasicMaterial({ map: f.tex, transparent: true, alphaMap: canvasTex(128, 96, (x) => { x.fillStyle = '#000'; x.fillRect(0, 0, 128, 96); x.fillStyle = '#fff'; x.beginPath(); x.roundRect(2, 2, 124, 92, 40); x.fill(); }) })); scr.position.z = .3425; head.add(scr);
  for (const s of [-1, 1]) { part(head, GEO.cyl, rim, [s * .36, 0, 0], [.11, .09, .11], [0, 0, P / 2]); part(head, GEO.cyl, glow('#6cf5d0', .9), [s * .41, 0, 0], [.055, .02, .055], [0, 0, P / 2]); }
  part(head, GEO.cyl, rim, [0, .4, 0], [.016, .18, .016]); const ball = part(head, GEO.sph, new THREE.MeshStandardMaterial({ color: '#6cf5d0', emissive: '#6cf5d0', emissiveIntensity: 1.6 }), [0, .51, 0], .055); ball.castShadow = false;
  part(g, GEO.sph, bodyM, [0, -.1, 0], [.24, .26, .21]); part(g, GEO.torusFat, rim, [0, .09, 0], [.19, .18, .16], [P / 2, 0, 0]); part(g, GEO.sph, glow('#ffc531', 1.2), [0, -.06, .2], .04);
  const hL = part(g, GEO.sph, bodyM, [.38, -.05, .06], .085), hR = part(g, GEO.sph, bodyM, [-.38, -.05, .06], .085);
  const jet = new THREE.Mesh(new THREE.ConeGeometry(.1, .38, 12, 1, true), new THREE.MeshBasicMaterial({ color: '#7fd8ff', transparent: true, opacity: .55, blending: THREE.AdditiveBlending, depthWrite: false, side: 2 })); jet.rotation.x = P; jet.position.y = -.52; g.add(jet);
  const wingG = new THREE.Group(); wingG.position.set(0, 0, -.18); g.add(wingG); for (const s of [-1, 1]) part(wingG, GEO.box, rim, [s * .2, 0, 0], [.22, .1, .02], [0, 0, s * .4]);
  g.userData = { head, ball, hL, hR, jet, bodyM, face: f, mood: 'ok', moodT: 0, talk: 0 };
  return g;
}
export function animZetta(z, t, dt) {
  const u = z.userData; u.moodT -= dt; u.talk = Math.max(0, u.talk - dt); const m = u.moodT > 0 ? u.mood : 'ok';
  u.face.draw(m, u.talk > 0 ? 1 + Math.floor((t * 9) % 3) : 0, m === 'ok' && (t % 3.7) < .13);
  u.head.rotation.z = Math.sin(t * 1.3) * .06; u.head.rotation.x = u.talk > 0 ? Math.sin(t * 7) * .06 : 0; u.hL.position.y = -.05 + Math.sin(t * 2.2) * .05; u.hR.position.y = -.05 + Math.sin(t * 2.2 + 1) * .05; u.jet.scale.set(1, .8 + Math.sin(t * 31) * .2, 1);
}
export function kelana() {
  const g = new THREE.Group(), gold = M('#d8a23a', { metalness: .55, roughness: .38 }), white = M('#e9e4f2'), f = face('#ffd27a');
  part(g, GEO.hex, gold, [0, 0, 0], [1.5, 1.1, 1.5]); const dish = part(g, new THREE.SphereGeometry(3.4, 32, 10, 0, P * 2, 0, P * .28), M('#f4f1fa', { side: 2 }), [0, -1.9, 0], 1); dish.rotation.x = P; dish.position.y = 4.1;
  part(g, GEO.cyl, white, [0, 1.6, 0], [.08, 1.6, .08]); for (let i = 0; i < 3; i++) { const a = i / 3 * P * 2; part(g, GEO.cyl, white, [Math.cos(a) * .5, 2.2, Math.sin(a) * .5], [.03, 1.9, .03], [Math.sin(a) * .3, 0, -Math.cos(a) * .3]); }
  const boom = (r, l) => { const b = new THREE.Group(); b.rotation.y = r; part(b, GEO.cyl, white, [l / 2, 0, 0], [.05, l, .05], [0, 0, P / 2]); for (let i = 1; i < l; i += 1) part(b, GEO.box, white, [i, 0, 0], [.05, .3, .3], [P / 4, 0, 0]); g.add(b); return b; };
  const b1 = boom(.4, 6); part(b1, GEO.cyl, '#3c3650', [6, 0, 0], [.45, 1.3, .45], [0, 0, P / 2]); const b2 = boom(P + .2, 7.5); part(b2, GEO.sph, gold, [7.5, 0, 0], .3); const b3 = boom(P * 1.5, 3); part(b3, GEO.box, gold, [3, 0, 0], [.8, .8, .8]);
  part(g, GEO.box, white, [0, 0, 1.42], [1.7, 1.25, .2]); const sc = new THREE.Mesh(new THREE.PlaneGeometry(1.45, 1.05), new THREE.MeshBasicMaterial({ map: f.tex })); sc.position.set(0, 0, 1.53); g.add(sc);
  const lamp = sprite('#ffd27a', 5, 0); lamp.position.set(0, 0, 2); g.add(lamp);
  const plate = part(g, GEO.cyl, glow('#d8a23a', .3), [-1.35, 0, -.75], [.45, .06, .45], [0, 1.05, P / 2]); plate.name = 'piringan';
  g.userData = { face: f, on: false, talk: 0, lamp }; f.draw('off', 0, false); return g;
}

// ---------- kendaraan ----------
export function ship(color = '#ff7a2f') {
  const g = new THREE.Group(), hull = M('#f4f1fa', { roughness: .32, metalness: .15 }), c = new THREE.MeshStandardMaterial({ color, roughness: .4, metalness: .1 }), dark = M('#2b2440');
  part(g, new THREE.CapsuleGeometry(1.15, 3.4, 8, 24), hull, [0, 1.6, 0], [1, 1, .82], [P / 2, 0, 0]);
  part(g, GEO.cone, c, [0, 1.6, 3.65], [.72, 1.5, .6], [P / 2, 0, 0]);
  const glass = part(g, GEO.sph, M('#8fd9ff', { transparent: true, opacity: .38, roughness: .05 }), [0, 2.35, 1.05], [.85, .8, 1.35]); glass.renderOrder = 2;
  const wing = new THREE.Shape(); wing.moveTo(0, 1.2); wing.lineTo(3.6, -1.1); wing.lineTo(3.9, -2.2); wing.lineTo(2.2, -1.9); wing.lineTo(0, -1.9); const wg = new THREE.ExtrudeGeometry(wing, { depth: .16, bevelEnabled: true, bevelSize: .06, bevelThickness: .05, bevelSegments: 2 });
  for (const s of [-1, 1]) { const w = part(g, wg, c, [s * .75, 1.35, 0], [s, 1, 1], [P / 2, 0, 0]); w.material = c; part(g, GEO.box, hull, [s * 3.1, 1.75, -1.9], [.12, 1.1, 1.1]); part(g, GEO.cyl, dark, [s * 1.15, 1.45, -2.2], [.42, 1.2, .42], [P / 2, 0, 0]); part(g, GEO.cyl, glow('#7fd8ff', 1.4), [s * 1.15, 1.45, -2.82], [.33, .04, .33], [P / 2, 0, 0]); part(g, GEO.cyl, dark, [s * .8, .45, .9], [.07, .9, .07]); part(g, GEO.cyl, dark, [s * .8, .04, .9], [.3, .08, .3]); }
  part(g, GEO.cyl, dark, [0, .45, -1.5], [.07, .9, .07]); part(g, GEO.cyl, dark, [0, .04, -1.5], [.3, .08, .3]);
  const jets = []; for (const s of [-1, 1]) { const j = new THREE.Mesh(new THREE.ConeGeometry(.34, 2.6, 14, 1, true), new THREE.MeshBasicMaterial({ color: '#8fdcff', transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: 2 })); j.rotation.x = -P / 2; j.position.set(s * 1.15, 1.45, -4.1); g.add(j); jets.push(j); }
  g.userData = { jets, seat: V(0, 1.55, .75), paint: c, h: 0 }; return g;
}
export function scooter() {
  const g = new THREE.Group(), c = new THREE.MeshStandardMaterial({ color: '#ffc531', roughness: .4 }), d = M('#2b2440'), w = M('#f4f1fa');
  part(g, new THREE.CapsuleGeometry(.26, 1.5, 6, 16), c, [0, .55, 0], [1, 1, .85], [P / 2, 0, 0]); part(g, GEO.box, d, [0, .8, -.25], [.36, .12, .8]); part(g, GEO.cyl, w, [0, 1.0, .62], [.045, .7, .045], [.35, 0, 0]); part(g, GEO.cyl, d, [0, 1.32, .5], [.04, .8, .04], [0, 0, P / 2]); part(g, GEO.sph, glow('#fff2c9', 1.5), [0, .62, 1.0], .13);
  for (const s of [-1, 1]) for (const q of [-1, 1]) { part(g, GEO.cyl, d, [s * .45, .45, q * .6], [.035, .6, .035], [0, 0, P / 2]); part(g, GEO.torusFat, w, [s * .78, .45, q * .6], .24, [P / 2, 0, 0]); part(g, GEO.cyl, glow('#7fd8ff', .8), [s * .78, .43, q * .6], [.18, .03, .18]); }
  g.userData = { jets: [], seat: V(0, .3, -.25), paint: c, h: .6 }; return g;
}
export function rover() {
  const g = new THREE.Group(), c = new THREE.MeshStandardMaterial({ color: '#17a89b', roughness: .45 }), d = M('#2b2440'), w = M('#f4f1fa');
  part(g, GEO.box, c, [0, .75, 0], [1.5, .3, 2.6]); part(g, GEO.box, w, [0, .98, -.85], [1.3, .35, .7]); part(g, GEO.box, d, [-.35, 1.0, .1], [.5, .14, .5]); part(g, GEO.box, d, [-.35, 1.25, -.18], [.5, .5, .1]); part(g, GEO.box, d, [.35, 1.0, .1], [.5, .14, .5]); part(g, GEO.box, d, [.35, 1.25, -.18], [.5, .5, .1]);
  const wh = []; for (const s of [-1, 1]) for (const q of [-1, 0, 1]) { const p = new THREE.Group(); p.position.set(s * .95, .42, q * 1.0); part(p, GEO.cyl, d, [0, 0, 0], [.42, .34, .42], [0, 0, P / 2]); part(p, GEO.cyl, w, [s * .18, 0, 0], [.2, .04, .2], [0, 0, P / 2]); for (let i = 0; i < 6; i++) part(p, GEO.box, '#4a4168', [0, Math.cos(i / 3 * P) * .41, Math.sin(i / 3 * P) * .41], [.36, .08, .12], [i / 3 * P, 0, 0]); g.add(p); wh.push(p); }
  part(g, GEO.cyl, w, [.55, 1.75, -1], [.03, 1.4, .03]); part(g, new THREE.SphereGeometry(.4, 16, 8, 0, P * 2, 0, P * .35), M('#f4f1fa', { side: 2 }), [.55, 2.2, -1], 1, [P * .8, 0, 0]);
  for (const s of [-1, 1]) part(g, GEO.sph, glow('#fff2c9', 1.6), [s * .5, .8, 1.32], .11);
  g.userData = { jets: [], wheels: wh, seat: V(-.35, .62, .12), paint: c, h: 0 }; return g;
}
export function sail() {
  const g = new THREE.Group(), c = new THREE.MeshStandardMaterial({ color: '#ffd98a', roughness: .16, metalness: .75, side: 2 });
  const sh = new THREE.Shape(); sh.moveTo(0, 6); sh.quadraticCurveTo(1.2, 1.2, 6, 0); sh.quadraticCurveTo(1.2, -1.2, 0, -6); sh.quadraticCurveTo(-1.2, -1.2, -6, 0); sh.quadraticCurveTo(-1.2, 1.2, 0, 6);
  part(g, new THREE.ShapeGeometry(sh, 10), c, [0, 1.2, -1.6]); part(g, GEO.sph, M('#f4f1fa'), [0, .8, 0], [.7, .45, 1.2]); part(g, GEO.sph, M('#8fd9ff', { transparent: true, opacity: .35 }), [0, 1.3, .2], [.6, .7, .7]);
  for (const [x, y] of [[0, 6], [6, 0], [0, -6], [-6, 0]]) { const l = Math.hypot(x, y); part(g, GEO.cyl, '#c9c2dd', [x / 2, y / 2 + 1.2, -1.55], [.035, l, .035], [0, 0, x ? P / 2 : 0]); }
  g.userData = { jets: [], seat: V(0, .55, .1), paint: c, h: 5 }; return g;
}

// ---------- benda yang bisa dibangun ----------
export const BUILD = {
  rumah: ['Rumah kubah', (g, c) => { part(g, GEO.dome, c, [0, 0, 0], [3, 2.7, 3]); part(g, GEO.torusFat, '#f4f1fa', [0, .1, 0], [3, 3, 2], [P / 2, 0, 0]); part(g, GEO.cyl, '#f4f1fa', [0, .9, 2.7], [.9, 1.2, .9], [P / 2, 0, 0]); part(g, GEO.cyl, '#2b2440', [0, .85, 3.32], [.65, .05, .65], [P / 2, 0, 0]); for (const a of [-1, 1]) part(g, GEO.sph, glow('#ffe7a3', .9), [a * 1.9, 1.5, 1.45], .4); }],
  roket: ['Roket', (g, c) => { part(g, GEO.cyl, '#f4f1fa', [0, 3.2, 0], [1, 4.4, 1]); part(g, GEO.cone, c, [0, 6.3, 0], [1, 1.9, 1]); for (let i = 0; i < 4; i++) part(g, GEO.box, c, [Math.cos(i * P / 2) * 1.2, 1.2, Math.sin(i * P / 2) * 1.2], [i % 2 ? .12 : 1.1, 1.7, i % 2 ? 1.1 : .12]); part(g, GEO.cyl, '#2b2440', [0, .7, 0], [.7, .7, .7]); part(g, GEO.torusFat, c, [0, 4.4, .95], .4); part(g, GEO.sph, glow('#8fd9ff', .7), [0, 4.4, .82], .36); }],
  menara: ['Menara', (g, c) => { part(g, GEO.cyl, c, [0, 3, 0], [.8, 6, .8]); part(g, GEO.cyl, '#f4f1fa', [0, 6.2, 0], [1.7, .5, 1.7]); part(g, GEO.dome, M('#8fd9ff', { transparent: true, opacity: .45 }), [0, 6.45, 0], 1.6); part(g, GEO.sph, glow('#ffc531', 2), [0, 7.1, 0], .4); }],
  istana: ['Istana', (g, c) => { part(g, GEO.box, c, [0, 1.6, 0], [4, 3.2, 3]); for (const x of [-1, 1]) for (const z of [-1, 1]) { part(g, GEO.cyl, c, [x * 2.2, 2.3, z * 1.7], [.75, 4.6, .75]); part(g, GEO.cone, '#ffc531', [x * 2.2, 5.4, z * 1.7], [1, 1.7, 1]); } part(g, GEO.cyl, '#2b2440', [0, .9, 1.5], [.75, .1, .95], [P / 2, 0, 0]); part(g, GEO.cone, '#ffc531', [0, 4.3, 0], [1.5, 2.2, 1.5]); }],
  jembatan: ['Jembatan', (g, c) => { for (let i = 0; i < 13; i++) { const a = (i - 6) / 6; part(g, GEO.box, c, [a * 5, 1.8 * (1 - a * a) + .1, 0], [.95, .22, 2], [0, 0, -a * .62]); for (const s of [-1, 1]) if (i % 2 === 0) part(g, GEO.cyl, '#f4f1fa', [a * 5, 1.8 * (1 - a * a) + .7, s * .95], [.06, 1.1, .06]); } }],
  teleskop: ['Teleskop', (g, c) => { for (let i = 0; i < 3; i++) { const a = i / 3 * P * 2; part(g, GEO.cyl, '#2b2440', [Math.cos(a) * .5, .7, Math.sin(a) * .5], [.07, 1.6, .07], [Math.sin(a) * .4, 0, -Math.cos(a) * .4].map(v => -v)); } part(g, GEO.cyl, c, [0, 2.2, .3], [.42, 2.8, .42], [P / 3.4, 0, 0]); part(g, GEO.cyl, '#f4f1fa', [0, 3.05, 1.2], [.52, .5, .52], [P / 3.4, 0, 0]); part(g, GEO.cyl, '#2b2440', [0, 1.35, -.85], [.16, .5, .16], [P / 3.4, 0, 0]); }],
  satelit: ['Satelit', (g, c) => { part(g, GEO.box, c, [0, 2.6, 0], [1.1, 1.1, 1.1]); for (const s of [-1, 1]) for (let i = 0; i < 3; i++) part(g, GEO.box, M('#27408f', { metalness: .4, roughness: .3 }), [s * (1.4 + i * 1.02), 2.6, 0], [.95, 1.1, .06]); part(g, new THREE.SphereGeometry(.8, 20, 8, 0, P * 2, 0, P * .35), M('#f4f1fa', { side: 2 }), [0, 2.4, 0], 1, [0, 0, 0]); part(g, GEO.cyl, '#8c84a8', [0, 1, 0], [.06, 2, .06]); }, 1],
  trampolin: ['Trampolin', (g, c) => { part(g, GEO.torusFat, c, [0, .7, 0], [1.9, 1.9, 1], [P / 2, 0, 0]); part(g, GEO.cyl, '#2b2440', [0, .68, 0], [1.8, .05, 1.8]); for (let i = 0; i < 6; i++) part(g, GEO.cyl, '#f4f1fa', [Math.cos(i / 3 * P) * 1.8, .35, Math.sin(i / 3 * P) * 1.8], [.07, .7, .07]); }],
  patung: ['Patung kamu', (g, c, hero) => { part(g, GEO.cyl, '#f4f1fa', [0, .5, 0], [1.3, 1, 1.3]); const h = human({ suit: '#d9a02b', trim: '#b07e1c', pants: '#b07e1c', skin: '#e3b34a', hair: hero === 'dina' ? 'hijab' : 'spiky', hairC: '#c08c22', helmet: false, scale: 1.7 }); h.position.y = 1; h.userData.aR.rotation.z = -2.6; g.add(h); }],
  piramida: ['Piramida', (g, c) => { for (let i = 0; i < 6; i++) part(g, GEO.box, c, [0, .35 + i * .7, 0], [5 - i * .85, .7, 5 - i * .85]); part(g, GEO.oct, glow('#ffc531', 1.6), [0, 4.9, 0], .45); }],
  taman: ['Taman gelembung', (g, c) => { part(g, GEO.cyl, c, [0, .15, 0], [2.6, .3, 2.6]); part(g, GEO.cyl, '#5b3b2a', [0, .32, 0], [2.3, .06, 2.3]); tree(g, 0, .3, 0, 1); tree(g, 1.2, .3, .6, .6); tree(g, -1.1, .3, -.7, .7); for (let i = 0; i < 8; i++) part(g, GEO.sphLo, glow(['#f2689f', '#ffc531', '#ffffff'][i % 3], .4), [Math.cos(i * 2.4) * 1.7, .5, Math.sin(i * 2.4) * 1.7], .14); const d = part(g, GEO.dome, M('#bff0ff', { transparent: true, opacity: .16, roughness: .05, depthWrite: false }), [0, .3, 0], [2.6, 3.2, 2.6]); d.renderOrder = 3; }],
  robot: ['Robot raksasa', (g, c) => { part(g, GEO.box, c, [0, 2.7, 0], [2, 2, 1.3]); part(g, GEO.box, '#f4f1fa', [0, 4.4, 0], [1.3, 1, 1.1]); for (const s of [-1, 1]) { part(g, GEO.sph, glow('#6cf5d0', 1.6), [s * .32, 4.45, .55], .16); part(g, GEO.cyl, '#8c84a8', [s * .55, .9, 0], [.32, 1.8, .32]); part(g, GEO.box, '#2b2440', [s * .55, .15, .15], [.7, .3, 1.1]); part(g, GEO.cyl, '#8c84a8', [s * 1.35, 2.6, 0], [.26, 1.9, .26], [0, 0, s * .25]); part(g, GEO.sph, c, [s * 1.6, 1.6, 0], .4); } part(g, GEO.cyl, '#2b2440', [0, 5.2, 0], [.05, .7, .05]); part(g, GEO.sph, glow('#ff7a2f', 1.6), [0, 5.6, 0], .16); }],
};
export function tree(g, x, y, z, s = 1, c = '#2fae66') { part(g, GEO.cyl, '#7a4a30', [x, y + .5 * s, z], [.13 * s, 1 * s, .13 * s]); part(g, GEO.rock, c, [x, y + 1.45 * s, z], .75 * s); part(g, GEO.rock, c, [x + .3 * s, y + 1.95 * s, z + .1], .5 * s); }
export function plantPod(color = '#2fae66') { const g = new THREE.Group(); part(g, GEO.cyl, '#5b3b2a', [0, .12, 0], [.75, .24, .75]); tree(g, 0, .2, 0, .75, color); const d = part(g, GEO.dome, M('#bff0ff', { transparent: true, opacity: .18, roughness: .05, depthWrite: false }), [0, .22, 0], [.78, 2.1, .78]); d.renderOrder = 3; return g; }
export function buildModel(k, color, hero) { const g = new THREE.Group(); (BUILD[k] || BUILD.roket)[1](g, new THREE.MeshStandardMaterial({ color, roughness: .5 }), hero); return g; }

// ---------- hologram ----------
export const HOLO = { atom: 'Atom', dna: 'DNA', tata_surya: 'Tata surya', galaksi: 'Galaksi', lubang_hitam: 'Lubang hitam', fase_bulan: 'Fase Bulan', roket_bertingkat: 'Roket bertingkat' };
export function hologram(k) {
  const g = new THREE.Group(), hm = (c, o = .85) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, blending: THREE.AdditiveBlending, depthWrite: false }), ups = [];
  const ball = (r, c, p, par = g) => { const m = new THREE.Mesh(GEO.sph, hm(c)); m.scale.setScalar(r); m.position.set(...p); par.add(m); return m; };
  const ring = (r, c, rot, th = .012) => { const m = new THREE.Mesh(new THREE.TorusGeometry(r, th, 6, 64), hm(c, .5)); m.rotation.set(...rot); g.add(m); return m; };
  const pts = (arr, cols, size) => { const b = new THREE.BufferGeometry(); b.setAttribute('position', new THREE.Float32BufferAttribute(arr, 3)); b.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3)); const m = new THREE.Points(b, new THREE.PointsMaterial({ size, map: glowTex(), vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); g.add(m); return m; };
  if (k === 'atom') { for (let i = 0; i < 7; i++) ball(.13, i % 2 ? '#ff7a5c' : '#6cc6ff', [Math.sin(i * 2.4) * .15, Math.cos(i * 1.7) * .15, Math.sin(i * 1.1) * .15]); for (let i = 0; i < 3; i++) { const o = new THREE.Group(); o.rotation.set(P / 2, i * P / 3, 0); o.rotation.order = 'YXZ'; const r = new THREE.Mesh(new THREE.TorusGeometry(1.3, .012, 6, 64), hm('#6cf5d0', .6)); o.add(r); const e = ball(.09, '#ffe28a', [1.3, 0, 0], o); g.add(o); ups.push(t => e.position.set(Math.cos(t * 2.4 + i * 2) * 1.3, Math.sin(t * 2.4 + i * 2) * 1.3, 0)); } }
  else if (k === 'dna') { for (let i = 0; i < 22; i++) { const a = i * .5, y = (i - 11) * .15; ball(.08, '#6cf5d0', [Math.cos(a) * .6, y, Math.sin(a) * .6]); ball(.08, '#ff9bc4', [-Math.cos(a) * .6, y, -Math.sin(a) * .6]); const b = new THREE.Mesh(GEO.cyl, hm('#ffe28a', .4)); b.scale.set(.02, 1.2, .02); b.position.y = y; b.rotation.set(P / 2, 0, -a + P / 2, 'YXZ'); b.rotation.set(0, -a, P / 2); g.add(b); } }
  else if (k === 'tata_surya') { ball(.32, '#ffd76a', [0, 0, 0]); [['#b9b0a4', .05, .5], ['#ffcf8a', .08, .7], ['#6cc6ff', .085, .92], ['#ff7a5c', .065, 1.14], ['#ffc99a', .19, 1.48], ['#ffe6a8', .16, 1.85], ['#a5f3f0', .11, 2.15], ['#6c8cff', .11, 2.4]].forEach(([c, r, d], i) => { ring(d, c, [P / 2, 0, 0], .006); const b = ball(r, c, [d, 0, 0]); if (i === 5) { const q = new THREE.Mesh(new THREE.RingGeometry(1.35, 2.1, 32), hm(c, .5)); q.material.side = 2; q.rotation.x = 1.2; b.add(q); } ups.push(t => { const a = t * 1.6 / Math.pow(d * 1.6, 1.5) + i * 1.3; b.position.set(Math.cos(a) * d, 0, Math.sin(a) * d); }); }); }
  else if (k === 'galaksi' || k === 'lubang_hitam') { const bh = k !== 'galaksi', a = [], c = []; for (let i = 0; i < 1500; i++) { const r = bh ? .75 + Math.pow(Math.random(), 1.5) * 1.1 : Math.pow(Math.random(), .7) * 2, th = bh ? Math.random() * 7 : r * 2.4 + (i % 2) * P + (Math.random() - .5) * .8; a.push(Math.cos(th) * r, (Math.random() - .5) * (bh ? .06 : .25 * (1 - r / 2.2)), Math.sin(th) * r); const w = bh ? 1.6 - r * .6 : 1 - r / 2; c.push(1, .55 + w * .4, bh ? .2 + w * .4 : .7 + r * .15); } pts(a, c, .06); if (bh) { const m = new THREE.Mesh(GEO.sph, new THREE.MeshBasicMaterial({ color: '#000' })); m.scale.setScalar(.5); g.add(m); const h = ring(.6, '#ffd79a', [0, 0, 0], .035); ups.push(() => h.lookAt(G_cam())); } else ball(.22, '#fff0c9', [0, 0, 0]); g.rotation.x = .35; }
  else if (k === 'fase_bulan') { ball(.3, '#6cc6ff', [0, 0, 0]); ring(1.6, '#ffffff', [P / 2, 0, 0], .006); for (let i = 0; i < 8; i++) { const a = i * P / 4, m = new THREE.Mesh(GEO.sph, new THREE.ShaderMaterial({ vertexShader: 'varying vec3 n;void main(){n=normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec3 n;void main(){float l=smoothstep(-.05,.1,n.x);gl_FragColor=vec4(mix(vec3(.1,.12,.25),vec3(1.,.97,.85),l),1.);}' })); m.scale.setScalar(.2); m.position.set(Math.cos(a) * 1.6, 0, Math.sin(a) * 1.6); g.add(m); } const s = sprite('#ffd76a', 1.6); s.position.set(3, 0, 0); g.add(s); }
  else { const st = [[.5, 1.1, '#ff9b6a', -1], [.4, .9, '#f4f1fa', .1], [.3, .6, '#6cf5d0', .95]].map(([r, h, c, y]) => { const m = new THREE.Mesh(GEO.cyl, hm(c, .7)); m.scale.set(r, h, r); m.position.y = y; g.add(m); return m; }); const tip = new THREE.Mesh(GEO.cone, hm('#ffe28a')); tip.scale.set(.3, .5, .3); g.add(tip); ups.push(t => { const q = (t % 6) / 6, a = Math.max(0, q - .3) * 4, b = Math.max(0, q - .6) * 4; st[0].position.y = -1 - a; st[1].position.y = .1 - b * .8; tip.position.y = 1.5; st[0].material.opacity = Math.max(0, .7 - a * .35); st[1].material.opacity = Math.max(0, .7 - b * .5); }); }
  g.userData.up = t => { if (k !== 'fase_bulan' && k !== 'roket_bertingkat') g.rotation.y = t * .5; ups.forEach(f => f(t)); }; return g;
}
let camPos = V(); export const setHoloCam = p => { camPos = p; }; const G_cam = () => camPos;
