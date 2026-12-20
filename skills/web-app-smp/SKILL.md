---
name: web-app-smp
description: Membangun web app lab virtual sains untuk SMP–SMA sebagai SATU file HTML (Canvas, tanpa library) bergaya "seri lab" gelap navy — panggung dua panel (lab bergambar alat asli + grafik yang terbentuk), kaca pembesar partikel, alat ukur, kartu konsep dinamis berisi angka siswa, misi otomatis, tabel data — lengkap dengan ikon & favicon SVG, dan halaman beranda seri (jalur belajar, miskonsepsi, alur guru). Gunakan setiap kali pengguna meminta simulasi, lab virtual, praktikum virtual, media interaktif, atau "app" untuk materi IPA/kimia/fisika/biologi SMP atau SMA (mis. titrasi, pH, larutan penyangga, hidrolisis, laju reaksi, kesetimbangan, stoikiometri, gas, listrik, gelombang), meminta beberapa app berseri untuk satu bab, meminta beranda/halaman depan yang menautkan app-app lab, atau meminta ikon/favicon untuk app semacam itu — walau hanya berkata "buatkan app Lab X" atau "buat seperti TitrasiLab".
---

# web-app-smp — lab virtual sains berseri

Skill ini merangkum pola dari empat app jadi (TitrasiLab, Lab pH, Lab Konjugasi, dan beranda Lab Asam-Basa). Hasilnya: app yang **akurat secara ilmiah**, **memperlihatkan mekanisme tak terlihat**, dan **terlihat satu keluarga**. Untuk murid SD gunakan skill lain (gaya lebih sederhana); skill ini untuk remaja yang siap membaca rumus.

## Isi skill
| Berkas | Kapan dibaca |
|---|---|
| `assets/template-lab.html` | **Titik awal setiap app.** Kerangka lengkap yang sudah jalan (CSS seri, bar atas, panggung, kontrol, belajar, dialog, partikel, grafik, boot). Cari komentar `GANTI`. |
| `assets/template-beranda.html` | Titik awal beranda seri; isi dari array `LABS`, `MIS`, `FLOW`. |
| `assets/examples/*.html` | Contoh jadi. Buka bagian yang relevan saja (grep), jangan baca seluruhnya: titrasi-lab (proses tetes demi tetes, buret, antrean), lab-ph (dua gelas pembanding, alat ukur), lab-konjugasi (dua mode, reaksi agen, pohon keputusan), beranda. |
| `references/desain.md` | Token warna, tipografi, tata letak, komponen, warna objek sains. |
| `references/arsitektur.md` | Struktur JS: state, model, partikel, kanvas, grafik, boot, kesalahan yang pernah terjadi. |
| `references/pedagogi.md` | Merancang konsep, penjelasan dinamis, misi, data, panduan, seri. |
| `references/ikon-favicon.md` | Resep favicon & logo. |
| `references/beranda.md` | Struktur dan aturan beranda. |
| `scripts/check_app.js` | Uji asap Playwright (error JS, overflow, tangkapan layar desktop & HP). |
| `scripts/favicon.py` | SVG → `<link rel="icon">` data-URI + pemeriksaan + pratinjau PNG. |

## Alur kerja

### 1. Rancang dulu (singkat, di kepala atau 5–8 baris ke pengguna bila permintaan kabur)
Baca `references/pedagogi.md` §1. Tentukan: konsep inti, pertanyaan kunci, mekanisme untuk kaca pembesar, alat ukur, pasangan pembanding, grafik, 4–8 misi, 3–6 miskonsepsi, model matematis. Jika pengguna meminta beberapa topik untuk satu bab, usulkan 3–5 topik fundamental dan gabungkan yang satu benang merah sebelum membangun.

### 2. Bangun model sains lebih dulu
Tulis fungsi murni (input → besaran) dan uji di Node dengan beberapa nilai yang jawabannya diketahui (mis. HCl 0,1 M → pH 1,00; CH₃COOH 0,1 M → 2,87; TE asetat → 8,72). Angka yang salah merusak seluruh app, sedangkan gaya mudah diperbaiki.

### 3. Salin template & isi
```bash
cp <skill>/assets/template-lab.html <folder-app>/index.html
```
Ganti setiap `GANTI`: judul, favicon, logo, warna identitas, segmen mode, kontrol, `model()`, `DEF()`, partikel & aturan reaksi, `drawCol()` (alat lab), `drawChart()`, `concept()`, `MS`, kolom tabel, isi dialog. Pertahankan CSS seri dan struktur; tambah komponen dari `desain.md` bila perlu. Untuk pola yang lebih kaya (buret, antrean tetes, pohon keputusan, dua mode) salin potongan dari `assets/examples/`.

Prinsip yang membuat app ini bekerja di kelas:
- **Lihat – ukur – simpulkan** di satu layar: partikel (kiri atas), alat ukur & warna (kiri bawah), grafik (kanan), penjelasan berangka (bawah).
- **Penjelasan memakai angka siswa saat itu**, bukan teks buku statis; judulnya adalah temuan.
- **Jujur soal skala**: tulis skala partikel dan tandai penyederhanaan.
- **Mulai di tengah percobaan** agar grafik dan penjelasan langsung bermakna.
- Bahasa Indonesia, angka berformat Indonesia, label kalimat biasa.

### 4. Ikon & favicon
Ikuti `references/ikon-favicon.md`: satu alat lab + satu tanda konsep, navy rx14, 64 viewBox. Ubah dengan `python3 <skill>/scripts/favicon.py ikon.svg --png <folder-cek>` dan lihat pratinjau 16px. Logo bar atas memakai glyph yang sama.

### 5. Uji — wajib sebelum menyerahkan
```bash
node <skill>/scripts/check_app.js <folder-app>/index.html <folder-cek> --click "#btnA,#btnB"
```
Lalu **lihat** `desktop.png` dan `mobile-full.png` (Read tool). Periksa daftar di bawah; perbaiki dan ulangi. Uji juga dengan semua alat ukur/toggle aktif dan setelah beberapa aksi (klik lewat `--click`).

### 6. Beranda (bila ada ≥2 app satu seri)
Salin `assets/template-beranda.html`, isi `LABS` (url ke tiap app), `MIS`, `FLOW`, ilustrasi hero dan gambar mini kartu; ikuti `references/beranda.md`. Uji dengan `check_app.js`.

### 7. Serahkan
Simpan di folder per app (`<nama-app>/index.html`). Bila tersedia alat artifact claude.ai, terbitkan (ikuti panduan servernya) dan tautkan URL itu di beranda. Ringkas ke pengguna: apa yang bisa dilakukan siswa, misi, dan cara guru memakainya.

## Daftar periksa
- [ ] Tidak ada error konsol; tidak ada scroll horizontal di 390px.
- [ ] Angka model cocok dengan nilai acuan; rentang slider dibatasi dan diberi tahu.
- [ ] Tidak ada label kanvas yang bertumpuk (cek dengan semua alat aktif, desktop & HP).
- [ ] Font grafik bukan serif (redraw setelah `document.fonts.ready`).
- [ ] Kartu konsep berubah sesuai keadaan dan memuat rumus dengan angka siswa.
- [ ] Misi terdeteksi otomatis dan memberi toast; tabel bisa disalin.
- [ ] Batalkan, atur ulang, dialog panduan, pintasan keyboard berfungsi.
- [ ] Favicon terbaca di 16px; logo, warna identitas, nama "…Lab" konsisten dengan seri.
- [ ] Tidak memuat gambar dari internet (hanya Google Fonts); satu file.
