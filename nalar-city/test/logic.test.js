import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as L from '../src/edu/logic.js';

// Acak berbenih agar ribuan variasi soal bisa diperiksa ulang.
const seeded = (s) => () => ((s = (s * 48271) % 2147483647) / 2147483647);
const many = (fn) => { for (let i = 1; i <= 400; i++) fn(seeded(i * 7919)); };

test('rute terbaik tidak lebih mahal daripada urutan lain dan konsisten', () => {
  many((r) => {
    const w = L.makeWeights(r);
    const best = L.bestTour(w, 4, [0, 2, 6]);
    assert.equal(L.pathCost(w, best.path), best.cost);
    for (const t of [0, 2, 6]) assert.ok(best.path.includes(t));
    const naive = [0, 2, 6].reduce((acc, t) => {
      const leg = L.dijkstra(w, acc.at, t);
      return { at: t, c: acc.c + leg.cost };
    }, { at: 4, c: 0 });
    assert.ok(best.cost <= naive.c);
  });
});

test('soal tangga memenuhi Pythagoras', () => {
  for (const lv of ['SMP', 'SMA']) many((r) => {
    for (const q of L.ladderRounds(lv, r)) {
      if (q.kind === 'ladder') assert.equal(q.base ** 2 + q.height ** 2, q.answer ** 2);
      if (q.kind === 'height') assert.equal(q.base ** 2 + q.answer ** 2, q.length ** 2);
      if (q.kind === 'zip') assert.ok(Math.abs(Math.hypot(q.gap, q.h1 - q.h2) - q.answer) < 1e-9);
      if (q.kind === 'trig') assert.ok(Math.abs(q.answer * Math.sin(Math.PI / 3) - q.height) < 0.01);
    }
  });
});

test('jawaban resmi lompatan selalu mendarat, jawaban jauh selalu gagal', () => {
  for (const lv of ['SMP', 'SMA']) for (const q of L.jumpRounds(lv)) {
    assert.ok(L.jumpResult(q, q.answer).ok, JSON.stringify(q));
    assert.ok(!L.jumpResult(q, q.answer * 1.4).ok);
  }
  const cable = L.jumpRounds('SMA')[2];
  assert.ok(L.jumpResult(cable, 75).snag, 'lintasan tinggi harus tersangkut kabel');
});

test('setiap level drone bisa diselesaikan dengan jumlah blok par', () => {
  let id = 0;
  const b = (op) => ({ op, id: id++ });
  const loop = (n, body) => ({ op: 'loop', n, body, id: id++ });
  const solutions = [
    [loop(3, [b('F')]), b('R'), loop(3, [b('F')])],
    [loop(5, [b('F'), b('R'), b('F'), b('L')])],
    [loop(3, [loop(3, [b('F')]), b('R')])],
    [loop(19, [b('ifR'), b('F')])],
  ];
  L.DRONE_LEVELS.forEach((lv, i) => {
    const res = L.runDrone(lv, solutions[i]);
    assert.equal(res.status, 'win', `level ${i + 1}: ${res.status}`);
    assert.ok(L.countBlocks(solutions[i]) <= lv.par, `level ${i + 1} melebihi par`);
    assert.ok(lv.par <= lv.maxBlocks);
  });
});

test('drone melapor tabrak, kurang, dan batas langkah', () => {
  const lv = L.DRONE_LEVELS[0];
  assert.equal(L.runDrone(lv, [{ op: 'L', id: 1 }, { op: 'F', id: 2 }]).status, 'crash');
  assert.equal(L.runDrone(lv, [{ op: 'F', id: 1 }]).status, 'short');
  assert.equal(L.runDrone(lv, [{ op: 'loop', n: 20, id: 1, body: [{ op: 'loop', n: 20, id: 2, body: [{ op: 'R', id: 3 }] }] }]).status, 'limit');
});

test('semua soal gerbang punya solusi', () => {
  for (const lv of ['SMP', 'SMA']) many((r) => {
    const [a, b, c] = L.logicLevels(lv, r);
    assert.ok(L.inputRows(a.vars).some((env) => L.evalExpr(a.expr, env)));
    assert.ok(b.options.includes(b.answer));
    assert.equal(L.inputRows(c.vars).length, 8);
  });
});

test('teka-teki jeriken selalu bisa diselesaikan', () => {
  for (const lv of ['SMP', 'SMA']) many((r) => assert.ok(L.jugPuzzle(lv, r).par > 0));
  assert.equal(L.jugMin(5, 3, 4), 6);
});

test('soal pompa benar', () => {
  for (const lv of ['SMP', 'SMA']) many((r) => {
    const q = L.pumpQuestion(lv, r);
    const rate = 1 / q.a + 1 / q.b - (q.leak ? 1 / q.leak : 0);
    assert.ok(Math.abs(1 / rate - q.answer) < 1e-9);
  });
});

test('data server: rata-rata bulat, pencilan terdeteksi', () => {
  many((r) => {
    const s = L.serverData(r);
    assert.ok(Number.isInteger(s.mean));
    assert.equal(s.data[s.outlier], Math.max(...s.data));
    assert.ok(s.median < s.mean);
  });
});

test('pasar dan taksi punya jawaban valid', () => {
  for (const lv of ['SMP', 'SMA']) many((r) => {
    for (const q of L.marketQuestions(lv, r)) {
      assert.ok(q.answer >= 0 && q.answer < q.options.length);
      assert.equal(new Set(q.options).size, q.options.length, q.text);
    }
    assert.ok(Number.isInteger(L.taxiQuestion(lv, 4, r).answer));
  });
});

test('sandi akhir bisa dibalik', () => {
  for (const lv of ['SMP', 'SMA']) many((r) => {
    const q = L.finalCipher(lv, r);
    const back = q.bits.map((x) => String.fromCharCode(64 + parseInt(x, 2))).join('');
    assert.equal(L.caesar(back, -q.shift), q.word);
  });
});

test('angka gaya Indonesia dibaca benar', () => {
  assert.equal(L.parseNum('22,5'), 22.5);
  assert.equal(L.parseNum('22.5'), 22.5);
  assert.equal(L.parseNum('14.000'), 14000);
  assert.equal(L.parseNum('Rp 14.000'), 14000);
  assert.ok(Number.isNaN(L.parseNum('abc')));
});
