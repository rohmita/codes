/* =========================================================
   ROBOT KURIR KAMPUNG: belajar dari hadiah & hukuman (Q-learning sungguhan, tabel per kotak)
   ========================================================= */
const GW = 7, GH = 5, DIR = [[0, -1], [1, 0], [0, 1], [-1, 0]], MAXS = 40;
const RL = { EP: 600, ALPHA: 0.5, GAMMA: 0.9, SECS: 2.6 };
/* S kantor, G rumah tujuan, # rumah, ~ genangan, o koin */
const MAPS = {
  awal: ['S......', '.##.##.', '.......', '.#.##..', '.....#G'],
  koin: ['S.oo...', '.##.##.', '.......', '.#.##..', '.....#G'],
  bebas: ['S.~....', '.#.##..', '...~...', '.#.#.#.', '.....~G'],
  misi: ['S.oo..#', '.#..#..', '..~~...', '#.#.#~.', '.....~G'],
};
const parse = (m) => m.join('').split(''), RW = { paket: 10, koin: 3, basah: -5, langkah: -1 };
const newQ = () => Array.from({ length: GW * GH }, () => [0, 0, 0, 0]);
function move(W, s, a) { const x = s % GW + DIR[a][0], y = Math.floor(s / GW) + DIR[a][1]; if (x < 0 || y < 0 || x >= GW || y >= GH) return s; const t = y * GW + x; return W.map[t] === '#' ? s : t; }
function reward(W, s, t) { let r = W.R.langkah; if (t === s) return r; const c = W.map[t]; if (c === 'G') r += W.R.paket; if (c === 'o') r += W.R.koin; if (c === '~') r += W.R.basah; return r; }
function best(q) { const m = Math.max(...q), i = [0, 1, 2, 3].filter((a) => q[a] > m - 1e-9); return i[rnd(i.length)]; }
const startOf = (W) => W.map.indexOf('S');
function episode(W, eps) {               // satu kali mencoba mengantar
  let s = startOf(W), n = 0, tot = 0;
  for (; n < MAXS && W.map[s] !== 'G'; n++) { const a = Math.random() < eps ? rnd(4) : best(W.Q[s]), t = move(W, s, a), r = reward(W, s, t); tot += r; W.Q[s][a] += RL.ALPHA * (r + (W.map[t] === 'G' ? 0 : RL.GAMMA * Math.max(...W.Q[t])) - W.Q[s][a]); s = t; }
  W.hist.push(n); W.ep++; W.pos = s; return n;
}
function trainN(W, n) { for (let i = 0; i < n; i++) episode(W, Math.max(0.05, 0.5 * (1 - W.ep / (RL.EP * 0.8)))); }
function greedy(W) {                     // jalan memakai ingatan saja
  const path = [startOf(W)]; let coins = 0, wet = 0; for (let n = 0; n < 24 && W.map[path[path.length - 1]] !== 'G'; n++) { const s = path[path.length - 1], t = move(W, s, best(W.Q[s])); path.push(t); if (t !== s) { if (W.map[t] === 'o') coins++; if (W.map[t] === '~') wet++; } }
  return { path, coins, wet, reached: W.map[path[path.length - 1]] === 'G', steps: path.length - 1 };
}
function shortest(W, avoid) { const d = Array(GW * GH).fill(-1), q = [startOf(W)]; d[q[0]] = 0; while (q.length) { const s = q.shift(); if (W.map[s] === 'G') return d[s]; for (let a = 0; a < 4; a++) { const t = move(W, s, a); if (d[t] < 0 && !(avoid && W.map[t] === '~')) { d[t] = d[s] + 1; q.push(t); } } } return -1; }
function makeRun(map, R) { const W = { map: parse(MAPS[map]), R: { ...RW, ...R }, Q: newQ(), hist: [], ep: 0, pos: 0, phase: 'henti', t: 0, res: null, i: 0, arrows: true, trained: false, edited: false, taught: 0 }; W.pos = W.show = startOf(W); const g = cellXY(W, W.pos, { x: 0, y: 0, s: 1 }); W.px = g[0]; W.py = g[1]; return W; }
const cellXY = (W, s, G) => [G.x + (s % GW + 0.5) * G.s, G.y + (Math.floor(s / GW) + 0.5) * G.s];

/* ---- dunia & fase: diam (acak) · pelatih · latih · jalan · henti ---- */
S.W = {};
const cur = () => S.W[S.mod];
const setPos = (W, s) => { W.pos = s; };
function startTrain(W) { if (W.trained) { W.ep = 0; W.hist = []; } W.phase = 'latih'; W.t = 0; W.goal = W.ep + RL.EP; W.res = null; if (reduceMotion) { trainN(W, RL.EP); endTrain(W); } }
function endTrain(W) { if (W.goal > W.ep) trainN(W, W.goal - W.ep); W.trained = true; W.edited = false; if (S.mod === 'konsep' && S.step === 2) { W.phase = 'henti'; setPos(W, startOf(W)); markSeen(2); Sound.ding(); showBanner('ok', `${RL.EP} kali mencoba. Langkahnya makin sedikit!`); } else { W.fresh = true; startWalk(W); } }
function startWalk(W) { W.res = greedy(W); W.i = 0; W.t = 0; W.phase = 'jalan'; setPos(W, W.res.path[0]); if (reduceMotion) { W.i = W.res.path.length - 1; setPos(W, W.res.path[W.i]); endWalk(W); } }
function endWalk(W) {
  W.phase = 'henti'; const r = W.res; S.mood = r.reached ? 'senang' : 'bingung';
  if (r.reached) { showBanner(r.wet ? 'info' : 'ok', `Paket sampai! ${r.steps} langkah${r.wet ? `, ${r.wet} kali basah` : ''}`, 5000); Sound.ding(); }
  else { showBanner('bad', r.coins >= 4 ? `Berputar mengambil ${r.coins} koin. Paket tidak sampai!` : 'Tobi tersesat. Paket tidak sampai', 5000); Sound.buzz(); }
  if (S.mod === 'konsep') markSeen(S.step);
  if (S.mod === 'jelajah') {
    if (r.reached && !W.stale) addFind('sampai'); if (!r.reached && r.coins >= 4) addFind('koin'); if (!r.reached && W.R.paket === 0 && W.trained && !W.stale && r.coins < 4) addFind('tanpa');
    if (r.wet && W.R.basah === 0 && W.trained) addFind('basah'); if (r.reached && !r.wet && r.steps > shortest(W, false)) addFind('memutar'); if (W.stale && !r.reached) addFind('usang');
  }
  if (S.mod === 'misi' && r.reached) {
    setGoal(0, 1); if (!r.wet) setGoal(1, 1);
    if (W.fresh) { W.streak = r.wet ? 0 : (W.streak || 0) + 1; S.goals[2] = Math.max(S.goals[2], Math.min(3, W.streak)); renderGoals(); }
    if (r.wet) showBanner('info', 'Sampai, tetapi basah! Beri hukuman genangan', 6000); else if (S.goals[2] >= 3) { showBanner('ok', 'Teruji 3 kali. Nenek senang!'); Sound.win(); } else showBanner('ok', W.fresh ? `Kering! Teruji ${W.streak} dari 3. Latih lagi` : 'Sampai dan kering! Latih lagi untuk menguji', 6000);
  } else if (S.mod === 'misi') { if (W.fresh) W.streak = 0; showBanner('bad', r.coins >= 4 ? 'Koin terlalu menggoda. Kecilkan hadiahnya!' : 'Tobi tersesat. Besarkan hadiah paket!', 6000); }
  W.fresh = false;
}
function stepRun(dt) {
  const W = cur(); W.t += dt;
  if (W.phase === 'diam' && W.t > 0.55) { W.t = 0; const o = [0, 1, 2, 3].map((a) => move(W, W.pos, a)).filter((t) => t !== W.pos); setPos(W, W.map[W.pos] === 'G' ? startOf(W) : pickOne(o)); }
  else if (W.phase === 'latih') { trainN(W, Math.min(W.goal - W.ep, Math.max(1, Math.round(RL.EP * dt / RL.SECS * (0.3 + W.t))))); if (Math.floor(W.t * 7) !== Math.floor((W.t - dt) * 7)) Sound.tick(); if (W.ep >= W.goal) endTrain(W); }
  else if (W.phase === 'jalan' && W.t > 0.3) { W.t = 0; W.i++; if (W.i < W.res.path.length) { setPos(W, W.res.path[W.i]); const c = W.map[W.pos]; if (c === 'o') Sound.tone(1400, 0.08, 'sine', 0.08); else Sound.tick(); } else endWalk(W); }
  const g = cellXY(W, W.pos, { x: 0, y: 0, s: 1 }), k = reduceMotion || W.phase === 'latih' ? 1 : Math.min(1, dt * 14); W.px += (g[0] - W.px) * k; W.py += (g[1] - W.py) * k;
}
/* ---- Konsep langkah 2: anak menjadi pelatih ---- */
const TEACH = 8;
function propose(W) { if (W.map[W.pos] === 'G') setPos(W, startOf(W)); const o = [0, 1, 2, 3].filter((a) => move(W, W.pos, a) !== W.pos); W.act = Math.random() < 0.6 && Math.max(...W.Q[W.pos]) > 0 ? best(W.Q[W.pos]) : pickOne(o); }
function teach(good) {
  const W = cur(); if (W.taught >= TEACH) { showBanner('info', 'Cukup! Tekan Lanjut', 2200); return; }
  W.Q[W.pos][W.act] += good ? 2 : -2; W.taught++; hideHint(); if (good) { Sound.ding(); setPos(W, move(W, W.pos, W.act)); S.mood = 'senang'; } else { Sound.buzz(); S.mood = 'bingung'; } propose(W);
  if (W.taught === TEACH) { markSeen(1); showBanner('ok', 'Tobi mulai ingat! Tekan Lanjut'); }
}
function setStep(i) {
  let W = S.W.konsep; if (i > 1 && W.taught < TEACH) { if (S.step !== 1) setStep(1); showBanner('info', `Beri ${TEACH} hadiah atau hukuman dulu`, 3000); Sound.buzz(); return; }
  S.step = i; hideBanner(); S.mood = 'biasa'; const n = W.taught;
  if (i === 0) { W = S.W.konsep = makeRun('awal'); W.taught = n; W.phase = 'diam'; W.arrows = false; }
  if (i === 1) { W = S.W.konsep = makeRun('awal'); W.taught = n >= TEACH ? n : 0; W.phase = 'pelatih'; propose(W); if (n >= TEACH) markSeen(1); }
  if (i === 2) { W = S.W.konsep = makeRun('awal'); W.taught = n; startTrain(W); }
  if (i === 3) { W = S.W.konsep = makeRun('awal'); W.taught = n; trainN(W, RL.EP); W.trained = true; startWalk(W); }
  if (i === 4) { W = S.W.konsep = makeRun('koin'); W.taught = n; startTrain(W); }
  if (i === 5) { W.phase = 'ringkas'; markSeen(5); }
  renderSteps(); S.hints.konsep = i < 2; showHintFor('konsep');
}

/* ---- pengatur hadiah (Jelajah & Misi) ---- */
const DIALS = [['paket', 'Paket sampai', 0, 20, 5], ['koin', 'Ambil koin', 0, 5, 1], ['basah', 'Kena genangan', -10, 0, 5], ['langkah', 'Tiap langkah', -2, 0, 1]], sgn = (v) => (v > 0 ? '+' + v : String(v).replace('-', '−'));
function renderDials() {
  const W = cur(); if (!W || !(S.mod === 'jelajah' || S.mod === 'misi')) return;
  $('dials').innerHTML = DIALS.map(([k, n]) => `<div class="dial"><span>${n}</span><button type="button" class="btn btn-icon" data-k="${k}" data-d="-1" aria-label="Kurangi ${n}"><svg class="ico"><use href="#i-minus"/></svg></button><b class="${W.R[k] > 0 ? 'pos' : W.R[k] < 0 ? 'neg' : ''}">${sgn(W.R[k])}</b><button type="button" class="btn btn-icon" data-k="${k}" data-d="1" aria-label="Tambah ${n}"><svg class="ico"><use href="#i-plus"/></svg></button></div>`).join('');
  $('dials').querySelectorAll('button').forEach((b) => b.addEventListener('click', () => { const [k, , lo, hi, st] = DIALS.find((d) => d[0] === b.dataset.k), v = clamp(W.R[k] + st * Number(b.dataset.d), lo, hi); Sound.click(); hideHint(); if (v === W.R[k]) return; W.R[k] = v; forget(W); renderDials(); const again = $('dials').querySelector(`[data-k="${k}"][data-d="${b.dataset.d}"]`); if (again) again.focus({ preventScroll: true }); }));
}
function forget(W) { W.Q = newQ(); W.hist = []; W.ep = 0; W.trained = false; W.stale = false; W.res = null; W.phase = 'henti'; setPos(W, startOf(W)); hideBanner(); }
function startMisi() { S.W.misi = makeRun('misi', { paket: 5, koin: 3, basah: 0, langkah: 0 }); S.goals = [0, 0, 0]; const W = S.W.misi; for (let i = 0; i < 30; i++) { W.Q = newQ(); W.ep = 0; W.hist = []; trainN(W, RL.EP); if (!greedy(W).reached) break; } W.trained = true; setPos(W, startOf(W)); renderGoals(); renderDials(); }

/* ---- gambar ---- */
const gridG = () => (L.tall ? { x: 24, y: 128, s: 96 } : { x: 28, y: 100, s: 88 });
function drawCell(c, x, y, s, i) {
  rr(x + 2, y + 2, s - 4, s - 4, s * 0.14); ctx.fillStyle = col('jalan'); ctx.fill(); ctx.strokeStyle = col('ink'); ctx.lineWidth = Math.max(1.5, s * 0.03); const cx = x + s / 2, cy = y + s / 2, u = s / 100;
  if (c === '#' || c === 'G' || c === 'S') {
    const wall = c === '#' ? col('kuning') : c === 'G' ? col('obj2') : col('biru'); rr(cx - 30 * u, cy - 8 * u, 60 * u, 42 * u, 4 * u); ctx.fillStyle = wall; ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx - 40 * u, cy - 6 * u); ctx.lineTo(cx, cy - 38 * u); ctx.lineTo(cx + 40 * u, cy - 6 * u); ctx.closePath(); ctx.fillStyle = c === '#' ? col('cokelat') : c === 'G' ? col('merah') : col('no'); ctx.fill(); ctx.stroke();
    if (c === 'G') { ctx.fillStyle = col('merah'); ctx.beginPath(); ctx.moveTo(cx, cy + 26 * u); ctx.bezierCurveTo(cx - 26 * u, cy + 8 * u, cx - 12 * u, cy - 6 * u, cx, cy + 6 * u); ctx.bezierCurveTo(cx + 12 * u, cy - 6 * u, cx + 26 * u, cy + 8 * u, cx, cy + 26 * u); ctx.fill(); ctx.stroke(); }
    else if (c === 'S') { rr(cx - 12 * u, cy + 4 * u, 24 * u, 20 * u, 3 * u); ctx.fillStyle = col('cokelat'); ctx.fill(); ctx.stroke(); line(cx, cy + 4 * u, cx, cy + 24 * u); } else { rr(cx - 8 * u, cy + 10 * u, 16 * u, 24 * u, 2 * u); ctx.fillStyle = col('cokelat'); ctx.fill(); ctx.stroke(); }
  }
  if (c === '~') { ell(cx, cy + 6 * u, 36 * u, 22 * u, 0, col('biru'), col('ink')); ctx.strokeStyle = col('white'); ctx.beginPath(); ctx.arc(cx - 8 * u, cy + 4 * u, 13 * u, 3.4, 5); ctx.stroke(); }
  if (c === 'o') { dot(cx, cy, 21 * u, col('kuning'), col('ink')); dot(cx, cy, 13 * u, null, col('cokelat')); }
}
function arrow(x, y, a, r, C, w) { const [dx, dy] = DIR[a]; ctx.strokeStyle = C; ctx.lineWidth = w; line(x - dx * r, y - dy * r, x + dx * r, y + dy * r); line(x + dx * r - (dx + dy) * r * 0.6, y + dy * r - (dy + dx) * r * 0.6, x + dx * r, y + dy * r, x + dx * r - (dx - dy) * r * 0.6, y + dy * r - (dy - dx) * r * 0.6); }
function drawGrid(W, G, o = {}) {
  W.map.forEach((c, i) => drawCell(c, G.x + (i % GW) * G.s, G.y + Math.floor(i / GW) * G.s, G.s, i));
  if (W.res && o.trail) { const p = W.res.path.slice(0, W.phase === 'jalan' ? W.i + 1 : undefined).map((s) => cellXY(W, s, G)); if (p.length > 1) { ctx.save(); ctx.globalAlpha = 0.45; ctx.strokeStyle = col('obj'); ctx.lineWidth = G.s * 0.16; line(...p.flat()); ctx.restore(); } }
  if (W.arrows) W.Q.forEach((q, i) => { if ('#G'.includes(W.map[i])) return; const m = Math.max(...q), lo = Math.min(...q); if (m - lo < 0.05) return; const [x, y] = cellXY(W, i, G), a = q.indexOf(m), k = G.s * 0.33; arrow(x + DIR[a][0] * k, y + DIR[a][1] * k, a, G.s * 0.1, col('ok'), Math.max(2.5, G.s * 0.055)); });
}
function chart(h, R, px, title) {       // langkah tiap percobaan (rata-rata per kelompok)
  plate(R, px); if (title) text(title, R.x + R.w / 2, R.y + 26, 21, { maxW: R.w - 16 }); const x0 = R.x + 22, y0 = R.y + R.h - 34, w = R.w - 44, hh = R.h - (title ? 84 : 56), N = 40, k = Math.max(1, Math.ceil(RL.EP / N));
  ctx.strokeStyle = col('text'); ctx.lineWidth = 2.5 * px; line(x0, y0 - hh, x0, y0, x0 + w, y0); text('percobaan →', R.x + R.w / 2, y0 + 18, 17, { min: 11 });
  const pts = []; for (let i = 0; i < h.length; i += k) { const s = h.slice(i, i + k); pts.push(x0 + (i / RL.EP) * w, y0 - hh * (s.reduce((a, b) => a + b, 0) / s.length) / MAXS); } if (pts.length > 2) { ctx.strokeStyle = col('obj'); ctx.lineWidth = 5 * px; line(...pts); }
}
function renderRun(px) {
  const W = cur(); if (W.phase === 'ringkas') { summary(px); return; } const G = gridG(), T = L.tall; rr(G.x - 10, G.y - 10, G.s * GW + 20, G.s * GH + 20, 22); ctx.fillStyle = col('panel'); ctx.fill();
  drawGrid(W, G, { trail: true }); const bx = G.x + W.px * G.s, by = G.y + W.py * G.s;
  if (W.phase === 'pelatih' && W.taught < TEACH) arrow(bx + DIR[W.act][0] * G.s * 0.72, by + DIR[W.act][1] * G.s * 0.72, W.act, G.s * 0.2, col('guide'), G.s * 0.1);
  drawBot(bx, by + G.s * 0.42, G.s / 235, '', W.phase === 'diam' ? 'bingung' : S.mood);
  const R = T ? { x: 24, y: 624, w: 420, h: 258 } : { x: 676, y: 330, w: 500, h: 212 }, I = T ? { x: 456, y: 624, w: 240, h: 258 } : { x: 676, y: 90, w: 500, h: 226 };
  chart(W.hist, R, px, 'Langkah tiap percobaan'); plate(I, px);
  if (T) { text('Percobaan', I.x + 120, I.y + 36, 21); text(String(W.ep), I.x + 120, I.y + 84, 46, { fill: col('obj') }); text('Hadiah', I.x + 120, I.y + 142, 21); text(`paket ${sgn(W.R.paket)}`, I.x + 120, I.y + 176, 21); text(`basah ${sgn(W.R.basah)}`, I.x + 120, I.y + 206, 21); text(`koin ${sgn(W.R.koin)}`, I.x + 120, I.y + 236, 21); return; }
  drawBot(I.x + 90, I.y + 212, 0.88, W.phase === 'latih' ? String(W.ep) : W.res && W.phase !== 'jalan' ? (W.res.reached ? '✓' : 'oh!') : '?', W.phase === 'diam' ? 'bingung' : S.mood);
  [['G', 'Paket sampai', 'paket'], ['o', 'Koin', 'koin'], ['~', 'Genangan', 'basah'], ['.', 'Tiap langkah', 'langkah']].forEach(([c, n, k], i) => { const y = I.y + 36 + i * 50; drawCell(c, I.x + 184, y - 21, 42); if (c === '.') arrow(I.x + 205, y, 1, 10, col('text'), 3); text(n, I.x + 242, y, 22, { align: 'left', maxW: 160 }); text(sgn(W.R[k]), I.x + I.w - 24, y, 26, { align: 'right', fill: W.R[k] > 0 ? col('ok') : W.R[k] < 0 ? col('bad') : col('text') }); });
}
let sumRun = null;
function summary(px) {
  if (!sumRun) { sumRun = makeRun('awal'); trainN(sumRun, RL.EP); }
  const names = ['Coba', 'Nilai', 'Ingat', 'Ulangi'], subs = ['melangkah acak', 'hadiah atau hukuman', 'arah terbaik tiap kotak', 'ratusan kali'], T = L.tall, w = T ? 320 : 262, h = T ? 340 : 350, gx = T ? 32 : 28, x0 = (L.W - (T ? 2 : 4) * w - (T ? 1 : 3) * gx) / 2;
  names.forEach((n, i) => {
    const x = x0 + (T ? i % 2 : i) * (w + gx), y = 130 + (T ? Math.floor(i / 2) * (h + 28) : 0), cx = x + w / 2, cy = y + 170; card({ x, y, w, h }, px, col('guide')); text(`${i + 1}. ${n}`, cx, y + 36, 29, { min: 15 }); text(subs[i], cx, y + h - 28, 20, { min: 12, maxW: w - 16 });
    if (i === 0) { drawBot(cx, cy + 74, 0.72, '?', 'bingung'); [1, 3].forEach((a) => arrow(cx + DIR[a][0] * 92, cy + 10, a, 16, col('guide'), 8)); }
    if (i === 1) { drawCell('G', cx - 100, cy - 60, 84); text('+10', cx + 46, cy - 18, 40, { fill: col('ok') }); drawCell('~', cx - 100, cy + 36, 84); text('−5', cx + 46, cy + 78, 40, { fill: col('bad') }); }
    if (i === 2) { const s = (w - 30) / GW; drawGrid(sumRun, { x: x + 15, y: cy - s * 2.4, s }); } if (i === 3) chart(sumRun.hist, { x: x + 14, y: y + 66, w: w - 28, h: 220 }, px, '');
  });
}
/* ---- soal: kunci dihitung dari pelatihan sungguhan ---- */
function runQ(map, R) { const W = makeRun(map, R); trainN(W, RL.EP); W.trained = true; return W; }
function nextQ() {
  const W = runQ('awal'); W.map = W.map.slice(); W.arrows = true; const s = 14, opts = [0, 1, 2, 3].map((a) => move(W, s, a)).filter((t) => t !== s), to = move(W, s, W.Q[s].indexOf(Math.max(...W.Q[s]))); if (opts.length !== 3) throw new Error('Soal tidak sah: arah');
  return { q: 'Panah hijau = ingatan Tobi. Ketuk kotak yang ia tuju berikutnya.', why: 'Tobi mengikuti arah dengan nilai terbaik di kotaknya.', n: 3, ans: opts.indexOf(to), draw(q, px, T, top) { const G = { x: T ? 24 : 260, y: top + 10, s: 96 }; drawGrid(W, G); const [x, y] = cellXY(W, s, G); drawBot(x, y + 40, 0.4, '', 'biasa'); opts.forEach((o, i) => { const r = { x: G.x + (o % GW) * G.s, y: G.y + Math.floor(o / GW) * G.s, w: G.s, h: G.s }; rr(r.x + 2, r.y + 2, r.w - 4, r.h - 4, 14); ctx.strokeStyle = qEdge(q, i) || col('guide'); ctx.lineWidth = 6 * px; ctx.stroke(); qNum(r, i); S.zones.push(r); }); } };
}
function loopQ() {
  for (let k = 0; k < 12; k++) {
    const Ws = [runQ('awal'), runQ('koin', { koin: 4 }), runQ('koin', { koin: 0 })], bad = Ws.map((W, i) => (greedy(W).reached ? -1 : i)).filter((i) => i >= 0); if (bad.length !== 1) continue;
    return { q: 'Ketuk kampung tempat Tobi akan berputar-putar.', why: 'Koin +4 bisa diambil terus. Berputar lebih untung daripada mengantar.', n: 3, ans: bad[0], draw(q, px, T, top) { Ws.forEach((W, i) => { const w = T ? 640 : 373, h = T ? 238 : 380, r = T ? { x: 40, y: top + i * (h + 12), w, h } : { x: 20 + i * (w + 20), y: top + 40, w, h }, s = T ? 42 : 48; card(r, px, qEdge(q, i)); W.arrows = false; drawGrid(W, { x: r.x + (T ? 60 : (w - s * GW) / 2), y: r.y + (T ? 14 : 50), s }); const tx = T ? r.x + w - 130 : r.x + w / 2; text(`paket ${sgn(W.R.paket)}`, tx, r.y + (T ? 90 : 318), 22); text(W.map.includes('o') ? `koin ${sgn(W.R.koin)}` : 'tanpa koin', tx, r.y + (T ? 130 : 350), 22); qNum(r, i); S.zones.push(r); }); } };
  } throw new Error('Soal tidak sah: berputar');
}
function chartQ() {
  const W = runQ('awal'), flat = Array.from({ length: RL.EP }, () => 30 + rnd(9)), up = W.hist.slice().reverse(), H = [flat, W.hist, up], sl = H.map((h) => h.slice(-80).reduce((a, b) => a + b, 0) - h.slice(0, 80).reduce((a, b) => a + b, 0)), ans = sl.indexOf(Math.min(...sl)); if (sl[ans] > -200) throw new Error('Soal tidak sah: grafik');
  return { q: 'Grafik jumlah langkah. Ketuk Tobi yang berhasil belajar.', why: 'Langkahnya makin sedikit, jadi Tobi makin pandai mengantar.', n: 3, ans, draw(q, px, T, top) { H.forEach((h, i) => { const r = T ? { x: 60, y: top + i * 248, w: 600, h: 234 } : { x: 20 + i * 393, y: top + 60, w: 373, h: 320 }; chart(h, r, px, 'Langkah'); const e = qEdge(q, i); if (e) { rr(r.x, r.y, r.w, r.h, 24); ctx.strokeStyle = e; ctx.lineWidth = 6 * px; ctx.stroke(); } qNum(r, i); S.zones.push(r); }); } };
}
const CYC = ['.', '#', '~', 'o'];
const APP = {
  steps: [
    { t: 'Kenalan', x: 'Ini Tobi, robot kurir. Tidak ada yang memberi tahu jalannya. Tobi hanya melangkah acak.' },
    { t: 'Jadi pelatih', x: 'Panah ungu adalah rencana Tobi. Mendekati rumah berhati merah? Beri Hadiah. Menjauh? Beri Hukuman. Lakukan 8 kali.' },
    { t: 'Coba-coba', x: `Sekarang nilainya otomatis: paket sampai +10, tiap langkah −1. Tobi mencoba ${RL.EP} kali. Lihat grafiknya turun!` },
    { t: 'Peta ingatan', x: 'Panah hijau adalah arah terbaik yang diingat Tobi di tiap kotak. Tidak ada yang menuliskannya, Tobi menemukannya sendiri.' },
    { t: 'Kejutan!', x: 'Kampung diberi koin, nilainya +3 tiap diambil. Apa yang dilakukan Tobi? Ia mengejar nilai, bukan maksudmu.' },
    { t: 'Ringkasan', x: 'Coba → nilai → ingat → ulangi. Robot mengejar hadiah yang kita tulis, bukan yang kita maksud. Rumuskan tujuan dengan teliti!' },
  ],
  finds: [
    { id: 'sampai', hint: 'Tekan Latih Tobi dan tunggu paketnya tiba.', got: 'Tobi menemukan jalan sendiri!' },
    { id: 'koin', hint: 'Ketuk 2 kotak berdampingan jadi koin. Besarkan nilainya.', got: 'Tobi memilih berputar mengambil koin.' },
    { id: 'tanpa', hint: 'Jadikan Paket sampai dan Tiap langkah bernilai 0.', got: 'Tanpa nilai, Tobi tidak tahu tujuannya.' },
    { id: 'basah', hint: 'Jadikan Kena genangan bernilai 0, lalu latih.', got: 'Tanpa hukuman, Tobi menerobos genangan.' },
    { id: 'memutar', hint: 'Beri hukuman genangan −10, lalu latih.', got: 'Tobi rela memutar agar tetap kering.' },
    { id: 'usang', hint: 'Setelah dilatih, taruh rumah di jalurnya. Tekan Coba jalan.', got: 'Peta berubah, ingatan Tobi jadi usang.' },
  ],
  goals: [['Obat sampai', 1], ['Tidak kena genangan', 1], ['Teruji berturut-turut', 3]],
  missionText: ['Buka Misi. Atur hadiah sampai obat tiba.', 'Buat Tobi sampai tanpa kena genangan.', 'Latih ulang. Sampai dan kering 3 kali berturut-turut.'],
  aria: { konsep: 'Peta kampung. Robot Tobi belajar mengantar paket.', jelajah: 'Peta kampung yang bisa diubah dengan ketukan.', latihan: 'Gambar soal. Pilih dengan ketukan atau tombol angka.', misi: 'Kampung Nenek. Atur hadiah agar obat sampai.' },
  quiz: [
    pickQ('Bagaimana Tobi menemukan jalan?', ['Mencoba berkali-kali dan mengingat hadiahnya', 'Membaca peta dari internet', 'Diberi tahu tiap langkahnya'], 'Belajar dari coba-coba: arah yang berhadiah akan diulang.'),
    nextQ(),
    pickQ('Apa guna hukuman kecil di tiap langkah?', ['Agar Tobi mencari jalan singkat', 'Agar Tobi sedih', 'Agar Tobi berhenti bergerak'], 'Makin banyak langkah, makin berkurang nilainya.'),
    chartQ(),
    pickQ('Tobi sibuk mengambil koin dan tidak mengantar. Siapa yang keliru?', ['Aturan hadiah buatan manusia', 'Tobi yang nakal', 'Koinnya'], 'Tobi melakukan persis yang diberi nilai. Hadiahnya yang salah dirumuskan.'),
    loopQ(),
    pickQ('Di awal belajar, mengapa Tobi perlu mencoba arah acak?', ['Agar menemukan jalan yang belum dikenal', 'Karena rodanya rusak', 'Agar baterainya habis'], 'Tanpa mencoba hal baru, jalan yang lebih baik tidak pernah ditemukan.'),
    pickQ('Robot pel diberi nilai tiap menyedot debu. Akal-akalan apa yang mungkin terjadi?', ['Menumpahkan debu lalu menyedotnya lagi', 'Membersihkan lebih rapi', 'Meminta maaf'], 'Hadiah "menyedot" berbeda dari maksud "rumah bersih".'),
  ],
  init() { S.W = { konsep: makeRun('awal'), jelajah: makeRun('bebas') }; startMisi(); },
  setStep, step: stepRun, render: renderRun, onMod: renderDials,
  hint: (m) => (m === 'konsep' ? (S.step === 1 ? 'Beri Hadiah atau Hukuman' : 'Tekan Lanjut') : m === 'jelajah' ? 'Ketuk kotak untuk mengubah peta' : m === 'misi' ? 'Tekan Coba jalan. Apa yang terjadi?' : ''),
  hud: () => { const W = cur(); return [String(S.mod === 'konsep' && S.step === 1 ? W.taught + '/' + TEACH : W.ep), S.mod === 'konsep' && S.step === 1 ? 'nilai' : 'coba', S.mod === 'jelajah' ? `${S.finds.size}/6` : W.res && W.phase !== 'jalan' ? String(W.res.steps) : '–', S.mod === 'jelajah' ? 'temuan' : 'langkah']; },
  dock() {
    const W = cur(), skip = W.phase === 'latih' || W.phase === 'jalan'; if (S.mod === 'konsep') return S.step === 1 ? { left: ['#i-x', 'Hukuman', 'side-no'], go: ['#i-next', 'Lanjut'], right: ['#i-check', 'Hadiah', 'side-yes'] } : { go: skip ? ['#i-next', 'Lewati'] : S.step === 5 ? ['#i-reset', 'Ulang cerita'] : ['#i-next', 'Lanjut'] };
    return skip ? { go: ['#i-next', 'Lewati'] } : { left: ['#i-play', 'Coba jalan'], go: ['#i-bot', 'Latih Tobi'], right: ['#i-broom', 'Lupakan'] };
  },
  go() {
    const W = cur(); hideHint(); if (W.phase === 'latih') { endTrain(W); return; } if (W.phase === 'jalan') { W.i = W.res.path.length - 1; setPos(W, W.res.path[W.i]); endWalk(W); return; }
    if (S.mod === 'konsep') { setStep((S.step + 1) % APP.steps.length); return; } hideBanner(); W.stale = false; startTrain(W);
  },
  side(d) {
    const W = cur(); if (S.mod === 'konsep') { if (S.step === 1) teach(d > 0); return; } if (W.phase === 'latih' || W.phase === 'jalan') return; hideHint(); Sound.click(); hideBanner();
    if (d > 0) { forget(W); showBanner('info', 'Ingatan Tobi kosong lagi', 1800); } else { W.stale = W.trained && W.edited; startWalk(W); }
  },
  tap(x, y) {
    const W = cur(), G = gridG(), cx = Math.floor((x - G.x) / G.s), cy = Math.floor((y - G.y) / G.s); if (S.mod !== 'jelajah' || cx < 0 || cy < 0 || cx >= GW || cy >= GH || W.phase === 'latih' || W.phase === 'jalan') return; const i = cy * GW + cx; hideHint();
    if ('SG'.includes(W.map[i])) { showBanner('info', W.map[i] === 'S' ? 'Ini kantor paket' : 'Ini rumah tujuan', 1600); return; } W.map[i] = CYC[(CYC.indexOf(W.map[i]) + 1) % 4]; W.edited = true; W.res = null; setPos(W, startOf(W)); Sound.click(); hideBanner();
  },
  extra() {}, drop() {},
  hat(INK) { ctx.fillStyle = col('obj'); ctx.beginPath(); ctx.arc(0, -168, 52, Math.PI, 0); ctx.closePath(); ctx.fill(); ctx.stroke(); rr(-8, -178, 78, 13, 6); ctx.fillStyle = col('obj'); ctx.fill(); ctx.stroke(); dot(0, -196, 10, col('white'), INK); },
  scene(B) { ctx.fillStyle = col('hill'); ctx.fillRect(B.x0, B.y0, B.w, B.y1 - B.y0); ctx.fillStyle = col('grass'); for (let y = Math.floor(B.y0 / 80) * 80, k = 0; y < B.y1; y += 80, k++) for (let x = Math.floor(B.x0 / 110) * 110 + (k % 2) * 55; x < B.x1; x += 110) { ctx.beginPath(); ctx.ellipse(x, y, 20, 8, 0, 0, 7); ctx.fill(); } },
};
boot();
