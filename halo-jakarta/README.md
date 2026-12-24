# Halo, Jakarta

Game open-world 3D orisinal berlatar Jakarta, berjalan di browser. Seluruh game ada dalam **satu file** `index.html` (tanpa server, tanpa internet).

## Main

Buka `index.html` di Chrome, Edge, Firefox, atau Safari terbaru.

| Aksi | Keyboard | Sentuh |
|---|---|---|
| Gerak / setir | W A S D atau panah | joystick kiri |
| Lari / ngebut | Shift | Lari / Ngebut |
| Lompat / rem tangan | Spasi | Lompat / Rem |
| Naik / turun kendaraan | F | Naik / Turun |
| Aksi (misi, beli, halte, puncak Monas) | E | Aksi |
| Ganti tokoh (Raka / Sari) | Q | Ganti |
| Klakson / radio | H / R | Klakson / Radio |
| Peta (klik untuk pasang tujuan) | M | Peta |
| Jeda, volume, batalkan misi | Esc | Menu |

Kalau patah-patah, pilih grafis **Ringan** di layar judul.

## Isi

- **9 misi:** Pulang Kampung, Tarikan Pertama, Kerak Telor Anget, Copet di Pasar, Kejar Setoran, Banjir Kiriman, Grand Prix Bajaj, Ondel-Ondel Hilang, Malam Hari Jadi.
- **Tempat:** Monas, Bundaran HI, Sudirman, Kota Tua, Glodok, Istiqlal, Katedral, pasar, kampung, stadion Senayan, pelabuhan Sunda Kelapa, jalur layang MRT.
- **Kendaraan:** motor, mobil keluarga, sedan, taksi, SUV, angkot, bajaj, bus, truk, perahu karet.
- **Hidup kota:** lalu lintas jalur kiri dengan lampu merah, warga, petugas yang mengejar, siang-malam, hujan, banjir, radio dengan musik sintetis buatan sendiri.
- **Bonus:** 8 kartu pos tersembunyi, naik ke puncak Monas, jajan kerak telor, pindah lewat halte.

Kemajuan (uang, misi, kartu pos) disimpan di browser.

Analisis desain ada di [ANALISIS.md](ANALISIS.md).

## Membangun ulang

```bash
npm install
npm run build
```

Kode sumber di `src/`. Semua model, tekstur, dan suara dibuat oleh kode. Pustaka: three.js (MIT); huruf Bungee dan Plus Jakarta Sans (OFL), disertakan di dalam file.

## Batasan yang diketahui

- Gaya visual realistis-bergaya, belum foto-realistis; tokoh masih sederhana (tanpa animasi wajah).
- Tidak ada jalan layang yang bisa dilalui, dan interior gedung tidak bisa dimasuki.
- Diuji di Chromium tanpa GPU; kelancaran di perangkat asli belum diukur.
- Merek, tokoh, dan cerita bersifat fiktif. Patung di bundaran adalah desain sendiri.
