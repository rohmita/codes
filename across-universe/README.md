# Across The Universe, tipografi kinetik surealis

Buka `across-universe.html` di Chrome atau Edge. Satu berkas, jalan luring, tanpa server.

- **Lirik**: tempel dari papan klip, unggah atau jatuhkan `.txt`/`.lrc`, satu baris per kalimat; baris pertama yang diikuti baris kosong menjadi judul. Adegan dipilih dari kata kuncinya (`RULES` di `src/scenes.js`). Bawaannya puisi contoh; lirik lagu tidak disertakan.
- **Sinkron**: ketuk-sinkron, geser, atur per baris, impor/ekspor LRC.
- **Suara**: efek disintesis dari linimasa; lagu sendiri bisa ditambahkan.
- **Ekspor**: MP4 (WebCodecs), PNG, WAV. Tanpa WebCodecs, rekaman waktu nyata.

Sunting `src/`, lalu jalankan `python3 build.py`. Semua font berlisensi terbuka dari Fontsource; mp4-muxer berlisensi MIT.
