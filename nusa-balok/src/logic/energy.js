// Energi: kincir air, panel surya, pompa. Daya terbatas dan harus dihitung.
import { B, PENGHANTAR } from './blocks.js';
import { World, TETANGGA } from './world.js';
import { TEMPAT, LAUT } from './generate.js';

export const G = 9.8;
export const DEBIT_SUNGAI = 0.1; // m³/s
export const ETA_KINCIR = 0.5;
export const ETA_POMPA = 0.6;
export const DAYA_PANEL = 150; // W, rata-rata siang
export const DEBIT_SAWAH = 8; // L/s
export const JARAK_PIPA = 16; // m
export const MUKA_SAWAH = TEMPAT.sawah.tanah + 1; // m

const dalam = (x, z, r) => x >= r.x0 && x <= r.x1 && z >= r.z0 && z <= r.z1;

export const dayaKincir = (h) => ETA_KINCIR * 1000 * G * DEBIT_SUNGAI * h;

export function adaAirDekat(w, x, y, z) {
  return [[1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1], [0, -1, 0]].some(([a, b, c]) => w.get(x + a, y + b, z + c) === B.AIR);
}

// Tempat di sungai menentukan beda tinggi (h). Laut tidak punya arus.
export function tapak(sungai, x, z) {
  if (dalam(x, z, TEMPAT.airTerjun)) return { id: 'terjun', nama: 'Air terjun', h: TEMPAT.airTerjun.h };
  if (dalam(x, z, TEMPAT.jeram)) return { id: 'jeram', nama: 'Jeram', h: TEMPAT.jeram.h };
  const dekatSungai = [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => sungai[x + a + (z + b) * 96]);
  if (dekatSungai) return { id: 'tenang', nama: 'Arus tenang', h: 0.2 };
  return { id: 'diam', nama: 'Air tanpa arus', h: 0 };
}

export function jaringanDari(w, x, y, z) {
  const jaring = new Set([World.idx(x, y, z)]);
  const perangkat = new Set();
  const antre = [[x, y, z]];
  while (antre.length) {
    const [a, b, c] = antre.pop();
    for (const [dx, dy, dz] of TETANGGA) {
      const p = a + dx, q = b + dy, r = c + dz;
      if (!w.di(p, q, r)) continue;
      const id = w.get(p, q, r), i = World.idx(p, q, r);
      if (PENGHANTAR.has(id) && !jaring.has(i)) { jaring.add(i); antre.push([p, q, r]); }
      else if (id === B.KINCIR || id === B.PANEL) perangkat.add(i);
    }
  }
  return { jaring, perangkat: [...perangkat].map((i) => World.xyz(i)) };
}

export function hitungPompa(w, sungai, pompa, siang) {
  const [x, y, z] = pompa;
  const hasil = { daya: 0, rincian: [], H: 0, debit: 0, cukup: false, masalah: null, jaringan: 0 };
  // muka air yang disedot
  let muka = -1;
  for (const [a, b, c] of [[1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1], [0, -1, 0]]) {
    if (w.get(x + a, y + b, z + c) !== B.AIR) continue;
    let yy = y + b;
    while (w.get(x + a, yy + 1, z + c) === B.AIR) yy++;
    muka = Math.max(muka, yy);
  }
  if (muka < 0) { hasil.masalah = 'Pompa tidak menyentuh air.'; return hasil; }
  const jarak = Math.hypot(x - TEMPAT.sawah.cx, z - TEMPAT.sawah.cz);
  if (jarak > JARAK_PIPA) { hasil.masalah = `Pipa tidak sampai: pompa ${Math.round(jarak)} m dari sawah, pipa hanya ${JARAK_PIPA} m.`; return hasil; }
  hasil.H = Math.max(1, MUKA_SAWAH - (muka + 1));
  const { jaring, perangkat } = jaringanDari(w, x, y, z);
  hasil.jaringan = jaring.size - 1;
  const tapakTerpakai = new Map();
  for (const [a, b, c] of perangkat) {
    if (w.get(a, b, c) === B.PANEL) {
      const terang = siang && w.kenaLangit(a, b, c);
      hasil.rincian.push({ nama: 'Panel surya', daya: terang ? DAYA_PANEL : 0, ket: !siang ? 'malam' : terang ? 'kena matahari' : 'tertutup' });
    } else {
      if (!adaAirDekat(w, a, b, c)) { hasil.rincian.push({ nama: 'Kincir', daya: 0, ket: 'tidak menyentuh air' }); continue; }
      const t = tapak(sungai, a, c);
      if (tapakTerpakai.has(t.id)) { hasil.rincian.push({ nama: 'Kincir', daya: 0, ket: `berbagi arus di ${t.nama.toLowerCase()}` }); continue; }
      tapakTerpakai.set(t.id, true);
      hasil.rincian.push({ nama: 'Kincir', daya: Math.round(dayaKincir(t.h)), ket: `${t.nama.toLowerCase()}, h = ${t.h} m` });
    }
  }
  hasil.daya = hasil.rincian.reduce((s, r) => s + r.daya, 0);
  hasil.debit = (hasil.daya * ETA_POMPA) / (1000 * G * hasil.H) * 1000;
  hasil.asin = muka <= LAUT && !sungai[x + z * 96] && ![[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => sungai[x + a + (z + b) * 96]);
  hasil.cukup = hasil.debit >= DEBIT_SAWAH && !hasil.asin;
  if (!hasil.cukup) {
    hasil.masalah = hasil.daya === 0 ? 'Pompa tidak mendapat daya. Hubungkan pembangkit dengan kabel.'
      : hasil.asin ? 'Air laut asin, padi akan mati. Cari air tawar.'
        : `Debit hanya ${hasil.debit.toFixed(1)} L/s, sawah perlu ${DEBIT_SAWAH} L/s.`;
  }
  return hasil;
}
