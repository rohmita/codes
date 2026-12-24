# Nalar City

Game web 3D dunia terbuka untuk belajar matematika, logika, sains, dan berpikir komputasional (SMP/SMA).
Pembuat: **@mtamim**. Kota, tokoh, model, dan musiknya orisinal.

**Main:** buka `index.html` di browser. Satu file, tidak perlu internet. Sudah diuji di Chromium (Chrome/Edge); Firefox dan Safari belum diuji.

## Isi

- 8 misi cerita: rute vaksin (graf), tangga penyelamat (Pythagoras/trigonometri), lompatan mobil
  (parabola), program drone (algoritma), pemadaman (gerbang logika), krisis air (takaran dan debit),
  buru Glitch (statistik dan pencarian biner), sandi terakhir (biner dan Caesar).
- Side quest: taksi, uji kecepatan, pasar, Menara Hanoi, sandi grafiti, 16 Kartu Ilmu.
- Minimap, GPS, peta, ponsel, wanted level dengan sidang tilang (soal jarak rem), bengkel,
  radio, siang-malam, rapor yang bisa disalin, mode guru (buka semua misi).

## Kontrol

| Aksi | Keyboard | Sentuh |
|---|---|---|
| Gerak / mengemudi | WASD atau panah | joystick |
| Bicara / mulai misi | E | AKSI |
| Naik / turun / panggil mobil | F | MOBIL |
| Lari / turbo | Shift | TURBO |
| Lompat / rem | Spasi | REM |
| Ponsel, peta, radio | P, M, R | tombol di layar |

## Mengubah game

```bash
npm install
npm test        # memeriksa semua generator soal dan level drone
npm run build   # menghasilkan index.html
```

| Folder | Isi |
|---|---|
| `src/edu/` | soal dan logika murni. Ubah angka soal di sini |
| `src/missions/` | alur dan dialog misi |
| `src/world/`, `src/game/`, `src/ui/` | kota 3D, permainan, tampilan |

Fitur dan cara main lengkap ada di [PANDUAN.md](PANDUAN.md). Alasan desain ada di [ANALISIS.md](ANALISIS.md).
