# Latihan TKA SD: Seri 5

Soal baru, tidak mengulang Seri 1, 2, dan 3. Tidak ada soal yang sama persis dengan Seri 4. Buka `index.html` di peramban, satu file, tanpa internet.

| Mata pelajaran | Soal |
|---|---|
| Matematika | 117 |
| Bahasa Indonesia | 117 (16 bacaan) |
| IPA | 116 |

Fiturnya sama dengan versi 1 (`../tka-sd/README.md`). Data disimpan terpisah dari seri lain:
`tka-seri5-mtk.v1`, `tka-seri5-bindo.v1`, `tka-seri5-ipa.v1`, dan `tka-seri5.v1`.

Soal ada di `s5_mtk.py`, `s5_bindo.py`, `s5_ipa.py`. Soal baru harus berada di akhir daftar ID
(lihat catatan versi 1); `id_soal.json` menjaganya. Merakit ulang:

```bash
python3 tka-sd-seri5/buat.py
```
