# Generator GeoGebra via URL (`ggb.php`)

Satu file PHP yang membuat applet GeoGebra dari parameter URL.

Panduan untuk agen AI: [AGENTS.md](AGENTS.md). File: `ggb.php` (applet interaktif), `ggbimg.php` (grafik PNG), `latex.php` (rumus LaTeX ke PNG), `latex2.php` (teks + rumus `$...$` ke PNG).

## Menjalankan

```bash
cd ggb-generator && php -S localhost:8000
```

Buka `http://localhost:8000/ggb.php` (tanpa parameter = halaman pembuat + dokumentasi).
Bisa juga diunggah ke hosting PHP mana pun (PHP 7.4+). Browser butuh akses ke `geogebra.org`.

## Contoh

```
ggb.php?cmd=f(x)=x^2-2x-3;A=(1,-4);g:y=2x-5&color=f:blue,A:red
ggb.php?cmd=f(x)=sin(x);g(x)=cos(x)&xmin=-7&xmax=7&ymin=-2&ymax=2&grid=1
ggb.php?cmd=a=Slider(-5,5,0.1);f(x)=a x^2
ggb.php?app=geometry&cmd=A=(0,0);B=(4,0);C=(1,3);Polygon(A,B,C)
ggb.php?app=3d&cmd=s:x^2+y^2+z^2=9
ggb.php?id=RHYH3UQ8
```

## Parameter

| Parameter | Keterangan |
|---|---|
| `cmd` (alias `f`) | Perintah GeoGebra, dipisah `;` atau baris baru. `c[]=...` untuk satu perintah per parameter. `+` boleh ditulis langsung. |
| `app` | `graphing` (bawaan), `geometry`, `3d`, `cas`, `classic`, `suite` |
| `xmin xmax ymin ymax zmin zmax` | Jendela tampilan |
| `axes`, `grid` | Sumbu / grid (1/0) |
| `algebra`, `toolbar`, `menu`, `input` | Panel aljabar, toolbar, menu, input bar (1/0) |
| `keyboard` | Keyboard virtual GeoGebra (1/0); `keyboard=0` mematikannya |
| `color` | `nama:warna,...` — tulis `#` sebagai `%23` |
| `fixall` | Kunci semua objek |
| `id` / `ggbBase64` | Buka materi geogebra.org / file .ggb base64 |
| `width`, `height` | Ukuran tetap; tanpa ini memenuhi layar |
| `perspective`, `lang`, `title`, `bare` | Tata letak, bahasa (bawaan `id`), judul, sembunyikan bilah atas |
| `zoom`, `rightclick`, `reset`, `fullscreen`, `zoombuttons` | Izin interaksi (1/0) |

Bilah atas punya tombol **Unduh PNG**, **Unduh .ggb**, dan **Salin link**. Perintah yang gagal ditampilkan di atas applet.

Embed di halaman lain:

```html
<iframe src="ggb.php?cmd=f(x)=x^2&bare=1" width="800" height="500" style="border:0"></iframe>
```

---

# Gambar PNG (`ggbimg.php`)

Menghasilkan **gambar** (PNG/JPG/WebP) langsung dari server dengan ekstensi GD,
tanpa browser dan tanpa akses ke geogebra.org. Perintah memakai sintaks GeoGebra,
tetapi digambar oleh `ggbimg.php` sendiri (bukan mesin GeoGebra), jadi hanya perintah di bawah yang didukung.

```
ggbimg.php?cmd=f(x)=x^2-2x-3;A=(1,-4)&w=600&h=400
ggbimg.php?cmd=x^2+y^2=9;A=(0,0);B=(3,0);Segment(A,B)&w=400&h=400&xmin=-5&xmax=5
ggbimg.php?cmd=f(x)=sin(x);Integral(f,0,pi)&xmin=-1&xmax=7&ymin=-2&ymax=2&w=700&h=300
```

Pakai di HTML seperti gambar biasa:

```html
<img src="ggbimg.php?cmd=f(x)=x^2&w=400&h=300" alt="Grafik y = x²">
```

## Parameter

| Parameter | Keterangan | Bawaan |
|---|---|---|
| `w` / `width`, `h` / `height` | Ukuran gambar dalam piksel (50–2000) | 600 × 400 |
| `cmd` (alias `f`, `c[]`) | Perintah, dipisah `;` atau baris baru | – |
| `xmin xmax ymin ymax` | Jendela tampilan. Yang tidak diisi dihitung agar skala x dan y sama | x −10..10 |
| `grid`, `axes` | Grid dan sumbu (1/0) | 1 |
| `color` | `nama:warna,...` (nama warna Inggris/Indonesia atau hex, `#` → `%23`) | palet otomatis |
| `hide` | Sembunyikan objek, mis. `hide=A,B` (titik bantu) | – |
| `labels` | `points` (label titik), `all` (juga fungsi/segmen), `none` | points |
| `lw`, `ps`, `fs` | Tebal garis, ukuran titik, ukuran huruf | 2.5, 4, 10 |
| `bg` | Warna latar | ffffff |
| `format` | `png`, `jpg`, `webp` | png |
| `dl=1`, `title` | Unduh sebagai file dengan nama `title` | – |
| `errors=0` | Jangan tulis pesan error di gambar (tetap ada di header `X-GGB-Errors`) | 1 |

## Perintah yang didukung

- Fungsi: `f(x)=x^2`, `y=2x+1`, `x^3-x` (tanpa nama), `Function(x^2,0,3)` (domain terbatas), `Derivative(f)`, `f'(x)` di dalam ekspresi
- Konstanta: `a=2` lalu `f(x)=a x^2`; `a=Slider(1,5)` memakai nilai min, atau nilai dari URL `&a=3`
- Persamaan implisit: `x^2+y^2=9`, `x^2/9+y^2/4=1`, `2x+3y=6`, `x*y=2`; garis tegak `x=3`
- Titik: `A=(1,2)`, `(1,2)`, `Midpoint(A,B)`, `Point(1,2)`
- Geometri: `Segment(A,B)`, `Line(A,B)`, `Ray(A,B)`, `Vector(A,B)`, `Polygon(A,B,C,...)`, `Circle(A,3)`, `Circle(A,B)`, `Circle(A,B,C)`
- Kalkulus: `Tangent(2,f)` / `Tangent(A,f)`, `Integral(f,a,b)`, `IntegralBetween(f,g,a,b)`
- Lain-lain: `Text("teks",(x,y))`, `SetColor(f,"red")`
- Fungsi matematika: `sin cos tan cot sec csc asin acos atan sinh cosh tanh sqrt cbrt abs ln log lg ld exp floor ceil round sign min max nroot`, konstanta `pi` dan `e`, `|x|`, perkalian tersirat (`2x`, `3(x+1)`, `x sin(x)`)

Perintah yang tidak didukung atau salah ditulis dicetak sebagai pesan merah di bagian bawah gambar.

---

# Rumus LaTeX ke gambar (`latex.php`)

```
latex.php?tex=\frac{-b\pm\sqrt{b^2-4ac}}{2a}&size=48
```

Penata huruf matematika dalam PHP murni (GD), tanpa TeX/MathJax/Node. Memakai font dan metrik KaTeX
di `fonts/katex/` (lisensi MIT, lihat `fonts/katex/LICENSE-KaTeX.txt`) — folder itu harus ikut diunggah.
Tanpa parameter, `latex.php` membuka halaman bantuan dengan pratinjau langsung.

Kebutuhan server: PHP 7.1+ (file `ggb.php` dan `ggbimg.php` butuh 7.4+), ekstensi **GD dengan FreeType**.
`mbstring` tidak wajib. Buka **`latex.php?check=1`** untuk memeriksa server: halaman itu menyebut
apa yang kurang (GD, FreeType, folder `fonts/katex`, file font yang rusak). Bila ada masalah,
`latex.php` mengirim gambar/teks berisi penjelasan, bukan HTTP 500 kosong.

Saat mengunggah lewat FTP, kirim file `.ttf` dan `metrics.json` dalam mode **biner**.
Daftar parameter dan perintah yang didukung ada di [AGENTS.md](AGENTS.md#8-latexphp-rumus-latex-menjadi-gambar).

---

# Teks + rumus dengan `$` (`latex2.php`)

```
latex2.php?tex=Akar dari $x^2-5x%2B6=0$ adalah $x=2$ dan $x=3$.
latex2.php?tex=Rumus:%0A$$x=\frac{-b\pm\sqrt{b^2-4ac}}{2a}$$&wrap=500
latex2.php?tex=\frac{a}{b}            (tanpa $: sama seperti latex.php)
```

Mendukung `$...$`, `$$...$$`, `\(...\)`, `\[...\]`, `equation`/`align`/`gather`, baris baru, paragraf,
`\textbf`/`\textit`, dan pembungkusan baris (`wrap`). Berdiri sendiri: cukup `latex2.php` + folder `fonts/katex/` di sampingnya (tidak butuh `latex.php`).
Pemeriksaan server: `latex2.php?check=1`.
Panduan lengkap: [AGENTS.md bagian 9](AGENTS.md#9-latex2php-teks-bercampur-rumus-dengan-).
