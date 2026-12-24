// Otak Zetta: JEV memahami ucapan -> gim bertindak. Bila JEV tidak tersedia, pencocok kata kunci lokal mengambil alih.
import { TOPIK, topik } from './knowledge.js';

export const JEV_URL = 'https://taraka.id/api/jev.php';
export const ai = { aktif: true, jeda: 0, panggilan: 0, ms: 0, status: 'siap', onStatus: () => {} };
const setStatus = s => { ai.status = s; ai.onStatus(s); };
const tunggu = ms => new Promise(r => setTimeout(r, ms));

/** Buang data pribadi sebelum teks keluar dari perangkat. */
export const bersihkan = s => String(s).slice(0, 300)
  .replace(/\S+@\S+\.\S+/g, '[email]').replace(/(?:\+?62|0)8[\d\s-]{7,}/g, '[nomor]').replace(/\d{9,}/g, '[angka]');

/** Panggil JEV. Melempar galat bila gagal; pemanggil wajib punya cadangan lokal. */
export async function jev(state, questions, { batas = 6500 } = {}) {
  if (!ai.aktif) throw new Error('AI dimatikan');
  if (Date.now() < ai.jeda) throw new Error('JEV sedang jeda');
  const t0 = performance.now();
  for (let ke = 1; ; ke++) {
    const ac = new AbortController(), tm = setTimeout(() => ac.abort(), batas);
    let r, d;
    try {
      r = await fetch(JEV_URL, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ state: state.slice(0, 7900), questions }), signal: ac.signal });
      d = await r.json();
    } catch (e) {
      if (e.name !== 'AbortError' && ke === 1 && navigator.onLine !== false) { clearTimeout(tm); await tunggu(500); continue; }
      // batas waktu = lambat sesaat; galat jaringan = luring, jangan coba terus-menerus
      if (e.name !== 'AbortError') ai.jeda = Date.now() + 20000;
      setStatus(e.name === 'AbortError' ? 'lambat' : 'luring'); throw e;
    } finally { clearTimeout(tm); }
    if (r.status === 502 && ke === 1) { await tunggu(1200); continue; }
    if (r.status === 429) ai.jeda = Date.now() + 60000;
    if (!d?.ok) { setStatus(r.status === 429 ? 'jeda' : 'galat'); throw new Error(d?.error || 'HTTP ' + r.status); }
    ai.panggilan++; ai.ms = Math.round(performance.now() - t0); setStatus('daring');
    return d.results;
  }
}

// kode: [penjelasan untuk JEV, kata kunci lokal, biaya energi, nama tombol]
export const AKSI = {
  hujan: ['Menurunkan hujan atau membuat udara sejuk dengan air', 'hujan|gerimis|basahi|siram', 8, 'Buat hujan'],
  cerah: ['Menghentikan hujan atau salju, membuat langit cerah', 'cerah|terang benderang|(hentikan|berhenti|stop|setop|udah(an)?|sudah|cukup|matikan|hilangkan)\\b.*(hujan|salju|angin)|(hujan|salju)(nya)? (berhenti|udahan|stop|sudah)', 5, 'Cerahkan langit'],
  salju: ['Menurunkan salju', 'salju', 10, 'Turunkan salju'],
  angin: ['Membuat angin kencang', 'angin|tiup', 6, 'Tiupkan angin'],
  pelangi: ['Memunculkan pelangi di langit', 'tampilkan pelangi|(buat|muncul|kasih|mau).*pelangi', 8, 'Munculkan pelangi'],
  siang: ['Mengubah waktu menjadi siang', 'jadi(kan)? siang|buat siang|bikin siang|siang (dong|ya)|matahari terbit', 6, 'Jadikan siang'],
  senja: ['Mengubah waktu menjadi senja atau sore', 'senja|sore|sunset', 6, 'Jadikan senja'],
  malam: ['Mengubah waktu menjadi malam', 'jadi(kan)? malam|buat malam|bikin malam|malam (dong|ya)|gelapkan', 6, 'Jadikan malam'],
  warna: ['Mengganti warna suatu benda, misalnya anak ingin baju, jaket, mobil, atau gedung berwarna tertentu', '(baju|jaket|kaus)(ku)?\\b.*(merah|biru|kuning|hijau|ungu|pink|putih|hitam|jingga|oranye|tosca|cokelat|emas)|warna|\\bcat\\b|ubah.*jadi (merah|biru|kuning|hijau|ungu|pink|putih|hitam|jingga|oranye)', 5, 'Ganti warna'],
  perbaiki: ['Memperbaiki mesin, kendaraan, atau benda yang rusak', 'perbaik|betulkan|benerin|rusak|mogok|reparasi', 8, 'Perbaiki mesin'],
  kendaraan: ['Memanggil kendaraan, atau anak lelah berjalan kaki', '(panggil|minta|butuh|mau|naik|pesan).*(mobil|skuter|kendaraan|hover|perahu|motor)|capek jalan', 8, 'Panggil kendaraan'],
  lampu: ['Menyalakan lampu atau senter karena gelap', 'lampu|senter|gelap', 3, 'Nyalakan lampu'],
  terbang: ['Memberi ransel jet supaya anak bisa terbang', 'jetpack|ransel|(aku|mau|bisa|ingin) terbang|terbangkan', 10, 'Pinjami ransel jet'],
  gravitasi_bulan: ['Membuat gravitasi ringan seperti di Bulan supaya lompat tinggi', 'lompat tinggi|gravitasi (bulan|ringan)|kecilkan gravitasi', 8, 'Gravitasi Bulan'],
  cepat: ['Membuat anak berlari sangat cepat', 'lari cepat|super cepat|ngebut lari|kecepatan super', 6, 'Lari super'],
  raksasa: ['Membuat anak menjadi raksasa', 'raksasa|besarkan aku|jadi besar', 10, 'Jadi raksasa'],
  mini: ['Membuat anak menjadi sangat kecil', 'kecilkan aku|jadi kecil|\\bmini\\b|liliput', 10, 'Jadi mini'],
  normal: ['Mengembalikan ukuran, gravitasi, dan kemampuan anak seperti semula', 'normal|semula|kembalikan', 0, 'Kembali normal'],
  pohon: ['Menanam atau menumbuhkan pohon', 'tanam|pohon.*(tumbuh|buat)|buat.*pohon|tumbuhkan', 6, 'Tanam pohon'],
  hologram: ['Menampilkan hologram model 3D seperti planet, atom, DNA, atau bangun ruang', 'hologram|tampilkan (planet|atom|dna|kubus|tata surya)|lihat (planet|atom|dna|tata surya)', 4, 'Tampilkan hologram'],
  kembang_api: ['Menyalakan pertunjukan cahaya atau kembang api, atau merayakan sesuatu', 'kembang api|pesta|rayakan', 8, 'Kembang api'],
  menari: ['Mengajak menari atau memainkan musik', 'menari|joget|dansa|musik|nyanyi', 3, 'Ayo menari'],
  foto: ['Mengambil foto', 'foto|selfie|potret', 0, 'Ambil foto'],
  arah: ['Anak bertanya letak suatu tempat, tersesat, atau minta diantar ke suatu tempat', 'di mana|dimana|antar|arah ke|tersesat|jalan ke|peta', 4, 'Tunjukkan jalan'],
  petunjuk: ['Anak bingung dengan misi atau teka-teki yang sedang dikerjakan dan minta petunjuk', 'petunjuk|bantu|bingung|misi|harus (apa|ngapain)|susah|hint', 0, 'Minta petunjuk'],
  kuis: ['Anak ingin tantangan, soal, kuis, atau teka-teki', 'kuis|soal|tantangan|teka-teki|latihan', 0, 'Beri tantangan'],
  tanya: ['Anak bertanya tentang pelajaran atau pengetahuan', 'apa itu|kenapa|mengapa|bagaimana|jelaskan|berapa|siapa|apa bedanya|kok ', 0, 'Jawab pertanyaan'],
  sapa: ['Menyapa, berterima kasih, memuji, bercanda, atau bertanya kabar dan diri Zetta', '^(halo|hai|hei|hi)\\b|terima kasih|makasih|apa kabar|siapa kamu|kamu siapa', 0, 'Mengobrol'],
  sedih: ['Anak menceritakan perasaan sedih, kesal, takut, atau lelah biasa', 'sedih|kesal|takut|capek|bosan|nangis|marah', 0, 'Dengarkan aku'],
  darurat: ['Anak menceritakan bahaya nyata: disakiti, diancam, atau ingin menyakiti diri', 'dipukul|disakiti|diancam|bunuh diri|melukai diri|dilecehkan', 0, 'Butuh bantuan'],
  berbahaya: ['Meminta senjata, menyakiti orang, hal kasar, atau tidak pantas untuk anak', '\\bbom\\b|senjata|tembak|bunuh|narkoba|pistol|racun', 0, 'Hal berbahaya'],
  lainnya: ['Permintaan lain yang tidak ada dalam daftar', '$^', 0, 'Yang lain'],
};
export const WARNA = { merah: '#e5484d', jingga: '#f78a3c', kuning: '#ffcb3d', hijau: '#4caf6d', tosca: '#17b3a6', biru: '#3f8ff0', ungu: '#8d6ae0', pink: '#f583b5', putih: '#fbf7ee', hitam: '#33393f', cokelat: '#9a6a45', emas: '#e0ac2b' };
export const SASARAN = { gedung: 'Gedung atau rumah terdekat', kendaraan: 'Mobil atau kendaraan', baju: 'Baju atau jaket anak', zetta: 'Zetta si robot', langit: 'Langit', pohon: 'Pohon dan daun' };
export const KENDARAAN = { mobil: 'Mobil listrik biasa, atau jenisnya tidak disebut', skuter: 'Skuter atau papan melayang kecil', mobil_terbang: 'Mobil atau kendaraan yang bisa terbang', perahu: 'Perahu, kapal, atau kendaraan yang bisa di air' };
export const TEMPAT = { rumah: 'Rumah dan lab', inti: 'Menara Inti Nusa', plaza: 'Plaza Nusa', kebun: 'Kebun kota Bu Sari', lalin: 'Menara lalu lintas Pak Bima', taman: 'Taman danau', museum: 'Museum sains', garasi: 'Garasi kendaraan', rs: 'Rumah sakit', surya: 'Ladang panel surya', observatorium: 'Observatorium, teropong bintang', pabrik: 'Pabrik tua', angin: 'Pantai angin, kincir', antariksa: 'Pelabuhan antariksa, roket', pantai: 'Pantai dan dermaga' };
const kataWarna = { oranye: 'jingga', orange: 'jingga', turkuois: 'tosca', toska: 'tosca', coklat: 'cokelat', 'merah muda': 'pink', emas: 'emas' };
const rxAksi = Object.fromEntries(Object.entries(AKSI).map(([k, v]) => [k, new RegExp(v[1], 'i')]));

const cariWarna = s => { for (const [k, v] of Object.entries(kataWarna)) if (s.includes(k)) return v; return Object.keys(WARNA).find(w => s.includes(w)) || null; };
const rxSasaran = { baju: /baju|jaket|kaus/, zetta: /zetta|kamu|robot/, kendaraan: /mobil|skuter|kendaraan|perahu/, langit: /langit/, pohon: /pohon|daun/, gedung: /gedung|rumah|bangunan|menara/ };
const rxTempat = { rumah: /rumahku|rumah\b(?! sakit)|\blab\b/, rs: /rumah sakit|dokter/, inti: /inti/, plaza: /plaza/, kebun: /kebun|sari/, lalin: /lalu lintas|bima/, taman: /taman|danau/, museum: /museum/, garasi: /garasi/, surya: /panel|surya/, observatorium: /observatorium|teropong/, pabrik: /pabrik/, angin: /pantai angin|kincir|turbin/, antariksa: /antariksa|roket/, pantai: /pantai|dermaga|laut/ };
const cocok = (peta, s) => Object.keys(peta).find(k => peta[k].test(s)) || null;

function cariTopik(s) {
  let b = null, n = 0;
  for (const t of TOPIK) { const m = s.match(t.k); if (m && m[0].length > n) { b = t.id; n = m[0].length; } }
  return b;
}
const SAMBUNG = /\s+(?:lalu|terus|trus|kemudian|sambil|abis itu|habis itu|dan|sama)\s+/i;
export function pahamiLokal(teks, dua = true) {
  const s = teks.toLowerCase().trim();
  if (dua) { const b = s.split(SAMBUNG); if (b.length === 2) { const x = pahamiLokal(b[0], false), y = pahamiLokal(b[1], false); if (AKSI[x.aksi][2] && AKSI[y.aksi][2] && x.aksi !== y.aksi) return { ...y, ...x, aksi2: y.aksi, warna: x.warna || y.warna, sasaran: x.sasaran || y.sasaran }; } }
  const urut = ['darurat', 'berbahaya', 'normal', 'cerah', 'hujan', 'salju', 'pelangi', 'gravitasi_bulan', 'terbang', 'raksasa', 'mini', 'cepat', 'kendaraan', 'perbaiki', 'warna', 'hologram', 'siang', 'malam', 'senja', 'kembang_api', 'menari', 'foto', 'angin', 'pohon', 'lampu', 'kuis', 'petunjuk', 'arah', 'sapa', 'sedih'];
  const nanya = /^(apa|kenapa|mengapa|bagaimana|kok|gimana|jelaskan|berapa|siapa|kapan)\b|\?$|apa itu|kenapa|mengapa/.test(s);
  const tp = cariTopik(s);
  let aksi = nanya && tp && !/di ?mana|harus apa/.test(s) ? 'tanya' : urut.find(k => rxAksi[k].test(s)) || (tp || nanya ? 'tanya' : 'lainnya');
  if (rxAksi.darurat.test(s)) aksi = 'darurat'; else if (rxAksi.berbahaya.test(s)) aksi = 'berbahaya';
  const kend = /terbang/.test(s) ? 'mobil_terbang' : /perahu|kapal|boat|hover/.test(s) ? 'perahu' : /skuter|motor|papan/.test(s) ? 'skuter' : 'mobil';
  return { aksi, aksi2: null, warna: cariWarna(s), sasaran: cocok(rxSasaran, s), kendaraan: kend, tempat: cocok(rxTempat, s), topik: tp, saran: tp ? [tp] : [], yakin: aksi === 'lainnya' ? 20 : 70, ragu: null, via: 'lokal' };
}

const krit = o => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, Array.isArray(v) ? v[0] : v]));
const K_TOPIK = { ...Object.fromEntries(TOPIK.map(t => [t.id, t.judul])), tidak_ada: 'Tidak ada topik yang cocok' };
const K_WARNA = { ...Object.fromEntries(Object.keys(WARNA).map(w => [w, w])), tidak_disebut: 'Warna tidak disebut' };
const cache = new Map();
/** Memahami ucapan anak. konteks: kalimat singkat keadaan gim. */
export async function pahami(teks, konteks) {
  const kunci = teks.toLowerCase().trim();
  if (cache.has(kunci)) return cache.get(kunci);
  const lok = pahamiLokal(teks);
  try {
    const q = (instructions, criteria) => ({ type: 'choice', instructions, criteria });
    const r = await jev(`Gim edukasi 3D untuk anak. ${konteks}\nAnak berkata kepada robot pendamping bernama Zetta: "${bersihkan(teks)}"`, {
      aksi: q('Apa yang paling diinginkan anak dari Zetta?', krit(AKSI)),
      aksi2: q('Jika anak meminta DUA hal sekaligus, apa permintaan keduanya? Jika hanya satu, pilih tidak_ada.', { tidak_ada: 'Hanya ada satu permintaan', ...krit(Object.fromEntries(Object.entries(AKSI).filter(([k]) => AKSI[k][2] > 0))) }),
      warna: q('Warna apa yang diminta?', K_WARNA),
      sasaran: q('Benda apa yang ingin diubah warnanya?', { ...SASARAN, tidak_disebut: 'Tidak disebut' }),
      kendaraan: q('Kendaraan apa yang paling cocok?', KENDARAAN),
      tempat: q('Tempat mana yang dimaksud?', { ...TEMPAT, tidak_disebut: 'Tidak menyebut tempat' }),
      topik: q('Topik pengetahuan mana yang menjawab ucapan anak?', K_TOPIK),
    });
    const ada = (k, no) => r[k].value === no ? null : r[k].value;
    const pr = r.aksi.probabilities || {}, tp = r.topik.probabilities || {};
    const h = {
      aksi: r.aksi.value, aksi2: r.aksi2.needs_review ? null : ada('aksi2', 'tidak_ada'), warna: ada('warna', 'tidak_disebut') || lok.warna, sasaran: ada('sasaran', 'tidak_disebut') || lok.sasaran,
      kendaraan: r.kendaraan.value, tempat: ada('tempat', 'tidak_disebut'), topik: ada('topik', 'tidak_ada'), topikYakin: r.topik.confidence,
      saran: Object.keys(tp).filter(k => topik[k] && tp[k] >= 5).sort((a, b) => tp[b] - tp[a]).slice(0, 3),
      yakin: r.aksi.confidence, via: 'jev', ms: ai.ms,
      // needs_review: jangan bertindak sendiri, biarkan anak memilih
      ragu: r.aksi.needs_review ? Object.keys(pr).filter(k => AKSI[k]).sort((a, b) => pr[b] - pr[a]).filter((k, i) => i < 2 || pr[k] >= 15).slice(0, 3) : null,
    };
    // ragu karena anak meminta dua hal sekaligus: kerjakan keduanya, bukan bertanya balik
    if (h.ragu?.includes(r.aksi2.value) && r.aksi2.value !== h.aksi) { h.aksi2 = r.aksi2.value; h.ragu = null; }
    if (h.ragu && SAMBUNG.test(teks) && AKSI[h.ragu[0]][2] && AKSI[h.ragu[1]][2]) { const [a, b] = h.ragu, at = k => { const i = teks.search(rxAksi[k]); return i < 0 ? 999 : i; }; [h.aksi, h.aksi2] = at(a) <= at(b) ? [a, b] : [b, a]; h.ragu = null; }
    if (h.aksi2 === h.aksi) h.aksi2 = null;
    if (cache.size > 80) cache.clear();
    cache.set(kunci, h);
    return h;
  } catch { return lok; }
}

/** Menilai penjelasan bebas: 0 belum, 1 hampir, 2 tepat. */
export async function nilai(tanya, kunci, kata, jawab) {
  try {
    const { n } = await jev(`Pertanyaan untuk anak: ${tanya}\nInti jawaban benar: ${kunci}\nJawaban anak: "${bersihkan(jawab)}"`, {
      n: { type: 'score', instructions: 'Seberapa tepat pemahaman anak? Abaikan ejaan dan bahasa santai.', criteria: ['Belum tepat atau tidak menjawab', 'Sebagian benar', 'Tepat, inti gagasannya ada'] },
    });
    return { skor: n.value >= 1.45 ? 2 : n.value >= .55 ? 1 : 0, via: 'jev', yakin: n.confidence };
  } catch {
    const k = kata.filter(rx => new RegExp(rx, 'i').test(jawab)).length;
    return { skor: k >= 2 ? 2 : k, via: 'lokal' };
  }
}

/** Obrolan bebas dengan tokoh kota. */
export async function pahamiNPC(npc, teks, konteks) {
  const s = teks.toLowerCase();
  const lok = { maksud: /misi|bantu/.test(s) ? 'misi' : /siapa|nama/.test(s) ? 'diri' : /kerja|tugas|ngapain/.test(s) ? 'kerja' : /dadah|sampai jumpa|pamit/.test(s) ? 'pamit' : /^(halo|hai)/.test(s) ? 'sapa' : cariTopik(s) ? 'ilmu' : 'lain', topik: cariTopik(s), via: 'lokal' };
  if (rxAksi.darurat.test(s)) lok.maksud = 'darurat';
  try {
    const r = await jev(`Gim edukasi anak. Tokoh: ${npc.nama}, ${npc.peran}. ${konteks}\nAnak berkata: "${bersihkan(teks)}"`, {
      maksud: { type: 'choice', instructions: 'Maksud ucapan anak kepada tokoh ini?', criteria: { sapa: 'Menyapa atau basa-basi', diri: 'Bertanya siapa tokoh ini atau hal pribadinya', kerja: 'Bertanya tentang pekerjaan atau tempat kerja tokoh', ilmu: 'Bertanya pengetahuan atau pelajaran', misi: 'Menanyakan masalah kota, misi, atau menawarkan bantuan', kota: 'Bertanya tentang kota STEM City', puji: 'Memuji atau berterima kasih', pamit: 'Berpamitan', kasar: 'Berkata kasar atau tidak pantas', darurat: 'Menceritakan bahaya nyata atau disakiti', lain: 'Lainnya' } },
      topik: { type: 'choice', instructions: 'Topik pengetahuan yang cocok?', criteria: K_TOPIK },
    });
    return { maksud: r.maksud.value, topik: r.topik.value === 'tidak_ada' || r.topik.confidence < 35 ? null : r.topik.value, via: 'jev' };
  } catch { return lok; }
}

export const SIKAP = { lanjut: 'Tetap berjalan santai', payung: 'Membuka payung', lari: 'Berlari mencari tempat teduh', menari: 'Menari atau bermain dengan gembira', berhenti: 'Berhenti sejenak mengagumi pemandangan' };
/** Beberapa warga memutuskan sikap sekaligus dalam satu panggilan. */
export async function sikapWarga(daftar, keadaan) {
  const q = {}; daftar.forEach((w, i) => { q['w' + i] = { type: 'choice', instructions: `Apa yang dilakukan ${w.nama}, ${w.sifat}?`, criteria: SIKAP }; });
  try { const r = await jev(`Kota ramah anak. ${keadaan}`, q); return daftar.map((_, i) => r['w' + i].value); }
  catch { const hujan = /hujan|salju/.test(keadaan); return daftar.map(w => hujan ? (/ceria|jahil/.test(w.sifat) ? 'menari' : /hati-hati|rapi/.test(w.sifat) ? 'payung' : 'lari') : (Math.random() < .3 ? 'berhenti' : 'lanjut')); }
}
