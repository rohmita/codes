# Generator GeoGebra via URL (`ggb.php`)

Satu file PHP yang membuat applet GeoGebra dari parameter URL.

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
