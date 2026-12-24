# Latihan TKA SD: Seri 2

Soal baru, tidak mengulang Seri 1. Buka `index.html` di peramban, satu file, tanpa internet.

| Mata pelajaran | Soal |
|---|---|
| Matematika | 117 |
| Bahasa Indonesia | 117 (16 bacaan) |
| IPA | 112 |

Fiturnya sama dengan versi 1 (`../tka-sd/README.md`). Data disimpan terpisah dari Seri 1:
`tka-seri2-mtk.v1`, `tka-seri2-bindo.v1`, `tka-seri2-ipa.v1`, dan `tka-seri2.v1`.

Soal ada di `s2_mtk.py`, `s2_bindo.py`, `s2_ipa.py`. Soal baru harus berada di akhir daftar ID
(lihat catatan versi 1); `id_soal.json` menjaganya. Merakit ulang:

```bash
python3 tka-sd-seri2/buat.py
```
