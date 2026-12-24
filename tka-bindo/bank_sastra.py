"""Teks sastra (10 bacaan × 5 soal). Cerita, puisi, dan pantun karangan asli untuk latihan ini."""
from alat import p, m, t, bacaan

J = "Teks Sastra"

BACAAN = [
    bacaan("layang", J, "Layang-Layang Bima",
"""Sudah tiga sore Bima membuat layang-layang. Layang-layang pertama patah rangkanya, yang kedua robek kertasnya, dan yang ketiga hanya berputar-putar lalu menukik ke selokan.

"Beli saja di warung Mang Ujang," kata Tito. "Lima ribu sudah dapat yang bagus."

Bima menggeleng. Ia memungut layang-layang yang basah itu dan membawanya kepada Kakek. Kakek menimang rangkanya, lalu menunjuk sisi kiri. "Lihat, bilahmu lebih berat di sebelah sini."

Bima meraut bilah bambu itu sedikit demi sedikit. Keesokan sore, layang-layangnya naik, bergoyang sebentar, lalu diam tegak di langit. Tito menatapnya lama. "Bim," katanya pelan, "ajari aku, ya?\"""", [
        p("L", "Siapa yang membantu Bima menemukan kesalahan pada layang-layangnya?", ["Kakek", "Tito", "Mang Ujang", "Ayah"], "Kakek menunjukkan bilah yang lebih berat."),
        p("L", "Apa yang terjadi pada layang-layang ketiga?", ["Menukik ke selokan", "Patah rangkanya", "Putus benangnya", "Dibeli oleh Tito"], "Layang-layang ketiga berputar lalu menukik ke selokan."),
        p("H", "Watak Bima yang paling tampak dalam cerita adalah ....", ["gigih", "pemarah", "pemboros", "penakut"], "Bima terus mencoba meskipun gagal berkali-kali."),
        p("H", "Mengapa Tito akhirnya meminta diajari?", ["Ia kagum melihat hasil usaha Bima", "Ia kehabisan uang", "Warung Mang Ujang tutup", "Kakek menyuruhnya"], "Tito menatap lama layang-layang yang terbang tegak, lalu meminta diajari."),
        p("H", "Amanat cerita tersebut adalah ....", ["Kegagalan dapat menjadi jalan belajar jika kita mau memperbaiki kesalahan.", "Membeli selalu lebih baik daripada membuat sendiri.", "Bermain layang-layang harus dilakukan pada sore hari.", "Anak-anak tidak boleh meraut bambu."], "Bima berhasil setelah menemukan dan memperbaiki kesalahannya."),
    ]),
    bacaan("semut", J, "Semut dan Jembatan Daun",
"""Hujan semalam membuat sebuah parit kecil membelah jalan menuju sarang. Seekor semut muda bernama Kiki berdiri di tepinya sambil memanggul remah roti.

"Aku paling kuat," katanya. "Aku akan menyeberang sendiri."

Ia melompat ke sebatang rumput. Rumput itu melengkung, dan remah rotinya hampir jatuh. Semut-semut lain datang. Mereka tidak menertawakan Kiki. Satu per satu mereka menyeret daun kering, menumpuknya, lalu berpegangan agar daun tidak hanyut.

Kiki diam sebentar. Kemudian ia meletakkan remah rotinya dan ikut menarik daun terakhir. Sore itu, remah roti dibagi rata di dalam sarang.""", [
        p("L", "Mengapa ada parit di jalan menuju sarang?", ["Karena hujan semalam", "Karena digali semut", "Karena tanah longsor", "Karena air dari keran"], "Kalimat pertama menyebut hujan semalam."),
        p("L", "Apa yang digunakan semut-semut untuk membuat jembatan?", ["Daun kering", "Ranting besar", "Remah roti", "Batu kecil"], "Mereka menyeret dan menumpuk daun kering."),
        p("H", "Bagaimana perubahan sikap Kiki dari awal hingga akhir cerita?", ["Dari menyombongkan diri menjadi mau bekerja sama", "Dari rajin menjadi malas", "Dari pemalu menjadi pemarah", "Dari suka berbagi menjadi pelit"], "Awalnya Kiki ingin menyeberang sendiri, lalu ikut menarik daun bersama."),
        p("H", "Peribahasa yang paling sesuai dengan cerita tersebut adalah ....", ["Berat sama dipikul, ringan sama dijinjing.", "Besar pasak daripada tiang.", "Air beriak tanda tak dalam.", "Nasi sudah menjadi bubur."], "Cerita menekankan gotong royong."),
        t("H", "Tentukan benar atau salah.", [("Cerita tersebut termasuk fabel karena tokohnya hewan yang bersikap seperti manusia.", True), ("Semut-semut lain mengejek Kiki ketika ia gagal.", False), ("Remah roti akhirnya dinikmati bersama.", True)], "Teks menyatakan semut lain tidak menertawakan Kiki."),
    ]),
    bacaan("bekal", J, "Kotak Bekal",
"""Setiap istirahat, Laras selalu duduk di bawah pohon ketapang. Kotak bekalnya berisi nasi dan telur dadar, hampir selalu sama.

Hari itu Mira duduk di sebelahnya. "Telur lagi?" tanya Mira sambil tertawa. Laras tersenyum, lalu menutup kotaknya setengah. "Ibu memasaknya sebelum berangkat menyapu jalan," katanya. "Pukul empat pagi."

Mira berhenti tertawa. Ia memandang roti cokelatnya sendiri, yang tadi pagi ia keluhkan karena tidak berisi keju. Pelan-pelan ia membelah roti itu menjadi dua. "Tukar separuh, mau?" tanyanya. "Aku belum pernah makan telur yang dibuat pukul empat pagi.\"""", [
        p("L", "Di mana Laras biasa makan bekal?", ["Di bawah pohon ketapang", "Di kantin", "Di dalam kelas", "Di perpustakaan"], "Disebutkan pada kalimat pertama."),
        p("L", "Apa pekerjaan Ibu Laras?", ["Menyapu jalan", "Menjual roti", "Mengajar", "Memasak di kantin"], "Ibu memasak sebelum berangkat menyapu jalan."),
        p("H", "Mengapa Mira berhenti tertawa?", ["Ia menyadari bekal itu dibuat dengan perjuangan ibu Laras", "Ia takut dimarahi guru", "Rotinya jatuh ke tanah", "Bel masuk berbunyi"], "Penjelasan Laras membuat Mira sadar nilai bekal tersebut."),
        p("H", "Apa maksud ucapan Mira \"Aku belum pernah makan telur yang dibuat pukul empat pagi\"?", ["Ia menghargai bekal Laras dan ingin memperbaiki sikapnya", "Ia mengejek Laras sekali lagi", "Ia ingin bangun pukul empat pagi setiap hari", "Ia tidak suka telur dadar"], "Ucapan itu adalah cara halus Mira meminta maaf sekaligus menghargai."),
        m("H", "Pilih SEMUA sifat yang tampak pada tokoh Laras.", ["Sabar", "Menghargai usaha ibunya"], ["Suka mengejek", "Pendendam"], "Laras tetap tersenyum dan menjelaskan dengan tenang."),
    ]),
    bacaan("hujan", J, "Puisi: Hujan di Atap Seng",
"""Hujan datang mengetuk atap,
seribu jari tak mau diam.
Ibu menyalakan lampu,
malam pun duduk bersama kami.

Adik bertanya dari mana air,
Ayah menunjuk laut yang jauh.
Katanya, setiap tetes pernah berlayar,
lalu pulang menjenguk tanah.""", [
        p("L", "Di mana bunyi hujan terdengar dalam puisi tersebut?", ["Di atap", "Di jendela kapal", "Di daun pisang", "Di jalan raya"], "Baris pertama: hujan datang mengetuk atap."),
        p("L", "Siapa yang menyalakan lampu?", ["Ibu", "Ayah", "Adik", "Kakek"], "Baris ketiga bait pertama."),
        p("H", "Ungkapan \"seribu jari tak mau diam\" menggambarkan ....", ["banyaknya tetes air yang terus mengetuk atap", "banyaknya orang yang bertepuk tangan", "adik yang menghitung jarinya", "ayah yang sedang mengetik"], "Tetes hujan diibaratkan jari-jari yang mengetuk."),
        p("H", "Baris \"malam pun duduk bersama kami\" menggunakan majas ....", ["personifikasi", "perbandingan dengan kata seperti", "sindiran", "pengulangan bunyi saja"], "Malam digambarkan dapat duduk seperti manusia."),
        p("H", "Suasana yang paling terasa dalam puisi tersebut adalah ....", ["hangat dan akrab", "tegang dan menakutkan", "marah dan gaduh", "sedih karena perpisahan"], "Keluarga berkumpul di bawah cahaya lampu sambil bercakap."),
    ]),
    bacaan("sepeda", J, "Sepeda Merah",
"""Raka menabung sejak kelas dimulai. Uang jajannya ia masukkan ke dalam kaleng bekas biskuit. Di etalase toko, sepeda merah itu seakan melambai setiap kali ia lewat.

Suatu sore ia menghitung tabungannya: cukup. Namun, di ruang tengah ia mendengar Ibu berbisik kepada Ayah bahwa mesin jahit mereka rusak. Tanpa mesin itu, pesanan seragam tidak bisa diselesaikan.

Malam itu Raka lama memandangi kaleng biskuitnya. Paginya, kaleng itu sudah ada di atas meja jahit, dengan secarik kertas: "Pinjam dulu, Bu. Sepedanya bisa menunggu.\"""", [
        p("L", "Di mana Raka menyimpan tabungannya?", ["Di kaleng bekas biskuit", "Di bank", "Di bawah bantal", "Di celengan ayam"], "Uang jajan dimasukkan ke kaleng bekas biskuit."),
        p("L", "Apa masalah yang dihadapi Ibu?", ["Mesin jahitnya rusak", "Seragam Raka hilang", "Sepeda di toko sudah terjual", "Kaleng biskuit habis"], "Ibu mengatakan mesin jahit rusak."),
        p("H", "Makna kalimat \"sepeda merah itu seakan melambai\" adalah ....", ["Raka sangat tertarik dan ingin memilikinya", "sepeda itu benar-benar dapat bergerak sendiri", "penjual toko memanggil Raka", "sepeda itu hampir jatuh"], "Kiasan untuk menunjukkan besarnya keinginan Raka."),
        p("H", "Apa konflik batin yang dialami Raka?", ["Memilih antara membeli sepeda dan membantu Ibu", "Memilih antara bermain dan belajar", "Bertengkar dengan penjual sepeda", "Takut dimarahi karena menabung"], "Raka lama memandangi kaleng tabungannya sebelum memutuskan."),
        p("H", "Jika cerita dilanjutkan, kejadian yang paling sesuai dengan watak tokoh adalah ....", ["Raka kembali menabung sambil membantu Ibu melipat jahitan", "Raka merusak mesin jahit karena kesal", "Raka mengambil uang itu kembali diam-diam", "Raka melarang Ibu menerima pesanan"], "Watak Raka peduli dan sabar."),
    ]),
    bacaan("pantun", J, "Pantun Nasihat",
"""Pergi ke pasar membeli pepaya,
jangan lupa membeli selasih.
Kalau kamu ingin dipercaya,
berkata jujur, jangan berdalih.

Anak itik berenang ke tepi,
tepinya teduh berpohon waru.
Rajin membaca setiap hari,
bertambah luas pengetahuanmu.""", [
        p("L", "Baris yang merupakan sampiran pada pantun pertama adalah baris ....", ["pertama dan kedua", "pertama dan ketiga", "kedua dan keempat", "ketiga dan keempat"], "Pada pantun, dua baris pertama adalah sampiran."),
        p("L", "Pantun kedua berisi nasihat untuk ....", ["rajin membaca", "memelihara itik", "menanam pohon waru", "berenang setiap hari"], "Isi pantun ada pada baris ketiga dan keempat."),
        p("H", "Pola rima akhir pantun pertama adalah ....", ["a-b-a-b", "a-a-a-a", "a-a-b-b", "a-b-c-d"], "Pepaya–dipercaya (a) dan selasih–berdalih (b)."),
        p("H", "Contoh sikap yang sesuai dengan isi pantun pertama adalah ....", ["Deni mengakui bahwa ia yang memecahkan pot.", "Deni menyalahkan kucing atas pot yang ia pecahkan.", "Deni diam agar tidak ditanya.", "Deni membeli pepaya untuk ibunya."], "Isi pantun menasihati agar jujur dan tidak berdalih."),
        m("H", "Pilih SEMUA ciri pantun yang tampak pada teks tersebut.", ["Satu bait terdiri atas empat baris", "Memiliki sampiran dan isi", "Berima a-b-a-b"], ["Setiap baris hanya terdiri atas satu kata", "Ditulis dalam bentuk dialog"], "Itulah ciri umum pantun."),
    ]),
    bacaan("drama", J, "Drama Pendek: Piket Kelas",
"""(Ruang kelas sepulang sekolah. Sapu bersandar di pintu.)

DANI  : (melirik jam) Aku pulang dulu, ya. Ada pertandingan di televisi.
SARI  : Hari ini jadwal piket kita, Dan.
DANI  : Cuma menyapu sedikit. Kamu saja pasti bisa.
SARI  : (menyodorkan sapu) Bisa. Tetapi kalau berdua, kamu juga masih sempat menonton babak kedua.
DANI  : (diam, lalu menerima sapu) Baiklah. Aku bagian belakang.
SARI  : (tersenyum) Aku hapus papan tulisnya.""", [
        p("L", "Di mana latar tempat drama tersebut?", ["Ruang kelas", "Ruang keluarga", "Lapangan", "Perpustakaan"], "Keterangan awal menyebut ruang kelas."),
        p("L", "Mengapa Dani ingin segera pulang?", ["Ingin menonton pertandingan", "Sakit perut", "Dijemput ayahnya", "Ada les tambahan"], "Dani menyebut ada pertandingan di televisi."),
        p("H", "Kegunaan tulisan di dalam tanda kurung pada drama adalah ....", ["memberi petunjuk tindakan atau suasana", "menunjukkan kalimat yang harus diteriakkan", "menyebut nama pengarang", "menandai akhir cerita"], "Tulisan dalam kurung adalah petunjuk laku."),
        p("H", "Cara Sari mengajak Dani menunjukkan bahwa ia ....", ["pandai membujuk dengan alasan yang masuk akal", "suka memaksa dengan ancaman", "tidak peduli pada piket", "ingin mengerjakan semuanya sendiri"], "Sari menjelaskan bahwa bekerja berdua membuat Dani tetap sempat menonton."),
        t("H", "Tentukan benar atau salah.", [("Dani akhirnya ikut piket.", True), ("Sari memilih menghapus papan tulis.", True), ("Sari melaporkan Dani kepada guru.", False)], "Tidak ada laporan kepada guru dalam dialog."),
    ]),
    bacaan("timun", J, "Si Penjaga Sumur",
"""Di sebuah dusun yang sering kekeringan, hiduplah seorang perempuan tua penjaga sumur. Airnya tidak pernah habis, tetapi ia punya satu pesan: "Ambil secukupnya."

Semua warga menurut, kecuali Pak Gondo. Pada suatu malam ia datang membawa dua puluh tempayan, hendak menjual air itu ke dusun sebelah. Tempayan demi tempayan ia isi. Saat tempayan terakhir penuh, air sumur surut dan menghilang. Tempayan-tempayannya pun retak, airnya kembali meresap ke tanah.

Esok harinya Pak Gondo datang meminta maaf di hadapan warga. Berhari-hari ia ikut menggali dan membersihkan sumur, sampai suatu pagi terdengar lagi bunyi gemercik dari dasarnya.""", [
        p("L", "Apa pesan perempuan tua penjaga sumur?", ["Ambil secukupnya", "Jangan datang pada malam hari", "Jual air ke dusun sebelah", "Gali sumur setiap hari"], "Pesan itu dikutip pada paragraf pertama."),
        p("L", "Berapa tempayan yang dibawa Pak Gondo?", ["Dua puluh", "Dua", "Dua belas", "Seratus"], "Disebutkan dua puluh tempayan."),
        p("H", "Apa penyebab air sumur menghilang menurut alur cerita?", ["Pak Gondo serakah dan melanggar pesan penjaga sumur", "Warga lupa membersihkan sumur", "Dusun sebelah mengambil air diam-diam", "Tempayan terlalu kecil"], "Air surut setelah Pak Gondo mengambil berlebihan."),
        p("H", "Bagian cerita saat tempayan retak dan air menghilang merupakan bagian ....", ["puncak masalah", "pengenalan tokoh", "penyelesaian", "penutup pantun"], "Itulah saat konflik mencapai puncaknya."),
        m("H", "Pilih SEMUA pesan moral yang sesuai dengan cerita.", ["Jangan serakah", "Berani mengakui dan memperbaiki kesalahan"], ["Selalu menimbun sebanyak mungkin", "Kesalahan tidak perlu diperbaiki"], "Pak Gondo serakah, lalu meminta maaf dan bekerja memperbaikinya."),
    ]),
    bacaan("nenek", J, "Surat untuk Nenek",
"""Nek, rumah baru kami ada di lantai empat. Dari jendela aku bisa melihat banyak sekali atap, tetapi tidak ada satu pun pohon jambu.

Di sekolah baru, aku belum punya teman. Waktu istirahat aku pura-pura sibuk membaca. Kemarin seorang anak bernama Oka bertanya judul bukuku. Aku baru sadar bukunya terbalik! Kami tertawa lama sekali.

Besok Oka mengajakku ke kebun di atap sekolah. Katanya di sana ada pohon dalam drum. Aku tidak tahu apakah jambu bisa tumbuh di drum, Nek, tetapi aku akan memeriksanya untuk Nenek.""", [
        p("L", "Di lantai berapa rumah baru tokoh \"aku\"?", ["Empat", "Dua", "Tiga", "Lima"], "Disebutkan pada kalimat pertama."),
        p("L", "Siapa nama teman baru tokoh \"aku\"?", ["Oka", "Nenek", "Tio", "Rara"], "Anak yang bertanya judul buku bernama Oka."),
        p("H", "Mengapa tokoh \"aku\" pura-pura sibuk membaca?", ["Ia belum punya teman dan merasa canggung", "Ia akan menghadapi ulangan", "Ia dihukum guru", "Ia ingin pamer buku baru"], "Ia menyebut belum punya teman."),
        p("H", "Perubahan perasaan tokoh \"aku\" dalam surat adalah dari ....", ["kesepian menjadi penuh harapan", "gembira menjadi marah", "bangga menjadi malu selamanya", "tenang menjadi takut"], "Setelah berkenalan dengan Oka, ia menantikan hari esok."),
        p("H", "Pohon jambu dalam surat tersebut paling mungkin melambangkan ....", ["kenangan dan kerinduan pada rumah Nenek", "buah yang paling mahal", "pelajaran di sekolah baru", "rasa takut pada ketinggian"], "Tokoh mencari pohon jambu karena teringat Nenek."),
    ]),
    bacaan("lampu", J, "Lampu di Ujung Gang",
"""Lampu di ujung gang sudah seminggu padam. Sejak itu, anak-anak mengaji pulang berdesakan sambil memegang senter yang cahayanya redup.

"Itu urusan petugas," kata sebagian orang, lalu menutup pintu.

Pak Wiryo, tukang tambal ban, tidak berkata apa-apa. Selepas isya ia menggeser kursinya ke depan, menyalakan lampu bengkelnya, dan menghadapkannya ke gang. Malam pertama orang heran. Malam ketiga, Bu Rum memasang lampu di pagarnya. Seminggu kemudian, gang itu lebih terang daripada sebelum lampu jalan padam. Ketika petugas akhirnya datang, ia sempat bingung mencari lampu mana yang rusak.""", [
        p("L", "Apa pekerjaan Pak Wiryo?", ["Tukang tambal ban", "Petugas lampu jalan", "Guru mengaji", "Penjual senter"], "Disebutkan pada paragraf ketiga."),
        p("L", "Sudah berapa lama lampu di ujung gang padam pada awal cerita?", ["Seminggu", "Sehari", "Tiga hari", "Sebulan"], "Kalimat pertama."),
        p("H", "Sikap Pak Wiryo berbeda dari sebagian warga karena ia ....", ["langsung berbuat sesuatu tanpa banyak bicara", "menyalahkan petugas dengan keras", "melarang anak-anak mengaji", "menutup pintu rapat-rapat"], "Ia menghadapkan lampu bengkelnya ke gang."),
        p("H", "Mengapa petugas bingung mencari lampu yang rusak?", ["Gang sudah terang oleh lampu-lampu warga", "Petugas salah membawa alat", "Semua lampu warga padam", "Lampu jalan sudah dicuri"], "Lampu warga membuat gang lebih terang dari sebelumnya."),
        p("H", "Gagasan yang paling ingin disampaikan pengarang adalah ....", ["Teladan kecil dapat menggerakkan banyak orang.", "Lampu jalan tidak perlu diperbaiki.", "Anak-anak tidak boleh keluar malam.", "Bengkel harus buka sepanjang malam."], "Tindakan Pak Wiryo ditiru warga lain."),
    ]),
]
