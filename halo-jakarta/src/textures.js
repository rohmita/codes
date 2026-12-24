// Every texture in the game is painted here on a canvas.
import * as THREE from 'three';
import { rng } from './util.js';

const R = rng(7);

export function canvas(w, h = w) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

export function toTexture(c, { repeat = true, srgb = true, aniso = 8 } = {}) {
  const t = new THREE.CanvasTexture(c);
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = aniso;
  return t;
}

function speckle(g, w, h, n, colors, min = 1, max = 2) {
  for (let i = 0; i < n; i++) {
    g.fillStyle = R.pick(colors);
    const s = R.range(min, max);
    g.fillRect(R() * w, R() * h, s, s);
  }
}

export function asphalt() {
  const c = canvas(512), g = c.getContext('2d');
  g.fillStyle = '#54565a';
  g.fillRect(0, 0, 512, 512);
  speckle(g, 512, 512, 14000, ['#3f4145', '#66686c', '#4a4c50', '#76777a', '#35373a'], 1, 3);
  for (let i = 0; i < 10; i++) {
    g.fillStyle = `rgba(20,20,22,${R.range(0.08, 0.2)})`;
    g.beginPath();
    g.ellipse(R() * 512, R() * 512, R.range(8, 50), R.range(6, 24), R() * 3, 0, 7);
    g.fill();
  }
  g.strokeStyle = 'rgba(25,25,28,.5)';
  g.lineWidth = 1;
  for (let i = 0; i < 9; i++) {
    let x = R() * 512, y = R() * 512;
    g.beginPath();
    g.moveTo(x, y);
    for (let k = 0; k < 12; k++) g.lineTo((x += R.range(-18, 18)), (y += R.range(4, 20)));
    g.stroke();
  }
  return toTexture(c);
}

export function paving() {
  const c = canvas(256), g = c.getContext('2d');
  g.fillStyle = '#6f6a66';
  g.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 8; y++) {
    for (let x = -1; x < 8; x++) {
      const v = R.int(-10, 10);
      const red = (y === 3 || y === 4) && R() < 0.15;
      g.fillStyle = red ? `rgb(${150 + v},${96 + v},${84 + v})` : `rgb(${146 + v},${140 + v},${134 + v})`;
      g.fillRect(x * 32 + (y % 2) * 16 + 1, y * 32 + 1, 30, 30);
    }
  }
  speckle(g, 256, 256, 2500, ['rgba(0,0,0,.18)', 'rgba(255,255,255,.14)']);
  return toTexture(c);
}

export function ground(base, dots) {
  const c = canvas(256), g = c.getContext('2d');
  g.fillStyle = base;
  g.fillRect(0, 0, 256, 256);
  speckle(g, 256, 256, 5000, dots, 1, 4);
  return toTexture(c);
}

export function plaster() {
  const c = canvas(256), g = c.getContext('2d');
  g.fillStyle = '#f1eee8';
  g.fillRect(0, 0, 256, 256);
  speckle(g, 256, 256, 5000, ['rgba(0,0,0,.05)', 'rgba(255,255,255,.5)'], 1, 3);
  for (let i = 0; i < 16; i++) {
    const x = R() * 256, grd = g.createLinearGradient(0, 0, 0, 200);
    grd.addColorStop(0, 'rgba(70,60,45,.12)');
    grd.addColorStop(1, 'rgba(70,60,45,0)');
    g.fillStyle = grd;
    g.fillRect(x, R() * 200, R.range(3, 12), R.range(40, 120));
  }
  return toTexture(c);
}

export function roofTile() {
  const c = canvas(256), g = c.getContext('2d');
  g.fillStyle = '#8f8f8f';
  g.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 8; y++) {
    for (let x = 0; x < 9; x++) {
      const px = x * 32 - (y % 2) * 16, py = y * 32;
      const v = R.int(165, 245);
      const grd = g.createLinearGradient(px, 0, px + 32, 0);
      grd.addColorStop(0, `rgb(${v - 80},${v - 80},${v - 80})`);
      grd.addColorStop(0.5, `rgb(${v},${v},${v})`);
      grd.addColorStop(1, `rgb(${v - 70},${v - 70},${v - 70})`);
      g.fillStyle = grd;
      g.fillRect(px + 1, py, 30, 30);
      g.fillStyle = 'rgba(0,0,0,.4)';
      g.fillRect(px, py + 28, 32, 4);
    }
  }
  return toTexture(c);
}

export function corrugated() {
  const c = canvas(256), g = c.getContext('2d');
  for (let x = 0; x < 256; x++) {
    const v = 180 + Math.sin((x / 256) * Math.PI * 32) * 60;
    g.fillStyle = `rgb(${v},${v},${v})`;
    g.fillRect(x, 0, 1, 256);
  }
  speckle(g, 256, 256, 1500, ['rgba(130,70,30,.35)', 'rgba(0,0,0,.2)'], 1, 5);
  return toTexture(c);
}

// Facades return {map, emissive}: the emissive canvas holds the windows lit at night.
function facade(w, h, paint) {
  const c = canvas(w, h), e = canvas(w, h);
  const g = c.getContext('2d'), n = e.getContext('2d');
  n.fillStyle = '#000';
  n.fillRect(0, 0, w, h);
  paint(g, n, w, h);
  return { map: toTexture(c), emissive: toTexture(e) };
}

const lit = () => R.pick(['#ffd58a', '#ffe7b8', '#cfe6ff', '#ffc872']);

export const glassFacade = (tintTop, tintBottom, frame) =>
  facade(512, 512, (g, n) => {
    g.fillStyle = frame;
    g.fillRect(0, 0, 512, 512);
    for (let f = 0; f < 4; f++) {
      for (let k = 0; k < 6; k++) {
        const x = k * (512 / 6), y = f * 128;
        const grd = g.createLinearGradient(x, y, x + 60, y + 110);
        grd.addColorStop(0, tintTop);
        grd.addColorStop(1, tintBottom);
        g.fillStyle = grd;
        g.fillRect(x + 2, y + 4, 512 / 6 - 4, 104);
        g.fillStyle = `rgba(255,255,255,${R.range(0, 0.14)})`;
        g.fillRect(x + 2, y + 4, 512 / 6 - 4, R.range(20, 90));
        if (R() < 0.42) {
          n.fillStyle = lit();
          n.globalAlpha = R.range(0.35, 0.95);
          n.fillRect(x + 3, y + 8, 512 / 6 - 6, 96);
          n.globalAlpha = 1;
        }
      }
      g.fillStyle = 'rgba(0,0,0,.35)';
      g.fillRect(0, f * 128 + 108, 512, 20);
    }
  });

export const officeFacade = () =>
  facade(512, 512, (g, n) => {
    g.fillStyle = '#e8e4dc';
    g.fillRect(0, 0, 512, 512);
    speckle(g, 512, 512, 4000, ['rgba(0,0,0,.06)'], 1, 3);
    for (let f = 0; f < 4; f++) {
      g.fillStyle = 'rgba(0,0,0,.12)';
      g.fillRect(0, f * 128 + 118, 512, 6);
      for (let k = 0; k < 4; k++) {
        const x = k * 128 + 18, y = f * 128 + 28;
        g.fillStyle = '#8b8880';
        g.fillRect(x - 4, y - 4, 100, 80);
        const grd = g.createLinearGradient(0, y, 0, y + 72);
        grd.addColorStop(0, '#6f8ea6');
        grd.addColorStop(1, '#26384a');
        g.fillStyle = grd;
        g.fillRect(x, y, 92, 72);
        g.fillStyle = '#b9b6ae';
        g.fillRect(x + 45, y, 3, 72);
        if (R() < 0.4) {
          n.fillStyle = lit();
          n.fillRect(x, y, 92, 72);
        }
        if (R() < 0.35) {
          g.fillStyle = '#d8d8d4';
          g.fillRect(x + 62, y + 80, 28, 20);
          g.fillStyle = '#777';
          g.fillRect(x + 66, y + 84, 14, 12);
        }
      }
    }
  });

// Upper floors of a shophouse: shutters, grille, air conditioner.
export const rukoFacade = () =>
  facade(512, 256, (g, n) => {
    g.fillStyle = '#efebe2';
    g.fillRect(0, 0, 512, 256);
    speckle(g, 512, 256, 3000, ['rgba(60,45,30,.09)'], 1, 4);
    for (let k = 0; k < 3; k++) {
      const x = k * 170 + 26, y = 50;
      g.fillStyle = '#5a5249';
      g.fillRect(x - 6, y - 6, 128, 152);
      g.fillStyle = '#31495a';
      g.fillRect(x, y, 116, 140);
      g.fillStyle = 'rgba(255,255,255,.25)';
      g.fillRect(x + 4, y + 4, 30, 132);
      g.strokeStyle = '#2a2723';
      g.lineWidth = 3;
      for (let b = 0; b <= 116; b += 29) {
        g.beginPath();
        g.moveTo(x + b, y);
        g.lineTo(x + b, y + 140);
        g.stroke();
      }
      g.beginPath();
      g.moveTo(x, y + 70);
      g.lineTo(x + 116, y + 70);
      g.stroke();
      if (R() < 0.55) {
        n.fillStyle = lit();
        n.fillRect(x, y, 116, 140);
      }
      g.fillStyle = 'rgba(0,0,0,.18)';
      g.fillRect(x - 8, y + 146, 132, 8);
    }
    g.fillStyle = 'rgba(0,0,0,.2)';
    g.fillRect(0, 240, 512, 16);
  });

// Kampung house front: one door and one barred window per 6 m.
export const houseFacade = () =>
  facade(512, 256, (g, n) => {
    g.fillStyle = '#f2efe8';
    g.fillRect(0, 0, 512, 256);
    speckle(g, 512, 256, 3500, ['rgba(70,50,30,.1)'], 1, 4);
    g.fillStyle = 'rgba(90,70,50,.35)';
    g.fillRect(0, 216, 512, 40);
    g.fillStyle = '#4a2f1f';
    g.fillRect(70, 76, 90, 180);
    g.fillStyle = '#6b4530';
    g.fillRect(78, 84, 34, 164);
    g.fillRect(118, 84, 34, 164);
    g.fillStyle = '#e0b85a';
    g.fillRect(150, 165, 6, 12);
    for (const x of [230, 380]) {
      g.fillStyle = '#5d3b25';
      g.fillRect(x - 6, 90, 108, 100);
      g.fillStyle = '#223442';
      g.fillRect(x, 96, 96, 88);
      if (R() < 0.7) {
        n.fillStyle = '#ffcf80';
        n.fillRect(x, 96, 96, 88);
      }
      g.strokeStyle = '#ddd6c4';
      g.lineWidth = 3;
      for (let b = 12; b < 96; b += 16) {
        g.beginPath();
        g.moveTo(x + b, 96);
        g.lineTo(x + b, 184);
        g.stroke();
      }
    }
  });

export const oldFacade = () =>
  facade(512, 512, (g, n) => {
    g.fillStyle = '#f4efe1';
    g.fillRect(0, 0, 512, 512);
    speckle(g, 512, 512, 6000, ['rgba(110,90,60,.1)'], 1, 4);
    for (let f = 0; f < 2; f++) {
      for (let k = 0; k < 4; k++) {
        const x = k * 128 + 30, y = f * 256 + 50;
        g.fillStyle = '#c9bfa6';
        g.fillRect(x - 10, y - 14, 88, 178);
        g.fillStyle = '#24323a';
        g.fillRect(x, y, 68, 154);
        if (R() < 0.45) {
          n.fillStyle = '#ffc76e';
          n.fillRect(x, y, 68, 154);
        }
        g.fillStyle = '#2f6b52';
        g.fillRect(x - 6, y, 14, 154);
        g.fillRect(x + 60, y, 14, 154);
        g.strokeStyle = '#e9e2cf';
        g.lineWidth = 3;
        g.strokeRect(x + 8, y, 52, 154);
        for (let l = 30; l < 154; l += 31) g.strokeRect(x + 8, y, 52, l);
      }
      g.fillStyle = '#d8cfb8';
      g.fillRect(0, f * 256 + 236, 512, 20);
    }
  });

// Shop signs, banners and boards share one atlas so they cost one draw call.
export const SIGN_TEXT = [
  ['WARTEG BAHARI', '#0b6e4f', '#fff4c2'],
  ['BAKSO & MIE AYAM', '#b3261e', '#ffffff'],
  ['TOKO EMAS SINAR', '#7a0f14', '#ffd45e'],
  ['FOTOKOPI · PRINT', '#1d4ed8', '#ffffff'],
  ['PULSA · KUOTA', '#e11d48', '#fff7ae'],
  ['TAMBAL BAN 24 JAM', '#111827', '#facc15'],
  ['SOTO BETAWI H. MAMAT', '#f59e0b', '#3b1503'],
  ['NASI UDUK MPOK ENI', '#14532d', '#ffffff'],
  ['APOTEK SEHAT', '#f8fafc', '#047857'],
  ['BENGKEL JAYA MOTOR', '#0f172a', '#fb923c'],
  ['ES DOGER SEGAR', '#db2777', '#ffffff'],
  ['SALON ANITA', '#7e22ce', '#fdf4ff'],
  ['MATERIAL MAKMUR', '#facc15', '#1e3a8a'],
  ['KOPI DARI HATI', '#3f2a1d', '#f5deb3'],
  ['LAUNDRY KILOAN', '#0ea5e9', '#ffffff'],
  ['OBAT HERBAL CINA', '#991b1b', '#fde68a'],
  ['WARUNG BABE JALI · KERAK TELOR', '#7c2d12', '#ffedd5'],
  ['SANGGAR ONDEL-ONDEL SI PITUNG', '#be123c', '#fef9c3'],
  ['PECEL LELE · AYAM GORENG', '#f8fafc', '#b91c1c'],
  ['PASAR TANAH LAPANG', '#065f46', '#fef3c7'],
  ['POSKO BANJIR RW 05', '#ea580c', '#ffffff'],
  ['PLAZA NUSANTARA', '#0b1020', '#e9d8a6'],
  ['HOTEL MERDEKA RAYA', '#10233f', '#ffe7a3'],
  ['SELAMAT DATANG DI GLODOK', '#8a1010', '#ffe38a'],
  ['HALO, JAKARTA!', '#c2410c', '#ffffff'],
  ['PT MEGAH SENTOSA ABADI', '#1f2937', '#d1d5db'],
  ['STASIUN MRT', '#1e3a8a', '#ffffff'],
  ['HALTE TRANSKOTA', '#0f766e', '#ffffff'],
  ['SATU KOTA SEJUTA CERITA', '#4338ca', '#ffffff'],
  ['GELORA SENAYAN', '#b91c1c', '#ffffff'],
  ['KOPI PELATARAN KOTA', '#2b2118', '#f2d9a0'],
  ['AWAS BANYAK ANAK', '#fde047', '#111111'],
];
const SIGN_COLS = 2, SIGN_ROWS = 16;

export function signAtlas() {
  const c = canvas(1024, 1024), g = c.getContext('2d');
  SIGN_TEXT.forEach(([text, bg, fg], i) => {
    const x = (i % SIGN_COLS) * 512, y = Math.floor(i / SIGN_COLS) * 64;
    g.fillStyle = bg;
    g.fillRect(x, y, 512, 64);
    g.strokeStyle = fg;
    g.lineWidth = 3;
    g.strokeRect(x + 5, y + 5, 502, 54);
    g.fillStyle = fg;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    let size = 38;
    do {
      g.font = `800 ${size}px "Plus Jakarta Sans", sans-serif`;
      size -= 2;
    } while (g.measureText(text).width > 480);
    g.fillText(text, x + 256, y + 34);
  });
  return toTexture(c, { repeat: false });
}

export function signUV(name) {
  let i = SIGN_TEXT.findIndex((s) => s[0] === name);
  if (i < 0) i = 0;
  const col = i % SIGN_COLS, row = Math.floor(i / SIGN_COLS);
  return [col / SIGN_COLS, 1 - (row + 1) / SIGN_ROWS, (col + 1) / SIGN_COLS, 1 - row / SIGN_ROWS];
}

export function leaves(kind) {
  const c = canvas(256), g = c.getContext('2d');
  if (kind === 'frond') {
    g.strokeStyle = '#6d8b2f';
    g.lineWidth = 5;
    g.beginPath();
    g.moveTo(0, 128);
    g.quadraticCurveTo(128, 120, 252, 132);
    g.stroke();
    for (let x = 8; x < 246; x += 7) {
      const len = 100 * Math.sin((x / 256) * Math.PI) + 14;
      for (const s of [-1, 1]) {
        g.strokeStyle = R.pick(['#2f7d32', '#3f9142', '#57a33a', '#2b6b2c']);
        g.lineWidth = R.range(4, 7);
        g.beginPath();
        g.moveTo(x, 128);
        g.quadraticCurveTo(x + 14, 128 + s * len * 0.5, x + 34, 128 + s * len);
        g.stroke();
      }
    }
  } else {
    for (let i = 0; i < 520; i++) {
      const a = R() * Math.PI * 2, d = Math.sqrt(R()) * 112;
      const x = 128 + Math.cos(a) * d, y = 128 + Math.sin(a) * d;
      g.fillStyle = R.pick(['#2e6b2a', '#3d8233', '#4f9a3c', '#6aae45', '#285c27', '#7bb84e']);
      g.save();
      g.translate(x, y);
      g.rotate(R() * 6.3);
      g.beginPath();
      g.ellipse(0, 0, R.range(9, 17), R.range(4, 8), 0, 0, 7);
      g.fill();
      g.restore();
    }
  }
  return toTexture(c, { repeat: false });
}

export function radial(inner, outer = 'rgba(0,0,0,0)') {
  const c = canvas(128), g = c.getContext('2d');
  const grd = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  grd.addColorStop(0, inner);
  grd.addColorStop(1, outer);
  g.fillStyle = grd;
  g.fillRect(0, 0, 128, 128);
  return toTexture(c, { repeat: false });
}
