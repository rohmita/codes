import { T, Rakit, MAT, kanvas, acak, redam, jepit } from './geo.js';
import { W, polar, SEKTOR, tinggiTanah, pijakan, dorong, texCahaya } from './dunia.js';

const KULIT = ['#e8b48f', '#c98d66', '#a96f4c', '#f0c4a2'];
/* Manusia: badan, dua lengan, dua kaki. Menghadap +z. */
export function manusia(o = {}) {
  const { kulit = KULIT[0], baju = '#5B57D9', celana = '#2c2a5e', rambut = '#231a2e', gaya = 'pendek', aksen = '#fff', kerudung = '#FFC531', topi = null, tua = false, kacamata = false, jas = false, tas = false, skala = 1 } = o;
  const g = new T.Group(), dalam = new T.Group(); g.add(dalam);
  const b = new Rakit();
  const tb = new T.CylinderGeometry(.21, .29, .6, 14); tb.scale(1, 1, .82); b.geo(tb, baju, 0, .98, 0);
  b.kotak(.44, .07, .39, aksen, 0, .73, 0).tabung(.1, .12, .12, kulit, 0, 1.31, 0, 0, 0, 0, false, 10);
  if (jas) b.kotak(.09, .5, .02, '#dfe7ff', 0, .98, .235);
  if (tas) { b.kotak(.36, .42, .17, aksen, 0, 1.02, -.28).kotak(.26, .16, .06, baju, 0, .95, -.39).kotak(.06, .46, .04, aksen, -.15, 1.03, .22).kotak(.06, .46, .04, aksen, .15, 1.03, .22); }
  const ky = 1.6; b.bola(.29, kulit, 0, ky, 0, 1, .98, .94, false, 20);
  for (const s of [-1, 1]) { b.bola(.043, '#1d1838', s * .105, ky + .015, .254, 1, 1.45, .55, false, 10).bola(.014, '#fff', s * .105 + .014, ky + .045, .279, 1, 1, .6, true, 6).bola(.04, '#ff9c8f', s * .175, ky - .075, .222, 1, .6, .4, false, 8); if (gaya !== 'hijab') b.bola(.055, kulit, s * .285, ky - .01, 0, .6, 1, 1, false, 8); }
  b.cincin(.062, .011, '#8f3a3a', 0, ky - .075, .262, 0, 0, Math.PI, false, Math.PI, 12);
  if (kacamata) { for (const s of [-1, 1]) b.cincin(.078, .012, '#2b2850', s * .105, ky + .015, .285, 0, 0, 0, false, Math.PI * 2, 16); b.kotak(.06, .014, .01, '#2b2850', 0, ky + .02, .295); }
  const rb = tua ? '#dcd8e8' : rambut, tempurung = (r, th, y = 0, z = -.02) => { const q = new T.SphereGeometry(r, 18, 10, 0, 6.283, 0, th); q.rotateX(-.34); b.geo(q, rb, 0, ky + y, z); };
  if (gaya === 'jabrik') { tempurung(.315, 1.35, .01); for (let i = 0; i < 9; i++) { const a = -1.2 + i * .3; b.kerucut(.085, .2, rb, Math.sin(a) * .21, ky + .27 + (i % 2) * .03, .06 - Math.abs(a) * .06, 0, .5, -a * .7, false, 6); } }
  else if (gaya === 'pendek') tempurung(.315, 1.4, .012);
  else if (gaya === 'keriting') { for (let i = 0; i < 22; i++) { const a = i * 2.4, y = i / 22; b.bola(.105, rb, Math.cos(a) * .25 * Math.sqrt(1 - y * y * .8), ky + .1 + y * .2, Math.sin(a) * .22 * Math.sqrt(1 - y * y * .8) - .06, 1, 1, 1, false, 7); } }
  else if (gaya === 'panjang') { tempurung(.318, 1.45, .012); const q = new T.CylinderGeometry(.27, .3, .5, 14, 1, false, Math.PI * .55, Math.PI * .9); b.geo(q, rb, 0, ky - .2, -.03).bola(.27, rb, 0, ky - .4, -.09, 1, .6, .6); }
  else if (gaya === 'cepol') { tempurung(.318, 1.4, .012); b.bola(.13, rb, 0, ky + .27, -.17); }
  else if (gaya === 'hijab') { const q = new T.SphereGeometry(.335, 22, 16, 0, 6.283, 0, 2.5), p = q.attributes.position; for (let i = 0; i < p.count; i++) if (p.getZ(i) > .16 && Math.hypot(p.getX(i) / .92, p.getY(i) + .015) < .225) p.setZ(i, .1); q.computeVertexNormals(); b.geo(q, kerudung, 0, ky, -.025).cincin(.222, .034, kerudung, 0, ky - .012, .175, 0, 0, 0, false, Math.PI * 2, 24); const k = new T.CylinderGeometry(.2, .37, .36, 18); k.scale(1, 1, .86); b.geo(k, kerudung, 0, 1.21, 0); }
  if (topi === 'helm') b.geo(new T.SphereGeometry(.35, 18, 8, 0, 6.283, 0, 1.45), aksen, 0, ky + .06, -.01).tabung(.38, .38, .03, aksen, 0, ky + .1, .05);
  if (topi === 'kapten') b.tabung(.34, .29, .15, '#fff', 0, ky + .27, 0).tabung(.3, .3, .07, '#1f3f8a', 0, ky + .19, 0).kotak(.32, .03, .16, '#1f3f8a', 0, ky + .17, .28);
  if (topi === 'caping') b.kerucut(.58, .3, '#e9cf94', 0, ky + .32, 0, 0, 0, 0, false, 22);
  if (topi === 'peci') b.tabung(.27, .29, .17, '#1c1a35', 0, ky + .26, -.02);
  if (topi === 'goggle') { b.cincin(.305, .035, aksen, 0, ky + .13, -.01, 0, Math.PI / 2 - .2); for (const s of [-1, 1]) b.tabung(.075, .075, .07, '#17E0E8', s * .095, ky + .21, .265, 0, Math.PI / 2 - .35).cincin(.08, .018, '#2b2850', s * .095, ky + .22, .3, 0, -.35); }
  dalam.add(b.jadi());
  const lengan = s => { const p = new T.Group(); p.position.set(s * .275, 1.2, 0); p.add(new Rakit().bola(.095, baju, 0, 0, 0, 1, 1, 1, false, 10).tabung(.08, .065, .34, baju, 0, -.17, 0, 0, 0, 0, false, 10).tabung(.058, .052, .18, jas || gaya === 'hijab' ? baju : kulit, 0, -.4, 0, 0, 0, 0, false, 8).bola(.07, kulit, 0, -.52, 0, 1, 1, 1, false, 8).jadi()); dalam.add(p); return p; };
  const kaki = s => { const p = new T.Group(); p.position.set(s * .115, .72, 0); p.add(new Rakit().tabung(.105, .08, .6, celana, 0, -.3, 0, 0, 0, 0, false, 10).kotak(.15, .11, .27, '#fff', 0, -.655, .04).kotak(.155, .035, .28, aksen, 0, -.695, .04).jadi()); dalam.add(p); return p; };
  const LA = lengan(-1), RA = lengan(1), LK = kaki(-1), RK = kaki(1); g.scale.setScalar(skala);
  const st = { g, dalam, fase: Math.random() * 6, tari: 0, lambai: 0, duduk: false, melayang: false, skala,
    gerak(dt, laju) {
      st.fase += dt * (laju > .2 ? 3.4 + laju * 1.15 : 1.6); const k = Math.min(1, laju / 5), s = Math.sin(st.fase);
      let la, ra, lk, rk, za = .1, y = 0, rx = Math.min(.16, laju * .014), ry = 0;
      if (laju > .2) { lk = s * (.45 + k * .5); rk = -lk; la = -lk * .85; ra = lk * .85; y = Math.abs(Math.cos(st.fase)) * .05 * k; } else { lk = rk = 0; la = Math.sin(st.fase) * .04; ra = -la; y = Math.sin(st.fase) * .008; }
      if (st.melayang) { lk = .35 + s * .06; rk = .1 - s * .06; la = .3; ra = .3; za = .55; rx = .25; }
      if (st.duduk) { lk = rk = -1.45; la = ra = -.95; y = -.28; rx = 0; za = .05; }
      if (st.lambai > 0) { st.lambai -= dt; ra = -2.7; za = .15; RA.rotation.z = Math.sin(st.lambai * 14) * .35 + .25; }
      if (st.tari > 0) { st.tari -= dt; const q = st.tari * 7; la = -1.6 + Math.sin(q) * 1.1; ra = -1.6 - Math.sin(q) * 1.1; lk = Math.max(0, Math.sin(q)) * -.6; rk = Math.max(0, -Math.sin(q)) * -.6; y = Math.abs(Math.sin(q)) * .12; ry = Math.sin(q * .5) * .5; }
      const a = 1 - Math.exp(-14 * dt); LA.rotation.x += (la - LA.rotation.x) * a; RA.rotation.x += (ra - RA.rotation.x) * a; LK.rotation.x += (lk - LK.rotation.x) * a; RK.rotation.x += (rk - RK.rotation.x) * a;
      LA.rotation.z += (-za - LA.rotation.z) * a; if (st.lambai <= 0) RA.rotation.z += (za - RA.rotation.z) * a; dalam.position.y += (y - dalam.position.y) * a; dalam.rotation.x += (rx - dalam.rotation.x) * a; dalam.rotation.y += (ry - dalam.rotation.y) * a;
    } };
  return st;
}
export const GAYA = {
  raka: { kulit: '#d59b73', baju: '#F0484E', celana: '#2c2a5e', gaya: 'jabrik', aksen: '#FFC531', topi: 'goggle', tas: true },
  dina: { kulit: '#e2ab84', baju: '#5B57D9', celana: '#2c2a5e', gaya: 'hijab', kerudung: '#FFC531', aksen: '#F25CA2', tas: true },
};

/* ---------- Zetta 2.0 dan Gema ---------- */
export function robot({ warna = '#FF8A3D', cahaya = '#7df3ff', kecil = false } = {}) {
  const g = new T.Group(), d = new T.Group(); g.add(d);
  const c = kanvas(256, 160, () => { }), x = c.getContext('2d'), tex = new T.CanvasTexture(c); tex.colorSpace = T.SRGBColorSpace;
  let cat = warna, badan;
  const bentuk = () => { if (badan) { d.remove(badan); badan.children.forEach(m => m.geometry.dispose()); }
    const r = new Rakit(); r.bola(.44, '#ffffff', 0, .3, 0, 1.12, .9, 1, false, 26).bola(.27, '#ffffff', 0, -.26, 0, 1, 1.12, .95, false, 20).cincin(.22, .035, cat, 0, -.06, 0, 0, Math.PI / 2);
    for (const s of [-1, 1]) r.tabung(.15, .15, .12, cat, s * .49, .3, 0, 0, 0, Math.PI / 2, false, 18).tabung(.07, .07, .14, cahaya, s * .5, .3, 0, 0, 0, Math.PI / 2, true, 14);
    if (kecil) r.kerucut(.1, .32, cat, -.2, .78, 0, 0, 0, .3).kerucut(.1, .32, cat, .2, .78, 0, 0, 0, -.3); else r.tabung(.018, .024, .3, cat, 0, .82, 0).bola(.075, cahaya, 0, 1, 0, 1, 1, 1, true, 12);
    r.bola(.09, cahaya, 0, -.6, 0, 1, .5, 1, true, 12); badan = r.jadi(); d.add(badan); };
  bentuk();
  const vis = new T.SphereGeometry(.452, 28, 16, Math.PI * .5 - .92, 1.84, 1.02, 1.05); vis.scale(1.12, .9, 1); const uv = vis.attributes.uv; const layar = new T.Mesh(vis, new T.MeshBasicMaterial({ map: tex })); layar.position.y = .3; layar.scale.setScalar(1.008); d.add(layar);
  const cin = new Rakit().cincin(.72, .028, cat, 0, 0, 0, 0, Math.PI / 2).bola(.06, cahaya, .72, 0, 0, 1, 1, 1, true, 10).bola(.06, cahaya, -.72, 0, 0, 1, 1, 1, true, 10).jadi(); cin.position.y = -.1; cin.rotation.z = .16; d.add(cin);
  const tg = [-1, 1].map(s => { const m = new Rakit().bola(.1, '#fff', 0, 0, 0, 1, 1, 1, false, 12).cincin(.1, .02, cat, 0, 0, 0, 0, Math.PI / 2).jadi(); m.position.set(s * .62, -.12, .1); d.add(m); return m; });
  const cahayaB = new T.Sprite(new T.SpriteMaterial({ map: texCahaya(), color: cahaya, transparent: true, opacity: .55, blending: T.AdditiveBlending, depthWrite: false })); cahayaB.position.y = -.68; cahayaB.scale.set(.8, .5, 1); d.add(cahayaB);
  let raut = '', kedip = 2, kd = 0, terakhir = '';
  const lukis = () => { const mulut = st.bicara > 0 ? Math.floor(performance.now() / 110) % 3 : -1, k = raut + (kd > 0) + mulut; if (k === terakhir) return; terakhir = k;
    x.fillStyle = '#17143c'; x.fillRect(0, 0, 256, 160); x.fillStyle = x.strokeStyle = cahaya; x.lineWidth = 11; x.lineCap = 'round'; x.shadowColor = cahaya; x.shadowBlur = 12;
    for (const s of [-1, 1]) { const X = 128 + s * 46, Y = 66; x.beginPath(); if (kd > 0 && raut !== 'senang') { x.moveTo(X - 15, Y); x.lineTo(X + 15, Y); x.stroke(); } else if (raut === 'senang') { x.arc(X, Y + 9, 17, Math.PI * 1.08, Math.PI * 1.92); x.stroke(); } else if (raut === 'pikir') { x.arc(X, Y - (s > 0 ? 6 : 0), 13, 0, 7); x.stroke(); } else if (raut === 'sedih') { x.roundRect(X - 12, Y - 12, 24, 30, 12); x.fill(); x.beginPath(); x.moveTo(X - s * 18, Y - 30); x.lineTo(X + s * 14, Y - 20); x.stroke(); } else if (raut === 'kaget') { x.arc(X, Y, 20, 0, 7); x.fill(); } else { x.roundRect(X - 13, Y - 21, 26, 42, 13); x.fill(); } }
    x.lineWidth = 8; x.beginPath(); if (mulut >= 0) { x.ellipse(128, 118, 14, 4 + mulut * 5, 0, 0, 7); x.fill(); } else if (raut === 'sedih') { x.arc(128, 132, 15, Math.PI * 1.15, Math.PI * 1.85); x.stroke(); } else if (raut === 'pikir') { x.moveTo(114, 120); x.lineTo(142, 116); x.stroke(); } else { x.arc(128, 104, 20, Math.PI * .18, Math.PI * .82); x.stroke(); }
    x.shadowBlur = 0; tex.needsUpdate = true; };
  const st = { g, d, kanvas: c, bicara: 0, joget: 0, raut: '', set(r, lama = 3) { raut = r; st.lama = lama; }, cat(w) { cat = w; bentuk(); },
    update(dt, t) { kedip -= dt; if (kedip < 0) { kd = .13; kedip = 2 + Math.random() * 3; } kd -= dt; if (st.lama > 0) { st.lama -= dt; if (st.lama <= 0) raut = ''; } st.bicara -= dt; lukis(); d.position.y = Math.sin(t * 2.1) * .07; cin.rotation.y += dt * (raut === 'pikir' ? 7 : 1.4); cin.rotation.z = .16 + Math.sin(t) * .06; tg.forEach((m, i) => { const s = i ? 1 : -1; m.position.y = -.12 + Math.sin(t * 2.4 + i) * .05 + (st.joget > 0 ? Math.sin(t * 9 + i * 3) * .3 : 0); m.position.x = s * (.62 + (st.bicara > 0 ? Math.sin(t * 7) * .04 : 0)); }); if (st.joget > 0) { st.joget -= dt; d.rotation.y = Math.sin(t * 7) * .6; } else d.rotation.y *= .9; } };
  if (kecil) g.scale.setScalar(.72); lukis(); return st;
}

/* ---------- kendaraan (menghadap +z) ---------- */
export const KENDARAAN = {
  motor: { nama: 'Motor Angin', maks: 27, acc: 15, belok: 2.3, layang: .45, duduk: [0, .62, -.1], miring: .5, r: 1.1, warna: '#F0484E' },
  mobil: { nama: 'Mobil Listrik', maks: 24, acc: 11, belok: 1.8, layang: 0, duduk: [-.42, .42, .1], miring: .06, r: 1.6, warna: '#17B8C4' },
  kapsul: { nama: 'Kapsul Terbang', maks: 25, acc: 11, belok: 1.6, layang: .6, duduk: [0, .5, .1], miring: .28, r: 1.6, terbang: true, warna: '#8B62E8' },
  perahu: { nama: 'Perahu Sayap', maks: 26, acc: 10, belok: 1.5, layang: .2, duduk: [0, .5, -.3], miring: .22, r: 1.6, air: true, warna: '#2F9BFF' },
  papan: { nama: 'Papan Melayang', maks: 17, acc: 14, belok: 3, layang: .35, duduk: null, miring: .45, r: .6, warna: '#FFC531' },
};
export function modelKendaraan(jenis, warna = KENDARAAN[jenis].warna) {
  const r = new Rakit(), n = '#2b2850'; let kaca;
  if (jenis === 'motor') { const b = new T.CapsuleGeometry(.24, 1.5, 6, 14); b.rotateX(Math.PI / 2); b.scale(1, 1.15, 1); r.geo(b, warna, 0, .45, 0).kotak(.36, .14, .8, n, 0, .74, -.35).kotak(.5, .32, .12, '#fff', 0, .75, .8, 0, -.5).kotak(.75, .06, .06, n, 0, 1, .5); for (const z of [-1.05, 1.05]) r.cincin(.42, .1, '#fff', 0, .28, z, 0, Math.PI / 2).tabung(.34, .34, .05, '#7df3ff', 0, .24, z, 0, 0, 0, true, 20); r.kotak(.22, .1, .05, '#fff6c9', 0, .72, 1.02, 0, 0, 0, true).kotak(.26, .07, .05, '#ff5d73', 0, .55, -1.06, 0, 0, 0, true); }
  if (jenis === 'mobil') { const s = new T.Shape(); s.moveTo(-2, .3); s.lineTo(2, .3); s.quadraticCurveTo(2.15, .85, 1.5, .95); s.quadraticCurveTo(-1.6, 1.15, -2, .9); s.closePath(); const b = new T.ExtrudeGeometry(s, { depth: 1.5, bevelEnabled: true, bevelSize: .1, bevelThickness: .12, bevelSegments: 3 }); b.translate(0, 0, -.75); b.rotateY(-Math.PI / 2); r.geo(b, warna).kotak(1.5, .12, .1, '#fff6c9', 0, .72, 2.02, 0, 0, 0, true).kotak(1.5, .1, .1, '#ff5d73', 0, .78, -2.05, 0, 0, 0, true).kotak(1.2, .16, 1.6, n, 0, .92, 0).kotak(.5, .5, .16, '#fff', -.42, 1.1, -.5, 0, -.15).kotak(.5, .5, .16, '#fff', .42, 1.1, -.5, 0, -.15); for (const x of [-.86, .86]) for (const z of [-1.25, 1.3]) r.tabung(.36, .36, .24, n, x, .36, z, 0, 0, Math.PI / 2, false, 18).tabung(.18, .18, .26, '#fff', x, .36, z, 0, 0, Math.PI / 2, false, 12); kaca = new T.SphereGeometry(.85, 18, 10, 0, 6.283, 0, 1.5); kaca.scale(.95, .95, 1.6); kaca.translate(0, .95, -.1); }
  if (jenis === 'kapsul') { r.bola(1.15, warna, 0, .55, 0, 1, .5, 1.25, false, 22).cincin(1.62, .13, '#fff', 0, .55, 0, 0, Math.PI / 2).tabung(1.5, 1.5, .03, '#c9b6ff', 0, .5, 0, 0, 0, 0, true, 28).kotak(.5, .5, .14, '#fff', 0, 1, -.42); for (const s of [-1, 1]) r.kotak(1.1, .08, .7, warna, s * 1.9, .6, -.5, s * .3, 0, s * .2).bola(.12, '#7df3ff', s * 2.4, .72, -.6, 1, 1, 1, true, 8); kaca = new T.SphereGeometry(.98, 20, 12, 0, 6.283, 0, 1.6); kaca.scale(1, 1.05, 1.15); kaca.translate(0, .72, 0); }
  if (jenis === 'perahu') { const s = new T.Shape(); s.moveTo(-.9, -2); s.lineTo(.9, -2); s.quadraticCurveTo(1.15, .8, 0, 2.7); s.quadraticCurveTo(-1.15, .8, -.9, -2); const b = new T.ExtrudeGeometry(s, { depth: .5, bevelEnabled: true, bevelSize: .12, bevelThickness: .1, bevelSegments: 2 }); b.rotateX(Math.PI / 2); r.geo(b, warna, 0, .6, 0).kotak(1.3, .1, 2.6, '#fff', 0, .66, -.4).kotak(.9, .4, .2, '#fff', 0, .9, -1).kotak(1.1, .5, .08, '#fff', 0, 1, .9, 0, -.5); for (const z of [-1.4, 1]) r.kotak(2.8, .06, .4, '#fff', 0, -.35, z).kotak(.1, .7, .3, '#fff', -.7, 0, z).kotak(.1, .7, .3, '#fff', .7, 0, z); }
  if (jenis === 'papan') { const b = new T.CapsuleGeometry(.24, 1.1, 6, 14); b.rotateX(Math.PI / 2); b.scale(1.2, .25, 1); r.geo(b, warna, 0, .1, 0).kotak(.2, .02, 1, '#fff', 0, .17, 0).tabung(.2, .2, .03, '#7df3ff', 0, .02, .45, 0, 0, 0, true).tabung(.2, .2, .03, '#7df3ff', 0, .02, -.45, 0, 0, 0, true); }
  const g = new T.Group(), d = r.jadi(); if (kaca) d.add(new T.Mesh(kaca, MAT.kaca)); g.add(d); g.userData.d = d; return g;
}

/* ---------- lalu lintas & orang lewat ---------- */
export const RAMAI = { mobil: [], udara: null, orang: [], kereta: null };
export function bangunRamai(rendah) {
  const wr = SEKTOR.map(s => s.warna);
  const jalur = [[43.2, -1, 4], [48.8, 1, 4], [115, -1, 8], [121, 1, 8], [177, -1, 10], [183, 1, 10]]; // lajur kiri, seperti di Indonesia
  for (const [R, s, n] of jalur) for (let i = 0; i < (rendah ? n >> 1 : n); i++) { const m = modelKendaraan('mobil', wr[(i * 3 + n + (s > 0 ? 1 : 0)) % 8]); W.scene.add(m); RAMAI.mobil.push({ m, R, s, th: i / n * 6.283 + R, v: 7 + (i % 3) * 1.5, vn: 0 }); }
  const g = new Rakit().bola(1, '#fff', 0, 0, 0, 1, .6, 1.8, false, 10).cincin(1.3, .12, '#fff', 0, 0, 0, 0, Math.PI / 2, 0, false, 6.283, 16).bersih().p; const N = 46, im = new T.InstancedMesh(g, MAT.warna, N); im.frustumCulled = false; for (let i = 0; i < N; i++) im.setColorAt(i, new T.Color(wr[i % 8])); W.scene.add(im);
  RAMAI.udara = { im, d: Array.from({ length: N }, (_, i) => ({ R: [100, 148, 206][i % 3] + (i % 2) * 4, y: [44, 52, 38][i % 3] + (i % 5) * 1.2, th: i * 1.7, v: (i % 2 ? 1 : -1) * (15 + i % 7) })) };
  const q = acak(31), G = ['pendek', 'hijab', 'keriting', 'panjang', 'cepol', 'hijab', 'jabrik', 'pendek'];
  for (let i = 0; i < (rendah ? 9 : 18); i++) { const m = manusia({ kulit: KULIT[i % 4], baju: wr[(i * 5) % 8], celana: ['#2c2a5e', '#5a4a7a', '#33507a'][i % 3], gaya: G[i % 8], kerudung: wr[(i * 3 + 2) % 8], rambut: ['#231a2e', '#4a2c2a', '#1b1b2a'][i % 3], skala: .82 + q() * .22 }); W.scene.add(m.g); RAMAI.orang.push({ m, R: [55, 87, 110, 126.6, 172, 188][i % 6], th: q() * 6.283, s: i % 2 ? 1 : -1, v: 1.2 + q() * .7 }); }
}
const M = new T.Matrix4(), E = new T.Vector3(1, 1, 1), Q = new T.Quaternion(), UP = new T.Vector3(0, 1, 0), V = new T.Vector3();
export function perbaruiRamai(dt, p, rintang) {
  for (const c of RAMAI.mobil) { const a = c.th + c.s * 9 / c.R; let stop = false; const ax = Math.cos(a) * c.R, az = Math.sin(a) * c.R; if (Math.hypot(ax - p.x, az - p.z) < 7 && p.y < 4) stop = true; for (const o of RAMAI.mobil) if (o !== c && o.R === c.R) { let d = (o.th - c.th) * c.s % 6.283; if (d < 0) d += 6.283; if (d * c.R < 9) stop = true; }
    c.vn = redam(c.vn, stop ? 0 : c.v, stop ? 5 : 1.2, dt); c.th = (c.th + c.s * c.vn / c.R * dt) % 6.283; const x = Math.cos(c.th) * c.R, z = Math.sin(c.th) * c.R; c.m.position.set(x, .02, z); c.m.rotation.y = Math.atan2(-Math.sin(c.th) * c.s, Math.cos(c.th) * c.s); }
  const u = RAMAI.udara; u.d.forEach((d, i) => { d.th += d.v / d.R * dt; V.set(Math.cos(d.th) * d.R, d.y + Math.sin(d.th * 5) * 1.5, Math.sin(d.th) * d.R); Q.setFromAxisAngle(UP, Math.atan2(-Math.sin(d.th) * Math.sign(d.v), Math.cos(d.th) * Math.sign(d.v))); M.compose(V, Q, E); u.im.setMatrixAt(i, M); }); u.im.instanceMatrix.needsUpdate = true;
  for (const o of RAMAI.orang) { const x = Math.cos(o.th) * o.R, z = Math.sin(o.th) * o.R, dk = Math.hypot(x - p.x, z - p.z), diam = dk < 2.4 || o.m.tari > 0; const v = diam ? 0 : o.v; if (dk < 3.5 && !o.sapa) { o.sapa = true; o.m.lambai = 1.4; } if (dk > 14) o.sapa = false; o.th += o.s * v / o.R * dt; const lompat = Math.abs(Math.sin(o.th * 4)) * o.R / 4 < 5 && o.R > 60 && o.R < 111; o.m.g.position.set(x, lompat ? pijakan(x, z, 1.5) : 0.05, z); if (dk < 90) { if (diam && dk < 5) o.m.g.rotation.y = Math.atan2(p.x - x, p.z - z); else o.m.g.rotation.y = Math.atan2(-Math.sin(o.th) * o.s, Math.cos(o.th) * o.s); o.m.gerak(dt, v); } o.m.g.visible = dk < 170; }
  const k = RAMAI.kereta; if (k) { k.t += dt; k.v = redam(k.v, k.henti > 0 ? 0 : 24, .8, dt); if (k.henti > 0) k.henti -= dt; k.th += k.v / 189.4 * dt; k.g.forEach((m, i) => { const a = k.th - i * 9.6 / 189.4; m.position.set(Math.cos(a) * 189.4, 9 + Math.sin(k.t * 2 + i) * .05, Math.sin(a) * 189.4); m.rotation.y = -a; }); }
}
export function gerbong(depan) { const r = new Rakit(), b = new T.CapsuleGeometry(1.5, depan ? 6.6 : 6, 8, 20); b.rotateX(Math.PI / 2); b.scale(1, .95, 1); r.geo(b, '#ffffff', 0, 1.3, 0).kotak(3.06, .3, 8, '#F25CA2', 0, .95, 0).kotak(2.4, .5, 7, '#2b2850', 0, -.15, 0); for (let i = 0; i < 5; i++) for (const s of [-1, 1]) r.kotak(.06, .85, 1.05, '#7fb2e8', s * 1.47, 1.75, -2.6 + i * 1.3); if (depan) r.kotak(1.4, .12, .1, '#fff6c9', 0, 1, 4.75, 0, 0, 0, true); return r.jadi(); }
export function nyalakanKereta() { if (RAMAI.kereta) return; const g = [0, 1, 2].map(i => { const m = gerbong(!i); W.scene.add(m); return m; }); RAMAI.kereta = { g, th: Math.PI, v: 0, t: 0, henti: 3 }; }

/* ---------- kawanan drone: menulis dan menggambar di langit ---------- */
const ND = 520;
export const DRONE = { hidup: 0 };
export function bangunDrone() {
  const g = new T.BufferGeometry(); DRONE.p = new Float32Array(ND * 3); DRONE.c = new Float32Array(ND * 3).fill(1); DRONE.t = new Float32Array(ND * 3);
  g.setAttribute('position', new T.BufferAttribute(DRONE.p, 3)); g.setAttribute('color', new T.BufferAttribute(DRONE.c, 3));
  DRONE.m = new T.Points(g, new T.PointsMaterial({ size: 1.5, map: new T.CanvasTexture(kanvas(64, 64, g => { const q = g.createRadialGradient(32, 32, 0, 32, 32, 31); q.addColorStop(0, '#fff'); q.addColorStop(.42, '#fff'); q.addColorStop(.55, 'rgba(255,255,255,.4)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, 64, 64); })), vertexColors: true, transparent: true, depthWrite: false, fog: false, toneMapped: false })); DRONE.m.frustumCulled = false; DRONE.m.visible = false; DRONE.m.renderOrder = 5; W.scene.add(DRONE.m);
}
const titikTeks = t => { const w = 480, h = t.includes('\n') ? 180 : 100; const c = kanvas(w, h, g => { g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; const L = t.split('\n'); let f = 76; do { f -= 2; g.font = `800 ${f}px Unbounded, sans-serif`; } while (f > 14 && Math.max(...L.map(l => g.measureText(l).width)) > w - 16); L.forEach((l, i) => g.fillText(l, w / 2, h / 2 + (i - (L.length - 1) / 2) * f * 1.1)); }); const d = c.getContext('2d').getImageData(0, 0, w, h).data, p = []; for (let y = 0; y < h; y += 2) for (let x = 0; x < w; x += 2) if (d[(y * w + x) * 4 + 3] > 140) p.push([(x - w / 2) * .16, -(y - h / 2) * .16, 0]); return p; };
const BENTUK = {
  hati: () => Array.from({ length: ND }, (_, i) => { const t = i / ND * 6.283, k = i % 2 ? 1 : .72; return [16 * Math.sin(t) ** 3 * k, (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) * k, 0]; }),
  bintang: () => Array.from({ length: ND }, (_, i) => { const u = i / ND * 10, k = Math.floor(u), f = u - k, P = n => { const a = n / 10 * 6.283 + Math.PI / 2, r = n % 2 ? 6.5 : 16; return [Math.cos(a) * r, Math.sin(a) * r]; }, a = P(k), b = P(k + 1), s = i % 3 ? 1 : .62; return [(a[0] + (b[0] - a[0]) * f) * s, (a[1] + (b[1] - a[1]) * f) * s, 0]; }),
  kubus: () => Array.from({ length: ND }, (_, i) => { const e = i % 12, u = (i / ND * 43.33) % 1 * 2 - 1, s = [[u, 1, 1], [u, -1, 1], [u, 1, -1], [u, -1, -1], [1, u, 1], [-1, u, 1], [1, u, -1], [-1, u, -1], [1, 1, u], [-1, 1, u], [1, -1, u], [-1, -1, u]][e]; return s.map(v => v * 10); }),
  dna: () => Array.from({ length: ND }, (_, i) => { const y = i / ND * 36 - 18, k = i % 5; const a = y * .42; if (k < 4) { const s = k % 2 ? Math.PI : 0; return [Math.cos(a + s) * 7, y, Math.sin(a + s) * 7]; } const f = ((i * .37) % 1) * 2 - 1, yy = Math.round(y / 2) * 2, b = yy * .42; return [Math.cos(b) * 7 * f, yy, Math.sin(b) * 7 * f]; }),
  bola: () => Array.from({ length: ND }, (_, i) => { const y = 1 - i / ND * 2, r = Math.sqrt(1 - y * y), a = i * 2.39996; return [Math.cos(a) * r * 13, y * 13, Math.sin(a) * r * 13]; }),
  spiral: () => Array.from({ length: ND }, (_, i) => { const a = i / ND * 25, r = a * .62; return [Math.cos(a) * r, Math.sin(a) * r, 0]; }),
  ikan: () => Array.from({ length: ND }, (_, i) => { const t = i / ND * 6.283; return [16 * Math.cos(t) - 8 * Math.sin(t) ** 2 / Math.SQRT2 * 1.4, 14 * Math.cos(t) * Math.sin(t), 0]; }),
};
export const BENTUK_DRONE = Object.keys(BENTUK);
export function formasi(apa, teks, warna, asal, arah) {
  let p = apa === 'teks' ? titikTeks(teks) : BENTUK[apa](); if (!p.length) return; if (apa === 'teks') { const s = p.length / ND; p = Array.from({ length: ND }, (_, i) => p[Math.floor(i * s) % p.length]); } // sebar merata
  const pu = new T.Vector3(asal.x + arah.x * 62, Math.max(asal.y + 30, 34), asal.z + arah.z * 62), ry = Math.atan2(-arah.x, -arah.z), c = Math.cos(ry), s = Math.sin(ry); const w = new T.Color();
  for (let i = 0; i < ND; i++) { const [x, y, z] = p[i]; DRONE.t[i * 3] = pu.x + x * c + z * s; DRONE.t[i * 3 + 1] = pu.y + y; DRONE.t[i * 3 + 2] = pu.z - x * s + z * c; if (!DRONE.m.visible) { DRONE.p[i * 3] = asal.x + (Math.random() - .5) * 60; DRONE.p[i * 3 + 1] = Math.random() * 6; DRONE.p[i * 3 + 2] = asal.z + (Math.random() - .5) * 60; } if (warna) w.set(warna); else w.setHSL((x + 40) / 90 % 1, 1, .62); DRONE.c[i * 3] = w.r; DRONE.c[i * 3 + 1] = w.g; DRONE.c[i * 3 + 2] = w.b; }
  DRONE.m.geometry.attributes.color.needsUpdate = true; DRONE.m.visible = true; DRONE.hidup = 38;
}
export function perbaruiDrone(dt) { if (!DRONE.m.visible) return; DRONE.hidup -= dt; const { p, t } = DRONE; const pergi = DRONE.hidup < 4; for (let i = 0; i < ND; i++) { const k = 1 - Math.exp(-(.9 + (i % 7) * .16) * dt); for (let a = 0; a < 3; a++) p[i * 3 + a] += (t[i * 3 + a] - p[i * 3 + a]) * k; if (pergi) t[i * 3 + 1] += dt * 60; } DRONE.m.geometry.attributes.position.needsUpdate = true; if (DRONE.hidup <= 0) DRONE.m.visible = false; }
