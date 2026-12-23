# Luminade

Aplikasi pembuat konten H5P untuk Moodle. Seluruh aplikasi ada dalam satu berkas: `luminade.html`. Buka berkas itu di peramban, tanpa instalasi dan tanpa server.

## Format

- **Interactive Book**: halaman berisi teks, gambar, video, akordeon, soal, kuis, video interaktif, flashcards, dan hotspot
- **Interactive Video**: teks, gambar, pertanyaan, hotspot, dan lompatan pada waktu tertentu
- **Kuis**: pilihan ganda, benar/salah, isian singkat, isian rumpang
- **Flashcards**: kartu depan dan belakang
- **Image Hotspot**: titik penjelasan pada gambar

## Menerbitkan ke Moodle

1. Klik **Terbitkan**, lalu pilih versi Moodle.
   - **Terbaru**: 4.5.11, 5.0.7, 5.1.4, dan sesudahnya (H5P core 1.28)
   - **Lebih lama**: versi sebelum itu, mulai 3.9
2. Klik **Unduh .h5p**.
3. Di Moodle, tambahkan aktivitas **H5P**, lalu unggah berkasnya.

Bila Moodle menolak karena library belum terpasang, admin perlu mengunggah berkas itu sekali lewat **Site administration > H5P > Manage H5P content types**. Setelah itu guru bisa mengunggah sendiri.

## Batasan

- Proyek tersimpan di localStorage peramban, umumnya sekitar 5 MB. Unduh cadangan secara berkala.
- Setiap soal bernilai 1 poin, dan setiap kolom isian rumpang bernilai 1 poin. Ini aturan H5P.
- YouTube menolak diputar dari berkas lokal (`file://`). Waktu dan durasi tetap bisa diketik di editor.
- Kunci jawaban ada di dalam berkas H5P, jadi jangan dipakai untuk ujian penting.
- Pada target Terbaru, tanda `" ' & < >` di judul buku diganti dengan tanda yang mirip, karena Interactive Book 1.15 menampilkannya sebagai kode.

## Pengembangan

```bash
npm install
npm run dev
npm run typecheck
npm run build
```

`npm run build` menulis `luminade.html`.

`vendor/` berisi library resmi H5P dalam dua set, beserta pemutarnya. Daftar versi dan lisensinya ada di `vendor/LIBRARIES.txt`. Skrip di `tools/h5p-libs/` adalah catatan cara set itu dirakit. Path di dalamnya mengikuti mesin perakitan, jadi sesuaikan dulu bila ingin menjalankannya lagi.

## Lisensi pihak ketiga

Sebagian besar library H5P berlisensi MIT. H5P core dan H5P.MaterialDesignIcons berlisensi GPL3. Perhatikan ketentuannya bila Luminade disebarluaskan.
