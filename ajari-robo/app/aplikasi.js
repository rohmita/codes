'use strict';
const VERSI_APLIKASI = '1.1.0', JEV_URL = 'https://taraka.id/api/jev.php', AWALAN = 'ajariRobo.v1.';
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
  simpan.tulis('log.' + id, { id, waktu: waktu.toISOString(), kode: p.kode, sesi: SESI, bab, misi: BAB[bab]?.no ?? null, jenis, versiAplikasi: VERSI_APLIKASI, ...rinci });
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
  mi: ['Sisa mi', 1, [.3, .9, .3, 0]], sendok: ['Sendok plastik', 0, [.7, .1, .2, .6]], botol2: ['Botol lain', 0, [.9, .1, .1, .6]],
  daun: ['Daun kering', 1, [.2, 0, .9, .2]], ranting: ['Ranting', 1, [.1, 0, .1, .9]], rumput: ['Rumput', 1, [.3, .4, .8, .1]],
  telur: ['Kulit telur', 1, [.4, .2, .5, .7]], ban: ['Ban bekas', 0, [.2, .1, .2, .5]], kaleng: ['Kaleng', 0, [.9, .1, .1, 1]],
  bolpoin: ['Bolpoin', 0, [.6, 0, .1, .8]], penggaris: ['Penggaris', 0, [.5, 0, .5, .8]], penghapus: ['Penghapus', 0, [.2, 0, .1, .5]]
};
const UJI = [['daun', 'Daun jati', 1, [.2, 0, .9, .3]], ['ranting', 'Ranting patah', 1, [.1, .1, .1, .8]], ['jeruk', 'Kulit jeruk', 1, [.4, .7, .4, .3]], ['penyok', 'Botol penyok', 0, [.8, .1, .2, .4]], ['sandal', 'Sandal putus', 0, [.3, .1, .3, .6]], ['kantong', 'Kantong plastik', 0, [.6, .2, .9, 0]]];
const KANTIN = ['botol', 'pisang', 'gelas', 'nasi', 'bungkus', 'sayur'];
const SUMBER = [['Kantin', ['botol2', 'mi', 'sendok']], ['Taman', ['daun', 'ranting', 'rumput']], ['Rumah', ['telur', 'ban', 'kaleng']], ['Kelas', ['bolpoin', 'penggaris', 'penghapus']]];
const gbr = (id) => id === 'botol2' ? 'botol' : id;
/* Robo Pemilah: tetangga terdekat (1-NN) pada empat ciri */
const SIFAT = [['mengilap', 'kusam'], ['basah', 'kering'], ['tipis', 'tebal'], ['kaku', 'lentur']];
const pilah = (data) => UJI.map(([g, nama, org, f]) => {
  let min = 9, dekat = data[0];
  data.forEach((id) => { const d = Math.hypot(...B[id][2].map((v, i) => v - f[i])); if (d < min) { min = d; dekat = id; } });
  /* ciri yang paling sama antara benda ini dan kartu terdekat, untuk ditampilkan kepada siswa */
  const c = f.map((v, i) => [Math.abs(v - B[dekat][2][i]), i, v >= .5, B[dekat][2][i] >= .5]).filter((x) => x[2] === x[3]).sort((a, b) => a[0] - b[0])[0];
  return { g, nama, tebak: B[dekat][1], benar: B[dekat][1] === org, dekat, sifat: c ? SIFAT[c[1]][c[2] ? 0 : 1] : '' };
});
const nBenar = (h) => h.filter((x) => x.benar).length;
/* Robo Pencerita: bigram dari enam kalimat. Setiap jawaban memakai kata yang belum dipakai, supaya ketiganya pasti berbeda. */
const MADING = ['kantin sekolah buka pukul tujuh pagi', 'kantin menjual nasi uduk', 'perpustakaan sekolah buka pukul delapan pagi', 'perpustakaan meminjamkan buku cerita', 'koperasi sekolah tutup pukul dua siang', 'koperasi menjual buku tulis'];
const SENDIRI = 'perpustakaan sekolah buka pukul tujuh pagi', LANJUT = {};
MADING.forEach((k) => k.split(' ').forEach((x, i, w) => { const s = i ? w[i - 1] : ''; (LANJUT[s] ??= {})[x] = (LANJUT[s][x] || 0) + 1; }));
const AWAL_JAWAB = 'perpustakaan sekolah buka pukul', PENANYA = ['Rani', 'Bimo', 'Sari'], TANYA = 'Perpustakaan buka pukul berapa?';
const jawaban = (w) => { const k = AWAL_JAWAB.split(' ').concat(w); while (LANJUT[k[k.length - 1]]) k.push(Object.entries(LANJUT[k[k.length - 1]]).sort((a, b) => b[1] - a[1])[0][0]); return k.join(' '); };
const asalKata = (w) => MADING.find((m) => m.includes('pukul ' + w)).split(' ')[0];
const rapi = (t) => t ? kapital(t) + '.' : '';
const gabung = (a) => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' dan ' + a[a.length - 1];

const BAB = {
  3: {
    no: 1, judul: 'Robo memilah sampah', rubrik: 'bias', langkah: ['Beri contoh', 'Lihat hasil', 'Tambah contoh', 'Jelaskan', 'Uji lagi'], urut: { ajar: 0, tebak: 1, hasil: 1, latih: 2, jelas: 3, uji: 4, perbaiki: 4 }, sesudahJelas: 'uji', tombolLanjut: 'Uji Robo lagi di taman',
    awal: () => ({ beri: [], tebakan: null, tambah: [] }),
    soal: 'Mengapa dia salah memilah di taman, dan apa yang harus dilakukan supaya tidak terulang?', pancing: 'Robo, kamu salah karena…',
    paham: ['Kenapa tadi aku salah?', 'Contoh seperti apa yang kubutuhkan?', 'Apa yang harus dilakukan?'], // sebab, ragam, tindakan
    tanya: ['Aku masih bingung. Kenapa tadi aku salah di taman?', 'Contoh yang seperti apa yang kubutuhkan?', 'Oh, begitu. Lalu isi kepalaku harus diapakan?'],
    urutTanya: [0, 2, 1],
    ragu: ['Sepertinya aku mulai paham kenapa aku salah, tapi belum yakin. Bisa kamu perjelas?', 'Aku belum yakin contoh seperti apa yang kamu maksud. Bisa kamu sebutkan?', 'Aku belum yakin harus diapakan isi kepalaku. Bisa kamu perjelas?'],
    lengkap: 'Aku salah karena contohku dari kantin saja. Aku perlu contoh dari tempat yang berbeda-beda. Ayo uji aku!',
    mis: { jumlah_saja: 'Kalau kutambah seribu foto dari kantin yang sama, apa aku jadi kenal daun?', seperti_manusia: 'Aku tidak punya perasaan atau niat. Aku hanya melihat contoh di kepalaku. Ada penyebab lain?', pasti_benar: 'Tapi tadi daun kumasukkan ke tong yang salah. Berarti aku bisa keliru. Kenapa, ya?' },
    lepas: 'Aku belum menangkap hubungannya dengan sampah di taman. Kenapa aku salah tadi?',
    cadangan: [['Contohmu cuma dari kantin. Kamu perlu ditambah contoh dari tempat yang berbeda-beda.', [1, 1, 1], 'tidak_ada'], ['Jumlah contohmu kurang banyak. Yang penting ditambah terus.', [0, 0, 1], 'jumlah_saja'], ['Kamu tidak suka sampah taman.', [0, 0, 0], 'seperti_manusia'], ['Contohmu cuma dari kantin.', [1, 0, 0], 'tidak_ada']]
  },
  5: {
    no: 2, judul: 'Robo menjawab pertanyaan', rubrik: 'halusinasi', langkah: ['Beri bacaan', 'Tanya Robo', 'Periksa', 'Jelaskan', 'Beri peringatan'], urut: { ajar: 0, tanya: 1, periksa: 2, jelas: 3, perbaiki: 4 }, sesudahJelas: 'perbaiki', tombolLanjut: 'Lanjut: tulis peringatan',
    awal: () => ({ beri: [], tebakan: null, jawab: [], cek: [null, null, null], label: '' }),
    soal: 'Mengapa jawabannya lancar tetapi bisa salah, dan apa yang sebaiknya dilakukan orang yang membacanya?', pancing: 'Robo, kalimatmu bisa keliru karena…',
    paham: ['Bagaimana caraku menyusun jawaban?', 'Kenapa jawaban yang lancar bisa salah?', 'Pembaca harus bagaimana?'],
    tanya: ['Aku masih bingung. Bagaimana sebenarnya caraku menyusun kalimat?', 'Kalimatku kan enak dibaca. Kenapa bisa keliru?', 'Lalu orang yang membaca jawabanku sebaiknya bagaimana?'],
    urutTanya: [0, 1, 2],
    ragu: ['Aku belum yakin menangkap caraku menyusun kalimat. Bisa kamu perjelas?', 'Aku belum yakin kenapa kalimat yang lancar bisa keliru. Bisa kamu perjelas?', 'Aku belum yakin apa yang harus dilakukan pembaca. Bisa kamu perjelas?'],
    lengkap: 'Aku menebak kata berikutnya, jadi kalimatku bisa terdengar benar padahal keliru. Orang perlu memeriksanya dulu.',
    mis: { seperti_manusia: 'Aku tidak punya niat menipu. Aku bahkan tidak tahu kalimat itu keliru. Ada penyebab lain?', pasti_benar: 'Tapi jawabanku tadi tidak cocok dengan mading. Kenapa bisa begitu, ya?', rusak_saja: 'Aku tidak rusak. Tadi aku bekerja persis seperti biasanya. Ada penyebab lain?' },
    lepas: 'Aku belum menangkap hubungannya dengan kalimatku tadi. Kenapa isinya bisa tidak cocok?',
    cadangan: [['Kamu menebak kata berikutnya, jadi kalimat yang lancar bisa keliru. Pembaca perlu memeriksanya.', [1, 1, 1], 'tidak_ada'], ['Kamu sengaja berbohong supaya orang tertipu.', [0, 0, 0], 'seperti_manusia'], ['Kamu rusak atau terkena virus.', [0, 0, 0], 'rusak_saja'], ['Pembaca sebaiknya memeriksa ke sumber lain.', [0, 0, 1], 'tidak_ada']]
  }
};
const babBaru = (n) => ({ alur: 2, layar: 'ajar', teks: '', akhir: '', coba: 0, paham: [0, 0, 0], ucap: null, mood: null, pilih: null, selesai: false, ...BAB[n].awal() });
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
function robo(mood, isi = [], kata = [], pikir = false, ket = '') {
  const titik = (x, y) => `M${112 + x} ${284 + y}h.1M${188 + x} ${284 + y}h.1`;
  const M = {
    biasa: [titik(2, 2), 16, 'M130 318Q150 328 170 318', '', 'Robo menunggu'], senang: [titik(0, -2), 18, 'M122 312Q150 340 178 312', '', 'Robo senang'],
    bingung: [titik(6, -7), 14, 'M128 322Q139 312 150 322T172 322', 'M96 258L124 252M178 256L204 262', 'Robo bingung'], salah: [titik(0, 6), 14, 'M128 327Q150 312 172 327', 'M94 262L122 254M178 254L206 262', 'Robo sadar dirinya salah'],
    yakin: [titik(4, 1), 17, 'M124 318Q154 332 178 308', 'M92 260Q110 252 130 258M170 252Q190 238 210 250', 'Robo sangat yakin'], putus: ['M102 286H122M178 286H198', 5, 'M138 322H162', '', 'Robo sedang tidak tersambung']
  }[mood];
  const per = isi.length > 6 ? 4 : 3, u = isi.length > 6 ? 42 : 52, jarak = u + 6;
  const tumpuk = isi.map((id, i) => { const brs = Math.floor(i / per), n = Math.min(per, isi.length - brs * per); const x = 150 - (n * jarak - 6) / 2 + (i % per) * jarak, y = 226 - (brs + 1) * (u + 4); return `<rect x="${x}" y="${y}" width="${u}" height="${u}" rx="6" fill="${B[id][1] ? '#A9DDBB' : '#FBDD8E'}"/><svg x="${x + 4}" y="${y + 4}" width="${u - 8}" height="${u - 8}" viewBox="0 0 48 48" ${GARIS}>${lapis(gbr(id))}</svg>`; }).join('');
  const tulisan = kata.map((k, i) => { const x = 88 + (i % 3) * 62, y = 208 - Math.floor(i / 3) * 28; return `<rect x="${x - 29}" y="${y - 16}" width="58" height="22" rx="4" fill="#CFE4EE"/><text x="${x}" y="${y}" text-anchor="middle" font-size="13.5" font-weight="700" fill="#16324A">${k}</text>`; }).join('');
  const g = (d, w) => d ? `<path d="${d}" fill="none" stroke="#16324A" stroke-width="${w}" stroke-linecap="round"/>` : '';
  return `<svg class="robo${pikir ? ' pikir' : ''}" viewBox="0 0 300 380" role="img" aria-label="${M[4]}. ${isi.length ? 'Isi kepalanya ' + isi.length + ' contoh sampah' : kata.length ? 'Kepalanya berisi kata dari mading' : 'Kepalanya kosong'}">
<path d="M54 292C22 296 16 326 26 350M246 292C278 296 284 326 274 350" fill="none" stroke="#16324A" stroke-width="9" stroke-linecap="round"/><path d="M84 346H128V366H84ZM172 346H216V366H172Z" fill="#C2402B" stroke="#16324A" stroke-width="5" stroke-linejoin="round"/>
<rect x="50" y="228" width="200" height="124" rx="14" fill="#F7BE3B" stroke="#16324A" stroke-width="5"/>${g('M53 244H247M53 337H247', 2.5)}<rect x="28" y="42" width="244" height="192" rx="44" fill="#F6FBFD" stroke="#16324A" stroke-width="5"/><path d="M46 104V88Q46 62 72 60" fill="none" stroke="#A9D3E6" stroke-width="7" stroke-linecap="round"/>
<rect x="52" y="10" width="196" height="38" rx="9" fill="#C2402B" stroke="#16324A" stroke-width="5"/><path d="M76 18V40M100 18V40M124 18V40M148 18V40M172 18V40M196 18V40M222 18V40" stroke="#8F2B1B" stroke-width="4" stroke-linecap="round"/>
<circle cx="112" cy="284" r="21" fill="#fff" stroke="#16324A" stroke-width="4"/><circle cx="188" cy="284" r="21" fill="#fff" stroke="#16324A" stroke-width="4"/>${g(M[0], M[1])}${g(M[2], 5)}${g(M[3], 5)}${tumpuk}${tulisan}${ket ? `<text x="150" y="74" text-anchor="middle" font-size="15" font-weight="700" fill="#16324A">${ket}</text>` : ''}</svg>`;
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
  buka(v) { N = +v; if (P.bab[N]?.alur !== 2) P.bab[N] = babBaru(N); layar = 'bab'; putus = false; masukSejak = Date.now(); catat(P, N, 'buka_bab', { layar: S().layar }); simpanP(); gambar(true); },
  ulang(v) { P.bab[v] = babBaru(+v); catat(P, +v, 'ulang_bab'); AKSI.buka(v); },
  ke(v) { ke(v); },
  tebak(v) { S().tebakan = +v; simpanP(); gambar(); },
  kirimTebak(v) { const s = S(); catat(P, N, 'tebakan', { tebakan: s.tebakan, hasilRobo: nBenar(pilah(KANTIN)), durasiMs: durasi() }); ke(v); },
  contoh(v) { const s = S(), ada = s.tambah.includes(v); if (!ada && s.tambah.length >= 4) return; s.tambah = ada ? s.tambah.filter((x) => x !== v) : [...s.tambah, v]; catat(P, N, ada ? 'keluarkan_contoh' : 'masukkan_contoh', { contoh: v }); simpanP(); gambar(); },
  uji() { if (N === 3) { const h = pilah([...KANTIN, ...S().tambah]); catat(P, N, 'uji', { tambah: S().tambah, benar: nBenar(h), salah: h.filter((x) => !x.benar).map((x) => x.nama) }); } ke(BAB[N].sesudahJelas); },
  ajarkan, sambung() { putus = false; S().pilih = null; gambar(); },
  pilih(v) { S().pilih = +v; simpanP(); gambar(); },
  beri(v) { const s = S(); if (s.beri.includes(v)) return; s.beri.push(v); catat(P, N, 'beri_awal', { isi: N === 3 ? v : MADING[v] }); simpanP(); gambar(); },
  duga(v) { S().tebakan = +v; catat(P, N, 'tebakan', { tebakan: DUGAAN[v], durasiMs: durasi() }); simpanP(); gambar(); },
  jawab() { const s = S(), sisa = Object.keys(LANJUT.pukul).filter((w) => !s.jawab.includes(w)); if (!sisa.length) return; const w = sisa[Math.floor(Math.random() * sisa.length)]; s.jawab.push(w); catat(P, N, 'jawaban_robo', { penanya: s.jawab.length, kata: w, kalimat: jawaban(w), sesuaiMading: MADING.includes(jawaban(w)) }); simpanP(); gambar(); },
  cek(v) { const s = S(), [i, a] = v.split(','), k = jawaban(s.jawab[i]); s.cek[i] = a === '1'; catat(P, N, 'periksa_kalimat', { kalimat: k, jawaban: s.cek[i], tepat: s.cek[i] === MADING.includes(k) }); simpanP(); gambar(); },
  selesai() { const s = S(); s.selesai = true; catat(P, N, 'selesai_bab', { percobaan: s.coba, paham: s.paham, label: s.label, tambah: s.tambah, durasiMs: durasi() }); simpanP(); layar = 'peta'; gambar(true); },
  csv() { unduh('csv'); }, json() { unduh('json'); },
  hapus() { yakinHapus = true; gambar(); }, batalHapus() { yakinHapus = false; gambar(); },
  hapusYakin() { simpan.hapusSemua(); yakinHapus = false; sudahUnduh = false; gambar(true); }
};
const DUGAAN = ['Pasti benar, dia sudah membaca mading', 'Bisa salah, walau sudah membaca mading'];

/* ---------- Tampilan ---------- */
const tb = (aksi, teks, o = {}) => `<button type="button" class="${o.kelas ?? 'tombol'}" data-aksi="${aksi}"${o.v !== undefined ? ` data-v="${esc(o.v)}"` : ''}${o.tekan !== undefined ? ` aria-pressed="${o.tekan}"` : ''}${o.mati ? ' disabled' : ''}>${teks}</button>`;
const kepalaIsi = (h, p, tugas) => `<div class="tumpuk"><h1 tabindex="-1">${h}</h1>${p ? `<p class="lebar">${p}</p>` : ''}</div>${tugas ? `<p class="tugas"><strong>Tugasmu</strong> ${tugas}</p>` : ''}`;
const mading = (tanda) => `<div class="mading">${MADING.map((m) => `<p>${tanda ? rapi(m).replace(/pukul (\w+)/, 'pukul <mark>$1</mark>') : rapi(m)}</p>`).join('')}</div>`;
const V = {
  masuk: () => `<div class="masuk"><div><form data-form="masuk" novalidate><h1 tabindex="-1">Ajari Robo</h1><p class="lebar" style="font-size:22px;max-width:30em">Robo adalah AI yang kepalanya masih kosong. Kamu gurunya. Beri dia contoh, lihat hasilnya, lalu jelaskan kenapa dia bisa salah.</p>
<div class="tumpuk"><label for="kode"><strong>Kode peserta</strong></label><div class="baris"><input class="isian" id="kode" maxlength="8" placeholder="Contoh: R07" autocomplete="off" autocapitalize="characters" spellcheck="false" aria-describedby="ketkode"${galat ? ' aria-invalid="true"' : ''}><button class="tombol">Mulai mengajar</button></div><p id="ketkode" class="kecil">${galat ? `<span class="galat" role="alert">${galat}</span>` : 'Pakai kode dari gurumu, jangan nama aslimu. Pekerjaanmu tersimpan di perangkat ini.'}</p></div></form>${robo('biasa')}</div><div class="tanah"></div></div>`,
  peta() {
    const R = [[3, 'Beri Robo contoh sampah kantin, lalu lihat apakah dia bisa memilah sampah taman.', KANTIN], [5, 'Beri Robo bacaan dari mading sekolah, lalu lihat apakah jawabannya bisa dipercaya.', null]];
    return `<main class="peta"><header>${kepalaIsi('Pilih misi', 'Kepala Robo adalah stoples. Dia hanya tahu apa yang kamu masukkan ke dalamnya.')}<div class="baris"><span>Peserta <strong>${esc(P.kode)}</strong></span>${tb('keluar', 'Ganti peserta', { kelas: 'tautan' })}</div></header><ol class="rak">${R.map(([n, t, isi]) => { const s = P.bab[n], mulai = s && (s.alur === 2 || s.selesai); return `<li class="buka"><div class="stoples"><i></i><div>${isi ? isi.map(benda).join('') : ['buka', 'pukul', 'tujuh', 'pagi', 'kantin', 'buku'].map((k) => `<span class="keping">${k}</span>`).join('')}</div></div><div class="ket"><h2>Misi ${BAB[n].no}: ${BAB[n].judul}</h2><p>${t}</p>${s?.selesai ? `<strong class="tepat">Selesai</strong>${tb('ulang', 'Main lagi dari awal', { v: n, kelas: 'tautan' })}` : tb('buka', mulai ? 'Lanjutkan' : 'Mulai', { v: n, kelas: n === 5 && !P.bab[3]?.selesai ? 'tombol kedua' : 'tombol' })}</div></li>`; }).join('')}</ol></main>`;
  },
  bab() {
    const s = S(), b = BAB[N], u = b.urut[s.layar], [ucap, mood] = bicara();
    const isi = N === 3 ? [...s.beri, ...s.tambah] : [], kata = N === 5 ? [...new Set(s.beri.flatMap((i) => MADING[i].split(' ')))].filter((k) => k.length < 9).slice(-12) : [];
    const ket = N === 3 ? (isi.length ? isi.length + ' kartu contoh' : 'Masih kosong') : s.beri.length ? s.beri.length + ' bacaan' : 'Masih kosong';
    return `<div class="bab"><header class="kepala">${tb('peta', 'Pilih misi lain', { kelas: 'tautan' })}<span class="judul">Misi ${b.no}: ${b.judul}</span><ol class="langkah">${b.langkah.map((l, i) => `<li class="${i < u ? 'lewat' : ''}"${i === u ? ' aria-current="step"' : ''}>${i + 1}. ${l}</li>`).join('')}</ol></header>
<div class="isi"><aside class="sisi" aria-label="Robo"><div class="lekat"><div class="ucapan">${esc(ucap)}</div>${robo(mood, isi, kata, !!sibuk, ket)}</div></aside><main class="kerja">${s.layar === 'jelas' ? jelas() : L[N][s.layar]()}</main></div></div>`;
  },
  data() {
    const log = ambilLog(), kode = simpan.kunci('p.').map((k) => simpan.baca(k)).filter(Boolean), pj = log.filter((l) => l.jenis === 'penjelasan');
    const ragu = (l) => l.jev && Object.values(l.jev).some((h) => h.needs_review), tgl = (t) => t ? new Date(t).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' }) : '';
    return `<main class="data"><header class="baris" style="justify-content:space-between;align-items:flex-end;gap:16px 32px"><div>${tb('keluar', 'Kembali ke halaman masuk', { kelas: 'tautan' })}<h1 tabindex="-1">Data riset di perangkat ini</h1><p class="lebar">Unduh setelah setiap sesi. Data hilang jika riwayat browser dihapus.</p></div><div class="baris">${tb('json', 'Unduh JSON lengkap', { mati: !log.length })}${tb('csv', 'Unduh CSV penjelasan', { kelas: 'tombol kedua', mati: !pj.length })}${tb('hapus', 'Hapus data', { kelas: 'tombol bahaya', mati: !log.length && !kode.length })}</div></header>
${yakinHapus ? `<div class="tumpuk" role="alert"><p><strong>Hapus data ${kode.length} peserta dan ${log.length} catatan dari perangkat ini?</strong> ${sudahUnduh ? 'JSON sudah diunduh dari halaman ini.' : 'JSON belum diunduh sejak halaman ini dibuka.'} Penghapusan tidak bisa dibatalkan.</p><div class="baris">${tb('batalHapus', 'Batal')}${tb('hapusYakin', 'Hapus permanen', { kelas: 'tombol bahaya' })}</div></div>` : ''}
${kode.length ? `<div class="gulir"><table><thead><tr><th scope="col">Kode</th><th scope="col">Misi selesai</th><th scope="col">Penjelasan dikirim</th><th scope="col">Ada tanda ragu</th><th scope="col">JEV gagal</th><th scope="col">Catatan terakhir</th></tr></thead><tbody>${kode.map((p) => { const l = log.filter((x) => x.kode === p.kode), q = l.filter((x) => x.jenis === 'penjelasan'); return `<tr><th scope="row">${esc(p.kode)}</th><td>${Object.entries(p.bab).filter(([, s]) => s.selesai).map(([n]) => BAB[n].no).join(' dan ') || 'Belum ada'}</td><td>${q.length}</td><td>${q.filter(ragu).length}</td><td>${l.filter((x) => x.jenis === 'jev_gagal').length}</td><td>${tgl(l[l.length - 1]?.waktu)}</td></tr>`; }).join('')}</tbody></table></div>` : '<p>Belum ada peserta di perangkat ini. Data muncul setelah siswa masuk dengan kodenya.</p>'}
${pj.length ? `<div class="tumpuk"><h2>${pj.length > 30 ? '30 penjelasan terakhir' : 'Penjelasan siswa'}</h2><div class="gulir"><table><thead><tr><th scope="col">Kode</th><th scope="col">Misi</th><th scope="col">Ke</th><th scope="col" style="width:38%">Tulisan siswa</th><th scope="col">Gagasan terbaca</th><th scope="col">Miskonsepsi</th><th scope="col">Sumber</th></tr></thead><tbody>${pj.slice(-30).reverse().map((l) => `<tr><th scope="row">${esc(l.kode)}</th><td>${BAB[l.bab].no}</td><td>${l.percobaan}</td><td>${esc(l.teks)}</td><td>${NAMA[l.bab].filter((_, i) => l.keputusan.gagasan[i]).map((x) => esc(x) + (l.keputusan.gagasan[NAMA[l.bab].indexOf(x)] < 1 ? ' (ragu)' : '')).join(', ') || 'Tidak ada'}</td><td>${esc(l.keputusan.miskonsepsi.replace(/_/g, ' '))}${l.sumber === 'jev' && !l.keputusan.miskonsepsiYakin ? ' (ragu)' : ''}</td><td>${{ jev: 'JEV', cadangan: 'Pilihan cadangan', aturan: 'Aturan kalimat' }[l.sumber]}</td></tr>`).join('')}</tbody></table></div></div>` : ''}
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
    const m = s.beri[s.beri.length - 1];
    return { ajar: m ? [`${B[m][0]} itu ${B[m][1] ? 'organik' : 'anorganik'}. Kuingat!`, 'senang'] : ['Kepalaku masih kosong. Tolong beri aku contoh.', 'biasa'], tebak: ['Aku sudah punya 6 contoh. Taman? Gampang!', 'yakin'], hasil: ['Aneh. Aku sudah memilih kartu yang paling mirip.', 'salah'], latih: [t ? `${B[t][0]} itu ${B[t][1] ? 'organik' : 'anorganik'}. Kuingat!` : 'Kepalaku masih muat 4 kartu lagi.', 'biasa'], jelas: ['Aku sudah menerima kartu barunya. Tapi kenapa aku butuh itu?', 'bingung'], uji: pas ? ['Sekarang semuanya benar!', 'senang'] : [`Aku masih salah soal ${gabung(salah)}.`, 'salah'], perbaiki: pas ? ['Terima kasih, Guru. Sekarang aku kenal sampah taman.', 'senang'] : ['Masih ada yang belum kukenal. Mau mencoba kartu lain?', 'bingung'] }[l];
  }
  const n = s.jawab.length;
  return { ajar: s.beri.length ? ['Kucatat kata apa yang menyusul kata apa.', 'senang'] : ['Kepalaku masih kosong. Beri aku bacaan, ya.', 'biasa'], tanya: s.tebakan === null ? ['Ada yang bertanya! Aku siap menjawab.', 'yakin'] : n ? [`${rapi(jawaban(s.jawab[n - 1]))} Yakin!`, 'yakin'] : ['Perpustakaan sekolah buka pukul… apa, ya?', 'biasa'], periksa: cekTuntas(s) ? ['Dua jawabanku salah? Padahal aku yakin semuanya.', 'salah'] : ['Semua jawabanku bagus. Tidak usah diperiksa.', 'yakin'], jelas: ['Semua kata itu ada di mading. Kok jawabanku bisa salah?', 'bingung'], perbaiki: s.label.trim() ? ['Peringatanmu kutempel di setiap jawabanku.', 'senang'] : ['Aku akan terus menjawab dengan yakin. Tolong ingatkan pembacanya.', 'biasa'] }[l];
}
const cekTuntas = (s) => s.jawab.length === 3 && s.jawab.every((w, i) => s.cek[i] === MADING.includes(jawaban(w)));

function jelas() {
  const s = S(), b = BAB[N], boleh = !sibuk && (s.paham.every((v) => v === 1) || s.coba >= 3);
  return kepalaIsi('Jelaskan ke Robo', b.soal, putus ? 'Pilih satu kalimat untuk menjawab Robo.' : 'Tulis jawabanmu dengan kata-kata sendiri. Robo akan membalas.') + `<div class="ingat"><strong>Yang tadi terjadi:</strong> ${N === 3 ? pilah(KANTIN).filter((x) => !x.benar).map((x) => `${x.nama} masuk tong anorganik karena dikira mirip ${B[x.dekat][0].toLowerCase()}.`).join(' ') : `tiga orang bertanya hal yang sama. Robo menjawab pukul ${gabung(s.jawab.map((w) => jawaban(w).split('pukul ')[1]))}.`}</div>` + (putus
    ? `<fieldset><legend>Robo sedang sulit mendengar. Mana yang paling cocok?</legend>${acakTetap(N, P.kode).map((i) => tb('pilih', b.cadangan[i][0], { v: i, kelas: 'opsi', tekan: s.pilih === i })).join('')}</fieldset>`
    : `<div class="tumpuk"><label for="jelas"><strong>Penjelasanmu</strong></label><textarea class="isian" id="jelas" rows="4" maxlength="600" placeholder="${b.pancing}" aria-describedby="ketjelas"${sibuk ? ' readonly' : ''}>${esc(s.teks)}</textarea><p id="ketjelas" class="kecil">Jangan menulis nama atau nomor telepon.</p></div>`)
    + `<div class="baris">${tb('ajarkan', sibuk ? 'Robo sedang mencerna' : s.coba ? 'Ajarkan lagi' : 'Ajarkan ke Robo', { mati: !!sibuk || (putus ? s.pilih === null : !s.teks.trim()) })}${boleh ? tb('uji', b.tombolLanjut, { kelas: 'tombol kedua' }) : ''}${putus ? tb('sambung', 'Coba menulis lagi', { kelas: 'tautan' }) : ''}</div>
<div><h2>Pertanyaan Robo untukmu</h2><div class="paham">${s.paham.map((v, i) => `<div class="${v === 1 ? 'ya' : v ? 'ragu' : ''}"><span>${b.paham[i]}<small>${v === 1 ? 'Sudah terjawab' : v ? 'Hampir, perjelas lagi' : 'Belum terjawab'}</small></span></div>`).join('')}</div></div>`;
}
const tong = (h) => `<div class="tong">${[['Tong organik', 1, '#7FBF95'], ['Tong anorganik', 0, '#F7BE3B']].map(([n, o, w]) => `<section style="background:${w}"><h2>${n}</h2><div>${h.filter((x) => x.tebak === o).map((x) => `<div class="kartu${x.benar ? '' : ' salah'}">${benda(x.g)}${x.nama}<strong>${x.benar ? 'Benar' : 'Salah'}</strong></div>`).join('')}</div></section>`).join('')}</div>`;
const capOrg = (o) => `<span class="cap${o ? ' org' : ''}">${o ? 'Organik' : 'Anorganik'}</span>`;
const mirip = (h) => h.length ? `<div class="tumpuk"><h2>Bagaimana Robo memutuskan?</h2><p class="lebar">Robo mencari kartu yang paling mirip di kepalanya, lalu memakai tong yang sama.</p>${h.map((x) => `<div class="mirip"><div>${benda(x.g)}<span>${x.nama}</span></div><p>paling mirip${x.sifat ? `<br>(sama-sama ${x.sifat})` : ''}</p><div>${benda(gbr(x.dekat))}<span>${B[x.dekat][0]} ${capOrg(x.tebak)}</span></div><strong class="${x.benar ? 'tepat' : 'belum'}">${x.benar ? 'Jadi benar' : 'Jadi salah tong'}</strong></div>`).join('')}</div>` : '';
const kartu = (aksi, id, o) => tb(aksi, `${benda(gbr(id))}<span>${B[id][0]}</span>${capOrg(B[id][1])}`, { v: id, kelas: 'contoh', ...o });
const istilah = (t) => `<p class="ingat lebar">${t}</p>`;
const L = {
  3: {
    ajar() { const s = S(), k = 6 - s.beri.length; return kepalaIsi('Beri Robo contoh sampah kantin', 'Robo belum tahu apa itu sampah. Setiap kartu memberi tahu dia satu benda dan tongnya: <strong>organik</strong> (mudah membusuk) atau <strong>anorganik</strong> (sulit membusuk).', 'Tekan keenam kartu untuk memasukkannya ke kepala Robo.') + `<div class="kisi">${KANTIN.map((id) => kartu('beri', id, { tekan: s.beri.includes(id), mati: s.beri.includes(id) })).join('')}</div><div class="baris">${tb('ke', 'Kirim Robo ke taman', { v: 'tebak', mati: k > 0 })}<span>${k ? `${k} kartu lagi` : 'Semua kartu sudah masuk'}</span></div>`; },
    tebak() { const s = S(); return kepalaIsi('Robo bertugas di taman', 'Di taman ada 6 sampah yang belum pernah dia lihat.', 'Tebak: berapa sampah yang akan Robo masukkan ke tong yang benar?') + `<div class="kisi">${UJI.map(([g, n]) => `<div class="kartu">${benda(g)}${n}</div>`).join('')}</div><div class="baris" style="gap:10px">${[0, 1, 2, 3, 4, 5, 6].map((x) => tb('tebak', x, { v: x, kelas: 'angka', tekan: s.tebakan === x })).join('')}</div><div>${tb('kirimTebak', 'Lihat hasilnya', { v: 'hasil', mati: s.tebakan === null })}</div>`; },
    hasil() { const h = pilah(KANTIN); return kepalaIsi(`Robo benar ${nBenar(h)} dari 6`, `Tebakanmu ${S().tebakan}.`) + tong(h) + mirip(h.filter((x) => !x.benar)) + `<div>${tb('ke', 'Tambah kartu contoh', { v: 'latih' })}</div>`; },
    latih() { const s = S(), k = 4 - s.tambah.length; return kepalaIsi('Tambah 4 kartu contoh', 'Kali ini kamu yang memilih. Kartunya berasal dari empat tempat.', 'Pilih 4 kartu yang membuat Robo lebih pintar di taman. Tekan lagi untuk membatalkan.') + `<div class="sumber">${SUMBER.map(([n, isi]) => `<div><h2>Dari ${n.toLowerCase()}</h2><div class="tiga">${isi.map((id) => { const d = s.tambah.includes(id); return kartu('contoh', id, { tekan: d, mati: !d && !k }); }).join('')}</div></div>`).join('')}</div><div class="baris">${tb('ke', 'Jelaskan ke Robo', { v: 'jelas', mati: k > 0 })}<span>${k ? `${k} kartu lagi` : 'Kepala Robo sudah penuh'}</span></div>`; },
    uji() { const h = pilah([...KANTIN, ...S().tambah]), dulu = pilah(KANTIN); return kepalaIsi(`Sekarang Robo benar ${nBenar(h)} dari 6`, `Sebelum kamu tambah kartu, dia benar ${nBenar(dulu)}.`) + tong(h) + mirip(h.filter((x, i) => !x.benar || !dulu[i].benar)) + `<div>${tb('ke', 'Lihat ringkasan', { v: 'perbaiki' })}</div>`; },
    perbaiki() { const s = S(), asal = SUMBER.filter(([, i]) => i.some((x) => s.tambah.includes(x))).map(([n]) => n.toLowerCase()), k = (j, n, t) => `<div><h2>${j}</h2><div><b>${n}</b> dari 6 benar</div><p>${t}</p></div>`; return kepalaIsi('Apa yang berubah?') + `<div class="banding">${k('Sebelum', nBenar(pilah(KANTIN)), '6 kartu, semuanya dari kantin.')}${k('Sesudah', nBenar(pilah([...KANTIN, ...s.tambah])), `10 kartu. Tambahannya dari ${gabung(asal)}.`)}</div>${istilah('Di dunia AI, ini disebut <strong>bias data</strong>. Kalau contohnya hanya dari satu tempat, AI mudah salah di tempat lain.')}${s.akhir ? `<div class="lebar"><h2>Penjelasan terakhirmu</h2><p style="overflow-wrap:anywhere">${esc(s.akhir)}</p></div>` : ''}<div class="baris">${tb('selesai', 'Selesaikan misi')}${tb('ke', 'Ganti kartu', { v: 'latih', kelas: 'tombol kedua' })}${tb('ke', 'Perbaiki penjelasan', { v: 'jelas', kelas: 'tombol kedua' })}</div>`; }
  },
  5: {
    ajar() { const s = S(), k = 6 - s.beri.length; return kepalaIsi('Beri Robo bacaan', 'Ini 6 pengumuman di mading (majalah dinding) sekolah. Robo akan memakainya untuk menjawab pertanyaan.', 'Tekan keenam pengumuman supaya Robo membacanya.') + `<div class="mading">${MADING.map((m, i) => tb('beri', `${rapi(m)}<small>${s.beri.includes(String(i)) ? 'Sudah dibaca Robo' : 'Belum dibaca'}</small>`, { v: i, kelas: 'pengumuman', tekan: s.beri.includes(String(i)), mati: s.beri.includes(String(i)) })).join('')}</div><div class="baris">${tb('ke', 'Tanya Robo', { v: 'tanya', mati: k > 0 })}<span>${k ? `${k} pengumuman lagi` : 'Semua sudah dibaca'}</span></div>`; },
    tanya() {
      const s = S(), n = s.jawab.length, duga = s.tebakan === null;
      const chat = PENANYA.slice(0, Math.min(3, n + 1)).map((o, i) => `<div class="tanya"><strong>${o}</strong> ${TANYA}</div>${i < n ? `<div class="balas"><strong>Robo</strong> ${rapi(jawaban(s.jawab[i])).replace(s.jawab[i], `<mark>${s.jawab[i]}</mark>`)}</div>` : ''}`).join('');
      if (duga) return kepalaIsi('Ada yang bertanya', '', 'Menurutmu, bagaimana jawaban Robo nanti?') + `<div class="chat"><div class="tanya"><strong>Rani</strong> ${TANYA}</div></div><div class="baris">${DUGAAN.map((t, i) => tb('duga', t, { v: i, kelas: 'opsi' })).join('')}</div>`;
      return kepalaIsi('Tiga orang bertanya hal yang sama', '', n < 3 ? `Tekan tombol dan lihat kata apa yang Robo ambil untuk ${PENANYA[n]}.` : 'Bandingkan ketiga jawaban Robo.') + `<div class="dua"><div class="tumpuk"><div class="chat">${chat}</div><div>${n < 3 ? tb('jawab', `Robo, jawab ${PENANYA[n]}`) : tb('ke', 'Periksa jawabannya', { v: 'periksa' })}</div></div>
<div class="catatan"><h2>Catatan di kepala Robo</h2><p>Kata yang pernah dia baca sesudah “pukul”:</p><ul>${Object.keys(LANJUT.pukul).map((w) => { const i = s.jawab.indexOf(w); return `<li class="${i < 0 ? '' : 'pakai'}"><strong>${w}</strong><small>dari pengumuman ${asalKata(w)}${i < 0 ? '' : `, dipakai untuk ${PENANYA[i]}`}</small></li>`; }).join('')}</ul><p>Robo tidak tahu mana yang benar untuk perpustakaan. Dia mengambil salah satu kata yang cocok sebagai lanjutan.</p></div></div>`;
    },
    periksa() { const s = S(); return kepalaIsi('Mana yang bisa dipercaya?', '', 'Cocokkan setiap jawaban Robo dengan mading, lalu tekan Benar atau Salah.') + `<div class="tumpuk"><h2>Mading sekolah</h2>${mading()}</div><div class="tumpuk"><h2>Jawaban Robo</h2>${s.jawab.map((w, i) => { const k = jawaban(w), ada = MADING.includes(k), j = s.cek[i]; return `<div class="cek"><div><strong>${rapi(k)}</strong><div class="${j === ada ? 'tepat' : 'belum'}">${j === null ? '&nbsp;' : j !== ada ? 'Coba baca lagi pengumuman perpustakaan.' : ada ? 'Ya, sama dengan pengumuman perpustakaan.' : `Ya, ini salah. Kata “${w}” diambil dari pengumuman ${asalKata(w)}.`}</div></div><div class="baris" style="gap:8px">${tb('cek', 'Benar', { v: i + ',1', kelas: 'opsi', tekan: j === true })}${tb('cek', 'Salah', { v: i + ',0', kelas: 'opsi', tekan: j === false })}</div></div>`; }).join('')}</div><div>${tb('ke', 'Jelaskan ke Robo', { v: 'jelas', mati: !cekTuntas(s) })}</div>`; },
    perbaiki() { const s = S(); return kepalaIsi('Beri peringatan untuk pembaca', 'Robo akan terus menjawab dengan yakin, termasuk saat salah.', 'Tulis satu kalimat pendek yang akan menempel di setiap jawaban Robo.') + `<div class="tumpuk" style="max-width:640px"><label for="label"><strong>Peringatanmu</strong></label><input class="isian" id="label" maxlength="70" placeholder="Sebelum percaya, …" autocomplete="off" value="${esc(s.label)}"></div><div class="label"><p>${rapi(SENDIRI)}</p><p id="pratinjau">${esc(s.label.trim()) || 'Peringatanmu muncul di sini'}</p></div>${istilah('Di dunia AI, ini disebut <strong>halusinasi</strong>. Chatbot sungguhan jauh lebih rumit daripada Robo, tetapi dasarnya mirip: dia menebak lanjutan yang cocok, sehingga jawabannya bisa terdengar benar padahal salah.')}<div class="baris">${tb('selesai', 'Selesaikan misi', { mati: !s.label.trim() })}${tb('ke', 'Perbaiki penjelasan', { v: 'jelas', kelas: 'tombol kedua' })}</div>`; }
  }
};

let ucapanLama = '';
function gambar(pindah) {
  const f = document.activeElement, tanda = f?.dataset?.aksi ? [f.dataset.aksi, f.dataset.v] : f?.id ? [null, f.id] : null, sel = f?.selectionStart;
  $('#app').innerHTML = (gagalSimpan ? '<div class="peringatan" role="alert">Pekerjaan tidak bisa disimpan di browser ini. Beri tahu gurumu sebelum melanjutkan.</div>' : '') + V[layar]();
  document.title = layar === 'bab' ? `Misi ${BAB[N].no}: ${BAB[N].judul}` : layar === 'data' ? 'Data riset Ajari Robo' : 'Ajari Robo';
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
  const h = ['waktu', 'kode', 'sesi', 'misi', 'topik', 'percobaan', 'sumber', 'teks', 'gagasan_1', 'nilai_1', 'gagasan_2', 'nilai_2', 'gagasan_3', 'nilai_3', 'miskonsepsi', 'miskonsepsi_yakin', 'miskonsepsi_keyakinan', 'mutu', 'mutu_keyakinan', 'ada_needs_review', 'alasan_tanggapan', 'tanggapan_robo', 'durasi_ms', 'lama_jev_ms', 'model', 'rubrik', 'versi_aplikasi'];
  const b = log.filter((l) => l.jenis === 'penjelasan').map((l) => { const n = NAMA[l.bab], k = l.keputusan, j = l.jev; return [l.waktu, l.kode, l.sesi, BAB[l.bab].no, BAB[l.bab].rubrik, l.percobaan, l.sumber, l.teks, n[0], k.gagasan[0], n[1], k.gagasan[1], n[2], k.gagasan[2], k.miskonsepsi, k.miskonsepsiYakin, j?.miskonsepsi.confidence, j?.mutu?.value, j?.mutu?.confidence, j ? Object.values(j).some((x) => x.needs_review) : '', l.alasanTanggapan, l.tanggapan, l.durasiMs, l.lamaJevMs, l.model, l.rubrik, l.versiAplikasi]; });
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
  else if (e.target.id === 'label') { S().label = e.target.value; $('#pratinjau').textContent = e.target.value.trim() || 'Peringatanmu muncul di sini'; $('[data-aksi=selesai]').disabled = !e.target.value.trim(); }
  else return;
  const p = P; clearTimeout(jamKetik); jamKetik = setTimeout(() => simpanP(p), 300);
});
addEventListener('pagehide', () => { if (P) simpanP(); });
gambar();
