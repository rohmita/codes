# STEM City 6: MICROWORLD — analisis dan rancangan

Pengembang: @mtamim

## 1. Apa yang harus berbeda dari seri 5

| | Seri 5: Outer Space | Seri 6: Microworld |
|---|---|---|
| Hukum inti | Gravitasi berbeda di tiap dunia | **Ukuran** mengubah cara bergerak |
| Cara berpindah | Terbang antarplanet | Mengecil atau membesar di tempat (tombol 1, 2, 3) |
| Rasa gerak | Lompat tinggi, melayang | Berjalan di air → berenang di air kental → mengapung di antara atom |
| Perkakas khas | Peta tata surya, radar | **Penggaris skala** logaritmik, diafragma mikroskop |
| Indikator | Cahaya matahari | **Kesehatan kebun**, dan seluruh kebun benar-benar menegak dan menghijau |
| Koleksi | Benda langit | 24 makhluk mikro (berpotret 3D) dan 8 molekul rakitan |
| Tenaga Zetta | Cahaya Matahari | Gula, sumber tenaga makhluk hidup |
| Bahasa rupa | Ungu malam, kartu putih | Kaca preparat dan dua zat pewarna mikroskop: ungu hematoksilin, merah muda eosin |

Yang dipertahankan: Raka, Dina, Zetta, Lexend, satu file HTML, tidak ada kalah, bagian "Yang disederhanakan".

## 2. Hukum inti sebagai mekanik, bukan sekadar teks

| Skala | Tubuh | Yang dirasakan pemain | Ilmunya |
|---|---|---|---|
| Semut | 5 mm | Berjalan di air dengan lekuk di bawah kaki; tetesan sebesar bola yang bisa didorong dan menyatu; jatuh dari jendela mendarat pelan; sabun membuat tenggelam | Tegangan permukaan; luas banding massa |
| Sel | 0,01 mm | Berhenti seketika saat tombol dilepas; tubuh dan butiran bergetar; kapsul bergerak dengan ekor ulir | Bilangan Reynolds kecil; gerak Brown |
| Atom | 0,3 nm | Meluncur terus; ditarik dari jauh, ditolak saat terlalu dekat; ikatan terbentuk pada jarak yang pas | Gaya antaratom; valensi |

Perintah Zetta "panaskan" dan "dinginkan" mengubah kecepatan getaran di skala sel dan atom. Itu ilmu sungguhan: suhu adalah gerak partikel.

## 3. Cerita

Kebun kota layu. Semua alat ukur berkata sehat, karena penyebabnya terlalu kecil untuk dilihat. Petunjuk disebar dari besar ke kecil lalu kembali ke besar:

daun layu → air kolam sepi di satu sisi → sel kekurangan air → kloroplas pucat, kurang nitrogen → nitrogen di udara terkunci ikatan rangkap tiga → hanya mikroba tertentu bisa membukanya → mikroba itu hampir habis → racun hama yang disemprotkan berulang kali.

Tidak ada penjahat. Pak Darma menyemprot karena khawatir. Mikroba diperlihatkan sebagai pekerja kebun, dan dapur Nenek Sari (tempe, tape) menanam gagasan itu sejak misi pertama.

## 4. Delapan misi

| # | Misi | Ilmu | Skala, tempat |
|---|---|---|---|
| 1 | Kulit Air | Tegangan permukaan | Semut, dapur |
| 2 | Penggaris Raksasa | Perbesaran, skala, jatuh perlahan | Semut, kebun |
| 3 | Kota dalam Setetes | Kehidupan air, jaring makanan | Sel, tetes air |
| 4 | Pabrik Bernama Sel | Bagian sel | Sel, daun |
| 5 | Dapur Cahaya | Fotosintesis, faktor pembatas | Sel, daun |
| 6 | Dua Sahabat Hidrogen | Molekul, ikatan, penyetaraan | Atom |
| 7 | Satu Menjadi Dua | Bilangan berlipat dua | Sel, tanah |
| 8 | Tanah yang Bernapas | Memulihkan ekosistem | Sel dan semut |

## 5. AI JEV

JEV memilih, menilai ya/tidak, dan memberi skala. JEV tidak menulis teks. Jadi JEV dipakai untuk empat hal:

1. **Menebak niat** kalimat bebas anak → salah satu perintah Zetta beserta warna, benda, tempatnya.
2. **Memilih kartu ilmu** yang cocok dengan pertanyaan.
3. **Menilai penjelasan anak** seusai misi (skala 0 sampai 3). Ini baru di seri 6.
4. **Memilih jawaban tokoh** saat anak mengetik bebas kepada tokoh.

Aturan: keyakinan rendah atau `needs_review` → Zetta bertanya balik, tidak menebak. Perintah yang menghapus selalu minta persetujuan. HTTP 502 dicoba sekali lagi. Galat apa pun → otomatis memakai kata kunci lokal.

**Tanpa AI (bawaan):** tidak ada satu pun permintaan jaringan. Semua perintah, kartu, dan misi berjalan dengan menu dan kata kunci. Penjelasan seusai misi menjadi pilihan ganda.

Kode akses disimpan sebagai hash. Ini pagar untuk kelas, bukan pengaman sungguhan: alamat JEV tetap terlihat di dalam berkas.

## 6. Tema angkasa

Brief menyebut teka-teki angkasa, sedangkan seri ini dunia mikro. Keduanya disambungkan: atom tubuh kita dibuat di dalam bintang, beruang air pernah selamat di ruang hampa, air membentuk bola di stasiun antariksa, tanaman butuh mikroba di Mars.
