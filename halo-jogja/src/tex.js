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
    const cr = Math.abs(fbm(u, v, 5, 5, 31) - .5), crack = cr < .0035 && fbm(u, v, 3, 2, 61) > .6 ? 1 : 0;
    let c = 70 + big * 30 + (gr - .5) * 30 + (g2 > .86 ? 22 : 0) - crack * 26;
    return [c * 1.05, c, c * .9, gr * .5 + g2 * .4 - crack * 1.2, .82 + gr * .15 - (big > .6 ? .1 : 0)];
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
    const c = 236 - d * 34 - Math.max(0, st - .6) * 60 + g * 12;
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
export function leaves(pal, n = 230, seed = 5, k0 = 1) {
  const c = canvas(256), g = c.getContext('2d'), r = rng(seed);
  const leaf = (x, y, a, h) => { h *= k0; const w = h * .34; g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = r.pick(pal); g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(w, h * .45, 0, h); g.quadraticCurveTo(-w, h * .45, 0, 0); g.fill(); g.strokeStyle = 'rgba(255,255,190,.2)'; g.lineWidth = 1; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, h); g.stroke(); g.restore(); };
  for (let i = 0; i < n * .8 / k0; i++) { const a = r() * TAU, d = Math.sqrt(r()) * (k0 < 1 ? 70 : 84); leaf(128 + Math.cos(a) * d, 128 + Math.sin(a) * d, r() * TAU, r.r(15, 26)); }
  const tw = Math.round(15 / k0); for (let k = 0; k < tw; k++) { let a = k / tw * TAU + r.r(-.25, .25), x = 128, y = 128; const L = r.r(k0 < 1 ? 58 : 74, 120), st = Math.round(n / tw); for (let i = 0; i < st; i++) { const f = i / st; a += r.r(-.09, .09); const nx = x + Math.sin(a) * L / st, ny = y - Math.cos(a) * L / st; g.strokeStyle = '#5a4a30'; g.lineWidth = 2.4 * (1 - f) + .5; g.beginPath(); g.moveTo(x, y); g.lineTo(nx, ny); g.stroke(); x = nx; y = ny; for (const s of [-1, 1]) leaf(x, y, a + Math.PI + s * r.r(.7, 1.5), r.r(13, 23) * (1 - f * .35)); } leaf(x, y, a + Math.PI, 17); }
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
// Pemetaan wajah: 80% lebar & 88% tinggi sel dipakai sisi depan supaya mata dan bibir tajam.
const FA = 1.15, T0 = .88, T1 = 2.86;
export const faceU = a => { const b = Math.abs(a), k = b < FA ? .4 * b / FA : .4 + .1 * (b - FA) / (Math.PI - FA); return .5 + Math.sign(a) * k; };
export const faceA = u => { const k = Math.abs(u - .5), b = k < .4 ? k / .4 * FA : FA + (k - .4) / .1 * (Math.PI - FA); return Math.sign(u - .5) * b; };
export const faceV = t => t < T0 ? .06 * t / T0 : t < T1 ? .06 + .88 * (t - T0) / (T1 - T0) : .94 + .06 * (t - T1) / (Math.PI - T1);
export const faceT = v => v < .06 ? v / .06 * T0 : v < .94 ? T0 + (v - .06) / .88 * (T1 - T0) : T1 + (v - .94) / .06 * (Math.PI - T1);
const HL = [[[0, .67], [.4, .66], [.75, .58], [.98, .4], [1.12, .08], [1.26, -.14], [1.4, -.14], [1.6, .1], [1.85, .02], [2.1, -.28], [2.5, -.52], [3.15, -.58]], [[0, .72], [.4, .64], [.8, .4], [1.02, 0], [1.2, -.45], [1.6, -.7], [3.15, -.78]]];
/** Tinggi garis rambut (−1..1) pada azimut |a|; k: 0 pendek, 1 panjang. */
export const hairline = (a, k) => { const L = HL[k]; for (let i = 1; i < L.length; i++) if (a <= L[i][0]) { const p = L[i - 1], q = L[i], t = (a - p[0]) / (q[0] - p[0]); return p[1] + (q[1] - p[1]) * t * t * (3 - 2 * t); } return L[L.length - 1][1]; };
export function people() {
  const S = 512, c = canvas(S * 4), g = c.getContext('2d'), r = rng(31);
  g.fillStyle = '#fff'; g.fillRect(0, 0, S * 4, S * 4);
  const skin = [[184, 131, 95], [163, 113, 79], [201, 154, 118]];
  for (let i = 0; i < 6; i++) {
    const fem = i >= 3, [R, G, B] = skin[i % 3], ox = (i % 4) * S, oy = (i >> 2) * S; g.save(); g.beginPath(); g.rect(ox, oy, S, S); g.clip();
    const px = a => ox + (.02 + .96 * faceU(a)) * S, py = t => oy + (.02 + .96 * faceV(t)) * S, Q = (x, y) => { const t = Math.acos(y), k = Math.sin(t); return [px(Math.asin(Math.max(-1, Math.min(1, x / k)))), py(t)]; };
    const sh = (k, a = 1) => `rgba(${R * k | 0},${G * k * (k < 1 ? .93 : 1) | 0},${B * k * (k < 1 ? .88 : 1) | 0},${a})`;
    g.fillStyle = sh(1); g.fillRect(ox, oy, S, S); for (let k = 0; k < 5200; k++) { g.fillStyle = sh(r.r(.88, 1.1), .16); const z = r.r(1, 4); g.fillRect(ox + r() * S, oy + r() * S, z, z); }
    const blob = (x, y, rx, ry, col) => { const [bx, by] = Q(x, y); g.save(); g.translate(bx, by); g.scale(1, ry / rx); const d = g.createRadialGradient(0, 0, 0, 0, 0, rx); d.addColorStop(0, col); d.addColorStop(1, col.replace(/[\d.]+\)$/, '0)')); g.fillStyle = d; g.fillRect(-rx, -rx, rx * 2, rx * 2); g.restore(); };
    const curve = (L, close) => { g.beginPath(); const p = L.map(([x, y]) => Q(x, y)); g.moveTo(...p[0]); for (let k = 1; k < p.length - 1; k++) g.quadraticCurveTo(...p[k], (p[k][0] + p[k + 1][0]) / 2, (p[k][1] + p[k + 1][1]) / 2); g.lineTo(...p[p.length - 1]); if (close) g.closePath(); };
    blob(0, .45, 130, 50, sh(1.12, .35)); blob(0, -.05, 13, 60, sh(1.15, .4)); blob(0, -.27, 15, 14, sh(1.2, .4)); blob(0, -.84, 40, 24, sh(1.1, .3)); blob(0, -.98, 200, 26, sh(.6, .5));
    for (const s of [-1, 1]) {
      blob(s * .55, -.24, 52, 40, 'rgba(200,92,70,.2)'); blob(s * .82, -.5, 44, 90, sh(.72, .35)); blob(s * .4, .1, 56, 26, sh(.62, .5)); blob(s * .24, .04, 20, 26, sh(.6, .4)); blob(s * .4, -.09, 36, 11, sh(.72, .35));
      const E = (x, y) => [s * (.4 + x), .035 + y], lid = [E(-.19, -.018), E(-.1, .04), E(.03, .058), E(.13, .034), E(.2, .006)], low = [E(.2, .006), E(.1, -.034), E(-.02, -.042), E(-.12, -.034), E(-.19, -.018)];
      g.save(); curve([...lid, ...low], 1); g.clip(); g.fillStyle = '#e6ddd3'; g.fillRect(ox, oy, S, S); const [ex, ey] = Q(...E(0, .006)), ir = g.createRadialGradient(ex, ey, 2, ex, ey, 13.5); ir.addColorStop(0, '#0a0503'); ir.addColorStop(.42, '#120805'); ir.addColorStop(.5, '#4a2a16'); ir.addColorStop(.85, '#2c170c'); ir.addColorStop(1, '#170b06'); g.fillStyle = ir; g.beginPath(); g.ellipse(ex, ey, 13, 13.5, 0, 0, TAU); g.fill(); g.fillStyle = 'rgba(255,255,255,.9)'; g.beginPath(); g.arc(ex - 4, ey - 4, 2, 0, TAU); g.fill();
      const [, ly] = Q(...E(0, .058)), d = g.createLinearGradient(0, ly, 0, ly + 11); d.addColorStop(0, 'rgba(30,12,8,.75)'); d.addColorStop(1, 'rgba(30,12,8,0)'); g.fillStyle = d; g.fillRect(ox, ly - 4, S, 16); g.restore();
      g.lineCap = 'round'; g.strokeStyle = 'rgba(24,12,9,.92)'; g.lineWidth = fem ? 4.6 : 3; curve(lid); g.stroke(); if (fem) { g.lineWidth = 2.6; curve([E(.16, .02), E(.2, .02), E(.25, .045)]); g.stroke(); } g.strokeStyle = sh(.5, .55); g.lineWidth = 1.6; curve(low); g.stroke(); g.lineWidth = 2; curve([E(-.17, .035), E(-.05, .098), E(.1, .092), E(.21, .04)]); g.stroke();
      g.lineWidth = 1.5; for (let k = 0; k < 90; k++) { const t = r(), bx = -.2 + t * .43, by = .165 + .06 * Math.sin(t * 2.3) - t * .02, w = (fem ? .016 : .03) * (1 - t * .55); g.strokeStyle = `rgba(28,18,14,${r.r(.45, .85)})`; const [x0, y0] = Q(...E(bx, by + r.r(-w, w))), [x1, y1] = Q(...E(bx + .055, by + r.r(-w, w) * .5 + .018 * (1 - t * 1.6))); g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); }
      blob(s * .075, -.345, 8, 5, 'rgba(42,16,10,.8)'); blob(s * .19, -.3, 7, 13, sh(.55, .5)); g.strokeStyle = sh(.62, .28); g.lineWidth = 3; curve([[s * .22, -.32], [s * .32, -.42], [s * .37, -.53]]); g.stroke();
    }
    blob(0, -.375, 30, 7, sh(.5, .45)); blob(0, -.69, 30, 9, sh(.6, .45));
    const lc = fem ? ['#a24a42', '#b9625a'] : [sh(.74), sh(.86)]; g.fillStyle = lc[0]; curve([[-.3, -.545], [-.14, -.505], [-.05, -.483], [0, -.492], [.05, -.483], [.14, -.505], [.3, -.545], [0, -.555]], 1); g.fill(); g.fillStyle = lc[1]; curve([[-.29, -.546], [-.15, -.615], [0, -.632], [.15, -.615], [.29, -.546], [0, -.556]], 1); g.fill(); blob(0, -.59, 20, 6, 'rgba(255,225,205,.28)'); g.strokeStyle = 'rgba(58,20,15,.85)'; g.lineWidth = 2.4; curve([[-.31, -.54], [-.12, -.55], [0, -.556], [.12, -.55], [.31, -.54]]); g.stroke();
    if (!fem) { blob(0, -.45, 44, 11, 'rgba(38,26,22,.32)'); blob(0, -.82, 80, 46, 'rgba(38,26,22,.22)'); for (let k = 0; k < 700; k++) { const [x, y] = Q(r.r(-.5, .5), -r.r(.42, .97)); g.fillStyle = 'rgba(25,16,13,.16)'; g.fillRect(x, y, 1.4, 2.4); } }
    for (let k = 0; k < 2600; k++) { const a = r.r(-3.1, 3.1), y = hairline(Math.abs(a), fem ? 1 : 0), x = px(a), yy = py(Math.acos(y)); g.strokeStyle = `rgba(26,19,16,${r.r(.2, .6)})`; g.lineWidth = 1.5; g.beginPath(); g.moveTo(x, yy - 16); g.lineTo(x + r.r(-5, 5), yy + r.r(-4, 11)); g.stroke(); } // tepi rambut memudar
    g.restore();
  }
  const cell = (i, f) => { const x = (i % 4) * S, y = (i >> 2) * S; g.save(); g.beginPath(); g.rect(x, y, S, S); g.clip(); g.translate(x, y); f(); g.restore(); };
  const kawung = (bg, a, b, n) => { g.fillStyle = bg; g.fillRect(0, 0, S, S); const k = S / n; for (let i = 0; i <= n; i++) for (let j = 0; j <= n; j++) { for (let q = 0; q < 4; q++) { const t = q * Math.PI / 2 + Math.PI / 4; g.save(); g.translate(i * k + Math.cos(t) * k * .34, j * k + Math.sin(t) * k * .34); g.rotate(t); g.fillStyle = a; g.beginPath(); g.ellipse(0, 0, k * .27, k * .15, 0, 0, TAU); g.fill(); g.fillStyle = b; g.fillRect(-k * .12, -1.5, k * .24, 3); g.restore(); } g.fillStyle = a; g.fillRect(i * k - 2, j * k - 2, 4, 4); } };
  const parang = (bg, a, b, n) => { g.fillStyle = bg; g.fillRect(0, 0, S, S); const k = S / n; for (let i = -n; i < n * 2; i++) { g.save(); g.translate(i * k, 0); g.transform(1, 0, -1, 1, 0, 0); g.fillStyle = a; g.fillRect(S * .5, 0, k * .12, S); for (let y = 0; y < S; y += k * .55) { g.fillStyle = b; g.beginPath(); g.ellipse(S * .5 + k * .55, y, k * .3, k * .16, .8, 0, TAU); g.fill(); g.fillStyle = bg; g.beginPath(); g.ellipse(S * .5 + k * .6, y, k * .14, k * .07, .8, 0, TAU); g.fill(); } g.restore(); } };
  const lines = (bg, cs, w) => { g.fillStyle = bg; g.fillRect(0, 0, S, S); for (let x = 0, i = 0; x < S; x += w, i++) { g.fillStyle = cs[i % cs.length]; g.fillRect(x, 0, w * .4, S); } };
  const weave = () => { for (let k = 0; k < 44; k++) { const w = r.r(9, 30), h = r.r(4, 9), q = r() < .55 ? '0,0,0' : '255,255,255', d = g.createRadialGradient(0, 0, 0, 0, 0, w); d.addColorStop(0, `rgba(${q},.085)`); d.addColorStop(1, `rgba(${q},0)`); g.save(); g.translate(r() * S, r() * S); g.rotate(r.r(-.35, .35)); g.scale(1, h); g.fillStyle = d; g.fillRect(-w, -w, w * 2, w * 2); g.restore(); } for (let i = 0; i < S; i += 2) { g.fillStyle = `rgba(0,0,0,${r() * .02})`; g.fillRect(0, i, S, 1); g.fillRect(i, 0, 1, S); } };
  cell(6, () => { g.fillStyle = '#fff'; g.fillRect(0, 0, S, S); weave(); });          // 6 kain polos
  cell(7, () => { g.fillStyle = '#fff'; g.fillRect(0, 0, S, S); });                   // 7 putih murni
  cell(8, () => { kawung('#2b1a12', '#c9a468', '#5a2f18', 17); weave(); });           // 8 kawung sogan
  cell(9, () => { parang('#e4d6b6', '#5b3319', '#7d4a22', 14); weave(); });            // 9 parang
  cell(10, () => { kawung('#13284a', '#d8d6c8', '#4c78a8', 16); weave(); });           // 10 kawung indigo
  cell(11, () => { parang('#5a1518', '#d9b26c', '#b87c36', 15); weave(); });           // 11 parang merah
  cell(12, () => { lines('#4a3324', ['#1b130e', '#b58a4e', '#2a1c14'], 9); weave(); });// 12 lurik surjan
  cell(13, () => { g.fillStyle = '#33465f'; g.fillRect(0, 0, S, S); for (let i = 0; i < S; i += 3) { g.fillStyle = `rgba(200,215,235,${.05 + r() * .13})`; g.fillRect(i, 0, 1, S); } weave(); }); // 13 denim
  cell(14, () => { for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { g.fillStyle = ['#8a2f2a', '#e5dccb', '#2c3c55'][(i + j) % 3]; g.globalAlpha = .75; g.fillRect(i * 64, j * 64, 64, 64); } g.globalAlpha = 1; weave(); }); // 14 kotak
  cell(15, () => { g.fillStyle = '#b8b8b8'; g.fillRect(0, 0, S, S); for (let i = 0; i < 1500; i++) { const v = 90 + r() * 165 | 0, x = r() * S; g.strokeStyle = `rgba(${v},${v},${v},.5)`; g.lineWidth = r.r(1, 3); g.beginPath(); g.moveTo(x, 0); g.bezierCurveTo(x + r.r(-14, 14), S * .3, x + r.r(-14, 14), S * .6, x + r.r(-9, 9), S); g.stroke(); } }); // 15 helai rambut
  const t = fin(c, 0); t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; return t;
}
const PI2 = k => k * Math.PI;

/** Atlas interior toko, 4x2 sel, dipetakan sebagai dinding belakang ruangan semu. */
export function interiors() {
  const S = 512, c = canvas(S * 4, S * 2), g = c.getContext('2d'), r = rng(91), B = (col, x, y, w, h) => { g.fillStyle = col; g.fillRect(x, y, w, h); };
  const kain = ['#7a1f1c', '#c99a4a', '#1f3a5c', '#e6dabb', '#2f5d45', '#4a2a18', '#b7652a', '#6d2846', '#87a08c'], box = ['#e9d8a8', '#b83a28', '#f1ead8', '#2f6a56', '#d99a2c'];
  const wall = (a, b) => { const d = g.createLinearGradient(0, 0, 0, S); d.addColorStop(0, a); d.addColorStop(1, b); g.fillStyle = d; g.fillRect(0, 0, S, S); }, shelf = y => { B('#6d4a2c', 0, y, S, 11); B('rgba(0,0,0,.35)', 0, y + 11, S, 13); };
  const motif = (x, y, w, h) => { g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.fillStyle = r.pick(kain); g.fillRect(x, y, w, h); g.strokeStyle = r.pick(['#e8cf98', '#2a1810', '#f0e6d0']); g.lineWidth = 2; const k = r.r(11, 18), m = r() < .5; for (let i = -h; i < w + h; i += k) { if (m) { g.beginPath(); g.moveTo(x + i, y); g.lineTo(x + i - h * .6, y + h); g.stroke(); } else for (let j = 0; j < h; j += k) { g.beginPath(); g.ellipse(x + i, y + j, k * .4, k * .2, (i + j) % 2, 0, TAU); g.stroke(); } } const d = g.createLinearGradient(x, 0, x + w, 0); d.addColorStop(0, 'rgba(0,0,0,.35)'); d.addColorStop(.3, 'rgba(255,255,255,.1)'); d.addColorStop(1, 'rgba(0,0,0,.4)'); g.fillStyle = d; g.fillRect(x, y, w, h); g.restore(); };
  const shirt = (x, y, s) => { g.save(); g.beginPath(); g.moveTo(x - 14 * s, y); g.lineTo(x - 46 * s, y + 16 * s); g.lineTo(x - 38 * s, y + 48 * s); g.lineTo(x - 28 * s, y + 42 * s); g.lineTo(x - 28 * s, y + 116 * s); g.lineTo(x + 28 * s, y + 116 * s); g.lineTo(x + 28 * s, y + 42 * s); g.lineTo(x + 38 * s, y + 48 * s); g.lineTo(x + 46 * s, y + 16 * s); g.lineTo(x + 14 * s, y); g.quadraticCurveTo(x, y + 12 * s, x - 14 * s, y); g.clip(); motif(x - 50 * s, y, 100 * s, 120 * s); g.restore(); };
  const draw = [
    () => { wall('#d9c49a', '#a88858'); for (let y = 90; y < 480; y += 96) { for (let x = 8; x < 500; x += 62) for (let k = 0; k < 6; k++) motif(x, y - 12 - k * 12, 54, 11); shelf(y); } },
    () => { wall('#e8dcc4', '#b8a27c'); B('#8b8f92', 0, 96, S, 6); for (let x = 40; x < 500; x += 72) shirt(x, 104, 1); B('#8b8f92', 0, 296, S, 6); for (let x = 60; x < 500; x += 66) shirt(x, 304, 1.2); },
    () => { wall('#e6e2cf', '#9fae94'); B('#2a5b48', 60, 50, 390, 130); g.fillStyle = '#f4e7c8'; g.font = '700 26px Saira,sans-serif'; ['Gudeg krecek   18.000', 'Sego kucing      4.000', 'Wedang uwuh     8.000', 'Es teh                4.000'].forEach((t, i) => g.fillText(t, 82, 84 + i * 28)); B('#7a5232', 0, 330, S, 182); B('#a8794c', 0, 318, S, 16); for (let i = 0; i < 9; i++) { const x = 34 + i * 55; g.fillStyle = r.pick(['#b9bec0', '#7a4a22', '#d8d2c0']); g.beginPath(); g.ellipse(x, 300, 23, 20, 0, Math.PI, 0); g.fill(); g.fillRect(x - 23, 298, 46, 20); } },
    () => { wall('#f3e6c6', '#c8a468'); for (let y = 100; y < 490; y += 78) { for (let x = 6; x < 500; x += 50) { const k = r.i(1, 3); for (let j = 0; j < k; j++) { B(r.pick(box), x, y - 19 - j * 19, 45, 18); B('rgba(255,255,255,.55)', x + 8, y - 15 - j * 19, 28, 8); } } shelf(y); } },
    () => { wall('#6b4a30', '#3a2618'); for (let y = 130; y < 490; y += 118) { for (let x = 30; x < 500; x += 58) { const k = r.i(0, 3); g.fillStyle = r.pick(['#d8a93c', '#b83a28', '#e6d3a4', '#8c5a30']); if (k === 0) { g.beginPath(); g.ellipse(x, y - 36, 19, 27, 0, 0, TAU); g.fill(); g.fillStyle = '#1b120c'; g.fillRect(x - 11, y - 44, 7, 4); g.fillRect(x + 4, y - 44, 7, 4); g.fillRect(x - 6, y - 24, 12, 3); } else if (k === 1) { g.beginPath(); g.moveTo(x, y - 74); g.lineTo(x + 24, y - 30); g.lineTo(x + 5, y); g.lineTo(x - 5, y); g.lineTo(x - 24, y - 30); g.fill(); } else if (k === 2) { g.beginPath(); g.ellipse(x, y - 11, 22, 11, 0, 0, TAU); g.fill(); g.fillRect(x - 12, y - 32, 24, 22); } else for (let j = 0; j < 4; j++) B(r.pick(kain), x - 20, y - 14 - j * 14, 40, 13); } shelf(y); } },
    () => { wall('#dfe3d8', '#a7ab98'); for (let y = 84; y < 490; y += 66) { for (let x = 4; x < 506; x += 17) { const h = r.r(24, 46); B(r.pick(['#c8372a', '#e8b93a', '#2f6f9f', '#f0ece0', '#4b8a4f', '#d97a2c', '#7c3f6a']), x, y - h, 14, h); B('rgba(255,255,255,.45)', x + 2, y - h * .65, 10, h * .25); } shelf(y); } },
    () => { wall('#f4f7f4', '#cfdcd6'); B('#2f8a6a', 0, 0, S, 52); B('#fff', 236, 8, 40, 36); B('#2f8a6a', 251, 11, 10, 30); B('#2f8a6a', 241, 21, 30, 10); for (let y = 140; y < 490; y += 72) { for (let x = 6; x < 500; x += 26) B(r.pick(['#ffffff', '#cfe6f2', '#f6d9c8', '#d8efd8', '#f0e08a']), x, y - r.r(22, 46), 22, 46); B('#b9c8c4', 0, y, S, 8); } },
    () => { wall('#7d4c34', '#4a2c20'); for (let y = 0; y < S; y += 26) for (let x = (y / 26 % 2) * 26 - 26; x < S; x += 52) { B(`rgba(${r() < .5 ? '255,190,140' : '0,0,0'},.12)`, x + 1, y + 1, 50, 24); } B('#22170f', 70, 90, 372, 120); g.fillStyle = '#f0dcae'; g.font = '900 58px Saira,sans-serif'; g.fillText('kopi & senja', 110, 170); B('#2f1d12', 0, 350, S, 162); B('#b98652', 0, 338, S, 14); for (let i = 0; i < 6; i++) { const x = 44 + i * 84; const d = g.createRadialGradient(x, 262, 3, x, 262, 54); d.addColorStop(0, 'rgba(255,226,160,1)'); d.addColorStop(.25, 'rgba(255,190,100,.5)'); d.addColorStop(1, 'rgba(255,170,80,0)'); g.fillStyle = d; g.fillRect(x - 54, 208, 108, 108); } },
  ];
  draw.forEach((f, i) => { g.save(); g.translate((i % 4) * S, (i >> 2) * S); g.beginPath(); g.rect(0, 0, S, S); g.clip(); f(); g.restore(); }); return fin(c, 0);
}
/** Ukiran sulur emas di atas prada hijau/merah untuk saka dan blandar. */
export function ukir(bg) {
  const S = 256, c = canvas(S), g = c.getContext('2d'); g.fillStyle = bg; g.fillRect(0, 0, S, S); g.lineCap = 'round';
  const sulur = (x, y, s, f) => { for (const [col, w, o] of [['#6b4310', 11, 2], ['#e2b145', 8, 0], ['#fbe39a', 2.5, -2]]) { g.strokeStyle = col; g.lineWidth = w * s; g.beginPath(); for (let i = 0; i <= 26; i++) { const t = i / 26 * 5.2, R = (40 - t * 6.5) * s; const X = x + f * Math.cos(t) * R + o, Y = y + Math.sin(t) * R + o; i ? g.lineTo(X, Y) : g.moveTo(X, Y); } g.stroke(); } };
  for (const [x, y] of [[64, 64], [192, 64], [64, 192], [192, 192]]) { sulur(x, y, 1, x < 128 ? 1 : -1); } for (const [x, y] of [[128, 0], [128, 128], [128, 256], [0, 0], [0, 128], [0, 256], [256, 0], [256, 128], [256, 256]]) for (let k = 0; k < 8; k++) { g.save(); g.translate(x, y); g.rotate(k * Math.PI / 4); g.fillStyle = k % 2 ? '#c9402e' : '#f0c65a'; g.beginPath(); g.ellipse(0, -15, 5, 13, 0, 0, TAU); g.fill(); g.restore(); }
  return fin(c, .9);
}
