// Tokoh, kendaraan, 24 makhluk mikro, dan benda buatan Zetta.
import { T, U, V, acak, benih, bola, kotak, kotakB, tabung, kapsul, kerucut, cincin, putaran, pipa, helai, bongkah, gabung, rupa, banyak, selaput, bahanWarna, bahan, nyala, kanvas } from './core.js';
const PI = Math.PI, H = PI / 2;
const grup = (...a) => { const g = new T.Group(); a.filter(Boolean).forEach(x => g.add(x)); return g; };
const di = (o, x, y, z) => (o.position.set(x, y, z), o);

/* ---------- manusia mainan ---------- */
export function buatOrang(o) {
  const g = new T.Group(), k = o.kulit, u = g.userData;
  const badan = [[kapsul(.29, .3), o.baju, [0, .86, 0], [0, 0, 0], [1.05, 1, .86]], [cincin(.27, .045), o.aksen, [0, .6, 0], [H, 0, 0], [1.08, .9, 1]],
  [kotakB(.09, .42, .05), o.aksen, [-.15, .92, .235], [-.05, 0, 0]], [kotakB(.09, .42, .05), o.aksen, [.15, .92, .235], [-.05, 0, 0]], [tabung(.13, .16, .1), k, [0, 1.2, 0]]];
  if (o.ransel) badan.push([kotakB(.42, .46, .2, .08), o.ransel, [0, .92, -.31]], [cincin(.13, .03), '#e9eef5', [0, .95, -.43]], [bola(.11), '#8fe3ea', [0, .95, -.41], [0, 0, 0], [1, 1, .4]]);
  if (o.celemek) badan.push([kotakB(.42, .5, .06), o.celemek, [0, .78, .235]], [kotakB(.2, .12, .04), o.aksen, [0, .72, .275]]);
  const kepala = [[bola(.43, 26, 18), k, [0, 0, 0], [0, 0, 0], [1, .95, .96]], [bola(.055), k, [0, -.045, .415]],
  [bola(.062), '#231a2c', [-.155, .035, .375], [0, 0, 0], [.85, 1.2, .5]], [bola(.062), '#231a2c', [.155, .035, .375], [0, 0, 0], [.85, 1.2, .5]],
  [bola(.021), '#fff', [-.135, .07, .408]], [bola(.021), '#fff', [.175, .07, .408]], [cincin(.09, .016, PI * .8), '#7c2f33', [0, -.115, .388], [0, 0, PI + .32]],
  [bola(.06), '#f08a7c', [-.255, -.075, .315], [0, -.6, 0], [1, .65, .25]], [bola(.06), '#f08a7c', [.255, -.075, .315], [0, .6, 0], [1, .65, .25]],
  [kapsul(.014, .08), o.rambut, [-.16, .15, .385], [0, 0, H + .12]], [kapsul(.014, .08), o.rambut, [.16, .15, .385], [0, 0, H - .12]]];
  if (o.gaya !== 'hijab') kepala.push([bola(.085), k, [-.42, -.02, 0]], [bola(.085), k, [.42, -.02, 0]]);
  if (o.gaya === 'jabrik') {
    kepala.push([new T.SphereGeometry(.455, 24, 12, 0, PI * 2, 0, 1.25), o.rambut, [0, .03, -.03], [-.24, 0, 0]]);
    for (let i = 0; i < 11; i++) { const a = i / 11 * PI * 2; kepala.push([kerucut(.12, .27), o.rambut, [Math.sin(a) * .27, .37 - Math.cos(a) * .06, Math.cos(a) * .25 - .05], [Math.cos(a) * .75, 0, -Math.sin(a) * .75]]); }
    kepala.push([kerucut(.14, .26), o.rambut, [0, .48, -.04], [-.2, 0, .1]]);
  } else if (o.gaya === 'hijab') {
    kepala.push([new T.SphereGeometry(.5, 28, 18, H + .74, PI * 2 - 1.48, 0, PI * .86), o.hijab, [0, 0, -.025]], [new T.SphereGeometry(.5, 24, 10, 0, PI * 2, 0, 1.02), o.hijab, [0, 0, -.025]],
      [cincin(.41, .05, PI * 1.5), o.hijab, [0, -.03, .235], [0, 0, -PI * .25]], [putaran([[.2, .1], [.36, 0], [.5, -.22], [.47, -.26], [.3, -.1]]), o.hijab, [0, -.31, -.02]], [bola(.05), o.aksen, [.2, -.42, .4]]);
  } else if (o.gaya === 'caping') {
    kepala.push([new T.SphereGeometry(.45, 20, 10, 0, PI * 2, 0, 1.5), o.rambut, [0, .02, -.04], [-.2, 0, 0]], [kerucut(.82, .42, 28), '#e2bf72', [0, .47, 0]], [cincin(.8, .025), '#a87b38', [0, .27, 0], [H, 0, 0]], [cincin(.5, .02), '#c79a50', [0, .44, 0], [H, 0, 0]],
      [kapsul(.045, .14), '#d9d5cf', [-.075, -.075, .41], [0, 0, H + .3]], [kapsul(.045, .14), '#d9d5cf', [.075, -.075, .41], [0, 0, H - .3]]);
  } else if (o.gaya === 'sanggul') kepala.push([new T.SphereGeometry(.46, 24, 12, 0, PI * 2, 0, 1.35), o.rambut, [0, .02, -.04], [-.36, 0, 0]], [bola(.19), o.rambut, [0, .3, -.4]], [cincin(.1, .013), '#caa54a', [-.155, .03, .41]], [cincin(.1, .013), '#caa54a', [.155, .03, .41]], [kapsul(.012, .08), '#caa54a', [0, .04, .43], [0, 0, H]]);
  if (o.kacamata) { for (const s of [-1, 1]) kepala.push([cincin(.12, .032), '#e9eef5', [s * .145, .285, .34], [-.62, 0, 0]], [bola(.11), '#7fdce6', [s * .145, .285, .335], [-.62, 0, 0], [1, 1, .35]]); kepala.push([cincin(.455, .032), o.gaya === 'hijab' ? '#0c6f68' : '#4a3426', [0, .2, -.02], [H - .24, 0, 0]]); }
  const badanM = rupa(badan), kepalaM = di(rupa(kepala), 0, 1.56, 0);
  const lengan = s => di(rupa([[kapsul(.095, .28), o.baju, [0, -.18, 0]], [cincin(.095, .03), o.aksen, [0, -.33, 0], [H, 0, 0]], [bola(.105), o.sarung || k, [0, -.42, 0]]]), s * .36, 1.08, 0);
  const kaki = s => di(rupa([[kapsul(.115, .2), o.celana, [0, -.15, 0]], [bola(.15), o.sepatu, [0, -.38, .045], [0, 0, 0], [.9, .68, 1.25]], [cincin(.115, .03), o.aksen, [0, -.27, 0], [H, 0, 0]]]), s * .15, .49, 0);
  u.la = lengan(-1); u.ra = lengan(1); u.lk = kaki(-1); u.rk = kaki(1); u.kepala = kepalaM; u.badan = badanM;
  const isi = grup(badanM, kepalaM, u.la, u.ra, u.lk, u.rk); u.isi = isi; g.add(isi);
  return g;
}
/** gaya: 'jalan' | 'renang' | 'apung' | 'duduk' */
export function gerakOrang(g, dt, gaya, laju, darat = true) {
  const u = g.userData; u.f = (u.f || 0) + dt * (gaya === 'jalan' ? 3 + laju * 1.15 : gaya === 'renang' ? 2.5 + laju * .5 : 1.4);
  const s = Math.sin(u.f), a = gaya === 'jalan' ? Math.min(1, laju / 7) : 1, k = 1 - Math.exp(-14 * dt);
  let L = [s * .9 * a, 0], R = [-s * .9 * a, 0], K = [-s * .85 * a, s * .85 * a], y = gaya === 'jalan' ? Math.abs(Math.cos(u.f)) * .07 * a : 0, m = gaya === 'jalan' ? laju * .012 : 0;
  if (gaya === 'jalan' && !darat) { L = [-.4, -2.1 + s * .3]; R = [-.4, 2.1 - s * .3]; K = [.35, -.25]; }
  if (gaya === 'renang') { const q = Math.min(1, laju / 5); L = [-1.4 * q + s * .5, -.5 - .6 * Math.max(0, s)]; R = [-1.4 * q + s * .5, .5 + .6 * Math.max(0, s)]; K = [s * .5, -s * .5]; m = 1.1 * q; y = s * .05; }
  if (gaya === 'apung') { L = [s * .2, -1.1 + s * .15]; R = [-s * .2, 1.1 - s * .15]; K = [.25 + s * .15, -.1 - s * .15]; m = Math.min(.7, laju * .06); y = s * .08; }
  if (gaya === 'duduk') { L = [-1.15, -.1]; R = [-1.15, .1]; K = [-1.35, -1.35]; }
  const t = (o, x, z) => { o.rotation.x += (x - o.rotation.x) * k; o.rotation.z += (z - o.rotation.z) * k; };
  t(u.la, ...L); t(u.ra, ...R); t(u.lk, K[0], 0); t(u.rk, K[1], 0);
  u.isi.rotation.x += (m - u.isi.rotation.x) * k; u.isi.position.y = y + u.isi.rotation.x * (gaya === 'renang' ? .35 : 0);
  u.kepala.rotation.x = -u.isi.rotation.x * .6;
}
const KULIT = ['#c08457', '#cd9266', '#a8714a'];
export const RUPA_TOKOH = {
  raka: { kulit: '#b97a52', rambut: '#231a24', gaya: 'jabrik', baju: '#ff7a2f', aksen: '#ffd23f', celana: '#27324f', sepatu: '#f3f5f8', ransel: '#5b3fa8', kacamata: true, sarung: '#f3f5f8' },
  dina: { kulit: '#c98d62', rambut: '#231a24', gaya: 'hijab', hijab: '#ffc531', baju: '#17a89b', aksen: '#ff7ea6', celana: '#4a2f8f', sepatu: '#f3f5f8', ransel: '#e8467c', kacamata: true, sarung: '#f3f5f8' }
};

/* ---------- Zetta ---------- */
export function buatZetta(warna = '#f6f7fb') {
  const g = new T.Group(), u = g.userData;
  u.bM = bahan(warna, { roughness: .28 }); const or = bahan('#ff7a2f', { roughness: .35 });
  const kepala = new T.Mesh(bola(.46, 28, 20), u.bM); kepala.scale.set(1.12, .92, 1); kepala.position.y = 1.02;
  const c = document.createElement('canvas'); c.width = 128; c.height = 96; u.layar = c;
  u.tex = new T.CanvasTexture(c); u.tex.colorSpace = T.SRGBColorSpace;
  const muka = new T.Mesh(new T.SphereGeometry(.475, 24, 14, H - .8, 1.6, .98, 1.12), new T.MeshBasicMaterial({ map: u.tex })); muka.scale.copy(kepala.scale); muka.position.copy(kepala.position);
  const tl = new T.Mesh(gabung([[tabung(.17, .17, .12), '#fff', [-.52, 1.02, 0], [0, 0, H]], [tabung(.17, .17, .12), '#fff', [.52, 1.02, 0], [0, 0, H]], [cincin(.3, .035), '#fff', [0, .62, 0], [H, 0, 0]]]), or);
  const badan = new T.Mesh(putaran([[0, 0], [.1, .02], [.27, .22], [.33, .42], [.26, .6], [0, .64]]), u.bM);
  const lup = grup(new T.Mesh(cincin(.2, .038), bahan('#ffd23f', { roughness: .3, metalness: .5 })), new T.Mesh(new T.CircleGeometry(.19, 24), new T.MeshStandardMaterial({ color: '#9fe8ff', transparent: true, opacity: .45, roughness: .05 }))); lup.position.set(.34, 1.42, .16); lup.rotation.x = -.5;
  const tangan = s => { const m = new T.Mesh(gabung([[bola(.11), '#fff', [0, 0, 0], [0, 0, 0], [.8, 1.25, .8]]]), u.bM); m.position.set(s * .45, .42, .08); return m; };
  u.l = tangan(-1); u.r = tangan(1); u.lup = lup;
  u.api = new T.Mesh(kerucut(.13, .42), nyala('#7ff3e6', { transparent: true, opacity: .75 })); u.api.rotation.x = PI; u.api.position.y = -.2;
  g.add(kepala, muka, tl, badan, lup, u.l, u.r, u.api);
  g.traverse(m => { if (m.isMesh && m !== u.api && m !== muka) m.castShadow = true; });
  mukaZetta(g, 'senang'); return g;
}
export function mukaZetta(g, rasa, bicara = 0) {
  const u = g.userData, kunci = rasa + Math.round(bicara * 3) + (Math.floor(U.t.value * .37) !== Math.floor(U.t.value * .37 + .045) ? 'k' : ''); if (u.kunci === kunci) return; u.kunci = kunci;
  const c = u.layar.getContext('2d'); c.fillStyle = '#17102b'; c.fillRect(0, 0, 128, 96); c.fillStyle = c.strokeStyle = '#7ff3e6'; c.lineWidth = 6; c.lineCap = 'round';
  const kedip = kunci.endsWith('k'), mata = (x) => { c.beginPath(); if (kedip) { c.moveTo(x - 9, 42); c.lineTo(x + 9, 42); c.stroke(); } else if (rasa === 'gembira') { c.arc(x, 46, 11, PI * 1.1, PI * 1.9); c.stroke(); } else if (rasa === 'pikir') { c.ellipse(x + 4, 36, 7, 9, 0, 0, 7); c.fill(); } else if (rasa === 'cemas') { c.ellipse(x, 44, 7, 8, 0, 0, 7); c.fill(); } else { c.ellipse(x, 40, 8, 13, 0, 0, 7); c.fill(); } };
  mata(38); mata(90); c.beginPath();
  if (bicara > .1) { c.ellipse(64, 69, 11, 3 + bicara * 9, 0, 0, 7); c.fill(); } else if (rasa === 'cemas') { c.arc(64, 78, 11, PI * 1.2, PI * 1.8); c.stroke(); } else { c.arc(64, 60, 13, .2 * PI, .8 * PI); c.stroke(); }
  u.tex.needsUpdate = true;
}

/* ---------- tokoh mikro ---------- */
const mata = (x, y, z, r = .13) => [[bola(r), '#fff', [x, y, z]], [bola(r * .55), '#1f1830', [x, y, z + r * .62]]];
const senyum = (y, z, r = .16, w = '#5a2433') => [cincin(r, .03, PI * .8), w, [0, y, z], [0, 0, PI + .32]];
export function buatSemut(w = '#5a2f22', topi = '#ffd23f') {
  const b = [[bola(.48), w, [0, .72, -1.05], [0, 0, 0], [1, .92, 1.35]], [bola(.3), w, [0, .72, -.2], [0, 0, 0], [1, 1, 1.3]], [bola(.42), w, [0, .95, .55]], ...mata(-.2, 1.05, .85, .15), ...mata(.2, 1.05, .85, .15), [cincin(.13, .03, PI * .8), '#ffd9c2', [0, .84, .92], [0, 0, PI + .32]],
  [pipa([[-.12, 1.3, .7], [-.35, 1.75, .95], [-.45, 1.7, 1.35]], .035, 10, 5), w], [pipa([[.12, 1.3, .7], [.35, 1.75, .95], [.45, 1.7, 1.35]], .035, 10, 5), w]];
  if (topi) b.push([new T.SphereGeometry(.3, 16, 8, 0, 7, 0, H), topi, [0, 1.24, .45], [-.15, 0, 0]], [tabung(.36, .36, .04), topi, [0, 1.25, .5], [-.15, 0, 0]]);
  const g = grup(rupa(b)), kk = []; for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { const k = rupa([[pipa([[0, 0, 0], [s * .55, .35, (i - 1) * .25], [s * .95, -.7, (i - 1) * .55]], .05, 10, 5), w]]); k.position.set(s * .15, .7, -.2 + (i - 1) * .26); g.add(k); kk.push(k); }
  g.userData.tik = (dt, t) => kk.forEach((k, i) => k.rotation.y = Math.sin(t * 5 + i * 2.1) * .1); return g;
}
export function buatKepik() {
  const b = [[new T.SphereGeometry(1, 24, 12, 0, 7, 0, H), '#e5383b', [0, .35, 0], [0, 0, 0], [1, .95, 1.15]], [kotak(.04, .03, 2), '#2a1d28', [0, 1.29, -.05]], [bola(.48), '#2a1d28', [0, .62, 1.12]], ...mata(-.2, .78, 1.48, .16), ...mata(.2, .78, 1.48, .16), [cincin(.13, .03, PI * .8), '#fff', [0, .56, 1.55], [0, 0, PI + .32]], [tabung(.98, .98, .12), '#2a1d28', [0, .33, 0], [0, 0, 0], [1, 1, 1.15]]];
  for (const [x, z] of [[.5, .5], [-.5, .5], [.62, -.25], [-.62, -.25], [.35, -.8], [-.35, -.8]]) { const y = .35 + .95 * Math.sqrt(Math.max(0, 1 - x * x - z * z / 1.32)); b.push([bola(.2), '#2a1d28', [x, y, z], [z * .8, 0, -x], [1, .22, 1]]); }
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) b.push([kapsul(.06, .4), '#2a1d28', [s * .95, .2, (i - 1) * .6], [0, 0, s * .7]]);
  return grup(rupa(b));
}
export function buatAmeng() {
  const g = new T.Group(), m = selaput('#8fd0ff', { op: .42, wob: .3, tepi: 1.3 }), b = new T.Mesh(gabung([[bola(1.5, 30, 22), '#fff', [0, 0, 0], [0, 0, 0], [1.2, .85, 1]], [bola(.7, 18, 14), '#fff', [1.5, -.3, .4]], [bola(.8, 18, 14), '#fff', [-1.4, .4, -.2]], [bola(.6, 18, 14), '#fff', [.3, -.9, .9]], [bola(.55, 18, 14), '#fff', [-.5, 1, .3]]]), m);
  g.add(b, rupa([[bola(.5), '#7a4bd0', [-.5, .1, -.3]], [bola(.22), '#f7b733', [.7, .3, -.2]], [bola(.16), '#66c46a', [.3, -.5, -.3]], ...mata(-.42, .35, 1.15, .24), ...mata(.42, .35, 1.15, .24), senyum(-.1, 1.3, .24, '#274b7a')], { bayang: false }));
  g.userData.tik = (dt, t) => { b.scale.set(1 + Math.sin(t * .9) * .12, 1 + Math.sin(t * 1.1 + 2) * .1, 1 + Math.sin(t * .7 + 4) * .12); }; return g;
}
export function buatKlora() {
  const g = new T.Group(), b = [];
  for (let i = 0; i < 5; i++) for (let j = 0; j < 4; j++) b.push([tabung(.42, .42, .13), j % 2 ? '#2d8a3e' : '#49b35a', [(i - 2) * .85, -.35 + j * .2, (i % 2) * .7 - .8]]);
  b.push(...mata(-.5, .3, 1.02, .24), ...mata(.5, .3, 1.02, .24), senyum(-.1, 1.12, .24, '#14502a'));
  g.add(rupa(b, { bayang: false }), new T.Mesh(gabung([[bola(1.25, 30, 20), '#fff', [0, 0, 0], [0, 0, 0], [2, .95, 1.05]]]), selaput('#5fd070', { op: .28 }))); return g;
}
export function bentukBakteri(w = '#f2679a', l = 1.2, r = .5) { return gabung([[kapsul(r, l, 12), w, [0, 0, 0], [0, 0, H]]]); }
export function buatRhiza() {
  const g = new T.Group(); g.add(new T.Mesh(gabung([[kapsul(.8, 1.3, 18), '#fff', [0, 0, 0], [0, 0, H]]]), selaput('#ff7ea6', { op: .72, wob: .06 })), rupa([...mata(-.42, .22, .72, .24), ...mata(.42, .22, .72, .24), senyum(-.16, .82, .2, '#8d1f4a'), [bola(.09), '#ff4f7e', [-.85, -.1, .72]], [bola(.09), '#ff4f7e', [.85, -.1, .72]]], { bayang: false }));
  const e = []; for (const s of [-1, 0, 1]) { const m = rupa([[pipa([[0, 0, 0], [-.6, .25, 0], [-1.2, -.2, .1], [-1.9, .25, 0], [-2.6, 0, 0]], .05, 20, 5), '#ffb3cb']], { bayang: false }); m.position.set(-1.35, s * .3, 0); g.add(m); e.push(m); }
  g.userData.tik = (dt, t) => e.forEach((m, i) => { m.rotation.x = t * 5 + i; m.rotation.z = (i - 1) * .3; }); return g;
}
export function buatMiko() {
  const g = new T.Group(), b = [[bola(.95, 22, 16), '#ffe9b8', [0, .2, 0], [0, 0, 0], [1, 1.1, 1]], ...mata(-.32, .4, .8, .22), ...mata(.32, .4, .8, .22), senyum(0, .93, .2, '#7b4a16')], R = benih(5);
  for (let i = 0; i < 9; i++) { const a = i / 9 * PI * 2, k = 2.6 + R() * 1.6; b.push([pipa([[Math.cos(a) * .7, -.3, Math.sin(a) * .7], [Math.cos(a + .3) * 1.7, -.7 - R(), Math.sin(a + .3) * 1.7], [Math.cos(a) * k, -.4 + R() * 1.4 - .7, Math.sin(a) * k]], .1, 14, 6), '#f7d489']); }
  g.add(rupa(b)); return g;
}
export function buatOksi() {
  const g = new T.Group(); g.add(new T.Mesh(gabung([[bola(1.35, 32, 24), '#e8303a']]), new T.MeshStandardMaterial({ vertexColors: true, roughness: .18 })), rupa([...mata(-.42, .3, 1.16, .27), ...mata(.42, .3, 1.16, .27), senyum(-.15, 1.33, .25, '#6d0f18')], { bayang: false }));
  const e = []; for (let i = 0; i < 6; i++) { const m = new T.Mesh(bola(.11), nyala('#bff6ff')); g.add(m); e.push(m); }
  g.userData.tik = (dt, t) => e.forEach((m, i) => { const a = t * 2.2 + i * PI / 3, q = i % 2 ? 1 : -1; m.position.set(Math.cos(a) * 2.1, Math.sin(a) * 2.1 * .5 * q, Math.sin(a) * 1.9); }); return g;
}

/* ---------- kendaraan ---------- */
export function buatKumbang() {
  const cat = bahan('#5b3fa8', { roughness: .22, metalness: .35 }), g = new T.Group();
  const sayap = s => { const h = new T.Group(); const c = new T.Mesh(new T.SphereGeometry(1.45, 20, 12, s > 0 ? -H : H, PI, 0, H), cat); c.scale.set(.92, .72, 1.3); c.castShadow = true; h.add(c); return h; };
  g.userData.cat = cat; g.userData.L = sayap(-1); g.userData.R = sayap(1);
  const tipis = s => { const m = new T.Mesh(helai(3.4, 1.1, .05), new T.MeshStandardMaterial({ color: '#bfefff', transparent: true, opacity: .45, side: 2, roughness: .1 })); m.position.set(s * .3, 1.05, -.2); m.rotation.y = s * 1.9; return m; };
  g.userData.a = tipis(-1); g.userData.b = tipis(1);
  const b = [[bola(1.3), '#2a2140', [0, .1, 0], [0, 0, 0], [.95, .5, 1.35]], [bola(.75), '#2a2140', [0, .25, 1.75], [0, 0, 0], [1.15, .8, 1]], [bola(.3), '#ffe28a', [-.55, .4, 2.2]], [bola(.3), '#ffe28a', [.55, .4, 2.2]], [cincin(.3, .06), '#c9ccd8', [-.55, .4, 2.24]], [cincin(.3, .06), '#c9ccd8', [.55, .4, 2.24]],
  [pipa([[0, .7, 2], [0, 1.35, 2.75], [0, 1.95, 2.7]], .14, 14, 7), '#e8467c'], [kerucut(.14, .3), '#e8467c', [0, 2.05, 2.66]], [kotakB(1, .22, .9, .1), '#ffd23f', [0, 1.12, .55]], [kotakB(1, .7, .2, .1), '#ffd23f', [0, 1.45, .1], [-.15, 0, 0]]];
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) b.push([pipa([[s * .9, 0, (i - 1) * 1], [s * 1.75, .3, (i - 1) * 1.25], [s * 2, -.75, (i - 1) * 1.45]], .1, 10, 6), '#3d3160'], [bola(.15), '#e8467c', [s * 2, -.75, (i - 1) * 1.45]]);
  g.add(rupa(b), g.userData.L, g.userData.R, g.userData.a, g.userData.b);
  g.userData.duduk = [0, .75, .62]; g.userData.tik = (dt, t, jalan) => { const u = g.userData, w = jalan ? 1 : 0; u.buka = (u.buka || 0) + (w - (u.buka || 0)) * Math.min(1, dt * 6); u.L.rotation.z = u.buka * .95; u.R.rotation.z = -u.buka * .95; u.L.position.x = -u.buka * .4; u.R.position.x = u.buka * .4; const f = Math.sin(t * 70) * .7 * u.buka; u.a.visible = u.b.visible = u.buka > .1; u.a.rotation.z = f; u.b.rotation.z = -f; };
  return g;
}
export function buatPerahu() {
  const g = new T.Group(), m = bahanWarna({ side: 2 }), n = 14, pos = [], idx = [];
  for (let i = 0; i <= n; i++) for (let j = 0; j <= 8; j++) { const t = i / n, s = j / 8 * 2 - 1, w = 1.55 * Math.pow(Math.sin(PI * (t * .93 + .035)), .7); pos.push(s * w, .85 * Math.pow(Math.abs(s), 2.2) + 1.1 * Math.pow(Math.abs(t * 2 - 1), 4) - .15, (t - .5) * 6.4); if (i < n && j < 8) { const a = i * 9 + j; idx.push(a, a + 9, a + 1, a + 1, a + 9, a + 10); } }
  const d = new T.BufferGeometry(); d.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); d.setIndex(idx); d.computeVertexNormals();
  g.add(rupa([[d, '#4fae55'], [pipa([[0, .95, -3.2], [0, -.08, -1.6], [0, -.12, 1.4], [0, .95, 3.2]], .07, 24, 6), '#c9e88e'], [tabung(.07, .09, 4.2), '#a8743f', [0, 1.95, -.4]], [kotakB(1.1, .16, .5, .06), '#a8743f', [0, .32, .7]]], { mat: m }));
  const l = rupa([[helai(3.1, 2.5, .3), '#ff9ec0', [0, 3.9, -.4], [H, 0, 0]]], { mat: m }); g.add(l); g.userData.duduk = [0, -.12, .75]; g.userData.tik = (dt, t) => { l.rotation.y = Math.sin(t * 1.2) * .15; }; return g;
}
export function buatKapsul() {
  const g = new T.Group(), ulir = [];
  for (let i = 0; i <= 40; i++) { const t = i / 40; ulir.push(V(Math.cos(t * 19) * .42 * Math.min(1, t * 4), Math.sin(t * 19) * .42 * Math.min(1, t * 4), -t * 4)); }
  const e = rupa([[pipa(ulir, .09, 120, 6), '#ffd23f']], { bayang: false }); e.position.z = -2.2; g.userData.ekor = e;
  g.add(rupa([[putaran([[.0, -2.3], [.7, -2.15], [1.25, -1.4], [1.45, -.4], [1.42, 0], [1.3, 0], [1.3, -.4], [0, -1.2]], 28), '#e8467c', [0, 0, 0], [H, 0, 0]], [cincin(1.42, .12), '#f4f5fa', [0, 0, .02]], [cincin(1.3, .07), '#ffd23f', [0, 0, -.55]], [bola(.24), '#ffe9a0', [-1.32, -.2, .5]], [bola(.24), '#ffe9a0', [1.32, -.2, .5]], [kotakB(.9, .2, .7, .08), '#5b3fa8', [0, -.85, -.2]], [kotakB(.9, .8, .2, .08), '#5b3fa8', [0, -.45, -.6]]], { b: { roughness: .3 } }), e);
  const k = new T.Mesh(new T.SphereGeometry(1.45, 28, 18, 0, 7, 0, H), selaput('#bff4ff', { op: .1, tepi: 2.4 })); k.rotation.x = H; g.add(k);
  g.userData.duduk = [0, -1.3, -.15]; g.userData.tik = (dt, t, jalan) => { e.rotation.z += dt * (2 + (jalan || 0) * 1.4); }; return g;
}

/* ---------- 24 makhluk mikro ---------- */
const jl = (geo, w, o) => new T.Mesh(gabung(Array.isArray(geo) ? geo : [[geo, '#fff']]), selaput(w, o));
const isiSel = (b) => rupa(b, { bayang: false });
const ekor = (p, r, w) => rupa([[pipa(p, r, 24, 5), w]], { bayang: false });
export const RUPA = {
  kapang() { const b = [], R = benih(3); for (let i = 0; i < 34; i++) { const a = R() * 7, r = R() * 2, h = 1 + R() * 1.6, x = Math.cos(a) * r, z = Math.sin(a) * r; b.push([pipa([[x, 0, z], [x + R() * .3, h * .6, z], [x + R() * .7 - .35, h, z + R() * .7 - .35]], .035, 6, 4), '#fdfdf8'], [bola(.13, 8, 6), '#3e4156', [x + .1, h, z]]); } return grup(rupa(b)); },
  tungau() { const b = [[bola(1, 22, 16), '#f3e3cf', [0, .85, 0], [0, 0, 0], [1, .85, 1.25]], [bola(.4), '#e8c9a8', [0, .75, 1.25]]]; for (const s of [-1, 1]) for (let i = 0; i < 4; i++) b.push([pipa([[s * .6, .6, (i - 1.2) * .55], [s * 1.35, .9, (i - 1.2) * .7], [s * 1.6, 0, (i - 1.2) * .85]], .09, 8, 5), '#d9a97c']); for (let i = 0; i < 8; i++) b.push([kapsul(.015, .9), '#fff', [Math.cos(i) * .7, 1.5, Math.sin(i) * .9 - .2], [Math.sin(i) * .7, 0, -Math.cos(i) * .7]]); return grup(rupa(b)); },
  ragi() { const g = jl([[bola(1, 20, 16), '#fff', [0, 1, 0], [0, 0, 0], [1, 1.1, 1]], [bola(.6), '#fff', [.95, 1.75, .1]], [bola(.75), '#fff', [-1.1, .8, .4]], [bola(.4), '#fff', [-1.55, 1.5, .5]]], '#ffd98a', { op: .55, wob: .05 }); return grup(g, isiSel([[bola(.32), '#b06ad0', [.1, 1, 0]], [bola(.5), '#fff1c9', [-.2, 1.25, -.1]], [bola(.22), '#b06ad0', [-1.1, .8, .4]]])); },
  ekorpegas() { const b = [[kapsul(.5, 1.5, 14), '#7d8fd6', [0, .75, -.1], [H, 0, 0]], [bola(.48), '#93a5ea', [0, .85, 1.2]], ...mata(-.2, 1.05, 1.55, .12), ...mata(.2, 1.05, 1.55, .12), [pipa([[0, .5, -1.1], [0, .1, -1], [0, .08, .1]], .08, 10, 5), '#4b5aa8']]; for (const s of [-1, 1]) { b.push([pipa([[s * .15, 1.2, 1.4], [s * .5, 1.9, 1.9], [s * .8, 1.8, 2.4]], .06, 8, 5), '#4b5aa8']); for (let i = 0; i < 3; i++) b.push([kapsul(.07, .5), '#4b5aa8', [s * .55, .3, i * .5 - .3], [0, 0, s * .6]]); } return grup(rupa(b)); },
  beruangair() { const b = [], w = '#c7b18f'; for (let i = 0; i < 4; i++) { b.push([bola(.72 - Math.abs(i - 1.5) * .06), w, [0, .85, -1 + i * .62], [0, 0, 0], [1.08, 1, .8]]); for (const s of [-1, 1]) b.push([kapsul(.2, .28), '#b39b78', [s * .55, .32, -1 + i * .62], [0, 0, s * .4]], [kerucut(.05, .2, 6), '#5d4a33', [s * .75, .04, -.9 + i * .62], [PI, 0, 0]], [kerucut(.05, .2, 6), '#5d4a33', [s * .62, .04, -.85 + i * .62], [PI, 0, 0]]); } b.push([bola(.52), w, [0, .95, 1.35]], [tabung(.17, .2, .2), '#8f7855', [0, .88, 1.86], [H, 0, 0]], [bola(.06), '#241a14', [-.26, 1.15, 1.74]], [bola(.06), '#241a14', [.26, 1.15, 1.74]]); return grup(rupa(b)); },
  kutudaun() { const f = (x, z, s) => { const b = [[bola(.7), '#9bd45a', [x, .7 * s, z], [0, 0, 0], [s, .95 * s, 1.3 * s]], [bola(.3), '#86c048', [x, .72 * s, z + 1 * s], [0, 0, 0], s], [bola(.06), '#2a1520', [x - .14 * s, .82 * s, z + 1.24 * s]], [bola(.06), '#2a1520', [x + .14 * s, .82 * s, z + 1.24 * s]]]; for (const q of [-1, 1]) for (let i = 0; i < 3; i++) b.push([kapsul(.035, .45 * s), '#6ea037', [x + q * .65 * s, .3 * s, z + (i - 1) * .4 * s], [0, 0, q * .7]]); return b; }; return grup(rupa([...f(0, 0, 1), ...f(1.6, -.8, .7), ...f(-1.5, -.6, .6)])); },
  tungaumerah() { const b = [[bola(1.05, 22, 16), '#e02d2d', [0, .9, 0], [0, 0, 0], [1, .82, 1.2]], [bola(.38), '#f0524a', [0, .75, 1.2]], [bola(.06), '#200', [-.16, .92, 1.5]], [bola(.06), '#200', [.16, .92, 1.5]]], R = benih(8); for (let i = 0; i < 60; i++) { const a = R() * 7, f = R() * 1.4; b.push([kerucut(.045, .28, 4), '#ff6a5a', [Math.cos(a) * Math.sin(f) * 1.05, .9 + Math.cos(f) * .9, Math.sin(a) * Math.sin(f) * 1.25], [Math.sin(a) * f, 0, -Math.cos(a) * f]]); } for (const s of [-1, 1]) for (let i = 0; i < 4; i++) b.push([pipa([[s * .6, .6, (i - 1.2) * .5], [s * 1.4, .8, (i - 1.2) * .7], [s * 1.6, 0, (i - 1.2) * .85]], .08, 8, 5), '#c02222']); return grup(rupa(b)); },
  amuba() { const m = jl([[bola(1.6, 26, 18), '#fff', [0, 0, 0], [0, 0, 0], [1.2, .7, 1]], [bola(.7), '#fff', [1.8, 0, .5], [0, 0, 0], [1.4, .7, .8]], [bola(.7), '#fff', [-1.5, .2, -.9], [0, .8, 0], [1.4, .7, .8]], [bola(.6), '#fff', [-.9, -.1, 1.3]]], '#9ad4e8', { op: .36, wob: .28 }), g = grup(m, isiSel([[bola(.5), '#7a4bd0', [.2, 0, 0]], [bola(.35), '#fff', [-.8, .1, .3]], [bola(.25), '#5fbf5f', [.9, 0, .4]]])); g.userData.tik = (dt, t) => { m.scale.x = 1 + Math.sin(t) * .14; m.scale.z = 1 + Math.cos(t * .8) * .14; }; return g; },
  paramecium() { const bd = jl(putaran([[0, -2.2], [.55, -1.9], [.95, -.9], [.9, .3], [.62, 1.4], [.35, 2], [0, 2.2]]), '#a9dcc8', { op: .4 }); bd.rotation.x = H; const s = [], R = benih(2); for (let i = 0; i < 90; i++) { const a = i * 2.4, z = -2 + i / 90 * 4, r = .95 * Math.sqrt(Math.max(.05, 1 - (z / 2.3) ** 2)); s.push([kapsul(.018, .32, 4), '#eafff6', [Math.cos(a) * (r + .12), Math.sin(a) * (r + .12), z], [0, 0, a + H]]); } const sl = isiSel(s), g = grup(bd, sl, isiSel([[bola(.42), '#7a4bd0', [0, 0, -.2], [0, 0, 0], [.9, .9, 1.4]], [bola(.15), '#e8467c', [.35, .1, .1]], [bola(.28), '#fff', [0, .2, 1.2]], [bola(.28), '#fff', [0, .1, -1.35]]])); g.userData.tik = (dt, t) => { g.rotation.z += dt * .9; sl.scale.setScalar(1 + Math.sin(t * 18) * .025); }; return g; },
  euglena() { const bd = jl(putaran([[0, -2.2], [.2, -1.7], [.62, -.5], [.62, .7], [.3, 1.7], [0, 1.9]]), '#7fd36a', { op: .38, wob: .08 }); bd.rotation.x = H; const b = [[bola(.34), '#7a4bd0', [0, 0, -.5]], [bola(.13), '#e5383b', [.18, .3, 1.35]]], R = benih(4); for (let i = 0; i < 9; i++) b.push([bola(.2), '#2f9a45', [Math.cos(i * 2.4) * .33, Math.sin(i * 2.4) * .33, -.9 + i * .22], [i, i, 0], [1, .5, 1.5]]); const f = ekor([[0, 0, 1.8], [.3, .2, 2.4], [-.2, 0, 3], [.3, -.2, 3.6], [0, 0, 4.2]], .035, '#c9f7b8'), g = grup(bd, isiSel(b), f); g.userData.tik = (dt, t) => { f.rotation.z = t * 6; g.rotation.z += dt * .6; }; return g; },
  volvox() { const g = grup(jl(bola(2, 32, 24), '#a6e88a', { op: .1, tepi: 2.4 })), p = [], c = new T.MeshStandardMaterial({ color: '#4cbf4f', roughness: .4 }); for (let i = 0; i < 180; i++) { const y = 1 - i / 90, r = Math.sqrt(Math.max(0, 1 - y * y)), a = i * 2.39996; p.push({ p: [Math.cos(a) * r * 2, y * 2, Math.sin(a) * r * 2] }); } g.add(banyak(bola(.085, 8, 6), c, p), isiSel([[bola(.55), '#2f9a45', [.5, -.4, .3]], [bola(.42), '#2f9a45', [-.6, .5, -.2]], [bola(.38), '#2f9a45', [.1, .6, .7]]])); g.userData.tik = dt => { g.rotation.y += dt * .5; g.rotation.x += dt * .12; }; return g; },
  rotifera() { const bd = jl(putaran([[0, -2], [.12, -1.9], [.2, -1], [.65, -.2], [.72, .7], [.5, 1.3], [.78, 1.7], [.55, 1.75], [0, 1.6]]), '#ffd2a0', { op: .42 }), r = [], k1 = cincin(.36, .05); const rd = s => { const b = [[k1, '#fff']]; for (let i = 0; i < 12; i++) b.push([kapsul(.02, .22, 4), '#fff', [Math.cos(i * PI / 6) * .46, Math.sin(i * PI / 6) * .46, 0], [0, 0, i * PI / 6 + H]]); const m = isiSel(b); m.position.set(s * .42, 1.85, 0); m.rotation.x = H; r.push(m); return m; }; const g = grup(bd, rd(-1), rd(1), isiSel([[bola(.25), '#c0392b', [0, .7, 0]], [bola(.3), '#6aa84f', [0, 0, 0], [0, 0, 0], [1, 1.5, 1]], [bola(.08), '#a00', [.12, 1.35, .3]]])); g.userData.tik = dt => { r[0].rotation.z += dt * 7; r[1].rotation.z -= dt * 7; }; return g; },
  kutuair() { const bd = jl([[bola(1.5, 26, 20), '#fff', [0, 0, 0], [0, 0, 0], [.7, 1.15, 1]], [kerucut(.14, 1.2), '#fff', [0, -2, -.5], [PI - .25, 0, 0]]], '#ffc9a3', { op: .38 }), k = [], g = grup(bd, isiSel([[bola(.36), '#1d1626', [0, 1.05, .95]], [bola(.1), '#fff', [.2, 1.15, 1.2]], [pipa([[0, .8, .6], [0, 0, .7], [0, -.8, .1], [0, -1.2, -.6]], .16, 18, 7), '#7cab3d'], [bola(.18), '#e5383b', [0, .5, -.6]], [bola(.24), '#8e6bd6', [0, -.2, -.8]], [bola(.24), '#8e6bd6', [0, -.6, -.7]]])); for (const s of [-1, 1]) { const m = isiSel([[pipa([[0, 0, 0], [s * .9, .8, .3], [s * 1.7, 1.1, .1]], .08, 10, 5), '#ffb27d'], [pipa([[s * .8, .75, .3], [s * 1.5, .5, .6]], .05, 8, 5), '#ffb27d'], [pipa([[s * 1, .85, .25], [s * 1.6, 1.6, .4]], .05, 8, 5), '#ffb27d']]); m.position.set(s * .5, .7, .6); g.add(m); k.push([m, s]); } g.userData.tik = (dt, t) => k.forEach(([m, s]) => m.rotation.z = s * (Math.sin(t * 7) * .45 - .1)); return g; },
  diatom() { const b = [[tabung(1.5, 1.5, .5, 40), '#fff']], c = [[tabung(1.1, 1.1, .3, 30), '#d99a2b']]; for (let i = 0; i < 24; i++) c.push([kotak(.05, .56, .75), '#fff6d8', [Math.cos(i * PI / 12) * 1.02, 0, Math.sin(i * PI / 12) * 1.02], [0, H - i * PI / 12, 0]]); for (let i = 0; i < 9; i++) c.push([bola(.1, 8, 6), '#fff6d8', [Math.cos(i * .7) * .45, .27, Math.sin(i * .7) * .45]]); const g = grup(jl(b, '#ffe6a3', { op: .3 }), isiSel(c)); g.rotation.x = .9; g.userData.tik = dt => { g.rotation.y += dt * .3; }; return g; },
  hidra() { const k = [], g = grup(jl(putaran([[.55, -2.2], [.4, -2], [.36, 0], [.5, 1], [.42, 1.4], [0, 1.65]]), '#9fd6a0', { op: .7 })); for (let i = 0; i < 7; i++) { const a = i / 7 * PI * 2, m = isiSel([[pipa([[.3, 0, 0], [1, .8, 0], [1.6, .9, .3], [2.3, 1.6, 0]], .08, 16, 5), '#bfeec0']]); m.position.y = 1.2; m.rotation.y = a; g.add(m); k.push(m); } g.userData.tik = (dt, t) => k.forEach((m, i) => { m.rotation.z = Math.sin(t * .9 + i) * .28; }); return g; },
  metilo() { const b = []; for (const [x, y, z, r] of [[0, 0, 0, .3], [1.1, .8, -.4, 1.1], [-1, .7, .5, -.6], [.4, -1, .6, 2], [-.9, -.7, -.5, .9]]) b.push([kapsul(.42, 1, 12), '#ff8fb0', [x, y, z], [r, r * .5, r]]); return grup(rupa(b, { bayang: false })); },
  khamirdaun() { return grup(jl([[bola(.95), '#fff', [0, 0, 0], [0, 0, 0], [.85, 1.25, .85]], [bola(.5), '#fff', [.3, 1.4, 0]], [bola(.85), '#fff', [-1.5, -.3, .3], [0, 0, .5], [.85, 1.2, .85]]], '#ff9f86', { op: .6 }), isiSel([[bola(.3), '#a4456a', [0, 0, 0]], [bola(.26), '#a4456a', [-1.5, -.3, .3]]])); },
  endofit() { const b = [], R = benih(12); for (let i = 0; i < 6; i++) { const p = [[0, 0, 0]]; for (let j = 0; j < 4; j++) { const q = p[p.length - 1]; p.push([q[0] + Math.cos(i * 1.05) * .9 + R() * .5 - .25, q[1] + R() * 1.2 - .6, q[2] + Math.sin(i * 1.05) * .9 + R() * .5 - .25]); } b.push([pipa(p, .13, 20, 6), '#e6dcff']); } b.push([bola(.4), '#b9a4f0', [0, 0, 0]]); return grup(rupa(b, { bayang: false })); },
  rhizobium() { const b = [], w = ['#ff7ea6', '#ff9cbc', '#f2679a']; for (let i = 0; i < 9; i++) b.push([kapsul(.36, .8, 10), w[i % 3], [Math.cos(i * 2.4) * (.5 + i * .13), Math.sin(i * 1.7) * .9, Math.sin(i * 2.4) * (.5 + i * .13)], [i, i * 2, i * .5]]); return grup(rupa(b, { bayang: false })); },
  mikoriza() { const b = [], R = benih(21); for (let i = 0; i < 8; i++) { const a = i * PI / 4; b.push([pipa([[0, 0, 0], [Math.cos(a) * .9, R() - .5, Math.sin(a) * .9], [Math.cos(a + .4) * 2, R() * 2 - 1, Math.sin(a + .4) * 2]], .1, 12, 6), '#ffe39c'], [bola(.26), '#f0b429', [Math.cos(a + .4) * 2, R() - .5, Math.sin(a + .4) * 2]]); } return grup(rupa(b, { bayang: false })); },
  streptomyces() { const b = []; for (let i = 0; i < 5; i++) { const a = i * 1.26, p = []; for (let j = 0; j < 22; j++) { const t = j / 21; p.push([Math.cos(a) * t * 1.2 + Math.cos(j * .9) * .35 * t, -1 + t * 2.6, Math.sin(a) * t * 1.2 + Math.sin(j * .9) * .35 * t]); } b.push([pipa(p, .07, 60, 5), '#cfd8e6']); for (let j = 12; j < 22; j += 2) b.push([bola(.14, 8, 6), '#8ea2bd', p[j]]); } return grup(rupa(b, { bayang: false })); },
  azotobacter() { const b = [], c = [[bola(1.7, 24, 18), '#fff']]; for (const [x, z] of [[-.6, 0], [.6, .1]]) b.push([bola(.62), '#d8a04a', [x, 0, z], [0, 0, 0], [1, 1.15, 1]], [bola(.12), '#7b4a16', [x, .2, z + .5]]); return grup(rupa(b, { bayang: false }), jl(c, '#e8f0ff', { op: .16 })); },
  nematoda() { const k = [], g = new T.Group(); for (let i = 0; i < 16; i++) { const r = .34 * Math.sin(PI * (i + 1.2) / 18) + .1, m = new T.Mesh(bola(r * 1.25, 12, 10), bahan('#f1dcc4', { roughness: .35 })); g.add(m); k.push(m); } g.userData.tik = (dt, t) => k.forEach((m, i) => m.position.set(Math.sin(t * 2.6 - i * .5) * .55, 0, (8 - i) * .36)); return g; },
  trichoderma() { const b = []; for (let i = 0; i < 6; i++) { const a = i * PI / 3; b.push([pipa([[0, -1, 0], [Math.cos(a) * .4, .2, Math.sin(a) * .4], [Math.cos(a) * 1.4, 1, Math.sin(a) * 1.4]], .09, 10, 6), '#e6f3dd']); for (let j = 0; j < 7; j++) b.push([bola(.22, 10, 8), '#49a35a', [Math.cos(a) * 1.4 + Math.cos(j) * .3, 1 + (j % 3) * .22, Math.sin(a) * 1.4 + Math.sin(j) * .3]]); } return grup(rupa(b, { bayang: false })); },
  tunas() { return new T.Group(); }
};

/* ---------- benda buatan ---------- */
export function buatBenda(k, w) {
  const b = {
    rumah: () => [[putaran([[0, 0], [1.7, 0], [1.5, 1.4], [1.35, 2.8], [0, 2.8]]), '#fff3dd'], [new T.SphereGeometry(3, 28, 12, 0, 7, 0, H), w, [0, 2.6, 0], [0, 0, 0], [1, .75, 1]], [tabung(2.95, 2.4, .25, 28), '#ffe6c2', [0, 2.55, 0]], ...[[1, .4], [-1.2, .8], [.2, 1.6], [2, 1.9], [-.5, -1.6]].map(([x, z]) => [bola(.45), '#fff', [x, 2.6 + 2.2 * Math.sqrt(Math.max(0, 1 - (x * x + z * z) / 9)), z], [0, 0, 0], [1, .4, 1]]), [kotakB(.95, 1.6, .2, .1), '#8a5a34', [0, .8, 1.55], [-.08, 0, 0]], [bola(.3), '#ffe28a', [-1.05, 1.8, 1.15]], [bola(.3), '#ffe28a', [1.05, 1.8, 1.15]]],
    menara: () => [...Array.from({ length: 6 }, (_, i) => [tabung(1.25 - i * .12, 1.35 - i * .12, 1.3, 20), i % 2 ? '#f7f7fa' : w, [0, .65 + i * 1.3, 0]]), [tabung(1.2, .7, .4), w, [0, 8, 0]], [bola(.7), '#ffe28a', [0, 8.7, 0]], [kerucut(1, 1), w, [0, 9.7, 0]]],
    istana: () => [[kotakB(5, 2.6, 4, .1), '#fdfdff', [0, 1.3, 0]], ...[[-2.4, -1.9], [2.4, -1.9], [-2.4, 1.9], [2.4, 1.9]].flatMap(([x, z]) => [[tabung(.75, .85, 4.4), '#eef1fa', [x, 2.2, z]], [kerucut(1.05, 1.7), w, [x, 5.2, z]]]), [kotakB(2.2, 3, 2, .1), '#eef1fa', [0, 3, 0]], [kerucut(1.7, 2, 4), w, [0, 5.4, 0], [0, PI / 4, 0]], [kotakB(1.1, 1.7, .3, .1), w, [0, .85, 2]], ...[-1.4, 1.4].map(x => [kotakB(.6, .8, .2, .05), '#7fdce6', [x, 1.5, 2]])],
    roket: () => [[putaran([[0, 0], [.9, .1], [1.1, 1.6], [1, 3.4], [.5, 4.8], [0, 5.4]]), '#f7f7fa', [0, .7, 0]], [putaran([[.78, 0], [.5, .8], [0, 1.35]]), w, [0, 4.85, 0]], ...[0, 1, 2].map(i => [kotakB(.18, 1.8, 1.3, .06), w, [Math.sin(i * 2.09) * 1.3, 1.1, Math.cos(i * 2.09) * 1.3], [0, i * 2.09, 0]]), [cincin(.42, .1), w, [0, 3.2, 1.02]], [bola(.38), '#7fdce6', [0, 3.2, .92], [0, 0, 0], [1, 1, .4]], [kerucut(.6, 1), '#ff8c2e', [0, .3, 0], [PI, 0, 0]]],
    jembatan: () => [...Array.from({ length: 13 }, (_, i) => { const a = i / 12 * PI; return [kotakB(2.4, .25, .95, .06), i % 2 ? w : '#f7f7fa', [0, Math.sin(a) * 2, -Math.cos(a) * 5], [-Math.cos(a) * .5, 0, 0]]; }), ...[-1.15, 1.15].map(x => [pipa([[x, .9, -5], [x, 2.6, -2.5], [x, 3.1, 0], [x, 2.6, 2.5], [x, .9, 5]], .1, 24, 6), '#8a5a34'])],
    bangku: () => [[kotakB(3, .25, 1, .08), w, [0, .8, 0]], [kotakB(3, .8, .2, .08), w, [0, 1.4, -.45], [-.15, 0, 0]], ...[-1.2, 1.2].map(x => [kotakB(.25, .8, .9, .06), '#4a3426', [x, .4, 0]])],
    kincir: () => [[tabung(.5, .9, 4.6), '#f7f7fa', [0, 2.3, 0]], [bola(.5), w, [0, 4.7, .5]], ...[0, 1, 2, 3].map(i => [kotakB(.55, 2.6, .1, .04), w, [Math.sin(i * H) * 1.5, 4.7 + Math.cos(i * H) * 1.5, .75], [0, .25, -i * H]])],
    robot: () => [[kotakB(1.5, 1.6, 1.1, .25), w, [0, 1.5, 0]], [kotakB(1.3, 1, 1, .25), '#f7f7fa', [0, 2.9, 0]], [bola(.16), '#19b5a5', [-.3, 2.95, .5]], [bola(.16), '#19b5a5', [.3, 2.95, .5]], [cincin(.2, .04, PI * .8), '#2a2735', [0, 2.7, .52], [0, 0, PI + .3]], [tabung(.05, .05, .5), '#2a2735', [0, 3.6, 0]], [bola(.15), '#ff8c2e', [0, 3.9, 0]], ...[-1, 1].flatMap(s => [[kapsul(.2, .7), '#f7f7fa', [s * 1, 1.5, 0], [0, 0, s * .3]], [kapsul(.25, .4), '#2a2735', [s * .4, .45, 0]]])],
    ayunan: () => [...[-1.8, 1.8].flatMap(x => [[tabung(.12, .12, 4.4), w, [x, 2, 1], [.3, 0, 0]], [tabung(.12, .12, 4.4), w, [x, 2, -1], [-.3, 0, 0]]]), [tabung(.12, .12, 3.8), w, [0, 4.05, 0], [0, 0, H]], ...[-.6, .6].map(x => [tabung(.04, .04, 3), '#8a5a34', [x, 2.5, 0]]), [kotakB(1.6, .15, .6, .05), '#ffd23f', [0, 1, 0]]],
    bunga: () => [[pipa([[0, 0, 0], [.2, 1.6, 0], [0, 3.2, 0]], .12, 14, 6), '#3f9e4d'], ...Array.from({ length: 9 }, (_, i) => [bola(.55), w, [Math.cos(i * .7) * .95, 3.3, Math.sin(i * .7) * .95], [0, -i * .7, .25], [1.1, .3, .6]]), [bola(.55), '#ffd23f', [0, 3.4, 0], [0, 0, 0], [1, .6, 1]], [helai(1.7, .9, .3), '#4fae55', [0, .6, 0], [-.5, .6, 0]], [helai(1.5, .8, .3), '#4fae55', [0, 1, 0], [-.5, 3.5, 0]]]
  }[k];
  return rupa(b(), { terima: true, b: { side: 2 } });
}
export function buatHolo(k) {
  const g = new T.Group(), m = (b) => new T.Mesh(gabung(b), new T.MeshStandardMaterial({ vertexColors: true, emissive: '#ffffff', emissiveIntensity: .08, roughness: .3, transparent: true, opacity: .93 }));
  if (k === 'dna') { const b = []; for (let i = 0; i < 26; i++) { const a = i * .42, y = (i - 13) * .19; b.push([bola(.13), '#e8467c', [Math.cos(a) * .8, y, Math.sin(a) * .8]], [bola(.13), '#5b3fa8', [-Math.cos(a) * .8, y, -Math.sin(a) * .8]], [tabung(.045, .045, 1.5, 6), ['#ffd23f', '#19b5a5', '#ff8c2e', '#2f7fe0'][i % 4], [0, y, 0], [0, -a, H]]); } g.add(m(b)); }
  else if (k === 'virus') { const b = [[bola(1, 24, 18), '#8e6bd6']]; for (let i = 0; i < 34; i++) { const y = 1 - i / 17, r = Math.sqrt(Math.max(0, 1 - y * y)), a = i * 2.4, n = V(Math.cos(a) * r, y, Math.sin(a) * r), q = new T.Euler().setFromQuaternion(new T.Quaternion().setFromUnitVectors(V(0, 1, 0), n)); b.push([tabung(.04, .04, .35, 6), '#ffd23f', n.clone().multiplyScalar(1.15).toArray(), [q.x, q.y, q.z]], [bola(.11), '#e8467c', n.clone().multiplyScalar(1.35).toArray()]); } g.add(m(b)); }
  else if (k === 'air') g.add(m([[bola(.75, 24, 18), '#e8303a'], ...[-1, 1].map(s => [bola(.45, 20, 14), '#f7f7fa', [s * .79 * .98, -.61 * .98, 0]])]));
  else if (k === 'atom') { const b = [[bola(.22), '#e5383b', [.12, 0, 0]], [bola(.22), '#9aa3b5', [-.12, .1, .05]], [bola(.22), '#e5383b', [0, -.12, .14]], [bola(.22), '#9aa3b5', [0, .02, -.18]]]; for (let i = 0; i < 3; i++) b.push([cincin(1.4, .018), '#7fdce6', [0, 0, 0], [i * 1.05 + .4, i * .8, 0]]); g.add(m(b)); const e = [0, 1, 2].map(i => { const o = new T.Group(), s = new T.Mesh(bola(.11), nyala('#bff6ff')); s.position.x = 1.4; const p = new T.Group(); p.add(s); o.add(p); o.rotation.set(i * 1.05 + .4, i * .8, 0); g.add(o); return p; }); g.userData.tik = (dt, t) => e.forEach((p, i) => p.rotation.z = t * (2 + i * .6)); }
  else if (k === 'sel') g.add(m([[bola(.42), '#7a4bd0', [.3, .1, 0]], ...Array.from({ length: 5 }, (_, i) => [bola(.2), '#ff8c2e', [Math.cos(i * 1.26) * .95, Math.sin(i * 2) * .5, Math.sin(i * 1.26) * .95], [i, i, 0], [1.6, .8, .8]])]), new T.Mesh(gabung([[bola(1.5, 28, 20), '#fff']]), selaput('#8fd0ff', { op: .14, tepi: 2 })));
  else if (k === 'bintang') { g.add(new T.Mesh(bola(1, 28, 20), nyala('#ffd23f')), new T.Mesh(gabung([[bola(1.3, 24, 18), '#fff']]), selaput('#ff8c2e', { op: .05, tepi: 1.2, pijar: .8 }))); g.add(m(Array.from({ length: 12 }, (_, i) => [bola(.1), ['#f7f7fa', '#4a4458', '#e8303a', '#3b6fe0'][i % 4], [Math.cos(i * .52) * 1.9, Math.sin(i * 1.7) * .4, Math.sin(i * .52) * 1.9]]))); }
  else if (k === 'tatasurya') { g.add(new T.Mesh(bola(.45), nyala('#ffd23f'))); const w = ['#b7a99a', '#f0c987', '#2f7fe0', '#e5533b', '#e0b07c', '#e8d49a', '#9fe0e6', '#4668e0'], r = [.06, .1, .1, .08, .22, .19, .14, .14]; const e = w.map((c, i) => { const p = new T.Group(), s = m([[bola(r[i]), c, [.75 + i * .24, 0, 0]], i === 5 && [cincin(.3, .025), '#d9c48c', [.75 + i * .24, 0, 0], [H - .4, 0, 0]]]); p.add(s); g.add(p, m([[cincin(.75 + i * .24, .006, 7, 48), '#cfd8ff', [0, 0, 0], [H, 0, 0]]])); return p; }); g.userData.tik = (dt, t) => e.forEach((p, i) => p.rotation.y = t * 1.6 / Math.pow(.75 + i * .4, 1.5) + i * 2); }
  return g;
}
