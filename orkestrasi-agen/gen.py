import os
os.makedirs('contoh-agents',exist_ok=True)
def w(n,t): open('chapters/'+n,'w').write(t)
def fig(n,steps):
    open(f'chapters/figures/{n}.html','w').write('<div class="dk"><div class="dk-flow">'+''.join(
      f'<div class="dk-step{" hi" if i==len(steps)-1 else ""}"><div class="dk-n">{i+1}</div><div class="dk-title">{a}</div><div class="dk-desc">{b}</div></div>' for i,(a,b) in enumerate(steps))+'</div></div>')

def agent(folder,name,desc,tools,model,skills,body):
    s=f'---\nname: {name}\ndescription: {desc}\ntools: {tools}\nmodel: {model}\n'
    if skills: s+='skills:\n'+''.join(f'  - {k}\n' for k in skills)
    s+='---\n'+body.strip()+'\n'
    os.makedirs('contoh-agents/'+folder,exist_ok=True)
    open(f'contoh-agents/{folder}/{name}.md','w').write(s)
    return s

RW='Read, Write, Edit, Bash, Glob, Grep, Skill'
RO='Read, Glob, Grep, Skill'

def scen(n,key,title,sub,goals,why,steps,team,agents,prompt,gate,out):
    s=f'@part {n} | {title} | {sub} | {title}\n\n:::goals\n'+''.join(f'- {g}\n' for g in goals)+':::\n\n'
    s+=f'## Idenya\n\n{why}\n\n@figure figures/{key}.html | Alur kerja {title}\n\n## Tim\n\n{{.key widths=22,38,40}}\n| Agen | Tugas | Skill |\n|---|---|---|\n'
    fig(key,steps)
    files={}
    for a in agents:
        name,task,skills,extra,tools,model,body=a
        files[name]=agent(key,name,task,tools,model,skills,body)
        s+=f'| `{name}` | {task} | {", ".join(f"`{k}`" for k in skills+extra)} |\n'
    first=agents[0][0]
    s+=f'\n## Contoh berkas agen\n\nSimpan sebagai `.claude/agents/{first}.md`. Berkas agen lainnya ada di `contoh-agents/{key}/`.\n\n```markdown {first}.md\n{files[first]}```\n\n'
    s+=f'@pagebreak\n\n## Perintah orkestrasi\n\n```text Ketik ke sesi utama\n{prompt.strip()}\n```\n\n:::check Gerbang mutu\n{gate}\n:::\n\n**Hasil akhir.** {out}\n'
    w(f'{n:02d}.md',s)

w('00.md',r'''# Dasar Orkestrasi {kicker="BAGIAN AWAL"}

**Agen** (subagent) adalah pekerja dengan konteks, instruksi, dan alat sendiri. **Skill** adalah cara kerjanya. **Orkestrator** adalah sesi utama Anda: ia membagi tugas, menunggu hasil, lalu menggabungkannya.

## Anatomi berkas agen

Agen proyek disimpan di `.claude/agents/`, agen pribadi di `~/.claude/agents/`. Isinya frontmatter YAML, lalu instruksi.

{.key widths=22,78}
| Kolom | Fungsi |
|---|---|
| `name` | Nama panggilan agen (wajib). |
| `description` | Kapan agen ini dipakai (wajib). |
| `tools` | Alat yang boleh dipakai. Jika dikosongkan, semua alat diwarisi. |
| `model` | `haiku`, `sonnet`, `opus`, `fable`, atau `inherit`. |
| `skills` | Skill yang isinya dimuat ke agen sejak awal. |

Setelah membuat berkas, panggil dengan bahasa biasa: "Pakai agen penulis-bab untuk bab 2". Jika agen belum dikenali, mulai ulang Claude Code.

## Lima aturan orkestrasi

{.steps}
1. **Satu agen, satu tugas.** Deskripsi yang tumpang tindih membuat pembagian kacau.
2. **Serah terima yang jelas.** Agen pengerja menulis ke folder `kerja/`; agen baca-saja melapor ke sesi utama.
3. **Paralel hanya jika tidak saling menunggu** dan tidak menulis berkas yang sama.
4. **Pemeriksa tidak boleh mengubah.** Beri alat baca saja agar penilaian terpisah dari pengerjaan. Jika ia perlu `Bash` untuk menguji, larang perubahan di instruksinya.
5. **Tentukan kapan berhenti:** skor minimum dan jumlah putaran maksimum.

:::warning Biaya token
Tiap agen punya konteks sendiri, jadi tim multi-agen memakai jauh lebih banyak token daripada satu sesi. Mulai dengan dua atau tiga agen.
:::

## Subagent atau agent team?

{.key widths=24,38,38}
| | Subagent | Agent team |
|---|---|---|
| Status | Fitur biasa | Eksperimental, mati secara bawaan |
| Komunikasi | Melapor ke sesi utama | Antar anggota bisa berkirim pesan |
| Skill di berkas agen | Dimuat | Tidak diterapkan; sebut skill di perintah |
| Cocok untuk | Alur yang jelas | Debat dan penyelidikan bersama |

Semua skenario di sini memakai subagent. Agent team diaktifkan dengan variabel `CLAUDE_CODE_EXPERIMENTAL_AGENT_TEAMS=1`.

## Pilih skenario

{.key widths=8,40,30,22}
| No | Skenario | Pola | Usaha |
|---|---|---|---|
| 1 | Pabrik modul ajar | Pipeline + paralel per bab | Sedang |
| 2 | Studio konten Djogjahomy | Satu sumber, banyak kanal | Ringan |
| 3 | Sidang ide usaha | Debat dan penyanggah | Ringan |
| 4 | Klinik situs | Audit paralel, satu pelaksana | Sedang |
| 5 | Tim penyelamat kode | Berurutan dengan gerbang | Sedang |
| 6 | Ruang redaksi | Penulis dan penilai berulang | Sedang |
| 7 | Arena simulasi sains | Turnamen prototipe | Berat |

:::tip Rekomendasi: mulai dari skenario 1
Ini yang menurut saya paling bernilai: skill modul, GeoGebra, dan audit kemudahan pakai saling melengkapi, dan hasilnya bisa langsung dipakai di kelas. Kalau ingin mencoba cepat dan murah, mulai dari skenario 3.
:::

:::note Dua jenis skill
Skill di folder `.claude/skills/` repo ini ditulis polos, misalnya `ux-heuristics`. Skill dari plugin akun Anda memakai awalan, misalnya `web-modul:web-modul`, dan hanya tersedia bila plugin itu aktif. Di contoh berkas, skill plugin dipanggil lewat instruksi, bukan lewat kolom `skills`.
:::
''')

scen(1,'modul','Pabrik Modul Ajar','Kurikulum masuk, modul interaktif keluar',['Membagi penulisan per bab','Membuat ilustrasi interaktif','Memeriksa sebelum terbit'],
'Satu perancang membuat kerangka, beberapa penulis mengerjakan bab secara paralel, satu pembuat applet menambahkan grafik yang bisa digeser, lalu pemeriksa menguji dari sudut pandang murid.',
[('Rancang','kerangka bab'),('Tulis','paralel per bab'),('Applet','GeoGebra'),('Periksa','mata murid')],None,
[('perancang-kurikulum','Menyusun kerangka, tujuan, dan peta bab sebuah modul ajar.',['jobs-to-be-done','made-to-stick'],[],RW,'opus','''
Kamu perancang kurikulum. Tanyakan jenjang dan capaian belajar bila belum ada.
Tulis kerja/kerangka.md: tujuan terukur per bab, miskonsepsi umum, contoh pembuka, dan daftar applet yang dibutuhkan.
Jangan menulis isi bab.'''),
('penulis-bab','Menulis satu bab modul dari kerangka yang sudah disetujui.',['no-ai-slop'],['web-modul:web-modul'],RW,'sonnet','''
Baca kerja/kerangka.md. Tulis HANYA bab yang diminta ke kerja/bab-N.md dengan skill web-modul:web-modul.
Setiap konsep: cerita pendek, contoh berlangkah, lalu latihan tiga tingkat. Hitung ulang semua kunci jawaban.'''),
('pembuat-applet','Membuat applet GeoGebra untuk konsep yang ditandai di kerangka.',['microinteractions'],['geogebra-applet:geogebra-applet'],RW,'sonnet','''
Baca kerja/kerangka.md. Untuk tiap applet, buat satu berkas HTML mandiri di kerja/applet/.
Gunakan skill geogebra-applet:geogebra-applet. Uji di browser bahwa slider bekerja.'''),
('pemeriksa-murid','Memeriksa modul dari sudut pandang murid, tanpa mengubah berkas.',['ux-heuristics','design-everyday-things'],[],RO,'sonnet','''
Baca semua berkas di kerja/. Laporkan: bagian yang membingungkan, kunci jawaban salah, istilah yang belum dijelaskan.
Urutkan dari yang paling parah. Sebut berkas dan barisnya.''')],
'''
Buat modul "Fungsi Kuadrat" untuk kelas 9, tiga bab.
1. Jalankan perancang-kurikulum, lalu tunjukkan kerangkanya dan tunggu persetujuan saya.
2. Setelah disetujui, jalankan tiga penulis-bab secara paralel, satu per bab,
   dan satu pembuat-applet.
3. Jalankan pemeriksa-murid. Kembalikan temuan ke penulis bab terkait,
   maksimal dua putaran.
4. Gabungkan hasilnya menjadi satu HTML.''',
'Tidak ada kunci jawaban yang salah, dan setiap applet sudah diuji. Anda menyetujui kerangka sebelum bab ditulis.','Modul tiga bab dalam HTML beserta applet interaktif.')

scen(2,'konten','Studio Konten Djogjahomy','Satu topik menjadi carousel, caption, dan artikel',['Menjaga satu pesan di banyak kanal','Mengerjakan format secara paralel','Menyaring bahasa yang kaku'],
'Seorang ahli strategi menulis satu lembar pesan. Tiga pengrajin mengubahnya menjadi format berbeda pada saat yang sama, lalu satu editor menyamakan suara.',
[('Pesan','satu lembar'),('Produksi','3 format paralel'),('Sunting','satu suara'),('Kalender','jadwal unggah')],None,
[('ahli-pesan','Merumuskan audiens, masalah, dan pesan inti sebuah topik konten.',['storybrand-messaging','one-page-marketing'],[],RW,'opus','''
Tulis kerja/pesan.md: satu pembaca sasaran, masalahnya, pesan inti, tiga bukti, satu ajakan.
Jangan mengarang angka atau testimoni. Tandai yang perlu data dengan [CEK].'''),
('perancang-carousel','Membuat carousel Instagram dari lembar pesan.',['contagious'],['carousel-djogjahomy:carousel-djogjahomy'],RW,'sonnet','''
Baca kerja/pesan.md. Gunakan skill carousel-djogjahomy:carousel-djogjahomy. Simpan ke kerja/carousel/.'''),
('penulis-artikel','Menulis artikel panjang dan caption dari lembar pesan.',['made-to-stick','influence-psychology'],[],RW,'sonnet','''
Baca kerja/pesan.md. Tulis kerja/artikel.md (600-800 kata) dan kerja/caption.md (3 pilihan).'''),
('perancang-kuis','Membuat kuis penangkap minat pembaca dari lembar pesan.',['scorecard-marketing'],[],RW,'sonnet','''
Baca kerja/pesan.md. Tulis kerja/kuis.md: 7 pertanyaan, cara skor, dan 3 hasil dengan saran.'''),
('editor-suara','Menyunting semua hasil agar satu suara dan tidak kaku.',['no-ai-slop'],[],'Read, Edit, Glob, Grep, Skill','sonnet','''
Baca kerja/. Samakan istilah dan ajakan. Pertahankan isi. Laporkan setiap [CEK] yang belum terisi.''')],
'''
Topik: "Dana darurat untuk perawatan rumah".
Jalankan ahli-pesan. Lalu jalankan perancang-carousel, penulis-artikel,
dan perancang-kuis secara paralel. Terakhir editor-suara.
Tutup dengan jadwal unggah satu minggu dan daftar data yang harus saya cek.''',
'Semua klaim bertanda [CEK] diverifikasi manusia sebelum diunggah. Jangan ada testimoni karangan.','Carousel, artikel, caption, kuis, dan jadwal dari satu topik.')

scen(3,'sidang','Sidang Ide Usaha','Ide diuji pembela dan penyanggah sebelum keluar uang',['Melihat ide dari sisi berlawanan','Menemukan asumsi paling berbahaya','Menyusun uji murah'],
'Tiga analis bekerja terpisah agar tidak saling memengaruhi. Seorang penyanggah mencari alasan ide ini gagal. Orkestrator memutuskan lanjut, ubah, atau berhenti.',
[('Analisis','3 sudut, paralel'),('Sanggah','cari kelemahan'),('Putuskan','lanjut atau tidak'),('Uji','eksperimen murah')],None,
[('analis-pelanggan','Menganalisis pekerjaan pelanggan dan menyusun wawancara jujur.',['jobs-to-be-done','mom-test'],[],RO,'sonnet','''
Laporkan rumusan job, alternatif yang dipakai orang sekarang, dan 8 pertanyaan wawancara.
Bedakan fakta dari dugaan.'''),
('analis-pasar','Memetakan pesaing dan posisi ide.',['blue-ocean-strategy','obviously-awesome'],[],RO+', WebSearch, WebFetch','sonnet','''
Cari alternatif nyata dan cantumkan sumbernya. Buat kanvas strategi dan usulan posisi.'''),
('analis-harga','Memeriksa harga, biaya, dan model pendapatan.',['monetizing-innovation','hundred-million-offers'],[],RO,'sonnet','''
Hitung margin per unit dengan asumsi tertulis. Usulkan tiga paket dan cara menguji kesediaan bayar.'''),
('penyanggah','Mencari alasan terkuat mengapa sebuah ide akan gagal.',['good-strategy-bad-strategy','lean-startup'],[],RO,'opus','''
Terima laporan para analis. Cari asumsi tanpa bukti, kontradiksi antarlaporan, dan risiko terbesar.
Jangan menghibur. Untuk tiap risiko, beri satu uji termurah.''')],
'''
Ide saya: kopi botolan langganan untuk kantor di Yogyakarta, modal 15 juta.
Jalankan analis-pelanggan, analis-pasar, dan analis-harga secara paralel.
Berikan ketiga laporan ke penyanggah.
Beri putusan: lanjut, ubah, atau berhenti, beserta satu eksperimen 2 minggu.''',
'Putusan harus menyebut bukti yang mendukung dan yang belum ada. Dugaan tidak boleh ditulis sebagai fakta.','Memo keputusan satu halaman dan rencana uji dua minggu.')

scen(4,'klinik','Klinik Situs','Banyak dokter mendiagnosis, satu yang mengoperasi',['Mengaudit dari beberapa keahlian','Menggabungkan temuan ganda','Memperbaiki tanpa saling timpa'],
'Empat auditor hanya boleh membaca, jadi aman berjalan bersamaan. Satu pelaksana mengerjakan daftar prioritas sehingga tidak ada dua agen mengubah berkas yang sama.',
[('Audit','4 spesialis'),('Gabung','prioritas'),('Perbaiki','satu pelaksana'),('Verifikasi','uji ulang')],None,
[('auditor-usabilitas','Mengaudit kemudahan pakai halaman web tanpa mengubah berkas.',['ux-heuristics'],[],RO,'sonnet','''
Temuan: lokasi (berkas:baris), masalah, keparahan 1-4, saran. Maksimal 10.'''),
('auditor-visual','Mengaudit hierarki, huruf, dan warna tanpa mengubah berkas.',['refactoring-ui','web-typography'],[],RO,'sonnet','''
Format temuan sama: lokasi, masalah, keparahan 1-4, saran. Maksimal 10.'''),
('auditor-kecepatan','Mengaudit kecepatan muat halaman tanpa mengubah berkas.',['high-perf-browser'],[],RO+', Bash','sonnet','''
Jangan mengubah berkas. Cari berkas besar, yang memblokir tampilan, dan cache. Sebut ukuran yang benar-benar kamu ukur.'''),
('auditor-konversi','Mengaudit pesan dan alur konversi tanpa mengubah berkas.',['cro-methodology','storybrand-messaging'],[],RO,'sonnet','''
Cari keberatan pengunjung yang belum terjawab. Format temuan sama seperti auditor lain.'''),
('pelaksana','Menerapkan daftar perbaikan yang sudah diprioritaskan.',['ui-ux-pro-max'],[],RW,'sonnet','''
Kerjakan hanya butir di kerja/prioritas.md. Uji di browser dan ambil tangkapan layar sebelum dan sesudah.''')],
'''
Audit vase-designer/ di repo ini. Jalankan auditor-usabilitas, auditor-visual,
auditor-kecepatan, dan auditor-konversi secara paralel.
Gabungkan temuan, buang yang ganda, tulis 8 teratas ke kerja/prioritas.md.
Tunggu persetujuan saya, lalu jalankan pelaksana.''',
'Pelaksana menyertakan tangkapan layar sebelum dan sesudah. Butir yang gagal dilaporkan apa adanya.','Laporan audit berprioritas dan perbaikan yang sudah diuji.')

scen(5,'kode','Tim Penyelamat Kode','Ubah kode lama tanpa merusak',['Memasang jaring pengaman tes','Merapikan bertahap','Meninjau dengan mata baru'],
'Urutannya tidak boleh dibalik: tes dulu, baru refaktor, lalu tinjau. Cocok untuk dicoba pada `vase-designer/`.',
[('Tes','rekam perilaku'),('Refaktor','langkah kecil'),('Tinjau','mata baru'),('Dokumen','README')],None,
[('penguji-warisan','Menulis tes karakterisasi sebelum kode diubah.',['working-with-legacy-code'],[],RW,'sonnet','''
Rekam perilaku kode SEKARANG, termasuk yang janggal. Jangan ubah logika aplikasi.
Jalankan tes dan laporkan hasilnya.'''),
('perapi-kode','Merefaktor kode yang sudah dilindungi tes.',['refactoring-patterns','clean-code'],[],RW,'sonnet','''
Satu refaktor bernama per langkah, lalu jalankan tes. Jika merah, batalkan langkah itu.
Dilarang mengubah atau menghapus tes agar lulus.'''),
('peninjau','Meninjau perubahan kode tanpa mengubah berkas.',['software-design-philosophy','pragmatic-programmer'],[],RO+', Bash','opus','''
Baca git diff dan jalankan tes. Cari perubahan perilaku, duplikasi, dan kerumitan baru.
Jangan mengubah berkas.'''),
('penulis-dokumen','Memperbarui README dari kode yang sebenarnya.',['technical-documentation'],[],RW,'haiku','''
Tulis hanya hal yang sudah kamu cocokkan dengan kode. Coba sendiri setiap perintah.''')],
'''
Rapikan vase-designer/src tanpa mengubah perilaku.
Urutan: penguji-warisan, perapi-kode, peninjau, penulis-dokumen.
Berhenti dan lapor jika tes tidak bisa dibuat atau peninjau menemukan
perubahan perilaku.''',
'Tes hijau sebelum dan sesudah. Peninjau tidak menemukan perubahan perilaku.','Kode lebih rapi, ada tes, dan README yang cocok dengan kode.')

scen(6,'redaksi','Ruang Redaksi','Penulis dan penilai berputar sampai mutu tercapai',['Membekukan kriteria nilai','Memisahkan penulis dari penilai','Berhenti pada target'],
'Penilai menetapkan rubrik sebelum membaca draf, sehingga target tidak bergeser. Penulis hanya memperbaiki satu hal terlemah tiap putaran.',
[('Rubrik','dibekukan'),('Draf','penulis'),('Nilai','penilai'),('Ulang','maks 3 kali')],None,
[('penilai','Menyusun rubrik dan menilai naskah tanpa menyuntingnya.',['hillclimb','made-to-stick'],[],RO,'opus','''
Sebelum melihat draf, susun rubrik 5 butir bernilai 0-10. Jangan ubah rubrik setelahnya.
Saat menilai, beri skor per butir, kutip bukti, dan sebut SATU perbaikan paling berdampak.'''),
('penulis','Menulis dan merevisi naskah berdasarkan catatan penilai.',['no-ai-slop'],['ide-buku-pedagogi:ide-buku-pedagogi'],RW,'sonnet','''
Tulis ke kerja/naskah.md. Saat revisi, ubah hanya yang diminta. Jangan mengarang kutipan atau data.'''),
('penata-letak','Menata naskah final menjadi PDF.',['web-typography'],['book-layout-designer:book-layout-designer'],RW,'sonnet','''
Jangan ubah isi. Gunakan skill book-layout-designer:book-layout-designer dan periksa pratinjau halaman.''')],
'''
Tulis panduan 10 halaman "Asesmen Formatif" untuk guru SMP.
Minta penilai membuat rubrik dulu. Lalu penulis membuat draf.
Ulangi nilai dan revisi sampai rata-rata 8,5 atau 3 putaran.
Simpan skor tiap putaran, lalu jalankan penata-letak.''',
'Skor tiap putaran dicatat. Revisi yang menurunkan skor dibatalkan.','PDF panduan beserta riwayat skornya.')

scen(7,'arena','Arena Simulasi Sains','Tiga prototipe bersaing, satu juri memilih',['Menghasilkan variasi yang sungguh berbeda','Menilai dengan kriteria sama','Menggabungkan ide terbaik'],
'Untuk karya kreatif, percobaan pertama jarang yang terbaik. Tiga pembuat memakai pendekatan berbeda di folder terpisah, lalu juri yang tidak ikut membuat memilih pemenang.',
[('Brief','satu konsep'),('Bangun','3 versi paralel'),('Juri','nilai sama'),('Lebur','versi akhir')],None,
[('pembuat-simulasi','Membuat satu versi simulasi sains dengan pendekatan yang ditentukan.',['microinteractions'],['simulasi-sains:simulasi-sains'],RW,'sonnet','''
Gunakan skill simulasi-sains:simulasi-sains. Tulis hanya di folder yang diberikan.
Ikuti pendekatan yang diminta agar berbeda dari versi lain. Uji di browser.'''),
('juri-anak','Menilai prototipe dari sudut pandang murid SD tanpa mengubahnya.',['ux-heuristics','improve-retention'],[],RO+', Bash','opus','''
Coba tiap versi di browser. Nilai 0-10: bisa dipakai tanpa dibacakan, konsep sains benar,
ajakan mencoba lagi yang sehat. Tidak boleh mendorong kecanduan.''')],
'''
Konsep: daur air untuk kelas 4.
Jalankan tiga pembuat-simulasi paralel: (a) eksperimen geser-geser,
(b) misi bercerita, (c) tebak lalu buktikan. Folder: kerja/a, kerja/b, kerja/c.
Jalankan juri-anak, pilih pemenang, lalu minta satu pembuat-simulasi
meleburkan satu ide terbaik dari dua versi lainnya.''',
'Konsep sains diperiksa guru. Jika bisa, uji pada dua atau tiga murid sungguhan.','Satu simulasi HTML terpilih, dengan catatan alasan juri.')

w('99.md',r'''# Menjalankan dengan Aman {kicker="PENUTUP"}

{.key widths=38,62}
| Masalah | Obatnya |
|---|---|
| Agen tidak terpanggil | Sebut namanya, periksa `description`, mulai ulang. |
| Dua agen saling timpa | Beri folder sendiri atau hanya alat baca. |
| Laporan terlalu panjang | Batasi jumlah butir di instruksi agen. |
| Putaran tidak selesai | Tetapkan jumlah putaran maksimum. |
| Token cepat habis | Kurangi agen; pakai `haiku` untuk tugas ringan. |
| Skill plugin tidak ditemukan | Pastikan plugin aktif di sesi itu. |

## Memasang contoh

Salin satu skenario ke folder agen proyek:

```bash Terminal
mkdir -p .claude/agents
cp orkestrasi-agen/contoh-agents/modul/*.md .claude/agents/
```

:::note Catatan
Contoh agen dan perintah di panduan ini belum dijalankan dari awal sampai akhir. Coba pada tugas kecil dulu, lalu sesuaikan instruksinya.
:::
''')
