// Antarmuka: misi, obrolan Zetta, dialog, teka-teki, peta, jurnal, pengaturan.
import { G, clamp } from './kit.js';
import { S, simpan, hapus, level, gelar, catat } from './save.js';
import { bunyi, ucap, diam, adaSuara } from './audio.js';
import { ai, pahami, pahamiNPC, AKSI } from './brain.js';
import { buatSoal, TOPIK, topik, MAPEL } from './knowledge.js';
import { TITIK, NAMA, PITCH, PULAU, pusat, rute, benda, jembatan } from './world.js';
import { gambarWajah } from './actors.js';
import * as Misi from './missions.js';
import { jalankan, bukaKartu } from './powers.js';

const $ = id => document.getElementById(id), aman = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const sentuh = matchMedia('(pointer:coarse)').matches;
const bintang = n => `<span class="bin" role="img" aria-label="${n} dari 3 bintang">${[1, 2, 3].map(i => `<svg class="${i <= n ? 'isi' : ''}"><use href="#i-bintang"/></svg>`).join('')}</span>`;
export const ui = G.ui = { modal: false, dialogAktif: false, mengetik: false };
const kunciFokus = () => { G.input?.kosong(); };

/* ---------- kabar & gelembung ---------- */
ui.kabar = (t, ms = 2800) => { const p = document.createElement('p'); p.textContent = t; $('kabar').append(p); while ($('kabar').children.length > 3) $('kabar').firstChild.remove(); setTimeout(() => p.remove(), ms); };
const gel = []; G.gelembung = (w, t, d = 3) => { const i = gel.findIndex(g => g.w === w); if (i >= 0) { gel[i].e.remove(); gel.splice(i, 1); } const e = document.createElement('span'); e.textContent = t; $('gelembung').append(e); gel.push({ w, e, t: d }); };
const tanda = new Map();
ui.bingkai = (dt, proj) => {
  for (let i = gel.length - 1; i >= 0; i--) { const g = gel[i]; if ((g.t -= dt) <= 0) { g.e.remove(); gel.splice(i, 1); continue; } const p = proj(g.w.pos, 2.15); g.e.style.display = p && !ui.modal ? '' : 'none'; if (p) { g.e.style.left = p[0] + 'px'; g.e.style.top = p[1] + 'px'; } }
  for (const w of G.warga) { let e = tanda.get(w); const p = w.tugas && w.jarak < 45 && !ui.modal && !ui.dialogAktif && !$('menu') ? proj(w.pos, 2.3) : null; if (!e && p) { e = document.createElement('span'); e.className = 'tugas'; e.textContent = '?'; $('gelembung').append(e); tanda.set(w, e); } if (e) { e.style.display = p ? '' : 'none'; if (p) { e.style.left = p[0] + 'px'; e.style.top = p[1] + 'px'; } } }
};

/* ---------- kartu misi ---------- */
ui.misi = () => {
  const m = Misi.misiKini(), L = Misi.M.langkah, xp = S.xp, l = level(), a = 45 * (l - 1) ** 2, b = 45 * l ** 2; let kata = m ? (L?.kata || 'Dengarkan ceritanya') : 'Jelajahi kota, cari kristal, dan bantu warga bertanda tanya.';
  if (L && (L.t === 'ambil' || L.t === 'perbaiki')) kata += ` (${L.titik.length - Misi.M.objek.length}/${L.titik.length})`;
  $('misi').innerHTML = `<h2>${m ? aman(m.judul) : 'Kota bebas'}</h2><p>${aman(kata)} <span class="jarak" id="jarak"></span></p>${L?.t === 'teka' ? '<button class="utama" id="bTeka">Buka teka-teki</button>' : ''}<div class="lv"><span>${gelar()}</span><i><b style="width:${(xp - a) / (b - a) * 100}%"></b></i><span>Lv ${l}</span></div>`;
  $('bTeka')?.addEventListener('click', () => Misi.bukaTeka()); if (L?.t !== 'kemudi') $('waktu').hidden = true;
};
ui.waktu = t => { $('waktu').hidden = false; $('waktu').textContent = Math.ceil(t); };
let lamaJ = ''; ui.angka = (jarak, jam, laju) => { const j = jarak === null ? '' : `${Math.round(jarak)} m`; const e = $('jarak'); if (e && j !== lamaJ) { e.textContent = j; lamaJ = j; } else if (e && !e.textContent && j) e.textContent = j; const q = `${String(Math.floor(jam)).padStart(2, '0')}.${String(Math.floor(jam % 1 * 6) * 10).padStart(2, '0')}`; if ($('jam').textContent !== q) $('jam').textContent = q; $('laju').hidden = laju === null; if (laju !== null) $('laju').innerHTML = `${Math.round(laju * 3.6)}<small>km/jam</small>`; $('energi').style.strokeDasharray = `${S.energi} 100`; };
ui.ajak = h => { const e = $('ajak'); if (!h) e.hidden = true; else { e.hidden = false; if (e.dataset.h !== h) { e.dataset.h = h; const [k, t] = h.split('|'); e.innerHTML = (sentuh ? '' : `<kbd>${k}</kbd>`) + aman(t); } } };

/* ---------- Zetta berbicara ---------- */
let tKata, antre = null;
ui.zetta = (kata, o = {}) => {
  if (ui.dialogAktif) { antre = [kata, o]; return; }
  $('kataT').textContent = kata; $('kata').hidden = false; ui.chip(o.chip); $('via').textContent = o.via || ''; if (o.mood) G.zetta.set(o.mood, 3.5); G.zetta.bicara = true; clearTimeout(tKata); const d = o.diamDiri ? 0 : Math.max(5200, kata.length * 88) * (o.lama ? 1.3 : 1);
  setTimeout(() => { G.zetta.bicara = false; }, Math.min(d, kata.length * 58)); tKata = setTimeout(() => { if (!ui.mengetik) $('kata').hidden = true; else tKata = setTimeout(() => { $('kata').hidden = true; }, 9000); }, d + (o.chip ? 7000 : 0)); bunyi('zetta'); ucap(kata);
};
ui.chip = c => { const w = $('chip'); w.textContent = ''; (c || []).forEach(x => { const b = document.createElement('button'); b.type = 'button'; b.textContent = x.t; b.onclick = () => { bunyi('klik'); if (x.fn) x.fn(); else if (x.kirim) kirim(x.kirim); else if (x.topik) laksana({ aksi: 'tanya', topik: x.topik }, x.t); else laksana(x.h || { aksi: x.aksi }, ''); }; w.append(b); }); if (c?.length) $('kata').hidden = false; };
function laksana(h, teks, via = '') { const r = jalankan(h.aksi, h, teks); ui.zetta(r.kata, { ...r, via }); return r; }
let sibuk = false;
async function kirim(teks) {
  teks = teks.trim(); if (!teks || sibuk) return; $('teks').value = ''; const L = Misi.M.langkah;
  if (G.zettaLemas) { ui.zetta('Zzz... dayaku hampir habis... Tolong kumpulkan sel dayanya dulu ya...', { mood: 'tidur' }); return; }
  if (G.bicaraDengan) return bicaraNPC(teks);
  sibuk = true; G.zetta.set('pikir', 12); $('kata').hidden = false; $('kataT').textContent = 'Hmm, sebentar...'; $('via').textContent = ''; ui.chip(); clearTimeout(tKata);
  const m = Misi.misiKini(), h = await pahami(teks, `Waktu: ${G.langit.namaWaktu()}, cuaca ${G.langit.cuaca}. ${m ? `Misi: ${m.judul}, tugas: ${L?.kata || '-'}.` : 'Sedang menjelajah bebas.'}`); sibuk = false; G.zetta.set('biasa', 0);
  const via = h.via === 'jev' ? `JEV memahami: ${AKSI[h.aksi][3].toLowerCase()} (${Math.round(h.yakin)}% yakin)` : 'Mode luring: aku menebak dari kata kunci';
  if (h.ragu && h.ragu.length > 1) { ui.zetta('Aku ingin memastikan dulu. Maksudmu yang mana?', { mood: 'pikir', via, chip: h.ragu.map(a => ({ t: AKSI[a][3], h: { ...h, aksi: a, ragu: null } })) }); return; }
  laksana(h, teks, via); if (h.aksi2) setTimeout(() => laksana({ ...h, aksi: h.aksi2 }, teks, `JEV menangkap permintaan kedua: ${AKSI[h.aksi2][3].toLowerCase()}`), 3400);
}
ui.kirim = kirim; ui.judul = id => topik[id].judul.toLowerCase();

/* ---------- obrolan dengan tokoh ---------- */
export function mulaiNgobrol(n) { G.bicaraDengan = n; const d = n.data, m = Misi.misiKini(); n.kata(`Halo, ${S.tokoh === 'dina' ? 'Dina' : 'Raka'}! ${m && TITIK[m.tempat] && Misi.TOKOH_KOTA[n.id] && m.langkah.some(l => l.baris?.some(b => b[0] === n.id)) ? 'Kebetulan aku sedang butuh bantuanmu.' : d.diri}`); $('teks').placeholder = `Bicara dengan ${d.nama}`; ui.chipNPC(n); }
ui.chipNPC = n => { ui.chip([{ t: 'Apa pekerjaanmu?', kirim: 'Apa pekerjaanmu?' }, { t: topik[n.data.ahli].judul, kirim: `Ceritakan tentang ${topik[n.data.ahli].judul}` }, { t: 'Dadah!', kirim: 'Dadah!' }]); };
export function selesaiNgobrol() { if (!G.bicaraDengan) return; G.bicaraDengan = null; $('teks').placeholder = sentuh ? 'Bicara dengan Zetta' : 'Bicara dengan Zetta (T)'; $('kata').hidden = true; }
async function bicaraNPC(teks) {
  const n = G.bicaraDengan, d = n.data; sibuk = true; n.kata('Hmm...', true); const r = await pahamiNPC(d, teks, `Waktu ${G.langit.namaWaktu()}, cuaca ${G.langit.cuaca}.`); sibuk = false; if (G.bicaraDengan !== n) return;
  const m = Misi.misiKini(), t = r.topik && topik[r.topik]; let k;
  if (r.maksud === 'ilmu' && t) { bukaKartu(t.id); k = (r.topik === d.ahli ? 'Nah, itu bidangku! ' : 'Setahuku begini. ') + t.isi; }
  else k = { sapa: `Halo juga! ${G.langit.hujan > .5 ? 'Hujannya deras, ya.' : G.langit.malam > .5 ? 'Bintangnya banyak malam ini.' : 'Harinya cerah untuk belajar.'}`, diri: d.diri, kerja: d.kerja, ilmu: 'Wah, itu di luar bidangku. Coba tanya Zetta atau gurumu.', misi: m ? `Kalian sedang mengerjakan "${m.judul}", kan? ${Misi.petunjuk()}` : 'Kota sudah aman berkat kalian! Coba bantu warga yang bertanda tanya.', kota: 'STEM City dibangun warga bersama-sama. Atapnya seperti joglo, mesinnya memakai matahari dan angin.', puji: 'Ah, terima kasih! Kamu juga hebat.', pamit: 'Sampai jumpa! Hati-hati di jalan.', kasar: 'Kata itu bisa melukai hati. Coba pakai kata yang lebih baik, ya.', darurat: 'Itu bukan salahmu. Tolong ceritakan kepada orang tua, guru, atau orang dewasa yang kamu percaya. Kamu juga bisa menelepon SAPA 129.' }[r.maksud] || `Menarik! ${d.kerja}`;
  n.kata(k); ui.chipNPC(n); $('via').textContent = r.via === 'jev' ? 'Tokoh ini memahami ucapanmu lewat JEV' : ''; if (r.maksud === 'pamit') setTimeout(selesaiNgobrol, 1800);
}
ui.npcKata = (nama, k, sunyi) => { $('kataT').textContent = `${nama}: ${k}`; $('kata').hidden = false; $('via').textContent = ''; clearTimeout(tKata); if (!sunyi) { bunyi('klik'); ucap(k, /Pak|Mbah|Prof/.test(nama) ? .8 : 1.1); } };

/* ---------- dialog cerita ---------- */
let D = null; const NM = { zetta: 'Zetta', nol: 'Nol' };
ui.dialog = (baris, usai) => { selesaiNgobrol(); kunciFokus(); diam(); $('kata').hidden = true; ui.dialogAktif = true; $('dialog').hidden = false; $('hud').style.visibility = 'hidden'; $('gelembung').style.visibility = $('kabar').style.visibility = 'hidden'; D = { baris, i: -1, usai }; lanjutD(); };
function lanjutD() {
  if (!D) return; if (D.ketik && D.n < D.teks.length) { D.n = D.teks.length; $('dTeks').textContent = D.teks; return; }
  D.i++; if (D.i >= D.baris.length) { const u = D.usai; D = null; ui.dialogAktif = false; G.zetta.bicara = false; G.sinema = null; $('dialog').hidden = true; $('hud').style.visibility = ''; $('gelembung').style.visibility = $('kabar').style.visibility = ''; diam(); if (antre) { const a = antre; antre = null; ui.zetta(...a); } u?.(); return; }
  const [s, t] = D.baris[D.i]; D.teks = t; D.n = 0; D.ketik = true; $('dNama').textContent = s === 'aku' ? (S.tokoh === 'dina' ? 'Dina' : 'Raka') : NM[s] || Misi.TOKOH_KOTA[s].nama; $('dTeks').textContent = ''; G.sinema = s; G.zetta.bicara = s === 'zetta' && !G.zettaLemas; bunyi(s === 'zetta' ? 'zetta' : 'klik'); ucap(t, s === 'zetta' ? 1.45 : s === 'nol' ? 1.7 : /arka|bima|karto/.test(s) ? .75 : 1.15); if (document.activeElement !== $('dLanjut')) $('dLanjut').focus({ preventScroll: true });
}
ui.ketik = dt => { if (D && D.n < D.teks.length) { D.n = Math.min(D.teks.length, D.n + dt * 46); $('dTeks').textContent = D.teks.slice(0, D.n | 0); if (D.n >= D.teks.length) $('dTeks').textContent = D.teks; } };
ui.lanjut = lanjutD; $('dLanjut').onclick = lanjutD;

/* ---------- modal umum ---------- */
let tutupFn = null, fokusAwal = null;
function buka(html, { lebar = false, tutup = null, bisa = true } = {}) { kunciFokus(); fokusAwal = document.activeElement; const m = $('modal'); m.innerHTML = `<div class="lembar ${lebar ? 'lebar' : ''}" role="dialog" aria-modal="true" tabindex="-1">${bisa ? '<button class="tutup" aria-label="Tutup"><svg><use href="#i-x"/></svg></button>' : ''}${html}</div>`; m.hidden = false; ui.modal = true; tutupFn = bisa ? tutup || (() => {}) : null; m.querySelector('.tutup')?.addEventListener('click', ui.tutup); m.firstChild.focus({ preventScroll: true }); return m.firstChild; }
ui.tutup = () => { if (!ui.modal) return; if (tutupFn === null) return; const f = tutupFn; paksaTutup(); f(); };
function paksaTutup() { $('modal').hidden = true; $('modal').textContent = ''; ui.modal = false; tutupFn = null; $('teks').blur(); }

/* ---------- teka-teki misi ---------- */
ui.teka = (p, menang, batal) => {
  const k = buka(`<span class="mapel">${aman(p.mapel)}</span><h2>${aman(p.judul)}</h2><p class="cerita">${aman(p.cerita)}</p><div class="papan"></div><p class="balas" role="status">Coba dulu, salah itu bagian dari belajar.</p><div class="kaki"><button class="tipis" data-p>Petunjuk Zetta</button><button class="utama" data-c>Periksa</button></div>`, { tutup: batal }); const bl = k.querySelector('.balas'), bc = k.querySelector('[data-c]'); let salah = 0, tip = 0, fn = null, jalan = false, usai = false;
  const kata = (ok, t) => { bl.className = 'balas ' + (ok ? 'ya' : 'tdk'); bl.textContent = t; }; p.buat(k.querySelector('.papan'), { cek: f => { fn = f; }, kata });
  k.querySelector('[data-p]').onclick = () => { bunyi('zetta'); bl.className = 'balas'; bl.textContent = 'Zetta: ' + p.petunjuk[Math.min(tip++, p.petunjuk.length - 1)]; };
  bc.onclick = async () => { if (usai) { paksaTutup(); menang(Math.max(1, 3 - (salah > 0) - (salah > 2 || tip > 1))); return; } if (jalan) return; jalan = true; if (p.bebas) { bl.className = 'balas'; bl.textContent = 'Zetta membaca jawabanmu...'; } const [ok, t] = await fn(); jalan = false; if (!k.isConnected) return; kata(ok, t); bunyi(ok ? 'benar' : 'salah'); if (ok) { usai = true; catat(p.mapel, p.topik, salah < 2); bukaKartu(p.topik); bc.textContent = 'Lanjutkan misi'; k.querySelector('[data-p]').hidden = true; k.querySelector('.tutup').hidden = true; tutupFn = null; bc.focus(); G.zetta.set('senang', 3); } else salah++; };
};
/* ---------- kuis cepat ---------- */
ui.kuis = (o = {}, cerita = '', usai = null) => {
  if (ui.modal || ui.dialogAktif) return; const q = buatSoal(S.stats, o), k = buka(`<span class="mapel">${aman(q.mapel)}, tingkat ${S.stats.lv[q.mapel] || 1}</span><h2>${aman(cerita || 'Tantangan Zetta')}</h2><p class="soal">${aman(q.tanya)}</p><div class="opsi">${q.opsi.map((x, i) => `<button data-i="${i}">${aman(x.t)}</button>`).join('')}</div><p class="balas" role="status" hidden></p><div class="kaki" hidden><button class="tipis" data-l>Soal lain</button><button class="utama" data-s>Selesai</button></div>`, { tutup: () => usai?.(false) }); let jwb = false, ok = false;
  k.querySelector('.opsi').onclick = e => { const b = e.target.closest('button'); if (!b || jwb) return; jwb = true; ok = q.opsi[b.dataset.i].ok; k.querySelectorAll('.opsi button').forEach((x, i) => { if (q.opsi[i].ok) x.classList.add('ya'); }); if (!ok) b.classList.add('tdk'); bunyi(ok ? 'benar' : 'salah'); catat(q.mapel, q.topik, ok); const bl = k.querySelector('.balas'); bl.hidden = false; bl.className = 'balas ' + (ok ? 'ya' : ''); bl.textContent = (ok ? 'Benar! ' : 'Belum tepat, tapi sekarang kamu tahu caranya. ') + q.cara; if (ok) { G.hadiah(10, 25); G.zetta.set('senang', 3); } else G.hadiah(2, 8); k.querySelector('.kaki').hidden = false; k.querySelector('[data-s]').focus(); };
  k.querySelector('[data-s]').onclick = () => { paksaTutup(); usai?.(ok); }; k.querySelector('[data-l]').onclick = () => { paksaTutup(); usai?.(ok); ui.kuis(o.topikId ? {} : o); };
};
ui.misiTamat = (m, i, b, lanjut) => { const akhir = i === 7; const k = buka(`<div class="akhir">${bintang(b)}<h2>${akhir ? 'STEM City selamat!' : 'Misi selesai!'}</h2><p>${aman(m.judul)}: kamu memakai ${aman(m.ilmu.toLowerCase())}.</p><p>${akhir ? 'Kabut Glitch hilang, dan Nol punya banyak teman baru. Kamu tetap bisa menjelajah, mengumpulkan kristal, dan mengulang misi.' : `Satu kristal Inti Nusa menyala lagi (${S.selesai.length}/8).`}</p><div class="kaki"><button class="utama" data-s>${akhir || !Misi.misiKini() ? 'Jelajahi kota' : 'Misi berikutnya'}</button></div></div>`, { bisa: false }); k.querySelector('[data-s]').onclick = () => { paksaTutup(); lanjut(); }; k.querySelector('[data-s]').focus(); };

/* ---------- jurnal ---------- */
ui.jurnal = (tab = 'misi') => {
  const isi = { misi: () => `<ol class="dmisi">${Misi.MISI.map((m, i) => { const s = S.selesai.includes(m.id), a = i === S.misi; return `<li class="${s || a ? '' : 'kunci'}"><div><b>${i + 1}. ${aman(m.judul)}</b><small>${aman(m.ilmu)}</small></div>${s ? bintang(S.bintang[m.id] ?? 3) + `<button class="tipis" data-u="${i}">Ulangi</button>` : a ? '<b>Sedang berjalan</b>' : 'Terkunci'}</li>`; }).join('')}</ol>`,
    ilmu: () => `<p>${Object.keys(S.kartu).length} dari ${TOPIK.length} kartu ditemukan. Bertanyalah kepada Zetta atau tokoh kota untuk membukanya.</p>` + MAPEL.map(mp => `<h3>${mp}</h3><div class="kilmu">${TOPIK.filter(t => t.mapel === mp).map(t => S.kartu[t.id] ? `<button data-t="${t.id}">${aman(t.judul)}</button>` : `<span>${aman(t.judul)}</span>`).join('')}</div>`).join(''),
    maju: () => { const jam = Math.floor(S.detik / 60); return `<p><b>${gelar()}</b>, level ${level()} dengan ${S.xp} poin. Bermain ${jam} menit, ${S.kristal.length}/24 kristal, ${S.perintah} perintah untuk Zetta.</p><h3>Jawaban benar per pelajaran</h3><div class="maju">${MAPEL.map(m => { const s = S.stats['#' + m] || { b: 0, s: 0 }, n = s.b + s.s; return `<span>${m}</span><i><b style="width:${n ? s.b / n * 100 : 0}%"></b></i><span>${s.b}/${n}</span>`; }).join('')}</div><h3>Perlu dilatih lagi</h3><div class="tuj">${Object.entries(S.stats).filter(([k, v]) => topik[k] && v.s > v.b).slice(0, 6).map(([k]) => `<button data-k="${k}">${aman(topik[k].judul)}</button>`).join('') || '<p>Belum ada. Mantap!</p>'}</div>`; } };
  const k = buka(`<h2>Jurnal</h2><div class="tab" role="tablist">${[['misi', 'Misi'], ['ilmu', 'Kartu ilmu'], ['maju', 'Kemajuan']].map(([a, b]) => `<button role="tab" aria-selected="${a === tab}" data-tab="${a}">${b}</button>`).join('')}</div>${isi[tab]()}`, { lebar: true });
  k.onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.tab) { paksaTutup(); ui.jurnal(b.dataset.tab); } else if (b.dataset.u) { paksaTutup(); Misi.ulangi(+b.dataset.u); } else if (b.dataset.t) { const t = topik[b.dataset.t]; paksaTutup(); laksana({ aksi: 'tanya', topik: t.id }, ''); } else if (b.dataset.k) { const t = topik[b.dataset.k]; paksaTutup(); ui.kuis(t.mapel === 'Matematika' ? { mapel: 'Matematika' } : { topikId: t.id }); } };
};
/* ---------- pengaturan ---------- */
ui.atur = () => {
  const s = S.set, c = (k, t, d = '') => `<label><span>${t}${d ? `<small>${d}</small>` : ''}</span><input type="checkbox" data-s="${k}" ${s[k] ? 'checked' : ''}></label>`;
  const k = buka(`<h2>Pengaturan</h2><div class="setel">${c('suara', 'Efek suara')}${c('musik', 'Musik')}${c('ucap', 'Zetta bersuara', adaSuara() ? '' : 'Perangkat ini belum punya suara bahasa Indonesia')}${c('ai', 'Otak AI JEV', 'Kalimat yang diketik dikirim ke taraka.id untuk dipahami. Nomor dan email disaring. Jika dimatikan, Zetta memakai kata kunci saja.')}<label><span>Mutu gambar</span><select data-m>${['otomatis', 'rendah', 'tinggi'].map(m => `<option ${s.mutu === m ? 'selected' : ''}>${m}</option>`).join('')}</select></label></div><h3>Tombol</h3><p>${sentuh ? 'Tuas kiri untuk bergerak, geser layar untuk melihat.' : 'WASD atau panah bergerak, Shift lari, Spasi lompat atau terbang, C terbang turun, E interaksi, F kendaraan, T bicara, M peta, J jurnal. Seret tetikus untuk melihat, roda untuk memperbesar.'}</p><div class="kaki"><button class="tipis" data-h>Mulai dari awal</button><button class="utama" data-x>Kembali bermain</button></div>`);
  k.addEventListener('change', e => { const t = e.target; if (t.dataset.s) { s[t.dataset.s] = t.checked; ai.aktif = s.ai; if (!s.ucap) diam(); } if ('m' in t.dataset) { s.mutu = t.value; G.mutu?.(); } simpan(); }); k.querySelector('[data-x]').onclick = ui.tutup; const h = k.querySelector('[data-h]'); h.onclick = () => { if (h.dataset.y) { hapus(); G.lepas = true; location.reload(); } else { h.dataset.y = 1; h.textContent = 'Yakin hapus semua kemajuan?'; } };
};

/* ---------- peta ---------- */
let dasarP; const SK = 1.5, PW = 760, PH = 560, X = x => (x + 265) * SK * .98, Z = z => (z + 262) * SK * .72 * 0 + (z + 262) * SK * .98;
function petaDasar() {
  const c = document.createElement('canvas'); c.width = 1040; c.height = 780; const g = c.getContext('2d'); g.fillStyle = '#2fb0b4'; g.fillRect(0, 0, 1040, 780);
  const pulau = (d, w) => { g.fillStyle = w; g.beginPath(); g.roundRect(X(-228 - d), Z(-228 - d), (456 + d * 2) * SK * .98, (456 + d * 2) * SK * .98, (40 + d) * SK); g.fill(); g.beginPath(); g.arc(X(PULAU.x), Z(0), (PULAU.r + d) * SK, 0, 7); g.fill(); }; pulau(11, '#f3ddb0'); pulau(0, '#8cc56a');
  g.fillStyle = '#5d6670'; for (let k = -3; k <= 3; k++) { g.fillRect(X(-199), Z(k * PITCH - 7), 398 * SK * .98, 14 * SK * .98); g.fillRect(X(k * PITCH - 7), Z(-199), 14 * SK * .98, 398 * SK * .98); } g.fillRect(X(190), Z(-6), 125 * SK, 12 * SK); g.fillStyle = '#b98a5e'; g.fillRect(X(-3), Z(228), 6 * SK, 46 * SK);
  for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) { const [x, z] = pusat(i, j); g.fillStyle = '#e8dcc4'; g.fillRect(X(x - 25), Z(z - 25), 50 * SK * .98, 50 * SK * .98); } dasarP = c;
}
ui.gedungPeta = gd => { petaDasar(); const g = dasarP.getContext('2d'); for (const b of gd) { g.fillStyle = 'rgba(14,59,67,.28)'; g.fillRect(X(b.x - b.w / 2), Z(b.z - b.d / 2), b.w * SK, b.d * SK); } };
const tikP = (g, x, y, w, r, tepi = '#fff8ea') => { g.beginPath(); g.arc(x, y, r, 0, 7); g.fillStyle = w; g.fill(); g.lineWidth = r * .4; g.strokeStyle = tepi; g.stroke(); };
const jalur = (g, r, w, l) => { if (!r) return; g.beginPath(); r.forEach((p, i) => i ? g.lineTo(X(p[0]), Z(p[1])) : g.moveTo(X(p[0]), Z(p[1]))); g.strokeStyle = w; g.lineWidth = l; g.lineJoin = g.lineCap = 'round'; g.stroke(); };
ui.mini = (pl, cy) => { const c = $('mini'), g = c.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#2fb0b4'; g.fillRect(0, 0, 320, 320); g.translate(160, 190); g.rotate(cy + Math.PI); g.scale(1.35, 1.35); g.translate(-X(pl.pos.x), -Z(pl.pos.z)); g.drawImage(dasarP, 0, 0); if (!jembatan.utuh) { g.fillStyle = '#2fb0b4'; g.fillRect(X(246), Z(-7), 24 * SK, 14 * SK); } jalur(g, G.rute, '#ffc93c', 7); jalur(g, G.ruteBiru, '#7cc7ff', 7); for (const w of G.warga) if (w.tugas) tikP(g, X(w.pos.x), Z(w.pos.z), '#ff8f3f', 5); G.npc.forEach(n => tikP(g, X(n.pos.x), Z(n.pos.z), '#8d6ae0', 5)); if (G.kendaraan && !pl.naik) tikP(g, X(G.kendaraan.pos.x), Z(G.kendaraan.pos.z), '#17908a', 6); if (Misi.M.target) tikP(g, X(Misi.M.target[0]), Z(Misi.M.target[1]), '#c94f30', 9, '#ffc93c'); g.translate(X(pl.pos.x), Z(pl.pos.z)); g.rotate(-pl.hadap + Math.PI); g.beginPath(); g.moveTo(0, -13); g.lineTo(10, 11); g.lineTo(0, 5); g.lineTo(-10, 11); g.closePath(); g.fillStyle = '#c94f30'; g.strokeStyle = '#fff8ea'; g.lineWidth = 3; g.fill(); g.stroke(); };
ui.peta = () => {
  const k = buka(`<h2>Peta STEM City</h2><p class="cerita">Pilih tempat, lalu Zetta mengantarmu ke sana.</p><canvas id="petaB" width="1040" height="780"></canvas><div class="tuj">${Object.keys(NAMA).map(n => `<button data-n="${n}">${NAMA[n]}</button>`).join('')}</div>`, { lebar: true }), c = $('petaB'), g = c.getContext('2d'); g.drawImage(dasarP, 0, 0); if (!jembatan.utuh) { g.fillStyle = '#2fb0b4'; g.fillRect(X(246), Z(-7), 24 * SK, 14 * SK); } jalur(g, G.rute, '#ffc93c', 7);
  g.font = '700 19px "Baloo 2",sans-serif'; g.textAlign = 'center'; const isi = []; for (const [n, [x, z]] of Object.entries(TITIK)) { tikP(g, X(x), Z(z), '#0f857c', 7); const w = g.measureText(NAMA[n]).width + 16, kx = clamp(X(x) - w / 2, 4, 1036 - w), tabrak = y => isi.some(b => kx < b[0] + b[2] + 3 && b[0] < kx + w + 3 && Math.abs(y - b[1]) < 28), yy = Z(z) + ([24, -24, 52, -52, 80].find(o => Z(z) + o < 762 && !tabrak(Z(z) + o)) ?? 24); isi.push([kx, yy, w]); g.fillStyle = '#fff8ea'; g.beginPath(); g.roundRect(kx, yy - 15, w, 25, 9); g.fill(); g.fillStyle = '#0e3b43'; g.fillText(NAMA[n], clamp(X(x), w / 2 + 4, 1036 - w / 2), yy + 4); } if (Misi.M.target) tikP(g, X(Misi.M.target[0]), Z(Misi.M.target[1]), '#c94f30', 12, '#ffc93c'); tikP(g, X(G.pl.pos.x), Z(G.pl.pos.z), '#c94f30', 9);
  const pergi = n => { paksaTutup(); G.antar(n); }; k.querySelector('.tuj').onclick = e => { const n = e.target.dataset.n; if (n) pergi(n); }; c.onclick = e => { const r = c.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * 1040, y = (e.clientY - r.top) / r.height * 780; let b = null, d = 46; for (const [n, [a, z]] of Object.entries(TITIK)) { const q = Math.hypot(X(a) - x, Z(z) - y); if (q < d) { d = q; b = n; } } if (b) pergi(b); };
};

/* ---------- masukan teks & suara ---------- */
$('tanya').addEventListener('submit', e => { e.preventDefault(); const t = $('teks').value; if (t.trim()) kirim(t); else if (G.bicaraDengan) selesaiNgobrol(); $('teks').blur(); });
$('teks').addEventListener('focus', () => { ui.mengetik = true; kunciFokus(); }); $('teks').addEventListener('blur', () => { ui.mengetik = false; });
$('teks').addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Escape') { $('teks').blur(); selesaiNgobrol(); } });
$('muka').onclick = () => { bunyi('klik'); if (G.zettaLemas) { kirim('halo'); return; } ui.zetta('Kamu bisa mengetik apa saja. Mau coba salah satu ini?', { chip: [{ t: 'Buat hujan', aksi: 'hujan' }, { t: 'Jadikan malam', aksi: 'malam' }, { t: 'Panggil mobil', h: { aksi: 'kendaraan', kendaraan: 'mobil' } }, { t: 'Mobil terbang', h: { aksi: 'kendaraan', kendaraan: 'mobil_terbang' } }, { t: 'Lihat tata surya', h: { aksi: 'hologram', topik: 'tata_surya' } }, { t: 'Beri tantangan', aksi: 'kuis' }, { t: 'Minta petunjuk', aksi: 'petunjuk' }] }); };
$('bPeta').onclick = () => ui.peta(); $('bJurnal').onclick = () => ui.jurnal(); $('bAtur').onclick = () => ui.atur();
const SR = window.SpeechRecognition || window.webkitSpeechRecognition; if (SR) { const b = $('mik'); b.hidden = false; let r = null; b.onclick = () => { if (r) { r.stop(); return; } r = new SR(); r.lang = 'id-ID'; r.interimResults = true; diam(); b.classList.add('dengar'); let t = ''; r.onresult = e => { t = [...e.results].map(x => x[0].transcript).join(''); $('teks').value = t; }; r.onerror = e => { if (e.error === 'not-allowed') ui.kabar('Izin mikrofon belum diberikan.'); }; r.onend = () => { b.classList.remove('dengar'); r = null; if (t) kirim(t); }; try { r.start(); } catch { r = null; b.classList.remove('dengar'); } }; }
if (sentuh) { $('stik').hidden = $('tombol').hidden = false; $('teks').placeholder = 'Bicara dengan Zetta'; }
const wj = $('wajah').getContext('2d'); let tw = 0; ui.wajah = (dt, t) => { if ((tw += dt) < .09) return; tw = 0; gambarWajah(wj, 128, 88, G.zettaLemas ? 'tidur' : G.zetta.bicara && G.zetta.mood !== 'sedih' ? 'bicara' : G.zetta.mood, t); };

/* ---------- menu awal ---------- */
ui.menu = mulai => {
  const w = $('mulai'), ada = !!S.tokoh; let tk = S.tokoh || 'raka', kr = S.kerudung;
  const utama = () => { w.innerHTML = ada ? `<h2>Selamat datang kembali, ${tk === 'dina' ? 'Dina' : 'Raka'}!</h2><p>${gelar()}, level ${level()}. ${S.selesai.length}/8 misi selesai, ${Object.keys(S.kartu).length} kartu ilmu.</p><div class="baris"><button class="utama" data-m>Lanjutkan petualangan</button><button class="tipis" data-g>Ganti tokoh</button></div>` : pilihT(); pasang(); };
  const pilihT = () => `<h2>Siapa yang berpetualang bersama Zetta?</h2><div class="pilih"><button data-t="raka" aria-pressed="${tk === 'raka'}"><b>Raka</b><small>Suka merakit dan berlari</small></button><button data-t="dina" aria-pressed="${tk === 'dina'}"><b>Dina</b><small>Suka bintang dan teka-teki</small></button></div><div class="baris">${tk === 'dina' ? `<label class="cek"><input type="checkbox" ${kr ? 'checked' : ''}> Berkerudung</label>` : ''}<button class="utama" data-m>Mulai petualangan</button></div><p class="catatan">Ucapanmu kepada Zetta dipahami oleh AI JEV di taraka.id. Jangan menulis nama lengkap, alamat, atau nomor telepon. Kemajuan disimpan di perangkat ini saja.</p>`;
  const pasang = () => { w.querySelectorAll('[data-t]').forEach(b => b.onclick = () => { tk = b.dataset.t; G.pilihMenu(tk, kr); w.innerHTML = pilihT(); pasang(); }); const c = w.querySelector('.cek input'); if (c) c.onchange = () => { kr = c.checked; G.pilihMenu(tk, kr); }; const g = w.querySelector('[data-g]'); if (g) g.onclick = () => { w.innerHTML = pilihT(); pasang(); }; w.querySelector('[data-m]').onclick = () => { S.tokoh = tk; S.kerudung = kr; $('menu').remove(); $('hud').hidden = false; $('c').focus(); mulai(!ada); }; };
  utama(); G.pilihMenu(tk, kr);
};
