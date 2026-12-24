// Semua tekstur digambar di kanvas: tanpa berkas aset.
import * as THREE from 'three';
import { rng } from '../util.js';

const cache = new Map();
let maxAniso = 4;
export const setAniso = (v) => { maxAniso = v; };

export function canvasTex(w, h, draw, { repeat = true, srgb = true, key } = {}) {
  if (key && cache.has(key)) return cache.get(key);
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = maxAniso;
  if (key) cache.set(key, t);
  return t;
}

function speckle(g, w, h, r, n, alpha, size = 2) {
  for (let i = 0; i < n; i++) {
    const v = r() < 0.5 ? 0 : 255;
    g.fillStyle = `rgba(${v},${v},${v},${r() * alpha})`;
    g.fillRect(r() * w, r() * h, size, size);
  }
}

export const asphalt = () => canvasTex(256, 256, (g, w, h) => {
  const r = rng(11);
  g.fillStyle = '#56565a';
  g.fillRect(0, 0, w, h);
  speckle(g, w, h, r, 5000, 0.16);
}, { key: 'asphalt' });

export const paving = () => canvasTex(256, 256, (g, w, h) => {
  const r = rng(12);
  for (let y = 0; y < 8; y++) {
    for (let x = 0; x < 8; x++) {
      const v = 176 + r() * 34;
      g.fillStyle = `rgb(${v},${v * 0.93},${v * 0.84})`;
      g.fillRect(x * 32, y * 32, 32, 32);
    }
  }
  g.strokeStyle = 'rgba(60,45,35,.45)';
  g.lineWidth = 2;
  for (let i = 0; i <= 8; i++) {
    g.beginPath(); g.moveTo(i * 32, 0); g.lineTo(i * 32, h); g.stroke();
    g.beginPath(); g.moveTo(0, i * 32); g.lineTo(w, i * 32); g.stroke();
  }
  speckle(g, w, h, r, 2500, 0.12);
}, { key: 'paving' });

export const ground = () => canvasTex(256, 256, (g, w, h) => {
  const r = rng(13);
  g.fillStyle = '#e8e8e8';
  g.fillRect(0, 0, w, h);
  for (let i = 0; i < 1800; i++) {
    const v = 160 + r() * 95;
    g.fillStyle = `rgba(${v},${v},${v},.55)`;
    g.fillRect(r() * w, r() * h, 2 + r() * 3, 2 + r() * 5);
  }
}, { key: 'ground' });

// Batu andesit candi: balok bersusun dengan pahatan acak.
export const andesit = () => canvasTex(512, 512, (g, w, h) => {
  const r = rng(14);
  g.fillStyle = '#8d8a84';
  g.fillRect(0, 0, w, h);
  for (let y = 0; y < 16; y++) {
    let x = -r() * 40;
    while (x < w) {
      const bw = 34 + r() * 44;
      const v = 120 + r() * 60;
      g.fillStyle = `rgb(${v},${v * 0.97},${v * 0.92})`;
      g.fillRect(x + 1, y * 32 + 1, bw - 2, 30);
      if (r() < 0.22) {
        g.fillStyle = 'rgba(40,36,30,.35)';
        g.beginPath();
        g.arc(x + bw / 2, y * 32 + 16, 4 + r() * 7, 0, Math.PI * 2);
        g.fill();
      }
      x += bw;
    }
  }
  speckle(g, w, h, r, 9000, 0.22);
}, { key: 'andesit' });

// Panel relief: siluet tokoh dan pohon, untuk dinding candi.
export const relief = () => canvasTex(512, 256, (g, w, h) => {
  const r = rng(15);
  g.fillStyle = '#8b877f';
  g.fillRect(0, 0, w, h);
  for (let p = 0; p < 4; p++) {
    const x0 = p * 128;
    g.fillStyle = '#6f6b64';
    g.fillRect(x0 + 8, 30, 112, 196);
    for (let i = 0; i < 4; i++) {
      const x = x0 + 24 + i * 26 + r() * 8;
      const top = 70 + r() * 60;
      g.fillStyle = `rgb(${165 + r() * 25},${158 + r() * 25},${145 + r() * 25})`;
      g.beginPath(); g.arc(x, top, 10, 0, 7); g.fill();
      g.beginPath();
      g.moveTo(x - 6, top + 9); g.lineTo(x + 7, top + 9);
      g.lineTo(x + 13, 222); g.lineTo(x - 12, 222); g.fill();
      if (r() < 0.4) {
        g.beginPath(); g.arc(x, top - 26, 14, 0, 7); g.fill();
      }
    }
    g.strokeStyle = '#b3ad9f';
    g.lineWidth = 6;
    g.strokeRect(x0 + 6, 28, 116, 200);
  }
  speckle(g, w, h, r, 5000, 0.2);
}, { key: 'relief' });

export const genteng = () => canvasTex(128, 128, (g, w, h) => {
  g.fillStyle = '#e9e4df';
  g.fillRect(0, 0, w, h);
  for (let y = 0; y < 8; y++) {
    for (let x = -1; x < 8; x++) {
      const ox = (y % 2) * 8;
      g.fillStyle = 'rgba(70,30,10,.28)';
      g.beginPath();
      g.ellipse(x * 16 + ox + 8, y * 16 + 14, 8, 5, 0, 0, Math.PI);
      g.fill();
      g.fillStyle = 'rgba(70,30,10,.18)';
      g.fillRect(x * 16 + ox, y * 16, 2, 16);
    }
  }
}, { key: 'genteng' });

export const bata = () => canvasTex(128, 128, (g, w, h) => {
  const r = rng(16);
  g.fillStyle = '#c9bfb2';
  g.fillRect(0, 0, w, h);
  for (let y = 0; y < 8; y++) {
    for (let x = -1; x < 4; x++) {
      const v = r() * 30;
      g.fillStyle = `rgb(${165 + v},${80 + v * 0.6},${55 + v * 0.4})`;
      g.fillRect(x * 32 + (y % 2) * 16 + 1, y * 16 + 1, 30, 14);
    }
  }
}, { key: 'bata' });

// Fasad: 4x4 jendela per ubin 12m x 12.8m. Dua peta: warna dan pendar malam.
export function facade(kind) {
  const draw = (emissive) => (g, w, h) => {
    const r = rng(100 + kind * 7);
    g.fillStyle = emissive ? '#000' : '#f2efe9';
    g.fillRect(0, 0, w, h);
    if (!emissive) speckle(g, w, h, rng(5), 2500, 0.07);
    for (let y = 0; y < 4; y++) {
      for (let x = 0; x < 4; x++) {
        const px = x * 128, py = y * 128;
        const lit = r() < 0.5;
        const warm = r() < 0.75 ? '#ffc56b' : '#d8ecff';
        const wx = px + (kind === 1 ? 14 : 30), wy = py + 30;
        const ww = kind === 1 ? 100 : 68, wh = kind === 2 ? 80 : 66;
        if (!emissive) {
          g.fillStyle = 'rgba(0,0,0,.18)';
          g.fillRect(px, py + 118, 128, 8);
          g.fillStyle = kind === 2 ? '#7a5236' : '#d8d3ca';
          g.fillRect(wx - 6, wy - 6, ww + 12, wh + 12);
        }
        g.fillStyle = emissive ? (lit ? warm : '#000') : '#33424c';
        g.fillRect(wx, wy, ww, wh);
        g.fillStyle = emissive ? '#000' : (kind === 2 ? '#5b3d28' : '#b9b4ab');
        g.fillRect(wx + ww / 2 - 3, wy, 6, wh);
        g.fillRect(wx, wy + wh * 0.34, ww, 5);
        if (kind === 2 && !emissive) {
          g.fillStyle = 'rgba(122,82,54,.7)';
          for (let i = 0; i < 6; i++) g.fillRect(wx, wy + wh * 0.4 + i * 8, ww, 3);
        }
      }
    }
  };
  return {
    map: canvasTex(512, 512, draw(false), { key: 'fac' + kind }),
    emissive: canvasTex(512, 512, draw(true), { key: 'facE' + kind }),
  };
}

// Etalase ruko lantai dasar.
export function shopfront() {
  const draw = (emissive) => (g, w, h) => {
    const r = rng(77);
    g.fillStyle = emissive ? '#000' : '#cfc8bd';
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 2; i++) {
      const x = i * 256;
      if (emissive) {
        const gr = g.createLinearGradient(0, 70, 0, h);
        gr.addColorStop(0, '#ffdca0');
        gr.addColorStop(1, '#7a5326');
        g.fillStyle = gr;
      } else g.fillStyle = '#4a4440';
      g.fillRect(x + 20, 70, 216, 186);
      // rak berisi barang dengan warna tenang
      const tones = ['#8c4a32', '#b9914f', '#3f6356', '#6d5a7a', '#c9b998', '#7a6650'];
      for (let row = 0; row < 3; row++) {
        const y = 122 + row * 44;
        g.fillStyle = emissive ? '#000' : '#2a231e';
        g.fillRect(x + 28, y + 24, 200, 5);
        for (let k = 0; k < 9; k++) {
          const hh = 10 + r() * 14;
          g.fillStyle = emissive ? `rgba(40,20,0,${0.25 + r() * 0.35})` : tones[Math.floor(r() * tones.length)];
          g.fillRect(x + 32 + k * 22, y + 24 - hh, 13, hh);
        }
      }
      g.fillStyle = emissive ? '#000' : '#2e2a27';
      g.fillRect(x + 124, 70, 8, 186);
      g.fillStyle = emissive ? '#000' : '#8a8178';
      g.fillRect(x, 40, 256, 30);
    }
  };
  return {
    map: canvasTex(512, 256, draw(false), { key: 'shop' }),
    emissive: canvasTex(512, 256, draw(true), { key: 'shopE' }),
  };
}

export function sign(text, { bg = '#f0c23c', fg = '#2a1b10', w = 512, h = 128, sub } = {}) {
  return canvasTex(w, h, (g) => {
    g.fillStyle = bg;
    g.fillRect(0, 0, w, h);
    g.strokeStyle = fg;
    g.lineWidth = 6;
    g.strokeRect(8, 8, w - 16, h - 16);
    g.fillStyle = fg;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    let size = sub ? h * 0.46 : h * 0.58;
    do {
      g.font = `900 ${size}px "Saira Extra Condensed", "Arial Narrow", sans-serif`;
      size -= 2;
    } while (g.measureText(text).width > w - 40 && size > 12);
    g.fillText(text, w / 2, sub ? h * 0.4 : h * 0.54);
    if (sub) {
      g.font = `600 ${h * 0.2}px "Saira Condensed", sans-serif`;
      g.fillText(sub, w / 2, h * 0.76);
    }
  }, { repeat: false, key: `sign:${text}:${bg}:${sub || ''}` });
}

// Kain batik: kawung, parang, truntum.
export function batik(kind, base = '#5a3418', ink = '#e7c98f') {
  return canvasTex(128, 128, (g, w, h) => {
    g.fillStyle = base;
    g.fillRect(0, 0, w, h);
    g.strokeStyle = g.fillStyle = ink;
    g.lineWidth = 3;
    if (kind === 'kawung') {
      for (let y = 0; y <= 4; y++) {
        for (let x = 0; x <= 4; x++) {
          for (let a = 0; a < 4; a++) {
            g.save();
            g.translate(x * 32, y * 32);
            g.rotate((a * Math.PI) / 2 + Math.PI / 4);
            g.beginPath();
            g.ellipse(12, 0, 10, 5, 0, 0, 7);
            g.stroke();
            g.restore();
          }
        }
      }
    } else if (kind === 'parang') {
      g.lineWidth = 7;
      for (let i = -4; i < 8; i++) {
        g.beginPath();
        for (let t = 0; t <= 128; t += 4) {
          const x = t + i * 32, y = t + Math.sin(t / 10) * 7;
          t ? g.lineTo(x, y) : g.moveTo(x, y);
        }
        g.stroke();
      }
    } else {
      for (let y = 0; y < 4; y++) {
        for (let x = 0; x < 4; x++) {
          const cx = x * 32 + (y % 2) * 16 + 8, cy = y * 32 + 16;
          for (let a = 0; a < 8; a++) {
            g.beginPath();
            g.arc(cx + Math.cos(a * 0.785) * 8, cy + Math.sin(a * 0.785) * 8, 2.4, 0, 7);
            g.fill();
          }
        }
      }
    }
  }, { key: `batik:${kind}:${base}` });
}

export const glow = () => canvasTex(128, 128, (g) => {
  const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  gr.addColorStop(0, 'rgba(255,255,255,1)');
  gr.addColorStop(0.25, 'rgba(255,255,255,.45)');
  gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr;
  g.fillRect(0, 0, 128, 128);
}, { repeat: false, key: 'glow' });

export const puff = () => canvasTex(128, 128, (g) => {
  const r = rng(9);
  for (let i = 0; i < 40; i++) {
    const x = 34 + r() * 60, y = 34 + r() * 60, s = 14 + r() * 22;
    const gr = g.createRadialGradient(x, y, 0, x, y, s);
    gr.addColorStop(0, 'rgba(255,255,255,.3)');
    gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr;
    g.fillRect(0, 0, 128, 128);
  }
}, { repeat: false, key: 'puff' });
