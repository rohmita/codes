U=[
I('harga','Dokter Harga','Laris harus sekaligus untung','Penjualan ramai tetapi uang tidak terkumpul, karena harga ditentukan dengan meniru tetangga.','Hitung modal|Susun paket|Sanggah|Putuskan',
 [A('penghitung-biaya','Menghitung modal dan margin per produk dari data usaha.','xlsx','Baca data/biaya.csv. Hitung bahan, kemasan, tenaga, dan biaya tetap per produk. Tandai data yang kurang, jangan menebak. Tulis kerja/modal.md beserta rumusnya.'),
  A('perancang-paket','Mengusulkan harga dan tiga paket jualan.','monetizing-innovation hundred-million-offers','Baca kerja/modal.md. Usulkan harga baru dan paket hemat, pilihan, premium. Tulis asumsi tentang kesediaan bayar sebagai dugaan.'),
  A('penyanggah-harga','Mencari alasan pembeli menolak harga baru.','mom-test','Cari risiko kehilangan pelanggan dan susun 5 pertanyaan untuk mengujinya ke pembeli.',ro=True,model='opus')],
 '''Hitung ulang harga usaha saya dari data/biaya.csv.
 Jalankan penghitung-biaya, lalu perancang-paket, lalu penyanggah-harga.
 Tampilkan harga lama, modal, harga usulan, dan margin dalam satu tabel.''','Rumus modal terlihat dan bisa dicek ulang. Harga baru diuji dulu pada satu atau dua produk.','Harga per produk dan tiga paket'),
I('chat','Asisten Balas Chat','Jawaban cepat dengan suara toko sendiri','Pertanyaan soal harga, ongkir, dan stok datang berulang, dan balasan yang lambat membuat pembeli pergi.','Kelompokkan|Tulis balasan|Sunting|Salin',
 [A('pengelompok-chat','Mengelompokkan pertanyaan pelanggan dari contoh chat.','jobs-to-be-done','Baca data/chat.txt yang sudah dianonimkan. Buat 15 jenis pertanyaan terbanyak beserta jumlahnya dan hal yang sebenarnya dicemaskan pembeli.'),
  A('penulis-balasan','Menulis balasan singkat untuk tiap jenis pertanyaan.','storybrand-messaging','Tulis kerja/balasan.md, tiap balasan maksimal 4 baris dan diakhiri satu langkah berikutnya. Harga dan stok ditulis sebagai [isian].'),
  A('penyunting-balasan','Menyunting balasan agar ramah dan tidak kaku.','no-ai-slop','Samakan sapaan dan gaya. Hapus janji yang tidak ada di data toko.')],
 '''Buat bank balasan chat toko saya dari data/chat.txt dan data/info-toko.md.
 Urutan: pengelompok-chat, penulis-balasan, penyunting-balasan.
 Tandai pertanyaan yang harus dijawab saya sendiri, misalnya komplain dan refund.''','Tidak ada janji, diskon, atau stok karangan. Komplain selalu diteruskan ke pemilik.','Bank jawaban siap salin'),
I('setia','Pelanggan Balik Lagi','Pembeli sekali menjadi langganan','Banyak pembeli datang sekali lalu tidak terdengar lagi, dan tidak ada yang mencatat siapa mereka.','Baca data|Rancang program|Tulis pesan|Ukur',
 [A('analis-pembeli','Membaca pola beli ulang dari catatan penjualan.','lean-analytics xlsx','Baca data/penjualan.csv. Hitung pembeli ulang, jeda beli, dan produk pintu masuk. Sebutkan batas datanya.'),
  A('perancang-program','Merancang program langganan yang jujur.','hooked-ux improve-retention','Rancang satu program sederhana, misalnya kartu stempel. Hitung biaya hadiahnya.'),
  A('penulis-pesan','Menulis pesan tindak lanjut yang tidak mengganggu.','made-to-stick','Tulis 4 pesan untuk waktu berbeda, masing-masing dengan cara berhenti berlangganan.')],
 '''Saya ingin pembeli kembali. Data ada di data/penjualan.csv.
 Jalankan analis-pembeli dulu, tunjukkan temuannya, lalu dua agen lainnya.
 Tetapkan satu angka yang saya pantau tiap minggu.''','Pesan hanya untuk pelanggan yang setuju dihubungi. Biaya hadiah masih menyisakan margin.','Program setia dan pesan tindak lanjut'),
I('konten','Studio Foto dan Caption','Dua minggu konten dalam sekali duduk','Unggahan muncul kalau sempat saja, dengan foto seadanya dan caption yang itu-itu lagi.','Rencana|Produksi|Nilai|Jadwal',
 [A('perencana-konten','Menyusun rencana 14 unggahan dari produk dan cerita toko.','contagious one-page-marketing','Tulis kerja/rencana.md: tanggal, tujuan, ide foto yang bisa diambil dengan ponsel, dan inti caption.'),
  A('pembuat-gambar','Membuat teks-gambar dan menulis caption.','caption','Pakai foto asli di data/foto/. Jangan membuat foto produk tiruan.'),
  A('penilai-konten','Menilai konten dengan rubrik yang dibekukan.','hillclimb','Nilai keterbacaan, kejelasan ajakan, dan kejujuran klaim dari 0 sampai 10. Sebut perbaikan paling berdampak.',ro=True)],
 '''Susun konten 14 hari untuk toko keripik saya. Foto ada di data/foto/.
 Jalankan perencana-konten, lalu pembuat-gambar, lalu penilai-konten.
 Perbaiki yang nilainya di bawah 8, maksimal dua putaran.''','Foto produk asli, tidak ada testimoni atau klaim kesehatan karangan.','14 unggahan beserta jadwalnya'),
I('toko','Toko Online Satu Halaman','Pesanan rapi tanpa aplikasi mahal','Pesanan tercecer di chat dan status WhatsApp, sehingga ada yang terlewat.','Pesan|Bangun|Audit|Terbit',
 [A('penulis-toko','Menulis isi halaman pesan.','storybrand-messaging','Tulis judul, daftar produk, cara pesan, dan jawaban keberatan ke kerja/isi.md.'),
  A('pembuat-halaman','Membuat satu halaman HTML dengan tombol pesan WhatsApp.','ui-ux-pro-max refactoring-ui','Buat kerja/index.html mandiri, mudah dipakai di ponsel. Tombol membuka WhatsApp dengan pesan terisi. Nomor diisi pemilik.'),
  A('auditor-pesan','Mencoba memesan dari sudut pandang pembeli.','ux-heuristics','Telusuri alur pesan pada layar ponsel dan laporkan hambatan menurut keparahan.',ro=True)],
 '''Buat halaman pesan untuk usaha saya dari data/produk.csv.
 Urutan: penulis-toko, pembuat-halaman, auditor-pesan, lalu perbaiki.''','Harga sama dengan data, nomor WhatsApp dicoba sungguhan, tidak meminta data pembayaran di halaman.','Halaman pesan siap diunggah'),
I('b2b','Tembus Pasar B2B','Dari eceran ke pelanggan kantor','Penjualan eceran sudah mentok, sementara kantor, hotel, dan katering belum pernah didekati.','Cari calon|Tulis penawaran|Latih tawar|Kirim',
 [A('pencari-calon','Menyusun daftar calon pembeli usaha.','predictable-revenue','Susun 20 jenis atau nama calon dengan alasan cocok. Cantumkan sumber dan tandai yang belum diverifikasi.'),
  A('penulis-penawaran','Menulis proposal pasokan yang ringkas.','hundred-million-offers dok','Tulis proposal 2 halaman dengan harga grosir, minimum pesan, dan uji coba tanpa ikatan.'),
  A('pelatih-tawar','Menyiapkan naskah negosiasi.','negotiation','Susun jawaban untuk keberatan harga, tempo bayar, dan pemasok lama. Tetapkan batas bawah dari data margin.')],
 '''Saya ingin memasok produk ke kantor dan hotel di kota saya.
 Jalankan pencari-calon, lalu penulis-penawaran dan pelatih-tawar paralel.''','Harga grosir masih di atas modal. Pemilik yang mengirim pesan, satu per satu.','Daftar calon, proposal, naskah negosiasi'),
I('stok','Juru Stok','Bahan tidak habis, tidak basi','Belanja berdasarkan perasaan membuat bahan sering kurang di akhir pekan dan terbuang di hari sepi.','Rapikan data|Perkirakan|Periksa|Belanja',
 [A('perapi-data','Membersihkan catatan jual dan resep.','xlsx','Gabungkan data/penjualan.csv dan data/resep.csv. Laporkan baris yang janggal.'),
  A('peramal-kebutuhan','Memperkirakan kebutuhan bahan seminggu.','lean-analytics xlsx','Hitung rata-rata per hari dan cadangan. Tampilkan rumus. Jika data kurang dari 4 minggu, katakan perkiraannya lemah.'),
  A('pemeriksa-angka','Menghitung ulang daftar belanja secara mandiri.','xlsx','Hitung ulang dari data mentah dan bandingkan. Laporkan selisih.',ro=True)],
 '''Buat daftar belanja minggu depan dari data/.
 Urutan: perapi-data, peramal-kebutuhan, pemeriksa-angka.''','Selisih pemeriksa sudah dijelaskan. Pemilik menyesuaikan untuk hari raya atau acara.','Daftar belanja mingguan'),
I('sop','SOP Karyawan Baru','Usaha jalan walau pemilik libur','Semua cara kerja hanya ada di kepala pemilik.','Wawancara|Tulis SOP|Uji|Latih',
 [A('pewawancara','Menyusun pertanyaan dan merangkum cara kerja pemilik.','high-output-management','Ajukan pertanyaan per tugas harian. Rangkum jawaban ke kerja/proses.md, tandai yang belum jelas.'),
  A('penulis-sop','Menulis SOP dan daftar periksa per posisi.','technical-documentation','Satu halaman per tugas: tujuan, langkah bernomor, standar hasil, kapan bertanya.'),
  A('karyawan-baru','Membaca SOP seperti orang yang belum pernah bekerja di sana.','ux-heuristics','Sebut langkah yang tidak bisa dijalankan tanpa bertanya.',ro=True)],
 '''Bantu saya membuat SOP kedai. Mulai dengan pewawancara, saya akan menjawab.
 Lanjutkan penulis-sop, lalu karyawan-baru, lalu revisi.''','Diuji oleh satu karyawan sungguhan. Aturan kerja dan upah dicek sesuai ketentuan yang berlaku.','SOP dan daftar periksa'),
I('ulasan','Detektif Ulasan','Keluhan berulang berubah jadi perbaikan','Ulasan dibaca satu per satu, lalu keluhan yang sama muncul lagi bulan depan.','Kumpulkan|Cari akar|Susun aksi|Pantau',
 [A('pengumpul-ulasan','Mengelompokkan ulasan dan keluhan.','xlsx','Baca data/ulasan.csv. Kelompokkan tema, jumlah, dan kutipan asli.'),
  A('pencari-akar','Mencari sebab di balik keluhan.','jobs-to-be-done','Tanyakan mengapa sampai ke proses. Bedakan bukti dari dugaan.',model='opus'),
  A('penyusun-aksi','Mengubah temuan menjadi tiga tindakan.','traction-eos','Tiap tindakan punya penanggung jawab, tenggat, dan angka ukur.')],
 '''Analisis data/ulasan.csv. Jalankan ketiga agen berurutan.
 Berikan tiga perbaikan untuk bulan ini saja.''','Tiap tindakan menunjuk kutipan ulasan asli. Tidak membuat ulasan palsu.','Tiga perbaikan bulan ini'),
I('modal','Siap Ajukan Modal','Proposal yang tahan ditanya','Pengajuan ke bank atau investor gagal karena angka tidak nyambung dengan cerita.','Susun angka|Tulis|Sanggah|Ajukan',
 [A('penyusun-angka','Menyusun arus kas dan proyeksi dari catatan usaha.','xlsx','Buat arus kas 12 bulan dengan tiga skenario. Semua asumsi ditulis. Jangan mengisi data yang tidak ada.'),
  A('penulis-proposal','Menulis proposal usaha.','dok made-to-stick','Tulis proposal dari angka di kerja/. Sertakan penggunaan dana dan cara mengembalikan.'),
  A('penguji-proposal','Bertanya seperti analis kredit yang teliti.','good-strategy-bad-strategy','Cari angka yang tidak konsisten, risiko, dan klaim tanpa bukti.',ro=True,model='opus')],
 '''Susun proposal pinjaman 50 juta untuk tambah mesin. Data di data/.
 Urutan: penyusun-angka, penulis-proposal, penguji-proposal, lalu revisi.''','Angka di proposal sama dengan lembar hitung. Proyeksi diberi label proyeksi, bukan janji.','Proposal PDF dan daftar celahnya'),
]

E=[
I('produsen','Produsen Konten Pendidikan','Game, simulasi, dan media dari satu rancangan belajar','Membuat media ajar butuh keahlian pedagogi, koding, gambar, dan uji coba sekaligus. Satu orang jarang punya semuanya, dan game sering seru tetapi tidak mengajarkan apa-apa.','Rancang belajar|Produksi paralel|Uji murid|Kemas',
 [A('produser-belajar','Menetapkan tujuan belajar, miskonsepsi, dan spesifikasi tiap media.','jobs-to-be-done made-to-stick','Tulis kerja/brief.md: jenjang, satu tujuan terukur, miskonsepsi sasaran, dan spesifikasi game, simulasi, serta video. Tiap fitur harus terkait tujuan.',model='opus'),
  A('pembuat-game','Membuat game belajar satu berkas HTML.','sd microinteractions','Baca kerja/brief.md. Mekanik game harus memakai konsep, bukan kuis yang ditempel. Simpan di kerja/game/. Uji di browser.'),
  A('pembuat-simulasi','Membuat simulasi interaktif.','sim','Baca kerja/brief.md. Murid mengubah variabel dan melihat akibatnya. Simpan di kerja/simulasi/. Uji di browser.'),
  A('pembuat-media','Membuat naskah video, ilustrasi, dan slide guru.','video svg slide','Baca kerja/brief.md. Simpan di kerja/media/. Istilah harus sama dengan di game dan simulasi.'),
  A('penguji-murid','Mencoba semua media dari sudut pandang murid.','ux-heuristics design-everyday-things','Periksa bisa dipakai tanpa penjelasan, konsep benar, dan tidak ada pola yang mendorong kecanduan. Urutkan temuan.',ro=True,model='opus')],
 '''Produksi paket media "Gaya dan Gerak" untuk kelas 5.
 1. produser-belajar menulis brief, tunggu persetujuan saya.
 2. pembuat-game, pembuat-simulasi, pembuat-media berjalan paralel.
 3. penguji-murid memeriksa. Perbaiki maksimal dua putaran.
 4. Buat halaman indeks yang menautkan semua media.''','Guru mengecek konsep sains. Uji coba pada beberapa murid sebelum disebar. Aset gambar dan suara harus boleh dipakai.','Paket game, simulasi, video, dan slide'),
I('soal','Pabrik Bank Soal','Soal bervariasi dengan kunci yang teruji','Membuat soal paralel memakan waktu, dan kunci yang salah merusak kepercayaan.','Kisi-kisi|Tulis soal|Selesaikan ulang|Tata',
 [A('penyusun-kisi','Menyusun kisi-kisi dari tujuan pembelajaran.','made-to-stick','Tulis tabel tujuan, level kognitif, bentuk soal, dan miskonsepsi yang jadi pengecoh.'),
  A('penulis-soal','Menulis soal, pengecoh, dan pembahasan.','latex ggbimg','Tulis soal ke kerja/soal.md, lalu kunci dan pembahasan terpisah di kerja/kunci.md. Sertakan gambar bila perlu.'),
  A('penyelesai-buta','Mengerjakan soal tanpa melihat kunci.','no-ai-slop','Kerjakan tiap soal di kerja/soal.md dari nol. Buka kerja/kunci.md hanya setelah semua terjawab, lalu bandingkan. Laporkan soal ambigu atau berkunci ganda.',ro=True,model='opus')],
 '''Buat 20 soal Teorema Pythagoras kelas 8, dua paket setara.
 Urutan: penyusun-kisi, penulis-soal, penyelesai-buta.
 penyelesai-buta tidak boleh membaca kunci sebelum menjawab.''','Semua jawaban penyelesai cocok dengan kunci, atau soalnya diganti.','Dua paket soal, kunci, dan pembahasan'),
I('diferensiasi','Kelas Berdiferensiasi','Satu tujuan, tiga jalan','Satu materi untuk semua membuat sebagian murid bosan dan sebagian tertinggal.','Petakan|Tulis 3 jalur|Cek setara|Bagikan',
 [A('pemeta-kebutuhan','Mengelompokkan kebutuhan belajar dari hasil asesmen anonim.','xlsx','Baca data/nilai.csv yang memakai kode, bukan nama. Kelompokkan per keterampilan, bukan melabeli anak.'),
  A('penulis-jalur','Menulis lembar kerja dukungan, inti, dan tantangan.','docx','Tujuan sama, bantuan berbeda. Jangan menulis label tingkat di lembar murid.'),
  A('pemeriksa-setara','Memastikan ketiga jalur menuju tujuan yang sama.','design-everyday-things','Cari jalur yang hanya berisi lebih banyak soal atau tujuan yang diturunkan.',ro=True)],
 '''Buat materi diferensiasi pecahan kelas 4 dari data/nilai.csv.
 Jalankan pemeta-kebutuhan, penulis-jalur, pemeriksa-setara.''','Data murid memakai kode. Guru boleh memindahkan murid antarjalur kapan saja.','Tiga lembar kerja setara'),
I('umpanbalik','Asisten Umpan Balik','Komentar berguna, nilai tetap dari guru','Mengoreksi satu kelas membuat umpan balik jadi singkat: "bagus" atau "perbaiki".','Rubrik|Draf komentar|Cek adil|Guru putuskan',
 [A('penyusun-rubrik','Menyusun rubrik sebelum melihat jawaban.','made-to-stick','Tulis 4 kriteria dengan contoh tiap tingkat.'),
  A('pemberi-komentar','Membuat draf komentar per karya berdasarkan rubrik.','no-ai-slop','Untuk tiap kode murid: satu kekuatan, satu langkah berikutnya, kutip bagian karyanya. Jangan memberi nilai akhir.'),
  A('pemeriksa-adil','Memeriksa konsistensi antarkomentar.','no-ai-slop','Cari karya serupa yang dinilai beda dan komentar yang menilai pribadi anak.',ro=True)],
 '''Bantu umpan balik esai di data/esai/ (nama sudah diganti kode).
 Tunjukkan rubrik dulu. Setelah saya setujui, jalankan dua agen lainnya.''','Guru membaca tiap komentar dan menentukan nilai. Tulisan murid tidak dikirim ke layanan lain.','Draf komentar per murid'),
I('proyek','Perancang Proyek Kokurikuler','Proyek nyata yang selesai tepat waktu','Proyek sering berakhir sebagai poster tempelan karena masalah dan tahapnya tidak jelas.','Masalah lokal|Rancang tahap|Antisipasi|Jalankan',
 [A('perumus-masalah','Merumuskan tantangan dari konteks sekitar sekolah.','jobs-to-be-done','Usulkan 3 masalah lokal yang bisa diteliti murid dengan aman.'),
  A('perancang-tahap','Menyusun jadwal, peran, dan rubrik proses.','design-sprint 37signals-way docx','Tahap pendek dengan hasil nyata dan cakupan yang bisa dipangkas.'),
  A('pencari-risiko','Mencari risiko keselamatan, biaya, dan beban.','good-strategy-bad-strategy','Laporkan hal yang bisa menggagalkan proyek dan jalan keluarnya.',ro=True)],
 '''Rancang proyek 6 minggu kelas 7 tentang sampah kantin.
 Jalankan perumus-masalah, biarkan saya memilih, lalu dua agen lainnya.''','Kegiatan luar kelas punya izin dan pendamping. Biaya tidak membebani keluarga.','Rencana proyek dan rubrik'),
I('kursus','Studio Kursus Daring','Belajar mandiri langkah demi langkah','Video panjang ditonton sebentar lalu ditinggalkan.','Peta materi|Bangun kartu|Uji|Ukur',
 [A('arsitek-kursus','Memecah materi menjadi satu konsep per kartu.','lean-ux improve-retention','Tulis urutan kartu, aktivitas tiap kartu, dan syarat lanjut.'),
  A('pembangun-kursus','Membuat kursus interaktif satu berkas HTML.','kursus ui-ux-pro-max','Umpan balik langsung, latihan, dan skor di akhir. Uji di browser.'),
  A('penguji-akses','Memeriksa aksesibilitas dan tampilan ponsel.','a11y','Periksa kontras, keyboard, teks alternatif, dan layar kecil.',ro=True)],
 '''Buat kursus 20 menit "Dasar Literasi Keuangan" untuk SMA.
 Urutan: arsitek-kursus, pembangun-kursus, penguji-akses, lalu perbaiki.''','Selesai dalam waktu yang dijanjikan saat dicoba orang sungguhan.','Kursus interaktif mandiri'),
I('ortu','Warta Sekolah untuk Orang Tua','Kabar jelas yang sungguh dibaca','Pengumuman panjang di grup chat tenggelam dan tanggal penting terlewat.','Kumpulkan|Tulis|Sederhanakan|Terbitkan',
 [A('pengumpul-agenda','Mengumpulkan agenda dan pengumuman.','xlsx','Susun dari data/agenda/. Tandai tanggal yang bertentangan.'),
  A('penata-warta','Membuat buletin satu sampai dua halaman.','buletin storybrand-messaging','Dahulukan yang harus dilakukan orang tua beserta tenggatnya.'),
  A('pembaca-sibuk','Membaca warta seperti orang tua yang hanya punya satu menit.','ux-heuristics no-ai-slop','Sebut yang terlewat atau membingungkan.',ro=True)],
 '''Buat warta bulan Januari dari data/agenda/.
 Jalankan ketiganya berurutan dan beri versi pesan singkat untuk grup.''','Kepala sekolah menyetujui. Foto anak hanya dengan izin.','Buletin PDF dan ringkasan chat'),
I('akses','Materi untuk Semua','Versi ramah bagi beragam kebutuhan','Materi padat menyulitkan murid dengan hambatan baca, penglihatan, atau bahasa.','Audit|Adaptasi|Cek makna|Sediakan',
 [A('auditor-materi','Mencari hambatan akses pada materi.','a11y ux-heuristics','Laporkan hambatan baca, warna, struktur, dan gambar tanpa keterangan.',ro=True),
  A('pengadaptasi','Membuat versi teks mudah, cetak besar, dan bergambar.','docx svg web-typography','Kalimat pendek, satu gagasan per paragraf. Isi inti tidak boleh hilang.'),
  A('penjaga-makna','Membandingkan versi adaptasi dengan aslinya.','no-ai-slop','Laporkan konsep yang hilang atau berubah.',ro=True)],
 '''Adaptasi data/materi-ipa.docx menjadi tiga versi.
 Urutan: auditor-materi, pengadaptasi, penjaga-makna.''','Guru pendamping atau murid terkait ikut menilai apakah benar membantu.','Tiga versi materi'),
I('supervisi','Cermin Mengajar','Refleksi tanpa menghakimi','Supervisi terasa seperti ujian, sehingga tidak mengubah cara mengajar.','Catatan|Temukan pola|Susun coba|Tinjau',
 [A('pencatat-fakta','Merapikan catatan observasi menjadi fakta.','high-output-management','Pisahkan yang teramati dari penilaian.'),
  A('teman-refleksi','Menyusun pertanyaan dan satu percobaan kecil.','drive-motivation negotiation','Pertanyaan terbuka. Guru memilih sendiri yang akan dicoba.'),
  A('penjaga-nada','Memeriksa nada dan keadilan laporan.','no-ai-slop','Cari kalimat yang menghakimi atau menyimpulkan tanpa bukti.',ro=True)],
 '''Olah data/observasi.md menjadi bahan obrolan refleksi 30 menit.
 Jalankan ketiga agen berurutan.''','Catatan hanya dibuka oleh guru dan pendamping. Bukan alat hukuman.','Panduan obrolan dan satu percobaan'),
I('bimbel','Bimbel yang Tumbuh','Murid baru lewat janji yang jujur','Bimbel rumahan mengandalkan dari mulut ke mulut dan bingung saat bulan sepi.','Posisi|Halaman|Kuis diagnosis|Ukur',
 [A('ahli-posisi','Menentukan keunikan dan tawaran bimbel.','obviously-awesome monetizing-innovation','Tentukan orang tua sasaran, alternatif mereka, dan paket.',model='opus'),
  A('pembuat-laman','Membuat halaman pendaftaran.','storybrand-messaging refactoring-ui','Halaman satu berkas dengan tombol WhatsApp. Tidak menjanjikan nilai tertentu.'),
  A('perancang-diagnosis','Membuat kuis diagnosis gratis.','scorecard-marketing','Hasilnya saran belajar yang berguna walau tidak mendaftar. Kumpulkan data seperlunya dengan persetujuan orang tua.')],
 '''Bantu bimbel matematika SMP saya mendapat murid baru.
 Jalankan ahli-posisi, lalu pembuat-laman dan perancang-diagnosis paralel.''','Tanpa janji nilai pasti dan tanpa testimoni karangan. Data anak diminta lewat orang tua.','Posisi, halaman daftar, dan kuis'),
]

build('umkm',cfg('10 Ide Agen untuk UMKM','["10 Ide Agen", {text: untuk UMKM, style: accent}]','Tim agen untuk harga, chat, konten, penjualan, stok, dan modal usaha.','premium','10 Ide Agen untuk UMKM','Ide-Agen-UMKM','waves'),
 intro('usaha mikro, kecil, dan menengah',table(U),'Dokter Harga. Harga yang salah membuat makin laris makin capek, dan datanya sudah Anda punya.','Hapus nama dan nomor pelanggan dari data. Agen hanya menyiapkan draf; kirim pesan, unggah, dan ubah harga dilakukan pemilik.'),U,OUT)
build('pendidikan',cfg('10 Ide Agen untuk Pendidikan','["10 Ide Agen", {text: Pendidikan, style: accent}]','Tim agen untuk produksi media, asesmen, diferensiasi, dan layanan sekolah.','edukasi','10 Ide Agen Pendidikan','Ide-Agen-Pendidikan','book'),
 intro('guru, sekolah, dan produsen konten pendidikan',table(E),'Produsen Konten Pendidikan bila ingin membuat media. Pabrik Bank Soal bila ingin hasil cepat untuk minggu ini.','Pakai kode, bukan nama murid. Nilai, keputusan tentang anak, dan materi yang disebar tetap diputuskan guru.'),E,OUT)
