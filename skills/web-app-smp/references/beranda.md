# Gaya UI beranda seri

Beranda menautkan semua app satu bab sesuai jalur belajar. Mulai dari `assets/template-beranda.html` (semua isi dari tiga array data), contoh jadi: `assets/examples/beranda-lab-asam-basa.html`.

## Struktur (atas → bawah)
1. **Hero** (2 kolom, bertumpuk di ≤980px), latar dua kilau radial (biru di kanan atas, merah anggur di kiri bawah):
   - Kiri: merek kecil ("Seri lab virtual kimia · SMA kelas XI") dengan kotak gradien, **judul 36–54px yang menyatakan janji seri** ("Lab Asam-Basa: dari ion H⁺ sampai larutan penyangga"), lead 18px tentang apa yang dilihat siswa, dua tombol (utama berwarna identitas app pertama: "Mulai dari Lab pH →"; kedua: "Alur untuk guru"), lalu **pita skala** topik (mis. skala pH 0–14) bila relevan.
   - Kanan: **ilustrasi SVG** yang meringkas seri: alat utama (statif + buret + erlenmeyer), panel kurva dengan penanda konsep, kaca pembesar berisi partikel berlabel, dihubungkan garis putus-putus.
2. **Jalur belajar**: judul + subjudul, lalu 3 kartu (1 kolom di ≤980px). Kartu:
   - garis atas 5px warna identitas app
   - gambar mini 16:9 di atas grid tipis (SVG 320×180 yang menggambarkan inti app: dua lingkaran pembesar, kurva titrasi dengan pita indikator, kurva air vs penyangga)
   - nomor langkah dalam bulatan + label tahap (Fondasi/Reaksi/Lanjutan), nama app 23px, tagline
   - 3 butir kegiatan, kotak "Pertanyaan kunci" bergaris kiri
   - kaki: durasi (± 60 menit) + tombol berwarna identitas "Buka [nama] →" (tautan `<a href>` ke URL app)
3. **Miskonsepsi yang dibongkar** (pita latar `#0c1528`): grid 2 kolom kartu ✗ anggapan / ✓ yang benar + nama lab yang membuktikannya.
4. **Alur pembelajaran untuk guru** (`id="guru"`): baris per pertemuan — label mono kuning "Pertemuan n", nama lab + kegiatan & misi yang dipakai, batang progres berwarna identitas.
5. **Footer**: satu kalimat (berjalan di browser tanpa instalasi; perhitungan dari prinsip dasar).

## Aturan
- Tautan app: URL artifact claude.ai bila sudah diterbitkan; jika app berada di folder yang sama, pakai path relatif (`../lab-ph/index.html`).
- Satu warna identitas per app dipakai konsisten di kartu, batang progres, dan label miskonsepsi.
- Tidak ada panah antar-kartu di dalam kartu yang `overflow:hidden` (terpotong) — nomor langkah sudah menunjukkan urutan.
- Uji di 1440px dan 390px dengan `scripts/check_app.js`.
