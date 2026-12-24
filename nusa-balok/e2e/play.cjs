// Uji menyeluruh di Chromium: membuka berkas HTML lewat file:// tanpa jaringan,
// memainkan semua misi lewat antarmuka, lalu memeriksa tampilan ponsel.
const { chromium } = require('playwright');
const { buildSync } = require('esbuild');
const path = require('node:path');
const fs = require('node:fs');
const assert = require('node:assert/strict');

const akar = path.join(__dirname, '..');
const keluar = path.join(__dirname, 'out');
fs.rmSync(keluar, { recursive: true, force: true });
fs.mkdirSync(keluar, { recursive: true });
const berkas = 'file://' + path.join(akar, 'dist/nusa-balok.html');
const skripBot = buildSync({ entryPoints: [path.join(akar, 'tests/bot.js')], bundle: true, format: 'iife', globalName: 'Bot', write: false }).outputFiles[0].text;

const galat = [], jaringan = [];
const mulaiJam = Date.now();
const catat = (t) => console.log(`[${((Date.now() - mulaiJam) / 1000).toFixed(0)}s] ${t}`);

async function halaman(browser, opsi, nama) {
  const konteks = await browser.newContext(opsi);
  const page = await konteks.newPage();
  page.on('pageerror', (e) => galat.push(`${nama}: ${e.stack || e.message}`));
  page.on('console', (m) => { if (/GPU stall/.test(m.text())) return; if (m.type() === 'error' || (m.type() === 'warning' && /WebGL|shader|THREE/i.test(m.text()))) galat.push(`${nama}: ${m.text()}`); });
  await page.route(/^https?:/, (r) => { jaringan.push(r.request().url()); r.abort(); });
  return { konteks, page };
}
const jeda = (page, ms) => page.waitForTimeout(ms);
const foto = (page, n) => page.screenshot({ path: path.join(keluar, n + '.png') });
const G = (page, f, arg) => page.evaluate(f, arg);
const bot = (page, nama) => G(page, (n) => window.Bot[n](window.__nusa.game), nama);
const lihat = (page, x, y, z, yaw, pitch) => G(page, (p) => {
  const { pemain, view } = window.__nusa;
  pemain.pindah(p[0], p[1], p[2]); pemain.yaw = p[3]; pemain.pitch = p[4];
  view.jali.position.set(p[0] - Math.sin(p[3]) * 3 + 1.5, p[1] + 2, p[2] - Math.cos(p[3]) * 3);
}, [x, y, z, yaw, pitch]);
// Setiap tombol HUD yang terlihat harus bisa disentuh (tidak tertutup unsur lain)
// dan tombol sentuh tidak boleh menimpa deretan balok.
async function cekTombol(page, saat) {
  const masalah = await G(page, () => {
    const daftar = [...document.querySelectorAll('#hud button')].filter((b) => b.offsetParent && !b.closest('#hotbar'));
    const tertutup = daftar.filter((b) => {
      const r = b.getBoundingClientRect(), el = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
      return !b.contains(el);
    }).map((b) => `tertutup: ${b.textContent.trim()}`);
    const h = document.querySelector('#hotbar').getBoundingClientRect();
    const timpa = [...document.querySelectorAll('#aksiSentuh button, #joy')].filter((b) => {
      const r = b.getBoundingClientRect();
      return b.offsetParent && r.right > h.left && r.left < h.right && r.bottom > h.top && r.top < h.bottom;
    }).map((b) => `menimpa hotbar: ${b.textContent.trim() || 'tongkat'}`);
    return [...tertutup, ...timpa];
  });
  assert.deepEqual(masalah, [], `${saat}: tombol bermasalah`);
}
const klik = (page, sel) => page.locator(sel).first().click();
const aksi = async (page, a, v) => {
  const sel = `#isiPanel [data-a="${a}"]${v === undefined ? '' : `[data-v="${v}"]`}`;
  try { await page.locator(sel).first().click({ timeout: 15000 }); } catch (e) {
    await foto(page, 'gagal');
    const info = await G(page, () => ({ panel: window.__nusa.ui.panel, misi: window.__nusa.game.misiAktif, isi: document.querySelector('#isiPanel').innerText.slice(0, 600), fokus: document.activeElement?.outerHTML.slice(0, 80) }));
    throw new Error(`tidak bisa klik ${sel}: ${e.message.split('\n')[0]} ${JSON.stringify(info)}`);
  }
};
const bukaHud = (page, nama) => klik(page, `[data-buka="${nama}"]`);
const selesai = async (page, id) => {
  const s = await G(page, (i) => window.__nusa.game.misi[i], id);
  assert.ok(s?.selesai, `misi ${id} belum selesai`);
  catat(`misi ${id} selesai, ${s.bintang} bintang`);
};

(async () => {
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const { konteks, page } = await halaman(browser, { viewport: { width: 1366, height: 768 } }, 'laptop');
  await page.goto(berkas);
  await page.waitForFunction(() => window.__nusa && window.__nusa.view.chunk.size === 36, null, { timeout: 60000 });
  await jeda(page, 1500);
  await foto(page, '01-judul');
  await page.fill('#namaSiswa', 'Sari Uji');
  await page.click('#tbMulai');
  await page.addScriptTag({ content: skripBot });
  await jeda(page, 1500);
  await foto(page, '02-awal');

  // ---------- masukan nyata: jalan, lompat, seret pandang, klik ----------
  const p0 = await G(page, () => ({ ...window.__nusa.pemain, game: undefined }));
  await page.keyboard.down('w');
  await jeda(page, 2000);
  await page.keyboard.up('w');
  const p1 = await G(page, () => ({ x: window.__nusa.pemain.x, z: window.__nusa.pemain.z }));
  assert.ok(Math.hypot(p1.x - p0.x, p1.z - p0.z) > 1, 'W tidak menggerakkan pemain');
  await page.mouse.move(600, 400); await page.mouse.down(); await page.mouse.move(800, 420, { steps: 6 }); await page.mouse.up();
  await lihat(page, 46.5, 10.1, 77.5, 0.2, -1.1);
  await jeda(page, 700);
  const sebelumGali = await G(page, () => JSON.stringify(window.__nusa.game.tas));
  await page.keyboard.press('q');
  await jeda(page, 500);
  const sesudahGali = await G(page, () => JSON.stringify(window.__nusa.game.tas));
  assert.notEqual(sebelumGali, sesudahGali, 'tombol Q tidak menggali');
  await page.keyboard.press('z');
  await jeda(page, 300);
  assert.equal(await G(page, () => JSON.stringify(window.__nusa.game.tas)), sebelumGali, 'urungkan gagal');
  catat('masukan keyboard: jalan, gali, urungkan berfungsi');

  // ---------- misi 1 ----------
  await bukaHud(page, 'misi');
  await aksi(page, 'tebakMisi', 1);
  await G(page, () => { const g = window.__nusa.game; window.Bot.kumpulkan(g, 'kayu', 3); window.Bot.kumpulkan(g, 'batu', 2); window.Bot.kumpulkan(g, 'tanah', 2); });
  await bukaHud(page, 'tas');
  await page.selectOption('#isiPanel select[data-ubah="gores"]', 'batu');
  await page.selectOption('#isiPanel select[data-ubah="digores"]', 'kayu');
  await aksi(page, 'tebakGores', 'a');
  await aksi(page, 'gores');
  await foto(page, '03-uji-gores');
  await aksi(page, 'kepala', 'batu');
  await aksi(page, 'buatAlat');
  await selesai(page, 'm1');

  // ---------- misi 2 ----------
  await page.click('#tutup');
  await bukaHud(page, 'misi');
  await aksi(page, 'tebakMisi', 1);
  await bot(page, 'siapkan2');
  await lihat(page, 59.5, 8.1, 80.9, -Math.PI / 2 + 0.15, -0.32);
  await aksi(page, 'tebakRakit', 1);
  await aksi(page, 'ujiRakit');
  await jeda(page, 3500);
  await foto(page, '04-rakit');
  await selesai(page, 'm2');
  await jeda(page, 4500);

  // ---------- misi 3 ----------
  await G(page, () => window.__nusa.ui.tutup());
  await bot(page, 'misi3');
  await selesai(page, 'm3');
  await lihat(page, 60.2, 14.1, 57.5, -0.72, -0.34);
  await jeda(page, 1500);
  await foto(page, '05-jembatan');

  // ---------- misi 4: meja percobaan lewat antarmuka ----------
  await bukaHud(page, 'misi');
  await aksi(page, 'tebakMisi', 0);
  await bot(page, 'siapkan4');
  await aksi(page, 'keMeja');
  await jeda(page, 500);
  const urutan = await G(page, () => window.Bot.URUTAN_PERCOBAAN);
  for (const c of urutan) {
    await page.selectOption('#isiPanel select[data-ubah="cfg_bahan"]', c.bahan);
    await page.selectOption('#isiPanel select[data-ubah="cfg_campuran"]', c.campuran || '');
    await page.selectOption('#isiPanel select[data-ubah="cfg_suhu"]', String(c.suhu));
    await aksi(page, 'tungku', c.tungku);
    await aksi(page, 'tebakUji', 'berubah');
    await aksi(page, 'panaskan');
    const gagal = await G(page, () => { const h = window.__nusa.ui.P.s.hasilUji; return h.ok ? null : h.teks; });
    assert.equal(gagal, null);
    if (c.suhu === 300) {
      await aksi(page, 'tabMeja', 'buat');
      for (let k = 0; k < 4; k++) await aksi(page, 'produksi', 'arang:1');
      await aksi(page, 'tabMeja', 'uji');
    }
  }
  await selesai(page, 'm4');
  await foto(page, '06-meja');

  // ---------- misi 5 ----------
  await G(page, () => window.__nusa.ui.tutup());
  await bukaHud(page, 'misi');
  await aksi(page, 'pilihMisi', 'm5');
  await aksi(page, 'tebakMisi', 0);
  const kabel = await bot(page, 'siapkan5');
  catat(`sistem air: ${kabel} balok kabel`);
  await G(page, () => { const { ui, game } = window.__nusa; game.lompatWaktu('siang'); ui.bukaPompa(window.Bot.POMPA); });
  await lihat(page, 59.6, 14.1, 57.8, -0.1, -0.55);
  await aksi(page, 'tebakPompa', 1);
  await aksi(page, 'nyalakan');
  await bot(page, 'tumbuhkanPadi');
  await selesai(page, 'm5');
  await lihat(page, 53.5, 15.05, 58.4, 0, -0.55);
  await jeda(page, 1500);
  await foto(page, '07-sawah');

  // ---------- misi 6 ----------
  await G(page, () => window.__nusa.ui.tutup());
  await bukaHud(page, 'misi');
  await aksi(page, 'pilihMisi', 'm6');
  await aksi(page, 'tebakMisi', 0);
  await bot(page, 'siapkan6');
  await aksi(page, 'bukaLampu');
  for (const [i, v] of [0, 0, 0, 1].entries()) await aksi(page, 'tebakLampu', `${i}:${v}`);
  await aksi(page, 'ujiLampu');
  await selesai(page, 'm6');
  // lampu ada di atap menara, jadi kamera foto dilayangkan setinggi lampu (fisika dijeda)
  await G(page, () => { const { ui, pemain } = window.__nusa; ui.tutup(); pemain.asli = pemain.update; pemain.update = () => {}; });
  await lihat(page, 24, 19, 84, 0.785, -0.2);
  await jeda(page, 2500);
  await foto(page, '08-mercusuar-malam');
  await G(page, () => { const { pemain } = window.__nusa; pemain.update = pemain.asli; });

  // ---------- robot ----------
  await G(page, () => { const { ui, game } = window.__nusa; ui.tutup(); game.lompatWaktu('siang'); });
  await bot(page, 'siapkanRobot');
  await lihat(page, 22.6, 10.05, 35.8, 0.45, -0.3);
  await G(page, () => window.__nusa.ui.buka('robot'));
  await aksi(page, 'tambah', 'ulang');
  for (let k = 0; k < 4; k++) await aksi(page, 'kali', '0:1');
  await aksi(page, 'wadah', '0');
  await aksi(page, 'tambah', 'gali');
  await aksi(page, 'tambah', 'maju');
  await aksi(page, 'jalankan');
  await page.waitForFunction(() => window.__nusa.game.misi.robot?.selesai, null, { timeout: 90000 });
  await foto(page, '09-robot-gua');
  await selesai(page, 'robot');

  // ---------- tugas sampingan, periksa, buku, rapor ----------
  await G(page, () => window.__nusa.ui.tutup());
  await bot(page, 'sampingan');
  await page.waitForFunction(() => window.__nusa.game.side.lampuKemah, null, { timeout: 60000 });
  const side = await G(page, () => Object.keys(window.__nusa.game.side).sort());
  assert.deepEqual(side, ['garam', 'harta', 'kebun', 'lampuKemah']);
  catat('4 tugas sampingan selesai');
  await lihat(page, 44.6, 10.1, 76, 0.1, -0.3);
  await page.keyboard.press('f');
  await jeda(page, 1200);
  await foto(page, '10-periksa');
  assert.match(await page.textContent('#isiPanel'), /Massa jenis/);
  await bukaHud(page, 'buku');
  for (const t of ['catatan', 'temuan', 'bahas', 'sederhana']) await aksi(page, 'tabBuku', t);
  await aksi(page, 'tabBuku', 'temuan');
  await foto(page, '11-buku');
  await bukaHud(page, 'menu');
  await foto(page, '12-menu');
  await aksi(page, 'rapor');
  await konteks.grantPermissions(['clipboard-read', 'clipboard-write']).catch(() => {});
  await aksi(page, 'salin');
  await jeda(page, 500);
  const rapor = await page.inputValue('#teksRapor');
  assert.match(rapor, /Sari Uji/);
  assert.equal((rapor.match(/selesai ★/g) || []).length, 7);
  assert.match(await page.textContent('#isiPanel'), /tersalin|Blok teks/);
  fs.writeFileSync(path.join(keluar, 'rapor.txt'), rapor);
  catat('rapor tersalin');

  // ---------- simpan lalu muat ulang ----------
  await G(page, () => { window.__nusa.ui.tutup(); window.__nusa.simpan(); });
  const simpanan = await G(page, () => localStorage.getItem('nusaBalok.v1'));
  await page.reload();
  await page.waitForFunction(() => window.__nusa && window.__nusa.view.chunk.size === 36, null, { timeout: 60000 });
  assert.equal(await page.textContent('#tbMulai'), 'Lanjutkan');
  await page.click('#tbMulai');
  assert.equal(await G(page, () => Object.keys(window.__nusa.game.misi).length), 7);
  catat(`muat ulang: progres utuh (simpanan ${(simpanan.length / 1024).toFixed(0)} KB)`);

  // mode bebas dan grafis ringan
  await bukaHud(page, 'menu');
  await aksi(page, 'bebas');
  assert.equal(await G(page, () => window.__nusa.game.mode), 'bebas');
  await aksi(page, 'ringan');
  await jeda(page, 1500);
  await foto(page, '13-bebas-ringan');
  await aksi(page, 'bebas');
  assert.equal(await G(page, () => window.__nusa.game.mode), 'cerita');
  await konteks.close();

  // ---------- rakit dan jembatan disusun dengan membidik sendiri (tombol asli) ----------
  {
    const h = await halaman(browser, { viewport: { width: 1366, height: 768 } }, 'membidik');
    await h.page.goto(berkas);
    await h.page.waitForFunction(() => window.__nusa && window.__nusa.view.chunk.size === 36, null, { timeout: 60000 });
    await h.page.check('#cekSemua');
    await h.page.click('#tbMulai');
    await G(h.page, () => { const g = window.__nusa.game; g.tas.kayu = 30; g.tas.batu = 1; });
    const isi = (x, y, z) => G(h.page, (s) => window.__nusa.game.dunia.get(...s), [x, y, z]);
    const pilih = async (nama) => {
      const n = await G(h.page, (k) => window.__nusa.ui.daftarHotbar().indexOf(k), nama);
      await h.page.keyboard.press(String(n + 2));
    };
    const berdiri = async (x, y, z) => { await G(h.page, (p) => window.__nusa.pemain.pindah(...p), [x, y, z]); await jeda(h.page, 500); };
    const bidikKe = (tx, ty, tz) => G(h.page, ([x, y, z]) => {
      const p = window.__nusa.pemain, [a, b, c] = p.mata();
      p.yaw = Math.atan2(a - x, c - z); p.pitch = Math.atan2(y - b, Math.hypot(x - a, z - c));
    }, [tx, ty, tz]);
    const R = async () => { await h.page.keyboard.press('r'); await jeda(h.page, 250); };
    const KAYU = 4, BATU = 3;

    // rakit 2 x 2 dari dermaga: bidik permukaan laut
    await berdiri(61.4, 8.05, 80.9);
    await pilih('kayu');
    for (const [x, z] of [[65, 80], [65, 81], [64, 80], [64, 81]]) {
      await bidikKe(x + 0.5, 8, z + 0.5); await R();
      assert.equal(await isi(x, 7, z), KAYU, `balok rakit di ${x},${z} tidak terpasang`);
    }
    await G(h.page, () => window.__nusa.ui.buka('misi'));
    await aksi(h.page, 'pilihMisi', 'm2');
    await aksi(h.page, 'tebakRakit', 1);
    await aksi(h.page, 'ujiRakit');
    await selesai(h.page, 'm2');
    await G(h.page, () => window.__nusa.ui.tutup());
    await jeda(h.page, 4500);

    // jembatan: julurkan dari tebing sambil berjalan
    const maju = async (sampai) => {
      await G(h.page, () => { const p = window.__nusa.pemain; p.yaw = -Math.PI / 2; p.pitch = 0; });
      for (let i = 0; i < 200 && await G(h.page, () => window.__nusa.pemain.x) < sampai; i++) {
        await h.page.keyboard.down('w'); await jeda(h.page, 30); await h.page.keyboard.up('w'); await jeda(h.page, 30);
      }
    };
    const julur = async () => { await G(h.page, () => { const p = window.__nusa.pemain; p.yaw = -Math.PI / 2; p.pitch = -0.6; }); await R(); };
    const dek = () => G(h.page, () => Array.from({ length: 12 }, (_, i) => window.__nusa.game.dunia.get(62 + i, 13, 49)));
    await berdiri(61.5, 14.05, 49.5);
    for (let i = 0; i < 3; i++) await julur();
    await maju(63.6);
    for (let i = 0; i < 2; i++) await julur();
    assert.deepEqual((await dek()).slice(0, 5), [4, 4, 4, 4, 4], 'lima balok geladak barat');
    // tiang di x = 67 dari ujung geladak: pandangan ditundukkan curam
    await maju(66.8);
    await pilih('batu');
    await bidikKe(67.8, 9, 49.5); await R();
    assert.equal(await isi(67, 7, 49), BATU, 'batu tidak tenggelam ke dasar tiang');
    await pilih('kayu');
    for (let y = 8; y <= 13; y++) {
      await bidikKe(67.8, y === 8 ? 9 : y, 49.5); await R();
      assert.equal(await isi(67, y, 49), KAYU, `tiang kayu di ketinggian ${y} tidak terpasang`);
    }
    await maju(67.2);
    for (let i = 0; i < 3; i++) await julur();
    await maju(69.6);
    for (let i = 0; i < 3; i++) await julur();
    const jadiDek = await dek();
    assert.equal(jadiDek.join(), Array(12).fill(4).join(), 'geladak 12 meter lengkap ' + jadiDek.join() + ' ' + JSON.stringify(await G(h.page, () => ({ x: window.__nusa.pemain.x, y: window.__nusa.pemain.y, atas: Array.from({ length: 12 }, (_, i) => window.__nusa.game.dunia.get(62 + i, 14, 49)) }))));
    await selesai(h.page, 'm3');
    await foto(h.page, '14-jembatan-tangan');
    catat('rakit dan jembatan bisa disusun dengan membidik sendiri');

    // mercusuar: naik tangga dengan berjalan, pasang di atap dengan membidik, putar gerbang dengan E
    await G(h.page, () => {
      const g = window.__nusa.game;
      Object.assign(g.tas, { lampu: 1, gerbangDan: 1, gerbangTidak: 1, sensorCahaya: 1, sensorKapal: 1 });
    });
    const jalanKe = async (yaw, sumbu, batas, mengecil = true) => {
      await G(h.page, (y) => { const p = window.__nusa.pemain; p.yaw = y; p.pitch = 0; }, yaw);
      for (let i = 0; i < 200; i++) {
        const n = await G(h.page, (s) => window.__nusa.pemain[s], sumbu);
        if (mengecil ? n <= batas : n >= batas) break;
        await h.page.keyboard.down('w'); await jeda(h.page, 30); await h.page.keyboard.up('w'); await jeda(h.page, 60);
      }
    };
    await berdiri(16.5, 11.05, 76.5);
    await jalanKe(0, 'z', 72.6);                    // utara, menaiki sisi timur
    await jalanKe(Math.PI / 2, 'x', 13.6);          // barat, sampai anak tangga teratas
    await jalanKe(Math.PI, 'z', 73.4, false);       // selatan, masuk ke atap
    await jalanKe(-Math.PI / 2, 'x', 14.4, false);  // ke tengah atap
    await jeda(h.page, 600);
    assert.equal(Math.floor(await G(h.page, () => window.__nusa.pemain.y)), 18, 'tidak bisa berjalan naik ke atap mercusuar');
    const pasang = [['sensorKapal', 13, 75, 0], ['gerbangDan', 13, 74, 0], ['sensorCahaya', 13, 72, 0], ['gerbangTidak', 13, 73, 1], ['lampu', 14, 74, 0]];
    for (const [nama, x, z] of pasang) {
      await pilih(nama);
      await bidikKe(x + 0.5, 18, z + 0.5); await R();
      assert.equal(await G(h.page, (s) => window.__nusa.game.tas[s] || 0, nama), 0, `${nama} tidak terpasang`);
      assert.notEqual(await isi(x, 18, z), 0, `${nama} tidak berada di ${x},18,${z}`);
    }
    await h.page.keyboard.press('1');
    for (const [nama, x, z, arah] of pasang.filter((p) => p[0].startsWith('gerbang'))) {
      for (let i = 0; i < 4 && await G(h.page, (s) => window.__nusa.game.dunia.getArah(...s), [x, 18, z]) !== arah; i++) {
        await bidikKe(x + 0.5, 19, z + 0.5); await h.page.keyboard.press('e'); await jeda(h.page, 250);
      }
      assert.equal(await G(h.page, (s) => window.__nusa.game.dunia.getArah(...s), [x, 18, z]), arah, `${nama} tidak bisa diputar`);
    }
    await G(h.page, () => window.__nusa.ui.buka('misi'));
    await aksi(h.page, 'pilihMisi', 'm6');
    await G(h.page, () => window.__nusa.ui.tutup());
    await klik(h.page, '#aksiKonteks [data-k="lampu"]');
    for (const [i, v] of [0, 0, 0, 1].entries()) await aksi(h.page, 'tebakLampu', `${i}:${v}`);
    await aksi(h.page, 'ujiLampu');
    await selesai(h.page, 'm6');
    catat('mercusuar bisa dinaiki dan dirangkai dengan membidik sendiri');
    await h.konteks.close();
  }

  // ---------- ponsel ----------
  for (const [nama, vp] of [['tegak', { width: 390, height: 844 }], ['mendatar', { width: 844, height: 390 }]]) {
    const h = await halaman(browser, { viewport: vp, hasTouch: true, isMobile: true, deviceScaleFactor: 2 }, 'ponsel-' + nama);
    await h.page.goto(berkas);
    await h.page.waitForFunction(() => window.__nusa && window.__nusa.view.chunk.size === 36, null, { timeout: 90000 });
    await jeda(h.page, 1000);
    await foto(h.page, `20-${nama}-judul`);
    await h.page.locator('#tbMulai').tap();
    await jeda(h.page, 1500);
    await foto(h.page, `21-${nama}-hud`);
    await cekTombol(h.page, `${nama} awal`);
    // tongkat sentuh dan tombol
    const cdp = await h.konteks.newCDPSession(h.page);
    const kotak = await h.page.locator('#joy').boundingBox();
    const cx = kotak.x + kotak.width / 2, cy = kotak.y + kotak.height / 2;
    const a = await G(h.page, () => ({ x: window.__nusa.pemain.x, z: window.__nusa.pemain.z }));
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: cx, y: cy }] });
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: cx, y: cy - 45 }] });
    await jeda(h.page, 2000);
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    const b = await G(h.page, () => ({ x: window.__nusa.pemain.x, z: window.__nusa.pemain.z }));
    assert.ok(Math.hypot(b.x - a.x, b.z - a.z) > 0.8, `tongkat sentuh tidak menggerakkan (${nama})`);
    await lihat(h.page, 46.5, 10.1, 77.5, 0.2, -1.1);
    await jeda(h.page, 600);
    const t0 = await G(h.page, () => JSON.stringify(window.__nusa.game.tas));
    await h.page.locator('[data-sentuh="gali"]').tap();
    await jeda(h.page, 500);
    assert.notEqual(await G(h.page, () => JSON.stringify(window.__nusa.game.tas)), t0, `tombol Gali sentuh (${nama})`);
    await lihat(h.page, 44.6, 10.1, 77, 0.05, -0.2);
    await h.page.locator('#misiChip').tap();
    await jeda(h.page, 1200);
    await foto(h.page, `22-${nama}-misi`);
    await cekTombol(h.page, `${nama} panel terbuka`);
    // panel tidak boleh menimpa kanvas 3D
    const tumpang = await G(h.page, () => {
      const k = document.querySelector('#kanvas').getBoundingClientRect(), p = document.querySelector('#panel').getBoundingClientRect();
      return Math.max(0, Math.min(k.right, p.right) - Math.max(k.left, p.left)) * Math.max(0, Math.min(k.bottom, p.bottom) - Math.max(k.top, p.top));
    });
    assert.equal(tumpang, 0, `panel menutupi dunia (${nama})`);
    await h.page.locator('[data-buka="tas"]').tap();
    await jeda(h.page, 600);
    await foto(h.page, `23-${nama}-tas`);
    catat(`ponsel ${nama}: tongkat, gali, panel berfungsi`);
    await h.konteks.close();
  }

  await browser.close();
  assert.deepEqual(jaringan, [], 'halaman mencoba mengakses jaringan');
  assert.deepEqual(galat, [], 'ada galat di konsol');
  catat('SELESAI tanpa galat dan tanpa permintaan jaringan');
})().catch(async (e) => {
  console.error(e.message || e);
  if (galat.length) console.error('Galat halaman:\n' + galat.slice(0, 8).join('\n'));
  process.exit(1);
});
