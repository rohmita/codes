# Pola animasi SVG

Pola teruji untuk animasi penjelasan. Semua berjalan di Chrome, Edge, Firefox, dan Safari, baik
SVG dibuka langsung, disisipkan dengan `<img>`, maupun inline di HTML.

Daftar isi
1. Prinsip
2. Timeline induk (template wajib)
3. Muncul bertahap (reveal)
4. Garis tergambar (draw-on)
5. Aliran putus-putus (flow)
6. Partikel sepanjang jalur (animateMotion)
7. Rotasi & orbit
8. Osilasi (bandul, pegas, getaran)
9. Gelombang berjalan
10. Morf bentuk (animate `d`)
11. Perubahan warna, ukuran, sorotan
12. Keterangan tahap yang berganti
13. Pemetaan konsep sains → pola
14. Kompatibilitas & kinerja

---

## 1. Prinsip

- **Gerak = makna.** Tiap gerakan harus menjawab "apa yang terjadi / ke mana / lalu apa". Dekorasi bergerak (awan bergoyang tanpa alasan, ikon berdenyut) dibuang.
- **Satu timeline induk.** Pilih durasi putaran `T` (6–12 dtk). *Semua* animasi berdurasi `T` (atau `T` dibagi bilangan bulat, mis. partikel `T/4`) dan berulang tanpa henti; waktu tiap peristiwa = persentase keyframe atau `keyTimes`. Durasi yang berbeda-beda (3 dtk, 5 dtk, 7 dtk) membuat urutan kacau setelah beberapa putaran.
- **Keadaan dasar = gambar lengkap dan benar.** Penampil statis (PowerPoint, Word, Canva, rsvg, cetak) tidak menjalankan animasi. Maka:
  - sembunyikan elemen **hanya di dalam keyframe** (`animation-fill-mode: both`), jangan dengan atribut `opacity="0"`;
  - pengecualian: partikel/penanda yang hanya bermakna saat bergerak dan tak punya posisi statis wajar → `opacity="0"` + `<set attributeName="opacity" to="1" begin="0s"/>` (lihat §6).
- **Sorot, jangan sembunyikan** bila gambar juga dipakai statis: semua label selalu tampil; animasi menebalkan/menyalakan tahap yang aktif.
- **Tempo:** transisi 0,4–0,8 dtk dengan easing `cubic-bezier(.4,0,.2,1)`; tiap tahap 1–2 dtk; tahan keadaan akhir 2–3 dtk; jeda singkat sebelum mengulang.
- **Gerak yang mengikuti hukum alam terlihat benar:** jatuh dipercepat (ease-in), bandul melambat di ujung (spline), orbit berkecepatan tetap (linear), air mengalir ke bawah.
- **Hormati `prefers-reduced-motion`.**

## 2. Timeline induk (template)

```svg
<defs><style>
  :root { --T: 10s; }                       /* satu-satunya durasi */
  .t { animation-duration: var(--T); animation-iteration-count: infinite;
       animation-fill-mode: both; animation-timing-function: cubic-bezier(.4,0,.2,1); }
  /* tahap 1 muncul di 0–6 %, tahap 2 di 20–26 %, ... semua hilang di 94–100 % */
  .s1 { animation-name: s1; }  @keyframes s1 { 0% {opacity:0} 6%, 94% {opacity:1} 100% {opacity:0} }
  .s2 { animation-name: s2; }  @keyframes s2 { 0%, 20% {opacity:0} 26%, 94% {opacity:1} 100% {opacity:0} }
  .s3 { animation-name: s3; }  @keyframes s3 { 0%, 40% {opacity:0} 46%, 94% {opacity:1} 100% {opacity:0} }
  @media (prefers-reduced-motion: reduce) { * { animation: none !important; } }
</style></defs>
<g class="t s1">…</g> <g class="t s2">…</g> <g class="t s3">…</g>
```

Hitung persentase dari detik: `p = t / T * 100`. Untuk SMIL, padanannya `dur="10s" repeatCount="indefinite"` dengan `keyTimes` (0–1) yang sama — CSS dan SMIL yang dimulai saat halaman dimuat berjalan sinkron.

## 3. Muncul bertahap (reveal)

Dengan svgkit (mengurus timeline induk otomatis):

```python
T = c.reveal([judul, [n1, e1], [n2, e2], [n3, e3]], start=0.4, step=0.9, fade=0.5, hold=3, effect="rise")
# effect: rise (naik 12 px + memudar), fade, pop (membesar dari 85 %)
```

Manual: pola §2 ditambah `transform: translateY(12px)` di keyframe tersembunyi. Elemen yang memakai `transform` CSS **tidak boleh** juga punya atribut `transform="…"` (CSS menimpanya) — bungkus dengan `<g>` dan animasikan pembungkusnya. Untuk `scale`/`rotate` pada diri sendiri tambahkan `transform-box: fill-box; transform-origin: center;`.

## 4. Garis tergambar (draw-on)

Untuk jalur perjalanan, garis grafik yang "ditulis", panah proses yang memanjang.

```svg
<path class="draw" pathLength="1" d="M100,400 C300,100 600,100 800,400"
      fill="none" stroke="#3A72DB" stroke-width="5" stroke-linecap="round"/>
<style>
  .draw { stroke-dasharray: 1 2; animation: draw 8s cubic-bezier(.4,0,.2,1) infinite both; }
  @keyframes draw { 0%, 10% { stroke-dashoffset: 1.05; opacity: 1 } 45%, 92% { stroke-dashoffset: 0; opacity: 1 }
                    100% { stroke-dashoffset: 0; opacity: 0 } }
</style>
```

`pathLength="1"` membuat panjang jalur = 1 sehingga dasharray tidak perlu dihitung. Keadaan dasar (dashoffset 0) = garis utuh. Offset awal 1.05 (bukan 1) dan celah 2 mencegah titik ujung bulat yang tersisa di awal jalur.

**Jebakan keyframe:** properti yang hanya ditulis di sebagian keyframe diinterpolasi dari nilai dasarnya di 0 %/100 %. Tulis `opacity: 1` di setiap keyframe bila keyframe terakhir memudarkan — kalau tidak, elemen pelan-pelan memudar sepanjang putaran. Kepala panah (`marker-end`) muncul sejak awal — bila mengganggu, letakkan kepala panah sebagai elemen terpisah yang di-reveal di akhir.

## 5. Aliran putus-putus (flow)

Arah arus, aliran data/energi/darah sepanjang garis. svgkit: `c.flow([edge1, edge2], speed=60)`. Manual:

```svg
<path class="flow" d="…" fill="none" stroke="#1C9785" stroke-width="4"/>
<style>
  .flow { animation: flow .6s linear infinite; }
  @keyframes flow { from { stroke-dasharray: 12 8; stroke-dashoffset: 0 }
                    to   { stroke-dasharray: 12 8; stroke-dashoffset: -20 } }
</style>
```

Dasharray diletakkan **di dalam** keyframe agar keadaan statis tetap garis penuh. `dashoffset` negatif = bergerak searah jalur; `-20` = satu periode (12 + 8) sehingga putaran mulus.

## 6. Partikel sepanjang jalur (animateMotion)

Elektron di kabel, tetes air jatuh, molekul berdifusi, sel darah di pembuluh.

```svg
<defs><path id="jalur" d="M150,520 C320,250 620,250 820,520"/></defs>
<use href="#jalur" fill="none" stroke="#CBD5E1" stroke-width="3" stroke-dasharray="6 8"/>
<g fill="#3A72DB">
  <circle r="9" opacity="0">
    <set attributeName="opacity" to="1" begin="0s"/>
    <animateMotion dur="4s" repeatCount="indefinite" begin="0s"><mpath href="#jalur"/></animateMotion>
  </circle>
  <circle r="9" opacity="0">
    <set attributeName="opacity" to="1" begin="0s"/>
    <animateMotion dur="4s" repeatCount="indefinite" begin="-2s"><mpath href="#jalur"/></animateMotion>
  </circle>
</g>
```

- Partikel digambar di `cx=0 cy=0` (default) karena `animateMotion` menggeser dari titik asal; jalurnya memakai koordinat mutlak.
- `opacity="0"` + `<set … to="1">`: di penampil statis partikel tidak muncul di pojok kiri atas.
- `begin` **negatif** (`-1s`, `-2s`, …) menyebar beberapa partikel merata sejak detik pertama. Untuk N partikel: `begin = -k·dur/N`.
- `rotate="auto"` membuat objek (ikan, mobil, panah kecil) menghadap arah gerak.
- Percepatan (jatuh bebas): `calcMode="spline" keyTimes="0;1" keySplines="0.5 0 1 1" keyPoints="0;1"`.
- Untuk ratusan partikel, hasilkan dengan Python (loop) — jangan diketik manual.

## 7. Rotasi & orbit

Berputar terhadap titik tertentu (planet, bulan, roda gigi, jarum jam) — pakai SMIL, pusat rotasi ditulis eksplisit:

```svg
<g>  <!-- bumi mengitari matahari di (640,360), jari-jari orbit 220 -->
  <circle cx="860" cy="360" r="18" fill="#3A72DB"/>
  <animateTransform attributeName="transform" type="rotate"
                    from="0 640 360" to="360 640 360" dur="12s" repeatCount="indefinite"/>
</g>
```

Berputar pada pusatnya sendiri (roda, kipas) — CSS:

```css
.roda { transform-box: fill-box; transform-origin: center; animation: putar 4s linear infinite; }
@keyframes putar { to { transform: rotate(360deg); } }
```

Orbit bersarang (bulan mengitari bumi yang mengitari matahari): grup bumi+bulan diputar terhadap matahari; di dalamnya grup bulan diputar terhadap pusat bumi (koordinat pusat bumi *sebelum* rotasi luar). Rasio durasi dibuat bilangan bulat agar tetap sinkron.

## 8. Osilasi

Bandul (melambat di ujung):

```svg
<g>
  <line x1="640" y1="120" x2="640" y2="420" stroke="#334155" stroke-width="3"/>
  <circle cx="640" cy="440" r="26" fill="#E0940F"/>
  <animateTransform attributeName="transform" type="rotate" dur="2.4s" repeatCount="indefinite"
      values="-28 640 120; 28 640 120; -28 640 120" keyTimes="0; 0.5; 1"
      calcMode="spline" keySplines="0.45 0 0.55 1; 0.45 0 0.55 1"/>
</g>
```

Keadaan statis = bandul tegak (titik setimbang) — bermakna. Pegas: `animate attributeName="d"` antara dua path zig-zag (rapat/renggang) + benda `animateTransform type="translate"` dengan nilai dan spline yang sama.

## 9. Gelombang berjalan

Gambar gelombang **dua kali** panjang tampilan, geser tepat satu panjang gelombang, potong dengan `clipPath`:

```python
import math
A, L, W = 50, 200, 800                    # amplitudo, panjang gelombang, lebar tampilan
pts = [(x, 300 - A * math.sin(2 * math.pi * x / L)) for x in range(0, W + L + 1, 4)]
d = "M" + " L".join(f"{x},{y:.1f}" for x, y in pts)
svg = f'''<defs><clipPath id="jendela"><rect x="0" y="200" width="{W}" height="200"/></clipPath></defs>
<g clip-path="url(#jendela)"><path d="{d}" fill="none" stroke="#3A72DB" stroke-width="4">
  <animateTransform attributeName="transform" type="translate" from="0 0" to="{-L} 0"
                    dur="2s" repeatCount="indefinite"/></path></g>'''
```

Gelombang longitudinal: deretan garis/partikel yang posisi x-nya dianimasikan `values` sinus dengan fase berbeda (`begin` negatif bertingkat).

## 10. Morf bentuk (animate `d`)

Fase bulan, pembelahan sel, balon mengembang, tetesan memipih. Syarat: semua path di `values` punya **jumlah dan jenis perintah yang sama** (hasilkan dengan fungsi Python yang sama, hanya parameternya berbeda).

```svg
<path fill="#F6C344" d="M640,260 A100,100 0 1,1 640,460 A100,100 0 1,1 640,260 Z">
  <animate attributeName="d" dur="8s" repeatCount="indefinite"
    values="M640,260 A100,100 0 1,1 640,460 A100,100 0 1,1 640,260 Z;
            M640,260 A100,100 0 1,1 640,460 A40,100 0 1,1 640,260 Z;
            M640,260 A100,100 0 1,1 640,460 A100,100 0 1,1 640,260 Z"/>
</path>
```

Untuk pembelahan sel sederhana: dua lingkaran berimpit yang `cx`-nya dianimasikan saling menjauh + elips "leher" yang `rx`-nya mengecil — lebih mudah daripada morf satu path.

## 11. Warna, ukuran, sorotan

```css
/* sorot tahap aktif: garis menebal & berwarna saat gilirannya (timeline induk 10 s, tahap 2 = 20–40 %) */
.sorot2 { animation: sorot2 10s infinite both; }
@keyframes sorot2 { 0%, 18%, 42%, 100% { stroke: #CBD5E1; stroke-width: 2 }
                    22%, 38% { stroke: #DE5846; stroke-width: 5 } }
/* denyut lembut untuk penanda "di sini" */
.denyut { transform-box: fill-box; transform-origin: center; animation: denyut 1.6s ease-in-out infinite; }
@keyframes denyut { 50% { transform: scale(1.15); opacity: .75 } }
```

Suhu/energi: `animate attributeName="fill" values="#3A72DB;#DE5846;#3A72DB"`. Pemuaian: `animate attributeName="r"` atau `transform: scale` pada `fill-box`.

## 12. Keterangan tahap yang berganti

Teks penjelasan di satu tempat yang berganti mengikuti tahap. **Gaya buku teks: pakai label pendek (1–4 kata atau notasi), bukan kalimat — kalimat seperti contoh di bawah hanya bila pengguna meminta penjelasan.** Agar versi statis tidak menampilkan semua teks bertumpuk:

- Keterangan tahap diberi `opacity="0"` (tersembunyi di statis); CSS keyframe menampilkannya pada jendela waktunya (animasi CSS mengalahkan atribut).
- Satu keterangan **ringkasan** tampil di statis, dan di-animasi hanya tampil di bagian akhir putaran.

```svg
<style>
  .cap { animation: 10s infinite both; }
  .c1 { animation-name: c1 } @keyframes c1 { 0%, 2% {opacity:0} 5%, 28% {opacity:1} 31%, 100% {opacity:0} }
  .c2 { animation-name: c2 } @keyframes c2 { 0%, 31% {opacity:0} 34%, 58% {opacity:1} 61%, 100% {opacity:0} }
  .ringkas { animation-name: rk } @keyframes rk { 0%, 61% {opacity:0} 64%, 96% {opacity:1} 100% {opacity:0} }
</style>
<text class="cap c1" opacity="0" x="640" y="660" text-anchor="middle">1. Air laut menguap karena panas matahari</text>
<text class="cap c2" opacity="0" x="640" y="660" text-anchor="middle">2. Uap air mendingin dan mengembun menjadi awan</text>
<text class="cap ringkas" x="640" y="660" text-anchor="middle">Air terus berputar: menguap, mengembun, turun, mengalir</text>
```

Angka tahap (①②③) pada gambar sebaiknya selalu terlihat, sehingga versi statis tetap bisa dibaca berurutan.

## 13. Pemetaan konsep sains → pola

| Konsep | Gerak yang menjelaskan | Pola |
|---|---|---|
| Siklus air | uap naik dari laut, awan terbentuk, hujan jatuh, air mengalir ke laut | §6 partikel (uap ke atas, hujan ke bawah dipercepat), §5 aliran sungai, §12 keterangan |
| Fotosintesis | CO₂ & air masuk ke daun, cahaya menyinari, O₂ & glukosa keluar | §6 partikel berlabel masuk/keluar, §11 daun menyala saat cahaya |
| Rangkaian listrik | arus mengalir saat saklar tertutup, lampu menyala | §5 aliran pada kabel (arah + → −), §11 lampu berubah warna, saklar `animateTransform` |
| Peredaran darah | darah kaya O₂ (merah) dan miskin O₂ (biru) bergantian lewat jantung–paru–tubuh | §6 partikel dua warna pada dua jalur, §11 jantung berdenyut |
| Tata surya, rotasi/revolusi, fase bulan | planet mengorbit; bagian bulan yang tersinari | §7 orbit (rasio durasi bulat), §10 morf fase |
| Wujud zat & perubahan wujud | partikel bergetar (padat) → bergeser (cair) → bebas (gas) saat dipanaskan | partikel dibangkitkan Python; amplitudo `animateTransform translate` naik bertahap |
| Difusi / osmosis | partikel menyebar dari konsentrasi tinggi ke rendah | §6 jalur acak pendek per partikel (Python), selaput sebagai garis putus-putus |
| Gelombang transversal/longitudinal, bunyi | rambatan energi, medium bergetar di tempat | §9, titik penanda yang hanya naik-turun |
| Pembiasan/pemantulan cahaya | sinar memanjang lalu berbelok di bidang batas | §4 draw-on bertahap per segmen sinar |
| Gerak lurus, GLBB, parabola | posisi per selang waktu (jejak titik) | §6 dengan `keyPoints`/spline; jejak titik-titik di-reveal |
| Hukum Newton / tumbukan | benda didorong, gaya → percepatan | `animateTransform translate` + spline; panah gaya muncul sebelum gerak |
| Rantai makanan / aliran energi | energi berpindah antartrofik, makin kecil | §5 aliran dengan lebar garis mengecil, §3 reveal |
| Mitosis | tahapan profase → telofase | §3 reveal panel bertahap atau §10 morf sederhana, label tahap §12 |
| Erosi / sedimentasi | butir tanah terbawa air, mengendap di hilir | §6 partikel cokelat pada jalur sungai, tumpukan `scale` membesar |

Sebelum menganimasikan, pastikan arah dan urutan benar secara ilmiah (mis. arus konvensional vs elektron, urutan fase mitosis, arah sirkulasi).

## 14. Kompatibilitas & kinerja

| Fitur | Browser (langsung / `<img>` / inline) | PowerPoint, Word, Canva, rsvg |
|---|---|---|
| CSS `@keyframes` di `<style>` dalam SVG | ✓ | diabaikan → keadaan dasar |
| SMIL `animate`, `animateTransform`, `animateMotion`, `set` | ✓ | diabaikan → keadaan dasar |
| `:hover`, klik, JavaScript | hanya dibuka langsung/inline (tidak di `<img>`) | ✗ |
| `pathLength`, `transform-box` | ✓ (browser modern) | — |

Kinerja: animasikan `transform` dan `opacity` (murah); hindari menganimasikan `filter` (blur/drop-shadow) dan ribuan elemen sekaligus (> ±300 objek bergerak terasa berat di laptop sekolah). Gradien statis aman.

Untuk PowerPoint/Canva/WhatsApp, ekspor video atau GIF:

```bash
python3 scripts/svgtool.py export animasi.svg --mp4 animasi.mp4 --loops 2
python3 scripts/svgtool.py export animasi.svg --gif animasi.gif --width 800 --fps 15
```
