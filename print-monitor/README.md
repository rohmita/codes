# Print Monitor

Memantau folder web, mencetak PDF/DOCX yang masuk, lalu menghapusnya dari server.

```
PC printer (Python)                     https://taraka.id/print (PHP)
  tiap 10 detik  ── api.php?action=list ─────►  daftar PDF/DOCX
  unduh          ── api.php?action=download ─►  isi file
  cetak, tunggu keluar dari antrean printer
  hapus          ── api.php?action=delete ───►  file dihapus
```

## 1. Token

Token adalah kata sandi antara PC dan server. Tanpa token, siapa pun bisa mengunduh atau
menghapus file di folder itu. Buat satu token di PC:

```bash
python -c "import secrets; print(secrets.token_urlsafe(32))"
```

## 2. Server

Buat folder `print` di folder utama situs (biasanya `public_html/print`, sejajar dengan
`wp-content`), lalu unggah ke sana:

| Berkas | Keterangan |
|---|---|
| `server/api.php` | API-nya |
| `server/config.example.php` | ganti namanya menjadi `config.php`, isi tokennya |
| `server/.htaccess` | mencegah dokumen dibuka langsung dari browser (Apache/LiteSpeed) |

Perlu PHP 7.2 atau lebih baru. Jika folder sudah punya `.htaccess`, gabungkan isinya. Bila
hosting memakai Nginx, `.htaccess` tidak berlaku: blokir `.pdf` dan `.docx` di pengaturan Nginx.

Uji dengan membuka `https://taraka.id/print/api.php`. Jawaban yang benar adalah
`{"error":"Token salah"}`.
Bila yang muncul halaman 404 WordPress, foldernya belum berada di tempat yang benar.

## 3. PC printer (Windows)

1. Pasang [Python](https://www.python.org/downloads/) 3.10+ dan centang **Add python.exe to PATH**.
2. Pasang [SumatraPDF](https://www.sumatrapdfreader.org/) (untuk mencetak).
3. Untuk DOCX: Microsoft Word, atau [LibreOffice](https://www.libreoffice.org/) bila tidak ada Word.
4. Salin folder `client` ke PC, misalnya ke `C:\print-monitor`, lalu di folder itu:

   ```bash
   pip install -r requirements.txt
   ```

5. Salin `config.example.ini` menjadi `config.ini`, lalu isi `token` dan bila perlu `printer`.
6. Periksa semuanya:

   ```bash
   python print_monitor.py --cek
   ```

7. Jalankan dengan klik dua kali `jalankan.bat`.

Agar otomatis menyala: tekan `Win+R`, ketik `shell:startup`, lalu taruh **shortcut** ke
`jalankan.bat` di sana. Setel PC agar tidak sleep.

Linux dan macOS juga bisa, memakai CUPS (`lp`) dan LibreOffice.

## Perilaku

- File baru dicetak setelah ukurannya tetap pada dua pemeriksaan berturut-turut, supaya file
  yang masih diunggah tidak ikut tercetak.
- File dihapus dari server hanya setelah pekerjaan cetak keluar dari antrean printer. Kertas
  habis berarti program menunggu. Membatalkan cetakan di antrean dianggap selesai.
- Kalau penghapusan gagal, yang diulang hanya penghapusannya. File tidak dicetak dua kali.
- Kalau pencetakan gagal 3 kali, file dilewati dan tetap ada di server.
- Kalau file diganti saat sedang dicetak, versi barunya tidak dihapus dan akan dicetak.
- Salinan file yang sudah dicetak ada di `client/data/arsip` selama 7 hari (`arsip_hari`).
- Log ada di `client/data/print-monitor.log`.
