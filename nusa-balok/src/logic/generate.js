// Pulau tetap (benih tetap) dengan tempat-tempat misi yang dirancang.
import { B } from './blocks.js';
import { World, W, H, D } from './world.js';

export const LAUT = 7; // sel air laut tertinggi (permukaan di y = 8)

export const TEMPAT = {
  awal: { x: 46.5, z: 78.5 },
  meja: { x: 44, y: 10, z: 72 },
  dermaga: { x: 60, y: 7, z: 80 },
  zonaRakit: { x0: 63, x1: 71, z0: 75, z1: 86 },
  // ngarai: 12 sel dari x0 sampai x1; dek jembatan di y = dek
  jembatan: { x0: 62, x1: 73, z0: 43, z1: 55, dek: 13 },
  tanggaNgarai: { x: 57, y: 12, z: 61 },
  sawah: { x0: 49, x1: 57, z0: 51, z1: 57, tanah: 14, saluranZ: 54, cx: 53, cz: 54 },
  airTerjun: { x0: 43, x1: 49, z0: 27, z1: 32, h: 3 },
  jeram: { x0: 74, x1: 81, z0: 62, z1: 69, h: 1 },
  mercusuar: { x: 14, z: 74, dudukan: { x: 14, y: 18, z: 74 } },
  gua: { x: 22, y: 10, z: 24, mulut: { x: 22, z: 37 } },
  kolamAtas: { x: 46, z: 20, level: 11 },
};

export function acak(benih) {
  let a = benih >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hash2(x, z, s) {
  let h = Math.imul(x | 0, 374761393) ^ Math.imul(z | 0, 668265263) ^ Math.imul(s, 2246822519);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
function derau(x, z, skala, s) {
  const fx = x / skala, fz = z / skala, ix = Math.floor(fx), iz = Math.floor(fz);
  const tx = fx - ix, tz = fz - iz;
  const u = tx * tx * (3 - 2 * tx), v = tz * tz * (3 - 2 * tz);
  const a = hash2(ix, iz, s), b = hash2(ix + 1, iz, s), c = hash2(ix, iz + 1, s), d = hash2(ix + 1, iz + 1, s);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}

const dalam = (x, z, r) => x >= r.x0 && x <= r.x1 && z >= r.z0 && z <= r.z1;
const jarakKotak = (x, z, r) => Math.max(r.x0 - x, 0, x - r.x1) + Math.max(r.z0 - z, 0, z - r.z1);

function jarakGaris(x, z, a, b) {
  const dx = b[0] - a[0], dz = b[1] - a[1];
  const t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1)));
  return Math.hypot(x - a[0] - t * dx, z - a[1] - t * dz);
}

// ruas sungai: titik awal, titik akhir, sel air tertinggi, lebar
const SUNGAI = [
  { a: [46, 19], b: [46, 27], level: 11, r: 2.2 },
  { a: [46, 28], b: [47, 33], level: 8, r: 2.6 },
  { a: [47, 33], b: [56, 36], level: 8, r: 2.0 },
  { a: [56, 36], b: [67, 38], level: 8, r: 2.2 },
  { a: [68, 63], b: [75, 65], level: 8, r: 2.4 },
  { a: [76, 65], b: [92, 68], level: 7, r: 2.6 },
];

const NGARAI = { x0: 62, x1: 73, z0: 36, z1: 63 };
const DATAR_NGARAI = { x0: 55, x1: 80, z0: 41, z1: 59 };
const DATAR_SAWAH = { x0: 48, x1: 58, z0: 50, z1: 58 };
const TELUK = { x0: 56, x1: 76, z0: 74, z1: 91 };

export function buatPulau(benih = 2026) {
  const w = new World();
  const rnd = acak(benih);
  const tinggi = new Int8Array(W * D);
  const air = new Int8Array(W * D).fill(-1); // sel air tertinggi per kolom (-1 = tidak berair)
  const sungai = new Uint8Array(W * D);
  const T = (x, z) => tinggi[x + z * W];

  for (let z = 0; z < D; z++) for (let x = 0; x < W; x++) {
    const r = Math.hypot((x - 48) / 1.04, z - 47) / (42 + derau(x, z, 13, 3) * 6 - 2);
    let h;
    if (r > 1) h = Math.max(2, Math.round(6 - (r - 1) * 22));
    else if (r > 0.86) h = 8;
    else h = 9 + (derau(x, z, 15, 7) > 0.62 ? 1 : 0);
    // bukit barat laut
    const db = Math.hypot(x - 22, z - 24);
    if (db < 17 && r <= 1) h = Math.max(h, Math.round(9 + 14 * (1 - db / 17) + (derau(x, z, 5, 11) - 0.5) * 1.4));
    // tanah tinggi di sekitar kolam atas
    const dk = Math.hypot(x - 46, z - 21);
    if (dk < 11) h = Math.max(h, Math.min(12, Math.round(12 - Math.max(0, dk - 7))));
    // dataran ngarai (lereng 1 balok per langkah)
    h = Math.max(h, 13 - jarakKotak(x, z, DATAR_NGARAI));
    h = Math.max(h, 14 - jarakKotak(x, z, DATAR_SAWAH));
    // tanjung mercusuar
    const dm = Math.hypot(x - 14, z - 74);
    if (dm < 7) h = 10; else if (dm < 10) h = Math.max(h, 8);
    // kemah
    if (Math.hypot(x - 46, z - 74) < 8) h = 9;
    // teluk rakit
    const jt = jarakKotak(x, z, TELUK);
    if (jt === 0) h = 4; else if (jt <= 2) h = Math.min(h, 8);
    tinggi[x + z * W] = Math.min(h, H - 6);
  }

  // ukir sungai, ngarai, lalu tanggul agar air tidak tumpah
  for (let z = 0; z < D; z++) for (let x = 0; x < W; x++) {
    const i = x + z * W;
    for (const s of SUNGAI) {
      if (jarakGaris(x, z, s.a, s.b) <= s.r) {
        tinggi[i] = Math.min(tinggi[i], s.level - 2);
        air[i] = air[i] < 0 ? s.level : Math.min(air[i], s.level);
        sungai[i] = 1;
      }
    }
    if (dalam(x, z, NGARAI)) { tinggi[i] = 6; air[i] = 8; sungai[i] = 1; }
  }
  for (let z = 0; z < D; z++) for (let x = 0; x < W; x++) {
    const i = x + z * W;
    if (sungai[i]) continue;
    for (const s of SUNGAI) {
      const d = jarakGaris(x, z, s.a, s.b);
      if (d <= s.r + 2.2 && s.level > LAUT) tinggi[i] = Math.max(tinggi[i], s.level + 1);
    }
    if (tinggi[i] < LAUT) air[i] = LAUT;
  }
  // tanggul ujung kolam atas di sisi air terjun
  for (let x = 42; x <= 50; x++) if (!sungai[x + 27 * W]) tinggi[x + 27 * W] = 12;

  // isi lapisan
  for (let z = 0; z < D; z++) for (let x = 0; x < W; x++) {
    const h = T(x, z);
    const dm = Math.hypot(x - 14, z - 74);
    const pantai = h <= 8 && !sungai[x + z * W];
    for (let y = 0; y <= h; y++) {
      let id = B.BATU;
      if (y === 0) id = B.DASAR;
      else if (dm < 7 || dalam(x, z, NGARAI)) id = B.BATU;
      else if (y > h - 3) id = pantai || h < LAUT ? B.PASIR : B.TANAH;
      w.data[World.idx(x, y, z)] = id;
    }
    for (let y = h + 1; y <= air[x + z * W]; y++) w.data[World.idx(x, y, z)] = B.AIR;
  }

  const isi = (x, y, z, id) => { if (w.di(x, y, z)) w.data[World.idx(x, y, z)] = id; };
  const ambil = (x, y, z) => w.get(x, y, z);

  // dinding ngarai berupa batu dengan puncak tanah
  for (let z = NGARAI.z0; z <= NGARAI.z1; z++) for (const x of [NGARAI.x0 - 1, NGARAI.x1 + 1]) {
    for (let y = 1; y < T(x, z); y++) isi(x, y, z, B.BATU);
  }

  // tangga turun ke ngarai (tebing barat)
  for (let k = 0; k <= 5; k++) {
    const x = 56 + k, atas = 12 - k;
    for (const z of [60, 61, 62]) {
      for (let y = 1; y <= atas; y++) isi(x, y, z, B.BATU);
      for (let y = atas + 1; y < 18; y++) isi(x, y, z, y <= 8 && atas < 8 ? B.AIR : B.UDARA);
    }
  }

  // gua: lorong dan ruang di dalam bukit
  for (let z = 27; z <= 37; z++) for (let x = 21; x <= 23; x++) {
    for (let y = 1; y <= 9; y++) if (ambil(x, y, z) !== B.DASAR) isi(x, y, z, B.BATU);
    for (let y = 10; y <= 12; y++) isi(x, y, z, B.UDARA);
  }
  for (let z = 19; z <= 27; z++) for (let x = 17; x <= 27; x++) {
    for (let y = 10; y <= 13; y++) isi(x, y, z, B.UDARA);
    isi(x, 9, z, B.BATU);
  }
  // bijih: urat di dinding dan lantai gua, lalu singkapan di bukit
  let bijih = 0;
  for (let z = 18; z <= 36; z++) for (let x = 16; x <= 28; x++) for (let y = 9; y <= 14; y++) {
    if (ambil(x, y, z) !== B.BATU && ambil(x, y, z) !== B.TANAH) continue;
    const dekatUdara = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]
      .some(([a, b, c]) => ambil(x + a, y + b, z + c) === B.UDARA);
    if (dekatUdara && derau(x + y * 3, z - y * 5, 2, 31) > 0.62) { isi(x, y, z, B.BIJIH); bijih++; }
  }
  for (const [cx, cz] of [[31, 19], [14, 30], [29, 31], [33, 27]]) {
    for (let k = 0; k < 9; k++) {
      const x = cx + (k % 3) - 1, z = cz + Math.floor(k / 3) - 1;
      if (rnd() < 0.8) { isi(x, T(x, z), z, B.BIJIH); bijih++; }
    }
  }

  // tanah liat di tepi sungai
  const petakLiat = [[40, 36, 5], [53, 31, 4], [80, 60, 5], [40, 24, 3], [58, 33, 3]];
  for (const [cx, cz, r] of petakLiat) {
    for (let z = cz - r; z <= cz + r; z++) for (let x = cx - r; x <= cx + r; x++) {
      if (!w.di(x, 0, z) || sungai[x + z * W] || Math.hypot(x - cx, z - cz) > r) continue;
      for (let y = T(x, z); y > T(x, z) - 3 && y > 0; y--) isi(x, y, z, B.LIAT);
    }
  }

  // kolam atas: pastikan sisi kolam tertahan
  for (let z = 17; z <= 27; z++) for (let x = 41; x <= 51; x++) {
    if (sungai[x + z * W]) continue;
    const dekat = SUNGAI[0];
    if (jarakGaris(x, z, dekat.a, dekat.b) <= dekat.r + 1.5) for (let y = T(x, z) + 1; y <= 11; y++) isi(x, y, z, B.TANAH);
  }

  // dermaga kayu
  for (let x = 52; x <= 61; x++) for (let z = 79; z <= 81; z++) {
    if (ambil(x, 7, z) === B.AIR || x >= 56) isi(x, 7, z, B.KAYU);
  }

  // sawah: petak rata, saluran kosong, benih padi kering
  const S = TEMPAT.sawah;
  for (let x = S.x0; x <= S.x1; x++) for (let z = S.z0; z <= S.z1; z++) {
    for (let y = S.tanah - 2; y <= S.tanah; y++) isi(x, y, z, B.TANAH);
    for (let y = S.tanah + 1; y < S.tanah + 6; y++) isi(x, y, z, B.UDARA);
  }
  for (let x = S.x0 + 1; x <= S.x1 - 1; x++) {
    isi(x, S.tanah, S.saluranZ, B.UDARA);
    for (const dz of [-2, -1, 1, 2]) isi(x, S.tanah + 1, S.saluranZ + dz, B.BIBIT);
  }

  // mercusuar: menara batu 3×3 dan tangga melingkar
  const M = TEMPAT.mercusuar;
  for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) {
    for (let y = 11; y <= 17; y++) isi(M.x + dx, y, M.z + dz, (y === 13 || y === 15) ? B.BATA : B.BATU);
  }
  const tangga = [[2, 1], [2, 0], [2, -1], [2, -2], [1, -2], [0, -2], [-1, -2]];
  tangga.forEach(([dx, dz], k) => { for (let y = 11; y <= 11 + k; y++) isi(M.x + dx, y, M.z + dz, B.BATU); });

  // kemah: meja percobaan di bawah pendopo daun
  const Mj = TEMPAT.meja;
  isi(Mj.x, Mj.y, Mj.z, B.MEJA);
  for (const [dx, dz] of [[-2, -2], [2, -2], [-2, 1], [2, 1]]) {
    for (let y = 10; y <= 12; y++) isi(Mj.x + dx, y, Mj.z + dz, B.KAYU);
  }
  for (let dx = -2; dx <= 2; dx++) for (let dz = -2; dz <= 1; dz++) isi(Mj.x + dx, 13, Mj.z + dz, B.DAUN);

  // pohon hutan dan kelapa
  const bebas = (x, z) => {
    if (sungai[x + z * W]) return false;
    for (const r of [TELUK, DATAR_SAWAH, { x0: 39, x1: 53, z0: 68, z1: 84 }, TEMPAT.jembatan,
      { x0: 57, x1: 79, z0: 40, z1: 60 }, { x0: 6, x1: 22, z0: 66, z1: 82 }, { x0: 18, x1: 26, z0: 33, z1: 42 },
      { x0: 41, x1: 51, z0: 25, z1: 36 }]) if (jarakKotak(x, z, r) === 0) return false;
    return true;
  };
  const sudahAda = [];
  const jauh = (x, z, j) => sudahAda.every(([a, b]) => Math.abs(a - x) >= j || Math.abs(b - z) >= j);
  const pohon = (x, z, palem) => {
    const h = T(x, z), tg = palem ? 4 + Math.floor(rnd() * 2) : 3 + Math.floor(rnd() * 2);
    if (h + tg + 3 >= H || ambil(x, h + 1, z) !== B.UDARA) return;
    for (let y = 1; y <= tg; y++) isi(x, h + y, z, B.KAYU);
    const puncak = h + tg;
    const daun = (a, b, c) => { if (ambil(a, b, c) === B.UDARA) isi(a, b, c, B.DAUN); };
    if (palem) {
      daun(x, puncak + 1, z);
      for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        daun(x + a, puncak, z + b); daun(x + 2 * a, puncak, z + 2 * b); daun(x + 2 * a, puncak - 1, z + 2 * b);
      }
    } else {
      for (let dx = -2; dx <= 2; dx++) for (let dz = -2; dz <= 2; dz++) for (let dy = -1; dy <= 1; dy++) {
        if (Math.abs(dx) + Math.abs(dz) + Math.abs(dy) * 1.5 <= 2.8) daun(x + dx, puncak + dy, z + dz);
      }
      daun(x, puncak + 2, z);
    }
    sudahAda.push([x, z]);
  };
  for (let k = 0; k < 900 && sudahAda.length < 85; k++) {
    const hutan = rnd() < 0.75;
    const x = hutan ? 10 + Math.floor(rnd() * 28) : 8 + Math.floor(rnd() * 80);
    const z = hutan ? 36 + Math.floor(rnd() * 32) : 10 + Math.floor(rnd() * 80);
    const h = T(x, z);
    if (h < 9 || !bebas(x, z) || !jauh(x, z, 3) || ambil(x, h, z) !== B.TANAH) continue;
    pohon(x, z, false);
  }
  const nHutan = sudahAda.length;
  for (let k = 0; k < 600 && sudahAda.length < nHutan + 22; k++) {
    const x = 6 + Math.floor(rnd() * 84), z = 6 + Math.floor(rnd() * 84);
    if (T(x, z) !== 8 || !bebas(x, z) || !jauh(x, z, 4) || ambil(x, 8, z) !== B.PASIR) continue;
    pohon(x, z, true);
  }

  // batu lepas di pantai dekat kemah
  for (const [x, z] of [[40, 82], [43, 84], [49, 83], [37, 80], [52, 85], [41, 78], [50, 76], [35, 83], [47, 86], [33, 79]]) {
    const h = w.atas(x, z);
    if (ambil(x, h, z) !== B.AIR && h < H - 2 && ambil(x, h, z) !== B.KAYU && ambil(x, h, z) !== B.DAUN) isi(x, h + 1, z, B.BATU);
  }

  return { dunia: w, tinggi, air, sungai, jumlahBijih: bijih };
}
