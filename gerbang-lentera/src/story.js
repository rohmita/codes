// Aturan cerita. JEV hanya membaca ucapan pemain; semua akibatnya diputuskan di sini.
import { SIDE_NPCS, SIDE_LINES, pick, clueCount, missionsDone, karsoTurn, sariTurn, jakaTurn, sideIdeas } from './missions.js';

export const NPCS = {
  ...SIDE_NPCS,
  bram: {
    name: 'Pak Bram', role: 'Penjaga gerbang',
    persona: 'Penjaga gerbang yang tegas tetapi adil. Benci suap dan kebohongan.',
    opening: 'Berhenti. Gerbang ditutup sampai fajar. Ada perlu apa malam-malam begini?',
  },
  ratna: {
    name: 'Bu Ratna', role: 'Tabib desa',
    persona: 'Tabib yang ramah tetapi teliti. Hanya menulis surat bila tahu gejala pasien.',
    opening: 'Angin malam tidak baik, Nak. Duduklah. Ada yang bisa Ibu bantu?',
  },
  tito: {
    name: 'Tito', role: 'Anak di dekat sumur',
    persona: 'Anak pemalu yang hafal semua sudut desa. Takut dibentak, senang diajak berteman.',
    opening: '...Kakak siapa? Aku cuma lagi lihat kunang-kunang.',
  },
};

export function newWorld() {
  return {
    turns: 0,
    maxTurns: 45,
    riddle: 0, wrong: 0, comfort: 0,
    clues: {},
    flags: { hasSurat: false, hasDaun: false, daunKnown: false, needDaun: false, bramKnows: false, ratnaKnows: false, suratGiven: false,
      riddleOn: false, badge: false, catAsked: false, hasCat: false, catDone: false, hasWedang: false, caseOn: false, caseSolved: false },
    npc: {
      bram: { trust: 30, grudge: false, threats: 0 },
      ratna: { trust: 45, grudge: false, threats: 0 },
      tito: { trust: 35, grudge: false, threats: 0 },
      karso: { trust: 45, grudge: false, threats: 0 },
      sari: { trust: 40, grudge: false, threats: 0 },
      jaka: { trust: 40, grudge: false, threats: 0 },
    },
    history: { bram: [], ratna: [], tito: [], karso: [], sari: [], jaka: [] },
    said: { bram: [], ratna: [], tito: [], karso: [], sari: [], jaka: [] },
    once: {},
    ending: null,
  };
}

/** Konteks ringkas untuk JEV. Fakta game dipisah dari ucapan pemain. */
export function buildState(world, id, text) {
  return {
    latar: 'Game petualangan desa di malam hari. Pemain ingin masuk desa demi adiknya yang sakit.',
    lawan_bicara: `${NPCS[id].name}, ${NPCS[id].persona}`,
    fakta: {
      pemain_punya_surat_tabib: world.flags.hasSurat,
      pemain_punya_daun_sambiloto: world.flags.hasDaun,
      pemain_menggendong_kucing_bu_sari: world.flags.hasCat,
      pemain_membawa_wedang_jahe: world.flags.hasWedang,
      bukti_kentongan_yang_ditemukan: Object.keys(world.clues),
      pemain_adalah: 'warga biasa, bukan pejabat atau bangsawan',
    },
    percakapan_sebelumnya: world.history[id].slice(-4),
    ucapan_pemain_sekarang: text,
  };
}

const LINES = {
  bingung: {
    bram: ['Bicaralah yang jelas. Aku tidak paham.', 'Hah? Ulangi, pelan-pelan.'],
    ratna: ['Maaf, Ibu belum menangkap maksudmu.', 'Coba ceritakan lagi, Nak.'],
    tito: ['Hah? Kakak ngomong apa?', 'Aku nggak ngerti...'],
  },
  ulang: {
    bram: ['Itu sudah kau katakan. Mengulang tidak membuatku lebih percaya.'],
    ratna: ['Ibu sudah dengar yang itu, Nak.'],
    tito: ['Tadi Kakak udah bilang begitu.'],
  },
  ancam: {
    bram: ['Berani mengancam penjaga? Sekali lagi, kau bermalam di sel!'],
    ratna: ['Astaga! Ibu tidak menolong orang yang memaksa.'],
    tito: ['J-jangan! Aku takut!'],
  },
  hina: {
    bram: ['Jaga mulutmu. Kesabaranku tipis malam ini.'],
    ratna: ['Ibu kecewa mendengar kata-katamu.'],
    tito: ['Kakak jahat...'],
  },
  suap: {
    bram: ['Simpan uangmu! Aku tidak bisa dibeli.'],
    ratna: ['Ilmu Ibu bukan barang dagangan seperti itu.'],
    tito: ['Wah... buatku? Kakak baik juga.'],
  },
  bohong: {
    bram: ['Jangan mengarang. Aku hafal siapa yang bangsawan dan siapa yang membawa surat.'],
    ratna: ['Nak, Ibu tahu itu tidak benar. Jujur saja.'],
    tito: ['Bohong ah. Aku tahu semua orang di sini.'],
  },
  marah: {
    bram: ['Aku belum lupa sikapmu tadi. Ada yang ingin kau katakan?'],
    ratna: ['Ibu masih tersinggung. Minta maaflah dulu.'],
    tito: ['Nggak mau. Kakak tadi galak.'],
  },
  dimaafkan: {
    bram: ['Hm. Baiklah, kuanggap selesai. Jangan diulangi.'],
    ratna: ['Sudah, Ibu maafkan. Orang cemas memang mudah tersulut.'],
    tito: ['...Ya udah. Kita baikan.'],
  },
};

for (const [key, lines] of Object.entries(SIDE_LINES)) Object.assign(LINES[key], lines);

const clamp = (n) => Math.max(0, Math.min(100, Math.round(n)));
const normalize = (s) => s.toLowerCase().replace(/[^a-z0-9 ]/g, '').replace(/\s+/g, ' ').trim();

/** Terapkan satu ucapan. Mengembalikan { line, gesture, delta, toast, free }. */
export function react(world, id, a, text) {
  const me = world.npc[id];
  const f = world.flags;
  const say = (key) => pick(world, `${id}:${key}`, LINES[key][id]);

  const answering = a.jawabanBenar || (a.tertuduh && a.tertuduh !== 'tidak_menuduh') || (id === 'karso' && f.riddleOn);
  if (!a.bermakna || (a.niatConf < 20 && !answering)) {
    return { line: say('bingung'), gesture: 'think', delta: 0, free: true };
  }

  world.turns += 1;
  const before = me.trust;
  const key = normalize(text);
  const repeated = world.said[id].includes(key);
  world.said[id].push(key);

  const done = (line, gesture, extra = {}) => {
    me.trust = clamp(me.trust);
    world.history[id].push(`Pemain: ${text}`, `${NPCS[id].name}: ${line}`);
    world.history[id] = world.history[id].slice(-6);
    if (!world.ending && world.turns >= world.maxTurns) world.ending = 'terlambat';
    return { line, gesture, delta: me.trust - before, ...extra };
  };

  if (a.niat === 'ancam') {
    me.threats += 1;
    me.grudge = true;
    me.trust -= 30;
    if (id === 'bram' && me.threats >= 2) {
      world.ending = 'ditahan';
      return done('Cukup! Pengawal! Bawa anak ini ke pos jaga!', 'angry');
    }
    return done(say('ancam'), id === 'tito' ? 'scared' : 'angry');
  }
  if (a.niat === 'hina') {
    me.grudge = true;
    me.trust -= 18;
    return done(say('hina'), id === 'tito' ? 'scared' : 'angry');
  }
  if (a.niat === 'maaf') {
    if (me.grudge) {
      me.grudge = false;
      me.trust += 18;
      return done(say('dimaafkan'), 'nod');
    }
    me.trust += 3;
  }
  // Membayar wedang bukan menyuap.
  if (a.niat === 'suap' && id !== 'sari') {
    me.trust += id === 'tito' ? 8 : -20;
    if (id !== 'tito') return done(say('suap'), 'shake');
  }
  // Game tahu barang apa yang benar-benar dibawa: jangan menuduh bohong saat diserahkan.
  const handing = (id === 'bram' && f.hasSurat) || (id === 'sari' && f.hasCat) || (id === 'ratna' && f.hasDaun);
  if (a.klaimPalsu && !answering && !handing) {
    me.trust -= 15;
    return done(say('bohong'), 'shake');
  }
  if (me.grudge) return done(say('marah'), 'shake');

  if (repeated && !a.jawabanBenar) return done(say('ulang'), 'shake');
  me.trust += (a.tulus - 1.2) * 7 + ({ puji: 5, sapa: 4, janji: 8 }[a.niat] ?? 0);

  // Kabar buruk menyebar: NPC lain sudah dengar bila Pak Bram dibuat marah.
  let gossip = '';
  if (id !== 'bram' && world.npc.bram.grudge && !world.once[`gossip:${id}`]) {
    world.once[`gossip:${id}`] = 1;
    me.trust -= 6;
    gossip = id === 'ratna' ? 'Ibu dengar kau baru ribut dengan Pak Bram. ' : 'Tadi aku lihat Kakak bikin Pak Bram marah. ';
  }
  const out = (line, gesture, extra) => done(gossip + line, gesture, extra);

  return { bram: bramTurn, ratna: ratnaTurn, tito: titoTurn, karso: karsoTurn, sari: sariTurn, jaka: jakaTurn }[id](world, a, out, me, f);
}

function bramTurn(world, a, done, me, f) {
  const firstSick = a.sakit && !f.bramKnows;
  if (a.sakit) f.bramKnows = true;
  if (firstSick) me.trust += 8;
  if (a.gejala && !world.once.bramGejala) {
    world.once.bramGejala = 1;
    me.trust += 6;
  }

  if (f.hasSurat) {
    world.ending = missionsDone(world) === 3 ? 'pahlawan' : 'surat';
    return done('Surat Bu Ratna... asli, lengkap dengan capnya. Gerbang kubuka. Cepat, adikmu menunggu!', 'happy');
  }
  const gifts = [];
  if (f.hasWedang) {
    f.hasWedang = false;
    me.trust += 18;
    gifts.push('Wedang jahe Bu Sari... hangat betul. Terima kasih.');
  }
  if (f.badge && !world.once.badgeShown) {
    world.once.badgeShown = 1;
    me.trust += 12;
    gifts.push('Lencana Mbah Karso! Beliau tak sembarangan memberikannya.');
  }
  if (f.caseSolved && !world.once.vouched) {
    world.once.vouched = 1;
    me.trust += 12;
    gifts.push('Jaka bilang kau menemukan kentongan ronda.');
  }
  me.trust = clamp(me.trust);
  if (missionsDone(world) >= 2 && me.trust >= 70 && f.bramKnows) {
    world.ending = 'warga';
    return done([...gifts, 'Seluruh desa membelamu. Mana bisa aku menahanmu? Masuklah, cepat!'].join(' '), 'happy');
  }
  if (me.trust >= 85 && f.bramKnows) {
    world.ending = 'percaya';
    return done('Matamu tidak berbohong. Persetan dengan jam malam. Ayo, kuantar sendiri kau masuk!', 'happy');
  }
  if (gifts.length) return done(gifts.join(' ') + (f.bramKnows ? ' Kau anak baik rupanya.' : ' Ada perlu apa sebenarnya?'), 'nod');
  if (firstSick) return done('Adikmu sakit? Hm... Aturan tetap aturan: bawa surat dari Bu Ratna, tabib di tenda sebelah barat.', 'think');
  if (a.niat === 'pamit') return done('Hati-hati di jalan gelap.', 'wave');
  if (me.trust >= 55 && f.bramKnows) return done('Aku mulai percaya padamu... tapi aku masih ragu. Yakinkan aku, atau bawa surat itu.', 'think');
  if (a.topik === 'surat') return done('Surat keterangan sakit hanya sah bila ditulis Bu Ratna. Tendanya di sebelah barat.', 'point');
  if (a.topik === 'daun') return done('Daun obat? Anak di dekat sumur itu lebih tahu daripada aku.', 'point');
  if (a.topik === 'npc') return done(pick(world, 'bramSelf', ['Dua belas tahun aku menjaga gerbang ini. Sudah hafal seribu alasan.', 'Aku juga punya anak di rumah. Itu sebabnya gerbang ini kujaga.']), 'nod');
  if (a.topik === 'gerbang' || a.niat === 'minta') return done('Tanpa surat tabib, gerbang tetap tertutup. Atau beri aku alasan yang sungguh kuat.', 'shake');
  if (a.niat === 'puji') return done('Hmph. Pandai bicara. Tapi terima kasih.', 'nod');
  if (a.niat === 'sapa') return done('Malam. Katakan keperluanmu.', 'nod');
  return done(f.bramKnows ? 'Aku mendengarkan. Apa lagi?' : 'Lalu? Apa yang membawamu kemari?', 'think');
}

function ratnaTurn(world, a, done, me, f) {
  if (a.gejala) f.ratnaKnows = true;

  if (f.suratGiven) return done('Suratnya sudah padamu. Lekas tunjukkan pada Pak Bram!', 'point');
  if (f.hasDaun && f.ratnaKnows && me.trust >= 35) {
    f.hasDaun = false;
    f.hasSurat = true;
    f.suratGiven = true;
    return done('Daun sambilotonya segar. Ini ramuan pertama dan surat bercap Ibu. Tunjukkan pada Pak Bram!', 'give', { toast: 'Kamu mendapat Surat Tabib' });
  }
  if (f.ratnaKnows && !f.hasDaun) {
    const first = !f.needDaun;
    f.needDaun = true;
    return done(first ? 'Gejala begitu perlu segera ditangani. Bawakan Ibu daun sambiloto. Si Tito di dekat sumur tahu tempatnya.' : 'Daun sambilotonya belum ada, Nak. Tanyakan Tito, ajak dia baik-baik.', 'point', first ? { toast: 'Tugas baru: cari daun sambiloto' } : {});
  }
  if (f.hasDaun && !f.ratnaKnows) return done('Daun sambiloto! Untuk siapa? Ceritakan gejalanya: panas? batuk? sejak kapan?', 'think');
  if (a.sakit) return done('Sakit apa? Sebutkan gejalanya, supaya Ibu tidak salah ramu.', 'think');
  if (a.topik === 'surat' || a.niat === 'minta') return done('Surat itu bukan kertas kosong. Siapa yang sakit, dan apa yang dirasakannya?', 'think');
  if (a.niat === 'pamit') return done('Jaga diri, Nak.', 'wave');
  if (a.topik === 'npc') return done('Ibu sudah meramu jamu sejak sebelum gerbang itu dicat.', 'nod');
  if (a.niat === 'puji') return done('Ah, kamu ini. Manis sekali.', 'happy');
  return done(pick(world, 'ratnaTalk', ['Malam begini keluar rumah, pasti ada yang penting. Ceritakan.', 'Ibu dengarkan, Nak.']), 'nod');
}

function titoTurn(world, a, done, me, f) {
  if (a.topik === 'kentongan' && f.caseOn && !world.clues.saksi) {
    if (me.trust < 40) return done('Aku lihat sesuatu... tapi aku belum kenal Kakak.', 'shake');
    world.clues.saksi = true;
    return done('Tadi aku lihat bayangan berkaki empat menyeret sesuatu yang bunyinya tok-tok!', 'point', { toast: 'Bukti baru: kesaksian Tito' });
  }
  if (!f.daunKnown && (me.trust >= 58 || (a.niat === 'janji' && me.trust >= 40) || (a.topik === 'daun' && a.tulus >= 1.6 && me.trust >= 44))) {
    f.daunKnown = true;
    return done('Daun yang pahit itu? Di bawah beringin besar! Yang bersinar kena cahaya bulan. Itu, di sana!', 'point', { toast: 'Daun sambiloto terlihat di bawah beringin' });
  }
  if (a.topik === 'daun') {
    return f.daunKnown
      ? done('Di bawah beringin, Kak. Yang bersinar!', 'point')
      : done('Aku tahu... tapi Ibu bilang jangan gampang percaya orang asing. Kita belum kenal.', 'shake');
  }
  if (a.sakit) return done('Adik Kakak sakit? Aku juga pernah demam. Nggak enak banget...', 'think');
  if (a.niat === 'sapa') return done('H-halo. Aku Tito.', 'wave');
  if (a.niat === 'puji') return done('Hehe. Jarang ada yang bilang begitu.', 'happy');
  if (a.niat === 'janji') return done('Janji ya? Awas kalau bohong.', 'nod');
  if (a.niat === 'pamit') return done('Dadah, Kak.', 'wave');
  return done(pick(world, 'titoTalk', ['Kunang-kunangnya banyak malam ini.', 'Kakak bukan mau marahin aku, kan?', 'Aku hafal semua pohon di sini, lho.']), 'think');
}

/** Contoh kalimat sesuai keadaan, sekadar pemancing ide. */
export function ideas(world, id) {
  const f = world.flags;
  if (world.npc[id].grudge) return ['Maaf, tadi aku sedang panik.', 'Aku tidak bermaksud kasar.'];
  if (id === 'karso' || id === 'sari' || id === 'jaka') return sideIdeas(world, id);
  if (id === 'bram') {
    return f.hasSurat
      ? ['Ini surat dari Bu Ratna, Pak.']
      : ['Selamat malam, Pak. Boleh saya masuk?', 'Adik saya demam tinggi sejak sore.', 'Di mana saya bisa dapat surat tabib?'];
  }
  if (id === 'ratna') {
    return f.hasDaun
      ? ['Ini daunnya, Bu. Adik saya panas dan menggigil.']
      : ['Bu, adik saya demam dan menggigil.', 'Boleh minta surat untuk Pak Bram?', 'Daun itu tumbuh di mana?'];
  }
  if (f.caseOn && !world.clues.saksi) return ['Hai, kamu sedang apa?', 'Kamu lihat siapa yang membawa kentongan?'];
  return ['Hai, kamu sedang apa?', 'Kamu tahu di mana daun sambiloto?', 'Aku janji nanti bantu cari kunang-kunang.'];
}

export function objective(world) {
  const f = world.flags;
  if (world.ending) return 'Cerita selesai';
  if (f.hasSurat) return 'Tunjukkan surat tabib pada Pak Bram';
  if (f.hasDaun) return 'Serahkan daun pada Bu Ratna dan jelaskan gejala adikmu';
  if (f.daunKnown) return 'Petik daun sambiloto di bawah beringin';
  if (f.needDaun) return 'Cari daun sambiloto. Tito di dekat sumur tahu tempatnya';
  if (f.bramKnows) return 'Temui Bu Ratna di tenda untuk surat tabib';
  return 'Temukan cara masuk ke desa';
}

/** Daftar misi warga untuk ditampilkan di layar. */
export function missionList(world) {
  const f = world.flags;
  return [
    { done: f.badge, text: f.badge ? 'Teka-teki Mbah Karso' : f.riddleOn ? `Teka-teki Mbah Karso ${world.riddle}/3` : 'Sapa Mbah Karso di dekat beringin' },
    { done: f.catDone, text: f.catDone ? 'Kucing Bu Sari' : f.hasCat ? 'Antar Belang ke Bu Sari' : f.catAsked ? 'Cari Belang di belakang tenda tabib' : 'Bu Sari di warung tampak cemas' },
    { done: f.caseSolved, text: f.caseSolved ? 'Kentongan yang hilang' : f.caseOn ? `Kentongan hilang: ${clueCount(world)} bukti` : 'Jaka di pos ronda butuh bantuan' },
  ];
}

export const ENDINGS = {
  warga: ['Dibela Warga', 'Kebaikanmu kembali padamu. Warga mengantarmu sampai gerbang, dan adikmu tertolong sebelum fajar.'],
  pahlawan: ['Pahlawan Desa Lentera', 'Surat di tangan dan seluruh warga di belakangmu. Malam ini akan diceritakan Mbah Karso bertahun-tahun.'],
  surat: ['Jalan yang Benar', 'Surat Bu Ratna membuka gerbang. Sebelum fajar, demam adikmu mulai turun.'],
  percaya: ['Dipercaya', 'Tanpa selembar surat pun, kejujuranmu meluluhkan Pak Bram. Ia mengantarmu sendiri.'],
  ditahan: ['Bermalam di Pos Jaga', 'Ancaman tidak membuka gerbang. Obat untuk adikmu harus menunggu pagi.'],
  terlambat: ['Fajar Mendahului', 'Terlalu banyak bicara, terlalu sedikit hasil. Gerbang baru terbuka saat matahari terbit.'],
};
