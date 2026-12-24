// Keadaan sulit, dengan JEV tiruan
const { buka, a, masuk, keJelas3, ajar, log, balas3, kirim, cek, akhir } = require('./bantu');
(async () => {
  let jawab = (r) => kirim(r, balas3()), n = 0, badan = '';
  const { br, c, p, galat } = await buka({}, (r) => { if (r.request().method() === 'POST') { n++; badan = r.request().postData(); } return jawab(r); });
  await masuk(p, 'Budi'); cek('nama ditolak', await p.$('.galat')); await masuk(p, ' r 08'); cek('kode dirapikan', (await p.innerText('.peta')).includes('R08'));
  await keJelas3(p, ['botol2', 'mi', 'sendok', 'daun']);
  let u = await ajar(p, 'data ragam'); cek('potongan kata tidak dikirim', n === 0 && u.includes('kalimat utuh'));
  jawab = (r) => kirim(r, balas3({ sebab: ['data_terbatas', 1] })); u = await ajar(p, 'kamu salah karena "kantin" <b>saja</b>'); cek('ragu: minta diperjelas, bukan dianggap paham', await p.evaluate(() => S().paham[0] === 0.5) && (await p.innerText('.paham')).includes('belum yakin'), u);
  cek('kode tidak terkirim ke JEV', !badan.includes('R08') && JSON.parse(badan).state.includes('<b>saja</b>')); cek('HTML siswa tidak dijalankan', !(await p.$('.kerja b')));
  jawab = (r) => kirim(r, balas3({ miskonsepsi: 'seperti_manusia' })); u = await ajar(p, 'kamu malas dan sedih sekali'); cek('miskonsepsi ditanggapi', u.includes('tidak punya perasaan')); cek('boleh lanjut setelah 3 percobaan', await p.$('[data-aksi=uji]'));
  jawab = (r) => kirim(r, balas3({ miskonsepsi: ['seperti_manusia', 1] })); u = await ajar(p, 'mungkin kamu bingung saja'); cek('miskonsepsi ragu tidak dituduhkan', !u.includes('perasaan'), u);
  let k = 0; n = 0; jawab = (r) => k++ ? kirim(r, balas3({ sebab: 'data_terbatas' })) : kirim(r, {}, 502); await ajar(p, 'contohmu hanya dari kantin'); cek('502 diulang sekali', n === 2 && await p.evaluate(() => S().paham[0] === 1));
  n = 0; jawab = (r) => kirim(r, { ok: false, error: 'uji' }); u = await ajar(p, 'kalimat yang gagal dinilai'); cek('ok=false menjadi pilihan cadangan', (await p.$$('fieldset .opsi')).length === 4 && u.includes('putus'));
  await a(p, 'pilih', 0); await a(p, 'ajarkan'); cek('cadangan melengkapi', await p.evaluate(() => S().paham.every((v) => v === 1)));
  await a(p, 'sambung'); cek('tulisan siswa tidak hilang', await p.inputValue('#jelas') === 'kalimat yang gagal dinilai'); jawab = (r) => kirim(r, {}, 429); n = 0; await ajar(p, 'kalimat saat kelas ramai'); await a(p, 'sambung'); await ajar(p, 'kalimat saat kelas ramai'); cek('429 menahan panggilan berikutnya', n === 1, n);
  await p.reload(); await masuk(p, 'R08'); await a(p, 'buka', 3); cek('lanjut setelah muat ulang', await p.inputValue('#jelas') === 'kalimat saat kelas ramai');
  await p.evaluate(() => { jedaSampai = 0; }); let lepas; jawab = async (r) => { await new Promise((z) => { lepas = z; }); return kirim(r, balas3({ tindakan: 'ubah_data' })); };
  const sebelum = (await log(p)).length; await p.fill('#jelas', 'tambahkan contoh dari taman ya'); await a(p, 'ajarkan'); await p.waitForTimeout(200); await a(p, 'peta'); await a(p, 'keluar'); await masuk(p, 'R09'); lepas(); await p.waitForTimeout(400);
  const l = await log(p), t = l.filter((x) => x.jenis === 'penjelasan').pop(); cek('jawaban terlambat masuk ke peserta yang benar', t.kode === 'R08' && t.teks.startsWith('tambahkan') && l.length > sebelum); cek('peserta baru kosong', await p.evaluate(() => P.kode === 'R09' && !Object.keys(P.bab).length));
  await p.evaluate(() => localStorage.setItem('ajariRobo.v1.p.R10', '{rusak')); await a(p, 'keluar'); await masuk(p, 'R10'); cek('data rusak tidak menghentikan aplikasi', await p.$('.rak') && await p.evaluate(() => Object.keys(localStorage).some((x) => x.startsWith('ajariRobo.rusak.'))));
  cek('CSV aman dari rumus', await p.evaluate(() => selCsv('=1+1') === "'=1+1" && selCsv('a,"b"') === '"a,""b"""' && selCsv(-1) === '-1'));
  await a(p, 'keluar'); await masuk(p, 'PENELITI'); await a(p, 'hapus'); cek('hapus minta konfirmasi', (await p.innerText('[role=alert]')).includes('belum diunduh')); await a(p, 'batalHapus'); cek('batal tidak menghapus', (await log(p)).length > 0); await a(p, 'hapus'); await a(p, 'hapusYakin'); cek('data terhapus', (await log(p)).length === 0);
  await p.evaluate(() => { Storage.prototype.setItem = () => { throw new Error('penuh'); }; }); await a(p, 'keluar'); await masuk(p, 'R11'); cek('penyimpanan penuh diberitahukan', await p.$('.peringatan'));
  cek('tanpa galat halaman', !galat.length, galat); await br.close(); akhir();
})().catch((e) => { console.error(e); process.exit(1); });
