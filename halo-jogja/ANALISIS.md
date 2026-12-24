# Halo, Jogja! 2 — Jejak Warisan: analisis sebelum membuat

## 1. Bahan dari Bagian 1

Yang tersedia hanya deskripsi (`jogja1.txt`) dan satu tangkapan layar judul. Kode Bagian 1 tidak ada di repositori ini, jadi Bagian 2 dibangun dari nol dan menjaga kesinambungan lewat:

| Unsur Bagian 1 | Dipertahankan / dikembangkan di Bagian 2 |
|---|---|
| Raka, Bu Lastri, Pakdhe Gito | Tetap. Ditambah Sekar (mahasiswi arkeologi) sebagai "guru" di lapangan |
| Juragan Wiro kalah, Topeng Panji kembali | Cerita lanjutan: anak buah Wiro dipakai Tuan Baskara, penadah benda cagar budaya |
| Skutik, becak, andong, bus, mobil gowes | Ditambah jeep lereng Merapi dan ATV gumuk pasir |
| Ngojek, wayang tersembunyi, jajan, polisi, radio | Semua ada lagi; wayang menjadi Kartu Budaya yang membuka ensiklopedia |
| Masangin | Menjadi kegiatan sampingan di Alun-alun Kidul |
| Pilihan grafis Hemat / Tinggi / Ultra, judul Saira krem-merah-kuning | Dipakai lagi |

## 2. Tujuan pemain dan unsur edukatif

Sasaran: pemain umum dan pelajar, sesi 40–60 menit, keyboard atau layar sentuh.

Prinsip: **pengetahuan dipakai sebagai mekanik**, bukan teks yang harus dibaca dulu.

| Lokasi | Yang dipelajari | Cara mempelajarinya lewat permainan |
|---|---|---|
| Tugu, Malioboro, Kraton | Sumbu Filosofi (Warisan Dunia UNESCO 2023), Tugu Golong-Gilig | Menyusuri sumbu berurutan dengan becak |
| Taman Sari | Pesanggrahan air era Sultan HB I | Latar pengejaran dan papan informasi |
| Borobudur | Pradaksina, Kamadhatu–Rupadhatu–Arupadhatu, 72 stupa | Harus berjalan searah jarum jam di tiap tingkat |
| Prambanan | Trimurti, candi wahana, arah arca di Candi Siwa | Teka-teki menempatkan arca sesuai arah mata angin |
| Kotagede | Mataram Islam, perak; UU No. 11/2010 Cagar Budaya | Mengumpulkan bukti foto tanpa ketahuan |
| Merapi | Empat tingkat aktivitas, awan panas, jalur evakuasi, masker | Evakuasi berwaktu dengan jeep |
| Parangtritis | Gumuk pasir, arus balik (rip current) | Balapan ATV; yang terseret harus berenang sejajar pantai |

Fakta yang dipakai dicek ulang lewat pencarian web pada Desember 2026 (jumlah relief dan arca Borobudur, tinggi Candi Siwa dan letak arcanya, Sumbu Filosofi, riwayat Tugu, status Merapi). Status Merapi berubah-ubah, jadi gim menyebut bulan rujukannya dan menyuruh pemain mengecek BPPTKG. Tokoh, penjahat, dan kejadian dalam cerita adalah fiksi. Tata letak dan ukuran adalah tafsir bebas.

## 3. Mekanik "open world" yang dipakai

| Mekanik genre | Penerapan | Alasan |
|---|---|---|
| Dunia terbuka + naik/turun kendaraan | Jalan kaki, skutik, becak, mobil, jeep, ATV; kemudi di lajur kiri | Inti genre; lajur kiri sesuai Indonesia |
| Minimap berputar + peta penuh | Penanda misi, side quest, Kartu Budaya, polisi, halte | Arah mata angin juga dipakai untuk teka-teki |
| Misi utama berantai | 10 misi, mekanik tiap misi berbeda | Mencegah bosan |
| Side quest | Ngojek, foto, gamelan, batik, masangin, bersih-bersih, jajan | Jeda santai, sumber uang |
| Wanted level | Bintang 0–5, kejar-kejaran, kabur dari pandangan, ditangkap lalu denda | Ada konsekuensi; sekaligus pesan tertib |
| Ekonomi & stamina | Rupiah, jajan memulihkan tenaga | Memberi arti pada upah |
| Siklus waktu & cuaca | Pagi–senja–malam, hujan | Suasana dan variasi misi |

Yang sengaja **tidak** dipakai: senjata api dan kekerasan terhadap warga. Perkelahian hanya tangan kosong melawan penjahat cerita.

## 4. Lokasi yang jauh: perbandingan cara berpindah

| Opsi | Kelebihan | Kekurangan |
|---|---|---|
| Dunia menyatu, dikemudikan penuh | Paling imersif | Borobudur ±40 km: membosankan, berat di browser |
| Teleport saja | Cepat | Rasa jarak dan geografi hilang |
| **Bus Wisata dipersingkat, lalu teleport** | Jarak tetap terasa, ada ruang belajar, tidak mengulang | Perlu layar transisi tambahan |

Dipilih opsi ketiga:

1. Kunjungan pertama: naik Bus Wisata dari halte. Perjalanan ±12 detik menampilkan peta rute, jarak, waktu tempuh asli, dan fakta tentang tujuan. Bisa dilewati.
2. Sesudah itu: **teleport** dari peta penuh (M) kapan saja, selama tidak sedang dikejar polisi atau di tengah tantangan.
3. Tiap lokasi jauh adalah wilayah terpisah yang dibangun saat dibutuhkan, sehingga hanya satu wilayah yang digambar.

## 5. Kurva kesulitan

- Misi 1–2 mengajarkan kontrol. Pengejaran dan stealth baru muncul sesudahnya.
- Waktu dibuat longgar. Sesudah dua kali gagal, bantuan otomatis aktif (waktu +35%, pandangan penjaga lebih pendek, lawan lebih lunak).
- Gagal mengulang misi dari titik awal misi, bukan dari rumah.
- Kuis tidak pernah mengunci kemajuan. Jawaban salah menampilkan penjelasan; jawaban benar memberi bonus.
- Kemajuan tersimpan otomatis (bila browser mengizinkan).

## 6. Pilihan teknologi

| Kebutuhan | Dipilih | Alternatif dan mengapa tidak |
|---|---|---|
| 3D | three.js 0.188 | Babylon.js sama mampu tetapi bundelnya lebih besar; Unity/Godot web butuh unduhan besar dan sulit jadi satu berkas |
| Bundel | esbuild ke **satu berkas HTML** | Bisa dibuka langsung dari komputer tanpa server, sama seperti Bagian 1 |
| Fisika | Arcade buatan sendiri (kisi spasial + lingkaran/kotak + fungsi tinggi tanah) | Rapier (WASM) menambah ukuran dan membuat rasa berkendara lebih sulit disetel |
| Aset | Seluruhnya prosedural (geometri, tekstur kanvas, suara Web Audio) | Tanpa urusan lisensi, tanpa unduhan, berjalan offline |
| Efek | Bloom, tone mapping ACES, gradasi warna, bayangan mengikuti pemain | SSAO/SSR terlalu mahal untuk ponsel |
| Uji | Playwright + Chromium: bot memainkan semua misi lewat input gim (berjalan dan menyetir sungguhan), menguji gagal/ulang, kegiatan sampingan, tata letak ponsel, dan memotret tiap wilayah | — |

## 7. Anggaran performa dan risiko

- Geometri statis digabung per material; pohon, lampu, arca, stupa memakai `InstancedMesh`. Terukur ±120–500 draw call dan 0,3–0,75 juta segitiga per pandangan.
- **Hemat**: tanpa bayangan dan bloom, resolusi diturunkan. **Tinggi**: bayangan + bloom. **Ultra**: resolusi penuh, bayangan lebih tajam, MSAA.
- Risiko: ponsel lama. Mitigasi: preset Hemat otomatis pada layar sentuh kecil.
- Risiko: browser menolak `localStorage` atau audio. Mitigasi: keduanya opsional.
- Keterbatasan yang diakui: model sederhana (semi-realistis), bukan kualitas konsol; performa di perangkat nyata belum bisa diukur dari server pengembangan.

Pembuat: @mtamim (ditampilkan kecil di layar judul, menu jeda, penutup, dan satu papan di dalam kota).
