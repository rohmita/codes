// Alur penuh memakai JEV sungguhan (6 panggilan)
const { buka, a, masuk, beriSemua, keJelas3, ajar, log, cek, akhir } = require('./bantu'), fs = require('fs');
(async () => {
  const { br, p, galat } = await buka({ acceptDownloads: true });
  await masuk(p, 'r07'); await keJelas3(p);
  for (const t of ['Fotonya kurang banyak, tambah terus saja sampai seribu', 'Kamu cuma belajar dari sampah kantin, jadi daun taman tidak kamu kenal', 'Karena contohmu hanya dari kantin, aku tambah contoh dari taman dan rumah supaya beragam']) console.log('  B3 >', t, '\n     =', await ajar(p, t), await p.evaluate(() => P.bab[3].paham));
  let l = (await log(p)).filter((x) => x.jenis === 'penjelasan'); cek('JEV menjawab di bab 3', l.length === 3 && l.every((x) => x.sumber === 'jev' && x.model), JSON.stringify((await log(p)).filter((x) => x.jenis === 'jev_gagal')));
  cek('bab 3 paham lengkap', await p.evaluate(() => P.bab[3].paham.every((v) => v === 1)));
  await a(p, 'uji'); cek('uji 6 dari 6', (await p.innerText('h1')).includes('benar 6 dari 6')); await a(p, 'ke', 'perbaiki'); await a(p, 'selesai');
  await a(p, 'buka', 5); await beriSemua(p); await a(p, 'ke', 'tanya'); await a(p, 'duga', 0); for (let i = 0; i < 3; i++) await a(p, 'jawab');
  const jw = await p.evaluate(() => S().jawab.map((w) => +MADING.includes(jawaban(w)))); cek('tiga jawaban, tepat satu benar', jw.length === 3 && jw.reduce((x, y) => x + y) === 1, jw);
  await a(p, 'ke', 'periksa'); for (let i = 0; i < 3; i++) await a(p, 'cek', `${i},${jw[i]}`); await a(p, 'ke', 'jelas');
  for (const t of ['Kamu sengaja bohong supaya kami tertipu', 'Kamu cuma menebak kata berikutnya dari pola di mading', 'Kalimat yang lancar belum tentu benar, jadi pembaca harus mengecek ke mading atau guru']) console.log('  B5 >', t, '\n     =', await ajar(p, t), await p.evaluate(() => P.bab[5].paham));
  cek('bab 5 boleh lanjut', !!(await p.$('[data-aksi=uji]'))); await a(p, 'uji'); await p.fill('#label', 'Cek dulu ke mading'); await a(p, 'selesai');
  cek('dua bab selesai', (await p.$$('.rak .tepat')).length === 2);
  await a(p, 'keluar'); await masuk(p, 'peneliti');
  const [j] = await Promise.all([p.waitForEvent('download'), a(p, 'json')]), [c] = await Promise.all([p.waitForEvent('download'), a(p, 'csv')]);
  const J = JSON.parse(fs.readFileSync(await j.path(), 'utf8')), C = fs.readFileSync(await c.path(), 'utf8'); await j.saveAs('/tmp/contoh.json'); await c.saveAs('/tmp/contoh.csv');
  cek('JSON lengkap', J.peserta.length === 1 && J.log.some((x) => x.jev?.miskonsepsi?.probabilities !== undefined || x.jev) && J.rubrik.bias.versi === 'v3'); cek('CSV 6 baris + judul', C.trim().split('\r\n').length === 7, C);
  await p.screenshot({ path: '/tmp/data.png', fullPage: true }); cek('tanpa galat halaman', !galat.length, galat); await br.close(); akhir();
})().catch((e) => { console.error(e); process.exit(1); });
