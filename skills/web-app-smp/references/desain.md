# Sistem desain seri lab

Semua app satu seri harus terlihat bersaudara. Salin `<style>` dari `assets/template-lab.html` apa adanya, lalu ubah hanya yang disebut di bawah.

## Daftar isi
1. Suasana & token warna
2. Tipografi
3. Tata letak (desktop, tablet, HP)
4. Komponen
5. Warna objek sains (konsisten antar-app)
6. Yang dihindari

## 1. Suasana & token warna
Meja lab malam: latar navy gelap dengan kilau radial, grid tipis 40px di panel simulasi, tinta hampir putih.

| Token | Nilai | Dipakai untuk |
|---|---|---|
| `--bg` | `#080e1b` | latar halaman |
| `--panel` | `rgba(13,22,40,.92)` | kartu, pil, panel kontrol |
| `--panel2` | `#16223a` | tombol biasa |
| `--line` / `--line2` | slate 18% / 32% | garis tepi |
| `--ink` | `#eef3fb` | teks utama |
| `--mute` | `#9aabc3` | label kecil, keterangan |
| `--accent` | `#2a8ee0` | tombol utama, toggle aktif |

Setiap app punya **satu warna identitas** untuk logo dan segmen mode (mis. TitrasiLab pink `#e0457f`, Lab pH kuning `#facc15` dengan logo gradien skala pH, Lab Konjugasi hijau `#16a34a`). Warna ini juga dipakai di kartu beranda.

## 2. Tipografi
- UI: **Plus Jakarta Sans** 500–800 (Google Fonts). Body 15px, judul kartu 19px, judul dialog 26px.
- Angka & rumus: **JetBrains Mono** 600–700. Semua nilai terukur (pH, mL, mmol) pakai `.mono`.
- Angka berformat Indonesia: `toLocaleString('id-ID')` → koma desimal (1,00). Notasi ilmiah: `1,3 × 10⁻³` (fungsi `sci`).
- Label kalimat biasa (huruf besar hanya di awal). Tidak ada label huruf kapital semua.

## 3. Tata letak
Urutan vertikal, sama di semua app:
1. **Bar atas**: pil logo + segmen mode (kiri), segmen pilihan/ikon (kanan): batalkan, atur ulang, bunyi (opsional), panduan.
2. **Panggung** (`.stage`, tinggi `clamp(480px, 100svh − 120px, 760px)`): dua panel berdampingan.
   - Kiri `.pane.lab`: baris pembacaan (`.ro`) → kanvas lab → baris aksi (`.foot`).
   - Kanan `.pane.chartp`: judul grafik (`.chd`) → kanvas grafik → strip petunjuk/daerah.
3. **Kontrol** (`.ctrl`): kartu per objek (Gelas A / Gelas B) dengan garis kiri berwarna objek, atau kartu "zat" + kartu "aksi".
4. **Belajar** (`.learn`, 3 kolom): Konsep dinamis (lebar) · Misi · Tabel data.

Responsif:
- ≤1200px: kartu konsep penuh, misi & tabel berdua.
- ≤900px: panggung bertumpuk, kanvas lab `min(70svh,560px)`, grafik `min(50svh,380px)`.
- ≤700px: kanvas lab `aspect-ratio:.9`, kontrol 1 kolom; di kanvas pakai label pendek bila kolom < 300px (`narrow`).

## 4. Komponen
- **Pil** `.pill` membungkus kelompok tombol. **Segmen** `.seg` dengan `--c` per segmen; tombol aktif berwarna penuh + bayangan.
- **Tombol** `.btn` tinggi 44px; varian: `.pri` (biru), `.acid` (merah tua), `.base` (biru tua), `.drop` (pink), `.small` 36px.
- **Ikon** `.ib` 40×40, SVG garis 18px `stroke-width 2–2.2`.
- **Slider**: `<input type=range>` dengan `--c` (warna) dan `--p` (persen isi) diperbarui di `sync()`. Selalu ada `<output>` mono di kanan label dan tombol −/+ bila nilainya perlu presisi.
- **Chip zat** `.sps button` dengan `<em>` keterangan kecil (kuat/lemah, pKa).
- **Toggle** (switch) untuk alat bantu tampilan; atau `.chip` bulat untuk alat ukur yang bisa dinyalakan bersamaan.
- **Toast** di tengah atas kanvas lab: info 2,3 detik; `.ok` hijau 3,6 detik untuk misi/titik akhir.
- **Kotak rumus** `.fx`: latar hitam, garis kiri warna objek, rumus dengan angka siswa, hasil akhir di `<i>` pink.
- **Kotak perbandingan** `.cmp`: satu kalimat temuan bernomor (“Gelas A … 75 kali lebih besar”).
- **Batang** `.bars .br`: neraca jumlah (mmol) dengan lebar %, label kiri, angka kanan.
- **Pohon keputusan** `.tree`: 2–3 kotak alasan + kotak hasil berwarna.
- **Dialog panduan** `<dialog>`: “Cara memakai” + “Konsep kunci” + pintasan; tombol “Mengerti”.

## 5. Warna objek sains (pakai yang sama di semua app)
| Objek | Warna |
|---|---|
| Gelas/objek A | amber `#f5a524` |
| Gelas/objek B | violet `#a78bfa` |
| H⁺ / asam / HCl | rose `#fb7185` (tombol `#9f1239`) |
| OH⁻ / basa / NaOH | sky `#38bdf8` (tombol `#075985`) |
| Molekul utuh HA | amber dengan bulatan H rose kecil |
| Anion / basa konjugasi | hijau `#34d399` dengan cincin putih |
| Ion penonton (Na⁺, Cl⁻) | redup 50% |
| H₂O terbentuk | putih kebiruan + 2 bulatan pink, memudar, label "H₂O" |
| Titik ekuivalen / sukses | hijau `#34d399` |
| Titik akhir / fenolftalein | pink `#f472b6` / `#ec4899` |
| Warna larutan | fungsi indikator (universal, PP, MR, BTB) — lihat `uni()` |

Untuk topik non-kimia, petakan dengan logika yang sama: dua objek pembanding = amber & violet, besaran "positif/masuk" = rose, "negatif/keluar" = sky.

## 6. Yang dihindari
Tema terang terpisah, gradien ungu besar, emoji sebagai ikon, label kapital semua, angka 01/02/03, warna acak per elemen, teks < 11px di kanvas, tabel tanpa satuan.
