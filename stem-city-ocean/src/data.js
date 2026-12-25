// Semua isi ilmu ditulis manusia di sini. AI hanya memilih, tidak mengarang.

// id | bidang | judul | kata kunci | isi
const K = `
asin|Laut|Mengapa laut asin?|asin garam air laut|Hujan mengikis batu di darat dan sungai membawa garam mineralnya ke laut. Air laut menguap, tetapi garamnya tertinggal. Dalam 1 liter air laut ada sekitar 35 gram garam.
pasang|Laut|Pasang surut|pasang surut air naik turun bulan|Tarikan gravitasi Bulan (dan sedikit Matahari) membuat air laut menggembung. Bumi berputar melewati gembungan itu, jadi banyak pantai mengalami dua kali pasang dan dua kali surut setiap hari.
ombak|Laut|Ombak|ombak gelombang laut|Ombak lahir dari angin yang menggesek permukaan laut. Yang berjalan jauh adalah energinya. Airnya sendiri hanya berputar naik turun di tempat.
arus|Laut|Arus laut|arus laut sungai laut|Arus laut mirip sungai raksasa di dalam laut. Angin, perbedaan suhu, dan kadar garam menggerakkannya. Arus Lintas Indonesia mengalirkan air hangat dari Pasifik ke Samudra Hindia.
tsunami|Laut|Tsunami|tsunami gempa gelombang besar|Tsunami terjadi saat dasar laut bergeser mendadak, misalnya karena gempa. Kalau di pantai terasa gempa kuat atau lama, atau air surut tiba-tiba, segera lari ke tempat tinggi. Jangan menunggu sirene.
tekanan|Laut|Tekanan air|tekanan air telinga kuping sakit dalam atm|Makin dalam menyelam, makin banyak air di atasmu yang menekan. Tekanan bertambah sekitar 1 atmosfer setiap 10 meter. Itu sebabnya telinga terasa sakit saat menyelam.
apung|Fisika|Gaya apung|apung mengapung tenggelam kapal besi archimedes|Air mendorong benda ke atas sebesar berat air yang dipindahkannya. Kapal besi mengapung karena bentuknya berongga, sehingga memindahkan banyak sekali air.
massajenis|Fisika|Massa jenis|massa jenis padat ringan berat|Massa jenis adalah massa dibagi volume. Benda yang massa jenisnya lebih kecil dari air akan mengapung. Air laut sekitar 1,025 kg per liter, sedikit lebih padat dari air tawar.
warnalaut|Laut|Mengapa laut biru?|warna laut biru hijau|Air menyerap cahaya merah lebih dulu dan menyisakan biru. Cahaya biru itu dihamburkan kembali ke mata kita. Laut yang banyak planktonnya tampak kehijauan.
cahayaair|Fisika|Cahaya di dalam air|cahaya dalam air merah hilang gelap|Warna merah hilang dalam beberapa meter pertama, disusul jingga, kuning, hijau, lalu biru. Di bawah 200 meter cahaya sangat redup, dan di bawah 1.000 meter tidak ada cahaya Matahari.
bunyiair|Fisika|Bunyi di air|bunyi suara di air cepat rambat|Bunyi merambat sekitar 1.500 meter per detik di air laut. Di udara hanya sekitar 340 meter per detik. Di laut, bunyi rendah juga melemah sangat pelan, jadi paus bisa saling mendengar dari jarak jauh.
sonar|Teknologi|Sonar|sonar gema ping pantul|Sonar mengirim bunyi lalu menunggu gemanya. Jarak = cepat rambat × waktu : 2. Dibagi dua karena bunyi pergi dan pulang.
karang|Hayati|Terumbu karang|terumbu karang koral|Karang adalah kumpulan hewan kecil bernama polip yang membangun rumah kapur. Terumbu hanya menutupi kurang dari 1 persen dasar laut, tetapi menjadi rumah sekitar seperempat jenis makhluk laut.
pucat|Hayati|Pemutihan karang|karang memutih putih pucat panas|Saat air terlalu panas, karang stres dan mengusir alga kecil di tubuhnya. Alga itulah pemberi warna dan makanan. Karang yang memutih belum mati, tetapi lapar.
alga|Hayati|Alga di dalam karang|alga zooxanthellae simbiosis|Alga kecil bernama zooxanthellae tinggal di tubuh karang. Karang memberi rumah, alga memberi makanan hasil fotosintesis. Kerja sama ini disebut simbiosis.
bakau|Hayati|Hutan bakau|bakau mangrove|Akar bakau menahan ombak, menyaring lumpur, dan menjadi tempat ikan kecil bersembunyi. Tanahnya menyimpan sangat banyak karbon. Indonesia punya hutan bakau terluas di dunia.
lamun|Hayati|Padang lamun|lamun rumput laut dugong|Lamun adalah tumbuhan berbunga yang hidup di laut, bukan rumput laut (alga). Dugong dan penyu hijau memakannya. Padang lamun juga menyimpan karbon.
plankton|Hayati|Plankton|plankton kecil oksigen|Plankton adalah makhluk yang hanyut mengikuti arus. Fitoplankton melakukan fotosintesis dan diperkirakan menghasilkan sekitar setengah oksigen Bumi.
rantai|Hayati|Rantai makanan|rantai jaring makanan makan pemangsa|Contoh di laut: fitoplankton → zooplankton → ikan kecil → tuna → hiu. Kalau satu mata rantai hilang, yang lain ikut terganggu.
insang|Hayati|Insang|insang ikan napas bernapas|Ikan menyedot air lewat mulut lalu mengalirkannya ke insang. Lembaran tipis pada insang mengambil oksigen yang larut dalam air.
napaspaus|Hayati|Paus bernapas|paus napas nyemprot semburan|Paus adalah mamalia, jadi ia bernapas dengan paru-paru. Ia naik ke permukaan dan mengembuskan napas lewat lubang di kepala. Semburannya adalah napas hangat bercampur butiran air.
bungkuk|Hayati|Paus bungkuk dan nyanyiannya|paus bungkuk humpback nyanyian nyanyi bernyanyi lagu|Paus bungkuk jantan menyanyikan lagu panjang yang berpola. Induk dan anaknya saling memanggil dengan suara pelan. Panjangnya bisa sekitar 15 meter.
lumba|Hayati|Lumba-lumba|lumba lumba pintar ekolokasi|Lumba-lumba memancarkan bunyi klik dan mendengar gemanya untuk mencari ikan. Kemampuan ini disebut ekolokasi. Setiap lumba-lumba hidung botol punya siulan khas seperti nama.
hiu|Hayati|Hiu|hiu tulang rawan bahaya|Kerangka hiu terbuat dari tulang rawan, seperti ujung hidungmu. Hiu jarang menyerang manusia dan penting untuk menjaga keseimbangan laut.
hiupaus|Hayati|Hiu paus|hiu paus ikan terbesar|Hiu paus adalah ikan terbesar di dunia, bisa lebih dari 12 meter. Makanannya plankton dan ikan kecil. Ia bisa ditemui di Teluk Cenderawasih, Papua.
penyu|Hayati|Penyu|penyu kura telur|Penyu betina kembali bertelur ke daerah pantai tempat ia menetas. Suhu pasir menentukan jenis kelamin anaknya: pasir lebih hangat menghasilkan lebih banyak betina.
gurita|Hayati|Gurita|gurita oktopus jantung lengan|Gurita punya tiga jantung, darah berwarna biru, dan delapan lengan. Sebagian besar sel sarafnya ada di lengan. Ia bisa mengubah warna dan tekstur kulitnya.
ubur|Hayati|Ubur-ubur|ubur sengat bening|Tubuh ubur-ubur sekitar 95 persen air. Ia tidak punya otak, jantung, atau tulang. Tentakelnya bisa menyengat, jadi jangan disentuh walau sudah terdampar.
kudalaut|Hayati|Kuda laut|kuda laut jantan hamil|Kuda laut jantanlah yang mengandung. Betina meletakkan telur di kantong perut jantan sampai menetas.
bintanglaut|Hayati|Bintang laut|bintang laut lengan tumbuh|Bintang laut bukan ikan. Ia berjalan dengan ratusan kaki tabung, dan lengan yang putus bisa tumbuh lagi.
badut|Hayati|Ikan badut|badut nemo anemon|Ikan badut tinggal di antara tentakel anemon yang menyengat. Lendir tubuhnya melindunginya. Ikan badut membersihkan anemon, anemon melindungi ikan.
dugong|Hayati|Dugong|dugong duyung|Dugong adalah mamalia pemakan lamun. Pelaut zaman dulu mungkin mengiranya putri duyung. Hewan ini dilindungi di Indonesia.
raja|Hayati|Ikan raja laut|coelacanth raja laut purba manado|Coelacanth pernah dikira punah bersama dinosaurus. Jenis Indonesia ditemukan di perairan Sulawesi Utara pada akhir 1990-an.
sungut|Hayati|Ikan sungut ganda|anglerfish lampu ikan pemancing|Betina ikan sungut ganda laut dalam punya umpan bercahaya di kepala. Cahayanya dihasilkan bakteri yang hidup bersamanya.
biolumi|Hayati|Makhluk bercahaya|bioluminesensi bercahaya nyala|Banyak makhluk laut membuat cahaya sendiri lewat reaksi kimia. Gunanya memancing mangsa, mengelabui pemangsa, atau mencari teman.
ventilasi|Bumi|Cerobong hidrotermal|ventilasi hidrotermal cerobong asap hitam|Air laut meresap ke retakan dasar laut, dipanaskan magma, lalu menyembur lagi membawa mineral. Suhunya bisa lebih dari 300 °C, tetapi tidak mendidih karena tekanannya besar.
palung|Bumi|Palung laut|palung mariana terdalam|Palung terbentuk saat satu lempeng Bumi menunjam ke bawah lempeng lain. Yang terdalam Palung Mariana, hampir 11 kilometer. Palung Jawa sekitar 7 kilometer.
gunung|Bumi|Gunung api|gunung api meletus magma|Gunung api adalah lubang keluarnya magma. Indonesia punya sekitar 127 gunung api aktif karena berada di pertemuan lempeng. Banyak juga gunung api di bawah laut.
plastik|Lingkungan|Sampah plastik|plastik sampah laut botol|Plastik tidak cepat hancur. Botol plastik diperkirakan butuh ratusan tahun untuk terurai. Cara terbaik adalah memakai lebih sedikit dan memakai ulang.
mikro|Lingkungan|Mikroplastik|mikroplastik butiran|Plastik di laut pecah menjadi butiran di bawah 5 milimeter. Plankton dan ikan bisa menelannya, lalu butiran itu ikut masuk rantai makanan.
jaring|Lingkungan|Jaring hantu|jaring hantu nelayan terjerat|Jaring yang hilang atau dibuang tetap menjerat hewan walau tidak ada nelayannya. Karena itu disebut jaring hantu. Penyu yang terjerat tidak bisa naik untuk bernapas.
bisinglaut|Lingkungan|Laut yang bising|bising dengung polusi suara|Mesin kapal, pengeboran, dan pompa membuat laut bising. Hewan yang mengandalkan suara jadi sulit mencari makan dan saling memanggil.
asam|Lingkungan|Pengasaman laut|pengasaman asam karbon dioksida|Laut menyerap karbon dioksida dari udara, lalu airnya menjadi sedikit lebih asam. Karang dan kerang jadi lebih sulit membuat kapur.
panas|Lingkungan|Pemanasan global|pemanasan global iklim rumah kaca|Gas seperti karbon dioksida menahan panas di udara. Laut menyerap lebih dari 90 persen kelebihan panas itu, sehingga airnya menghangat dan mengembang.
siklus|Bumi|Siklus air|siklus air uap hujan daur|Air menguap, naik, mendingin menjadi awan, lalu turun sebagai hujan dan mengalir kembali ke laut. Air yang kamu minum bisa jadi pernah diminum dinosaurus.
hujan|Bumi|Hujan dan awan|awan hujan|Awan adalah kumpulan titik air sangat kecil. Saat titik-titik itu bergabung dan menjadi berat, turunlah hujan.
petir|Bumi|Petir|petir kilat guntur|Gesekan butiran es di awan memisahkan muatan listrik. Loncatan listriknya adalah petir. Kita melihat kilat dulu karena cahaya jauh lebih cepat dari bunyi. Keluar dari air kalau ada petir.
pelangi|Fisika|Pelangi|pelangi warna|Cahaya matahari masuk ke tetes air, dibelokkan, dipantulkan, lalu dibelokkan lagi sehingga warnanya terurai. Pelangi terlihat saat Matahari ada di belakangmu.
langit|Fisika|Langit biru|langit biru senja merah|Udara menghamburkan cahaya biru lebih kuat daripada merah. Saat senja, cahaya menempuh udara lebih jauh, birunya habis terhambur, dan tersisa jingga.
siangmalam|Antariksa|Siang dan malam|siang malam rotasi|Bumi berputar pada porosnya sekali dalam sekitar 24 jam. Sisi yang menghadap Matahari mengalami siang.
musim|Antariksa|Musim|musim kemarau hujan|Poros Bumi miring sekitar 23,5 derajat, sehingga banyak negara punya empat musim. Indonesia di khatulistiwa punya musim hujan dan kemarau yang dipengaruhi angin muson.
bulan|Antariksa|Bulan|bulan purnama sabit|Bulan mengelilingi Bumi sekitar 27 hari. Bentuknya tampak berubah karena bagian terang yang kita lihat berbeda-beda. Bulan memantulkan cahaya Matahari.
matahari|Antariksa|Matahari|matahari bintang|Matahari adalah bintang. Di intinya hidrogen bergabung menjadi helium dan melepaskan energi. Cahayanya butuh sekitar 8 menit untuk sampai ke Bumi.
gravitasi|Fisika|Gravitasi|gravitasi jatuh berat|Gravitasi adalah tarikan antara benda bermassa. Bumi menarikmu ke bawah, dan juga menahan Bulan tetap mengelilingi kita.
planet|Antariksa|Tata surya|planet tata surya|Ada delapan planet: Merkurius, Venus, Bumi, Mars, Jupiter, Saturnus, Uranus, Neptunus. Jupiter yang terbesar.
lautlain|Antariksa|Laut di dunia lain|europa enceladus laut planet lain|Europa (bulan Jupiter) dan Enceladus (bulan Saturnus) diduga menyimpan laut di bawah lapisan es. Ilmuwan penasaran apakah ada kehidupan di sana.
lubang|Antariksa|Lubang hitam|lubang hitam black hole|Lubang hitam adalah tempat dengan gravitasi sangat kuat, sampai cahaya pun tidak bisa keluar.
atom|Kimia|Atom|atom proton elektron|Atom adalah penyusun semua benda. Intinya berisi proton dan neutron, dan elektron ada di sekelilingnya.
molekul|Kimia|H₂O|h2o molekul air rumus kimia|Satu molekul air terdiri dari dua atom hidrogen dan satu atom oksigen. Karena itu ditulis H₂O.
wujud|Kimia|Wujud zat|wujud zat padat cair gas es|Zat bisa padat, cair, atau gas. Es mengapung di air karena air mengembang saat membeku, jadi es kurang padat.
ph|Kimia|Asam dan basa|asam basa ph|pH mengukur asam atau basa. pH 7 netral, di bawahnya asam, di atasnya basa. Air laut sedikit basa, sekitar 8,1.
karat|Kimia|Karat|karat besi berkarat|Besi bereaksi dengan oksigen dan air menjadi karat. Garam mempercepatnya, jadi kapal perlu cat pelindung.
oksigen|Kimia|Oksigen|oksigen udara o2|Sekitar 21 persen udara adalah oksigen dan 78 persen nitrogen. Oksigen juga larut di air, dan itulah yang diambil insang ikan.
fotosintesis|Hayati|Fotosintesis|fotosintesis daun klorofil|Tumbuhan dan alga memakai cahaya, air, dan karbon dioksida untuk membuat gula. Hasil sampingannya oksigen.
sel|Hayati|Sel|sel tubuh|Sel adalah bagian hidup terkecil. Bakteri hanya punya satu sel, sedangkan tubuhmu punya triliunan.
dna|Hayati|DNA|dna gen keturunan|DNA adalah petunjuk pembuatan makhluk hidup, bentuknya seperti tangga berpilin. Kamu mewarisi separuh dari ibu dan separuh dari ayah.
jantung|Hayati|Jantung|jantung darah|Jantung memompa darah yang membawa oksigen ke seluruh tubuh. Jantung anak berdetak sekitar 70 sampai 120 kali per menit saat santai.
otak|Hayati|Otak|otak saraf|Otak mengolah pesan dari indra dan memberi perintah ke tubuh. Tidur membantu otak menyimpan pelajaran.
paru|Hayati|Paru-paru|paru napas manusia|Paru-paru mengambil oksigen dan membuang karbon dioksida. Saat menyelam dengan tabung, jangan pernah menahan napas karena udara di paru-paru mengembang ketika naik.
dino|Hayati|Dinosaurus|dinosaurus punah|Dinosaurus punah sekitar 66 juta tahun lalu, kecuali satu kelompok yang menjadi burung. Reptil laut seperti ikhtiosaurus bukan dinosaurus.
evolusi|Hayati|Adaptasi|adaptasi evolusi menyesuaikan|Adaptasi adalah ciri yang membantu makhluk bertahan hidup. Contohnya bentuk tubuh ramping lumba-lumba yang mengurangi hambatan air.
listrik|Fisika|Listrik|listrik arus baterai|Listrik adalah aliran muatan dalam rangkaian tertutup. Air laut menghantarkan listrik dengan baik karena mengandung ion garam.
magnet|Fisika|Magnet|magnet kutub kompas|Magnet punya kutub utara dan selatan. Kutub senama tolak-menolak. Bumi juga bermagnet, sehingga kompas bekerja.
bunyi|Fisika|Bunyi|bunyi getaran suara|Bunyi adalah getaran yang merambat lewat zat. Getaran cepat terdengar tinggi, getaran lambat terdengar rendah. Di ruang hampa tidak ada bunyi.
redam|Fisika|Bunyi melawan bunyi|interferensi redam noise cancelling gelombang lawan|Kalau puncak satu gelombang bertemu lembah gelombang lain yang sama besar, keduanya saling menghapus. Headphone peredam bising memakai cara ini.
cahaya|Fisika|Cahaya|cahaya pembiasan bengkok|Cahaya melaju sekitar 300.000 kilometer per detik. Saat masuk air ia melambat dan membelok, sehingga sedotan di gelas tampak patah.
energi|Fisika|Energi|energi gerak panas|Energi tidak hilang, hanya berubah bentuk. Contohnya energi gerak arus laut menjadi listrik di turbin.
terbarukan|Teknologi|Energi dari laut|energi terbarukan pasang surut angin surya|Pasang surut, arus, dan ombak bisa memutar turbin tanpa asap. Pasang surut mudah diramalkan karena mengikuti Bulan.
gaya|Fisika|Gaya dan gesekan|gaya gerak dorong tarik gesekan rem|Gaya adalah dorongan atau tarikan. Gesekan mengubah gerak menjadi panas, itulah mengapa rem menjadi hangat.
aksi|Fisika|Aksi dan reaksi|aksi reaksi newton|Kakimu mendorong air ke belakang, air mendorongmu ke depan. Gaya selalu berpasangan.
gir|Teknologi|Roda gigi|roda gigi gir|Roda kecil memutar roda besar: putarannya lebih lambat, tetapi dorongannya lebih kuat. Kebalikannya lebih cepat, tetapi lebih lemah.
robot|Teknologi|Robot|robot sensor|Robot merasakan dengan sensor, mengolah dengan program, lalu bergerak dengan motor. Robot laut bisa menyelam ke tempat yang berbahaya bagi manusia.
ai|Teknologi|Kecerdasan buatan|kecerdasan buatan ai pintar|AI belajar pola dari banyak contoh. AI bisa keliru, jadi manusia tetap harus memeriksa. Aku juga bisa salah menangkap maksudmu.
belajarmesin|Teknologi|Mesin yang belajar|pembelajaran mesin machine learning data latih|Mesin belajar dari contoh yang diberi label. Kalau contohnya sedikit atau berat sebelah, tebakannya ikut buruk. Petunjuk yang tepat lebih penting daripada petunjuk yang banyak.
internet|Teknologi|Internet lewat laut|internet kabel bawah laut|Lebih dari 95 persen data antarbenua mengalir lewat kabel serat optik di dasar laut, bukan satelit.
algoritma|Teknologi|Algoritma|algoritma langkah program|Algoritma adalah urutan langkah untuk menyelesaikan masalah. Resep masakan juga algoritma.
kapalselam|Teknologi|Kapal selam|kapal selam tangki pemberat|Kapal selam mengisi tangki pemberat dengan air supaya turun, lalu mendorong air keluar dengan udara supaya naik.
scuba|Teknologi|Menyelam dengan tabung|scuba tabung selam|Tabung selam biasanya berisi udara biasa yang dimampatkan. Aturan terpenting: terus bernapas, naik perlahan, dan jangan menyelam sendirian.
gps|Teknologi|Menentukan lokasi|gps lokasi satelit|GPS menghitung posisi dari jarak ke beberapa satelit. Sinyalnya tidak menembus laut, jadi kapal selam memakai bunyi dan sensor gerak.
koordinat|Matematika|Koordinat|koordinat peta titik sumbu|Titik ditulis (x, y): geser ke kanan dulu, baru ke atas. Tiga lingkaran jarak yang berpotongan bisa menunjukkan satu titik.
pecahan|Matematika|Pecahan|pecahan setengah seperempat|Pecahan menunjukkan bagian dari keseluruhan. Sekitar 7/10 permukaan Bumi adalah laut.
persen|Matematika|Persen|persen diskon|Persen berarti per seratus. 25% sama dengan 25/100 atau seperempat.
sudut|Matematika|Sudut|sudut derajat|Satu putaran penuh 360 derajat, setengah putaran 180 derajat, dan sudut siku-siku 90 derajat.
luas|Matematika|Luas dan keliling|luas keliling persegi|Luas persegi panjang = panjang × lebar. Keliling = jumlah semua sisinya.
volume|Matematika|Volume|volume balok kubus liter|Volume balok = panjang × lebar × tinggi. Satu liter sama dengan 1.000 cm³.
negatif|Matematika|Bilangan negatif|bilangan negatif minus di bawah nol|Bilangan negatif lebih kecil dari nol. Ketinggian −20 meter berarti 20 meter di bawah permukaan laut.
peluang|Matematika|Peluang|peluang kemungkinan dadu|Peluang = kejadian yang diinginkan : semua kemungkinan. Peluang muncul angka 6 pada dadu adalah 1/6.
rata|Matematika|Rata-rata|rata rata mean|Jumlahkan semua data, lalu bagi dengan banyaknya data. Rata-rata 4, 6, dan 8 adalah 18 : 3 = 6.
aljabar|Matematika|Aljabar|aljabar x persamaan|Huruf mewakili bilangan yang belum diketahui. Kalau x + 5 = 12, maka x = 7.
kecepatan|Matematika|Jarak, waktu, kecepatan|kecepatan jarak waktu laju|Kecepatan = jarak : waktu. Kapal yang menempuh 30 km dalam 2 jam melaju 15 km per jam.
pythagoras|Matematika|Pythagoras|pythagoras segitiga siku|Pada segitiga siku-siku, a² + b² = c². Contohnya 3, 4, dan 5.
kpk|Matematika|KPK dan FPB|kpk fpb kelipatan faktor|KPK adalah kelipatan bersama terkecil, FPB faktor bersama terbesar. Untuk 6 dan 8: KPK 24, FPB 2.
prima|Matematika|Bilangan prima|prima bilangan|Bilangan prima hanya habis dibagi 1 dan dirinya sendiri: 2, 3, 5, 7, 11, dan seterusnya.
`;
export const KARTU = K.trim().split('\n').map(b => { const [id, bidang, judul, kunci, isi] = b.split('|'); return { id, bidang, judul, kunci: kunci.split(' '), isi }; });
export const kartuById = Object.fromEntries(KARTU.map(k => [k.id, k]));

// tingkat | zona (- = di mana saja) | kartu | soal | benar | salah | salah | mengapa
const T = `
1|-|gurita|Berapa jantung gurita?|3|1|8|Dua jantung untuk insang, satu untuk seluruh tubuh.
1|karang|karang|Karang itu sebenarnya apa?|Hewan|Batu|Tumbuhan|Polip karang adalah hewan kecil yang membangun rumah kapur.
1|-|napaspaus|Paus bernapas memakai apa?|Paru-paru|Insang|Kulit|Paus mamalia, jadi ia harus naik mengambil udara.
1|-|hiupaus|Ikan terbesar di dunia adalah...|Hiu paus|Paus biru|Tuna|Paus biru lebih besar, tetapi ia mamalia, bukan ikan.
1|-|kudalaut|Siapa yang mengandung pada kuda laut?|Jantan|Betina|Tidak ada|Jantan menyimpan telur di kantong perutnya.
1|-|asin|Garam di laut terutama berasal dari...|Batu yang terkikis|Keringat ikan|Awan|Hujan dan sungai membawa mineral batuan ke laut.
1|kapal|ombak|Apa yang paling sering membuat ombak?|Angin|Ikan berenang|Bulan|Bulan membuat pasang surut. Ombak sehari-hari dibuat angin.
1|lamun|penyu|Penyu bisa mengira kantong plastik sebagai...|Ubur-ubur|Batu|Penyu lain|Bentuk dan gerakannya mirip saat hanyut.
1|-|insang|Ikan mengambil oksigen lewat...|Insang|Sirip|Sisik|Insang menyaring oksigen yang larut di air.
1|bakau|bakau|Akar bakau berguna untuk...|Menahan ombak|Membuat garam|Mengusir hujan|Akar rapat memecah tenaga ombak dan menahan tanah.
1|-|badut|Teman serumah ikan badut adalah...|Anemon|Hiu|Bulu babi|Keduanya saling menolong. Itu simbiosis.
1|-|ubur|Hewan laut mana yang tidak punya otak?|Ubur-ubur|Gurita|Lumba-lumba|Ubur-ubur hanya punya jaring saraf sederhana.
2|-|tekanan|Di permukaan 1 atm. Berapa tekanan di kedalaman 20 m?|3 atm|2 atm|20 atm|1 atm udara + 2 atm air.
2|-|cahayaair|Warna apa yang hilang lebih dulu saat menyelam?|Merah|Biru|Hijau|Air menyerap cahaya merah paling cepat.
2|dalam|biolumi|Di laut gelap, bagaimana banyak hewan mendapat cahaya?|Membuatnya sendiri|Dari Bulan|Dari api|Reaksi kimia di tubuhnya menghasilkan cahaya.
2|karang|pucat|Mengapa karang memutih?|Kepanasan lalu kehilangan alga|Terkena salju|Kebanyakan ikan|Alga kecil itulah pemberi warnanya.
2|kapal|apung|Mengapa kapal besi mengapung?|Memindahkan banyak air|Besinya ringan|Ditahan ikan|Gaya apung sama dengan berat air yang dipindahkan.
2|-|bunyiair|Bunyi merambat lebih cepat di...|Air laut|Udara|Ruang hampa|Sekitar 1.500 m/s di air, 340 m/s di udara.
2|-|rantai|Mana urutan rantai makanan yang benar?|Fitoplankton, udang kecil, ikan|Ikan, fitoplankton, hiu|Hiu, udang, alga|Rantai dimulai dari pembuat makanan.
2|lamun|lamun|Hewan mana pemakan lamun?|Dugong|Hiu|Paus bungkuk|Dugong menyedot lamun seperti penyedot debu.
2|-|plankton|Kira-kira berapa bagian oksigen Bumi dibuat plankton laut?|Setengah|Seperseribu|Tidak ada|Fitoplankton kecil, tetapi jumlahnya luar biasa.
2|kubah|terbarukan|Energi laut mana yang paling mudah diramal?|Pasang surut|Badai|Hujan|Pasang surut mengikuti gerak Bulan.
2|-|wujud|Mengapa es mengapung di air?|Es kurang padat|Es lebih dingin|Es licin|Air mengembang saat membeku.
2|-|scuba|Aturan terpenting saat menyelam dengan tabung?|Jangan menahan napas|Naik secepatnya|Menutup mata|Udara di paru-paru mengembang saat kita naik.
2|karam|karat|Kapal besi karam berkarat karena besi bertemu...|Oksigen dan air|Pasir|Cahaya|Garam membuat prosesnya makin cepat.
3|-|sonar|Gema kembali setelah 2 detik. Bunyi 1.500 m/s. Berapa jaraknya?|1.500 m|3.000 m|750 m|1.500 × 2 : 2, karena bunyi pergi dan pulang.
3|dalam|ventilasi|Air 300 °C di cerobong laut dalam tidak mendidih karena...|Tekanannya besar|Airnya asin sekali|Tidak ada api|Tekanan tinggi menaikkan titik didih.
3|-|redam|Dua gelombang berlawanan bertemu. Apa yang terjadi?|Saling menghapus|Makin keras|Berubah warna|Puncak bertemu lembah, jumlahnya nol.
3|-|massajenis|Benda 2 kg bervolume 4 liter. Di air tawar ia...|Mengapung|Tenggelam|Melayang di tengah|2 : 4 = 0,5 kg/L, lebih kecil dari air (1 kg/L).
3|-|asam|Gas apa yang membuat laut makin asam?|Karbon dioksida|Oksigen|Nitrogen|CO₂ larut dan membentuk asam lemah.
3|dalam|palung|Palung terbentuk ketika...|Satu lempeng menunjam|Air menggali tanah|Paus menggali|Lempeng samudra masuk ke bawah lempeng lain.
3|-|gps|Mengapa GPS tidak bekerja di dalam laut?|Sinyal radionya terserap air|Satelitnya tidur|Terlalu banyak ikan|Karena itu penyelam memakai bunyi.
3|-|tekanan|Balon 6 liter dibawa dari 1 atm ke 3 atm. Volumenya kira-kira...|2 liter|18 liter|6 liter|Tekanan 3 kali, volume menjadi sepertiga.
3|-|penyu|Pasir sarang penyu makin hangat. Akibatnya?|Lebih banyak betina|Lebih banyak jantan|Telur makin besar|Suhu sarang menentukan jenis kelamin.
3|kapal|kecepatan|Kapal melaju 18 km/jam selama 20 menit. Jaraknya?|6 km|18 km|360 km|20 menit = 1/3 jam, dan 18 : 3 = 6.
3|-|lautlain|Di mana diduga ada laut di bawah es?|Europa|Matahari|Merkurius|Europa adalah salah satu bulan Jupiter.
`;
export const TEKA = T.trim().split('\n').map((b, i) => { const [t, zona, kartu, soal, b1, s1, s2, sebab] = b.split('|'); return { id: 't' + i, tingkat: +t, zona, kartu, soal, opsi: [b1, s1, s2], sebab }; });

const acak = a => a[Math.floor(Math.random() * a.length)], ri = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
export function soalHitung(t) {
  const m = ri(0, 2); let soal, b, s1, s2, sebab, u = '';
  if (t === 1) {
    const a = ri(3, 9), c = ri(3, 9);
    if (m === 0) { soal = `Ada ${a} kerang, tiap kerang punya ${c} mutiara. Berapa mutiara semuanya?`; b = a * c; s1 = a + c; s2 = a * c + a; sebab = `${a} × ${c} = ${b}.`; }
    else if (m === 1) { soal = `Kamu di kedalaman ${a * 3} m lalu naik ${c} m. Sekarang di kedalaman berapa?`; if (a * 3 <= c) return soalHitung(t); b = a * 3 - c; s1 = a * 3 + c; s2 = b + 2; u = ' m'; sebab = `${a * 3} − ${c} = ${b}.`; }
    else { soal = `${a * c} ikan berenang dalam ${a} kelompok sama besar. Berapa ikan tiap kelompok?`; b = c; s1 = c + 2; s2 = a * c - a; sebab = `${a * c} : ${a} = ${c}.`; }
  } else if (t === 2) {
    const a = ri(2, 6);
    if (m === 0) { soal = `Berapa tekanan di kedalaman ${a * 10} m?`; b = a + 1; s1 = a; s2 = a * 10; u = ' atm'; sebab = `1 atm udara + ${a} atm air.`; }
    else if (m === 1) { const p = acak([10, 25, 50]); const n = acak([40, 80, 120, 200]); soal = `Terumbu ini ${n} m². ${p}% di antaranya sudah pulih. Berapa luas yang pulih?`; b = n * p / 100; s1 = n - b === b ? b + 15 : n - b; s2 = b + 10; u = ' m²'; sebab = `${p}/100 × ${n} = ${b}.`; }
    else { const v = ri(4, 12), w = ri(3, 8); soal = `Kapal selam melaju ${v} m/detik selama ${w} detik. Berapa jaraknya?`; b = v * w; s1 = v + w; s2 = v * w + v; u = ' m'; sebab = `Jarak = ${v} × ${w}.`; }
  } else {
    if (m === 0) { const w = ri(1, 4) * 2; soal = `Gema sonar kembali setelah ${w} detik. Bunyi 1.500 m/s. Berapa jaraknya?`; b = 750 * w; s1 = 1500 * w; s2 = 375 * w; u = ' m'; sebab = `1.500 × ${w} : 2.`; }
    else if (m === 1) { const x = ri(3, 12), k = ri(2, 5), c = ri(1, 9); soal = `${k}x + ${c} = ${k * x + c}. Berapa x?`; b = x; s1 = x + c; s2 = x + 2; if (s1 === s2) s2 = x - 1; sebab = `(${k * x + c} − ${c}) : ${k} = ${x}.`; }
    else { const [p, q, r] = acak([[3, 4, 5], [6, 8, 10], [5, 12, 13], [9, 12, 15]]); soal = `Kabel ditarik miring: ${p} m mendatar dan ${q} m ke atas. Berapa panjangnya?`; b = r; s1 = p + q; s2 = r + 1; u = ' m'; sebab = `√(${p}² + ${q}²) = ${r}.`; }
  }
  const f = n => n.toLocaleString('id-ID') + u;
  return { id: 'h', tingkat: t, zona: '-', kartu: null, soal, opsi: [f(b), f(s1), f(s2)], sebab };
}

// id, nama, latin, zona, bangun, ukuran (m), jumlah, fakta
export const SPESIES = [
  ['badut', 'Ikan badut', 'Amphiprion ocellaris', 'karang', 'ikan', .45, 4, 'Lendir tubuhnya membuatnya kebal sengatan anemon.', 'badut'],
  ['botana', 'Botana biru', 'Paracanthurus hepatus', 'karang', 'ikan', .6, 4, 'Punya duri tajam di pangkal ekornya untuk membela diri.', 'karang'],
  ['kakatua', 'Ikan kakatua', 'Scaridae', 'karang', 'ikan', .9, 3, 'Ia mengunyah karang mati, lalu kotorannya menjadi pasir putih.', 'karang'],
  ['kerapu', 'Kerapu', 'Epinephelus', 'karam', 'ikan', 1.3, 2, 'Banyak kerapu lahir betina, lalu sebagian berubah menjadi jantan.', 'rantai'],
  ['barakuda', 'Barakuda', 'Sphyraena', 'lepas', 'ikan', 1.7, 3, 'Tubuhnya panjang ramping untuk melesat menyergap mangsa.', 'rantai'],
  ['tuna', 'Tuna sirip kuning', 'Thunnus albacares', 'lepas', 'ikan', 1.9, 4, 'Tuna harus terus berenang supaya air mengalir ke insangnya.', 'insang'],
  ['napoleon', 'Napoleon', 'Cheilinus undulatus', 'karang', 'ikan', 1.9, 1, 'Punya jenong besar di dahi. Hewan ini terancam punah.', 'karang'],
  ['raja', 'Ikan raja laut', 'Latimeria menadoensis', 'dalam', 'ikan', 1.7, 1, 'Fosil hidup dari Sulawesi. Siripnya bergerak bergantian seperti berjalan.', 'raja'],
  ['sungut', 'Ikan sungut ganda', 'Melanocetus', 'dalam', 'sungut', .9, 2, 'Umpan di kepalanya menyala berkat bakteri.', 'sungut'],
  ['hiu', 'Hiu karang sirip hitam', 'Carcharhinus melanopterus', 'karang', 'hiu', 2.2, 2, 'Pemalu terhadap manusia. Terumbu yang sehat biasanya punya hiu.', 'hiu'],
  ['hiupaus', 'Hiu paus', 'Rhincodon typus', 'lepas', 'hiu', 9, 1, 'Pola totolnya berbeda pada setiap hiu paus, seperti sidik jari.', 'hiupaus'],
  ['manta', 'Pari manta', 'Mobula birostris', 'lepas', 'pari', 4.5, 2, 'Punya otak terbesar di antara semua ikan.', 'plankton'],
  ['penyu', 'Penyu hijau', 'Chelonia mydas', 'lamun', 'penyu', 1.5, 3, 'Bisa menahan napas berjam-jam saat beristirahat.', 'penyu'],
  ['dugong', 'Dugong', 'Dugong dugon', 'lamun', 'dugong', 2.8, 2, 'Kerabat jauh gajah yang hidup di laut.', 'dugong'],
  ['lumba', 'Lumba-lumba', 'Tursiops', 'lepas', 'lumba', 2.5, 4, 'Tidur dengan separuh otaknya bergantian supaya tetap bisa bernapas.', 'lumba'],
  ['paus', 'Paus bungkuk', 'Megaptera novaeangliae', 'lepas', 'paus', 5, 1, 'Sirip dadanya bisa sepanjang sepertiga tubuhnya. Ini Bintik, masih anak-anak.', 'bungkuk'],
  ['gurita', 'Gurita', 'Octopus cyanea', 'karam', 'gurita', 1, 1, 'Bisa menyelinap lewat celah sebesar paruhnya.', 'gurita'],
  ['ubur', 'Ubur-ubur', 'Aurelia', 'lepas', 'ubur', .9, 8, 'Sudah ada di laut lebih dari 500 juta tahun, sebelum dinosaurus.', 'ubur'],
  ['kudalaut', 'Kuda laut', 'Hippocampus', 'lamun', 'kudalaut', .5, 3, 'Berpegangan pada lamun dengan ekornya supaya tidak hanyut.', 'kudalaut'],
  ['bintang', 'Bintang laut biru', 'Linckia laevigata', 'karang', 'bintang', .5, 5, 'Bergerak dengan ratusan kaki tabung di bawah tubuhnya.', 'bintanglaut'],
  ['bulubabi', 'Bulu babi', 'Diadema setosum', 'karang', 'bulubabi', .5, 5, 'Memakan alga sehingga karang tidak tertutup. Durinya tajam, jangan disentuh.', 'rantai'],
  ['kima', 'Kima raksasa', 'Tridacna gigas', 'karang', 'kima', 1.1, 3, 'Kerang terbesar di dunia. Alga di tubuhnya memberinya makanan.', 'alga'],
  ['kepiting', 'Kepiting', 'Brachyura', 'bakau', 'kepiting', .5, 4, 'Berganti kulit saat tumbuh, karena cangkangnya tidak ikut membesar.', 'bakau'],
  ['cacing', 'Cacing tabung', 'Siboglinidae', 'ventilasi', 'cacing', 1.6, 5, 'Hidup tanpa cahaya Matahari. Bakteri di tubuhnya membuat makanan dari zat kimia cerobong.', 'ventilasi'],
].map(([id, nama, latin, zona, bangun, ukuran, jumlah, fakta, kartu]) => ({ id, nama, latin, zona, bangun, ukuran, jumlah, fakta, kartu }));

export const TEMPAT = {
  kapal: { nama: 'Kapal Nusa Biru', x: -12, z: 0, y: 2.6, kunci: 'kapal riset nusa biru' },
  pantai: { nama: 'Pantai STEM City', x: 30, z: -204, y: null, kunci: 'pantai pasir kota' },
  dermaga: { nama: 'Dermaga', x: -60, z: -158, y: 1.4, kunci: 'dermaga pelabuhan' },
  karang: { nama: 'Taman Karang', x: -105, z: -78, y: -6, kunci: 'taman karang terumbu' },
  lamun: { nama: 'Padang Lamun', x: 125, z: -112, y: -4, kunci: 'padang lamun' },
  bakau: { nama: 'Hutan Bakau', x: -225, z: -172, y: -1, kunci: 'hutan bakau mangrove' },
  mercusuar: { nama: 'Pulau Mercusuar', x: 225, z: -12, y: null, kunci: 'pulau mercusuar' },
  karam: { nama: 'Kapal Karam', x: -180, z: 62, y: -24, kunci: 'kapal karam bangkai' },
  kubah: { nama: 'Kubah Palapa', x: 70, z: 122, y: -37, kunci: 'kubah palapa kota gelembung stasiun' },
  ventilasi: { nama: 'Cerobong Panas', x: 175, z: 215, y: -60, kunci: 'cerobong panas ventilasi', dalam: 1 },
  palung: { nama: 'Palung Sunyi', x: -15, z: 285, y: -95, kunci: 'palung sunyi dalam', dalam: 1 },
};

// Warga dan makhluk yang bisa diajak bicara. t: [kode, pertanyaan, jawaban]
export const WARGA = {
  rumi: { nama: 'Kapten Rumi', peran: 'Kapten Nusa Biru', di: [-6, 2.6, 2.4], arah: -1.9, rupa: { kulit: '#8a5a3c', rambut: '#2a2230', topi: '#ffffff', baju: '#0f4c6b', celana: '#0b2f45', aksen: '#ffc94a' }, kartu: ['gps', 'ombak', 'apung'],
    sapa: 'Selamat datang di geladak! Laut sedang sunyi, tetapi mata kita tetap terbuka.',
    t: [['siapa', 'Siapa kamu?', 'Aku Rumi, kapten Nusa Biru. Kapal ini tidak memakai solar: atapnya panel surya dan lambungnya menyimpan baterai.'],
      ['dengung', 'Apa itu Dengung?', 'Bunyi rendah dari arah selatan, dari palung. Mulai terdengar sebulan lalu, dan sejak itu lumba-lumba jarang mampir.'],
      ['kerja', 'Apa tugas kapten?', 'Membaca cuaca, menjaga awak, dan memutuskan kapan kita TIDAK berangkat. Yang terakhir itu paling sulit.'],
      ['takut', 'Pernah takut di laut?', 'Pernah. Takut itu alarm yang berguna. Aku berhenti, bernapas, lalu memeriksa keadaan satu per satu.'],
      ['saran', 'Ada saran untukku?', 'Lihat pengukur kedalaman di kanan layarmu. Laut berubah total setiap sepuluh meter.']] },
  togi: { nama: 'Kak Togi', peran: 'Insinyur kapal selam', di: [17.5, 2.6, -4.2], arah: 1.2, rupa: { kulit: '#c58b5f', rambut: '#1c1c1c', baju: '#ff6b57', celana: '#34434d', aksen: '#ffc94a' }, kartu: ['kapalselam', 'gir', 'tekanan'],
    sapa: 'Hati-hati, ada kunci inggris di lantai. Dan di meja. Dan mungkin di topiku.',
    t: [['siapa', 'Siapa kamu?', 'Togi, tukang rakit Pari-1. Bentuknya meniru pari manta karena sayap lebarnya hemat tenaga.'],
      ['pari', 'Kenapa bentuknya seperti pari?', 'Meniru alam disebut biomimikri. Pari manta bisa meluncur jauh dengan sedikit kepakan. Aku mencontek dari yang terbaik.'],
      ['gagal', 'Pernah gagal membuat alat?', 'Pari-1 ini percobaan ke-14. Tiga belas yang lain mengajariku apa yang jangan diulang.'],
      ['jadi', 'Bagaimana jadi insinyur?', 'Bongkar barang rusak (minta izin dulu!), gambar idemu, coba, catat, ulangi. Sekolahnya menyusul.'],
      ['energi', 'Pari-1 memakai tenaga apa?', 'Baterai. Diisi dari turbin arus di Kubah Palapa. Tidak ada asap, tidak ada tetesan minyak.']] },
  kaia: { nama: 'Bu Kaia', peran: 'Ahli biologi karang', di: [-98, null, -72], arah: 1.5, selam: 1, rupa: { kulit: '#a86f49', hijab: '#ff8fa3', baju: '#12b5a6', celana: '#0b2f45', aksen: '#ffffff' }, kartu: ['karang', 'pucat', 'alga', 'asam'],
    sapa: 'Pelan-pelan, siripmu hampir menyentuh karang. Yang kecil itu umurnya sudah lima tahun!',
    t: [['siapa', 'Siapa kamu?', 'Kaia. Aku merawat bayi karang di sini, seperti perawat di rumah sakit, tetapi pasiennya tidak pernah mengeluh.'],
      ['tumbuh', 'Seberapa cepat karang tumbuh?', 'Karang bercabang bisa tumbuh sekitar 10 sentimeter setahun. Karang otak hanya beberapa milimeter sampai satu sentimeter.'],
      ['bantu', 'Bagaimana aku bisa membantu karang?', 'Jangan menyentuh atau menginjaknya, kurangi sampah, hemat listrik, dan ceritakan ke temanmu.'],
      ['takut', 'Tidak takut hiu?', 'Hiu karang di sini pemalu. Kalau hiu masih ada, itu kabar baik: artinya terumbunya sehat.'],
      ['paus', 'Kamu melihat Bintik?', 'Anak paus itu berputar-putar di utara. Ia memanggil terus, tetapi tidak pernah ada yang menjawab.']] },
  lumi: { nama: 'Lumi', peran: 'Penjaga penyu cilik', di: [38, null, -197], arah: 0, rupa: { kulit: '#d9a273', rambut: '#4a2c1a', kuncir: 1, baju: '#ffc94a', celana: '#12b5a6', aksen: '#ff6b57', kecil: 1 }, kartu: ['penyu', 'plastik', 'jaring'],
    sapa: 'Sssst! Jangan injak lingkaran itu, di bawahnya ada seratus telur penyu!',
    t: [['siapa', 'Siapa kamu?', 'Lumi, sembilan tahun, penjaga penyu resmi. Yah, resmi menurut kakekku.'],
      ['telur', 'Berapa telur penyu?', 'Sekitar seratus butir dalam satu sarang. Dari seribu tukik, mungkin hanya satu yang tumbuh dewasa. Makanya kami jaga.'],
      ['lampu', 'Kenapa pantainya gelap?', 'Tukik mencari laut dari cahaya paling terang. Lampu kota membuat mereka salah jalan, jadi kami matikan.'],
      ['cita', 'Cita-citamu apa?', 'Bicara bahasa penyu. Zetta bilang belum ada penerjemahnya, jadi aku yang akan membuatnya.'],
      ['main', 'Mau main?', 'Mau! Lomba memungut sampah. Yang kalah... tidak ada, soalnya pantainya yang menang.']] },
  banyu: { nama: 'Pak Banyu', peran: 'Nelayan dermaga', di: [-60, 1.4, -166], arah: 0, rupa: { kulit: '#7a4c30', rambut: '#d8d8d8', caping: 1, baju: '#3b7d8c', celana: '#5b4636', aksen: '#f2c078' }, kartu: ['pasang', 'arus', 'bakau', 'rantai'],
    sapa: 'Duduk dulu, Nak. Ikan tidak suka orang yang terburu-buru.',
    t: [['siapa', 'Siapa Bapak?', 'Banyu. Empat puluh tahun melaut. Dulu pakai bintang, sekarang pakai bintang dan sedikit GPS.'],
      ['ikan', 'Kenapa ikan berkurang?', 'Dulu kami ambil sebanyak-banyaknya. Sekarang ada wilayah larang tangkap. Ikan besar bertelur di sana, dan limpahannya sampai ke kami.'],
      ['jaring', 'Jaring hilang ke mana?', 'Tenggelam dan terus menjerat. Sekarang jaring kami diberi tanda, jadi kalau hanyut bisa dicari pemiliknya.'],
      ['bulan', 'Kenapa melihat bulan?', 'Purnama dan bulan baru membuat pasang paling tinggi. Perahuku bisa kandas kalau aku lupa kalender.'],
      ['bakau', 'Apa pentingnya bakau?', 'Hutan bakau di barat itu kamar bayi ikan. Bakau hilang, jaringku kosong.']] },
  wening: { nama: 'Profesor Wening', peran: 'Kepala Kubah Palapa', di: [70, -38, 101], arah: 0, rupa: { kulit: '#c99772', rambut: '#8d8d99', sanggul: 1, baju: '#f2fbf8', celana: '#5a4b8a', aksen: '#12b5a6', kacamata: 1 }, kartu: ['terbarukan', 'fotosintesis', 'lautlain', 'plankton'],
    sapa: 'Silakan bernapas biasa. Udara di sini buatan alga, dan mereka bangga sekali.',
    t: [['siapa', 'Siapa Profesor?', 'Wening, ahli oseanografi. Aku pindah ke bawah laut karena di atas terlalu berisik.'],
      ['air', 'Kenapa air tidak masuk?', 'Tekanan udara di dalam kubah dibuat sama dengan tekanan air di luar. Air ingin masuk, udara menahannya. Coba tekan gelas terbalik ke dalam ember.'],
      ['makan', 'Di sini makan apa?', 'Sayur hidroponik, ikan secukupnya, dan kue alga. Yang terakhir rasanya... ilmiah.'],
      ['jauh', 'Laut sudah dijelajahi semua?', 'Belum. Baru sekitar seperempat dasar laut yang dipetakan dengan rinci. Permukaan Mars justru lebih lengkap petanya.'],
      ['dengung', 'Profesor mendengar Dengung?', 'Setiap malam. Nadanya tetap, tidak pernah lelah. Makhluk hidup tidak bernyanyi seperti itu. Mesin iya.']] },
  otto: { nama: 'Otto', peran: 'Gurita penghuni kapal karam', di: [-176, null, 76], arah: 0, hewan: 1, kartu: ['gurita', 'biolumi', 'evolusi'],
    sapa: '(Zetta menerjemahkan warna kulitnya.) "Kamu datang membawa kepiting? Tidak? Ya sudah, silakan masuk."',
    t: [['siapa', 'Siapa kamu?', '"Otto. Delapan lengan, tiga jantung, satu rumah karam dengan pemandangan bagus."'],
      ['warna', 'Bagaimana kamu ganti warna?', '"Ribuan kantong warna kecil di kulitku. Kubuka, kututup. Lucunya, mataku sendiri mungkin tidak membedakan warna."'],
      ['toples', 'Bisa membuka toples?', '"Dari luar dan dari dalam. Manusia menyebutnya cerdas. Aku menyebutnya makan siang."'],
      ['kapal', 'Kapal apa ini?', '"Samudra Raya. Dulu bising, sekarang rumah kerapu, karang, dan aku. Rongsokan yang beruntung."'],
      ['sungguh', 'Zetta sungguh mengerti kamu?', '"Tidak sepenuhnya. Ia membaca warna dan gerakku lalu menebak. Ilmuwan sungguhan juga sedang mencobanya."']] },
  bintik: { nama: 'Bintik', peran: 'Anak paus bungkuk', di: [0, 0, 0], arah: 0, hewan: 1, bergerak: 1, kartu: ['bungkuk', 'napaspaus', 'bisinglaut'],
    sapa: '(Zetta menebak dari nadanya.) "Uuuu... Ibu? Oh, kamu. Kamu kecil sekali."',
    t: [['siapa', 'Kamu Bintik?', '"Iya. Ada bintik putih di ekorku. Kata Ibu, tidak ada yang sama."'],
      ['ibu', 'Di mana ibumu?', '"Kami menyelam bersama, lalu ada bunyi MMMMM. Aku memanggil, tapi suaraku tenggelam."'],
      ['makan', 'Kamu makan apa?', '"Aku masih minum susu Ibu. Susunya kental seperti pasta gigi, supaya tidak larut di laut."'],
      ['main', 'Mau berenang bersama?', '"Mau! Tapi aku harus naik mengambil napas setiap beberapa menit, ya."'],
      ['takut', 'Kamu takut?', '"Sedikit. Tapi kalau kamu di sini, takutnya jadi lebih kecil."']] },
};

export const GELAR = ['Perenang Baru', 'Pengamat Ombak', 'Sahabat Karang', 'Juru Selam Muda', 'Detektif Arus', 'Perakit Laut', 'Pemburu Gema', 'Ilmuwan Samudra', 'Penjaga Palung', 'Penjaga Samudra'];
export const WARNA = { merah: '#e8443a', jingga: '#ff8a3d', kuning: '#ffcf3f', hijau: '#3fbf6a', biru: '#2f86ff', tosca: '#17c3b2', ungu: '#8b5cf6', pink: '#ff7eb6', putih: '#f7fbfa', hitam: '#2b3440', emas: '#d9a520' };
