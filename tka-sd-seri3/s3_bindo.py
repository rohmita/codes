"""Seri 3: Bahasa Indonesia. 16 bacaan baru (8 informasi, 8 sastra) dan soal kebahasaan."""
from alat import p, m, t, bacaan
import gambar as G
from poster import poster

I_, S_ = "Teks Informasi", "Teks Sastra"

INFORMASI = [
    bacaan("s3-lumba", I_, "Melihat dengan Suara",
"""Lumba-lumba dapat menemukan ikan di air yang keruh. Rahasianya bukan hanya pada mata. Lumba-lumba mengeluarkan bunyi klik yang sangat cepat, lalu mendengarkan pantulannya.

Bunyi itu merambat di air, mengenai benda, dan kembali sebagai gema. Dari gema tersebut, lumba-lumba dapat memperkirakan jarak, ukuran, dan bentuk benda. Kemampuan ini disebut ekolokasi.

Sayangnya, lautan kini makin bising oleh suara mesin kapal. Kebisingan dapat menutupi gema yang ditunggu lumba-lumba. Mereka pun lebih sulit mencari makan dan saling memanggil.""", [
        p("L", "Bunyi apa yang dikeluarkan lumba-lumba untuk mencari ikan?", ["Bunyi klik", "Suara mendesis", "Auman", "Kicauan"], "Paragraf pertama."),
        p("L", "Apa sebutan untuk kemampuan mengenali benda dari gema?", ["Ekolokasi", "Metamorfosis", "Fotosintesis", "Kamuflase"], "Paragraf kedua."),
        p("H", "Mengapa lumba-lumba tetap dapat berburu di air keruh?", ["Ia mengandalkan pantulan bunyi, bukan hanya penglihatan", "Air keruh membuat ikan diam", "Matanya menyala seperti lampu", "Ia menunggu air menjadi jernih"], "Ekolokasi tidak bergantung pada kejernihan air."),
        p("H", "Gagasan pokok paragraf ketiga adalah ....", ["kebisingan laut mengganggu kehidupan lumba-lumba", "cara kerja gema di dalam air", "bentuk tubuh lumba-lumba", "jenis ikan yang dimakan lumba-lumba"], "Paragraf ketiga membahas dampak suara mesin kapal."),
        m("H", "Pilih SEMUA hal yang dapat diperkirakan lumba-lumba dari gema menurut teks.", ["Jarak benda", "Ukuran benda", "Bentuk benda"], ["Warna benda", "Rasa benda"], "Teks menyebut jarak, ukuran, dan bentuk."),
    ]),
    bacaan("s3-komodo", I_, "Komodo, Kadal Raksasa",
"""Komodo adalah kadal terbesar yang masih hidup. Panjang tubuhnya dapat mencapai sekitar tiga meter. Hewan ini hidup liar di beberapa pulau di Nusa Tenggara Timur, antara lain Pulau Komodo dan Rinca.

Komodo sering menjulurkan lidahnya yang bercabang. Dengan lidah itu, ia menangkap bau yang terbawa udara sehingga dapat mengetahui letak mangsa dari jauh.

Komodo muda pandai memanjat pohon. Di atas pohon mereka lebih aman, sebab komodo dewasa kadang memangsa anak sejenisnya. Ketika tubuhnya makin berat, kebiasaan memanjat itu ditinggalkan.""", [
        p("L", "Di provinsi mana komodo hidup liar?", ["Nusa Tenggara Timur", "Kalimantan Barat", "Sumatra Utara", "Jawa Tengah"], "Paragraf pertama."),
        p("L", "Bagaimana bentuk lidah komodo?", ["Bercabang", "Bulat", "Pendek dan tumpul", "Berduri"], "Paragraf kedua."),
        p("H", "Mengapa komodo muda memanjat pohon?", ["Untuk menghindari komodo dewasa", "Untuk membuat sarang di puncak", "Untuk mencari air minum", "Untuk berjemur sepanjang hari"], "Di pohon mereka aman dari pemangsaan."),
        p("H", "Mengapa komodo dewasa tidak lagi memanjat?", ["Tubuhnya sudah terlalu berat", "Pohonnya sudah habis", "Lidahnya patah", "Kakinya hilang"], "Disebutkan pada kalimat terakhir."),
        t("H", "Tentukan benar atau salah berdasarkan teks.", [("Komodo adalah kadal terbesar yang masih hidup.", True), ("Komodo mencari bau dengan bantuan lidah.", True), ("Semua komodo dewasa hidup di atas pohon.", False)], "Hanya komodo muda yang pandai memanjat."),
    ]),
    bacaan("s3-panggung", I_, "Rumah Panggung",
"""Di banyak daerah di Indonesia, orang membangun rumah panggung. Lantai rumah tidak menyentuh tanah, tetapi ditopang tiang-tiang kayu yang kokoh.

Bentuk ini punya beberapa kegunaan. Saat air sungai meluap, bagian dalam rumah tetap kering. Udara dapat mengalir di bawah lantai sehingga rumah terasa sejuk. Hewan berbahaya pun tidak mudah masuk.

Ruang di bawah rumah sering dimanfaatkan. Ada keluarga yang menyimpan kayu bakar atau alat bertani di sana. Ada pula yang menjadikannya tempat menenun.""", [
        p("L", "Apa yang menopang lantai rumah panggung?", ["Tiang-tiang kayu", "Tumpukan jerami", "Tembok tanah", "Atap rumah"], "Paragraf pertama."),
        p("L", "Kegiatan apa yang disebut dapat dilakukan di bawah rumah?", ["Menenun", "Berenang", "Memancing", "Membajak"], "Paragraf ketiga."),
        p("H", "Rumah panggung paling bermanfaat untuk daerah yang ....", ["sering terkena luapan sungai", "tidak pernah turun hujan", "tertutup salju sepanjang tahun", "tidak memiliki pohon sama sekali"], "Lantai yang tinggi menjaga rumah tetap kering."),
        p("H", "Makna kata \"kokoh\" pada paragraf pertama adalah ....", ["kuat dan tidak mudah goyah", "tipis dan lentur", "tinggi tetapi rapuh", "berwarna cerah"], "Kokoh berarti kuat."),
        p("H", "Kalimat utama paragraf kedua adalah ....", ["Bentuk ini punya beberapa kegunaan.", "Saat air sungai meluap, bagian dalam rumah tetap kering.", "Udara dapat mengalir di bawah lantai sehingga rumah terasa sejuk.", "Hewan berbahaya pun tidak mudah masuk."], "Kalimat lainnya merinci kegunaan."),
    ]),
    bacaan("s3-tauge", I_, "Menanam Tauge di Rumah",
"""Tauge dapat ditanam tanpa tanah. Siapkan segenggam kacang hijau, sebuah wadah berlubang, dan kain bersih.

Pertama, rendam kacang hijau semalam. Buang biji yang mengapung. Kedua, tiriskan kacang lalu letakkan di dalam wadah berlubang. Ketiga, tutup dengan kain basah dan simpan di tempat yang gelap. Keempat, siram dua sampai tiga kali sehari.

Setelah sekitar tiga hari, tauge siap dipanen. Jangan lupa mencucinya sebelum dimasak.""", [
        p("L", "Berapa lama kacang hijau direndam?", ["Semalam", "Lima menit", "Tiga hari", "Satu minggu"], "Langkah pertama."),
        p("L", "Di mana wadah disimpan?", ["Di tempat yang gelap", "Di bawah terik Matahari", "Di dalam air", "Di atas kompor"], "Langkah ketiga."),
        p("H", "Mengapa wadah yang dipakai sebaiknya berlubang?", ["Agar air siraman tidak menggenang dan membusukkan kacang", "Agar kacang dapat keluar", "Agar Matahari masuk sebanyak mungkin", "Agar tidak perlu disiram"], "Lubang mengalirkan kelebihan air."),
        p("H", "Jika kacang direndam pada Senin malam dan mulai disimpan Selasa pagi, tauge kira-kira dapat dipanen pada hari ....", ["Jumat", "Rabu", "Selasa", "Minggu"], "Selasa ditambah sekitar tiga hari adalah Jumat."),
        m("H", "Pilih SEMUA tindakan yang sesuai dengan petunjuk.", ["Membuang biji yang mengapung", "Menutup kacang dengan kain basah"], ["Menyiram hanya sekali seminggu", "Memasak tauge tanpa mencucinya"], "Penyiraman dua sampai tiga kali sehari."),
    ]),
    bacaan("s3-gigi", I_, "Poster Jaga Gigi",
"""Poster berikut ditempel di ruang Usaha Kesehatan Sekolah.""", [
        p("L", "Berapa kali sehari gigi dianjurkan disikat menurut poster?", ["Dua kali", "Sekali seminggu", "Lima kali", "Sekali sebulan"], "Butir pertama."),
        p("L", "Kapan waktu menyikat gigi yang disebut poster?", ["Sesudah sarapan dan sebelum tidur", "Hanya saat gigi sakit", "Saat pelajaran berlangsung", "Sebelum sarapan saja"], "Butir pertama."),
        p("H", "Tujuan utama poster tersebut adalah ....", ["mengajak pembaca merawat gigi", "menjual permen", "memberi tahu jadwal libur", "menceritakan liburan"], "Seluruh isi berupa ajakan merawat gigi."),
        p("H", "Siapa yang kebiasaannya sudah sesuai dengan poster?", ["Tari, yang menyikat gigi pagi dan malam serta memeriksakan gigi tiap enam bulan", "Bayu, yang sering makan permen lalu langsung tidur", "Dani, yang ke dokter gigi hanya jika pipinya bengkak", "Sita, yang menyikat gigi seminggu sekali"], "Tari memenuhi butir-butir poster."),
        p("H", "Kalimat ajakan yang paling sesuai untuk menambah poster itu adalah ....", ["Ayo, rawat gigimu sejak sekarang!", "Gigi adalah bagian tubuh.", "Siapa yang punya gigi?", "Kemarin aku sakit gigi."], "Kalimat ajakan memakai kata ayo."),
    ], img=poster("GIGI SEHAT, SENYUM CERIA", ["1. Sikat gigi dua kali: sesudah sarapan dan sebelum tidur.", "2. Kurangi permen dan minuman manis.", "3. Perbanyak buah dan air putih.", "4. Periksa ke dokter gigi setiap 6 bulan."], "Gigi kuat, belajar semangat")),
    bacaan("s3-museum", I_, "Pengunjung Museum Kota",
"""Museum Kota membuka pameran alat permainan tradisional selama satu minggu pada akhir tahun pelajaran. Pengunjung boleh mencoba congklak, gasing, dan egrang.

Untuk menjaga kenyamanan, petugas mencatat banyak pengunjung setiap hari. Pada akhir pekan, petugas tambahan disiapkan. Diagram berikut menunjukkan catatan selama empat hari.""", [
        p("L", "Permainan apa yang boleh dicoba pengunjung?", ["Congklak, gasing, dan egrang", "Catur dan bola basket", "Permainan komputer", "Layang-layang saja"], "Paragraf pertama."),
        p("L", "Hari apa pengunjung paling banyak?", ["Minggu", "Kamis", "Jumat", "Sabtu"], "Batang Minggu paling tinggi."),
        p("H", "Berapa selisih pengunjung hari Sabtu dan hari Kamis?", ["90 orang", "70 orang", "150 orang", "210 orang"], "150 − 60 = 90 orang.", hit=150 - 60),
        p("H", "Mengapa petugas tambahan disiapkan pada akhir pekan?", ["Pengunjung pada Sabtu dan Minggu jauh lebih banyak", "Museum tutup pada akhir pekan", "Petugas lain sedang mencoba egrang", "Pengunjung akhir pekan paling sedikit"], "Diagram memperlihatkan lonjakan pada akhir pekan."),
        t("H", "Tentukan benar atau salah berdasarkan teks dan diagram.", [("Pengunjung hari Jumat lebih banyak daripada hari Kamis.", True), ("Jumlah pengunjung empat hari adalah 480 orang.", True), ("Pengunjung Minggu dua kali pengunjung Sabtu.", False)], "60 + 90 + 150 + 180 = 480. Dua kali 150 adalah 300."),
    ], img=G.batang(["Kamis", "Jumat", "Sabtu", "Minggu"], [60, 90, 150, 180], 200, 40, "Banyak pengunjung")),
    bacaan("s3-pustaka", I_, "Jadwal Perpustakaan Keliling",
"""Mobil perpustakaan keliling datang ke Kelurahan Sukamaju setiap minggu. Warga boleh meminjam paling banyak tiga buku selama tujuh hari. Kartu anggota dibuat tanpa biaya dengan mengisi formulir.

Buku yang terlambat dikembalikan tidak didenda, tetapi peminjam tidak boleh meminjam lagi selama dua minggu. Jadwalnya seperti pada tabel.""", [
        p("L", "Berapa buku paling banyak yang boleh dipinjam?", ["Tiga", "Satu", "Tujuh", "Dua"], "Paragraf pertama."),
        p("L", "Pada hari apa mobil berada di Lapangan RW 02?", ["Rabu", "Senin", "Jumat", "Sabtu"], "Tertulis pada tabel."),
        p("H", "Lina hanya bebas pada Sabtu pagi. Ia sebaiknya datang ke ....", ["Taman Melati", "Balai RW 01", "Lapangan RW 02", "Halaman masjid"], "Sabtu 08.00–11.00 berada di Taman Melati."),
        p("H", "Apa akibatnya jika Beni terlambat mengembalikan buku?", ["Ia tidak boleh meminjam selama dua minggu", "Ia harus membayar denda", "Kartunya dibuang selamanya", "Ia boleh meminjam enam buku"], "Paragraf kedua."),
        m("H", "Pilih SEMUA pernyataan yang sesuai dengan informasi.", ["Membuat kartu anggota tidak dipungut biaya.", "Lama peminjaman tujuh hari."], ["Mobil datang setiap hari di tempat yang sama.", "Keterlambatan didenda uang."], "Mobil berpindah tempat sesuai jadwal."),
    ], tabel=[["Hari", "Tempat", "Pukul"], ["Senin", "Balai RW 01", "13.00–16.00"], ["Rabu", "Lapangan RW 02", "13.00–16.00"], ["Jumat", "Halaman masjid", "14.00–16.00"], ["Sabtu", "Taman Melati", "08.00–11.00"]]),
    bacaan("s3-jamsurya", I_, "Jam dari Bayangan",
"""Sebelum ada jam seperti sekarang, orang sudah memperkirakan waktu dengan melihat bayangan. Alatnya disebut jam matahari.

Jam matahari sederhana terdiri atas sebatang tongkat yang berdiri di bidang datar. Ketika Matahari bergerak di langit, bayangan tongkat ikut berpindah. Pada pagi dan sore hari bayangannya panjang, sedangkan menjelang tengah hari bayangannya pendek.

Alat ini murah dan tidak memerlukan baterai. Namun, ia tidak dapat digunakan pada malam hari atau saat langit tertutup awan tebal.""", [
        p("L", "Apa nama alat penunjuk waktu yang memakai bayangan?", ["Jam matahari", "Jam pasir", "Jam tangan", "Jam weker"], "Paragraf pertama."),
        p("L", "Kapan bayangan tongkat paling pendek?", ["Menjelang tengah hari", "Pagi sekali", "Sore hari", "Tengah malam"], "Paragraf kedua."),
        p("H", "Mengapa jam matahari tidak berguna saat mendung tebal?", ["Tidak terbentuk bayangan yang jelas", "Tongkatnya meleleh", "Baterainya habis", "Bidangnya menjadi miring"], "Tanpa sinar langsung, bayangan tidak tampak."),
        p("H", "Kata \"Namun\" pada paragraf ketiga digunakan untuk ....", ["menunjukkan pertentangan antara kelebihan dan kekurangan", "menambahkan kelebihan", "menunjukkan urutan langkah", "menyatakan sebab"], "Kalimat sesudahnya berisi keterbatasan."),
        p("H", "Informasi yang TIDAK terdapat dalam teks adalah ....", ["nama penemu jam matahari", "bagian jam matahari sederhana", "perubahan panjang bayangan", "keterbatasan jam matahari"], "Teks tidak menyebut penemunya."),
    ]),
]

SASTRA = [
    bacaan("s3-kelinci", S_, "Kelinci dan Bulan di Sumur",
"""Pada suatu malam, Kelinci melihat bulan di dasar sumur tua. "Bulan jatuh!" teriaknya. Ia berlari memanggil Kambing, Itik, dan Monyet untuk menolong.

Mereka mengikat ember pada tali panjang dan menarik bersama-sama. Setiap kali ember naik, isinya hanya air. Monyet mulai mengomel. Itik ingin pulang.

Burung Hantu yang sejak tadi diam akhirnya berkata, "Coba lihat ke atas sebelum menarik ke bawah." Kelinci menengadah. Bulan masih bulat di langit. Mukanya merah, tetapi teman-temannya justru tertawa. "Setidaknya," kata Kambing, "kita tahu kamu akan memanggil kami kalau ada yang jatuh.\"""", [
        p("L", "Di mana Kelinci melihat bulan?", ["Di dasar sumur tua", "Di kolam desa", "Di dalam ember kosong", "Di balik bukit"], "Kalimat pertama."),
        p("L", "Siapa yang memberi tahu Kelinci untuk melihat ke atas?", ["Burung Hantu", "Kambing", "Itik", "Monyet"], "Paragraf ketiga."),
        p("H", "Apa sebenarnya yang dilihat Kelinci di dalam sumur?", ["Pantulan bulan pada permukaan air", "Batu bundar berwarna putih", "Ember milik Monyet", "Bulan yang pecah"], "Bulan masih ada di langit."),
        p("H", "Mengapa muka Kelinci menjadi merah?", ["Ia malu karena keliru", "Ia marah kepada Burung Hantu", "Ia kepanasan", "Ia terkena cat"], "Ia baru sadar telah salah sangka."),
        p("H", "Amanat cerita tersebut adalah ....", ["Periksalah dahulu sebelum mempercayai apa yang tampak.", "Jangan pernah meminta bantuan.", "Bulan mudah jatuh pada malam hari.", "Orang yang diam tidak berguna."], "Kesalahan terjadi karena tidak memeriksa lebih dulu."),
    ]),
    bacaan("s3-sandal", S_, "Sandal Jepit Raka",
"""Sandal Raka berbeda warna: kiri hijau, kanan biru. Yang satu lagi hanyut waktu banjir kemarin. Sepanjang jalan ke lapangan, ia berjalan agak menyamping supaya tidak ada yang melihat.

"Bajak laut lewat!" seru Danu. Beberapa anak tertawa. Raka ingin berbalik pulang.

Tiba-tiba Sekar melepas sandal kirinya, lalu menukarnya dengan sandal kiri Ayu. "Mulai hari ini, regu kita seragamnya sandal belang," katanya. Tak lama kemudian, enam pasang kaki berwarna-warni berlarian di lapangan. Danu memandangi sandalnya sendiri yang serasi, lalu diam-diam mencari teman untuk bertukar.""", [
        p("L", "Mengapa sandal Raka berbeda warna?", ["Satu sandalnya hanyut saat banjir", "Ia sengaja membeli dua warna", "Adiknya menukar sandal itu", "Sandalnya dicat"], "Paragraf pertama."),
        p("L", "Siapa yang pertama kali menukar sandalnya?", ["Sekar", "Danu", "Ayu", "Raka"], "Paragraf ketiga."),
        p("H", "Mengapa Raka berjalan agak menyamping?", ["Ia malu sandalnya tidak sepasang", "Kakinya terkilir", "Ia sedang menari", "Jalanan sangat sempit"], "Ia tidak ingin sandalnya dilihat."),
        p("H", "Tujuan Sekar menukar sandalnya adalah ....", ["membela Raka agar tidak merasa sendirian", "mengejek Raka lebih keras", "memamerkan sandal baru", "mengakali Ayu"], "Dengan sandal belang bersama, Raka tidak lagi berbeda."),
        p("H", "Perubahan sikap Danu di akhir cerita menunjukkan bahwa ia ....", ["ingin bergabung dan tidak lagi mengejek", "makin ingin menertawakan Raka", "hendak pulang karena marah", "tidak memperhatikan teman-temannya"], "Ia diam-diam mencari teman bertukar."),
    ]),
    bacaan("s3-puisisungai", S_, "Puisi: Surat untuk Sungai",
"""Sungai, dulu Ibu bercerita
ikanmu berkilau seperti uang logam,
airmu bening menyimpan langit,
dan anak-anak pulang dengan rambut basah.

Kini kau batuk oleh plastik,
suaramu serak di bawah jembatan.
Tunggulah, Sungai. Besok pagi
kami datang membawa karung, bukan sampah.""", [
        p("L", "Kepada siapa penyair seolah-olah menulis surat?", ["Sungai", "Ibu", "Jembatan", "Ikan"], "Judul dan sapaan pada baris pertama."),
        p("L", "Siapa yang bercerita tentang keadaan sungai dahulu?", ["Ibu", "Ayah", "Guru", "Nelayan"], "Baris pertama."),
        p("H", "Baris \"Kini kau batuk oleh plastik\" bermakna ....", ["sungai tercemar sampah plastik", "sungai benar-benar sakit tenggorokan", "plastik membuat air sungai jernih", "ikan sedang berbunyi"], "Sungai diibaratkan orang yang sakit."),
        p("H", "Majas yang digunakan pada baris tersebut adalah ....", ["personifikasi", "hiperbola", "sindiran", "perumpamaan dengan kata seperti"], "Benda mati digambarkan berperilaku seperti manusia."),
        p("H", "Maksud baris \"kami datang membawa karung, bukan sampah\" adalah ....", ["penyair ingin membersihkan sungai", "penyair ingin menjual karung", "penyair akan membuang sampah dalam karung ke sungai", "penyair akan memancing ikan"], "Karung dipakai untuk mengangkut sampah dari sungai."),
    ]),
    bacaan("s3-lukisan", S_, "Langit Ungu",
"""Besok lomba melukis ditutup. Mira sudah merobek empat kertas. Langit di lukisannya selalu tidak sebiru langit di lukisan Tasya.

Kakak melirik dari pintu. "Waktu hujan kemarin sore, langit di belakang rumah warnanya apa?" Mira diam sebentar. Ungu, dengan sedikit jingga di tepinya. Ia bahkan sempat memanggil Kakak untuk melihatnya.

Malam itu Mira tidak membuka contoh lukisan siapa pun. Ia memejamkan mata, lalu menuang ungu banyak-banyak. Lukisannya tidak menang. Namun, ketika Ibu memajangnya di ruang tamu, Mira tidak meminta supaya diturunkan.""", [
        p("L", "Berapa kertas yang sudah dirobek Mira?", ["Empat", "Dua", "Satu", "Enam"], "Paragraf pertama."),
        p("L", "Di mana Ibu memajang lukisan Mira?", ["Di ruang tamu", "Di kamar Kakak", "Di sekolah", "Di dapur"], "Paragraf ketiga."),
        p("H", "Mengapa Mira berkali-kali merobek kertasnya?", ["Ia membandingkan lukisannya dengan milik Tasya", "Kertasnya basah terkena hujan", "Kakak menyuruhnya", "Lomba dibatalkan"], "Ia merasa langitnya tidak sebiru milik Tasya."),
        p("H", "Pertanyaan Kakak membantu Mira untuk ....", ["melukis berdasarkan pengalamannya sendiri", "meniru lukisan Tasya dengan lebih teliti", "berhenti ikut lomba", "mencari cat biru yang mahal"], "Mira teringat langit yang ia lihat sendiri."),
        p("H", "Mira tidak meminta lukisannya diturunkan karena ....", ["ia bangga pada karya yang benar-benar miliknya", "lukisan itu menang lomba", "ia tidak melihat lukisannya", "Tasya yang melukisnya"], "Meskipun tidak menang, ia menyukai karyanya."),
    ]),
    bacaan("s3-drama", S_, "Drama Pendek: Ketua Kelompok",
"""(Ruang kelas. Empat anak duduk melingkar mengerjakan maket desa.)

BAGAS : Aku ketuanya. Pokoknya rumahnya pakai kardus merah semua.
NINA : Tapi Yudi sudah membawa daun kering untuk atap.
BAGAS : Tidak usah. Ideku lebih bagus.
YUDI : (memasukkan daun ke tas, diam)
RINI : Gas, maket ini tugas berempat. Kalau cuma idemu, sisanya mengerjakan apa?
BAGAS : (menatap tas Yudi agak lama) ... Keluarkan lagi daunnya, Yud. Kita coba di satu rumah dulu.""", [
        p("L", "Apa yang sedang dikerjakan keempat anak itu?", ["Maket desa", "Poster kesehatan", "Pantun", "Kebun sekolah"], "Keterangan awal."),
        p("L", "Apa yang dibawa Yudi untuk atap?", ["Daun kering", "Kardus merah", "Sedotan", "Genting"], "Ucapan Nina."),
        p("H", "Mengapa Yudi diam dan memasukkan daunnya?", ["Ia kecewa karena idenya ditolak", "Daunnya sudah tidak diperlukan semua anggota", "Ia ingin pulang lebih awal", "Ia lupa membawa tas"], "Bagas menolak idenya tanpa mempertimbangkan."),
        p("H", "Watak Rini dalam drama tersebut adalah ....", ["berani mengingatkan dengan alasan yang jelas", "penakut dan selalu setuju", "suka memaksakan kehendak", "tidak peduli pada tugas"], "Ia mengingatkan bahwa tugas dikerjakan bersama."),
        p("H", "Akhir drama menunjukkan bahwa Bagas ....", ["mulai mau menerima pendapat teman", "tetap memaksakan idenya", "keluar dari kelompok", "menyuruh Yudi pulang"], "Ia meminta daun dikeluarkan lagi."),
    ]),
    bacaan("s3-pantun", S_, "Pantun Jenaka dan Teka-Teki",
"""Pergi ke pasar membeli pepaya,
pepaya masak dibelah dua.
Kucing tertawa melihat buaya
sakit gigi minta disuapi mangga.

Kalau tuan bawa keladi,
bawakan juga si pucuk rebung.
Kalau tuan bijak bestari,
binatang apa tanduk di hidung?""", [
        p("L", "Pada pantun pertama, apa yang dibeli di pasar?", ["Pepaya", "Mangga", "Keladi", "Rebung"], "Baris pertama."),
        p("L", "Jawaban teka-teki pada pantun kedua adalah ....", ["badak", "kerbau", "gajah", "ular"], "Badak memiliki cula atau \"tanduk\" di hidung."),
        p("H", "Pantun pertama disebut pantun jenaka karena ....", ["isinya lucu dan menghibur", "berisi nasihat agama", "menceritakan kesedihan", "meminta pembaca menebak"], "Buaya sakit gigi disuapi mangga adalah hal yang lucu."),
        p("H", "Makna \"bijak bestari\" pada pantun kedua adalah ....", ["pandai dan berpengetahuan luas", "kaya raya", "pemarah", "suka bepergian"], "Bestari berarti luas pengetahuan."),
        t("H", "Tentukan benar atau salah.", [("Baris ketiga dan keempat merupakan isi pantun.", True), ("Pantun kedua berupa teka-teki.", True), ("Setiap bait terdiri atas dua baris.", False)], "Setiap bait terdiri atas empat baris."),
    ]),
    bacaan("s3-balon", S_, "Balon Terakhir",
"""Hari sudah gelap, tetapi Bu Darsi masih memegang satu balon kuning. Kalau balon itu laku, uangnya cukup untuk membeli dua bungkus nasi.

Seorang anak kecil berhenti di depannya. Matanya mengikuti balon yang bergoyang. Ia merogoh saku, lalu memperlihatkan telapak tangannya: hanya ada satu uang logam.

Bu Darsi menghitung sebentar di dalam hati. Lalu ia mengikatkan benang balon ke pergelangan anak itu dan menerima logam tersebut. "Pas," katanya. Di rumah, ia membagi satu bungkus nasi menjadi dua dan bilang kepada anaknya bahwa porsi sedikit membuat tidur lebih nyenyak.""", [
        p("L", "Apa warna balon terakhir Bu Darsi?", ["Kuning", "Merah", "Hijau", "Biru"], "Paragraf pertama."),
        p("L", "Berapa uang logam yang dimiliki anak kecil itu?", ["Satu", "Dua", "Lima", "Tidak ada"], "Paragraf kedua."),
        p("H", "Mengapa Bu Darsi berkata \"Pas\" padahal uang anak itu kurang?", ["Agar anak itu mendapat balon tanpa merasa malu", "Karena ia tidak dapat berhitung", "Karena harga balon baru saja naik", "Agar anak itu segera dimarahi"], "Ia menjaga perasaan anak tersebut."),
        p("H", "Akibat keputusan Bu Darsi adalah ....", ["ia hanya dapat membawa pulang satu bungkus nasi", "ia mendapat uang lebih banyak", "balonnya pecah di jalan", "ia tidak pulang malam itu"], "Uangnya tidak cukup untuk dua bungkus."),
        m("H", "Pilih SEMUA sifat Bu Darsi yang tampak dalam cerita.", ["Murah hati", "Rela berkorban"], ["Pelit", "Pemarah"], "Ia mengorbankan sebagian makan malamnya."),
    ]),
    bacaan("s3-telaga", S_, "Telaga Dua Warna",
"""Konon, di kaki sebuah gunung ada telaga yang airnya hijau di satu sisi dan bening di sisi lain. Penduduk menceritakan asal mulanya.

Dahulu hidup seorang penjual air bernama Mak Ijah dan tetangganya, Pak Lurik. Mak Ijah mengambil air secukupnya dan selalu menutup mata air dengan daun agar tetap bersih. Pak Lurik ingin cepat kaya. Ia mengeruk mata air itu lebar-lebar, lalu mengaduknya siang dan malam.

Lumpur pun naik. Para pembeli menjauhi air Pak Lurik. Sisi yang dikeruknya menjadi keruh kehijauan dan tidak pernah jernih lagi, sedangkan sisi yang dijaga Mak Ijah tetap bening sampai sekarang.""", [
        p("L", "Apa pekerjaan Mak Ijah?", ["Penjual air", "Penjual sayur", "Petani", "Penenun"], "Paragraf kedua."),
        p("L", "Dengan apa Mak Ijah menutup mata air?", ["Daun", "Batu besar", "Papan kayu", "Kain"], "Paragraf kedua."),
        p("H", "Watak Pak Lurik adalah ....", ["serakah", "dermawan", "sabar", "teliti"], "Ia ingin cepat kaya tanpa memikirkan akibat."),
        p("H", "Cerita ini tergolong legenda karena ....", ["menjelaskan asal mula sebuah telaga", "semua tokohnya hewan", "berbentuk syair berima", "berisi petunjuk menjernihkan air"], "Cerita menerangkan asal dua warna telaga."),
        p("H", "Pesan yang paling sesuai dengan cerita tersebut adalah ....", ["Keserakahan dapat merusak sumber yang memberi kita penghidupan.", "Air sebaiknya diaduk agar bersih.", "Menjadi penjual air pasti cepat kaya.", "Telaga tidak perlu dijaga."], "Pak Lurik kehilangan pembeli karena merusak mata air."),
    ]),
]

BACAAN = INFORMASI + SASTRA

LEPAS = [
    p("L", "Penulisan kata baku yang tepat adalah ....", ["jadwal", "jadual", "jadwel", "jatwal"], "Bentuk baku menurut KBBI adalah jadwal."),
    p("L", "Sinonim kata \"tabah\" adalah ....", ["sabar", "rapuh", "marah", "lincah"], "Tabah berarti kuat dan sabar menghadapi kesulitan."),
    p("L", "Antonim kata \"awal\" adalah ....", ["akhir", "mula", "depan", "pertama"], "Lawan kata awal adalah akhir."),
    p("L", "Imbuhan pe-an pada kata dasar \"tanam\" menghasilkan kata ....", ["penanaman", "petanaman", "pentanaman", "pemanaman"], "Huruf t luluh menjadi n."),
    p("L", "Kalimat yang memakai tanda titik dua dengan tepat adalah ....", ["Kami memerlukan alat berikut: gunting, lem, dan kertas.", "Kami: memerlukan gunting, lem, dan kertas.", "Kami memerlukan: gunting.", "Kami memerlukan alat berikut gunting: lem, dan kertas."], "Titik dua mendahului rincian setelah pernyataan lengkap."),
    p("L", "Kata penghubung yang tepat: \"Cucilah tanganmu ... kamu makan.\"", ["sebelum", "tetapi", "sedangkan", "atau"], "Sebelum menunjukkan urutan waktu."),
    p("L", "Penulisan sapaan yang tepat adalah ....", ["\"Selamat pagi, Bu,\" kata Dina.", "\"Selamat pagi, bu,\" kata Dina.", "\"Selamat pagi Bu\" kata dina.", "\"selamat pagi, Bu\", Kata Dina."], "Kata sapaan diawali huruf kapital dan didahului koma."),
    p("L", "Kata yang berarti \"sangat suka membaca\" diungkapkan dengan ....", ["kutu buku", "buah bibir", "tangan kanan", "meja hijau"], "Kutu buku adalah orang yang gemar membaca."),
    p("L", "Kalimat berikut yang berupa kalimat ajakan adalah ....", ["Mari kita bersihkan kelas bersama.", "Kelas kita sudah bersih.", "Apakah kelas sudah disapu?", "Sapu itu milik Rani."], "Ajakan ditandai kata mari."),
    p("H", "Arti ungkapan \"buah bibir\" pada kalimat \"Kemenangan Sinta menjadi buah bibir di kampung\" adalah ....", ["bahan pembicaraan", "buah yang dimakan", "hadiah lomba", "ucapan yang kasar"], "Buah bibir berarti bahan pembicaraan orang."),
    p("H", "\"Bagai air di daun talas\" paling tepat menggambarkan orang yang ....", ["pendiriannya mudah berubah", "sangat rajin bekerja", "suka menyimpan air", "selalu menepati janji"], "Air di daun talas tidak pernah diam."),
    p("H", "Peribahasa yang sesuai untuk orang yang banyak bicara tetapi sedikit ilmunya adalah ....", ["Tong kosong nyaring bunyinya.", "Padi makin berisi makin merunduk.", "Berat sama dipikul.", "Sedia payung sebelum hujan."], "Tong kosong berbunyi paling keras."),
    p("H", "Kalimat \"Deni menyiram tanaman itu\" jika diubah menjadi kalimat pasif adalah ....", ["Tanaman itu disiram oleh Deni.", "Tanaman itu menyiram Deni.", "Deni disiram tanaman itu.", "Deni akan menyiram tanaman itu."], "Objek menjadi subjek dan kata kerja berawalan di-."),
    p("H", "Gabungan kalimat \"Hari sangat panas. Anak-anak tetap bermain bola.\" yang paling tepat adalah ....", ["Meskipun hari sangat panas, anak-anak tetap bermain bola.", "Karena hari sangat panas, anak-anak tetap bermain bola.", "Hari sangat panas atau anak-anak tetap bermain bola.", "Anak-anak tetap bermain bola sehingga hari sangat panas."], "Kedua kalimat menunjukkan pertentangan."),
    p("H", "Susunan kata yang membentuk kalimat padu adalah ....", ["Setiap pagi Ayah menyiram bunga di halaman.", "Ayah halaman di pagi setiap bunga menyiram.", "Bunga menyiram Ayah setiap di halaman pagi.", "Menyiram setiap Ayah di bunga halaman pagi."], "Susunan subjek, predikat, objek, dan keterangan tepat."),
    p("H", "Ide pokok paragraf berikut adalah ....\n(1) Bersepeda membuat tubuh bugar. (2) Sepeda tidak menghasilkan asap. (3) Biaya perawatannya pun murah. (4) Karena itu, bersepeda memiliki banyak keuntungan.", ["keuntungan bersepeda", "cara merawat sepeda", "harga sepeda baru", "jenis asap kendaraan"], "Kalimat (4) menyimpulkan seluruh paragraf."),
    p("H", "Pesan singkat kepada guru yang paling santun adalah ....", ["Selamat pagi, Bu. Saya Rian. Mohon maaf, hari ini saya tidak dapat hadir karena sakit. Terima kasih.", "Bu, saya tidak masuk.", "Hari ini libur dulu ya, Bu.", "P, Bu, saya sakit, sudah ya."], "Ada salam, identitas, alasan, dan ucapan terima kasih."),
    p("H", "Kalimat yang merupakan hasil pengamatan adalah ....", ["Daun tanaman itu menguning setelah tiga hari tidak disiram.", "Tanaman itu pasti merasa sedih.", "Aku lebih suka tanaman berbunga merah.", "Mungkin besok hujan turun."], "Pengamatan menyatakan sesuatu yang benar-benar terlihat."),
    p("H", "Judul yang termasuk karya nonfiksi adalah ....", ["Cara Membuat Pupuk Kompos", "Petualangan Peri Hutan Kaca", "Kancil yang Bisa Terbang", "Putri Awan dan Raja Angin"], "Nonfiksi berisi informasi nyata."),
    p("H", "Kalimat berlebihan (hiperbola) terdapat pada ....", ["Suaranya menggelegar sampai membelah langit.", "Suaranya terdengar sampai ke teras.", "Ia berbicara dengan jelas.", "Kami mendengarkan suaranya."], "Membelah langit adalah gambaran yang dilebih-lebihkan."),
    p("H", "\"Harga cabai naik ... pasokan dari petani berkurang.\" Kata penghubung yang tepat adalah ....", ["karena", "sehingga", "walaupun", "lalu"], "Berkurangnya pasokan adalah sebab."),
    p("H", "Slogan yang paling tepat untuk ajakan menghemat air adalah ....", ["Setetes Hari Ini, Harapan Esok Hari", "Air Mengalir dari Hulu", "Aku Suka Berenang", "Jual Ember Murah"], "Slogan singkat, mudah diingat, dan sesuai tujuan."),
    m("H", "Pilih SEMUA kalimat yang berisi pendapat.", ["Menurut saya, pantai itu paling indah.", "Sebaiknya taman diberi lebih banyak pohon."], ["Indonesia terdiri atas banyak pulau.", "Satu minggu ada tujuh hari."], "Pendapat ditandai menurut saya atau sebaiknya."),
    m("H", "Pilih SEMUA kata yang ditulis dalam bentuk baku.", ["kualitas", "ekstrem", "antre"], ["antri", "kwalitas"], "Bentuk bakunya kualitas, ekstrem, dan antre."),
    m("H", "Pilih SEMUA kalimat yang menggunakan huruf kapital dengan tepat.", ["Kami berlibur ke Danau Toba.", "Hari Kemerdekaan diperingati pada bulan Agustus."], ["adik lahir pada Hari selasa.", "Paman Tinggal di kota bandung."], "Nama tempat, hari, dan bulan diawali huruf kapital."),
    m("H", "Pilih SEMUA pertanyaan yang meminta penjelasan cara atau alasan.", ["Bagaimana kamu membuat layang-layang itu?", "Mengapa daun itu menguning?"], ["Siapa nama adikmu?", "Di mana rumah Pak RT?"], "Bagaimana menanyakan cara, mengapa menanyakan alasan."),
    t("H", "Tentukan benar atau salah pasangan antonim berikut.", [("tinggi – rendah", True), ("rajin – malas", True), ("cantik – indah", False)], "Cantik dan indah bermakna mirip."),
    t("H", "Tentukan benar atau salah penggunaan kata depan berikut (pilih Benar bila sudah tepat).", [("Ibu pergi ke pasar.", True), ("Buku itu disimpan di lemari.", True), ("Kami berasal darisana.", False)], "Seharusnya ditulis dari sana."),
    p("H", "\"Pertama, siapkan air hangat. ... , masukkan teh ke dalam teko.\" Kata yang tepat adalah ....", ["Kemudian", "Namun", "Padahal", "Sebab"], "Kemudian menunjukkan urutan langkah."),
    p("H", "Ringkasan yang tepat untuk kalimat \"Setiap Jumat, warga Desa Sari bersama-sama menyapu jalan, membersihkan selokan, dan memangkas rumput.\" adalah ....", ["Warga Desa Sari rutin bekerja bakti setiap Jumat.", "Desa Sari memiliki banyak rumput.", "Selokan Desa Sari sangat panjang.", "Warga menyapu jalan pada hari Minggu."], "Ringkasan memuat pokok: siapa, apa, dan kapan."),
    # soal mudah tambahan
    p("L", 'Sinonim kata "sukar" adalah ....', ['sulit', 'mudah', 'ringan', 'lancar'], 'Sukar sama artinya dengan sulit.'),
    p("L", 'Antonim kata "panjang" adalah ....', ['pendek', 'lebar', 'tinggi', 'luas'], 'Lawan kata panjang adalah pendek.'),
    p("L", '"... kita akan berkunjung ke museum?" Kata tanya yang tepat untuk menanyakan waktu adalah ....', ['Kapan', 'Siapa', 'Di mana', 'Apa'], 'Kapan dipakai untuk menanyakan waktu.'),
    p("L", '"Ina suka membaca. ... sering meminjam buku di perpustakaan." Kata ganti yang tepat adalah ....', ['Ia', 'Kami', 'Kamu', 'Aku'], 'Ia menggantikan orang yang dibicarakan.'),
    p("L", 'Penulisan nama orang yang tepat terdapat pada kalimat ....', ['Paman saya bernama Budi Santoso.', 'Paman saya bernama budi santoso.', 'Paman saya bernama Budi santoso.', 'Paman saya bernama budi Santoso.'], 'Setiap kata pada nama orang diawali huruf kapital.'),
    p("L", 'Ucapan yang tepat saat akan lewat di depan orang yang lebih tua adalah ....', ['Permisi, Pak.', 'Terima kasih, Pak.', 'Selamat tidur, Pak.', 'Sampai jumpa, Pak.'], 'Permisi diucapkan untuk meminta izin lewat.'),
    p("L", 'Kata berimbuhan yang berarti "orang yang menulis" adalah ....', ['penulis', 'tulisan', 'menulis', 'tertulis'], 'Awalan pe- dapat bermakna orang yang melakukan.'),
]
