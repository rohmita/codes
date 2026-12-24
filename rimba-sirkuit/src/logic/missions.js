// Data misi: papan rakit, port tetap, komponen tersedia, perilaku target, petunjuk, pembahasan, solusi rujukan.
import { parseLayout } from './layout.js';
import { COMPONENTS } from './components.js';
import { keyOf } from './sim.js';

export const FLOOR_Y = 4; // balok lantai papan
export const COMP_Y = 5; // tinggi tempat komponen

const lever = (id, x, z, label) => ({ id, t: 'lever', x, z, label });
const sink = (id, t, x, z, label) => ({ id, t, x, z, label });

const BASIC = ['wire', 'cross', 'source'];
export const SMA_EXTRA = ['nand', 'nor', 'clock', 'memory'];

export const MISSIONS = [
  {
    id: 'm1', num: 1, title: 'Nyalakan pos jaga', place: 'Pos jaga',
    board: { x: 6, z: 49, w: 8, h: 5 },
    ports: [lever('S', 0, 3, 'Saklar S'), sink('L', 'lamp', 7, 1, 'Lampu pos')],
    palette: ['wire', 'cross', 'source'],
    kind: 'truth', inputs: ['S'], outputs: ['L'], fn: ([s]) => [s],
    story: 'Badai merobek kabel pos jaga. Saklarnya masih utuh, lampunya juga. Yang hilang cuma jalan bagi listrik.',
    goal: 'Lampu menyala saat saklar S bernilai 1, dan padam saat 0.',
    hints: [
      'Listrik butuh jalur yang tidak terputus dari saklar ke lampu.',
      'Pasang kabel petak demi petak dari sisi saklar sampai menempel ke lampu. Kabel boleh berbelok.',
    ],
    ghost: 4,
    debrief: 'Saklar adalah masukan, lampu adalah keluaran. Sinyal hanya punya dua nilai: 1 (ada arus) dan 0 (tidak ada). Semua komputer dibangun dari dua nilai ini.',
    realWorld: 'Saklar lampu di kamarmu bekerja sama persis: menyambung atau memutus jalur ke lampu.',
    solution: [
      '.  .  .  .  .  .  .  .',
      '.  .  .  -  -  -  -  .',
      '.  .  .  -  .  .  .  .',
      '.  -  -  -  .  .  .  .',
      '.  .  .  .  .  .  .  .',
    ],
  },
  {
    id: 'm2', num: 2, title: 'Gerbang sungai', place: 'Tepi sungai',
    board: { x: 16, z: 46, w: 9, h: 7 },
    ports: [lever('A', 0, 1, 'Tuas A'), lever('B', 0, 5, 'Tuas B'), sink('G', 'door', 8, 3, 'Gerbang G')],
    palette: [...BASIC, 'and', 'or', 'not'],
    kind: 'truth', inputs: ['A', 'B'], outputs: ['G'], fn: ([a, b]) => [a & b],
    story: 'Gerbang air menahan luapan sungai. Aturan stasiun: gerbang hanya boleh dibuka oleh dua tuas sekaligus, supaya tidak ada yang membukanya tanpa sengaja.',
    goal: 'Gerbang terbuka hanya bila tuas A DAN tuas B bernilai 1.',
    hints: [
      'Satu tuas saja tidak cukup. Gerbang logika mana yang baru bernilai 1 kalau semua masukannya 1?',
      'Letakkan AND menghadap ke gerbang. Bawa kabel A ke satu sisinya dan kabel B ke sisi yang lain. Jangan sampai kedua kabel bersentuhan.',
    ],
    ghost: 6,
    debrief: 'AND hanya bernilai 1 bila semua masukannya 1. Dari empat kemungkinan posisi dua tuas, cuma satu yang membuka gerbang.',
    realWorld: 'Mesin press di pabrik meminta dua tombol ditekan bersamaan, supaya kedua tangan operator pasti berada di luar mesin.',
    solution: [
      '.  .  .  .  .  .  .  .  .',
      '.  -  -  -  -  .  .  .  .',
      '.  .  .  .  -  .  .  .  .',
      '.  .  .  .  A> -  -  -  .',
      '.  .  .  .  -  .  .  .  .',
      '.  -  -  -  -  .  .  .  .',
      '.  .  .  .  .  .  .  .  .',
    ],
  },
  {
    id: 'm3', num: 3, title: 'Alarm kebun', place: 'Kebun bibit',
    board: { x: 34, z: 47, w: 9, h: 7 },
    ports: [
      { id: 'A', t: 'plate', x: 0, z: 1, label: 'Pelat utara A' },
      { id: 'B', t: 'plate', x: 0, z: 5, label: 'Pelat selatan B' },
      sink('Y', 'lamp', 8, 3, 'Alarm'),
    ],
    palette: [...BASIC, 'and', 'or', 'not'],
    kind: 'truth', inputs: ['A', 'B'], outputs: ['Y'], fn: ([a, b]) => [a | b],
    story: 'Babi hutan suka masuk kebun bibit dari dua arah. Ada pelat injak di tiap jalan masuk. Kita cuma perlu dibangunkan, bukan mengusir dengan kasar.',
    goal: 'Alarm menyala bila pelat A ATAU pelat B diinjak (termasuk bila keduanya).',
    hints: [
      'Cukup salah satu. Gerbang mana yang bernilai 1 kalau minimal satu masukannya 1?',
      'Pakai OR. Menyambung dua pelat ke satu kabel tidak bisa: dua sumber pada satu jalur akan bentrok.',
    ],
    ghost: 6,
    debrief: 'OR bernilai 1 bila minimal satu masukan 1, termasuk saat keduanya 1. Dalam obrolan sehari-hari "atau" sering berarti pilih salah satu, tetapi di logika tidak.',
    realWorld: 'Bel rumah dengan tombol di pintu depan dan pintu belakang: tombol mana pun membunyikan bel.',
    solution: [
      '.  .  .  .  .  .  .  .  .',
      '.  -  -  -  -  .  .  .  .',
      '.  .  .  .  -  .  .  .  .',
      '.  .  .  .  O> -  -  -  .',
      '.  .  .  .  -  .  .  .  .',
      '.  -  -  -  -  .  .  .  .',
      '.  .  .  .  .  .  .  .  .',
    ],
  },
  {
    id: 'm4', num: 4, title: 'Lampu jalan', place: 'Jalan setapak',
    board: { x: 47, z: 49, w: 9, h: 5 },
    ports: [{ id: 'C', t: 'light', x: 0, z: 2, label: 'Sensor cahaya C' }, sink('L', 'lamp', 8, 2, 'Lampu jalan')],
    palette: [...BASIC, 'and', 'or', 'not', 'xor'],
    kind: 'truth', inputs: ['C'], outputs: ['L'], fn: ([c]) => [c ^ 1],
    story: 'Jalan ke asrama gelap gulita kalau malam. Sensor cahaya bernilai 1 saat terang. Lampunya justru harus menyala saat sensor bernilai 0.',
    goal: 'Lampu menyala saat gelap (C = 0) dan padam saat terang (C = 1).',
    hints: [
      'Keluaran yang kamu mau adalah kebalikan dari sensor.',
      'Selipkan gerbang NOT di antara sensor dan lampu. NOT membaca sisi belakang dan mengeluarkan dari sisi bertanda panah.',
    ],
    ghost: 4,
    debrief: 'NOT membalik sinyal: 1 menjadi 0, 0 menjadi 1. Ia satu-satunya gerbang dasar dengan satu masukan.',
    realWorld: 'Lampu jalan otomatis memakai sensor cahaya dan pembalik, sehingga menyala sendiri saat senja.',
    solution: [
      '.  .  .  .  .  .  .  .  .',
      '.  .  .  .  .  .  .  .  .',
      '.  -  -  -  N> -  -  -  .',
      '.  .  .  .  .  .  .  .  .',
      '.  .  .  .  .  .  .  .  .',
    ],
  },
  {
    id: 'm5', num: 5, title: 'Lampu tangga', place: 'Tangga bukit',
    board: { x: 47, z: 34, w: 11, h: 9 },
    ports: [lever('A', 0, 2, 'Saklar bawah A'), lever('B', 0, 6, 'Saklar atas B'), sink('L', 'lamp', 10, 4, 'Lampu tangga')],
    palette: [...BASIC, 'and', 'or', 'not', 'xor'],
    kind: 'truth', inputs: ['A', 'B'], outputs: ['L'], fn: ([a, b]) => [a ^ b],
    story: 'Tangga ke menara punya saklar di bawah dan di atas. Mengubah saklar yang mana pun harus membalik keadaan lampu.',
    goal: 'Lampu menyala bila tepat satu dari A dan B bernilai 1.',
    hints: [
      'Bandingkan baris tabelnya: lampu menyala kalau posisi A dan B berbeda.',
      'Ada satu gerbang yang khusus mendeteksi "berbeda": XOR. Kalau mau lebih menantang, susun dari AND, OR, dan NOT.',
    ],
    ghost: 7,
    debrief: 'XOR bernilai 1 bila kedua masukannya berbeda. Hasil yang sama bisa disusun dari (A OR B) AND NOT (A AND B): satu perilaku, banyak rancangan.',
    realWorld: 'Saklar tukar di rumah bertingkat membuat lampu tangga bisa dinyalakan dan dipadamkan dari dua tempat.',
    solution: [
      '.  .  .  .  .  .  .  .  .  .  .',
      '.  .  .  .  .  .  .  .  .  .  .',
      '.  -  -  -  -  -  .  .  .  .  .',
      '.  .  .  .  .  -  .  .  .  .  .',
      '.  .  .  .  .  X> -  -  -  -  .',
      '.  .  .  .  .  -  .  .  .  .  .',
      '.  -  -  -  -  -  .  .  .  .  .',
      '.  .  .  .  .  .  .  .  .  .  .',
      '.  .  .  .  .  .  .  .  .  .  .',
    ],
  },
  {
    id: 'm6', num: 6, title: 'Pompa banjir', place: 'Kolam penampung',
    board: { x: 34, z: 34, w: 9, h: 7 },
    ports: [{ id: 'W', t: 'water', x: 0, z: 1, label: 'Sensor air W' }, lever('M', 0, 5, 'Sedang diperbaiki M'), sink('P', 'pump', 8, 3, 'Pompa P')],
    palette: [...BASIC, 'and', 'or', 'not', 'xor'],
    kind: 'truth', inputs: ['W', 'M'], outputs: ['P'], fn: ([w, m]) => [w & (m ^ 1)],
    story: 'Kolam penampung meluap. Pompa harus jalan saat air tinggi, tetapi wajib diam kalau ada yang sedang memperbaikinya. Saklar M = 1 berarti sedang diperbaiki.',
    goal: 'Pompa jalan hanya bila air tinggi (W = 1) DAN tidak sedang diperbaiki (M = 0).',
    hints: [
      'Ada dua syarat, dan salah satunya berbunyi "tidak".',
      'Balik dulu M dengan NOT, lalu gabungkan hasilnya dengan W memakai AND.',
    ],
    ghost: 6,
    debrief: 'Kamu menyusun dua gerbang menjadi satu aturan: W AND (NOT M). Syarat "kecuali bila" hampir selalu menjadi NOT yang masuk ke AND.',
    realWorld: 'Mesin industri punya kunci perawatan: selama kunci aktif, mesin tidak bisa hidup walau sensor memintanya.',
    solution: [
      '.  .  .  .  .  .  .  .  .',
      '.  -  -  -  -  -  .  .  .',
      '.  .  .  .  .  -  .  .  .',
      '.  .  .  .  .  A> -  -  .',
      '.  .  .  .  .  -  .  .  .',
      '.  -  -  N> -  -  .  .  .',
      '.  .  .  .  .  .  .  .  .',
    ],
  },
  {
    id: 'm7', num: 7, title: 'Pabrik pemilah buah', place: 'Gudang pangan',
    board: { x: 4, z: 30, w: 13, h: 9 },
    reservedRows: [8], // jalur ban
    ports: [
      lever('S', 10, 3, 'Saklar mulai S'),
      sink('B', 'conveyor', 10, 7, 'Motor ban B'),
      { id: 'F', t: 'shape', x: 2, z: 7, label: 'Sensor bulat F' },
      { id: 'R', t: 'color', x: 4, z: 7, label: 'Sensor merah R' },
      sink('P', 'arm', 6, 7, 'Lengan P'),
    ],
    palette: [...BASIC, 'and', 'or', 'not', 'xor', 'delay'],
    kind: 'sorter', inputs: ['S', 'F', 'R'], outputs: ['B', 'P'],
    story: 'Mesin sortir persediaan makanan mati. Buah matang harus masuk peti, sedangkan buah mentah dan daun merah lewat terus ke ujung. Lengannya ada beberapa petak setelah sensor.',
    goal: 'Ban jalan saat S = 1. Hanya benda yang bulat DAN merah yang didorong lengan, tepat saat benda itu sampai di depannya.',
    hints: [
      'Ada tiga urusan: menjalankan ban, mengenali buah matang, dan menunggu sampai buahnya tiba di lengan.',
      'Sambung S ke motor B. Gabungkan F dan R dengan AND, lalu lewatkan Penunda sebelum ke lengan. Atur lamanya dengan memakai (E) pada Penunda, dan amati dengan tombol Satu langkah.',
    ],
    ghost: 9,
    debrief: 'Algoritmanya: kenali (sensor), putuskan (AND: percabangan matang atau tidak), tunggu (penunda), lalu bertindak (lengan). Urutan dan waktu sama pentingnya dengan logika. Kalau lengan meleset, kamu mencari kesalahannya dengan menjalankan satu langkah demi satu langkah.',
    realWorld: 'Mesin sortir kopi dan beras memakai kamera, lalu menyemprotkan udara beberapa milidetik kemudian, tepat saat butiran lewat di depan nosel.',
    solution: [
      '.  .  .  .  .  .  .  .  .  .  .  .  .',
      '.  .  .  .  .  .  .  .  .  .  .  .  .',
      '.  .  .  -  T>8 - -  .  .  .  .  .  .',
      '.  .  .  -  .  .  -  .  .  .  .  .  .',
      '.  .  -  A^ -  .  -  .  .  .  -  .  .',
      '.  .  -  .  -  .  -  .  .  .  -  .  .',
      '.  .  -  .  -  .  -  .  .  .  -  .  .',
      '.  .  .  .  .  .  .  .  .  .  .  .  .',
      '.  .  .  .  .  .  .  .  .  .  .  .  .',
    ],
  },
  {
    id: 'm8', num: 8, title: 'Penjumlah biner 2 bit', place: 'Halaman antena',
    board: { x: 38, z: 9, w: 19, h: 17 },
    ports: [
      lever('A1', 0, 6, 'A nilai 2'), lever('B1', 0, 10, 'B nilai 2'), lever('A0', 0, 12, 'A nilai 1'), lever('B0', 0, 16, 'B nilai 1'),
      sink('S1', 'lamp', 18, 9, 'Hasil nilai 2'), sink('S2', 'lamp', 18, 6, 'Hasil nilai 4'), sink('S0', 'lamp', 18, 14, 'Hasil nilai 1'),
    ],
    palette: [...BASIC, 'and', 'or', 'not', 'xor'],
    kind: 'truth', inputs: ['A1', 'A0', 'B1', 'B0'], outputs: ['S2', 'S1', 'S0'],
    fn: ([a1, a0, b1, b0]) => {
      const s = a1 * 2 + a0 + b1 * 2 + b0;
      return [(s >> 2) & 1, (s >> 1) & 1, s & 1];
    },
    story: 'Antena pusat butuh komputer kecil yang bisa menjumlah. Ada dua bilangan 2 bit, A dan B (0 sampai 3), dan tiga lampu hasil bernilai 4, 2, dan 1.',
    goal: 'Lampu 4, 2, 1 menampilkan A + B dalam biner untuk semua 16 kombinasi.',
    hints: [
      'Kerjakan per kolom seperti menjumlah bersusun. Kolom nilai 1 dulu: hasilnya berapa, dan apa yang disimpan ke kolom nilai 2?',
      'Kolom 1: hasil = A0 XOR B0, simpan = A0 AND B0. Kolom 2: hasil = A1 XOR B1 XOR simpan. Lampu 4 menyala bila minimal dua dari (A1, B1, simpan) bernilai 1. Pakai Kabel silang supaya jalur tidak menyatu.',
    ],
    ghost: 34,
    debrief: 'Itulah penjumlah: satu half adder untuk kolom pertama dan satu full adder untuk kolom berikutnya. Menambah kolom tinggal mengulang pola full adder.',
    realWorld: 'Unit aritmetika di prosesor ponselmu menjumlah dengan rangkaian seperti ini, 64 kolom sekaligus.',
    solution: [
      '.  .  .  .  .  -  -  -  -  -  -  -  -  -  -  .  .  .  .',
      '.  .  .  .  .  -  .  .  .  -  .  .  .  .  X> -  -  .  .',
      '.  .  .  .  .  -  .  -  -  +  -  -  -  -  -  .  -  .  .',
      '.  .  .  .  .  -  .  -  .  -  .  -  .  .  .  .  -  .  .',
      '.  .  .  .  .  -  .  -  .  -  -  A> -  -  -  .  -  .  .',
      '.  .  .  .  .  -  .  -  .  .  .  .  .  .  -  .  -  .  .',
      '.  -  -  -  -  +  -  +  -  -  -  -  .  .  O> -  +  -  .',
      '.  .  .  -  .  -  .  -  .  .  .  -  .  .  -  .  -  .  .',
      '.  .  .  X> -  +  -  -  .  .  .  A> -  -  -  .  -  .  .',
      '.  .  .  -  .  -  .  .  .  .  .  -  .  .  .  .  -  -  .',
      '.  -  -  -  -  +  -  -  -  -  -  -  .  .  .  .  .  .  .',
      '.  .  .  .  .  -  .  .  .  .  .  .  .  .  .  .  .  .  .',
      '.  -  -  -  -  +  -  -  -  -  .  .  .  .  .  .  .  .  .',
      '.  .  .  -  .  -  .  .  .  -  .  .  .  .  .  .  .  .  .',
      '.  .  .  A> -  -  .  .  .  X> -  -  -  -  -  -  -  -  .',
      '.  .  .  -  .  .  .  .  .  -  .  .  .  .  .  .  .  .  .',
      '.  -  -  -  -  -  -  -  -  -  .  .  .  .  .  .  .  .  .',
    ],
  },
];

export const SIDE_QUESTS = [
  {
    id: 'radio', title: 'Radio stasiun', place: 'Pondok radio',
    board: { x: 34, z: 10, w: 3, h: 9 },
    ports: [
      lever('b8', 0, 1, 'Tuas 8'), lever('b4', 0, 3, 'Tuas 4'), lever('b2', 0, 5, 'Tuas 2'), lever('b1', 0, 7, 'Tuas 1'),
      sink('l8', 'lamp', 2, 1, 'Bit 8'), sink('l4', 'lamp', 2, 3, 'Bit 4'), sink('l2', 'lamp', 2, 5, 'Bit 2'), sink('l1', 'lamp', 2, 7, 'Bit 1'),
    ],
    fixed: ['. . .', '. - .', '. . .', '. - .', '. . .', '. - .', '. . .', '. - .', '. . .'],
    palette: [],
    kind: 'radio', rounds: 3,
    story: 'Radio hanya menangkap siaran pada frekuensi yang tepat. Operator lama menulis frekuensinya dalam angka biasa, padahal radionya cuma paham biner.',
    goal: 'Atur tuas 8, 4, 2, 1 supaya jumlahnya sama dengan frekuensi yang diminta, lalu kunci. Ada tiga siaran.',
    hints: [
      'Tiap tuas punya nilai tetap. Angka yang diminta adalah jumlah nilai tuas yang bernilai 1.',
      'Mulai dari nilai terbesar: kalau 8 muat, nyalakan, lalu urus sisanya dengan 4, 2, dan 1.',
    ],
    ghost: 0,
    debrief: 'Dalam biner tiap posisi bernilai dua kali posisi di kanannya: 8, 4, 2, 1. Empat bit bisa menyatakan 16 bilangan, dari 0 sampai 15.',
    realWorld: 'Alamat jaringan, warna layar, dan huruf di ponselmu semuanya disimpan sebagai deretan bit seperti ini.',
    solution: ['. . .', '. - .', '. . .', '. - .', '. . .', '. - .', '. . .', '. - .', '. . .'],
  },
  {
    id: 'pohon', title: 'Lampu rumah pohon', place: 'Rumah pohon',
    board: { x: 18, z: 30, w: 8, h: 7 },
    ports: [
      { id: 'C', t: 'light', x: 0, z: 1, label: 'Sensor cahaya C' },
      { id: 'P', t: 'plate', x: 0, z: 5, label: 'Pelat teras P' },
      sink('L', 'lamp', 7, 3, 'Lampu teras'),
    ],
    palette: [...BASIC, 'and', 'or', 'not', 'xor'],
    kind: 'truth', inputs: ['C', 'P'], outputs: ['L'], fn: ([c, p]) => [(c ^ 1) & p],
    story: 'Lampu teras rumah pohon boros baterai. Nyalakan hanya kalau ada orang di teras dan hari sudah gelap.',
    goal: 'Lampu menyala hanya bila gelap (C = 0) dan pelat diinjak (P = 1).',
    hints: [
      'Ubah kalimat "gelap dan ada orang" menjadi gerbang.',
      'NOT pada sensor cahaya, lalu AND dengan pelat.',
    ],
    ghost: 6,
    debrief: 'Dua sensor digabung menjadi satu keputusan. Inilah inti rumah pintar: beberapa masukan, satu aturan.',
    realWorld: 'Lampu teras dengan sensor gerak biasanya juga punya sensor cahaya agar tidak menyala di siang hari.',
    solution: [
      '.  .  .  .  .  .  .  .',
      '.  -  -  N> -  -  .  .',
      '.  .  .  .  .  -  .  .',
      '.  .  .  .  .  A> -  .',
      '.  .  .  .  .  -  .  .',
      '.  -  -  -  -  -  .  .',
      '.  .  .  .  .  .  .  .',
    ],
  },
  {
    id: 'bengkel', title: 'Bengkel rusak', place: 'Bengkel lama',
    board: { x: 5, z: 17, w: 11, h: 9 },
    ports: [lever('A', 0, 1, 'Saklar A'), lever('B', 0, 5, 'Saklar B'), lever('C', 0, 7, 'Saklar darurat C'), sink('L', 'lamp', 10, 5, 'Lampu bengkel')],
    palette: [...BASIC, 'and', 'or', 'not', 'xor'],
    kind: 'truth', inputs: ['A', 'B', 'C'], outputs: ['L'], fn: ([a, b, c]) => [(a & b) | c],
    story: 'Sirkuit bengkel ini dulu bekerja. Sesudah badai ada dua hal yang salah. Jangan bongkar semuanya: uji, baca tabelnya, lalu cari penyebabnya.',
    goal: 'Lampu menyala bila (A dan B) atau saklar darurat C. Sirkuit sudah ada, tetapi ada dua kesalahan.',
    hints: [
      'Tekan Uji, lalu lihat baris mana yang salah. Apa persamaan baris-baris itu?',
      'Periksa jenis gerbang pertama, lalu telusuri jalur C sel demi sel dengan mode inspeksi.',
    ],
    ghost: 0,
    debrief: 'Debugging itu menyempitkan dugaan: cari baris yang salah, tentukan bagian mana yang terlibat, periksa satu per satu, lalu uji ulang.',
    realWorld: 'Teknisi listrik dan programmer bekerja dengan cara yang sama: gejala dulu, dugaan, periksa, perbaiki, uji lagi.',
    prebuilt: [
      '.  .  .  .  .  .  .  .  .  .  .',
      '.  -  -  -  -  .  .  .  .  .  .',
      '.  .  .  .  -  .  .  .  .  .  .',
      '.  .  .  .  O> -  -  .  .  .  .',
      '.  .  .  .  -  .  -  .  .  .  .',
      '.  -  -  -  -  .  O> -  -  -  .',
      '.  .  .  .  .  .  -  .  .  .  .',
      '.  -  -  .  -  -  -  .  .  .  .',
      '.  .  .  .  .  .  .  .  .  .  .',
    ],
    solution: [
      '.  .  .  .  .  .  .  .  .  .  .',
      '.  -  -  -  -  .  .  .  .  .  .',
      '.  .  .  .  -  .  .  .  .  .  .',
      '.  .  .  .  A> -  -  .  .  .  .',
      '.  .  .  .  -  .  -  .  .  .  .',
      '.  -  -  -  -  .  O> -  -  -  .',
      '.  .  .  .  .  .  -  .  .  .  .',
      '.  -  -  -  -  -  -  .  .  .  .',
      '.  .  .  .  .  .  .  .  .  .  .',
    ],
  },
  {
    id: 'ingatan', title: 'Jembatan ingatan', place: 'Penyeberangan utara', sma: true,
    board: { x: 16, z: 6, w: 9, h: 7 },
    ports: [
      { id: 'S', t: 'plate', x: 0, z: 1, label: 'Pelat buka S' },
      { id: 'R', t: 'plate', x: 0, z: 5, label: 'Pelat tutup R' },
      sink('J', 'bridge', 8, 3, 'Jembatan J'),
    ],
    palette: [...BASIC, 'and', 'or', 'not', 'xor', 'memory'],
    kind: 'sequence', inputs: ['S', 'R'], outputs: ['J'],
    steps: [
      { label: 'Tekan tutup (reset)', in: { R: 1 }, want: { J: 0 } },
      { label: 'Lepas', in: {}, want: { J: 0 } },
      { label: 'Injak buka', in: { S: 1 }, want: { J: 1 } },
      { label: 'Sudah dilepas', in: {}, want: { J: 1 } },
      { label: 'Masih dilepas', in: {}, want: { J: 1 } },
      { label: 'Injak tutup', in: { R: 1 }, want: { J: 0 } },
      { label: 'Sudah dilepas', in: {}, want: { J: 0 } },
      { label: 'Injak buka lagi', in: { S: 1 }, want: { J: 1 } },
      { label: 'Sudah dilepas', in: {}, want: { J: 1 } },
    ],
    story: 'Begitu kamu turun dari pelat, jembatan lipat menutup lagi. Sirkuitnya harus ingat bahwa tombol buka pernah diinjak.',
    goal: 'Injak S: jembatan terbentang dan tetap terbentang. Injak R: jembatan terlipat dan tetap terlipat.',
    hints: [
      'Keluaran tidak hanya bergantung pada masukan saat ini, tetapi juga pada kejadian sebelumnya.',
      'Pakai Memori mode SR: sisi kiri (dari arah hadapnya) adalah set, sisi kanan reset. Bisa juga disusun dari OR, AND, dan NOT dengan kabel umpan balik.',
    ],
    ghost: 6,
    debrief: 'Sirkuit berurutan punya keadaan. Satu flip-flop menyimpan satu bit, dan jutaan darinya membentuk memori cepat di prosesor.',
    realWorld: 'Lift mengingat lantai yang dipanggil walaupun tombolnya sudah kamu lepas.',
    solution: [
      '.  .  .  .  .  .  .  .  .',
      '.  -  -  -  -  .  .  .  .',
      '.  .  .  .  -  .  .  .  .',
      '.  .  .  .  M> -  -  -  .',
      '.  .  .  .  -  .  .  .  .',
      '.  -  -  -  -  .  .  .  .',
      '.  .  .  .  .  .  .  .  .',
    ],
  },
  {
    id: 'suar', title: 'Suar kedip', place: 'Bukit suar', sma: true,
    board: { x: 5, z: 6, w: 8, h: 5 },
    ports: [lever('S', 0, 2, 'Saklar suar S'), sink('L', 'lamp', 7, 2, 'Suar')],
    palette: [...BASIC, 'and', 'not', 'delay', 'clock'],
    kind: 'blink', inputs: ['S'], outputs: ['L'],
    story: 'Helikopter bantuan hanya memperhatikan lampu yang berkedip. Lampu yang menyala terus dikira lampu biasa.',
    goal: 'Saat S = 1 suar berkedip terus. Saat S = 0 suar padam.',
    hints: [
      'Kamu butuh sesuatu yang berubah sendiri seiring waktu.',
      'Komponen Clock berdenyut bila sisi belakangnya bernilai 1. Sambungkan saklar ke belakangnya. Alternatif: lingkaran NOT dan Penunda.',
    ],
    ghost: 3,
    debrief: 'Clock menghasilkan denyut 0 dan 1 yang teratur. Denyut inilah yang membuat seluruh bagian komputer melangkah bersama.',
    realWorld: 'Prosesor berkecepatan 3 GHz berarti clock-nya berdenyut tiga miliar kali per detik.',
    solution: [
      '.  .  .  .  .  .  .  .',
      '.  .  .  .  .  .  .  .',
      '.  -  -  C> -  -  -  .',
      '.  .  .  .  .  .  .  .',
      '.  .  .  .  .  .  .  .',
    ],
  },
  {
    id: 'nand', title: 'Serba NAND', place: 'Pondok arsip', sma: true,
    board: { x: 17, z: 18, w: 9, h: 7 },
    ports: [lever('A', 0, 1, 'Saklar A'), lever('B', 0, 5, 'Saklar B'), sink('L', 'lamp', 8, 3, 'Lampu arsip')],
    palette: ['wire', 'cross', 'nand'],
    kind: 'truth', inputs: ['A', 'B'], outputs: ['L'], fn: ([a, b]) => [a | b],
    story: 'Gudang suku cadang tinggal berisi gerbang NAND. Kabar baiknya, NAND saja sudah cukup untuk membuat gerbang apa pun.',
    goal: 'Buat perilaku A OR B hanya dengan NAND.',
    hints: [
      'NAND yang kedua kakinya diberi sinyal yang sama berperilaku seperti NOT.',
      'Hukum De Morgan: A OR B sama dengan NAND(NOT A, NOT B). Sambungkan satu kabel ke dua sisi NAND untuk membuat NOT.',
    ],
    ghost: 7,
    debrief: 'NAND disebut gerbang universal: NOT, AND, OR, dan semua yang lain bisa dibangun darinya.',
    realWorld: 'Memori flash di kartu SD bernama NAND flash karena susunan selnya menyerupai gerbang ini.',
    solution: [
      '.  .  .  .  .  .  .  .  .',
      '.  -  -  -  .  .  .  .  .',
      '.  .  -  D> -  -  -  .  .',
      '.  .  .  .  .  .  D> -  .',
      '.  .  -  D> -  -  -  .  .',
      '.  -  -  -  .  .  .  .  .',
      '.  .  .  .  .  .  .  .  .',
    ],
  },
];

export const ALL_QUESTS = [...MISSIONS, ...SIDE_QUESTS];
export const questById = (id) => ALL_QUESTS.find((q) => q.id === id);

export function paletteFor(quest, level) {
  const base = quest.palette;
  if (level !== 'SMA' || !base.length || quest.sma || quest.id === 'm1') return [...base];
  return [...base, ...SMA_EXTRA.filter((t) => !base.includes(t))];
}

export const boardCellKey = (quest, x, z) => keyOf(quest.board.x + x, COMP_Y, quest.board.z + z);

const toEntry = (quest, c, extra = {}) => {
  const comp = { t: c.t, d: c.d ?? 1, ...extra };
  if (c.k) comp.k = c.k;
  if (c.m) comp.m = c.m;
  return [boardCellKey(quest, c.x, c.z), comp];
};

/** Keadaan awal papan: port terkunci, kabel terkunci, dan sirkuit bawaan yang boleh diubah. */
export function initialCells(quest) {
  const cells = new Map();
  if (quest.fixed) for (const c of parseLayout(quest.fixed)) cells.set(...toEntry(quest, c, { locked: true }));
  if (quest.prebuilt) for (const c of parseLayout(quest.prebuilt)) cells.set(...toEntry(quest, c));
  for (const p of quest.ports) cells.set(...toEntry(quest, p, { id: p.id, locked: true }));
  return cells;
}

/** Papan dengan solusi rujukan terpasang (untuk uji dan petunjuk). */
export function solvedCells(quest, rows = quest.solution) {
  const cells = initialCells(quest);
  if (quest.prebuilt) for (const [k, c] of cells) if (!c.locked) cells.delete(k);
  for (const c of parseLayout(rows)) {
    const [k, comp] = toEntry(quest, c);
    if (!cells.has(k)) cells.set(k, comp);
  }
  return cells;
}

/** Sel solusi yang belum ada di keadaan awal (dipakai untuk "contoh sebagian"). */
export function solutionPieces(quest) {
  const init = initialCells(quest);
  return parseLayout(quest.solution)
    .filter((c) => {
      const have = init.get(boardCellKey(quest, c.x, c.z));
      return !have || have.t !== c.t;
    });
}

export function countUsed(cells) {
  let gates = 0;
  let tiles = 0;
  for (const c of cells.values()) {
    if (c.locked) continue;
    tiles++;
    if (COMPONENTS[c.t].kind === 'gate') gates++;
  }
  return { gates, tiles };
}

// Target hemat diambil dari solusi rujukan, dengan sedikit kelonggaran untuk kabel.
export function parFor(quest) {
  const { gates, tiles } = countUsed(solvedCells(quest));
  return { gates, tiles: Math.ceil(tiles * 1.15) + 1 };
}

export function starsFor(quest, cells) {
  const used = countUsed(cells);
  const par = parFor(quest);
  if (quest.kind === 'radio') return 3;
  return 1 + (used.gates <= par.gates ? 1 : 0) + (used.tiles <= par.tiles ? 1 : 0);
}
