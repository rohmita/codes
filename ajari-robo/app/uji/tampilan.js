// Tangkapan layar tiap langkah + cek tidak ada yang meluber ke samping
const { buka, a, masuk, cek, akhir } = require('./bantu'), O = process.argv[2];
(async () => {
  for (const [n, w, h] of [['laptop', 1280, 720], ['ponsel', 390, 844], ['kecil', 320, 640], ['tablet', 820, 1100]]) {
    const { br, p, galat } = await buka({ viewport: { width: w, height: h } }, (r) => r.abort());
    const foto = async (x) => { const l = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth); cek(`${n} ${x} tidak meluber`, l <= 0, l); if (n !== 'kecil') await p.screenshot({ path: `${O}/${n}-${x}.png` }); };
    await foto('masuk'); await masuk(p, 'R07'); await foto('peta');
    for (const [b, ls] of [[3, ['tebak', 'hasil', 'latih', 'jelas', 'uji', 'perbaiki']], [5, ['tebak', 'tulis', 'periksa', 'jelas', 'perbaiki']]]) for (const l of ls) {
      await p.evaluate(([b, l]) => { N = b; P.bab[b] = babBaru(b); Object.assign(S(), b === 3 ? { tebakan: 5, tambah: l === 'latih' ? ['daun'] : ['daun', 'ranting', 'rumput', 'kaleng'], akhir: 'Kamu cuma belajar dari kantin.', paham: [1, 0.5, 0] } : { simpanan: l === 'tulis' ? ['kantin menjual buku cerita'] : ['kantin menjual buku cerita', 'koperasi sekolah tutup pukul dua siang'], kata: l === 'tulis' ? ['koperasi', 'sekolah'] : [], cek: [false, null, null], label: l === 'perbaiki' ? 'Cek dulu ke mading' : '' }); S().layar = l; layar = 'bab'; putus = b === 5 && l === 'jelas'; gambar(true); }, [b, l]); await foto(`${b}-${l}`);
    }
    cek(n + ' tanpa galat', !galat.length, galat); await br.close();
  }
  akhir();
})().catch((e) => { console.error(e); process.exit(1); });
