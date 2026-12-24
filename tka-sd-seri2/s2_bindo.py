"""Seri 2: Bahasa Indonesia. 16 bacaan baru (8 informasi, 8 sastra) dan soal kebahasaan."""
from alat import p, m, t, bacaan
import gambar as G
from poster import poster

I_, S_ = "Teks Informasi", "Teks Sastra"

INFORMASI = [
    bacaan("s2-kunang", I_, "Cahaya Kunang-Kunang",
"""Kunang-kunang sebenarnya adalah sejenis kumbang. Pada malam hari, bagian bawah ujung perutnya dapat mengeluarkan cahaya. Cahaya itu dihasilkan oleh reaksi kimia di dalam tubuhnya dan hampir tidak terasa panas.

Bagi kunang-kunang, cahaya adalah alat untuk berbicara. Kedipan digunakan untuk mencari pasangan. Setiap jenis kunang-kunang memiliki pola kedipan sendiri. Cahaya itu juga menjadi peringatan bagi pemangsa bahwa tubuhnya tidak enak dimakan.

Sekarang kunang-kunang makin jarang terlihat di banyak tempat. Salah satu penyebabnya adalah lampu yang terlalu terang pada malam hari sehingga kedipan mereka sulit dilihat oleh sesamanya. Hilangnya sawah dan semak lembap juga membuat mereka kehilangan tempat tinggal.""", [
        p("L", "Kunang-kunang termasuk jenis hewan apa?", ["Kumbang", "Lalat", "Kupu-kupu", "Semut"], "Kalimat pertama menyebut kunang-kunang sejenis kumbang."),
        p("L", "Untuk apa kunang-kunang menggunakan kedipan cahaya?", ["Mencari pasangan", "Menghangatkan sarang", "Memasak makanan", "Mengusir hujan"], "Disebutkan pada paragraf kedua."),
        p("H", "Mengapa lampu yang terlalu terang dapat mengurangi jumlah kunang-kunang?", ["Kunang-kunang sulit menemukan pasangan karena kedipannya tidak terlihat", "Lampu membuat kunang-kunang kepanasan sampai meleleh", "Lampu mengubah kunang-kunang menjadi lalat", "Kunang-kunang berhenti memerlukan makanan"], "Kedipan dipakai untuk mencari pasangan; bila tidak terlihat, mereka sulit berkembang biak."),
        p("H", "Gagasan pokok paragraf kedua adalah ....", ["fungsi cahaya bagi kunang-kunang", "penyebab kunang-kunang berkurang", "bentuk tubuh kumbang", "cara menangkap kunang-kunang"], "Paragraf kedua membahas kegunaan cahaya."),
        t("H", "Tentukan benar atau salah berdasarkan teks.", [("Cahaya kunang-kunang berasal dari reaksi kimia.", True), ("Semua jenis kunang-kunang memiliki pola kedipan yang sama.", False), ("Hilangnya semak lembap merugikan kunang-kunang.", True)], "Setiap jenis mempunyai pola kedipan sendiri."),
    ]),
    bacaan("s2-garam", I_, "Dari Air Laut Menjadi Garam",
"""Di beberapa daerah pesisir, petani garam membuat garam dengan bantuan Matahari. Mula-mula air laut dialirkan ke petak tambak yang luas dan dangkal. Air itu dibiarkan sampai sebagian menguap sehingga menjadi lebih asin.

Selanjutnya, air yang sudah pekat dipindahkan ke petak lain yang dasarnya telah dipadatkan. Setelah beberapa hari terkena panas, butiran garam mulai terbentuk. Petani lalu mengumpulkannya dengan alat penggaruk dari kayu.

Pekerjaan ini sangat bergantung pada cuaca. Hujan lebat dapat melarutkan kembali garam yang hampir jadi. Itulah sebabnya panen garam biasanya dilakukan pada musim kemarau.""", [
        p("L", "Ke mana air laut mula-mula dialirkan?", ["Ke petak tambak yang luas dan dangkal", "Ke sumur yang dalam", "Ke dalam botol tertutup", "Ke sawah padi"], "Disebutkan pada paragraf pertama."),
        p("L", "Alat apa yang dipakai petani untuk mengumpulkan garam?", ["Penggaruk kayu", "Jaring ikan", "Cangkul besi", "Saringan teh"], "Paragraf kedua menyebut alat penggaruk dari kayu."),
        p("H", "Mengapa petak tambak dibuat luas dan dangkal?", ["Agar air lebih cepat menguap", "Agar ikan dapat berenang", "Agar air tidak terkena Matahari", "Agar garam menjadi manis"], "Permukaan yang luas dan air yang dangkal mempercepat penguapan."),
        p("H", "Jika hujan turun terus selama seminggu, apa yang paling mungkin terjadi?", ["Panen garam tertunda atau gagal", "Garam terbentuk dua kali lebih banyak", "Air tambak menjadi makin pekat", "Petani tidak perlu lagi menunggu"], "Hujan melarutkan garam dan mengencerkan air tambak."),
        p("H", "Teks tersebut terutama disusun berdasarkan ....", ["urutan proses", "perbandingan dua daerah", "tanya jawab", "urutan tempat dari jauh ke dekat"], "Teks memakai penanda mula-mula dan selanjutnya."),
    ]),
    bacaan("s2-batik", I_, "Batik Tulis",
"""Batik tulis dibuat dengan menorehkan lilin panas pada kain memakai alat bernama canting. Bagian kain yang tertutup lilin tidak akan menyerap warna. Setelah diwarnai, lilin dihilangkan, biasanya dengan merebus kain.

Membuat selembar batik tulis dapat memakan waktu berminggu-minggu, bahkan berbulan-bulan untuk motif yang rumit. Karena dikerjakan dengan tangan, tidak ada dua kain batik tulis yang benar-benar sama.

Pada tahun 2009, UNESCO memasukkan batik Indonesia ke dalam daftar Warisan Budaya Takbenda. Sejak itu, tanggal 2 Oktober diperingati sebagai Hari Batik Nasional. Banyak sekolah dan kantor mengajak warganya memakai batik pada hari tersebut.""", [
        p("L", "Apa nama alat untuk menorehkan lilin pada kain?", ["Canting", "Kuas cat", "Jarum sulam", "Alat tenun"], "Disebutkan pada kalimat pertama."),
        p("L", "Tanggal berapa Hari Batik Nasional diperingati?", ["2 Oktober", "21 April", "28 Oktober", "17 Agustus"], "Disebutkan pada paragraf ketiga."),
        p("H", "Mengapa bagian kain yang diberi lilin tetap memiliki warna semula?", ["Lilin menghalangi warna meresap ke kain", "Lilin menyerap semua warna Matahari", "Kain menjadi plastik setelah dipanaskan", "Pewarna hanya bekerja pada malam hari"], "Bagian berlilin tidak menyerap pewarna."),
        p("H", "Apa alasan batik tulis umumnya lebih mahal daripada kain bermotif cetak?", ["Pengerjaannya lama dan memerlukan keterampilan tangan", "Warnanya selalu hanya satu", "Kainnya tidak dapat dicuci", "Dibuat oleh mesin yang cepat"], "Waktu dan keterampilan membuat nilainya tinggi."),
        m("H", "Pilih SEMUA kalimat yang merupakan fakta menurut teks.", ["UNESCO mengakui batik Indonesia pada tahun 2009.", "Batik tulis dikerjakan dengan tangan."], ["Motif batik yang rumit adalah yang paling cantik.", "Memakai batik selalu membuat orang tampak gagah."], "Kalimat tentang \"paling cantik\" dan \"gagah\" adalah pendapat."),
    ]),
    bacaan("s2-gajah", I_, "Telinga Lebar Sang Gajah",
"""Gajah adalah hewan darat bertubuh sangat besar. Tubuh sebesar itu menyimpan banyak panas. Padahal, gajah hampir tidak dapat berkeringat seperti manusia.

Untuk mengatasinya, gajah mengandalkan telinganya. Di balik kulit telinga yang tipis terdapat banyak pembuluh darah. Ketika telinga dikibaskan, udara mengalir dan mendinginkan darah di dalamnya. Darah yang lebih sejuk kemudian beredar kembali ke seluruh tubuh.

Selain mengibaskan telinga, gajah senang berendam dan menyemprotkan air atau lumpur ke badannya. Lapisan lumpur membantu melindungi kulit dari sengatan Matahari dan gigitan serangga.""", [
        p("L", "Bagian tubuh apa yang membantu gajah mendinginkan badan?", ["Telinga", "Gading", "Ekor", "Kaki"], "Paragraf kedua menjelaskan peran telinga."),
        p("L", "Apa kegunaan lapisan lumpur pada kulit gajah?", ["Melindungi dari Matahari dan serangga", "Membuat gajah berjalan lebih cepat", "Menambah panas tubuh", "Menyembunyikan makanan"], "Disebutkan pada paragraf ketiga."),
        p("H", "Kapan gajah paling mungkin sering mengibaskan telinganya?", ["Saat cuaca sangat panas", "Saat cuaca sangat dingin", "Saat tidur nyenyak di malam dingin", "Saat tidak ada udara sama sekali"], "Kibasan telinga berguna untuk mendinginkan tubuh."),
        p("H", "Makna kata \"mengandalkan\" pada paragraf kedua adalah ....", ["menggunakan sebagai tumpuan utama", "membuang karena tidak perlu", "memamerkan kepada hewan lain", "menyembunyikan dari pemangsa"], "Mengandalkan berarti menjadikan sesuatu sebagai tumpuan."),
        p("H", "Simpulan yang paling tepat untuk teks tersebut adalah ....", ["Gajah memiliki beberapa cara untuk menjaga tubuhnya tetap sejuk.", "Gajah adalah hewan yang paling banyak berkeringat.", "Gajah tidak pernah menyukai air.", "Telinga gajah hanya berfungsi untuk mendengar."], "Simpulan mencakup telinga, berendam, dan lumpur."),
    ]),
    bacaan("s2-poster", I_, "Poster Sarapan Sehat",
"""Perhatikan poster yang dipasang di depan kantin sekolah berikut.""", [
        p("L", "Apa ajakan utama poster tersebut?", ["Membiasakan sarapan sehat", "Membeli makanan di luar sekolah", "Menunda sarapan sampai siang", "Berolahraga pada malam hari"], "Judul poster mengajak sarapan sehat."),
        p("L", "Menurut poster, minuman apa yang dianjurkan?", ["Air putih atau susu", "Minuman bersoda", "Sirop pekat", "Kopi"], "Tertulis pada butir kedua."),
        p("H", "Menu yang paling sesuai dengan anjuran poster adalah ....", ["nasi, telur, sayur bayam, dan air putih", "keripik dan minuman bersoda", "permen dan es sirop", "mi instan tanpa lauk dan kopi"], "Menu itu memuat sumber tenaga, lauk, sayur, dan air putih."),
        p("H", "Sasaran utama poster tersebut adalah ....", ["murid sekolah", "pengemudi bus antarkota", "petani garam", "pedagang kain"], "Poster dipasang di kantin sekolah dan menyebut belajar di kelas."),
        m("H", "Pilih SEMUA manfaat sarapan yang disebut atau dapat disimpulkan dari poster.", ["Memberi tenaga untuk belajar", "Membantu berkonsentrasi di kelas"], ["Membuat tidak perlu makan seharian", "Membuat tugas selesai tanpa dikerjakan"], "Poster menyebut tenaga dan konsentrasi."),
    ], img=poster("SARAPAN DULU, YUK!", ["1. Pilih nasi atau roti, lauk, sayur, dan buah.", "2. Minum air putih atau susu.", "3. Sarapan sebelum pukul 07.00.", "4. Badan bertenaga, belajar pun fokus."], "Awali hari dengan gizi")),
    bacaan("s2-kebun", I_, "Kebun Sayur Sekolah",
"""Murid sebuah sekolah dasar menanam sayur di halaman belakang. Setiap kelompok bergiliran menyiram pada pagi hari dan mencabut rumput pada hari Sabtu. Pupuk yang dipakai berasal dari daun kering yang dikomposkan.

Hasil panen dijual kepada orang tua murid. Uangnya digunakan untuk membeli benih baru. Grafik berikut menunjukkan banyak ikat sayur yang dipanen.""", [
        p("L", "Kapan murid mencabut rumput?", ["Hari Sabtu", "Hari Senin", "Setiap malam", "Hari Minggu"], "Disebutkan pada paragraf pertama."),
        p("L", "Sayur apa yang paling banyak dipanen?", ["Kangkung", "Bayam", "Sawi", "Seledri"], "Batang tertinggi adalah kangkung, 40 ikat."),
        p("H", "Berapa jumlah seluruh sayur yang dipanen?", ["105 ikat", "95 ikat", "65 ikat", "115 ikat"], "25 + 40 + 30 + 10 = 105 ikat.", hit=25 + 40 + 30 + 10),
        p("H", "Apa yang dapat disimpulkan tentang penggunaan uang hasil penjualan?", ["Kegiatan berkebun dapat dibiayai dari hasilnya sendiri untuk membeli benih", "Uang dibagikan kepada pedagang pasar", "Uang dipakai membeli pupuk dari pabrik", "Uang tidak digunakan sama sekali"], "Uang dipakai membeli benih baru sehingga kebun terus berjalan."),
        t("H", "Tentukan benar atau salah berdasarkan teks dan grafik.", [("Pupuk dibuat dari daun kering.", True), ("Panen sawi lebih banyak daripada bayam.", True), ("Panen seledri lebih dari separuh panen kangkung.", False)], "Bayam 25, sawi 30, seledri 10, kangkung 40. Sepuluh kurang dari dua puluh."),
    ], img=G.batang(["Bayam", "Kangkung", "Sawi", "Seledri"], [25, 40, 30, 10], 50, 10, "Banyak ikat")),
    bacaan("s2-posyandu", I_, "Jadwal Pekan Kesehatan",
"""Puskesmas akan mengadakan Pekan Kesehatan Anak di balai warga. Semua anak usia 6 sampai 12 tahun boleh datang tanpa membayar. Peserta diminta membawa buku catatan kesehatan dan datang bersama orang tua atau wali.

Anak yang sedang demam disarankan menunda pemeriksaan gigi dan beristirahat di rumah. Jadwal kegiatan dapat dilihat pada tabel berikut.""", [
        p("L", "Di mana kegiatan diadakan?", ["Balai warga", "Halaman sekolah", "Pasar", "Perpustakaan"], "Disebutkan pada kalimat pertama."),
        p("L", "Pada hari apa pemeriksaan gigi dilakukan?", ["Selasa", "Senin", "Rabu", "Kamis"], "Tertulis pada tabel."),
        p("H", "Bima berusia 10 tahun dan ingin memeriksakan mata. Ia sebaiknya datang pada ....", ["Rabu pukul 08.00–11.00", "Senin pukul 08.00–11.00", "Selasa pukul 09.00–12.00", "Kamis pukul 13.00–15.00"], "Pemeriksaan mata dijadwalkan hari Rabu."),
        p("H", "Siapa yang TIDAK termasuk sasaran kegiatan tersebut?", ["Kakak Rina yang berusia 15 tahun", "Rina yang berusia 7 tahun", "Dodi yang berusia 12 tahun", "Sani yang berusia 9 tahun"], "Sasaran adalah anak usia 6 sampai 12 tahun."),
        m("H", "Pilih SEMUA hal yang perlu dilakukan peserta.", ["Membawa buku catatan kesehatan", "Datang bersama orang tua atau wali"], ["Menyiapkan uang pendaftaran", "Datang sendirian tanpa memberi tahu keluarga"], "Kegiatan tidak dipungut biaya."),
    ], tabel=[["Hari", "Pemeriksaan", "Pukul"], ["Senin", "Tinggi dan berat badan", "08.00–11.00"], ["Selasa", "Gigi", "09.00–12.00"], ["Rabu", "Mata", "08.00–11.00"], ["Kamis", "Penyuluhan gizi", "13.00–15.00"]]),
    bacaan("s2-hidroponik", I_, "Menanam Tanpa Tanah",
"""Hidroponik adalah cara menanam tanpa tanah. Tanaman diletakkan pada bahan penyangga, misalnya sabut kelapa atau spons. Akarnya menyentuh air yang telah dicampur zat hara.

Cara ini cocok bagi keluarga yang halamannya sempit karena rak tanaman dapat disusun bertingkat. Air yang dipakai pun dapat diputar kembali sehingga lebih hemat.

Meskipun begitu, hidroponik memerlukan ketelatenan. Larutan hara harus diperiksa agar tidak terlalu pekat atau terlalu encer. Tanaman juga tetap membutuhkan cahaya Matahari yang cukup.""", [
        p("L", "Apa yang dimaksud dengan hidroponik?", ["Menanam tanpa tanah", "Menanam di dalam tanah liat", "Menanam tanpa air", "Menanam tanpa cahaya"], "Kalimat pertama."),
        p("L", "Bahan penyangga tanaman yang disebut dalam teks adalah ....", ["sabut kelapa", "pecahan kaca", "plastik bakar", "batu bara"], "Disebutkan sabut kelapa atau spons."),
        p("H", "Mengapa hidroponik cocok untuk halaman sempit?", ["Rak tanaman dapat disusun bertingkat", "Tanaman tidak memerlukan ruang sama sekali", "Akar tanaman tidak tumbuh", "Tanaman hidup tanpa cahaya"], "Rak bertingkat menghemat tempat."),
        p("H", "Kata \"meskipun begitu\" pada paragraf ketiga digunakan untuk ....", ["mengantar hal yang berlawanan dengan kelebihan sebelumnya", "menambahkan contoh bahan penyangga", "menutup teks dengan salam", "menunjukkan urutan waktu"], "Paragraf ketiga mengemukakan sisi yang perlu diperhatikan."),
        p("H", "Pak Anton jarang sempat memeriksa tanamannya. Menurut teks, risiko yang paling mungkin adalah ....", ["kadar hara tidak sesuai sehingga tanaman kurang sehat", "tanaman berubah menjadi spons", "rak tanaman menjadi tanah", "air otomatis berubah menjadi pupuk yang tepat"], "Larutan hara harus diperiksa secara teratur."),
    ]),
]

SASTRA = [
    bacaan("s2-pipit", S_, "Pipit dan Kura-Kura",
"""Seekor pipit kecil sering mengejek kura-kura. "Jalanmu lambat sekali," katanya. "Sampai di sungai, airnya pasti sudah habis." Kura-kura hanya tersenyum dan terus melangkah.

Suatu sore badai datang tiba-tiba. Ranting tempat sarang pipit patah. Sayapnya basah dan berat sehingga ia tidak dapat terbang. Kura-kura yang sedang lewat berhenti di sampingnya. "Berlindunglah di bawah tempurungku," katanya.

Pipit ragu, lalu merayap masuk. Ketika badai reda, ia berkata lirih, "Kamu tidak marah kepadaku?" Kura-kura menggeleng. "Kalau aku menyimpan marah, bebanku bertambah, padahal rumahku saja sudah cukup berat.\"""", [
        p("L", "Apa yang sering dikatakan pipit kepada kura-kura?", ["Jalannya lambat sekali", "Tempurungnya sangat indah", "Ia pandai berenang", "Ia suaranya merdu"], "Pipit mengejek jalan kura-kura."),
        p("L", "Di mana pipit berlindung dari badai?", ["Di bawah tempurung kura-kura", "Di dalam lubang pohon", "Di bawah batu besar", "Di sarangnya"], "Kura-kura menawarkan tempurungnya."),
        p("H", "Watak kura-kura dalam cerita tersebut adalah ....", ["pemaaf dan penolong", "pendendam dan pelit", "sombong dan pemarah", "penakut dan curang"], "Kura-kura menolong pipit tanpa menyimpan marah."),
        p("H", "Mengapa pipit ragu sebelum masuk ke bawah tempurung?", ["Ia merasa bersalah karena pernah mengejek kura-kura", "Ia tidak basah sama sekali", "Ia masih dapat terbang dengan baik", "Ia ingin berlomba lari"], "Pertanyaannya sesudah badai menunjukkan rasa bersalah."),
        p("H", "Amanat cerita tersebut adalah ....", ["Jangan merendahkan orang lain karena suatu saat kita mungkin memerlukan bantuannya.", "Orang yang lambat tidak dapat menolong.", "Lebih baik menyimpan marah agar dihormati.", "Badai hanya berbahaya bagi burung."], "Pipit yang mengejek justru ditolong kura-kura."),
    ]),
    bacaan("s2-payung", S_, "Payung Biru",
"""Hujan turun deras ketika bel pulang berbunyi. Nara membuka payung biru barunya dengan bangga. Di teras, ia melihat Jojo memeluk tas di dadanya. Buku-buku Jojo dibungkus jaket tipis.

Nara sempat melangkah. Payungnya baru, dan kalau dipakai berdua, sepatunya yang juga baru pasti terciprat. Ia berjalan tiga langkah, lalu berhenti. Air menetes dari tepi payung seperti sedang menunggu jawaban.

"Jo, rumahmu lewat depan rumahku, kan?" Nara mundur ke teras. Sore itu mereka berdua pulang dengan sebelah bahu basah. Anehnya, Nara tidak lagi memikirkan sepatunya.""", [
        p("L", "Apa warna payung Nara?", ["Biru", "Merah", "Hitam", "Kuning"], "Disebut payung biru."),
        p("L", "Dengan apa Jojo membungkus bukunya?", ["Jaket tipis", "Kantong plastik", "Daun pisang", "Koran bekas"], "Paragraf pertama."),
        p("H", "Mengapa Nara sempat ragu menawari Jojo?", ["Ia khawatir payung dan sepatu barunya menjadi kotor atau basah", "Ia tidak mengenal Jojo", "Ia tidak tahu jalan pulang", "Jojo sudah membawa payung"], "Pikirannya tertuju pada barang barunya."),
        p("H", "Kalimat \"Air menetes dari tepi payung seperti sedang menunggu jawaban\" menggambarkan ....", ["Nara sedang menimbang keputusan", "payung Nara bocor parah", "hujan sudah berhenti", "Jojo sedang bertanya kepada air"], "Suasana menunggu mencerminkan pergulatan batin Nara."),
        p("H", "Mengapa Nara tidak lagi memikirkan sepatunya?", ["Ia merasa senang karena telah berbagi", "Sepatunya sudah hilang", "Jojo membelikan sepatu baru", "Hujan tidak mengenai siapa pun"], "Kebahagiaan menolong lebih besar daripada rasa sayang pada sepatu."),
    ]),
    bacaan("s2-puisipohon", S_, "Puisi: Pohon di Halaman",
"""Engkau berdiri sejak ayahku kecil,
tanganmu terbuka menadah matahari.
Di bawahmu kami berlindung,
tanpa pernah kau minta terima kasih.

Kemarin angin mencuri daunmu,
kau tidak marah, tidak mengadu.
Pelan-pelan tunas muda datang,
seperti janji yang ditepati.""", [
        p("L", "Siapa yang disapa dengan kata \"engkau\" dalam puisi?", ["Pohon", "Ayah", "Angin", "Matahari"], "Judul dan isi puisi berbicara kepada pohon."),
        p("L", "Apa yang dicuri angin?", ["Daun", "Buah", "Bunga", "Akar"], "Bait kedua, baris pertama."),
        p("H", "Kata \"tanganmu\" dalam puisi merujuk pada ....", ["dahan atau ranting pohon", "tangan ayah", "akar pohon", "sayap burung"], "Dahan yang terentang diibaratkan tangan."),
        p("H", "Sifat pohon yang ditonjolkan penyair adalah ....", ["tulus dan tabah", "pemarah dan pelit", "lemah dan putus asa", "sombong dan suka dipuji"], "Pohon melindungi tanpa minta balasan dan tumbuh lagi."),
        p("H", "Baris \"seperti janji yang ditepati\" menggunakan majas ....", ["perumpamaan", "personifikasi tanpa kata pembanding", "sindiran", "hiperbola"], "Kata \"seperti\" menandai perumpamaan."),
    ]),
    bacaan("s2-jam", S_, "Jam Tangan Kakek",
"""Jam tangan Kakek sudah lama mati. Kacanya tergores, talinya retak. "Buang saja, Kek," kata Lila. "Nanti aku belikan yang menyala-nyala kalau sudah besar."

Kakek tidak menjawab. Ia mengusap jam itu dengan ujung sarungnya. "Jarumnya berhenti di pukul lima," katanya. "Jam segitu dulu nenekmu selalu menyeduh teh."

Lila memandang jarum yang diam itu lama sekali. Keesokan sorenya, tepat pukul lima, ia datang ke beranda membawa dua gelas teh yang terlalu manis. Kakek meminumnya sampai habis.""", [
        p("L", "Jarum jam Kakek berhenti pada pukul berapa?", ["Lima", "Tiga", "Tujuh", "Dua belas"], "Disebut oleh Kakek."),
        p("L", "Apa yang dibawa Lila keesokan sorenya?", ["Dua gelas teh", "Jam baru", "Tali jam", "Sarung baru"], "Paragraf ketiga."),
        p("H", "Mengapa Kakek tidak mau membuang jam itu?", ["Jam itu menyimpan kenangan tentang Nenek", "Jam itu sangat mahal dan masih berjalan", "Kakek tidak tahu jam itu rusak", "Lila memintanya disimpan"], "Jam mengingatkan pada kebiasaan Nenek."),
        p("H", "Mengapa Lila membawa teh tepat pukul lima?", ["Ia memahami kerinduan Kakek dan ingin menemaninya", "Ia ingin memperbaiki jam dengan teh", "Ia sedang berjualan teh", "Ia disuruh Ibu membuang jam"], "Lila meniru kebiasaan Nenek sebagai bentuk perhatian."),
        p("H", "Kakek menghabiskan teh yang terlalu manis. Hal itu menunjukkan ....", ["Kakek sangat menghargai perhatian Lila", "Kakek tidak dapat merasakan apa pun", "Kakek sedang terburu-buru pergi", "Kakek ingin Lila tidak datang lagi"], "Kakek menghargai niat cucunya lebih daripada rasa tehnya."),
    ]),
    bacaan("s2-drama", S_, "Drama Pendek: Buku yang Robek",
"""(Perpustakaan sekolah. Gita memegang buku dengan satu halaman terlepas.)

GITA : (berbisik) Halamannya lepas. Kalau aku taruh saja di rak, tidak ada yang tahu.
WAWAN : Nanti peminjam berikutnya tidak bisa membaca ceritanya sampai selesai.
GITA : Aku takut dimarahi Bu Ratih.
WAWAN : Aku temani. Kita bilang apa adanya.
BU RATIH : (menerima buku, tersenyum) Terima kasih sudah jujur. Ayo, kita perbaiki bersama.""", [
        p("L", "Di mana latar drama tersebut?", ["Perpustakaan sekolah", "Kantin", "Lapangan", "Rumah Gita"], "Keterangan awal."),
        p("L", "Siapa yang menawarkan diri menemani Gita?", ["Wawan", "Bu Ratih", "Pustakawan lain", "Ibu Gita"], "Wawan berkata, \"Aku temani.\""),
        p("H", "Konflik yang dialami Gita adalah ....", ["ingin menyembunyikan kerusakan atau mengakuinya", "memilih buku cerita atau buku pelajaran", "bertengkar memperebutkan buku", "tersesat di perpustakaan"], "Gita takut dimarahi sehingga ingin diam saja."),
        p("H", "Sikap Wawan menunjukkan bahwa ia ....", ["peduli pada orang lain dan berani jujur", "suka mengadukan teman", "tidak peduli pada buku", "ingin Gita dihukum"], "Ia memikirkan peminjam berikutnya dan menemani Gita."),
        p("H", "Amanat drama tersebut adalah ....", ["Berkata jujur dapat membuka jalan untuk memperbaiki kesalahan.", "Kesalahan sebaiknya disembunyikan.", "Buku robek tidak perlu diperbaiki.", "Meminjam buku itu berbahaya."], "Bu Ratih menghargai kejujuran dan mengajak memperbaiki."),
    ]),
    bacaan("s2-pantun", S_, "Pantun Sehari-hari",
"""Burung dara terbang rendah,
hinggap sebentar di dahan nangka.
Kalau hidup suka bersedekah,
hati pun lapang, banyak yang suka.

Beli kue berisi kelapa,
dibawa adik ke rumah paman.
Jangan malu bila bertanya,
agar tak sesat dalam pelajaran.""", [
        p("L", "Isi pantun pertama terdapat pada baris ....", ["ketiga dan keempat", "pertama dan kedua", "pertama dan ketiga", "kedua dan keempat"], "Dua baris terakhir adalah isi."),
        p("L", "Pantun kedua menasihati kita agar ....", ["tidak malu bertanya", "rajin membeli kue", "sering berkunjung ke rumah paman", "menanam kelapa"], "Baris ketiga dan keempat."),
        p("H", "Pantun pertama termasuk pantun ....", ["nasihat", "jenaka", "teka-teki", "duka"], "Isinya menganjurkan bersedekah."),
        p("H", "Contoh sikap yang sesuai dengan pantun kedua adalah ....", ["Bayu mengangkat tangan untuk bertanya tentang materi yang belum ia pahami.", "Bayu diam walaupun tidak mengerti.", "Bayu menyalin jawaban temannya.", "Bayu pulang sebelum pelajaran selesai."], "Bertanya membantu memahami pelajaran."),
        t("H", "Tentukan benar atau salah.", [("Setiap bait pantun tersebut terdiri atas empat baris.", True), ("Baris pertama dan kedua berisi nasihat utama.", False), ("Pantun pertama berima a-b-a-b.", True)], "Dua baris pertama adalah sampiran. Rendah–bersedekah dan nangka–suka."),
    ]),
    bacaan("s2-pakmin", S_, "Becak Pak Min",
"""Pak Min sudah tua, tetapi becaknya selalu paling bersih di pangkalan. Suatu siang, seorang penumpang turun tergesa-gesa dan meninggalkan dompet cokelat di jok.

Pak Min menimbang dompet itu. Tebal sekali. Ia teringat atap rumahnya yang bocor dan cucunya yang belum membayar buku. Lama ia duduk di bawah pohon asam. Kemudian ia mengayuh becaknya kembali, menanyai orang di sepanjang jalan, sampai menemukan rumah pemiliknya menjelang magrib.

"Kenapa tidak dibawa pulang saja, Pak?" tanya pemilik dompet. Pak Min menyeka peluh. "Supaya malam ini saya bisa tidur, Nak.\"""", [
        p("L", "Apa yang tertinggal di jok becak Pak Min?", ["Dompet cokelat", "Tas sekolah", "Payung", "Telepon genggam"], "Paragraf pertama."),
        p("L", "Kapan Pak Min menemukan rumah pemilik dompet?", ["Menjelang magrib", "Pagi-pagi sekali", "Tengah malam", "Keesokan harinya"], "Paragraf kedua."),
        p("H", "Mengapa Pak Min lama duduk di bawah pohon asam?", ["Ia bergulat antara kebutuhan keluarga dan kejujuran", "Ia sedang menunggu hujan reda", "Ia lupa jalan pulang", "Ia menghitung uang untuk dibagi penumpang lain"], "Ia teringat atap bocor dan buku cucunya."),
        p("H", "Maksud ucapan \"Supaya malam ini saya bisa tidur\" adalah ....", ["hatinya tidak akan tenang jika mengambil yang bukan miliknya", "rumahnya tidak memiliki tempat tidur", "ia harus bekerja sepanjang malam", "ia ingin menginap di rumah pemilik dompet"], "Kejujuran membuat hatinya tenang."),
        m("H", "Pilih SEMUA sifat Pak Min yang tampak dalam cerita.", ["Jujur", "Gigih"], ["Tamak", "Pemalas"], "Ia mengembalikan dompet dengan usaha keras."),
    ]),
    bacaan("s2-bukit", S_, "Dua Bukit yang Berhadapan",
"""Dahulu, kata orang di Dusun Awan, ada dua saudara bernama Tala dan Wira. Ayah mereka meninggalkan satu mata air dengan pesan agar dirawat bersama.

Musim kemarau datang. Tala membendung air ke kebunnya pada malam hari. Wira membalas dengan membendungnya lebih tinggi. Keduanya terus menumpuk tanah dan batu sampai tidak lagi dapat saling melihat. Air pun berhenti mengalir ke mana-mana.

Ketika kebun mereka sama-sama mati, mereka baru menurunkan cangkul. Namun, tumpukan itu sudah terlalu tinggi untuk diratakan. Sampai sekarang dua bukit itu masih berdiri, dan orang tua di dusun menunjuknya setiap kali anak-anak bertengkar.""", [
        p("L", "Apa yang ditinggalkan ayah kepada kedua saudara itu?", ["Satu mata air", "Dua kebun emas", "Sebuah rumah batu", "Dua ekor kerbau"], "Paragraf pertama."),
        p("L", "Siapa yang pertama kali membendung air?", ["Tala", "Wira", "Ayah mereka", "Warga dusun"], "Paragraf kedua."),
        p("H", "Cerita tersebut termasuk legenda karena ....", ["menceritakan asal mula suatu tempat", "tokohnya hewan yang dapat berbicara", "berbentuk percakapan di panggung", "berisi petunjuk membuat bendungan"], "Cerita menjelaskan asal dua bukit."),
        p("H", "Akibat utama dari sikap saling membalas kedua saudara adalah ....", ["keduanya sama-sama rugi karena kebun mati", "kebun Tala menjadi paling subur", "Wira memiliki semua air", "dusun kebanjiran setiap hari"], "Air berhenti mengalir ke mana pun."),
        p("H", "Mengapa orang tua menunjuk bukit itu saat anak-anak bertengkar?", ["Untuk mengingatkan bahwa permusuhan dapat merugikan semua pihak", "Untuk menyuruh anak-anak mendaki", "Untuk menunjukkan tempat bermain yang baru", "Untuk mengajari cara mencangkul"], "Bukit menjadi pengingat akibat pertengkaran."),
    ]),
]

BACAAN = INFORMASI + SASTRA

LEPAS = [
    p("L", "Penulisan kata baku yang tepat adalah ....", ["risiko", "resiko", "risico", "resico"], "Bentuk baku menurut KBBI adalah risiko."),
    p("L", "Sinonim kata \"cermat\" adalah ....", ["teliti", "ceroboh", "lambat", "ramai"], "Cermat berarti teliti."),
    p("L", "Antonim kata \"ramai\" adalah ....", ["sepi", "padat", "riuh", "meriah"], "Lawan kata ramai adalah sepi."),
    p("L", "Awalan me- yang tepat untuk kata \"sapu\" menghasilkan kata ....", ["menyapu", "mensapu", "mesapu", "mengsapu"], "Huruf s luluh menjadi ny."),
    p("L", "Tanda baca yang tepat untuk mengakhiri kalimat \"Wah, indah sekali pemandangannya\" adalah ....", ["tanda seru (!)", "tanda tanya (?)", "tanda koma (,)", "tanda titik dua (:)"], "Ungkapan kekaguman diakhiri tanda seru."),
    p("L", "Kata ganti yang tepat: \"Rudi dan aku piket hari ini. ... akan datang lebih pagi.\"", ["Kami", "Mereka", "Dia", "Kalian"], "Rudi dan aku (tanpa lawan bicara) diganti kami."),
    p("L", "Kalimat perintah yang santun adalah ....", ["Tolong tutup pintunya, ya.", "Tutup pintu itu!", "Pintunya terbuka.", "Siapa yang membuka pintu?"], "Kata tolong membuat perintah terdengar santun."),
    p("L", "Kata bilangan tingkat ditulis dengan benar pada ....", ["juara ke-2", "juara ke 2", "juara ke2", "juara Ke- 2"], "Bilangan tingkat dengan angka memakai tanda hubung: ke-2."),
    p("L", "Kata tanya yang tepat: \"... jumlah anggota kelompokmu?\"", ["Berapa", "Siapa", "Mengapa", "Kapan"], "Berapa menanyakan jumlah."),
    p("H", "Kalimat yang paling efektif adalah ....", ["Kami akan berangkat pukul tujuh.", "Kami semua akan berangkat pada jam pukul tujuh.", "Kami akan pergi berangkat pukul tujuh.", "Kami akan berangkat pukul tujuh pagi hari."], "Tidak ada kata yang berlebihan."),
    p("H", "Penulisan judul karangan yang tepat adalah ....", ["Petualangan di Kebun Kakek", "Petualangan Di Kebun Kakek", "petualangan di Kebun kakek", "Petualangan di kebun kakek"], "Huruf awal setiap kata kapital, kecuali kata depan seperti di."),
    p("H", "Penulisan kalimat langsung yang tepat adalah ....", ["Ibu berkata, \"Cucilah tanganmu dulu.\"", "Ibu berkata \"cucilah tanganmu dulu\".", "Ibu berkata, cucilah \"tanganmu dulu.\"", "\"Ibu berkata, cucilah tanganmu dulu.\""], "Koma sebelum petikan, huruf awal petikan kapital, titik di dalam tanda petik."),
    p("H", "Susunlah kalimat berikut menjadi paragraf yang padu.\n(1) Akibatnya, selokan tersumbat.\n(2) Banyak warga membuang sampah ke selokan.\n(3) Ketika hujan turun, air pun meluap ke jalan.\n(4) Oleh karena itu, warga kini bergotong royong membersihkannya.\nUrutan yang tepat adalah ....", ["(2) - (1) - (3) - (4)", "(1) - (2) - (3) - (4)", "(4) - (3) - (2) - (1)", "(2) - (4) - (1) - (3)"], "Sebab, akibat, peristiwa lanjutan, lalu tindakan."),
    p("H", "Kalimat utama paragraf berikut adalah ....\n(1) Ada yang berlari mengelilingi lapangan. (2) Ada yang bermain bola. (3) Ada pula yang berlatih senam. (4) Lapangan desa ramai oleh kegiatan olahraga setiap Minggu pagi.", ["kalimat (4)", "kalimat (1)", "kalimat (2)", "kalimat (3)"], "Kalimat (4) memuat gagasan umum; letaknya di akhir paragraf."),
    p("H", "\"Ringan sama dijinjing, berat sama dipikul.\" Peristiwa yang sesuai adalah ....", ["Warga bersama-sama memperbaiki jembatan yang rusak.", "Dodi memperbaiki jembatan sendirian.", "Warga hanya menonton jembatan yang rusak.", "Sinta membeli tas yang ringan."], "Peribahasa itu berarti gotong royong."),
    p("H", "\"Sedikit demi sedikit, lama-lama menjadi bukit\" paling tepat ditujukan kepada ....", ["Nita yang menabung seribu rupiah setiap hari sampai cukup membeli buku.", "Tono yang menghabiskan seluruh uang sakunya.", "Rina yang meminjam uang temannya.", "Bowo yang mendaki bukit sekali saja."], "Usaha kecil yang rutin menghasilkan sesuatu yang besar."),
    p("H", "Makna kata \"buah\" pada kalimat \"Prestasi itu adalah buah kerja kerasnya\" adalah ....", ["hasil", "bagian pohon yang dapat dimakan", "kata bantu bilangan", "masalah"], "Buah dalam kiasan berarti hasil."),
    p("H", "Ungkapan yang tepat: \"Pak Hasan dikenal ... karena suka membantu siapa saja.\"", ["ringan tangan", "panjang tangan", "besar mulut", "tebal telinga"], "Ringan tangan berarti suka menolong."),
    p("H", "\"Adik tidak masuk sekolah ... badannya demam.\" Kata penghubung yang tepat adalah ....", ["karena", "tetapi", "walaupun", "sedangkan"], "Demam adalah sebab."),
    p("H", "Surat izin tidak masuk sekolah yang paling lengkap memuat ....", ["tanggal, penerima, nama murid, alasan, dan tanda tangan orang tua", "nama murid saja", "alasan dan gambar", "salam penutup saja"], "Unsur itu diperlukan agar maksud surat jelas."),
    p("H", "Kalimat yang berisi pendapat adalah ....", ["Menurutku, taman kota sebaiknya diberi lebih banyak bangku.", "Taman kota dibuka pukul 06.00.", "Di taman kota ada sepuluh bangku.", "Taman kota terletak di Jalan Merdeka."], "Kata \"menurutku\" dan \"sebaiknya\" menandai pendapat."),
    p("H", "Pertanyaan yang tepat untuk mewawancarai pustakawan tentang minat baca murid adalah ....", ["Buku jenis apa yang paling sering dipinjam murid?", "Apa makanan kesukaan Ibu?", "Berapa harga sepatu Ibu?", "Apakah Ibu suka hujan?"], "Pertanyaan harus berhubungan dengan topik."),
    p("H", "Petunjuk yang paling jelas untuk membuat air jeruk adalah ....", ["Belah jeruk, peras airnya ke gelas, tambahkan air dan gula, lalu aduk.", "Buat saja air jeruk seperti biasa.", "Jeruk itu rasanya segar sekali.", "Aduk dulu, baru cari gelas dan jeruknya nanti."], "Petunjuk yang baik berurutan dan jelas."),
    p("H", "Tanggapan yang santun saat teman selesai bercerita di depan kelas adalah ....", ["Ceritamu seru. Akan lebih jelas kalau suaramu sedikit dikeraskan.", "Membosankan, cepat duduk!", "Aku tidak mendengarkan sama sekali.", "Ceritaku jauh lebih hebat daripada ceritamu."], "Tanggapan baik memuji dan memberi saran."),
    m("H", "Pilih SEMUA kalimat yang menggunakan kata depan dengan tepat.", ["Kucing itu tidur di bawah meja.", "Kami pergi ke museum.", "Surat ini dari Nenek."], ["Sepatunya diletakkan di rak, lalu disemir diluar.", "Ayah berangkat kekantor."], "Kata depan di, ke, dari ditulis terpisah dari kata tempat."),
    m("H", "Pilih SEMUA kata yang berawalan ter- dengan makna \"tidak sengaja\".", ["terinjak", "terbawa"], ["tertinggi", "terpandai"], "Tertinggi dan terpandai bermakna paling."),
    m("H", "Pilih SEMUA kalimat yang merupakan kalimat tanya yang ditulis dengan benar.", ["Kapan kamu tiba?", "Di mana rumahmu?"], ["Siapa namamu.", "Mengapa dimana kamu."], "Kalimat tanya diakhiri tanda tanya."),
    t("H", "Tentukan benar atau salah pasangan sinonim berikut.", [("pandai – pintar", True), ("luas – lebar", True), ("jujur – dusta", False)], "Jujur dan dusta berlawanan makna."),
    t("H", "Tentukan benar atau salah penulisan berikut (pilih Benar bila sudah tepat).", [("Kami tinggal di Jalan Melati.", True), ("Dia lahir pada hari Senin.", True), ("saya suka membaca buku.", False)], "Awal kalimat harus huruf kapital."),
    p("H", "\"Perpustakaan sekolah kini buka sampai sore. ... , murid dapat membaca setelah jam pelajaran.\" Kata penghubung yang tepat adalah ....", ["Dengan demikian", "Namun", "Sebaliknya", "Padahal"], "Kalimat kedua adalah akibat dari kalimat pertama."),
    # soal mudah tambahan
    p("L", 'Sinonim kata "mahir" adalah ....', ['terampil', 'canggung', 'lambat', 'ragu'], 'Mahir berarti cakap atau terampil.'),
    p("L", 'Antonim kata "tebal" adalah ....', ['tipis', 'besar', 'berat', 'padat'], 'Lawan kata tebal adalah tipis.'),
    p("L", 'Tanda baca yang tepat untuk mengakhiri kalimat "Siapa nama wali kelasmu" adalah ....', ['tanda tanya (?)', 'tanda titik (.)', 'tanda seru (!)', 'tanda koma (,)'], 'Kalimat tanya diakhiri tanda tanya.'),
    p("L", 'Penulisan nama hari dan bulan yang tepat adalah ....', ['Lomba diadakan hari Senin pada bulan Mei.', 'Lomba diadakan hari senin pada bulan Mei.', 'Lomba diadakan hari Senin pada bulan mei.', 'Lomba diadakan Hari senin pada Bulan mei.'], 'Nama hari dan bulan diawali huruf kapital.'),
    p("L", 'Ucapan yang paling tepat saat menerima hadiah dari teman adalah ....', ['Terima kasih atas hadiahnya.', 'Maaf, aku datang terlambat.', 'Permisi, aku mau lewat.', 'Sampai jumpa besok.'], 'Terima kasih disampaikan saat menerima sesuatu.'),
    p("L", 'Kata depan "ke" ditulis dengan benar pada kalimat ....', ['Ayah berangkat ke kantor.', 'Ayah berangkat kekantor.', 'Ayah berangkat ke-kantor.', 'Ayah berangkat Ke kantor.'], 'Kata depan ke ditulis terpisah dari kata tempat.'),
    p("L", 'Kata dasar "tulis" diberi awalan me- menjadi ....', ['menulis', 'mentulis', 'metulis', 'meulis'], 'Huruf t luluh menjadi n.'),
]
