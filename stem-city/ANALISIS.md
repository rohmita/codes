# STEM City: Petualangan Zetta — Analisis & Rancangan

## 1. Apa yang sebenarnya bisa dilakukan JEV (hasil uji langsung)

| Diuji | Hasil | Akibat pada rancangan |
|---|---|---|
| CORS dari `Origin: null` | `*`, POST diizinkan | Gim boleh dibuka sebagai berkas lokal (`file://`) |
| 14 aksi + 71 topik dalam satu panggilan | Berhasil, umumnya ±1,2 dtk, kadang 5–7 dtk | Satu panggilan menjawab *semua* pertanyaan; batas tunggu + animasi berpikir |
| Bahasa anak ("gelap banget gak keliatan") | `terang` 99% | Anak boleh bicara bebas, tidak perlu menghafal perintah |
| Permintaan berbahaya | `tidak_aman` 99% | Penyaring keamanan memakai JEV |
| Jawaban bebas (mengapa kapal mengapung) | Salah: 0–0,15; benar: 1,6–1,7 dari 2, tetapi `needs_review` | Skor benar yang ragu diterima sebagai "hampir", **tidak pernah menghukum** |

**Kesimpulan inti: JEV memilih, bukan menulis.** Maka Zetta = *JEV (memahami) + bank ilmu yang ditulis dan diperiksa manusia (menjawab) + mesin gim (bertindak)*.
Keuntungannya: Zetta tidak bisa mengarang fakta. Batasnya: Zetta hanya tahu topik yang ada di bank ilmu, dan harus jujur bila tidak tahu.

## 2. Peran JEV di dalam gim

1. **Memahami ucapan** — satu panggilan: aksi, aksi kedua, warna, sasaran, kendaraan, topik ilmu, keamanan.
2. **Ragu → bertanya balik.** `needs_review` tidak dieksekusi; dua kemungkinan teratas dijadikan tombol untuk anak.
3. **Menilai penjelasan** anak dengan kata-katanya sendiri (skala 3 tingkat).
4. **NPC cerdas** — tokoh memahami obrolan bebas, dan warga memutuskan sikap saat cuaca/waktu berubah (satu panggilan untuk beberapa warga).

Tanpa internet, saat 429, atau bila AI dimatikan: pencocok kata kunci lokal mengambil alih, jadi gim selalu bisa diselesaikan.

## 3. Privasi & keamanan anak

- Nomor telepon, email, dan deret angka panjang dibuang sebelum teks dikirim. Nama anak tidak diminta.
- Tidak ada kekerasan: warga selalu melompat menghindar, tidak ada polisi/senjata/uang nyata/iklan.
- Curhat berat → Zetta mengarahkan ke orang dewasa tepercaya dan SAPA 129.
- Semua kemajuan hanya di `localStorage` perangkat itu.

## 4. Lingkar bermain

**Belajar → energi Zetta → kekuatan → menyelesaikan masalah kota → belajar.**
Setiap kekuatan memakai energi; energi pulih dari menjawab tantangan (dan perlahan dengan sendirinya, supaya anak tidak pernah buntu).
Bertanya memberi *kartu ilmu* untuk dikoleksi, jadi rasa ingin tahu ikut dihargai. Tingkat soal naik setelah dua benar beruntun dan turun setelah salah, dihitung per pelajaran.

## 5. Cerita: Misteri Kabut Glitch

Kota STEM ditenagai menara **Inti Nusa**. Suatu pagi delapan kristalnya padam dan sistem kota kacau satu per satu. Raka/Dina dan Zetta memperbaikinya, sambil mengumpulkan potongan pesan aneh.
Ternyata tidak ada penjahat: pengirimnya **Nol**, purwarupa Zetta yang tertinggal di pabrik tua dan meminta tolong. Penyelesaiannya adalah mengajari, bukan mengalahkan.

| # | Misi | STEM | Mekanik di dunia |
|---|---|---|---|
| 1 | Bangunkan Zetta | Rangkaian seri, kutub baterai | kumpulkan sel, rangkai, perintah pertama |
| 2 | Kebun yang Haus | Volume, siklus air, fotosintesis | isi tangki, turunkan hujan lalu cerah |
| 3 | Lampu Kota Kacau | KPK, algoritma | sinkronkan lampu, memprogram robot |
| 4 | Jembatan Cahaya | Pythagoras | hitung kabel, jembatan benar-benar terbentang |
| 5 | Malam Tanpa Listrik | Energi terbarukan | perbaiki turbin, susun bauran energi |
| 6 | Kurir Penyelamat | Kecepatan, jarak, waktu | hitung laju, lalu mengemudi |
| 7 | Sandi dari Nol | Biner, sandi geser | kode hanya menyala saat gelap |
| 8 | Peluncuran Bintang Nusa | Gaya, aksi–reaksi | roket gagal/naik sesuai hitungan |

## 6. Keputusan teknis

- three.js, dibundel esbuild menjadi **satu `index.html`** (pola yang sama dengan `vase-designer`). Hanya JEV yang memakai jaringan.
- Kota digabung per material dan memakai *instancing*; resolusi dan bayangan turun otomatis bila lambat.
- Gaya visual: *futurisme Nusantara* — gading, terakota, tosca laut; atap joglo, motif kawung, bukan kota neon gelap.
- Berkendara di lajur **kiri**, seperti di Indonesia.
