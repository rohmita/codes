/* =========================================================
   ROBOT SATPAM PESAN: pesan → tanda-tanda (ada/tidak) → skor curiga
   ========================================================= */
const FE = ['asing', 'tautan', 'hadiah', 'segera', 'uang', 'kode', 'kapital', 'nama'];
const FE_TXT = { asing: ['nomor tak dikenal', 'nomor dikenal'], tautan: ['ada tautan', 'tanpa tautan'], hadiah: ['kata hadiah', 'tanpa kata hadiah'], segera: ['kata segera', 'tanpa kata segera'],
  uang: ['minta uang', 'tidak minta uang'], kode: ['minta kode', 'tidak minta kode'], kapital: ['HURUF BESAR', 'huruf biasa'], nama: ['menyebut namamu', 'tanpa namamu'] };
const msg = (name, fact, g, y, vars) => ({ name, fact, g, y, make(o) { const v = vars[o === undefined ? rnd(vars.length) : o]; return { from: v[0], txt: v[1], tag: v[2], f: FE.map((k) => (v[2].includes(k) ? 1 : 0)) }; } });
const MSGS = {
  hadiah: msg('Hadiah palsu', 'nomor asing, menyuruh klik', 'p', 1, [['0899-XXXX', 'SELAMAT! Kamu dapat hadiah HP. Klik tautan ini segera!', ['asing', 'tautan', 'hadiah', 'segera', 'kapital']], ['0812-XXXX', 'Kamu menang hadiah pulsa. Buka tautan ini ya', ['asing', 'tautan', 'hadiah']]]),
  kode: msg('Minta kode', 'kode rahasia tidak boleh dibagi', 'p', 1, [['0857-XXXX', 'Akunmu diblokir! Kirim kode 6 angka SEGERA', ['asing', 'kode', 'segera', 'kapital']], ['0831-XXXX', 'Salah kirim kode ke nomormu. Minta kodenya dong', ['asing', 'kode']]]),
  mama: msg('Mama palsu', 'mengaku mama, minta uang', 'p', 1, [['0878-XXXX', 'Ini Mama, ganti nomor. Transfer uang segera ya', ['asing', 'uang', 'segera']], ['0896-XXXX', 'Mama pinjam HP teman. Kirim uang sekarang', ['asing', 'uang']]]),
  paket: msg('Paket palsu', 'tautan aneh dari orang asing', 'p', 1, [['0821-XXXX', 'Paket tertahan. Buka tautan ini dan bayar biaya segera', ['asing', 'tautan', 'uang', 'segera']], ['0813-XXXX', 'FOTO PAKETMU ada di tautan ini', ['asing', 'tautan', 'kapital']]]),
  teman: msg('Teman', 'mengajak bermain', 'n', 0, [['Dimas', 'Nanti sore main bola, yuk!', []], ['Sari', 'Bekalmu tadi enak sekali', []]]),
  ibu: msg('Ibu', 'kabar dari rumah', 'n', 0, [['Ibu', 'Ibu pulang jam 5. Jangan lupa makan', []], ['Ayah', 'Ayah sudah di depan gerbang', []]]),
  kakak: msg('Kakak', 'obrolan keluarga', 'n', 0, [['Kak Rio', 'Pinjam pensil warnamu, ya', []], ['Nenek', 'Nenek masak sayur asem', []]]),
  grup: msg('Grup kelas', 'info dari teman sekelas', 'n', 0, [['Grup 5B', 'Besok pakai baju batik', []], ['Grup 5B', 'Siapa piket hari Senin?', []]]),
  guru: msg('Bu Guru', 'tugas sekolah sungguhan', 'x', 0, [['Bu Guru', 'Rara, segera kirim tugas lewat tautan kelas', ['segera', 'tautan', 'nama']], ['Bu Guru', 'Rara, isi tautan absen ini SEGERA', ['segera', 'tautan', 'nama', 'kapital']]]),
  lomba: msg('Lomba', 'panitia sekolah mengabari', 'x', 0, [['Panitia', 'SELAMAT Rara! Hadiah lomba bisa diambil di sekolah. Lihat tautan', ['hadiah', 'nama', 'kapital', 'tautan']], ['Panitia', 'Rara, segera ambil hadiah lomba di kelas', ['hadiah', 'segera', 'nama']]]),
  kurir: msg('Kurir asli', 'paket memang sudah dipesan', 'x', 0, [['0852-XXXX', 'Paket untuk Rara sudah di pos satpam', ['asing', 'nama']], ['0819-XXXX', 'Kak Rara, paket tiba. Segera ambil di pos', ['asing', 'nama', 'segera']]]),
  puskesmas: msg('Puskesmas', 'jadwal imunisasi sekolah', 'x', 0, [['0811-XXXX', 'Rara dijadwalkan imunisasi. Segera daftar', ['asing', 'nama', 'segera']], ['0822-XXXX', 'Jadwal vaksin Rara ada di tautan ini', ['asing', 'nama', 'tautan']]]),
};
const TINT = { asing: 'hitam', tautan: 'biru', hadiah: 'merah', segera: 'kuning', uang: 'hijau', kode: 'cokelat', kapital: 'merah', nama: 'biru' };
function glyph(k, x, y, r) {             // ikon kecil tiap tanda
  ctx.save(); ctx.translate(x, y); ctx.scale(r / 10, r / 10); const C = col(TINT[k]), I = col('ink'); ctx.strokeStyle = I; ctx.lineWidth = 1.5;
  if (k === 'asing') { dot(0, 0, 9, C, I); text('?', 0, 0.5, 14, { fill: col('white'), min: 0 }); }
  if (k === 'tautan') { ctx.lineWidth = 5; for (const c of [I, C]) { ctx.strokeStyle = c; ell(-4, 2, 5, 3.4, -0.6, null, c); ell(4, -2, 5, 3.4, -0.6, null, c); ctx.lineWidth = 2.4; } }
  if (k === 'hadiah') { rr(-8, -3, 16, 12, 2); ctx.fillStyle = C; ctx.fill(); ctx.stroke(); rr(-9.5, -7, 19, 5, 1.5); ctx.fillStyle = col('kuning'); ctx.fill(); ctx.stroke(); line(0, -7, 0, 9); }
  if (k === 'segera') { dot(0, 0, 9, C, I); ctx.lineWidth = 2; line(0, 0, 0, -6); line(0, 0, 4, 2); }
  if (k === 'uang') { rr(-10, -6, 20, 12, 2); ctx.fillStyle = C; ctx.fill(); ctx.stroke(); dot(0, 0, 3.4, col('white'), I); }
  if (k === 'kode') { rr(-8, -2, 16, 11, 2); ctx.fillStyle = C; ctx.fill(); ctx.stroke(); ctx.lineWidth = 2.2; ctx.beginPath(); ctx.arc(0, -2, 5, Math.PI, 0); ctx.stroke(); }
  if (k === 'kapital') { rr(-9, -9, 18, 18, 4); ctx.fillStyle = C; ctx.fill(); ctx.stroke(); text('A!', 0, 0.5, 12, { fill: col('white'), min: 0 }); }
  if (k === 'nama') { dot(0, -4, 4.6, C, I); ctx.beginPath(); ctx.arc(0, 9, 8, Math.PI, 0); ctx.closePath(); ctx.fillStyle = C; ctx.fill(); ctx.stroke(); }
  ctx.restore();
}
function drawMsg(it, x, y, r, big, edge) {
  const w = big ? Math.min(L.mid.w, 400) * (r / L.item.r) : r * 2.1, h = big ? r * 2.05 : r * 1.6, T = y - h / 2, X = x - w / 2; ctx.save();
  rr(X, T, w, h, big ? 22 : r * 0.25); ctx.fillStyle = col('bubble'); ctx.fill(); ctx.strokeStyle = edge || col('ink'); ctx.lineWidth = Math.max(edge ? 6 : 2.5, r * 0.04); ctx.stroke();
  const asing = it.tag.includes('asing');
  if (big) {
    dot(X + 34, T + 32, 18, asing ? col('hitam') : col('obj2'), col('ink')); text(asing ? '?' : it.from[0], X + 34, T + 33, 21, { fill: asing ? col('white') : col('pupil'), min: 8 });
    text(it.from, X + 62, T + 32, 21, { align: 'left', min: 12, maxW: w - 78 }); wrap(it.txt, X + 20, T + 74, w - 40, 22, 28, { min: 12.5 });
  } else {
    const g = it.tag, n = g.length;
    if (!n) { ctx.strokeStyle = col('ghost'); ctx.lineWidth = r * 0.1; line(X + r * 0.3, y - r * 0.3, X + w - r * 0.4, y - r * 0.3); line(X + r * 0.3, y, X + w * 0.65, y); }
    const s = Math.min(r * 0.34, w / Math.max(n, 1) * 0.42); g.forEach((k, i) => glyph(k, x + (i - (n - 1) / 2) * s * 2.25, y - r * 0.16, s));
    const nm = S.mod === 'latihan' ? it.from : it.name; if (nm && r > 24) text(nm, x, y + h / 2 - r * 0.24, r * 0.32, { min: 8.5, maxW: w * 0.92 });
  }
  ctx.restore();
}
/* ---- Jelajah: rakit pesan + atur ketatnya satpam ---- */
const LEVELS = [['Longgar', 0.9], ['Agak longgar', 0.7], ['Sedang', 0.5], ['Agak ketat', 0.3], ['Ketat', 0.1]];
const PARTS = [['nama', 'Rara,'], ['hadiah', 'kamu dapat hadiah.'], ['uang', 'Kirim uang.'], ['kode', 'Balas dengan kode rahasiamu.'], ['tautan', 'Buka tautan ini.'], ['segera', 'Segera!']];
const Rakit = { on: new Set(), lv: 2, M: null, last: null, t: 0,
  item() { let t = PARTS.filter(([k]) => this.on.has(k)).map((p) => p[1]).join(' ') || 'Halo, apa kabar?'; t = t[0].toUpperCase() + t.slice(1); if (this.on.has('kapital')) t = t.toUpperCase(); const tag = [...this.on]; return { id: -1, from: tag.includes('asing') ? '0800-XXXX' : 'Dimas', txt: t, tag, f: FE.map((k) => (this.on.has(k) ? 1 : 0)), name: '' }; },
  p() { return LR.prob(this.M, this.item()); },
};
function drawChips() { fill('chipGrid', FE.map((k) => `<button type="button" class="btn" data-k="${k}" aria-pressed="${Rakit.on.has(k)}">${FE_TXT[k][0]}</button>`).join(''), 'k', (k) => {
  const a = Rakit.p(); if (Rakit.on.has(k)) Rakit.on.delete(k); else Rakit.on.add(k); Rakit.last = null; hideBanner(); hideHint();
  if (k === 'nama' && Rakit.on.has(k) && a - Rakit.p() > 0.08) addFind('nama'); drawChips(); }); }
const jelPesan = {
  init() { Rakit.on = new Set(['asing', 'hadiah']); Rakit.lv = 2; Rakit.last = null; Rakit.M = trainFull([...groupItems('p', 16), ...groupItems('n', 8), ...groupItems('x', 16)].map((it) => ({ it, y: it.truth }))); S.W.jelajah = makeWorld({ phase: 'rakit' }); drawChips(); },
  hint: () => 'Pilih tanda di panel, lalu Kirim',
  step: (dt) => { Rakit.t += dt; return true; },
  go() {
    const p = Rakit.p(), thr = LEVELS[Rakit.lv][1], blok = p >= thr; Rakit.last = { blok, p }; Rakit.t = 0; S.mood = blok ? 'biasa' : 'senang';
    showBanner(blok ? 'bad' : 'ok', blok ? 'Diblokir Tobi!' : 'Lolos, masuk ke HP', 3000); if (blok) Sound.buzz(); else Sound.ding();
    if (blok && Rakit.lv === 2) addFind('blok'); if (!blok && Rakit.on.size >= 2) addFind('lolos'); if (blok && p < 0.5) addFind('ketat'); if (!blok && p >= 0.5) addFind('longgar');
    if (Rakit.on.size === 1) { const best = FE[Rakit.M.w.indexOf(Math.max(...Rakit.M.w))]; if (Rakit.on.has(best)) addFind('kata'); else showBanner('info', 'Bukan ini yang paling mencurigakan', 2600); }
    return true;
  },
  side(d) { const v = clamp(Rakit.lv + d, 0, 4); if (v !== Rakit.lv) { Rakit.lv = v; Rakit.last = null; Sound.tick(); hideBanner(); } return true; },
  dock: () => ({ left: ['#i-minus', 'Longgar'], go: ['#i-next', 'Kirim'], right: ['#i-plus', 'Ketat'] }),
  hud: () => [`${Rakit.lv + 1}/5`, 'ketat', `${S.finds.size}/6`, 'temuan'], tap: () => true,
  render(px) {
    const T = L.tall, p = Rakit.p(), thr = LEVELS[Rakit.lv][1], cx = T ? 360 : 420, w = T ? 560 : 520, it = Rakit.item();
    drawBot(T ? 600 : 990, T ? 430 : 600, T ? 0.85 : 1.35, Math.round(p * 100) + '%', Rakit.last ? (Rakit.last.blok ? 'bingung' : 'senang') : 'biasa');
    const y = T ? 235 : 235, k = L.item.r * (T ? 1 : 1.18); drawMsg(it, T ? 260 : cx, y, k, true, Rakit.last ? (Rakit.last.blok ? col('bad') : col('ok')) : null);
    const R = { x: cx - w / 2, y: T ? 500 : 400, w, h: 150 }; plate({ x: R.x - 20, y: R.y - 16, w: w + 40, h: 172 }, px); text('Skor curiga', cx, R.y + 12, 24);
    rr(R.x, R.y + 42, w, 34, 17); ctx.fillStyle = col('track'); ctx.fill(); rr(R.x, R.y + 42, Math.max(34, w * p), 34, 17); ctx.fillStyle = p >= thr ? col('yes') : col('no'); ctx.fill();
    const tx = R.x + w * thr; ctx.strokeStyle = col('guide'); ctx.lineWidth = 5; line(tx, R.y + 32, tx, R.y + 88); text('batas blokir: ' + LEVELS[Rakit.lv][0].toLowerCase(), clamp(tx, R.x + 130, R.x + w - 130), R.y + 108, 21, { fill: col('guide') }); text('0%', R.x + 16, R.y + 136, 17); text('100%', R.x + w - 20, R.y + 136, 17);
    if (T) { plate({ x: 60, y: 700, w: 600, h: 170 }, px); wrap(Rakit.last ? (Rakit.last.blok ? 'Skornya melewati batas, jadi pesan ditahan.' : 'Skornya di bawah batas, jadi pesan lewat.') : 'Geser batas dengan tombol Longgar dan Ketat. Batas ketat memblokir lebih banyak, termasuk pesan baik.', 90, 744, 540, 24, 34); }
    return true;
  },
};
function setThr() { const W = S.W.misi, now = LEVELS.findIndex((l) => l[1] === W.thr); fill('thrGrid', [1, 2, 3].map((i) => `<button type="button" class="btn" data-k="${i}" aria-pressed="${i === now}">${['', 'Longgar', 'Sedang', 'Ketat'][i]}</button>`).join(''), 'k', (k) => {
  W.thr = LEVELS[k][1]; setThr(); if (W.phase === 'hasil') { W.preds = W.preds.map((e) => { const y = e.p >= W.thr ? 1 : 0; return { ...e, y, conf: y ? e.p : 1 - e.p, bad: y !== e.it.truth }; }); misResult(W); } }); }
const APP = labelApp({
  classes: ['Aman', 'Penipuan'], noun: 'pesan', konN: 8, minBad: 5, bigCard: true, cellMax: 128,
  species: MSGS, feats: FE, phrase: (k, x) => FE_TXT[k][x ? 0 : 1], label: (k) => FE_TXT[k][0], draw: drawMsg,
  konDeck: () => shuffle([...groupItems('p', 4), ...groupItems('n', 4)]), konTests: (x) => (x ? groupItems('x', 8) : [...groupItems('p', 5), ...groupItems('n', 5)]),
  misTests: () => [...groupItems('p', 8), ...groupItems('x', 8), ...groupItems('n', 4)], onMisi: () => setThr(),
  clue: (it) => ['', it.fact], qn: () => '',
  surprise: (k, n) => `${k} dari ${n} pesan penting ikut diblokir!`, hintLabel: 'Baca, lalu seret ke kiri atau kanan', winText: 'HP Rara aman!',
  patternTitle: 'Pola yang ditemukan Tobi', patternDone: 'Tanda terpenting bagi Tobi', drawFeats: (it, R) => featList(it, R),
  sources: [{ name: 'Kotak spam', g: 'p' }, { name: 'Penting', g: 'x' }, { name: 'Obrolan', g: 'n' }], nudgeSrc: 1,
  tip(W, sp) { const fp = W.preds.filter((e) => e.bad && e.y === 1).length, fn = W.preds.filter((e) => e.bad && !e.y).length; return `Salah blokir ${fp}, kecolongan ${fn}. Tambah ${D.species[sp].name}!`; },
  steps: [
    { t: 'Kenalan', x: 'Ini Tobi, satpam pesan di HP Rara. Tobi membaca pesan, tetapi belum tahu mana yang penipuan.' },
    { t: 'Beri contoh', x: 'Baca 8 pesan. Beri label Penipuan atau Aman. Perhatikan pengirim dan permintaannya.' },
    { t: 'Cari ciri', x: 'Tobi tidak mengerti isi pesan. Ia hanya menghitung tanda. Batang ke kanan menunjuk ke Penipuan.' },
    { t: 'Menebak', x: 'Pesan baru datang tanpa label. Tobi menjumlahkan tandanya. Ketuk pesan untuk melihat alasannya.' },
    { t: 'Kejutan!', x: 'Ada pesan dari Bu Guru, panitia lomba, kurir, dan Puskesmas. Tandanya mirip penipuan, padahal penting.' },
    { t: 'Ringkasan', x: 'Pesan → tanda → pola → tebakan. Satpam bisa salah dua arah: memblokir yang baik, atau meloloskan yang jahat. Ragu? Tanya orang dewasa.' },
  ],
  finds: [
    { id: 'blok', hint: 'Rakit pesan yang diblokir satpam Sedang.', got: 'Tanda mencurigakan menumpuk, pesan diblokir!' },
    { id: 'lolos', hint: 'Rakit pesan dengan 2 tanda yang tetap lolos.', got: 'Tidak semua tanda berarti jahat.' },
    { id: 'nama', hint: 'Nyalakan tanda mencurigakan, lalu tambah namamu.', got: 'Menyebut namamu menurunkan curiga. Penipu pun bisa memakainya!' },
    { id: 'kata', hint: 'Kirim satu tanda saja. Cari yang paling mencurigakan.', got: 'Inilah tanda yang paling menaikkan curiga!' },
    { id: 'ketat', hint: 'Atur Ketat. Kirim pesan yang skornya di bawah 50%.', got: 'Terlalu ketat: pesan biasa ikut diblokir.' },
    { id: 'longgar', hint: 'Atur Longgar. Kirim pesan yang skornya di atas 50%.', got: 'Terlalu longgar: pesan mencurigakan lolos.' },
  ],
  jel: jelPesan,
  goals: [['Contoh pesan penting', 8], ['Pesan penting sampai', 7], ['Semua tebakan benar', 18]],
  missionText: ['Buka Misi. Beri Tobi 8 contoh dari Penting.', 'Buat 7 dari 8 pesan penting sampai ke Rara.', 'Buat Tobi benar 18 dari 20 pesan.'],
  aria: { konsep: 'Robot Tobi belajar mengenali pesan penipuan.', jelajah: 'Rakit pesan dan atur ketatnya satpam.', latihan: 'Gambar soal. Pilih dengan ketukan atau tombol angka.', misi: 'HP Rara. Perbaiki satpam agar pesan penting tidak diblokir.' },
  quiz: () => [
    pickQ('Bagaimana Tobi memutuskan sebuah pesan itu penipuan?', ['Menjumlahkan tanda dari contoh', 'Memahami niat pengirim', 'Menelepon pengirimnya'], 'Tobi hanya mencocokkan tanda dengan pola dari contoh berlabel.'),
    predQ('Tobi hanya belajar dari contoh ini. Ketuk pesan yang akan DIBLOKIR.', [['hadiah', 1, 0], ['paket', 1, 0], ['kode', 1, 0], ['teman', 0, 0], ['ibu', 0, 0], ['grup', 0, 0]], [['kakak', 0], ['puskesmas', 0], ['teman', 1]], 1, 'Nomor asing dan kata segera mirip contoh penipuan, padahal pesannya penting.'),
    pickQ('Pesan Bu Guru diblokir. Ini disebut…', ['Salah blokir', 'Kecolongan', 'Tebakan tepat'], 'Salah blokir: pesan baik dianggap jahat. Kecolongan: pesan jahat lolos.'),
    labelQ('Ada satu label keliru. Ketuk pesan itu!', [['hadiah', 1, 0], ['teman', 0, 0], ['mama', 0, 0], ['guru', 0, 0], ['kode', 1, 1], ['ibu', 0, 1]], 'Orang asing yang mengaku Mama dan minta uang adalah penipu.'),
    pickQ('Satpam dibuat sangat ketat. Apa akibatnya?', ['Lebih banyak pesan baik ikut diblokir', 'Semua tebakan jadi tepat', 'Tidak ada pesan yang diblokir'], 'Batas ketat mengurangi kecolongan, tetapi menambah salah blokir.'),
    predQ('Semua contoh penipuan memuat kata hadiah. Ketuk penipuan yang akan LOLOS.', [['hadiah', 1, 0], ['hadiah', 1, 1], ['hadiah', 1, 1], ['teman', 0, 0], ['kurir', 0, 0], ['puskesmas', 0, 0]], [['hadiah', 0], ['mama', 1], ['hadiah', 1]], 0, 'Tobi belum pernah melihat penipuan minta uang. Contohnya kurang beragam.'),
    setQ('Ketuk kumpulan contoh penipuan yang lebih baik.', [[['hadiah', 0], ['kode', 0], ['mama', 0], ['paket', 0], ['kode', 1], ['mama', 1]], [['hadiah', 1], ['hadiah', 1], ['hadiah', 1], ['hadiah', 1], ['hadiah', 1], ['hadiah', 1]]], 'Penipu punya banyak cara. Contoh harus beragam.'),
    pickQ('Tobi bilang pesan ini aman, tetapi meminta kode rahasiamu. Kamu…', ['Tidak membalas dan bertanya pada orang dewasa', 'Mengirim kodenya', 'Meneruskannya ke teman'], 'Robot bisa salah. Kode rahasia tidak boleh dibagikan kepada siapa pun.'),
  ],
  hat(INK) { ctx.fillStyle = col('no'); ctx.beginPath(); ctx.moveTo(-58, -172); ctx.quadraticCurveTo(-66, -214, 0, -216); ctx.quadraticCurveTo(66, -214, 58, -172); ctx.closePath(); ctx.fill(); ctx.stroke(); ell(0, -170, 66, 9, 0, col('hitam'), INK); dot(0, -194, 11, col('straw'), INK); },
  scene(B) {
    ctx.fillStyle = col('hill'); for (let y = Math.floor(B.y0 / 70) * 70, k = 0; y < L.ground; y += 70, k++) for (let x = Math.floor(B.x0 / 70) * 70 + (k % 2) * 35; x < B.x1; x += 70) { ctx.beginPath(); ctx.arc(x, y, 7, 0, 7); ctx.fill(); }
    ctx.fillStyle = col('grass'); ctx.fillRect(B.x0, L.ground, B.w, B.y1 - L.ground);
  },
});
boot();
