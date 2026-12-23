// ink.js: mesin gambar tangan. Garis tinta bergetar, sapuan cat air, arsir, dan huruf bertekstur.
const TAU = Math.PI * 2;
const cv = document.getElementById('film');
let g = cv.getContext('2d');
let W = 1920, H = 1080, SC = 1, BOIL = 0;

const lerp = (a, b, t) => a + (b - a) * t;
const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const st = (t, a, b) => cl((t - a) / (b - a));               // kemajuan linear a..b
const eo = t => 1 - (1 - t) ** 3;
const ei = t => t * t * t;
const eio = t => t < .5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2;
const back = t => 1 + 2.3 * (t - 1) ** 3 + 1.3 * (t - 1) ** 2;
const rnd = n => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
const noise = (x, s = 0) => { const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f); return lerp(rnd(i + s * 57), rnd(i + 1 + s * 57), u) * 2 - 1; };

// Kurva halus melalui titik kontrol (Catmull-Rom)
function curve(p, closed = false, k = 8) {
  const n = p.length, out = [], at = i => closed ? p[(i + n) % n] : p[cl(i, 0, n - 1)];
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const a = at(i - 1), b = at(i), c = at(i + 1), d = at(i + 2);
    for (let j = 0; j < k; j++) {
      const t = j / k, t2 = t * t, t3 = t2 * t;
      out.push([0, 1].map(q => .5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t2 + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t3)));
    }
  }
  if (!closed) out.push(p[n - 1]);
  return out;
}
const oval = (x, y, rx, ry, a0 = 0, a1 = TAU, n = 36) => Array.from({ length: n + 1 }, (_, i) => { const a = lerp(a0, a1, i / n); return [x + Math.cos(a) * rx, y + Math.sin(a) * ry]; });
const move = (p, x, y, s = 1, r = 0, sy = s) => { const c = Math.cos(r), d = Math.sin(r); return p.map(([a, b]) => { a *= s; b *= sy; return [x + a * c - b * d, y + a * d + b * c]; }); };
function trace(p, close) { g.beginPath(); for (let i = 0; i < p.length; i++) i ? g.lineTo(p[i][0], p[i][1]) : g.moveTo(p[i][0], p[i][1]); if (close) g.closePath(); }

// Goresan pena dengan tebal-tipis tekanan. still = tidak bergetar.
function ink(p, { w = 6, c = '#000', a = 1, seed = 1, prog = 1, still = false, j = 1.7, taper = true } = {}) {
  const n = Math.max(2, Math.ceil(p.length * prog)); if (prog <= 0 || a <= 0 || p.length < 2) return;
  const b = still ? 0 : BOIL * 13, L = [], R = [], m = Math.min(n, p.length);
  for (let i = 0; i < m; i++) {
    const q = p[Math.max(0, i - 1)], r = p[Math.min(p.length - 1, i + 1)];
    let dx = r[0] - q[0], dy = r[1] - q[1]; const d = Math.hypot(dx, dy) || 1; dx /= d; dy /= d;
    const u = i / (m - 1 || 1), t = taper ? Math.min(1, .25 + 3.4 * Math.min(u, 1 - u)) : 1;
    const h = w * .5 * t * (1 + .32 * noise(i * .31, seed + b)), o = noise(i * .23, seed + b + 5) * j;
    L.push([p[i][0] - dy * (h + o), p[i][1] + dx * (h + o)]); R.push([p[i][0] + dy * (h - o), p[i][1] - dx * (h - o)]);
  }
  trace(L.concat(R.reverse()), true); g.globalAlpha = a; g.fillStyle = c; g.fill(); g.globalAlpha = 1;
}
// Garis pensil ringan, murah untuk ratusan goresan
function line(x0, y0, x1, y1, w, c, a = 1, s = 1) {
  const b = BOIL * 7 + s, q = 1.6; g.globalAlpha = a; g.strokeStyle = c; g.lineWidth = w; g.lineCap = 'round';
  g.beginPath(); g.moveTo(x0 + (rnd(b) - .5) * q * 2, y0 + (rnd(b + 1) - .5) * q * 2);
  g.quadraticCurveTo((x0 + x1) / 2 + (rnd(b + 2) - .5) * q * 4, (y0 + y1) / 2 + (rnd(b + 3) - .5) * q * 4, x1 + (rnd(b + 4) - .5) * q * 2, y1 + (rnd(b + 5) - .5) * q * 2); g.stroke(); g.globalAlpha = 1;
}
function dot(x, y, r, c, a = 1) { g.globalAlpha = a; g.fillStyle = c; g.beginPath(); g.arc(x, y, Math.max(0, r), 0, TAU); g.fill(); g.globalAlpha = 1; }
function flat(p, c, a = 1) { trace(p, true); g.globalAlpha = a; g.fillStyle = c; g.fill(); g.globalAlpha = 1; }
// Bidang cat air: dua lapis tak rapi dan tepi pigmen lebih pekat
function pour(p, c, a = .8, seed = 1, edge = .5) {
  flat(p, c, a);
  flat(p.map(([x, y], i) => [x + noise(i * .4, seed) * 12, y + noise(i * .4, seed + 3) * 12]), c, a * .35);
  if (edge) { trace(p, true); g.globalAlpha = edge; g.strokeStyle = c; g.lineWidth = 5; g.lineJoin = 'round'; g.stroke(); g.globalAlpha = 1; }
}
// Arsir terpotong pada suatu bentuk
function hatch(p, ang, gap, w, c, a = .6, seed = 1, cross = false) {
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const [x, y] of p) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, r = Math.hypot(x1 - x0, y1 - y0) / 2;
  g.save(); trace(p, true); g.clip();
  for (const q of cross ? [ang, ang + 1.3] : [ang]) for (let d = -r, i = 0; d < r; d += gap, i++) {
    const k = Math.cos(q), s = Math.sin(q), e = d + (rnd(i + seed) - .5) * gap * .5;
    line(cx - s * e - k * r, cy + k * e - s * r, cx - s * e + k * r, cy + k * e + s * r, w, c, a, i * 9 + seed);
  }
  g.restore();
}
// Noda cat air berlapis (Tyler Hobbs), dirender sekali lalu dipakai ulang
const washes = new Map();
function wash(x, y, r, c, seed = 1, a = .7, rot = 0, sy = 1) {
  const key = c + seed; let s = washes.get(key);
  if (!s) {
    s = document.createElement('canvas'); s.width = s.height = 420; const q = s.getContext('2d'); q.translate(210, 210); q.fillStyle = q.strokeStyle = c;
    for (let l = 0; l < 16; l++) {
      q.beginPath(); for (let i = 0; i < 110; i++) {
        const t = i / 110 * TAU, d = 142 * (1 + .16 * noise(Math.cos(t) * 1.6 + 9, seed) + .12 * noise(Math.sin(t) * 2 + 5, seed + 2) + .1 * noise(i * .3, seed + l * 7) + .06 * noise(i * .9, seed + l * 3)) * (1 - (l % 4) * .07);
        q.lineTo(Math.cos(t) * d, Math.sin(t) * d);
      }
      q.closePath(); q.globalAlpha = .075; q.fill(); if (l % 4 === 0) { q.globalAlpha = .16; q.lineWidth = 2; q.stroke(); }
    }
    q.globalCompositeOperation = 'destination-out'; q.fillStyle = '#000';
    for (let i = 0; i < 1500; i++) { q.globalAlpha = rnd(i + seed) * .16; q.beginPath(); q.arc((rnd(i * 2.1 + seed) - .5) * 400, (rnd(i * 3.3 + seed) - .5) * 400, rnd(i * 1.7) * 4, 0, TAU); q.fill(); }
    washes.set(key, s);
  }
  g.save(); g.translate(x, y); g.rotate(rot); g.scale(r / 145, r / 145 * sy); g.globalAlpha = a; g.drawImage(s, -210, -210); g.restore();
}

// Butir kertas
let grainTile;
function makeGrain() {
  grainTile = document.createElement('canvas'); grainTile.width = grainTile.height = 512; const q = grainTile.getContext('2d'), d = q.createImageData(512, 512);
  for (let i = 0; i < 512 * 512; i++) { const v = Math.random(); d.data[i * 4] = d.data[i * 4 + 1] = d.data[i * 4 + 2] = v > .5 ? 255 : 30; d.data[i * 4 + 3] = Math.abs(v - .5) * 38; }
  q.putImageData(d, 0, 0); q.lineCap = 'round';
  for (let i = 0; i < 240; i++) { q.globalAlpha = .07; q.strokeStyle = i % 2 ? '#fff' : '#3a2414'; q.lineWidth = .8; const x = Math.random() * 512, y = Math.random() * 512, a = Math.random() * 6; q.beginPath(); q.moveTo(x, y); q.quadraticCurveTo(x + Math.cos(a) * 9, y + Math.sin(a) * 9, x + Math.cos(a + .6) * 20, y + Math.sin(a + .6) * 20); q.stroke(); }
}
function paper() {
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = g.createPattern(grainTile, 'repeat'); g.fillRect(0, 0, cv.width, cv.height);
  const v = g.createRadialGradient(cv.width / 2, cv.height / 2, Math.min(cv.width, cv.height) * .45, cv.width / 2, cv.height / 2, Math.hypot(cv.width, cv.height) * .56);
  v.addColorStop(0, 'rgba(60,25,10,0)'); v.addColorStop(1, 'rgba(60,25,10,.2)'); g.fillStyle = v; g.fillRect(0, 0, cv.width, cv.height); g.restore();
}

// Huruf: tiap glif dibuat tiga varian tepi bergerigi, bergantian supaya tampak digambar ulang
const F = { b: '"Caveat Brush"', a: '"Amatic SC"', f: '"Fredericka the Great"', c: '"Cabin Sketch"', h: '"Homemade Apple"', r: '"Rock Salt"' }, B0 = 200;
const NZ = new Float32Array(65536), GR = new Float32Array(65536);
for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) {
  const k = 16, X = x / k | 0, Y = y / k | 0, u = (x % k) / k, v = (y % k) / k, h = (a, b) => rnd((a % 16) + (b % 16) * 31 + 3), s = q => q * q * (3 - 2 * q);
  NZ[y * 256 + x] = lerp(lerp(h(X, Y), h(X + 1, Y), s(u)), lerp(h(X, Y + 1), h(X + 1, Y + 1), s(u)), s(v)) - .5; GR[y * 256 + x] = Math.random();
}
const mctx = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
const masks = new Map(), tints = new Map(), adv = new Map();
const fontOf = (f, s) => `${f === 'a' || f === 'c' ? 700 : 400} ${s}px ${F[f]}, cursive`;
function advance(ch, f) { const k = f + ch; if (!adv.has(k)) { mctx.font = fontOf(f, B0); adv.set(k, mctx.measureText(ch).width / B0); } return adv.get(k); }
function mask(ch, f, v) {
  const k = f + ch + v; if (masks.has(k)) return masks.get(k);
  const w = Math.ceil(advance(ch, f) * B0) + 120, h = 380, c = mctx.canvas; c.width = w; c.height = h;
  mctx.font = fontOf(f, B0); mctx.fillText(ch, 60, 255);
  const amp = f === 'f' || f === 'c' ? 4 : 9, s = mctx.getImageData(0, 0, w, h), o = new ImageData(w, h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const n = (((y + v * 61) & 255) << 8) | ((x + v * 97) & 255), m = (((y + 128 + v * 33) & 255) << 8) | ((x + 70) & 255);
    const X = Math.round(x + NZ[n] * amp), Y = Math.round(y + NZ[m] * amp); if (X < 0 || Y < 0 || X >= w || Y >= h) continue;
    const al = s.data[(Y * w + X) * 4 + 3]; if (al) o.data[(y * w + x) * 4 + 3] = al * (NZ[(((y * 2) & 255) << 8) | ((x + v * 9) & 255)] + GR[n] * .7 > .74 ? .55 : 1);
  }
  const r = document.createElement('canvas'); r.width = w; r.height = h; r.getContext('2d').putImageData(o, 0, 0); masks.set(k, r); return r;
}
function sprite(ch, f, v, c) {
  const k = f + ch + v + c; let s = tints.get(k); if (s) return s;
  if (tints.size > 420) tints.clear();
  const m = mask(ch, f, v); s = document.createElement('canvas'); s.width = m.width; s.height = m.height; const q = s.getContext('2d');
  q.drawImage(m, 0, 0); q.globalCompositeOperation = 'source-in'; q.fillStyle = c; q.fillRect(0, 0, s.width, s.height); tints.set(k, s); return s;
}
// x,y = tengah huruf di garis dasar. rev = tertulis dari kiri, shard = pecah tiga
function glyph(ch, f, x, y, size, c, { r = 0, s = 1, sx = 1, al = 1, rev = 1, shard = 0, still = false, id = 0 } = {}) {
  if (al <= .01 || rev <= 0 || s <= .01 || ch === ' ') return;
  const v = still ? 0 : (BOIL + id) % 3, im = sprite(ch, f, v, c), k = size / B0 * s;
  g.save(); g.translate(x + (still ? 0 : (rnd(BOIL * 3 + id) - .5) * 2.4), y - size * .32); g.rotate(r + (still ? 0 : (rnd(BOIL * 5 + id + 9) - .5) * .02)); g.scale(k * sx, k); g.globalAlpha = al;
  const ox = -im.width / 2, oy = -255 + B0 * .32;
  if (shard > .01) for (let i = 0; i < 4; i++) {
    const h = im.height / 4, a = rnd(id * 7 + i) * TAU, d = shard * (240 + 500 * rnd(id + i * 3));
    g.save(); g.translate(Math.cos(a) * d, Math.sin(a) * d); g.rotate((rnd(id + i * 5) - .5) * 5 * shard); g.drawImage(im, 0, i * h, im.width, h, ox, oy + i * h, im.width, h + .6); g.restore();
  } else g.drawImage(im, 0, 0, im.width * rev, im.height, ox, oy, im.width * rev, im.height);
  g.restore();
}

// Menyusun kata menjadi blok poster yang selalu muat di kotaknya
function layout(words, box, { f = 'b', max = 170, emph = () => 0, just = true, boost = 1.35, ef = f } = {}) {
  const [bx, by, bw, bh] = box, lh = Math.max(...[f, ef].map(q => ({ a: 1.04, h: 1.3, r: 1.3, f: 1 })[q] || .92)), sp = f === 'r' ? .6 : f === 'h' ? .42 : .24;
  const wf = words.map(w => emph(w) ? ef : f), ww = words.map((w, i) => [...w].reduce((s, c) => s + advance(c, wf[i]), 0)), k = words.map(w => emph(w) ? boost : 1);
  let best, score = 0;
  for (let size = max; size > 14; size *= .95) {
    const rows = []; let row = [], x = 0, bad = false;
    words.forEach((w, i) => { const l = ww[i] * k[i] * size; if (l > bw) bad = true; if (row.length && x + sp * size + l > bw) { rows.push(row); row = []; x = 0; } x += (row.length ? sp * size : 0) + l; row.push(i); }); if (row.length) rows.push(row);
    const R = rows.map(r => { const w = r.reduce((s, i) => s + ww[i] * k[i], sp * (r.length - 1)) * size, q = just ? Math.min(1.45, bw / w) : 1; return { r, q, w: w * q, h: size * q * lh * Math.max(...r.map(i => k[i])) }; });
    const th = R.reduce((s, r) => s + r.h, 0);
    if (bad) continue; const fit = Math.min(1, bh / th), low = Math.min(max, size * fit * Math.min(...R.map(r => r.q))); if (low > score * 1.02) { score = low; best = { R: R.map(r => ({ ...r, q: r.q * fit, w: r.w * fit, h: r.h * fit })), th: th * fit, size }; }
  }
  if (!best) return [];
  const out = []; let y = by + (bh - best.th) / 2, id = 0;
  for (const row of best.R) {
    y += row.h; let x = bx + (bw - row.w) / 2; const s = best.size * row.q;
    for (const i of row.r) { const z = s * k[i]; [...words[i]].forEach((ch, li) => { const a = advance(ch, wf[i]) * z; out.push({ ch, x: x + a / 2, y: y - row.h * .2, z, f: wf[i], w: i, li, n: words[i].length, e: k[i] > 1, id: id++ }); x += a; }); x += sp * s; }
  }
  return out;
}
