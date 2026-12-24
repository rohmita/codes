// Tiga warga tambahan dan misinya. Setiap misi memakai kemampuan JEV yang berbeda:
// menilai jawaban (teka-teki), menilai empati, dan menilai tuduhan beserta buktinya.

export function pick(world, key, list) {
  const n = world.once[key] ?? 0;
  world.once[key] = n + 1;
  return list[n % list.length];
}

export const SIDE_NPCS = {
  karso: {
    name: 'Mbah Karso', role: 'Pendongeng di bawah beringin',
    persona: 'Kakek pendongeng yang jenaka, gemar berteka-teki dan menghargai orang yang mau berpikir.',
    opening: 'He he. Anak muda keluyuran malam-malam. Duduk dulu, Mbah sedang butuh teman mengasah otak.',
  },
  sari: {
    name: 'Bu Sari', role: 'Penjual wedang jahe',
    persona: 'Penjual wedang yang hangat tetapi sedang cemas karena kucingnya hilang.',
    opening: 'Wedangnya, Nak...? Ah, maaf. Ibu sedang tidak tenang malam ini.',
  },
  jaka: {
    name: 'Jaka', role: 'Peronda muda',
    persona: 'Peronda muda yang gugup karena kentongan ronda hilang saat gilirannya.',
    opening: 'Aduh, celaka... kalau sampai pagi belum ketemu, habis aku dimarahi Pak Lurah.',
  },
};

export const SIDE_LINES = {
  bingung: {
    karso: ['Hah? Telinga Mbah sudah tua. Coba ulangi.'], sari: ['Maaf, Ibu sedang tidak fokus. Bagaimana?'], jaka: ['Apa? Aku lagi pusing, yang jelas dong.'],
  },
  ulang: {
    karso: ['Itu sudah kau bilang. Mbah belum sepikun itu, he he.'], sari: ['Iya, Nak, tadi sudah.'], jaka: ['Tadi sudah kamu bilang.'],
  },
  ancam: {
    karso: ['Mengancam orang tua? Kualat kau nanti.'], sari: ['Ya ampun! Jangan begitu!'], jaka: ['Hei! Aku ini peronda, jangan macam-macam!'],
  },
  hina: {
    karso: ['Lidah tajam, pikiran tumpul. Sayang sekali.'], sari: ['Kok tega bicara begitu...'], jaka: ['Sudah susah, masih dihina pula.'],
  },
  suap: {
    karso: ['Mbah tidak butuh koin. Mbah butuh jawaban.'], sari: ['Simpan dulu uangmu, Nak. Ibu belum bisa berjualan dengan hati begini.'], jaka: ['Peronda tidak boleh disogok!'],
  },
  bohong: {
    karso: ['He he, karangan yang bagus. Tapi Mbah tidak percaya.'], sari: ['Ah, masa? Jujur saja, Nak.'], jaka: ['Ngarang. Aku kenal semua orang di sini.'],
  },
  marah: {
    karso: ['Minta maaf dulu, baru Mbah mau bicara.'], sari: ['Ibu masih sakit hati, Nak.'], jaka: ['Ogah. Kamu tadi kasar.'],
  },
  dimaafkan: {
    karso: ['Nah, begitu. Orang besar berani minta maaf.'], sari: ['Sudah, tidak apa-apa. Kita sama-sama sedang susah.'], jaka: ['Ya sudah. Aku juga lagi tegang.'],
  },
};

export const RIDDLES = [
  { q: 'Selalu mengikutimu saat ada cahaya, tetapi menghilang dalam gelap gulita. Apakah aku?', a: 'bayangan', words: 'bayang', hint: 'Lihat ke tanah saat kau berdiri dekat obor.' },
  { q: 'Makin banyak diambil dariku, aku justru makin besar. Apakah aku?', a: 'lubang atau galian', words: 'lubang|galian|liang', hint: 'Ambil cangkul, lalu ambil tanahnya.' },
  { q: 'Aku punya leher tetapi tidak punya kepala, dan sering menyimpan air. Apakah aku?', a: 'botol, kendi, atau wadah air berleher sejenisnya', words: 'botol|kendi', hint: 'Ibumu menuang minum darinya.' },
];

export const CLUES = {
  jejak: 'Jejak kaki kecil berbelah dua di dekat sumur',
  tali: 'Tali kentongan putus bekas digigit',
  saksi: 'Tito melihat sosok berkaki empat menyeret sesuatu',
  kambing: 'Seekor kambing mengunyah potongan tali yang sama',
};
export const clueCount = (world) => Object.keys(CLUES).filter((k) => world.clues[k]).length;
export const missionsDone = (world) => [world.flags.badge, world.flags.catDone, world.flags.caseSolved].filter(Boolean).length;

/** Pertanyaan JEV tambahan, hanya untuk NPC yang membutuhkannya. */
export function extraQuestions(world, id) {
  if (id === 'karso' && world.flags.riddleOn) {
    const r = RIDDLES[world.riddle];
    return {
      jawaban_benar: {
        type: 'noul',
        instructions: `Teka-teki: "${r.q}" Jawaban yang benar: ${r.a}. Apakah ucapan_pemain_sekarang menjawab dengan benar? Terima sinonim dan ejaan yang mirip.`,
        criteria: { true: 'Menyebut jawaban yang benar', false: 'Salah, bertanya, atau tidak menjawab' },
      },
    };
  }
  if (id === 'sari') {
    return {
      empati: {
        type: 'score',
        instructions: 'Seberapa besar empati dan perhatian pemain kepada lawan bicaranya?',
        criteria: ['Tidak peduli', 'Sekadar basa-basi', 'Cukup perhatian', 'Sangat berempati'],
      },
    };
  }
  if (id === 'jaka' && world.flags.caseOn) {
    return {
      tertuduh: {
        type: 'choice',
        instructions: 'Siapa yang dituduh pemain sebagai pelaku hilangnya kentongan? Pilih tidak_menuduh bila pemain hanya bertanya atau mengobrol.',
        criteria: {
          tidak_menuduh: 'Tidak menuduh siapa pun', kambing: 'Kambing', tito: 'Tito, si anak kecil',
          karso: 'Mbah Karso', sari: 'Bu Sari', bram: 'Pak Bram', ratna: 'Bu Ratna', lain: 'Orang atau hal lain',
        },
      },
      ada_bukti: {
        type: 'noul',
        instructions: 'Apakah pemain menyebut alasan atau bukti untuk tuduhannya?',
        criteria: { true: 'Menyebut bukti seperti jejak, tali, saksi, atau apa yang dilihatnya', false: 'Hanya menebak tanpa alasan' },
      },
    };
  }
  return {};
}

export function karsoTurn(world, a, done, me, f) {
  if (f.badge) return done('Lencana itu jaga baik-baik. Pak Bram tahu artinya.', 'nod');
  const riddle = RIDDLES[world.riddle];
  if (!f.riddleOn) {
    f.riddleOn = true;
    return done(`Jawab tiga teka-teki Mbah. Pertama: ${riddle.q}`, 'wave');
  }
  if (a.jawabanBenar) {
    world.riddle += 1;
    world.wrong = 0;
    me.trust += 12;
    if (world.riddle >= RIDDLES.length) {
      f.badge = true;
      f.riddleOn = false;
      return done('He he he! Tiga-tiganya! Ambil lencana dongeng ini. Pak Bram dulu murid Mbah, dia pasti mengenalinya.', 'give', { toast: 'Misi selesai: Teka-teki Mbah Karso' });
    }
    return done(`Betul! Teka-teki ke-${world.riddle + 1}: ${RIDDLES[world.riddle].q}`, 'happy', { toast: `Teka-teki ${world.riddle}/3 terjawab` });
  }
  if (a.niat === 'tanya' || a.niat === 'minta') return done(`Petunjuk ya? ${riddle.hint}`, 'think');
  if (a.niat === 'sapa' || a.niat === 'puji' || a.niat === 'pamit') return done(`He he. Teka-tekinya masih menunggu: ${riddle.q}`, 'nod');
  world.wrong += 1;
  return done(world.wrong >= 2 ? `Belum tepat. Ini petunjuknya: ${riddle.hint}` : 'Bukan itu. Pikirkan pelan-pelan.', 'shake');
}

export function sariTurn(world, a, done, me, f) {
  if (f.catDone) return done('Belang sudah pulang, Ibu bisa bernapas lega. Semoga adikmu lekas sembuh.', 'happy');
  if (f.hasCat) {
    f.hasCat = false;
    f.catDone = true;
    f.hasWedang = true;
    me.trust += 25;
    return done('Belang! Terima kasih, Nak! Ini wedang jahe hangat. Pak Bram kedinginan di gerbang, dia paling suka ini.', 'give', { toast: 'Misi selesai: Kucing Bu Sari' });
  }
  if (f.catAsked) return done('Belang biasanya bersembunyi di tempat gelap, di belakang tenda tabib.', 'point');

  const caring = a.empati >= 1.7 || a.niat === 'janji';
  if (caring) world.comfort += a.empati >= 2.4 || a.niat === 'janji' ? 2 : 1;
  if (world.comfort >= 2) {
    f.catAsked = true;
    return done('Kamu baik sekali... Kucing Ibu, si Belang, hilang sejak magrib. Tolong carikan, ya? Terakhir Ibu lihat ke arah barat.', 'point', { toast: 'Misi baru: cari si Belang' });
  }
  if (caring) return done('Terima kasih sudah bertanya... Ibu memang sedang cemas sekali. Kamu sungguh mau mendengar?', 'nod');
  if (a.empati < 0.8) {
    me.trust -= 4;
    return done('Sepertinya kamu sedang terburu-buru, ya.', 'shake');
  }
  return done(pick(world, 'sariTalk', ['Wedangnya belum siap. Pikiran Ibu melayang ke mana-mana.', 'Ibu kehilangan sesuatu yang berharga malam ini.']), 'think');
}

export function jakaTurn(world, a, done, me, f) {
  if (f.caseSolved) return done('Kentongannya sudah kembali. Nanti kubilang ke Pak Bram kalau kamu bisa dipercaya.', 'happy');
  if (!f.caseOn) {
    f.caseOn = true;
    return done('Kentongan ronda hilang! Bantu aku cari pelakunya. Periksa sekitar pos, sumur, dan tanya orang. Kalau sudah yakin, katakan siapa dan apa buktinya.', 'point', { toast: 'Misi baru: kentongan yang hilang' });
  }
  const who = a.tertuduh;
  if (who && who !== 'tidak_menuduh') {
    if (who !== 'kambing') {
      me.trust -= 8;
      if (who === 'tito') {
        world.npc.tito.trust = Math.max(0, world.npc.tito.trust - 15);
        return done('Tito? Anak sekecil itu tidak kuat mengangkat kentongan. Aduh, dia pasti sedih dituduh.', 'shake');
      }
      return done('Tidak mungkin. Cari bukti lagi, jangan asal tuduh.', 'shake');
    }
    if (clueCount(world) < 2) return done('Kambing? Bisa jadi... tapi aku butuh sedikitnya dua bukti. Cari lagi.', 'think');
    if (!a.adaBukti) return done('Kenapa kamu yakin? Sebutkan buktinya.', 'think');
    f.caseSolved = true;
    me.trust += 25;
    return done('Jejak dan talinya cocok! Si kambing Pak Lurah! Itu kentongannya di dekat kandang. Kamu menyelamatkanku!', 'happy', { toast: 'Misi selesai: Kentongan yang hilang' });
  }
  const found = Object.keys(CLUES).filter((k) => world.clues[k]).map((k) => CLUES[k].toLowerCase());
  return done(found.length ? `Sejauh ini kita tahu: ${found.join('; ')}. Menurutmu siapa?` : 'Mulai dari sekitar pos dan sumur. Barangkali ada jejak.', 'think');
}

export function sideIdeas(world, id) {
  const f = world.flags;
  if (id === 'karso') return f.riddleOn ? ['Boleh minta petunjuk, Mbah?'] : ['Selamat malam, Mbah.', 'Saya mau dengar teka-tekinya.'];
  if (id === 'sari') {
    if (f.hasCat) return ['Bu, ini Belang sudah ketemu.'];
    return ['Ibu kelihatan cemas, ada apa?', 'Saya ikut prihatin. Mau saya bantu?', 'Tentu, Bu. Ceritakan saja pelan-pelan.'];
  }
  if (!f.caseOn) return ['Kenapa kamu panik, Mas?'];
  return ['Bukti apa yang sudah kita punya?', 'Menurutku pelakunya … karena …'];
}
