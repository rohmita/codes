// Semua tekstur dibuat dengan kode saat memuat: tidak ada berkas gambar.
import * as THREE from 'three';
import { fbm, tnoise, clamp, rng, lerp, smooth, TAU } from './util.js';

function fin(c, m, srgb = true) {
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  if (m) t.repeat.set(1 / m, 1 / m);
  return t;
}
export const canvas = (w, h = w) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };

/** fn(u,v) -> [r,g,b,tinggi,kasar]; menghasilkan albedo + normal + roughness. */
function surf(n, metres, strength, fn) {
  const H = new Float32Array(n * n), cs = [canvas(n), canvas(n), canvas(n)], gs = cs.map(c => c.getContext('2d')), ds = gs.map(g => g.createImageData(n, n));
  for (let y = 0, i = 0; y < n; y++) for (let x = 0; x < n; x++, i++) {
    const p = fn(x / n, y / n), k = i * 4;
    ds[0].data[k] = p[0]; ds[0].data[k + 1] = p[1]; ds[0].data[k + 2] = p[2]; H[i] = p[3];
    ds[2].data[k] = 255; ds[2].data[k + 1] = clamp(p[4], 0, 1) * 255; ds[2].data[k + 2] = 0;
    ds[0].data[k + 3] = ds[1].data[k + 3] = ds[2].data[k + 3] = 255;
  }
  for (let y = 0, i = 0; y < n; y++) for (let x = 0; x < n; x++, i++) {
    const l = H[y * n + (x + n - 1) % n], r = H[y * n + (x + 1) % n], u = H[((y + n - 1) % n) * n + x], d = H[((y + 1) % n) * n + x];
    const nx = (l - r) * strength, ny = (d - u) * strength, q = 1 / Math.hypot(nx, ny, 1), k = i * 4;
    ds[1].data[k] = (nx * q * .5 + .5) * 255; ds[1].data[k + 1] = (ny * q * .5 + .5) * 255; ds[1].data[k + 2] = (q * .5 + .5) * 255;
  }
  gs.forEach((g, i) => g.putImageData(ds[i], 0, 0));
  return { map: fin(cs[0], metres), normalMap: fin(cs[1], metres, false), roughnessMap: fin(cs[2], metres, false) };
}
const g3 = (v, a = 1, b = 1) => [v, v * a, v * b];

export const surfaces = {
  asphalt: () => surf(512, 6, 5, (u, v) => {
    const big = fbm(u, v, 4, 4, 3), gr = tnoise(u * 256, v * 256, 256, 9), g2 = tnoise(u * 128, v * 128, 128, 4);
    const cr = Math.abs(fbm(u, v, 5, 4, 31) - .5), crack = cr < .006 ? 1 : 0;
    let c = 62 + big * 34 + (gr - .5) * 30 + (g2 > .86 ? 22 : 0) - crack * 34;
    return [c, c * .99, c * .98, gr * .5 + g2 * .4 - crack * 1.2, .82 + gr * .15 - (big > .6 ? .1 : 0)];
  }),
  pave: () => surf(512, 3, 5, (u, v) => {
    const N = 8, x = u * N, y = v * N, X = Math.floor(x), Y = Math.floor(y), fx = x - X, fy = y - Y;
    const e = Math.min(fx, 1 - fx, fy, 1 - fy), j = smooth(.01, .05, e), t = tnoise(X * 3.3, Y * 3.3, 256, 5), g = fbm(u, v, 32, 3, 8), d = fbm(u, v, 3, 3, 2);
    const c = (128 + t * 26 + g * 26 - d * 34) * lerp(.55, 1, j);
    return [c, c * .97, c * .92, j + g * .15, .8 + g * .15];
  }),
  // Ubin trotoar Malioboro: abu andesit dengan pola wajik bata.
  malio: () => surf(1024, 4.8, 4, (u, v) => {
    const N = 8, x = u * N, y = v * N, X = Math.floor(x), Y = Math.floor(y), fx = x - X, fy = y - Y;
    const e = Math.min(fx, 1 - fx, fy, 1 - fy), j = smooth(.008, .03, e), t = tnoise(X * 7.7, Y * 7.7, 256, 5), g = fbm(u, v, 64, 3, 8), d = fbm(u, v, 4, 3, 2);
    const cx = Math.abs(((x % 4) + 4) % 4 - 2), cy = Math.abs(((y % 4) + 4) % 4 - 2), dia = cx + cy, red = dia < .72 ? 1 : (dia > 1.75 && dia < 2.05 ? .8 : 0);
    const k = lerp(.5, 1, j) * (.86 + t * .16 + g * .16 - d * .22);
    return [lerp(150, 158, red) * k, lerp(146, 92, red) * k, lerp(138, 72, red) * k, j + g * .1, .5 + g * .25 + d * .2];
  }),
  plaster: () => surf(512, 5, 2.2, (u, v) => {
    const g = fbm(u, v, 48, 3, 8), d = fbm(u, v, 4, 5, 12), st = fbm(u * 1, v * .12, 24, 3, 22);
    const c = 236 - d * 34 - Math.max(0, st - .56) * 130 + g * 12;
    return [c, c * .985, c * .96, g + d * .4, .86];
  }),
  concrete: () => surf(512, 4, 3, (u, v) => {
    const g = fbm(u, v, 40, 4, 8), d = fbm(u, v, 4, 5, 15), c = 150 + g * 40 - d * 52, p = tnoise(u * 90, v * 90, 90, 3) > .93 ? 1 : 0;
    return [c, c * .98, c * .94, g - p * .8, .9];
  }),
  roof: () => surf(512, 2.4, 9, (u, v) => {
    const R = 8, y = v * R, Y = Math.floor(y), fy = y - Y, x = u * R + (Y % 2) * .5, X = Math.floor(x), fx = x - X;
    const t = tnoise(X * 5.1, Y * 9.3, 256, 6), g = fbm(u, v, 24, 4, 7), moss = smooth(.55, .75, fbm(u, v, 3, 4, 40));
    const h = Math.sin(fx * Math.PI) * .55 + fy * .75, s = lerp(.5, 1, smooth(0, .16, fy)) * (.72 + t * .32 + g * .22);
    return [(150 + g * 26) * s, (96 + g * 18) * s, (72 + g * 16) * s, h, .88];
  }),
  brick: () => surf(512, 2, 5, (u, v) => {
    const y = v * 24, Y = Math.floor(y), x = u * 8 + (Y % 2) * .5, X = Math.floor(x), fx = (x - X), fy = y - Y;
    const j = smooth(.01, .04, Math.min(fx, 1 - fx)) * smooth(.04, .16, Math.min(fy, 1 - fy)), t = tnoise(X * 5.3, Y * 3.7, 256, 2), g = fbm(u, v, 32, 3, 1);
    return [lerp(150, 140 + t * 50, j) * (.75 + g * .35), lerp(140, 66 + t * 26, j) * (.75 + g * .35), lerp(125, 46 + t * 16, j) * (.75 + g * .35), j + g * .3, .92];
  }),
  stone: () => surf(512, 3, 7, (u, v) => {
    const y = v * 8, Y = Math.floor(y), x = u * 5 + (Y % 2) * .5 + Math.sin(Y * 3) * .12, X = Math.floor(x), fx = x - X, fy = y - Y;
    const j = smooth(.01, .05, Math.min(fx, 1 - fx)) * smooth(.02, .09, Math.min(fy, 1 - fy)), t = tnoise(X * 5.3, Y * 3.7, 256, 2), g = fbm(u, v, 24, 5, 1), m = smooth(.5, .72, fbm(u, v, 4, 4, 9));
    const c = (74 + t * 34 + g * 60) * lerp(.4, 1, j);
    return [c * lerp(1, .86, m), c, c * lerp(.95, .72, m), j * .8 + g, .93];
  }),
  wood: () => surf(256, 1.6, 4, (u, v) => {
    const x = u * 6, X = Math.floor(x), fx = x - X, j = smooth(.01, .05, Math.min(fx, 1 - fx)), g = fbm(u * 4, v * .25, 24, 4, X * 3);
    const c = (.62 + g * .6) * lerp(.4, 1, j); return [152 * c, 104 * c, 66 * c, g + j, .7];
  }),
  roller: () => surf(256, 2, 9, (u, v) => {
    const f = (v * 20) % 1, h = Math.sin(f * Math.PI), d = fbm(u, v, 5, 4, 3), c = 206 - d * 60 - (f < .1 ? 60 : 0);
    return [c, c, c, h, .5 + d * .3];
  }),
  grass: () => surf(512, 7, 5, (u, v) => {
    const g = tnoise(u * 200, v * 200, 200, 3), b = fbm(u, v, 6, 5, 5), dirt = smooth(.6, .74, fbm(u, v, 3, 5, 25)), k = .55 + g * .5 + b * .25;
    return [lerp(92, 112, b) * k, lerp(112, 116, b) * k, 50 * k, g + b, .96];
  }),
  sawah: () => surf(512, 5, 6, (u, v) => {
    const r = Math.abs(Math.sin(u * TAU * 10)), g = tnoise(u * 160, v * 160, 160, 3), b = fbm(u, v, 4, 4, 5), k = lerp(.4, 1, r) * (.7 + g * .5);
    return [lerp(96, 128, b) * k, lerp(142, 150, b) * k, 44 * k, r + g * .6, lerp(.25, .95, r)];
  }),
  sand: () => surf(256, 6, 3, (u, v) => {
    const g = tnoise(u * 128, v * 128, 128, 3), b = fbm(u, v, 5, 5, 5), k = .8 + g * .16 + b * .24; return [168 * k, 146 * k, 112 * k, g + b * 2, .97];
  }),
};

export function waterNormal() {
  const s = surf(256, 0, 9, (u, v) => [0, 0, 0, fbm(u, v, 6, 4, 3), 1]); s.normalMap.repeat.set(1 / 7, 1 / 7); return s.normalMap;
}
export function kerb() {
  const c = canvas(64, 8), g = c.getContext('2d'); g.fillStyle = '#d9d6cc'; g.fillRect(0, 0, 32, 8); g.fillStyle = '#26262a'; g.fillRect(32, 0, 32, 8);
  for (let i = 0; i < 120; i++) { g.fillStyle = `rgba(90,80,64,${Math.random() * .4})`; g.fillRect(Math.random() * 64, Math.random() * 8, 3, 1); }
  return fin(c, 2);
}
export function leaves(pal, n = 230, seed = 5) {
  const c = canvas(256), g = c.getContext('2d'), r = rng(seed);
  for (let i = 0; i < n; i++) {
    const a = r() * TAU, d = Math.sqrt(r()) * 108; g.save(); g.translate(128 + Math.cos(a) * d, 128 + Math.sin(a) * d); g.rotate(r() * TAU);
    const w = r.r(4, 7), h = r.r(10, 18); g.fillStyle = r.pick(pal); g.beginPath(); g.ellipse(0, 0, w, h, 0, 0, TAU); g.fill();
    g.strokeStyle = 'rgba(255,255,190,.16)'; g.beginPath(); g.moveTo(0, -h); g.lineTo(0, h); g.stroke(); g.restore();
  }
  return fin(c, 0);
}
export function frond() {
  const c = canvas(128, 512), g = c.getContext('2d'), r = rng(8);
  for (let y = 8; y < 505; y += 5) for (const s of [-1, 1]) {
    const L = 60 * Math.sin(Math.PI * clamp((y + 40) / 560, 0, 1)) ** .6; g.strokeStyle = r.pick(['#5d7d2c', '#4c6d26', '#6f8c38', '#3f5e22']); g.lineWidth = 4;
    g.beginPath(); g.moveTo(64, y); g.quadraticCurveTo(64 + s * L * .5, y - 12, 64 + s * L, y - 30); g.stroke();
  }
  g.strokeStyle = '#8d8a4a'; g.lineWidth = 5; g.beginPath(); g.moveTo(64, 0); g.lineTo(64, 512); g.stroke();
  return fin(c, 0);
}
export function radial(stops) {
  const c = canvas(128), g = c.getContext('2d'), d = g.createRadialGradient(64, 64, 0, 64, 64, 64); stops.forEach(([o, s]) => d.addColorStop(o, s));
  g.fillStyle = d; g.fillRect(0, 0, 128, 128); return fin(c, 0);
}

// ---------- Papan nama toko (nama fiktif) ----------
const SHOPS = ['BATIK SEKAR AYU|kain & busana', 'GUDEG MBOK SUMI|krecek, telur, areh', 'BAKPIA LESTARI|kumbu hitam & keju', 'TOKO MAS SRI REJEKI|jual beli emas', 'WARUNG KOPI SELASAR|buka sampai subuh', 'APOTEK WARAS|24 jam', 'SATE KLATHAK PAK DIRUN|jeruji asli', 'OPTIK PADHANG|periksa mata gratis', 'PERAK KENCANA|kerajinan perak', 'BAKMI JAWA MBAH NGGO|anglo arang', 'LURIK NDALEM|tenun tangan', 'SOTO SEGER BU NUR|sejak 1974', 'FOTOKOPI PINTAR|jilid & cetak skripsi', 'ANGKRINGAN NDORO|sego kucing', 'TOKO BUKU AKSARA|baru & bekas', 'HOTEL GRIYA SENJA|kamar mulai 250 rb', 'MIE AYAM MAS BEJO|pangsit goreng', 'BENGKEL MOTOR JAYA|tambal ban', 'SALON MELATI|potong & rias', 'WEDANG RONDE LIK YANTO|hangat', 'TOKO BESI MAKMUR|cat & paku', 'JAMU GENDHIS|beras kencur', 'KERIPIK BELUT GODEAN|oleh-oleh', 'SEPATU LANGKAH|kulit asli', 'PECEL SOLO MBAK TUM|sambal kacang', 'KAOS PLESETAN GAYENG|humor wong Jogja', 'BANK DESA MANDALA|melayani dengan hati', 'ELEKTRONIK SINAR|servis TV', 'LAUNDRY WANGI|kiloan 6 rb', 'WAYANG KULIT SANGGAR SUKMA|tatah sungging', 'RUMAH MAKAN PADANG RAYO|tambuah ciek', 'GELATO TUGU|rasa klepon'];
export const NSIGN = SHOPS.length;
export function signs() {
  const c = canvas(2048, 2048), g = c.getContext('2d'), r = rng(12);
  const pal = [['#7a1f1a', '#ffe9b8'], ['#124a37', '#f7e7b4'], ['#f1e6cf', '#7b2418'], ['#17355e', '#ffffff'], ['#e2b13a', '#3a1c0c'], ['#c33a22', '#ffffff'], ['#f7f4ea', '#174c39'], ['#3b2416', '#eac67c'], ['#0f6f77', '#fff7dc'], ['#1d1d22', '#ffcf55']];
  SHOPS.forEach((s, i) => {
    const x = (i % 4) * 512, y = Math.floor(i / 4) * 256, [bg, fg] = pal[(i * 7 + 3) % pal.length], [a, b] = s.split('|');
    g.fillStyle = bg; g.fillRect(x, y, 512, 256); g.strokeStyle = fg; g.lineWidth = 5; g.strokeRect(x + 10, y + 10, 492, 236);
    g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle';
    let fs = 104; const fam = i % 3 ? 'Saira,Impact,sans-serif' : 'Georgia,serif', ws = a.split(' '), two = a.length > 13;
    const L = two ? [ws.slice(0, Math.ceil(ws.length / 2)).join(' '), ws.slice(Math.ceil(ws.length / 2)).join(' ')] : [a];
    do { fs -= 3; g.font = `900 ${fs}px ${fam}`; } while (Math.max(...L.map(t => g.measureText(t).width)) > 460 || fs * L.length > 168);
    L.forEach((t, k) => g.fillText(t, x + 256, y + 106 + (k - (L.length - 1) / 2) * fs * .98));
    g.font = '700 30px Saira,sans-serif'; g.fillText(b, x + 256, y + 218);
    for (let k = 0; k < 60; k++) { g.fillStyle = `rgba(40,30,20,${r() * .1})`; g.fillRect(x + r() * 512, y + r() * 200, r.r(2, 6), r.r(10, 60)); }
  });
  const t = fin(c, 0); return t;
}
export function boards() {
  const c = canvas(1024, 2048), g = c.getContext('2d');
  const A = [['#0d5c4a', '#ffe08a', 'KOPI JOSS', 'arangnya nyala, obrolannya lama'], ['#b8321f', '#fff1d0', 'FESTIVAL SENJA', 'alun-alun kidul, malam ini'], ['#223a7a', '#ffffff', 'NAIK TRANS KOTA', 'lebih santai, lebih irit'], ['#f0c23c', '#3a1608', 'BAKPIA LESTARI', 'hangat dari oven pathok']];
  A.forEach(([bg, fg, a, b], i) => {
    const y = i * 512, d = g.createLinearGradient(0, y, 1024, y + 512); d.addColorStop(0, bg); d.addColorStop(1, '#1a1014'); g.fillStyle = d; g.fillRect(0, y, 1024, 512);
    g.globalAlpha = .16; g.strokeStyle = fg; g.lineWidth = 7; for (let k = 0; k < 9; k++) for (let j = 0; j < 5; j++) for (let q = 0; q < 4; q++) { g.beginPath(); g.ellipse(k * 128 + Math.cos(q * 1.57 + .78) * 34, y + j * 128 + Math.sin(q * 1.57 + .78) * 34, 38, 20, q * 1.57 + .78, 0, TAU); g.stroke(); } g.globalAlpha = 1;
    g.fillStyle = fg; g.textAlign = 'center'; let f = 210; do { f -= 4; g.font = `900 ${f}px Saira,Impact,sans-serif`; } while (g.measureText(a).width > 920); g.fillText(a, 512, y + 290); g.font = '700 58px Saira,sans-serif'; g.fillText(b, 512, y + 400);
  });
  return fin(c, 0);
}
export function plateSign(lines, bg, fg, w = 512, h = 128) {
  const c = canvas(w, h), g = c.getContext('2d'); g.fillStyle = bg; g.fillRect(0, 0, w, h); g.strokeStyle = fg; g.lineWidth = 6; g.strokeRect(8, 8, w - 16, h - 16); g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle';
  let f = h * .7 / lines.length + 10; do { f -= 2; g.font = `900 ${f}px Saira,Impact,sans-serif`; } while (Math.max(...lines.map(t => g.measureText(t).width)) > w - 50);
  lines.forEach((t, i) => g.fillText(t, w / 2, h / 2 + (i - (lines.length - 1) / 2) * f + 4)); return fin(c, 0);
}

// ---------- Atlas manusia: wajah (baris 0-1) + kain (baris 2-3), 4x4 sel ----------
export function people() {
  const S = 512, c = canvas(S * 4), g = c.getContext('2d'), r = rng(31);
  g.fillStyle = '#fff'; g.fillRect(0, 0, S * 4, S * 4);
  const skin = [[176, 122, 86], [150, 100, 68], [196, 146, 110]];
  for (let i = 0; i < 6; i++) { // wajah: x=0.5 adalah depan
    const fem = i >= 3, [R, G, B] = skin[i % 3], x = (i % 4) * S, y = (i >> 2) * S, cx = x + 256; g.save(); g.beginPath(); g.rect(x, y, S, S); g.clip();
    g.fillStyle = `rgb(${R},${G},${B})`; g.fillRect(x, y, S, S);
    for (let k = 0; k < 2600; k++) { const d = r.r(-10, 10); g.fillStyle = `rgba(${R + d},${G + d},${B + d},.35)`; g.fillRect(x + r() * S, y + r() * S, 3, 3); }
    const blob = (bx, by, rx, ry, col) => { g.save(); g.translate(bx, by); g.scale(1, ry / rx); const d = g.createRadialGradient(0, 0, 0, 0, 0, rx); d.addColorStop(0, col); d.addColorStop(1, col.replace(/[\d.]+\)$/, '0)')); g.fillStyle = d; g.fillRect(-rx, -rx, rx * 2, rx * 2); g.restore(); };
    for (const s of [-1, 1]) {
      const ex = cx + s * 30, ey = y + 246; blob(ex, ey, 24, 16, 'rgba(60,28,18,.5)'); blob(cx + s * 42, y + 300, 26, 24, 'rgba(190,80,60,.22)');
      g.fillStyle = '#efe8e0'; g.beginPath(); g.ellipse(ex, ey, 13, fem ? 7.5 : 6.2, 0, 0, TAU); g.fill();
      g.fillStyle = '#2a150c'; g.beginPath(); g.arc(ex, ey, 6, 0, TAU); g.fill(); g.fillStyle = '#fff'; g.fillRect(ex - 3, ey - 4, 2.5, 2.5);
      g.strokeStyle = '#1a0e0a'; g.lineWidth = fem ? 4 : 2.6; g.beginPath(); g.ellipse(ex, ey + 1, 14, 8.5, 0, PI2(1.05), PI2(1.95)); g.stroke();
      g.lineWidth = fem ? 4 : 7; g.beginPath(); g.moveTo(ex - s * 15, ey - 17); g.quadraticCurveTo(ex + s * 2, ey - 25, ex + s * 18, ey - 16); g.stroke();
    }
    blob(cx - 9, y + 300, 7, 5, 'rgba(50,20,14,.6)'); blob(cx + 9, y + 300, 7, 5, 'rgba(50,20,14,.6)'); blob(cx, y + 285, 9, 32, 'rgba(255,220,190,.22)');
    g.fillStyle = fem ? '#a8433c' : `rgb(${R * .72},${G * .55},${B * .52})`; g.beginPath(); g.ellipse(cx, y + 329, 20, 6.5, 0, 0, TAU); g.fill();
    g.strokeStyle = 'rgba(50,16,12,.8)'; g.lineWidth = 2; g.beginPath(); g.moveTo(cx - 19, y + 328); g.quadraticCurveTo(cx, y + 332, cx + 19, y + 328); g.stroke();
    if (!fem) { blob(cx, y + 316, 22, 5, 'rgba(30,18,14,.45)'); blob(cx, y + 362, 44, 26, 'rgba(40,26,20,.28)'); }
    g.restore();
  }
  const cell = (i, f) => { const x = (i % 4) * S, y = (i >> 2) * S; g.save(); g.beginPath(); g.rect(x, y, S, S); g.clip(); g.translate(x, y); f(); g.restore(); };
  const kawung = (bg, a, b, n) => { g.fillStyle = bg; g.fillRect(0, 0, S, S); const k = S / n; for (let i = 0; i <= n; i++) for (let j = 0; j <= n; j++) { for (let q = 0; q < 4; q++) { const t = q * Math.PI / 2 + Math.PI / 4; g.save(); g.translate(i * k + Math.cos(t) * k * .34, j * k + Math.sin(t) * k * .34); g.rotate(t); g.fillStyle = a; g.beginPath(); g.ellipse(0, 0, k * .27, k * .15, 0, 0, TAU); g.fill(); g.fillStyle = b; g.fillRect(-k * .12, -1.5, k * .24, 3); g.restore(); } g.fillStyle = a; g.fillRect(i * k - 2, j * k - 2, 4, 4); } };
  const parang = (bg, a, b, n) => { g.fillStyle = bg; g.fillRect(0, 0, S, S); const k = S / n; for (let i = -n; i < n * 2; i++) { g.save(); g.translate(i * k, 0); g.transform(1, 0, -1, 1, 0, 0); g.fillStyle = a; g.fillRect(S * .5, 0, k * .12, S); for (let y = 0; y < S; y += k * .55) { g.fillStyle = b; g.beginPath(); g.ellipse(S * .5 + k * .55, y, k * .3, k * .16, .8, 0, TAU); g.fill(); g.fillStyle = bg; g.beginPath(); g.ellipse(S * .5 + k * .6, y, k * .14, k * .07, .8, 0, TAU); g.fill(); } g.restore(); } };
  const lines = (bg, cs, w) => { g.fillStyle = bg; g.fillRect(0, 0, S, S); for (let x = 0, i = 0; x < S; x += w, i++) { g.fillStyle = cs[i % cs.length]; g.fillRect(x, 0, w * .4, S); } };
  const weave = () => { for (let k = 0; k < 9000; k++) { g.fillStyle = `rgba(${r() < .5 ? '0,0,0' : '255,255,255'},${r() * .07})`; g.fillRect(r() * S, r() * S, r() < .5 ? 2 : 7, r() < .5 ? 7 : 2); } };
  cell(6, () => { g.fillStyle = '#fff'; g.fillRect(0, 0, S, S); weave(); });          // 6 kain polos
  cell(7, () => { g.fillStyle = '#fff'; g.fillRect(0, 0, S, S); });                   // 7 putih murni
  cell(8, () => { kawung('#2b1a12', '#d9b578', '#5a2f18', 10); weave(); });           // 8 kawung sogan
  cell(9, () => { parang('#ece0c4', '#5b3319', '#7d4a22', 8); weave(); });            // 9 parang
  cell(10, () => { kawung('#13284a', '#e8e4d4', '#4c78a8', 9); weave(); });           // 10 kawung indigo
  cell(11, () => { parang('#5a1518', '#e8c27a', '#c98a3c', 9); weave(); });           // 11 parang merah
  cell(12, () => { lines('#4a3324', ['#1b130e', '#b58a4e', '#2a1c14'], 9); weave(); });// 12 lurik surjan
  cell(13, () => { g.fillStyle = '#33465f'; g.fillRect(0, 0, S, S); for (let i = 0; i < S; i += 3) { g.fillStyle = `rgba(200,215,235,${.05 + r() * .13})`; g.fillRect(i, 0, 1, S); } weave(); }); // 13 denim
  cell(14, () => { for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { g.fillStyle = ['#8a2f2a', '#e5dccb', '#2c3c55'][(i + j) % 3]; g.globalAlpha = .75; g.fillRect(i * 64, j * 64, 64, 64); } g.globalAlpha = 1; weave(); }); // 14 kotak
  cell(15, () => { g.fillStyle = '#6b4f36'; g.fillRect(0, 0, S, S); for (let i = 0; i < 70; i++) { g.fillStyle = r.pick(['#4f3a28', '#86694a']); g.fillRect(r() * S, 0, r.r(2, 6), S); } g.fillStyle = '#e8c25a'; g.fillRect(0, 40, S, 16); weave(); });
  const t = fin(c, 0); t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; return t;
}
const PI2 = k => k * Math.PI;
