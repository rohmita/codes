// Pemain otomatis: memainkan game di Chromium lewat papan ketik dan tombol yang sama dengan pemain.
// Pakai: npm test            semua skenario, dijalankan bersamaan
//        npm test misi-1-4   satu skenario saja
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const { chromium } = createRequire(import.meta.url)('playwright');
const di = dirname(fileURLToPath(import.meta.url)), url = 'file://' + resolve(di, '../index.html') + '#uji', KUNCI = 'stemcity3-ocean', luar = resolve(di, 'keluaran'); mkdirSync(luar, { recursive: true });
const tunggu = ms => new Promise(r => setTimeout(r, ms));
const pastikan = (b, t) => { if (!b) throw new Error(t); };

const LANGKAH = {
  geser: (p, id, v) => p.evaluate(([i, v]) => { const e = document.querySelector('#jIsi ' + i); e.value = v; e.dispatchEvent(new Event('input', { bubbles: true })); }, [id, v]),
  tombol: (p, t) => p.locator('#jendela button', { hasText: t }).first().click({ timeout: 4000 }),
};
const { geser, tombol } = LANGKAH;
const SOLUSI = {
  async apung(p) { await geser(p, '#w', 3); await tombol(p, 'Pakai pemberat'); pastikan(!await p.evaluate(() => __ocean.ui.uji.beres), 'jawaban salah diterima'); await geser(p, '#w', 6); await tombol(p, 'Pakai pemberat'); },
  async warna(p) { for (const w of ['Merah', 'Jingga', 'Kuning', 'Hijau', 'Biru']) await tombol(p, w); },
  async mesin(p) { const k = p.locator('#jIsi .petak'); for (let i = 0; i < 8; i++) { const ubur = await k.nth(i).locator('animateTransform').count(); for (let n = 0; n < 3; n++) { if ((await k.nth(i).innerText()).trim() === (ubur ? 'Ubur-ubur' : 'Plastik')) break; await k.nth(i).click(); } } await tombol(p, 'Latih Zetta'); await tombol(p, 'Berdenyut'); },
  async karang(p) { await geser(p, '#s', 27); await geser(p, '#c', 60); await geser(p, '#p', 8.2); await tombol(p, 'Uji keadaan'); },
  async tekanan(p) { await tombol(p, /^4 atm$/); await geser(p, '#b', 5); await tombol(p, 'Uji turun'); },
  async udara(p) { await geser(p, '#n', 6); await tombol(p, 'Nyalakan'); },
  async pipa(p) { const S = [[6, 10, 6, 10, 10], [10, 10, 13, 5, 3], [3, 6, 5, 9, 5], [5, 6, 3, 10, 10]]; for (let r = 0; r < 4; r++) for (let c = 0; c < 5; c++) for (let n = 0; n < 4; n++) { const m = await p.evaluate(([r, c]) => { const g = document.querySelector(`#jIsi [data-i="${r},${c}"]`), d = g.querySelector('path').getAttribute('d'), [, x, y] = d.match(/^M([\d.]+) ([\d.]+)/).map(Number); return [...d.matchAll(/([VH])([\d.]+)/g)].reduce((m, [, k, v]) => m | (k === 'V' ? (+v < y ? 1 : 4) : (+v > x ? 2 : 8)), 0); }, [r, c]); if (m === S[r][c] || await p.evaluate(() => __ocean.ui.uji.beres)) break; await p.evaluate(([r, c]) => document.querySelector(`#jIsi [data-i="${r},${c}"]`).dispatchEvent(new MouseEvent('click', { bubbles: true })), [r, c]); } },
  async gigi(p) { await geser(p, '#g', 30); await tombol(p, 'Putar motor'); },
  async sonar(p) { await geser(p, '#j', 300); await tombol(p, 'Kirim ping'); },
  async titik(p) { for (const k of ['ArrowRight', 'ArrowRight', 'ArrowRight', 'ArrowDown']) await p.keyboard.press(k); await tombol(p, 'Sumbernya di sini'); },
  async redam(p) { await geser(p, '#f', 3); await geser(p, '#a', 8); await geser(p, '#s', 240); await tombol(p, 'Pancarkan'); },
  async lagu(p) { await tunggu(4700); for (const n of [1, 3, 4, 5, 4, 3, 1]) { await p.keyboard.press(String(n)); await tunggu(60); } },
  async jelas(p) { const t = p.locator('#jIsi textarea'); if (await t.count()) { await t.fill('karena airnya kepanasan jadi karangnya stres terus ngusir alga kecil yang kasih warna sama makanan'); await tombol(p, 'Kirim penjelasan'); } else await tombol(p, 'mengusir alga yang'); },
};

async function buka(b, simpanan, opsi = {}) {
  const c = await b.newContext({ viewport: { width: 1000, height: 600 }, ...opsi }), p = await c.newPage(); p.galat = []; p.minta = [];
  p.on('pageerror', e => p.galat.push(e.stack.slice(0, 500))); p.on('console', m => { if (m.type() === 'error') p.galat.push(m.text().slice(0, 500)); }); p.on('request', r => { if (/^https?:/.test(r.url())) p.minta.push(r.url()); });
  await p.goto(url); if (simpanan) { await p.waitForFunction(() => window.__ocean); await p.evaluate(([k, d]) => localStorage.setItem(k, JSON.stringify(d)), [KUNCI, simpanan]); await p.reload(); } await p.waitForFunction(() => window.__ocean && !document.getElementById('muat'), null, { timeout: 30000 });
  await p.evaluate(() => {
    const G = window.__ocean; G.beku = G.tanpaGambar = true;
    // Menyetir dengan tombol W, arah kamera, dan pandangan, seperti pemain. Waktu game dipercepat, bukan dilompati.
    G.kemudi = (r = 2, detik = 90, sasaran) => { const L = .05; let macet = 0, belok = 0, d0 = 1e9; for (let t = 0; t < detik; t += L) { const o = sasaran || G.misi.tujuan(), P = G.kend ? G.kend.g.position : G.p.p; if (!o || G.sinema || G.sibuk()) break; const x = o.x - P.x, y = o.y - P.y - (G.kend || o.kaki ? 0 : .6), z = o.z - P.z, h = Math.hypot(x, z), d = Math.hypot(h, y); if (d < r) { G.lepasTombol(); return { ok: true, t }; } if (d > d0 - .02) macet += L; else { macet = Math.max(0, macet - L); d0 = d; } if (macet > 1.2) { belok = 1.6; macet = 0; d0 = 1e9; } belok -= L; G.kamYaw = Math.atan2(x, z) + (belok > 0 ? 1.25 : 0); const air = G.kend || G.p.mode === 'renang'; G.setPitch(air ? Math.max(-1, Math.min(1.2, Math.atan2(-y, h) + .2)) : .2); G.masuk.KeyW = h > .8 || Math.abs(y) < 1; G.masuk.ShiftLeft = h > 6; G.masuk.KeyC = air && (y < -1.2); G.masuk.Space = air ? y > 1.2 : belok > 0; if (G.udara < 12) G.udara = 100; G.maju(L); } G.lepasTombol(); const P = G.p.p; return { ok: false, di: [P.x, P.y, P.z].map(Math.round), ke: (o => o && [o.x, o.y, o.z].map(Math.round))(G.misi.tujuan()), langkah: G.misi.kini()?.teks }; };
  });
  return p;
}
const mulai = async (p, ai) => { await p.click('[data-t=raka]'); await p.click(`[data-m="${ai ? 1 : 0}"]`); await p.click('#lewati button'); await p.evaluate(() => __ocean.maju(.3)); };
const maju = (p, d) => p.evaluate(d => __ocean.maju(d), d);
const keadaan = p => p.evaluate(() => { const G = __ocean, k = G.misi.kini(); return { misi: G.misi.a.n, i: G.misi.a.i, jalan: G.misi.a.jalan, j: k?.j, teks: k?.teks, sinema: !!G.sinema, dialog: !document.getElementById('dialog').hidden, modal: !!G.ui.modal, simpan: G.s.misi }; });
const pakai = async (p, id, param) => { await p.evaluate(() => { __ocean.s.energi = 100; __ocean.ui.tutupGelembung(); }); await p.evaluate(([i, q]) => __ocean.otak.jalan(i, q), [id, param || {}]); };

/** Mainkan sampai misi `sampai` selesai. Mengembalikan daftar catatan. */
async function mainkan(p, sampai, catat = () => {}) {
  let sama = 0, lalu = '', t0 = Date.now(); const naik = async j => { if (await p.evaluate(j => __ocean.kend?.jenis === j, j)) return; await pakai(p, 'kendaraan', { kendaraan: j }); await maju(p, .3); const q = await p.evaluate(() => { const K = __ocean.kendBaru.g.position; return __ocean.kemudi(4.5, 60, { x: K.x, y: K.y, z: K.z }); }); await p.keyboard.press('f'); pastikan(await p.evaluate(j => __ocean.kend?.jenis === j, j), 'gagal naik ' + j + ' ' + JSON.stringify([q, await p.evaluate(() => ({ s: __ocean.sibuk(), p: __ocean.p.p, k: __ocean.kendBaru.g.position, r: __ocean.kendBaru.rusak, d: document.activeElement.tagName + document.activeElement.id, m: !!__ocean.main }))])); };
  const turun = async () => { if (await p.evaluate(() => !!__ocean.kend)) await p.keyboard.press('f'); };
  for (;;) {
    const k = await keadaan(p); if (k.simpan > sampai && !k.sinema) return; const kunci = `${k.misi}.${k.i}`; if (kunci === lalu) sama++; else { catat(`${kunci} ${k.j || '-'} (${((Date.now() - t0) / 1000).toFixed(1)}s)`); sama = 0; lalu = kunci; } pastikan(sama < 25, `macet di langkah ${kunci}: ${JSON.stringify(k)} ${JSON.stringify(await p.evaluate(() => ({ p: __ocean.p.p, t: (o => o && [o.x, o.y, o.z].map(Math.round))(__ocean.misi.tujuan()), kend: __ocean.kend?.jenis })))}`);
    if (k.sinema) { if (await p.locator('#lewati').isVisible()) await p.click('#lewati button'); await maju(p, .5); continue; }
    if (k.dialog) { await p.keyboard.press('e'); await maju(p, .1); continue; }
    if (k.modal) { const n = await p.evaluate(() => { const l = __ocean.misi.DAFTAR[__ocean.misi.a.n - 1].langkah[__ocean.misi.a.i]; return l.j === 'teka' ? l.nama : null; }); if (!n) { await p.keyboard.press('Escape'); continue; } await SOLUSI[n](p); await p.waitForFunction(() => __ocean.ui.uji.beres, null, { timeout: 15000 }).catch(() => { throw new Error('teka-teki ' + n + ' tidak selesai'); }); await tombol(p, 'Lanjut'); await maju(p, .2); continue; }
    if (!k.jalan) { await maju(p, 2); continue; }
    const jauh = await p.evaluate(() => { const o = __ocean.misi.tujuan(), P = __ocean.p.p; return o ? Math.hypot(o.x - P.x, o.y - P.y, o.z - P.z) : 0; }), kub = k.misi === 6;
    if (k.j === 'temui' || k.j === 'kumpul' || k.j === 'tahan' || k.j === 'pergi') {
      const pantai = k.misi === 3 && k.i === 0; const sm = await p.evaluate(() => !!__ocean.misi.DAFTAR[__ocean.misi.a.n - 1].langkah[__ocean.misi.a.i].samar); if (jauh > 60 && !kub && !(await p.evaluate(() => !!__ocean.kend))) { const j = await p.evaluate(() => !!__ocean.s.pari); await naik(j && !pantai ? 'pari' : pantai ? 'jetski' : 'skuter'); }
      if (sm) { const n = await p.evaluate(() => { const G = __ocean, t = G.misi.a; return t.hitung; }); const T = [[-158, 88], [-206, 84], [-170, 38]][(n + sama) % 3]; await p.evaluate(([x, z]) => __ocean.kemudi(26, 60, { x, y: -24, z }), T); await maju(p, 1.5); await p.keyboard.press('r'); await maju(p, .2); const q = await p.evaluate(() => { const G = __ocean; let b = null; G.scene.traverse(o => { if (o.material?.transparent && o.material.emissive && o.material.opacity > .5 && !o.isInstancedMesh && o.material.emissive.r > .3) b = o.position; }); return b && { x: b.x, y: b.y, z: b.z }; }); const h = q && await p.evaluate(q => __ocean.kemudi(2.2, 40, q), q); catat(`kotak ${n} ${JSON.stringify([q, h])}`); await maju(p, .3); continue; }
      const r = k.j === 'temui' ? 3 : k.j === 'tahan' ? 2.2 : k.j === 'pergi' ? 8 : 1.6; if (await p.evaluate(() => !!__ocean.kend) && (k.j === 'temui' || k.j === 'tahan')) { await p.evaluate(r => __ocean.kemudi(r, 120), k.j === 'temui' && pantai ? 12 : 9); await turun(); }
      if ((k.misi === 1 && k.i === 5 || k.misi === 5 && k.i === 0) && await p.evaluate(() => __ocean.p.p.y < 1.5)) { await p.evaluate(() => __ocean.kemudi(3, 90, { x: -29, y: -.6, z: 0 })); await maju(p, .4); await p.keyboard.press('e'); await maju(p, .3); }
      if (k.misi === 5 && k.i === 0) for (const [x, z] of [[-14, -5.8], [12, -5.8]]) await p.evaluate(([x, z]) => __ocean.kemudi(1.6, 30, { x, y: 2.6, z, kaki: 1 }), [x, z]);
      await p.evaluate(r => __ocean.kemudi(r, 100), r); await maju(p, .3); if (k.j === 'temui') await p.keyboard.press('e'); if (k.j === 'tahan') { await p.keyboard.down('e'); await maju(p, 3); await p.keyboard.up('e'); } await maju(p, .3); continue; }
    if (k.j === 'cek') { if (k.misi === 1 && k.i === 1) await p.evaluate(() => { __ocean.kemudi(1.2, 30); __ocean.maju(.6); }); else if (k.misi === 1) { await p.evaluate(() => { __ocean.masuk.KeyC = true; __ocean.maju(2); __ocean.lepasTombol(); }); } else { await p.evaluate(() => __ocean.kemudi(4.5, 60)); await p.keyboard.press('f'); await maju(p, .3); } continue; }
    if (k.j === 'cincin') { await p.evaluate(() => __ocean.kemudi(3, 60)); await maju(p, .2); continue; }
    if (k.j === 'sampah') { if (jauh > 9) await p.evaluate(() => __ocean.kemudi(1.4, 60)); else await pakai(p, 'sampah'); await maju(p, .3); continue; }
    if (k.j === 'perintah') { const s = await p.evaluate(() => __ocean.misi.DAFTAR[__ocean.misi.a.n - 1].langkah[__ocean.misi.a.i].skill[0]); if (await p.evaluate(() => { const l = __ocean.misi.DAFTAR[__ocean.misi.a.n - 1].langkah[__ocean.misi.a.i]; return !!l.p; })) await p.evaluate(() => __ocean.kemudi(8, 90)); if (k.misi === 6) await p.evaluate(() => __ocean.kemudi(3, 40, { x: 70, y: -30, z: 78 })); await pakai(p, s, s === 'kendaraan' ? { kendaraan: k.misi === 6 ? 'kepiting' : 'skuter' } : {}); await maju(p, 4); continue; }
    if (k.j === 'teka') { await maju(p, 1); if (!(await p.evaluate(() => !!__ocean.ui.modal))) await maju(p, 5); continue; }
    await maju(p, 1.5);
  }
}
const simpanan = x => ({ v: 1, tokoh: 'dina', ai: false, misi: 1, langkah: 0, selam: 1, ...x });
const bersih = p => pastikan(!p.galat.length, 'galat: ' + p.galat.join('\n'));

const SKENARIO = {
  async 'misi-1-4'(b, c) { const p = await buka(b); await mulai(p, false); await mainkan(p, 4, c); bersih(p); pastikan(!p.minta.length, 'ada permintaan jaringan tanpa AI: ' + p.minta); await p.evaluate(() => __ocean.simpan()); await p.reload(); await p.waitForFunction(() => window.__ocean); pastikan((await p.locator('#lj').innerText()).includes('misi 5'), 'simpanan tidak dilanjutkan'); return 'dari awal sampai misi 4, lalu dimuat ulang'; },
  async 'misi-5-6'(b, c) { const p = await buka(b, simpanan({ misi: 5, nada: 4 })); await p.click('#lj'); await maju(p, .5); await mainkan(p, 6, c); bersih(p); return 'kapal selam, cincin, kubah, kepiting'; },
  async 'misi-7-8'(b, c) { const p = await buka(b, simpanan({ misi: 7, nada: 6, pari: 1, kepiting: 1 })); await p.click('#lj'); await maju(p, .5); await mainkan(p, 8, c); await maju(p, 3); pastikan(await p.locator('#jJudul').innerText() === 'Laut bernyanyi lagi', 'penutup tidak muncul'); bersih(p); return 'sonar, palung, dan penutup'; },
  async 'kemampuan'(b, c) { const p = await buka(b, simpanan({ misi: 9, nada: 7, pari: 1, kepiting: 1, perisai: 1, sunyi: 1, pos: [-60, -6, 20] })); await p.click('#lj'); await maju(p, .5); const id = await p.evaluate(() => Object.keys(__ocean.otak.K)); const P = { bangun: { benda: 'rumah', warna: 'biru', ukuran: 'besar', jumlah: 2 }, warna: { sasaran: 'laut', warna: 'ungu' }, kendaraan: { kendaraan: 'pari' }, antar: { tempat: 'pantai' }, hologram: { holo: 'atom' }, hewan: { hewan: 'lumba' } }; for (const i of id) { await p.evaluate(() => { const u = __ocean.ui; if (u.modal) u.tutup(); }); await pakai(p, i, P[i]); await maju(p, 1); const t = await p.locator('#bTeks').innerText().catch(() => ''); c(`${i}: ${t.slice(0, 90)}`); pastikan(!/undefined|NaN|\[object/.test(t), i + ' -> ' + t); } bersih(p); pastikan(!p.minta.length, 'ada permintaan jaringan'); return id.length + ' kemampuan dijalankan'; },
  async 'ponsel'(b) {
    const p = await buka(b, null, { viewport: { width: 780, height: 360 }, hasTouch: true, isMobile: true }); await p.tap('[data-t=dina]'); await p.tap('[data-m="0"]'); await p.tap('#lewati button'); await maju(p, .3); while ((await keadaan(p)).dialog) { await p.tap('#dPilih button'); await maju(p, .1); }
    pastikan(await p.locator('#tuas').isVisible(), 'tuas sentuh tidak tampil'); const r = await p.locator('#tuas').boundingBox(), a = await p.evaluate(() => __ocean.p.p.x); await p.mouse.move(r.x + r.width / 2, r.y + r.height / 2); await p.mouse.down(); await p.mouse.move(r.x + r.width / 2, r.y + 8, { steps: 3 }); await maju(p, 1); await p.mouse.up(); const c = await p.evaluate(() => __ocean.p.p.x); pastikan(Math.abs(c - a) > 1, `tuas tidak menggerakkan pemain (${a} ke ${c})`); await maju(p, .5); const d = await p.evaluate(() => __ocean.p.p.x); await maju(p, .5); pastikan(Math.abs(await p.evaluate(() => __ocean.p.p.x) - d) < .1, 'pemain terus berjalan setelah tuas dilepas');
    const kotak = async i => p.locator(i).boundingBox(); const T = ['#misi', '#peta', '#bJurnal', '#bAtur', '#tuas', '#tombol', '#bilah'], B = await Promise.all(T.map(kotak)); for (let i = 0; i < T.length; i++) for (let j = i + 1; j < T.length; j++) { const u = B[i], v = B[j]; pastikan(u.x + u.width <= v.x + 1 || v.x + v.width <= u.x + 1 || u.y + u.height <= v.y + 1 || v.y + v.height <= u.y + 1, `${T[i]} menimpa ${T[j]}`); }
    await p.tap('#wajah'); pastikan((await keadaan(p)).modal, 'menu Zetta tidak terbuka'); await p.tap('#jTutup'); bersih(p); return 'tuas, tombol, dan tata letak tidak bertumpuk';
  },
  async 'mulai-baru'(b) { const p = await buka(b, simpanan({ misi: 4 })); await p.click('#lj'); await maju(p, .5); await p.evaluate(() => { __ocean.s.set.musik = false; __ocean.otak.jalan('bangun', { benda: 'istana', warna: 'merah' }); __ocean.maju(1); __ocean.simpan(); }); const s = await p.evaluate(k => JSON.parse(localStorage.getItem(k)), KUNCI); pastikan(s.bangun.length === 1 && s.set.musik === false && s.pos.length === 3, 'simpanan tidak lengkap'); await p.reload(); await p.waitForFunction(() => window.__ocean); const z = await p.evaluate(() => [__ocean.s.bangun.length, __ocean.s.misi]); pastikan(z[0] === 1 && z[1] === 4, 'bangunan atau misi hilang setelah dimuat ulang: ' + z); const g = await b.newContext(), q = await g.newPage(), e = []; q.on('pageerror', x => e.push(x.message)); await g.addInitScript(() => Object.defineProperty(window, 'localStorage', { get() { throw new Error('diblokir'); } })); await q.goto(url); await q.waitForSelector('[data-t=raka]', { timeout: 20000 }); pastikan(!e.length, 'gagal saat localStorage diblokir: ' + e); bersih(p); return 'simpan, muat ulang, dan localStorage diblokir'; },
  // JEV ditiru supaya hasilnya tetap dan supaya keadaan gagal bisa diuji. Layanan aslinya tidak dipanggil di sini.
  async 'ai-tiruan'(b) {
    const p = await buka(b, simpanan({ ai: true, misi: 9, pos: [-60, -6, 20], jam: 12 })), kirim = []; let mode = 'yakin', arti = 'malam';
    await p.route('https://taraka.id/**', async r => { const q = r.request().postDataJSON(); kirim.push(q); if (mode === 'ramai') return r.fulfill({ status: 429, headers: { 'access-control-allow-origin': '*' }, json: { ok: false, error: 'batas' } }); if (mode === 'gagal') return r.fulfill({ status: 200, headers: { 'access-control-allow-origin': '*' }, json: { ok: false, error: 'mesin mati' } }); const h = {}; for (const [k, v] of Object.entries(q.questions)) { const ks = Object.keys(v.criteria), val = v.type === 'noul' ? false : v.type === 'score' ? 2 : k === 'perintah' ? arti : ks.includes('tidak_ada') ? 'tidak_ada' : ks[0], y = mode === 'ragu' && k === 'perintah'; h[k] = { value: val, confidence: y ? 48 : 97, needs_review: y, probabilities: y ? { [arti]: 48, senter: 41 } : { [val]: 97 } }; } await r.fulfill({ status: 200, headers: { 'access-control-allow-origin': '*' }, json: { ok: true, results: h } }); });
    await p.click('#lj'); await maju(p, .5); const kata = async t => { await p.evaluate(() => { __ocean.ui.tutupGelembung(); __ocean.s.energi = 100; }); await p.fill('#tulis', t); await p.press('#tulis', 'Enter'); await tunggu(700); await maju(p, .3); return p.locator('#balon').innerText(); };
    let t = await kata('bikin gelap langitnya, emailku budi@contoh.com nomorku 081234567890'); pastikan(await p.evaluate(() => __ocean.D.jamTuju === null ? __ocean.D.malamK > 0 : __ocean.D.jamTuju > 18 || __ocean.D.jamTuju < 5), 'malam tidak dijalankan: ' + t);
    pastikan(kirim.length === 1 && !/budi@|0812/.test(JSON.stringify(kirim[0])), 'data pribadi ikut terkirim'); pastikan(kirim[0].state.length <= 8000 && Object.keys(kirim[0].questions).length <= 16, 'melewati batas JEV');
    mode = 'ragu'; arti = 'siang'; t = await kata('yang terang dong'); pastikan(/maksudmu yang mana/.test(t) && !(await p.evaluate(() => __ocean.D.jamTuju > 8 && __ocean.D.jamTuju < 16)), 'bertindak padahal ragu: ' + t);
    mode = 'gagal'; t = await kata('nyalakan senter'); pastikan(/mesin mati/.test(t) && await p.evaluate(() => __ocean.Z.senter), 'cadangan kata kunci gagal: ' + t);
    mode = 'yakin'; t = await kata('12 dikali 7 berapa'); pastikan(/84/.test(t), 'hitungan salah: ' + t); const n = kirim.length; mode = 'ramai'; await kata('bikin hujan'); await kata('bikin pelangi'); pastikan(kirim.length === n + 1, 'tetap memanggil JEV setelah 429');
    await p.evaluate(() => { __ocean.s.ai = false; __ocean.ui.modeAI(); }); pastikan(!(await p.locator('#tulis').isVisible()), 'kotak tulis masih ada tanpa AI'); pastikan(!p.galat.filter(g => !/429/.test(g)).length, 'galat: ' + p.galat); return 'yakin, ragu, gagal, 429, penyaringan data pribadi';
  },
};
const pilih = process.argv.slice(2), nama = Object.keys(SKENARIO).filter(n => !pilih.length || pilih.includes(n)), b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--mute-audio'] });
let gagal = 0; await Promise.all(nama.map(async n => { const t = Date.now(), log = []; try { const h = await SKENARIO[n](b, x => { log.push(x); if (process.env.RINCI) console.log(`  [${n}] ${x}`); }); console.log(`LULUS ${n} (${Math.round((Date.now() - t) / 1000)} dtk): ${h}`); } catch (e) { gagal++; console.log(`GAGAL ${n} (${Math.round((Date.now() - t) / 1000)} dtk): ${e.message}\n    langkah terakhir: ${log.slice(-3).join(' | ')}`); } })); await b.close(); process.exit(gagal ? 1 : 0);
