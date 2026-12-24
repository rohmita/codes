# Panduan Rimba Sirkuit

Gim dunia balok 3D untuk belajar gerbang logika, tabel kebenaran, algoritma, debugging, dan biner. Dibuat oleh @mtamim.

## Memulai

1. Buka `rimba-sirkuit.html` dengan peramban (Chrome, Edge, Firefox, atau Safari). Tidak perlu internet.
2. Pilih jenjang (SMP atau SMA), isi nama dan kelas untuk rapor.
3. Di ponsel atau laptop lama, centang **Grafis ringan**.
4. Tekan **Mulai**. Kamu tiba di depan meja rakit Misi 1.

## Ceritanya

Badai mematikan stasiun riset di hutan hujan. Kamu teknisi muda yang baru datang, ditemani robot kecil **Kunang**. Setiap misi yang selesai menyalakan satu lentera di gedung stasiun.

## Dua cara melihat

| Jelajah | Meja rakit |
|---|---|
| Sudut pandang orang pertama | Tampak dari atas |
| Berjalan, melompat, memasang balok | Merakit sirkuit dengan nyaman |
| Minimap dan penunjuk arah misi | Seluruh meja selalu terlihat |

Ganti dengan tombol **Meja rakit / Jelajah** (tombol V).

## Kendali

### Keyboard dan mouse

| Aksi | Tombol |
|---|---|
| Jalan | W A S D atau panah (di meja rakit: menggeser pandangan) |
| Lari | Shift |
| Lompat | Spasi |
| Melihat | Klik layar lalu gerakkan mouse, atau seret |
| Pasang / pakai alat terpilih | Klik kiri |
| Cabut | Klik kanan atau Q |
| Putar | R |
| Pakai (saklar, pelat, sensor, penunda) | E |
| Pilih komponen | 1 sampai 9, atau roda mouse saat jelajah |
| Perbesar meja | Roda mouse |
| Urungkan | Z |
| Inspeksi | I |
| Jeda / satu langkah | P / titik (.) |
| Uji sirkuit | T |
| Petunjuk | H |
| Peta | M |

### Layar sentuh

- Tuas kiri bawah untuk berjalan, seret layar untuk melihat, tombol kanan bawah untuk Pasang, Cabut, Putar, Pakai, dan Lompat.
- Di meja rakit: pilih alat di bilah (Pasang, Cabut, Putar, Pakai), lalu ketuk petak.
- Dengan **Kabel** terpilih, **seret satu jari** untuk menggelar kabel.
- **Dua jari** untuk memperbesar dan menggeser.

## Aturan sirkuit

1. **Kabel** menyala (kuning bergerak) saat membawa sinyal 1. Kabel yang bersebelahan otomatis menyatu.
2. **Kabel silang** membuat dua jalur menyilang tanpa tersambung.
3. **Gerbang** mengeluarkan sinyal dari sisi bertanda **panah**. Tiga sisi lainnya masukan. NOT, Penunda, dan Clock hanya membaca sisi belakang.
4. **Kaki yang tidak tersambung bernilai 0.**
5. **Dua keluaran tidak boleh berbagi satu kabel.** Jalur menjadi merah (bentrok). Untuk menggabungkan dua sinyal, pakai OR.
6. Sinyal butuh **satu langkah** untuk melewati tiap gerbang.

## Komponen

| Komponen | Fungsi |
|---|---|
| Sumber daya | Selalu 1 |
| Saklar | 0 atau 1, posisinya bertahan |
| Pelat injak | 1 selama diinjak. Di meja rakit, Kunang bisa duduk di atasnya |
| Sensor cahaya | 1 saat siang |
| Sensor air | 1 saat air tinggi |
| AND | 1 bila semua masukan 1 |
| OR | 1 bila minimal satu masukan 1 |
| NOT | Membalik masukan |
| XOR | 1 bila jumlah masukan bernilai 1 ganjil |
| Penunda | Meneruskan sinyal setelah 1 sampai 12 langkah (tekan Pakai untuk menambah) |
| Lampu, Pintu, Pompa, Jembatan, Ban berjalan | Bekerja saat menerima 1 |
| NAND, NOR (SMA) | Kebalikan AND dan OR |
| Clock (SMA) | Berdenyut 0 dan 1. Sisi belakang opsional sebagai pengaktif |
| Memori (SMA) | Mode SR: sisi kiri = set, kanan = reset (dilihat ke arah panah). Mode D: belakang = data, samping = clock |

## Alat belajar

- **Tabel kebenaran.** Kolom *target* adalah yang diminta, kolom *kamu* adalah hasil sirkuitmu. Baris yang sedang terjadi di dunia disorot. Ketuk baris untuk memasang kondisinya, lalu **Lepas** bila selesai.
- **Uji sirkuit.** Semua kombinasi masukan dicoba langsung di dunia. Semua rancangan yang perilakunya benar diterima.
- **Inspeksi.** Menampilkan nilai 0/1 di tiap komponen dan kotak kecil di kaki masukan gerbang. Tanda **!** berarti bentrok.
- **Jeda dan 1 langkah.** Untuk melihat sinyal merambat. Komponen yang baru berubah dilingkari biru.
- **Petunjuk** tiga tingkat: ide, arah, lalu contoh sebagian (bayangan biru di meja).
- **Urungkan** dan **Reset meja**. Tidak ada hukuman untuk salah.

## Misi

| # | Misi | Yang dipelajari |
|---|---|---|
| 1 | Nyalakan pos jaga | Sirkuit dasar |
| 2 | Gerbang sungai | AND |
| 3 | Alarm kebun | OR |
| 4 | Lampu jalan | NOT |
| 5 | Lampu tangga | XOR |
| 6 | Pompa banjir | Gabungan gerbang |
| 7 | Pabrik pemilah buah | Sensor, percabangan, urutan, waktu |
| 8 | Penjumlah biner 2 bit | Biner dan carry |

Side quest: **Radio stasiun** (biner), **Lampu rumah pohon**, **Bengkel rusak** (debugging), dan untuk SMA **Jembatan ingatan** (memori), **Suar kedip** (clock), **Serba NAND**. Side quest terbuka setelah Misi 2.

### Bintang

- ★ perilaku benar
- ★ tambahan bila gerbang tidak melebihi target
- ★ tambahan bila blok terpasang tidak melebihi target

Nilai terbaik yang disimpan.

## Mode bebas

Terbuka setelah Misi 3: **Menu → Mode bebas**. Semua komponen bisa dipasang di mana saja di atas balok padat (Jembatan juga bisa di atas air), ditambah balok bangunan. Sambungan hanya terjadi pada ketinggian yang sama.

## Untuk guru

- **Mode guru** (Menu) membuka semua misi dan side quest tanpa urutan. Pemakaiannya tercatat di rapor.
- **Rapor** (Menu → Rapor → Salin rapor) berisi nama, kelas, bintang tiap misi, jumlah uji, tingkat petunjuk yang dibuka, dan jumlah komponen. Tempelkan ke formulir, obrolan kelas, atau lembar kerja.
- Rapor disimpan di peramban siswa dan bisa diubah oleh yang paham teknis. Pakai sebagai bahan diskusi, bukan alat ujian.
- Di komputer bersama, gunakan **Menu → Hapus progres** setelah siswa selesai menyalin rapor.

### Saran pemakaian di kelas (2 pertemuan @40 menit)

| Pertemuan | Kegiatan |
|---|---|
| 1 | Misi 1–4. Diskusikan: apa beda "atau" sehari-hari dengan OR? |
| 2 | Misi 5–6, lalu pilih Misi 7 (algoritma) atau Misi 8 (biner) |
| Pengayaan | Side quest, mode bebas, tantangan 3 bintang |
