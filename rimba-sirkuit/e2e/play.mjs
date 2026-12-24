// Memainkan seluruh gim lewat klik, ketukan, dan tombol sungguhan di Chromium, tanpa internet.
// Jalankan: npm run build && npm run e2e   (memakai Playwright yang terpasang di sistem)
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
import assert from 'node:assert/strict';
import { execSync } from 'node:child_process';
import { MISSIONS, SIDE_QUESTS, questById, solutionPieces } from '../src/logic/missions.js';

const require = createRequire(`${execSync('npm root -g').toString().trim()}/`);
let playwright;
try { playwright = require('playwright'); } catch { playwright = await import('playwright'); }
const { chromium } = playwright;

const GAME = new URL('../rimba-sirkuit.html', import.meta.url).href;
const OUT = new URL('./out/', import.meta.url).pathname;
mkdirSync(OUT, { recursive: true });

const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const problems = [];
const external = [];
const passed = [];
const t0 = Date.now();
const step = (name) => { passed.push(name); console.log('  ok', name, `(${Math.round((Date.now() - t0) / 1000)} s)`); };

async function open(options) {
  const context = await browser.newContext(options);
  await context.setOffline(true);
  await context.route('**/*', (route) => {
    const url = route.request().url();
    if (url.startsWith('file:') || url.startsWith('data:') || url.startsWith('blob:')) return route.continue();
    external.push(url);
    return route.abort();
  });
  const page = await context.newPage();
  page.setDefaultTimeout(60000);
  page.on('pageerror', (e) => problems.push(`${e.message}\n${e.stack}`));
  page.on('console', (m) => {
    if (m.type() === 'error') problems.push(m.text());
    if (m.type() === 'warning' && !m.text().includes('GL Driver Message')) problems.push(m.text());
  });
  await page.goto(GAME);
  await page.waitForFunction(() => window.__rimba);
  return { context, page };
}

const frames = (page, n = 2) => page.evaluate((k) => new Promise((res) => { let i = 0; const f = () => (++i > k ? res() : requestAnimationFrame(f)); requestAnimationFrame(f); }), n);
const state = (page, fn, arg) => page.evaluate(fn, arg);
const shot = async (page, name) => { await frames(page, 3); await page.screenshot({ path: `${OUT}${name}.png` }); };

// Titik layar sebuah petak meja (koordinat lokal papan).
const cellPoint = (page, id, x, z) => page.evaluate(([board, lx, lz]) => {
  const app = window.__rimba;
  const p = app.view.project(board.x + lx + 0.5, 5.15, board.z + lz + 0.5);
  const r = app.view.canvas.getBoundingClientRect();
  return { x: r.left + p.x, y: r.top + p.y };
}, [questById(id).board, x, z]);

// Centang "Grafis ringan" di menu, seperti yang dilakukan siswa dengan perangkat lambat.
async function setLite(page, on) {
  await page.click('#btn-menu');
  await page.setChecked('#set-lite', on);
  await page.click('#modal button.utama');
}

async function selectItem(page, item) {
  const current = await state(page, () => `${window.__rimba.tool}:${window.__rimba.selected}`);
  if (current !== `place:${item}`) await page.click(`#items [data-item="${item}"]`);
}

async function setDir(page, dir) {
  for (let i = 0; i < 4 && (await state(page, () => window.__rimba.dir)) !== dir; i++) await page.click('#btn-dir');
}

async function openQuest(page, id) {
  await page.click('#btn-missions');
  await page.click(`#modal [data-quest="${id}"]`);
  await page.click('#btn-view');
  await frames(page, 3);
  assert.equal(await state(page, () => window.__rimba.view.mode), 'build');
  assert.equal(await state(page, () => window.__rimba.active), id);
}

// Rakit potongan solusi dengan klik (atau ketukan).
async function build(page, id, pieces, { tap = false } = {}) {
  const order = ['wire', 'cross'];
  const sorted = [...pieces].sort((a, b) => order.indexOf(a.t) - order.indexOf(b.t) || a.t.localeCompare(b.t) || a.d - b.d);
  for (const piece of sorted) {
    await selectItem(page, piece.t);
    if (piece.t !== 'wire' && piece.t !== 'cross') await setDir(page, piece.d);
    const at = await cellPoint(page, id, piece.x, piece.z);
    if (tap) await page.touchscreen.tap(at.x, at.y);
    else await page.mouse.click(at.x, at.y);
    if (piece.t === 'delay') {
      for (let k = 2; k !== piece.k; k = (k % 12) + 1) {
        if (tap) await page.touchscreen.tap(at.x, at.y);
        else await page.mouse.click(at.x, at.y);
      }
    }
  }
  const missing = await state(page, ([board, list]) => {
    const cells = window.__rimba.game.board(board.id).cells;
    return list.filter((p) => {
      const c = cells.get(`${board.x + p.x},5,${board.z + p.z}`);
      return !c || c.t !== p.t || (p.t !== 'wire' && p.t !== 'cross' && c.d !== p.d) || (p.k && c.k !== p.k);
    });
  }, [{ id, ...questById(id).board }, pieces]);
  assert.deepEqual(missing, [], `${id}: ada komponen yang tidak terpasang lewat klik`);
}

async function runTest(page, { skip = true, tap = false } = {}) {
  if (tap) await page.tap('#btn-test');
  else await page.click('#btn-test');
  if (skip) await page.click('#btn-skip').catch(() => {});
  await page.waitForSelector('#panel .hasil.lulus, #panel .hasil.gagal', { timeout: 120000 });
  return (await page.$('#panel .hasil.lulus')) !== null;
}

const starsOf = (page, id) => state(page, (q) => window.__rimba.game.progress.done[q]?.stars || 0, id);

// Meja rakit harus seluruhnya terlihat dan tidak tertutup kartu, bilah, atau judul.
async function checkLayout(page, id, label) {
  const report = await state(page, ([b]) => {
    const app = window.__rimba;
    const rect = (s) => document.querySelector(s).getBoundingClientRect();
    const canvas = app.view.canvas.getBoundingClientRect();
    const overlap = (a, c) => Math.min(a.right, c.right) - Math.max(a.left, c.left) > 1 && Math.min(a.bottom, c.bottom) - Math.max(a.top, c.top) > 1;
    const outside = [];
    for (const x of [b.x, b.x + b.w]) for (const z of [b.z, b.z + b.h]) {
      const p = app.view.project(x, 5, z);
      if (p.x < 0 || p.y < 0 || p.x > canvas.width || p.y > canvas.height) outside.push([x, z]);
    }
    const covered = ['#panel', '#hotbar', '#topbar'].filter((s) => overlap(canvas, rect(s)));
    const visibleOnCanvas = ['#minimap', '#crosshair', '#guide', '#touch'].filter((s) => getComputedStyle(document.querySelector(s)).display !== 'none');
    const a = app.view.project(b.x, 5, b.z + b.h / 2);
    const c = app.view.project(b.x + 1, 5, b.z + b.h / 2);
    return { outside, covered, visibleOnCanvas, cell: Math.round(c.x - a.x), canvas: [Math.round(canvas.width), Math.round(canvas.height)], scroll: document.documentElement.scrollWidth - innerWidth };
  }, [questById(id).board]);
  assert.deepEqual(report.outside, [], `${label} ${id}: meja terpotong`);
  assert.deepEqual(report.covered, [], `${label} ${id}: kanvas tertimpa`);
  assert.deepEqual(report.visibleOnCanvas, [], `${label} ${id}: ada lapisan di atas meja`);
  assert.ok(report.scroll <= 0, `${label} ${id}: halaman melebar`);
  return report;
}

// ============ LAPTOP ============
console.log('Laptop 1366x768');
{
  const { context, page } = await open({ viewport: { width: 1366, height: 768 } });
  await shot(page, 'laptop-01-judul');
  await page.fill('#in-name', 'Rani');
  await page.fill('#in-class', '8B');
  await page.click('#btn-start');
  await frames(page, 8);
  await shot(page, 'laptop-02-jelajah');

  // berjalan dan melompat dengan keyboard sungguhan
  const p0 = await state(page, () => ({ x: window.__rimba.player.x, z: window.__rimba.player.z }));
  await page.keyboard.down('s');
  await page.waitForFunction((z) => window.__rimba.player.z > z + 1.2, p0.z);
  await page.keyboard.up('s');
  await page.waitForFunction(() => window.__rimba.player.grounded);
  const ground = await state(page, () => window.__rimba.player.y);
  await page.keyboard.down('Space');
  await page.waitForFunction((y) => window.__rimba.player.y > y + 0.7, ground);
  await page.keyboard.up('Space');
  await page.waitForFunction(() => window.__rimba.player.grounded);
  step('berjalan dan melompat');

  // Misi 1: seret untuk menggelar kabel
  await openQuest(page, 'm1');
  await checkLayout(page, 'm1', 'laptop');
  await selectItem(page, 'wire');
  const route = [[1, 3], [3, 3], [3, 1], [6, 1]];
  const points = [];
  for (const [x, z] of route) points.push(await cellPoint(page, 'm1', x, z));
  await page.mouse.move(points[0].x, points[0].y);
  await page.mouse.down();
  for (const p of points.slice(1)) await page.mouse.move(p.x, p.y, { steps: 6 });
  await page.mouse.up();
  const lever = await cellPoint(page, 'm1', 0, 3);
  await page.mouse.click(lever.x, lever.y);
  await page.waitForFunction(() => window.__rimba.game.value('m1', 'L') === 1);
  await shot(page, 'laptop-03-misi1-menyala');
  assert.equal(await runTest(page, { skip: false }), true, 'm1');
  step(`misi 1 lulus, ${await starsOf(page, 'm1')} bintang (kabel diseret, animasi uji penuh)`);
  await shot(page, 'laptop-04-misi1-pembahasan');

  // Misi 2: gagal dulu dengan OR, petunjuk, urungkan, reset
  await openQuest(page, 'm2');
  const m2 = solutionPieces(questById('m2'));
  await build(page, 'm2', m2.map((p) => (p.t === 'and' ? { ...p, t: 'or' } : p)));
  assert.equal(await runTest(page), false, 'OR tidak boleh lulus di misi 2');
  await shot(page, 'laptop-05-misi2-gagal');
  for (let level = 1; level <= 3; level++) await page.click('#btn-hint');
  assert.equal((await page.$$('#panel .petunjuk')).length, 3);
  assert.ok(await state(page, () => window.__rimba.view.ghosts.children.length > 0), 'bayangan contoh sebagian tampil');
  step('jawaban salah ditolak, tiga tingkat petunjuk tampil');
  const before = await state(page, () => window.__rimba.game.board('m2').cells.size);
  await page.click('#btn-reset');
  assert.equal(await state(page, () => window.__rimba.game.board('m2').cells.size), 3);
  await page.click('#btn-undo');
  assert.equal(await state(page, () => window.__rimba.game.board('m2').cells.size), before);
  await page.click('#btn-reset');
  step('reset meja dan urungkan');
  await shot(page, 'laptop-06-misi2-contoh');
  await build(page, 'm2', m2);
  // inspeksi, jeda, dan satu langkah
  await page.click('#btn-inspect');
  await page.click('#btn-pause');
  for (const z of [1, 5]) { const p = await cellPoint(page, 'm2', 0, z); await page.mouse.click(p.x, p.y); }
  const tick0 = await state(page, () => window.__rimba.game.tickCount);
  assert.equal(await state(page, () => window.__rimba.game.value('m2', 'G')), 0, 'dijeda: keluaran belum berubah');
  await page.click('#btn-step');
  assert.equal(await state(page, () => window.__rimba.game.tickCount), tick0 + 1);
  assert.equal(await state(page, () => window.__rimba.game.value('m2', 'G')), 1, 'satu langkah melewati satu gerbang');
  await shot(page, 'laptop-07-inspeksi-langkah');
  await page.click('#btn-pause');
  await page.click('#btn-inspect');
  assert.equal(await runTest(page), true, 'm2');
  step(`misi 2 lulus, ${await starsOf(page, 'm2')} bintang`);

  // Misi 3 sampai 8 berurutan, dengan grafis ringan supaya mesin uji tanpa GPU tidak terlalu lambat
  await setLite(page, true);
  for (const m of MISSIONS.slice(2)) {
    if (m.id !== 'm3') await page.click('#btn-next');
    if (m.id === 'm3') await openQuest(page, m.id);
    else await page.click('#btn-view');
    await frames(page, 3);
    assert.equal(await state(page, () => window.__rimba.active), m.id);
    await checkLayout(page, m.id, 'laptop');
    if (m.id === 'm7') {
      // waktu tunda salah dulu: debugging
      const pieces = solutionPieces(m);
      await build(page, m.id, pieces.map((p) => (p.t === 'delay' ? { ...p, k: 3 } : p)));
      assert.equal(await runTest(page), false, 'penunda 3 harus gagal');
      const d = pieces.find((p) => p.t === 'delay');
      await selectItem(page, 'wire');
      const at = await cellPoint(page, m.id, d.x, d.z);
      for (let k = 3; k < d.k; k++) await page.mouse.click(at.x, at.y);
      await page.click('#tools [data-tool="place"]');
    } else await build(page, m.id, solutionPieces(m));
    if (m.id === 'm7') {
      const s = await cellPoint(page, m.id, 10, 3);
      await page.mouse.click(s.x, s.y);
      await page.waitForFunction(() => window.__rimba.game.belt.items.length >= 2, null, { timeout: 90000 });
      await shot(page, 'laptop-08-misi7-ban');
      await page.mouse.click(s.x, s.y);
    }
    assert.equal(await runTest(page, { skip: m.id !== 'm5' }), true, m.id);
    assert.equal(await starsOf(page, m.id), 3, `${m.id} 3 bintang`);
    step(`misi ${m.num} lulus, 3 bintang`);
    if (m.id === 'm8') {
      for (const z of [6, 10, 12]) { const p = await cellPoint(page, 'm8', 0, z); await page.mouse.click(p.x, p.y); }
      await page.waitForFunction(() => window.__rimba.game.value('m8', 'S2') === 1 && window.__rimba.game.value('m8', 'S0') === 1);
      await shot(page, 'laptop-09-misi8-penjumlah');
    }
  }

  // Side quest
  await openQuest(page, 'radio');
  await page.click('#btn-view'); // kembali ke jelajah lalu ke meja: tuas ditekan dari atas
  await page.click('#btn-view');
  await frames(page, 3);
  for (let round = 0; round < 3; round++) {
    const target = Number(await page.textContent('#radio-target'));
    for (const [bit, z] of [[8, 1], [4, 3], [2, 5], [1, 7]]) {
      const on = await state(page, (b) => window.__rimba.game.value('radio', `b${b}`), bit);
      if (Boolean(on) !== Boolean(target & bit)) { const p = await cellPoint(page, 'radio', 0, z); await page.mouse.click(p.x, p.y); }
    }
    await page.waitForFunction((t) => window.__rimba.game.radioValue() === t, target);
    if (round === 0) await shot(page, 'laptop-10-radio');
    await page.click('#btn-lock');
  }
  assert.equal(await starsOf(page, 'radio'), 3);
  step('side quest radio (biner) selesai');

  await openQuest(page, 'pohon');
  await build(page, 'pohon', solutionPieces(questById('pohon')));
  assert.equal(await runTest(page), true);
  step('side quest rumah pohon selesai');

  await openQuest(page, 'bengkel');
  assert.equal(await runTest(page), false, 'bengkel rusak harus gagal di awal');
  const gate = await cellPoint(page, 'bengkel', 4, 3);
  await page.mouse.click(gate.x, gate.y, { button: 'right' });
  await selectItem(page, 'and');
  await setDir(page, 1);
  await page.mouse.click(gate.x, gate.y);
  await selectItem(page, 'wire');
  const gap = await cellPoint(page, 'bengkel', 3, 7);
  await page.mouse.click(gap.x, gap.y);
  assert.equal(await runTest(page), true);
  step('side quest bengkel rusak diperbaiki');

  // jenjang SMA
  await page.click('#btn-menu');
  await page.check('input[name="jenjang-menu"][value="SMA"]');
  await page.click('#modal button.utama');
  for (const id of ['ingatan', 'suar', 'nand']) {
    await openQuest(page, id);
    await checkLayout(page, id, 'laptop');
    await build(page, id, solutionPieces(questById(id)));
    assert.equal(await runTest(page, { skip: id !== 'suar' }), true, id);
    step(`side quest SMA ${id} selesai`);
  }
  assert.equal(Object.keys(await state(page, () => window.__rimba.game.progress.done)).length, MISSIONS.length + SIDE_QUESTS.length);

  // jembatan ingatan terbentang di dunia, lalu suasana malam
  const s = await cellPoint(page, 'nand', 0, 1);
  await page.mouse.click(s.x, s.y);
  await setLite(page, false);
  await page.click('#btn-menu');
  await page.click('#btn-night');
  await page.click('#btn-view');
  await state(page, () => { const a = window.__rimba; a.player.teleport({ x: 47, y: 5.05, z: 8.6, yaw: 0 }); a.player.pitch = 0.12; });
  await frames(page, 4);
  await state(page, () => { const a = window.__rimba; a.player.teleport({ x: 46, y: 5.05, z: 27.5, yaw: 0 }); a.player.pitch = -0.06; });
  await shot(page, 'laptop-11-stasiun-malam');

  // rapor
  await page.click('#btn-menu');
  await page.click('#btn-report');
  const report = await page.inputValue('#rapor');
  assert.match(report, /Nama: Rani/);
  assert.match(report, /Kelas: 8B/);
  assert.match(report, /8\. Penjumlah biner 2 bit: ★★★ selesai/);
  assert.doesNotMatch(report, /mode guru/);
  await page.click('#btn-copy');
  await page.waitForFunction(() => document.querySelector('#status-salin').textContent.length > 0);
  await shot(page, 'laptop-12-rapor');
  console.log(`      status salin: ${await page.textContent('#status-salin')}`);
  console.log(report.split('\n').map((l) => `      | ${l}`).join('\n'));
  await page.click('#modal button:has-text("Tutup")');
  step('rapor dibuat dan disalin');

  // mode bebas: pasang balok dan komponen di jelajah
  await page.click('#btn-menu');
  await page.click('#btn-day');
  await page.click('#btn-menu');
  await page.click('#btn-sandbox');
  await state(page, () => { const a = window.__rimba; a.player.teleport({ x: 15.5, y: 5.05, z: 57.5, yaw: Math.PI / 2 }); a.player.pitch = -0.7; a.lockFailed = true; });
  await frames(page, 4);
  const box = await state(page, () => { const r = window.__rimba.view.canvas.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; });
  const blocks = () => state(page, () => Object.keys(window.__rimba.game.progress.edits).length);
  const edits0 = await blocks();
  await page.click('#items [data-item="block:8"]');
  await page.mouse.click(box.x, box.y);
  assert.equal(await blocks(), edits0 + 1, 'balok terpasang');
  await frames(page, 2);
  await page.mouse.click(box.x, box.y, { button: 'right' });
  assert.equal(await blocks(), edits0, 'balok tercabut');
  await page.click('#items [data-item="not"]');
  await page.mouse.click(box.x, box.y);
  assert.equal(await state(page, () => window.__rimba.game.free.cells.size), 1);
  await frames(page, 2);
  await page.mouse.move(box.x, box.y);
  const dir0 = await state(page, () => [...window.__rimba.game.free.cells.values()][0].d);
  await page.keyboard.press('r');
  assert.equal(await state(page, () => [...window.__rimba.game.free.cells.values()][0].d), (dir0 + 1) % 4, 'komponen berputar');
  await shot(page, 'laptop-13-mode-bebas');
  step('mode bebas: pasang, cabut, putar');

  // peta dan simpan otomatis
  await page.keyboard.press('m');
  await shot(page, 'laptop-14-peta');
  await page.keyboard.press('Escape');
  await page.reload();
  await page.waitForFunction(() => window.__rimba);
  assert.equal(await page.textContent('#btn-start'), 'Lanjutkan');
  assert.equal(Object.keys(await state(page, () => window.__rimba.game.progress.done)).length, 14);
  assert.equal(await state(page, () => window.__rimba.game.free.cells.size), 1);
  assert.ok(await state(page, () => window.__rimba.game.board('m8').cells.size > 100), 'sirkuit tersimpan');
  step('progres tersimpan setelah halaman dimuat ulang');
  await context.close();
}

// ============ PONSEL ============
for (const [label, viewport] of [['ponsel-tegak', { width: 390, height: 844 }], ['ponsel-mendatar', { width: 844, height: 390 }]]) {
  console.log(label, viewport);
  const { context, page } = await open({ viewport, hasTouch: true, isMobile: true, deviceScaleFactor: 2 });
  await shot(page, `${label}-01-judul`);
  await page.check('#modal input[type="checkbox"]'); // grafis ringan
  await page.tap('#btn-start');
  await frames(page, 8);
  await shot(page, `${label}-02-jelajah`);
  assert.ok(await page.isVisible('#touch'), 'kendali sentuh tampil');

  // tuas sentuh benar-benar menggerakkan pemain
  const cdp = await context.newCDPSession(page);
  const touch = (type, points) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: points });
  const stick = await page.locator('#stick').boundingBox();
  const centre = { x: stick.x + stick.width / 2, y: stick.y + stick.height / 2 };
  const z0 = await state(page, () => window.__rimba.player.z);
  await touch('touchStart', [centre]);
  await touch('touchMove', [{ x: centre.x, y: centre.y + 50 }]);
  await page.waitForFunction((z) => window.__rimba.player.z > z + 0.8, z0);
  await touch('touchEnd', []);
  step(`${label}: tuas sentuh`);

  // Misi 1 lewat ketukan dan satu seretan jari
  await page.tap('#btn-view');
  await frames(page, 4);
  const layout = await checkLayout(page, 'm1', label);
  console.log(`      kanvas ${layout.canvas.join('x')}, lebar petak ${layout.cell}px`);
  await selectItem(page, 'wire');
  const pts = [];
  for (const [x, z] of [[1, 3], [3, 3], [3, 1], [6, 1]]) pts.push(await cellPoint(page, 'm1', x, z));
  await touch('touchStart', [pts[0]]);
  for (let i = 1; i < pts.length; i++) {
    for (let k = 1; k <= 6; k++) await touch('touchMove', [{ x: pts[i - 1].x + ((pts[i].x - pts[i - 1].x) * k) / 6, y: pts[i - 1].y + ((pts[i].y - pts[i - 1].y) * k) / 6 }]);
  }
  await touch('touchEnd', []);
  assert.equal(await runTest(page, { tap: true }), true, `${label} m1`);
  await shot(page, `${label}-03-misi1`);
  step(`${label}: misi 1 lulus dengan seretan jari`);

  await page.tap('#btn-next');
  await page.tap('#btn-view');
  await frames(page, 4);
  await checkLayout(page, 'm2', label);
  await build(page, 'm2', solutionPieces(questById('m2')), { tap: true });
  await page.tap('#btn-inspect');
  const lever = await cellPoint(page, 'm2', 0, 1);
  await page.touchscreen.tap(lever.x, lever.y);
  await shot(page, `${label}-04-misi2-inspeksi`);
  await page.tap('#btn-inspect');
  assert.equal(await runTest(page, { tap: true }), true, `${label} m2`);
  step(`${label}: misi 2 lulus dengan ketukan`);
  await shot(page, `${label}-05-misi2-lulus`);

  // semua meja harus muat tanpa tertutup, termasuk penjumlah yang paling besar
  await page.tap('#btn-menu');
  await page.check('#set-teacher');
  await page.tap('#modal button.utama');
  for (const q of [...MISSIONS, ...SIDE_QUESTS]) {
    await state(page, (id) => { const a = window.__rimba; a.goTo(id); a.toggleView(); }, q.id);
    await frames(page, 2);
    await checkLayout(page, q.id, label);
    if (q.id === 'm8') {
      const big = await checkLayout(page, q.id, label);
      console.log(`      misi 8: kanvas ${big.canvas.join('x')}, lebar petak ${big.cell}px`);
      await shot(page, `${label}-06-misi8-meja`);
    }
  }
  assert.match(await state(page, async () => { const a = window.__rimba; a.openReport(); return document.querySelector('#rapor').value; }), /mode guru/);
  step(`${label}: 14 meja muat dan tidak tertutup`);

  if (label === 'ponsel-tegak') {
    await state(page, () => { const a = window.__rimba; a.modals.close(); a.goTo('m2'); a.toggleView(); });
    await page.tap('#btn-fold');
    await frames(page, 4);
    await checkLayout(page, 'm2', `${label} terlipat`);
    await shot(page, `${label}-07-soal-dilipat`);
    step('ponsel-tegak: kartu soal bisa dilipat');
  }
  await context.close();
}

await browser.close();
console.log(`\n${passed.length} langkah lulus.`);
console.log(`Permintaan ke jaringan: ${external.length}`);
console.log(`Galat atau peringatan halaman: ${problems.length}`);
if (problems.length || external.length) {
  console.log(problems.slice(0, 10).join('\n'), external.slice(0, 10).join('\n'));
  process.exit(1);
}
