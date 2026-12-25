// Cerita, delapan misi, dan mesin langkahnya.
import * as THREE from 'three';
import { G, S, V, save, add, wait, clamp, pick, GEO, M, part, sprite, orient, glow } from './core.js';
import { W, loc, dyn, npcs, burst, sky, groups, height } from './world.js';
import { NPC, REFLEKSI, PESAN } from './data.js';
import { zsay, mood, toast, banner, lines, dlg, endDlg, modal, closeModal, drawPesan, gainXP, starRow, fade, esc, $ } from './ui.js';
import { puzzle } from './puzzles.js';
import { sfx, speak } from './audio.js';
import { AB, askQuiz, tanyaTokoh, openCard, applyColors, nilai, dayHere } from './zetta.js';
import { sail } from './models.js';

const K = () => G.touch ? { E: 'tombol tangan', F: 'tombol roket', R: 'tombol pindai', S: 'tombol naik', Q: 'Menu Zetta' } : { E: 'E', F: 'F', R: 'R', S: 'Spasi', Q: 'Menu Zetta (Q)' };
export const T = s => s.replace(/\{(\w)\}/g, (_, k) => K()[k]).replace('{nama}', S.hero === 'dina' ? 'Dina' : 'Raka');
const at = (w, s, x, z, y = 0) => () => loc(w, s, x, z, y).pos;
const npcAt = id => () => npcs.find(n => n.id === id).pos;
const posOf = o => () => o().getWorldPosition(V());
const Z = (t, m) => [t, m];

export const MIS = [
  { nama: 'Ketukan dari Gelap', dunia: 'garuda', ilmu: 'Hukum Newton, bilangan prima', pz: ['rem', 'prima'], belajar: 'Benda terus bergerak sampai ada gaya yang mengubahnya. Bilangan prima hanya habis dibagi 1 dan dirinya sendiri.', kartu: ['newton1', 'newton3', 'prima'], steps: [
    { k: 'talk', npc: 'sekar', t: 'Temui Komandan Sekar', say: ['Kamu pasti {nama}. Aku Sekar. Dan ini Zetta yang terkenal itu!', Z('Halo, Komandan! Sensor saya siap, baut saya kencang.', 'happy'), 'Bagus, karena kita punya teka-teki. Semalam antena panjang menangkap ketukan dari luar tata surya. Lalu tiga panelnya lepas, dan suaranya hilang.', Z('Ketukan? Bintang bisa berdenyut. Mungkin itu hanya bintang.', 'think'), 'Mungkin. Kita cari buktinya dulu. Keluarlah lewat pintu udara, ambil tiga panel kuning yang melayang, lalu pasang di antena.'] },
    { k: 'keluar', t: 'Pergi ke pintu udara, lalu tekan {E} untuk keluar', at: at('garuda', 0, 14, 9) },
    { k: 'ambil', t: 'Ambil panel kuning yang melayang', pts: () => [V(30, -34, 40), V(4, -58, 46), V(-26, -26, 52)], model: () => { const g = new THREE.Group(); part(g, 'box', '#ffc531', [0, 0, 0], [1.7, 1.7, .2]); part(g, 'box', '#2b2440', [0, 0, .12], [1.2, 1.2, .05]); return g; }, hint: 'Di hampa udara kamu tidak berhenti sendiri. Arahkan pandangan ke panel, dorong maju, lalu lepaskan dan biarkan tubuhmu meluncur.' },
    { k: 'pakai', t: 'Meluncurlah ke kotak hijau di tiang antena', at: () => V(0, -3, 33), label: 'Pasang panel', r: 9, run: async () => { zsay('Lajumu terlalu cepat untuk memasang panel. Kita harus mengerem dulu!'); return pz('rem'); }, after: () => { dyn.antFix.forEach(o => o.visible = true); dyn.antTip.material.color.set('#6cf5d0'); dyn.antTip.material.emissive.set('#6cf5d0'); burst(V(0, 0, 44), '#6cf5d0', 60, 8, 1.6, 1); } },
    { k: 'pakai', t: 'Dengarkan antena', at: () => V(0, -3, 33), label: 'Dengarkan ketukan', r: 9, run: async () => { [2, 3, 5].forEach((n, g) => { for (let i = 0; i < n; i++) setTimeout(() => sfx('ketuk'), g * 1100 + i * 170); }); return pz('prima'); } },
    { k: 'talk', npc: 'sekar', t: 'Kembali lewat pintu udara dan lapor ke Komandan Sekar', say: ['Bilangan prima? Bintang tidak pernah berhitung.', Z('Berarti ada pengirimnya. Aku... merinding. Apa robot bisa merinding?', 'wow'), 'Pesannya panjang, 35 titik, dan kita baru punya lima. Sisanya tertangkap antena lain di Bulan, Mars, dan seterusnya. Pakailah kapal Elang. Ia parkir di luar pintu udara.', 'Isi bahan bakarnya di Bulan. Cari Dokter Arung.'] }] },

  { nama: 'Air di Kawah Gelap', dunia: 'bulan', ilmu: 'Gravitasi, wujud es, reaksi kimia', pz: ['air'], belajar: 'Tanpa udara, semua benda jatuh bersamaan. Air bisa dipecah menjadi hidrogen dan oksigen tanpa ada atom yang hilang.', kartu: ['jatuh', 'es_bulan', 'air'], steps: [
    { k: 'naik', v: 'elang', t: 'Keluar lewat pintu udara, lalu naik Elang dengan {F}', at: () => (G.P.ring ? loc('garuda', 0, 14, 9).pos : G.vehicles.find(v => v.k === 'elang').g.position), hint: 'Elang terbang ke arah pandanganmu. Dorong maju, dan pakai tombol cepat untuk ngebut di ruang kosong.' },
    { k: 'ke', w: 'bulan', x: 2, z: 2, r: 26, kaki: 1, t: 'Terbang ke Bulan. Dekati pangkalan, lalu {F} untuk mendarat dan turun', hint: 'Mau lebih mudah? Buka Peta, ketuk Bulan, lalu pilih Terbang otomatis.' },
    { k: 'talk', npc: 'arung', t: 'Temui Dokter Arung', say: ['Akhirnya ada tamu! Aku Arung, dokter batu. Kamu butuh bahan bakar, ya?', Z('Betul, Dok. Elang minum hidrogen dan oksigen.', 'happy'), 'Dua-duanya ada di dalam air. Dan di Kawah Gelap ada es! Tetapi sebelum pergi, bantu aku menjawab perdebatan lama. Lihat palu dan bulu di panggung itu.'] },
    { k: 'pakai', t: 'Lakukan percobaan palu dan bulu', at: at('bulan', 'basis', -1, 8, 1), label: 'Jatuhkan palu dan bulu', r: 4.5, run: jatuh },
    { k: 'ke', w: 'bulan', s: 'kawah', x: 0, z: 0, r: 15, t: 'Pergi ke Kawah Gelap. Panggil Kumbang lewat {Q} supaya cepat', hint: 'Kawah Gelap ada di balik lengkung Bulan. Kamu berjalan mengelilingi bola, jadi ikuti saja tanda kuning.' },
    { k: 'ab', ab: 'senter', t: 'Gelap sekali. Minta Zetta menyalakan Senter lewat {Q}', skip: () => G.torch, at: () => null },
    { k: 'tahan', t: 'Tahan {E} untuk mengambil es', objs: () => dyn.ice, label: 'Ambil es', col: '#9fe8ff' },
    { k: 'pakai', t: 'Bawa es ke alat pemecah air di pangkalan', at: at('bulan', 'basis', -5.5, 2, 1), label: 'Pecah air', r: 4.5, run: () => pz('air') },
    { k: 'talk', npc: 'arung', t: 'Beri tahu Dokter Arung', say: ['Tangki Elang penuh! Dan lihat, antena Bulan menangkap potongan pesan kedua.', Z('Es yang tertidur jutaan tahun menjadi bahan bakar kita. Terima kasih, Bulan.', 'happy'), 'Potongan berikutnya ada di Mars. Tetapi jangan asal berangkat! Tanya Nala di dekat landasan. Kecil orangnya, besar hitungannya.'] }] },

  { nama: 'Jendela ke Mars', dunia: 'mars', ilmu: 'Orbit, sudut, laju cahaya', pz: ['jendela', 'jeda'], belajar: 'Wahana membidik tempat Mars akan berada nanti. Sinyal radio pun butuh beberapa menit untuk sampai.', kartu: ['jendela', 'cahaya', 'sudut'], steps: [
    { k: 'talk', npc: 'nala', t: 'Temui Nala di dekat landasan Bulan', say: ['Hai, aku Nala! Kamu mau ke Mars? Sekarang? Tanpa menghitung sudut?', Z('Kami baru mau bertanya kepadamu.', 'ok'), 'Bagus. Mars itu bergerak. Kalau kita bidik tempatnya sekarang, saat kita tiba ia sudah pergi. Ayo cari waktu berangkat yang pas.'] },
    { k: 'pakai', t: 'Hitung jendela peluncuran bersama Nala', at: npcAt('nala'), label: 'Buka peta orbit', r: 4.5, run: () => pz('jendela') },
    { k: 'naik', v: 'elang', t: 'Naik Elang di landasan', at: () => G.vehicles.find(v => v.k === 'elang').g.position },
    { k: 'cincin', t: 'Terbang menembus cincin cahaya', pts: () => { const a = loc('bulan', 'basis', 10, 9), d = W.mars.pos.clone().sub(a.pos).normalize(); return [0, 1, 2, 3, 4, 5].map(i => a.pos.clone().addScaledVector(a.up, 26 + i * 30 - i * i * 2).addScaledVector(d, i * i * 9).add(V(Math.sin(i * 1.7) * 9, Math.cos(i * 2.1) * 7, 0))); }, rad: 9 },
    { k: 'ke', w: 'mars', x: 4, z: 4, r: 30, kaki: 1, t: 'Terbang ke Mars dan turun di Kebun Merah' },
    { k: 'talk', npc: 'ratri', t: 'Temui Bu Ratri', say: ['Tamu! Manusia sungguhan! Maaf, sudah lama aku hanya mengobrol dengan tomat.', Z('Tomat pendengar yang baik.', 'happy'), 'Sebelum yang lain, tolong kirim kabar ke Bumi lewat menara radio itu. Ibuku pasti cemas. Tetapi jawabannya tidak bisa langsung datang.'] },
    { k: 'pakai', t: 'Kirim kabar lewat menara radio', at: at('mars', 'basis', -8, -2, 1), label: 'Kirim kabar', r: 4.5, run: () => pz('jeda'), after: () => { sfx('panggil'); zsay('Kabar terkirim. Dan menara radio ini menyimpan potongan pesan ketiga!'); } }] },

  { nama: 'Kebun Merah', dunia: 'mars', ilmu: 'Energi surya, pemrograman', pz: ['kode'], belajar: 'Panel surya butuh cahaya yang tidak terhalang. Perulangan membuat program pendek mengerjakan tugas panjang.', kartu: ['panel', 'koding', 'kebun'], steps: [
    { k: 'talk', npc: 'ratri', t: 'Bicara dengan Bu Ratri', mulai: () => { sky.storm = 1; }, say: ['Oh tidak, badai debu! Panel suryaku tertutup, dan rumah kaca mulai dingin.', Z('Suhu rumah kaca turun. Tanamannya menguncup!', 'wow'), 'Anginnya tidak sekuat kelihatannya, karena udara Mars tipis. Tetapi debunya menutup cahaya. Bisakah Zetta mengusir debunya?'] },
    { k: 'ab', ab: 'cerah', t: 'Minta Zetta memakai Usir badai debu lewat {Q}', mulai: () => { sky.storm = 1; }, at: () => null },
    { k: 'tahan', t: 'Tahan {E} untuk membersihkan panel surya', objs: () => dyn.solar, label: 'Bersihkan panel', col: '#e0a070', each: i => { dyn.dust[i].visible = false; } },
    { k: 'pakai', t: 'Kabel putus di tebing. Program si Semut lewat meja kendali', at: at('mars', 'basis', 4.5, -4.5, 1), label: 'Program Semut', r: 4, run: () => pz('kode'), after: () => { dyn.semutGo = 1; } },
    { k: 'tahan', t: 'Masuk rumah kaca, lalu tahan {E} untuk menanam bibit', objs: null, label: 'Tanam bibit', col: '#58c26a' },
    { k: 'talk', npc: 'ratri', t: 'Tunjukkan kebun kepada Bu Ratri', mulai: () => { G.cropGoal = 1; }, say: ['Hijau lagi! Di planet merah! Aku sampai lupa cara tidak tersenyum.', Z('Aku memberi nama yang paling kecil: Tono Junior.', 'happy'), 'Ha! Ambil ini, potongan pesan keempat. Setelah Mars ada sabuk asteroid. Paman Jaka tinggal di sana, di batu yang bisa dikelilingi dalam dua menit.'] }] },

  { nama: 'Batu yang Mengancam', dunia: 'batu', ilmu: 'Massa jenis, gerak', pz: ['massa', 'dorong'], belajar: 'Massa jenis = massa dibagi volume. Dorongan kecil menjadi besar kalau dilakukan jauh-jauh hari.', kartu: ['asteroid', 'massa_jenis'], steps: [
    { k: 'ke', w: 'batu', x: 2, z: 2, r: 16, kaki: 1, t: 'Terbang ke sabuk asteroid dan mendarat di rumah Paman Jaka' },
    { k: 'talk', npc: 'jaka', t: 'Temui Paman Jaka', say: ['Selamat datang di dunia terkecilku! Jangan melompat terlalu semangat, nanti kebablasan.', Z('Sepatu magnet aktif. Aku pegang bajumu, untuk jaga-jaga.', 'ok'), 'Penerima radioku rusak. Aku butuh logam. Ada tiga jenis batu di sekitar sini: batu biasa, logam, dan es. Pindai dulu ketiganya.'] },
    { k: 'pindai', t: 'Pindai asteroid batu, logam, dan es dengan {R}', ids: ['as_batu', 'as_besi', 'as_es'], hint: 'Naik Elang atau Capung, dekati asteroidnya, lalu pindai. Yang batu sedang kamu injak!' },
    { k: 'pakai', t: 'Periksa contoh batu di meja Paman Jaka', at: at('batu', 'basis', 3.4, -2.2, 1), label: 'Hitung massa jenis', r: 4, run: () => pz('massa') },
    { k: 'tahan', t: 'Pergi ke asteroid logam dan ambil kristal logam dengan {E}', objs: () => dyn.metal.slice(0, 3), label: 'Ambil logam', col: '#d9dfee' },
    { k: 'pakai', t: 'Bahaya! Lihat layar peringatan di meja Paman Jaka', at: at('batu', 'basis', 3.4, -2.2, 1), label: 'Buka layar peringatan', r: 4, run: () => pz('dorong') },
    { k: 'talk', npc: 'jaka', t: 'Bicara dengan Paman Jaka', say: ['Fiuh! Asteroid itu akan lewat dengan aman. Kamu baru saja menolong satu planet, tahu?', Z('Tujuh tahun lebih awal. Sabar ternyata kekuatan super.', 'happy'), 'Radioku juga hidup lagi, dan ini potongan kelimamu. Selanjutnya Europa. Pakai jaket, di sana minus seratus enam puluh derajat!'] }] },

  { nama: 'Laut di Balik Es', dunia: 'europa', ilmu: 'Pasang surut, bukti ilmiah', pz: ['surut'], belajar: 'Europa hangat dari dalam karena diremas gravitasi Jupiter. Ilmuwan membedakan bukti, dugaan, dan harapan.', kartu: ['europa', 'pasang_panas', 'alien'], steps: [
    { k: 'ke', w: 'europa', x: 3, z: 3, r: 28, kaki: 1, t: 'Terbang ke Europa dan mendarat di Menara Bor' },
    { k: 'talk', npc: 'togi', t: 'Temui Kak Togi', say: ['{nama}! Kita ketemu lagi! Dulu laut, sekarang laut yang memakai topi es.', Z('Kak Togi! Pari-1 sehat?', 'happy'), 'Sehat. Ini adiknya, Pari-Es. Ia akan turun lewat lubang bor. Tetapi aku harus tahu tebal esnya. Tolong pasang tiga alat gempa.'] },
    { k: 'tahan', t: 'Tahan {E} untuk memasang alat gempa', objs: () => dyn.seis, label: 'Pasang alat gempa', col: '#6cf5d0', each: i => { dyn.seis[i].userData.u.visible = true; } },
    { k: 'pakai', t: 'Tanyakan kepada Kak Togi mengapa lautnya tidak beku', at: npcAt('togi'), label: 'Lihat model Europa', r: 4.5, run: () => pz('surut') },
    { k: 'ab', ab: 'perbaiki', t: 'Bornya macet. Dekati menara bor, lalu pilih Perbaiki lewat {Q}', at: at('europa', 'basis', 0, -6, 2), near: 12 },
    { k: 'pakai', t: 'Jalankan bor', at: at('europa', 'basis', 0, -6, 1), label: 'Jalankan bor', r: 5, run: bor },
    { k: 'talk', npc: 'togi', t: 'Bicarakan hasilnya dengan Kak Togi', say: ['Airnya asin, dan ada zat karbon di dalamnya! Bukan bukti ada makhluk hidup, tetapi bahan-bahannya ada.', Z('Jadi jawabannya: belum tahu, tetapi makin menarik.', 'think'), 'Persis. Itu kalimat favorit ilmuwan. Nah, alat gempaku juga merekam potongan pesan keenam. Yang terakhir tertangkap di Titan, oleh Mbah Lintang.'] }] },

  { nama: 'Sayap di Titan', dunia: 'titan', ilmu: 'Gaya angkat, parabola, faktor', pz: ['parabola', 'pesan'], belajar: 'Udara yang rapat memberi gaya angkat. Parabola mengumpulkan sinyal ke satu titik. 35 = 5 × 7.', kartu: ['titan', 'sayap', 'parabola', 'faktor'], steps: [
    { k: 'ke', w: 'titan', x: 3, z: 3, r: 28, kaki: 1, t: 'Terbang ke Titan dan mendarat di Menara Dengar' },
    { k: 'talk', npc: 'lintang', t: 'Temui Mbah Lintang', say: ['Mbah sudah menunggu. Bukan sehari dua hari, tetapi empat puluh tahun.', Z('Menunggu siapa, Mbah?', 'think'), 'Nanti kamu tahu. Penerima piringanku tertiup angin, pecahannya tersebar di udara. Di sini udaranya rapat dan tubuhmu ringan. Terbanglah seperti burung!'] },
    { k: 'ab', ab: 'sayap', t: 'Minta Zetta memasang Sayap Titan lewat {Q}', at: () => null, skip: () => G.pow.sayap > 60 && G.P.f?.w.id === 'titan' },
    { k: 'cincin', t: 'Tahan {S} untuk mengepak. Terbang menembus cincin cahaya', pts: () => [[7, 8, 6], [18, 13, 11], [31, 8, 15], [34, -10, 17], [22, -23, 13], [8, -20, 9]].map(([x, z, y]) => loc('titan', 'basis', x, z, y).pos), rad: 4.6, sayap: 1 },
    { k: 'pakai', t: 'Atur piringan lewat meja kendali', at: at('titan', 'basis', 4.4, -5.5, 1), label: 'Atur piringan', r: 4, run: () => pz('parabola') },
    { k: 'pakai', t: 'Potongan terakhir masuk! Susun 35 titiknya', at: at('titan', 'basis', 4.4, -5.5, 1), label: 'Susun pesan', r: 4, run: () => pz('pesan'), after: () => { S.decoded = true; save(); mood('wow', 8); } },
    { k: 'talk', npc: 'lintang', t: 'Tunjukkan gambarnya kepada Mbah Lintang', say: [Z('Itu... aku? Kenapa ada gambarku dari luar tata surya?', 'wow'), 'Bukan kamu, Nak. Itu Kelana, kakakmu. Empat puluh tahun lalu Mbah dan murid-murid STEM City membuatnya, lalu melepasnya ke tepi tata surya.', 'Radionya mati lama sekali. Kami kira ia hilang. Ternyata ia terus mengetuk, berharap ada yang bisa membaca.', Z('Aku punya... kakak.', 'happy'), 'Baterainya hampir habis. Mau menjemputnya?'] }] },

  { nama: 'Kakak di Tepi Gelap', dunia: 'kelana', ilmu: 'Ketapel gravitasi, putaran, waktu paruh', pz: ['ketapel', 'putar', 'baterai'], belajar: 'Planet yang bergerak bisa menambah laju wahana. Cahaya melemah menurut kuadrat jarak.', kartu: ['ketapel', 'kuadrat', 'paruh', 'kelana'], steps: [
    { k: 'pakai', t: 'Rencanakan jalur bersama Mbah Lintang', at: npcAt('lintang'), label: 'Rencanakan jalur', r: 4.5, run: () => pz('ketapel') },
    { k: 'ke', w: 'kelana', x: 0, z: 0, r: 60, t: 'Terbang ke Tepi Gelap', hint: 'Jauh sekali! Buka Peta, ketuk Tepi Gelap, lalu Terbang otomatis.' },
    { k: 'ab', ab: 'senter', t: 'Matahari terlalu jauh. Nyalakan Senter lewat {Q}', skip: () => G.torch, at: () => null },
    { k: 'pakai', t: 'Dekati Kelana dan samakan putaran', at: () => dyn.kelana.position, label: 'Samakan putaran', r: 16, veh: 1, run: () => pz('putar'), after: () => { dyn.kelanaStill = true; } },
    { k: 'pakai', t: 'Pasang tenaga baru untuk Kelana', at: () => dyn.kelana.position, label: 'Ganti baterai', r: 16, veh: 1, run: () => pz('baterai'), after: () => bangunKelana() },
    { k: 'talk', npc: 'kelana', t: 'Sapa Kelana', r: 16, say: ['...Dua. Tiga. Lima. Tujuh. Sebelas. Oh. Ada yang menjawab.', Z('Halo, Kak. Aku Zetta. Kita punya wajah yang sama.', 'happy'), 'Zetta. Nama yang bagus. Apakah anak-anak itu masih suka berhitung?', Z('Masih. Salah satunya berdiri di sampingku sekarang. Namanya {nama}.', 'happy'), 'Halo, {nama}. Empat puluh tahun aku membawa pertanyaan mereka. Sekarang aku punya tenaga baru, dan aku harus memilih arah. Menurutmu, aku sebaiknya ke mana?'], akhir: pilihan }] },
];
let hint1 = 0;
async function pz(id) { const w = await puzzle(id); if (w === null) return false; S.miss += w; save(); return true; }
function bibit() { if (!dyn.bibit) dyn.bibit = [[-2.8, -7.6], [1, -11.8], [1.8, -7], [-3, -11.4]].map(([x, z]) => { const g = new THREE.Group(); part(g, 'cyl', '#8a4a30', [0, .12, 0], [.5, .16, .5]); part(g, 'cone', '#58c26a', [0, .4, 0], [.1, .5, .1]); const l = loc('mars', 'basis', x, z); g.position.copy(l.pos); orient(g.quaternion, l.up, l.fwd); groups.mars.add(g); return g; }); return dyn.bibit; }
MIS[3].steps[4].objs = bibit;

async function jatuh() {
  const pil = await new Promise(r => dlg('Dokter Arung', 'Ahli batuan Bulan', 'Tebak dulu, baru kita buktikan. Mana yang mendarat lebih dulu?', ['Palu dulu', 'Bulu dulu', 'Bersamaan'].map((t, i) => ({ t, fn: () => r(i) })))); endDlg(); G.lookAt = { p: loc('bulan', 'basis', -1, 8, 3).pos, t: 4.5 };
  const y0 = 5.4; for (let t = 0; ; ) { const d = Math.min(.05, G.dt || .016); t += d; const y = Math.max(.55, y0 - .5 * 1.62 * t * t); dyn.ham.position.y = y; dyn.fea.position.y = y; dyn.fea.rotation.z = t * .3; if (y <= .55) break; await wait(16); }
  burst(loc('bulan', 'basis', -1, 8, .5).pos, '#d2cddb', 26, 2, .8, .3); sfx('langkah'); await wait(500); if (pil !== 2) S.miss++;
  await lines('Dokter Arung', 'Ahli batuan Bulan', [(pil === 2 ? 'Bersamaan! Tebakanmu tepat.' : 'Ternyata bersamaan! Banyak orang dewasa juga salah menebak.') + ' Di Bulan tidak ada udara yang menahan bulu.', 'Gravitasi menarik keduanya dengan percepatan yang sama: 1,6 meter per detik, setiap detik.'], 'arung', 'Mengerti!'); endDlg(); setTimeout(() => { dyn.ham.position.y = dyn.fea.position.y = y0; }, 5000); return true;
}
async function bor() { dyn.drill.on = true; dyn.drill.lt.material.color.set('#6cf5d0'); dyn.drill.lt.material.emissive.set('#6cf5d0'); G.lookAt = { p: loc('europa', 'basis', 0, -6, 5).pos, t: 5 }; sfx('ledak'); zsay('Bor berjalan! Sepuluh kilometer es... kita percepat ceritanya sedikit.'); await wait(3200); dyn.drillGush = 12; sfx('ledak'); await wait(1500); zsay('Air! Pari-Es turun dan mengirim data. Kita cocokkan dengan Kak Togi.'); return true; }
function bangunKelana() { const u = dyn.kelana.userData; u.on = true; u.face.draw('ok', 0, false); u.lamp.material.opacity = .8; burst(dyn.kelana.position, '#ffd27a', 120, 12, 2.4, 1.2); sfx('menang'); }
async function pilihan() {
  const p = await new Promise(r => dlg('Kelana', NPC.kelana.peran, 'Pulang ke STEM City, atau terus menjelajah? Dua-duanya indah.', [{ t: 'Pulanglah. Banyak yang ingin bertemu denganmu', fn: () => r('pulang') }, { t: 'Teruskan perjalananmu, kami akan mendengarkan', fn: () => r('lanjut') }])); S.ending = p; save(true);
  await lines('Kelana', NPC.kelana.peran, p === 'pulang' ? ['Pulang. Aku hampir lupa bunyi kata itu.', Z('Akan kutunjukkan jalannya, Kak. Ikuti lampuku.', 'happy'), 'Mbah Lintang pasti menangis. Aku akan pura-pura tidak melihat.'] : ['Kalau begitu, aku akan pergi ke tempat yang belum punya nama.', Z('Kirim kabar, ya, Kak. Walau sampainya lama.', 'happy'), 'Selalu. Dua ketukan untuk halo. Tiga ketukan untuk rindu.'], 'kelana', 'Sampai jumpa'); G.fw = 14; return true;
}
export function letakKelana() { const k = dyn.kelana; if (S.ending === 'pulang') { k.position.set(-66, -18, 34); W.kelana.fin = 1; } else k.position.copy(W.kelana.pos); if (S.ending === 'lanjut' && !k.getObjectByName('layar')) { const s = sail(); s.name = 'layar'; s.scale.setScalar(1.2); s.position.set(0, 0, -5); k.add(s); } if (S.cur >= 8) { k.userData.on = true; k.userData.lamp.material.opacity = .8; dyn.kelanaStill = true; } }

// ---------- mesin langkah ----------
export const cur = () => MIS[S.cur]?.steps[S.step];
const items = []; let ringN = 0, prog = null, busy = false, nag = 0;
const clearItems = () => { items.forEach(o => o.g?.removeFromParent()); items.length = 0; };
export function initProgress() { // keadaan dunia mengikuti kemajuan
  const c = S.cur, s = S.step, on = (m, st) => c > m || (c === m && s > st); dyn.antFix.forEach(o => o.visible = on(0, 3)); if (on(0, 3)) { dyn.antTip.material.color.set('#6cf5d0'); dyn.antTip.material.emissive.set('#6cf5d0'); }
  dyn.dust.forEach(d => d.visible = !on(3, 2)); G.cropGoal = on(3, 4) || c < 3 ? 1 : .35; dyn.crops.forEach(o => o.scale.setScalar(G.cropGoal)); if (on(3, 4)) bibit(); dyn.seis.forEach(o => o.userData.u.visible = on(5, 2)); if (on(5, 5)) { dyn.drill.on = true; dyn.drill.lt.material.color.set('#6cf5d0'); dyn.drill.lt.material.emissive.set('#6cf5d0'); } sky.storm = 0; if (on(7, 3)) dyn.kelanaStill = true; if (on(7, 4)) { dyn.kelana.userData.on = true; dyn.kelana.userData.lamp.material.opacity = .8; } letakKelana(); drawPesan();
}
export function startStep(first) {
  clearItems(); prog = null; busy = false; nag = 0; ringN = 0; const m = MIS[S.cur], s = cur(); if (!s) { G.goal = null; G.parkAll?.(); kartu(); return; } G.parkAll?.(); s.mulai?.(); if (S.cur === 3 && S.step < 4) G.cropGoal = .35;
  G.goal = { ab: s.k === 'ab' ? s.ab : null, at: () => s.at?.() || G.P.pos }; 
  if (s.k === 'ambil') { s.pts().forEach(p => { const g = s.model(); g.position.copy(p); g.add(sprite('#ffc531', 5, .5)); G.scene.add(g); items.push({ g, p, on: true }); }); prog = [0, items.length]; }
  if (s.k === 'cincin') { const P = s.pts(); P.forEach((p, i) => { const g = new THREE.Group(), r = new THREE.Mesh(new THREE.TorusGeometry(s.rad, s.rad * .06, 10, 48), new THREE.MeshBasicMaterial({ color: '#ffc531', transparent: true, opacity: .85 })); g.add(r, sprite('#ffc531', s.rad * 3, .22)); g.position.copy(p); g.lookAt(P[i + 1] || p.clone().multiplyScalar(2).sub(P[i - 1])); G.scene.add(g); items.push({ g, p, r, on: true }); }); prog = [0, P.length]; }
  if (s.k === 'tahan') { s.objs().forEach((o, i) => { const g = sprite('#ffc531', 3.2, .55), p = o.getWorldPosition(V()), w = W[dunia(o)], up = w.kind === 'ball' ? p.clone().sub(w.pos).normalize() : G.P.up; g.position.copy(p).addScaledVector(up, 1.6); G.scene.add(g); items.push({ g, p: p.clone().addScaledVector(up, .6), o, i, on: true }); o.visible = true; }); prog = [0, items.length]; }
  if (s.k === 'pindai') { prog = [s.ids.filter(i => S.cat.includes(i)).length, s.ids.length]; }
  kartu(); if (first) banner(`Misi ${S.cur + 1}`, m.nama);
}
const dunia = o => { let p = o; while (p && !p.userData.wid) p = p.parent; return p?.userData.wid || 'bulan'; };
export const tagGroups = () => { for (const k in groups) groups[k].userData.wid = k; };
export function kartu() { const m = MIS[S.cur], s = cur(); if (!s) { $('mT').textContent = 'Jelajah bebas'; $('mS').textContent = 'Tata surya ini milikmu. Lengkapi katalog, kapsul waktu, dan rasi bintang!'; return; } $('mT').textContent = m.nama; $('mS').innerHTML = esc(T(s.t)) + (prog ? ` <b>${prog[0]}/${prog[1]}</b>` : ''); }
export function target() {
  const s = cur(), P = G.P; if (G.guide?.t > 0) { const w = W[G.guide.w]; if (P.f?.w === w || (w.kind === 'ring' && P.ring)) return w.kind === 'ring' ? null : loc(w.id, 'basis', 0, 0, 2).pos; return w.pos; } if (!s) return null; let p = null;
  if (s.k === 'talk') { const n = npcs.find(q => q.id === s.npc); p = n.pos.clone().addScaledVector(n.up, 2.4); if (n.w === 'garuda' && !P.ring && P.pos.length() < 200) p = loc('garuda', 0, 14, 13, 2).pos; } else if (s.k === 'ke') p = loc(s.w, s.s, s.x, s.z, 2).pos; else if (['ambil', 'tahan'].includes(s.k)) { let b = 1e9; for (const i of items) if (i.on) { const d = i.p.distanceTo(P.pos); if (d < b) { b = d; p = i.p; } } } else if (s.k === 'cincin') p = items[ringN]?.p; else if (s.k === 'pindai') { const k = s.ids.find(i => !S.cat.includes(i)); if (k) p = W[k.slice(3)].pos; } else p = s.at?.() || null; if (P.ring && p && s.k !== 'keluar' && p.length() > 48) p = loc('garuda', 0, 14, 9, 1.5).pos; return p;
}
export async function maju() {
  const s = cur(); if (!s) return; s.after?.(); clearItems(); sfx('ya'); S.step++; if (S.step >= MIS[S.cur].steps.length) { await selesai(); return; } save(); startStep();
}
const run = async s => { if (busy) return; busy = true; try { const ok = await s.run(); if (ok && cur() === s) await maju(); } finally { busy = false; } };
export function tickMission(dt) {
  if (G.guide) { G.guide.t -= dt; if (G.guide.t <= 0) G.guide = null; else if (G.P.f?.w.id === G.guide.w) G.guide = null; } const s = cur(), P = G.P; if (!s || busy || G.fly) return; nag += dt; for (const i of items) if (i.on && i.g) { if (s.k !== 'tahan') i.g.rotateY(dt * (s.k === 'cincin' ? 0 : 1)); }
  if (s.skip?.()) { maju(); return; }
  if (s.k === 'keluar' && !P.ring) return void maju(); if (s.k === 'naik' && P.ride?.k === s.v) return void maju();
  if (s.k === 'ke') { const p = loc(s.w, s.s, s.x, s.z, 0).pos; if (p.distanceTo(P.pos) < s.r && !(s.kaki && P.ride && P.ride.fly)) return void maju(); }
  if (s.k === 'ambil') for (const i of items) if (i.on && i.p.distanceTo(P.pos) < (P.ride ? 6 : 3.4)) { i.on = false; i.g.visible = false; burst(i.p, '#ffc531', 30, 5, 1, .5); sfx('ambil'); prog[0]++; kartu(); if (prog[0] >= prog[1]) return void maju(); }
  if (s.k === 'cincin') { items.forEach((i, n) => { i.r.material.color.set(n === ringN ? '#ffc531' : '#ffffff'); i.r.material.opacity = n < ringN ? 0 : n === ringN ? .95 : .3; i.g.children[1].visible = n === ringN; }); const i = items[ringN]; if (i && i.p.distanceTo(P.pos) < s.rad * 1.35) { burst(i.p, '#ffc531', 50, 14, 1, .8); sfx('ambil'); ringN++; prog[0] = ringN; kartu(); if (ringN >= items.length) return void maju(); } if (s.sayap && !(G.pow.sayap > 5)) G.pow.sayap = 240; }
  if (s.k === 'pindai') { const n = s.ids.filter(i => S.cat.includes(i)).length; if (n !== prog[0]) { prog[0] = n; kartu(); } if (n >= s.ids.length) return void maju(); }
  if (s.hint && nag > 22 && hint1 !== S.cur * 20 + S.step && !G.dialog && !G.modal) { hint1 = S.cur * 20 + S.step; zsay(T(s.hint)); }
}
export function onAbility(id) { const s = cur(); if (s?.k === 'ab' && s.ab === id && (!s.near || s.at().distanceTo(G.P.pos) < s.near)) { setTimeout(() => { if (cur() === s) maju(); }, 900); } }
/** Interaksi misi yang sedang mungkin di dekat pemain */
export function missionActs(P) { const s = cur(), L = []; if (!s || busy) return L; if (s.k === 'pakai') { const p = s.at(); if (p && p.distanceTo(P.pos) < s.r + (s.veh && P.ride ? 6 : 0)) L.push({ d: 0, t: s.label, veh: s.veh, f: () => run(s) }); } if (s.k === 'tahan') for (const i of items) if (i.on) { const d = i.p.distanceTo(P.pos); if (d < 3.6) L.push({ d: d - 2, t: s.label, hold: 1.1, f: () => { i.on = false; i.g.visible = false; burst(i.p, s.col, 34, 3, 1, .45); sfx('ambil'); s.each?.(i.i); if (s.label.startsWith('Ambil')) i.o.visible = false; prog[0]++; kartu(); if (prog[0] >= prog[1]) maju(); } }); } return L; }
export function missionHint() { const s = cur(); if (!s) return 'Semua misi selesai! Coba cari kapsul waktu, lengkapi katalog, atau gambar rasi bintang di teleskop.'; const t = target(), P = G.P; if (s.k === 'ab') return T(s.t) + '. Khusus sekarang, dayanya gratis.'; const far = t && t.distanceTo(P.pos) > 260; const L = Object.values(W).find(w => t && w.pos.distanceTo(t) < w.R + 60); return far && L ? { t: `${T(s.t)}. Tempatnya jauh, di ${L.nama}. Mau kuantar?`, o: [{ t: 'Terbang ke sana', fn: () => G.flyTo(L.id) }, { t: 'Aku sendiri saja', g: 1, fn: () => zsay('Siap! Ikuti tanda kuning.') }] } : `${T(s.t)}. ${s.hint ? T(s.hint) : 'Ikuti tanda kuning di layar.'}`; }

async function selesai() {
  const i = S.cur, m = MIS[i], n = S.miss === 0 ? 3 : S.miss <= 2 ? 2 : 1; S.stars[i] = Math.max(S.stars[i] || 0, n); S.cur++; S.step = 0; S.miss = 0; m.kartu.forEach(k => { if (!S.cards.includes(k)) S.cards.push(k); }); save(true); drawPesan(); sfx('menang'); gainXP(60 + n * 15); if (i === 7) letakKelana();
  await layarSelesai(i, n); if (i === 7) await tamat(); startStep(S.cur < 8);
}
function layarSelesai(i, n) {
  return new Promise(res => { const m = MIS[i], [q, a, w, ide] = REFLEKSI[i]; modal(`Misi ${i + 1} selesai: ${m.nama}`, c => {
    c.innerHTML = `${starRow(n)}<p style="margin-top:8px"><b>Yang kamu pelajari:</b> ${esc(m.belajar)}</p>${i < 7 ? `<p>Potongan pesan ${i + 1} dari 7 terkumpul. Kartu ilmu baru ada di Jurnal.</p>` : ''}<h3 style="margin:14px 0 6px;font-size:20px">Ceritakan kepada Zetta</h3><p>${esc(q)}</p><div id="rf"></div><p id="fb" hidden></p>`; const rf = c.querySelector('#rf'), fb = c.querySelector('#fb'); let sudah = false; const say = (t, k) => { fb.hidden = false; fb.textContent = t; fb.className = k; };
    const beri = p => { if (!sudah) { sudah = true; if (p && add(S.refl, i)) gainXP(p); } };
    const opsi = () => { const d = document.createElement('div'); d.className = 'pil'; [a, ...w].sort(() => Math.random() - .5).forEach(t => { const b = document.createElement('button'); b.textContent = t; if (t === a) b.dataset.ok = 1; b.onclick = () => { if (t === a) { sfx('ya'); say('Tepat! ' + ide, 'o'); beri(15); b.classList.add('on'); } else { sfx('salah'); say('Hmm, belum. Coba ingat lagi yang terjadi di misi.', 'b'); beri(0); } }; d.append(b); }); rf.append(d); };
    if (S.ai) { rf.innerHTML = '<form class="row" autocomplete="off"><input class="inp" style="flex:1;width:auto" maxlength="240" aria-label="Penjelasanmu" placeholder="Jelaskan dengan kalimatmu sendiri"><button class="bt">Kirim</button></form>'; const f = rf.firstChild; f.onsubmit = async e => { e.preventDefault(); const v = f.children[0].value.trim(); if (!v) return; say('Zetta sedang membaca...', ''); try { const k = await nilai(q, ide, v); if (!c.isConnected) return; if (k >= 2) { sfx('ya'); say((k === 3 ? 'Jelas sekali! ' : 'Hampir lengkap! ') + ide, 'o'); beri(k === 3 ? 25 : 18); } else { sfx('zetta'); say('Terima kasih sudah mencoba. Begini gagasannya: ' + ide, ''); beri(8); } } catch { if (c.isConnected) { rf.innerHTML = ''; opsi(); say('JEV belum menjawab, jadi pilih saja dari jawaban ini.', ''); } } }; } else opsi();
    const r = document.createElement('div'); r.className = 'row'; const b = document.createElement('button'); b.className = 'bt k'; b.id = 'lanjutMisi'; b.textContent = i < 7 ? 'Misi berikutnya' : 'Lihat akhir cerita'; b.onclick = () => { closeModal('done'); res(); }; r.append(b); c.append(r); }, { small: true, lock: true, focus: '#lanjutMisi' }); });
}
function tamat() {
  return new Promise(res => { const P = S.ending === 'pulang'; modal(P ? 'Kelana pulang' : 'Kelana melanjutkan', c => { c.innerHTML = `<div class="pg" style="grid-template-columns:repeat(5,22px);float:right;margin:0 0 10px 14px">${PESAN.map(p => `<i class="${p ? 'a' : ''}"></i>`).join('')}</div>
<p>${P ? 'Tiga hari kemudian, Kelana tiba di Cincin Garuda. Komandan Sekar menyiapkan lampu selamat datang. Bu Ratri mengirim tomat. Mbah Lintang membaca satu per satu nama murid yang tertulis di piringan emasnya.' : 'Dengan layar surya baru, Kelana menuju tempat yang belum bernama. Setiap malam, antena Cincin Garuda menangkap ketukannya. Dua ketukan untuk halo. Tiga ketukan untuk rindu.'}</p><p>Sekarang giliran anak-anak STEM City menulis pertanyaan baru untuk dibawa ke bintang.</p><p><b>Hadiah: Layar Surya.</b> Panggil lewat Menu Zetta. ${P ? 'Kelana bisa kamu temui di luar Cincin Garuda.' : 'Kelana masih bisa kamu kunjungi di Tepi Gelap.'}</p><p>Terima kasih sudah bermain. STEM City 5: Outer Space, pengembang @mtamim.</p>`; const r = document.createElement('div'); r.className = 'row'; const b = document.createElement('button'); b.className = 'bt k'; b.id = 'tamatOk'; b.textContent = 'Jelajah bebas'; b.onclick = () => { closeModal('done'); G.fw = 12; res(); }; r.append(b); c.append(r); }, { lock: true, small: true, focus: '#tamatOk' }); });
}

// ---------- bicara dengan tokoh ----------
export async function talk(id) {
  if (G.dialog || busy) return; const n = NPC[id], s = cur(), q = npcs.find(k => k.id === id); G.talkTo = q; q.st = 'wave'; setTimeout(() => { q.st = 'idle'; }, 1600); add(S.met, id); const who = id;
  if (s?.k === 'talk' && s.npc === id) { busy = true; G.dialog = true; await lines(n.nama, n.peran, s.say.map(l => Array.isArray(l) ? [T(l[0]), l[1]] : T(l)), who, s.akhir ? 'Lanjut' : 'Siap!'); if (s.akhir) await s.akhir(); endDlg(); busy = false; if (cur() === s) maju(); return; }
  const menu = (txt) => { const o = n.qa.map(k => ({ t: k[0], fn: () => menu(k[1]) })); o.push({ t: 'Ajari aku sesuatu', fn: () => menu(openCard(n.topik, true)) }, { t: 'Beri aku teka-teki', fn: () => { endDlg(); askQuiz(); } }, { t: 'Sampai jumpa', g: 1, fn: endDlg }); dlg(n.nama, n.peran, txt, o, S.ai ? { ph: `Tanya ${n.nama} apa saja`, fn: async v => { dlg(n.nama, n.peran, 'Hmm, sebentar ya...', []); const j = await tanyaTokoh(id, v); if (G.dialog && G.talkTo === q) menu(j); } } : null); speak(txt, who); }; menu(pick(n.sapa));
}
/** Mengulang teka-teki sebuah misi dari Jurnal */
export async function ulang(i) { let n = 0; for (const id of MIS[i].pz) { const w = await puzzle(id); if (w === null) return; n += w; } const b = n === 0 ? 3 : n <= 2 ? 2 : 1, old = S.stars[i] || 0; if (b > old) { S.stars[i] = b; save(); gainXP(20 * (b - old)); toast(`Bintang misi ${i + 1} menjadi ${b}!`); } else toast(b === 3 ? 'Sempurna lagi!' : 'Bintangmu tetap. Coba lagi kapan saja.'); }
