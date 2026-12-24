# ANALISIS — Nusa Balok

Pembuat: @mtamim. Dokumen ini ditulis sebelum pengodean sebagai acuan rancangan.
Angka yang berubah saat implementasi diperbarui di sini agar tetap cocok dengan kode.

## 1. Profil siswa

| Hal | Perkiraan | Akibat rancangan |
|---|---|---|
| Usia | 12–18 tahun (SMP/SMA) | Bahasa lugas, satuan SI asli (kg/m³, °C, W), hitungan sederhana |
| Perangkat | Ponsel Android kelas menengah, laptop sekolah | Satu berkas HTML offline, mode ringan, kontrol sentuh |
| Pengalaman | Sebagian besar pernah bermain game balok | Kontrol mengikuti kebiasaan umum, tetapi aturan dunia berbeda |
| Waktu | Satu sesi pelajaran 2×40 menit, sering terputus | Simpan otomatis, misi pendek (5–15 menit), mode buka semua misi untuk guru |
| Miskonsepsi umum | "Benda berat pasti tenggelam", "batu kuat jadi bisa membentang jauh", "ubah banyak hal sekaligus biar cepat", "alat listrik dayanya tak terbatas" | Tiap miskonsepsi dibuat bisa diuji dan dibantah oleh dunia |

## 2. Peta misi ke materi

| Misi | Tantangan | Konsep | Bukti belajar di dalam dunia |
|---|---|---|---|
| 1 Alat pertama | Membuat kapak-beliung | Sifat bahan: kekerasan | Uji gores: tebak, gores, lihat mana yang tergores. Mata alat hanya memotong bahan yang tidak lebih keras darinya |
| 2 Rakit 1.500 kg | Mengangkut peti | Massa jenis, gaya apung (Archimedes) | Rakit tenggelam atau terapung sesuai massa total dan volume air yang dipindahkan |
| 3 Jembatan 12 m | Menyeberangi ngarai, batu sesedikit mungkin | Kekuatan struktur, batas gantung, tiang | Balok yang melewati batas gantung runtuh; tiang ringan di dalam air terangkat |
| 4 Kaca dan logam | Meja percobaan | Perubahan zat, metode ilmiah, variabel terkontrol | Resep baru sah setelah ada dua percobaan yang berbeda tepat satu variabel |
| 5 Air ke sawah | Pompa dan pembangkit | Energi, daya, head, efisiensi, kebutuhan tumbuhan | Debit pompa = daya × η / (ρ·g·H); padi tumbuh hanya bila air dan cahaya cukup |
| 6 Mercusuar | Lampu saat malam DAN ada kapal | Logika (DAN, ATAU, TIDAK) | Diuji terhadap 4 baris tabel kebenaran |
| Bonus Robot | Menambang dengan blok perintah | Algoritme: urutan, pengulangan, percabangan | Robot menjalankan program apa adanya, langkah demi langkah |

Side quest: **Garam dari laut** (penguapan), **Kebun Jali** (air dan cahaya tumbuhan),
**Harta gua** (bijih di tempat gelap), **Lampu tidur kemah** (sensor cahaya + gerbang TIDAK).

Prinsip: **konsep adalah aturan dunia**. Tidak ada gerbang pilihan ganda. Kartu tebakan
tidak mengunci apa pun; kartu itu hanya mencatat dugaan siswa untuk dibandingkan dengan hasil.

## 3. Aturan fisika dan resep, serta penyederhanaannya

### 3.1 Balok (1 balok = 1 m³)

| Balok | ρ (kg/m³) | Kekerasan | Batas gantung (balok) | Listrik | Titik leleh / nyala (°C) |
|---|---|---|---|---|---|
| Tanah | 1.300 | 1,5 | 1 | tidak | ±1.600 |
| Pasir | 1.600 | 1 (butiran lepas) | 0 (jatuh bila tak ditopang) | tidak | ±1.700 |
| Batu | 2.600 | 6 | 2 | tidak | ±1.200 |
| Kayu | 600 | 2,5 | 5 | tidak | terbakar ±300 |
| Daun | 150 | 1 | 2 | tidak | terbakar ±230 |
| Air | 1.000 | — | — | tidak* | membeku 0, mendidih 100 |
| Tanah liat | 1.750 | 2 | 1 | tidak | ±1.600 |
| Bata | 1.800 | 5 | 1 | tidak | ±1.600 |
| Kaca | 2.500 | 5,5 (getas) | 1 | tidak | ±1.000 |
| Arang | 400 | 1,5 | 1 | tidak* | terbakar ±350 |
| Bijih tembaga | 3.800 | 4 | 1 | tidak | terurai sebelum meleleh |
| Logam (tembaga) | 8.900 | 3 | 8 | ya | 1.085 |
| Kabel | 3.000 | 2 | 6 | ya | selubung ±160 |
| Lampu | 1.200 | 3 | 1 | beban | — |
| Bibit | 300 | 0,5 | 0 | tidak | terbakar |

\* disederhanakan: air asin dan arang di dunia nyata bisa menghantarkan listrik.

### 3.2 Aturan dunia

1. **Struktur.** Balok pasangan pemain harus punya jalur tumpuan. Balok yang duduk di atas
   tumpuan mewarisi jarak gantungnya; tiap sambungan ke samping atau ke bawah menambah 1.
   Jarak tidak boleh melebihi batas gantung bahan. Bila terlewati, balok runtuh dan kembali ke tas.
   *Disederhanakan:* beban, momen lentur, dan lebar balok tidak dihitung.
2. **Alam.** Balok bawaan pulau dianggap kokoh, kecuali pasir (jatuh bila bawahnya kosong) dan
   pohon (roboh bila batangnya putus). *Disederhanakan:* gua tidak bisa ambruk.
3. **Apung.** Susunan yang tidak menempel ke daratan terapung bila massanya ≤ 1.000 kg/m³ ×
   volume yang bisa dipindahkan (balok + rongga tertutup). Jika tidak, tenggelam ke dasar.
   *Disederhanakan:* rakit tidak miring atau terbalik.
4. **Tiang di air.** Balok yang lebih ringan dari air dan berada di bawah permukaan tanpa
   menempel ke daratan di sampingnya akan terangkat. *Disederhanakan:* di dunia nyata tiang
   kayu bisa dipancang atau diikat.
5. **Kekuatan geladak.** Tiap balok teratas rakit punya daya pikul (kayu 2.000 kg, arang 500 kg,
   daun 100 kg). Beban terbagi rata. *Disederhanakan.*
6. **Tumbuhan.** Bibit tumbuh bila ada air ≤ 3 balok ke samping (≤ 2 ke bawah) dan cahaya cukup (langit terbuka, lewat
   kaca, atau dekat lampu menyala). *Disederhanakan:* suhu, hara, dan CO₂ diabaikan.
7. **Air mengalir.** Air mengisi galian di samping atau bawahnya, tidak pernah naik.
   *Disederhanakan:* tanpa tekanan dan tanpa volume terbatas.
8. **Energi.** Kincir: P = η·ρ·g·Q·h dengan η = 0,5. Debit sungai 0,1 m³/s, sehingga air terjun
   (h = 3 m) ±1.470 W, jeram (1 m) ±490 W, arus tenang (0,2 m) ±98 W. Beberapa kincir di tempat
   yang sama **berbagi** daya itu. Panel surya 150 W (rata-rata siang), 0 W malam. Pompa η = 0,6;
   debit = P·η/(ρ·g·H). Sawah perlu 8 L/s. *Disederhanakan:* rugi kabel dan pipa diabaikan.
9. **Logika.** Sinyal hidup/mati pada jaringan kabel dan logam. Sensor cahaya menyala saat
   terang (dan hanya bila kena langit), sensor kapal saat ada kapal. Gerbang punya arah keluaran, mengikuti
   arah pandang saat dipasang, dan bisa diputar dengan tombol Pakai.
   *Disederhanakan:* sensor dan gerbang dianggap membawa baterai sendiri.

### 3.3 Resep (tidak diberitahukan di dalam game)

Variabel meja percobaan: **bahan**, **campuran**, **suhu** (100–1.200 °C, kelipatan 100),
**tungku** (terbuka/tertutup). Suhu > 700 °C perlu punya arang sebagai bahan bakar.

| Masukan | Syarat | Hasil | Penyederhanaan |
|---|---|---|---|
| Kayu | tertutup, ≥ 400 °C | Arang | Pirolisis; gas dan ter diabaikan |
| Kayu atau daun | terbuka, ≥ 300 °C | Abu | Sisa pembakaran; CO₂ dan uap air pergi |
| Tanah liat | ≥ 900 °C | Bata | Pembakaran keramik; lama bakar diabaikan |
| Pasir + abu | ≥ 1.100 °C | Kaca | Abu sebagai fluks menurunkan titik lebur; kapur tidak disertakan |
| Bijih + arang | ≥ 1.100 °C | Logam (tembaga) | Reduksi oleh karbon; terak diabaikan |
| Air laut | terbuka, ≥ 100 °C | Garam | Penguapan |

Pasir tanpa abu **tidak** menjadi kaca karena perlu ±1.700 °C. Bijih tanpa arang hanya menghitam.

**Aturan metode ilmiah:** sebuah hasil baru dicatat sebagai *resep terbukti* (bisa diproduksi
banyak) hanya bila Buku Ilmuwan berisi dua percobaan yang berbeda **tepat satu variabel** dan
salah satunya menghasilkan produk itu sedangkan yang lain tidak. Percobaan yang tidak
menghasilkan apa-apa tidak menghabiskan bahan; percobaan yang berhasil mengubah satu contoh
bahan menjadi satu hasil.

## 4. Risiko teknis dan penanganan

| Risiko | Penanganan |
|---|---|
| Ponsel lambat | Dunia 96×96×32 dibagi 36 chunk; hanya chunk berubah yang dibangun ulang; mode ringan (resolusi dan kabut diturunkan, tanpa AO, awan, dan gelombang) |
| Berkas harus offline | esbuild menggabungkan Three.js, font, dan kode ke satu HTML; tekstur dan musik dibuat saat berjalan |
| localStorage penuh atau diblokir | Dunia disimpan sebagai selisih dari dunia awal (kecil); semua akses dibungkus `try` dan pemain diberi tahu bila tidak bisa menyimpan |
| Pointer lock tidak tersedia | Seret untuk melihat sebagai cadangan |
| Pemain tersesat atau terjebak | Penanda misi, minimap, tombol "Pulang ke kemah", tanpa kerusakan jatuh atau tenggelam |
| Misi tak bisa diselesaikan | Uji otomatis menghitung bahan yang ada di pulau, memeriksa jalur jalan kaki, dan memainkan semua misi |
| Kartu menutupi bangunan | Panel ditambatkan di samping (atau bawah pada layar tegak) dan kanvas 3D mengecil, bukan ditimpa |
| Siswa mencoba asal | Gagal tidak menghukum; urungkan, reset area, petunjuk 3 tingkat |

## 5. Cakupan versi pertama

**Masuk:** pulau prosedural tetap (benih tetap), 15 balok + alat/mesin, 6 misi + robot bonus,
4 side quest, meja percobaan, produksi dan rakit, alat periksa, Buku Ilmuwan, rapor salin,
mode bebas (dunia terpisah) setelah misi 3, mode buka semua misi, siang-malam, minimap,
inventaris, simpan otomatis, musik dan efek suara prosedural, kontrol keyboard/mouse dan sentuh,
mode grafis ringan, uji otomatis logika dan uji main menyeluruh.

**Tidak masuk:** multipemain, pulau acak pilihan pemain, rakit yang bisa dikemudikan, narasi suara,
bahasa lain, server rapor guru, dukungan gamepad.

## 6. Keorisinalan

Tokoh pemandu **Jali** (burung jalak) dan pemain bercaping adalah rancangan sendiri. Tekstur
dilukis halus beresolusi 64×64 (bukan piksel 16×16), ikon, palet, antarmuka, dan musik bernada
pelog dibuat sendiri. Tidak ada senjata, musuh, atau nyawa.
