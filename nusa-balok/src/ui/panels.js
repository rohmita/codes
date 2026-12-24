// Isi panel samping. Tiap panel: judul() dan isi() yang mengembalikan HTML, serta aksi.
import { B, BLOK, blokDari, namaItem } from '../logic/blocks.js';
import { MISI, SIDE, PENYEDERHANAAN, BEKAL, misiDari } from '../logic/missions.js';
import { RAKITAN, MUATAN_RAKIT } from '../logic/game.js';
import * as resep from '../logic/recipes.js';
import * as energi from '../logic/energy.js';
import * as logika from '../logic/circuit.js';
import { PERINTAH, hitungBlokPerintah } from '../logic/robot.js';

export const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const angka = (n) => Math.round(n).toLocaleString('id-ID');
const bintang = (n) => `<span class="bintang" aria-label="${n} bintang">${'★'.repeat(n)}${'☆'.repeat(3 - n)}</span>`;
const tombol = (teks, a, v = '', kelas = '', mati = false) => `<button class="tb ${kelas}" data-a="${a}" data-v="${esc(v)}"${mati ? ' disabled' : ''}>${teks}</button>`;
const pilihan = (daftar, a, terpilih) => `<div class="deret">${daftar.map(([v, t]) => tombol(t, a, v, 'kecil' + (String(terpilih) === String(v) ? ' pilih' : ''))).join('')}</div>`;
const tab = (daftar, a, terpilih) => `<div class="tab" role="tablist">${daftar.map(([v, t]) => `<button role="tab" aria-selected="${terpilih === v}" class="${terpilih === v ? 'pilih' : ''}" data-a="${a}" data-v="${v}">${t}</button>`).join('')}</div>`;
const opsi = (daftar, terpilih) => daftar.map(([v, t]) => `<option value="${esc(v)}"${String(v) === String(terpilih) ? ' selected' : ''}>${esc(t)}</option>`).join('');
const biaya = (game, b) => Object.entries(b).map(([k, n]) => `<span style="color:${game.jumlah(k) >= n ? 'inherit' : 'var(--sepatu)'}">${n} ${namaItem(k).toLowerCase()} (ada ${game.bebas ? '∞' : game.jumlah(k)})</span>`).join(', ');

export function buatPanel(ui) {
  const { game } = ui;
  const s = {
    kepala: 'batu', gores: 'batu', digores: 'kayu', tebakGores: null, hasilGores: null,
    tabMeja: 'uji', cfg: { bahan: 'kayu', campuran: '', suhu: 300, tungku: 'terbuka' }, tebakUji: null, hasilUji: null,
    tebakRakit: null, hasilRakit: null,
    posPompa: null, tebakPompa: null, hasilPompa: null,
    tebakLampu: [null, null, null, null], hasilLampu: null,
    program: [], wadah: null, langkahRobot: null,
    tabBuku: 'catatan', salin: '', yakinBaru: false,
  };
  const icon = (k) => ui.ikon(k);

  const tas = {
    judul: () => 'Tas',
    isi() {
      const benda = Object.entries(game.tas).filter(([, n]) => n > 0);
      const alat = game.alat ? `Beliung ${namaItem(game.alat.kepala).toLowerCase()}: menggali bahan dengan kekerasan sampai ${String(game.alat.keras).replace('.', ',')}.`
        : 'Belum punya alat. Tangan hanya sanggup menggali bahan sampai sekeras kayu.';
      const kepala = benda.map(([k]) => k).filter((k) => blokDari(k) && !['air', 'bibit', 'kayu'].includes(k) && !blokDari(k).alat);
      if (game.jumlah('kayu') > 1) kepala.push('kayu');
      if (game.bebas) kepala.splice(0, kepala.length, 'tanah', 'kayu', 'batu', 'bata', 'kaca', 'logam');
      const bahan = game.bebas ? ['daun', 'tanah', 'pasir', 'batu', 'kayu', 'liat', 'bata', 'kaca', 'arang', 'bijih', 'logam'] : benda.map(([k]) => k).filter((k) => blokDari(k)?.padat && !blokDari(k).alat);
      const pilihBahan = [...new Set([...bahan, s.gores, s.digores])].map((k) => [k, namaItem(k)]);
      return `
        <p class="kecil">${esc(alat)}</p>
        ${benda.length ? `<div class="petak">${benda.map(([k, n]) => `<button class="benda ${ui.dipilih === k ? 'pilih' : ''}" data-a="ambil" data-v="${k}">${icon(k)}<span>${esc(namaItem(k))}</span><b>${game.bebas ? '∞' : n}</b></button>`).join('')}</div>`
    : '<div class="kartu">Tasmu kosong. Gali tanah, pasir, atau daun untuk mengisinya.</div>'}
        <h3>Rakit beliung</h3>
        <div class="kartu">
          <p class="kecil">Gagang dari 1 kayu. Pilih bahan mata alat:</p>
          ${kepala.length ? pilihan([...new Set(kepala)].map((k) => [k, namaItem(k)]), 'kepala', s.kepala) : '<p>Kumpulkan dulu beberapa bahan.</p>'}
          ${tombol(`Rakit beliung ${namaItem(s.kepala).toLowerCase()}`, 'buatAlat', '', 'utama', !kepala.includes(s.kepala))}
        </div>
        <h3>Uji gores</h3>
        <div class="kartu">
          <label class="medan">Penggores <select data-ubah="gores">${opsi(pilihBahan, s.gores)}</select></label>
          <label class="medan">Digores <select data-ubah="digores">${opsi(pilihBahan, s.digores)}</select></label>
          <p class="kecil">Tebak dulu: mana yang lebih keras?</p>
          ${pilihan([['a', 'Penggores'], ['b', 'Yang digores'], ['sama', 'Sama']], 'tebakGores', s.tebakGores)}
          ${tombol('Gores', 'gores', '', 'kuning', !s.tebakGores)}
          ${s.hasilGores ? `<div class="kartu ${s.hasilGores.benar ? 'baik' : 'gagal'}">${esc(s.hasilGores.teks)}<br><span class="kecil">Tebakanmu ${s.hasilGores.benar ? 'tepat' : 'belum tepat'}.</span></div>` : ''}
          ${game.gores.length ? `<div class="gulir"><table><tr><th>Penggores</th><th>Digores</th><th>Lebih keras</th></tr>${game.gores.slice(-6).reverse().map((g) => `<tr><td>${esc(namaItem(g.a))}</td><td>${esc(namaItem(g.b))}</td><td>${g.hasil === 'a' ? esc(namaItem(g.a)) : g.hasil === 'b' ? esc(namaItem(g.b)) : 'seimbang'}</td></tr>`).join('')}</table></div>` : ''}
        </div>`;
    },
    aksi: {
      ambil(k) { ui.pilihBenda(k); },
      kepala(v) { s.kepala = v; },
      buatAlat() { game.buatAlat(s.kepala); },
      tebakGores(v) { s.tebakGores = v; s.hasilGores = null; },
      gores() {
        s.hasilGores = game.ujiGores(s.gores, s.digores, s.tebakGores);
        if (!s.hasilGores) game.kabar('Kamu belum punya kedua bahan itu (dua buah bila bahannya sama).', 'gagal');
        else ui.audio.bunyi('gali');
        s.tebakGores = null;
      },
      gores_ubah(v) { s.gores = v; s.hasilGores = null; },
      digores_ubah(v) { s.digores = v; s.hasilGores = null; },
    },
  };

  const hasilRakit = () => {
    const h = s.hasilRakit;
    if (!h) return '';
    if (h.total === undefined) return `<div class="kartu gagal">${esc(h.alasan)}</div>`;
    return `<div class="kartu ${h.ok ? 'baik' : 'gagal'}">
      <p>${esc(h.alasan)}</p>
      <table><tr><td>Massa rakit (${h.jumlah} balok)</td><td>${angka(h.massaRakit)} kg</td></tr>
      <tr><td>Muatan</td><td>${angka(MUATAN_RAKIT)} kg</td></tr><tr><td>Massa total</td><td>${angka(h.total)} kg</td></tr>
      <tr><td>Daya apung maksimum (${h.volume} m³ × 1.000)</td><td>${angka(h.daya)} kg</td></tr></table>
      <p class="kecil">${h.benar === null ? '' : h.benar ? 'Tebakanmu tepat.' : 'Tebakanmu belum tepat. Bandingkan angkanya.'}</p></div>`;
  };

  const bagianMisi = (m) => {
    const st = game.misi[m.id];
    const t = game.tebakan[m.id];
    const lvl = game.petunjuk[m.id] || 0;
    let khusus = '';
    if (m.id === 'm2') {
      khusus = `<div class="kartu"><p><b>Uji rakit</b>: peti ${angka(MUATAN_RAKIT)} kg diturunkan ke rakitmu. Menurutmu, rakitmu sekarang akan…</p>
        ${pilihan([['1', 'Terapung'], ['0', 'Tenggelam']], 'tebakRakit', s.tebakRakit)}
        ${tombol('Uji rakit', 'ujiRakit', '', 'kuning', s.tebakRakit === null)}</div>${hasilRakit()}`;
    } else if (m.id === 'm3') {
      khusus = `<p class="kecil">Lebar ngarai 12 balok. Ada tangga batu di tebing barat, di selatan daerah jembatan, untuk turun ke air. Jembatan diperiksa otomatis setiap kali kamu memasang balok.</p>`;
    } else if (m.id === 'm4') {
      khusus = `<p>Kaca: <b>${game.resep.kaca ? 'terbukti' : 'belum'}</b>. Logam: <b>${game.resep.logam ? 'terbukti' : 'belum'}</b>.</p>${tombol('Pulang ke meja percobaan', 'keMeja', '', 'kuning')}`;
    } else if (m.id === 'm5') {
      khusus = `<p>Padi tumbuh: <b>${game.padiSawah()}</b> dari 6 yang diperlukan. ${game.pompaJalan ? 'Air sudah mengalir.' : ''}</p>
        ${tombol('Buka panel pompa', 'bukaPompa', '', 'kuning', !game.dunia.semuaDari(B.POMPA).length)}`;
    } else if (m.id === 'm6') khusus = tombol('Buka uji mercusuar', 'bukaLampu', '', 'kuning');
    else if (m.id === 'robot') khusus = tombol('Buka program robot', 'bukaRobot', '', 'kuning', !game.bot);

    return `
      <h3>${esc(m.judul)} ${st?.selesai ? bintang(st.bintang) : ''}</h3>
      <p class="kecil">Materi: ${esc(m.materi)}</p>
      <p>${esc(m.cerita)}</p>
      <p><b>${esc(m.tujuan)}</b></p>
      <p class="kecil">${esc(m.batasBintang)}</p>
      <div class="kartu">
        <p><b>Tebak dulu:</b> ${esc(m.tebak.tanya)}</p>
        ${t === undefined && !st?.selesai ? pilihan(m.tebak.pilihan.map((p, i) => [i, p]), 'tebakMisi', null)
    : `<p>Tebakanmu: <b>${t === undefined ? 'tidak menebak' : esc(m.tebak.pilihan[t])}</b></p>`}
        ${st?.selesai ? `<p>Hasil pengujianmu: <b>${esc(m.tebak.pilihan[m.tebak.benar])}</b>. ${t === undefined ? '' : t === m.tebak.benar ? 'Tebakanmu tepat.' : 'Tebakanmu berbeda. Itu wajar, begitulah ilmu bekerja.'}</p>` : t !== undefined ? '<p class="kecil">Sekarang buktikan di dunia.</p>' : ''}
      </div>
      ${khusus}
      ${st?.selesai ? `<div class="kartu baik"><p><b>Pembahasan.</b> ${esc(m.bahas)}</p>${lanjutan(m)}</div>` : `
        <div class="kartu">
          ${m.petunjuk.slice(0, lvl).map((p, i) => `<p><b>Petunjuk ${i + 1}.</b> ${esc(p)}</p>`).join('')}
          ${lvl < 3 ? tombol(lvl ? `Petunjuk lebih jelas (${lvl + 1} dari 3)` : 'Minta petunjuk', 'petunjuk', m.id) : ''}
        </div>`}
      <div class="deret">
        ${tombol('Urungkan', 'urungkan')}
        ${['m2', 'm3', 'm5', 'm6'].includes(m.id) ? tombol('Reset area misi', 'reset', m.id, 'bahaya') : ''}
        ${game.bukaSemua && Object.keys(BEKAL[m.id]).length ? tombol('Ambil bekal', 'bekal', m.id) : ''}
      </div>`;
  };
  const lanjutan = (m) => {
    const n = MISI.find((x) => !game.misi[x.id]?.selesai && game.terbuka(x.id));
    return n && n.id !== m.id ? tombol(`Lanjut: ${esc(n.judul)}`, 'pilihMisi', n.id, 'utama') : '';
  };

  const misi = {
    judul: () => 'Misi',
    isi() {
      const m = misiDari(game.misiAktif);
      return `
        ${game.bebas ? '<div class="kartu">Mode bebas: bahan tak terbatas dan misi tidak dinilai. Matikan lewat Menu.</div>' : ''}
        <div>${MISI.map((x) => `<button class="misi ${x.id === m.id ? 'pilih' : ''}" data-a="pilihMisi" data-v="${x.id}"${game.terbuka(x.id) ? '' : ' disabled'}>
          <span>${x.id === 'robot' ? '✦' : x.no}</span><span>${esc(x.judul)}</span>${game.misi[x.id]?.selesai ? bintang(game.misi[x.id].bintang) : game.terbuka(x.id) ? '' : '<span class="kecil">terkunci</span>'}</button>`).join('')}</div>
        ${bagianMisi(m)}
        <h3>Tugas sampingan</h3>
        ${SIDE.map((x) => `<div class="kartu ${game.side[x.id] ? 'baik' : ''}"><p><b>${esc(x.judul)}</b> ${game.side[x.id] ? '(selesai)' : ''}</p><p class="kecil">${esc(x.teks)}</p></div>`).join('')}`;
    },
    aksi: {
      pilihMisi(id) { game.pilihMisi(id); s.hasilRakit = null; ui.gulirAtas(); },
      tebakMisi(v) { game.jawabTebakan(game.misiAktif, Number(v)); },
      petunjuk(id) { game.petunjuk[id] = Math.min(3, (game.petunjuk[id] || 0) + 1); game.ubah(); },
      tebakRakit(v) { s.tebakRakit = v; s.hasilRakit = null; },
      ujiRakit() {
        const h = game.ujiRakit(s.tebakRakit === '1');
        s.hasilRakit = h;
        if (h.sel) { ui.view.mulaiUjiRakit(h); ui.audio.bunyi(h.ok ? 'baik' : 'cebur'); } else s.tebakRakit = null;
        if (h.sel) s.tebakRakit = null;
      },
      keMeja() { ui.pemain.pindah(44.5, ui.game.dunia.atas(44, 74) + 1.05, 74.6); ui.pemain.yaw = 0; ui.pemain.pitch = -0.25; ui.buka('meja'); },
      bukaPompa() { const p = game.dunia.semuaDari(B.POMPA)[0]; if (p) ui.bukaPompa(p); },
      bukaLampu() { ui.buka('mercusuar'); },
      bukaRobot() { ui.buka('robot'); },
      reset(id) { game.resetArea(id); s.hasilRakit = null; },
      bekal(id) { game.ambilBekal(id); },
      urungkan() { game.urungkan(); },
    },
  };

  // ---------- meja percobaan ----------
  const tabelCatatan = (daftar) => {
    if (!daftar.length) return '<p class="kecil">Belum ada percobaan.</p>';
    const baris = daftar.map((c, i) => {
      const beda = i ? resep.bedaVariabel(daftar[i - 1], c) : [];
      const sel = (v, t) => `<td class="${beda.length === 1 && beda[0] === v ? 'beda' : ''}">${esc(t)}</td>`;
      return `<tr><td>${i + 1}</td>${sel('bahan', namaItem(c.bahan))}${sel('campuran', c.campuran ? namaItem(c.campuran) : 'tidak ada')}${sel('suhu', c.suhu + ' °C')}${sel('tungku', c.tungku)}<td>${c.produk ? '<b>' + esc(namaItem(c.produk)) + '</b>' : esc(c.jenis)}</td></tr>`;
    });
    return `<div class="gulir"><table><tr><th>No</th><th>Bahan</th><th>Campuran</th><th>Suhu</th><th>Tungku</th><th>Hasil</th></tr>${baris.reverse().join('')}</table></div>
      <p class="kecil">Kotak kuning: satu-satunya hal yang berubah dari percobaan sebelumnya.</p>`;
  };

  const meja = {
    judul: () => 'Meja Percobaan',
    isi() {
      let isi = '';
      if (s.tabMeja === 'uji') {
        const c = s.cfg;
        const h = s.hasilUji;
        isi = `<div class="kartu">
          <label class="medan">Bahan <select data-ubah="cfg_bahan">${opsi(resep.BAHAN_UJI.map((k) => [k, `${namaItem(k)} (${game.bebas ? '∞' : game.jumlah(k)})`]), c.bahan)}</select></label>
          <label class="medan">Campuran <select data-ubah="cfg_campuran">${opsi([['', 'tidak ada'], ...resep.CAMPURAN.map((k) => [k, `${namaItem(k)} (${game.bebas ? '∞' : game.jumlah(k)})`])], c.campuran)}</select></label>
          <label class="medan">Suhu <select data-ubah="cfg_suhu">${opsi(resep.SUHU.map((v) => [v, `${v} °C${v > 700 ? ' (perlu arang)' : ''}`]), c.suhu)}</select></label>
          <p><b>Tungku</b></p>${pilihan([['terbuka', 'Terbuka (kena udara)'], ['tertutup', 'Tertutup']], 'tungku', c.tungku)}
          <p class="kecil">Tebak dulu hasilnya:</p>
          ${pilihan(resep.HASIL_TEBAKAN.map((x) => [x.id, x.nama]), 'tebakUji', s.tebakUji)}
          ${tombol('Panaskan', 'panaskan', '', 'utama', !s.tebakUji)}
        </div>
        ${h ? (h.ok ? `<div class="kartu ${h.hasil.produk ? 'baik' : ''}"><p>${esc(h.hasil.catatan)}</p><p class="kecil">Tebakanmu ${h.benar ? 'tepat' : 'belum tepat'}.</p>${h.saran ? `<p><b>Jali:</b> ${esc(h.saran)}</p>` : ''}</div>` : `<div class="kartu gagal">${esc(h.teks)}</div>`) : ''}
        <h3>Catatan percobaan</h3>${tabelCatatan(game.catatan.slice(-12))}`;
      } else if (s.tabMeja === 'buat') {
        const daftar = Object.entries(resep.PRODUKSI).filter(([k]) => game.resep[k] || game.bebas);
        isi = daftar.length ? daftar.map(([k, r]) => `<div class="kartu"><div class="deret">${icon(k)}<b>${r.nama}${r.hasil > 1 ? ' × ' + r.hasil : ''}</b></div>
          <p class="kecil">Perlu: ${biaya(game, r.bahan)}</p>
          <div class="deret">${tombol('Buat 1 kali', 'produksi', k + ':1', 'kuning', !game.punya(r.bahan))}${tombol('Buat 5 kali', 'produksi', k + ':5', '', !game.punya(r.bahan, 5))}</div></div>`).join('')
          : '<div class="kartu">Belum ada resep yang terbukti. Temukan lewat percobaan: dua percobaan yang berbeda tepat satu hal, satu berhasil dan satu tidak.</div>';
      } else {
        isi = Object.entries(RAKITAN).map(([k, r]) => `<div class="kartu"><div class="deret">${icon(k)}<b>${r.nama}${r.hasil > 1 ? ' × ' + r.hasil : ''}</b></div>
          <p class="kecil">Perlu: ${biaya(game, r.bahan)}</p>${tombol('Rakit', 'rakit', k, 'kuning', !game.punya(r.bahan))}</div>`).join('');
      }
      return tab([['uji', 'Percobaan'], ['buat', 'Produksi'], ['rakit', 'Rakit mesin']], 'tabMeja', s.tabMeja) + isi;
    },
    aksi: {
      tabMeja(v) { s.tabMeja = v; ui.gulirAtas(); },
      tungku(v) { s.cfg.tungku = v; s.hasilUji = null; },
      cfg_bahan_ubah(v) { s.cfg.bahan = v; s.hasilUji = null; },
      cfg_campuran_ubah(v) { s.cfg.campuran = v; s.hasilUji = null; },
      cfg_suhu_ubah(v) { s.cfg.suhu = Number(v); s.hasilUji = null; },
      tebakUji(v) { s.tebakUji = v; s.hasilUji = null; },
      panaskan() {
        s.hasilUji = game.cobaPercobaan({ ...s.cfg, campuran: s.cfg.campuran || null }, s.tebakUji);
        if (s.hasilUji.ok) ui.audio.bunyi(s.hasilUji.hasil.produk ? 'baik' : 'gali');
        s.tebakUji = null;
      },
      produksi(v) { const [k, n] = v.split(':'); if (game.produksi(k, Number(n))) ui.audio.bunyi('pasang'); },
      rakit(k) { if (game.rakit(k)) ui.audio.bunyi('pasang'); },
    },
  };

  const periksa = {
    judul: () => 'Alat Periksa',
    isi() {
      const t = ui.target?.padat || ui.target?.air;
      const info = t && game.periksa(t.x, t.y, t.z);
      if (!info) return '<div class="kartu">Arahkan bidikan ke sebuah balok atau air. Klik layar 3D untuk mengendalikan pandangan lagi.</div>';
      return `<div class="kartu"><div class="deret"><span class="titik" style="background:${info.warna};width:22px;height:22px"></span><b>${esc(info.nama)}</b></div>
        <table>${info.baris.map(([k, v]) => `<tr><th>${esc(k)}</th><td>${esc(v)}</td></tr>`).join('')}</table></div>
        <p class="kecil">Massa jenis air 1.000 kg/m³. Bahan yang lebih ringan terapung.</p>`;
    },
    aksi: {},
  };

  const pompa = {
    judul: () => 'Pompa Air',
    isi() {
      if (!s.posPompa || game.dunia.get(...s.posPompa) !== B.POMPA) return '<div class="kartu">Belum ada pompa. Rakit di meja percobaan, lalu taruh di air dekat sawah.</div>';
      const h = game.cekPompa(s.posPompa);
      const r = s.hasilPompa;
      return `<div class="kartu"><p>Sawah perlu <b>${energi.DEBIT_SAWAH} L/s</b>. Pompa mengangkat air setinggi <b>${h.H} m</b> dengan efisiensi <b>60%</b>.</p>
        <p class="kecil">Daya perlu (W) = 1.000 × 9,8 × debit (m³/s) × tinggi (m) ÷ 0,6. Hitung dulu!</p></div>
        <div class="kartu"><p><b>Pembangkit yang tersambung</b></p>
        ${h.rincian.length ? `<table>${h.rincian.map((x) => `<tr><td>${esc(x.nama)}</td><td>${esc(x.ket)}</td><td>${x.daya} W</td></tr>`).join('')}</table>` : '<p class="kecil">Belum ada. Sambungkan kincir atau panel dengan kabel.</p>'}</div>
        <div class="kartu"><p>Menurutmu, apakah air akan sampai cukup ke sawah?</p>
        ${pilihan([['1', 'Cukup'], ['0', 'Tidak cukup']], 'tebakPompa', s.tebakPompa)}
        ${tombol('Nyalakan pompa', 'nyalakan', '', 'utama', s.tebakPompa === null)}</div>
        ${r ? `<div class="kartu ${r.cukup ? 'baik' : 'gagal'}"><p>Daya masuk ${angka(r.daya)} W. Debit = ${angka(r.daya)} × 0,6 ÷ (1.000 × 9,8 × ${r.H}) = <b>${r.debit.toFixed(1).replace('.', ',')} L/s</b>.</p>
          <p>${esc(r.cukup ? 'Air mengalir ke sawah!' : r.masalah)}</p><p class="kecil">Tebakanmu ${r.benar ? 'tepat' : 'belum tepat'}.</p></div>` : ''}`;
    },
    aksi: {
      tebakPompa(v) { s.tebakPompa = v; s.hasilPompa = null; },
      nyalakan() {
        s.hasilPompa = game.nyalakanPompa(s.posPompa, s.tebakPompa === '1');
        ui.audio.bunyi(s.hasilPompa.cukup ? 'baik' : 'gagal');
        s.tebakPompa = null;
      },
    },
  };

  const mercusuar = {
    judul: () => 'Uji Mercusuar',
    isi() {
      const h = s.hasilLampu;
      const d = logika.BARIS_UJI;
      return `<div class="kartu"><p>Lampu di dudukan puncak menara harus menyala <b>hanya</b> saat malam DAN ada kapal.</p>
        <p class="kecil">Tebak dulu: pada tiap keadaan, apakah lampu rangkaianmu akan menyala?</p></div>
        <div class="gulir"><table><tr><th>Keadaan</th><th>Harus</th><th>Tebakanmu</th><th>Hasil</th></tr>
        ${d.map((b, i) => `<tr><td>${b.nama}</td><td>${b.harus ? 'nyala' : 'mati'}</td>
          <td><div class="deret">${tombol('Nyala', 'tebakLampu', i + ':1', 'kecil' + (s.tebakLampu[i] === true ? ' pilih' : ''))}${tombol('Mati', 'tebakLampu', i + ':0', 'kecil' + (s.tebakLampu[i] === false ? ' pilih' : ''))}</div></td>
          <td>${h ? (h.baris[i].benar ? '✓ ' : '✗ ') + (h.baris[i].nyala ? 'nyala' : 'mati') : ''}</td></tr>`).join('')}</table></div>
        ${tombol('Uji mercusuar', 'ujiLampu', '', 'utama', s.tebakLampu.some((v) => v === null))}
        ${h ? `<div class="kartu ${h.lulus ? 'baik' : 'gagal'}">${h.lulus ? `Mercusuar bekerja di semua keadaan, memakai ${h.gerbang} gerbang.` : !h.adaLampu ? 'Belum ada lampu di dudukan puncak menara.' : 'Ada baris yang belum sesuai. Telusuri sinyal dengan alat periksa.'}</div>` : ''}
        <h3>Cara kerja komponen</h3>
        <table><tr><td>Sensor cahaya</td><td>hidup saat terang (perlu kena langit)</td></tr><tr><td>Sensor kapal</td><td>hidup saat ada kapal (dipasang dekat menara)</td></tr>
        <tr><td>DAN</td><td>hidup bila semua masukan hidup (minimal dua)</td></tr><tr><td>ATAU</td><td>hidup bila salah satu masukan hidup</td></tr><tr><td>TIDAK</td><td>membalik masukan</td></tr></table>`;
    },
    aksi: {
      tebakLampu(v) { const [i, n] = v.split(':'); s.tebakLampu[Number(i)] = n === '1'; s.hasilLampu = null; },
      ujiLampu() {
        s.hasilLampu = game.ujiMercusuar(s.tebakLampu);
        ui.audio.bunyi(s.hasilLampu.lulus ? 'baik' : 'gagal');
        if (s.hasilLampu.lulus) { game.lompatWaktu('malam'); game.kapalAda = true; game.kapalJam = 40; }
      },
    },
  };

  const daftarProgram = (isi, jalur) => `<ul class="prog">${isi.map((p, i) => {
    const id = jalur.concat(i).join('.');
    const hapus = `<button class="tb kecil bahaya" data-a="hapus" data-v="${id}" aria-label="Hapus">✕</button>`;
    if (PERINTAH[p.c].wadah) {
      return `<li class="wadah"><div class="kepala"><span>${PERINTAH[p.c].nama}${p.c === 'ulang' ? ` ${p.n}×` : ''}</span>
        ${p.c === 'ulang' ? tombol('−', 'kali', id + ':-1', 'kecil') + tombol('+', 'kali', id + ':1', 'kecil') : ''}
        ${tombol('Isi di sini', 'wadah', id, 'kecil' + (s.wadah === id ? ' pilih' : ''))}${hapus}</div>${daftarProgram(p.isi, jalur.concat(i))}</li>`;
    }
    return `<li><span>${PERINTAH[p.c].nama}</span>${hapus}</li>`;
  }).join('')}</ul>`;
  const cari = (id) => {
    let daftar = s.program, p = null;
    for (const i of id.split('.').map(Number)) { p = daftar[i]; if (!p) return null; daftar = p.isi || []; }
    return p;
  };

  const robot = {
    judul: () => 'Program Robot',
    isi() {
      if (!game.bot) return '<div class="kartu">Rakit robot di meja percobaan, pilih di bilah bawah, lalu taruh di tanah. Robot menghadap searah pandanganmu.</div>';
      return `<p class="kecil">Sentuh perintah untuk menambahkannya ${s.wadah && cari(s.wadah) ? 'ke dalam blok yang dipilih' : 'ke akhir program'}.</p>
        <div class="deret">${Object.entries(PERINTAH).map(([k, v]) => tombol(v.nama, 'tambah', k, 'kecil' + (v.wadah ? ' kuning' : ''))).join('')}</div>
        ${s.wadah ? tombol('Selesai mengisi blok', 'wadah', '', 'kecil') : ''}
        <div class="kartu">${s.program.length ? daftarProgram(s.program, []) : '<p class="kecil">Program masih kosong.</p>'}<p class="kecil">${hitungBlokPerintah(s.program)} blok perintah.</p></div>
        <div class="deret">${tombol(s.langkahRobot ? 'Berhenti' : 'Jalankan', 'jalankan', '', 'utama', !s.program.length)}
        ${tombol('Kosongkan', 'kosongkan')}${tombol('Angkat robot', 'angkat', '', 'bahaya')}</div>`;
    },
    aksi: {
      tambah(c) {
        const p = { c };
        if (PERINTAH[c].wadah) p.isi = [];
        if (c === 'ulang') p.n = 4;
        const w = s.wadah && cari(s.wadah);
        (w ? w.isi : s.program).push(p);
      },
      wadah(id) { s.wadah = s.wadah === id ? null : id || null; },
      kali(v) { const [id, d] = v.split(':'); const p = cari(id); if (p) p.n = Math.max(1, Math.min(50, p.n + Number(d))); },
      hapus(id) {
        const bagian = id.split('.').map(Number);
        const i = bagian.pop();
        const induk = bagian.length ? cari(bagian.join('.'))?.isi : s.program;
        induk?.splice(i, 1);
        s.wadah = null;
      },
      kosongkan() { s.program = []; s.wadah = null; },
      angkat() { s.langkahRobot = null; game.angkatRobot(); },
      jalankan() {
        if (s.langkahRobot) { s.langkahRobot = null; return; }
        s.langkahRobot = game.mulaiRobot(structuredClone(s.program));
      },
    },
    detak() {
      if (!s.langkahRobot) return false;
      const r = s.langkahRobot();
      if (r.pesan) game.kabar(r.pesan);
      if (r.dapat) ui.audio.bunyi('gali');
      if (r.selesai) {
        s.langkahRobot = null;
        game.kabar(`Robot selesai. ${r.tergali} balok tergali.`, r.tergali >= 5 ? 'baik' : 'info');
        return true;
      }
      return false;
    },
  };

  const buku = {
    judul: () => 'Buku Ilmuwan',
    isi() {
      let isi = '';
      if (s.tabBuku === 'catatan') {
        isi = `<h3>Percobaan tungku</h3>${tabelCatatan(game.catatan)}
          <h3>Uji gores</h3>${game.gores.length ? `<table>${game.gores.map((g) => `<tr><td>${esc(g.teks)}</td></tr>`).join('')}</table>` : '<p class="kecil">Belum ada.</p>'}
          <p>Tebakan tepat: <b>${game.prediksi.benar}</b> dari <b>${game.prediksi.total}</b>.</p>`;
      } else if (s.tabBuku === 'temuan') {
        const k = Object.entries(game.resep);
        isi = k.length ? k.map(([p, r]) => `<div class="kartu baik"><p><b>${esc(resep.PRODUKSI[p].nama)}</b></p>
          <p class="kecil">Dibuat dari ${esc(namaItem(r.berhasil.bahan).toLowerCase())}${r.berhasil.campuran ? ' dicampur ' + esc(namaItem(r.berhasil.campuran).toLowerCase()) : ''}, ${r.berhasil.suhu} °C, tungku ${r.berhasil.tungku}.</p>
          <p class="kecil">Bukti: saat hanya <b>${esc(resep.NAMA_VARIABEL[r.variabel].toLowerCase())}</b> diubah, hasilnya berbeda.</p></div>`).join('')
          : '<div class="kartu">Penemuanmu akan muncul di sini setelah terbukti lewat percobaan terkontrol.</div>';
      } else if (s.tabBuku === 'bahas') {
        const m = MISI.filter((x) => game.misi[x.id]?.selesai || game.bukaSemua);
        const sd = SIDE.filter((x) => game.side[x.id] || game.bukaSemua);
        isi = m.length || sd.length ? [...m, ...sd].map((x) => `<div class="kartu"><p><b>${esc(x.judul)}</b></p><p class="kecil">${esc(x.materi)}</p><p>${esc(x.bahas)}</p></div>`).join('')
          : '<div class="kartu">Pembahasan terbuka setiap kali kamu menyelesaikan misi.</div>';
      } else {
        isi = `<p>Game ini menyederhanakan sains. Di dunia nyata:</p>${PENYEDERHANAAN.map(([k, v]) => `<div class="kartu"><p><b>${esc(k)}</b></p><p class="kecil">${esc(v)}</p></div>`).join('')}`;
      }
      return tab([['catatan', 'Catatan'], ['temuan', 'Penemuan'], ['bahas', 'Pembahasan'], ['sederhana', 'Penyederhanaan']], 'tabBuku', s.tabBuku) + isi;
    },
    aksi: { tabBuku(v) { s.tabBuku = v; ui.gulirAtas(); } },
  };

  const menu = {
    judul: () => 'Menu',
    isi() {
      const nyala = (v) => (v ? 'nyala' : 'mati');
      return `<div class="deret">${tombol('Rapor untuk guru', 'rapor', '', 'utama')}${tombol('Misi', 'keMisi')}${tombol('Urungkan (Z)', 'urungkan')}</div>
        <div class="deret">${tombol('Pulang ke kemah', 'pulang')}${tombol('Lompat ke siang', 'waktu', 'siang')}${tombol('Lompat ke malam', 'waktu', 'malam')}</div>
        <h3>Permainan</h3>
        <div class="deret">${tombol(game.bebas ? 'Keluar dari mode bebas' : game.bebasUnlocked || game.bukaSemua ? 'Masuk mode bebas' : 'Mode bebas (selesaikan misi 3)', 'bebas', '', game.bebas ? 'pilih' : '', !(game.bebasUnlocked || game.bukaSemua || game.bebas))}
        ${tombol(`Buka semua misi: ${nyala(game.bukaSemua)}`, 'semua', '', game.bukaSemua ? 'pilih' : '')}</div>
        <h3>Tampilan dan suara</h3>
        <div class="deret">${tombol(`Grafis ringan: ${nyala(ui.opsi.ringan)}`, 'ringan')}${tombol(`Musik: ${nyala(ui.opsi.musik)}`, 'musik')}${tombol(`Efek suara: ${nyala(ui.opsi.efek)}`, 'efek')}
        ${tombol(`Kamera: ${ui.pemain.kameraLuar ? 'dari belakang' : 'mata sendiri'}`, 'kamera')}</div>
        <h3>Cara main</h3>
        <table><tr><td>Bergerak</td><td>W A S D atau tombol panah; tongkat kiri di ponsel</td></tr><tr><td>Melihat</td><td>Mouse (klik layar untuk mengunci) atau usap layar</td></tr>
        <tr><td>Gali / pasang</td><td>Klik kiri / kanan, atau Q / R</td></tr><tr><td>Lompat, berenang naik</td><td>Spasi</td></tr><tr><td>Pakai</td><td>E</td></tr><tr><td>Periksa, Tas, Buku, Menu</td><td>F, I, B, M</td></tr>
        <tr><td>Urungkan, kamera</td><td>Z, V</td></tr><tr><td>Pilih balok</td><td>Angka 1–9 atau roda mouse</td></tr></table>
        <h3>Mulai ulang</h3>
        ${s.yakinBaru ? `<div class="kartu gagal"><p>Semua dunia dan progres akan dihapus dan tidak bisa dikembalikan.</p><div class="deret">${tombol('Ya, hapus semua', 'hapusSemua', '', 'bahaya')}${tombol('Batal', 'batalHapus')}</div></div>` : tombol('Mulai dari awal', 'baru', '', 'bahaya')}`;
    },
    aksi: {
      rapor() { s.salin = ''; ui.buka('rapor'); },
      keMisi() { ui.buka('misi'); },
      urungkan() { game.urungkan(); },
      pulang() { ui.pemain.pulang(); game.kabar('Kembali ke kemah.'); },
      waktu(v) { game.lompatWaktu(v); },
      bebas() { if (game.gantiMode(game.bebas ? 'cerita' : 'bebas')) game.kabar(game.bebas ? 'Mode bebas: bahan tak terbatas. Dunia misimu tersimpan terpisah.' : 'Kembali ke dunia misi.'); },
      semua() { game.bukaSemua = !game.bukaSemua; game.ubah(); },
      ringan() { ui.setOpsi('ringan', !ui.opsi.ringan); },
      musik() { ui.setOpsi('musik', !ui.opsi.musik); },
      efek() { ui.setOpsi('efek', !ui.opsi.efek); },
      kamera() { ui.pemain.kameraLuar = !ui.pemain.kameraLuar; },
      baru() { s.yakinBaru = true; },
      batalHapus() { s.yakinBaru = false; },
      hapusSemua() { ui.hapusSimpanan(); },
    },
  };

  const rapor = {
    judul: () => 'Rapor',
    isi() {
      return `<label class="medan">Nama <input type="text" data-ketik="nama" value="${esc(game.nama)}" maxlength="40"></label>
        <textarea id="teksRapor" readonly aria-label="Isi rapor">${esc(game.rapor())}</textarea>
        ${tombol('Salin rapor', 'salin', '', 'utama')}<p class="kecil">${esc(s.salin)}</p>`;
    },
    aksi: {
      async salin() {
        const teks = game.rapor();
        const el = document.getElementById('teksRapor');
        let ok = false;
        try { await navigator.clipboard.writeText(teks); ok = true; } catch {
          el.value = teks; el.focus(); el.select();
          try { ok = document.execCommand('copy'); } catch { ok = false; }
        }
        s.salin = ok ? 'Rapor tersalin. Tempelkan ke pesan untuk gurumu.' : 'Tidak bisa menyalin otomatis. Blok teks di atas lalu salin.';
        ui.segarkan();
      },
      nama_ketik(v) { game.nama = v; game.perluSimpan = true; const el = document.getElementById('teksRapor'); if (el) el.value = game.rapor(); },
    },
  };

  return { s, tas, misi, meja, periksa, pompa, mercusuar, robot, buku, menu, rapor };
}

export { BLOK };
