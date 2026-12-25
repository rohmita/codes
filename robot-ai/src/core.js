/* =========================================================
   INTI BERSAMA seri "Robot AI": tahap, langkah, temuan, kuis, misi, dock, kanvas.
   Tiap aplikasi mengisi objek APP (lihat robot-*.js).
   ========================================================= */
const CONFIG = { homeUrl: null, maxDpr: 2, PASS: 6 };
const S = {
  mod: 'konsep', step: 0, seen: new Set([0]), finds: new Set(), findQ: [], findCool: 0,
  quiz: null, quizPass: false, goals: [0, 0, 0], mood: 'biasa',
  drag: null, hit: [], zones: [], missionIdx: 0, confetti: [], time: 0,
  hints: { konsep: true, jelajah: true, latihan: true, misi: true },
};
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const rnd = (n) => Math.floor(Math.random() * n);
const pickOne = (a) => a[rnd(a.length)];
const between = (a, b) => a + Math.random() * (b - a);
function shuffle(a) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; }
/* =========================================================
   UTIL
   ========================================================= */
const $ = (id) => document.getElementById(id);
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const store = {
  get(k, d) { try { const v = localStorage.getItem('stemsim-' + k); return v === null ? d : v; } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem('stemsim-' + k, v); } catch (e) {} },
};
function setText(el, txt) { if (el.textContent !== txt) el.textContent = txt; }

/* =========================================================
   SUARA (Web Audio, prosedural)
   ========================================================= */
const Sound = {
  ctx: null, on: store.get('sound', 'on') !== 'off',
  ensure() {
    if (!this.ctx) { const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null; this.ctx = new AC(); }
    if (this.ctx.state === 'suspended') this.ctx.resume();
    return this.ctx;
  },
  tone(freq, dur = 0.12, type = 'sine', vol = 0.12) {
    if (!this.on) return; const c = this.ensure(); if (!c) return;
    const t = c.currentTime, o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(c.destination); o.start(t); o.stop(t + dur + 0.03);
  },
  click() { this.tone(700, 0.05, 'triangle', 0.06); },
  tick() { this.tone(1150, 0.03, 'triangle', 0.035); },
  ding() { this.tone(880, 0.12, 'sine', 0.12); setTimeout(() => this.tone(1320, 0.18, 'sine', 0.11), 90); },
  buzz() { this.tone(220, 0.12, 'triangle', 0.1); setTimeout(() => this.tone(165, 0.2, 'triangle', 0.1), 110); },
  win() { [523, 659, 784, 1046].forEach((f, k) => setTimeout(() => this.tone(f, 0.16, 'triangle', 0.12), k * 110)); },
};

/* =========================================================
   TEMA → warna kanvas dibaca dari CSS variable
   ========================================================= */
const PAL = {};
const PAL_KEYS = [/*PAL_KEYS*/];
let FONT = 'sans-serif', FONT_NUM = 'monospace';
function readPalette() {
  const cs = getComputedStyle(document.documentElement);
  PAL_KEYS.forEach((k) => { PAL[k] = cs.getPropertyValue('--' + k).trim(); });
  FONT = getComputedStyle(document.body).fontFamily;
  FONT_NUM = cs.getPropertyValue('--font-num').trim() || 'monospace';
}
function applyTheme(t) {
  document.documentElement.dataset.theme = t;
  store.set('theme', t);
  readPalette();
  const dark = t === 'dark', b = $('btnTheme');
  b.querySelector('use').setAttribute('href', dark ? '#i-sun' : '#i-moon');
  b.setAttribute('aria-label', dark ? 'Mode terang' : 'Mode gelap');
  b.title = dark ? 'Mode terang' : 'Mode gelap';
}

/* =========================================================
   KANVAS: tata letak melebar / tegak, koordinat virtual
   ========================================================= */
const stage = $('stage'), canvas = $('sim'), ctx = canvas.getContext('2d');
const view = { w: 1, h: 1, dpr: 1, scale: 1, ox: 0, oy: 0 };
const WIDE = { tall: false, W: 1200, H: 680, bins: [{ x: 24, y: 96, w: 356, h: 484 }, { x: 820, y: 96, w: 356, h: 484 }],
  mid: { x: 400, y: 100, w: 400, h: 300 }, item: { x: 600, y: 212, r: 88 }, bot: { x: 600, y: 606, s: 0.95 }, ground: 560 };
const TALL = { tall: true, W: 720, H: 900, bins: [{ x: 12, y: 470, w: 342, h: 414 }, { x: 366, y: 470, w: 342, h: 414 }],
  mid: { x: 196, y: 128, w: 510, h: 326 }, item: { x: 450, y: 248, r: 100 }, bot: { x: 100, y: 446, s: 0.84 }, ground: 420 };
let L = WIDE;
function resize() {
  const r = stage.getBoundingClientRect();
  view.w = Math.max(1, r.width); view.h = Math.max(1, r.height);
  view.dpr = Math.min(CONFIG.maxDpr, window.devicePixelRatio || 1);
  canvas.width = Math.round(view.w * view.dpr); canvas.height = Math.round(view.h * view.dpr);
  L = view.w / view.h < 1.05 ? (APP.tall || TALL) : (APP.wide || WIDE);
  view.scale = Math.min(view.w / L.W, view.h / L.H);
  view.ox = (view.w - L.W * view.scale) / 2; view.oy = (view.h - L.H * view.scale) / 2;
}
function bounds() { return { x0: -view.ox / view.scale, x1: (view.w - view.ox) / view.scale, y0: -view.oy / view.scale, y1: (view.h - view.oy) / view.scale }; }
function toV(e) { const r = canvas.getBoundingClientRect(); return [(e.clientX - r.left - view.ox) / view.scale, (e.clientY - r.top - view.oy) / view.scale]; }
const inside = (z, x, y) => x > z.x && x < z.x + z.w && y > z.y && y < z.y + z.h;

/* =========================================================
   ALAT GAMBAR
   ========================================================= */
const col = (k) => PAL['cv-' + k];
function rr(x, y, w, h, r) { ctx.beginPath(); ctx.roundRect ? ctx.roundRect(x, y, w, h, r) : ctx.rect(x, y, w, h); }
function dot(x, y, r, fill, stroke) { ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); if (fill) { ctx.fillStyle = fill; ctx.fill(); } if (stroke) { ctx.strokeStyle = stroke; ctx.stroke(); } }
function ell(x, y, a, b, rot, fill, stroke) { ctx.beginPath(); ctx.ellipse(x, y, a, b, rot, 0, Math.PI * 2); if (fill) { ctx.fillStyle = fill; ctx.fill(); } if (stroke) { ctx.strokeStyle = stroke; ctx.stroke(); } }
function line(...p) { ctx.beginPath(); ctx.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) ctx.lineTo(p[i], p[i + 1]); ctx.stroke(); }
function text(s, x, y, size, o = {}) {
  const z = Math.max(size, (o.min || 13) / view.scale);
  ctx.font = `800 ${z}px ${FONT}`; ctx.textAlign = o.align || 'center'; ctx.textBaseline = 'middle';
  if (o.maxW) { const w = ctx.measureText(s).width; if (w > o.maxW) ctx.font = `800 ${z * o.maxW / w}px ${FONT}`; }
  if (o.halo) { ctx.strokeStyle = col('bg'); ctx.lineWidth = z * 0.28; ctx.strokeText(s, x, y); }
  ctx.fillStyle = o.fill || col('text'); ctx.fillText(s, x, y);
}
function box(R, edge, title, px, n) {
  rr(R.x, R.y, R.w, R.h, 24); ctx.fillStyle = col('panel'); ctx.fill(); ctx.strokeStyle = edge; ctx.lineWidth = 4 * px; ctx.stroke();
  if (title) text(title + (n === undefined ? '' : ` · ${n}`), R.x + R.w / 2, R.y + 30, 27, { fill: edge, maxW: R.w - 24, min: 15 });
}
function plate(R, px) { rr(R.x, R.y, R.w, R.h, 24); ctx.fillStyle = col('panel'); ctx.fill(); ctx.strokeStyle = col('ghost'); ctx.lineWidth = 2 * px; ctx.stroke(); }
function card(z, px, edge) { rr(z.x, z.y, z.w, z.h, 20); ctx.fillStyle = col('panel'); ctx.fill(); ctx.strokeStyle = edge || col('ghost'); ctx.lineWidth = (edge ? 5 : 2) * px; ctx.stroke(); }
function bars(rows, R, max, px) {      // batang bercabang: kiri = bukan, kanan = ya
  const h = Math.min(50, R.h / Math.max(1, rows.length)), cx = R.x + R.w / 2;
  rows.forEach((r, i) => {
    const y = R.y + i * h, half = R.w / 2 - 12, w = clamp(Math.abs(r.v) / max, 0.03, 1) * half;
    text(r.text, cx, y + h * 0.3, Math.min(23, h * 0.5), { min: 12 });
    ctx.fillStyle = col('track'); rr(cx - half, y + h * 0.62, half * 2, h * 0.24, 6); ctx.fill();
    ctx.fillStyle = r.v > 0 ? col('yes') : col('no'); rr(r.v > 0 ? cx : cx - w, y + h * 0.62, w, h * 0.24, 6); ctx.fill();
    ctx.strokeStyle = col('text'); ctx.lineWidth = 2 * px; line(cx, y + h * 0.56, cx, y + h * 0.92);
  });
}function wrap(s, x, y, maxW, size, lh, o = {}) {      // teks berbaris; mengembalikan jumlah baris
  const z = Math.max(size, (o.min || 12) / view.scale); ctx.font = `${o.w || 700} ${z}px ${FONT}`; ctx.textAlign = o.align || 'left'; ctx.textBaseline = 'middle'; ctx.fillStyle = o.fill || col('text');
  const ls = []; let l = '';
  for (const w of s.split(' ')) { const t = l ? l + ' ' + w : w; if (ctx.measureText(t).width > maxW && l) { ls.push(l); l = w; } else l = t; }
  ls.push(l); ls.forEach((t, i) => ctx.fillText(t, x, y + i * Math.max(lh, z * 1.2))); return ls.length;
}
function drawBot(x, y, s, belly, mood, beam) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.lineWidth = 4; const INK = col('ink'), B = col('obj'), B2 = col('obj2');
  const hop = reduceMotion ? 0 : Math.sin(S.time * 3) * 2.5;
  for (const k of [-34, 34]) { dot(k, -13, 15, col('hitam'), INK); dot(k, -13, 5, col('white')); }
  ctx.translate(0, hop); ctx.strokeStyle = INK;
  ctx.lineWidth = 13; line(-52, -66, -72, -44); line(52, -66, 72, -44); ctx.lineWidth = 4;
  rr(-54, -92, 108, 72, 18); ctx.fillStyle = B; ctx.fill(); ctx.stroke();
  rr(-42, -80, 84, 42, 10); ctx.fillStyle = col('screen'); ctx.fill(); text(belly, 0, -58, 27, { fill: col('face'), min: 10, maxW: 78 });
  rr(-60, -172, 120, 76, 24); ctx.fillStyle = B2; ctx.fill(); ctx.strokeStyle = INK; ctx.stroke();
  rr(-48, -160, 96, 52, 16); ctx.fillStyle = col('screen'); ctx.fill();
  const F = col('face'); ctx.strokeStyle = F; ctx.lineWidth = 5;
  const blink = !reduceMotion && S.time % 3.4 < 0.12, look = beam ? -5 : 0;
  for (const k of [-20, 20]) { if (blink) line(k - 7, -138, k + 7, -138); else dot(k, -138 + look, mood === 'bingung' && k > 0 ? 5 : 8, F); }
  ctx.beginPath(); if (mood === 'senang') ctx.arc(0, -126, 9, 0.15, Math.PI - 0.15); else if (mood === 'bingung') ctx.arc(0, -114, 8, Math.PI + 0.3, -0.3); else { ctx.moveTo(-7, -119); ctx.lineTo(7, -119); } ctx.stroke();
  ctx.lineWidth = 4; ctx.strokeStyle = INK; APP.hat(INK);
  ctx.restore();
}
function gridOf(R, n) {                 // susun n gambar kecil di kotak R
  const w = R.w - 20, h = R.h - 66; let best = { c: 1, s: 0 };
  for (let c = 1; c <= 8; c++) { const s = Math.min(w / c, h / Math.max(1, Math.ceil(n / c)), APP.cellMax || 112); if (s > best.s + 0.5) best = { c, s }; }
  const { c, s } = best, k = Math.min(c, Math.max(n, 1)), x0 = R.x + R.w / 2 - (k * s) / 2;
  return { r: s * 0.40, at: (i) => [x0 + (i % c + 0.5) * s, R.y + 56 + (Math.floor(i / c) + 0.5) * s] };
}

let bannerTimer = 0;
function showBanner(kind, txt, ms) {
  const el = $('banner'); el.className = 'banner glass ' + kind;
  el.querySelector('use').setAttribute('href', kind === 'ok' ? '#i-check' : kind === 'bad' ? '#i-x' : '#i-bulb');
  $('bannerText').textContent = txt; el.hidden = false; void el.offsetWidth; el.classList.add('show');
  $('hint').hidden = true; clearTimeout(bannerTimer); if (!ms && L.tall) ms = 4000; if (ms) bannerTimer = setTimeout(hideBanner, ms);
}
function hideBanner() { clearTimeout(bannerTimer); $('banner').hidden = true; }
const CHECK = '<svg class="ico"><use href="#i-check"/></svg>';
const badge = (on, txt) => (on ? `<span class="badge ${txt ? '' : 'done'}">${txt || CHECK}</span>` : '');
function fill(id, html, attr, fn) { const g = $(id); g.innerHTML = html; g.querySelectorAll('button').forEach((b) => b.addEventListener('click', () => { Sound.click(); fn(b.dataset[attr]); })); }
function checkMission() {
  const m = MISSIONS[S.missionIdx]; if (!m || !m.done()) return;
  S.missionIdx++; setTimeout(() => Sound.win(), 350); burstConfetti();
  const c = $('missionCard'); c.classList.remove('win'); void c.offsetWidth; c.classList.add('win'); renderMission();
}
function updateSoundBtn() {
  const b = $('btnSound'); b.querySelector('use').setAttribute('href', Sound.on ? '#i-sound' : '#i-mute');
  b.setAttribute('aria-label', Sound.on ? 'Matikan suara' : 'Nyalakan suara'); b.setAttribute('aria-pressed', String(!Sound.on));
}

/* =========================================================
   LANGKAH KONSEP, TEMUAN, SASARAN
   ========================================================= */
function markSeen(i) { S.seen.add(i); renderSteps(); }
function renderSteps() {
  const st = APP.steps[S.step]; setText($('konTitle'), `${S.step + 1}. ${st.t}`); setText($('konText'), st.x);
  fill('konGrid', APP.steps.map((s, i) => `<button type="button" class="btn" data-k="${i}" aria-label="Langkah ${i + 1}: ${s.t}" aria-pressed="${i === S.step}">${i + 1}${badge(S.seen.has(i) && i !== S.step)}</button>`).join(''), 'k', (k) => APP.setStep(Number(k)));
}
function addFind(id) { if (!S.finds.has(id) && !S.findQ.includes(id)) S.findQ.push(id); }
function stepFinds(dt) {
  S.findCool -= dt;
  if (S.mod !== 'jelajah' || !S.findQ.length || S.findCool > 0) return;
  const id = S.findQ.shift(), i = APP.finds.findIndex((f) => f.id === id);
  S.finds.add(id); S.findCool = 2.6; renderFinds(i); showBanner('ok', `Temuan ${i + 1}: ${APP.finds[i].got}`, 5000);
  if (S.finds.size === APP.finds.length) Sound.win(); else Sound.ding();
}
function renderFinds(show) {
  setText($('findCount'), `${S.finds.size}/${APP.finds.length}`);
  fill('findGrid', APP.finds.map((f, i) => `<button type="button" class="btn" data-k="${i}" aria-label="Temuan ${i + 1}">${i + 1}${badge(S.finds.has(f.id))}</button>`).join(''), 'k', (k) => renderFinds(Number(k)));
  if (show !== undefined) { const f = APP.finds[show]; setText($('findText'), S.finds.has(f.id) ? f.got : 'Petunjuk: ' + f.hint); }
}
function setGoal(i, v) { S.goals[i] = Math.max(S.goals[i], v); renderGoals(); }
function renderGoals() {
  $('goals').innerHTML = APP.goals.map(([t, m], i) => { const v = Math.min(S.goals[i], m); return `<div class="goal ${v >= m ? 'done' : ''}">${t}<b>${v}/${m}</b><div class="bar"><i style="width:${100 * v / m}%"></i></div></div>`; }).join('');
}

/* =========================================================
   LATIHAN: 'pick' (pilihan) atau soal ketuk dengan q.draw + zona
   ========================================================= */
function startQuiz() { S.quiz = { i: 0, res: [], ans: null, order: null }; S.mood = 'biasa'; loadQ(); }
function loadQ() { const z = S.quiz; z.ans = null; z.order = shuffle([0, 1, 2]); renderQuiz(); }
function answer(k) {
  const z = S.quiz, q = APP.quiz[z.i]; if (!q || z.ans !== null || k >= q.n) return;
  z.ans = k; const ok = k === q.ans; z.res[z.i] = ok; S.mood = ok ? 'senang' : 'bingung'; hideHint();
  showBanner(ok ? 'ok' : 'bad', ok ? 'Tepat!' : 'Belum tepat. Lihat yang hijau', 2600); if (ok) Sound.ding(); else Sound.buzz();
  renderQuiz();
}
function quizGo() {
  const z = S.quiz, N = APP.quiz.length;
  if (z.i >= N) { startQuiz(); hideBanner(); return; }
  if (z.ans === null) { showBanner('info', 'Jawab dulu, ya', 1800); Sound.buzz(); return; }
  z.i++; hideBanner();
  if (z.i < N) { loadQ(); return; }
  const n = z.res.filter(Boolean).length;
  if (n >= CONFIG.PASS) { S.quizPass = true; showBanner('ok', `Lulus! ${n} dari ${N} benar`); Sound.win(); S.mood = 'senang'; } else showBanner('info', `${n} dari ${N} benar. Coba lagi!`);
  renderQuiz();
}
function renderQuiz() {
  const z = S.quiz, q = APP.quiz[z.i], N = APP.quiz.length;
  $('quizDots').innerHTML = APP.quiz.map((_, i) => `<span class="${i < z.res.length ? (z.res[i] ? 'ok' : 'bad') : i === z.i ? 'now' : ''}"></span>`).join('');
  $('quizWhy').hidden = !q || z.ans === null;
  if (!q) { setText($('quizTitle'), 'Selesai'); setText($('quizQ'), `Kamu benar ${z.res.filter(Boolean).length} dari ${N}.` + (S.quizPass ? ' Hebat!' : ' Butuh 6 untuk bintang.')); $('quizOpts').innerHTML = ''; return; }
  setText($('quizTitle'), `Soal ${z.i + 1} dari ${N}`); setText($('quizQ'), q.q); setText($('quizWhy'), q.why);
  const pick = !q.draw, ids = pick ? z.order : Array.from({ length: q.n }, (_, i) => i);
  $('quizOpts').classList.toggle('nums', !pick);
  fill('quizOpts', ids.map((i) => `<button type="button" class="btn ${z.ans === null ? '' : i === q.ans ? 'right' : i === z.ans ? 'wrong' : ''}" data-k="${i}" ${pick ? '' : `aria-label="Gambar ${i + 1}"`}>${pick ? q.opts[i] : i + 1}</button>`).join(''), 'k', (k) => answer(Number(k)));
}
const pickQ = (q, opts, why) => ({ q, opts, why, n: 3, ans: 0 });       // opsi pertama = benar, tampil diacak
const qEdge = (q, i) => { const z = S.quiz; return z.ans === null ? null : i === q.ans ? col('ok') : i === z.ans ? col('bad') : null; };
function qNum(r, i) { dot(r.x + 26, r.y + 26, 18, col('guide')); text(String(i + 1), r.x + 26, r.y + 27, 22, { fill: col('bg'), min: 10 }); }
function renderQuizScene(px) {
  const z = S.quiz, q = APP.quiz[z.i], T = L.tall;
  if (q && q.draw) { q.draw(q, px, T, T ? 128 : 96); return; }
  const n = z.res.filter(Boolean).length;
  drawBot(L.W / 2, T ? 640 : 560, 1.75, !q ? `${n}/${APP.quiz.length}` : z.ans === null ? '?' : z.res[z.i] ? '✓' : 'oh!', !q ? (S.quizPass ? 'senang' : 'biasa') : z.ans === null ? 'biasa' : S.mood);
}

/* =========================================================
   MISI BERBINTANG
   ========================================================= */
const MISSIONS = [
  { text: () => `Buka Konsep. Ikuti langkah 1 sampai ${APP.steps.length}.`, mod: 'konsep', done: () => S.seen.size === APP.steps.length },
  { text: () => `Buka Jelajah. Temukan ${APP.finds.length} kejadian.`, mod: 'jelajah', done: () => S.finds.size === APP.finds.length },
  { text: () => 'Buka Latihan. Jawab benar 6 dari 8 soal.', mod: 'latihan', done: () => S.quizPass },
  { text: () => APP.missionText[0], mod: 'misi', done: () => S.goals[0] >= APP.goals[0][1] },
  { text: () => APP.missionText[1], mod: 'misi', done: () => S.goals[1] >= APP.goals[1][1] },
  { text: () => APP.missionText[2], mod: 'misi', done: () => S.goals[2] >= APP.goals[2][1] },
];
function renderMission() {
  const m = MISSIONS[S.missionIdx];
  setText($('missionText'), m ? m.text() : 'Hebat! Semua bintang terkumpul.');
  $('stars').innerHTML = MISSIONS.map((_, i) => `<svg class="ico ${i < S.missionIdx ? 'on' : ''}"><use href="#i-star"/></svg>`).join('');
  $('stars').setAttribute('aria-label', `${S.missionIdx} dari ${MISSIONS.length} bintang`); renderNudges();
}
function renderNudges() {
  const m = MISSIONS[S.missionIdx];
  document.querySelectorAll('#segMod button').forEach((b) => b.classList.toggle('nudge', !!(m && m.mod !== S.mod && b.dataset.mod === m.mod)));
  if (APP.nudges) APP.nudges();
}

/* =========================================================
   RENDER & UI UMUM
   ========================================================= */
function render() {
  const { dpr, scale } = view, px = 1 / scale;
  ctx.setTransform(dpr * scale, 0, 0, dpr * scale, dpr * view.ox, dpr * view.oy);
  const B = bounds(); B.w = B.x1 - B.x0; ctx.lineJoin = ctx.lineCap = 'round'; S.hit = []; S.zones = [];
  ctx.fillStyle = col('sky'); ctx.fillRect(B.x0, B.y0, B.w, B.y1 - B.y0);
  APP.scene(B); ctx.lineWidth = 3 * px;
  if (S.mod === 'latihan') renderQuizScene(px); else APP.render(px);
  if (S.confetti.length) {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    for (const p of S.confetti) { ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.a); ctx.globalAlpha = clamp(p.life, 0, 1); ctx.fillStyle = p.c; ctx.fillRect(-p.r, -p.r / 2, p.r * 2, p.r); ctx.restore(); }
  }
}
let keyDock = '';
function updateHud() {
  const h = S.mod === 'latihan' ? [`${Math.min(S.quiz.i + 1, APP.quiz.length)}/${APP.quiz.length}`, 'soal', String(S.quiz.res.filter(Boolean).length), 'benar'] : APP.hud();
  ['hudA', 'hudAU', 'hudB', 'hudBU'].forEach((id, i) => setText($(id), h[i]));
  // dock: { left, right: [ikon, teks, kelas], go: [ikon, teks], extra: [[teks, kelas], …] }
  const o = S.mod === 'latihan' ? { go: S.quiz.i >= APP.quiz.length ? ['#i-reset', 'Ulang soal'] : ['#i-next', S.quiz.i === APP.quiz.length - 1 ? 'Selesai' : 'Berikut'] } : APP.dock();
  const key = JSON.stringify(o); if (key === keyDock) return; keyDock = key;
  const set = (id, a) => { const b = $(id); b.hidden = !a; if (!a) return; b.querySelector('use').setAttribute('href', a[0]); b.querySelector('span').textContent = a[1]; if (id !== 'btnGo') b.className = 'btn ' + (a[2] || 'sel'); };
  set('btnGo', o.go); set('btnLeft', o.left); set('btnRight', o.right);
  $('dockX').hidden = !o.extra; document.querySelector('.dock').classList.toggle('with-extra', !!o.extra);
  fill('dockX', (o.extra || []).map(([t, c], i) => `<button type="button" class="btn ${c}" data-k="${i}">${t}</button>`).join(''), 'k', (k) => APP.extra(Number(k)));
}
function hideHint() { S.hints[S.mod] = false; $('hint').hidden = true; }
function showHintFor(mod) { const t = APP.hint(mod); if (!S.hints[mod] || !t) { $('hint').hidden = true; return; } $('hintText').textContent = t; $('hint').hidden = !$('banner').hidden; }

/* =========================================================
   KONTROL
   ========================================================= */
function setMod(m) {
  S.mod = m; S.drag = null; hideBanner(); S.mood = 'biasa';
  document.querySelectorAll('#segMod button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.mod === m)));
  document.querySelectorAll('[data-show]').forEach((c) => { c.hidden = !c.dataset.show.split(' ').includes(m); });
  canvas.setAttribute('aria-label', APP.aria[m]); if (APP.onMod) APP.onMod(m); showHintFor(m); renderNudges(); updateHud();
}
function goAction() { Sound.click(); if (S.mod === 'latihan') quizGo(); else APP.go(); }
function sideAction(d) { if (S.mod !== 'latihan') APP.side(d); }
function buildAll() {
  S.finds = new Set(); S.findQ = []; S.confetti = []; S.seen = new Set([0]); S.goals = [0, 0, 0];
  startQuiz(); APP.init(); APP.setStep(0); renderFinds(); renderGoals(); setText($('findText'), 'Ketuk nomor untuk petunjuk.');
}
function resetAll() { Sound.click(); const m = S.mod; buildAll(); setMod(m); renderMission(); }   // bintang dipertahankan

/* =========================================================
   INTERAKSI KANVAS
   ========================================================= */
canvas.addEventListener('pointerdown', (e) => {
  Sound.ensure(); if (S.drag) return;
  const [x, y] = toV(e);
  S.drag = { id: e.pointerId, x, y, dx: 0, dy: 0, move: false, item: S.mod !== 'latihan' && !!(APP.grab && APP.grab(x, y)) };
  canvas.setPointerCapture(e.pointerId); canvas.style.cursor = 'grabbing'; e.preventDefault();
});
canvas.addEventListener('pointermove', (e) => {
  const d = S.drag; if (!d || e.pointerId !== d.id) return;
  const [x, y] = toV(e); if (d.item) { d.dx = x - d.x; d.dy = y - d.y; if (Math.hypot(d.dx, d.dy) * view.scale > 8) d.move = true; }
});
function endDrag(e) {
  const d = S.drag; if (!d || e.pointerId !== d.id) return;
  S.drag = null; canvas.style.cursor = 'grab'; if (e.type === 'pointercancel') return;
  if (d.move) { APP.drop(d); return; }
  if (S.mod === 'latihan') { const i = S.zones.findIndex((z) => inside(z, d.x, d.y)); if (i >= 0) answer(i); return; }
  APP.tap(d.x, d.y, d);
}
canvas.addEventListener('pointerup', endDrag);
canvas.addEventListener('pointercancel', endDrag);
function bind() {
  if (CONFIG.homeUrl) { const h = $('btnHome'); h.href = CONFIG.homeUrl; h.hidden = false; }
  $('btnGo').addEventListener('click', goAction);
  $('btnLeft').addEventListener('click', () => { Sound.ensure(); sideAction(-1); });
  $('btnRight').addEventListener('click', () => { Sound.ensure(); sideAction(1); });
  $('btnReset').addEventListener('click', resetAll);
  $('btnTheme').addEventListener('click', () => { Sound.click(); applyTheme(document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark'); });
  $('btnSound').addEventListener('click', () => { Sound.on = !Sound.on; store.set('sound', Sound.on ? 'on' : 'off'); updateSoundBtn(); Sound.click(); });
  document.querySelectorAll('#segMod button').forEach((b) => b.addEventListener('click', () => { Sound.click(); if (S.mod !== b.dataset.mod) setMod(b.dataset.mod); }));
  document.addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.code === 'Space' && !e.target.closest('button, a')) { e.preventDefault(); if (!e.repeat) goAction(); }
    else if (e.code === 'ArrowLeft') { e.preventDefault(); sideAction(-1); }
    else if (e.code === 'ArrowRight') { e.preventDefault(); sideAction(1); }
    else if (/^[1-6]$/.test(e.key)) {
      const k = Number(e.key) - 1;
      if (S.mod === 'latihan') { const q = APP.quiz[S.quiz.i]; if (q && k < q.n) answer(q.draw ? k : S.quiz.order[k]); } else if (!$('dockX').hidden && $('dockX').children[k]) $('dockX').children[k].click();
    }
  });
  if ('ResizeObserver' in window) new ResizeObserver(resize).observe(stage);
  window.addEventListener('resize', resize);
}
let lastTs = 0;
function frame(ts) {
  const dt = lastTs ? Math.min(0.05, (ts - lastTs) / 1000) : 0; lastTs = ts; S.time += dt;
  if (S.mod !== 'latihan') APP.step(dt);
  stepFinds(dt); updateConfetti(dt); checkMission(); render(); updateHud();
  requestAnimationFrame(frame);
}
function boot() {
  applyTheme(document.documentElement.dataset.theme);
  updateSoundBtn(); bind(); resize(); buildAll(); setMod('konsep'); renderMission(); requestAnimationFrame(frame);
}
/* =========================================================
   KONFETI
   ========================================================= */
function burstConfetti() {
  if (reduceMotion) return;
  const cols = ['#f97316', '#0ea5e9', '#22c55e', '#eab308', '#ec4899'];
  for (let i = 0; i < 70; i++) {
    S.confetti.push({ x: view.w / 2, y: view.h * 0.3, vx: (Math.random() - 0.5) * 520, vy: -Math.random() * 420 - 120,
      r: 4 + Math.random() * 4, c: cols[i % cols.length], life: 1.6 + Math.random() * 0.6, a: Math.random() * 6 });
  }
}
function updateConfetti(dt) {
  for (const p of S.confetti) { p.vy += 900 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt; p.a += dt * 8; }
  S.confetti = S.confetti.filter((p) => p.life > 0 && p.y < view.h + 20);
}

