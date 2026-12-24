"""Seri 5: Bahasa Indonesia. 16 bacaan baru (8 informasi, 8 sastra) dan soal kebahasaan."""
from alat import p, m, t, bacaan
import gambar as G
from poster import poster

I_, S_ = "Teks Informasi", "Teks Sastra"

INFORMASI = [
    bacaan("s5-gurita", I_, "Si Pandai Menyamar di Laut",
"""Gurita adalah hewan laut bertubuh lunak dengan delapan lengan. Karena tidak memiliki tulang, gurita dapat menyelinap ke celah batu yang sangat sempit.

Kulit gurita mengandung sel-sel berisi zat warna. Dalam waktu singkat, warna dan pola kulitnya dapat berubah mirip karang atau pasir di sekitarnya. Dengan cara itu, pemangsa sulit menemukannya.

Jika tetap ketahuan, gurita menyemburkan cairan gelap seperti tinta. Saat air menjadi keruh, gurita segera berenang menjauh.""", [
        p("L", "Berapa banyak lengan gurita?", ["Delapan", "Enam", "Sepuluh", "Empat"], "Paragraf pertama."),
        p("L", "Apa yang disemburkan gurita saat ketahuan?", ["Cairan gelap seperti tinta", "Pasir halus", "Air panas", "Gelembung sabun"], "Paragraf ketiga."),
        p("H", "Mengapa gurita dapat masuk ke celah yang sempit?", ["Tubuhnya lunak dan tidak bertulang", "Lengannya berjumlah delapan", "Warnanya dapat berubah", "Ia menyemburkan tinta"], "Paragraf pertama menghubungkan tubuh tanpa tulang dengan celah sempit."),
        p("H", "Gagasan pokok paragraf kedua adalah ....", ["gurita mengubah warna kulit untuk bersembunyi", "gurita memakan karang", "karang berwarna sama dengan pasir", "pemangsa gurita sangat banyak"], "Seluruh kalimat membahas penyamaran."),
        m("H", "Pilih SEMUA cara gurita melindungi diri menurut teks.", ["Mengubah warna dan pola kulit", "Menyemburkan cairan gelap", "Menyelinap ke celah sempit"], ["Menggigit dengan cangkang", "Mengeluarkan bunyi keras"], "Ketiganya ada di teks."),
    ]),
    bacaan("s5-garis", I_, "Garam di Jalan Semut",
"""Semut sering berjalan beriringan membentuk garis panjang. Bagaimana mereka tahu jalan yang harus dilewati?

Saat seekor semut menemukan makanan, ia meninggalkan jejak bau dalam perjalanan pulang. Semut lain mencium jejak itu dengan antenanya, lalu mengikutinya. Makin banyak semut yang lewat, makin kuat baunya.

Ketika makanan sudah habis, semut tidak lagi menambah jejak. Bau pun menguap perlahan, dan barisan semut bubar. Kamu dapat mencobanya dengan mengusap jalur semut memakai kain basah. Barisan itu akan kacau beberapa saat.""", [
        p("L", "Apa yang ditinggalkan semut setelah menemukan makanan?", ["Jejak bau", "Butiran pasir", "Potongan daun", "Garis air"], "Paragraf kedua."),
        p("L", "Dengan apa semut mencium jejak itu?", ["Antena", "Kaki belakang", "Mata", "Sayap"], "Paragraf kedua."),
        p("H", "Mengapa barisan semut bubar setelah makanan habis?", ["Jejak bau tidak ditambah lagi lalu menguap", "Semut takut pada kain", "Antena semut patah", "Semut lupa sarangnya untuk selamanya"], "Paragraf ketiga."),
        p("H", "Barisan semut kacau setelah jalurnya diusap kain basah karena ....", ["jejak baunya terhapus", "semut tidak dapat berenang jauh", "kain itu berisi makanan", "antenanya ikut terhapus"], "Menghapus jalur berarti menghapus bau."),
        p("H", "Tujuan penulis menyampaikan teks tersebut adalah ....", ["menjelaskan cara semut menemukan jalan", "mengajak pembaca memelihara semut", "menjual racun semut", "menceritakan dongeng semut yang bisa bicara"], "Teks menjawab pertanyaan di paragraf pertama."),
    ]),
    bacaan("s5-kopra", I_, "Pohon Seribu Guna",
"""Kelapa sering disebut pohon seribu guna karena hampir semua bagiannya bermanfaat. Daging buahnya diparut untuk diambil santannya atau dikeringkan menjadi kopra. Kopra kemudian diolah menjadi minyak.

Air kelapa muda diminum untuk melepas dahaga. Tempurungnya dibuat menjadi arang atau kerajinan. Sabut kelapa diolah menjadi keset, sapu, dan tali.

Daun mudanya, yang disebut janur, dianyam menjadi hiasan dan pembungkus ketupat. Batang kelapa yang sudah tua dapat digunakan sebagai bahan bangunan.""", [
        p("L", "Daun kelapa yang masih muda disebut ....", ["janur", "kopra", "sabut", "tempurung"], "Paragraf ketiga."),
        p("L", "Bagian kelapa yang diolah menjadi keset adalah ....", ["sabut", "tempurung", "janur", "air"], "Paragraf kedua."),
        p("H", "Mengapa kelapa disebut pohon seribu guna?", ["Hampir semua bagiannya dapat dimanfaatkan", "Pohonnya berumur seribu tahun", "Buahnya berjumlah seribu", "Harganya seribu rupiah"], "Kalimat pertama."),
        p("H", "Urutan yang tepat dalam memperoleh minyak dari kelapa menurut teks adalah ....", ["daging buah dikeringkan menjadi kopra, lalu diolah menjadi minyak", "sabut dikeringkan, lalu diperas", "tempurung dibakar, lalu disaring", "janur direbus, lalu dipres"], "Paragraf pertama."),
        t("H", "Tentukan benar atau salah berdasarkan teks.", [("Tempurung kelapa dapat dibuat arang.", True), ("Batang kelapa tua tidak berguna.", False), ("Janur dipakai membungkus ketupat.", True)], "Batang tua dipakai sebagai bahan bangunan."),
    ]),
    bacaan("s5-wayang", I_, "Mengenal Wayang Kulit",
"""Wayang kulit adalah seni pertunjukan yang dimainkan oleh seorang dalang. Tokoh-tokohnya dibuat dari kulit kerbau yang dikeringkan, dipahat, lalu diwarnai.

Pada pertunjukan, dalang duduk di belakang layar putih yang disebut kelir. Lampu di atasnya membuat bayangan wayang tampak pada kelir. Dalang menggerakkan wayang, mengisi suara para tokoh, dan memimpin iringan gamelan.

Cerita wayang sering memuat pesan tentang kejujuran, keberanian, dan kesetiaan. Pada tahun 2003, UNESCO mengakui wayang Indonesia sebagai warisan budaya dunia.""", [
        p("L", "Siapa yang memainkan wayang kulit?", ["Dalang", "Sinden", "Penonton", "Pemahat"], "Paragraf pertama."),
        p("L", "Layar putih pada pertunjukan wayang disebut ....", ["kelir", "gamelan", "panggung", "janur"], "Paragraf kedua."),
        p("H", "Bayangan wayang dapat terlihat karena ....", ["cahaya lampu terhalang wayang di depan kelir", "wayang diberi cat yang menyala", "kelir memantulkan suara gamelan", "dalang menggambar di layar"], "Paragraf kedua."),
        m("H", "Pilih SEMUA tugas dalang menurut teks.", ["Menggerakkan wayang", "Mengisi suara tokoh", "Memimpin iringan gamelan"], ["Menjual karcis", "Menjahit layar"], "Paragraf kedua."),
        p("H", "Kalimat yang merupakan simpulan isi teks adalah ....", ["Wayang kulit adalah warisan budaya yang memadukan seni rupa, cerita, dan musik.", "Wayang kulit hanya dimainkan anak-anak.", "Gamelan lebih penting daripada cerita wayang.", "Kulit kerbau hanya berguna untuk wayang."], "Simpulan merangkum seluruh isi."),
    ]),
    bacaan("s5-kompos", I_, "Poster Ayo Membuat Kompos",
"""Kelas VI SD Cempaka memasang poster berikut di dekat tempat sampah sekolah.""", [
        p("L", "Sampah apa yang diminta dimasukkan ke komposter?", ["Daun kering dan sisa sayur", "Botol plastik", "Baterai bekas", "Kaleng minuman"], "Butir pertama."),
        p("L", "Berapa kali komposter diaduk menurut poster?", ["Seminggu sekali", "Setiap jam", "Sebulan sekali", "Setahun sekali"], "Butir ketiga."),
        p("H", "Tujuan utama poster tersebut adalah ....", ["mengajak warga sekolah mengolah sampah organik menjadi pupuk", "menjual komposter", "melarang membawa bekal", "mengumumkan libur sekolah"], "Judul dan seluruh butir membahas kompos."),
        p("H", "Tindakan yang tidak sesuai dengan poster adalah ....", ["memasukkan gelas plastik ke komposter", "memasukkan kulit buah ke komposter", "menutup komposter setelah diisi", "mengaduk komposter setiap hari Jumat"], "Plastik bukan sampah organik."),
        p("H", "Slogan \"Sampah jadi berkah\" berarti ....", ["sampah dapat diolah menjadi sesuatu yang bermanfaat", "sampah boleh dibuang di mana saja", "sampah harus dibakar", "membuang sampah mendapat uang jajan"], "Kompos bermanfaat bagi tanaman."),
    ], img=poster("AYO MEMBUAT KOMPOS", ["1. Masukkan daun kering dan sisa sayur atau buah.", "2. Jangan masukkan plastik, kaca, atau logam.", "3. Aduk komposter seminggu sekali.", "4. Tutup rapat setelah diisi."], "Sampah jadi berkah")),
    bacaan("s5-koperasi", I_, "Penjualan Koperasi Sekolah",
"""Koperasi SD Nusa Indah menjual alat tulis. Setiap akhir pekan, pengurus mencatat barang yang terjual agar tahu barang mana yang perlu ditambah.

Pekan lalu, ada ulangan menggambar di beberapa kelas. Pengurus menduga hal itu memengaruhi penjualan. Diagram berikut menunjukkan hasil catatan selama satu pekan.""", [
        p("L", "Barang yang paling banyak terjual adalah ....", ["pensil warna", "buku tulis", "penghapus", "penggaris"], "Batang tertinggi."),
        p("L", "Banyak penggaris yang terjual adalah ....", ["15", "25", "40", "55"], "Lihat batang penggaris."),
        p("H", "Selisih penjualan pensil warna dan penghapus adalah ....", ["30", "25", "55", "80"], "55 − 25 = 30.", hit=55 - 25),
        p("H", "Dugaan yang paling masuk akal mengapa pensil warna paling laku adalah ....", ["ada ulangan menggambar pada pekan itu", "pensil warna dibagikan gratis", "buku tulis tidak dijual", "penggaris sudah habis sejak bulan lalu"], "Paragraf kedua."),
        t("H", "Tentukan benar atau salah berdasarkan diagram.", [("Buku tulis terjual lebih banyak daripada penghapus.", True), ("Jumlah barang terjual 135.", True), ("Penggaris terjual setengah dari pensil warna.", False)], "40 > 25; 40 + 55 + 25 + 15 = 135; setengah 55 bukan 15."),
    ], img=G.batang(["Buku tulis", "Pensil warna", "Penghapus", "Penggaris"], [40, 55, 25, 15], 60, 10, "Barang terjual")),
    bacaan("s5-kemah", I_, "Jadwal Perkemahan Pramuka",
"""Regu pramuka SD Melati akan berkemah pada hari Sabtu. Setiap peserta membawa botol minum, jaket, dan senter. Berikut jadwal hari pertama.""", [
        p("L", "Kegiatan pada pukul 10.00 adalah ....", ["mendirikan tenda", "upacara pembukaan", "api unggun", "memasak"], "Baris pukul 10.00."),
        p("L", "Di mana upacara pembukaan diadakan?", ["Lapangan", "Aula", "Dapur regu", "Tepi sungai"], "Baris pertama."),
        p("H", "Kegiatan yang paling memerlukan senter adalah ....", ["api unggun", "upacara pembukaan", "mendirikan tenda", "jelajah alam"], "Api unggun berlangsung malam hari."),
        p("H", "Lama kegiatan jelajah alam adalah ....", ["2 jam", "1 jam", "3 jam", "4 jam"], "Dari 13.00 sampai 15.00.", hit="2 jam"),
        m("H", "Pilih SEMUA pernyataan yang sesuai dengan jadwal dan teks.", ["Memasak dilakukan sebelum api unggun.", "Peserta perlu membawa jaket."], ["Jelajah alam diadakan pagi hari.", "Tenda didirikan setelah makan malam."], "Memasak pukul 17.00, api unggun pukul 19.30."),
    ], tabel=[["Pukul", "Kegiatan", "Tempat"], ["08.00–09.00", "Upacara pembukaan", "Lapangan"], ["10.00–12.00", "Mendirikan tenda", "Bumi perkemahan"], ["13.00–15.00", "Jelajah alam", "Tepi sungai"], ["17.00–18.30", "Memasak", "Dapur regu"], ["19.30–21.00", "Api unggun", "Lapangan"]]),
    bacaan("s5-tidur", I_, "Mengapa Kita Perlu Tidur",
"""Saat tidur, tubuh tidak benar-benar berhenti bekerja. Otak menata kembali hal-hal yang dipelajari sepanjang hari. Karena itu, anak yang cukup tidur biasanya lebih mudah mengingat pelajaran.

Tubuh anak juga menghasilkan banyak hormon pertumbuhan ketika tidur nyenyak. Anak usia sekolah disarankan tidur 9 sampai 12 jam setiap malam.

Layar gawai memancarkan cahaya yang dapat membuat mata tetap terjaga. Sebaiknya gawai disimpan satu jam sebelum tidur.""", [
        p("L", "Berapa lama anak usia sekolah disarankan tidur?", ["9 sampai 12 jam", "4 sampai 5 jam", "6 jam", "15 jam"], "Paragraf kedua."),
        p("L", "Kapan sebaiknya gawai disimpan?", ["Satu jam sebelum tidur", "Sesudah bangun tidur", "Saat makan siang", "Satu minggu sekali"], "Paragraf ketiga."),
        p("H", "Gagasan pokok paragraf pertama adalah ....", ["tidur membantu otak mengingat pelajaran", "tubuh berhenti bekerja saat tidur", "gawai membuat mata terjaga", "anak perlu bermain seharian"], "Paragraf pertama membahas otak saat tidur."),
        p("H", "Beno tidur pukul 23.00 dan bangun pukul 05.00. Berdasarkan teks, Beno ....", ["kurang tidur", "tidur berlebihan", "sudah cukup tidur", "tidak perlu tidur lagi"], "6 jam kurang dari 9 jam."),
        p("H", "Pendapat yang sesuai dengan teks adalah ....", ["Bermain gawai sampai larut dapat mengganggu belajar keesokan harinya.", "Tidur membuat anak lupa pelajaran.", "Pertumbuhan hanya terjadi saat berolahraga.", "Orang dewasa tidak perlu tidur."], "Gawai mengganggu tidur, tidur membantu ingatan."),
    ]),
]

SASTRA = [
    bacaan("s5-ayam", S_, "Jago yang Bangun Kesiangan",
"""Jago bangga sekali pada suaranya. "Tanpa kokokku, Matahari tidak akan terbit," katanya kepada Bebek.

Suatu malam, Jago begadang memamerkan suaranya kepada Kucing. Pagi harinya, ia tidur sangat lelap. Ketika bangun, Matahari sudah tinggi. Sapi sudah merumput dan Bebek sudah berenang.

Jago menunduk malu. "Rupanya Matahari tidak menungguku," gumamnya. Bebek menepuk sayapnya pelan. "Matahari tidak menunggu, tetapi kami tetap senang mendengar kokokmu," kata Bebek. Sejak itu, Jago tidur lebih awal dan berkokok tanpa menyombongkan diri.""", [
        p("L", "Apa yang dibanggakan Jago?", ["Suaranya", "Bulunya", "Paruhnya", "Larinya"], "Kalimat pertama."),
        p("L", "Kepada siapa Jago memamerkan suaranya pada malam hari?", ["Kucing", "Bebek", "Sapi", "Kambing"], "Paragraf kedua."),
        p("H", "Mengapa Jago merasa malu?", ["Matahari tetap terbit meskipun ia tidak berkokok", "Bebek mengejek suaranya", "Kucing lebih pandai berkokok", "Sapi memakan makanannya"], "Anggapannya terbukti salah."),
        p("H", "Watak Bebek dalam cerita tersebut adalah ....", ["baik hati dan menghibur", "sombong", "pemarah", "pemalas"], "Bebek menenangkan Jago."),
        p("H", "Amanat cerita tersebut adalah ....", ["Jangan menyombongkan diri karena kelebihan yang dimiliki.", "Begadang membuat suara merdu.", "Matahari terbit karena ayam.", "Teman yang berbuat salah harus diejek."], "Jago belajar rendah hati."),
    ]),
    bacaan("s5-dompet", S_, "Dompet di Bangku Taman",
"""Sepulang sekolah, Laras menemukan dompet cokelat di bangku taman. Di dalamnya ada beberapa lembar uang dan sebuah kartu perpustakaan atas nama Pak Wiryo.

Laras teringat sepatu olahraganya yang sudah sobek. Uang itu cukup untuk membeli yang baru. Ia memandangi dompet itu lama sekali. Akhirnya, ia berlari ke perpustakaan dan meminta bantuan petugas menghubungi Pak Wiryo.

Sore itu Pak Wiryo datang dengan napas terengah. "Ini uang untuk obat istri saya," katanya dengan mata berkaca-kaca. Laras pulang dengan sepatu yang masih sobek, tetapi langkahnya terasa ringan.""", [
        p("L", "Di mana Laras menemukan dompet?", ["Di bangku taman", "Di perpustakaan", "Di kelas", "Di halte"], "Paragraf pertama."),
        p("L", "Untuk apa uang Pak Wiryo?", ["Membeli obat istrinya", "Membeli sepatu", "Membayar sewa rumah", "Membeli buku"], "Paragraf ketiga."),
        p("H", "Mengapa Laras memandangi dompet itu lama sekali?", ["Ia sempat ragu karena membutuhkan sepatu baru", "Ia tidak bisa membaca kartu", "Ia menunggu Pak Wiryo di taman", "Ia tidak tahu arti uang"], "Paragraf kedua."),
        p("H", "Makna \"langkahnya terasa ringan\" adalah ....", ["hatinya lega dan senang", "sepatunya menjadi baru", "tubuhnya menjadi kurus", "ia berjalan pelan sekali"], "Ia lega telah berbuat jujur."),
        p("H", "Kalimat yang menunjukkan penilaian terhadap tindakan Laras dengan tepat adalah ....", ["Laras jujur karena mengutamakan hak orang lain daripada keinginannya.", "Laras boros karena membeli sepatu.", "Laras lalai karena membiarkan dompet.", "Laras kikir karena tidak memberi uang."], "Ia mengembalikan dompet meski butuh uang."),
    ]),
    bacaan("s5-puisi", S_, "Puisi: Kapal Kertas",
"""Kapal Kertas

Kulipat selembar mimpi
menjadi kapal kecil berlayar tinggi.
Selokan sehabis hujan
kusebut samudra tanpa tepian.

Ia oleng diterpa daun,
basah, miring, nyaris turun.
Kutiup pelan dari belakang,
"Ayo, sedikit lagi kita menang!"

Kalaupun nanti ia tenggelam,
besok kulipat yang lain sebelum malam.""", [
        p("L", "Benda apa yang dilipat menjadi kapal?", ["Selembar kertas yang disebut mimpi", "Sehelai daun", "Sepotong kain", "Sebatang kayu"], "Judul dan bait pertama."),
        p("L", "Kapan kapal itu dilayarkan?", ["Sehabis hujan", "Saat kemarau", "Tengah malam", "Sebelum matahari terbit"], "Baris ketiga."),
        p("H", "Kata \"samudra\" pada puisi tersebut menggambarkan ....", ["selokan yang terasa luas dalam bayangan anak", "laut yang sebenarnya", "kolam renang sekolah", "air di dalam gelas"], "\"Selokan ... kusebut samudra.\""),
        p("H", "Sikap tokoh aku pada bait terakhir adalah ....", ["pantang menyerah", "putus asa", "marah kepada hujan", "takut mencoba lagi"], "Ia akan melipat kapal baru."),
        m("H", "Pilih SEMUA pasangan akhir baris yang berima pada puisi.", ["mimpi – tinggi", "hujan – tepian", "tenggelam – malam"], ["kertas – selokan", "kapal – daun"], "Bunyi akhirnya sama."),
    ]),
    bacaan("s5-drama", S_, "Drama Pendek: Giliran Siapa?",
"""(Di halaman sekolah. Tono dan Wati berdiri di dekat ayunan.)

Tono: Aku duluan! Aku sudah lama menunggu.
Wati: Kamu baru datang. Aku yang menunggu sejak bel berbunyi.
(Keduanya menarik tali ayunan. Sinta datang.)
Sinta: Kalau ditarik begitu, talinya bisa putus. Nanti tidak ada yang bisa main.
Wati: (melepas tali) Lalu bagaimana?
Sinta: Hitung bergantian. Setiap orang dua puluh ayunan, lalu gantian.
Tono: Baiklah. Wati saja dulu. Tadi aku memang baru datang.
Wati: (tersenyum) Terima kasih. Nanti aku yang menghitung untukmu.""", [
        p("L", "Di mana peristiwa dalam drama terjadi?", ["Di halaman sekolah", "Di dalam kelas", "Di taman kota", "Di rumah Sinta"], "Keterangan awal."),
        p("L", "Siapa yang mengusulkan cara bergantian?", ["Sinta", "Tono", "Wati", "Guru"], "Ucapan Sinta."),
        p("H", "Masalah dalam drama tersebut adalah ....", ["Tono dan Wati berebut ayunan", "tali ayunan hilang", "Sinta tidak boleh bermain", "bel sekolah rusak"], "Keduanya ingin duluan."),
        p("H", "Perubahan sikap Tono di akhir cerita adalah ....", ["mengakui keadaan sebenarnya dan mau mengalah", "makin marah kepada Wati", "pergi meninggalkan sekolah", "melarang Sinta menghitung"], "Ia mengakui baru datang."),
        p("H", "Fungsi tulisan dalam tanda kurung pada naskah drama adalah ....", ["memberi petunjuk tentang latar dan gerak tokoh", "menjadi ucapan yang harus dibacakan keras", "menyebutkan judul drama", "menunjukkan nama penulis"], "Tanda kurung berisi petunjuk pementasan."),
    ]),
    bacaan("s5-kakek", S_, "Jaring Kakek Usman",
"""Setiap subuh, Kakek Usman memperbaiki jaringnya di tepi pantai. Danar, cucunya, sering bertanya mengapa mata jaring Kakek lebih besar daripada jaring nelayan lain.

"Supaya ikan kecil bisa lolos," jawab Kakek sambil mengikat simpul. "Kalau anak ikan ikut terangkat, tahun depan laut akan sepi."

"Tetapi tangkapan Kakek jadi lebih sedikit," kata Danar. Kakek tersenyum dan menunjuk laut. "Sedikit hari ini, tetapi masih ada untuk hari esok. Kelak kamu juga ingin melihat ikan, bukan?" Danar diam, lalu ikut memegang ujung jaring.""", [
        p("L", "Kapan Kakek Usman memperbaiki jaring?", ["Setiap subuh", "Setiap tengah hari", "Setiap malam Minggu", "Setiap akhir bulan"], "Kalimat pertama."),
        p("L", "Siapa nama cucu Kakek Usman?", ["Danar", "Usman", "Damar", "Dion"], "Paragraf pertama."),
        p("H", "Mengapa Kakek memakai jaring bermata besar?", ["Agar ikan kecil dapat lolos dan terus berkembang", "Agar jaring lebih ringan dijual", "Karena tidak bisa membuat simpul kecil", "Agar dapat menangkap udang"], "Paragraf kedua."),
        p("H", "Watak Kakek Usman adalah ....", ["bijaksana dan memikirkan masa depan", "serakah", "mudah marah", "boros"], "Ia rela tangkapannya sedikit."),
        p("H", "Mengapa Danar ikut memegang ujung jaring di akhir cerita?", ["Ia mulai memahami dan mau mendukung cara Kakek", "Ia ingin merusak jaring", "Ia disuruh pulang", "Ia ingin menangkap semua anak ikan"], "Tindakannya menunjukkan persetujuan."),
    ]),
    bacaan("s5-pantun", S_, "Pantun Belajar dan Berteman",
"""(1)
Pergi ke pasar membeli tali,
tali diikat di pohon jati.
Rajin membaca setiap hari,
ilmu bertambah, senang di hati.

(2)
Burung nuri hinggap di dahan,
dahan patah jatuh ke kali.
Jika teman sedang kesusahan,
ulurkan tangan, jangan lari.""", [
        p("L", "Pada pantun pertama, tali diikat di ....", ["pohon jati", "pohon kelapa", "tiang rumah", "pagar"], "Baris kedua."),
        p("L", "Burung apa yang hinggap di dahan?", ["Nuri", "Merpati", "Gagak", "Kutilang"], "Pantun kedua, baris pertama."),
        p("H", "Isi pantun pertama adalah ....", ["rajin membaca menambah ilmu dan membuat senang", "membeli tali di pasar", "menanam pohon jati", "pasar buka setiap hari"], "Isi ada pada baris ketiga dan keempat."),
        p("H", "Makna \"ulurkan tangan\" pada pantun kedua adalah ....", ["memberi bantuan", "bersalaman saja", "menunjuk arah", "meminta sesuatu"], "Ungkapan untuk menolong."),
        t("H", "Tentukan benar atau salah tentang kedua pantun.", [("Baris pertama dan kedua merupakan sampiran.", True), ("Kedua pantun bersajak a-b-a-b.", True), ("Pantun kedua menyuruh menjauhi teman yang susah.", False)], "Pantun kedua mengajak menolong."),
    ]),
    bacaan("s5-hujan", S_, "Payung Daun Pisang",
"""Hujan turun tepat ketika Rara dan Made pulang. Rara membawa payung baru bergambar bunga. Made hanya menutupi kepalanya dengan tas.

"Payungku sempit," kata Rara cepat-cepat, lalu berjalan mendahului. Di tikungan, angin kencang membalik payungnya. Ruji-rujinya patah. Rara basah kuyup dan hampir menangis.

Tak lama kemudian, Made datang membawa daun pisang yang sangat lebar. "Ayo, cukup untuk dua orang," katanya. Rara melangkah ke bawah daun itu tanpa berani menatap Made. "Maaf, tadi aku pelit," bisiknya.""", [
        p("L", "Apa gambar pada payung Rara?", ["Bunga", "Kupu-kupu", "Bintang", "Ikan"], "Paragraf pertama."),
        p("L", "Apa yang dibawa Made untuk berteduh bersama?", ["Daun pisang", "Payung besar", "Jas hujan", "Papan kayu"], "Paragraf ketiga."),
        p("H", "Mengapa Rara tidak berani menatap Made?", ["Ia merasa malu karena tadi tidak mau berbagi", "Ia takut pada daun pisang", "Matanya sakit kena angin", "Ia marah kepada Made"], "Ia menyesali sikapnya."),
        p("H", "Watak Made adalah ....", ["pemaaf dan suka berbagi", "pendendam", "sombong", "penakut"], "Ia tetap mengajak Rara."),
        p("H", "Urutan peristiwa yang tepat adalah ....", ["hujan turun – payung Rara rusak – Made mengajak berteduh – Rara meminta maaf", "payung rusak – hujan turun – Rara meminta maaf – Made datang", "Rara meminta maaf – hujan turun – payung rusak – Made datang", "Made mengajak berteduh – hujan turun – payung rusak – Rara pergi"], "Sesuai alur cerita."),
    ]),
    bacaan("s5-bintang", S_, "Teleskop dari Pipa Bekas",
"""Yoga ingin sekali melihat kawah Bulan. Harga teleskop di toko terlalu mahal, jadi ia mencoba membuatnya sendiri dari pipa bekas dan dua lensa.

Percobaan pertama gagal karena gambarnya kabur. Percobaan kedua gagal karena lensanya lepas. "Sudahlah, beli saja kalau sudah besar," kata kakaknya. Yoga hanya mengangguk, lalu kembali mengukur jarak lensa dan mencatatnya di buku.

Pada malam kesembilan, ia mengarahkan pipanya ke langit dan terdiam. "Kak," panggilnya pelan, "Bulan ternyata berlubang-lubang." Kakaknya berlari keluar, lupa memakai sandal.""", [
        p("L", "Apa yang ingin dilihat Yoga?", ["Kawah Bulan", "Cincin Saturnus", "Bintang jatuh", "Pesawat terbang"], "Kalimat pertama."),
        p("L", "Dari apa Yoga membuat teleskopnya?", ["Pipa bekas dan dua lensa", "Kardus dan cermin", "Botol dan air", "Bambu dan kertas"], "Paragraf pertama."),
        p("H", "Mengapa Yoga mencatat jarak lensa di buku?", ["Untuk memperbaiki percobaan berikutnya", "Untuk tugas menggambar", "Karena disuruh kakaknya", "Untuk menjual teleskop"], "Catatan membantu mencari jarak yang tepat."),
        p("H", "Kakaknya berlari keluar tanpa sandal menunjukkan bahwa ia ....", ["sangat ingin melihat hasil karya Yoga", "takut pada gelap", "marah karena dibangunkan", "kehilangan sandalnya sejak pagi"], "Ia tergesa karena penasaran."),
        p("H", "Amanat cerita tersebut adalah ....", ["Ketekunan dapat mengatasi kegagalan.", "Barang bekas tidak berguna.", "Impian hanya untuk orang dewasa.", "Nasihat kakak selalu harus diikuti."], "Yoga berhasil setelah berulang kali mencoba."),
    ]),
]

BACAAN = INFORMASI + SASTRA

LEPAS = [
    p("L", "Penulisan kata baku yang tepat adalah ....", ["nasihat", "nasehat", "nasihet", "nashihat"], "Bentuk baku menurut KBBI adalah nasihat."),
    p("L", "Penulisan kata baku yang tepat adalah ....", ["izin", "ijin", "idzin", "ijen"], "Bentuk bakunya izin."),
    p("L", "Sinonim kata \"gigih\" adalah ....", ["ulet", "malas", "lemah", "ceroboh"], "Gigih berarti tidak mudah menyerah."),
    p("L", "Sinonim kata \"sunyi\" adalah ....", ["senyap", "gaduh", "ramai", "riuh"], "Sunyi sama dengan senyap."),
    p("L", "Antonim kata \"boros\" adalah ....", ["hemat", "royal", "banyak", "mahal"], "Lawan boros adalah hemat."),
    p("L", "Antonim kata \"sempit\" adalah ....", ["luas", "kecil", "pendek", "rapat"], "Lawan sempit adalah luas."),
    p("L", "Kata dasar \"sikat\" diberi awalan me- menjadi ....", ["menyikat", "mensikat", "mesikat", "menikat"], "Huruf s luluh menjadi ny."),
    p("L", "Kata dasar \"pukul\" diberi awalan me- menjadi ....", ["memukul", "mempukul", "mepukul", "menukul"], "Huruf p luluh menjadi m."),
    p("L", "\"Ayah membaca koran ... Ibu menyiram bunga.\" Kata penghubung yang tepat adalah ....", ["sementara", "karena", "sehingga", "agar"], "Dua kegiatan berlangsung bersamaan."),
    p("L", "\"Belajarlah dengan sungguh-sungguh ... cita-citamu tercapai.\" Kata penghubung yang tepat adalah ....", ["agar", "tetapi", "atau", "sedangkan"], "Agar menyatakan tujuan."),
    p("L", "\"Bu Rina dan Pak Danu adalah guru kami. ... sangat ramah.\" Kata ganti yang tepat adalah ....", ["Mereka", "Kita", "Engkau", "Saya"], "Mereka menggantikan orang ketiga jamak."),
    p("L", "Kalimat yang memakai tanda koma dengan tepat adalah ....", ["Kami membawa tikar, bekal, dan bola.", "Kami, membawa tikar bekal dan bola.", "Kami membawa, tikar bekal dan bola.", "Kami membawa tikar bekal dan, bola."], "Koma memisahkan rincian."),
    p("L", "Penulisan nama sungai yang tepat adalah ....", ["Kami menyusuri Sungai Musi.", "Kami menyusuri sungai musi.", "Kami menyusuri Sungai musi.", "Kami Menyusuri sungai Musi."], "Nama geografi diawali huruf kapital."),
    p("L", "Kata depan \"di\" ditulis dengan benar pada kalimat ....", ["Adik bermain di halaman.", "Adik bermain dihalaman.", "Adik bermain di-halaman.", "Adik bermain Di halaman."], "Kata depan ditulis terpisah."),
    p("L", "Kalimat yang merupakan kalimat tanya adalah ....", ["Siapa yang meminjam penggarisku?", "Pinjamkan penggarismu!", "Penggaris itu milikku.", "Wah, panjang sekali penggarismu!"], "Kalimat tanya meminta jawaban."),
    p("L", "Ungkapan yang berarti \"suka menolong\" adalah ....", ["ringan tangan", "keras kepala", "tinggi hati", "kecil hati"], "Ringan tangan berarti suka menolong."),
    p("L", "Kata yang tepat untuk melengkapi \"Ibu ... baju di mesin cuci.\" adalah ....", ["mencuci", "dicuci", "cucian", "pencuci"], "Kalimat aktif memakai awalan me-."),
    p("L", "Ucapan yang tepat saat tidak sengaja menyenggol teman adalah ....", ["Maaf, aku tidak sengaja.", "Terima kasih, ya.", "Selamat, ya.", "Sampai jumpa."], "Meminta maaf setelah berbuat salah."),
    p("H", "\"Meskipun rumahnya jauh, Bagas ... datang tepat waktu.\" Kata yang tepat adalah ....", ["selalu", "tidak pernah", "jarang", "gagal"], "Meskipun menunjukkan pertentangan dengan harapan."),
    p("H", "Kalimat efektif terdapat pada ....", ["Para siswa mengikuti upacara.", "Para siswa-siswa mengikuti upacara.", "Semua para siswa mengikuti upacara.", "Siswa-siswa semua pada mengikuti upacara."], "Tidak ada penanda jamak ganda."),
    p("H", "Kalimat efektif terdapat pada ....", ["Kami berlatih agar menang.", "Kami berlatih agar supaya menang.", "Kami berlatih demi untuk menang.", "Kami berlatih guna untuk agar menang."], "Tidak memakai kata bermakna sama sekaligus."),
    p("H", "\"Nelayan tidak melaut. Ombak sangat tinggi.\" Gabungan kalimat yang tepat adalah ....", ["Nelayan tidak melaut karena ombak sangat tinggi.", "Ombak sangat tinggi karena nelayan tidak melaut.", "Nelayan tidak melaut meskipun ombak sangat tinggi.", "Nelayan tidak melaut lalu ombak sangat tinggi."], "Ombak tinggi adalah sebab."),
    p("H", "Kalimat utama paragraf \"Olahraga membuat badan segar. Jantung menjadi kuat. Tidur pun lebih nyenyak. Karena itu, olahraga banyak manfaatnya.\" adalah ....", ["Karena itu, olahraga banyak manfaatnya.", "Jantung menjadi kuat.", "Tidur pun lebih nyenyak.", "Tidak ada kalimat utama."], "Kalimat terakhir menyimpulkan (paragraf induktif)."),
    p("H", "Kalimat yang tidak padu dalam paragraf \"(1) Ani menanam bayam. (2) Ia menyiramnya setiap pagi. (3) Sepeda Ani berwarna biru. (4) Sebulan kemudian, bayamnya siap dipanen.\" adalah kalimat ....", ["(3)", "(1)", "(2)", "(4)"], "Sepeda tidak berkaitan dengan menanam bayam."),
    p("H", "Urutan yang tepat: (1) Seduh dengan air panas. (2) Masukkan jahe ke gelas. (3) Cuci dan memarkan jahe. (4) Tambahkan gula merah dan aduk.", ["3-2-1-4", "2-3-4-1", "1-2-3-4", "3-1-4-2"], "Cuci, masukkan, seduh, lalu beri gula."),
    p("H", "Kalimat yang mengandung majas perumpamaan adalah ....", ["Wajahnya berseri seperti bulan purnama.", "Wajahnya bundar dan bersih.", "Ia mencuci wajahnya setiap pagi.", "Bulan purnama terlihat malam ini."], "Memakai kata seperti."),
    p("H", "\"Angin membisikkan kabar pagi.\" Majas pada kalimat itu adalah ....", ["personifikasi", "perbandingan jumlah", "hiperbola", "pantun"], "Angin digambarkan seperti manusia."),
    p("H", "Makna ungkapan \"Ia menjadi buah hati orang tuanya\" adalah ....", ["anak yang sangat disayangi", "buah kesukaan", "orang yang sakit hati", "bahan pembicaraan"], "Buah hati berarti kesayangan."),
    p("H", "Undangan rapat kelas yang paling lengkap adalah ....", ["Rapat kelas V diadakan Jumat, 12 April, pukul 11.00 di ruang kelas V untuk membahas pentas seni.", "Ayo rapat, jangan lupa.", "Rapat diadakan hari Jumat.", "Kelas V akan membahas sesuatu."], "Memuat kegiatan, waktu, tempat, dan tujuan."),
    p("H", "Kalimat yang berisi fakta adalah ....", ["Indonesia memiliki dua musim utama.", "Musim hujan adalah musim paling menyenangkan.", "Menurutku kemarau terlalu panas.", "Sebaiknya kita bermain saat cerah."], "Fakta dapat dibuktikan."),
    p("H", "Tanggapan yang santun untuk menyampaikan pendapat berbeda dalam diskusi adalah ....", ["Maaf, saya kurang sependapat karena ada cara yang lebih hemat.", "Pendapatmu salah total.", "Sudah, diam saja.", "Itu ide yang aneh sekali."], "Disertai permintaan maaf dan alasan."),
    p("H", "Iklan layanan yang tepat untuk mengajak warga menghemat listrik adalah ....", ["Padamkan yang tak perlu, terangi masa depan.", "Beli lampu kami sekarang juga.", "Listrik padam membuat gelap.", "Nyalakan semua lampu agar meriah."], "Singkat dan berisi ajakan hemat."),
    m("H", "Pilih SEMUA kalimat perintah.", ["Simpanlah sepatumu di rak!", "Tolong matikan kipas angin."], ["Kipas angin itu baru.", "Apakah sepatumu basah?"], "Kalimat perintah meminta tindakan."),
    m("H", "Pilih SEMUA kata yang ditulis dalam bentuk baku.", ["praktik", "jadwal", "apotek"], ["resiko", "atlit"], "Bentuk bakunya risiko dan atlet."),
    m("H", "Pilih SEMUA kata berimbuhan yang bermakna \"orang yang melakukan\".", ["pelari", "penyanyi"], ["penggaris", "pemandangan"], "Pelari berlari, penyanyi menyanyi."),
    t("H", "Tentukan benar atau salah penulisan tanda baca berikut (pilih Benar bila sudah tepat).", [("Hore, kita menang!", True), ("Apakah kamu sudah makan.", False), ("Ibu berkata, \"Cepat tidur.\"", True)], "Kalimat tanya diakhiri tanda tanya."),
    t("H", "Tentukan benar atau salah makna ungkapan berikut.", [("\"Keras kepala\" berarti tidak mau menurut nasihat.", True), ("\"Rendah hati\" berarti tidak sombong.", True), ("\"Tangan kanan\" berarti suka mencuri.", False)], "Tangan kanan berarti orang kepercayaan."),
]
