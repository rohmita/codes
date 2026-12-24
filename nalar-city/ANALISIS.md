# Nalar City — analisis dan desain

Game dunia terbuka 3D untuk belajar matematika, logika, berpikir komputasional, dan sains.
Pembuat: **@mtamim**. Sasaran: SMP (Fase D) dan SMA (Fase E–F).

## 1. Masalah yang harus dipecahkan

Banyak game edukasi gagal karena polanya "main dulu, lalu dipotong kuis". Pemain menganggap
soal sebagai penghalang, dan keseruan game tidak ada hubungannya dengan materi.

Aturan utama desain ini: **konsep adalah mekaniknya**. Jawaban pemain mengubah dunia game,
dan dunia game itu yang menunjukkan benar atau salah. Pendekatan ini disebut *intrinsic
integration* (Habgood & Ainsworth, 2011, *Journal of the Learning Sciences*), yang dalam studi
mereka menghasilkan belajar lebih baik daripada kuis yang ditempelkan.

| Bukan begini | Melainkan begini |
|---|---|
| "Berapa hipotenusa 5 dan 12?" | Panjang yang diketik menjadi tangga sungguhan. Kalau kurang, tangganya tidak sampai. |
| "Rumus gerak parabola?" | Sudut dan kecepatan yang dipilih menentukan apakah mobil mendarat di tongkang atau tercebur. |
| "Apa itu gerbang AND?" | Saklar yang benar menyalakan listrik satu distrik yang tadinya gelap. |
| "Apa itu perulangan?" | Drone menjalankan blok perintah pemain, dan jumlah blok dibatasi. |

## 2. Pemain

- Usia 12–18 tahun, banyak yang memakai ponsel. Karena itu ada kontrol sentuh dan mode grafis ringan.
- Kemampuan sangat beragam. Karena itu ada pilihan **SMP/SMA**, petunjuk bertingkat, dan angka acak.
- Sesi pendek (jam pelajaran 40–45 menit). Karena itu setiap misi 3–7 menit dan progres tersimpan.
- Guru perlu bukti belajar. Karena itu ada halaman **Rapor** yang bisa disalin.

## 3. Prinsip pedagogi yang dipakai

1. **Zona belajar.** Menantang tetapi terjangkau: petunjuk 3 tingkat (ide → rumus → contoh hampir jadi).
2. **Gagal itu aman.** Tidak ada game over. Jawaban salah diperlihatkan akibatnya, lalu boleh diulang.
3. **Umpan balik menjelaskan.** Setiap misi ditutup "Pembahasan" dan hubungan ke dunia nyata.
4. **Angka diacak** setiap percobaan, sehingga jawaban teman tidak bisa disalin.
5. **Beban kognitif kecil.** Satu konsep baru per misi; kalkulator tersedia di ponsel dalam game.

## 4. Peta materi

| Misi | Konsep | Mapel | Mekanik |
|---|---|---|---|
| 1. Kurir Vaksin | graf, rute terpendek, optimasi | Informatika | susun rute di peta, lalu kemudikan |
| 2. Tangga Penyelamat | Pythagoras; SMA: trigonometri | Matematika | panjang tangga muncul di dunia 3D |
| 3. Lompatan Presisi | gerak parabola | Fisika | stunt mobil melompati sungai |
| 4. Program Drone | urutan, perulangan, percabangan | Informatika | blok perintah menggerakkan drone |
| 5. Pemadaman Kota | gerbang logika, tabel kebenaran | Logika/Informatika | saklar menyalakan distrik |
| 6. Krisis Air | ruang keadaan, debit, pecahan | Matematika | teka-teki jeriken dan pompa |
| 7. Buru Si Glitch | statistik, pencilan, pencarian biner | Matematika/Informatika | deretan server, lalu kejar-kejaran |
| Final. Sandi Terakhir | bilangan biner, sandi Caesar | Informatika | buka markas Glitch |

Side quest: Taksi Nalar (fungsi linear), Uji Kecepatan (kecepatan rata-rata dan konversi satuan),
Pasar Cerdas (harga satuan, diskon bertingkat), Menara Hanoi (rekursi), Sandi Grafiti (aritmetika
modular), dan Kartu Ilmu tersembunyi.

Pemetaan fase ini disusun oleh pembuat game dan sebaiknya dicek guru terhadap ATP sekolah.

## 5. Mekanik dunia terbuka, dan alasannya

- **Wanted level** datang dari pelanggaran lalu lintas (ngebut, lampu merah, menabrak). Tidak ada
  senjata atau kekerasan. Tertangkap polisi berarti menjawab soal jarak pengereman, jadi hukumannya
  sekaligus pelajaran keselamatan: kecepatan 2× membuat jarak rem sekitar 4×.
- **Minimap dan GPS** memakai graf jalan yang sama dengan misi rute, sehingga pemain melihat
  algoritma rute terpendek bekerja setiap saat.
- **Uang dan bengkel** memberi alasan mengerjakan side quest dan melatih menghitung anggaran.
- **Jembatan terbatas** di atas sungai membuat jarak lurus berbeda dari jarak tempuh, bahan diskusi graf.

## 6. Keputusan teknis

| Pilihan | Alasan |
|---|---|
| Three.js + bloom | 3D di browser, matang, ringan dibanding mesin game penuh |
| Fisika arkade buatan sendiri | lebih enak dikendalikan dan jauh lebih kecil daripada mesin fisika |
| Semua model, tekstur, suara prosedural | orisinal, tanpa aset berlisensi, file kecil |
| esbuild → satu `index.html` | bisa dibagikan lewat flashdisk atau LMS, jalan tanpa internet |
| Logika soal dipisah di `src/edu/` | bisa diuji otomatis (`npm test`), mudah diubah guru |

## 7. Risiko dan batasan

- Ponsel lama: mode **Ringan** mematikan bayangan dan bloom.
- Skor tersimpan di browser, bukan di server. Rapor bukan alat ujian yang anti-curang.
- Game belum diuji coba dengan siswa. Tingkat kesulitan perlu disesuaikan setelah dipakai di kelas.

## 8. Saran pemakaian di kelas (45 menit)

1. 5 menit: guru mengenalkan kontrol.
2. 30 menit: siswa berpasangan; satu mengemudi, satu menghitung; bergantian tiap misi.
3. 10 menit: diskusi Pembahasan, misalnya "mengapa rute yang tampak pendek bukan yang tercepat?".
