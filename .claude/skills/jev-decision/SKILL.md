---
name: jev-decision
description: Meminta keputusan terstruktur dari model JEV lewat gerbang langsung di taraka.id (klasifikasi pilihan, ya/tidak, skor berskala) untuk satu teks atau banyak baris. Gunakan setiap kali pengguna menyebut JEV, jev-decision, atau jev.php, atau meminta memilah, menilai, memoderasi, memberi skor urgensi, mendeteksi penipuan, atau menentukan aksi NPC "pakai JEV", termasuk saat menguji pertanyaan JEV atau membangun aplikasi, bot, dan game yang memanggilnya. Jangan dipakai untuk klasifikasi biasa bila pengguna tidak meminta JEV, karena teks akan dikirim ke layanan luar.
---

# jev-decision

JEV adalah model **pengambil keputusan**. Ia memilih dari pilihan yang Anda tetapkan, menjawab ya/tidak, atau memberi skor. Ia tidak menulis kalimat. Bila pengguna butuh balasan atau penjelasan, tulis sendiri berdasarkan keputusan JEV.

Gerbang: `https://taraka.id/api/jev.php` meneruskan ke Sumopod. Kunci Sumopod tersimpan di server, jadi tidak ada kunci yang perlu diminta dari pengguna.

## Sebelum mengirim

Teks yang dikirim keluar dari percakapan ini menuju taraka.id lalu Sumopod. Jangan kirim kata sandi, kode OTP, atau kunci API. Untuk data kesehatan, data anak, atau dokumen rahasia, tanyakan dulu kepada pengguna. Skrip menyamarkan email dan angka panjang secara bawaan; nama dan alamat tetap terkirim.

## Memanggil

Pakai `scripts/jev.py` (relatif terhadap folder skill ini). Beberapa pertanyaan tentang teks yang sama digabung dalam satu panggilan, karena lebih murah dan cepat.

```bash
python3 scripts/jev.py --state "Pesanan saya dari tadi belum datang!" \
  --choice jenis "Apa jenis pesan pelanggan ini?" "pesan=Memesan" "tanya=Bertanya" "komplain=Keluhan atau pesanan terlambat" "lain=Tidak termasuk di atas" \
  --yesno mendesak "Apakah harus ditangani sekarang?" \
  --score emosi "Bagaimana suasana hati pengirim?" Marah Kecewa Netral Senang
```

| Jenis | Argumen | Hasil `value` |
|---|---|---|
| Pilihan | `--choice NAMA "PERTANYAAN" kode=arti kode=arti` | kode terpilih |
| Ya/tidak | `--yesno NAMA "PERTANYAAN" ["arti ya" "arti tidak"]` | `true` / `false` |
| Skala | `--score NAMA "PERTANYAAN" terendah ... tertinggi` | angka mulai 0, boleh pecahan |

Pilihan lain:

- `--batch pesan.txt`: satu teks per baris, keluaran satu JSON per baris. Untuk puluhan teks atau lebih.
- `--json-state`: `--state` berisi objek JSON, misalnya keadaan game.
- `--questions @pertanyaan.json`: untuk kumpulan pertanyaan yang dipakai berulang.
- `--preset support|moderation|game_npc`: preset bawaan server, berbahasa Inggris dan umum. Untuk kasus usaha berbahasa Indonesia, pertanyaan sendiri lebih tepat.
- `--full`: balasan lengkap server. `--no-mask`: kirim angka dan email apa adanya.
- `JEV_API_URL` dan `JEV_API_TOKEN`: ganti gerbang atau kirim token bila server memintanya.

## Menulis pertanyaan yang baik

Mutu jawaban terutama ditentukan oleh pertanyaannya.

- **Jelaskan tiap pilihan**, jangan hanya kodenya. `komplain=Keluhan atau pesanan terlambat` jauh lebih jelas daripada `komplain`.
- **Sediakan pilihan jalan keluar** seperti `lain`. Tanpanya JEV terpaksa memilih sesuatu.
- **Pisahkan fakta dari ucapan pengguna.** Gunakan `--json-state`, misalnya `{"stok": 0, "pesan_pelanggan": "..."}`, agar tulisan bebas tidak dibaca sebagai fakta.
- **Tanyakan satu hal per pertanyaan.**

## Pesan campuran

Satu pesan pelanggan sering memuat beberapa maksud. `--choice` hanya memberi satu jenis, sehingga maksud yang penting bisa tertutup. Pada uji nyata, "kemarin abis makan nasi goreng anak saya kok mual ya.. btw hari ini buka gak? mau pesan lagi sih" terbaca `tanya` (keyakinan 40), sedangkan pertanyaan ya/tidak soal keamanan pangan menjawab `true` (keyakinan 94).

Karena itu, untuk memilah pesan pelanggan:

1. Selain `jenis`, ajukan satu `--yesno` untuk tiap maksud yang tidak boleh terlewat: penipuan, sakit atau keselamatan, komplain, urusan uang, dan pesanan.
2. Tentukan prioritas dari jawaban ya/tidak, apa pun isi `jenis`. Urutannya: penipuan, lalu sakit atau keselamatan, lalu komplain atau uang, lalu pesanan, baru `jenis`.
3. Pada penipuan dan keselamatan, jawaban ragu (`needs_review`) berarti perlu dicek manusia, bukan berarti tidak.
4. Bila lebih dari satu jawaban "ya", laporkan semua maksudnya dan tangani yang paling atas lebih dulu.

Di dalam aplikasi, tulis urutan ini sebagai kode agar hasilnya pasti.

```bash
python3 scripts/jev.py --batch pesan.txt \
  --choice jenis "Apa maksud utama pesan ini?" "pesan=Memesan" "tanya=Bertanya" "komplain=Keluhan" "bayar=Urusan pembayaran" "lain=Tidak termasuk di atas" \
  --yesno penipuan "Apakah pesan ini berciri penipuan terhadap penjual?" "File APK, tautan mencurigakan, kelebihan transfer mendesak, atau minta OTP" "Pesan pelanggan biasa" \
  --yesno sakit "Apakah ada keluhan sakit atau keamanan?" "Sakit, mual, keracunan, makanan basi, benda asing, atau bahaya" "Tidak ada" \
  --yesno komplain "Apakah pesan ini memuat keluhan?" "Ada yang kurang, salah, rusak, terlambat, atau mengecewakan" "Tidak ada keluhan" \
  --yesno uang "Apakah pesan ini menyangkut uang yang sudah atau harus dibayar?" "Sudah transfer, salah bayar, atau minta uang kembali" "Tidak ada urusan pembayaran" \
  --yesno memesan "Apakah pengirim ingin memesan?" "Memesan sekarang atau menyatakan mau memesan" "Tidak memesan"
```

## Membaca hasil

- `needs_review: true` berarti keyakinan di bawah 75. Sampaikan sebagai belum pasti dan lihat `probabilities`.
- Keyakinan tinggi bukan jaminan. Pada uji nyata, pesan tanpa isi seperti "oke" tetap diberi kategori dengan keyakinan 99%.
- Kasus di perbatasan bisa berubah antarpanggilan.
- Aturan yang harus pasti (nilai ambang, stok habis, berkas berbahaya) ditulis dalam kode. Pada uji nyata, perubahan angka HP saja tidak mengubah pilihan aksi NPC.

## Melaporkan ke pengguna

Sebutkan bahwa penilaian berasal dari JEV beserta keyakinannya, dalam bahasa pengguna. Bila Anda tidak sependapat, katakan terus terang dan jangan mengganti jawabannya diam-diam.

Bila panggilan gagal, sampaikan galatnya. Jangan mengarang hasil JEV. Anda boleh menawarkan penilaian sendiri dengan menyebutnya sebagai penilaian Claude. Bila domain terblokir, pengguna perlu mengizinkan `taraka.id` pada pengaturan jaringan lingkungan yang menjalankan skrip.

## Memasang di aplikasi

Untuk memanggil gerbang dari web, PHP, atau game, baca `references/api.md`.
