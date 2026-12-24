// Tekstur dilukis sendiri saat permainan dibuka (64×64, halus, bertepi miring lembut).
import * as THREE from 'three';
import { B } from '../logic/blocks.js';
import { acak } from '../logic/generate.js';

const U = 64;
const NAMA = ['rumput', 'tanahRumput', 'tanah', 'pasir', 'batu', 'kulit', 'serat', 'daun', 'liat', 'bata', 'kaca', 'arang', 'bijih', 'logam', 'lampu', 'lampuNyala', 'dasar', 'mejaAtas', 'mejaSisi', 'dan', 'atau', 'tidak', 'sisiGerbang', 'sensorCahaya', 'sensorKapal', 'pompa', 'panel', 'kabel'];
export const LAPIS = Object.fromEntries(NAMA.map((n, i) => [n, i]));

function lukis(nama) {
  const c = document.createElement('canvas');
  c.width = c.height = U;
  const g = c.getContext('2d');
  const r = acak(nama.length * 977 + nama.charCodeAt(0) * 31 + nama.charCodeAt(nama.length - 1));
  const dasar = (warna) => { g.fillStyle = warna; g.fillRect(0, 0, U, U); };
  const bercak = (warna, n, min, maks, alfa = 1) => {
    g.globalAlpha = alfa;
    g.fillStyle = warna;
    for (let i = 0; i < n; i++) {
      const rr = min + r() * (maks - min), x = r() * U, y = r() * U;
      for (const dx of [-U, 0, U]) for (const dy of [-U, 0, U]) {
        g.beginPath(); g.ellipse(x + dx, y + dy, rr, rr * (0.6 + r() * 0.4), 0.3, 0, Math.PI * 2); g.fill();
      }
    }
    g.globalAlpha = 1;
  };
  const garis = (warna, tebal, titik) => {
    g.strokeStyle = warna; g.lineWidth = tebal; g.lineCap = 'round'; g.lineJoin = 'round';
    g.beginPath(); titik.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke();
  };
  const tepi = (kuat = 1) => {
    g.fillStyle = `rgba(255,255,255,${0.16 * kuat})`; g.fillRect(0, 0, U, 3); g.fillRect(0, 0, 3, U);
    g.fillStyle = `rgba(0,20,30,${0.18 * kuat})`; g.fillRect(0, U - 3, U, 3); g.fillRect(U - 3, 0, 3, U);
  };
  const tulisan = (t, ukuran, warna, x = 32, y = 34) => {
    g.fillStyle = warna; g.font = `700 ${ukuran}px sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, x, y);
  };
  switch (nama) {
    case 'rumput':
      dasar('#66ab4c'); bercak('#7cc05a', 26, 3, 8, 0.8); bercak('#4f9440', 22, 2, 6, 0.7);
      for (let i = 0; i < 40; i++) { const x = r() * U, y = r() * U; garis('#8fd068', 1.4, [[x, y], [x + 1.5, y - 4]]); }
      tepi(0.6); break;
    case 'tanahRumput':
      dasar('#8a5a3b'); bercak('#9d6b47', 20, 3, 7, 0.7); bercak('#714630', 18, 2, 5, 0.7);
      g.fillStyle = '#66ab4c'; g.beginPath(); g.moveTo(0, 0); g.lineTo(U, 0); g.lineTo(U, 12);
      for (let x = U; x >= 0; x -= 8) g.quadraticCurveTo(x - 2, 12 + r() * 10, x - 8, 12);
      g.fill(); tepi(); break;
    case 'tanah': dasar('#8a5a3b'); bercak('#9d6b47', 22, 3, 8, 0.7); bercak('#6e4430', 24, 1.5, 4.5, 0.8); bercak('#b08a66', 10, 1, 2.5); tepi(); break;
    case 'pasir': dasar('#ecd394'); bercak('#f7e5b0', 20, 4, 9, 0.7); bercak('#d8bb78', 70, 0.7, 1.8); bercak('#fff4cf', 30, 0.6, 1.4); tepi(0.5); break;
    case 'batu':
      dasar('#8f969e'); bercak('#a3abb3', 16, 5, 11, 0.7); bercak('#767d86', 14, 4, 9, 0.6);
      garis('rgba(60,66,76,.5)', 1.6, [[8, 20], [22, 27], [26, 42]]); garis('rgba(60,66,76,.45)', 1.4, [[40, 8], [46, 22], [60, 26]]);
      tepi(); break;
    case 'kulit':
      dasar('#8c5d33');
      for (let x = 3; x < U; x += 9) { garis('#6b4424', 3, [[x, 0], [x + r() * 4 - 2, 22], [x + r() * 4 - 2, 44], [x, U]]); garis('#a87443', 1.6, [[x + 4, 0], [x + 4 + r() * 3 - 1.5, 32], [x + 4, U]]); }
      tepi(0.7); break;
    case 'serat':
      dasar('#c99759');
      g.strokeStyle = '#a7743d'; g.lineWidth = 2.4;
      for (let rr = 6; rr < 30; rr += 7) { g.beginPath(); g.ellipse(32, 32, rr, rr * 0.92, 0.2, 0, Math.PI * 2); g.stroke(); }
      g.strokeStyle = '#8c5d33'; g.lineWidth = 6; g.strokeRect(3, 3, 58, 58); tepi(); break;
    case 'daun':
      g.clearRect(0, 0, U, U); dasar('#2f7d42');
      for (let i = 0; i < 46; i++) {
        const x = r() * U, y = r() * U;
        g.fillStyle = ['#3f9e4d', '#57b355', '#2a6e3a', '#73c45e'][Math.floor(r() * 4)];
        g.beginPath(); g.ellipse(x, y, 7, 3.6, r() * 3.14, 0, Math.PI * 2); g.fill();
      }
      g.globalCompositeOperation = 'destination-out';
      for (let i = 0; i < 6; i++) { g.beginPath(); g.arc(6 + r() * 52, 6 + r() * 52, 1.2 + r() * 1.2, 0, Math.PI * 2); g.fill(); }
      g.globalCompositeOperation = 'source-over'; break;
    case 'liat': dasar('#bb7b5c'); bercak('#cd9070', 14, 5, 10, 0.7); garis('rgba(110,60,44,.4)', 2, [[6, 16], [26, 20], [40, 14], [58, 18]]); garis('rgba(110,60,44,.4)', 2, [[4, 44], [20, 48], [44, 42], [60, 47]]); tepi(); break;
    case 'bata':
      dasar('#e3d6c4');
      for (let j = 0; j < 4; j++) for (let i = -1; i < 3; i++) {
        g.fillStyle = ['#c4543c', '#b64a35', '#cf6248'][Math.floor(r() * 3)];
        g.beginPath(); g.roundRect(i * 32 + (j % 2) * 16 + 1.5, j * 16 + 1.5, 29, 13, 2.5); g.fill();
      }
      tepi(); break;
    case 'kaca':
      g.clearRect(0, 0, U, U); dasar('rgba(190,235,240,0.22)');
      g.strokeStyle = 'rgba(230,252,255,0.95)'; g.lineWidth = 4; g.strokeRect(2, 2, 60, 60);
      garis('rgba(255,255,255,0.85)', 3, [[12, 28], [28, 12]]); garis('rgba(255,255,255,0.6)', 2, [[14, 40], [40, 14]]); break;
    case 'arang': dasar('#2f2c2b'); bercak('#4a4543', 18, 3, 8, 0.8); bercak('#141212', 16, 2, 6); bercak('#76706c', 16, 0.6, 1.4); tepi(0.7); break;
    case 'bijih':
      dasar('#878e96'); bercak('#9da5ad', 12, 4, 9, 0.6);
      bercak('#1f9c7a', 6, 4, 7.5); bercak('#4fd1a5', 9, 1.6, 3.5); bercak('#d98a4b', 5, 1, 2.2); tepi(); break;
    case 'logam': {
      const gr = g.createLinearGradient(0, 0, U, U);
      gr.addColorStop(0, '#f0ac6e'); gr.addColorStop(0.5, '#c8763c'); gr.addColorStop(1, '#e69a5a');
      g.fillStyle = gr; g.fillRect(0, 0, U, U);
      g.strokeStyle = 'rgba(120,60,25,.55)'; g.lineWidth = 2; g.strokeRect(8, 8, 48, 48);
      for (const [x, y] of [[13, 13], [51, 13], [13, 51], [51, 51]]) { g.fillStyle = '#ffd2a2'; g.beginPath(); g.arc(x, y, 2.6, 0, 7); g.fill(); }
      tepi(1.4); break;
    }
    case 'lampu': case 'lampuNyala': {
      const nyala = nama === 'lampuNyala';
      dasar('#6a5432');
      g.fillStyle = nyala ? '#fff6bd' : '#b9b08a'; g.beginPath(); g.roundRect(9, 9, 46, 46, 12); g.fill();
      g.fillStyle = nyala ? '#ffdf5c' : '#8f8766'; g.beginPath(); g.arc(32, 32, 11, 0, 7); g.fill();
      garis('#6a5432', 3, [[32, 9], [32, 55]]); garis('#6a5432', 3, [[9, 32], [55, 32]]); break;
    }
    case 'dasar': dasar('#343941'); bercak('#4a505a', 20, 4, 9); bercak('#23262c', 18, 3, 7); break;
    case 'mejaAtas':
      dasar('#8a5c36'); for (let y = 0; y < U; y += 16) garis('#6b4424', 2, [[0, y], [U, y]]);
      g.fillStyle = '#d7e4e6'; g.beginPath(); g.arc(18, 20, 9, 0, 7); g.fill();
      g.fillStyle = '#e0475b'; g.beginPath(); g.arc(18, 20, 5, 0, 7); g.fill();
      g.fillStyle = '#f5ecd2'; g.fillRect(32, 30, 24, 26); for (let y = 36; y < 52; y += 6) garis('#7b8a8c', 1.5, [[36, y], [52, y]]);
      tepi(); break;
    case 'mejaSisi':
      dasar('#7b5030'); g.fillStyle = '#2b2b2e'; g.beginPath(); g.roundRect(12, 22, 40, 34, [20, 20, 3, 3]); g.fill();
      g.fillStyle = '#f2b705'; g.beginPath(); g.moveTo(22, 54); g.quadraticCurveTo(20, 40, 31, 34); g.quadraticCurveTo(30, 44, 38, 40); g.quadraticCurveTo(46, 48, 42, 54); g.fill();
      garis('#5c3a21', 4, [[0, 8], [U, 8]]); tepi(); break;
    case 'dan': case 'atau': case 'tidak': {
      dasar({ dan: '#6b4fa0', atau: '#2e8b72', tidak: '#b5475d' }[nama]);
      // panah keluaran menunjuk ke kanan (timur) pada arah 0
      g.fillStyle = '#ffffff'; g.beginPath(); g.moveTo(62, 32); g.lineTo(48, 22); g.lineTo(48, 42); g.fill();
      tulisan(nama.toUpperCase(), nama === 'dan' ? 19 : 14, '#ffffff', 26, 33); tepi(); break;
    }
    case 'sisiGerbang': dasar('#3b4752'); g.fillStyle = '#d98a4b'; g.beginPath(); g.arc(32, 32, 9, 0, 7); g.fill(); tepi(); break;
    case 'sensorCahaya':
      dasar('#3b4752'); g.fillStyle = '#f2b705'; g.beginPath(); g.arc(32, 32, 13, 0, 7); g.fill();
      for (let i = 0; i < 8; i++) { const a = (i * Math.PI) / 4; garis('#f2b705', 4, [[32 + Math.cos(a) * 18, 32 + Math.sin(a) * 18], [32 + Math.cos(a) * 25, 32 + Math.sin(a) * 25]]); }
      tepi(); break;
    case 'sensorKapal':
      dasar('#3b4752'); g.fillStyle = '#7fd3ee'; g.beginPath(); g.moveTo(10, 38); g.lineTo(54, 38); g.lineTo(44, 52); g.lineTo(20, 52); g.fill();
      g.beginPath(); g.moveTo(32, 8); g.lineTo(32, 33); g.lineTo(52, 33); g.fill(); tepi(); break;
    case 'pompa':
      dasar('#3c7d8c'); g.strokeStyle = '#d7e4e6'; g.lineWidth = 5; g.beginPath(); g.arc(32, 32, 16, 0, 7); g.stroke();
      for (let i = 0; i < 3; i++) { const a = (i * Math.PI * 2) / 3; garis('#d7e4e6', 6, [[32, 32], [32 + Math.cos(a) * 13, 32 + Math.sin(a) * 13]]); }
      tepi(); break;
    case 'panel':
      dasar('#1d3560'); for (let i = 0; i <= U; i += 16) { garis('#9fb6d8', 2, [[i, 0], [i, U]]); garis('#9fb6d8', 2, [[0, i], [U, i]]); }
      garis('rgba(255,255,255,.35)', 6, [[10, 50], [50, 10]]); break;
    case 'kabel': dasar('#c9622f'); bercak('#e07b45', 8, 3, 7, 0.6); garis('#8c3d18', 3, [[0, 32], [U, 32]]); break;
    default: dasar('#f0f');
  }
  return c;
}

export function buatTekstur() {
  const kanvas = NAMA.map(lukis);
  const data = new Uint8Array(U * U * 4 * NAMA.length);
  kanvas.forEach((c, i) => {
    const d = c.getContext('2d').getImageData(0, 0, U, U).data;
    // baris dibalik agar atas gambar = atas sisi balok
    for (let y = 0; y < U; y++) data.set(d.subarray((U - 1 - y) * U * 4, (U - y) * U * 4), (i * U * U + y * U) * 4);
  });
  const t = new THREE.DataArrayTexture(data, U, U, NAMA.length);
  t.format = THREE.RGBAFormat;
  t.magFilter = THREE.LinearFilter;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
  t.generateMipmaps = true;
  t.anisotropy = 4;
  t.needsUpdate = true;
  return { tekstur: t, kanvas };
}

// Lapisan tekstur untuk sisi balok: atas, samping, bawah.
export function lapisBalok(id) {
  const s = (a, b = a, c = a) => [LAPIS[a], LAPIS[b], LAPIS[c]];
  switch (id) {
    case B.TANAH: return s('tanah');
    case B.PASIR: return s('pasir');
    case B.BATU: return s('batu');
    case B.KAYU: return s('serat', 'kulit', 'serat');
    case B.DAUN: return s('daun');
    case B.LIAT: return s('liat');
    case B.BATA: return s('bata');
    case B.KACA: return s('kaca');
    case B.ARANG: return s('arang');
    case B.BIJIH: return s('bijih');
    case B.LOGAM: return s('logam');
    case B.LAMPU: return s('lampu');
    case B.MEJA: return s('mejaAtas', 'mejaSisi', 'serat');
    case B.DAN: return s('dan', 'sisiGerbang', 'sisiGerbang');
    case B.ATAU: return s('atau', 'sisiGerbang', 'sisiGerbang');
    case B.TIDAK: return s('tidak', 'sisiGerbang', 'sisiGerbang');
    case B.S_CAHAYA: return s('sensorCahaya');
    case B.S_KAPAL: return s('sensorKapal');
    case B.POMPA: return s('pompa');
    case B.PANEL: return s('panel');
    case B.KABEL: return s('kabel');
    default: return s('dasar');
  }
}

// Benda yang bukan kubus digambar sendiri agar mudah dikenali di tas.
function ikonKhusus(id) {
  const gambar = {
    [B.BIBIT]: (g, garis, isi) => {
      isi('#8a5a3b', (p) => p.ellipse(32, 52, 20, 7, 0, 0, 7));
      garis('#2f7d42', 5, [[32, 52], [32, 26]]);
      isi('#57b355', (p) => p.ellipse(20, 24, 14, 8, 0.6, 0, 7));
      isi('#73c45e', (p) => p.ellipse(44, 20, 14, 8, -0.6, 0, 7));
    },
    [B.KABEL]: (g) => {
      for (const [w, l] of [['#8c3d18', 9], ['#e07b45', 5]]) {
        g.strokeStyle = w; g.lineWidth = l;
        g.beginPath(); g.ellipse(32, 28, 21, 14, 0, 0, 7); g.stroke();
        g.beginPath(); g.ellipse(32, 36, 21, 14, 0, 0, 7); g.stroke();
      }
    },
    [B.KINCIR]: (g, garis, isi) => {
      g.strokeStyle = '#8c5d33'; g.lineWidth = 6; g.beginPath(); g.arc(32, 32, 24, 0, 7); g.stroke();
      for (let i = 0; i < 8; i++) { const a = (i * Math.PI) / 4; garis('#c99759', 5, [[32, 32], [32 + Math.cos(a) * 29, 32 + Math.sin(a) * 29]]); }
      isi('#5c3a21', (p) => p.arc(32, 32, 7, 0, 7));
    },
    [B.PANEL]: (g, garis, isi) => {
      garis('#7b8a8c', 5, [[32, 40], [32, 58]]);
      isi('#1d3560', (p) => { p.moveTo(14, 12); p.lineTo(60, 12); p.lineTo(50, 44); p.lineTo(4, 44); });
      for (const x of [29, 44]) garis('#9fb6d8', 2, [[x, 13], [x - 10, 43]]);
      garis('#9fb6d8', 2, [[9, 28], [55, 28]]);
    },
    robot: (g, garis, isi) => {
      isi('#d98a4b', (p) => p.roundRect(12, 20, 40, 30, 7));
      isi('#3b4752', (p) => p.roundRect(8, 48, 48, 10, 5));
      for (const x of [23, 41]) isi('#eef7f3', (p) => p.arc(x, 33, 6, 0, 7));
      for (const x of [23, 41]) isi('#12202b', (p) => p.arc(x, 33, 2.5, 0, 7));
      garis('#3b4752', 4, [[32, 20], [32, 8]]);
      isi('#f4b41a', (p) => p.arc(32, 8, 4, 0, 7));
    },
  }[id];
  if (!gambar) return null;
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d');
  g.lineCap = 'round';
  const garis = (warna, tebal, titik) => {
    g.strokeStyle = warna; g.lineWidth = tebal;
    g.beginPath(); titik.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke();
  };
  const isi = (warna, jalur) => { g.fillStyle = warna; g.beginPath(); jalur(g); g.fill(); };
  gambar(g, garis, isi);
  return c.toDataURL();
}

export function ikonBalok(kanvas, id) {
  const khusus = ikonKhusus(id);
  if (khusus) return khusus;
  const [atas, sisi] = lapisBalok(id);
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d');
  const muka = (img, a, b, cc, d, e, f, gelap) => {
    g.save(); g.setTransform(a, b, cc, d, e, f); g.drawImage(img, 0, 0);
    if (gelap) { g.globalCompositeOperation = 'source-atop'; g.fillStyle = `rgba(0,20,40,${gelap})`; g.fillRect(0, 0, 64, 64); }
    g.restore();
  };
  // gambar kubus isometrik: tiap sisi digelapkan pada kanvas sementara
  const teduh = (img, k) => {
    const t = document.createElement('canvas'); t.width = t.height = 64;
    const q = t.getContext('2d'); q.drawImage(img, 0, 0);
    q.globalCompositeOperation = 'source-atop'; q.fillStyle = `rgba(0,20,40,${k})`; q.fillRect(0, 0, 64, 64);
    return t;
  };
  muka(kanvas[atas], 30 / 64, 15 / 64, -30 / 64, 15 / 64, 32, 2, 0);
  muka(teduh(kanvas[sisi], 0.16), 30 / 64, 15 / 64, 0, 30 / 64, 2, 17, 0);
  muka(teduh(kanvas[sisi], 0.34), 30 / 64, -15 / 64, 0, 30 / 64, 32, 32, 0);
  return c.toDataURL();
}
