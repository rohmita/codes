# Analisis: Halo, Jakarta

Game open-world 3D orisinal berlatar Jakarta, orang ketiga, berjalan di browser.

## 1. Apa yang membuat kota ini terasa "Jakarta"

| Unsur | Ciri yang ditangkap | Di dalam game |
|---|---|---|
| Arah lalu lintas | Jalur **kiri**, setir di kanan | Semua kendaraan AI dan posisi pengemudi |
| Komposisi jalan | Motor jauh lebih banyak daripada kendaraan lain, sering menyelip di tepi lajur | Separuh lalu lintas adalah motor |
| Angkutan khas | Bajaj biru berbahan gas (bajaj oranye sudah diganti), angkot dengan pintu samping terbuka, bus di jalur khusus dengan halte di median, ojek daring berjaket seragam, kereta layang | Bajaj, angkot, bus "TransKota", ojek "OjekKita", kereta di jalur layang |
| Kaki lima | Gerobak dan warung tenda di trotoar, spanduk bergambar lele dan ayam | Gerobak bakso, es doger, kerak telor, warung pecel lele |
| Kampung | Rumah rapat warna-warni, genteng merah dan seng, toren air oranye, kabel semrawut, jemuran, pohon pisang | Blok kampung dengan gang yang bisa dilewati |
| Cuaca | Panas berkabut, sore keemasan, hujan lebat tiba-tiba, banjir di bantaran kali | Siklus siang-malam, hujan, jalan basah, banjir |
| Suara | Klakson, deru motor, hujan, klakson bus bernada | Audio sintetis, klakson bus melodi buatan sendiri |

## 2. Bangunan dan tempat

- **Monas**: tugu di atas pelataran cawan, lidah api emas di puncak, total sekitar 132–137 m (sumber berbeda). Di game: 133 m, bisa naik ke puncak.
- **Masjid Istiqlal dan Katedral**: berseberangan. Kubah besar dan menara tunggal; dua menara runcing bergaya neo-gotik. Keduanya dibuat bersebelahan.
- **Kota Tua**: balai kota kolonial berdinding putih, jendela tinggi berdaun, atap genteng, kubah kecil; di pelataran ada sepeda onthel sewaan.
- **Glodok**: gapura merah beratap hijau, ruko, lampion.
- **Sudirman–Thamrin**: menara kaca, bundaran berair mancur, jembatan penyeberangan berlampu.
- **Senayan**: stadion oval beratap cincin.
- **Sunda Kelapa**: kapal pinisi berjejer di dermaga.

Bentuk bangunan disederhanakan dan peta dipadatkan (sekitar 1 × 1,3 km). Patung di bundaran sengaja memakai **desain sendiri** (tugu bunga melati), bukan tiruan patung aslinya. Semua merek fiktif.

## 3. Pakaian

| Tokoh | Busana |
|---|---|
| Pria Betawi | Baju sadariah (koko longgar lengan panjang) dengan celana batik, peci, sarung di bahu |
| Jawara/pendekar | Setelan pangsi gelap, sabuk hijau, peci |
| Perempuan Betawi | Kebaya encim, kain batik, selendang/kerudung |
| Warga kota | Kemeja batik, hijab, kaus, seragam SD merah-putih dan SMA putih-abu |
| Pedagang | Kaus dan caping |
| Pengemudi ojek | Jaket seragam dan helm |

**Ondel-ondel**: boneka raksasa berpasangan, rambut berupa "kembang kelapa", wajah laki-laki umumnya merah dan perempuan putih (pengetahuan umum; tidak terkonfirmasi oleh pencarian saya).

## 4. Desain permainan

Dua tokoh yang bisa ditukar: **Raka** (pulang kampung, jadi pengemudi ojek) dan **Sari** (penerus warung kerak telor). Konflik: pengembang serakah ingin menggusur kampung dan membawa kabur ondel-ondel sanggar Babe tepat sebelum perayaan hari jadi kota.

Misi dibuat berbeda-beda cara mainnya: antar penumpang, antar makanan sebelum dingin, kejar copet jalan kaki, narik angkot, evakuasi banjir, balapan bajaj, kejar truk, dan pesta malam dengan kembang api.

## 5. Teknik

- **three.js** dengan material PBR, bayangan lembut, pantulan lingkungan dari langit, bloom, dan color grading.
- Semua model, tekstur, dan musik dibuat oleh kode (prosedural), sehingga hasil akhirnya **satu file HTML** tanpa aset luar.
- Geometri statis digabung per material dan per petak agar ringan.

## Batas yang realistis

Gaya visualnya realistis-bergaya (stylized). Kualitas foto-realistis kelas AAA butuh aset buatan seniman dan tim besar; itu di luar jangkauan game browser satu file.

## Sumber

- [Bangunan ikonik Jakarta (Culture Trip)](https://theculturetrip.com/articles/20-must-visit-attractions-jakarta)
- [Lima model baju adat Betawi (Liputan6)](https://www.liputan6.com/citizen6/read/5527197/5-model-baju-adat-betawi-identitas-dki-jakarta)
- [Baju sadariah (Merah Putih)](https://www.merahputih.com/post/read/sadariah-yang-selalu-dipakai-pria-betawi)
- [Bajaj di ibu kota (Tirto)](https://tirto.id/bajaj-di-ibu-kota-hidup-segan-mati-tak-mampu-c6Hs)
- [Transportasi Jakarta dari masa ke masa (Jakarta Smart City)](https://smartcity.jakarta.go.id/en/blog/transportasi-jakarta-dari-masa-ke-masa)
