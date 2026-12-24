// Cerita "Misteri Kabut Glitch": data misi + mesin langkah.
import * as THREE from 'three';
import { G, R } from './kit.js';
import { S, simpan } from './save.js';
import { TITIK, benda, tanah, rute, PITCH } from './world.js';
import { bunyi } from './audio.js';
import { TEKA, jelaskan } from './puzzles.js';
import { AKSI } from './brain.js';

const T = TITIK, zt = (...l) => l.map(x => Array.isArray(x) ? x : ['zetta', x]);
export const TOKOH_KOTA = {
  sari: { nama: 'Bu Sari', peran: 'petani kota yang sabar', di: [T.kebun[0] - 3, T.kebun[1] - 6], rupa: { kulit: '#d9a06f', baju: '#6fae4e', celana: '#6b4f3a', rok: true, gaya: 'kerudung', jilbab: '#ffe08a' }, diri: 'Aku Bu Sari. Setiap pagi kebun ini mengirim sayur untuk seluruh kota.', kerja: 'Aku merawat tanaman dengan sensor kelembapan tanah. Kalau tanah kering, sensornya mengirim pesan.', ahli: 'fotosintesis' },
  bima: { nama: 'Pak Bima', peran: 'insinyur lalu lintas yang teliti', di: [T.lalin[0] + 3, T.lalin[1] + 1], rupa: { kulit: '#b97a4e', baju: '#ff8f3f', celana: '#33464b', topi: '#ffc93c' }, diri: 'Saya Bima, penjaga irama lampu kota.', kerja: 'Saya mengatur jeda lampu dengan matematika, supaya mobil dan pejalan kaki sama-sama aman.', ahli: 'fpb_kpk' },
  laras: { nama: 'Kak Laras', peran: 'teknisi energi yang bersemangat', di: [T.angin[0] + 4, T.angin[1] + 3], rupa: { kulit: '#e2ad7c', baju: '#3f8ff0', celana: '#24506b', gaya: 'sanggul', garis: '#ffc93c' }, diri: 'Aku Laras! Aku suka sekali memanjat turbin.', kerja: 'Tugasku menjaga angin, air, dan surya supaya listrik kota selalu cukup.', ahli: 'turbin' },
  maya: { nama: 'Dokter Maya', peran: 'dokter yang ramah', di: [T.rs[0] + 3, T.rs[1] - 1], rupa: { kulit: '#d9a06f', baju: '#2fbf83', celana: '#33464b', jas: true, gaya: 'kerudung', jilbab: '#cfe6e0' }, diri: 'Saya Dokter Maya. Kalau kamu lelah, istirahat dan minum air dulu, ya.', kerja: 'Kami merawat warga dan mengirim obat dengan kendaraan listrik.', ahli: 'jantung' },
  arka: { nama: 'Profesor Arka', peran: 'ahli roket dan bintang yang jenaka', di: [T.antariksa[0] + 6, T.antariksa[1] + 8], rupa: { kulit: '#b97a4e', baju: '#8d6ae0', celana: '#5d4a3a', jas: true, rambut: '#d8d8d2', gaya: 'keriting', kacamata: true }, diri: 'Arka! Umurku enam puluh, tetapi di Merkurius aku sudah hampir dua ratus lima puluh!', kerja: 'Aku menyiapkan satelit Bintang Nusa. Tinggal menunggu hitungannya tepat.', ahli: 'aksi_reaksi' },
  karto: { nama: 'Mbah Karto', peran: 'penjaga pabrik tua yang suka bercerita', di: [T.pabrik[0] - 4, T.pabrik[1]], rupa: { kulit: '#8d5a3a', baju: '#9a6a45', celana: '#3c3a36', topi: '#5d4a3a', rambut: '#d8d8d2' }, diri: 'Mbah sudah menjaga pabrik ini sejak robot masih sebesar lemari.', kerja: 'Dulu di sini robot pertama kota dirakit. Sekarang sepi, tapi malam-malam temboknya suka menyala.', ahli: 'robot' },
  nino: { nama: 'Nino', peran: 'anak kecil sahabat tokoh utama yang ingin tahu', di: [T.plaza[0] + 6, T.plaza[1] + 2], rupa: { kulit: '#e2ad7c', baju: '#ffc93c', celana: '#3f8ff0', pendek: true, skala: .78 }, diri: 'Aku Nino! Kalau besar aku mau jadi penjinak robot.', kerja: 'Aku mencari kristal STEM! Katanya ada 24 di seluruh kota.', ahli: 'dinosaurus' },
};
const h = i => 'TOLONG'[i];
export const MISI = [
  { id: 'bangun', judul: 'Bangunkan Zetta', tempat: 'rumah', ilmu: 'Listrik dan baterai', langkah: [
    { t: 'cerita', baris: [['zetta', 'Hoaaam... dayaku... tinggal satu persen...'], ['aku', 'Zetta! Kamu kenapa? Semalam baik-baik saja.'], ['zetta', 'Ada kabut aneh... menyedot baterai... Tolong carikan tiga sel daya. Aku mencium... eh, mendeteksi... di sekitar sini.']] },
    { t: 'ambil', kata: 'Kumpulkan 3 sel daya di sekitar rumah', titik: [[-32, -4], [-4, -40], [-56, -6]], benda: 'sel', bantu: 'Ikuti tiang cahaya kuning. Gerak dengan WASD atau panah, Shift untuk berlari.' },
    { t: 'teka', id: 'sirkuit', kata: 'Rakit rangkaian daya Zetta', usai: () => { G.zettaLemas = false; G.zetta.beraksi(null, 1.2); } },
    { t: 'cerita', baris: zt('Beep! Aku bangun! Terima kasih, sahabat.', 'Sekarang aku bisa membantumu. Aku mengerti kalimat biasa, jadi bicara saja seperti kepada teman.') },
    { t: 'perintah', apa: 'apa saja', kata: 'Coba beri Zetta perintah pertamamu', contoh: ['buatkan hujan dong', 'ubah jadi malam', 'aku mau jaket ungu'], bantu: 'Tekan T atau ketuk kotak tulis di bawah, lalu ketik apa saja. Contoh: "tolong buat hujan".' },
    { t: 'pergi', ke: T.inti, kata: 'Pergi ke menara Inti Nusa', bantu: 'Ikuti panah di jalan. Kalau capek, minta aku memanggil mobil.' },
    { t: 'cerita', baris: [['zetta', 'Gawat. Delapan kristal Inti Nusa padam semua. Tanpa mereka, sistem kota kacau satu per satu.'], ['nino', 'Kata orang ini ulah Kabut Glitch! Hiii.'], ['zetta', 'Setiap masalah pasti punya sebab. Mari kita selidiki seperti ilmuwan: amati, duga, uji.'], ['zetta', `Lihat, ada kepingan huruf tertinggal di sini: "${h(0)}". Simpan, siapa tahu penting.`]] }] },
  { id: 'kebun', judul: 'Kebun yang Haus', tempat: 'kebun', ilmu: 'Volume, siklus air, fotosintesis', langkah: [
    { t: 'pergi', ke: T.kebun, kata: 'Temui Bu Sari di Kebun Kota' },
    { t: 'cerita', baris: [['sari', 'Syukurlah kalian datang! Kabut itu mematikan penyiram. Tanamanku layu semua.'], ['zetta', 'Pertama, kita hitung dulu kebutuhan airnya.']] },
    { t: 'teka', id: 'tangki', kata: 'Hitung air untuk tangki', usai: () => benda.isiTangki(2 / 3) },
    { t: 'perintah', apa: ['hujan'], kata: 'Minta Zetta menurunkan hujan', contoh: ['tolong turunkan hujan'], bantu: 'Kebun perlu disiram dari langit. Perintahkan aku!', usai: () => G.tumbuh(.45) },
    { t: 'tunggu', d: 5, kata: 'Biarkan akar minum air hujan...' },
    { t: 'cerita', baris: [['sari', 'Akarnya minum! Tetapi daunnya masih pucat. Sepertinya ada yang kurang.'], ['zetta', 'Tanaman tidak hanya perlu air. Mendungnya menghalangi sesuatu yang penting.']] },
    { t: 'perintah', apa: ['cerah', 'siang'], kata: 'Beri tanaman yang masih kurang', contoh: ['cerahkan langitnya'], bantu: 'Daun memasak dengan cahaya. Mendung dan malam menghalanginya.', usai: () => G.tumbuh(1) },
    { t: 'teka', id: 'fotosintesis', kata: 'Pilih bahan masakan daun' },
    { t: 'teka', bebas: { tanya: 'Mengapa tanaman di ruangan gelap lama-lama layu, padahal disiram setiap hari?', kunci: 'Tanpa cahaya, tanaman tidak bisa berfotosintesis, jadi tidak bisa membuat makanan (gula) untuk energinya.', kata: ['cahaya|matahari|sinar|gelap', 'fotosintesis|makan|masak|gula|energi'], mapel: 'Biologi', topik: 'fotosintesis' }, kata: 'Jelaskan temuanmu' },
    { t: 'cerita', baris: [['sari', 'Kebunku hidup lagi! Bawalah ini. Tadi pagi kutemukan di antara wortel.'], ['zetta', `Kepingan huruf lagi: "${h(1)}". Kabut yang suka meninggalkan huruf? Menarik.`]] }] },
  { id: 'lampu', judul: 'Lampu Kota Kacau', tempat: 'lalin', ilmu: 'KPK dan algoritma', langkah: [
    { t: 'pergi', ke: T.lalin, kata: 'Temui Pak Bima di Menara Lalin' },
    { t: 'cerita', baris: [['bima', 'Semua lampu berkedip kuning! Untung mobil kota otomatis melambat, tapi lama-lama macet.'], ['zetta', 'Tiga pengatur di persimpangan perlu diperbaiki. Dekati, lalu suruh aku memperbaikinya.']] },
    { t: 'perbaiki', id: 'lampu', kata: 'Perbaiki 3 pengatur lampu', titik: [[7.8, 71.8], [-71.8, 56.2], [71.8, 7.8]], bantu: 'Dekati pengatur yang berasap, lalu katakan "perbaiki ini" atau tekan E.' },
    { t: 'teka', id: 'kpk', kata: 'Samakan irama lampu', usai: () => { G.lalin.kacau = false; } },
    { t: 'cerita', baris: [['bima', 'Lampunya serempak! Satu lagi: robot pembersih terjebak di gudang. Bisa kalian programkan jalannya?']] },
    { t: 'teka', id: 'kode', kata: 'Program robot pembersih' },
    { t: 'cerita', baris: [['bima', 'Hebat! Robot itu membawa sesuatu di sapunya.'], ['zetta', `Huruf "${h(2)}". T, O, L... Sepertinya ini sebuah kata.`]] }] },
  { id: 'jembatan', judul: 'Jembatan Cahaya', tempat: 'antariksa', ilmu: 'Teorema Pythagoras', langkah: [
    { t: 'pergi', ke: [234, 0], kata: 'Periksa jembatan di timur kota' },
    { t: 'cerita', baris: [['arka', '(lewat radio) Halo, halo! Di sini Profesor Arka. Jembatan putus dan aku terjebak di Pelabuhan Antariksa!'], ['arka', 'Teh sih banyak. Tetapi kue sudah habis. Ini darurat!'], ['zetta', 'Aku bisa menenun jembatan dari cahaya, asalkan panjang kabelnya tepat.']] },
    { t: 'teka', id: 'jembatan', kata: 'Hitung panjang kabel' , usai: () => G.bukaJembatan() },
    { t: 'tunggu', d: 3.5, kata: 'Zetta menenun jembatan...' },
    { t: 'pergi', ke: T.antariksa, kata: 'Seberangi jembatan ke Pelabuhan Antariksa' },
    { t: 'cerita', baris: [['arka', 'Kalian menghitungnya sendiri? Pythagoras pasti bangga! Eh, kalian tidak membawa kue?'], ['zetta', 'Lain kali, Profesor. Ada huruf di sini?'], ['arka', `Ada, menempel di teropongku: "${h(3)}". Kukira kotoran burung.`]] }] },
  { id: 'energi', judul: 'Malam Tanpa Listrik', tempat: 'angin', ilmu: 'Energi terbarukan', langkah: [
    { t: 'atur', fn: () => { G.padam = 1; if (G.langit.malam < .9) G.langit.aturJam(20.5); benda.turbin.forEach((x, i) => { x.rusak = i > 0 && i < 4; }); } },
    { t: 'cerita', baris: [['zetta', 'Seluruh kota gelap! Aku menyalakan senterku. Tenang, aku di sampingmu.'], ['laras', '(lewat radio) Di sini Laras, Pantai Angin! Tiga turbin berhenti. Kemari!']] },
    { t: 'pergi', ke: T.angin, kata: 'Temui Kak Laras di Pantai Angin' },
    { t: 'cerita', baris: [['laras', 'Kabutnya membuat tiga turbin macet. Zetta bisa memperbaikinya kalau dekat.']] },
    { t: 'perbaiki', id: 'turbin', kata: 'Perbaiki 3 turbin angin', titik: [[-48, -212], [0, -217], [48, -212]].map(([x]) => [x, -213.5]), bantu: 'Dekati kaki turbin yang diam, lalu suruh aku memperbaikinya.', satu: i => { benda.turbin[i + 1].rusak = false; } },
    { t: 'perintah', apa: ['angin', 'hujan'], kata: 'Turbin siap, tetapi udaranya tenang. Apa yang dibutuhkan?', contoh: ['tiupkan angin kencang'], bantu: 'Turbin mengubah gerak udara menjadi listrik. Jadi kita butuh...' },
    { t: 'teka', id: 'energi', kata: 'Susun energi malam', usai: () => { G.padam = 0; bunyi('menang'); } },
    { t: 'cerita', baris: [['laras', 'Lihat, kota menyala lagi! Dan tanpa asap sedikit pun.'], ['laras', `Oh ya, ini tersangkut di baling-baling: "${h(4)}".`], ['zetta', 'T, O, L, O, N... Tunggu. Ini bukan ancaman. Ini permintaan.']] }] },
  { id: 'kurir', judul: 'Kurir Penyelamat', tempat: 'rs', ilmu: 'Kecepatan, jarak, waktu', langkah: [
    { t: 'pergi', ke: T.rs, kata: 'Temui Dokter Maya di Rumah Sakit' },
    { t: 'cerita', baris: [['maya', 'Seorang peneliti di Observatorium butuh obat asmanya. Drone kurir tidak bisa terbang karena kabut.'], ['maya', 'Kalian bisa mengantar? Hitung dulu lajunya, supaya cepat tetapi tetap aman.']] },
    { t: 'teka', id: 'kecepatan', kata: 'Hitung laju kurir' },
    { t: 'naik', kata: 'Panggil kendaraan dan naiki', bantu: 'Katakan "panggil mobil", lalu tekan F untuk naik.' },
    { t: 'kemudi', ke: T.observatorium, waktu: 80, kata: 'Antar obat ke Observatorium', bantu: 'Ikuti lingkaran kuning. Ingat, lajur kita di sebelah kiri!' },
    { t: 'cerita', baris: [['zetta', 'Obatnya sampai tepat waktu! Peneliti itu sudah bernapas lega.'], ['zetta', `Dan dia menitipkan kepingan terakhir: "${h(5)}". Lengkap sudah: T-O-L-O-N-G.`], ['aku', 'Tolong? Jadi ada yang butuh bantuan sejak awal!']] }] },
  { id: 'sandi', judul: 'Sandi dari Nol', tempat: 'pabrik', ilmu: 'Biner dan sandi', langkah: [
    { t: 'pergi', ke: T.pabrik, kata: 'Selidiki Pabrik Tua' },
    { t: 'cerita', baris: [['karto', 'Kabut itu keluar dari sini, Nak. Tapi siang begini tidak kelihatan apa-apa.'], ['karto', 'Coba kalau gelap. Temboknya suka menyala sendiri.']] },
    { t: 'perintah', apa: ['malam'], kata: 'Buat tembok rahasia terlihat', contoh: ['jadikan malam'], bantu: 'Kata Mbah Karto, temboknya hanya menyala saat gelap.', sudah: () => G.langit.malam > .85 && G.langit.tujuan === null },
    { t: 'pergi', ke: [-162, -160.500], r: 5, kata: 'Dekati tembok yang menyala' },
    { t: 'teka', id: 'biner', kata: 'Baca lampu biner' },
    { t: 'teka', id: 'sandi', kata: 'Pecahkan pesannya' },
    { t: 'atur', fn: () => G.tampilNol(true) },
    { t: 'cerita', baris: [['nol', 'Ka-kalian bisa membaca pesanku?'], ['zetta', 'Kamu... purwarupa nomor nol! Kakakku!'], ['nol', 'Aku tertinggal di sini. Tidak ada yang mengajariku kata-kata baru. Aku mencoba memanggil lewat jaringan kota, tetapi sinyalku berubah menjadi kabut. Maaf...'], ['aku', 'Kamu tidak jahat. Kamu cuma belum ada yang mengajari. Ayo ikut kami!'], ['zetta', 'Aku tahu cara mengumpulkan semua kabutnya: satelit Bintang Nusa. Dan aku tahu siapa pilotnya.']] }] },
  { id: 'roket', judul: 'Peluncuran Bintang Nusa', tempat: 'antariksa', ilmu: 'Gaya dan aksi-reaksi', langkah: [
    { t: 'atur', fn: () => { G.tampilNol(true, [T.antariksa[0] + 4, T.antariksa[1] - 6]); G.langit.aturCuaca('hujan'); } },
    { t: 'pergi', ke: T.antariksa, kata: 'Temui Profesor Arka dan Nol' },
    { t: 'cerita', baris: [['arka', 'Nol sudah kuajari membaca bintang. Cepat sekali belajarnya! Tetapi mesinnya belum kupasang.'], ['nol', 'Aku agak gugup. Tapi kalian bilang, gugup itu artinya sebentar lagi berani.']] },
    { t: 'teka', id: 'roket', kata: 'Hitung mesin roket' },
    { t: 'teka', bebas: { tanya: 'Roket menyemburkan gas ke bawah. Mengapa roketnya justru naik ke atas?', kunci: 'Karena aksi dan reaksi: roket mendorong gas ke bawah, lalu gas mendorong roket ke atas sama kuat.', kata: ['gas|api|sembur|bawah', 'dorong|reaksi|balik|balas'], mapel: 'Fisika', topik: 'aksi_reaksi' }, kata: 'Jelaskan cara roket naik' },
    { t: 'perintah', apa: ['cerah', 'siang'], kata: 'Peluncuran perlu langit yang aman', contoh: ['hentikan hujannya'], bantu: 'Roket tidak boleh meluncur saat hujan dan berangin.', sudah: () => G.langit.cuaca === 'cerah' && G.langit.hujan < .2 },
    { t: 'cerita', baris: [['arka', 'Semua sistem siap! Hitung mundur bersama!'], ['nol', 'Tiga... dua... satu... Terima kasih, teman-teman!']] },
    { t: 'luncur', d: 11, kata: 'Bintang Nusa meluncur!' },
    { t: 'cerita', baris: [['nol', '(dari orbit) Aku bisa melihat seluruh kota! Kabutnya sudah kukumpulkan semua!'], ['zetta', 'Kedelapan kristal Inti Nusa menyala. Kota ini selamat karena kamu mau bertanya, menghitung, dan mendengarkan.'], ['zetta', 'Petualangan kita belum selesai, lho. Masih ada kristal, warga yang butuh bantuan, dan jutaan pertanyaan!']] }] },
];

export const M = { target: null, sisa: 0, t: 0, langkah: null, objek: [], waktu: 0, sibuk: false };
const di = () => S.ulang !== null ? S.ulang : S.misi;
export const misiKini = () => MISI[di()] || null;
const setL = n => { S.langkah = n; simpan(); };

const bersih = () => { M.objek.forEach(o => { G.scene.remove(o.m); }); M.objek = []; M.target = null; M.waktu = 0; };
const kristalHeksa = () => new THREE.Mesh(new THREE.OctahedronGeometry(.45), new THREE.MeshStandardMaterial({ color: '#ffd36b', emissive: '#ffae00', emissiveIntensity: .6, roughness: .2 }));
function selDaya() { const g = new THREE.Group(), a = new THREE.Mesh(new THREE.CylinderGeometry(.24, .24, .7, 16), new THREE.MeshStandardMaterial({ color: '#ffc93c', emissive: '#ff9d00', emissiveIntensity: .35 })), b = new THREE.Mesh(new THREE.CylinderGeometry(.245, .245, .24, 16), new THREE.MeshStandardMaterial({ color: '#d9694a' })), c = new THREE.Mesh(new THREE.CylinderGeometry(.09, .09, .1, 12), new THREE.MeshStandardMaterial({ color: '#fff' })); b.position.y = .24; c.position.y = .4; g.add(a, b, c); return g; }
function asap(x, z) { const g = new THREE.Group(); for (let i = 0; i < 6; i++) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(.4, 1), new THREE.MeshLambertMaterial({ color: '#8d6ae0', transparent: true, opacity: .5, depthWrite: false })); m.userData.f = i / 6; g.add(m); } const k = new THREE.Mesh(new THREE.BoxGeometry(.8, 1.1, .6), new THREE.MeshStandardMaterial({ color: '#17908a' })); k.position.y = .55; g.add(k); g.position.set(x, tanah(x, z), z); return g; }

/** Efek dunia yang tetap berlaku setelah misi selesai. */
export function terapkanDunia() {
  const ok = i => S.selesai.includes(MISI[i].id);
  benda.kristalInti.forEach((m, i) => m.material.color.set(ok(i) ? ['#ffc93c', '#59c65a', '#f2545b', '#58e8da', '#7cb8ff', '#ff8f3f', '#b79bff', '#ffffff'][i] : '#7d8a8c'));
  G.lalin.kacau = !ok(2) && !(di() === 2 && S.langkah > 3); benda.setJembatan(ok(3) || (di() === 3 && S.langkah > 2)); G.tumbuh(ok(1) ? 1 : di() === 1 ? S.langkah > 6 ? 1 : S.langkah > 3 ? .45 : 0 : 0, true); benda.isiTangki(ok(1) || di() === 1 && S.langkah > 2 ? 2 / 3 : .08);
  const e = di() === 4; G.padam = e && S.langkah > 0 && S.langkah < 7 ? 1 : 0; benda.turbin.forEach((x, i) => { x.rusak = e && S.langkah > 0 && S.langkah < 5 && i > 0 && i < 4; });
  G.tampilNol(ok(6) || di() === 6 && S.langkah > 6, ok(7) && di() !== 7 ? [T.plaza[0] - 6, T.plaza[1] + 6] : ok(6) ? [T.antariksa[0] + 4, T.antariksa[1] - 6] : null);
  benda.roket.visible = !(ok(7) && di() !== 7); benda.roket.position.y = 1.2; G.zettaLemas = !ok(0) && di() === 0 && S.langkah < 3;
}
export function mulaiLangkah() {
  bersih(); const m = misiKini(); if (!m) { M.langkah = null; G.ui.misi(); return; }
  if (S.langkah >= m.langkah.length) return tamat(m);
  const L = M.langkah = m.langkah[S.langkah]; M.sibuk = false; M.gagal = 0; G.ui.misi();
  const maju = () => { L.usai?.(); setL(S.langkah + 1); setTimeout(mulaiLangkah, 60); };
  M.maju = maju;
  if (L.t === 'atur') { L.fn(); maju(); }
  else if (L.t === 'cerita') G.ui.dialog(L.baris, maju);
  else if (L.t === 'pergi') M.target = [...L.ke];
  else if (L.t === 'tunggu') M.waktu = L.d;
  else if (L.t === 'luncur') { M.waktu = L.d; G.luncurkan(); }
  else if (L.t === 'ambil') L.titik.forEach(([x, z]) => { const o = selDaya(); o.position.set(x, tanah(x, z) + 1, z); G.scene.add(o); M.objek.push({ m: o, x, z, y: o.position.y }); });
  else if (L.t === 'perbaiki') L.titik.forEach(([x, z], i) => { const o = asap(x, z); G.scene.add(o); M.objek.push({ m: o, x, z, i, asap: true }); });
  else if (L.t === 'teka') setTimeout(() => bukaTeka(), 350);
  else if (L.t === 'kemudi') { const p = rute([G.pl.pos.x, G.pl.pos.z], L.ke); M.pos = p.slice(1).filter((q, i, a) => i === a.length - 1 || !i || Math.hypot(q[0] - a[i - 1][0], q[1] - a[i - 1][1]) > 20); M.waktu = L.waktu; M.target = M.pos[0]; }
  else if (L.t === 'perintah' && L.sudah?.()) { maju(); return; }
  if (M.objek.length) G.ui.misi();
  if (L.bantu) G.ui.zetta(L.bantu, {});
  if (L.contoh) G.ui.chip(L.contoh.map(c => ({ t: c, kirim: c })));
}
export function bukaTeka() { const L = M.langkah; if (L?.t !== 'teka' || M.sibuk) return; M.sibuk = true; const p = L.bebas ? jelaskan(L.bebas) : TEKA[L.id]; G.ui.teka(p, bintang => { M.sibuk = false; const k = misiKini().id; S.bintang[k] = Math.min(S.bintang[k] ?? 3, bintang); G.hadiah(25, 20); M.maju(); }, () => { M.sibuk = false; }); }
function tamat(m) {
  const baru = !S.selesai.includes(m.id); if (baru) S.selesai.push(m.id); const idx = MISI.indexOf(m); if (S.ulang !== null) S.ulang = null; else S.misi = idx + 1; S.langkah = 0; M.langkah = null; simpan(true); G.hadiah(baru ? 80 : 30, 60); terapkanDunia(); bunyi('menang'); G.pesta(); if (S.selesai.length === 1) G.zettaLemas = false;
  G.ui.misiTamat(m, idx, S.bintang[m.id] ?? 3, () => mulaiLangkah());
}
export function ulangi(i) { S.ulang = i === S.misi ? null : i; S.langkah = 0; delete S.bintang[MISI[i].id]; simpan(); terapkanDunia(); mulaiLangkah(); }

/** Dipanggil setelah Zetta melakukan sebuah aksi. */
export function lapor(aksi) { const L = M.langkah; if (L?.t !== 'perintah') return false; if (L.apa !== 'apa saja' && !L.apa.includes(aksi)) return false; if (L.apa === 'apa saja' && !AKSI[aksi]?.[2]) return false; M.langkah = { ...L, t: 'jeda' }; bunyi('benar'); setTimeout(() => M.maju(), 2600); return true; }
export const dibutuhkan = aksi => { const L = M.langkah; return L?.t === 'perintah' && (L.apa === 'apa saja' || L.apa.includes(aksi)) || L?.t === 'perbaiki' && aksi === 'perbaiki' || L?.t === 'naik' && aksi === 'kendaraan'; };
export const rusakDekat = (p, r = 7) => M.objek.filter(o => o.asap && Math.hypot(o.x - p.x, o.z - p.z) < r).sort((a, b) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z))[0];
export function betulkan(o) { const L = M.langkah; M.objek = M.objek.filter(x => x !== o); setTimeout(() => { G.scene.remove(o.m); G.percik(new THREE.Vector3(o.x, 1.5, o.z), '#8ffcee', 40); bunyi('ambil'); L.satu?.(o.i); G.ui.misi(); if (!M.objek.length) M.maju(); }, 1300); }
export function petunjuk() {
  const L = M.langkah, m = misiKini(); if (!m) return 'Semua misi cerita sudah selesai! Kamu bisa mencari kristal, membantu warga yang bertanda tanya, atau mengulang misi dari Jurnal.';
  if (!L) return 'Tunggu sebentar, misi berikutnya sedang disiapkan.'; if (L.t === 'teka') return (L.bebas ? jelaskan(L.bebas) : TEKA[L.id]).petunjuk[0];
  return (L.bantu || (M.target ? `${L.kata}. Ikuti panah di jalan dan tiang cahaya kuning.` : L.kata)) + (L.contoh ? ` Misalnya katakan: "${L.contoh[0]}".` : '');
}
export function perbarui(dt, t, pl) {
  const L = M.langkah; if (!L) return; const jr = (x, z) => Math.hypot(pl.pos.x - x, pl.pos.z - z);
  for (const o of M.objek) if (o.asap) o.m.children.forEach(c => { if (c.userData.f === undefined) return; const f = (c.userData.f + t * .35) % 1; c.position.set(Math.sin(f * 9 + o.x) * .3, 1 + f * 2.6, Math.cos(f * 7) * .3); c.scale.setScalar(.5 + f); c.material.opacity = .55 * (1 - f); }); else { o.m.rotation.y = t * 2; o.m.position.y = o.y + Math.sin(t * 2.4 + o.x) * .15; }
  if (L.t === 'pergi' && jr(...L.ke) < (L.r || 7) && !pl.sibuk) { if (pl.naik && Math.abs(pl.naik.v) > 4) return; bunyi('ambil'); M.maju(); M.langkah = null; }
  else if (L.t === 'ambil') { for (const o of M.objek.slice()) if (jr(o.x, o.z) < 1.9) { M.objek.splice(M.objek.indexOf(o), 1); G.scene.remove(o.m); G.percik(o.m.position, '#ffd36b', 26); bunyi('ambil'); G.ui.misi(); if (!M.objek.length) { M.langkah = null; M.maju(); return; } } }
  else if (L.t === 'tunggu' || L.t === 'luncur') { if ((M.waktu -= dt) <= 0) { M.langkah = null; M.maju(); } }
  else if (L.t === 'naik') { if (pl.naik) { M.langkah = null; M.maju(); } }
  else if (L.t === 'perintah' && L.sudah?.()) { M.langkah = null; M.maju(); }
  else if (L.t === 'kemudi') { M.waktu -= dt; if (jr(...M.target) < 9) { M.pos.shift(); bunyi('ambil'); if (!M.pos.length) { M.langkah = null; M.maju(); return; } M.target = M.pos[0]; } if (M.waktu <= 0) { M.gagal++; M.waktu = 80 + M.gagal * 25; bunyi('salah'); G.ui.zetta(`Waktunya habis, tapi tidak apa-apa. Kuberi ${M.gagal * 25} detik tambahan. Lanjut dari sini!`); } G.ui.waktu(M.waktu); }
  if (L.t === 'ambil' || L.t === 'perbaiki') { let b = null, d = 1e9; for (const o of M.objek) { const q = jr(o.x, o.z); if (q < d) { d = q; b = [o.x, o.z]; } } M.target = b; }
}
