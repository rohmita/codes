// Satu permainan utuh dari layar judul sampai tamat, tanpa AI, tanpa simpanan awal
import { buka, masuk, OTOMATIS } from './alat.mjs'; const G = process.env.GAMBAR;
const { b, p, galat, minta } = await buka(G ? { ctx: { viewport: { width: 960, height: 560 } } } : {}); await masuk(p); await p.evaluate(OTOMATIS); await p.click('#masuk'); const t0 = Date.now(), urut = [];
await p.evaluate(async () => { uji.S().opsi.mutu = '0'; uji.pasangMutu(0); uji.henti(true); while (uji.blok()) { document.querySelector('#bicara .tb button').click(); await new Promise(r => setTimeout(r, 20)); } });
let r; for (let i = 0; i < 8; i++) { const n = await p.evaluate(() => uji.S().aktif); r = await p.evaluate(n => pemainOtomatis(n, 40000), n); urut.push(`${n}${r.ok ? ' selesai' : ' MACET ' + r.macet}`); if (!r.ok) break; }
const a = await p.evaluate(() => ({ tamat: uji.S().tamat, aktif: uji.S().aktif, poin: uji.S().poin, tidur: uji.W.zetta.tidur, beku: uji.pem.beku, vit: uji.vitAt(0, 0), tujuan: uji.M.tujuan() })); console.log(urut.join(', '), JSON.stringify(a), Math.round((Date.now() - t0) / 1000) + ' dtk', 'galat', galat, 'minta', minta);
if (G) { await p.evaluate(() => { uji.env.t = 9; uji.pindahKe(-118, 48, undefined, -2.6); uji.maju(3, 1 / 15); uji.pasangMutu(2); uji.gambar(); }); await p.screenshot({ path: G + 'akhir.png' }); }
await b.close(); process.exit(a.tamat && !a.tidur && !a.beku && !galat.length && !minta.length ? 0 : 1);
