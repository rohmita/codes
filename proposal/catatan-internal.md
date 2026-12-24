# Catatan internal (jangan dikirim ke klien)

## Isi dulu sebelum dikirim

Di Word, cari `[ISI:`. Isinya nama penyedia, nama klien, nomor surat, kontak, dan penanda tangan.

## Harga dan syarat adalah usulan

Angka harga, target uji coba 85%, dan syarat pembayaran (termasuk boleh berhenti bila target tidak tercapai) adalah usulan awal. Semuanya bukan hasil riset pasar. Sesuaikan dengan waktu kerja Anda dan harga di daerah Anda.

Bila mengubah harga, ubah di berkas `.md` lalu bangun ulang agar total dan terbilang ikut benar. Mengubah angka langsung di Word tidak menghitung ulang total.

Perkiraan beban kerja yang perlu Anda cek terhadap harga:

| Paket | Yang benar-benar harus dikerjakan |
|---|---|
| UMKM | Sebagian besar sudah jadi. Pasang, isi data, latih, dampingi. |
| Sekolah | Bangun server, akun, antrean, dan formulir. Belum ada sama sekali. |
| Instansi | Sama seperti sekolah, ditambah audit, keamanan, dan dokumen pengadaan. |

Harga sekolah dan instansi tergolong rendah untuk pekerjaan sebesar itu bila dikerjakan sendiri. Hitung jam kerja sebelum mengirim.

## Biaya AI

Terukur 24 Desember 2026 pada satu pesan kafe: 1.090 token masuk, 261 token keluar, biaya USD 0,0000458.

- 1.000 pesan sekitar USD 0,046 (sekitar Rp750, kurs asumsi Rp16.500).
- 3.000 pesan per bulan sekitar Rp2.300.

Biaya utama Anda adalah waktu pendampingan dan hosting, bukan AI. Harga Sumopod dapat berubah.

## Sebelum klien pertama

- [ ] Gerbang `taraka.id/api/jev.php` saat ini terbuka tanpa token. Proposal instansi menjanjikan gerbang tersendiri dengan token. Buat satu gerbang dan token per klien.
- [ ] Baca ketentuan Sumopod: apakah boleh dipakai untuk layanan komersial, di mana data diproses, dan berapa lama disimpan.
- [ ] Ganti nomor rekening dan menu contoh di aplikasi klien.
- [ ] Pastikan status pajak Anda (PKP atau bukan). Proposal instansi memakai PPN efektif 11%.
- [ ] Untuk instansi, tanyakan jalur pengadaan dan syarat badan usaha.

## Jangan diklaim

- Jangan menyebut angka akurasi dari uji kami. Contoh pesannya dibuat sendiri.
- Jangan menyebut aplikasi sekolah atau instansi sudah jadi.
- Jangan menyebut tersambung otomatis ke WhatsApp.

## Membangun ulang

Memakai skill `business-docs-studio`:

```bash
python scripts/build.py proposal-umkm.md --out <folder-keluaran> --preview
```
