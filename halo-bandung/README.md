# Halo Bandung!

Gim dunia terbuka 3D di peramban, berlatar Kota Bandung. Karya asli: genrenya sama dengan gim kota terbuka lain, tetapi tokoh, misi, tampilan, dan suaranya dibuat sendiri.

**Main:** buka `index.html` (satu berkas, bisa luring). **Bangun ulang:** `npm install && node build.mjs`.

## Analisis: apa yang membuatnya terasa Bandung

| Temuan | Keputusan di gim |
|---|---|
| Jalan Bandung tidak berpola kotak dan banyak yang satu arah (Asia Afrika, Braga, Merdeka) | Memakai peta asli skala 1:1, kira-kira 3 x 5,3 km dari Kebon Kalapa sampai Simpang Dago, termasuk arah jalannya. Melawan arus ditegur, dan polisi bisa menilang |
| Kota ini cekungan yang dikelilingi gunung dan menanjak ke utara | Ketinggian tanah dan garis langit pegunungan dihitung dari data elevasi |
| Angkot berwarna menurut trayek, duduk 7-5, ngetem, bilang "kiri" | Trayek berwarna sendiri, 12 kursi yang terisi satu per satu, ngetem membuat penumpang kesal, penumpang minta turun, setoran dan kepuasan |
| Landmark dikenali dari siluetnya | Gedung Sate, Gasibu, Monju, Masjid Raya dan Alun-alun, Gedung Merdeka, Pasupati, huruf DAGO, Katedral dimodelkan khusus; gedung lain mengikuti denah aslinya |
| Kehidupan jalanan: jajanan, hujan sore, kabut pagi, motor | Batagor, seblak, surabi, cuanki, dan lainnya; hujan lebih sering pada sore hari; kabut pagi; ojeg untuk pindah cepat; ungkapan Sunda; 16 angklung tersembunyi |

## Yang asli dan yang rekaan

- **Dari data:** jalan, nama jalan, arah, denah sekitar 47.000 bangunan, taman, sungai, rel, ketinggian tanah.
- **Perkiraan:** sebagian besar tinggi bangunan, muka bangunan, letak pohon dan tiang, lampu lalu lintas. Jalur trayek dihitung sebagai rute terpendek antara titik yang dilalui, bukan salinan daftar resmi Dishub. Warna trayek St. Hall - Gasibu juga perkiraan.
- **Rekaan:** nama toko, tokoh, misi, tarif, dan denda.

## Isi kode

- `src/world.js` medan, jalan, bangunan, shader, tabrakan
- `src/landmarks.js`, `src/models.js` landmark, kendaraan, orang
- `src/main.js` aturan main, lalu lintas, kamera, antarmuka
- `src/story.js` misi, jajanan, ungkapan
- `src/audio.js` suara, semuanya disintesis
- `src/map.js` peta hasil olahan `tools/get.py`, `tools/dem.py`, `tools/prep.py`

## Sumber

- Peta: © kontributor [OpenStreetMap](https://www.openstreetmap.org/copyright), lewat [Overture Maps](https://overturemaps.org/), lisensi ODbL. Elevasi: Terrain Tiles di AWS.
- Angkot: [warna trayek, IDN Times](https://www.idntimes.com/travel/tips/warna-angkot-di-bandung-dan-rutenya-c1c2-01-3kz8p-ffbzph), [kursi 7-5, detikJabar](https://www.detik.com/jabar/berita/d-6259310/merekam-keceriaan-di-antara-kursi-7-5-angkot-bandung), [kebiasaan tarif, Mojok](https://mojok.co/terminal/kesalahan-angkot-di-bandung-yang-bikin-penumpang-mengelus-dada/)
- Landmark: [Gedung Sate](https://en.wikipedia.org/wiki/Gedung_Sate), [Masjid Raya](https://en.wikipedia.org/wiki/Grand_Mosque_of_Bandung), [Pasupati, detikJabar](https://www.detik.com/jabar/berita/d-5964146/6-fakta-jalan-layang-prof-mochtar-kusumaatmadja-di-bandung)
- Jalan Asia Afrika satu arah: [Mojok](https://mojok.co/terminal/sisi-gelap-jalan-asia-afrika-bandung-yang-katanya-romantis/)
