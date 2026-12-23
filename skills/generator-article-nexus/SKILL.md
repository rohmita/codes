---
name: generator-article-nexus
description: Membuat artikel majalah berbahasa Indonesia bergaya salah satu dari 22 persona penulis ikonik (Harari, Gladwell, dan lainnya), lengkap dengan ilustrasi SVG algoritmik yang unik di tiap artikel, sebagai satu file HTML siap terbit. Gunakan setiap kali pengguna menyebut Nexus, generator artikel, persona penulis, "tulis artikel gaya ...", meminta artikel populer/majalah/blog berilustrasi, atau meminta aplikasi Generator Artikel Nexus, walaupun nama skill ini tidak disebut.
---

# Generator Artikel Nexus

Anda sendiri yang menulis artikelnya; tidak perlu memanggil AI atau layanan luar. `scripts/nexus.js` (butuh Node, tanpa paket tambahan) menyediakan persona, menyusun instruksi menulis, dan merangkai HTML. Skrip membaca semua data dan kode gambar dari `assets/nexus.html`, jadi jangan menyalin atau mengarang ulang persona dari ingatan.

## Alur

1. **Pahami permintaan.** Hanya topik yang wajib. Parameter yang disebut pengguna dipakai apa adanya. Yang tidak disebut, **Anda pilihkan yang terbaik untuk topik itu**, tanpa bertanya balik. Jangan sekadar memakai bawaan skrip: skrip akan selalu jatuh ke Harari, alur pertama, dan 800 kata, apa pun topiknya.

2. **Lengkapi parameter.** Lihat dulu pilihannya, lalu tentukan:
   ```bash
   node scripts/nexus.js list              # semua persona
   node scripts/nexus.js list housel       # alur, pembuka, penutup persona itu
   node scripts/nexus.js arts              # semua gaya gambar
   ```

   | Parameter | Cara memilih |
   |---|---|
   | `--persona` | Yang cara pandangnya paling pas dengan topik: uang → `housel`, kebiasaan → `clear`, sejarah besar atau teknologi → `harari`, teka-teki perilaku → `gladwell`, persuasi atau penipuan → `cialdini`, bahasa dan politik → `orwell`. Ini contoh, bukan daftar lengkap; pertimbangkan 22 persona. |
   | `--shape` | Alur yang cocok dengan bentuk topik: pertanyaan "mengapa", perbandingan, panduan, atau cerita. |
   | `--open`, `--close` | Teknik yang paling kuat untuk topik itu. |
   | `--reader` | Baca dari permintaan (misalnya "untuk siswa" → `pelajar`); selain itu `umum`. |
   | `--strength` | `sedang`; `ringan` untuk topik peka atau informatif (kesehatan, duka, hukum); `kental` bila pengguna ingin gayanya menonjol. |
   | `--words` | 500–700 untuk satu gagasan ringan, 800 untuk umumnya, 1200 untuk topik berlapis. |
   | `--address` | `auto`, kecuali pembacanya menuntut sapaan tertentu. |
   | `--art` | Pemandangan bila topiknya tentang tempat atau alam (`gunung`, `sawah`, `laut`, `kota`, `wireframe` untuk langit dan antariksa); `batik` untuk budaya Nusantara; `topik` untuk satu benda jelas (kopi, uang, buku, waktu); selain itu `generatif`. |

   Uji pemahaman bukan parameter yang dipilihkan: hanya disertakan bila diminta.

3. **Ambil instruksi menulis:**
   ```bash
   node scripts/nexus.js prompt --topic "Menunda pekerjaan" --persona harari --words 800
   ```
   Opsi: `--shape`, `--strength ringan|sedang|kental`, `--reader umum|pelajar|mahasiswa|profesional`, `--address auto|anda|kamu|netral`, `--open`, `--close` (nama persis seperti di `list`), `--quiz`.

4. **Tulis artikelnya** mengikuti instruksi itu dan simpan sebagai `artikel.md` (baris pertama `# Judul`). Bagian kejujuran di instruksi penting: artikel ini akan dibaca orang sebagai informasi, jadi jangan mengarang data, kutipan, atau penelitian, dan jangan mengaku sebagai penulis yang ditiru.

   Soal uji pemahaman **tidak** disertakan kecuali pengguna memintanya (`--quiz`).

5. **Rangkai HTML** dengan opsi yang sama:
   ```bash
   node scripts/nexus.js build artikel.md --topic "Menunda pekerjaan" --persona harari --out artikel.html
   ```
   Ilustrasi dibuat dari topik dan benih acak, sehingga tiap artikel berbeda. Skrip mencetak `seed`; pakai `--seed` yang sama untuk membuat ulang gambar persis itu, atau jalankan lagi tanpa `--seed` kalau pengguna ingin gambar lain.  `--art none` untuk teks saja.

6. **Serahkan** file HTML-nya. Sebutkan dalam satu atau dua kalimat parameter yang Anda pilihkan beserta alasannya, supaya pengguna bisa menggantinya, dan ingatkan singkat untuk memeriksa fakta sebelum terbit.

## Varian permintaan

- **Lanjutan artikel:** tambahkan `--prev artikel-lama.md` pada `prompt`.
- **Minta aplikasinya**, bukan artikelnya: berikan salinan `assets/nexus.html`. Itu aplikasi web mandiri (arsip, pratinjau ilustrasi, pilihan mesin AI). Di sana artikel ditulis oleh server API milik pengguna di taraka.id.
- **Hanya ilustrasi:** `node scripts/nexus.js svg --topic "..." --out gambar.svg`.
