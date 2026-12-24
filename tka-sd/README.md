# Latihan TKA SD: tiga mata pelajaran

Buka `index.html` di peramban. Satu file, tanpa internet.

| Mata pelajaran | Soal | Kelas |
|---|---|---|
| Matematika | 154 | pilih 4, 5, 6, atau campuran |
| Bahasa Indonesia | 129 (20 bacaan) | tanpa label |
| IPA | 127 | tanpa label |

- Satu sesi 20 soal (13 HOTS, 7 LOTS), mode Latihan atau Simulasi ujian 40 menit.
- Tiap mata pelajaran menyimpan riwayat dan sesi yang belum selesai sendiri di `localStorage`,
  dengan kunci yang sama seperti aplikasi terpisahnya.
- Riwayat ditampilkan gabungan; unduhan Word/HTML/ZIP dipilih per mata pelajaran.

Soal ditulis di folder masing-masing (`../tka-matematika`, `../tka-bindo`, `../tka-ipa`).
Setelah mengubahnya, rakit ulang:

```bash
python3 tka-sd/buat.py
```
