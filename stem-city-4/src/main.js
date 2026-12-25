// STEM City 4: Jungle. Pengembang @mtamim. Titik masuk: menyusun dunia, masukan, dan putaran utama.
import * as THREE from 'three';
import { S, muat, simpan, tulis, bisaSimpan, poin } from './store.js';
import { P, hAt, waterAt, buildHeights, buildTerrain, jalanTex, titikJalur } from './terrain.js';
import { mat, U, hitungVit, vitAt } from './mats.js';
import { buildFlora, buildRumput, pohonAda, NAMA } from './flora.js';
import { Langit, buildAir, env, malam } from './langit.js';
import { buildBangunan, zetta as buatZetta } from './bangun.js';
import { buildFauna, updateFauna, satwa, HIDUP } from './fauna.js';
import { W, mulaiDunia, updateDunia, gua, letup, tinggiPijak, arahKe } from './dunia.js';
import { pem, kam, inp, buatPemain, updatePemain, animKend, updateKamera, pindahKe, naik, turun, kendDekat, panggilKend } from './pemain.js';
import { kait, perintah, detakKekuatan, teka, suhu, NAMA_KEND, lakukan } from './kekuatan.js';
import { animHolo } from './hologram.js';
import { updateGua, bayi } from './gua.js';
import * as M from './misi.js';
import * as L from './layar.js';
import { SPESIES } from './data/spesies.js';
import { isiIkon, zetta, dialog, pesan, adaBlok, adaBicara, tutupLewat, lanjut, pilihNomor, detakBicara, bicaraTerakhir, kabar, jendela, tutupJendela, lapisBuka, hud, jam, equal, tanda, chip, terapOpsi } from './ui.js';
import { siapBunyi, updateBunyi, efek } from './bunyi.js';
import * as J from './jev.js';
import * as O from './otak.js';
import * as A from './alat.js';
import { $, h, bus, idn, clamp, damp, dampAng, dist2, TAU } from './util.js';

let ren, scene, cam, langit, rumput, Z, sen, jalan = false, t = 0, mutuKini = -1, jedaTeka = 150;

/* ---------- mutu gambar ---------- */
const MUTU = [{ pr: 0.8, r: 0.25, b: 0, far: 270, kb: 0.0062 }, { pr: 1, r: 0.5, b: 1024, far: 460, kb: 0.0036 }, { pr: 1.4, r: 0.8, b: 2048, far: 2200, kb: 0.0019 }, { pr: 2, r: 1, b: 2048, far: 2200, kb: 0.0019 }];
function pasangMutu(m) {
  if (m === mutuKini) return; mutuKini = m; const q = MUTU[m]; ren.setPixelRatio(Math.min(devicePixelRatio || 1, q.pr)); rumput.set(q.r); cam.far = q.far; env.kabut = q.kb;
  langit.sun.castShadow = !!q.b; if (q.b && langit.sun.shadow.mapSize.x !== q.b) { langit.sun.shadow.mapSize.set(q.b, q.b); langit.sun.shadow.map?.dispose(); langit.sun.shadow.map = null; } ukur();
}
const autoMutu = { n: 0, s: 0, m: 2, tahan: 0 };
function terapMutu() { if (S.opsi.mutu === 'auto') pasangMutu(autoMutu.m); else pasangMutu(+S.opsi.mutu); }
function nilaiMutu(ms) { if (S.opsi.mutu !== 'auto' || document.hidden) return; autoMutu.n++; autoMutu.s += ms; if (autoMutu.n < 90) return; const r = autoMutu.s / autoMutu.n; autoMutu.n = autoMutu.s = 0; if (r > 31 && autoMutu.m > 0) { autoMutu.m--; autoMutu.tahan = 12; terapMutu(); } else if (r < 17.5 && autoMutu.m < 3 && autoMutu.tahan-- <= 0) { autoMutu.m++; autoMutu.tahan = 1e9; terapMutu(); } }
function ukur() { const w = innerWidth, q = innerHeight; ren.setSize(w, q, false); cam.aspect = w / q; cam.fov = w < q ? 68 : 58; cam.updateProjectionMatrix(); }

/* ---------- potret ---------- */
const fc = document.createElement('canvas'); fc.width = 264; fc.height = 198;
function ambil(cm, w = 264, q = 198) { fc.width = w; fc.height = q; const eye = U.uEye.value.clone(); U.uEye.value.copy(cm.position); ren.render(scene, cm); U.uEye.value.copy(eye); const c = ren.domElement, r = w / q, cw = Math.min(c.width, c.height * r), ch = cw / r; fc.getContext('2d').drawImage(c, (c.width - cw) / 2, (c.height - ch) / 2, cw, ch, 0, 0, w, q); return fc.toDataURL('image/jpeg', w > 300 ? 0.85 : 0.72); }
const ukuran = new THREE.Box3(), vc = new THREE.Vector3(), vs = new THREE.Vector3();
kait.potret = o => {
  const s = SPESIES[o.id]; if (!s) return; const cm = new THREE.PerspectiveCamera(36, cam.aspect, 0.1, 900); if (o.g) { o.g.updateWorldMatrix(true, true); ukuran.setFromObject(o.g); ukuran.getCenter(vc); ukuran.getSize(vs); } else { vc.set(o.x, hAt(o.x, o.z) + o.h * 0.5, o.z); vs.set(o.h * 0.6, o.h, o.h * 0.6); }
  const R = Math.max(vs.x, vs.y * 1.15, vs.z, 0.3), d = R / 2 / Math.tan(18 * Math.PI / 180) * 1.15 * Math.max(1, 1.33 / cam.aspect) + R * 0.3, a = o.g ? o.g.rotation.y + 0.75 : Math.atan2(pem.x - o.x, pem.z - o.z); let y = vc.y + R * 0.18; const x = vc.x + Math.sin(a) * d, z = vc.z + Math.cos(a) * d; y = Math.max(y, hAt(x, z) + 0.3, waterAt(x, z) + 0.3); cm.position.set(x, y, z); cm.lookAt(vc); cm.updateMatrixWorld();
  const po = pem.orang.g.visible, zo = Z.g.visible; pem.orang.g.visible = Z.g.visible = false; W.tuju.visible = false; const f = ambil(cm); pem.orang.g.visible = po; Z.g.visible = zo; efek('foto'); const baru = !S.spesies[o.id]; S.spesies[o.id] = { w: S.spesies[o.id]?.w || Date.now(), f }; simpan(); $('#tirai').animate?.([{ opacity: 0.0, background: '#fff' }, { opacity: 0.85, background: '#fff' }, { opacity: 0, background: '#fff' }], { duration: 320 });
  if (baru) poin(8, `spesies baru: ${s[0]}`); const n = Object.keys(S.spesies).length; pesan(W.zetta.tidur ? 'Catatan' : 'Zetta', `${s[0]}${s[1] ? `, nama ilmiahnya ${s[1]}` : ''}. ${s[5]}`, { catat: `Buku lapangan: ${n} dari ${Object.keys(SPESIES).length} jenis`, lama: 16000, tombol: [{ t: 'Buka buku lapangan', f: () => L.bukaJurnal('buku') }] });
};
kait.foto = () => {
  const o = spesiesDekat(true); if (o) return kait.potret(o); W.tuju.visible = false; const f = ambil(cam, 1200, 900); efek('foto'); jendela('Fotomu', h('div', h('img', { src: f, alt: 'Foto dari Rimba Nadi', style: { width: '100%', borderRadius: '18px 6px 18px 6px' } }), h('p', 'Tidak ada spesies baru di dekatmu, jadi kupotret pemandangannya.'), h('div.aksi', h('button.btn.u', { type: 'button', onclick: () => h('a', { href: f, download: 'rimba-nadi.jpg' }).click() }, 'Unduh foto'))), { lebar: '40rem' });
};
const FLORA = Object.entries(HIDUP).filter(([, d]) => d.flora);
function spesiesDekat(semua) {
  if (gua.aktif || pem.drone) return null; let b = null, k = 1; for (const o of satwa) { if (!semua && S.spesies[o.id]) continue; if (S.spesies[o.id] || !SPESIES[o.id] || o.ada < 0.6 || !o.g.visible) continue; const d = Math.hypot(o.x - pem.x, o.z - pem.z, (o.y - pem.y) * 0.5) / (o.d.jarak || 10); if (d < k) { k = d; b = o; } } if (b) return b;
  for (const [id, d] of FLORA) { if (S.spesies[id]) continue; for (const p of pohonAda) if (p.t === d.flora && Math.abs(p.x - pem.x) < 9 && dist2(p.x, p.z, pem.x, pem.z) < (d.jarak || 8)) return { id, x: p.x, z: p.z, h: p.h }; } return null;
}

/* ---------- aksi di sekitar ---------- */
let aksi = null;
const tujuPanah = () => W.bebasTuju || M.tujuan();
kait.tuju = tujuPanah;
function cariAksi() {
  if (adaBlok() || lapisBuka() || kam.paksa || M.sibuk()) return null; if (gua.aktif) return { t: M.dekatPintu() && bayi.every(b => b.ikut) ? 'Keluar dari gua' : 'Kirim denyut', f: M.aksiGua }; if (pem.drone) return { t: 'Matikan drone lebah', f: M.hentiDrone };
  let n = null, d = 3.7; if (!pem.kend && !pem.layang) for (const id in W.npc) { const q = W.npc[id], e = dist2(q.x, q.z, pem.x, pem.z); if (!q.hilang && e < d && Math.abs(q.y - pem.y) < 3) { d = e; n = q; } }
  if (M.diTempat() && M.labelAksi()) return { t: M.labelAksi(), f: () => { M.akhiriNpc(); M.jalankan(); } }; if (n && kait.npc !== n) return { t: `Bicara dengan ${n.d.nama}`, f: () => M.sapaNpc(n) };
  const s = spesiesDekat(); if (s) return { t: `Potret ${S.spesies[s.id] ? SPESIES[s.id][0] : 'makhluk ini'}`, f: () => kait.potret(s) }; if (!pem.kend) for (const m of W.mesin) if (!m.baik && dist2(m.x, m.z, pem.x, pem.z) < 5) return { t: `Perbaiki ${m.n.toLowerCase()}`, f: () => perintah('perbaiki mesin ini') };
  return null;
}
function tekanAksi() { if (lapisBuka()) return; if (adaBlok()) return void lanjut(); const a = aksi || cariAksi(); if (a) { tutupLewat(); a.f(); } else if (lanjut()) return; }
function tekanKend() { if (lapisBuka() || adaBlok() || gua.aktif || pem.drone) return; if (pem.kend) { turun(); return; } const v = kendDekat(); if (v) { naik(v); kabar(NAMA_KEND[v.id]); return; } if (W.zetta.tidur) return void kabar('Tidak ada kendaraan di dekatmu'); perintah('panggil jip'); }

/* ---------- masukan ---------- */
const ketik = () => /INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName || '');
function masukan() {
  addEventListener('keydown', e => {
    if (!jalan) return; if (e.key === 'Escape') { if (ketik() && !lapisBuka()) return void document.activeElement.blur(); if (tutupJendela()) return; if (kait.npc) return void M.akhiriNpc(); if (adaBicara() && !adaBlok()) return void tutupLewat(); if (pem.drone) M.hentiDrone(); return; }
    if (lapisBuka() || ketik() || e.ctrlKey || e.metaKey || e.altKey) return; const c = e.code; if (adaBlok() && (c === 'Enter' || c === 'Space') && document.activeElement?.tagName !== 'BUTTON') { if (!e.repeat) lanjut(); e.preventDefault(); return; } if (document.activeElement?.tagName === 'BUTTON' && (c === 'Enter' || c === 'Space')) { if (adaBlok()) return; document.activeElement.blur(); }
    if (/^(Arrow|Space)/.test(c)) e.preventDefault(); if (e.repeat) return; siapBunyi(); inp.k[c] = true;
    if (/^(Digit|Numpad)[1-9]$/.test(c)) pilihNomor(+c.slice(-1) - 1); else if (c === 'KeyE') tekanAksi(); else if (c === 'KeyF') tekanKend(); else if (c === 'KeyT' || c === 'Enter') { e.preventDefault(); inp.k = {}; $('#tulis').focus(); } else if (c === 'KeyQ') L.daftarKemampuan(); else if (c === 'KeyM') gua.aktif ? kabar('Peta tidak bekerja di dalam gua') : L.bukaPeta(); else if (c === 'KeyJ') L.bukaJurnal(); else if (c === 'KeyP') kait.foto();
  });
  addEventListener('keyup', e => { inp.k[e.code] = false; }); addEventListener('blur', () => { inp.k = {}; inp.jx = inp.jz = 0; inp.naik = inp.turun = inp.lari = false; });
  const cv = ren.domElement, jr = new Map(); let cb = 0;
  cv.addEventListener('pointerdown', e => { siapBunyi(); if (ketik()) document.activeElement.blur(); jr.set(e.pointerId, [e.clientX, e.clientY]); try { cv.setPointerCapture(e.pointerId); } catch { /* lama */ } kam.seret = true; });
  cv.addEventListener('pointermove', e => { const a = jr.get(e.pointerId); if (!a) return; const dx = e.clientX - a[0], dy = e.clientY - a[1]; a[0] = e.clientX; a[1] = e.clientY; if (jr.size === 2) { const [p, q] = [...jr.values()], d = Math.hypot(p[0] - q[0], p[1] - q[1]); if (cb) kam.z = clamp(kam.z * cb / d, 0.45, 2.4); cb = d; return; } const s = e.pointerType === 'touch' ? 0.0062 : 0.0048; kam.yaw -= dx * s; kam.pitch = clamp(kam.pitch + dy * s, -0.35, 1.25); });
  const up = e => { jr.delete(e.pointerId); cb = 0; if (!jr.size) { kam.seret = false; kam.lepas = t; } }; cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up); cv.addEventListener('wheel', e => { e.preventDefault(); kam.z = clamp(kam.z * (1 + Math.sign(e.deltaY) * 0.09), 0.45, 2.4); }, { passive: false }); cv.addEventListener('contextmenu', e => e.preventDefault());
  const jari = () => document.body.classList.add('jari'); if (matchMedia('(pointer:coarse)').matches) jari(); addEventListener('touchstart', jari, { passive: true, once: true });
  const tu = $('#tuas'), ti = tu.querySelector('i'); let ip = null; const geser = e => { const r = tu.getBoundingClientRect(), R = r.width / 2; let x = (e.clientX - r.left - R) / (R * 0.72), y = (e.clientY - r.top - R) / (R * 0.72); const q = Math.hypot(x, y); if (q > 1) { x /= q; y /= q; } inp.jx = Math.abs(x) < 0.12 ? 0 : x; inp.jz = Math.abs(y) < 0.12 ? 0 : -y; ti.style.transform = `translate(${x * R * 0.6}px,${y * R * 0.6}px)`; };
  tu.addEventListener('pointerdown', e => { e.preventDefault(); siapBunyi(); ip = e.pointerId; try { tu.setPointerCapture(ip); } catch { /* lama */ } geser(e); }); tu.addEventListener('pointermove', e => { if (e.pointerId === ip) geser(e); }); const lp = e => { if (e.pointerId !== ip) return; ip = null; inp.jx = inp.jz = 0; ti.style.transform = ''; }; tu.addEventListener('pointerup', lp); tu.addEventListener('pointercancel', lp);
  const tahan = (id, a, b) => { const e = $(id); e.addEventListener('pointerdown', q => { q.preventDefault(); siapBunyi(); a(); }); for (const n of ['pointerup', 'pointercancel', 'pointerleave']) e.addEventListener(n, b); e.addEventListener('contextmenu', q => q.preventDefault()); }; tahan('#tJ', () => (inp.naik = true), () => (inp.naik = false)); tahan('#tL', () => { if (terbang() || pem.drone) inp.turun = true; else { inp.lari = !inp.lari; $('#tL').classList.toggle('on', inp.lari); } }, () => (inp.turun = false)); $('#tE').onclick = tekanAksi; $('#tF').onclick = tekanKend; $('#tanda').onclick = tekanAksi;
  $('#misi').onclick = () => L.bukaJurnal('misi'); $('#peta').onclick = () => (gua.aktif ? kabar('Peta tidak bekerja di dalam gua') : L.bukaPeta()); $('#bjurnal').onclick = () => L.bukaJurnal(); $('#batur').onclick = () => L.bukaAtur(terapMutu); $('#zwajah').onclick = () => L.daftarKemampuan();
  $('#bar').onsubmit = e => { e.preventDefault(); siapBunyi(); const i = $('#tulis'), v = i.value; i.value = ''; i.blur(); if (v.trim() && !adaBlok()) perintah(v); else if (adaBlok()) kabar('Tanggapi dulu percakapan ini'); };
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition; if (SR) { const m = $('#mik'); let on = null; m.onclick = () => { if (on) return void on.stop(); try { on = new SR(); on.lang = 'id-ID'; on.interimResults = false; on.onresult = e => { const v = e.results[0][0].transcript; if (v) perintah(v); }; on.onerror = e => kabar(e.error === 'not-allowed' ? 'Izinkan mikrofon di peramban untuk memakai suara' : 'Suaramu belum tertangkap. Coba lagi.'); on.onend = () => { on = null; m.classList.remove('on'); }; on.start(); m.classList.add('on'); kabar('Mendengarkan'); } catch { on = null; kabar('Mikrofon tidak bisa dipakai di sini'); } }; const at = () => m.classList.toggle('sembunyi', !(S.opsi.ai && S.opsi.buka)); setInterval(at, 700); at(); }
  const catatPos = () => { if (!jalan) return; if (!gua.aktif) S.pos = [+pem.x.toFixed(1), +pem.z.toFixed(1), +pem.yaw.toFixed(2)]; S.jam = +env.t.toFixed(2); tulis(); }; addEventListener('pagehide', catatPos); document.addEventListener('visibilitychange', () => { if (document.hidden) catatPos(); });
  addEventListener('resize', ukur); ren.domElement.addEventListener('webglcontextlost', e => { e.preventDefault(); tulis(); gagal('Kartu grafis berhenti sebentar', 'Kemajuanmu sudah tersimpan. Muat ulang halaman ini untuk melanjutkan.'); });
}
const terbang = () => pem.layang || pem.kend?.id === 'capung';

/* ---------- Zetta mengikuti ---------- */
const zp = { x: 0, y: 0, z: 0, siap: 0, yaw: 0, ek: 0 };
function updateZetta(dt) {
  const s = clamp(pem.skala, 0.25, 1.8); if (Z.tidur) { const y = tinggiPijak(zp.x, zp.z, zp.y + 1); zp.y = damp(zp.y, y + 0.35, 4, dt); if (dist2(zp.x, zp.z, pem.x, pem.z) > 60 && S.misi[8] && !S.misi[8].selesai) { zp.x = P.induk.x + 13; zp.z = P.induk.z + 11; } }
  else { let px, py, pz; if (pem.drone) { px = pem.x + 1.2; py = pem.y + 1.5; pz = pem.z + 0.6; } else { const a = kam.yaw - 1.05, r = (pem.kend ? 3.4 : pem.layang ? 2.6 : 1.55) * (s > 1 ? s : Math.max(0.5, s)); px = pem.x + Math.sin(a) * -r * 0.2 + Math.cos(kam.yaw) * r; pz = pem.z + Math.cos(a) * -r * 0.2 - Math.sin(kam.yaw) * r; if (gua.aktif) { px = pem.x - Math.sin(kam.yaw) * 0.3 + Math.cos(kam.yaw) * 0.8; pz = pem.z - Math.cos(kam.yaw) * 0.3 - Math.sin(kam.yaw) * 0.8; if (gua.padat(px, pz)) { px = pem.x; pz = pem.z; } } py = Math.max(gua.aktif ? 0 : Math.max(hAt(px, pz), waterAt(px, pz)) + 0.7, pem.y + 1.05 * s + (gua.aktif && px === pem.x ? 1.4 : 0)); }
    if (!zp.siap || dist2(zp.x, zp.z, px, pz) > 40) { zp.x = px; zp.y = py; zp.z = pz; zp.siap = 1; } const k = pem.kend || pem.layang ? 9 : 4.2; zp.x = damp(zp.x, px, k, dt); zp.y = damp(zp.y, py, k, dt); zp.z = damp(zp.z, pz, k, dt); }
  const bic = performance.now() < bicaraTerakhir.sampai && !Z.tidur; const mau = bic || Z.kerja > 0 || pem.v < 0.5 ? Math.atan2(cam.position.x - zp.x, cam.position.z - zp.z) * 1 : pem.yaw; zp.yaw = dampAng(zp.yaw, mau, 5, dt); if (Z.tari > 0) { Z.tari -= dt; zp.yaw += dt * 7; } if (Z.kerja > 0) Z.kerja -= dt; Z.g.position.set(zp.x, zp.y + (Z.tari > 0 ? Math.abs(Math.sin(t * 6)) * 0.3 : 0), zp.z); Z.g.rotation.set(Z.tidur ? 0.25 : 0, zp.yaw, Z.kerja > 0 ? Math.sin(t * 20) * 0.06 : 0); Z.g.scale.setScalar(0.86 * (gua.aktif ? 0.75 : s));
  if (!Z.tidur && Z.ekspresi !== 'senang') { zp.ek += dt; if (zp.ek > (Z.ekspresi === 'pikir' ? 9 : 5)) { Z.ekspresi = 'senang'; zp.ek = 0; } } else zp.ek = 0; Z.update(dt, t, bic);
}

/* ---------- putaran ---------- */
let hitung = 0, jp = 0, js = 0;
function langkah(dt0) {
  const dt = dt0 * W.laju; t += dt; U.uT.value = t; if (lapisBuka() || adaBlok() || !jalan || M.sibuk()) { inp.k = {}; inp.jx = inp.jz = 0; inp.naik = false; }
  if (jalan || !kam.paksa) updatePemain(dt, t); else { const b = pem.beku; pem.beku = true; updatePemain(dt, t); pem.beku = b; } animKend(dt, t); updateFauna(dt, t, pem, W.panggil); const q = jalan ? tujuPanah() : null; if (W.bebasTuju && dist2(W.bebasTuju.x, W.bebasTuju.z, pem.x, pem.z) < 6) W.bebasTuju = null; updateDunia(dt, t, pem, q, terbang()); if (jalan) M.updateMisi(dt0, t); updateGua(dt, t); detakKekuatan(dt0); if (W.holo) animHolo(W.holo, dt, t, cam);
  U.uThermal.value = damp(U.uThermal.value, W.termal > 0 ? 1 : 0, 5, dt0); U.uXray.value = damp(U.uXray.value, W.akar > 0 && !gua.aktif ? 1 : 0, 4, dt0); if (!kam.paksa) kam._l = null; updateKamera(dt0, cam); langit.update(dt, cam.position, U.uFocus.value, S.opsi.tenang); updateZetta(dt0); if (hitung++ % 3 === 0) hitungVit();
  sen.intensity = damp(sen.intensity, W.senter && !gua.aktif ? 160 : 0, 8, dt0); sen.position.set(pem.x + Math.sin(kam.yaw) * 0.4, pem.y + 1.6, pem.z + Math.cos(kam.yaw) * 0.4); sen.target.position.set(pem.x + Math.sin(kam.yaw) * 14, pem.y + 0.4, pem.z + Math.cos(kam.yaw) * 14);
  updateBunyi(dt0, pem, 0); if (jalan) layarHud(dt0, q);
}
function layarHud(dt, q) {
  detakBicara(); aksi = cariAksi(); tanda(aksi && !adaBlok() && !lapisBuka() ? aksi.t : '', document.body.classList.contains('jari') ? '●' : 'E');
  if ((jp -= dt) <= 0) {
    jp = 0.12; const k = M.kini(), b = W.bebasTuju; hud(b ? { no: 'Penunjuk arah', judul: b.n, teks: 'Ikuti panah kuning', jarak: dist2(b.x, b.z, pem.x, pem.z) } : k ? { no: `Misi ${k.n} dari 8`, judul: k.D.j, teks: M.teksTahap(), jarak: q && !gua.aktif && dist2(q.x, q.z, pem.x, pem.z) > 7 ? dist2(q.x, q.z, pem.x, pem.z) : null } : { no: S.tamat ? 'Rimba pulih' : 'Jelajah bebas', judul: 'Penjaga Rimba', teks: 'Potret satwa, luruskan mitos, atau selesaikan kasus', jarak: null }); jam(env.t); L.petaKecil(gua.aktif);
    const c = []; if (pem.kend) c.push(`${NAMA_KEND[pem.kend.id]} ${Math.round(pem.v * 3.6)} km/jam`, pem.kend.id === 'capung' ? 'Spasi naik, C turun' : 'F untuk turun'); if (pem.layang) c.push(`Melayang ${Math.round(pem.y - Math.max(hAt(pem.x, pem.z), 0))} m di atas tanah`); if (!gua.aktif && (pem.y > 38 || (k && k.n === 7 && k.m.t > 0))) c.push(`Ketinggian ${idn(Math.round(pem.y * 10), 0)} m`, `Suhu ${idn(suhu(pem.y))} °C`); if (W.termal > 0) c.push(`Lensa panas ${Math.ceil(W.termal)} detik`); if (W.akar > 0 && W.akar < 100) c.push(`Lensa akar ${Math.ceil(W.akar)} detik`); if (pem.sayap && !pem.layang) c.push('Lompat lalu tekan Spasi lagi untuk melayang'); if (kait.kasus) c.push(`Kasus: ${kait.kasus.judul}`); chip(document.body.classList.contains('jari') ? c.map(x => x.replace('Spasi naik, C turun', 'Panah atas naik, panah ganda turun').replace('F untuk turun', 'Tombol jip untuk turun').replace('tekan Spasi lagi', 'tekan lompat lagi')).slice(0, 2) : c);
  }
  if ((js -= dt) <= 0) { js = 4; if (!gua.aktif) S.pos = [+pem.x.toFixed(1), +pem.z.toFixed(1), +pem.yaw.toFixed(2)]; S.jam = +env.t.toFixed(2); S.menit += 4 / 60; simpan(); }
  const boleh = !adaBicara() && !lapisBuka() && !M.sibuk() && !Z.tidur && !gua.aktif && !pem.drone && !kait.npc && !kait.kasus && !kam.paksa && !ketik(); if (boleh && (jedaTeka -= dt) <= 0) { jedaTeka = 170; teka(true); }
}
let lalu = 0;
function putar(w) { requestAnimationFrame(putar); const ms = w - lalu; lalu = w; if (henti) return; const dt = clamp(ms / 1000, 0.001, 0.05); try { langkah(dt); ren.render(scene, cam); } catch (e) { console.error(e); if (++galat > 30) { henti = true; tulis(); gagal('Ada yang tersangkut', 'Kemajuanmu sudah tersimpan. Muat ulang halaman ini untuk melanjutkan.'); } } if (jalan) nilaiMutu(ms); }
let henti = false, galat = 0;
function gagal(a, b) { const m = $('#muat'); m.replaceChildren(h('div', a, h('small', b))); m.classList.remove('sembunyi'); }

/* ---------- mulai ---------- */
async function mulaiMain(baru, ganti) {
  jalan = true; void ganti; siapBunyi(); kam.paksa = null; $('#hud').classList.remove('tutup'); equal(); S.mulai = true; S.kunjungan++; simpan(); buatPemain(); ren.domElement.focus({ preventScroll: true }); const nm = S.tokoh === 'dina' ? 'Dina' : 'Raka';
  if (!baru) { const p = S.pos; if (p) pindahKe(p[0], p[1], null, p[2]); const lm = (Date.now() - S.terakhir) / 36e5; zetta(`${lm > 20 ? 'Lama tidak bertemu' : 'Kamu kembali'}, ${nm}! ${M.kini() ? `Kita sedang di misi ${M.kini().D.j}. ${M.teksTahap()}.` : 'Rimba baik-baik saja.'}`); if (!bisaSimpan) kabar('Peramban ini menolak penyimpanan. Unduh cadangan lewat pengaturan.'); M.masukTahap(); return; }
  kam.yaw = pem.yaw = Math.PI; const v = panggilKend('kumbang').v; v.x = P.gerbang.x + 9; v.z = P.gerbang.z - 2; v.y = hAt(v.x, v.z) + 0.1; v.yaw = Math.PI; v.m.g.position.set(v.x, v.y, v.z);
  await dialog('Zetta', `${nm}, dengar. Tidak ada apa-apa, kan? Tidak ada burung, tidak ada katak.`); await dialog('Zetta', 'Ini Rimba Nadi, paru-paru STEM City. Tiga hari lalu ia bisu, dan warnanya memudar. Tujuh Menara Jamur yang menghubungkannya padam.'); await dialog('Zetta', 'Setiap kali kamu memahami satu hubungan di rimba, satu suara akan kembali. Aku membantu, tetapi kamu yang berpikir.');
  const j = document.body.classList.contains('jari'); await dialog('Zetta', j ? 'Pakai lingkaran kiri untuk berjalan, dan geser layar untuk melihat. Ikuti panah kuning. Tulis perintah untukku di bawah, misalnya: turunkan hujan.' : 'Berjalan dengan W A S D, dan geser tetikus untuk melihat. Ikuti panah kuning. Tekan T untuk memberiku perintah, misalnya: turunkan hujan.', { catat: j ? null : 'Tekan F di dekat jip untuk mengemudi. Tekan Q untuk melihat semua kemampuanku.' }); if (!bisaSimpan) kabar('Peramban ini menolak penyimpanan. Unduh cadangan lewat pengaturan.'); M.masukTahap(); kabar('Misi 1: Detektif Air', true);
}
bus.on('airDalam', () => kabar('Airnya terlalu dalam untuk kendaraan ini')); bus.on('layang', () => kabar('W menukik, S melambat, A dan D berbelok')); bus.on('jev', s => { $('#aipil').classList.toggle('sibuk', s === 'mulai'); }); bus.on('jawabBayi', () => {});

async function siap() {
  muat(); isiIkon(); try { await Promise.race([Promise.all(['800 40px Grandstander', '900 60px Grandstander'].map(f => document.fonts.load(f))), new Promise(r => setTimeout(r, 1500))]); } catch { /* huruf cadangan */ } await new Promise(r => setTimeout(r, 30));
  try { ren = new THREE.WebGLRenderer({ canvas: $('#kanvas'), antialias: true, powerPreference: 'high-performance' }); } catch { return gagal('Perangkat ini belum bisa menampilkan 3D', 'Coba peramban lain yang terbaru, atau nyalakan akselerasi perangkat keras di pengaturan peramban.'); }
  ren.shadowMap.enabled = true; ren.shadowMap.type = THREE.PCFSoftShadowMap; ren.toneMapping = THREE.NeutralToneMapping; scene = new THREE.Scene(); cam = new THREE.PerspectiveCamera(58, 1, 0.1, 2200); Object.assign(W, { scene, cam, ren });
  buildHeights(); scene.add(buildTerrain(mat({ hidup: true, salju: true, tanah: true, hangat: 0.08 }))); rumput = buildRumput(scene); U.uJalan.value = jalanTex(); W.bangunan = buildBangunan(scene); buildFlora(scene); langit = new Langit(scene, ren); W.langit = langit; langit.onKilat = () => setTimeout(() => efek('guntur'), 600); buildAir(scene); env.t = S.jam || 7; buildFauna(scene); mulaiDunia(); if (!S.tokoh) S.tokoh = 'raka'; buatPemain(); Z = W.zetta = buatZetta(); if (S.warna.zetta) Z.warna.color.set(S.warna.zetta); scene.add(Z.g); sen = new THREE.SpotLight('#fff3d0', 0, 34, 0.5, 0.6, 1.6); scene.add(sen, sen.target);
  M.buatTokoh(); M.terapkanSimpanan(); hitungVit(1); L.buatPeta(); terapOpsi(); if (matchMedia('(prefers-reduced-motion:reduce)').matches && !S.mulai) { S.opsi.tenang = true; terapOpsi(); } const sentuh = matchMedia('(pointer:coarse)').matches; autoMutu.m = sentuh ? 1 : 2; terapMutu(); ukur(); masukan(); kait.daftar = L.daftarKemampuan;
  const p = P.gerbang; pem.z = p.z - 4; pem.y = hAt(pem.x, pem.z); pem.yaw = 0.35; for (let i = 0; i < 40; i++) langit.update(0.1, cam.position, U.uFocus.value, true); const lebar = innerWidth > innerHeight; const pos = new THREE.Vector3(p.x + (lebar ? -2.6 : 0), hAt(p.x, p.z) + 2, p.z + (lebar ? 4 : 6.4)); cam.position.copy(pos); kam.paksa = { p: pos, l: new THREE.Vector3(p.x + (lebar ? -1.7 : 0), hAt(p.x, p.z) + (lebar ? 1.5 : 0.3), p.z - 4), k: 3 };
  if (location.hash === '#uji') pintuUji(); requestAnimationFrame(w => { lalu = w; putar(w); $('#muat').classList.add('sembunyi'); L.judul(mulaiMain); });
}
/** Hanya untuk pengujian otomatis: buka dengan #uji. */
function pintuUji() { window.uji = { O, A, jalur: titikJalur, S: () => S, W, pem, kam, env, U, inp, kait, M, L, J, P, cam, ren, scene, gua, bayi, hAt, waterAt, vitAt, satwa, perintah, lakukan, tekanAksi, tekanKend, pindahKe, tujuPanah, arahKe, letup, teka, aksi: () => aksi, sibuk: () => M.sibuk(), blok: adaBlok, lapis: lapisBuka, henti: v => (henti = v), gambar: () => ren.render(scene, cam), jalanSaja: d => { t += d; updatePemain(d, t); }, maju: (d, n = 1 / 30) => { for (let a = 0; a < d; a += n) langkah(n); }, malam, mutu: () => mutuKini, pasangMutu }; }
siap().catch(e => { console.error(e); gagal('Rimba gagal dimuat', 'Muat ulang halaman ini. Kalau masih gagal, coba peramban lain.'); });
void NAMA; void TAU;
