# Latihan TKA SD: Seri 3

Soal baru, tidak mengulang Seri 1 dan Seri 2. Buka `index.html` di peramban, satu file, tanpa internet.

| Mata pelajaran | Soal |
|---|---|
| Matematika | 120 |
| Bahasa Indonesia | 110 (16 bacaan) |
| IPA | 116 |

Fiturnya sama dengan versi 1 (`../tka-sd/README.md`). Data disimpan terpisah dari seri lain:
`tka-seri3-mtk.v1`, `tka-seri3-bindo.v1`, `tka-seri3-ipa.v1`, dan `tka-seri3.v1`.

Soal ada di `s3_mtk.py`, `s3_bindo.py`, `s3_ipa.py`. Soal baru harus berada di akhir daftar ID
(lihat catatan versi 1); `id_soal.json` menjaganya. Merakit ulang:

```bash
python3 tka-sd-seri3/buat.py
```
