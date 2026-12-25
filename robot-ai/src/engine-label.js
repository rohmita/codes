/* =========================================================
   MESIN "BERI LABEL → LATIH → TEBAK → PERIKSA" (2 atau 3 kelas)
   D = data domain dari tiap aplikasi. y = nomor kelas.
   ========================================================= */
const EN = { LEARN_T: 2.2, GUESS_T: 0.62, EPOCHS: 420, RATE: 0.6, L2: 0.012 };
let D = null, uid = 0;
const clName = (W, y) => (W.lab || D.classes)[y], clCol = (y) => col(['no', 'yes', 'c3'][y]), clCss = (y) => ['side-no', 'side-yes', 'side-c3'][y];
function mk(sp, over) { const s = D.species[sp], it = s.make(over); return { id: ++uid, sp, name: s.name, fact: s.fact, truth: s.y, group: s.g, ...it }; }
const inGroup = (g) => Object.keys(D.species).filter((k) => D.species[k].g === g);
function groupItems(g, n) { const out = [], ks = Array.isArray(g) ? g : inGroup(g); while (out.length < n) out.push(...shuffle(ks)); return out.slice(0, n).map((s) => mk(s)); }

/* ---- model bawaan: regresi logistik, sensor bisa dimatikan lewat mask ---- */
const sigmoid = (z) => 1 / (1 + Math.exp(-z));
const LR = {
  make(exs, W) {
    const mask = D.feats.map((k) => (!W || !W.off || !W.off.has(k) ? 1 : 0)), n = exs.length, m = D.feats.map((_, i) => (n ? exs.reduce((a, e) => a + e.it.f[i], 0) / n : 0));
    return { w: D.feats.map(() => 0), b: 0, m, mask, X: exs.map((e) => e.it.f.map((x, i) => mask[i] * (x - m[i]))), Y: exs.map((e) => e.y), ep: 0 };
  },
  fit(M, epochs) {
    const n = M.X.length; M.ep += epochs; if (!n) return M;
    for (let k = 0; k < epochs; k++) {
      const g = M.w.map(() => 0); let gb = 0;
      for (let r = 0; r < n; r++) { const x = M.X[r]; let z = M.b; for (let i = 0; i < x.length; i++) z += M.w[i] * x[i]; const d = sigmoid(z) - M.Y[r]; gb += d; for (let i = 0; i < x.length; i++) g[i] += d * x[i]; }
      M.b -= EN.RATE * gb / n; for (let i = 0; i < g.length; i++) M.w[i] -= EN.RATE * (g[i] / n + EN.L2 * M.w[i]);
    }
    return M;
  },
  prob(M, it) { let z = M.b; for (let i = 0; i < it.f.length; i++) z += M.w[i] * M.mask[i] * (it.f[i] - M.m[i]); return sigmoid(z); },
  out(M, it, W) { const p = LR.prob(M, it), y = p >= (W && W.thr ? W.thr : 0.5) ? 1 : 0; return { y, p, conf: y ? p : 1 - p }; },
  reasons(M, it, n) { return D.feats.map((k, i) => ({ text: D.phrase(k, it.f[i]), v: M.w[i] * M.mask[i] * (it.f[i] - M.m[i]) })).sort((a, b) => Math.abs(b.v) - Math.abs(a.v)).slice(0, n).filter((r) => Math.abs(r.v) > 0.02); },
  weights(M, n) { return D.feats.map((k, i) => ({ text: D.label(k), v: M.w[i] })).sort((a, b) => Math.abs(b.v) - Math.abs(a.v)).slice(0, n).filter((r) => Math.abs(r.v) > 0.02); },
  why(M, e) { return LR.reasons(M, e.it, 6).filter((r) => (r.v > 0) === (e.y === 1)).slice(0, 2).map((r) => r.text).join(', '); },
  drawPattern(M, R, px, n = 5) { const rows = LR.weights(M, n); if (rows.length) bars(rows, R, Math.max(1.2, ...rows.map((r) => Math.abs(r.v))), px); else text('Tidak ada pola. Labelnya sama semua?', R.x + R.w / 2, R.y + R.h / 2, 21, { maxW: R.w }); },
  drawWhy(M, e, R, px) { const rows = LR.reasons(M, e.it, 4); bars(rows, R, Math.max(1, ...rows.map((r) => Math.abs(r.v))), px); },
};
const MD = () => D.model || LR;
const trainFull = (exs, W) => { const M = MD().make(exs, W); return MD().fit(M, EN.EPOCHS); };

/* ---- dunia ---- fase: diam → label → belajar → menebak → hasil */
function makeWorld(o) { return { phase: 'label', t: 0, examples: [], cur: null, deck: [], tests: [], preds: [], model: null, sel: -1, auto: true, ...o }; }
S.W = {}; S.src = 0;
const cur = () => S.W[S.mod];
const nBad = (W) => W.preds.filter((e) => e.bad).length;
const J = (k, ...a) => (S.mod === 'jelajah' && D.jel[k] ? D.jel[k](...a) : undefined);
const entry = (it, y, more) => ({ it, y, x: L.item.x, yy: L.item.y, r: L.item.r, ...more });
function guess(W, it) { const o = MD().out(W.model, it, W); return entry(it, o.y, { ...o, bad: it.truth !== undefined && it.truth !== o.y }); }
function nextItem(W) {
  if (W.gen) W.cur = W.gen();
  else { if (!W.deck.length) W.deck = W === S.W.misi ? groupItems(D.sources[S.src].g, 4) : D.konDeck(); W.cur = W.deck.pop(); }
  W.pop = reduceMotion ? 1 : 0; if (D.onShow && W.phase === 'label') D.onShow(W.cur, true);
}
function labelCur(y) {
  const W = cur(); if (!W || W.phase !== 'label' || !W.cur) return;
  if (S.mod === 'konsep' && W.examples.length >= D.konN) { showBanner('info', 'Contoh cukup. Tekan Lanjut', 2500); return; }
  W.examples.push(entry(W.cur, y)); Sound.tick(); hideHint(); nextItem(W);
  if (S.mod === 'konsep' && W.examples.length === D.konN) { showBanner('ok', `${D.konN} contoh terkumpul! Tekan Lanjut`); Sound.ding(); }
  afterExamples();
}
function afterExamples() { if (S.mod === 'misi') { countGoal(); renderSrc(); } J('onExamples'); }
function removeExample(W, e) { W.examples = W.examples.filter((x) => x !== e); Sound.click(); showBanner('info', 'Contoh dibuang', 1500); afterExamples(); }
function startLearn(W) { W.phase = 'belajar'; W.t = 0; W.sel = -1; W.model = MD().make(W.examples, W); if (reduceMotion) finishLearn(W); }
function finishLearn(W) { MD().fit(W.model, Math.max(0, EN.EPOCHS - W.model.ep)); W.t = EN.LEARN_T; if (W.auto) startGuess(W); else if (!W.learned) { W.learned = true; Sound.ding(); markSeen(2); } }
function startGuess(W) { W.phase = 'menebak'; W.t = 0; W.preds = []; W.sel = -1; if (reduceMotion) while (W.phase === 'menebak') guessOne(W); }
function guessOne(W) { W.preds.push(guess(W, W.tests[W.preds.length])); W.t = 0; if (W.preds.length >= W.tests.length) { W.phase = 'hasil'; onResult(W); } }
function layEntries(W, dt) {
  const k = reduceMotion ? 1 : Math.min(1, dt * 9);
  for (const list of [W.examples, W.preds]) L.bins.forEach((R, y) => {
    const es = list.filter((e) => e.y === y), g = gridOf(R, es.length);
    es.forEach((e, i) => { const [x, yy] = g.at(i); e.x += (x - e.x) * k; e.yy += (yy - e.yy) * k; e.r += (g.r - e.r) * k; });
  });
}
function engStep(dt) {
  const W = cur(); W.t += dt; W.pop = Math.min(1, (W.pop || 0) + dt * 4); if (J('step', dt)) return;
  if (W.phase === 'diam' && W.t > 1.8) { W.t = 0; nextItem(W); }
  else if (W.phase === 'belajar' && W.model.ep < EN.EPOCHS) {
    MD().fit(W.model, Math.max(1, Math.round(EN.EPOCHS * dt / EN.LEARN_T)));
    if (Math.floor(W.t * 6) !== Math.floor((W.t - dt) * 6)) Sound.tick();
    if (W.model.ep >= EN.EPOCHS) finishLearn(W);
  } else if (W.phase === 'menebak' && W.t >= EN.GUESS_T) { guessOne(W); if (W.phase === 'menebak') Sound.tick(); }
  layEntries(W, dt);
}
function onResult(W) {
  const n = W.tests.length, ok = n - nBad(W); S.mood = 'senang';
  if (S.mod === 'konsep') {
    markSeen(S.step); const wrong = W.examples.filter((e) => e.y !== e.it.truth).length;
    if (S.step === 3) { showBanner(ok >= n * 0.7 ? 'ok' : 'info', wrong && ok < n ? `Benar ${ok} dari ${n}. Tobi meniru ${wrong} label keliru` : `Tobi benar ${ok} dari ${n}!`); Sound.ding(); }
    else { const k = nBad(W); if (k) { S.mood = 'bingung'; showBanner('bad', D.surprise(k, n)); Sound.buzz(); } else { showBanner('ok', 'Wah, semuanya benar!'); Sound.ding(); } }
  } else if (S.mod === 'jelajah') J('result', W); else misResult(W);
}
function misResult(W) {
  const X = W.preds.filter((e) => e.it.group === 'x'), okX = X.filter((e) => !e.bad).length, ok = W.tests.length - nBad(W);
  W.score = ok / W.tests.length; setGoal(1, okX); setGoal(2, ok);
  if (ok >= D.goals[2][1]) { showBanner('ok', `${D.winText} Benar ${ok} dari ${W.tests.length}`); Sound.win(); return; }
  const by = {}; W.preds.forEach((e) => { if (e.bad) by[e.it.sp] = (by[e.it.sp] || 0) + 1; });
  const worst = Object.keys(by).sort((a, b) => by[b] - by[a])[0];
  showBanner('bad', `Benar ${ok} dari ${W.tests.length}. ${(D.tip && D.tip(W, worst)) || `Tambah contoh ${D.species[worst].name}!`}`); Sound.buzz(); S.mood = 'bingung';
}
function countGoal() { setGoal(0, S.W.misi.examples.filter((e) => e.it.group === 'x' && e.y === e.it.truth).length); }
function selectEntry(i) {
  const W = cur(); if (!W || W.phase !== 'hasil' || !W.preds[i]) return;
  W.sel = i; Sound.click(); hideHint(); const e = W.preds[i], why = MD().why(W.model, e);
  showBanner(e.bad ? 'bad' : 'info', `${e.it.name ? e.it.name + ' → ' : ''}${clName(W, e.y)}${why ? ': ' + why : ''}`, 5000);
  if (D.onShow) D.onShow(e.it); J('selected', e);
}
function cycleSel(d) { const W = cur(), n = W.preds.length; if (n) selectEntry(W.sel < 0 ? (d > 0 ? 0 : n - 1) : (W.sel + d + n) % n); }

/* ---- tahap Konsep: 6 langkah baku ---- */
function setKonStep(i) {
  const W = S.W.konsep;
  if (i > 1 && W.examples.length < D.konN) { if (S.step !== 1) setKonStep(1); showBanner('info', `Beri label ${D.konN} ${D.noun} dulu, ya`, 3000); Sound.buzz(); return; }
  S.step = i; W.sel = -1; W.t = 0; hideBanner(); S.mood = 'biasa';
  if (i === 0) { W.phase = 'diam'; nextItem(W); }
  if (i === 1) { W.phase = 'label'; nextItem(W); markSeen(1); }
  if (i === 2) { W.learned = false; startLearn(W); }
  if (i === 3 || i === 4) { W.model = trainFull(W.examples, W); W.tests = shuffle(D.konTests(i === 4)); startGuess(W); }
  if (i === 5) { W.phase = 'ringkas'; markSeen(5); }
  renderSteps(); S.hints.konsep = i < 2; showHintFor('konsep');
}

/* ---- tahap Misi ---- */
function startMisi() {
  const W = S.W.misi = makeWorld({ score: 0, off: D.misOff ? new Set(D.misOff) : null, thr: 0.5 });
  for (let k = 0; k < 80; k++) {                       // cerita dimulai dari keadaan bermasalah
    W.examples = shuffle(D.konDeck()).map((it) => entry(it, it.truth)); W.model = trainFull(W.examples, W); W.tests = shuffle(D.misTests());
    W.preds = W.tests.map((it) => guess(W, it)); if (W.preds.filter((e) => e.bad && e.it.group === 'x').length >= D.minBad) break;
  }
  W.score = 1 - nBad(W) / W.tests.length; W.phase = 'hasil'; S.src = 0; S.goals = [0, 0, 0]; renderGoals(); renderSrc(); if (D.onMisi) D.onMisi();
}
function setSrc(i) { const W = S.W.misi; S.src = i; W.deck = []; W.phase = 'label'; W.sel = -1; hideBanner(); nextItem(W); renderSrc(); showHintFor('misi'); }
function renderSrc() {
  const W = S.W.misi, cnt = (g) => W.examples.filter((e) => (Array.isArray(g) ? g.includes(e.it.sp) : e.it.group === g)).length;
  fill('srcGrid', D.sources.map((s, i) => `<button type="button" class="btn" data-k="${i}" aria-pressed="${i === S.src && W.phase === 'label'}" aria-label="${s.name}, ${cnt(s.g)} contoh">${s.name}<span class="badge">${cnt(s.g)}</span></button>`).join(''), 'k', (k) => setSrc(Number(k)));
  renderNudges();
}

/* ---- gambar ---- */
function engRender(px) {
  const W = cur(); if (J('render', px)) return; if (W.phase === 'ringkas') { renderSummary(px); return; }
  const showT = W.phase === 'menebak' || W.phase === 'hasil', list = showT ? W.preds : W.examples, M = L.mid, I = L.item;
  if (W.phase !== 'diam') L.bins.forEach((R, y) => box(R, clCol(y), clName(W, y), px, list.filter((e) => e.y === y).length));
  if (S.mod === 'misi' && D.prop) D.prop(W);
  let belly = '?', beam = W.phase === 'menebak' && W.t > EN.GUESS_T * 0.35; const e = W.phase === 'hasil' ? W.preds[W.sel] : null;
  if (W.phase === 'diam') belly = Math.round(100 / D.classes.length) + '%';
  if (W.phase === 'belajar') belly = Math.min(100, Math.round(100 * W.model.ep / EN.EPOCHS)) + '%';
  if (W.phase === 'hasil') belly = e ? Math.round(100 * e.conf) + '%' : W.preds[0] && W.preds[0].it.truth !== undefined ? `${W.preds.length - nBad(W)}/${W.preds.length}` : '✓';
  if (beam) { ctx.save(); ctx.globalAlpha = 0.35; ctx.fillStyle = col('face'); ctx.beginPath(); ctx.moveTo(L.bot.x, L.bot.y - 140 * L.bot.s); ctx.lineTo(I.x - 100, I.y + 30); ctx.lineTo(I.x + 90, I.y - 60); ctx.closePath(); ctx.fill(); ctx.restore(); }
  drawBot(L.bot.x, L.bot.y, L.bot.s, belly, W.phase === 'diam' ? 'bingung' : W.phase === 'label' ? 'biasa' : S.mood, beam);
  if (W.phase === 'label' || W.phase === 'diam' || W.phase === 'menebak') {
    const it = W.phase === 'menebak' ? W.tests[W.preds.length] : W.cur;
    if (it) {
      const pop = W.phase === 'menebak' ? clamp(W.t / 0.18, 0, 1) : W.pop, d = S.drag && S.drag.move ? S.drag : { dx: 0, dy: 0 }, to = dropClass(d), bob = reduceMotion ? 0 : Math.sin(S.time * 2.4) * 4;
      if (!D.bigCard) { dot(I.x, I.y, I.r * 1.2, col('panel')); ctx.lineWidth = 3 * px; ctx.setLineDash([12, 10]); dot(I.x, I.y, I.r * 1.2, null, to >= 0 ? clCol(to) : col('ghost')); ctx.setLineDash([]); }
      D.draw(it, I.x + d.dx, I.y + d.dy + bob, I.r * (0.6 + 0.4 * pop), true, to >= 0 ? clCol(to) : null);
      if (it.name && W.phase !== 'menebak') { const y = I.y + I.r * 1.2, c = D.clue ? D.clue(it) : [it.name, it.fact]; if (c[0]) text(c[0], I.x, y + 22, 27, { halo: true, min: 15 }); text(c[1], I.x, y + (c[0] ? 50 : 30), c[0] ? 21 : 24, { halo: true, min: 13, maxW: M.w }); }
    }
  } else {
    plate(M, px);
    if (e) {
      D.draw(e.it, M.x + 66, M.y + 60, 46, false); const pc = Math.round(100 * e.conf);
      text(clName(W, e.y), M.x + 128, M.y + 40, 25, { align: 'left', fill: clCol(e.y), maxW: M.w - 140 });
      text(pc < 65 ? `ragu (${pc}%)` : `yakin ${pc}%`, M.x + 128, M.y + 76, 22, { align: 'left' });
      MD().drawWhy(W.model, e, { x: M.x + 14, y: M.y + 112, w: M.w - 28, h: M.h - 120 }, px);
    } else {
      const done = W.phase === 'hasil'; text(done ? D.patternDone : D.patternTitle, M.x + M.w / 2, M.y + 24, 23, { maxW: M.w - 20 });
      MD().drawPattern(W.model, { x: M.x + 14, y: M.y + 44, w: M.w - 28, h: M.h - (done ? 90 : 52) }, px, done ? 4 : 5);
      if (done) text('Ketuk satu: apa alasannya?', M.x + M.w / 2, M.y + M.h - 22, 20, { fill: col('guide'), maxW: M.w - 20 });
    }
  }
  drawEntries(list, showT ? W.sel : -1, px);
}
function drawEntries(list, sel, px) {
  list.forEach((e, i) => {
    ctx.lineWidth = 4 * px; if (e.bad) dot(e.x, e.yy, e.r * 1.16, null, col('bad')); if (i === sel) dot(e.x, e.yy, e.r * (e.bad ? 1.3 : 1.16), null, col('guide'));
    D.draw(e.it, e.x, e.yy, e.r, false); S.hit.push({ x: e.x, y: e.yy, r: e.r, i, e });
  });
}
function renderSummary(px) {
  const names = ['Contoh', 'Ciri', 'Pola', 'Tebakan'], subs = ['kamu beri label', 'diubah jadi angka', D.sumPola || 'ciri mana yang penting', `untuk ${D.noun} baru`];
  const W = S.W.konsep, T = L.tall, w = T ? 320 : 262, h = T ? 340 : 350, gx = T ? 32 : 28, x0 = (L.W - (T ? 2 : 4) * w - (T ? 1 : 3) * gx) / 2, y0 = 130;
  const e = W.examples.find((q) => q.y === 1) || W.examples[0]; if (!e || !W.model) return;
  names.forEach((n, i) => {
    const x = x0 + (T ? i % 2 : i) * (w + gx), y = y0 + (T ? Math.floor(i / 2) * (h + 28) : 0), cx = x + w / 2;
    card({ x, y, w, h }, px, col('guide')); text(`${i + 1}. ${n}`, cx, y + 36, 29, { min: 15 }); text(subs[i], cx, y + h - 28, 20, { min: 12, maxW: w - 16 });
    if (i === 0) { D.draw(e.it, cx, y + 140, 62, false); rr(cx - 84, y + 222, 168, 44, 12); ctx.fillStyle = clCol(e.y); ctx.fill(); text(D.classes[e.y], cx, y + 245, 24, { fill: col('bg'), maxW: 154 }); }
    if (i === 1) D.drawFeats(e.it, { x: x + 14, y: y + 66, w: w - 28, h: 226 }, px);
    if (i === 2) MD().drawPattern(W.model, { x: x + 14, y: y + 72, w: w - 28, h: 220 }, px, 4);
    if (i === 3) drawBot(cx, y + 296, 0.98, D.classes[1] + '?', 'senang');
  });
}
function featList(it, R) { D.feats.map((k, j) => D.phrase(k, it.f[j])).filter((t, i, a) => a.indexOf(t) === i && !/^(tanpa|bukan|tidak)/.test(t)).slice(0, 5).forEach((t, j) => text(t, R.x + R.w / 2, R.y + 22 + j * 40, 23, { maxW: R.w })); }

/* ---- kendali ---- */
function dropClass(d) {
  if (!d || (!d.dx && !d.dy)) return -1; const x = L.item.x + d.dx, y = L.item.y + d.dy, b = L.bins.findIndex((R) => inside(R, x, y));
  if (b >= 0) return b; return L.bins.length === 2 && Math.abs(d.dx) > 60 ? (d.dx > 0 ? 1 : 0) : -1;
}
function engGo() {
  const W = cur(); hideHint();
  if (W.phase === 'belajar' && W.model.ep < EN.EPOCHS) { finishLearn(W); return; }
  if (W.phase === 'menebak') { while (W.phase === 'menebak') guessOne(W); return; }
  if (S.mod === 'konsep') { setKonStep((S.step + 1) % D.steps.length); return; }
  if (J('go')) return;
  if (W.phase === 'label') {
    if (W.examples.length < 2) { showBanner('info', 'Tobi butuh contoh. Beri label dulu', 2400); Sound.buzz(); return; }
    if (S.mod === 'misi') W.tests = shuffle(D.misTests()); hideBanner(); startLearn(W);
  } else { W.phase = 'label'; W.sel = -1; nextItem(W); hideBanner(); if (S.mod === 'misi') renderSrc(); }
}
function engSide(d) { const W = cur(); if (J('side', d)) return; if (W.phase === 'label') { if (D.classes.length === 2) labelCur(d > 0 ? 1 : 0); } else if (W.phase === 'hasil') cycleSel(d); }
function engDock() {
  const j = J('dock'); if (j) return j;
  const W = cur(), skip = (W.phase === 'belajar' && W.model.ep < EN.EPOCHS) || W.phase === 'menebak', o = {};
  if (W.phase === 'label') { if (D.classes.length === 2) { o.left = ['#i-prev', clName(W, 0), 'side-no']; o.right = ['#i-next', clName(W, 1), 'side-yes']; } else o.extra = D.classes.map((c, y) => [c, clCss(y)]); }
  if (W.phase === 'hasil') { o.left = ['#i-prev', 'Sebelum']; o.right = ['#i-next', 'Sesudah']; }
  o.go = skip ? ['#i-next', 'Lewati'] : S.mod === 'konsep' ? (S.step === 5 ? ['#i-reset', 'Ulang cerita'] : ['#i-next', 'Lanjut']) : W.phase === 'label' ? ['#i-bot', 'Latih Tobi'] : ['#i-plus', 'Tambah contoh'];
  return o;
}
function engHud() {
  const j = J('hud'); if (j) return j; const W = cur(), has = W.phase === 'menebak' || W.phase === 'hasil', n = W.preds.length;
  return [S.mod === 'konsep' && S.step < 2 ? `${W.examples.length}/${D.konN}` : String(W.examples.length), 'contoh', S.mod === 'jelajah' ? `${S.finds.size}/${D.finds.length}` : has && n ? `${n - nBad(W)}/${n}` : '–', S.mod === 'jelajah' ? 'temuan' : 'benar'];
}
function engTap(x, y, d) {
  const W = cur(); if (J('tap', x, y)) return;
  const near = S.hit.map((h) => ({ h, q: Math.hypot(h.x - x, h.y - y) })).sort((a, b) => a.q - b.q)[0];
  if (near && near.q < Math.max(near.h.r * 1.2, 24 / view.scale)) { if (W.phase === 'hasil') selectEntry(near.h.i); else if (W.phase === 'label') removeExample(W, near.h.e); return; }
  if (d.item) { if (D.onShow) D.onShow(W.cur); showBanner('info', D.classes.length === 2 ? 'Seret ke kiri atau kanan' : 'Seret ke salah satu kotak', 1800); }
}

/* ---- soal ketuk; kuncinya DIHITUNG dengan melatih model sungguhan ---- */
function predQ(q, exs, cands, target, why, off) {
  const ex = exs.map(([sp, y, o]) => ({ it: mk(sp, o), y: y === undefined ? D.species[sp].y : y })), cand = cands.map(([sp, o]) => mk(sp, o));
  const W = { off: off ? new Set(off) : null }, M = trainFull(ex, W), hit = cand.map((c) => MD().out(M, c, W)), idx = hit.map((h, i) => ((target === 'keliru' ? h.y !== cand[i].truth : h.y === target) ? i : -1)).filter((i) => i >= 0);
  if (idx.length !== 1) throw new Error('Soal tidak sah: ' + q + ' ' + JSON.stringify(hit.map((h) => [h.y, +h.conf.toFixed(2)])));
  return { q, why, ex, cand, n: cand.length, ans: idx[0], hit, draw: drawPredQ };
}
function drawPredQ(q, px, T, top) {
  const K = D.classes.length, h = T ? 250 : 210, w = (L.W - 20 * (K + 1)) / K;
  D.classes.forEach((c, y) => {
    const R = { x: 20 + y * (w + 20), y: top, w, h }; box(R, clCol(y), K > 2 ? c : 'Contoh: ' + c, px); const es = q.ex.filter((e) => e.y === y), r = Math.min(62, w / es.length * 0.42);
    es.forEach((e, i) => D.draw(e.it, R.x + (i + 0.5) * w / es.length, R.y + h * 0.6, r, false));
  });
  const cy = top + h + 22, n = q.n, cw = (L.W - 20 * (n + 1)) / n, ch = T ? 300 : 250;
  q.cand.forEach((it, i) => { const r = { x: 20 + i * (cw + 20), y: cy, w: cw, h: ch }; card(r, px, qEdge(q, i)); D.draw(it, r.x + cw / 2, cy + ch * 0.46, Math.min(82, cw * 0.36), false); qNum(r, i); if (!D.bigCard) text(it.name, r.x + cw / 2, cy + ch - 24, 24, { min: 13, maxW: cw - 14 }); S.zones.push(r); });
}
function labelQ(q, exs, why) {           // satu label keliru
  const ex = exs.map(([sp, y, o]) => ({ it: mk(sp, o), y })), bad = ex.map((e, i) => (e.y !== e.it.truth ? i : -1)).filter((i) => i >= 0);
  if (bad.length !== 1) throw new Error('Soal tidak sah: ' + q);
  return { q, why, ex, n: ex.length, ans: bad[0], draw: (q2, px, T, top) => {
    const c = T ? 2 : 3, w = (L.W - 20 * (c + 1)) / c, h = T ? 236 : 232;
    ex.forEach((e, i) => {
      const r = { x: 20 + (i % c) * (w + 20), y: top + Math.floor(i / c) * (h + 14), w, h }; card(r, px, qEdge(q2, i)); D.draw(e.it, r.x + w / 2, r.y + h * 0.38, 70, false); qNum(r, i);
      rr(r.x + 40, r.y + h - 54, w - 80, 42, 12); ctx.fillStyle = clCol(e.y); ctx.fill(); text((D.qn ? D.qn(e.it) : e.it.name + ': ') + D.classes[e.y], r.x + w / 2, r.y + h - 32, 22, { fill: col('bg'), min: 12, maxW: w - 96 }); S.zones.push(r);
    });
  } };
}
function setQ(q, sets, why) {            // kumpulan contoh yang lebih beragam
  const its = sets.map((s) => s.map(([sp, o]) => mk(sp, o))), v = sets.map((s) => new Set(s.map((a) => JSON.stringify(a))).size);
  return { q, why, n: 2, ans: v[0] > v[1] ? 0 : 1, draw: (q2, px, T, top) => its.forEach((s, i) => {
    const w = T ? L.W - 40 : (L.W - 60) / 2, h = T ? 360 : 460, r = T ? { x: 20, y: top + i * (h + 16), w, h } : { x: 20 + i * (w + 20), y: top, w, h };
    card(r, px, qEdge(q2, i)); s.forEach((it, k) => D.draw(it, r.x + ((k % 3) + 0.5) * w / 3, r.y + h * (k < 3 ? 0.3 : 0.72), 72, false)); qNum(r, i); S.zones.push(r);
  }) };
}

/* ---- sambungkan ke inti ---- */
function labelApp(d) {
  D = d;
  return { steps: d.steps, finds: d.finds, goals: d.goals, missionText: d.missionText, quiz: d.quiz(), hat: d.hat, scene: d.scene, wide: d.wide, tall: d.tall, aria: d.aria, cellMax: d.cellMax,
    init() { S.W = { konsep: makeWorld({ auto: false, off: d.misOff ? new Set(d.misOff) : null }) }; d.jel.init(); startMisi(); },
    setStep: setKonStep, step: engStep, render: engRender, go: engGo, side: engSide, dock: engDock, hud: engHud, tap: engTap,
    extra: (k) => { if (!J('extra', k)) labelCur(k); },
    grab: (x, y) => { const W = cur(); return W.phase === 'label' && Math.hypot(x - L.item.x, y - L.item.y) < L.item.r * (d.bigCard ? 1.8 : 1.35); },
    drop: (g) => { const y = dropClass(g); if (y >= 0) labelCur(y); },
    hint: (m) => (m === 'konsep' ? (S.step === 1 ? d.hintLabel : 'Tekan Lanjut') : m === 'jelajah' ? d.jel.hint() : m === 'misi' ? 'Merah = tebakan keliru' : ''),
    nudges: () => document.querySelectorAll('#srcGrid button').forEach((b) => b.classList.toggle('nudge', b.dataset.k === String(d.nudgeSrc) && S.src !== d.nudgeSrc && S.goals[0] < d.goals[0][1])),
  };
}

/* ---- Jelajah "ajari kata" (dipakai Robot Telinga) ---- */
function wordJel(words, gen, first) {
  const W0 = Object.fromEntries(words.map((w) => [w.id, w])); let id = first, all = {};
  const draw = () => {
    fill('wordGrid', words.map((w) => { const n = all[w.id] ? all[w.id].examples.length : 0; return `<button type="button" class="btn" data-k="${w.id}" aria-pressed="${w.id === id}">${w.yes}${badge(n > 0, String(n))}</button>`; }).join(''), 'k', (k) => { set(k); showHintFor('jelajah'); });
    setText($('wordNote'), W0[id].opini ? 'Pendapat: tiap orang bisa beda.' : 'Fakta: bisa diukur dari datanya.');
  };
  const set = (k) => { id = k; if (!all[k]) { const W = all[k] = makeWorld({ lab: [W0[k].no, W0[k].yes], gen, tests: Array.from({ length: 16 }, gen) }); W.phase = 'x'; nextItem(W); W.phase = 'label'; } S.W.jelajah = all[k]; hideBanner(); draw(); };
  return { init() { all = {}; set(first); }, onExamples: draw, hint: () => `Mana yang ${W0[id].yes.toLowerCase()}? Seret ke kanan`, selected: () => addFind('otak'),
    result(W) {
      const n = W.examples.length, yes = W.examples.filter((e) => e.y).length, both = yes > 0 && yes < n, k = W.preds.filter((e) => e.y).length;
      showBanner('info', `Menurut Tobi: ${k} dari ${W.tests.length} ${W0[id].yes.toLowerCase()}`, 4200); Sound.ding();
      if (!both && n >= 3) addFind('sama'); if (both && n <= 4) addFind('sedikit'); if (both && n >= 10) addFind('tiru'); if (both && n >= 6 && W0[id].opini) addFind('opini');
      if (W.prev && n > W.prev.n && W.preds.some((e, i) => e.y !== W.prev.y[i])) addFind('ubah'); W.prev = { n, y: W.preds.map((e) => e.y) };
    } };
}
