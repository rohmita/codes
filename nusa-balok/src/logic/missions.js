// Teks misi, tebakan, petunjuk tiga tingkat, bekal, dan pembahasan.
import { TEMPAT } from './generate.js';

export const MISI = [
  {
    id: 'm1', no: 1, judul: 'Alat Pertama', materi: 'Sifat bahan: kekerasan',
    cerita: 'Batu besar tidak bisa digali dengan tangan. Kita perlu alat!',
    tujuan: 'Bandingkan kekerasan bahan dengan Uji Gores, lalu rakit beliung dari kayu dan mata alat yang lebih keras daripada kayu.',
    penanda: { x: 46, y: 10, z: 80 },
    tebak: { tanya: 'Mana bahan yang paling keras?', pilihan: ['Kayu', 'Batu', 'Tanah liat', 'Daun'], benar: 1 },
    petunjuk: [
      'Alat hanya bisa memotong bahan yang tidak lebih keras daripada mata alatnya. Jadi, cari tahu dulu mana yang lebih keras.',
      'Pungut kayu dari pohon dan batu lepas di pantai. Buka Tas, lalu pilih Uji Gores. Goreskan satu bahan ke bahan lain.',
      'Kumpulkan 1 batu dan 1 kayu. Di Tas, pilih Rakit Beliung dengan mata batu.',
    ],
    bahas: 'Kekerasan adalah kemampuan bahan menahan goresan. Bahan yang lebih keras menggores bahan yang lebih lunak. Manusia purba memilih batu untuk mata kapak karena alasan ini. Keras tidak sama dengan kuat: kaca keras tetapi mudah pecah (getas).',
    batasBintang: 'Bintang 3 bila beliung pertama langsung berhasil.',
  },
  {
    id: 'm2', no: 2, judul: 'Rakit Pengangkut', materi: 'Massa jenis dan gaya apung',
    cerita: 'Peti perbekalan seberat 1.500 kg harus dibawa lewat laut. Buatkan rakit yang sanggup!',
    tujuan: 'Susun rakit di air dalam daerah berpelampung di teluk timur, lalu tekan Uji Rakit.',
    penanda: { x: TEMPAT.zonaRakit.x0 + 4, y: 9, z: 80 },
    tebak: { tanya: 'Paling sedikit berapa balok kayu agar rakit sanggup mengangkat 1.500 kg?', pilihan: ['2', '4', '8', '12'], benar: 1 },
    petunjuk: [
      'Benda terapung bila massa seluruhnya tidak lebih besar daripada massa air yang dipindahkannya. 1 m³ air = 1.000 kg.',
      '1 balok kayu bermassa 600 kg dan bisa memindahkan 1.000 kg air. Berapa sisa daya angkutnya? Kalikan dengan jumlah balok.',
      'Tiap balok kayu sanggup mengangkat 400 kg tambahan. Susun 4 balok kayu di air (2 × 2), jangan menempel ke dermaga.',
    ],
    bahas: 'Hukum Archimedes: zat cair memberi gaya ke atas sebesar berat zat cair yang dipindahkan. Kayu (600 kg/m³) lebih ringan daripada air (1.000 kg/m³) sehingga tiap 1 m³ kayu menyisakan daya angkut 400 kg. Kapal baja bisa terapung karena berongga: massa jenis rata-ratanya lebih kecil daripada air.',
    batasBintang: 'Bintang 3 bila rakit memakai paling banyak 5 balok.',
  },
  {
    id: 'm3', no: 3, judul: 'Jembatan Ngarai', materi: 'Kekuatan struktur',
    cerita: 'Di seberang ngarai ada kebun dan batu bagus. Jaraknya 12 meter.',
    tujuan: 'Bangun jembatan yang bisa dilalui dari tebing barat ke tebing timur. Pakai batu sesedikit mungkin.',
    penanda: { x: 61, y: 15, z: 49 },
    tebak: { tanya: 'Berapa balok kayu bisa menjulur dari tepi tanpa tiang sebelum runtuh?', pilihan: ['2', '5', '8', '12'], benar: 1 },
    petunjuk: [
      'Setiap bahan punya batas panjang gantung. Coba julurkan satu bahan dari tebing dan hitung sampai runtuh.',
      'Kayu bisa menjulur 5 balok dari tiap tebing. 5 + 5 belum 12, jadi perlu tiang di tengah. Ingat: kayu yang terendam air akan terangkat.',
      'Buat tiang di tengah ngarai: 1 balok batu di dasar sungai (terendam), lanjutkan dengan kayu sampai setinggi tebing. Lalu julurkan geladak kayu dari kedua tebing.',
    ],
    bahas: 'Batu sangat kuat ditekan tetapi lemah ketika dibentang, sedangkan kayu lentur dan tahan tarik. Karena itu tiang cocok dari batu dan bentang dari kayu atau logam. Tiang memperpendek bentang. Bagian tiang yang terendam harus lebih berat daripada air agar tidak terangkat.',
    batasBintang: 'Bintang 3 bila jembatan memakai paling banyak 2 balok batu.',
  },
  {
    id: 'm4', no: 4, judul: 'Rahasia Tungku', materi: 'Perubahan zat dan metode ilmiah',
    cerita: 'Kita perlu kaca dan logam untuk mesin. Tidak ada yang tahu resepnya. Kita harus menelitinya.',
    tujuan: 'Temukan cara membuat kaca dan logam di Meja Percobaan. Resep sah bila ada dua percobaan yang berbeda tepat satu hal.',
    penanda: { x: TEMPAT.meja.x, y: TEMPAT.meja.y + 1, z: TEMPAT.meja.z },
    tebak: { tanya: 'Apa yang perlu dicampurkan ke pasir agar bisa menjadi kaca di tungku kita?', pilihan: ['Abu', 'Tanah', 'Daun segar', 'Tidak perlu apa-apa'], benar: 0 },
    petunjuk: [
      'Ubah satu hal saja setiap kali: bahan, campuran, suhu, atau tungku. Bandingkan dengan percobaan sebelumnya. Hasil satu percobaan bisa menjadi bahan percobaan lain.',
      'Suhu di atas 700 °C perlu arang. Cari tahu cara membuat arang (kayu, dipanaskan tanpa udara) dan abu (dibakar terbuka). Bijih hijau ada di gua.',
      'Arang: kayu, tertutup, 500 °C. Abu: daun, terbuka, 400 °C. Kaca: pasir + abu, 1.100 °C. Logam: bijih + arang, 1.100 °C. Bandingkan tiap hasil dengan suhu 800 °C atau tanpa campuran.',
    ],
    bahas: 'Perubahan kimia menghasilkan zat baru (kayu menjadi arang, bijih menjadi logam). Perubahan fisika tidak (kaca meleleh lalu kembali menjadi kaca). Ilmuwan mengubah satu variabel pada satu waktu agar tahu pasti penyebab perubahan.',
    batasBintang: 'Bintang 3 bila selesai dalam paling banyak 14 percobaan.',
  },
  {
    id: 'm5', no: 5, judul: 'Air untuk Sawah', materi: 'Energi, daya, dan kebutuhan tumbuhan',
    cerita: 'Benih padi di sawah kering kerontang. Sawahnya lebih tinggi daripada sungai.',
    tujuan: 'Pasang pompa di air ngarai dekat sawah, beri daya yang cukup, lalu nyalakan (arahkan ke pompa, tekan Pakai). Sawah perlu 8 liter per detik.',
    penanda: { x: TEMPAT.sawah.cx, y: TEMPAT.sawah.tanah + 3, z: TEMPAT.sawah.cz },
    tebak: { tanya: 'Di mana kincir air menghasilkan daya paling besar?', pilihan: ['Air terjun', 'Arus tenang', 'Laut'], benar: 0 },
    petunjuk: [
      'Air tidak naik sendiri. Mengangkatnya perlu daya: daya = 1.000 × 9,8 × debit × tinggi ÷ efisiensi pompa.',
      'Untuk 8 L/s setinggi 6 m dengan efisiensi 60% perlu sekitar 784 W. Air terjun memberi lebih dari itu; panel surya hanya 150 W. Periksa air untuk melihat daya tiap tempat.',
      'Rakit pompa dan taruh di air ngarai sebelah barat (dekat tangga). Pasang kincir di kaki air terjun dan sambungkan ke pompa dengan kabel. Atau pasang 6 panel surya menempel pada kabel pompa.',
    ],
    bahas: 'Energi tidak bisa diciptakan. Kincir mengubah energi gerak air yang jatuh menjadi listrik, sebesar debit × beda tinggi × efisiensi. Dua kincir pada arus yang sama berbagi daya yang sama. Panel surya hanya bekerja saat terkena cahaya. Tumbuhan memerlukan air dan cahaya untuk berfotosintesis.',
    batasBintang: 'Bintang 3 bila pompa, pembangkit, dan kabel setara paling banyak 9 logam (8 kabel = 1 logam).',
  },
  {
    id: 'm6', no: 6, judul: 'Cahaya Mercusuar', materi: 'Logika: DAN, ATAU, TIDAK',
    cerita: 'Kapal sering lewat. Lampu mercusuar harus menyala hanya saat malam DAN ada kapal.',
    tujuan: 'Pasang lampu di dudukan puncak mercusuar, rangkai sensor dan gerbang, lalu tekan Uji Mercusuar.',
    penanda: { x: TEMPAT.mercusuar.x, y: 21, z: TEMPAT.mercusuar.z },
    tebak: { tanya: 'Gerbang apa yang menyala hanya bila kedua syarat terpenuhi?', pilihan: ['DAN', 'ATAU', 'TIDAK'], benar: 0 },
    petunjuk: [
      'Sensor cahaya menyala saat TERANG. Kita justru butuh tanda saat MALAM. Gerbang apa yang membalik tanda?',
      'Susun: sensor cahaya → TIDAK → DAN, sensor kapal → DAN, DAN → lampu. Panah di atas gerbang menunjukkan arah keluarannya. Bidik gerbang lalu tekan Pakai untuk memutarnya.',
      'Di puncak menara, taruh lampu di dudukan. Di baratnya taruh gerbang DAN menghadap lampu (timur). Di utara DAN taruh TIDAK menghadap selatan, sensor cahaya di utara TIDAK, dan sensor kapal di selatan DAN.',
    ],
    bahas: 'Gerbang logika adalah dasar komputer. DAN menyala bila semua masukan menyala, ATAU bila salah satu menyala, TIDAK membalik masukan. Tabel kebenaran dipakai untuk memeriksa semua kemungkinan, bukan hanya yang sedang terjadi.',
    batasBintang: 'Bintang 3 bila rangkaian memakai paling banyak 2 gerbang.',
  },
  {
    id: 'robot', no: 7, judul: 'Bonus: Robot Penambang', materi: 'Algoritme dan pemrograman',
    cerita: 'Dengan logam, kita bisa membuat robot yang menggali sendiri.',
    tujuan: 'Rakit robot, taruh di tanah, susun blok perintah, dan buat ia menggali sedikitnya 5 balok dalam satu kali jalan.',
    penanda: { x: TEMPAT.gua.mulut.x, y: 14, z: TEMPAT.gua.mulut.z },
    tebak: { tanya: 'Blok mana yang membuat program pendek bisa melakukan banyak hal?', pilihan: ['Ulangi', 'Belok kiri', 'Maju'], benar: 0 },
    petunjuk: [
      'Robot menjalankan perintah persis seperti urutannya.',
      'Pakai blok Ulangi: isi dengan Gali depan lalu Maju.',
      'Letakkan robot menghadap dinding batu. Program: Ulangi 6 kali [Gali depan, Maju].',
    ],
    bahas: 'Algoritme adalah urutan langkah yang jelas. Pengulangan membuat program ringkas, percabangan (Jika) membuat robot menanggapi keadaan.',
    batasBintang: 'Bintang 3 bila program memakai paling banyak 6 blok perintah.',
  },
];

export const misiDari = (id) => MISI.find((m) => m.id === id);

export const SIDE = [
  { id: 'garam', judul: 'Garam dari Laut', teks: 'Jali ingin ikan asin. Dapatkan garam dari air laut.', materi: 'Perubahan zat', bahas: 'Penguapan memisahkan air dari garam terlarut. Ini perubahan fisika: garamnya sudah ada di dalam air laut.' },
  { id: 'kebun', judul: 'Kebun Jali', teks: 'Tumbuhkan 3 bibit yang kamu tanam sampai dewasa.', materi: 'Kebutuhan tumbuhan', bahas: 'Tumbuhan membuat makanannya dengan cahaya, air, dan karbon dioksida. Tanpa salah satunya pertumbuhan berhenti.' },
  { id: 'harta', judul: 'Harta Gua', teks: 'Kumpulkan 12 bijih tembaga dari gua dan bukit.', materi: 'Sifat bahan', bahas: 'Malasit berwarna hijau adalah salah satu bijih tembaga yang dipakai manusia sejak ribuan tahun lalu.' },
  { id: 'lampuKemah', judul: 'Lampu Tidur Kemah', teks: 'Dekat meja percobaan, buat lampu yang otomatis menyala saat malam dan mati saat siang.', materi: 'Logika', bahas: 'Lampu jalan otomatis bekerja serupa: sensor cahaya dipadu dengan pembalik (TIDAK).' },
];

export const BEKAL = {
  m1: {},
  m2: { kayu: 12, arang: 4 },
  m3: { kayu: 30, batu: 8, bata: 4 },
  m4: { kayu: 8, daun: 8, liat: 6, pasir: 8, bijih: 6, arang: 6 },
  m5: { logam: 10, kaca: 12, kayu: 10, arang: 2, bibit: 4 },
  m6: { logam: 8, kaca: 4, bata: 4, kayu: 8 },
  robot: { logam: 4, kaca: 1 },
};

export const PENYEDERHANAAN = [
  ['Balok', 'Semua benda berupa kubus 1 m³ dengan sifat seragam. Kayu asli punya serat, tanah punya rongga.'],
  ['Struktur', 'Hanya panjang gantung yang dihitung. Beban, momen lentur, lebar, dan sambungan diabaikan.'],
  ['Apung', 'Rakit tidak miring atau terbalik. Gelombang dan arus tidak mendorong rakit.'],
  ['Kekerasan', 'Skala angka permainan, mirip skala Mohs. Pasir sebagai gundukan dianggap lunak walau tiap butirnya keras.'],
  ['Tungku', 'Lama pembakaran, asap, terak, dan kapur dalam pembuatan kaca diabaikan.'],
  ['Listrik', 'Kabel tidak kehilangan daya. Sensor dan gerbang membawa baterai sendiri. Air laut dan arang dianggap tidak menghantar.'],
  ['Pompa', 'Pipa tidak bergesekan dan sungai selalu mengalir sama deras.'],
  ['Tumbuhan', 'Hanya air dan cahaya. Suhu, hara tanah, karbon dioksida, dan hama diabaikan. Tumbuh sangat cepat.'],
  ['Air', 'Mengisi galian tanpa tekanan dan tidak pernah habis.'],
];
