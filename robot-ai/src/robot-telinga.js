/* =========================================================
   ROBOT TELINGA: bunyi = daftar nada [f awal, f akhir, mulai, lama, keras, desis].
   Bunyi dimainkan, digambar, dan diubah jadi ciri dari daftar yang SAMA.
   ========================================================= */
const FE = ['keras', 'tinggi', 'meliuk', 'cepat', 'melodi', 'desis', 'panjang'];
const FE_TXT = { keras: ['suara keras', 'suara pelan'], tinggi: ['nada tinggi', 'nada rendah'], meliuk: ['nada meliuk', 'nada rata'], cepat: ['banyak ketukan', 'sedikit ketukan'],
  melodi: ['bermelodi', 'tidak bermelodi'], desis: ['mendesis', 'tidak mendesis'], panjang: ['bunyi panjang', 'bunyi pendek-pendek'] };
const semi = (f) => Math.round(12 * Math.log2(f / 440));
function soundFeats(ns) {
  const n = ns.length, avg = (g) => ns.reduce((a, x) => a + g(x), 0) / n, tone = ns.filter((x) => !x[5]);
  return [Math.max(...ns.map((x) => x[4])), clamp(avg((x) => Math.log2(Math.sqrt(x[0] * x[1]) / 150)) / 4.4, 0, 1), clamp(avg((x) => Math.abs(Math.log2(x[1] / x[0]))) * 1.6, 0, 1),
    clamp(n / 8, 0, 1), clamp((new Set(tone.map((x) => semi(x[0]))).size - 2) / 2, 0, 1), avg((x) => x[5] || 0), clamp(Math.max(...ns.map((x) => x[3])) / 1.1, 0, 1)];
}
const tune = (fs, d, v) => (k) => fs.map((f, i) => [f * k, f * k, i * d, d * 0.88, v]);
const snd = (name, fact, g, y, gen) => ({ name, fact, g, y, make() { const ns = gen(between(0.94, 1.06)).map((x) => { x = x.slice(); x[4] = clamp(x[4] * between(0.92, 1.08), 0.1, 1); return x; }); return { ns, f: soundFeats(ns) }; } });
const SOUNDS = {
  ambulans: snd('Ambulans', 'minta jalan, darurat', 'p', 1, (k) => [0, 1, 2, 3].map((i) => (i % 2 ? [1150 * k, 650 * k, i * 0.36, 0.35, 0.95] : [650 * k, 1150 * k, i * 0.36, 0.35, 0.95]))),
  alarm: snd('Alarm', 'tanda kebakaran', 'p', 1, (k) => [0, 1, 2, 3, 4, 5].map((i) => [2100 * k, 2100 * k, i * 0.23, 0.13, 1])),
  klakson: snd('Klakson', 'awas, ada mobil!', 'p', 1, (k) => [[430 * k, 430 * k, 0, 1.05, 0.95]]),
  peluit: snd('Peluit', 'tanda berhenti', 'p', 1, (k) => [[2300 * k, 2500 * k, 0, 0.35, 0.9], [2300 * k, 2500 * k, 0.5, 0.7, 0.9]]),
  burung: snd('Burung', 'kicau pagi', 'n', 0, (k) => [0, 1, 2, 3, 4].map((i) => [2400 * k, 3300 * k, i * 0.24, 0.09, 0.3])),
  hujan: snd('Hujan', 'gerimis di atap', 'n', 0, (k) => [[1800 * k, 1800 * k, 0, 1.4, 0.35, 1]]),
  jam: snd('Jam', 'detik jam dinding', 'n', 0, (k) => [0, 1, 2, 3].map((i) => [1300 * k, 1300 * k, i * 0.34, 0.04, 0.3])),
  kipas: snd('Kipas', 'kipas angin menyala', 'n', 0, (k) => [[260 * k, 260 * k, 0, 1.4, 0.3, 1]]),
  telolet: snd('Telolet', 'klakson bus, untuk hiburan', 'x', 0, tune([392, 494, 587, 784, 587, 659, 494], 0.2, 0.95)),
  eskrim: snd('Es krim', 'lagu penjual es krim', 'x', 0, tune([523, 659, 784, 1046, 784, 880, 659, 523], 0.17, 0.85)),
  bel: snd('Bel sekolah', 'waktunya istirahat', 'x', 0, tune([880, 698, 784, 523], 0.36, 0.9)),
  karaoke: snd('Karaoke', 'tetangga bernyanyi', 'x', 0, (k) => [[330, 392], [440, 440], [392, 349], [523, 587], [440, 392]].map(([a, b], i) => [a * k, b * k, i * 0.29, 0.27, 0.9])),
};
function randomSound() {
  const n = 1 + rnd(8), base = between(200, 2200), v = pickOne([0.25, 0.4, 0.75, 0.95]), hiss = Math.random() < 0.2 ? 1 : 0, d = 1.4 / n, mel = Math.random() < 0.5, sl = Math.random() < 0.45 ? between(0.6, 1.7) : 1;
  const ns = Array.from({ length: n }, (_, i) => { const f = mel ? base * Math.pow(2, pickOne([0, 2, 4, 5, 7, 9, 12]) / 12) : base; return [f, f * sl, i * d, d * between(0.4, 0.9), v, hiss]; });
  return { id: ++uid, name: '', fact: '', ns, f: soundFeats(ns) };
}
/* mainkan bunyi */
let playing = { id: 0, t0: 0 }, liveNodes = [], noiseBuf = null;
function playSound(it) {
  if (!Sound.on) return; const c = Sound.ensure(); if (!c) return;
  liveNodes.forEach((n) => { try { n.stop(); } catch (e) {} }); liveNodes = []; playing = { id: it.id, t0: S.time };
  for (const [f1, f2, t, d, v, h] of it.ns) {
    const g = c.createGain(), at = c.currentTime + 0.05 + t, vol = v * v * 0.13; let o;
    g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(vol, at + Math.min(0.02, d / 3)); g.gain.setValueAtTime(vol, at + d * 0.7); g.gain.exponentialRampToValueAtTime(0.0001, at + d);
    if (h) {
      if (!noiseBuf) { noiseBuf = c.createBuffer(1, c.sampleRate * 2, c.sampleRate); const a = noiseBuf.getChannelData(0); for (let i = 0; i < a.length; i++) a[i] = Math.random() * 2 - 1; }
      o = c.createBufferSource(); o.buffer = noiseBuf; const b = c.createBiquadFilter(); b.type = 'bandpass'; b.frequency.value = f1; b.Q.value = 0.8; o.connect(b).connect(g);
    } else { o = c.createOscillator(); o.type = v > 0.6 ? 'square' : 'sine'; o.frequency.setValueAtTime(f1, at); o.frequency.exponentialRampToValueAtTime(f2, at + d); const b = c.createBiquadFilter(); b.type = 'lowpass'; b.frequency.value = 3600; o.connect(b).connect(g); }
    g.connect(c.destination); o.start(at); o.stop(at + d + 0.02); liveNodes.push(o);
  }
}
/* gambar bunyi: kanan = waktu, atas = nada tinggi, tebal & merah = keras */
function drawSound(it, x, y, r, big) {
  if (!big && it.name && S.mod !== 'latihan') y -= r * 0.16;
  const w = r * 1.8, h = r * (big ? 1.5 : 1.25), T = 1.5, X = (t) => x - w / 2 + r * 0.14 + (t / T) * (w - r * 0.28), Y = (f) => y + h * 0.38 - clamp(Math.log2(f / 180) / 4.4, 0, 1) * h * 0.76;
  ctx.save(); rr(x - w / 2, y - h / 2, w, h, r * 0.2); ctx.fillStyle = col('screen'); ctx.fill(); ctx.strokeStyle = col('ink'); ctx.lineWidth = Math.max(2, r * 0.045); ctx.stroke(); ctx.clip();
  for (const [f1, f2, t, d, v, hiss] of it.ns) {
    const C = v > 0.6 ? col('merah') : col('biru'), lw = Math.max(1.5, r * (0.05 + v * 0.13));
    if (hiss) { ctx.fillStyle = C; for (let i = 0; i < 46; i++) { const a = (i * 0.7549) % 1, b = (i * 0.5698 + 0.2) % 1; ctx.beginPath(); ctx.arc(X(t + a * d), Y(f1) + (b - 0.5) * h * 0.5, Math.max(1, r * 0.03), 0, 7); ctx.fill(); } } else { ctx.strokeStyle = C; ctx.lineWidth = lw; line(X(t), Y(f1), X(t + d), Y(f2)); }
  }
  if (playing.id === it.id && S.time - playing.t0 < 1.7) { ctx.strokeStyle = col('face'); ctx.lineWidth = 2.5; const q = X(S.time - playing.t0); line(q, y - h / 2, q, y + h / 2); }
  ctx.restore();
  if (!big && it.name && r > 24 && S.mod !== 'latihan') text(it.name, x, y + r * 0.88, 15, { min: 9, maxW: r * 2.3 });
}
const APP = labelApp({
  classes: ['Biasa', 'Bahaya'], noun: 'bunyi', konN: 8, minBad: 7, cellMax: 118,
  species: SOUNDS, feats: FE, phrase: (k, x) => FE_TXT[k][x >= 0.5 ? 0 : 1], label: (k) => FE_TXT[k][0], draw: drawSound, onShow: (it) => playSound(it),
  konDeck: () => shuffle([...groupItems('p', 4), ...groupItems('n', 4)]), konTests: (x) => (x ? groupItems('x', 8) : [...groupItems('p', 5), ...groupItems('n', 5)]),
  misTests: () => [...groupItems('p', 8), ...groupItems('x', 8), ...groupItems('n', 4)],
  surprise: (k, n) => `${k} dari ${n} bunyi hiburan dikira bahaya!`, hintLabel: 'Dengar, lalu seret ke kiri atau kanan', winText: 'Kakek tenang!',
  patternTitle: 'Pola yang ditemukan Tobi', patternDone: 'Ciri terpenting bagi Tobi', drawFeats: (it, R) => featList(it, R),
  sources: [{ name: 'Jalan raya', g: 'p' }, { name: 'Keramaian', g: 'x' }, { name: 'Rumah', g: 'n' }], nudgeSrc: 1,
  tip: (W, sp) => `Cari ${D.species[sp].name} di ${{ p: 'Jalan raya', x: 'Keramaian', n: 'Rumah' }[D.species[sp].g]}!`,
  steps: [
    { t: 'Kenalan', x: 'Ini Tobi, robot telinga. Mikrofon mengubah bunyi jadi gambar: ke atas = nada tinggi, tebal merah = keras. Tobi belum tahu mana tanda bahaya.' },
    { t: 'Beri contoh', x: 'Dengarkan 8 bunyi. Beri label Bahaya atau Biasa. Ketuk gambar untuk mengulang bunyinya.' },
    { t: 'Cari ciri', x: 'Tobi membandingkan contohmu. Batang ke kanan menunjuk ke Bahaya, ke kiri menunjuk ke Biasa.' },
    { t: 'Menebak', x: 'Ini bunyi baru tanpa label. Tobi menebak memakai polanya. Ketuk satu gambar untuk mendengar dan melihat alasannya.' },
    { t: 'Kejutan!', x: 'Ada telolet, lagu es krim, bel, dan karaoke. Bunyinya keras, tetapi tidak berbahaya. Tobi belum pernah diberi contohnya.' },
    { t: 'Ringkasan', x: 'Bunyi → angka → pola → tebakan. Tobi tidak mengerti arti sirene. Ia hanya mencocokkan ciri bunyi dari contohmu.' },
  ],
  finds: [
    { id: 'tiru', hint: 'Beri 10 contoh dengan dua label, lalu latih.', got: 'Tobi meniru pola dari labelmu!' },
    { id: 'sama', hint: 'Beri 3 contoh dengan label yang sama semua.', got: 'Label sama semua. Jawaban Tobi juga sama terus!' },
    { id: 'sedikit', hint: 'Latih Tobi dengan 4 contoh atau kurang (dua label).', got: 'Contoh sedikit, pola Tobi masih rapuh.' },
    { id: 'otak', hint: 'Setelah Tobi menebak, ketuk satu bunyi.', got: 'Alasan Tobi hanya ciri bunyi!' },
    { id: 'opini', hint: 'Ajari kata pendapat, misalnya Asyik. Beri 6 contoh.', got: 'Itu seleramu. Temanmu bisa beda!' },
    { id: 'ubah', hint: 'Setelah menebak, tambah contoh lalu latih lagi.', got: 'Contoh baru mengubah tebakan Tobi!' },
  ],
  jel: wordJel([{ id: 'keras', yes: 'Keras', no: 'Tidak keras' }, { id: 'tinggi', yes: 'Tinggi', no: 'Tidak tinggi' }, { id: 'meliuk', yes: 'Meliuk', no: 'Tidak meliuk' },
    { id: 'asyik', yes: 'Asyik', no: 'Tidak asyik', opini: true }, { id: 'kaget', yes: 'Bikin kaget', no: 'Tidak kaget', opini: true }, { id: 'lucu', yes: 'Lucu', no: 'Tidak lucu', opini: true },
    { id: 'tenang', yes: 'Tenang', no: 'Tidak tenang', opini: true }, { id: 'seram', yes: 'Seram', no: 'Tidak seram', opini: true }, { id: 'robot', yes: 'Mirip robot', no: 'Bukan robot', opini: true }], randomSound, 'asyik'),
  goals: [['Contoh bunyi keramaian', 8], ['Bunyi keramaian dikenali', 7], ['Semua tebakan benar', 18]],
  missionText: ['Buka Misi. Beri Tobi 8 contoh dari Keramaian.', 'Buat Tobi mengenali 7 dari 8 bunyi keramaian.', 'Buat Tobi benar 18 dari 20 bunyi.'],
  aria: { konsep: 'Robot Tobi belajar mengenali bunyi bahaya, langkah demi langkah.', jelajah: 'Bunyi acak. Beri label kata lalu latih Tobi.', latihan: 'Gambar soal. Pilih dengan ketukan atau tombol angka.', misi: 'Rumah Kakek Damar. Lampu menyala bila Tobi mendengar bahaya.' },
  quiz: () => [
    pickQ('Bagaimana Tobi "mendengar" bunyi?', ['Bunyi diubah menjadi angka', 'Tobi punya telinga seperti kita', 'Tobi menebak dari cuaca'], 'Mikrofon mengubah getaran bunyi menjadi angka: keras, tinggi, panjang.'),
    visualQ('Ketuk gambar bunyi yang paling KERAS.', ['jam', 'klakson', 'hujan'], 0, 'Garis tebal dan merah berarti keras.'),
    predQ('Tobi hanya belajar dari contoh ini. Ketuk bunyi yang akan dikira BAHAYA.', [['ambulans'], ['klakson'], ['peluit'], ['burung'], ['hujan'], ['jam']], [['kipas'], ['telolet'], ['burung']], 1, 'Telolet keras seperti sirene. Tobi belum punya contoh bunyi keras yang aman.'),
    pickQ('Lampu bahaya menyala tiap ada telolet. Apa perbaikan terbaik?', ['Tambah contoh telolet berlabel Biasa', 'Cabut mikrofonnya', 'Putar telolet lebih keras'], 'Contoh keras-tetapi-aman mengajari Tobi bahwa keras saja tidak cukup.'),
    labelQ('Ada satu label keliru. Ketuk contoh itu!', [['alarm', 1], ['hujan', 0], ['bel', 1], ['klakson', 1], ['jam', 0], ['eskrim', 0]], 'Bel sekolah bukan tanda bahaya. Label keliru membuat Tobi ikut keliru.'),
    pickQ('Semua contoh diberi label BIASA. Saat ada sirene, Tobi menjawab apa?', ['Biasa', 'Bahaya', 'Tobi diam ketakutan'], 'Tanpa contoh Bahaya, Tobi tidak pernah menjawab Bahaya. Itu berisiko!'),
    visualQ('Ketuk gambar bunyi yang bermelodi (nadanya berganti-ganti).', ['alarm', 'eskrim', 'kipas'], 4, 'Lagu es krim naik turun seperti tangga nada.'),
    pickQ('Mana yang paling gawat bagi Kakek yang sulit mendengar?', ['Ada sirene, tetapi lampu tidak menyala', 'Lampu menyala saat ada es krim', 'Lampunya berwarna biru'], 'Bahaya yang terlewat lebih gawat daripada alarm palsu. Karena itu hasil harus diuji.'),
  ],
  hat(INK) { ctx.lineWidth = 9; ctx.strokeStyle = INK; ctx.beginPath(); ctx.arc(0, -138, 68, Math.PI * 1.08, Math.PI * 1.92); ctx.stroke(); ctx.lineWidth = 4; for (const s of [-1, 1]) { rr(s * 68 - 14, -162, 28, 52, 12); ctx.fillStyle = col('straw'); ctx.fill(); ctx.stroke(); } },
  scene(B) {
    ctx.fillStyle = col('hill'); for (let i = 0, x = Math.floor(B.x0 / 90) * 90; x < B.x1; x += 90, i++) { const h = 90 + ((x / 90) * 53 % 130 + 130) % 130; ctx.fillRect(x, L.ground - h, 78, h + 10); }
    ctx.fillStyle = col('sky'); for (let x = Math.floor(B.x0 / 90) * 90; x < B.x1; x += 90) for (let k = 0; k < 2; k++) ctx.fillRect(x + 14 + k * 30, L.ground - 66, 18, 22);
    ctx.fillStyle = col('grass'); ctx.fillRect(B.x0, L.ground, B.w, B.y1 - L.ground);
  },
  prop(W) {        // lampu tanda bahaya milik Kakek
    if (L.tall) return; const e = W.preds[W.sel], on = W.phase === 'hasil' && e && e.y === 1, x = 474, y = 520;
    ctx.lineWidth = 4; ctx.strokeStyle = col('ink'); if (on) { ctx.save(); ctx.globalAlpha = 0.35; dot(x, y, 50, col('merah')); ctx.restore(); }
    rr(x - 26, y + 26, 52, 20, 6); ctx.fillStyle = col('hitam'); ctx.fill(); ctx.stroke(); ctx.beginPath(); ctx.moveTo(x - 20, y + 26); ctx.lineTo(x - 20, y); ctx.arc(x, y, 20, Math.PI, 0); ctx.lineTo(x + 20, y + 26); ctx.closePath(); ctx.fillStyle = on ? col('merah') : col('track'); ctx.fill(); ctx.stroke();
    text('Lampu Kakek', x, y + 66, 18, { halo: true, min: 11 });
  },
});
function visualQ(q, sps, feat, why) {    // jawaban = nilai ciri terbesar
  const cand = sps.map((s) => ({ id: ++uid, ...SOUNDS[s].make(), name: '' })), v = cand.map((c) => c.f[feat]);
  return { q, why, n: 3, ans: v.indexOf(Math.max(...v)), draw: (q2, px, T, top) => cand.forEach((it, i) => { const cw = (L.W - 80) / 3, r = { x: 20 + i * (cw + 20), y: top + 60, w: cw, h: 330 }; card(r, px, qEdge(q2, i)); drawSound(it, r.x + cw / 2, r.y + 170, Math.min(150, cw * 0.42), true); qNum(r, i); S.zones.push(r); }) };
}
boot();
