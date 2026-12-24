// Memainkan kedelapan misi dari awal sampai tamat di Chromium, lalu memuat ulang untuk menguji ingatan.
// node test/run.mjs [--foto] [--jaring] [--misi=1-8]   (tanpa --jaring: menguji mode luring; rentang misi bisa dijalankan paralel)
import { buka } from './alat.mjs';
const FOTO = process.argv.includes('--foto'), jaring = process.argv.includes('--jaring'), [AWAL, AKHIR] = (process.argv.find(a => a.startsWith('--misi='))?.slice(7) || '1-8').split('-').map(Number), log = [];
const ID = ['bangun', 'kebun', 'lampu', 'jembatan', 'energi', 'kurir', 'sandi', 'roket'];
const p = await buka({ jaring, simpanan: AWAL > 1 ? { v: 1, tokoh: 'dina', misi: AWAL - 1, langkah: 0, selesai: ID.slice(0, AWAL - 1), xp: 300, energi: 100, sekali: {} } : null });
const st = () => p.evaluate(() => { const M = __G.Misi.M, L = M.langkah; return { m: __G.S.misi, s: __G.S.langkah, t: L?.t, id: L?.id, bebas: !!L?.bebas, apa: L?.apa, contoh: L?.contoh, target: M.target, dlg: __G.ui.dialogAktif, modal: __G.ui.modal, teka: !!document.querySelector('.papan'), objek: M.objek.map(o => [o.x, o.z]), selesai: __G.S.selesai.length }; });
const pindah = (x, z) => p.evaluate(([x, z]) => { const G = __G; if (G.pl.naik) { G.pl.naik.pos.x = x; G.pl.naik.pos.z = z; G.pl.naik.v = 0; } else { G.pl.pos.set(x, .2, z); G.pl.vel.set(0, 0, 0); } }, [x, z]);
const geser = (id, v) => p.evaluate(([i, v]) => { const e = document.getElementById(i); e.value = v; e.oninput(); }, [id, v]);
const kl = async (s, n = 1) => { for (let i = 0; i < n; i++) await p.click(s); };
const SOLUSI = {
  sirkuit: async () => { for (let i = 0; i < 3; i++) { const t = await p.evaluate(i => document.querySelectorAll('.papan [data-i]')[i].querySelector('rect:nth-of-type(2)').getAttribute('x'), i); if (+t < 0) await kl(`.papan [data-i="${i}"]`); } await kl('.papan [data-s]'); },
  tangki: () => geser('gT', 2), kpk: () => geser('gK', 24), jembatan: () => geser('gJ', 10), kecepatan: () => geser('gV', 8), sandi: () => geser('gS', 5),
  fotosintesis: async () => { for (const n of ['Air', 'Karbon dioksida', 'Cahaya']) await p.click(`.pil:has(b:text-is("${n}"))`); },
  kode: async () => { for (const k of ['u3', 'maju', 'kanan', 'u4', 'maju', 'kiri', 'maju']) await kl(`[data-k="${k}"]`); },
  energi: async () => { await kl('[data-i="0"][data-d="1"]', 3); await kl('[data-i="1"][data-d="1"]', 2); },
  biner: async () => { await kl('[data-i="0"][data-d="-1"]', 3); await kl('[data-i="1"][data-d="1"]', 5); await kl('[data-i="2"][data-d="1"]', 10); },
  roket: () => kl('.atur [data-d="1"]', 3),
};
await p.click('[data-m]'); await p.waitForTimeout(1500); let macet = 0, lama = '', fotoI = 0;
for (let n = 0; n < 400; n++) {
  if (n % 5 === 0 && !await p.evaluate(() => [...__G.cam.position.toArray(), ...__G.pl.pos.toArray(), ...__G.zetta.pos.toArray()].every(Number.isFinite))) { log.push('KAMERA/POSISI NaN'); p.galat.push('NaN'); break; }
  const s = await st(), kunci = JSON.stringify([s.m, s.s, s.t, s.dlg, s.modal, s.objek.length, s.target]); if (kunci === lama) { if (++macet > 40) { log.push('MACET ' + kunci); break; } } else { macet = 0; if (s.t && !s.dlg) log.push(`${s.m + 1}.${s.s} ${s.t} ${s.id || ''}`); } lama = kunci; if (s.selesai === AKHIR && !s.modal && !s.dlg) break;
  if (s.dlg) { if (FOTO && macet === 0) { await p.maju(1.5); await p.foto(`m${s.m + 1}-${s.s}-dialog`); } for (let i = 0; i < 2; i++) await p.keyboard.press('e'); await p.maju(.2); continue; }
  if (s.modal && !s.teka) { await p.click('.akhir [data-s]'); await p.waitForTimeout(80); continue; }
  if (s.teka) {
    if (s.bebas) await p.fill('#gE', s.m === 1 ? 'karena tidak ada cahaya matahari jadi tidak bisa fotosintesis membuat makanan' : 'karena gas disembur ke bawah lalu mendorong balik roketnya ke atas'); else await SOLUSI[s.id]();
    await p.click('[data-c]'); await p.waitForFunction(() => /ya|tdk/.test(document.querySelector('.balas')?.className), null, { timeout: 12000 }); const h = await p.textContent('.balas'), ok = await p.evaluate(() => document.querySelector('.balas').classList.contains('ya')); if (FOTO) await p.foto(`m${s.m + 1}-${s.s}-${s.id || 'jelaskan'}`); log.push(`   ${ok ? 'BENAR' : 'SALAH'}: ${h}`); if (!ok) break; await p.click('[data-c]'); await p.waitForTimeout(90); continue;
  }
  if (s.t === 'pergi' || s.t === 'kemudi') await pindah(...s.target);
  else if (s.t === 'ambil' && s.objek[0]) await pindah(...s.objek[0]);
  else if (s.t === 'perbaiki' && s.objek[0]) { await pindah(s.objek[0][0] + 1.5, s.objek[0][1] + 1.5); await p.maju(.3); await p.evaluate(() => __G.ui.kirim('perbaiki ini')); await p.waitForTimeout(jaring ? 3200 : 1500); }
  else if (s.t === 'perintah' && macet % 8 === 0) { await p.evaluate(t => __G.ui.kirim(t), s.contoh[0]); await p.waitForTimeout(jaring ? 5500 : 2800); }
  else if (s.t === 'naik') { await p.evaluate(() => __G.ui.kirim('panggil mobil')); await p.waitForTimeout(jaring ? 2500 : 300); await p.maju(1); await p.evaluate(() => { const k = __G.kendaraan.pos; __G.pl.pos.set(k.x + 1.6, .2, k.z); }); await p.keyboard.press('f'); }
  await p.maju(s.t === 'luncur' ? 3 : .5); if (FOTO && s.t === 'luncur') await p.foto('luncur' + fotoI++); await p.waitForTimeout(70);
}
const a = await st(); log.push(`Selesai ${a.selesai} misi, target ${AKHIR}`); await p.maju(2); if (FOTO) await p.foto('tamat');
await p.evaluate(() => dispatchEvent(new Event('pagehide'))); const xp = await p.evaluate(() => __G.S.xp); await p.reload(); await p.waitForFunction(() => window.__G?.langkah); const sapaan = await p.textContent('#mulai h2'), x2 = await p.evaluate(() => __G.S.xp);
console.log(log.join('\n')); console.log('Muat ulang:', sapaan, xp === x2 ? 'poin utuh' : `POIN HILANG ${xp} -> ${x2}`); console.log('Galat:', p.galat.length ? p.galat.slice(0, 6) : 'tidak ada'); await p.tutup(); process.exit(a.selesai === AKHIR && xp === x2 && !p.galat.length ? 0 : 1);
