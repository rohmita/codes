// Tangkapan layar tiap langkah + cek tidak ada yang meluber ke samping
const { buka, a, masuk, cek, akhir } = require('./bantu'), O = process.argv[2];
(async () => {
  for (const [n, w, h] of [['laptop', 1280, 720], ['ponsel', 390, 844], ['kecil', 320, 640], ['tablet', 820, 1100]]) {
    const { br, p, galat } = await buka({ viewport: { width: w, height: h } }, (r) => r.abort());
    const foto = async (x) => { const l = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth); cek(`${n} ${x} tidak meluber`, l <= 0, l); if (n !== 'kecil') await p.screenshot({ path: `${O}/${n}-${x}.png` }); };
    await foto('masuk'); await masuk(p, 'R07'); await foto('peta');
    for (const [b, ls] of [[3, ['ajar', 'tebak', 'hasil', 'latih', 'jelas', 'uji', 'perbaiki']], [5, ['ajar', 'tanya', 'tanya2', 'periksa', 'jelas', 'perbaiki']]]) for (const l of ls) {
      await p.evaluate(([b, l]) => { N = b; P.bab[b] = babBaru(b); Object.assign(S(), b === 3 ? { beri: l === 'ajar' ? ['pisang', 'botol'] : KANTIN, tebakan: 5, tambah: ['ajar', 'tebak', 'hasil'].includes(l) ? [] : l === 'latih' ? ['daun'] : ['daun', 'ranting', 'rumput', 'kaleng'], akhir: 'Kamu cuma belajar dari kantin.', paham: [1, 0.5, 0] } : { beri: l === 'ajar' ? ['0', '1'] : ['0', '1', '2', '3', '4', '5'], tebakan: l === 'tanya' ? null : 0, jawab: l === 'tanya2' ? ['tujuh', 'dua'] : l === 'ajar' ? [] : ['tujuh', 'delapan', 'dua'], cek: [false, null, null], label: l === 'perbaiki' ? 'Cek dulu ke mading' : '' }); if (l === 'tanya2') l = 'tanya'; S().layar = l; layar = 'bab'; putus = b === 5 && l === 'jelas'; gambar(true); }, [b, l]); await foto(`${b}-${l}`);
    }
    cek(n + ' tanpa galat', !galat.length, galat); await br.close();
  }
  akhir();
})().catch((e) => { console.error(e); process.exit(1); });
