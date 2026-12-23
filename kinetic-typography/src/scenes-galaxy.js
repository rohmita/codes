// scenes-galaxy.js: babak yang sama, dipindahkan ke ruang angkasa. t = detik sejak babak mulai.
const C = { ink: '#1a1440', paper: '#0f1034', coral: '#ff6b4f', blue: '#8db2ff', cream: '#fff0cf', gold: '#f3a81f', night: '#110c2a', chalk: '#fbe8c2' };
const land = () => W >= H;
const bg = c => { g.fillStyle = c; g.fillRect(-20, -20, W + 40, H + 40); };

// Cahaya lembut aditif
const glows = new Map();
function glow(x, y, r, c, a = 1) {
  if (a <= 0) return; let s = glows.get(c); if (!s) { s = document.createElement('canvas'); s.width = s.height = 256; const q = s.getContext('2d'), d = q.createRadialGradient(128, 128, 0, 128, 128, 128); d.addColorStop(0, c); d.addColorStop(.25, c + '88'); d.addColorStop(.6, c + '22'); d.addColorStop(1, c + '00'); q.fillStyle = d; q.fillRect(0, 0, 256, 256); glows.set(c, s); }
  g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha = cl(a); g.drawImage(s, x - r, y - r, r * 2, r * 2); g.restore();
}
// Langit: tiga lapis bintang yang bergeser dan sesekali bintang jatuh
function space(c, seed, T, a = 1) {
  bg(c); const drift = T * 5;
  for (let i = 0; i < 230; i++) { const d = i % 3 + 1, k = i + seed * 300, x = ((rnd(k) * W * 1.1 - drift * d * .5) % (W * 1.1) + W * 1.1) % (W * 1.1) - 40, y = rnd(k + 77) * H, r = (.9 + rnd(k + 5) * 1.7) * (d === 3 ? 1.6 : 1); g.globalAlpha = a * (.3 + .6 * Math.abs(Math.sin(T * (.5 + rnd(k + 2)) + i))); g.fillStyle = i % 9 === 0 ? '#ffc56b' : i % 5 === 0 ? '#a9bcff' : '#fff0d2'; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); }
  g.globalAlpha = 1; for (let i = 0; i < 9; i++) star(rnd(i + seed * 40) * W, rnd(i + seed * 40 + 9) * H, 8 + rnd(i) * 9, i % 3 ? '#fff0d2' : '#ffc56b', a * .8 * Math.abs(Math.sin(T * .9 + i)));
  const n = Math.floor(T / 4.3), q = (T / 4.3 % 1) * 5; if (q < 1) { const x = rnd(n + 3) * W * .8 + q * 520, y = rnd(n + 8) * H * .4 + q * 210; for (let j = 0; j < 5; j++) line(x - j * 46, y - j * 18.6, x - (j + 1) * 46, y - (j + 1) * 18.6, 5 - j, '#fff0d2', a * (1 - q) * (1 - j * .19), j); }
}
// Galaksi spiral dari titik pensil, digambar sekali lalu diputar
let galSprite;
function galaxy(x, y, R, rot, a = 1, tilt = .5) {
  if (a <= 0) return; if (!galSprite) {
    galSprite = document.createElement('canvas'); galSprite.width = galSprite.height = 1400; const q = galSprite.getContext('2d'); q.translate(700, 700);
    const d = q.createRadialGradient(0, 0, 0, 0, 0, 420); d.addColorStop(0, '#ffe9b8'); d.addColorStop(.12, '#ffb870bb'); d.addColorStop(.4, '#b0508a55'); d.addColorStop(1, '#4a3fae00'); q.fillStyle = d; q.fillRect(-700, -700, 1400, 1400);
    const col = ['#fff0d2', '#ffc56b', '#ff9a86', '#a9b4ff', '#c79bff'];
    for (let i = 0; i < 5200; i++) { const u = rnd(i) ** .7, arm = i % 3, th = u * 7.2 + arm * TAU / 3 + (rnd(i + 9) - .5) * (.35 + .8 * rnd(i + 4)), r = 30 + u * 640 + (rnd(i + 5) - .5) * 40; q.globalAlpha = (1 - u * .75) * (.35 + .65 * rnd(i + 6)); q.fillStyle = col[Math.floor(rnd(i + 7) * (u < .3 ? 3 : 5))]; q.beginPath(); q.arc(Math.cos(th) * r, Math.sin(th) * r, .8 + rnd(i + 8) ** 3 * 4, 0, TAU); q.fill(); }
    q.lineCap = 'round'; for (let i = 0; i < 260; i++) { const u = .1 + rnd(i + 40) * .85, th = u * 7.2 + (i % 3) * TAU / 3 + (rnd(i + 3) - .5) * .5, r = 30 + u * 640; q.globalAlpha = .3 * (1 - u * .6); q.strokeStyle = col[i % 5]; q.lineWidth = 2.4; q.beginPath(); for (let j = 0; j < 9; j++) { const e = th + j * .028, w = r + j * 2.6; q.lineTo(Math.cos(e) * w, Math.sin(e) * w); } q.stroke(); }
  }
  g.save(); g.translate(x, y); g.rotate(-.16); g.scale(1, tilt); g.rotate(rot); g.globalCompositeOperation = 'lighter'; g.globalAlpha = cl(a); g.drawImage(galSprite, -R, -R, R * 2, R * 2); g.restore();
}
// Bulan kecil tempat benda berpijak
function moon(x, y, rx, ry, c) {
  const p = oval(x, y, rx, ry, 0, TAU, 60); flat(p, c); hatch(oval(x + rx * .3, y + ry * .35, rx * .7, ry * .7), .7, 15, 2.4, '#120c2c', .5, 6);
  for (const [a, b, r] of [[-.5, -.1, .13], [.05, .35, .17], [.5, -.25, .1], [-.2, -.55, .08]]) ink(oval(x + rx * a, y + ry * b, rx * r, ry * r * 1.1, 0, TAU, 20), { w: 4, c: '#120c2c', a: .7, seed: a * 9 });
  ink(p, { w: 6, c: '#e9dcff', a: .8, seed: 3 });
}

/* 1. Hujan tinta dan gelas kertas */
const cupPos = () => ({ x: W / 2, y: H * (land() ? .63 : .68) });
function sRain(t, T) {
  space(C.paper, 1, T); const tip = eio(st(T, slotAt(1) - .4, slotAt(1) + 2)), { x, y } = cupPos();
  wash(W * .2, H * .25, 520, '#3d3a9a', 4, .6); wash(W * .82, H * .3, 560, '#6a2f86', 7, .5); wash(x, y + 330, 560, '#7a3f7e', 3, .6, 0, .3);
  // hujan: tiap tetes jatuh memutar tanpa akhir
  const rain = 1 - .85 * tip;
  for (let i = 0; i < 90; i++) {
    const near = i % 3 === 0, v = near ? 1300 : 850, p = (rnd(i) * 2000 + T * v) % (H + 400) - 200, cx = near && i % 2 ? x + (rnd(i + 4) - .5) * 300 : rnd(i + 8) * W, l = near ? 90 : 46;
    if (Math.abs(cx - x) < 190 && p > y - 10) continue;
    line(cx, p - l, cx - 3, p, near ? 4 : 2.2, i % 7 ? C.blue : C.gold, rain * (near ? .8 : .4), i * 7);
    if (near) star(cx - 3, p, 7, i % 7 ? C.cream : C.gold, rain * .9);
  }
  for (let i = 0; i < 12; i++) { const q = (T * 1.4 + rnd(i)) % 1, cx = rnd(i * 3 + Math.floor(T * 1.4 + rnd(i))) * W, cy = H * .94 + rnd(i) * 40; ink(oval(cx, cy, 50 * q, 12 * q, 0, TAU, 18), { w: 3, c: C.blue, a: (1 - q) * .5 * rain }); }
  if (tip > 0) snakes(T - slotAt(1), x, y);
  g.save(); g.translate(x - tip * (W * .5 - 120), y + tip * H * .2); g.rotate(tip * 1.25); g.scale(1 + t * .004, 1 + t * .004); cup(t, 1 - tip); g.restore();
}
function cup(t, amount) {
  const rx = 185, ry = 38, bx = 128, h = 330, wob = Math.sin(t * 9) * 2;
  const body = [...oval(0, 0, rx, ry, Math.PI, 0, 20), ...oval(0, h, bx, ry * .7, 0, Math.PI, 20)];
  glow(0, 0, 420, '#7f8cff', .4 + .1 * Math.sin(t * 2)); flat(oval(0, 0, rx, ry), '#8a6a6a'); const lv = lerp(30, 6, cl(t / 12)) + (1 - amount) * 20;
  const li = oval(0, lv, rx - lv * .3, ry * .86); pour(li, '#1b1660', .95, 2, 0); g.save(); trace(li, true); g.clip(); galaxy(0, lv, 190, t * .5, .95, .24); g.restore();
  for (let i = 0; i < 3; i++) { const q = (t * 1.1 + i / 3) % 1; ink(oval((rnd(i + 2) - .5) * 160, lv, 70 * q, 13 * q, 0, TAU, 16), { w: 3, c: C.cream, a: (1 - q) * amount }); }
  const front = [...oval(0, 0, rx, ry, Math.PI, 0, 24).map(([a, b]) => [a, Math.abs(b)]), ...oval(0, h, bx, ry * .7, 0, Math.PI, 20)];
  flat(front, '#efdcbc');
  g.save(); trace(front, true); g.clip();
  for (const [a, b, c] of [[88, 120, C.coral], [134, 146, C.coral]]) flat([...oval(0, a, rx, ry, Math.PI, 0, 20).map(([p, q]) => [p, a + Math.abs(q - a)]), ...oval(0, b, rx, ry, 0, Math.PI, 20)], c, .92);
  hatch([[60, 0], [190, 0], [190, h + 40], [40, h + 40]], 1.05, 15, 2.4, C.ink, .4, 3); g.restore();
  heart(0, 235, 34, C.coral);
  ink(oval(0, 0, rx, ry, 0, TAU, 44), { w: 8, c: C.ink, seed: 3 }); ink([[-rx, 4], [-(rx + bx) / 2 + wob * .4, h / 2], [-bx, h]], { w: 9, c: C.ink, seed: 4 }); ink([[rx, 4], [(rx + bx) / 2, h / 2], [bx, h]], { w: 9, c: C.ink, seed: 5 }); ink(oval(0, h, bx, ry * .7, 0, Math.PI, 24), { w: 9, c: C.ink, seed: 6 });
}
function heart(x, y, s, c) { ink(move(curve([[0, .9], [-1, 0], [-.55, -.75], [0, -.25], [.55, -.75], [1, 0], [0, .9]], false, 6), x, y, s), { w: 6, c }); }
const snakeY = (row, x, t) => H * (land() ? [.3, .66][row % 2] : [.15, .31, .47, .63][row]) + Math.sin(x / (land() ? 250 : 190) - t * 1.5 + row * 1.7) * (land() ? 82 : 70);
function snakes(t, cx, cy) {
  for (let k = 0; k < 11; k++) {
    const p = eo(st(t, .5 + k * .12, 3.4 + k * .2)), pts = [], row = k % (land() ? 2 : 4), off = (k - 5) * (land() ? 34 : 16);
    for (let i = 0; i <= 90; i++) { const u = i / 90, x = lerp(-80, W + 160, u), y = lerp(cy + H * .2, snakeY(row, x, t) + off + Math.sin(u * 9 + k + t) * 22, eo(cl(u * 3))); pts.push([x, y]); }
    ink(pts, { w: 3 + (k % 4) * 2.5, c: k % 5 === 2 ? C.coral : C.blue, a: k % 5 === 2 ? .7 : .5, prog: p, seed: k });
    if (p > 0 && p < 1) { const e = pts[Math.floor(p * 90)]; glow(e[0], e[1], 60, C.gold, .8); dot(e[0], e[1], 8, C.cream); }
  }
}

/* 2. Kepala menjadi kolam, lalu ombak */
const HEAD = curve([[-.62, 1.25], [-.3, 1.02], [-.27, .74], [-.42, .52], [-.51, .22], [-.46, -.08], [-.28, -.32], [0, -.42], [.26, -.35], [.41, -.15], [.43, .05], [.42, .15], [.47, .25], [.57, .39], [.47, .44], [.46, .49], [.51, .54], [.455, .575], [.49, .63], [.43, .68], [.45, .78], [.35, .85], [.16, .82], [.1, .95], [.2, 1.08], [.62, 1.25]], false, 5);
const SEA = { d: '#0b0d33', m: '#283585', l: '#4b4fae', g: '#ffc05a', bg: '#321a4e' };
const waveY = (x, t, k) => Math.sin(x / (240 + k * 40) + t * (.7 + k * .12) + k * 2) * (34 + k * 6) + Math.sin(x / 97 - t * 1.1 + k) * 9;
function band(y, t, k, c, a) { const p = []; for (let x = -40; x <= W + 40; x += 34) p.push([x, y + waveY(x, t, k)]); pour([...p, [W + 60, H + 60], [-60, H + 60]], c, a, k, 0); ink(p, { w: 5, c: '#c3cbff', a: .8, seed: k }); return p; }
function sWave(t, T) {
  space(SEA.bg, 2, T); const L4 = slotAt(3), hug = eio(st(T, L4 - .5, L4 + 2.4)), m = eio(st(t, 1.8, 4.4)), sink = hug * H * .5;
  wash(W * .8, H * .2, 520, '#b0436f', 5, .55); wash(W * .18, H * .3, 480, '#4a45a8', 8, .6);
  const s = H * (land() ? .44 : .32), hx = W / 2, hy = H - s * 1.0;
  if (m > .3) { band(H * .66 + (1 - m) * 500 + sink, t, 0, SEA.l, .8); band(H * .75 + (1 - m) * 420 + sink, t, 1, SEA.m, .85); }
  const n = HEAD.length, P = HEAD.map(([a, b], i) => { const u = i / (n - 1), px = lerp(-60, W + 60, u), py = H * .84 + sink + waveY(px, t, 2); return [lerp(hx + a * s, px, m), lerp(hy + b * s, py, m)]; });
  const draw = eo(st(t, 0, 1.6)); flat([...P, [W * lerp(.6, 1.1, m), H + 60], [W * lerp(.4, -.1, m), H + 60]], SEA.d, draw * .96); ink(P, { w: 7, c: '#ffe3ae', prog: draw });
  if (m < .5) { g.save(); trace([...P, [W * .6, H + 60], [W * .4, H + 60]], true); g.clip(); const v = (1 - m * 2) * draw; galaxy(hx, hy + s * .1, s * .62, t * .3, v * .75, .6); for (let i = 0; i < 40; i++) star(hx + (rnd(i) - .5) * s, hy + (rnd(i + 50) - .3) * s * 1.3, 3 + rnd(i + 9) * 7, i % 3 ? C.chalk : C.gold, v * Math.abs(Math.sin(T * 2 + i))); g.restore(); }
  if (m < .2) { // kolam kecil di dalam kepala
    const q = cl(1 - m * 5) * st(t, .6, 1.6), pool = oval(hx - s * .02, hy + s * .06, s * .3, s * .13); pour(pool, SEA.l, q * .55, 3); for (let i = 0; i < 3; i++) { const r = (t * .7 + i / 3) % 1; ink(oval(hx - s * .02, hy + s * .06, s * .28 * r, s * .11 * r, 0, TAU, 22), { w: 3, c: C.chalk, a: q * (1 - r) }); }
  }
  if (m > .6) { for (let i = 0; i < 26; i++) { const x = (rnd(i) * W + t * 20) % W, y = H * (.8 + rnd(i + 3) * .2) + sink + waveY(x, t, 2); line(x, y, x + 60 + rnd(i) * 70, y - 5, 4, i % 3 ? SEA.l : SEA.g, (m - .6) * 1.6, i * 6); }
    // perahu kertas kecil: kegembiraan yang mengapung
    const bx = W * .5 + Math.sin(t * .35) * W * .3, by = H * .75 + sink + waveY(bx, t, 1), r = Math.cos(bx / 280 + t * .8) * .14; g.save(); g.globalAlpha = 1; g.translate(bx, by); g.rotate(r); const a = [[-80, -28], [80, -28], [46, 22], [-46, 22]], b = [[-36, -28], [0, -96], [36, -28]]; flat(a, C.cream); flat(b, C.cream); hatch(b, 1, 11, 2, SEA.d, .5); ink([...a, a[0]], { w: 6, c: SEA.d, taper: false }); ink([...b, b[0]], { w: 6, c: SEA.d, taper: false }); g.restore(); }
  if (hug > 0) { // bayangan memeluk tepi bingkai
    const br = 1 + Math.sin(t * 1.6) * .015;
    for (let k = 0; k < 3; k++) {
      const q = lerp(1.7, 1.0 - k * -.09, hug) * br; g.beginPath(); g.rect(-20, -20, W + 40, H + 40);
      for (let i = 0; i <= 80; i++) { const a = -i / 80 * TAU, r = 1 + .06 * noise(i * .35 % 28, k + 2 + BOIL % 2 * 9) + .05 * Math.sin(a * 3 + t + k), x = W / 2 + Math.sign(Math.cos(a)) * Math.abs(Math.cos(a)) ** .75 * W * .45 * q * r, y = H / 2 + Math.sign(Math.sin(a)) * Math.abs(Math.sin(a)) ** .75 * H * .42 * q * r; i ? g.lineTo(x, y) : g.moveTo(x, y); }
      g.closePath(); g.globalAlpha = [.92, .45, .3][k]; g.fillStyle = SEA.d; g.fill('evenodd'); g.globalAlpha = 1;
    }
  }
}

/* 3. Mandala dengan poros yang diam */
function motif(kind, s, c, w, id) {
  const j = q => (rnd(BOIL * 3 + id * 5 + q) - .5) * s * .07; g.strokeStyle = c; g.lineWidth = w; g.lineCap = g.lineJoin = 'round'; g.beginPath();
  if (kind === 'petal') { g.moveTo(j(1), s * .6); g.quadraticCurveTo(-s * .55 + j(2), 0, j(3), -s * .7); g.quadraticCurveTo(s * .55 + j(4), 0, j(1), s * .6); g.moveTo(0, s * .3); g.lineTo(j(5), -s * .25); }
  if (kind === 'dot') g.arc(j(1), j(2), s * .16, 0, TAU);
  if (kind === 'loop') { g.moveTo(-s * .6, s * .3); g.bezierCurveTo(-s * .1 + j(1), s * .3, s * .35, -s * .5, j(2), -s * .5); g.bezierCurveTo(-s * .35, -s * .5, s * .1 + j(3), s * .3, s * .6, s * .3); }
  if (kind === 'tri') { g.moveTo(-s * .45, s * .4); g.lineTo(j(1), -s * .5); g.lineTo(s * .45, s * .4 + j(2)); g.closePath(); g.moveTo(-s * .2, s * .24); g.lineTo(j(3), -s * .15); g.lineTo(s * .2, s * .24); }
  if (kind === 'leaf') { g.moveTo(0, s * .7); g.lineTo(j(1), -s * .7); for (const q of [-.35, 0, .35]) { g.moveTo(0, s * q); g.lineTo(-s * .35, s * (q - .25)); g.moveTo(0, s * q); g.lineTo(s * .35, s * (q - .25)); } }
  if (kind === 'spiral') for (let i = 0; i < 20; i++) { const a = i * .62, r = s * .5 * i / 20; g.lineTo(Math.cos(a) * r + j(i) * .3, Math.sin(a) * r); }
  if (kind === 'letter') { g.rect(-s * .5, -s * .33, s, s * .66); g.moveTo(-s * .5, -s * .33); g.lineTo(j(1), s * .08); g.lineTo(s * .5, -s * .33); }
  g.stroke();
}
function mandala(x, y, t, col, kinds, a = 1, grow = 1, r0 = 215) {
  const big = Math.hypot(W, H) / 2;
  for (let k = 0, r = r0; r < big; k++) {
    const q = eo(st(t, k * .45, k * .45 + 1.8)), s = 46 + k * 11, n = Math.round(TAU * r / (s * 1.35)), dir = k % 2 ? 1 : -1, rot = dir * t * (.13 - k * .008) + (1 - q) * dir * 2;
    if (q > 0) { for (let i = 0; i < n; i++) { const b = i / n * TAU + rot, R = r * lerp(.4, 1, q), px = x + Math.cos(b) * R, py = y + Math.sin(b) * R; if (px < -s || px > W + s || py < -s || py > H + s) continue; g.save(); g.translate(px, py); g.rotate(b + Math.PI / 2); g.globalAlpha = a * q; motif(kinds[k % kinds.length], s, col[k % col.length], 3.4, i + k * 40); g.restore(); }
      ink(oval(x, y, r + s * .74, r + s * .74, rot, rot + TAU * q, 90), { w: 3.5, c: col[(k + 1) % col.length], a: a * .8, seed: k }); }
    r += s * 1.62;
  }
  g.globalAlpha = 1;
}
function house(x, y, s, o, lit = 1, t = 0) {
  const P = p => move(p, x, y, s), I = (p, w = 11) => ink(P(p), { w: w * s, c: o.ink, still: true, taper: false, j: .8 });
  flat(P([[-88, 100], [-88, -10], [0, -96], [88, -10], [88, 100]]), o.wall); hatch(P([[30, 100], [30, -40], [88, -10], [88, 100]]), 1.1, 11 * s, 2 * s, o.ink, .45, 2);
  flat(P([[-112, 2], [0, -112], [112, 2], [88, 4], [0, -80], [-88, 4]]), o.roof);
  I([[-88, 0], [-88, 100], [88, 100], [88, 0]]); I([[-118, 8], [0, -112], [118, 8]], 14); I([[46, -70], [46, -118], [72, -118], [72, -44]], 9);
  flat(P([[-22, 100], [-22, 34], [22, 34], [22, 100]]), o.roof); I([[-22, 100], [-22, 34], [22, 34], [22, 100]], 8); flat(P(oval(0, -28, 20, 20)), o.lit, lit); I(oval(0, -28, 20, 20, 0, TAU, 18), 7); I([[0, -48], [0, -8]], 5); I([[-20, -28], [20, -28]], 5);
  I([[-150, 104], [-60, 101], [70, 103], [150, 101]], 12);
  const sm = Array.from({ length: 26 }, (_, i) => [59 + Math.sin(i * .5 - t * 2) * i * .7, -126 - i * 3.2]); ink(P(sm), { w: 5 * s, c: o.ink, a: .8 });
}
function anchor(x, y, s, o) {
  const I = (p, w = 17) => ink(move(p, x, y, s), { w: w * s, c: o.ink, still: true, j: .8 });
  I(oval(0, -98, 22, 22, 0, TAU, 24), 12); I([[0, -76], [1, 0], [0, 108]], 19); I([[-56, -46], [0, -49], [56, -46]], 16);
  I(curve([[-104, 24], [-86, 80], [-38, 108], [0, 114], [38, 108], [86, 80], [104, 24]]), 19); I([[-128, 52], [-104, 16], [-76, 48]], 14); I([[128, 52], [104, 16], [76, 48]], 14);
  I(curve([[22, -98], [70, -110], [80, -60], [34, -30], [-34, -10], [-40, 24], [10, 40], [44, 62]]), 7);
}
const PAL1 = { bg: '#220d2c', line: ['#e39a6b', '#f3cd8e', '#b9607a'], ink: '#ffe9c4', wall: '#8c2f45', roof: '#f3a81f', lit: '#ffd65a', txt: '#fff0cf', em: '#ffd257' };
const PAL2 = { bg: '#071f2b', line: ['#5fa8ac', '#e0a878', '#7fc4bd'], ink: '#fff0cf', txt: '#fff0cf', em: '#ffb45e' };
function sMantra1(t, T) {
  space(PAL1.bg, 3, T); wash(W * .15, H * .8, 640, '#5a1f5c', 2, .6); wash(W * .87, H * .15, 600, '#7a2a48', 6, .6);
  const quiet = lerp(1, .5, st(T, slotAt(5) - 1, slotAt(5) + 1));
  mandala(W / 2, H / 2, t, PAL1.line, ['petal', 'dot', 'loop', 'tri', 'leaf', 'spiral'], quiet * .85); wash(W / 2, H / 2, 205, PAL1.bg, 9, 1); glow(W / 2, H / 2, 330, '#ff9a5a', .38);
  moon(W / 2, H / 2 + 122, 168, 62, '#6a3f6e');
  house(W / 2, H / 2 + 6, 1.12, PAL1, .4 + .6 * st(T, slotAt(6), slotAt(6) + 1.5), t);
}
function sMantra2(t, T) {
  space(PAL2.bg, 5, T); wash(W * .85, H * .8, 640, '#14525e', 2, .7); wash(W * .1, H * .2, 600, '#243f7a', 6, .6);
  const quiet = lerp(1, .5, st(T, slotAt(14) - 1, slotAt(14) + 1));
  mandala(W / 2, H / 2, t, PAL2.line, ['letter', 'spiral', 'loop', 'dot', 'petal', 'leaf'], quiet * .85); wash(W / 2, H / 2, 205, PAL2.bg, 9, 1); glow(W / 2, H / 2, 330, '#5fd0d0', .3);
  anchor(W / 2, H / 2, 1.22, PAL2);
}

/* 4. Cahaya pecah menjadi mata */
function eye(x, y, s, open, look, c) {
  const o = Math.max(.04, open), up = oval(0, 0, s, s * .62 * o, Math.PI, TAU, 14), dn = oval(0, 0, s, s * .5 * o, 0, Math.PI, 14);
  flat(move([...up, ...dn], x, y), c.w, .95 * cl(open * 2)); if (open > .2) { g.save(); trace(move([...up, ...dn], x, y), true); g.clip(); dot(x + look[0] * s * .3, y + look[1] * s * .2, s * .36, c.i); dot(x + look[0] * s * .3 - s * .1, y + look[1] * s * .2 - s * .12, s * .1, c.w); g.restore(); }
  ink(move(up, x, y), { w: s * .13, c: c.l, seed: x }); ink(move(dn, x, y), { w: s * .09, c: c.l, seed: y });
  for (let i = 0; i < 5; i++) { const a = Math.PI * (1.2 + i * .15); line(x + Math.cos(a) * s * 1.02, y + Math.sin(a) * s * .66 * Math.max(.3, o), x + Math.cos(a) * s * 1.32, y + Math.sin(a) * s * (.4 + .6 * o), s * .07, c.l, .9, i + x); }
}
function star(x, y, s, c, a) { line(x - s, y, x + s, y, 2.6, c, a, x); line(x, y - s * 1.3, x, y + s * 1.3, 2.6, c, a, y); if (s > 9) { line(x - s * .5, y - s * .5, x + s * .5, y + s * .5, 2, c, a * .8, x + 1); line(x + s * .5, y - s * .5, x - s * .5, y + s * .5, 2, c, a * .8, y + 1); } }
let eyeCache = {};
function eyeSpots() {
  const key = W + 'x' + H; if (eyeCache.key === key) return eyeCache.v; const v = [];
  for (let i = 0; i < 900 && v.length < 34; i++) { const x = rnd(i * 1.3) * W, y = rnd(i * 2.7 + 5) * H, s = 26 + rnd(i * 3.1) * 40; if (x < s * 1.3 || x > W - s * 1.3 || y < s || y > H - s) continue; const inBox = land() ? Math.abs(x - W / 2) < W * .37 + s && Math.abs(y - H / 2) < H * .29 + s : Math.abs(y - H / 2) < H * .25 + s; if (inBox || v.some(e => Math.hypot(e.x - x, e.y - y) < (e.s + s) * 1.45)) continue; v.push({ x, y, s, i }); }
  eyeCache = { key, v }; return v;
}
function sLight(t, T) {
  space(C.night, 4, T); const on = T - slotAt(8), z = ei(st(on, -.3, 6)) * .8; wash(W * .3, H * .25, 600, '#4a2f6e', 3, .7); wash(W * .75, H * .75, 620, '#6b2f5c', 5, .5); galaxy(W / 2, H / 2, 900 * (1 + z), T * .06, .55, .55);
  const zoom = (x, y, k = 1) => [W / 2 + (x - W / 2) * (1 + z * k), H / 2 + (y - H / 2) * (1 + z * k)];
  for (let i = 0; i < 110; i++) { const [x, y] = zoom(rnd(i) * W, rnd(i + 200) * H, 1.4); star(x, y, 4 + rnd(i + 5) * 10, i % 4 ? C.chalk : C.gold, .2 + .75 * Math.abs(Math.sin(T * (1 + rnd(i) * 2) + i))); }
  // kepingan cahaya berarsir, meledak dari pusat lalu menari
  const b = eo(st(t, .2, 2.4)); for (let i = 0; i < 26; i++) {
    const a = i / 26 * TAU + rnd(i) * .3, d = b * (land() ? 1 : .8) * (rnd(i + 9) * .25 + .38), [x, y] = zoom(W / 2 + Math.cos(a) * d * W * 1.05, H / 2 + Math.sin(a) * d * H * 1.05), s = 28 + rnd(i + 3) * 46; if (!land() && Math.abs(y - H / 2) < H * .25) continue; const r = t * (rnd(i) - .5) * 1.4 + i;
    const p = move([[-1.1, rnd(i) * .5], [-.5 + rnd(i + 2), -1.2], [.9, -.4 + rnd(i + 4) * .5], [.1 + rnd(i + 6) * .3, .55]], x, y, s, r); flat(p, i % 3 ? C.gold : '#f0705a', .3); hatch(p, r + .6, 9, 2.4, i % 3 ? C.gold : '#ff9c7c', .95, i); ink([...p, p[0]], { w: 4, c: C.chalk, taper: false, seed: i });
  }
  eyeSpots().forEach((e, k) => { const [x, y] = zoom(e.x, e.y), o = eo(st(t, 1 + k * .09, 1.5 + k * .09)), bl = Math.abs(((T * .33 + rnd(e.i)) % 1) - .5) < .025 ? .05 : 1, a = T * .8 + e.i; if (o > 0) eye(x + Math.sin(T * 1.7 + k) * 5, y + Math.cos(T * 2.1 + k) * 5, e.s * (1 + z * .6), o * bl, [Math.cos(a), Math.sin(a)], { w: C.chalk, i: C.night, l: k % 4 ? C.chalk : C.gold }); });
}

/* 5. Angin dan kotak pos */
const WD = { bg: '#16173f', ink: '#1a1238', red: '#d2402f', env: '#fbe9c6', wind: '#8f9be8' };
const mail = () => land() ? { x: W * .17, y: H * .6, s: 1.15 } : { x: W * .3, y: H * .78, s: 1.05 };
function envelope(x, y, s, r, seed, a = 1) { g.save(); g.translate(x, y); g.rotate(r); const p = [[-s, -s * .62], [s, -s * .62], [s, s * .62], [-s, s * .62]]; flat(p, WD.env, a); if (s > 30) hatch([[s * .2, s * .62], [s, -s * .3], [s, s * .62]], .8, s * .17, 2, WD.ink, .35 * a, seed); ink([...p, p[0]], { w: Math.max(3, s * .08), c: WD.ink, a, taper: false, seed }); ink([[-s, -s * .62], [0, s * .1], [s, -s * .62]], { w: Math.max(3, s * .07), c: WD.ink, a, seed: seed + 1 }); dot(0, s * .1, s * .13, WD.red, a); g.restore(); }
function windline(y, t, k, a) { const u = (t * .22 + rnd(k)) % 1.5 - .25, p = []; for (let i = 0; i <= 40; i++) { const x = (u - .35 + i / 40 * .4) * W * 1.1; p.push([x, y + Math.sin(x / 230 + k) * 46 + Math.sin(x / 90 + t) * 8]); } const e = p[40]; if (k % 3 === 0) for (let i = 1; i < 16; i++) { const q = i * .42, r = 44 * (1 - i / 17); p.push([e[0] + Math.sin(q) * r, e[1] - 44 + Math.cos(q) * r + 0]); } ink(p, { w: 5, c: WD.wind, a, seed: k }); for (let i = 4; i < 38; i += 3) line(p[i][0] - 9, p[i][1] - 13, p[i][0] + 9, p[i][1] + 13, 2.4, WD.wind, a * .7, i + k * 40); }
function sWind(t, T) {
  space(WD.bg, 6, T); const fl = T - slotAt(12); wash(W * .75, H * .2, 600, '#3b3a92', 4, .7); wash(W * .3, H * .15, 480, '#7a2f70', 6, .5); wash(W * .6, H * 1.0, 760, '#4a2a6a', 2, .6, 0, .35);
  for (let k = 0; k < 11; k++) windline(H * (.08 + k * .085), t, k, .55);
  const m = mail(), dn = ei(st(fl, -.4, .9)) * H * .75, y = m.y + dn, shake = T > slotAt(10) ? Math.sin(T * 22) * .012 : 0;
  const P = p => move(p, m.x, y, m.s, shake), I = (p, w = 10, c = WD.ink) => ink(P(p), { w, c, taper: false });
  moon(m.x + 60, y + 520, 620, 210, '#4d4a86');
  // tiang
  flat(P([[-22, 150], [22, 150], [26, 640], [-26, 640]]), '#7a4a3c'); hatch(P([[0, 150], [22, 150], [26, 640], [0, 640]]), .7, 13, 2.4, WD.ink, .6); I([[-22, 150], [-26, 640]], 8); I([[22, 150], [26, 640]], 8);
  const body = [[-140, 150], [-140, -40], ...oval(0, -40, 140, 130, Math.PI, TAU, 22), [140, 150]]; flat(P(body), WD.red); g.save(); trace(P(body), true); g.clip(); hatch(P([[50, -180], [150, -180], [150, 160], [20, 160]]), 1.1, 14, 2.6, WD.ink, .5, 4, true); g.restore(); I([...body, body[0]], 12);
  I([[-158, 152], [158, 152]], 14); const slot = [[-86, -52], [86, -52], [86, -14], [-86, -14]]; flat(P(slot), WD.ink); I([...slot, slot[0]], 7); const lb = [[-58, 40], [58, 40], [58, 108], [-58, 108]]; flat(P(lb), WD.env); I([...lb, lb[0]], 6); I([[-36, 62], [36, 60]], 5); I([[-36, 84], [14, 86]], 5);
  // amplop dimuntahkan lubang kotak pos, lalu tersesat dibawa angin
  const rate = T > slotAt(10) ? 5 : 2.2, N = 60; for (let i = 0; i < N; i++) { const born = i < 12 ? i / 2.2 : slotAt(10) - slotAt(9) + (i - 12) / 5, a = t - born; if (a < 0 || a > 9) continue; const v = 1 + rnd(i) * .9, x = m.x + 250 * v * a + 30 * a * a, yy = y - 34 * m.s - Math.sin(Math.min(a, 1.4) * 1.5) * (170 + rnd(i + 3) * 420) + Math.sin(a * 2.2 + i) * 60 + a * 34; if (a > .3 && (x < W * .34 || yy > H * .8)) { const L = 70 + rnd(i) * 90; line(x - L, yy + 14, x - 24, yy + 3, 4, C.gold, .55, i); line(x - L * .7, yy - 10, x - 24, yy - 3, 2.5, C.chalk, .5, i + 80); } envelope(x, yy, (18 + rnd(i + 7) * 26) * eo(st(a, 0, .5)), Math.sin(a * 2 + i) * 1.1 + a * (rnd(i) - .3) * 1.6, i, x > W * .34 && yy < H * .8 ? .3 : 1); }
}

/* 6. Tawa sebagai cincin tinta */
const LG = { bg: '#250b30', ink: '#1d0a24', a: '#ff6f52', b: '#54b8c4', c: '#ffb54d' };
const earPos = () => land() ? { x: W * .82, y: H * .5, s: 330 } : { x: W * .52, y: H * .74, s: 330 };
function sLaugh(t, T) {
  space(LG.bg, 7, T); const e = eio(st(T, slotAt(17) - .5, slotAt(17) + 1.2)), E = earPos(), src = [[0, H * .2], [W, H * .85], [W * .12, H * 1.02], [W * .92, -10]];
  wash(W * .1, H * .85, 600, '#6a1f56', 3, .6); wash(W * .9, H * .15, 600, '#38308a', 5, .6);
  src.forEach(([x, y], k) => { for (let i = 0; i < 7; i++) { const q = ((t * .2 + i / 7) % 1), R = q * 760 + 20, pts = []; if (t < q * 5 - .2) continue; const cx = lerp(x, x, e); for (let j = 0; j <= 110; j++) { const a = j / 110 * TAU; pts.push([cx + Math.cos(a) * (R + Math.sin(a * 22 + t * 8) * 9 * (1 - q)), y + Math.sin(a) * (R + Math.sin(a * 22 + t * 8) * 9 * (1 - q))]); } ink(pts, { w: 4 + 9 * (1 - q), c: [LG.a, LG.b, LG.c, LG.a][k], a: (1 - q) * .62 * (1 - e * .7), seed: i + k * 9, taper: false }); } });
  if (e > 0) { // telinga terbuka, gelombang menyempit ke dalamnya
    const s = E.s * (land() ? 1.1 : 1), y = E.y + (1 - e) * H * .4; for (let i = 0; i < 8; i++) { const q = 1 - ((t * .3 + i / 8) % 1), R = 60 + q * 640; ink(oval(E.x - 40, y, R, R, Math.PI * .62, Math.PI * 1.38, 50), { w: 5 + 5 * (1 - q), c: i % 2 ? LG.a : LG.b, a: e * (1 - q) * .9, seed: i }); }
    const o = move(curve([[-.12, .98], [-.3, .8], [-.36, .5], [-.44, .1], [-.42, -.4], [-.2, -.82], [.18, -.96], [.52, -.74], [.62, -.3], [.52, .12], [.3, .42], [.2, .74], [.06, .98], [-.12, .98]]), E.x, y, s); glow(E.x, y, 620, '#ff8a6a', .4 * e); flat(o, '#e08e74', e); wash(E.x + 30, y - 40, s * .6, '#d9694c', 7, .5 * e); hatch(o, .9, 15, 2.4, LG.ink, .28 * e, 3); ink(o, { w: 13, c: LG.ink, prog: e });
    ink(move(curve([[-.28, .02], [-.3, -.4], [-.1, -.7], [.18, -.78], [.4, -.58], [.44, -.24], [.34, .06], [.16, .32]]), E.x, y, s), { w: 9, c: LG.ink, prog: e }); const hole = move(curve([[-.26, .16], [-.1, -.06], [.1, -.3], [.24, -.18], [.18, .1], [.02, .3], [-.14, .4]], true), E.x, y, s); flat(hole, LG.ink, e);
  }
}

/* 7. Matahari mengitari sosok, lalu larut */
const SN = { bg: '#170a1e', ink: '#1a0716', sun: '#ffe7a0', hot: '#ff7a3d', txt: '#fff0cf' };
const PERSON = curve([[-.06, -1.02], [-.14, -.97], [-.175, -.87], [-.14, -.77], [-.07, -.71], [-.17, -.64], [-.27, -.55], [-.31, -.3], [-.34, 0], [-.3, .06], [-.26, .02], [-.3, .4], [-.33, .56], [-.18, .6], [-.17, .96], [-.24, 1.02], [-.05, 1.02], [-.03, .62], [.03, .62], [.05, 1.02], [.24, 1.02], [.17, .96], [.18, .6], [.33, .56], [.3, .4], [.26, .02], [.3, .06], [.34, 0], [.31, -.3], [.27, -.55], [.17, -.64], [.07, -.71], [.14, -.77], [.175, -.87], [.14, -.97], [.06, -1.02]], true, 5);
function sun(x, y, r, t, k, a = 1) {
  if (a <= 0) return; glow(x, y, r * 4.2, '#ff9a3d', .5 * a); wash(x, y, r * 1.12, k % 3 ? SN.sun : '#ffd98a', k % 3 + 1, .9 * a, t * .2); ink(oval(x, y, r, r, t * .3 + k, t * .3 + k + TAU, 34), { w: 5, c: SN.hot, a, seed: k }); ink(oval(x, y, r * .62, r * .62, -t * .5, -t * .5 + 4.6, 20), { w: 3, c: SN.hot, a: a * .8, seed: k + 1 });
  const n = 18; for (let i = 0; i < n; i++) { const b = i / n * TAU + t * .18 * (k % 2 ? 1 : -1), pul = Math.sin(t * 2 + i * 1.7 + k) * .12; for (let j = 0; j < 6; j++) { const d = r * (1.22 + j * .15 + pul); dot(x + Math.cos(b) * d, y + Math.sin(b) * d, r * .042 * (1.3 - j * .16), i % 2 ? SN.hot : C.gold, a * (1 - j * .12)); } if (i % 2 === 0) line(x + Math.cos(b + .17) * r * 1.2, y + Math.sin(b + .17) * r * 1.2, x + Math.cos(b + .17) * r * (1.45 + pul), y + Math.sin(b + .17) * r * (1.45 + pul), 3.4, SN.hot, a, i + k * 20); }
}
function sSuns(t, T) {
  space(SN.bg, 8, T); const mid = eio(st(T, slotAt(20) - 1.2, slotAt(20) + 1.6)), melt = st(T, slotAt(21) + 2, outroAt() + 5);
  wash(W * .2, H * .9, 680, '#6a1f33', 2, .65); wash(W * .8, H * .1, 640, '#3d2468', 4, .7);
  const px = lerp(land() ? W * .785 : W / 2, W / 2, mid), py = lerp(land() ? H * .54 : H * .73, H / 2, mid), s = lerp(land() ? 250 : 220, 158, mid), n = land() ? 9 : 8;
  glow(px, py, s * 3, '#ff9f45', .6); wash(px, py, s * 1.4, '#ffbf5e', 8, .95 - melt * .5);
  const layer = (R, n, r, dir, k0, sq) => { for (let i = 0; i < n; i++) { const a = i / n * TAU + t * .09 * dir + k0; sun(px + Math.cos(a) * R, py + Math.sin(a) * R * sq, r * back(st(t, .3 + i * .28, 1.2 + i * .28)), t, i + k0 * 3, st(t, .3 + i * .28, .6 + i * .28) * lerp(1, .75, mid) * (1 - st(T, slotAt(21) - .6, slotAt(21)) * st(Math.abs(Math.sin(a) * R * sq), H * .12, H * .19))); } };
  layer(lerp(land() ? 400 : 390, land() ? W * .4 : W * .42, mid), n, lerp(52, 56, mid), 1, 0, lerp(1, land() ? .52 : 1.5, mid)); if (mid > .01) { g.save(); mandala(px, py, (t - slotAt(20) + slotAt(18)) , ['#b0603f', '#d58a4a', '#8a4a72'], ['dot', 'petal', 'dot', 'loop'], mid * .55, 1, 235); g.restore(); }
  // sosok: perlahan menjadi titik-titik lalu menyatu dengan cahaya
  const P = move(PERSON, px, py, s); flat(P, SN.ink, (1 - melt) * st(t, 0, 1)); ink([...P, P[0]], { w: 5, c: SN.ink, a: 1 - melt });
  const sc = []; for (let i = 0; i <= 14; i++) sc.push([px + s * (.1 + i * .045), py - s * .66 + Math.sin(i * .5 - t * 3) * i * s * .011]); const sb = sc.map(([a, b], i) => [a, b + s * (.1 + i * .004)]).reverse(); flat([[px - s * .13, py - s * .7], ...sc, ...sb, [px - s * .13, py - s * .58]], SN.hot, (1 - melt) * st(t, .4, 1.2));
  if (melt > 0) { for (let i = 0; i < 420; i++) { const a = PERSON[Math.floor(rnd(i) * PERSON.length)], f = rnd(i + 900) ** .5, d = Math.max(0, melt * 1.5 - rnd(i + 40) * .5); dot(px + a[0] * f * s + (rnd(i + 3) - .5) * d * 420 , py + a[1] * s * lerp(1, f, .1) - d * d * 260 * rnd(i + 6), 2 + rnd(i + 8) * 3, i % 3 ? '#ffe2a0' : SN.ink, cl(melt * 5) * (1 - cl(d)) * .9); } }
  else heart(px, py - s * .34, s * .09, SN.sun);
}

/* 8. Arang dan kertas kosong */
function sEnd(t, T) {
  space('#0b0a18', 9, T, 1 - st(t, 5, Math.max(6, G.total - outroAt() - 4))); const len = Math.max(6, G.total - outroAt() - 1), q = t / len, f = 1 - st(q, .35, .82), x = W / 2, y = H / 2; wash(x, y, 420, '#5a3350', 5, .5 * f);
  for (let i = 0; i < 40; i++) { const a = i / 40 * TAU, r = 190 + rnd(i) * 26; if (rnd(i + 7) < f) line(x + Math.cos(a) * r, y + Math.sin(a) * r, x + Math.cos(a) * (r + 60 + rnd(i + 2) * 50), y + Math.sin(a) * (r + 60 + rnd(i + 2) * 50), 5, '#f0dfbd', .55 * f, i); }
  ink(oval(x, y, 160, 160, 0, TAU, 50), { w: 8, c: '#f0dfbd', a: .6 * f }); 
  for (let i = 0; i < 520; i++) { const b = rnd(i + 60) * .5, k = cl((q - b * .6) * 2.4), a = rnd(i) * TAU, r = 165 + rnd(i + 5) * 120, X = x + Math.cos(a) * r + noise(k * 3 + i, 2) * 160 * k, Y = y + Math.sin(a) * r + k * k * H * .7; dot(X, Y, 1.4 + rnd(i + 9) * 3, '#f0dfbd', .6 * (1 - st(q, .6, .93)) * cl(t)); }
}
