// Alat bantu uji. Butuh Playwright dan Chromium yang sudah terpasang di komputer.
const { chromium } = require('playwright'), path = require('path'), { pathToFileURL } = require('url');
const HAL = pathToFileURL(path.join(__dirname, '..', 'index.html')).href;
exports.buka = async (o = {}) => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const c = await b.newContext({ viewport: o.vp || { width: 640, height: 400 }, hasTouch: !!o.touch, isMobile: !!o.touch });
  const p = await c.newPage(); p.err = []; p.net = [];
  p.on('pageerror', e => p.err.push(String(e.stack || e).slice(0, 600))); p.on('console', m => { if (['error', 'warning'].includes(m.type()) && !/GPU stall|GL Driver/.test(m.text())) p.err.push(m.type() + ': ' + m.text().slice(0, 500)); });
  p.on('request', r => { if (!/^(file|data|blob):/.test(r.url())) p.net.push(r.url()); });
  if (o.simpan) await c.addInitScript(s => { if (!localStorage.getItem('stemcity6-microworld')) localStorage.setItem('stemcity6-microworld', s); }, JSON.stringify(o.simpan));
  await p.goto(HAL); const t0 = Date.now(); await p.waitForFunction(() => window.SC6?.siap, null, { timeout: 60000 }); p.muat = Date.now() - t0; return { b, c, p };
};
exports.S0 = (x = {}) => ({ v: 1, tokoh: 'raka', ai: false, mulai: true, misi: 0, langkah: 0, hitung: 0, bintang: {}, makhluk: [], molekul: [], kartu: [], xp: 0, gula: 70, temu: [], warna: {}, bangun: [], tempat: 'dapur', kuisLv: 1, kuisLihat: [], beruntun: 0, balap: 0, tamat: false, jelas: {}, waktu: 'siang', set: { suara: 1, musik: 1, bicara: 0, teka: 0, mutu: 'ringan', balik: 0 }, ...x });
