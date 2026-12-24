// Uji main otomatis: semua titik aksi terjangkau, sepuluh misi tamat,
// kegiatan sampingan, simpanan, dan tata letak ponsel.
//   node tools/playtest.mjs            (semua)
//   node tools/playtest.mjs misi       (bagian tertentu: titik,misi,ulang,sisi,ponsel)
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { QUIZ } from '../src/data.js';

const { chromium, devices } = createRequire(import.meta.url)('playwright');
const here = (p) => fileURLToPath(new URL(p, import.meta.url));
const url = new URL('../index.html', import.meta.url).href;
const only = process.argv[2]?.split(',');
const want = (k) => !only || only.includes(k);
mkdirSync(here('./shots/'), { recursive: true });

const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const errors = [];
const SHOTS = [1, 3, 5, 6, 8, 9];
let bad = 0;
const report = (ok, name, info = '') => {
  if (!ok) bad++;
  console.log(`${ok ? 'LULUS' : 'GAGAL'}  ${name}${info ? '  · ' + info : ''}`);
};

async function open(context) {
  const page = await context.newPage();
  page.setDefaultTimeout(600000);
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text().slice(0, 300)); });
  page.on('pageerror', (e) => errors.push('pageerror: ' + e.stack));
  await page.goto(url);
  await page.waitForFunction(() => window.__jogja, null, { timeout: 90000 });
  await page.evaluate(() => window.__jogja.renderer.setAnimationLoop(null));
  await page.addScriptTag({ path: here('./bot.js') });
  await page.evaluate((key) => { window.bot.quizKey = key; }, Object.fromEntries(Object.values(QUIZ).map((q) => [q[0], q[2]])));
  return page;
}
const play = async (page) => {
  await page.click('.title .play');
  await page.evaluate(() => window.bot.tick(5));
};
const run = async (page, name, fn) => {
  try {
    const info = await page.evaluate(`(async () => { const g = window.__jogja, bot = window.bot; ${fn} })()`);
    report(true, name, info);
    return true;
  } catch (e) {
    const why = await page.evaluate(() => [...window.bot.fails, ...window.bot.toasts.slice(-4)].join(' / '));
    report(false, name, e.message.split('\n')[0] + ' | ' + why);
    await page.evaluate(() => window.__jogja.post.render(window.__jogja.sky.night));
    await page.screenshot({ path: here(`./shots/gagal-${name.replace(/\W+/g, '-')}.png`), timeout: 120000 });
    return false;
  }
};

// ---------------- semua titik aksi & kartu bisa dicapai ----------------
if (want('titik')) {
  const context = await browser.newContext({ viewport: { width: 800, height: 450 } });
  const page = await open(context);
  await play(page);
  for (const id of ['city', 'borobudur', 'prambanan', 'merapi', 'paris']) {
    await run(page, `titik terjangkau: ${id}`, `
      if (g.regionId !== '${id}') g.enterRegion('${id}');
      const R = g.region, lost = [];
      const cell = R.id === 'city' ? 1 : 0.5;
      const check = (label, x, z, r, y) => {
        g.teleport(R.spawn.x, R.spawn.z, R.spawn.yaw);
        if (!bot.path(x, z, { r, y: y ?? undefined, cell })) lost.push(label + ' @' + x.toFixed(1) + ',' + z.toFixed(1));
      };
      for (const a of R.actions) check(a.label, a.x, a.z, a.r - 0.3, a.y);
      for (const c of R.cards) check('kartu ' + c.id, c.x, c.z, 1.8, c.y);
      if (lost.length) throw new Error(lost.length + ' tak terjangkau: ' + lost.join(' | '));
      return R.actions.length + ' aksi, ' + R.cards.length + ' kartu';
    `);
  }
  await context.close();
}

// ---------------- sepuluh misi ----------------
if (want('misi')) {
  const context = await browser.newContext({ viewport: { width: 800, height: 450 } });
  const page = await open(context);
  await play(page);
  const done = `
    await bot.until(() => g.save.mission > n && !g.busy, 60, 'misi selesai' );
  `;
  const M = [
    ['1 gudeg ke Tugu', `
      await bot.mount((v) => v.tag === 'skutik');
      await bot.until(() => !g.busy);
      await bot.drive(() => [-4, -171], () => g.busy || g.save.mission > n, { cap: 13, slowNear: 14 });
    `],
    ['2 becak sumbu', `
      const v = await bot.mount((v) => v.tag === 'becak');
      let low = 100;
      for (const [x, z] of [[-3.5, -171], [-2, 62], [0, 141]]) {
        const hit = () => g.marker && Math.hypot(g.marker.x - x, g.marker.z - z) < 1;
        await bot.until(() => !g.busy && hit(), 30, 'tujuan ' + z);
        await bot.drive(() => [x, z], () => !hit(), { cap: 8, secs: 200, slowNear: 8 });
      }
    `],
    ['3 kejar jambret', `
      await bot.mount((v) => v.type === 'motor' && Math.abs(v.x + 96) < 3 && Math.abs(v.z - 154) < 3);
      const t = await bot.drive(() => g.blips[0] && [g.blips[0].x, g.blips[0].z], () => !g.blips.length, { cap: 22, secs: 150 });
      await bot.until(() => !g.busy && g.marker, 20, 'buku');
      await bot.walk(g.marker.x, g.marker.z, { r: 2.6 });
      await bot.press('use');
      bot.note = 'kejaran ' + t.toFixed(0) + ' dtk';
    `],
    ['4 pradaksina Borobudur', `
      await bot.travel('borobudur');
      await bot.walk(50, 0, { r: 6 });
      await bot.until(() => !g.busy && g.marker?.x === 27.5, 30, 'dialog juru pelihara');
      await bot.walk(27.5, 0, { r: 2.5, y: 2 });
      for (const [edge, y] of [[21, 7], [13.8, 11.4]]) {
        await bot.until(() => !g.busy, 30, 'dialog lantai');
        await bot.walk(edge - 1.5, 0.3, { r: 1, y });
        let lost = 0;
        for (let i = 0; i < 20 * 120; i++) {
          if (g.busy || !g.marker) break;
          const p = g.player;
          if (g.marker.x === 4.7) break;
          g.camYaw = Math.atan2(g.marker.x - p.x, g.marker.z - p.z);
          bot.release();
          g.input.held.add('up');
          await bot.tick();
          if (i > 40 && Math.abs(p.y - y) > 1.2) lost++;
          if (!g.marker || (edge === 21 && g.run && !document.querySelector('.obj small') )) break;
          if (edge === 21 && g.hud.cache.objP?.startsWith('Arupadhatu')) break;
        }
        if (lost > 100) throw new Error('sering jatuh dari lantai ' + y);
      }
      await bot.until(() => !g.busy && g.marker?.x === 4.7, 30, 'stupa induk');
      await bot.walk(4.7, -2.2, { r: 2.6, y: 15 });
      await bot.press('use');
    `],
    ['5 arca Prambanan', `
      const niche = { barat: [-7.6, 0], selatan: [0, 7.6], utara: [0, -7.6] };
      let first = true;
      for (const [x, z, dir] of [[-62, 8, 'barat'], [18, 70, 'selatan'], [-20, -72, 'utara']]) {
        await bot.walk(x, z, { r: 2.2 });
        await bot.press('use');
        if (first) {
          first = false;
          await bot.walk(...niche.utara, { r: 1.2, y: 3 });
          await bot.press('use');
          if (!bot.toasts.some((t) => t.includes('bukan di sisi'))) throw new Error('salah taruh tidak ditegur');
        }
        await bot.walk(...niche[dir], { r: 1.2, y: 3 });
        await bot.press('use');
      }
    `],
    ['6 mengendap Kotagede', `
      bot.caught = 0;
      for (const [x, z] of [[190, 200], [236, 204], [214, 269]]) {
        for (let tries = 0; ; tries++) {
          const before = bot.caught;
          await bot.walk(x, z, { r: 2.4, run: false, guard: true }).catch((e) => { if (bot.caught === before) throw e; });
          if (bot.caught === before) break;
          if (tries > 8) throw new Error('selalu ketahuan menuju ' + x + ',' + z);
        }
        await bot.press('use');
      }
      bot.note = 'ketahuan ' + bot.caught + 'x';
    `],
    ['7 evakuasi Merapi', `
      await bot.walk(-26, 104, { r: 2.4 });
      await bot.press('use');
      await bot.mount((v) => v.type === 'jeep');
      bot.minHp = 100;
      let left = 0;
      await bot.drive(() => g.marker && [g.marker.x, g.marker.z], () => { if (g.run?.time != null) left = g.run.time; return g.busy || g.save.mission > n; }, { cap: 13, secs: 230, slowNear: 16 });
      bot.note = 'sisa waktu ' + left.toFixed(0) + ' dtk, tenaga terendah ' + Math.round(bot.minHp);
    `],
    ['8 gumuk Parangtritis', `
      await bot.mount((v) => v.type === 'atv');
      let left = 0;
      await bot.drive(() => g.marker && [g.marker.x, g.marker.z], () => { if (g.run?.time != null) left = g.run.time; return g.busy; }, { cap: 15, secs: 90 });
      await bot.until(() => !g.busy && g.marker?.x === -10, 30, 'tepi pantai');
      await bot.drive(() => [-10, 46], () => g.busy || !g.marker, { cap: 12, secs: 60, slowNear: 10 });
      bot.note = 'sisa waktu ' + left.toFixed(0) + ' dtk';
    `],
    ['9 kejar truk', `
      await bot.mount((v) => v.type === 'mobil' && Math.abs(v.x - 104) < 3 && Math.abs(v.z + 61) < 3);
      await bot.until(() => !g.busy && g.blips.length);
      const t = await bot.drive(() => g.blips[0] && [g.blips[0].x, g.blips[0].z], () => !g.blips.length, { cap: 23, secs: 200 });
      await bot.until(() => !g.busy && g.marker, 20, 'bak truk');
      await bot.walk(g.marker.x, g.marker.z, { r: 4.6 });
      await bot.press('use');
      bot.note = 'kejaran ' + t.toFixed(0) + ' dtk';
    `],
    ['10 senja di alun-alun', `
      await bot.walk(0, 97, { r: 6 });
      await bot.until(() => !g.busy && g.punchTargets, 40, 'perkelahian');
      bot.minHp = 100;
      for (let i = 0; i < 20 * 120 && g.punchTargets; i++) {
        const p = g.player;
        const foe = g.punchTargets.filter((o) => o.hp > 0).sort((a, b) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z))[0];
        if (!foe) break;
        g.camYaw = Math.atan2(foe.x - p.x, foe.z - p.z);
        bot.release();
        if (Math.hypot(foe.x - p.x, foe.z - p.z) > 1.6) g.input.held.add('up');
        else if (i % 9 === 0) g.input.hit.add('punch');
        await bot.tick();
      }
      bot.note = 'tenaga terendah ' + Math.round(bot.minHp);
    `],
  ];
  const countActions = () => page.evaluate(() => Object.fromEntries(['city', 'borobudur', 'prambanan', 'merapi', 'paris'].map((id) => [id, window.__jogja.getRegion(id).actions.length])));
  await page.evaluate(() => { const g = window.__jogja; g.save.mission = 10; g.refreshGiver(); });
  const clean = await countActions();
  await page.evaluate(() => { const g = window.__jogja; g.save.mission = 0; g.refreshGiver(); });
  for (let n = 0; n < M.length; n++) {
    const [name, body] = M[n];
    const ok = await run(page, `misi ${name}`, `
      const n = ${n};
      bot.note = ''; bot.fails = [];
      const t0 = bot.ticks;
      await bot.startMission();
      ${body}
      ${done}
      return ((bot.ticks - t0) / 20).toFixed(0) + ' dtk main' + (bot.note ? ', ' + bot.note : '') + (bot.fails.length ? ', sempat gagal: ' + bot.fails.join('/') : '');
    `);
    if (!ok) {
      // lanjutkan dari misi berikutnya agar semua tetap teruji
      await page.evaluate((n) => {
        const g = window.__jogja;
        g.run?.end(); g.run = null; window.bot.release();
        g.hud.close();
        g.enterRegion('city'); g.teleport(12, -52, 0);
        g.save.mission = n + 1; g.fails = 0; g.police.clear(); g.health = 100;
        if (g.player.vehicle) g.exitVehicle(true);
        g.refreshGiver();
      }, n);
    }
    if (SHOTS.includes(n)) {
      await page.evaluate(async () => { await window.bot.tick(4); window.__jogja.post.render(window.__jogja.sky.night); });
      await page.screenshot({ path: here(`./shots/misi-${n + 1}.png`), timeout: 120000 });
    }
  }
  const after = await countActions();
  report(JSON.stringify(after) === JSON.stringify(clean), 'tidak ada titik aksi misi yang tertinggal', JSON.stringify(after) === JSON.stringify(clean) ? '' : JSON.stringify({ clean, after }));
  await run(page, 'tamat & simpanan', `
    await new Promise((r) => setTimeout(r, 4600));
    if (!document.querySelector('.panel h2')?.textContent.includes('Topeng')) throw new Error('layar tamat tidak muncul');
    g.hud.close();
    g.persist();
    return 'uang Rp' + g.save.money.toLocaleString('id-ID') + ', ' + g.save.facts.length + ' catatan, ' + g.save.stats.quiz + ' kuis benar';
  `);
  await page.reload();
  await page.waitForFunction(() => window.__jogja);
  const kept = await page.evaluate(() => ({ m: window.__jogja.save.mission, label: document.querySelector('.title .play')?.textContent }));
  report(kept.m === 10 && kept.label === 'Lanjutkan', 'muat ulang mempertahankan kemajuan', JSON.stringify(kept));
  await context.close();
}

// ---------------- gagal, coba lagi, batal ----------------
if (want('ulang')) {
  const context = await browser.newContext({ viewport: { width: 800, height: 450 } });
  const page = await open(context);
  await play(page);
  for (let n = 0; n < 10; n++) {
    await run(page, `gagal, coba lagi, batal: misi ${n + 1}`, `
      const n = ${n};
      const settle = async (k = 6) => { for (let i = 0; i < k; i++) { g.tick(0.05); if (g.hud.talk) { g.hud.opened = 0; g.hud.advance(true); } await new Promise((r) => setTimeout(r, 0)); } };
      g.abortMission(); g.save.mission = n; g.fails = 0;
      const gv = g.missionDefs[n].giver;
      if (g.regionId !== gv.region) g.enterRegion(gv.region);
      g.teleport(gv.x, gv.z, 0); g.refreshGiver();
      const count = () => { const R = g.region, s = g.state[g.regionId]; return [R.actions.length, s.vehicles.length, s.peds.length, R.group.children.length, g.player.mesh.children.length].join('/'); };
      await settle();
      const before = count();
      for (let k = 0; k < 3; k++) {
        g.startMission(k > 0);
        await settle(12);
        if (!g.run) throw new Error('misi tidak mulai');
        g.run.fail('uji');
        await settle(8);
        const h = g.hud.el.panel.querySelector('h2')?.textContent;
        if (h !== 'Misi gagal') throw new Error('panel gagal tidak muncul: ' + h);
        // dua kali "coba lagi", lalu "nanti saja"
        g.hud.el.panel.querySelector('[data-i="' + (k < 2 ? 0 : 1) + '"]').click();
        await settle(12);
        if (k < 2) {
          if (!g.run) throw new Error('coba lagi tidak memulai ulang');
          g.abortMission();
          await settle();
        }
      }
      const after = count();
      if (after !== before) throw new Error('sisa objek: ' + before + ' -> ' + after);
      if (g.noTravel || g.timeLock || g.brawl || g.chase || !g.police.enabled || g.sky.ash) throw new Error('status misi tertinggal');
      return 'bersih';
    `);
  }
  await context.close();
}

// ---------------- kegiatan sampingan ----------------
if (want('sisi')) {
  const context = await browser.newContext({ viewport: { width: 1000, height: 620 } });
  const page = await open(context);
  await play(page);
  await page.evaluate(() => { window.__jogja.save.mission = 10; window.__jogja.refreshGiver(); });
  await run(page, 'ngojek satu penumpang', `
    await bot.mount((v) => v.tag === 'skutik');
    await bot.drive(() => [-10, -92], () => Math.hypot(g.player.vehicle.x + 10, g.player.vehicle.z + 92) < 3, { cap: 8, slowNear: 8 });
    await bot.press('use');
    if (!g.ojek) throw new Error('mode ojek tidak aktif');
    const paid = g.save.stats.ojek;
    await bot.tick(2);
    await bot.drive(() => g.marker && [g.marker.x, g.marker.z], () => g.save.stats.ojek > paid, { cap: 13, secs: 150, slowNear: 14 });
    await bot.getOff();
    return 'ongkos masuk';
  `);
  await run(page, 'aksi bersih Malioboro', `
    await bot.walk(10, -104, { r: 2 });
    await bot.press('use');
    if (!g.litter) throw new Error('tidak aktif');
    for (const l of g.region.litter) await bot.walk(l.x, l.z, { r: 1 });
    if (!g.save.stats.litter) throw new Error('belum selesai');
    return '10 sampah';
  `);
  await run(page, 'kartu budaya terambil', `
    const c = g.region.cards[0];
    await bot.walk(c.x, c.z, { r: 1 });
    if (!g.save.cards.includes(c.id)) throw new Error('tidak terambil');
    return c.id;
  `);
  await run(page, 'masangin', `
    g.startMasangin();
    for (let i = 0; i < 20 * 70 && g.masangin; i++) {
      const p = g.player;
      const err = Math.atan2(Math.sin(Math.atan2(-p.x, 268 - p.z) - p.yaw), Math.cos(Math.atan2(-p.x, 268 - p.z) - p.yaw));
      bot.release();
      g.input.held.add('up');
      if (err > 0.05) g.input.held.add('left'); else if (err < -0.05) g.input.held.add('right');
      await bot.tick();
    }
    bot.release();
    if (!g.save.stats.masangin) throw new Error('gagal');
    return 'lolos beringin';
  `);
  await run(page, 'foto Tugu', `
    g.teleport(-4, -150, Math.PI);
    await bot.press('photo');
    g.photo.yaw = Math.PI; g.photo.pitch = 0.2;
    await bot.tick(2);
    await bot.press('use');
    if (!g.save.photos.includes('Tugu')) throw new Error('tidak tercatat');
    await bot.press('photo');
    if (g.photo) throw new Error('kamera tak tertutup');
    return 'masuk album';
  `);
  await run(page, 'polisi: lolos dan tertangkap', `
    g.teleport(-4, -100, 0);
    g.police.add(1, 'uji');
    await bot.tick(20);
    await bot.until(() => !g.police.stars || g.police.arrest > 0.5, 60, 'polisi mendekat');
    const money = g.save.money;
    await bot.until(() => !g.police.stars, 60, 'penangkapan');
    const fined = g.save.money < money;
    g.police.cool = 0;
    g.police.add(1, 'uji');
    await bot.tick(2);
    g.enterRegion('prambanan');
    if (g.police.stars) throw new Error('bintang tidak bersih setelah pindah wilayah');
    g.enterRegion('city');
    return fined ? 'ditangkap dan didenda' : 'lolos';
  `);
  await run(page, 'tombol peta, buku, jeda', `
    for (const [a, text] of [['map', 'Yogyakarta'], ['journal', 'Buku Jejak'], ['pause', 'Jeda']]) {
      g.input.hit.add(a); g.tick(0.05);
      const h = g.hud.el.panel.querySelector('h2')?.textContent || '';
      if (!g.hud.modalOpen) throw new Error(a + ' tidak membuka panel');
      g.input.hit.add('pause'); g.tick(0.05);
      if (g.hud.modalOpen) throw new Error(a + ' tidak tertutup dengan Esc');
    }
    return 'buka-tutup normal';
  `);
  await run(page, 'kuis aman setelah menu ditutup dengan Esc', `
    for (const open of [() => { g.input.hit.add('pause'); g.tick(0.05); }, () => g.openTravel()]) {
      open();
      g.input.hit.add('pause'); g.tick(0.05);
      let answered = 'belum';
      g.hud.quiz('tugu').then((v) => { answered = v; });
      await bot.tick(3);
      if (answered !== true) throw new Error('kuis tidak selesai: ' + answered);
    }
    return 'kuis selesai normal';
  `);
  // mini-game gamelan memakai tombol sungguhan (J juga tombol Buku Jejak)
  await page.evaluate(() => { window.gam = window.__jogja.playGamelan(); });
  for (const k of ['KeyD', 'KeyF', 'KeyJ', 'KeyK', 'KeyJ']) {
    await page.keyboard.press(k);
    await page.evaluate(() => window.__jogja.tick(0.05));
  }
  const still = await page.evaluate(() => window.__jogja.hud.el.panel.querySelector('h2')?.textContent);
  report(!!still?.startsWith('Tabuh saron'), 'gamelan tetap terbuka saat menekan J', still);
  await page.screenshot({ path: here('./shots/gamelan.png'), timeout: 120000 });
  await page.evaluate(() => window.__jogja.hud.close());
  await page.evaluate(() => { window.bat = window.__jogja.playBatik(); });
  const box = await page.locator('.panel canvas').boundingBox();
  await page.mouse.move(box.x + box.width * 0.3, box.y + box.height * 0.3);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width * 0.4, box.y + box.height * 0.4, { steps: 8 });
  await page.mouse.up();
  await page.screenshot({ path: here('./shots/batik.png'), timeout: 120000 });
  const score = await page.evaluate(() => document.querySelector('.panel .score').textContent);
  await page.evaluate(async () => { window.__jogja.hud.close(); await window.bot.tick(5); });
  report(/\d+%/.test(score), 'canting batik', score);
  await context.close();
}

// ---------------- ponsel ----------------
if (want('ponsel')) {
  for (const [name, opt] of [['ponsel-tegak', devices['iPhone 13']], ['ponsel-datar', devices['iPhone 13 landscape']]]) {
    const { defaultBrowserType, ...device } = opt;
    const context = await browser.newContext(device);
    const page = await open(context);
    await page.evaluate(async () => { await window.bot.tick(10); window.__jogja.post.render(window.__jogja.sky.night); });
    await page.screenshot({ path: here(`./shots/${name}-judul.png`), timeout: 120000 });
    await page.tap('.title .play');
    await page.evaluate(async () => { await window.bot.tick(20); window.__jogja.post.render(window.__jogja.sky.night); });
    await page.screenshot({ path: here(`./shots/${name}-main.png`), timeout: 120000 });
    const layout = await page.evaluate(() => {
      const rect = (s) => { const e = document.querySelector(s); if (!e || e.offsetParent === null && getComputedStyle(e).position !== 'fixed') return null; const r = e.getBoundingClientRect(); return r.width ? r : null; };
      const names = ['.obj', '.stats', '.mapwrap', '.menus', '.touch .stick', '.touch .tbtns'];
      const rs = names.map((n) => [n, rect(n)]);
      const out = [], hit = [];
      for (const [n, r] of rs) if (r && (r.left < -1 || r.top < -1 || r.right > innerWidth + 1 || r.bottom > innerHeight + 1)) out.push(n);
      for (let i = 0; i < rs.length; i++) for (let j = i + 1; j < rs.length; j++) {
        const [a, p] = rs[i], [b, q] = rs[j];
        if (p && q && p.left < q.right - 2 && q.left < p.right - 2 && p.top < q.bottom - 2 && q.top < p.bottom - 2) hit.push(a + ' x ' + b);
      }
      return { out, hit, missing: rs.filter(([, r]) => !r).map(([n]) => n) };
    });
    report(!layout.out.length && !layout.hit.length && !layout.missing.length, `tata letak ${name}`, JSON.stringify(layout));
    await context.close();
  }
}

await browser.close();
if (errors.length) console.log('galat konsol:\n' + [...new Set(errors)].slice(0, 20).join('\n'));
report(!errors.length, 'tanpa galat konsol');
console.log(bad ? `${bad} pemeriksaan gagal` : 'semua pemeriksaan lulus');
process.exit(bad ? 1 : 0);
