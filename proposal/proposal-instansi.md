---
title: Pemilah Aduan dan Permohonan Layanan
subtitle: Uji coba terbatas pemanfaatan AI untuk membantu petugas layanan
doc_type: proposal
doc_label: Proposal Penawaran
client: "[ISI: nama instansi]"
prepared_by: "[ISI: nama badan usaha penyedia]"
date: 2026-12-24
ref: "[ISI: nomor surat]"
theme: formal
toc_depth: 1
output_name: Proposal-Instansi
---

# Ringkasan Eksekutif

:::summary Intisari proposal
- **Masalah:** aduan dan permohonan dari berbagai kanal harus dibaca dan diteruskan satu per satu.
- **Usulan:** uji coba terbatas aplikasi pemilah yang menyarankan jenis, urgensi, dan unit tujuan.
- **Kendali:** petugas tetap memutuskan. Sistem tidak menjawab warga secara otomatis.
- **Jadwal:** 12 minggu, pada satu unit layanan.
- **Anggaran:** Rp 58.830.000 termasuk PPN.
- **Keputusan yang diminta:** persetujuan uji coba serta penunjukan unit dan penanggung jawab.
:::

# Latar Belakang dan Kebutuhan

Petugas layanan menerima aduan, pertanyaan, dan permohonan dengan bahasa yang beragam. Penerusan ke unit yang keliru menambah waktu tunggu, dan hal mendesak dapat tertimbun hal rutin.

:::note Perlu divalidasi
Volume aduan, waktu penanganan, dan tingkat salah teruskan di instansi Anda belum kami ketahui. Ketiganya diukur pada minggu pertama sebagai data awal.
:::

# Solusi yang Diusulkan

:::steps
- Terima | Aduan masuk melalui formulir web atau dimasukkan petugas.
- Pilah | AI menyarankan jenis, tingkat urgensi, dan unit tujuan, disertai tingkat keyakinan.
- Periksa | Petugas menyetujui atau mengoreksi. Saran berkeyakinan rendah ditandai.
- Teruskan | Unit tujuan menerima antrean yang sudah berurutan.
- Laporkan | Pimpinan melihat jumlah, jenis, waktu tanggap, dan yang belum selesai.
:::

Mesin AI yang dipakai, JEV, hanya memilih dari pilihan yang ditetapkan dan memberi skor. Ia tidak mengarang teks, sehingga instansi mengendalikan seluruh daftar jenis, unit tujuan, dan templat jawaban.

:::warning Batasan penggunaan
- Keadaan darurat diarahkan ke nomor darurat 112, bukan menunggu antrean.
- Aturan untuk kata kunci kedaruratan berjalan terpisah dari AI.
- AI tidak menentukan hak, sanksi, atau kelayakan pemohon.
- Aplikasi ini tidak menggantikan kanal pengaduan resmi, misalnya SP4N-LAPOR!.
:::

# Kesiapan Teknologi

{widths=36,22,42}
| Komponen | Status | Keterangan |
|---|---|---|
| Penghubung ke AI (API) | Sudah berjalan | Kunci akses tersimpan di server |
| Pemilahan jenis dan urgensi | Purwarupa | Sudah jalan pada aplikasi usaha kecil |
| Klasifikasi unit tujuan | Akan dibangun | Mengikuti struktur instansi |
| Akun, hak akses, dan catatan audit | Akan dibangun | Setiap perubahan tercatat |
| Dasbor dan ekspor laporan | Akan dibangun | Format disepakati bersama |

Purwarupa baru diuji dengan contoh pesan buatan pengembang. Ketepatannya pada aduan warga belum diukur, sehingga usulan ini berbentuk uji coba.

# Ruang Lingkup

{widths=26,44,30}
| Paket kerja | Isi | Luaran |
|---|---|---|
| A. Pemetaan | Alur layanan, daftar jenis aduan, unit tujuan | Dokumen rancangan |
| B. Aplikasi | Pemilah, antrean, akun, dasbor | Aplikasi siap uji |
| C. Integrasi | Satu kanal masuk berupa formulir web | Kanal aktif |
| D. Pelatihan | Petugas dan penyelia | Materi dan panduan |
| E. Pendampingan | Uji coba dan evaluasi | Laporan hasil |

**Di luar lingkup:** integrasi dengan sistem instansi lain, aplikasi seluler, pengadaan perangkat keras, dan operasional petugas.

# Indikator Keberhasilan

| Indikator | Target | Cara mengukur |
|---|---|---|
| Ketepatan saran unit tujuan | Minimal 85% dari 200 aduan | Dibandingkan keputusan petugas |
| Aduan darurat pada skenario uji | Seluruhnya ditandai | Skenario disusun bersama |
| Waktu pemilahan per aduan | Turun minimal 30% | Dibandingkan data awal |
| Keterlacakan | Seluruh aduan punya status | Laporan sistem |

Target dapat disesuaikan setelah data awal tersedia. Bila target tidak tercapai, laporan evaluasi memuat penyebab dan rekomendasi, termasuk menghentikan penggunaan.

# Jadwal

:::gantt Rencana uji coba 12 minggu
unit: minggu
total: 12
- Pemetaan dan kajian data | 1 | 2 | Bersama
- Pembangunan aplikasi | 3 | 5 | Penyedia
- Integrasi formulir | 6 | 2 | Penyedia
- Pelatihan | 8 | 1 | Penyedia
- Uji coba | 9 | 3 | Unit layanan
- Evaluasi dan serah terima | 12 | 1 | Bersama
:::

# Pelindungan Data dan Kepatuhan

1. Pemrosesan mengikuti Undang-Undang Nomor 27 Tahun 2022 tentang Pelindungan Data Pribadi.
2. AI disediakan pihak ketiga (JEV melalui Sumopod). Lokasi pemrosesan, masa simpan, dan perjanjian pemrosesan data harus dipastikan sebelum data warga digunakan.
3. Selama hal tersebut belum dipastikan, uji coba hanya memakai data yang dianonimkan.
4. Data pribadi yang tidak diperlukan tidak dikirim ke AI.
5. Instansi memperoleh gerbang API tersendiri dengan token akses dan pembatasan asal permintaan.
6. Data milik instansi dan diserahkan atau dihapus pada akhir kerja sama.
7. Ketentuan keamanan dan penempatan data yang berlaku di instansi menjadi syarat penerimaan.

# Investasi dan Anggaran

:::pricing Anggaran uji coba
tax: 11
- Pemetaan alur layanan dan klasifikasi | 1 | paket | 7.500.000
- Pembangunan aplikasi pemilah dan dasbor | 1 | paket | 25.000.000
- Integrasi formulir web | 1 | paket | 10.000.000
- Pelatihan petugas dan penyelia | 3 | sesi | 1.500.000
- Pendampingan, hosting, dan pemakaian AI | 3 | bulan | 2.000.000
:::

Anggaran ini untuk uji coba. Biaya pemakaian lanjutan diusulkan setelah evaluasi. Proses pengadaan mengikuti ketentuan yang berlaku di instansi.

# Risiko

:::risks
- Ketepatan pada bahasa daerah rendah | S | T | Sertakan contoh nyata, ukur per kelompok, koreksi petugas | Penyedia
- Persetujuan pemrosesan data tertunda | S | T | Kajian data dimulai minggu 1, uji coba dengan data anonim | Bersama
- Petugas terlalu percaya pada saran | S | S | Keyakinan ditampilkan dan sampel diaudit mingguan | Instansi
- Layanan pihak ketiga terganggu | R | S | Alur manual tetap berjalan | Penyedia
:::

@pagebreak

# Syarat dan Penutup

1. Penawaran berlaku 30 hari sejak tanggal surat.
2. Pembayaran: 30% setelah rancangan disetujui, 40% saat aplikasi siap uji, 30% setelah laporan evaluasi.
3. Perubahan lingkup disepakati tertulis.

Kontak: [ISI: nama, nomor telepon, dan email penyedia]

Demikian usulan ini kami sampaikan. Kami siap mempresentasikan purwarupa sebelum instansi mengambil keputusan.

:::signature
- Penerima | [ISI: nama pejabat] | [ISI: jabatan]
- Penyedia | [ISI: nama] | [ISI: jabatan]
:::
