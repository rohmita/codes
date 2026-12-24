// node bangun.js : panduan.html menjadi panduan-guru.pdf
const { chromium } = require('playwright'), fs = require('fs'), D = __dirname;
(async () => { const b = await chromium.launch(), p = await b.newPage(); await p.goto('file://' + D + '/../ajari-robo.html'); const robo = await p.evaluate(() => robo('senang', KANTIN, [], false, '6 kartu contoh'));
const h = fs.readFileSync(D + '/panduan.html', 'utf8').replace('/*HURUF*/', () => fs.readFileSync(D + '/../app/huruf.css', 'utf8')).replace('/*ROBO*/', () => robo).replace('/*BARIS*/', '<tr><td></td><td></td><td></td><td></td><td></td></tr>'.repeat(9));
const t = D + '/_t.html'; fs.writeFileSync(t, h); await p.goto('file://' + t); await p.evaluate(() => document.fonts.ready);
await p.pdf({ path: D + '/panduan-guru.pdf', preferCSSPageSize: true, printBackground: true, tagged: true, outline: true, displayHeaderFooter: true, headerTemplate: '<span></span>', footerTemplate: '<div style="width:100%;padding:0 17mm;font:8pt sans-serif;color:#16324A;display:flex;justify-content:space-between"><span>Panduan guru Ajari Robo, untuk aplikasi versi 1.1.0</span><span class="pageNumber"></span></div>' });
fs.unlinkSync(t); await b.close(); })();
