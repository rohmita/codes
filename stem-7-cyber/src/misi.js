// Cerita dan misi. Tiap langkah punya jenis; mesin di bawah menjalankannya satu per satu.
import * as T from 'three';
import { G, S, $, v3, clamp, rnd, pick, cap, el, esc, sfx, save, tween, wait, ease, shuffle } from './core.js';
import { env, TEMPAT, LC, lampion, lokasi, STASIUN } from './world.js';
import { geo, mesh, glowSprite, spark, textTex } from './kit.js';
import { makeBot, animBot, mood, emote, zettaParts, KENDARAAN } from './actors.js';
import { B, punya, autoStop, autoStart } from './logic.js';
import { TH } from './things.js';
import { INGATAN, KARTU, WARGA } from './data.js';
import { kata, zkata, jendela, tutup, toast, spanduk, hud, xp, kartu, fade, kuis } from './ui.js';
import * as PZ from './puzzles.js';
import { nilai, periksaAman } from './zetta.js';

const Z = 'Zetta kecil', aku = () => cap(S.hero);
const bicara = (id, baris, akhir) => { const w = WARGA[id]; return kata(w.nama, w.peran, baris, akhir, G.npc[id]?.g); };
const zetta = (baris, akhir) => kata(Z, '', baris, akhir, 'zetta');
const warga = (id, t) => [WARGA[id].nama, t, G.npc[id]?.g];
const pemain = t => [aku(), t, G.P.g];

/* ---------- benda kecil yang dikumpulkan ---------- */
const RUPA = {
  baterai: g => { mesh(geo.cyl(.34, .34, .9, 18), '#25b36b', 0, 0, 0, { p: g }); mesh(geo.cyl(.35, .35, .26, 18), '#ffb01f', 0, .34, 0, { p: g }); mesh(geo.cyl(.13, .13, .16, 12), '#d8dee9', 0, .55, 0, { p: g }); },
  kabel: g => { for (const y of [-.14, 0, .14]) mesh(geo.tor(.4, .08), '#ef4056', 0, y, 0, { p: g, rx: Math.PI / 2 }); mesh(geo.cyl(.05, .05, .5, 8), '#f7b733', .4, .3, 0, { p: g }); },
  lampu: g => { mesh(geo.sph(.4, 18), '#ffe48a', 0, .15, 0, { p: g, em: '#ffd02e', ei: .5 }); mesh(geo.cyl(.2, .2, .34, 14), '#b9c4dc', 0, -.34, 0, { p: g }); },
  diska: g => { mesh(geo.box(.5, .9, .22, .06), '#ff9124', 0, 0, 0, { p: g }); mesh(geo.box(.32, .3, .14, 0), '#d8dee9', 0, .58, 0, { p: g }); mesh(geo.box(.3, .26, .24, .04), '#ffffff', 0, -.1, 0, { p: g }); },
  paket: g => { mesh(geo.box(1.1, 1.1, 1.1, .08), '#f0b87a', 0, 0, 0, { p: g }); mesh(geo.box(1.13, 1.12, .26, 0), '#2f7cf6', 0, 0, 0, { p: g }); mesh(geo.tor(1.9, .13), '#ffd02e', 0, 0, 0, { p: g, em: '#ffb01f', ei: .6 }); },
  foto: g => { mesh(geo.box(1, .8, .08, .03), '#ffffff', 0, 0, 0, { p: g }); mesh(geo.box(.84, .56, .1, 0), pick(['#63c7f2', '#ffd02e', '#fb6fa9']), 0, .05, 0, { p: g }); mesh(geo.sph(.16, 12), '#ffffff', 0, .06, .06, { p: g }); },
  bunga: g => { mesh(geo.cyl(.05, .05, .8, 6), '#2f9e4f', 0, .4, 0, { p: g }); for (let i = 0; i < 6; i++) mesh(geo.sph(.17, 8), '#fb6fa9', Math.cos(i * 1.047) * .24, .9, Math.sin(i * 1.047) * .24, { p: g }); mesh(geo.sph(.17, 10), '#ffd02e', 0, .95, 0, { p: g }); },
};
const taruh = (k, p) => { const g = new T.Group(); RUPA[k](g); g.position.set(...p); g.userData.y = p[1]; const s = glowSprite('#ffe9a0', 3.4, .55); g.add(s); G.scene.add(g); return g; };

/* ---------- daftar misi ---------- */
const samaWarna = () => { const t = TH.plotter; for (let i = 0; i < 24; i++) if (t.warna(i) !== (i < 12 ? '#ef4056' : '#ffffff')) return i; return -1; };
const SAMPAI = Symbol('sampai');
const LABIRIN = [{ mulai: [0, 7, 0], tembok: [[0, 0], [7, 1], [6, 6], [2, 3], [3, 3], [2, 5], [4, 5], [3, 7]], tuju: [6, 5] }, { mulai: [0, 7, 0], tembok: [[0, 3], [5, 4], [4, 7], [2, 1], [6, 2], [2, 6], [7, 5]], tuju: [4, 6] }];

export const MISI = [
  { nama: 'Halo, pengguna baru', ilmu: 'Cadangan data', tempat: 'rumah', langkah: [
    { k: 'cerita', t: 'Dengarkan Kak Banyu', f: () => bicara('banyu', [`${aku()}, untung kamu datang. Zetta baru saja kunyalakan.`, 'Badannya baik-baik saja, tetapi ada yang aneh. Coba sapa dia.'], 'Sapa Zetta') },
    { k: 'bicara', siapa: 'besar', t: 'Sapa Zetta di atas doknya', baris: () => [['Zetta', 'Halo, pengguna baru. Saya Zetta. Siapa nama Anda?', G.besar], pemain(`Zetta, ini aku, ${aku()}! Kita sudah berteman lama.`), ['Zetta', `Mencari "${aku()}". Data tidak ditemukan. Maaf.`, G.besar], warga('banyu', 'Setiap malam ada ingatannya yang hilang. Tidak ada tanda orang luar masuk, dan aku belum tahu sebabnya.'), warga('banyu', 'Tetapi dulu aku pernah membuat salinan cadangannya. Ada di diska jingga di atas meja lab.')] },
    { k: 'ambil', t: 'Ambil diska cadangan di meja lab', bantu: 'Meja lab ada di bawah jendela besar. Dekati diska jingga yang melayang.', benda: [['diska', [4, 2.5, 592.4]]], r: 2.6, dapat: () => 'Diska cadangan!' },
    { k: 'cerita', t: 'Pasang diska cadangan', f: async () => {
      G.zetta.visible = true; const a = v3(1, 1.6, 595.4); G.zetta.position.copy(a); G.zetta.scale.setScalar(.05); sfx('ingat'); spark(a, ['#ff9124', '#ffffff', '#ffd02e'], 60, 5, 1.1); mood('wow', 4); await wait(.9); mood('love', 6);
      await kata(Z, 'Salinan cadangan', [`Pip! ${aku()}? ${aku()}! Aku ingat kamu!`, 'Aku salinan cadangan Zetta. Ukuranku kecil dan banyak bagianku kosong, tetapi namamu ada di baris paling atas.', warga('banyu', 'Berkas yang hilang mungkin masih tercecer di dalam komputer kota. Kalian bisa masuk lewat layar itu dan mencarinya.'), 'Setiap ingatan yang pulih akan mengembalikan satu kemampuanku. Ayo!'], 'Ayo!'); } },
    { k: 'titik', t: 'Masuk ke layar Komputer Kota', bantu: 'Layar besar ada di dinding kanan rumah.', pos: [7.4, 0, 603.5], aksi: 'Masuk ke komputer', f: async () => { sfx('teleport'); await G.pindah(0, 0, 141, Math.PI); } },
  ], usai: async () => { spanduk('Di dalam komputer kota', 'Kesalahan di sini tidak menghukummu. Paling-paling membuatmu tertawa.'); } },

  { nama: 'Gerbang yang mati', ilmu: 'Rangkaian listrik dan sakelar', tempat: 'gerbang', ingat: 0, kartu: ['rangkaian', 'sakelar', 'seri'], hadiah: 'motor',
    cerita: () => [['Pak Ohm', 'Ini terjepit di engsel gerbang. Secarik catatan: "Ruang dirapikan pukul 02.00."', G.npc.ohm.g], 'Dirapikan? Siapa yang merapikan komputer pada pukul dua pagi?'],
    refl: { q: 'Mengapa lampunya baru menyala setelah kabelnya kamu putar?', g: 'Arus listrik hanya mengalir kalau jalurnya tertutup, tersambung dari satu kutub baterai sampai kembali ke kutub lainnya.', p: [['Karena jalurnya jadi tersambung penuh, dari baterai kembali ke baterai.', 1], ['Karena kabelnya jadi lebih hangat.', 0, 'Bukan panas yang ditunggu lampu. Yang ditunggu adalah jalur yang tersambung penuh.'], ['Karena lampunya butuh waktu untuk bangun.', 0, 'Lampu menyala seketika begitu jalurnya tersambung penuh.']] },
    langkah: [
      { k: 'bicara', siapa: 'ohm', t: 'Temui Pak Ohm di dekat gerbang', baris: () => ['Berhenti! Oh, manusia. Sudah lama tidak ada manusia yang masuk ke komputer.', [Z, 'Pak, kami mencari ingatan Zetta. Boleh lewat gerbang?'], 'Gerbangnya mati. Kotak listriknya berantakan dan tiga alatnya terlempar: baterai, kabel, dan lampu.', 'Kawan kecilmu punya pemindai. Suruh dia memindai, nanti letak alatnya kelihatan.'] },
      { k: 'ab', ab: 'pindai', t: 'Minta Zetta memindai', bantu: 'Ketik "pindai" di kolom Zetta di bawah layar, atau ketuk wajah Zetta lalu pilih Pindai ingatan.' },
      { k: 'ambil', t: 'Kumpulkan baterai, kabel, dan lampu', bantu: 'Ikuti titik merah di peta kecil. Berjalanlah sampai menyentuh alatnya.', benda: [['baterai', [15, 1.1, 128]], ['kabel', [-17, 1.1, 117]], ['lampu', [13, 1.1, 105]]], dapat: i => ['Baterai: sumber tenaga yang mendorong arus.', 'Kabel tembaga: jalan bagi arus listrik.', 'Lampu: menyala kalau dilewati arus.'][i] },
      { k: 'panel', f: () => PZ.sirkuit(), t: 'Perbaiki kotak listrik', pos: [-9, 0, 98.4], aksi: 'Buka kotak listrik' },
      { k: 'prog', benda: 'gerbang', t: 'Beri perintah kepada Gerbang Data', bantu: 'Ketuk gerbangnya, atau dekati lalu tekan tombol aksi.', misi: { id: '1', soal: 'Listriknya sudah menyala, tetapi programnya keliru. Susun perintah supaya jalannya terbuka.', sapa: 'Coba tekan Jalankan dulu, lihat apa yang terjadi.', awal: [B.a('putar')], ops: ['buka', 'tutup', 'putar', 'lompat', 'bunyi'], ulang: 0, maks: 6, cek: t => t.st.o > .9 || 'Programnya selesai, tetapi gerbangnya masih tertutup.', contoh: [B.a('buka')], petunjuk: ['Komputer melakukan persis apa yang tertulis. Balok mana yang membuat gerbang membuka?', 'Hapus balok putar dengan mengetuknya, lalu ketuk balok buka.'] } },
      { k: 'ke', t: 'Lewati gerbang menuju Kota Sirkuit', pos: [0, 0, 66], r: 9 },
    ] },

  { nama: 'Lantai 1011', ilmu: 'Bilangan biner dan variabel', tempat: 'kota', ingat: 1, kartu: ['biner', 'bit', 'variabel', 'pangkat'],
    cerita: () => [['Nol', 'Tidak ada orang luar yang masuk tadi malam. Buku tamunya kosong.', G.npc.nol.g], ['Satu', 'Ya! Tetapi ada cahaya jingga kecil terbang dari menara ke perpustakaan!', G.npc.satu.g]],
    refl: { q: 'Mengapa komputer cukup memakai angka 0 dan 1?', g: 'Karena komputer tersusun dari sakelar yang hanya punya dua keadaan, mati dan nyala, yang diwakili 0 dan 1.', p: [['Karena angka lain belum ditemukan.', 0, 'Angka lain sudah lama ada. Yang terbatas adalah sakelarnya: hanya mati atau nyala.'], ['Karena sakelar di dalamnya hanya punya dua keadaan: mati dan nyala.', 1], ['Karena 0 dan 1 paling bagus bentuknya.', 0, 'Bagus juga, sih. Tetapi alasannya ada pada sakelar yang hanya bisa mati atau nyala.']] },
    langkah: [
      { k: 'bicara', siapa: 'nol', t: 'Temui Nol dan Satu di lapangan menara', baris: () => ['Tidak mungkin. Manusia?', ['Satu', 'Ya! Manusia! Dua tangan, sepuluh jari!', G.npc.satu.g], 'Di sini semua bilangan ditulis hanya memakai kami berdua: 0 dan 1. Namanya biner.', ['Satu', 'Tiap ubin punya nilai: 16, 8, 4, 2, 1. Injak supaya nyala, injak lagi supaya padam. Jumlahkan yang nyala!', G.npc.satu.g]] },
      { k: 'bit', t: 'Nyalakan ubin sampai jumlahnya tepat', bantu: 'Mulai dari ubin terbesar yang masih muat. Untuk 12: 16 terlalu besar, jadi mulai dari 8.', target: [5, 12, 21] },
      { k: 'prog', benda: 'menara', t: 'Program Lift Menara ke lantai 1011', bantu: 'Alamatnya biner. 1011 berarti 8 + 0 + 2 + 1.', siap: () => { const g = makeBot('satu', '#ef4056'); g.position.y = .02; TH.menara.pl.add(g); TH.menara.muatan = g; G.npc.satu.g.visible = false; }, usai: () => { TH.menara.muatan?.removeFromParent(); TH.menara.muatan = null; G.npc.satu.g.visible = true; }, misi: { id: '2', soal: 'Kotak ingatan disimpan di lantai 1011 (biner). Isi variabel lantai, lalu naikkan lift sebanyak isinya.', sapa: 'Satu sudah naik. Ia tidak sabar.', awal: [B.set('lantai', 3), B.a('naik', '$lantai')], ops: ['naik', 'turun'], vars: ['lantai'], ulang: 0, maks: 5, cek: (t, r, p) => Math.round(t.st.l) !== 11 ? `Lift berhenti di lantai ${Math.round(t.st.l)}. Ingat, 1011 itu biner, bukan seribu sebelas.` : !punya(p, 'atur') || !p.some(n => n.v === '$lantai') ? 'Lantainya tepat! Sekarang pakai variabel lantai di balok naik, supaya besok cukup ganti satu angka.' : true, contoh: [B.set('lantai', 11), B.a('naik', '$lantai')], petunjuk: ['Dari kiri, nilai tempatnya 8, 4, 2, 1. Angka 1 berarti dipakai, 0 berarti dilewati.', '8 + 2 + 1. Isi variabel lantai dengan hasilnya.'] } },
    ] },

  { nama: 'Robot yang suka mengulang', ilmu: 'Urutan dan perulangan', tempat: 'kota', ingat: 2, kartu: ['urutan', 'ulang', 'algoritma', 'bug'],
    cerita: () => ['Di kotak penyimpanan Loopi ada daftar. "Tempat yang sudah dikosongkan: 9." Tulisannya rapi sekali.', 'Pencuri biasanya tidak menulis daftar serapi ini.'],
    refl: { q: 'Kapan sebaiknya memakai balok ulangi?', g: 'Saat ada langkah yang sama dilakukan berkali-kali, supaya programnya pendek dan mudah diperbaiki.', p: [['Saat ada langkah yang sama berkali-kali.', 1], ['Selalu, di setiap program.', 0, 'Tidak selalu. Kalau tidak ada langkah yang sama, tidak ada yang perlu diulang.'], ['Saat robotnya sedang lelah.', 0, 'Robot tidak lelah. Yang kita hemat adalah tulisan programnya.']] },
    langkah: [
      { k: 'bicara', siapa: 'loopi', t: 'Temui Loopi di Lapangan Robot', baris: () => ['Halo. Halo. Halo. Jembatan ke Terminal putus. Jembatan ke Terminal putus.', 'Tukang jembatan butuh baterai, dan aku lupa cara berjalan ke sana. Tolong tulis langkahku satu per satu.', [Z, 'Urutan itu penting. Kaus kaki dulu, baru sepatu.']] },
      { k: 'prog', benda: 'loopi', t: 'Program Loopi untuk mengambil baterai', susun: { mulai: [3, 6, 0], benda: [[5, 3]], buat: RUPA.baterai, tembok: [[3, 2], [5, 5], [1, 4]] }, misi: { id: '3a', soal: 'Antar Loopi sampai ke petak baterai, lalu ambil.', sapa: 'Angka di balok maju bisa ditambah.', awal: [B.a('maju', 2)], ops: ['maju', 'kiri', 'kanan', 'ambil'], ulang: 0, maks: 10, cek: t => t.st.ambil === 1 || 'Baterainya masih di tempat. Lihat Loopi berhenti di petak mana.', contoh: [B.a('maju', 3), B.a('kanan'), B.a('maju', 2), B.a('ambil')], petunjuk: ['Hitung petaknya. Berapa langkah lurus sebelum Loopi harus berbelok?', 'Maju 3, belok kanan, maju lagi, lalu jangan lupa ambil.'] } },
      { k: 'prog', benda: 'loopi', t: 'Petik empat bunga dengan paling banyak 5 balok', bantu: 'Cari bagian yang sama di tiap sisi persegi.', susun: { mulai: [1, 5, 0], benda: [[1, 2], [4, 2], [4, 5], [1, 5]], buat: RUPA.bunga, tembok: [[2, 3], [3, 3], [2, 4], [3, 4]] }, misi: { id: '3b', soal: 'Petik keempat bunga. Kantong Loopi hanya muat 5 balok.', sapa: 'Sekarang ada balok ulangi. Isinya dijalankan berkali-kali.', awal: [B.a('maju', 3), B.a('ambil'), B.a('kanan')], ops: ['maju', 'kiri', 'kanan', 'ambil'], maks: 5, cek: t => t.st.ambil === 4 || `Baru ${t.st.ambil} bunga yang terpetik. Apa yang sama di setiap sisi?`, contoh: [B.u(4, B.a('maju', 3), B.a('ambil'), B.a('kanan'))], petunjuk: ['Tiga balok ini menyelesaikan satu sisi. Persegi punya berapa sisi?', 'Ketuk balok ulangi, lalu seret atau taruh ketiga balok tadi ke dalamnya. Ulangi 4 kali.'] } },
      { k: 'prog', benda: 'jembatan', t: 'Bangun jembatan ke Terminal Internet', bantu: 'Jembatannya di ujung timur Kota Sirkuit. Ada 6 papan yang harus dipasang.', misi: { id: '3c', soal: 'Pasang 6 papan sampai ke seberang. Paling banyak 4 balok.', sapa: 'Satu papan, satu langkah. Lalu?', awal: [B.a('maju'), B.a('pasang')], ops: ['pasang', 'maju'], maks: 4, cek: t => t.st.k >= 6 || `Baru ${t.st.p} dari 6 papan terpasang.`, contoh: [B.u(6, B.a('pasang'), B.a('maju'))], petunjuk: ['Ia tercebur karena maju sebelum papannya ada. Mana yang harus lebih dulu?', 'Pasang dulu, baru maju. Bungkus keduanya dengan ulangi, sebanyak jumlah papan.'] } },
      { k: 'ke', t: 'Seberangi jembatan', pos: [100, 0, 0], r: 8 },
    ] },

  { nama: 'Jika punya tiket, maka lewat', ilmu: 'Jika-maka dan gerbang logika', tempat: 'terminal', ingat: 3, kartu: ['jika', 'gerbang'], hadiah: 'papan',
    cerita: () => [['Pak Syarat', 'Jika kamu bertanya soal tadi malam, maka aku menjawab: yang lewat hanya satu, dan ia punya izin penuh.', G.npc.syarat.g], 'Izin penuh? Hanya sedikit yang punya itu.'],
    refl: { q: 'Palang terbuka jika punya tiket DAN memakai helm. Tamu hanya punya tiket. Apa yang terjadi, dan mengapa?', g: 'Palang tetap tertutup karena DAN mengharuskan semua syarat benar, sedangkan helmnya tidak ada.', p: [['Terbuka, karena satu syarat sudah cukup.', 0, 'Itu cara kerja ATAU. DAN meminta semua syarat terpenuhi.'], ['Tertutup, karena DAN butuh kedua syarat benar.', 1], ['Setengah terbuka.', 0, 'Komputer tidak mengenal setengah benar. Syaratnya kurang satu, jadi tetap tertutup.']] },
    langkah: [
      { k: 'bicara', siapa: 'syarat', t: 'Temui Pak Syarat di utara Terminal', baris: () => ['Jika kamu mau ke Pabrik Piksel, maka kamu harus lewat palangku.', 'Jika palangku rusak, maka semua orang lewat sesukanya. Kemarin seekor bebek lewat tiga kali!', [Z, 'Kita bantu memperbaiki aturannya. Mulai dari ruang gerbang logika, ya.']] },
      { k: 'panel', f: () => PZ.logika(), t: 'Pasang gerbang logika yang tepat', pos: [130, 0, -44], aksi: 'Buka ruang logika' },
      { k: 'prog', benda: 'palang', t: 'Program palang: tiket DAN helm', siap: () => TH.palang.isi([['kubus', '#2f7cf6', 1, 1], ['kurir', '#fb6fa9', 1, 0], ['kubus', '#25b36b', 0, 1], ['bebek', '#ffd02e', 0, 0], ['kurir', '#8a56ec', 1, 1]]), usai: () => TH.palang.tamu.clear(), misi: { id: '4a', soal: 'Hanya yang punya tiket DAN memakai helm boleh lewat. Yang lain disuruh pulang.', sapa: 'Program ini dijalankan sekali untuk tiap tamu.', awal: [B.j('tiket', [B.a('buka')], [])], ops: ['buka', 'tutup', 'bunyi'], get conds() { return TH.palang.tamuConds; }, ulang: 0, maks: 6, main: (r, p) => TH.palang.main(r, p), cek: t => !t.salah.length || (t.salah.includes('lolos') ? 'Ada yang lolos tanpa syarat lengkap. Apakah palangnya sempat menutup lagi?' : 'Tamu yang syaratnya lengkap malah ditolak.'), contoh: [B.j({ a: 'tiket', op: 'dan', b: 'helm' }, [B.a('buka')], [B.a('tutup')])], petunjuk: ['Ada dua syarat, tetapi baru satu yang diperiksa. Kata "saja" di balok jika bisa diganti DAN.', 'Isi juga bagian jika tidak. Kalau palangnya tidak pernah menutup, tamu berikutnya ikut lewat.'] } },
      { k: 'prog', benda: 'kiko', t: 'Ajari Kiko berjalan tanpa hafalan', bantu: 'Kiko ada di lapangan ungu di Terminal. Pakai kondisi tembok di depan.', susun: LABIRIN[0], misi: { id: '4b', soal: 'Antar Kiko ke bendera dengan paling banyak 4 balok. Awas, temboknya akan dipindah sekali!', sapa: 'Di labirin ini setiap belokan ke kanan.', awal: [B.a('maju', 6), B.a('kanan')], ops: ['maju', 'kiri', 'kanan'], conds: null, maks: 4, main: async (r, prog) => {
        const t = TH.kiko; t.lulus = 0; for (const L of LABIRIN) { if (t.lulus) r.note('Bendera pertama tercapai! Sekarang temboknya dipindah. Programnya tetap sama.'); t.susun(L); if (t.lulus) await r.wait(1.1); r.vars = {}; const asli = Run1(r); r.one = async n => { await asli(n); if (t.st.c === L.tuju[0] && t.st.r === L.tuju[1]) throw SAMPAI; }; try { await r.block(prog); } catch (e) { if (e !== SAMPAI) throw e; } finally { delete r.one; } if (t.st.c !== L.tuju[0] || t.st.r !== L.tuju[1]) return; t.lulus++; sfx('ya'); emote(t.bot, 'cheer', 1.4); await r.wait(.6); } }, cek: t => t.lulus === 2 || (t.lulus ? 'Labirin pertama berhasil, yang kedua tidak. Program hafalan hanya cocok untuk satu labirin.' : 'Kiko belum sampai di bendera.'), contoh: [B.u(20, B.j('tembok', [B.a('kanan')], [B.a('maju', 1)]))], petunjuk: ['Tiap langkah, Kiko perlu bertanya: ada tembok di depan? Kalau ada, apa yang dilakukan? Kalau tidak?', 'Di dalam ulangi, taruh jika. Bagian maka: belok kanan. Bagian jika tidak: maju 1. Ulangi 20 kali.'] } },
      { k: 'ke', t: 'Lewati palang menuju Pabrik Piksel', pos: [140, 0, -100], r: 9 },
    ] },

  { nama: 'Foto yang pecah', ilmu: 'Piksel dan warna RGB', tempat: 'pabrik', ingat: 4, kartu: ['piksel', 'rgb', 'luas'],
    cerita: () => [['Rona', 'Foto ini dipotong dengan hati-hati, bukan dirusak. Yang melakukannya sayang pada isinya.', G.npc.rona.g], 'Aneh. Kenapa ada yang menghapus sesuatu yang ia sayangi?'],
    refl: { q: 'Kenapa gambar yang diperbesar terus lama-lama tampak kotak-kotak?', g: 'Karena gambar digital tersusun dari piksel yang jumlahnya terbatas. Saat diperbesar, tiap piksel ikut membesar.', p: [['Karena layarnya kotor.', 0, 'Layar bersih pun sama. Yang membesar adalah pikselnya.'], ['Karena gambarnya kelelahan.', 0, 'Gambarnya sehat. Jumlah pikselnya yang tidak bertambah.'], ['Karena tersusun dari piksel yang jumlahnya tetap, jadi tiap piksel ikut membesar.', 1]] },
    langkah: [
      { k: 'bicara', siapa: 'rona', t: 'Temui Rona di Pabrik Piksel', baris: () => ['Sst, jangan berkedip. Eh, tidak apa-apa. Aku pelukis, bukan fotografer.', 'Ada foto Zetta di arsipku, tetapi warnanya hilang. Aku harus mencampur cahaya dari awal.', [Z, 'Cahaya lebih mudah dilihat saat gelap. Mau kubuatkan malam? Tinggal suruh aku.']] },
      { k: 'ab', ab: 'malam', t: 'Minta Zetta membuat malam', bantu: 'Ketik "bikin malam" di kolom Zetta, atau ketuk wajah Zetta, pilih Langit, lalu Malam.' },
      { k: 'panel', f: () => PZ.rgb(), t: 'Campur warna di studio cahaya', pos: [122, 0, -152], aksi: 'Nyalakan studio cahaya', usai: () => { env.sky = 0; } },
      { k: 'prog', benda: 'plotter', t: 'Perbaiki program mesin cetak', bantu: 'Papan besarnya ada di ujung utara pabrik.', misi: { id: '5', soal: 'Cetak bendera: dua baris merah di atas, dua baris putih di bawah. Program lamanya mengandung bug.', sapa: 'Jangan langsung diubah. Jalankan dulu, lalu cari tempat salahnya.', awal: [B.u(2, B.u(6, B.a('cat', 'merah'), B.a('maju'))), B.u(2, B.u(6, B.a('cat', 'putih'), B.a('maju')))], ops: ['cat', 'maju', 'baris'], maks: 12, cek: () => { const i = samaWarna(); return i < 0 || `Petak baris ${1 + (i / 6 | 0)}, kolom ${1 + i % 6} belum cocok.`; }, contoh: [B.u(2, B.u(6, B.a('cat', 'merah'), B.a('maju')), B.a('baris')), B.u(2, B.u(6, B.a('cat', 'putih'), B.a('maju')), B.a('baris'))], petunjuk: ['Pakai Selangkah. Setelah kolom ke-6, ke mana mesinnya pergi?', 'Tambahkan baris baru setelah ulangi 6 selesai, tetapi masih di dalam ulangi 2. Lakukan di kedua bagian.'] } },
      { k: 'panel', f: () => PZ.resolusi(), t: 'Pasang foto lama di bingkai Rona', siapa: 'rona', aksi: 'Pilih resolusi foto' },
    ] },

  { nama: 'Paket paling cepat', ilmu: 'Paket data dan rute jaringan', tempat: 'terminal', ingat: 5, kartu: ['paket', 'router', 'internet', 'graf'],
    cerita: () => [['Bu Sandi', 'Kalian yang mengirim paket tadi? Kebetulan. Paket serupa keluar setiap pukul dua pagi, dari dalam komputer ini sendiri.', G.npc.sandi.g]],
    refl: { q: 'Mengapa pesan dipotong menjadi paket bernomor?', g: 'Supaya tiap paket bisa lewat jalur berbeda, disusun lagi sesuai nomor, dan kalau ada yang hilang cukup paket itu yang dikirim ulang.', p: [['Supaya bisa lewat banyak jalur dan disusun lagi sesuai nomornya.', 1], ['Supaya kurirnya punya lebih banyak pekerjaan.', 0, 'Kila pasti setuju, tetapi alasannya lebih penting: paket bisa berpencar lalu disusun lagi.'], ['Supaya pesannya tidak bisa dibaca siapa pun.', 0, 'Itu tugas penyandian. Memotong paket gunanya supaya pengiriman lancar.']] },
    langkah: [
      { k: 'bicara', siapa: 'kila', t: 'Temui Kila di Terminal Paket', baris: () => ['Cepat-cepat-cepat! Oh, kamu. Bagus, kamu punya motor cahaya.', 'Satu pesan tentang Zetta pecah menjadi empat paket di jalan raya. Tolong kumpulkan!', [Z, 'Aku bisa memanggil motornya. Tinggal bilang.']] },
      { k: 'ambil', t: 'Kumpulkan 4 paket di jalan raya', bantu: 'Panggil motor cahaya, lalu ikuti jalan ke utara menuju Pabrik Piksel.', butuh: 'kendaraan', benda: [['paket', [140, 1.9, -30]], ['paket', [140, 1.9, -66]], ['paket', [140, 1.9, -84]], ['paket', [140, 1.9, -108]]], r: 3.4, dapat: i => `Paket nomor ${[3, 1, 4, 2][i]}.` },
      { k: 'panel', f: () => PZ.rute(), t: 'Atur rute paket di ruang kendali', siapa: 'kila', aksi: 'Buka ruang kendali rute' },
      { k: 'kereta', ke: 'perpus', t: 'Naik kereta paket ke Perpustakaan Memori', bantu: 'Stasiunnya di ujung timur Terminal. Dekati relnya, lalu pilih Perpustakaan Memori.', siap: () => { if (!S.veh.includes('kereta')) { S.veh.push('kereta'); toast('Kereta paket data terbuka!'); } } },
    ] },

  { nama: 'Surat yang terkunci', ilmu: 'Sandi dan kata sandi yang kuat', tempat: 'perpus', ingat: 6, kartu: ['sandi', 'password', 'privasi', 'phishing', 'kombinasi'],
    refl: { q: 'Temanmu ingin memakai nama dan tahun lahirnya sebagai kata sandi. Apa saranmu?', g: 'Jangan, karena mudah ditebak. Pakai beberapa kata acak yang panjang, berbeda di tiap akun, dan jangan dibagikan.', p: [['Boleh, supaya mudah diingat.', 0, 'Mudah diingat olehmu, mudah juga ditebak orang lain. Nama dan tahun lahir dicoba paling awal.'], ['Pakai beberapa kata acak yang panjang, dan jangan dibagikan.', 1], ['Tulis di profil supaya tidak lupa.', 0, 'Kalau ditulis di profil, semua orang memegang kuncinya.']] },
    langkah: [
      { k: 'bicara', siapa: 'sandi', t: 'Temui Bu Sandi di Perpustakaan Memori', baris: () => ['Ssst. Catatan penghapusan ingatan Zetta ada di lemari terdalam. Lemarinya berkunci dua.', 'Kunci pertama sandi geser. Kunci kedua harus kamu buat sendiri, dan harus kuat.', [Z, 'Aku gugup. Bagaimana kalau pencurinya seseorang yang kita kenal?']] },
      { k: 'panel', f: () => PZ.caesar(), t: 'Buka pintu bersandi', pos: [-150, 0, -29.5], aksi: 'Putar roda sandi' },
      { k: 'panel', f: () => PZ.sandi(), t: 'Buat kata sandi untuk lemari ingatan', pos: [-124, 0, -29.5], aksi: 'Rakit kata sandi' },
      { k: 'panel', f: () => PZ.pesan(), t: 'Bantu Bu Sandi memilah pesan', siapa: 'sandi', aksi: 'Periksa kotak pesan' },
      { k: 'titik', t: 'Baca catatan di Inti Memori', pos: [-146, 0, 0], aksi: 'Baca catatan', f: async () => { await jendelaLog(); await zetta(['Penghapusnya Zetta. Itu aku? Zetta yang besar menghapus ingatannya sendiri?', 'Semua ingatan tentang kita dihapus paling akhir. Seolah-olah itu yang paling berat.', ['Bu Sandi', 'Di kolom alasan tertulis "memberi ruang". Ruang untuk apa? Mungkin Adik di Ruang Belajar AI bisa mencari fotonya.', G.npc.sandi.g]]); } },
    ] },

  { nama: 'Guru untuk Adik', ilmu: 'Cara AI belajar dan mengapa harus diperiksa', tempat: 'ai', ingat: 7, kartu: ['ai', 'salah_ai', 'data_latih', 'robot', 'badai'],
    refl: { q: 'Adik yakin 98%, tetapi tebakannya salah. Apa pelajarannya?', g: 'AI bisa keliru walaupun sangat yakin, karena ia hanya mengikuti pola dari contoh. Manusia harus memeriksa hasilnya.', p: [['Angka 98% berarti pasti benar.', 0, 'Angka itu hanya seberapa cocok polanya, bukan bukti bahwa tebakannya benar.'], ['AI tidak ada gunanya.', 0, 'Adik menebak hampir semuanya dengan tepat. AI berguna, asalkan hasilnya diperiksa.'], ['AI bisa yakin tetapi keliru, jadi manusia perlu memeriksa.', 1]] },
    langkah: [
      { k: 'bicara', siapa: 'tanya', t: 'Temui Bu Tanya di Ruang Belajar AI', baris: () => ['Selamat datang. Menurutmu, apa yang dilakukan AI saat belajar?', ['Adik', 'Aku tahu! Aku lihat contoh, lalu menebak! Kulkas itu Kak Zetta, kan?', G.npc.adik.g], [Z, 'Bukan. Tetapi terima kasih, kulkasnya tampan.'], 'Adik bisa mencari foto Zetta di ribuan berkas, asalkan contohnya baik. Tolong kumpulkan tiga foto contoh dulu.'] },
      { k: 'ambil', t: 'Kumpulkan 3 foto contoh', benda: [['foto', [-122, 1.3, -160]], ['foto', [-164, 1.3, -142]], ['foto', [-130, 1.3, -122]]], dapat: i => ['Foto Zetta saat senja.', 'Foto penanak nasi.', 'Foto bola merah.'][i] },
      { k: 'panel', f: () => PZ.latihan(), t: 'Latih Adik, lalu periksa tebakannya', pos: [-146, 0, -169.4], aksi: 'Buka buku contoh Adik' },
      { k: 'bicara', siapa: 'adik', t: 'Lihat apa yang ditemukan Adik', baris: () => ['Ketemu! Ini foto kalian berdua. Di belakangnya ada tulisan Kak Zetta.', ['Catatan Zetta', '"Badai besar diperkirakan datang. Data peringatan dini kota harus disimpan, tetapi memoriku penuh."', G.zetta], ['Catatan Zetta', `"Kota tidak boleh kehilangan peringatannya. Maka kuhapus ingatanku sendiri, satu tiap malam. Yang tentang ${aku()} paling akhir."`, G.zetta], [Z, 'Jadi tidak ada pencuri. Zetta mengosongkan dirinya supaya kota selamat.'], ['Bu Tanya', 'Niatnya baik, tetapi ia lupa bertanya kepada manusia. Ada cara yang tidak menghapus apa pun: ringkas datanya, lalu buat cadangan.', G.npc.tanya.g], pemain('Ayo ke Inti Memori. Kita bereskan bersama.')] },
    ] },

  { nama: 'Pulang', ilmu: 'Kompresi dan cadangan 3-2-1', tempat: 'perpus', kartu: ['kompresi', 'cadangan', 'memori'], langkah: [
    { k: 'ke', t: 'Kembali ke Inti Memori di Perpustakaan', bantu: 'Ruang AI dan Perpustakaan dihubungkan jalan ke selatan. Jalur cepat di peta juga bisa.', pos: [-143, 0, 0], r: 8 },
    { k: 'panel', f: () => PZ.kompres(), t: 'Mampatkan data supaya semuanya muat', pos: [-146, 0, 2], aksi: 'Nyalakan mesin mampat' },
    { k: 'panel', f: () => PZ.cadangan(), t: 'Simpan tiga salinan ingatan', pos: [-146, 0, -2], aksi: 'Atur tempat cadangan' },
    { k: 'titik', t: 'Pulihkan ingatan Zetta', pos: [-146, 0, 0], aksi: 'Pulihkan Zetta', f: akhir },
  ] },
];
const Run1 = r => { const p = Object.getPrototypeOf(r).one; return n => p.call(r, n); };

function jendelaLog() { return new Promise(res => { jendela('Catatan penghapusan', d => { d.innerHTML = `<table class="tk log"><tr><th>Waktu</th><th>Berkas</th><th>Penghapus</th></tr>${[['02.00, malam 1', 'Menara kartu', 'ZETTA'], ['02.00, malam 2', 'Buku dari belakang', 'ZETTA'], ['02.00, malam 9', 'Telepon untuk Nenek', 'ZETTA'], ['02.00, malam 24', `Nama ${aku()}`, 'ZETTA']].map(r => `<tr>${r.map(c => `<td>${c}</td>`).join('')}</tr>`).join('')}</table><p><b>Alasan:</b> memberi ruang.</p>`; const b = el('button', 'Tutup catatan', 'bt ok'); b.onclick = () => tutup(); d.append(b); }, { tutup: () => res() }); }); }

async function akhir() {
  G.adegan = true; sfx('ingat'); spark(v3(-152, 5, 0), LC, 120, 9, 1.8); env.rainbow = 40; await wait(1.4); await zetta(['Semua data peringatan sudah masuk, dan masih ada ruang untuk kenangan.', 'Salinannya ada di tiga tempat. Tidak perlu ada yang dihapus lagi.', 'Sekarang ayo pulang. Aku ingin melihat wajahku sendiri.'], 'Pulang');
  await G.pindah(-1.5, 0, 599, Math.PI); mood('think', 3); await wait(1.2); mood('love', 60); sfx('menang'); spark(G.besar.position.clone().add(v3(0, 1, 0)), LC, 90, 6, 1.5); emote(G.P.g, 'cheer', 3); const b = G.besar;
  await kata('Zetta', '', [`Mencari "${aku()}".`, `Ditemukan. ${aku()}! Kamu yang berbisik "jangan korslet, ya".`, warga('banyu', 'Zetta, kenapa kamu tidak bilang kalau memorimu penuh?'), 'Kupikir aku harus menyelesaikannya sendiri. Ternyata aku keliru, dengan sangat yakin.', pemain('Lain kali tanya dulu. Kita kan tim.'), 'Baik. Kusimpan itu di tiga tempat.', warga('banyu', 'Data badai sudah lengkap. Peringatan sampai ke semua rumah tepat waktu. Kota aman, berkat kalian.'), [Z, 'Lalu aku? Salinan cadangan tetap ikut berpetualang, kan?']], 'Tentu saja', b);
  S.tamat = true; G.adegan = false; save(true); await layarTamat();
}
function layarTamat() { return new Promise(res => jendela('Ingatan pulang, kota aman', d => { d.innerHTML = `<p>Kamu menyelesaikan semua misi STEM City 7.</p><div class="gd tm"><div class="kt ada"><b>${S.mem.length} dari 24</b><small>ingatan pulih</small></div><div class="kt ada"><b>${S.bugs}</b><small>bug diperbaiki</small></div><div class="kt ada"><b>${S.cards.length}</b><small>kartu ilmu dibaca</small></div></div><p>${S.mem.length < 24 ? `Masih ada ${24 - S.mem.length} ingatan tersembunyi. Komputer kota tetap terbuka: cari sisanya, program benda sesukamu, dan bangun apa pun.` : 'Semua ingatan sudah kembali. Komputer kota sekarang taman bermainmu.'}</p><p class="kecil">Pengembang: @mtamim</p>`; const b = el('button', 'Jelajahi dengan bebas', 'bt ok'); b.id = 'tmL'; b.onclick = () => tutup(); d.append(b); }, { tutup: () => res() })); }

/* ---------- memulihkan ingatan ---------- */
export function pulih(i) {
  if (S.mem.includes(i)) return Promise.resolve(); S.mem.push(i); save(true); hud(); zettaParts(G.zetta); zettaParts(G.besar); lampion(); xp(25); sfx('ingat'); mood('love', 6); spark(G.zetta.position.clone().add(v3(0, .4, 0)), [LC[i % 8], '#ffffff'], 60, 5, 1.2); const m = INGATAN[i], baru = G.kemampuanBaru?.() || [];
  return new Promise(res => jendela('Ingatan pulih', d => { d.innerHTML = `<div class="ingat" style="--w:${LC[i % 8]}"><h3>${esc(m[0])}</h3><p class="kn">${esc(m[1])}</p><p class="fk"><b>Fakta teknologi</b>${esc(m[2])}</p></div>${baru.length ? `<p>Zetta sekarang bisa: <b>${baru.map(esc).join(', ')}</b>.</p>` : ''}<p class="kecil">${S.mem.length} dari 24 ingatan</p>`; const b = el('button', 'Simpan ingatan', 'bt ok'); b.id = 'ingL'; b.onclick = () => tutup(); d.append(b); }, { small: 1, tutup: async () => { res(); if (S.mem.length === 24) lengkap(); } }));
}
async function lengkap() { await wait(1); if (G.dialog || G.modal) await sepi(); env.sky = 2; env.aurora = 90; G.kembang = 20; await zetta(['Dua puluh empat. Semuanya sudah kembali.', 'Dulu kukira ingatan itu cuma data. Ternyata yang membuatnya berharga adalah siapa yang ada di dalamnya.', S.tamat ? 'Kalau suatu hari aku lupa lagi, kamu tahu caranya: tiga salinan, dua tempat, satu yang jauh.' : 'Tinggal satu tugas lagi: membawa semuanya pulang.']); }
export const sepi = async () => { while (G.dialog || G.modal || G.editor || G.adegan) await wait(.25); };

/* ---------- ceritakan kepada Zetta ---------- */
export function refleksi(R) {
  return new Promise(res => { let dapat = 0; jendela('Ceritakan kepada Zetta', d => {
    const kepala = `<p class="tny">${esc(R.q)}</p>`, lanjut = s => { S.refl.push([S.m, dapat]); save(); const b = el('button', 'Lanjut', 'bt ok'); b.id = 'rfL'; b.onclick = () => tutup(); d.append(b); b.focus({ preventScroll: true }); };
    const pilihan = () => { d.innerHTML = kepala; const g = el('div', '', 'pil tg'), f = el('p', '', 'fb'); f.setAttribute('role', 'status'); let salah = 0; shuffle(R.p).forEach(p => { const b = el('button', esc(p[0])); if (p[1]) b.dataset.ok = 1; b.onclick = () => { if (p[1]) { dapat = salah ? 2 : 3; sfx('ya'); xp(salah ? 10 : 20); g.querySelectorAll('button').forEach(q => q.disabled = true); b.classList.add('on'); f.className = 'fb o'; f.textContent = 'Aku paham sekarang. ' + R.g; lanjut(); } else { salah++; sfx('salah'); b.disabled = true; f.className = 'fb b'; f.textContent = p[2]; } }; g.append(b); }); d.append(g, f); };
    if (!S.ai) return pilihan();
    d.innerHTML = kepala + '<p class="kecil">Jawab dengan kalimatmu sendiri. JEV menilai apakah gagasannya tepat, bukan ejaannya. Penilaiannya bisa keliru.</p>'; const t = el('textarea'); t.className = 'inp'; t.rows = 3; t.maxLength = 300; t.setAttribute('aria-label', 'Jawabanmu'); const row = el('div', '', 'row'), k = el('button', 'Kirim ke Zetta', 'bt ok'), p = el('button', 'Pilih jawaban saja', 'bt l'), f = el('p', '', 'fb'); f.setAttribute('role', 'status'); row.append(k, p); d.append(t, row, f); p.onclick = pilihan;
    k.onclick = async () => { const s = t.value.trim(); if (s.length < 4) { f.textContent = 'Tulis sedikit lebih panjang, ya.'; return; } const bahaya = periksaAman(s); if (bahaya) { f.className = 'fb b'; f.textContent = bahaya; return; } k.disabled = true; f.className = 'fb'; f.textContent = 'Zetta sedang mencerna jawabanmu...'; try { const n = await nilai(R.q, R.g, s); if (!f.isConnected) return; dapat = n; if (n >= 2) { sfx('ya'); xp(n >= 3 ? 25 : 18); f.className = 'fb o'; f.textContent = (n >= 3 ? 'Jelas sekali! ' : 'Hampir lengkap. ') + 'Bandingkan dengan catatanku: ' + R.g; row.remove(); t.disabled = true; lanjut(); } else { k.disabled = false; f.className = 'fb b'; f.textContent = 'Menurut JEV gagasannya belum pas. Coba tambahkan alasannya, atau pilih dari jawaban yang ada.'; } } catch (e) { console.info('JEV:', e.message); if (f.isConnected) { toast('JEV belum menjawab. Kita pakai pilihan jawaban.'); pilihan(); } } };
  }, { lock: 1, tutup: () => res() }); });
}

/* ---------- mesin langkah ---------- */
let cur = null; const JENIS = {
  cerita: { aksi: () => null, async mulai(c) { await sepi2(); if (cur !== c) return; await c.L.f(); if (cur === c) lanjut(); } },
  bicara: { aksi: c => { const n = c.L.siapa === 'besar' ? { g: G.besar } : G.npc[c.L.siapa]; return { pos: n.g.getWorldPosition(c.v), r: 4, g: n.g, t: `Bicara dengan ${c.L.siapa === 'besar' ? 'Zetta' : WARGA[c.L.siapa].nama}`, fn: async () => { const w = c.L.siapa === 'besar' ? { nama: 'Zetta', peran: '' } : WARGA[c.L.siapa]; await kata(w.nama, w.peran, c.L.baris(), 'Baik', n.g); if (cur === c) lanjut(); } }; } },
  ke: { aksi: c => ({ pos: c.v.set(...c.L.pos), r: 0 }), tick: c => { if (Math.hypot(G.P.pos.x - c.L.pos[0], G.P.pos.z - c.L.pos[2]) < c.L.r && !G.adegan) lanjut(); } },
  titik: { aksi: c => ({ pos: c.v.set(...c.L.pos), r: 3.4, t: c.L.aksi, fn: async () => { await c.L.f(); if (cur === c) lanjut(); } }) },
  panel: { aksi: c => ({ pos: c.L.siapa ? c.v.copy(G.npc[c.L.siapa].g.position) : c.v.set(...c.L.pos), r: 4, t: c.L.aksi, fn: async () => { if (await c.L.f() && cur === c) lanjut(); } }) },
  ab: { aksi: () => null, tick: () => {} },
  ambil: { mulai(c) { c.g = c.L.benda.map(([k, p], i) => { const g = taruh(k, p); g.userData.i = i; g.visible = !S.dapat?.includes(i); return g; }); }, aksi: c => { let b = null, d = 1e9; for (const g of c.g) if (g.visible) { const q = g.position.distanceTo(G.P.pos); if (q < d) { d = q; b = g; } } return b && { pos: c.v.copy(b.position).setY(b.userData.y - 1), r: 0 }; },
    tick(c, dt) { const r = (c.L.r || 2.4) + (G.P.ride ? 1 : 0); for (const g of c.g) if (g.visible) { g.rotation.y += dt * 1.6; g.position.y = g.userData.y + Math.sin(G.t * 2.4 + g.userData.i) * .15; if (Math.hypot(g.position.x - G.P.pos.x, g.position.z - G.P.pos.z) < r && Math.abs(g.position.y - G.P.pos.y) < 5) { g.visible = false; (S.dapat ||= []).push(g.userData.i); save(); sfx('ambil'); spark(g.position, ['#ffd02e', '#ffffff'], 30, 5); toast(c.L.dapat(g.userData.i)); papan(); if (c.g.every(q => !q.visible)) { S.dapat = []; return lanjut(); } } } }, bersih: c => { c.g.forEach(g => g.removeFromParent()); S.dapat = []; }, hit: c => [c.g.filter(g => !g.visible).length, c.g.length] },
  prog: { mulai(c) { const t = c.t = TH[c.L.benda]; autoStop(t); if (c.L.misi.conds === null) c.L.misi.conds = t.conds; t.beku = false; t.misi = c.L.misi; if (t.susun) t.susun(c.L.susun); else t.reset(false); c.d = v3(...({ gerbang: [0, 0, 94], menara: [0, 0, -22.5], loopi: [25.4, 0, 29], jembatan: [68, 0, 3], palang: [136, 0, -44], kiko: [148, 0, 9.4], plotter: [140, 0, -166] }[c.L.benda])); }, aksi: c => ({ pos: c.v.copy(c.d), r: 5.5, t: `Program ${c.t.nama}`, fn: () => bukaBenda(c.t) }), bersih: c => { const t = c.t; t.misi = null; t.selesai = true; if (t.susun) t.susun(null); else t.reset(true); } },
  bit: { mulai: bitMulai, tick: bitTick, aksi: c => ({ pos: c.v.set(0, 0, -10), r: 0 }), bersih: c => { c.grup.removeFromParent(); S.bit = 0; }, hit: c => [c.n, c.L.target.length] },
  kereta: { aksi: c => { if (G.P.ride?.k === 'kereta') return null; let d = 1e9; for (const k in STASIUN) { const [x, z] = STASIUN[k].p, q = Math.hypot(x - G.P.pos.x, z - G.P.pos.z); if (q < d) { d = q; c.v.set(x, 0, z); } } return { pos: c.v, r: 0 }; }, tick: c => { if (!G.P.ride && lokasi(G.P.pos) === c.L.ke) lanjut(); } },
};
const sepi2 = async () => { while (G.dialog || G.modal || G.mulai) await wait(.1); };

// Bit: ubin 16-8-4-2-1 di lapangan menara
function bitMulai(c) {
  const g = c.grup = new T.Group(); G.scene.add(g); c.n = S.bit || 0; c.ub = [16, 8, 4, 2, 1].map((v, i) => { const x = -8 + i * 4, m = mesh(geo.box(3.4, .16, 3.4, .06), '#ffffff', x, .1, -10, { p: g, em: '#ff9124', ei: 0 }), tx = textTex(null, 128, 128), l = new T.Mesh(new T.PlaneGeometry(2.6, 2.6), new T.MeshBasicMaterial({ map: tx, transparent: true })); l.rotation.x = -Math.PI / 2; l.position.set(x, .2, -10); g.add(l); return { v, x, m, tx, on: false, inj: false }; });
  c.tx = textTex(null, 1024, 400); const p = new T.Mesh(new T.PlaneGeometry(15, 5.86), new T.MeshBasicMaterial({ map: c.tx, transparent: true, toneMapped: false })); p.position.set(0, 7.2, -19); g.add(p); for (const s of [-1, 1]) mesh(geo.cyl(.14, .14, 4.5, 10), '#8d9ad0', s * 6, 2.2, -19.1, { p: g }); bitGambar(c);
}
const bitJumlah = c => c.ub.reduce((s, u) => s + (u.on ? u.v : 0), 0);
function bitGambar(c) {
  if (cur === c) papan();
  c.ub.forEach(u => { u.m.material.color.set(u.on ? '#ff9124' : '#ffffff'); u.m.material.emissiveIntensity = u.on ? .5 : 0; u.tx.redraw((x, W) => { x.fillStyle = '#1b2a5c'; x.textAlign = 'center'; x.font = '700 64px Unbounded'; x.fillText(u.v, W / 2, 66); x.font = '700 34px Atkinson'; x.fillText(u.on ? '1 nyala' : '0 padam', W / 2, 110); }); });
  const j = bitJumlah(c), t = c.L.target[c.n]; c.tx.redraw((x, W, H) => { x.fillStyle = '#fff'; x.beginPath(); x.roundRect(0, 0, W, H, 44); x.fill(); x.fillStyle = '#1b2a5c'; x.textAlign = 'center'; x.font = '700 66px Unbounded'; x.fillText(`Buat bilangan ${t}`, W / 2, 104); x.font = '700 110px Unbounded'; c.ub.forEach((u, i) => { x.fillStyle = u.on ? '#ff9124' : '#c3cce6'; x.fillText(u.on ? '1' : '0', 232 + i * 140, 250); }); x.fillStyle = '#1b2a5c'; x.font = '700 50px Atkinson'; const a = c.ub.filter(u => u.on).map(u => u.v); x.fillText(`${a.join(' + ') || '0'}${a.length > 1 ? ' = ' + j : ''}`, W / 2, 348); });
}
function bitTick(c) {
  if (c.jeda) return; const p = G.P.pos; for (const u of c.ub) { const di = Math.abs(p.x - u.x) < 1.6 && Math.abs(p.z + 10) < 1.6 && p.y < 1.2; if (di && !u.inj) { u.on = !u.on; sfx(u.on ? 'jalan' : 'klik'); u.m.position.y = .04; bitGambar(c); if (bitJumlah(c) === c.L.target[c.n]) { bitBenar(c); u.inj = true; return; } } if (!di) u.m.position.y = .1; u.inj = di; }
}
async function bitBenar(c) { c.jeda = true; const t = c.L.target[c.n]; sfx('ya'); spark(v3(0, 4, -12), ['#ff9124', '#ffd02e', '#ffffff'], 70, 7, 1.2); emote(G.npc.satu.g, 'cheer', 2); c.n++; S.bit = c.n; save(); papan(); zkata(`${t} dalam biner adalah ${t.toString(2)}.${c.n < c.L.target.length ? ' Sekarang bilangan berikutnya.' : ' Kamu sudah membaca bahasa komputer!'}`); await wait(2.2); if (cur !== c) return; c.jeda = false; if (c.n >= c.L.target.length) return lanjut(); bitGambar(c); }

/* ---------- keadaan dunia menurut kemajuan ---------- */
const sudah = (m, s = 0) => S.m > m || (S.m === m && S.s > s);
export function keadaan() {
  const f = (t, selesai) => { t.beku = !selesai && !t.misi; if (t.selesai !== selesai && !t.misi) { t.selesai = selesai; autoStop(t); t.reset(!selesai ? false : true); } };
  f(TH.gerbang, sudah(1, 4)); f(TH.jembatan, sudah(3, 3)); f(TH.palang, sudah(4, 2)); f(TH.pintu, sudah(5, 9)); G.zetta.visible = sudah(0, 2);
}
export const langkah = () => cur && { ...cur, tempat: tempatLangkah() };
const tempatLangkah = () => { if (!cur) return null; const a = JENIS[cur.L.k].aksi(cur); return a?.pos ? lokasi(a.pos) : null; };
export const aksiMisi = () => { if (!cur || G.adegan) return null; return JENIS[cur.L.k].aksi(cur); };
export function misiTick(dt) { if (cur && !G.mulai) JENIS[cur.L.k].tick?.(cur, dt); }
export function papan() {
  const M = MISI[S.m]; if (!M || !cur) { $('mNo').textContent = 'Jelajah bebas'; $('mT').textContent = S.mem.length < 24 ? 'Cari ingatan tersembunyi' : 'Kota ini milikmu'; $('mO').textContent = S.mem.length < 24 ? `${24 - S.mem.length} pecahan masih tersembunyi. Minta Zetta memindai.` : 'Program benda, bangun kota, dan jawab teka-teki.'; return; }
  const h = JENIS[cur.L.k].hit?.(cur); $('mNo').textContent = S.m === 0 ? 'Awal cerita' : S.m === 9 ? 'Misi akhir' : `Misi ${S.m} dari 8`; $('mT').textContent = M.nama; $('mO').textContent = cur.L.k === 'bit' && !cur.jeda && cur.ub ? `Buat bilangan ${cur.L.target[cur.n]}. Jumlah ubin menyala: ${bitJumlah(cur)} (${h[0]}/${h[1]})` : cur.L.t + (h ? ` (${h[0]}/${h[1]})` : '');
}
export function mulaiLangkah() {
  const M = MISI[S.m]; if (!M) { cur = null; G.tujuan = null; keadaan(); papan(); return; }
  const L = M.langkah[S.s], c = cur = { L, M, v: v3() }; keadaan(); L.siap?.(); JENIS[L.k].mulai?.(c); papan();
}
async function lanjut() {
  const c = cur; if (!c) return; cur = null; G.tujuan = null; JENIS[c.L.k].bersih?.(c); c.L.usai?.(); S.s++; if (c.L.k !== 'cerita') xp(12); const M = c.M;
  if (S.s < M.langkah.length) { save(true); mulaiLangkah(); return; }
  S.s = M.langkah.length - 1; await selesaiMisi(M);
}
async function selesaiMisi(M) {
  await sepi(); G.adegan = true; const m = S.m; emote(G.P.g, 'cheer', 2); if (m) sfx('menang'); if (M.refl) await refleksi(M.refl); if (M.cerita) await zetta(M.cerita().map(b => b), 'Hm...'); (M.kartu || []).forEach(k => kartu(k)); S.m++; S.s = 0; S.dapat = []; G.adegan = false; if (M.hadiah && !S.veh.includes(M.hadiah)) S.veh.push(M.hadiah); save(true);
  if (M.ingat !== undefined) await pulih(M.ingat); if (M.hadiah) { spanduk(KENDARAAN[M.hadiah].n + ' terbuka!', KENDARAAN[M.hadiah].d); } else if (S.m < 10 && m) spanduk(MISI[S.m].nama, MISI[S.m].ilmu); await M.usai?.(); xp(m ? 50 : 10); mulaiLangkah(); if (S.m < 10 && m) setTimeout(() => { if (!G.dialog && !G.modal) zkata(`Berikutnya: ${MISI[S.m].langkah[0].t.toLowerCase().replace(/^./, x => x.toUpperCase())}.`, arahOpsi()); }, 3600);
}
export const arahOpsi = () => { const t = tempatLangkah(); return t && t !== lokasi(G.P.pos) && S.buka.includes(t) ? [{ t: 'Antar aku ke sana', fn: () => G.pergi(t) }] : []; };
export function bukaBenda(t) { G.buka(t, () => { if (cur?.t === t) lanjut(); }); }
export function petunjukMisi() { if (!cur) return S.mem.length < 24 ? { t: `Semua misi selesai. Masih ada ${24 - S.mem.length} ingatan tersembunyi. Mau kupindai?`, o: [{ t: 'Pindai', fn: () => G.pindaiZ() }] } : 'Semua sudah selesai. Coba program air mancur atau buat bangunan baru.'; G.sorot = 12; return { t: cur.L.bantu || `Tujuan kita: ${cur.L.t.toLowerCase()}. Ikuti tiang cahaya.`, o: arahOpsi() }; }
export const butuh = () => cur?.L.ab || cur?.L.butuh || null;
export const abSelesai = id => { if (cur?.L.k === 'ab' && cur.L.ab === id) { const c = cur; setTimeout(() => cur === c && lanjut(), 1500); } };
export const loncat = async (m, s = 0) => { if (cur) { JENIS[cur.L.k].bersih?.(cur); cur.L.usai?.(); } S.m = m; S.s = s; S.dapat = []; mulaiLangkah(); };
export { lanjut as lanjutUji };
