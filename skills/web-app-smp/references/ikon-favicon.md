# Ikon & favicon

Setiap app punya tiga ikon yang berbagi satu ide gambar:
1. **Favicon** (tab browser): SVG data-URI di `<link rel="icon">`.
2. **Logo di bar atas**: kotak 32×32 radius 10 dengan gradien warna identitas, berisi SVG garis putih 20px (atau teks 2 huruf seperti "pH").
3. **Ikon artifact** (bila diterbitkan sebagai artifact claude.ai): satu kata umum, mis. `flask`, `beaker`.

## Resep favicon
- `viewBox='0 0 64 64'`, latar `<rect width='64' height='64' rx='14' fill='#0b1730'/>` (navy seri) supaya terbaca di tab gelap maupun terang.
- **Satu alat lab yang dikenali** dari topik + **satu tanda konsep** berwarna:
  - Titrasi: erlenmeyer berisi cairan pink + buret biru + satu tetes pink jatuh.
  - Skala pH: gelas kimia berisi gradien skala pH (merah→kuning→hijau→ungu) + teks "pH".
  - Konjugasi: gelas berisi cairan hijau + panah bolak-balik ⇌ amber (atas) dan biru (bawah).
  - Beranda seri: erlenmeyer pink di atas pita skala pH.
- Garis putih `#eef3fb` tebal 3–3,4, ujung bulat. Maksimal 3 warna isi.
- Teks hanya untuk simbol 1–2 huruf (pH); selain itu bentuk.
- Kutip tunggal di dalam SVG; encode `<`,`>`,`#`,`"` (`%3C`,`%3E`,`%23`). Gunakan `scripts/favicon.py ikon.svg` untuk mengubah dan mengecek, `--png folder` untuk pratinjau 256/64/16 px.

Contoh hasil (titrasi):
```html
<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'%3E%3Crect width='64' height='64' rx='14' fill='%230b1730'/%3E%3Crect x='29' y='3' width='6' height='15' rx='2' fill='%2338bdf8'/%3E%3Cpath d='M32 20.5c-2 3-3 4.6-3 6.1a3 3 0 0 0 6 0c0-1.5-1-3.1-3-6.1z' fill='%23f472b6'/%3E%3Cpath d='M19.6 47h24.8l4.7 7.4a1.7 1.7 0 0 1-1.4 2.6H16.3a1.7 1.7 0 0 1-1.4-2.6z' fill='%23ec4899'/%3E%3Cpath d='M25 32h14v6l11 17a3 3 0 0 1-2.6 4.5H16.6A3 3 0 0 1 14 55l11-17z' fill='none' stroke='%23eef3fb' stroke-width='3' stroke-linejoin='round'/%3E%3C/svg%3E">
```
Contoh lain ada di `<head>` setiap file `assets/examples/`.

## Resep logo bar atas
```html
<div class="pill logo"><i><!-- SVG 20px, stroke #fff 2.2 --></i><b>Titrasi<span>Lab</span></b></div>
```
- `.logo i{background:linear-gradient(140deg, warnaIdentitas1, warnaIdentitas2)}`; `.logo span{color:warnaIdentitas}`.
- Nama dua bagian: kata topik + "Lab" (atau "Lab" + kata topik), bagian kedua diwarnai.

## Mengecek
Lihat favicon pada 16px: alat harus masih dikenali sebagai siluet. Jika tidak, buang detail (garis skala, gelembung).
