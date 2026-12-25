// Delapan misi dan mesinnya.
import { T, G, U, S, V, clamp, simpan, tambahSekali, pancar, el, pilih, angka, bola, cincin, rupa, helai, tabung, nyala, $ } from './core.js';
import { bunyi, lagu } from './suara.js';
import { zetta, runut, kabar, papan, poin, jendela, tutupJendela, tutupCakap, bukaBuku, isiNama, bintang, potret } from './ui.js';
import { bukaTeka } from './teka.js';
import { jelaskan, rasa } from './zetta.js';
import { TEMPAT, TOKOH, MAKHLUK, SKALA } from './data.js';
import { taruhBarang, hapusBarang, percik, tempatKini } from './dunia.js';
import { ORGANEL, KOLONI, MOLEKUL } from './mikro.js';
import { tanahKebun, kolam } from './makro.js';

const kebun = (x, z, y = 0) => V(x, tanahKebun(x, z) + y, z);
const npc = (siapa, t, teks) => ({ k: 'bicara', siapa, t, teks, tempat: siapa === 'bada' || siapa === 'nenek' ? 'dapur' : siapa === 'lila' || siapa === 'darma' ? 'kebun' : TOKOH[siapa].w });
const teka = (id, t = 'Pecahkan teka-teki Zetta') => ({ k: 'teka', id, t });
export const MISI = [
  { n: 'Kulit Air', ilmu: 'Tegangan permukaan', pz: 'tegangan', langkah: [
    npc('bada', 'Temui Bada si semut', [['bada', 'Wah, semut berkaki dua! Tadi mesin kalian berkedip, lalu tiga keping lensanya terpental ke genangan air.'], ['aku', 'Genangan? Aku tidak membawa perahu.'], ['bada', 'Untuk apa perahu? Badanmu ringan sekarang. Air punya kulit. Jalan saja di atasnya. Hanya saja, jangan dekat-dekat busa sabun.']]),
    { k: 'ambil', b: 'lensa', n: 3, tempat: 'dapur', p: [[18, 51.6, 80], [34, 51.6, 63], [46, 51.6, 82]], t: 'Berjalan di atas air dan ambil keping lensa', usai: 'Ketiga lensa lengkap! Perhatikan lekuk di bawah kakimu tadi. Itu kulit air yang menahan berat badanmu.' },
    { k: 'do', ev: 'daya', cocok: d => d === 'perbaiki', t: 'Minta Zetta memperbaiki mesin', awal: () => { zetta('Sekarang giliranku. Tulis "perbaiki mesin" di kotak bawah, atau buka menuku dan pilih Perbaiki.', [{ t: 'Perbaiki sekarang', fn: () => G.jalankan('perbaiki') }]); }, titik: () => V(-34, 54, 60), tempat: 'dapur', usai: null },
    { k: 'do', ev: 'gabung', n: 2, t: 'Dorong tetes air sampai dua kali menyatu', tempat: 'dapur', titik: () => { const l = G.dunia.makro.tetes.filter(t => t.p.y > 40); return l.sort((a, b) => a.p.distanceTo(G.P.pos) - b.p.distanceTo(G.P.pos))[0]?.p; }, awal: () => zetta('Mesin butuh pendingin. Lihat tetes air sebesar bola itu? Dorong satu sampai menyentuh yang lain. Kulitnya akan menyatu.'), usai: 'Menyatu! Air selalu menarik dirinya ke bentuk paling ringkas. Mesinnya sekarang dingin.' },
    teka('tegangan'),
    npc('nenek', 'Dengarkan Nenek Sari', [['nenek', 'Suara kecil dari mana ini? Oh, {nama}! Kalian jadi menyelinap ke kebun, ya?'], ['nenek', 'Kasihan Pak Darma. Daun kebunnya kuning semua. Tanahnya diperiksa, airnya diperiksa, semua alat bilang sehat.'], ['zetta', 'Mungkin penyebabnya terlalu kecil untuk alat itu.'], ['nenek', 'Kata orang, yang kecil-kecil itu kuman jahat. Padahal tempe Nenek dibuat kapang, tape dibuat ragi. Carilah siapa yang bekerja di kebun, bukan hanya siapa yang merusak.']])
  ] },
  { n: 'Penggaris Raksasa', ilmu: 'Perbesaran dan skala', pz: 'skala', langkah: [
    { k: 'do', ev: 'mendarat', cocok: d => d.jatuh > 18, t: 'Lompat keluar jendela menuju kebun', tempat: 'dapur', titik: () => V(-6, 50, 14), awal: () => zetta('Kebun ada di luar jendela, jauh di bawah. Lompat saja! Aku serius. Untuk tubuh seringan ini, udara menahanmu seperti parasut.'), usai: 'Mendarat tanpa lecet! Makin kecil tubuh, beratnya turun jauh lebih cepat daripada luasnya. Jadi udara lebih kuat menahan.' },
    npc('lila', 'Temui Lila si kepik', [['lila', 'Pengunjung baru! Sudah lama tidak ada yang datang.'], ['lila', 'Dulu di sini ramai. Ekor pegas, semut tanah, cacing kecil. Lalu kabut dari botol ungu turun lagi, dan lagi. Satu-satu mereka pergi.'], ['zetta', 'Kita kumpulkan petunjuk dulu, baru menyimpulkan. Itu cara ilmuwan.'], ['lila', 'Kebunnya luas untuk kaki sependek kalian. Pinjam kumbang robot di dekat jendela itu.']]),
    { k: 'do', ev: 'naik', cocok: d => d === 'kumbang', t: 'Naik kumbang robot', tempat: 'kebun', titik: () => G.kendaraan.find(k => k.k === 'kumbang').g.position, usai: () => G.sentuh ? 'Tahan panah atas untuk naik, panah bawah untuk turun, panah ganda untuk ngebut.' : 'Spasi untuk naik, C untuk turun, Shift untuk ngebut. F untuk turun dari kumbang.' },
    { k: 'periksa', t: 'Periksa tanda-tanda layu', tempat: 'kebun', titikP: [[-46, -46, 'Daun yang gugur', 'Daunnya kuning merata, bukan bolong. Jadi ini bukan bekas gigitan hama.'], [-98, -134, 'Tanah yang retak', 'Tanahnya keras dan pucat. Tidak ada lubang cacing satu pun.'], [70, -184, 'Batang yang terkulai', 'Batangnya lemas walau tanahnya basah. Airnya ada, tetapi tidak naik ke daun.']] },
    teka('skala')
  ], tutup: [['zetta', 'Tiga petunjuk: daun kuning, tanah keras, batang lemas. Semua mengarah ke sesuatu yang lebih kecil daripada semut.']] },
  { n: 'Kota dalam Setetes', ilmu: 'Kehidupan di setetes air', pz: 'jaring', langkah: [
    { k: 'do', ev: 'naik', cocok: d => d === 'perahu', t: 'Naik perahu daun di tepi kolam', tempat: 'kebun', titik: () => G.kendaraan.find(k => k.k === 'perahu').g.position, awal: () => zetta('Kita mulai dari air. Ada perahu daun di tepi kolam. Kendaraan lain bisa juga kupanggil, tetapi perahu itu lebih berani basah.') },
    { k: 'pergi', t: 'Berlayar ke tetes air di buluh kolam', tempat: 'kebun', titik: () => G.gerbang[0].pos, r: 13, usai: () => `Satu tetes air, bening, seperti kosong. Sekarang ganti ke skala Sel. ${G.sentuh ? 'Ketuk "Sel" di kiri.' : 'Tekan 2.'}` },
    { k: 'masuk', t: 'Mengecil ke skala Sel dan masuk ke tetes air', tempat: 'tetes', usai: 'Rasakan bedanya. Begitu berhenti mengayuh, kamu langsung diam. Dan lihat, semua butiran bergetar sendiri.' },
    npc('ameng', 'Kenalan dengan Ameng si amuba', [['ameng', 'Oh, tamu. Maaf, bentukku sedang tidak rapi.'], ['aku', 'Kenapa airnya seperti madu?'], ['ameng', 'Airnya sama saja. Kamu yang mengecil. Di sini gesekan menang, jadi tidak ada yang bisa meluncur.'], ['ameng', 'Setetes ini kota kami. Berkelilinglah. Kenali penghuninya. Lalu tengok sisi barat. Di sana sepi, dan aku tidak suka baunya.']]),
    { k: 'do', ev: 'kenal', cocok: d => MAKHLUK[d][1] === 'tetes', n: 5, hitungAwal: () => S.makhluk.filter(i => MAKHLUK[i][1] === 'tetes').length, t: 'Kenali makhluk di setetes air', tempat: 'tetes', titik: () => dekatMk('tetes'), awal: () => zetta(`Dekati makhluk, lalu ${G.sentuh ? 'ketuk tombol tangan' : 'tekan E'}. Kalau susah mencarinya, pindai dengan ${G.sentuh ? 'tombol lup' : 'R'}.`) },
    { k: 'pergi', t: 'Selidiki sisi yang sepi', tempat: 'tetes', titik: () => G.dunia.tetes.sepi, r: 16, usai: 'Butiran ungu ini bukan penghuni kolam. Aku simpan contohnya. Di sekitarnya hampir tidak ada bakteri.' },
    teka('jaring')
  ], tutup: [['ameng', 'Bakteri kecil hilang, lalu teman-temanku ikut pergi. Kalau di daun lebih parah, sebaiknya kalian ke sana.']] },
  { n: 'Pabrik Bernama Sel', ilmu: 'Bagian sel', pz: 'sel', langkah: [
    { k: 'masuk', t: 'Masuk ke bagian dalam daun tomat', tempat: 'daun', awal: () => zetta('Berikutnya, daun yang kuning. Kembali ke skala Semut, terbang ke daun tomat yang rendah, lalu mengecil lagi. Atau minta aku teleportasi.', [{ t: 'Teleportasi ke daun', fn: () => G.pergi('daun') }, { t: 'Aku terbang saja', g: 1 }]) },
    npc('klora', 'Temui Klora si kloroplas', [['klora', 'Selamat datang di dapur cahaya! Seharusnya aku hijau tua. Maaf, aku agak pucat.'], ['zetta', 'Kami mencari sebab kebun ini layu.'], ['klora', 'Tanya semua bagian pabrik. Sel besar di tengah itu bisa kalian masuki. Dindingnya kaku, tetapi celahnya lebar untuk orang sekecil kalian.']]),
    { k: 'periksa', organel: 1, t: 'Periksa lima bagian sel', tempat: 'daun' }, teka('sel')
  ], tutup: [['zetta', 'Vakuolanya kempis. Sel tidak kencang, jadi daunnya terkulai. Akar rupanya kesulitan mengirim air.'], ['klora', 'Dan bukan cuma air. Ada satu bahan lagi yang tidak pernah datang.']] },
  { n: 'Dapur Cahaya', ilmu: 'Fotosintesis di dalam daun', pz: 'foto', langkah: [
    { k: 'ambil', b: 'co2', n: 6, tempat: 'daun', p: [[-44, -34, 18], [-36, -31, 24], [22, -34, -30], [28, -31, -22], [52, -34, 26], [45, -31, 32]], t: 'Ambil karbon dioksida di dekat stomata', awal: () => runut([['klora', 'Bantu aku memasak satu gula! Aku butuh 6 karbon dioksida. Mereka masuk lewat stomata, mulut daun di lantai.']]) },
    { k: 'ambil', b: 'h2o', n: 6, tempat: 'daun', p: [[-70, 3, -42], [-42, -1, -41], [-14, 3, -42], [14, -1, -41], [42, 3, -42], [70, -1, -41]], t: 'Ambil molekul air di pipa xilem', awal: () => zetta('Sekarang 6 molekul air. Xilem adalah pipa biru besar di belakang.') },
    { k: 'do', ev: 'sapa', cocok: d => d === 'klora', t: 'Antar bahannya kepada Klora', tempat: 'daun', titik: () => G.dunia.daun.npc.klora.p, siapkan: () => { G.klikNpc = ['klora', 'Beri bahan kepada Klora']; }, usai: () => { G.klikNpc = null; masak(); return null; } },
    teka('foto'),
    npc('klora', 'Dengarkan Klora', [['klora', 'Enak! Namun lihat warnaku. Untuk membuat klorofil, aku butuh nitrogen. Sudah lama tidak ada kiriman.'], ['aku', 'Bukankah udara penuh nitrogen?'], ['klora', 'Penuh! 78 persen. Hanya saja kami tidak bisa membukanya. Untuk tahu sebabnya, kalian harus jauh lebih kecil lagi.']])
  ] },
  { n: 'Dua Sahabat Hidrogen', ilmu: 'Merakit molekul air', pz: 'molekul', langkah: [
    { k: 'masuk', t: 'Mengecil ke skala Atom', tempat: 'molekul', awal: () => zetta(`Skala Atom! Tubuhmu akan 30.000 kali lebih kecil lagi. ${G.sentuh ? 'Ketuk "Atom".' : 'Tekan 3.'}`), usai: 'Di sini tidak ada yang menahanmu, jadi kamu terus meluncur. Bola-bola itu atom. Menariknya, tidak ada satu pun yang hidup.' },
    npc('oksi', 'Temui Oksi si atom oksigen', [['oksi', 'Hai! Lihat, aku punya dua tangan kosong. Hidrogen punya satu.'], ['oksi', 'Dari jauh kami saling menarik. Terlalu dekat, kami saling menolak. Di antaranya ada jarak yang pas, dan di situlah kami berikatan.'], ['zetta', 'Pegang satu atom, bawa ke atom lain, dan lepaskan genggamanmu saat ikatannya jadi. Kita coba membuat air!']]),
    { k: 'do', ev: 'molekul', cocok: d => d === 'H2O', n: 2, t: 'Rakit molekul air: 1 oksigen, 2 hidrogen', tempat: 'molekul', titik: () => dekatAtom('O'), awal: () => zetta(`Cari atom oksigen yang merah, ${G.sentuh ? 'ketuk tombol tangan' : 'tekan E'} untuk memegangnya, lalu tabrakkan pelan ke hidrogen yang putih.`), usai: 'Air! Perhatikan bentuknya yang bengkok. Karena bengkok, satu sisinya sedikit positif dan sisi lain sedikit negatif. Itulah asal kulit air di dapur tadi.' },
    { k: 'do', ev: 'tarikN2', t: 'Coba pisahkan molekul nitrogen, N₂', tempat: 'molekul', titik: () => G.n2?.p, siapkan: () => { G.n2 = G.dunia.molekul.siapkan('N2'); }, awal: () => zetta('Dua atom biru itu nitrogen, gas yang paling banyak di udara. Coba tarik salah satunya.'), usai: 'Tidak bergerak! Ikatannya rangkap tiga, salah satu yang terkuat. Itu sebabnya daun tidak bisa memakainya langsung.' },
    { k: 'do', ev: 'molekul', cocok: d => d === 'NH3', t: 'Rakit amonia: 1 nitrogen, 3 hidrogen', tempat: 'molekul', titik: () => dekatAtom('N'), awal: () => zetta('Inilah bentuk nitrogen yang disukai akar: amonia. Rakit satu dari nitrogen yang masih sendirian dan tiga hidrogen.'), usai: 'Amonia! Di alam, siapa yang sanggup membuka N₂ dan merakit ini? Bakteri tertentu di dalam tanah.' },
    teka('molekul')
  ], tutup: [['oksi', 'Tukang rakitnya bernama Rhizobium. Mereka tinggal di akar. Sudah lama aku tidak mendengar kabar mereka.']] },
  { n: 'Satu Menjadi Dua', ilmu: 'Pertumbuhan bakteri, bilangan berlipat dua', pz: 'bakteri', langkah: [
    { k: 'masuk', t: 'Pergi ke akar dan tanah', tempat: 'tanah', awal: () => zetta('Petunjuknya semua ke bawah. Ayo ke akar! Lubangnya ada di kebun, atau aku bisa mengantar.', [{ t: 'Antar ke akar', fn: () => G.pergi('tanah') }, { t: 'Aku cari sendiri', g: 1 }]), usai: 'Kabut ungu. Sama persis dengan contoh dari setetes air kolam.' },
    npc('rhiza', 'Temui Rhiza', [['rhiza', 'Jangan injak aku! Oh. Kalian bukan butiran ungu.'], ['aku', 'Kamu Rhizobium? Di mana yang lain?'], ['rhiza', 'Dulu jutaan. Sekarang aku kira tinggal aku. Butiran ungu itu datang terlalu sering. Kami tidak sempat tumbuh lagi.'], ['rhiza', 'Kalau ada gula dari akar, aku bisa mulai lagi. Satu menjadi dua. Dua menjadi empat.']]),
    { k: 'ambil', b: 'gulaakar', n: 4, tempat: 'tanah', p: [[-6, 26, 2], [14, 12, 4], [26, 6, 0], [-24, 34, -2]], t: 'Kumpulkan gula dari akar' },
    { k: 'do', ev: 'beri', t: 'Beri gula kepada koloni di bintil akar', tempat: 'tanah', titik: () => G.dunia.tanah.koloni[0].p, benda: () => [{ p: G.dunia.tanah.koloni[0].p, r: 9, t: 'Beri gula', fn: () => { G.dunia.tanah.isiKoloni(0, 256); pancar('beri'); } }], usai: 'Hitung bersama: 1, 2, 4, 8, 16! Setiap kali membelah, jumlahnya berlipat dua.' },
    { k: 'do', ev: 'membelah', cocok: o => o.k === 0 && o.n >= 256, t: 'Saksikan koloni tumbuh sampai 256', tempat: 'tanah', titik: () => G.dunia.tanah.koloni[0].p, siapkan: () => { const o = G.dunia.tanah.koloni[0]; if (o.n >= 256) setTimeout(() => pancar('membelah', o), 300); else G.dunia.tanah.isiKoloni(0, 256); } },
    teka('bakteri'),
    npc('miko', 'Temui Miko si jamur mikoriza', [['miko', 'Benangku merasakan langkah kalian. Dulu benang ini menyambungkan seluruh kebun.'], ['zetta', 'Butiran ungu itu apa?'], ['miko', 'Racun hama. Sekali-sekali, kami masih sanggup mengurainya. Namun ia datang tiga kali sepekan. Yang mati lebih dulu justru para pengurainya.'], ['aku', 'Jadi kebunnya layu bukan karena ada yang jahat, tetapi karena ada yang hilang.']])
  ] },
  { n: 'Tanah yang Bernapas', ilmu: 'Memulihkan mikroba tanah', pz: 'tanah', langkah: [
    { k: 'periksa', t: 'Ambil contoh butiran racun sebagai bukti', tempat: 'tanah', titikP3: [[-30, 20, 30, 'Contoh pertama', 'Bentuknya sama dengan butiran di air kolam.'], [40, 6, 26, 'Contoh kedua', 'Di sini tidak ada satu pun bakteri yang hidup. Buktinya cukup.']], ungu: 1 },
    npc('darma', 'Tunjukkan bukti kepada Pak Darma', [['darma', 'Hah? Siapa yang bicara di dekat sepatu saya?'], ['aku', 'Kami, Pak. Racun hamanya merembes ke tanah dan air. Mikroba yang memberi makan akar ikut hilang.'], ['darma', 'Tetapi saya menyemprot supaya kebun ini selamat. Makin layu, makin sering saya semprot...'], ['zetta', 'Bapak tidak bermaksud merusak. Penyebabnya terlalu kecil untuk terlihat.'], ['darma', '...Kalau begitu, tunjukkan kepada saya cara memperbaikinya. Dari awal.']]),
    teka('tanah', 'Susun rencana delapan pekan bersama Pak Darma'),
    { k: 'do', ev: 'lepas', n: 3, t: 'Lepaskan Rhizobium di tiga bintil akar', tempat: 'tanah', titik: () => { const o = G.dunia.tanah.koloni.filter(o => !o.lepas); return o.sort((a, b) => a.p.distanceTo(G.P.pos) - b.p.distanceTo(G.P.pos))[0]?.p; }, siapkan: () => { G.dunia.tanah.koloni.forEach((o, i) => { o.lepas = i < S.hitung; G.dunia.tanah.isiKoloni(i, o.lepas ? 256 : i ? 0 : 1, true); }); }, benda: () => G.dunia.tanah.koloni.map((o, i) => ({ p: o.p, r: 9.5, t: 'Lepaskan Rhizobium', ada: () => !o.lepas, fn: () => { o.lepas = true; G.dunia.tanah.isiKoloni(i, 256); percik(o.p.clone(), '#ff9cbc', 80, 14, 1.6, 1); pancar('lepas'); } })), awal: () => zetta('Penyemprotan sudah berhenti, kompos Nenek Sari sudah ditebar. Sekarang kembalikan penghuninya. Ada tiga bintil akar yang menunggu.'), usai: 'Benang Miko menyala lagi! Semuanya tersambung.' },
    npc('darma', 'Kembali ke kebun dan temui Pak Darma', [['darma', 'Lihat! Batangnya berdiri. Daunnya... {nama}, daunnya hijau!'], ['lila', 'Ada ekor pegas! Ada kupu-kupu! Ada kutu daun, dan aku lapar!'], ['nenek', 'Nenek bilang juga apa. Pekerja kecil, hasilnya besar.'], ['darma', 'Botol itu saya simpan di gudang. Mulai besok, saya baca labelnya, saya tanam bunga untuk kepik, dan sisa sayur masuk ke tanah.'], ['zetta', 'Dan mesin pengecil bisa mengembalikan kalian ke ukuran semula. Kapan pun kalian mau.']])
  ] }
];
function dekatMk(t) { const c = Object.values(G.mk).filter(m => MAKHLUK[m.id][1] === t && !S.makhluk.includes(m.id)); return c.sort((a, b) => a.g.position.distanceTo(G.P.pos) - b.g.position.distanceTo(G.P.pos))[0]?.g.position; }
function dekatAtom(e) { const w = G.dunia.molekul; if (w.pegang) { const l = w.kelompok(w.pegang), c = w.atom.filter(a => !a.nb.length && a.e === (w.pegang.e === 'H' ? e : 'H') && !l.includes(a)); return c.sort((a, b) => a.p.distanceTo(w.pegang.p) - b.p.distanceTo(w.pegang.p))[0]?.p; } return w.atom.filter(a => a.e === e && !a.tetap && w.sisa(a) > 0).sort((a, b) => (b.nb.length - a.nb.length) * 40 + a.p.distanceTo(G.P.pos) - b.p.distanceTo(G.P.pos))[0]?.p; }
function masak() { const k = G.dunia.daun.npc.klora.p; bunyi('sihir'); for (let i = 0; i < 6; i++) setTimeout(() => { percik(k.clone(), '#bff6ff', 24, 9, 2, 1.4, -5); bunyi('tetes'); }, i * 200); runut([['klora', 'Enam karbon dioksida, enam air, sedikit cahaya... Jadi! Satu gula. Dan enam oksigen untuk kalian hirup.']]); }

/* ---------- mesin misi ---------- */
let bantu = [], kunci = 0;
G.daftarMisi = MISI; G.namaMisi = () => MISI[S.misi]?.n || 'Bermain bebas';
export const langkahKini = () => MISI[S.misi]?.langkah[S.langkah];
const beres = () => { bantu.forEach(o => { o.g?.removeFromParent(); const i = G.benda.indexOf(o); if (i >= 0) G.benda.splice(i, 1); }); bantu = []; hapusBarang(b => b.misi); G.klikNpc = null; };
const tambahBenda = o => { G.benda.push(o); bantu.push(o); };
const tandaPeriksa = (w, p, warna) => { const g = new T.Group(); g.add(new T.Mesh(cincin(1.5, .16), nyala(warna)), new T.Mesh(bola(.45, 14, 10), nyala('#fff'))); g.position.copy(p); G.dunia[w].grp.add(g); return g; };
export function mulaiLangkah(baru = true) {
  beres(); const m = MISI[S.misi]; if (!m) return tampil(); const l = langkahKini(); if (!l) return selesaiMisi(); const w = l.tempat && TEMPAT[l.tempat].w;
  if (l.k === 'ambil') l.p.slice(0, l.n - S.hitung).forEach(p => taruhBarang(l.b, w, p, { misi: 1 })); if (l.hitungAwal) S.hitung = Math.max(S.hitung, Math.min(l.n, l.hitungAwal()));
  if (l.k === 'periksa') { const d = l.organel ? Object.entries(ORGANEL).map(([k, o]) => [G.dunia.daun.pusat.clone().add(V(...o[2])), o[0], o[1], o[3] + 4.5]) : l.titikP3 ? l.titikP3.map(p => [V(p[0], p[1], p[2]), p[3], p[4], 6]) : l.titikP.map(p => [kebun(p[0], p[1], 2.4), p[2], p[3], 7]); d.forEach(([p, n, teks, r], i) => { if (i < S.hitung) return; const g = tandaPeriksa(w, l.organel ? p.clone().add(V(0, r * .72, 0)) : p, l.ungu ? '#c48cff' : '#ffd23f'); if (!l.organel && !l.ungu) g.add(rupa([[helai(5, 3, .4), '#c9b23f', [0, -2, -2.5]], [helai(4, 2.4, .5), '#b99a45', [1, -2.1, 0], [0, 2, 0]]], { b: { side: 2 } })); const o = { w, p, r, t: `Periksa ${n.toLowerCase()}`, g, putar: 1 }; o.fn = () => { G.benda.splice(G.benda.indexOf(o), 1); g.removeFromParent(); percik(p.clone(), '#ffd23f', 30, 6); bunyi('pindai'); zetta(teks); pancar('periksa', n); }; tambahBenda(o); }); }
  l.siapkan?.(); l.benda?.().forEach(o => tambahBenda({ w, ...o }));
  tampil(); if (l.k === 'masuk' && G.aktif && tempatKini() === l.tempat) return setTimeout(() => langkahKini() === l && maju(), 900); if (l.hitungAwal && S.hitung >= l.n) return setTimeout(() => langkahKini() === l && maju(), 900); if (baru) l.awal?.();
}
export function tampil() {
  const m = MISI[S.misi], l = langkahKini(); $('mN').textContent = m ? S.misi + 1 : '★'; $('mJ').textContent = m ? m.n : 'Kebun pulih'; $('mT').innerHTML = m && l ? `${l.t}${l.n > 1 || l.k === 'periksa' ? ` <em>${S.hitung} dari ${jumlah(l)}</em>` : ''}` : S.makhluk.length < 24 ? `Lengkapi 24 makhluk mikro <em>${S.makhluk.length} dari 24</em>` : S.molekul.length < 8 ? `Rakit 8 molekul <em>${S.molekul.length} dari 8</em>` : 'Semua lengkap. Bermainlah sesukamu.';
  $('mB').innerHTML = MISI.map((_, i) => `<i class="${i < S.misi ? 'a' : i === S.misi ? 'n' : ''}"></i>`).join('');
}
const jumlah = l => l.k === 'periksa' ? (l.organel ? 5 : (l.titikP || l.titikP3).length) : l.n || 1;
function tambah(n = 1) { const l = langkahKini(); S.hitung += n; simpan(); tampil(); if (S.hitung >= jumlah(l)) maju(); else bunyi('klik'); }
export function maju() {
  if (kunci) return; kunci = 1; const l = langkahKini(), m = MISI[S.misi]; beres(); const u = typeof l.usai === 'function' ? l.usai() : l.usai; if (u) { zetta(u); rasa('gembira'); } S.langkah++; S.hitung = 0; poin(12); simpan(true); kunci = 0;
  if (S.langkah < m.langkah.length) { const b = langkahKini(); tampil(); const jalan = () => { if (langkahKini() !== b) return; if ((G.dialog === 'kunci' || G.modal || G.transisi) || u && G.dialog && b.awal && G.usaiSampai > performance.now()) return setTimeout(jalan, 350); mulaiLangkah(); }; if (u) G.usaiSampai = performance.now() + 2600 + u.length * 42; mulaiSiap(b); setTimeout(jalan, u ? 900 : 250); } else selesaiMisi();
}
function mulaiSiap() { /* langkah dipasang oleh mulaiLangkah */ }
function selesaiMisi() {
  const i = S.misi, m = MISI[i]; const akhir = () => jelaskan(i, () => {
    S.misi++; S.langkah = 0; S.hitung = 0; S.gula = Math.min(100, S.gula + 30); simpan(true); lagu(); rasa('gembira', 7); papan(m.n, 'Misi selesai. Kebun sedikit lebih sehat.'); poin(40); percik(G.P.pos.clone().setY(G.P.pos.y + 2), '#ffd23f', 90, 13, 2, .9, 3); pancar('misi', i); tampil();
    if (i === 7) return setTimeout(tamat, 2600); setTimeout(() => { papan(MISI[S.misi].n, MISI[S.misi].ilmu); mulaiLangkah(); }, 3600);
  }); m.tutup ? tungguBebas(() => runut(m.tutup, akhir)) : tungguBebas(akhir);
}
const tungguBebas = f => { const c = () => G.modal || G.dialog === 'kunci' || G.transisi ? setTimeout(c, 250) : f(); setTimeout(c, 500); };
export function buka() { const l = langkahKini(); if (l?.k !== 'teka') return; tutupCakap(); bukaTeka(l.id, n => { S.bintang[S.misi] = n; simpan(); maju(); }); }
G.dengar.push((ev, d) => {
  if (ev === 'kenal' || ev === 'molekul') tampil(); const l = langkahKini(); if (!l || !G.main) return;
  if (l.k === 'ambil' && ev === 'ambil' && d.misi && d.k === l.b) return tambah(); if (l.k === 'periksa' && ev === 'periksa') return tambah(); if (l.k === 'masuk' && ev === 'tiba' && d === l.tempat) return maju();
  if (l.k === 'do' && ev === l.ev && (!l.cocok || l.cocok(d))) { if (l.hitungAwal) { S.hitung = l.hitungAwal() - 1; } tambah(); } if (ev === 'perbaiki' && S.misi === 0 && S.langkah === 2) G.barusPerbaiki = true;
});
/** Bicara dengan tokoh: dialog misi kalau gilirannya, selain itu obrolan. */
export function temui(id, obrol) { const l = langkahKini(); tambahSekali(S.temu, id); if (l?.k === 'bicara' && l.siapa === id) return runut(l.teks, () => { if (langkahKini() === l) maju(); }); if (l?.k === 'do' && l.ev === 'sapa' && l.cocok(id)) return pancar('sapa', id); obrol(id); }
/** Letak penanda. null kalau tidak ada. */
export function hitungTitik() {
  const l = langkahKini(); if (!l) return null; const t = l.tempat; if (!t) return null; const w = TEMPAT[t].w; if (G.aktif.id !== w) { if (G.aktif.id === 'makro') return G.gerbang.find(g => g.ke === t)?.pos || null; return null; }
  if (l.k === 'bicara') return G.aktif.npc[l.siapa].p; if (l.titik) return l.titik() || null; if (l.k === 'ambil') { const b = G.barang.filter(b => b.misi && b.ada); return b.sort((a, c) => a.p.distanceTo(G.P.pos) - c.p.distanceTo(G.P.pos))[0]?.p || null; } if (l.k === 'periksa') return G.benda.filter(o => bantu.includes(o)).sort((a, c) => a.p.distanceTo(G.P.pos) - c.p.distanceTo(G.P.pos))[0]?.p || null; return null;
}
G.tujuanTempat = () => langkahKini()?.tempat;
export const cekPergi = () => { const l = langkahKini(); if (l?.k === 'pergi' && G.aktif.id === TEMPAT[l.tempat].w && l.titik().distanceTo(G.P.pos) < l.r && !kunci) maju(); };
export const tekaMenunggu = () => langkahKini()?.k === 'teka' && !G.modal && !G.dialog ? buka : null;
G.petunjuk = () => {
  const l = langkahKini(); if (!l) return S.makhluk.length < 24 ? `Kebun sudah pulih! Tinggal ${24 - S.makhluk.length} makhluk yang belum tercatat. Buku catatanmu punya petunjuk tempatnya.` : 'Semua misi selesai. Kita bebas ke mana saja!'; if (l.k === 'teka') { setTimeout(buka, 100); return null; }
  const kini = tempatKini(), o = []; if (l.tempat && kini !== l.tempat) { o.push({ t: `Antar ke ${TEMPAT[l.tempat].n}`, fn: () => G.pergi(l.tempat) }); return { t: `Tugas kita: ${l.t}. Tempatnya di ${TEMPAT[l.tempat].n}, skala ${SKALA[TEMPAT[l.tempat].s].n}.`, o: [...o, { t: 'Nanti', g: 1 }] }; } return `Tugas kita: ${l.t}. Ikuti lingkaran kuning.`;
};
G.keMisi = () => { const l = langkahKini(); if (!l?.tempat) return { no: 'Tidak ada tempat khusus untuk tugas ini.' }; if (tempatKini() !== l.tempat) { G.pergi(l.tempat); return null; } const t = hitungTitik(); if (!t) return { no: 'Kita sudah di tempatnya.' }; G.lompatKe(t); return 'Sampai! Lihat di depanmu.'; };

/* ---------- tamat ---------- */
export function tamat() {
  S.tamat = true; simpan(true); lagu(); jendela('Kebun yang bernapas', b => { const j = Object.values(S.bintang).reduce((a, c) => a + c, 0), f = el('div', '', 'brs'); for (const id of [S.tokoh, 'darma', 'nenek', 'lila', 'rhiza', 'miko', 'klora']) { const p = potret(id); p.style.cssText = 'width:74px;height:74px;border-radius:50%;border:3px solid #fff;box-shadow:0 0 0 2px var(--garis)'; f.append(p); } b.append(f, el('p', `<br>Tiga bulan kemudian, Pak Darma memasang papan baru di pagar kebun: <b>"Hati-hati melangkah. Ada miliaran pekerja di bawah sini."</b>`), el('p', isiNama('Nenek Sari mengirim sepiring tempe ke Rumah & Lab. {nama} memotongnya, melihat benang putihnya, dan berbisik, "Terima kasih, ya."')), el('p', `Malam itu Zetta menatap langit. "Atom di tanah ini lahir di dalam bintang," katanya. "Jadi waktu kita menunduk melihat akar, sebenarnya kita juga sedang melihat angkasa."`), el('h3', 'Catatan petualanganmu'), el('p', `${j} dari 24 bintang. ${S.makhluk.length} dari 24 makhluk. ${S.molekul.length} dari 8 molekul.`));
    const d = el('div', '', 'brs'); d.append(el('button', 'Terus menjelajah', 'bt', () => tutupJendela()), el('button', 'Buka buku catatan', 'bt l', () => { tutupJendela(); bukaBuku(1); })); b.append(d); }, { kecil: true });
}
