// Pemain, fisika tiap skala, kendaraan, dan kamera.
import { T, G, U, S, V, clamp, lerp, damp, acak, lekuk, pancar, simpan, $ } from './core.js';
import { bunyi } from './suara.js';
import { gerakOrang, buatKumbang, buatPerahu, buatKapsul } from './model.js';
import { titikKapsul, percik } from './dunia.js';
import { tanahKebun, kolam, genangan } from './makro.js';
import { NKEND } from './zetta.js';
import { zetta } from './ui.js';

export const tombol = new Set(), tuas = { x: 0, y: 0 };
const ada = (...k) => k.some(x => tombol.has(x));
const PI = Math.PI, atas = V(0, 1, 0), dir = V(), kanan = V(), tmp = V(), tk = V(), pusat = V();
export const P = G.P = { g: null, pos: V(-24, 50, 72), vel: V(), hadap: 0, laju: 0, naik: null, darat: true, puncak: 50, diAir: null, cemplung: 0 };
export const kamera = G.kamera = { yaw: 0, pitch: .28, zoom: 1, d: 9, cam: null, film: null, diam: 9 };
G.maju = V(0, 0, -1); G.majuDatar = V(0, 0, -1); G.titikPegang = V();
const putarKe = (a, b, k) => { let d = (b - a) % (PI * 2); if (d > PI) d -= PI * 2; if (d < -PI) d += PI * 2; return a + d * k; };

export function pasangKendaraan() {
  const buat = (k, f, w, x, y, z, r) => { const g = f(); g.position.set(x, y, z); g.rotation.order = 'YXZ'; g.rotation.y = r; G.scene.add(g); return { k, g, w, ada: true, hadap: r }; };
  G.kendaraan = [buat('kumbang', buatKumbang, 'makro', -16, tanahKebun(-16, -16) + 1, -16, 2.6), buat('perahu', buatPerahu, 'makro', 0, kolam.y + .15, -102, 2.4), buat('kapsul', buatKapsul, 'tetes', 13, 4, 2, 2.6)];
}
export function arahkan() { const y = kamera.yaw, p = kamera.pitch; G.majuDatar.set(-Math.sin(y), 0, -Math.cos(y)); G.maju.set(-Math.sin(y) * Math.cos(p), -Math.sin(p), -Math.cos(y) * Math.cos(p)); kanan.set(Math.cos(y), 0, -Math.sin(y)); }

/** Mendorong bola di titik c (jari r) keluar dari benda padat. */
function padat(w, p, r, tinggiBadan, langkah) {
  for (const s of w.padat) {
    if (s.t === 's' || s.t === 'k') { pusat.set(p.x, p.y + 1, p.z); const q = s.t === 's' ? s.p : titikKapsul(pusat, s, tk); tmp.subVectors(pusat, q); const l = tmp.length(), m = s.r + r; if (l < m) { tmp.multiplyScalar(1 / (l || 1)); p.addScaledVector(tmp, m - l); const v = P.vel.dot(tmp); if (v < 0) P.vel.addScaledVector(tmp, -v); } }
    else if (s.t === 'r') continue;
    else {
      if (p.y > s.y1 - langkah || p.y + tinggiBadan < s.y0) continue;
      if (s.t === 'c') { const dx = p.x - s.x, dz = p.z - s.z, l = Math.hypot(dx, dz), m = s.r + r; if (l < m) { p.x = s.x + dx / (l || 1) * m; p.z = s.z + dz / (l || 1) * m; } }
      else if (p.x > s.x0 - r && p.x < s.x1 + r && p.z > s.z0 - r && p.z < s.z1 + r) { const a = p.x - s.x0 + r, b = s.x1 + r - p.x, c = p.z - s.z0 + r, d = s.z1 + r - p.z, m = Math.min(a, b, c, d); if (m === a) p.x -= a; else if (m === b) p.x += b; else if (m === c) p.z -= c; else p.z += d; }
    }
  }
}
const bebas = () => G.main && !G.modal && G.dialog !== 'kunci' && !G.transisi && !kamera.film;

export function gerakPemain(dt, t) {
  const w = G.aktif, q = bebas(); arahkan(); P.waktu = t;
  let ix = q ? tuas.x + (ada('KeyD', 'ArrowRight') ? 1 : 0) - (ada('KeyA', 'ArrowLeft') ? 1 : 0) : 0, iz = q ? -tuas.y + (ada('KeyW', 'ArrowUp') ? 1 : 0) - (ada('KeyS', 'ArrowDown') ? 1 : 0) : 0; const l = Math.hypot(ix, iz); if (l > 1) { ix /= l; iz /= l; }
  const naik = q && ada('Space'), turun = q && ada('KeyC'), cepat = q && ada('ShiftLeft', 'ShiftRight'), kl = G.kuat.cepat > 0 ? 1.8 : 1;
  if (l > .1 && kamera.diam > 1.2) kamera.yaw -= ix * dt * (P.naik ? 1.15 : .75);
  if (P.naik) kendarai(w, dt, t, ix, iz, naik, turun, cepat, kl); else if (w.skala === 0) semut(w, dt, ix, iz, naik, cepat, kl); else if (w.skala === 1) sel(w, dt, ix, iz, naik, turun, cepat, kl); else atom(w, dt, ix, iz, naik, turun, cepat, kl);
  w.batas(P.pos); P.laju = Math.hypot(P.vel.x, P.vel.z) + (w.skala ? Math.abs(P.vel.y) : 0); G.titikPegang.copy(P.pos).addScaledVector(G.maju, 4.2).y += 1.1;
  const g = P.g, nari = G.kuat.nari > 0;
  if (P.naik) { const k = P.naik, o = k.g.userData.duduk; k.g.position.copy(P.pos); k.g.rotation.y = P.hadap; g.position.set(o[0], o[1], o[2]).applyEuler(k.g.rotation).add(k.g.position); g.rotation.copy(k.g.rotation); gerakOrang(g, dt, 'duduk', 0); }
  else { g.position.copy(P.pos); g.rotation.set(0, P.hadap, 0); if (nari) { g.rotation.y += Math.sin(t * 6) * .8; g.position.y += Math.abs(Math.sin(t * 9)) * .35; } if (w.skala === 0) gerakOrang(g, dt, 'jalan', nari ? 7 : P.laju, P.darat); else gerakOrang(g, dt, w.skala === 1 ? 'renang' : 'apung', P.laju); if (w.skala === 1) { P.jit ||= V(); const kk = 7 * Math.sqrt(G.suhu); P.jit.x += (acak(-1, 1) * kk - P.jit.x * 6) * dt * 3; P.jit.y += (acak(-1, 1) * kk - P.jit.y * 6) * dt * 3; g.position.add(P.jit); } }
  for (const k of G.kendaraan) { k.g.visible = k.ada && k.w === w.id; if (!k.g.visible) continue; k.g.userData.tik(dt, t, P.naik === k ? (k.k === 'kapsul' ? P.laju : 1) : 0); if (P.naik !== k) { k.g.rotation.x = damp(k.g.rotation.x, 0, 4, dt); k.g.rotation.z = damp(k.g.rotation.z, 0, 4, dt); if (k.k === 'perahu') k.g.position.y = kolam.y + .15 + Math.sin(t * 1.3) * .06; if (k.k === 'kapsul') k.g.position.y += Math.sin(t) * dt * .3; } }
  lekukAir(w, t);
}
function lekukAir(w, t) {
  for (const x of lekuk) x.z = damp(x.z, 0, 10, .016); if (w.skala || !P.diAir || P.cemplung || P.naik) { if (P.naik?.k === 'perahu') lekuk[5].set(P.pos.x, P.pos.z, .5, 3); return; }
  const c = Math.cos(P.hadap), s = Math.sin(P.hadap); for (const i of [0, 1]) { const x = (i ? .2 : -.2), z = Math.sin(P.g.userData.f + i * PI) * Math.min(.4, P.laju * .05); lekuk[i].set(P.pos.x + c * x + s * z, P.pos.z - s * x + c * z, P.darat ? .75 : 0, .62); }
}
function semut(w, dt, ix, iz, naik, cepat, kl) {
  dir.copy(G.majuDatar).multiplyScalar(iz).addScaledVector(kanan, ix); const l = dir.length(), v = (cepat ? 16 : 9.5) * kl * (P.cemplung ? .5 : 1), k = 1 - Math.exp(-(P.darat ? 13 : 4) * dt);
  P.vel.x += (dir.x * v - P.vel.x) * k; P.vel.z += (dir.z * v - P.vel.z) * k; if (l > .1) P.hadap = putarKe(P.hadap, Math.atan2(dir.x, dir.z), 1 - Math.exp(-12 * dt));
  if (naik && G.kuat.terbang > 0) { P.vel.y = damp(P.vel.y, 13, 5, dt); P.darat = false; if (Math.random() < dt * 20) percik(P.pos.clone(), '#7ff3e6', 3, 3, .5, .4, 4); }
  else if (naik && P.darat && !P.tahanLompat) { P.vel.y = 15; P.darat = false; bunyi('lompat'); } P.tahanLompat = naik; P.vel.y = Math.max(P.vel.y - 27 * dt, G.kuat.terbang > 0 && naik ? 0 : -10.5);
  P.pos.addScaledVector(P.vel, dt); padat(w, P.pos, .55, 2, .8); let h = w.tinggi(P.pos.x, P.pos.y + (P.darat ? .25 : 0), P.pos.z); const air = w.diAir;
  const licin = air && !(G.kuat.gelembung > 0) && w.licin(P.pos.x, P.pos.z); if (licin) h = air.y - (air === genangan ? .14 : 1.05); if (P.pos.y > h + .6) P.puncak = Math.max(P.puncak, P.pos.y);
  if (P.pos.y <= h || (P.darat && P.vel.y <= 0 && P.pos.y - h < .9)) { const jatuh = P.puncak - h; P.pos.y = P.darat ? Math.max(h, damp(P.pos.y, h, 25, dt)) : h; if (P.pos.y - h < .02 || P.pos.y < h) P.pos.y = h; if (!P.darat) { if (jatuh > 1.5) { if (air) { bunyi('tetes'); lekuk[2].set(P.pos.x, P.pos.z, 1.4, 1.6); } percik(P.pos.clone(), air ? '#bfeeff' : '#e0c79a', 12, 3.5, .6, .4, 6); } pancar('mendarat', { jatuh }); } P.vel.y = 0; P.darat = true; P.puncak = h; } else P.darat = false;
  P.diAir = P.darat ? air : null; if (!!licin && P.darat !== !!P.cemplung) { if (licin && !P.cemplung) { bunyi('celup'); percik(P.pos.clone(), '#ffd9ec', 30, 6, 1, .7, 9); if (!G.sudahSabun) { G.sudahSabun = 1; zetta('Kecemplung! Sabun menyelip di antara molekul air, jadi kulitnya melemah dan tidak kuat menahanmu. Jalan ke air yang bersih.'); } } } P.cemplung = licin && P.darat ? 1 : 0;
}
function arah3(ix, iz, naik, turun) { dir.copy(G.maju).multiplyScalar(iz).addScaledVector(kanan, ix); dir.y += (naik ? 1 : 0) - (turun ? 1 : 0); if (dir.lengthSq() > 1) dir.normalize(); if (Math.hypot(ix, iz) > .1) P.hadap = putarKe(P.hadap, Math.atan2(dir.x, dir.z), .16); return dir; }
function sel(w, dt, ix, iz, naik, turun, cepat, kl) { // gesekan menang: laju langsung mengikuti kayuhan, tidak ada sisa luncuran
  arah3(ix, iz, naik, turun); const v = (cepat ? 13.5 : 8.5) * kl; P.vel.lerp(tmp.copy(dir).multiplyScalar(v), 1 - Math.exp(-30 * dt)); P.pos.addScaledVector(P.vel, dt); const b = .55 * Math.sqrt(dt * G.suhu); P.pos.x += acak(-1, 1) * b; P.pos.y += acak(-1, 1) * b; P.pos.z += acak(-1, 1) * b; padat(w, P.pos, .95); P.darat = false; P.diAir = null; P.cemplung = 0;
}
function atom(w, dt, ix, iz, naik, turun, cepat, kl) { // hampir tanpa gesekan: dorongan menumpuk menjadi luncuran
  arah3(ix, iz, naik, turun); P.vel.addScaledVector(dir, (cepat ? 26 : 15) * kl * dt); P.vel.multiplyScalar(Math.exp(-(dir.lengthSq() < .01 ? .32 : .55) * dt)); const m = 17 * kl; if (P.vel.length() > m) P.vel.setLength(m); P.pos.addScaledVector(P.vel, dt); padat(w, P.pos, .8); tmp.copy(P.pos); w.batas(tmp); if (tmp.distanceToSquared(P.pos) > 1e-6) { P.pos.copy(tmp); P.vel.multiplyScalar(-.4); } P.darat = false; P.diAir = null; P.cemplung = 0;
}
function kendarai(w, dt, t, ix, iz, naik, turun, cepat, kl) {
  const k = P.naik, g = k.g; dir.copy(G.majuDatar).multiplyScalar(iz).addScaledVector(kanan, ix); const l = dir.length();
  if (k.k === 'kapsul') { arah3(ix, iz, naik, turun); P.vel.lerp(tmp.copy(dir).multiplyScalar((cepat ? 32 : 20) * kl), 1 - Math.exp(-9 * dt)); P.pos.addScaledVector(P.vel, dt); padat(w, P.pos, 2); g.rotation.x = damp(g.rotation.x, clamp(-P.vel.y * .04, -.7, .7), 6, dt); return; }
  if (l > .1) P.hadap = putarKe(P.hadap, Math.atan2(dir.x, dir.z), 1 - Math.exp(-6 * dt)); const lajuM = k.k === 'kumbang' ? (cepat ? 44 : 27) : (cepat ? 21 : 14); P.vel.x = damp(P.vel.x, dir.x * lajuM * kl, k.k === 'kumbang' ? 3.4 : 1.7, dt); P.vel.z = damp(P.vel.z, dir.z * lajuM * kl, k.k === 'kumbang' ? 3.4 : 1.7, dt); const lj = Math.hypot(P.vel.x, P.vel.z);
  if (k.k === 'kumbang') { P.vel.y = damp(P.vel.y, naik ? 17 : turun ? -17 : 0, 5, dt); P.pos.addScaledVector(P.vel, dt); padat(w, P.pos, 1.9, 2, .4); const h = w.tinggi(P.pos.x, P.pos.y, P.pos.z) + 1; if (P.pos.y < h) { P.pos.y = damp(P.pos.y, h, 18, dt); if (P.vel.y < 0) P.vel.y = 0; } g.rotation.x = damp(g.rotation.x, lj * .009 - P.vel.y * .02, 5, dt); g.rotation.z = damp(g.rotation.z, clamp(-ix * lj * .016, -.5, .5), 4, dt); P.pos.y += Math.sin(t * 3) * dt * .35; }
  else { P.pos.x += P.vel.x * dt; P.pos.z += P.vel.z * dt; P.pos.y = kolam.y + .15 + Math.sin(t * 1.6) * .07; const dx = (P.pos.x - kolam.cx) / (kolam.rx * .93), dz = (P.pos.z - kolam.cz) / (kolam.rz * .93), q = Math.hypot(dx, dz); if (q > 1) { P.pos.x = kolam.cx + dx / q * kolam.rx * .93; P.pos.z = kolam.cz + dz / q * kolam.rz * .93; P.vel.multiplyScalar(.9); } P.vel.y = 0; padat(w, P.pos, 1.7, 2, .05); P.pos.y = kolam.y + .15 + Math.sin(t * 1.6) * .07; g.rotation.z = damp(g.rotation.z, -ix * lj * .012 + Math.sin(t * 1.4) * .03, 4, dt); g.rotation.x = Math.sin(t * 1.1) * .03 - lj * .004; }
  P.puncak = P.pos.y; P.diAir = null; P.cemplung = 0;
}
export const kendaraanDekat = () => G.kendaraan.filter(k => k.ada && k.w === G.aktif.id && k.g.position.distanceTo(P.pos) < 7.5).sort((a, b) => a.g.position.distanceTo(P.pos) - b.g.position.distanceTo(P.pos))[0];
export function naikTurun() {
  if (P.naik) return turunKend(); const k = kendaraanDekat(); if (!k) return false; P.naik = k; P.pos.copy(k.g.position); P.hadap = k.g.rotation.y; P.vel.set(0, 0, 0); bunyi('mesin'); pancar('naik', k.k); return true;
}
export function turunKend() { const k = P.naik; if (!k) return; P.naik = null; k.g.rotation.x = k.g.rotation.z = 0; const w = G.aktif; if (w.skala === 0) { P.pos.addScaledVector(kanan, 3); P.vel.set(0, 0, 0); P.puncak = P.pos.y; P.darat = false; if (k.k === 'kumbang') k.g.position.y = w.tinggi(k.g.position.x, k.g.position.y, k.g.position.z) + 1; } else P.pos.addScaledVector(kanan, 3); bunyi('klik'); return true; }
export function panggil(k) {
  const o = G.kendaraan.find(x => x.k === k), w = G.aktif; if (P.naik) return { no: `Kamu sedang naik ${NKEND[P.naik.k].toLowerCase()}. Turun dulu, ya.` }; if (w.skala === 2) return { no: 'Di antara atom tidak ada kendaraan. Kendaraannya sendiri terbuat dari triliunan atom!' };
  if (k === 'kapsul' && w.skala !== 1) return { no: 'Kapsul sel hanya muncul di skala Sel. Mengecil dulu, lalu panggil lagi.' }; if (k !== 'kapsul' && w.skala !== 0) return { no: `${NKEND[k]} terlalu besar untuk tempat ini. Bagaimana kalau kapsul sel?` };
  const p = P.pos.clone().addScaledVector(G.majuDatar, 5); if (k === 'perahu') { const dx = p.x - kolam.cx, dz = p.z - kolam.cz, q = Math.hypot(dx / kolam.rx, dz / kolam.rz); if (P.pos.z > 24 || q > 1.7) return { no: 'Perahu daun butuh kolam. Ayo mendekat ke kolam dulu.' }; const m = Math.min(1, .88 / q); p.set(kolam.cx + dx * m, kolam.y + .15, kolam.cz + dz * m); } else if (k === 'kumbang') p.y = w.tinggi(p.x, P.pos.y + 3, p.z) + 1; else p.copy(P.pos).addScaledVector(G.maju, 5);
  w.batas(p); o.w = w.id; o.ada = true; o.g.position.copy(p); o.g.rotation.set(0, kamera.yaw + PI, 0); percik(p.clone(), '#ffd23f', 50, 9); return `${NKEND[k]} datang! ${G.sentuh ? 'Ketuk tombol helm untuk naik.' : 'Tekan F untuk naik.'}`;
}
export function taruhPemain(p, yaw) { P.pos.copy(p); P.vel.set(0, 0, 0); P.puncak = p.y; P.darat = false; P.naik = null; P.cemplung = 0; if (yaw !== undefined) { kamera.yaw = yaw; P.hadap = yaw + PI; kamera.pitch = G.aktif.skala ? .12 : .26; } arahkan(); if (G.aktif.skala === 0) { P.pos.y = Math.max(G.aktif.tinggi(p.x, p.y + 1.5, p.z), p.y - 1); P.puncak = P.pos.y; } kamera.lompat = true; }

/* ---------- kamera ---------- */
const sasar = V(), mau = V(), cp = V(), dalam = V();
const buntu = (w, p) => { if (w.skala === 0) { if (p.y < w.tanahDasar(p.x, p.z) + .5) return true; for (const s of w.padat) if (s.t === 'b' ? p.x > s.x0 - .4 && p.x < s.x1 + .4 && p.z > s.z0 - .4 && p.z < s.z1 + .4 && p.y < s.y1 + .4 && p.y > s.y0 - .4 : s.t === 'c' && s.r > 2 && p.y < s.y1 && p.y > s.y0 && (p.x - s.x) ** 2 + (p.z - s.z) ** 2 < (s.r + .4) ** 2) return true; return false; } if (w.id !== 'tanah') return false; for (const s of w.padat) if (s.t === 's' ? p.distanceTo(s.p) < s.r + .6 : titikKapsul(p, s, tk).distanceTo(p) < s.r + .6) return true; return false; };
export function gerakKamera(dt) {
  const c = kamera.cam; kamera.diam += dt; if (kamera.film) { const f = kamera.film, k = kamera.lompat ? 1 : 1 - Math.exp(-(f.k || 1.6) * dt); c.position.lerp(f.p, k); dalam.lerp(f.l, k); c.lookAt(dalam); kamera.lompat = false; return; }
  arahkan(); const w = G.aktif, d = (P.naik ? (P.naik.k === 'perahu' ? 13 : 14) : w.skala ? 11 : 9.2) * kamera.zoom; sasar.copy(P.pos).y += P.naik ? 2 : 1.75; const lama = kamera.lompat; dalam.lerp(sasar, lama ? 1 : 1 - Math.exp(-(P.naik ? 9 : 16) * dt)); mau.copy(G.maju).multiplyScalar(-1);
  let j = d; for (let i = 1; i <= 14; i++) { cp.copy(dalam).addScaledVector(mau, d * i / 14); if (buntu(w, cp)) { j = Math.max(1.6, d * (i - 1) / 14 - .3); break; } } kamera.d = lama ? j : j < kamera.d ? damp(kamera.d, j, 18, dt) : damp(kamera.d, j, 3, dt); c.position.copy(dalam).addScaledVector(mau, kamera.d); if (w.skala === 0) { const h = w.tanahDasar(c.position.x, c.position.z) + .5; if (c.position.y < h) c.position.y = h; } c.lookAt(dalam); P.g.visible = kamera.d > 2 || !!P.naik; kamera.lompat = false;
  const lb = P.naik && P.laju > 30 ? 66 : 56; if (Math.abs(c.fov - lb) > .1) { c.fov = damp(c.fov, lb, 3, dt); c.updateProjectionMatrix(); }
}
