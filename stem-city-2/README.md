# STEM City 2: Pulau Langit

Buka `index.html` dengan Chrome atau Edge. Tidak perlu memasang apa pun. Internet hanya dipakai untuk AI JEV.

| Tombol | Guna |
|---|---|
| WASD, Shift, Spasi, C | Berjalan, berlari, lompat atau naik, turun saat terbang |
| E | Bicara atau membantu |
| F | Naik, turun, atau memanggil kendaraan |
| T, Q | Bicara dengan Zetta, melihat semua kemampuannya |
| M, J, Esc | Peta, Jurnal, Pengaturan |

Untuk guru: Jurnal → Kemajuan memuat hasil tiap bidang, kalimat penjelasan anak, dan tombol salin laporan.

Mengubah kode: sunting berkas di `src/`, lalu jalankan `npm install` dan `npm run build`. Alasan desain ada di `ANALISIS.md`.

## Buku panduan

`Panduan-STEM-City-2.pdf` (13 halaman A4) dibuat dari `panduan/panduan.html`. Setelah mengubahnya, jalankan `node panduan/buat-pdf.cjs` (butuh Playwright dan `npm install`).

## Dua versi

- `index.html`: AI JEV menyala sejak awal.
- `index-kode-ai.html`: selalu mulai tanpa AI. AI baru menyala setelah kodenya dimasukkan, di layar awal atau di Pengaturan. Kemajuannya disimpan terpisah dari `index.html`.

Ganti kode dengan `npm run kode -- KODEBARU`, lalu `npm run build -- index-kode-ai.html`. Berkas hanya menyimpan sidik kodenya. Kunci ini mencegah anak menyalakan AI sendiri, tetapi bukan pengaman server: orang yang paham pemrograman tetap bisa melewatinya.
