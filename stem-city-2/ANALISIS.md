# STEM City 2: Pulau Langit — analisis dan desain

Dokumen ini ditulis sebelum kode. Isinya alasan di balik setiap keputusan desain.

## 1. Apa yang sudah dilakukan Seri 1, dan celahnya

| Unsur | Seri 1 | Celah yang diisi Seri 2 |
|---|---|---|
| Kota | Kotak-kotak, datar, siang hari | Kota **melingkar** dengan kanal, laut, gunung api, dan pulau yang melayang di atasnya |
| Cerita | Menyalakan 8 kristal, mengusir kabut | Menahan **Pulau Langit** yang turun. Ketinggiannya angka nyata dan terlihat dari mana saja |
| Urutan misi | Harus 1 sampai 8 | Misi 2–7 **bebas urutannya** |
| Teka-teki | Panel soal di layar | **Alat raksasa di dalam kota** yang disimulasikan: tuas, magnet, laser, pelontar, kapal selam, ekosistem |
| Peran anak | Menjawab | **Mengajar**. Anak membetulkan warga yang salah paham |
| Peran AI JEV | Memahami perintah dan pertanyaan | + menilai penjelasan per gagasan, menilai ide bebas, dan membaca perintah yang ditulis untuk robot lain |
| Masalah kota | Satu jawaban | **Banyak jalan keluar**. Satu kasus bisa punya 4–8 solusi yang benar |
| Soal | Bank soal | + **Soal Hidup** yang dibuat dari keadaan saat itu (kecepatanmu, tinggi gedung di depanmu, jam kota) |
| Kekuatan Zetta | Memakai energi | Gratis. Rasa ingin tahu tidak dihukum |

## 2. Apa yang bisa dan tidak bisa dilakukan JEV (hasil uji langsung, 24 Des 2026)

JEV adalah mesin **keputusan**, bukan penulis teks. Uji ke `https://taraka.id/api/jev.php`:

| Uji | Hasil |
|---|---|
| Niat perintah, 22 pilihan, bahasa anak | 8 dari 10 yakin 80–100%; 2 kalimat ambigu ditandai `needs_review` |
| Pilih 1 dari 73 topik pelajaran | 5 dari 6 yakin 94–100% ("kupingku budek di gunung" → tekanan); "bagi pizza" 57% → pecahan |
| Gagasan mana yang ada dalam penjelasan anak | 4 dari 4 penjelasan terbaca benar |
| Apakah perintah punya tujuan, batas, rasa aman | 4 dari 4 sesuai harapan |
| Waktu tanggap | umumnya 1,2–1,5 detik, sesekali 4–5 detik |

Akibatnya untuk desain:

- **Fakta tidak pernah dikarang AI.** Jawaban ilmu berasal dari kartu yang ditulis tangan. JEV hanya memilih kartu. Hitungan dikerjakan mesin matematika lokal.
- **`needs_review` berarti Zetta bertanya balik** dengan dua tombol pilihan, sesuai aturan 6 di panduan JEV.
- Topik yang tidak ada kartunya dijawab jujur "aku belum tahu", lalu disimpan ke daftar **Tanya Guru**.
- Bila internet mati, HTTP 429, atau lewat 8 detik: pengenal kata kunci lokal mengambil alih. Semua misi tetap bisa ditamatkan.
- Satu kalimat = satu panggilan berisi beberapa pertanyaan (niat, topik, nada, tanda bahaya).

## 3. Dasar belajar

1. **Duga, coba, amati, jelaskan.** Di setiap lab anak menduga dulu, menjalankan alat, melihat akibatnya, lalu menjelaskan dengan kalimat sendiri.
2. **Belajar dengan mengajar.** Menjelaskan kepada orang lain menuntut pemahaman yang tidak bisa ditebak dari pilihan ganda. Warga membawa miskonsepsi yang umum: "benda berat jatuh lebih cepat", "0,35 lebih besar dari 0,5".
3. **Salah itu informasi.** Lintasan tembakan lama tetap terlihat, tuas benar-benar miring, kapal benar-benar tenggelam. Petunjuk memberi arah, tidak memberi jawaban.
4. **Soal menyesuaikan.** Tingkat 1–3 untuk tiap bidang; soal yang salah muncul lagi beberapa soal kemudian.
5. **Literasi AI.** Tokoh Gema tidak jahat. Ia menuruti perintah yang ditulis tanpa batas. Pelajarannya: perintah yang baik punya tujuan, batas, dan memikirkan orang lain.

## 4. Cerita

STEM City membangun laboratorium di **Pulau Langit**, ditahan tujuh **Jangkar Gravitasi**. Pada pagi pembukaan, pulau itu tersentak dan turun. Jangkar padam satu per satu, dan barang-barang kota melayang naik lalu hilang. Raka atau Dina bersama **Zetta 2.0** menyalakan jangkar kembali.

Setiap jangkar mengangkat pulau 14 meter. Setelah tujuh menyala, Lift Langit bisa dipakai. Di atas sana ada **Gema**, robot kecil yang ditinggal dengan satu perintah: "Kumpulkan benda sebanyak-banyaknya untuk diteliti." Tidak ada yang menulis kapan berhenti. Pulau turun karena terlalu berat. Penyelesaiannya bukan mematikan Gema, melainkan **menulis perintah yang lebih baik**.

## 5. Misi

| # | Misi | Tempat, tokoh | Ilmu | Alat di dunia |
|---|---|---|---|---|
| 1 | Timbangan Raksasa | Kampung Maker, Pak Tirta | Tuas, momen gaya | Jungkat-jungkit 9 m |
| 2 | Kereta Tanpa Roda | Stasiun Maglev, Kak Wening | Kutub magnet | Kereta yang lalu bisa dinaiki |
| 3 | Jalan Cahaya | Taman Cermin, Kak Surya | Pemantulan, efek Tyndall | Laser dan cermin putar |
| 4 | Detektif Gempa | Pos Gunung Cakra, Dokter Halimah | Gelombang P dan S, trilaterasi | Tiga stasiun, peta lingkaran |
| 5 | Paket ke Langit | Pos Lontar, Bang Togar | Gerak parabola, gravitasi | Pelontar paket |
| 6 | Melayang di Laut | Pelabuhan, Kapten Banyu | Massa jenis | Kapal selam mini |
| 7 | Jaring Kehidupan | Taman Mangrove, Bu Ningrum | Ekosistem, grafik | Laguna hidup |
| 8 | Pulau Langit | Gema | Persen, menulis perintah AI | Pulau melayang |

Bintang misi: menyelesaikan lab, dugaan atau percobaan hemat, dan penjelasan yang lengkap.

## 6. Di luar misi

- **Ajari Warga**: 10 warga dengan miskonsepsi. JEV menilai 2 gagasan kunci per warga.
- **Kasus Warga**: 8 masalah terbuka. Anak menulis ide apa saja, Zetta mencobanya. Jurnal mencatat berapa jalan keluar yang sudah ditemukan.
- **Soal Hidup**, kendaraan, balap cincin, cetak 3D yang tersimpan, tulisan drone di langit, foto.

## 7. Keamanan anak

- Tidak ada kekerasan, senjata, kecelakaan, atau hukuman. Kendaraan memantul lembut.
- Nomor panjang, email, dan tautan disaring sebelum dikirim. Layar awal mengingatkan agar tidak menulis nama lengkap atau alamat.
- Tanda bahaya (kata kunci lokal dan JEV) membuat Zetta mengajak bercerita ke orang dewasa dan menyebut SAPA 129 serta 112.
- Kata kasar tidak ditulis di langit.
- AI bisa dimatikan di Pengaturan.

## 8. Teknik

- Satu berkas `index.html`: Three.js, font, dan semua data ada di dalamnya. Internet hanya dipakai untuk JEV.
- Gedung, pohon, lampu, dan lalu lintas memakai *instancing* agar ringan. Mutu gambar punya tiga tingkat.
- `localStorage` kunci `stemcity2-v1`: tokoh, posisi, misi, bintang, kartu, penguasaan bidang, ingatan warga, benda cetakan. Ada ekspor dan impor cadangan.

## 9. Hasil uji setelah gim jadi (24 Des 2026, Chromium)

| Uji | Hasil |
|---|---|
| Memainkan misi 1–8 sampai tamat dengan JEV | tamat, tanpa galat |
| Memainkan misi 1–8 sampai tamat tanpa internet | tamat, tanpa galat |
| Penjelasan anak ke 10 warga (1 benar, 1 keliru untuk tiap warga) | 20 dari 20 dinilai tepat oleh JEV |
| Jalan keluar kasus warga | 48 jalan keluar diuji satu per satu. Pelangi ditolak kalau malam, memang butuh matahari |
| Jalan, lari, lompat, renang, jet, mobil, kapsul, kereta, lift, balap | berfungsi |
| Tuas sentuh dan tata letak ponsel (Pixel 7, emulasi) | berfungsi |

Belum diuji: ponsel dan laptop sungguhan, kelancaran gambar pada kartu grafis asli, mikrofon, dan suara bahasa Indonesia.
