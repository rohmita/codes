// Uji aturan dunia satu per satu, termasuk kasus yang seharusnya gagal.
import test from 'node:test';
import assert from 'node:assert/strict';
import { Game, SEHARI, SIANG } from '../src/logic/game.js';
import { B, BLOK, BAHAN_UTAMA } from '../src/logic/blocks.js';
import { World } from '../src/logic/world.js';
import { TEMPAT } from '../src/logic/generate.js';
import * as resep from '../src/logic/recipes.js';
import * as energi from '../src/logic/energy.js';
import * as logika from '../src/logic/circuit.js';
import { kapasitas } from '../src/logic/physics.js';
import * as bot from './bot.js';

const baru = (tas = {}) => { const g = new Game(); g.tas = { kayu: 60, batu: 40, pasir: 10, tanah: 10, daun: 30, arang: 10, bata: 20, logam: 20, kabel: 40, liat: 5, ...tas }; return g; };
const Z = 49, DEK = TEMPAT.jembatan.dek;

test('ada 15 jenis balok bahan, masing-masing punya sifat yang bisa diperiksa', () => {
  assert.equal(BAHAN_UTAMA.length, 15);
  for (const id of BAHAN_UTAMA) {
    const b = BLOK[id];
    assert.ok(b.rho > 0 && b.nama && b.leleh !== undefined && b.panas !== undefined, b.kunci);
  }
  const g = new Game();
  const info = g.periksa(44, 10, 72);
  assert.ok(info.baris.some(([k]) => k === 'Massa jenis'));
});

for (const [kunci, batas] of [['kayu', 5], ['batu', 2], ['logam', 8], ['tanah', 1]]) {
  test(`batas gantung ${kunci}: ${batas} balok bertahan, berikutnya runtuh`, () => {
    const g = baru();
    for (let k = 0; k < batas; k++) g.pasang(62 + k, DEK, Z, kunci);
    for (let k = 0; k < batas; k++) assert.equal(g.dunia.get(62 + k, DEK, Z), g.dunia.get(62, DEK, Z));
    assert.notEqual(g.dunia.get(62 + batas - 1, DEK, Z), B.UDARA);
    const sebelum = g.tas[kunci];
    g.pasang(62 + batas, DEK, Z, kunci);
    assert.equal(g.dunia.get(62 + batas, DEK, Z), B.UDARA);
    assert.equal(g.tas[kunci], sebelum, 'balok yang runtuh kembali ke tas');
  });
}

test('pasir tidak bisa menggantung: jatuh ke bawah', () => {
  const g = baru();
  g.pasang(62, DEK, Z, 'pasir');
  assert.equal(g.dunia.get(62, DEK, Z), B.UDARA);
  assert.equal(g.dunia.get(62, 7, Z), B.PASIR, 'tenggelam ke dasar sungai');
});

test('membongkar tumpuan meruntuhkan bangunan di atasnya, urungkan mengembalikannya', () => {
  const g = baru();
  for (let k = 0; k < 5; k++) g.pasang(62 + k, DEK, Z, 'kayu');
  g.gali(62, DEK, Z);
  assert.equal(g.dunia.get(66, DEK, Z), B.UDARA);
  g.urungkan();
  for (let k = 0; k < 5; k++) assert.equal(g.dunia.get(62 + k, DEK, Z), B.KAYU);
});

test('menumpuk di ujung julur tidak bisa dipakai untuk mencurangi batas', () => {
  const g = baru();
  for (let k = 0; k < 5; k++) g.pasang(62 + k, DEK, Z, 'kayu');
  g.pasang(66, DEK + 1, Z, 'kayu');
  g.pasang(67, DEK + 1, Z, 'kayu');
  assert.equal(g.dunia.get(67, DEK + 1, Z), B.UDARA);
});

test('batu tenggelam, kayu terapung', () => {
  const g = baru();
  g.pasang(65, 7, 80, 'batu');
  assert.equal(g.dunia.get(65, 7, 80), B.AIR);
  assert.equal(g.dunia.get(65, 5, 80), B.BATU, 'batu ada di dasar teluk');
  g.pasang(68, 7, 80, 'kayu');
  assert.equal(g.dunia.get(68, 7, 80), B.KAYU);
});

test('balok kayu yang diletakkan di dasar air naik ke permukaan', () => {
  const g = baru();
  g.pasang(65, 5, 82, 'kayu');
  assert.equal(g.dunia.get(65, 5, 82), B.AIR);
  assert.equal(g.dunia.get(65, 7, 82), B.KAYU);
});

test('tiang kayu yang terendam terangkat: bagian dalam air harus lebih berat dari air', () => {
  const g = baru();
  g.pasang(67, 7, Z, 'kayu');
  assert.notEqual(g.dunia.get(67, 7, Z), B.KAYU);
});

test('jembatan 12 m tanpa tiang: kayu gagal, logam berhasil', () => {
  const g = baru();
  for (let x = 62; x <= 66; x++) g.pasang(x, DEK, Z, 'kayu');
  for (let x = 73; x >= 69; x--) g.pasang(x, DEK, Z, 'kayu');
  g.pasang(67, DEK, Z, 'kayu');
  assert.equal(g.cekJembatan(), null);
  const h = baru();
  for (let x = 62; x <= 69; x++) h.pasang(x, DEK, Z, 'logam');
  for (let x = 73; x >= 70; x--) h.pasang(x, DEK, Z, 'logam');
  assert.ok(h.cekJembatan());
});

const susun = (g, sel, kunci) => { for (const [x, y, z] of sel) g.pasang(x, y, z, kunci); };
const persegi = (p, l) => { const s = []; for (let x = 0; x < p; x++) for (let z = 0; z < l; z++) s.push([65 + x, 7, 79 + z]); return s; };

test('rakit: 3 balok kayu tidak cukup untuk 1.500 kg, 4 cukup', () => {
  const g = baru();
  susun(g, persegi(3, 1), 'kayu');
  assert.equal(g.ujiRakit().ok, false);
  g.pasang(68, 7, 79, 'kayu');
  assert.equal(g.ujiRakit().ok, true);
});

test('rakit: solusi lain dari arang diterima; daun butuh geladak luas', () => {
  const g = baru();
  susun(g, persegi(3, 1), 'arang');
  assert.equal(g.ujiRakit().ok, true);
  const h = baru();
  susun(h, persegi(2, 2), 'daun');
  const r = h.ujiRakit();
  assert.equal(r.ok, false);
  assert.match(r.alasan, /menembus geladak/);
  const i = baru({ daun: 30 });
  susun(i, persegi(4, 4), 'daun');
  assert.equal(i.ujiRakit().ok, true);
});

test('rakit yang menempel dermaga ditolak', () => {
  const g = baru();
  for (let x = 62; x <= 65; x++) g.pasang(x, 7, 80, 'kayu');
  assert.match(g.ujiRakit().alasan, /menempel/);
});

test('lambung berongga menambah daya apung (dasar mengapa kapal baja terapung)', () => {
  const sel = [];
  for (let x = 0; x < 5; x++) for (let z = 0; z < 5; z++) {
    sel.push([20 + x, 5, 20 + z]);
    if (x === 0 || z === 0 || x === 4 || z === 4) sel.push([20 + x, 6, 20 + z]);
  }
  const k = kapasitas(sel);
  assert.equal(k.rongga.length, 9);
  assert.equal(k.volume, 50);
});

test('resep hanya terbukti bila dua percobaan berbeda tepat satu variabel', () => {
  const g = baru({ kayu: 5, daun: 5 });
  g.cobaPercobaan({ bahan: 'kayu', suhu: 500, tungku: 'tertutup' });
  assert.equal(g.resep.arang, undefined, 'satu percobaan belum cukup');
  g.cobaPercobaan({ bahan: 'daun', suhu: 200, tungku: 'terbuka' });
  assert.equal(g.resep.arang, undefined, 'mengubah tiga hal sekaligus bukan bukti');
  assert.equal(g.produksi('arang'), false);
  g.cobaPercobaan({ bahan: 'kayu', suhu: 500, tungku: 'terbuka' });
  assert.ok(g.resep.arang);
  assert.equal(g.resep.arang.variabel, 'tungku');
});

test('pasir tanpa abu tidak menjadi kaca; bijih tanpa arang tidak menjadi logam', () => {
  assert.equal(resep.percobaan({ bahan: 'pasir', suhu: 1200 }).produk, null);
  assert.equal(resep.percobaan({ bahan: 'bijih', suhu: 1200 }).produk, null);
  assert.equal(resep.percobaan({ bahan: 'pasir', campuran: 'abu', suhu: 1100 }).produk, 'kaca');
  assert.equal(resep.percobaan({ bahan: 'bijih', campuran: 'arang', suhu: 1000 }).produk, null);
});

test('suhu di atas 700 °C perlu arang; percobaan gagal tidak menghabiskan bahan', () => {
  const g = baru({ arang: 0, pasir: 2 });
  delete g.tas.arang;
  assert.equal(g.cobaPercobaan({ bahan: 'pasir', suhu: 1100, tungku: 'terbuka' }).ok, false);
  g.cobaPercobaan({ bahan: 'pasir', suhu: 600, tungku: 'terbuka' });
  assert.equal(g.tas.pasir, 2);
});

test('mata alat lunak tidak bisa memotong bahan yang lebih keras', () => {
  const g = baru();
  g.buatAlat('tanah');
  assert.equal(g.misi.m1, undefined);
  assert.equal(g.cekGali(61, 13, 49).bisa, true);
  assert.equal(g.cekGali(20, 10, 36).bisa, g.dunia.get(20, 10, 36) !== B.BATU);
  g.buatAlat('batu');
  assert.equal(g.misi.m1.selesai, true);
});

test('daya kincir: air terjun > jeram > arus tenang, dan dua kincir berbagi arus', () => {
  assert.equal(Math.round(energi.dayaKincir(3)), 1470);
  assert.equal(Math.round(energi.dayaKincir(1)), 490);
  const g = baru({ pompa: 1, kincir: 2 });
  g.pasang(...bot.POMPA, 'pompa');
  g.pasang(...bot.KINCIR, 'kincir');
  g.pasang(45, 8, 30, 'kincir');
  for (const p of bot.rute(g, bot.KINCIR, bot.POMPA)) g.dunia.set(...p, B.KABEL, { pasang: true });
  for (const p of [[45, 9, 30], [46, 9, 30]]) g.dunia.set(...p, B.KABEL, { pasang: true });
  assert.equal(g.cekPompa(bot.POMPA).daya, 1470);
});

test('pompa: tanpa daya gagal; 5 panel kurang, 6 panel cukup (750 W vs 900 W)', () => {
  const g = baru({ pompa: 1, panel: 6 });
  g.pasang(...bot.POMPA, 'pompa');
  assert.equal(g.cekPompa(bot.POMPA).daya, 0);
  // kabel menanjak di dinding ngarai lalu panel menempel padanya
  for (let y = 9; y <= 14; y++) g.dunia.set(62, y, 54, B.KABEL, { pasang: true });
  for (const z of [55, 56]) g.dunia.set(62, 14, z, B.KABEL, { pasang: true });
  for (const p of [[61, 14, 54], [63, 14, 54], [62, 15, 54], [61, 14, 55], [63, 14, 55]]) g.dunia.set(...p, B.PANEL, { pasang: true });
  g.lompatWaktu('siang');
  assert.equal(g.cekPompa(bot.POMPA).daya, 750);
  assert.equal(g.cekPompa(bot.POMPA).cukup, false);
  g.dunia.set(61, 14, 56, B.PANEL, { pasang: true });
  assert.equal(g.cekPompa(bot.POMPA).daya, 900);
  assert.equal(g.cekPompa(bot.POMPA).cukup, true);
  g.lompatWaktu('malam');
  assert.equal(g.cekPompa(bot.POMPA).daya, 0, 'panel tidak bekerja malam hari');
});

const pasangRangkaian = (g, daftar) => {
  for (const [p, id, a = 0] of daftar) g.dunia.set(...p, id, { pasang: true, arah: a });
};

test('mercusuar: susunan lain (De Morgan) juga diterima', () => {
  const g = baru();
  // lampu <- TIDAK(ATAU(TIDAK kapal, cahaya))
  pasangRangkaian(g, [
    [[14, 18, 74], B.LAMPU],
    [[13, 18, 74], B.TIDAK, 0],
    [[12, 18, 74], B.ATAU, 0],
    [[12, 18, 73], B.S_CAHAYA],
    [[12, 18, 75], B.TIDAK, 3],
    [[12, 18, 76], B.S_KAPAL],
  ]);
  const h = logika.ujiMercusuar(g.dunia);
  assert.equal(h.lulus, true, JSON.stringify(h.baris));
  assert.equal(h.gerbang, 3);
});

test('mercusuar: DAN tanpa TIDAK salah, ATAU salah', () => {
  for (const id of [B.DAN, B.ATAU]) {
    const g = baru();
    pasangRangkaian(g, [[[14, 18, 74], B.LAMPU], [[13, 18, 74], id, 0], [[13, 18, 73], B.S_CAHAYA], [[13, 18, 75], B.S_KAPAL]]);
    assert.equal(logika.ujiMercusuar(g.dunia).lulus, false);
  }
});

test('sinyal merambat lewat kabel; sensor cahaya yang tertutup membaca gelap', () => {
  const g = baru();
  pasangRangkaian(g, [[[30, 18, 70], B.S_CAHAYA], [[31, 18, 70], B.KABEL], [[32, 18, 70], B.KABEL], [[33, 18, 70], B.LAMPU]]);
  const L = World.idx(33, 18, 70);
  assert.equal(logika.hitungRangkaian(g.dunia, { siang: true, kapal: false }).lampu.get(L), true);
  g.dunia.set(30, 19, 70, B.BATU);
  assert.equal(logika.hitungRangkaian(g.dunia, { siang: true, kapal: false }).lampu.get(L), false);
});

test('bibit tumbuh hanya bila air DAN cahaya cukup', () => {
  const g = baru();
  const S = TEMPAT.sawah;
  g.lompatWaktu('siang');
  for (let t = 0; t < 60; t++) g.tick(1);
  assert.equal(g.padiSawah(), 0, 'tanpa air');
  for (let x = S.x0 + 1; x < S.x1; x++) g.dunia.set(x, S.tanah, S.saluranZ, B.AIR);
  g.dunia.set(50, 17, 52, B.BATU);
  for (let t = 0; t < 60; t++) g.tick(1);
  assert.equal(g.dunia.get(50, 15, 52), B.BIBIT, 'tertutup batu: kurang cahaya');
  assert.equal(g.dunia.get(51, 15, 52), B.PADI);
});

test('siang dan malam berganti', () => {
  const g = new Game();
  g.lompatWaktu('malam');
  assert.equal(g.siang, false);
  g.lompatWaktu('siang');
  assert.equal(g.siang, true);
  assert.ok(SIANG < SEHARI);
});

test('reset area mengembalikan dunia awal dan balok ke tas', () => {
  const g = baru({ kayu: 10 });
  for (let k = 0; k < 4; k++) g.pasang(62 + k, DEK, Z, 'kayu');
  g.resetArea('m3');
  assert.equal(g.dunia.get(62, DEK, Z), B.UDARA);
  assert.equal(g.tas.kayu, 10);
  assert.deepEqual(g.dunia.data, g.awal.data);
});

test('mode bebas terkunci sebelum misi 3, lalu memakai dunia terpisah', () => {
  const g = new Game();
  assert.equal(g.gantiMode('bebas'), false);
  g.bebasUnlocked = true;
  assert.equal(g.gantiMode('bebas'), true);
  g.pasang(62, DEK, Z, 'logam');
  g.cekMisi();
  assert.equal(g.dunia.get(62, DEK, Z), B.LOGAM);
  g.gantiMode('cerita');
  assert.equal(g.dunia.get(62, DEK, Z), B.UDARA);
  g.gantiMode('bebas');
  assert.equal(g.dunia.get(62, DEK, Z), B.LOGAM);
});

test('misi terkunci berurutan; buka semua membukanya', () => {
  const g = new Game();
  assert.equal(g.terbuka('m5'), false);
  g.bukaSemua = true;
  assert.equal(g.terbuka('m5'), true);
  g.ambilBekal('m5');
  assert.ok(g.tas.logam >= 10);
});

test('simpanan rusak tidak membuat galat', () => {
  assert.doesNotThrow(() => new Game({ v: 99 }));
  assert.doesNotThrow(() => new Game({ v: 1, diff: [999999999, 1, 0, 0, 5, 200, 0, 0] }));
});
