// Antarmuka: HUD, kotak bicara, jendela.
import { h, $, bus, idn, clamp } from './util.js';
import { S, simpan } from './store.js';
import { efek, ucap, diam } from './bunyi.js';

const I = p => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;
export const IKON = {
  jurnal: I('<path d="M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3z"/><path d="M5 17a3 3 0 0 1 3-3h11M9 8h6"/>'), atur: I('<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>'), mik: I('<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>'), kirim: I('<path d="M5 12h14M13 6l6 6-6 6"/>'), tangan: I('<path d="M8 12V6a1.5 1.5 0 0 1 3 0v5V4.500a1.500 1.500 0 0 1 3 0V11V6a1.500 1.500 0 0 1 3 0v8a6 6 0 0 1-6 6c-3 0-4.500-1.500-6-4l-1.500-2.700a1.500 1.500 0 0 1 2.500-1.500z"/>'), roda: I('<path d="M4 15l2-6h10l4 6v3H4z"/><circle cx="8" cy="18" r="2"/><circle cx="16" cy="18" r="2"/>'), lari: I('<path d="M6 6l6 6-6 6M13 6l6 6-6 6"/>'), naik: I('<path d="M12 19V5M6 11l6-6 6 6"/>'),
  zetta: '<svg viewBox="0 0 24 24" aria-hidden="true"><g fill="none" stroke="#5ff0f5" stroke-width="2.200" stroke-linecap="round"><path d="M7.500 9v2M16.500 9v2M8.500 15a4.500 4.500 0 0 0 7 0"/></g></svg>',
};
export const isiIkon = () => { for (const [id, k] of [['bjurnal', 'jurnal'], ['batur', 'atur'], ['mik', 'mik'], ['kirim', 'kirim'], ['tE', 'tangan'], ['tF', 'roda'], ['tL', 'lari'], ['tJ', 'naik'], ['zwajah', 'zetta']]) $('#' + id).innerHTML = IKON[k]; const eq = $('#eq'); for (let i = 0; i < 7; i++) eq.append(h('i')); };

/* ---------- kotak bicara ---------- */
let blok = null, lewat = null, batas = 0; export const bicaraTerakhir = { sampai: 0 };
const box = () => $('#bicara');
function gambar() {
  const b = box(), d = lewat || blok; b.replaceChildren(); b.classList.toggle('sembunyi', !d); if (!d) return;
  const npc = d.siapa !== 'Zetta'; b.classList.toggle('npc', npc); b.style.setProperty('--w', d.warna || '');
  b.append(h('h3', d.siapa), h('p', d.teks)); if (d.kotak) b.append(d.kotak);
  if (d.tombol) b.append(h('div.tb', d.tombol.map((t, i) => h('button.btn' + (t.u || (i === 0 && !d.rata) ? '.u' : ''), { type: 'button', onclick: () => jawab(d, t) }, t.t))));
  if (d.catat) b.append(h('p.ct', d.catat)); if (!d.wajib) b.append(h('button.x', { type: 'button', 'aria-label': 'Tutup', onclick: () => jawab(d, null) }, '×')); b.scrollTop = 0;
}
function jawab(d, t) { efek('klik'); diam(); if (lewat === d) lewat = null; else if (blok === d) blok = null; gambar(); const v = t ? t.v ?? t.t : null; if (t && t.f) t.f(); d.selesai && d.selesai(v); }
/** Pesan singkat, hilang sendiri. tombol: [{t,v,f,u}] */
export function pesan(siapa, teks, o = {}) {
  if (lewat && lewat.selesai) lewat.selesai(null);
  return new Promise(r => { lewat = { siapa, teks, ...o, selesai: r }; batas = performance.now() + (o.lama || (o.tombol ? 26000 : 3800 + teks.length * 62)); bicaraTerakhir.sampai = performance.now() + teks.length * 45; gambar(); if (siapa === 'Zetta') { ucap(teks); efek('bicara'); } });
}
export const zetta = (teks, o) => pesan('Zetta', teks, o);
/** Percakapan yang harus ditanggapi. Kembali: nilai tombol. */
export function dialog(siapa, teks, o = {}) {
  lewat = null; if (blok && blok.selesai) blok.selesai(null);
  return new Promise(r => { blok = { siapa, teks, wajib: true, tombol: [{ t: 'Lanjut', v: 1 }], ...o, selesai: r }; bicaraTerakhir.sampai = performance.now() + teks.length * 45; gambar(); if (siapa === 'Zetta') ucap(teks); efek('bicara'); });
}
export async function rangkai(siapa, warna, baris) { for (const b of baris) { if (Array.isArray(b)) await dialog(b[0], b[1], { warna: b[2] }); else await dialog(siapa, b, { warna }); } }
export const adaBlok = () => !!blok; export const adaBicara = () => !!(blok || lewat);
export function tutupLewat() { if (lewat) jawab(lewat, null); }
export function lanjut() { const d = lewat || blok; if (!d) return false; if (d.tombol && d.tombol.length === 1) { jawab(d, d.tombol[0]); return true; } return false; }
export function pilihNomor(n) { const d = lewat || blok; if (d && d.tombol && d.tombol[n]) { jawab(d, d.tombol[n]); return true; } return false; }
export function bersihBicara() { const a = lewat, b = blok; lewat = blok = null; gambar(); a?.selesai?.(null); b?.selesai?.(null); }
export function detakBicara() { if (lewat && performance.now() > batas && !lapisBuka()) { const d = lewat; lewat = null; gambar(); d.selesai && d.selesai(null); } }

/* ---------- kabar kecil ---------- */
export function kabar(t, baik) { const e = h('div' + (baik ? '.b' : ''), t), k = $('#kabar'); k.append(e); while (k.children.length > 3) k.firstChild.remove(); setTimeout(() => e.remove(), 3200 + t.length * 30); }
bus.on('poin', (n, k) => { kabar(`+${n} poin${k ? ' · ' + k : ''}`, true); efek('poin'); });
bus.on('gelar', g => { kabar(`Gelar baru: ${g}`, true); efek('menang'); });

/* ---------- jendela ---------- */
let fokus = null, tutupKini = null;
export const lapisBuka = () => !$('#lapis').classList.contains('sembunyi');
export function jendela(judul, isi, o = {}) {
  if (tutupKini) tutupKini(true); const L = $('#lapis'); fokus = document.activeElement;
  let sel; const janji = new Promise(r => (sel = r)); let sudah = false;
  const tutup = v => { if (sudah) return; sudah = true; tutupKini = null; L.classList.add('sembunyi'); L.replaceChildren(); o.saatTutup && o.saatTutup(); try { fokus && fokus.focus && fokus.focus(); } catch { /* hilang */ } sel(v === true ? undefined : v); };
  const body = h('div.isi', isi), k = h('section.kartu', { role: 'dialog', 'aria-modal': 'true', 'aria-label': judul }, h('header', h('h2', judul), o.tanpaTutup ? null : h('button', { 'aria-label': 'Tutup', onclick: () => tutup() }, '×')), o.tab || null, body); k.style.setProperty('--lebar', o.lebar || '46rem');
  L.replaceChildren(k); L.classList.remove('sembunyi'); L.onpointerdown = e => { if (e.target === L && !o.tanpaTutup && !o.kunci) tutup(); }; tutupKini = o.tanpaTutup ? () => {} : tutup;
  const f = k.querySelector('.isi button,.isi input,.isi textarea') || k.querySelector('button'); if (f && !o.tanpaFokus) f.focus({ preventScroll: true });
  return { tutup, janji, body, k };
}
export const tutupJendela = () => { if (tutupKini) { tutupKini(); return true; } return false; };
export function tabs(daftar, awal, pakai) { const nav = h('nav.tab', { role: 'tablist' }); const pilih = id => { for (const b of nav.children) b.setAttribute('aria-selected', b.dataset.id === id); pakai(id); }; for (const [id, t] of daftar) nav.append(h('button', { role: 'tab', 'data-id': id, onclick: () => { efek('klik'); pilih(id); } }, t)); return { nav, buka: () => pilih(awal) }; }

/* ---------- HUD ---------- */
const teksLama = {}; const set = (id, t) => { if (teksLama[id] !== t) { teksLama[id] = t; $('#' + id).textContent = t; } };
export function hud(o) { set('mno', o.no); set('mjd', o.judul); set('mtx', o.teks); set('mjr', o.jarak == null ? '' : o.jarak > 999 ? idn(o.jarak / 1000) + ' km' : Math.round(o.jarak) + ' m'); }
export const jam = t => { const a = Math.floor(t), b = Math.floor((t - a) * 6) * 10; set('jam', `${String(a).padStart(2, '0')}.${String(b).padStart(2, '0')}`); };
const ZW = ['dermaga', 'induk', 'bunga', 'gua', 'kampung', 'lereng', 'gunung'], WW = ['#2fb6ff', '#7be04a', '#ff5fa2', '#a98bff', '#ffb02e', '#ff7a3d', '#4fe6e0'];
export function equal() { [...$('#eq').querySelectorAll('i')].forEach((e, i) => { const on = S.pulih.includes(ZW[i]); e.classList.toggle('on', on); e.style.background = on ? WW[i] : ''; e.style.animationDelay = i * -0.23 + 's'; e.style.animationDuration = 0.7 + i * 0.13 + 's'; }); set('eqt', S.tamat ? 'Rimba bernyanyi lagi' : S.pulih.length ? `${S.pulih.length} dari 7 suara kembali` : 'Rimba masih bisu'); }
let tandaKini = '\u0000'; export function tanda(t, k = 'E') { const id = t ? k + t : ''; if (id === tandaKini) return; tandaKini = id; const e = $('#tanda'); e.classList.toggle('sembunyi', !t); if (t) e.replaceChildren(h('span.k', k), t); }
let chipKini = ''; export function chip(l) { const id = l.join('|'); if (id === chipKini) return; chipKini = id; $('#chip').replaceChildren(...l.map(t => h('span.pil', t))); }
export const tirai = async v => { $('#tirai').classList.toggle('on', v); await new Promise(r => setTimeout(r, 360)); };
export function terapOpsi() { document.documentElement.style.setProperty('--T', S.opsi.teks); document.body.classList.toggle('tenang', S.opsi.tenang); $('#aipil').classList.toggle('sembunyi', !(S.opsi.ai && S.opsi.buka)); simpan(); }
export const target = n => { $('#tulis').placeholder = `Bicara dengan ${n}`; };

/* ---------- soal pilihan di dalam elemen ---------- */
export function soalEl(q, op, sebab, selesai) {
  const urut = op.map((t, i) => [t, i]).sort(() => Math.random() - 0.5), box = h('div'), nil = h('div'); let sudah = false;
  const o = h('div.opsi', urut.map(([t, i]) => h('button', { type: 'button', onclick: e => { if (sudah) return; sudah = true; const ok = i === 0; [...o.children].forEach((b, j) => { if (urut[j][1] === 0) b.classList.add('y'); }); if (!ok) e.currentTarget.classList.add('n'); efek(ok ? 'benar' : 'salah'); nil.className = 'nilai' + (ok ? ' ok' : ''); nil.textContent = (ok ? 'Benar. ' : `Jawabannya: ${op[0]}. `) + sebab; selesai(ok); } }, t)));
  box.append(h('p', h('b', q)), o, nil); return box;
}
export { clamp };
