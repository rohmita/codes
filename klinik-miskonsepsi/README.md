# Klinik miskonsepsi

Tiga aplikasi belajar yang membaca **alasan** siswa lewat JEV API (`https://taraka.id/api/jev.php`). Tiap aplikasi satu file HTML; buka langsung di peramban.

| File | Bentuk | Topik |
|---|---|---|
| `klinik-nalar.html` | Periksa, diagnosis, simulasi, kontrol ulang | Gaya dan gerak (SMP–SMA) |
| `dokter-muda.html` | Game: siswa menyembuhkan NPC | Desimal, pecahan, perkalian, keliling–luas (SD–SMP) |
| `materi-bercabang.html` | Bacaan yang jalurnya mengikuti alasan siswa | Suhu dan kalor (SMP) |

## Mengubah isi

Soal, miskonsepsi, dan dialog ada di `src/*.data.js`. Setelah mengubah, jalankan `node build.mjs`.

- `diag` = kriteria yang dikirim ke JEV. Buat yang tidak tumpang tindih.
- `kata` = kalimat orang pertama untuk pilihan mandiri. Kodenya harus sama dengan `diag`.

## Uji

- `node uji-diagnosis.mjs`: contoh jawaban siswa ke JEV sungguhan.
- `node uji-alur.cjs [folder]`: klik-lewat semua alur (butuh Playwright), termasuk tanpa JEV.

## Kalau JEV ragu atau mati

`needs_review` membuka pertanyaan lanjutan, lalu siswa memilih sendiri kalimat yang mirip pikirannya. Gagal terhubung langsung ke pilihan mandiri. Aplikasi tidak pernah mengarang diagnosis.

Bila token JEV diaktifkan, jangan menaruhnya di HTML karena semua orang bisa membacanya. Pakai perantara di server.
