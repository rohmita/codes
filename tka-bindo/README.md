# Latihan TKA Bahasa Indonesia SD

Buka `index.html` di peramban. Satu file, tanpa internet.

- 137 soal tanpa label kelas: 81 HOTS, 56 LOTS.
- 20 bacaan asli (10 teks informasi, 10 teks sastra), masing-masing 5 soal, ditambah 37 soal kebahasaan.
- Satu sesi 20 soal. Mudah: 6 bacaan × 2 soal + 8 kebahasaan. Sulit: 5 bacaan × 3 soal + 5 kebahasaan.
  Campuran: 3 bacaan × 5 soal + 5 kebahasaan. Selalu ada teks informasi dan sastra.
- Skor, riwayat di `localStorage`, unduhan Word/HTML/ZIP beserta bacaan dan gambarnya.

Menambah soal: tulis di `bank_informasi.py`, `bank_sastra.py`, atau `bank_bahasa.py`, lalu jalankan:

```bash
python3 tka-bindo/buat.py
```

Mesin aplikasinya dipakai bersama dari `../tka-matematika/src`, pembantu gambar dari `../tka-ipa`.
