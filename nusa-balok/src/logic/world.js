// Penyimpanan voxel: id, arah (gerbang), dan tanda "dipasang pemain".
import { B, BLOK } from './blocks.js';

export const W = 96, H = 32, D = 96;
export const TETANGGA = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
// arah 0..3 = timur, selatan, barat, utara
export const ARAH = [[1, 0, 0], [0, 0, 1], [-1, 0, 0], [0, 0, -1]];

export class World {
  constructor() {
    this.data = new Uint8Array(W * H * D);
    this.arah = new Uint8Array(W * H * D);
    this.pasang = new Set();
    this.perekam = null; // Map idx -> keadaan lama (untuk urungkan)
    this.kotor = new Set(); // idx yang berubah, dibaca tampilan
  }
  static idx(x, y, z) { return x + z * W + y * W * D; }
  static xyz(i) { return [i % W, Math.floor(i / (W * D)), Math.floor(i / W) % D]; }
  di(x, y, z) { return x >= 0 && y >= 0 && z >= 0 && x < W && y < H && z < D; }
  get(x, y, z) { return this.di(x, y, z) ? this.data[World.idx(x, y, z)] : (y < 0 ? B.DASAR : B.UDARA); }
  getArah(x, y, z) { return this.di(x, y, z) ? this.arah[World.idx(x, y, z)] : 0; }
  dipasang(x, y, z) { return this.di(x, y, z) && this.pasang.has(World.idx(x, y, z)); }
  padat(x, y, z) { return BLOK[this.get(x, y, z)].padat; }
  // Balok padat bawaan alam (penumpu yang dianggap kokoh).
  alamPadat(x, y, z) { return this.padat(x, y, z) && !this.dipasang(x, y, z); }

  set(x, y, z, id, { arah = 0, pasang = false } = {}) {
    if (!this.di(x, y, z)) return false;
    const i = World.idx(x, y, z);
    if (this.perekam && !this.perekam.has(i)) this.perekam.set(i, this.baca(i));
    this.data[i] = id;
    this.arah[i] = arah;
    if (pasang && id !== B.UDARA && id !== B.AIR) this.pasang.add(i);
    else this.pasang.delete(i);
    this.kotor.add(i);
    return true;
  }
  baca(i) { return [this.data[i], this.arah[i], this.pasang.has(i) ? 1 : 0]; }
  tulis(i, [id, arah, p]) {
    this.data[i] = id;
    this.arah[i] = arah;
    if (p) this.pasang.add(i); else this.pasang.delete(i);
    this.kotor.add(i);
  }
  // y balok padat/air tertinggi pada satu kolom
  atas(x, z) {
    for (let y = H - 1; y >= 0; y--) if (this.get(x, y, z) !== B.UDARA) return y;
    return -1;
  }
  // Apakah sel melihat langit (balok tembus pandang tidak menghalangi).
  kenaLangit(x, y, z) {
    for (let yy = y + 1; yy < H; yy++) if (!BLOK[this.get(x, yy, z)].tembus) return false;
    return true;
  }
  semuaDari(id) {
    const hasil = [];
    for (let i = 0; i < this.data.length; i++) if (this.data[i] === id) hasil.push(World.xyz(i));
    return hasil;
  }
  // Selisih terhadap dunia awal, untuk disimpan.
  selisih(awal) {
    const s = [];
    for (let i = 0; i < this.data.length; i++) {
      const p = this.pasang.has(i) ? 1 : 0;
      if (this.data[i] !== awal.data[i] || this.arah[i] !== awal.arah[i] || p !== (awal.pasang.has(i) ? 1 : 0)) {
        s.push(i, this.data[i], this.arah[i], p);
      }
    }
    return s;
  }
  terapkan(s) {
    for (let k = 0; k + 3 < s.length; k += 4) {
      const i = s[k];
      if (i >= 0 && i < this.data.length && s[k + 1] < BLOK.length) this.tulis(i, [s[k + 1], s[k + 2], s[k + 3]]);
    }
  }
  salin() {
    const w = new World();
    w.data.set(this.data);
    w.arah.set(this.arah);
    w.pasang = new Set(this.pasang);
    return w;
  }
}
