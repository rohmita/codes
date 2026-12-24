"""Teks informasi (10 bacaan × 5 soal). Semua teks ditulis khusus untuk latihan ini."""
from alat import p, m, t, bacaan
import gambar as G
import gambar_ipa as I
from poster import poster

J = "Teks Informasi"

BACAAN = [
    bacaan("penyu", J, "Penyu dan Pasir yang Hangat",
"""Penyu menghabiskan sebagian besar hidupnya di laut. Namun, penyu betina akan naik ke pantai berpasir pada malam hari untuk bertelur. Ia menggali lubang dengan sirip belakangnya, meletakkan puluhan hingga lebih dari seratus telur, lalu menimbunnya kembali dengan pasir. Setelah itu, induk penyu kembali ke laut dan tidak pernah menjaga telurnya.

Suhu pasir ternyata menentukan jenis kelamin anak penyu. Pasir yang lebih hangat cenderung menghasilkan lebih banyak penyu betina, sedangkan pasir yang lebih sejuk menghasilkan lebih banyak penyu jantan.

Sekitar dua bulan kemudian, anak-anak penyu menetas dan bergegas menuju laut. Mereka mengenali arah laut dari pantulan cahaya di permukaan air. Lampu-lampu di tepi pantai dapat membuat mereka salah arah. Karena itu, warga di sekitar pantai tempat penyu bertelur diimbau memadamkan atau menutup lampu pada malam hari.""", [
        p("L", "Kapan penyu betina naik ke pantai untuk bertelur?", ["Pada malam hari", "Pada pagi hari", "Saat air laut surut pada siang hari", "Setiap kali hujan turun"], "Kalimat kedua paragraf pertama menyebut penyu betina naik ke pantai pada malam hari."),
        p("L", "Apa yang dilakukan induk penyu setelah menimbun telurnya?", ["Kembali ke laut", "Menjaga sarang sampai telur menetas", "Menggali lubang baru untuk tidur", "Menuntun anaknya ke laut"], "Induk penyu kembali ke laut dan tidak menjaga telurnya."),
        p("H", "Apa yang paling mungkin terjadi jika suhu pantai terus meningkat dalam waktu lama?", ["Anak penyu betina jauh lebih banyak daripada jantan", "Anak penyu jantan jauh lebih banyak daripada betina", "Penyu akan bertelur di dalam laut", "Jumlah anak penyu jantan dan betina selalu sama"], "Pasir yang hangat cenderung menghasilkan betina, sehingga kenaikan suhu membuat jumlahnya tidak seimbang."),
        p("H", "Mengapa lampu di tepi pantai berbahaya bagi anak penyu?", ["Cahayanya dapat mengacaukan arah mereka menuju laut", "Cahayanya membuat pasir menjadi terlalu sejuk", "Cahayanya membuat telur tidak bisa digali", "Cahayanya mengundang induk penyu kembali"], "Anak penyu menuju laut dengan mengikuti cahaya pantulan air, sehingga cahaya lampu dapat menyesatkan."),
        t("H", "Tentukan benar atau salah berdasarkan teks.", [("Penyu betina menimbun telurnya dengan pasir.", True), ("Anak penyu menetas sekitar dua bulan setelah telur diletakkan.", True), ("Jenis kelamin anak penyu ditentukan oleh warna pasir.", False)], "Jenis kelamin dipengaruhi suhu pasir, bukan warnanya."),
    ]),
    bacaan("biopori", J, "Lubang Kecil Penahan Genangan",
"""Halaman rumah Pak Darto dulu selalu tergenang setiap hujan deras. Sebagian besar halamannya tertutup semen sehingga air tidak dapat meresap. Pak Darto kemudian membuat lubang resapan biopori.

Cara membuatnya cukup mudah. Tanah dilubangi tegak lurus dengan bor tanah sedalam kurang lebih satu meter dengan garis tengah sekitar sepuluh sentimeter. Lubang itu lalu diisi sampah organik, misalnya daun kering dan sisa sayuran. Bagian mulut lubang diperkuat dan ditutup dengan penutup berlubang agar aman.

Sampah organik mengundang cacing dan makhluk kecil lain. Saat bergerak, hewan-hewan itu membuat rongga-rongga kecil di dalam tanah. Rongga itulah yang membantu air meresap lebih cepat. Beberapa bulan kemudian, sampah di dalam lubang berubah menjadi kompos yang dapat diambil untuk memupuk tanaman.""", [
        p("L", "Apa isi yang dimasukkan ke dalam lubang biopori?", ["Sampah organik", "Pecahan kaca", "Semen dan pasir", "Botol plastik"], "Lubang diisi sampah organik seperti daun kering dan sisa sayuran."),
        p("L", "Apa penyebab halaman Pak Darto dulu sering tergenang?", ["Sebagian besar halaman tertutup semen", "Pak Darto tidak memiliki tanaman", "Halaman penuh sampah organik", "Terlalu banyak cacing di tanah"], "Halaman yang disemen tidak dapat meresapkan air."),
        p("H", "Apa gagasan pokok paragraf ketiga?", ["Peran sampah organik dan hewan tanah dalam lubang biopori", "Alat yang dibutuhkan untuk membuat lubang biopori", "Bahaya cacing bagi halaman rumah", "Cara menjual kompos hasil biopori"], "Paragraf ketiga menjelaskan cara sampah dan hewan tanah membantu resapan serta menghasilkan kompos."),
        m("H", "Pilih SEMUA manfaat lubang biopori yang dapat disimpulkan dari teks.", ["Mengurangi genangan air", "Mengolah sampah organik menjadi kompos", "Membantu air masuk ke dalam tanah"], ["Menghasilkan listrik", "Membuat semen menjadi lebih kuat"], "Teks menyebut resapan air dan pembentukan kompos."),
        p("H", "Jika lubang biopori diisi sampah plastik, apa yang paling mungkin terjadi?", ["Cacing tidak mendapat makanan sehingga rongga baru sulit terbentuk", "Kompos akan terbentuk lebih cepat", "Air meresap lebih cepat karena plastik licin", "Plastik akan habis dimakan cacing"], "Plastik bukan bahan organik, sehingga tidak diuraikan dan tidak mengundang hewan tanah."),
    ]),
    bacaan("tempe", J, "Dari Kedelai Menjadi Tempe",
"""Tempe dibuat melalui beberapa tahap. Pertama, kedelai dicuci dan direbus sampai setengah matang. Kedua, kedelai direndam semalaman agar lunak. Ketiga, kulit kedelai dikupas, lalu kedelai dicuci dan direbus kembali sampai matang.

Setelah itu, kedelai ditiriskan dan didinginkan. Ragi baru boleh ditaburkan ketika kedelai sudah dingin dan kering. Jika ditaburkan saat masih panas, jamur di dalam ragi akan mati.

Kedelai yang sudah diberi ragi kemudian dibungkus daun pisang atau plastik yang diberi lubang-lubang kecil. Bungkusan disimpan di tempat bersuhu ruang selama kira-kira satu setengah sampai dua hari. Selama itu, jamur tumbuh membentuk benang-benang putih yang mengikat butir-butir kedelai menjadi padat. Jadilah tempe.""", [
        p("L", "Apa yang dilakukan setelah kedelai direbus pertama kali?", ["Direndam semalaman", "Ditaburi ragi", "Dibungkus daun pisang", "Disimpan dua hari"], "Urutannya: cuci dan rebus setengah matang, lalu rendam semalaman."),
        p("L", "Apa yang mengikat butir-butir kedelai menjadi padat?", ["Benang-benang jamur", "Lem dari daun pisang", "Air rebusan", "Kulit kedelai"], "Jamur tumbuh membentuk benang putih yang mengikat kedelai."),
        p("H", "Mengapa bungkus plastik perlu diberi lubang-lubang kecil?", ["Agar jamur mendapat udara untuk tumbuh", "Agar kedelai dapat keluar", "Agar tempe cepat menjadi dingin seperti es", "Agar ragi terbuang"], "Jamur memerlukan udara; lubang kecil memungkinkan udara masuk."),
        p("H", "Ibu Wati menaburkan ragi pada kedelai yang masih panas. Apa akibat yang paling mungkin?", ["Tempe tidak jadi karena jamurnya mati", "Tempe matang lebih cepat", "Tempe menjadi lebih putih", "Kedelai berubah menjadi tahu"], "Teks menyatakan jamur dalam ragi akan mati bila terkena panas."),
        p("H", "Teks tersebut paling banyak menyajikan informasi dalam bentuk ....", ["urutan langkah", "perbandingan dua benda", "pendapat yang dibantah", "cerita pengalaman tokoh"], "Teks memakai penanda urutan: pertama, kedua, ketiga, setelah itu."),
    ]),
    bacaan("angklung", J, "Angklung, Bunyi dari Bambu",
"""Angklung adalah alat musik dari bambu yang dikenal luas dari Jawa Barat. Alat ini dimainkan dengan cara digoyangkan sehingga tabung-tabung bambunya beradu dengan bingkai dan menghasilkan bunyi.

Berbeda dari gitar atau seruling yang dapat menghasilkan banyak nada, satu angklung hanya menghasilkan satu nada atau satu paduan nada. Karena itu, sebuah lagu biasanya dimainkan bersama-sama. Setiap pemain memegang satu atau beberapa angklung dan membunyikannya tepat pada gilirannya. Jika seorang pemain terlambat, lagu akan terdengar terputus.

Pada tahun 2010, UNESCO memasukkan angklung ke dalam daftar Warisan Budaya Takbenda. Kini angklung diajarkan di banyak sekolah. Selain melestarikan budaya, bermain angklung melatih kekompakan dan kesabaran.""", [
        p("L", "Bagaimana cara memainkan angklung?", ["Digoyangkan", "Ditiup", "Dipetik", "Digesek"], "Angklung dimainkan dengan cara digoyangkan."),
        p("L", "Pada tahun berapa angklung dimasukkan ke daftar Warisan Budaya Takbenda UNESCO?", ["2010", "2001", "2008", "2015"], "Disebutkan pada paragraf ketiga: tahun 2010."),
        p("H", "Mengapa permainan angklung melatih kekompakan?", ["Setiap pemain menyumbang nada sehingga harus saling tepat waktu", "Setiap pemain harus memainkan seluruh lagu sendirian", "Angklung sangat berat sehingga harus diangkat bersama", "Pemain harus berlomba membunyikan angklung paling keras"], "Satu angklung hanya satu nada, sehingga lagu terbentuk dari giliran semua pemain."),
        p("H", "Kalimat yang merupakan pendapat adalah ....", ["Bunyi angklung adalah bunyi yang paling indah di dunia.", "Angklung terbuat dari bambu.", "Angklung dimainkan dengan cara digoyangkan.", "Angklung diajarkan di banyak sekolah."], "\"Paling indah\" adalah penilaian yang dapat berbeda pada tiap orang."),
        p("H", "Judul lain yang paling sesuai untuk teks tersebut adalah ....", ["Satu Nada Satu Angklung, Bersama Menjadi Lagu", "Cara Menanam Bambu di Jawa Barat", "Perbedaan Gitar dan Seruling", "Sejarah Lengkap UNESCO"], "Teks menekankan angklung dan kerja sama pemainnya."),
    ]),
    bacaan("lebah", J, "Tarian Lebah",
"""Lebah pekerja yang menemukan sumber makanan tidak menyimpan kabar itu sendiri. Sekembalinya ke sarang, ia menari di hadapan lebah-lebah lain.

Jika sumber makanan berada dekat sarang, lebah melakukan tarian melingkar. Jika letaknya jauh, ia melakukan tarian bergoyang yang berbentuk seperti angka delapan. Arah gerakan saat bergoyang menunjukkan arah makanan terhadap posisi matahari. Makin lama lebah bergoyang, makin jauh letak makanan tersebut.

Dengan petunjuk itu, lebah lain dapat terbang menuju bunga yang tepat tanpa harus mencari sendiri dari awal. Cara ini menghemat tenaga dan waktu seluruh koloni.""", [
        p("L", "Tarian apa yang dilakukan lebah jika sumber makanan dekat?", ["Tarian melingkar", "Tarian angka delapan", "Tarian bergoyang lama", "Tarian melompat"], "Makanan dekat dikabarkan dengan tarian melingkar."),
        p("L", "Lama goyangan lebah menunjukkan ....", ["jarak sumber makanan", "warna bunga", "jumlah lebah di sarang", "umur lebah"], "Makin lama bergoyang, makin jauh letak makanan."),
        p("H", "Lebah P bergoyang selama 1 detik, sedangkan lebah Q bergoyang selama 3 detik. Kesimpulan yang tepat adalah ....", ["sumber makanan yang dikabarkan Q lebih jauh daripada milik P", "sumber makanan yang dikabarkan P lebih jauh daripada milik Q", "lebah Q lebih lapar daripada lebah P", "keduanya pasti mengabarkan bunga yang sama"], "Goyangan lebih lama berarti jarak lebih jauh."),
        p("H", "Apa tujuan penulis menulis teks tersebut?", ["Menjelaskan cara lebah memberi tahu letak makanan", "Mengajak pembaca memelihara lebah di rumah", "Menjual madu hasil ternak lebah", "Menceritakan pengalaman disengat lebah"], "Seluruh teks menjelaskan komunikasi lebah melalui tarian."),
        t("H", "Tentukan sesuai atau tidak sesuai pernyataan berikut dengan isi teks (pilih Benar bila sesuai).", [("Lebah berbagi informasi makanan kepada anggota koloninya.", True), ("Arah tarian bergoyang berkaitan dengan posisi matahari.", True), ("Setiap lebah selalu mencari bunga sendiri dari awal.", False)], "Petunjuk tarian membuat lebah lain tidak perlu mencari dari awal."),
    ]),
    bacaan("air", J, "Poster Hemat Air",
"""Perhatikan poster yang dipasang di dekat tempat wudu dan wastafel sekolah berikut.""", [
        p("L", "Apa ajakan utama pada poster tersebut?", ["Menghemat air", "Menanam pohon", "Mencuci seragam setiap hari", "Membuang sampah pada tempatnya"], "Judul dan seluruh isi poster mengajak menghemat air."),
        p("L", "Menurut poster, apa yang harus dilakukan saat menyabuni tangan?", ["Menutup keran", "Membuka keran lebih besar", "Menampung air di ember bocor", "Membiarkan keran menyala"], "Langkah kedua: tutup keran saat menyabuni tangan."),
        p("H", "Raka melihat keran di sekolah terus menetes. Sesuai poster, tindakan Raka yang paling tepat adalah ....", ["melaporkannya kepada petugas sekolah", "membiarkannya karena hanya menetes", "membuka keran agar tidak menetes", "menutup keran dengan kertas tanpa melapor"], "Poster meminta melaporkan keran bocor."),
        p("H", "Mengapa poster tersebut dipasang di dekat tempat wudu dan wastafel?", ["Di tempat itulah air sering dipakai sehingga pesan mudah diingat", "Agar poster cepat basah", "Karena tidak ada dinding lain di sekolah", "Agar orang tidak memakai wastafel"], "Pesan paling berguna diletakkan di tempat perilaku itu terjadi."),
        m("H", "Pilih SEMUA kalimat yang sesuai untuk ditambahkan ke poster tersebut.", ["Gunakan air secukupnya.", "Matikan keran setelah selesai."], ["Siram halaman dengan keran terbuka sepanjang hari.", "Mandilah selama mungkin."], "Kalimat tambahan harus mendukung penghematan air."),
    ], img=poster("HEMAT AIR, YUK!", ["1. Buka keran secukupnya.", "2. Tutup keran saat menyabuni tangan.", "3. Laporkan keran bocor kepada petugas.", "4. Gunakan sisa air bersih untuk menyiram tanaman."], "Setiap tetes berarti")),
    bacaan("sampah", J, "Bank Sampah Sekolah",
"""Sejak Januari, sebuah sekolah dasar menjalankan bank sampah. Setiap Jumat, murid menyetor sampah kertas, plastik, dan kaleng yang sudah dipilah dan dibersihkan. Petugas menimbang sampah itu, lalu mencatat nilainya di buku tabungan.

Grafik berikut menunjukkan banyak sampah yang terkumpul selama empat bulan pertama. Pada bulan April, sekolah mengadakan lomba kelas paling rajin memilah sampah.""", [
        p("L", "Pada hari apa murid menyetor sampah?", ["Jumat", "Senin", "Rabu", "Sabtu"], "Setoran dilakukan setiap Jumat."),
        p("L", "Pada bulan apa sampah yang terkumpul paling banyak?", ["April", "Januari", "Februari", "Maret"], "Batang tertinggi pada grafik adalah April, 95 kg."),
        p("H", "Apa dugaan paling masuk akal tentang kenaikan tajam pada bulan April?", ["Lomba memilah sampah membuat murid lebih bersemangat menyetor", "Murid berhenti membawa bekal dari rumah", "Bank sampah ditutup pada bulan Maret", "Harga buku tabungan naik"], "Lomba diadakan pada bulan April, bersamaan dengan lonjakan setoran."),
        p("H", "Berapa selisih sampah yang terkumpul pada bulan April dan Januari?", ["60 kg", "35 kg", "50 kg", "130 kg"], "95 kg − 35 kg = 60 kg.", hit=95 - 35),
        t("H", "Tentukan benar atau salah berdasarkan teks dan grafik.", [("Sampah yang disetor harus sudah dipilah dan dibersihkan.", True), ("Jumlah sampah selalu naik dari Januari sampai April.", False), ("Jumlah sampah Januari sampai Maret lebih sedikit daripada dua kali jumlah April.", True)], "Data: 35, 50, 45, 95 kg. Maret turun dari Februari. Januari–Maret 130 kg, sedangkan dua kali April 190 kg."),
    ], img=G.batang(["Januari", "Februari", "Maret", "April"], [35, 50, 45, 95], 100, 20, "Sampah (kg)")),
    bacaan("denah", J, "Menuju Perpustakaan Desa",
"""Perpustakaan desa kini buka setiap Selasa sampai Minggu, pukul 09.00 sampai 16.00. Hari Senin perpustakaan tutup untuk perapian buku. Anak-anak boleh meminjam paling banyak tiga buku selama satu minggu. Buku yang terlambat dikembalikan tidak didenda uang, tetapi peminjam diminta membantu merapikan rak.

Sinta ingin berjalan kaki ke sana. Perhatikan denah berikut.""", [
        p("L", "Pada hari apa perpustakaan desa tutup?", ["Senin", "Selasa", "Sabtu", "Minggu"], "Senin dipakai untuk perapian buku."),
        p("L", "Berapa buku paling banyak yang boleh dipinjam seorang anak?", ["Tiga buku", "Satu buku", "Lima buku", "Tujuh buku"], "Disebutkan paling banyak tiga buku."),
        p("H", "Jalur terpendek dari rumah Sinta ke perpustakaan menurut denah adalah melalui ....", ["balai desa", "pasar", "keduanya sama panjang", "tidak dapat ditentukan"], "Lewat balai desa 300 + 250 = 550 m; lewat pasar 400 + 350 = 750 m."),
        p("H", "Sinta meminjam buku pada hari Sabtu. Kapan paling lambat buku itu harus dikembalikan?", ["Sabtu pada minggu berikutnya", "Senin pada minggu berikutnya", "Minggu pada dua minggu berikutnya", "Sabtu pada bulan berikutnya"], "Lama peminjaman satu minggu."),
        p("H", "Bagaimana pendapat yang paling tepat tentang aturan keterlambatan?", ["Baik, karena mendidik tanggung jawab tanpa membebani uang", "Buruk, karena anak tidak boleh menyentuh rak", "Buruk, karena dendanya terlalu mahal", "Baik, karena buku tidak perlu dikembalikan"], "Aturan itu meminta peminjam membantu merapikan rak, bukan membayar."),
    ], img=G.peta({"Rumah Sinta": (70, 130), "Balai Desa": (250, 45), "Pasar": (250, 215), "Perpustakaan": (420, 130)},
                  [("Rumah Sinta", "Balai Desa", "300 m"), ("Balai Desa", "Perpustakaan", "250 m"), ("Rumah Sinta", "Pasar", "400 m"), ("Pasar", "Perpustakaan", "350 m")], w=500, h=260)),
    bacaan("cuci", J, "Enam Langkah Mencuci Tangan",
"""Kuman dapat menempel di tangan setelah kita memegang gagang pintu, uang, atau mainan. Mencuci tangan hanya dengan air belum cukup karena minyak dan kotoran masih dapat tertinggal. Sabun membantu mengangkat minyak beserta kuman agar terbilas air.

Gosoklah tangan selama kira-kira 40 sampai 60 detik secara keseluruhan, dari membasahi sampai mengeringkan. Jangan lupakan sela jari, punggung tangan, ibu jari, dan ujung kuku. Bagan berikut menunjukkan urutan singkat mencuci tangan.""", [
        p("L", "Mengapa mencuci tangan hanya dengan air belum cukup?", ["Minyak dan kotoran masih dapat tertinggal", "Air membuat kuman bertambah besar", "Air tidak bisa membasahi kuku", "Air terlalu dingin untuk tangan"], "Disebutkan pada paragraf pertama."),
        p("L", "Menurut bagan, langkah setelah membasahi tangan adalah ....", ["memakai sabun", "mengeringkan tangan", "membilas tangan", "menggosok sela jari"], "Bagan: basahi, lalu pakai sabun."),
        p("H", "Makna kata \"mengangkat\" pada kalimat \"Sabun membantu mengangkat minyak beserta kuman\" adalah ....", ["melepaskan dari permukaan kulit", "memindahkan ke tempat tinggi", "memuji atau menyanjung", "menjadikan sebagai anak"], "Dalam konteks ini, mengangkat berarti melepaskan kotoran dari kulit."),
        p("H", "Dodi membilas tangan sebelum menggosok sabun ke seluruh bagian. Apa akibatnya?", ["Sabun hilang sebelum sempat mengangkat minyak dan kuman", "Tangan menjadi lebih bersih daripada biasanya", "Kuman langsung mati semua", "Tangan tidak perlu dikeringkan"], "Sabun harus digosokkan dahulu agar bekerja, baru dibilas."),
        m("H", "Pilih SEMUA bagian tangan yang menurut teks tidak boleh dilupakan.", ["Sela jari", "Ibu jari", "Ujung kuku"], ["Siku", "Bahu"], "Teks menyebut sela jari, punggung tangan, ibu jari, dan ujung kuku."),
    ], img=I.alur(["Basahi\ntangan", "Pakai\nsabun", "Gosok seluruh\nbagian", "Bilas", "Keringkan"], kolom=3, w=136, alt="Bagan urutan mencuci tangan: basahi tangan, pakai sabun, gosok seluruh bagian, bilas, keringkan")),
    bacaan("undangan", J, "Surat Edaran Kegiatan",
"""Kepada murid dan orang tua,

Dalam rangka Hari Peduli Lingkungan, sekolah akan mengadakan kegiatan menanam bibit. Kegiatan dilaksanakan sesuai jadwal pada tabel berikut. Setiap murid diminta memakai baju olahraga, membawa topi, dan membawa botol minum yang dapat diisi ulang. Sekolah menyediakan bibit, pupuk, dan sekop kecil.

Apabila hujan deras, kegiatan dipindahkan ke hari Sabtu pekan berikutnya.

Hormat kami,
Panitia""", [
        p("L", "Apa tujuan surat edaran tersebut?", ["Memberitahukan kegiatan menanam bibit", "Meminta sumbangan uang", "Mengumumkan libur sekolah", "Mengajak lomba olahraga"], "Surat berisi pemberitahuan kegiatan menanam bibit."),
        p("L", "Barang yang TIDAK perlu dibawa murid adalah ....", ["bibit tanaman", "topi", "botol minum isi ulang", "baju olahraga yang dipakai"], "Bibit disediakan sekolah."),
        p("H", "Nina datang pukul 08.00. Kegiatan apa yang sedang berlangsung saat ia tiba?", ["Menanam bibit", "Berkumpul dan pengarahan", "Membersihkan alat", "Pulang"], "Menanam berlangsung pukul 07.45–09.30."),
        p("H", "Mengapa murid diminta membawa botol minum yang dapat diisi ulang?", ["Untuk mengurangi sampah plastik, sejalan dengan tema lingkungan", "Agar bibit dapat disimpan di dalam botol", "Karena sekolah tidak mempunyai air", "Untuk dijadikan sekop"], "Botol isi ulang mengurangi sampah kemasan sekali pakai."),
        t("H", "Tentukan benar atau salah berdasarkan surat tersebut.", [("Sekolah menyediakan sekop kecil.", True), ("Jika hujan deras, kegiatan dibatalkan sama sekali.", False), ("Pengarahan dilakukan sebelum menanam.", True)], "Bila hujan, kegiatan dipindahkan, bukan dibatalkan."),
    ], tabel=[["Pukul", "Kegiatan"], ["07.00–07.45", "Berkumpul dan pengarahan"], ["07.45–09.30", "Menanam bibit"], ["09.30–10.00", "Membersihkan alat"]]),
]
