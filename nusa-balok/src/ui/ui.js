// HUD, kontrol (keyboard, mouse, sentuh), panel, tutorial, dan penargetan.
import * as THREE from 'three';
import { B, BLOK, BERARAH, blokDari, namaItem, warnaItem } from '../logic/blocks.js';
import { TEMPAT } from '../logic/generate.js';
import { misiDari, SIDE } from '../logic/missions.js';
import { bidik, JANGKAUAN } from '../view/player.js';
import { ikonBalok } from '../view/textures.js';
import { buatPanel, esc } from './panels.js';

const $ = (s) => document.querySelector(s);

const TUTORIAL = [
  { teks: 'Halo! Aku Jali. Lihat sekelilingmu: gerakkan mouse (klik layar dulu) atau usap layar.', syarat: (u) => u.putaran > 1.2 },
  { teks: 'Sekarang berjalanlah: W A S D atau tongkat di kiri bawah. Spasi atau Lompat untuk melompat.', syarat: (u) => u.jarakJalan > 4 },
  { teks: 'Coba gali sedikit pasir, tanah, atau daun: klik kiri atau tombol Gali.', syarat: (u) => u.sudah.gali },
  { teks: 'Pasang lagi: pilih balok di bilah bawah, lalu klik kanan atau tombol Pasang.', syarat: (u) => u.sudah.pasang },
  { teks: 'Nyalakan Periksa (F) dan bidik sebuah balok untuk melihat sifatnya.', syarat: (u) => u.sudah.periksa },
  { teks: 'Buka misi lewat papan di atas layar. Tebak dulu, baru buktikan!', syarat: (u) => u.sudah.misi },
];

export class UI {
  constructor({ game, view, pemain, audio, opsi, simpan, hapusSimpanan }) {
    Object.assign(this, { game, view, pemain, audio, opsi, simpan, hapusSimpanan });
    this.panel = null;
    this.dipilih = null;
    this.target = null;
    this.hantu = null;
    this.periksaAktif = false;
    this.tombol = new Set();
    this.joy = { x: 0, y: 0 };
    this.lompatSentuh = false;
    this.sudah = {};
    this.putaran = 0;
    this.jarakJalan = 0;
    this.pukul = null;
    this.tahan = null;
    this.ikonCache = new Map();
    this.pesanJali = null;
    this.detakHud = 0;
    this.detakRobot = 0;
    this.aktif = false;
    this.P = buatPanel(this);
    this.pasangPeristiwa();
    this.pasangKontrol();
    this.peta = $('#minimap').getContext('2d');
    this.petaDasar = document.createElement('canvas');
    this.petaDasar.width = this.petaDasar.height = 96;
    this.petaKotor = true;
    if (matchMedia('(pointer: coarse)').matches) document.body.classList.add('sentuh');
    this.segarkanHud();
  }

  ikon(k) {
    if (!this.ikonCache.has(k)) {
      const b = blokDari(k);
      const id = b ? b.id : k === 'robot' ? k : null;
      this.ikonCache.set(k, id !== null ? `<img alt="" src="${ikonBalok(this.view.kanvasTekstur, id)}">`
        : `<span class="titik" style="background:${warnaItem(k)}"></span>`);
    }
    return this.ikonCache.get(k);
  }

  mulai() {
    this.aktif = true;
    $('#hud').hidden = false;
    this.view.resize();
    this.tampilkanJali();
  }

  // ---------- panel ----------
  buka(nama) {
    this.panel = nama;
    if (document.pointerLockElement) document.exitPointerLock();
    this.periksaAktif = nama === 'periksa';
    if (nama === 'misi') this.sudah.misi = true;
    if (nama === 'periksa') this.sudah.periksa = true;
    $('#panel').hidden = false;
    this.gulirAtas();
    this.segarkan();
    this.view.resize();
    this.segarkanHud();
  }
  tutup() {
    this.panel = null;
    this.periksaAktif = false;
    $('#panel').hidden = true;
    this.view.resize();
    this.segarkanHud();
  }
  alih(nama) { if (this.panel === nama) this.tutup(); else this.buka(nama); }
  bukaPompa(pos) {
    this.P.s.posPompa = pos;
    this.P.s.hasilPompa = null;
    this.buka('pompa');
  }
  gulirAtas() { $('#isiPanel').scrollTop = 0; }
  segarkan() {
    if (!this.panel) return;
    const p = this.P[this.panel];
    const isi = $('#isiPanel');
    // jangan mengganti isi saat pemain sedang mengetik atau memilih
    const fokus = document.activeElement;
    if (fokus && isi.contains(fokus) && (fokus.matches('input[type=text]') || fokus.matches('select'))) return;
    const gulir = isi.scrollTop;
    $('#judulPanel').textContent = p.judul();
    const html = p.isi();
    if (html !== this.htmlLama || !isi.firstChild) { isi.innerHTML = html; this.htmlLama = html; }
    isi.scrollTop = gulir;
  }

  pasangPeristiwa() {
    const jalankan = (nama, v) => {
      const f = this.P[this.panel]?.aksi[nama];
      if (!f) return;
      this.audio.mulai();
      f(v);
      this.segarkan();
      this.segarkanHud();
    };
    const isi = $('#isiPanel');
    isi.addEventListener('click', (e) => {
      const el = e.target.closest('[data-a]');
      if (el && !el.disabled) jalankan(el.dataset.a, el.dataset.v);
    });
    isi.addEventListener('change', (e) => {
      if (e.target.dataset.ubah) { e.target.blur(); jalankan(e.target.dataset.ubah + '_ubah', e.target.value); }
    });
    isi.addEventListener('input', (e) => {
      if (e.target.dataset.ketik) this.P[this.panel]?.aksi[e.target.dataset.ketik + '_ketik']?.(e.target.value);
    });
    $('#tutup').addEventListener('click', () => this.tutup());
    for (const b of document.querySelectorAll('[data-buka]')) {
      b.addEventListener('click', () => { this.audio.mulai(); this.audio.bunyi('klik'); this.alih(b.dataset.buka); b.blur(); });
    }
    $('#tbPeriksa').addEventListener('click', (e) => { this.alih('periksa'); e.currentTarget.blur(); });
    $('#hotbar').addEventListener('click', (e) => {
      const el = e.target.closest('.slot');
      if (el) this.pilihBenda(el.dataset.k || null);
    });
    $('#aksiKonteks').addEventListener('click', (e) => {
      const el = e.target.closest('[data-k]');
      if (el) this.konteks(el.dataset.k);
    });

    this.game.on((jenis, d) => {
      if (jenis === 'kabar') { this.pesan(d.teks, d.nada); if (d.nada === 'gagal') this.audio.bunyi('gagal'); }
      else if (jenis === 'ubah') { this.petaKotor = true; this.perluSegar = true; }
      else if (jenis === 'gali') { this.sudah.gali = true; this.audio.bunyi('gali'); this.view.serpihan(d.x, d.y, d.z, d.id); this.petaKotor = true; }
      else if (jenis === 'pasang') { this.sudah.pasang = true; this.audio.bunyi('pasang'); this.petaKotor = true; }
      else if (jenis === 'runtuh') { this.audio.bunyi('runtuh'); this.view.jatuhkan(d.runtuh); this.petaKotor = true; }
      else if (jenis === 'cebur') this.audio.bunyi('cebur');
      else if (jenis === 'duniaBaru') { this.view.semuaKotor(); this.view.hentikanUjiRakit(); this.petaKotor = true; }
      else if (jenis === 'selesai') this.rayakan(d);
    });
  }

  rayakan({ id, bintang }) {
    const m = misiDari(id);
    this.audio.bunyi('baik');
    this.pesan(`Misi selesai: ${m.judul} ${'★'.repeat(bintang)}${'☆'.repeat(3 - bintang)}`, 'baik');
    let tambahan = '';
    if (id === 'm3') tambahan = ' Mode bebas sekarang terbuka di Menu.';
    this.katakan(`Hebat! “${m.judul}” berhasil.${tambahan} Buka Misi untuk melihat pembahasan.`);
  }

  pesan(teks, nada = 'info') {
    const k = $('#kabar');
    if (k.lastChild?.textContent === teks) return;
    const el = document.createElement('div');
    el.className = 'pesan ' + nada;
    el.textContent = teks;
    k.append(el);
    while (k.children.length > 3) k.firstChild.remove();
    setTimeout(() => el.remove(), Math.min(7000, 2600 + teks.length * 35));
  }

  // ---------- Jali ----------
  katakan(teks) {
    this.pesanJali = { teks, sisa: 12 };
    this.audio.bunyi('kicau');
    this.tampilkanJali();
  }
  tampilkanJali() {
    const el = $('#jali');
    const tut = TUTORIAL[this.game.tutorial];
    const teks = this.pesanJali?.teks || tut?.teks;
    el.hidden = !teks;
    if (!teks) return;
    el.innerHTML = `<b>Jali</b>${esc(teks)}<div class="baris">${this.pesanJali ? '<button data-j="tutup">Baik</button>' : '<button data-j="lewati">Lewati tutorial</button>'}</div>`;
    el.querySelector('button').onclick = (e) => {
      if (e.target.dataset.j === 'tutup') this.pesanJali = null;
      else this.game.tutorial = TUTORIAL.length;
      this.tampilkanJali();
    };
  }

  // ---------- hotbar ----------
  daftarHotbar() {
    const k = Object.entries(this.game.tas).filter(([k, n]) => n > 0 && (k === 'robot' || (blokDari(k) && k !== 'air'))).map(([k]) => k);
    if (this.game.bebas) return ['tanah', 'pasir', 'batu', 'kayu', 'daun', 'liat', 'bata', 'kaca', 'arang', 'bijih', 'logam', 'kabel', 'lampu', 'bibit', 'kincir', 'panel', 'pompa', 'sensorCahaya', 'sensorKapal', 'gerbangDan', 'gerbangAtau', 'gerbangTidak', 'robot'];
    return k;
  }
  pilihBenda(k) {
    if (k && !this.daftarHotbar().includes(k)) return;
    this.dipilih = k;
    this.segarkanHud();
    this.segarkan();
  }
  segarkanHud() {
    const daftar = this.daftarHotbar();
    if (this.dipilih && !daftar.includes(this.dipilih)) this.dipilih = null;
    const alat = this.game.alat;
    const slot = [`<button class="slot ${this.dipilih ? '' : 'aktif'}" data-k="" title="${alat ? 'Beliung' : 'Tangan'}"><span class="k">1</span>${alat ? '<svg viewBox="0 0 24 24" width="32" height="32" fill="none" stroke-linecap="round"><path d="M6 19L16 7" stroke="#d9a866" stroke-width="3"/><path d="M8 4c5-2 10 1 12 8" stroke="' + warnaItem(alat.kepala) + '" stroke-width="4"/></svg>' : '<svg viewBox="0 0 24 24" width="30" height="30" fill="#f0c9a0"><path d="M7 12V6a1.4 1.4 0 012.8 0v4V4.4a1.4 1.4 0 012.8 0V10V5a1.4 1.4 0 012.8 0v6V8a1.4 1.4 0 012.8 0v7c0 4-2.5 6.5-6 6.5-3 0-4.4-1.5-6-4L3.5 13.8c-.7-1.200.9-2.4 1.9-1.300z"/></svg>'}</button>`];
    daftar.forEach((k, i) => slot.push(`<button class="slot ${this.dipilih === k ? 'aktif' : ''}" data-k="${k}" title="${esc(namaItem(k))}">${i < 8 ? `<span class="k">${i + 2}</span>` : ''}${this.ikon(k)}<span class="n">${this.game.bebas ? '' : this.game.tas[k]}</span></button>`));
    const html = slot.join('');
    if (html !== this.htmlHotbar) {
      $('#hotbar').innerHTML = html;
      this.htmlHotbar = html;
      $('#hotbar .aktif')?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    }
    const m = misiDari(this.game.misiAktif);
    const st = this.game.misi[m.id];
    $('#misiChip').textContent = this.game.bebas ? 'Mode bebas' : `${m.id === 'robot' ? 'Bonus' : 'Misi ' + m.no}: ${m.judul.replace('Bonus: ', '')}${st?.selesai ? ' ✓' : ''}`;
    $('#tbPeriksa').classList.toggle('aktif', this.periksaAktif);
  }

  // ---------- bidikan ----------
  sinar(ndc = null) {
    if (ndc) {
      const c = this.view.camera;
      const v = new THREE.Vector3(ndc[0], ndc[1], 0.5).unproject(c).sub(c.position).normalize();
      return { asal: c.position.toArray(), arah: v.toArray() };
    }
    return { asal: this.pemain.mata(), arah: this.pemain.arahPandang() };
  }
  bidikan(ndc = null) {
    const { asal, arah } = this.sinar(ndc);
    const jauh = ndc && this.pemain.kameraLuar ? JANGKAUAN + 5 : JANGKAUAN;
    return { ...bidik(this.game.dunia, asal, arah, jauh), asal, arah };
  }
  // Sel tempat balok akan dipasang, termasuk bantuan menjulurkan jembatan dari tepi.
  selPasang(t, pakaiBantuan = true) {
    const p = this.pemain;
    const w = this.game.dunia;
    let sel = null;
    const depan = t.padat?.depan;
    if (t.air) sel = { x: t.air.x, y: t.air.y, z: t.air.z };
    else if (t.padat && depan) sel = { x: depan[0], y: depan[1], z: depan[2] };
    if (t.padat && (t.padat.id === B.BIBIT || t.padat.id === B.PADI)) sel = null;
    if (pakaiBantuan && p.pitch < -0.2 && p.pitch > -1.15) {
      const lantai = Math.floor(p.y - 0.5);
      const dx = -Math.sin(p.yaw), dz = -Math.cos(p.yaw);
      const [ax, az] = Math.abs(dx) > Math.abs(dz) ? [Math.sign(dx), 0] : [0, Math.sign(dz)];
      const bx = Math.floor(p.x), bz = Math.floor(p.z);
      // jurang: udara di tingkat lantai dan tidak ada tumpuan dua balok di bawahnya (air bukan jurang)
      const jurang = (x, z) => w.get(x, lantai, z) === B.UDARA && !w.padat(x, lantai - 1, z) && !w.padat(x, lantai - 2, z);
      if (w.padat(bx, lantai, bz)) {
        const k = [1, 2, 3].find((n) => jurang(bx + ax * n, bz + az * n));
        const diSeberang = k && (!sel || (sel.y <= lantai && (sel.x - bx) * ax + (sel.z - bz) * az >= k));
        if (diSeberang) sel = { x: bx + ax * k, y: lantai, z: bz + az * k, bantuan: true };
        else if (sel && sel.y === lantai + 1 && t.padat?.y === lantai && !w.padat(sel.x, lantai - 1, sel.z)) {
          // yang dibidik sisi atas geladak gantung dekat ujungnya: julurkan, jangan menumpuk.
          // Balok di daratan atau di atas menara tidak kena, jadi tetap bisa menaruh benda di atasnya.
          const n = [1, 2].find((i) => jurang(sel.x + ax * i, sel.z + az * i));
          if (n) sel = { x: sel.x + ax * n, y: lantai, z: sel.z + az * n, bantuan: true };
        }
      }
    }
    if (sel && p.menempati(sel.x, sel.y, sel.z) && this.dipilih && blokDari(this.dipilih)?.padat) return null;
    return sel;
  }
  arahPemain() {
    const dx = -Math.sin(this.pemain.yaw), dz = -Math.cos(this.pemain.yaw);
    if (Math.abs(dx) > Math.abs(dz)) return dx > 0 ? 0 : 2;
    return dz > 0 ? 1 : 3;
  }

  // ---------- aksi ----------
  aksiGali(ndc = null) {
    this.audio.mulai();
    const t = this.bidikan(ndc);
    const s = t.padat || t.air;
    if (!s) return;
    const cek = this.game.cekGali(s.x, s.y, s.z);
    if (!cek.bisa) { if (cek.pesan) this.pesan(cek.pesan, 'gagal'); return; }
    if (cek.pukulan > 1) {
      const k = `${s.x},${s.y},${s.z}`;
      this.pukul = this.pukul?.k === k ? { k, n: this.pukul.n + 1 } : { k, n: 1 };
      if (this.pukul.n < cek.pukulan) {
        this.audio.bunyi('pasang');
        this.view.serpihan(s.x, s.y, s.z, s.id, 3);
        this.label = `${BLOK[s.id].nama} keras: ${this.pukul.n}/${cek.pukulan}`;
        return;
      }
    }
    this.pukul = null;
    this.game.gali(s.x, s.y, s.z);
    this.segarkanHud();
  }
  aksiPasang(ndc = null) {
    this.audio.mulai();
    const t = this.bidikan(ndc);
    if (t.padat && !this.dipilih && this.bisaDipakai(t)) return this.aksiPakai(ndc);
    if (!this.dipilih) { this.pesan('Pilih dulu balok di bilah bawah.'); return; }
    const sel = this.selPasang(t, !ndc);
    if (!sel) return;
    if (this.dipilih === 'robot') {
      if (this.game.taruhRobot(sel.x, sel.y, sel.z, this.arahPemain())) this.buka('robot');
      else this.pesan('Robot perlu tempat kosong di darat.', 'gagal');
    } else this.game.pasang(sel.x, sel.y, sel.z, this.dipilih, this.arahPemain());
    this.segarkanHud();
  }

  // Benda yang sedang dibidik dan bisa dipakai.
  bisaDipakai(t) {
    const g = this.game;
    if (g.bot) {
      const { asal, arah } = t;
      const p = [g.bot.x + 0.5 - asal[0], g.bot.y + 0.5 - asal[1], g.bot.z + 0.5 - asal[2]];
      const maju = p[0] * arah[0] + p[1] * arah[1] + p[2] * arah[2];
      if (maju > 0 && maju < JANGKAUAN && Math.hypot(...p.map((v, i) => v - arah[i] * maju)) < 0.6) return { nama: 'Program robot', f: () => this.buka('robot') };
    }
    const b = t.padat;
    if (!b) return null;
    if (b.id === B.MEJA) return { nama: 'Pakai meja percobaan', f: () => this.buka('meja') };
    if (b.id === B.POMPA) return { nama: 'Pakai pompa', f: () => this.bukaPompa([b.x, b.y, b.z]) };
    if (BERARAH.has(b.id)) return { nama: 'Putar gerbang', f: () => { this.game.putarGerbang(b.x, b.y, b.z); this.audio.bunyi('pasang'); } };
    const M = TEMPAT.mercusuar;
    if ([B.LAMPU, B.S_CAHAYA, B.S_KAPAL].includes(b.id) && Math.hypot(b.x - M.x, b.z - M.z) < 8) return { nama: 'Uji mercusuar', f: () => this.buka('mercusuar') };
    return null;
  }
  aksiPakai(ndc = null) {
    this.audio.mulai();
    const t = this.bidikan(ndc);
    const a = this.bisaDipakai(t);
    if (a) return a.f();
    const j = this.view.jali.position;
    const { asal, arah } = t;
    const p = [j.x - asal[0], j.y - asal[1], j.z - asal[2]];
    const maju = p[0] * arah[0] + p[1] * arah[1] + p[2] * arah[2];
    if (maju > 0 && Math.hypot(...p.map((v, i) => v - arah[i] * maju)) < 0.7) {
      const m = misiDari(this.game.misiAktif);
      this.katakan(m.petunjuk[0]);
      this.game.petunjuk[m.id] = Math.max(1, this.game.petunjuk[m.id] || 0);
    }
    return null;
  }
  konteks(k) {
    this.audio.mulai();
    if (k === 'pakai') this.aksiPakai();
    else if (k === 'rakit') this.buka('misi');
    else if (k === 'lampu') this.buka('mercusuar');
  }
  segarkanKonteks() {
    const t = this.target;
    const p = this.pemain;
    const b = [];
    const a = t && this.bisaDipakai(t);
    if (a) b.push(['pakai', a.nama]);
    const z = TEMPAT.zonaRakit;
    if (!this.panel && this.game.misiAktif === 'm2' && p.x > z.x0 - 8 && p.x < z.x1 + 4 && p.z > z.z0 - 4 && p.z < z.z1 + 4) b.push(['rakit', 'Uji rakit']);
    const M = TEMPAT.mercusuar;
    if (!this.panel && this.game.misiAktif === 'm6' && Math.hypot(p.x - M.x, p.z - M.z) < 9 && (!a || a.nama === 'Putar gerbang')) b.push(['lampu', 'Uji mercusuar']);
    const html = b.map(([k, n]) => `<button data-k="${k}">${esc(n)}</button>`).join('');
    if (html !== this.htmlKonteks) { $('#aksiKonteks').innerHTML = html; this.htmlKonteks = html; }
  }

  // ---------- kontrol ----------
  pasangKontrol() {
    const kanvas = this.view.renderer.domElement;
    addEventListener('keydown', (e) => {
      if (!this.aktif) return;
      if (e.target.matches('input[type=text], textarea, select')) { if (e.key === 'Escape') e.target.blur(); return; }
      const k = e.key.toLowerCase();
      if ([' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'tab'].includes(k)) e.preventDefault();
      this.tombol.add(k);
      if (e.repeat) return;
      this.audio.mulai();
      if (k === 'escape') this.tutup();
      else if (k === 'i' || k === 'tab') this.alih('tas');
      else if (k === 'b') this.alih('buku');
      else if (k === 'm') this.alih('menu');
      else if (k === 'h' || k === 'j') this.alih('misi');
      else if (k === 'f') this.alih('periksa');
      else if (k === 'e') this.aksiPakai();
      else if (k === 'z') { this.game.urungkan(); this.segarkanHud(); }
      else if (k === 'v') this.pemain.kameraLuar = !this.pemain.kameraLuar;
      else if (k === 'q') this.aksiGali();
      else if (k === 'r') this.aksiPasang();
      else if (/^[1-9]$/.test(k)) this.pilihBenda(k === '1' ? null : this.daftarHotbar()[Number(k) - 2] || null);
    });
    addEventListener('keyup', (e) => this.tombol.delete(e.key.toLowerCase()));
    addEventListener('blur', () => { this.tombol.clear(); this.tahan = null; });
    kanvas.addEventListener('wheel', (e) => {
      const d = [null, ...this.daftarHotbar()];
      const i = d.indexOf(this.dipilih);
      this.pilihBenda(d[(i + (e.deltaY > 0 ? 1 : -1) + d.length) % d.length]);
    }, { passive: true });
    kanvas.addEventListener('contextmenu', (e) => e.preventDefault());

    const putar = (dx, dy, k) => {
      this.pemain.yaw -= dx * k;
      this.pemain.pitch = Math.max(-1.55, Math.min(1.55, this.pemain.pitch - dy * k));
      this.putaran += Math.abs(dx * k) + Math.abs(dy * k);
    };
    // mouse terkunci
    addEventListener('mousemove', (e) => { if (document.pointerLockElement === kanvas) putar(e.movementX, e.movementY, 0.0024); });
    let seret = null;
    kanvas.addEventListener('pointerdown', (e) => {
      this.audio.mulai();
      if (document.activeElement?.blur) document.activeElement.blur();
      if (e.pointerType === 'mouse') {
        if (document.pointerLockElement === kanvas) {
          if (e.button === 0) { this.aksiGali(); this.tahan = { f: () => this.aksiGali(), t: 0.3 }; }
          else if (e.button === 2) this.aksiPasang();
          return;
        }
      } else document.body.classList.add('sentuh');
      seret = { id: e.pointerId, x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, t: performance.now(), geser: 0, tombol: e.button, tipe: e.pointerType };
      try { kanvas.setPointerCapture(e.pointerId); } catch { /* penunjuk sudah lepas */ }
    });
    kanvas.addEventListener('pointermove', (e) => {
      if (!seret || e.pointerId !== seret.id) return;
      const dx = e.clientX - seret.x, dy = e.clientY - seret.y;
      seret.x = e.clientX; seret.y = e.clientY;
      seret.geser = Math.max(seret.geser, Math.hypot(e.clientX - seret.x0, e.clientY - seret.y0));
      putar(dx, dy, seret.tipe === 'mouse' ? 0.0045 : 0.0058);
    });
    const lepas = (e) => {
      this.tahan = null;
      if (!seret || e.pointerId !== seret.id) return;
      const s = seret;
      seret = null;
      if (e.type === 'pointercancel' || s.geser > 9) return;
      const lama = performance.now() - s.t;
      const r = kanvas.getBoundingClientRect();
      const ndc = [((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1];
      if (s.tipe === 'mouse') {
        // klik pertama mengunci penunjuk; bila tidak bisa, klik langsung bertindak
        if (kanvas.requestPointerLock && !this.gagalKunci) {
          Promise.resolve(kanvas.requestPointerLock()).catch(() => { this.gagalKunci = true; });
        } else if (s.tombol === 2) this.aksiPasang(ndc);
        else this.aksiGali(ndc);
      } else if (lama > 450) this.aksiGali(ndc);
      else {
        const t = this.bidikan(ndc);
        if (this.bisaDipakai(t)) this.aksiPakai(ndc);
        else if (this.dipilih) this.aksiPasang(ndc);
        else this.aksiGali(ndc);
      }
    };
    kanvas.addEventListener('pointerup', lepas);
    kanvas.addEventListener('pointercancel', lepas);
    addEventListener('pointerup', () => { this.tahan = null; });
    document.addEventListener('pointerlockerror', () => { this.gagalKunci = true; });

    // tongkat
    const joy = $('#joy'), pusat = joy.firstElementChild;
    let jid = null;
    const gerakJoy = (e) => {
      const r = joy.getBoundingClientRect();
      let x = (e.clientX - r.left - r.width / 2) / (r.width / 2), y = (e.clientY - r.top - r.height / 2) / (r.height / 2);
      const p = Math.hypot(x, y);
      if (p > 1) { x /= p; y /= p; }
      this.joy = { x, y };
      pusat.style.transform = `translate(${x * r.width * 0.3}px, ${y * r.height * 0.3}px)`;
    };
    const lepasJoy = (e) => { if (e.pointerId === jid) { jid = null; this.joy = { x: 0, y: 0 }; pusat.style.transform = ''; } };
    joy.addEventListener('pointerdown', (e) => { this.audio.mulai(); jid = e.pointerId; try { joy.setPointerCapture(jid); } catch { /* lepas */ } gerakJoy(e); });
    joy.addEventListener('pointermove', (e) => { if (e.pointerId === jid) gerakJoy(e); });
    joy.addEventListener('pointerup', lepasJoy);
    joy.addEventListener('pointercancel', lepasJoy);

    for (const b of document.querySelectorAll('[data-sentuh]')) {
      const a = b.dataset.sentuh;
      b.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        this.audio.mulai();
        b.classList.add('tekan');
        if (a === 'lompat') this.lompatSentuh = true;
        else if (a === 'gali') { this.aksiGali(); this.tahan = { f: () => this.aksiGali(), t: 0.35 }; }
        else if (a === 'pasang') this.aksiPasang();
        else if (a === 'pakai') this.aksiPakai();
        else if (a === 'urungkan') { this.game.urungkan(); this.segarkanHud(); }
      });
      const usai = () => { b.classList.remove('tekan'); if (a === 'lompat') this.lompatSentuh = false; if (a === 'gali') this.tahan = null; };
      b.addEventListener('pointerup', usai);
      b.addEventListener('pointercancel', usai);
      b.addEventListener('pointerleave', usai);
    }
    addEventListener('resize', () => this.view.resize());
  }

  masukanGerak() {
    const t = this.tombol;
    const maju = (t.has('w') || t.has('arrowup') ? 1 : 0) - (t.has('s') || t.has('arrowdown') ? 1 : 0) - this.joy.y;
    const samping = (t.has('d') || t.has('arrowright') ? 1 : 0) - (t.has('a') || t.has('arrowleft') ? 1 : 0) + this.joy.x;
    return { maju, samping, lompat: t.has(' ') || this.lompatSentuh };
  }

  // ---------- peta mini ----------
  gambarPetaDasar() {
    const w = this.game.dunia;
    const g = this.petaDasar.getContext('2d');
    const img = g.createImageData(96, 96);
    for (let z = 0; z < 96; z++) for (let x = 0; x < 96; x++) {
      const y = w.atas(x, z);
      const id = w.get(x, y, z);
      let h = id === B.TANAH ? '#5f9e48' : BLOK[id].warna;
      if (id === B.AIR) h = '#1d86a8';
      const k = id === B.AIR ? 1 : 0.72 + Math.max(0, y - 6) * 0.035;
      const i = (x + z * 96) * 4;
      for (let c = 0; c < 3; c++) img.data[i + c] = Math.min(255, parseInt(h.slice(1 + c * 2, 3 + c * 2), 16) * k);
      img.data[i + 3] = 255;
    }
    g.putImageData(img, 0, 0);
    this.petaKotor = false;
  }
  gambarPeta() {
    if (this.petaKotor) this.gambarPetaDasar();
    const g = this.peta, p = this.pemain;
    g.drawImage(this.petaDasar, 0, 0);
    const m = misiDari(this.game.misiAktif);
    if (!this.game.bebas && !this.game.misi[m.id]?.selesai) {
      g.fillStyle = '#ffd23f'; g.strokeStyle = '#5a3d00'; g.lineWidth = 1.5;
      // penanda di luar lingkaran peta ditarik ke tepinya
      let dx = m.penanda.x - 48, dz = m.penanda.z - 48;
      const r = Math.hypot(dx, dz);
      if (r > 43) { dx *= 43 / r; dz *= 43 / r; }
      g.beginPath(); g.moveTo(48 + dx, 43 + dz); g.lineTo(52 + dx, 48 + dz); g.lineTo(48 + dx, 53 + dz); g.lineTo(44 + dx, 48 + dz); g.closePath(); g.fill(); g.stroke();
    }
    const j = this.view.jali.position;
    g.fillStyle = '#fff'; g.fillRect(j.x - 1, j.z - 1, 2.5, 2.5);
    if (this.game.bot) { g.fillStyle = '#d98a4b'; g.fillRect(this.game.bot.x - 1, this.game.bot.z - 1, 3, 3); }
    g.save();
    g.translate(p.x, p.z);
    g.rotate(-p.yaw);
    g.fillStyle = '#ff4d6d'; g.strokeStyle = '#fff'; g.lineWidth = 1;
    g.beginPath(); g.moveTo(0, -5.5); g.lineTo(3.8, 4); g.lineTo(0, 2); g.lineTo(-3.8, 4); g.closePath(); g.fill(); g.stroke();
    g.restore();
    const menit = Math.floor((this.game.waktu % 600) < 360 ? 360 + ((this.game.waktu % 600) / 360) * 720 : 1080 + (((this.game.waktu % 600) - 360) / 240) * 720) % 1440;
    $('#jam').textContent = `${this.game.siang ? '☀' : '☾'} ${String(Math.floor(menit / 60)).padStart(2, '0')}.${String(Math.floor(menit % 60)).padStart(2, '0')}`;
  }

  // ---------- tiap bingkai ----------
  bingkai(dt) {
    this.target = this.bidikan();
    this.hantu = this.dipilih && !this.view.animasiRakit ? this.selPasang(this.target) : null;
    if (this.tahan) {
      this.tahan.t -= dt;
      if (this.tahan.t <= 0) { this.tahan.t = 0.24; this.tahan.f(); }
    }
    const t = this.target.padat || (this.periksaAktif ? this.target.air : null);
    const kunci = t ? `${t.x},${t.y},${t.z},${t.id}` : '';
    if (kunci !== this.kunciLabel) { this.kunciLabel = kunci; this.label = null; if (this.periksaAktif) this.perluSegar = true; }
    const teks = this.label || (t ? BLOK[t.id].nama : '');
    const el = $('#labelBidik');
    if (el.textContent !== teks) el.textContent = teks;

    if (this.pesanJali && (this.pesanJali.sisa -= dt) <= 0) { this.pesanJali = null; this.tampilkanJali(); }
    const tut = TUTORIAL[this.game.tutorial];
    if (tut && tut.syarat(this)) { this.game.tutorial++; this.sudah = {}; this.game.perluSimpan = true; this.tampilkanJali(); this.audio.bunyi('kicau'); }

    this.detakRobot -= dt;
    if (this.detakRobot <= 0 && this.P.s.langkahRobot) {
      this.detakRobot = 0.35;
      this.P.robot.detak();
      this.perluSegar = true;
      this.petaKotor = true;
    }

    this.detakHud -= dt;
    if (this.detakHud <= 0) {
      this.detakHud = 0.2;
      this.segarkanHud();
      this.segarkanKonteks();
      this.gambarPeta();
      // panel dengan angka yang berubah seiring waktu
      this.detakPanel = (this.detakPanel || 0) + 1;
      if (this.perluSegar || (['periksa', 'pompa'].includes(this.panel) && this.detakPanel % 5 === 0)) { this.perluSegar = false; this.segarkan(); }
    }
  }
}

export { SIDE };
