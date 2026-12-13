# StatLab: simulasi statistika SMP–SMA

Satu file `index.html` yang berjalan tanpa internet (font dan skrip sudah di dalam file). Gaya visual mengikuti contoh WaveStudio: tema navy gelap (tema terang ikut otomatis bila penampil memasang `data-theme="light"`), Plus Jakarta Sans, beranda berkartu, lab dengan kanvas di kiri dan panel kontrol di kanan.

## Sembilan simulasi

| Simulasi | Fase | Salah paham yang dipatahkan | Alat peraga |
|---|---|---|---|
| Penyajian data | D | Diagram lingkaran dan batang dianggap memuat informasi berbeda | Satu tabel frekuensi → turus, batang (bisa diseret), lingkaran, piktogram |
| Mean, median, modus | D | Rata-rata = "nilai tengah"; pencilan tak berpengaruh | Jungkat-jungkit: papan datar hanya bila titik tumpu = x̄ |
| Kuartil & diagram kotak | D–E | Kuartil membagi rentang sumbu, bukan banyaknya data | Data terurut berwarna per kuartil + diagram kotak-garis + pagar pencilan |
| Ragam & simpangan baku | E | Rumus s tanpa makna; s berubah bila data + c | Persegi (x − x̄)²; s = sisi persegi rata-rata; slider + c dan × k |
| Histogram & data berkelompok | E | Histogram = diagram batang; x̄ kelompok = x̄ asli | Lebar kelas & batas bawah, poligon, ogif, aturan Sturges, tabel |
| Peluang empiris | D–E | 10 lemparan harus 5 Angka; koin "punya ingatan" | Koin, dadu, dua dadu, spinner; grafik f/n terhadap n |
| Korelasi & regresi | E–F | r kecil = tak ada hubungan; korelasi = sebab-akibat | Diagram pencar editable, persegi sisa, garis tebakan murid |
| Papan Galton & distribusi normal | F | Hasil acak tak berpola; kurva normal hafalan | Bola melewati paku (n, p), harapan binomial, kurva normal, μ ± σ |
| Sampel & populasi | F | x̄ = μ; sampel besar menjamin hasil walau bias | 400 siswa, sampel acak vs bias, sebaran x̄ menyempit σ/√n |

Setiap simulasi punya 3–4 misi yang tercentang otomatis dari keadaan simulasi.

## Membangun ulang

```bash
npm install && npm run build
```

Sumber ada di `src/` (`template.html`, `core.js`, `lab1.js`–`lab4.js`, `main.js`); `build.mjs` menggabungkannya menjadi `index.html`.
