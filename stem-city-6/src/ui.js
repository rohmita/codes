// Antarmuka: percakapan, jendela, penggaris skala, peta, potret, buku catatan.
import { T, G, U, S, V, $, el, aman, clamp, lerp, angka, simpan, hapusSimpanan, bisaSimpan, pilih, tunggu, WARNA, tambahSekali, pancar } from './core.js';
import { bunyi, bangunkan, ucap, diam } from './suara.js';
import { mukaZetta, RUPA, buatOrang, buatSemut, buatKepik, buatAmeng, buatKlora, buatRhiza, buatMiko, buatOksi, RUPA_TOKOH } from './model.js';
import { SKALA, TEMPAT, TOKOH, MAKHLUK, KARTU, KATEGORI, SEDERHANA, GELAR } from './data.js';
import { MOLEKUL } from './mikro.js';
import { tempatKini } from './dunia.js';
import { kodeBenar } from './jev.js';

const I = { peta: '<path d="M3 6l6-3 6 3 6-3v15l-6 3-6-3-6 3zM9 3v15M15 6v15"/>', buku: '<path d="M5 4h11a3 3 0 013 3v13H8a3 3 0 01-3-3zM5 17a3 3 0 013-3h11M9 8h6"/>', atur: '<path d="M4 7h10M18 7h2M4 17h2M10 17h10"/><circle cx="16" cy="7" r="2.4"/><circle cx="8" cy="17" r="2.4"/>', x: '<path d="M6 6l12 12M18 6L6 18"/>', kirim: '<path d="M4 12h15M13 5l7 7-7 7"/>', KeyF: '<path d="M5 14a7 7 0 0114 0v3H5zM12 7v10M3 11l2 2M21 11l-2 2"/>', ShiftLeft: '<path d="M5 6l6 6-6 6M13 6l6 6-6 6"/>', Space: '<path d="M12 19V5M6 11l6-6 6 6"/>', KeyC: '<path d="M12 5v14M6 13l6 6 6-6"/>', KeyR: '<circle cx="11" cy="11" r="6"/><path d="M16 16l5 5"/>', KeyE: '<path d="M7 12V7a1.7 1.7 0 013.4 0v4M10.4 10V5a1.7 1.7 0 013.4 0v5M13.8 10V7a1.7 1.7 0 013.4 0v6.500a6.500 6.500 0 01-6.500 6.500c-3 0-4.500-2-6-5l-1-2a1.500 1.500 0 012.600-1.500L7 14"/>' };
export const ikon = k => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${I[k]}</svg>`;
export const bintang = n => `<div class="bin" aria-label="${n} dari 3 bintang">${[1, 2, 3].map(i => `<svg viewBox="0 0 24 24" class="${i <= n ? 'n' : ''}"><path d="M12 2l3 6.600 7 .8-5.200 4.800 1.400 7L12 17.600 5.800 21.200l1.400-7L2 9.400l7-.8z"/></svg>`).join('')}</div>`;

/* ---------- potret 3D ---------- */
const potretCache = {}; let pScene, pCam;
const RUPA_TOKOH3D = { bada: buatSemut, lila: buatKepik, ameng: buatAmeng, klora: buatKlora, rhiza: buatRhiza, miko: buatMiko, oksi: buatOksi, nenek: () => G.dunia.makro.npc.nenek.g.clone(), darma: () => G.dunia.makro.npc.darma.g.clone(), raka: () => buatOrang(RUPA_TOKOH.raka), dina: () => buatOrang(RUPA_TOKOH.dina) };
export function potret(id, px = 148) {
  if (potretCache[id]) return salin(potretCache[id]);
  if (!pScene) { pScene = new T.Scene(); pScene.background = new T.Color('#e4dcfa'); pScene.environment = G.scene.environment; const a = new T.DirectionalLight('#fff', 2.6); a.position.set(3, 5, 6); pScene.add(a, new T.HemisphereLight('#fff', '#a890d8', 1.7)); pCam = new T.PerspectiveCamera(28, 1, .05, 200); }
  const c = document.createElement('canvas'); c.width = c.height = px;
  try {
    const o = (RUPA_TOKOH3D[id] || RUPA[id])(); o.position.set(0, 0, 0); const wajah = ['nenek', 'darma', 'raka', 'dina'].includes(id); o.scale.setScalar(1); o.rotation.set(id === 'diatom' ? .9 : 0, wajah ? .25 : -.55, 0); if (RUPA[id]) o.userData.tik?.(.016, 1); o.visible = true; pScene.add(o); o.updateMatrixWorld(true);
    const b = new T.Box3().setFromObject(o), m = b.getCenter(V()), r = wajah ? .62 : b.getSize(V()).length() * .43; if (wajah) m.set(0, 1.6, 0); pCam.position.set(m.x, m.y + r * .7, m.z + r * 4.200); pCam.lookAt(m);
    const R = G.R, sz = R.getSize(new T.Vector2()), pr = R.getPixelRatio(), sh = R.shadowMap.enabled, q = Math.min(px, sz.y * pr) / pr; R.shadowMap.autoUpdate = false; R.setViewport(0, 0, q, q); R.setScissor(0, 0, q, q); R.setScissorTest(true); R.render(pScene, pCam);
    c.getContext('2d').drawImage(R.domElement, 0, R.domElement.height - q * pr, q * pr, q * pr, 0, 0, px, px); R.setScissorTest(false); R.setViewport(0, 0, sz.x, sz.y); R.shadowMap.autoUpdate = true; pScene.remove(o);
  } catch (e) { console.warn('potret', id, e); }
  potretCache[id] = c; return salin(c);
}
const salin = c => { const d = document.createElement('canvas'); d.width = c.width; d.height = c.height; d.getContext('2d').drawImage(c, 0, 0); return d; };

/** Bayangan makhluk yang belum ditemukan: latar dibuang, bentuknya jadi satu warna. */
function siluet(c) { const x = c.getContext('2d'), d = x.getImageData(0, 0, c.width, c.height), a = d.data, [r, g, b] = a; for (let i = 0; i < a.length; i += 4) { const q = Math.abs(a[i] - r) + Math.abs(a[i + 1] - g) + Math.abs(a[i + 2] - b); a[i] = 91; a[i + 1] = 63; a[i + 2] = 168; a[i + 3] = q > 26 ? 150 : 0; } x.putImageData(d, 0, 0); return c; }

/* ---------- pesan ---------- */
let tKabar, tPapan, tCakap;
export function kabar(t) { const k = $('kabar'); k.textContent = t; k.classList.add('s'); clearTimeout(tKabar); tKabar = setTimeout(() => k.classList.remove('s'), 2600 + t.length * 25); }
export function papan(a, b = '') { const p = $('papan'); p.children[0].textContent = a; p.children[1].textContent = b; p.classList.add('s'); clearTimeout(tPapan); tPapan = setTimeout(() => p.classList.remove('s'), 3000); }
export function tutupCakap() { clearTimeout(tCakap); $('cakap').hidden = true; G.dialog = null; diam(); }
/** Percakapan. kunci: pemain berhenti sampai memilih. */
export function cakap(siapa, teks, opsi, { kunci = false, form = null, lama } = {}) {
  clearTimeout(tCakap); const k = $('cakap'), t = siapa === 'aku' ? { n: S.tokoh === 'dina' ? 'Dina' : 'Raka', p: 'Kamu' } : TOKOH[siapa]; k.innerHTML = ''; teks = isiNama(teks);
  let wj; if (siapa === 'zetta') { wj = document.createElement('canvas'); wj.width = wj.height = 148; const c = wj.getContext('2d'); c.fillStyle = '#17102b'; c.fillRect(0, 0, 148, 148); c.drawImage(G.zetta.userData.layar, 10, 26, 128, 96); } else wj = potret(siapa === 'aku' ? S.tokoh : siapa);
  k.append(wj, el('div', `<header><b>${t.n}</b><span>${t.p}</span></header><p>${aman(teks)}</p>`));
  if (opsi?.length) { const d = el('div', '', 'op'); opsi.forEach(o => d.append(el('button', aman(o.t), o.g ? 'g' : '', () => { bunyi('klik'); if (!o.tetap) tutupCakap(); o.fn?.(); }))); k.append(d); }
  if (form) { const f = el('form', `<input maxlength="200" placeholder="${aman(form.ph)}" aria-label="${aman(form.ph)}"><button class="bt">Kirim</button>`); f.autocomplete = 'off'; f.onsubmit = e => { e.preventDefault(); const v = f[0].value.trim(); if (v) form.fn(v); }; k.append(f); }
  k.hidden = false; k.scrollTop = 0; G.dialog = kunci ? 'kunci' : 'santai'; G.bicara = siapa === 'zetta' ? Math.min(4, teks.length * .045) : 0; ucap(teks);
  if (!kunci) tCakap = setTimeout(tutupCakap, lama || (opsi || form ? 45000 : 3500 + teks.length * 62));
}
export const isiNama = t => t.replace(/\{nama\}/g, S.tokoh === 'dina' ? 'Dina' : 'Raka');
export const zetta = (t, o, x) => cakap('zetta', t, o, x);
/** Rangkaian dialog: [[siapa, teks], ...] */
export function runut(baris, habis) { let i = 0; const f = () => { if (i >= baris.length) { tutupCakap(); habis?.(); return; } const [a, b] = baris[i++]; cakap(a, b, [{ t: i < baris.length ? 'Lanjut' : 'Baik', fn: f }], { kunci: true }); }; f(); }

/* ---------- jendela ---------- */
let saatTutup;
export function tutupJendela(paksa) { if (G.kunciJendela && !paksa) return; const j = $('jendela'); if (j.hidden) return; j.hidden = true; j.innerHTML = ''; G.modal = null; G.kunciJendela = false; const f = saatTutup; saatTutup = null; f?.(); }
export function jendela(judul, isi, { kecil, kunci, tutup, tab } = {}) {
  if (G.modal) tutupJendela(true); lepasTombol(); const j = $('jendela'), w = el('section', '', 'win' + (kecil ? ' s' : '')); w.setAttribute('role', 'dialog'); w.setAttribute('aria-label', judul); w.append(el('header', `<h2>${judul}</h2>${kunci ? '' : `<button class="x" aria-label="Tutup">${ikon('x')}</button>`}`)); const b = el('div', '', 'isi');
  if (tab) { const t = el('div', '', 'tabs'), buka = i => { [...t.children].forEach((x, k) => x.classList.toggle('on', k === i)); b.innerHTML = ''; b.scrollTop = 0; tab[i][1](b); }; tab.forEach(([n], i) => t.append(el('button', n, '', () => { bunyi('klik'); buka(i); }))); w.append(t, b); j.append(w); buka(0); } else { w.append(b); j.append(w); isi(b); }
  if (!kunci) w.querySelector('.x').onclick = () => { bunyi('klik'); tutupJendela(); }; j.hidden = false; G.modal = judul; G.kunciJendela = !!kunci; saatTutup = tutup; if (!G.sentuh) (w.querySelector('.isi button,.isi input') || w.querySelector('.x'))?.focus({ preventScroll: true }); return b;
}
export let lepasTombol = () => { }; export const pasangLepas = f => { lepasTombol = f; };

/* ---------- layar atas ---------- */
export function siapkanUI() {
  $('bPeta').innerHTML = ikon('peta'); $('bBuku').innerHTML = ikon('buku'); $('bAtur').innerHTML = ikon('atur'); $('zK').innerHTML = ikon('kirim');
  $('tekan').innerHTML = [['KeyF', 'Kendaraan'], ['ShiftLeft', 'Cepat'], ['Space', 'Naik atau lompat'], ['KeyE', 'Pakai'], ['KeyR', 'Pindai'], ['KeyC', 'Turun']].map(([k, n]) => `<button data-k="${k}" aria-label="${n}">${ikon(k)}</button>`).join('');
  $('cawan').onclick = bukaPeta; $('bPeta').onclick = bukaPeta; $('bBuku').onclick = () => bukaBuku(); $('bAtur').onclick = bukaAtur;
  const pg = $('pgT'); SKALA.forEach((s, i) => { const b = el('button', `<kbd>${i + 1}</kbd><span>${s.n}<small>${s.u}</small></span>`, '', () => G.gantiSkala(i)); b.style.top = posLog(s.log) * 100 + '%'; b.title = s.d; b.setAttribute('aria-label', `Skala ${s.n}, ${s.u}`); pg.append(b); });
  mode();
}
export const mode = () => { $('zb').classList.toggle('ai', S.ai); $('zI').placeholder = S.ai ? (innerWidth < 760 ? 'Tanya Zetta...' : 'Tanya atau minta apa saja kepada Zetta') : (innerWidth < 760 ? 'Kata kunci...' : 'Coba: perbesar, buat malam, kenapa daun hijau'); };
const LO = 0.4, HI = -10.3, posLog = l => clamp((l - LO) / (HI - LO), 0, 1);
const TITIK = [[0, '1 m'], [-3, '1 mm'], [-6, '1 µm'], [-9, '1 nm']];
export function gambarPenggaris() {
  const c = $('pg'); if (!c.offsetWidth) return; const w = 54 * 2, h = c.offsetHeight * 2; if (c.height !== h) { c.width = w; c.height = h; } const x = c.getContext('2d'); x.clearRect(0, 0, w, h);
  x.fillStyle = '#ffd23f'; x.beginPath(); x.roundRect(4, 0, w - 8, h, 12); x.fill(); x.fillStyle = '#1f1440'; x.font = '600 20px Lexend'; x.textBaseline = 'middle';
  for (let l = 0; l >= -10; l--) { const y = posLog(l) * h, b = TITIK.find(t => t[0] === l); x.fillRect(4, y - 1.5, b ? 34 : 24, 3); if (b) x.fillText(b[1], 43, y); else for (const m of [2, 5]) x.fillRect(4, posLog(l + Math.log10(m)) * h - .7, 12, 1.5); }
  const y = posLog(G.logSkala ?? -2.3) * h; x.fillStyle = '#d4286a'; x.beginPath(); x.moveTo(w, y - 15); x.lineTo(w - 26, y); x.lineTo(w, y + 15); x.fill(); x.fillRect(4, y - 2.5, w - 20, 5);
}
export const tandaiSkala = () => [...$('pgT').children].forEach((b, i) => b.classList.toggle('on', i === G.aktif.skala));
let tunasLalu = -1;
export function gambarSehat() {
  const s = U.sehat.value, r = Math.round(s * 100); $('sN').textContent = r + '%'; if (Math.abs(tunasLalu - s) < .004) return; tunasLalu = s; const c = $('tunas').getContext('2d'); c.clearRect(0, 0, 72, 72);
  const h = `hsl(${lerp(42, 128, clamp(s * 1.3, 0, 1))} ${lerp(38, 52, s)}% ${lerp(45, 38, s)}%)`, b = (1 - s) * 22; c.fillStyle = '#c4633a'; c.beginPath(); c.moveTo(18, 50); c.lineTo(54, 50); c.lineTo(49, 70); c.lineTo(23, 70); c.fill(); c.fillStyle = '#a84f2b'; c.fillRect(15, 46, 42, 8); c.strokeStyle = h; c.lineWidth = 5; c.lineCap = 'round'; c.beginPath(); c.moveTo(36, 47); c.quadraticCurveTo(36, 26, 36 + b, 14 + b * .9); c.stroke(); c.fillStyle = h;
  for (const [y, q] of [[34, -1], [29, 1], [18 + b * .5, -1], [14 + b * .9, 1]]) { c.save(); c.translate(36 + b * (1 - y / 47), y); c.rotate(q * (-.5 + (1 - s) * 1.3)); c.beginPath(); c.ellipse(q * 11, 0, 12, 6, 0, 0, 7); c.fill(); c.restore(); }
  if (s > .9) { c.fillStyle = '#d4286a'; for (let i = 0; i < 5; i++) { c.beginPath(); c.arc(36 + b + Math.cos(i * 1.26) * 5, 9 + Math.sin(i * 1.26) * 5, 4, 0, 7); c.fill(); } c.fillStyle = '#ffd23f'; c.beginPath(); c.arc(36 + b, 9, 3.5, 0, 7); c.fill(); }
}
const mp = V();
export function gambarMini() {
  const c = $('mini').getContext('2d'), P = G.P, w = G.aktif, R = w.id === 'makro' ? 62 : w.id === 'molekul' ? 34 : 50, s = U.sehat.value; c.clearRect(0, 0, 248, 248); c.save(); c.beginPath(); c.arc(124, 124, 112, 0, 7); c.fillStyle = '#eef0fb'; c.fill(); c.clip(); c.fillStyle = TEMPAT[tempatKini()].c + '55'; c.fillRect(0, 0, 248, 248); c.translate(124, 124); c.rotate(G.kamera.yaw); const k = 106 / R;
  if (w.id === 'makro') { c.save(); c.scale(k, k); c.translate(-P.pos.x, -P.pos.z); c.fillStyle = '#d6a570'; c.fillRect(-95, 22, 190, 100); c.fillStyle = '#5bb8dc'; for (const e of [G.kolamPeta, G.genanganPeta]) { c.beginPath(); c.ellipse(e.cx, e.cz, e.rx, e.rz, 0, 0, 7); c.fill(); } c.fillStyle = '#f7e9d3'; c.fillRect(-165, 22, 120, 8); c.fillRect(45, 22, 120, 8); c.restore(); }
  c.strokeStyle = '#1f144022'; c.lineWidth = 2; for (const r of [36, 74]) { c.beginPath(); c.arc(0, 0, r, 0, 7); c.stroke(); }
  const t = (p, warna, r, tepi, kotak) => { mp.copy(p).sub(P.pos); let x = mp.x * k, y = mp.z * k; const l = Math.hypot(x, y); if (l > 102) { if (!tepi) return; x *= 102 / l; y *= 102 / l; } c.fillStyle = warna; c.strokeStyle = '#fff'; c.lineWidth = 3; c.beginPath(); kotak ? c.rect(x - r, y - r, r * 2, r * 2) : c.arc(x, y, r, 0, 7); c.fill(); c.stroke(); };
  for (const id in G.mk) { const m = G.mk[id]; if (m.w === w.id && !S.makhluk.includes(id) && m.g.position.distanceTo(P.pos) < R) t(m.g.position, '#0b7d73', 6); } if (w.id === 'makro') for (const a of G.gerbang) t(a.pos, TEMPAT[a.ke].c, 8, true, true); for (const id in w.npc) t(w.npc[id].p, '#5b3fa8', 7); for (const q of G.kendaraan) if (q.ada && q.w === w.id && P.naik !== q) t(q.g.position, '#1f1440', 6, false, true); if (G.titik) t(G.titik, '#ffd23f', 11, true);
  c.restore(); c.save(); c.translate(124, 124); c.rotate(G.kamera.yaw - P.hadap + Math.PI); c.fillStyle = '#d4286a'; c.strokeStyle = '#fff'; c.lineWidth = 3; c.beginPath(); c.moveTo(0, -15); c.lineTo(11, 11); c.lineTo(0, 5); c.lineTo(-11, 11); c.closePath(); c.fill(); c.stroke(); c.restore();
  c.lineWidth = 11; c.strokeStyle = '#fff'; c.beginPath(); c.arc(124, 124, 117, 0, 7); c.stroke(); c.lineWidth = 7; c.lineCap = 'round'; c.strokeStyle = `hsl(${lerp(28, 140, s)} 62% 42%)`; c.beginPath(); c.arc(124, 124, 117, -Math.PI / 2, -Math.PI / 2 + Math.max(.02, s) * Math.PI * 2); c.stroke();
}
export function wajahBar() { $('zW').getContext('2d').drawImage(G.zetta.userData.layar, 0, 0, 96, 72); $('zG').firstChild.style.height = S.gula + '%'; }

/* ---------- xp ---------- */
export const level = x => Math.min(10, 1 + Math.floor(Math.sqrt(x / 38)));
export function poin(n, sebab) { const a = level(S.xp); S.xp += n; const b = level(S.xp); if (b > a) { bunyi('menang'); papan(`Level ${b}`, GELAR[b - 1]); } else if (sebab) kabar(`${sebab} +${n} poin`); simpan(); }

/* ---------- peta ---------- */
export function bukaPeta() {
  jendela('Peta dunia mikro', b => {
    b.append(el('p', 'Pilih tempat, lalu Zetta mengantarmu ke sana. Di kebun kamu juga bisa masuk lewat lingkaran bercahaya.')); const g = el('div'); g.id = 'pt'; const kini = tempatKini(), tj = G.tujuanTempat?.();
    for (const k in TEMPAT) { const t = TEMPAT[k], jm = Object.values(MAKHLUK).filter(m => m[1] === k).length, sd = S.makhluk.filter(i => MAKHLUK[i][1] === k).length; const x = el('button', `<i style="background:radial-gradient(circle at 35% 30%,#fff,${t.c} 55%,#1f1440)"></i><span><b>${t.n}</b><small>Skala ${SKALA[t.s].n}. ${t.d}</small><em>${kini === k ? 'Kamu di sini' : tj === k ? 'Misi ada di sini' : jm ? `Makhluk ${sd} dari ${jm}` : `Molekul ${S.molekul.length} dari 8`}</em></span>`, kini === k ? 'on' : '', () => { bunyi('klik'); tutupJendela(); if (kini !== k) G.pergi(k); }); g.append(x); } b.append(g);
  });
}

/* ---------- buku catatan ---------- */
export function bukaBuku(i = 0) {
  const tab = [['Misi', b => { G.daftarMisi.forEach((m, k) => { const r = k < S.misi ? 'selesai' : k === S.misi ? 'jalan' : 'kunci'; const d = el('div', `<div><b>${k + 1}. ${m.n}</b><small>${m.ilmu}</small></div>`, 'set'); if (r === 'selesai') { const q = el('div', bintang(S.bintang[k] || 1)); q.append(el('button', 'Ulangi teka-teki', 'bt l', () => { tutupJendela(); G.bukaTeka(m.pz, n => { S.bintang[k] = Math.max(n, S.bintang[k] || 1); simpan(); }); })); q.style.cssText = 'display:flex;gap:12px;align-items:center;flex-wrap:wrap;justify-content:flex-end'; d.append(q); } else if (r === 'jalan') d.append(el('span', 'Sedang berjalan', 'ben')); b.append(d); }); }],
  ['Makhluk', b => { b.append(el('p', `${S.makhluk.length} dari 24 makhluk tercatat. Dekati, lalu tekan E. Tombol R membantu mencarinya.`)); const g = el('div', '', 'kisi'); g.style.gridTemplateColumns = 'repeat(auto-fill,minmax(262px,1fr))'; b.append(g); let j = 0; const ids = Object.keys(MAKHLUK), lagi = () => { if (!g.isConnected) return; const id = ids[j++]; if (!id) return; const m = MAKHLUK[id], ada = S.makhluk.includes(id), d = el('div', '', 'kt m'), p = potret(id); if (!ada) siluet(p); d.append(p, el('div', ada ? `${m[0]}<small>${m[3]}. ${m[4]}</small>` : `Belum ditemukan<small>${TEMPAT[m[1]].n}. ${m[7]}.</small>`)); g.append(d); setTimeout(lagi, 0); }; lagi(); }],
  ['Molekul', b => { b.append(el('p', `${S.molekul.length} dari 8 molekul sudah dirakit. Pegang satu atom dengan E, lalu dekatkan ke atom lain.`)); const g = el('div', '', 'kisi'); g.style.gridTemplateColumns = 'repeat(auto-fill,minmax(240px,1fr))'; for (const k in MOLEKUL) { const [r, n, f] = MOLEKUL[k], ada = S.molekul.includes(k); g.append(el('div', `<span style="font:400 24px/1.1 var(--h);color:${ada ? 'var(--eosin2)' : '#8a86a6'}">${r}</span><br>${n}<small>${ada ? f : 'Belum dirakit'}</small>`, 'kt')); } b.append(g); }],
  ['Kartu ilmu', b => { const q = el('input', '', 'inp'); q.style.width = '100%'; q.placeholder = 'Cari, misalnya: stomata'; q.setAttribute('aria-label', 'Cari kartu ilmu'); const l = el('div'); b.append(el('p', `${S.kartu.length} dari ${KARTU.length} kartu sudah dibaca. Semuanya boleh dibuka kapan saja.`), q, l); const f = () => { l.innerHTML = ''; const v = q.value.toLowerCase(); for (const k in KATEGORI) { const c = KARTU.filter(x => x.kat === k && (!v || (x.judul + x.kw.join(' ') + x.isi).toLowerCase().includes(v))); if (!c.length) continue; const g = el('div', '', 'kisi'); c.forEach(x => g.append(el('button', `${x.judul}<small>${S.kartu.includes(x.id) ? 'Sudah dibaca' : 'Baru'}</small>`, '', () => { tutupJendela(); G.bukaKartu(x.id); }))); l.append(el('h3', KATEGORI[k]), g); } if (!l.children.length) l.append(el('p', '<br>Belum ada kartu tentang itu.')); }; q.oninput = f; f(); }],
  ['Yang disederhanakan', b => { b.innerHTML = `<p>Permainan ini memakai ilmu sungguhan, tetapi beberapa hal diubah supaya bisa dimainkan.</p><table><tr><th>Di permainan</th><th>Sebenarnya</th></tr>${SEDERHANA.map(r => `<tr><td>${r[0]}</td><td>${r[1]}</td></tr>`).join('')}</table>`; }]];
  if (i) tab.unshift(...tab.splice(i, 1)); jendela('Buku catatan', null, { tab });
}

/* ---------- pengaturan ---------- */
export function formKode(b, ya) { const f = el('form', '<input class="inp" type="password" autocomplete="off" maxlength="20" placeholder="Kode akses" aria-label="Kode akses AI JEV"><button class="bt">Buka</button>', 'brs'), p = el('p', 'Minta kodenya kepada guru atau orang tua.'); f.onsubmit = e => { e.preventDefault(); if (kodeBenar(f[0].value)) { S.ai = true; simpan(true); bunyi('ya'); ya(); } else { bunyi('salah'); p.textContent = 'Kodenya belum cocok. Periksa huruf dan angkanya.'; p.className = 'sal'; f[0].select(); } }; b.append(f, p); f[0].focus({ preventScroll: true }); }
export function bukaAtur() {
  jendela('Pengaturan', b => {
    const baris = (n, k, o, v, f) => { const d = el('div', `<div>${n}${k ? `<small>${k}</small>` : ''}</div>`, 'set'), s = el('div', '', 'seg'); o.forEach(([a, t]) => { const x = el('button', t, a === v ? 'on' : '', () => { [...s.children].forEach(y => y.classList.remove('on')); x.classList.add('on'); bunyi('klik'); f(a); }); s.append(x); }); d.append(s); b.append(d); }, ny = [[0, 'Mati'], [1, 'Nyala']], at = (k, f) => v => { S.set[k] = v; simpan(true); f?.(v); };
    const kotak = el('div'); baris('Zetta', 'Dengan AI JEV, kalimatmu dikirim ke taraka.id untuk dipahami. Jangan menulis nama lengkap atau alamat.', [[false, 'Tanpa AI'], [true, 'AI JEV']], S.ai, v => { kotak.innerHTML = ''; if (!v) { S.ai = false; simpan(true); mode(); kabar('Zetta memakai menu dan kata kunci.'); } else if (!S.ai) formKode(kotak, () => { kotak.innerHTML = '<p class="ben">AI JEV menyala. Bicaralah dengan kalimatmu sendiri.</p>'; mode(); }); }); b.append(kotak);
    baris('Bunyi', '', ny, S.set.suara, at('suara')); baris('Musik', '', ny, S.set.musik, at('musik')); baris('Suara bicara', 'Butuh suara bahasa Indonesia di perangkatmu', ny, S.set.bicara, at('bicara', v => v || diam())); baris('Teka-teki sambil jalan', 'Zetta sesekali memberi soal', ny, S.set.teka, at('teka')); baris('Mutu gambar', 'Pilih Ringan kalau tersendat', [['auto', 'Otomatis'], ['ringan', 'Ringan'], ['tinggi', 'Tinggi']], S.set.mutu, at('mutu', () => G.aturMutu())); baris('Balik arah pandang', '', ny, S.set.balik, at('balik'));
    const d = el('div', '', 'brs'), h = el('button', 'Mulai dari awal', 'bt l'); let y = 0; h.onclick = () => { if (!y++) { h.textContent = 'Yakin? Ketuk sekali lagi'; h.style.background = '#ffc9da'; return; } hapusSimpanan(); location.reload(); }; d.append(el('button', 'Cara bermain', 'bt', () => { tutupJendela(); caraMain(); }), el('button', 'Ke layar awal', 'bt l', () => { simpan(true); location.reload(); }), h); b.append(d);
    if (!bisaSimpan()) b.append(el('p', '<br>Peramban ini tidak mengizinkan penyimpanan, jadi kemajuan hilang saat halaman ditutup.', 'sal')); b.append(el('p', '<br>STEM City 6: MICROWORLD. Pengembang @mtamim.'));
  }, { kecil: true });
}
export function caraMain() {
  jendela('Cara bermain', b => {
    const a = G.sentuh ? [['Tuas kiri', 'Bergerak ke arah pandangan'], ['Geser layar', 'Melihat sekeliling'], ['Semut, Sel, Atom', 'Mengganti ukuran tubuh'], ['Panah atas, bawah', 'Lompat atau naik, dan turun'], ['Panah ganda', 'Lari atau ngebut'], ['Tangan', 'Bicara, memakai, memegang atom'], ['Helm', 'Naik atau turun kendaraan'], ['Lup', 'Mencari makhluk terdekat']] : [['W A S D', 'Bergerak ke arah pandangan'], ['Seret tetikus', 'Melihat sekeliling, gulir untuk mendekat'], ['1 2 3', 'Mengganti ukuran: semut, sel, atom'], ['Spasi dan C', 'Lompat atau naik, dan turun'], ['Shift', 'Lari atau ngebut'], ['E', 'Bicara, memakai, memegang atom'], ['F', 'Naik atau turun kendaraan'], ['R', 'Mencari makhluk terdekat'], ['Q dan T', 'Menu Zetta, menulis kepada Zetta'], ['M dan J', 'Peta dan buku catatan'], ['Esc', 'Pengaturan atau menutup jendela']];
    b.innerHTML = `<table>${a.map(r => `<tr><td style="white-space:nowrap"><b>${r[0]}</b></td><td>${r[1]}</td></tr>`).join('')}</table><p style="margin-top:14px"><b>Ukuran mengubah cara bergerak.</b> Semut berjalan di atas air. Di skala sel, kamu langsung berhenti begitu tombol dilepas. Di skala atom, kamu terus meluncur.</p><p>Tenaga Zetta berasal dari gula. Kumpulkan kristal gula, atau jawab teka-tekinya. Tidak ada kalah di permainan ini.</p>`;
  }, { kecil: true });
}

/* ---------- iris mikroskop ---------- */
export async function iris(dari, ke, tukar) {
  const c = $('iris'), x = c.getContext('2d'); c.hidden = false; const w = c.width = innerWidth, h = c.height = innerHeight, R = Math.hypot(w, h) / 2, t0 = performance.now(), D = 2300; let sdh = false; G.transisi = true; bunyi(ke < dari ? 'kecil' : ke > dari ? 'besar' : 'sihir');
  const ukur = l => { const m = 10 ** l; return m >= 1e-3 ? `${angka(m * 1e3, m < .01 ? 1 : 0)} mm` : m >= 1e-6 ? `${angka(m * 1e6, 0)} µm` : `${angka(m * 1e9, m < 1e-8 ? 1 : 0)} nm`; };
  while (true) {
    const p = Math.min(1, (performance.now() - t0) / D), k = p < .3 ? 1 - p / .3 : p > .74 ? (p - .74) / .26 : 0, e = k * k * (3 - 2 * k), q = clamp((p - .16) / .66, 0, 1), l = lerp(dari, ke, q * q * (3 - 2 * q)); G.logSkala = l;
    if (p > .36 && !sdh) { sdh = true; await tukar(); }
    x.clearRect(0, 0, w, h); x.fillStyle = '#160d33'; x.beginPath(); x.rect(0, 0, w, h); x.arc(w / 2, h / 2, Math.max(.1, R * e * 1.05), 0, 7, true); x.fill();
    const s = Math.min(w, h), a = Math.min(1, (1 - e) * 1.7); x.globalAlpha = a; x.translate(w / 2, h / 2);
    for (let i = 0; i < 7; i++) { const f = (((-l * 1.1 + i) % 7) + 7) % 7 / 7, r = Math.pow(f, 2.2) * R * 1.15; if (r < s * .19) continue; x.strokeStyle = ['#d4286a', '#ffd23f', '#7a5bd8'][i % 3]; x.globalAlpha = a * (1 - f) * .9; x.lineWidth = 1 + f * 9; x.beginPath(); x.arc(0, 0, r, 0, 7); x.stroke(); }
    x.globalAlpha = a; x.rotate(l * .5); x.strokeStyle = '#fff'; for (let i = 0; i < 72; i++) { x.lineWidth = i % 6 ? 1.5 : 3; x.beginPath(); x.moveTo(0, -s * .215); x.lineTo(0, -s * (i % 6 ? .232 : .25)); x.stroke(); x.rotate(Math.PI / 36); } x.rotate(-l * .5);
    x.fillStyle = '#160d33'; x.beginPath(); x.arc(0, 0, s * .205, 0, 7); if (e < .6) x.fill(); x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = `400 ${s * .078}px "Bagel Fat One"`; x.fillText(ukur(l), 0, 0); x.font = `600 ${s * .024}px Lexend`; x.fillStyle = '#ffd23f'; x.fillText('ukuran tubuhmu', 0, s * .066); x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = 1;
    if (p >= 1) break; await new Promise(r => setTimeout(r, 16));
  }
  c.hidden = true; G.transisi = false; G.logSkala = ke;
}
