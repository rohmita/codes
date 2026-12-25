"""Seri 4: Bahasa Indonesia. 16 bacaan pendek berbahasa sederhana dan soal kebahasaan."""
from alat import p, m, t, bacaan
import gambar as G
from poster import poster

I_, S_ = "Teks Informasi", "Teks Sastra"

INFORMASI = [
    bacaan("s4-kucing", I_, "Kumis Kucing",
"""Kucing memiliki kumis di dekat hidungnya. Kumis itu bukan sekadar hiasan. Kumis membantu kucing merasakan benda di sekitarnya.

Saat gelap, kucing memakai kumisnya untuk mengetahui apakah sebuah celah cukup lebar untuk dilewati. Karena itu, kumis kucing tidak boleh digunting.""", [
        p("L", "Di mana letak kumis kucing?", ["Di dekat hidung", "Di ujung ekor", "Di telapak kaki", "Di punggung"], "Kalimat pertama."),
        p("L", "Apa yang tidak boleh dilakukan pada kumis kucing?", ["Mengguntingnya", "Melihatnya", "Menghitungnya", "Menggambarnya"], "Kalimat terakhir."),
        p("H", "Mengapa kumis berguna saat gelap?", ["Membantu kucing merasakan lebar celah", "Membuat kucing bercahaya", "Menghangatkan badan", "Menangkap air"], "Paragraf kedua."),
        p("H", "Pokok pikiran teks tersebut adalah ....", ["kegunaan kumis kucing", "warna bulu kucing", "makanan kucing", "cara memandikan kucing"], "Seluruh teks membahas kumis."),
        t("H", "Tentukan benar atau salah.", [("Kumis hanya hiasan.", False), ("Kumis membantu kucing merasakan benda.", True), ("Kumis kucing sebaiknya tidak digunting.", True)], "Sesuai teks."),
    ]),
    bacaan("s4-sarapan", I_, "Sarapan Sebelum Sekolah",
"""Sarapan memberi tenaga untuk memulai hari. Anak yang sarapan biasanya lebih mudah memperhatikan pelajaran.

Sarapan tidak harus mahal. Nasi dengan telur dan sayur sudah cukup baik. Jangan lupa minum air putih.""", [
        p("L", "Apa manfaat sarapan?", ["Memberi tenaga", "Membuat mengantuk", "Menghabiskan uang", "Membuat haus"], "Kalimat pertama."),
        p("L", "Minuman yang disebut dalam teks adalah ....", ["air putih", "teh manis", "kopi", "soda"], "Kalimat terakhir."),
        p("H", "Anak yang tidak sarapan kemungkinan akan ....", ["sulit memperhatikan pelajaran", "lebih mudah belajar", "cepat tinggi", "tidak pernah lapar"], "Kebalikan dari paragraf pertama."),
        p("H", "Contoh sarapan yang sesuai dengan teks adalah ....", ["nasi, telur, dan sayur", "permen dan soda", "kerupuk saja", "es krim"], "Paragraf kedua."),
        p("H", "Tujuan teks tersebut adalah ....", ["mengajak pembaca membiasakan sarapan", "menjual nasi", "melarang minum air", "menceritakan liburan"], "Teks menjelaskan pentingnya sarapan."),
    ]),
    bacaan("s4-pepaya", I_, "Menanam Pepaya",
"""Pepaya mudah ditanam di halaman. Ambil biji dari buah yang matang, lalu jemur sebentar. Tanam biji di tanah yang gembur.

Siram setiap pagi, tetapi jangan sampai tergenang. Setelah beberapa bulan, pohon pepaya mulai berbuah.""", [
        p("L", "Biji diambil dari buah yang ....", ["matang", "busuk", "sangat kecil", "mentah"], "Paragraf pertama."),
        p("L", "Kapan pepaya disiram?", ["Setiap pagi", "Sebulan sekali", "Tengah malam", "Tidak perlu"], "Paragraf kedua."),
        p("H", "Langkah setelah biji diambil adalah ....", ["menjemur biji", "memetik buah", "menyiram pohon", "menebang batang"], "Urutan paragraf pertama."),
        p("H", "Mengapa tanah tidak boleh tergenang saat disiram?", ["Air berlebihan dapat merusak tanaman", "Air akan habis selamanya", "Biji akan berubah warna menjadi emas", "Pepaya tidak butuh air"], "Akar bisa busuk."),
        m("H", "Pilih SEMUA yang dilakukan saat menanam pepaya menurut teks.", ["Menjemur biji", "Menanam di tanah gembur", "Menyiram setiap pagi"], ["Merebus biji", "Menanam di atas batu"], "Sesuai teks."),
    ]),
    bacaan("s4-helm", I_, "Poster Aman Bersepeda",
"""Di depan sekolah dipasang poster berikut.""", [
        p("L", "Apa yang harus dipakai saat bersepeda?", ["Helm", "Sandal licin", "Topi ulang tahun", "Selimut"], "Butir pertama."),
        p("L", "Di sebelah mana kita harus bersepeda?", ["Kiri jalan", "Kanan jalan", "Tengah jalan", "Di rel kereta"], "Butir kedua."),
        p("H", "Tujuan poster tersebut adalah ....", ["mengajak bersepeda dengan aman", "menjual sepeda", "melarang pergi sekolah", "mengadakan lomba lari"], "Judul dan isi."),
        p("H", "Perilaku yang melanggar poster adalah ....", ["bersepeda sambil bermain ponsel", "memakai helm", "menyeberang hati-hati", "berada di kiri jalan"], "Butir ketiga."),
        p("H", "Mengapa rem perlu diperiksa sebelum berangkat?", ["Agar sepeda dapat berhenti dengan aman", "Agar sepeda berbunyi merdu", "Agar ban berwarna", "Agar cepat sampai tanpa berhenti"], "Rem untuk berhenti."),
    ], img=poster("AMAN BERSEPEDA", ["1. Pakai helm.", "2. Bersepeda di kiri jalan.", "3. Jangan bermain ponsel.", "4. Periksa rem sebelum berangkat."], "Selamat sampai tujuan")),
    bacaan("s4-kantin", I_, "Penjualan Kantin",
"""Ibu kantin mencatat minuman yang terjual pada hari Senin. Hari itu cuaca sangat panas. Hasilnya dapat dilihat pada diagram berikut.""", [
        p("L", "Minuman yang paling banyak terjual adalah ....", ["es teh", "air putih", "susu", "teh hangat"], "Batang tertinggi."),
        p("L", "Banyak susu yang terjual adalah ....", ["15", "20", "40", "10"], "Lihat batang susu."),
        p("H", "Jumlah es teh dan air putih yang terjual adalah ....", ["70", "40", "30", "85"], "40 + 30.", hit=70),
        p("H", "Teh hangat paling sedikit terjual kemungkinan karena ....", ["cuaca sedang panas", "kantin tutup", "teh hangat gratis", "tidak ada gelas sama sekali"], "Cuaca disebut di teks."),
        t("H", "Tentukan benar atau salah.", [("Air putih lebih laku daripada susu.", True), ("Teh hangat terjual 5.", True), ("Susu lebih laku daripada es teh.", False)], "Sesuai diagram."),
    ], img=G.batang(["Es teh", "Air putih", "Susu", "Teh hangat"], [40, 30, 15, 5], 45, 5, "Terjual")),
    bacaan("s4-piket", I_, "Jadwal Piket Kelas",
"""Kelas V membuat jadwal piket agar kelas selalu bersih. Setiap anak datang lebih pagi pada hari tugasnya.""", [
        p("L", "Siapa yang piket pada hari Selasa?", ["Dewi dan Eko", "Ali dan Bela", "Fira dan Gani", "Hana dan Iwan"], "Baris Selasa."),
        p("L", "Pada hari apa Ali bertugas?", ["Senin", "Selasa", "Rabu", "Kamis"], "Baris pertama."),
        p("H", "Tugas menyiram tanaman dilakukan pada hari ....", ["Rabu", "Senin", "Selasa", "Kamis"], "Baris Rabu."),
        p("H", "Jika Gani sakit pada hari tugasnya, teman yang bertugas bersamanya adalah ....", ["Fira", "Hana", "Eko", "Bela"], "Gani satu baris dengan Fira."),
        p("H", "Manfaat jadwal piket adalah ....", ["pekerjaan dibagi sehingga kelas tetap bersih", "hanya satu anak yang bekerja", "kelas tidak perlu disapu", "anak boleh datang terlambat"], "Kalimat pertama."),
    ], tabel=[["Hari", "Petugas", "Tugas"], ["Senin", "Ali, Bela", "Menyapu"], ["Selasa", "Dewi, Eko", "Membersihkan papan tulis"], ["Rabu", "Fira, Gani", "Menyiram tanaman"], ["Kamis", "Hana, Iwan", "Merapikan rak buku"]]),
    bacaan("s4-perpus", I_, "Kartu Perpustakaan",
"""Untuk meminjam buku di perpustakaan sekolah, murid perlu kartu anggota. Setiap murid boleh meminjam paling banyak dua buku selama satu minggu.

Buku harus dijaga agar tidak basah atau sobek. Jika belum selesai dibaca, pinjaman dapat diperpanjang dengan melapor kepada petugas.""", [
        p("L", "Berapa lama buku boleh dipinjam?", ["Satu minggu", "Satu hari", "Satu bulan", "Satu tahun"], "Paragraf pertama."),
        p("L", "Apa yang diperlukan untuk meminjam buku?", ["Kartu anggota", "Uang", "Surat dokter", "Seragam olahraga"], "Paragraf pertama."),
        p("H", "Nia meminjam buku hari Senin. Buku itu paling lambat dikembalikan ....", ["hari Senin minggu depan", "besok", "satu bulan lagi", "tahun depan"], "Lama pinjam satu minggu."),
        p("H", "Jika belum selesai membaca, yang harus dilakukan adalah ....", ["melapor kepada petugas untuk memperpanjang", "menyimpan buku diam-diam", "menyobek halaman yang belum dibaca", "memberikan buku kepada teman"], "Paragraf kedua."),
        p("H", "Sikap yang sesuai dengan teks adalah ....", ["membungkus buku agar tidak basah", "mencoret buku", "melipat sampul", "meminjam tiga buku sekaligus"], "Buku harus dijaga."),
    ]),
    bacaan("s4-hujan", I_, "Menampung Air Hujan",
"""Di musim hujan, keluarga Pak Darto menampung air dari atap rumah ke dalam drum. Air itu dipakai untuk menyiram tanaman dan mencuci sepeda.

Drum selalu ditutup. Dengan begitu, nyamuk tidak dapat bertelur di dalamnya.""", [
        p("L", "Dari mana air hujan ditampung?", ["Dari atap rumah", "Dari sungai", "Dari laut", "Dari sumur"], "Kalimat pertama."),
        p("L", "Air tampungan dipakai untuk ....", ["menyiram tanaman", "diminum langsung", "mengisi akuarium laut", "memasak kue"], "Paragraf pertama."),
        p("H", "Mengapa drum ditutup?", ["Agar nyamuk tidak bertelur", "Agar air menjadi panas", "Agar hujan berhenti", "Agar drum ringan"], "Paragraf kedua."),
        p("H", "Manfaat tindakan keluarga Pak Darto adalah ....", ["menghemat air bersih", "menambah sampah", "membuat banjir", "mengotori atap"], "Air hujan menggantikan air bersih."),
        p("H", "Judul lain yang cocok untuk teks tersebut adalah ....", ["Air Hujan yang Berguna", "Sepeda Baru", "Bahaya Laut", "Membuat Atap"], "Sesuai isi teks."),
    ]),
]

SASTRA = [
    bacaan("s4-kancil", S_, "Semut Kecil dan Gajah",
"""Gajah sering mengejek Semut karena tubuhnya kecil. "Apa yang bisa kamu lakukan?" tanyanya.

Suatu hari, duri menancap di kaki Gajah. Belalainya terlalu besar untuk mencabutnya. Semut datang dan menarik duri itu bersama teman-temannya. Gajah pun malu. Sejak itu, ia tidak pernah mengejek lagi.""", [
        p("L", "Mengapa Gajah mengejek Semut?", ["Tubuh Semut kecil", "Semut berisik", "Semut mengambil makanannya", "Semut tidur terus"], "Kalimat pertama."),
        p("L", "Apa yang menancap di kaki Gajah?", ["Duri", "Paku emas", "Batu", "Ranting besar"], "Paragraf kedua."),
        p("H", "Mengapa Gajah merasa malu?", ["Ia ditolong oleh yang pernah diejeknya", "Kakinya menjadi kecil", "Semut mengejeknya balik", "Ia kalah lomba lari"], "Semut kecil ternyata berjasa."),
        p("H", "Watak Semut adalah ....", ["suka menolong", "pendendam", "sombong", "pemalas"], "Ia menolong meski pernah diejek."),
        p("H", "Pesan cerita itu adalah ....", ["Jangan meremehkan orang lain.", "Selalu takut pada duri.", "Yang besar pasti menang.", "Jangan punya teman."], "Gajah belajar menghargai."),
    ]),
    bacaan("s4-bekal", S_, "Bekal untuk Berdua",
"""Saat istirahat, Tina melihat Rio duduk diam. Rio lupa membawa bekal. Perutnya berbunyi pelan.

Tina membuka kotak makannya. Isinya hanya dua potong roti. "Satu untukmu," kata Tina. Rio tersenyum lebar. Keesokan harinya, Rio membawa dua buah jeruk. Satu untuk Tina.""", [
        p("L", "Mengapa Rio duduk diam?", ["Ia lupa membawa bekal", "Ia sakit gigi", "Ia dimarahi guru", "Ia kehilangan sepatu"], "Paragraf pertama."),
        p("L", "Apa isi bekal Tina?", ["Dua potong roti", "Nasi goreng", "Dua buah jeruk", "Kue ulang tahun"], "Paragraf kedua."),
        p("H", "Sifat Tina adalah ....", ["suka berbagi", "pelit", "pemarah", "penakut"], "Ia memberikan satu roti."),
        p("H", "Mengapa Rio membawa jeruk untuk Tina?", ["Ingin membalas kebaikan Tina", "Disuruh guru", "Ia tidak suka jeruk", "Ingin menjual jeruk"], "Ia membalas kebaikan."),
        t("H", "Tentukan benar atau salah.", [("Tina memberikan semua rotinya.", False), ("Rio tersenyum senang.", True), ("Cerita berlangsung saat istirahat.", True)], "Tina memberi satu potong."),
    ]),
    bacaan("s4-puisi", S_, "Puisi: Guruku",
"""Guruku

Pagi-pagi engkau datang
dengan senyum yang terang.
Kau ajari aku membaca,
membuka jendela dunia.

Saat aku belum mengerti,
kau sabar mengulang lagi.
Terima kasih, guruku,
jasamu selalu di hatiku.""", [
        p("L", "Kapan guru datang dalam puisi?", ["Pagi-pagi", "Malam hari", "Sore hari", "Tengah hari"], "Baris pertama."),
        p("L", "Apa yang diajarkan guru?", ["Membaca", "Berenang", "Memasak", "Menjahit"], "Baris ketiga."),
        p("H", "Sifat guru dalam puisi adalah ....", ["sabar", "pemarah", "pelupa", "acuh"], "\"Kau sabar mengulang lagi.\""),
        p("H", "Perasaan penyair kepada gurunya adalah ....", ["berterima kasih", "kesal", "takut", "iri"], "Bait kedua."),
        p("H", "Maksud \"membuka jendela dunia\" adalah ....", ["membaca membuat kita tahu banyak hal", "membuka jendela kelas", "membersihkan kaca", "pergi keliling rumah"], "Membaca menambah pengetahuan."),
    ]),
    bacaan("s4-layang", S_, "Sepatu Baru Nino",
"""Nino sangat senang dengan sepatu putih barunya. Ia tidak mau sepatunya kotor.

Saat pulang, ia melihat anak kucing terjebak di parit berlumpur. Nino diam sebentar, memandang sepatunya, lalu turun ke parit. Anak kucing itu selamat. Sepatunya cokelat penuh lumpur, tetapi Nino tetap tersenyum.""", [
        p("L", "Apa warna sepatu baru Nino?", ["Putih", "Hitam", "Merah", "Cokelat"], "Kalimat pertama."),
        p("L", "Di mana anak kucing terjebak?", ["Di parit berlumpur", "Di atas pohon", "Di dalam lemari", "Di atap"], "Paragraf kedua."),
        p("H", "Mengapa Nino diam sebentar sebelum turun?", ["Ia memikirkan sepatunya yang akan kotor", "Ia takut pada semua hewan", "Ia lupa jalan pulang", "Ia ingin tidur"], "Ia memandang sepatunya."),
        p("H", "Mengapa Nino tetap tersenyum?", ["Ia senang anak kucing selamat", "Sepatunya makin bersih", "Ia mendapat uang", "Kucing memberinya sepatu"], "Menolong membuatnya bahagia."),
        p("H", "Watak Nino adalah ....", ["penyayang", "egois", "pemalas", "sombong"], "Ia menolong hewan."),
    ]),
    bacaan("s4-drama", S_, "Drama Pendek: Pensil Hilang",
"""(Di dalam kelas. Sari mencari sesuatu di kolong meja.)

Sari: Pensilku hilang! Kamu yang ambil, ya, Bayu?
Bayu: Bukan. Aku memakai pensilku sendiri.
Lani: Sari, coba lihat di telingamu.
Sari: (meraba telinga) Ya ampun! Ternyata terselip di sini.
Sari: Maaf, Bayu. Aku sudah menuduhmu.
Bayu: (tersenyum) Tidak apa-apa. Lain kali cari dulu baik-baik.""", [
        p("L", "Benda apa yang dicari Sari?", ["Pensil", "Buku", "Penghapus", "Tas"], "Ucapan Sari."),
        p("L", "Di mana pensil itu ditemukan?", ["Di telinga Sari", "Di tas Bayu", "Di kolong meja", "Di lemari"], "Ucapan Lani dan Sari."),
        p("H", "Kesalahan Sari adalah ....", ["menuduh tanpa bukti", "meminjam pensil", "membantu teman", "datang terlambat"], "Ia langsung menuduh Bayu."),
        p("H", "Sikap Bayu saat Sari meminta maaf adalah ....", ["memaafkan", "marah besar", "menangis", "pergi"], "Ucapan terakhir."),
        p("H", "Pelajaran dari drama itu adalah ....", ["Periksa dulu sebelum menuduh orang.", "Selalu simpan pensil di telinga.", "Jangan pernah bertanya.", "Teman tidak boleh membantu."], "Sari belajar dari kesalahannya."),
    ]),
    bacaan("s4-pantun", S_, "Pantun Sekolahku",
"""(1)
Jalan pagi ke Pasar Rabu,
membeli sayur dan ikan teri.
Kalau kamu ingin berilmu,
rajin belajar setiap hari.

(2)
Buah manggis di dalam peti,
peti dibawa naik perahu.
Hormati guru sepenuh hati,
karena guru memberi tahu.""", [
        p("L", "Pada pantun pertama, apa yang dibeli di pasar?", ["Sayur dan ikan teri", "Buah manggis", "Perahu", "Buku"], "Baris kedua."),
        p("L", "Buah apa yang disebut pada pantun kedua?", ["Manggis", "Mangga", "Jeruk", "Durian"], "Baris pertama pantun kedua."),
        p("H", "Nasihat pada pantun pertama adalah ....", ["rajin belajar agar berilmu", "rajin ke pasar", "makan ikan setiap hari", "berjalan setiap Rabu"], "Baris ketiga dan keempat."),
        p("H", "Nasihat pada pantun kedua adalah ....", ["hormati guru", "naik perahu", "simpan buah di peti", "jual manggis"], "Baris ketiga."),
        p("H", "Kata yang berima pada pantun kedua adalah ....", ["peti dan hati", "buah dan guru", "dalam dan naik", "manggis dan memberi"], "Akhir baris pertama dan ketiga."),
    ]),
    bacaan("s4-payung", S_, "Kue Nenek",
"""Setiap Minggu, Nenek membuat kue lapis. Aku membantu menuang adonan. Kata Nenek, setiap lapis harus matang dulu sebelum ditambah lapis berikutnya.

Aku ingin cepat selesai, jadi aku menuang dua lapis sekaligus. Kuenya menjadi lembek di tengah. Nenek tidak marah. "Yang baik perlu waktu," katanya.""", [
        p("L", "Kue apa yang dibuat Nenek?", ["Kue lapis", "Kue bolu", "Donat", "Kue kering"], "Kalimat pertama."),
        p("L", "Apa tugas tokoh aku?", ["Menuang adonan", "Menyalakan api", "Menjual kue", "Mencuci piring"], "Kalimat kedua."),
        p("H", "Mengapa kue menjadi lembek?", ["Dua lapis dituang sekaligus", "Nenek lupa gula", "Kue dimakan kucing", "Adonan terlalu sedikit"], "Paragraf kedua."),
        p("H", "Maksud ucapan \"Yang baik perlu waktu\" adalah ....", ["Hasil yang bagus perlu kesabaran.", "Kue harus dimakan lama-lama.", "Jam di dapur rusak.", "Memasak hanya boleh hari Minggu."], "Nasihat agar sabar."),
        p("H", "Sikap Nenek adalah ....", ["sabar dan bijaksana", "pemarah", "tidak peduli", "tergesa-gesa"], "Nenek tidak marah."),
    ]),
    bacaan("s4-kebun", S_, "Si Burung Hantu dan Jam",
"""Burung Hantu kecil selalu tidur larut saat pagi hampir tiba. Akibatnya, ia mengantuk di sekolah hutan dan tidak mendengar pengumuman lomba.

Ketika teman-temannya berlomba, ia baru tahu. "Mengapa tidak ada yang memberi tahu?" tanyanya. "Sudah, tetapi kamu tertidur," jawab Tupai. Sejak itu, Burung Hantu mengatur waktu tidurnya.""", [
        p("L", "Siapa yang menjawab pertanyaan Burung Hantu?", ["Tupai", "Kelinci", "Rusa", "Monyet"], "Paragraf kedua."),
        p("L", "Apa yang terlewat oleh Burung Hantu?", ["Pengumuman lomba", "Hari ulang tahun", "Makan malam", "Musim hujan"], "Paragraf pertama."),
        p("H", "Penyebab Burung Hantu tidak tahu ada lomba adalah ....", ["ia mengantuk dan tertidur", "teman-temannya menyembunyikannya", "ia sedang bepergian", "tidak ada pengumuman"], "Ucapan Tupai."),
        p("H", "Perubahan sikap Burung Hantu adalah ....", ["mulai mengatur waktu tidur", "berhenti sekolah", "memusuhi Tupai", "tidur lebih larut"], "Kalimat terakhir."),
        p("H", "Amanat yang sesuai adalah ....", ["Tidur yang teratur membantu kita mengikuti kegiatan.", "Lomba tidak penting.", "Teman selalu salah.", "Burung hantu tidak boleh sekolah."], "Sesuai isi cerita."),
    ]),
]

BACAAN = INFORMASI + SASTRA

LEPAS = [
    p("L", "Penulisan kata baku yang tepat adalah ....", ["aktif", "aktip", "aktive", "akhtif"], "Bentuk baku: aktif."),
    p("L", "Penulisan kata baku yang tepat adalah ....", ["November", "Nopember", "Nofember", "Novenber"], "Bentuk baku: November."),
    p("L", "Sinonim kata \"lebar\" adalah ....", ["luas", "sempit", "tinggi", "pendek"], "Lebar mirip dengan luas."),
    p("L", "Sinonim kata \"indah\" adalah ....", ["elok", "kusam", "buruk", "jorok"], "Indah sama dengan elok."),
    p("L", "Antonim kata \"rajin\" adalah ....", ["malas", "tekun", "giat", "cermat"], "Lawan rajin adalah malas."),
    p("L", "Antonim kata \"basah\" adalah ....", ["kering", "lembap", "dingin", "licin"], "Lawan basah adalah kering."),
    p("L", "Antonim kata \"datang\" adalah ....", ["pergi", "tiba", "hadir", "masuk"], "Lawan datang adalah pergi."),
    p("L", "Kata dasar dari \"berlari\" adalah ....", ["lari", "berla", "ri", "larian"], "Ber- adalah awalan."),
    p("L", "Kata dasar \"baca\" diberi awalan me- menjadi ....", ["membaca", "mebaca", "menbaca", "mengbaca"], "me- + baca."),
    p("L", "Kata dasar \"masak\" diberi akhiran -an menjadi ....", ["masakan", "memasak", "pemasak", "dimasak"], "Akhiran -an."),
    p("L", "\"Aku suka apel ... jeruk.\" Kata penghubung yang tepat adalah ....", ["dan", "karena", "walaupun", "sehingga"], "Menggabungkan dua hal."),
    p("L", "\"Kamu mau minum teh ... susu?\" Kata yang tepat adalah ....", ["atau", "sebab", "maka", "lalu"], "Menyatakan pilihan."),
    p("L", "Tanda baca di akhir kalimat \"Ibu memasak di dapur\" adalah ....", ["titik (.)", "tanya (?)", "seru (!)", "koma (,)"], "Kalimat berita."),
    p("L", "Penulisan nama yang tepat adalah ....", ["Siti Aminah", "siti aminah", "Siti aminah", "siti Aminah"], "Nama diawali huruf kapital."),
    p("L", "\"Ayah pergi ... kantor.\" Kata depan yang tepat adalah ....", ["ke", "di", "dari pada", "dengan cara"], "Ke menunjukkan tujuan."),
    p("L", "Kata tanya untuk menanyakan orang adalah ....", ["siapa", "di mana", "kapan", "berapa"], "Siapa untuk orang."),
    p("L", "Ucapan saat meminjam barang teman adalah ....", ["Bolehkah aku pinjam penggarismu?", "Ambil saja, ah!", "Penggarismu jelek.", "Selamat tinggal."], "Meminta izin dengan santun."),
    p("L", "Kalimat yang berisi ucapan selamat adalah ....", ["Selamat ulang tahun, Rina!", "Rina, ambil sapu itu!", "Di mana rumah Rina?", "Rina sedang membaca."], "Ucapan selamat."),
    p("H", "\"Adik memakai jas hujan ... tidak basah.\" Kata yang tepat adalah ....", ["agar", "tetapi", "atau", "padahal"], "Menyatakan tujuan."),
    p("H", "\"Budi ingin bermain, ... ia harus mengerjakan PR dulu.\" Kata yang tepat adalah ....", ["tetapi", "karena", "atau", "sehingga"], "Menyatakan pertentangan."),
    p("H", "Susunan kata yang membentuk kalimat tepat adalah ....", ["Kakak menyiram bunga di taman.", "Di bunga menyiram kakak taman.", "Menyiram taman di kakak bunga.", "Bunga kakak taman menyiram di."], "Subjek, predikat, objek, keterangan."),
    p("H", "Urutan yang tepat: (1) Sikat seluruh gigi. (2) Kumur sampai bersih. (3) Oleskan pasta gigi pada sikat. (4) Basahi sikat gigi.", ["4-3-1-2", "1-2-3-4", "3-1-4-2", "2-4-1-3"], "Basahi, beri pasta, sikat, kumur."),
    p("H", "Judul yang cocok untuk paragraf \"Ikan lele mudah dipelihara. Kolamnya boleh kecil. Makanannya pun mudah didapat.\" adalah ....", ["Mudahnya Memelihara Lele", "Laut yang Luas", "Memasak Sayur", "Ikan Hiu"], "Paragraf membahas pemeliharaan lele."),
    p("H", "Kalimat yang berisi pendapat adalah ....", ["Menurutku, es krim cokelat paling enak.", "Es membeku pada suhu dingin.", "Satu jam ada 60 menit.", "Ayam berkembang biak dengan bertelur."], "Ditandai kata menurutku."),
    p("H", "\"Kelas menjadi sangat ramai seperti pasar.\" Maksud kalimat itu adalah ....", ["kelas sangat gaduh", "kelas menjual sayur", "kelas pindah ke pasar", "kelas sangat sepi"], "Perumpamaan."),
    p("H", "Ungkapan \"besar kepala\" berarti ....", ["sombong", "pintar", "kepalanya sakit", "rajin"], "Besar kepala berarti sombong."),
    p("H", "Pengumuman yang jelas adalah ....", ["Lomba menggambar hari Sabtu pukul 08.00 di aula sekolah.", "Ada lomba nanti.", "Jangan lupa lomba itu.", "Lomba di sana saja."], "Memuat waktu dan tempat."),
    m("H", "Pilih SEMUA kalimat ajakan.", ["Ayo, kita membaca bersama!", "Mari menanam pohon."], ["Pohon itu tinggi.", "Siapa namamu?"], "Ajakan memakai ayo atau mari."),
    m("H", "Pilih SEMUA kata benda.", ["meja", "sepatu"], ["berlari", "cantik"], "Kata benda menunjuk benda."),
    m("H", "Pilih SEMUA kalimat yang menggunakan huruf kapital dengan benar.", ["Kami tinggal di Kota Bogor.", "Hari ini hari Kamis."], ["ibu pergi ke pasar.", "Aku lahir di bulan juni."], "Nama kota, hari, dan bulan berhuruf kapital."),
    t("H", "Tentukan benar atau salah pasangan lawan kata berikut.", [("panas – dingin", True), ("naik – turun", True), ("senang – gembira", False)], "Senang dan gembira bersinonim."),
    t("H", "Tentukan benar atau salah penulisan berikut (pilih Benar bila sudah tepat).", [("Nenek tinggal di desa.", True), ("Nenek tinggal didesa.", False), ("Siapa namamu?", True)], "Kata depan di ditulis terpisah."),
    p("L", "Sinonim kata \"pandai\" adalah ....", ["pintar", "malas", "lambat", "lupa"], "Pandai sama dengan pintar."),
    p("L", "Lawan kata \"tinggi\" adalah ....", ["rendah", "besar", "jauh", "panjang"], "Tinggi lawannya rendah."),
    p("H", "\"Lantai itu licin, ... Dodi berjalan pelan-pelan.\" Kata yang tepat adalah ....", ["sehingga", "tetapi", "atau", "meskipun"], "Menyatakan akibat."),
    p("H", "Bu guru berkata, \"Kelas ini kotor sekali.\" Maksud yang paling mungkin adalah ....", ["mengajak murid membersihkan kelas", "memuji kelas", "menyuruh murid pulang", "menanyakan jam"], "Ajakan tersirat."),
    p("H", "Kalimat tanya yang tepat untuk jawaban \"Kami berangkat pukul tujuh.\" adalah ....", ["Kapan kalian berangkat?", "Siapa yang berangkat?", "Di mana kalian?", "Mengapa kalian pergi?"], "Menanyakan waktu."),
]
