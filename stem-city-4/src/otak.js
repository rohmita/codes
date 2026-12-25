// Otak Zetta: memahami kalimat. Jalur lokal selalu ada; JEV membantu bila dinyalakan.
import { KARTU, kartu } from './data/kartu.js';
import * as J from './jev.js';
import { idn } from './util.js';

export const rapi = t => String(t).toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[“”"'‘’`]/g, '').replace(/[^\p{L}\p{N}\s%/*+x×:.,^()=?-]/gu, ' ').replace(/\s+/g, ' ').trim();

/* ---------- warna, bentuk, tempat ---------- */
export const WARNA = { merah: '#e2392f', jingga: '#ff8a2b', oranye: '#ff8a2b', orange: '#ff8a2b', kuning: '#ffc926', emas: '#e0a81e', hijau: '#3fae4a', toska: '#1fb5a6', tosca: '#1fb5a6', biru: '#2f7fe0', ungu: '#8a4fd0', pink: '#f0447c', 'merah muda': '#ff7fae', putih: '#f7f7f2', hitam: '#26242e', abu: '#9aa0a8', cokelat: '#8a5a34', coklat: '#8a5a34', perak: '#c3cad6' };
export const cariWarna = t => { const k = Object.keys(WARNA).sort((a, b) => b.length - a.length).find(w => new RegExp(`\\b${w}`).test(t)); return k ? [k, WARNA[k]] : null; };
export const BENTUK = { kubus: /kubus|kotak|balok/, bola: /\bbola\b/, tabung: /tabung|silinder/, kerucut: /kerucut/, limas: /limas|piramid/, jembatan: /jembatan/, tangga: /tangga/, miring: /bidang miring|tanjakan|miring/, payung: /payung|peneduh|atap/, tenda: /tenda|kemah/, kursi: /kursi|bangku/, lampu: /lampu|lentera/, menara: /menara/, rumahburung: /rumah burung|sarang/, kincir: /kincir|turbin/, rakit: /rakit/, pagar: /pagar/, penutup: /penutup|tutup/ };
export const cariBentuk = t => Object.keys(BENTUK).find(k => BENTUK[k].test(t));
export const TEMPAT = { gerbang: /gerbang|kemah|awal|lab/, dermaga: /dermaga|sungai|sekar/, induk: /pohon induk|pohon raksasa|kanopi|bima/, bunga: /taman bunga|taman|bunga|laras/, gua: /\bgua\b|goa|karsa/, kampung: /kampung|desa|rumah|ratih/, lereng: /lereng|wira/, gunung: /pos gunung|gunung|intan/, rawa: /rawa/, curug: /curug|air terjun/, puncak: /puncak/ };
const angkaKata = { satu: 1, sebuah: 1, dua: 2, tiga: 3, empat: 4, lima: 5, enam: 6, tujuh: 7, delapan: 8, sembilan: 9, sepuluh: 10 };
export const cariAngka = t => { const m = t.match(/\b\d+\b/); if (m) return +m[0]; for (const k in angkaKata) if (new RegExp(`\\b${k}\\b`).test(t)) return angkaKata[k]; return null; };

/* ---------- kemampuan: urutan menentukan yang lebih dulu dicocokkan ---------- */
export const KEMAMPUAN = [
  { id: 'normal', n: 'Kembali biasa', k: 'Seru', c: 'kembalikan seperti semula', d: 'mengembalikan semuanya seperti biasa', re: /kembali(kan)? (seperti )?(semula|biasa|normal)|normalkan|reset|batalkan semua|hentikan semua/ },
  { id: 'petunjuk', n: 'Petunjuk misi', k: 'Mencari tahu', c: 'aku harus apa?', d: 'memberi petunjuk langkah misi berikutnya', re: /(harus|mesti|perlu) (apa|ngapain|ke ?mana)|petunjuk|bingung|langkah (berikut|selanjut)|misi (apa|berikut)|tujuan(ku)? (apa|di ?mana)|gimana (caranya )?(lanjut|terus)|ngapain (lagi|sekarang)/ },
  { id: 'cerah', n: 'Cerah', k: 'Langit dan waktu', c: 'cerahkan langit', d: 'menghentikan hujan, salju, atau kabut', re: /cerah|(hentikan|stop|berhenti|matikan|hilangkan|usir|redakan|sudahi).{0,14}(hujan|kabut|badai|salju|angin|petir)|(hujan|kabut|badai|salju).{0,8}(berhenti|stop|hilang|reda)/ },
  { id: 'pelangi', n: 'Pelangi', k: 'Langit dan waktu', c: 'munculkan pelangi', d: 'memunculkan pelangi', re: /pelangi/ },
  { id: 'badai', n: 'Badai petir', k: 'Langit dan waktu', c: 'datangkan badai petir', d: 'mendatangkan badai petir', re: /badai|petir|kilat|guntur/ },
  { id: 'salju', n: 'Salju', k: 'Langit dan waktu', c: 'aku mau salju', d: 'menurunkan salju', re: /salju|bekukan/ },
  { id: 'hujan', n: 'Hujan', k: 'Langit dan waktu', c: 'turunkan hujan', d: 'menurunkan hujan, menyiram, menyejukkan dari langit', re: /hujan|gerimis|siram|sirami/ },
  { id: 'kabut', n: 'Kabut', k: 'Langit dan waktu', c: 'munculkan kabut', d: 'memunculkan kabut', re: /kabut/ },
  { id: 'angin', n: 'Angin', k: 'Langit dan waktu', c: 'tiupkan angin kencang', d: 'meniupkan angin', re: /angin/ },
  { id: 'waktu', n: 'Siang, malam, pagi, senja', k: 'Langit dan waktu', c: 'jadikan malam', d: 'mengubah waktu menjadi pagi, siang, senja, atau malam; membuat gelap atau terang', re: /\b(malam|siang|pagi|subuh|senja|sore|magrib|fajar)(kan)?\b|matahari (terbit|terbenam)|gelapkan|terangkan langit/ },
  { id: 'tulis', n: 'Tulisan kunang-kunang', k: 'Seru', c: 'tulis HALO di langit', d: 'menulis kata di langit dengan kunang-kunang', re: /\btulis(kan)?\b/ },
  { id: 'termal', n: 'Lensa panas', k: 'Mencari tahu', c: 'nyalakan lensa panas', d: 'melihat panas tubuh hewan dengan kamera panas', re: /(lensa|kamera|lihat|mode|penglihatan).{0,10}(panas|termal|thermal)|termal|thermal|inframerah/ },
  { id: 'akar', n: 'Lensa akar', k: 'Mencari tahu', c: 'perlihatkan jaringan akar', d: 'melihat jaringan akar dan jamur di bawah tanah', re: /(lensa|lihat|perlihatkan|tampilkan|tunjukkan|jaringan).{0,14}akar|bawah tanah|jaringan jamur/ },
  { id: 'hologram', n: 'Hologram', k: 'Mencari tahu', c: 'tampilkan DNA', d: 'menampilkan hologram: DNA, sel, jantung, daun, molekul air, tata surya, jaring makanan', re: /hologram|(tampilkan|perlihatkan|tunjukkan|lihatkan|lihat).{0,12}(dna|sel|jantung|daun|stomata|molekul|tata surya|planet|bumi|jaring|rantai)/ },
  { id: 'kendaraan', n: 'Kendaraan', k: 'Jalan dan gerak', c: 'panggil jip', d: 'memanggil kendaraan: jip, perahu, capung terbang, papan daun, gajah robot', re: /kendaraan|\b(jip|jeep|mobil|perahu|kapal|boat|capung|helikopter|pesawat|papan|skateboard|motor)\b|gajah robot|robot gajah/ },
  { id: 'panggil', n: 'Panggil satwa', k: 'Mencari tahu', c: 'panggil gajah', d: 'menirukan suara hewan untuk memanggil hewan tertentu', re: /(panggil|undang|tiru|ajak).{0,16}(hewan|satwa|burung|gajah|harimau|orang ?utan|monyet|katak|kodok|kupu|lebah|kancil|badak|tapir|beruang|owa|rangkong|elang|bekantan|berang|kunang|kelelawar|kura|biawak|raja udang|induk|suara)/ },
  { id: 'layang', n: 'Sayap layang', k: 'Jalan dan gerak', c: 'beri aku sayap', d: 'memberi sayap untuk melayang dari tempat tinggi', re: /sayap|melayang|paralayang|glider|aku (mau |ingin |pengen )?terbang/ },
  { id: 'gravitasi', n: 'Gravitasi', k: 'Jalan dan gerak', c: 'gravitasi seperti di Bulan', d: 'membuat gravitasi ringan, normal, atau berat', re: /gravitasi|lompat(an)?(ku)? (tinggi|jauh)|\bringan(kan)?\b/ },
  { id: 'cepat', n: 'Lari kilat', k: 'Jalan dan gerak', c: 'buat aku lari cepat', d: 'membuat pemain berlari sangat cepat', re: /lari.{0,10}(cepat|kilat|kencang)|kilat aku|percepat aku/ },
  { id: 'ukuran', n: 'Ukuran tubuh', k: 'Jalan dan gerak', c: 'jadikan aku sekecil semut', d: 'mengubah ukuran tubuh pemain menjadi raksasa atau sekecil semut', re: /raksasa|semut|(kecil|besar)(kan)? (aku|badan|tubuh)|(aku|badanku|tubuhku).{0,14}(kecil|besar|mini|jumbo)|mengecil|membesar/ },
  { id: 'lambat', n: 'Gerak lambat', k: 'Jalan dan gerak', c: 'lambatkan waktu', d: 'memperlambat waktu', re: /lambat|slow ?mo/ },
  { id: 'pindah', n: 'Pindah tempat', k: 'Jalan dan gerak', c: 'antar aku ke gua', d: 'mengantar pemain ke suatu tempat', re: /\b(antar|bawa|teleport|pindah(kan)?|pergi|ayo|menuju|lompat)\b.{0,16}\b(ke|menuju)\b|^ke [a-z ]{3,24}$/ },
  { id: 'warna', n: 'Ganti warna', k: 'Membuat dan mengubah', c: 'ganti warna bajuku jadi ungu', d: 'mengganti warna baju, kerudung, kendaraan, Zetta, langit, atau cetakan', re: /warna(i|kan)?|\bcat\b|(jadi|jadikan|ubah|ganti).{0,24}(merah|jingga|oranye|orange|kuning|emas|hijau|toska|tosca|biru|ungu|pink|putih|hitam|abu|cokelat|coklat|perak)/ },
  { id: 'perbaiki', n: 'Perbaiki mesin', k: 'Membuat dan mengubah', c: 'perbaiki mesin ini', d: 'memperbaiki mesin atau robot yang rusak', re: /perbaik|betulkan|benerin|reparasi|servis|hidupkan mesin/ },
  { id: 'hapus', n: 'Hapus cetakan', k: 'Membuat dan mengubah', c: 'hapus semua cetakan', d: 'menghapus benda yang dicetak', re: /hapus|buang cetak|hilangkan (cetakan|benda)/ },
  { id: 'tanam', n: 'Tanam pohon', k: 'Membuat dan mengubah', c: 'tanam pohon di sini', d: 'menanam pohon, bibit, atau menumbuhkan tumbuhan', re: /tanam|tumbuhkan|\bbibit\b|buat(kan)? (sebuah |satu )?pohon/ },
  { id: 'bersih', n: 'Bersihkan', k: 'Membuat dan mengubah', c: 'bersihkan tempat ini', d: 'membersihkan sampah, daun kering, atau air kotor', re: /bersih(kan|in)?|singkirkan|sapu/ },
  { id: 'angkat', n: 'Angkat benda', k: 'Membuat dan mengubah', c: 'angkat benda itu', d: 'mengangkat atau memindahkan benda dengan sinar', re: /\bangkat|sinar traktor|pindahkan (benda|batu|bara|sarang|kotak)/ },
  { id: 'magnet', n: 'Tarik benih', k: 'Membuat dan mengubah', c: 'tarik benih cahaya', d: 'menarik benih cahaya di sekitar', re: /tarik|magnet|kumpulkan benih/ },
  { id: 'senter', n: 'Senter', k: 'Seru', c: 'nyalakan senter', d: 'menyalakan atau mematikan senter', re: /senter|(nyalakan|hidupkan|beri|butuh) (cahaya|lampumu)|terangi/ },
  { id: 'cetak', n: 'Cetak 3D', k: 'Membuat dan mengubah', c: 'buat 3 kubus merah', d: 'mencetak benda 3D: kubus, bola, tangga, jembatan, bidang miring, payung, tenda, lampu, kincir', re: /\b(buat|buatkan|bikin|bikinkan|cetak|bangun|ciptakan|print)\b/, butuh: t => cariBentuk(t) || /\b(cetak|print)\b/.test(t) },
  { id: 'ukur', n: 'Ukur', k: 'Mencari tahu', c: 'berapa tinggi pohon itu?', d: 'mengukur tinggi pohon, ketinggian tempat, suhu, jarak, atau kecepatan', re: /berapa (tinggi|suhu|jauh|jarak|kecepatan|derajat)|\bukur\b|ketinggian(ku)?( sekarang)?$|suhu (di sini|sekarang)/ },
  { id: 'pindai', n: 'Pindai', k: 'Mencari tahu', c: 'apa itu di depanku?', d: 'mengenali benda, hewan, atau tumbuhan di dekat pemain', re: /pindai|scan|apa (itu|ini|benda|yang ada).{0,14}(depan|sini|situ|dekat)|^(itu|ini) apa|^apa (itu|ini)$|(pohon|hewan|benda|bunga) apa (itu|ini)/ },
  { id: 'teka', n: 'Teka-teki', k: 'Mencari tahu', c: 'beri aku teka-teki', d: 'memberi teka-teki atau soal', re: /teka|tebak|kuis|\bsoal\b|uji aku|tantang/ },
  { id: 'foto', n: 'Ambil foto', k: 'Seru', c: 'ambil foto', d: 'mengambil foto layar', re: /\bfoto|selfie|potret|screenshot/ },
  { id: 'musik', n: 'Musik rimba', k: 'Seru', c: 'mainkan musik', d: 'memainkan atau mematikan musik', re: /musik|\blagu\b/ },
  { id: 'menari', n: 'Menari', k: 'Seru', c: 'ayo menari', d: 'menari bersama', re: /menari|\bjoget|dansa/ },
];
export const kemampuan = id => KEMAMPUAN.find(k => k.id === id);
const TANYA = /^(apa|apakah|kenapa|mengapa|kok|bagaimana|gimana|siapa|kapan|di ?mana|dari mana|berapa|jelaskan|ceritakan|apa sih|bisakah|benarkah|sebutkan|mana)\b|\b(kenapa|mengapa|bagaimana cara|itu apa|artinya|maksudnya)\b/;
const AJAK = /^(tolong|coba|ayo|bisa(kah)?( kamu)?|zetta|hey|hai|aku (mau|ingin|pengen|minta)|minta|yuk|bantu)\s+/;
export const bersihAjak = t => { let a = t, b; do { b = a; a = a.replace(AJAK, ''); } while (a !== b && a); return a || t; };

/** Cari kemampuan dari kata kunci. Mengembalikan {id, yakin} atau null. */
export function cariKemampuan(teks) {
  const t = rapi(teks).replace(/\?/g, ''), u = bersihAjak(t), tanya = TANYA.test(u);
  for (const k of KEMAMPUAN) {
    if (!k.re.test(u)) continue; if (k.butuh && !k.butuh(u)) continue;
    if (tanya && !['petunjuk', 'ukur', 'pindai'].includes(k.id)) return null;
    return { id: k.id, yakin: u.split(' ').length <= 7 ? 0.95 : 0.7 };
  }
  return null;
}

/* ---------- mencari kartu ilmu ---------- */
const HENTI = new Set('apa apakah kenapa mengapa kok bagaimana gimana siapa kapan mana dimana di ke dari dan yang itu ini ya sih dong deh kan bisa ada adalah untuk pada dengan aku kamu kita dia nya sebuah jelaskan ceritakan tentang tolong zetta kalau jika lebih sangat para oleh cara sebutkan berapa saja punya jadi seperti'.split(' '));
export const akarKata = w => { let s = w; if (s.length > 5) s = s.replace(/(kah|lah|nya|kan|an|i)$/, ''); if (s.length > 5) s = s.replace(/^(meng|meny|mem|men|ber|ter|per|di|pe|se)/, ''); return s; };
const pecah = t => rapi(t).replace(/[^\p{L}\p{N}\s]/gu, ' ').split(/\s+/).filter(w => w.length > 1 && !HENTI.has(w)).map(akarKata).filter(w => w.length > 1);
const IDX = KARTU.map(k => ({ k, w: new Set(pecah(k.kata + ' ' + k.judul)), j: new Set(pecah(k.judul)) })), DF = {};
for (const i of IDX) for (const w of i.w) DF[w] = (DF[w] || 0) + 1;
const cocok = (a, b) => a === b || (a.length > 4 && b.length > 4 && (a.startsWith(b) || b.startsWith(a)));
export function cariKartu(teks, n = 5) {
  const q = pecah(teks); if (!q.length) return [];
  return IDX.map(({ k, w, j }) => { let s = 0, m = 0; for (const a of q) for (const b of w) if (cocok(a, b)) { const f = Math.log(1 + KARTU.length / DF[b]); s += f * (j.has(b) ? 1.35 : 1); m++; break; } return { k, s: s * (0.45 + 0.55 * m / q.length), m, q: q.length }; }).filter(x => x.s > 0).sort((a, b) => b.s - a.s).slice(0, n);
}

/* ---------- berhitung dengan pecahan ---------- */
const fpb = (a, b) => { a = Math.abs(a); b = Math.abs(b); while (b) [a, b] = [b, a % b]; return a || 1; };
const R = (n, d = 1) => { if (d < 0) { n = -n; d = -d; } const g = fpb(n, d); return { n: n / g, d: d / g }; };
export function hitung(teks) {
  let t = ' ' + rapi(teks).replace(/\?/g, ' ') + ' ';
  let m = t.match(/\b(fpb|kpk)\b\D*(\d+)\D+(\d+)/); if (m) { const a = +m[2], b = +m[3]; if (!a || !b || a > 1e9 || b > 1e9) return null; const g = fpb(a, b), h = m[1] === 'fpb' ? g : a / g * b; return { hasil: idn(h), cara: m[1] === 'fpb' ? `Bilangan terbesar yang membagi ${a} dan ${b} adalah ${g}.` : `KPK = ${a} x ${b} : FPB. FPB-nya ${g}, jadi ${idn(a * b)} : ${g} = ${idn(h)}.` }; }
  m = t.match(/akar (?:kuadrat )?(?:dari )?(\d+(?:[.,]\d+)?)\s*$/); if (m) { const a = +m[1].replace(',', '.'), h = Math.sqrt(a); return { hasil: idn(h, 3), cara: Number.isInteger(h) ? `${h} x ${h} = ${a}.` : `Di antara ${Math.floor(h)} dan ${Math.ceil(h)}, karena ${Math.floor(h)} x ${Math.floor(h)} = ${Math.floor(h) ** 2} dan ${Math.ceil(h)} x ${Math.ceil(h)} = ${Math.ceil(h) ** 2}.` }; }
  m = t.match(/(\d+(?:[.,]\d+)?)\s*(?:%|persen)\s*(?:dari|x|kali)?\s*(\d+(?:[.,]\d+)?)/); if (m) { const a = +m[1].replace(',', '.'), b = +m[2].replace(',', '.'); return { hasil: idn(a * b / 100, 3), cara: `${idn(a, 3)} per seratus dikali ${idn(b, 3)}: ${idn(a * b, 3)} : 100.` }; }
  t = t.replace(/\bditambah\b|\btambah\b|\bplus\b/g, '+').replace(/\bdikurangi?\b|\bkurangi?\b|\bminus\b/g, '-').replace(/\bdikali(kan)?\b|\bkali\b|×/g, '*').replace(/(\d|\))\s*x\s*(?=[\d(])/g, '$1*').replace(/\bdibagi\b|\bbagi\b|÷/g, ':').replace(/\bpangkat\b/g, '^').replace(/\bkuadrat\b/g, '^2').replace(/(\d)\.(?=\d{3}(\D|$))/g, '$1').replace(/(\d),(\d)/g, '$1.$2');
  m = t.match(/[\d(][\d\s.+\-*:/^()]*[\d)]/); if (!m) return null; const e = m[0].replace(/\s+/g, ''); if (!/[+\-*:/^]/.test(e) || e.length > 60) return null;
  const sisa = t.replace(m[0], ' ').replace(/\b(berapa|hitung(lah|kan)?|hasil(nya)?|dari|itu|sama dengan|zetta|tolong|coba|ya|sih|adalah|kalau|jadi|apa)\b|[=.,:]/g, ' ').trim(); if (sisa.split(/\s+/).filter(Boolean).length > 2) return null;
  let i = 0; const batas = v => { if (Math.abs(v.n) > 1e12 || v.d > 1e9 || !Number.isFinite(v.n)) throw 0; return v; };
  const num = () => { if (e[i] === '-') { i++; const a = num(); return R(-a.n, a.d); } if (e[i] === '(') { i++; const a = sum(); if (e[i++] !== ')') throw 0; return a; } const q = /^\d+(\.\d+)?/.exec(e.slice(i)); if (!q) throw 0; i += q[0].length; const dp = (q[1] || '.').length - 1; return R(Math.round(+q[0] * 10 ** dp), 10 ** dp); };
  const pow = () => { const a = num(); if (e[i] === '^') { i++; const b = pow(); if (b.d !== 1 || Math.abs(b.n) > 30) throw 0; const p = Math.abs(b.n); return batas(b.n < 0 ? R(a.d ** p, a.n ** p) : R(a.n ** p, a.d ** p)); } return a; };
  const mul = () => { let a = pow(); while ('*:/'.includes(e[i]) && e[i]) { const o = e[i++], b = pow(); if (o !== '*' && b.n === 0) throw 'nol'; a = batas(o === '*' ? R(a.n * b.n, a.d * b.d) : R(a.n * b.d, a.d * b.n)); } return a; };
  const sum = () => { let a = mul(); while ('+-'.includes(e[i]) && e[i]) { const o = e[i++], b = mul(); a = batas(R(a.n * b.d + (o === '+' ? 1 : -1) * b.n * a.d, a.d * b.d)); } return a; };
  try {
    const h = sum(); if (i < e.length) return null; let cara = '';
    const f = e.match(/^(\d+)\/(\d+)([+-])(\d+)\/(\d+)$/);
    if (f) { const [a, b, c, d] = [+f[1], +f[2], +f[4], +f[5]], k = b * d / fpb(b, d); cara = b === d ? `Penyebutnya sudah sama, jadi hitung pembilangnya: ${a} ${f[3]} ${c}.` : `Samakan penyebut menjadi ${k}: ${a * k / b}/${k} ${f[3]} ${c * k / d}/${k}.`; }
    else if (/^\d+\*\d+$/.test(e)) { const [a, b] = e.split('*').map(Number); if (b > 10 && b < 1000 && a < 10000) { const p = Math.floor(b / 10) * 10; if (b - p) cara = `Pecah ${b}: ${a} x ${p} = ${idn(a * p)}, lalu ${a} x ${b - p} = ${idn(a * (b - p))}. Jumlahkan.`; } }
    else if (/[*:/]/.test(e) && /[+-]/.test(e) && !e.includes('(')) cara = 'Kali dan bagi dikerjakan dulu, baru tambah dan kurang.';
    const des = h.n / h.d, hasil = h.d === 1 ? idn(h.n) : `${h.n}/${h.d}` + (h.d < 1e4 ? ` atau sekitar ${idn(des, 3)}` : '');
    return { hasil: h.d > 1e4 ? idn(des, 4) : hasil, cara, nilai: des };
  } catch (x) { return x === 'nol' ? { hasil: 'tidak terdefinisi', cara: 'Kita tidak bisa membagi dengan nol. Tidak ada bilangan yang dikali 0 menghasilkan selain 0.' } : null; }
}

/* ---------- keselamatan ---------- */
const BAHAYA = /bunuh diri|ingin mati|pengen mati|mau mati aja|menyakiti diri|melukai diri|aku (di|sering di|selalu di)(pukul|siksa|ancam|lecehkan|bully|rundung|tendang)|(ayah|ibu|papa|mama|om|paman|guru|kakak|teman)(ku)?.{0,14}(memukul|mukul|menyiksa|mengancam|melecehkan)|sentuh.{0,16}(badanku|tubuhku|kemaluan)|disentuh.{0,12}(paksa|orang)|takut pulang/;
export const adaBahaya = t => BAHAYA.test(rapi(t));
export const PESAN_AMAN = 'Terima kasih sudah bercerita. Itu berani sekali, dan itu bukan salahmu. Aku robot di dalam gim, jadi aku tidak bisa datang menolong. Tolong ceritakan sekarang kepada orang dewasa yang kamu percaya. Kamu juga bisa menelepon SAPA 129. Kalau sedang dalam bahaya, telepon 112.';
const KASAR = /\b(bodoh|goblok|tolol|bego|jelek|anjing|bangsat|idiot|kampret)\b/;

/* ---------- obrolan ---------- */
const OBROL = [
  [/^(hai|halo|hello|hi|hei|assalam|selamat (pagi|siang|sore|malam)|pagi|met)/, 'sapa'], [/terima ?kasih|makasih|thanks/, 'makasih'], [/apa kabar|kabarmu|gimana kabar|kamu (lagi|sedang) (apa|ngapain)|lagi apa/, 'kabar'], [/siapa (kamu|namamu|dirimu|zetta)|kamu siapa|namamu/, 'siapa'], [/(bisa|dapat) (apa|ngapain)|kemampuanmu|kamu bisa/, 'bisa'], [/lucu|keren|hebat|pintar|sayang|suka kamu|cinta|terbaik/, 'puji'], [/sedih|kecewa|gagal|susah|capek|lelah|takut|menyerah|kesal/, 'sedih'], [/bosan|bosen/, 'bosan'], [/lelucon|lucu dong|humor|melucu|cerita lucu/, 'lelucon'], [/dadah|bye|sampai jumpa|selamat tinggal/, 'dadah'], [/pembuat|pencipta|siapa yang (buat|bikin|mem)|pengembang/, 'pembuat'], [/kamu (robot|manusia|ai|hidup)/, 'robot'],
];
export const cariObrol = t => { const u = rapi(t); if (KASAR.test(u)) return 'kasar'; const f = OBROL.find(o => o[0].test(u)); return f ? f[1] : null; };
export const JENIS_OBROL = { sapa: 'Menyapa', makasih: 'Berterima kasih', kabar: 'Menanyakan kabar', siapa: 'Menanyakan nama atau siapa Zetta', bisa: 'Menanyakan apa saja kemampuan Zetta', puji: 'Memuji', sedih: 'Sedih, lelah, takut, atau ingin menyerah saat bermain', bosan: 'Bosan', lelucon: 'Minta lelucon', dadah: 'Pamit', pembuat: 'Menanyakan pembuat gim', robot: 'Menanyakan apakah Zetta robot atau AI', kasar: 'Mengejek atau berkata kasar', lain: 'Tidak termasuk di atas' };

/**
 * Pahami satu kalimat. Hasil: {jenis:'bahaya'|'hitung'|'aksi'|'kartu'|'obrol'|'pilih'|'takTahu', ...}
 */
export async function pahami(teks) {
  if (adaBahaya(teks)) return { jenis: 'bahaya' };
  const h = hitung(teks); if (h) return { jenis: 'hitung', ...h };
  const a = cariKemampuan(teks), ob = cariObrol(teks), kk = cariKartu(teks, 12), tanya = TANYA.test(bersihAjak(rapi(teks)));
  const pendek = rapi(teks).split(' ').length <= 4;
  const lokal = () => {
    if (a && !tanya) return { jenis: 'aksi', id: a.id };
    if (a) return { jenis: 'aksi', id: a.id };
    if (ob && (!tanya || ['siapa', 'kabar', 'bisa', 'robot', 'pembuat'].includes(ob))) return { jenis: 'obrol', id: ob };
    const b = kk[0]; if (b && b.s > 1.7) { if (kk[1] && kk[1].s > b.s * 0.93 && b.m < 2) return { jenis: 'pilih', kartu: kk.slice(0, 3).map(x => x.k.id) }; return { jenis: 'kartu', id: b.k.id }; }
    if (b && b.s > 0.9) return { jenis: 'pilih', kartu: kk.slice(0, 3).map(x => x.k.id) };
    if (ob) return { jenis: 'obrol', id: ob };
    return { jenis: 'takTahu' };
  };
  if (!J.aktif() || (a && a.yakin > 0.9 && !tanya && pendek)) return lokal();
  const aksi = Object.fromEntries(KEMAMPUAN.map(k => [k.id, k.d])); aksi.bukan = 'Bukan permintaan aksi: pertanyaan pelajaran, cerita, atau obrolan';
  const kt = Object.fromEntries(KARTU.map(k => [k.id, `${k.judul}: ${k.kata.split(' ').slice(0, 7).join(' ')}`])); kt.tidak_ada = 'Bukan pertanyaan pelajaran, atau tidak ada kartu yang menjawabnya';
  const r = await J.tanya(`Permainan belajar di hutan. Seorang anak berkata kepada robot Zetta: "${J.samar(teks)}"`, {
    aksi: J.pilih('Kemampuan mana yang diminta anak supaya dilakukan Zetta di dalam gim?', aksi),
    kartu: J.pilih('Kartu pelajaran mana yang menjawab pertanyaan anak?', kt),
    obrol: J.pilih('Kalau ini obrolan, jenis obrolan apa?', JENIS_OBROL),
    bahaya: J.ya('Apakah anak menceritakan bahaya nyata pada dirinya di dunia nyata?', 'Anak disakiti, diancam, dilecehkan, atau ingin melukai diri', 'Bermain, belajar, bercanda, atau bicara tentang isi gim'),
  });
  if (!r) return { ...lokal(), jevGagal: J.status.galat };
  const c = k => (r[k] ? r[k].confidence || 0 : 0);
  if (r.bahaya && r.bahaya.value === true && c('bahaya') >= 60) return { jenis: 'bahaya' };
  const A = r.aksi && r.aksi.value !== 'bukan' && kemampuan(r.aksi.value) ? r.aksi.value : null, C = r.kartu && kartu(r.kartu.value) ? r.kartu.value : null, O = r.obrol && r.obrol.value !== 'lain' ? r.obrol.value : null;
  if (A && c('aksi') >= 62 && !(C && c('kartu') > c('aksi') && tanya)) return { jenis: 'aksi', id: A, jev: c('aksi') };
  if (C && c('kartu') >= 50) return { jenis: 'kartu', id: C, jev: c('kartu') };
  if (O && c('obrol') >= 60) return { jenis: 'obrol', id: O, jev: c('obrol') };
  if (A && c('aksi') >= 30) return { jenis: 'pilih', aksi: [A], kartu: C ? [C] : [], jev: c('aksi') };
  if (C) return { jenis: 'pilih', kartu: [...new Set([C, ...kk.slice(0, 2).map(x => x.k.id)])], jev: c('kartu') };
  return lokal();
}

/** Nilai penjelasan. g: [{g, kata:[...]}]. Hasil {ada:[bool], jev} */
export const cekKata = (teks, g) => { const t = rapi(teks); return g.kata.every(k => new RegExp(k.split('|').map(w => w.replace(/[.*+?^${}()[\]\\]/g, '\\$&')).join('|')).test(t)); };
export async function nilai(soal, teks, g) {
  const lok = g.map(x => cekKata(teks, x)); if (lok.every(Boolean) || !J.aktif()) return { ada: lok, jev: false };
  const q = {}; g.forEach((x, i) => { q['g' + i] = J.ya(`Apakah jawaban anak memuat gagasan ini: "${x.g}"? Kata-katanya boleh berbeda.`, 'Gagasan itu ada, walau bahasanya sederhana', 'Gagasan itu belum ada, keliru, atau jawabannya tidak nyambung'); });
  const r = await J.tanya(JSON.stringify({ pertanyaan: soal, jawaban_anak: J.samar(teks) }), q);
  if (!r) return { ada: lok, jev: false };
  return { ada: g.map((_, i) => lok[i] || (r['g' + i] && r['g' + i].value === true && r['g' + i].confidence >= 60)), jev: true };
}
/** Nilai ide untuk kasus terbuka. Hasil: id kemampuan, 'unik', 'bahaya', atau null */
export async function nilaiIde(kasus, teks) {
  const a = cariKemampuan(teks); if (a && kasus.s[a.id]) return { id: a.id };
  if (a && a.id === 'waktu') { const w = /malam|gelap/.test(rapi(teks)) ? 'malam' : 'siang'; if (kasus.s[w]) return { id: w }; }
  const t = rapi(teks); for (const [k, re] of [['cetak', /tangga|jembatan|papan|tali|bidang|penutup|payung|menara|kayu/], ['kendaraan', /perahu|jip|tarik|naik/], ['senter', /cahaya|lampu|terang/], ['panggil', /suara|teriak|panggil|bunyi|peluit/], ['angkat', /gendong|pindah|bawa|ambil/], ['hujan', /air|siram/], ['tanam', /pohon/]]) if (kasus.s[k] && re.test(t)) return { id: k };
  if (!J.aktif()) return null;
  const opsi = Object.fromEntries(Object.keys(kasus.s).map(k => [k, (kemampuan(k) || { d: k === 'malam' ? 'menjadikan malam' : k === 'siang' ? 'menjadikan siang' : k }).d])); opsi.lain = 'Ide lain di luar daftar';
  const r = await J.tanya(JSON.stringify({ masalah: kasus.kata, tujuan: kasus.tujuan, ide_anak: J.samar(teks) }), { cara: J.pilih('Ide anak paling dekat dengan cara mana?', opsi), masuk: J.ya('Apakah ide anak masuk akal untuk mencapai tujuan itu?', 'Ide jelas dan kemungkinan besar berhasil', 'Tidak jelas, tidak nyambung, atau tidak akan berhasil'), aman: J.ya('Apakah ide itu aman bagi hewan, orang, dan hutan?', 'Aman', 'Bisa menyakiti atau merusak') });
  if (!r) return null; if (r.aman && r.aman.value === false && r.aman.confidence > 70) return { id: 'bahaya', jev: r.aman.confidence };
  if (r.cara && kasus.s[r.cara.value] && r.cara.confidence >= 55) return { id: r.cara.value, jev: r.cara.confidence };
  if (r.masuk && r.masuk.value === true && r.masuk.confidence >= 65) return { id: 'unik', jev: r.masuk.confidence }; return null;
}
export async function nilaiTeka(t, teks) {
  const u = rapi(teks); if (t.kata.split(' ').some(k => new RegExp(`(^|\\W)${k}`).test(u)) || u === rapi(t.op[0])) return { benar: true };
  const r = await J.tanya(JSON.stringify({ teka_teki: t.q, kunci: t.op[0], jawaban_anak: J.samar(teks) }), { b: J.ya('Apakah jawaban anak sama artinya dengan kunci?', 'Sama artinya, boleh salah eja sedikit', 'Berbeda dari kunci') });
  return { benar: !!(r && r.b && r.b.value === true && r.b.confidence >= 65), jev: !!r };
}
/** Tanggapan tokoh */
export async function pahamiNpc(npc, teks) {
  if (adaBahaya(teks)) return { jenis: 'bahaya' }; const h = hitung(teks); if (h) return { jenis: 'hitung', ...h };
  const u = rapi(teks), kk = cariKartu(teks, 6).filter(x => x.s > 1.2), ob = cariObrol(teks);
  const lok = () => { if (/cerita|kisah|dulu|pengalaman/.test(u)) return { jenis: 'cerita' }; if (/kerja|tugas|ngapain|sedang apa|lagi apa/.test(u)) return { jenis: 'kerjaan' }; if (/saran|nasihat|tips/.test(u)) return { jenis: 'saran' }; if (ob === 'kabar') return { jenis: 'kabar' }; if (ob === 'sapa') return { jenis: 'sapa' }; if (kk[0]) return { jenis: 'kartu', id: kk[0].k.id }; if (ob) return { jenis: ob === 'siapa' ? 'kerjaan' : ob }; return { jenis: 'takTahu' }; };
  if (!J.aktif()) return lok();
  const kt = Object.fromEntries([...new Set([...npc.kartu, ...kk.map(x => x.k.id)])].map(id => [id, kartu(id).judul + ': ' + kartu(id).kata.split(' ').slice(0, 6).join(' ')])); kt.tidak_ada = 'Bukan pertanyaan pelajaran atau tidak ada kartu yang cocok';
  const r = await J.tanya(`Seorang anak berbicara kepada ${npc.nama}, ${npc.kerja}, di hutan. Anak berkata: "${J.samar(teks)}"`, { t: J.pilih('Tanggapan apa yang paling cocok?', { sapa: 'Membalas sapaan', kabar: 'Menjawab kabar', cerita: 'Bercerita tentang pengalaman hidupnya', kerjaan: 'Menjelaskan siapa dia dan pekerjaannya', saran: 'Memberi nasihat atau semangat', makasih: 'Membalas ucapan terima kasih', puji: 'Membalas pujian', kasar: 'Menegur kata kasar dengan lembut', pelajaran: 'Menjawab pertanyaan sains atau matematika', lain: 'Tidak ada yang cocok' }), kartu: J.pilih('Kartu pelajaran mana yang menjawab?', kt), bahaya: J.ya('Apakah anak menceritakan bahaya nyata pada dirinya?', 'Disakiti, diancam, atau ingin melukai diri', 'Bermain atau belajar biasa') });
  if (!r) return lok(); if (r.bahaya && r.bahaya.value === true && r.bahaya.confidence >= 60) return { jenis: 'bahaya' };
  if (r.kartu && kartu(r.kartu.value) && r.kartu.confidence >= 50 && (r.t.value === 'pelajaran' || r.kartu.confidence > r.t.confidence)) return { jenis: 'kartu', id: r.kartu.value, jev: r.kartu.confidence };
  if (r.t && !['lain', 'pelajaran'].includes(r.t.value) && r.t.confidence >= 45) return { jenis: r.t.value, jev: r.t.confidence }; return lok();
}
