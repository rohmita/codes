# Pola pedagogi

Tujuan setiap app: siswa **melihat mekanisme** (tingkat partikel), **mengukur** (alat seperti di lab), dan **menyimpulkan** (grafik + rumus dengan angka mereka sendiri). Bahasa Indonesia baku yang ramah, kalimat pendek, istilah sesuai buku pelajaran.

## 1. Merancang satu app
Jawab dulu, lalu bangun:
1. **Konsep inti** (satu kalimat) dan **pertanyaan kunci** yang dijawab app.
2. **Mekanisme yang tidak terlihat** di lab nyata → isi kaca pembesar.
3. **Alat ukur** yang dipakai di lab nyata → digambar dan bisa dinyalakan.
4. **Pembanding**: hampir selalu dua objek berdampingan (Gelas A vs B, air vs penyangga, kuat vs lemah). Perbandingan membuat konsep terlihat.
5. **Grafik** yang memperlihatkan pola (kurva titrasi, pH vs log C, ketahanan pH).
6. **3–6 miskonsepsi** yang dibongkar → bahan misi dan kalimat penjelasan.

## 2. Penjelasan dinamis (kartu konsep)
Struktur tetap:
- `kick`: tahap/topik ("Langkah 2 · daerah penyangga")
- `h2`: **temuan** sebagai judul, bukan nama bab ("Konsentrasi sama, pH berbeda")
- `p`: 2–3 kalimat yang menjelaskan *mengapa*, merujuk ke apa yang terlihat ("Lihat kaca pembesar: …")
- `.fx` per objek: rumus → angka siswa → hasil (`pH = 4,76 + log(0,40/1,60) = 4,17`)
- `.cmp`: satu kalimat perbandingan berangka ("berubah −4,78, penyangga hanya −0,59")
- opsional: batang neraca (mmol), pohon keputusan, chip skenario cepat

Pilih teks berdasarkan **daerah/keadaan** (awal, sebelum TE, sekitar TE, setelah TE; atau kondisi khusus seperti "pH sama, konsentrasi beda", "sangat encer", "penyangga jebol"). Prioritaskan keadaan yang paling mengajarkan.

Untuk proses bertahap, tampilkan juga **strip daerah** (4 kotak, yang aktif berwarna) di bawah grafik.

## 3. Misi
- 4–8 misi, kalimat perintah + pertanyaan reflektif ("Encerkan HCl 0,1 M sampai pH 3. Berapa kali kamu mengencerkannya?").
- Terdeteksi otomatis dengan toleransi (±0,03–0,05 pH; ±3% konsentrasi).
- Campurkan jenis: mencapai target, membuktikan miskonsepsi salah, membandingkan, memecahkan misteri, menghubungkan ke app lain dalam seri.
- Misi "misteri": nilai disembunyikan ("?"), kurva teoretis & penanda jawaban disembunyikan sampai benar; beri petunjuk rumus bila jawaban salah.
- Jika app punya beberapa mode, beri label kecil mode di atas tiap misi.

## 4. Data & laporan
- Tombol "Catat pengukuran" (atau catatan otomatis tiap tetes) → tabel dengan satuan di judul kolom.
- Tandai baris penting (mis. ΔpH > 1 berwarna pink) dan jelaskan di bawah tabel.
- "Salin data" (TSV) supaya bisa ditempel ke spreadsheet/laporan.

## 5. Panduan (dialog)
Dua bagian: **Cara memakai** (tiap kontrol, skala partikel, pintasan) dan **Konsep kunci** (4–6 butir dengan rumus). Bila ada penyederhanaan (partikel skala log, hidrolisis dibesar-besarkan), sebutkan terus terang.

## 6. Kejujuran ilmiah
- Angka dihitung, bukan dikarang. Konstanta nyata (Ka CH₃COOH 1,8 × 10⁻⁵, pKa karbonat fisiologis 6,1, dst.).
- Setiap penyederhanaan visual diberi keterangan di caption.
- Hindari klaim yang tidak didukung model.

## 7. Seri & jalur belajar
Saat membuat beberapa app untuk satu bab: pilih 3–5 topik paling fundamental, gabungkan yang satu benang merah (contoh: skala pH + kuat/lemah + indikator → satu app; penyangga + hidrolisis → satu app), urutkan Fondasi → Reaksi → Lanjutan, dan buat pertanyaan kunci tiap app dijawab oleh app berikutnya. Lalu buat beranda (lihat `beranda.md`).
