// Semua misi dimainkan dari awal sampai akhir hanya dengan bahan yang ada di pulau.
import test from 'node:test';
import assert from 'node:assert/strict';
import { Game } from '../src/logic/game.js';
import { B } from '../src/logic/blocks.js';
import { World } from '../src/logic/world.js';
import { TEMPAT } from '../src/logic/generate.js';
import * as bot from './bot.js';

const game = new Game();

test('tempat-tempat misi bisa dicapai dengan berjalan atau berenang dari kemah', () => {
  const j = bot.jangkauan(new Game());
  const titik = {
    meja: [44, 10, 72], teluk: [65, 7, 80], tebingBarat: [61, 13, 49], sawah: [53, 14, 54], gorge: [62, 8, 54],
    airTerjun: [46, 8, 30], gua: [22, 10, 24], puncakMercusuar: [14, 18, 74], hutan: [20, 10, 50],
  };
  for (const [nama, p] of Object.entries(titik)) assert.ok(bot.dekatJangkauan(j, ...p), `tidak terjangkau: ${nama}`);
});

test('misi 1: alat pertama dari batu pantai dan kayu', () => {
  bot.misi1(game);
  assert.equal(game.misi.m1.selesai, true);
  assert.equal(game.misi.m1.bintang, 3);
});

test('misi 2: rakit 4 balok kayu mengangkat 1.500 kg', () => {
  const h = bot.misi2(game);
  assert.equal(h.daya, 4000);
  assert.equal(h.total, 3900);
  assert.equal(game.misi.m2.bintang, 3);
});

test('misi 3: jembatan 12 m dengan 1 batu', () => {
  bot.misi3(game);
  assert.equal(game.misi.m3?.selesai, true, 'jalur jembatan tidak ditemukan');
  assert.equal(game.misi.m3.bintang, 3);
  assert.equal(game.bebasUnlocked, true);
});

test('misi 4: resep kaca dan logam terbukti lewat percobaan terkontrol', () => {
  bot.misi4(game);
  for (const p of ['arang', 'abu', 'bata', 'kaca', 'logam']) assert.ok(game.resep[p], p);
  assert.equal(game.misi.m4.selesai, true);
  assert.equal(game.misi.m4.bintang, 3);
});

test('misi 5: kincir air terjun menggerakkan pompa, padi tumbuh', () => {
  const h = bot.misi5(game);
  assert.equal(h.H, 6);
  assert.equal(h.daya, 1470);
  assert.ok(h.debit >= 8);
  assert.equal(game.misi.m5?.selesai, true, `padi ${game.padiSawah()}`);
});

test('misi 6: mercusuar lulus tabel kebenaran', () => {
  const h = bot.misi6(game);
  assert.equal(h.gerbang, 2);
  assert.equal(game.misi.m6.bintang, 3);
});

test('bonus: robot menambang dengan pengulangan', () => {
  const r = bot.misiRobot(game);
  assert.ok(r.tergali >= 5, `tergali ${r.tergali}`);
  assert.equal(game.misi.robot.selesai, true);
});

test('tugas sampingan bisa diselesaikan', () => {
  bot.sampingan(game);
  assert.deepEqual(Object.keys(game.side).sort(), ['garam', 'harta', 'kebun', 'lampuKemah']);
});

test('rapor dan simpan-muat mempertahankan hasil', () => {
  assert.match(game.rapor(), /Jembatan Ngarai: selesai ★★★/);
  const teks = JSON.stringify(game.simpanan());
  const lagi = new Game(JSON.parse(teks));
  assert.deepEqual(lagi.misi, game.misi);
  assert.equal(lagi.dunia.get(67, 7, 49), B.BATU);
  assert.ok(lagi.dunia.dipasang(67, 7, 49));
  assert.equal(lagi.dunia.data.length, game.dunia.data.length);
  assert.deepEqual(lagi.dunia.data, game.dunia.data);
  assert.ok(teks.length < 120000, `simpanan terlalu besar: ${teks.length}`);
});

export { World, TEMPAT };
