// Semua tekstur dilukis dengan kode saat memuat: tidak ada berkas gambar dari luar.
import * as THREE from 'three';
import { fbm, noise, rng, sat, smooth, lerp } from './util.js';

export const T = {};
let ANISO = 4;
const mix3 = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];

/** fn(u,v,x,y) -> [r,g,b,height,rough]; hasil: map, normalMap, roughnessMap berulang */
function surface(name, S, fn, { bump = 2, rough = true, aniso } = {}) {
  const col = new Uint8Array(S * S * 4), h = new Float32Array(S * S), ro = rough ? new Uint8Array(S * S * 4) : null;
  for (let y = 0, i = 0; y < S; y++) for (let x = 0; x < S; x++, i++) {
    const c = fn(x / S, y / S, x, y);
    col[i * 4] = sat(c[0]) * 255; col[i * 4 + 1] = sat(c[1]) * 255; col[i * 4 + 2] = sat(c[2]) * 255; col[i * 4 + 3] = 255;
    h[i] = c[3] ?? 0;
    if (ro) { const r = sat(c[4] ?? 0.85) * 255; ro[i * 4] = 255; ro[i * 4 + 1] = r; ro[i * 4 + 2] = 0; ro[i * 4 + 3] = 255; }
  }
  const nm = new Uint8Array(S * S * 4), m = S - 1;
  for (let y = 0, i = 0; y < S; y++) for (let x = 0; x < S; x++, i++) {
    const dx = (h[y * S + ((x + 1) & m)] - h[y * S + ((x - 1) & m)]) * bump * S / 256, dy = (h[((y + 1) & m) * S + x] - h[((y - 1) & m) * S + x]) * bump * S / 256;
    const l = 1 / Math.hypot(dx, dy, 1);
    nm[i * 4] = (-dx * l * 0.5 + 0.5) * 255; nm[i * 4 + 1] = (-dy * l * 0.5 + 0.5) * 255; nm[i * 4 + 2] = (l * 0.5 + 0.5) * 255; nm[i * 4 + 3] = 255;
  }
  const mk = (d, srgb) => {
    const t = new THREE.DataTexture(d, S, S); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter;
    t.generateMipmaps = true; t.anisotropy = aniso ?? ANISO; if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; return t;
  };
  T[name] = { map: mk(col, true), normalMap: mk(nm), roughnessMap: ro && mk(ro), raw: col, size: S };
}

export function canvasTex(w, h, draw, { srgb = true, repeat = false, aniso = 8 } = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = aniso; return t;
}

export function* makeTextures(aniso = 8) {
  ANISO = aniso;
  const S = 512;
  // bata merah Bali: tipis, siar nyaris tanpa semen
  surface('brick', S, (u, v) => {
    const row = Math.floor(v * 16), bx = u * 6 + (row & 1) * 0.5, bi = Math.floor(bx) % 6;
    const fx = bx - Math.floor(bx), fy = v * 16 - row;
    const e = Math.min(smooth(0, 0.05, Math.min(fx, 1 - fx)), smooth(0, 0.13, Math.min(fy, 1 - fy)));
    const id = noise(bi * 7.3 + 3, row * 5.1), n = fbm(u * 32, v * 32, 3, 32), st = fbm(u * 5, v * 5, 4, 5);
    let c = mix3([0.46, 0.235, 0.165], [0.64, 0.355, 0.25], id * 0.7 + n * 0.4);
    c = mix3([0.33, 0.17, 0.12], c, 0.35 + e * 0.65);
    c = mix3(c, [0.26, 0.24, 0.17], smooth(0.56, 0.78, st) * 0.55);
    return [...c, e * 0.7 + n * 0.25, 0.86];
  }, { bump: 3 });
  yield;
  // paras: batu padas abu berukir halus
  surface('paras', S, (u, v) => {
    const row = Math.floor(v * 5), bx = u * 3 + (row & 1) * 0.5, fx = bx % 1, fy = (v * 5) % 1;
    const e = Math.min(smooth(0, 0.02, Math.min(fx, 1 - fx)), smooth(0, 0.035, Math.min(fy, 1 - fy)));
    const n = fbm(u * 24, v * 24, 4, 24), st = fbm(u * 4, v * 4, 4, 4), id = noise(Math.floor(bx) % 3 + 9, row + 4);
    let c = mix3([0.43, 0.42, 0.38], [0.63, 0.61, 0.55], n * 0.7 + id * 0.3);
    c = mix3([0.24, 0.24, 0.21], c, 0.3 + e * 0.7);
    c = mix3(c, [0.24, 0.29, 0.16], smooth(0.52, 0.76, st) * 0.6);
    return [...c, e * 0.5 + n * 0.6, 0.92];
  }, { bump: 3 });
  yield;
  // ukiran: pola sulur (patra) untuk pintu, panel, dan friz
  surface('carve', S, (u, v) => {
    const a = Math.sin(u * 25.13 + Math.sin(v * 12.57) * 1.6), b = Math.sin(v * 25.13 + Math.sin(u * 12.57) * 1.6);
    const r = Math.hypot(((u * 4) % 1) - 0.5, ((v * 4) % 1) - 0.5);
    const h = Math.abs(a * b) * 0.6 + smooth(0.32, 0.26, Math.abs(r - 0.28) * 4) * 0.5 + smooth(0.14, 0.08, r) * 0.6;
    const n = fbm(u * 32, v * 32, 3, 32), c = 0.45 + h * 0.5 + n * 0.12;
    return [c, c, c, h, 0.6 - h * 0.2];
  }, { bump: 5 });
  yield;
  // alang-alang
  surface('thatch', S, (u, v) => {
    const n = fbm(u * 90, v * 7, 3, 0), s = fbm(u * 64, v * 4, 3, 64), l = (v * 4) % 1, lay = smooth(0, 0.12, l);
    const k = noise(u * 256, v * 12, 256), c = mix3([0.31, 0.24, 0.15], [0.66, 0.54, 0.35], s * 0.65 + k * 0.4);
    return [...mix3([0.15, 0.11, 0.07], c, 0.4 + lay * 0.6), s * 0.8 + k * 0.6 + lay * 0.5 + n * 0.01, 0.97];
  }, { bump: 3.4 });
  // ijuk hitam untuk atap meru
  surface('ijuk', S, (u, v) => {
    const s = fbm(u * 64, v * 4, 3, 64), k = noise(u * 256, v * 10, 256), c = 0.045 + s * 0.07 + k * 0.05;
    return [c * 1.12, c, c * 0.9, s * 0.8 + k * 0.7, 0.93];
  }, { bump: 4 });
  yield;
  // genteng
  surface('tile', S, (u, v) => {
    const row = Math.floor(v * 8), x = u * 8 + (row & 1) * 0.5, fx = x % 1, fy = (v * 8) % 1;
    const w = Math.sin(fx * Math.PI), id = noise((Math.floor(x) % 8) * 3.7, row * 5.3), st = fbm(u * 5, v * 5, 4, 5), n = noise(u * 128, v * 128, 128);
    const e = smooth(0, 0.14, fy);
    let c = mix3([0.40, 0.21, 0.145], [0.61, 0.335, 0.225], id * 0.75 + n * 0.25);
    c = mix3(c, [0.24, 0.20, 0.15], smooth(0.45, 0.75, st) * 0.55);
    return [...mix3([0.13, 0.07, 0.05], c, (0.35 + e * 0.65) * (0.55 + w * 0.45)), w * 1.3 + (1 - fy) * 0.9 * e, 0.8];
  }, { bump: 3 });
  yield;
  surface('wood', S, (u, v) => {
    const g = fbm(u * 4, v * 40, 4, 0) * 0 + fbm(u * 3, v * 48, 3, 0), w = Math.sin((v * 8 + fbm(u * 3, v * 8, 3, 8) * 1.4) * 9), p = (v * 8) % 1;
    const e = smooth(0, 0.03, Math.min(p, 1 - p)), n = noise(u * 16, v * 256, 0);
    return [...mix3([0.24, 0.13, 0.07], [0.52, 0.32, 0.18], w * 0.18 + 0.35 + n * 0.35).map((c) => c * (0.45 + e * 0.55)), e * 0.6 + n * 0.4 + g * 0, 0.66];
  }, { bump: 2 });
  surface('plaster', S, (u, v) => {
    const n = fbm(u * 24, v * 24, 4, 24), st = fbm(u * 3, v * 6, 5, 3), dr = fbm(u * 24, v * 2, 3, 24);
    const c = 0.86 + n * 0.12 - smooth(0.5, 0.8, st) * 0.07 - smooth(0.6, 0.9, dr) * 0.06;
    return [c, c * 0.985, c * 0.95, n * 0.5, 0.88];
  }, { bump: 1.2 });
  yield;
  // aspal
  surface('asphalt', S, (u, v) => {
    const n = noise(u * 256, v * 256, 256), m = fbm(u * 6, v * 6, 4, 6), k = noise(u * 128 + 5, v * 128, 128);
    const cr = Math.abs(fbm(u * 5 + 3, v * 5, 5, 5) - 0.5), crack = smooth(0.012, 0.0, cr) * smooth(0.5, 0.62, fbm(u * 2, v * 2, 2, 2));
    const c = 0.175 + n * 0.075 + (m - 0.5) * 0.09 + (k > 0.86 ? 0.06 : 0) - crack * 0.1;
    return [c * 1.0, c * 0.99, c * 0.97, n * 0.7 - crack * 2, 0.93 - (1 - m) * 0.08];
  }, { bump: 0.55 });
  // trotoar paving
  surface('paving', S, (u, v) => {
    const row = Math.floor(v * 8), x = u * 4 + (row & 1) * 0.5, fx = x % 1, fy = (v * 8) % 1, e = Math.min(smooth(0, 0.04, Math.min(fx, 1 - fx)), smooth(0, 0.08, Math.min(fy, 1 - fy)));
    const id = noise((Math.floor(x) % 4) * 5.7, row * 3.3), n = fbm(u * 48, v * 48, 3, 48), st = fbm(u * 3, v * 3, 4, 3);
    let c = mix3([0.40, 0.38, 0.35], [0.60, 0.57, 0.52], id * 0.6 + n * 0.4); if (id > 0.66) c = mix3(c, [0.55, 0.32, 0.24], 0.45);
    return [...mix3([0.17, 0.17, 0.14], mix3(c, [0.3, 0.32, 0.22], smooth(0.55, 0.8, st) * 0.5), e), e * 0.7 + n * 0.3, 0.9];
  }, { bump: 2.2 });
  yield;
  surface('grass', S, (u, v) => {
    const n = fbm(u * 40, v * 40, 4, 40), b = noise(u * 256, v * 128, 256), m = fbm(u * 6, v * 6, 4, 6);
    return [...mix3(mix3([0.11, 0.17, 0.045], [0.31, 0.40, 0.12], n * 0.7 + b * 0.35), [0.40, 0.37, 0.19], smooth(0.52, 0.8, m) * 0.6), n + b * 0.7, 0.95];
  }, { bump: 2 });
  surface('sand', S, (u, v) => {
    const n = noise(u * 256, v * 256, 256), r = Math.sin((v * 14 + fbm(u * 4, v * 4, 3, 4) * 2.4) * 6.283) * 0.5 + 0.5, m = fbm(u * 5, v * 5, 4, 5);
    return [...mix3([0.66, 0.59, 0.47], [0.86, 0.79, 0.66], n * 0.4 + m * 0.5 + r * 0.08), r * 0.35 + n * 0.3 + m, 0.95];
  }, { bump: 1.5 });
  yield;
  surface('rock', S, (u, v) => {
    const s = fbm(u * 3, v * 14, 5, 0) * 0 + fbm(u * 4, v * 8, 5, 4), n = fbm(u * 16, v * 16, 5, 16), r = Math.abs(fbm(u * 6, v * 6, 5, 6) - 0.5) * 2;
    return [...mix3([0.27, 0.25, 0.21], [0.66, 0.61, 0.51], s * 0.55 + n * 0.45).map((c) => c * (0.55 + smooth(0, 0.22, r) * 0.45)), n * 1.4 + smooth(0, 0.2, r), 0.95];
  }, { bump: 5 });
  surface('dirt', S, (u, v) => {
    const n = fbm(u * 20, v * 20, 5, 20), p = noise(u * 90, v * 90, 90);
    return [...mix3([0.27, 0.19, 0.12], [0.49, 0.37, 0.25], n * 0.8 + (p > 0.8 ? 0.35 : 0)), n + (p > 0.8 ? 0.5 : 0), 0.96];
  }, { bump: 2.4 });
  yield;
  // beton bilik kaca toko dan pintu gulung
  surface('metal', 256, (u, v) => { const r = Math.sin(v * 6.283 * 16) * 0.5 + 0.5, n = fbm(u * 8, v * 8, 3, 8), c = 0.6 + r * 0.18 + n * 0.1; return [c, c, c, r * 1.2, 0.45 + n * 0.2]; }, { bump: 3 });
  surface('bamboo', 256, (u, v) => {
    const k = (u * 8) % 1, w = Math.sin(k * Math.PI), nd = smooth(0.04, 0.0, Math.abs(((v * 2 + noise(Math.floor(u * 8) * 3, 1)) % 1) - 0.5)), n = noise(u * 256, v * 8, 256);
    return [...mix3([0.42, 0.31, 0.15], [0.80, 0.66, 0.40], w * 0.75 + n * 0.2).map((c) => c * (1 - nd * 0.4)), w * 1.5 + nd * 0.4, 0.6];
  }, { bump: 3 });
  surface('bark', 256, (u, v) => {
    const r = (v * 10 + noise(u * 6, v * 10, 0) * 0.35) % 1, n = fbm(u * 16, v * 16, 4, 16);
    return [...mix3([0.29, 0.24, 0.19], [0.56, 0.49, 0.40], n * 0.7 + r * 0.3).map((c) => c * (0.6 + smooth(0, 0.15, r) * 0.4)), n * 0.8 + r, 0.95];
  }, { bump: 3 });
  yield;
  leafTextures(); fabricArray(); decals();
}

function leafTextures() {
  const r = rng(5);
  // pelepah kelapa: anak daun di dua sisi tulang (u melintang, v memanjang)
  T.frond = canvasTex(256, 512, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    for (let i = 0; i < 120; i++) for (const s of [-1, 1]) {
      const y = h * (1 - i / 120) - 2, t = i / 120, L = w * 0.49 * Math.min(1, 0.45 + t * 2.4) * Math.pow(1 - t * t * 0.86, 0.7);
      const cl = 62 + r() * 46, br = r() < 0.06;
      g.strokeStyle = br ? `rgb(${130 + r() * 40},${115 + r() * 30},50)` : `rgb(${cl * 0.78},${cl * 1.28},${cl * 0.32})`; g.lineWidth = 3.1; g.beginPath(); g.moveTo(w / 2, y); g.quadraticCurveTo(w / 2 + s * L * 0.6, y - 12, w / 2 + s * L, y - 34 + r() * 9); g.stroke();
    }
    g.strokeStyle = '#a8a058'; g.lineWidth = 6; g.beginPath(); g.moveTo(w / 2, h); g.lineTo(w / 2, 8); g.stroke();
  });
  const cluster = (name, n, leaf, bg) => { T[name] = canvasTex(256, 256, (g, w) => { g.clearRect(0, 0, w, w); for (let i = 0; i < n; i++) { const a = r() * 6.283, d = Math.sqrt(r()) * w * 0.38; g.save(); g.translate(w / 2 + Math.cos(a) * d, w / 2 + Math.sin(a) * d); g.rotate(a + (r() - 0.5) * 1.6); leaf(g, i / n); g.restore(); } }); };
  const oval = (g, L, W, c) => { g.fillStyle = c; g.beginPath(); g.moveTo(-L / 2, 0); g.quadraticCurveTo(0, -W, L / 2, 0); g.quadraticCurveTo(0, W, -L / 2, 0); g.fill(); g.strokeStyle = 'rgba(220,235,150,.25)'; g.lineWidth = 1; g.beginPath(); g.moveTo(-L / 2, 0); g.lineTo(L / 2, 0); g.stroke(); };
  cluster('leaf', 130, (g, t) => { const c = 40 + t * 62 + r() * 18; oval(g, 40, 11, `rgb(${c * 0.72},${c * 1.18},${c * 0.36})`); });
  cluster('frangi', 74, (g, t) => {
    if (t > 0.62 && r() < 0.62) { for (let k = 0; k < 5; k++) { g.rotate(1.2566); g.fillStyle = '#fffaf0'; g.beginPath(); g.ellipse(9, 0, 10, 6, 0.3, 0, 7); g.fill(); g.fillStyle = 'rgba(255,196,40,.8)'; g.beginPath(); g.ellipse(4, 0, 5, 3, 0.3, 0, 7); g.fill(); } } else { const c = 52 + t * 60; oval(g, 66, 15, `rgb(${c * 0.72},${c * 1.22},${c * 0.4})`); }
  });
  cluster('bougain', 190, (g, t) => { if (t < 0.4) { const c = 45 + r() * 45; oval(g, 26, 8, `rgb(${c * 0.75},${c * 1.2},${c * 0.4})`); } else oval(g, 22, 11, `rgb(${195 + r() * 50},${20 + r() * 50},${105 + r() * 60})`); });
  cluster('hibis', 120, (g, t) => { if (t > 0.86) { for (let k = 0; k < 5; k++) { g.rotate(1.2566); g.fillStyle = `rgb(${215 + r() * 30},${28 + r() * 20},35)`; g.beginPath(); g.ellipse(11, 0, 12, 9, 0, 0, 7); g.fill(); } g.fillStyle = '#ffd23a'; g.fillRect(0, -2, 13, 4); } else { const c = 44 + t * 48; oval(g, 32, 12, `rgb(${c * 0.62},${c * 1.18},${c * 0.36})`); } });
  T.banana = canvasTex(128, 512, (g, w, h) => {
    g.clearRect(0, 0, w, h); const gr = g.createLinearGradient(0, 0, w, 0); gr.addColorStop(0, '#5f8f2c'); gr.addColorStop(0.5, '#98bf4a'); gr.addColorStop(1, '#55842a'); g.fillStyle = gr;
    g.beginPath(); g.moveTo(w / 2, h); g.bezierCurveTo(-w * 0.12, h * 0.8, -w * 0.02, h * 0.15, w / 2, 0); g.bezierCurveTo(w * 1.02, h * 0.15, w * 1.12, h * 0.8, w / 2, h); g.fill();
    g.strokeStyle = 'rgba(60,95,25,.45)'; g.lineWidth = 1.5; for (let i = 0; i < 80; i++) { g.beginPath(); g.moveTo(w / 2, h - i * 6.4); g.lineTo(0, h - i * 6.4 - 22); g.moveTo(w / 2, h - i * 6.4); g.lineTo(w, h - i * 6.4 - 22); g.stroke(); }
    g.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 16; i++) { const y = r() * h, s = r() < 0.5 ? 0 : w; g.beginPath(); g.moveTo(s, y); g.lineTo(s ? w * 0.62 : w * 0.38, y + 24); g.lineTo(s, y + 7); g.fill(); }
    g.globalCompositeOperation = 'source-over'; g.fillStyle = '#c9dc86'; g.fillRect(w / 2 - 3, 6, 6, h);
  });
  // daun janur untuk penjor dan hiasan
  T.janur = canvasTex(128, 256, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    for (let i = 0; i < 24; i++) { const x = 8 + r() * (w - 16), L = h * (0.55 + r() * 0.42), c = r(); g.strokeStyle = c < 0.55 ? '#efe3a0' : c < 0.85 ? '#d7bf5c' : '#a7b44e'; g.lineWidth = 3 + r() * 3; g.beginPath(); g.moveTo(w / 2 + (x - w / 2) * 0.4, 0); g.quadraticCurveTo(x, L * 0.5, x + (r() - 0.5) * 16, L); g.stroke(); }
    g.fillStyle = '#e7cf76'; for (let i = 0; i < 5; i++) { g.save(); g.translate(w / 2, 26 + i * 38); g.rotate(0.785); g.fillRect(-11, -11, 22, 22); g.restore(); }
  });
  T.rice = canvasTex(128, 128, (g, w, h) => { g.clearRect(0, 0, w, h); for (let i = 0; i < 46; i++) { const x = w * (0.2 + r() * 0.6), c = 105 + r() * 75; g.strokeStyle = `rgb(${c * 0.72},${c * 1.05},${c * 0.26})`; g.lineWidth = 2.6; g.beginPath(); g.moveTo(w / 2 + (x - w / 2) * 0.35, h); g.quadraticCurveTo(x, h * 0.45, x + (x - w / 2) * 0.75, 4 + r() * 42); g.stroke(); } });
  T.blade = canvasTex(128, 64, (g, w, h) => { g.clearRect(0, 0, w, h); for (let i = 0; i < 50; i++) { const x = 6 + r() * (w - 12), c = 62 + r() * 68; g.strokeStyle = `rgb(${c * 0.82},${c * 1.12},${c * 0.32})`; g.lineWidth = 2.6; g.beginPath(); g.moveTo(x, h); g.quadraticCurveTo(x, h * 0.4, x + (r() - 0.5) * 26, 4 + r() * 28); g.stroke(); } });
}

export const FAB = { plain: 0, endek: 1, prada: 2, poleng: 3, lace: 4, denim: 5, skin: 6, hair: 7, leather: 8, batik: 9, stone: 10, tropis: 11 };
function fabricArray() {
  const S = 128, n = 12, d = new Uint8Array(S * S * 4 * n), r = rng(12);
  const c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d', { willReadFrequently: true });
  const gray = (v) => { const k = Math.round(v * 255); return `rgb(${k},${k},${k})`; };
  const speck = (a, b, k = 1) => { for (let y = 0; y < S; y += k) for (let x = 0; x < S; x += k) { g.fillStyle = gray(a + r() * b); g.fillRect(x, y, k, k); } };
  const P = [
    () => speck(0.93, 0.07),
    () => { g.fillStyle = gray(0.62); g.fillRect(0, 0, S, S); for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) for (let i = 0; i < 4; i++) { g.strokeStyle = gray([1, 0.35, 0.9, 0.5][i]); g.lineWidth = 2.5; const s = 14 - i * 4, X = x * 32 + 16, Y = y * 32 + 16; g.beginPath(); g.moveTo(X, Y - s); g.lineTo(X + s, Y); g.lineTo(X, Y + s); g.lineTo(X - s, Y); g.closePath(); g.stroke(); } },
    () => { g.fillStyle = gray(0.5); g.fillRect(0, 0, S, S); g.strokeStyle = '#ffe9a0'; g.fillStyle = '#ffdf80'; for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { const X = x * 32 + 16, Y = y * 32 + 16; g.lineWidth = 2; for (let k = 0; k < 4; k++) { g.beginPath(); g.ellipse(X + Math.cos(k * 1.57) * 7, Y + Math.sin(k * 1.57) * 7, 6, 3.5, k * 1.57, 0, 7); g.stroke(); } g.beginPath(); g.arc(X, Y, 2.5, 0, 7); g.arc(X + 16, Y + 16, 3.5, 0, 7); g.fill(); } },
    () => { for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { g.fillStyle = (x + y) & 1 ? '#f2f0ea' : '#131313'; g.fillRect(x * 32, y * 32, 32, 32); } },
    () => { speck(0.86, 0.06); g.strokeStyle = '#fff'; for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { const X = x * 32 + 16 * (y & 1), Y = y * 32 + 16; g.lineWidth = 1.6; for (let k = 0; k < 5; k++) { g.beginPath(); g.ellipse(X + Math.cos(k * 1.256) * 6, Y + Math.sin(k * 1.256) * 6, 5, 3, k * 1.256, 0, 7); g.stroke(); } } },
    () => { speck(0.72, 0.2); g.globalAlpha = 0.25; for (let i = -S; i < S; i += 3) { g.strokeStyle = '#fff'; g.beginPath(); g.moveTo(i, 0); g.lineTo(i + S, S); g.stroke(); } g.globalAlpha = 1; },
    () => speck(0.95, 0.05, 2),
    () => { for (let x = 0; x < S; x++) { g.fillStyle = gray(0.55 + r() * 0.45); g.fillRect(x, 0, 1, S); } },
    () => speck(0.8, 0.18, 2),
    () => { g.fillStyle = gray(0.45); g.fillRect(0, 0, S, S); g.strokeStyle = gray(0.98); g.lineWidth = 3; for (let i = -4; i < 8; i++) for (let k = 0; k < 8; k++) { g.beginPath(); g.arc(i * 24 + k * 16, k * 16 + 8, 7, 0.6, 3.9); g.stroke(); } },
    () => speck(0.55, 0.4, 2),
    () => { g.fillStyle = gray(0.88); g.fillRect(0, 0, S, S); for (let i = 0; i < 9; i++) { const X = (i % 3) * 42 + 20, Y = Math.floor(i / 3) * 42 + 20; g.fillStyle = ['#3d7d4d', '#ff8a5c', '#ffd35c'][i % 3]; for (let k = 0; k < 6; k++) { g.beginPath(); g.ellipse(X + Math.cos(k * 1.047) * 9, Y + Math.sin(k * 1.047) * 9, 9, 3.6, k * 1.047, 0, 7); g.fill(); } } },
  ];
  P.forEach((f, i) => { g.globalAlpha = 1; g.clearRect(0, 0, S, S); f(); d.set(g.getImageData(0, 0, S, S).data, i * S * S * 4); });
  const t = new THREE.DataArrayTexture(d, S, S, n); t.colorSpace = THREE.SRGBColorSpace; t.format = THREE.RGBAFormat; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true;
  T.fabric = t;
}

function decals() {
  T.glow = canvasTex(128, 128, (g, w) => { const q = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); q.addColorStop(0, 'rgba(255,255,255,1)'); q.addColorStop(0.25, 'rgba(255,255,255,.42)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, w, w); });
  T.smoke = canvasTex(128, 128, (g, w) => { const im = g.createImageData(w, w); for (let y = 0; y < w; y++) for (let x = 0; x < w; x++) { const d = Math.hypot(x / w - 0.5, y / w - 0.5) * 2, a = sat(1 - d) * smooth(0.25, 0.75, fbm(x / 18, y / 18, 4) + (1 - d) * 0.25), i = (y * w + x) * 4; im.data[i] = im.data[i + 1] = im.data[i + 2] = 255; im.data[i + 3] = a * 255; } g.putImageData(im, 0, 0); });
  // canang sari dilihat dari atas
  T.canang = canvasTex(128, 128, (g, w) => {
    g.fillStyle = '#7c9440'; g.fillRect(6, 6, w - 12, w - 12); g.fillStyle = '#c4cf7a'; g.fillRect(14, 14, w - 28, w - 28);
    const r = rng(3), q = (x, y, c) => { for (let i = 0; i < 26; i++) { g.fillStyle = c; g.beginPath(); g.ellipse(x + (r() - 0.5) * 38, y + (r() - 0.5) * 38, 8, 5, r() * 6, 0, 7); g.fill(); } };
    q(w * 0.7, w / 2, '#fbf8ef'); q(w / 2, w * 0.7, '#d8323a'); q(w * 0.3, w / 2, '#f5c52c'); q(w / 2, w * 0.3, '#5a62c8'); g.fillStyle = '#4e7a2c'; g.beginPath(); g.arc(w / 2, w / 2, 11, 0, 7); g.fill();
  });
}

// ---------- papan nama (nama usaha rekaan) ----------
export const SIGNS = [
  ['Warung Bu Made', 'Nasi campur Bali', '#c8252c', '#fff6dc'], ['Batagor Kang Asep', 'Asli rasa Bandung', '#f2b705', '#7a1410'],
  ['Kopi Kintamani', 'Seduh manual', '#3a2418', '#f1dcb6'], ['Rental Skuter Nyoman', 'Harian · mingguan', '#0e7c86', '#ffffff'],
  ['Laundry Kiloan Melati', 'Sehari selesai', '#ffffff', '#1a62a8'], ['Sekolah Selancar Ombak', 'Pemula sampai jago', '#ff7a3c', '#fff8e8'],
  ['Money Changer Resmi', 'No commission', '#1d6b3b', '#fff2a8'], ['Babi Guling Men Tut', 'Buka jam 9 pagi', '#8c1d18', '#ffe7a6'],
  ['Spa Bunga Jepun', 'Pijat · lulur · boreh', '#f7e9df', '#8d3b62'], ['Mangkuk Buah Canggu', 'Smoothie bowl', '#ff5c8a', '#fffbe6'],
  ['Toko Sari Merta', 'Sembako & canang', '#20518f', '#ffffff'], ['Mart 24', 'Minimarket', '#e23b2e', '#ffffff'],
  ['Kain Endek Ibu Ayu', 'Kamen · saput · udeng', '#5b1f5e', '#ffd98a'], ['Galeri Lukis Batuan', 'Seni lukis Bali', '#2b2b28', '#e9c46a'],
  ['Ukir Kayu Mas', 'Topeng & patung', '#6a3b16', '#ffe3b0'], ['Seblak Teh Neneng', 'Bandung pisan', '#d62246', '#ffffff'],
  ['Hotel Pantai Kencana', 'Kamar tersedia', '#0b3c49', '#f3d9a4'], ['Klinik Usada', '24 jam', '#ffffff', '#138a5a'],
  ['Bengkel Pak Ketut', 'Tambal ban · oli', '#1f1f1f', '#ffd400'], ['Sate Lilit Segara', 'Ikan segar', '#0f6e8c', '#fff3c4'],
  ['Studio Tato Karang', 'Walk-in welcome', '#121212', '#f0f0f0'], ['Penginapan Umah Uma', 'Homestay', '#46632b', '#fff8dd'],
  ['Es Kelapa Muda', 'Rp15.000', '#2f8f3a', '#ffffff'], ['Pasar Seni', 'Oleh-oleh Bali', '#b5471b', '#ffeebb'],
];
export const PLACES = [
  ['ᬓᬸᬢ', 'KUTA'], ['ᬤᬾᬦ᭄ᬧᬲᬃ', 'DENPASAR'], ['ᬉᬩᬸᬤ᭄', 'UBUD'], ['ᬲᬦᬸᬃ', 'SANUR'], ['ᬩᬮᬶ', 'BALI'], ['ᬧᬸᬭ', 'PURA'],
];
export function makeSigns() {
  // atlas 4 x 8 (sel 512x256): 24 usaha + 6 tempat + 2 cadangan
  T.signs = canvasTex(2048, 2048, (g) => {
    SIGNS.forEach(([a, b, bg, fg], i) => {
      const x = (i % 4) * 512, y = Math.floor(i / 4) * 256; g.fillStyle = bg; g.fillRect(x, y, 512, 256); g.strokeStyle = fg; g.lineWidth = 6; g.strokeRect(x + 12, y + 12, 488, 232);
      g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle'; let s = 78; do { g.font = `${s}px "Lilita One", sans-serif`; s -= 3; } while (g.measureText(a).width > 450);
      g.fillText(a, x + 256, y + 110); g.font = '500 34px "Outfit Variable", sans-serif'; g.fillText(b, x + 256, y + 190);
    });
    PLACES.forEach(([ak, la], k) => {
      const i = 24 + k, x = (i % 4) * 512, y = Math.floor(i / 4) * 256; g.fillStyle = '#0f5a3c'; g.fillRect(x, y, 512, 256); g.strokeStyle = '#fff'; g.lineWidth = 6; g.strokeRect(x + 10, y + 10, 492, 236);
      g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '600 84px "Noto Sans Balinese"'; g.fillText(ak, x + 256, y + 84); g.font = '700 62px "Outfit Variable", sans-serif'; g.fillText(la, x + 256, y + 192);
    });
    g.fillStyle = '#f4d23c'; g.fillRect(1024, 1792, 512, 256); g.fillStyle = '#111'; g.font = '700 64px "Outfit Variable"'; g.fillText('HATI-HATI', 1280, 1880); g.font = '600 40px "Outfit Variable"'; g.fillText('Banyak monyet', 1280, 1960);
    g.fillStyle = '#fff'; g.fillRect(1536, 1792, 512, 256); g.fillStyle = '#b3121d'; g.font = '700 50px "Outfit Variable"'; g.fillText('WAJIB BERKAIN', 1792, 1870); g.fillStyle = '#222'; g.font = '500 34px "Outfit Variable"'; g.fillText('Pakai kamen & selendang', 1792, 1945);
  });
}
export const signUV = (i) => { const c = i % 4, r = Math.floor(i / 4); return [c / 4, 1 - (r + 1) / 8, (c + 1) / 4, 1 - r / 8]; };
