# Cara Memakai Panduan Ini {kicker="BAGIAN AWAL"}

Skill adalah berkas petunjuk yang dibaca Claude saat tugasnya cocok. Koleksi **wondelai/skills** meringkas kerangka kerja dari buku bisnis, desain, dan rekayasa perangkat lunak menjadi petunjuk semacam itu. Anda tidak perlu hafal isi bukunya. Cukup ceritakan masalah Anda, dan Claude memakai pertanyaan serta daftar periksa dari buku tersebut.

:::analogy Seperti memanggil konsultan
Tanpa skill, Anda bertanya kepada teman yang pintar. Dengan skill, teman itu datang membawa lembar kerja seorang ahli: apa yang harus ditanyakan dulu, kesalahan yang sering terjadi, dan cara menilai hasilnya.
:::

:::stats
- 67 | Skill
- 10 | Kategori
- 15 | Perjalanan terpandu
:::

## Tokoh contoh: Kedai Kopi Senja

Hampir semua contoh memakai cerita yang sama. **Sari** punya kedai kopi kecil, sebuah situs web, dan aplikasi pesan-antar sederhana buatan adiknya. Dengan satu cerita, Anda bisa melihat beda tiap skill pada masalah yang berdekatan.

:::note Tentang contoh
Kalimat di kotak "Ketik ini" boleh Anda salin. Bagian "Yang Anda dapat" adalah gambaran dari isi skill, bukan rekaman hasil percakapan. Jawaban nyata bergantung pada data yang Anda berikan.
:::

## Memasang

Pilih satu cara. Di Claude Code, daftarkan marketplace lalu pasang kategori yang dibutuhkan:

```bash Claude Code
/plugin marketplace add wondelai/skills
/plugin install ux-design@wondelai-skills
```

Atau lewat skills.sh, seluruhnya maupun satu per satu:

```bash Terminal
npx skills add wondelai/skills --all --global
npx skills add wondelai/skills/mom-test --global
```

Nama paket kategori: `product-strategy`, `ux-design`, `marketing-cro`, `sales-influence`, `product-innovation`, `strategy-growth`, `team-motivation`, `code-craftsmanship`, `systems-architecture`, `metaskills`.

:::tip Pasang seperlunya
Setiap skill menambah deskripsi ke konteks sesi. Memasang dua atau tiga kategori yang benar-benar dipakai membuat Claude lebih mudah memilih skill yang tepat.
:::

## Memanggil

Ada dua cara. Sebut nama skill dengan garis miring (`/mom-test`), atau ceritakan masalahnya dengan bahasa biasa. Jika lewat marketplace, nama bisa berawalan nama paket.

@figure figures/alur.html | Gambar 1. Empat langkah memakai skill

## Rumus permintaan yang baik

{.compare}
| Terlalu umum | Jelas dan berguna |
|---|---|
| Bantu perbaiki web saya. | /cro-methodology Halaman pesan online Kopi Senja dikunjungi 900 orang sebulan, hanya 18 yang memesan. Cari tahu sebabnya. |
| Bikin kode lebih rapi. | /clean-code Fungsi hitungTotal di order.js panjangnya 120 baris. Pecah tanpa mengubah hasilnya. |

Isi permintaan dengan empat hal: **skill**, **situasi**, **angka atau berkas nyata**, dan **hasil yang Anda mau**.

## Peta cepat: mulai dari masalah

{.key widths=55,45}
| Kalau Anda berkata… | Buka |
|---|---|
| "Saya punya ide usaha, belum tahu laku atau tidak." | `mom-test`, `create-business` |
| "Pengunjung web banyak, yang beli sedikit." | `cro-methodology` |
| "Tampilan aplikasi saya kelihatan amatir." | `refactoring-ui` |
| "Orang mendaftar lalu hilang." | `improve-retention` |
| "Harga saya kemahalan atau kemurahan?" | `monetizing-innovation` |
| "Saya takut mengubah kode lama." | `working-with-legacy-code` |
| "Tim sibuk terus, hasilnya tidak terasa." | `high-output-management` |
