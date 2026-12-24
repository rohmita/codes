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

## Berkas
- `rubrik.py`: rubrik v1 dan v2
- `korpus.txt`, `korpus_baru.txt`: jawaban dan label rancangan
- `jalankan.py`, `hasil_mentah.jsonl`: 480 panggilan uji utama
- `analisis.py`, `hasil_analisis.txt`: hasil uji utama
- `banding.py`, `hasil_banding.jsonl`, `hasil_banding.txt`: 168 panggilan banding v1/v2

## Hari kedua
`python3 jalankan.py --hari 2 --ulang 5 && python3 analisis.py`

## Belum dilakukan
Uji hari kedua, jawaban siswa asli, dua guru sebagai penilai independen, beban satu kelas serentak.
