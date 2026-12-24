# Nusa Balok

Game dunia balok 3D untuk siswa SMP/SMA. Pemain terdampar di pulau tropis dan membangun
peradaban dari nol bersama Jali, seekor jalak. Sains di sini adalah hukum dunia: kayu
terapung karena massa jenisnya, jembatan runtuh bila bentangnya berlebihan, resep harus
dibuktikan lewat percobaan.

Pembuat: **@mtamim**

## Cara menjalankan

Buka `dist/nusa-balok.html` di peramban. Hanya satu berkas, tidak perlu internet, server,
atau pemasangan. Perlu peramban dengan WebGL 2.

Kemajuan tersimpan otomatis di peramban yang sama (`localStorage`). Memindahkan berkas,
memakai mode penyamaran, atau menghapus data peramban dapat menghilangkan kemajuan.

Fitur dan cara main: lihat [PANDUAN.md](PANDUAN.md).
Rancangan, aturan fisika, dan penyederhanaannya: lihat [ANALISIS.md](ANALISIS.md).

## Untuk pengembang

```bash
npm install
```

```bash
npm test
```

```bash
npm run build
```

`npm test` menguji aturan dunia dan memainkan semua misi di tingkat logika.
`npm run build` menghasilkan `dist/nusa-balok.html`.

Uji main di peramban membutuhkan Playwright, yang tidak tercantum di `package.json`:

```bash
npm install --no-save playwright
```

```bash
npx playwright install chromium
```

```bash
npm run e2e
```

Tangkapan layar hasilnya ada di `e2e/out/`.

### Susunan kode

| Folder | Isi |
|---|---|
| `src/logic/` | Dunia, fisika, resep, energi, rangkaian, robot, misi, simpan. Tidak bergantung pada tampilan |
| `src/view/` | Three.js: chunk, tekstur, model, langit, air, gerak pemain |
| `src/ui/` | HUD, panel, kontrol keyboard, mouse, dan sentuh |
| `src/audio/` | Musik dan efek suara yang dibuat saat berjalan |
| `tests/` | Uji otomatis; `bot.js` adalah pemain otomatis |
| `e2e/` | Uji main lewat Chromium |

## Yang sudah diuji

- Uji logika: aturan struktur, apung, pasir, air, resep, energi, rangkaian, robot,
  simpan dan muat, serta semua misi dan tugas sampingan.
- Uji logika memeriksa bahwa bahan setiap misi tersedia di pulau dan bisa dicapai dengan
  berjalan atau berenang (pencarian jalur, bukan gerak sungguhan).
- Uji main di Chromium, membuka berkas lewat `file://` dengan jaringan diblokir: semua misi
  dan robot lewat tombol antarmuka, muat ulang, mode bebas, grafis ringan, rapor, tanpa
  galat konsol.
- Rakit (misi 2), jembatan (misi 3), dan mercusuar (misi 6) juga disusun dengan berjalan,
  membidik, dan menekan tombol.
- Tampilan ponsel tegak (390×844) dan mendatar (844×390) dengan sentuhan tiruan.

## Yang belum diuji

- **Belum dicoba siswa atau guru sungguhan.** Tingkat kesulitan, kejelasan petunjuk,
  ambang bintang, dan dampak belajarnya belum diketahui.
- **Belum di ponsel atau laptop fisik.** Uji memakai Chromium dengan perender perangkat
  lunak, jadi kelancaran (FPS), panas, baterai, dan pemakaian memori tidak diketahui.
- Belum di Firefox, Safari, atau iOS.
- Musik dan efek suara belum didengarkan; hanya dipastikan tidak menimbulkan galat.
- Kunci penunjuk mouse (pointer lock) tidak ikut diuji otomatis.
- Bahan misi dikumpulkan oleh bot yang langsung menjalankan aksi permainan, bukan dengan
  berjalan dan menggali satu per satu. Misi 1, 4, 5, dan robot tidak diuji dengan
  membidik (antarmukanya diuji).
- Belum ada pemeriksaan aksesibilitas (pembaca layar, buta warna).
- Penyimpanan pada `file://` dapat berbeda antar peramban.

## Lisensi pihak ketiga

Berkas hasil memuat [Three.js](https://threejs.org) (MIT) serta font Baloo 2 dan
Atkinson Hyperlegible (SIL OFL 1.1). Model, tekstur, ikon, dan musik dibuat oleh kode di
repositori ini.
