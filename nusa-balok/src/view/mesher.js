// Membangun geometri satu chunk: balok padat, kaca, dan air.
import * as THREE from 'three';
import { B, BLOK } from '../logic/blocks.js';
import { W, H, D } from '../logic/world.js';
import { LAPIS, lapisBalok } from './textures.js';

export const CH = 16;
// Balok yang digambar sebagai model tersendiri, bukan kubus.
export const MODEL = new Set([B.KABEL, B.BIBIT, B.PADI, B.KINCIR, B.PANEL]);

const MUKA = [
  { n: [1, 0, 0], s: 0.8, v: [[1, 0, 1], [1, 0, 0], [1, 1, 0], [1, 1, 1]] },
  { n: [-1, 0, 0], s: 0.8, v: [[0, 0, 0], [0, 0, 1], [0, 1, 1], [0, 1, 0]] },
  { n: [0, 1, 0], s: 1, v: [[0, 1, 1], [1, 1, 1], [1, 1, 0], [0, 1, 0]] },
  { n: [0, -1, 0], s: 0.55, v: [[0, 0, 0], [1, 0, 0], [1, 0, 1], [0, 0, 1]] },
  { n: [0, 0, 1], s: 0.9, v: [[0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1]] },
  { n: [0, 0, -1], s: 0.7, v: [[1, 0, 0], [0, 0, 0], [0, 1, 0], [1, 1, 0]] },
];
const UV = [[0, 0], [1, 0], [1, 1], [0, 1]];
const rapat = (id) => BLOK[id].padat && !BLOK[id].tembus && !MODEL.has(id);

export function petaTinggi(w) {
  const t = new Int8Array(W * D).fill(-1);
  for (let z = 0; z < D; z++) for (let x = 0; x < W; x++) for (let y = H - 1; y >= 0; y--) {
    if (rapat(w.get(x, y, z))) { t[x + z * W] = y; break; }
  }
  return t;
}

// Terang langit sel udara: penuh bila terbuka, meredup ke dalam gua.
export function terangLangit(peta, x, y, z) {
  if (x < 0 || z < 0 || x >= W || z >= D || y > peta[x + z * W]) return 1;
  let t = 0.22;
  for (let r = 1; r <= 3; r++) {
    for (const [dx, dz] of [[r, 0], [-r, 0], [0, r], [0, -r], [r, r], [-r, -r], [r, -r], [-r, r]]) {
      const a = x + dx, b = z + dz;
      if (a < 0 || b < 0 || a >= W || b >= D || y > peta[a + b * W]) t = Math.max(t, 0.92 - r * 0.18);
    }
    if (t > 0.22) break;
  }
  return t;
}

const penampung = () => ({ pos: [], uv: [], lapis: [], cahaya: [], indeks: [] });
function geometri(p) {
  if (!p.indeks.length) return null;
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p.pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(p.uv, 2));
  g.setAttribute('lapis', new THREE.Float32BufferAttribute(p.lapis, 1));
  g.setAttribute('cahaya', new THREE.Float32BufferAttribute(p.cahaya, 3));
  g.setIndex(p.indeks);
  g.computeBoundingSphere();
  return g;
}

export function bangunChunk(w, cx, cz, { peta, lampu, sembunyi, ao = true }) {
  const padat = penampung(), kaca = penampung(), air = penampung();
  const x1 = Math.min(W, (cx + 1) * CH), z1 = Math.min(D, (cz + 1) * CH);
  const lampuDekat = lampu.filter(([x, , z]) => x > cx * CH - 9 && x < x1 + 9 && z > cz * CH - 9 && z < z1 + 9);
  const terangLampu = (x, y, z) => {
    let t = 0;
    for (const [a, b, c] of lampuDekat) t = Math.max(t, 1 - Math.hypot(a - x, b - y, c - z) / 8);
    return t;
  };

  for (let y = 0; y < H; y++) for (let z = cz * CH; z < z1; z++) for (let x = cx * CH; x < x1; x++) {
    const id = w.get(x, y, z);
    if (id === B.UDARA || MODEL.has(id) || (sembunyi && sembunyi.has(x + z * W + y * W * D))) continue;

    if (id === B.AIR) {
      const atasTerbuka = w.get(x, y + 1, z) !== B.AIR;
      const turun = atasTerbuka ? 0.12 : 0;
      for (let f = 0; f < 6; f++) {
        if (f === 3) continue;
        const m = MUKA[f];
        const a = x + m.n[0], b = y + m.n[1], c = z + m.n[2];
        if (a < 0 || c < 0 || a >= W || c >= D) continue;
        const n = w.get(a, b, c);
        if (n === B.AIR || rapat(n)) continue;
        if (f === 2 && !atasTerbuka) continue;
        const dasar = air.pos.length / 3;
        const sky = terangLangit(peta, x, y + 1, z);
        for (let k = 0; k < 4; k++) {
          const v = m.v[k];
          air.pos.push(x + v[0], y + (v[1] ? 1 - turun : 0), z + v[2]);
          air.uv.push(UV[k][0], UV[k][1]);
          air.lapis.push(f === 2 ? 1 : 0);
          air.cahaya.push(m.s, sky, terangLampu(x, y + 1, z));
        }
        air.indeks.push(dasar, dasar + 1, dasar + 2, dasar, dasar + 2, dasar + 3);
      }
      continue;
    }

    const lapis = lapisBalok(id);
    const tujuan = id === B.KACA ? kaca : padat;
    const nyala = id === B.LAMPU && lampu.some(([a, b, c]) => a === x && b === y && c === z);
    for (let f = 0; f < 6; f++) {
      const m = MUKA[f];
      const a = x + m.n[0], b = y + m.n[1], c = z + m.n[2];
      if ((a < 0 || c < 0 || a >= W || c >= D || b < 0)) continue;
      const n = w.get(a, b, c);
      const tersembunyi = sembunyi && sembunyi.has(a + c * W + b * W * D);
      if (!tersembunyi && (rapat(n) || (n === id && (id === B.KACA || id === B.DAUN)))) continue;

      let layer = f === 2 ? lapis[0] : f === 3 ? lapis[2] : lapis[1];
      if (id === B.TANAH) {
        const terbukaAtas = !rapat(w.get(x, y + 1, z)) && w.get(x, y + 1, z) !== B.AIR && !w.dipasang(x, y, z);
        if (terbukaAtas && terangLangit(peta, x, y + 1, z) > 0.6) layer = f === 2 ? LAPIS.rumput : f === 3 ? LAPIS.tanah : LAPIS.tanahRumput;
      }
      if (nyala) layer = LAPIS.lampuNyala;
      const sky = terangLangit(peta, a, b, c);
      const lamp = nyala ? 1 : terangLampu(a, b, c);
      const teduh = [3, 3, 3, 3];
      if (ao) {
        for (let k = 0; k < 4; k++) {
          const v = m.v[k];
          const sisi = [];
          for (let sumbu = 0; sumbu < 3; sumbu++) if (!m.n[sumbu]) {
            const o = [a, b, c];
            o[sumbu] += v[sumbu] ? 1 : -1;
            sisi.push(o);
          }
          const sudut = [a, b, c];
          for (let sumbu = 0; sumbu < 3; sumbu++) if (!m.n[sumbu]) sudut[sumbu] += v[sumbu] ? 1 : -1;
          const s1 = rapat(w.get(...sisi[0])), s2 = rapat(w.get(...sisi[1]));
          teduh[k] = s1 && s2 ? 0 : 3 - (s1 ? 1 : 0) - (s2 ? 1 : 0) - (rapat(w.get(...sudut)) ? 1 : 0);
        }
      }
      const dasar = tujuan.pos.length / 3;
      for (let k = 0; k < 4; k++) {
        const v = m.v[k];
        tujuan.pos.push(x + v[0], y + v[1], z + v[2]);
        let [u, t] = UV[k];
        // panah gerbang diputar sesuai arah keluaran
        if (f === 2 && (id === B.DAN || id === B.ATAU || id === B.TIDAK)) {
          const arah = w.getArah(x, y, z);
          for (let p = 0; p < arah; p++) [u, t] = [1 - t, u];
        }
        tujuan.uv.push(u, t);
        tujuan.lapis.push(layer);
        tujuan.cahaya.push(m.s * (0.52 + 0.16 * teduh[k]), sky, lamp);
      }
      if (teduh[0] + teduh[2] > teduh[1] + teduh[3]) tujuan.indeks.push(dasar, dasar + 1, dasar + 2, dasar, dasar + 2, dasar + 3);
      else tujuan.indeks.push(dasar + 1, dasar + 2, dasar + 3, dasar + 1, dasar + 3, dasar);
    }
  }
  return { padat: geometri(padat), kaca: geometri(kaca), air: geometri(air) };
}
