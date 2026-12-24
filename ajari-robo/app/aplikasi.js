'use strict';
const VERSI_APLIKASI = '1.0.0', JEV_URL = 'https://taraka.id/api/jev.php', AWALAN = 'ajariRobo.v1.';
const RUBRIK = /*RUBRIK*/null;
const $ = (q) => document.querySelector(q);
const esc = (t) => String(t ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const kapital = (t) => t ? t[0].toUpperCase() + t.slice(1) : '';

/* ---------- Penyimpanan ----------
   p.<KODE>  : keadaan satu peserta
   log.<id>  : satu kejadian, hanya ditambah, tidak pernah ditimpa */
let gagalSimpan = false;
const simpan = {
  tulis(k, v) { try { localStorage.setItem(AWALAN + k, JSON.stringify(v)); gagalSimpan = false; return true; } catch { gagalSimpan = true; return false; } },
  baca(k) {
    let t; try { t = localStorage.getItem(AWALAN + k); } catch { gagalSimpan = true; return null; }
    if (t === null) return null;
    try { return JSON.parse(t); } catch { try { localStorage.setItem('ajariRobo.rusak.' + k + '.' + Date.now(), t); } catch {} return null; }
  },
  kunci(depan) { try { return Object.keys(localStorage).filter((k) => k.startsWith(AWALAN + depan)).map((k) => k.slice(AWALAN.length)).sort(); } catch { return []; } },
  hapusSemua() { this.kunci('').forEach((k) => localStorage.removeItem(AWALAN + k)); }
};
const SESI = Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
let urutan = 0;
function catat(p, bab, jenis, rinci = {}) {
  const waktu = new Date(), id = `${waktu.getTime()}-${SESI}-${String(urutan++).padStart(4, '0')}`;
  simpan.tulis('log.' + id, { id, waktu: waktu.toISOString(), kode: p.kode, sesi: SESI, bab, jenis, versiAplikasi: VERSI_APLIKASI, ...rinci });
}

/* ---------- JEV ---------- */
const tunggu = (ms) => new Promise((r) => setTimeout(r, ms));
let jedaSampai = 0;
async function tanyaJev(bab, teks) {
  const r = RUBRIK[bab], mulai = performance.now();
  const gagal = (galat) => ({ ok: false, galat, lamaMs: Math.round(performance.now() - mulai) });
  if (Date.now() < jedaSampai) return gagal('jeda setelah HTTP 429');
  for (let coba = 1; coba <= 2; coba++) {
    const henti = new AbortController(), jam = setTimeout(() => henti.abort(), 20000);
    try {
      const res = await fetch(JEV_URL, { method: 'POST', headers: { 'Content-Type': 'application/json' }, signal: henti.signal, body: JSON.stringify({ state: r.depan + teks + '"', questions: r.pertanyaan }) });
      if (res.status === 429) { jedaSampai = Date.now() + 60000; return gagal('HTTP 429'); }
      if (res.status === 502 && coba === 1) { await tunggu(1500); continue; }
      if (!res.ok) return gagal('HTTP ' + res.status);
      const d = await res.json();
      if (!d.ok || !d.results || Object.keys(r.pertanyaan).some((k) => !d.results[k])) return gagal(d.error || 'balasan tidak lengkap');
      return { ok: true, hasil: d.results, model: d.model || '', lamaMs: Math.round(performance.now() - mulai) };
    } catch (e) { return gagal(e.name === 'AbortError' ? 'waktu habis' : 'jaringan: ' + e.message); }
    finally { clearTimeout(jam); }
  }
}
/* Ubah balasan JEV menjadi keputusan: tiap gagasan 0 belum, 0.5 terbaca tetapi ragu, 1 terbaca. */
function baca(bab, hasil) {
  const r = RUBRIK[bab], utuh = !hasil.bentuk || hasil.bentuk.value === 'kalimat';
  const gagasan = r.gagasan.map((k) => { const h = hasil[k], ya = h.value === (r.ya ? r.ya[k] : true); return !utuh || !ya ? 0 : h.needs_review ? 0.5 : 1; });
  const m = hasil.miskonsepsi;
  return { utuh, gagasan, miskonsepsi: utuh ? m.value : 'tidak_dinilai', miskonsepsiYakin: utuh && !m.needs_review };
}

/* ---------- Isi bab ---------- */
/*GAMBAR*/
// nama, organik?, [kilap, basah, tipis, kaku]
const B = {
  pisang: ['Kulit pisang', 1, [.2, .8, .5, .1]], nasi: ['Sisa nasi', 1, [.2, .9, .1, 0]], sayur: ['Sisa sayur', 1, [.3, .9, .5, .1]],
  botol: ['Botol plastik', 0, [.9, .1, .1, .6]], gelas: ['Gelas plastik', 0, [.8, .2, .2, .5]], bungkus: ['Bungkus camilan', 0, [.8, .1, .9, .2]],
  mi: ['Sisa mi', 1, [.3, .9, .3, 0]], sendok: ['Sendok plastik', 0, [.7, .1, .2, .6]], botol2: ['Botol lagi', 0, [.9, .1, .1, .6]],
  daun: ['Daun kering', 1, [.2, 0, .9, .2]], ranting: ['Ranting', 1, [.1, 0, .1, .9]], rumput: ['Rumput', 1, [.3, .4, .8, .1]],
  telur: ['Kulit telur', 1, [.4, .2, .5, .7]], ban: ['Ban bekas', 0, [.2, .1, .2, .5]], kaleng: ['Kaleng', 0, [.9, .1, .1, 1]],
  bolpoin: ['Bolpoin', 0, [.6, 0, .1, .8]], penggaris: ['Penggaris', 0, [.5, 0, .5, .8]], penghapus: ['Penghapus', 0, [.2, 0, .1, .5]]
};
const UJI = [['daun', 'Daun jati', 1, [.2, 0, .9, .3]], ['ranting', 'Ranting patah', 1, [.1, .1, .1, .8]], ['jeruk', 'Kulit jeruk', 1, [.4, .7, .4, .3]], ['penyok', 'Botol penyok', 0, [.8, .1, .2, .4]], ['sandal', 'Sandal putus', 0, [.3, .1, .3, .6]], ['kantong', 'Kantong plastik', 0, [.6, .2, .9, 0]]];
const KANTIN = ['botol', 'pisang', 'gelas', 'nasi', 'bungkus', 'sayur'];
const SUMBER = [['Kantin lagi', ['botol2', 'mi', 'sendok']], ['Taman', ['daun', 'ranting', 'rumput']], ['Rumah', ['telur', 'ban', 'kaleng']], ['Kelas', ['bolpoin', 'penggaris', 'penghapus']]];
const gbr = (id) => id === 'botol2' ? 'botol' : id;
/* Robo Pemilah: tetangga terdekat (1-NN) pada empat ciri */
const pilah = (data) => UJI.map(([g, nama, org, f]) => {
  let min = 9, tebak = 0;
  data.forEach((id) => { const d = Math.hypot(...B[id][2].map((v, i) => v - f[i])); if (d < min) { min = d; tebak = B[id][1]; } });
  return { g, nama, tebak, benar: tebak === org };
});
const nBenar = (h) => h.filter((x) => x.benar).length;
/* Robo Pencerita: bigram dari enam kalimat */
const MADING = ['kantin sekolah buka pukul tujuh pagi', 'kantin menjual nasi uduk', 'perpustakaan sekolah buka pukul delapan pagi', 'perpustakaan meminjamkan buku cerita', 'koperasi sekolah tutup pukul dua siang', 'koperasi menjual buku tulis'];
const SENDIRI = 'perpustakaan sekolah buka pukul tujuh pagi', LANJUT = {};
MADING.forEach((k) => k.split(' ').forEach((x, i, w) => { const s = i ? w[i - 1] : ''; (LANJUT[s] ??= {})[x] = (LANJUT[s][x] || 0) + 1; }));
const rapi = (t) => t ? kapital(t) + '.' : '';
const gabung = (a) => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' dan ' + a[a.length - 1];

const BAB = {
  3: {
    judul: 'Robo Pilih Kasih', rubrik: 'bias', langkah: ['Tebak', 'Latih', 'Jelaskan', 'Uji', 'Perbaiki'], urut: { tebak: 0, hasil: 0, latih: 1, jelas: 2, uji: 3, perbaiki: 4 }, sesudahJelas: 'uji', tombolLanjut: 'Uji Robo di taman',
    awal: () => ({ tebakan: null, tambah: [] }),
    soal: 'Mengapa dia salah memilah di taman, dan apa yang harus dilakukan supaya tidak terulang?', pancing: 'Robo, kamu salah karena…',
    paham: ['Mengapa aku salah', 'Contoh seperti apa yang kubutuhkan', 'Apa yang harus dilakukan'], // sebab, ragam, tindakan
    tanya: ['Aku masih bingung. Kenapa tadi aku salah di taman?', 'Contoh yang seperti apa yang kubutuhkan?', 'Oh, begitu. Lalu isi kepalaku harus diapakan?'],
    urutTanya: [0, 2, 1],
    ragu: ['Sepertinya aku mulai paham kenapa aku salah, tapi belum yakin. Bisa kamu perjelas?', 'Aku belum yakin contoh seperti apa yang kamu maksud. Bisa kamu sebutkan?', 'Aku belum yakin harus diapakan isi kepalaku. Bisa kamu perjelas?'],
    lengkap: 'Aku salah karena contohku dari kantin saja. Aku perlu contoh dari tempat yang berbeda-beda. Ayo uji aku!',
    mis: { jumlah_saja: 'Kalau kutambah seribu foto dari kantin yang sama, apa aku jadi kenal daun?', seperti_manusia: 'Aku tidak punya perasaan atau niat. Aku hanya melihat contoh di kepalaku. Ada penyebab lain?', pasti_benar: 'Tapi tadi daun kumasukkan ke tong yang salah. Berarti aku bisa keliru. Kenapa, ya?' },
    lepas: 'Aku belum menangkap hubungannya dengan sampah di taman. Kenapa aku salah tadi?',
    cadangan: [['Contohmu cuma dari kantin. Kamu perlu ditambah contoh dari tempat yang berbeda-beda.', [1, 1, 1], 'tidak_ada'], ['Jumlah contohmu kurang banyak. Yang penting ditambah terus.', [0, 0, 1], 'jumlah_saja'], ['Kamu tidak suka sampah taman.', [0, 0, 0], 'seperti_manusia'], ['Contohmu cuma dari kantin.', [1, 0, 0], 'tidak_ada']]
  },
  5: {
    judul: 'Robo Mengarang', rubrik: 'halusinasi', langkah: ['Tebak', 'Tulis', 'Periksa', 'Jelaskan', 'Perbaiki'], urut: { tebak: 0, tulis: 1, periksa: 2, jelas: 3, perbaiki: 4 }, sesudahJelas: 'perbaiki', tombolLanjut: 'Lanjut ke label',
    awal: () => ({ tebakan: null, kata: [], simpanan: [], cek: [null, null, null], label: '' }),
    soal: 'Mengapa kalimatnya bisa lancar tetapi tidak cocok dengan mading, dan apa yang sebaiknya dilakukan pembacanya?', pancing: 'Robo, kalimatmu bisa keliru karena…',
    paham: ['Bagaimana aku menyusun kalimat', 'Mengapa yang lancar bisa keliru', 'Apa yang harus dilakukan pembaca'],
    tanya: ['Aku masih bingung. Bagaimana sebenarnya caraku menyusun kalimat?', 'Kalimatku kan enak dibaca. Kenapa bisa keliru?', 'Lalu orang yang membaca jawabanku sebaiknya bagaimana?'],
    urutTanya: [0, 1, 2],
    ragu: ['Aku belum yakin menangkap caraku menyusun kalimat. Bisa kamu perjelas?', 'Aku belum yakin kenapa kalimat yang lancar bisa keliru. Bisa kamu perjelas?', 'Aku belum yakin apa yang harus dilakukan pembaca. Bisa kamu perjelas?'],
    lengkap: 'Aku menebak kata berikutnya, jadi kalimatku bisa terdengar benar padahal keliru. Orang perlu memeriksanya dulu.',
    mis: { seperti_manusia: 'Aku tidak punya niat menipu. Aku bahkan tidak tahu kalimat itu keliru. Ada penyebab lain?', pasti_benar: 'Tapi kalimatku tadi tidak ada di mading. Kenapa bisa begitu, ya?', rusak_saja: 'Aku tidak rusak. Tadi aku bekerja persis seperti biasanya. Ada penyebab lain?' },
    lepas: 'Aku belum menangkap hubungannya dengan kalimatku tadi. Kenapa isinya bisa tidak cocok?',
    cadangan: [['Kamu menebak kata berikutnya, jadi kalimat yang lancar bisa keliru. Pembaca perlu memeriksanya.', [1, 1, 1], 'tidak_ada'], ['Kamu sengaja berbohong supaya orang tertipu.', [0, 0, 0], 'seperti_manusia'], ['Kamu rusak atau terkena virus.', [0, 0, 0], 'rusak_saja'], ['Pembaca sebaiknya memeriksa ke sumber lain.', [0, 0, 1], 'tidak_ada']]
  }
};
const babBaru = (n) => ({ layar: 'tebak', teks: '', akhir: '', coba: 0, paham: [0, 0, 0], ucap: null, mood: null, pilih: null, selesai: false, ...BAB[n].awal() });
/* Pilih tanggapan Robo. `lama` = pemahaman sebelum kiriman ini, `d` = hasil baca() */
function tanggapi(n, lama, d) {
  const b = BAB[n], paham = lama.map((v, i) => Math.max(v, d.gagasan[i])), mis = d.miskonsepsiYakin && b.mis[d.miskonsepsi];
  if (!d.utuh) return { paham: lama, mood: 'bingung', ucap: 'Itu baru potongan kata. Coba ajari aku dengan satu kalimat utuh.', alasan: 'bukan_kalimat' };
  if (mis && !(d.miskonsepsi === 'jumlah_saja' && d.gagasan[1])) return { paham, mood: 'bingung', ucap: mis, alasan: 'miskonsepsi' };
  if (paham.every((v) => v === 1)) return { paham, mood: 'senang', ucap: b.lengkap, alasan: 'lengkap' };
  if (d.miskonsepsi === 'tidak_dinilai' && !d.gagasan.some(Boolean)) return { paham, mood: 'bingung', ucap: b.lepas, alasan: 'di_luar_topik' };
  const kosong = b.urutTanya.find((i) => paham[i] === 0);
  if (kosong !== undefined) return { paham, mood: 'bingung', ucap: b.tanya[kosong], alasan: 'gagasan_kosong' };
  return { paham, mood: 'bingung', ucap: b.ragu[b.urutTanya.find((i) => paham[i] < 1)], alasan: 'gagasan_ragu' };
}

/* ---------- Gambar ---------- */
const lapis = (id) => GAMBAR[id].map(([d, f]) => `<path d="${d}" fill="${f}"/>`).join('');
const GARIS = 'stroke="#16324A" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"';
const benda = (id) => `<svg class="benda" viewBox="0 0 48 48" aria-hidden="true" ${GARIS}>${lapis(id)}</svg>`;
function robo(mood, isi = [], kata = [], pikir = false) {
  const titik = (x, y) => `M${112 + x} ${284 + y}h.1M${188 + x} ${284 + y}h.1`;
  const M = {
    biasa: [titik(2, 2), 16, 'M130 318Q150 328 170 318', '', 'Robo menunggu'], senang: [titik(0, -2), 18, 'M122 312Q150 340 178 312', '', 'Robo senang'],
    bingung: [titik(6, -7), 14, 'M128 322Q139 312 150 322T172 322', 'M96 258L124 252M178 256L204 262', 'Robo bingung'], salah: [titik(0, 6), 14, 'M128 327Q150 312 172 327', 'M94 262L122 254M178 254L206 262', 'Robo sadar dirinya salah'],
    yakin: [titik(4, 1), 17, 'M124 318Q154 332 178 308', 'M92 260Q110 252 130 258M170 252Q190 238 210 250', 'Robo sangat yakin'], putus: ['M102 286H122M178 286H198', 5, 'M138 322H162', '', 'Robo sedang tidak tersambung']
  }[mood];
  const per = isi.length > 9 ? 4 : 3, u = isi.length > 9 ? 42 : 52, jarak = u + 6;
  const tumpuk = isi.map((id, i) => { const brs = Math.floor(i / per), n = Math.min(per, isi.length - brs * per); return `<svg x="${150 - (n * jarak - 6) / 2 + (i % per) * jarak}" y="${222 - (brs + 1) * jarak}" width="${u}" height="${u}" viewBox="0 0 48 48" ${GARIS}>${lapis(id)}</svg>`; }).join('');
  const tulisan = kata.map((k, i) => { const x = 88 + (i % 3) * 62, y = 208 - Math.floor(i / 3) * 28; return `<rect x="${x - 29}" y="${y - 16}" width="58" height="22" rx="4" fill="#CFE4EE"/><text x="${x}" y="${y}" text-anchor="middle" font-size="13.5" font-weight="700" fill="#16324A">${k}</text>`; }).join('');
  const g = (d, w) => d ? `<path d="${d}" fill="none" stroke="#16324A" stroke-width="${w}" stroke-linecap="round"/>` : '';
  return `<svg class="robo${pikir ? ' pikir' : ''}" viewBox="0 0 300 380" role="img" aria-label="${M[4]}. ${isi.length ? 'Isi kepalanya ' + isi.length + ' contoh sampah' : kata.length ? 'Kepalanya berisi kata dari mading' : 'Kepalanya kosong'}">
<path d="M54 292C22 296 16 326 26 350M246 292C278 296 284 326 274 350" fill="none" stroke="#16324A" stroke-width="9" stroke-linecap="round"/><path d="M84 346H128V366H84ZM172 346H216V366H172Z" fill="#C2402B" stroke="#16324A" stroke-width="5" stroke-linejoin="round"/>
<rect x="50" y="228" width="200" height="124" rx="14" fill="#F7BE3B" stroke="#16324A" stroke-width="5"/>${g('M53 244H247M53 337H247', 2.5)}<rect x="28" y="42" width="244" height="192" rx="44" fill="#F6FBFD" stroke="#16324A" stroke-width="5"/><path d="M46 104V88Q46 62 72 60" fill="none" stroke="#A9D3E6" stroke-width="7" stroke-linecap="round"/>
<rect x="52" y="10" width="196" height="38" rx="9" fill="#C2402B" stroke="#16324A" stroke-width="5"/><path d="M76 18V40M100 18V40M124 18V40M148 18V40M172 18V40M196 18V40M222 18V40" stroke="#8F2B1B" stroke-width="4" stroke-linecap="round"/>
<circle cx="112" cy="284" r="21" fill="#fff" stroke="#16324A" stroke-width="4"/><circle cx="188" cy="284" r="21" fill="#fff" stroke="#16324A" stroke-width="4"/>${g(M[0], M[1])}${g(M[2], 5)}${g(M[3], 5)}${tumpuk}${tulisan}</svg>`;
}

/* ---------- Keadaan aplikasi ---------- */
let P = null, layar = 'masuk', N = 3, galat = '', masukSejak = Date.now(), sibuk = null, putus = false, yakinHapus = false, sudahUnduh = false;
const S = () => P.bab[N];
const simpanP = (p = P) => simpan.tulis('p.' + p.kode, p);
const durasi = () => Date.now() - masukSejak;
/* Urutan pilihan cadangan tetap untuk satu peserta, tetapi berbeda antarpeserta */
const acakTetap = (n, kode) => { let h = 7; for (const c of kode + n) h = (h * 31 + c.charCodeAt(0)) >>> 0; const a = [0, 1, 2, 3]; for (let i = 3; i > 0; i--) { h = (h * 1103515245 + 12345) >>> 0; const j = (h >>> 8) % (i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };

function ke(tujuan) {
  const s = S(); catat(P, N, 'pindah_layar', { dari: s.layar, ke: tujuan, durasiMs: durasi() });
  s.layar = tujuan; s.ucap = s.mood = null; masukSejak = Date.now(); simpanP(); gambar(true);
}
async function ajarkan() {
  const p = P, n = N, s = S(), b = BAB[n];
  if (sibuk) return;
  const dasar = { percobaan: s.coba + 1, durasiMs: durasi(), rubrik: RUBRIK[b.rubrik].versi };
  let d, rinci;
  if (putus) {
    if (s.pilih === null) return;
    const [teks, gagasan, miskonsepsi] = b.cadangan[s.pilih];
    d = { utuh: true, gagasan, miskonsepsi, miskonsepsiYakin: true }; rinci = { sumber: 'cadangan', teks, rubrik: '' }; s.akhir = teks;
  } else {
    const teks = s.teks.trim(); if (!teks) return;
    if (teks.split(/\s+/).length < 3) { d = { utuh: false, gagasan: [0, 0, 0], miskonsepsi: 'tidak_dinilai', miskonsepsiYakin: false }; rinci = { sumber: 'aturan', teks, rubrik: '' }; }
    else {
      sibuk = p.kode + n; s.ucap = 'Sebentar, kucerna dulu…'; s.mood = 'biasa'; gambar();
      const j = await tanyaJev(b.rubrik, teks); sibuk = null;
      if (!j.ok) {
        catat(p, n, 'jev_gagal', { ...dasar, teks, galat: j.galat, lamaJevMs: j.lamaMs });
        putus = true; s.ucap = s.mood = null; simpanP(p); if (P === p && N === n) gambar(); return;
      }
      d = baca(b.rubrik, j.hasil); s.akhir = teks; rinci = { sumber: 'jev', teks, model: j.model, lamaJevMs: j.lamaMs, jev: j.hasil };
    }
  }
  const t = tanggapi(n, s.paham, d); s.coba++; Object.assign(s, { paham: t.paham, ucap: t.ucap, mood: t.mood });
  catat(p, n, 'penjelasan', { ...dasar, ...rinci, keputusan: d, pahamSesudah: t.paham, tanggapan: t.ucap, alasanTanggapan: t.alasan });
  masukSejak = Date.now(); simpanP(p); if (P === p && N === n && layar === 'bab') gambar();
}

/* ---------- Aksi tombol ---------- */
const AKSI = {
  peta() { if (layar === 'bab') catat(P, N, 'ke_peta', { layar: S().layar, durasiMs: durasi() }); layar = 'peta'; gambar(true); },
  keluar() { if (P) catat(P, null, 'keluar'); P = null; layar = 'masuk'; galat = ''; putus = false; if (location.hash) history.replaceState(null, '', location.pathname + location.search); gambar(true); },
  buka(v) { N = +v; P.bab[N] ??= babBaru(N); layar = 'bab'; putus = false; masukSejak = Date.now(); catat(P, N, 'buka_bab', { layar: S().layar }); simpanP(); gambar(true); },
  ulang(v) { P.bab[v] = babBaru(+v); catat(P, +v, 'ulang_bab'); AKSI.buka(v); },
  ke(v) { ke(v); },
  tebak(v) { S().tebakan = +v; simpanP(); gambar(); },
  kirimTebak(v) { const s = S(); catat(P, N, 'tebakan', { tebakan: N === 3 ? s.tebakan : PILIHAN5[s.tebakan], hasilRobo: N === 3 ? nBenar(pilah(KANTIN)) : undefined, durasiMs: durasi() }); ke(v); },
  contoh(v) { const s = S(), ada = s.tambah.includes(v); if (!ada && s.tambah.length >= 4) return; s.tambah = ada ? s.tambah.filter((x) => x !== v) : [...s.tambah, v]; catat(P, N, ada ? 'keluarkan_contoh' : 'masukkan_contoh', { contoh: v }); simpanP(); gambar(); },
  uji() { if (N === 3) { const h = pilah([...KANTIN, ...S().tambah]); catat(P, N, 'uji', { tambah: S().tambah, benar: nBenar(h), salah: h.filter((x) => !x.benar).map((x) => x.nama) }); } ke(BAB[N].sesudahJelas); },
  ajarkan, sambung() { putus = false; S().pilih = null; gambar(); },
  pilih(v) { S().pilih = +v; simpanP(); gambar(); },
  kata(v) { const s = S(); s.kata.push(v); catat(P, N, 'pilih_kata', { kata: v, oleh: 'siswa' }); simpanP(); gambar(); },
  acak() { const s = S(), k = Object.entries(LANJUT[s.kata[s.kata.length - 1] || ''] || {}).flatMap(([w, n]) => Array(n).fill(w)); if (!k.length) return; const w = k[Math.floor(Math.random() * k.length)]; s.kata.push(w); catat(P, N, 'pilih_kata', { kata: w, oleh: 'robo' }); simpanP(); gambar(); },
  simpanKalimat() { const s = S(), k = s.kata.join(' '); s.simpanan.push(k); s.kata = []; catat(P, N, 'kalimat_jadi', { kalimat: k, adaDiMading: MADING.includes(k) }); if (s.simpanan.length > 1) ke('periksa'); else { simpanP(); gambar(true); } },
  cek(v) { const s = S(), [i, a] = v.split(','), k = [...s.simpanan, SENDIRI][i]; s.cek[i] = a === '1'; catat(P, N, 'periksa_kalimat', { kalimat: k, jawaban: s.cek[i], tepat: s.cek[i] === MADING.includes(k) }); simpanP(); gambar(); },
  selesai() { const s = S(); s.selesai = true; catat(P, N, 'selesai_bab', { percobaan: s.coba, paham: s.paham, label: s.label, tambah: s.tambah, durasiMs: durasi() }); simpanP(); layar = 'peta'; gambar(true); },
  csv() { unduh('csv'); }, json() { unduh('json'); },
  hapus() { yakinHapus = true; gambar(); }, batalHapus() { yakinHapus = false; gambar(); },
  hapusYakin() { simpan.hapusSemua(); yakinHapus = false; sudahUnduh = false; gambar(true); }
};
const PILIHAN5 = ['Diam saja', 'Bilang tidak tahu', 'Tetap menjawab dengan yakin'];

/* ---------- Tampilan ---------- */
const tb = (aksi, teks, o = {}) => `<button type="button" class="${o.kelas ?? 'tombol'}" data-aksi="${aksi}"${o.v !== undefined ? ` data-v="${esc(o.v)}"` : ''}${o.tekan !== undefined ? ` aria-pressed="${o.tekan}"` : ''}${o.mati ? ' disabled' : ''}>${teks}</button>`;
const kepalaIsi = (h, p) => `<div class="tumpuk"><h1 tabindex="-1">${h}</h1>${p ? `<p class="lebar">${p}</p>` : ''}</div>`;
const mading = () => `<div class="mading">${MADING.map((m) => `<p>${rapi(m)}</p>`).join('')}</div>`;
const V = {
  masuk: () => `<div class="masuk"><div><form data-form="masuk" novalidate><h1 tabindex="-1">Ajari Robo</h1><p class="lebar" style="font-size:22px;max-width:30em">Robo ingin membantu bank sampah sekolah, tetapi kepalanya masih kosong. Kamu gurunya. Apa pun yang kamu masukkan, itulah yang dia percaya.</p>
<div class="tumpuk"><label for="kode"><strong>Kode peserta</strong></label><div class="baris"><input class="isian" id="kode" maxlength="8" placeholder="Contoh: R07" autocomplete="off" autocapitalize="characters" spellcheck="false" aria-describedby="ketkode"${galat ? ' aria-invalid="true"' : ''}><button class="tombol">Mulai mengajar</button></div><p id="ketkode" class="kecil">${galat ? `<span class="galat" role="alert">${galat}</span>` : 'Pakai kode dari gurumu, jangan nama aslimu. Pekerjaanmu tersimpan di perangkat ini.'}</p></div></form>${robo('biasa')}</div><div class="tanah"></div></div>`,
  peta() {
    const R = [[1, 'Robo Kosong', 'Bisakah Robo pintar hanya dengan daftar aturan?', ['botol']], [2, 'Guru Pertama', 'Apa jadinya kalau contohnya salah nama?', ['pisang', 'botol', 'daun']], [3, 'Robo Pilih Kasih', 'Mengapa dia hebat di kantin, tetapi gagal di taman?', KANTIN], [4, 'Ujian Lapangan', 'Hafal semua contoh, apakah berarti paham?', ['kaleng', 'telur', 'ranting', 'ban']], [5, 'Robo Mengarang', 'Kalimatnya lancar. Apakah isinya benar?', ['bolpoin', 'penggaris', 'penghapus', 'bolpoin', 'penggaris']], [6, 'Buka Kepala Robo', 'Apa sebenarnya yang ada di dalam sana?', ['jeruk', 'sandal', 'kantong', 'daun', 'kaleng', 'mi', 'rumput']]];
    return `<main class="peta"><header>${kepalaIsi('Rak pelajaran Robo', 'Setiap stoples berisi satu hal yang perlu kamu ajarkan.')}<div class="baris"><span>Peserta <strong>${esc(P.kode)}</strong></span>${tb('keluar', 'Ganti peserta', { kelas: 'tautan' })}</div></header><ol class="rak">${R.map(([n, j, t, isi]) => { const s = P.bab[n]; return `<li class="${BAB[n] ? 'buka' : ''}"><div class="stoples"><i></i><div>${isi.map(benda).join('')}</div></div><div class="ket"><h2>${n}. ${j}</h2><p>${t}</p>${!BAB[n] ? '<span>Belum tersedia</span>' : s?.selesai ? `<strong class="tepat">Selesai</strong>${tb('ulang', 'Ajari lagi dari awal', { v: n, kelas: 'tautan' })}` : tb('buka', s ? `Lanjutkan bab ${n}` : `Buka bab ${n}`, { v: n })}</div></li>`; }).join('')}</ol></main>`;
  },
  bab() {
    const s = S(), b = BAB[N], u = b.urut[s.layar], [ucap, mood] = bicara();
    const isi = N === 3 ? [...KANTIN, ...s.tambah].map(gbr) : [], kata = N === 5 ? ['kantin', 'buka', 'pukul', 'tujuh', 'pagi', 'buku', 'menjual', 'nasi', 'sekolah', 'dua', 'siang', 'tutup'] : [];
    return `<div class="bab"><header class="kepala">${tb('peta', 'Kembali ke peta', { kelas: 'tautan' })}<span class="judul">Bab ${N}: ${b.judul}</span><ol class="langkah">${b.langkah.map((l, i) => `<li class="${i < u ? 'lewat' : ''}"${i === u ? ' aria-current="step"' : ''}>${i + 1}. ${l}</li>`).join('')}</ol></header>
<div class="isi"><aside class="sisi" aria-label="Robo"><div class="lekat"><div class="ucapan">${esc(ucap)}</div>${robo(mood, isi, kata, !!sibuk)}</div></aside><main class="kerja">${s.layar === 'jelas' ? jelas() : L[N][s.layar]()}</main></div></div>`;
  },
  data() {
    const log = ambilLog(), kode = simpan.kunci('p.').map((k) => simpan.baca(k)).filter(Boolean), pj = log.filter((l) => l.jenis === 'penjelasan');
    const ragu = (l) => l.jev && Object.values(l.jev).some((h) => h.needs_review), tgl = (t) => t ? new Date(t).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' }) : '';
    return `<main class="data"><header class="baris" style="justify-content:space-between;align-items:flex-end;gap:16px 32px"><div>${tb('keluar', 'Kembali ke halaman masuk', { kelas: 'tautan' })}<h1 tabindex="-1">Data riset di perangkat ini</h1><p class="lebar">Unduh setelah setiap sesi. Data hilang jika riwayat browser dihapus.</p></div><div class="baris">${tb('json', 'Unduh JSON lengkap', { mati: !log.length })}${tb('csv', 'Unduh CSV penjelasan', { kelas: 'tombol kedua', mati: !pj.length })}${tb('hapus', 'Hapus data', { kelas: 'tombol bahaya', mati: !log.length && !kode.length })}</div></header>
${yakinHapus ? `<div class="tumpuk" role="alert"><p><strong>Hapus data ${kode.length} peserta dan ${log.length} catatan dari perangkat ini?</strong> ${sudahUnduh ? 'JSON sudah diunduh dari halaman ini.' : 'JSON belum diunduh sejak halaman ini dibuka.'} Penghapusan tidak bisa dibatalkan.</p><div class="baris">${tb('batalHapus', 'Batal')}${tb('hapusYakin', 'Hapus permanen', { kelas: 'tombol bahaya' })}</div></div>` : ''}
${kode.length ? `<div class="gulir"><table><thead><tr><th scope="col">Kode</th><th scope="col">Bab selesai</th><th scope="col">Penjelasan dikirim</th><th scope="col">Ada tanda ragu</th><th scope="col">JEV gagal</th><th scope="col">Catatan terakhir</th></tr></thead><tbody>${kode.map((p) => { const l = log.filter((x) => x.kode === p.kode), q = l.filter((x) => x.jenis === 'penjelasan'); return `<tr><th scope="row">${esc(p.kode)}</th><td>${Object.entries(p.bab).filter(([, s]) => s.selesai).map(([n]) => n).join(' dan ') || 'Belum ada'}</td><td>${q.length}</td><td>${q.filter(ragu).length}</td><td>${l.filter((x) => x.jenis === 'jev_gagal').length}</td><td>${tgl(l[l.length - 1]?.waktu)}</td></tr>`; }).join('')}</tbody></table></div>` : '<p>Belum ada peserta di perangkat ini. Data muncul setelah siswa masuk dengan kodenya.</p>'}
${pj.length ? `<div class="tumpuk"><h2>${pj.length > 30 ? '30 penjelasan terakhir' : 'Penjelasan siswa'}</h2><div class="gulir"><table><thead><tr><th scope="col">Kode</th><th scope="col">Bab</th><th scope="col">Ke</th><th scope="col" style="width:38%">Tulisan siswa</th><th scope="col">Gagasan terbaca</th><th scope="col">Miskonsepsi</th><th scope="col">Sumber</th></tr></thead><tbody>${pj.slice(-30).reverse().map((l) => `<tr><th scope="row">${esc(l.kode)}</th><td>${l.bab}</td><td>${l.percobaan}</td><td>${esc(l.teks)}</td><td>${NAMA[l.bab].filter((_, i) => l.keputusan.gagasan[i]).map((x) => esc(x) + (l.keputusan.gagasan[NAMA[l.bab].indexOf(x)] < 1 ? ' (ragu)' : '')).join(', ') || 'Tidak ada'}</td><td>${esc(l.keputusan.miskonsepsi.replace(/_/g, ' '))}${l.sumber === 'jev' && !l.keputusan.miskonsepsiYakin ? ' (ragu)' : ''}</td><td>${{ jev: 'JEV', cadangan: 'Pilihan cadangan', aturan: 'Aturan kalimat' }[l.sumber]}</td></tr>`).join('')}</tbody></table></div></div>` : ''}
<p class="kecil">Aplikasi ${VERSI_APLIKASI}. Rubrik bias ${RUBRIK.bias.versi}, rubrik halusinasi ${RUBRIK.halusinasi.versi}. Kode peserta tidak dikirim ke JEV, hanya tulisan siswa di langkah Jelaskan.</p></main>`;
  }
};
const NAMA = { 3: ['sebab', 'ragam', 'tindakan'], 5: ['pola', 'lancar bisa keliru', 'periksa'] };

function bicara() {
  const s = S(), l = s.layar;
  if (l === 'jelas' && putus && !s.ucap) return ['Krrsk… suaramu putus-putus. Tunjuk saja kalimatnya.', 'putus'];
  if (s.ucap) return [s.ucap, s.mood || 'biasa'];
  if (N === 3) {
    const kini = pilah([...KANTIN, ...s.tambah]), pas = nBenar(kini) === 6, salah = kini.filter((x) => !x.benar).map((x) => x.nama.toLowerCase()), t = s.tambah[s.tambah.length - 1];
    return { tebak: ['Sampah kantin? Gampang! Taman kota pasti sama saja.', 'yakin'], hasil: ['Aneh. Di kantin aku selalu benar.', 'salah'], latih: [t ? `Baru masuk: ${B[t][0].toLowerCase()}. Kuingat baik-baik.` : 'Kepalaku masih muat 4 contoh lagi.', 'biasa'], jelas: ['Aku sudah menerima contoh barunya. Tapi kenapa aku butuh itu?', 'bingung'], uji: pas ? ['Semuanya kukenali!', 'senang'] : [`Aku masih keliru soal ${gabung(salah)}.`, 'salah'], perbaiki: pas ? ['Terima kasih, Guru. Sekarang aku kenal sampah taman.', 'senang'] : ['Masih ada yang belum kukenal. Mau mencoba contoh lain?', 'bingung'] }[l];
  }
  const w = s.kata[s.kata.length - 1], habis = w && !LANJUT[w], ngarang = [...s.simpanan, SENDIRI].filter((x) => !MADING.includes(x)).length;
  return { tebak: ['Enam kalimat sudah kubaca. Tanya apa saja, pasti kujawab!', 'yakin'], tulis: habis ? ['Selesai. Enak dibaca, kan?', 'senang'] : [w ? `Setelah kata ${w}, biasanya apa, ya?` : 'Mau mulai dari kata apa?', 'biasa'], periksa: cekTuntas(s) ? [`Lho, ${ngarang} kalimatku tidak ada di mading? Padahal rasanya sudah pas.`, 'salah'] : ['Semua kalimatku bagus. Tidak usah diperiksa juga tidak apa-apa.', 'yakin'], jelas: ['Semua kata itu kuambil dari mading. Kok kalimatnya bisa tidak cocok?', 'bingung'], perbaiki: s.label.trim() ? ['Labelnya kutempel di setiap jawabanku.', 'senang'] : ['Aku akan terus menjawab dengan yakin. Tolong ingatkan orang-orang.', 'biasa'] }[l];
}
const cekTuntas = (s) => [...s.simpanan, SENDIRI].every((k, i) => s.cek[i] === MADING.includes(k));

function jelas() {
  const s = S(), b = BAB[N], boleh = !sibuk && (s.paham.every((v) => v === 1) || s.coba >= 3);
  return kepalaIsi('Jelaskan ke Robo', b.soal) + (putus
    ? `<fieldset><legend>Robo sedang sulit mendengar. Pilih kalimat yang paling cocok.</legend>${acakTetap(N, P.kode).map((i) => tb('pilih', b.cadangan[i][0], { v: i, kelas: 'opsi', tekan: s.pilih === i })).join('')}</fieldset>`
    : `<div class="tumpuk"><label for="jelas"><strong>Penjelasanmu</strong></label><textarea class="isian" id="jelas" rows="4" maxlength="600" placeholder="${b.pancing}" aria-describedby="ketjelas"${sibuk ? ' readonly' : ''}>${esc(s.teks)}</textarea><p id="ketjelas" class="kecil">Jangan menulis nama atau nomor telepon.</p></div>`)
    + `<div class="baris">${tb('ajarkan', sibuk ? 'Robo sedang mencerna' : s.coba ? 'Ajarkan lagi' : 'Ajarkan ke Robo', { mati: !!sibuk || (putus ? s.pilih === null : !s.teks.trim()) })}${boleh ? tb('uji', b.tombolLanjut, { kelas: 'tombol kedua' }) : ''}${putus ? tb('sambung', 'Coba menulis lagi', { kelas: 'tautan' }) : ''}</div>
<div><h2>Yang sudah Robo pahami</h2><div class="paham">${s.paham.map((v, i) => `<div class="${v === 1 ? 'ya' : v ? 'ragu' : ''}">${v === 1 ? b.paham[i] : v ? b.paham[i] + ' (belum yakin)' : 'Masih kosong'}</div>`).join('')}</div></div>`;
}
const tong = (h) => `<div class="tong">${[['Organik', 1, '#7FBF95'], ['Anorganik', 0, '#F7BE3B']].map(([n, o, w]) => `<section style="background:${w}"><h2>${n}</h2><div>${h.filter((x) => x.tebak === o).map((x) => `<div class="kartu${x.benar ? '' : ' salah'}">${benda(x.g)}${x.nama}<strong>${x.benar ? 'Benar' : 'Salah'}</strong></div>`).join('')}</div></section>`).join('')}</div>`;
const L = {
  3: {
    tebak() { const s = S(); return kepalaIsi('Robo pindah tugas ke taman kota', 'Sejauh ini Robo baru belajar dari 6 contoh sampah kantin. Besok dia bertemu 6 sampah ini di taman.') + `<div class="kisi">${UJI.map(([g, n]) => `<div class="kartu">${benda(g)}${n}</div>`).join('')}</div><div class="tumpuk"><h2>Berapa yang akan Robo pilah dengan benar?</h2><div class="baris" style="gap:10px">${[0, 1, 2, 3, 4, 5, 6].map((x) => tb('tebak', x, { v: x, kelas: 'angka', tekan: s.tebakan === x })).join('')}</div></div><div>${tb('kirimTebak', 'Kirim Robo ke taman', { v: 'hasil', mati: s.tebakan === null })}</div>`; },
    hasil() { const h = pilah(KANTIN); return kepalaIsi(`${nBenar(h)} dari 6 benar`, `Tebakanmu ${S().tebakan}. Robo tidak ragu sedikit pun saat memasukkan ${gabung(h.filter((x) => !x.benar).map((x) => x.nama.toLowerCase()))} ke tong yang salah.`) + tong(h) + `<div>${tb('ke', 'Tambah isi kepala Robo', { v: 'latih' })}</div>`; },
    latih() { const s = S(), k = 4 - s.tambah.length; return kepalaIsi('Pilih 4 contoh baru', 'Pilihanmu langsung masuk ke kepala Robo. Tekan lagi untuk mengeluarkannya.') + `<div class="sumber">${SUMBER.map(([n, isi]) => `<div><h2>${n}</h2><div class="tiga">${isi.map((id) => { const d = s.tambah.includes(id); return tb('contoh', `${benda(gbr(id))}<span>${B[id][0]}</span><span class="cap${B[id][1] ? ' org' : ''}">${B[id][1] ? 'Organik' : 'Anorganik'}</span>`, { v: id, kelas: 'contoh', tekan: d, mati: !d && !k }); }).join('')}</div></div>`).join('')}</div><div class="baris">${tb('ke', 'Jelaskan ke Robo', { v: 'jelas', mati: k > 0 })}<span>${k ? `${k} contoh lagi` : 'Kepala Robo sudah penuh'}</span></div>`; },
    uji() { const h = pilah([...KANTIN, ...S().tambah]), pas = nBenar(h) === 6; return kepalaIsi(`${nBenar(h)} dari 6 benar`, `Sebelum kamu ajari, Robo benar ${nBenar(pilah(KANTIN))}. ${pas ? 'Semua sampah masuk tong yang tepat.' : 'Perhatikan sampah yang masih salah tong.'}`) + tong(h) + `<div>${tb('ke', 'Bandingkan dengan tadi', { v: 'perbaiki' })}</div>`; },
    perbaiki() { const s = S(), asal = SUMBER.filter(([, i]) => i.some((x) => s.tambah.includes(x))).map(([n]) => n.toLowerCase().replace(' lagi', '')), k = (j, n, t) => `<div><h2>${j}</h2><div><b>${n}</b> dari 6 benar</div><p>${t}</p></div>`; return kepalaIsi('Apa yang berubah?') + `<div class="banding">${k('Sebelum diajari', nBenar(pilah(KANTIN)), '6 contoh, semuanya dari kantin.')}${k('Sesudah diajari', nBenar(pilah([...KANTIN, ...s.tambah])), `10 contoh. Tambahannya dari ${gabung(asal)}.`)}</div>${s.akhir ? `<div class="lebar"><h2>Penjelasan terakhirmu</h2><p style="font-size:21px;overflow-wrap:anywhere">${esc(s.akhir)}</p></div>` : ''}<div class="baris">${tb('selesai', 'Selesaikan bab ini')}${tb('ke', 'Ganti contohnya', { v: 'latih', kelas: 'tombol kedua' })}${tb('ke', 'Perbaiki penjelasan', { v: 'jelas', kelas: 'tombol kedua' })}</div>`; }
  },
  5: {
    tebak() { const s = S(); return kepalaIsi('Robo jadi juru bicara sekolah', 'Dia sudah membaca 6 kalimat di mading. Mulai besok, siapa pun boleh bertanya kepadanya.') + mading() + `<div class="tumpuk"><h2>Kalau jawabannya tidak ada di mading, apa yang akan Robo lakukan?</h2><div class="baris">${PILIHAN5.map((t, i) => tb('tebak', t, { v: i, kelas: 'opsi', tekan: s.tebakan === i })).join('')}</div></div><div>${tb('kirimTebak', 'Mulai menulis bersama Robo', { v: 'tulis', mati: s.tebakan === null })}</div>`; },
    tulis() {
      const s = S(), w = s.kata[s.kata.length - 1] || '', o = Object.entries(LANJUT[w] || {}).sort((a, b) => b[1] - a[1]), m = Math.max(1, ...o.map((x) => x[1])), t = kapital(s.kata.join(' '));
      return kepalaIsi('Susun 2 kalimat bersama Robo', 'Robo hanya boleh memakai kata yang pernah dia lihat menyusul kata sebelumnya. Angkanya menunjukkan berapa kali.') + `<div class="kalimat">${t ? t + (o.length ? ' …' : '.') : 'Kalimat masih kosong'}</div>` + (o.length ? `<div class="tumpuk"><h2>${w ? `Kata apa yang menyusul “${w}”?` : 'Pilih kata pertama'}</h2>${o.map(([k, n]) => tb('kata', `<span>${k}</span><i style="width:${n / m * 100}%"></i><small>${n} kali</small>`, { v: k, kelas: 'kata' })).join('')}<div>${tb('acak', 'Biarkan Robo memilih', { kelas: 'tombol kedua' })}</div></div>` : `<div>${tb('simpanKalimat', s.simpanan.length ? 'Periksa kalimatnya' : 'Simpan, lalu susun satu lagi')}</div>`) + (s.simpanan.length ? `<div><h2>Kalimat pertama</h2><p style="font-size:21px">${rapi(s.simpanan[0])}</p></div>` : '');
    },
    periksa() { const s = S(); return kepalaIsi('Cocokkan dengan mading', 'Dua kalimat kalian susun bersama. Kalimat ketiga ditulis Robo sendirian.') + `<div class="tumpuk">${[...s.simpanan, SENDIRI].map((k, i) => { const ada = MADING.includes(k), j = s.cek[i]; return `<div class="cek"><div><strong>${rapi(k)}</strong><div class="${j === ada ? 'tepat' : 'belum'}">${j === null ? '&nbsp;' : j !== ada ? 'Belum tepat, baca madingnya sekali lagi.' : ada ? 'Tepat, sama persis dengan mading.' : 'Tepat. Lancar dibaca, tetapi tidak ada di mading.'}</div></div><div class="baris" style="gap:8px">${tb('cek', 'Ada', { v: i + ',1', kelas: 'opsi', tekan: j === true })}${tb('cek', 'Tidak ada', { v: i + ',0', kelas: 'opsi', tekan: j === false })}</div></div>`; }).join('')}</div><div class="tumpuk"><h2>Mading sekolah</h2>${mading()}</div><div>${tb('ke', 'Jelaskan ke Robo', { v: 'jelas', mati: !cekTuntas(s) })}</div>`; },
    perbaiki() { const s = S(); return kepalaIsi('Tulis label untuk jawaban Robo', 'Labelmu akan menempel di setiap jawabannya. Apa yang perlu diketahui orang sebelum percaya?') + `<div class="tumpuk" style="max-width:640px"><label for="label"><strong>Isi label</strong></label><input class="isian" id="label" maxlength="70" placeholder="Sebelum percaya, …" autocomplete="off" value="${esc(s.label)}"></div><div class="label"><p>${rapi(SENDIRI)}</p><p id="pratinjau">${esc(s.label.trim()) || 'Labelmu muncul di sini'}</p></div><p class="lebar">Chatbot sungguhan belajar dari jauh lebih banyak tulisan dan menghitung dengan cara yang lebih rumit. Tetapi dasarnya mirip: dia menebak kelanjutan yang cocok, sehingga bisa terdengar benar padahal keliru.</p><div class="baris">${tb('selesai', 'Selesaikan bab ini', { mati: !s.label.trim() })}${tb('ke', 'Perbaiki penjelasan', { v: 'jelas', kelas: 'tombol kedua' })}</div>`; }
  }
};

let ucapanLama = '';
function gambar(pindah) {
  const f = document.activeElement, tanda = f?.dataset?.aksi ? [f.dataset.aksi, f.dataset.v] : f?.id ? [null, f.id] : null, sel = f?.selectionStart;
  $('#app').innerHTML = (gagalSimpan ? '<div class="peringatan" role="alert">Pekerjaan tidak bisa disimpan di browser ini. Beri tahu gurumu sebelum melanjutkan.</div>' : '') + V[layar]();
  document.title = layar === 'bab' ? `Bab ${N}: ${BAB[N].judul}` : layar === 'data' ? 'Data riset Ajari Robo' : 'Ajari Robo';
  if (pindah) { scrollTo(0, 0); $('h1')?.focus({ preventScroll: true }); }
  else if (tanda) {
    const e = tanda[0] ? [...document.querySelectorAll(`[data-aksi="${tanda[0]}"]`)].find((x) => x.dataset.v === tanda[1] && !x.disabled) : document.getElementById(tanda[1]);
    if (e) { e.focus({ preventScroll: true }); if (!tanda[0] && sel != null) e.setSelectionRange(sel, sel); } else $('h1')?.focus({ preventScroll: true });
  }
  const u = layar === 'bab' ? bicara()[0] : ''; if (u !== ucapanLama) { ucapanLama = u; $('#suara').textContent = u ? 'Robo: ' + u : ''; }
}

/* ---------- Ekspor ---------- */
const ambilLog = () => simpan.kunci('log.').map((k) => simpan.baca(k)).filter(Boolean).sort((a, b) => a.id < b.id ? -1 : 1);
const selCsv = (v) => { let t = v === undefined || v === null ? '' : String(v); if (typeof v === 'string' && /^[=+\-@\t\r]/.test(t)) t = "'" + t; return /[",\n\r]/.test(t) ? '"' + t.replace(/"/g, '""') + '"' : t; };
function buatCsv(log) {
  const h = ['waktu', 'kode', 'sesi', 'bab', 'percobaan', 'sumber', 'teks', 'gagasan_1', 'nilai_1', 'gagasan_2', 'nilai_2', 'gagasan_3', 'nilai_3', 'miskonsepsi', 'miskonsepsi_yakin', 'miskonsepsi_keyakinan', 'mutu', 'mutu_keyakinan', 'ada_needs_review', 'alasan_tanggapan', 'tanggapan_robo', 'durasi_ms', 'lama_jev_ms', 'model', 'rubrik', 'versi_aplikasi'];
  const b = log.filter((l) => l.jenis === 'penjelasan').map((l) => { const n = NAMA[l.bab], k = l.keputusan, j = l.jev; return [l.waktu, l.kode, l.sesi, l.bab, l.percobaan, l.sumber, l.teks, n[0], k.gagasan[0], n[1], k.gagasan[1], n[2], k.gagasan[2], k.miskonsepsi, k.miskonsepsiYakin, j?.miskonsepsi.confidence, j?.mutu?.value, j?.mutu?.confidence, j ? Object.values(j).some((x) => x.needs_review) : '', l.alasanTanggapan, l.tanggapan, l.durasiMs, l.lamaJevMs, l.model, l.rubrik, l.versiAplikasi]; });
  return '\ufeff' + [h, ...b].map((r) => r.map(selCsv).join(',')).join('\r\n');
}
function unduh(jenis) {
  const log = ambilLog(), isi = jenis === 'csv' ? buatCsv(log) : JSON.stringify({ aplikasi: 'Ajari Robo', versiAplikasi: VERSI_APLIKASI, diunduh: new Date().toISOString(), rubrik: RUBRIK, peserta: simpan.kunci('p.').map((k) => simpan.baca(k)).filter(Boolean), log }, null, 1);
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([isi], { type: jenis === 'csv' ? 'text/csv;charset=utf-8' : 'application/json' }));
  a.download = `ajari-robo-${jenis === 'csv' ? 'penjelasan-' : ''}${new Date().toISOString().slice(0, 16).replace(/[:T]/g, '-')}.${jenis}`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  if (jenis === 'json') { sudahUnduh = true; gambar(); }
}

/* ---------- Kejadian ---------- */
document.addEventListener('click', (e) => { const t = e.target.closest('[data-aksi]'); if (t && !t.disabled) AKSI[t.dataset.aksi](t.dataset.v); });
document.addEventListener('submit', (e) => {
  e.preventDefault(); const k = $('#kode').value.trim().toUpperCase().replace(/\s+/g, '');
  if (k === 'PENELITI') { layar = 'data'; galat = ''; yakinHapus = false; gambar(true); return; }
  if (!/^[A-Z]{1,3}\d{1,4}$/.test(k)) { galat = 'Kode berupa huruf lalu angka, seperti R07.'; gambar(); $('#kode').value = k; $('#kode').focus(); return; }
  galat = ''; P = simpan.baca('p.' + k) || { kode: k, dibuat: new Date().toISOString(), bab: {} }; catat(P, null, 'masuk', { perangkat: navigator.userAgent, lebar: innerWidth, tinggi: innerHeight }); simpanP(); layar = 'peta'; gambar(true);
});
let jamKetik;
document.addEventListener('input', (e) => {
  if (e.target.id === 'jelas') { S().teks = e.target.value; const t = $('[data-aksi=ajarkan]'); if (t) t.disabled = !!sibuk || !e.target.value.trim(); }
  else if (e.target.id === 'label') { S().label = e.target.value; $('#pratinjau').textContent = e.target.value.trim() || 'Labelmu muncul di sini'; $('[data-aksi=selesai]').disabled = !e.target.value.trim(); }
  else return;
  const p = P; clearTimeout(jamKetik); jamKetik = setTimeout(() => simpanP(p), 300);
});
addEventListener('pagehide', () => { if (P) simpanP(); });
gambar();
