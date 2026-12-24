# Rimba Sirkuit

Gim web 3D dunia balok untuk siswa SMP/SMA: gerbang logika, tabel kebenaran, algoritma, debugging, dan biner sebagai mekanik permainan. Dibuat oleh @mtamim.

**Main:** buka [`rimba-sirkuit.html`](rimba-sirkuit.html) di peramban. Satu berkas, tanpa internet, tanpa instalasi.

- Cara main dan daftar fitur: [PANDUAN.md](PANDUAN.md)
- Rancangan, aturan simulasi, dan risiko: [ANALISIS.md](ANALISIS.md)

## Membangun dari sumber

Perlu Node.js 20 atau lebih baru.

```bash
npm install
```

```bash
npm run build
```

`npm run build` menghasilkan ulang `rimba-sirkuit.html`. Ubah berkas di `src/`, jangan hasil bangunannya.

## Uji otomatis

Uji logika (simulator, semua misi, dunia, progres):

```bash
npm test
```

Uji main penuh di Chromium dengan klik, ketukan, dan keyboard sungguhan, dalam keadaan luring. Perlu [Playwright](https://playwright.dev) terpasang global beserta Chromium-nya. Screenshot ditulis ke `e2e/out/`.

```bash
npm run e2e
```

## Susunan kode

| Folder | Isi | Bergantung pada tampilan? |
|---|---|---|
| `src/logic/` | Simulator, penilai, data misi, pemilah buah, pembangkit dunia, progres dan rapor | Tidak |
| `src/game/` | Keadaan permainan, fisika pemain, masukan, audio | Hanya `input.js` dan `audio.js` memakai API peramban |
| `src/render/` | three.js: tekstur, mesh dunia, model komponen, tokoh, langit, efek dunia | Ya |
| `src/ui/` | Panel misi, menu, minimap, inspeksi | Ya |
| `tests/`, `e2e/` | Uji otomatis | |

### Menambah atau mengubah misi

Misi adalah data di `src/logic/missions.js`: posisi papan, port, komponen yang tersedia, perilaku target (`fn`), petunjuk, pembahasan, dan solusi rujukan berbentuk denah teks (format di `src/logic/layout.js`). `npm test` memeriksa bahwa solusi rujukan lulus, hanya memakai komponen yang tersedia, muat di papan, dan bahwa papan bisa dicapai dengan berjalan.

## Keputusan yang perlu diketahui

- **Dua keluaran pada satu jalur dianggap bentrok** (bernilai 0), bukan "wired-OR". Tanpa ini misi OR bisa diselesaikan tanpa gerbang OR.
- **Kabel silang** ditambahkan di luar daftar komponen yang diminta, karena penjumlah 2 bit tidak bisa dirakit pada kisi datar tanpanya.
- Sirkuit hanya tersambung mendatar pada ketinggian yang sama.
- Penilaian tidak pernah melihat susunan komponen, hanya perilakunya.

## Yang belum diuji

- **Perangkat nyata.** Semua uji tampilan memakai Chromium tanpa GPU dengan emulasi layar ponsel. Belum dicoba di ponsel atau laptop fisik, di Safari, iOS, maupun Firefox.
- **Kecepatan.** Angka frame di mesin uji (render perangkat lunak) tidak mewakili perangkat siswa.
- **Suara.** Kode audio berjalan tanpa galat, tetapi bunyinya belum didengarkan.
- **Pointer lock** (kamera mengikuti mouse setelah klik) tidak diuji otomatis; uji memakai cara cadangan.
- **Meja besar di ponsel.** Meja Misi 8 muat di layar, tetapi petaknya hanya sekitar 15 sampai 17 px. Cubit untuk memperbesar; kenyamanan merakitnya dengan jari belum dicoba, karena uji otomatis ponsel hanya merakit Misi 1 dan 2.
- **Siswa dan guru.** Tingkat kesulitan, kejelasan teks, dan lama tiap misi belum dicoba pada pengguna sasaran.

## Lisensi pihak ketiga

three.js (MIT). Huruf Chakra Petch dan Atkinson Hyperlegible (SIL Open Font License 1.1). Model, tekstur, musik, dan efek suara dibuat oleh kode gim ini sendiri.
