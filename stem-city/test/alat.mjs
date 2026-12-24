// Alat uji: membuka index.html di Chromium, melangkah maju tanpa menunggu waktu nyata.
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { mkdirSync } from 'node:fs';
const require = createRequire('/opt/');
let pw; try { pw = require('playwright'); } catch { pw = await import('playwright'); }
export const OUT = fileURLToPath(new URL('./out/', import.meta.url)); mkdirSync(OUT, { recursive: true });
export async function buka({ w = 1280, h = 720, jaring = false, simpanan = null, opsi = {} } = {}) {
  const proxy = jaring && process.env.HTTPS_PROXY ? { server: process.env.HTTPS_PROXY } : undefined;
  const b = await pw.chromium.launch({ proxy, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const ctx = await b.newContext({ viewport: { width: w, height: h }, ...opsi }), p = await ctx.newPage(); p.galat = [];
  p.on('pageerror', e => p.galat.push('GALAT ' + e.message + ' ' + (e.stack || '').split('\n')[1])); p.on('console', m => { if (m.type() === 'error' && !/ERR_|Failed to load/.test(m.text())) p.galat.push(m.text()); });
  if (!jaring) await ctx.route('https://**', r => r.abort());
  // Simpanan ditanam lewat evaluate, bukan addInitScript: skrip awal Playwright yang menyentuh localStorage di file:// kadang membuatnya terbaca kosong setelah muat ulang.
  await p.goto('file://' + fileURLToPath(new URL('../index.html', import.meta.url))); if (simpanan) { await p.evaluate(s => localStorage.setItem('stemcity-save-v1', s), JSON.stringify(simpanan)); await p.reload(); }
  await p.waitForFunction(() => window.__G?.langkah, null, { timeout: 30000 });
  await p.evaluate(() => { __G.henti = true; });
  p.maju = (d, dt = 1 / 30) => p.evaluate(([d, dt]) => { for (let t = 0; t < d; t += dt) __G.langkah(dt); }, [d, dt]);
  p.foto = async n => { await p.evaluate(() => new Promise(r => { __G.henti = 'gambar'; requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(r))); })); await p.screenshot({ path: OUT + n + '.png' }); await p.evaluate(() => { __G.henti = true; }); };
  p.tutup = () => b.close(); return p;
}
