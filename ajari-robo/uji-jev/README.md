# Uji JEV tahap 1 (24 Desember 2026, jev-1.14.0)

Semua jawaban siswa di sini **sintetis** dan labelnya dibuat perancang rubrik, bukan dua penilai independen. Kesesuaian di bawah adalah bukti awal, bukan validitas.

| Uji | Hasil |
|---|---|
| Pengulangan (60 jawaban x 5) | 97,5% keputusan identik di kelima ulangan [95,4-99,2] |
| Parafrasa / salah ketik / bahasa gaul | 97,1% / 97,8% / 97,3% sama dengan jawaban asli |
| Miskonsepsi, rubrik v1 | 54/60, kappa 0,86; jawaban baru 20/24, kappa 0,73 |
| Gagasan, rubrik v1 | 151/180, kappa 0,68; jawaban baru 52/72, kappa 0,48 |
| Gagasan, rubrik v2 (eksplisit) | 160/180, kappa 0,77; jawaban baru 58/72, kappa 0,62 |

Semua kesalahan gagasan adalah "salah-ya": JEV menganggap gagasan sudah disebut padahal belum. v2 dirancang setelah melihat hasil korpus lama, jadi hanya angka "jawaban baru" yang adil untuk membandingkan v1 dan v2.

## Perbaikan rubrik bias (v3)
Perubahan: (1) teks situasi netral, tanpa bocoran "satu kantin"; (2) pertanyaan ya/tidak per gagasan diganti pilihan berdasarkan isi; (3) penyaring deretan istilah.

Calon dipilih pada 42 jawaban lama (`hasil_bias_pilih.txt`): v2 0,54; A (situasi netral) 0,57; B (tertulis/disimpulkan/tidak ada) 0,67; C (pilihan isi) 0,82; **D = C + penyaring 0,87**. Angka ini optimistis karena datanya dipakai memilih.

Uji akhir pada 36 jawaban bias baru (`hasil_bias_uji.txt`; rubrik dan label dibekukan di commit b01cabf sebelum dijalankan):

| | v2 | v3 |
|---|---|---|
| Gagasan | 71/108, kappa 0,38 | 98/108, kappa 0,81 |
| Miskonsepsi | 27/36, kappa 0,56 | 32/36, kappa 0,80 |
| Kesalahan gagasan tanpa `needs_review` | 14 | 4 |

v3: 143/144 keputusan sama di 3 ulangan; salah ketik 137/140; bahasa gaul 133/136.

Sisa kelemahan: pendapat umum tentang data yang baik ("Contoh seharusnya bermacam-macam") masih dibaca sebagai penyebab dan saran tindakan. Rubrik ada di `rubrik_bias.py` (versi "D"). Bab halusinasi masih memakai v2.

## Berkas
- `rubrik.py`: rubrik v1 dan v2
- `korpus.txt`, `korpus_baru.txt`: jawaban dan label rancangan
- `jalankan.py`, `hasil_mentah.jsonl`: 480 panggilan uji utama
- `analisis.py`, `hasil_analisis.txt`: hasil uji utama
- `banding.py`, `hasil_banding.jsonl`, `hasil_banding.txt`: 168 panggilan banding v1/v2
- `rubrik_bias.py`, `banding_bias.py`, `korpus_bias_uji.txt`, `hasil_bias.jsonl`: rubrik v3 dan ujinya

## Hari kedua
`python3 jalankan.py --hari 2 --ulang 5 && python3 analisis.py`

## Belum dilakukan
Uji hari kedua, jawaban siswa asli, dua guru sebagai penilai independen, beban satu kelas serentak.
