// Semua tekstur dilukis di kanvas saat gim dimulai; tidak ada berkas gambar.
import * as THREE from 'three';
import { rng, B } from '../logic/worldgen.js';

const SIZE = 64;
const PAD = 16;
const CELL = SIZE + PAD * 2;
const COLS = 5;
const ATLAS = 512;

const NAMES = ['grassTop', 'grassSide', 'dirt', 'stone', 'sand', 'trunkSide', 'trunkTop', 'leaf', 'leaf2', 'plank',
  'bench', 'rim', 'wall', 'glass', 'roof', 'path', 'bamboo', 'metal', 'fern', 'flower'];

export function canvas(w, h = w) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

function paint(name) {
  const c = canvas(SIZE);
  const g = c.getContext('2d');
  const r = rng(NAMES.indexOf(name) + 7);
  const fill = (color) => { g.fillStyle = color; g.fillRect(0, 0, SIZE, SIZE); };
  const dabs = (colors, n, a, b) => {
    for (let i = 0; i < n; i++) {
      g.fillStyle = colors[Math.floor(r() * colors.length)];
      g.beginPath();
      const x = r() * SIZE;
      const y = r() * SIZE;
      const rad = a + r() * (b - a);
      g.ellipse(x, y, rad, rad * (0.5 + r() * 0.6), r() * 3.14, 0, 6.29);
      g.fill();
    }
  };
  // tepi lembut: terang di atas-kiri, gelap di bawah-kanan
  const bevel = (s = 1) => {
    g.fillStyle = `rgba(255,255,255,${0.16 * s})`;
    g.fillRect(0, 0, SIZE, 2);
    g.fillRect(0, 0, 2, SIZE);
    g.fillStyle = `rgba(10,30,30,${0.2 * s})`;
    g.fillRect(0, SIZE - 2, SIZE, 2);
    g.fillRect(SIZE - 2, 0, 2, SIZE);
  };
  const leaves = (dark, mids) => {
    fill(dark);
    for (let i = 0; i < 46; i++) {
      const x = r() * SIZE;
      const y = r() * SIZE;
      const a = r() * 6.28;
      g.fillStyle = mids[Math.floor(r() * mids.length)];
      g.beginPath();
      g.ellipse(x, y, 10, 5, a, 0, 6.29);
      g.fill();
      g.strokeStyle = 'rgba(255,255,255,.18)';
      g.beginPath();
      g.moveTo(x - Math.cos(a) * 8, y - Math.sin(a) * 8);
      g.lineTo(x + Math.cos(a) * 8, y + Math.sin(a) * 8);
      g.stroke();
    }
    // celah daun tembus pandang
    g.globalCompositeOperation = 'destination-out';
    for (let i = 0; i < 9; i++) {
      g.beginPath();
      g.arc(6 + r() * 52, 6 + r() * 52, 2 + r() * 3, 0, 6.29);
      g.fill();
    }
    g.globalCompositeOperation = 'source-over';
  };

  switch (name) {
    case 'grassTop':
      fill('#4f9a55');
      dabs(['#5aab5c', '#458a4d', '#66b462', '#3f8048'], 70, 3, 9);
      bevel(0.6);
      break;
    case 'grassSide':
      fill('#8a5f45');
      dabs(['#96694b', '#7c533d'], 40, 3, 8);
      g.fillStyle = '#4f9a55';
      g.beginPath();
      g.moveTo(0, 0);
      g.lineTo(SIZE, 0);
      for (let x = SIZE; x >= 0; x -= 8) g.quadraticCurveTo(x - 2, 22 + r() * 6, x - 8, 12 + r() * 4);
      g.fill();
      bevel();
      break;
    case 'dirt':
      fill('#8a5f45');
      dabs(['#96694b', '#7c533d', '#a1765a'], 60, 2, 8);
      bevel();
      break;
    case 'stone':
      fill('#7f8f92');
      dabs(['#8d9da0', '#6f8083', '#99a8a9'], 34, 6, 14);
      bevel();
      break;
    case 'sand':
      fill('#d8c08a');
      dabs(['#e2cd9c', '#ccb177', '#c3a670'], 90, 1, 4);
      bevel(0.5);
      break;
    case 'trunkSide':
      fill('#6e4a37');
      for (let x = 2; x < SIZE; x += 7) {
        g.strokeStyle = r() < 0.5 ? '#553626' : '#865d45';
        g.lineWidth = 2 + r() * 2;
        g.beginPath();
        g.moveTo(x + r() * 4, 0);
        g.bezierCurveTo(x - 4, 20, x + 6, 40, x + r() * 4, SIZE);
        g.stroke();
      }
      bevel();
      break;
    case 'trunkTop':
      fill('#6e4a37');
      for (let i = 28; i > 0; i -= 6) {
        g.fillStyle = (i / 6) % 2 < 1 ? '#c39a6b' : '#a87f55';
        g.beginPath();
        g.arc(32, 32, i, 0, 6.29);
        g.fill();
      }
      bevel();
      break;
    case 'leaf':
      leaves('#245c43', ['#2f7a52', '#3a9160', '#286a49', '#4aa66b']);
      break;
    case 'leaf2':
      leaves('#2c5f36', ['#498a3c', '#5c9e42', '#3b7738', '#78b34c']);
      break;
    case 'plank':
      fill('#b98a57');
      for (let y = 0; y < SIZE; y += 16) {
        g.fillStyle = r() < 0.5 ? '#c4955f' : '#ab7d4d';
        g.fillRect(0, y, SIZE, 15);
        g.fillStyle = '#7a5535';
        g.fillRect(0, y + 15, SIZE, 1);
        g.fillRect((y * 2 + 10) % SIZE, y, 1, 16);
        dabs(['rgba(90,55,30,.25)'], 2, 1, 3);
      }
      bevel();
      break;
    case 'bench':
      fill('#2f4f4c');
      dabs(['#335552', '#2b4946', '#37595a'], 40, 3, 10);
      g.strokeStyle = 'rgba(190,230,215,.34)';
      g.lineWidth = 2;
      g.strokeRect(1, 1, SIZE - 2, SIZE - 2);
      g.fillStyle = 'rgba(190,230,215,.4)';
      g.beginPath();
      g.arc(32, 32, 2.5, 0, 6.29);
      g.fill();
      break;
    case 'rim':
      fill('#8d6a4c');
      dabs(['#957253', '#846246'], 24, 3, 9);
      g.strokeStyle = 'rgba(232,192,125,.55)';
      g.lineWidth = 3;
      g.strokeRect(7, 7, SIZE - 14, SIZE - 14);
      bevel();
      break;
    case 'wall':
      fill('#e3e6da');
      dabs(['#eaede2', '#d8dcce'], 30, 4, 10);
      g.fillStyle = '#2f7a6a';
      g.fillRect(0, 46, SIZE, 7);
      g.fillStyle = '#f2a900';
      for (let x = 4; x < SIZE; x += 16) {
        g.beginPath();
        g.moveTo(x, 49.5);
        g.lineTo(x + 4, 46);
        g.lineTo(x + 8, 49.5);
        g.lineTo(x + 4, 53);
        g.fill();
      }
      bevel();
      break;
    case 'glass':
      g.fillStyle = 'rgba(160,225,232,.36)';
      g.fillRect(0, 0, SIZE, SIZE);
      g.strokeStyle = '#d9f4ee';
      g.lineWidth = 6;
      g.strokeRect(3, 3, SIZE - 6, SIZE - 6);
      g.lineWidth = 3;
      g.beginPath();
      g.moveTo(14, 40);
      g.lineTo(40, 14);
      g.stroke();
      break;
    case 'roof':
      fill('#9b4f3f');
      for (let y = 0; y < SIZE + 16; y += 16) for (let x = (y % 32) / 2 - 16; x < SIZE; x += 16) {
        g.fillStyle = r() < 0.5 ? '#ab5a46' : '#8c4538';
        g.beginPath();
        g.arc(x + 8, y - 6, 9, 0, Math.PI);
        g.fill();
      }
      bevel();
      break;
    case 'path':
      fill('#b9a27c');
      dabs(['#a78f6a', '#c9b48d', '#97805f'], 40, 3, 9);
      bevel(0.5);
      break;
    case 'bamboo':
      for (let x = 3; x < SIZE; x += 16) {
        g.fillStyle = '#9db44e';
        g.fillRect(x, 0, 10, SIZE);
        g.fillStyle = '#c4d674';
        g.fillRect(x + 2, 0, 2, SIZE);
        g.fillStyle = '#5f7a2c';
        g.fillRect(x, 20 + (x % 5) * 4, 10, 3);
      }
      break;
    case 'metal':
      fill('#8fa3a8');
      g.fillStyle = '#a9bcc0';
      g.fillRect(6, 0, 8, SIZE);
      g.fillStyle = '#d65a45';
      g.fillRect(0, 26, SIZE, 12);
      bevel();
      break;
    case 'fern':
      for (let i = 0; i < 9; i++) {
        const a = -Math.PI / 2 + (i - 4) * 0.27;
        g.strokeStyle = i % 2 ? '#3f9a58' : '#57b566';
        g.lineWidth = 5;
        g.lineCap = 'round';
        g.beginPath();
        g.moveTo(32, 64);
        g.quadraticCurveTo(32 + Math.cos(a) * 24, 64 + Math.sin(a) * 40, 32 + Math.cos(a) * 34, 62 + Math.sin(a) * 34 + Math.abs(i - 4) * 5);
        g.stroke();
      }
      break;
    case 'flower':
      g.strokeStyle = '#3c8a4c';
      g.lineWidth = 3;
      for (const [x, y] of [[18, 26], [40, 16], [48, 36]]) {
        g.beginPath();
        g.moveTo(32, 64);
        g.quadraticCurveTo(x, 50, x, y);
        g.stroke();
        for (let p = 0; p < 5; p++) {
          g.fillStyle = x === 40 ? '#ffc94a' : '#f0655a';
          g.beginPath();
          g.ellipse(x + Math.cos(p * 1.26) * 6, y + Math.sin(p * 1.26) * 6, 5, 3.5, p * 1.26, 0, 6.29);
          g.fill();
        }
        g.fillStyle = '#fff3c4';
        g.beginPath();
        g.arc(x, y, 3, 0, 6.29);
        g.fill();
      }
      break;
    default:
      fill('#f0f');
  }
  return c;
}

export function buildAtlas() {
  const atlas = canvas(ATLAS);
  const g = atlas.getContext('2d');
  const uv = {};
  NAMES.forEach((name, i) => {
    const tile = paint(name);
    const ox = (i % COLS) * CELL;
    const oy = Math.floor(i / COLS) * CELL;
    // bantalan di sekeliling ubin supaya mipmap tidak bocor
    if (!['leaf', 'leaf2', 'glass', 'bamboo', 'fern', 'flower'].includes(name)) g.drawImage(tile, ox, oy, CELL, CELL);
    g.clearRect(ox + PAD, oy + PAD, SIZE, SIZE);
    g.drawImage(tile, ox + PAD, oy + PAD);
    uv[name] = [(ox + PAD + 0.5) / ATLAS, 1 - (oy + PAD + SIZE - 0.5) / ATLAS, (ox + PAD + SIZE - 0.5) / ATLAS, 1 - (oy + PAD + 0.5) / ATLAS];
  });
  const texture = new THREE.CanvasTexture(atlas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return { texture, uv, canvas: atlas };
}

// ubin per balok: [atas, samping, bawah]
export const BLOCK_TILES = {
  [B.grass]: ['grassTop', 'grassSide', 'dirt'],
  [B.dirt]: ['dirt', 'dirt', 'dirt'],
  [B.stone]: ['stone', 'stone', 'stone'],
  [B.sand]: ['sand', 'sand', 'sand'],
  [B.trunk]: ['trunkTop', 'trunkSide', 'trunkTop'],
  [B.leaf]: ['leaf', 'leaf', 'leaf'],
  [B.leaf2]: ['leaf2', 'leaf2', 'leaf2'],
  [B.plank]: ['plank', 'plank', 'plank'],
  [B.bench]: ['bench', 'stone', 'stone'],
  [B.rim]: ['rim', 'rim', 'rim'],
  [B.wall]: ['wall', 'wall', 'wall'],
  [B.glass]: ['glass', 'glass', 'glass'],
  [B.roof]: ['roof', 'roof', 'plank'],
  [B.path]: ['path', 'dirt', 'dirt'],
  [B.bamboo]: ['bamboo', 'bamboo', 'bamboo'],
  [B.metal]: ['metal', 'metal', 'metal'],
  [B.fern]: ['fern', 'fern', 'fern'],
  [B.flower]: ['flower', 'flower', 'flower'],
};

export function textSprite(text, { bg = '#0f2e2a', fg = '#fff', scale = 0.42 } = {}) {
  const c = canvas(256, 96);
  const g = c.getContext('2d');
  g.font = '700 52px "Chakra Petch", sans-serif';
  const w = Math.min(250, g.measureText(text).width + 36);
  g.fillStyle = bg;
  g.beginPath();
  g.roundRect((256 - w) / 2, 12, w, 72, 18);
  g.fill();
  g.fillStyle = fg;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(text, 128, 50, 232);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true }));
  sprite.scale.set(scale * 2.66, scale, 1);
  sprite.renderOrder = 20;
  return sprite;
}
