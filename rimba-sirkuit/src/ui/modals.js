// Layar judul, menu, daftar misi, peta, rapor, dan bantuan.
import { h, ROBOT_SVG, starText } from './dom.js';
import { MISSIONS, SIDE_QUESTS } from '../logic/missions.js';
import { isUnlocked, sandboxUnlocked, buildReport, totalStars, newProgress } from '../logic/progress.js';

export class Modals {
  constructor(root, app) {
    this.root = root;
    this.app = app;
    this.current = null;
    root.addEventListener('pointerdown', (e) => {
      if (e.target === root && this.current !== 'title') this.close();
    });
  }

  show(name, content, cls = '') {
    this.current = name;
    this.root.replaceChildren(h('div', { class: `kotak ${cls}`, role: 'dialog', 'aria-modal': 'true' }, content));
    this.root.hidden = false;
    this.app.releasePointer();
    this.root.querySelector('button.utama, button')?.focus({ preventScroll: true });
  }

  close() {
    this.current = null;
    this.root.hidden = true;
    this.root.replaceChildren();
  }

  closeButton(label = 'Tutup') {
    return h('button', { type: 'button', class: 'utama', onclick: () => this.close() }, label);
  }

  title() {
    const p = this.app.game.progress;
    const resumed = Object.keys(p.done).length > 0 || p.intro;
    const level = (v, text) => h('label', {}, h('input', { type: 'radio', name: 'jenjang', value: v, checked: p.level === v, onchange: () => this.app.setLevel(v) }), text);
    this.show('title', [
      h('h2', { class: 'judul-besar' }, 'Rimba Sirkuit'),
      h('p', { class: 'byline' }, 'Gim dunia balok tentang logika. Dibuat oleh @mtamim.'),
      h('div', { class: 'kunang' }, h('span', { html: ROBOT_SVG }), h('p', {}, 'Badai semalam mematikan stasiun riset di tengah hutan hujan. Aku Kunang, robot pemandu. Kamu teknisi muda yang baru datang. Ayo nyalakan lagi, sirkuit demi sirkuit.')),
      h('div', { class: 'baris' }, h('span', {}, 'Jenjang:'), level('SMP', 'SMP'), level('SMA', 'SMA (tambah NAND, NOR, clock, memori)')),
      h('div', { class: 'baris' },
        h('label', {}, 'Nama ', h('input', { type: 'text', id: 'in-name', maxlength: 40, value: p.name, oninput: (e) => { p.name = e.target.value; this.app.save(); } })),
        h('label', {}, 'Kelas ', h('input', { type: 'text', id: 'in-class', maxlength: 12, size: 8, value: p.kelas, oninput: (e) => { p.kelas = e.target.value; this.app.save(); } }))),
      h('div', { class: 'baris' }, h('label', {}, h('input', { type: 'checkbox', checked: p.settings.lite, onchange: (e) => this.app.setLite(e.target.checked) }), 'Grafis ringan (untuk ponsel atau laptop lama)')),
      h('div', { class: 'baris' }, h('button', { type: 'button', class: 'utama', id: 'btn-start', onclick: () => this.app.begin() }, resumed ? 'Lanjutkan' : 'Mulai'), h('button', { type: 'button', onclick: () => this.help(true) }, 'Cara main')),
      this.app.canSave ? null : h('p', { class: 'byline' }, 'Peramban ini tidak mengizinkan penyimpanan, jadi progres akan hilang saat halaman ditutup.'),
    ], 'judul');
  }

  help(fromTitle = false) {
    const rows = [
      ['Jalan', 'W A S D atau tombol panah. Di layar sentuh: tuas kiri bawah.'],
      ['Melihat', 'Klik layar lalu gerakkan mouse, atau seret.'],
      ['Lompat', 'Spasi'],
      ['Meja rakit', 'V. Dari atas: klik untuk memasang, seret untuk menggelar kabel.'],
      ['Pasang', 'Klik kiri atau ketuk'],
      ['Cabut', 'Klik kanan, Q, atau alat Cabut'],
      ['Putar', 'R'],
      ['Pakai', 'E: saklar, pelat, sensor, lama penunda, mode memori'],
      ['Pilih komponen', 'Angka 1 sampai 9'],
      ['Urungkan', 'Z'],
      ['Inspeksi', 'I: tampilkan nilai 0 dan 1'],
      ['Jeda / langkah', 'P untuk jeda, titik (.) untuk satu langkah'],
      ['Uji sirkuit', 'T'],
    ];
    this.show('help', [
      h('h2', {}, 'Cara main'),
      h('dl', { class: 'kendali' }, rows.flatMap(([a, b]) => [h('dt', {}, a), h('dd', {}, b)])),
      h('h3', {}, 'Aturan sirkuit'),
      h('p', {}, 'Kabel menyala saat membawa 1. Keluaran gerbang ada di sisi bertanda panah, sisi lainnya masukan. Kaki yang tidak tersambung bernilai 0. Dua keluaran tidak boleh berbagi satu kabel. Sinyal butuh satu langkah untuk melewati tiap gerbang.'),
      h('div', { class: 'baris' }, fromTitle ? h('button', { type: 'button', class: 'utama', onclick: () => this.title() }, 'Kembali') : this.closeButton()),
    ]);
  }

  missions() {
    const p = this.app.game.progress;
    const item = (q) => {
      const open = isUnlocked(p, q.id);
      const d = p.done[q.id];
      return h('button', { type: 'button', 'data-quest': q.id, disabled: !open, onclick: () => { this.close(); this.app.goTo(q.id); } },
        h('b', {}, q.num ? String(q.num) : '+'),
        h('span', {}, q.title, h('small', {}, open ? q.place : q.sma && p.level !== 'SMA' ? 'Khusus jenjang SMA' : 'Terkunci')),
        h('span', { class: 'bintang' }, d ? starText(d.stars) : ''));
    };
    this.show('missions', [
      h('h2', {}, 'Misi'),
      h('p', { class: 'byline' }, `Bintang terkumpul: ${totalStars(p)}. Pilih misi untuk langsung pergi ke lokasinya.`),
      h('div', { class: 'daftar-misi' }, MISSIONS.map(item)),
      h('h3', {}, 'Side quest'),
      h('div', { class: 'daftar-misi' }, SIDE_QUESTS.map(item)),
      h('div', { class: 'baris' }, this.closeButton()),
    ]);
  }

  map() {
    const canvas = h('canvas', { id: 'bigmap', width: 512, height: 512 });
    this.show('map', [h('h2', {}, 'Peta hutan'), canvas, h('p', { class: 'byline' }, 'Belah ketupat kuning: misi aktif. Hijau: selesai. Putih: terbuka. Kelabu: terkunci. Panah merah: kamu.'), h('div', { class: 'baris' }, this.closeButton())]);
    this.app.minimap.draw(canvas, this.app.player, this.app.active, true);
  }

  menu() {
    const app = this.app;
    const p = app.game.progress;
    const toggle = (id, label, checked, fn) => h('div', { class: 'baris' }, h('label', {}, h('input', { type: 'checkbox', id, checked, onchange: (e) => fn(e.target.checked) }), label));
    const act = (text, fn, id) => h('button', { type: 'button', id, onclick: () => { this.close(); fn(); } }, text);
    let confirmReset = false;
    this.show('menu', [
      h('h2', {}, 'Menu'),
      h('div', { class: 'baris' }, h('span', {}, 'Jenjang:'), ['SMP', 'SMA'].map((v) => h('label', {}, h('input', { type: 'radio', name: 'jenjang-menu', value: v, checked: p.level === v, onchange: () => app.setLevel(v) }), v))),
      toggle('set-music', 'Musik dan suara hutan', p.settings.music, (v) => app.setSetting('music', v)),
      toggle('set-sound', 'Efek suara', p.settings.sound, (v) => app.setSetting('sound', v)),
      toggle('set-lite', 'Grafis ringan', p.settings.lite, (v) => app.setLite(v)),
      toggle('set-teacher', 'Mode guru: buka semua misi', p.teacher, (v) => app.setTeacher(v)),
      h('div', { class: 'baris' },
        h('button', { type: 'button', id: 'btn-sandbox', disabled: !sandboxUnlocked(p), onclick: () => { this.close(); app.openSandbox(); } }, sandboxUnlocked(p) ? 'Mode bebas' : 'Mode bebas (selesaikan misi 3)'),
        h('button', { type: 'button', id: 'btn-report', onclick: () => this.report() }, 'Rapor'),
        act('Peta', () => this.map()),
        h('button', { type: 'button', onclick: () => this.help() }, 'Cara main')),
      h('div', { class: 'baris' },
        act('Lompat ke malam', () => app.setTime(0.9), 'btn-night'),
        act('Lompat ke pagi', () => app.setTime(0.32), 'btn-day'),
        act('Kembali ke titik awal', () => app.respawn()),
        act('Pulihkan balok dunia', () => app.restoreWorld())),
      h('div', { class: 'baris' }, h('button', {
        type: 'button', onclick: (e) => {
          if (!confirmReset) { confirmReset = true; e.target.textContent = 'Yakin? Tekan sekali lagi untuk menghapus semua progres'; return; }
          app.eraseProgress(newProgress());
        },
      }, 'Hapus progres')),
      h('div', { class: 'baris' }, this.closeButton('Kembali bermain')),
    ]);
  }

  report() {
    const p = this.app.game.progress;
    const area = h('textarea', { id: 'rapor', readonly: true, 'aria-label': 'Isi rapor' });
    const fill = () => { area.value = buildReport(p); };
    const status = h('span', { id: 'status-salin', role: 'status' });
    const copy = async () => {
      let ok = false;
      try {
        await navigator.clipboard.writeText(area.value);
        ok = true;
      } catch {
        area.select();
        try { ok = document.execCommand('copy'); } catch { ok = false; }
      }
      status.textContent = ok ? 'Rapor disalin.' : 'Tidak bisa menyalin otomatis. Teks sudah dipilih, tekan Ctrl+C.';
    };
    this.show('report', [
      h('h2', {}, 'Rapor untuk guru'),
      h('div', { class: 'baris' },
        h('label', {}, 'Nama ', h('input', { type: 'text', maxlength: 40, value: p.name, oninput: (e) => { p.name = e.target.value; fill(); this.app.save(); } })),
        h('label', {}, 'Kelas ', h('input', { type: 'text', maxlength: 12, size: 8, value: p.kelas, oninput: (e) => { p.kelas = e.target.value; fill(); this.app.save(); } }))),
      area,
      h('div', { class: 'baris' }, h('button', { type: 'button', class: 'utama', id: 'btn-copy', onclick: copy }, 'Salin rapor'), h('button', { type: 'button', onclick: () => this.close() }, 'Tutup'), status),
    ]);
    fill();
  }
}
