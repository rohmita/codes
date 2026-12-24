# Latihan TKA SD: versi 1

Matematika, Bahasa Indonesia, dan IPA dalam satu file. Buka `index.html` di peramban, tanpa internet.

| Mata pelajaran | Soal |
|---|---|
| Matematika | 154 |
| Bahasa Indonesia | 137 (20 bacaan) |
| IPA | 127 |

Tidak ada pemilahan kelas.

## Isi versi 1

- Sesi 20 soal, mode Latihan atau Simulasi ujian 40 menit.
- **Tingkat soal:** Mudah (20 LOTS), Sulit (20 HOTS), atau Campuran (7 LOTS + 13 HOTS).
  Skor terbaik dan rata-rata dihitung per tingkat. Sesi lama dianggap Campuran.
  Bahasa Indonesia: Mudah 6 bacaan × 2 + 8 kebahasaan, Sulit 5 × 3 + 5, Campuran 3 × 5 + 5.
- **Pelajari:** soal yang jawaban terakhirnya belum benar (salah atau kosong) ditandai, bisa dibaca
  beserta pembahasannya atau dikerjakan ulang. Tanda hilang setelah dijawab benar.
- **Riwayat:** skor, ringkasan belajar, dan catatan aktivitas. Skor latihan ulang tidak ikut
  rata-rata dan skor terbaik.
- **Unduh:** Word, HTML, atau ZIP beserta gambarnya.

## Data di localStorage (perlu dijaga pada versi berikutnya)

| Kunci | Isi |
|---|---|
| `tka-mtk-sd.v1`, `tka-bindo-sd.v1`, `tka-ipa-sd.v1` | per mata pelajaran: `skema`, `nama`, `mode`, `sesi`, `riwayat`, `dilihat`, `status`, `aktivitas` |
| `tka-sd.v1` | mata pelajaran terakhir dan nama |

`status[id] = {ok, salah, t}`. Tanda dan riwayat menempel pada ID soal (`4-001`, `bin-001`,
`ipa-001`), yang dibuat dari urutan soal. Soal baru **harus berada di akhir daftar ID**:

- Matematika: di akhir `bank4.py`, `bank5.py`, atau `bank6.py`.
- IPA: di akhir `bank_fisik.py`.
- Bahasa Indonesia: soal kebahasaan di akhir `bank_bahasa.py`. Bacaan baru perlu daftar tambahan
  yang digabung setelah soal kebahasaan di `mapel_bindo.py`.

`buat.py` membandingkan dengan `id_soal.json` dan berhenti bila ada soal yang bergeser. Bila bentuk data
berubah, naikkan `skema` dan ubah data lama di `muat()` (`../tka-matematika/src/app.js`).

## Merakit ulang

Soal ditulis di folder masing-masing (`../tka-matematika`, `../tka-bindo`, `../tka-ipa`), lalu:

```bash
python3 tka-sd/buat.py
```
