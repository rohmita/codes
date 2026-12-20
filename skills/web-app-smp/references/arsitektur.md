# Arsitektur kode

Satu file HTML, tanpa library dan tanpa build. Skrip ditulis polos (tidak diminifikasi) supaya guru atau Claude berikutnya bisa mengeditnya. Semua kode dalam satu blok `{ ... }` di akhir `<body>`.

## Daftar isi
1. Urutan bagian skrip
2. State & aksi
3. Model sains
4. Kaca pembesar partikel
5. Kanvas lab
6. Grafik
7. Penjelasan, misi, tabel
8. Loop & boot
9. Kesalahan yang pernah terjadi

## 1. Urutan bagian skrip
```
util ($, fmt, cl, sci, sup, bisect)
MODEL sains (fungsi murni: input → besaran)
STATE (DEF(), st, rows, done, hist, BK per objek)
KONTROL (dibangun dari array data + handler)
sync()            ← satu-satunya pembaru DOM teks
concept()         ← penjelasan dinamis
MISI (MS, checkM, renderMS) & TABEL (rows, renderTbl, salin)
PARTIKEL (mk, rebuild, reconcile, stepP, aturan reaksi)
WARNA (uni / indikator)
KANVAS (setupCv, ResizeObserver, drawLab, drawCol, drawChart, hover)
LOOP (requestAnimationFrame) & BOOT (claude.hot)
```

## 2. State & aksi
- `DEF()` mengembalikan state awal (fungsi, supaya tiap reset dapat objek baru).
- `st` hanya berisi data JSON (angka, string, array kecil) agar bisa disimpan `claude.hot.snapshot`.
- Setiap aksi pengguna: `hist.push(snapshot)` → ubah `st` → `reconcile/rebuild` partikel → `sync()` → `checkM()`.
- **Batalkan** = `hist.pop()`. **Atur ulang** = `st=DEF()`.
- Aksi bertahap (tetes demi tetes) memakai **antrean**: `queue` jumlah tetes, `emitAcc` laju; tetes jatuh secara visual dan perubahan kimia diterapkan **saat tetes menyentuh larutan** (`landDrop`). Lihat `examples/titrasi-lab.html`.
- Mulai "di tengah percobaan": saat boot tanpa data tersimpan, jalankan sebagian aksi (mis. 12 mL sudah ditambahkan) supaya grafik langsung berisi.

## 3. Model sains
- Hitung dari prinsip dasar, bukan tabel atau pendekatan kasar. Untuk asam-basa: **kesetimbangan muatan** diselesaikan dengan `bisect` pada log[H⁺] (fungsi monoton naik):
  - asam HA: `h + Na − Kw/h − C·Ka/(Ka+h) = 0` (asam kuat: suku terakhir = C)
  - basa B: `h + C·Kb/(Kb+oh) − oh = 0`
  - penyangga: `h + B/V − Kw/h − (T/V)·Ka/(Ka+h) = 0` dengan B = n A⁻ awal + n OH⁻ − n H⁺
  - garam: `h + kation(h) − Kw/h − anion(h) = 0`
- Penjelasan boleh menampilkan rumus pendekatan (√(Ka·C)), tetapi angka akhirnya dari model eksak dan ditandai "≈".
- Batasi rentang slider ke daerah yang realistis dan beri tahu batasnya lewat toast ("Batas simulasi: 10⁻⁸ M").

## 4. Kaca pembesar partikel
Lingkaran di kanvas yang memperlihatkan dunia molekul. Pola:
- Partikel `{t,x,y,vx,vy,op,age,die}` dalam koordinat lingkaran satuan (−1..1), gerak acak terbatas, memantul di r = 0,85.
- **Skala jujur**: tentukan skala (mis. 1 partikel = 0,1 mmol, atau 3 partikel per dekade log) dan tulis di caption bawah lingkaran.
- `rebuild(g)`: susun ulang dari state (dipakai saat ganti zat, batal, reset).
- `reconcile(g)`: sesuaikan jumlah secara halus (partikel baru muncul memudar, yang dibuang `die` lalu memudar) saat slider digeser.
- **Reaksi agen**: ion yang masuk mencari pasangan terdekat (percepatan ke target setelah 0,4–0,6 s); jika jarak < 0,13 → keduanya hilang, produk muncul + cincin kilat (`fl`) + label "H₂O" sesaat. Aturan berupa tabel, mis. `{H:['A','OH'], OH:['HA','H']}`.
- **Kesetimbangan dinamis**: setiap 1–2 s, satu pasangan bergabung kembali dan satu molekul lain terurai, supaya siswa melihat "bolak-balik".
- Jika jumlah sebenarnya terlalu kecil untuk terlihat (hidrolisis 1 dari 13.000 ion), gambarkan 1 dan tulis "digambar dibesar-besarkan" + jumlah aslinya.
- Ion penonton digambar redup. Batasi total partikel ±60 per lingkaran.

## 5. Kanvas lab
- `setupCv(canvas, box)` + `ResizeObserver` per kanvas; gambar dengan `devicePixelRatio` ≤ 2.
- Tata letak per kolom dihitung dari ukuran kanvas (`drawCol(g,x0,cw)`): judul 18px → lingkaran pembesar → caption 1–2 baris → baris alat (alat ukur, lampu) → gelas di dasar. Hitung `R` dari sisa tinggi agar tidak bertumpuk.
- Alat yang digambar mengikuti bentuk aslinya: buret bergaris 0–50 mL dengan meniskus & penunjuk bacaan, keran yang berputar saat terbuka, statif & klem, erlenmeyer di atas ubin putih + pengaduk magnet, pH meter digital (layar hijau), kertas lakmus, lampu uji daya hantar yang berpendar.
- Angka alat ukur bergerak halus ke nilai baru (`disp += (nilai − disp)·0,12`), seperti alat sungguhan.
- Efek kecil yang mengajarkan: kilat warna lokal saat tetes jatuh lalu hilang diaduk (titik akhir = warna menetap), riak permukaan, aliran saat menuang.
- Elemen kanvas yang bisa diklik (keran) punya hit-test dan kursor pointer.

## 6. Grafik
- Digambar ulang hanya bila `chartDirty` (bukan tiap frame).
- Sumbu dengan label satuan, grid tipis, garis acuan (pH 7 "netral").
- **Strip warna indikator** di sebelah sumbu pH (pengganti legenda).
- Kurva teoretis putus-putus (bisa dimatikan; disembunyikan bila mengungkap jawaban misteri), titik data siswa berwarna sesuai indikator, penanda posisi sekarang (lingkaran putih) dengan label nama objek.
- Penanda konsep: TE (hijau), ½TE pH = pKa (violet), titik akhir (pink), pita rentang indikator atau "daerah efektif pKa ± 1".
- Tooltip hover: garis vertikal + kotak nilai.
- Sumbu x log ditulis `1, 10⁻¹, 10⁻²…` dengan keterangan arah ("makin encer →").

## 7. Penjelasan, misi, tabel
Lihat `pedagogi.md` untuk isi. Teknis:
- `concept()` membangun `innerHTML` kartu konsep dari state; dipanggil di `sync()`.
- `MS=[[id, teks]]`; `checkM()` memeriksa kondisi setelah tiap aksi; misi selesai → toast hijau + centang.
- Tabel: `rows.push(...)` lewat tombol "Catat pengukuran" (atau otomatis per tetes untuk titrasi), tampil terbaru di atas, tombol "Salin data" menyalin TSV lewat `navigator.clipboard` (dalam handler klik, dengan try/catch).

## 8. Loop & boot
```js
const hot=window.claude?.hot;
hot?.snapshot?.(()=>({st,rows,done}));
function start(d){ fit kanvas; pulihkan st dari d bila ada; rebuild; sync; renderMS; renderTbl; requestAnimationFrame(frame) }
hot?.ready?hot.ready(start):start(hot?.data??{});
document.fonts?.ready.then(()=>{chartDirty=true});   // gambar ulang setelah font termuat
```
`frame()` dibungkus try/catch supaya satu error tidak menghentikan animasi.

## 9. Kesalahan yang pernah terjadi (cek sebelum selesai)
- Grafik tergambar dengan font serif karena digambar sebelum font termuat → `document.fonts.ready`.
- Label di kanvas saling tumpuk saat semua alat ukur dinyalakan → atur posisi tiap alat (lampu kiri, lakmus tengah, pH meter kanan) dan uji dengan semua toggle aktif.
- Label slider terlalu panjang menabrak tombol −/+ → nama pendek (“[Asam]”, “V asam”) + `text-overflow:ellipsis`.
- Baris pembacaan berantakan saat tag dan nilai dalam satu flex → pakai grid, tag `grid-column:1/-1`.
- Judul kolom kanvas terpotong di HP → versi pendek saat `narrow`.
- Tetes yang sudah di udara tetap masuk setelah berhenti otomatis → wajar (seperti lab nyata), sebutkan di panduan bila relevan.
