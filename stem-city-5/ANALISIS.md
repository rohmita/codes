# STEM City 5: Outer Space — analisis dan rancangan

Pengembang: @mtamim. Dokumen ini dibuat sebelum kode ditulis dan diperbarui setelah diuji.

## 1. Apa yang dipelajari dari seri sebelumnya

Bahan yang tersedia hanya panduan Seri 3 (OCEAN). Seri 1 tidak terlampir, jadi "berbeda dari Seri 1"
diartikan sebagai: bukan kota datar di Bumi, bukan ulangan OCEAN dengan latar hitam.

| Dipertahankan (ciri seri) | Diganti total |
|---|---|
| Raka, Dina, Zetta; huruf Baloo dan Lexend | Dunia datar menjadi **planet bulat yang bisa dikelilingi** |
| Mode awal tanpa AI, mode JEV dengan kode | Udara tabung menjadi **daya surya** (makin jauh Matahari, makin lemah) |
| 8 misi, bintang, jurnal, kartu ilmu | Tekanan menjadi **gravitasi yang berubah di tiap dunia** |
| Tidak ada kalah, petunjuk bertahap | Tujuh nada menjadi **35 titik pesan** yang akhirnya membentuk gambar |
| Kak Togi muncul lagi | Semua teka-teki baru, tidak ada yang mengulang OCEAN |

## 2. Gagasan inti: ruang angkasa sebagai mekanik, bukan latar

1. **Arah "atas" mengikuti planet.** Pemain bisa berjalan sampai ke sisi sebaliknya. Di Cincin Garuda, "atas" menuju poros.
2. **Rasio lompatan memakai gravitasi asli.** Bulan 1,62; Mars 3,71; Europa 1,31; Titan 1,35 m/s².
3. **Hampa udara tidak mengerem.** Di luar gravitasi, pemain terus meluncur sampai mendorong ke arah sebaliknya.
4. **Cahaya mengikuti hukum kuadrat terbalik.** Daya Zetta terisi 100% di Bulan, 43% di Mars, 4% di Europa, 1% di Titan.
5. **Titan bisa diterbangi dengan sayap**, karena udaranya rapat dan gravitasinya kecil.

## 3. Cerita

Antena Cincin Garuda menangkap ketukan 2, 3, 5, 7, 11. Tidak ada benda alam yang dikenal mengetuk bilangan prima,
jadi ada **pengirimnya**. Tiap misi memulihkan 5 dari 35 titik pesan. Karena 35 = 5 × 7, pesan itu ternyata gambar:
wajah yang mirip Zetta. Pengirimnya Kelana, wahana buatan anak-anak STEM City 40 tahun lalu, kakak Zetta.
Pemain memilih sendiri akhir ceritanya, dan kedua pilihan sama baiknya.

## 4. Peta STEM

| Misi | Tempat | Konsep | Teka-teki |
|---|---|---|---|
| 1 Ketukan dari Gelap | Cincin Garuda | Hukum Newton 1 dan 3, bilangan prima | Semburan rem; pola ketukan |
| 2 Air di Kawah Gelap | Bulan | Jatuh bebas, es, kesetaraan reaksi | Palu dan bulu; pecah air |
| 3 Jendela ke Mars | Bulan ke Mars | Sudut, orbit, laju cahaya | Jendela luncur; jeda sinyal |
| 4 Kebun Merah | Mars | Energi surya, pemrograman, perulangan | Program si Semut |
| 5 Batu yang Mengancam | Sabuk Asteroid | Massa jenis, pembelokan | Kenali batu; dorong pelan |
| 6 Laut di Balik Es | Europa | Pemanasan pasang surut, bukti ilmiah | Remas Europa |
| 7 Sayap di Titan | Titan | Gaya angkat, parabola, faktor | Fokus parabola; pesan 35 titik |
| 8 Kakak di Tepi Gelap | Lewat Neptunus | Ketapel gravitasi, putaran, waktu paruh | Ketapel; samakan putaran; baterai |

## 5. Batas JEV dan akibatnya pada rancangan

Uji nyata ke `https://taraka.id/api/jev.php` (25 Desember 2026): 9 ucapan anak, 5 pertanyaan per panggilan, sampai 70 opsi topik.

- Waktu jawab 0,7 sampai 1,4 detik. CORS terbuka, sehingga bisa dipanggil langsung dari berkas HTML.
- JEV **memilih dan menilai, tidak menulis**. Maka: JEV memahami maksud, isi jawaban berasal dari kartu ilmu yang sudah ditulis di dalam game. Zetta tidak bisa mengarang fakta.
- Permintaan kedua kadang meleset ("bikin roket ungu" terbaca juga sebagai "ganti warna"). Maka: perintah kedua hanya dijalankan bila kalimat memuat kata sambung dan keyakinan tinggi.
- Keyakinan rendah berarti Zetta **bertanya balik** dengan dua tombol.
- Hitungan ("12 × 7", "30 kg di Mars") dikerjakan kode, bukan AI, supaya pasti benar.
- Panggilan gagal: Zetta beralih ke pengenal kata kunci di perangkat. Permainan tidak pernah menunggu AI.

## 6. Keamanan anak

- Tanpa AI tidak ada data yang dikirim.
- Dengan AI, kalimat anak dikirim ke taraka.id; email dan angka panjang disamarkan dulu, nama dan alamat tidak.
- Kalimat tentang bahaya nyata dijawab dengan ajakan bicara ke orang dewasa, SAPA 129, dan 112. Pemeriksaan kata kunci lokal tetap berjalan tanpa AI.
- Kode akses adalah pagar untuk anak, bukan pengaman penuh: siapa pun yang membongkar berkas HTML bisa melewatinya.

## 7. Yang disederhanakan (juga tertulis di Jurnal)

Ukuran dan jarak dunia dipadatkan. Planet tidak beredar selama bermain. Saturnus tampak jelas dari Titan, padahal kabutnya
tebal. Sepatu magnet dan gravitasi asteroid dibuat lebih kuat. Kelana dan teknologi Zetta adalah rekaan.

## 8. Hasil uji (25 Desember 2026, Chromium tanpa layar)

| Yang diuji | Hasil |
|---|---|
| Tamat 8 misi tanpa internet, Raka dan Dina, kedua akhir cerita | Selesai, 0 galat, 0 permintaan jaringan. Penggerak uji memindahkan tokoh ke tujuan dan memakai jawaban benar |
| 32 kemampuan Zetta di Mars, Titan, Cincin Garuda, Tepi Gelap | Semua berjalan, 0 galat |
| Kendali papan ketik: jalan, lompat, pintu udara, terbang manual ke Bulan, mendarat | Berjalan |
| Lompatan | 0,8 m di Cincin Garuda, 6,1 m di Bulan |
| Tuas sentuh, geser pandang, layar 390×844 dan 844×390 | Berjalan |
| Simpan lalu muat ulang; penyimpanan diblokir peramban | Kemajuan kembali; game tetap jalan dan memberi tahu pemain |
| JEV langsung, 8 kalimat | Dimengerti, 1,3 sampai 1,8 detik (hitungan 4 milidetik, dikerjakan di perangkat) |
| JEV terputus, balasan rusak, batas 429 | Zetta beralih ke kata kunci, permainan lanjut |

Belum diuji: ponsel sungguhan, suara, kelancaran di kartu grafis sungguhan, dan percobaan oleh anak.

## 9. Membangun ulang

`npm install`, lalu `npm run build`. Hasilnya satu berkas `STEM-City-5-OUTER-SPACE.html`.
