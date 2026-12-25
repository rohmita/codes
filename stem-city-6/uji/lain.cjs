// node uji/lain.cjs <makhluk|molekul|perintah|simpan|sandi|putus>: uji di luar jalur misi
const { buka, S0 } = require('./alat.cjs'), nama = process.argv[2]; let gagal = 0; const cek = (ok, t) => { console.log((ok ? '  ok    ' : '  GAGAL ') + t); if (!ok) gagal++; };
const bebas = (x = {}) => S0({ misi: 8, tamat: true, tempat: 'kebun', ...x }), mulai = async p => { await p.click('.go'); await p.waitForFunction(() => SC6.aktif && !SC6.transisi && SC6.main); };
const bilang = (p, k) => p.evaluate(async k => { const G = SC6; G.S.gula = 100; G.dialog = null; const c = document.querySelector('#cakap'); c.hidden = true; document.querySelector('#zI').value = k; document.querySelector('#zb').requestSubmit(); const t = Date.now(); do await new Promise(r => setTimeout(r, 40)); while ((G.sibuk || c.hidden && !G.transisi) && Date.now() - t < 9000); return G.transisi ? '(pindah tempat)' : c.hidden ? '' : c.querySelector('p').textContent; }, k);
const UJI = {
  async makhluk() {
    const { b, p } = await buka({ simpan: bebas() }); await mulai(p);
    for (const w of ['makro', 'tetes', 'tanah', 'daun', 'molekul']) {
      if (w !== 'makro') { await p.evaluate(w => { SC6.jeda = false; SC6.dialog = null; SC6.pergi(w); }, w); await p.waitForFunction(w => SC6.aktif.id === w && !SC6.transisi, w); }
      const g = await p.evaluate(w => { const G = SC6, x = []; G.jeda = true; for (const id in G.mk) { const m = G.mk[id]; if (m.w !== w) continue; G.dialog = null; document.querySelector('#cakap').hidden = true; G.taruh(m.g.position.clone().add({ x: 0, y: 0, z: 3 })); for (let i = 0; i < 6; i++) G.tik(.033); let q = G.pilihan(); if (q && /Kenali/.test(q.t)) q.fn(); if (!G.S.makhluk.includes(id)) x.push(id + ' (' + (q?.t || 'tanpa pilihan') + ')'); } return x; }, w); cek(!g.length, `makhluk di ${w} ${g.join(', ')}`);
    }
    cek(await p.evaluate(() => SC6.S.makhluk.length) === 24, '24 makhluk tercatat'); return { b, p };
  },
  async molekul() {
    const { b, p } = await buka({ simpan: bebas({ tempat: 'molekul' }) }); await mulai(p);
    // urutan: pusat, lalu [unsur, nomor atom tempat menempel]
    const R = { H2: ['H', ['H', 0]], O2: ['O', ['O', 0]], N2: ['N', ['N', 0]], H2O: ['O', ['H', 0], ['H', 0]], CO2: ['C', ['O', 0], ['O', 0]], NH3: ['N', ['H', 0], ['H', 0], ['H', 0]], CH4: ['C', ['H', 0], ['H', 0], ['H', 0], ['H', 0]], C2H4: ['C', ['H', 0], ['H', 0], ['C', 0], ['H', 3], ['H', 3]] };
    for (const f in R) {
      let r = ''; for (let c = 0; c < 14; c++) { r = await p.evaluate(([f, R]) => { const G = SC6, w = G.aktif; G.jeda = true; G.dialog = null; const cari = e => w.atom.filter(x => x.e === e && !x.nb.length && !x.tetap), perlu = {}; [R[0], ...R.slice(1).map(x => x[0])].forEach(e => perlu[e] = (perlu[e] || 0) + 1); for (const e in perlu) if (cari(e).length < perlu[e]) return 'menunggu ' + e; if (w.pegang) return 'masih memegang'; const a = cari(R[0])[0], v = a.p.clone(); v.z += 4; v.y -= 1; G.taruh(v, 0); let q; for (let i = 0; i < 5; i++) { a.p.copy(v).add({ x: 0, y: 1, z: -4 }); a.v.set(0, 0, 0); q = G.pilihan(); } q.fn(); if (w.pegang?.e !== R[0]) return 'terpegang ' + w.pegang?.e; const l = [w.pegang];
        for (const [e, k] of R.slice(1)) { const x = cari(e).find(x => !l.includes(x)), t = l[k], n = t.nb.length, m = l.length; l.push(x); for (let i = 0; i < 60 && !x.nb.length; i++) { x.p.copy(t.p).add({ x: n % 2 ? -1.6 : 1.6, y: n > 1 ? 1.2 : -.6, z: n === 3 ? 1 : 0 }); x.v.set(0, 0, 0); G.tik(.016); } if (!x.nb.length) return 'tidak terikat ke-' + m; } return G.S.molekul.includes(f) ? 'jadi' : 'rumus ' + w.rumus(w.kelompok(l[0])); }, [f, R[f]]); if (!/^menunggu/.test(r)) break; await p.evaluate(() => { SC6.jeda = false; }); await p.waitForTimeout(700); }
      cek(r === 'jadi', `${f}: ${r}`);
    } return { b, p };
  },
  async perintah() {
    const { b, p } = await buka({ simpan: bebas() }); await mulai(p); await p.evaluate(() => { SC6.jeda = true; });
    const K = { 'antar ke misi': /tempat khusus|Sampai/, 'jadikan malam': /Malam/, 'nyalakan senter': /Senter/, 'turunkan hujan': /Hujan/, 'buatkan roket': /Roket jadi/, 'perbesar roketnya': /Roket kubesarkan/, 'kecilkan roketnya': /Roket kukecilkan/, 'panggil kumbang': /Kumbang robot datang/, 'jadikan bajuku merah': /merah/, 'warnai langit ungu': /ungu/, 'perbaiki mesin': /baut|perbaik/i, 'kenapa daun hijau?': /Klorofil/, 'berapa 12 x 8 + 4': /= 100/, 'kenapa langit biru': /menghamburkan/, 'bagaimana roket terbang': /mendorong/, 'apa misiku': /makhluk/, 'asdf qwer': /belum/, 'beri teka-teki': /Tingkat/, 'jadikan aku sekecil sel': /Sel/, 'bawa aku ke dapur': /pindah/ };
    for (const k in K) { const r = await bilang(p, k); cek(K[k].test(r), `${k} → ${r.slice(0, 70)}`); } return { b, p };
  },
  async simpan() {
    const { b, p } = await buka(); await p.click('text=Dina'); await p.click('.go'); await p.waitForTimeout(300); await p.evaluate(() => { const S = SC6.S; Object.assign(S, { mulai: true, misi: 3, langkah: 1, tempat: 'kebun' }); S.makhluk.push('kapang'); S.bintang[0] = 3; }); await p.evaluate(() => dispatchEvent(new Event('pagehide'))); await p.waitForTimeout(300); await p.reload(); await p.waitForFunction(() => window.SC6?.siap);
    const s = await p.evaluate(() => [SC6.S.tokoh, SC6.S.misi, SC6.S.langkah, SC6.S.makhluk.length, SC6.S.bintang[0], document.querySelector('.go').textContent]); cek(s.slice(0, 5).join() === 'dina,3,1,1,3' && /Lanjutkan/.test(s[5]), 'kemajuan bertahan setelah dimuat ulang: ' + s.join(', '));
    await p.evaluate(() => { SC6.jeda = true; localStorage.setItem('stemcity6-microworld', '{rusak'); }); const q = await b.newContext(); await q.addInitScript(() => localStorage.setItem('stemcity6-microworld', '{rusak')); const p2 = await q.newPage(); const er = []; p2.on('pageerror', e => er.push(String(e))); await p2.goto(p.url()); await p2.waitForFunction(() => window.SC6?.siap); cek(!er.length && await p2.evaluate(() => SC6.S.misi === 0), 'simpanan rusak: game tetap terbuka dari awal ' + er); return { b, p };
  },
  async sandi() { const { b, p } = await buka(); await p.click('text=AI JEV'); await p.fill('.mode input', 'SALAH1'); await p.click('.mode form button'); cek(/belum cocok/.test(await p.textContent('.mode .sal')) && !(await p.evaluate(() => SC6.S.ai)), 'kode salah ditolak'); if (process.env.KODE_JEV) { await p.fill('.mode input', process.env.KODE_JEV); await p.click('.mode form button'); cek(await p.evaluate(() => SC6.S.ai), 'kode benar diterima'); } else console.log('  lewat kode benar (isi KODE_JEV untuk mengujinya)'); return { b, p }; },
  async putus() { // AI menyala tetapi servernya bermasalah: permainan harus tetap jalan memakai kata kunci
    const { b, p } = await buka({ simpan: bebas({ ai: true }) }); let i = 0; await p.route('**/jev.php*', r => [() => r.abort(), () => r.fulfill({ status: 200, contentType: 'application/json', body: '{"ok":false,"error":"uji"}' }), () => r.fulfill({ status: 200, contentType: 'text/html', body: '<html>' }), () => r.fulfill({ status: 500, body: '' })][i++ % 4]()); await mulai(p);
    for (const [k, r] of [['jadikan malam', /Malam/], ['kenapa daun hijau?', /Klorofil/], ['buatkan roket', /Roket jadi/], ['berapa 2 + 2', /= 4/]]) { const h = await bilang(p, k); cek(r.test(h), `${k} → ${h.slice(0, 60)}`); } p.net.length = 0; p.err = p.err.filter(e => !/Failed to load resource/.test(e)); return { b, p };
  }
};
(async () => { const { b, p } = await UJI[nama](); cek(!p.err.length, 'tanpa galat halaman ' + p.err.slice(0, 2).join(' | ')); cek(!(await p.evaluate(() => SC6.galat)), 'tanpa galat putaran utama'); cek(!p.net.length, 'tanpa permintaan jaringan ' + p.net.slice(0, 2)); await b.close(); process.exit(gagal ? 1 : 0); })().catch(e => { console.error(e); process.exit(1); });
