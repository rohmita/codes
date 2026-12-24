# Analisis "Rimba Sirkuit"

Ditulis sebelum coding. Pembuat gim: @mtamim.

## 1. Profil siswa

| Hal | SMP (13–15 tahun) | SMA (16–18 tahun) |
|---|---|---|
| Bekal awal | Pernah dengar "nyala/mati", belum tentu kenal gerbang logika | Sudah kenal logika matematika (dan, atau, negasi); sebagian kenal biner |
| Kebutuhan | Umpan balik cepat, kalimat pendek, satu konsep baru per misi | Tantangan hemat komponen, NAND/NOR, memori, clock |
| Hambatan khas | Mengira "atau" berarti "salah satu saja"; bingung arah gerbang; kabel tak sengaja bersentuhan | Terbiasa rumus di kertas, belum terbiasa jeda waktu dan umpan balik |
| Perangkat | Ponsel milik sendiri (layar 360–430 px), laptop sekolah dengan grafis pas-pasan | Sama |
| Waktu | Satu jam pelajaran 40–45 menit | Sama |

Akibatnya untuk desain:

- Ada **mode meja rakit** (tampak atas). Merakit di sudut pandang orang pertama terlalu sulit di ponsel, jadi orang pertama dipakai untuk menjelajah, tampak atas untuk merakit.
- Satu misi harus selesai dalam 3–8 menit, dan progres tersimpan otomatis supaya bisa dilanjutkan di pertemuan berikutnya.
- Bisa teleport ke misi, supaya waktu kelas tidak habis untuk berjalan.
- Salah tidak dihukum: tidak ada nyawa, skor minus, atau batas waktu.

## 2. Peta misi ke materi

| # | Misi | Masukan → keluaran | Perilaku yang diuji | Materi | Contoh dunia nyata |
|---|---|---|---|---|---|
| 1 | Pos jaga | Saklar S → Lampu L | L = S | Sirkuit, sinyal 0/1, masukan dan keluaran | Saklar lampu kamar |
| 2 | Gerbang sungai | Tuas A, B → Gerbang G | G = A ∧ B | AND, tabel kebenaran | Mesin press yang butuh dua tombol ditekan |
| 3 | Alarm kebun | Pelat A, B → Alarm | Alarm = A ∨ B | OR; beda "atau" logika dan "atau" sehari-hari | Bel pintu depan dan belakang |
| 4 | Lampu jalan | Sensor cahaya C → Lampu | L = ¬C | NOT, sensor | Lampu jalan otomatis |
| 5 | Lampu tangga | Saklar A, B → Lampu | L = A ⊕ B | XOR, menyusun gerbang | Saklar tukar di tangga |
| 6 | Pompa banjir | Sensor air W, saklar perbaikan M → Pompa | P = W ∧ ¬M | Gabungan gerbang, syarat pengaman | Pompa dengan kunci perawatan |
| 7 | Pabrik pemilah | Sensor bulat, sensor merah, tombol mulai → Ban, Lengan | Semua buah matang masuk peti, lainnya lewat | Algoritma: urutan, percabangan, jeda waktu; debugging per langkah | Mesin sortir di pabrik |
| 8 | Penjumlah biner | A1 A0, B1 B0 → S2 S1 S0 | S = A + B (16 kombinasi) | Biner, simpanan (carry), half/full adder | Inti unit hitung prosesor |

Side quest:

| Side quest | Materi | Jenjang |
|---|---|---|
| Radio stasiun | Nilai tempat biner 8-4-2-1 | Semua |
| Lampu rumah pohon | Menggabung NOT dan AND | Semua |
| Bengkel rusak | Debugging: cari kesalahan pada sirkuit jadi | Semua |
| Jembatan ingatan | Memori (flip-flop), keadaan | SMA |
| Suar kedip | Clock | SMA |
| Serba NAND | NAND sebagai gerbang universal | SMA |

## 3. Aturan simulasi sirkuit

Aturan ini dipakai sama persis oleh permainan dan uji otomatis (`src/logic/`, tanpa kode tampilan).

**Papan.** Komponen diletakkan pada kisi. Sambungan hanya ke empat tetangga mendatar pada ketinggian yang sama.

**Kabel.** Kabel yang bersebelahan menyatu menjadi satu jalur. **Kabel silang** melewatkan jalur utara–selatan dan timur–barat tanpa menyatukannya. Ini komponen tambahan di luar daftar permintaan, karena penjumlah 2 bit tidak bisa dirakit pada kisi datar tanpanya.

**Arah.** Gerbang punya satu sisi keluaran (depan, bertanda panah). Tiga sisi lain adalah masukan. NOT dan penunda hanya membaca sisi belakang.

**Kaki kosong bernilai 0.** AND dengan satu kaki tersambung selalu 0. Bila tiga sisi tersambung, AND/OR bekerja atas tiga masukan dan XOR bernilai 1 bila jumlah masukan 1 ganjil.

**Satu jalur, satu keluaran.** Dua sumber atau dua keluaran gerbang tidak boleh berbagi jalur atau menempel pada satu perangkat. Bila terjadi, jalur bernilai 0 dan ditandai **bentrok**. Alasannya: di elektronika nyata itu korsleting, dan tanpa aturan ini misi OR bisa diselesaikan hanya dengan menyatukan dua kabel.

**Waktu.** Simulasi berjalan per langkah (tick). Sinyal di kabel merambat seketika; setiap gerbang butuh 1 langkah; penunda butuh 1–12 langkah. Semua gerbang dihitung dari nilai langkah sebelumnya lalu diperbarui serentak. Karena tidak ada rekursi, sirkuit melingkar tidak bisa membuat gim macet: ia hanya berosilasi, dan itu dideteksi.

**Penilaian berdasarkan perilaku.**

- Kombinasional (misi 1–6, 8): setiap kombinasi masukan diuji dari keadaan kosong, lalu diuji lagi berurutan naik dan turun tanpa dikosongkan, supaya sirkuit yang "mengingat" tidak lolos secara kebetulan. Keluaran harus stabil.
- Pemilah buah (misi 7): beberapa deretan buah dengan jarak berbeda dijalankan; yang dinilai tempat akhir tiap benda.
- Berurutan (memori): rangkaian langkah masukan, diawali reset.
- Berkedip (clock): keluaran harus berubah berulang saat diaktifkan dan diam saat dimatikan.

Susunan komponen tidak pernah diperiksa.

**Bintang.** ★ perilaku benar. ★ tambahan bila jumlah gerbang tidak melebihi target. ★ tambahan bila jumlah blok terpasang tidak melebihi target. Target diambil dari solusi rujukan yang diuji otomatis.

## 4. Risiko teknis

| Risiko | Dampak | Penanganan |
|---|---|---|
| Ponsel murah dan laptop lama | Patah-patah | Gambar hanya sisi balok yang terlihat, dunia dibagi potongan; mode ringan mematikan bayangan dan menurunkan resolusi |
| Berkas dibuka langsung (`file://`) | Modul ES dan `fetch` diblokir | Semua dibundel menjadi satu skrip klasik di dalam HTML; tanpa berkas luar |
| `localStorage` diblokir peramban tertentu | Progres hilang | Ditangkap dengan aman, pemain diberi tahu |
| Papan klip diblokir pada `file://` | Rapor gagal disalin | Cara cadangan: teks rapor ditampilkan dan bisa dipilih manual |
| Sirkuit melingkar | Gim macet | Langkah serentak, batas langkah saat menguji |
| Kartu soal menutupi sirkuit di ponsel | Tidak bisa merakit | Tata letak kisi: kanvas 3D dan panel tidak pernah bertumpuk |
| Kontrol sentuh meleset | Frustrasi | Merakit di tampak atas dengan petak besar, ada urungkan |
| Audio diblokir sebelum ada sentuhan | Sunyi atau galat | Audio baru dibuat setelah interaksi pertama |
| Kebocoran memori saat membangun ulang tampilan | Melambat | Geometri dan material dipakai bersama |
| Tidak ada GPU di mesin uji | Kinerja nyata tidak terukur | Dilaporkan apa adanya sebagai belum diuji |

## 5. Cakupan versi pertama

**Masuk:** dunia 64×64×16 (hutan, sungai, bukit, rumah pohon, stasiun); jalan, lompat, pasang, cabut, putar; siang-malam; minimap; penanda misi; 8 misi; 6 side quest; semua komponen yang diminta ditambah kabel silang; mode inspeksi; tabel kebenaran; jeda dan langkah tunggal; petunjuk tiga tingkat; urungkan dan reset; pembahasan; mode bebas; rapor; mode guru (buka semua misi); keyboard+mouse dan sentuh; mode ringan; musik dan efek prosedural; simpan otomatis.

**Tidak masuk:** multipemain, akun atau server, editor misi untuk guru, bahasa selain Indonesia, gamepad, pembaca layar untuk dunia 3D, sambungan sirkuit vertikal (antar ketinggian), pengiriman rapor otomatis.

**Batas yang perlu diketahui guru:** progres dan rapor disimpan di peramban siswa. Siswa yang paham teknis bisa mengubahnya, jadi rapor adalah alat bantu belajar, bukan alat ujian.

## 6. Arah tampilan

- Dunia bergaya diorama cat lembut bertekstur halus, bukan piksel. Tokoh: teknisi muda bercaping dan robot **Kunang** berperut lentera.
- Warna antarmuka: hijau kaca pucat `#E7EFEA` (panel), tinta rimba `#0F2E2A`, hijau daun `#1F6F5C`, sinyal `#F2A900` (nilai 1), kelabu batu `#7C8B86` (nilai 0), kembang sepatu `#D9483B` (salah).
- Huruf: Chakra Petch untuk judul dan angka, Atkinson Hyperlegible untuk bacaan.
- Tata letak laptop: bilah atas, dunia 3D di kiri dengan baris komponen di bawahnya, panel misi di kanan. Ponsel tegak: dunia di atas, komponen, lalu panel yang bisa diciutkan.
- Unsur khas: tabel kebenaran seperti papan lampu indikator, pulsa cahaya yang mengalir di kabel, dan stasiun yang menyala sedikit demi sedikit.
