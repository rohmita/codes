// Aturan dunia: struktur (batas gantung), apung, pasir jatuh, air mengalir, pohon roboh.
import { B, BLOK } from './blocks.js';
import { World, W, H, D, TETANGGA } from './world.js';

export const RHO_AIR = 1000;
// Mesin memiliki rangka pemasang sendiri, jadi tidak diuji struktur.
const TERPASANG_TETAP = new Set([B.MEJA, B.KINCIR, B.POMPA]);

// Sel air tertinggi pada kolom (tinggi muka air alami bila kolom tertutup rakit).
export function mukaAir(w, x, z, asal) {
  let m = asal && x >= 0 && z >= 0 && x < W && z < D ? asal[x + z * W] : -1;
  for (let y = H - 1; y > m; y--) if (w.get(x, y, z) === B.AIR) { m = y; break; }
  return m;
}

export function terendamRingan(w, x, y, z, asal) {
  return BLOK[w.get(x, y, z)].rho < RHO_AIR && y < mukaAir(w, x, z, asal);
}

// Volume (m³) yang bisa dipindahkan susunan: balok + rongga yang tertutup dinding dan beralas.
export function kapasitas(sel) {
  if (!sel.length) return { volume: 0, rongga: [] };
  const milik = new Set(sel.map(([x, y, z]) => World.idx(x, y, z)));
  let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity, y0 = Infinity, y1 = -Infinity;
  for (const [x, y, z] of sel) {
    x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z);
    y0 = Math.min(y0, y); y1 = Math.max(y1, y);
  }
  const rongga = [];
  const isiBawah = new Set();
  for (let y = y0; y <= y1; y++) {
    const luar = new Set();
    const kunci = (x, z) => x + ',' + z;
    const antre = [[x0 - 1, z0 - 1]];
    luar.add(kunci(x0 - 1, z0 - 1));
    while (antre.length) {
      const [x, z] = antre.pop();
      for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const a = x + dx, b = z + dz, k = kunci(a, b);
        if (a < x0 - 1 || a > x1 + 1 || b < z0 - 1 || b > z1 + 1 || luar.has(k)) continue;
        if (a >= 0 && b >= 0 && a < W && b < D && milik.has(World.idx(a, y, b))) continue;
        luar.add(k);
        antre.push([a, b]);
      }
    }
    for (let x = x0; x <= x1; x++) for (let z = z0; z <= z1; z++) {
      const i = World.idx(x, y, z);
      if (milik.has(i) || luar.has(kunci(x, z))) continue;
      const bawah = World.idx(x, y - 1, z);
      if (y > y0 && (milik.has(bawah) || isiBawah.has(bawah))) { rongga.push([x, y, z]); isiBawah.add(i); }
    }
  }
  return { volume: sel.length + rongga.length, rongga };
}

export const massa = (w, sel) => sel.reduce((m, [x, y, z]) => m + BLOK[w.get(x, y, z)].rho, 0);

// Komponen balok pasangan pemain yang saling menempel.
export function komponenPasang(w) {
  const sisa = new Set(w.pasang);
  const hasil = [];
  for (const awal of w.pasang) {
    if (!sisa.has(awal)) continue;
    const komp = [];
    const antre = [awal];
    sisa.delete(awal);
    while (antre.length) {
      const i = antre.pop();
      const [x, y, z] = World.xyz(i);
      komp.push([x, y, z]);
      for (const [dx, dy, dz] of TETANGGA) {
        if (!w.di(x + dx, y + dy, z + dz)) continue;
        const j = World.idx(x + dx, y + dy, z + dz);
        if (sisa.has(j)) { sisa.delete(j); antre.push(j); }
      }
    }
    hasil.push(komp);
  }
  return hasil;
}

export function menempelDaratan(w, komp) {
  return komp.some(([x, y, z]) => TERPASANG_TETAP.has(w.get(x, y, z))
    || TETANGGA.some(([dx, dy, dz]) => w.alamPadat(x + dx, y + dy, z + dz)));
}

// Dijkstra jarak gantung. Mengembalikan Map idx -> jarak untuk sel yang tertopang.
export function jarakGantung(w, komp, asal) {
  const d = new Map();
  const antre = [];
  const anggota = new Set(komp.map(([x, y, z]) => World.idx(x, y, z)));
  const taruh = (i, v) => { if (!d.has(i) || v < d.get(i)) { d.set(i, v); antre.push([v, i]); } };
  for (const [x, y, z] of komp) {
    const i = World.idx(x, y, z), id = w.get(x, y, z), batas = BLOK[id].gantung;
    const ringan = terendamRingan(w, x, y, z, asal);
    const muka = mukaAir(w, x, z, asal);
    if (TERPASANG_TETAP.has(id)) { taruh(i, 0); continue; }
    // ditopang air: balok ringan di lapisan permukaan
    if (BLOK[id].rho < RHO_AIR && y === muka) { taruh(i, 0); continue; }
    if (!ringan && w.alamPadat(x, y - 1, z)) { taruh(i, 0); continue; }
    if (1 <= batas && [[1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1], [0, 1, 0]]
      .some(([a, b, c]) => w.alamPadat(x + a, y + b, z + c))) taruh(i, 1);
  }
  while (antre.length) {
    let m = 0;
    for (let k = 1; k < antre.length; k++) if (antre[k][0] < antre[m][0]) m = k;
    const [jarak, i] = antre.splice(m, 1)[0];
    if (d.get(i) !== jarak) continue;
    const [x, y, z] = World.xyz(i);
    for (const [dx, dy, dz] of TETANGGA) {
      const a = x + dx, b = y + dy, c = z + dz;
      if (!w.di(a, b, c)) continue;
      const j = World.idx(a, b, c);
      if (!anggota.has(j)) continue;
      if (dy === 1) {
        // duduk di atas tumpuan: beban turun lurus, jarak diwarisi
        if (!terendamRingan(w, a, b, c, asal)) taruh(j, jarak);
      } else if (jarak + 1 <= BLOK[w.data[j]].gantung) taruh(j, jarak + 1);
    }
  }
  return d;
}

function pindahkan(w, sel, dy, asal) {
  const isi = sel.map(([x, y, z]) => ({ x, y, z, id: w.get(x, y, z), arah: w.getArah(x, y, z) }));
  for (const s of isi) w.set(s.x, s.y, s.z, s.y <= mukaAir(w, s.x, s.z, asal) ? B.AIR : B.UDARA);
  for (const s of isi) w.set(s.x, s.y + dy, s.z, s.id, { arah: s.arah, pasang: true });
  return sel.map(([x, y, z]) => [x, y + dy, z]);
}

const bisaPindah = (w, sel, dy) => {
  const milik = new Set(sel.map(([x, y, z]) => World.idx(x, y, z)));
  return sel.every(([x, y, z]) => y + dy >= 1 && y + dy < H
    && (milik.has(World.idx(x, y + dy, z)) || !w.padat(x, y + dy, z)));
};

// Susunan lepas di air: terapung bila massa ≤ 1.000 × volume, selain itu tenggelam.
function apungkan(w, komp, asal, kejadian) {
  let wt = -1;
  for (const [x, , z] of komp) wt = Math.max(wt, mukaAir(w, x, z, asal));
  const yMin = Math.min(...komp.map((s) => s[1]));
  if (wt < 0 || yMin > wt + 1) return null; // tidak menyentuh air
  const m = massa(w, komp);
  const kap = kapasitas(komp);
  const terapung = m <= RHO_AIR * kap.volume;
  let sel = komp;
  if (terapung) {
    const luas = new Set([...komp, ...kap.rongga].map(([x, , z]) => x + ',' + z)).size;
    const sarat = Math.max(1, Math.ceil(m / (RHO_AIR * luas) - 1e-9));
    const sasaran = wt + 1 - sarat;
    let y = yMin;
    while (y !== sasaran) {
      const dy = Math.sign(sasaran - y);
      if (!bisaPindah(w, sel, dy)) break;
      sel = pindahkan(w, sel, dy, asal);
      y += dy;
    }
    for (const [x, ry, z] of kapasitas(sel).rongga) if (w.get(x, ry, z) === B.AIR) w.set(x, ry, z, B.UDARA);
    if (y !== yMin) kejadian.push({ jenis: 'apung', dari: yMin, ke: y, jumlah: komp.length });
  } else {
    let turun = 0;
    while (bisaPindah(w, sel, -1)) { sel = pindahkan(w, sel, -1, asal); turun++; }
    if (turun) kejadian.push({ jenis: 'tenggelam', jumlah: komp.length, turun, massa: m, volume: kap.volume });
  }
  return sel;
}

// Terapkan semua aturan struktur. Balok yang runtuh dikeluarkan dan dilaporkan.
export function periksaStruktur(w, asal) {
  const runtuh = [];
  const kejadian = [];
  for (let putaran = 0; putaran < 6; putaran++) {
    let berubah = false;
    for (const komp of komponenPasang(w)) {
      // lewati sel yang sudah dipindah atau dibuang
      if (komp.some(([x, y, z]) => !w.dipasang(x, y, z))) continue;
      let gugur = [];
      if (!menempelDaratan(w, komp)) {
        const sebelum = komp.map((s) => s.join()).join(';');
        const hasil = apungkan(w, komp, asal, kejadian);
        if (hasil === null) gugur = komp.map(([x, y, z]) => ({ x, y, z, alasan: 'lepas' }));
        else if (hasil.map((s) => s.join()).join(';') !== sebelum) berubah = true;
      } else {
        const d = jarakGantung(w, komp, asal);
        for (const [x, y, z] of komp) {
          if (d.has(World.idx(x, y, z))) continue;
          gugur.push({ x, y, z, alasan: terendamRingan(w, x, y, z, asal) ? 'terangkat' : 'gantung' });
        }
      }
      for (const g of gugur) {
        g.id = w.get(g.x, g.y, g.z);
        const muka = mukaAir(w, g.x, g.z, asal);
        w.set(g.x, g.y, g.z, g.y <= muka ? B.AIR : B.UDARA);
        // balok ringan yang terangkat muncul di permukaan bila tempatnya kosong
        if (g.alasan === 'terangkat' && w.get(g.x, muka, g.z) === B.AIR && !w.padat(g.x, muka + 1, g.z)) {
          w.set(g.x, muka, g.z, g.id, { pasang: true });
          g.naik = true;
        }
        runtuh.push(g);
        berubah = true;
      }
    }
    if (!berubah) break;
  }
  return { runtuh, kejadian };
}

// Pasir jatuh bila di bawahnya udara atau air.
export function jatuhkanPasir(w, indeks, asal) {
  const jatuh = [];
  const kolom = new Map();
  for (const i of indeks) {
    const [x, y, z] = World.xyz(i);
    const k = x + z * W;
    kolom.set(k, Math.min(kolom.get(k) ?? H, y));
  }
  for (const [k, y0] of kolom) {
    const x = k % W, z = Math.floor(k / W);
    for (let y = Math.max(1, y0); y < H; y++) {
      if (w.get(x, y, z) !== B.PASIR) continue;
      let t = y;
      while (t > 1 && (w.get(x, t - 1, z) === B.UDARA || w.get(x, t - 1, z) === B.AIR)) t--;
      if (t === y) continue;
      const pasang = w.dipasang(x, y, z);
      w.set(x, y, z, y <= mukaAir(w, x, z, asal) ? B.AIR : B.UDARA);
      w.set(x, t, z, B.PASIR, { pasang });
      jatuh.push({ x, dari: y, ke: t, z });
    }
  }
  return jatuh;
}

// Air mengisi galian yang bersebelahan (ke samping dan ke bawah, tidak pernah naik).
export function alirkanAir(w, x, y, z, batas = 160) {
  if (w.get(x, y, z) !== B.UDARA) return [];
  const sumber = [[1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1], [0, 1, 0]]
    .some(([a, b, c]) => w.get(x + a, y + b, z + c) === B.AIR);
  if (!sumber) return [];
  const isi = [];
  const antre = [[x, y, z]];
  w.set(x, y, z, B.AIR);
  isi.push([x, y, z]);
  while (antre.length && isi.length < batas) {
    const [a, b, c] = antre.shift();
    for (const [dx, dy, dz] of [[0, -1, 0], [1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1]]) {
      const p = a + dx, q = b + dy, r = c + dz;
      if (w.di(p, q, r) && w.get(p, q, r) === B.UDARA && isi.length < batas) {
        w.set(p, q, r, B.AIR);
        isi.push([p, q, r]);
        antre.push([p, q, r]);
      }
    }
  }
  return isi;
}

// Batang putus: pohon alami yang tak lagi tertopang roboh.
export function robohkanPohon(w, x, y, z) {
  const kayuDaun = (a, b, c) => (w.get(a, b, c) === B.KAYU || w.get(a, b, c) === B.DAUN) && !w.dipasang(a, b, c);
  const dilihat = new Set();
  const roboh = [];
  for (const [dx, dy, dz] of TETANGGA) {
    const mulai = [x + dx, y + dy, z + dz];
    if (!kayuDaun(...mulai) || dilihat.has(World.idx(...mulai))) continue;
    const komp = [];
    const antre = [mulai];
    dilihat.add(World.idx(...mulai));
    let tertopang = false;
    while (antre.length) {
      const [a, b, c] = antre.pop();
      komp.push([a, b, c]);
      for (const [p, q, r] of TETANGGA) {
        const n = [a + p, b + q, c + r];
        if (kayuDaun(...n)) {
          if (!dilihat.has(World.idx(...n))) { dilihat.add(World.idx(...n)); antre.push(n); }
        } else if (q !== 1 && w.alamPadat(...n)) tertopang = true;
      }
      if (komp.length > 600) { tertopang = true; break; }
    }
    if (tertopang) continue;
    for (const [a, b, c] of komp) {
      roboh.push({ x: a, y: b, z: c, id: w.get(a, b, c) });
      w.set(a, b, c, B.UDARA);
    }
  }
  return roboh;
}
