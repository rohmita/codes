// Dunia skala semut: dapur Rumah & Lab dan kebun kota, tersambung lewat jendela.
import { T, G, U, S, V, acak, benih, clamp, lerp, bola, kotak, kotakB, tabung, kapsul, kerucut, cincin, putaran, pipa, helai, bongkah, gabung, rupa, banyak, bahan, bahanWarna, bahanButir, bahanTanaman, bahanAir, selaput, nyala, kanvas, kabutTitik, pancar } from './core.js';
import { buatOrang, buatSemut, buatKepik } from './model.js';
const PI = Math.PI, H = PI / 2, M = 50; // M = tinggi meja

export const kolam = { cx: 30, cz: -125, rx: 44, rz: 40, y: -1.4 };
export const genangan = { cx: 34, cz: 74, rx: 27, rz: 17, y: M + .16 };
const diElips = (a, x, z, k = 1) => ((x - a.cx) / (a.rx * k)) ** 2 + ((z - a.cz) / (a.rz * k)) ** 2;
export function tanahKebun(x, z) {
  if (z > 22) return 0;
  const h = 1.3 * Math.sin(x * .05) * Math.cos(z * .06) + .45 * Math.sin(x * .21 + z * .17), d = diElips(kolam, x, z);
  if (d < 1) return kolam.y - 1.2 - (1 - d) * 5;
  const t = clamp((Math.sqrt(d) - 1) * 4, 0, 1);
  return lerp(kolam.y - .3, h, t * t * (3 - 2 * t)) * clamp((22 - z) / 12, 0, 1);
}

export function buatMakro(w) {
  const g = w.grp, P = w.padat, R = benih(77), tambah = (...o) => o.forEach(x => g.add(x));
  const ktk = (x0, x1, y0, y1, z0, z1) => P.push({ t: 'b', x0, x1, y0, y1, z0, z1 }), sil = (x, z, r, y0, y1) => P.push({ t: 'c', x, z, r, y0, y1 });

  /* ===== dapur ===== */
  const kayu = kanvas(1024, 512, (c, a, b) => {
    c.fillStyle = '#e3b27c'; c.fillRect(0, 0, a, b); const q = benih(4);
    for (let i = 0; i < 4; i++) { c.fillStyle = ['#e6b783', '#dba871', '#e9bf8e', '#dfae78'][i]; c.fillRect(0, i * 128, a, 126); for (let j = 0; j < 46; j++) { c.strokeStyle = `rgba(140,84,40,${.05 + q() * .13})`; c.lineWidth = .6 + q() * 2.2; c.beginPath(); const y = i * 128 + q() * 124; c.moveTo(0, y); c.bezierCurveTo(a * .3, y + q() * 18 - 9, a * .6, y + q() * 18 - 9, a, y + q() * 8 - 4); c.stroke(); } c.fillStyle = '#7b4a25'; c.fillRect(0, i * 128 + 126, a, 2); }
  });
  const meja = new T.Mesh(kotakB(190, 4, 100, .8), new T.MeshStandardMaterial({ map: kayu, roughness: .5 })); meja.position.set(0, M - 2, 72); meja.receiveShadow = true;
  // kotakB kehilangan uv yang rapi di sisi atas, jadi bidang atas dipasang terpisah
  const atas = new T.Mesh(new T.PlaneGeometry(188.4, 98.4), meja.material); atas.rotation.x = -H; atas.position.set(0, M + .02, 72); atas.receiveShadow = true; meja.material = bahan('#c98f58');
  tambah(meja, atas); ktk(-95, 95, 0, M, 22, 122);
  tambah(rupa([[kotak(186, 46, 92), '#f3efe9', [0, 23, 76]], ...[-70, -24, 24, 70].flatMap(x => [[kotakB(42, 36, 2, .8), '#fff', [x, 23, 123]], [kapsul(.8, 9), '#c9a24a', [x, 38, 125], [0, 0, H]]])], { terima: true }));
  // dinding berjendela
  const dd = '#f7e9d3', dl = '#e9d3b4';
  tambah(rupa([[kotak(120, 190, 8), dd, [-105, 95, 26]], [kotak(120, 190, 8), dd, [105, 95, 26]], [kotak(90, 80, 8), dd, [0, 150, 26]], [kotak(90, 50, 7), dl, [0, 25, 25.5]],
  [kotakB(3, 62, 10, .5), '#fff', [-45, 80, 26]], [kotakB(3, 62, 10, .5), '#fff', [45, 80, 26]], [kotakB(93, 3, 10, .5), '#fff', [0, 110, 26]], [kotakB(100, 2, 15, .5), '#fff', [0, M - .6, 22]]], { terima: true }));
  ktk(-165, -45, 0, 190, 22, 30); ktk(45, 165, 0, 190, 22, 30); ktk(-45, 45, 110, 190, 22, 30); ktk(-50, 50, 0, M + .4, 14.5, 23);
  // tirai
  const tirai = s => { const p = []; for (let i = 0; i <= 24; i++) p.push(V(i * .75, 0, Math.sin(i * 1.05) * 1.1)); const sh = new T.PlaneGeometry(18, 58, 40, 1), a = sh.attributes.position; for (let i = 0; i < a.count; i++) a.setZ(i, Math.sin(a.getX(i) * 1.35) * 1.2); sh.computeVertexNormals(); const m = new T.Mesh(sh, bahan('#ff9ec0', { side: 2, roughness: .9 })); m.position.set(s * 39, 82, 33); m.castShadow = true; return m; }; tambah(tirai(-1), tirai(1));
  // ruangan
  const ubin = kanvas(256, 256, (c) => { c.fillStyle = '#cfe8e2'; c.fillRect(0, 0, 256, 256); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { c.fillStyle = (i + j) % 2 ? '#e9f6f2' : '#d9efe9'; c.fillRect(i * 64 + 2, j * 64 + 2, 60, 60); } }, [7, 5]);
  const dn = new T.Mesh(new T.PlaneGeometry(330, 190), new T.MeshStandardMaterial({ map: ubin, roughness: .4 })); dn.position.set(0, 95, 235); dn.rotation.y = PI; tambah(dn);
  tambah(rupa([[kotak(6, 190, 212), '#f7e9d3', [-165, 95, 130]], [kotak(6, 190, 212), '#f7e9d3', [165, 95, 130]], [kotak(330, 4, 212), '#c98d62', [0, -2, 130]], [kotak(330, 3, 212), '#fffaf0', [0, 190, 130]],
  [kotakB(60, 150, 34, 3), '#e8467c', [120, 75, 212]], [kotakB(52, 60, 3, 2), '#f2679a', [120, 112, 194]], [kotakB(52, 78, 3, 2), '#f2679a', [120, 41, 194]], [kapsul(1.2, 18), '#fff', [98, 100, 191]], [kapsul(1.2, 18), '#fff', [98, 66, 191]],
  [kotakB(120, 3, 22, .6), '#a8743f', [-50, 118, 224]], [kotakB(120, 3, 22, .6), '#a8743f', [-50, 150, 224]], ...Array.from({ length: 7 }, (_, i) => [tabung(6, 6, 16 + (i % 3) * 4, 18), ['#5b3fa8', '#ffd23f', '#19b5a5', '#ff8c2e', '#e8467c', '#3fae5a', '#7fdce6'][i], [-100 + i * 17, 128 + (i % 3) * 2, 222]]), ...Array.from({ length: 6 }, (_, i) => [putaran([[0, 0], [6, 0], [7, 5], [5, 12], [5.5, 14], [0, 14]]), ['#f7f7fa', '#bfe3dd', '#ffc9a3'][i % 3], [-96 + i * 19, 152, 222]]),
  [kotakB(130, 78, 40, 2), '#fff', [-60, 39, 212]], [kotakB(134, 4, 44, 1), '#a8743f', [-60, 80, 211]], [putaran([[0, 0], [14, 0], [15, 4], [14, 17], [0, 18]]), '#c0392b', [-90, 82, 210]], [cincin(5, 1), '#2a2735', [-90, 101, 210]]], { terima: true, bayang: false }));
  ktk(-168, -162, 0, 190, 22, 240); ktk(162, 168, 0, 190, 22, 240); ktk(-165, 165, 0, 190, 192, 240);
  // serbet sebagai jalan naik dari lantai
  P.push({ t: 'r', x0: -84, x1: -68, z0: 178, z1: 121, y0: 0, y1: M }); const sb = new T.Mesh(new T.PlaneGeometry(16, 76, 4, 8), bahan('#7fc9e8', { side: 2, roughness: 1 })); sb.position.set(-76, 25, 149.5); sb.rotation.x = -H + Math.atan2(50, 57); sb.receiveShadow = true; tambah(sb);

  // mesin pengecil, berbentuk mikroskop
  const mesin = new T.Group(); mesin.position.set(-34, M, 56);
  mesin.add(rupa([[kotakB(15, 2.4, 17, 1), '#3b2a6b', [0, 1.2, 0]], [cincin(4.6, .5), '#ffd23f', [0, 2.5, 2.5], [H, 0, 0]], [pipa([[0, 2, -6.5], [0, 9, -9], [0, 18, -7], [0, 22, -1.5], [0, 21, 2.5]], 1.5, 28, 12), '#f7f7fa'], [tabung(2.1, 2.1, 8), '#e8467c', [0, 20, 2.5]], [tabung(1.3, 2.1, 2.6), '#3b2a6b', [0, 15, 2.5]], [tabung(2.5, 2.5, 1), '#ffd23f', [0, 24, 2.5]], [tabung(1.8, 1.8, 6), '#ffd23f', [0, 11, -8.6], [0, 0, H]], [kotakB(5, 1.6, 3, .4), '#19b5a5', [0, 2.6, 7]], [bola(.6), '#e5383b', [-1.4, 3.6, 7]], [bola(.6), '#ffd23f', [0, 3.6, 7]], [bola(.6), '#3fae5a', [1.4, 3.6, 7]]], { terima: true }));
  w.lensa = new T.Mesh(new T.CircleGeometry(4.3, 32), nyala('#8df5ff', { transparent: true, opacity: .55 })); w.lensa.rotation.x = -H; w.lensa.position.set(0, 2.62, 2.5); mesin.add(w.lensa);
  w.sinar = new T.Mesh(tabung(1.4, 4.4, 12, 28, true), nyala('#8df5ff', { transparent: true, opacity: .16, side: 2, depthWrite: false, blending: T.AdditiveBlending })); w.sinar.position.set(0, 8.6, 2.5); mesin.add(w.sinar); tambah(mesin); w.mesin = mesin;
  ktk(-41.5, -26.5, M, M + 2.4, 47.5, 64.5); sil(-34, 48, 2.6, M, M + 24);

  // genangan
  const bentuk = new T.Shape(), lk = 40; for (let i = 0; i <= lk; i++) { const a = i / lk * PI * 2, k = 1 + .07 * Math.sin(a * 3 + 1) + .04 * Math.sin(a * 5); const x = Math.cos(a) * genangan.rx * k, y = Math.sin(a) * genangan.rz * k; i ? bentuk.lineTo(x, y) : bentuk.moveTo(x, y); }
  const gn = new T.Mesh(new T.ShapeGeometry(bentuk, 1), bahanAir('#6fc4e8', .55)); gn.rotation.x = -H; gn.position.set(genangan.cx, genangan.y, genangan.cz); gn.receiveShadow = true; tambah(gn);
  const tp = pipa(Array.from({ length: lk }, (_, i) => { const p = bentuk.getPoint(i / lk); return V(p.x, 0, -p.y); }), .32, 120, 8, true), tpm = new T.Mesh(gabung([[tp, '#fff']]), selaput('#9fe0f5', { op: .3, pijar: .05 })); tpm.position.copy(gn.position); tpm.position.y -= .1; tambah(tpm);
  // sabun
  w.sabun = { cx: 58, cz: 70, rx: 9, rz: 9 };
  tambah(rupa([[putaran([[0, 0], [5, 0], [5.4, 1], [5.4, 12], [2.6, 15.5], [1.6, 16], [1.6, 19], [0, 19]], 28), '#ffd23f', [72, M, 62]], [tabung(2, 2, 2.6), '#e8467c', [72, M + 20, 62]], [kotakB(6, 1.4, 1.6, .5), '#e8467c', [70, M + 22, 62]], [tabung(5.5, 5.5, 6, 28), '#fff', [72, M + 6.5, 62]]], { terima: true })); sil(72, 62, 5.5, M, M + 22);
  const bs = [], qb = benih(9); for (let i = 0; i < 90; i++) { const a = qb() * 7, r = Math.sqrt(qb()) * 9; bs.push({ p: [58 + Math.cos(a) * r, genangan.y + .15, 70 + Math.sin(a) * r], s: .3 + qb() * .75 }); }
  tambah(banyak(bola(1, 12, 9), selaput('#ffe9f4', { op: .16, tepi: 1.6 }), bs));

  // barang dapur
  const tomat = (x, z, r) => { sil(x, z, r * .9, M, M + r * 1.7); return [[bola(r, 26, 18), '#e5383b', [x, M + r * .84, z], [0, 0, 0], [1.08, .88, 1.08]], [tabung(r * .06, r * .1, r * .4), '#3f8f43', [x, M + r * 1.8, z]], ...[0, 1, 2, 3, 4].map(i => [helai(r * .65, r * .2, .3), '#4fae55', [x, M + r * 1.66, z], [.35, i * 1.257, 0]])]; };
  tambah(rupa([...tomat(-16, 106, 8), ...tomat(1, 112, 6.8), ...tomat(-3, 97, 5.6)], { terima: true, b: { roughness: .28, side: 2 } }));
  tambah(rupa([[putaran([[0, 0], [6, 0], [8, 1.5], [8.4, 16], [7.8, 16], [7.4, 2.4], [0, 2]], 32), '#19b5a5', [76, M, 100]], [cincin(4.4, 1), '#19b5a5', [84.5, M + 8.6, 100]], [new T.CircleGeometry(7.6, 28), '#7a4522', [76, M + 13.5, 100], [-H, 0, 0]]], { terima: true, b: { roughness: .3 } })); sil(76, 100, 8.4, M, M + 16);
  tambah(rupa([[putaran([[0, 0], [13, 0], [16, 1.4], [15.6, 1.9], [12.5, .9], [0, .8]], 40), '#f7f7fa', [-68, M, 96]], ...[[-72, 98, .2], [-62, 91, -.3]].map(([x, z, r]) => [kotakB(11, 4.6, 7, 1), '#f4ecdc', [x, M + 3, z], [0, r, 0]]), ...Array.from({ length: 40 }, (_, i) => [bola(.62, 8, 6), '#d8b878', [-72 + (R() - .5) * 9, M + 5.2, 98 + (R() - .5) * 5], [0, 0, 0], [1.2, .5, 1]])], { terima: true })); ktk(-77.5, -66.5, M, M + 5.3, 94.5, 101.5); ktk(-67.5, -56.5, M, M + 5.3, 87.5, 94.5);
  // toples tape
  tambah(rupa([[tabung(6.4, 6.4, 1.6, 30), '#e8467c', [-80, M + 17.6, 50]], [bola(6, 20, 12), '#fbf3df', [-80, M + 4, 50], [0, 0, 0], [1, .62, 1]], [bola(3, 14, 10), '#f3e6c4', [-77, M + 7.5, 51]]]), new T.Mesh(gabung([[tabung(6.6, 6.6, 17, 32), '#fff', [-80, M + 8.5, 50]]]), selaput('#d7f3f7', { op: .14, tepi: 2.2 }))); sil(-80, 50, 6.7, M, M + 18);
  // gula batu
  const gb = [[0, 0, 0], [3.3, 0, .6], [1.4, 3, .3], [-3.4, 0, 1]].map(([x, y, z], i) => [kotakB(3, 3, 3, .25), ['#fff', '#f8f4ee', '#fffdf8', '#f4f0ec'][i], [2 + x, M + 1.5 + y, 50 + z], [0, i * .3, 0]]); tambah(rupa(gb, { terima: true })); ktk(-3.2, 7, M, M + 3, 48, 52.5);
  // buku dan sendok
  tambah(rupa([[kotakB(26, 3, 18, .4), '#5b3fa8', [30, M + 1.5, 110], [0, .12, 0]], [kotak(25, 2.2, 17), '#fff8ea', [30.6, M + 1.5, 110.6], [0, .12, 0]], [bola(5, 24, 14), '#cfd6e2', [54, M + .9, 106], [0, .7, 0], [1, .22, 1.4]], [kapsul(.8, 24), '#cfd6e2', [66, M + .9, 118], [H, 0, -.75]]], { terima: true, b: { roughness: .3 } })); ktk(17, 43, M, M + 3, 101, 119);

  /* ===== tetesan air ===== */
  w.tetes = []; const mt = new T.MeshStandardMaterial({ color: '#c9f0ff', roughness: .03, transparent: true, opacity: .34, envMapIntensity: 2.2 }), geoT = bola(1, 28, 20);
  const tetes = (x, z, r, y) => { const o = new T.Group(), kulit = new T.Mesh(geoT, selaput('#a9e6ff', { op: .16, tepi: 2.1, wob: .03, pijar: .06 })), kilat = new T.Mesh(bola(.13, 10, 8), nyala('#ffffff')); kilat.position.set(-.38, .62, .5); kilat.scale.set(1.5, .8, .6); o.add(new T.Mesh(geoT, mt), kulit, kilat); o.children[0].castShadow = true; g.add(o); w.tetes.push({ g: o, p: V(x, y ?? M, z), v: V(), r, goy: 0, asal: [x, y ?? M, z, r] }); };
  tetes(-12, 62, 1.5); tetes(-6, 66, 1.3); tetes(-14, 72, 1.7); tetes(-3, 76, 1.2); tetes(-20, 66, 1.1); tetes(-52, 70, 1.6); tetes(20, 42, 1.4); tetes(-22, -20, 1.6, 0); tetes(8, -40, 1.8, 0); tetes(-48, -80, 1.5, 0);

  /* ===== kebun ===== */
  const tg = new T.PlaneGeometry(420, 330, 120, 96); tg.rotateX(-H); tg.translate(0, 0, -143); const tpz = tg.attributes.position, tw = new Float32Array(tpz.count * 3), cc = new T.Color();
  for (let i = 0; i < tpz.count; i++) { const x = tpz.getX(i), z = tpz.getZ(i); tpz.setY(i, tanahKebun(x, z) + (Math.abs(x) > 140 || z < -240 ? Math.sin(x * .03) * 3 + 2 : 0)); const d = diElips(kolam, x, z), jalan = Math.abs(x + 10 + Math.sin(z * .05) * 8) < 9 && z > -75; cc.set(d < 1.12 ? '#a58a5e' : jalan ? '#c9a878' : (Math.sin(x * .11) + Math.cos(z * .13) > .3 ? '#7a5334' : '#86603c')); tw.set([cc.r, cc.g, cc.b], i * 3); }
  tg.setAttribute('color', new T.BufferAttribute(tw, 3)); tg.computeVertexNormals(); const tn = new T.Mesh(tg, bahanButir('#fff', { vc: true, sehat: true, skala: .5, kuat: .6 })); tn.receiveShadow = true; tambah(tn);
  // air kolam
  const ka = new T.Mesh(new T.CircleGeometry(1, 60), bahanAir('#3aa7b8', .78)); ka.rotation.x = -H; ka.scale.set(kolam.rx * 1.02, kolam.rz * 1.02, 1); ka.position.set(kolam.cx, kolam.y, kolam.cz); ka.receiveShadow = true; tambah(ka);
  const batu = []; for (let i = 0; i < 44; i++) { const a = i / 44 * PI * 2, k = 1.05 + R() * .07, s = 1.4 + R() * 2.2; if (Math.abs(a - H) < .28) continue; const x = kolam.cx + Math.cos(a) * kolam.rx * k, z = kolam.cz + Math.sin(a) * kolam.rz * k; batu.push([bongkah(s, i, 1), ['#b9b2a6', '#9d978f', '#cfc6b6'][i % 3], [x, -.6, z], [i, i * 2, 0], [1.1, .7, 1]]); if (s > 2.4) sil(x, z, s * .8, -3, s * .55); }
  for (let i = 0; i < 46; i++) { const x = (R() - .5) * 250, z = -8 - R() * 220, s = .7 + R() * 2.2; if (diElips(kolam, x, z) < 1.4 || Math.hypot(x + 10, z + 4) < 16) continue; batu.push([bongkah(s, i + 60, 1), ['#b9b2a6', '#8d8780', '#cfc6b6'][i % 3], [x, tanahKebun(x, z) + s * .2, z], [i, i, i]]); if (s > 1.6) sil(x, z, s * .85, -3, tanahKebun(x, z) + s * .9); }
  tambah(rupa(batu, { terima: true, b: { roughness: .95 } }));
  // teratai
  const tr = [[18, -98, 6], [46, -112, 7], [8, -128, 6.5], [50, -140, 6], [24, -152, 7]], trg = []; for (const [x, z, r] of tr) { trg.push([new T.CylinderGeometry(r, r * .94, .3, 32, 1, false, .3, PI * 2 - .45), '#3f9e4d', [x, kolam.y + .2, z]], [cincin(r * .97, .16, PI * 2 - .45), '#6cc46c', [x, kolam.y + .36, z], [H, 0, H + .75 - .3]]); sil(x, z, r * .95, kolam.y - .5, kolam.y + .36); }
  for (const [x, z] of [[46, -112], [24, -152]]) for (let i = 0; i < 16; i++) trg.push([helai(2.6 - (i > 8 ? .7 : 0), 1.5, -.5), i > 8 ? '#fff' : '#ff9ec0', [x, kolam.y + .5, z], [-.35 - (i > 8 ? .5 : 0), i * .72, 0]]);
  tambah(rupa(trg, { terima: true, mat: bahanTanaman(400, { lunglai: 0 }) }));
  // buluh dan tetes gantung (gerbang ke dunia sel)
  tambah(rupa([[pipa([[30, -7, -128], [29, 8, -127], [30, 17, -126], [33, 19, -124]], .7, 24, 8), '#5aa552'], [pipa([[33, 19, -124], [36, 16, -120], [36, 10.5, -119]], .22, 14, 6), '#5aa552'], ...[[60, -150], [63, -146], [56, -154], [-4, -140], [-7, -136]].flatMap(([x, z], i) => [[pipa([[x, -5, z], [x + 1, 12, z], [x + 2, 24 + i, z + 1]], .5, 16, 7), '#5aa552'], [kapsul(1.4, 5), '#7a4b2a', [x + 2, 27 + i, z + 1]]])], { mat: bahanTanaman(60, { lunglai: .15 }) }));
  w.gantung = new T.Group(); w.gantung.position.set(36, 5.6, -119); w.gantung.add(new T.Mesh(bola(4.6, 34, 26), mt), new T.Mesh(bola(4.6, 34, 26), selaput('#8fe0ff', { op: .16, tepi: 1.8, wob: .1 }))); tambah(w.gantung);

  // tanaman kebun
  const batang = '#4c9a45', dn1 = '#3f9e46', dn2 = '#56b352';
  const gTomat = () => { const b = [[pipa([[0, 0, 0], [1, 14, .6], [-.6, 28, 0], [.6, 42, 0]], .95, 30, 8), batang]], q = benih(6); for (let i = 0; i < 12; i++) { const y = 6 + i * 2.9, a = i * 2.4; b.push([pipa([[0, y, 0], [Math.cos(a) * 4, y + 2.4, Math.sin(a) * 4], [Math.cos(a) * 8, y + 2, Math.sin(a) * 8]], .3, 10, 5), batang]); for (const [k, r] of [[5, .8], [5.5, -.8], [8, 0]]) b.push([helai(7.5, 4.6, .45), i % 2 ? dn1 : dn2, [Math.cos(a) * k, y + 2.1, Math.sin(a) * k], [0, H - a + r, 0]]); } for (let i = 0; i < 7; i++) { const a = i * 2 + .8, y = 9 + i * 4.2; b.push([bola(2.6, 18, 13), i % 3 ? '#e5383b' : '#ff8c2e', [Math.cos(a) * 4.4, y, Math.sin(a) * 4.4], [0, 0, 0], [1.08, .92, 1.08]]); } return gabung(b); };
  const gBayam = () => { const b = [], q = benih(8); for (let i = 0; i < 15; i++) b.push([helai(15 + q() * 7, 6.5, .5), i % 2 ? '#4cae4c' : '#3b9a4a', [0, .5, 0], [-1.05 + (i % 5) * .16, i * 2.4, 0]]); return gabung(b); };
  const gMatahari = () => { const b = [[pipa([[0, 0, 0], [.8, 20, 0], [0, 44, 1], [0, 54, 4]], 1.1, 24, 8), batang], [tabung(4.4, 3.4, 1.6, 26), '#6b3f1e', [0, 55, 6], [1.15, 0, 0]]]; for (let i = 0; i < 20; i++) { const a = i / 20 * PI * 2, q = new T.Matrix4().makeRotationX(1.15).multiply(new T.Matrix4().makeRotationY(a)); const h = helai(7.5, 2.8, .1).translate(0, .2, 3.6).applyMatrix4(q).translate(0, 55, 6); b.push([h, i % 2 ? '#ffc21f' : '#ffd74a']); } for (let i = 0; i < 7; i++) b.push([helai(14, 9, .5), dn1, [0, 8 + i * 5.5, 0], [-.25, i * 2.4, 0]]); return gabung(b); };
  const gCabai = () => { const b = [[pipa([[0, 0, 0], [.5, 9, 0], [0, 20, 0]], .7, 18, 7), batang]]; for (let i = 0; i < 16; i++) { const a = i * 2.4, y = 7 + i * .95; b.push([helai(8, 3.2, .45), i % 2 ? dn1 : dn2, [0, y, 0], [-.35, a, 0]]); if (i % 2) b.push([pipa([[Math.cos(a) * 4, y, Math.sin(a) * 4], [Math.cos(a) * 5, y - 2.4, Math.sin(a) * 5], [Math.cos(a) * 5.7, y - 5, Math.sin(a) * 5]], .55, 10, 7), i % 4 === 1 ? '#e5383b' : '#ff8c2e']); } return gabung(b); };
  const tanam = (f, list, tinggi, r) => { tambah(Object.assign(banyak(f(), bahanTanaman(tinggi), list.map(([x, z, s = 1]) => ({ p: [x, tanahKebun(x, z) - .2, z], r: [0, x * 1.7, 0], s })), true), { receiveShadow: true })); list.forEach(([x, z, s = 1]) => sil(x, z, r * s, -4, tinggi * s)); };
  tanam(gTomat, [[-70, -66, 1], [-100, -50, 1.1], [-108, -84, .95], [-80, -100, .9], [-52, -38, .85], [-118, -28, 1]], 44, 1.3);
  tanam(gBayam, [[60, -20], [78, -34], [98, -18], [68, -52], [112, -40, 1.1], [90, -70], [52, -64, .9], [-32, -150], [-46, -172, 1.1], [-20, -180], [-50, -200]], 22, 1.6);
  tanam(gMatahari, [[112, -120, 1], [98, -152, .9], [118, -176, 1.1], [-122, -128, 1], [-118, -184, 1.05], [84, -204, .95]], 60, 1.4);
  tanam(gCabai, [[-62, -118], [-100, -118], [30, -196, 1.1], [54, -190], [6, -206], [40, -216, 1.15], [-8, -52, .8], [30, -48, .9]], 24, 1);
  // rumput dan bunga kecil
  const bilah = (() => { const p = [], ix = []; for (let i = 0; i <= 4; i++) { const t = i / 4, wd = .42 * (1 - t * .92); p.push(-wd, t * 9, t * t * 1.3, wd, t * 9, t * t * 1.3); if (i < 4) ix.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); } const q = new T.BufferGeometry(); q.setAttribute('position', new T.Float32BufferAttribute(p, 3)); q.setIndex(ix); q.computeVertexNormals(); return q; })();
  const rl = []; let cb = 0; const penuh = (x, z) => diElips(kolam, x, z) < 1.18 || Math.abs(x + 10 + Math.sin(z * .05) * 8) < 11 && z > -75 || Math.hypot(x + 62, z + 52) < 10 || Math.hypot(x + 30, z + 98) < 14 || Math.hypot(x + 82, z + 146) < 26 || Math.hypot(x + 30, z + 30) < 7;
  while (rl.length < 2300 && cb++ < 9000) { const a = R(), x = (R() - .5) * 268, z = 6 - R() * 244; if (penuh(x, z) || Math.sin(x * .09) * Math.cos(z * .08) < -.12 && a < .8) continue; const s = .5 + R() * 1.15; rl.push({ p: [x, tanahKebun(x, z) - .3, z], r: [(R() - .5) * .3, R() * 7, (R() - .5) * .3], s: [s * 1.3, s, s], c: ['#63bd54', '#7fce5c', '#4aa84e', '#93d868'][rl.length % 4] }); }
  const rg = gabung([[bilah, '#fff']]); w.rumput = banyak(rg, bahanTanaman(9), rl); w.rumput.receiveShadow = true; tambah(w.rumput);
  const kb = [], gk = gabung([[pipa([[0, 0, 0], [.2, 3.4, 0], [0, 6.6, 0]], .14, 10, 5), batang], ...Array.from({ length: 6 }, (_, i) => [helai(1.9, 1.5, -.1), '#fff', [0, 6.6, 0], [-.25, i * 1.047, 0]]), [bola(.55, 10, 8), '#ffd23f', [0, 6.75, 0]]]);
  while (kb.length < 130) { const x = (R() - .5) * 262, z = 2 - R() * 236; if (!penuh(x, z)) kb.push({ p: [x, tanahKebun(x, z), z], r: [0, R() * 7, 0], s: .7 + R() * .7, c: ['#ff9ec0', '#fff', '#c9a9ff', '#ffb45c', '#8fd4ff'][kb.length % 5] }); } tambah(banyak(gk, bahanTanaman(7), kb));

  // pagar, papan titian, kompos, penyemprot
  const pg = []; for (let i = 0; i < 34; i++) { const x = -145 + i * 8.8; pg.push([kotakB(7.6, 62 + (i % 3) * 3, 2.4, .6), i % 2 ? '#fff' : '#f3ece2', [x, 26, -240]]); } for (let i = 0; i < 28; i++) for (const s of [-1, 1]) pg.push([kotakB(2.4, 62 + (i % 3) * 3, 7.6, .6), i % 2 ? '#fff' : '#f3ece2', [s * 148, 26, -236 + i * 8.8]]);
  pg.push([kotakB(300, 5, 2, .6), '#e2d5c3', [0, 42, -238]], [kotakB(300, 5, 2, .6), '#e2d5c3', [0, 14, -238]]); tambah(rupa(pg, { terima: true }));
  P.push({ t: 'r', x0: 27, x1: 37, z0: -62, z1: 16, y0: 0, y1: M }); const pn = Math.hypot(78, 50); const papan = rupa([[kotakB(10, 1.2, pn, .3), '#c98f58', [0, -.6, 0]], ...Array.from({ length: 15 }, (_, i) => [kotakB(10, .5, .9, .1), '#a8743f', [0, .1, (i - 7) * 6]])], { terima: true }); papan.position.set(32, 25, -23); papan.rotation.x = -Math.atan2(50, 78); tambah(papan);
  tambah(rupa([...[0, 1, 2, 3, 4].flatMap(i => [[kotakB(34, 4.6, 1.6, .4), '#a8743f', [98, 3 + i * 5.6, -84]], [kotakB(34, 4.6, 1.6, .4), '#a8743f', [98, 3 + i * 5.6, -112]], [kotakB(1.6, 4.6, 28, .4), '#94632f', [81, 3 + i * 5.6, -98]], [kotakB(1.6, 4.6, 28, .4), '#94632f', [115, 3 + i * 5.6, -98]]]), [bongkah(15, 4, 3), '#4b3220', [98, 17, -98], [0, 0, 0], [1.05, .8, .85]], ...Array.from({ length: 22 }, (_, i) => [i % 3 ? helai(5, 3, .4) : bola(1.4, 8, 6), ['#e59a3b', '#7aa53d', '#d9542b', '#f4e3b5'][i % 4], [88 + R() * 20, 28 + R() * 1.5, -106 + R() * 16], [R(), R() * 7, 0]])], { terima: true, b: { side: 2 } })); ktk(80, 116, -4, 27, -113, -83);
  w.semprot = new T.Group(); w.semprot.add(rupa([[putaran([[0, 0], [7, 0], [7.6, 1.4], [7.6, 19], [3, 25], [2.4, 26], [2.4, 29], [0, 29]], 28), '#c9b8f2'], [kotakB(5, 6, 9, 1), '#5b3fa8', [0, 31, 1]], [tabung(1, 1.5, 5), '#5b3fa8', [0, 32, 7], [H, 0, 0]], [kotakB(1.6, 7, 2, .6), '#e8467c', [0, 27, 5.4], [.5, 0, 0]], [tabung(7.7, 7.7, 9, 28), '#fff', [0, 11, 0]], [kerucut(2.6, 4.4, 3), '#ffd23f', [0, 11.4, 7.4], [0, 0, 0], [1, 1, .15]], [kotakB(.5, 1.6, .3, .1), '#2a2735', [0, 11.4, 7.9]], [bola(.3), '#2a2735', [0, 10.1, 7.9]]], { terima: true })); w.semprot.position.set(-58, 0, -150); w.semprot.rotation.y = .5; tambah(w.semprot); sil(-58, -150, 7.6, -2, 29);
  // lubang akar (gerbang tanah), daun rendah (gerbang daun)
  const la = [[cincin(6.5, 1.5, PI * 2, 24), '#6b452a', [-30, .1, -98], [H, 0, 0], [1, 1, .7]], [new T.CircleGeometry(6.2, 28), '#1c0f0c', [-30, .32, -98], [-H, 0, 0]]]; for (let i = 0; i < 6; i++) { const a = i * 1.05; la.push([pipa([[-30 + Math.cos(a) * 10, .4, -98 + Math.sin(a) * 10], [-30 + Math.cos(a + .3) * 6, 2, -98 + Math.sin(a + .3) * 6], [-30 + Math.cos(a + .5) * 3, -1, -98 + Math.sin(a + .5) * 3]], .5, 14, 6), '#ead2ac']); } tambah(rupa(la, { terima: true }));
  w.daunG = new T.Mesh(gabung([[helai(17, 11, .12, 12), '#5cc35a']]), bahanTanaman(400, { lunglai: 0 })); w.daunG.position.set(-68, 1.5, -58); w.daunG.rotation.y = .9; w.daunG.castShadow = true; tambah(w.daunG);
  // batu berlumut (beruang air)
  const bl = []; for (let i = 0; i < 120; i++) { const a = R() * 7, r = Math.sqrt(R()) * 5; bl.push([kerucut(.25, 1 + R() * .8, 5), ['#5fae3d', '#7fc850', '#4c9a3b'][i % 3], [66 + Math.cos(a) * r, 2.6 + Math.sqrt(Math.max(0, 1 - r * r / 40)) * 1, -82 + Math.sin(a) * r]]); } tambah(rupa([[bongkah(6.6, 91, 2, .1), '#9d978f', [66, -.6, -82], [0, 0, 0], [1.1, .62, 1.1]], ...bl], { terima: true })); sil(66, -82, 6, -4, 3.2);

  // kota di cakrawala
  const kt = []; for (let i = 0; i < 46; i++) { const a = -PI + i / 45 * PI, d = 470 + R() * 90, h = 60 + R() * 150, l = 24 + R() * 26, x = Math.cos(a) * d, z = -100 + Math.sin(a) * d; const c = ['#9fc4d8', '#b7d3e2', '#8fb4cc', '#c9b8e6'][i % 4]; kt.push(i % 4 === 0 ? [putaran([[0, 0], [l * .5, 0], [l * .4, h * .7], [l * .7, h * .8], [l * .3, h * .9], [2, h], [2, h * 1.25], [0, h * 1.25]], 14), c, [x, 0, z]] : i % 4 === 1 ? [kapsul(l * .5, h), c, [x, h * .4, z]] : [kotakB(l, h, l, 5), c, [x, h / 2, z], [0, a, 0]]); }
  for (let i = 0; i < 24; i++) { const a = -PI + i / 23 * PI; kt.push([bola(70, 14, 8), i % 2 ? '#7fb48a' : '#8fc096', [Math.cos(a) * 400, -28, -100 + Math.sin(a) * 400], [0, 0, 0], [1.3, .9 + (i % 3) * .2, 1]]); } tambah(rupa(kt, { bayang: false, b: { roughness: 1 } }));

  // debu cahaya di dapur, kupu-kupu di kebun sehat
  w.debu = kabutTitik(140, 90, 44, 70, '#fff3cf', .35, .5); w.debu.position.set(-5, M + 24, 70); tambah(w.debu);
  w.kupu = []; for (let i = 0; i < 9; i++) { const k = new T.Group(), c = ['#ff9ec0', '#ffd23f', '#8fd4ff', '#c9a9ff'][i % 4]; for (const s of [-1, 1]) { const q = new T.Group(), sy = rupa([[helai(2.6, 1.8, 0), c, [0, 0, 0], [0, s * 1, 0]], [helai(1.8, 1.4, 0), c, [0, 0, 0], [0, s * 2.1, 0]]], { b: { side: 2 }, bayang: false }); q.add(sy); q.userData.s = s; k.add(q); } k.add(rupa([[kapsul(.16, 1.6), '#2a2735', [0, 0, .1], [H, 0, 0]]], { bayang: false })); k.userData.f = i * 2.3; g.add(k); w.kupu.push(k); }

  /* ===== tokoh ===== */
  const nenek = buatOrang({ kulit: '#b98058', rambut: '#d9d5cf', gaya: 'sanggul', baju: '#7a4bd0', aksen: '#ffd23f', celana: '#4a2f8f', sepatu: '#8a5a34', celemek: '#fff3dd' }); nenek.scale.setScalar(47); nenek.position.set(-56, 0, 152); nenek.rotation.y = PI - .15; g.add(nenek);
  const darma = buatOrang({ kulit: '#a8714a', rambut: '#6a5f58', gaya: 'caping', baju: '#3f9e6a', aksen: '#e2bf72', celana: '#3d4a63', sepatu: '#d9542b' }); darma.scale.setScalar(46); darma.position.set(-88, 0, -164); darma.rotation.y = .5; g.add(darma); sil(-93, -160, 7, -2, 30); sil(-81, -166, 7, -2, 30);
  const bada = buatSemut(); bada.position.set(4, M, 58); bada.rotation.y = -.9; g.add(bada); const lila = buatKepik(); lila.position.set(-30, tanahKebun(-30, -30), -30); lila.rotation.y = .6; g.add(lila);
  w.orang = [nenek, darma];
  w.npc = { bada: { g: bada, p: V(4, M, 58), r: 5 }, nenek: { g: nenek, p: V(-54, M, 112), r: 9, jauh: 1 }, lila: { g: lila, p: V(-30, tanahKebun(-30, -30), -30), r: 5.5 }, darma: { g: darma, p: V(-76, 0, -143), r: 10, jauh: 1 } };

  w.air = (x, z) => diElips(genangan, x, z, .98) < 1 ? genangan : diElips(kolam, x, z) < 1 ? kolam : null;
  w.licin = (x, z) => diElips(w.sabun, x, z) < 1 || w.sabunExtra && Math.hypot(x - w.sabunExtra.x, z - w.sabunExtra.z) < 7;
  w.tanahDasar = tanahKebun;
  w.batas = p => { if (p.z < 26) { p.x = clamp(p.x, -143, 143); p.z = Math.max(p.z, -234); } p.y = Math.min(p.y, p.z > 26 ? 180 : 130); };

  let siul = 0;
  w.tik = (dt, t) => {
    const s = U.sehat.value; w.lensa.material.opacity = .4 + Math.sin(t * 3) * .15; w.sinar.material.opacity = .1 + Math.sin(t * 3) * .05;
    nenek.userData.kepala.rotation.set(Math.sin(t * .6) * .05 + .28, Math.sin(t * .35) * .18, 0); nenek.userData.ra.rotation.x = -.9 + Math.sin(t * 1.4) * .12; nenek.userData.la.rotation.x = -.8;
    darma.userData.kepala.rotation.set(.32 + Math.sin(t * .5) * .05, Math.sin(t * .3) * .15, 0); darma.userData.ra.rotation.x = -.5 + Math.sin(t) * .06;
    bada.userData.tik(dt, t); lila.position.y = tanahKebun(-30, -30) + Math.abs(Math.sin(t * 2)) * .1; w.gantung.scale.set(1 + Math.sin(t * 1.7) * .015, 1 - Math.sin(t * 1.7) * .02, 1 + Math.sin(t * 1.7) * .015);
    w.kupu.forEach((k, i) => { k.visible = s > .28 + i * .07 && G.gelap < .5; if (!k.visible) return; const a = t * .22 + k.userData.f; k.position.set(Math.sin(a) * (40 + i * 9) - 10, 13 + Math.sin(a * 3.1) * 6 + i, -95 + Math.cos(a * 1.3) * (45 + i * 8)); k.rotation.y = a + (i % 2 ? 1 : 2); k.children[0].rotation.z = Math.sin(t * 13 + i) * .9; k.children[1].rotation.z = -Math.sin(t * 13 + i) * .9; });
    tetesan(w, dt);
  };
  return w;
}

/** Tetesan air: didorong pemain, saling menyatu, melambat. */
function tetesan(w, dt) {
  const p = G.P; if (!p) return;
  for (const d of w.tetes) {
    const jarak = Math.hypot(p.pos.x - d.p.x, p.pos.z - d.p.z), hit = d.r + .55;
    if (G.aktif === w && !p.naik && jarak < hit && Math.abs(p.pos.y - d.p.y) < d.r * 1.6) { const nx = (d.p.x - p.pos.x) / (jarak || 1), nz = (d.p.z - p.pos.z) / (jarak || 1), k = (hit - jarak); d.p.x += nx * k; d.p.z += nz * k; d.v.x += nx * (4 + p.laju * .5) * dt * 9; d.v.z += nz * (4 + p.laju * .5) * dt * 9; if (d.goy < .3) { d.goy = 1; pancar('dorongTetes', d); } p.pos.x -= nx * k * .25; p.pos.z -= nz * k * .25; }
    d.p.x += d.v.x * dt; d.p.z += d.v.z * dt; d.v.multiplyScalar(Math.exp(-1.7 * dt)); d.goy *= Math.exp(-2.4 * dt);
    const y = w.tinggi(d.p.x, d.p.y + 1, d.p.z); d.p.y = lerp(d.p.y, y, 1 - Math.exp(-8 * dt));
    if (w.air(d.p.x, d.p.z) && Math.abs(d.p.y - y) < 1 || d.p.z > 121 && d.asal[1] || Math.abs(d.p.x) > 94 && d.asal[1]) { d.p.set(d.asal[0], d.asal[1], d.asal[2]); d.v.set(0, 0, 0); }
    const g = Math.sin(U.t.value * 17) * d.goy * .12; d.g.position.set(d.p.x, d.p.y + d.r * .82, d.p.z); d.g.scale.set(d.r * (1.06 + g), d.r * (.87 - g), d.r * (1.06 + g));
  }
  for (let i = 0; i < w.tetes.length; i++) for (let j = i + 1; j < w.tetes.length; j++) {
    const a = w.tetes[i], b = w.tetes[j]; if (Math.abs(a.p.y - b.p.y) > 2 || Math.hypot(a.p.x - b.p.x, a.p.z - b.p.z) > (a.r + b.r) * .97) continue;
    const r = Math.min(3.4, Math.cbrt(a.r ** 3 + b.r ** 3)); a.p.lerp(b.p, b.r ** 3 / (a.r ** 3 + b.r ** 3)); a.v.add(b.v).multiplyScalar(.4); a.r = r; a.goy = 2.4;
    b.p.set(b.asal[0], b.asal[1], b.asal[2]); if (b.p.distanceTo(a.p) < 6) { b.p.x -= 9; b.p.z += acak(-6, 6); } b.r = b.asal[3]; b.v.set(0, 0, 0); pancar('gabung', a.p.clone());
  }
}
