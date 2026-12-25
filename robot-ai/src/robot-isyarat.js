/* =========================================================
   ROBOT JURU ISYARAT: tangan → 5 titik ujung jari → cari contoh yang paling mirip (tetangga terdekat)
   Isyarat ini kesepakatan kelas, bukan bahasa isyarat BISINDO/SIBI.
   ========================================================= */
const FINGERS = ['Jempol', 'Telunjuk', 'Tengah', 'Manis', 'Kelingking'];
/* tangan kanan, telapak menghadap kita: [pangkal x, y, arah (derajat dari atas), panjang] */
const GEO = [[30, 24, 52, 48], [22, -20, 10, 56], [7, -27, 2, 62], [-9, -25, -6, 56], [-24, -16, -18, 44]];
const POSES = [[1, 1, 1, 1, 1], [1, 0, 0, 0, 0], [0, 0, 0, 0, 0]], PNAME = ['Berhenti', 'Jalan', 'Tolong'];
function handPts(h) {                    // pangkal & ujung tiap jari, sudah diputar/dicermin
  const c = Math.cos(h.rot), s = Math.sin(h.rot), T = (x, y) => { x *= h.mirror ? -1 : 1; return [x * c - y * s, x * s + y * c]; };
  return GEO.map(([bx, by, a, len], i) => { const k = len * (h.fing[i] ? (h.glove ? 0.45 : 1) : 0.14), r = a * Math.PI / 180; return [...T(bx, by), ...T(bx + Math.sin(r) * k, by - Math.cos(r) * k)]; });
}
function handItem(h) { const j = () => (h.exact ? 0 : between(-0.04, 0.04)); return { h, f: handPts(h).flatMap((p) => [p[2] / 60 + j(), p[3] / 60 + j()]) }; }
const hand = (y, kind) => ({ name: PNAME[y] + { kanan: '', kidal: ' (kidal)', sarung: ' (sarung)' }[kind], fact: ['telapak terbuka', 'jempol ke atas', 'tangan mengepal'][y] + { kanan: '', kidal: ', tangan kiri', sarung: ', bersarung' }[kind], g: kind === 'kanan' ? 'p' : 'x', y,
  make: () => handItem({ fing: POSES[y], mirror: kind === 'kidal', glove: kind === 'sarung', rot: between(-0.22, 0.22), skin: 1 + rnd(3) }) });
const HANDS = {}; ['kanan', 'kidal', 'sarung'].forEach((k) => PNAME.forEach((n, y) => { HANDS[k + y] = hand(y, k); }));
const KIND = (k) => [0, 1, 2].map((y) => k + y);
function drawHand(it, x, y, r, big) {
  const h = it.h, P = handPts(h), C = h.glove ? col('sarung') : col('kulit' + h.skin), INK = col('ink'), th = h.glove ? 25 : 19, lw = Math.max(5, 1.3 / (view.scale * r / 100));
  ctx.save(); ctx.translate(x, y + r * 0.12); ctx.scale(r / 100, r / 100);
  const palm = () => { ctx.save(); ctx.rotate(h.rot); if (h.mirror) ctx.scale(-1, 1); rr(-34, -26, 68, 72, 24); ctx.restore(); }, wrist = () => { ctx.save(); ctx.rotate(h.rot); rr(-21, 34, 42, 48, 10); ctx.restore(); };
  wrist(); ctx.fillStyle = h.glove ? C : C; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = lw * 1.4; ctx.stroke();
  ctx.lineWidth = th + lw * 1.4; for (const p of P) line(...p); palm(); ctx.lineWidth = lw * 1.4; ctx.stroke();
  palm(); ctx.fillStyle = C; ctx.fill(); ctx.strokeStyle = C; ctx.lineWidth = th - lw * 0.4; for (const p of P) line(...p);
  ctx.strokeStyle = INK; ctx.lineWidth = lw * 0.7; P.forEach((p, i) => { if (!h.fing[i]) { ctx.beginPath(); ctx.arc(p[2], p[3] + 6, 8, 0.3, Math.PI - 0.3); ctx.stroke(); } });
  if (h.glove) { ctx.save(); ctx.rotate(h.rot); rr(-26, 60, 52, 20, 7); ctx.fillStyle = col('white'); ctx.fill(); ctx.stroke(); ctx.restore(); }
  if (big) { ctx.strokeStyle = col('guide'); ctx.lineWidth = 3; const w = [0, 30]; for (const p of P) { line(w[0], w[1], p[2], p[3]); dot(p[2], p[3], 7, col('guide'), col('bg')); } }
  ctx.restore();
}
/* ---- model: contoh paling mirip ---- */
const dist = (a, b) => Math.sqrt(a.reduce((t, v, i) => t + (v - b[i]) ** 2, 0)), sim = (d) => Math.round(100 * Math.exp(-d * 0.55));
const KNN = {
  make: (exs) => ({ ex: exs.slice(), ep: 0 }), fit(M, n) { M.ep += n; return M; },
  out(M, it) {
    const near = M.ex.map((e) => ({ e, d: dist(it.f, e.it.f) })).sort((a, b) => a.d - b.d).slice(0, 3), v = [0, 0, 0]; near.forEach((n) => { v[n.e.y] += 1 / (n.d + 0.12) ** 2; });
    const y = v.indexOf(Math.max(...v)), t = v[0] + v[1] + v[2]; return { y, near, conf: t ? v[y] / t : 0 };
  },
  why: (M, e) => `paling mirip contoh ${clName(cur(), e.near[0].e.y)}`,
  drawPattern(M, R, px) {                // rata-rata titik jari tiap kelas
    const w = R.w / 3, r = Math.min(R.h * 0.42, w * 0.42); D.classes.forEach((c, y) => {
      const es = M.ex.filter((e) => e.y === y), cx = R.x + (y + 0.5) * w, cy = R.y + R.h * 0.44; text(c, cx, R.y + R.h - 12, 19, { fill: clCol(y), min: 11, maxW: w - 6 }); if (!es.length) return;
      for (const e of es) for (let i = 0; i < 5; i++) { ctx.globalAlpha = 0.35; dot(cx + e.it.f[i * 2] * r * 0.55, cy + r * 0.2 + e.it.f[i * 2 + 1] * r * 0.55, Math.max(3, r * 0.06), clCol(y)); ctx.globalAlpha = 1; }
      ctx.strokeStyle = clCol(y); ctx.lineWidth = Math.max(3, r * 0.07); for (let i = 0; i < 5; i++) { const m = (k) => es.reduce((a, e) => a + e.it.f[i * 2 + k], 0) / es.length; line(cx, cy + r * 0.45, cx + m(0) * r * 0.55, cy + r * 0.2 + m(1) * r * 0.55); }
    }); },
  drawWhy(M, e, R, px) { const n = e.near.length, w = R.w / 3; text('Contoh paling mirip:', R.x + R.w / 2, R.y + 4, 19, { min: 12 }); e.near.forEach((q, i) => { const cx = R.x + R.w / 2 + (i - (n - 1) / 2) * w, r = Math.min(R.h * 0.36, 58); drawHand(q.e.it, cx, R.y + 14 + (R.h - 34) / 2, r * 0.9, false); text(sim(q.d) + '%', cx, R.y + R.h - 10, 19, { fill: clCol(q.e.y), min: 12 }); }); },
};
/* ---- Jelajah: buat isyarat sendiri, tebakan langsung ---- */
const Pose = { fing: [1, 0, 0, 0, 0], mirror: false, glove: false, turn: 0, live: null };
const TURN = [0, 0.3, -0.3];
const poseItem = () => ({ id: ++uid, name: '', fact: '', ...handItem({ fing: Pose.fing.slice(), mirror: Pose.mirror, glove: Pose.glove, rot: TURN[Pose.turn], skin: 2, exact: true }) });
const same = (h) => h.fing.join() === Pose.fing.join();
function poseBtns() {
  const B = [...FINGERS.map((n, i) => ['f' + i, n, !!Pose.fing[i]]), ['mirror', 'Cermin', Pose.mirror], ['glove', 'Sarung', Pose.glove], ['turn', 'Putar', Pose.turn > 0], ['clear', 'Hapus semua', false]];
  fill('poseGrid', B.map(([k, n, on]) => `<button type="button" class="btn" data-k="${k}" aria-pressed="${on}">${n}</button>`).join(''), 'k', poseSet);
}
function poseSet(k) {
  if (k === 'clear') { S.W.jelajah.examples = []; hideBanner(); } else if (k === 'turn') Pose.turn = (Pose.turn + 1) % 3; else if (k[0] === 'f') Pose.fing[+k[1]] = Pose.fing[+k[1]] ? 0 : 1; else Pose[k] = !Pose[k];
  hideHint(); poseCheck(); poseBtns();
}
function poseCheck() {
  const W = S.W.jelajah, ex = W.examples, it = poseItem(), n = [0, 1, 2].map((y) => ex.filter((e) => e.y === y).length); Pose.item = it; Pose.live = ex.length ? KNN.out({ ex }, it) : null;
  const mine = ex.filter((e) => same(e.it.h)), slots = [...new Set(mine.map((e) => e.y))], t = slots.length === 1 ? slots[0] : -1, g = Pose.live ? Pose.live.y : -1, full = n.every((v) => v > 0);
  if (full) addFind('tiga'); if (slots.length > 1) addFind('kembar');
  if (t < 0 || n.filter(Boolean).length < 2) return;
  if (full && g === t && !mine.some((e) => e.it.h.rot === it.h.rot)) addFind('putar');
  if (g !== t && Pose.mirror && !mine.some((e) => e.it.h.mirror)) addFind('cermin'); if (g !== t && Pose.glove && !mine.some((e) => e.it.h.glove)) addFind('sarung');
  if (g === t && (Pose.mirror || Pose.glove) && mine.some((e) => e.it.h.mirror === Pose.mirror && e.it.h.glove === Pose.glove) && mine.some((e) => !e.it.h.mirror && !e.it.h.glove)) addFind('baik');
}
const posePos = () => (L.tall ? { x: 330, y: 262, r: 100 } : { x: 560, y: 208, r: 96 });
const jelIsyarat = {
  init() { Object.assign(Pose, { fing: [1, 0, 0, 0, 0], mirror: false, glove: false, turn: 0 }); S.W.jelajah = makeWorld({ phase: 'bebas', lab: ['Isyarat A', 'Isyarat B', 'Isyarat C'] }); poseCheck(); poseBtns(); },
  hint: () => 'Ketuk ujung jari, lalu Simpan', hud: () => [String(S.W.jelajah.examples.length), 'contoh', `${S.finds.size}/6`, 'temuan'],
  dock: () => ({ extra: ['A', 'B', 'C'].map((t, y) => ['Simpan ' + t, clCss(y)]), go: ['#i-dice', 'Pose acak'] }),
  extra(y) { const W = S.W.jelajah, p = posePos(); if (W.examples.filter((e) => e.y === y).length >= 8) { showBanner('info', 'Kotak ini penuh', 1800); return true; } W.examples.push({ ...entry(Pose.item, y), x: p.x, yy: p.y, r: p.r }); hideHint(); Sound.tick(); poseCheck(); return true; },
  go() { Pose.fing = Pose.fing.map(() => rnd(2)); Pose.mirror = Math.random() < 0.3; Pose.glove = Math.random() < 0.25; Pose.turn = rnd(3); poseCheck(); poseBtns(); return true; },
  side() { poseSet('mirror'); return true; },
  tap(x, y) {
    const p = posePos(), P = handPts({ ...Pose.item.h, glove: false, fing: [1, 1, 1, 1, 1] }), d = P.map((q) => Math.min(...[0.45, 1].map((k) => Math.hypot(p.x + (q[0] + (q[2] - q[0]) * k) * p.r / 100 - x, p.y + p.r * 0.12 + (q[1] + (q[3] - q[1]) * k) * p.r / 100 - y)))), i = d.indexOf(Math.min(...d));
    if (d[i] < Math.max(24, 22 / view.scale)) { Sound.click(); poseSet('f' + i); return true; }
    const h = S.hit.find((q) => Math.hypot(q.x - x, q.y - y) < Math.max(q.r * 1.1, 22 / view.scale)); if (h) { S.W.jelajah.examples = S.W.jelajah.examples.filter((e) => e !== h.e); Sound.click(); poseCheck(); } return true;
  },
  render(px) {
    const W = S.W.jelajah, p = posePos(), v = Pose.live, T = L.tall; L.bins.forEach((R, y) => box(R, clCol(y), W.lab[y], px, W.examples.filter((e) => e.y === y).length));
    drawBot(T ? 100 : 230, T ? 446 : 345, T ? 0.84 : 0.95, v ? 'ABC'[v.y] + '?' : '?', v ? 'senang' : 'bingung'); dot(p.x, p.y, p.r * 1.2, col('panel')); drawHand(Pose.item, p.x, p.y, p.r, true);
    const R = T ? { x: 462, y: 128, w: 246, h: 326 } : { x: 730, y: 92, w: 446, h: 244 }; plate(R, px);
    if (!v) wrap('Buat pose, lalu simpan ke A, B, atau C. Tobi langsung belajar.', R.x + 20, R.y + 46, R.w - 40, 23, 32);
    else { const pc = Math.round(100 * v.conf); text(`${W.lab[v.y]}`, R.x + R.w / 2, R.y + 34, 28, { fill: clCol(v.y), maxW: R.w - 20 }); text(pc < 65 ? `ragu (${pc}%)` : `yakin ${pc}%`, R.x + R.w / 2, R.y + 70, 22); text('paling mirip:', R.x + R.w / 2, R.y + 104, 19);
      const n = T ? 1 : v.near.length; v.near.slice(0, n).forEach((q, i) => { const cx = R.x + R.w / 2 + (i - (n - 1) / 2) * 138; drawHand(q.e.it, cx, R.y + (T ? 196 : 160), T ? 74 : 48, false); text(sim(q.d) + '%', cx, R.y + (T ? 296 : 222), 21, { fill: clCol(q.e.y) }); }); }
    drawEntries(W.examples, -1, px); return true;
  },
};
const B3 = (w, x0, y, h) => [0, 1, 2].map((i) => ({ x: x0 + i * (w + x0), y, w, h }));
const err = (W, k) => W.preds.filter((e) => e.bad && e.it.sp.startsWith(k)).length;
const APP = labelApp({
  classes: ['Berhenti', 'Jalan', 'Tolong'], noun: 'tangan', konN: 9, minBad: 5, cellMax: 104, model: KNN,
  wide: { ...WIDE, bins: B3(373, 20, 356, 236), mid: { x: 390, y: 92, w: 560, h: 246 }, item: { x: 600, y: 186, r: 78 }, bot: { x: 220, y: 345, s: 0.95 }, ground: 420 },
  tall: { ...TALL, bins: B3(226, 10.5, 470, 414) },
  species: HANDS, feats: [], draw: drawHand,
  konDeck: () => shuffle(groupItems(KIND('kanan'), 9)), konTests: (x) => (x ? ['kidal1', 'kidal1', 'kidal0', 'kidal2', 'sarung0', 'sarung0', 'sarung1', 'sarung2'].map((k) => mk(k)) : groupItems(KIND('kanan'), 9)),
  misTests: () => [...groupItems(KIND('kanan'), 12), ...groupItems(KIND('kidal'), 4), ...groupItems(KIND('sarung'), 4)],
  clue: (it) => ['', it.fact], qn: () => '',
  surprise: (k, n) => `${k} dari ${n} tangan salah dibaca!`, hintLabel: 'Seret tangan ke kotak yang cocok', winText: 'Adil untuk semua!',
  patternTitle: 'Titik jari yang diingat Tobi', patternDone: 'Pola titik jari tiap isyarat', sumPola: 'letak titik jari',
  drawFeats(it, R) { drawHand(it, R.x + R.w / 2, R.y + 84, 84, true); text('5 titik ujung jari', R.x + R.w / 2, R.y + 190, 22, { maxW: R.w }); },
  sources: [{ name: 'Tangan kanan', g: KIND('kanan') }, { name: 'Tangan kidal', g: KIND('kidal') }, { name: 'Sarung tangan', g: KIND('sarung') }], nudgeSrc: 1,
  tip: (W) => `Keliru: kidal ${err(W, 'kidal')}, sarung ${err(W, 'sarung')}. Tambah contohnya!`,
  prop(W) {                              // keadilan: tepat berapa persen untuk tiap kelompok?
    if (L.tall || W.phase !== 'hasil') return; const R = { x: 966, y: 92, w: 216, h: 246 }; plate(R, 1 / view.scale); text('Adil?', R.x + R.w / 2, R.y + 26, 23);
    [['kanan', 'Kanan'], ['kidal', 'Kidal'], ['sarung', 'Sarung']].forEach(([k, n], i) => { const es = W.preds.filter((e) => e.it.sp.startsWith(k)), ok = es.filter((e) => !e.bad).length / Math.max(1, es.length), y = R.y + 66 + i * 60; text(n, R.x + 16, y, 20, { align: 'left' }); text(Math.round(ok * 100) + '%', R.x + R.w - 16, y, 20, { align: 'right' });
      rr(R.x + 16, y + 16, R.w - 32, 14, 7); ctx.fillStyle = col('track'); ctx.fill(); if (ok > 0) { rr(R.x + 16, y + 16, Math.max(14, (R.w - 32) * ok), 14, 7); ctx.fillStyle = ok > 0.85 ? col('ok') : col('bad'); ctx.fill(); } });
  },
  steps: [
    { t: 'Kenalan', x: 'Ini Tobi, robot penjaga penyeberangan. Kameranya melihat tangan, tetapi Tobi belum tahu artinya. Isyarat ini kesepakatan kelas kita.' },
    { t: 'Beri contoh', x: 'Beri label 9 tangan: Berhenti (terbuka), Jalan (jempol), atau Tolong (mengepal).' },
    { t: 'Cari ciri', x: 'Tobi tidak melihat "tangan". Ia mencatat letak 5 titik ujung jari dari tiap contoh.' },
    { t: 'Menebak', x: 'Tangan baru datang. Tobi mencari contoh yang titik jarinya paling mirip, lalu meniru labelnya. Ketuk untuk melihatnya.' },
    { t: 'Kejutan!', x: 'Ada tangan kidal dan tangan bersarung. Artinya sama, tetapi letak titik jarinya berbeda dari semua contoh.' },
    { t: 'Ringkasan', x: 'Contoh → titik → kemiripan → tebakan. Bila contoh hanya dari satu macam tangan, Tobi tidak adil bagi yang lain.' },
  ],
  finds: [
    { id: 'tiga', hint: 'Buat 3 pose berbeda. Simpan ke A, B, dan C.', got: 'Tobi punya contoh untuk tiga isyarat!' },
    { id: 'putar', hint: 'Setelah A, B, C terisi, tekan Putar pada pose yang sama.', got: 'Tangan miring masih dikenali, karena masih mirip.' },
    { id: 'cermin', hint: 'Simpan jempol di A, kepalan di B. Lalu cerminkan jempolnya.', got: 'Tangan kidal salah dibaca. Contohnya belum ada!' },
    { id: 'sarung', hint: 'Simpan jempol di A, kepalan di B. Lalu jempol bersarung.', got: 'Sarung tangan menyembunyikan ujung jari!' },
    { id: 'baik', hint: 'Simpan juga pose cermin atau sarung ke kotak yang benar.', got: 'Satu contoh baru, tebakan membaik!' },
    { id: 'kembar', hint: 'Simpan pose yang sama ke dua kotak berbeda.', got: 'Pose kembar membuat Tobi bingung.' },
  ],
  jel: jelIsyarat,
  goals: [['Contoh kidal dan sarung', 8], ['Kidal dan sarung dikenali', 7], ['Semua tebakan benar', 18]],
  missionText: ['Buka Misi. Beri 8 contoh kidal dan sarung tangan.', 'Buat 7 dari 8 tangan kidal dan sarung dikenali.', 'Buat Tobi benar 18 dari 20 tangan.'],
  aria: { konsep: 'Robot Tobi belajar membaca tiga isyarat tangan.', jelajah: 'Buat pose tangan sendiri dan simpan ke tiga kotak.', latihan: 'Gambar soal. Pilih dengan ketukan atau tombol angka.', misi: 'Penyeberangan sekolah. Tambah contoh agar Tobi adil.' },
  quiz() { const base = [['kanan0'], ['kanan0'], ['kanan1'], ['kanan1'], ['kanan2'], ['kanan2']]; return [
    pickQ('Apa yang dicatat Tobi dari sebuah tangan?', ['Letak titik ujung jari', 'Perasaan pemilik tangan', 'Nama pemilik tangan'], 'Kamera mengubah tangan menjadi titik-titik. Titik itu berupa angka.'),
    predQ('Contohnya tangan kanan semua. Ketuk tangan yang akan SALAH dibaca.', base, [['kanan0'], ['kidal1'], ['kanan2']], 'keliru', 'Jempol tangan kiri ada di sisi lain. Tobi belum punya contohnya.'),
    pickQ('Bagaimana Tobi menebak tangan baru?', ['Mencari contoh yang paling mirip', 'Melempar dadu', 'Bertanya pada kamera lain'], 'Tobi meniru label dari contoh yang titik jarinya paling dekat.'),
    labelQ('Ada satu label keliru. Ketuk contoh itu!', [['kanan0', 0], ['kidal1', 1], ['kanan2', 1], ['sarung0', 0], ['kidal2', 2], ['kanan1', 1]], 'Tangan mengepal artinya Tolong, bukan Jalan.'),
    pickQ('Tobi benar 95%, tetapi selalu salah untuk murid kidal. Apakah adil?', ['Tidak, periksa tiap kelompok', 'Ya, 95% sudah tinggi', 'Ya, murid kidal sedikit'], 'Angka rata-rata bisa menyembunyikan kelompok yang dirugikan.'),
    predQ('Tobi sudah diberi contoh kidal. Ketuk tangan yang masih SALAH dibaca.', [...base, ['kidal0'], ['kidal1'], ['kidal2']], [['kidal1'], ['kanan0'], ['sarung0']], 'keliru', 'Contoh kidal tidak menolong sarung tangan. Tiap keadaan perlu contoh.'),
    setQ('Ketuk kumpulan contoh "Berhenti" yang lebih adil.', [[['kanan0'], ['kanan0'], ['kanan0'], ['kanan0'], ['kanan0'], ['kanan0']], [['kanan0'], ['kidal0'], ['sarung0'], ['kanan0'], ['kidal0'], ['sarung0']]], 'Contoh sebaiknya mewakili semua orang yang akan memakainya.'),
    pickQ('Siapa yang bertanggung jawab agar Tobi adil?', ['Manusia yang memilih contoh dan mengujinya', 'Tobi sendiri', 'Tidak ada'], 'Robot tidak tahu apa itu adil. Manusia yang memeriksanya.'),
  ]; },
  hat(INK) { ctx.fillStyle = col('straw'); ctx.beginPath(); ctx.arc(0, -172, 54, Math.PI, 0); ctx.closePath(); ctx.fill(); ctx.stroke(); rr(-66, -178, 132, 13, 6); ctx.fillStyle = col('straw'); ctx.fill(); ctx.stroke(); line(-14, -222, -14, -180); line(14, -222, 14, -180); },
  scene(B) {
    const g = L.ground; ctx.fillStyle = col('hill'); for (let x = Math.floor(B.x0 / 150) * 150, i = 0; x < B.x1; x += 150, i++) { ctx.beginPath(); ctx.arc(x + 60, g - 50, 74, 0, 7); ctx.fill(); }
    ctx.fillStyle = col('grass'); ctx.fillRect(B.x0, g, B.w, B.y1 - g); ctx.fillStyle = col('panel'); for (let x = Math.floor(B.x0 / 120) * 120; x < B.x1; x += 120) { rr(x, B.y1 - 74, 66, 52, 4); ctx.fill(); }
  },
});
boot();
