#!/usr/bin/env node
/* Uji asap untuk app web-app-smp.
   Pakai: node check_app.js <file.html> [folder-output] [--click "#sel1,#sel2"] [--wait 1500]
   - Memuat halaman di desktop (1440x900) dan HP (390x844)
   - Melaporkan error JavaScript / console.error
   - Menekan selector yang diberikan berurutan (simulasi interaksi siswa)
   - Menyimpan screenshot: desktop.png (layar), desktop-full.png, mobile-full.png
   Kode keluar 1 bila ada error. */
const path = require('path');
let chromium;
try { ({ chromium } = require('playwright')); } catch (e) { console.error('Playwright tidak ada. Pasang: npm i playwright'); process.exit(2); }
const args = process.argv.slice(2);
const file = args[0];
if (!file) { console.error('Pakai: node check_app.js <file.html> [folder-output] [--click "#a,#b"] [--wait ms]'); process.exit(2); }
const outDir = args[1] && !args[1].startsWith('--') ? args[1] : path.dirname(path.resolve(file));
const ci = args.indexOf('--click'), wi = args.indexOf('--wait');
const clicks = ci > -1 ? args[ci + 1].split(',').map(s => s.trim()).filter(Boolean) : [];
const wait = wi > -1 ? +args[wi + 1] : 1500;
(async () => {
  const b = await chromium.launch();
  const errs = [];
  const url = 'file://' + path.resolve(file);
  for (const [w, h, n] of [[1440, 900, 'desktop'], [390, 844, 'mobile']]) {
    const p = await b.newPage({ viewport: { width: w, height: h } });
    p.on('pageerror', e => errs.push(`[${n}] ${e.message}`));
    p.on('console', m => m.type() === 'error' && errs.push(`[${n}] console: ${m.text()}`));
    await p.goto(url); await p.waitForTimeout(wait);
    if (n === 'desktop') {
      for (const s of clicks) { try { await p.click(s, { timeout: 2000 }); await p.waitForTimeout(400); } catch (e) { errs.push(`[${n}] tidak bisa klik ${s}`); } }
      await p.waitForTimeout(800);
      await p.screenshot({ path: path.join(outDir, 'desktop.png') });
      await p.screenshot({ path: path.join(outDir, 'desktop-full.png'), fullPage: true });
      const over = await p.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1);
      if (over) errs.push('[desktop] halaman melebar horizontal');
    } else {
      await p.screenshot({ path: path.join(outDir, 'mobile-full.png'), fullPage: true });
      const over = await p.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1);
      if (over) errs.push('[mobile] halaman melebar horizontal (ada elemen > 390px)');
    }
  }
  await b.close();
  console.log(errs.length ? 'MASALAH:\n' + errs.join('\n') : 'OK: tanpa error, tidak melebar. Screenshot di ' + outDir);
  process.exit(errs.length ? 1 : 0);
})();
