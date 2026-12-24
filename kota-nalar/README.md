# Kota Nalar: Misi Cerdas

Game dunia terbuka 3D untuk belajar pemecahan masalah, matematika, logika, IPA, dan STEM. Dibuat oleh **@mtamim**.

## Memainkan

Buka `index.html` di peramban. Seluruh game ada di satu berkas itu dan berjalan tanpa internet, di PC maupun HP. Di HP, posisi mendatar paling nyaman.

| Aksi | PC | HP |
|---|---|---|
| Bergerak / mengemudi | W A S D atau panah | Tongkat kiri, GAS, REM |
| Lari | Shift | Tombol » |
| Lompat / rem tangan | Spasi | Tombol ↑ (hanya lompat) |
| Kamera | Tahan klik lalu geser | Geser layar kanan |
| Bicara / aksi | E | Ketuk tombol di layar |
| Naik / turun, panggil mobil | F, G | Tombol mobil |
| Klakson, ganti radio | H, R | TIN! (radio hanya di PC) |
| Peta, menu | M, Esc | Ketuk minimap, tombol ☰ |

## Isi

- **4 tokoh:** Bima, Raka, Nara, Sekar. Masing-masing punya satu keahlian.
- **12 misi utama dan 8 misi sampingan** dengan 18 jenis teka-teki: rangkaian listrik, keseimbangan persamaan, program robot, saringan air, deduksi, sudut panel surya, pecahan piza, jembatan, rantai makanan, tata surya, gerbang logika, kode, uang, rute terpendek, pengelompokan, simetri, campuran warna, dan kuis.
- **Bintang patroli:** melanggar aturan lalu lintas memicu pengejaran tanpa kekerasan. Pemain bisa menjauh, mengecat mobil, atau menjawab soal keselamatan saat ditilang.
- **Minimap, GPS, garasi, 20 kartu fakta, balapan, ramp, siang dan malam.** Kota ikut pulih setiap kali misi selesai.
- **Rapor belajar** per bidang dan per topik. Tingkat soal menyesuaikan jawaban.
- Kemajuan tersimpan otomatis di `localStorage` (3 tempat simpanan), hanya di peramban itu.

## Mengembangkan

```bash
npm install
npm run build
```

`build.mjs` menggabungkan `src/` (three.js, fon Bungee dan Lexend) menjadi `index.html`. Ubah berkas di `src/`, jangan `index.html`.

| Berkas | Isi |
|---|---|
| `src/main.js` | Siklus game, misi, hukum lalu lintas |
| `src/world.js`, `src/models.js` | Kota, cuaca, tokoh, kendaraan |
| `src/actors.js`, `src/input.js` | Fisika, lalu lintas, patroli, kamera, kendali |
| `src/questions.js`, `src/puzzles.js` | Bank soal dan teka-teki |
| `src/missions.js` | Cerita dan urutan misi |
| `src/ui.js`, `src/template.html` | HUD, menu, gaya |
| `src/save.js`, `src/audio.js` | Simpanan, musik, dan suara |

## Menguji

Selain `unit.mjs`, uji memerlukan Playwright dan Chromium.

```bash
node test/unit.mjs
node test/play.mjs test/out pc all
node test/drive.mjs
node test/gallery.mjs test/out hp
```

`unit` memeriksa ribuan soal acak, `play` menamatkan semua misi, `drive` menguji fisika, sentuhan, patroli, dan simpanan, `gallery` memotret tiap teka-teki.
