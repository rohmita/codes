# STEM City 7: CYBER

Permainan 3D belajar logika, internet, dan AI untuk anak SD. Pengembang: @mtamim.

- **Main**: buka `STEM-7-CYBER.html` di peramban modern (diuji di Chromium). Satu berkas, bisa luring.
- **Bangun ulang**: `npm install`, lalu `npm run build`.
- **Uji**: `npm test` memainkan seluruh cerita. Bisa per misi, misalnya `node test/run.mjs 3 3`. Butuh Playwright.
- **Rancangan**: lihat `ANALISIS.md`.

Kode sumber ada di `src/`: `misi.js` (cerita), `puzzles.js` (panel), `logic.js` (balok perintah), `things.js` (benda yang bisa diprogram), `zetta.js` (kemampuan dan AI JEV), `world.js` (peta), `data.js` (ingatan, kartu ilmu, soal, warga).

## Buku panduan

`PANDUAN-STEM-7-CYBER.pdf` (15 halaman A4) berisi cara bermain, panduan tiap misi, letak ingatan tersembunyi, halaman untuk orang tua dan guru, serta kunci jawaban di dua halaman terakhir. Susun ulang setelah mengubah permainan dengan `npm install`, lalu `node panduan/buat.mjs` (butuh Playwright).
