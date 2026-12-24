# Nusa Kilat

Balapan arkade 3D keliling Nusantara. Satu berkas `index.html`, bisa dibuka tanpa internet
(three.js dan font sudah ditanam). Semua model, tekstur, suara, dan musik dibuat dengan kode.

## Main

Buka `index.html` di Chrome, Edge, Firefox, atau Safari.

| Aksi | Keyboard | Gamepad | HP |
|---|---|---|---|
| Setir | ← → / A D | stik kiri | tombol panah |
| Rem | ↓ / S | LT | Rem |
| Drift (lepas untuk boost) | Spasi + belok | RB | Drift + panah |
| Nitro | Shift / N | LB | Nitro |
| Telolet | H | L3 | Telolet |
| Kamera / ulang / jeda | C / R / P | Back / Y / Start | tombol Jeda |

Gas otomatis menyala secara bawaan.

## Isi

- **Lintasan:** Jakarta Malam, Bromo Fajar, Bali Senja, dan Lintasan Harian yang berganti tiap tanggal.
- **Kendaraan:** Si Kancil dan Angkot Ngebut; Bajaj Roket (3 bintang) dan Garuda GT (6 bintang).
- **Balapan:** 5 lawan, 2 putaran. **Lawan hantu:** 1 putaran melawan rekor sendiri.
- **Kode tantangan:** setelah finis, salin kode `NK1…` dan kirim ke teman. Ia menempelkannya di menu
  untuk balapan melawan hantumu, dengan lintasan dan lalu lintas yang sama persis.
- Nitro terisi dari nyaris tabrak, drift, nempel di belakang kendaraan lain, panel boost, dan lompatan.

## Dari game serupa

| Yang dipelajari | Sumber ide | Di Nusa Kilat |
|---|---|---|
| Ulang seketika, kejar rekor, lawan hantu, bagikan kode | PolyTrack | tombol R, hantu, kode tantangan |
| Nyaris tabrak memberi poin dan nitro | racer arkade lalu lintas | combo, slogan bak truk saat disalip |
| Drift mengisi boost bertingkat | racer kart | tiga tingkat warna percikan |

Ciri sendiri: slogan bak truk, "om telolet om", Nusantara, dan musik bernada mirip pelog.

## Mengembangkan

```bash
npm install
```

```bash
npm run build
```

```bash
npm test
```

Kode sumber ada di `src/`; `index.html` adalah hasil build. `npm test` perlu Playwright dan Chromium.
