// Otak NPC: JEV mengambil keputusan, modul ini merangkai ucapannya.
import { KB, kbById, NALAR, nalarById } from './knowledge.js';
import { tanyaJev, sensor } from './jev.js';

const acak = a => a[Math.floor(Math.random() * a.length)];
const angka = n => Number.isInteger(n) ? n.toLocaleString('id-ID') : (+n.toFixed(3)).toLocaleString('id-ID');
const fpb = (a, b) => b ? fpb(b, a % b) : Math.abs(a);

export const TEMPAT = {
  balai:['Balai Kota',-32,27], pasar:['Pasar Rejeki',-32,96], taman_sains:['Taman Sains',-96,25], pantai:['Pantai Cakrawala',60,206], energi:['Ladang Energi',-150,-137],
  bengkel:['Bengkel Robot',32,-142], rumah_sakit:['Rumah Sakit',160,-15], kebun:['Kebun Kota',-160,96], mercusuar:['Mercusuar',282,64], sekolah:['Sekolah Cakrawala',-160,-18], perpustakaan:['Perpustakaan',96,20],
};
const NIAT = {
  sapa:'Menyapa, berkenalan, atau menanyakan kabar', tanya_ilmu:'Bertanya tentang sains, alam, teknologi, matematika, atau logika', hitung:'Minta dihitungkan soal angka',
  minta_misi:'Meminta tugas, misi, pekerjaan, atau bertanya harus melakukan apa', minta_tantangan:'Minta diberi soal, kuis, tebak-tebakan ilmu, atau tantangan',
  tanya_npc:'Bertanya tentang diri NPC, pekerjaannya, atau kesukaannya', arah:'Bertanya letak suatu tempat atau minta diantar ke sana', ikut:'Mengajak NPC ikut berjalan bersama', berhenti_ikut:'Menyuruh NPC berhenti mengikuti atau menunggu di situ',
  lelucon:'Minta dihibur atau dibuat tertawa', puji:'Memuji atau berterima kasih', curhat:'Bercerita sedang sedih, takut, lelah, atau bosan', bahaya:'Bercerita disakiti, dirundung, atau ingin menyakiti diri',
  kasar:'Menghina atau berkata kotor', pamit:'Berpamitan atau ingin selesai', acak:'Tidak bermakna atau di luar semua pilihan lain',
};
const PERINTAH = { tidak_ada:'Bukan perintah untuk mengubah kota', hujan:'Minta turun hujan', cerah:'Minta hujan berhenti atau cuaca cerah', malam:'Minta jadi malam', siang:'Minta jadi siang atau pagi', senja:'Minta jadi sore atau senja', mobil:'Minta dipanggilkan mobil atau kendaraan' };
const AKSI = { melambai:'Menyapa atau berpisah', mengangguk:'Menyetujui atau menjelaskan', melompat:'Sangat gembira atau merayakan', berpikir:'Menimbang pertanyaan sulit', menari:'Bersenang-senang', menghibur:'Menenangkan pemain' };
const NILAI = ['Salah, kosong, atau tidak berhubungan', 'Sebagian benar atau alasannya belum lengkap', 'Benar, walau bahasanya sederhana'];

// ---------- Hitungan dikerjakan mesin, bukan ditebak AI ----------
export function hitung(teks) {
  let t = teks.toLowerCase().replace(/(\d)\.(\d{3})(?!\d)/g, '$1$2').replace(/(\d),(\d)/g, '$1.$2');
  let m;
  if ((m = t.match(/(\d+(?:\.\d+)?)\s*(?:%|persen)\s*(?:dari)\s*(?:rp\s*)?(\d+(?:\.\d+)?)/))) {
    const [a, b] = [+m[1], +m[2]]; return `${angka(a)}% berarti ${angka(a)} dari setiap 100. Jadi ${angka(a)} × ${angka(b)} : 100 = ${angka(a * b / 100)}.`;
  }
  if ((m = t.match(/(setengah|seperempat|sepertiga)\s*dari\s*(\d+(?:\.\d+)?)/))) {
    const p = { setengah: 2, sepertiga: 3, seperempat: 4 }[m[1]]; return `${m[1][0].toUpperCase() + m[1].slice(1)} artinya dibagi ${p}. ${angka(+m[2])} : ${p} = ${angka(m[2] / p)}.`;
  }
  if ((m = t.match(/(\d+)\/(\d+)\s*(\+|-|tambah|kurang|x|×|\*|kali)\s*(\d+)\/(\d+)/))) {
    const [a, b, c, d] = [+m[1], +m[2], +m[4], +m[5]]; if (!b || !d) return null;
    if (/x|×|\*|kali/.test(m[3])) { const g = fpb(a * c, b * d); return `Kalikan atas dengan atas, bawah dengan bawah: ${a * c}/${b * d}${g > 1 ? `, disederhanakan menjadi ${a * c / g}/${b * d / g}` : ''}.`; }
    const s = /\+|tambah/.test(m[3]) ? 1 : -1, k = b * d / fpb(b, d), n = a * k / b + s * c * k / d, g = fpb(n, k) || 1;
    return `Samakan penyebutnya jadi ${k}: ${a * k / b}/${k} ${s > 0 ? '+' : '-'} ${c * k / d}/${k} = ${n}/${k}${g > 1 ? `, sederhananya ${n / g}${k / g > 1 ? '/' + k / g : ''}` : ''}.`;
  }
  t = t.replace(/dikali(kan)?|kali/g, '*').replace(/ditambah|tambah/g, '+').replace(/dikurang(i)?|kurang/g, '-').replace(/dibagi|bagi/g, '/').replace(/[x×](?=\s*[\d(])/g, '*').replace(/[:÷]/g, '/');
  m = t.match(/[\d(][\d\s.()+*/-]*[\d)]/); if (!m) return null;
  const e = m[0].replace(/\s+/g, ''); if (!/\d[+*/-]\(*\d/.test(e) || e.length > 40) return null;
  const v = nilai(e); if (v == null || !isFinite(v)) return null;
  const tampil = e.replace(/\*/g, ' × ').replace(/\//g, ' : ').replace(/\+/g, ' + ').replace(/-/g, ' - ').replace(/\d+(\.\d+)?/g, x => angka(+x));
  const s = e.match(/^(\d+)([+*/-])(\d+)$/);
  if (s) {
    const [a, b] = [+s[1], +s[3]];
    if (s[2] === '*' && Math.max(a, b) > 10 && Math.max(a, b) < 1000) { const [k, g] = a < b ? [a, b] : [b, a], p = Math.floor(g / 10) * 10, q = g - p; if (q) return `Pecah dulu: ${k} × ${g} = ${k} × ${p} + ${k} × ${q} = ${angka(k * p)} + ${angka(k * q)} = ${angka(a * b)}.`; }
    if (s[2] === '/' && a % b) return `${a} : ${b} = ${Math.floor(a / b)} sisa ${a % b}. Periksa: ${Math.floor(a / b)} × ${b} + ${a % b} = ${a}.`;
  }
  return `${tampil} = ${angka(v)}.` + (/[*/]/.test(e) && /[+-]/.test(e) ? ' Ingat, perkalian dan pembagian dikerjakan lebih dulu.' : '');
}
function nilai(e) { // pengurai kecil tanpa eval
  let i = 0;
  const f = () => { if (e[i] === '(') { i++; const v = s(); if (e[i++] !== ')') throw 0; return v; } const m = /^\d+(\.\d+)?/.exec(e.slice(i)); if (!m) throw 0; i += m[0].length; return +m[0]; };
  const p = () => { let v = f(); while (e[i] === '*' || e[i] === '/') v = e[i++] === '*' ? v * f() : v / f(); return v; };
  const s = () => { let v = p(); while (e[i] === '+' || e[i] === '-') v = e[i++] === '+' ? v + p() : v - p(); return v; };
  try { const v = s(); return i === e.length ? v : null; } catch { return null; }
}

// ---------- Otak lokal (dipakai saat luring) ----------
const kata = t => t.toLowerCase().replace(/[^a-z0-9\s/,-]/g, ' ').split(/\s+/).filter(Boolean);
function cocokTopik(t) {
  const w = kata(t); let best = null, bs = 0;
  for (const k of KB) { let s = 0; for (const x of w) if (x.length > 2) for (const y of k.kunci) if (x === y) s += 2; else if (y.length > 3 && x.startsWith(y)) s += 1.5; if (s > bs) { bs = s; best = k.id; } }
  return bs >= 1.5 ? best : 'tidak_ada';
}
function niatLokal(t, tunda) {
  const s = ' ' + t.toLowerCase() + ' ', ada = r => r.test(s);
  if (ada(/bunuh diri|dipukul|dirundung|dibully|bully|disakiti|ingin mati|mau mati/)) return 'bahaya';
  if (ada(/bodoh|goblok|tolol|anjing|bego|jelek kamu|bangsat/)) return 'kasar';
  if (ada(/ misi|tugas|harus apa|ngapain|kerjaan/)) return 'minta_misi';
  if (ada(/tantang|kuis|soal|tebak/)) return 'minta_tantangan';
  if (ada(/di mana|dimana|antar|tunjukkan jalan|arah ke/) && tempatLokal(t) !== 'tidak_ada') return 'arah';
  if (ada(/berhenti ikut|tunggu di|jangan ikut|diam di/)) return 'berhenti_ikut';
  if (ada(/ikut aku|ayo ikut|temani|ikuti/)) return 'ikut';
  if (ada(/lucu|lelucon|humor|becanda|bercanda/)) return 'lelucon';
  if (ada(/siapa (kamu|namamu)|tentang (kamu|dirimu)|kerja(mu)? apa/)) return 'tanya_npc';
  if (ada(/sedih|takut|bosan|capek|lelah|kesal/)) return 'curhat';
  if (ada(/terima kasih|makasih|hebat|keren|baik sekali/)) return 'puji';
  if (ada(/dadah|sampai jumpa|selesai dulu|pamit|bye/)) return 'pamit';
  if (tunda) return ada(/^\s*(mengapa|kenapa|apa itu|bagaimana)/) ? 'tanya_ilmu' : 'menjawab';
  if (cocokTopik(t) !== 'tidak_ada') return 'tanya_ilmu';
  if (ada(/ (halo|hai|hi|hey|pagi|siang|sore|malam|assalam|apa kabar)/)) return 'sapa';
  return ada(/\?|mengapa|kenapa|apa|bagaimana/) ? 'tanya_ilmu' : 'acak';
}
function tempatLokal(t) {
  const s = t.toLowerCase(), r = { balai:/balai/, pasar:/pasar/, taman_sains:/taman/, pantai:/pantai|laut/, energi:/energi|turbin|panel/, bengkel:/bengkel/, rumah_sakit:/rumah sakit|dokter/, kebun:/kebun/, mercusuar:/mercusuar/, sekolah:/sekolah/, perpustakaan:/perpus/ };
  for (const k in r) if (r[k].test(s)) return k; return 'tidak_ada';
}
function perintahLokal(t) {
  const s = t.toLowerCase();
  if (!/jadi|buat|nyala|turun|panggil|minta|tolong|ubah|ganti|mau/.test(s)) return 'tidak_ada';
  return /tidak hujan|cerah|berhenti hujan/.test(s) ? 'cerah' : /hujan/.test(s) ? 'hujan' : /malam/.test(s) ? 'malam' : /siang|pagi/.test(s) ? 'siang' : /senja|sore/.test(s) ? 'senja' : /mobil|kendaraan/.test(s) ? 'mobil' : 'tidak_ada';
}
export function nilaiLokal(teks, soal) {
  const s = teks.toLowerCase(); if (s.trim().length < 2) return 0;
  if (soal.keys?.length) { const g = soal.keys[0], n = g.filter(k => new RegExp(k).test(s)).length; return n === g.length ? 2 : n ? 1 : 0; }
  const a = kata(soal.rujukan).filter(x => x.length > 3 || /\d/.test(x)), n = a.filter(x => s.includes(x.slice(0, 6))).length;
  return n >= Math.min(2, a.length) ? 2 : n ? 1 : 0;
}

// ---------- Penilaian penalaran (dipakai misi, polisi, dan Glitch) ----------
export async function nilaiAlasan(soal, teks) {
  const bersih = sensor(teks);
  const r = await tanyaJev(`Permainan belajar anak berbahasa Indonesia. Nilai isi jawabannya, abaikan ejaan dan tata bahasa.\nSoal: ${soal.soal}\nJawaban rujukan: ${soal.rujukan}\nJawaban anak: "${bersih}"`,
    { nilai: { type: 'score', instructions: 'Seberapa benar jawaban anak dibandingkan rujukan?', criteria: NILAI } });
  if (!r?.nilai) return { skor: nilaiLokal(teks, soal), ragu: false, sumber: 'lokal' };
  const v = r.nilai.value;
  // Ragu: jangan memvonis salah, minta anak menjelaskan lebih lanjut.
  return { skor: v >= 1.45 ? 2 : v >= .6 ? 1 : 0, ragu: r.nilai.needs_review && v > .4 && v < 1.45, sumber: 'jev', pikiran: r };
}

export function pilihNalar(npc, sudah = []) {
  const cocok = NALAR.filter(n => !npc || npc.bidang.includes(n.bidang)), baru = cocok.filter(n => !sudah.includes(n.id));
  return acak(baru.length ? baru : cocok);
}

// ---------- Percakapan ----------
// ctx: { riwayat:[], tunda, dunia:'...', akrab, ingat:{topik:[]}, sudahNalar:[] }
export async function balas(npc, teks, ctx) {
  const bersih = sensor(teks), tunda = ctx.tunda;
  const q = {
    niat: { type: 'choice', instructions: 'Apa maksud utama ucapan terakhir pemain?', criteria: tunda ? { menjawab: 'Mencoba menjawab pertanyaan NPC yang tertulis di bawah, termasuk jawaban singkat, ragu, atau "tidak tahu"', ...NIAT } : NIAT },
    topik: { type: 'choice', instructions: 'Ilmu mana yang ditanyakan pemain? Pilih tidak_ada bila tidak ada yang benar-benar cocok.', criteria: { ...Object.fromEntries(KB.map(k => [k.id, k.tanya])), tidak_ada: 'Tidak bertanya ilmu atau topiknya tidak ada di daftar' } },
    rasa: { type: 'choice', instructions: 'Bagaimana perasaan pemain?', criteria: { senang: 'Gembira atau bersemangat', biasa: 'Netral', bingung: 'Bingung atau ragu', sedih: 'Sedih, takut, atau lelah', kesal: 'Marah atau kesal' } },
    tempat: { type: 'choice', instructions: 'Tempat mana yang ingin dituju pemain?', criteria: { ...Object.fromEntries(Object.entries(TEMPAT).map(([k, v]) => [k, v[0]])), tidak_ada: 'Tidak menyebut tempat' } },
    aksi: { type: 'choice', instructions: `Gerakan tubuh apa yang paling cocok dilakukan ${npc.nama} (${npc.sifat})?`, criteria: AKSI },
  };
  if (npc.id === 'nadi') q.perintah = { type: 'choice', instructions: 'Apakah pemain memerintahkan perubahan di kota?', criteria: PERINTAH };
  if (tunda) q.nilai = { type: 'score', instructions: 'Jika pemain menjawab pertanyaan NPC, seberapa benar jawabannya dibanding rujukan? Abaikan ejaan.', criteria: NILAI };
  const state = `Permainan belajar anak di kota pintar. NPC: ${npc.nama}, ${npc.peran}, sifat ${npc.sifat}.\nKeadaan: ${ctx.dunia}\n` +
    (ctx.riwayat.length ? 'Percakapan sebelumnya:\n' + ctx.riwayat.slice(-4).map(sensor).join('\n') + '\n' : '') +
    (tunda ? `Pertanyaan NPC yang belum dijawab: ${tunda.soal}\nRujukan: ${tunda.rujukan}\n` : '') + `Ucapan terakhir pemain: "${bersih}"`;
  const r = await tanyaJev(state, q);
  const val = (k, d) => r?.[k]?.value ?? d;
  const d = {
    niat: val('niat', null) ?? niatLokal(teks, tunda), topik: val('topik', null) ?? cocokTopik(teks), rasa: val('rasa', 'biasa'),
    tempat: val('tempat', null) ?? tempatLokal(teks), aksi: val('aksi', 'mengangguk'), perintah: npc.id === 'nadi' ? (val('perintah', null) ?? perintahLokal(teks)) : 'tidak_ada',
    nilai: tunda ? (val('nilai', null) ?? nilaiLokal(teks, tunda)) : 0, yakin: r?.niat?.confidence ?? 60,
  };
  const h = susun(npc, teks, d, ctx, r);
  h.pikiran = r; h.sumber = r ? 'jev' : 'lokal'; h.aksi ??= d.aksi; h.rasa = d.rasa;
  return h;
}

function susun(npc, teks, d, ctx, r) {
  const ya = acak(npc.ya), out = (text, x = {}) => ({ teks: text, tunda: ctx.tunda && !x.lepas ? ctx.tunda : null, ...x });
  const lepas = { lepas: true };
  if (d.niat === 'bahaya' || (r?.niat?.probabilities?.bahaya ?? 0) > 25) return out('Terima kasih sudah berani bercerita. Itu bukan salahmu, dan kamu tidak harus menghadapinya sendirian. Aku hanya tokoh game, jadi tolong ceritakan sekarang juga kepada orang dewasa yang kamu percaya: orang tua, guru, atau hubungi SAPA 129.', { ...lepas, aksi: 'menghibur' });
  if (d.niat === 'kasar') return out('Kata itu bisa melukai hati orang. Yuk, coba sampaikan dengan cara lain. Kalau kamu sedang kesal, ceritakan saja apa yang terjadi.', { aksi: 'menghibur', akrab: -1 });
  if (d.perintah !== 'tidak_ada') {
    const p = { hujan: 'Bip! Membuat hujan. Uap air naik, mengembun jadi awan, lalu turun lagi. Itulah siklus air!', cerah: 'Awan kubersihkan. Cari pelangi di arah yang berlawanan dengan matahari!', malam: 'Kota memasuki malam. Sebenarnya Bumi yang berputar, bukan Matahari yang pergi.', siang: 'Matahari naik! Panel surya sekarang bekerja paling kuat.', senja: 'Senja tiba. Cahaya menempuh udara lebih jauh, jadi yang tersisa jingga dan merah.', mobil: 'Mobil listrikmu meluncur ke sini tanpa asap!' }[d.perintah];
    return out(p, { perintah: d.perintah, akrab: 1 });
  }
  if (ctx.tunda && (d.niat === 'menjawab' || (d.nilai >= 1.2 && d.niat !== 'tanya_ilmu'))) return nilaiTunda(npc, d.nilai, ctx, r, ya, teks);
  const h = hitung(teks);
  if (h && (d.niat === 'hitung' || d.niat === 'tanya_ilmu' || !r || d.topik === 'tidak_ada')) return out(`${acak(['Mari kita urai.', 'Begini caranya.', 'Pelan-pelan ya.'])} ${h}`, { ...lepas, akrab: 1, skill: null, chip: ['Beri aku tantangan'] });
  // Keyakinan rendah: bertanya balik, bukan menebak.
  if (r?.niat?.needs_review && d.yakin < 45 && !ctx.sudahKlarifikasi) {
    const p = Object.entries(r.niat.probabilities || {}).sort((a, b) => b[1] - a[1]).slice(0, 2).map(x => x[0]);
    const c = { sapa: 'Apa kabar?', tanya_ilmu: 'Aku mau bertanya ilmu', minta_misi: 'Ada misi untukku?', minta_tantangan: 'Beri aku tantangan', tanya_npc: 'Ceritakan tentang dirimu', lelucon: 'Ceritakan lelucon', arah: 'Tunjukkan jalan', hitung: 'Bantu aku berhitung', curhat: 'Aku mau curhat', ikut: 'Ayo ikut aku' };
    const chip = p.map(x => c[x]).filter(Boolean);
    if (chip.length) return out('Hmm, aku belum yakin menangkap maksudmu. Yang mana yang kamu maksud?', { chip, aksi: 'berpikir', klarifikasi: true });
  }
  switch (d.niat) {
    case 'sapa': {
      const ing = ctx.ingat?.topik?.at(-1), k = ing && kbById[ing];
      return out(`${acak(npc.buka)} ${k ? `Terakhir kita membahas "${k.tanya.toLowerCase()}". Masih ingat? ${k.lanjut}` : ctx.akrab > 6 ? 'Kota ini lebih seru sejak ada kamu. Mau tantangan atau mau bertanya?' : 'Kamu boleh bertanya apa saja soal alam, angka, atau kota ini.'}`,
        { ...lepas, tunda: k ? { soal: k.lanjut, rujukan: k.rujukan, id: k.id, bidang: k.bidang, coba: 0 } : null, akrab: 1, aksi: 'melambai' });
    }
    case 'minta_misi': return out(ctx.saranMisi || 'Saat ini belum ada misi baru dariku. Mau tantangan nalar saja?', { ...lepas, tawarMisi: true, chip: ['Beri aku tantangan'] });
    case 'minta_tantangan': { const n = pilihNalar(npc, ctx.sudahNalar); return out(`${acak(['Siap berpikir?', 'Ini dia tantanganku.', 'Coba jelaskan dengan kata-katamu sendiri.'])} ${n.soal}`, { ...lepas, tunda: { ...n, nalar: true, coba: 0 }, aksi: 'berpikir' }); }
    case 'tanya_npc': return out(npc.tentang, { akrab: 1, chip: ['Ceritakan lelucon', 'Beri aku tantangan'] });
    case 'arah': if (TEMPAT[d.tempat]) return out(`${TEMPAT[d.tempat][0]}? Sudah kutandai di petamu. Ikuti garis di minimap.`, { gps: d.tempat, aksi: 'mengangguk' }); return out('Kamu mau ke mana? Sebutkan tempatnya, nanti kutandai di peta.', { chip: ['Ke pasar', 'Ke pantai', 'Ke taman sains'] });
    case 'ikut': return npc.id === 'nadi' ? out('Aku selalu terbang di sampingmu, Bip!') : ctx.telepon ? out('Kita sedang bicara lewat telepon. Datanglah ke tempatku, nanti aku ikut.') : out('Boleh! Jalan duluan, aku mengikutimu.', { ikut: true, akrab: 1 });
    case 'berhenti_ikut': return out('Baik, aku tunggu di sini.', { ikut: false });
    case 'lelucon': return out(npc.kelakar, { aksi: 'menari', akrab: 1 });
    case 'puji': return out(acak(['Terima kasih! Kata baik membuat orang bekerja lebih semangat.', 'Kamu juga hebat. Bertanya itu tanda berani.']), { akrab: 2, aksi: 'melompat' });
    case 'curhat': return out(d.rasa === 'kesal' ? 'Wajar merasa kesal. Coba tarik napas dalam empat hitungan, lalu embuskan pelan. Otakmu dapat oksigen lagi dan lebih mudah berpikir.' : 'Terima kasih sudah bercerita. Semua orang pernah merasa begitu. Bergerak sebentar atau mengobrol dengan keluarga dan teman biasanya membantu. Mau kuhibur dengan lelucon?', { akrab: 2, aksi: 'menghibur', chip: ['Ceritakan lelucon', 'Ayo ikut aku'] });
    case 'pamit': return out(acak(['Sampai jumpa! Bawa pulang satu pertanyaan baru hari ini.', 'Hati-hati di jalan!']), { ...lepas, tutup: true, aksi: 'melambai' });
  }
  const k = kbById[d.topik];
  if (k) {
    const luar = !npc.bidang.includes(k.bidang) && Math.random() < .5 ? 'Ini bukan bidang utamaku, tapi aku tahu sedikit. ' : d.rasa === 'bingung' && Math.random() < .4 ? 'Tenang, kita pelajari pelan-pelan. ' : '';
    return out(`${luar}${k.jawab} ${k.lanjut}`, { ...lepas, tunda: { soal: k.lanjut, rujukan: k.rujukan, id: k.id, bidang: k.bidang, coba: 0 }, topik: k.id, akrab: 1 });
  }
  if (d.niat === 'tanya_ilmu') {
    const s = acak(KB.filter(x => npc.bidang.includes(x.bidang))), s2 = acak(KB.filter(x => npc.bidang.includes(x.bidang) && x !== s));
    return out('Pertanyaan bagus, tapi aku belum tahu jawabannya dan tidak mau mengarang. Coba cari di buku atau tanyakan gurumu, lalu ceritakan padaku. Sementara itu, aku bisa menjelaskan ini:', { chip: [s.tanya + '?', s2.tanya + '?'], aksi: 'berpikir' });
  }
  return out(acak(['Aku belum menangkap maksudmu. Coba tulis dengan kalimat lain, ya.', 'Hmm, bisa dijelaskan sedikit lagi?']), { aksi: 'berpikir', chip: ['Ada misi untukku?', 'Beri aku tantangan', 'Ceritakan tentang dirimu'] });
}
function nilaiTunda(npc, v, ctx, r, ya, teks = '') {
  const t = ctx.tunda, ruj = t.rujukan.replace(/\.?$/, '.'), n = t.coba + 1, ragu = r?.nilai?.needs_review && v > .4 && v < 1.45;
  if (v >= 1.45) return { teks: `${ya} ${ruj}`, tunda: null, nilaiBenar: 2, tundaSelesai: t, akrab: 3, aksi: 'melompat', chip: ['Beri aku tantangan', 'Ada misi untukku?'] };
  if (n >= 3) return { teks: `Terima kasih sudah terus mencoba, itu yang paling penting. Begini penjelasannya: ${ruj}`, tunda: null, nilaiBenar: 0, tundaSelesai: t, akrab: 1, aksi: 'mengangguk', chip: ['Beri aku tantangan'] };
  if (v >= .6) return { teks: `${ragu ? 'Sepertinya kamu sudah dekat, tapi aku belum yakin.' : 'Sebagian sudah benar!'} ${t.petunjuk || 'Coba jelaskan alasannya sedikit lagi.'}`, tunda: { ...t, coba: n }, akrab: 1, aksi: 'mengangguk' };
  return { teks: `${/(tidak|ga|gak|nggak|enggak|belum|tak) (tahu|tau|ngerti|paham|mengerti)|petunjuk|menyerah/i.test(teks) ? 'Tidak apa-apa, kita cari bersama.' : 'Belum tepat, tapi kamu sudah berani mencoba.'} ${t.petunjuk ? 'Petunjuk: ' + t.petunjuk : 'Coba pikirkan lagi penjelasanku tadi.'}`, tunda: { ...t, coba: n }, aksi: 'berpikir' };
}

// ---------- Sutradara: NPC memutuskan sendiri apa yang dilakukan saat pemain lewat ----------
export async function inisiatif(npc, dunia, bisa) {
  const opsi = { sapa: 'Menyapa singkat', tantang: 'Mengajak menjawab tantangan ilmu', langit: 'Mengajak memperhatikan cuaca atau langit', ...(bisa.misi ? { misi: 'Menawarkan misi yang tersedia' } : {}), ...(bisa.langgar ? { ingatkan: 'Mengingatkan pemain yang sedang dikejar polisi' } : {}), ...(bisa.ingat ? { ingat: 'Mengungkit topik yang pernah dibahas bersama' } : {}) };
  const r = await tanyaJev(`Game belajar anak. NPC ${npc.nama}, ${npc.peran}, sifat ${npc.sifat}, melihat pemain lewat.\nKeadaan: ${dunia}`, {
    tindakan: { type: 'choice', instructions: `Apa yang paling wajar dan menarik dilakukan ${npc.nama} sekarang?`, criteria: opsi }, aksi: { type: 'choice', instructions: 'Gerakan tubuhnya?', criteria: AKSI } }, { latar: true, tunggu: 9000 });
  return { tindakan: r?.tindakan?.value ?? (bisa.langgar ? 'ingatkan' : bisa.misi ? 'misi' : acak(Object.keys(opsi))), aksi: r?.aksi?.value ?? 'melambai', sumber: r ? 'jev' : 'lokal' };
}
