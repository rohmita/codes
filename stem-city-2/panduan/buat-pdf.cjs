// Membuat ../Panduan-STEM-City-2.pdf dari panduan.html. Butuh Playwright: node buat-pdf.cjs
const { chromium } = require('playwright'), path = require('path');
(async () => { const b = await chromium.launch(), p = await b.newPage(); await p.goto('file://' + path.join(__dirname, 'panduan.html')); await p.evaluate(() => document.fonts.ready);
  const l = await p.evaluate(() => [...document.querySelectorAll('.hal')].slice(1).map((h, i) => { const f = h.querySelector('footer').getBoundingClientRect().top; const b = Math.max(...[...h.children].filter(e => e.tagName !== 'FOOTER').map(e => e.getBoundingClientRect().bottom)); return `${i + 2}:${Math.round((f - b) / 3.78)}`; }));
  console.log('sisa ruang per halaman (mm):', l.join(' ')); console.log('gambar gagal:', await p.evaluate(() => [...document.images].filter(i => !i.naturalWidth).length));
  await p.pdf({ path: path.join(__dirname, '../Panduan-STEM-City-2.pdf'), preferCSSPageSize: true, printBackground: true, tagged: true, outline: true }); await b.close(); })();
