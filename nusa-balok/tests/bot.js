// Pemain otomatis untuk uji: hanya memakai aksi permainan dan bahan yang benar-benar ada di pulau.
import { B, BLOK, blokDari } from '../src/logic/blocks.js';
import { World, W, H, D, TETANGGA } from '../src/logic/world.js';
import { TEMPAT } from '../src/logic/generate.js';

const ARAH4 = [[1, 0], [-1, 0], [0, 1], [0, -1]];

// Semua posisi kaki yang bisa dicapai dengan berjalan, melompat 1 balok, dan berenang.
export function jangkauan(game, mulai = TEMPAT.awal) {
  const w = game.dunia;
  const air = (x, y, z) => w.get(x, y, z) === B.AIR;
  const lapang = (x, y, z) => x >= 0 && z >= 0 && x < W && z < D && y < H && !w.padat(x, y, z);
  const bisa = (x, y, z) => lapang(x, y, z) && lapang(x, y + 1, z) && (w.padat(x, y - 1, z) || air(x, y, z) || air(x, y - 1, z));
  const sx = Math.floor(mulai.x), sz = Math.floor(mulai.z);
  let sy = w.atas(sx, sz) + 1;
  const set = new Set([World.idx(sx, sy, sz)]);
  const antre = [[sx, sy, sz]];
  const tambah = (x, y, z) => {
    if (y >= H || y < 1) return;
    const i = World.idx(x, y, z);
    if (!set.has(i) && bisa(x, y, z)) { set.add(i); antre.push([x, y, z]); }
  };
  while (antre.length) {
    const [x, y, z] = antre.pop();
    if (air(x, y, z) || air(x, y - 1, z)) { tambah(x, y + 1, z); tambah(x, y - 1, z); }
    for (const [dx, dz] of ARAH4) {
      const a = x + dx, c = z + dz;
      if (lapang(x, y + 2, z)) tambah(a, y + 1, c);
      for (let b = y; b > 0 && lapang(a, b, c) && lapang(a, b + 1, c); b--) {
        tambah(a, b, c);
        if (w.padat(a, b - 1, c) || air(a, b, c)) break;
      }
    }
  }
  return set;
}

export function dekatJangkauan(set, x, y, z, r = 5) {
  for (let dx = -r; dx <= r; dx++) for (let dz = -r; dz <= r; dz++) for (let dy = -r; dy <= 3; dy++) {
    const a = x + dx, b = y + dy, c = z + dz;
    if (a < 0 || c < 0 || b < 0 || a >= W || c >= D || b >= H) continue;
    if (Math.hypot(dx, dy + 1.6, dz) <= r + 0.5 && set.has(World.idx(a, b, c))) return true;
  }
  return false;
}

const terbuka = (w, x, y, z) => TETANGGA.some(([a, b, c]) => !w.padat(x + a, y + b, z + c));

// Gali bahan alami sampai tas berisi sedikitnya n. Melempar galat bila pulau tidak cukup.
export function kumpulkan(game, kunci, n) {
  const w = game.dunia, id = blokDari(kunci).id;
  const punya = () => game.tas[kunci] || 0;
  let jang = jangkauan(game);
  for (let putaran = 0; putaran < 40 && punya() < n; putaran++) {
    const calon = w.semuaDari(id)
      .filter(([x, y, z]) => !w.dipasang(x, y, z) && terbuka(w, x, y, z) && game.cekGali(x, y, z).bisa)
      // jangan bongkar bangunan misi bawaan
      .filter(([x, y, z]) => !(Math.abs(x - 44) <= 3 && Math.abs(z - 72) <= 3)
        && !(x >= 48 && x <= 62 && z >= 48 && z <= 63) && !(Math.hypot(x - 14, z - 74) < 8)
        && !(x >= 50 && x <= 62 && z >= 78 && z <= 82) && !(x >= 60 && x <= 75 && z >= 40 && z <= 58))
      .sort((p, q) => Math.hypot(p[0] - 44, p[2] - 72) - Math.hypot(q[0] - 44, q[2] - 72));
    let dapat = 0;
    for (const [x, y, z] of calon) {
      if (punya() >= n) break;
      if (w.get(x, y, z) !== id || !dekatJangkauan(jang, x, y, z)) continue;
      game.gali(x, y, z);
      dapat++;
    }
    if (!dapat) break;
    jang = jangkauan(game);
  }
  if (punya() < n) throw new Error(`Pulau tidak menyediakan cukup ${kunci}: ${punya()} dari ${n}`);
}

export function ambilAir(game, n = 1) {
  for (let k = 0; k < n; k++) game.gali(65, 7, 88);
}

// Jalur sel kosong yang menempel pada daratan (agar tertopang) dari a ke b, tidak termasuk keduanya.
export function rute(game, a, b) {
  const w = game.dunia;
  const kosong = (x, y, z) => w.di(x, y, z) && y < H - 1 && (w.get(x, y, z) === B.UDARA || w.get(x, y, z) === B.AIR);
  const bertumpu = (x, y, z) => TETANGGA.some(([p, q, r]) => w.alamPadat(x + p, y + q, z + r));
  const tujuan = World.idx(...b);
  const asal = new Map([[World.idx(...a), null]]);
  let tepi = [a];
  while (tepi.length) {
    const lanjut = [];
    for (const [x, y, z] of tepi) for (const [dx, dy, dz] of TETANGGA) {
      const n = [x + dx, y + dy, z + dz];
      if (!w.di(...n)) continue;
      const i = World.idx(...n);
      if (i === tujuan) {
        const jalur = [];
        for (let p = World.idx(x, y, z); asal.get(p) !== null; p = asal.get(p)) jalur.push(World.xyz(p));
        return jalur.reverse();
      }
      if (asal.has(i) || !kosong(...n) || !bertumpu(...n)) continue;
      asal.set(i, World.idx(x, y, z));
      lanjut.push(n);
    }
    tepi = lanjut;
  }
  throw new Error('Tidak ada rute kabel');
}

export function pasang(game, x, y, z, kunci, arah = 0) {
  if (!game.pasang(x, y, z, kunci, arah)) throw new Error(`Gagal memasang ${kunci} di ${x},${y},${z}: ${game.cekPasang(x, y, z, kunci)}`);
}

// ---------- penyelesaian tiap misi ----------
export function misi1(game) {
  kumpulkan(game, 'kayu', 3);
  kumpulkan(game, 'batu', 2);
  game.jawabTebakan('m1', 1);
  game.ujiGores('batu', 'kayu', 'a');
  const r = game.buatAlat('batu');
  if (!r.ok) throw new Error(r.teks);
}

export const SEL_RAKIT = [[65, 7, 80], [66, 7, 80], [65, 7, 81], [66, 7, 81]];
export function siapkan2(game) {
  game.jawabTebakan('m2', 1);
  kumpulkan(game, 'kayu', 4);
  for (const [x, y, z] of SEL_RAKIT) pasang(game, x, y, z, 'kayu');
}
export function misi2(game) {
  siapkan2(game);
  const h = game.ujiRakit(true);
  if (!h.ok) throw new Error(h.alasan);
  return h;
}

export function misi3(game) {
  game.jawabTebakan('m3', 1);
  kumpulkan(game, 'batu', 1);
  kumpulkan(game, 'kayu', 17);
  const z = 49, dek = TEMPAT.jembatan.dek;
  pasang(game, 67, 7, z, 'batu');
  for (let y = 8; y <= 12; y++) pasang(game, 67, y, z, 'kayu');
  for (let x = 62; x <= 67; x++) pasang(game, x, dek, z, 'kayu');
  for (let x = 68; x <= 73; x++) pasang(game, x, dek, z, 'kayu');
}

export const URUTAN_PERCOBAAN = [
  { bahan: 'kayu', campuran: null, suhu: 500, tungku: 'tertutup' },
  { bahan: 'kayu', campuran: null, suhu: 300, tungku: 'tertutup' },
  { bahan: 'daun', campuran: null, suhu: 400, tungku: 'terbuka' },
  { bahan: 'daun', campuran: null, suhu: 200, tungku: 'terbuka' },
  { bahan: 'liat', campuran: null, suhu: 900, tungku: 'terbuka' },
  { bahan: 'liat', campuran: null, suhu: 800, tungku: 'terbuka' },
  { bahan: 'pasir', campuran: 'abu', suhu: 1100, tungku: 'terbuka' },
  { bahan: 'pasir', campuran: null, suhu: 1100, tungku: 'terbuka' },
  { bahan: 'bijih', campuran: 'arang', suhu: 1100, tungku: 'tertutup' },
  { bahan: 'bijih', campuran: 'arang', suhu: 1000, tungku: 'tertutup' },
];
export function siapkan4(game) {
  game.jawabTebakan('m4', 0);
  kumpulkan(game, 'kayu', 8);
  kumpulkan(game, 'daun', 8);
  kumpulkan(game, 'liat', 4);
  kumpulkan(game, 'pasir', 4);
  kumpulkan(game, 'bijih', 3);
}
export function misi4(game) {
  siapkan4(game);
  for (const cfg of URUTAN_PERCOBAAN) {
    const r = game.cobaPercobaan(cfg);
    if (!r.ok) throw new Error(r.teks);
    // sediakan arang untuk bahan bakar suhu tinggi
    if (cfg.suhu === 300 && game.resep.arang) game.produksi('arang', 4);
  }
}

// Menambang dan memproduksi logam, kaca, bata secukupnya.
export function produksiSampai(game, kunci, n) {
  while ((game.tas[kunci] || 0) < n) {
    if (kunci === 'logam') { kumpulkan(game, 'bijih', 1); siapArang(game, 1); if (!game.produksi('logam')) throw new Error('logam'); }
    else if (kunci === 'kaca') { kumpulkan(game, 'pasir', 1); siapAbu(game, 1); siapArang(game, 1); if (!game.produksi('kaca')) throw new Error('kaca'); }
    else if (kunci === 'bata') { kumpulkan(game, 'liat', 2); siapArang(game, 1); if (!game.produksi('bata')) throw new Error('bata'); }
  }
}
function siapArang(game, n) { while ((game.tas.arang || 0) < n) { kumpulkan(game, 'kayu', 1); game.produksi('arang'); } }
function siapAbu(game, n) { while ((game.tas.abu || 0) < n) { kumpulkan(game, 'daun', 1); game.produksi('abu'); } }

export const POMPA = [62, 8, 54];
export const KINCIR = [46, 8, 30];
export function siapkan5(game) {
  game.jawabTebakan('m5', 0);
  produksiSampai(game, 'logam', 3);
  kumpulkan(game, 'kayu', 4);
  for (const k of ['pompa', 'kincir']) if (!game.rakit(k)) throw new Error('rakit ' + k);
  pasang(game, ...POMPA, 'pompa');
  pasang(game, ...KINCIR, 'kincir');
  const jalur = rute(game, KINCIR, POMPA);
  const gulung = Math.ceil(jalur.length / 8);
  produksiSampai(game, 'logam', gulung);
  if (!game.rakit('kabel', gulung)) throw new Error('rakit kabel');
  for (const p of jalur) pasang(game, ...p, 'kabel');
  return jalur.length;
}
export function tumbuhkanPadi(game) {
  game.lompatWaktu('siang');
  for (let t = 0; t < 120 && !game.misi.m5?.selesai; t++) game.tick(1);
}
export function misi5(game) {
  siapkan5(game);
  const h = game.nyalakanPompa(POMPA, true);
  if (!h.cukup) throw new Error(h.masalah);
  tumbuhkanPadi(game);
  return h;
}

export const RANGKAIAN = [
  [[14, 18, 74], 'lampu', 0],
  [[13, 18, 74], 'gerbangDan', 0],
  [[13, 18, 73], 'gerbangTidak', 1],
  [[12, 18, 73], 'sensorCahaya', 0],
  [[13, 18, 75], 'sensorKapal', 0],
];
export function siapkan6(game) {
  game.jawabTebakan('m6', 0);
  produksiSampai(game, 'logam', 6);
  produksiSampai(game, 'kaca', 2);
  produksiSampai(game, 'bata', 2);
  for (const k of ['lampu', 'sensorCahaya', 'sensorKapal', 'gerbangDan', 'gerbangTidak']) if (!game.rakit(k)) throw new Error('rakit ' + k);
  for (const [p, k, a] of RANGKAIAN) pasang(game, ...p, k, a);
}
export function misi6(game) {
  siapkan6(game);
  const h = game.ujiMercusuar([false, false, false, true]);
  if (!h.lulus) throw new Error('mercusuar gagal ' + JSON.stringify(h.baris));
  return h;
}

export const PROGRAM_ROBOT = [{ c: 'ulang', n: 8, isi: [{ c: 'gali' }, { c: 'maju' }] }];
export function siapkanRobot(game) {
  game.jawabTebakan('robot', 0);
  produksiSampai(game, 'logam', 3);
  produksiSampai(game, 'kaca', 1);
  if (!game.rakit('robot')) throw new Error('rakit robot');
  game.taruhRobot(21, 10, 33, 2);
}
export function misiRobot(game) {
  siapkanRobot(game);
  const langkah = game.mulaiRobot(PROGRAM_ROBOT);
  let r;
  do { r = langkah(); } while (!r.selesai);
  return r;
}

export function sampingan(game) {
  // garam
  ambilAir(game, 1);
  game.cobaPercobaan({ bahan: 'air', suhu: 100, tungku: 'terbuka' });
  // harta
  kumpulkan(game, 'bijih', Math.max(0, (game.tas.bijih || 0) + 12 - game.stat.bijih));
  // kebun: tanam di atas tanah dekat sungai
  kumpulkan(game, 'daun', 8);
  game.rakit('bibit', 2);
  const w = game.dunia;
  let ditanam = 0;
  for (let z = 30; z < 46 && ditanam < 4; z++) for (let x = 38; x < 56 && ditanam < 4; x += 3) {
    const y = w.atas(x, z) + 1;
    if (w.get(x, y - 1, z) !== B.TANAH || !game.cekTumbuh(x, y, z).air) continue;
    if (game.pasang(x, y, z, 'bibit')) ditanam++;
  }
  game.lompatWaktu('siang');
  for (let t = 0; t < 90; t++) game.tick(1);
  // lampu tidur kemah
  produksiSampai(game, 'logam', 3);
  produksiSampai(game, 'kaca', 2);
  produksiSampai(game, 'bata', 1);
  for (const k of ['lampu', 'sensorCahaya', 'gerbangTidak']) game.rakit(k);
  const x = 48, z = 74, y = w.atas(x, z) + 1;
  pasang(game, x, y, z, 'gerbangTidak', 0);
  pasang(game, x + 1, y, z, 'lampu');
  pasang(game, x - 1, y, z, 'sensorCahaya');
  game.tick(1.1);
}

export const SEMUA_MISI = [misi1, misi2, misi3, misi4, misi5, misi6, misiRobot];
export { BLOK };
