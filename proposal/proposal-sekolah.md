---
title: Asisten Digital Sekolah
subtitle: Pemilah pesan dan aduan, serta media belajar yang bisa diajak berdialog
doc_type: proposal
doc_label: Proposal Penawaran
client: "[ISI: nama sekolah]"
prepared_by: "[ISI: nama penyedia]"
date: 2026-12-24
ref: "[ISI: nomor surat]"
theme: korporat
toc_depth: 1
output_name: Proposal-Sekolah
---

# Ringkasan Eksekutif

:::summary Intisari proposal
- **Masalah:** pesan orang tua dan siswa bercampur, sehingga aduan yang mendesak bisa terlambat ditangani.
- **Solusi:** pemilah pesan berbantuan AI yang meneruskan tiap pesan ke petugas yang tepat. Sebagai pilihan tambahan, game belajar yang tokohnya memahami ketikan siswa.
- **Status:** mesin pemilahnya sudah berjalan sebagai purwarupa untuk usaha kecil. Versi sekolah akan dibangun.
- **Jadwal:** 12 minggu untuk pemilah pesan, termasuk uji coba.
- **Investasi:** Rp 14.900.000 untuk modul pemilah pesan, atau Rp 26.900.000 bersama game belajar.
- **Keputusan yang diminta:** persetujuan tahap penjajakan dan penunjukan satu guru penanggung jawab.
:::

# Kebutuhan Sekolah

Sekolah umumnya menerima izin tidak masuk, pertanyaan biaya, jadwal, pendaftaran, dan aduan melalui chat pribadi guru atau tata usaha. Karena tersebar, sulit mengetahui mana yang belum dijawab.

:::note Perlu divalidasi
Gambaran di atas bersifat umum, bukan hasil pengamatan di sekolah Anda. Jumlah dan jenis pesan yang sebenarnya dipetakan pada minggu pertama.
:::

# Solusi yang Ditawarkan

## Modul A: pemilah pesan dan aduan

Pesan masuk melalui formulir sekolah atau ditempel oleh petugas. Sistem menentukan jenis dan urgensinya, lalu memasukkannya ke antrean petugas.

{widths=30,30,40 caption="Contoh alur yang akan disesuaikan dengan struktur sekolah"}
| Jenis pesan | Diteruskan ke | Penanganan |
|---|---|---|
| Izin atau sakit | Wali kelas | Dicatat, balasan konfirmasi disiapkan |
| Biaya dan administrasi | Tata usaha | Draf jawaban dari informasi resmi |
| Pendaftaran siswa baru | Panitia | Draf jawaban dan tindak lanjut |
| Perundungan, kekerasan, keselamatan | Guru BK dan kepala sekolah | Ditandai paling atas, ditangani manusia |
| Saran dan keluhan | Wakil kepala sekolah | Dicatat untuk rapat |

:::warning Aturan yang tidak diserahkan kepada AI
- Aduan keselamatan juga dijaring dengan kata kunci, tidak hanya oleh AI.
- AI tidak memutuskan sanksi, nilai, atau kebenaran suatu aduan.
- Tidak ada balasan yang terkirim tanpa persetujuan petugas.
- Kanal ini bukan layanan darurat. Kejadian berbahaya tetap dilaporkan langsung.
:::

## Modul B: game belajar berdialog (pilihan)

Siswa mengetik kalimat sendiri, lalu tokoh dalam game menanggapi sesuai maksud dan sikapnya. Seluruh ucapan tokoh ditulis lebih dulu, sehingga guru dapat memeriksa semua teks yang dibaca siswa. AI hanya menilai maksud ketikan, tidak mengarang jawaban.

@image gambar/game.png | Purwarupa game Gerbang Lentera sebagai contoh mekanisme dialog | width=74%

Satu tema mata pelajaran dikerjakan bersama guru, misalnya latihan menyampaikan pendapat dengan santun atau percakapan bahasa.

# Yang Sudah Ada dan Yang Akan Dibangun

{widths=34,22,44}
| Komponen | Status | Keterangan |
|---|---|---|
| Penghubung ke AI (API) | Sudah berjalan | Dipakai kedua purwarupa |
| Pemilah pesan | Purwarupa | Versi usaha kecil, satu perangkat |
| Antrean multi-petugas dan akun | Akan dibangun | Termasuk hak akses per peran |
| Formulir kirim pesan sekolah | Akan dibangun | Tanpa perlu memasang aplikasi |
| Game berdialog | Purwarupa | Cerita umum, belum berisi materi pelajaran |

Akurasi pada pesan sekolah yang sebenarnya belum diukur. Uji coba dipakai untuk mengukurnya.

# Ruang Lingkup

- **Termasuk:** pemetaan alur, pemilah pesan beserta antrean dan akun petugas, formulir kirim pesan, pelatihan, dan dukungan 6 bulan.
- **Tidak termasuk:** sistem akademik atau keuangan sekolah, sambungan otomatis ke WhatsApp, aplikasi seluler, dan perangkat.

# Ukuran Keberhasilan

| Sasaran | Target uji coba | Cara mengukur |
|---|---|---|
| Pemilahan tepat | Minimal 85% dari 100 pesan | Dibandingkan dengan penilaian petugas |
| Aduan keselamatan | Tidak ada yang terlewat pada sampel uji | Skenario uji disusun bersama guru BK |
| Tindak lanjut | Setiap pesan punya penanggung jawab | Laporan mingguan |
| Kemudahan pakai | Petugas menilai membantu | Angket di akhir uji coba |

# Jadwal

:::gantt Rencana kerja Modul A (12 minggu)
unit: minggu
total: 12
- Pemetaan alur dan persetujuan data | 1 | 2 | Bersama
- Pembangunan | 3 | 5 | Penyedia
- Pelatihan guru dan tata usaha | 8 | 1 | Penyedia
- Uji coba terbatas | 9 | 3 | Bersama
- Evaluasi dan serah terima | 12 | 1 | Bersama
:::

Modul B dijadwalkan terpisah setelah materi dipilih, dengan perkiraan 6 minggu.

# Perlindungan Data Siswa

Data anak termasuk data pribadi yang bersifat spesifik menurut Undang-Undang Nomor 27 Tahun 2022 tentang Pelindungan Data Pribadi. Karena itu:

1. Persetujuan orang tua atau wali diperoleh sebelum data siswa diproses.
2. Uji coba awal memakai contoh pesan yang sudah dianonimkan.
3. Isi pesan diproses oleh layanan AI pihak ketiga (JEV melalui Sumopod). Lokasi pemrosesan dan ketentuan datanya dipastikan sebelum data asli dipakai.
4. Nama pengirim tidak dikirim ke AI, dan nomor disamarkan.
5. Masa simpan dan penghapusan data ditetapkan bersama sekolah.

@pagebreak

# Investasi

:::pricing Modul A: pemilah pesan dan aduan
- Penjajakan, pemetaan alur, dan demo | 1 | paket | 2.500.000
- Pembangunan modul pemilah pesan | 1 | paket | 8.500.000
- Pelatihan guru dan tata usaha | 2 | sesi | 750.000
- Hosting, pemakaian AI, dan dukungan | 6 | bulan | 400.000
:::

:::packages
- Penjajakan | Rp 2.500.000 | Pemetaan alur; Demo dengan contoh sekolah; Rekomendasi tertulis
- Modul A | Rp 14.900.000 | Penjajakan; Pemilah pesan; Pelatihan 2 sesi; Dukungan 6 bulan | rec
- Modul A dan B | Rp 26.900.000 | Semua isi Modul A; Game belajar 1 tema mata pelajaran
:::

Harga belum termasuk pajak bila penyedia berstatus Pengusaha Kena Pajak.

# Risiko dan Penanganannya

:::risks
- AI salah memilah aduan penting | S | T | Kata kunci keselamatan, antrean dibaca petugas setiap hari | Penyedia dan sekolah
- Petugas tidak sempat memakai | S | S | Satu penanggung jawab dan alur sesederhana mungkin | Sekolah
- Orang tua keberatan soal data | S | T | Penjelasan tertulis dan pilihan menghubungi langsung | Sekolah
- Layanan AI terganggu | R | S | Pesan tetap masuk antrean untuk dipilah manual | Penyedia
:::

@pagebreak

# Syarat dan Langkah Selanjutnya

1. Penawaran berlaku 30 hari sejak tanggal proposal.
2. Pembayaran: biaya penjajakan di awal, 50% sisanya saat pembangunan dimulai, dan pelunasan setelah serah terima.
3. Sekolah dapat berhenti setelah penjajakan tanpa kewajiban lanjutan.
4. Data milik sekolah dan dapat diminta dalam bentuk unduhan kapan saja.

:::steps
- Pertemuan 60 menit | Demo purwarupa dan diskusi kebutuhan.
- Persetujuan penjajakan | Penunjukan guru penanggung jawab.
- Laporan penjajakan | Dalam 2 minggu, sebagai dasar keputusan melanjutkan.
:::

Kontak: [ISI: nama, nomor WhatsApp, dan email penyedia]

:::signature
- Pihak Sekolah | [ISI: nama] | Kepala Sekolah
- Pihak Penyedia | [ISI: nama] | [ISI: jabatan]
:::
