# Panduan untuk Agen AI: `ggb.php`, `ggbimg.php`, `latex.php`, dan `latex2.php`

Dokumen ini menjelaskan cara agen AI membuat grafik dan rumus matematika dengan empat endpoint PHP.
Agen cukup **menyusun URL**: tidak perlu memanggil API lain.

Alamat server: **`https://taraka.id/ggb`**

- Gambar: `https://taraka.id/ggb/ggbimg.php?...`
- Interaktif: `https://taraka.id/ggb/ggb.php?...`
- Rumus LaTeX: `https://taraka.id/ggb/latex.php?tex=...` (lihat bagian 8)
- Teks + rumus dengan `$...$`: `https://taraka.id/ggb/latex2.php?tex=...` (lihat bagian 9)

Pakai alamat ini persis seperti tertulis; jangan mengganti domain atau folder.

---

## 1. Pilih endpoint yang tepat

| Kebutuhan | Pakai | Hasil |
|---|---|---|
| Gambar statis untuk dokumen, chat, slide, LKS, soal ujian, email | `ggbimg.php` | File PNG/JPG/WebP |
| Siswa perlu menggeser titik, memakai slider, memperbesar, atau mengetik perintah | `ggb.php` | Halaman web berisi applet GeoGebra interaktif |
| Objek 3D, CAS, atau perintah GeoGebra yang tidak ada di daftar `ggbimg.php` | `ggb.php` | Halaman web |
| Pengguna tidak punya akses internet ke geogebra.org | `ggbimg.php` | File gambar |

Aturan singkat: **gambar → `ggbimg.php`, interaktif → `ggb.php`.**

---

## 2. Aturan menyusun URL (berlaku untuk keduanya)

1. Perintah GeoGebra ditaruh di parameter `cmd`, dipisah titik koma `;`.
   ```
   cmd=f(x)=x^2;A=(1,1);g:y=2x-1
   ```
2. **Encode karakter khusus** pada nilai parameter:

   | Karakter | Tulis sebagai | Catatan |
   |---|---|---|
   | spasi | `%20` atau tulis `*` | `a x` → `a*x` lebih aman |
   | `#` (warna hex) | `%23` | wajib; tanpa ini sisa URL hilang |
   | `&` | `%26` | wajib bila muncul di dalam perintah |
   | `"` | `%22` | untuk `Text("...")` |
   | `+` | boleh `+` atau `%2B` | kedua file membaca `+` sebagai plus |
   | baris baru | `%0A` | alternatif pemisah perintah |

   Huruf, angka, `( ) , ^ = : . - / * '` aman ditulis apa adanya.
3. Jika agen membuat URL dengan kode, pakai fungsi encoding standar
   (`encodeURIComponent` di JS, `urllib.parse.quote(nilai, safe="")` di Python,
   `rawurlencode` / `http_build_query` di PHP). Hasilnya selalu benar.
4. Nilai boolean: `1` = ya, `0` = tidak.
5. Tulis perkalian secara eksplisit bila ragu: `2*x`, `a*x^2`, `x*sin(x)`.
   Perkalian tersirat (`2x`, `3(x+1)`) juga didukung.
6. Gunakan `pi` atau `π` untuk π, `sqrt(x)` untuk akar, `abs(x)` atau `|x|` untuk nilai mutlak,
   `ln(x)` untuk logaritma natural, `lg(x)` untuk log basis 10.

---

## 3. `ggbimg.php`: gambar dari server

### Parameter

| Parameter | Arti | Bawaan |
|---|---|---|
| `w`, `h` | Lebar dan tinggi gambar, piksel (50–2000). Alias: `width`, `height` | 600, 400 |
| `cmd` | Perintah (lihat daftar di bawah) | – |
| `xmin`, `xmax`, `ymin`, `ymax` | Jendela tampilan. Bila sebagian kosong, dihitung agar skala x = skala y | x: −10..10 |
| `grid`, `axes` | Grid, sumbu | 1, 1 |
| `color` | Warna objek: `nama:warna,nama:warna`. Nama warna (`red`, `merah`, `blue`, `biru`, …) atau hex (`%23ff0000`) | palet otomatis |
| `hide` | Sembunyikan objek bantu: `hide=A,B` | – |
| `labels` | `points` (hanya label titik), `all` (juga nama fungsi/segmen), `none` | points |
| `lw`, `ps`, `fs` | Tebal garis, jari-jari titik, ukuran huruf | 2.5, 4, 10 |
| `bg` | Warna latar | ffffff |
| `format` | `png`, `jpg`, `webp` | png |
| `dl=1` + `title` | Paksa unduh dengan nama file `title` | – |
| `errors=0` | Jangan cetak pesan error di gambar | 1 |
| nama variabel | Menimpa nilai `Slider`, mis. `&a=3` | – |

### Perintah yang didukung (hanya ini)

| Jenis | Sintaks |
|---|---|
| Fungsi | `f(x)=x^2-1` · `y=2x+1` · `g:y=3-x` · `x^3-x` (tanpa nama) |
| Fungsi berdomain | `f=Function(x^2,0,3)` |
| Turunan | `Derivative(f)` · `f'(x)` di dalam ekspresi |
| Konstanta | `a=2` lalu `f(x)=a*x^2` |
| Slider | `a=Slider(1,5)` (gambar memakai nilai min, atau `&a=3` di URL) |
| Persamaan implisit | `x^2+y^2=9` · `x^2/9+y^2/4=1` · `2x+3y=6` · `x*y=2` |
| Garis tegak | `x=3` |
| Titik | `A=(1,2)` · `(1,2)` · `M=Midpoint(A,B)` · `P=Point(1,2)` |
| Ruas, garis, sinar, vektor | `Segment(A,B)` · `Line(A,B)` · `Ray(A,B)` · `Vector(A,B)` · `Vector((3,2))` |
| Poligon | `Polygon(A,B,C)` · `Polygon((0,0),(4,0),(0,3))` |
| Lingkaran | `Circle(A,3)` · `Circle(A,B)` (melalui B) · `Circle(A,B,C)` (lingkaran luar) |
| Garis singgung | `Tangent(2,f)` · `Tangent(A,f)` |
| Luas | `Integral(f,0,2)` · `L=Integral(f,0,2)` (label nilai) · `IntegralBetween(f,g,0,1)` |
| Teks | `Text("Puncak",(1,-4))` |
| Warna | `SetColor(f,"red")` |

Fungsi matematika: `sin cos tan cot sec csc asin acos atan sinh cosh tanh sqrt cbrt abs ln log lg ld exp floor ceil round sign min max nroot`.

**Tidak didukung** (pakai `ggb.php` bila perlu): `Intersect`, `Sequence`, `Reflect`, `Rotate`,
`Translate`, `Locus`, daftar `{...}`, pertidaksamaan, objek 3D, `If`, statistik.
Titik potong atau titik puncak: hitung sendiri lalu tulis sebagai titik biasa, mis. `A=(1,-4)`.

### Contoh siap pakai

```
https://taraka.id/ggb/ggbimg.php?cmd=f(x)=x^2-2x-3;A=(1,-4);B=(-1,0);C=(3,0)&xmin=-4&xmax=6&w=600&h=450
https://taraka.id/ggb/ggbimg.php?cmd=x^2+y^2=9;O=(0,0);P=(3,0);Segment(O,P)&xmin=-5&xmax=5&w=400&h=400
https://taraka.id/ggb/ggbimg.php?cmd=f(x)=sin(x);g(x)=cos(x)&xmin=-7&xmax=7&ymin=-2&ymax=2&w=700&h=280&labels=all
https://taraka.id/ggb/ggbimg.php?cmd=f(x)=x^2;L=Integral(f,0,2)&xmin=-1&xmax=3&ymin=-1&ymax=5&w=500&h=400
https://taraka.id/ggb/ggbimg.php?cmd=f(x)=x^3-3x;Tangent(2,f);A=(2,2)&color=f:blue,A:red&xmin=-4&xmax=4&w=500&h=500
https://taraka.id/ggb/ggbimg.php?cmd=A=(0,0);B=(4,0);C=(0,3);Polygon(A,B,C);Text(%225%22,(2.2,1.8))&xmin=-1&xmax=5&w=400&h=400
```

### Cara menampilkan hasil

- Markdown: `![Grafik y = x² − 2x − 3](URL)`
- HTML: `<img src="URL" width="600" height="450" alt="Grafik y = x² − 2x − 3">`
- Selalu beri teks alternatif (`alt`) yang menyebut isi grafik.

---

## 4. `ggb.php`: applet GeoGebra interaktif

Membuka halaman web berisi GeoGebra asli (dimuat dari geogebra.org di browser pengguna),
jadi **semua perintah GeoGebra** bisa dipakai, termasuk `Intersect`, `Sequence`, 3D, CAS.

### Parameter

| Parameter | Arti | Bawaan |
|---|---|---|
| `cmd` | Perintah GeoGebra, dipisah `;` | – |
| `app` | `graphing`, `geometry`, `3d`, `cas`, `classic`, `suite` | graphing |
| `xmin xmax ymin ymax` (`zmin zmax`) | Jendela tampilan | otomatis |
| `axes`, `grid` | Sumbu, grid (1/0) | bawaan GeoGebra |
| `algebra=0` | Hanya bidang grafik, tanpa sidebar Aljabar/Alat/Tabel | 1 |
| `keyboard=0` | Matikan keyboard virtual | 1 |
| `input=0` | Sembunyikan kolom input (panel aljabar tetap) | 1 |
| `toolbar=1`, `menu=1` | Tampilkan toolbar alat dan menu | 0 |
| `color` | `nama:warna,...` (perintah `SetColor` juga bisa) | – |
| `fixall=1` | Kunci semua objek agar tidak bisa digeser | 0 |
| `id` | Buka materi geogebra.org berdasarkan ID | – |
| `width`, `height` | Ukuran tetap; tanpa ini memenuhi layar | layar penuh |
| `bare=1` | Tanpa bilah judul/tombol (untuk `<iframe>`) | 0 |
| `title`, `lang` | Judul halaman, bahasa antarmuka | GeoGebra, id |
| `zoom`, `rightclick`, `reset`, `fullscreen`, `zoombuttons` | Izin interaksi (1/0) | 1 |

### Contoh siap pakai

```
https://taraka.id/ggb/ggb.php?cmd=a=Slider(-5,5,0.1);b=Slider(-5,5,0.1);f(x)=a*x+b&title=Fungsi%20Linear
https://taraka.id/ggb/ggb.php?cmd=f(x)=x^2-4;g(x)=x+2;Intersect(f,g)&algebra=0&keyboard=0
https://taraka.id/ggb/ggb.php?app=geometry&cmd=A=(0,0);B=(4,0);C=(1,3);Polygon(A,B,C);Circle(A,B,C)
https://taraka.id/ggb/ggb.php?app=3d&cmd=s:x^2+y^2+z^2=9;P=(3,0,0)&algebra=0
https://taraka.id/ggb/ggb.php?cmd=f(x)=x^2&algebra=0&keyboard=0&bare=1&fixall=1
```

### Cara menampilkan hasil

- Sebagai tautan: `[Buka grafik interaktif](URL)`
- Ditanam di halaman: `<iframe src="URL&bare=1" width="800" height="500" style="border:0"></iframe>`
- `ggb.php` **tidak** menghasilkan gambar; jangan dipakai di `![...](...)` atau `<img>`.
- Tanpa parameter apa pun, `https://taraka.id/ggb/ggb.php` membuka halaman pembuat link untuk manusia.

---

## 5. Alur kerja yang disarankan

1. Pahami permintaan: fungsi/objek apa, rentang berapa, statis atau interaktif.
2. Hitung titik penting sendiri (puncak, akar, titik potong) bila perlu ditampilkan di `ggbimg.php`.
3. Pilih jendela tampilan yang memuat semua objek penting dengan sedikit ruang di tepi.
   Contoh: akar −1 dan 3, puncak (1,−4) → `xmin=-3&xmax=5&ymin=-6&ymax=4`.
4. Susun URL, encode karakter khusus.
5. **Verifikasi** bila agen bisa melakukan HTTP request:
   - `ggbimg.php`: periksa header `X-GGB-Errors` (kosong = semua perintah berhasil).
     Isinya ter-URL-encode, berisi perintah yang gagal dan alasannya.
     Bila agen bisa melihat gambar, cek juga apakah semua objek terlihat.
   - `ggb.php`: hanya bisa dicek di browser. Perintah yang gagal ditampilkan sebagai pesan merah di atas applet.
6. Kirim URL ke pengguna dalam format yang sesuai (gambar atau tautan), dengan keterangan singkat isi grafik.

Contoh verifikasi dengan curl:

```bash
curl -s -D - -o grafik.png "https://taraka.id/ggb/ggbimg.php?cmd=f(x)=x^2&w=400&h=300" | grep -i x-ggb-errors
```

---

## 6. Kesalahan yang sering terjadi

| Gejala | Penyebab | Perbaikan |
|---|---|---|
| Warna hex tidak berlaku, sebagian parameter hilang | `#` tidak di-encode | Tulis `%23ff0000` atau nama warna |
| Pesan "nama 'ax' belum didefinisikan" | Variabel `a` belum dibuat, atau `ax` dibaca sebagai satu nama | Definisikan `a=2` dulu, tulis `a*x` |
| Perintah sesudahnya ikut gagal | Kurung tidak seimbang | Periksa jumlah `(` dan `)` |
| Objek tidak terlihat | Di luar jendela tampilan | Atur `xmin/xmax/ymin/ymax` |
| Lingkaran tampak lonjong | `xmin..xmax` dan `ymin..ymax` tidak sebanding dengan `w:h` | Isi hanya `xmin/xmax`, biarkan y dihitung otomatis |
| "perintah X belum didukung" di gambar | Perintah tidak ada di `ggbimg.php` | Hitung manual atau pakai `ggb.php` |
| Sidebar masih muncul di `ggb.php` | Lupa `algebra=0` | Tambahkan `algebra=0&keyboard=0` |

---

## 7. Templat cepat

Grafik fungsi kuadrat lengkap (gambar):
```
https://taraka.id/ggb/ggbimg.php?cmd=f(x)=<EKSPRESI>;P=(<xp>,<yp>);A=(<x1>,0);B=(<x2>,0)&xmin=<..>&xmax=<..>&ymin=<..>&ymax=<..>&w=600&h=450&color=f:blue,P:red
```

Eksplorasi parameter dengan slider (interaktif):
```
https://taraka.id/ggb/ggb.php?cmd=a=Slider(-5,5,0.1);f(x)=<EKSPRESI DENGAN a>&title=<JUDUL>
```

Gambar bersih untuk soal ujian (tanpa grid, tanpa label otomatis):
```
https://taraka.id/ggb/ggbimg.php?cmd=<PERINTAH>&grid=0&labels=none&w=400&h=300
```

---

## 8. `latex.php`: rumus LaTeX menjadi gambar

Mengubah kode LaTeX (mode matematika) menjadi gambar PNG/JPG/WebP/GIF di server.
Tidak butuh TeX, MathJax, atau koneksi ke luar; hasilnya bertipografi seperti LaTeX (font KaTeX).

Pakai untuk: rumus di dokumen, chat, LKS, soal, slide, email; semua tempat yang tidak bisa menampilkan LaTeX langsung.

### Parameter

| Parameter | Arti | Bawaan |
|---|---|---|
| `tex` | Kode LaTeX **tanpa** `$...$` (alias `latex`, `q`, `eq`) | – |
| `size` | Ukuran huruf, piksel per em (8–300) | 40 |
| `color` | Warna rumus (nama atau hex `%23...`) | hitam |
| `bg` | Warna latar | transparan (putih untuk JPG) |
| `pad` | Jarak tepi, piksel | 0,25 × size |
| `display=0` | Gaya sebaris: pecahan dan Σ lebih kecil, limit di samping | 1 (display) |
| `w`, `h` | Ukuran kanvas tetap; rumus di tengah, diperkecil bila tidak muat | menyesuaikan rumus |
| `fit=1` | Bersama `w`/`h`: rumus juga diperbesar sampai memenuhi kanvas | 0 |
| `format` | `png`, `jpg`, `webp`, `gif` | png |
| `dl=1` + `title` | Paksa unduh | – |
| `errors=0` | Jangan tulis pesan kesalahan di gambar | 1 |

Header balasan: `X-Latex-Errors` (perintah yang gagal, ter-URL-encode) dan
`X-Latex-Baseline` (jarak garis dasar dari atas gambar, piksel) untuk menyejajarkan gambar dengan teks.

### Yang didukung

- Pecahan dan akar: `\frac`, `\dfrac`, `\tfrac`, `\cfrac`, `\binom`, `\sqrt{x}`, `\sqrt[n]{x}`
- Pangkat dan indeks: `x^2`, `x_i`, `x_i^2`, `f'(x)`, `a^{n+1}`
- Operator besar: `\sum \prod \int \iint \iiint \oint \bigcup \bigcap`, dengan `\limits` / `\nolimits`
- Fungsi: `\sin \cos \tan \log \ln \exp \lim \max \min \sup \inf \det \gcd`, `\operatorname{...}`
- Kurung otomatis: `\left( \right)`, `\left[ \right]`, `\left\{ \right\}`, `\left| \right|`, `\left\langle \right\rangle`, `\left. \right|`, `\middle|`, dan `\big \Big \bigg \Bigg`
- Lingkungan: `matrix pmatrix bmatrix Bmatrix vmatrix Vmatrix smallmatrix cases dcases aligned align gathered array{c|c}` dengan `&`, `\\`, `\hline`
- Banyak baris di luar lingkungan: pakai `\\` (dan `&` untuk perataan)
- Aksen: `\hat \bar \vec \dot \ddot \tilde \check \acute \grave \breve \overline \underline \widehat \widetilde \overrightarrow \overleftarrow \overbrace{..}^{..} \underbrace{..}_{..}`
- Simbol: huruf Yunani, `\le \ge \ne \approx \equiv \in \notin \subset \cup \cap \to \Rightarrow \iff \infty \partial \nabla \pm \times \div \cdot \cdots \ldots \angle \degree \perp \parallel \therefore` dan lainnya
- Font: `\mathbb{R}`, `\mathbf`, `\mathrm`, `\mathit`, `\mathcal`, `\mathfrak`, `\mathscr`, `\mathsf`, `\mathtt`, `\boldsymbol`
- Teks: `\text{...}`, `\textbf`, `\textit` (spasi dipertahankan, boleh `$...$` di dalamnya)
- Lain-lain: `\color{red}`, `\textcolor{red}{..}`, `\boxed{..}`, `\stackrel`, `\overset`, `\underset`, `\not`, `\phantom`,
  spasi `\, \: \; \! \quad \qquad \hspace{1em}`, `\displaystyle`, `\pmod{n}`

Tidak didukung: paket LaTeX lain (TikZ, chemfig, siunitx), `\newcommand`, `\def`, teks di luar mode matematika
(bungkus dengan `\text{}`), diagram komutatif. Perintah yang tidak dikenal ditulis merah dan disebut di bawah gambar.

### Contoh siap pakai

```
https://taraka.id/ggb/latex.php?tex=\frac{-b\pm\sqrt{b^2-4ac}}{2a}
https://taraka.id/ggb/latex.php?tex=\int_0^1 x^2\,dx=\frac{1}{3}&size=48
https://taraka.id/ggb/latex.php?tex=\sum_{k=1}^{n}k=\frac{n(n%2B1)}{2}&color=navy
https://taraka.id/ggb/latex.php?tex=f(x)=\begin{cases}x^2%26x\ge0\\-x%26x<0\end{cases}&bg=white
https://taraka.id/ggb/latex.php?tex=\begin{pmatrix}1%262\\3%264\end{pmatrix}&format=jpg
https://taraka.id/ggb/latex.php?tex=\text{Luas}=\pi r^2&display=0&size=24
```

Catatan encoding khusus LaTeX: `&` (pemisah kolom) **wajib** ditulis `%26`, `#` ditulis `%23`, spasi boleh `%20`.
Backslash `\`, `{`, `}`, `^`, `_` umumnya aman ditulis apa adanya, tetapi paling aman semua nilai `tex`
di-encode penuh dengan `encodeURIComponent` / `urllib.parse.quote(tex, safe="")`.

Menampilkan hasil:

```markdown
![x = (−b ± √(b² − 4ac)) / 2a](https://taraka.id/ggb/latex.php?tex=...)
```

```html
<img src="https://taraka.id/ggb/latex.php?tex=...&size=32" alt="rumus kuadrat" style="vertical-align:middle">
```

Untuk rumus di tengah kalimat pakai `display=0` dan `size` mendekati ukuran huruf teks (mis. 20–24).

---

## 9. `latex2.php`: teks bercampur rumus dengan `$...$`

**Berdiri sendiri**: hanya butuh folder `fonts/katex/` di sampingnya (tidak butuh `latex.php`).
Mesin rumusnya sama dengan `latex.php`, tetapi masukannya boleh berupa **teks biasa yang berisi rumus**
dengan penanda seperti di LaTeX/Markdown. Kode lama tanpa `$` tetap didukung.

### Kapan memakai yang mana

| Masukan | Endpoint |
|---|---|
| Satu rumus saja, mis. `\frac{a}{b}` | `latex.php` atau `latex2.php` (hasil sama) |
| Kalimat/soal/penjelasan yang memuat rumus, mis. `Jika $x=2$, maka $x^2=4$.` | `latex2.php` |
| Teks dari keluaran AI yang memakai `$...$` / `$$...$$` | `latex2.php`, kirim apa adanya |

### Penanda rumus

| Penanda | Hasil |
|---|---|
| `$...$` atau `\(...\)` | Rumus sebaris di dalam kalimat (gaya teks) |
| `$$...$$` atau `\[...\]` | Rumus terpisah: baris sendiri, di tengah, gaya display |
| `\begin{equation}...\end{equation}` (juga `equation*`) | Rumus terpisah |
| `\begin{align*}...\end{align*}` (juga `align`, `gather`, `multline`) | Beberapa baris rumus, rata pada `&` |
| `\$` | Tanda dolar biasa (mis. harga `\$5`) |
| tanpa penanda sama sekali | Seluruh masukan dianggap **satu rumus** (perilaku `latex.php`) |

Aturan mode otomatis: bila masukan berisi minimal satu `$` (yang tidak di-escape), `\(`, `\[`,
atau `\begin{equation|align|...}`, masukan dibaca sebagai **teks**. Selain itu dibaca sebagai **rumus**.
Paksa dengan `mode=text` (teks tanpa rumus, mis. `Halo dunia`) atau `mode=math`.
Header `X-Latex-Mode` memberi tahu mode yang dipakai (`text` atau `math`).

### Format teks

- Baris baru (`%0A` di URL) = pindah baris. Baris kosong (`%0A%0A`) = paragraf baru (jarak lebih besar).
- `\\` atau `\newline` = pindah baris; `\par` = paragraf baru.
- `\textbf{tebal}`, `\textit{miring}`, `\emph{miring}`, `\texttt{kode}`, `\textsf{sans}`.
- `\%`, `\&`, `\#`, `\_`, `\{`, `\}` = karakter biasa; `~` = spasi tak terputus; `--` = tanda pisah.
- Huruf beraksen (é, ü) didukung lewat font cadangan sistem.
- Tidak didukung di bagian teks: `\section`, daftar `itemize`/`enumerate`, tabel `tabular`, gambar,
  `\cite`, `\ref`. Tulis daftar sebagai baris biasa, mis. `1. ...%0A2. ...`.

### Parameter (selain yang sama dengan `latex.php`: `color`, `bg`, `pad`, `w`, `h`, `fit`, `format`, `dl`, `errors`)

| Parameter | Arti | Bawaan |
|---|---|---|
| `tex` | Teks + rumus (alias `latex`, `q`, `eq`, `text`). Boleh dikirim lewat **POST** untuk teks panjang | – |
| `size` | Ukuran huruf, piksel per em | 28 (mode teks), 40 (mode rumus) |
| `wrap` | Lebar maksimum baris dalam piksel; kata dipindah ke baris berikutnya | tanpa batas (kecuali `w` diisi) |
| `w` | Lebar kanvas; di mode teks juga menjadi batas bungkus (`w − 2·pad`) | – |
| `align` | Perataan baris teks: `left`, `center`, `right` (rumus `$$` selalu di tengah) | left |
| `mode` | `auto`, `text`, `math` | auto |
| `display=0` | Hanya mode rumus: gaya sebaris | 1 |

Batas: 20.000 karakter. Rumus sebaris tidak dipotong saat membungkus baris; kata di dalam `\textbf{...}` juga tidak.

### Contoh siap pakai

```
https://taraka.id/ggb/latex2.php?tex=Akar dari $x^2-5x%2B6=0$ adalah $x=2$ dan $x=3$.&bg=white
https://taraka.id/ggb/latex2.php?tex=Rumus kuadrat:%0A$$x=\frac{-b\pm\sqrt{b^2-4ac}}{2a}$$%0Adengan $a\neq 0$.&bg=white
https://taraka.id/ggb/latex2.php?tex=Diketahui $f(x)=3x^2%2B2x$, maka $f'(x)=6x%2B2$ dan $\int_0^1 f(x)\,dx=2$.&wrap=420&bg=white
https://taraka.id/ggb/latex2.php?tex=\textbf{Teorema Pythagoras.} Pada segitiga siku-siku berlaku \[a^2%2Bb^2=c^2.\]&bg=white
https://taraka.id/ggb/latex2.php?tex=Sistem:%0A\begin{align*}2x%2By%26=5\\x-y%26=1\end{align*}%0AJadi $x=2$, $y=1$.&bg=white
https://taraka.id/ggb/latex2.php?tex=\frac{-b\pm\sqrt{b^2-4ac}}{2a}
```

### Encoding di URL (penting untuk `latex2.php`)

| Karakter | Tulis sebagai | Catatan |
|---|---|---|
| `+` | `%2B` | **Wajib** di teks: `+` mentah tetap dibaca plus, tetapi banyak alat mengubah spasi menjadi `+`, jadi encode agar pasti |
| `&` | `%26` | Wajib (pemisah kolom `align`, matriks) |
| baris baru | `%0A` | Pindah baris |
| `#` | `%23` | |
| `$` | `$` atau `%24` | Keduanya bisa |
| spasi | `%20` | Browser mengubahnya sendiri, alat lain belum tentu |

Cara paling aman: encode seluruh nilai `tex` dengan `encodeURIComponent(teks)` (JS) atau
`urllib.parse.quote(teks, safe="")` (Python). Untuk teks panjang (lebih dari ±1500 karakter) pakai POST:

```bash
curl -s -o hasil.png --data-urlencode "tex@soal.txt" --data "bg=white&wrap=600" https://taraka.id/ggb/latex2.php
```

### Menampilkan hasil

```markdown
![Akar dari x² − 5x + 6 = 0 adalah x = 2 dan x = 3](https://taraka.id/ggb/latex2.php?tex=...&bg=white)
```

Tulis `alt` berisi isi teks dan rumus dalam bentuk yang bisa dibaca (tanpa kode LaTeX), untuk pembaca layar.

### Kesalahan yang sering terjadi

| Gejala | Penyebab | Perbaikan |
|---|---|---|
| Seluruh teks miring tanpa spasi | Tidak ada `$`, jadi dibaca sebagai rumus | Bungkus rumus dengan `$...$` atau pakai `mode=text` |
| "penutup $ tidak ditemukan" | Jumlah `$` ganjil | Tutup setiap `$`; tanda dolar biasa tulis `\$` |
| Plus hilang, `x 2` bukan `x+2` | `+` berubah menjadi spasi oleh alat pengirim | Tulis `%2B` |
| Rumus sesudah `&` hilang | `&` tidak di-encode | Tulis `%26` |
| Gambar sangat lebar | Teks panjang tanpa `wrap` | Tambahkan `wrap=600` (atau `w=...`) |
| Baris tidak pindah | Baris baru tidak terkirim | Pakai `%0A` atau `\\` |
