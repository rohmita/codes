# Toolbar kustom (`customToolBar` / `--custom-toolbar`)

Sumber: dokumentasi resmi GeoGebra, halaman *Toolbar*. Formatnya berupa string angka ID alat:
- spasi = alat berikutnya di **menu yang sama**
- `,` = pemisah di dalam satu menu
- `|` = memulai menu baru
- `||` = pemisah di toolbar sebelum menu baru

Contoh:
- Geometri dasar: `0 | 1 19 | 15 2 18 | 16 51 | 10 34 | 36 38`
- Hanya geser + titik + segmen: `0 | 1 | 15`
- Transformasi: `0 | 1 | 16 | 30 29 31 32 33 | 7`
- Fungsi: `0 | 1 5 | 25 | 50 | 38`

Menyalakan `--custom-toolbar` otomatis menyalakan toolbar.

| ID | Alat | ID | Alat |
|---|---|---|---|
| 0 | Move (geser) | 1 | Point |
| 2 | Line (garis 2 titik) | 3 | Parallel |
| 4 | Perpendicular | 5 | Intersect |
| 6 | Delete | 7 | Vector |
| 8 | Perpendicular bisector | 9 | Angle bisector |
| 10 | Circle 2 titik (pusat-titik) | 11 | Circle 3 titik |
| 12 | Conic 5 titik | 13 | Tangents |
| 14 | Relation | 15 | Segment |
| 16 | Polygon | 17 | Text |
| 18 | Ray | 19 | Midpoint |
| 20 | Busur lingkaran 3 titik | 21 | Juring 3 titik |
| 22 | Busur lingkaran luar | 24 | Semicircle |
| 25 | Slider | 26 | Image |
| 27 | Show/hide object | 28 | Show/hide label |
| 29 | Reflect about point | 30 | Reflect about line |
| 31 | Translate by vector | 32 | Rotate around point |
| 33 | Dilate from point | 34 | Circle pusat + jari-jari |
| 35 | Copy visual style | 36 | Angle |
| 37 | Vector from point | 38 | Distance / length |
| 39 | Move around point | 40 | Move graphics view |
| 41 | Zoom in | 42 | Zoom out |
| 45 | Segment panjang tetap | 46 | Angle besar tetap |
| 47 | Locus | 49 | Area |
| 50 | Slope | 51 | Regular polygon |
| 52 | Checkbox | 53 | Compass |
| 54 | Reflect about circle | 55 | Ellipse |
| 56 | Hyperbola | 57 | Parabola |
| 58 | Best fit line | 60 | Button |
| 61 | Input box | 62 | Pen |
| 510 | Plane 3 titik (3D) | 511 | Plane titik+garis (3D) |
| 512 | Perpendicular plane (3D) | 513 | Parallel plane (3D) |
| 520 | Sphere pusat+jari-jari (3D) | 521 | Sphere 2 titik (3D) |
| 2001 | Spreadsheet: list | 2020 | Statistik 1 variabel |

Alat kustom (macro) bernomor 100001, 100002, dan seterusnya.
Mengganti alat aktif lewat API: `api.setMode(15)`. Lewat induk: `postMessage({ggb:"setMode",args:[15]})`.
