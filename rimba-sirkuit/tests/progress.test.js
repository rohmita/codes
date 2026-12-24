import test from 'node:test';
import assert from 'node:assert/strict';
import { newProgress, loadProgress, saveProgress, isUnlocked, sandboxUnlocked, completeQuest, buildReport, totalStars, recordStats } from '../src/logic/progress.js';
import { MISSIONS } from '../src/logic/missions.js';

const memory = () => { const m = new Map(); return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, v) }; };

test('misi terbuka berurutan dan mode bebas terbuka setelah misi 3', () => {
  const p = newProgress();
  assert.ok(isUnlocked(p, 'm1'));
  assert.ok(!isUnlocked(p, 'm2'));
  assert.ok(!sandboxUnlocked(p));
  for (const m of MISSIONS.slice(0, 3)) completeQuest(p, m.id, 2, { gates: 1, tiles: 9 });
  assert.ok(isUnlocked(p, 'm4'));
  assert.ok(!isUnlocked(p, 'm5'));
  assert.ok(sandboxUnlocked(p));
});

test('mode guru membuka semua', () => {
  const p = newProgress();
  p.teacher = true;
  assert.ok(isUnlocked(p, 'm8'));
  assert.ok(isUnlocked(p, 'suar'));
  assert.ok(sandboxUnlocked(p));
});

test('side quest SMA hanya untuk SMA', () => {
  const p = newProgress();
  completeQuest(p, 'm2', 3, {});
  assert.ok(isUnlocked(p, 'radio'));
  assert.ok(!isUnlocked(p, 'ingatan'));
  p.level = 'SMA';
  assert.ok(isUnlocked(p, 'ingatan'));
});

test('simpan dan muat; data rusak tidak membuat galat', () => {
  const s = memory();
  const p = newProgress();
  p.name = 'Rani';
  completeQuest(p, 'm1', 3, { gates: 0, tiles: 8 });
  assert.ok(saveProgress(s, p));
  assert.equal(loadProgress(s).name, 'Rani');
  s.setItem('rimba-sirkuit-v1', '{rusak');
  assert.equal(loadProgress(s).name, '');
  assert.equal(saveProgress({ setItem() { throw new Error('penuh'); } }, p), false);
  assert.equal(loadProgress({ getItem() { throw new Error('diblokir'); } }).level, 'SMP');
});

test('bintang terbaik dipertahankan', () => {
  const p = newProgress();
  completeQuest(p, 'm1', 3, {});
  completeQuest(p, 'm1', 1, {});
  assert.equal(totalStars(p), 3);
});

test('rapor berisi nama, bintang, dan catatan mode guru', () => {
  const p = newProgress();
  p.name = 'Rani';
  p.teacherUsed = true;
  recordStats(p, 'm1').tests = 2;
  completeQuest(p, 'm1', 3, { gates: 0, tiles: 8 });
  const r = buildReport(p, new Date(2026, 11, 24));
  assert.match(r, /Nama: Rani/);
  assert.match(r, /1\. Nyalakan pos jaga: ★★★ selesai \(uji 2 kali/);
  assert.match(r, /Total bintang: 3/);
  assert.match(r, /mode guru/);
  assert.match(r, /@mtamim/);
});
