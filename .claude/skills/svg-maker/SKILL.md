---
name: svg-maker
description: Membuat berkas SVG — statis atau beranimasi — yang menjelaskan konsep (sains, matematika, proses, sistem) atau menggambarkan struktur sebagai diagram — hierarki/bagan organisasi, diagram blok, mindmap, flowchart/alur, fishbone (Ishikawa), siklus, timeline, Venn, piramida/corong, matriks 2×2/SWOT, peta konsep, swimlane, pohon masalah, ilustrasi berlabel. Gunakan skill ini setiap kali pengguna meminta SVG, diagram, bagan, skema, infografis sederhana, ilustrasi konsep, atau animasi penjelasan untuk slide, modul, LKPD, web, atau cetak — walaupun tidak menyebut kata "SVG". Also use for English requests such as "make an SVG / diagram / flowchart / mind map / fishbone / animated explainer of how X works".
---

# SVG Maker

Tujuan skill ini: menghasilkan berkas `.svg` yang **menjelaskan** — penonton menangkap satu gagasan utama dalam sekali pandang, semua teks terbaca, tidak ada yang bertabrakan, dan faktanya benar. Statis atau animasi, untuk slide, modul, web, maupun cetak.

Isi folder:
- `scripts/svgkit.py` — pustaka Python untuk diagram terstruktur: mengukur & membungkus teks, menyesuaikan ukuran bentuk, konektor yang berhenti tepat di tepi bentuk, layout siap pakai (`tree`, `mindmap`, `fishbone`, `cycle`, `timeline`, `pyramid`, `Grid`), dan animasi muncul-bertahap/aliran.
- `scripts/svgtool.py` — pemeriksa (`check`: lint + cek geometri teks di browser + pratinjau PNG + lembar frame animasi) dan pengekspor (`export`: PNG/MP4/GIF).
- `references/diagram-recipes.md` — anatomi dan aturan tata letak tiap jenis diagram + contoh kode. **Baca bagian jenis yang sedang dibuat.**
- `references/animation-patterns.md` — pola animasi teruji (CSS & SMIL) dan pemetaan konsep sains → pola. **Baca sebelum membuat animasi.**
- `assets/examples/` — contoh jadi beserta skrip pembangkitnya: `fishbone-minat-baca` (statis, svgkit), `siklus-air` (ilustrasi sains beranimasi, Mode C: latar tulis tangan + partikel SMIL + keterangan berganti), `flowchart-asesmen-diagnostik` (flowchart muncul bertahap). Buka bila butuh acuan pola kode. Catatan: contoh-contoh ini dibuat sebelum gaya buku teks (font sans, judul di dalam gambar, keterangan panjang); ikuti **gaya default** di §3, bukan tampilan contoh.

## Alur kerja

1. **Pahami konsepnya** — gagasan utama, penonton, tempat pakai, statis/animasi.
2. **Pilih bentuk visual** yang cocok dengan *hubungan* di dalam isi (tabel di bawah).
3. **Rencanakan tata letak** — kanvas, urutan baca, jumlah elemen.
4. **Bangun** — svgkit (diagram terstruktur), SVG tulis tangan (ilustrasi/animasi sains), atau campuran.
5. **Periksa** dengan `svgtool.py check`, lalu *lihat* pratinjaunya. Perbaiki sampai bersih.
6. **Serahkan** berkas `.svg` (plus PNG/MP4 bila tujuannya PowerPoint/Canva/Google Slides).

Untuk permintaan yang jelas, langsung kerjakan dengan asumsi wajar dan sebutkan asumsinya singkat; bertanya dulu hanya bila salah tebak berarti mengulang dari awal (mis. tidak jelas konsep mana yang dimaksud).

## 1. Pahami konsep

- **Satu gagasan per gambar.** Tulis dalam satu kalimat apa yang harus dipahami penonton. Semua elemen harus melayani kalimat itu; yang tidak, dibuang. Bila isinya terlalu banyak (lebih dari ±9 elemen utama atau 3 level), pecah menjadi beberapa SVG atau tahapan animasi.
- **Penonton & jenjang** menentukan istilah, kerapatan, dan ukuran huruf (SD: sedikit teks, ikon besar, warna jelas; guru/dewasa: boleh lebih padat).
- **Tempat pakai** menentukan kanvas: slide 16:9 (default 1280×720), modul A4 potret (±840×1188), persegi 1080×1080 untuk media sosial.
- **Statis atau animasi?** Animasikan bila konsepnya memang tentang perubahan: gerak, aliran, siklus, urutan sebab-akibat, transformasi (siklus air, arus listrik, peredaran darah, fase bulan, perubahan wujud), atau bila pengguna memintanya. Selain itu statis — lebih serbaguna dan bisa dicetak.
- **Akurasi.** Label yang salah lebih buruk daripada tanpa gambar. Periksa fakta sains/matematika (arah aliran, urutan tahap, nama bagian, satuan) dan gunakan istilah yang lazim di kurikulum/jenjang yang dituju. Bahasa label mengikuti bahasa pengguna.

## 2. Memilih bentuk visual

Pilih berdasarkan **hubungan** antar-isi, bukan selera:

| Hubungan dalam isi | Bentuk | Cara cepat |
|---|---|---|
| atasan–bawahan, kategori–subkategori | hierarki / bagan organisasi | `tree()` |
| masalah → penyebab → akar; tujuan → cara | pohon masalah / pohon tujuan | `tree()` dua kali (TB & BT) berbagi `root_node` |
| satu topik → banyak gagasan bercabang | mindmap | `mindmap()` |
| akibat dengan banyak kategori penyebab | fishbone (Ishikawa) | `fishbone()` |
| langkah berurutan + keputusan ya/tidak | flowchart | `node` + `edge` + `Grid` |
| komponen sistem + aliran sinyal/materi/energi | diagram blok | `node` + `edge` + `flow()` |
| beberapa pelaku dalam satu proses | swimlane | resep |
| tahap yang berulang | siklus | `cycle()` |
| peristiwa dalam urutan waktu | timeline | `timeline()` |
| tingkatan, prioritas, penyaringan | piramida / corong | `pyramid()` |
| persamaan–perbedaan, irisan | Venn | resep |
| dua dimensi penilaian | matriks 2×2 / SWOT / kuadran | resep |
| konsep + relasi bernama ("menghasilkan", "terdiri dari") | peta konsep | `node` + `edge(label=...)` |
| bagian-bagian benda nyata (sel, bunga, lapisan bumi) | ilustrasi berlabel | tulis tangan + `callout()` |
| gaya, rangkaian, cahaya, gelombang, grafik fungsi | diagram fisika / matematika | resep (koordinat dihitung Python) |
| proses fisik yang bergerak | ilustrasi animasi | tulis tangan + pola animasi |

Sebelum membangun, baca bagian jenis tersebut di `references/diagram-recipes.md` — di sana ada anatomi, aturan, dan kesalahan khas tiap jenis.

## 3. Rencana tata letak dan gaya

### Gaya default: gambar buku teks resmi sekolah

Kecuali pengguna meminta gaya lain, setiap gambar dibuat seperti **ilustrasi di buku teks resmi sekolah** (buku siswa/buku guru): bersih, datar, tenang, dan bisa dicetak.

- **Font serif Cambria** untuk semua teks: `Cambria, Caladea, Georgia, 'Times New Roman', serif` (sudah default di svgkit sebagai `FONT`). Caladea punya metrik identik dengan Cambria, jadi tata letak tetap sama di perangkat tanpa Cambria. Simbol (→ ⇒ ≤ ∞ …) otomatis dibungkus font simbol oleh svgkit (`symbol_fallback`); di Mode B panggil `symbol_fallback(svg)` sebelum menyimpan.
- **Tanpa judul besar di dalam gambar.** Gambar buku teks diberi **keterangan di bawah gambar**, rata tengah: `c.caption("Garis singgung sebagai limit garis sekan", number="3.2")` → **Gambar 3.2** Garis singgung sebagai limit garis sekan. Pakai `number` hanya bila pengguna memberi nomor atau jelas untuk modul/buku; selain itu cukup teks. Jangan pakai `c.heading()` kecuali diminta (mis. poster atau slide judul).
- **Teks singkat.** Keterangan gambar = frasa pendek (≤ ±8 kata), bukan kalimat penjelasan. Label = 1–4 kata atau notasi (`P(1, 1)`, `h`, `Δy`, `f′(1) = 2`). **Tanpa paragraf, subjudul penjelasan, atau narasi tahap** di dalam gambar — penjelasan ada di teks buku, bukan di gambar. Tambahkan penjelasan lengkap hanya bila pengguna memintanya.
- **Bobot huruf normal.** Label 400–600; tebal (700) hanya untuk nomor gambar, nama bagian utama, atau hasil akhir. Hindari huruf 800/hitam.
- **Notasi matematika ala buku:** variabel miring (`<tspan font-style="italic">x</tspan>`), angka dan nama fungsi tegak (`sin`, `log`, `f′`), desimal dengan koma (0,5), operator berspasi (`2 + h`).
- **Garis & warna:** garis tepi dan sumbu gelap (#374151–#1F2937) 1,5–2 px; isian warna lembut (`tint`) dari `PALETTE`, maksimal 3–4 warna bermakna; tanpa bayangan, gradien mencolok, kartu kaca, atau sudut sangat membulat (rx ≤ 8). Latar putih polos.
- **Kotak rumus/hasil** boleh dipakai, sederhana: isian tint + garis tipis, tanpa ikon dekoratif.


**Urutan baca.** Tetapkan satu arah utama (kiri→kanan atau atas→bawah; mindmap & siklus searah jarum jam dari atas/kanan atas). Elemen yang dibaca berurutan harus sejajar pada garis yang sama.

**Tipografi** (pada kanvas lebar 1280): keterangan gambar 18–20; label utama 18–22; label sekunder 15–16; tidak ada teks < 14 (proyektor di kelas memperkecil segalanya). Font: Cambria dengan fallback (lihat gaya default di atas) — jangan memuat font dari internet. Teks horizontal; teks miring/vertikal hanya untuk label sumbu.

**Warna.** Pakai palet di svgkit (`PALETTE`, 8 warna; kombinasi tint/base/solid/ink sudah lolos uji kontras). Warna harus *bermakna* — satu warna per kategori/cabang/tahap, konsisten di seluruh gambar — dan tidak pernah menjadi satu-satunya pembeda (selalu ada label). Latar putih; teks gelap di atas isian lembut, teks putih hanya di atas isian `solid`.

**Ruang.** Margin ≥ 40; jarak antar-bentuk ≥ 24; jarak antar-level ≥ 56. Lebih baik kanvas sedikit lebih besar daripada teks berdesakan.

**Garis & panah.** Konektor 2 px warna slate (`#64748B`); panah hanya bila ada arah. Garis tidak boleh menembus teks atau bentuk lain; gunakan rute siku (`route="ortho"`) untuk flowchart/diagram blok dan kurva (`route="curve"`) untuk mindmap/peta konsep.

**Aksesibilitas.** `<title>` (judul singkat) dan `<desc>` (1–2 kalimat isi gambar) sebagai anak pertama `<svg>`, plus `role="img"`. svgkit menambahkannya otomatis dari `Canvas(title=..., desc=...)`.

## 4. Membangun

Kerjakan di folder kerja; tulis skrip Python pembangkit (`build_xxx.py`) agar mudah diperbaiki dan dijalankan ulang.

### Mode A — svgkit (diagram terstruktur)

```python
import sys; sys.path.insert(0, "<folder skill>/scripts")
from svgkit import *

c = Canvas(title="Asesmen diagnostik awal", desc="Flowchart tindak lanjut hasil asesmen")
g = Grid(x0=0, y0=0, col=280, row=130)          # posisi = PUSAT sel
start = c.node(*g(0, 0), "Mulai", shape="pill", color="green", style="solid")
tes   = c.node(*g(0, 1), "Asesmen diagnostik", sub="kognitif & non-kognitif")
cek   = c.node(*g(0, 2), "Sudah siap?", shape="diamond", color="amber")
rem   = c.node(*g(1, 2), "Pembelajaran remedial", color="coral")
lanj  = c.node(*g(0, 3), "Lanjut materi", color="teal")
c.edge(start, tes); c.edge(tes, cek)
c.edge(cek, lanj, label="Ya"); c.edge(cek, rem, label="Tidak")
c.edge(rem, tes, route="ortho", from_side="top", to_side="right")   # loop balik
c.caption("Alur asesmen diagnostik")              # keterangan singkat di bawah gambar
c.fit(aspect=16/9)                               # viewBox pas isi, rasio slide
c.save("alur-asesmen.svg")
```

Ringkasan API (detail di docstring: `python3 -c "import svgkit; help(svgkit)"`):

- `c.node(cx, cy, text, shape, color, style, size, max_width, sub, w, h, id)` → `Node`. Bentuk: `rect round pill circle ellipse diamond parallelogram hexagon cylinder`. Gaya: `soft solid outline plain`. Ukuran otomatis dari teks yang dibungkus `max_width`.
- `c.edge(a, b, label, route, from_side, to_side, via, mid, color, width, dashed, arrow)` → `Edge`. `a/b` boleh `Node` atau titik `(x, y)`; `c.arrow` = alias untuk panah bebas di ilustrasi.
- `c.text(x, y, s, size, weight, anchor, max_width, valign)`; `c.callout(px, py, tx, ty, text)` untuk label bergaris penunjuk.
- `c.add(svg_mentah, layer, bbox)`, `c.add_def(...)`, `c.add_css(...)` untuk menyisipkan ilustrasi tulis tangan.
- Layout: `tree`, `mindmap`, `fishbone`, `cycle`, `timeline`, `pyramid` (semuanya menerima `c` sebagai argumen pertama), `Grid`.
- Animasi: `c.reveal(steps, step=0.8, hold=3)` muncul bertahap pada satu timeline berulang; `c.flow(edges)` garis "mengalir".
- Akhiri dengan `c.caption(teks, number=None)` (keterangan buku teks di bawah gambar), `c.fit(aspect=16/9)`, `c.save(path)`. `c.heading(...)` hanya bila judul di dalam gambar diminta.
- `c.measure(...)`, `text_width(...)`, `wrap(...)` untuk merencanakan jarak sebelum menempatkan.

Untuk node dengan teks panjang, kecilkan `max_width` agar terbungkus menjadi 2–3 baris seimbang, bukan memperlebar kanvas. Tempatkan node dengan `Grid` agar sejajar sempurna; jangan menebak koordinat satu per satu.

### Mode B — SVG tulis tangan (ilustrasi, sains, animasi)

Untuk ilustrasi (sel, siklus air, rangkaian listrik, tata surya) tulis SVG langsung — atau, bila ada pengulangan/perhitungan (gelombang, partikel, orbit, grafik fungsi), tulis Python kecil yang **menghitung** koordinat lalu menulis SVG. Kerangka:

```svg
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1280 720" width="1280" height="720"
     role="img" aria-labelledby="t d" font-family="Cambria, Caladea, Georgia, 'Times New Roman', serif">
  <title id="t">Siklus air</title>
  <desc id="d">Air menguap dari laut, mengembun menjadi awan, turun sebagai hujan, dan mengalir kembali ke laut.</desc>
  <defs><!-- gradien, marker panah, path jalur gerak, <style> animasi --></defs>
  <rect width="1280" height="720" fill="#FFFFFF"/>
  <g id="latar">…</g>      <!-- langit, tanah, laut -->
  <g id="objek">…</g>      <!-- matahari, awan, gunung -->
  <g id="proses">…</g>     <!-- panah proses, partikel -->
  <g id="label">…</g>      <!-- teks selalu paling atas -->
  <text x="640" y="700" text-anchor="middle" font-size="18"><tspan font-weight="700">Gambar 1.1</tspan>  Siklus air</text>  <!-- keterangan -->
</svg>
```

Aturan Mode B:
- Bangun dari bentuk sederhana (rect, circle, ellipse, path kurva halus); gaya datar dengan 1–2 gradien lembut sudah cukup. Detail berlebihan mengalihkan dari konsep.
- **Teks SVG tidak membungkus otomatis.** Pecah sendiri dengan `<tspan x=".." dy="1.25em">`, dan ukur dengan `text_width()` dari svgkit bila ragu.
- Label bagian memakai garis penunjuk (`callout`) yang tidak saling silang; kumpulkan label di sisi kiri/kanan yang rapi.
- Kelompokkan dengan `<g id="nama-bermakna">` — memudahkan animasi dan revisi.
- Tidak ada `<foreignObject>`, `<script>`, emoji, font/gambar dari URL luar. Tulis `&` sebagai `&amp;`.

### Mode C — campuran

`Canvas` svgkit + ilustrasi mentah lewat `c.add(...)` (berikan `bbox=` agar ikut `fit`) + `c.callout(...)` untuk label. Cocok untuk diagram blok berikon atau ilustrasi berlabel yang juga punya panah proses.

## 5. Animasi

Baca `references/animation-patterns.md` dulu. Prinsip yang paling sering menentukan berhasil-tidaknya:

- **Gerak = makna.** Animasikan hanya yang menjelaskan (arah aliran, urutan tahap, perubahan). Dekorasi yang bergerak mencuri perhatian.
- **Satu timeline induk.** Semua animasi memakai durasi yang sama (6–12 dtk) dan berulang; tiap peristiwa ditempatkan dengan persentase keyframe/`keyTimes`. Dengan begitu putaran tetap sinkron selamanya.
- **Keadaan dasar = gambar lengkap.** PowerPoint, Word, Canva, dan pratinjau statis mengabaikan animasi dan menampilkan keadaan dasar. Jadi sembunyikan sesuatu hanya *selama* animasi (keyframe CSS dengan `both`), jangan dengan atribut `opacity="0"` — kecuali partikel dekoratif yang memang tak punya posisi statis yang masuk akal.
- **Sorot, jangan sembunyikan** bila gambar juga akan dicetak/dipakai statis: label tetap terlihat, animasi menyorot tahap aktif + partikel bergerak.
- CSS `@keyframes` untuk opacity/transform; SMIL `animateMotion` untuk gerak sepanjang jalur, `animateTransform` untuk rotasi di titik tertentu, `animate` untuk atribut (`d`, `r`, warna).
- **Narasi singkat atau tanpa narasi.** Keterangan tahap yang berganti (pola §12) hanya berupa label pendek (mis. "h = 0,5"), atau tidak ada sama sekali; kalimat penjelasan per tahap hanya bila diminta.
- Selalu sertakan `@media (prefers-reduced-motion: reduce)` (svgkit menambahkannya otomatis).
- Tempo: transisi 0,4–0,8 dtk; tiap tahap 1–2 dtk; tahan keadaan akhir 2–3 dtk sebelum mengulang.

## 6. Periksa — selalu, sebelum menyerahkan

```bash
python3 <folder skill>/scripts/svgtool.py check hasil.svg
```

Laporan berisi GALAT (XML rusak, teks keluar kanvas), PERINGATAN (teks bertumpuk, teks keluar dari bentuknya, huruf terlalu kecil, emoji, tanpa `<title>`), dan INFO. Lalu **buka `hasil.preview.png`** (dan `hasil.frames.png` bila beranimasi) dengan alat baca gambar, dan nilai seperti seorang guru yang akan menayangkannya:

- Semua teks terbaca dan tidak terpotong; tidak ada garis yang melintasi teks.
- Panah menunjuk arah yang benar; urutan tahap benar; fakta benar.
- Penjajaran rapi, jarak seimbang, tidak ada ruang kosong janggal atau bagian berdesakan.
- Warna konsisten dengan maknanya; keterangan gambar singkat dan tepat; tidak ada kalimat penjelasan panjang di dalam gambar (kecuali diminta).
- Animasi (dari lembar frame): urutannya masuk akal, tidak ada elemen "melompat" ke pojok (0,0), keadaan akhir lengkap.

Perbaiki, jalankan ulang, lihat lagi. Biasanya 1–3 putaran. Pemeriksa geometri bekerja pada keadaan statis, jadi tumpang tindih yang hanya terjadi di tengah animasi harus dilihat dari lembar frame.

## 7. Serahkan

- Nama berkas deskriptif tanpa spasi aneh (`siklus-air.svg`, `fishbone-minat-baca.svg`). Hapus berkas pratinjau dari folder hasil bila tidak diminta.
- Kirim `.svg` dengan alat pengiriman berkas yang tersedia, plus ringkasan satu-dua kalimat. Bila SVG beranimasi, sebutkan bahwa animasi berjalan saat dibuka di browser.
- Sesuaikan dengan tujuan pakainya (tawarkan atau buatkan bila jelas dibutuhkan):

| Tujuan | Yang terjadi | Berikan juga |
|---|---|---|
| Browser, web, LMS (`<img>`/inline) | statis & animasi CSS/SMIL berjalan | — |
| PowerPoint 365 / Keynote | SVG tampil tajam tetapi **diam** | MP4 (`export --mp4`) untuk versi bergerak |
| Google Slides | tidak menerima SVG | PNG 1920 px (`export --png --width 1920`) |
| Canva | SVG umumnya diimpor statis | MP4/GIF untuk animasi |
| Word / cetak / PDF | statis | (PNG bila perlu) |
| WhatsApp / media sosial | SVG tidak didukung | PNG atau MP4 |

```bash
python3 <folder skill>/scripts/svgtool.py export hasil.svg --png hasil.png --width 1920
python3 <folder skill>/scripts/svgtool.py export hasil.svg --mp4 hasil.mp4 --loops 2
python3 <folder skill>/scripts/svgtool.py export hasil.svg --gif hasil.gif --width 800
```

## Kesalahan yang paling sering

- Teks lebih lebar dari kotaknya / keluar kanvas → biarkan svgkit mengukur, atau ukur dengan `text_width`, lalu jalankan `check`.
- Koordinat ditebak sehingga node tidak sejajar → pakai `Grid` atau layout bawaan.
- Panah menembus kotak atau berhenti di tengah kotak → `c.edge` memotong di tepi bentuk; di Mode B hitung titik tepi.
- Terlalu banyak warna atau warna tanpa makna → maksimal satu warna per kategori.
- Animasi tidak sinkron setelah beberapa putaran → durasi berbeda-beda; pakai satu timeline induk.
- Gambar kosong di PowerPoint → elemen disembunyikan di keadaan dasar.
- Transform CSS menimpa atribut `transform` → bungkus elemen dengan `<g>` dan animasikan pembungkusnya.
- Lupa `xmlns` atau `&` tidak di-escape → SVG tidak tampil sama sekali; `check` menangkap ini.
