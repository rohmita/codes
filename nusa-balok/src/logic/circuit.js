// Rangkaian logika: kabel/logam sebagai penghantar, gerbang berarah.
import { B, PENGHANTAR, BERARAH } from './blocks.js';
import { World, TETANGGA, ARAH } from './world.js';
import { TEMPAT } from './generate.js';

const AKTIF = new Set([B.KABEL, B.LOGAM, B.LAMPU, B.S_CAHAYA, B.S_KAPAL, B.DAN, B.ATAU, B.TIDAK]);
export const JANGKAUAN_SENSOR_KAPAL = 16;

export function komponenRangkaian(w) {
  const k = [];
  for (const i of w.pasang) if (AKTIF.has(w.data[i])) k.push(i);
  return k;
}

// lingkungan: { siang, kapal }. Mengembalikan status lampu, gerbang, sensor.
export function hitungRangkaian(w, lingkungan) {
  const semua = komponenRangkaian(w);
  // jaringan penghantar
  const jaringDari = new Map();
  let nJaring = 0;
  for (const i of semua) {
    if (!PENGHANTAR.has(w.data[i]) || jaringDari.has(i)) continue;
    const n = nJaring++;
    const antre = [i];
    jaringDari.set(i, n);
    while (antre.length) {
      const [x, y, z] = World.xyz(antre.pop());
      for (const [dx, dy, dz] of TETANGGA) {
        if (!w.di(x + dx, y + dy, z + dz)) continue;
        const j = World.idx(x + dx, y + dy, z + dz);
        if (PENGHANTAR.has(w.data[j]) && w.pasang.has(j) && !jaringDari.has(j)) { jaringDari.set(j, n); antre.push(j); }
      }
    }
  }

  const sensor = new Map();
  for (const i of semua) {
    const [x, y, z] = World.xyz(i);
    if (w.data[i] === B.S_CAHAYA) sensor.set(i, lingkungan.siang && w.kenaLangit(x, y, z));
    if (w.data[i] === B.S_KAPAL) {
      const dekat = Math.hypot(x - TEMPAT.mercusuar.x, z - TEMPAT.mercusuar.z) <= JANGKAUAN_SENSOR_KAPAL;
      sensor.set(i, lingkungan.kapal && dekat);
    }
  }
  const gerbang = new Map(semua.filter((i) => BERARAH.has(w.data[i])).map((i) => [i, false]));
  let jaring = new Array(nJaring).fill(false);

  const ujung = (i) => {
    const [x, y, z] = World.xyz(i);
    const [dx, dy, dz] = ARAH[w.arah[i]];
    return w.di(x + dx, y + dy, z + dz) ? World.idx(x + dx, y + dy, z + dz) : -1;
  };
  // Nilai-nilai yang masuk ke sel i dari sekelilingnya (kecuali sisi keluaran).
  const masukan = (i, keluar) => {
    const [x, y, z] = World.xyz(i);
    const nilai = [];
    for (const [dx, dy, dz] of TETANGGA) {
      if (!w.di(x + dx, y + dy, z + dz)) continue;
      const j = World.idx(x + dx, y + dy, z + dz);
      if (j === keluar) continue;
      if (jaringDari.has(j)) nilai.push({ dari: 'j' + jaringDari.get(j), v: jaring[jaringDari.get(j)] });
      else if (sensor.has(j)) nilai.push({ dari: j, v: sensor.get(j) });
      else if (gerbang.has(j) && ujung(j) === i) nilai.push({ dari: j, v: gerbang.get(j) });
    }
    // satu jaringan yang menempel di dua sisi dihitung satu masukan
    return [...new Map(nilai.map((n) => [n.dari, n.v])).values()];
  };

  let stabil = false;
  for (let putaran = 0; putaran < 40 && !stabil; putaran++) {
    stabil = true;
    const baru = new Array(nJaring).fill(false);
    for (const [i, v] of sensor) {
      if (!v) continue;
      const [x, y, z] = World.xyz(i);
      for (const [dx, dy, dz] of TETANGGA) {
        const n = w.di(x + dx, y + dy, z + dz) ? jaringDari.get(World.idx(x + dx, y + dy, z + dz)) : undefined;
        if (n !== undefined) baru[n] = true;
      }
    }
    for (const [i, v] of gerbang) {
      const n = jaringDari.get(ujung(i));
      if (v && n !== undefined) baru[n] = true;
    }
    if (baru.some((v, k) => v !== jaring[k])) stabil = false;
    jaring = baru;
    for (const [i] of gerbang) {
      const m = masukan(i, ujung(i));
      const id = w.data[i];
      const v = id === B.DAN ? m.length >= 2 && m.every(Boolean) : id === B.ATAU ? m.some(Boolean) : !m.some(Boolean);
      if (v !== gerbang.get(i)) { gerbang.set(i, v); stabil = false; }
    }
  }

  const lampu = new Map();
  for (const i of semua) if (w.data[i] === B.LAMPU) lampu.set(i, masukan(i, -1).some(Boolean));
  return { lampu, gerbang, sensor, jaring, jaringDari, stabil };
}

export const BARIS_UJI = [
  { siang: true, kapal: false, nama: 'Siang, tanpa kapal', harus: false },
  { siang: true, kapal: true, nama: 'Siang, ada kapal', harus: false },
  { siang: false, kapal: false, nama: 'Malam, tanpa kapal', harus: false },
  { siang: false, kapal: true, nama: 'Malam, ada kapal', harus: true },
];

export function ujiMercusuar(w) {
  const d = TEMPAT.mercusuar.dudukan;
  const i = World.idx(d.x, d.y, d.z);
  const adaLampu = w.get(d.x, d.y, d.z) === B.LAMPU;
  const baris = BARIS_UJI.map((b) => {
    const r = hitungRangkaian(w, b);
    const nyala = adaLampu && !!r.lampu.get(i);
    return { ...b, nyala, benar: nyala === b.harus, stabil: r.stabil };
  });
  const gerbang = komponenRangkaian(w).filter((k) => BERARAH.has(w.data[k])).length;
  return { adaLampu, baris, lulus: adaLampu && baris.every((b) => b.benar && b.stabil), gerbang };
}
