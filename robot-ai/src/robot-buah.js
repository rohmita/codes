/* =========================================================
   ROBOT PENYORTIR MANGGA: tiap sensor memberi ciri tertentu; sensor mati = ciri tak terlihat
   ========================================================= */
const FE = ['kuning', 'bintik', 'lonjong', 'harum', 'empuk', 'berat'];
const FE_TXT = { kuning: ['kulit kuning', 'kulit hijau'], bintik: ['berbintik', 'tanpa bintik'], lonjong: ['lonjong', 'bulat'], harum: ['harum', 'tidak harum'], empuk: ['empuk', 'keras'], berat: ['berat', 'ringan'] };
const SENSORS = [{ id: 'kamera', name: 'Kamera', k: ['kuning', 'bintik', 'lonjong'] }, { id: 'hidung', name: 'Hidung', k: ['harum'] }, { id: 'jari', name: 'Jari', k: ['empuk'] }, { id: 'timbang', name: 'Timbangan', k: ['berat'] }];
const offOf = (on) => SENSORS.filter((s) => !on.has(s.id)).flatMap((s) => s.k);
/* var: jenis; ripe: matang?; hijau: kulit tetap hijau saat matang */
const fruit = (name, shape, ripe, green, g) => ({ name: `${name} ${ripe ? 'matang' : 'mentah'}`, fact: ripe ? (green ? 'hijau, tetapi harum dan empuk' : 'harum dan empuk') : 'keras, belum harum', g, y: ripe ? 1 : 0,
  make() { const v = [ripe && !green ? between(0.75, 1) : between(0, 0.15), ripe && !green && Math.random() < 0.5 ? 1 : 0, shape, ripe ? between(0.75, 1) : between(0, 0.2), ripe ? between(0.7, 1) : between(0, 0.25), Math.random()]; return { ripe, shape, f: v }; } });
const FRUITS = {
  gedongM: fruit('Gedong', 0, true, false, 'p'), golekM: fruit('Golek', 1, true, false, 'p'), gedongU: fruit('Gedong', 0, false, false, 'n'), golekU: fruit('Golek', 1, false, false, 'n'),
  arumM: fruit('Arumanis', 0.7, true, true, 'x'), manaM: fruit('Manalagi', 0.2, true, true, 'x'), arumU: fruit('Arumanis', 0.7, false, true, 'x'), manaU: fruit('Manalagi', 0.2, false, true, 'x'),
};
const WARNA = ['kuning', 'bintik', 'lonjong'];
function mix(a, b, t) { const h = (s) => [1, 3, 5].map((i) => parseInt(s.slice(i, i + 2), 16)), A = h(a), B = h(b); return `rgb(${A.map((v, i) => Math.round(v + (B[i] - v) * t)).join(',')})`; }
function drawFruit(it, x, y, r) {
  const f = it.f, sh = f[2], k = 0.86 + f[5] * 0.2; ctx.save(); ctx.translate(x, y); ctx.scale(r / 100 * k, r / 100 * k); ctx.strokeStyle = col('ink'); ctx.lineWidth = Math.max(5, 1.3 / (view.scale * r / 100));
  const rx = 58 + sh * 20, ry = 58 - sh * 14; ctx.save(); ctx.rotate(-0.28);
  ctx.beginPath(); ctx.moveTo(-rx, -4); ctx.bezierCurveTo(-rx, -ry * 1.35, rx * 0.5, -ry * 1.3, rx, -ry * 0.1); ctx.bezierCurveTo(rx * 1.12, ry * 0.5, rx * 0.3, ry * 1.25, -rx * 0.35, ry); ctx.bezierCurveTo(-rx * 0.9, ry * 0.8, -rx, ry * 0.4, -rx, -4); ctx.closePath();
  ctx.fillStyle = mix(col('hijau'), col('kuning'), f[0]); ctx.fill(); ctx.stroke();
  ctx.save(); ctx.globalAlpha = 0.4; ell(-rx * 0.35, -ry * 0.42, rx * 0.3, ry * 0.18, -0.4, col('white')); ctx.restore();
  if (f[1]) [[-30, 20], [6, 30], [30, 4], [-6, 2], [24, -22]].forEach(([a, b]) => dot(a, b, 5, col('cokelat')));
  if (f[4] > 0.5) { ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(rx * 0.25, ry * 0.35, 15, 0.4, 2.7); ctx.stroke(); }          // bekas tekan: empuk
  ctx.restore();
  ctx.lineWidth = 8; line(-34, -52, -40, -76); ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(-40, -72); ctx.quadraticCurveTo(-6, -104, 30, -80); ctx.quadraticCurveTo(0, -60, -40, -72); ctx.fillStyle = col('hijau'); ctx.fill(); ctx.stroke();
  if (f[3] > 0.5) { ctx.strokeStyle = col('aroma'); ctx.lineWidth = 6; for (const a of [52, 74]) { ctx.beginPath(); ctx.moveTo(a, -34); ctx.bezierCurveTo(a - 14, -52, a + 14, -62, a, -82); ctx.stroke(); } }   // aroma
  ctx.restore();
}
/* ---- Jelajah: laboratorium sensor, contoh sudah berlabel benar ---- */
const CRATES = [{ name: 'Gedong & Golek', g: ['gedongM', 'golekM', 'gedongU', 'golekU'] }, { name: 'Arumanis & Manalagi', g: ['arumM', 'manaM', 'arumU', 'manaU'] }, { name: 'Campur', g: Object.keys(FRUITS) }];
const Lab = { on: new Set(['kamera']), crate: 0 };
function sensorBtns(id, on, fn) { fill(id, SENSORS.map((s) => `<button type="button" class="btn" data-k="${s.id}" aria-pressed="${on.has(s.id)}">${s.name}</button>`).join(''), 'k', (k) => { if (on.has(k)) on.delete(k); else on.add(k); hideBanner(); hideHint(); fn(); }); }
function labReset() {
  S.W.jelajah = makeWorld({ phase: 'siap', off: new Set(offOf(Lab.on)) }); S.W.jelajah.examples = groupItems(CRATES[Lab.crate].g, 16).map((it) => entry(it, it.truth)); S.W.jelajah.tests = groupItems(CRATES[Lab.crate].g, 16);
  sensorBtns('labGrid', Lab.on, labReset); fill('crateGrid', CRATES.map((c, i) => `<button type="button" class="btn" data-k="${i}" aria-pressed="${i === Lab.crate}">${c.name}</button>`).join(''), 'k', (k) => { Lab.crate = Number(k); hideBanner(); labReset(); });
}
const jelBuah = {
  init() { Lab.on = new Set(['kamera']); Lab.crate = 0; labReset(); }, hint: () => 'Pilih sensor dan peti, lalu Latih', selected: () => addFind('otak'), tap: () => S.W.jelajah.phase === 'siap',
  go() { const W = S.W.jelajah; if (W.phase !== 'siap') { labReset(); hideBanner(); return true; } if (!Lab.on.size) { showBanner('info', 'Nyalakan satu sensor dulu', 2200); Sound.buzz(); return true; } hideBanner(); startLearn(W); return true; },
  side: () => false,
  dock() { const W = S.W.jelajah; return W.phase === 'siap' ? { go: ['#i-bot', 'Latih Tobi'] } : W.phase === 'hasil' ? { left: ['#i-prev', 'Sebelum'], go: ['#i-reset', 'Peti baru'], right: ['#i-next', 'Sesudah'] } : null; },
  render(px) {
    const W = S.W.jelajah; if (W.phase !== 'siap') return false; const M = L.mid;
    L.bins.forEach((R, y) => box(R, clCol(y), clName(W, y), px, W.examples.filter((e) => e.y === y).length)); plate(M, px); text('Tobi memakai sensor:', M.x + M.w / 2, M.y + 34, 25, { maxW: M.w - 20 });
    SENSORS.forEach((s, i) => { const on = Lab.on.has(s.id), w = (M.w - 48) / 2, x = M.x + 16 + (i % 2) * (w + 16), y = M.y + 66 + Math.floor(i / 2) * 108; rr(x, y, w, 94, 16); ctx.fillStyle = on ? col('obj2') : col('track'); ctx.fill(); ctx.strokeStyle = on ? col('obj') : col('ghost'); ctx.lineWidth = (on ? 5 : 2) * px; ctx.stroke();
      text(s.name, x + w / 2, y + 34, 25, { fill: on ? col('pupil') : col('text'), maxW: w - 12 }); text(on ? 'nyala' : 'mati', x + w / 2, y + 66, 20, { fill: on ? col('pupil') : col('text') }); });
    drawBot(L.bot.x, L.bot.y, L.bot.s, '?', 'biasa'); drawEntries(W.examples, -1, px); S.hit = []; return true;
  },
  result(W) {
    const n = W.tests.length, ok = n - nBad(W), a = ok / n, on = Lab.on, only = (k) => on.size === 1 && on.has(k); W.off = new Set(offOf(on));
    showBanner(a > 0.85 ? 'ok' : 'bad', `Benar ${ok} dari ${n}`, 4200); if (a > 0.85) Sound.ding(); else Sound.buzz();
    if (only('kamera') && Lab.crate === 0 && a > 0.85) addFind('warna'); if (only('kamera') && Lab.crate === 1 && a < 0.8) addFind('hijau'); if (Lab.crate === 1 && (on.has('hidung') || on.has('jari')) && a > 0.85) addFind('hidung');
    if (only('timbang') && a < 0.8) addFind('berat'); if (on.size === 4 && Lab.crate === 2 && a > 0.85) addFind('semua');
  },
};
let misOn = new Set(['kamera']);
function misSensors() { const W = S.W.misi; sensorBtns('misSensor', misOn, () => { W.off = new Set(offOf(misOn)); if (!misOn.size) { misOn.add('kamera'); W.off = new Set(offOf(misOn)); showBanner('info', 'Tobi butuh paling sedikit satu sensor', 2200); } if (W.phase !== 'label') { W.phase = 'label'; W.sel = -1; nextItem(W); renderSrc(); } misSensors(); }); }
const APP = labelApp({
  classes: ['Mentah', 'Matang'], noun: 'mangga', konN: 8, minBad: 4, misOff: offOf(new Set(['kamera'])),
  species: FRUITS, feats: FE, phrase: (k, x) => FE_TXT[k][x >= 0.5 ? 0 : 1], label: (k) => FE_TXT[k][0], draw: drawFruit,
  konDeck: () => shuffle([...groupItems('p', 4), ...groupItems('n', 4)]), konTests: (x) => (x ? groupItems(['arumM', 'manaM'], 8) : [...groupItems('p', 5), ...groupItems('n', 5)]),
  misTests: () => [...groupItems('p', 6), ...groupItems('n', 6), ...groupItems('x', 8)], onMisi() { misOn = new Set(['kamera']); misSensors(); },
  clue: (it) => [it.name.split(' ')[0], it.fact], qn: () => '',      // jangan membocorkan matang/mentah
  surprise: (k, n) => `${k} dari ${n} mangga matang dikira mentah!`, hintLabel: 'Seret ke Mentah atau Matang', winText: 'Gudang beres!',
  patternTitle: 'Pola yang ditemukan Tobi', patternDone: 'Ciri terpenting bagi Tobi',
  drawFeats: (it, R) => FE.slice(0, 3).map((k, i) => FE_TXT[k][it.f[i] >= 0.5 ? 0 : 1]).forEach((t, j) => text(t, R.x + R.w / 2, R.y + 40 + j * 52, 25, { maxW: R.w })),
  sources: [{ name: 'Kuning', g: 'p' }, { name: 'Selalu hijau', g: 'x' }, { name: 'Mentah', g: 'n' }], nudgeSrc: 1,
  tip: (W, sp) => (D.species[sp].g === 'x' && !misOn.has('hidung') && !misOn.has('jari') ? 'Kamera tidak cukup. Coba sensor lain!' : D.species[sp].g === 'x' && S.goals[0] < 8 ? 'Tambah contoh Selalu hijau!' : null),
  steps: [
    { t: 'Kenalan', x: 'Ini Tobi, robot gudang mangga. Tobi hanya punya kamera. Ia belum tahu mana yang matang.' },
    { t: 'Beri contoh', x: 'Beri label 8 mangga: Matang atau Mentah. Garis wangi berarti harum, lekuk kecil berarti empuk.' },
    { t: 'Cari ciri', x: 'Kamera hanya melihat warna, bintik, dan bentuk. Tobi mencari ciri mana yang menunjuk ke Matang.' },
    { t: 'Menebak', x: 'Sekarang mangga baru. Kulit kuning → Matang. Jalan pintas ini berhasil… untuk sementara.' },
    { t: 'Kejutan!', x: 'Arumanis dan Manalagi tetap hijau walau sudah matang. Kamera Tobi tidak bisa mencium harumnya.' },
    { t: 'Ringkasan', x: 'Contoh → ciri → pola → tebakan. Tobi hanya tahu apa yang diukur sensornya. Ciri yang tidak diukur tidak bisa dipelajari.' },
  ],
  finds: [
    { id: 'warna', hint: 'Kamera saja, peti Gedong & Golek. Latih!', got: 'Warna cukup untuk mangga yang menguning.' },
    { id: 'hijau', hint: 'Kamera saja, peti Arumanis & Manalagi.', got: 'Semua hijau! Kamera tidak bisa membedakan.' },
    { id: 'hidung', hint: 'Peti Arumanis & Manalagi, nyalakan Hidung atau Jari.', got: 'Sensor yang tepat menyelesaikan masalah!' },
    { id: 'berat', hint: 'Matikan semua, sisakan Timbangan.', got: 'Berat tidak ada hubungannya dengan matang.' },
    { id: 'otak', hint: 'Setelah Tobi menebak, ketuk satu mangga.', got: 'Kamu melihat ciri mana yang dipakai Tobi.' },
    { id: 'semua', hint: 'Nyalakan 4 sensor, pilih peti Campur.', got: 'Tobi memilih sendiri ciri yang berguna!' },
  ],
  jel: jelBuah,
  goals: [['Contoh mangga selalu hijau', 8], ['Mangga selalu hijau benar', 7], ['Semua tebakan benar', 18]],
  missionText: ['Buka Misi. Beri 8 contoh dari Selalu hijau.', 'Pilih sensor. Buat 7 dari 8 mangga hijau benar.', 'Buat Tobi benar 18 dari 20 mangga.'],
  aria: { konsep: 'Robot Tobi belajar menyortir mangga matang.', jelajah: 'Laboratorium sensor. Pilih sensor lalu latih Tobi.', latihan: 'Gambar soal. Pilih dengan ketukan atau tombol angka.', misi: 'Gudang Pak Wayan. Pilih sensor dan tambah contoh.' },
  quiz: () => [
    pickQ('Tobi hanya punya kamera. Apa yang TIDAK bisa ia ketahui?', ['Harum buahnya', 'Warna kulitnya', 'Bentuk buahnya'], 'Harum tidak terlihat. Perlu sensor lain.'),
    predQ('Tobi memakai kamera saja. Ketuk yang akan dikira MATANG.', [['gedongM'], ['golekM'], ['gedongM'], ['gedongU'], ['golekU'], ['gedongU']], [['arumM'], ['golekM'], ['manaU']], 1, 'Bagi kamera, kuning = matang. Arumanis matang pun dikira mentah.', offOf(new Set(['kamera']))),
    pickQ('Tobi belajar "kuning = matang". Ini disebut jalan pintas karena…', ['Berhasil pada contoh, tetapi gagal pada jenis lain', 'Tobi berjalan lebih cepat', 'Semua mangga pasti kuning'], 'Ciri mudah bisa menipu. Uji dengan jenis yang berbeda.'),
    labelQ('Ada satu label keliru. Ketuk contoh itu!', [['golekM', 1], ['gedongU', 0], ['arumM', 0], ['manaU', 0], ['manaM', 1], ['gedongM', 1]], 'Arumanis ini harum dan empuk, jadi matang walau hijau.'),
    pickQ('Sensor mana yang paling tidak membantu?', ['Timbangan', 'Hidung', 'Jari'], 'Mangga berat bisa mentah, mangga ringan bisa matang.'),
    predQ('Sekarang Tobi memakai hidung dan jari. Ketuk yang akan dikira MATANG.', [['gedongM'], ['arumM'], ['manaM'], ['gedongU'], ['arumU'], ['manaU']], [['arumU'], ['golekU'], ['manaM']], 1, 'Hidung dan jari menemukan mangga hijau yang harum dan empuk.', WARNA),
    pickQ('Sudah ditambah 20 contoh Arumanis, kamera saja masih gagal. Kenapa?', ['Ciri pembedanya tidak terlihat kamera', 'Contohnya terlalu banyak', 'Tobi sedang malas'], 'Banyak contoh tidak menolong bila ciri pentingnya tidak diukur.'),
    setQ('Ketuk kumpulan contoh yang lebih baik untuk Tobi.', [[['golekM'], ['golekM'], ['golekM'], ['golekM'], ['golekM'], ['golekM']], [['golekM'], ['arumM'], ['gedongU'], ['manaU'], ['gedongM'], ['arumU']]], 'Perlu banyak jenis, juga contoh matang DAN mentah.'),
  ],
  hat(INK) { ctx.beginPath(); ctx.moveTo(-84, -166); ctx.quadraticCurveTo(-20, -190, 0, -222); ctx.quadraticCurveTo(20, -190, 84, -166); ctx.quadraticCurveTo(0, -150, -84, -166); ctx.closePath(); ctx.fillStyle = col('straw'); ctx.fill(); ctx.stroke(); ctx.lineWidth = 2.5; line(-30, -178, -6, -208); line(30, -178, 6, -208); },
  scene(B) {
    ctx.fillStyle = col('hill'); for (let x = Math.floor(B.x0 / 210) * 210 + 60; x < B.x1 + 100; x += 210) { ctx.beginPath(); ctx.arc(x, L.ground - 150, 92, 0, 7); ctx.fill(); ctx.fillRect(x - 12, L.ground - 80, 24, 90); }
    ctx.fillStyle = col('grass'); ctx.fillRect(B.x0, L.ground, B.w, B.y1 - L.ground); ctx.strokeStyle = col('hill'); ctx.lineWidth = 3; for (let y = L.ground + 34; y < B.y1; y += 40) line(B.x0, y, B.x1, y);
  },
});
boot();
