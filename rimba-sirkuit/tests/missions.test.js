import test from 'node:test';
import assert from 'node:assert/strict';
import { MISSIONS, SIDE_QUESTS, ALL_QUESTS, questById, solvedCells, initialCells, solutionPieces, paletteFor, parFor, starsFor, countUsed, boardCellKey } from '../src/logic/missions.js';
import { evaluate } from '../src/logic/evaluate.js';
import { parseLayout } from '../src/logic/layout.js';
import { COMPONENTS } from '../src/logic/components.js';

const circuitQuests = ALL_QUESTS.filter((q) => q.kind !== 'radio');

test('ada 8 misi berurutan dan side quest', () => {
  assert.deepEqual(MISSIONS.map((m) => m.num), [1, 2, 3, 4, 5, 6, 7, 8]);
  assert.equal(SIDE_QUESTS.length, 6);
});

for (const q of circuitQuests) {
  test(`${q.id} ${q.title}: solusi rujukan lulus, keadaan awal tidak`, () => {
    assert.equal(evaluate(solvedCells(q), q).pass, true);
    assert.equal(evaluate(initialCells(q), q).pass, false);
  });

  test(`${q.id}: solusi hanya memakai komponen yang tersedia di SMP maupun SMA`, () => {
    for (const level of q.sma ? ['SMA'] : ['SMP', 'SMA']) {
      const allowed = paletteFor(q, level);
      for (const piece of solutionPieces(q)) assert.ok(allowed.includes(piece.t), `${piece.t} tidak tersedia di ${level}`);
    }
  });

  test(`${q.id}: solusi muat di papan, tanpa bentrok, dan mendapat 3 bintang`, () => {
    for (const piece of parseLayout(q.solution)) {
      assert.ok(piece.x < q.board.w && piece.z < q.board.h);
      assert.ok(!q.reservedRows?.includes(piece.z), 'tidak boleh di jalur ban');
    }
    assert.ok(q.solution.length <= q.board.h);
    assert.equal(starsFor(q, solvedCells(q)), 3);
  });
}

// Rancangan lain yang juga benar harus diterima.
const ALTERNATIVES = {
  'm2 memakai De Morgan (NOT, OR, NOT)': ['m2', [
    '. . . . . . . . .',
    '. - N> - - . . . .',
    '. . . . - . . . .',
    '. . . . O> N> - - .',
    '. . . . - . . . .',
    '. - N> - - . . . .',
  ]],
  'm3 memakai NOR lalu NOT': ['m3', [
    '. . . . . . . . .',
    '. - - - - . . . .',
    '. . . . - . . . .',
    '. . . . R> N> - - .',
    '. . . . - . . . .',
    '. - - - - . . . .',
  ]],
  'm4 memakai XOR dengan sumber daya': ['m4', [
    '. . . . . . . . .',
    '. . . . . . . . .',
    '. - - - X> - - - .',
    '. . . . G . . . .',
  ]],
  'm5 memakai OR, AND, NOT, AND': ['m5', [
    '. . . . . - - - - - .',
    '. . . . . - . . . - .',
    '. - - - - + - - . - .',
    '. . . - . - . - . - .',
    '. . . O> - - . A> N> A> -',
    '. . . - . . . - . . .',
    '. - - - - - - - . . .',
  ]],
  'm6 memakai NOR': ['m6', [
    '. . . . . . . . .',
    '. - N> - - . . . .',
    '. . . . - . . . .',
    '. . . . R> - - - .',
    '. . . . - . . . .',
    '. - - - - . . . .',
  ]],
};

for (const [name, [id, rows]] of Object.entries(ALTERNATIVES)) {
  test(`diterima: ${name}`, () => {
    const q = questById(id);
    const r = evaluate(solvedCells(q, rows), q);
    assert.equal(r.pass, true, JSON.stringify(r.rows.filter((x) => !x.ok)));
  });
}

test('diterima: memori disusun dari OR, AND, dan NOT dengan umpan balik', () => {
  const q = questById('ingatan');
  const cells = initialCells(q);
  const put = (x, z, t, d = 1) => cells.set(boardCellKey(q, x, z), { t, d });
  // S -> sisi barat OR; R -> NOT -> sisi selatan AND; keluaran AND kembali ke sisi utara OR
  for (const [x, z] of [[1, 1], [1, 2], [1, 3], [2, 3], [4, 3], [6, 3], [7, 3]]) put(x, z, 'wire');
  for (const [x, z] of [[6, 2], [6, 1], [5, 1], [4, 1], [3, 1], [3, 2]]) put(x, z, 'wire');
  for (const [x, z] of [[1, 5], [2, 5], [3, 5], [4, 5], [5, 5]]) put(x, z, 'wire');
  put(3, 3, 'or');
  put(5, 3, 'and');
  put(5, 4, 'not', 0);
  const r = evaluate(cells, q);
  assert.equal(r.pass, true, JSON.stringify(r.rows.filter((x) => !x.ok)));
});

test('ditolak: menyatukan dua sumber dalam satu kabel untuk misi OR', () => {
  const q = questById('m3');
  const r = evaluate(solvedCells(q, [
    '. . . . . . . . .',
    '. - - - - . . . .',
    '. . . . - . . . .',
    '. . . . - - - - .',
    '. . . . - . . . .',
    '. - - - - . . . .',
  ]), q);
  assert.equal(r.pass, false);
  assert.ok(r.rows.some((x) => x.conflict));
});

test('ditolak: gerbang salah', () => {
  const q = questById('m2');
  const rows = q.solution.map((r) => r.replace('A>', 'O>'));
  const r = evaluate(solvedCells(q, rows), q);
  assert.equal(r.pass, false);
  assert.equal(r.rows.filter((x) => x.ok).length, 2);
});

test('ditolak: sirkuit yang mengingat tidak lolos sebagai sirkuit biasa', () => {
  const q = questById('m1');
  const cells = initialCells(q);
  const put = (x, z, t, extra = {}) => cells.set(boardCellKey(q, x, z), { t, d: 1, ...extra });
  put(1, 3, 'wire'); put(1, 2, 'wire'); put(2, 2, 'memory', { d: 1 }); put(3, 2, 'wire'); put(3, 1, 'wire');
  for (const x of [4, 5, 6]) put(x, 1, 'wire');
  put(2, 1, 'wire'); put(1, 1, 'wire'); // set dari utara
  const r = evaluate(cells, q);
  assert.equal(r.rows[0].got[0], 0);
  assert.equal(r.pass, false);
});

test('misi 7: hanya waktu tunda yang tepat yang lulus', () => {
  const q = questById('m7');
  const good = [];
  for (let k = 1; k <= 12; k++) {
    const cells = solvedCells(q);
    for (const c of cells.values()) if (c.t === 'delay') c.k = k;
    if (evaluate(cells, q).pass) good.push(k);
  }
  assert.deepEqual(good, [7, 8, 9]);
});

test('misi 8: diuji 16 kombinasi', () => {
  const q = questById('m8');
  assert.equal(evaluate(solvedCells(q), q).rows.length, 16);
});

test('bintang berkurang bila komponen boros', () => {
  const q = questById('m2');
  const cells = solvedCells(q);
  for (let x = 0; x < 9; x++) cells.set(boardCellKey(q, x, 6), { t: 'wire', d: 1 });
  assert.equal(starsFor(q, cells), 2);
  assert.ok(countUsed(cells).tiles > parFor(q).tiles);
});

test('semua komponen palet dikenal', () => {
  for (const q of ALL_QUESTS) for (const t of paletteFor(q, 'SMA')) assert.ok(COMPONENTS[t], t);
});
