---
name: web-learning-app
description: Membangun web app pelajaran interaktif bergaya kursus langkah-demi-langkah (seperti Brilliant.org) sebagai SATU file HTML - pita header biru dengan bilah kemajuan, satu konsep per kartu, simulasi yang bisa dimainkan, umpan balik langsung, tombol Lanjut yang terkunci sampai aktivitas selesai, latihan, tantangan acak, skor dan bintang di akhir; font Lexend dan palet objek oranye/kuning/biru yang cerah. Gunakan skill ini setiap kali pengguna meminta aplikasi belajar interaktif, pelajaran interaktif, kursus mini, modul digital, explorable explanation, simulasi + latihan, atau "seperti Brilliant" untuk mata pelajaran APA PUN (matematika, fisika, kimia, biologi, ekonomi, bahasa, informatika, geografi), untuk jenjang SMP/SMA/umum, walau hanya berkata "buatkan pelajaran interaktif tentang X" atau "buat aplikasi serupa untuk topik Y".
---

# web-learning-app

Skill ini menghasilkan pelajaran interaktif satu file HTML dengan pola yang sudah terbukti: **pelajar belajar dengan berbuat**. Setiap langkah adalah satu kartu dengan satu ide, satu aktivitas, dan umpan balik langsung. Bacaan hanya mengantar aktivitas.

Berkas pendukung (baca sesuai kebutuhan):

| Berkas | Kapan dibaca |
|---|---|
| `assets/template.html` | **Selalu.** Ini kerangka kerja (shell, CSS, helper). Salin, lalu ganti hanya array `STEPS` dan `RECAP`. |
| `references/design.md` | Saat memilih palet mata pelajaran, atau menambah komponen visual baru. |
| `references/widgets.md` | Saat merancang simulasi: katalog pola interaksi (timbangan SVG, slider + visual, seret-kelompokkan, tombol jebakan, generator soal) beserta kodenya. |
| `examples/aljabar.html` | Contoh pelajaran lengkap 10 langkah (Pengenalan Aljabar) untuk ditiru nada dan kepadatannya. |
| `scripts/smoke.js` | Setelah file jadi: uji klik semua langkah, cek error, tangkap layar terang/gelap/HP. |

## Alur kerja

1. **Tentukan topik, jenjang, dan bahasa.** Default: Bahasa Indonesia, sapaan "kamu", jenjang dari permintaan (kalau tidak disebut, SMP). Jangan bertanya kalau bisa diputuskan sendiri.
2. **Cari "momen aha" dan miskonsepsi.** Tulis untuk diri sendiri 2-4 miskonsepsi umum pada topik itu (mis. "1/3 < 1/4 karena 3 < 4"). Setiap miskonsepsi menjadi satu simulasi atau satu tombol jebakan. Inilah yang membuat simulasi lebih baik dari buku.
3. **Rancang alur 8-12 langkah** dengan busur berikut (sesuaikan isi, pertahankan ritme):

   | # | Jenis langkah | Tujuan |
   |---|---|---|
   | 1 | **Teka-teki pembuka** | Masalah konkret yang bisa ditebak tanpa rumus. Visual besar (35-55% layar). Pilihan ganda. |
   | 2 | **Eksplorasi bebas** | Pelajar memanipulasi simulasi (slider/stepper/seret) dan melihat sebab-akibat sampai mencapai kondisi target. |
   | 3 | **Beri nama** | Baru sekarang istilah resmi diperkenalkan, dikaitkan ke yang barusan dimainkan. + 1 soal cepat. |
   | 4-6 | **Konsep inti + misi** | Satu konsep per kartu. Tiap kartu punya misi (🎯) yang selesai saat kondisi tercapai. |
   | 7 | **Aturan + jebakan** | Simulasi prosedur dengan tombol "cara salah" berwarna merah muda yang menunjukkan akibatnya lalu otomatis kembali. |
   | 8 | **Latihan** | 3-4 soal campuran (isian angka + pilihan ganda), petunjuk muncul setelah salah 2×. |
   | 9 | **Tantangan kilat** | 5 soal acak dari generator, titik progres. |
   | 10 | **Selesai** | Skor "benar pada percobaan pertama", bintang, 4 kartu ringkasan konsep, tombol ulangi. |

4. **Salin `assets/template.html`** ke `<folder-topik>/index.html` dan isi `STEPS`, `RECAP`, `LESSON` (judul, logo huruf/simbol), palet (`:root`), serta `<title>` dan `<meta name="claude:search">`. Kerangka sudah menangani: header & progres, navigasi Kembali/Lanjut, kunci Lanjut, confetti, skor, penyimpanan kemajuan (localStorage + `claude.hot`), tema gelap, mode HP, reduced-motion.
5. **Uji** dengan `node scripts/smoke.js <path-html>` (Playwright sudah ada di lingkungan cloud). Skrip memuat halaman, menangkap error konsol, dan menyimpan tangkapan layar. Lalu jalankan klik-lewat semua langkah seperti di contoh smoke (lihat komentar di dalam skrip) dan **lihat** tangkapan layarnya. Perbaiki tumpang-tindih, teks terpotong, simulasi yang tidak bereaksi.
6. **Serahkan**: commit file ke repo jika ada repo, dan bila alat artifact tersedia, terbitkan sebagai artifact (`publish_files`) agar bisa langsung dibuka. Jelaskan singkat isi tiap langkah ke pengguna.

## Kontrak sebuah langkah

```js
{tag:'Variabel',                // label bab kecil (pil biru)
 title:'Beri nama kotaknya: x', // judul 4-8 kata, kalimat biasa
 body:`...HTML...`,              // pakai id lokal pendek (#b, #o, #n); kartu dirender ulang tiap pindah langkah
 init(r,api){ ... }}             // r = elemen kartu, api.done() membuka tombol Lanjut,
                                 // api.attempt(key, benarPertamaKali) mencatat skor
```

Helper siap pakai di template:
- `mc(host, opsi[], jawaban, {key, api, ok, no, then})` - pilihan ganda; salah → tombol bergetar & nonaktif, benar → penjelasan hijau-toska. `host` harus diikuti `<div class="fb"></div>`.
- `num(host, jawabanAngka, {key, api, ok, hint, then})` - isian angka dengan Enter, petunjuk setelah salah kedua.
- `dragSort(r, {items, trays, onDone, wrongMsg})` - seret/ketuk item ke kotak kategori (generik untuk mengelompokkan apa saja).
- `challenge(r, {n, make, api})` - tantangan kilat dengan generator soal acak.
- `fb(el, 'ok'|'no'|'hint', html)`, `confetti()`, `$()`.

## Prinsip pedagogi (alasan di balik pola)

- **Berbuat dulu, istilah belakangan.** Istilah yang muncul setelah pengalaman akan menempel ke sesuatu yang konkret; istilah yang muncul duluan hanya dihafal.
- **Satu kartu, satu ide.** Kalau kartu butuh dua paragraf penjelasan, pecah jadi dua langkah.
- **Setiap umpan balik menjelaskan "mengapa"**, bukan sekadar "Benar!". Contoh: "✓ 2x + 3x = 5x dan 3 + 1 = 4." Untuk jawaban salah, beri arah, bukan jawaban.
- **Misi dengan kondisi terukur** (🎯 "buat nilainya tepat 15") lebih memikat daripada "coba geser slider".
- **Biarkan pelajar mencoba cara salah dengan aman.** Tombol jebakan memperlihatkan akibatnya (timbangan miring, rangkaian padam, grafik meleset), lalu memulihkan keadaan dan menjelaskan aturannya.
- **Simulasi harus jujur**: angka di layar dihitung dari model, bukan ditulis tangan. Status visual (miring, terang, cepat) mengikuti nilai sebenarnya.
- **Skor memaafkan**: pelajar selalu bisa melanjutkan; skor hanya menghitung benar pada percobaan pertama.

## Gaya bahasa

Bahasa Indonesia yang hangat dan ringkas, kalimat pendek, "kamu". Judul berbentuk kalimat biasa (bukan HURUF KAPITAL). Istilah baru ditebalkan sekali saat diperkenalkan. Hindari emoji kecuali 🎯 pada misi dan 🎉 di akhir tantangan. Untuk bahasa lain, ikuti bahasa pengguna dan terjemahkan juga label kerangka (Lanjut, Kembali, Periksa, Langkah x dari y).

## Desain singkat (rinci di `references/design.md`)

- **Font**: Lexend (Google Fonts) 400/500/600/700 untuk semuanya: dirancang untuk keterbacaan pelajar. Judul 28-44px tebal 700, isi 16-17px, angka besar 40-44px.
- **Warna peran** (ganti nilainya per mata pelajaran, bukan perannya):
  - `--band` pita header biru elektrik `#2346ff`
  - `--a` objek utama/variabel oranye `#ff6a3d` (bayangan `--ad`)
  - `--b` objek kedua/satuan kuning `#ffc531` (bayangan `--bd`)
  - `--pink` aksen misi & tombol jebakan `#ff3f86`
  - `--ok` benar toska `#0aa5a0`, `--bad` salah merah `#e5484d`
  - latar `#f4f6ff` / malam `#0e1220`, kartu putih / `#171c2d`
- **Bentuk**: kartu radius 24px, tombol radius 14px dengan "bibir" bayangan 4px di bawah (terasa bisa ditekan), opsi pilihan radius 16px, target sentuh ≥ 44px.
- **Gerak**: kartu masuk naik 12px, timbangan/objek bertransisi pegas 0.7s, tombol Lanjut berdenyut saat aktif, confetti saat langkah selesai; semua mati di `prefers-reduced-motion`.

## Daftar periksa sebelum menyerahkan

- [ ] Setiap langkah bisa diselesaikan; tombol Lanjut terbuka di semua langkah (uji klik-lewat).
- [ ] Tidak ada error konsol; tidak ada scroll horizontal pada lebar 360px.
- [ ] Simulasi utama terlihat di layar pertama langkahnya tanpa perlu scroll jauh.
- [ ] Mode gelap terbaca (cek tangkapan layar gelap).
- [ ] Umpan balik setiap soal menjelaskan alasannya.
- [ ] Generator tantangan hanya menghasilkan soal dengan jawaban bersih (bilangan bulat, tidak negatif kecuali disengaja).
- [ ] CSS tambahan tidak memakai nama kelas milik kerangka (`bar`, `card`, `btn`, `opt`, `fb`, `tile`, `tray`, `pool`, `stage`, `panel`, `dots`, `log`, `tasks`, `prog`, `top`, `meta`). Contoh: diagram batang pakai `.sbar`, bukan `.bar` (bentrok dengan bilah bawah dan merusak seluruh tata letak).
- [ ] Klaim angka di umpan balik dicek terhadap data simulasinya.
- [ ] `<title>` dan `<meta name="claude:search">` diperbarui sesuai topik.
