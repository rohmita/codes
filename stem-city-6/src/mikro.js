// Dunia skala sel (setetes air, dalam daun, akar dan tanah) dan skala atom.
import { T, G, U, S, V, acak, benih, clamp, lerp, damp, pilih, bola, kotak, kotakB, tabung, kapsul, kerucut, cincin, putaran, pipa, helai, bongkah, gabung, rupa, banyak, taruh, bahan, bahanWarna, bahanButir, selaput, nyala, kabutTitik, brown, pancar, tambahSekali, bebaskan } from './core.js';
import { buatAmeng, buatKlora, buatRhiza, buatMiko, buatOksi } from './model.js';
const PI = Math.PI, H = PI / 2;
const bolaPadat = (w, p, r) => w.padat.push({ t: 's', p: p.isVector3 ? p : V(...p), r });
const batang = (w, a, b, r) => w.padat.push({ t: 'k', a: V(...a), b: V(...b), r });
const batasBola = R => p => { const l = p.length(); if (l > R) p.multiplyScalar(R / l); };
const batasKotak = (x, y0, y1, z) => p => { p.set(clamp(p.x, -x, x), clamp(p.y, y0, y1), clamp(p.z, -z, z)); };

/* ===== setetes air kolam ===== */
export function buatTetes(w) {
  const g = w.grp, R = benih(31); w.batas = batasBola(78);
  g.add(new T.Mesh(gabung([[new T.SphereGeometry(86, 48, 32), '#fff']]), selaput('#5fd0e6', { op: .02, tepi: 1.1, side: T.BackSide, pijar: .35 })));
  // ganggang benang
  const b = []; for (let i = 0; i < 9; i++) { const a = R() * 7, r = 34 + R() * 34, x = Math.cos(a) * r, z = Math.sin(a) * r, p = []; for (let j = 0; j < 7; j++) p.push([x + Math.sin(j * .9 + i) * 5, -62 + j * 13 + R() * 4, z + Math.cos(j * .8 + i) * 5]); b.push([pipa(p, 1.5, 60, 9), '#4fbf63']); }
  g.add(new T.Mesh(gabung(b), selaput('#5fd070', { op: .3, tepi: 1.4 })));
  const isi = []; for (let i = 0; i < 9; i++) { const c = new T.CatmullRomCurve3(b[i][0].parameters.path.points); for (let j = 0; j < 26; j++) { const p = c.getPoint(j / 26); isi.push({ p: [p.x, p.y, p.z], s: .5 + R() * .4 }); } } g.add(banyak(bola(1, 8, 6), bahan('#2d9a45'), isi));
  // serpihan daun dan butir lumpur
  const s = []; for (let i = 0; i < 22; i++) { const p = V(acak(-1, 1), acak(-1, .6), acak(-1, 1)).normalize().multiplyScalar(30 + R() * 38), r = 1.6 + R() * 3.4; s.push([bongkah(r, i + 9, 1), ['#a8834f', '#8d6b43', '#c2a06a'][i % 3], p.toArray(), [i, i, i]]); bolaPadat(w, p, r); } g.add(rupa(s, { bayang: false }));
  w.debu = kabutTitik(900, 150, 150, 150, '#e9fff4', .5, .6); g.add(w.debu);
  const gel = []; for (let i = 0; i < 26; i++) gel.push({ p: V(acak(-1, 1), acak(-1, 1), acak(-1, 1)).normalize().multiplyScalar(20 + R() * 55), s: .5 + R() * 2 }); g.add(banyak(bola(1, 16, 12), selaput('#dffaff', { op: .05, tepi: 2 }), gel));
  // kawanan bakteri kecil, tidak ada di sisi sepi
  const gBak = gabung([[kapsul(.22, .6, 8), '#fff', [0, 0, 0], [0, 0, H]]]), mBak = new T.MeshStandardMaterial({ color: '#fff', roughness: .35, emissive: '#3a7f8a', emissiveIntensity: .3 }); w.kawan = [[30, -14, -6], [-14, 16, 22], [14, 28, -34], [48, 6, 30], [-20, -34, -16], [4, -12, 30]].map(([x, y, z], k) => { const l = []; for (let i = 0; i < 46; i++) { const n = V(R() - .5, R() - .5, R() - .5).normalize().multiplyScalar(3 + R() * 9); l.push({ p: n, r: [R() * 6, R() * 6, 0], s: .7 + R() * .8, c: ['#ffc2d4', '#fff1b8', '#c9f7d9', '#d9ccff'][(i + k) % 4] }); } const m = banyak(gBak, mBak, l); m.position.set(x, y, z); g.add(m); return m; });
  for (let i = 0; i < 6; i++) { const m = new T.Mesh(tabung(3, 9, 120, 18, true), nyala('#eafffb', { transparent: true, opacity: .035, side: 2, depthWrite: false, blending: T.AdditiveBlending })); m.position.set(-50 + i * 21, 24, -30 + (i * 29) % 60); m.rotation.z = .2 - i * .05; g.add(m); }
  // sisi sepi: sisa racun
  w.sepi = V(-56, -8, -30); w.racun = kabutTitik(260, 38, 34, 38, '#a86bd6', 1.5, .6); w.racun.position.copy(w.sepi); g.add(w.racun);
  const ameng = buatAmeng(); ameng.position.set(8, 2, -14); g.add(ameng); w.npc = { ameng: { g: ameng, p: ameng.position, r: 6.5 } };
  w.tik = (dt, t) => { brown(w.debu, dt, 2.6 * G.suhu, 150, 150, 150); brown(w.racun, dt, 2.2 * G.suhu, 38, 34, 38); w.racun.material.opacity = S.tamat ? 0 : .6; w.kawan.forEach((m, i) => { m.rotation.y += dt * (.08 + i * .015); m.rotation.x += dt * .04; }); ameng.userData.tik(dt, t); ameng.position.y = 2 + Math.sin(t * .5); hadap(ameng, dt); };
  return w;
}
function hadap(o, dt, off = 0) { const p = G.P; if (!p || o.position.distanceTo(p.pos) > 40) return; const a = Math.atan2(p.pos.x - o.position.x, p.pos.z - o.position.z) + off; let d = (a - o.rotation.y) % (PI * 2); if (d > PI) d -= PI * 2; if (d < -PI) d += PI * 2; o.rotation.y += d * (1 - Math.exp(-3 * dt)); }

/* ===== bagian dalam daun ===== */
export const ORGANEL = {
  inti: ['Inti sel', 'Ruang kendali. Di dalamnya tersimpan DNA, buku petunjuk seluruh sel.', [0, 7, -6], 5],
  mito: ['Mitokondria', 'Pembangkit tenaga. Ia mengubah gula menjadi tenaga yang siap dipakai sel.', [15, -6, 9], 3.4],
  kloro: ['Kloroplas', 'Dapur cahaya. Ia menangkap cahaya untuk membuat gula. Warna hijaunya berasal dari klorofil.', [-16, 7, 8], 3.6],
  vakuola: ['Vakuola', 'Gudang air. Kalau penuh, sel jadi kencang dan daun tegak. Vakuola ini mengempis, karena itu daunnya layu.', [5, -10, -8], 8],
  dinding: ['Dinding sel', 'Pagar kaku dari selulosa. Dinding ini memberi bentuk, dan sel hewan tidak punya.', [0, 0, 27], 4]
};
export function buatDaun(w) {
  const g = w.grp, R = benih(13); w.batas = batasKotak(92, -44, 41, 62);
  // langit-langit epidermis dan lantai epidermis
  const ep = []; for (let i = 0; i < 9; i++) for (let j = 0; j < 7; j++) ep.push({ p: [(i - 4) * 23 + (j % 2) * 8, 49, (j - 3) * 19], r: [0, R() * .5, 0], s: [12.6, 5.6, 10.4] });
  g.add(banyak(bola(1, 20, 14), selaput('#d9f7b0', { op: .2, tepi: 1.5, pijar: .3 }), ep));
  const lt = []; const stom = [[-44, 18], [22, -30], [52, 26]]; for (let i = 0; i < 10; i++) for (let j = 0; j < 8; j++) { const x = (i - 4.5) * 20.5 + (j % 2) * 8, z = (j - 3.5) * 17.5; if (stom.some(([a, b]) => Math.hypot(a - x, b - z) < 16)) continue; lt.push({ p: [x, -51, z], r: [0, R(), 0], s: [12, 5.4, 10] }); }
  g.add(banyak(bola(1, 20, 14), selaput('#a6dd86', { op: .4, tepi: 1.4, pijar: .12 }), lt));
  // stomata
  w.stomata = []; for (const [x, z] of stom) { const a = [pipa([[-9, 0, 0], [-5, 0, -5], [0, 0, -6.4], [5, 0, -5], [9, 0, 0]], 3, 30, 12), '#fff']; const m = new T.Mesh(gabung([a, [a[0], '#fff', [0, 0, 0], [0, PI, 0]]]), selaput('#6fd45c', { op: .6, tepi: 1.2 })); m.position.set(x, -48, z); g.add(m); const c = new T.Mesh(new T.CircleGeometry(5.5, 28), nyala('#eafcff', { transparent: true, opacity: .85 })); c.rotation.x = -H; c.scale.y = .55; c.position.set(x, -50, z); g.add(c); w.stomata.push(V(x, -36, z)); }
  // jaringan tiang
  const ti = [], kl = [], PUS = V(0, -6, 6); for (let i = 0; i < 9; i++) for (let j = 0; j < 6; j++) { const x = (i - 4) * 20 + (j % 2) * 9 - 4, z = (j - 2.5) * 20.5; if (Math.hypot(x, z - 6) < 43 || z < -44 && z > -40) continue; ti.push({ p: [x, 24, z] }); batang(w, [x, 13, z], [x, 35, z], 7.2); for (let k = 0; k < 13; k++) { const a = k * 2.4, y = 10 + k * 2.3; kl.push({ p: [x + Math.cos(a) * 5.3, y, z + Math.sin(a) * 5.3], r: [0, -a, H + .3], s: [1.8, .85, 1.8] }); } }
  g.add(banyak(kapsul(7, 22, 18), selaput('#a4ec7c', { op: .13, tepi: 1.9 }), ti));
  // jaringan bunga karang
  const bk = []; for (let i = 0; i < 34; i++) { const x = acak(-1, 1) * 86, z = acak(-1, 1) * 56, y = -38 + R() * 32, r = 5 + R() * 4; if (V(x, y, z).distanceTo(PUS) < 40 || w.stomata.some(s => s.distanceTo(V(x, y, z)) < 17) || z < -34 && y > -26) continue; bk.push({ p: [x, y, z], s: [r * 1.15, r * .9, r] }); bolaPadat(w, V(x, y, z), r); for (let k = 0; k < 8; k++) { const n = V(R() - .5, R() - .5, R() - .5).normalize().multiplyScalar(r * .76); kl.push({ p: [x + n.x, y + n.y, z + n.z], r: [R() * 3, R() * 3, 0], s: [1.6, .8, 1.6] }); } }
  g.add(banyak(bola(1, 22, 16), selaput('#8fdc78', { op: .13, tepi: 1.8, wob: .02 }), bk));
  w.kloro = banyak(bola(1, 12, 8), new T.MeshStandardMaterial({ color: '#fff', roughness: .45 }), kl.map(k => ({ ...k, c: '#3da84a' }))); g.add(w.kloro);
  // berkas pengangkut: xilem biru, floem jingga
  const vx = new T.Mesh(gabung([[tabung(6.5, 6.5, 200, 28, true), '#fff', [0, -8, -52], [0, 0, H]]]), selaput('#4aa8ff', { op: .22, tepi: 1.5, side: 2 })), vf = new T.Mesh(gabung([[tabung(4.6, 4.6, 200, 24, true), '#fff', [0, -21, -50], [0, 0, H]]]), selaput('#ff9b45', { op: .25, tepi: 1.5, side: 2 })); g.add(vx, vf); const ck = []; for (let i = 0; i < 26; i++) ck.push([cincin(6.6, .3, 7, 28), '#8fcaff', [-96 + i * 7.6, -8, -52], [0, H, 0]]); g.add(rupa(ck, { bayang: false })); batang(w, [-100, -8, -52], [100, -8, -52], 6.8); batang(w, [-100, -21, -50], [100, -21, -50], 4.8);
  w.arusX = kabutTitik(170, 200, 7, 7, '#d9f2ff', 1, .95); w.arusX.position.set(0, -8, -52); w.arusF = kabutTitik(90, 200, 5, 5, '#ffe28a', 1.1, .95); w.arusF.position.set(0, -21, -50); g.add(w.arusX, w.arusF);
  // sinar matahari
  for (let i = 0; i < 7; i++) { const m = new T.Mesh(tabung(2.4, 6, 96, 16, true), nyala('#fff6b8', { transparent: true, opacity: .05, side: 2, depthWrite: false, blending: T.AdditiveBlending })); m.position.set(-70 + i * 23, 0, -20 + (i * 37) % 50); m.rotation.z = .22; g.add(m); }

  // sel contoh yang bisa dimasuki
  const sel = new T.Group(); sel.position.copy(PUS); g.add(sel); w.sel = sel; w.pusat = PUS;
  const din = new T.Mesh(gabung([[kotakB(62, 46, 58, 14, 5), '#fff']]), selaput('#9be86a', { op: .07, tepi: 1.6, side: 2 })); sel.add(din, new T.Mesh(gabung([[kotakB(59, 43, 55, 13, 5), '#fff']]), selaput('#ffd9f0', { op: .02, tepi: 2.6, side: 2 })));
  const taruhO = (o, k) => { o.position.set(...ORGANEL[k][2]); sel.add(o); return o; };
  taruhO(new T.Group().add(new T.Mesh(gabung([[bola(5, 30, 22), '#fff']]), selaput('#8a5be0', { op: .45, tepi: 1.2 })), rupa([[bola(1.7), '#e8467c', [1, .6, 1]], ...Array.from({ length: 5 }, (_, i) => [pipa(Array.from({ length: 7 }, (_, j) => [Math.sin(j * 1.3 + i) * 2.6, Math.cos(j * 1.7 + i * 2) * 2.6, Math.sin(j * 2.1 + i * 3) * 2.6]), .22, 40, 6), '#c9a9ff'])], { bayang: false })), 'inti');
  const mt = (p, r) => { const o = new T.Group(); o.add(new T.Mesh(gabung([[kapsul(1.7, 3.4, 18), '#fff']]), selaput('#ff8c2e', { op: .5, tepi: 1.2 })), rupa([[pipa(Array.from({ length: 15 }, (_, i) => [i % 2 ? 1.05 : -1.05, -2.6 + i * .37, 0]), .24, 90, 6), '#ffd9a0']], { bayang: false })); o.position.set(...p); o.rotation.set(...r); sel.add(o); return o; };
  w.mito = [mt(ORGANEL.mito[2], [.4, 0, 1]), mt([-13, -11, -9], [1, .4, .3]), mt([19, 6, -12], [0, 1, 1.3]), mt([-19, -7, -2], [1.2, 0, .6])];
  const kp = (p, r, s = 1) => { const b = []; for (const [x, z] of [[-1.5, 0], [0, .8], [1.5, -.2], [.1, -1.1]]) for (let i = 0; i < 4; i++) b.push([tabung(.62, .62, .2), i % 2 ? '#2d8a3e' : '#3da84a', [x, -.5 + i * .3, z]]); const o = new T.Group(); o.add(rupa(b, { bayang: false }), new T.Mesh(gabung([[bola(1, 26, 18), '#fff', [0, 0, 0], [0, 0, 0], [3.2, 1.35, 2.2]]]), selaput('#5fd070', { op: .3, tepi: 1.4 }))); o.position.set(...p); o.rotation.set(...r); o.scale.setScalar(s); sel.add(o); return o; };
  w.kp = [kp(ORGANEL.kloro[2], [.3, .4, .2], 1.25), kp([20, 11, 9], [.2, 1, -.3]), kp([-20, 2, -14], [-.3, .2, .5]), kp([8, 15, 14], [.6, 0, .2]), kp([-6, -16, 15], [0, .6, 0])];
  w.vakuola = taruhO(new T.Mesh(gabung([[bola(1, 34, 24), '#fff']]), selaput('#6fc3ff', { op: .28, tepi: 1.3, wob: .04 })), 'vakuola');
  sel.add(rupa([0, 1, 2, 3].map(i => [cincin(3.2 + i * .85, .42, PI * 1.1, 24), '#ff9ec0', [-10, -3 + i * .1, 17], [H, 0, .4]]), { bayang: false })); const rb = []; for (let i = 0; i < 160; i++) rb.push({ p: V(acak(-27, 27), acak(-19, 19), acak(-25, 25)), s: .16 + R() * .14, c: ['#7a4bd0', '#e8467c', '#ffd23f'][i % 3] }); sel.add(banyak(bola(1, 6, 5), new T.MeshStandardMaterial(), rb));
  bolaPadat(w, PUS.clone().add(V(...ORGANEL.inti[2])), 5); bolaPadat(w, PUS.clone().add(V(...ORGANEL.vakuola[2])), 5.2); for (const m of [...w.mito, ...w.kp]) bolaPadat(w, PUS.clone().add(m.position), 2.6);
  // sitoplasma mengalir
  w.debu = kabutTitik(420, 180, 84, 120, '#f4ffd9', .5, .6); g.add(w.debu);
  const klora = buatKlora(); klora.position.set(-30, 0, 44); g.add(klora); w.npc = { klora: { g: klora, p: klora.position, r: 6.5 } };
  w.o2 = []; const warnaDaun = new T.Color(); let sl = -1;
  w.tik = (dt, t) => {
    const s = U.sehat.value; klora.position.y = Math.sin(t * .7) * .8; hadap(klora, dt); brown(w.debu, dt, 2 * G.suhu, 180, 84, 120);
    for (const [p, v] of [[w.arusX, 13], [w.arusF, -7]]) { const a = p.geometry.attributes.position; for (let i = 0; i < a.count; i++) { let x = a.getX(i) + v * dt * (p === w.arusX ? .25 + s : 1); if (x > 100) x -= 200; if (x < -100) x += 200; a.setX(i, x); } a.needsUpdate = true; }
    const k = .62 + s * .42; w.vakuola.scale.set(9 * k, 8.4 * k, 9 * k); for (const m of w.kp) m.position.y += Math.sin(t * .6 + m.position.x) * dt * .3; for (const m of w.mito) m.rotation.y += dt * .15;
    if (Math.abs(s - sl) > .02) { sl = s; w.kloro.material.color.set('#d9c94f').lerp(warnaDaun.set('#ffffff'), clamp(s * 1.4, 0, 1)); }
  };
  return w;
}

/* ===== akar dan tanah ===== */
export const KOLONI = [[-34, -6, 20], [14, 12, 24], [46, -14, -8]];
export function buatTanah(w) {
  const g = w.grp, R = benih(55); w.batas = batasKotak(84, -42, 42, 62);
  // butir tanah
  const akarP = [[-70, 46, -30], [-40, 30, -22], [-8, 14, -14], [20, -2, -18], [40, -22, -26], [58, -46, -34]], akarK = new T.CatmullRomCurve3(akarP.map(p => V(...p)));
  const gr = [0, 1, 2].map(i => bongkah(1, i * 7 + 2, 2, .3)), gl = [[], [], []], jauhAkar = p => Math.min(...Array.from({ length: 21 }, (_, i) => akarK.getPoint(i / 20).distanceTo(p)));
  const tk = [[8, 10, 42], [-46, 8, 40], [30, -24, 34], [-60, -18, -8], ...KOLONI]; let n = 0, c = 0;
  while (n < 74 && c++ < 1600) { const p = V(acak(-88, 88), acak(-46, 46), acak(-64, 64)), r = 5 + Math.pow(R(), 2) * 12; if (jauhAkar(p) < r + 13 || tk.some(q => p.distanceTo(V(...q)) < r + 13) || Math.abs(p.z) < 50 && Math.abs(p.x) < 70 && R() < .5) continue; gl[n % 3].push({ p, r: [R() * 6, R() * 6, 0], s: [r, r * .85, r], c: ['#a4734a', '#8a5c3a', '#c49a68', '#6f4a33', '#b98d72'][n % 5] }); bolaPadat(w, p, r * .93); n++; }
  for (let i = 0; i < 90; i++) { const s = i % 4, a = acak(-1, 1), b = acak(-1, 1), r = 13 + R() * 9, p = s === 0 ? V(a * 100, 54, b * 70) : s === 1 ? V(a * 100, -55, b * 70) : s === 2 ? V(a * 100, b * 55, i % 8 < 4 ? 75 : -75) : V(i % 8 < 4 ? 98 : -98, a * 55, b * 70); gl[i % 3].push({ p, r: [R() * 6, R() * 6, 0], s: r, c: ['#7a5338', '#8a5c3a', '#5f4030'][i % 3] }); }
  const bt = bahanButir('#fff', { skala: .4, kuat: .7 }); gl.forEach((l, i) => { const m = banyak(gr[i], bt, l); m.receiveShadow = true; g.add(m); });
  // akar, bulu akar, ujung akar
  const ak = [[new T.TubeGeometry(akarK, 60, 8.5, 20), '#f3dcb3'], [bola(8.5, 20, 14), '#f3dcb3', akarP[5]]]; const cb = [[akarK.getPoint(.3), [-22, 6, 8], [-34, -6, 14]], [akarK.getPoint(.45), [4, 16, 4], [13, 13, 17]], [akarK.getPoint(.72), [36, -8, -14], [43, -12, -10]]].map(([a, b, d]) => [V(a.x, a.y, a.z), V(...b), V(...d)]);
  cb.forEach(p => { ak.push([pipa(p, 2.6, 24, 12), '#efd3a4']); batang(w, p[0].toArray(), p[1].toArray(), 2.6); batang(w, p[1].toArray(), p[2].toArray(), 2.6); });
  for (let i = 0; i < 90; i++) { const t = .06 + R() * .9, p = akarK.getPoint(t), tg = akarK.getTangent(t), n1 = V(0, 1, 0).cross(tg).normalize(), n2 = tg.clone().cross(n1), a = R() * 7, d = n1.multiplyScalar(Math.cos(a)).add(n2.multiplyScalar(Math.sin(a))), l = 13 + R() * 9; ak.push([pipa([p.clone().addScaledVector(d, 8), p.clone().addScaledVector(d, l).add(V(R() * 2, R() * 2, 0)), p.clone().addScaledVector(d, l + 6).add(V(R() * 5 - 2, R() * 5 - 2, 0))], .28, 10, 5), '#fbeed3']); }
  g.add(rupa(ak, { terima: true, bayang: false, b: { roughness: .5 } })); for (let i = 0; i < 14; i++) { const a = akarK.getPoint(i / 14), b = akarK.getPoint((i + 1) / 14); batang(w, a.toArray(), b.toArray(), 8.7); }
  // selimut air tipis pada butir, sari akar (gula)
  w.debu = kabutTitik(520, 166, 84, 120, '#ffe9bf', .5, .65); g.add(w.debu); w.gulaAkar = kabutTitik(120, 40, 34, 30, '#ffd23f', .9, .9); w.gulaAkar.position.set(4, 8, -4); g.add(w.gulaAkar);
  // racun
  w.racun = kabutTitik(620, 160, 80, 116, '#a86bd6', 2.1, .5); g.add(w.racun);
  // koloni Rhizobium: 3 x 256 bakteri
  const gb = gabung([[kapsul(.34, .8, 8), '#fff', [0, 0, 0], [0, 0, H]]]), mb = new T.MeshStandardMaterial({ color: '#fff', roughness: .35, emissive: '#ff4f88', emissiveIntensity: .22 }); w.koloni = KOLONI.map((p, k) => {
    const m = new T.InstancedMesh(gb, mb, 256); m.frustumCulled = false; const pos = []; for (let i = 0; i < 256; i++) { const r = 1.1 * Math.cbrt(i) + .2, y = 1 - 2 * ((i * .618) % 1), q = Math.sqrt(1 - y * y), a = i * 2.39996; pos.push(V(Math.cos(a) * q * r, y * r, Math.sin(a) * q * r)); taruh(m, i, pos[i], [a, i, y], 1, ['#ff7ea6', '#ff9cbc', '#f2679a', '#ffb3cb'][i % 4]); }
    m.position.set(...p); m.count = 0; g.add(m); const nd = new T.Mesh(gabung([[bola(1, 30, 22), '#fff']]), selaput('#ffb08a', { op: .16, tepi: 1.5, wob: .04 })); nd.position.copy(m.position); nd.scale.setScalar(2.4); g.add(nd); return { m, nd, n: 0, target: 0, p: V(...p), k };
  });
  // jaring mikoriza
  const mk = []; for (let i = 0; i < 26; i++) { const a = akarK.getPoint(.1 + R() * .8), b = pilih(KOLONI); mk.push([pipa([a, V(lerp(a.x, b[0], .4) + acak(-9, 9), lerp(a.y, b[1], .4) + acak(-9, 9), lerp(a.z, b[2], .4) + acak(-9, 9)), V(b[0] + acak(-14, 14), b[1] + acak(-12, 12), b[2] + acak(-12, 12)), V(b[0] + acak(-30, 30), b[1] + acak(-24, 24), b[2] + acak(-8, 26))], .2, 46, 5), i % 3 ? '#ffe7a8' : '#ffd36b']); } w.jaring = new T.Mesh(gabung(mk), new T.MeshStandardMaterial({ vertexColors: true, emissive: '#ffcf66', emissiveIntensity: .35, transparent: true, opacity: .2 })); g.add(w.jaring);
  const rh = buatRhiza(); rh.position.set(-46, 8, 40); const mi = buatMiko(); mi.position.set(30, -24, 34); g.add(rh, mi); w.npc = { rhiza: { g: rh, p: rh.position, r: 6 }, miko: { g: mi, p: mi.position, r: 6.5 } };
  w.isiKoloni = (k, target, langsung) => { const o = w.koloni[k]; o.target = target; if (langsung) o.n = target; o.t = 0; };
  w.tik = (dt, t) => {
    const s = U.sehat.value; brown(w.debu, dt, 2.2 * G.suhu, 166, 84, 120); brown(w.gulaAkar, dt, 2.4 * G.suhu, 40, 34, 30); brown(w.racun, dt, 2 * G.suhu, 160, 80, 116);
    const rt = S.misi >= 8 ? 0 : S.misi === 7 && S.langkah >= 3 ? .5 * (1 - Math.min(3, S.langkah === 3 ? S.hitung : 3) / 3) : .5; w.racun.material.opacity = damp(w.racun.material.opacity, rt, 1.2, dt); w.racun.visible = w.racun.material.opacity > .02;
    w.jaring.material.opacity = damp(w.jaring.material.opacity, .12 + s * .85, 1, dt); rh.userData.tik(dt, t); rh.position.y = 8 + Math.sin(t * .8) * .6; hadap(rh, dt); hadap(mi, dt);
    for (const o of w.koloni) { if (o.n < o.target) { o.t = (o.t || 0) + dt; if (o.t > 1) { o.t = 0; o.n = Math.min(o.target, Math.max(1, o.n * 2)); pancar('membelah', o); } } o.m.count = o.n; o.m.rotation.y += dt * .12; const r = 2.4 + 1.25 * Math.cbrt(o.n); o.nd.scale.setScalar(damp(o.nd.scale.x, r, 4, dt)); }
  };
  return w;
}

/* ===== dunia molekul ===== */
export const UNSUR = { H: { n: 'Hidrogen', w: '#f4f6fb', r: .85, v: 1 }, O: { n: 'Oksigen', w: '#e8303a', r: 1.3, v: 2 }, N: { n: 'Nitrogen', w: '#3b6fe0', r: 1.35, v: 3 }, C: { n: 'Karbon', w: '#4a4458', r: 1.45, v: 4 } };
export const MOLEKUL = {
  H2: ['H₂', 'Gas hidrogen', 'Molekul paling ringan. Dipakai sebagai bahan bakar roket.'], O2: ['O₂', 'Gas oksigen', 'Dua atom oksigen berikatan rangkap dua. Kita menghirupnya, tumbuhan melepasnya.'],
  N2: ['N₂', 'Gas nitrogen', 'Ikatan rangkap tiganya sangat kuat. 78% udara berisi gas ini.'], H2O: ['H₂O', 'Air', 'Bentuknya bengkok, sekitar 104,5 derajat. Karena bengkok, molekul air saling menarik dan membuat tegangan permukaan.'],
  CO2: ['CO₂', 'Karbon dioksida', 'Bentuknya lurus. Bahan yang dipakai daun untuk membuat gula.'], CH4: ['CH₄', 'Metana', 'Dibuat mikroba tertentu di tempat tanpa oksigen. Ada danau metana cair di Titan.'],
  NH3: ['NH₃', 'Amonia', 'Bentuk nitrogen yang bisa dimanfaatkan akar. Rhizobium membuatnya dari nitrogen udara.'], C2H4: ['C₂H₄', 'Etilena', 'Gas yang memberi tahu buah untuk matang.']
};
const SUDUT = (e, n) => e === 'O' ? 104.5 : e === 'N' ? 107 : n >= 4 ? 109.5 : n === 3 ? 120 : 180;
export function buatMolekul(w) {
  const g = w.grp, R = benih(71); w.batas = batasBola(54);
  // latar: kisi es heksagonal dan awan molekul air
  const kisi = [], ik = []; for (let i = 0; i < 260; i++) { const n = V(acak(-1, 1), acak(-1, 1), acak(-1, 1)).normalize().multiplyScalar(66 + R() * 60); kisi.push({ p: n, s: 1.4 + R() * .6, c: '#c8323c' }); for (const s of [-1, 1]) kisi.push({ p: n.clone().add(V(s * 1.3, -1, 0).applyEuler(new T.Euler(i, i * 2, i * 3))), s: .9, c: '#dfe6f5' }); } g.add(banyak(bola(1, 12, 9), new T.MeshStandardMaterial({ roughness: .3 }), kisi));
  for (let k = 0; k < 3; k++) { const m = new T.Mesh(cincin(62 + k * 11, .12, 7, 140), nyala(['#e8467c', '#7ff3e6', '#ffd23f'][k], { transparent: true, opacity: .35 })); m.rotation.set(k * 1.1 + .4, k * .8, 0); g.add(m); ik.push(m); }
  w.debu = kabutTitik(500, 110, 110, 110, '#bff6ff', .32, .7); g.add(w.debu);
  const ok = buatOksi(); ok.position.set(0, 1.5, -16); g.add(ok); w.npc = { oksi: { g: ok, p: ok.position, r: 6 } }; bolaPadat(w, ok.position, 1.5);
  const geoA = bola(1, 28, 20), bA = {}, bAwan = {}; for (const e in UNSUR) { bA[e] = new T.MeshStandardMaterial({ color: UNSUR[e].w, roughness: .16, envMapIntensity: 1.3 }); bAwan[e] = selaput(e === 'C' ? '#a79ac9' : UNSUR[e].w, { op: .02, tepi: 2.2, pijar: .3 }); }
  const bIk = new T.MeshStandardMaterial({ color: '#dfe6f5', roughness: .3, emissive: '#7ff3e6', emissiveIntensity: .35 }), geoI = tabung(.17, .17, 1, 10);
  w.atom = []; w.ikatan = []; w.pegang = null;
  const muncul = (e, p) => { const o = new T.Group(), a = new T.Mesh(geoA, bA[e]), c = new T.Mesh(geoA, bAwan[e]); a.scale.setScalar(UNSUR[e].r); c.scale.setScalar(UNSUR[e].r * 1.75); o.add(a, c); g.add(o); const at = { e, g: o, p: p || V(acak(-1, 1), acak(-.7, .7), acak(-1, 1)).normalize().multiplyScalar(9 + R() * 30), v: V(acak(-2, 2), acak(-2, 2), acak(-2, 2)), r: UNSUR[e].r, nb: [], muncul: 0 }; w.atom.push(at); return at; };
  w.sisa = a => UNSUR[a.e].v - a.nb.reduce((s, b) => s + b.o, 0);
  const cukup = { H: 20, O: 8, N: 6, C: 4 };
  const isiUlang = () => { for (const e in cukup) { let n = w.atom.filter(a => a.e === e && !a.nb.length).length; while (n++ < cukup[e] - 0) muncul(e); } };
  isiUlang(); w.isiUlang = isiUlang;
  w.kelompok = a => { const s = new Set([a]), q = [a]; while (q.length) for (const b of q.pop().nb) if (!s.has(b.a)) { s.add(b.a); q.push(b.a); } return [...s]; };
  w.rumus = l => { const n = {}; l.forEach(a => n[a.e] = (n[a.e] || 0) + 1); return ['C', 'N', 'H', 'O'].filter(e => n[e]).sort((a, b) => { const u = n.C ? 'CHNO' : n.N ? 'NHO' : 'HO'; return u.indexOf(a) - u.indexOf(b); }).map(e => e + (n[e] > 1 ? n[e] : '')).join(''); };
  w.ikat = (a, b, o) => { const m = new T.Group(); for (let i = 0; i < o; i++) { const c = new T.Mesh(geoI, bIk); c.position.x = (i - (o - 1) / 2) * .5; m.add(c); } g.add(m); w.ikatan.push({ a, b, o, m }); a.nb.push({ a: b, o }); b.nb.push({ a, o }); };
  w.putus = i => { i.a.nb = i.a.nb.filter(x => x.a !== i.b); i.b.nb = i.b.nb.filter(x => x.a !== i.a); i.m.removeFromParent(); w.ikatan.splice(w.ikatan.indexOf(i), 1); };
  w.siapkan = (f) => { // satu molekul jadi, misalnya N2 untuk dicoba dipisahkan
    const p = V(acak(-10, 10), acak(-4, 6), acak(-4, 10)); if (f === 'N2') { const a = muncul('N', p), b = muncul('N', p.clone().add(V(2.4, 0, 0))); w.ikat(a, b, 3); a.tetap = b.tetap = true; return a; }
  };
  w.lepasMolekul = l => { const s = new Set(l); for (const i of [...w.ikatan]) if (s.has(i.a)) { i.m.removeFromParent(); w.ikatan.splice(w.ikatan.indexOf(i), 1); } for (const a of l) { a.g.removeFromParent(); w.atom.splice(w.atom.indexOf(a), 1); } isiUlang(); };
  const F = V(), dd = V();
  w.fisika = dt => {
    const A = w.atom, p = G.P; dt = Math.min(dt, .033);
    for (const a of A) { a.muncul = Math.min(1, a.muncul + dt * 1.6); const k = 5.2 * G.suhu; a.v.x += (Math.random() - .5) * k * dt * 6; a.v.y += (Math.random() - .5) * k * dt * 6; a.v.z += (Math.random() - .5) * k * dt * 6; a.v.multiplyScalar(Math.exp(-.55 * dt)); const l = a.p.length(); if (l > 46) a.v.addScaledVector(a.p, -(l - 46) / l * dt * 5); }
    let K = w.pegang ? w.kelompok(w.pegang) : []; // seluruh rangkaian yang dipegang boleh berikatan, bukan hanya atom di tangan
    for (let i = 0; i < A.length; i++) for (let j = i + 1; j < A.length; j++) {
      const a = A[i], b = A[j]; dd.subVectors(b.p, a.p); const r = dd.length() || .01, r0 = a.r + b.r; if (r > r0 * 2.6 || a.nb.some(x => x.a === b)) continue; dd.divideScalar(r);
      let f = r < r0 * 1.15 ? -(r0 * 1.15 - r) * 34 : .9 * (1 - (r - r0 * 1.15) / (r0 * 1.45));
      const hp = K.includes(a) !== K.includes(b); if (hp || ((a.baru > 0 || b.baru > 0) && !w.kelompok(a).includes(b))) { const sa = w.sisa(a), sb = w.sisa(b); if (sa > 0 && sb > 0) { if (r < r0 * 1.32) { w.ikat(a, b, Math.min(3, sa, sb)); a.baru = b.baru = 0; w.saatIkat?.(a, b); K = w.pegang ? w.kelompok(w.pegang) : []; continue; } if (r < r0 * 2.4) f = 11; } else if (r < r0 * 1.7 && hp && (sa === 0) !== (sb === 0)) f = -9; }
      a.v.addScaledVector(dd, f * dt); b.v.addScaledVector(dd, -f * dt);
    }
    for (const i of w.ikatan) pegas(i.a, i.b, (i.a.r + i.b.r) * (i.o === 3 ? .92 : i.o === 2 ? .98 : 1.04), dt, 90);
    for (const a of A) if (a.nb.length > 1) for (let i = 0; i < a.nb.length; i++) for (let j = i + 1; j < a.nb.length; j++) { const b = a.nb[i].a, c = a.nb[j].a, l1 = (a.r + b.r) * 1.02, l2 = (a.r + c.r) * 1.02; pegas(b, c, Math.sqrt(l1 * l1 + l2 * l2 - 2 * l1 * l2 * Math.cos(SUDUT(a.e, a.nb.length) * PI / 180)), dt, 46); }
    if (w.pegang && p) { const t = G.titikPegang; const l = w.kelompok(w.pegang), F0 = F.subVectors(t, w.pegang.p).multiplyScalar(7); w.pegang.v.lerp(F0, 1 - Math.exp(-10 * dt)); for (const a of l) if (a !== w.pegang) a.v.lerp(w.pegang.v, 1 - Math.exp(-5 * dt)); }
    for (const a of A) { if (a.baru > 0) a.baru -= dt; a.p.addScaledVector(a.v, dt); if (p && G.aktif === w && a !== w.pegang) { dd.subVectors(a.p, p.pos); const r = dd.length() || .01, r0 = a.r + .75; if (r < r0) { a.v.addScaledVector(dd.divideScalar(r), (r0 - r) * 60 * dt); p.vel.addScaledVector(dd, -(r0 - r) * 40 * dt); } else if (r < r0 * 2.2) p.vel.addScaledVector(dd.divideScalar(r), 1.4 * dt); } }
  };
  const pegas = (a, b, l, dt, k) => { dd.subVectors(b.p, a.p); const r = dd.length() || .01, f = (r - l) * k * dt; dd.divideScalar(r); const vr = (b.v.x - a.v.x) * dd.x + (b.v.y - a.v.y) * dd.y + (b.v.z - a.v.z) * dd.z, q = f * .5 + vr * Math.min(.45, 7 * dt); a.v.addScaledVector(dd, q); b.v.addScaledVector(dd, -q); };
  const atasY = V(0, 1, 0);
  w.tik = (dt, t) => {
    let s = dt; while (s > 0) { w.fisika(Math.min(s, .02)); s -= .02; }
    for (const a of w.atom) { a.g.position.copy(a.p); a.g.scale.setScalar(a.muncul); a.g.children[1].scale.setScalar(a.r * (a === w.pegang ? 2 : 1.7) + Math.sin(t * 3 + a.p.x) * .05); }
    for (const i of w.ikatan) { i.m.position.copy(i.a.p).add(i.b.p).multiplyScalar(.5); dd.subVectors(i.b.p, i.a.p); i.m.scale.y = dd.length(); i.m.quaternion.setFromUnitVectors(atasY, dd.normalize()); }
    brown(w.debu, dt, 7 * G.suhu, 110, 110, 110); ok.userData.tik(dt, t); hadap(ok, dt); ik.forEach((m, i) => m.rotation.z += dt * .05 * (i + 1));
  };
  return w;
}
