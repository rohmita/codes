import test from 'node:test';
import assert from 'node:assert/strict';
import { generateWorld, SX, SY, SZ, idx, B, isSolid, SPAWN } from '../src/logic/worldgen.js';
import { ALL_QUESTS, FLOOR_Y, COMP_Y } from '../src/logic/missions.js';

const world = generateWorld();
const at = (x, y, z) => world.data[idx(x, y, z)];

test('ukuran dunia 64 x 16 x 64 dan deterministik', () => {
  assert.deepEqual([SX, SY, SZ], [64, 16, 64]);
  assert.deepEqual(generateWorld().data, world.data);
});

test('papan rakit tidak saling tumpang tindih', () => {
  for (const a of ALL_QUESTS) for (const b of ALL_QUESTS) {
    if (a === b) continue;
    const A = a.board; const C = b.board;
    const apart = A.x + A.w + 1 <= C.x || C.x + C.w + 1 <= A.x || A.z + A.h + 1 <= C.z || C.z + C.h + 1 <= A.z;
    assert.ok(apart, `${a.id} menimpa ${b.id}`);
  }
});

test('setiap papan rata, berlantai, dan bebas penghalang', () => {
  for (const q of ALL_QUESTS) {
    const { x, z, w, h } = q.board;
    for (let j = z; j < z + h; j++) for (let i = x; i < x + w; i++) {
      assert.equal(at(i, FLOOR_Y, j), B.bench, `${q.id} lantai (${i},${j})`);
      for (let y = COMP_Y; y < SY; y++) assert.equal(at(i, y, j), B.air, `${q.id} penghalang (${i},${y},${j})`);
    }
  }
});

test('setiap papan bisa dicapai dengan berjalan dan melompat satu balok', () => {
  const stand = (x, y, z) => x >= 0 && z >= 0 && x < SX && z < SZ && y > 0 && y < SY - 1
    && isSolid(at(x, y - 1, z)) && !isSolid(at(x, y, z)) && !isSolid(at(x, y + 1, z));
  const water = (x, y, z) => at(x, y, z) === B.water;
  const start = [Math.floor(SPAWN.x), SPAWN.y, Math.floor(SPAWN.z)];
  assert.ok(stand(...start), 'titik mulai layak');
  const seen = new Set([start.join()]);
  const queue = [start];
  while (queue.length) {
    const [x, y, z] = queue.shift();
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      for (const dy of [1, 0, -1, -2, -3]) {
        const n = [x + dx, y + dy, z + dz];
        if (!stand(...n) && !(water(...n) && isSolid(at(n[0], n[1] - 1, n[2])))) continue;
        if (!seen.has(n.join())) { seen.add(n.join()); queue.push(n); }
        break;
      }
    }
  }
  for (const q of ALL_QUESTS) {
    const { x, z } = q.board;
    assert.ok(seen.has([x, COMP_Y, z].join()), `${q.id} tidak terjangkau`);
  }
});
