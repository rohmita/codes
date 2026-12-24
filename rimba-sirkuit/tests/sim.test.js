import test from 'node:test';
import assert from 'node:assert/strict';
import { Circuit, keyOf } from '../src/logic/sim.js';
import { parseLayout } from '../src/logic/layout.js';

// Denah uji: 'L>' saklar, 'o' lampu.
function build(rows) {
  const lamps = [];
  const levers = [];
  const clean = rows.map((r, z) => r.trim().split(/\s+/).map((t, x) => {
    if (t === 'o') { lamps.push(keyOf(x, 0, z)); return '.'; }
    if (t === 'L') levers.push(keyOf(x, 0, z));
    return t;
  }).join(' '));
  const cells = new Map(parseLayout(clean).map((c) => [keyOf(c.x, 0, c.z), c]));
  for (const k of lamps) cells.set(k, { t: 'lamp' });
  return { sim: new Circuit(cells), cells, lamps, levers };
}
const drive = (map) => (key) => map[key];

test('kabel membawa sinyal dari saklar ke lampu', () => {
  const { sim, lamps, levers } = build(['L - - o']);
  sim.settle(drive({ [levers[0]]: 1 }));
  assert.equal(sim.value(lamps[0]), 1);
  sim.settle(drive({ [levers[0]]: 0 }));
  assert.equal(sim.value(lamps[0]), 0);
});

test('kabel silang tidak menyatukan dua jalur', () => {
  const { sim, lamps } = build([
    '. G . .',
    'L + - o',
    '. o . .',
  ]);
  sim.settle(drive({ '0,0,1': 0 }));
  assert.equal(sim.value(lamps[0]), 0, 'jalur mendatar tetap 0');
  assert.equal(sim.value(lamps[1]), 1, 'jalur tegak membawa 1 dari sumber');
});

test('dua keluaran pada satu jalur ditandai bentrok dan bernilai 0', () => {
  const { sim, lamps } = build(['G - o - G']);
  sim.settle();
  assert.equal(sim.value(lamps[0]), 0);
  assert.ok(sim.hasConflict());
});

test('kaki kosong bernilai 0', () => {
  const and = build(['G A> - o']);
  and.sim.settle();
  assert.equal(and.sim.value(and.lamps[0]), 0);
  const or = build(['G O> - o']);
  or.sim.settle();
  assert.equal(or.sim.value(or.lamps[0]), 1);
  const nand = build(['G D> - o']);
  nand.sim.settle();
  assert.equal(nand.sim.value(nand.lamps[0]), 1);
});

test('setiap gerbang butuh satu langkah', () => {
  const { sim, lamps } = build(['G N> N> N> o']);
  const seen = [];
  for (let i = 0; i < 4; i++) { sim.step(); seen.push(sim.value(lamps[0])); }
  assert.deepEqual(seen, [1, 0, 0, 0]);
});

test('penunda menunda sesuai pengaturan', () => {
  for (const k of [1, 2, 5, 12]) {
    const { sim, lamps } = build([`G T>${k} - o`]);
    let n = 0;
    while (!sim.value(lamps[0]) && n < 30) { sim.step(); n++; }
    assert.equal(n, k);
  }
});

test('sirkuit melingkar tidak membuat macet dan terdeteksi berosilasi', () => {
  const { sim } = build([
    '- N> -',
    '- -  -',
  ]);
  const r = sim.settle(undefined, 50);
  assert.equal(r.stable, false);
  assert.equal(sim.tick, 50);
});

test('lingkaran OR mengunci nilai 1', () => {
  const { sim, lamps, levers } = build([
    'L - O> - o',
    '. . -  - .',
  ]);
  sim.settle(drive({ [levers[0]]: 1 }));
  assert.equal(sim.settle(drive({ [levers[0]]: 0 })).stable, true);
  assert.equal(sim.value(lamps[0]), 1);
});

test('memori D menyimpan data hanya pada tepi naik clock', () => {
  const cells = new Map([
    ['1,0,1', { t: 'memory', m: 'd', d: 1 }],
    ['0,0,1', { t: 'lever' }],
    ['1,0,0', { t: 'lever' }],
    ['2,0,1', { t: 'lamp' }],
  ]);
  const sim = new Circuit(cells);
  const go = (d, clk) => { sim.settle(drive({ '0,0,1': d, '1,0,0': clk })); return sim.value('2,0,1'); };
  assert.equal(go(1, 0), 0);
  assert.equal(go(1, 1), 1);
  assert.equal(go(0, 1), 1, 'data berubah tanpa tepi naik');
  assert.equal(go(0, 0), 1);
  assert.equal(go(0, 1), 0);
});
