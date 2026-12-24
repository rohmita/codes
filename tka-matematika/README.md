# Latihan TKA Matematika SD (kelas 4–6)

Buka `index.html` di peramban. Satu file, tanpa internet.

- 154 soal (kelas 4: 50, kelas 5: 50, kelas 6: 54); 102 HOTS, 52 LOTS; 47 bergambar.
- Satu sesi 20 soal (13 HOTS, 7 LOTS), mode Latihan atau Simulasi ujian 40 menit.
- Bentuk soal: pilihan ganda, pilihan ganda kompleks (banyak jawaban), dan benar/salah.
  Soal kompleks bernilai benar hanya bila seluruh jawabannya tepat.
- Skor, riwayat, dan sesi yang belum selesai disimpan di `localStorage`.
- Unduhan Word (.docx) atau HTML sudah memuat gambar dan rumus; pilihan ZIP juga menyertakan
  file gambar PNG terpisah.

## Menambah soal

Tulis soal di `src/bank4.py`, `src/bank5.py`, atau `src/bank6.py` (format: `src/dsl.py`), lalu:

```bash
python3 src/build.py
```

Butuh skill `geogebra-img` dan `latex-img`, `pdflatex`, `pdftocairo`, numpy, matplotlib,
Pillow, serta Node dengan Playwright. Build berhenti bila kunci tidak cocok dengan hitungan `hit`.
