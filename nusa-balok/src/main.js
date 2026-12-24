// Titik masuk: memuat simpanan, menyiapkan dunia, dan menjalankan putaran permainan.
import { Game } from './logic/game.js';
import { View } from './view/view.js';
import { Pemain } from './view/player.js';
import { Audio } from './audio/audio.js';
import { UI } from './ui/ui.js';

const KUNCI = 'nusaBalok.v1';
const KUNCI_OPSI = 'nusaBalok.opsi';
const $ = (s) => document.querySelector(s);

function baca(kunci) {
  try { return JSON.parse(localStorage.getItem(kunci)); } catch { return null; }
}

function jalankan() {
  const simpanan = baca(KUNCI);
  let game;
  try { game = new Game(simpanan); } catch (e) { console.warn('Simpanan rusak, memulai baru.', e); game = new Game(); }
  const lemah = matchMedia('(pointer: coarse)').matches && (navigator.hardwareConcurrency || 4) <= 4;
  const opsi = { ringan: lemah, musik: true, efek: true, ...baca(KUNCI_OPSI) };

  let view;
  try { view = new View($('#layar'), game); } catch (e) {
    $('#judulLayar .isi').innerHTML = '<h2>3D tidak bisa dijalankan</h2><p>Peramban ini tidak menyediakan WebGL 2. Coba Chrome, Edge, Firefox, atau Safari versi terbaru, atau aktifkan akselerasi perangkat keras.</p>';
    console.error(e);
    return;
  }
  const audio = new Audio();
  const pemain = new Pemain(game);
  let mati = false, sudahPeringatkan = false;

  const ui = new UI({
    game, view, pemain, audio, opsi,
    simpan,
    hapusSimpanan() {
      mati = true;
      try { localStorage.removeItem(KUNCI); } catch { /* tidak tersimpan */ }
      location.reload();
    },
  });

  function simpan() {
    if (mati || !bermain) return;
    pemain.simpan();
    try {
      localStorage.setItem(KUNCI, JSON.stringify(game.simpanan()));
      game.perluSimpan = false;
    } catch {
      if (!sudahPeringatkan) ui.pesan('Peramban tidak mengizinkan penyimpanan. Progres hilang bila halaman ditutup.', 'gagal');
      sudahPeringatkan = true;
    }
  }

  ui.setOpsi = (k, v) => {
    opsi[k] = v;
    try { localStorage.setItem(KUNCI_OPSI, JSON.stringify(opsi)); } catch { /* abaikan */ }
    if (k === 'ringan') view.setRingan(v);
    audio.musik = opsi.musik;
    audio.efek = opsi.efek;
  };
  audio.musik = opsi.musik;
  audio.efek = opsi.efek;
  view.setRingan(opsi.ringan);

  let bermain = false;
  $('#namaSiswa').value = game.nama;
  $('#cekSemua').checked = game.bukaSemua;
  $('#cekRingan').checked = opsi.ringan;
  $('#cekRingan').onchange = (e) => ui.setOpsi('ringan', e.target.checked);
  if (simpanan) {
    $('#tbMulai').textContent = 'Lanjutkan';
    $('#tbBaru').hidden = false;
  }
  $('#tbBaru').onclick = () => {
    const b = $('#tbBaru');
    if (b.dataset.yakin) return ui.hapusSimpanan();
    b.dataset.yakin = '1';
    b.textContent = 'Tekan lagi untuk menghapus progres';
  };
  $('#tbMulai').onclick = () => {
    game.nama = $('#namaSiswa').value.trim();
    game.bukaSemua = $('#cekSemua').checked;
    audio.mulai();
    bermain = true;
    $('#judulLayar').hidden = true;
    ui.mulai();
    game.ubah();
  };

  let lalu = performance.now(), sejakSimpan = 0, putarJudul = 0;
  function putaran(kini) {
    const dt = Math.min(0.05, Math.max(0, (kini - lalu) / 1000));
    lalu = kini;
    if (bermain) {
      const sebelum = [pemain.x, pemain.z];
      pemain.update(dt, ui.masukanGerak());
      ui.jarakJalan += Math.hypot(pemain.x - sebelum[0], pemain.z - sebelum[1]);
      game.tick(dt);
      audio.siang = game.siang;
      ui.bingkai(dt);
      view.bingkai(dt, pemain, ui.target?.padat, ui.hantu);
      sejakSimpan += dt;
      if (sejakSimpan > 6 || (game.perluSimpan && sejakSimpan > 1.5)) { sejakSimpan = 0; simpan(); }
    } else {
      // pulau berputar pelan di belakang judul
      putarJudul += dt * 0.05;
      const a = 0.6 + putarJudul;
      view.bingkai(dt, { x: 48 + Math.sin(a) * 52, y: 36, z: 48 + Math.cos(a) * 52, yaw: a, pitch: -0.46, judul: true }, null, null);
    }
    requestAnimationFrame(putaran);
  }
  requestAnimationFrame(putaran);

  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') simpan(); });
  addEventListener('pagehide', simpan);
  new ResizeObserver(() => view.resize()).observe($('#layar'));

  // kait untuk uji otomatis
  window.__nusa = { game, view, ui, pemain, audio, simpan };
}

jalankan();
