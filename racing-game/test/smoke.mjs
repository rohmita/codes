// Uji asap: buka index.html di Chromium, mainkan dengan autopilot, ambil tangkapan layar.
// Pakai: npm run build && npm test   (perlu Playwright terpasang)
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { mkdirSync } from 'node:fs';

const require = createRequire(import.meta.url);
let chromium;
try { ({ chromium } = require('playwright')); } catch {
  const root = (await import('node:child_process')).execSync('npm root -g').toString().trim();
  ({ chromium } = require(root + '/playwright'));
}
const url = new URL('../index.html', import.meta.url).href;
const out = process.env.SHOTS || fileURLToPath(new URL('./shots/', import.meta.url));
mkdirSync(out, { recursive: true });

const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const errors = [];
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
page.on('pageerror', (e) => errors.push(e.message));
page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') errors.push(m.text()); });
await page.goto(url);
await page.waitForFunction(() => window.__nk, null, { timeout: 90000 });
await page.waitForTimeout(2500);
await page.screenshot({ path: out + '/1-menu.png' });

// autopilot: simulasi fisika berjalan tanpa render, mengikuti garis balap dan menghindari kendaraan
const simulate = (opts) => page.evaluate(({ seconds, nitro }) => {
  const race = window.__nk.race;
  const tr = window.__nk.track;
  const dt = 1 / 120;
  let drifts = 0;
  for (let i = 0; i < seconds / dt && race.state !== 'finished'; i++) {
    const p = race.player;
    const ahead = tr.frame(p.s + 30);
    let want = Math.max(-5, Math.min(5, ahead.k * 250));
    for (const t of race.traffic) {
      const rel = tr.rel(p.s, t.s);
      if (rel > -3 && rel < 40 && Math.abs(t.d - want) < 3) want = t.d > 0 ? t.d - 3.8 : t.d + 3.8;
    }
    const wantPsi = Math.max(-0.3, Math.min(0.3, (want - p.d) * 0.04));
    const k = tr.frame(p.s).k;
    const steer = Math.max(-1, Math.min(1, (wantPsi - p.psi) * 5 + k * p.v * 0.3));
    race.update(dt, { steer, throttle: 1, brake: 0, drift: false, nitro: nitro && p.nitro > 0.5 });
  }
  return { state: race.state, time: race.time, s: race.player.s, total: race.total, position: race.position, near: race.nearMisses, style: race.style, nitro: race.player.nitro };
}, opts);

const results = {};
for (const [track, mode, car] of [['jakarta', 'balapan', 'kancil'], ['bromo', 'balapan', 'angkot'], ['bali', 'hantu', 'kancil'], ['harian', 'hantu', 'angkot']]) {
  await page.click(`[data-track="${track}"]`);
  await page.click(`[data-car="${car}"]`);
  await page.click(`[data-mode="${mode}"]`);
  await page.click('#mulai');
  await page.waitForTimeout(600);
  await simulate({ seconds: 11, nitro: true });
  await page.waitForTimeout(1500);
  await page.screenshot({ path: `${out}/2-${track}.png` });
  results[track] = await simulate({ seconds: 300, nitro: true });
  await page.waitForSelector('#hasil:not([hidden])', { timeout: 90000 });
  await page.screenshot({ path: `${out}/3-${track}-hasil.png` });
  if (track === 'bali') {
    await page.context().grantPermissions(['clipboard-read', 'clipboard-write']).catch(() => {});
    await page.click('#bagikan');
    await page.waitForFunction(() => document.getElementById('bagikan-pesan').textContent);
    const text = await page.evaluate(async () => document.getElementById('kode-hasil').value || (await navigator.clipboard.readText()));
    results.codeLength = text.length;
    await page.click('#menu-hasil');
    await page.click('#kode-box summary');
    await page.fill('#kode', text);
    await page.click('#pakai-kode');
    await page.waitForTimeout(500);
    results.challenge = await page.textContent('#kode-pesan');
    await page.click('#mulai');
    await page.waitForTimeout(400);
    results.ghostLoaded = await page.evaluate(() => !!window.__nk.race.ghost);
    await page.keyboard.press('Escape');
    await page.click('#menu-jeda');
  } else await page.click('#menu-hasil');
}

const mobile = await browser.newPage({ viewport: { width: 390, height: 780 }, hasTouch: true, isMobile: true });
mobile.on('pageerror', (e) => errors.push(e.message));
await mobile.goto(url);
await mobile.waitForFunction(() => window.__nk, null, { timeout: 90000 });
await mobile.waitForTimeout(2000);
await mobile.screenshot({ path: out + '/4-hp-menu.png' });
await mobile.click('#mulai');
await mobile.waitForTimeout(5000);
await mobile.screenshot({ path: out + '/5-hp-balap.png' });

console.log(JSON.stringify(results, null, 2));
console.log('errors:', errors.filter((e) => !/GPU stall|GL Driver/.test(e)));
await browser.close();
process.exit(errors.some((e) => !/GPU stall|GL Driver|GroupMarker/.test(e)) ? 1 : 0);
