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
| Kepercayaan NPC, ingatan, syarat gerbang terbuka, akhir cerita | Kode di `src/story.js` |
| Kalimat NPC | Ditulis di `src/story.js` (JEV tidak membuat teks) |

## Bocoran jalan cerita

1. **Lewat surat:** dapatkan petunjuk daun dari Tito (sapa dulu, baru tanya), petik di bawah beringin, jelaskan gejala adik pada Bu Ratna, tunjukkan surat pada Pak Bram.
2. **Lewat kepercayaan:** yakinkan Pak Bram dengan jujur dan sopan sampai kepercayaannya sangat tinggi.

Dua ancaman pada Pak Bram berakhir di pos jaga. Lebih dari 30 ucapan, fajar tiba.

## Mengubah game

```bash
npm install && npm run build
```

Cerita dan dialog: `src/story.js`. Pertanyaan untuk JEV: `src/brain.js`. Dunia 3D: `src/world3d.js`.
