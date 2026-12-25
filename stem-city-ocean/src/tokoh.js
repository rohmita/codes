import * as THREE from 'three';
import { bag, gabung, bahan, mesh, sin, cos, abs, max, min, PI, damp, sudutDamp, clamp } from './util.js';

const V = bahan();
/** Raka, Dina, dan warga dibuat dari resep yang sama. Tinggi sekitar 1,65. */
export function buatTokoh({ kulit = '#a86f49', rambut, hijab, topi, caping, kuncir, sanggul, kacamata, baju = '#ff6b57', celana = '#0b2f45', aksen = '#12b5a6', jabrik, kecil }) {
  const g = new THREE.Group(), T = { g, tubuh: new THREE.Group() }; g.add(T.tubuh); const mBaju = bahan({ warna: baju }), W = '#ffffff'; T.mBaju = mBaju;
  const badan = mesh(gabung([bag('cap', [.235, .3, 6, 16], W, [0, .92, 0], [0, 0, 0], [1.05, 1, .82])]), mBaju);
  const alat = mesh(gabung([bag('tor', [.236, .032, 6, 22], aksen, [0, .74, 0], [PI / 2, 0, 0], [1.06, .84, 1.4]), bag('rb', [.06, .42, .06, .02], aksen, [-.13, .95, .165]), bag('rb', [.06, .42, .06, .02], aksen, [.13, .95, .165])]), V);
  T.tubuh.add(badan, alat);
  const tabung = T.tabung = mesh(gabung([bag('cap', [.085, .34, 5, 12], '#ffc94a', [-.1, .95, -.27]), bag('cap', [.085, .34, 5, 12], '#ffc94a', [.1, .95, -.27]), bag('rb', [.36, .1, .1, .03], '#24404f', [0, .93, -.24]), bag('cyl', [.03, .03, .12, 8], '#c7d5da', [0, 1.24, -.27])]), V); T.tubuh.add(tabung);
  // kepala
  const k = [], K = T.kepala = new THREE.Group(); K.position.y = 1.36; T.tubuh.add(K);
  k.push(bag('sph', [.265, 22, 18], kulit, [0, .16, 0], [0, 0, 0], [1.04, 1, .98]), bag('sph', [.03, 8, 6], kulit, [0, .12, .265]));
  for (const s of [-1, 1]) { k.push(bag('sph', [.047, 12, 10], '#141018', [s * .1, .175, .228], [0, 0, 0], [1, 1.25, .7]), bag('sph', [.016, 8, 6], W, [s * .1 + .014, .197, .262]), bag('sph', [.034, 10, 8], '#ff8f86', [s * .168, .095, .19], [0, 0, 0], [1, .7, .5])); if (!hijab) k.push(bag('sph', [.052, 10, 8], kulit, [s * .272, .15, 0])); }
  k.push(bag('tor', [.055, .013, 6, 14, PI], '#a8323a', [0, .088, .243], [.25, 0, PI]));
  if (kacamata) for (const s of [-1, 1]) k.push(bag('tor', [.07, .011, 6, 18], '#24404f', [s * .1, .175, .262]));
  if (hijab) k.push(bag('sph', [.31, 22, 16], hijab, [0, .175, -.05], [0, 0, 0], [1.03, 1.03, .98]), bag('tor', [.235, .06, 10, 26], hijab, [0, .16, .1], [0, 0, 0], [1, 1.06, 1.1]), bag('cone', [.33, .34, 18], hijab, [0, -.09, .0], [0, 0, 0], [1, 1, .85]));
  if (rambut) { k.push(bag('hem', [.283, 20, 9], rambut, [0, .185, -.022], [-.28, 0, 0], [1.05, 1.03, 1.02])); if (jabrik) for (let i = 0; i < 13; i++) k.push(bag('cone', [.07, .17, 5], rambut, [sin(i * 2.4) * .19, .37 + cos(i * 1.7) * .035, cos(i * 2.4) * .16 - .02], [cos(i * 2.4) * .8, 0, -sin(i * 2.4) * .9])); if (kuncir) for (const s of [-1, 1]) k.push(bag('sph', [.1, 10, 8], rambut, [s * .3, .24, -.06]), bag('tor', [.05, .02, 5, 10], '#ff6b57', [s * .24, .24, -.05], [0, PI / 2, 0])); if (sanggul) k.push(bag('sph', [.13, 12, 10], rambut, [0, .38, -.18])); }
  if (topi) k.push(bag('cyl', [.26, .25, .12, 20], topi, [0, .39, -.02]), bag('cyl', [.3, .28, .06, 20], topi, [0, .46, -.02]), bag('box', [.3, .025, .16], '#0f4c6b', [0, .345, .23]), bag('sph', [.035, 8, 6], '#ffc94a', [0, .42, .24])); if (caping) k.push(bag('cone', [.5, .26, 20], '#e2c078', [0, .44, 0]));
  K.add(mesh(gabung(k), V));
  const helm = T.helm = new THREE.Mesh(new THREE.SphereGeometry(.4, 24, 16), new THREE.MeshPhongMaterial({ color: '#c8f8ff', transparent: true, opacity: .2, shininess: 160, specular: '#ffffff', depthWrite: false })); helm.position.set(0, .15, 0); helm.renderOrder = 4; K.add(helm); const cin = T.cincin = mesh(gabung([bag('tor', [.25, .05, 8, 22], aksen, [0, -.17, 0], [PI / 2, 0, 0])]), V); K.add(cin);
  // anggota gerak
  const lengan = s => { const p = new THREE.Group(); p.position.set(s * .29, 1.13, 0); const a = mesh(gabung([bag('cap', [.078, .3, 5, 10], W, [s * .03, -.19, 0])]), mBaju), t = mesh(gabung([bag('sph', [.08, 10, 8], kulit, [s * .03, -.43, 0]), bag('tor', [.076, .02, 6, 12], aksen, [s * .03, -.35, 0], [PI / 2, 0, 0])]), V); p.add(a, t); T.tubuh.add(p); return p; };
  const kaki = s => { const p = new THREE.Group(); p.position.set(s * .115, .68, 0); p.add(mesh(gabung([bag('cap', [.1, .36, 5, 10], celana, [0, -.26, 0]), bag('rb', [.17, .12, .28, .05], '#f7fbfa', [0, -.61, .04])]), V)); const f = mesh(gabung([bag('box', [.24, .035, .5], '#12b5a6', [0, -.66, .22]), bag('box', [.03, .05, .46], '#0f4c6b', [0, -.64, .22])]), V); f.visible = false; p.add(f); T.tubuh.add(p); p.sirip = f; return p; };
  T.lkn = lengan(1); T.lkr = lengan(-1); T.kkn = kaki(1); T.kkr = kaki(-1);
  T.tiup = new THREE.Vector3(); let fz = 0, rx = 0; if (kecil) g.scale.setScalar(.82); T.skala = kecil ? .82 : 1;
  /** mode: jalan, renang, duduk, joget; laju dalam m/detik; menyelam: helm dan sirip dipakai */
  T.gerak = (t, dt, { mode = 'jalan', laju = 0, selam = false, pitch = 0, udara = false, lambai = false }) => {
    helm.visible = cin.visible = selam; T.kkn.sirip.visible = T.kkr.sirip.visible = mode === 'renang'; tabung.visible = selam || mode === 'renang';
    fz += dt * (mode === 'renang' ? 3 + laju * .9 : laju * 2.2); const B = T.tubuh; let a = 0, l1 = 0, l2 = 0, k1 = 0, k2 = 0, z1 = .12, z2 = -.12, y = 0, target = 0;
    if (mode === 'jalan') { const A = clamp(laju / 5) * .85; k1 = sin(fz) * A; k2 = -k1; l1 = -k1 * .9; l2 = k1 * .9; y = abs(cos(fz)) * A * .06; if (udara) { l1 = l2 = -2.4; k1 = .4; k2 = -.3; } if (laju < .1) { y = sin(t * 2) * .008; l1 = l2 = sin(t * 2) * .03; } }
    else if (mode === 'renang') { const m = clamp(laju / 3); target = lerpR(.25, PI / 2 + pitch, m); k1 = sin(fz * 1.6) * .42; k2 = -k1; l1 = lerpR(-.4 + sin(t * 1.5) * .2, -2.8 + sin(fz) * .5, m); l2 = lerpR(-.4 - sin(t * 1.5) * .2, -2.8 - sin(fz) * .5, m); z1 = .5 - m * .3; z2 = -z1; y = sin(t * 1.4) * .05 * (1 - m); }
    else if (mode === 'duduk') { k1 = k2 = -1.5; l1 = l2 = -1.1; y = -.42; } else if (mode === 'joget') { k1 = max(0, sin(t * 7)) * -.7; k2 = max(0, -sin(t * 7)) * -.7; l1 = -2.4 + sin(t * 7) * .6; l2 = -2.4 - sin(t * 7) * .6; y = abs(sin(t * 7)) * .12; a = sin(t * 3.5) * .5; }
    if (lambai) { l2 = -2.7; z2 = -.3 + sin(t * 9) * .35; }
    rx = damp(rx, target, 6, dt); B.rotation.set(rx, a, 0); B.position.y = y + (mode === 'renang' ? sin(rx) * .1 : 0); B.position.z = mode === 'renang' ? -sin(rx) * .85 : 0; if (mode === 'renang') B.position.y += sin(rx) * .75;
    const d = (o, x, z) => { o.rotation.x = damp(o.rotation.x, x, 14, dt); if (z != null) o.rotation.z = damp(o.rotation.z, z, 14, dt); }; d(T.lkn, l1, z1); d(T.lkr, l2, z2); d(T.kkn, k1); d(T.kkr, k2); K.rotation.x = damp(K.rotation.x, mode === 'renang' ? -rx * .62 : 0, 8, dt);
  };
  return T;
}
const lerpR = (a, b, t) => a + (b - a) * t;
export const RUPA = {
  raka: { kulit: '#b97f55', rambut: '#17131c', jabrik: 1, baju: '#ff7a3d', celana: '#0b2f45', aksen: '#12a594' },
  dina: { kulit: '#c98f63', hijab: '#ffd23f', baju: '#12b594', celana: '#5a3b8f', aksen: '#ff6b57' },
};

/** Zetta: bola putih berwajah layar, kini dengan cincin baling-baling untuk laut. */
export function buatZetta(scene) {
  const Z = { g: new THREE.Group(), wajah: 'senang', bicara: 0 }, g = Z.g; scene.add(g); const mB = Z.mBadan = bahan({ warna: '#ffffff' }), W = '#ffffff';
  g.add(mesh(gabung([bag('sph', [.36, 26, 20], W, [0, .42, 0], [0, 0, 0], [1.08, .94, 1]), bag('sph', [.24, 20, 16], W, [0, -.06, 0], [0, 0, 0], [1, 1.12, 1])]), mB), mesh(gabung([bag('tor', [.215, .05, 8, 24], '#6fd8cc', [0, .12, 0], [PI / 2, 0, 0]), ...[-1, 1].flatMap(s => [bag('cyl', [.12, .12, .1, 18], '#ff9a6b', [s * .4, .42, 0], [0, 0, PI / 2]), bag('cyl', [.07, .07, .12, 14], '#8fe6da', [s * .42, .42, 0], [0, 0, PI / 2])]), bag('cyl', [.018, .018, .22, 8], '#ff9a6b', [0, .86, 0]), bag('rb', [.6, .46, .16, .1, 3], '#ff9a6b', [0, .42, .255])]), V));
  Z.bola = new THREE.Mesh(new THREE.SphereGeometry(.065, 12, 10), new THREE.MeshBasicMaterial({ color: '#8ff5e6' })); Z.bola.position.y = 1; g.add(Z.bola);
  const c = document.createElement('canvas'); c.width = 256; c.height = 192; const x = c.getContext('2d'), tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; const layar = new THREE.Mesh(new THREE.SphereGeometry(.372, 24, 14, PI / 2 - .78, 1.56, PI / 2 - .56, 1.08), new THREE.MeshBasicMaterial({ map: tx })); layar.position.set(0, .42, .012); layar.scale.set(1.06, .94, 1.02); g.add(layar);
  const tk = [-1, 1].map(s => { const m = mesh(new THREE.SphereGeometry(.085, 12, 10), new THREE.MeshLambertMaterial({ color: '#fff' })); g.add(m); m.s = s; return m; });
  Z.baling = mesh(gabung([bag('tor', [.2, .025, 6, 20], '#ff9a6b'), ...[0, 1, 2].map(i => bag('box', [.36, .05, .015], '#6fd8cc', [0, 0, 0], [.4, 0, i * PI / 3]))]), V); Z.baling.position.set(0, .02, -.32); g.add(Z.baling);
  Z.jet = new THREE.Mesh(new THREE.ConeGeometry(.12, .4, 12, 1, true), new THREE.MeshBasicMaterial({ color: '#8ff5e6', transparent: true, opacity: .45, depthWrite: false })); Z.jet.position.y = -.48; Z.jet.rotation.x = PI; g.add(Z.jet);
  Z.lampu = new THREE.SpotLight('#fff4dc', 0, 46, .62, .55, 1.1); scene.add(Z.lampu, Z.lampu.target); Z.senter = false; Z.pijar = new THREE.PointLight('#9fefff', 0, 9, 1.4); g.add(Z.pijar);
  let kunci = '';
  const gambar = (w, kedip, mulut) => { const k = w + kedip + mulut; if (k === kunci) return; kunci = k; x.fillStyle = '#06202b'; x.fillRect(0, 0, 256, 192); x.strokeStyle = x.fillStyle = '#9ff6e8'; x.lineWidth = 9; x.lineCap = 'round'; const mt = (X, h) => { x.beginPath(); x.roundRect(X - 15, 78 - h / 2, 30, h, 14); x.fill(); };
    if (w === 'girang') for (const X of [80, 176]) { x.beginPath(); x.arc(X, 88, 19, PI, 0); x.stroke(); } else if (w === 'pikir') { mt(80, 14); mt(176, 44); } else if (kedip) for (const X of [80, 176]) { x.beginPath(); x.moveTo(X - 15, 80); x.lineTo(X + 15, 80); x.stroke(); } else { mt(80, w === 'kaget' ? 56 : 44); mt(176, w === 'kaget' ? 56 : 44); }
    x.beginPath(); if (mulut) x.ellipse(128, 128, 15, 5 + mulut * 5, 0, 0, 7), x.fill(); else if (w === 'kaget') x.arc(128, 132, 10, 0, 7), x.fill(); else if (w === 'sedih') x.arc(128, 146, 17, PI * 1.15, PI * 1.85), x.stroke(); else x.arc(128, 112, 20, PI * .12, PI * .88), x.stroke(); tx.needsUpdate = true; };
  const v = new THREE.Vector3(); let sampai = 0; Z.rasa = (w, dtk = 3) => { Z.wajah = w; sampai = performance.now() + dtk * 1000; };
  Z.perbarui = (t, dt, pos, hadap, air, lihat, melompat) => {
    v.set(pos.x - cos(hadap) * 1.75 + sin(hadap) * .3, pos.y + (air ? .8 : 1.15) + sin(t * 1.9) * .1, pos.z + sin(hadap) * 1.75 + cos(hadap) * .3); const jrk = g.position.distanceTo(v); if (jrk > 40) g.position.copy(v); else g.position.lerp(v, 1 - Math.exp(-dt * (3.2 + min(jrk, 8) * .5)));
    g.rotation.y = sudutDamp(g.rotation.y, lihat ?? hadap, 5, dt); g.rotation.z = sin(t * 1.3) * .05; g.rotation.x = clamp(jrk * .06, 0, .4); if (Z.joget) { g.rotation.y = t * 6; g.position.y += abs(sin(t * 7)) * .3; }
    if (performance.now() > sampai) Z.wajah = 'senang'; Z.bicara = max(0, Z.bicara - dt); gambar(Z.wajah, t % 4.3 < .13, Z.bicara > 0 ? 1 + Math.floor(t * 9) % 3 : 0);
    for (const m of tk) m.position.set(m.s * .42, -.02 + sin(t * 2.4 + m.s) * .06, .1); Z.baling.rotation.z += dt * (air ? 14 : 3); Z.jet.visible = !air; Z.jet.scale.y = 1 + sin(t * 20) * .15;
    Z.lampu.intensity = damp(Z.lampu.intensity, Z.senter ? 170 : 0, 5, dt); Z.pijar.intensity = damp(Z.pijar.intensity, Z.senter ? 9 : air ? 1.6 : 0, 4, dt); Z.lampu.position.copy(g.position).y += .6;
  };
  Z.sorot = (px, py, pz) => Z.lampu.target.position.set(px, py, pz);
  return Z;
}

// ---------- Kendaraan ----------
export const KENDARAAN = {
  pari: { nama: 'Pari-1', jenis: 'kapal selam', laju: 17, ngebut: 27, r: 2.6 },
  jetski: { nama: 'Todak', jenis: 'jetski', laju: 21, ngebut: 32, r: 1.4 },
  kepiting: { nama: 'Robo-Kepiting', jenis: 'robot kepiting', laju: 9, ngebut: 14, r: 2 },
  skuter: { nama: 'Skuter Selam', jenis: 'skuter selam', laju: 11, ngebut: 15, r: .8 },
};
export function buatKendaraan(jenis, warna) {
  const g = new THREE.Group(), K = { g, ...KENDARAAN[jenis], jenis, arah: 0, pitch: 0, v: 0 }, mB = K.mBadan = bahan({ warna: warna || { pari: '#ff6b57', jetski: '#ffc94a', kepiting: '#ff7a4a', skuter: '#ffc94a' }[jenis] }), W = '#ffffff', N = '#0f3f58', kaca = new THREE.MeshPhongMaterial({ color: '#b8f6ff', transparent: true, opacity: .27, shininess: 160, specular: '#fff', depthWrite: false });
  if (jenis === 'pari') {
    g.add(mesh(gabung([bag('sph', [1, 26, 14], (x, y) => y < -.12 ? '#e9f3f2' : W, [0, 0, -.2], [0, 0, 0], [1.35, .62, 2.1]), bag('cone', [.4, 1.6, 8], W, [0, 0, -2.6], [-PI / 2, 0, 0]), ...[-1, 1].map(s => bag('cap', [.14, .7], '#e9f3f2', [s * .75, -.05, 1.75], [PI / 2, 0, s * -.2]))]), mB));
    K.sayap = [-1, 1].map(s => { const p = new THREE.Group(); p.position.set(s * 1.05, 0, -.2); p.add(mesh(gabung([bag('cone', [1.05, 2.5, 6], (x, y) => y < 0 ? '#e9f3f2' : W, [s * 1.1, 0, -.1], [0, s * .28, s * -PI / 2], [1.2, 1, .17]), bag('sph', [.1, 8, 6], '#ffc94a', [s * 2.3, 0, -.4])]), mB)); g.add(p); p.s = s; return p; });
    const kk = new THREE.Mesh(new THREE.SphereGeometry(.82, 22, 12, 0, PI * 2, 0, PI * .55), kaca); kk.position.set(0, .25, .25); kk.scale.set(1, .98, 1.3); kk.renderOrder = 4; g.add(kk);
    g.add(mesh(gabung([bag('tor', [.84, .08, 8, 26], N, [0, .3, .25], [PI / 2, 0, 0], [1, 1.28, 1]), bag('tor', [.42, .08, 8, 20], N, [0, .05, -3.2]), bag('sph', [.17, 10, 8], '#fff6c8', [-.45, -.12, 1.82]), bag('sph', [.17, 10, 8], '#fff6c8', [.45, -.12, 1.82])]), V)); K.baling = mesh(gabung([0, 1].map(i => bag('box', [.76, .12, .04], '#ffc94a', [0, 0, 0], [.4, 0, i * PI / 2]))), V); K.baling.position.set(0, .05, -3.2); g.add(K.baling); K.kursi = [0, -.35, .1]; K.duduk = 'duduk';
  } else if (jenis === 'jetski') {
    g.add(mesh(gabung([bag('sph', [1, 20, 12], W, [0, .15, 0], [0, 0, 0], [.55, .42, 1.6]), bag('rb', [.42, .4, 1.1, .12], W, [0, .55, -.35])]), mB), mesh(gabung([bag('rb', [.4, .12, 1, .05], N, [0, .78, -.35]), bag('box', [.9, .07, .07], N, [0, 1.12, .45]), bag('cyl', [.05, .08, .6, 8], N, [0, .88, .5], [-.3, 0, 0]), bag('box', [1.14, .07, 2.4], '#ffffff', [0, .06, 0]), bag('cone', [.06, .9, 8], '#dfeef0', [0, .3, 1.85], [PI / 2, 0, 0])]), V)); K.kursi = [0, .2, -.35]; K.duduk = 'duduk';
  } else if (jenis === 'kepiting') {
    g.add(mesh(gabung([bag('sph', [1, 22, 14], W, [0, 1.25, 0], [0, 0, 0], [1.5, .55, 1.15])]), mB), mesh(gabung([bag('tor', [.72, .09, 8, 24], N, [0, 1.62, .05], [PI / 2, 0, 0]), ...[-1, 1].flatMap(s => [bag('cyl', [.05, .05, .6, 6], N, [s * .55, 1.9, .8]), bag('sph', [.17, 10, 8], '#ffffff', [s * .55, 2.25, .8]), bag('sph', [.09, 8, 6], '#10131c', [s * .55, 2.27, .93]), bag('cap', [.13, .7], N, [s * 1.35, 1.15, 1.1], [PI / 2, 0, s * -.4])])]), V)); for (const s of [-1, 1]) g.add(mesh(gabung([bag('sph', [.42, 14, 10], W, [s * 1.45, 1.2, 1.8], [0, 0, 0], [.75, .7, 1.1]), bag('cone', [.16, .5, 8], W, [s * 1.33, 1.2, 2.3], [PI / 2, 0, 0]), bag('cone', [.12, .42, 8], W, [s * 1.6, 1.2, 2.25], [PI / 2, 0, 0])]), mB));
    K.kaki = []; for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { const p = new THREE.Group(); p.position.set(s * 1.1, 1.15, -.65 + i * .6); p.add(mesh(gabung([bag('cap', [.09, .75], N, [s * .4, .12, 0], [0, 0, s * -1.2]), bag('cone', [.1, 1.35, 7], '#ffc94a', [s * .95, -.45, 0], [PI, 0, s * .15])]), V)); p.f = (i + (s > 0 ? .5 : 0)) * PI; g.add(p); K.kaki.push(p); }
    const kk = new THREE.Mesh(new THREE.SphereGeometry(.74, 20, 12, 0, PI * 2, 0, PI / 2), kaca); kk.position.set(0, 1.62, .05); kk.scale.y = 1.5; kk.renderOrder = 4; g.add(kk); K.kursi = [0, .85, 0]; K.duduk = 'duduk';
  } else { g.add(mesh(gabung([bag('cap', [.2, .6, 6, 14], W, [0, 0, .9], [PI / 2, 0, 0])]), mB), mesh(gabung([bag('tor', [.27, .05, 8, 20], N, [0, 0, .38]), bag('cap', [.03, .55], N, [0, 0, .62], [0, 0, PI / 2]), bag('sph', [.12, 10, 8], '#fff6c8', [0, 0, 1.35])]), V)); K.baling = mesh(gabung([0, 1].map(i => bag('box', [.46, .08, .03], '#6fd8cc', [0, 0, 0], [.4, 0, i * PI / 2]))), V); K.baling.position.z = .38; g.add(K.baling); K.kursi = [0, -.75, -.35]; K.duduk = 'renang'; }
  K.hidup = (t, dt) => { const l = abs(K.v); if (K.sayap) for (const p of K.sayap) p.rotation.z = p.s * sin(t * (1.2 + l * .12)) * (.16 + min(l, 20) * .008); if (K.baling) K.baling.rotation.z += dt * (1 + l * 1.5); if (K.kaki) { K.f = (K.f || 0) + dt * l * 1.1; for (const p of K.kaki) { p.rotation.y = sin(K.f + p.f) * min(.45, l * .08); p.rotation.z = max(0, cos(K.f + p.f)) * min(.3, l * .06) * (p.position.x > 0 ? 1 : -1); } } };
  return K;
}
