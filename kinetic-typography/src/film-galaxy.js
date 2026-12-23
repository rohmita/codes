// film-galaxy.js: naskah, garis waktu, koreografi huruf, transisi.
const DEMO = {
  title: 'Night on Paper', fallback: 'Across the Universe', // judul bila teks yang ditempel tidak berjudul
  lines: `Midnight is pouring slow stardust and rain in my paper cup
The ink lines wriggle loose, and swim beyond the edge of night
A pool of quiet sorrow and a wave of sudden joy rise in me
Both hold me close tonight
Breathe, now breathe, home
This little house will never move at all
This little house will never move at all
Splinters of light are blinking back as though the dark had eyes
Farther and farther they lead me past a sleeping moon
My maps are scattered by the midnight wind
A red box full of letters
They tumble over rooftops with no address
And vanish into starlight
Breathe, now breathe, home
This iron anchor will not ever move
This iron anchor will not ever move
Laughter arrives in circles, ring after ring
and pours like honey into listening ears
A love that burns as warm as all the suns at once
and on it goes and on, lighting the long way home
Breathe, now breathe, home
I am the quiet center of the spin
I am the quiet center of the spin`.split('\n') };
const TIMES = [5, 13.2, 23, 29.6, 35, 47, 58, 70, 76.4, 82.6, 87.4, 91, 95.2, 100, 109.5, 119.5, 130, 136.4, 143, 150, 158, 170, 183];
const LEN = 218, NL = 23;
const G = { title: DEMO.title, lines: DEMO.lines, S: TIMES.slice(), total: LEN, rev: 0, own: false };
const slotAt = i => G.S[i];
const outroAt = () => Math.max(G.S[22] + 5, Math.min(G.S[22] + 15, G.total - 17));

const SCENES = [
  { n: 'Hujan bintang', d: sRain, at: () => 0, o: () => [.5, .5] },
  { n: 'Ombak emosi', d: sWave, at: () => slotAt(2) - .9, o: () => [.5, 1] },
  { n: 'Mantra dan rumah', d: sMantra1, at: () => slotAt(4) - 1, o: () => [.5, .5] },
  { n: 'Cahaya pecah', d: sLight, at: () => slotAt(7) - .9, o: () => [.5, .47] },
  { n: 'Surat mengembara', d: sWind, at: () => slotAt(9) - .9, o: () => [.05, .6] },
  { n: 'Mantra dan jangkar', d: sMantra2, at: () => slotAt(13) - 1, o: () => [.95, .3] },
  { n: 'Gema tawa', d: sLaugh, at: () => slotAt(16) - .9, o: () => [0, .2] },
  { n: 'Seribu matahari', d: sSuns, at: () => slotAt(18) - .9, o: () => [.8, .5] },
  { n: 'Arang dan kertas', d: sEnd, at: () => outroAt() + 3, o: () => [.5, .5] },
];

// Kata yang diberi tekanan warna dan ukuran, dua bahasa
const KEY = /^(rain|cup|endless|slither|slip|sorrow|joy|mind|caress|possess|nothing|world|broken|light$|eyes|restless|wind$|letters?$|box|tumble|universe|laughter|ears|limitless|love|suns?$|on$|om|stardust|wriggle|night$|hold|breathe|home|house|move|splinters|farther|moon|vanish|starlight|anchor|circles|honey|quiet|center)/i;
const emph = w => KEY.test(w.replace(/^[^\p{L}]+|[^\p{L}]+$/gu, ''));

const B = (l, p) => { const [x, y, w, h] = land() ? l : p; return [x * W, y * H, w * W, h * H]; };
const cache = new Map();
function lay(id, words, box, o) { const k = id + '|' + G.rev + '|' + W + 'x' + H; if (!cache.has(k)) { if (cache.size > 90) cache.clear(); cache.set(k, layout(words, box, { emph, ...o })); } return cache.get(k); }

// Mesin umum: masuk per kata, tahan, keluar per huruf
function run(i, L, lt, dur, col, em, fn, opt = {}) {
  const n = L.length ? L[L.length - 1].w + 1 : 1, step = Math.min(opt.step || .55, dur * .58 / n), inn = opt.in || .55, out = opt.out || .8;
  for (const l of L) {
    const a = st(lt, .05 + l.w * step + l.li * .03, .05 + l.w * step + l.li * .03 + inn); if (a <= 0) continue;
    const sp = opt.spread || .35, xs = dur - out - sp + l.id / L.length * sp, x = st(lt, xs, xs + out), s = { x: l.x, y: l.y, r: 0, s: 1, sx: 1, al: 1, rev: 1, shard: 0, id: l.id, still: !!opt.still };
    fn(s, l, a, x, lt); glyph(l.ch, l.f, s.x, s.y, l.z, s.c || (l.e ? em : col), s);
  }
}
const halves = w => { let t = w.join('').length / 2, s = 0, k = 0; while (k < w.length - 1 && s + w[k].length / 2 < t) s += w[k++].length; return [w.slice(0, k || 1), w.slice(k || 1)]; };

// Huruf mantra berjalan pada lingkaran mandala
function ringText(words, lt, dur, col, em) {
  const R = land() ? 372 : 400, z = 112, f = 'c', txt = [], a0 = eo(st(lt, 0, 1.2)), x = ei(st(lt, dur - 1.1, dur)); let len = 0;
  words.forEach((w, wi) => { [...w].forEach((ch, li) => { const a = advance(ch, f) * z * 1.12; txt.push({ ch, p: len + a / 2, w: wi, li }); len += a; }); len += z * .42; });
  const circ = TAU * R, reps = Math.max(1, Math.min(6, Math.floor(circ / len))), gap = circ / reps, k = Math.min(1, gap / len), spin = lt * .07 - .5, step = Math.min(1.1, dur * .5 / words.length);
  g.save(); g.strokeStyle = G.ringBg; for (const v of [190, 165, 140, 115]) { g.globalAlpha = a0 * (1 - x) * .42; g.lineWidth = v; g.beginPath(); g.arc(W / 2, H / 2, R + 48, 0, TAU); g.stroke(); } g.restore();
  for (let r = 0; r < reps; r++) for (const c of txt) {
    const t0 = .3 + c.w * step + c.li * .05 + r * .16, a = st(lt, t0, t0 + .7); if (a <= 0) continue;
    const ang = -Math.PI / 2 + (r * gap + c.p * k) / R - (len * k / 2) / R + spin, lit = r === 0 ? 1 : .75, pul = Math.max(0, Math.sin(lt * 1.6 - c.w * 1.2 - r)) * .1, rr = R + x * 700 + (1 - back(a)) * -120;
    glyph(c.ch, f, W / 2 + Math.cos(ang) * rr, H / 2 + Math.sin(ang) * rr + z * k * .32 * (1), z * k, emph(words[c.w]) ? em : col, { r: ang + Math.PI / 2, s: (.5 + .5 * back(a)) * (1 + pul), al: a * lit * (1 - x), id: c.p | 0 });
  }
}
// Baris teguh: huruf dicap keras lalu tak bergerak, sementara semuanya berputar
function firm(i, words, lt, dur, col, em, alt, over) {
  const [a, b] = halves(words), o = { f: ['f', 'a', 'c'][alt], ef: ['f', 'f', 'c'][alt], max: 330, boost: 1.12 };
  const T1 = lay(i + 'a', a, B([.06, .035, .88, .28], [.06, .05, .88, .27]), o), T2 = b.length ? lay(i + 'b', b, B([.06, .685, .88, .28], [.06, .68, .88, .27]), o) : [];
  const nA = a.length, L = [...T1, ...T2.map(l => ({ ...l, w: l.w + nA, id: l.id + 60 }))];
  run(i, L, lt, dur, col, em, (s, l, a, x) => { s.s = lerp(1.9, 1, eo(a)); s.al = cl(a * 2.5) * (1 - x); s.r = (1 - eo(a)) * (rnd(l.id) - .5) * .5; if (over) over(s, l, a, x); else s.y += ei(x) * (l.y > H / 2 ? 260 : -260); }, { still: true, in: .32, step: .75, out: over ? 2.4 : .7 });
  // debu tinta saat kata dicapkan
  const step = Math.min(.75, dur * .58 / words.length); L.forEach(l => { if (l.li) return; const q = st(lt, .3 + l.w * step, .85 + l.w * step); if (q > 0 && q < 1) for (let k = 0; k < 12; k++) { const an = rnd(k + l.id) * TAU, d = 40 + q * 130; dot(l.x + l.z * .3 + Math.cos(an) * d * 1.6, l.y - l.z * .3 + Math.sin(an) * d, 7 * (1 - q), col, 1 - q); } });
}

const TEXT = [
  // 0 tetes hujan jatuh menjadi huruf, lalu tercurah ke gelas
  (w, lt, d) => { const p = cupPos(); run(0, lay(0, w, B([.08, .04, .84, .5]), { max: 190, f: 'b', ef: 'c' }), lt, d, C.chalk, C.gold, (s, l, a, x) => { const b = a < .7 ? (a / .7) ** 2 : 1 + Math.sin((a - .7) / .3 * Math.PI) * -.06; s.y = lerp(-160, l.y, b); s.sx = a < .7 ? .75 : 1 + .2 * (1 - (a - .7) / .3); if (a < .75) line(l.x, s.y - l.z * 1.9, l.x, s.y - l.z * .9, 4, C.blue, .7, l.id); if (x > 0) { const q = ei(x); s.x = lerp(s.x, p.x + (rnd(l.id) - .5) * 160, eio(x)); s.y = lerp(s.y, p.y + 30, q) - Math.sin(x * Math.PI) * 60; s.s = lerp(1, .22, q); s.r = q * (rnd(l.id) - .5) * 5; s.al = 1 - st(x, .86, 1); } s.y += Math.sin(lt * 2 + l.x / 120) * 5; }, { out: .9, spread: 1.3 }); },
  // 1 melata mengikuti garis ular lalu menyelinap keluar
  (w, lt, d) => { const rows = land() ? halves(w) : halves(w).flatMap(h => h.length > 1 ? halves(h) : [h]), gap = .48 / rows.length; rows.forEach((ws, r) => { if (!ws.length) return; const id = 'ular' + r; let L = lay(id, [ws.join('\u00a0')], [W * .05, 0, W * .9, H], { max: 240, f: 'a', just: false, emph: () => 0 }); const spans = []; ws.forEach((x, i) => { for (const _ of x) spans.push(i); spans.push(-1); });
    for (const l of L) { const q = eo(st(lt, r * d * gap + l.li * .018, r * d * gap + 1.5 + l.li * .018)), o = ei(st(lt, d - 1.7 + r * .25 - l.li * .008, d - .2 + r * .25 - l.li * .008)); if (q <= 0) continue; const x = lerp(l.x - W * 1.05, l.x, q) + (lt - d / 2) * 16 + o * W * 1.25, y = snakeY(r, x, lt), s = Math.atan2(snakeY(r, x + 6, lt) - y, 6); glyph(l.ch, l.f, x, y + l.z * .28, l.z, emph(ws[spans[l.li]] || '') ? C.gold : C.chalk, { r: s, id: l.li + r * 50 }); } }); },
  // 2 terapung naik turun di ombak
  (w, lt, d) => run(2, lay(2, w, B([.07, .03, .86, .4], [.06, .06, .88, .42]), { max: 180, f: 'b', ef: 'f' }), lt, d, C.chalk, C.gold, (s, l, a, x) => { s.y += (1 - eo(a)) * 170 + Math.sin(l.x / 210 - lt * 1.9) * 20 + ei(x) * 110; s.r = Math.cos(l.x / 210 - lt * 1.9) * .09 + (1 - a) * .5; s.al = cl(a * 2) * (1 - x); }),
  // 3 dipeluk: huruf merapat ke tengah lalu bernapas
  (w, lt, d) => run(3, lay(3, w, B([.2, .2, .6, .56], [.16, .28, .68, .42]), { max: 210, f: 'h', ef: 'h' }), lt, d, C.chalk, '#ff9a86', (s, l, a, x) => { const br = 1 + Math.sin(lt * 2) * .018 - ei(x) * .35, sp = lerp(1.7, 1, eo(a)) * br; s.x = W / 2 + (l.x - W / 2) * sp; s.y = H / 2 + (l.y - H / 2) * sp; s.al = a * (1 - x); s.s = br; }),
  (w, lt, d) => { G.ringBg = PAL1.bg; ringText(w, lt, d, PAL1.txt, PAL1.em); },
  (w, lt, d) => firm(5, w, lt, d, PAL1.txt, PAL1.em, 0),
  (w, lt, d) => firm(6, w, lt, d, PAL1.txt, PAL1.em, 1),
  // 7 serpihan huruf menyatu
  (w, lt, d) => run(7, lay(7, w, B([.16, .23, .68, .54], [.07, .27, .86, .46]), { max: 190, f: 'c', ef: 'f' }), lt, d, C.chalk, C.gold, (s, l, a, x) => { s.shard = (1 - eo(a)) * .8 + ei(x) * 1.4; s.al = cl(a * 1.6) * (1 - x); s.x += Math.sin(lt * 3 + l.id) * 3; s.y += Math.cos(lt * 2.4 + l.id * 2) * 5; }, { in: .8 }),
  // 8 gema yang menjauh, terus dan terus
  (w, lt, d) => { const L = lay(8, w, B([.15, .24, .7, .5], [.07, .29, .86, .42]), { max: 200, f: 'b', ef: 'a', boost: 1.6 }); for (let e = 3; e >= 0; e--) run(8, L, lt - e * .13, d, C.chalk, C.gold, (s, l, a, x) => { const k = (1 + e * .13 * (1 + Math.sin(lt * .9) * .25)) * lerp(.25, 1, eo(a)) * (1 + ei(x) * 2.6); s.x = W / 2 + (l.x - W / 2) * k; s.y = H / 2 + (l.y - H / 2) * k; s.s = k; s.al = (e ? .24 - e * .045 : 1) * a * (1 - x); if (e) s.c = l.e ? '#f0705a' : '#8f78b8'; }); },
  // 9 dibelokkan angin
  (w, lt, d) => run(9, lay(9, w, B([.36, .08, .58, .62], [.07, .06, .86, .44]), { max: 180, f: 'c', ef: 'r', boost: 1.2 }), lt, d, C.chalk, '#ffb14e', (s, l, a, x) => { const q = 1 - eo(a); s.x += -q * W * .5 + ei(x) * W * .9; s.y += Math.sin(l.x / 170 - lt * 2.2) * 17 + Math.sin(q * 5 + l.id) * 90 * q - ei(x) * 200 * rnd(l.id); s.r = Math.cos(l.x / 170 - lt * 2.2) * .13 - q * 1.6 + x * 2; s.al = cl(a * 2); }, { in: .9 }),
  // 10 tertulis di dalam surat
  (w, lt, d) => { const b = B([.38, .16, .54, .58], [.09, .12, .82, .36]), q = back(st(lt, -.1, .7)), x = ei(st(lt, d - .5, d)), m = mail(), cx = lerp(m.x, b[0] + b[2] / 2, eo(st(lt, -.1, .7))), cy = lerp(m.y - 40, b[1] + b[3] / 2, eo(st(lt, -.1, .7))), s = q * (1 - x * .3); if (lt < 0) return;
    g.save(); g.globalAlpha = 1; g.translate(cx, cy); g.rotate(-.03 + (1 - q) * .8 + Math.sin(lt * 1.4) * .012); g.scale(s, s); const hw = b[2] / 2, hh = b[3] / 2, p = [[-hw, -hh], [hw, -hh], [hw, hh], [-hw, hh]], v = 1 - x; flat(p.map(([a, b]) => [a + 14, b + 16]), WD.ink, .25 * v); flat(p, WD.env, v); hatch([[hw * .3, hh], [hw, -hh * .1], [hw, hh]], .8, 17, 2.4, WD.ink, .22 * v, 5); ink([...p, p[0]], { w: 9, c: WD.ink, taper: false, a: v }); ink([[-hw, -hh], [0, -hh * .32], [hw, -hh]], { w: 7, c: WD.ink, a: v }); wash(0, -hh * .34, 44, WD.red, 2, v); 
    g.translate(-b[0] - hw, -b[1] - hh); run(10, lay(10, w, [b[0] + b[2] * .08, b[1] + b[3] * .4, b[2] * .84, b[3] * .54], { max: 150, f: 'h', ef: 'h', boost: 1.15 }), lt - .35, d - .35, WD.ink, WD.red, (s, l, a, x) => { s.rev = a; s.al = 1 - x; }, { in: .3, out: .4, step: .3 }); g.restore(); },
  // 11 jatuh berguling tanpa arah
  (w, lt, d) => run(11, lay(11, w, B([.37, .1, .57, .72], [.08, .07, .84, .5]), { max: 180, f: 'b', ef: 'c', boost: 1.5 }), lt, d, C.chalk, '#ffb14e', (s, l, a, x) => { const q = 1 - a, h = Math.abs(Math.cos(a * Math.PI * 2.5)) * q; s.y -= h * 420; s.x += q * -260; s.r = q * -9 * (rnd(l.id) + .5) + (rnd(l.id + 4) - .5) * .42 + Math.sin(lt * 2.6 + l.id) * .06 + ei(x) * 5 * (rnd(l.id) - .3); s.y += (rnd(l.id + 9) - .5) * l.z * .16 + ei(x) * H; s.al = cl(a * 3); }, { in: 1 }),
  // 12 terbang melintasi langit
  (w, lt, d) => run(12, lay(12, w, B([.08, .14, .86, .66], [.07, .16, .86, .54]), { max: 260, f: 'b', ef: 'f' }), lt, d, C.chalk, '#ffb14e', (s, l, a, x) => { const q = 1 - eo(a), u = l.x / W - .5; s.x += -q * W * .7 + ei(x) * W * .6; s.y += u * u * H * .28 - H * .05 + q * H * .5 - ei(x) * H * .8 + Math.sin(lt * 1.7 + l.x / 260) * 12; s.r = u * .42 - q * 1.2 - x * .7; s.s = 1 - ei(x) * .7; s.al = cl(a * 2) * (1 - st(x, .8, 1)); }, { in: .9, step: .4 }),
  (w, lt, d) => { G.ringBg = PAL2.bg; ringText(w, lt, d, PAL2.txt, PAL2.em); },
  (w, lt, d) => firm(14, w, lt, d, PAL2.txt, PAL2.em, 1),
  (w, lt, d) => firm(15, w, lt, d, PAL2.txt, PAL2.em, 2),
  // 16 terpingkal: huruf memantul
  (w, lt, d) => run(16, lay(16, w, B([.12, .12, .76, .76], [.07, .16, .86, .64]), { max: 230, f: 'b', ef: 'r', boost: 1.2 }), lt, d, C.chalk, '#ff9a6e', (s, l, a, x) => { const j = Math.abs(Math.sin(lt * 5.2 - l.id * .33)) * Math.exp(-((lt * .8 - l.id * .05) % 2.4 + 2.4) % 2.4); s.y -= j * l.z * .34; s.sx = 1 + (.12 - j * .25); s.s = back(a) * (1 + ei(x) * .8); s.r = Math.sin(lt * 5.2 - l.id * .7) * .07 * (1 + j); s.al = cl(a * 3) * (1 - x); }),
  // 17 mengalir masuk ke telinga
  (w, lt, d) => { const E = earPos(); run(17, lay(17, w, B([.06, .14, .56, .72], [.07, .05, .86, .42]), { max: 180, f: 'h', ef: 'b', boost: 1.8 }), lt, d, C.chalk, '#ffb54d', (s, l, a, x) => { s.x += (1 - eo(a)) * -500; s.y += Math.sin(l.x / 140 - lt * 4) * 9; s.al = cl(a * 2) * (1 - st(x, .75, 1)); const q = ei(x); s.x = lerp(s.x, E.x, q); s.y = lerp(s.y, E.y, q) - Math.sin(x * Math.PI) * 110; s.s = 1 - q * .85; s.r = q * 4; }, { out: .9, spread: .9 }); },
  // 18 terbit hangat
  (w, lt, d) => run(18, lay(18, w, B([.05, .1, .45, .8], [.07, .05, .86, .4]), { max: 240, f: 'a', ef: 'f', boost: 1.15 }), lt, d, SN.txt, '#ffb347', (s, l, a, x) => { s.y += (1 - eo(a)) * 130; s.s = lerp(.4, 1, back(a)) * (1 + Math.sin(lt * 2.2 - l.x / 300 - l.y / 200) * .035); s.al = cl(a * 1.7) * (1 - x); s.y -= ei(x) * 130; }, { in: .8 }),
  (w, lt, d) => { const L = lay(19, w, B([.05, .12, .45, .76], [.07, .06, .86, .38]), { max: 210, f: 'c', ef: 'b', boost: 1.5 }); for (let e = 3; e >= 0; e--) run(19, L, lt - e * .16, d, SN.txt, '#ffb347', (s, l, a, x) => { s.x += (1 - eo(a)) * -240 + e * (15 + Math.sin(lt * 1.6) * 7) + ei(x) * W * .3; s.y -= e * 8; s.al = (e ? .3 - e * .06 : 1) * a * (1 - x); if (e) s.c = '#c4483a'; }); },
  (w, lt, d) => { G.ringBg = SN.bg; ringText(w, lt, d, SN.txt, '#ffb347'); },
  (w, lt, d) => firm(21, w, lt, d, SN.txt, '#ffb347', 0),
  (w, lt, d) => firm(22, w, lt, d, SN.txt, '#ffb347', 1, (s, l, a, x) => { s.still = x <= 0; s.al = cl(a * 2.5) * (1 - x) ** 1.4; s.y -= x * 46 * rnd(l.id); s.r += x * (rnd(l.id) - .5) * .5; if (x > 0) for (let k = 0; k < 7; k++) { const q = x * x; dot(l.x + (rnd(l.id * 9 + k) - .5) * l.z * .6 + q * 180 * (rnd(k + l.id) - .3), l.y - rnd(l.id * 5 + k) * l.z * .6 - q * 160 * rnd(k * 3 + l.id), 2 + rnd(k) * 4, SN.txt, Math.sin(x * Math.PI) * .8); } }),
];

function title(T, end) {
  const x = st(T, end - 1.1, end - .1), w = G.title.trim().split(/\s+/), L = lay('t', w, B([.12, .1, .76, .44], [.08, .12, .84, .44]), { f: 'f', ef: 'f', max: 300, boost: 1.1 });
  run('t', L, T - .4, end - .4, C.chalk, C.gold, (s, l, a, q) => { s.rev = eo(a); s.y += Math.sin(T * 1.5 + l.x / 160) * 6 + ei(q) * 130; s.al = 1 - q; }, { in: .5, step: .5 });
}

// Tepi bercak cat air untuk transisi antarbabak
function blot([ox, oy], q, seed) {
  const x = ox * W, y = oy * H, far = Math.max(...[[0, 0], [W, 0], [0, H], [W, H]].map(p => Math.hypot(p[0] - x, p[1] - y))), p = [];
  for (let i = 0; i < 130; i++) { const a = i / 130 * TAU, n = 1 + .2 * noise(Math.cos(a) * 2 + 8, seed) + .16 * noise(Math.sin(a) * 3 + 8, seed + 1) + .035 * noise(i * .8, seed + BOIL % 3), r = far * 1.55 * q * n; p.push([x + Math.cos(a) * r, y + Math.sin(a) * r]); }
  return p;
}
function render(T, clock, boil = true) {
  BOIL = boil ? Math.floor(clock * 8) % 997 : 0; T = cl(T, 0, G.total); g.setTransform(SC, 0, 0, SC, 0, 0); g.globalAlpha = 1;
  let k = 0; SCENES.forEach((s, i) => { if (T >= s.at()) k = i; });
  const s = SCENES[k], t0 = s.at(), q = k ? st(T, t0, t0 + 1.5) : 1;
  if (q < 1) { SCENES[k - 1].d(T - SCENES[k - 1].at(), T); const p = blot(s.o(), ei(q) * .5 + q * .5, k * 5); g.save(); trace(p, true); g.clip(); s.d(T - t0, T); g.restore(); trace(p, true); g.lineJoin = 'round'; for (const [w, a] of [[26, .12], [9, .35]]) { g.globalAlpha = a; g.strokeStyle = '#ffd9a0'; g.lineWidth = w; g.stroke(); } g.globalAlpha = 1; }
  else s.d(T - t0, T);
  if (T < slotAt(0)) title(T, slotAt(0));
  for (let i = 0; i < NL; i++) { const a = slotAt(i), b = i < NL - 1 ? slotAt(i + 1) : outroAt() + 3; if (T < a || T >= b || !G.lines[i]) continue; const change = SCENES.some(s => Math.abs(s.at() - b) < 1.2 && s.at() > a); TEXT[i](G.lines[i].trim().split(/\s+/), T - a, b - a - (change && i < NL - 1 ? .75 : .1)); }
  const f = 1 - st(T, 0, .8); if (f > 0) { g.globalAlpha = f; bg('#07061a'); g.globalAlpha = 1; }
  paper(); return k;
}
function resize() { // selalu landscape
  const vw = innerWidth, vh = innerHeight, asp = cl(vw / vh, 1.6, 2.4), w = Math.min(vw, vh * asp), h = w / asp, d = Math.min(devicePixelRatio || 1, 2), k = Math.min(1, 2100 / (w * d));
  Object.assign(cv.style, { width: w + 'px', height: h + 'px', left: (vw - w) / 2 + 'px', top: (vh - h) / 2 + 'px', right: 'auto', bottom: 'auto' });
  H = 1080; W = Math.round(H * asp); cv.width = Math.round(w * d * k); cv.height = Math.round(h * d * k); SC = Math.max(cv.width / W, cv.height / H);
}
