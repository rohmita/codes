// Tokoh, Zetta, Nol, kendaraan, warga, dan lalu lintas.
import * as THREE from 'three';
import { G, Batch, R, clamp, lerp, redam, sudutDekat, kanvas, label } from './kit.js';
import { tanah, dorong, diAir, AIR, PITCH, pusat, mat, benda, kol } from './world.js';

const KULIT = ['#f0c39a', '#d9a06f', '#b97a4e', '#8d5a3a'];
const RAMBUT = '#2a2226';
const B = () => new Batch();
let bayang; const bulatBayang = s => { bayang ||= new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, opacity: .32, map: kanvas(64, 64, c => { const g = c.createRadialGradient(32, 32, 2, 32, 32, 31); g.addColorStop(0, '#0b2b33'); g.addColorStop(1, 'rgba(11,43,51,0)'); c.fillStyle = g; c.fillRect(0, 0, 64, 64); }) }); const m = new THREE.Mesh(new THREE.PlaneGeometry(s, s).rotateX(-Math.PI / 2), bayang); m.position.y = .04; return m; };

/** Orang bergaya boneka: 5 mesh gabungan. gaya: pendek|kuncir|kerudung|botak|sanggul|keriting */
export function buatOrang(o) {
  const k = o.kulit ?? KULIT[1], root = new THREE.Group(), badan = new THREE.Group(), b = B(), baju = o.baju, cel = o.celana || '#2f4f6b';
  b.add(new THREE.CapsuleGeometry(.23, .3, 5, 14), baju, 0, 1.0, 0, { sz: .78 }); b.cyl(.235, .22, .16, cel, 0, .7, 0, { sz: .8 }); if (o.rok) b.cyl(.24, .36, .42, cel, 0, .46, 0, { sz: .85 });
  b.cyl(.07, .08, .12, k, 0, 1.33, 0); b.bola(.27, k, 0, 1.62, 0, { sx: .96, sz: .94, seg: 20 });
  for (const s of [-1, 1]) { b.bola(.038, '#2a2226', s * .095, 1.63, .235, { sy: 1.45, seg: 8 }); b.bola(.013, '#fff', s * .095 + .012, 1.66, .268, { seg: 5 }); b.bola(.04, '#f29a86', s * .165, 1.55, .195, { sz: .35, sy: .6, seg: 7 }); if (o.gaya !== 'kerudung') b.bola(.05, k, s * .26, 1.61, 0, { seg: 7 }); if (o.kacamata) b.add(new THREE.TorusGeometry(.068, .012, 5, 14), '#33434a', s * .095, 1.63, .258); }
  b.add(new THREE.TorusGeometry(.055, .012, 5, 10, Math.PI).rotateZ(Math.PI), '#a5473c', 0, 1.545, .243); b.bola(.025, k, 0, 1.59, .262, { seg: 6 });
  const h = o.rambut || RAMBUT, topi = new THREE.SphereGeometry(.29, 18, 9, 0, 7, 0, 1.45);
  if (o.gaya === 'kerudung') { const w = o.jilbab || '#17b3a6'; b.add(new THREE.SphereGeometry(.305, 20, 12, Math.PI * .5 + .82, Math.PI * 2 - 1.64), w, 0, 1.62, -.012); b.add(new THREE.SphereGeometry(.3, 18, 8, 0, 7, 0, .82), w, 0, 1.63, .01); b.add(new THREE.CylinderGeometry(.2, .34, .34, 18, 1), w, 0, 1.24, 0, { sz: .86 }); b.add(new THREE.TorusGeometry(.21, .05, 7, 20), w, 0, 1.6, .17, { sy: 1.12 }); }
  else if (o.gaya !== 'botak') { b.add(topi, h, 0, 1.655, -.025, { rx: -.32 }); b.add(new THREE.SphereGeometry(.275, 16, 10, Math.PI, Math.PI, .4, 1.5), h, 0, 1.63, -.02); if (o.gaya === 'pendek') for (let i = -2; i <= 2; i++) b.add(new THREE.ConeGeometry(.075, .2, 6), h, i * .085, 1.87 - Math.abs(i) * .02, .13, { rx: 1.0, rz: -i * .2 }); if (o.gaya === 'kuncir') { for (let i = -2; i <= 2; i++) b.bola(.07, h, i * .08, 1.8, .19 - Math.abs(i) * .02, { seg: 7 }); for (const s of [-1, 1]) { b.bola(.062, o.pita || '#ffc93c', s * .27, 1.74, -.06, { seg: 8 }); b.add(new THREE.CapsuleGeometry(.082, .2, 4, 10), h, s * .345, 1.58, -.07, { rz: s * .22 }); b.add(new THREE.ConeGeometry(.07, .16, 8), h, s * .385, 1.4, -.07, { rx: Math.PI, rz: -s * .2 }); } } if (o.gaya === 'sanggul') b.bola(.13, h, 0, 1.84, -.2); if (o.gaya === 'keriting') for (let i = 0; i < 9; i++) b.bola(.11, h, Math.cos(i * .7) * .21, 1.76 + (i % 3) * .05, Math.sin(i * .7) * .19 - .05, { seg: 7 }); }
  if (o.topi) { b.cyl(.3, .31, .14, o.topi, 0, 1.76, 0, { seg: 20 }); b.add(new THREE.SphereGeometry(.3, 18, 7, 0, 7, 0, 1.5), o.topi, 0, 1.88, 0, { sy: .6 }); b.box(.34, .03, .22, o.topi, 0, 1.76, .33); }
  if (o.jas) { b.box(.5, .74, .34, '#ffffff', 0, .62, -.012); b.box(.1, .5, .02, baju, 0, .82, .17); }
  if (o.tas) { b.box(.34, .42, .18, o.tas, 0, .86, -.27); b.box(.24, .18, .06, '#ffc93c', 0, .9, -.38); for (const s of [-1, 1]) b.box(.05, .4, .4, o.tas, s * .14, .9, -.02); }
  if (o.garis) b.cyl(.238, .238, .07, o.garis, 0, .98, 0, { sz: .8, seg: 18 });
  badan.add(b.mesh(mat.polos)); root.add(badan);
  const anggota = (x, y, bikin) => { const g = new THREE.Group(), q = B(); bikin(q); g.position.set(x, y, 0); g.add(q.mesh(mat.polos)); return g; };
  const lengan = s => anggota(s * .28, 1.2, q => { q.add(new THREE.CapsuleGeometry(.052, .3, 4, 10), k, 0, -.24, 0); q.add(new THREE.CylinderGeometry(.068, .08, .2, 12), o.jas ? '#fff' : baju, 0, -.09, 0); q.bola(.07, o.jas ? '#fff' : baju, 0, .01, 0, { seg: 10 }); if (o.jas || o.gaya === 'kerudung') q.add(new THREE.CylinderGeometry(.075, .078, .24, 12), o.jas ? '#fff' : baju, 0, -.28, 0); q.bola(.068, k, 0, -.46, 0, { seg: 8 }); });
  const kaki = s => anggota(s * .115, .7, q => { q.add(new THREE.CylinderGeometry(.105, .098, o.pendek ? .3 : .62, 12), cel, 0, o.pendek ? -.13 : -.31, 0); if (o.pendek) { q.add(new THREE.CylinderGeometry(.062, .058, .42, 10), k, 0, -.45, 0); q.cyl(.064, .064, .08, '#fff8ea', 0, -.64, 0, { seg: 10 }); } q.box(.15, .12, .28, o.sepatu || '#fff8ea', 0, -.7, .045); });
  const p = { aL: lengan(1), aR: lengan(-1), kL: kaki(1), kR: kaki(-1) }; badan.add(p.aL, p.aR); root.add(p.kL, p.kR); root.add(bulatBayang(1.15)); root.scale.setScalar(o.skala || 1);
  let f = Math.random() * 6; const n = root;
  n.userData.gerak = (dt, laju, st = '') => {
    const amp = clamp(laju / 7, 0, 1) * .95; f += dt * (laju > .2 ? 5 + laju * 1.05 : 2); const s = Math.sin(f);
    let kl = s * amp, kr = -s * amp, al = -s * amp * .9, ar = s * amp * .9, zl = .1, zr = -.1, by = Math.abs(Math.cos(f)) * amp * .08, rx = amp * .13, ry = 0;
    if (laju < .2) by = Math.sin(f) * .008;
    if (st === 'udara') { kl = .5; kr = -.25; al = ar = -.4; zl = .9; zr = -.9; }
    if (st === 'jet') { kl = .25 + s * .06; kr = .1 - s * .06; al = ar = .25; zl = .5; zr = -.5; rx = .2; }
    if (st === 'renang') { rx = 1.1; kl = Math.sin(f * 2.4) * .4; kr = -kl; al = Math.PI * .8 + Math.sin(f * 1.5) * .7; ar = Math.PI * .8 - Math.sin(f * 1.5) * .7; }
    if (st === 'duduk') { kl = kr = -1.45; al = ar = -.95; by = 0; }
    if (st === 'joget') { f += dt * 5; al = -2.4 + Math.sin(f) * .5; ar = -2.4 - Math.sin(f) * .5; zl = .5; zr = -.5; kl = Math.sin(f) * .4; kr = -kl; by = Math.abs(Math.sin(f)) * .13; ry = Math.sin(f * .5) * .5; }
    if (st === 'lambai') { ar = -2.7; zr = -.25 + Math.sin(f * 4) * .35; }
    if (st === 'bicara') { ar = -.7 + Math.sin(f * 2.2) * .25; al = -.25 + Math.sin(f * 1.7) * .15; }
    const e = 1 - Math.exp(-14 * dt); p.kL.rotation.x += (kl - p.kL.rotation.x) * e; p.kR.rotation.x += (kr - p.kR.rotation.x) * e; p.aL.rotation.x += (al - p.aL.rotation.x) * e; p.aR.rotation.x += (ar - p.aR.rotation.x) * e; p.aL.rotation.z += (zl - p.aL.rotation.z) * e; p.aR.rotation.z += (zr - p.aR.rotation.z) * e;
    badan.position.y += (by - badan.position.y) * e; badan.rotation.x += (rx - badan.rotation.x) * e; badan.rotation.y += (ry - badan.rotation.y) * e;
  };
  return n;
}
export const TOKOH = {
  raka: { kulit: '#d9a06f', baju: '#ff6b4a', celana: '#24506b', pendek: true, gaya: 'pendek', tas: '#17908a', garis: '#fff8ea', sepatu: '#fff8ea' },
  dina: { kulit: '#e2ad7c', baju: '#17a99e', celana: '#5b4a86', gaya: 'kuncir', tas: '#ff6b4a', garis: '#ffc93c', sepatu: '#fff8ea', pita: '#ff6b4a', jilbab: '#ffc93c' },
};

/* ---------- Zetta ---------- */
export function gambarWajah(c, w, h, mood, t, warna = '#7cf5e8') {
  c.fillStyle = '#0b2b33'; c.fillRect(0, 0, w, h); c.fillStyle = c.strokeStyle = warna; c.lineCap = 'round'; c.lineWidth = w * .045;
  const kedip = t % 3.7 > 3.55, ex = w * .2, ey = h * .42, cx = w / 2, mata = (x, f) => { c.save(); c.translate(x, ey); f(); c.restore(); };
  for (const s of [-1, 1]) mata(cx + s * ex, () => {
    if (mood === 'senang' || mood === 'joget') { c.beginPath(); c.arc(0, h * .06, w * .075, Math.PI * 1.08, Math.PI * 1.92); c.stroke(); }
    else if (mood === 'sedih') { c.beginPath(); c.roundRect(-w * .05, -h * .05, w * .1, h * .17, w * .05); c.fill(); c.beginPath(); c.moveTo(-w * .08 * s, -h * .2 + (s > 0 ? 0 : 0)); c.lineTo(w * .07 * s, -h * .1); c.stroke(); }
    else if (mood === 'pikir') { const q = Math.sin(t * 2) * w * .03; c.beginPath(); c.roundRect(-w * .055 + q, -h * .16, w * .11, h * .2, w * .05); c.fill(); }
    else if (mood === 'tidur' || kedip) { c.beginPath(); c.moveTo(-w * .07, 0); c.lineTo(w * .07, 0); c.stroke(); }
    else { const k = mood === 'kaget' ? 1.25 : 1; c.beginPath(); c.roundRect(-w * .06 * k, -h * .15 * k, w * .12 * k, h * .3 * k, w * .06); c.fill(); }
  });
  c.beginPath();
  if (mood === 'bicara') { const o = (.35 + Math.abs(Math.sin(t * 11)) * .65) * h * .085; c.ellipse(cx, h * .77, w * .085, o, 0, 0, 7); c.fill(); }
  else if (mood === 'pikir') { for (let i = 0; i < 3; i++) { c.globalAlpha = .3 + .7 * Math.max(0, Math.sin(t * 6 - i)); c.beginPath(); c.arc(cx + (i - 1) * w * .1, h * .78, w * .028, 0, 7); c.fill(); } c.globalAlpha = 1; }
  else if (mood === 'sedih') { c.arc(cx, h * .87, w * .08, Math.PI * 1.15, Math.PI * 1.85); c.stroke(); }
  else if (mood === 'kaget') { c.arc(cx, h * .78, w * .045, 0, 7); c.fill(); }
  else { c.arc(cx, h * .68, w * .09, .25, Math.PI - .25); c.stroke(); }
}
export function buatZetta(scene) {
  const Z = { root: new THREE.Group(), badan: new THREE.Group(), mood: 'biasa', moodT: 0, vel: new THREE.Vector3(), aksiT: 0, warna: '#fbf7ee', bicara: false, menginap: null };
  const kul = Z.kulit = new THREE.MeshStandardMaterial({ color: '#fbf7ee', roughness: .28, metalness: .05 }), aks = Z.aksen = new THREE.MeshStandardMaterial({ color: '#ff6b4a', roughness: .35 }), glow = Z.glow = new THREE.MeshBasicMaterial({ color: '#58e8da' });
  const m = (g, mt, x, y, z, o = {}) => { const q = new THREE.Mesh(g, mt); q.position.set(x, y, z); q.rotation.set(o.rx || 0, o.ry || 0, o.rz || 0); q.scale.set(o.sx || 1, o.sy || 1, o.sz || 1); q.castShadow = true; Z.badan.add(q); return q; };
  m(new THREE.SphereGeometry(.42, 28, 20), kul, 0, .28, 0, { sy: .92 }); m(new THREE.SphereGeometry(.27, 22, 14), kul, 0, -.17, 0, { sy: 1.05 });
  m(new THREE.TorusGeometry(.285, .035, 8, 32), glow, 0, -.05, 0, { rx: Math.PI / 2 }).castShadow = false;
  const cv = document.createElement('canvas'); cv.width = 256; cv.height = 176; Z.cv = cv; Z.ctx = cv.getContext('2d'); const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace; Z.tx = tx;
  m(new THREE.SphereGeometry(.432, 28, 16, Math.PI / 2 - .92, 1.84, 1.08, 1.02), new THREE.MeshBasicMaterial({ map: tx }), 0, .28, 0, { sy: .92 }); m(new THREE.SphereGeometry(.426, 28, 16, Math.PI / 2 - 1.02, 2.04, .98, 1.22), aks, 0, .28, 0, { sy: .92 });
  for (const s of [-1, 1]) { m(new THREE.CylinderGeometry(.12, .14, .1, 18), aks, s * .43, .28, 0, { rz: Math.PI / 2 }); m(new THREE.CylinderGeometry(.06, .06, .12, 14), glow, s * .44, .28, 0, { rz: Math.PI / 2 }); }
  m(new THREE.CylinderGeometry(.014, .022, .24, 6), aks, .0, .76, 0); Z.antena = m(new THREE.SphereGeometry(.065, 12, 9), glow, 0, .9, 0);
  Z.tangan = [-1, 1].map(s => m(new THREE.SphereGeometry(.095, 14, 10), kul, s * .47, -.12, .08)); Z.api = m(new THREE.ConeGeometry(.11, .3, 14, 1, true), new THREE.MeshBasicMaterial({ color: '#58e8da', transparent: true, opacity: .5, depthWrite: false, side: THREE.DoubleSide }), 0, -.58, 0, { rx: Math.PI }); Z.api.castShadow = false;
  Z.sinar = new THREE.Mesh(new THREE.CylinderGeometry(.06, 1.1, 1, 24, 1, true).translate(0, -.5, 0), new THREE.MeshBasicMaterial({ color: '#8ffcee', transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide })); Z.sinar.visible = false; scene.add(Z.sinar);
  Z.lampu = new THREE.PointLight('#bffff4', 0, 26, 1.6); Z.badan.add(Z.lampu); Z.root.add(Z.badan); scene.add(Z.root); Z.root.scale.setScalar(.92);
  Z.pos = Z.root.position; Z.pos.set(0, 1.6, 0);
  Z.set = (mood, d = 2.5) => { Z.mood = mood; Z.moodT = d; };
  Z.beraksi = (target, d = 1.6) => { Z.aksiT = d; Z.target = target?.clone?.() || null; Z.set('senang', d + 1); };
  const tuju = new THREE.Vector3(), v = new THREE.Vector3(); let lf = 0;
  Z.update = (dt, t, pl) => {
    if (Z.moodT > 0 && (Z.moodT -= dt) <= 0) Z.mood = 'biasa';
    const h = pl.hadap, sk = pl.skala; if (Z.menginap) tuju.copy(Z.menginap); else if (pl.naik) tuju.set(pl.pos.x - Math.sin(h) * 1.2 + Math.cos(h) * 1.6, pl.pos.y + 2.5, pl.pos.z - Math.cos(h) * 1.2 - Math.sin(h) * 1.6); else tuju.set(pl.pos.x + Math.cos(h) * 1.25 * Math.max(1, sk * .7) - Math.sin(h) * .5, pl.pos.y + 1.45 * Math.max(.7, sk), pl.pos.z - Math.sin(h) * 1.25 * Math.max(1, sk * .7) - Math.cos(h) * .5);
    tuju.y += Math.sin(t * 2.1) * .09 + (Z.aksiT > 0 ? .75 : 0); if (Z.pos.distanceTo(tuju) > 45) Z.pos.copy(tuju);
    v.copy(tuju).sub(Z.pos); Z.pos.addScaledVector(v, 1 - Math.exp(-dt * (pl.naik ? 9 : 4.6))); const g = Math.max(tanah(Z.pos.x, Z.pos.z, Z.pos.y), AIR); if (Z.pos.y < g + .8) Z.pos.y = g + .8;
    const lihat = Z.bicara || Z.moodT > 0 && Z.mood !== 'joget' ? Math.atan2(G.cam.position.x - Z.pos.x, G.cam.position.z - Z.pos.z) : h; Z.root.rotation.y += sudutDekat(Z.root.rotation.y, lihat) * (1 - Math.exp(-5 * dt)); Z.badan.rotation.x = redam(Z.badan.rotation.x, clamp(v.length() * .09, 0, .4), 6, dt);
    if (Z.aksiT > 0) { Z.aksiT -= dt; Z.badan.rotation.y += dt * 13; } else Z.badan.rotation.y += sudutDekat(Z.badan.rotation.y, 0) * (1 - Math.exp(-9 * dt));
    if (Z.mood === 'joget') { Z.badan.rotation.z = Math.sin(t * 7) * .35; } else Z.badan.rotation.z = redam(Z.badan.rotation.z, 0, 6, dt);
    Z.sinar.visible = Z.aksiT > 0 && !!Z.target; if (Z.sinar.visible) { Z.sinar.position.copy(Z.pos); const d = Z.pos.distanceTo(Z.target); Z.sinar.scale.set(Math.min(1.6, d * .18), d, Math.min(1.6, d * .18)); Z.sinar.quaternion.setFromUnitVectors(v.set(0, -1, 0), Z.target.clone().sub(Z.pos).normalize()); Z.sinar.material.opacity = .32 + Math.sin(t * 26) * .1; }
    Z.tangan.forEach((q, i) => { const s = i * 2 - 1; q.position.set(s * (.47 + (Z.aksiT > 0 ? .1 : 0)), -.12 + Math.sin(t * 3 + i * 2) * .035 + (Z.aksiT > 0 || Z.mood === 'joget' ? .42 : 0) + (Z.bicara && i ? Math.sin(t * 7) * .06 + .08 : 0), .1); }); Z.api.scale.y = 1 + Math.sin(t * 24) * .18; Z.glow.color.set(Z.mood === 'pikir' ? '#ffd36b' : Z.mood === 'sedih' ? '#7fb2ff' : '#58e8da'); Z.antena.scale.setScalar(1 + (Z.mood === 'pikir' ? Math.sin(t * 12) * .4 : 0));
    const ter = Math.max(G.langit.malam * .7, G.lampuPaksa || 0); Z.lampu.intensity = ter * 34;
    if ((lf += dt) > .06) { lf = 0; gambarWajah(Z.ctx, 256, 176, Z.bicara && Z.mood !== 'sedih' ? 'bicara' : Z.mood, t); tx.needsUpdate = true; }
  };
  return Z;
}
export function buatNol(scene) {
  const g = new THREE.Group(), b = B(); b.box(.8, .62, .6, '#b9774f', 0, .52, 0); b.box(.62, .44, .5, '#c99569', 0, 1.18, 0); b.box(.5, .3, .04, '#20343a', 0, 1.25, .25); b.bola(.09, '#ffd36b', -.1, 1.4, .27); b.cyl(.02, .02, .3, '#6d5340', .15, 1.62, 0, { rz: .35 }); b.bola(.05, '#f2545b', .05, 1.93, 0); for (const s of [-1, 1]) { b.cyl(.2, .2, .16, '#4d5a5e', s * .4, .2, .02, { rz: Math.PI / 2 }); b.cyl(.2, .2, .16, '#4d5a5e', s * .4, .08, .02, { rz: Math.PI / 2 }); b.box(.12, .42, .12, '#8a9a9c', s * .48, .58, .05); } b.box(.34, .2, .03, '#f3ddb0', 0, .72, .31); b.box(.05, .12, .04, '#24506b', 0, .76, .32);
  g.add(b.mesh(mat.polos)); g.add(bulatBayang(1.4)); scene.add(g); return g;
}

/* ---------- kendaraan ---------- */
const profil = (pts, d, bv = .08) => { const s = new THREE.Shape(); pts.forEach((p, i) => i ? s.lineTo(...p) : s.moveTo(...p)); return new THREE.ExtrudeGeometry(s, { depth: d - bv * 2, bevelEnabled: true, bevelSize: bv, bevelThickness: bv, bevelSegments: 2 }).translate(0, 0, -(d - bv * 2) / 2).rotateY(-Math.PI / 2); };
const roda = (b, x, z, r = .36) => { b.cyl(r, r, .26, '#2b3338', x, r - .13, z, { rz: Math.PI / 2, seg: 16 }); b.cyl(r * .55, r * .55, .28, '#e9eef0', x, r - .14, z, { rz: Math.PI / 2, seg: 10 }); };
function bodiMobil(jenis, warna) {
  const b = B(), k = B(), n = B();
  if (jenis === 'mobil' || jenis === 'mobil_terbang') {
    b.add(profil([[-2, .38], [2, .38], [2.05, .72], [1.75, .95], [.9, 1.02], [-1.8, 1.05], [-2.05, .85]], 1.8), warna); k.add(profil([[-1.55, 1.05], [.95, 1.02], [.35, 1.55], [-.95, 1.6]], 1.5), '#2b5561'); b.add(profil([[-.95, 1.6], [.32, 1.55], [.2, 1.64], [-.8, 1.68]], 1.4, .03), '#fff8ea'); n.box(1.4, .1, .06, '#fff3c4', 0, .72, 2.08); n.box(1.4, .1, .06, '#ff5d5d', 0, .82, -2.1);
    if (jenis === 'mobil') for (const x of [-.82, .82]) for (const z of [-1.25, 1.25]) roda(b, x, z); else for (const x of [-1, 1]) for (const z of [-1.3, 1.3]) { b.cyl(.55, .5, .2, '#fff8ea', x * 1.05, .3, z, { seg: 20 }); n.add(new THREE.TorusGeometry(.42, .06, 6, 20).rotateX(Math.PI / 2), '#58e8da', x * 1.05, .28, z); }
  } else if (jenis === 'skuter') { b.box(.62, .12, 1.7, warna, 0, .3, 0); b.cyl(.05, .05, 1.05, '#e9eef0', 0, .4, .7, { rx: -.15 }); b.box(.7, .07, .07, '#2b3338', 0, 1.42, .6); n.box(.5, .05, 1.5, '#58e8da', 0, .22, 0); b.box(.2, .16, .12, '#fff8ea', 0, 1.2, .68); }
  else if (jenis === 'perahu') { b.add(profil([[-2.3, .5], [2, .5], [2.8, 1.05], [-2.4, 1.05]], 2.3, .12), warna); b.add(new THREE.TorusGeometry(1.35, .33, 8, 28).rotateX(Math.PI / 2), '#33464b', 0, .36, 0, { sz: 1.75 }); k.add(profil([[-.3, 1.1], [1.3, 1.1], [.7, 1.75], [.5, 1.75]], 1.6), '#9fdce4'); b.add(new THREE.TorusGeometry(.75, .09, 7, 22), '#fff8ea', 0, 2, -2); b.box(.12, 1.3, .1, '#fff8ea', 0, 1.35, -2, { rz: G.t || 0 }); b.box(.2, .9, .2, '#fff8ea', 0, 1, -2); n.box(1.2, .08, .05, '#fff3c4', 0, .9, 2.86); }
  else if (jenis === 'bus') { b.box(2.2, 2.3, 6.6, warna, 0, .45, 0); k.box(2.24, .9, 5.8, '#2b5561', 0, 1.6, .1); b.box(2.1, .15, 6.4, '#fff8ea', 0, 2.75, 0); n.box(1.7, .12, .06, '#fff3c4', 0, .8, 3.32); for (const x of [-1, 1]) for (const z of [-2.1, 2.1]) roda(b, x, z, .42); }
  const g = new THREE.Group(); g.add(b.mesh(mat.polos), k.mesh(mat.polos, { cast: false }), n.mesh(mat.neon, { cast: false, recv: false })); return g;
}
export const SPEK = { mobil: { v: 21, a: 11, r: 1.05, p: 1.3, nama: 'mobil listrik' }, skuter: { v: 14, a: 13, r: .5, p: .4, nama: 'skuter melayang', hover: .25 }, mobil_terbang: { v: 27, a: 14, r: 1.1, p: 1.3, terbang: true, nama: 'mobil terbang', hover: .5 }, perahu: { v: 18, a: 9, r: 1.25, p: 1.6, air: true, nama: 'perahu melayang', hover: .2 } };
export function buatKendaraan(scene, jenis, warna = '#ff6b4a') {
  const root = new THREE.Group(); let g = bodiMobil(jenis, warna); root.add(g); const bs = bulatBayang(5); bs.scale.x = jenis === 'skuter' ? .3 : .6; bs.scale.z = jenis === 'skuter' ? .5 : 1.05; root.add(bs); scene.add(root);
  const K = { jenis, root, pos: root.position, hadap: 0, v: 0, vy: 0, spek: SPEK[jenis], rusak: false, warna, cat(w) { root.remove(g); g.children.forEach(c => c.geometry.dispose()); g = bodiMobil(jenis, w); root.add(g); K.warna = w; } };
  K.update = (dt, inp, t) => {
    const s = K.spek; let gas = inp ? inp.maju : 0, bel = inp ? inp.kanan : 0; if (K.rusak) gas = 0;
    const licin = 1 - G.langit.hujan * .3 - G.langit.salju * .4, maks = s.v * (inp?.lari ? 1.25 : 1);
    if (gas > 0) K.v = Math.min(maks, K.v + s.a * gas * dt * (K.v < 0 ? 2.4 * licin : 1)); else if (gas < 0) K.v = Math.max(-7, K.v + s.a * gas * dt * (K.v > 0 ? 2.4 * licin : .8)); K.v *= Math.exp(-dt * (gas ? .12 : .9)); if (Math.abs(K.v) < .05 && !gas) K.v = 0;
    const br = clamp(Math.abs(K.v) / 6, 0, 1) * lerp(2.1, 1.25, clamp(Math.abs(K.v) / s.v, 0, 1)); K.hadap -= bel * br * dt * Math.sign(K.v || 1);
    const ox = K.pos.x, oz = K.pos.z, dx = Math.sin(K.hadap), dz = Math.cos(K.hadap); K.pos.x += dx * K.v * dt; K.pos.z += dz * K.v * dt;
    let kena = false; for (const q of [s.p, -s.p]) { const p = { x: K.pos.x + dx * q, z: K.pos.z + dz * q }, a = p.x, b = p.z; if (dorong(p, s.r, K.pos.y, 1.5)) { kena = true; K.pos.x += p.x - a; K.pos.z += p.z - b; } } if (kena) { if (Math.abs(K.v) > 6 && inp) G.bunyi?.('benturan'); K.v *= .55; if (Math.abs(K.v) > 9) K.v *= -.35; }
    if (!s.air && !s.terbang && (diAir(K.pos.x + dx * s.p * 1.3, K.pos.z + dz * s.p * 1.3) || diAir(K.pos.x, K.pos.z))) { if (inp && Math.abs(K.v) > 2) G.sekali?.('air', 'Mobil tidak bisa masuk laut. Coba minta Zetta memanggil perahu atau mobil terbang.'); K.pos.x = ox; K.pos.z = oz; K.v *= -.25; }
    K.pos.x = clamp(K.pos.x, -430, 520); K.pos.z = clamp(K.pos.z, -430, 430);
    const tn = Math.max(tanah(K.pos.x, K.pos.z, K.pos.y), s.air || s.terbang ? AIR : -9), hv = s.hover ? s.hover + Math.sin(t * 2.4) * .06 : 0;
    if (s.terbang && inp) { K.vy = redam(K.vy, (inp.naik ? 11 : 0) - (inp.turun ? 11 : 0), 4, dt); K.pos.y = Math.min(95, K.pos.y + K.vy * dt); if (K.pos.y < tn + hv) { K.pos.y = tn + hv; K.vy = Math.max(0, K.vy); } }
    else if (s.terbang) K.pos.y = Math.max(tn + hv, K.pos.y - 7 * dt);
    else { const y = tn + hv; if (K.pos.y > y + .05) { K.vy -= 17 * dt; K.pos.y += K.vy * dt; if (K.pos.y <= y) { K.pos.y = y; K.vy = 0; } } else { K.vy = K.naikR > 0 ? K.naikR : 0; const l = K.pos.y; K.pos.y = redam(K.pos.y, y, 22, dt); K.naikR = clamp((K.pos.y - l) / Math.max(dt, .004), 0, 9); } }
    const maju = tanah(K.pos.x + dx * 1.4, K.pos.z + dz * 1.4, K.pos.y + .5) - tanah(K.pos.x - dx * 1.4, K.pos.z - dz * 1.4, K.pos.y + .5), udara = K.pos.y > tn + hv + .3; root.rotation.order = 'YXZ'; root.rotation.y = K.hadap; root.rotation.x = redam(root.rotation.x, s.terbang ? K.v * .006 - K.vy * .02 : udara || Math.abs(maju) > 2.5 ? -clamp(K.vy * .03, -.3, .3) : -Math.atan2(maju, 2.8), 9, dt); g.rotation.z = redam(g.rotation.z, bel * clamp(K.v / s.v, 0, 1) * (s.hover ? .32 : -.06), 6, dt); bs.position.y = tn - K.pos.y + .05; bs.visible = K.pos.y - tn < 14;
  };
  return K;
}

/* ---------- lalu lintas (lajur kiri) ---------- */
const LAJUR = 3.3, HENTI = 10.5;
export function buatLalin(scene, n = 14) {
  const L = { mobil: [], fase: 0, t: 0, kacau: true }; const W = ['#fbf3e2', '#ffc93c', '#17a99e', '#ff6b4a', '#7cb8e8', '#8d6ae0', '#dfe6ea', '#e58f73'], AR = [[1, 0], [0, 1], [-1, 0], [0, -1]];
  const acakArah = (a, b, d) => { const o = AR.filter(q => !(q[0] === -d[0] && q[1] === -d[1]) && Math.abs(a + q[0]) <= 3 && Math.abs(b + q[1]) <= 3); return o[Math.random() * o.length | 0]; };
  for (let i = 0; i < n; i++) { const bus = i % 7 === 3, m = bodiMobil(bus ? 'bus' : 'mobil', bus ? '#17a99e' : W[i % W.length]); scene.add(m); const a = (R(-3, 3.99) | 0), b = (R(-3, 3.99) | 0), d = acakArah(a, b, [9, 9]); L.mobil.push({ m, a, b, d, s: R(12, 45), v: 0, bel: null, maks: bus ? 7 : R(8, 11), pj: bus ? 3.6 : 2.2, x: 0, z: 0, tahan: 0 }); }
  const kiri = d => [d[1] * LAJUR, -d[0] * LAJUR];
  L.hijau = d => L.kacau ? null : d[1] !== 0 ? L.fase === 0 : L.fase === 2;
  const H = new THREE.Color('#3ee08f'), Mr = new THREE.Color('#ff4d5a'), Ku = new THREE.Color('#ffc93c'), Md = new THREE.Color('#4a4a3a'); let lama = '';
  L.update = (dt, t, pl) => {
    L.t += dt; const dur = [8, 2, 8, 2]; if (L.t > dur[L.fase]) { L.t = 0; L.fase = (L.fase + 1) % 4; }
    const st = L.kacau ? 'k' + (Math.sin(t * 6) > 0) : 'f' + L.fase; if (st !== lama) { lama = st; benda.simpang.forEach((_, i) => { benda.lampuUS.setColorAt(i, L.kacau ? (st === 'ktrue' ? Ku : Md) : L.fase === 0 ? H : L.fase === 1 ? Ku : Mr); benda.lampuTB.setColorAt(i, L.kacau ? (st === 'kfalse' ? Ku : Md) : L.fase === 2 ? H : L.fase === 3 ? Ku : Mr); }); benda.lampuUS.instanceColor.needsUpdate = benda.lampuTB.instanceColor.needsUpdate = true; }
    const px = pl.pos.x, pz = pl.pos.z;
    for (const c of L.mobil) {
      let tuju = c.maks * (L.kacau ? .55 : 1); const hd = c.arahX !== undefined ? [c.arahX, c.arahZ] : c.d;
      const hal = (x, z, r) => { const dx = x - c.x, dz = z - c.z, f = dx * hd[0] + dz * hd[1], s = Math.abs(dx * hd[1] - dz * hd[0]); if (f > 0 && f < c.pj + r + 6 && s < 1.7 + r * .5) tuju = Math.min(tuju, Math.max(0, (f - c.pj - r) * 1.6)); };
      if (pl.pos.y < 3) hal(px, pz, pl.naik ? 2.4 : 1.1); for (const o of L.mobil) if (o !== c && Math.abs(o.x - c.x) < 16 && Math.abs(o.z - c.z) < 16) { const sama = o.d[0] * c.d[0] + o.d[1] * c.d[1]; if (sama >= 0) hal(o.x, o.z, o.pj); } if (G.kendaraan && G.kendaraan !== pl.naik) hal(G.kendaraan.pos.x, G.kendaraan.pos.z, 2);
      if (!c.bel) { const sisa = PITCH - HENTI - c.s, ta = c.a + c.d[0], tb = c.b + c.d[1]; if (Math.abs(ta) < 3 && Math.abs(tb) < 3 && L.hijau(c.d) === false && sisa > -1 && sisa < 14) tuju = Math.min(tuju, Math.max(0, sisa * 1.4)); }
      // saling mengunci: setelah lama berhenti, jalan pelan
      if (c.v < .2) c.tahan += dt; else c.tahan = 0; if (c.tahan > 11 && Math.hypot(px - c.x, pz - c.z) > 9) tuju = Math.max(tuju, 3);
      c.v = redam(c.v, tuju, tuju < c.v ? 6 : 1.4, dt); c.s += c.v * dt;
      if (!c.bel && c.s >= PITCH - HENTI) { const na = c.a + c.d[0], nb = c.b + c.d[1], d2 = acakArah(na, nb, c.d), k1 = kiri(c.d), k2 = kiri(d2); const p0 = [na * PITCH - c.d[0] * HENTI + k1[0], nb * PITCH - c.d[1] * HENTI + k1[1]], p2 = [na * PITCH + d2[0] * HENTI + k2[0], nb * PITCH + d2[1] * HENTI + k2[1]], lurus = d2[0] === c.d[0] && d2[1] === c.d[1], p1 = lurus ? [(p0[0] + p2[0]) / 2, (p0[1] + p2[1]) / 2] : [c.d[0] ? p2[0] : p0[0], c.d[0] ? p0[1] : p2[1]]; c.bel = { p0, p1, p2, L: lurus ? HENTI * 2 : Math.hypot(p1[0] - p0[0], p1[1] - p0[1]) * .8 + Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) * .8, u: 0, d2, na, nb }; }
      let x, z, hx, hz; if (c.bel) { const q = c.bel; q.u += c.v * dt / q.L; if (q.u >= 1) { c.a = q.na; c.b = q.nb; c.d = q.d2; c.s = HENTI; c.bel = null; } else { const u = q.u, w = 1 - u; x = w * w * q.p0[0] + 2 * w * u * q.p1[0] + u * u * q.p2[0]; z = w * w * q.p0[1] + 2 * w * u * q.p1[1] + u * u * q.p2[1]; hx = 2 * w * (q.p1[0] - q.p0[0]) + 2 * u * (q.p2[0] - q.p1[0]); hz = 2 * w * (q.p1[1] - q.p0[1]) + 2 * u * (q.p2[1] - q.p1[1]); } }
      if (!c.bel) { const k = kiri(c.d); x = c.a * PITCH + c.d[0] * c.s + k[0]; z = c.b * PITCH + c.d[1] * c.s + k[1]; hx = c.d[0]; hz = c.d[1]; }
      const l = Math.hypot(hx, hz) || 1; c.arahX = hx / l; c.arahZ = hz / l; c.x = x; c.z = z; c.m.position.set(x, 0, z); c.m.rotation.y = Math.atan2(hx, hz);
      // dorong pemain/kendaraan pemain keluar dari badan mobil
      const p = pl.naik ? pl.naik.pos : pl.pos, r = (pl.naik ? pl.naik.spek.r : .4); if (p.y < 1.6) for (const q of [-c.pj * .5, c.pj * .5]) { const dx = p.x - (x + c.arahX * q), dz = p.z - (z + c.arahZ * q), d = Math.hypot(dx, dz), m = r + 1.15; if (d < m && d > .01) { p.x += dx / d * (m - d); p.z += dz / d * (m - d); if (pl.naik) pl.naik.v *= .8; c.v = 0; } }
    }
  };
  return L;
}

/* ---------- warga ---------- */
const NAMAW = [['Dodi', 'anak ceria dan jahil'], ['Bu Ning', 'penjual kue yang hati-hati'], ['Pak Joko', 'pelari pagi yang sigap'], ['Sinta', 'anak ceria penyuka hujan'], ['Kak Bayu', 'mahasiswa yang santai'], ['Bu Rina', 'pustakawan yang rapi'], ['Tio', 'anak pemalu'], ['Mbah Darmo', 'kakek yang bijak'], ['Lala', 'penari yang ceria'], ['Pak Anton', 'pekerja yang rapi'], ['Kak Mei', 'pelukis yang suka langit'], ['Bimo', 'anak yang ingin tahu'], ['Bu Tuti', 'guru yang hati-hati'], ['Reno', 'pesepatu roda yang ceria']];
export const KATA = { payung: ['Untung bawa payung!', 'Sedia payung sebelum hujan.'], lari: ['Wah, cari tempat teduh!', 'Aduh, basah!'], menari: ['Asyiiik!', 'Hujan-hujanan sebentar!', 'Seru sekali!'], berhenti: ['Langitnya indah...', 'Wah, lihat itu!'], lanjut: ['Hari yang baik!', 'Halo!'] };
export function buatWarga(scene, n = 14) {
  const Wg = []; const BJ = ['#ff8a65', '#4db6ac', '#ffd54f', '#7986cb', '#81c784', '#f48fb1', '#4fc3f7', '#ba9ad8'], GY = ['pendek', 'kerudung', 'pendek', 'kuncir', 'keriting', 'kerudung', 'pendek', 'botak', 'sanggul', 'pendek', 'kerudung', 'keriting', 'kerudung', 'pendek'];
  for (let i = 0; i < n; i++) {
    const anak = /anak|Reno/.test(NAMAW[i].join()), m = buatOrang({ kulit: KULIT[i % 4], baju: BJ[i % 8], celana: ['#3a5068', '#6b4f3a', '#51606b', '#37474f'][i % 4], gaya: GY[i], rok: [1, 3, 5].includes(i), jilbab: BJ[(i + 3) % 8], kacamata: i % 5 === 0, skala: anak ? .82 : 1, rambut: i === 7 ? '#d8d8d2' : undefined, topi: i === 2 ? '#ffc93c' : null }); scene.add(m);
    const pay = B(); pay.add(new THREE.SphereGeometry(.85, 12, 6, 0, 7, 0, 1.1), BJ[(i + 2) % 8], 0, 1.75, 0, { sy: .7 }); pay.cyl(.02, .02, 1.3, '#5d4a3a', 0, 1.05, 0, { seg: 5 }); const pm = pay.mesh(mat.polos); pm.position.set(-.3, .2, .2); pm.visible = false; m.add(pm);
    const [x, z] = pusat(R(0, 6) | 0, R(0, 6) | 0); Wg.push({ i, nama: NAMAW[i][0], sifat: NAMAW[i][1], m, pay: pm, bx: x, bz: z, s: R(0, 184), ar: i % 2 ? 1 : -1, v: 0, maks: anak ? 1.7 : 1.35, sikap: 'lanjut', sT: 0, pos: m.position, geser: new THREE.Vector3(), tugas: i % 4 === 1 });
  }
  const T = 23, keliling = s => { const q = T * 2; s = (s % (q * 4) + q * 4) % (q * 4); const k = s / q | 0, u = s % q - T; return [[u, -T, 1, 0], [T, u, 0, 1], [-u, T, -1, 0], [-T, -u, 0, -1]][k]; };
  Wg.update = (dt, t, pl) => {
    for (const w of Wg) {
      if (w.sT > 0 && (w.sT -= dt) <= 0) { w.sikap = G.langit.tHujan && w.sikap === 'payung' ? 'payung' : 'lanjut'; if (w.sikap === 'payung') w.sT = 8; }
      const dx = pl.pos.x - w.pos.x, dz = pl.pos.z - w.pos.z, d = Math.hypot(dx, dz); w.jarak = d; const ngobrol = G.bicaraDengan === w, dekat = ngobrol || d < 2.6 && !pl.naik && pl.laju < 1; let tuju = dekat || w.sikap === 'berhenti' || w.sikap === 'menari' ? 0 : w.sikap === 'lari' ? 4.6 : w.maks;
      w.v = redam(w.v, tuju, 5, dt); w.s += w.v * dt * w.ar; const [x, z, ax, az] = keliling(w.s), sx = w.bx + x, sz = w.bz + z;
      // selalu melompat menghindar dari kendaraan
      if (pl.naik && d < 5.5 && pl.naik.pos.y < 2 && Math.abs(pl.naik.v) > 2) { const k = (5.5 - d) * 7 * dt; w.geser.x -= dx / (d || 1) * k; w.geser.z -= dz / (d || 1) * k; if (!(w.kaget > 0)) { w.kaget = 3; G.bunyi?.('lompat'); G.gelembung?.(w, ['Hati-hati, ya!', 'Ups! Pelan-pelan!'][Math.random() * 2 | 0]); G.sekali?.('hati', 'Pelan-pelan di dekat pejalan kaki, ya. Makin cepat mobil, makin panjang jarak pengeremannya.', 40); } } w.kaget = (w.kaget || 0) - dt;
      w.geser.multiplyScalar(Math.exp(-dt * .9)); w.pos.set(sx + w.geser.x, tanah(sx + w.geser.x, sz + w.geser.z) + (w.kaget > 2.6 ? Math.sin((3 - w.kaget) / .4 * Math.PI) * .8 : 0), sz + w.geser.z);
      const h = dekat ? Math.atan2(dx, dz) : Math.atan2(ax * w.ar, az * w.ar); w.m.rotation.y += sudutDekat(w.m.rotation.y, h) * (1 - Math.exp(-8 * dt)); w.pay.visible = w.sikap === 'payung'; w.m.visible = d < 130; if (w.m.visible) w.m.userData.gerak(dt, w.v, ngobrol ? 'bicara' : w.sikap === 'menari' ? 'joget' : dekat && w.v < .3 ? 'lambai' : '');
    }
  };
  return Wg;
}
