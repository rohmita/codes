// Gerak pemain, tabrakan, berenang, dan sinar bidik voxel.
import { B } from '../logic/blocks.js';
import { W, H, D } from '../logic/world.js';
import { TEMPAT } from '../logic/generate.js';

const R = 0.3, TINGGI = 1.75;
export const JANGKAUAN = 7;

export class Pemain {
  constructor(game) {
    this.game = game;
    this.yaw = 0;
    this.pitch = -0.15;
    this.kameraLuar = false;
    this.pulang();
    if (game.posisi) {
      const [x, y, z, yaw, pitch] = game.posisi;
      if ([x, y, z].every(Number.isFinite)) Object.assign(this, { x, y, z, yaw: yaw || 0, pitch: pitch || 0 });
    }
  }
  pulang() {
    const { x, z } = TEMPAT.awal;
    Object.assign(this, { x, z, y: this.game.dunia.atas(Math.floor(x), Math.floor(z)) + 1.02, vy: 0 });
    this.yaw = 0.15;
    this.pitch = -0.15;
  }
  pindah(x, y, z) { Object.assign(this, { x, y, z, vy: 0 }); }
  simpan() { this.game.posisi = [this.x, this.y, this.z, this.yaw, this.pitch].map((v) => Math.round(v * 100) / 100); }

  padatDi(x, y, z) {
    const w = this.game.dunia;
    if (x < 0 || z < 0 || x >= W || z >= D) return true;
    return y < H && w.padat(x, y, z);
  }
  bentrok(x, y, z) {
    for (let a = Math.floor(x - R); a <= Math.floor(x + R); a++) {
      for (let b = Math.floor(y); b <= Math.floor(y + TINGGI); b++) {
        for (let c = Math.floor(z - R); c <= Math.floor(z + R); c++) if (this.padatDi(a, b, c)) return true;
      }
    }
    return false;
  }
  diAir(dy = 0.4) { return this.game.dunia.get(Math.floor(this.x), Math.floor(this.y + dy), Math.floor(this.z)) === B.AIR; }

  // masukan: { maju, samping, lompat }
  update(dt, masukan) {
    let { maju = 0, samping = 0, lompat = false } = masukan;
    const air = this.diAir();
    const panjang = Math.hypot(maju, samping);
    if (panjang > 1) { maju /= panjang; samping /= panjang; }
    const laju = air ? 2.8 : 4.6;
    const s = Math.sin(this.yaw), c = Math.cos(this.yaw);
    const dx = (-s * maju + c * samping) * laju * dt;
    const dz = (-c * maju - s * samping) * laju * dt;
    this.jalan = panjang > 0.1;

    if (air) {
      this.vy += ((lompat ? 3.4 : -1.2) - this.vy) * Math.min(1, dt * 6);
    } else {
      this.vy = Math.max(-24, this.vy - 24 * dt);
      if (lompat && this.diTanah) this.vy = 7.8;
    }

    let terhalang = false;
    for (const [sumbu, d] of [['x', dx], ['z', dz]]) {
      if (!d) continue;
      const p = { x: this.x, y: this.y, z: this.z, [sumbu]: this[sumbu] + d };
      if (!this.bentrok(p.x, p.y, p.z)) this[sumbu] += d;
      else terhalang = true;
    }
    // lompat otomatis menaiki satu balok (memudahkan layar sentuh)
    if (terhalang && this.jalan && (this.diTanah || air || this.diAir(-0.3))) {
      // jarak intip tetap, bukan sekian frame, agar tangga tetap bisa dinaiki di perangkat lambat
      const intip = 0.12 / Math.hypot(dx, dz);
      const a = this.x + dx * intip, z = this.z + dz * intip;
      if (!this.bentrok(a, this.y + 1.05, z) && !this.bentrok(this.x, this.y + 1.05, this.z)) this.vy = air || this.diAir(-0.3) ? 6.6 : 7.6;
    }

    const ny = this.y + this.vy * dt;
    this.diTanah = false;
    if (!this.bentrok(this.x, ny, this.z)) this.y = ny;
    else {
      if (this.vy < 0) { this.y = Math.floor(ny) + 1.001; this.diTanah = true; }
      this.vy = 0;
    }
    // terjepit (misalnya balok dipasang di tempat sendiri): naik ke atas
    if (this.bentrok(this.x, this.y, this.z)) { this.y = Math.floor(this.y) + 1.001; this.vy = 0; }
    if (this.y < 0.5) this.pulang();
  }

  mata() { return [this.x, this.y + 1.6, this.z]; }
  arahPandang() {
    const cp = Math.cos(this.pitch);
    return [-Math.sin(this.yaw) * cp, Math.sin(this.pitch), -Math.cos(this.yaw) * cp];
  }
  // Apakah sel bertumpang tindih dengan tubuh pemain.
  menempati(x, y, z) {
    return x + 1 > this.x - R && x < this.x + R && z + 1 > this.z - R && z < this.z + R && y + 1 > this.y && y < this.y + TINGGI;
  }
}

// Penelusuran voxel (DDA). Mengembalikan balok padat/tanaman pertama dan muka air pertama.
export function bidik(w, asal, arah, maks = JANGKAUAN) {
  const sel = asal.map(Math.floor);
  const langkah = arah.map((d) => (d > 0 ? 1 : -1));
  const delta = arah.map((d) => (d ? Math.abs(1 / d) : Infinity));
  const sisa = arah.map((d, i) => (d ? (d > 0 ? sel[i] + 1 - asal[i] : asal[i] - sel[i]) * delta[i] : Infinity));
  let sebelum = null, air = null, jarak = 0;
  while (jarak <= maks) {
    const id = w.get(...sel);
    if (id === B.AIR) {
      if (!air && sebelum && w.get(...sebelum) === B.UDARA) air = { x: sel[0], y: sel[1], z: sel[2], id };
    } else if (id !== B.UDARA && w.di(...sel)) {
      return { padat: { x: sel[0], y: sel[1], z: sel[2], id, depan: sebelum }, air };
    }
    const i = sisa[0] < sisa[1] ? (sisa[0] < sisa[2] ? 0 : 2) : sisa[1] < sisa[2] ? 1 : 2;
    sebelum = [...sel];
    jarak = sisa[i];
    sel[i] += langkah[i];
    sisa[i] += delta[i];
  }
  return { padat: null, air };
}
