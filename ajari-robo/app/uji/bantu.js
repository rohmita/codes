const { chromium } = require('playwright'), path = require('path');
const URLAPP = 'file://' + path.resolve(__dirname, '../../ajari-robo.html');
let gagal = 0; const cek = (n, ok, x = '') => { if (!ok) gagal++; console.log(ok ? 'LULUS' : 'GAGAL', n, ok ? '' : x); };
async function buka(o = {}, mock) {
  const px = process.env.HTTPS_PROXY || process.env.https_proxy;
  const br = await chromium.launch(px && !mock ? { proxy: { server: px } } : {}), c = await br.newContext({ viewport: { width: 1280, height: 800 }, ...o }), p = await c.newPage(), galat = []; p.setDefaultTimeout(8000);
  p.on('pageerror', (e) => galat.push(e.message)); if (mock) await c.route('https://taraka.id/**', mock);
  await p.goto(URLAPP); return { br, c, p, galat };
}
const a = (p, aksi, v) => p.click(`[data-aksi="${aksi}"]` + (v === undefined ? '' : `[data-v="${v}"]`));
const masuk = async (p, k) => { await p.fill('#kode', k); await p.press('#kode', 'Enter'); };
const beriSemua = async (p) => { for (const v of await p.$$eval('[data-aksi=beri]', (e) => e.map((x) => x.dataset.v))) await a(p, 'beri', v); };
const keJelas3 = async (p, pilih = ['daun', 'ranting', 'ban', 'telur']) => { await a(p, 'buka', 3); await beriSemua(p); await a(p, 'ke', 'tebak'); await a(p, 'tebak', 5); await a(p, 'kirimTebak'); await a(p, 'ke', 'latih'); for (const x of pilih) await a(p, 'contoh', x); await a(p, 'ke', 'jelas'); };
const ajar = async (p, t) => { await p.fill('#jelas', t); await a(p, 'ajarkan'); await p.waitForFunction(() => !document.querySelector('.robo.pikir'), null, { timeout: 45000 }); return p.innerText('.ucapan'); };
const log = (p) => p.evaluate(() => ambilLog());
/* balasan tiruan untuk bab 3 */
const balas3 = (o = {}) => { const h = (v, r) => ({ value: v, confidence: r ? 50 : 95, needs_review: !!r }); return { ok: true, model: 'tiruan', results: { ragam: h('tidak_ditulis'), sebab: h('tidak_ditulis'), tindakan: h('tidak_ditulis'), miskonsepsi: h('tidak_ada'), mutu: h(1), bentuk: h('kalimat'), ...Object.fromEntries(Object.entries(o).map(([k, v]) => [k, h(...[].concat(v))])) } }; };
const JSONH = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' };
const kirim = (r, isi, status = 200) => r.request().method() === 'OPTIONS' ? r.fulfill({ status: 204, headers: JSONH }) : r.fulfill({ status, headers: JSONH, contentType: 'application/json', body: JSON.stringify(isi) });
module.exports = { buka, a, masuk, beriSemua, keJelas3, ajar, log, balas3, kirim, cek, akhir: () => process.exit(gagal ? 1 : 0) };
