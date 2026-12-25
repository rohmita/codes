# STEM City 3: OCEAN — analisis dan rancangan

Dokumen ini ditulis sebelum kode, lalu disesuaikan dengan hasil akhirnya. Isinya alasan di balik setiap keputusan, plus kunci teka-teki untuk guru.

## 1. Apa yang sudah ada, dan apa yang harus berbeda

Sumber: buku petunjuk STEM City (seri terdahulu). Seri 2 tidak terlampir, jadi pembandingnya hanya buku itu.

| Aspek | Seri terdahulu | OCEAN |
|---|---|---|
| Ruang gerak | Kota datar, jalan berpetak | Laut tiga dimensi: naik, turun, melayang |
| Awal permainan | Rumah & Lab | Geladak kapal riset *Nusa Biru* |
| Inti fisika | Jarak dan kecepatan | **Kedalaman** mengubah cahaya, tekanan, udara, bunyi |
| Yang dikumpulkan | Huruf dan 24 kristal | 7 **nada**, katalog 24 makhluk, peti karam |
| Kemajuan dunia | Kristal di menara menyala | **Kesehatan Laut**: air makin jernih, karang berwarna, ikan bertambah |
| Lawan | Kabut Glitch | Tidak ada penjahat. Sebuah mesin tua yang dilupakan manusia |
| Akhir cerita | Roket meluncur | Anak paus menemukan induknya |
| Kendaraan | Mobil, skuter, mobil terbang, perahu | Kapal selam pari, jetski, robot kepiting, skuter selam |
| Tanpa AI | Zetta mengenali kata kunci | Fitur cerdas mati, diganti **Menu Zetta** berisi tombol |

Yang sengaja dipertahankan: Raka, Dina, Zetta, huruf Baloo dan Lexend, energi Zetta, tiga bintang, soal yang mengikuti kemampuan.

## 2. Cerita: "Nada yang Hilang"

Laut di depan STEM City mendadak sunyi. Bintik, anak paus bungkuk, terpisah dari induknya. Ia memanggil, tetapi
suaranya kalah oleh **Dengung** misterius dari palung. Setiap misi mengembalikan satu nada panggilan. Di palung,
pemain menemukan sumbernya: pompa tambang tua yang lupa dimatikan. Dengung diredam dengan gelombang lawan,
nada dimainkan, dan induk Bintik datang.

Polusi bunyi di laut adalah masalah nyata yang jarang dikenal anak, dan penyelesaiannya murni sains.

## 3. Delapan misi, delapan cara bermain

| # | Misi | STEM | Mekanik | Kunci |
|---|---|---|---|---|
| 1 | Kenapa Aku Mengapung? | Gaya apung | Pemain benar-benar tidak bisa menyelam sampai pemberatnya pas | 84 − 78 = **6 kg** |
| 2 | Cahaya yang Dicuri Laut | Penyerapan cahaya | Papan warna memudar sungguhan menurut kedalaman | Merah, jingga, kuning, hijau, biru |
| 3 | Jaring Hantu | Ekologi, pembelajaran mesin | Melepas penyu, melatih mata Zetta | Petunjuk **berdenyut** = 8 dari 8 |
| 4 | Rumah yang Memucat | Biologi, pH, variabel | Laboratorium karang, lalu menanam | 26–28 °C, cahaya 50–70 %, pH 8,1–8,3 |
| 5 | Pari-1 Turun Lagi | Tekanan | Menebalkan lambung, menyetir lewat cincin | 30 m = **4 atm**; lambung **5 cm** |
| 6 | Kota di Dalam Gelembung | Laju, pipa, roda gigi | Pasok udara, putar pipa, pilih gigi | 240 : 40 = **6 tabung**; gigi **30** |
| 7 | Melihat dengan Telinga | Gema, koordinat | Sonar di tempat gelap, tiga lingkaran | **300 m**; titik **(6, 5)** |
| 8 | Nada yang Hilang | Interferensi gelombang | Gelombang lawan, lalu memainkan nada | 3 Hz, kuat 8, geser **240°** |

Di sela tujuan, Zetta menyodorkan teka-teki laut yang tidak menghentikan permainan. Jawaban benar menambah energi dan udara.

## 4. Peran AI (JEV)

JEV **mengambil keputusan, tidak menulis teks**. Diuji langsung 25 Desember 2026:

| Uji | Hasil |
|---|---|
| Semua perintah + warna + benda + ukuran + bahaya, satu panggilan | ±1,3 detik; 14 dari 16 kalimat anak tepat |
| Memilih dari sekitar 100 kartu ilmu | ±1,6 detik; "kupingku sakit kalo nyelem" → tekanan air (99) |
| Menilai penjelasan anak (`score`) | "kena sabun" 0,01; "alganya pergi" 1,99 |
| Padanan jawaban | "oktopus" = gurita (97); "cumi" ditolak (88) |

Akibatnya pada rancangan:

1. **Fakta tidak pernah dibuat AI.** Isi 103 kartu ilmu ditulis di dalam game. JEV hanya memilih kartunya. Di luar kartu, Zetta mengaku belum tahu.
2. **Perintah tersusun dari pilihan.** "Bikin istana ungu gede" menjadi benda + warna + ukuran + jumlah.
3. `needs_review = true` → Zetta bertanya balik dengan tombol, tidak menebak.
4. Penjelasan anak dinilai skala, dan penilaian yang ragu dianggap **belum tentu salah**.
5. HTTP 502 dicoba sekali lagi. HTTP 429 membuat JEV istirahat 60 detik; kata kunci lokal menggantikan sementara, dan layar mengatakannya.

### Dua pilihan di awal

Berkas terbaru `STEM-City-OCEAN-v2.html`: **tanpa AI adalah bawaan**, dan mode AI JEV dibuka dengan kode akses. `index.html` adalah versi pertama.

| | Dengan AI | Tanpa AI |
|---|---|---|
| Bicara dengan Zetta | Kalimat bebas, ketik atau suara | Menu Zetta: tombol kemampuan |
| Warga dan hewan | Tanya apa saja | Pilih pertanyaan |
| Teka-teki | Jawab dengan kata sendiri atau pilihan | Pilihan ganda |
| Penjelasan ilmiah | Tulis sendiri, dinilai | Pilih penjelasan terbaik |
| Internet | Perlu | Tidak ada permintaan jaringan sama sekali |

Keduanya bisa menamatkan semua misi, dan bisa ditukar di Pengaturan. Menyalakan AI selalu meminta kode; mematikannya mencabut izin.

Kode akses adalah **pagar untuk anak, bukan pengaman**. Yang tersimpan di berkas hanya sidiknya, tetapi pemeriksaannya terjadi di peramban, jadi orang yang paham pemrograman bisa melewatinya. Pengaman sungguhan harus dipasang di server JEV (token).

## 5. Keselamatan anak

- Tanpa kekerasan dan tanpa kalah. Udara habis → Zetta membungkus pemain dengan gelembung dan membawanya naik.
- Nomor telepon dan email disamarkan sebelum teks dikirim. Nama anak tidak pernah diminta.
- Cerita tentang bahaya nyata → Zetta mengarahkan ke orang dewasa, SAPA 129, dan 112.
- Hewan liar tidak disentuh sembarangan; kartu makhluk mengingatkannya.

## 6. Ketepatan sains, dan yang disederhanakan

- Tekanan ditampilkan dengan aturan 1 atm + 1 atm tiap 10 m.
- Cahaya benar-benar diserap per warna: merah hilang lebih dulu. Senter mengembalikan warna aslinya.
- **Disederhanakan:** di bawah 40 m, laut dipadatkan sepuluh kali supaya zona senja bisa dicapai. Panggilan paus diubah menjadi nada gamelan. Baju selam pemain adalah teknologi masa depan; penyelam rekreasi nyata umumnya dibatasi 40 m.

## 7. Teknik

Satu file HTML, tanpa unduhan (three.js dan huruf tertanam). Semua model dan suara dibuat kode. Kemajuan disimpan di `localStorage` kunci `stemcity3-ocean-v2` (versi pertama: `stemcity3-ocean`).
`npm install`, lalu `npm run build`. Uji: `npm test`.

## 8. Yang diuji, dan yang belum

`npm test` menjalankan pemain otomatis di Chromium dengan waktu game yang dipercepat. Ia menyetir, menekan tombol, dan menjawab teka-teki lewat antarmuka yang sama dengan pemain:

- kedelapan misi dari layar pembuka sampai penutup dalam satu permainan, tanpa AI, dengan internet diputus;
- semua pilihan di Menu Zetta dan pertanyaan warga di mode tanpa AI;
- kode akses: kosong, salah, dan simpanan yang diubah tangan ditolak (kode benar diuji bila `KODE_AI` diberikan);
- 35 kemampuan Zetta;
- mode AI dengan JEV tiruan: yakin, ragu, gagal, dan HTTP 429, serta penyamaran email dan nomor telepon;
- layar sentuh mendatar, simpan dan muat ulang, serta `localStorage` yang diblokir.

Layanan JEV asli dicoba terpisah dengan belasan kalimat, percakapan dengan warga, dan penilaian penjelasan.

**Belum diuji:** ponsel dan kartu grafis sungguhan (kelancaran), masukan mikrofon, suara Zetta di tiap perangkat, dan anak-anak sebagai pemain.
