# Latihan TKA SD: Seri 4

Soal baru, tidak mengulang Seri 1, 2, 3, dan 5. Soal HOTS dibuat setara kemampuan anak SD: paling banyak tiga langkah, angka kecil, konteks sehari-hari. Buka `index.html` di peramban, satu file, tanpa internet.

| Mata pelajaran | Soal |
|---|---|
| Matematika | 117 |
| Bahasa Indonesia | 117 (16 bacaan) |
| IPA | 116 |

Fiturnya sama dengan versi 1 (`../tka-sd/README.md`). Data disimpan terpisah dari seri lain:
`tka-seri4-mtk.v1`, `tka-seri4-bindo.v1`, `tka-seri4-ipa.v1`, dan `tka-seri4.v1`.

Soal ada di `s4_mtk.py`, `s4_bindo.py`, `s4_ipa.py`. Soal baru harus berada di akhir daftar ID
(lihat catatan versi 1); `id_soal.json` menjaganya. Merakit ulang:

```bash
python3 tka-sd-seri4/buat.py
```
