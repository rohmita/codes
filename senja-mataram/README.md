# Senja Mataram

Game aksi dunia terbuka 3D orisinal berlatar kota Yogyakarta. Satu berkas `index.html`, jalan offline.
Tokoh, cerita, nama toko, musik, dan bentuk kendaraan semuanya karya sendiri; tata kota adalah interpretasi bebas, bukan peta akurat.

    npm install
    npm run build     # merakit src/ menjadi index.html

| Berkas | Isi |
|---|---|
| `src/city.js`, `landmarks.js` | jaringan jalan, ruko, kampung, Tugu, Kraton, alun-alun, candi |
| `src/tex.js`, `mat.js`, `sky.js`, `ao.js` | tekstur prosedural, material, langit, ambient occlusion |
| `src/human.js`, `vehicle.js` | manusia berkerangka, kendaraan, fisika mengemudi |
| `src/game.js`, `missions.js` | lalu lintas, warga, polisi, pemain, delapan misi, ngojek |
| `src/audio.js`, `ui.js`, `main.js` | bunyi sintesis, HUD, input, loop render |

Parameter URL: `?q=0|1|2` untuk kualitas Hemat, Tinggi, Ultra.
