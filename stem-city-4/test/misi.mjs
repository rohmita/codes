// node test/misi.mjs <nomor misi>  memainkan satu misi sampai selesai tanpa AI
import { buka, benih, masuk, OTOMATIS } from './alat.mjs';
const n = +process.argv[2], { b, p, galat, minta } = await buka(); await masuk(p, benih(n)); await p.evaluate(OTOMATIS); await p.click('#masuk'); await p.waitForTimeout(400);
const r = await p.evaluate(n => window.pemainOtomatis(n, 45000), n); console.log(JSON.stringify({ misi: n, ...r, galat: [...new Set(galat)], minta })); await b.close(); process.exit(r.ok && !galat.length && !minta.length ? 0 : 1);
