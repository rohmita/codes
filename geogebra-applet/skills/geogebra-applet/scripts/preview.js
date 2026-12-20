#!/usr/bin/env node
// Pratinjau/uji applet hasil ggbapplet.py di Chromium headless (Playwright).
// Pakai: node preview.js <folder-keluaran> <out.png> [lebar tinggi] [halaman]
//   halaman: index.html (bawaan) atau demo.html (uji iframe + postMessage)
// Mencetak JSON: {ready, objects, errors}. Butuh akses jaringan ke www.geogebra.org.
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const [dir, out = 'preview.png', W = '900', H = '600', page = 'index.html'] = process.argv.slice(2);
if (!dir) { console.error('pakai: node preview.js <folder> <out.png> [w h] [halaman]'); process.exit(2); }
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.ggb': 'application/octet-stream' };
const srv = http.createServer((q, r) => {
  let p = path.join(path.resolve(dir), decodeURIComponent(q.url.split('?')[0]));
  if (!p.startsWith(path.resolve(dir))) { r.writeHead(403); r.end(); return; }
  if (p.endsWith(path.sep)) p += 'index.html';
  fs.readFile(p, (e, d) => {
    if (e) { r.writeHead(404); r.end(); return; }
    r.writeHead(200, { 'Content-Type': types[path.extname(p)] || 'application/octet-stream' }); r.end(d);
  });
}).listen(0, async () => {
  const b = await chromium.launch();
  const pg = await b.newPage({ viewport: { width: +W, height: +H } });
  const errors = [];
  pg.on('pageerror', e => errors.push(e.message));
  pg.on('console', m => { if (m.type() === 'error' || /\[ggb\]/.test(m.text())) errors.push(m.text().slice(0, 200)); });
  await pg.goto(`http://localhost:${srv.address().port}/${page}`);
  const frame = page === 'index.html' ? pg.mainFrame() : await (await pg.waitForSelector('iframe')).contentFrame();
  const ready = await frame.waitForFunction(() => !!window.ggbApi, null, { timeout: 90000 }).then(() => true, () => false);
  await pg.waitForTimeout(2500);
  const objects = ready ? await frame.evaluate(() => window.ggbApi.getAllObjectNames()) : [];
  await pg.screenshot({ path: out });
  console.log(JSON.stringify({ ready, objects, errors, screenshot: path.resolve(out) }));
  await b.close(); srv.close();
});
