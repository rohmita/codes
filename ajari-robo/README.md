# Ajari Robo

Prototipe media belajar cara kerja AI untuk SMP. Siswa menjadi guru bagi Robo. Ada dua misi: Misi 1, Robo memilah sampah (bias data), dan Misi 2, Robo menjawab pertanyaan (halusinasi). Di dalam kode dan kolom `bab` pada JSON, keduanya bernomor 3 dan 5.

- `ajari-robo.html`: aplikasi jadi, satu file. Buka langsung di browser. Internet diperlukan untuk JEV.
- `app/`: kode sumber. Ubah di sini, lalu jalankan `python3 app/bangun.py`.
- `panduan/panduan-guru.pdf`: panduan guru. Ubah `panduan.html`, lalu jalankan `node panduan/bangun.js`.
- `uji-jev/`: uji konsistensi JEV dan sumber rubrik yang dipakai aplikasi.

## Memakai di kelas
1. Siswa masuk dengan kode, misalnya `R07` (1 sampai 3 huruf lalu angka). Jangan memakai nama.
2. Setelah sesi, masuk dengan kode `PENELITI`, lalu unduh JSON dan CSV dari **setiap perangkat**.
3. Kode `PENELITI` hanya mencegah siswa tersasar. Itu bukan kata sandi.

Pakai browser dan lokasi file yang sama selama riset: localStorage terikat pada keduanya. Jangan memakai mode penyamaran.

## Tiga lapis
| Lapis | Tugas | Cara |
|---|---|---|
| Robo Pemilah, Robo Pencerita | belajar dari contoh | 1-NN empat ciri; bigram enam kalimat. Di browser |
| JEV | membaca penjelasan siswa | rubrik bias v3, halusinasi v2 |
| Aturan pedagogis | memilih tanggapan Robo | `tanggapi()` di `aplikasi.js`; semua kalimat Robo ditulis lebih dulu |

Ciri benda di Misi 1 (kilap, basah, tipis, kaku) ditetapkan perancang, bukan diukur dari foto. Sebutkan ini di makalah.

Di Misi 2, tiga orang menanyakan hal yang sama. Kata sesudah "pukul" diambil acak dari bigram, tanpa mengulang kata yang sudah dipakai, sehingga tepat satu dari tiga jawaban benar. Ini rancangan agar halusinasi pasti terlihat, bukan sifat bigram murni.

## Aturan keputusan
- Kurang dari 3 kata: tidak dikirim ke JEV, Robo meminta kalimat utuh.
- Gagasan bernilai 1 (terbaca), 0.5 (terbaca, `needs_review`), atau 0. Nilai tertinggi antarpercobaan dipertahankan.
- Miskonsepsi yang ditandai `needs_review` tidak dituduhkan kepada siswa.
- Siswa boleh lanjut setelah tiga gagasan terbaca, atau setelah 3 percobaan.
- HTTP 429: berhenti memanggil 60 detik. HTTP 502: diulang sekali. Semua kegagalan: pilihan kalimat cadangan, dicatat sebagai `sumber: cadangan`.

## Data
CSV: satu baris per penjelasan. JSON: semua kejadian (tebakan, contoh yang dipilih, kata, durasi, balasan mentah JEV, kegagalan) beserta rubriknya. Yang dikirim ke JEV hanya tulisan siswa di langkah Jelaskan, tanpa kode peserta.
Untuk uji kesepakatan dengan guru, pakai baris `sumber = jev` saja.

## Perubahan
- 1.1.0: nomor bab diganti misi; siswa memasukkan sendiri kartu dan bacaan awal; alasan keputusan Robo ditampilkan; Misi 2 menjadi tanya jawab; setiap layar punya satu tugas; daftar gagasan ditampilkan sebagai pertanyaan Robo. Rubrik tidak berubah. Jangan menggabungkan data 1.0.0 dan 1.1.0: petunjuk yang dilihat siswa berbeda (lihat kolom `versi_aplikasi`).

## Uji
```
python3 app/uji/rubrik_sama.py   # permintaan identik dengan uji-jev
node app/uji/tiruan.js           # kegagalan JEV, privasi, penyimpanan
node app/uji/tampilan.js <folder># empat ukuran layar
node app/uji/nyata.js            # alur penuh, 6 panggilan JEV sungguhan
```
