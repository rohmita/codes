# STEM City 4: Jungle. Analisis dan rancangan

Pengembang: @mtamim. Dokumen ini ditulis sebelum gimnya dibuat, dan menjadi acuan isi gim.

## 1. Apa yang harus berbeda

Berkas Seri 1 tidak tersedia saat merancang; yang tersedia hanya buku panduan Seri 2. Maka Seri 4 dibuat berbeda dari pola yang terlihat di sana.

| Unsur | Seri 2, Pulau Langit | Seri 4, Jungle |
|---|---|---|
| Dunia | Kota melingkar dengan jalan | Lembah hutan, gunung 160 m, sungai, gua, rawa, teluk |
| Tanda kemajuan | Tinggi pulau yang melayang | **Suara dan warna rimba.** Rimba awalnya bisu dan pucat. Tiap misi mengembalikan satu suara |
| Bidang utama | Fisika | Biologi dan ekosistem, dibantu matematika dan fisika |
| Cara belajar | Alat di setiap tempat | **Kerja lapangan**: menjaring, mengukur, mencari jejak, mendaki, memotret satwa |
| Kekuatan Zetta | Efek yang menyenangkan | Efek yang **berarti secara ekologi**: hujan memanggil katak, malam memanggil kunang-kunang |
| Kendaraan | Mobil, motor, kapsul | Kendaraan biomimikri: kumbang, berang-berang, capung, daun, gajah robot |
| Akhir | Memperbaiki perintah AI | Zetta kehabisan daya, pemain bekerja **tanpa** bantuannya |

Tetap sama supaya terasa satu seri: Raka, Dina, Zetta, panah penunjuk, tiga bintang, jurnal, kasus terbuka.

## 2. Gagasan inti

> Rimba itu satu jaringan. Kalau satu bagian diam, yang lain ikut diam.

Tujuh misi pertama masing-masing memperbaiki satu **hubungan**, bukan satu benda. Misi kedelapan menyatukan semuanya.

## 3. Cerita

Di utara STEM City ada Rimba Nadi. Suatu pagi rimba itu bisu: tidak ada katak, burung, atau jangkrik. Warnanya memudar. Tujuh Menara Jamur, yang meneruskan sinyal jaringan akar, padam. Raka atau Dina datang bersama Zetta untuk mencari tahu hubungan mana yang putus. Tidak ada penjahat; penyebabnya selalu bisa ditemukan dengan bukti.

## 4. Delapan misi

| # | Misi | Kerja lapangan | Konsep | Suara yang kembali |
|---|---|---|---|---|
| 1 | Detektif Air | Menjaring di 3 titik sungai, kunci dikotomi, rata-rata | Bioindikator | Air dan berang-berang |
| 2 | Dapur Daun | Ruang uji daun, menolong anakan pohon | Fotosintesis, faktor pembatas | Rangkong |
| 3 | Kurir Serbuk | Menjadi drone lebah | Penyerbukan, mutualisme | Lebah dan serangga |
| 4 | Gema di Gua | Mencari anak kelelawar dalam gelap dengan denyut suara | Ekolokasi, s = v x t : 2 | Kelelawar |
| 5 | Tamu Tengah Malam | Empat jejak, mencoret tersangka | Penalaran dari bukti, adaptasi | Harimau dan malam |
| 6 | Lereng Luruh | Uji adil, menanam 12 bibit | Erosi, akar, variabel | Katak dan hujan |
| 7 | Tangga Iklim | Tiga termometer di gunung, mencari ketinggian | Suhu turun 0,6 derajat tiap 100 m | Elang |
| 8 | Nadi Rimba | Tanpa Zetta: menyambung jaringan akar | Saling ketergantungan | Semua |

Setiap misi memakai urutan yang sama: **duga, coba, amati, jelaskan**. Tiga bintang: selesai, hemat percobaan, penjelasan lengkap. Salah tidak mengurangi apa pun.

## 5. Zetta dan JEV

JEV memilih, tidak mengarang. Maka semua isi pelajaran ditulis tangan, dan JEV dipakai untuk memahami:

1. Maksud kalimat bebas: kemampuan mana, kartu ilmu mana, atau bukan keduanya.
2. Tanda bahaya pada cerita anak.
3. Menilai penjelasan anak per gagasan.
4. Menilai ide untuk kasus terbuka.
5. Memilih tanggapan tokoh yang paling cocok.

Satu kalimat = satu panggilan berisi beberapa pertanyaan, supaya hemat kuota (60 per menit).

**Tanpa AI adalah bawaan.** Pada mode ini gim tidak mengirim apa pun ke internet. Pengurai kata kunci lokal menangani semua kemampuan, dan penjelasan bisa disusun dari kartu gagasan. Pada mode AI, jika JEV gagal atau ragu, permainan kembali ke jalur lokal yang sama. Jadi jalur lokal selalu diuji.

Kode pass hanya pembatas ringan di sisi peramban, bukan pengaman; gerbang JEV sendiri terbuka.

## 6. Teknis

- Satu berkas `index.html`, tanpa internet, three.js dan huruf disematkan.
- Medan 800 x 800 m dari satu peta ketinggian; tanaman memakai instancing; rumput dihitung di GPU.
- Warna rimba memakai satu "peta kehidupan" 128 x 128 yang dibaca semua bahan.
- Suara dibuat dari WebAudio, tanpa berkas suara.
- Simpanan di `localStorage`, dengan cadangan unduh dan muat. Jika penyimpanan diblokir, gim tetap jalan.

## 7. Keamanan anak

Tidak ada senjata atau satwa yang diburu. Satwa difoto dari jarak aman. Email, tautan, dan angka panjang disaring sebelum dikirim. Cerita tentang bahaya dijawab dengan ajakan bicara kepada orang dewasa, SAPA 129, dan 112.
