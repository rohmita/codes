# Sistem desain web-learning-app

Tujuan visual: terasa seperti kursus interaktif premium. Bersih, cerah, ramah, dengan objek yang ingin disentuh. Latar tenang, **warna hanya untuk objek yang bisa dimanipulasi dan untuk umpan balik**, supaya mata pelajar tertuju ke hal yang penting.

## Tipografi

| Peran | Gaya |
|---|---|
| Keluarga | **Lexend** (Google Fonts, 400/500/600/700), cadangan `system-ui, sans-serif`. Lexend dirancang untuk mengurangi beban baca, cocok untuk pelajar. Untuk huruf non-Latin (Arab, Jepang, dsb.) tambahkan Noto Sans yang sesuai sebagai cadangan. |
| Judul langkah (h1) | `clamp(28px, 4.6vw, 44px)`, 700, line-height 1.08, letter-spacing -0.01em, kalimat biasa |
| Pengantar (.lead) | 17px, maks 65 karakter per baris |
| Isi | 16px / 1.55 |
| Pertanyaan (.q) | 18px, 600 |
| Persamaan/rumus besar (.eq) | `clamp(26px, 5vw, 40px)`, 700, istilah diwarnai sesuai objeknya |
| Angka besar (.big) | 44px, 700, warna `--a` |
| Label kecil, pil (.tag) | 14px, 600. Tidak ada yang di bawah 13px. |

Warnai istilah dalam teks dengan warna objek simulasinya (`<b class="ca">`, `<b class="cb">`), agar teks dan gambar terhubung.

## Peran warna

Ganti **nilai**, jangan ganti **peran**. Template memakai nama peran ini di mana-mana.

| Variabel | Peran | Default (Matematika) |
|---|---|---|
| `--band` / `--bandsh` | Pita header, tombol utama, bayangan tombol | `#2346ff` / `#1529b0` |
| `--a` / `--ad` | Objek utama: hal yang dicari/diubah (variabel, gaya, sel aktif) | `#ff6a3d` / `#d94a20` |
| `--b` / `--bd` / `--bink` | Objek kedua: satuan, pembanding, progres selesai, bintang | `#ffc531` / `#d99a00` / teks `#5a3d00` |
| `--pink` / `--pinksh` | Misi 🎯, tombol jebakan, fokus keyboard | `#ff3f86` / `#b8155a` |
| `--ok` / `--oksh` | Benar, tombol Lanjut aktif | `#0aa5a0` / `#067a76` |
| `--bad` | Salah | `#e5484d` |
| `--bg` / `--card` | Latar / kartu (terang, gelap) | `#f4f6ff`,`#0e1220` / `#fff`,`#171c2d` |
| `--soft` | Panggung simulasi, nampan, kartu ringkasan | `#eef1ff` / `#20263c` |

### Palet per mata pelajaran (pilih satu, tempel ke `:root`)

Pertahankan `--pink`, `--ok`, `--bad` dan latar. Ubah pita dan objek agar tiap mata pelajaran punya identitas.

| Mata pelajaran | `--band` (+sh) | `--a` (+d) | `--b` (+d, ink) | Alasan |
|---|---|---|---|---|
| Matematika (default) | `#2346ff` `#1529b0` | oranye `#ff6a3d` `#d94a20` | kuning `#ffc531` `#d99a00` `#5a3d00` | biru tenang + objek hangat yang kontras |
| Fisika | `#1b2a6b` `#0e1640` | oranye listrik `#ff7a1a` `#cc5a00` | biru langit `#4cc3ff` `#1a8fc7` `#04324a` | energi & cahaya di atas biru malam |
| Kimia | `#6a2cff` `#4514b8` | merah muda atom `#ff4f9a` `#c71f6a` | toska `#20c4b8` `#108c83` `#033a36` | warna larutan dan indikator |
| Biologi | `#0f7a5c` `#08503c` | hijau daun `#43c16b` `#2a8a49` | kuning serbuk `#ffcf3a` `#cc9a00` `#4a3800` | kehidupan yang tumbuh |
| Ekonomi | `#0d3b66` `#06223d` | hijau uang `#1fae6a` `#14784a` | emas `#f5b70a` `#b88600` `#4a3600` | uang, untung, emas |
| Bahasa | `#c2185b` `#880e40` | ungu `#7b5cff` `#5236d1` | kuning pena `#ffc531` `#d99a00` `#5a3d00` | ekspresif dan hangat |
| Informatika | `#111827` `#000000` | cyan `#00b8d9` `#00809a` | magenta `#ff4fd8` `#c21fa3` `#4a0a3d` | terminal dan piksel |
| Geografi | `#00618a` `#003f5c` | cokelat tanah `#c2763a` `#8f5222` | biru laut `#43b0f1` `#1a7fb8` `#032f48` | daratan dan lautan |

Saat `--b` gelap atau dingin (mis. biru), sesuaikan `--bink` agar teks di atasnya tetap kontras (≥ 4.5:1).

## Bentuk dan kedalaman

- Kartu: radius 24px, bayangan lembut `0 18px 40px -24px rgba(20,30,90,.35)`.
- Tombol: radius 14px, tinggi minimal 48px, **bibir bawah** `box-shadow:0 4px 0 <warna lebih gelap>`. Saat ditekan turun 3px. Ini memberi rasa fisik.
- Opsi pilihan ganda: radius 16px, garis 2px, bibir 3px; benar → garis toska + latar toska 14%; salah → garis merah + getar 0.4s lalu nonaktif.
- Objek simulasi: diberi bayangan dalam di bawah (`inset 0 -4px 0 <warna gelap>`) supaya terlihat seperti ubin/koin yang bisa dipegang.
- Panggung simulasi (`.stage`, `.strip`, `.pool`): latar `--soft`, radius 18-20px, tanpa garis.
- Nampan tujuan seret: garis putus 3px, menyala `--soft` saat item melayang di atasnya.

## Gerak

| Gerak | Nilai | Makna |
|---|---|---|
| Kartu masuk | naik 12px + pudar, 0.35s | langkah baru |
| Simulasi bereaksi | `cubic-bezier(.3,1.4,.5,1)` 0.7s (pegas) | benda fisik punya massa |
| Salah | getar horizontal 0.4s | "bukan itu" tanpa menghukum |
| Lanjut aktif | denyut skala 1.04, 1.6s | ajakan lanjut |
| Langkah selesai | confetti 28 keping dari tombol Lanjut | hadiah kecil |

Semua gerak mati di `prefers-reduced-motion: reduce` (sudah ada di template).

## Tata letak

- Lebar konten 860px, gutter 16px, kartu tunggal di tengah.
- Header: pita penuh lebar dengan logo kotak 34px (huruf/simbol topik, mis. `x`, `π`, `⚡`, `H₂O`), judul pelajaran, "Langkah n dari N", dan segmen progres (putih = sekarang, kuning `--b` = selesai, transparan = belum). Segmen yang sudah terbuka bisa diklik.
- Bilah bawah tetap: Kembali (ghost) – pesan status – Lanjut.
- Simulasi utama mengisi 35-55% layar pertama; SVG pakai `viewBox` dan `width:100%`, `max-height:46vh`.
- Pada ≤ 560px pesan status di bilah bawah disembunyikan; grid opsi dan nampan otomatis turun jadi satu kolom.

## Mode gelap

Gunakan `light-dark()` pada token latar/teks. Pita header menggelap sedikit. Objek (`--a`, `--b`) tetap sama: warna cerah justru menonjol di latar gelap. Teks umpan balik memakai varian terang (`#7fe3de`, `#ffb0b2`).
