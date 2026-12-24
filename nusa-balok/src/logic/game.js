// Keadaan permainan dan semua aksi. Tanpa tampilan, sehingga bisa diuji di Node.
import { B, BLOK, BERARAH, blokDari, namaItem } from './blocks.js';
import { World, W, H, D, TETANGGA } from './world.js';
import { buatPulau, TEMPAT } from './generate.js';
import * as fis from './physics.js';
import * as resep from './recipes.js';
import * as energi from './energy.js';
import * as logika from './circuit.js';
import { jalankanRobot, hitungBlokPerintah } from './robot.js';
import { MISI, SIDE, BEKAL, misiDari } from './missions.js';

export const SIANG = 360, MALAM = 240, SEHARI = SIANG + MALAM; // detik
export const WAKTU_TUMBUH = 30;
export const MUATAN_RAKIT = 1500;
const KERAS_TANGAN = 2.5;
const PAKAI_KACA = 6; // mata kaca pecah setelah sekian kali

export const RAKITAN = {
  kabel: { nama: 'Kabel', bahan: { logam: 1 }, hasil: 8 },
  lampu: { nama: 'Lampu', bahan: { logam: 1, kaca: 1 }, hasil: 1 },
  kincir: { nama: 'Kincir air', bahan: { kayu: 4, logam: 1 }, hasil: 1 },
  panel: { nama: 'Panel surya', bahan: { kaca: 2, logam: 1 }, hasil: 1 },
  pompa: { nama: 'Pompa', bahan: { logam: 2 }, hasil: 1 },
  sensorCahaya: { nama: 'Sensor cahaya', bahan: { logam: 1, kaca: 1 }, hasil: 1 },
  sensorKapal: { nama: 'Sensor kapal', bahan: { logam: 2 }, hasil: 1 },
  gerbangDan: { nama: 'Gerbang DAN', bahan: { logam: 1, bata: 1 }, hasil: 1 },
  gerbangAtau: { nama: 'Gerbang ATAU', bahan: { logam: 1, bata: 1 }, hasil: 1 },
  gerbangTidak: { nama: 'Gerbang TIDAK', bahan: { logam: 1, bata: 1 }, hasil: 1 },
  robot: { nama: 'Robot penambang', bahan: { logam: 3, kaca: 1 }, hasil: 1 },
  bibit: { nama: 'Bibit', bahan: { daun: 2 }, hasil: 1 },
};

const bintang = (nilai, tiga, dua) => (nilai <= tiga ? 3 : nilai <= dua ? 2 : 1);

export class Game {
  constructor(simpanan = null) {
    this.pendengar = [];
    const pulau = buatPulau();
    this.pulau = pulau;
    this.awal = pulau.dunia.salin();
    this.dunia = pulau.dunia;
    this.tas = { bibit: 4 };
    this.alat = null;
    this.misi = {};
    this.side = {};
    this.misiAktif = 'm1';
    this.mode = 'cerita';
    this.bukaSemua = false;
    this.bebasUnlocked = false;
    this.catatan = [];
    this.gores = [];
    this.resep = {};
    this.tebakan = {};
    this.prediksi = { benar: 0, total: 0 };
    this.petunjuk = {};
    this.stat = { waktuMain: 0, alatDibuat: 0, bekal: 0, daun: 0, bijih: 0, tumbuh: 0 };
    this.waktu = 30;
    this.tumbuh = {};
    this.kapalAda = false;
    this.kapalJam = 40;
    this.pompaJalan = false;
    this.bot = null;
    this.tutorial = 0;
    this.nama = '';
    this.posisi = null;
    this.riwayat = [];
    this.simpananCerita = null;
    this.diffBebas = null;
    this.detakTumbuh = 0;
    this.perluSimpan = false;
    if (simpanan) this.muat(simpanan);
  }

  // ---------- kejadian ----------
  on(f) { this.pendengar.push(f); }
  emit(jenis, data = {}) { for (const f of this.pendengar) f(jenis, data); }
  kabar(teks, nada = 'info') { this.emit('kabar', { teks, nada }); }
  ubah() { this.perluSimpan = true; this.emit('ubah'); }

  get siang() { return this.waktu % SEHARI < SIANG; }
  get bebas() { return this.mode === 'bebas'; }

  // ---------- tas ----------
  jumlah(k) { return this.bebas ? 999 : this.tas[k] || 0; }
  tambah(k, n = 1) { if (!this.bebas) this.tas[k] = (this.tas[k] || 0) + n; }
  kurang(k, n = 1) {
    if (this.bebas) return true;
    if ((this.tas[k] || 0) < n) return false;
    this.tas[k] -= n;
    if (!this.tas[k]) delete this.tas[k];
    return true;
  }
  punya(biaya, kali = 1) { return Object.entries(biaya).every(([k, n]) => this.jumlah(k) >= n * kali); }
  kurangBanyak(biaya, kali = 1) { for (const [k, n] of Object.entries(biaya)) this.kurang(k, n * kali); }
  kurangnya(biaya, kali = 1) {
    return Object.entries(biaya).filter(([k, n]) => this.jumlah(k) < n * kali)
      .map(([k, n]) => `${n * kali - this.jumlah(k)} ${namaItem(k).toLowerCase()}`).join(', ');
  }

  // ---------- urungkan ----------
  transaksi(label, f) {
    if (this.dunia.perekam) return f();
    const sebelum = { label, tas: { ...this.tas }, alat: this.alat && { ...this.alat }, bot: this.bot && { ...this.bot }, mode: this.mode };
    this.dunia.perekam = new Map();
    let hasil;
    try { hasil = f(); } finally {
      sebelum.sel = this.dunia.perekam;
      this.dunia.perekam = null;
    }
    const berubah = sebelum.sel.size || JSON.stringify(sebelum.tas) !== JSON.stringify(this.tas)
      || JSON.stringify(sebelum.alat) !== JSON.stringify(this.alat);
    if (berubah) {
      this.riwayat.push(sebelum);
      if (this.riwayat.length > 60) this.riwayat.shift();
      this.ubah();
    }
    return hasil;
  }
  urungkan() {
    const r = this.riwayat.pop();
    if (!r || r.mode !== this.mode) { this.kabar('Tidak ada yang bisa diurungkan.'); return false; }
    for (const [i, lama] of r.sel) this.dunia.tulis(i, lama);
    this.tas = r.tas;
    this.alat = r.alat;
    this.bot = r.bot;
    this.kabar(`Diurungkan: ${r.label}.`);
    this.ubah();
    return true;
  }

  // ---------- aturan dunia sesudah perubahan ----------
  setelahUbah(sel, digali = false) {
    const w = this.dunia;
    const indeks = sel.map(([x, y, z]) => World.idx(x, y, z));
    if (digali) for (const [x, y, z] of sel) fis.alirkanAir(w, x, y, z);
    const jatuh = fis.jatuhkanPasir(w, indeks, this.pulau.air);
    if (jatuh.length) this.emit('pasir', { jatuh });
    const { runtuh, kejadian } = fis.periksaStruktur(w, this.pulau.air);
    if (runtuh.length) {
      for (const r of runtuh) if (!r.naik) this.tambah(BLOK[r.id].kunci, 1);
      this.emit('runtuh', { runtuh });
      const g = runtuh.find((r) => r.alasan === 'gantung');
      const t = runtuh.find((r) => r.alasan === 'terangkat');
      if (g) this.kabar(`Runtuh! Batas gantung ${BLOK[g.id].nama.toLowerCase()} hanya ${BLOK[g.id].gantung} balok. Balok kembali ke tas.`, 'gagal');
      else if (t) this.kabar(`${BLOK[t.id].nama} lebih ringan daripada air: gaya apung mendorongnya ke atas.`, 'gagal');
      else this.kabar('Tidak ada tumpuan, balok jatuh dan kembali ke tas.', 'gagal');
    }
    for (const k of kejadian) {
      if (k.jenis === 'tenggelam') {
        this.kabar(`Tenggelam! Massa ${k.massa.toLocaleString('id-ID')} kg, padahal air yang bisa dipindahkan hanya ${(k.volume * 1000).toLocaleString('id-ID')} kg.`, 'info');
        this.emit('cebur');
      }
    }
  }

  // ---------- menggali dan memasang ----------
  batuLepas(x, y, z) {
    const w = this.dunia;
    return w.get(x, y, z) === B.BATU && w.get(x, y - 1, z) === B.PASIR && !w.dipasang(x, y, z)
      && [[1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1], [0, 1, 0]].every(([a, b, c]) => !w.padat(x + a, y + b, z + c));
  }
  // Apa yang dibutuhkan untuk menggali: { bisa, pukulan, pesan }
  cekGali(x, y, z) {
    const w = this.dunia;
    const id = w.get(x, y, z);
    if (id === B.UDARA || !w.di(x, y, z)) return { bisa: false, pukulan: 0 };
    if (id === B.AIR) return { bisa: true, pukulan: 1 };
    if (id === B.DASAR) return { bisa: false, pesan: 'Batuan dasar tidak bisa digali.' };
    if (id === B.MEJA) return { bisa: false, pesan: 'Meja percobaan jangan dibongkar.' };
    if (w.dipasang(x, y, z) || this.bebas || this.batuLepas(x, y, z)) return { bisa: true, pukulan: 1 };
    const keras = BLOK[id].keras;
    if (this.alat && keras <= this.alat.keras) return { bisa: true, pukulan: 1 };
    if (keras <= KERAS_TANGAN) return { bisa: true, pukulan: keras > 2 ? 4 : 1 };
    return {
      bisa: false,
      pesan: this.alat
        ? `${BLOK[id].nama} (kekerasan ${keras}) lebih keras daripada mata ${namaItem(this.alat.kepala).toLowerCase()} (${this.alat.keras}).`
        : `${BLOK[id].nama} terlalu keras untuk tangan. Kita butuh alat.`,
    };
  }
  gali(x, y, z) {
    const w = this.dunia;
    const cek = this.cekGali(x, y, z);
    if (!cek.bisa) { if (cek.pesan) this.kabar(cek.pesan, 'gagal'); return null; }
    const id = w.get(x, y, z);
    return this.transaksi('gali', () => {
      if (id === B.AIR) { this.tambah('air'); this.emit('ambil', { kunci: 'air' }); return 'air'; }
      const lepas = w.dipasang(x, y, z) || this.batuLepas(x, y, z);
      if (this.alat && !lepas && BLOK[id].keras > KERAS_TANGAN && this.alat.kepala === 'kaca' && !this.bebas) {
        this.alat.sisa = (this.alat.sisa ?? PAKAI_KACA) - 1;
        if (this.alat.sisa <= 0) { this.alat = null; this.kabar('Prang! Mata kaca pecah. Kaca keras, tetapi getas.', 'gagal'); }
      }
      const pasang = w.dipasang(x, y, z);
      const dapat = this.ambilBlok(x, y, z);
      const sel = [[x, y, z]];
      if (!pasang && (id === B.KAYU || id === B.DAUN)) {
        const roboh = fis.robohkanPohon(w, x, y, z);
        if (roboh.length) {
          for (const r of roboh) { this.hasilGali(r.id); sel.push([r.x, r.y, r.z]); }
          this.emit('runtuh', { runtuh: roboh });
          this.kabar('Pohon roboh! Kayu dan daunnya masuk tas.', 'baik');
        }
      }
      this.setelahUbah(sel, true);
      this.emit('gali', { x, y, z, id });
      this.cekMisi();
      return dapat;
    });
  }
  hasilGali(id) {
    if (id === B.PADI) { this.tambah('bibit'); return 'bibit'; }
    const k = BLOK[id].kunci;
    this.tambah(k);
    if (id === B.BIJIH && !this.bebas) { this.stat.bijih++; if (this.stat.bijih >= 12) this.selesaikanSide('harta'); }
    if (id === B.DAUN && ++this.stat.daun % 4 === 0) this.tambah('bibit');
    return k;
  }
  ambilBlok(x, y, z) {
    const id = this.dunia.get(x, y, z);
    this.dunia.set(x, y, z, B.UDARA);
    delete this.tumbuh[World.idx(x, y, z)];
    const k = this.hasilGali(id);
    this.emit('ambil', { kunci: k });
    return k;
  }

  cekPasang(x, y, z, kunci) {
    const w = this.dunia;
    const b = blokDari(kunci);
    if (!b || b.id === B.UDARA || b.id === B.AIR) return 'Itu bukan balok yang bisa dipasang.';
    if (!w.di(x, y, z) || y >= H - 1) return 'Di luar batas pulau.';
    const isi = w.get(x, y, z);
    if (isi !== B.UDARA && isi !== B.AIR) return 'Tempat itu sudah terisi.';
    if (b.id === B.BIBIT && (w.get(x, y - 1, z) !== B.TANAH || isi === B.AIR)) return 'Bibit hanya bisa ditanam di atas tanah.';
    if (this.jumlah(kunci) < 1) return `${b.nama} di tas sudah habis.`;
    return null;
  }
  pasang(x, y, z, kunci, arah = 0) {
    const salah = this.cekPasang(x, y, z, kunci);
    if (salah) { this.kabar(salah, 'gagal'); return false; }
    const b = blokDari(kunci);
    return this.transaksi('pasang ' + b.nama.toLowerCase(), () => {
      this.kurang(kunci);
      this.dunia.set(x, y, z, b.id, { arah: BERARAH.has(b.id) ? arah : 0, pasang: true });
      this.emit('pasang', { x, y, z, id: b.id });
      this.setelahUbah([[x, y, z]]);
      this.cekMisi();
      return true;
    });
  }

  // Memutar arah keluaran gerbang seperempat putaran searah jarum jam.
  putarGerbang(x, y, z) {
    const w = this.dunia;
    const id = w.get(x, y, z);
    if (!BERARAH.has(id)) return false;
    return this.transaksi('putar gerbang', () => {
      w.set(x, y, z, id, { arah: (w.getArah(x, y, z) + 1) % 4, pasang: w.dipasang(x, y, z) });
      this.cekMisi();
      return true;
    });
  }

  // ---------- uji gores, alat, rakitan ----------
  ujiGores(a, b, tebak = null) {
    const A = blokDari(a), Bb = blokDari(b);
    if (!A || !Bb || this.jumlah(a) < 1 || this.jumlah(b) < (a === b ? 2 : 1)) return null;
    const hasil = A.keras > Bb.keras ? 'a' : A.keras < Bb.keras ? 'b' : 'sama';
    const teks = hasil === 'a' ? `${A.nama} menggores ${Bb.nama.toLowerCase()}. ${A.nama} lebih keras.`
      : hasil === 'b' ? `${A.nama} tidak bisa menggores ${Bb.nama.toLowerCase()}, malah ia yang aus. ${Bb.nama} lebih keras.`
        : `Keduanya sama-sama tergores sedikit. Kekerasannya seimbang.`;
    const benar = tebak ? tebak === hasil : null;
    if (benar !== null) this.catatPrediksi(benar);
    const c = { a, b, hasil, tebak, benar, teks };
    this.gores.push(c);
    this.ubah();
    return c;
  }
  catatPrediksi(benar) { this.prediksi.total++; if (benar) this.prediksi.benar++; }
  buatAlat(kepala) {
    const b = blokDari(kepala);
    if (!b || kepala === 'air' || kepala === 'bibit') return { ok: false, teks: 'Itu tidak bisa menjadi mata alat.' };
    const biaya = { kayu: 1 };
    biaya[kepala] = (biaya[kepala] || 0) + 1;
    if (!this.punya(biaya)) return { ok: false, teks: `Masih kurang: ${this.kurangnya(biaya)}.` };
    return this.transaksi('rakit beliung', () => {
      if (this.alat && !this.bebas) { this.tambah(this.alat.kepala); this.tambah('kayu'); }
      this.kurangBanyak(biaya);
      this.alat = { kepala, keras: b.keras };
      this.stat.alatDibuat++;
      const cukup = b.keras > BLOK[B.KAYU].keras;
      const teks = cukup ? `Beliung ${b.nama.toLowerCase()} jadi! Ia bisa menggali bahan dengan kekerasan sampai ${b.keras}.`
        : `Beliung ${b.nama.toLowerCase()} jadi, tetapi matanya tidak lebih keras daripada kayu. Coba bahan lain; bahanmu kembali bila dirakit ulang.`;
      this.kabar(teks, cukup ? 'baik' : 'gagal');
      this.cekMisi();
      return { ok: cukup, teks };
    });
  }
  rakit(kunci, kali = 1) {
    const r = RAKITAN[kunci];
    if (!r) return false;
    if (!this.punya(r.bahan, kali)) { this.kabar(`Masih kurang: ${this.kurangnya(r.bahan, kali)}.`, 'gagal'); return false; }
    return this.transaksi('rakit ' + r.nama.toLowerCase(), () => {
      this.kurangBanyak(r.bahan, kali);
      this.tambah(kunci, r.hasil * kali);
      this.kabar(`${r.nama} × ${r.hasil * kali} masuk tas.`, 'baik');
      return true;
    });
  }
  produksi(kunci, kali = 1) {
    const r = resep.PRODUKSI[kunci];
    if (!r || (!this.resep[kunci] && !this.bebas)) return false;
    if (!this.punya(r.bahan, kali)) { this.kabar(`Masih kurang: ${this.kurangnya(r.bahan, kali)}.`, 'gagal'); return false; }
    return this.transaksi('buat ' + r.nama.toLowerCase(), () => {
      this.kurangBanyak(r.bahan, kali);
      this.tambah(kunci, r.hasil * kali);
      this.kabar(`${r.nama} × ${r.hasil * kali} masuk tas.`, 'baik');
      return true;
    });
  }

  // ---------- meja percobaan ----------
  cobaPercobaan(cfg, tebak = null) {
    const { bahan, campuran = null, suhu, tungku } = cfg;
    const biaya = { [bahan]: 1 };
    if (campuran) biaya[campuran] = (biaya[campuran] || 0) + 1;
    if (!this.punya(biaya)) return { ok: false, teks: `Belum punya contohnya: ${this.kurangnya(biaya)}.` };
    if (suhu > resep.SUHU_PERLU_ARANG) {
      const perlu = { ...biaya, arang: (biaya.arang || 0) + 1 };
      if (!this.punya(perlu)) return { ok: false, teks: 'Api kayu hanya sampai 700 °C. Untuk lebih panas, perlu arang di tas.' };
    }
    const hasil = resep.percobaan({ bahan, campuran, suhu, tungku });
    const benar = resep.cocokTebakan(tebak, hasil);
    if (benar !== null) this.catatPrediksi(benar);
    const terakhir = this.catatan[this.catatan.length - 1];
    const baru = { bahan, campuran, suhu, tungku, jenis: hasil.jenis, produk: hasil.produk, teks: hasil.catatan, tebak, benar };
    const beda = terakhir ? resep.bedaVariabel(terakhir, baru) : [];
    this.catatan.push(baru);
    // contoh yang berhasil benar-benar mengubah bahan menjadi hasil
    if (hasil.produk) {
      this.transaksi('percobaan', () => {
        this.kurangBanyak(biaya);
        if (suhu > resep.SUHU_PERLU_ARANG && !biaya.arang) this.kurang('arang');
        this.tambah(hasil.produk, 1);
        return true;
      });
      if (hasil.produk === 'garam') this.selesaikanSide('garam');
    }
    const penemuan = [];
    for (const p of Object.keys(resep.PRODUKSI)) {
      if (this.resep[p]) continue;
      const bukti = resep.buktiResep(this.catatan, p);
      if (bukti) { this.resep[p] = { variabel: bukti.variabel, berhasil: bukti.berhasil, pembanding: bukti.pembanding }; penemuan.push(p); }
    }
    let saran = '';
    if (hasil.produk && !this.resep[hasil.produk]) saran = `Menarik! Tetapi kita belum tahu penyebabnya. Ulangi dengan mengubah SATU hal saja sampai hasilnya berbeda.`;
    else if (beda.length > 1) saran = `Kamu mengubah ${beda.length} hal sekaligus (${beda.map((v) => resep.NAMA_VARIABEL[v].toLowerCase()).join(', ')}). Sulit tahu mana yang berpengaruh.`;
    for (const p of penemuan) this.kabar(`Penemuan terbukti: ${resep.PRODUKSI[p].nama}! Sekarang bisa dibuat banyak.`, 'baik');
    if (penemuan.length) this.emit('penemuan', { penemuan });
    this.ubah();
    this.cekMisi();
    return { ok: true, hasil, saran, penemuan, benar, beda };
  }

  // ---------- rakit dan jembatan ----------
  selRakit() {
    const z = TEMPAT.zonaRakit;
    const komp = fis.komponenPasang(this.dunia)
      .filter((k) => k.some(([x, , zz]) => x >= z.x0 && x <= z.x1 && zz >= z.z0 && zz <= z.z1));
    komp.sort((a, b) => b.length - a.length);
    return komp[0] || null;
  }
  ujiRakit(tebak = null) {
    const w = this.dunia;
    const sel = this.selRakit();
    if (!sel) return { ok: false, alasan: 'Belum ada rakit di dalam daerah berpelampung.' };
    if (fis.menempelDaratan(w, sel)) return { ok: false, alasan: 'Rakitmu masih menempel ke dermaga, pantai, atau dasar laut. Lepaskan dulu.' };
    const kap = fis.kapasitas(sel);
    const massaRakit = fis.massa(w, sel);
    const total = massaRakit + MUATAN_RAKIT;
    const daya = kap.volume * fis.RHO_AIR;
    const atas = sel.filter(([x, y, z]) => !sel.some(([a, b, c]) => a === x && c === z && b === y + 1));
    const pikulPer = Math.ceil(MUATAN_RAKIT / atas.length);
    const lemah = atas.find(([x, y, z]) => BLOK[w.get(x, y, z)].pikul < pikulPer);
    const luas = new Set([...sel, ...kap.rongga].map(([x, , z]) => x + ',' + z)).size;
    const sarat = total / (fis.RHO_AIR * luas);
    let ok = true, alasan = `Rakit terapung membawa peti! Sarat (bagian terendam) ${sarat.toFixed(2)} m.`;
    if (total > daya) { ok = false; alasan = `Rakit tenggelam: massa total ${total.toLocaleString('id-ID')} kg melebihi daya apung ${daya.toLocaleString('id-ID')} kg.`; }
    else if (lemah) {
      const b = BLOK[w.get(...lemah)];
      ok = false; alasan = `Peti menembus geladak: tiap balok memikul ${pikulPer} kg, padahal ${b.nama.toLowerCase()} hanya sanggup ${b.pikul} kg. Perluas geladak atau ganti bahan.`;
    }
    const benar = tebak === null ? null : tebak === ok;
    if (benar !== null) this.catatPrediksi(benar);
    const hasil = { ok, alasan, massaRakit, muatan: MUATAN_RAKIT, total, daya, volume: kap.volume, sarat, sel, jumlah: sel.length, benar };
    this.emit('ujiRakit', hasil);
    if (ok) this.selesaikan('m2', bintang(sel.length, 5, 8));
    this.ubah();
    return hasil;
  }
  // Cari jalur jalan kaki di atas air dari tebing barat ke tebing timur.
  cekJembatan() {
    const w = this.dunia, J = TEMPAT.jembatan;
    const bisa = (x, y, z) => y >= 10 && y < H - 2 && w.padat(x, y - 1, z) && !w.padat(x, y, z) && !w.padat(x, y + 1, z);
    const antre = [], asal = new Map();
    for (let z = J.z0; z <= J.z1; z++) if (bisa(J.x0 - 1, J.dek + 1, z)) { antre.push([J.x0 - 1, J.dek + 1, z]); asal.set(`${J.x0 - 1},${J.dek + 1},${z}`, null); }
    while (antre.length) {
      const s = antre.shift();
      const [x, y, z] = s;
      if (x === J.x1 + 1) {
        const jalur = [];
        for (let p = s; p; p = asal.get(p.join())) jalur.push(p);
        return jalur;
      }
      for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) for (const dy of [0, 1, -1]) {
        const a = x + dx, b = y + dy, c = z + dz;
        if (a < J.x0 - 1 || a > J.x1 + 1 || c < J.z0 || c > J.z1 || asal.has(`${a},${b},${c}`) || !bisa(a, b, c)) continue;
        asal.set(`${a},${b},${c}`, s);
        antre.push([a, b, c]);
      }
    }
    return null;
  }
  batuJembatan(jalur) {
    const dek = new Set(jalur.map(([x, y, z]) => World.idx(x, y - 1, z)));
    let n = 0, total = 0;
    for (const k of fis.komponenPasang(this.dunia)) {
      if (!k.some(([x, y, z]) => dek.has(World.idx(x, y, z)))) continue;
      total += k.length;
      n += k.filter(([x, y, z]) => this.dunia.get(x, y, z) === B.BATU).length;
    }
    return { batu: n, total };
  }

  // ---------- energi dan logika ----------
  cekPompa(pos) { return energi.hitungPompa(this.dunia, this.pulau.sungai, pos, this.siang); }
  nyalakanPompa(pos, tebak = null) {
    const h = this.cekPompa(pos);
    const benar = tebak === null ? null : tebak === h.cukup;
    if (benar !== null) this.catatPrediksi(benar);
    h.benar = benar;
    if (h.cukup) {
      this.pompaJalan = true;
      const S = TEMPAT.sawah;
      this.transaksi('nyalakan pompa', () => {
        for (let x = S.x0 + 1; x <= S.x1 - 1; x++) if (this.dunia.get(x, S.tanah, S.saluranZ) === B.UDARA) this.dunia.set(x, S.tanah, S.saluranZ, B.AIR);
        return true;
      });
      this.kabar(`Air mengalir ke sawah: ${h.debit.toFixed(1)} L/s. Tunggu padinya tumbuh.`, 'baik');
      this.emit('pompa', { pos });
    } else this.kabar(h.masalah, 'gagal');
    this.ubah();
    return h;
  }
  // pengaruh biaya sistem air, dalam satuan logam
  biayaEnergi() {
    let pompa = 0, kincir = 0, panel = 0, kabel = 0;
    for (const i of this.dunia.pasang) {
      const id = this.dunia.data[i];
      if (id === B.POMPA) pompa++; else if (id === B.KINCIR) kincir++; else if (id === B.PANEL) panel++; else if (id === B.KABEL) kabel++;
    }
    return pompa * 2 + kincir + panel + Math.ceil(kabel / 8);
  }
  ujiMercusuar(tebak = null) {
    const h = logika.ujiMercusuar(this.dunia);
    if (tebak) {
      h.tebakBenar = h.baris.map((b, i) => (tebak[i] === null || tebak[i] === undefined ? null : tebak[i] === b.nyala));
      for (const v of h.tebakBenar) if (v !== null) this.catatPrediksi(v);
    }
    this.emit('ujiLampu', h);
    if (h.lulus) this.selesaikan('m6', bintang(h.gerbang, 2, 3));
    this.ubah();
    return h;
  }
  rangkaianSekarang() { return logika.hitungRangkaian(this.dunia, { siang: this.siang, kapal: this.kapalAda }); }

  // ---------- robot ----------
  taruhRobot(x, y, z, arah) {
    if (this.jumlah('robot') < 1) return false;
    if (this.dunia.padat(x, y, z) || this.dunia.get(x, y, z) === B.AIR) return false;
    return this.transaksi('taruh robot', () => {
      if (!this.bot) this.kurang('robot');
      this.bot = { x, y, z, arah };
      this.emit('robot');
      return true;
    });
  }
  angkatRobot() {
    if (!this.bot) return;
    this.transaksi('angkat robot', () => { this.tambah('robot'); this.bot = null; this.emit('robot'); return true; });
  }
  // Mengembalikan fungsi langkah; tiap panggilan menjalankan satu perintah.
  mulaiRobot(program) {
    if (!this.bot) return null;
    const w = this.dunia;
    const rekam = { label: 'program robot', tas: { ...this.tas }, alat: this.alat && { ...this.alat }, bot: { ...this.bot }, mode: this.mode, sel: new Map() };
    let tergali = 0, tercatat = false;
    const gali = (x, y, z) => {
      const id = w.get(x, y, z);
      if (!w.di(x, y, z) || id === B.UDARA || id === B.AIR || id === B.DASAR || id === B.MEJA) return null;
      const k = this.ambilBlok(x, y, z);
      this.setelahUbah([[x, y, z]], true);
      tergali++;
      return k;
    };
    const it = jalankanRobot(w, this.bot, program, gali);
    return () => {
      w.perekam = rekam.sel;
      let r;
      try { r = it.next(); } finally { w.perekam = null; }
      if (!tercatat) { tercatat = true; this.riwayat.push(rekam); }
      this.emit('robot');
      if (r.done || r.value.selesai !== undefined) {
        if (tergali >= 5) this.selesaikan('robot', bintang(hitungBlokPerintah(program), 6, 10));
        this.ubah();
        return { selesai: true, tergali, pesan: r.value?.pesan };
      }
      return { selesai: false, tergali, ...r.value };
    };
  }

  // ---------- misi ----------
  terbuka(id) {
    if (this.bukaSemua) return true;
    if (id === 'robot') return !!this.misi.m4?.selesai;
    const n = misiDari(id).no;
    return n === 1 || !!this.misi[MISI[n - 2].id]?.selesai;
  }
  jawabTebakan(id, pilihan) {
    if (this.tebakan[id] !== undefined || this.misi[id]?.selesai) return;
    this.tebakan[id] = pilihan;
    this.ubah();
  }
  selesaikan(id, nilai) {
    if (this.bebas || !this.terbuka(id)) return false;
    const lama = this.misi[id];
    if (lama?.selesai) { lama.bintang = Math.max(lama.bintang, nilai); return false; }
    this.misi[id] = { selesai: true, bintang: nilai };
    if (this.tebakan[id] !== undefined) this.catatPrediksi(this.tebakan[id] === misiDari(id).tebak.benar);
    if (this.misi.m3?.selesai) this.bebasUnlocked = true;
    const berikut = MISI.find((m) => !this.misi[m.id]?.selesai && this.terbuka(m.id));
    if (berikut) this.misiAktif = berikut.id;
    this.ubah();
    this.emit('selesai', { id, bintang: nilai });
    return true;
  }
  selesaikanSide(id) {
    if (this.bebas || this.side[id]) return;
    this.side[id] = true;
    this.kabar(`Tugas sampingan selesai: ${SIDE.find((s) => s.id === id).judul}!`, 'baik');
    this.emit('side', { id });
    this.ubah();
  }
  pilihMisi(id) { if (this.terbuka(id)) { this.misiAktif = id; this.ubah(); } }
  cekMisi() {
    if (this.bebas) return;
    const m = (id) => !this.misi[id]?.selesai && this.terbuka(id);
    if (m('m1') && this.alat && this.alat.keras > BLOK[B.KAYU].keras) this.selesaikan('m1', bintang(this.stat.alatDibuat, 1, 2));
    if (m('m3')) {
      const jalur = this.cekJembatan();
      if (jalur) this.selesaikan('m3', bintang(this.batuJembatan(jalur).batu, 2, 6));
    }
    if (m('m4') && this.resep.kaca && this.resep.logam) this.selesaikan('m4', bintang(this.catatan.length, 14, 22));
    if (m('m5') && this.padiSawah() >= 6) this.selesaikan('m5', bintang(this.biayaEnergi(), 9, 12));
  }
  padiSawah() {
    const S = TEMPAT.sawah;
    let n = 0;
    for (let x = S.x0; x <= S.x1; x++) for (let z = S.z0; z <= S.z1; z++) if (this.dunia.get(x, S.tanah + 1, z) === B.PADI) n++;
    return n;
  }
  ambilBekal(id) {
    if (!this.bukaSemua || this.bebas) return;
    this.transaksi('ambil bekal', () => {
      for (const [k, n] of Object.entries(BEKAL[id] || {})) this.tas[k] = Math.max(this.tas[k] || 0, n);
      if (id !== 'm1' && (!this.alat || this.alat.keras < 6)) this.alat = { kepala: 'batu', keras: 6 };
      this.stat.bekal++;
      this.kabar('Bekal misi masuk tas.', 'baik');
      return true;
    });
  }

  // ---------- tumbuhan dan waktu ----------
  cekTumbuh(x, y, z) {
    const w = this.dunia;
    let air = false;
    for (let dx = -3; dx <= 3 && !air; dx++) for (let dz = -3; dz <= 3 && !air; dz++) {
      // akar menjangkau air sampai 2 balok di bawahnya
      if (w.get(x + dx, y, z + dz) === B.AIR || w.get(x + dx, y - 1, z + dz) === B.AIR || w.get(x + dx, y - 2, z + dz) === B.AIR) air = true;
    }
    let cahaya = this.siang && w.kenaLangit(x, y, z);
    if (!cahaya) {
      const r = this.rangkaianSekarang();
      for (const [i, nyala] of r.lampu) {
        if (!nyala) continue;
        const [a, b, c] = World.xyz(i);
        if (Math.hypot(a - x, b - y, c - z) <= 4) cahaya = true;
      }
    }
    return { air, cahaya };
  }
  detakTanaman(dt) {
    const w = this.dunia;
    for (const [x, y, z] of w.semuaDari(B.BIBIT)) {
      const i = World.idx(x, y, z);
      const { air, cahaya } = this.cekTumbuh(x, y, z);
      if (!air || !cahaya) continue;
      this.tumbuh[i] = (this.tumbuh[i] || 0) + dt;
      if (this.tumbuh[i] < WAKTU_TUMBUH) continue;
      delete this.tumbuh[i];
      this.dewasa(x, y, z);
    }
  }
  dewasa(x, y, z) {
    const w = this.dunia;
    const S = TEMPAT.sawah;
    const ditanam = w.dipasang(x, y, z);
    const diSawah = y === S.tanah + 1 && x >= S.x0 && x <= S.x1 && z >= S.z0 && z <= S.z1;
    const lega = [1, 2, 3, 4].every((k) => w.get(x, y + k, z) === B.UDARA);
    if (diSawah || !lega) w.set(x, y, z, B.PADI);
    else {
      for (let k = 0; k < 3; k++) w.set(x, y + k, z, B.KAYU);
      for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) for (let dy = 2; dy <= 3; dy++) {
        if (w.get(x + dx, y + dy, z + dz) === B.UDARA && Math.abs(dx) + Math.abs(dz) + (dy - 2) < 3) w.set(x + dx, y + dy, z + dz, B.DAUN);
      }
    }
    if (ditanam && !this.bebas && ++this.stat.tumbuh >= 3) this.selesaikanSide('kebun');
    this.emit('tumbuh', { x, y, z });
    this.ubah();
    this.cekMisi();
  }
  tick(dt) {
    this.waktu += dt;
    this.stat.waktuMain += dt;
    this.kapalJam -= dt;
    if (this.kapalJam <= 0) {
      this.kapalAda = !this.kapalAda;
      this.kapalJam = this.kapalAda ? 30 : 45;
    }
    this.detakTumbuh += dt;
    if (this.detakTumbuh >= 1) {
      this.detakTanaman(this.detakTumbuh);
      this.detakTumbuh = 0;
      if (!this.side.lampuKemah && !this.bebas) this.cekLampuKemah();
    }
  }
  cekLampuKemah() {
    const Mj = TEMPAT.meja;
    const dekat = [...this.dunia.pasang].filter((i) => {
      if (this.dunia.data[i] !== B.LAMPU) return false;
      const [x, , z] = World.xyz(i);
      return Math.hypot(x - Mj.x, z - Mj.z) <= 8;
    });
    if (!dekat.length) return;
    const siang = logika.hitungRangkaian(this.dunia, { siang: true, kapal: false });
    const malam = logika.hitungRangkaian(this.dunia, { siang: false, kapal: false });
    if (dekat.some((i) => malam.lampu.get(i) && !siang.lampu.get(i))) this.selesaikanSide('lampuKemah');
  }
  lompatWaktu(ke) {
    const hari = Math.floor(this.waktu / SEHARI) * SEHARI;
    const sasaran = ke === 'malam' ? SIANG + 20 : 60;
    this.waktu = hari + sasaran + (hari + sasaran <= this.waktu ? SEHARI : 0);
    this.ubah();
  }

  // ---------- alat periksa ----------
  periksa(x, y, z) {
    const w = this.dunia;
    const id = w.get(x, y, z);
    if (id === B.UDARA) return null;
    const b = BLOK[id];
    const baris = [
      ['Massa jenis', `${b.rho.toLocaleString('id-ID')} kg/m³`],
      ['Massa 1 balok', `${b.rho.toLocaleString('id-ID')} kg`],
    ];
    if (b.padat) baris.push(['Kekerasan', String(b.keras).replace('.', ',')], ['Kekuatan', b.tekan], ['Batas gantung', `${b.gantung} balok`]);
    baris.push(['Hantar panas', `${String(b.panas).replace('.', ',')} W/m·K`], ['Listrik', b.listrik ? 'menghantar' : 'tidak menghantar'], ['Titik leleh / nyala', b.leleh]);
    if (id === B.AIR) {
      const t = energi.tapak(this.pulau.sungai, x, z);
      baris.push(['Tempat', t.nama]);
      if (t.h) baris.push(['Debit', `${String(energi.DEBIT_SUNGAI).replace('.', ',')} m³/s`], ['Beda tinggi', `${String(t.h).replace('.', ',')} m`],
        ['Daya kincir', `± ${Math.round(energi.dayaKincir(t.h))} W`]);
    }
    if (id === B.BIBIT) {
      const c = this.cekTumbuh(x, y, z);
      const p = Math.round(((this.tumbuh[World.idx(x, y, z)] || 0) / WAKTU_TUMBUH) * 100);
      baris.push(['Air', c.air ? 'cukup' : 'kurang (air ≤ 3 balok ke samping, ≤ 2 ke bawah)'], ['Cahaya', c.cahaya ? 'cukup' : 'kurang'], ['Pertumbuhan', `${p}%`]);
    }
    if (id === B.PANEL) baris.push(['Daya sekarang', `${this.siang && w.kenaLangit(x, y, z) ? energi.DAYA_PANEL : 0} W`]);
    if (id === B.KINCIR) {
      const t = energi.tapak(this.pulau.sungai, x, z);
      baris.push(['Tempat', t.nama], ['Daya', `${energi.adaAirDekat(w, x, y, z) ? Math.round(energi.dayaKincir(t.h)) : 0} W`]);
    }
    if (id === B.POMPA) {
      const h = this.cekPompa([x, y, z]);
      baris.push(['Tinggi angkat', `${h.H} m`], ['Daya masuk', `${h.daya} W`], ['Debit', `${h.debit.toFixed(1).replace('.', ',')} L/s (perlu ${energi.DEBIT_SAWAH})`]);
    }
    if (b.alat || id === B.LAMPU || id === B.KABEL) {
      const r = this.rangkaianSekarang();
      const i = World.idx(x, y, z);
      const v = r.lampu.get(i) ?? r.gerbang.get(i) ?? r.sensor.get(i) ?? (r.jaringDari.has(i) ? r.jaring[r.jaringDari.get(i)] : undefined);
      if (v !== undefined) baris.push(['Sinyal', v ? 'HIDUP' : 'mati']);
    }
    return { nama: b.nama, warna: b.warna, baris, dipasang: w.dipasang(x, y, z) };
  }

  // ---------- reset, mode ----------
  resetArea(id) {
    const kotak = {
      m2: [TEMPAT.zonaRakit.x0 - 1, TEMPAT.zonaRakit.x1 + 2, TEMPAT.zonaRakit.z0 - 1, TEMPAT.zonaRakit.z1 + 1],
      m3: [TEMPAT.jembatan.x0 - 2, TEMPAT.jembatan.x1 + 2, TEMPAT.jembatan.z0, TEMPAT.jembatan.z1],
      m5: [46, 64, 46, 62],
      m6: [6, 22, 66, 82],
    }[id];
    if (!kotak) { this.kabar('Misi ini tidak punya area khusus. Pakai Urungkan.'); return false; }
    this.transaksi('reset area', () => {
      const [x0, x1, z0, z1] = kotak;
      for (let y = 1; y < H; y++) for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) {
        const i = World.idx(x, y, z);
        if (this.dunia.pasang.has(i)) this.tambah(BLOK[this.dunia.data[i]].kunci);
        const lama = this.awal.baca(i);
        const kini = this.dunia.baca(i);
        if (lama.some((v, k) => v !== kini[k])) {
          if (!this.dunia.perekam.has(i)) this.dunia.perekam.set(i, kini);
          this.dunia.tulis(i, lama);
          delete this.tumbuh[i];
        }
      }
      if (id === 'm5') this.pompaJalan = false;
      this.kabar('Area misi dikembalikan seperti semula. Balok pasanganmu kembali ke tas.');
      return true;
    });
    return true;
  }
  gantiMode(mode) {
    if (mode === this.mode || (mode === 'bebas' && !this.bebasUnlocked && !this.bukaSemua)) return false;
    if (mode === 'bebas') {
      // dunia bebas terpisah, agar misi tetap jujur
      this.simpananCerita = { diff: this.dunia.selisih(this.awal), tumbuh: this.tumbuh, bot: this.bot };
      this.muatDunia(this.diffBebas || this.simpananCerita.diff);
      this.tumbuh = {};
      this.bot = null;
    } else {
      this.diffBebas = this.dunia.selisih(this.awal);
      this.muatDunia(this.simpananCerita?.diff || []);
      this.tumbuh = this.simpananCerita?.tumbuh || {};
      this.bot = this.simpananCerita?.bot || null;
      this.simpananCerita = null;
    }
    this.mode = mode;
    this.riwayat = [];
    this.emit('duniaBaru');
    this.ubah();
    return true;
  }
  muatDunia(diff) {
    const baru = this.awal.salin();
    this.dunia.data.set(baru.data);
    this.dunia.arah.set(baru.arah);
    this.dunia.pasang = baru.pasang;
    this.dunia.terapkan(diff);
  }

  // ---------- simpan ----------
  simpanan() {
    const k = ['tas', 'alat', 'misi', 'side', 'misiAktif', 'mode', 'bukaSemua', 'bebasUnlocked', 'catatan', 'gores', 'resep', 'tebakan', 'prediksi', 'petunjuk', 'stat', 'waktu', 'tumbuh', 'pompaJalan', 'bot', 'tutorial', 'nama', 'posisi', 'simpananCerita', 'diffBebas'];
    return { v: 1, diff: this.dunia.selisih(this.awal), ...Object.fromEntries(k.map((n) => [n, this[n]])) };
  }
  muat(s) {
    if (!s || s.v !== 1) return false;
    const { diff, v, ...sisa } = s;
    Object.assign(this, structuredClone(sisa));
    this.stat = { waktuMain: 0, alatDibuat: 0, bekal: 0, daun: 0, bijih: 0, tumbuh: 0, ...this.stat };
    this.muatDunia(diff || []);
    return true;
  }

  // ---------- rapor ----------
  rapor() {
    const menit = Math.round(this.stat.waktuMain / 60);
    const b = [
      'RAPOR NUSA BALOK',
      `Nama: ${this.nama || '(belum diisi)'}`,
      `Waktu bermain: ${menit} menit`,
      '',
      'Misi:',
      ...MISI.map((m) => {
        const s = this.misi[m.id];
        const hint = this.petunjuk[m.id] ? `, petunjuk tingkat ${this.petunjuk[m.id]}` : '';
        const t = this.tebakan[m.id] !== undefined ? `, tebakan "${m.tebak.pilihan[this.tebakan[m.id]]}"` : '';
        return `- ${m.judul}: ${s?.selesai ? `selesai ${'★'.repeat(s.bintang)}${'☆'.repeat(3 - s.bintang)}` : 'belum'}${hint}${t}`;
      }),
      '',
      `Tugas sampingan: ${SIDE.filter((s) => this.side[s.id]).map((s) => s.judul).join(', ') || 'belum ada'}`,
      `Tebakan tepat: ${this.prediksi.benar} dari ${this.prediksi.total}`,
      `Percobaan di tungku: ${this.catatan.length}, uji gores: ${this.gores.length}`,
      `Resep terbukti (uji terkontrol): ${Object.keys(this.resep).map((k) => resep.PRODUKSI[k].nama).join(', ') || 'belum ada'}`,
    ];
    if (this.bukaSemua || this.stat.bekal) b.push(`Catatan: mode buka semua misi dipakai (ambil bekal ${this.stat.bekal} kali).`);
    return b.join('\n');
  }
}

export { MISI, SIDE, TEMPAT, W, H, D, TETANGGA };
