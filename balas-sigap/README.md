# Balas Sigap

Meja kerja chat pelanggan untuk kafe dan usaha kuliner. Tempel chat, JEV memilahnya, Anda membalas dari yang paling penting.

## Memakai

1. Buka `index.html` di browser, atau unggah file itu ke hosting (misalnya `https://taraka.id/balas/`).
2. Pilih **jenis usaha** di kanan atas: kafe (bawaan), kuliner/katering, toko baju, laundry, salon/barbershop, bengkel motor, atau usaha lain. Istilah, contoh layanan, templat balasan, dan contoh chat ikut menyesuaikan.
3. Isi tab **Usaha saya**: nama toko, jam buka, rekening, produk atau layanan, harga, dan ketersediaan. Ganti contoh dengan data asli, termasuk rekening.
4. Di WhatsApp: buka chat, **Ekspor chat**, **Tanpa media**, lalu tempel isinya. Bisa juga mengetik `Nama: pesan`, satu per baris. Cantumkan nomor, mis. `Budi (0812...): ...`, agar muncul tombol **Buka di WhatsApp**.
5. Tekan **Pilah pesan**. Periksa draf balasan, lalu salin atau kirim sendiri.

Aplikasi ini tidak pernah mengirim pesan sendiri.

## Khusus kafe dan kuliner

- **Pesanan beberapa menu** ("2 es kopi susu sama 1 nasi goreng") dihitung totalnya. Ini dibaca oleh aturan kode, bukan AI, jadi cocokkan dengan isi pesan. Singkatan yang dikenal: kopsus, nasgor, migor. Menu yang namanya mirip bisa terlewat.
- **Keamanan pangan** (sakit, muntah, diare, basi, benda asing) naik ke atas dengan peringatan.
- **Alergi dan halal** tidak dijawab otomatis; draf hanya menyatakan akan dicek ke dapur.
- **Reservasi** punya jenis dan draf balasan sendiri.
- **Ringkasan** menampilkan jumlah yang dipesan per menu pada pesanan yang belum selesai.

## Apa yang dipilah

| Hal | Sumber |
|---|---|
| Jenis pesan, urgensi, suasana hati, peluang beli, produk, perlu keputusan pemilik | JEV |
| Ciri penipuan | JEV, ditambah aturan pasti: file `.apk` dan kode OTP selalu ditandai |
| Urutan prioritas, stok habis, total harga, isi balasan | Aturan aplikasi dan templat Anda |

Jika JEV tidak terjangkau, pesan ditebak dari kata kunci dan diberi label "Tebakan kata kunci".

## Data dan privasi

- Data tersimpan di browser perangkat itu saja. Gunakan **Cadangkan data** untuk memindahkannya.
- Isi pesan dikirim ke JEV (Sumopod) untuk dipilah. Nama pengirim tidak dikirim. Nomor panjang dan email disamarkan, tetapi nama atau alamat di dalam isi pesan tetap terkirim.
- Penandaan penipuan hanya alat bantu. Pesan yang tidak ditandai belum tentu aman, jadi tetap cek mutasi rekening sebelum mengirim barang.
