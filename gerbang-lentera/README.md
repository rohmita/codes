# Gerbang Lentera

Game petualangan 3D di browser. Adikmu demam, obatnya ada di balik gerbang desa yang ditutup sampai fajar. Tidak ada pilihan jawaban: pemain mengetik kalimat sendiri, JEV membaca niat dan ketulusannya, lalu warga desa bereaksi.

## Memainkan

Buka `index.html` di browser (perlu internet untuk JEV), atau unggah file itu saja ke hosting, misalnya `https://taraka.id/gerbang/index.html`.

- Jalan: WASD, tombol panah, atau ketuk tanah
- Bicara atau memetik: E, tombol di layar, atau ketuk orangnya
- Putar pandangan: geser layar. Zoom: roda mouse
- **Pikiran NPC**: memperlihatkan bagaimana JEV membaca ucapan

## Alamat API

Ada di bagian bawah `index.html`:

```js
window.JEV_CONFIG = { url: 'https://taraka.id/api/jev.php', token: '' };
```

Jika API tidak terjangkau, game tetap jalan dengan pembaca kata kunci sederhana ("otak cadangan").

## Pembagian tugas

| Bagian | Diputuskan oleh |
|---|---|
| Niat, ketulusan, topik, menyebut sakit/gejala, klaim palsu | JEV (satu panggilan per ucapan) |
| Jawaban teka-teki, empati, siapa yang dituduh dan alasannya | JEV (pertanyaan tambahan pada NPC tertentu) |
| Kepercayaan NPC, ingatan, syarat gerbang terbuka, akhir cerita | Kode di `src/story.js` dan `src/missions.js` |
| Kalimat NPC | Ditulis di dua file itu (JEV tidak membuat teks) |

## Warga dan misi

| Warga | Tempat | Misi | Hadiah |
|---|---|---|---|
| Pak Bram | gerbang | membuka gerbang (tujuan utama) | |
| Bu Ratna | tenda barat | surat tabib | surat |
| Tito | sumur | tempat daun, saksi kentongan | petunjuk |
| Mbah Karso | beringin | tiga teka-teki | lencana dongeng |
| Bu Sari | warung dekat gerbang | hibur, lalu cari kucingnya | wedang jahe |
| Jaka | pos ronda | kentongan yang hilang | jaminan peronda |

Hadiah dari tiga misi terakhir menaikkan kepercayaan Pak Bram.

## Bocoran jalan cerita

Lewati bagian ini jika ingin bermain dulu.

- **Surat:** sapa Tito lalu tanya daun, petik di bawah beringin, jelaskan gejala adik pada Bu Ratna, tunjukkan surat pada Pak Bram.
- **Dibela Warga:** selesaikan minimal dua misi warga, lalu jelaskan pada Pak Bram bahwa adikmu sakit.
- **Pahlawan Desa:** selesaikan tiga misi warga, lalu tunjukkan surat.
- **Dipercaya:** yakinkan Pak Bram dengan jujur sampai kepercayaannya sangat tinggi.
- **Teka-teki:** bayangan, lubang, kendi atau botol.
- **Belang:** ada di belakang tenda tabib, setelah Bu Sari bercerita.
- **Kentongan:** kumpulkan sedikitnya dua bukti (sumur, pos ronda, kambing, Tito), lalu sebut kambing beserta buktinya.

Dua ancaman pada Pak Bram berakhir di pos jaga. Lebih dari 45 ucapan, fajar tiba.

## Mengubah game

```bash
npm install && npm run build
```

Cerita dan dialog: `src/story.js` dan `src/missions.js`. Pertanyaan untuk JEV: `src/brain.js`. Dunia 3D: `src/world3d.js`.
