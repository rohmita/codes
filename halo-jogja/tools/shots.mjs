// Potret layar judul dan tiap wilayah (render perangkat lunak di Chromium headless).
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
import { mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const dir = fileURLToPath(new URL('./shots/', import.meta.url));
mkdirSync(dir, { recursive: true });
const url = new URL('../index.html', import.meta.url).href;
const only = process.argv[2]?.split(',');

const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
const errors = [];
page.on('console', (m) => { if (['error', 'warning'].includes(m.type())) errors.push(m.type() + ': ' + m.text().slice(0, 300)); });
page.on('pageerror', (e) => errors.push('pageerror: ' + e.stack));
await page.goto(url);
await page.waitForFunction(() => window.__jogja, null, { timeout: 60000 });
await page.evaluate(() => window.__jogja.renderer.setAnimationLoop(null));
const step = (n = 1) => page.evaluate((n) => { const g = window.__jogja; for (let i = 0; i < n; i++) g.tick(0.05); g.post.render(g.sky.night); }, n);
const shot = async (name) => {
  if (only && !only.includes(name)) return;
  await step(6);
  await page.screenshot({ path: dir + name + '.png', timeout: 120000 });
  const info = await page.evaluate(() => { const g = window.__jogja; g.renderer.info.autoReset = false; g.renderer.info.reset(); g.renderer.render(g.scene, g.camera); const i = { calls: g.renderer.info.render.calls, tris: g.renderer.info.render.triangles }; g.renderer.info.autoReset = true; return i; });
  console.log(name, JSON.stringify(info));
};
await step(20);
await shot('01-judul');
await page.click('.title .play');
await page.evaluate(() => { const g = window.__jogja; while (g.hud.talk) { g.hud.opened = 0; g.hud.advance(true); } });
await shot('02-warung');
const view = (region, x, z, yaw, time = 9, pitch = 0.3, zoom = 1) => page.evaluate(([region, x, z, yaw, time, pitch, zoom]) => {
  const g = window.__jogja;
  if (g.regionId !== region) g.enterRegion(region);
  g.teleport(x, z, yaw);
  g.sky.time = time; g.timeLock = time; g.camYaw = yaw; g.camPitch = pitch; g.camZoom = zoom; g.lookIdle = 0; g.camK = 1; g.sky.rainTarget = 0; g.sky.rain = 0;
}, [region, x, z, yaw, time, pitch, zoom]);
await view('city', -2, -140, Math.PI, 9); await shot('03-tugu');
await view('city', 3, -20, 0, 16.5, 0.35, 1.3); await shot('04-malioboro');
await view('city', 0, 120, 0, 17.4, 0.2, 1.6); await shot('05-kraton');
await view('city', -111, 148, 0, 11, 0.45, 2); await shot('06-tamansari');
await view('borobudur', 62, 8, -Math.PI / 2 - 0.12, 7.6, 0.16, 2.1); await shot('07-borobudur');
await view('borobudur', 12.6, 1, -2.2, 16.8, 0.3, 1.1); await shot('08-borobudur-stupa');
await view('prambanan', 70, 22, -Math.PI / 2 - 0.3, 17.2, -0.05, 2.1); await shot('09-prambanan');
await view('merapi', 3, 80, Math.PI, 8.5, 0.18, 1.8); await shot('10-merapi');
await view('paris', 10, -20, -0.5, 17.3, 0.3, 2.1); await shot('11-parangtritis');
await view('city', 8, -52, 0.4, 21.5, 0.25, 1.4); await shot('12-malam');
await page.evaluate(() => window.__jogja.input.hit.add('map'));
await step(2); await page.screenshot({ path: dir + '13-peta.png' });
await browser.close();
console.log(errors.length ? [...new Set(errors)].slice(0, 30).join('\n') : 'tanpa galat konsol');
