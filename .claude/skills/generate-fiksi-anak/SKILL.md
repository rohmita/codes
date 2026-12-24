---
name: generate-fiksi-anak
description: Membuat buku cerita anak (fiksi bergambar) berbahasa Indonesia yang mudah dipahami, dari ide sampai file jadi - naskah pendek per halaman, maksimal 2 ilustrasi AI, tabel perbandingan, permainan, dan panduan orang tua/guru - sebagai PDF A4 mendatar siap cetak dan satu file HTML. Cocok terutama untuk mengenalkan satu konsep STEM lewat kisah (robot, AI, hewan, tumbuhan, air, listrik, tubuh, cuaca). Gunakan setiap kali pengguna meminta buku cerita anak, cerita bergambar, dongeng, fiksi anak, picture book, cerita PAUD/TK/SD, atau "kisah untuk menjelaskan ... kepada anak", walau kata "buku" tidak disebut. Bukan untuk novel, buku pelajaran atau modul, simulasi interaktif, maupun cerpen dewasa.
---

# generate-fiksi-anak

Hasil akhir: `<judul>.pdf` dan `<judul>.html` (mandiri: huruf dan gambar tertanam, bisa dibuka tanpa internet).

## 1. Tentukan arah

Ambil dari permintaan pengguna; isi sisanya dengan bawaan ini dan langsung kerjakan. Bertanya hanya bila topiknya sendiri tidak jelas.

| Hal | Bawaan |
|---|---|
| Usia | 5-8 tahun |
| Panjang | 8-10 halaman cerita + 3 halaman pendukung |
| Gambar | 2 (sampul dan adegan kunci). Batas dari pengguna selalu menang |
| Bahasa | Indonesia sehari-hari yang baku |

Rumuskan **satu kalimat gagasan utama** yang harus dipahami anak, misalnya "Robot pintar adalah mesin, bukan makhluk hidup." Semua halaman mengabdi pada kalimat ini.

## 2. Tulis naskah

Baca `references/panduan-cerita.md` sebelum menulis; di sana ada pola alur, batas panjang per usia, dan cara menjaga fakta sains tetap benar. Lihat `assets/contoh-naskah.md` untuk contoh lengkap dan format file. Buat cerita, tokoh, dan nama baru; jangan mendaur ulang Naya, Tobi, atau Oyen kecuali pengguna meminta lanjutannya.

Simpan sebagai `naskah.md` di folder khusus buku. Format:

```
---
judul: Judul Buku
subjudul: Satu baris penjelas
sampul: gambar-1.jpg | teks alternatif gambar
---
# cerita biru: Kata besar halaman
Paragraf dipisah baris kosong. **Istilah baru** ditebalkan.

# gambar: gambar-2.jpg | teks alternatif
Paragraf di samping gambar.

# tabel: Apa bedanya?
| | Kucing | Robot |
| Bernapas | Ya | Tidak |

# aktivitas hijau: Ayo jadi detektif!
Perintah permainan.
- Pilihan satu
- Pilihan dua
> Jawaban, dicetak kecil di bawah.

# catatan: Untuk Ayah, Ibu, dan Guru
**Gagasan utama:** ...
1. Pertanyaan obrolan
```

Warna: `biru kuning malam abu hijau jingga putih`. Pilih menurut suasana adegan (malam untuk malam hari, abu untuk sedih) dan hindari dua warna sama berurutan. "Kata besar" adalah bunyi, ucapan, atau kata kunci adegan, idealnya 1-3 kata, karena pada halaman tanpa gambar dialah yang menjadi gambarnya.

## 3. Buat gambar

Pakai skill `generate-img` bila ada, ikuti batas model dan pengulangannya. Bila tidak ada, pakai tool gambar lain yang tersedia. Bila tidak ada sama sekali, tetap rakit buku (sampul menjadi tipografis) dan katakan itu kepada pengguna. Jangan diam-diam menggantinya dengan gambar buatan kode.

Agar tidak boros panggilan:

- Buat satu gambar dulu dan pastikan bisa diunduh sebelum membuat yang kedua. Bila jaringan menolak host gambarnya, urus izinnya lewat cara yang disediakan sesi, dan kerjakan naskah sementara itu.
- Tulis prompt dalam bahasa Inggris. Salin deskripsi tokoh **kata demi kata** di setiap prompt (usia, rambut, baju, warna dan bentuk benda), karena model tidak mengingat gambar sebelumnya.
- Satu adegan sederhana per gambar, paling banyak dua atau tiga subjek. Model kecil sering menggabungkan dua orang menjadi satu atau menggandakan benda. Bila adegan kuncinya rumit, gambarkan bendanya saja dan biarkan teks menceritakan orangnya.
- Sebut warna hanya untuk benda yang memang berwarna itu. Warna mudah "bocor" ke benda lain: `bright yellow sunlight` pernah membuat air di piring menjadi kuning. Tulis keadaan yang harus terlihat secara gamblang, misalnya `completely empty, clean white inside`.
- Tambahkan `centered composition with space around the characters, no text, no letters`.
- Sampul: lanskap `1536x1024` (terpotong sedikit di atas dan bawah, jadi subjek di tengah; judul di bawah 25 huruf memberi ruang gambar terbesar). Halaman dalam: `1024x1024` (terpotong menjadi agak tegak).

Buka setiap gambar dan cocokkan dengan naskah: jumlah tokoh, ciri tokoh, benda yang disebut teks, tangan dan wajah, tulisan palsu. Ini penting karena anak "membaca" gambarnya. Jika gambar sedikit berbeda dari naskah, lebih murah menyesuaikan teks daripada mengulang gambar.

## 4. Rakit dan periksa

```bash
python3 <folder-skill>/scripts/buat_buku.py naskah.md
```

Skrip menulis HTML, PDF, dan `pratinjau.png`, lalu melaporkan halaman yang teksnya meluap atau berhimpitan. Perbaiki dengan **memendekkan kalimat**, bukan mengecilkan huruf; teks yang tidak muat biasanya memang terlalu panjang untuk anak. Hanya HTML yang jadi? Berarti Chrome/Chromium tidak ditemukan: beri path lewat `--chrome`.

Buka `pratinjau.png` dan lihat semua halaman, terutama potongan gambar (kepala atau benda kunci tidak terpotong). Bila perlu geser dengan menambah posisi: `gambar-2.jpg | teks alternatif | 50% 20%`.

## 5. Serahkan

Kirim PDF dan HTML dengan tool pengirim file. `pratinjau.png` hanya untuk pemeriksaan. Sebutkan ringkas: gagasan utama, alur cerita, jumlah halaman, model gambar dan berapa kali dipanggil (dapat memakai saldo), serta kekurangan yang masih terlihat.
